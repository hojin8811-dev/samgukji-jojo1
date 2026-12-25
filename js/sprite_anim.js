/* v7.58 — 데이터(JSON) 기반 연속 모션 재생기
 * 새 시트 추가: REG 에 '장수 이름' 또는 병종 키(u.unit / u.cls)와 시트 경로(확장자 제외)를 한 줄 넣는다.
 * JSON: cellW, cellH, cols, anchorX, anchorY, anims{idle,walk,attack,hit?}, (선택) walkMs, attackAt[], bodyH
 * 등록이 없거나 그림을 못 읽으면 null 을 돌려주어 기존 그림이 그대로 그려진다. */
(function () {
  'use strict';
  var SK = window.SK = window.SK || {};
  var VER = '330';
  var REG = { '관우': 'assets/sprites/guanyu_8f' };
  var sheets = {}, states = typeof WeakMap === 'function' ? new WeakMap() : null;
  var FADE = 70, IMPACT = 0.40;

  function load(path) {
    if (sheets[path]) return sheets[path];
    var s = sheets[path] = { ready: false, meta: null, img: null, bodyH: 0 };
    fetch(path + '.json?v=' + VER).then(function (r) { if (!r.ok) throw new Error('sheet ' + r.status); return r.json(); }).then(function (m) {
      var img = new Image();
      img.onload = function () { s.meta = m; s.img = img; s.bodyH = m.bodyH || measure(img, m); s.ready = true; };
      img.src = path + '.webp?v=' + VER;
    }).catch(function () { /* 실패하면 기존 그림 유지 */ });
    return s;
  }
  /* 대기 동작 첫 칸에서 머리끝~발 기준선 높이를 잰다 (못 재면 셀 높이의 80%) */
  function measure(img, m) {
    try {
      var i = (m.anims.walk || m.anims.idle)[0];
      var cv = document.createElement('canvas'); cv.width = m.cellW; cv.height = m.cellH;
      var g = cv.getContext('2d');
      g.drawImage(img, (i % m.cols) * m.cellW, Math.floor(i / m.cols) * m.cellH, m.cellW, m.cellH, 0, 0, m.cellW, m.cellH);
      var d = g.getImageData(0, 0, m.cellW, m.cellH).data;
      for (var y = 0; y < m.cellH; y++) {
        var n = 0;
        for (var x = Math.round(m.anchorX - m.cellW * 0.12); x < m.anchorX + m.cellW * 0.12; x++) if (d[(y * m.cellW + x) * 4 + 3] > 60) n++;
        if (n > 6) return m.anchorY - y;
      }
    } catch (e) { /* 캔버스를 읽을 수 없음 */ }
    return m.cellH * 0.8;
  }
  function pathFor(u) { return u && (REG[u.name] || REG[u.unit] || REG[u.cls]) || null; }

  /* 지금 그려야 할 칸. 상태: hit > attack > walk > idle */
  function frame(u) {
    var p = pathFor(u);
    if (!p || !states || u.aboard) return null;
    var s = load(p);
    if (!s.ready) return null;
    var now = performance.now(), m = s.meta, a = m.anims, pose = u.pose;
    var st = states.get(u);
    if (!st) { st = { i: a.idle[0], prev: a.idle[0], at: 0, walkAt: -1e9, p: 0, hitAt: -1e9 }; states.set(u, st); }
    if (u.hop > 0) st.walkAt = now;
    var state = 'idle', i = a.idle[Math.floor(now / 420) % a.idle.length];
    if (pose && pose.kind === 'stagger') { state = 'hit'; i = (a.hit || a.idle)[0]; }
    else if (pose && pose.kind === 'lunge') {
      state = 'attack';
      var cut = m.attackAt || [0, 0.24, IMPACT, 0.64], k = 0;
      while (k < cut.length - 1 && pose.p >= cut[k + 1]) k++;
      i = a.attack[Math.min(k, a.attack.length - 1)];
      if (st.p < IMPACT && pose.p >= IMPACT) st.hitAt = now;
      st.p = pose.p;
    } else if (now - st.walkAt < 110) {
      state = 'walk';
      i = a.walk[Math.floor(now / (m.walkMs || 105)) % a.walk.length];
    }
    if (state !== 'attack') st.p = 0;
    var fresh = st.hitAt === now;
    if (i !== st.i) { st.prev = st.i; st.i = i; st.at = now; }
    return { s: s, st: st, i: i, state: state, now: now, fresh: fresh, tgt: pose && pose.tgt };
  }

  function cell(ctx, s, i, x, y, sc) {
    var m = s.meta;
    ctx.drawImage(s.img, (i % m.cols) * m.cellW, Math.floor(i / m.cols) * m.cellH, m.cellW, m.cellH,
      x - m.anchorX * sc, y - m.anchorY * sc, m.cellW * sc, m.cellH * sc);
  }
  /* (x, y) = 발밑, h = 화면에서의 몸 높이 */
  function draw(ctx, f, x, y, h) {
    var s = f.s, sc = h / Math.max(1, s.bodyH), age = f.now - f.st.at, base = ctx.globalAlpha;
    var k = Math.min(1, age / FADE);
    var ease = k * k * (3 - 2 * k);
    /* 타격 칸은 바로 보여 주고, 나머지는 앞 칸을 아래에 남겨 부드럽게 넘긴다 */
    if (ease < 1 && !(f.state === 'attack' && f.st.p >= IMPACT && f.st.p < 0.64)) {
      ctx.globalAlpha = base * (1 - ease);
      cell(ctx, s, f.st.prev, x, y, sc);
      ctx.globalAlpha = base * (0.55 + 0.45 * ease);
    }
    if (f.state === 'attack' && f.st.p >= 0.30 && f.st.p < 0.55) {
      for (var g = 2; g >= 1; g--) { ctx.globalAlpha = base * (0.30 - g * 0.09); cell(ctx, s, f.st.prev, x - g * h * 0.13, y, sc); }
      ctx.globalAlpha = base;
    }
    cell(ctx, s, f.i, x, y, sc);
    ctx.globalAlpha = base;
  }
  /* 흙먼지 · 충격파 · 타격 정지 · 미세 화면 흔들림 */
  function effects(ctx, f, x, y, h) {
    ctx.save();
    if (f.state === 'walk') {
      for (var d = 0; d < 3; d++) {
        var t = ((f.now / 320) + d / 3) % 1;
        ctx.fillStyle = 'rgba(196,170,120,' + (0.45 * (1 - t)).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(x - h * (0.18 + t * 0.34), y - 2 - t * h * 0.14, h * (0.035 + t * 0.06), 0, 6.2832); ctx.fill();
      }
    }
    if (f.fresh) {
      if (f.tgt) f.tgt.flash = 1;
      if (SK.battleHitStop) SK.battleHitStop(95);
      var c = ctx.canvas;
      if (c && c.animate) c.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(3px,-2px)' }, { transform: 'translate(-3px,1px)' }, { transform: 'translate(0,0)' }], { duration: 130, composite: 'add' });
    }
    var w = (f.now - f.st.hitAt) / 220;
    if (w >= 0 && w < 1) {
      var e = 1 - (1 - w) * (1 - w);
      ctx.strokeStyle = 'rgba(214,255,190,' + (0.85 * (1 - w)).toFixed(3) + ')';
      ctx.lineWidth = 4 * (1 - w) + 1;
      ctx.beginPath(); ctx.ellipse(x + h * 0.45, y - 4, h * (0.15 + e * 0.6), h * (0.06 + e * 0.22), 0, 0, 6.2832); ctx.stroke();
    }
    ctx.restore();
  }

  Object.keys(REG).forEach(function (k) { load(REG[k]); });
  SK.SpriteAnim = { register: function (key, path) { REG[key] = path; load(path); }, has: function (u) { var p = pathFor(u); return !!(p && !u.aboard && load(p).ready); }, frame: frame, draw: draw, effects: effects };
})();
