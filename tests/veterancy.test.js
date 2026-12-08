"use strict";
// Headless tests for the game rules in game/sim.js (plus grid.js / path.js). Run: node tests/sim.test.js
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
               tuning: load("tuning.json"), map: load("maps/skirmish.json"), crystalVariants: 3, ai: load("ai.json") };
const DT = 1 / 30, T = BASE.tuning.tile;

let failures = 0;
function test(name, fn) {
  try { fn(); console.log("PASS  " + name); }
  catch (e) { failures++; console.log("FAIL  " + name + "\n      " + String(e.stack || e.message).split("\n").slice(0, 4).join("\n      ")); }
}
function run(s, secs) { const n = Math.round(secs / DT); for (let i = 0; i < n; i++) FC.sim.step(s, DT); }
function blank() {
  const map = { w: 40, h: 40, seed: 1, crystals: [], rocks: [],
                start: [{ team: 0, buildings: [], units: [] }, { team: 1, buildings: [], units: [] }] };
  const s = FC.sim.newGame(Object.assign({}, BASE, { map: map }));
  FC.sim.addBuilding(s, "hq", 1, 34, 34, true);                 // keeps the game from ending
  return s;
}
const tc = (s, tx, ty) => FC.grid.centre(s.grid, tx, ty);
const V = BASE.tuning.veterancy;

test("veterancy: new units are rank 0 with no xp", () => {
  const s = blank(), c = tc(s, 5, 5), u = FC.sim.addUnit(s, "trooper", 0, c.x, c.y);
  assert.strictEqual(u.rank, 0); assert.strictEqual(u.xp, 0);
});

test("veterancy: the trooper that kills an equal-cost trooper becomes Veteran", () => {
  const s = blank(), a = tc(s, 10, 10), b = tc(s, 13, 10);
  const u = FC.sim.addUnit(s, "trooper", 0, a.x, a.y), e = FC.sim.addUnit(s, "trooper", 1, b.x, b.y);
  e.hp = 1;
  run(s, 3);
  assert.ok(!s.units.includes(e), "enemy should be dead");
  assert.strictEqual(u.xp, BASE.units.trooper.cost);
  assert.strictEqual(u.rank, 1);
});

test("veterancy: plasma kills credit the shooter", () => {
  const s = blank(), a = tc(s, 10, 10), b = tc(s, 15, 10);
  const u = FC.sim.addUnit(s, "hovertank", 0, a.x, a.y), e = FC.sim.addUnit(s, "trooper", 1, b.x, b.y);
  e.hp = 1;
  run(s, 4);
  assert.ok(!s.units.includes(e), "enemy should be dead");
  assert.strictEqual(u.xp, BASE.units.trooper.cost);
  assert.strictEqual(u.rank, 0, "200 xp is below a hover tank's 800");
});

test("veterancy: only the killing hit gives xp, and only once", () => {
  const s = blank(), c = tc(s, 10, 10);
  const k = FC.sim.addUnit(s, "trooper", 0, c.x, c.y), o = FC.sim.addUnit(s, "trooper", 0, c.x + 2, c.y);
  const e = FC.sim.addUnit(s, "trooper", 1, c.x + 30, c.y);
  FC.sim.damage(s, e, 100, o.id);
  assert.strictEqual(o.xp, 0, "a non-lethal hit gives nothing");
  FC.sim.damage(s, e, 100, k.id);
  FC.sim.damage(s, e, 100, o.id);                               // overkill on a dead unit
  assert.strictEqual(k.xp, 200); assert.strictEqual(o.xp, 0);
});

test("veterancy: rank thresholds follow tuning (1x, 2x, 4x own cost), capped at the last rank", () => {
  const s = blank(), c = tc(s, 10, 10), u = FC.sim.addUnit(s, "walker", 0, c.x, c.y), cost = BASE.units.walker.cost;
  FC.sim.gainXp(s, u, cost * V.xp[0] - 1); assert.strictEqual(u.rank, 0);
  FC.sim.gainXp(s, u, 1); assert.strictEqual(u.rank, 1);
  FC.sim.gainXp(s, u, cost * (V.xp[1] - V.xp[0])); assert.strictEqual(u.rank, 2);
  FC.sim.gainXp(s, u, cost * 100); assert.strictEqual(u.rank, V.xp.length);
});

test("veterancy: ranked units hit harder and take less damage", () => {
  const s = blank(), a = tc(s, 10, 10), b = tc(s, 13, 10);
  const u = FC.sim.addUnit(s, "trooper", 0, a.x, a.y), e = FC.sim.addUnit(s, "walker", 1, b.x + 40, b.y);
  e.rank = 2; const hp = e.hp;
  FC.sim.damage(s, e, 100, u.id);
  assert.ok(Math.abs(hp - e.hp - 100 * V.damageTaken[2]) < 1e-9, "armour multiplier");
  // a rank-3 trooper's rail shot does damage x damage[3]
  const t = FC.sim.addUnit(s, "walker", 1, a.x + 6, a.y); const thp = t.hp;
  u.rank = 3;
  run(s, 0.5);
  assert.ok(Math.abs(thp - t.hp - BASE.units.trooper.weapon.damage * V.damage[3]) < 1e-9, "first shot damage " + (thp - t.hp));
});

test("veterancy: Heroic units heal themselves, lower ranks do not", () => {
  const s = blank(), c = tc(s, 5, 5);
  const h = FC.sim.addUnit(s, "trooper", 0, c.x, c.y), v = FC.sim.addUnit(s, "trooper", 0, c.x + 4, c.y);
  h.rank = 3; v.rank = 2; h.hp = v.hp = 50;
  run(s, 10);
  assert.ok(Math.abs(h.hp - (50 + V.heal[3] * h.maxHp * 10)) < 0.5, "heroic hp " + h.hp);
  assert.strictEqual(v.hp, 50);
  run(s, 200);
  assert.strictEqual(h.hp, h.maxHp, "heals no further than max");
});

test("veterancy: ranking up adds one promote flash, plain xp gain does not", () => {
  const s = blank(), c = tc(s, 5, 5), u = FC.sim.addUnit(s, "trooper", 0, c.x, c.y);
  FC.sim.gainXp(s, u, 100);
  assert.strictEqual(s.effects.filter(e => e.kind === "promote").length, 0);
  FC.sim.gainXp(s, u, 100000);                                   // jumps straight to Heroic: still one flash
  const f = s.effects.filter(e => e.kind === "promote");
  assert.strictEqual(f.length, 1); assert.strictEqual(f[0].unit, u.id); assert.strictEqual(f[0].rank, 3);
  run(s, 1.5);
  assert.strictEqual(s.effects.filter(e => e.kind === "promote").length, 0, "flash expires");
});

test("AI: a badly hurt ranked wave unit retreats; unranked or healthy ones keep attacking", () => {
  const A = BASE.ai, s = blank(), ai = FC.ai.create(s, 1);
  const hq = s.buildings.find(b => b.team === 1), far = tc(s, 6, 6);
  const mk = (rank, hpFrac) => { const u = FC.sim.addUnit(s, "trooper", 1, far.x + rank * 3, far.y + hpFrac * 5); u.rank = rank; u.hp = u.maxHp * hpFrac;
    u.order = { type: "attackMove", x: 0, y: 0, pathed: true }; ai.attacking.push(u.id); return u; };
  const hurtVet = mk(A.retreatRank, A.retreatHp - .1), hurtRecruit = mk(0, A.retreatHp - .1), fitVet = mk(A.retreatRank, 1);
  FC.ai.step(s, ai, 1);
  assert.strictEqual(hurtVet.order.type, "move", "hurt veteran moves home");
  assert.ok(ai.attacking.indexOf(hurtVet.id) < 0, "and leaves the wave");
  assert.ok(ai.attacking.indexOf(hurtRecruit.id) >= 0 && ai.attacking.indexOf(fitVet.id) >= 0, "others stay in the wave");
  assert.ok(FC.util.dist(hurtVet.goal.x, hurtVet.goal.y, ai.rally.x, ai.rally.y) < 4, "heads for the rally point");
});

test("AI: hurt ranked units at home are left out of new waves", () => {
  const A = BASE.ai, s = blank(), ai = FC.ai.create(s, 1);
  FC.sim.addBuilding(s, "hq", 0, 4, 4, true);                   // something to attack
  s.time = A.firstWaveAt + 1;
  FC.ai.step(s, ai, 1);                                          // sets the rally point
  const r = ai.rally, us = [];
  for (let i = 0; i < A.waveSize; i++) us.push(FC.sim.addUnit(s, "trooper", 1, r.x + (i % 3), r.y + Math.floor(i / 3)));
  us[0].rank = A.retreatRank; us[0].hp = us[0].maxHp * (A.retreatHp - .1);
  ai.t = 0; FC.ai.step(s, ai, 1);
  assert.strictEqual(ai.attacking.length, 0, "only waveSize-1 fit units: no wave yet");
  FC.sim.addUnit(s, "trooper", 1, r.x, r.y + 3);
  ai.t = 0; FC.ai.step(s, ai, 1);
  assert.strictEqual(ai.attacking.length, A.waveSize, "wave goes without the hurt veteran");
  assert.ok(ai.attacking.indexOf(us[0].id) < 0);
});

process.exit(failures ? 1 : 0);
