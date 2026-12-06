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
 *
 *  ── v6.56 (겹침·진행 판정 수정) ──────────────────────────────────────
 *  ① **게임 창이 열리면 안내는 스스로 접힌다.**  #strat-tour 는 #app 밖(body)에 있어
 *     #app(position:fixed = 자체 스태킹 컨텍스트) 안의 게임 창(#modal-root z80)보다
 *     늘 위에 그려졌다 → 내정·징병·출전 창 위로 카드와 하연 전신이 겹쳐 [닫기]까지 가렸다.
 *     이제 `#modal-root .modal-layer` 가 하나라도 떠 있으면 root.hidden = true 로
 *     통째로 접고, 창이 닫히면 0.4초 안에 그 자리에서 되살아난다 (겹침 0).
 *  ② **안내를 열 때는 열려 있던 창을 먼저 닫는다** — [다시 보기]를 여군사 창 안에서
 *     눌러도 안내가 창에 가리지 않고 깨끗한 화면에서 시작한다.
 *  ③ **단계는 세이브 값으로 판정한다** — 주점 건설·등용·징병·점령을 해도 [다음]을
 *     누르기 전까지 2/3 카드가 그대로 남아 "징병을 했는데 계속 징병하라고 한다"가 됐다.
 *     이제 ①인재 +1 ②병력 +1,000 ③성 +1 을 초보 배너(js/novice_v639.js)와 **같은 기준값**
 *     (s.noviceQuest 의 h0/t0/c0)으로 보고, 이룬 단계는 '✓ 완료'를 1.4초 보여 준 뒤
 *     스스로 다음 단계로 넘어간다. 3단계까지 끝나면 안내는 다시 뜨지 않는다.
 *  ④ 1단계는 **주점이 없으면 [시설 관리]**, 주점이 있으면 **[인사·탐색] → 주점**을
 *     가리킨다 (예전에는 주점을 지어도 계속 [시설 관리]만 가리켜 등용 안내가 엉뚱했다).
 *  ⑤ [다시 보기]는 **아직 못 이룬 첫 단계**부터 연다 (끝난 단계를 다시 시키지 않는다).
 *  ⑥ 3단계는 **출진(이웃 성 공략)이 아니라 내정으로 기반 다지기**다 — 사용자 지시
 *     "출전은 튜토리얼에서 빼, 초반에 망하겠어". 시장·농원을 짓거나 증축해 살림을 키운다.
 *     (초반 병력으로 성을 공략하라는 안내가 새 유저의 판을 말아먹던 문제)
 *
 *  ── v6.58 (3단계를 '가벼운 내정·훈련 1회'로) ─────────────────────────
 *   사용자 제보: 영안은 시작부터 시설 칸이 6/6(공터 0)이라 "시장·농원 건설/증축"을 시키면
 *   초반 자금으로 비싼 증축을 강요받았다. 그래서 3단계를 **가볍게 한 번**으로 바꾼다:
 *   [내정] 탭의 [군사 조언 · 내정 실행]에서 **개간·상업·백성 위로·훈련** 중 하나를 실행하면
 *   완료(main s.domDone +1). 시설 건설·증축은 더 이상 요구하지 않는다.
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
      /* 주점이 이미 있으면 이 글로 바뀐다 (등용으로 바로 안내) */
      t2: '주점에서 인재를 만나요',
      b2: '이 성에 주점이 있습니다. <b>[인사·탐색]</b> → <b>[주점 — 인재 등용]</b>에서 <b>인재 1명</b>을 등용하면 초보 1단계 완료!',
      doneT: '주점과 인재 — 1단계 완료!',
      mapHint: '지도에서 <b>내 성</b>을 눌러 들어가면 시작할 수 있어요.',
      city: ['.city-commands .cmd[data-grp="facility"]'],
      city2: ['.city-commands .cmd[data-grp="talent"]', '.city-commands .cmd[data-grp="facility"]'],
    },
    {
      k: '2 / 3 · 징병',
      t: '병사 1,000명을 모아요',
      b: '성 화면 <b>[군사]</b> → <b>[징병]</b>으로 내 성 병력을 <b>1,000명 이상</b>으로 늘리세요. 금 150 · 군량 120이 듭니다.',
      doneT: '징병 — 2단계 완료!',
      mapHint: '지도에서 <b>내 성</b>을 눌러 <b>[군사]</b>로 들어가세요.',
      city: ['.city-commands .cmd[data-grp="military"]', '.grp-row[data-k="recruit"]'],
    },
    {
      k: '3 / 3 · 내정',
      t: '가벼운 내정을 한 번 해요',
      b: '성 화면 <b>[내정]</b> 탭의 <b>[군사 조언 · 내정 실행]</b>에서 <b>개간·상업·백성 위로</b> 중 하나를 하거나, <b>[군사] → [훈련]</b>을 한 번 하면 3단계 완료! 시설을 새로 짓거나 비싸게 증축하지 않아도 됩니다.',
      doneT: '내정 첫걸음 — 3단계 완료!',
      mapHint: '지도에서 <b>내 성</b>을 눌러 <b>[내정]</b> 탭으로 들어가세요.',
      city: ['#btn-dom-advice', '#city-tabs .ct-tab[data-tab="domestic"]', '.city-commands .cmd[data-grp="military"]'],
    },
  ];

  var root = null, stepIdx = 0, timer = null, autoDone = false, lastSig = '';
  /* v6.56 — active = 안내가 '돌고 있는' 상태. 창이 열려 잠깐 접혀 있어도(숨김) active 는 유지된다 */
  var active = false, doneAt = 0, doneIdx = -1, closedAt = 0;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function isOpen() { return !!(active && root && !root.hidden); }
  function screenActive(id) {
    var el = document.getElementById(id);
    return !!(el && el.classList.contains('active'));
  }
  function inBattle() {
    return screenActive('screen-battle') || (SK.battleLive && SK.battleLive());
  }
  /* 게임 창(SK.modal 한 겹 이상)이 떠 있는가 — #modal-root 는 #app 안, #strat-tour 는 body 라
     창이 뜬 채로 두면 안내가 창 위에 겹친다. 겹치면 안내를 접는다. */
  function windowOpen() {
    return !!document.querySelector('#modal-root .modal-layer');
  }
  /* 열려 있는 게임 창을 모두 닫는다 (안내를 열 때 한 번) */
  function closeWindows() {
    var stack = [];
    try { stack = (SK.modalStack || []).slice(); } catch (e) { stack = []; }
    for (var i = stack.length - 1; i >= 0; i--) {
      try { if (stack[i] && stack[i].close) stack[i].close(); } catch (e) { /* ignore */ }
    }
    try {
      var rest = document.querySelectorAll('#modal-root .modal-layer');
      for (var j = 0; j < rest.length; j++) {
        var b = rest[j].querySelector('.modal-actions button');
        if (b) { try { b.click(); } catch (e) { /* ignore */ } }
      }
    } catch (e) { /* ignore */ }
  }

  /* ───────────── 진행 판정 (초보 배너와 같은 기준값) ───────────── */
  function pfOf(s) { return (s && s.playerFaction) || 'caocao'; }
  function heroCount(s) { return (s && s.heroes) ? s.heroes.length : 0; }
  function myCities(s) {
    var pf = pfOf(s);
    return (SK.CITY_LIST || []).filter(function (c) { return s.cities[c.id] && s.cities[c.id].owner === pf; });
  }
  function troopSum(s) {
    return myCities(s).reduce(function (a, c) {
      var cs = s.cities[c.id] || {};
      return a + (cs.troops || 0);
    }, 0);
  }
  function cityCount(s) { return myCities(s).length; }
  /* 경제 시설 점수 — 시장·농원의 개수 + 레벨 합. (v6.58부터 3단계 판정에는 쓰지 않고,
     옛 세이브의 e0 기준값만 그대로 보존한다) */
  function ecoScore(s) {
    var n = 0;
    myCities(s).forEach(function (c) {
      var cs = s.cities[c.id] || {};
      (cs.slots || []).forEach(function (sl) {
        if (sl && (sl.key === 'market' || sl.key === 'farm')) n += (Number(sl.lv) || 1);
      });
    });
    return n;
  }
  /* v6.58 — 가벼운 내정·훈련 실행 횟수 (js/app.js domMark 가 +1) */
  function domDone(s) {
    if (SK.domDoneOf) { try { return SK.domDoneOf(s); } catch (e) { /* fall through */ } }
    return Number(s && s.domDone) || 0;
  }
  function curCityId(s) {
    var id = s && s.lastCity;
    if (id && s.cities[id] && s.cities[id].owner === pfOf(s)) return id;
    var mine = myCities(s);
    return mine.length ? mine[0].id : null;
  }
  function cityHasTavern(s, id) {
    var cs = s && s.cities && s.cities[id];
    if (!cs) return false;
    return (cs.slots || []).some(function (sl) { return sl && sl.key === 'tavern'; });
  }
  /* 기준값 — 새 판이면 초보 배너가 찍어 둔 s.noviceQuest(h0/t0/c0)를 그대로 쓴다.
     (두 안내가 서로 다른 기준으로 판정해 "배너는 완료인데 여군사는 아니라고" 하던 일을 막는다) */
  function baseOf(s) {
    var q = (s && s.noviceQuest && !s.noviceQuest.legacy) ? s.noviceQuest : null;
    var o = null;
    if (!q) { try { o = SK.stratEnsure ? SK.stratEnsure(s) : null; } catch (e) { o = null; } }
    var b = q || (o && o.base) || (o ? (o.base = {}) : {});
    if (b.h0 == null) b.h0 = heroCount(s);
    if (b.t0 == null) b.t0 = troopSum(s);
    if (b.c0 == null) b.c0 = cityCount(s);
    /* v6.56 — 내정(경제 시설) 기준값. 옛 세이브는 처음 볼 때 한 번 찍는다 */
    if (b.e0 == null) b.e0 = ecoScore(s);
    /* v6.58 — 가벼운 내정·훈련 기준값 */
    if (b.d0 == null) b.d0 = domDone(s);
    if (b.m0 == null) b.m0 = (s && s.turn) || 1;
    return b;
  }
  function stepDone(i, s) {
    if (!s || !s.cities) return false;
    var b = baseOf(s);
    if (i === 0) return heroCount(s) >= b.h0 + 1;          /* 인재 1명 등용 */
    if (i === 1) return troopSum(s) >= b.t0 + 1000;        /* 병사 1,000명 */
    if (i === 2) return domDone(s) >= (Number(b.d0) || 0) + 1;  /* v6.58 — 가벼운 내정·훈련 1회 */
    return false;
  }
  function step1Phase(s) {
    if (stepDone(0, s)) return 'done';
    return cityHasTavern(s, curCityId(s)) ? 'recruit' : 'build';
  }
  function firstTodo(s) {
    for (var i = 0; i < STEPS.length; i++) if (!stepDone(i, s)) return i;
    return STEPS.length - 1;
  }
  function allDone(s) {
    for (var i = 0; i < STEPS.length; i++) if (!stepDone(i, s)) return false;
    return true;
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
          /* v6.63 — 전신 일러스트 접기 토글 (하단 커맨드를 가리지 않게) */
          '<button type="button" class="stt-art" aria-label="여군사 그림 접기" title="여군사 그림 접기/펴기">🌸</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(root);

    root.querySelector('.stt-prev').addEventListener('click', function () { go(stepIdx - 1); });
    root.querySelector('.stt-next').addEventListener('click', function () {
      if (stepIdx >= STEPS.length - 1) finish(true); else go(stepIdx + 1);
    });
    root.querySelector('.stt-skip').addEventListener('click', function () { finish(true); });
    /* v6.63 — 그림 접기/펴기 (선택은 이 기기에 기억) */
    var artBtn = root.querySelector('.stt-art');
    function paintArtBtn() {
      var hid = root.classList.contains('art-hide');
      if (!artBtn) return;
      artBtn.classList.toggle('on', hid);
      artBtn.setAttribute('aria-label', hid ? '여군사 그림 펴기' : '여군사 그림 접기');
    }
    if (artBtn) artBtn.addEventListener('click', function () {
      root.classList.toggle('art-hide');
      paintArtBtn();
      try { localStorage.setItem('sk.stt.art', root.classList.contains('art-hide') ? '0' : '1'); } catch (e) { /* ignore */ }
    });
    try { if (localStorage.getItem('sk.stt.art') === '0') root.classList.add('art-hide'); } catch (e) { /* ignore */ }
    paintArtBtn();
    /* 카드 안 누름이 뒤 화면으로 새지 않게만 막는다 (나머지 화면은 그대로 조작 가능) */
    root.querySelector('.stt-card').addEventListener('click', function (e) { e.stopPropagation(); });
    return root;
  }

  /* ───────────── 목표 찾기 ───────────── */
  function capitalId() {
    var s = SK.state;
    if (!s) return null;
    if (s.playerCapital && s.cities && s.cities[s.playerCapital]) return s.playerCapital;
    var cur = curCityId(s);
    return cur;
  }
  function enemyNeighborMarker() {
    var s = SK.state;
    if (!s) return null;
    var cap = capitalId();
    var pf = s.playerFaction;
    var mine = myCities(s).map(function (c) { return c.id; });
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
  function citySelectors(i, s) {
    if (i === 0) {
      var st1 = STEPS[0];
      return step1Phase(s) === 'recruit' ? (st1.city2 || st1.city) : st1.city;
    }
    return STEPS[i].city || [];
  }
  function findTarget(step, s) {
    var st = STEPS[step];
    if (!st) return null;
    if (screenActive('screen-city')) {
      var sels = citySelectors(step, s);
      for (var i = 0; i < sels.length; i++) {
        var el = document.querySelector(sels[i]);
        /* v6.58 — 다른 탭에 가려 화면에 없는 버튼은 건너뛴다(0×0).
           그러면 마지막 후보(탭 버튼)가 잡혀 '내정 탭을 누르세요'로 안내된다. */
        if (el) {
          var rr = el.getBoundingClientRect();
          if (rr && rr.width > 1 && rr.height > 1) return { el: el, where: 'city' };
        }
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

  /* 안내를 보이거나 접는다 (창이 열려 있을 때는 접힘 — active 는 그대로) */
  function show(on) {
    if (!root) return;
    if (on && root.hidden) { root.hidden = false; }
    else if (!on && !root.hidden) { root.hidden = true; closedAt = Date.now(); }
  }

  function paint() {
    if (!active) return;
    /* ① 게임 창이 떠 있으면 통째로 접는다 — 창 위에 겹치지 않게 (v6.56) */
    if (windowOpen()) { show(false); return; }
    show(true);
    var st = STEPS[stepIdx];
    if (!st) return;
    var s = SK.state;
    var done = s ? stepDone(stepIdx, s) : false;
    var phase = (stepIdx === 0) ? step1Phase(s) : '';
    var tgt = done ? null : findTarget(stepIdx, s);
    var rect = tgt ? rectOf(tgt.el) : null;
    var inCity = screenActive('screen-city');
    var sig = [stepIdx, phase, done ? 1 : 0, inCity ? 'c' : (screenActive('screen-map') ? 'm' : 'x'),
      tgt ? (tgt.el.className || '') + (tgt.el.dataset ? JSON.stringify(tgt.el.dataset) : '') : '-',
      rect ? Math.round(rect.left) + ',' + Math.round(rect.top) + ',' + Math.round(rect.width) : '-'].join('|');
    if (sig !== lastSig) {
      var card = root.querySelector('.stt-card');
      var kick = st.k, title = st.t, body = st.b;
      if (stepIdx === 0 && phase === 'recruit') { title = st.t2; body = st.b2; }
      card.classList.toggle('done', done);
      root.classList.toggle('done', done);
      if (done) {
        kick = st.k;
        title = st.doneT;
        body = '<b>잘하셨습니다!</b> 다음 안내로 이어집니다.';
      }
      card.querySelector('.stt-kick').textContent = done ? ('✓ ' + kick) : kick;
      card.querySelector('.stt-title').textContent = title;
      card.querySelector('.stt-body').innerHTML = body;
      var hintEl = card.querySelector('.stt-hint');
      var hint = '';
      if (done) {
        hint = '';
      } else if (!rect) {
        hint = inCity ? '명령줄이 보이지 않아요 — 열린 창을 닫고 [내정] 탭을 보세요.'
          : (st.mapHint || '지도에서 내 성을 눌러 들어가세요.');
      } else if (tgt && tgt.where === 'map' && st.mapHint) {
        hint = st.mapHint;
      }
      hintEl.innerHTML = hint || '';
      hintEl.hidden = !hint;
      var dots = card.querySelectorAll('.stt-dots i');
      Array.prototype.forEach.call(dots, function (d, i) {
        d.className = (i === stepIdx && !done) ? 'on' : ((i < stepIdx || (i === stepIdx && done)) ? 'done' : '');
      });
      card.querySelector('.stt-prev').disabled = stepIdx === 0;
      card.querySelector('.stt-next').textContent = done
        ? (stepIdx >= STEPS.length - 1 ? '완료' : '다음 단계 ▶')
        : (stepIdx >= STEPS.length - 1 ? '시작하기' : '다음');
      card.querySelector('.stt-skip').textContent = stepIdx >= STEPS.length - 1 ? '닫기' : '건너뛰기';
      lastSig = sig;
    }
    placeDim(rect);
    placeRing(rect);
    placeCard(rect);
    placeLine(rect);
    /* ② 이룬 단계는 '✓ 완료'를 잠깐 보여 주고 스스로 다음으로 넘어간다 (v6.56) */
    if (done) {
      if (doneIdx !== stepIdx) { doneIdx = stepIdx; doneAt = Date.now(); }
      else if (Date.now() - doneAt > 1400) { advance(); }
    } else {
      doneIdx = -1; doneAt = 0;
    }
  }

  function advance() {
    doneIdx = -1; doneAt = 0;
    if (stepIdx >= STEPS.length - 1) {
      if (SK.toast) SK.toast('🌸 여군사 안내 — 초보 3단계를 모두 마쳤습니다!');
      finish(true);
      return;
    }
    go(stepIdx + 1);
  }

  /* ───────────── 열기 / 닫기 ───────────── */
  function go(i) {
    if (i < 0) i = 0;
    if (i > STEPS.length - 1) i = STEPS.length - 1;
    stepIdx = i;
    lastSig = '';
    doneIdx = -1; doneAt = 0;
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
    var s = SK.state;
    /* ⑤ 아직 못 이룬 첫 단계부터 — 다 이뤘으면 마지막 단계(완료 표)에서 마친다 */
    stepIdx = s ? firstTodo(s) : 0;
    lastSig = '';
    doneIdx = -1; doneAt = 0;
    autoDone = true;
    active = true;
    root.classList.add('on');
    /* ② 열려 있던 게임 창을 닫고 깨끗한 화면에서 시작 (겹침 0) */
    var hadWin = windowOpen();
    if (hadWin) closeWindows();
    paint();
    if (hadWin) setTimeout(function () { if (active) paint(); }, 340);
    if (timer) clearInterval(timer);
    timer = setInterval(function () {
      if (!active) return;
      /* 전장에 들어가면 안내는 접는다 — 전투 화면 위에 떠 있으면 안 된다 */
      if (inBattle()) { finish(true); return; }
      try { paint(); } catch (e) { /* ignore */ }
    }, 400);
    return true;
  }
  function close() {
    active = false;
    if (!root) return;
    root.hidden = true;
    root.classList.remove('on', 'done', 'noveil');
    root.querySelector('.stt-card').classList.remove('done');
    if (timer) { clearInterval(timer); timer = null; }
  }
  SK.stratTour = {
    open: open,
    close: close,
    isOpen: isOpen,
    step: function () { return stepIdx + 1; },
    steps: STEPS.length,
    _paint: paint,
    /* 검수용 — 지금 단계·판정 근거 */
    _state: function () {
      var s = SK.state;
      var b = s ? baseOf(s) : null;
      return {
        active: active, hidden: !!(root && root.hidden), step: stepIdx + 1, phase: (stepIdx === 0) ? step1Phase(s) : '',
        done: [0, 1, 2].map(function (i) { return stepDone(i, s); }),
        base: b, heroes: heroCount(s), troops: troopSum(s), cities: cityCount(s), dom: domDone(s), eco: ecoScore(s),
        windowOpen: windowOpen(), inBattle: inBattle(),
      };
    },
  };

  /* ───────────── 새 판에서 한 번 자동으로 ───────────── */
  function maybeAuto() {
    if (autoDone || active) return;
    /* 게임이 먼저 띄운 창(세계관 안내·월정산·사건)이 떠 있으면 그 창을 닫은 뒤에 연다 */
    if (windowOpen()) return;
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
    if (allDone(s)) { markDone(); return; }   /* 이미 3단계를 다 이뤘으면 띄우지 않는다 */
    /* 지도가 그려질 시간을 조금 준다 */
    setTimeout(function () {
      if (active || !screenActive('screen-map')) return;
      if (!document.querySelector('#city-markers .marker')) return;
      if (windowOpen()) return;
      open(false);
    }, 1400);
  }
  setInterval(function () {
    try {
      /* 전장· 튜토리얼·열전으로 넘어가면 자동 안내는 접는다 (다시 보기는 그대로) */
      if (active && inBattle()) { finish(true); return; }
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

  window.addEventListener('resize', function () { if (active) paint(); });
})(typeof window !== 'undefined' ? window : this);
