"use strict";
// Headless tests: units take on enemies by themselves (spotting, shooting back, artillery on what the team sees).
// Run: node tests/autoattack.test.js
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const ctx = vm.createContext({ Math: Math, console: console });
["util.js", "grid.js", "path.js", "sim.js", "fog.js"].forEach(f =>
  vm.runInContext(fs.readFileSync(path.join(ROOT, "game", f), "utf8"), ctx, { filename: f }));
const FC = vm.runInContext("FC", ctx);
const load = f => JSON.parse(fs.readFileSync(path.join(ROOT, "data", f), "utf8"));
const BASE = { ppm: 16, elevationDeg: 35, ndir: 32, units: load("units.json"), buildings: load("buildings.json"),
               tuning: load("tuning.json"), crystalVariants: 3, ai: load("ai.json"), factions: load("factions.json") };
const DT = 1 / 30;

let failures = 0;
function test(name, fn) {
  try { fn(); console.log("PASS  " + name); }
  catch (e) { failures++; console.log("FAIL  " + name + "\n      " + String(e.stack || e.message).split("\n").slice(0, 4).join("\n      ")); }
}
function run(s, secs) { for (let i = 0; i < Math.round(secs / DT); i++) FC.sim.step(s, DT); }
function blank() {
  const map = { w: 60, h: 60, seed: 1, crystals: [], rocks: [], start: [{ team: 0, buildings: [], units: [] }, { team: 1, buildings: [], units: [] }] };
  const s = FC.sim.newGame(Object.assign({}, BASE, { map: map }), { factions: ["union", "union"] });
  FC.sim.addBuilding(s, "hq", 1, 55, 55, true);
  FC.sim.addBuilding(s, "hq", 0, 1, 55, true);
  return s;
}

test("an idle unit attacks an enemy that comes into sight", () => {
  const s = blank(), a = FC.sim.addUnit(s, "bulldog", 0, 30, 40), b = FC.sim.addUnit(s, "bulldog", 1, 42, 40);
  b.cooldown = 1e9; b.order = { type: "move" };
  run(s, 3);
  assert.strictEqual(a.order.type, "attack"); assert.ok(b.hp < b.maxHp);
});

test("an idle unit shelled from beyond its sight drives at the shooter", () => {
  const s = blank(), a = FC.sim.addUnit(s, "bulldog", 0, 30, 40), h = FC.sim.addUnit(s, "hammerfall", 1, 58, 40);
  FC.sim.order(s, [h.id], { type: "attack", target: a.id });
  run(s, 12);
  assert.strictEqual(a.order.type, "attack"); assert.strictEqual(a.order.target, h.id); assert.ok(h.hp < h.maxHp, "the tank reached and hit the artillery");
});

test("a unit on a move order keeps moving when shot", () => {
  const s = blank(), a = FC.sim.addUnit(s, "bulldog", 0, 30, 40), h = FC.sim.addUnit(s, "hammerfall", 1, 58, 40);
  FC.sim.order(s, [a.id], { type: "move", x: 30, y: 80 }); FC.sim.order(s, [h.id], { type: "attack", target: a.id });
  run(s, 3);
  assert.strictEqual(a.order.type, "move");
});

test("artillery fires on an enemy its team sees beyond its own sight", () => {
  const s = blank(), h = FC.sim.addUnit(s, "hammerfall", 0, 30, 40);
  FC.sim.addUnit(s, "trooper", 0, 48, 40);                                      // spotter
  const b = FC.sim.addUnit(s, "bulldog", 1, 55, 40); b.cooldown = 1e9; b.order = { type: "move" };
  run(s, 6);
  assert.strictEqual(h.order.type, "attack"); assert.strictEqual(h.order.target, b.id);
});

test("artillery does not fire on what nobody on its team sees", () => {
  const s = blank(), h = FC.sim.addUnit(s, "hammerfall", 0, 30, 40);
  const b = FC.sim.addUnit(s, "bulldog", 1, 55, 40); b.cooldown = 1e9; b.order = { type: "move" };
  run(s, 3);
  assert.notStrictEqual(h.order.type, "attack");
});

test("a unit shooting a building turns on an enemy unit that turns up", () => {
  const s = blank(), a = FC.sim.addUnit(s, "bulldog", 0, 30, 40);
  const p = FC.sim.addBuilding(s, "pylon", 1, 17, 20, true);
  run(s, 1);
  assert.strictEqual(a.order.target, p.id, "starts on the pylon");
  const b = FC.sim.addUnit(s, "bulldog", 1, 30, 53); b.cooldown = 1e9; b.order = { type: "move" };
  run(s, 2);
  assert.strictEqual(a.order.target, b.id);
});

if (failures) { console.log(failures + " failed"); process.exit(1); } else console.log("all passed");
