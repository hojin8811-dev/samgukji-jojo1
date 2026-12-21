/* =====================================================================
 * 《삼국지-꼬마영웅 난타전》 v6.55 — 📺 전면 광고 훅 (js/ads_v655.js)
 *
 *  수익화 정책(§1-1, 사용자 확정 2026-11-28)의 **유일한 광고**를 실제로 다는 자리다.
 *    · 전투를 **3판 마칠 때마다 1회**, **5초 뒤 스킵할 수 있는 전면(인터스티셜)** 광고.
 *    · 하단 배너·내정 턴 광고·판마다 강제 광고는 넣지 않는다.
 *    · 『광고 제거 패스(pass_ad_remove, 3,900원)』 보유 계정(과 관리자 모드)에는 영구히 뜨지 않는다.
 *
 *  실제 AdMob SDK 는 아직 붙이지 않았다. 그래서 이 파일은 **어댑터**만 갖는다.
 *   ① 안드로이드 WebView 앱 : window.AndroidAds.showInterstitial({ onDismissed })  ← 네이티브가 AdMob 을 띄운다
 *   ② TWA/브라우저         : 브리지가 없으므로 **웹 테스트 모달**(5초 뒤 건너뛰기)만 띄운다.
 *                            웹 테스트 모달은 관리자 모드(?admin=1·표지 5연타)나 ?ads=1 에서만 뜬다 —
 *                            일반 유저에게 가짜 광고 화면을 5초씩 보여 주지 않기 위해서다.
 *   ③ 브리지도 없고 테스트 모드도 아니면: 판 수만 세고 로그만 남긴다(나중에 SDK 를 붙이면 바로 돈다).
 *
 *  판 세는 자리: js/battle.js 의 battleModal 이 결과 창(본문에 result-modal)을 띄울 때 한 번.
 *  열전(story)·연무장(arena)·관리자 AI 관전(aiWatch)·튜토리얼은 세지 않는다.
 * ===================================================================== */
(function (g) {
  'use strict';
  var SK = g.SK || (g.SK = {});
  var COUNT_KEY = 'samgukji-jojo-adcount-v1';   // { n: 마친 판 수, at: 마지막 시각 }
  var TEST_KEY = 'adsTestMode';                 // '1' 이면 이 기기에서 웹 테스트 광고를 띄운다

  var EVERY = 3;          // 몇 판마다 1회
  var KEEP_SECONDS = 5;   // 스킵까지 기다리는 초

  /* ── 판 카운터 ─────────────────────────────────────────── */
  function readCount() {
    try {
      var o = JSON.parse(localStorage.getItem(COUNT_KEY) || '{}');
      return { n: Math.max(0, Number(o.n) || 0), at: Number(o.at) || 0 };
    } catch (e) { return { n: 0, at: 0 }; }
  }
  function writeCount(n) {
    try { localStorage.setItem(COUNT_KEY, JSON.stringify({ n: Math.max(0, n | 0), at: Date.now() })); } catch (e) { /* 저장 불가 */ }
  }

  /* ── 광고 브리지 (안드로이드 WebView) ─────────────────── */
  function bridge() {
    var b = g.AndroidAds || g.SKAndroidAds || g.SK_ANDROID_ADS;
    return b && typeof b.showInterstitial === 'function' ? b : null;
  }

  /* ── 광고 제거 판정 ───────────────────────────────────── */
  function passOff() {
    if (SK.adminMode === true) return true;                                   // 관리자 모드 — 광고 없음
    try {
      if (SK.DLC && typeof SK.DLC.hasAdFree === 'function') return !!SK.DLC.hasAdFree();
      if (SK.DLC && typeof SK.DLC.hasPass === 'function') return !!SK.DLC.hasPass('pass_ad_remove');
    } catch (e) { /* 상점이 아직 안 떴으면 광고를 띄우는 쪽으로 */ }
    return false;
  }

  /* ── 웹 테스트 모달을 띄울 수 있는가 ───────────────────── */
  function webTestMode() {
    if (SK.Ads && SK.Ads.forceWeb === true) return true;
    if (SK.adminMode === true) return true;
    try {
      var q = new URLSearchParams(g.location.search);
      var v = q.get('ads');
      if (v === '1' || v === 'true') return true;
    } catch (e) { /* ignore */ }
    try { return localStorage.getItem(TEST_KEY) === '1'; } catch (e) { return false; }
  }

  var logLines = [];
  function log(msg) {
    var line = '[Ads] ' + msg;
    logLines.push(line);
    if (logLines.length > 40) logLines.shift();
    try { console.info(line); } catch (e) { /* ignore */ }
  }

  /* ── 웹 테스트 광고 (5초 뒤 건너뛰기) ─────────────────── */
  var overlay = null;
  var tickTimer = null;
  function closeWebAd() {
    if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
    if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
    overlay = null;
    log('테스트 광고 닫힘');
  }
  function webModal() {
    if (overlay) return overlay;
    overlay = document.createElement('div');
    overlay.id = 'sk-ad-overlay';
    overlay.className = 'sk-ad';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', '전면 광고');
    overlay.innerHTML =
      '<div class="sk-ad-box">' +
        '<div class="sk-ad-tag">광고</div>' +
        '<div class="sk-ad-art" aria-hidden="true"><span>三</span><span>國</span><span>志</span></div>' +
        '<p class="sk-ad-title">전면 광고 자리</p>' +
        '<p class="sk-ad-txt">전투 3판마다 한 번 나오는 5초 전면 광고입니다.<br>실제 앱에서는 Google AdMob 광고가 나옵니다.</p>' +
        '<button type="button" class="sk-ad-skip" disabled>5초 뒤 건너뛰기</button>' +
        '<p class="sk-ad-note">광고를 사지 않아도 5초 뒤에는 언제나 건너뛸 수 있습니다.<br>『광고 제거 패스』(3,900원)를 사면 이 화면이 다시 뜨지 않습니다.</p>' +
      '</div>';
    document.body.appendChild(overlay);
    var btn = overlay.querySelector('.sk-ad-skip');
    var left = KEEP_SECONDS;
    var paint = function () {
      if (!btn) return;
      if (left > 0) { btn.disabled = true; btn.textContent = left + '초 뒤 건너뛰기'; }
      else { btn.disabled = false; btn.textContent = '광고 건너뛰기 ›'; }
    };
    paint();
    if (btn) btn.onclick = function () { if (!btn.disabled) closeWebAd(); };
    tickTimer = setInterval(function () {
      left -= 1;
      paint();
      if (left <= 0 && tickTimer) { clearInterval(tickTimer); tickTimer = null; }
    }, 1000);
    log('웹 테스트 전면 광고 표시 — ' + KEEP_SECONDS + '초 뒤 스킵');
    return overlay;
  }

  /* ── 광고 한 번 띄우기 ───────────────────────────────────
     v6.67 — TWA/WebView 실기 방어:
       · 이미 띄운 광고가 있으면 겹쳐 요청하지 않는다(showing 플래그).
       · 네이티브가 onDismissed 를 안 불러도 20초 뒤 스스로 풀린다(앱이 멈춘 것처럼 보이지 않게).
       · 브리지가 Promise 를 돌려주면 then/catch 로 실패를 기록한다.
       · TWA(Chrome Custom Tab)에는 JS 브리지가 없다 — 그때는 'deferred' 로 남기고 로그에 이유를 적는다. */
  var showing = false, showGuard = null;
  function releaseShow(tag) {
    if (showGuard) { clearTimeout(showGuard); showGuard = null; }
    if (showing) log('전면 광고 닫힘 — ' + tag);
    showing = false;
  }
  function show(opts) {
    if (showing) { log('전면 광고 요청 무시 — 이미 표시 중'); return 'busy'; }
    var b = bridge();
    if (b && !(opts && opts.forceWeb)) {
      try {
        showing = true;
        showGuard = setTimeout(function () { releaseShow('콜백 없음 · 20초 타임아웃'); }, 20000);
        var ret = b.showInterstitial({ onDismissed: function () { releaseShow('네이티브 콜백'); } });
        if (ret && typeof ret.then === 'function') {
          ret.then(function () { log('네이티브 전면 광고 요청 완료'); },
            function (e) { log('브리지 비동기 실패 — ' + ((e && e.message) || e)); releaseShow('비동기 실패'); });
        }
        log('네이티브 전면 광고 요청');
        return 'bridge';
      } catch (e) {
        log('브리지 실패 — ' + ((e && e.message) || e));
        releaseShow('동기 예외');
      }
    }
    if (webTestMode() || (opts && opts.forceWeb)) { webModal(); return 'web'; }
    log('전면 광고 예정 — 브리지·테스트 모드 없음(' + envName() + ')');
    return 'deferred';
  }
  /* v6.67 — 지금 화면이 어떤 껍데기인지 (출시 기술 점검용 로그) */
  function envName() {
    try {
      if (g.AndroidAds) return 'AndroidAds 있음';
      var r = String(g.document && g.document.referrer || '');
      if (r.indexOf('android-app://') === 0) return 'TWA — JS 브리지 없음(네이티브 래퍼 필요)';
      if (g.matchMedia && g.matchMedia('(display-mode: standalone)').matches) return 'standalone PWA — 브리지 없음';
      return '일반 웹';
    } catch (e) { return '알 수 없음'; }
  }

  /* ── 전투 결과 처리에서 부르는 자리 ─────────────────────
     info = { win:boolean, kind:'campaign'|'defense'|'intercept'|'story'|'arena'|'aiwatch'|'tutorial' } */
  function onBattleEnd(info) {
    var kind = (info && info.kind) || 'campaign';
    if (kind === 'story' || kind === 'arena' || kind === 'aiwatch' || kind === 'tutorial') {
      log('판 세지 않음 — ' + kind);
      return 'skip';
    }
    if (passOff()) {
      /* 패스를 산 계정은 카운터도 쓰지 않는다(나중에 패스를 끊어도 바로 이어지도록 0 으로 둔다) */
      if (readCount().n) writeCount(0);
      log('광고 제거 — 판 ' + (readCount().n) + ' (패스/관리자)');
      return 'pass';
    }
    var c = readCount();
    c.n += 1;
    writeCount(c.n);
    if (c.n % EVERY !== 0) { log('판 ' + c.n + ' — 다음 광고까지 ' + (EVERY - (c.n % EVERY)) + '판'); return 'count'; }
    log('판 ' + c.n + ' — 전면 광고 차례');
    /* v7.41 — 브리지도 테스트 모드도 없으면 광고는 뜨지 않는다. 그때는 'shown' 이 아니라 'deferred' 를 돌려줘서
       결과 창에 '이 5초, 다시 안 보기 — 광고 제거 패스' 줄이 붙지 않게 한다(광고가 없는데 제거를 파는 문구 방지). */
    var canShow = !!bridge() || webTestMode();
    setTimeout(function () { show(); }, 600);
    return canShow ? 'shown' : 'deferred';
  }

  /* =====================================================================
   * v6.64 — 🎲 보상형 광고 (세력 위치 리롤 3회차부터)
   *   유저가 직접 눌러 보는 선택형 광고다. 5초를 끝까지 봐야 보상(다시 섞기)이 열린다.
   *   ① 네이티브 브리지 : window.AndroidAds.showRewarded({ onRewarded, onFailed })
   *   ② 웹/테스트        : 5초 카운트다운 시뮬레이션 모달 → [🎲 보고 섞기] 로 보상
   *   ※ 『광고 제거 패스(pass_ad_remove)』·관리자 모드는 이 광고를 아예 부르지 않는다
   *      (js/app.js 의 리롤 처리에서 패스 보유자는 광고 없이 무제한 — 정책 ① 그대로).
   * ===================================================================== */
  function rewardedBridge() {
    var b = g.AndroidAds || g.SKAndroidAds || g.SK_ANDROID_ADS;
    return b && typeof b.showRewarded === 'function' ? b : null;
  }

  var rOverlay = null;
  var rTimer = null;
  function closeRewarded() {
    if (rTimer) { clearInterval(rTimer); rTimer = null; }
    if (rOverlay && rOverlay.parentNode) rOverlay.parentNode.removeChild(rOverlay);
    rOverlay = null;
  }

  function webRewarded(opts) {
    opts = opts || {};
    var onRewarded = typeof opts.onRewarded === 'function' ? opts.onRewarded : function () {};
    var onClosed = typeof opts.onClosed === 'function' ? opts.onClosed : function () {};
    if (rOverlay) return rOverlay;
    rOverlay = document.createElement('div');
    rOverlay.id = 'sk-ad-reward';
    rOverlay.className = 'sk-ad sk-ad-reward';
    rOverlay.setAttribute('role', 'dialog');
    rOverlay.setAttribute('aria-modal', 'true');
    rOverlay.setAttribute('aria-label', '보상형 광고');
    rOverlay.innerHTML =
      '<div class="sk-ad-box">' +
        '<div class="sk-ad-tag">광고 · 보상</div>' +
        '<div class="sk-ad-art" aria-hidden="true"><span>三</span><span>國</span><span>志</span></div>' +
        '<p class="sk-ad-title">위치 한 번 더 섞기</p>' +
        '<p class="sk-ad-txt">' + (opts.note || '짧은 광고를 끝까지 보면 세력 위치를 한 번 더 섞을 수 있어요.') + '</p>' +
        '<button type="button" class="sk-ad-skip" disabled>광고 시청 중… ' + KEEP_SECONDS + '초</button>' +
        '<p class="sk-ad-note">웹 테스트 화면입니다. 실제 앱에서는 Google AdMob 보상형 광고가 나옵니다.<br>『광고 제거 패스』를 사면 이 광고 없이 계속 섞을 수 있습니다.</p>' +
        '<button type="button" class="sk-ad-cancel">그만두기 (보상 없음)</button>' +
      '</div>';
    document.body.appendChild(rOverlay);
    var btn = rOverlay.querySelector('.sk-ad-skip');
    var cancel = rOverlay.querySelector('.sk-ad-cancel');
    var left = KEEP_SECONDS;
    var done = false;
    var paint = function () {
      if (!btn) return;
      if (left > 0) { btn.disabled = true; btn.textContent = '광고 시청 중… ' + left + '초'; }
      else { btn.disabled = false; btn.textContent = '🎲 보고 다시 섞기'; }
    };
    paint();
    if (btn) btn.onclick = function () {
      if (btn.disabled || done) return;
      done = true;
      closeRewarded();
      log('보상형 광고 시청 완료 — 보상 지급');
      onRewarded();
    };
    if (cancel) cancel.onclick = function () {
      if (done) return;
      done = true;
      closeRewarded();
      log('보상형 광고 닫힘 — 보상 없음');
      onClosed();
    };
    rTimer = setInterval(function () {
      left -= 1;
      paint();
      if (left <= 0 && rTimer) { clearInterval(rTimer); rTimer = null; }
    }, 1000);
    log('웹 테스트 보상형 광고 표시 — ' + KEEP_SECONDS + '초 시청 후 보상');
    return rOverlay;
  }

  /* opts = { onRewarded, onClosed, note } */
  function showRewarded(opts) {
    opts = opts || {};
    var b = rewardedBridge();
    if (b && !opts.forceWeb) {
      try {
        b.showRewarded({
          onRewarded: function () { log('네이티브 보상형 광고 보상'); if (opts.onRewarded) opts.onRewarded(); },
          onFailed: function () { log('네이티브 보상형 광고 실패'); if (opts.onClosed) opts.onClosed(); },
          onDismissed: function () { if (opts.onClosed) opts.onClosed(); },
        });
        log('네이티브 보상형 광고 요청');
        return 'bridge';
      } catch (e) {
        log('보상형 브리지 실패 — ' + ((e && e.message) || e));
      }
    }
    /* v7.41 — 실제 보상형 광고(브리지)도 테스트 모드도 없으면 가짜 5초 광고 창을 띄우지 않는다.
       광고망이 붙기 전에는 보상을 바로 준다(다시 섞기 무료). */
    if (!(webTestMode() || opts.forceWeb)) {
      log('보상형 광고 없음 — 브리지·테스트 모드 없음(' + envName() + '), 보상 바로 지급');
      if (opts.onRewarded) opts.onRewarded();
      return 'free';
    }
    webRewarded(opts);
    return 'web';
  }

  /* ── 검수용 ───────────────────────────────────────────── */
  SK.Ads = {
    ON: true,
    EVERY: EVERY,
    KEEP_SECONDS: KEEP_SECONDS,
    forceWeb: false,
    onBattleEnd: onBattleEnd,
    show: show,
    showRewarded: showRewarded,
    close: closeWebAd,
    closeRewarded: closeRewarded,
    rewardedBridge: function () { return !!rewardedBridge(); },
    passOff: passOff,
    bridge: function () { return !!bridge(); },
    env: function () { return envName(); },
    showing: function () { return showing; },
    count: function () { return readCount().n; },
    nextIn: function () { var n = readCount().n; return EVERY - (n % EVERY); },
    reset: function () { writeCount(0); log('판 카운터 초기화'); return true; },
    /* 브리지 모양 흉내내기 — 네이티브 없이 결제·광고 흐름을 확인할 때 */
    setTestMode: function (on) {
      try { if (on) localStorage.setItem(TEST_KEY, '1'); else localStorage.removeItem(TEST_KEY); } catch (e) { /* ignore */ }
      return webTestMode();
    },
    log: function () { return logLines.slice(); },
    debug: {
      env: function () { return envName(); },
      bridgeTry: function () { return show({ forceWeb: false }); },
      show: function () { SK.Ads.forceWeb = true; return show({ forceWeb: true }); },
      battle: function () { return onBattleEnd({ win: true }); },
      rewarded: function () { return showRewarded({ forceWeb: true, onRewarded: function () {} }); },
      reset: function () { return SK.Ads.reset(); },
      state: function () { return { count: readCount().n, every: EVERY, pass: passOff(), bridge: !!bridge(), web: webTestMode() }; },
    },
  };
})(typeof window !== 'undefined' ? window : this);
