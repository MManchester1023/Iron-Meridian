// render.js - draws the state on a 2D canvas. Camera: orthographic, 35 degrees down, so a ground
// point (x, y) lands at screen ((x - cam.x) * ppm, -(y - cam.y) * ppm * sin(35)) from the centre,
// the same projection rt.c renders sprites with.
FC.render = (function () {
  var U = FC.util, G = FC.grid;
  var D, ppm, sinE, cosE, pages = [], ground = null;
  var TEAM_COL = ["#5ab4ff", "#ff7a4a"];
  var PLAYER = 0, fogCanvas = null;

  // What the player may see: own things, enemies in view, explored crystals, remembered buildings.
  function seen(s, e) { return !FC.fog || FC.fog.sees(s, PLAYER, e); }
  function inView(s, x, y) { return !FC.fog || FC.fog.visibleAt(s, PLAYER, x, y); }
  function visibleThings(s) {
    var out = [];
    s.crystals.forEach(function (c) { if (seen(s, c)) out.push(c); });
    s.buildings.forEach(function (b) { if (seen(s, b)) out.push(b); });
    if (FC.fog) FC.fog.ghosts(s, PLAYER).forEach(function (g) { out.push(g); });
    s.units.forEach(function (u) { if (seen(s, u)) out.push(u); });
    return out;
  }

  // One pixel per tile: clear where visible, dim where explored, black where never seen. Drawn
  // scaled up with smoothing over the map, which softens the edges.
  function fogImage(s) {
    var g = s.grid;
    if (!fogCanvas) { fogCanvas = document.createElement("canvas"); fogCanvas.width = g.w; fogCanvas.height = g.h; }
    var fx = fogCanvas.getContext("2d"), img = fx.createImageData(g.w, g.h), d = img.data;
    for (var ty = 0; ty < g.h; ty++) for (var tx = 0; tx < g.w; tx++) {
      var st = FC.fog.tileState(s, PLAYER, tx, ty), i = ((g.h - 1 - ty) * g.w + tx) * 4;
      d[i] = 6; d[i + 1] = 7; d[i + 2] = 10; d[i + 3] = st === 2 ? 0 : st === 1 ? 140 : 255;
    }
    fx.putImageData(img, 0, 0);
    return fogCanvas;
  }
  function drawFog(ctx, view, s) {
    if (!FC.fog || !s.vision) return;
    var g = s.grid, a = toScreen(view, 0, g.h * g.T), b = toScreen(view, g.w * g.T, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(fogImage(s), a.x, a.y, b.x - a.x, b.y - a.y);
    ctx.imageSmoothingEnabled = false;
  }

  function init(data, images) {
    D = data; ppm = data.ppm; sinE = Math.sin(data.elevationDeg * Math.PI / 180); cosE = Math.cos(data.elevationDeg * Math.PI / 180);
    pages = images;
  }

  function toScreen(view, x, y, z) {
    return { x: (x - view.cam.x) * ppm + view.w / 2, y: -(y - view.cam.y) * ppm * sinE - (z || 0) * ppm * cosE + view.h / 2 };
  }
  function toWorld(view, sx, sy) {
    return { x: (sx - view.w / 2) / ppm + view.cam.x, y: -(sy - view.h / 2) / (ppm * sinE) + view.cam.y };
  }

  // The terrain, drawn once into its own canvas: dusty ground with noise patches and raised rock blocks.
  function buildGround(s) {
    var g = s.grid, T = g.T, W = Math.ceil(g.w * T * ppm), H = Math.ceil(g.h * T * ppm * sinE) + 40;
    var c = document.createElement("canvas"); c.width = W; c.height = H;
    var x = c.getContext("2d"), rnd = U.rng(D.map.seed || 1);
    x.fillStyle = "#4a4638"; x.fillRect(0, 0, W, H);
    for (var i = 0; i < 2600; i++) {               // dust and scorch patches
      var px = rnd() * W, py = rnd() * H, r = 4 + rnd() * 26, k = rnd();
      x.fillStyle = k < .4 ? "rgba(90,84,66,.35)" : k < .7 ? "rgba(52,50,44,.35)" : k < .9 ? "rgba(110,100,76,.25)" : "rgba(30,34,36,.3)";
      x.beginPath(); x.ellipse(px, py, r, r * sinE, 0, 0, Math.PI * 2); x.fill();
    }
    var th = T * ppm * sinE, tw = T * ppm, rh = 1.6 * ppm * cosE;
    for (var ty = g.h - 1; ty >= 0; ty--) for (var tx = 0; tx < g.w; tx++) {   // back rows first
      if (G.at(g, tx, ty) !== G.ROCK) continue;
      var sx = tx * tw, sy = (g.h - 1 - ty) * th + 20;
      x.fillStyle = "#57534c"; x.fillRect(sx, sy + th - rh, tw, rh + 1);       // front face
      x.fillStyle = "#7d776c"; x.fillRect(sx, sy - rh, tw, th + 1);            // top
      x.fillStyle = "rgba(0,0,0,.18)"; if (rnd() < .5) x.fillRect(sx + rnd() * tw * .6, sy - rh + rnd() * th * .6, tw * .3, th * .3);
    }
    ground = { canvas: c, oy: 20 };
  }

  function drawGround(ctx, view, s) {
    if (!ground) buildGround(s);
    var g = s.grid, o = toScreen(view, 0, g.h * g.T);       // top-left of the map in screen space
    ctx.drawImage(ground.canvas, Math.round(o.x), Math.round(o.y - ground.oy));
    drawCraters(ctx, view, s);
  }

  // Plasma craters on explored ground in view: a dark pit with a pale rim.
  function drawCraters(ctx, view, s) {
    var g = s.grid, T = g.T, a = toWorld(view, 0, 0), b = toWorld(view, view.w, view.h);
    var tx0 = Math.max(0, Math.floor(a.x / T) - 1), tx1 = Math.min(g.w - 1, Math.ceil(b.x / T) + 1);
    var ty0 = Math.max(0, Math.floor(b.y / T) - 1), ty1 = Math.min(g.h - 1, Math.ceil(a.y / T) + 1);
    for (var ty = ty0; ty <= ty1; ty++) for (var tx = tx0; tx <= tx1; tx++) {
      var v = g.crater[ty * g.w + tx];
      if (!v || (FC.fog && s.vision && FC.fog.tileState(s, PLAYER, tx, ty) === 0)) continue;
      var p = toScreen(view, (tx + .5) * T, (ty + .5) * T), r = (.45 + .15 * v) * T * ppm / 2;
      ctx.fillStyle = "rgba(150,140,110,.35)"; ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 1.15, r * 1.15 * sinE, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(24,22,18,.75)"; ctx.beginPath(); ctx.ellipse(p.x, p.y + 1, r * .85, r * .85 * sinE, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Power lines between linked grid nodes (own team, or enemy ones in view), drawn at mast height.
  // General powers that last: Gravity Well (rings closing in), Ion Lance (a beam from the sky), and the
  // flicker on anything shut down by EMP Storm.
  function drawFields(ctx, view, s) {
    (s.fields || []).forEach(function (f) {
      if (!inView(s, f.x, f.y)) return;
      var c = toScreen(view, f.x, f.y);
      if (f.power === "gravitywell") {
        for (var i = 0; i < 3; i++) {
          var k = ((f.t * .8 + i / 3) % 1), r = f.r * ppm * (1 - k);
          ctx.strokeStyle = "rgba(190,120,255," + (.7 * k + .1) + ")"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(c.x, c.y, r, r * sinE, 0, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.fillStyle = "rgba(30,0,50,.6)"; ctx.beginPath(); ctx.ellipse(c.x, c.y, 6, 6 * sinE, 0, 0, Math.PI * 2); ctx.fill();
      } else if (f.power === "ionlance") {
        var top = toScreen(view, f.x, f.y, 60);
        ctx.strokeStyle = "rgba(160,240,255,.35)"; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(c.x, c.y); ctx.stroke();
        ctx.strokeStyle = "rgba(240,255,255,.95)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(c.x, c.y); ctx.stroke();
        var gr = f.r * ppm * (1 + .2 * Math.sin(f.t * 30));
        ctx.fillStyle = "rgba(170,245,255,.55)"; ctx.beginPath(); ctx.ellipse(c.x, c.y, gr, gr * sinE, 0, 0, Math.PI * 2); ctx.fill();
      }
    });
    if (Math.floor(s.time * 8) % 2) return;
    s.units.concat(s.buildings).forEach(function (e) {
      if (!e.stun || !seen(s, e) || !inView(s, e.x, e.y)) return;
      var c = toScreen(view, e.x, e.y, altOf(e) + 1), r = (e.kind === "building" ? e.size * D.tuning.tile / 2 : D.units[e.type].radius) * ppm;
      ctx.strokeStyle = "rgba(120,200,255,.8)"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(c.x, c.y, r, r * sinE, 0, 0, Math.PI * 2); ctx.stroke();
    });
  }

  // While picking a power's target: the General's power range, and a Carpet Bomb / Ion Lance line from its start.
  function drawPowerTarget(ctx, view, s, ui) {
    if (!ui.power || !FC.powers) return;
    var g = FC.powers.general(s, PLAYER); if (!g) return;
    var c = toScreen(view, g.x, g.y), r = FC.powers.range(s, PLAYER) * ppm;
    ctx.strokeStyle = "rgba(255,210,90,.55)"; ctx.setLineDash([4, 4]); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(c.x, c.y, r, r * sinE, 0, 0, Math.PI * 2); ctx.stroke();
    if (ui.powerStart && ui.mouseWorld) {
      var a = toScreen(view, ui.powerStart.x, ui.powerStart.y), b = toScreen(view, ui.mouseWorld.x, ui.mouseWorld.y);
      ctx.strokeStyle = "rgba(255,210,90,.8)"; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  function drawPowerLines(ctx, view, s) {
    (s.gridLinks || []).forEach(function (l) {
      var a = FC.sim.byId(s, l.a), b = FC.sim.byId(s, l.b);
      if (!a || !b || !seen(s, a) || !seen(s, b)) return;
      var p = toScreen(view, a.x, a.y, a.size > 1 ? 2.5 : 3.6), q = toScreen(view, b.x, b.y, b.size > 1 ? 2.5 : 3.6);
      ctx.strokeStyle = l.team === PLAYER ? "rgba(120,210,255,.55)" : "rgba(255,160,90,.55)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
    });
  }

  // Power areas of the player's live stations, pylons and relays (shown while placing or when one is selected).
  function drawPowerAreas(ctx, view, s, all, sel) {
    s.buildings.forEach(function (b) {
      if (b.team !== PLAYER || b.built < 1 || !(all || sel[b.id])) return;
      var r = FC.sim.areaOf(s, b.type); if (!r || !b.powered) return;
      var p = toScreen(view, b.x, b.y), rr = r + b.size * D.tuning.tile / 2;
      ctx.strokeStyle = "rgba(120,210,255,.35)"; ctx.setLineDash([3, 5]); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, rr * ppm, rr * ppm * sinE, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    });
  }

  // Red lightning bolt over a finished building that needs power and has none.
  function noPower(ctx, e, b) {
    var x = Math.round(b.x + b.w / 2), y = Math.round(b.y + b.h * .3);
    ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ff5a4a"; ctx.beginPath();
    ctx.moveTo(x + 1, y - 6); ctx.lineTo(x - 4, y + 1); ctx.lineTo(x, y + 1); ctx.lineTo(x - 1, y + 6); ctx.lineTo(x + 4, y - 1); ctx.lineTo(x, y - 1); ctx.closePath(); ctx.fill();
  }

  // Night: a blue-black wash that deepens as daylight goes.
  function drawNight(ctx, view, s) {
    var k = 1 - FC.sim.daylight(s); if (k <= 0) return;
    ctx.fillStyle = "rgba(8,14,40," + (.45 * k).toFixed(3) + ")"; ctx.fillRect(0, 0, view.w, view.h);
  }

  function cell(name, dir, row) {
    var sh = D.atlas.sheets[name]; if (!sh) return null;
    return (sh.cells[row || 0] || sh.cells[0])[sh.ndir === 1 ? 0 : dir];
  }
  // Sheet row for a unit: squads (units.squad) show one figure fewer per share of hp lost; rows go largest first.
  function unitRow(e) {
    var n = D.units[e.type].squad; if (!n) return 0;
    return n - Math.max(1, Math.ceil(n * e.hp / e.maxHp));
  }
  function altOf(e) { return e.kind === "unit" ? D.units[e.type].air || 0 : 0; }
  function drawSprite(ctx, name, dir, sx, sy, clipFrac, row) {
    var c = cell(name, dir, row); if (!c) return null;
    var img = pages[c[0]], dx = Math.round(sx + c[5]), dy = Math.round(sy + c[6]);
    if (clipFrac === undefined) ctx.drawImage(img, c[1], c[2], c[3], c[4], dx, dy, c[3], c[4]);
    else {                                          // under construction: rises from the ground
      var hh = Math.max(1, Math.round(c[4] * clipFrac));
      ctx.globalAlpha = .28; ctx.drawImage(img, c[1], c[2], c[3], c[4], dx, dy, c[3], c[4]); ctx.globalAlpha = 1;
      ctx.drawImage(img, c[1], c[2] + c[4] - hh, c[3], hh, dx, dy + c[4] - hh, c[3], hh);
    }
    return { x: dx, y: dy, w: c[3], h: c[4] };
  }

  // Screen rectangle of an entity's sprite (for click picking).
  function bounds(view, e) {
    var p = toScreen(view, e.x, e.y, altOf(e)), c;
    if (e.kind === "unit") c = cell(e.type + "_t" + e.team, U.dirIndex(e.facing), unitRow(e));
    else if (e.kind === "building") c = cell(e.type + "_t" + e.team, 0);
    else c = cell("crystal" + e.variant, 0);
    return c ? { x: p.x + c[5], y: p.y + c[6], w: c[3], h: c[4], gy: p.y } : null;
  }

  function ring(ctx, view, e, col) {
    var p = toScreen(view, e.x, e.y), r;
    r = e.kind === "building" ? e.size * D.tuning.tile * .72 : D.units[e.type].radius + .3;
    ctx.strokeStyle = col; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r * ppm, r * ppm * sinE, 0, 0, Math.PI * 2); ctx.stroke();
  }

  function hpBar(ctx, view, e, b) {
    var f = U.clamp(e.hp / e.maxHp, 0, 1), w = e.kind === "building" ? 48 : 22, x = Math.round(b.x + b.w / 2 - w / 2), y = Math.round(b.y - 6);
    ctx.fillStyle = "rgba(0,0,0,.6)"; ctx.fillRect(x - 1, y - 1, w + 2, 5);
    ctx.fillStyle = f > .6 ? "#5fe36a" : f > .3 ? "#f2d04a" : "#ff5a4a"; ctx.fillRect(x, y, Math.round(w * f), 3);
    if (e.kind === "building" && e.built < 1) { ctx.fillStyle = "#7fd8ff"; ctx.fillRect(x, y + 4, Math.round(w * e.built), 2); }
  }

  // Veterancy rank: one gold chevron per rank, left of the health bar.
  function chevrons(ctx, e, b) {
    var x = Math.round(b.x + b.w / 2 - 11) - 8, y = Math.round(b.y - 6);
    ctx.lineWidth = 1.5; ctx.strokeStyle = "rgba(0,0,0,.7)";
    for (var pass = 0; pass < 2; pass++) {
      for (var i = 0; i < e.rank; i++) {
        var cy = y + 4 - i * 3;
        ctx.beginPath(); ctx.moveTo(x - 3, cy - 2); ctx.lineTo(x, cy + 1); ctx.lineTo(x + 3, cy - 2); ctx.stroke();
      }
      ctx.lineWidth = 1; ctx.strokeStyle = "#ffd24a";
    }
  }

  function draw(ctx, view, s, ui) {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#15161a"; ctx.fillRect(0, 0, view.w, view.h);
    drawGround(ctx, view, s);
    var sel = ui.selected;
    // building footprints and rally points
    s.buildings.forEach(function (b) {
      if (!sel[b.id] || !seen(s, b)) return;
      ring(ctx, view, b, TEAM_COL[b.team]);
      if (b.rally) { var a = toScreen(view, b.x, b.y), r = toScreen(view, b.rally.x, b.rally.y);
        ctx.strokeStyle = "rgba(120,220,255,.6)"; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(r.x, r.y); ctx.stroke(); ctx.setLineDash([]); }
    });
    s.units.forEach(function (u) { if (sel[u.id] && seen(s, u)) ring(ctx, view, u, u.team === PLAYER ? "#8dff8a" : "#ff8a6a"); });
    // sprites, back to front (smaller screen y first)
    var list = visibleThings(s).concat(s.wrecks.filter(function (w) { return !FC.fog || !s.vision || FC.fog.seenAt(s, PLAYER, w.x, w.y); }));
    list.forEach(function (e) { e._sy = toScreen(view, e.x, e.y).y + (altOf(e) ? 1e5 : 0); });   // aircraft over everything
    list.sort(function (a, b) { return a._sy - b._sy || a.id - b.id; });
    var margin = 300, bars = [], dark = [];
    list.forEach(function (e) {
      var z = altOf(e), p = toScreen(view, e.x, e.y, z);
      if (p.x < -margin || p.x > view.w + margin || p.y < -margin || p.y > view.h + margin) return;
      var b;
      if (z) {                                     // aircraft: a soft shadow on the ground under them
        var sh = toScreen(view, e.x, e.y), sr = D.units[e.type].radius * ppm;
        ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.beginPath(); ctx.ellipse(sh.x, sh.y, sr, sr * sinE, 0, 0, Math.PI * 2); ctx.fill();
      }
      if (e.kind === "unit") {
        if (e.phase) ctx.globalAlpha = .45;        // Phase Shift: see-through
        b = drawSprite(ctx, e.type + "_t" + e.team, U.dirIndex(e.facing), p.x, p.y, undefined, unitRow(e));
        ctx.globalAlpha = 1;
      }
      else if (e.kind === "building") {
        b = drawSprite(ctx, e.type + "_t" + e.team, 0, p.x, p.y, e.built < 1 ? Math.max(.05, e.built) : undefined);
        if (b && !e.ghost && e.built >= 1 && !e.powered && FC.sim.needsPower(s, e)) dark.push([e, b]);
      }
      else if (e.kind === "wreck") b = drawSprite(ctx, "wreck" + e.variant, 0, p.x, p.y);
      else { ctx.globalAlpha = .45 + .55 * U.clamp(e.amount / D.tuning.crystalPerCluster, 0, 1); b = drawSprite(ctx, "crystal" + e.variant, 0, p.x, p.y); ctx.globalAlpha = 1; }
      if (b && e.kind !== undefined && !e.ghost && (sel[e.id] || (e.hp !== undefined && e.hp < e.maxHp) || e.rank)) bars.push([e, b, sel[e.id] || e.hp < e.maxHp]);
    });
    // shots and effects
    s.shots.forEach(function (p) {
      if (!inView(s, p.x, p.y)) return;
      var left = U.clamp(U.dist(p.x, p.y, p.tx, p.ty) / (p.len0 || 1), 0, 1), z = p.z0 === undefined ? 1.2 : p.z1 + (p.z0 - p.z1) * left;
      if (p.kind === "rocket" || p.kind === "shell") z += Math.sin(Math.PI * (1 - left)) * (p.kind === "rocket" ? 6 : 1.5);   // lobbed
      var a = toScreen(view, p.x, p.y, z), k = p.kind;
      if (k === "missile" || k === "rocket") {     // a bright head with a smoke trail back toward the launcher
        var ang = Math.atan2(p.ty - p.y, p.tx - p.x), tl = k === "rocket" ? 9 : 7;
        ctx.strokeStyle = "rgba(210,210,210,.55)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(a.x - Math.cos(ang) * tl, a.y + Math.sin(ang) * tl * sinE); ctx.stroke();
        ctx.fillStyle = k === "rocket" ? "#ffb050" : "#fff4c0"; ctx.fillRect(a.x - 1.5, a.y - 1.5, 3, 3);
      } else if (k === "fpv") {                    // FPV drone: a small dark quad with four rotor dots and a red light
        var fz = toScreen(view, p.x, p.y, z + 2 * Math.sin(Math.PI * (1 - left)));
        ctx.fillStyle = "#2a2d33"; ctx.fillRect(fz.x - 2, fz.y - 1.5, 4, 3);
        ctx.fillStyle = "rgba(200,205,215,.8)"; [[-3, -2], [3, -2], [-3, 2], [3, 2]].forEach(function (o) { ctx.fillRect(fz.x + o[0] - 1, fz.y + o[1] - .5, 2, 1); });
        ctx.fillStyle = "#ff4a3a"; ctx.fillRect(fz.x - .5, fz.y - .5, 1, 1);
      } else if (k === "shell") {
        ctx.fillStyle = "#ffe08a"; ctx.fillRect(a.x - 1.5, a.y - 1.5, 3, 3);
      } else {                                     // plasma (big) and bolt (small)
        var r = k === "bolt" ? 2 : 3;
        ctx.fillStyle = p.team === 0 ? "#bff0ff" : "#ffd2a0"; ctx.beginPath(); ctx.arc(a.x, a.y, r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.fillRect(a.x - 1, a.y - 1, 2, 2);
      }
    });
    s.effects.forEach(function (e) {
      var k = e.t / e.life;
      if (!inView(s, e.x, e.y) && !(e.kind === "beam" && inView(s, e.tx, e.ty))) return;
      if (e.kind === "beam") {
        var a = toScreen(view, e.x, e.y, e.z0 === undefined ? 1.2 : e.z0), b = toScreen(view, e.tx, e.ty, e.z1 === undefined ? 1 : e.z1);
        ctx.strokeStyle = (e.arc ? "rgba(200,170,255," : e.team === 0 ? "rgba(140,230,255," : "rgba(255,170,90,") + (1 - k) + ")"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(a.x, a.y);
        if (e.arc) for (var j = 1; j < 6; j++) {   // lightning: a jagged line with a fresh zigzag each frame
          var f = j / 6; ctx.lineTo(a.x + (b.x - a.x) * f + (Math.random() - .5) * 8, a.y + (b.y - a.y) * f + (Math.random() - .5) * 8);
        }
        ctx.lineTo(b.x, b.y); ctx.stroke();
      } else if (e.kind === "promote") {         // rank-up: a gold ring rising off the unit
        var pu = FC.sim.byId(s, e.unit); if (pu) { e.x = pu.x; e.y = pu.y; }
        var pp = toScreen(view, e.x, e.y, 1 + 2 * k), pr = 6 + 14 * k;
        ctx.strokeStyle = "rgba(255,210,74," + (1 - k) + ")"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(pp.x, pp.y, pr, pr * sinE, 0, 0, Math.PI * 2); ctx.stroke();
      } else if (e.kind === "ring") {            // power area / warning: a dashed ring that pulses
        var rc = toScreen(view, e.x, e.y), rr = e.r * ppm, pulse = .55 + .35 * Math.sin(e.t * 10);
        ctx.strokeStyle = (e.team === PLAYER ? "rgba(140,230,255," : "rgba(255,110,80,") + pulse + ")"; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
        ctx.beginPath(); ctx.ellipse(rc.x, rc.y, rr, rr * sinE, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      } else if (e.kind === "line") {            // Carpet Bomb run
        var l0 = toScreen(view, e.x, e.y), l1 = toScreen(view, e.x2, e.y2);
        ctx.strokeStyle = e.team === PLAYER ? "rgba(140,230,255,.7)" : "rgba(255,110,80,.7)"; ctx.lineWidth = 2; ctx.setLineDash([8, 5]);
        ctx.beginPath(); ctx.moveTo(l0.x, l0.y); ctx.lineTo(l1.x, l1.y); ctx.stroke(); ctx.setLineDash([]);
      } else if (e.kind === "marker") {
        var m = toScreen(view, e.x, e.y), mr = 10 * (1 - k) + 2;
        ctx.strokeStyle = "rgba(140,255,140," + (1 - k) + ")"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(m.x, m.y, mr, mr * sinE, 0, 0, Math.PI * 2); ctx.stroke();
      } else {
        var c = toScreen(view, e.x, e.y, .5 + (e.z || 0)), r = (e.size || .6) * ppm * (.4 + k);
        ctx.fillStyle = "rgba(255," + Math.round(200 - 140 * k) + ",80," + (1 - k) * .8 + ")";
        ctx.beginPath(); ctx.ellipse(c.x, c.y, r, r * .75, 0, 0, Math.PI * 2); ctx.fill();
      }
    });
    drawFields(ctx, view, s);
    ctx.lineWidth = 1;
    drawPowerLines(ctx, view, s);
    drawNight(ctx, view, s);
    drawFog(ctx, view, s);
    drawPowerAreas(ctx, view, s, !!ui.placing, sel);
    if (ui.targeting) s.units.forEach(function (u) {   // ability range around the selected units that can use it
      var a = D.units[u.type].ability; if (!sel[u.id] || u.team !== PLAYER || !a) return;
      var c = toScreen(view, u.x, u.y);
      ctx.strokeStyle = u.abilityCd ? "rgba(255,120,90,.35)" : "rgba(255,210,90,.55)"; ctx.setLineDash([4, 4]); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(c.x, c.y, a.range * ppm, a.range * ppm * sinE, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    });
    drawPowerTarget(ctx, view, s, ui);
    bars.forEach(function (q) { if (q[2]) hpBar(ctx, view, q[0], q[1]); if (q[0].rank) chevrons(ctx, q[0], q[1]); });
    dark.forEach(function (q) { noPower(ctx, q[0], q[1]); });
    // build placement ghost
    if (ui.placing && ui.mouseWorld) {
      var d = D.buildings[ui.placing], T = D.tuning.tile, t = placeTile(ui.placing, ui.mouseWorld);
      var ok = FC.sim.canPlace(s, ui.placing, t.tx, t.ty), lit = FC.sim.wouldPower(s, PLAYER, ui.placing, t.tx, t.ty);
      for (var ty = t.ty; ty < t.ty + d.size; ty++) for (var tx = t.tx; tx < t.tx + d.size; tx++) {
        var c0 = toScreen(view, tx * T, (ty + 1) * T), c1 = toScreen(view, (tx + 1) * T, ty * T);
        ctx.fillStyle = !(G.walkable(s.grid, tx, ty) && ok) ? "rgba(255,70,60,.35)" : lit ? "rgba(80,255,120,.25)" : "rgba(255,190,60,.32)";
        ctx.fillRect(c0.x, c0.y, c1.x - c0.x - 1, c1.y - c0.y - 1);
      }
      var cp = toScreen(view, (t.tx + d.size / 2) * T, (t.ty + d.size / 2) * T);
      ctx.globalAlpha = .55; drawSprite(ctx, ui.placing + "_t0", 0, cp.x, cp.y); ctx.globalAlpha = 1;
    }
    if (ui.drag) {
      ctx.strokeStyle = "#8dff8a"; ctx.lineWidth = 1;
      ctx.strokeRect(Math.min(ui.drag.x0, ui.drag.x1) + .5, Math.min(ui.drag.y0, ui.drag.y1) + .5, Math.abs(ui.drag.x1 - ui.drag.x0), Math.abs(ui.drag.y1 - ui.drag.y0));
    }
  }

  // Bottom-left tile for a building of this type centred under the mouse.
  function placeTile(type, w) {
    var n = D.buildings[type].size, T = D.tuning.tile;
    return { tx: Math.round(w.x / T - n / 2), ty: Math.round(w.y / T - n / 2) };
  }

  // Small overview of the whole map: terrain, crystals, buildings and units as dots, and the view box.
  function minimap(ctx, s, view, size) {
    var g = s.grid, k = size / Math.max(g.w, g.h);
    ctx.fillStyle = "#2c2a24"; ctx.fillRect(0, 0, size, size);
    for (var ty = 0; ty < g.h; ty++) for (var tx = 0; tx < g.w; tx++) if (G.at(g, tx, ty) === G.ROCK) {
      ctx.fillStyle = "#6c675e"; ctx.fillRect(tx * k, (g.h - 1 - ty) * k, Math.ceil(k), Math.ceil(k)); }
    var T = g.T;
    visibleThings(s).forEach(function (e) {
      if (e.kind === "building") { ctx.fillStyle = TEAM_COL[e.team]; ctx.fillRect(e.tx * k, (g.h - e.ty - e.size) * k, e.size * k, e.size * k); }
      else if (e.kind === "unit") { ctx.fillStyle = TEAM_COL[e.team]; ctx.fillRect(e.x / T * k - 1, (g.h - e.y / T) * k - 1, 3, 3); }
      else { ctx.fillStyle = "#56e0c2"; ctx.fillRect(e.x / T * k - 1, (g.h - e.y / T) * k - 1, 2, 2); }
    });
    if (FC.fog && s.vision) { ctx.imageSmoothingEnabled = false; ctx.drawImage(fogImage(s), 0, 0, g.w * k, g.h * k); }
    var a = toWorld(view, 0, 0), b = toWorld(view, view.w, view.h);
    ctx.strokeStyle = "#fff"; ctx.strokeRect(a.x / T * k, (g.h - a.y / T) * k, (b.x - a.x) / T * k, (a.y - b.y) / T * k);
  }

  return { init: init, draw: draw, toScreen: toScreen, toWorld: toWorld, bounds: bounds, placeTile: placeTile, minimap: minimap, TEAM_COL: TEAM_COL, visibleThings: visibleThings, seen: seen };
})();
