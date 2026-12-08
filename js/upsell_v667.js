/* =====================================================================
 * js/upsell_v667.js — v6.67 📣 과금 유도 동선 (정책 §1-1 그대로 준수)
 *
 *   · 확률형 상품·P2W·하단 배너·강제 광고 없음. 파는 것은 이미 확정된 편의 4종뿐이다.
 *   · 노출 규칙 (사용자 확정 2026-12-08):
 *       ① 광고 제거 패스(3,900) — 전투 3판째 전면 광고가 뜬 그 결과 창에 1줄 + [영구 제거]
 *       ② 자동 내정·고속 패스(3,900) — 내 성 3곳↑ & 그 달 내정 20회↑ 이면 성 화면 배지
 *                                    + 전장 [×배속]을 ×3·×4 자리에서 누를 때 안내
 *       ③ 세이브 슬롯(1,900) — 보스 경보(중원 통일·한반도 통일) 창에서 '이 순간 남겨두기'
 *       ④ 한국 패키지(4,900) — 중원 통일 보스 창에 대칭 캠페인 카드
 *   · 상점은 아직 DLC_PUBLIC=false(관리자 모드에서만 열린다). 일반 유저가 눌렀을 때
 *     '결제 창이 안 열리는' 깨진 버튼이 되지 않도록, 상점이 닫혀 있으면 안내 토스트만 띄운다.
 *   · 어떤 유도도 전투·내정 흐름을 막지 않는다(닫기 항상 가능, 자동으로 열리는 창 없음).
 * ===================================================================== */
(function (g) {
  'use strict';
  var SK = g.SK || (g.SK = {});

  function shopOpen() {
    try { return !!(SK.DLC && SK.DLC.isOpen && SK.DLC.isOpen()); } catch (e) { return false; }
  }
  function openShop(tab) {
    try {
      if (shopOpen() && SK.DLC && SK.DLC.open) { SK.DLC.open(tab || 'goods'); return true; }
    } catch (e) { /* 아래 안내로 */ }
    if (SK.toast) SK.toast('상점은 출시 후 열립니다 — 조금만 기다려 주세요.');
    return false;
  }
  function hasPass() {
    try { return !!(SK.adminMode === true || (SK.DLC && SK.DLC.hasPass && SK.DLC.hasPass('pass_auto_city'))); } catch (e) { return false; }
  }
  function hasAdFree() {
    try { if (SK.adminMode === true) return true; if (SK.DLC && SK.DLC.hasAdFree) return !!SK.DLC.hasAdFree(); } catch (e) { /* ignore */ }
    return false;
  }
  function price(n) { return n.toLocaleString('ko-KR') + '원'; }

  /* ─────────── ① 광고 제거 패스 — 3판째 결과 창 1줄 ─────────── */
  function resultLine() {
    if (hasAdFree()) return '';
    return '<div class="ups-adline">' +
      '<span class="ua-tx"><b>이 5초, 다시 안 보기</b> — 광고 제거 패스 ' + price(3900) + ' (영구)</span>' +
      '<button type="button" class="ua-go" data-upsell="adfree">패스 보기</button>' +
      '</div>';
  }

  /* ─────────── ② 자동 내정·고속 패스 — 성 화면 배지 ─────────── */
  function monthDomActs(s) {
    /* 이번 달 실제로 내정·명령을 쓴 장수 수 = 그 달 내정 횟수(배속 담당은 제외) */
    var n = 0;
    (s.heroes || []).forEach(function (h) {
      if (!h || !h.actedThisMonth) return;
      var cs = s.cities && s.cities[h.city];
      if (!cs || cs.owner !== s.playerFaction) return;
      var onDuty = (cs.slots || []).some(function (sl) { return sl && sl.uid === h.uid; });
      if (!onDuty) n += 1;
    });
    return n;
  }
  function cityBadge(cityId) {
    var s = SK.state;
    if (!s || !s.cities) return;
    var host = document.getElementById('city-pane-dom') || document.querySelector('.city-pane[data-pane="domestic"]');
    if (!host) return;
    var old = document.getElementById('ups-auto-badge');
    var mine = SK.CITY_LIST.filter(function (c) { return s.cities[c.id] && s.cities[c.id].owner === s.playerFaction; }).length;
    var acts = monthDomActs(s);
    var show = mine >= 3 && acts >= 20 && !hasPass() && s.tutorialStep == null
      && !document.body.classList.contains('tut-on');
    if (!show) { if (old && old.parentNode) old.parentNode.removeChild(old); return; }
    if (old) old.parentNode.removeChild(old);
    var el = document.createElement('button');
    el.type = 'button';
    el.id = 'ups-auto-badge';
    el.className = 'ups-auto';
    el.innerHTML = '<span class="ua-ic" aria-hidden="true">⚡</span>' +
      '<span class="ua-tx"><b>이번 달 내정 ' + acts + '회</b><small>성 ' + mine + '곳 — 전체 자동 내정·고속 패스로 한 번에 (' + price(3900) + ')</small></span>' +
      '<span class="ua-go" aria-hidden="true">▸</span>';
    el.onclick = function () { openShop('goods'); };
    host.insertBefore(el, host.firstChild);
  }

  /* ─────────── ② 배속 잠금 안내 (전장 ×3·×4 자리) ─────────── */
  var speedLast = 0;
  function speedPass() {
    var now = Date.now();
    if (now - speedLast < 1500) return;
    speedLast = now;
    if (!SK.modal) { if (SK.toast) SK.toast('×3·×4 고속 배속은 『자동 내정·고속 패스』(' + price(3900) + ')를 사면 열립니다.'); return; }
    SK.modal({
      battleOk: true,
      kicker: '전투 배속',
      title: '고속 배속은 패스에',
      body: '<div class="ups-speed">' +
        '<ul class="ups-list">' +
        '<li><b>×1 · ×2</b> — 누구나 무료 (지금 그대로)</li>' +
        '<li><b>×3 · ×4</b> — 『자동 내정·고속 패스』 보유 시 해금</li>' +
        '<li>배속은 <b>전투 결과·보상·확률과 무관</b>한 순수 편의입니다</li>' +
        '</ul>' +
        '<p class="ups-note">패스 하나로 <b>전체 성 원터치 자동 내정</b>까지 함께 씁니다 — ' + price(3900) + ' 영구.</p>' +
        '</div>',
      actions: [
        { label: '×2로 계속' },
        { label: '패스 보기', primary: true, onClick: function () { setTimeout(function () { openShop('goods'); }, 120); } },
      ],
    });
  }

  /* ─────────── ③④ 보스 창 카드 (세이브 슬롯 · 한국 패키지) ─────────── */
  function bossCards(side) {
    var out = '';
    /* ③ 세이브 슬롯 — 보스전 직전이 '이 순간을 남겨두기' 좋은 자리 */
    var slotN = 0;
    try {
      for (var i = 2; i <= 5; i += 1) if (SK.slotUnlocked && SK.slotUnlocked(i)) slotN += 1;
    } catch (e) { slotN = 0; }
    out += '<div class="ups-card save">' +
      '<b>◆ 이 순간, 남겨두기</b>' +
      '<p>보스전은 한 판이 길고 되돌리기 어렵습니다. 지금을 세이브 슬롯에 저장해 두면 <em>언제든 이 직전으로</em> 돌아올 수 있습니다.</p>' +
      '<span class="ups-sub">1번 슬롯 무료 · 2~5번은 슬롯당 ' + price(1900) + ' (영구, ' + slotN + '/4 해금)</span>' +
      '<button type="button" class="ua-go" data-upsell="save-slot">슬롯에 저장</button>' +
      '</div>';
    /* ④ 한국 패키지 — 중원을 통일한 판에게 '반대 방향 캠페인' */
    if (side === 'korea') {
      var has = false;
      try { has = !!(SK.DLC && SK.DLC.hasKorea && SK.DLC.hasKorea()); } catch (e) { has = false; }
      if (!has) {
        out += '<div class="ups-card korea">' +
          '<b>◈ 반대 방향의 대칭 캠페인 — [한반도 대난투]</b>' +
          '<p>이번엔 <em>한반도 다섯 왕조 중 하나로 시작</em>해, 남쪽에서 올라가 업·평원 두 관문을 넘고 중원 보스를 부르는 반대 방향 이야기입니다. 같은 지도, 반대 출발점.</p>' +
          '<span class="ups-sub">한국 패키지 ' + price(4900) + ' · 상점에서만 판매 (시나리오 화면에는 잠긴 카드도 두지 않습니다)</span>' +
          '<button type="button" class="ua-go" data-upsell="pack-korea">상점에서 보기</button>' +
          '</div>';
      }
    }
    return out;
  }

  /* ─────────── 월정산 — 보스전 중 저장 유도 한 줄 ─────────── */
  function monthHint(s) {
    if (!s || !(s.koreaBoss || s.chinaBoss)) return '';
    var shown = false;
    try { shown = !!(SK.slotInfo && [1, 2, 3, 4, 5].some(function (i) { return SK.slotInfo(i); })); } catch (e) { shown = false; }
    if (shown) return '';
    return '<div class="mr-row ups-month"><span>보스전 대비 <em>이 순간을 세이브 슬롯에 남겨 보세요</em></span>' +
      '<b class="plus"><button type="button" class="ua-go" data-upsell="save-slot">슬롯에 저장</button></b></div>';
  }

  /* ─────────── 버튼 위임 (어느 창에서든 한 곳에서 처리) ─────────── */
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-upsell]') : null;
    if (!b) return;
    var kind = b.getAttribute('data-upsell');
    if (kind === 'adfree' || kind === 'auto-city') { openShop('goods'); }
    else if (kind === 'pack-korea') { openShop('goods'); }
    else if (kind === 'save-slot') {
      /* 열려 있는 창(보스 창·월정산)은 그대로 두고 슬롯 창을 위에 띄운다 */
      if (SK.openSaveSlots) SK.openSaveSlots('save');
    }
  }, true);

  SK.upsellSpeedPass = speedPass;
  SK.upsellResultLine = resultLine;
  SK.upsellCityBadge = cityBadge;
  SK.upsellBossCards = bossCards;
  SK.upsellMonthHint = monthHint;
  SK.upsellDomActs = monthDomActs;
  SK.upsellDebug = { shopOpen: shopOpen, hasPass: hasPass, hasAdFree: hasAdFree, acts: function () { return SK.state ? monthDomActs(SK.state) : 0; } };
})(typeof window !== 'undefined' ? window : this);
