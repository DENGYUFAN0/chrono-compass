'use strict';
const test = require('node:test');
const assert = require('node:assert');
const CH = require('../assets/model.js');

const clock = (t) => ((t % 24) + 24) % 24;

// A normal light/dark schedule: bright indoor light while awake (07:00–23:00), dark asleep.
function normalLight(t) { const h = clock(t); return (h >= 7 && h < 23) ? 1000 : 0; }

test('free-running period is ≈ 24.2 h in constant darkness', () => {
  const s = CH.simulate([1, 1, 0.5], () => 0, 0, 24 * 30, 0.05, 2);
  const lows = CH.lowTimes(s.path).filter((t) => t > 24 * 12); // discard transient
  const per = CH.meanPeriod(lows);
  assert.ok(Math.abs(per - 24.2) < 0.4, `free-run period ${per}, expected ≈24.2`);
});

test('entrains to exactly 24 h under a normal light/dark schedule, low at night', () => {
  const s = CH.simulate([1, 1, 0.5], normalLight, 0, 24 * 25, 0.05, 2);
  const lows = CH.lowTimes(s.path).filter((t) => t > 24 * 18);
  const per = CH.meanPeriod(lows);
  assert.ok(Math.abs(per - 24.0) < 0.15, `entrained period ${per}, expected ≈24.0`);
  const c = clock(lows[lows.length - 1]);
  assert.ok(c >= 22 || c <= 8, `circadian low at clock ${c.toFixed(1)}, expected the night`);
});

test('light PRC direction: light before the low delays; light after the low advances', () => {
  // Settle to entrainment, then release into free-run (constant dark) so a single
  // pulse's phase shift persists instead of being erased by daily entrainment.
  const settled = CH.simulate([1, 1, 0.5], normalLight, 0, 24 * 20, 0.05).y;
  const dark = () => 0;
  const low0 = CH.lowTimes(CH.simulate(settled, dark, 0, 48, 0.05, 1).path)[0];

  // Phase of the free-running low nearest t = 72 h — well after the early one-time pulse,
  // so it is clean of pulse-induced transients. Match by proximity (not ordinal index):
  // a single pulse shifts the rhythm < 24 h, so "nearest 72 h" is the same cycle everywhere.
  function lowNear(lightFn, target) {
    const lows = CH.lowTimes(CH.simulate(settled, lightFn, 0, 24 * 5, 0.05, 1).path);
    return lows.reduce((a, b) => Math.abs(b - target) < Math.abs(a - target) ? b : a);
  }
  const pulse = (offset) => (t) => (t >= low0 + offset && t < low0 + offset + 1) ? 9000 : 0;

  const control = lowNear(dark, 72);
  const evening = lowNear(pulse(-3), 72); // 3 h before the low (biological night) → delay → later
  const morning = lowNear(pulse(+3), 72); // 3 h after the low (early morning) → advance → earlier

  assert.ok(evening > control + 0.1, `evening light should delay: ${evening.toFixed(2)} vs ${control.toFixed(2)}`);
  assert.ok(morning < control - 0.1, `morning light should advance: ${morning.toFixed(2)} vs ${control.toFixed(2)}`);
});
