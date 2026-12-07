"use strict";
// Headless tests for the enemy AI under fog of war (game/ai.js with game/fog.js loaded).
// Run: node tests/aifog.test.js   (tests/ai.test.js covers the AI without fog.)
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
const DT = 1 / 30;

let failures = 0;
function test(name, fn) {
  try { fn(); console.log("PASS  " + name); }
  catch (e) { failures++; console.log("FAIL  " + name + "\n      " + String(e.stack || e.message).split("\n").slice(0, 4).join("\n      ")); }
}
function tick(s, ai) { FC.ai.step(s, ai, DT); FC.sim.step(s, DT); }

test("1. with nothing seen, the first wave heads for the enemy start position", () => {
  const s = FC.sim.newGame(BASE), ai = FC.ai.create(s, 1);
  const hq0 = s.buildings.find(b => b.team === 0 && b.type === "hq");
  let goal = null, seenBefore = false;
  for (let i = 0; i < 30 * 400 && !goal; i++) {
    tick(s, ai);
    if (s.buildings.some(b => b.team === 0 && FC.fog.sees(s, 1, b))) seenBefore = true;
    const u = s.units.find(u => u.team === 1 && (u.order.type === "attackMove" || (u.order.then && u.order.then.type === "attackMove")));
    if (u) goal = u.order.type === "attackMove" ? u.order : u.order.then;
  }
  assert.ok(goal, "no wave within 400 s");
  assert.ok(!seenBefore, "test setup: the AI had already seen a team-0 building");
  const d = Math.hypot(goal.x - hq0.x, goal.y - hq0.y);
  assert.ok(d < 8, "wave goal is " + d.toFixed(1) + " m from the team-0 HQ");
});

test("2. defence ignores an intruder the AI cannot see, reacts once it can", () => {
  const s = FC.sim.newGame(BASE), ai = FC.ai.create(s, 1);
  for (let i = 0; i < 30 * 200; i++) tick(s, ai);
  const G = FC.grid, g = s.grid, mine = s.buildings.filter(b => b.team === 1);
  // a walkable tile 20-27 m from team-1 buildings (inside defendRadius 28) that team 1 cannot see
  let spot = null;
  for (let ty = 0; ty < g.h && !spot; ty++) for (let tx = 0; tx < g.w && !spot; tx++) {
    if (!G.walkable(g, tx, ty)) continue;
    const c = G.centre(g, tx, ty), d = Math.min(...mine.map(b => FC.sim.edgeDist(s, c.x, c.y, b)));
    if (d > 20 && d < 27 && !FC.fog.visibleAt(s, 1, c.x, c.y)) spot = c;
  }
  assert.ok(spot, "no unseen spot inside the defend radius");
  const tr = FC.sim.addUnit(s, "trooper", 0, spot.x, spot.y);
  tr.hp = tr.maxHp = 1e6;
  let everSeen = false, badOrder = false;
  for (let i = 0; i < 30 * 3; i++) {
    tr.order = { type: "move" }; tr.path = [];               // holds still: no wandering into view
    tick(s, ai);
    if (FC.fog.sees(s, 1, tr)) everSeen = true;
    if (!everSeen && s.units.some(u => u.team === 1 && u.order.type === "attack" && u.order.target === tr.id)) badOrder = true;
  }
  assert.ok(!badOrder, "team 1 ordered an attack on a trooper it had never seen");
  // walk it right up to a team-1 building: now the home army must react
  const b = mine[0]; tr.x = b.x + b.size; tr.y = b.y; let reacted = false;
  for (let i = 0; i < 30 * 5 && !reacted; i++) { tick(s, ai); reacted = s.units.some(u => u.team === 1 && u.order.type === "attack" && u.order.target === tr.id); }
  assert.ok(reacted, "team 1 did not react to a visible intruder");
});

test("3. AI vs passive player with fog still finishes the game within 10 min", () => {
  const s = FC.sim.newGame(BASE), ai = FC.ai.create(s, 1);
  for (let i = 0; i < 30 * 600 && !s.over; i++) tick(s, ai);
  assert.ok(s.over && s.over.winner === 1, "over: " + JSON.stringify(s.over));
});

console.log(failures ? "\n" + failures + " FAILED" : "\nall passed");
process.exit(failures ? 1 : 0);
