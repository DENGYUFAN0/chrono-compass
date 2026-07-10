/*!
 * chrono-compass — Forger–Jewett–Kronauer (1999) limit-cycle model of the human
 * circadian pacemaker. Faithful to the Arcascope reference implementation.
 * Pure, dependency-free, UMD (browser window.CHRONO + Node require).
 *
 * State y = [x, xc, n]. Light I in lux, time t in hours. x carries a temperature-like
 * rhythm; its minimum marks the circadian low (≈ core-body-temperature minimum, CBTmin),
 * the anchor for "where the body clock is".
 *
 * Sources: github.com/Arcascope/circadian; Forger, Jewett & Kronauer, "A Simpler Model
 * of the Human Circadian Pacemaker", J Biol Rhythms 14(6), 1999.
 * MIT License.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CHRONO = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var P = { alpha0: 0.05, I0: 9500, p: 0.5, beta: 0.0075, G: 33.75, mu: 0.23, taux: 24.2, k: 0.55 };
  var PI12 = Math.PI / 12;

  /* dy/dt for the three-state model, at light level I (lux). */
  function deriv(y, I) {
    var x = y[0], xc = y[1], n = y[2];
    var alpha = P.alpha0 * Math.pow(Math.max(I, 0) / P.I0, P.p);
    var B = P.G * (1 - n) * alpha * (1 - 0.4 * x) * (1 - 0.4 * xc);
    var dx = PI12 * (xc + B);
    var dxc = PI12 * (P.mu * (xc - (4 / 3) * xc * xc * xc)
                      - x * (Math.pow(24 / (0.99669 * P.taux), 2) + P.k * B));
    var dn = 60 * (alpha * (1 - n) - P.beta * n);
    return [dx, dxc, dn];
  }

  /* One classic RK4 step (light held constant over the step). */
  function rk4(y, I, dt) {
    var a = deriv(y, I);
    var yb = [y[0] + 0.5 * dt * a[0], y[1] + 0.5 * dt * a[1], y[2] + 0.5 * dt * a[2]];
    var b = deriv(yb, I);
    var yc = [y[0] + 0.5 * dt * b[0], y[1] + 0.5 * dt * b[1], y[2] + 0.5 * dt * b[2]];
    var c = deriv(yc, I);
    var yd = [y[0] + dt * c[0], y[1] + dt * c[1], y[2] + dt * c[2]];
    var d = deriv(yd, I);
    return [
      y[0] + dt / 6 * (a[0] + 2 * b[0] + 2 * c[0] + d[0]),
      y[1] + dt / 6 * (a[1] + 2 * b[1] + 2 * c[1] + d[1]),
      y[2] + dt / 6 * (a[2] + 2 * b[2] + 2 * c[2] + d[2])
    ];
  }

  /* Integrate y0 from t0 to t1. lightAt(t) → lux. Returns { y (final), path (sampled) }. */
  function simulate(y0, lightAt, t0, t1, dt, stride) {
    dt = dt || 0.05; stride = stride || 1;
    var y = y0.slice(), t = t0, path = [], steps = Math.round((t1 - t0) / dt), i;
    for (i = 0; i < steps; i++) {
      if (i % stride === 0) path.push({ t: t, x: y[0], xc: y[1], n: y[2] });
      y = rk4(y, lightAt(t), dt); t += dt;
    }
    path.push({ t: t, x: y[0], xc: y[1], n: y[2] });
    return { y: y, path: path };
  }

  /* Times of local minima of x (circadian lows ≈ CBTmin). */
  function lowTimes(path) {
    var out = [];
    for (var i = 1; i < path.length - 1; i++) {
      if (path[i].x < path[i - 1].x && path[i].x <= path[i + 1].x) out.push(path[i].t);
    }
    return out;
  }

  /* Mean interval between successive lows (the observed period). */
  function meanPeriod(times) {
    if (times.length < 2) return NaN;
    var s = 0; for (var i = 1; i < times.length; i++) s += times[i] - times[i - 1];
    return s / (times.length - 1);
  }

  return { P: P, PI12: PI12, deriv: deriv, rk4: rk4, simulate: simulate, lowTimes: lowTimes, meanPeriod: meanPeriod };
});
