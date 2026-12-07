// util.js - FC namespace, maths helpers and a seeded random generator.
var FC = (typeof FC !== "undefined") ? FC : {};
FC.util = (function () {
  var NDIR = 32;
  function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }
  // Facing angle (radians, counter-clockwise from screen-right, world y up) to sprite column.
  function dirIndex(a) { var d = Math.round(a / (2 * Math.PI / NDIR)) % NDIR; return d < 0 ? d + NDIR : d; }
  function rng(seed) {                          // mulberry32
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0; var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function angleTo(a, b, maxStep) {               // turn angle a toward b by at most maxStep
    var d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
    return Math.abs(d) <= maxStep ? b : a + Math.sign(d) * maxStep;
  }
  return { NDIR: NDIR, dist: dist, dirIndex: dirIndex, rng: rng, clamp: clamp, angleTo: angleTo };
})();
if (typeof module !== "undefined") module.exports = FC;
