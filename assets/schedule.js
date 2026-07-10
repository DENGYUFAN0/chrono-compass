/*!
 * chrono-compass — jet-lag re-entrainment planner, built on the circadian model.
 * Pure, dependency-free, UMD. Simulates how the body clock re-aligns after a timezone
 * jump, under three light strategies, and reports the day-by-day light plan.
 *
 * The advice follows the well-established light phase-response rule: to ADVANCE the clock
 * (eastward travel) seek bright light just AFTER the circadian low and avoid it before;
 * to DELAY (westward) seek light just BEFORE the low and avoid it after. The controller is
 * closed-loop — each day it places the light windows relative to the current low, which
 * slides as the clock moves. It is PRC-guided, not full optimal control.
 *
 * MIT License.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./model.js'));
  else root.CHRONOPLAN = factory(root.CHRONO);
})(typeof self !== 'undefined' ? self : this, function (CH) {
  'use strict';

  var WAKE = 7, BED = 23;          // habitual sleep window (destination local)
  var BASE = 1000, BRIGHT = 9000, DIM = 15; // lux: ordinary day, seek-light, avoid-light
  var WIN = 3.5;                   // hours of the seek/avoid window

  var clk = function (t) { return ((t % 24) + 24) % 24; };
  function circDiff(a, b) { var d = Math.abs(clk(a) - clk(b)); return Math.min(d, 24 - d); }
  function signedOff(cbt, C0) { var d = clk(cbt) - clk(C0); if (d > 12) d -= 24; if (d < -12) d += 24; return d; }
  function within(h, a, b) { h = clk(h); a = clk(a); b = clk(b); return a <= b ? (h >= a && h < b) : (h >= a || h < b); }

  function habitualLight(t) { var h = clk(t); return (h >= WAKE && h < BED) ? BASE : 0; }

  // Entrain to the habitual schedule; return the limit-cycle states (keyed by clock) and C0.
  function entrain() {
    var s = CH.simulate([1, 1, 0.5], habitualLight, 0, 24 * 25, 0.05, 1);
    var cyc = s.path.filter(function (p) { return p.t >= 24 * 24; });
    var lows = CH.lowTimes(s.path).filter(function (t) { return t > 24 * 20; });
    return { cyc: cyc, C0: clk(lows[lows.length - 1]) };
  }
  function stateAtClock(cyc, clock) {
    var best = cyc[0], bd = 99;
    for (var i = 0; i < cyc.length; i++) { var d = circDiff(cyc[i].t, clock); if (d < bd) { bd = d; best = cyc[i]; } }
    return [best.x, best.xc, best.n];
  }

  // Light for a day given the estimated circadian low and strategy.
  function dayLight(cbt, strat) {
    return function (t) {
      var h = clk(t);
      if (h < WAKE || h >= BED) return 0;                 // asleep → dark
      if (strat === 'advance') {
        if (within(h, cbt, cbt + WIN)) return BRIGHT;      // after low → advance
        if (within(h, cbt - WIN, cbt)) return DIM;
      } else if (strat === 'delay') {
        if (within(h, cbt - WIN, cbt)) return BRIGHT;      // before low → delay
        if (within(h, cbt, cbt + WIN)) return DIM;
      }
      return BASE;
    };
  }

  // Display windows (clipped to waking hours) for a given day's low + strategy.
  function windows(cbt, strat) {
    function clip(a, b) {
      a = clk(a); b = clk(b); if (a > b) b += 24;
      var lo = Math.max(a, WAKE), hi = Math.min(b, BED);
      return hi - lo > 0.25 ? [clk(lo), clk(hi)] : null;
    }
    if (strat === 'advance') return { bright: clip(cbt, cbt + WIN), avoid: clip(cbt - WIN, cbt) };
    return { bright: clip(cbt - WIN, cbt), avoid: clip(cbt, cbt + WIN) };
  }

  // Closed-loop simulation of one strategy for `days` days.
  function runStrategy(y0, C0, initCBT, strat, days) {
    var y = y0.slice(), daily = [], cbtEst = initCBT;
    for (var d = 0; d < days; d++) {
      var lf = (strat === 'baseline') ? habitualLight : dayLight(cbtEst, strat);
      var s = CH.simulate(y, lf, d * 24, (d + 1) * 24, 0.05, 2);
      y = s.y;
      var lows = CH.lowTimes(s.path);
      if (lows.length) cbtEst = clk(lows[lows.length - 1]);
      var row = { day: d + 1, cbt: cbtEst, off: signedOff(cbtEst, C0) };
      if (strat !== 'baseline') row.win = windows(cbtEst, strat);
      daily.push(row);
    }
    return daily;
  }
  function daysToEntrain(daily) { for (var i = 0; i < daily.length; i++) if (Math.abs(daily[i].off) < 1) return daily[i].day; return null; }
  var rank = function (d) { return d == null ? 999 : d; };

  /* Plan re-entrainment. shiftEast = hours the destination is AHEAD of origin (east +, west −). */
  function plan(opts) {
    var shiftEast = opts.shiftEast, days = opts.days || 14;
    var e = entrain(), C0 = e.C0;
    var initCBT = clk(C0 + shiftEast);
    var y0 = stateAtClock(e.cyc, clk(0 - shiftEast)); // body phase at destination midnight
    var baseline = runStrategy(y0, C0, initCBT, 'baseline', days);
    var advance = runStrategy(y0, C0, initCBT, 'advance', days);
    var delay = runStrategy(y0, C0, initCBT, 'delay', days);
    var dB = daysToEntrain(baseline), dA = daysToEntrain(advance), dD = daysToEntrain(delay);
    var recommend = rank(dA) <= rank(dD) ? 'advance' : 'delay';
    return {
      C0: C0, shiftEast: shiftEast, initOffset: signedOff(initCBT, C0),
      baseline: baseline, advance: advance, delay: delay,
      daysBaseline: dB, daysAdvance: dA, daysDelay: dD,
      recommend: recommend,
      recommended: recommend === 'advance' ? advance : delay,
      daysRecommended: recommend === 'advance' ? dA : dD
    };
  }

  return { plan: plan, entrain: entrain, WAKE: WAKE, BED: BED };
});
