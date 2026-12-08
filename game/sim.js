// sim.js - the game state and rules, with no drawing (node tests run it headless).
// Positions are world metres (y up the screen). Buildings sit on whole tiles: (tx, ty) is the
// bottom-left tile of a size x size footprint, and (x, y) its centre.
FC.sim = (function () {
  var G = FC.grid, U = FC.util;

  // opts.factions: [team 0, team 1] faction keys (data/factions.json); default Union for both.
  function newGame(data, opts) {
    var T = data.tuning.tile, m = data.map, fs = (opts && opts.factions) || [];
    var s = { time: 0, data: data, grid: G.create(m.w, m.h, T), nextId: 1, units: [], buildings: [], crystals: [],
              shots: [], effects: [], wrecks: [], gridLinks: [], over: null,
              teams: [0, 1].map(function (i) { return { credits: data.tuning.startCredits, powerGen: 0, powerUse: 0, faction: fs[i] || "union" }; }) };
    (m.rocks || []).forEach(function (r) { G.fill(s.grid, r[0], r[1], r[2], r[3], G.ROCK); });
    var rnd = U.rng(m.seed || 1);
    (m.crystals || []).forEach(function (f) {             // a field: crystal nodes scattered in radius r tiles
      for (var dy = -f.r; dy <= f.r; dy++) for (var dx = -f.r; dx <= f.r; dx++) {
        if (dx * dx + dy * dy > f.r * f.r || rnd() < .45 || !G.walkable(s.grid, f.x + dx, f.y + dy)) continue;
        var c = G.centre(s.grid, f.x + dx, f.y + dy);
        s.crystals.push({ id: s.nextId++, x: c.x + (rnd() - .5) * T * .4, y: c.y + (rnd() - .5) * T * .4,
                          amount: data.tuning.crystalPerCluster, variant: (rnd() * data.crystalVariants) | 0 });
      }
    });
    m.start.forEach(function (st) {                // start entries name a type, or a role that each team's faction fills
      st.buildings.forEach(function (b) { addBuilding(s, b.type || typeFor(s, st.team, "building", b.role), st.team, b.x, b.y, true); });
      st.units.forEach(function (u) { var c = G.centre(s.grid, u.x, u.y); addUnit(s, u.type || typeFor(s, st.team, "unit", u.role), st.team, c.x, c.y); });
    });
    updatePower(s);
    if (FC.fog) FC.fog.init(s);
    return s;
  }

  // The type a team's faction uses for a role ("hq", "power", "builder", "harvester", ...); null if it has none.
  function typeFor(s, team, kind, role) {
    var D = kind === "building" ? s.data.buildings : s.data.units, f = s.teams[team].faction;
    for (var k in D) if (k.charAt(0) !== "_" && D[k].role === role && D[k].faction === f) return k;
    return null;
  }
  function roleOf(s, e) { return (e.kind === "unit" ? s.data.units[e.type] : s.data.buildings[e.type]).role; }
  function isAir(s, u) { return u.kind === "unit" && !!s.data.units[u.type].air; }
  // Can unit u's weapon hit t? Aircraft only with weapon.air; ground targets unless weapon.ground is false.
  function canHit(s, u, t) {
    var w = s.data.units[u.type].weapon;
    return !!w && (isAir(s, t) ? !!w.air : w.ground !== false);
  }

  function addUnit(s, type, team, x, y) {
    var d = s.data.units[type];
    var u = { id: s.nextId++, kind: "unit", type: type, team: team, x: x, y: y, hp: d.hp, maxHp: d.hp,
              facing: team === 0 ? Math.PI / 4 : -3 * Math.PI / 4, order: { type: "idle" }, path: [], cooldown: 0, carry: 0, xp: 0, rank: 0 };
    s.units.push(u);
    return u;
  }

  function canPlace(s, type, tx, ty) {
    var n = s.data.buildings[type].size, T = s.grid.T;
    if (!G.areaFree(s.grid, tx, ty, n, n)) return false;
    return !s.crystals.some(function (c) { return c.amount > 0 && c.x >= tx * T && c.x < (tx + n) * T && c.y >= ty * T && c.y < (ty + n) * T; });
  }

  function addBuilding(s, type, team, tx, ty, complete) {
    var d = s.data.buildings[type], n = d.size, T = s.grid.T;
    var b = { id: s.nextId++, kind: "building", type: type, team: team, tx: tx, ty: ty, size: n,
              x: (tx + n / 2) * T, y: (ty + n / 2) * T, hp: complete ? d.hp : 1, maxHp: d.hp,
              built: complete ? 1 : 0, queue: [], rally: null };
    G.fill(s.grid, tx, ty, n, n, G.BUILDING);
    clearScars(s, tx, ty, n);                      // building over craters and wrecks levels them
    s.buildings.push(b);
    // units standing on the new footprint step off it
    s.units.forEach(function (u) {
      var t = G.tileOf(s.grid, u.x, u.y);
      if (t.tx >= tx && t.tx < tx + n && t.ty >= ty && t.ty < ty + n) { var f = G.nearestFree(s.grid, t.tx, t.ty, 10, s.data.units[u.type].hover); if (f) { var c = G.centre(s.grid, f.tx, f.ty); u.x = c.x; u.y = c.y; } }
    });
    return b;
  }

  function byId(s, id) {
    for (var i = 0; i < s.units.length; i++) if (s.units[i].id === id) return s.units[i];
    for (i = 0; i < s.buildings.length; i++) if (s.buildings[i].id === id) return s.buildings[i];
    for (i = 0; i < s.crystals.length; i++) if (s.crystals[i].id === id) return s.crystals[i];
    return null;
  }

  function hasBuilt(s, team, type) { return s.buildings.some(function (b) { return b.team === team && b.type === type && b.built >= 1; }); }

  // Why a team cannot start this building or unit now: null if it can.
  function blocker(s, team, kind, type) {
    var d = kind === "building" ? s.data.buildings[type] : s.data.units[type];
    if (d.faction && d.faction !== s.teams[team].faction) return "Another faction's";
    var req = (d.requires || []).filter(function (r) { return !hasBuilt(s, team, r); });
    if (req.length) return "Needs " + req.map(function (r) { return s.data.buildings[r].name; }).join(", ");
    if (d.general && s.units.some(function (u) { return u.team === team && u.type === type; }) ||
        d.general && s.buildings.some(function (b) { return b.team === team && b.queue.some(function (q) { return q.type === type; }); }))
      return "Only one General at a time";
    if (s.teams[team].credits < d.cost) return "Not enough credits";
    return null;
  }

  // ---- power grid ----
  // Stations (power > 0: HQ, reactor) are powered and power buildings within stationArea. A pylon or
  // relay picks power up from a powered station / pylon / relay within its own area, if the pylon
  // chain from the last station or relay stays within maxChain metres, and powers buildings within
  // its area. A relay starts the chain count again. Buildings that use power (power < 0) and are not
  // covered stop working entirely. Credits for power: gen from finished stations, use from powered
  // finished consumers; use above gen is low power (slower production), as before.
  function isStation(s, b) { return (s.data.buildings[b.type].power || 0) > 0; }
  function gridKind(s, type) { return s.data.buildings[type].grid; }
  function areaOf(s, type) {
    var gr = s.data.tuning.grid, k = gridKind(s, type);
    return k === "pylon" ? gr.pylonArea : k === "relay" ? gr.relayArea : (s.data.buildings[type].power || 0) > 0 ? gr.stationArea : 0;
  }
  function chainBase(s, b) { return isStation(s, b) || gridKind(s, b.type) === "relay" ? 0 : b.chain; }
  function needsPower(s, b) { return (s.data.buildings[b.type].power || 0) < 0; }
  // A building does its job (production, refinery docking) only when finished and powered.
  function working(s, b) { return b.built >= 1 && b.powered && !(b.stun > 0); }   // stun: EMP Storm

  function updatePower(s) {
    var gr = s.data.tuning.grid;
    s.teams.forEach(function (t) { t.powerGen = 0; t.powerUse = 0; });
    var nodes = [], open = [];
    s.buildings.forEach(function (b) {
      b.chain = Infinity; b.from = null;
      b.powered = !needsPower(s, b) && !gridKind(s, b.type);       // stations and power-neutral buildings
      if (b.built < 1 || !(isStation(s, b) || gridKind(s, b.type))) return;
      nodes.push(b);
      if (isStation(s, b)) { b.chain = 0; open.push(b); }
    });
    while (open.length) {                          // spread along pylons and relays, shortest chain first enough here
      var a = open.shift(), base = chainBase(s, a);
      nodes.forEach(function (n) {
        if (n.team !== a.team || n === a || isStation(s, n)) return;
        if (edgeDist(s, n.x, n.y, a) > areaOf(s, n.type)) return;
        var d = base + U.dist(a.x, a.y, n.x, n.y);
        if (d > gr.maxChain || d >= n.chain) return;
        n.chain = d; n.from = a.id; n.powered = true; open.push(n);
      });
    }
    s.gridLinks = nodes.filter(function (n) { return n.from; }).map(function (n) { return { a: n.from, b: n.id, team: n.team }; });
    var live = nodes.filter(function (n) { return isStation(s, n) || n.powered; });
    s.buildings.forEach(function (b) {
      if (needsPower(s, b)) b.powered = live.some(function (p) { return p.team === b.team && edgeDist(s, p.x, p.y, b) <= areaOf(s, p.type); });
      if (b.built < 1) return;
      var p = s.data.buildings[b.type].power || 0, t = s.teams[b.team];
      if (p > 0) t.powerGen += p; else if (p < 0 && b.powered) t.powerUse -= p;
    });
  }

  // Would a building of `type` placed at tile (tx, ty) be powered (pylons / relays: linked to the grid)?
  function wouldPower(s, team, type, tx, ty) {
    var d = s.data.buildings[type], n = d.size, T = s.grid.T, gr = s.data.tuning.grid;
    var fake = { kind: "building", x: (tx + n / 2) * T, y: (ty + n / 2) * T, size: n };
    if (!needsPower(s, { type: type }) && !gridKind(s, type)) return true;
    return s.buildings.some(function (a) {
      if (a.team !== team || a.built < 1 || !(isStation(s, a) || a.powered) || !(isStation(s, a) || gridKind(s, a.type))) return false;
      if (gridKind(s, type)) return edgeDist(s, fake.x, fake.y, a) <= areaOf(s, type) && chainBase(s, a) + U.dist(a.x, a.y, fake.x, fake.y) <= gr.maxChain;
      return edgeDist(s, a.x, a.y, fake) <= areaOf(s, a.type);
    });
  }
  function lowPower(s, team) { var t = s.teams[team]; return t.powerUse > t.powerGen; }

  // ---- orders (from the player's input or an AI) ----
  function order(s, ids, cmd) {
    var us = ids.map(function (id) { return byId(s, id); }).filter(function (u) { return u && u.kind === "unit"; });
    if (cmd.type === "move" || cmd.type === "attackMove") {
      // spread the group on a small grid around the target so they do not pile onto one point
      var n = us.length, side = Math.ceil(Math.sqrt(n)), gap = 2.2;
      us.forEach(function (u, i) {
        var ox = (i % side - (side - 1) / 2) * gap, oy = (Math.floor(i / side) - (side - 1) / 2) * gap;
        moveTo(s, u, cmd.x + ox, cmd.y + oy);
        u.order = cmd.type === "move" || !s.data.units[u.type].weapon ? { type: "move" } : { type: "attackMove", x: cmd.x + ox, y: cmd.y + oy, pathed: true };
      });
    } else if (cmd.type === "attack") {
      var t = byId(s, cmd.target);
      us.forEach(function (u) { if (t && canHit(s, u, t)) { u.order = { type: "attack", target: t.id }; u.path = []; u.repath = 0; } });
    } else if (cmd.type === "harvest") {
      us.forEach(function (u) { if (s.data.units[u.type].harvester) { u.order = { type: "harvest", crystal: cmd.crystal, phase: "go" }; u.path = []; } });
    } else if (cmd.type === "build") {
      var u = us.find(function (q) { return s.data.units[q.type].builder; });
      if (!u || blocker(s, u.team, "building", cmd.building) || !canPlace(s, cmd.building, cmd.tx, cmd.ty)) return false;
      s.teams[u.team].credits -= s.data.buildings[cmd.building].cost;
      var b = addBuilding(s, cmd.building, u.team, cmd.tx, cmd.ty, false);
      u.order = { type: "construct", target: b.id }; u.path = [];
      return b;
    } else if (cmd.type === "construct") {
      var bb = byId(s, cmd.target);
      us.forEach(function (q) { if (s.data.units[q.type].builder && bb && bb.built < 1) { q.order = { type: "construct", target: bb.id }; q.path = []; } });
    } else if (cmd.type === "ability") {          // special attack on a target: every selected unit whose ability is ready
      var at = byId(s, cmd.target);
      us.forEach(function (q) { if (at && canUse(s, q, at)) { q.order = { type: "ability", target: at.id }; q.path = []; q.repath = 0; } });
    } else if (cmd.type === "stop") {
      us.forEach(function (q) { q.order = { type: "idle" }; q.path = []; });
    }
    return true;
  }

  function produce(s, buildingId, unitType) {
    var b = byId(s, buildingId);
    if (!b || b.built < 1 || (s.data.buildings[b.type].produces || []).indexOf(unitType) < 0) return false;
    if (blocker(s, b.team, "unit", unitType) || b.queue.length >= 5) return false;
    s.teams[b.team].credits -= s.data.units[unitType].cost;
    b.queue.push({ type: unitType, progress: 0 });
    return true;
  }

  function cancel(s, buildingId, index) {
    var b = byId(s, buildingId); if (!b || !b.queue[index]) return false;
    s.teams[b.team].credits += s.data.units[b.queue[index].type].cost;
    b.queue.splice(index, 1);
    return true;
  }

  function moveTo(s, u, x, y) {
    var g = s.grid;
    if (isAir(s, u)) u.path = [{ x: U.clamp(x, 0, g.w * g.T), y: U.clamp(y, 0, g.h * g.T) }];   // aircraft fly straight
    else u.path = FC.path.find(g, u.x, u.y, x, y, { hover: !!s.data.units[u.type].hover, tuning: s.data.tuning });
    u.goal = { x: x, y: y };
  }

  // Distance from a point to an entity's edge (buildings: their footprint square).
  function edgeDist(s, x, y, e) {
    if (e.kind !== "building") return U.dist(x, y, e.x, e.y) - (e.kind === "unit" ? s.data.units[e.type].radius : 0);
    var h = e.size * s.grid.T / 2, dx = Math.max(Math.abs(x - e.x) - h, 0), dy = Math.max(Math.abs(y - e.y) - h, 0);
    return Math.hypot(dx, dy);
  }

  function enemies(s, team) {
    return s.units.filter(function (u) { return u.team !== team; }).concat(s.buildings.filter(function (b) { return b.team !== team; }));
  }

  // ---- step ----
  function step(s, dt) {
    if (s.over) return;
    s.time += dt;
    updatePower(s);
    s.buildings.forEach(function (b) { if (b.stun) b.stun = Math.max(0, b.stun - dt); stepBuilding(s, b, dt); });
    s.units.forEach(function (u) { stepUnit(s, u, dt); });
    if (FC.powers) FC.powers.step(s, dt);
    separate(s);
    stepShots(s, dt);
    s.effects = s.effects.filter(function (e) { e.t += dt; return e.t < e.life; });
    cleanup(s);
    if (FC.fog) FC.fog.update(s, dt);
  }

  function stepBuilding(s, b, dt) {
    if (!working(s, b) || !b.queue.length) return;
    var q = b.queue[0], d = s.data.units[q.type];
    q.progress += dt / d.buildTime * (lowPower(s, b.team) ? s.data.tuning.lowPowerSpeed : 1);
    if (q.progress < 1) return;
    var u = spawnNear(s, b, q.type);
    if (u) { b.queue.shift(); if (b.rally && !s.data.units[q.type].harvester) { moveTo(s, u, b.rally.x, b.rally.y); u.order = { type: "move" }; } }
  }

  // Put a new unit on a free tile just outside the building's front (+x side, where the doors are).
  function spawnNear(s, b, type) {
    var f = G.nearestFree(s.grid, b.tx + b.size, b.ty + (b.size >> 1), 12, s.data.units[type].hover);
    if (!f) return null;
    var c = G.centre(s.grid, f.tx, f.ty), u = addUnit(s, type, b.team, c.x, c.y);
    u.facing = 0;
    if (s.data.units[type].harvester) u.order = { type: "harvest", crystal: null, phase: "go" };
    return u;
  }

  function stepUnit(s, u, dt) {
    var d = s.data.units[u.type], o = u.order, heal = vet(s).heal[u.rank];
    u.cooldown = Math.max(0, u.cooldown - dt);
    if (u.abilityCd) u.abilityCd = Math.max(0, u.abilityCd - dt);
    if (u.phase) u.phase = Math.max(0, u.phase - dt);              // Phase Shift: untouchable, can't fire
    if (u.slowT) u.slowT = Math.max(0, u.slowT - dt);              // Gravity Well: half speed
    if (u.life !== undefined && (u.life -= dt) <= 0) { u.hp = 0; return; }   // temporary units (Drone Deployment)
    if (u.stun) { u.stun = Math.max(0, u.stun - dt); return; }      // EMP Storm: shut down
    if (o.type === "ability") { stepAbility(s, u, dt); return; }
    if (heal) u.hp = Math.min(u.maxHp, u.hp + heal * u.maxHp * dt);   // Heroic units repair themselves
    if (o.type === "attack") {
      var t = byId(s, o.target);
      if (!t || t.hp <= 0 || t.team === u.team || (o.auto && edgeDist(s, u.x, u.y, t) > Math.max(reach(s, u) * 1.5, o.leash || 0))) {
        u.order = o.then || { type: "idle" }; u.order.pathed = false; u.path = []; return;   // attack-move resumes
      }
      if (o.auto && t.kind === "building" && (u.recheck = (u.recheck || 0) - dt) <= 0) {   // shooting a building: switch to an enemy unit that turns up
        u.recheck = .5; var un = spot(s, u);
        if (un && un.kind === "unit") { o.target = un.id; o.leash = 0; u.path = []; t = un; }
      }
      var td = edgeDist(s, u.x, u.y, t);
      if (td < (d.weapon.minRange || 0)) {           // artillery: too close to fire, back away
        if (!u.path.length) { var away = Math.atan2(u.y - t.y, u.x - t.x), r = d.weapon.minRange + 3; moveTo(s, u, t.x + Math.cos(away) * r, t.y + Math.sin(away) * r); }
        follow(s, u, dt); return;
      }
      if (td <= d.weapon.range) { u.path = []; fire(s, u, t, dt); return; }
      u.repath = (u.repath || 0) - dt;
      if (!u.path.length || u.repath <= 0) { moveTo(s, u, t.x, t.y); u.repath = 1; }
      follow(s, u, dt);
      return;
    }
    if (o.type === "construct") {
      var b = byId(s, o.target);
      if (!b || b.built >= 1) { u.order = { type: "idle" }; u.path = []; return; }
      if (edgeDist(s, u.x, u.y, b) <= s.data.tuning.buildRange) {
        u.path = []; u.facing = U.angleTo(u.facing, Math.atan2(b.y - u.y, b.x - u.x), 6 * dt);
        var bd = s.data.buildings[b.type], was = b.built;
        b.built = Math.min(1, b.built + dt / bd.buildTime);
        b.hp = Math.min(b.maxHp, b.hp + (b.built - was) * b.maxHp);
        if (b.built >= 1) { u.order = { type: "idle" }; onBuilt(s, b); }
        return;
      }
      if (!u.path.length) moveTo(s, u, b.x, b.y);
      follow(s, u, dt);
      return;
    }
    if (o.type === "harvest") { harvest(s, u, dt); return; }
    if (o.type === "move") { if (!follow(s, u, dt)) u.order = { type: "idle" }; return; }
    // idle or attack-moving: armed units take on the nearest enemy they can see
    var seen = d.weapon ? spot(s, u) : null;
    if (seen) { u.order = { type: "attack", target: seen.id, auto: true, then: o.type === "attackMove" ? o : null }; u.path = []; return; }
    if (o.type === "attackMove") {
      if (!o.pathed) { moveTo(s, u, o.x, o.y); o.pathed = true; }
      if (!follow(s, u, dt)) u.order = { type: "idle" };
    }
  }

  // ---- abilities (units.ability): ordered on a target; the unit closes to ability.range, uses it, then idles ----
  function canUse(s, u, t) {
    var a = s.data.units[u.type].ability;
    return !!a && !u.abilityCd && t.team !== u.team && t.hp > 0 && (!isAir(s, t) || !!a.air);
  }
  function stepAbility(s, u, dt) {
    var a = s.data.units[u.type].ability, t = byId(s, u.order.target);
    if (!t || t.hp <= 0 || u.abilityCd) { u.order = { type: "idle" }; u.path = []; return; }
    if (edgeDist(s, u.x, u.y, t) > a.range) {
      u.repath = (u.repath || 0) - dt;
      if (!u.path.length || u.repath <= 0) { moveTo(s, u, t.x, t.y); u.repath = 1; }
      follow(s, u, dt); return;
    }
    u.path = []; u.facing = U.angleTo(u.facing, Math.atan2(t.y - u.y, t.x - u.x), 8 * dt);
    if (a.kind === "fpv")                          // FPV Strike: a kamikaze drone that homes on the target and blows up
      s.shots.push({ kind: "fpv", team: u.team, x: u.x, y: u.y, tx: t.x, ty: t.y, target: t.id, damage: a.damage * vet(s).damage[u.rank], from: u.id,
                     speed: a.speed, homing: true, splash: a.splash || 0, air: isAir(s, t), z0: 1.5, z1: alt(s, t), len0: Math.max(1, U.dist(u.x, u.y, t.x, t.y)) });
    u.abilityCd = a.cooldown;
    u.order = { type: "idle" };
  }

  // How far a unit looks for targets: its own sight, or its weapon range when that is longer (artillery fires on
  // what the rest of its team can see).
  function reach(s, u) { var d = s.data.units[u.type]; return Math.max(d.sight * sightMul(s), (d.weapon && d.weapon.range) || 0); }

  // Nearest enemy the unit can hit: within its own sight, or within weapon range if its team sees it (fog on).
  // Enemy units come before buildings.
  function spot(s, u) {
    var d = s.data.units[u.type], own = d.sight * sightMul(s), far = reach(s, u), min = (d.weapon && d.weapon.minRange) || 0;
    var best = null, bd = Infinity, bestB = null, bdB = Infinity;
    enemies(s, u.team).forEach(function (e) {
      var k = edgeDist(s, u.x, u.y, e);
      if (k >= far || k < min || !canHit(s, u, e)) return;
      if (k >= own && !(s.vision && FC.fog && FC.fog.sees(s, u.team, e))) return;
      if (e.kind === "unit") { if (k < bd) { bd = k; best = e; } }
      else if (k < bdB) { bdB = k; bestB = e; }
    });
    return best || bestB;
  }

  // A unit shot at while idle, attack-moving or auto-firing at a building turns on the shooter if it can hit it,
  // wherever the shot came from (a move order is obeyed).
  function retaliate(s, t, k) {
    if (t.kind !== "unit" || !k || k.hp <= 0 || k.team === t.team || !s.data.units[t.type].weapon || !canHit(s, t, k)) return;
    var o = t.order, cur = o.type === "attack" && byId(s, o.target);
    if (!(o.type === "idle" || o.type === "attackMove" || (o.type === "attack" && o.auto && (!cur || cur.kind === "building")))) return;
    t.order = { type: "attack", target: k.id, auto: true, leash: edgeDist(s, t.x, t.y, k) + 10, then: o.type === "attackMove" ? o : o.then || null };
    t.path = [];
  }

  function onBuilt(s, b) {
    var free = s.data.buildings[b.type].freeUnit;
    if (free) spawnNear(s, b, free);
  }

  function harvest(s, u, dt) {
    var o = u.order, h = s.data.units[u.type].harvester;
    if (o.phase === "go") {
      var c = o.crystal && byId(s, o.crystal);
      if (!c || c.amount <= 0) {
        c = nearest(s.crystals.filter(function (k) { return k.amount > 0; }), u.x, u.y);
        if (!c) { u.order = { type: "idle" }; return; }
        o.crystal = c.id; u.path = [];
      }
      var reach = h.reach || 1.6;                     // Siphon: mines with a beam from h.reach metres
      if (U.dist(u.x, u.y, c.x, c.y) < reach) { o.phase = "mine"; o.timer = h.harvestTime; u.path = []; return; }
      if (!u.path.length) moveTo(s, u, c.x, c.y);
      if (!follow(s, u, dt) && U.dist(u.x, u.y, c.x, c.y) >= reach) { o.phase = "mine"; o.timer = h.harvestTime; }  // as close as it gets
    } else if (o.phase === "mine") {
      o.timer -= dt;
      if (o.timer > 0) return;
      var k = byId(s, o.crystal), take = k ? Math.min(h.capacity - u.carry, k.amount) : 0;
      if (k) { k.amount -= take; u.carry += take; }
      o.phase = u.carry > 0 ? "return" : "go"; u.path = [];
    } else if (o.phase === "return") {
      var r = nearest(s.buildings.filter(function (b) { return b.team === u.team && roleOf(s, b) === "refinery" && working(s, b); }), u.x, u.y);
      if (!r) return;                              // wait with the load until there is a refinery
      if (edgeDist(s, u.x, u.y, r) <= 1.5) { o.phase = "unload"; o.timer = h.unloadTime; o.refinery = r.id; u.path = []; return; }
      if (!u.path.length) moveTo(s, u, r.x + r.size * s.grid.T / 2 + 1, r.y);   // the dock is on the +x side
      if (!follow(s, u, dt) && edgeDist(s, u.x, u.y, r) > 1.5) moveTo(s, u, r.x, r.y);
    } else if (o.phase === "unload") {
      o.timer -= dt;
      if (o.timer > 0) return;
      s.teams[u.team].credits += u.carry; u.carry = 0; o.phase = "go"; u.path = [];
    }
  }

  function nearest(list, x, y) {
    var best = null, bd = Infinity;
    list.forEach(function (e) { var d = U.dist(x, y, e.x, e.y); if (d < bd) { bd = d; best = e; } });
    return best;
  }

  // Walk along the path. Returns false once there is nowhere left to go.
  function follow(s, u, dt) {
    if (!u.path.length) return false;
    var d = s.data.units[u.type], p = u.path[0], dx = p.x - u.x, dy = p.y - u.y, L = Math.hypot(dx, dy);
    var here = G.tileOf(s.grid, u.x, u.y), stepLen = d.speed * dt * (d.air ? 1 : G.slow(s.grid, here.tx, here.ty, d.hover, s.data.tuning)) * (u.slowT ? .5 : 1);
    u.facing = U.angleTo(u.facing, Math.atan2(dy, dx), 8 * dt);
    if (L <= stepLen) { u.x = p.x; u.y = p.y; u.path.shift(); return true; }
    u.x += dx / L * stepLen; u.y += dy / L * stepLen;
    return true;
  }

  // Push overlapping units apart, never onto a blocked tile.
  function separate(s) {
    var us = s.units;
    for (var i = 0; i < us.length; i++) for (var j = i + 1; j < us.length; j++) {
      var a = us[i], b = us[j], ra = s.data.units[a.type].radius, rb = s.data.units[b.type].radius;
      if (!s.data.units[a.type].air !== !s.data.units[b.type].air) continue;   // aircraft pass over ground units
      var dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = (ra + rb) * .8;
      if (d >= min) continue;
      if (d < 1e-6) { dx = 1; dy = 0; d = 1; }
      var push = (min - d) / 2 * .5, px = dx / d * push, py = dy / d * push;
      nudge(s, a, -px, -py); nudge(s, b, px, py);
    }
  }
  function nudge(s, u, dx, dy) {
    var t = G.tileOf(s.grid, u.x + dx, u.y + dy);
    if (isAir(s, u) ? G.inside(s.grid, t.tx, t.ty) : G.walkable(s.grid, t.tx, t.ty, s.data.units[u.type].hover)) { u.x += dx; u.y += dy; }
  }

  function fire(s, u, t, dt) {
    var w = s.data.units[u.type].weapon, want = Math.atan2(t.y - u.y, t.x - u.x);
    u.facing = U.angleTo(u.facing, want, 8 * dt);
    if (u.phase || u.cooldown > 0 || Math.abs(Math.atan2(Math.sin(want - u.facing), Math.cos(want - u.facing))) > .3) return;
    u.cooldown = w.cooldown;
    var dmg = w.damage * vet(s).damage[u.rank], z0 = alt(s, u), z1 = alt(s, t);
    if (w.pierce) pierce(s, u, t, w, dmg);
    else if (w.kind === "rail" || w.kind === "arc") {   // instant hit, drawn as a fading beam (arc: a jagged one)
      damage(s, t, dmg, u.id);
      s.effects.push({ kind: "beam", arc: w.kind === "arc", team: u.team, x: u.x, y: u.y, tx: t.x, ty: t.y, z0: z0, z1: z1, t: 0, life: .18 });
      if (w.chain) chain(s, u, t, w, dmg);
    } else {                                       // a shot travels to where the target is now (homing: follows it)
      s.shots.push({ kind: w.kind, team: u.team, x: u.x, y: u.y, tx: t.x, ty: t.y, target: t.id, damage: dmg, from: u.id, speed: SHOT_SPEED[w.kind] || 30,
                     homing: !!w.homing, splash: w.splash || 0, air: isAir(s, t), z0: z0, z1: z1, len0: Math.max(1, U.dist(u.x, u.y, t.x, t.y)) });
    }
  }
  var SHOT_SPEED = { plasma: 30, bolt: 34, shell: 40, rocket: 22, missile: 26 };
  var CRATERS = { plasma: 1, shell: 1, rocket: 1, fpv: 1 };          // shots that scar the ground where they land
  // Height a shot or beam leaves / meets a thing at (aircraft fly at units.air metres).
  function alt(s, e) { return e.kind === "unit" ? (s.data.units[e.type].air || 0) + 1.2 : 1; }

  // Arc: the hit jumps on to up to w.chain more enemies the weapon can hit, each within w.chainRange
  // of the last one hit, at w.chainDamage of the damage.
  function chain(s, u, t, w, dmg) {
    var hit = [t.id], last = t, all = enemies(s, u.team);
    for (var i = 0; i < w.chain; i++) {
      var next = null, bd = w.chainRange;
      all.forEach(function (e) { if (hit.indexOf(e.id) >= 0 || e.hp <= 0 || !canHit(s, u, e)) return; var k = edgeDist(s, last.x, last.y, e); if (k < bd) { bd = k; next = e; } });
      if (!next) return;
      damage(s, next, dmg * (w.chainDamage || 1), u.id);
      s.effects.push({ kind: "beam", arc: true, team: u.team, x: last.x, y: last.y, tx: next.x, ty: next.y, z0: alt(s, last), z1: alt(s, next), t: 0, life: .18 });
      hit.push(next.id); last = next;
    }
  }

  // Lance: a beam out to full range through the target that hits every enemy it can hit on the line.
  function pierce(s, u, t, w, dmg) {
    var a = Math.atan2(t.y - u.y, t.x - u.x), ex = u.x + Math.cos(a) * w.range, ey = u.y + Math.sin(a) * w.range;
    enemies(s, u.team).forEach(function (e) {
      if (!canHit(s, u, e)) return;
      var px = e.x - u.x, py = e.y - u.y, along = px * Math.cos(a) + py * Math.sin(a), off = Math.abs(-px * Math.sin(a) + py * Math.cos(a));
      var half = e.kind === "building" ? e.size * s.grid.T / 2 : s.data.units[e.type].radius;
      if (along >= 0 && along <= w.range + half && off <= half + .6) damage(s, e, dmg, u.id);
    });
    s.effects.push({ kind: "beam", team: u.team, x: u.x, y: u.y, tx: ex, ty: ey, z0: alt(s, u), z1: 1, t: 0, life: .3 });
  }

  function stepShots(s, dt) {
    s.shots = s.shots.filter(function (p) {
      var t = byId(s, p.target);
      if (p.homing && t && t.hp > 0) { p.tx = t.x; p.ty = t.y; }
      var dx = p.tx - p.x, dy = p.ty - p.y, L = Math.hypot(dx, dy), st = p.speed * dt;
      if (L > st) { p.x += dx / L * st; p.y += dy / L * st; return true; }
      p.x = p.tx; p.y = p.ty;
      if (t && t.hp > 0 && edgeDist(s, p.tx, p.ty, t) < 1.5) damage(s, t, p.damage, p.from);
      if (p.splash) enemies(s, p.team).forEach(function (e) {     // splash: half damage to others on the same level
        if (e !== t && isAir(s, e) === p.air && edgeDist(s, p.tx, p.ty, e) < p.splash) damage(s, e, p.full ? p.damage : p.damage / 2, p.from);
      });
      if (!p.air && CRATERS[p.kind]) crater(s, p.tx, p.ty);
      s.effects.push({ kind: "burst", team: p.team, x: p.tx, y: p.ty, z: p.air ? p.z1 : 0, size: p.splash ? p.splash / 2 : 0, t: 0, life: .3 });
      return false;
    });
  }

  // ---- veterancy: the unit that lands the killing hit gains the victim's cost as xp ----
  function vet(s) { return s.data.tuning.veterancy; }

  function damage(s, t, n, fromId) {
    if (t.hp <= 0 || t.phase) return;
    if (t.kind === "unit") n *= vet(s).damageTaken[t.rank];
    t.hp -= n;
    if (fromId == null) return;
    var k = byId(s, fromId);
    if (t.hp > 0) { retaliate(s, t, k); return; }
    if (k && k.kind === "unit" && k.hp > 0 && k.team !== t.team)
      gainXp(s, k, (t.kind === "unit" ? s.data.units[t.type] : s.data.buildings[t.type]).cost);
  }

  // Ranks come at xp of (own cost x vet.xp[rank]): 1x, 2x, 4x by default.
  function gainXp(s, u, n) {
    var v = vet(s), cost = s.data.units[u.type].cost;
    var was = u.rank;
    u.xp += n;
    while (u.rank < v.xp.length && u.xp >= v.xp[u.rank] * cost) u.rank++;
    if (u.rank > was) s.effects.push({ kind: "promote", unit: u.id, team: u.team, rank: u.rank, x: u.x, y: u.y, t: 0, life: 1.2 });
  }

  // ---- terrain scars ----
  function hashTile(tx, ty) { return ((tx * 73856093) ^ (ty * 19349663)) >>> 0; }
  function crater(s, x, y) {
    var g = s.grid, t = G.tileOf(g, x, y);
    if (G.at(g, t.tx, t.ty) !== G.FREE) return;
    g.crater[t.ty * g.w + t.tx] = 1 + hashTile(t.tx, t.ty) % 3;     // 1..3: drawn size variant
  }
  // Wreck on a free tile; x === null marks the tile without a sprite (building rubble between sprites).
  function addWreck(s, tx, ty, x, y) {
    var g = s.grid;
    if (G.at(g, tx, ty) !== G.FREE || g.wreck[ty * g.w + tx]) return;
    g.wreck[ty * g.w + tx] = 1;
    if (x !== null) s.wrecks.push({ id: s.nextId++, kind: "wreck", tx: tx, ty: ty, x: x, y: y, variant: hashTile(tx, ty) % (s.data.wreckVariants || 3) });
  }
  function clearScars(s, tx, ty, n) {
    var g = s.grid;
    for (var y = ty; y < ty + n; y++) for (var x = tx; x < tx + n; x++) if (G.inside(g, x, y)) { g.crater[y * g.w + x] = 0; g.wreck[y * g.w + x] = 0; }
    s.wrecks = s.wrecks.filter(function (w) { var t = G.tileOf(g, w.x, w.y); return !(t.tx >= tx && t.tx < tx + n && t.ty >= ty && t.ty < ty + n); });
  }

  // ---- day and night ----
  // 1 in full day, 0 in full night. Each cycle: day (fading to dusk at its end), then night (dawn at its end).
  function daylight(s) {
    var dn = s.data.tuning.dayNight; if (!dn) return 1;
    var c = dn.cycle, t = s.time % c, day = c * (1 - dn.night), f = dn.fade;
    if (t < day - f) return 1;
    if (t < day) return (day - t) / f;
    if (t < c - f) return 0;
    return (t - (c - f)) / f;
  }
  function sightMul(s) { var dn = s.data.tuning.dayNight; return dn ? dn.nightSight + (1 - dn.nightSight) * daylight(s) : 1; }

  function cleanup(s) {
    s.units = s.units.filter(function (u) {
      if (u.hp > 0) return true;
      if (s.data.units[u.type].wreck) { var t = G.tileOf(s.grid, u.x, u.y); addWreck(s, t.tx, t.ty, u.x, u.y); }
      s.effects.push({ kind: "explosion", x: u.x, y: u.y, size: s.data.units[u.type].radius, t: 0, life: .6 });
      return false;
    });
    s.buildings = s.buildings.filter(function (b) {
      if (b.hp > 0) return true;
      G.fill(s.grid, b.tx, b.ty, b.size, b.size, G.FREE);
      for (var ty = b.ty; ty < b.ty + b.size; ty++) for (var tx = b.tx; tx < b.tx + b.size; tx++) {
        var sprite = (tx - b.tx) % 2 === 0 && (ty - b.ty) % 2 === 0, w = Math.min(2, b.size - (tx - b.tx)), h = Math.min(2, b.size - (ty - b.ty));
        addWreck(s, tx, ty, sprite ? (tx + w / 2) * s.grid.T : null, (ty + h / 2) * s.grid.T);   // one scrap sprite per 2x2 tiles
      }
      s.effects.push({ kind: "explosion", x: b.x, y: b.y, size: b.size * s.grid.T / 2, t: 0, life: 1.2 });
      return false;
    });
    s.crystals = s.crystals.filter(function (c) { return c.amount > 0; });
    [0, 1].forEach(function (team) {
      var alive = s.buildings.some(function (b) { return b.team === team; }) || s.units.some(function (u) { return u.team === team; });
      if (!alive && !s.over) s.over = { loser: team, winner: 1 - team, time: s.time };
    });
  }

  return { newGame: newGame, addUnit: addUnit, addBuilding: addBuilding, canPlace: canPlace, byId: byId, blocker: blocker,
           order: order, produce: produce, spot: spot, updatePower: updatePower, cancel: cancel, step: step, lowPower: lowPower, edgeDist: edgeDist, hasBuilt: hasBuilt, damage: damage, gainXp: gainXp,
           working: working, wouldPower: wouldPower, canUse: canUse, typeFor: typeFor, roleOf: roleOf, isAir: isAir, canHit: canHit, needsPower: needsPower, areaOf: areaOf, daylight: daylight, sightMul: sightMul, crater: crater, addWreck: addWreck };
})();
