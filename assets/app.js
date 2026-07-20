/* chrono-compass — UI layer. Runs the circadian planner and renders the recommended
 * light strategy, a per-day light plan, and a re-entrainment convergence chart.
 * Hand-drawn SVG, no frameworks, state in localStorage. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var forEach = function (sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); };
  var LS = 'chrono_compass_v1';

  var STR = {
    zh: {
      tagline: '用生物钟模型,算出最快倒时差的光照时间表。',
      privacy: '🔒 全部仿真在你的浏览器里完成,无需联网,数据不出本机。',
      yourTrip: '你的行程', dir: '方向', east: '向东飞 ✈', west: '✈ 向西飞', zones: '跨越时区',
      assume: '假设你到目的地后作息为 23:00 睡、07:00 起(当地时间)。光照时间表按此给出。',
      adaptIn: '预计', daysUnit: '天调过来',
      planTitle: '光照计划(目的地时间)', convTitle: '生物钟归位进度',
      convNote: '离目标的小时数,越接近 0 越到位。青线 = 按计划,灰线 = 不干预。',
      howTitle: '模型、方法与局限(点开)',
      legNight: '睡眠 / 黑暗', legBright: '晒强光', legAvoid: '避光(墨镜/昏暗)', legDay: '日常光', legLow: '生物钟低点',
      legPlan: '按计划', legNat: '不干预',
      stratAdvance: '推荐:光照提前型(晒早光 · 避晚光)', stratDelay: '推荐:光照延后型(晒晚光 · 避早光)',
      brightLbl: '晒光', avoidLbl: '避光', winNone: '当天按日常光即可', aligned: '已归位 ✓',
      dayN: '第 {n} 天', dSuffix: ' 天', dayAxis: '天', alreadyOk: '基本没有时差,轻松适应即可。',
      savedTpl: '不干预约需 {b} 天;按这套光照计划,约省下 {s} 天。',
      savedSame: '与不干预节奏相当,但方向更稳、更少白天犯困。',
      counterTpl: '有点反直觉:虽然你往{d}飞,但这么大的跨度,往「{w}」的方向调更快——按上面计划走即可。',
      dirEastWord: '东', dirWestWord: '西', wordAdvance: '提前', wordDelay: '延后',
      modelNote: '模型:Forger–Jewett–Kronauer 极限环生物钟模型 · 光相位反应曲线(PRC)引导',
      footMade: '开源 · MIT 许可 · 数据不出本地',
      pageTitle: 'Chrono Compass · 生物钟罗盘',
      metaDesc: '一个模型驱动的倒时差光照规划器。用 Forger–Jewett–Kronauer 模型仿真你的生物钟,给出让你最快倒时差的光照时间表。完全在浏览器本地运行。',
      disclaimer: '仅为教育与规划用途,基于群体平均模型,个体差异大;不构成医疗建议。有睡眠障碍或健康问题请咨询医生。',
      howBody: '<h4>模型</h4>用 <b>Forger–Jewett–Kronauer(1999)</b> 的极限环振子模型仿真人体生物钟:一个自持振荡(≈24.2h 自由运行周期)+ 一层把光强转成「驱动」的光处理过程。已用生物学事实做门控:自由运行周期、能被 24h 光暗牵引、光相位反应曲线方向(见仓库单测)。<h4>为什么光能倒时差</h4>光对生物钟的作用取决于时机(<b>相位反应曲线</b>):在生物钟低点(≈体温最低、清晨)<b>之后</b>晒光→<b>提前</b>;<b>之前</b>晒光→<b>延后</b>。所以东飞(要提前)晒早光、避晚光;西飞(要延后)晒晚光、避早光。<h4>怎么算的</h4>闭环仿真:每天按当前生物钟低点摆放「晒光/避光」窗口,低点随之移动,窗口第二天再跟着挪。这是 <b>PRC 引导</b>,不是完整最优控制。大跨度东飞时,往「延后」方向绕一圈反而更快——工具会自动识别并推荐。<h4>局限</h4>群体平均模型,个体(时型、年龄、光敏感度)差异大;光强按典型值估计(强光≈户外/灯箱,避光≈墨镜);未纳入褪黑素、进食、运动、既有睡眠债。这是规划工具,不是医疗建议。'
    },
    en: {
      tagline: 'A model of your body clock, used to find the fastest light plan for jet lag.',
      privacy: '🔒 Every simulation runs in your browser. No network, nothing leaves this device.',
      yourTrip: 'Your trip', dir: 'Direction', east: 'Flew east ✈', west: '✈ Flew west', zones: 'Time zones',
      assume: 'Assumes you keep 23:00–07:00 sleep at the destination (local time). The plan is built around that.',
      adaptIn: 'About', daysUnit: 'days to adjust',
      planTitle: 'Light plan (destination time)', convTitle: 'Body-clock realignment',
      convNote: 'Hours from target — closer to 0 is aligned. Teal = with the plan, grey = do nothing.',
      howTitle: 'Model, method & limits (open)',
      legNight: 'sleep / dark', legBright: 'seek bright light', legAvoid: 'avoid light (shades/dim)', legDay: 'ordinary light', legLow: 'circadian low',
      legPlan: 'with plan', legNat: 'do nothing',
      stratAdvance: 'Recommended: advance — morning light, avoid evening', stratDelay: 'Recommended: delay — evening light, avoid morning',
      brightLbl: 'bright', avoidLbl: 'avoid', winNone: 'ordinary light is fine today', aligned: 'aligned ✓',
      dayN: 'Day {n}', dSuffix: ' d', dayAxis: 'day', alreadyOk: 'Barely any jet lag — you\'ll adjust easily.',
      savedTpl: 'Doing nothing takes ~{b} days; this light plan saves about {s}.',
      savedSame: 'About as fast as doing nothing — but steadier, with less daytime grogginess.',
      counterTpl: 'A little counter-intuitive: you flew {d}, but for a shift this large, shifting the OTHER way ({w}) is faster — just follow the plan above.',
      dirEastWord: 'east', dirWestWord: 'west', wordAdvance: 'earlier', wordDelay: 'later',
      modelNote: 'Model: Forger–Jewett–Kronauer limit-cycle pacemaker · guided by the light phase-response curve',
      footMade: 'Open source · MIT · data stays local',
      pageTitle: 'Chrono Compass · Jet-Lag Light Planner',
      metaDesc: 'A model-driven jet-lag light scheduler. It simulates your circadian pacemaker (Forger–Jewett–Kronauer) and finds the light/dark plan that re-entrains you fastest. Runs entirely in your browser.',
      disclaimer: 'For education and planning only — a population-average model with large individual variation. Not medical advice; see a clinician for sleep or health concerns.',
      howBody: '<h4>The model</h4>It simulates the human circadian pacemaker with the <b>Forger–Jewett–Kronauer (1999)</b> limit-cycle model: a self-sustaining oscillator (~24.2 h free-running period) plus a process that turns light into a "drive". It is gated against known biology — free-running period, entrainment to a 24 h cycle, and the direction of the light phase-response curve (see the repo\'s unit tests).<h4>Why light fixes jet lag</h4>Light\'s effect depends on timing (the <b>phase-response curve</b>): light <b>after</b> the circadian low (≈ temperature minimum, early morning) <b>advances</b> the clock; <b>before</b> it <b>delays</b>. So flying east (advance) → morning light, avoid evening; west (delay) → evening light, avoid morning.<h4>How it computes</h4>A closed loop: each day it places the seek/avoid light windows around the current circadian low, which then moves, so the next day\'s windows follow. This is <b>PRC-guided</b>, not full optimal control. For big eastward jumps, going the "long way" (delay) can be faster — the tool detects this and recommends it.<h4>Limits</h4>A population-average model; individuals (chronotype, age, light sensitivity) vary a lot. Light levels are typical estimates (bright ≈ outdoors/light box, avoid ≈ sunglasses). It omits melatonin, meals, exercise, and prior sleep debt. A planning tool, not medical advice.'
    }
  };

  var DEFAULTS = { dir: 'east', hours: 8, lang: 'en' };
  var state = Object.assign({}, DEFAULTS, load());
  function load() { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { return {}; } }
  function persist() { try { localStorage.setItem(LS, JSON.stringify(state)); } catch (e) {} }
  function t(k) { return (STR[state.lang] && STR[state.lang][k]) || k; }
  function fill(tpl, m) { return String(tpl).replace(/\{(\w+)\}/g, function (_, k) { return m[k]; }); }
  function hm(h) { h = ((h % 24) + 24) % 24; var mins = Math.round(h * 60 / 15) * 15; return String(Math.floor(mins / 60) % 24).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0'); }
  var shiftEast = function () { return (state.dir === 'east' ? 1 : -1) * (+state.hours); };

  /* wiring */
  forEach('#dirSeg button', function (b) { b.addEventListener('click', function () { state.dir = this.dataset.dir; segOn('#dirSeg', 'dir'); persist(); render(); }); });
  $('hours').addEventListener('input', function () { state.hours = +this.value; $('hoursOut').textContent = state.hours + ' h'; persist(); render(); });
  forEach('#langSeg button', function (b) { b.addEventListener('click', function () { setLang(this.dataset.lang); }); });
  function segOn(sel, key) { forEach(sel + ' button', function (b) { b.classList.toggle('on', b.dataset[key] === state[key]); }); }

  /* ---------- render ---------- */
  function render() {
    var plan = CHRONOPLAN.plan({ shiftEast: shiftEast(), days: 16 });
    var days = plan.daysRecommended;

    $('r-strat').textContent = plan.recommend === 'advance' ? t('stratAdvance') : t('stratDelay');
    $('r-days').textContent = days == null ? '>16' : days;

    if (Math.abs(plan.initOffset) < 1.0) {
      $('r-saved').textContent = t('alreadyOk');
    } else {
      var saved = (days != null && plan.daysBaseline != null) ? plan.daysBaseline - days : 0;
      var msg = saved > 0 ? fill(t('savedTpl'), { b: plan.daysBaseline, s: saved }) : t('savedSame');
      var natural = shiftEast() > 0 ? 'advance' : 'delay';
      if (plan.recommend !== natural) {
        msg += ' ' + fill(t('counterTpl'), {
          d: state.dir === 'east' ? t('dirEastWord') : t('dirWestWord'),
          w: plan.recommend === 'advance' ? t('wordAdvance') : t('wordDelay')
        });
      }
      $('r-saved').textContent = msg;
    }

    renderPlan(plan);
    drawConv(plan);
  }

  /* per-day light plan bars */
  function bar(row) {
    var W = 100, H = 24, X = function (h) { return (((h % 24) + 24) % 24) / 24 * W; };
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="daybar" preserveAspectRatio="none">';
    s += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="var(--night)"/>';
    s += '<rect x="' + X(7).toFixed(2) + '" y="0" width="' + (X(23) - X(7)).toFixed(2) + '" height="' + H + '" fill="var(--dayfill)"/>';
    if (row.win) {
      if (row.win.avoid) { var a = row.win.avoid; s += '<rect x="' + X(a[0]).toFixed(2) + '" y="0" width="' + (X(a[1]) - X(a[0])).toFixed(2) + '" height="' + H + '" fill="var(--avoidfill)"/>'; }
      if (row.win.bright) { var b = row.win.bright; s += '<rect x="' + X(b[0]).toFixed(2) + '" y="0" width="' + (X(b[1]) - X(b[0])).toFixed(2) + '" height="' + H + '" fill="var(--brightfill)"/>'; }
    }
    s += '<line x1="' + X(row.cbt).toFixed(2) + '" y1="0" x2="' + X(row.cbt).toFixed(2) + '" y2="' + H + '" stroke="var(--ember)" stroke-width="0.6"/>';
    return s + '</svg>';
  }
  function renderPlan(plan) {
    var showN = plan.daysRecommended ? Math.min(plan.daysRecommended + 1, 14) : 14;
    var rows = plan.recommended.slice(0, showN);
    $('plan').innerHTML = rows.map(function (row) {
      var done = Math.abs(row.off) < 1;
      var wt;
      if (row.win && (row.win.bright || row.win.avoid)) {
        var parts = [];
        if (row.win.bright) parts.push('<span class="b">☀ ' + t('brightLbl') + ' ' + hm(row.win.bright[0]) + '–' + hm(row.win.bright[1]) + '</span>');
        if (row.win.avoid) parts.push('<span class="a">🕶 ' + t('avoidLbl') + ' ' + hm(row.win.avoid[0]) + '–' + hm(row.win.avoid[1]) + '</span>');
        wt = parts.join(' · ');
      } else wt = t('winNone');
      if (done) wt += ' · ' + t('aligned');
      return '<div class="dayrow' + (done ? ' done' : '') + '"><span class="dnum">' + fill(t('dayN'), { n: row.day }) + '</span>' + bar(row) + '</div>' +
        '<div class="wintext">' + wt + '</div>';
    }).join('');
  }

  /* convergence chart */
  function drawConv(plan) {
    var W = 860, H = 280, PAD = { l: 46, r: 16, t: 14, b: 30 };
    function sx(fr) { return PAD.l + fr * (W - PAD.l - PAD.r); }
    function sy(fr) { return H - PAD.b - fr * (H - PAD.t - PAD.b); }
    var N = plan.baseline.length;
    var off = []; plan.baseline.concat(plan.recommended).forEach(function (d) { off.push(Math.abs(d.off)); });
    var maxOff = (Math.max.apply(null, off) * 1.05) || 1;
    function X(day) { return sx((day - 1) / (N - 1)); }
    function Y(v) { return sy(Math.abs(v) / maxOff); }
    var s = '';
    for (var g = 0; g <= 4; g++) {
      var pY = sy(g / 4);
      if (g > 0) s += '<line class="grid" x1="' + PAD.l + '" y1="' + pY + '" x2="' + (W - PAD.r) + '" y2="' + pY + '"/>';
      s += '<text class="axlbl" x="' + (PAD.l - 6) + '" y="' + (pY + 4) + '" text-anchor="end">' + (maxOff * g / 4).toFixed(0) + 'h</text>';
    }
    for (var d = 1; d <= N; d += (N > 10 ? 3 : 2)) s += '<text class="axlbl" x="' + X(d) + '" y="' + (H - PAD.b + 16) + '" text-anchor="middle">' + d + '</text>';
    s += '<line class="ax" x1="' + PAD.l + '" y1="' + sy(0) + '" x2="' + (W - PAD.r) + '" y2="' + sy(0) + '"/>';
    function path(arr) { var p = ''; arr.forEach(function (row, i) { p += (i ? 'L' : 'M') + X(row.day).toFixed(1) + ' ' + Y(row.off).toFixed(1) + ' '; }); return p; }
    s += '<path class="lineB" d="' + path(plan.baseline) + '"/><path class="lineR" d="' + path(plan.recommended) + '"/>';
    if (plan.daysRecommended) {
      var mx = X(plan.daysRecommended), my = Y(0);
      s += '<circle class="dot" cx="' + mx.toFixed(1) + '" cy="' + my.toFixed(1) + '" r="4"/>';
      s += '<text class="axlbl" x="' + mx + '" y="' + (my - 9) + '" text-anchor="middle">' + plan.daysRecommended + t('dSuffix') + '</text>';
    }
    s += '<text class="axlbl" x="' + sx(1) + '" y="' + (H - 4) + '" text-anchor="end">' + t('dayAxis') + ' →</text>';
    $('chart-conv').innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" role="img">' + s + '</svg>';
  }

  /* language */
  function setLang(lang) {
    state.lang = lang; persist();
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    forEach('#langSeg button', function (b) { b.classList.toggle('on', b.dataset.lang === lang); });
    document.querySelectorAll('[data-i18n]').forEach(function (el) { var v = t(el.dataset.i18n); if (v != null) el.textContent = v; });
    document.querySelectorAll('[data-i18n-html]').forEach(function (el) { var v = STR[lang][el.dataset.i18nHtml]; if (v != null) el.innerHTML = v; });
    $('legend').innerHTML = [['night', 'legNight'], ['bright', 'legBright'], ['avoid', 'legAvoid'], ['day', 'legDay']]
      .map(function (p) { return '<span class="lg"><i class="sw ' + p[0] + '"></i>' + t(p[1]) + '</span>'; }).join('') +
      '<span class="lg"><i class="sw" style="background:var(--ember);width:2px"></i>' + t('legLow') + '</span>';
    $('convLegend').innerHTML = '<span class="lg"><i class="sw line"></i>' + t('legPlan') + '</span><span class="lg"><i class="sw line grey"></i>' + t('legNat') + '</span>';
    $('hourhead').innerHTML = ['00', '06', '12', '18', '24'].map(function (x) { return '<span>' + x + '</span>'; }).join('');
    $('modelNote').textContent = t('modelNote');
    document.title = t('pageTitle');
    var metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', t('metaDesc'));
    var zhname = document.querySelector('.zhname');
    if (zhname) zhname.style.display = (lang === 'zh') ? '' : 'none';
    render();
  }

  /* init */
  $('hours').value = state.hours; $('hoursOut').textContent = state.hours + ' h';
  segOn('#dirSeg', 'dir');
  setLang(state.lang);
})();
