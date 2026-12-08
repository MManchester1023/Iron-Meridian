"use strict";
// Headless tests for the General on the field and its powers (game/powers.js, data/powers.json).
// Run: node tests/general.test.js
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const ctx = vm.createContext({ Math: Math, console: console });
["util.js", "grid.js", "path.js", "sim.js", "powers.js"].forEach(f =>
  vm.runInContext(fs.readFileSync(path.join(ROOT, "game", f), "utf8"), ctx, { filename: f }));
const FC = vm.runInContext("FC", ctx);
const load = f => JSON.parse(fs.readFileSync(path.join(ROOT, "data", f), "utf8"));
const BASE = { ppm: 16, elevationDeg: 35, ndir: 32, units: load("units.json"), buildings: load("buildings.json"), powers: load("powers.json"),
               tuning: load("tuning.json"), crystalVariants: 3, ai: load("ai.json"), factions: load("factions.json") };
const DT = 1 / 30, P = FC.powers, S = FC.sim;

let failures = 0;
function test(name, fn) {
  try { fn(); console.log("PASS  " + name); }
  catch (e) { failures++; console.log("FAIL  " + name + "\n      " + String(e.stack || e.message).split("\n").slice(0, 4).join("\n      ")); }
}
function run(s, secs) { for (let i = 0; i < Math.round(secs / DT); i++) S.step(s, DT); }
function blank(f0, f1, fresh) {
  const map = { w: 60, h: 60, seed: 1, crystals: [], rocks: [], start: [{ team: 0, buildings: [], units: [] }, { team: 1, buildings: [], units: [] }] };
  const s = S.newGame(Object.assign({}, BASE, { map: map }), { factions: [f0 || "union", f1 || "union"] });
  S.addBuilding(s, S.typeFor(s, 1, "building", "hq"), 1, 55, 55, true);
  S.addBuilding(s, S.typeFor(s, 0, "building", "hq"), 0, 1, 55, true);
  if (!fresh) [0, 1].forEach(t => { const u = {}; P.list(s, t).forEach(id => (u[id] = true)); s.teams[t].promo = { points: 0, unlocked: u }; });   // all powers open
  return s;
}
const passive = u => { u.cooldown = 1e9; u.order = { type: "move" }; return u; };   // a target that neither shoots nor moves

test("each faction has one General with its powers, built at its HQ", () => {
  ["union", "veyr", "axiom"].forEach(f => {
    const s = blank(f, f), g = P.generalType(s, 0);
    assert.ok(g, f + " has a General");
    const hq = S.typeFor(s, 0, "building", "hq");
    assert.ok(BASE.buildings[hq].produces.indexOf(g) >= 0, f + " HQ builds it");
    assert.ok(P.list(s, 0).length >= 3, f + " powers");
    P.list(s, 0).forEach(id => assert.strictEqual(BASE.powers[id].faction, f));
  });
});

test("only one General at a time", () => {
  const s = blank(); s.teams[0].credits = 10000;
  const hq = s.buildings.find(b => b.team === 0);
  assert.ok(S.produce(s, hq.id, "marshal"));
  assert.ok(!S.produce(s, hq.id, "marshal"), "second in the queue refused");
  s.buildings.forEach(b => (b.queue = []));
  S.addUnit(s, "marshal", 0, 30, 30);
  assert.strictEqual(S.blocker(s, 0, "unit", "marshal"), "Only one General at a time");
});

test("powers are locked without a General and limited to its range", () => {
  const s = blank();
  assert.ok(P.blocked(s, 0, "barrage", { x: 30, y: 30 }));
  S.addUnit(s, "marshal", 0, 20, 30);
  assert.strictEqual(P.blocked(s, 0, "barrage", { x: 50, y: 30 }), null);
  assert.ok(/range/.test(P.blocked(s, 0, "barrage", { x: 80, y: 30 })));
  assert.ok(P.use(s, 0, "barrage", { x: 50, y: 30 }));
  assert.ok(/recharging/.test(P.blocked(s, 0, "barrage", { x: 50, y: 30 })));
  run(s, BASE.powers.barrage.cooldown + 1);
  assert.strictEqual(P.blocked(s, 0, "barrage", { x: 50, y: 30 }), null);
});

test("Artillery Barrage shells the area after its delay and leaves craters", () => {
  const s = blank(); S.addUnit(s, "marshal", 0, 20, 30);
  const t = passive(S.addUnit(s, "bulldog", 1, 50, 30));
  P.use(s, 0, "barrage", { x: 50, y: 30 });
  run(s, 2); assert.strictEqual(t.hp, t.maxHp, "nothing before the delay");
  run(s, 8); assert.ok(t.hp < t.maxHp);
  assert.ok(s.grid.crater.some(c => c > 0));
});

test("Carpet Bomb hits along the line, Fuel-Air Bomb flattens wrecks", () => {
  const s = blank(); S.addUnit(s, "marshal", 0, 20, 30);
  const a = passive(S.addUnit(s, "trooper", 1, 40, 30)), b = passive(S.addUnit(s, "trooper", 1, 50, 30));
  P.use(s, 0, "carpet", { x: 36, y: 30, x2: 56, y2: 30 });
  run(s, 5); assert.ok(a.hp < a.maxHp && b.hp < b.maxHp);
  const c = FC.grid.tileOf(s.grid, 40, 50); S.addWreck(s, c.tx, c.ty, 40, 50);
  P.use(s, 0, "fuelair", { x: 40, y: 50 });
  run(s, 4);
  assert.strictEqual(s.wrecks.length, 0); assert.strictEqual(s.grid.wreck.some(w => w), false);
});

test("Armour Drop lands two Bulldogs by the Marshal", () => {
  const s = blank(); S.addUnit(s, "marshal", 0, 20, 30);
  P.use(s, 0, "armourdrop", {});
  run(s, 4);
  assert.strictEqual(s.units.filter(u => u.team === 0 && u.type === "bulldog").length, 2);
});

test("Phase Shift: own units untouchable and silent for its duration", () => {
  const s = blank("veyr", "union"); S.addUnit(s, "overseer", 0, 20, 30);
  const u = S.addUnit(s, "hovertank", 0, 30, 30);
  P.use(s, 0, "phaseshift", { x: 30, y: 30 });
  S.damage(s, u, 100, null); assert.strictEqual(u.hp, u.maxHp);
  run(s, 6); S.damage(s, u, 100, null); assert.ok(u.hp < u.maxHp);
});

test("Gravity Well pulls enemies in and crashes aircraft", () => {
  const s = blank("veyr", "union"); S.addUnit(s, "overseer", 0, 10, 10);
  const t = passive(S.addUnit(s, "bulldog", 1, 38, 30)), h = passive(S.addUnit(s, "hornet", 1, 30, 36));
  P.use(s, 0, "gravitywell", { x: 30, y: 30 });
  run(s, 2);
  assert.ok(t.x < 38, "pulled toward the centre"); assert.ok(!s.units.includes(h), "aircraft crashed");
});

test("Recall brings units in the area back to the Overseer", () => {
  const s = blank("veyr", "union"); const g = S.addUnit(s, "overseer", 0, 20, 30), u = S.addUnit(s, "hovertank", 0, 50, 30);
  P.use(s, 0, "recall", { x: 50, y: 30 });
  assert.ok(FC.util.dist(u.x, u.y, g.x, g.y) < 10);
});

test("Ion Lance burns along its line", () => {
  const s = blank("veyr", "union"); S.addUnit(s, "overseer", 0, 20, 30);
  const t = passive(S.addUnit(s, "bulldog", 1, 45, 30));
  P.use(s, 0, "ionlance", { x: 35, y: 30, x2: 55, y2: 30 });
  run(s, 5); assert.ok(t.hp < t.maxHp - 50);
});

test("Override takes an enemy vehicle, not infantry", () => {
  const s = blank("axiom", "union"); S.addUnit(s, "architect", 0, 20, 30);
  const t = passive(S.addUnit(s, "bulldog", 1, 40, 30)), i = passive(S.addUnit(s, "trooper", 1, 42, 34));
  assert.ok(!P.use(s, 0, "override", { target: i.id }));
  assert.ok(P.use(s, 0, "override", { target: t.id }));
  assert.strictEqual(t.team, 0);
});

test("EMP Storm shuts down vehicles and buildings, not infantry", () => {
  const s = blank("axiom", "union"); S.addUnit(s, "architect", 0, 20, 30);
  const t = S.addUnit(s, "bulldog", 1, 40, 30), i = S.addUnit(s, "trooper", 1, 42, 34);
  P.use(s, 0, "empstorm", { x: 40, y: 30 });
  assert.ok(t.stun > 0); assert.ok(!i.stun);
  const x = t.x; S.order(s, [t.id], { type: "move", x: 10, y: 30 }); run(s, 2); assert.strictEqual(t.x, x, "can't move");
});

test("Drone Deployment launches a Swarm that lasts its life", () => {
  const s = blank("axiom", "union"); S.addUnit(s, "architect", 0, 20, 30);
  P.use(s, 0, "dronedeploy", {});
  run(s, 1);
  assert.strictEqual(s.units.filter(u => u.type === "swarm" && u.team === 0).length, 1);
  run(s, BASE.powers.dronedeploy.life + 1);
  assert.strictEqual(s.units.filter(u => u.type === "swarm").length, 0);
});

test("promotion: first power open, the rest locked; uses earn points that unlock the rest", () => {
  const s = blank("union", "union", true); S.addUnit(s, "marshal", 0, 20, 30);
  const ids = P.list(s, 0), R = BASE.powers._promotion;
  assert.ok(P.unlocked(s, 0, ids[0]));
  ids.slice(1).forEach(id => assert.ok(/locked/.test(P.blocked(s, 0, id, { x: 30, y: 30 }))));
  assert.strictEqual(P.unlockCost(s, 0), R.unlockCost[0]);
  assert.ok(!P.unlock(s, 0, ids[1]), "no points yet");
  assert.ok(P.use(s, 0, ids[0], { x: 40, y: 30 }));
  assert.strictEqual(P.points(s, 0), R.pointsPerUse);
  assert.ok(P.unlock(s, 0, ids[1]));
  assert.strictEqual(P.points(s, 0), R.pointsPerUse - R.unlockCost[0]);
  assert.strictEqual(P.blocked(s, 0, ids[1], { x: 40, y: 30 }), null);
  assert.strictEqual(P.unlockCost(s, 0), R.unlockCost[1]);
});

if (failures) { console.log(failures + " failed"); process.exit(1); } else console.log("all passed");
