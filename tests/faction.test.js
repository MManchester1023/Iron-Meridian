"use strict";
// Headless tests for factions (first roster set), aircraft and the new weapon traits. Run: node tests/faction.test.js
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const ctx = vm.createContext({ Math: Math, console: console });
["util.js", "grid.js", "path.js", "sim.js", "ai.js"].forEach(f =>
  vm.runInContext(fs.readFileSync(path.join(ROOT, "game", f), "utf8"), ctx, { filename: f }));
const FC = vm.runInContext("FC", ctx);
const load = f => JSON.parse(fs.readFileSync(path.join(ROOT, "data", f), "utf8"));
const BASE = { ppm: 16, elevationDeg: 35, ndir: 32, units: load("units.json"), buildings: load("buildings.json"),
               tuning: load("tuning.json"), map: load("maps/skirmish.json"), crystalVariants: 3, ai: load("ai.json"), factions: load("factions.json") };
const DT = 1 / 30;
const FACTIONS = Object.keys(BASE.factions).filter(k => k[0] !== "_");
const keys = o => Object.keys(o).filter(k => k[0] !== "_");

let failures = 0;
function test(name, fn) {
  try { fn(); console.log("PASS  " + name); }
  catch (e) { failures++; console.log("FAIL  " + name + "\n      " + String(e.stack || e.message).split("\n").slice(0, 4).join("\n      ")); }
}
function run(s, secs, ai) { const n = Math.round(secs / DT); for (let i = 0; i < n; i++) { if (ai) FC.ai.step(s, ai, DT); FC.sim.step(s, DT); } }
function blank(factions, rocks) {
  const map = { w: 40, h: 40, seed: 1, crystals: [], rocks: rocks || [], start: [{ team: 0, buildings: [], units: [] }, { team: 1, buildings: [], units: [] }] };
  const s = FC.sim.newGame(Object.assign({}, BASE, { map: map }), { factions: factions || ["union", "union"] });
  FC.sim.addBuilding(s, FC.sim.typeFor(s, 1, "building", "hq"), 1, 34, 34, true);       // keeps team 1 alive
  FC.sim.addBuilding(s, FC.sim.typeFor(s, 0, "building", "hq"), 0, 1, 34, true);        // keeps team 0 alive
  return s;
}
const tc = (s, tx, ty) => FC.grid.centre(s.grid, tx, ty);
const add = (s, type, team, tx, ty) => { const c = tc(s, tx, ty); return FC.sim.addUnit(s, type, team, c.x, c.y); };

const UNIT_ROLES = ["builder", "harvester", "infantry", "antitank", "main", "artillery", "gunship", "fighter"];
const BLD_ROLES = ["hq", "power", "pylon", "relay", "barracks", "refinery", "factory", "airfield"];

test("roster: every faction has the first set of unit roles (Axiom no fighter) and core buildings", () => {
  FACTIONS.forEach(f => {
    const s = blank([f, f]);
    UNIT_ROLES.forEach(r => {
      const t = FC.sim.typeFor(s, 0, "unit", r);
      if (f === "axiom" && r === "fighter") assert.strictEqual(t, null, "Axiom has no fighter");
      else assert.ok(t, f + " lacks unit role " + r);
    });
    BLD_ROLES.forEach(r => assert.ok(FC.sim.typeFor(s, 0, "building", r), f + " lacks building role " + r));
  });
});

test("roster: buildings make only their own faction's units, builtAt matches, refineries give the faction harvester", () => {
  keys(BASE.buildings).forEach(k => {
    const b = BASE.buildings[k];
    (b.produces || []).forEach(u => {
      assert.strictEqual(BASE.units[u].faction, b.faction, k + " makes " + u);
      assert.strictEqual(BASE.units[u].builtAt, k, u + " builtAt");
    });
    if (b.freeUnit) assert.strictEqual(BASE.units[b.freeUnit].faction, b.faction, k + " free unit");
    (b.requires || []).forEach(r => assert.strictEqual(BASE.buildings[r].faction, b.faction, k + " requires " + r));
  });
  keys(BASE.units).forEach(u => { const d = BASE.units[u]; if (d.faction) assert.ok((BASE.buildings[d.builtAt].produces || []).indexOf(u) >= 0, u + " is made somewhere"); });
});

test("start: the skirmish map gives each team its own faction's HQ, builder and infantry", () => {
  const s = FC.sim.newGame(BASE, { factions: ["veyr", "axiom"] });
  const types = t => s.units.filter(u => u.team === t).map(u => u.type).sort().join(",");
  assert.strictEqual(s.buildings.map(b => b.team + b.type).sort().join(","), "0conclave,1corenode");
  assert.strictEqual(types(0), "drone,thrall,thrall");
  assert.strictEqual(types(1), "assembler,sentries,sentries");
});

test("factions: a Veyr builder can't put up a Union building; it can build its own", () => {
  const s = blank(["veyr", "union"]), d = add(s, "drone", 0, 10, 10);
  assert.ok(FC.sim.blocker(s, 0, "building", "reactor"));
  assert.strictEqual(FC.sim.order(s, [d.id], { type: "build", building: "reactor", tx: 12, ty: 12 }), false);
  assert.ok(FC.sim.order(s, [d.id], { type: "build", building: "rescore", tx: 12, ty: 12 }));
});

test("aircraft: troopers can't shoot a Hornet (no auto-target, attack order ignored); Lancers shoot it down", () => {
  const s = blank(), h = add(s, "hornet", 1, 20, 20);
  h.cooldown = 1e9;                                                 // a passive target
  assert.strictEqual(FC.sim.spot(s, add(s, "trooper", 0, 30, 20)), null, "trooper does not auto-target it");
  const tr = add(s, "trooper", 0, 16, 20);
  FC.sim.order(s, [tr.id], { type: "attack", target: h.id });
  assert.notStrictEqual(tr.order.type, "attack", "attack order on aircraft ignored");
  s.units = s.units.filter(u => u !== tr);
  add(s, "lancer", 0, 16, 20); add(s, "lancer", 0, 16, 22);
  run(s, 30);
  assert.ok(!s.units.includes(h), "hornet shot down");
});

test("aircraft: a Hornet flies straight over a rock wall; ground units do not push it", () => {
  const s = blank(null, [[20, 0, 2, 40]]), h = add(s, "hornet", 0, 15, 20);
  const goal = tc(s, 26, 20);
  FC.sim.order(s, [h.id], { type: "move", x: goal.x, y: goal.y });
  assert.strictEqual(h.path.length, 1, "one straight leg");
  run(s, 5);
  assert.ok(Math.hypot(h.x - goal.x, h.y - goal.y) < 0.5, "arrived across the wall");
  const tr = FC.sim.addUnit(s, "trooper", 0, h.x, h.y), x0 = h.x;
  run(s, 1);
  assert.strictEqual(h.x, x0, "not pushed"); assert.strictEqual(tr.x, h.x, "trooper not pushed either");
});

test("artillery: Hammerfall won't fire inside minRange; its rocket splashes a second trooper and leaves a crater", () => {
  const s = blank(), hf = add(s, "hammerfall", 0, 5, 10);
  const near = add(s, "trooper", 1, 8, 10);                       // 6 m: inside minRange 8
  assert.strictEqual(FC.sim.spot(s, hf), null, "no auto-target inside minRange");
  s.units = s.units.filter(u => u !== near);
  const a = add(s, "trooper", 1, 17, 10), b = FC.sim.addUnit(s, "trooper", 1, a.x + 1.5, a.y);
  a.order = { type: "move" }; b.order = { type: "move" };         // out of their range anyway
  FC.sim.order(s, [hf.id], { type: "attack", target: a.id });      // 24 m: beyond its own sight, so it needs the order
  run(s, 6);
  assert.ok(a.hp < a.maxHp && b.hp < b.maxHp, "both hit: " + a.hp + ", " + b.hp);
  assert.ok(s.grid.crater.some(v => v > 0), "crater left");
});

test("missiles at aircraft leave no crater", () => {
  const s = blank(), h = add(s, "hornet", 1, 20, 20); h.order = { type: "move" };
  add(s, "lancer", 0, 16, 20);
  run(s, 6);
  assert.ok(h.hp < h.maxHp, "hit");
  assert.ok(!s.grid.crater.some(v => v > 0), "no crater under an aircraft");
});

test("arc: an Arc Warden's hit jumps to two more troopers nearby", () => {
  const s = blank(), w = add(s, "arcwarden", 0, 10, 10);
  const ts = [0, 1, 2].map(k => { const u = add(s, "trooper", 1, 15 + k, 10); u.order = { type: "move" }; return u; });
  for (let i = 0; i < 60 && !ts.every(t => t.hp < t.maxHp); i++) FC.sim.step(s, DT);
  assert.ok(ts.every(t => t.hp < t.maxHp), "all three hit: " + ts.map(t => t.hp).join(","));
});

test("pierce: a Lance Spire beam hits every trooper on its line", () => {
  const s = blank(), ls = add(s, "lancespire", 0, 5, 10);
  const ts = [7, 9, 11].map(tx => { const u = add(s, "trooper", 1, tx, 10); u.order = { type: "move" }; return u; });
  FC.sim.order(s, [ls.id], { type: "attack", target: ts[0].id });
  for (let i = 0; i < 120 && ts[0].hp === ts[0].maxHp; i++) FC.sim.step(s, DT);
  assert.ok(ts.every(t => t.hp < t.maxHp), "all on the line hit: " + ts.map(t => t.hp).join(","));
});

test("Siphon mines from range: it stops well short of the crystal", () => {
  const s = blank(["veyr", "union"]);
  const c = tc(s, 25, 10); s.crystals.push({ id: s.nextId++, x: c.x, y: c.y, amount: 1500, variant: 0 });
  const u = add(s, "siphon", 0, 10, 10);
  FC.sim.order(s, [u.id], { type: "harvest", crystal: null });
  for (let i = 0; i < 400 && u.order.phase !== "mine"; i++) FC.sim.step(s, DT);
  assert.strictEqual(u.order.phase, "mine");
  const d = Math.hypot(u.x - c.x, u.y - c.y);
  assert.ok(d > 6 && d < 10.5, "mining distance " + d.toFixed(1));
});

test("FPV Strike: an FPV Team closes to range, launches a homing drone that wrecks a Bulldog, then recharges", () => {
  const s = blank(), ft = add(s, "fpvteam", 0, 5, 10), a = BASE.units.fpvteam.ability;
  const tank = add(s, "bulldog", 1, 30, 10); tank.cooldown = 1e9; tank.order = { type: "move" };   // 50 m away, passive
  FC.sim.order(s, [ft.id], { type: "ability", target: tank.id });
  assert.strictEqual(ft.order.type, "ability");
  let launchedAt = null;
  for (let i = 0; i < 30 * 30 && tank.hp === tank.maxHp; i++) { FC.sim.step(s, 1 / 30); if (launchedAt === null && ft.abilityCd) launchedAt = Math.hypot(ft.x - tank.x, ft.y - tank.y); }
  assert.ok(launchedAt !== null && launchedAt <= a.range + 2, "launched from within range: " + launchedAt);
  assert.ok(tank.maxHp - tank.hp >= a.damage * 0.99, "drone damage " + (tank.maxHp - tank.hp));
  assert.ok(ft.abilityCd > 0, "recharging");
  FC.sim.order(s, [ft.id], { type: "ability", target: tank.id });
  assert.notStrictEqual(ft.order.type, "ability", "can't strike again while recharging");
});

test("FPV Strike can hit aircraft; units without an ability ignore the order", () => {
  const s = blank(), ft = add(s, "fpvteam", 0, 10, 10), tr = add(s, "trooper", 0, 10, 12), h = add(s, "hornet", 1, 20, 10);
  h.cooldown = 1e9;
  FC.sim.order(s, [ft.id, tr.id], { type: "ability", target: h.id });
  assert.strictEqual(ft.order.type, "ability"); assert.notStrictEqual(tr.order.type, "ability");
  for (let i = 0; i < 30 * 5 && h.hp === h.maxHp; i++) FC.sim.step(s, 1 / 30);
  assert.ok(h.hp < h.maxHp, "hornet hit");
});

test("AI: an idle enemy FPV Team strikes a Bulldog it can see in range, not a trooper", () => {
  const s = blank(), ai = FC.ai.create(s, 1), ft = add(s, "fpvteam", 1, 30, 10);
  const tr = add(s, "trooper", 0, 26, 10); tr.cooldown = 1e9;
  ft.cooldown = 1e9;                                              // rifles off: only the drone does damage
  run(s, 3, ai);
  assert.ok(!ft.abilityCd, "no strike on a trooper (below abilityMinValue)");
  const tank = FC.sim.addUnit(s, "bulldog", 0, ft.x - 30, ft.y); tank.cooldown = 1e9; tank.order = { type: "move" };   // 30 m: in range
  for (let i = 0; i < 30 * 20 && tank.hp === tank.maxHp; i++) { FC.ai.step(s, ai, DT); FC.sim.step(s, DT); ft.cooldown = 1e9; }
  assert.ok(tank.hp < tank.maxHp && ft.abilityCd > 0, "struck the tank: hp " + tank.hp);
});

test("AI as Union trains FPV Teams", () => {
  const s = FC.sim.newGame(BASE, { factions: ["union", "union"] }), ai = FC.ai.create(s, 1);
  run(s, 300, ai);
  assert.ok(s.units.some(u => u.team === 1 && u.type === "fpvteam"), "an FPV Team by 5 min");
});

FACTIONS.forEach(f => test("AI as " + f + ": in 4 min builds power, barracks, refinery and factory, keeps a harvester and an army", () => {
  const s = FC.sim.newGame(BASE, { factions: ["union", f] }), ai = FC.ai.create(s, 1);
  run(s, 240, ai);
  const roles = s.buildings.filter(b => b.team === 1 && b.built >= 1).map(b => FC.sim.roleOf(s, b));
  ["power", "barracks", "refinery", "factory"].forEach(r => assert.ok(roles.includes(r), f + " AI has no " + r + " (" + roles.join(",") + ")"));
  const mine = s.units.filter(u => u.team === 1);
  assert.ok(mine.every(u => !BASE.units[u.type].faction || BASE.units[u.type].faction === f), "only " + f + " units");
  assert.ok(mine.some(u => BASE.units[u.type].harvester), "a harvester");
  assert.ok(mine.filter(u => BASE.units[u.type].weapon).length >= 4, "an army");
}));

console.log(failures ? "\n" + failures + " FAILED" : "\nall passed");
process.exit(failures ? 1 : 0);
