// grid.js - the tile map. A tile is tuning.tile metres; tile (tx, ty) covers
// x in [tx*T, (tx+1)*T), y in [ty*T, (ty+1)*T). y grows up the screen.
// block: 0 free, 1 rock, 2 building. Terrain scars on free ground: crater (slows units on legs)
// and wreck (a scrap pile: legged units climb it slowly, hover units cannot cross it).
// `hover` arguments: true asks for hover units, which treat wreck tiles as blocked.
FC.grid = (function () {
  var FREE = 0, ROCK = 1, BUILDING = 2;
  function create(w, h, T) { return { w: w, h: h, T: T, block: new Uint8Array(w * h), crater: new Uint8Array(w * h), wreck: new Uint8Array(w * h) }; }
  function inside(g, tx, ty) { return tx >= 0 && ty >= 0 && tx < g.w && ty < g.h; }
  function at(g, tx, ty) { return inside(g, tx, ty) ? g.block[ty * g.w + tx] : ROCK; }
  function set(g, tx, ty, v) { if (inside(g, tx, ty)) g.block[ty * g.w + tx] = v; }
  function fill(g, tx, ty, w, h, v) { for (var y = ty; y < ty + h; y++) for (var x = tx; x < tx + w; x++) set(g, x, y, v); }
  function walkable(g, tx, ty, hover) { return at(g, tx, ty) === FREE && !(hover && g.wreck[ty * g.w + tx]); }
  function scar(g, layer, tx, ty) { return inside(g, tx, ty) ? g[layer][ty * g.w + tx] : 0; }
  // Speed multiplier on a tile: craters and wrecks slow legged units; hover units ignore craters.
  function slow(g, tx, ty, hover, tuning) {
    if (hover || !inside(g, tx, ty)) return 1;
    var i = ty * g.w + tx, sc = tuning.scars;
    return g.wreck[i] ? sc.wreckSlow : g.crater[i] ? sc.craterSlow : 1;
  }
  function tileOf(g, x, y) { return { tx: Math.floor(x / g.T), ty: Math.floor(y / g.T) }; }
  function centre(g, tx, ty) { return { x: (tx + .5) * g.T, y: (ty + .5) * g.T }; }
  function areaFree(g, tx, ty, w, h) {
    for (var y = ty; y < ty + h; y++) for (var x = tx; x < tx + w; x++) if (at(g, x, y) !== FREE) return false;
    return true;
  }
  // Nearest walkable tile to (tx, ty), searching outward ring by ring (null if none within maxR).
  function nearestFree(g, tx, ty, maxR, hover) {
    if (walkable(g, tx, ty, hover)) return { tx: tx, ty: ty };
    for (var r = 1; r <= (maxR || 20); r++) {
      var best = null, bd = 1e9;
      for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !walkable(g, tx + dx, ty + dy, hover)) continue;
        var d = dx * dx + dy * dy; if (d < bd) { bd = d; best = { tx: tx + dx, ty: ty + dy }; }
      }
      if (best) return best;
    }
    return null;
  }
  return { FREE: FREE, ROCK: ROCK, BUILDING: BUILDING, create: create, inside: inside, at: at, set: set, fill: fill,
           walkable: walkable, scar: scar, slow: slow, tileOf: tileOf, centre: centre, areaFree: areaFree, nearestFree: nearestFree };
})();
