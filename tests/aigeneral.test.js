"use strict";
// Headless tests: the enemy AI builds its General, promotes it and uses its powers (game/ai.js + game/powers.js, fog on).
// Run: node tests/aigeneral.test.js
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const ctx = vm.createContext({ Math: Math, console: console });
["util.js", "grid.js", "path.js", "sim.js", "powers.js", "fog.js", "ai.js"].forEach(f =>
  vm.runInContext(fs.readFileSync(path.join(ROOT, "game", f), "utf8"), ctx, { filename: f }));
const FC = vm.runInContext("FC", ctx);
const load = f => JSON.parse(fs.readFileSync(path.join(ROOT, "data", f), "utf8"));
const BASE = { ppm: 16, elevationDeg: 35, ndir: 32, units: load("units.json"), buildings: load("buildings.json"), powers: load("powers.json"),
               tuning: load("tuning.json"), map: load("maps/skirmish.json"), crystalVariants: 3, ai: load("ai.json"), factions: load("factions.json") };
const DT = 1 / 30, P = FC.powers, S = FC.sim;

let failures = 0;
function test(name, fn) {
  try { fn(); console.log("PASS  " + name); }
  catch (e) { failures++; console.log("FAIL  " + name + "\n      " + String(e.stack || e.message).split("\n").slice(0, 4).join("\n      ")); }
}
function blank(f0, f1) {
  const map = { w: 60, h: 60, seed: 1, crystals: [], rocks: [], start: [{ team: 0, buildings: [], units: [] }, { team: 1, buildings: [], units: [] }] };
  const s = S.newGame(Object.assign({}, BASE, { map: map }), { factions: [f0, f1] });
  S.addBuilding(s, S.typeFor(s, 0, "building", "hq"), 0, 1, 55, true);
  S.addBuilding(s, S.typeFor(s, 1, "building", "hq"), 1, 52, 2, true);
  return s;
}
const passive = u => { u.cooldown = 1e9; u.order = { type: "move" }; return u; };
const think = (s, ai, n) => { for (let i = 0; i < (n || 1); i++) { for (let k = 0; k < 6; k++) S.step(s, DT); FC.ai.step(s, ai, BASE.ai.thinkEvery); } };   // fog updates every 0.1 s

test("the AI promotes its General in list order as points come in", () => {
  const s = blank("union", "union"), ai = FC.ai.create(s, 1), ids = P.list(s, 1);
  S.addUnit(s, "marshal", 1, 60, 30);
  P.unlocked(s, 1, ids[0]); s.teams[1].promo.points = 1;
  think(s, ai);
  assert.ok(P.unlocked(s, 1, ids[1]));
  assert.ok(!P.unlocked(s, 1, ids[2]));
});

test("an AI General shells an enemy group it can see, and earns a point", () => {
  const s = blank("union", "union"), ai = FC.ai.create(s, 1);
  S.addUnit(s, "marshal", 1, 60, 30);
  passive(S.addUnit(s, "bulldog", 0, 72, 30)); passive(S.addUnit(s, "bulldog", 0, 74, 32));
  think(s, ai, 2);
  assert.ok(P.cd(s, 1, "barrage") > 0, "barrage used");
  assert.ok(P.points(s, 1) >= 1);
});

test("an AI General leaves a lone cheap unit alone (powerMinValue)", () => {
  const s = blank("union", "union"), ai = FC.ai.create(s, 1);
  S.addUnit(s, "marshal", 1, 60, 30);
  passive(S.addUnit(s, "trooper", 0, 72, 30));
  think(s, ai, 2);
  assert.strictEqual(P.cd(s, 1, "barrage"), 0);
});

test("every power has an AI use: each fires on a fitting target", () => {
  const cases = [
    ["union", "carpet", s => { passive(S.addUnit(s, "bulldog", 0, 72, 30)); passive(S.addUnit(s, "bulldog", 0, 74, 32)); }],
    ["union", "armourdrop", s => { passive(S.addUnit(s, "bulldog", 0, 72, 30)); }],
    ["union", "fuelair", s => { passive(S.addUnit(s, "bulldog", 0, 72, 30)); passive(S.addUnit(s, "bulldog", 0, 74, 32)); }],
    ["veyr", "gravitywell", s => { passive(S.addUnit(s, "bulldog", 0, 72, 30)); passive(S.addUnit(s, "bulldog", 0, 74, 32)); }],
    ["veyr", "ionlance", s => { passive(S.addUnit(s, "bulldog", 0, 72, 30)); passive(S.addUnit(s, "bulldog", 0, 74, 32)); }],
    ["veyr", "phaseshift", s => { [0, 1].forEach(i => { const u = S.addUnit(s, "hovertank", 1, 70 + i * 2, 40); u.hp = 100; }); passive(S.addUnit(s, "bulldog", 0, 72, 50)); }],
    ["veyr", "recall", s => { [0, 1].forEach(i => { const u = S.addUnit(s, "hovertank", 1, 85 + i * 2, 30); u.hp = 100; u.order = { type: "move" }; }); }],
    ["axiom", "override", s => { passive(S.addUnit(s, "bulldog", 0, 72, 30)); }],
    ["axiom", "empstorm", s => { passive(S.addUnit(s, "bulldog", 0, 72, 30)); passive(S.addUnit(s, "bulldog", 0, 74, 32)); }],
    ["axiom", "dronedeploy", s => { passive(S.addUnit(s, "bulldog", 0, 72, 30)); }],
  ];
  cases.forEach(([f, id, setup]) => {
    const s = blank("union", f), ai = FC.ai.create(s, 1);
    S.addUnit(s, P.generalType(s, 1), 1, 60, 30);
    const u = {}; u[id] = true; s.teams[1].promo = { points: 0, unlocked: u };   // only this power open
    S.addUnit(s, "trooper", 1, 80, 30);                                       // a spotter
    setup(s);
    think(s, ai, 2);
    assert.ok(P.cd(s, 1, id) > 0, id + " used");
  });
});

test("in a full game each AI builds its General, uses powers and promotes it", () => {
  [["union", "veyr"], ["axiom", "union"], ["veyr", "axiom"]].forEach(fs => {
    const s = S.newGame(BASE, { factions: fs }), ais = [FC.ai.create(s, 0), FC.ai.create(s, 1)], had = [false, false];
    for (let i = 0; i < 30 * 60 * 14 && !s.over; i++) {
      ais.forEach(a => FC.ai.step(s, a, DT)); S.step(s, DT);
      if (i % 30 === 0) [0, 1].forEach(t => { if (P.general(s, t)) had[t] = true; });
    }
    [0, 1].forEach(t => {
      assert.ok(had[t], fs[t] + " AI built its General");
      const pr = s.teams[t].promo, used = pr && (pr.points > 0 || Object.keys(pr.unlocked).length > 1);
      assert.ok(used, fs[t] + " AI used a power (" + JSON.stringify(pr) + ", time " + Math.round(s.time) + ")");
    });
  });
});

if (failures) { console.log(failures + " failed"); process.exit(1); } else console.log("all passed");
