// powers.js - the General on the field (twist 1) and its powers (data/powers.json, faction.md).
// Each faction's General is one unit (units.general: range and power list), one at a time, built at the HQ.
// A power is used through the General: its target must lie within general.range of it, and it then
// recharges for its cooldown. Without a General the powers can't be used.
// Promotions (Mat): the first power is unlocked from the start, the rest are locked. Each power used
// earns promotion points (_promotion.pointsPerUse); points unlock the next power (_promotion.unlockCost,
// rising). Points and unlocks are kept per team (s.teams[t].promo), so they survive the General.
// Delayed effects wait in s.strikes; lasting ones (Gravity Well, Ion Lance) in s.fields.
FC.powers = (function () {
  var S = FC.sim, G = FC.grid, U = FC.util;

  function P(s) { return s.data.powers || {}; }
  function ud(s, u) { return s.data.units[u.type]; }

  // The faction's General type, and the team's living General (null if none).
  function generalType(s, team) {
    var f = s.teams[team].faction, us = s.data.units;
    return Object.keys(us).find(function (k) { return us[k].general && us[k].faction === f; }) || null;
  }
  function general(s, team) {
    return s.units.find(function (u) { return u.team === team && u.hp > 0 && ud(s, u).general; }) || null;
  }
  function list(s, team) { var g = generalType(s, team); return g ? s.data.units[g].general.powers.filter(function (id) { return P(s)[id]; }) : []; }
  function cd(s, team, id) { var c = s.teams[team].powerCd; return (c && c[id]) || 0; }
  function promo(s, team) {
    var t = s.teams[team];
    if (!t.promo) { var l = list(s, team), u = {}; if (l.length) u[l[0]] = true; t.promo = { points: 0, unlocked: u }; }
    return t.promo;
  }
  function rules(s) { return P(s)._promotion || { pointsPerUse: 1, unlockCost: [1, 2, 3] }; }
  function unlocked(s, team, id) { return !!promo(s, team).unlocked[id]; }
  function points(s, team) { return promo(s, team).points; }
  // Points to unlock the next locked power (null when all are open).
  function unlockCost(s, team) {
    var pr = promo(s, team), n = Object.keys(pr.unlocked).length, c = rules(s).unlockCost;
    return n >= list(s, team).length ? null : c[Math.min(n - 1, c.length - 1)];
  }
  function unlock(s, team, id) {
    var pr = promo(s, team), c = unlockCost(s, team);
    if (list(s, team).indexOf(id) < 0 || pr.unlocked[id] || c === null || pr.points < c) return false;
    pr.points -= c; pr.unlocked[id] = true;
    return true;
  }
  function range(s, team) { var g = generalType(s, team); return g ? s.data.units[g].general.range : 0; }

  // Infantry: foot soldiers (not vehicles) for Override and EMP Storm.
  function infantry(s, u) { var d = ud(s, u); return !!d.squad || ["infantry", "antitank", "fpv"].indexOf(d.role) >= 0; }

  // Why the power can't be used on this target now, or null. tgt: {x, y} (point/line start), {target: id} (unit), {} (self).
  function blocked(s, team, id, tgt) {
    var p = P(s)[id], g = general(s, team);
    if (!p || list(s, team).indexOf(id) < 0) return "Not your General's power";
    if (!unlocked(s, team, id)) return p.name + " is locked: promote your General";
    if (!g) return "Needs your General on the field";
    if (cd(s, team, id) > 0) return p.name + " is recharging";
    var r = range(s, team);
    if (p.target === "point" || p.target === "line") {
      if (tgt.x === undefined || U.dist(g.x, g.y, tgt.x, tgt.y) > r) return "Out of the General's range";
    } else if (p.target === "unit") {
      var t = S.byId(s, tgt.target);
      if (!t || t.kind !== "unit" || t.team === team || t.hp <= 0) return "Pick an enemy unit";
      if (S.isAir(s, t) || infantry(s, t) || ud(s, t).general) return "Only enemy ground vehicles";
      if (U.dist(g.x, g.y, t.x, t.y) > r) return "Out of the General's range";
    }
    return null;
  }

  // Use a power. tgt as for blocked(); a line also has x2, y2 (cut to the power's length). True if used.
  function use(s, team, id, tgt) {
    if (blocked(s, team, id, tgt)) return false;
    var p = P(s)[id], g = general(s, team);
    s.teams[team].powerCd = s.teams[team].powerCd || {};
    s.teams[team].powerCd[id] = p.cooldown;
    promo(s, team).points += rules(s).pointsPerUse;
    s.strikes = s.strikes || []; s.fields = s.fields || [];
    var x = tgt.x, y = tgt.y, x2 = tgt.x2, y2 = tgt.y2;
    if (p.target === "line") {
      if (x2 === undefined) { x2 = x + 1; y2 = y; }
      var L = U.dist(x, y, x2, y2) || 1, k = Math.min(1, p.length / L);
      x2 = x + (x2 - x) * k; y2 = y + (y2 - y) * k;
    }
    var warn = function (px, py, r, life) { s.effects.push({ kind: "ring", team: team, x: px, y: py, r: r, t: 0, life: life }); };
    switch (id) {
      case "barrage": case "fuelair":
        warn(x, y, p.radius, p.delay);
        s.strikes.push({ power: id, team: team, from: g.id, x: x, y: y, t: p.delay });
        break;
      case "carpet":
        for (var i = 0; i < p.bombs; i++) {
          var f = p.bombs > 1 ? i / (p.bombs - 1) : 0;
          s.strikes.push({ power: id, team: team, from: g.id, x: x + (x2 - x) * f, y: y + (y2 - y) * f, t: p.delay + i * p.gap });
        }
        s.effects.push({ kind: "line", team: team, x: x, y: y, x2: x2, y2: y2, t: 0, life: p.delay });
        break;
      case "armourdrop": case "dronedeploy":
        warn(g.x, g.y, 4, p.delay || .5);
        s.strikes.push({ power: id, team: team, from: g.id, x: g.x, y: g.y, t: p.delay || 0 });
        break;
      case "phaseshift":
        s.units.forEach(function (u) { if (u.team === team && U.dist(u.x, u.y, x, y) <= p.radius) u.phase = p.duration; });
        warn(x, y, p.radius, p.duration);
        break;
      case "gravitywell":
        s.fields.push({ power: id, team: team, from: g.id, x: x, y: y, r: p.radius, t: 0, life: p.duration });
        break;
      case "recall":
        s.units.filter(function (u) { return u.team === team && u !== g && U.dist(u.x, u.y, x, y) <= p.radius; })
         .forEach(function (u) { place(s, u, g.x, g.y); u.order = { type: "idle" }; u.path = []; });
        warn(x, y, p.radius, .6); warn(g.x, g.y, 5, .6);
        break;
      case "ionlance":
        s.fields.push({ power: id, team: team, from: g.id, x: x, y: y, x0: x, y0: y, x1: x2, y1: y2, r: p.width, t: 0, life: p.duration });
        break;
      case "override":
        var t = S.byId(s, tgt.target);
        t.team = team; t.order = { type: "idle" }; t.path = [];
        warn(t.x, t.y, 3, .8);
        break;
      case "empstorm":
        foes(s, team).forEach(function (e) {
          if (U.dist(e.x, e.y, x, y) > p.radius + (e.kind === "building" ? e.size * s.grid.T / 2 : 0)) return;
          if (e.kind === "unit" && infantry(s, e)) return;
          e.stun = p.duration; if (e.kind === "unit") e.path = [];
        });
        warn(x, y, p.radius, p.duration);
        break;
    }
    return true;
  }

  function foes(s, team) { return s.units.filter(function (u) { return u.team !== team && u.hp > 0; }).concat(s.buildings.filter(function (b) { return b.team !== team && b.hp > 0; })); }

  // Put a unit on a free tile near (x, y) (aircraft anywhere).
  function place(s, u, x, y) {
    if (S.isAir(s, u)) { u.x = x + 3; u.y = y; return true; }
    var t = G.tileOf(s.grid, x, y), f = G.nearestFree(s.grid, t.tx + 2, t.ty, 10, ud(s, u).hover);
    if (!f) return false;
    var c = G.centre(s.grid, f.tx, f.ty); u.x = c.x; u.y = c.y; return true;
  }
  function spawn(s, type, team, x, y) {
    var u = S.addUnit(s, type, team, x, y);
    if (!place(s, u, x, y)) { u.hp = 0; return null; }
    return u;
  }

  // A shell or bomb dropping from the sky onto (x, y): full damage to every enemy in its splash.
  function drop(s, team, from, x, y, dmg, splash) {
    s.shots.push({ kind: "shell", team: team, x: x - 3, y: y + 3, tx: x, ty: y, target: null, damage: dmg, from: from, speed: 30,
                   splash: splash, full: true, air: false, z0: 30, z1: 0, len0: Math.hypot(3, 3) });
  }

  function land(s, k) {
    var p = P(s)[k.power], from = S.byId(s, k.from) ? k.from : null;
    if (k.power === "barrage") {
      var rnd = U.rng((Math.floor(s.time * 1000) ^ (k.x * 31 + k.y * 17)) >>> 0);
      for (var i = 0; i < p.shells; i++) {
        var a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * p.radius;
        s.strikes.push({ power: "shell", team: k.team, from: k.from, x: k.x + Math.cos(a) * r, y: k.y + Math.sin(a) * r, t: rnd() * p.spread, damage: p.damage, splash: p.splash });
      }
    } else if (k.power === "shell") drop(s, k.team, from, k.x, k.y, k.damage, k.splash);
    else if (k.power === "carpet") drop(s, k.team, from, k.x, k.y, p.damage, p.splash);
    else if (k.power === "fuelair") {
      foes(s, k.team).forEach(function (e) {
        var d = S.edgeDist(s, k.x, k.y, e);
        if (d < p.radius && !S.isAir(s, e)) S.damage(s, e, p.damage * (1 - .5 * d / p.radius), from);
      });
      var g = s.grid, c = G.tileOf(g, k.x, k.y), n = Math.ceil(p.radius / g.T);
      for (var ty = c.ty - n; ty <= c.ty + n; ty++) for (var tx = c.tx - n; tx <= c.tx + n; tx++) {
        if (!G.inside(g, tx, ty)) continue;
        var cc = G.centre(g, tx, ty);
        if (U.dist(cc.x, cc.y, k.x, k.y) > p.radius) continue;
        g.wreck[ty * g.w + tx] = 0;                                      // flattens wrecks
        S.crater(s, cc.x, cc.y);
      }
      s.wrecks = s.wrecks.filter(function (w) { return U.dist(w.x, w.y, k.x, k.y) > p.radius; });
      s.effects.push({ kind: "explosion", x: k.x, y: k.y, size: p.radius, t: 0, life: 1.2 });
    } else if (k.power === "armourdrop") {
      var gen = S.byId(s, k.from), at = gen || k;
      for (var j = 0; j < p.count; j++) { var u = spawn(s, p.unit, k.team, at.x, at.y); if (u) s.effects.push({ kind: "ring", team: k.team, x: u.x, y: u.y, r: 2, t: 0, life: .6 }); }
    } else if (k.power === "dronedeploy") {
      var gd = S.byId(s, k.from) || k, w = spawn(s, p.unit, k.team, gd.x, gd.y);
      if (w) w.life = p.life;
    }
  }

  function step(s, dt) {
    s.teams.forEach(function (t) { if (t.powerCd) Object.keys(t.powerCd).forEach(function (id) { t.powerCd[id] = Math.max(0, t.powerCd[id] - dt); }); });
    if (s.strikes && s.strikes.length) {
      var due = [];
      s.strikes = s.strikes.filter(function (k) { k.t -= dt; if (k.t <= 0) { due.push(k); return false; } return true; });
      due.forEach(function (k) { land(s, k); });
    }
    if (!s.fields || !s.fields.length) return;
    s.fields = s.fields.filter(function (f) {
      f.t += dt;
      var p = P(s)[f.power], from = S.byId(s, f.from) ? f.from : null;
      if (f.power === "gravitywell") {
        s.units.forEach(function (u) {
          if (u.team === f.team || u.hp <= 0 || u.phase) return;
          var d = U.dist(u.x, u.y, f.x, f.y);
          if (d > f.r) return;
          if (S.isAir(s, u)) { S.damage(s, u, u.hp, from); return; }          // aircraft caught in it crash
          u.slowT = .2;
          if (d > .5) {
            var mx = (f.x - u.x) / d * p.pull * dt, my = (f.y - u.y) / d * p.pull * dt, t = G.tileOf(s.grid, u.x + mx, u.y + my);
            if (G.walkable(s.grid, t.tx, t.ty, ud(s, u).hover)) { u.x += mx; u.y += my; }
          }
        });
      } else if (f.power === "ionlance") {
        var k = Math.min(1, f.t / f.life);
        f.x = f.x0 + (f.x1 - f.x0) * k; f.y = f.y0 + (f.y1 - f.y0) * k;
        foes(s, f.team).forEach(function (e) { if (!S.isAir(s, e) && S.edgeDist(s, f.x, f.y, e) < f.r) S.damage(s, e, p.dps * dt, from); });
        S.crater(s, f.x, f.y);
      }
      return f.t < f.life;
    });
  }

  return { generalType: generalType, general: general, list: list, cd: cd, range: range, blocked: blocked, use: use, step: step, infantry: infantry,
           unlocked: unlocked, points: points, unlockCost: unlockCost, unlock: unlock };
})();
