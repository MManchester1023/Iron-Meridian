// main.js - load the atlas, start a skirmish, run a fixed 30 Hz simulation and draw every frame.
(function () {
  var DATA = FC.DATA, STEP = 1 / 30;
  var canvas = document.getElementById("view"), ctx = canvas.getContext("2d");
  var mm = document.getElementById("minimap"), mctx = mm.getContext("2d");
  var state = FC.sim.newGame(DATA);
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
    if (!paused) { acc += dt; while (acc >= STEP) { FC.sim.step(state, STEP); acc -= STEP; } }
    FC.ui.update(dt);
    var t0 = performance.now();
    FC.render.draw(ctx, view, state, FC.ui.state);
    FC.render.minimap(mctx, state, view, mm.width);
    if (paused) { ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.fillRect(0, 0, view.w, view.h); ctx.fillStyle = "#fff"; ctx.font = "bold 28px sans-serif"; ctx.textAlign = "center"; ctx.fillText("PAUSED", view.w / 2, view.h / 2); ctx.textAlign = "left"; }
    frameMs = performance.now() - t0;
    requestAnimationFrame(frame);
  }

  var imgs = DATA.atlas.pages.map(function (src) { var i = new Image(); i.src = src; return i; });
  Promise.all(imgs.map(function (i) { return i.decode(); })).then(function () {
    resize();
    FC.render.init(DATA, imgs);
    FC.ui.init(state, view, canvas);
    requestAnimationFrame(frame);
  });
  // for scripted browser checks
  FC.debug = { state: state, view: view, ui: FC.ui, step: function (n) { for (var i = 0; i < (n || 1); i++) FC.sim.step(state, STEP); },
               draw: function () { FC.render.draw(ctx, view, state, FC.ui.state); return true; }, frameMs: function () { return frameMs; },
               pause: function (p) { paused = p; } };
})();
