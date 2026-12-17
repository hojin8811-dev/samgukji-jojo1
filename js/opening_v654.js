/* =====================================================================
 * 《삼국지-꼬마영웅 난타전》 v6.54 — 🎬 오프닝 4컷 (js/opening_v654.js)
 *
 *  꼬마베이스볼・꼬마일레븐식 **전체 화면 4컷 오프닝**을 이 게임 톤(개그 · 귀염)으로.
 *
 *   1/4 조조전식 격자 전쟁   — 격자 위에서 꼬마 영웅들이 삐죽삐죽 난타전
 *   2/4 중원 통일… 끝이야?!  — 천하를 다 합쳤더니 한반도에서 보스가 온다 (한국 명장 연합 · 을지문덕)
 *   3/4 지으면 끝? 관리가 시작 — 쌀가마·문서·병영·서당, 건물만 세우면 끝이 아니다
 *   4/4 드디어 — 나만의 군사! — 초록빛 여군사 하연이 합류해 어질러진 판을 정리한다
 *
 *  · 그림은 **글자 없는 9:16 일러스트**(assets/opening/slide1~4.webp)이고,
 *    제목·설명은 HTML 로 얹는다(폰 글꼴이 또렷하고 다국어·수정이 쉽다).
 *  · 화면: 위 [삼국지-꼬마영웅 난타전 · 오프닝] + `1 / 4`, 아래 금빛 제목 · 두 줄 설명 · 4점,
 *    맨 아래 [건너뛰기] [이전] [다음]/[시작하기]. 좌우 스와이프 · ←/→/Enter/Esc 키 지원.
 *  · **처음 한 번만 저절로** 뜬다(localStorage `samgukji-jojo-opening-v1`).
 *    다시 보기는 [⚙ 설정]과 [📖 입문 가이드] 안의 [🎬 오프닝 다시 보기] — 언제든.
 *    QA·점검용으로 주소에 `?noopening=1` 을 붙이면 저절로 뜨지 않는다.
 *  · **v7.32 — 저절로 뜨는 자리를 표지 → 1막 시작으로 옮겼다**(사용자 지시 2026-12-17).
 *    표지에 들어오자마자 0.9초 뒤 덮던 자동 재생을 없애고, 시나리오 화면에서
 *    **`1막 · 천하제일 대난투`를 처음 시작할 때**(`SK.opening.startFirst(cb)`) 4컷이 먼저 뜬 뒤,
 *    닫으면(건너뛰기·마지막 컷 완료·뒤로가기 어느 쪽이든) 곧바로 1막 군주 선택으로 넘어간다.
 *    한 번 본 뒤에는 종전처럼 `samgukji-jojo-opening-v1` 때문에 다시 뜨지 않는다.
 *  · 초보 안내(js/novice_v639.js · js/strat_tour_v653.js)와 겹치지 않는다:
 *    재생 중 여군사 안내가 떠 있으면 잠깐 접었다가 닫을 때 되돌린다.
 *    안드로이드 뒤로가기는 오프닝만 닫는다(모달 스택에 등록).
 *  · 모양·색은 css/game.css 끝 v6.54 블록(#opening · .op-*).
 * ===================================================================== */
'use strict';
(function (g) {
  var SK = g.SK || (g.SK = {});
  var KEY = 'samgukji-jojo-opening-v1';
  var V = '214';
  var SLIDES = [
    {
      src: 'assets/opening/slide1.webp',
      kick: '1 / 4 · 조조전식 전쟁',
      t: '조조전식 격자 전쟁!',
      p: '한 칸 한 칸이 목숨줄 — 삐죽삐죽 출진!<br>관우도 장비도 조조도, 오늘은 다 같이 난타전.',
    },
    {
      src: 'assets/opening/slide2.webp',
      kick: '2 / 4 · 중원 통일, 그 다음은?',
      t: '중원 통일… 끝이야?!',
      p: '천하를 다 합쳤더니, 지도가 뒤집힌다.<br>한반도에서 보스가 온다 — “살수에서 만나자!”',
    },
    {
      src: 'assets/opening/slide3.webp',
      kick: '3 / 4 · 내정과 관리',
      t: '지으면 끝? 관리가 시작!',
      p: '쌀가마·문서·병영·서당, 쏟아지는 살림살이.<br>건물만 세우면 끝이 아니다 — 관리가 진짜다!',
    },
    {
      src: 'assets/opening/slide4.webp',
      kick: '4 / 4 · 나만의 군사',
      t: '드디어 — 나만의 군사!',
      p: '이번 업데이트, 초록빛 군사 하연이 합류!<br>내정도 전장도 — 어질러진 판을 척척 정리한다.',
    },
  ];

  var root = null, idx = 0, opened = false, autoDone = false, autoTimer = null;
  var tourWasOpen = false, stackEntry = null;
  var afterClose = null;   /* v7.32 — 오프닝을 닫은 뒤에 이어 할 일(1막 군주 선택) */

  function $(sel, el) { return (el || document).querySelector(sel); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function seen() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
  function markSeen() { try { localStorage.setItem(KEY, '1'); } catch (e) { /* 저장이 막혀도 이번 판은 그대로 */ } }
  function isOpen() { return !!(opened && root && !root.hidden); }
  function sfx() { try { if (SK.sfx && SK.sfx.play) SK.sfx.play('ui'); } catch (e) { /* ignore */ } }
  function track(step) {
    try {
      if (typeof g.skTrack === 'function') g.skTrack('opening_view', { step: step, total: SLIDES.length });
    } catch (e) { /* 통계 실패는 게임을 막지 않는다 */ }
  }
  function modalOpen() { return !!$('#modal-root .modal-layer:not(.out)'); }

  /* ───────────── DOM ───────────── */
  function build() {
    if (root) return root;
    root = document.createElement('div');
    root.id = 'opening';
    root.hidden = true;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', '삼국지-꼬마영웅 난타전 오프닝');
    root.innerHTML =
      '<div class="op-stage">' +
        '<img class="op-img" alt="" decoding="async">' +
        '<div class="op-head"><b>삼국지-꼬마영웅 난타전 · 오프닝</b><span class="op-step">1 / 4</span></div>' +
        '<div class="op-cap">' +
          '<span class="op-kick"></span>' +
          '<h2></h2>' +
          '<p></p>' +
          '<div class="op-dots" aria-hidden="true"></div>' +
        '</div>' +
      '</div>' +
      '<div class="op-bar">' +
        '<button type="button" class="op-skip">건너뛰기</button>' +
        '<button type="button" class="op-prev" aria-label="이전 컷">이전</button>' +
        '<button type="button" class="op-next">다음</button>' +
      '</div>';
    document.body.appendChild(root);

    $('.op-skip', root).addEventListener('click', function () { close(true); });
    $('.op-prev', root).addEventListener('click', function () { go(-1); });
    $('.op-next', root).addEventListener('click', function () { go(1); });

    /* 좌우 스와이프 — 손가락으로 넘긴다 */
    var stg = $('.op-stage', root), x0 = null, y0 = null;
    stg.addEventListener('pointerdown', function (e) { x0 = e.clientX; y0 = e.clientY; });
    stg.addEventListener('pointerup', function (e) {
      if (x0 == null) return;
      var dx = e.clientX - x0, dy = e.clientY - y0;
      x0 = null; y0 = null;
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
    });
    stg.addEventListener('pointercancel', function () { x0 = null; y0 = null; });

    /* 키보드 — →/←/Enter/Esc (데스크톱 점검용) */
    document.addEventListener('keydown', function (e) {
      if (!isOpen()) return;
      if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); go(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      else if (e.key === 'Escape') { e.preventDefault(); close(true); }
    });
    return root;
  }

  /* ───────────── 그리기 ───────────── */
  var preloaded = false;
  function preload() {
    if (preloaded) return;
    preloaded = true;
    for (var i = 1; i < SLIDES.length; i++) {
      var im = new Image();
      im.decoding = 'async';
      im.src = SLIDES[i].src + '?v=' + V;
    }
  }
  function render() {
    var c = SLIDES[idx];
    if (!c) return;
    var img = $('.op-img', root);
    img.src = c.src + '?v=' + V;
    img.alt = c.kick + ' — ' + c.t;
    $('.op-kick', root).textContent = c.kick;
    $('.op-cap h2', root).textContent = c.t;
    $('.op-cap p', root).innerHTML = c.p;
    $('.op-step', root).textContent = (idx + 1) + ' / ' + SLIDES.length;
    $('.op-dots', root).innerHTML = SLIDES.map(function (_, i) {
      return '<i class="' + (i === idx ? 'on' : '') + '"></i>';
    }).join('');
    $('.op-prev', root).disabled = idx === 0;
    $('.op-next', root).textContent = idx === SLIDES.length - 1 ? '시작하기' : '다음';
  }
  function go(d) {
    var next = Math.max(0, Math.min(SLIDES.length - 1, idx + d));
    if (next === idx) {
      if (d > 0) close(false);            // 마지막 컷에서 [시작하기]
      return;
    }
    idx = next;
    render();
    sfx();
    track(idx + 1);
  }

  /* ───────────── 열기 / 닫기 ───────────── */
  function open(opts) {
    opts = opts || {};
    build();
    afterClose = typeof opts.after === 'function' ? opts.after : null;
    if (isOpen()) return true;
    /* 여군사 초보 안내가 떠 있으면 잠깐 접어 두고, 닫을 때 되돌린다 */
    tourWasOpen = !!(SK.stratTour && SK.stratTour.isOpen && SK.stratTour.isOpen());
    if (tourWasOpen) { try { SK.stratTour.close(); } catch (e) { /* ignore */ } }
    idx = 0;
    opened = true;
    root.hidden = false;
    render();
    preload();
    sfx();
    track(1);
    /* 안드로이드 뒤로가기 — 오프닝만 닫는다 (js/backguard.js 가 모달 스택을 본다) */
    if (SK.modalStack) {
      stackEntry = { el: root, dismissible: true, close: function () { close(true); } };
      SK.modalStack.push(stackEntry);
    }
    return true;
  }
  function close(skipped) {
    if (!isOpen()) return;
    opened = false;
    root.hidden = true;
    markSeen();
    if (stackEntry && SK.modalStack) {
      var i = SK.modalStack.indexOf(stackEntry);
      if (i >= 0) SK.modalStack.splice(i, 1);
    }
    stackEntry = null;
    if (skipped && SK.toast) SK.toast('오프닝은 [⚙ 설정] · [📖 가이드]에서 다시 볼 수 있어요');
    if (tourWasOpen && SK.stratTour && SK.stratTour.open) {
      tourWasOpen = false;
      try { SK.stratTour.open(true); } catch (e) { /* ignore */ }
    }
    /* v7.32 — 닫은 뒤 이어 할 일을 한 번만 부른다(1막 군주 선택). */
    var nx = afterClose;
    afterClose = null;
    if (typeof nx === 'function') { try { nx(); } catch (e) { /* ignore */ } }
  }

  /* ───────────── v7.32 — 1막을 처음 시작할 때 한 번 ─────────────
     startFirst(cb): 아직 안 봤으면 오프닝을 띄우고 true, cb 는 닫을 때 부른다.
     이미 봤거나 ?noopening=1 이면 아무것도 하지 않고 false — 부르는 쪽이 바로 1막으로 간다. */
  function startFirst(cb) {
    if (isOpen()) return false;
    if (seen() || noAutoByQuery()) return false;
    if (SK && SK.__storyRecoverPending) return false;
    autoDone = true;
    open({ auto: true, after: cb });
    return true;
  }
  /* ───────────── (옛) 처음 한 번 저절로 — v7.32부터 부르지 않는다 ───────────── */
  function noAutoByQuery() {
    try { return /(^|[?&])noopening=1(&|$)/.test(location.search || ''); } catch (e) { return false; }
  }
  /* v6.76 — 이어하기(또는 슬롯 불러오기)로 이미 하던 천하가 있으면 오프닝을 다시 틀지 않는다.
     예전에는 표지에서 [이어하기]를 누르면 데이터 로딩이 끝나 지도로 넘어가기 전(0.9초)에
     오프닝 타이머가 먼저 터져, 이어서 하던 판 위에 오프닝이 덮였다(QA 제보 '이어하기 시 오프닝 재재생'). */
  function hasSaveNow() {
    try { return !!(SK.hasSave && SK.hasSave()); } catch (e) { return false; }
  }
  /* 시작·이어하기·새로 시작 등 표지를 떠나는 순간 예약된 자동 재생을 취소한다 */
  function cancelAuto() {
    if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
    autoDone = true;
  }
  function maybeAuto() {
    if (autoDone || isOpen()) return false;
    if (seen() || noAutoByQuery()) return false;
    if (hasSaveNow()) return false;          // v6.76 — 이어할 판이 있으면 띄우지 않는다
    if (SK && SK.__storyRecoverPending) return false;   // v6.76 — 열전 복구 창이 먼저다
    /* 표지가 먼저 그려진 뒤에 살짝 늦게 — 앱이 뜨자마자 검은 화면이 덮이지 않게 */
    autoTimer = setTimeout(function () {
      autoTimer = null;
      if (autoDone || isOpen()) return;
      /* v6.76 — 타이머가 터지기 전에 이미 표지를 떠났으면(지도·전장·열전 등) 재생하지 않는다 */
      var scrNow = document.querySelector('#screen-title.active');
      if (!scrNow) { autoDone = true; return; }
      if (SK && SK.__storyRecoverPending) { autoDone = true; return; }
      autoDone = true;
      /* 게임이 먼저 띄운 창(세계관·월정산 등)이 있으면 방해하지 않고 넘긴다 */
      if (modalOpen()) return;
      var scr = document.querySelector('#screen-title.active');
      if (!scr) return;
      open({ auto: true });
    }, 900);
    return true;
  }

  SK.opening = {
    open: open,
    close: close,
    startFirst: startFirst,
    isOpen: isOpen,
    cancelAuto: cancelAuto,
    seen: seen,
    slides: SLIDES.length,
    /* 점검용 — 지금 몇 번째 컷인가 */
    step: function () { return idx + 1; },
  };

  /* ───────────── 다시 보기 입구: ⚙ 설정 · 📖 입문 가이드 ───────────── */
  function replayRow() {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'set-row op-replay';
    b.innerHTML =
      '<span class="set-ico" aria-hidden="true">🎬</span>' +
      '<span class="set-main"><b>오프닝 다시 보기</b><em>전쟁 → 중원 통일 → 관리 → 나만의 군사 · 4컷</em></span>' +
      '<span class="set-sw">▶</span>';
    b.addEventListener('click', function () {
      closeModalOf(b);
      open({ replay: true });
    });
    return b;
  }
  function closeModalOf(node) {
    /* 이 줄이 들어 있는 창을 닫고 오프닝을 연다 (창이 아래에 남아 겹치지 않게) */
    var i = (SK.modalStack || []).length - 1;
    for (; i >= 0; i--) {
      var m = SK.modalStack[i];
      if (m && m.el && m.el.contains(node)) { try { m.close(); } catch (e) { /* ignore */ } return; }
    }
  }
  /* ⚙ 설정 창(js/patch_v632.js 의 SK.openSettings)은 SK.modal 로 그려진다 —
     그 창이 열릴 때 한 줄을 덧붙인다. */
  (function hookSettings() {
    function wrap() {
      if (typeof SK.modal !== 'function' || SK.modal._opWrapped) return;
      var prev = SK.modal;
      var wrapped = function (opts) {
        var m = prev.apply(this, arguments);
        try {
          if (opts && opts.kicker === '설정') {
            var body = m && m.el && m.el.querySelector('.set-wrap');
            if (body && !body.querySelector('.op-replay')) {
              var row = replayRow();
              body.appendChild(row);
              var note = body.querySelector('.set-note');
              if (note) body.insertBefore(row, note);
            }
          }
        } catch (e) { /* 설정 창 모양이 바뀌어도 오프닝은 그대로 동작한다 */ }
        return m;
      };
      wrapped._opWrapped = true;
      SK.modal = wrapped;
    }
    if (typeof SK.modal === 'function') wrap();
    else document.addEventListener('DOMContentLoaded', wrap);
  })();

  /* 📖 입문 가이드(js/app.js 의 SK.openIntroGuide) — 창 아래 버튼줄에 [🎬 오프닝 다시 보기] */
  (function hookGuide() {
    var prev = SK.openIntroGuide;
    if (typeof prev !== 'function') return;
    SK.openIntroGuide = function () {
      var m = prev.apply(this, arguments);
      try {
        var bar = m && m.el && m.el.querySelector('.modal-actions');
        if (bar && !bar.querySelector('.op-replay-btn')) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'btn btn-paper op-replay-btn';
          b.textContent = '🎬 오프닝 다시 보기';
          b.addEventListener('click', function () {
            try { m.close(); } catch (e) { /* ignore */ }
            open({ replay: true });
          });
          bar.insertBefore(b, bar.firstChild);
        }
      } catch (e) { /* 안내 창 모양이 바뀌어도 오프닝은 그대로 동작한다 */ }
      return m;
    };
  })();

  /* ───────────── 시작 ─────────────
     v7.32 — 표지 자동 재생을 없앴다. 오프닝은 시나리오 화면의 1막 카드가 startFirst 로 띄운다
     (js/app.js paintScenarioList). 옛 자동 타이머(maybeAuto)는 부르지 않는다. */
})(window);
