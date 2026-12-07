// main.js - load the atlas, start a skirmish, run a fixed 30 Hz simulation and draw every frame.
(function () {
  var DATA = FC.DATA, STEP = 1 / 30;
  var canvas = document.getElementById("view"), ctx = canvas.getContext("2d");
  var mm = document.getElementById("minimap"), mctx = mm.getContext("2d");
  var state = FC.sim.newGame(DATA);
  var enemy = FC.ai.create(state, 1);
  var hq = state.buildings.find(function (b) { return b.team === 0 && b.type === "hq"; });
  var view = { w: 0, h: 0, cam: { x: hq ? hq.x + 10 : 40, y: hq ? hq.y + 10 : 40 } };
  var paused = false, acc = 0, last = 0, frameMs = 0;

  function resize() {
    canvas.width = view.w = canvas.clientWidth; canvas.height = view.h = canvas.clientHeight;
  }
  window.addEventListener("resize", resize);
  window.addEventListener("keydown", function (e) { if (e.key === "p" || e.key === "P") paused = !paused; });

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

  // onload rather than decode(): decode() can reject when the page loads in a background tab
  var imgs = DATA.atlas.pages.map(function () { return new Image(); });
  Promise.all(imgs.map(function (i, k) {
    return new Promise(function (ok, fail) { i.onload = ok; i.onerror = function () { fail(new Error("atlas page " + k + " failed to load")); }; i.src = DATA.atlas.pages[k]; });
  })).then(function () {
    resize();
    FC.render.init(DATA, imgs);
    FC.ui.init(state, view, canvas);
    requestAnimationFrame(frame);
  });
  // for scripted browser checks
  FC.debug = { state: state, view: view, ui: FC.ui, ai: enemy, step: function (n) { for (var i = 0; i < (n || 1); i++) { FC.ai.step(state, enemy, STEP); FC.sim.step(state, STEP); } },
               draw: function () { FC.render.draw(ctx, view, state, FC.ui.state); return true; }, frameMs: function () { return frameMs; },
               pause: function (p) { paused = p; }, reveal: function () { FC.fog.revealAll(state, 0); } };
})();
