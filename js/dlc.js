/* ═══════════════════════════════════════════════════════════════════════
   js/dlc.js — 《이세계 특전 영웅》 DLC (1~3탄: dlc_01 ~ dlc_30)
   · data/dlc_heroes.json 하나가 영웅 명부·고유 직업·고유 책략·필살기·가격을 들고 있다.
     이 파일은 그것을 게임의 실제 심볼(SK.CLASSES·SK.SKILLS·SK.ULTIMATES·SK.ART·
     SK.GEN_BY_ID)에 그대로 등록하고, 상점 UI·해금·Google Play Billing 연결점을 맡는다.
   · 본편 주점(recruit)·탐색·도감 풀과는 완전히 분리된다:
     특전 영웅은 SK.GENERALS(명부)에 들어가지 않으므로 재야·주점·AI 세력에 절대 나오지 않는다.
   · v7.36 (2026-12-18): 상점 공개(DLC_PUBLIC = true). 일반 유저에게 상점·상품이 보이고,
     Play Billing 브리지(AndroidBilling)가 없는 동안 구매 버튼은 '정식 결제 연동 중' 안내만
     띄운다(무료 해금·지급 없음). 테스트 해금 스위치는 관리자 모드 전용.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var SK = (window.SK = window.SK || {});
  var DATA_URL = 'data/dlc_heroes.json';
  var UNLOCK_KEY = 'unlockedDlc';       // ["dlc_hero_01", ...] — 개별 해금
  var TEST_KEY = 'dlcTestMode';         // '1' — 상점 안 '테스트 해금' 스위치가 쓰는 기기 표식
  var PAID_KEY = 'dlcPaidGoods';
  /* v7.09 — 군주 패스(30일) 만료 시각. localStorage 에 계정 단위로 남긴다. */
  var LORD_KEY = 'lordPassUntil';
  var LORD_PID = 'pass_lord_30d';
  var LORD_DAYS = 30;
  var LORD_MS = LORD_DAYS * 24 * 60 * 60 * 1000;
  /* 이 상품들이 열려 있는 동안 대신 열리는 영구 단품들 */
  var LORD_COVER = { 'pass_auto_city': 1, 'pass_ad_remove': 1, 'save_slot_2': 1 };        // v7.09 — **실제 결제**로 산 상품 ID (쿠폰·응원 무료 지급과 구분)
  var DLC_PUBLIC = true;                // v7.36 — 상점 전체 공개(2026-12-18 지시). 결제 브리지가 붙기 전에는 구매 버튼이 '정식 결제 연동 중' 안내만 띄우고 해금·지급하지 않는다(paySoon).
  /* v6.55 — **상점 게이트**: DLC_PUBLIC 이 true 이거나 관리자 모드(SK.adminMode — 표지 버전 5연타
     또는 ?admin=1)이면 열린다. v7.36부터 DLC_PUBLIC = true 라 일반 유저도 상점을 본다.
     테스트 해금 스위치·해금 스위치는 관리자 모드에서만 보이고 동작한다. */
  var GEN_ID_BASE = 81000;

  /* v6.9a — 상점 2번째 탭 『편의·후원』 상품 2종.
     · pass_auto_city — 3,900원 영구. 전체 성 원터치 자동 내정.
     · pack_supporter_once — 1,900원 계정당 1회. 👑 후원자 뱃지 + 초기 지원. */
  var GOODS = [
    /* v6.55 — 한국 패키지 **4,900원 유료 전용 · 상점 전용** (사용자 확정 2026-12-05).
       · 2026-12-01 v6.44 의 '중원 천통 시 자동 무료 해금'은 폐기했다(grantKoreaFree 는 무동작).
       · 시나리오 화면에는 잠긴 카드조차 두지 않고(js/app.js koreaPackCardHtml),
         **이 상품을 산 계정에만** [한반도 대난투] 카드가 열린다.
       · 기본판의 '중원 통일 → 한국 보스 침공' 무료 엔드 콘텐츠는 그대로다. */
    {
      productId: 'pack_korea', kind: 'pack', ic: '🇰🇷',
      name: '한국 패키지', price: 4900, tag: '확장 콘텐츠 · 평생 소장',
      one: '한반도 전용 지도 + 한국 세력 스타팅 캠페인 [한반도 대난투]',
      bullets: [
        '한반도(+요동) 26거점 — 다섯 왕조가 각자 수도 한 성에서 출발, 나머지는 공백지',
        '한반도를 통일하고 서진해 업·평원 두 관문을 넘으면 중국 보스전 개막',
        '중원 최강 보스(조조·사마의·여포·제갈량)까지 격파하면 최종 천하통일',
        '기본판의 한국 영웅 33명·한국 보물·시너지는 무료 그대로 — 잠그지 않습니다',
      ],
      foot: '구매하면 [새로 시작] → [한반도 대난투]가 열립니다 · 기본판(중원)과 무료 한국 보스전은 그대로',
    },
    /* v6.67 — 『자동 내정·고속 패스』로 통합 (사용자 확정 2026-12-08).
       상품 ID(pass_auto_city)는 Google Play 결제 ID 호환을 위해 그대로 두고 이름·설명만 바꿨다.
       제공: ① 전체 성 원터치 자동 내정 ② 전투 배속 ×3·×4(고속) 해금 — ×1·×2는 누구나 무료. */
    {
      productId: 'pass_auto_city', kind: 'pass', ic: '⚡',
      name: '자동 내정·고속 패스', price: 3900, tag: '편의성 · 영구',
      one: '매달 반복되는 내정을 한 번에 + 전투 배속 ×3·×4 해금',
      bullets: [
        '내 모든 성의 남은 장수로 상업·개간·치안·징병·보급을 일괄 실행',
        '성마다 형편(민심·병력·훈련도·성벽·금·군량)을 읽어 급한 일부터 지시',
        '지도·성 화면 [⚡ 전체 자동 내정] 원터치 버튼',
        '전투 배속 ×3·×4 해금 — ×1·×2는 패스 없이도 그대로 무료',
      ],
      foot: '계정에 영구 적용 · 내 성의 남은 행동만 씁니다 · 배속은 전투 결과·보상과 무관',
    },
    /* v6.55 — 『광고 제거 패스』 3,900원 (사용자 확정 2026-12-05).
       전투 **3판마다 1회** 뜨는 5초 스킵 전면 광고를 영구히 끈다(js/ads_v655.js).
       편의 상품이라 게임을 이기게 만들지 않는다 — 전투력·보상·확률과 무관하다. */
    {
      productId: 'pass_ad_remove', kind: 'pass', ic: '🚫',
      name: '광고 제거 패스', price: 3900, tag: '편의성 · 영구',
      one: '전투 3판마다 뜨는 5초 전면 광고를 영구히 끕니다',
      bullets: [
        '전투를 3판 마칠 때마다 나오던 전면 광고가 다시 뜨지 않습니다',
        '광고는 원래 5초 뒤 바로 건너뛸 수 있고, 진행을 막지 않습니다',
        '전투력·보상·확률은 그대로 — 순수 편의 상품입니다',
        '하단 배너·내정 턴 광고는 원래 넣지 않습니다',
      ],
      foot: '계정에 영구 적용 · 다시 광고가 뜨지 않습니다',
      after: '이제 전투 결과 뒤에 전면 광고가 뜨지 않습니다.',
    },
    /* v7.09 — 『첫 구매 입문 스타터 팩』 1,200원 · 계정당 1회 (사용자 확정).
       처음 결제하는 사람에게 S급 보물 하나만 준다 — 금·군량은 넣지 않는다(초반 경제 밸런스 보호). */
    {
      productId: 'pack_starter_first', kind: 'starter', ic: '🎁',
      name: '첫 구매 입문 팩', price: 1200, tag: '첫 구매 · 계정당 1회',
      one: '처음 시작하는 군주에게 S급 보물 1개',
      bullets: [
        'S급(전설) 보물 하나를 골라 받습니다 — 아직 없는 것 중에서',
        '군자금·군량은 지급하지 않습니다 (초반 경제 밸런스를 건드리지 않습니다)',
        '계정당 1회 한정 · 이미 받은 계정은 다시 살 수 없습니다',
      ],
      foot: '계정당 1회 한정 · 보물은 장수 상세의 [보물 장착]에서 끼웁니다',
      after: 'S급 보물을 받았습니다 — 장수 상세에서 장착하세요.',
    },
    /* v7.09 — 『군주 패스 (30일)』 4,900원 (사용자 확정: 영구 단품은 두고 기간제를 병행).
       구매 시점부터 30일 동안 ① 자동 내정·고속 패스 ② 광고 제거 ③ 세이브 슬롯 2번을 함께 연다.
       영구 단품(pass_auto_city·pass_ad_remove·save_slot_2~5)은 그대로 팔고, 이 패스는 그 위에 얹는 선택지다.
       만료되어도 슬롯 2번에 저장된 데이터는 지우지 않는다(불러오기 유지 · 새 저장만 잠금). */
    {
      productId: 'pass_lord_30d', kind: 'lord_pass', ic: '🗡',
      name: '군주 패스 (30일)', price: 4900, tag: '기간제 · 30일',
      one: '30일 동안 자동 내정·고속 배속·세이브 슬롯 2번을 함께',
      bullets: [
        '⚡ 자동 내정 + 전투 배속 ×3·×4 (30일)',
        '💾 세이브 슬롯 2번 한 칸 사용 (30일 · 만료 뒤에도 저장된 데이터는 그대로 열립니다)',
        '30일이 지나면 자동으로 끝나고, 영구 단품은 따로 살 수 있습니다',
      ],
      foot: '구매 시점부터 30일 · 만료 3일 전에 남은 일수를 알려 드립니다',
      after: '30일 혜택이 시작되었습니다.',
    },
    {
      productId: 'pack_supporter_once', kind: 'supporter', ic: '👑',
      name: '개발자 응원 팩', price: 1900, tag: '후원 · 계정당 1회',
      one: '응원 한 번 — 명예 뱃지와 초기 지원',
      bullets: [
        '군주 이름 옆 [👑 후원자] 명예 뱃지 상시 표시',
        '지금 세력 또는 새 게임에 금 +3,000 · 군량 +3,000',
        'S/A급 랜덤 보물 1개 (세력당 한 번, 중복 지급 없음)',
      ],
      foot: '계정당 1회 한정 · 구매 뒤에는 버튼이 잠깁니다',
    },
    /* v6.12 — 세이브 슬롯 2~5 유료 해금 (슬롯당 1,900원 · 사용자 확정).
       1번 슬롯은 기본 무료이고, 여기 네 상품이 2~5번을 하나씩 연다. */
    {
      productId: 'save_slot_2', kind: 'save_slot', ic: '💾',
      name: '세이브 슬롯 2', price: 1900, tag: '세이브 · 영구',
      one: '두 번째 세이브 — 갈래를 나눠 저장',
      bullets: ['2번 슬롯을 영구히 사용할 수 있습니다', '여러 세력을 따로 키우거나 큰 결정 앞에서 갈래를 나눕니다', '1번 슬롯은 무료 · 자동 저장도 그대로'],
      foot: '계정에 영구 적용 · 이 슬롯 하나만 열립니다',
    },
    {
      productId: 'save_slot_3', kind: 'save_slot', ic: '💾',
      name: '세이브 슬롯 3', price: 1900, tag: '세이브 · 영구',
      one: '세 번째 세이브 — 도전과 본편을 따로',
      bullets: ['3번 슬롯을 영구히 사용할 수 있습니다', '실험적인 도전과 안전한 본편을 동시에', '1번 슬롯은 무료 · 자동 저장도 그대로'],
      foot: '계정에 영구 적용 · 이 슬롯 하나만 열립니다',
    },
    {
      productId: 'save_slot_4', kind: 'save_slot', ic: '💾',
      name: '세이브 슬롯 4', price: 1900, tag: '세이브 · 영구',
      one: '네 번째 세이브 — 마음 편한 되돌림',
      bullets: ['4번 슬롯을 영구히 사용할 수 있습니다', '큰 싸움 앞에서 갈래를 미리 저장해 둡니다', '1번 슬롯은 무료 · 자동 저장도 그대로'],
      foot: '계정에 영구 적용 · 이 슬롯 하나만 열립니다',
    },
    {
      productId: 'save_slot_5', kind: 'save_slot', ic: '💾',
      name: '세이브 슬롯 5', price: 1900, tag: '세이브 · 영구',
      one: '다섯 번째 세이브 — 모든 갈래 보관',
      bullets: ['5번 슬롯을 영구히 사용할 수 있습니다', '다섯 갈래의 천하를 모두 보관', '1번 슬롯은 무료 · 자동 저장도 그대로'],
      foot: '계정에 영구 적용 · 이 슬롯 하나만 열립니다',
    },
  ];
  /* v7.09 — 『이세계 특전 영웅 1탄 묶음』과 『여군사 패스』.
     편의·후원 탭에 섞지 않고 각자의 탭(특전 영웅·여군사) 맨 위에 큰 카드로 세운다.
     productId 는 Google Play 상품 ID 와 1:1 이다. */
  var PACKS = [
    {
      productId: 'pack_dlc_ep1_bundle', kind: 'hero_pack', ic: '✨',
      name: '이세계 특전 영웅 1탄 묶음', price: 19900, tag: '특전 영웅 10인 · 31% 할인',
      one: '1탄 10명(손오공~레오니다스)을 한 번에',
      bullets: [
        'dlc_01~10 열 명 전원 해금 — 개별 구매 29,000원 → 19,900원',
        '손오공·알렉산더·잔다르크·아서왕·무사시·칭기즈칸·클레오파트라·레오니다스 외 2인',
        '고유 직업·고유 필살기·고유 외형 그대로 · 본편 밸런스와 분리',
        '이미 산 영웅은 그대로 두고 나머지만 채웁니다(중복 결제 없음)',
      ],
      foot: '계정에 영구 적용 · 구매하면 본성 로스터에 10명이 합류합니다',
      heroes: ['dlc_01', 'dlc_02', 'dlc_03', 'dlc_04', 'dlc_05', 'dlc_06', 'dlc_07', 'dlc_08', 'dlc_09', 'dlc_10'],
    },
    {
      /* v7.33 — 여군사 패스 4,900원 · 미소녀 여군사 12인 전원(하연·서령 포함) 영구 해금.
         기본 무료는 아줌마 군사 참모 '덕순' 한 명이다. */
      productId: 'pass_strategist_pack', kind: 'strategist_pass', ic: '🌸',
      name: '여군사 패스', price: 4900, tag: '여군사 12인 전원 · 영구',
      one: '12명 전원 해금 — 한 명씩 사면 26,400원, 패스는 4,900원',
      bullets: [
        '하연·서령·청란·설화·소은·채린·아란·연화·주아·단비·은서·비연 전원 해금',
        '한 명만 임명 — 매달 그 사람만의 선택 사건, 전투 시작 때 컷인 대사',
        '기본 참모(아줌마 군사 덕순)는 패스 없이도 무료',
        '계정에 영구 적용 · 1인 단품(각 2,200원)보다 12명 몫을 아끼는 구성',
      ],
      foot: '계정에 영구 적용 · 여군사 탭에서 바로 임명할 수 있습니다',
    },
  ];
  function packsOf(pid) {
    for (var i = 0; i < PACKS.length; i++) if (PACKS[i].productId === String(pid)) return PACKS[i];
    return null;
  }
  /* v7.41 — 실제 광고 브리지(window.AndroidAds)가 없는 동안에는 '광고 제거 패스'를 팔지 않는다.
     광고가 없는 앱에서 광고 제거를 파는 모양을 막는다. AdMob 을 붙이면 이 줄만 지운다. */
  var ADS_LIVE = !!(window.AndroidAds && typeof window.AndroidAds.showInterstitial === 'function');
  if (!ADS_LIVE) GOODS = GOODS.filter(function (g) { return g.productId !== 'pass_ad_remove'; });
  function goodsOf(pid) {
    for (var i = 0; i < GOODS.length; i++) if (GOODS[i].productId === String(pid)) return GOODS[i];
    var pk = packsOf(pid);
    if (pk) return pk;
    var st = stratGoods();
    for (var j = 0; j < st.length; j++) if (st[j].productId === String(pid)) return st[j];
    return null;
  }

  /* v6.55 — 『여군사 단품』 10종.
     정본은 js/strategists_v653.js 의 명부다(각 특별 여군사가 productId·price 를 들고 있다).
     이 파일은 그것을 상점 상품 모양으로만 바꿔 읽는다 — 가격을 바꾸려면 그 데이터 한 곳만 고친다.
     상품 ID 규칙: 'strat_' + 여군사 id (예: strat_cheongran) · v7.33부터 12인 전부 판다
     (기본 무료는 아줌마 군사 참모 '덕순' 한 명). */
  function stratList() { return (SK.STRATEGISTS || []).filter(function (s) { return s && !s.free; }); }
  function stratGoods() {
    return stratList().map(function (s) {
      return {
        productId: s.productId || ('strat_' + s.id), kind: 'strategist', ic: '🌸',
        name: '여군사 · ' + s.name, price: s.price || 2200,
        tag: '여군사 단품 · ' + s.role + ' · 영구',
        one: s.role + ' — ' + s.fx,
        bullets: (s.lines || []).slice(0, 3).concat(['매달 이 참모만의 선택 사건 1건 · 전투 시작 때 컷인 대사']),
        foot: '계정에 영구 적용 · 참모는 한 번에 한 명',
        stratId: s.id, portrait: (SK.stratFaceUrl ? SK.stratFaceUrl(s.id) : ('assets/strategists/' + s.id + '.webp')),
      };
    });
  }
  /* 상점·결제가 보는 전체 상품 목록 (편의·후원 + 여군사 단품) */
  function allGoods() { return GOODS.concat(PACKS, stratGoods()); }

  var data = null;
  var loading = null;
  var byProduct = {};
  var byId = {};
  var autoOpened = false;

  /* ─────────────────────────── 접근 게이트 ─────────────────────────── */
  function hasParam() {
    try {
      var q = new URLSearchParams(window.location.search);
      var v = q.get('dlc');
      return v === '1' || v === 'true' || v === 'on';
    } catch (e) { return false; }
  }
  function testMode() {
    try { return localStorage.getItem(TEST_KEY) === '1'; } catch (e) { return false; }
  }
  /* v6.55 — 테스트 기간 게이트: **공개(DLC_PUBLIC) 또는 관리자 모드**일 때만 상점이 열린다.
     ?dlc=1 · dlcTestMode 는 더 이상 상점을 열지 않는다(일반 주소에서도 보이던 구멍).
     그 두 값은 상품 카드의 '테스트 해금' 스위치가 기기 표식으로만 남겨 둔다. */
  function isDlcOpen() { return !!(DLC_PUBLIC || adminOn()); }
  /* v6.15 — 관리자 모드(?admin=1 또는 표지 버전 5연타)면 유료 상품이 전부 해금으로 보인다.
     해금 '기록'은 localStorage 에 쓰지 않고 지금 모드로만 판정한다 — 관리자 모드를 끄면
     실제 구매·해금 상태로 그대로 돌아간다. */
  function adminOn() { return !!(window.SK && SK.adminMode === true); }
  function setTestMode(on) {
    try { if (on) localStorage.setItem(TEST_KEY, '1'); else localStorage.removeItem(TEST_KEY); } catch (e) { /* 저장 불가 브라우저 */ }
    syncPill();
  }

  /* ─────────────────────────── 해금 상태 ─────────────────────────── */
  function readUnlocked() {
    try {
      var raw = localStorage.getItem(UNLOCK_KEY);
      var list = raw ? JSON.parse(raw) : [];
      if (Array.isArray(list)) return list.map(String);
      if (list && typeof list === 'object') return Object.keys(list).filter(function (k) { return list[k]; });
    } catch (e) { /* 깨진 값은 빈 목록으로 */ }
    return [];
  }
  function writeUnlocked(list) {
    var clean = [];
    (list || []).forEach(function (p) { if (p && clean.indexOf(String(p)) < 0) clean.push(String(p)); });
    try { localStorage.setItem(UNLOCK_KEY, JSON.stringify(clean)); } catch (e) { /* ignore */ }
    return clean;
  }
  function readPaid() {
    try { var l = JSON.parse(localStorage.getItem(PAID_KEY) || '[]'); return Array.isArray(l) ? l.map(String) : []; }
    catch (e) { return []; }
  }
  function markPaid(pid) {
    if (!pid) return;
    var l = readPaid();
    if (l.indexOf(String(pid)) < 0) { l.push(String(pid)); try { localStorage.setItem(PAID_KEY, JSON.stringify(l)); } catch (e) { /* ignore */ } }
  }
  /* v7.09 — 유료 결제로 보유한 상품인가 (쿠폰·응원 무료 지급은 false) */
  function isPaid(pid) {
    if (!pid) return false;
    return readPaid().indexOf(String(pid)) >= 0;
  }
  function lordUntil() {
    try { var n = Number(localStorage.getItem(LORD_KEY)); return isFinite(n) && n > 0 ? n : 0; }
    catch (e) { return 0; }
  }
  function lordActive() { return lordUntil() > Date.now(); }
  function lordDaysLeft() {
    var left = lordUntil() - Date.now();
    return left > 0 ? Math.ceil(left / 86400000) : 0;
  }
  function lordGrant() {
    var base = Math.max(Date.now(), lordUntil());
    try { localStorage.setItem(LORD_KEY, String(base + LORD_MS)); } catch (e) { /* ignore */ }
    return lordUntil();
  }
  function lordClear() {
    try { localStorage.removeItem(LORD_KEY); } catch (e) { /* ignore */ }
  }
  function isUnlocked(productId) {
    var pid = String(productId);
    /* 30일 군주 패스가 살아 있으면 그 3가지 혜택을 보유로 본다 */
    if (LORD_COVER[pid] && lordActive()) return true;
    if (pid === LORD_PID && lordActive()) return true;
    /* v6.15 — 관리자 모드는 모든 유료 상품(특전 영웅 30 · 한국 패키지 · 자동 내정 패스 ·
       응원 팩 · 세이브 슬롯 2~5)을 보유로 본다. 상품 ID를 모르는 값은 건드리지 않는다. */
    /* v7.09 — 새로 넣은 4개 상품(첫 구매 팩·1탄 묶음·여군사 패스·30일 패스)은 관리자 검수에서도
       '테스트 해금' 스위치로 잠금→해금 경로를 그대로 확인한다(전체 보유에 묻히지 않게). */
    var NEWP = { pack_starter_first: 1, pack_dlc_ep1_bundle: 1, pass_strategist_pack: 1, pass_lord_30d: 1 };
    if (adminOn() && !NEWP[pid] && (byProduct[pid] || goodsOf(pid))) return true;
    return readUnlocked().indexOf(pid) >= 0;
  }

  /* ─────────────────────────── 등록 ─────────────────────────── */
  function heroList() { return (data && data.heroes) || []; }
  function heroOf(id) { return byId[id] || null; }

  function registerSkill(h, cd, sk, i) {
    var def = {
      name: sk.name, hanja: '', mp: sk.mp, unlockLv: sk.unlockLv || 1,
      desc: sk.desc || '', range: sk.range != null ? sk.range : cd.rng,
      minRange: sk.minRange != null ? sk.minRange : (cd.minRng || 1),
      dlc: h.id,
    };
    ['kind', 'power', 'hits', 'radius', 'maxTargets', 'amount', 'turns', 'atk', 'def', 'eva', 'move',
      'healPct', 'vsMount', 'pattern', 'crit', 'dash', 'confuse', 'fear', 'stun', 'slow', 'cleanse',
      'poison', 'morale', 'ignoreTerrain', 'siegeBonus', 'lifesteal', 'waterBonus', 'ifHpBelow',
      'defDown', 'selfBuff', 'allyBuff', 'root', 'ignoreEvade'].forEach(function (k) {
      if (sk[k] != null) def[k] = sk[k];
    });
    SK.SKILLS[sk.key] = def;
    return sk.key;
  }

  function unitPathOf(h) { return 'assets/units/dlc/' + h.id + '.webp'; }
  function registerOne(h, idx) {
    var cd = h.classDef || {};
    var keys = (h.skills || []).map(function (sk) { return registerSkill(h, cd, sk, idx); });
    var clsDef = {
      name: h.title, hanja: '', role: cd.role || '', atk: cd.atk, def: cd.def, mov: cd.mov,
      rng: cd.rng, minRng: cd.minRng || 1, agi: cd.agi || 60, mp: cd.mp,
      skills: keys, weapon: cd.weapon || 'sword', mount: !!cd.mount, loot: cd.loot || 0,
      desc: cd.desc || '', tier: h.tier || 'S', dlc: h.id,
    };
    SK.CLASSES[h.cls] = clsDef;
    /* v6.10c — 병과 지형 보정(사오정 수전 등)과 병과 패시브(블라드 흡혈·구미호 회피).
       본편 SK.TB·SK.CLASS_PASSIVE 와 같은 표를 쓰므로 전투 계산이 그대로 읽는다. */
    SK.TB[h.cls] = Object.assign({ siege: 0, naval: 0, mountain: 0, fortress: 0 }, cd.tb || {});
    if (cd.passive) SK.CLASS_PASSIVE[h.cls] = Object.assign({}, cd.passive);
    SK.CLASS_UNIT[h.cls] = unitPathOf(h);   /* 전장 전용 SD — 병종 스프라이트 재탕 없음 */
    SK.CLASS_PORTRAIT[h.cls] = h.portrait;
    SK.JOB_CLASS[h.job] = h.cls;

    if (h.ultimate) {
      var u = h.ultimate;
      SK.ULTIMATES[h.name] = {
        n: u.n, q: u.q, v: u.v || 'royal_aura', c: u.c || '255,215,120',
        e: u.e || {}, desc: u.desc || '', tier: h.tier || 'S', dlc: h.id,
      };
    }
    SK.ART[h.name] = Object.assign({}, SK.ART[h.name] || {}, { portrait: h.portrait, unit: unitPathOf(h) });

    var gen = {
      id: GEN_ID_BASE + idx, name: h.name, faction: '이세계', tier: h.tier || 'S', job: h.job,
      leadership: h.stats.leadership, war: h.stats.war, intel: h.stats.intel,
      politics: h.stats.politics, charm: h.stats.charm,
      skill: (h.ultimate && h.ultimate.n) || '', cls: h.cls, portrait: h.portrait,
      region: '이세계', dlc: h.id, dlcId: h.id, productId: h.productId,
    };
    SK.GEN_BY_ID[gen.id] = gen;
    SK.GEN_BY_NAME[h.name] = gen;
    h.genId = gen.id;
  }

  function register() {
    SK.CLASSES = SK.CLASSES || {};
    SK.SKILLS = SK.SKILLS || {};
    SK.ULTIMATES = SK.ULTIMATES || {};
    SK.ART = SK.ART || {};
    SK.GEN_BY_ID = SK.GEN_BY_ID || {};
    SK.GEN_BY_NAME = SK.GEN_BY_NAME || {};
    SK.JOB_CLASS = SK.JOB_CLASS || {};
    SK.CLASS_UNIT = SK.CLASS_UNIT || {};
    SK.CLASS_PORTRAIT = SK.CLASS_PORTRAIT || {};
    SK.CLASS_PASSIVE = SK.CLASS_PASSIVE || {};
    SK.TB = SK.TB || {};
    byProduct = {}; byId = {};
    heroList().forEach(function (h, i) {
      byProduct[h.productId] = h; byId[h.id] = h;
      registerOne(h, i + 1);
    });
    SK.DLC.loaded = true;
    SK.DLC.ready = true;
  }

  function load() {
    if (loading) return loading;
    loading = fetch(DATA_URL, { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (json) {
        data = json || { heroes: [] };
        register();
        syncPill();
        return true;
      })
      .catch(function (e) {
        console.warn('특전 영웅 데이터를 불러오지 못했습니다.', e);
        SK.DLC.loadError = String((e && e.message) || e);
        return false;
      });
    return loading;
  }
  /* 본편 ensureData 가 장수 명부를 새로 세운 뒤에도 특전 영웅의 클래스·필살기가 남도록
     한 번 더 등록한다 (등록은 같은 값으로 덮어쓰는 멱등 동작). */
  function ensureRegistered() {
    if (!data) return load().then(function (ok) { if (ok) register(); return ok; });
    if (!SK.DLC.loaded) register();
    return Promise.resolve(true);
  }

  /* ─────────────────────────── 로스터 합류 ─────────────────────────── */
  function capitalId() {
    var s = SK.state;
    if (!s || !s.cities) return null;
    var cap = s.playerCapital;
    if (cap && s.cities[cap] && s.cities[cap].owner === s.playerFaction) return cap;
    var ids = Object.keys(s.cities);
    for (var i = 0; i < ids.length; i++) {
      if (s.cities[ids[i]].owner === s.playerFaction) return ids[i];
    }
    return null;
  }
  function findHero(id) {
    var s = SK.state;
    if (!s) return null;
    return (s.heroes || []).find(function (h) {
      return h && (h.dlcId === id || h.uid === 'dlc' + String(id).replace('dlc_', '') || h.uid === 'dlc_' + id);
    }) || null;
  }
  function makeDlcHero(h, cityId) {
    var lv = 5;                       // S급 기본 레벨 (SK.TIER_LV.S)
    return {
      uid: 'dlc' + String(h.id).replace('dlc_', ''), baseId: 'dlc', genId: h.genId, name: h.name, hanja: '',
      cls: h.cls, portrait: h.portrait, unit: unitPathOf(h),
      lv: lv, wu: h.stats.war, ji: h.stats.intel, tong: h.stats.leadership,
      pol: h.stats.politics, cha: h.stats.charm, loyal: 100,
      tier: h.tier || 'S', skillName: (h.ultimate && h.ultimate.n) || '',
      hp: SK.maxHpOf ? SK.maxHpOf(h.cls, lv) : 100,
      mp: SK.maxMpOf ? SK.maxMpOf(h.cls, lv) : 30,
      city: cityId, generic: true, exp: 0, tierLv: 0, equip: {}, actedThisMonth: false,
      dlc: true, dlcId: h.id, productId: h.productId,
    };
  }
  function join(id, opts) {
    var h = heroOf(id);
    if (!h || !SK.state) return null;
    var have = findHero(id);
    if (have) return have;
    var city = capitalId();
    if (!city) return null;
    var hero = makeDlcHero(h, city);
    var added = SK.addHero ? SK.addHero(SK.state, hero) : (SK.state.heroes.push(hero), hero);
    if (!added) return findHero(id);
    try { SK.save(); } catch (e) { /* ignore */ }
    if (!(opts && opts.silent)) {
      var cn = (SK.CITY[city] || {}).name || '본성';
      SK.toast(h.name + ' — ' + cn + '에 합류했습니다. 출진 편성에서 바로 쓸 수 있습니다.');
    }
    return added;
  }
  function leave(id, opts) {
    var h = findHero(id);
    if (!h || !SK.state) return false;
    var s = SK.state;
    var marching = (s.marches || []).some(function (m) {
      return (m.units || []).some(function (u) { return u && u.uid === h.uid; });
    });
    if (marching) {
      if (!(opts && opts.silent)) SK.toast(h.name + ' — 행군 중이라 지금은 잠글 수 없습니다. 행군이 끝난 뒤 다시 시도하세요.');
      return false;
    }
    s.heroes = (s.heroes || []).filter(function (x) { return x !== h && x.uid !== h.uid; });
    // 시설 배속·태수 자리에서도 내린다
    Object.keys(s.cities || {}).forEach(function (cid) {
      var cs = s.cities[cid];
      if (!cs) return;
      if (cs.governor === h.uid) cs.governor = null;
      if (cs.advisor === h.uid) cs.advisor = null;
      (cs.slots || []).forEach(function (sl) { if (sl && sl.uid === h.uid) sl.uid = null; });
    });
    try { SK.save(); } catch (e) { /* ignore */ }
    if (!(opts && opts.silent)) SK.toast(h.name + ' — 로스터에서 빠졌습니다.');
    return true;
  }
  /* ══════════════════════════════════════════════════════════════════
     v6.56 — ✨ 참전 여부 선택 (사용자 요청)
     "내가 결제한 장수들에서 참전시킬건지 묻는게 있음 좋겠어. 무조건 합류시키니까 이상함"
     · 예전: 해금된 특전 영웅을 지도에 들어올 때마다 조용히 전부 본성에 꿰어 넣었다.
     · 지금: 세이브마다 한 번 '이번 판에 누구를 참전시킬까'를 묻는다(s.dlcJoin.excluded).
       고른 뒤에는 ensureRoster 가 그 목록대로만 합류시키고, 제외한 영웅은 다시 넣지 않는다.
       상점 『특전 영웅』 탭의 [이번 판 참전 고르기]로 언제든 바꿀 수 있다.
     ══════════════════════════════════════════════════════════════════ */
  var joinAsked = false;
  function joinDecision(s) {
    s = s || SK.state;
    if (!s) return null;
    if (!s.dlcJoin || typeof s.dlcJoin !== 'object') return null;
    if (!Array.isArray(s.dlcJoin.excluded)) s.dlcJoin.excluded = [];
    return s.dlcJoin;
  }
  function isExcluded(id) {
    var d = joinDecision();
    return !!(d && d.excluded.indexOf(id) >= 0);
  }
  /* 지금 이 기기에서 해금된(=보유한) 특전 영웅 */
  function ownedHeroes() {
    /* 상점과 같은 기준(isUnlocked)으로 본다 — 관리자 모드에서는 전원 보유로 보인다 */
    var out = [];
    heroList().forEach(function (h) { if (isUnlocked(h.productId)) out.push(h); });
    return out;
  }
  SK.dlcOwnedHeroes = function () { return ownedHeroes().map(function (h) { return h.id; }); };

  function openJoinPicker(opts) {   /* opts.first = 새 판 첫 안내 */
    var list = ownedHeroes();
    if (!list.length) {
      if (!(opts && opts.quiet) && SK.toast) SK.toast('해금한 특전 영웅이 없습니다.');
      return null;
    }
    if (!SK.modal) return null;
    var d = joinDecision();
    var pick = {};
    /* v6.91 — 아직 참전을 정하지 않은 판은 **아무도 선택되지 않은 상태**로 연다.
       (예전에는 전원 선택으로 열려 [참전 확정]만 누르면 전원이 합류했다 — 제보)
       이미 정한 판은 그 결정을 그대로 보여 준다. */
    list.forEach(function (h) { pick[h.id] = d ? d.excluded.indexOf(h.id) < 0 : false; });
    function rowHtml(h) {
      var cd = (SK.CLASSES && SK.CLASSES[h.cls]) || {};
      return '<button type="button" class="dlc-jp-row' + (pick[h.id] ? ' on' : '') + '" data-jp="' + h.id + '">' +
        '<img src="' + SK.ptSrc(h.portrait) + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'">' +
        '<b>' + esc(h.name) + '</b>' +
        '<span>' + esc(cd.name || h.cls || '') + ' · ' + esc(h.tier || 'S') + '급</span>' +
        '<em>' + (pick[h.id] ? '참전' : '제외') + '</em></button>';
    }
    var m = SK.modal({
      kicker: '✨ 이세계 특전 영웅',
      title: (opts && opts.first) ? '이번 판에 참전시킬까요' : '이번 판 참전 장수',
      wide: true, dark: true, cls: 'dlc-joinpick-modal',
      body: '<div class="dlc-joinpick">' +
        '<p class="dlc-jp-note">해금한 특전 영웅 <b>' + list.length + '명</b>입니다. 이번 판 로스터에 <b>참전시킬 영웅</b>을 직접 누러 고르세요.' +
        ' <b>아무도 고르지 않으면 이번 판에는 아무도 합류하지 않습니다.</b> 제외한 영웅은 본성에 들어오지 않으며, 상점 [특전 영웅] 탭에서 언제든 바꿀 수 있습니다.</p>' +
        '<div class="dlc-jp-list">' + list.map(rowHtml).join('') + '</div>' +
        '<p class="dlc-jp-sum"></p>' +
      '</div>',
      actions: [
        { label: '모두 참전', onClick: function () {
            list.forEach(function (h) { pick[h.id] = true; });
            apply();
          } },
        { label: '모두 제외', onClick: function () {
            list.forEach(function (h) { pick[h.id] = false; });
            apply();
          } },
        { label: '참전 확정', primary: true, onClick: apply },
      ],
    });
    if (!m || !m.el) return m;
    function sync() {
      var n = 0;
      m.el.querySelectorAll('.dlc-jp-row').forEach(function (b) {
        var on = !!pick[b.getAttribute('data-jp')];
        b.classList.toggle('on', on);
        var em = b.querySelector('em');
        if (em) em.textContent = on ? '참전' : '제외';
        if (on) n += 1;
      });
      var sum = m.el.querySelector('.dlc-jp-sum');
      if (sum) sum.innerHTML = '참전 <b>' + n + '</b>명 · 제외 ' + (list.length - n) + '명';
    }
    m.el.querySelectorAll('.dlc-jp-row').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-jp');
        pick[id] = !pick[id];
        sync();
      };
    });
    function apply() {
      var s = SK.state;
      if (!s) return;
      var excluded = list.filter(function (h) { return !pick[h.id]; }).map(function (h) { return h.id; });
      s.dlcJoin = { at: s.turn || 1, decided: true, excluded: excluded };
      /* 제외한 영웅은 로스터에서 빼고, 참전시킨 영웅만 합류시킨다 */
      excluded.forEach(function (id) { try { leave(id, { silent: true }); } catch (e) { /* ignore */ } });
      var n = 0;
      list.forEach(function (h) {
        if (pick[h.id] && !findHero(h.id) && join(h.id, { silent: true })) n += 1;
      });
      try { SK.save(); } catch (e) { /* ignore */ }
      if (SK.refreshHud) { try { SK.refreshHud(); } catch (e) { /* ignore */ } }
      if (SK.toast) SK.toast('✨ 참전 ' + (list.length - excluded.length) + '명 · 제외 ' + excluded.length + '명' + (n ? ' — ' + n + '명 합류' : ''));
      if (m && m.close) m.close();
      syncPill();
    }
    sync();
    return m;
  }
  SK.dlcJoinPicker = openJoinPicker;
  SK.dlcJoinDecided = function () { return !!joinDecision(); };
  /* 참전 선택 창을 '지금 띄워도 되는 순간'에만 띄운다.
     전투·다른 창 위에 끼어들면 출진 흐름을 끊는다(겹침·방해) → 지도가 한가할 때까지 몇 번 미룬다. */
  function joinPromptIdleOk() {
    if (!SK.state || joinDecision() || !ownedHeroes().length) return false;
    /* v6.91 — v6.56은 3개월차 이후엔 묻지 않았는데, 그러면 참전 결정을 안 한 판에서
       유료 장수를 쓸 방법이 없었다(그 대신 예전 코드가 몰래 전원 합류시켰다).
       이제 기다리는 창·전투만 피하면 언제든 한 번 묻는다(같은 세션에서 반복하지는 않는다). */
    if (SK.battleLive && SK.battleLive()) return false;
    if (document.querySelector('#screen-battle.active')) return false;
    if (document.querySelector('#modal-root .modal-layer')) return false;
    var map = document.getElementById('screen-map');
    return !!(map && map.classList.contains('active'));
  }
  function tryJoinPrompt(tries) {
    tries = tries || 0;
    if (joinDecision() || !ownedHeroes().length) return;
    if (!joinPromptIdleOk()) {
      if (tries < 10) setTimeout(function () { try { tryJoinPrompt(tries + 1); } catch (e) { /* ignore */ } }, 2600);
      else joinAsked = false;      /* 이번엔 접고 다음 지도 진입에서 다시 */
      return;
    }
    /* 한 번 더 한가한지 보고 연다 — 출진·전투 전환의 찰나에 끼어들지 않게 */
    setTimeout(function () {
      try {
        if (joinPromptIdleOk()) openJoinPicker({ first: true });
        else tryJoinPrompt(tries + 1);
      } catch (e) { /* ignore */ }
    }, 1400);
  }
  SK.dlcTryJoinPrompt = tryJoinPrompt;

  /* 해금된 특전 영웅은 참전 결정(이번 판)에 따라 본성 로스터에 있다. */
  function ensureRoster(opts) {
    if (!SK.state || !heroList().length) return 0;
    /* v6.91 — 제보: 참전 선택을 한 번도 하지 않은 판이 3개월을 넘기면 예전 코드가
       임의로 {decided:true, excluded:[]}(=전원 참전)를 확정해, 유저가 배치(참전 선택)도
       하지 않은 유료 장수를 본성에 자동 합류시켰다.
       → 이제 유저가 [참전 확정]으로 직접 고른 장수만 합류한다. 결정이 없으면 아무도 넣지 않는다.
         (이미 합류해 있는 장수는 건드리지 않는다 — 결제한 장수가 갑자기 사라지면 안 되기 때문) */
    if (!joinDecision()) return 0;
    var n = 0;
    readUnlocked().forEach(function (pid) {
      var h = byProduct[pid];
      if (!h || isExcluded(h.id) || findHero(h.id)) return;
      if (join(h.id, { silent: true })) n += 1;
    });
    if (n && !(opts && opts.silent)) SK.toast('특전 영웅 ' + n + '명이 본성에 합류해 있습니다.');
    return n;
  }

  /* ─────────────────────────── 해금 / 잠금 ─────────────────────────── */
  function unlock(productId, opts) {
    var h = byProduct[productId];
    if (!h) return false;
    writeUnlocked(readUnlocked().concat([String(productId)]));
    /* v6.56 — 구매·해금만으로 로스터에 밀어 넣지 않는다.
       이번 판 참전 여부를 이미 정했고 제외하지 않은 영웅만 합류한다.
       (아직 안 정했으면 지도로 돌아올 때 [이번 판에 참전시킬까요] 창에서 고른다) */
    var dec = joinDecision();
    if (dec && !isExcluded(h.id)) join(h.id, { silent: !!(opts && opts.silent) });
    syncPill();
    if (SK.refreshHud) { try { SK.refreshHud(); } catch (e) { /* ignore */ } }
    return true;
  }
  function lock(productId, opts) {
    var h = byProduct[productId];
    if (!h) return false;
    if (!leave(h.id, opts)) return false;
    writeUnlocked(readUnlocked().filter(function (p) { return p !== String(productId); }));
    syncPill();
    if (SK.refreshHud) { try { SK.refreshHud(); } catch (e) { /* ignore */ } }
    return true;
  }

  /* ─────────────────────────── 편의·후원 상품 해금 ───────────────────────────
     결제·해금 기록은 특전 영웅과 같은 localStorage 배열(unlockedDlc)에 상품 ID로 쌓는다.
     · 패스: 해금 즉시 지도·성 화면 버튼이 나타난다.
     · 응원 팩: 해금 즉시 뱃지 + 초기 지원(세력당 1회, s.supGrant 가드). */
  /* v7.09 — 만료 3일 전이면 로비(표지·지도)에서 하루 1회 알린다 */
  function syncLordBanner() {
    var d = lordDaysLeft();
    if (!d || d > 3) return false;
    var today = new Date(); var key = 'lordWarnDay';
    var tag = today.getFullYear() + '-' + (today.getMonth() + 1) + '-' + today.getDate();
    var seen = '';
    try { seen = localStorage.getItem(key) || ''; } catch (e) { /* ignore */ }
    if (seen === tag) return false;
    try { localStorage.setItem(key, tag); } catch (e) { /* ignore */ }
    if (SK.toast) SK.toast('⏳ 군주 패스가 ' + d + '일 뒤에 끝납니다 — 상점에서 30일 연장을 확인하세요.');
    return true;
  }
  function goodsOwned(g) { return isUnlocked(g.productId); }
  function grantGoods(pid, opts) {
    var g = goodsOf(pid);
    if (!g) return false;
    if (g.kind === 'supporter' && isUnlocked(g.productId)) return false;   /* 계정당 1회 */
    writeUnlocked(readUnlocked().concat([String(g.productId)]));
    if (g.kind === 'pass') {
      syncAutoPill();
      /* v6.53 — 상품마다 해금 뒤 할 일이 다르다 (g.after). 없으면 예전 문구 그대로. */
      if (SK.toast && !(opts && opts.silent)) {
        SK.toast('『' + g.name + '』 해금 — ' + (g.after || '지도·성 화면의 [⚡ 전체 자동 내정]을 쓰세요.'));
      }
    } else if (g.kind === 'pack') {
      /* v6.55 — 한국 패키지: 구매한 계정에만 시나리오 화면의 [한반도 대난투] 카드가 열린다 */
      if (SK.paintScenarioList) { try { SK.paintScenarioList(); } catch (e) { /* ignore */ } }
      if (SK.toast && !(opts && opts.silent)) SK.toast('『' + g.name + '』 해금 — [새로 시작] → [한반도 대난투]에서 한국 세력을 고르세요.');
    } else if (g.kind === 'strategist') {
      /* v7.33 — 여군사 단품: 이 한 명만 열린다 (기본 무료는 참모 덕순 한 명) */
      if (SK.stratPaintEntry) { try { SK.stratPaintEntry(); } catch (e) { /* ignore */ } }
      if (SK.toast && !(opts && opts.silent)) SK.toast('『' + g.name + '』 해금 — 성 화면 [🌸 여군사]에서 참모로 앉히세요.');
    } else if (g.kind === 'lord_pass') {
      lordGrant();
      if (SK.syncAutoPill) { try { SK.syncAutoPill(); } catch (e) { /* ignore */ } }
      syncLordBanner();
      if (SK.toast && !(opts && opts.silent)) {
        SK.toast('『' + g.name + '』 시작 — 30일 동안 자동 내정·고속 배속·슬롯 2번이 열립니다 (남은 ' + lordDaysLeft() + '일).');
      }
    } else if (g.kind === 'hero_pack') {
      /* 특전 영웅 묶음 — 각 영웅 상품을 하나씩 해금한다(이미 산 영웅은 그대로) */
      var got = 0;
      (g.heroes || []).forEach(function (hid) {
        var h = heroOf(hid);
        if (h && !isUnlocked(h.productId)) { unlock(h.productId, { silent: true }); got += 1; }
      });
      if (SK.paintScenarioList) { try { SK.paintScenarioList(); } catch (e) { /* ignore */ } }
      if (SK.toast && !(opts && opts.silent)) {
        SK.toast('『' + g.name + '』 해금 — 특전 영웅 ' + got + '명이 본성에 합류했습니다.');
      }
    } else if (g.kind === 'strategist_pass') {
      /* v7.33 — 여군사 패스 — 여군사 12인 전원 해금 (strategists_v653.js 가 이 상품 ID를 함께 본다) */
      if (SK.stratPaintEntry) { try { SK.stratPaintEntry(); } catch (e) { /* ignore */ } }
      if (SK.toast && !(opts && opts.silent)) SK.toast('『' + g.name + '』 해금 — 여군사 12명을 임명할 수 있습니다.');
    } else if (g.kind === 'starter') {
      /* 첫 구매 입문 팩 — S급 보물 1개만 */
      var sr = SK.grantStarterTreasure ? SK.grantStarterTreasure() : null;
      if (SK.toast && !(opts && opts.silent)) {
        SK.toast(sr ? ('『' + g.name + '』 — S급 보물 「' + sr.name + '」 지급!') : '『' + g.name + '』 — 보물은 지도로 돌아오면 지급됩니다.');
      }
    } else if (g.kind === 'save_slot') {
      /* v6.12 — 세이브 슬롯 상품: 슬롯만 열고 다른 보상은 없다 */
      if (SK.toast && !(opts && opts.silent)) SK.toast('『' + g.name + '』 해금 — 세이브·불러오기 창에서 바로 쓸 수 있습니다.');
    } else {
      if (SK.state) SK.state.supporter = true;
      ensureSupporter({ silent: !!(opts && opts.silent) });
      if (SK.toast && !(opts && opts.silent)) SK.toast('『' + g.name + '』 후원 감사합니다!');
    }
    if (SK.refreshHud) { try { SK.refreshHud(); } catch (e) { /* ignore */ } }
    if (SK.save) { try { SK.save(); } catch (e) { /* ignore */ } }
    return true;
  }
  /* 웹 테스트 해금을 끌 때 — 패스는 버튼을 숨기고, 응원 팩은 뱃지만 걷는다.
     (이미 지급한 금·군량·보물은 되돌리지 않는다) */
  function revokeGoods(pid, opts) {
    var g = goodsOf(pid);
    if (!g) return false;
    writeUnlocked(readUnlocked().filter(function (p) { return p !== String(g.productId); }));
    if (g.kind === 'lord_pass') {
      lordClear();
      if (SK.syncAutoPill) { try { SK.syncAutoPill(); } catch (e) { /* ignore */ } }
      syncLordBanner();
      if (SK.toast && !(opts && opts.silent)) SK.toast('테스트 해금을 껐습니다 — 30일 패스 혜택이 끝났습니다(슬롯 2번 저장은 그대로).');
      return true;
    }
    if (g.kind === 'pass') {
      syncAutoPill();
      if (SK.toast && !(opts && opts.silent)) SK.toast('테스트 해금을 껐습니다 — 전체 자동 내정 버튼이 숨겨집니다.');
    } else if (g.kind === 'pack') {
      if (SK.paintScenarioList) { try { SK.paintScenarioList(); } catch (e) { /* ignore */ } }
      if (SK.toast && !(opts && opts.silent)) SK.toast('테스트 해금을 껐습니다 — [한반도 대난투] 캠페인이 다시 잠깁니다.');
    } else if (g.kind === 'strategist') {
      if (SK.stratPaintEntry) { try { SK.stratPaintEntry(); } catch (e) { /* ignore */ } }
      if (SK.toast && !(opts && opts.silent)) SK.toast('테스트 해금을 껐습니다 — 이 여군사는 다시 잠깁니다.');
    } else if (g.kind === 'save_slot') {
      if (SK.toast && !(opts && opts.silent)) SK.toast('테스트 해금을 껐습니다 — 이 슬롯은 다시 잠깁니다. (이미 저장한 데이터는 그대로 남습니다)');
    } else {
      /* 지급 기록(s.supGrant)은 지우지 않는다 — 테스트로 꺼다 켜도 같은 세력에 두 번 지급되지 않게 */
      if (SK.state) SK.state.supporter = false;
      if (SK.refreshHud) { try { SK.refreshHud(); } catch (e) { /* ignore */ } }
      if (SK.toast && !(opts && opts.silent)) SK.toast('테스트 해금을 껐습니다 — 후원자 뱃지가 사라집니다. (이미 받은 지원은 남습니다)');
    }
    if (SK.save) { try { SK.save(); } catch (e) { /* ignore */ } }
    return true;
  }

  /* ─────── v6.55 — grantKoreaFree 폐기 (중원 천통 자동 무료 해금 → 유료 전용) ───────
     · 2026-12-01 v6.44 의 '중원 천통 시 자동 무료 해금'을 2026-12-05 사용자 확정으로 거둔다.
     · 이 함수는 옛 호출 자리(js/app.js triggerBoss·checkUnification·지도 진입)가 남아 있어도
       아무것도 해금하지 않도록 **비워 둔다**. 실제 해금은 상점의 pack_korea 구매·해금뿐이다.
     · 기본판의 '중원 통일 → 한국 보스 침공' 무료 엔드 콘텐츠는 그대로다(잠그지 않는다). */
  function grantKoreaFree(opts) {
    return false;
  }

  /* 응원 팩 초기 지원 — 현재 세력에 아직 안 받았을 때만 (새 게임 포함) */
  var supportPending = false;
  function ensureSupporter(opts) {
    if (!isUnlocked('pack_supporter_once')) {
      if (SK.state && SK.state.supporter) SK.state.supporter = false;
      return 0;
    }
    if (!SK.state) return 0;
    if (SK.state.supporter && SK.state.supGrant) return 0;
    if (supportPending) return 0;
    var doIt = function () {
      supportPending = false;
      if (!SK.state) return 0;
      SK.state.supporter = true;
      if (SK.state.supGrant) return 0;
      var r = SK.grantSupporterSupport ? SK.grantSupporterSupport() : null;
      if (SK.refreshHud) { try { SK.refreshHud(); } catch (e) { /* ignore */ } }
      if (r && !(opts && opts.silent)) {
        SK.toast('응원 팩 — ' + r.city + '에 금 +' + r.gold.toLocaleString('ko-KR') + ' · 군량 +' + r.food.toLocaleString('ko-KR')
          + (r.treasure ? ' · 「' + r.treasure.name + '」' : '') + ' 지급. 후원 감사합니다!');
      }
      if (SK.save) { try { SK.save(); } catch (e) { /* ignore */ } }
      return r ? 1 : 0;
    };
    if (SK.TREASURES && SK.TREASURES.length) return doIt();
    supportPending = true;
    if (SK.ensureData) {
      Promise.resolve(SK.ensureData()).then(doIt).catch(function () { supportPending = false; doIt(); });
      return 0;
    }
    return doIt();
  }

  /* ──────────────────── Google Play Billing 연결점 (v6.55 정리) ────────────────────
     결제 통로가 둘이다. 이 어댑터 하나로 둘을 같은 모양으로 다룬다.
       ① 안드로이드 WebView  : window.AndroidBilling.purchase(productId) → 끝나면 SK.DlcBilling.onPurchaseSuccess/Fail
       ② TWA(Digital Goods)  : navigator.getDigitalGoodsService('https://play.google.com/billing')
                                → listPurchases() 로 복원, getDetails() 로 가격/제목 확인
                                (결제 창은 PaymentRequest API — SK.DlcBilling.purchase 가 지원할 때만 연다)
     웹에는 결제 수단이 없으므로 purchase() 는 'unavailable' 을 돌려주고 상점이 안내한다.
     네이티브·TWA 어느 쪽이든 결제가 끝나면 onPurchaseSuccess(productId) 를 부르면 해금된다. */
  function bridge() {
    var b = window.AndroidBilling || window.SKAndroidBilling || window.SK_ANDROID_BILLING;
    return b && typeof b.purchase === 'function' ? b : null;
  }
  var dg = { key: 'https://play.google.com/billing', promise: null, service: null, error: null };
  function digitalGoods() {
    if (typeof navigator === 'undefined' || typeof navigator.getDigitalGoodsService !== 'function') return null;
    if (dg.service) return dg.service;
    if (dg.promise) return null;
    try {
      dg.promise = Promise.resolve(navigator.getDigitalGoodsService(dg.key)).then(function (svc) {
        dg.service = svc || null;
        return dg.service;
      }).catch(function (e) {
        dg.error = String((e && e.message) || e);
        dg.service = null;
        return null;
      });
    } catch (e) { dg.error = String((e && e.message) || e); dg.promise = null; }
    return null;
  }
  function channel() {
    if (bridge()) return 'android';
    if (dg.service) return 'twa';
    if (dg.promise) return 'twa';
    if (typeof navigator !== 'undefined' && typeof navigator.getDigitalGoodsService === 'function') return 'twa';
    return null;
  }
  var Billing = {
    /* ── 결제 통로 ── top/ready/detect/restore 는 네이티브와 화면이 함께 쓰는 공개 인터페이스다 ── */
    detect: function () { return channel(); },
    available: function () { return !!channel(); },
    top: function () { return channel(); },
    /* TWA 는 Digital Goods 서비스를 비동기로 연다 — 처음 한 번만 부르면 된다(웹에서는 null) */
    ready: function () {
      digitalGoods();
      return Promise.resolve(true);
    },
    /* 상점에 올라간 모든 상품 ID — 특전 영웅 30 + 편의·후원 + 여군사 단품 10
       (v6.55 — 한국 패키지가 판매 상품으로 돌아왔다 → 상점·결제 목록에 포함) */
    products: function () {
      return heroList().map(function (h) { return h.productId; })
        .concat(allGoods().map(function (g) { return g.productId; }));
    },
    kindOf: function (productId) {
      if (byProduct[productId]) return 'hero';
      var g = goodsOf(productId);
      return g ? g.kind : null;
    },
    priceLabel: function (productId) {
      var h = byProduct[productId];
      var g = goodsOf(productId);
      var p = (h && h.price) || (g && g.price) || (data && data.priceKRW) || 2900;
      return p.toLocaleString('ko-KR') + '원';
    },
    isPurchased: function (productId) { return isUnlocked(productId); },
    isPaid: isPaid,
    paidList: readPaid,
    /* 결제 요청 — 네이티브 브리지 → TWA(PaymentRequest) → 'unavailable' 순으로 시도한다.
       성공·실패는 onPurchaseSuccess/Fail 로 돌아온다(네이티브가 부른다). */
    purchase: function (productId) {
      var h = byProduct[productId];
      var g = goodsOf(productId);
      if (!h && !g) return 'unknown';
      if (isUnlocked(productId) && !(g && g.kind === 'lord_pass')) {
        if (h) unlock(productId);
        return 'already';
      }
      var b = bridge();
      if (b) {
        try {
          b.purchase(productId);
          if (SK.toast) SK.toast('결제 창을 엽니다 — ' + (h ? h.name : g.name));
          return 'pending';
        } catch (e) {
          console.warn('Billing bridge 실패', e);
          return 'error';
        }
      }
      /* v7.36 — Play Billing 브리지(AndroidBilling)도, 이미 열린 Digital Goods 서비스도 없으면
         결제를 시도하지 않고 'unavailable' 로 돌려보낸다. 화면은 '정식 결제 연동 중' 안내만 띄운다. */
      if (!dg.service) return 'unavailable';
      /* TWA — Digital Goods + PaymentRequest.
         v6.67 — 실기 방어: ① Digital Goods 서비스는 비동기로 열리므로 **열린 뒤에** 결제 창을 연다
         ② canMakePayment() 통과 시 PaymentRequest.show() 를 실제로 띄우고, 결제 응답이 오면
            complete('success') + onPurchaseSuccess 로 해금한다 ③ 취소·실패·미지원은 모두
            onPurchaseFail 로 돌아와 화면이 '결제 중…'에 멈추지 않는다.
         ※ Play 정책상 실서비스에서는 구매 토큰을 서버(Play Developer API)에서 검증해야 한다.
            지금은 서버가 없는 웹게임이라 클라이언트 해금으로 두고, 래퍼(AndroidBilling)가 있으면 그쪽을 쓴다. */
      if (typeof window === 'undefined' || typeof window.PaymentRequest !== 'function'
        || typeof navigator === 'undefined' || typeof navigator.getDigitalGoodsService !== 'function') {
        return 'unavailable';
      }
      if (SK.toast) SK.toast('Play 결제 창을 여는 중 — ' + (h ? h.name : g.name));
      var openTwa = function () {
        if (!dg.service) { Billing.onPurchaseFail(productId, 'Play 결제를 쓸 수 없는 환경입니다'); return; }
        try {
          var req = new window.PaymentRequest([{ supportedMethods: dg.key, data: { sku: productId } }],
            { total: { label: (h ? h.name : g.name), amount: { currency: 'KRW', value: String((h && h.price) || (g && g.price) || 2900) } } });
          Promise.resolve(req.canMakePayment()).then(function (can) {
            if (!can) { Billing.onPurchaseFail(productId, '이 기기에서 Play 결제를 쓸 수 없습니다'); return; }
            var p = req.show();
            if (!p || typeof p.then !== 'function') { Billing.onPurchaseFail(productId, '결제 창을 열지 못했습니다'); return; }
            p.then(function (resp) {
              try {
                /* 구매 토큰은 resp.details.purchaseToken (검증은 서버 몫) */
                if (resp && resp.complete) resp.complete('success');
              } catch (e) { /* complete 실패는 해금을 막지 않는다 */ }
              Billing.onPurchaseSuccess(productId);
            }).catch(function (e) {
              Billing.onPurchaseFail(productId, (e && e.name === 'AbortError') ? '결제를 취소했습니다' : '결제가 끝나지 않았습니다');
            });
          }).catch(function () { Billing.onPurchaseFail(productId, '이 기기에서 Play 결제를 쓸 수 없습니다'); });
        } catch (e) {
          console.warn('TWA 결제 요청 실패', e);
          Billing.onPurchaseFail(productId, '결제 요청을 만들지 못했습니다');
        }
      };
      if (dg.service) openTwa();
      else if (dg.promise) { dg.promise.then(function () { openTwa(); }); }
      else {
        digitalGoods();
        if (dg.promise) dg.promise.then(function () { openTwa(); });
        else Billing.onPurchaseFail(productId, 'Play 결제를 쓸 수 없는 환경입니다');
      }
      return 'pending';
    },
    /* 구매 복원 — 앱을 지웠다 깖거나 기기를 바꿨을 때 Play 기록에서 해금을 다시 채운다.
       · 네이티브는 AndroidBilling.restore()(또는 listPurchases) 가 있으면 그것을 부르고,
         결과는 네이티브가 onRestored([productId...]) 로 돌려준다.
       · TWA 는 Digital Goods 의 listPurchases() 를 읽어 여기서 바로 해금한다. */
    restore: function () {
      var b = bridge();
      if (b && typeof b.restore === 'function') {
        try { b.restore(); return Promise.resolve('native'); } catch (e) { return Promise.resolve('error'); }
      }
      digitalGoods();
      if (!dg.service && dg.promise) return dg.promise.then(function () { return Billing.restore(); });
      if (!dg.service || typeof dg.service.listPurchases !== 'function') return Promise.resolve('unavailable');
      return Promise.resolve(dg.service.listPurchases()).then(function (purchases) {
        var ids = (purchases || []).map(function (p) { return p && p.itemId; }).filter(Boolean);
        Billing.onRestored(ids);
        return ids;
      }).catch(function () { return 'error'; });
    },
    /* 복원 결과(상품 ID 배열)를 해금으로 반영한다 — 네이티브·TWA 공통 */
    onRestored: function (ids) {
      var n = 0;
      (ids || []).forEach(function (pid) {
        var h = byProduct[pid];
        if (h) { if (!isUnlocked(pid)) { unlock(pid, { silent: true }); n += 1; } return; }
        if (goodsOf(pid) && !isUnlocked(pid)) { if (grantGoods(pid, { silent: true })) n += 1; }
      });
      if (n && SK.toast) SK.toast('구매 복원 — ' + n + '개 상품을 다시 복구했습니다.');
      return n;
    },
    onPurchaseSuccess: function (productId) {
      markPaid(productId);   /* v7.09 — 실제 결제 기록 (무료 쿠폰 지급과 구분) */
      var h = byProduct[productId];
      if (h) {
        unlock(productId, { silent: true });
        if (SK.toast) SK.toast('『' + h.name + '』 해금 완료 — 본성 로스터에 합류했습니다.');
        if (SK.sfx) { try { SK.sfx.play('victory'); } catch (e) { /* ignore */ } }
        return true;
      }
      var g = goodsOf(productId);
      if (g) {
        if (g.kind === 'hero_pack') (g.heroes || []).forEach(function (hid) { var hh = heroOf(hid); if (hh) markPaid(hh.productId); });
        var ok = grantGoods(productId, { silent: true });
        if (SK.toast) SK.toast(ok ? ('『' + g.name + '』 구매 완료' + (g.after ? ' — ' + g.after : ' — 감사합니다!')) : '『' + g.name + '』' + (SK.josaPart ? SK.josaPart(g.name, 'eun') : '은(는)') + ' 계정당 1회만 살 수 있습니다.');
        if (ok && SK.sfx) { try { SK.sfx.play('victory'); } catch (e) { /* ignore */ } }
        return ok;
      }
      return false;
    },
    onPurchaseFail: function (productId, reason) {
      var h = byProduct[productId];
      var g = goodsOf(productId);
      if (SK.toast) SK.toast(((h && h.name) || (g && g.name) || '상품') + ' 결제가 취소되었거나 실패했습니다' + (reason ? ' — ' + reason : ''));
      return false;
    },
  };
  SK.DlcBilling = Billing;

  /* ─────────────────────────── 상점 UI ─────────────────────────── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function statChips(h) {
    var s = h.stats || {};
    return '<div class="dlc-stats">' +
      '<span>통 <b>' + s.leadership + '</b></span>' +
      '<span>무 <b>' + s.war + '</b></span>' +
      '<span>지 <b>' + s.intel + '</b></span>' +
      '<span>정 <b>' + s.politics + '</b></span>' +
      '<span>매 <b>' + s.charm + '</b></span></div>';
  }
  function cardHTML(h) {
    var owned = isUnlocked(h.productId);
    var u = h.ultimate || {};
    var price = (h.price || 2900).toLocaleString('ko-KR');
    return '<div class="dlc-card' + (owned ? ' owned' : '') + '" data-id="' + h.id + '">' +
      '<div class="dlc-port tf tier-' + (h.tier || 'S') + '"><img src="' + SK.ptSrc(h.portrait) + '" alt="' + esc(h.name) + '"></div>' +
      '<div class="dlc-body">' +
        '<div class="dlc-top"><b class="dlc-name">' + esc(h.name) + '</b>' +
          '<em class="dlc-tier">' + (h.tier || 'S') + '</em>' +
          '<em class="dlc-job">' + esc(h.title) + '</em>' +
          (owned ? '<em class="dlc-own">보유</em>' : '') + '</div>' +
        '<p class="dlc-one">' + esc((h.classDef || {}).role || '') + ' · 이동 ' + ((h.classDef || {}).mov || 4) + ' · 사거리 ' + ((h.classDef || {}).rng || 1) + '</p>' +
        statChips(h) +
        '<p class="dlc-ult"><b>「' + esc(u.n || '') + '」</b> ' + esc(u.desc || '') + '</p>' +
        '<div class="dlc-acts">' +
          (owned
            ? '<button class="dlc-buy ok" data-act="detail">출진 준비 완료 · 상세</button>'
            : '<button class="dlc-buy" data-act="buy" data-prod="' + h.productId + '">' + price + '원 구매</button>') +
          /* v7.36 — 테스트 해금 스위치는 관리자 모드에서만 보인다(일반 유저에게 무료 해금 구멍을 내지 않는다) */
          (adminOn() ? '<label class="dlc-sw" title="웹 테스트용 — 이 기기에서만 해금"><input type="checkbox" data-act="test" data-prod="' + h.productId + '"' + (owned ? ' checked' : '') + '><i></i><span>테스트 해금</span></label>' : '') +
        '</div>' +
      '</div></div>';
  }
  function shopInner() {
    var d = data || {};
    var eps = epList().map(function (e) { return epShort(e.n); }).join('·');
    return '<div class="dlc-head"><b>✨ 이세계 특전 영웅 · ' + esc(eps) + '</b>' +
      '<span>묶음 없이 1인 단품 판매 — 각 ' + ((d.priceKRW || 2900).toLocaleString('ko-KR')) + '원 · 총 ' + heroList().length + '명</span>' +
      '<em>본편 주점·도감과 분리된 유료 특전 영웅입니다. 능력치는 본편 S급 최상위권과 동급이고, 고유 직업·고유 필살기·고유 외형으로만 차별화합니다.</em></div>' +
      (ownedHeroes().length ? '<button class="dlc-buy" data-act="joinpick">이번 판 참전 고르기' +
        ' <small>(' + ownedHeroes().length + '명 보유)</small></button>' : '') +
      /* v7.09 — 1탄 묶음 상품 (10명 19,900원 · 개별 29,000원) */
      (packsOf('pack_dlc_ep1_bundle') ? goodsCardHTML(packsOf('pack_dlc_ep1_bundle')) : '') +
      filterHTML() + heroCardsHTML() +
      '<p class="dlc-foot">특전 영웅 30명 완결 — 1탄(1~10) · 2탄(11~20) · 3탄(21~30). 해금한 영웅은 본성 로스터에 합류해 출진·전투·고유 필살기를 그대로 쓸 수 있습니다.</p>';
  }
  function shopBody() { return '<div class="dlc-shop">' + shopInnerHTML() + '</div>'; }

  /* ── 2번째 탭 『편의·후원』 + 3번째 탭 『여군사』 (v6.55) ──
     카드 한 장이 상품 하나. 여군사는 초상 대신 [🌸] 칸을 쓰고, 잠긴 카드에는 가격이 그대로 붙는다. */
  function goodsCardHTML(g) {
    /* v7.09 — 30일 패스는 '지금 살아 있는가'로 보여 준다(관리자 모드의 전체 보유와 별개).
       그래야 관리자 검수에서 남은 일수·연장·만료 상태를 그대로 확인할 수 있다. */
    var owned = (g.kind === 'lord_pass') ? lordActive() : isUnlocked(g.productId);
    var price = (g.price || 0).toLocaleString('ko-KR');
    var btn;
    if (owned) {
      if (g.kind === 'supporter') btn = '<button class="dlc-buy done" type="button" disabled>감사합니다!</button>';
      else if (g.kind === 'pack') btn = '<button class="dlc-buy ok" type="button" disabled>보유 중 · 한반도 대난투</button>';
      else if (g.kind === 'strategist') btn = '<button class="dlc-buy ok" type="button" disabled>보유 중 · 임명 가능</button>';
      else if (g.kind === 'hero_pack') btn = '<button class="dlc-buy ok" type="button" disabled>보유 중 · 특전 영웅 10인</button>';
      else if (g.kind === 'strategist_pass') btn = '<button class="dlc-buy ok" type="button" disabled>보유 중 · 여군사 12인</button>';
      else if (g.kind === 'starter') btn = '<button class="dlc-buy done" type="button" disabled>받았습니다!</button>';
      else if (g.kind === 'lord_pass') btn = '<button class="dlc-buy" type="button" data-act="buy" data-prod="' + g.productId + '">30일 연장 · ' + price + '원</button>';
      else if (g.productId === 'pass_ad_remove') btn = '<button class="dlc-buy ok" type="button" disabled>보유 중 · 광고 없음</button>';
      else btn = '<button class="dlc-buy ok" type="button" disabled>보유 중 · ⚡ 사용 가능</button>';
    } else {
      btn = '<button class="dlc-buy" type="button" data-act="buy" data-prod="' + g.productId + '">' + price + '원 구매</button>';
    }
    var ic = g.kind === 'strategist' && g.portrait
      ? '<div class="goods-ic strat"><img src="' + esc(g.portrait) + '" alt="" loading="lazy"></div>'
      : '<div class="goods-ic" aria-hidden="true">' + g.ic + '</div>';
    var lordDays = (g.kind === 'lord_pass' ? lordDaysLeft() : 0);
    var lordAdmin = (g.kind === 'lord_pass' && adminOn())
      ? '<button class="dlc-lord-test" type="button" data-act="lordsoon">TEST · 만료 2일 전</button>' : '';
    var lordWarn = (g.kind === 'lord_pass' && lordDays > 0 && lordDays <= 3)
      ? '<p class="goods-lord-warn">⏳ 30일 패스가 ' + lordDays + '일 뒤에 끝납니다 — 지금 연장하면 오늘부터 다시 30일입니다.</p>' : '';
    return '<div class="dlc-card goods ' + g.kind + (owned ? ' owned' : '') + '" data-prod="' + g.productId + '">' +
      ic +
      '<div class="dlc-body">' +
        '<div class="dlc-top"><b class="dlc-name">' + esc(g.name) + '</b>' +
          '<em class="dlc-job">' + esc(g.tag) + '</em>' +
          (owned ? '<em class="dlc-own">' + (g.kind === 'supporter' ? '후원 완료'
              : (g.kind === 'lord_pass' ? '남은 ' + lordDays + '일' : '보유')) + '</em>' : '') + '</div>' +
        '<p class="dlc-one">' + esc(g.one) + '</p>' +
        '<ul class="goods-list">' + g.bullets.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>' +
        lordWarn + lordAdmin +
        '<div class="dlc-acts">' + btn +
          (adminOn() ? '<label class="dlc-sw" title="관리자 테스트용 — 이 기기에서만 해금"><input type="checkbox" data-act="test" data-prod="' + g.productId + '"' + (owned ? ' checked' : '') + '><i></i><span>테스트 해금</span></label>' : '') +
        '</div>' +
        '<p class="goods-foot">' + esc(g.foot) + ' · Billing ID <code>' + esc(g.productId) + '</code></p>' +
      '</div></div>';
  }
  function lordBannerHTML() {
    var d = lordDaysLeft();
    if (!d) return '';
    if (d > 3) {
      return '<div class="dlc-lord-bar">🗡 군주 패스 사용 중 — <b>남은 ' + d + '일</b>'
        + ' <button type="button" class="dlc-lord-ext" data-act="buy" data-prod="' + LORD_PID + '">30일 연장</button></div>';
    }
    return '<div class="dlc-lord-bar warn">⏳ 군주 패스가 <b>' + d + '일</b> 뒤에 끝납니다'
      + ' — 지금 연장하면 오늘부터 다시 30일입니다.'
      + ' <button type="button" class="dlc-lord-ext" data-act="buy" data-prod="' + LORD_PID + '">30일 연장</button></div>';
  }
  function goodsInner() {
    return lordBannerHTML() +
      '<div class="dlc-head dlc-head-goods"><b>🎁 편의·후원</b>' +
      '<span>한 번 결제 · 계정에 바로 적용</span>' +
      '<em>게임을 편하게 만드는 편의 상품과 개발자를 응원하는 후원 상품입니다. 특전 영웅과 같이 Google Play Billing 상품 ID로 연결되어 있으며, 본편 밸런스(능력치·전투)는 건드리지 않습니다.</em></div>' +
      GOODS.map(goodsCardHTML).join('') +
      (adminOn()
        ? '<p class="dlc-foot">결제는 앱(안드로이드)의 Google Play 결제로 열립니다. 웹에서는 카드 아래 <b>테스트 해금</b> 스위치로 먼저 확인할 수 있습니다.</p>'
        : '<p class="dlc-foot">결제는 앱(안드로이드)의 Google Play 결제로 열립니다. <b>스토어 앱 정식 결제 연동 중입니다 (출시 후 결제 가능)</b>.</p>');
  }
  /* v7.33 — 여군사 단품 탭. 미소녀 여군사 12인(하연·서령 포함)을 한 명씩 2,200원에 팔고,
     기본 참모(아줌마 군사 덕순)는 무료라 여기에 팔지 않는다. */
  function stratInner() {
    var list = stratGoods();
    var free = (SK.STRATEGISTS || []).filter(function (s) { return s && s.free; });
    return '<div class="dlc-head dlc-head-strat"><b>🌸 여군사 단품</b>' +
      '<span>여군사 ' + list.length + '인 · 1인 단품 2,200원 · 기본 참모 ' + free.length + '인 무료</span>' +
      '<em>참모는 전장에 나가지 않고 성에서 내정·계략만 돕습니다. 한 번에 한 명만 임명할 수 있고, 기본 참모(' +
        esc(free.map(function (s) { return s.name; }).join('·')) + ')는 처음부터 무료입니다.</em></div>' +
      (packsOf('pass_strategist_pack') ? goodsCardHTML(packsOf('pass_strategist_pack')) : '') +
      list.map(goodsCardHTML).join('') +
      '<p class="dlc-foot">산 여군사는 성 화면 [🌸 여군사]에서 바로 참모로 앉힙니다. 민심·상업·정찰·수전·탐색·사기·행군·부상병·내정·화계까지 서로 다른 보너스를 줍니다.</p>';
  }

  /* 상점 탭 · 판 — 한 번에 다시 그린다 */
  var shopTab = 'hero';
  function ownedHeroN() {
    if (adminOn()) return heroList().length;   /* v6.15 — 관리자 모드는 전 상품 보유 */
    return readUnlocked().filter(function (p) { return !!byProduct[p]; }).length;
  }
  /* ── v6.10b — 탄 구분과 필터 / v6.10c — 3탄까지(전체 0/30) ───────────
     영웅마다 data 의 ep(1·2·3) 를 읽는다. ep 가 없으면 11번째부터 2탄으로 본다.
     필터 칩은 [전체 0/30] [1탄 0/10] [2탄 0/10] [3탄 0/10] 으로 보유 수를 같이 보여 준다. */
  var epFilter = 'all';
  function epList() {
    if (data && data.episodes && data.episodes.length) return data.episodes;
    return [{ n: 1, title: (data && data.episodeTitle) || '1탄', range: '1~10번' },
      { n: 2, title: '2탄 — 신화와 명장', range: '11~20번' }];
  }
  function epOf(h) {
    if (!h) return 1;
    if (h.ep) return Number(h.ep);
    return heroList().indexOf(h) >= 10 ? 2 : 1;
  }
  function epEntry(n) {
    return epList().filter(function (x) { return Number(x.n) === Number(n); })[0] || null;
  }
  function epShort(n) {
    var e = epEntry(n);
    if (!e) return String(n) + '탄';
    return String(e.title || '').split(' — ')[0] || (n + '탄');
  }
  function epTitleOf(n) {
    var e = epEntry(n);
    return e ? (e.title || epShort(n)) : (n + '탄');
  }
  function epHeroes(n) { return heroList().filter(function (h) { return epOf(h) === Number(n); }); }
  function epOwned(n) {
    if (adminOn()) return epHeroes(n).length;
    return epHeroes(n).filter(function (h) { return isUnlocked(h.productId); }).length;
  }
  function filterHTML() {
    var chip = function (key, label, own, all) {
      var on = epFilter === key;
      return '<button type="button" class="dlc-fchip' + (on ? ' on' : '') + '" data-f="' + key + '" role="tab" aria-selected="' + on + '">' +
        '<b>' + esc(label) + '</b><span>' + own + '/' + all + '</span></button>';
    };
    return '<div class="dlc-filters" role="tablist" aria-label="탄 선택">' +
      chip('all', '전체', ownedHeroN(), heroList().length) +
      epList().map(function (e) { return chip(String(e.n), epShort(e.n), epOwned(e.n), epHeroes(e.n).length); }).join('') +
      '</div>';
  }
  function heroCardsHTML() {
    if (epFilter === 'all') {
      return epList().map(function (e) {
        var list = epHeroes(e.n);
        if (!list.length) return '';
        return '<div class="dlc-ep-h"><b>' + esc(epTitleOf(e.n)) + '</b>' +
          '<span>' + esc(e.range || '') + ' · ' + epOwned(e.n) + '/' + list.length + ' 보유</span></div>' +
          list.map(cardHTML).join('');
      }).join('');
    }
    return epHeroes(Number(epFilter)).map(cardHTML).join('');
  }
  function ownedGoodsN() {
    if (adminOn()) return GOODS.length;
    return GOODS.filter(function (g) { return isUnlocked(g.productId); }).length;
  }
  function ownedStratN() {
    var list = stratList();
    if (adminOn()) return list.length;
    return list.filter(function (g) { return isUnlocked(g.productId); }).length;
  }
  function tabsHTML() {
    var tab = shopTab === 'goods' || shopTab === 'strat' ? shopTab : 'hero';
    var cls = function (k) { return 'dlc-tab' + (tab === k ? ' on' : ''); };
    var sel = function (k) { return tab === k ? 'true' : 'false'; };
    return '<div class="dlc-tabs three" role="tablist" aria-label="상점 탭">' +
      '<button type="button" class="' + cls('hero') + '" data-tab="hero" role="tab" aria-selected="' + sel('hero') + '">✨ 특전 영웅 <b>' + ownedHeroN() + '/' + heroList().length + '</b></button>' +
      '<button type="button" class="' + cls('strat') + '" data-tab="strat" role="tab" aria-selected="' + sel('strat') + '">🌸 여군사 <b>' + ownedStratN() + '/' + stratList().length + '</b></button>' +
      '<button type="button" class="' + cls('goods') + '" data-tab="goods" role="tab" aria-selected="' + sel('goods') + '">🎁 편의·후원 <b>' + ownedGoodsN() + '/' + GOODS.length + '</b></button>' +
      '</div>';
  }
  function panesHTML() {
    var tab = shopTab === 'goods' || shopTab === 'strat' ? shopTab : 'hero';
    var hide = function (k) { return tab === k ? '' : ' hidden'; };
    return '<div class="dlc-pane" data-pane="hero"' + hide('hero') + '>' + shopInner() + '</div>' +
      '<div class="dlc-pane" data-pane="strat"' + hide('strat') + '>' + stratInner() + '</div>' +
      '<div class="dlc-pane" data-pane="goods"' + hide('goods') + '>' + goodsInner() + '</div>';
  }
  function shopInnerHTML() { return tabsHTML() + panesHTML(); }
  function kickerText() {
    return '상점 · 특전 ' + ownedHeroN() + '/' + heroList().length +
      ' · 여군사 ' + ownedStratN() + '/' + stratList().length +
      ' · 편의·후원 ' + ownedGoodsN() + '/' + GOODS.length;
  }
  function detailBody(h) {
    var u = h.ultimate || {};
    var cd = h.classDef || {};
    var owned = isUnlocked(h.productId);
    /* v6.37 — 스킬 4개 · 해금 Lv 을 상점 상세에서도 보여 준다 (일반 장수와 같은 단계 성장) */
    var skills = (h.skills || []).map(function (s) {
      var lv = Number(s.unlockLv) || 1;
      var badge = lv > 1 ? '<em class="dd-lock">🔒 Lv.' + lv + ' 해금</em>' : '<em class="dd-open">Lv.1</em>';
      return '<li><b>' + esc(s.name) + badge + '</b> <i>MP ' + s.mp + '</i><span>' + esc(s.desc || '') + '</span></li>';
    }).join('');
    return '<div class="dlc-detail">' +
      '<div class="dd-top"><div class="dlc-port tf tier-' + (h.tier || 'S') + '"><img src="' + SK.ptSrc(h.portrait) + '" alt=""></div>' +
        '<div><b>' + esc(h.name) + '</b><em>' + esc(epShort(epOf(h))) + ' · ' + esc(h.title) + ' · ' + (h.tier || 'S') + '급</em>' +
        '<p class="dd-desc">' + esc(h.desc) + '</p></div></div>' +
      statChips(h) +
      '<p class="dd-line">고유 직업 <b>' + esc(cd.role || '') + '</b> — ' + esc(cd.desc || '') + '</p>' +
      '<p class="dd-line">이동 <b>' + cd.mov + '</b> · 사거리 <b>' + cd.rng + '</b> · 공 <b>' + cd.atk + '</b> · 방 <b>' + cd.def + '</b> · 책략 <b>' + cd.mp + '</b></p>' +
      '<div class="dd-sec">고유 책략</div><ul class="dd-skills">' + skills + '</ul>' +
      '<div class="dd-sec">고유 필살기</div>' +
      '<div class="dd-ult"><b>「' + esc(u.n || '') + '」</b><span>' + esc(u.desc || '') + '</span>' +
      (u.q ? '<em>“' + esc(u.q) + '”</em>' : '') + '</div>' +
      '<div class="dlc-acts">' +
        (owned ? '<button class="dlc-buy ok" data-act="join">본성에 합류</button>'
          : '<button class="dlc-buy" data-act="buy" data-prod="' + h.productId + '">' + (h.price || 2900).toLocaleString('ko-KR') + '원 구매</button>') +
        (adminOn() ? '<label class="dlc-sw"><input type="checkbox" data-act="test" data-prod="' + h.productId + '"' + (owned ? ' checked' : '') + '><i></i><span>테스트 해금</span></label>' : '') +
      '</div></div>';
  }
  function bindCardActions(root, modal) {
    root.querySelectorAll('[data-act]').forEach(function (el) {
      var act = el.getAttribute('data-act');
      if (act === 'test') {
        el.onchange = function () {
          if (!adminOn()) { el.checked = false; return; }   /* v7.36 — 테스트 해금은 관리자 모드 전용 */
          var pid = el.getAttribute('data-prod');
          setTestMode(true);
          if (byProduct[pid]) {
            if (el.checked) unlock(pid);
            else if (!lock(pid)) { el.checked = true; return; }
          } else if (el.checked) {
            grantGoods(pid);
          } else {
            revokeGoods(pid);
          }
          refreshShop(modal);
        };
      } else if (act === 'buy') {
        el.onclick = function () {
          var pid = el.getAttribute('data-prod');
          var r = Billing.purchase(pid);
          /* v7.36 — 결제 통로가 없으면 '정식 결제 연동 중' 안내만. 어떤 해금·지급도 없다. */
          if (r === 'unavailable') paySoon(pid);
        };
      } else if (act === 'detail') {
        el.onclick = function () {
          var card = el.closest('.dlc-card');
          var h = heroOf(card && card.getAttribute('data-id'));
          if (h) openDetail(h);
        };
      } else if (act === 'join') {
        el.onclick = function () {
          var card = el.closest('.dlc-detail');
          var h = byId[card && card.getAttribute('data-id')];
          if (!h) h = heroOf(el.getAttribute('data-id'));
          if (h) { unlock(h.productId); SK.toast(h.name + ' — 본성 로스터에 있습니다.'); }
        };
      } else if (act === 'lordsoon') {
        /* 관리자 검수 — 30일 패스 만료 2일 전 상태로 만든다(남은 일수 안내·연장 창 확인) */
        el.onclick = function () {
          try { localStorage.setItem(LORD_KEY, String(Date.now() + 2 * 86400000)); } catch (e) { /* ignore */ }
          try { localStorage.removeItem('lordWarnDay'); } catch (e) { /* ignore */ }
          if (SK.toast) SK.toast('TEST — 군주 패스가 2일 뒤 만료 상태가 되었습니다.');
          refreshShop(modal);
        };
      } else if (act === 'joinpick') {   /* v6.56 — 이번 판 참전 장수 고르기 */
        el.onclick = function () {
          /* 상점 창을 닫고 그 자리에서 참전 선택 창을 연다 (두 겹으로 겹치지 않게) */
          if (modal && modal.close) modal.close();
          setTimeout(function () { openJoinPicker({}); }, 180);
        };
      }
    });
    root.querySelectorAll('.dlc-card').forEach(function (card) {
      card.onclick = function (e) {
        if (e.target.closest('[data-act]') || e.target.closest('.dlc-sw')) return;
        var h = heroOf(card.getAttribute('data-id'));
        if (h) openDetail(h);
      };
    });
  }
  function refreshShop(modal) {
    if (!modal || !modal.el) return;
    var shop = modal.el.querySelector('.modal-body .dlc-shop');
    if (!shop) return;
    shop.innerHTML = shopInnerHTML();
    bindShop(shop, modal);
    var kick = modal.el.querySelector('.modal-kicker');
    if (kick) kick.textContent = kickerText();
    /* 탄 필터를 바꾸면 목록 처음부터 (30명이라 스크롤이 깊다) */
    var body = modal.el.querySelector('.modal-body');
    if (body) body.scrollTop = 0;
  }
  /* 탭 + 탄 필터 + 카드 액션을 함께 묶는다 */
  function bindShop(root, modal) {
    if (!root) return;
    root.querySelectorAll('.dlc-tab').forEach(function (b) {
      b.onclick = function () {
        var t = b.getAttribute('data-tab');
        shopTab = (t === 'goods' || t === 'strat') ? t : 'hero';
        refreshShop(modal);
      };
    });
    root.querySelectorAll('.dlc-fchip').forEach(function (b) {
      b.onclick = function () {
        epFilter = b.getAttribute('data-f') || 'all';
        refreshShop(modal);
      };
    });
    bindCardActions(root, modal);
  }
  /* v7.36 — 상점 공개 후, Play Billing 브리지(AndroidBilling)가 아직 없는 빌드에서
     구매 버튼을 누르면 뜨는 안내. 상점 모달 위(z-index 상단)에 또렷한 창으로 띄우고
     어떤 해금·지급도 하지 않는다. */
  function paySoon(pid) {
    var h = byProduct[pid];
    var g = goodsOf(pid);
    var nm = (h && h.name) || (g && g.name) || '';
    var price = (h && h.price) || (g && g.price) || 0;
    var line = nm ? (esc(nm) + (price ? ' · ' + price.toLocaleString('ko-KR') + '원' : '')) : '';
    if (SK.sfx) { try { SK.sfx.play('deny'); } catch (e) { /* ignore */ } }
    if (!SK.modal) { if (SK.toast) SK.toast('스토어 앱 정식 결제 연동 중입니다 (출시 후 결제 가능)'); return null; }
    var m = SK.modal({
      kicker: '결제 안내',
      title: '정식 결제 연동 중입니다',
      cls: 'dlc-paysoon',
      body: '<div class="dlc-paysoon-box">' +
        '<p class="dlc-paysoon-lead">스토어 앱 정식 결제 연동 중입니다 (출시 후 결제 가능)</p>' +
        (line ? '<p class="dlc-paysoon-item">' + line + '</p>' : '') +
        '<p class="modal-sub">지금은 결제가 진행되지 않으며, 이 상품은 해금·지급되지 않습니다. 출시 후 Google Play 결제로 구매할 수 있습니다.</p>' +
      '</div>',
      actions: [{ label: '확인', primary: true }],
    });
    /* 상점 모달(같은 #modal-root 안의 앞 레이어)보다 위에 그린다 */
    if (m && m.el) { m.el.style.zIndex = '30'; m.el.classList.add('dlc-paysoon-layer'); }
    return m;
  }
  function openDetail(h) {
    var m = SK.modal({
      kicker: h.name + ' · ' + h.title,
      title: '특전 영웅 상세',
      body: detailBody(h),
      wide: true,
      actions: [{ label: '닫기' }],
      dismissible: true,
    });
    var root = m.el.querySelector('.dlc-detail');
    if (root) {
      root.setAttribute('data-id', h.id);
      root.querySelectorAll('[data-act]').forEach(function (el) {
        var act = el.getAttribute('data-act');
        if (act === 'test') {
          el.onchange = function () {
            if (!adminOn()) { el.checked = false; return; }   /* v7.36 — 테스트 해금은 관리자 모드 전용 */
            var pid = el.getAttribute('data-prod');
            setTestMode(true);
            if (el.checked) unlock(pid); else lock(pid);
            m.close();
            openShop();
          };
          el.onclick = function (e) { e.stopPropagation(); };
        } else if (act === 'buy') {
          el.onclick = function () {
            var pid = el.getAttribute('data-prod');
            var r = Billing.purchase(pid);
            if (r === 'unavailable') paySoon(pid);
          };
        } else if (act === 'join') {
          el.onclick = function () { if (!findHero(h.id)) unlock(h.productId, { silent: true }); join(h.id); m.close(); };
        }
      });
    }
  }
  /* v6.55 — 탭을 지정해 열기 (여군사 상세·한국 패키지 안내에서 바로 그 탭으로) */
  function openShop(tab) {
    if (!isDlcOpen()) return null;
    if (tab === 'strat' || tab === 'goods' || tab === 'hero') shopTab = tab;
    /* 이미 열려 있으면 겹쳐 열지 않는다 (지도 진입 자동 오픈 + 사용자 탭) */
    var opened0 = document.querySelector('#modal-root .modal-layer .dlc-shop');
    if (opened0) {
      var layer0 = opened0.closest('.modal-layer');
      if (layer0) {
        layer0.scrollTop = 0;
        var m0 = (SK.modalStack || []).filter(function (x) { return x && x.el && x.el.contains(opened0); })[0];
        if (m0) refreshShop(m0);
        return null;
      }
    }
    if (!data) {
      load().then(function (ok) { if (ok) openShop(tab); });
      return null;
    }
    var m = SK.modal({
      kicker: kickerText(),
      title: '이세계 상점',
      body: shopBody(),
      wide: true,
      scrollHint: true,
      actions: [{ label: '닫기' }],
      dismissible: true,
    });
    bindShop(m.el.querySelector('.dlc-shop') || m.el, m);
    return m;
  }

  /* ─────────────────────────── 지도 진입 버튼 ─────────────────────────── */
  function syncPill() {
    var b = document.getElementById('btn-dlc-pill');
    var open = isDlcOpen();
    if (b) {
      if (!open) { b.hidden = true; }
      else {
        b.hidden = false;
        /* v6.15 — 관리자 모드에서는 전 상품이 해금으로 보이므로 보유 수도 전 상품 수로 센다 */
        var n = adminOn() ? (heroList().length + allGoods().length) : readUnlocked().length;
        var cnt = b.querySelector('.mp-n');
        if (cnt) cnt.textContent = n;
        b.title = '이세계 상점 — 특전 ' + ownedHeroN() + ' / ' + heroList().length +
          ' · 여군사 ' + ownedStratN() + ' / ' + stratList().length +
          ' · 편의·후원 ' + ownedGoodsN() + ' / ' + GOODS.length;
      }
    }
    syncAutoPill();
  }
  function bindPill() {
    var b = document.getElementById('btn-dlc-pill');
    if (!b || b._dlcBound) return;
    b._dlcBound = true;
    b.onclick = function () { openShop(); };
    syncPill();
  }
  function bindMenu() {
    /* 메뉴(☰) 버튼은 app.js 내부 함수를 직접 물고 있다 — 우리가 한 번 감싼 메뉴로 다시 연결한다 */
    var btn = document.getElementById('btn-map-menu');
    if (!btn || btn._dlcBound || !SK.openMenu) return;
    btn._dlcBound = true;
    var orig = SK.openMenu;
    SK.openMenu = function () {
      orig.apply(SK, arguments);
      if (!isDlcOpen()) return;
      var layers = document.querySelectorAll('#modal-root .modal-layer');
      var last = layers[layers.length - 1];
      var list = last && last.querySelector('.menu-list');
      if (!list || list.querySelector('[data-m="dlc"]')) return;
      var b = document.createElement('button');
      b.setAttribute('data-m', 'dlc');
      b.className = 'menu-dlc';
      b.innerHTML = '✨ 이세계 상점 — 특전·여군사·편의 (보유 ' + (ownedHeroN() + ownedStratN() + ownedGoodsN()) + ')' ;
      b.onclick = function () {
        var top = (SK.modalStack || [])[SK.modalStack.length - 1];
        if (top && top.close) top.close();
        setTimeout(openShop, 240);
      };
      list.appendChild(b);
    };
    btn.onclick = function () { SK.openMenu(); };
  }

  /* ─────────────────────────── 『자동 내정 패스』 버튼 ───────────────────────────
     해금한 계정에만 지도 pill 과 성 화면 띠 버튼을 보인다. 미해금·일반 유저에게는 hidden. */
  function hasPass(pid) { return isUnlocked(pid || 'pass_auto_city'); }
  /* v6.14 — 한국 패키지 보유 여부 (한반도 캠페인 잠금 해제) */
  function hasPack(pid) { return isUnlocked(pid || 'pack_korea'); }
  function syncAutoPill() {
    var on = hasPass('pass_auto_city');
    var pill = document.getElementById('btn-auto-city');
    var bar = document.getElementById('btn-auto-city-city');
    if (pill) {
      pill.hidden = !on;
      /* 특전 pill 이 보이면 그 위로, 아니면 한 칸 내려서 (겹침 없이) */
      var dp = document.getElementById('btn-dlc-pill');
      pill.style.bottom = (dp && !dp.hidden) ? 'calc(116px + env(safe-area-inset-bottom))' : 'calc(80px + env(safe-area-inset-bottom))';
    }
    if (bar) bar.hidden = !on;
  }
  function runAutoCityAll() {
    if (!hasPass('pass_auto_city')) {
      if (SK.toast) SK.toast('『자동 내정·고속 패스』를 보유해야 쓸 수 있습니다. 상점 [🎁 편의·후원]에서 확인하세요.');
      return null;
    }
    if (!SK.openAutoCityAll) return null;
    if (SK.sfx) { try { SK.sfx.play('ui'); } catch (e) { /* ignore */ } }
    return SK.openAutoCityAll();
  }
  function bindPassButtons() {
    ['btn-auto-city', 'btn-auto-city-city'].forEach(function (id) {
      var b = document.getElementById(id);
      if (!b || b._autoCityBound) return;
      b._autoCityBound = true;
      b.onclick = function () { runAutoCityAll(); };
    });
    syncAutoPill();
  }

  /* ─────────────────────────── 바깥 연결 ─────────────────────────── */
  SK.DLC = {
    PUBLIC: DLC_PUBLIC,
    isOpen: isDlcOpen,
    setTestMode: setTestMode,
    heroes: heroList,
    heroOf: heroOf,
    byProduct: function (pid) { return byProduct[pid] || null; },
    productIds: function () { return heroList().map(function (h) { return h.productId; }); },
    unlocked: readUnlocked,
    isUnlocked: isUnlocked,
    /* v7.09 — 실제 결제 기록 (쿠폰·응원 무료 지급과 구분) */
    isPaid: isPaid,
    paidList: readPaid,
    unlock: unlock,
    lock: lock,
    join: join,
    ensureRoster: ensureRoster,
    findHero: findHero,
    load: load,
    ensureRegistered: ensureRegistered,
    open: openShop,
    openShop: openShop,
    paySoon: paySoon,
    priceOf: function (pid) { return Billing.priceLabel(pid); },
    /* v6.9a — 편의·후원 */
    GOODS: GOODS,
    goods: function () { return GOODS.slice(); },
    lordUntil: lordUntil, lordActive: lordActive, lordDaysLeft: lordDaysLeft,
    lordGrant: lordGrant, lordClear: lordClear, syncLordBanner: syncLordBanner,
    /* v6.55 — 상점이 보는 전체 목록(편의·후원 + 여군사 단품) */
    allGoods: function () { return allGoods(); },
    stratGoods: function () { return stratGoods(); },
    goodsOf: goodsOf,
    hasPass: hasPass,
    hasPack: hasPack,
    hasKorea: function () { return hasPack('pack_korea'); },
    /* v6.55 — 광고 제거 패스 · 여군사 단품 헬퍼 */
    hasAdFree: function () { return isUnlocked('pass_ad_remove'); },
    stratProductId: function (id) { var s = (SK.STRATEGISTS || []).filter(function (x) { return x && x.id === id; })[0]; return s ? (s.productId || ('strat_' + s.id)) : null; },
    hasStrategist: function (id) { var pid = SK.DLC.stratProductId(id); return pid ? isUnlocked(pid) : false; },
    /* v6.55 — grantKoreaFree 는 무동작(유료 전용 전환). 호출 자리는 남아 있어도 안전하다. */
    grantKoreaFree: grantKoreaFree,
    isSupporter: function () { return isUnlocked('pack_supporter_once'); },
    grantGoods: grantGoods,
    revokeGoods: revokeGoods,
    ensureSupporter: ensureSupporter,
    autoCity: runAutoCityAll,
    syncAutoPill: syncAutoPill,
    chibiOf: function (id) { var h = byId[id]; return (h && h.chibi) || null; },
    badgeOf: function (cls) {
      var h = heroList().find(function (x) { return x.cls === cls; });
      return (h && h.chibi && h.chibi.badge) || null;
    },
    lootMul: function (cls) { var C = SK.CLASSES[cls]; return (C && C.loot) || 0; },
    debug: {
      unlockAll: function () { heroList().forEach(function (h) { unlock(h.productId, { silent: true }); }); SK.toast('특전 영웅 ' + heroList().length + '명 테스트 해금'); },
      lockAll: function () { heroList().slice().reverse().forEach(function (h) { lock(h.productId, { silent: true }); }); SK.toast('특전 영웅 전체 잠금'); },
      /* v6.9a — 편의·후원 검수용 */
      passOn: function () { grantGoods('pass_auto_city'); },
      passOff: function () { revokeGoods('pass_auto_city'); },
      supporterOn: function () { grantGoods('pack_supporter_once'); },
      supporterOff: function () { revokeGoods('pack_supporter_once'); },
      autoCity: function () { return runAutoCityAll(); },
      /* v6.12 — 세이브 슬롯 검수용 */
      saveSlotOn: function (n) { return grantGoods('save_slot_' + n); },
      saveSlotOff: function (n) { return revokeGoods('save_slot_' + n); },
      /* v6.14 — 한국 패키지 검수용 */
      packOn: function () { return grantGoods('pack_korea'); },
      packOff: function () { return revokeGoods('pack_korea'); },
      /* v6.55 — 광고 제거 패스 · 여군사 단품 검수용 */
      adFreeOn: function () { return grantGoods('pass_ad_remove'); },
      adFreeOff: function () { return revokeGoods('pass_ad_remove'); },
      stratOn: function (id) { return grantGoods(SK.DLC.stratProductId(id)); },
      stratOff: function (id) { return revokeGoods(SK.DLC.stratProductId(id)); },
      /* v6.44 → v6.55 — 무동작(유료 전용). 옛 검수 스크립트가 불러도 안전하다. */
      koreaFree: function () { return grantKoreaFree(); },
    },
  };
  SK.DlcBilling = Billing;

  /* 본편 데이터 로딩(ensureData)에 특전 영웅 데이터를 끼워 넣는다 */
  function hookEnsureData() {
    if (!SK.ensureData || SK.ensureData._dlcHooked) return;
    var orig = SK.ensureData;
    var wrapped = function () {
      return Promise.resolve(orig.apply(SK, arguments)).then(function (v) {
        return ensureRegistered().then(function () { return v; });
      });
    };
    wrapped._dlcHooked = true;
    SK.ensureData = wrapped;
  }
  /* 지도에 들어올 때마다 해금된 특전 영웅·상품 상태를 맞춘다 */
  function hookShowMap() {
    if (!SK.showMap || SK.showMap._dlcHooked) return;
    var orig = SK.showMap;
    var wrapped = function () {
      var r = orig.apply(SK, arguments);
      try {
        if (SK.state) {
          /* v6.56 — 보유한 특전 영웅이 있는데 이번 판 참전 여부를 아직 안 정했으면 한 번 묻는다 */
          try {
            if (heroList().length && !joinDecision() && ownedHeroes().length && !joinAsked) {
              joinAsked = true;
              setTimeout(function () { try { tryJoinPrompt(0); } catch (e) { /* ignore */ } }, 1200);
            }
          } catch (e) { /* ignore */ }
          if (heroList().length) ensureRoster({ silent: true });
          ensureSupporter({ silent: false });   /* 응원 팩 — 현재 세력에 아직 안 받았으면 1회 지급 */
          syncPill();
          bindPassButtons();
          /* v6.55 — 자동 오픈은 관리자 모드에서만 (일반 주소에서는 상점이 열리지 않는다) */
          if (adminOn() && hasParam() && !autoOpened) { autoOpened = true; setTimeout(function () { openShop(); }, 700); }
        }
      } catch (e) { console.warn('DLC 로스터·상품 확인 실패', e); }
      return r;
    };
    wrapped._dlcHooked = true;
    SK.showMap = wrapped;
  }

  function boot() {
    hookEnsureData();
    hookShowMap();
    bindPill();
    bindMenu();
    bindPassButtons();
    /* 표지에서 미리 받아 두어 게임 시작이 기다리지 않게 한다 */
    load().then(function () { syncPill(); ensureSupporter({ silent: true }); syncLordBanner(); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 40); });
  } else {
    setTimeout(boot, 0);
  }
})();
