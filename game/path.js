// path.js - A* on the tile grid, 8 directions, no cutting blocked corners.
// Returns a list of world points (tile centres, the last one the exact goal if it is walkable),
// or [] if no route. A blocked goal is swapped for the nearest walkable tile.
// opts (optional): { hover: wreck tiles are blocked, tuning: scar slow factors raise tile costs for legged units }.
FC.path = (function () {
  var G = FC.grid;
  var DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1];
  function find(g, sx, sy, gx, gy, opts) {
    var hv = !!(opts && opts.hover), tun = opts && opts.tuning;
    var s = G.tileOf(g, sx, sy), e = G.tileOf(g, gx, gy), exact = true;
    if (!G.walkable(g, e.tx, e.ty, hv)) { e = G.nearestFree(g, e.tx, e.ty, 30, hv); exact = false; if (!e) return []; }
    if (!G.walkable(g, s.tx, s.ty, hv)) { var ns = G.nearestFree(g, s.tx, s.ty, 6, hv); if (!ns) return []; s = ns; }
    var W = g.w, N = g.w * g.h, start = s.ty * W + s.tx, goal = e.ty * W + e.tx;
    var gs = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
    var heap = [], hf = [];
    function h(i) { var dx = Math.abs(i % W - e.tx), dy = Math.abs(((i / W) | 0) - e.ty); return Math.max(dx, dy) + .414 * Math.min(dx, dy); }
    function push(i, f) {
      heap.push(i); hf.push(f); var k = heap.length - 1;
      while (k > 0) { var p = (k - 1) >> 1; if (hf[p] <= hf[k]) break; swap(p, k); k = p; }
    }
    function swap(a, b) { var t = heap[a]; heap[a] = heap[b]; heap[b] = t; t = hf[a]; hf[a] = hf[b]; hf[b] = t; }
    function pop() {
      var top = heap[0], li = heap.pop(), lf = hf.pop();
      if (heap.length) {
        heap[0] = li; hf[0] = lf; var k = 0;
        for (;;) { var l = 2 * k + 1, r = l + 1, m = k;
          if (l < heap.length && hf[l] < hf[m]) m = l; if (r < heap.length && hf[r] < hf[m]) m = r;
          if (m === k) break; swap(m, k); k = m; }
      }
      return top;
    }
    gs[start] = 0; push(start, h(start));
    var found = false;
    while (heap.length) {
      var c = pop(); if (closed[c]) continue; closed[c] = 1;
      if (c === goal) { found = true; break; }
      var cx = c % W, cy = (c / W) | 0;
      for (var k = 0; k < 8; k++) {
        var nx = cx + DX[k], ny = cy + DY[k];
        if (!G.walkable(g, nx, ny, hv)) continue;
        if (k >= 4 && (!G.walkable(g, cx + DX[k], cy, hv) || !G.walkable(g, cx, cy + DY[k], hv))) continue;
        var n = ny * W + nx, ng = gs[c] + (k >= 4 ? 1.414 : 1) / (tun ? G.slow(g, nx, ny, hv, tun) : 1);
        if (ng < gs[n]) { gs[n] = ng; from[n] = c; push(n, ng + h(n)); }
      }
    }
    if (!found) return [];
    var tiles = [];
    for (var i = goal; i !== start; i = from[i]) tiles.push(i);
    tiles.reverse();
    var pts = tiles.map(function (i) { return G.centre(g, i % W, (i / W) | 0); });
    if (exact && pts.length) pts[pts.length - 1] = { x: gx, y: gy };
    else if (exact) pts.push({ x: gx, y: gy });
    return smooth(g, { x: sx, y: sy }, pts, hv, tun);
  }
  // Drop waypoints that a straight walk can skip (line of sight sampled every half tile).
  // With `slowOk` false, a straight line may not cross slow (scarred) tiles either, so smoothing
  // keeps the detours A* chose around craters and wrecks.
  function clear(g, a, b, hover, tuning) {
    var d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(d / (g.T * .5));
    for (var i = 1; i <= n; i++) {
      var t = G.tileOf(g, a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n);
      if (!G.walkable(g, t.tx, t.ty, hover)) return false;
      if (tuning && G.slow(g, t.tx, t.ty, hover, tuning) < 1) return false;
    }
    return true;
  }
  function smooth(g, s, pts, hover, tuning) {
    var out = [], cur = s, i = 0;
    while (i < pts.length) {
      var j = pts.length - 1;
      while (j > i && !clear(g, cur, pts[j], hover, tuning)) j--;
      out.push(pts[j]); cur = pts[j]; i = j + 1;
    }
    return out;
  }
  return { find: find, clear: clear };
})();
