# Chrono Compass · 生物钟罗盘 ☉

![chrono-compass — model-driven jet-lag light scheduler](docs/hero.svg)

A **model-driven jet-lag light scheduler**. It simulates your circadian pacemaker with the **Forger–Jewett–Kronauer** limit-cycle model and finds the **light/dark plan that re-entrains you fastest** after a timezone jump — a day-by-day "seek light / avoid light" schedule. It runs entirely in your browser.

> 一个**模型驱动的倒时差光照规划器**。用 **Forger–Jewett–Kronauer** 极限环模型仿真你的生物钟,算出跨时区后**最快调过来的光照时间表**——逐天告诉你何时晒光、何时避光。纯前端运行,数据不出本地。

![no dependencies](https://img.shields.io/badge/dependencies-0-227d6e) ![model](https://img.shields.io/badge/model-Forger–Jewett–Kronauer-3a3f7a) ![tests](https://img.shields.io/badge/tests-biology--gated-dd8a1c) ![bilingual](https://img.shields.io/badge/UI-中文%20%2F%20EN-1b1d24) ![license](https://img.shields.io/badge/license-MIT-b4541f)

## Why it's different

Jet-lag apps hand you generic tips. This one runs an actual **model of your body clock** and searches for the light schedule that works, respecting the biology:

- **Light's effect depends on timing** — the *phase-response curve*. Light **after** your circadian low (≈ core-body-temperature minimum, early morning) **advances** the clock; **before** it **delays**. So east → morning light; west → evening light. The tool places these windows for you, each day, and slides them as your clock moves.
- **Big eastward jumps are special.** Past ~9–10 h east, shifting the clock the "long way" (delay) is actually faster. The tool detects this and recommends it — with a heads-up that it's counter-intuitive.

## The model is verified against biology

The engine (`assets/model.js`) implements the Forger–Jewett–Kronauer equations faithfully (checked against the [Arcascope reference implementation](https://github.com/Arcascope/circadian)). The unit tests are **biological-plausibility gates** — the model must reproduce known chronobiology or the build fails:

- **Free-running period ≈ 24.2 h** in constant darkness
- **Entrainment to exactly 24 h** under a normal light/dark cycle, with the low at night
- **Correct light-PRC direction**: a pulse before the low delays the clock; after the low, advances it

```bash
node --test        # test/model.test.js — no dependencies (Node 18+)
```

## Try it

- **Hosted:** <https://dengyufan0.github.io/chrono-compass/>
- **Locally:** open `index.html` in a browser. No build, no server, no network.

## How it works

1. **Entrain** the model to a habitual schedule (sleep 23:00–07:00) to fix the starting phase.
2. Apply the timezone jump; the body clock starts hours out of phase.
3. Simulate three strategies day by day — *do nothing*, *advance*, *delay* — in a **closed loop**: each day the seek/avoid light windows are placed around the current circadian low, which then moves. Report the fastest, its day-by-day plan, and the days saved versus doing nothing.

This is **PRC-guided**, not full optimal control. Light levels are typical estimates (bright ≈ outdoors / a light box; avoid ≈ sunglasses / dim).

## Background

Forger, Jewett & Kronauer, *A Simpler Model of the Human Circadian Pacemaker*, J Biol Rhythms 14(6), 1999; the human light phase-response curve (e.g. Khalsa et al., 2003); optimal light scheduling for re-entrainment (Serkh & Forger, 2014). Reference code: [Arcascope/circadian](https://github.com/Arcascope/circadian).

## Honest limits

A **population-average** model — individuals vary a lot (chronotype, age, light sensitivity). It omits melatonin, meal timing, exercise, and prior sleep debt, and estimates light exposure rather than measuring it. **It is a planning tool, not medical advice** — see a clinician for sleep disorders or health concerns.

## Project structure

```
chrono-compass/
├── index.html
├── assets/
│   ├── model.js        # Forger–Jewett–Kronauer pacemaker + RK4 (browser + Node, UMD)
│   ├── schedule.js     # closed-loop PRC-guided jet-lag planner
│   ├── app.js          # UI, i18n, SVG light-plan bars + convergence chart
│   └── style.css
├── test/model.test.js  # biology-gated unit tests
└── .github/workflows/  # CI (tests) + auto-deploy to GitHub Pages
```

## Deploy on GitHub Pages

The workflow runs the tests and publishes on every push to `main`. Turn it on once: **Settings → Pages → Source: GitHub Actions**. Live at `https://<you>.github.io/chrono-compass/`.

## License

[MIT](LICENSE) — do anything, no warranty. Not medical advice.
