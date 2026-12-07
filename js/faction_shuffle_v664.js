/* =====================================================================
 * 《삼국지-꼬마영웅 난타전》 v6.64 — 🎲 세력 위치 랜덤(가상 난전 모드) + 위치 리롤
 *
 *  사용자 지시서(2026-12-07) 그대로:
 *   ① 기본값 OFF — 켰을 때만 세력 시작 위치를 섞는다(원작 위치 그대로 시작하는 사람을 건드리지 않는다).
 *   ② 권역 분리 엄수 —
 *        기본판(campaignMode 'jungwon') : **중원 세력끼리만** 1:1 셔플. 한국 세력(고구려·백제·신라·고려·조선)은
 *                                        한반도가 봉인(다음 보스)이라 위치를 건드리지 않고 그대로 고정한다.
 *        한국 패키지('korea')           : **한반도 한국 세력들끼리만** 1:1 셔플.
 *   ③ 각 세력의 시작 거점 수(성 개수)는 유지 — 어느 수도에서 시작하는지만 1:1로 맞바꾼다.
 *      · 수도 ID 배열을 Fisher-Yates 로 섞어 세력에 하나씩 다시 배정하고,
 *        옛 수도는 먼저 neutral 로 비운 뒤 새 수도에 그 세력의 깃발을 꽂는다.
 *      · 수도가 아닌 다른 성(200·208·220년의 다거점 세력)은 그 세력 것이 그대로 남는다.
 *   ④ 선택 화면에서 섞은 결과(매핑)를 그대로 시작 판에 적용한다 — 카드에 보인 수도 = 시작 성.
 *   ⑤ 리롤: 무료 2회, 3회차부터 보상형 광고(js/ads_v655.js SK.Ads.showRewarded),
 *      『광고 제거 패스(pass_ad_remove)』·관리자 모드는 광고 없이 무제한.
 *
 *  이 파일은 UI 를 그리지 않는다. 화면(#screen-faction)의 토글·버튼은 js/app.js
 *  openFactionPicker 가 그리고, 섞기 규칙·매핑·새 판 반영만 여기서 맡는다.
 * ===================================================================== */
(function (g) {
  'use strict';
  var SK = g.SK || (g.SK = {});

  var FREE = 2;                 // 무료 리롤 횟수 (토글을 켠 뒤 기준)
  var S = {
    on: false,                  // 토글 상태 — 이번 세션에서만 기억한다(세이브에 넣지 않음)
    usedFree: 0,                // 이번 판에서 쓴 무료 리롤
    map: null,                  // { fid: 새 수도 cityId }
    sig: '',                    // 매핑을 만든 시나리오 서명 (시나리오·권역·참가 세력)
    adRolls: 0,                 // 광고를 보고 섞은 횟수(검수·표시용)
    busy: false,                // 광고 창이 떠 있는 동안 중복 클릭 방지
  };

  /* ── 권역 ─────────────────────────────────────────────── */
  function modeOf(sc) { return (sc && sc.mode === 'korea') ? 'korea' : 'jungwon'; }
  function isKorean(fid) { return (SK.factionGroup ? SK.factionGroup(fid) : '') === '한국'; }
  function regionOk(fid, mode) { return mode === 'korea' ? isKorean(fid) : !isKorean(fid); }

  /* 활성 세력 = 중립 제외 · 시작 성이 있는 세력 · 이번 캠페인 권역 소속 */
  function activeFids(facs, mode) {
    return Object.keys(facs || {}).filter(function (fid) {
      if (fid === 'neutral') return false;
      var f = facs[fid];
      if (!f || !f.cities || !f.cities.length) return false;
      return regionOk(fid, mode);
    }).sort();
  }
  function signature(sc, facs, mode) {
    return [mode, sc && sc.id, activeFids(facs, mode).join(',')].join('|');
  }

  /* 시작 성이 아닌 나머지 성 (200·208·220년 다거점 세력) */
  function extrasOf(f) { return (f.cities || []).filter(function (id) { return id !== f.capital; }); }

  /* Fisher-Yates — 수도 ID 배열을 1:1로 다시 배정. 제자리 그대로면 한 번 더 섞는다. */
  function permute(facs, fids) {
    var caps = fids.map(function (fid) { return facs[fid].capital; });
    var pool = caps.slice();
    var i, j, t, same;
    for (var attempt = 0; attempt < 8; attempt++) {
      for (i = pool.length - 1; i > 0; i--) {
        j = Math.floor(Math.random() * (i + 1));
        t = pool[i]; pool[i] = pool[j]; pool[j] = t;
      }
      same = pool.every(function (id, k) { return id === caps[k]; });
      if (!same) break;
    }
    var map = {};
    fids.forEach(function (fid, k) { map[fid] = pool[k] || caps[k]; });
    return map;
  }

  /* 매핑 확정 — 없거나 시나리오가 달라졌으면 새로 섞는다. force 면 무조건 새로. */
  function ensure(sc, facs, mode, force) {
    var sig = signature(sc, facs, mode);
    if (!force && S.map && S.sig === sig) return S.map;
    var fids = activeFids(facs, mode);
    S.map = fids.length > 1 ? permute(facs, fids) : null;
    S.sig = sig;
    return S.map;
  }

  /* ── 표시용 사본 — 원본 res 를 건드리지 않는다 ─────────────
     카드·미리보기 미니맵이 섞인 위치를 그리도록, 수도/거점/소유 지도만 바꾼 사본을 준다. */
  function viewOf(res, sc) {
    if (!res) return null;
    var mode = modeOf(sc);
    var facs = res.factions || {};
    if (!S.on || !S.map || S.sig !== signature(sc, facs, mode)) return { factions: facs, owner: res.owner, shuffled: false };
    var view = {};
    Object.keys(facs).forEach(function (fid) {
      var f = facs[fid];
      var nc = fid !== 'neutral' ? S.map[fid] : null;
      if (!nc || !SK.CITY[nc]) { view[fid] = f; return; }
      var extra = extrasOf(f);
      var v = Object.assign({}, f);
      v.cities = [nc].concat(extra);
      v.capital = nc;
      view[fid] = v;
    });
    var owner = Object.assign({}, res.owner);
    Object.keys(S.map).forEach(function (fid) {
      var nc = S.map[fid];
      if (nc && SK.CITY[nc]) owner[nc] = fid;
    });
    return { factions: view, owner: owner, shuffled: true };
  }

  /* ── 새 판에 반영 (js/app.js newState 의 applyScenario 직후) ──────────
     ① 옛 수도 전부 neutral → ② 새 수도에 세력 깃발 · f.capital · f.cities 갱신 */
  function remap(st, sc) {
    if (!st || !st.factions) return false;
    if (!S.on) { st.shuffled = false; return false; }
    var facs = st.factions;
    var mode = (st.campaignMode === 'korea') ? 'korea' : modeOf(sc);
    var fids = activeFids(facs, mode);
    if (fids.length < 2) { st.shuffled = false; return false; }
    var sig = signature(sc, facs, mode);
    var map = (S.map && S.sig === sig) ? S.map : ensure(sc, facs, mode, true);

    var oldCap = {}, extras = {};
    fids.forEach(function (fid) {
      var f = facs[fid];
      oldCap[fid] = f.capital;
      extras[fid] = extrasOf(f);
    });
    /* ① 옛 수도 비우기 */
    fids.forEach(function (fid) {
      var id = oldCap[fid];
      if (id && st.cities[id]) st.cities[id].owner = 'neutral';
    });
    /* ② 새 수도 배정 */
    fids.forEach(function (fid) {
      var f = facs[fid];
      var nc = map[fid] || oldCap[fid];
      if (!nc || !st.cities[nc]) return;
      st.cities[nc].owner = fid;
      f.capital = nc;
      f.cities = [nc].concat(extras[fid]);
    });
    st.shuffled = true;
    st.shuffleMode = mode;
    st.shuffleMap = Object.assign({}, map);
    return true;
  }

  /* ── 광고 제거 패스 · 관리자 모드 ─────────────────────── */
  function adFree() {
    try {
      if (SK.Ads && typeof SK.Ads.passOff === 'function' && SK.Ads.passOff()) return true;
      if (SK.DLC && typeof SK.DLC.hasAdFree === 'function' && SK.DLC.hasAdFree()) return true;
    } catch (e) { /* 판정 실패 시 광고 쪽으로 */ }
    return false;
  }

  /* ── 토글/리롤 상태 초기화 ─────────────────────────────── */
  function setOn(on) {
    S.on = !!on;
    S.usedFree = 0;
    if (!on) { S.map = null; S.sig = ''; }
  }
  function reroll(sc, facs, mode) {
    S.usedFree += 1;
    return ensure(sc, facs, mode, true);
  }
  function rerollByAd(sc, facs, mode) {
    S.adRolls += 1;
    return ensure(sc, facs, mode, true);
  }

  SK.FactionShuffle = {
    FREE: FREE,
    state: S,
    modeOf: modeOf,
    activeFids: activeFids,
    signature: signature,
    ensure: ensure,
    viewOf: viewOf,
    remap: remap,
    adFree: adFree,
    setOn: setOn,
    reroll: reroll,
    rerollByAd: rerollByAd,
    get on() { return S.on; },
    get map() { return S.map; },
    get usedFree() { return S.usedFree; },
    leftFree: function () { return Math.max(0, FREE - S.usedFree); },
    reset: function () { S.on = false; S.usedFree = 0; S.map = null; S.sig = ''; S.adRolls = 0; S.busy = false; return true; },
  };
})(typeof window !== 'undefined' ? window : this);
