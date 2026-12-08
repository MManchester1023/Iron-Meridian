// main.js - load the atlas, pick factions on the skirmish setup screen, then run a fixed 30 Hz
// simulation and draw every frame. ?you=veyr&enemy=axiom in the URL skips the setup screen (enemy
// may be "random"); scripted checks can also call FC.debug.start(you, enemy).
(function () {
  var DATA = FC.DATA, STEP = 1 / 30;
  var canvas = document.getElementById("view"), ctx = canvas.getContext("2d");
  var mm = document.getElementById("minimap"), mctx = mm.getContext("2d");
  var state = null, enemy = null;
  var view = { w: 0, h: 0, cam: { x: 40, y: 40 } };
  var paused = false, acc = 0, last = 0, frameMs = 0;
  var FACTIONS = Object.keys(DATA.factions).filter(function (k) { return k.charAt(0) !== "_"; });

  function resize() {
    canvas.width = view.w = canvas.clientWidth; canvas.height = view.h = canvas.clientHeight;
  }
  window.addEventListener("resize", resize);
  window.addEventListener("keydown", function (e) { if (state && (e.key === "p" || e.key === "P")) paused = !paused; });

  function frame(t) {
    var dt = Math.min(.25, (t - (last || t)) / 1000); last = t;
    if (!paused) { acc += dt; while (acc >= STEP) { FC.ai.step(state, enemy, STEP); FC.sim.step(state, STEP); acc -= STEP; } }
    FC.ui.update(dt);
    var t0 = performance.now();
    FC.render.draw(ctx, view, state, FC.ui.state);
    FC.render.minimap(mctx, state, view, mm.width);
    if (paused) { ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.fillRect(0, 0, view.w, view.h); ctx.fillStyle = "#fff"; ctx.font = "bold 28px sans-serif"; ctx.textAlign = "center"; ctx.fillText("PAUSED", view.w / 2, view.h / 2); ctx.textAlign = "left"; }
    frameMs = performance.now() - t0;
    requestAnimationFrame(frame);
  }

  function pickFaction(k) { return FACTIONS.indexOf(k) >= 0 ? k : FACTIONS[Math.floor(Math.random() * FACTIONS.length)]; }

  // Start the skirmish once (you / enemy: faction keys; anything else picks at random).
  function start(you, foe) {
    if (state) return false;
    state = FC.sim.newGame(DATA, { factions: [pickFaction(you), pickFaction(foe)] });
    enemy = FC.ai.create(state, 1);
    var hq = state.buildings.find(function (b) { return b.team === 0 && FC.sim.roleOf(state, b) === "hq"; });
    if (hq) { view.cam.x = hq.x + 10; view.cam.y = hq.y + 10; }
    document.getElementById("setup").style.display = "none";
    resize();
    FC.ui.init(state, view, canvas);
    FC.debug.state = state; FC.debug.ai = enemy;
    requestAnimationFrame(frame);
    return true;
  }

  function setup() {
    var you = document.getElementById("pickYou"), foe = document.getElementById("pickEnemy");
    FACTIONS.forEach(function (k) { you.add(new Option(DATA.factions[k].name, k)); foe.add(new Option(DATA.factions[k].name, k)); });
    foe.add(new Option("Random", "random"), 0); foe.value = "random";
    document.getElementById("startGame").addEventListener("click", function () { start(you.value, foe.value); });
    var q = new URLSearchParams(location.search);
    if (q.get("you")) start(q.get("you"), q.get("enemy") || "random");
  }

  // onload rather than decode(): decode() can reject when the page loads in a background tab
  var imgs = DATA.atlas.pages.map(function () { return new Image(); });
  Promise.all(imgs.map(function (i, k) {
    return new Promise(function (ok, fail) { i.onload = ok; i.onerror = function () { fail(new Error("atlas page " + k + " failed to load")); }; i.src = DATA.atlas.pages[k]; });
  })).then(function () {
    FC.render.init(DATA, imgs);
    setup();
  });
  // for scripted browser checks (state and ai are set once the game starts)
  FC.debug = { state: null, view: view, ui: FC.ui, ai: null, start: start,
               step: function (n) { for (var i = 0; i < (n || 1); i++) { FC.ai.step(state, enemy, STEP); FC.sim.step(state, STEP); } },
               draw: function () { FC.render.draw(ctx, view, state, FC.ui.state); return true; }, frameMs: function () { return frameMs; },
               pause: function (p) { paused = p; }, reveal: function () { FC.fog.revealAll(state, 0); } };
})();
