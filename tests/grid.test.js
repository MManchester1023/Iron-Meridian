"use strict";
// Headless tests for the power grid (stations, pylons, relays), day and night, and terrain scars.
// Run: node tests/grid.test.js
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
               tuning: load("tuning.json"), map: load("maps/skirmish.json"), crystalVariants: 3, wreckVariants: 3, ai: load("ai.json") };
const DT = 1 / 30, T = BASE.tuning.tile;
const GR = BASE.tuning.grid, DN = BASE.tuning.dayNight, SC = BASE.tuning.scars;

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
  FC.sim.addBuilding(s, "hq", 1, 34, 34, true);                 // keeps team 1 alive
  const a = FC.grid.centre(s.grid, 1, 38); FC.sim.addUnit(s, "trooper", 0, a.x, a.y);   // keeps team 0 alive
  return s;
}
const tc = (s, tx, ty) => FC.grid.centre(s.grid, tx, ty);
const B = (s, type, team, tx, ty, done) => FC.sim.addBuilding(s, type, team, tx, ty, done !== false);
const power = s => FC.sim.updatePower(s);
const near = (a, b, e) => Math.abs(a - b) <= (e || 1e-6);

// ---------------------------------------------------------------- power grid
test("grid: a barracks in station range is powered, a far one is not, and only the powered one produces", () => {
  const s = blank();
  B(s, "reactor", 0, 10, 10);
  const near1 = B(s, "barracks", 0, 14, 10), far = B(s, "barracks", 0, 10, 30);
  power(s);
  assert.ok(FC.sim.edgeDist(s, s.buildings.find(b => b.type === "reactor").x, s.buildings.find(b => b.type === "reactor").y, near1) <= GR.stationArea);
  assert.strictEqual(near1.powered, true); assert.strictEqual(far.powered, false);
  assert.ok(FC.sim.working(s, near1)); assert.ok(!FC.sim.working(s, far));
  assert.ok(FC.sim.produce(s, near1.id, "trooper")); assert.ok(FC.sim.produce(s, far.id, "trooper"));
  run(s, 3);
  const trained = s.units.filter(u => u.team === 0 && u.type === "trooper").length > 1;
  assert.ok(trained || near1.queue[0].progress > 0, "powered barracks progresses");
  assert.strictEqual(far.queue[0].progress, 0, "unpowered barracks makes no progress");
});

test("grid: a finished pylon near a reactor powers a far barracks that was dark without it; a link is recorded", () => {
  const s = blank();
  const r = B(s, "reactor", 0, 10, 10), bk = B(s, "barracks", 0, 20, 10);
  power(s);
  assert.strictEqual(bk.powered, false, "dark without the pylon");
  const p = B(s, "pylon", 0, 15, 10);
  power(s);
  assert.strictEqual(p.powered, true, "pylon picks up power");
  assert.strictEqual(bk.powered, true, "pylon powers the barracks");
  assert.ok(s.gridLinks.some(l => l.a === r.id && l.b === p.id && l.team === 0), "link reactor -> pylon");
  assert.ok(near(s.teams[0].powerUse, -BASE.buildings.barracks.power), "powered barracks counted in powerUse");
});

// A line of pylons ~8 m apart east of a reactor on tile row 20.
function pylonLine(s, n) {
  const r = B(s, "reactor", 0, 2, 20), ps = [];
  for (let i = 0; i < n; i++) ps.push(B(s, "pylon", 0, 6 + 4 * i, 20));
  power(s);
  return { r, ps };
}

test("grid: pylons beyond maxChain are dark; a relay at the end of the powered part restarts the count", () => {
  const s = blank(), { r, ps } = pylonLine(s, 7);
  const ok = ps.filter(p => p.powered).length;
  assert.ok(ok >= 3 && ok < 7, "some pylons powered, the far ones not: " + ok);
  ps.forEach((p, i) => { assert.strictEqual(p.powered, i < ok, "pylon " + i + " chain " + p.chain); if (p.powered) assert.ok(p.chain <= GR.maxChain); });
  assert.ok(ps[ok - 1].chain + 8 > GR.maxChain, "first dark pylon is beyond the limit");
  // relay close to the last powered pylon but off the line, reaching on to the dark ones
  const last = ps[ok - 2];
  const relay = B(s, "relay", 0, Math.floor(last.tx / 1) + 0, 22);
  power(s);
  assert.strictEqual(relay.powered, true, "relay is on the grid, chain " + relay.chain);
  assert.ok(relay.chain <= GR.maxChain);
  const lit = ps.filter(p => p.powered).length;
  assert.ok(lit > ok, "relay powers further pylons: " + ok + " -> " + lit);
});

test("grid: an unfinished pylon does not conduct", () => {
  const s = blank();
  B(s, "reactor", 0, 10, 10);
  const bk = B(s, "barracks", 0, 20, 10), p = B(s, "pylon", 0, 15, 10, false);
  power(s);
  assert.strictEqual(p.powered, false); assert.strictEqual(bk.powered, false);
  p.built = 1; power(s);
  assert.strictEqual(bk.powered, true, "finishing it connects");
});

test("grid: powerUse counts powered consumers only; an unpowered refinery does not take unloads", () => {
  const s = blank();
  B(s, "reactor", 0, 10, 10);
  const ok = B(s, "refinery", 0, 14, 10), dark = B(s, "refinery", 0, 10, 30);
  power(s);
  assert.ok(ok.powered && !dark.powered);
  assert.ok(near(s.teams[0].powerUse, -BASE.buildings.refinery.power), "powerUse " + s.teams[0].powerUse);
  const mk = (ref) => {
    const t = tc(s, ref.tx + 3, ref.ty + 1), u = FC.sim.addUnit(s, "harvester", 0, t.x + 2, t.y);
    u.carry = 500; u.order = { type: "harvest", crystal: null, phase: "return" }; return u;
  };
  const hd = mk(dark), c0 = s.teams[0].credits;
  run(s, 10);
  assert.strictEqual(hd.carry, 500, "keeps its load"); assert.strictEqual(s.teams[0].credits, c0, "credits do not rise");
  const s2 = blank(); B(s2, "reactor", 0, 10, 10); const r2 = B(s2, "refinery", 0, 14, 10); power(s2);
  const t2 = tc(s2, r2.tx + 3, r2.ty + 1), h2 = FC.sim.addUnit(s2, "harvester", 0, t2.x + 2, t2.y);
  h2.carry = 500; h2.order = { type: "harvest", crystal: null, phase: "return" };
  const c2 = s2.teams[0].credits;
  run(s2, 10);
  assert.strictEqual(h2.carry, 0, "powered refinery takes the load"); assert.strictEqual(s2.teams[0].credits, c2 + 500);
});

test("grid: wouldPower follows station area, pylon area and chain", () => {
  const s = blank();
  B(s, "reactor", 0, 10, 10); power(s);
  assert.strictEqual(FC.sim.wouldPower(s, 0, "barracks", 14, 10), true);
  assert.strictEqual(FC.sim.wouldPower(s, 0, "barracks", 10, 30), false);
  assert.strictEqual(FC.sim.wouldPower(s, 0, "pylon", 15, 10), true, "pylon within area");
  assert.strictEqual(FC.sim.wouldPower(s, 0, "pylon", 30, 10), false, "pylon too far from any node");
  assert.strictEqual(FC.sim.wouldPower(s, 1, "barracks", 14, 10), false, "other team's reactor does not count");
  const s2 = blank(), { ps } = pylonLine(s2, 7);
  const lit = ps.filter(p => p.powered), last = lit[lit.length - 1];
  const tx = last.tx + 4;                                        // within pylonArea of the last powered pylon but past maxChain
  assert.ok(last.chain + 8 > GR.maxChain);
  assert.strictEqual(FC.sim.wouldPower(s2, 0, "pylon", tx, 20), false, "chain too long");
  assert.strictEqual(FC.sim.wouldPower(s2, 0, "pylon", ps[1].tx, 22), true, "short chain, in area");
  assert.strictEqual(FC.sim.wouldPower(s2, 0, "relay", ps[1].tx, 22), true, "relay near a powered pylon");
});

test("AI: a finished building left without power gets a pylon, and ends up powered", () => {
  const s = blank(), ai = FC.ai.create(s, 1);
  const hq = s.buildings.find(b => b.team === 1);
  B(s, "reactor", 1, 34, 28);
  const dark = B(s, "barracks", 1, 22, 34);
  const c = tc(s, 30, 38), drone = FC.sim.addUnit(s, "drone", 1, c.x, c.y);
  s.teams[1].credits = 5000;
  power(s);
  assert.strictEqual(dark.powered, false, "starts dark");
  const n0 = s.buildings.length;
  FC.ai.step(s, ai, 1);
  const tgt = FC.sim.byId(s, drone.order.target);
  assert.strictEqual(drone.order.type, "construct", "drone order " + drone.order.type);
  assert.ok(tgt && tgt.type === "pylon" && tgt.team === 1, "building a pylon");
  assert.ok(s.buildings.length === n0 + 1 && s.buildings.some(b => b.type === "pylon" && b.team === 1));
  for (let i = 0; i < 60 * 30 && !dark.powered; i++) { FC.sim.step(s, DT); FC.ai.step(s, ai, DT); }
  assert.strictEqual(dark.powered, true, "barracks powered after " + s.time.toFixed(1) + " s");
});

// ---------------------------------------------------------------- day and night
test("day/night: daylight is 1 at t=0, 0 in the night, fades through dusk, and repeats", () => {
  const s = blank(), day = DN.cycle * (1 - DN.night);
  assert.strictEqual(FC.sim.daylight(s), 1);
  s.time = day - DN.fade / 2; assert.ok(near(FC.sim.daylight(s), .5, 1e-9), "mid dusk " + FC.sim.daylight(s));
  s.time = day - DN.fade * .9; const a = FC.sim.daylight(s); s.time = day - DN.fade * .1; const b = FC.sim.daylight(s);
  assert.ok(a > b && a < 1 && b > 0, "dusk falls");
  s.time = (day + DN.cycle - DN.fade) / 2; assert.strictEqual(FC.sim.daylight(s), 0);
  s.time = DN.cycle - DN.fade / 2; assert.ok(near(FC.sim.daylight(s), .5, 1e-9), "mid dawn");
  s.time = DN.cycle; assert.strictEqual(FC.sim.daylight(s), 1, "next day");
  s.time = DN.cycle * 3 + (day + DN.cycle - DN.fade) / 2; assert.strictEqual(FC.sim.daylight(s), 0, "later night");
  s.time = DN.cycle + 10; assert.strictEqual(FC.sim.daylight(s), FC.sim.daylight(Object.assign({}, s, { time: 10 })));
});

test("day/night: sight multiplier is nightSight at full night and 1 by day", () => {
  const s = blank();
  assert.strictEqual(FC.sim.sightMul(s), 1);
  s.time = DN.cycle * (1 - DN.night / 2); assert.ok(near(FC.sim.sightMul(s), DN.nightSight, 1e-9));
});

test("day/night: a trooper ignores an enemy between night and day sight at night, not by day", () => {
  const sight = BASE.units.trooper.sight, d = (sight * DN.nightSight + sight) / 2;
  const mk = time => {
    const s = blank(), a = tc(s, 10, 10), u = FC.sim.addUnit(s, "trooper", 0, a.x, a.y);
    FC.sim.addUnit(s, "trooper", 1, a.x + d, a.y);
    s.time = time; run(s, .2); return u;
  };
  assert.strictEqual(mk(DN.cycle * (1 - DN.night / 2)).order.type, "idle", "night");
  assert.strictEqual(mk(0).order.type, "attack", "day");
  const s = blank(), a = tc(s, 10, 10), u = FC.sim.addUnit(s, "trooper", 0, a.x, a.y);
  FC.sim.addUnit(s, "trooper", 1, a.x + sight * DN.nightSight * .7, a.y);
  s.time = DN.cycle * (1 - DN.night / 2); run(s, .2);
  assert.strictEqual(u.order.type, "attack", "close enemy is still spotted at night");
});

test("day/night: fewer tiles are visible at night", () => {
  const s = blank(), a = tc(s, 20, 20);
  FC.sim.addUnit(s, "trooper", 0, a.x, a.y);
  const count = () => s.vision[0].visible.reduce((n, v) => n + v, 0);
  FC.fog.update(s, 1); const day = count();
  s.time = DN.cycle * (1 - DN.night / 2); FC.fog.update(s, 1); const night = count();
  assert.ok(night > 0 && night < day, "day " + day + " night " + night);
  s.time = 0; FC.fog.update(s, 1); assert.strictEqual(count(), day, "back to day");
});

// ---------------------------------------------------------------- terrain scars
test("scars: a plasma bolt leaves a crater on the target's tile", () => {
  const s = blank(), a = tc(s, 10, 10), b = tc(s, 15, 10);
  FC.sim.addUnit(s, "hovertank", 0, a.x, a.y); FC.sim.addUnit(s, "trooper", 1, b.x, b.y);
  assert.strictEqual(s.grid.crater[10 * 40 + 15], 0);
  run(s, 1.5);
  assert.ok(s.grid.crater[10 * 40 + 15] > 0, "crater at the impact tile");
  assert.strictEqual(s.grid.wreck[10 * 40 + 15], 0);
});

test("scars: destroyed hover tank leaves a wreck, a trooper none, buildings wreck their whole footprint", () => {
  const s = blank(), a = tc(s, 10, 10);
  const tank = FC.sim.addUnit(s, "hovertank", 0, a.x, a.y), tr = FC.sim.addUnit(s, "trooper", 0, a.x + 10, a.y);
  tank.hp = 0; tr.hp = 0;
  FC.sim.step(s, DT);
  assert.strictEqual(s.grid.wreck[10 * 40 + 10], 1, "wreck tile");
  assert.strictEqual(s.wrecks.length, 1, "one sprite");
  assert.strictEqual(s.grid.wreck[10 * 40 + 15], 0, "no trooper wreck");
  const r = B(s, "reactor", 0, 20, 10), bk = B(s, "barracks", 0, 25, 20);
  r.hp = 0; bk.hp = 0;
  FC.sim.step(s, DT);
  for (let y = 10; y < 12; y++) for (let x = 20; x < 22; x++) assert.strictEqual(s.grid.wreck[y * 40 + x], 1, "2x2 tile " + x + "," + y);
  for (let y = 20; y < 23; y++) for (let x = 25; x < 28; x++) assert.strictEqual(s.grid.wreck[y * 40 + x], 1, "3x3 tile " + x + "," + y);
  assert.strictEqual(s.grid.block[10 * 40 + 20], 0, "ground is free again");
  assert.ok(s.wrecks.length > 1 + 1, "building sprites added: " + s.wrecks.length);
});

function crossTime(s, u, goalTx, goalTy) {
  const g = tc(s, goalTx, goalTy);
  FC.sim.order(s, [u.id], { type: "move", x: g.x, y: g.y });
  let n = 0; while (u.order.type !== "idle" && n < 5000) { FC.sim.step(s, DT); n++; }
  return n * DT;
}

test("scars: legged units are slowed by craters, hover units are not", () => {
  const timeFor = (type, craters) => {
    const s = blank(), a = tc(s, 5, 10), u = FC.sim.addUnit(s, type, 0, a.x, a.y);
    if (craters) for (let y = 0; y < 40; y++) for (let x = 10; x <= 20; x++) s.grid.crater[y * 40 + x] = 1;
    return crossTime(s, u, 25, 10);
  };
  const v = BASE.units.trooper.speed, dist = 20 * T, L = 11 * T;
  const clean = timeFor("trooper", false), slow = timeFor("trooper", true);
  const expect = (dist - L) / v + L / (v * SC.craterSlow);
  assert.ok(near(clean, dist / v, .2), "clean " + clean);
  assert.ok(near(slow, expect, expect * .08), "slow " + slow + " expected about " + expect);
  assert.ok(slow > clean * 1.2);
  const hc = timeFor("hovertank", false), hs = timeFor("hovertank", true);
  assert.ok(near(hc, hs, 2 * DT), "hover " + hc + " vs " + hs);
  assert.strictEqual(FC.grid.slow({ w: 1, h: 1, crater: [1], wreck: [0] }, 0, 0, true, BASE.tuning), 1);
  assert.strictEqual(FC.grid.slow({ w: 1, h: 1, crater: [1], wreck: [0] }, 0, 0, false, BASE.tuning), SC.craterSlow);
  assert.strictEqual(FC.grid.slow({ w: 1, h: 1, crater: [0], wreck: [1] }, 0, 0, false, BASE.tuning), SC.wreckSlow);
});

function wall(s, gapLo, gapHi) {                                  // rock column at tx=20 with a gap of rows gapLo..gapHi
  for (let y = 0; y < 40; y++) if (y < gapLo || y > gapHi) FC.grid.set(s.grid, 20, y, FC.grid.ROCK);
}
function crosses(g, pts, from, test) {                            // does the walk from `from` over pts touch a tile satisfying test?
  let a = from;
  for (const p of pts) {
    const n = Math.ceil(Math.hypot(p.x - a.x, p.y - a.y) / (g.T * .25));
    for (let i = 0; i <= n; i++) { const t = FC.grid.tileOf(g, a.x + (p.x - a.x) * i / n, a.y + (p.y - a.y) * i / n); if (test(t.tx, t.ty)) return true; }
    a = p;
  }
  return false;
}

test("scars: hover paths avoid wrecks, legged paths may cross; a closed gap blocks hover only", () => {
  const s = blank(), g = s.grid, a = tc(s, 10, 20), b = tc(s, 30, 20);
  wall(s, 10, 30);
  for (let y = 14; y <= 26; y++) g.wreck[y * 40 + 20] = 1;
  const isWreck = (tx, ty) => g.wreck[ty * 40 + tx] === 1;
  const hp = FC.path.find(g, a.x, a.y, b.x, b.y, { hover: true, tuning: BASE.tuning });
  assert.ok(hp.length > 0, "hover finds a way round");
  let prev = a; hp.forEach(p => { assert.ok(FC.path.clear(g, prev, p, true), "segment is clear of wrecks and rock"); prev = p; });
  assert.ok(!crosses(g, hp, a, isWreck), "never touches a wreck tile");
  const lp = FC.path.find(g, a.x, a.y, b.x, b.y, { hover: false, tuning: BASE.tuning });
  assert.ok(lp.length > 0);
  assert.ok(crosses(g, lp, a, isWreck), "legged path takes the short way over the scrap");
  for (let y = 10; y <= 30; y++) g.wreck[y * 40 + 20] = 1;       // close the whole gap
  assert.strictEqual(FC.path.find(g, a.x, a.y, b.x, b.y, { hover: true, tuning: BASE.tuning }).length, 0, "hover has no route");
  assert.ok(FC.path.find(g, a.x, a.y, b.x, b.y, { hover: false, tuning: BASE.tuning }).length > 0, "legged still gets through");
});

test("scars: building over craters and wrecks clears them and the wreck sprites inside the footprint", () => {
  const s = blank(), g = s.grid;
  for (let y = 9; y <= 14; y++) for (let x = 9; x <= 14; x++) { g.crater[y * 40 + x] = 1; }
  const c1 = tc(s, 10, 10), c2 = tc(s, 12, 12), out = tc(s, 15, 10);
  FC.sim.addWreck(s, 10, 10, c1.x, c1.y); FC.sim.addWreck(s, 12, 12, c2.x, c2.y); FC.sim.addWreck(s, 15, 10, out.x, out.y);
  assert.strictEqual(s.wrecks.length, 3);
  assert.ok(FC.sim.canPlace(s, "barracks", 10, 10), "scars do not block placing");
  B(s, "barracks", 0, 10, 10);
  for (let y = 10; y < 13; y++) for (let x = 10; x < 13; x++) { assert.strictEqual(g.crater[y * 40 + x], 0); assert.strictEqual(g.wreck[y * 40 + x], 0); }
  assert.strictEqual(g.crater[9 * 40 + 10], 1, "craters outside stay");
  assert.strictEqual(g.wreck[10 * 40 + 15], 1, "wreck outside stays");
  assert.strictEqual(s.wrecks.length, 1); assert.strictEqual(s.wrecks[0].tx, 15);
});

process.exit(failures ? 1 : 0);
