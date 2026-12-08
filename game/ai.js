// ai.js - the skirmish opponent. Every ai.thinkEvery seconds it looks at its base and gives the
// same orders a player could (FC.sim.order / produce), for whichever faction it plays: keep a builder, follow a build order (with a
// reactor first whenever the next building would run power short), keep harvesters working, train
// troopers and vehicles, defend the base, and send attack waves that grow each time.
// Numbers live in data/ai.json. No cheats: it pays for everything and obeys fog of war (fog.js):
// it reacts only to enemies it can see, attacks buildings it has seen (live or remembered), and
// with nothing known sends waves to the enemy start positions (public in a skirmish), then to the
// nearest ground it has never seen.
FC.ai = (function () {
  var S = FC.sim, G = FC.grid, U = FC.util;

  function create(s, team) {
    return { team: team, t: 0, step: 0, wave: 0, rally: null, attacking: [], lastCount: 0 };
  }

  function mine(s, team, pred) { return s.units.filter(function (u) { return u.team === team && pred(u); }); }
  // Own buildings, optionally only those of a role ("hq", "refinery", ...): the AI thinks in roles so it plays any faction.
  function myBuildings(s, team, role) { return s.buildings.filter(function (b) { return b.team === team && (!role || S.roleOf(s, b) === role); }); }
  function typeOf(s, team, kind, role) { return S.typeFor(s, team, kind, role); }

  function step(s, ai, dt) {
    if (s.over) return;
    ai.t -= dt;
    if (ai.t > 0) return;
    var A = s.data.ai;
    ai.t = A.thinkEvery;
    var team = ai.team, D = s.data, PYLON = typeOf(s, team, "building", "pylon");
    var hq = myBuildings(s, team, "hq")[0];
    var base = hq || myBuildings(s, team)[0];
    if (!base) return;
    if (!ai.rally) ai.rally = rallyPoint(s, base);

    // 1. a builder drone
    var drones = mine(s, team, function (u) { return D.units[u.type].builder; });
    var queued = function (type) { return myBuildings(s, team).reduce(function (n, b) { return n + b.queue.filter(function (q) { return q.type === type; }).length; }, 0); };
    var BUILDER = typeOf(s, team, "unit", "builder"), HARV = typeOf(s, team, "unit", "harvester");
    if (!drones.length && hq && hq.built >= 1 && !queued(BUILDER)) S.produce(s, hq.id, BUILDER);

    // 2. construction: finish anything unfinished, else the next item of the build order
    var drone = drones.find(function (u) { return u.order.type === "idle" || u.order.type === "move"; });
    var next = nextBuilding(s, ai);
    var unfinished = myBuildings(s, team).find(function (b) { return b.built < 1; });
    // power grid: a finished building left without power gets a pylon next to it first; a building
    // with no powered spot left near the base gets a pylon that pushes the grid outward
    var dark = myBuildings(s, team).find(function (b) { return b.built >= 1 && S.needsPower(s, b) && !b.powered; });
    if (drone && unfinished) S.order(s, [drone.id], { type: "construct", target: unfinished.id });
    else if (drone && dark && !S.blocker(s, team, "building", PYLON)) buildPylon(s, ai, drone, base, dark);
    else if (drone) {
      if (next && !S.blocker(s, team, "building", next)) {
        var spot = place(s, ai, base, next);
        if (spot) S.order(s, [drone.id], { type: "build", building: next, tx: spot.tx, ty: spot.ty });
        else if (S.needsPower(s, { type: next }) && !S.blocker(s, team, "building", PYLON)) buildPylon(s, ai, drone, base, null);
      }
    }

    // 3. production: harvesters first, then army, saving up for the next building first
    var reserve = A.creditReserve + (next && !unfinished ? D.buildings[next].cost : 0);
    var refineries = myBuildings(s, team, "refinery").filter(function (b) { return b.built >= 1; }).length;
    var harvesters = mine(s, team, function (u) { return D.units[u.type].harvester; }).length + queued(HARV);
    myBuildings(s, team).forEach(function (b) {
      if (b.built < 1 || b.queue.length >= A.maxQueue) return;
      var can = D.buildings[b.type].produces || [];
      if (can.indexOf(HARV) >= 0 && harvesters < refineries * A.harvestersPerRefinery) {
        if (S.produce(s, b.id, HARV)) harvesters++;
        return;
      }
      if (s.teams[team].credits < reserve + 200) return;
      // army: a weighted pick of roles (ai.json mix, per building role) among what this building makes
      var mix = A.mix[S.roleOf(s, b)], pick = null;
      if (mix) {
        var have = {}; can.forEach(function (u) { have[D.units[u].role] = u; });
        var avail = {}; Object.keys(mix).forEach(function (r) { if (have[r]) avail[r] = mix[r]; });
        var r = Object.keys(avail).length ? mixPick(avail, ai.step++) : null;
        pick = r && have[r];
      }
      if (pick) { S.produce(s, b.id, pick); b.rally = { x: ai.rally.x, y: ai.rally.y }; }
    });
    // harvesters that stopped (e.g. no crystals near) get pointed at crystals again
    mine(s, team, function (u) { return D.units[u.type].harvester && u.order.type === "idle"; })
      .forEach(function (u) { S.order(s, [u.id], { type: "harvest", crystal: null }); });

    // 3b. abilities: a unit whose ability is ready uses it on the most costly enemy unit it can see
    // within range (worth at least abilityMinValue), then goes back to what it was doing
    mine(s, team, function (u) { return D.units[u.type].ability && !u.abilityCd && u.order.type !== "ability"; }).forEach(function (u) {
      var a = D.units[u.type].ability, best = null, bv = A.abilityMinValue || 0;
      s.units.forEach(function (e) {
        if (e.team === team || !sees(s, team, e) || !S.canUse(s, u, e) || S.edgeDist(s, u.x, u.y, e) > a.range) return;
        var v = D.units[e.type].cost; if (v >= bv) { bv = v; best = e; }
      });
      if (best) S.order(s, [u.id], { type: "ability", target: best.id });
    });

    // 4. defence: enemies near any of our buildings pull in the home army
    var army = mine(s, team, function (u) { return D.units[u.type].weapon; });
    ai.attacking = ai.attacking.filter(function (id) { return S.byId(s, id); });
    // ranked units (retreatRank and up) that are badly hurt leave the wave and come home,
    // and stay out of waves (still defending) until healed above retreatHp
    var hurt = function (u) { return u.rank >= A.retreatRank && u.hp < A.retreatHp * u.maxHp; };
    var back = army.filter(function (u) { return hurt(u) && ai.attacking.indexOf(u.id) >= 0; });
    if (back.length) {
      S.order(s, back.map(function (u) { return u.id; }), { type: "move", x: ai.rally.x, y: ai.rally.y });
      ai.attacking = ai.attacking.filter(function (id) { return back.every(function (u) { return u.id !== id; }); });
    }
    var home = army.filter(function (u) { return ai.attacking.indexOf(u.id) < 0; });
    var threat = intruder(s, team, A.defendRadius);
    if (threat) {
      S.order(s, home.filter(function (u) { return u.order.type !== "attack" && u.order.type !== "ability"; }).map(function (u) { return u.id; }), { type: "attack", target: threat.id });
      return;
    }
    // idle home units wait at the rally point
    var stray = home.filter(function (u) { return u.order.type === "idle" && U.dist(u.x, u.y, ai.rally.x, ai.rally.y) > 8; });
    if (stray.length) S.order(s, stray.map(function (u) { return u.id; }), { type: "move", x: ai.rally.x, y: ai.rally.y });

    // 5. attack waves
    var size = Math.min(A.waveMax, A.waveSize + ai.wave * A.waveGrow);
    var fit = home.filter(function (u) { return !hurt(u) && u.order.type !== "ability"; });
    if (s.time >= A.firstWaveAt && fit.length >= size) {
      var target = enemyTarget(s, team, base);
      if (target) {
        var ids = fit.map(function (u) { return u.id; });
        S.order(s, ids, { type: "attackMove", x: target.x, y: target.y });
        ai.attacking = ai.attacking.concat(ids);
        ai.wave++;
      }
    }
    // wave units that finished their attack-move with nothing left there go for the next target
    var done = ai.attacking.map(function (id) { return S.byId(s, id); }).filter(function (u) { return u && u.order.type === "idle"; });
    if (done.length) { var t2 = enemyTarget(s, team, done[0]); if (t2) S.order(s, done.map(function (u) { return u.id; }), { type: "attackMove", x: t2.x, y: t2.y }); }
  }

  // Next building to put up: the build order item not yet covered, but a reactor first if that
  // building would leave power short. After the list: a reactor whenever power runs short.
  function nextBuilding(s, ai) {
    var D = s.data, team = ai.team, A = D.ai, have = {};
    myBuildings(s, team).forEach(function (b) { var r = S.roleOf(s, b); have[r] = (have[r] || 0) + 1; });
    var need = {}, next = null;
    for (var i = 0; i < A.buildOrder.length; i++) {       // build order in roles, filled by the faction's own type
      var k = A.buildOrder[i]; need[k] = (need[k] || 0) + 1;
      if ((have[k] || 0) < need[k]) { next = S.typeFor(s, team, "building", k); if (next) break; }
    }
    var t = s.teams[team], p = next ? D.buildings[next].power || 0 : 0;
    if (t.powerUse - Math.min(p, 0) > t.powerGen) return S.typeFor(s, team, "building", "power");
    return next;
  }

  // Deterministic search outward from the base for a free spot with a gap of free tiles around it.
  // Refineries prefer the spot nearest a crystal.
  function place(s, ai, base, type) {
    var D = s.data, n = D.buildings[type].size, gap = D.ai.buildingGap, g = s.grid;
    var cx = Math.floor(base.x / g.T), cy = Math.floor(base.y / g.T), best = null, bestScore = Infinity;
    var crystals = s.crystals.filter(function (c) { return c.amount > 0 && sees(s, ai.team, c); });
    for (var r = 1; r <= D.ai.baseRadiusTiles; r++) {
      for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        var tx = cx + dx - (n >> 1), ty = cy + dy - (n >> 1);
        if (tx - gap < 0 || ty - gap < 0 || tx + n + gap > g.w || ty + n + gap > g.h) continue;
        if (!G.areaFree(g, tx - gap, ty - gap, n + 2 * gap, n + 2 * gap) || !S.canPlace(s, type, tx, ty)) continue;
        if (!S.wouldPower(s, ai.team, type, tx, ty)) continue;      // only where the power grid reaches
        if (D.buildings[type].role !== "refinery") return { tx: tx, ty: ty };
        var x = (tx + n / 2) * g.T, y = (ty + n / 2) * g.T, score = Infinity;
        crystals.forEach(function (c) { score = Math.min(score, U.dist(x, y, c.x, c.y)); });
        if (score < bestScore) { bestScore = score; best = { tx: tx, ty: ty }; }
      }
    }
    return best;
  }

  // A pylon on a spot linked to the grid: the one closest to `target` (a building left without power),
  // or with no target the one farthest from the base, so the grid grows outward.
  function buildPylon(s, ai, drone, base, target) {
    var D = s.data, gap = D.ai.buildingGap, g = s.grid, T = g.T, PYLON = S.typeFor(s, ai.team, "building", "pylon"), area = S.areaOf(s, PYLON);
    var cx = Math.floor(base.x / T), cy = Math.floor(base.y / T), R = D.ai.baseRadiusTiles, best = null, bs = Infinity;
    for (var ty = cy - R; ty <= cy + R; ty++) for (var tx = cx - R; tx <= cx + R; tx++) {
      if (tx - gap < 0 || ty - gap < 0 || tx + 1 + gap > g.w || ty + 1 + gap > g.h) continue;
      if (!G.areaFree(g, tx - gap, ty - gap, 1 + 2 * gap, 1 + 2 * gap) || !S.canPlace(s, PYLON, tx, ty) || !S.wouldPower(s, ai.team, PYLON, tx, ty)) continue;
      var x = (tx + .5) * T, y = (ty + .5) * T;
      var score = target ? Math.max(S.edgeDist(s, x, y, target) - area, 0) * 100 + S.edgeDist(s, x, y, target) : -U.dist(x, y, base.x, base.y);
      if (score < bs) { bs = score; best = { tx: tx, ty: ty }; }
    }
    if (best) S.order(s, [drone.id], { type: "build", building: PYLON, tx: best.tx, ty: best.ty });
    return best;
  }

  // Where the home army waits: a third of the way from the base toward the map centre.
  function rallyPoint(s, base) {
    var g = s.grid, mx = g.w * g.T / 2, my = g.h * g.T / 2;
    var p = { x: base.x + (mx - base.x) / 3, y: base.y + (my - base.y) / 3 }, t = G.tileOf(g, p.x, p.y), f = G.nearestFree(g, t.tx, t.ty, 10);
    return f ? G.centre(g, f.tx, f.ty) : p;
  }

  function intruder(s, team, radius) {
    var mineB = myBuildings(s, team), best = null, bd = radius;
    s.units.forEach(function (u) {
      if (u.team === team || !sees(s, team, u)) return;
      mineB.forEach(function (b) { var d = S.edgeDist(s, u.x, u.y, b); if (d < bd) { bd = d; best = u; } });
    });
    return best;
  }

  // The enemy building nearest to `from` (units if no buildings are left).
  // What to attack: the nearest enemy building it can see or remembers, else a visible enemy unit,
  // else an enemy start position it has not seen yet, else the nearest never-seen tile (a point).
  function enemyTarget(s, team, from) {
    var list = s.buildings.filter(function (b) { return b.team !== team && sees(s, team, b); });
    if (FC.fog && s.vision) list = list.concat(FC.fog.ghosts(s, team));
    if (!list.length) list = s.units.filter(function (u) { return u.team !== team && sees(s, team, u); });
    if (!list.length) list = scoutPoints(s, team);
    var best = null, bd = Infinity;
    list.forEach(function (e) { var d = U.dist(from.x, from.y, e.x, e.y); if (d < bd) { bd = d; best = e; } });
    return best;
  }

  function sees(s, team, e) { return !FC.fog || !s.vision || FC.fog.sees(s, team, e); }

  // Enemy start spots not yet explored; failing that, every never-seen tile (thinned to every 4th).
  function scoutPoints(s, team) {
    if (!FC.fog || !s.vision) return [];
    var g = s.grid, T = g.T, out = [];
    s.data.map.start.forEach(function (st) {
      if (st.team === team || !st.buildings.length) return;
      var b = st.buildings[0], n = s.data.buildings[b.type || S.typeFor(s, st.team, "building", b.role)].size, x = (b.x + n / 2) * T, y = (b.y + n / 2) * T;
      if (!FC.fog.seenAt(s, team, x, y)) out.push({ x: x, y: y });
    });
    if (out.length) return out;
    for (var ty = 1; ty < g.h; ty += 4) for (var tx = 1; tx < g.w; tx += 4)
      if (FC.fog.tileState(s, team, tx, ty) === 0 && G.walkable(g, tx, ty)) out.push(G.centre(g, tx, ty));
    return out;
  }

  // Weighted round robin over {type: weight}, deterministic by counter.
  function mixPick(mix, k) {
    var seq = [];
    Object.keys(mix).forEach(function (t) { for (var i = 0; i < mix[t]; i++) seq.push(t); });
    return seq[k % seq.length];
  }

  return { create: create, step: step, nextBuilding: nextBuilding, place: place };
})();
