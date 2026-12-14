/* ═══════════════════════════════════════════════════════════════════════
   js/coupon.js — 🎟️ 손오공 쿠폰 이벤트 (v6.31, 서버 없이 동작)
   · 목적: 검은망고 무료 혜택·공지용 **공통 이벤트 코드**와, 댓글 이벤트
     답글/DM 으로 나눠 주는 **일회용 개별 코드**로 특전 영웅 손오공(dlc_01)만
     해금한다. 나머지 29명 특전 영웅·유료 팩은 그대로 잠겨 있다(DLC_PUBLIC=false).
   · 저장: 해금은 js/dlc.js 와 같은 localStorage 'unlockedDlc' 배열에
     상품 ID 'dlc_hero_01' 로 쌓인다. 그래서 이어하기·새 게임 어느 쪽으로
     들어와도 본성 로스터에 손오공이 합류한다(js/dlc.js ensureRoster).
     사용한 쿠폰 코드는 'couponUsedCodes' 에 남겨 같은 기기에서 재사용을 막는다.
   · 코드 규칙(대소문자 무시 · 하이픈/공백 무시):
       ① 공통 코드       MANGO2026
       ② 일회용 코드     WUKONG-XXXX-CC
          XXXX = 발급 번호 N(1~999)을 32진 4글자로 섞은 값 (A=40503·B=62743 LCG)
          CC   = XXXX + 비밀 소금(SALT)의 FNV-1a 해시 2글자 → 체크섬
     임의 문자열은 ①체크섬 ②발급 번호 범위(1~999) 두 관문을 함께 넘어야 하므로
     찍어서 맞히기 어렵다(대략 100만 번에 1번). 발급은 같은 함수로 결정되므로
     관리자 모드(?admin=1)에서 코드 1~20을 바로 확인·복사할 수 있다.
   · 혼동 글자(I·O·0·1)는 알파벳에서 뺐다: ABCDEFGHJKLMNPQRSTUVWXYZ23456789
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var SK = (window.SK = window.SK || {});

  var USED_KEY = 'couponUsedCodes';      // ["MANGO2026", "WUKONG-AB2D-K7", ...]
  var COMMON_CODE = 'MANGO2026';         // 검은망고 무료 혜택·공지용 공통 코드
  var HERO_ID = 'dlc_01';                // 손오공
  var HERO_PID = 'dlc_hero_01';          // 손오공 상품 ID
  var MAX_ISSUE = 999;                   // 일회용 코드 발급 번호 범위 1~999
  var ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // 32글자 (I·O·0·1 제외)
  var SALT = 'nantajeon-coupon-v631';    // 체크섬 소금 — 바꾸면 이전 코드가 전부 무효
  var A = 40503, B = 62743, MOD = 1048576;   // MOD = 32^4

  /* ─────────────────────── 코드 만들기 / 풀기 ─────────────────────── */
  function enc4(v) {
    var s = '';
    for (var i = 0; i < 4; i++) { s = ALPHA[v % 32] + s; v = Math.floor(v / 32); }
    return s;
  }
  function sum2(data4) {
    var h = 2166136261 >>> 0;
    var str = SALT + '|' + data4;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return ALPHA[(h >>> 7) & 31] + ALPHA[(h >>> 17) & 31];
  }
  /* 발급 번호 N → 코드. 같은 N은 늘 같은 코드(관리자 발급·검수 공용) */
  function codeFor(n) {
    n = Math.floor(Number(n) || 0);
    if (n < 1 || n > MAX_ISSUE) return null;
    var d = enc4((n * A + B) % MOD);
    return 'WUKONG-' + d + '-' + sum2(d);
  }
  var mapCache = null;
  function issuedMap() {
    if (mapCache) return mapCache;
    mapCache = {};
    for (var n = 1; n <= MAX_ISSUE; n++) mapCache[enc4((n * A + B) % MOD)] = n;
    return mapCache;
  }
  function codes(from, to) {
    var out = [];
    from = Math.max(1, Math.floor(Number(from) || 1));
    to = Math.min(MAX_ISSUE, Math.floor(Number(to) || from));
    for (var n = from; n <= to; n++) out.push(codeFor(n));
    return out;
  }

  /* 입력 → 정규화: 대문자, 공백·하이픈·밑줄 제거 */
  function norm(raw) {
    return String(raw == null ? '' : raw).toUpperCase().replace(/[\s\-_]/g, '');
  }
  /* 코드 해석 — {ok:true, kind:'common'|'single', code, n} 또는 {ok:false, reason} */
  function parse(raw) {
    var s = norm(raw);
    if (!s) return { ok: false, reason: 'empty' };
    if (s === COMMON_CODE) return { ok: true, kind: 'common', code: COMMON_CODE };
    var m = /^WUKONG([A-Z0-9]{4})([A-Z0-9]{2})$/.exec(s);
    if (!m) return { ok: false, reason: 'format' };
    var data4 = m[1], chk = m[2];
    if (sum2(data4) !== chk) return { ok: false, reason: 'checksum' };
    var n = issuedMap()[data4];
    if (!n) return { ok: false, reason: 'unknown' };
    return { ok: true, kind: 'single', n: n, code: 'WUKONG-' + data4 + '-' + chk };
  }

  /* ─────────────────────── 사용 기록 (localStorage) ─────────────────────── */
  function readUsed() {
    try {
      var raw = localStorage.getItem(USED_KEY);
      var list = raw ? JSON.parse(raw) : [];
      if (Array.isArray(list)) return list.map(String);
    } catch (e) { /* 깨진 값은 빈 목록 */ }
    return [];
  }
  function writeUsed(list) {
    var clean = [];
    (list || []).forEach(function (c) { if (c && clean.indexOf(String(c)) < 0) clean.push(String(c)); });
    try { localStorage.setItem(USED_KEY, JSON.stringify(clean)); } catch (e) { /* ignore */ }
    return clean;
  }

  /* ─────────────────────── 해금 ─────────────────────── */
  function dlc() { return SK.DLC && SK.DLC.heroOf ? SK.DLC : null; }
  function hero() { var D = dlc(); return D ? D.heroOf(HERO_ID) : null; }
  function haveHero() {
    var D = dlc();
    if (!D) return false;
    if (D.isUnlocked && D.isUnlocked(HERO_PID)) return true;
    return !!(D.findHero && D.findHero(HERO_ID));
  }

  /* v7.09 — 손오공을 **유료로 산** 계정이 무료 코드를 넣으면 중복 대신 대체 보상 */
  var COMP_KEY = 'dlcDupComp_wukong';
  function paidHero() { var D = dlc(); return !!(D && D.isPaid && D.isPaid(HERO_PID)); }
  function compGiven() { try { return localStorage.getItem(COMP_KEY) === '1'; } catch (e) { return false; } }
  function markComp() { try { localStorage.setItem(COMP_KEY, '1'); } catch (e) { /* ignore */ } }

  /* 결과: {ok:true, code, kind, joined, city} / {ok:false, reason} */
  function redeem(raw) {
    var p = parse(raw);
    if (!p.ok) return p;
    var D = dlc();
    if (!D || !hero()) return { ok: false, reason: 'notready' };
    var used = readUsed();
    if (used.indexOf(p.code) >= 0) return { ok: false, reason: 'used', code: p.code };
    if (haveHero()) {
      /* 유료 구매자 — 군자금 +10,000 · S급 보물 1개로 대체 (계정당 1회) */
      if (paidHero()) {
        if (compGiven()) return { ok: false, reason: 'comp', code: p.code };
        var comp = SK.grantDlcDupComp ? SK.grantDlcDupComp() : null;
        writeUsed(used.concat([p.code]));
        markComp();
        return { ok: true, kind: 'comp', code: p.code, comp: comp, hero: hero() };
      }
      return { ok: false, reason: 'owned', code: p.code };
    }
    /* 여기서부터 지급 — 해금 기록 + (세이브가 열려 있으면) 본성 합류 */
    writeUsed(used.concat([p.code]));
    try { D.unlock(HERO_PID, { silent: true }); } catch (e) { /* unlock 내부 저장 실패는 무시 */ }
    if (D.ensureRegistered) { try { D.ensureRegistered(); } catch (e) { /* ignore */ } }
    var h = D.findHero ? D.findHero(HERO_ID) : null;
    var cityName = '';
    if (h && h.city && SK.state && SK.state.cities && SK.state.cities[h.city] && SK.CITY) {
      cityName = (SK.CITY[h.city] || {}).name || '';
    }
    return { ok: true, code: p.code, kind: p.kind, n: p.n, joined: !!h, city: cityName, hero: hero() };
  }

  /* ─────────────────────── 화면 ─────────────────────── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function adminOn() { return !!(SK.adminMode === true); }

  function bodyHTML() {
    var admin = '';
    if (adminOn()) {
      admin = '<div class="cp-admin">' +
        '<b>관리자 — 일회용 코드 1~20</b>' +
        '<p>댓글 이벤트 답글·DM 에 한 사람당 하나씩 보내세요. (기기당 1회 · 이미 보유하면 중복 지급 없음)</p>' +
        '<pre class="cp-admin-list" id="cp-admin-list">' + codes(1, 20).join('\n') + '</pre>' +
        '<button type="button" class="cp-copy" id="cp-admin-copy">20개 전체 복사</button>' +
        '</div>';
    }
    return '<div class="cp-wrap">' +
      '<div class="cp-head"><span class="cp-ic">🎟️</span><div>' +
        '<b>손오공 쿠폰</b>' +
        '<p>이벤트 코드를 넣으면 특전 영웅 <b>손오공(제천대성)</b>이 본성으로 합류합니다. 한 번 넣으면 계속 보유합니다.</p>' +
      '</div></div>' +
      '<label class="cp-label" for="cp-input">쿠폰 코드</label>' +
      '<div class="cp-field">' +
        '<input id="cp-input" class="cp-input" type="text" inputmode="text" autocomplete="off" ' +
          'autocapitalize="characters" spellcheck="false" maxlength="24" placeholder="예) WUKONG-AB2D-K7" aria-label="쿠폰 코드">' +
        '<button type="button" class="cp-go" id="cp-go">확인</button>' +
      '</div>' +
      '<div class="cp-msg" id="cp-msg" role="status" hidden></div>' +
      '<ul class="cp-tips">' +
        '<li>이벤트 코드는 <b>기기당 1회</b> 쓸 수 있습니다.</li>' +
        '<li>댓글 이벤트 코드는 <b>WUKONG-XXXX-XX</b> 형식이고, 대소문자·하이픈은 넣지 않아도 됩니다.</li>' +
        '<li>이미 손오공을 보유하고 있으면 다시 넣어도 중복 지급되지 않습니다.</li>' +
        '<li>손오공을 <b>유료로 산 계정</b>은 같은 영웅 대신 군자금 +10,000 · S급 보물 1개를 받습니다(1회).</li>' +
      '</ul>' +
      /* v6.33 — 응원 댓글을 남기면 코드가 바로 열리는 댓글판으로 넘어간다 */
      '<button type="button" class="cp-alt" id="cp-alt">💬 응원 댓글판 — 댓글 쓰고 손오공 코드 받기</button>' + admin +
    '</div>';
  }

  function successHTML(r) {
    if (r.kind === 'comp') {
      var c = r.comp || {};
      return '<div class="cp-win">' +
        '<p class="cp-win-kick">🎁 대체 보상 지급</p>' +
        '<div class="cp-win-main"><div class="cp-win-tx"><b>손오공은 이미 유료로 보유 중</b>' +
          '<em>무료 코드 중복 지급 대신 다른 보물을 드립니다</em>' +
          '<p>유료 구매자에게는 같은 영웅을 두 번 주지 않고, 그 대신 <b>군자금 +10,000</b>과 <b>S급 보물 1개</b>를 드립니다.</p></div></div>' +
        '<ul class="cp-win-list">' +
          '<li><b>군자금</b> +' + Number(c.gold || 0).toLocaleString('ko-KR') + (c.city ? ' (' + esc(c.city) + ')' : '') + '</li>' +
          '<li><b>S급 보물</b> ' + (c.treasure ? '「' + esc(c.treasure.name) + '」 — ' + esc(c.treasure.effect || '') : '—') + '</li>' +
          '<li><b>사용한 코드</b> <code>' + esc(r.code) + '</code></li>' +
        '</ul>' +
        (SK.state ? '<button type="button" class="cp-roster" data-act="roster">장수 명부 열기</button>' : '') +
      '</div>';
    }
    var h = r.hero || {};
    var src = h.portrait ? (SK.ptSrc ? SK.ptSrc(h.portrait) : h.portrait) : '';
    var where = r.joined
      ? '<b>' + esc(r.city || '본성') + '</b>에 합류했습니다. 장수 명부에서 바로 출진에 넣을 수 있습니다.'
      : '다음에 <b>이어하기</b>나 <b>새로 시작</b>으로 게임에 들어가면 본성에 합류합니다.';
    return '<div class="cp-win">' +
      '<p class="cp-win-kick">🎉 쿠폰 사용 완료</p>' +
      '<div class="cp-win-main">' +
        (src ? '<div class="cp-win-port"><img src="' + esc(src) + '" alt="' + esc(h.name || '손오공') + '"></div>' : '') +
        '<div class="cp-win-tx"><b>' + esc(h.name || '손오공') + '</b>' +
          '<em>' + esc(h.title || '제천대성') + ' · ' + esc(h.tier || 'S') + '급</em>' +
          '<p>' + where + '</p></div>' +
      '</div>' +
      '<ul class="cp-win-list">' +
        '<li><b>고유 직업</b> 제천대성 — 여의봉 광역 타격</li>' +
        '<li><b>필살기</b> 「제천대성」 — 반경 2칸 강타 · 기절 30%</li>' +
        '<li><b>사용한 코드</b> <code>' + esc(r.code) + '</code></li>' +
      '</ul>' +
      (SK.state ? '<button type="button" class="cp-roster" data-act="roster">장수 명부 열기</button>' : '') +
    '</div>';
  }

  var MSG = {
    empty: '쿠폰 코드를 입력해 주세요.',
    format: '쿠폰 코드가 올바르지 않습니다. 받은 코드를 다시 확인해 주세요.',
    checksum: '쿠폰 코드가 올바르지 않습니다. 받은 코드를 다시 확인해 주세요.',
    unknown: '쿠폰 코드가 올바르지 않습니다. 받은 코드를 다시 확인해 주세요.',
    used: '이미 사용한 쿠폰입니다. 다른 코드를 넣어 주세요.',
    owned: '이미 손오공을 보유하고 있습니다 — 중복 지급되지 않습니다.',
    comp: '이미 대체 보상을 받았습니다. 같은 계정에서 두 번 받을 수 없습니다.',
    notready: '특전 영웅 데이터를 아직 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.',
  };

  function showMsg(m, text, kind) {
    var el = m.el.querySelector('#cp-msg');
    if (!el) return;
    el.hidden = !text;
    el.className = 'cp-msg' + (kind ? ' ' + kind : '');
    el.textContent = text || '';
  }

  function submit(m, raw) {
    var r = redeem(raw);
    if (r.ok) {
      if (SK.sfx) { try { SK.sfx.play('ui'); } catch (e) { /* ignore */ } }
      var wrap = m.el.querySelector('.cp-wrap');
      if (wrap) {
        wrap.classList.add('cp-done');
        wrap.innerHTML = successHTML(r);
        var rb = wrap.querySelector('[data-act="roster"]');
        if (rb) rb.onclick = function () { m.close(); setTimeout(function () { try { SK.openRoster(); } catch (e) { /* ignore */ } }, 260); };
      }
      if (SK.toast) SK.toast('🎟️ 손오공 쿠폰 사용 완료');
      return r;
    }
    if (SK.sfx) { try { SK.sfx.play('ui'); } catch (e) { /* ignore */ } }
    var msg = MSG[r.reason] || MSG.format;
    showMsg(m, (r.reason === 'owned' || r.reason === 'used' ? '⚠️ ' : '❌ ') + msg, 'bad');
    return r;
  }

  function open() {
    if (!SK.modal) return null;
    /* 이미 열려 있으면 겹쳐 열지 않는다 */
    var dup = document.querySelector('#modal-root .modal-layer .cp-wrap');
    if (dup) { var l0 = dup.closest('.modal-layer'); if (l0) { l0.scrollTop = 0; return null; } }
    var m = SK.modal({
      kicker: '쿠폰 이벤트',
      title: '쿠폰 입력',
      body: bodyHTML(),
      scrollHint: true,
      actions: [{ label: '닫기', primary: true }],
      dismissible: true,
    });
    var input = m.el.querySelector('#cp-input');
    var go = m.el.querySelector('#cp-go');
    var fire = function () { if (input) submit(m, input.value); };
    if (go) go.onclick = fire;
    if (input) {
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.keyCode === 13) { e.preventDefault(); fire(); }
      });
      setTimeout(function () { try { input.focus(); } catch (e) { /* ignore */ } }, 240);
    }
    var alt = m.el.querySelector('#cp-alt');
    if (alt) alt.onclick = function () {
      m.close();
      setTimeout(function () {
        if (SK.Cheer) SK.Cheer.open(); else if (SK.toast) SK.toast('응원 댓글판을 아직 불러오지 못했습니다.');
      }, 260);
    };
    var copy = m.el.querySelector('#cp-admin-copy');
    if (copy) copy.onclick = function () {
      var txt = codes(1, 20).join('\n');
      var ok = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt); ok = true; }
      } catch (e) { ok = false; }
      if (!ok) {
        try {
          var ta = document.createElement('textarea');
          ta.value = txt; document.body.appendChild(ta); ta.select();
          ok = document.execCommand('copy'); document.body.removeChild(ta);
        } catch (e) { ok = false; }
      }
      if (SK.toast) SK.toast(ok ? '코드 20개를 복사했습니다.' : '복사가 막혔습니다 — 목록을 길게 눌러 직접 복사해 주세요.');
    };
    return m;
  }

  /* 표지 [🎟️ 쿠폰 입력] */
  function bindTitle() {
    var b = document.getElementById('btn-coupon');
    if (!b || b._cpBound) return;
    b._cpBound = true;
    b.onclick = function () { open(); };
  }
  function boot() {
    bindTitle();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindTitle);
  }
  boot();

  SK.Coupon = {
    COMMON: COMMON_CODE,
    MAX_ISSUE: MAX_ISSUE,
    open: open,
    parse: parse,
    redeem: redeem,
    codeFor: codeFor,
    codes: codes,
    used: readUsed,
    heroId: HERO_ID,
    productId: HERO_PID,
    /* 검수용 — 사용 기록 지우기 */
    reset: function () { writeUsed([]); return true; },
  };
})();
