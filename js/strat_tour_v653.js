/* =====================================================================
 * 《삼국지-꼬마영웅 난타전》 v6.53 — 🌸 여군사 전신 튜토리얼 (js/strat_tour_v653.js)
 *
 *  하연(기본 여군사)의 **전신 투명 PNG**가 화면 오른쪽에 서서 왼쪽 카드를 가리키며,
 *  초보 3단계(① 주점 건설·인재 등용 ② 징병 1,000 ③ 첫 성 점령)를 안내한다.
 *
 *  · 화면: 왼쪽 반투명 먹빛 카드(단계·설명·이전/다음/건너뛰기) + 오른쪽 하연 전신
 *    + 지금 눌러야 할 버튼에 **금빛 점선 테두리와 '지금 여기' 표** + 카드에서 그 자리로
 *    이어지는 **점선 안내선**. 나머지 화면은 네 장의 어둠 상자로 살짝 죽인다.
 *  · 어둠·테두리는 pointer-events:none 이라 **뒤의 진짜 버튼을 그대로 누를 수 있다**
 *    (안내를 보면서 바로 그 버튼을 눌러 보는 것이 이 안내의 목적이다).
 *  · 새 판에서 **세이브당 한 번** 자동으로 뜬다(s.strategists.tour = 1).
 *    [다시 보기]는 여군사 창(js/strategists_v653.js)과 초보 배너에서 언제든.
 *  · 카드는 목표가 화면 아래쪽(성 화면 명령줄)이면 위로, 위쪽이면 아래로 붙는다.
 *    390×844 · 390×680 에서 넘침·겹침이 없도록 CSS 는 css/game.css 의 v6.53 블록.
 * ===================================================================== */
(function (g) {
  'use strict';
  var SK = g.SK || (g.SK = {});
  var DIR = 'assets/strategists/';

  var STEPS = [
    {
      k: '1 / 3 · 주점과 인재',
      t: '주점을 짓고, 인재를 만나요',
      b: '성 화면 <b>[시설 관리]</b>에서 공터에 <b>주점</b>(금 220)을 지으면 <b>[인사·탐색]</b>이 열립니다. 주점에서 <b>인재 1명</b>을 등용하면 초보 1단계 완료!',
      mapHint: '지도에서 <b>내 성</b>을 눌러 들어가면 시작할 수 있어요.',
      city: ['.city-commands .cmd[data-grp="facility"]', '.city-commands .cmd[data-grp="talent"]'],
    },
    {
      k: '2 / 3 · 징병',
      t: '병사 1,000명을 모아요',
      b: '성 화면 <b>[군사]</b> → <b>[징병]</b>으로 내 성 병력을 <b>1,000명 이상</b>으로 늘리세요. 금 150 · 군량 120이 듭니다.',
      mapHint: '지도에서 <b>내 성</b>을 눌러 <b>[군사]</b>로 들어가세요.',
      city: ['.city-commands .cmd[data-grp="military"]', '.grp-row[data-k="recruit"]'],
    },
    {
      k: '3 / 3 · 첫 성',
      t: '이웃한 성 하나를 차지해요',
      b: '지도에서 내 성과 <b>길로 이어진 빈 성·적 성</b>을 눌러 <b>[출진]</b>하세요. 수비병보다 병력이 넉넉해야 이깁니다.',
      mapHint: '지도로 나가 이웃한 <b>빈 성·적 성</b>을 눌러 보세요.',
      city: ['.city-commands .cmd[data-grp="military"]'],
      map: 'enemy',
    },
  ];

  var root = null, stepIdx = 0, timer = null, autoDone = false, lastSig = '';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function isOpen() { return !!(root && !root.hidden); }
  function screenActive(id) {
    var el = document.getElementById(id);
    return !!(el && el.classList.contains('active'));
  }
  function inBattle() {
    return screenActive('screen-battle') || (SK.battleLive && SK.battleLive());
  }

  /* ───────────── DOM ───────────── */
  function build() {
    if (root) return root;
    root = document.createElement('div');
    root.id = 'strat-tour';
    root.className = 'stt';
    root.hidden = true;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'false');
    root.setAttribute('aria-label', '여군사 하연의 초보 안내');
    root.innerHTML =
      '<div class="stt-dim" aria-hidden="true"><i class="stt-sh top"></i><i class="stt-sh left"></i><i class="stt-sh right"></i><i class="stt-sh bottom"></i></div>' +
      '<svg class="stt-line" aria-hidden="true"><path d="M0 0 L0 0" /><circle cx="-9" cy="-9" r="3.2" /></svg>' +
      '<div class="stt-ring" aria-hidden="true"><b class="stt-here">지금 여기</b></div>' +
      '<img class="stt-hero" src="' + DIR + 'hayeon_full.png" alt="여군사 하연" />' +
      '<div class="stt-card" role="document">' +
        '<div class="stt-top">' +
          '<span class="stt-kick"></span>' +
          '<span class="stt-dots" aria-hidden="true"><i></i><i></i><i></i></span>' +
        '</div>' +
        '<b class="stt-title"></b>' +
        '<p class="stt-body"></p>' +
        '<p class="stt-hint"></p>' +
        '<div class="stt-btns">' +
          '<button type="button" class="stt-prev" aria-label="이전 단계">◀</button>' +
          '<button type="button" class="stt-next">다음</button>' +
          '<button type="button" class="stt-skip">건너뛰기</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(root);

    root.querySelector('.stt-prev').addEventListener('click', function () { go(stepIdx - 1); });
    root.querySelector('.stt-next').addEventListener('click', function () {
      if (stepIdx >= STEPS.length - 1) finish(true); else go(stepIdx + 1);
    });
    root.querySelector('.stt-skip').addEventListener('click', function () { finish(true); });
    /* 카드 안 누름이 뒤 화면으로 새지 않게만 막는다 (나머지 화면은 그대로 조작 가능) */
    root.querySelector('.stt-card').addEventListener('click', function (e) { e.stopPropagation(); });
    return root;
  }

  /* ───────────── 목표 찾기 ───────────── */
  function capitalId() {
    var s = SK.state;
    if (!s) return null;
    if (s.playerCapital && s.cities && s.cities[s.playerCapital]) return s.playerCapital;
    var pf = s.playerFaction;
    var list = SK.CITY_LIST || [];
    for (var i = 0; i < list.length; i++) {
      var cs = s.cities && s.cities[list[i].id];
      if (cs && cs.owner === pf) return list[i].id;
    }
    return null;
  }
  function enemyNeighborMarker() {
    var s = SK.state;
    if (!s) return null;
    var cap = capitalId();
    var pf = s.playerFaction;
    var mine = [];
    (SK.CITY_LIST || []).forEach(function (c) {
      var cs = s.cities && s.cities[c.id];
      if (cs && cs.owner === pf) mine.push(c.id);
    });
    /* 내 성 → 가까운 순서로 이웃한 남의 성 하나 (3단계 안내용) */
    var order = cap ? [cap].concat(mine.filter(function (x) { return x !== cap; })) : mine;
    for (var i = 0; i < order.length; i++) {
      var nb = (SK.allNeighbors ? SK.allNeighbors(order[i]) : []) || [];
      for (var j = 0; j < nb.length; j++) {
        var cs2 = s.cities && s.cities[nb[j]];
        if (cs2 && cs2.owner !== pf) {
          var el = document.querySelector('#city-markers .marker[data-id="' + nb[j] + '"]');
          if (el) return { el: el, city: nb[j] };
        }
      }
    }
    return null;
  }
  function findTarget(step) {
    var st = STEPS[step];
    if (!st) return null;
    if (screenActive('screen-city')) {
      for (var i = 0; i < (st.city || []).length; i++) {
        var el = document.querySelector(st.city[i]);
        if (el) return { el: el, where: 'city' };
      }
      /* 성 화면인데 명령줄이 안 보이면(창이 떠 있으면) 목표 없음 — 창을 닫으라고 안내 */
      return null;
    }
    if (screenActive('screen-map')) {
      if (st.map === 'enemy') {
        var e = enemyNeighborMarker();
        if (e) return { el: e.el, where: 'map' };
      }
      var cap = capitalId();
      if (cap) {
        var m = document.querySelector('#city-markers .marker[data-id="' + cap + '"]');
        if (m) return { el: m, where: 'map' };
      }
    }
    return null;
  }

  /* ───────────── 그리기 ───────────── */
  /* 지도 마커(.marker)는 겉 상자가 0×0 이고 아이콘·히트박스가 따로 그려진다.
     그럴 때는 자식(그림·히트박스)들의 합친 네모를 목표 상자로 쓴다. */
  function rectOf(el) {
    if (!el || !el.getBoundingClientRect) return null;
    var r = el.getBoundingClientRect();
    if (r && r.width > 1 && r.height > 1) return r;
    var kids = el.querySelectorAll('.m-hit, .m-icon, img, svg, i');
    var l = null, t = null, ri = null, b = null;
    for (var i = 0; i < kids.length; i++) {
      var q = kids[i].getBoundingClientRect();
      if (!q || q.width < 1 || q.height < 1) continue;
      l = (l == null) ? q.left : Math.min(l, q.left);
      t = (t == null) ? q.top : Math.min(t, q.top);
      ri = (ri == null) ? q.right : Math.max(ri, q.right);
      b = (b == null) ? q.bottom : Math.max(b, q.bottom);
    }
    if (l == null) return null;
    if (ri - l < 12 || b - t < 12) {   /* 너무 작으면 손가락이 닿는 만큼 넓힌다 */
      var cx = (l + ri) / 2, cy = (t + b) / 2;
      l = cx - 18; ri = cx + 18; t = cy - 18; b = cy + 18;
    }
    return { left: l, top: t, right: ri, bottom: b, width: ri - l, height: b - t };
  }
  function placeDim(rect) {
    var W = window.innerWidth, H = window.innerHeight;
    var pad = 6;
    var x0 = rect ? Math.max(0, rect.left - pad) : 0;
    var y0 = rect ? Math.max(0, rect.top - pad) : 0;
    var x1 = rect ? Math.min(W, rect.right + pad) : 0;
    var y1 = rect ? Math.min(H, rect.bottom + pad) : 0;
    var sh = root.querySelectorAll('.stt-sh');
    var set = function (el, l, t, w, h) {
      el.style.left = l + 'px'; el.style.top = t + 'px';
      el.style.width = Math.max(0, w) + 'px'; el.style.height = Math.max(0, h) + 'px';
    };
    if (!rect) {
      set(sh[0], 0, 0, 0, 0); set(sh[1], 0, 0, 0, 0); set(sh[2], 0, 0, 0, 0);
      set(sh[3], 0, 0, W, H);
      return;
    }
    set(sh[0], 0, 0, W, y0);                 // 위
    set(sh[1], 0, y0, x0, y1 - y0);          // 왼
    set(sh[2], x1, y0, W - x1, y1 - y0);     // 오른
    set(sh[3], 0, y1, W, H - y1);            // 아래
  }
  function placeRing(rect) {
    var ring = root.querySelector('.stt-ring');
    if (!rect) { ring.hidden = true; return; }
    var pad = 6;
    ring.hidden = false;
    ring.style.left = Math.max(0, rect.left - pad) + 'px';
    ring.style.top = Math.max(0, rect.top - pad) + 'px';
    ring.style.width = Math.min(window.innerWidth, rect.width + pad * 2) + 'px';
    ring.style.height = Math.min(window.innerHeight, rect.height + pad * 2) + 'px';
    var here = ring.querySelector('.stt-here');
    /* 표는 테두리 위쪽에 — 화면 맨 위 요소면 안쪽으로 넣는다 */
    var top = rect.top - pad;
    here.classList.toggle('in', top < 34);
  }
  function placeCard(rect) {
    var card = root.querySelector('.stt-card');
    var H = window.innerHeight;
    var nearBottom = rect ? (rect.top + rect.height / 2) > H * 0.5 : false;
    card.classList.toggle('top', nearBottom);
    card.classList.toggle('bottom', !nearBottom);
    root.classList.toggle('card-top', nearBottom);
    root.classList.toggle('no-target', !rect);
  }
  function placeLine(rect) {
    var svg = root.querySelector('.stt-line');
    var path = svg.querySelector('path');
    var dot = svg.querySelector('circle');
    if (!rect) { path.setAttribute('d', 'M0 0 L0 0'); dot.setAttribute('cx', -20); dot.setAttribute('cy', -20); return; }
    var card = root.querySelector('.stt-card');
    var cr = card.getBoundingClientRect();
    /* 카드의 목표 쪽 모서리 → 목표 상자의 가운데 */
    var sx = Math.min(cr.right, Math.max(cr.left, (rect.left + rect.right) / 2));
    var sy = card.classList.contains('bottom') ? cr.top : cr.bottom;
    var ex = (rect.left + rect.right) / 2;
    var ey = (rect.top + rect.bottom) / 2;
    /* 목표가 카드 안쪽이면 선을 그리지 않는다 */
    var inside = ex > cr.left && ex < cr.right && ey > cr.top && ey < cr.bottom;
    if (inside) { path.setAttribute('d', 'M0 0 L0 0'); dot.setAttribute('cx', -20); dot.setAttribute('cy', -20); return; }
    var mx = sx + (ex - sx) * 0.45;
    var my = sy + (ey - sy) * 0.55;
    path.setAttribute('d', 'M' + sx.toFixed(1) + ' ' + sy.toFixed(1) + ' Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + ex.toFixed(1) + ' ' + ey.toFixed(1));
    dot.setAttribute('cx', ex.toFixed(1));
    dot.setAttribute('cy', ey.toFixed(1));
  }

  function paint() {
    if (!isOpen()) return;
    var st = STEPS[stepIdx];
    if (!st) return;
    var tgt = findTarget(stepIdx);
    var rect = tgt ? rectOf(tgt.el) : null;
    /* 게임 창(시설·군사·등용…)이 열려 있으면 어둠·테두리·전신은 걷고 카드만 남긴다
       — 창을 가리지 않고, 안내 글은 계속 읽을 수 있게 */
    root.classList.toggle('noveil', modalOpen());
    var inCity = screenActive('screen-city');
    var sig = [stepIdx, inCity ? 'c' : (screenActive('screen-map') ? 'm' : 'x'), tgt ? (tgt.el.className || '') + (tgt.el.dataset ? JSON.stringify(tgt.el.dataset) : '') : '-',
      rect ? Math.round(rect.left) + ',' + Math.round(rect.top) + ',' + Math.round(rect.width) : '-'].join('|');
    if (sig !== lastSig) {
      var card = root.querySelector('.stt-card');
      card.querySelector('.stt-kick').textContent = st.k;
      card.querySelector('.stt-title').textContent = st.t;
      card.querySelector('.stt-body').innerHTML = st.b;
      var hintEl = card.querySelector('.stt-hint');
      var hint = '';
      if (!rect) {
        hint = inCity ? '명령줄이 보이지 않아요 — 열린 창을 닫으면 [시설 관리]·[군사]가 보입니다.'
          : (st.mapHint || '지도에서 내 성을 눌러 들어가세요.');
      } else if (tgt && tgt.where === 'map' && st.mapHint) {
        hint = st.mapHint;
      }
      hintEl.innerHTML = hint || '';
      hintEl.hidden = !hint;
      var dots = card.querySelectorAll('.stt-dots i');
      Array.prototype.forEach.call(dots, function (d, i) { d.className = i === stepIdx ? 'on' : (i < stepIdx ? 'done' : ''); });
      card.querySelector('.stt-prev').disabled = stepIdx === 0;
      card.querySelector('.stt-next').textContent = stepIdx >= STEPS.length - 1 ? '시작하기' : '다음';
      card.querySelector('.stt-skip').textContent = stepIdx >= STEPS.length - 1 ? '닫기' : '건너뛰기';
      lastSig = sig;
    }
    placeDim(rect);
    placeRing(rect);
    placeCard(rect);
    placeLine(rect);
  }

  /* ───────────── 열기 / 닫기 ───────────── */
  function go(i) {
    if (i < 0) i = 0;
    if (i > STEPS.length - 1) i = STEPS.length - 1;
    stepIdx = i;
    lastSig = '';
    paint();
  }
  function markDone() {
    var s = SK.state;
    if (!s || !SK.stratEnsure) return;
    var o = SK.stratEnsure(s);
    if (!o) return;
    if (o.tour !== 1) {
      o.tour = 1;
      if (SK.save) { try { SK.save(); } catch (e) { /* ignore */ } }
    }
  }
  function finish(byUser) {
    close();
    if (byUser) markDone();
  }
  function open(force) {
    build();
    if (inBattle()) return false;
    stepIdx = 0;
    lastSig = '';
    autoDone = true;
    root.hidden = false;
    root.classList.add('on');
    paint();
    if (timer) clearInterval(timer);
    timer = setInterval(function () {
      if (!isOpen()) return;
      /* 전장에 들어가면 안내는 접는다 — 전투 화면 위에 떠 있으면 안 된다 */
      if (inBattle()) { finish(true); return; }
      try { paint(); } catch (e) { /* ignore */ }
    }, 400);
    return true;
  }
  function close() {
    if (!root) return;
    root.hidden = true;
    root.classList.remove('on');
    if (timer) { clearInterval(timer); timer = null; }
  }
  SK.stratTour = {
    open: open,
    close: close,
    isOpen: isOpen,
    step: function () { return stepIdx + 1; },
    steps: STEPS.length,
    _paint: paint,
  };

  /* ───────────── 새 판에서 한 번 자동으로 ───────────── */
  function modalOpen() {
    var m = document.querySelector('#modal-root .modal-layer');
    return !!m;
  }
  function maybeAuto() {
    if (autoDone || isOpen()) return;
    /* 게임이 먼저 띄운 창(세계관 안내·월정산·사건)이 떠 있으면 그 창을 닫은 뒤에 연다 */
    if (modalOpen()) return;
    var s = SK.state;
    if (!s || !s.cities) return;
    if (s.tutorial || s.story || s.over) return;
    if (SK.isTutorial && SK.isTutorial()) return;
    if (inBattle()) return;
    if (!screenActive('screen-map')) return;
    if ((s.turn || 1) > 3) return;
    if (SK.devObs && SK.devObs.on) return;
    var o = SK.stratEnsure ? SK.stratEnsure(s) : s.strategists;
    if (!o || o.tour === 1) return;
    /* 지도가 그려질 시간을 조금 준다 */
    setTimeout(function () {
      if (isOpen() || !screenActive('screen-map')) return;
      if (!document.querySelector('#city-markers .marker')) return;
      open(false);
    }, 1400);
  }
  setInterval(function () {
    try {
      /* 전장· 튜토리얼·열전으로 넘어가면 자동 안내는 접는다 (다시 보기는 그대로) */
      if (isOpen() && inBattle()) { finish(true); return; }
      maybeAuto();
    } catch (e) { /* ignore */ }
  }, 1500);

  /* 초보 배너 옆 [다시 보기] — 배너 HTML 은 index.html, 버튼은 여기서 한 번 끼운다 */
  function bindReplay() {
    var banner = document.getElementById('novice-quest-banner');
    if (!banner) return;
    if (banner.querySelector('.nq-tour')) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'nq-tour';
    b.textContent = '📖 여군사';
    b.setAttribute('aria-label', '여군사 하연의 초보 안내 다시 보기');
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); open(true); });
    banner.insertBefore(b, banner.querySelector('.nq-fold'));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(bindReplay, 120); });
  else setTimeout(bindReplay, 120);

  window.addEventListener('resize', function () { if (isOpen()) paint(); });
})(typeof window !== 'undefined' ? window : this);
