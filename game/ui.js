// ui.js - mouse and keyboard input, selection, and the HTML command panel.
// Left click / drag: select. Right click: move, attack, harvest, help build, or set a rally point.
// Selected drone: build buttons, then click to place. Selected building: unit buttons (right click a
// queued unit to cancel it). Arrow keys / screen edges / minimap scroll; Esc cancels placement or targeting; S stops; F uses a selected unit's ability (then left click an enemy).
FC.ui = (function () {
  var R = FC.render, S = FC.sim;
  var ui = { selected: {}, placing: null, targeting: null, mouseWorld: null, drag: null, mouse: { x: 0, y: 0, inside: false }, keys: {}, msg: "", msgT: 0, power: null, powerStart: null };
  var state, view, canvas, panel, top, powersDiv, D;
  var POWER_KEYS = ["z", "x", "c", "v"];
  var TEAM = 0;

  function init(s, v, cv) {
    state = s; view = v; canvas = cv; D = s.data;
    panel = document.getElementById("panel"); top = document.getElementById("top"); powersDiv = document.getElementById("powers");
    canvas.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    canvas.addEventListener("mousedown", down);
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
    canvas.addEventListener("mouseleave", function () { ui.mouse.inside = false; });
    canvas.addEventListener("mouseenter", function () { ui.mouse.inside = true; });
    window.addEventListener("keydown", function (e) {
      ui.keys[e.key.toLowerCase()] = true;
      if (e.key === "Escape") { ui.placing = null; ui.targeting = null; ui.power = null; ui.powerStart = null; }
      var pk = POWER_KEYS.indexOf(e.key.toLowerCase());
      if (pk >= 0 && !e.repeat && FC.powers) { var pl = FC.powers.list(state, TEAM); if (pl[pk]) startPower(pl[pk]); }
      if (e.key.toLowerCase() === "f" && !e.repeat && abilityUnits().length) startTargeting();
      if (e.key.toLowerCase() === "s" && !e.repeat) S.order(state, selectedUnits(), { type: "stop" });
    });
    window.addEventListener("keyup", function (e) { ui.keys[e.key.toLowerCase()] = false; });
    var mm = document.getElementById("minimap");
    mm.addEventListener("mousedown", function (e) { jump(mm, e); });
    mm.addEventListener("mousemove", function (e) { if (e.buttons & 1) jump(mm, e); });
  }

  function jump(mm, e) {
    var r = mm.getBoundingClientRect(), g = state.grid, k = mm.width / Math.max(g.w, g.h);
    view.cam.x = (e.clientX - r.left) / k * g.T; view.cam.y = (g.h - (e.clientY - r.top) / k) * g.T;
  }

  function local(e) { var r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }

  // Topmost entity whose sprite box contains the point (units before buildings before crystals).
  function pick(sx, sy) {
    var best = null, by = -Infinity;
    function test(e, bias) {
      var b = R.bounds(view, e);
      if (b && sx >= b.x && sx < b.x + b.w && sy >= b.y && sy < b.y + b.h && b.gy + bias > by) { by = b.gy + bias; best = e; }
    }
    R.visibleThings(state).forEach(function (e) { test(e, e.kind === "unit" ? 0 : e.kind === "building" ? -1000 : -2000); });
    return best;
  }

  function selectedUnits() {
    return state.units.filter(function (u) { return ui.selected[u.id] && u.team === TEAM; }).map(function (u) { return u.id; });
  }
  function selectedBuilding() {
    return state.buildings.find(function (b) { return ui.selected[b.id] && b.team === TEAM; }) || null;
  }

  function down(e) {
    var p = local(e), w = R.toWorld(view, p.x, p.y);
    if (e.button === 0) {
      if (ui.power) { powerClick(p, w, e.shiftKey); return; }
      if (ui.targeting) {                          // ability: the next left click picks the enemy target
        var tg = pick(p.x, p.y);
        if (tg && tg.kind && tg.team !== TEAM && !tg.ghost) {
          S.order(state, selectedUnits(), { type: "ability", target: tg.id });
          state.effects.push({ kind: "marker", x: tg.x, y: tg.y, t: 0, life: .4 });
          if (!e.shiftKey) ui.targeting = null;
        } else say("Pick an enemy to strike");
        refreshPanel(true);
        return;
      }
      if (ui.placing) {
        var t = R.placeTile(ui.placing, w), ok = S.order(state, selectedUnits(), { type: "build", building: ui.placing, tx: t.tx, ty: t.ty });
        if (ok) { if (!e.shiftKey) ui.placing = null; } else say("Can't build there");
        return;
      }
      ui.drag = { x0: p.x, y0: p.y, x1: p.x, y1: p.y, shift: e.shiftKey };
    } else if (e.button === 2) {
      if (ui.placing || ui.targeting || ui.power) { ui.placing = null; ui.targeting = null; ui.power = null; ui.powerStart = null; return; }
      command(p, w);
    }
  }

  function command(p, w) {
    var ids = selectedUnits(), target = pick(p.x, p.y), b = selectedBuilding();
    if (!ids.length) {
      if (b && D.buildings[b.type].produces) b.rally = { x: w.x, y: w.y };
      return;
    }
    if (target && target.kind && target.team !== TEAM) S.order(state, ids, { type: "attack", target: target.id });
    else if (target && target.kind === "building" && target.built < 1) S.order(state, ids, { type: "construct", target: target.id });
    else if (target && target.kind === undefined) {                   // a crystal
      S.order(state, ids, { type: "harvest", crystal: target.id });
      var rest = ids.filter(function (id) { var u = S.byId(state, id); return !D.units[u.type].harvester; });
      if (rest.length) S.order(state, rest, { type: "move", x: w.x, y: w.y });
    } else S.order(state, ids, { type: "move", x: w.x, y: w.y });
    state.effects.push({ kind: "marker", x: w.x, y: w.y, t: 0, life: .4 });
  }

  function move(e) {
    var p = local(e);
    ui.mouse.x = p.x; ui.mouse.y = p.y;
    ui.mouseWorld = R.toWorld(view, p.x, p.y);
    if (ui.drag) { ui.drag.x1 = p.x; ui.drag.y1 = p.y; }
  }

  function up(e) {
    if (e.button !== 0 || !ui.drag) return;
    var d = ui.drag; ui.drag = null;
    if (!d.shift) ui.selected = {};
    if (Math.abs(d.x1 - d.x0) < 5 && Math.abs(d.y1 - d.y0) < 5) {
      var t = pick(d.x0, d.y0);
      if (t && t.kind) {
        if (t.kind === "building" || t.team !== TEAM) ui.selected = {};
        ui.selected[t.id] = true;
      }
    } else {
      var x0 = Math.min(d.x0, d.x1), x1 = Math.max(d.x0, d.x1), y0 = Math.min(d.y0, d.y1), y1 = Math.max(d.y0, d.y1);
      state.units.forEach(function (u) {
        if (u.team !== TEAM) return;
        var s = R.toScreen(view, u.x, u.y);
        if (s.x >= x0 && s.x <= x1 && s.y >= y0 && s.y <= y1) ui.selected[u.id] = true;
      });
    }
    ui.placing = null;
    refreshPanel(true);
  }

  function say(t) { ui.msg = t; ui.msgT = 2.5; }

  // ---- General's powers (game/powers.js): Z X C V or the power buttons, then click the target ----
  function startPower(id) {
    var P = FC.powers, p = D.powers[id];
    if (!P.unlocked(state, TEAM, id)) {                // locked: promote the General if there are points for it
      var cost = P.unlockCost(state, TEAM);
      if (P.unlock(state, TEAM, id)) say(p.name + " unlocked"); else say(p.name + " is locked: needs " + cost + " promotion point" + (cost === 1 ? "" : "s") + " (earned by using powers)");
      return;
    }
    var why = P.blocked(state, TEAM, id, { x: 0, y: 0, target: -1 });
    if (why && !/range|Pick|Only enemy/.test(why)) { say(why); return; }
    if (p.target === "self") { if (P.use(state, TEAM, id, {})) say(p.name); else say(P.blocked(state, TEAM, id, {})); return; }
    ui.power = id; ui.powerStart = null; ui.placing = null; ui.targeting = null;
  }
  function powerClick(p, w, shift) {
    var P = FC.powers, id = ui.power, pw = D.powers[id], tgt;
    if (pw.target === "unit") { var t = pick(p.x, p.y); tgt = { target: t && t.kind === "unit" && !t.ghost ? t.id : -1 }; }
    else if (pw.target === "line" && !ui.powerStart) {
      var why0 = P.blocked(state, TEAM, id, { x: w.x, y: w.y });
      if (why0) { say(why0); return; }
      ui.powerStart = { x: w.x, y: w.y }; return;                 // first click: where the run starts
    } else if (pw.target === "line") tgt = { x: ui.powerStart.x, y: ui.powerStart.y, x2: w.x, y2: w.y };
    else tgt = { x: w.x, y: w.y };
    var why = P.blocked(state, TEAM, id, tgt);
    if (why) { say(why); if (pw.target === "line") ui.powerStart = null; return; }
    P.use(state, TEAM, id, tgt); say(pw.name);
    ui.power = null; ui.powerStart = null;
  }
  var lastPowers = "";
  function refreshPowers() {
    if (!powersDiv || !FC.powers) return;
    var P = FC.powers, ids = P.list(state, TEAM), g = P.general(state, TEAM);
    var key = (g ? 1 : 0) + "|" + P.points(state, TEAM) + "|" + ids.filter(function (id) { return P.unlocked(state, TEAM, id); }).join(",") + "|" + ui.power + "|" + !!ui.powerStart + "|" + ids.map(function (id) { return Math.ceil(P.cd(state, TEAM, id)); }).join(",");
    if (key === lastPowers) return;
    lastPowers = key;
    powersDiv.innerHTML = "";
    if (!ids.length) return;
    var gt = P.generalType(state, TEAM), title = document.createElement("div"); title.className = "title";
    var pts = P.points(state, TEAM), cost = P.unlockCost(state, TEAM);
    title.textContent = D.units[gt].name + (g ? ": powers" : ": not on the field (build at the HQ)") + " · promotion points " + pts;
    powersDiv.appendChild(title);
    var row = document.createElement("div"); row.className = "buttons"; powersDiv.appendChild(row);
    ids.forEach(function (id, i) {
      var p = D.powers[id], c = Math.ceil(P.cd(state, TEAM, id)), on = ui.power === id;
      if (!P.unlocked(state, TEAM, id)) {
        var lb = button(p.name + " (" + POWER_KEYS[i].toUpperCase() + ")", "locked: promote for " + cost + " pt" + (cost === 1 ? "" : "s"), pts >= cost,
                        "Promotion points are earned by using powers", function () { startPower(id); });
        row.appendChild(lb); return;
      }
      var sub = !g ? "no General" : on ? (p.target === "line" ? (ui.powerStart ? "click the end" : "click the start") : p.target === "unit" ? "click an enemy vehicle" : "click the target") : c ? "recharging " + c + "s" : "ready";
      var b = button(p.name + " (" + POWER_KEYS[i].toUpperCase() + ")", sub, !!g && !c, "Recharge " + p.cooldown + " s; within " + P.range(state, TEAM) + " m of the General", function () { startPower(id); });
      if (on) b.className = "on";
      row.appendChild(b);
    });
  }

  // Selected own units that have an ability (units.ability), and starting target picking for it.
  function abilityUnits() { return selectedUnits().map(function (id) { return S.byId(state, id); }).filter(function (u) { return D.units[u.type].ability; }); }
  function startTargeting() {
    var us = abilityUnits();
    if (!us.some(function (u) { return !u.abilityCd; })) { say(D.units[us[0].type].ability.name + " is recharging"); return; }
    ui.targeting = D.units[us[0].type].ability.kind; ui.placing = null; refreshPanel(true);
  }

  function scroll(dt) {
    var sp = D.tuning.scrollSpeed / D.ppm * dt, k = ui.keys, m = ui.mouse, e = D.tuning.edgeScrollPx;
    var dx = (k.arrowright ? 1 : 0) - (k.arrowleft ? 1 : 0), dy = (k.arrowup ? 1 : 0) - (k.arrowdown ? 1 : 0);
    if (m.inside) { if (m.x < e) dx = -1; if (m.x > view.w - e) dx = 1; if (m.y < e) dy = 1; if (m.y > view.h - e) dy = -1; }
    var g = state.grid;
    view.cam.x = FC.util.clamp(view.cam.x + dx * sp, 0, g.w * g.T);
    view.cam.y = FC.util.clamp(view.cam.y + dy * sp * 1.4, 0, g.h * g.T);
  }

  // ---- the HTML panel (rebuilt when the selection or what is affordable changes) ----
  var lastKey = "";
  function button(label, sub, enabled, title, onClick, onRight) {
    var b = document.createElement("button");
    b.innerHTML = label + "<small>" + sub + "</small>";
    b.disabled = !enabled; b.title = title || "";
    b.addEventListener("click", onClick);
    if (onRight) b.addEventListener("contextmenu", function (e) { e.preventDefault(); onRight(); });
    return b;
  }

  function refreshPanel(force) {
    var ids = selectedUnits(), b = selectedBuilding(), team = state.teams[TEAM];
    var key = ids.map(function (id) { var u = S.byId(state, id); return id + (u && u.rank ? "r" + u.rank : ""); }).join(",") + "|" + (b ? b.id + ":" + b.built + ":" + b.queue.map(function (q) { return q.type + Math.floor(q.progress * 20); }).join(",") : "") +
              "|" + Math.floor(team.credits) + "|" + ui.placing + "|" + ui.targeting + "|" + abilityUnits().map(function (u) { return Math.ceil(u.abilityCd || 0); }).join(",") + "|" + state.buildings.length + "|" + (b ? b.powered : "");
    if (!force && key === lastKey) return;
    lastKey = key;
    panel.innerHTML = "";
    var title = document.createElement("div"); title.className = "title"; panel.appendChild(title);
    var row = document.createElement("div"); row.className = "buttons"; panel.appendChild(row);
    var drones = ids.filter(function (id) { return D.units[S.byId(state, id).type].builder; });
    if (drones.length) {
      title.textContent = D.units[S.byId(state, drones[0]).type].name + ": construct";
      Object.keys(D.buildings).forEach(function (k) {             // this team's faction only
        if (k.charAt(0) === "_" || !D.buildings[k].cost || (D.buildings[k].faction && D.buildings[k].faction !== state.teams[TEAM].faction)) return;
        var d = D.buildings[k], why = S.blocker(state, TEAM, "building", k);
        row.appendChild(button(d.name, "$" + d.cost + " " + (d.power > 0 ? "+" : "") + d.power + "⚡", !why, why,
          function () { ui.placing = k; refreshPanel(true); }));
      });
    } else if (ids.length) {
      var counts = {};
      ids.forEach(function (id) { var t = S.byId(state, id).type; counts[t] = (counts[t] || 0) + 1; });
      title.textContent = Object.keys(counts).map(function (t) { return counts[t] + " × " + D.units[t].name; }).join(", ");
      var one = ids.length === 1 && S.byId(state, ids[0]);
      if (one && one.rank) title.textContent += " (" + D.tuning.veterancy.names[one.rank] + ")";
      var au = abilityUnits();
      if (au.length) {                             // ability button: ready count, else the shortest recharge left
        var ab = D.units[au[0].type].ability, ready = au.filter(function (u) { return !u.abilityCd; }).length;
        var wait = Math.ceil(Math.min.apply(null, au.map(function (u) { return u.abilityCd || 0; })));
        row.appendChild(button(ab.name + " (F)", ui.targeting ? "click an enemy" : ready ? ready + " ready" : "recharging " + wait + "s", ready > 0,
          "Range " + ab.range + " m, recharge " + ab.cooldown + " s", function () { startTargeting(); }));
      }
    } else if (b) {
      var bd = D.buildings[b.type];
      title.textContent = bd.name + (b.built < 1 ? " (building " + Math.floor(b.built * 100) + "%)" : "") + (S.needsPower(state, b) && !b.powered ? " (no power)" : "");
      if (b.built >= 1) (bd.produces || []).forEach(function (u) {
        var d = D.units[u], n = b.queue.filter(function (q) { return q.type === u; }).length, why = S.blocker(state, TEAM, "unit", u);
        var prog = b.queue.length && b.queue[0].type === u ? " " + Math.floor(b.queue[0].progress * 100) + "%" : "";
        row.appendChild(button(d.name + (n ? " (" + n + ")" : ""), "$" + d.cost + prog, !why, why,
          function () { if (!S.produce(state, b.id, u)) say("Can't queue that"); refreshPanel(true); },
          function () { var i = -1; b.queue.forEach(function (q, j) { if (q.type === u) i = j; }); if (i >= 0) S.cancel(state, b.id, i); refreshPanel(true); }));
      });
    } else title.textContent = "Select units or a building";
  }

  function update(dt) {
    scroll(dt);
    // drop selections of things that died
    Object.keys(ui.selected).forEach(function (id) { var e = S.byId(state, +id); if (!e || !R.seen(state, e)) delete ui.selected[id]; });
    if (ui.targeting && !abilityUnits().length) ui.targeting = null;
    if (ui.placing && !selectedUnits().some(function (id) { return D.units[S.byId(state, id).type].builder; })) ui.placing = null;
    refreshPanel(false);
    if (ui.power && !FC.powers.general(state, TEAM)) { ui.power = null; ui.powerStart = null; }
    refreshPowers();
    var t = state.teams[TEAM], low = S.lowPower(state, TEAM);
    top.innerHTML = "<span>Credits <b>" + Math.floor(t.credits) + "</b></span><span class='" + (low ? "low" : "") + "'>Power <b>" +
      t.powerUse + " / " + t.powerGen + "</b>" + (low ? " LOW" : "") + "</span><span>" + clock() + "</span>" + (ui.msgT > 0 ? "<span class='msg'>" + ui.msg + "</span>" : "");
    ui.msgT -= dt;
    if (state.over) {
      var o = document.getElementById("over");
      o.style.display = "flex"; o.textContent = state.over.winner === TEAM ? "VICTORY" : "DEFEAT";
    }
  }

  // "Day 1:23" / "Night 0:40": the part of the cycle now and the time left in it.
  function clock() {
    var dn = D.tuning.dayNight; if (!dn) return "";
    var t = state.time % dn.cycle, day = dn.cycle * (1 - dn.night), isDay = t < day, left = Math.ceil((isDay ? day : dn.cycle) - t);
    return (isDay ? "Day " : "Night ") + "<b>" + Math.floor(left / 60) + ":" + ("0" + left % 60).slice(-2) + "</b>";
  }

  return { init: init, update: update, state: ui, pick: pick, command: command, refreshPanel: refreshPanel };
})();
