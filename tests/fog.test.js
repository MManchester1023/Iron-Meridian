"use strict";
// Headless tests for fog of war (game/fog.js). Run: node tests/fog.test.js
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const ctx = vm.createContext({ Math: Math, console: console });
["util.js", "grid.js", "path.js", "sim.js", "fog.js", "ai.js"].forEach(f =>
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
function run(s, secs, ai) {
  const n = Math.round(secs / DT);
  for (let i = 0; i < n; i++) { if (ai) FC.ai.step(s, ai, DT); FC.sim.step(s, DT); }
}
const skirmish = () => FC.sim.newGame(BASE);
// Small empty map: team 0 has nothing yet, team 1 has a far-away HQ so the game never ends.
function tiny() {
  const map = { w: 60, h: 40, seed: 1, crystals: [], rocks: [], start: [{ team: 0, buildings: [], units: [] }, { team: 1, buildings: [], units: [] }] };
  const s = FC.sim.newGame(Object.assign({}, BASE, { map: map }));
  FC.sim.addBuilding(s, "hq", 1, 54, 34, true);
  return s;
}
const centre = (s, tx, ty) => FC.grid.centre(s.grid, tx, ty);
const place = (u, c) => { u.x = c.x; u.y = c.y; };
const st = (s, team, tx, ty) => FC.fog.tileState(s, team, tx, ty);
const hq = (s, team) => s.buildings.find(b => b.team === team && b.type === "hq");

test("1. start: own HQ tile visible, enemy HQ tile unexplored and not seen", () => {
  const s = skirmish(), mine = hq(s, 0), foe = hq(s, 1);
  assert.strictEqual(st(s, 0, mine.tx, mine.ty), 2);
  assert.strictEqual(foe.tx, 66);
  assert.strictEqual(st(s, 0, foe.tx, foe.ty), 0);
  assert.strictEqual(FC.fog.sees(s, 0, foe), false);
  assert.strictEqual(FC.fog.ghosts(s, 0).length, 0);
});

test("2. unit sees its own tile; a tile outside its sight radius is not visible", () => {
  const s = tiny(), sight = BASE.units.drone.sight, u = FC.sim.addUnit(s, "drone", 0, 0, 0);
  place(u, centre(s, 10, 20));
  run(s, 0.2);
  assert.strictEqual(st(s, 0, 10, 20), 2);
  const near = 10 + Math.floor(sight / T) - 1, far = 10 + Math.ceil(sight / T) + 2;   // tile centres well inside / outside
  assert.strictEqual(st(s, 0, near, 20), 2, "tile inside sight");
  assert.strictEqual(st(s, 0, far, 20), 0, "tile outside sight (never seen)");
});

test("3. moving away: visible tiles become explored (1), not unexplored", () => {
  const s = tiny(), u = FC.sim.addUnit(s, "drone", 0, 0, 0);
  place(u, centre(s, 10, 20));
  run(s, 0.2);
  assert.strictEqual(st(s, 0, 10, 20), 2);
  place(u, centre(s, 45, 5));
  run(s, 0.2);
  assert.strictEqual(st(s, 0, 10, 20), 1, "old tile");
  assert.strictEqual(st(s, 0, 45, 5), 2, "new tile");
});

test("4. enemy unit: unseen in fog, seen once a team-0 unit is next to it", () => {
  const s = tiny(), u = FC.sim.addUnit(s, "drone", 0, 0, 0), foe = FC.sim.addUnit(s, "drone", 1, 0, 0);
  place(u, centre(s, 5, 5));
  place(foe, centre(s, 40, 20));
  run(s, 0.2);
  assert.strictEqual(FC.fog.sees(s, 0, foe), false, "in fog");
  assert.strictEqual(FC.fog.sees(s, 1, foe), true, "own unit always seen");
  place(u, centre(s, 41, 20));
  run(s, 0.2);
  assert.strictEqual(FC.fog.sees(s, 0, foe), true, "next to a team-0 unit");
});

test("5. ghost buildings: remembered after leaving, kept after destroyed unseen, cleared when the ground is seen empty", () => {
  const s = skirmish(), foe = hq(s, 1), id = foe.id;
  const u = s.units.find(x => x.team === 0 && x.type === "trooper");
  u.hp = u.maxHp = 1e6;
  const next = centre(s, foe.tx - 3, foe.ty + 1), away = centre(s, 20, 20);
  place(u, next); run(s, 0.2);
  assert.strictEqual(FC.fog.sees(s, 0, foe), true, "HQ seen up close");
  assert.strictEqual(FC.fog.ghosts(s, 0).length, 0, "nothing ghosted while in view");
  assert.ok(s.vision[0].memory[id], "HQ remembered");
  place(u, away); run(s, 0.2);
  let g = FC.fog.ghosts(s, 0).find(x => x.id === id);
  assert.ok(g && g.ghost === true, "HQ is a ghost after leaving");
  foe.hp = 0; run(s, 0.2);
  assert.ok(!FC.sim.byId(s, id), "real HQ removed by the sim");
  g = FC.fog.ghosts(s, 0).find(x => x.id === id);
  assert.ok(g && g.ghost === true, "ghost survives the unseen destruction");
  place(u, next); run(s, 0.2);
  assert.ok(!FC.fog.ghosts(s, 0).some(x => x.id === id), "ghost gone once the empty ground is seen");
});

test("6. buildings give vision: every footprint tile of a team-0 building is visible", () => {
  const s = skirmish(), b = hq(s, 0);
  for (let y = b.ty; y < b.ty + b.size; y++) for (let x = b.tx; x < b.tx + b.size; x++)
    assert.strictEqual(st(s, 0, x, y), 2, "tile " + x + "," + y);
  const s2 = tiny(), r = FC.sim.addBuilding(s2, "reactor", 0, 30, 10, false);   // unfinished still sees
  run(s2, 0.2);
  assert.strictEqual(st(s2, 0, r.tx, r.ty), 2, "unfinished building tile");
});

test("7. revealAll makes every tile visible for that team only", () => {
  const s = skirmish();
  FC.fog.revealAll(s, 0);
  for (let y = 0; y < s.grid.h; y++) for (let x = 0; x < s.grid.w; x++) assert.strictEqual(st(s, 0, x, y), 2, "tile " + x + "," + y);
  const foe = hq(s, 1);
  assert.strictEqual(FC.fog.sees(s, 0, foe), true);
  assert.strictEqual(st(s, 1, 0, s.grid.h - 1), 0, "team 1 unaffected");
});

test("8. teams are separate: team 0 moving and revealing does not touch team 1's arrays", () => {
  const s = tiny(), u = FC.sim.addUnit(s, "drone", 0, 0, 0);
  place(u, centre(s, 10, 20)); run(s, 0.2);
  const snap = [Array.from(s.vision[1].seen), Array.from(s.vision[1].visible), JSON.stringify(s.vision[1].memory)];
  place(u, centre(s, 30, 10)); run(s, 0.2);
  FC.fog.revealAll(s, 0);
  assert.deepStrictEqual(Array.from(s.vision[1].seen), snap[0], "seen");
  assert.deepStrictEqual(Array.from(s.vision[1].visible), snap[1], "visible");
  assert.strictEqual(JSON.stringify(s.vision[1].memory), snap[2], "memory");
  assert.ok(s.vision[1].seen.some(v => v === 1) && s.vision[1].seen.some(v => v === 0), "team 1 has its own explored/unexplored mix");
});

test("9. performance: 600 steps of AI vs passive with fog", () => {
  const s = skirmish(), ai = FC.ai.create(s, 1), t0 = Date.now();
  run(s, 600 * DT, ai);
  const ms = Date.now() - t0;
  console.log("      600 steps took " + ms + " ms");
  assert.ok(ms < 5000, "took " + ms + " ms");
});

console.log(failures ? "\n" + failures + " FAILED" : "\nall passed");
process.exit(failures ? 1 : 0);
