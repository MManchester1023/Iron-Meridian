// fog.js - fog of war, per team, per tile. Each tile is unexplored (never seen: black shroud),
// explored (seen before: terrain shows, dimmed) or visible (inside the sight of one of the team's
// units or finished-or-not buildings right now). Enemy units show only on visible tiles; enemy
// buildings seen once stay on the map as a remembered "ghost" until the tile is seen again empty.
// The enemy AI obeys it too (see ai.js).
FC.fog = (function () {
  var G = FC.grid;
  var EVERY = 0.1;                                  // seconds between updates

  function init(s) {
    var n = s.grid.w * s.grid.h;
    s.vision = s.teams.map(function () { return { seen: new Uint8Array(n), visible: new Uint8Array(n), memory: {} }; });
    s.fogT = 0;
    update(s, EVERY);
  }

  function update(s, dt) {
    if (!s.vision) return;
    s.fogT -= dt;
    if (s.fogT > 0) return;
    s.fogT = EVERY;
    var g = s.grid, T = g.T;
    s.vision.forEach(function (v, team) {
      if (v.all) { v.seen.fill(1); v.visible.fill(1); }
      else v.visible.fill(0);
      if (!v.all) {
      var k = FC.sim.sightMul(s);                    // night shortens sight
      s.units.forEach(function (u) { if (u.team === team) reveal(g, v, u.x, u.y, s.data.units[u.type].sight * k); });
      s.buildings.forEach(function (b) { if (b.team === team) reveal(g, v, b.x, b.y, (s.data.buildings[b.type].sight || 8) * k + b.size * T / 2); });
      }
      // remember enemy buildings that are in view; forget ghosts whose ground is in view and empty
      var here = {};
      s.buildings.forEach(function (b) {
        if (b.team === team) return;
        here[b.id] = true;
        if (seesBuilding(s, team, b)) v.memory[b.id] = { id: b.id, kind: "building", type: b.type, team: b.team, tx: b.tx, ty: b.ty, size: b.size, x: b.x, y: b.y, built: b.built, hp: b.hp, maxHp: b.maxHp, ghost: true };
      });
      Object.keys(v.memory).forEach(function (id) {
        var m = v.memory[id];
        if (!here[id] && v.visible[G.tileOf(g, m.x, m.y).ty * g.w + G.tileOf(g, m.x, m.y).tx]) delete v.memory[id];
      });
    });
  }

  function reveal(g, v, x, y, r) {
    var T = g.T, t0 = Math.floor((x - r) / T), t1 = Math.floor((x + r) / T), u0 = Math.floor((y - r) / T), u1 = Math.floor((y + r) / T), r2 = r * r;
    for (var ty = Math.max(0, u0); ty <= Math.min(g.h - 1, u1); ty++) for (var tx = Math.max(0, t0); tx <= Math.min(g.w - 1, t1); tx++) {
      var dx = (tx + .5) * T - x, dy = (ty + .5) * T - y;
      if (dx * dx + dy * dy <= r2) { var i = ty * g.w + tx; v.visible[i] = 1; v.seen[i] = 1; }
    }
  }

  // 0 unexplored, 1 explored, 2 visible. No vision data (headless tests without fog): everything visible.
  function tileState(s, team, tx, ty) {
    if (!s.vision) return 2;
    if (!G.inside(s.grid, tx, ty)) return 0;
    var v = s.vision[team], i = ty * s.grid.w + tx;
    return v.visible[i] ? 2 : v.seen[i] ? 1 : 0;
  }
  function visibleAt(s, team, x, y) { var t = G.tileOf(s.grid, x, y); return tileState(s, team, t.tx, t.ty) === 2; }
  function seenAt(s, team, x, y) { var t = G.tileOf(s.grid, x, y); return tileState(s, team, t.tx, t.ty) >= 1; }

  // A building counts as seen if any of its footprint tiles is visible.
  function seesBuilding(s, team, b) {
    if (!s.vision) return true;
    for (var ty = b.ty; ty < b.ty + b.size; ty++) for (var tx = b.tx; tx < b.tx + b.size; tx++) if (tileState(s, team, tx, ty) === 2) return true;
    return false;
  }

  // Can `team` see this entity now? Own things always; enemy units and shots on visible tiles; buildings by footprint.
  function sees(s, team, e) {
    if (e.team === team) return true;
    if (e.kind === "building") return seesBuilding(s, team, e);
    if (e.kind === undefined && e.amount !== undefined) return seenAt(s, team, e.x, e.y);   // crystals: once explored
    return visibleAt(s, team, e.x, e.y);
  }

  // Enemy buildings remembered but not in view now (drawn as ghosts, can still be targeted).
  function ghosts(s, team) {
    if (!s.vision) return [];
    var v = s.vision[team], out = [];
    Object.keys(v.memory).forEach(function (id) {
      var m = v.memory[id], b = FC.sim.byId(s, m.id);
      if (!b || !seesBuilding(s, team, b)) out.push(m);
    });
    return out;
  }

  // Debug: this team sees everything from now on (other teams' fog keeps updating).
  function revealAll(s, team) { var v = s.vision[team]; v.all = true; v.seen.fill(1); v.visible.fill(1); }

  return { init: init, update: update, tileState: tileState, visibleAt: visibleAt, seenAt: seenAt, sees: sees, ghosts: ghosts, revealAll: revealAll, EVERY: EVERY };
})();
