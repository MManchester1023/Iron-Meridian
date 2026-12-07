"use strict";
// Headless tests for the enemy AI (game/ai.js) and the attack-move order (game/sim.js). Run: node tests/ai.test.js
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
// Advance `secs` of game time; the AI (if any) thinks before each sim step. onTick(s, ai, tickIndex) runs after each step.
function run(s, ai, secs, onTick) {
  const n = Math.round(secs / DT);
  for (let i = 0; i < n; i++) {
    if (ai) FC.ai.step(s, ai, DT);
    FC.sim.step(s, DT);
    if (onTick) onTick(s, ai, i);
  }
}
const newSkirmish = () => FC.sim.newGame(BASE);
const team1 = (s, type) => s.units.filter(u => u.team === 1 && u.type === type);
const bld1 = (s, type, doneOnly) => s.buildings.filter(b => b.team === 1 && (!type || b.type === type) && (!doneOnly || b.built >= 1));

// One shared 5-minute AI-only run on the skirmish map (team 0 passive) feeds tests 1, 2, 4 and 5.
const shared = (function () {
  const s = newSkirmish(), ai = FC.ai.create(s, 1);
  const r = { s: s, minCredits: Infinity, doneAt: {}, powerShortAt: [], hadReactor: false, carried: false, crystalStart: s.crystals.reduce((a, c) => a + c.amount, 0),
              at4min: null };
  let lastSec = -1;
  run(s, ai, 300, (s) => {
    r.minCredits = Math.min(r.minCredits, s.teams[1].credits);
    s.units.forEach(u => { if (u.team === 1 && u.carry > 0) r.carried = true; });
    const sec = Math.floor(s.time + 1e-9);
    if (sec !== lastSec) {                                   // once per simulated second
      lastSec = sec;
      ["reactor", "barracks", "refinery", "factory"].forEach(t => { if (!(t in r.doneAt) && bld1(s, t, true).length) r.doneAt[t] = s.time; });
      if (bld1(s, "reactor", true).length) r.hadReactor = true;
      const t = s.teams[1];
      if (r.hadReactor && t.powerUse > t.powerGen) r.powerShortAt.push(Math.round(s.time) + "s use " + t.powerUse + " gen " + t.powerGen);
      if (sec === 240) r.at4min = { harvesters: team1(s, "harvester").length };
    }
  });
  return r;
})();

test("1. AI builds reactor, barracks, refinery, factory within 3 min and keeps power up", () => {
  ["reactor", "barracks", "refinery", "factory"].forEach(t =>
    assert.ok(t in shared.doneAt && shared.doneAt[t] <= 180, t + " completed at " + (shared.doneAt[t] === undefined ? "never" : shared.doneAt[t].toFixed(1) + "s")));
  assert.ok(shared.hadReactor, "a reactor was completed");
  assert.strictEqual(shared.powerShortAt.length, 0, "power short at: " + shared.powerShortAt.slice(0, 5).join("; "));
});

test("2. AI never lets credits go negative (5 min, every tick)", () => {
  assert.ok(shared.minCredits >= 0, "lowest team-1 credits " + shared.minCredits);
});

test("4. AI buildings do not overlap each other or rocks and stay inside the map (5 min)", () => {
  const s = shared.s, g = s.grid, bs = bld1(s);
  assert.ok(bs.length >= 5, "only " + bs.length + " team-1 buildings");
  const rocks = BASE.map.rocks;
  bs.forEach((b, i) => {
    assert.ok(b.tx >= 0 && b.ty >= 0 && b.tx + b.size <= g.w && b.ty + b.size <= g.h, b.type + " outside the map");
    rocks.forEach(r => assert.ok(b.tx + b.size <= r[0] || r[0] + r[2] <= b.tx || b.ty + b.size <= r[1] || r[1] + r[3] <= b.ty, b.type + " overlaps a rock"));
    for (let j = i + 1; j < bs.length; j++) {
      const c = bs[j];
      assert.ok(b.tx + b.size <= c.tx || c.tx + c.size <= b.tx || b.ty + b.size <= c.ty || c.ty + c.size <= b.ty, b.type + " overlaps " + c.type);
    }
    for (let y = b.ty; y < b.ty + b.size; y++) for (let x = b.tx; x < b.tx + b.size; x++)
      assert.strictEqual(FC.grid.at(g, x, y), FC.grid.BUILDING, b.type + " footprint tile not marked building");
  });
});

test("5. harvesters: team 1 has >= 1 harvester at 4 min and carried or removed crystal", () => {
  assert.ok(shared.at4min && shared.at4min.harvesters >= 1, "harvesters at 4 min: " + (shared.at4min && shared.at4min.harvesters));
  const now = shared.s.crystals.reduce((a, c) => a + c.amount, 0);
  assert.ok(shared.carried || now < shared.crystalStart, "no team-1 harvester ever carried crystal and crystal total is unchanged");
});

test("3. AI replaces a lost drone within 15 s", () => {
  const s = newSkirmish(), ai = FC.ai.create(s, 1);
  run(s, ai, 10);
  const d = team1(s, "drone");
  assert.ok(d.length >= 1, "a team-1 drone exists at 10 s");
  d.forEach(u => { u.hp = 0; });
  FC.sim.step(s, DT);                                        // cleanup removes it
  assert.strictEqual(team1(s, "drone").length, 0, "drone removed");
  let back = -1;
  run(s, ai, 15, (s, ai, i) => { if (back < 0 && team1(s, "drone").length) back = i * DT; });
  assert.ok(back >= 0, "no drone came back within 15 s (credits " + s.teams[1].credits + ")");
});

test("6. waves: none before firstWaveAt, an attack by firstWaveAt+60 s, team 1 wins within 10 min", () => {
  const s = newSkirmish(), ai = FC.ai.create(s, 1), first = BASE.ai.firstWaveAt;
  let early = null, attacked = false;
  run(s, ai, 600, (s) => {
    if (s.over) return;
    const ord = s.units.some(u => u.team === 1 && u.order.type === "attackMove");
    if (s.time < first - 1 && ord && !early) early = s.time;
    if (s.time <= first + 60 && s.units.some(u => u.team === 1 && (u.order.type === "attackMove" || u.order.type === "attack"))) attacked = true;
  });
  assert.strictEqual(early, null, "team-1 unit ordered attackMove at " + early);
  assert.ok(attacked, "no team-1 attack order by firstWaveAt + 60 s");
  assert.ok(s.over, "game not over after 10 min (team 0 buildings left: " + s.buildings.filter(b => b.team === 0).length + ")");
  assert.strictEqual(s.over.winner, 1, "winner " + s.over.winner);
});

test("7. defence: team-1 army reacts to two troopers dropped at its building before the first wave", () => {
  const s = newSkirmish(), ai = FC.ai.create(s, 1);
  run(s, ai, 200);
  assert.ok(!s.over, "game already over");
  const b = bld1(s, "barracks", true)[0] || bld1(s, "reactor", true)[0] || bld1(s)[0];
  const f = FC.grid.nearestFree(s.grid, b.tx - 1, b.ty + (b.size >> 1), 6), c = FC.grid.centre(s.grid, f.tx, f.ty);
  const intr = [0, 1].map(k => FC.sim.addUnit(s, "trooper", 0, c.x, c.y + k * 1.2));
  const armed = s.units.filter(u => u.team === 1 && BASE.units[u.type].weapon).length;
  assert.ok(armed >= 1, "team 1 has no army at 200 s");
  let reacted = false;
  run(s, ai, 10, (s) => {
    if (intr.some(u => u.hp <= 0) || s.units.some(u => u.team === 1 && u.order.type === "attack" && intr.some(i => i.id === u.order.target))) reacted = true;
  });
  assert.ok(reacted, "no team-1 unit attacked the intruders within 10 s (armed units: " + armed + ")");
});

test("8. attack-move: hover tank stops to kill a trooper on its route, then reaches the target", () => {
  const map = { w: 60, h: 40, seed: 1, crystals: [], rocks: [], start: [{ team: 0, buildings: [], units: [] }, { team: 1, buildings: [], units: [] }] };
  const s = FC.sim.newGame(Object.assign({}, BASE, { map: map }));
  FC.sim.addBuilding(s, "hq", 1, 54, 34, true);               // dummy so the game does not end
  const a = FC.grid.centre(s.grid, 5, 20), z = FC.grid.centre(s.grid, 45, 20), m = FC.grid.centre(s.grid, 25, 20);
  const tank = FC.sim.addUnit(s, "hovertank", 0, a.x, a.y), foe = FC.sim.addUnit(s, "trooper", 1, m.x, m.y);
  FC.sim.order(s, [tank.id], { type: "attackMove", x: z.x, y: z.y });
  assert.strictEqual(tank.order.type, "attackMove", "order stored as attackMove");
  let killedAt = -1, tankXAtKill = 0;
  run(s, null, 60, (s) => { if (killedAt < 0 && foe.hp <= 0) { killedAt = s.time; tankXAtKill = tank.x; } });
  assert.ok(killedAt >= 0, "trooper survived");
  assert.ok(tankXAtKill < m.x, "tank was past the trooper when it died (x " + tankXAtKill.toFixed(1) + ")");
  assert.ok(tank.hp > 0, "tank died");
  const d = Math.hypot(tank.x - z.x, tank.y - z.y);
  assert.ok(d <= 4, "tank ended " + d.toFixed(1) + " m from the target (order " + tank.order.type + ")");
});

test("9. determinism: two 3-minute runs give identical team-1 credits and unit counts", () => {
  function once() {
    const s = newSkirmish(), ai = FC.ai.create(s, 1);
    run(s, ai, 180);
    return { c: s.teams[1].credits, u1: s.units.filter(u => u.team === 1).length, u0: s.units.filter(u => u.team === 0).length, b1: s.buildings.filter(b => b.team === 1).length };
  }
  const a = once(), b = once();
  assert.deepStrictEqual(a, b);
});

console.log(failures ? "\n" + failures + " FAILED" : "\nall passed");
process.exit(failures ? 1 : 0);
