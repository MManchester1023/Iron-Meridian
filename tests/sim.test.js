"use strict";
// Headless tests for the game rules in game/sim.js (plus grid.js / path.js). Run: node tests/sim.test.js
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const ctx = vm.createContext({ Math: Math, console: console });
["util.js", "grid.js", "path.js", "sim.js"].forEach(f =>
  vm.runInContext(fs.readFileSync(path.join(ROOT, "game", f), "utf8"), ctx, { filename: f }));
const FC = vm.runInContext("FC", ctx);
const load = f => JSON.parse(fs.readFileSync(path.join(ROOT, "data", f), "utf8"));
const BASE = { ppm: 16, elevationDeg: 35, ndir: 32, units: load("units.json"), buildings: load("buildings.json"),
               tuning: load("tuning.json"), map: load("maps/skirmish.json"), crystalVariants: 3 };
const DT = 1 / 30, T = BASE.tuning.tile;

let failures = 0;
function test(name, fn) {
  try { fn(); console.log("PASS  " + name); }
  catch (e) { failures++; console.log("FAIL  " + name + "\n      " + String(e.stack || e.message).split("\n").slice(0, 4).join("\n      ")); }
}
function run(s, secs) { const n = Math.round(secs / DT); for (let i = 0; i < n; i++) FC.sim.step(s, DT); }

// A small custom game: 40x40 tiles, no rocks or crystals, nothing placed. Each test adds what it needs.
// Team 1 gets a far-away dummy building so the game is not over at once.
function blank(opts) {
  opts = opts || {};
  const map = { w: 40, h: 40, seed: 1, crystals: [], rocks: opts.rocks || [],
                start: [{ team: 0, buildings: [], units: [] }, { team: 1, buildings: [], units: [] }] };
  const s = FC.sim.newGame(Object.assign({}, BASE, { map: map }));
  if (opts.enemyDummy !== false) FC.sim.addBuilding(s, "hq", 1, 34, 34, true);
  return s;
}
const tc = (s, tx, ty) => FC.grid.centre(s.grid, tx, ty);
const mine = (s, type) => s.units.filter(u => u.team === 0 && u.type === type);

test("path: routes around a rock wall without crossing it, ends at the goal", () => {
  const g = FC.grid.create(40, 40, 2);
  FC.grid.fill(g, 20, 5, 2, 30, FC.grid.ROCK);                 // wall x 20..21, y 5..34, gaps at both ends
  const sx = 10, sy = 40, gx = 70, gy = 40;                     // metres: tile (5,20) to (35,20)
  const p = FC.path.find(g, sx, sy, gx, gy);
  assert.ok(p.length > 0, "path should not be empty");
  let prev = { x: sx, y: sy };
  p.forEach((w, i) => { assert.ok(FC.path.clear(g, prev, w), "segment " + i + " crosses a blocked tile"); prev = w; });
  assert.ok(Math.abs(p[p.length - 1].x - gx) < 1e-6 && Math.abs(p[p.length - 1].y - gy) < 1e-6, "ends at goal");
  assert.ok(p.length >= 2, "needs at least one detour waypoint");
});

test("path: goal inside a rock ends on a walkable tile", () => {
  const g = FC.grid.create(40, 40, 2);
  FC.grid.fill(g, 20, 20, 4, 4, FC.grid.ROCK);
  const p = FC.path.find(g, 6, 6, 42, 42);                      // (42,42) is tile (21,21), inside the rock
  assert.ok(p.length > 0, "path should not be empty");
  const e = p[p.length - 1], t = FC.grid.tileOf(g, e.x, e.y);
  assert.ok(FC.grid.walkable(g, t.tx, t.ty), "last waypoint on tile " + t.tx + "," + t.ty + " is blocked");
});

test("production: Union HQ makes a Builder Rig (600), arrives after buildTime, cancel refunds", () => {
  const s = blank();
  const hq = FC.sim.addBuilding(s, "hq", 0, 5, 5, true);
  const c0 = s.teams[0].credits;
  assert.strictEqual(FC.sim.produce(s, hq.id, "rig"), true);
  assert.strictEqual(s.teams[0].credits, c0 - 600);
  assert.strictEqual(mine(s, "rig").length, 0);
  run(s, BASE.units.rig.buildTime + 0.5);
  assert.strictEqual(mine(s, "rig").length, 1, "one rig after buildTime");
  assert.strictEqual(hq.queue.length, 0);
  // cancel
  const c1 = s.teams[0].credits;
  FC.sim.produce(s, hq.id, "rig");
  assert.strictEqual(s.teams[0].credits, c1 - 600);
  assert.strictEqual(FC.sim.cancel(s, hq.id, 0), true);
  assert.strictEqual(s.teams[0].credits, c1, "refunded");
  assert.strictEqual(hq.queue.length, 0);
});

test("requirements: barracks is blocked until a reactor is built", () => {
  const s = blank();
  FC.sim.addBuilding(s, "hq", 0, 5, 5, true);
  assert.ok(FC.sim.blocker(s, 0, "building", "barracks"), "blocked without reactor");
  const r = FC.sim.addBuilding(s, "reactor", 0, 12, 5, false);
  assert.ok(FC.sim.blocker(s, 0, "building", "barracks"), "blocked while reactor is under construction");
  r.built = 1;
  assert.strictEqual(FC.sim.blocker(s, 0, "building", "barracks"), null);
});

test("construction: drone builds a reactor (-500 credits, built 0 -> 1, +10 power)", () => {
  const s = blank();
  FC.sim.addBuilding(s, "hq", 0, 5, 5, true);
  const c = tc(s, 12, 8), d = FC.sim.addUnit(s, "drone", 0, c.x, c.y);
  FC.sim.step(s, DT);
  const c0 = s.teams[0].credits, gen0 = s.teams[0].powerGen;
  const b = FC.sim.order(s, [d.id], { type: "build", building: "reactor", tx: 14, ty: 8 });
  assert.ok(b && b.kind === "building", "order returns the new building");
  assert.strictEqual(s.teams[0].credits, c0 - 500);
  assert.ok(s.buildings.some(x => x.type === "reactor" && x.built < 1));
  run(s, 20);
  assert.strictEqual(b.built, 1);
  assert.strictEqual(s.teams[0].powerGen, gen0 + 10);
});

test("canPlace: false on rock, on a building, and partly off-map; true on free ground", () => {
  const s = blank({ rocks: [[20, 20, 3, 3]] });
  FC.sim.addBuilding(s, "hq", 0, 5, 5, true);
  assert.strictEqual(FC.sim.canPlace(s, "reactor", 10, 10), true);
  assert.strictEqual(FC.sim.canPlace(s, "reactor", 20, 20), false, "rock");
  assert.strictEqual(FC.sim.canPlace(s, "reactor", 21, 21), false, "overlapping rock edge");
  assert.strictEqual(FC.sim.canPlace(s, "reactor", 6, 6), false, "on building");
  assert.strictEqual(FC.sim.canPlace(s, "reactor", 39, 10), false, "partly off the right edge");
  assert.strictEqual(FC.sim.canPlace(s, "reactor", -1, 10), false, "partly off the left edge");
  assert.strictEqual(FC.sim.canPlace(s, "reactor", 10, 39), false, "partly off the top edge");
});

test("harvest: a harvester with a refinery raises team credits within 60 s", () => {
  const s = blank();
  FC.sim.addBuilding(s, "hq", 0, 3, 3, true);
  FC.sim.addBuilding(s, "reactor", 0, 12, 9, true);              // close enough to power the refinery
  const ref = FC.sim.addBuilding(s, "refinery", 0, 12, 12, true);
  const cc = tc(s, 25, 14);
  s.crystals.push({ id: s.nextId++, x: cc.x, y: cc.y, amount: 1500, variant: 0 });
  const h = FC.sim.addUnit(s, "harvester", 0, tc(s, 17, 13).x, tc(s, 17, 13).y);
  FC.sim.order(s, [h.id], { type: "harvest", crystal: null });
  h.order.phase = "go";
  const c0 = s.teams[0].credits;
  run(s, 60);
  assert.ok(s.teams[0].credits > c0, "credits " + c0 + " -> " + s.teams[0].credits);
});

test("harvest: finishing a Union refinery spawns a free Crystal Hauler that starts working", () => {
  const s = blank();
  FC.sim.addBuilding(s, "hq", 0, 3, 3, true);
  FC.sim.addBuilding(s, "reactor", 0, 18, 9, true);              // powers the refinery at 16,12
  const cc = tc(s, 25, 14);
  s.crystals.push({ id: s.nextId++, x: cc.x, y: cc.y, amount: 1500, variant: 0 });
  const d = FC.sim.addUnit(s, "drone", 0, tc(s, 14, 12).x, tc(s, 14, 12).y);
  const b = FC.sim.order(s, [d.id], { type: "build", building: "refinery", tx: 16, ty: 12 });
  assert.ok(b, "refinery order accepted");
  const c0 = s.teams[0].credits;
  run(s, 25);
  assert.strictEqual(b.built, 1);
  assert.strictEqual(mine(s, "hauler").length, 1, "free hauler");
  run(s, 60);
  assert.ok(s.teams[0].credits > c0, "credits rose after harvesting");
});

test("combat: 3 troopers kill a trooper in sight within 20 s, with a beam effect", () => {
  const s = blank();
  FC.sim.addBuilding(s, "hq", 0, 2, 2, true);
  [[18, 18], [18, 20], [19, 19]].forEach(p => { const c = tc(s, p[0], p[1]); FC.sim.addUnit(s, "trooper", 0, c.x, c.y); });
  const ec = tc(s, 24, 19), e = FC.sim.addUnit(s, "trooper", 1, ec.x, ec.y);   // 5-6 tiles = 10-12 m: inside sight 14
  let beam = false;
  for (let i = 0; i < 20 / DT && e.hp > 0; i++) { FC.sim.step(s, DT); if (s.effects.some(f => f.kind === "beam")) beam = true; }
  assert.ok(e.hp <= 0, "enemy hp " + e.hp);
  assert.ok(!s.units.includes(e), "enemy removed");
  assert.ok(beam, "a beam effect was produced");
});

test("low power: a queued unit progresses about half as fast", () => {
  function setup(low) {
    const s = blank();
    const hq = FC.sim.addBuilding(s, "hq", 0, 3, 3, true), rc = FC.sim.addBuilding(s, "reactor", 0, 9, 3, true);
    const bar = FC.sim.addBuilding(s, "barracks", 0, 14, 3, true);
    assert.strictEqual(FC.sim.produce(s, bar.id, "trooper"), true);
    if (low) {                                                   // reactor only (gen 10) and 3 fabricators: use 14 > 10
      s.buildings = s.buildings.filter(b => b !== hq);
      [[9, 7], [14, 7], [4, 8]].forEach(p => FC.sim.addBuilding(s, "factory", 0, p[0], p[1], true));
    }
    return { s, bar };
  }
  const a = setup(false), b = setup(true);
  run(a.s, 2); run(b.s, 2);
  assert.ok(!FC.sim.lowPower(a.s, 0) && FC.sim.lowPower(b.s, 0), "power states");
  const pa = a.bar.queue[0].progress, pb = b.bar.queue[0].progress;
  assert.ok(Math.abs(pa - 2 / 5) < 0.02, "normal progress " + pa);
  assert.ok(Math.abs(pb / pa - BASE.tuning.lowPowerSpeed) < 0.05, "low/normal ratio " + pb / pa);
});

test("game over: removing all team-1 units and buildings sets winner 0", () => {
  const s = FC.sim.newGame(BASE);
  s.units = s.units.filter(u => u.team !== 1);
  s.buildings.filter(b => b.team === 1).forEach(b => FC.grid.fill(s.grid, b.tx, b.ty, b.size, b.size, FC.grid.FREE));
  s.buildings = s.buildings.filter(b => b.team !== 1);
  assert.strictEqual(s.over, null);
  FC.sim.step(s, DT);
  assert.ok(s.over, "over is set");
  assert.strictEqual(s.over.winner, 0);
  assert.strictEqual(s.over.loser, 1);
});

console.log(failures ? "\n" + failures + " FAILED" : "\nall passed");
process.exit(failures ? 1 : 0);
