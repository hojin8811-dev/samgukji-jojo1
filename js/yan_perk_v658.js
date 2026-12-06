/* =====================================================================
 * 《삼국지-꼬마영웅 난타전》 v6.58 — 🐯 엄백호전 클리어 특전 (js/yan_perk_v658.js)
 *
 *  사용자 지시 (2026-12-06)
 *    "엄백호전을 깨면 본판 에스급 엄백호, 그리고 엄여, 우번까지 에스급시작"
 *
 *  ── 무엇을 하나 ────────────────────────────────────────────────────
 *   열전 《엄백호전》을 깨면, **본판(천하 지도 샌드박스)** 에서
 *   🐯 엄백호 · 🐅 엄여 · 📜 우번 세 사람이 **S급으로 시작**한다.
 *   · 장수 명부(SK.GENERALS)의 세 사람 tier 를 'S' 로 올리고 SK.TIER_LOCK 에도 넣는다
 *     → SK.rebalanceTiers() 가 다시 돌아도(새 판·관리자 모드) S 로 남는다.
 *   · 이미 그들을 보유한 세이브는 s.heroes 의 tier 도 S 로 맞춘다(레벨·장비·경험은 그대로).
 *   · 새 판에서 엄백호군으로 시작하면 처음부터 S급 엄백호·엄여로 출발한다.
 *
 *  ── '엄백호전을 깼다'의 기준 ───────────────────────────────────────
 *   · 제1부(1~10화) 완주 — js/app.js 의 열전 특전 깃발
 *     localStorage['samgukji-jojo-story-gift-v1'].ten  (= 10화 클리어 때 js/story_yan.js 가 찍는다)
 *   · 또는 열전 기록(localStorage['samgukji-jojo-story-v1'])의 yan_10 · yan_20 클리어
 *     (제2부 11~20화를 먼저 깬 관리자 선행 기록도 인정)
 *   '새 캠페인'으로 열전 기록을 지워도 특전 깃발은 남으므로 한 번 깬 특전은 사라지지 않는다.
 *
 *  ── 안내 ─────────────────────────────────────────────────────────
 *   본편 지도에 들어올 때 한 세이브당 한 번 창을 띄운다 (s.yanPerk.sTier 가 지급 표식).
 *   다른 창(월정산·열전 특전·새 게임 개전)이 떠 있으면 닫힌 뒤로 미룬다.
 * ===================================================================== */
(function (g) {
  'use strict';
  var SK = g.SK || (g.SK = {});
  var STORY_KEY = 'samgukji-jojo-story-v1';
  var GIFT_KEY = 'samgukji-jojo-story-gift-v1';
  var NAMES = ['엄백호', '엄여', '우번'];
  /* S급에 걸맞은 최소 능력치 — 등급만 S로 올리고 C급 수치를 두면 "S인데 왜 약하지?"가 된다.
     대신 게임 최상위(관우·여포·제갈량)를 넘지 않는 선에서만 올린다(기존 값은 절대 내리지 않음).
       [통솔, 무력, 지력, 정치, 매력] */
  var STIER_STATS = {
    '엄백호': [78, 88, 54, 44, 68],
    '엄여':   [74, 87, 52, 46, 62],
    '우번':   [58, 44, 92, 84, 68],
  };

  function readJSON(key) {
    try {
      var raw = localStorage.getItem(key);
      var o = raw ? JSON.parse(raw) : null;
      return (o && typeof o === 'object') ? o : null;
    } catch (e) { return null; }
  }
  /* 엄백호전을 깼는가 — 제1부 완주 특전 깃발 또는 10화·20화 클리어 기록 */
  function isCleared() {
    var gift = readJSON(GIFT_KEY);
    if (gift && gift.ten) return true;
    var st = readJSON(STORY_KEY);
    if (!st) return false;
    return !!((st.yan_10 && st.yan_10.clear) || (st.yan_20 && st.yan_20.clear));
  }
  /* 명부의 세 사람을 S급으로 (등급 재산정이 다시 돌아도 유지) */
  function applyToList() {
    if (!isCleared()) return false;
    var list = SK.GENERALS || [];
    var changed = false;
    NAMES.forEach(function (n) {
      if (!SK.TIER_LOCK) SK.TIER_LOCK = {};
      SK.TIER_LOCK[n] = 'S';
      var hit = (SK.GEN_BY_NAME && SK.GEN_BY_NAME[n]) || null;
      if (!hit) {
        for (var i = 0; i < list.length; i++) { if (list[i] && list[i].name === n) { hit = list[i]; break; } }
      }
      if (hit && hit.tier !== 'S') { hit.tier = 'S'; changed = true; }
      /* S급 최소 능력치 — 있는 값만 올린다(내리지 않는다) */
      var up = STIER_STATS[n];
      if (hit && up) {
        var cur = [Number(hit.leadership) || 0, Number(hit.war) || 0, Number(hit.intel) || 0, Number(hit.politics) || 0, Number(hit.charm) || 0];
        if (cur[0] < up[0]) { hit.leadership = up[0]; changed = true; }
        if (cur[1] < up[1]) { hit.war = up[1]; changed = true; }
        if (cur[2] < up[2]) { hit.intel = up[2]; changed = true; }
        if (cur[3] < up[3]) { hit.politics = up[3]; changed = true; }
        if (cur[4] < up[4]) { hit.charm = up[4]; changed = true; }
      }
    });
    /* 이미 세이브에 있는 그 장수도 같은 최소치로 (레벨·경험·장비는 그대로) */
    var s = SK.state;
    if (s && Array.isArray(s.heroes)) {
      s.heroes.forEach(function (h) {
        var up = h && STIER_STATS[h.name];
        if (!up) return;
        if (h.tier !== 'S') { h.tier = 'S'; changed = true; }
        if ((Number(h.tong) || 0) < up[0]) h.tong = up[0];
        if ((Number(h.wu) || 0) < up[1]) h.wu = up[1];
        if ((Number(h.ji) || 0) < up[2]) h.ji = up[2];
        if ((Number(h.pol) || 0) < up[3]) h.pol = up[3];
        if ((Number(h.cha) || 0) < up[4]) h.cha = up[4];
      });
    }
    if (changed && Array.isArray(list) && list.length) {
      SK.TIER_COUNT = list.reduce(function (a, x) { a[x.tier] = (a[x.tier] || 0) + 1; return a; }, {});
    }
    return changed;
  }

  /* 장수 명부가 새로 세워질 때마다(setGenerals) · 등급이 재산정될 때마다(rebalanceTiers)
     특전을 다시 칠한다. 감싸 두면 로드 순서와 무관하게 늘 S로 남는다. */
  function hook() {
    if (SK.__yanPerkHooked) return;
    SK.__yanPerkHooked = true;
    var origSet = SK.setGenerals;
    if (typeof origSet === 'function') {
      SK.setGenerals = function () {
        var r = origSet.apply(this, arguments);
        try { applyToList(); } catch (e) { /* ignore */ }
        return r;
      };
    }
    var origReb = SK.rebalanceTiers;
    if (typeof origReb === 'function') {
      SK.rebalanceTiers = function () {
        var r = origReb.apply(this, arguments);
        try { applyToList(); } catch (e) { /* ignore */ }
        return r;
      };
    }
  }

  /* ── 안내 창 — 다른 창이 닫힌 뒤에 한 번 ── */
  var pending = false, tries = 0;
  function announce() {
    if (!pending || !SK.modal) return;
    if (document.querySelector('#modal-root .modal-layer')) {
      if (tries++ > 24) { pending = false; tries = 0; return; }
      setTimeout(announce, 700);
      return;
    }
    pending = false; tries = 0;
    var rows = NAMES.map(function (n) {
      var cls = '';
      try { cls = (SK.CLASSES && SK.genClass && SK.CLASSES[SK.genClass(SK.GEN_BY_NAME[n])]) ? SK.CLASSES[SK.genClass(SK.GEN_BY_NAME[n])].name : ''; } catch (e) { cls = ''; }
      return '<li><b>' + n + '</b><em>S급</em>' + (cls ? '<i>' + cls + '</i>' : '') + '</li>';
    }).join('');
    SK.modal({
      kicker: '열전 연계 · 본판 특전',
      title: '🏆 엄백호전 클리어 — S급 세 사람',
      body: '<div class="yan-perk">' +
        '<p class="yan-perk-lead">열전 《🐯 엄백호전》을 완주한 기록으로, 본판에서 이 세 사람이 <b>S급</b>으로 시작합니다.</p>' +
        '<ul class="yan-perk-list">' + rows + '</ul>' +
        '<p class="yan-perk-note">새 판을 열어도 그대로 적용됩니다. 엄백호군으로 시작하면 처음부터 S급 엄백호·엄여로 출발하고, 다른 세력이면 등용·포로·탐색으로 만났을 때 S급입니다.</p>' +
        '</div>',
      actions: [{ label: '받았습니다', primary: true }],
    });
    if (SK.toast) SK.toast('🏆 엄백호전 클리어 특전 — 본판 S급 엄백호 · 엄여 · 우번');
  }

  /* 본편 지도에 들어올 때 부른다 (앱이 SK.YanPerk.check 로 연결) */
  function check() {
    if (!SK.state) return false;
    if (!isCleared()) return false;
    applyToList();
    var s = SK.state;
    var on = false;
    (s.heroes || []).forEach(function (h) {
      if (h && NAMES.indexOf(h.name) >= 0 && h.tier !== 'S') { h.tier = 'S'; on = true; }
    });
    if (on && SK.save) { try { SK.save(); } catch (e) { /* ignore */ } }
    s.yanPerk = (s.yanPerk && typeof s.yanPerk === 'object') ? s.yanPerk : {};
    if (!s.yanPerk.sTier) {
      s.yanPerk.sTier = Date.now();
      if (SK.save) { try { SK.save(); } catch (e) { /* ignore */ } }
      pending = true;
      setTimeout(announce, 900);
    }
    return true;
  }

  hook();
  try { applyToList(); } catch (e) { /* ignore */ }
  SK.YanPerk = {
    names: NAMES.slice(),
    isCleared: isCleared,
    apply: applyToList,
    check: check,
    /* 검수용 — 지금 상태 */
    _state: function () {
      var out = { cleared: isCleared(), tiers: {} };
      NAMES.forEach(function (n) {
        var hit = (SK.GEN_BY_NAME && SK.GEN_BY_NAME[n]) || null;
        out.tiers[n] = hit ? hit.tier : null;
      });
      out.save = !!(SK.state && SK.state.yanPerk && SK.state.yanPerk.sTier);
      return out;
    },
  };
})(typeof window !== 'undefined' ? window : this);
