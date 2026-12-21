/* =====================================================================
 * 《삼국지-꼬마영웅 난타전》 v6.53 — 🌸 여군사(참모) 시스템 (js/strategists_v653.js)
 *
 *  성에 상주하는 **여군사(참모)** 한 명을 임명해 내정·계략을 돕게 한다.
 *  · 903명 장수 풀(SK.GENERALS)과 완전히 별도다 — 출진·주점·적 AI 어디에도 나오지 않고
 *    전장에 서지도 않는다. 오직 '성의 참모 자리' 하나만 쓴다.
 *  · v7.33 (사용자 확정 2026-12-17) — **기본 무료 참모는 아줌마 군사 '덕순' 한 명**이고,
 *    미소녀 여군사 12인(하연·서령 포함)은 **전원 유료**다.
 *      · 덕순 — 안살림 참모(찐빵 바구니·주판) · 세금·군량·징병 기본 보너스 · 처음부터 무료
 *      · 여군사 12인 — 1인 단품 'strat_<id>' 각 2,200원 · 『여군사 패스(pass_strategist_pack)』 4,900원
 *    가격은 아래 UNIT_PRICE(=2,200) 한 곳에서 정한다. 관리자 모드에서는 전원 해금.
 *    옛 세이브(하연 임명으로 기록된 판)는 **덕순 임명**으로 읽는다 — 하연이 유료가 되었기 때문이다.
 *
 *  수치가 실제로 도는 자리(모두 이 파일의 SK.stratPct 하나를 읽는다):
 *    gold        — js/app.js cityTaxOf (세수) · citySlotMul(시장·공방)
 *    food        — js/app.js citySlotMul(농원) · 수확
 *    conscript   — js/app.js cityAdminPct('conscript') → 징병량
 *    train       — js/app.js cityPassivePct('train') → 훈련도
 *    order       — js/app.js 순찰소 생산(runSlots) → 치안
 *    comfort     — js/app.js comfortGain → 백성 위로(민심)
 *    loyalty     — js/app.js advanceMonth → 매달 민심
 *    supply      — js/app.js cityAdminPct('supply') → 출진·원정 보급 소모
 *    healRate    — js/app.js cityAdminPct('healRate') → 부상병 달마다 회복
 *    wound       — js/app.js woundedRatio → 전사 대신 부상병으로 남는 비율
 *    search      — js/app.js explore → 탐색 보물 확률
 *    speed       — js/app.js startMarch → 행군 개월 수
 *    encounter   — js/app.js encRoll → 탐색 인카운터(관리자 공개 시)
 *    spy         — js/app.js cityHasIntel → 적 성 첩보
 *    morale/ji/naval/magic — js/battle.js 전장이 열릴 때 SK.stratBattleAura
 *
 *  세이브: s.strategists = { active: 'deoksun', tour: 0 }. 이 필드가 없는 옛 세이브는
 *  기본 참모(덕순)를 임명한 것으로 읽는다(수치·구조 그대로 — version 5 그대로, 이관 코드 없음).
 *
 *  ── v6.58 (전신 넘기기 창) ──────────────────────────────────────────
 *   사용자: "사진들이 다 깨지네.. 전신으로 넘기면서 보게 하는게 좋을듯"
 *   · 3열 얼굴 격자 → **한 명씩 전신 일러스트 슬라이드**(‹ › · 좌우 스와이프 · 12점 점프).
 *   · 이름·기본/특별·임명 중 배지·역할·보너스가 전신 아래에 붙고, 임명/해제/구매는
 *     창 아래 고정 버튼이 '지금 보고 있는 사람'에게 걸린다.
 *   · 튜토리얼 다시 보기 버튼은 본문 맨 아래 전체 폭 — 잘리지 않는다.
 * ===================================================================== */
(function (g) {
  'use strict';
  var SK = g.SK || (g.SK = {});
  var DIR = 'assets/strategists/';
  /* ───────────── v6.87 — 3동작(포즈) ─────────────
     여군사 12명을 **1인 3동작**으로 새로 뽑아 완전 누끼한 36장(downloads/strat_v687)을
     webp 로 받았다. 상황에 따라 동작이 바뀐다 — 한 장을 돌려 쓰는 장식이 아니다.
       idle   기본/안내 — 첫 인사 · 여군사 목록/상세 기본 화면
       think  계책/고민 — 내정 조언 · 장부·정찰 분석 · 안내 단계
       action 환호/지휘 — 승전 축하 · 투어 완료 칭찬 · 임명 축하
     옛 전신 {id}_full.png 는 **지우지 않고 폴백**으로 남긴다(옛 캐시·옛 코드에서 404 금지). */
  var POSES = ['idle', 'think', 'action'];
  var POSE_LABEL = { idle: '기본', think: '계책', action: '환호' };
  /* v6.87 — 그림 파일을 덮어썼을 때 폰 캐시가 옛 그림을 들고 있지 않도록 경로에 판 번호를 붙인다
     ({id}.webp 작은 초상도 청란·단비는 새 그림으로 바뀌었다). */
  var ASSET_Q = '?v=311';   /* v7.41 — 310 → 311 (등록 쿼리만 올림) */
  /* 발끝 정렬 — 포즈마다 그림이 세로 860px 안에서 차지하는 비율이 달라, 점프·양팔 벌림
     포즈는 같은 높이에서 인물이 조금 작아 보인다(README 가 짚은 세 장). 무대가
     `object-fit: contain; object-position: bottom center` 로 발끝을 바닥에 맞춰 주므로
     넘치는 확대는 쓰지 않는다(확대하면 머리·손이 무대 위에서 잘인다 — 실측).
     앉은 자세(danbi_think)만 몸이 커 보여 살짝 줄인다(줄이는 쪽은 잘리지 않는다). */
  var POSE_ZOOM = {};   /* v7.32 — 단비 계책 자세가 앉은 자세 → 선 자세로 바뀌어 0.90 축소를 뺀다 */
  function poseUrl(id, pose) {
    if (POSES.indexOf(pose) < 0) pose = 'idle';
    return DIR + id + '_' + pose + '.webp' + ASSET_Q;
  }
  SK.stratPoseUrl = poseUrl;
  /* 작은 초상(256px 얼굴) — 상점·세력 화면·성 화면 진입 줄이 함께 쓴다 */
  SK.stratFaceUrl = function (id) { return DIR + String(id || FREE_ID) + '.webp' + ASSET_Q; };
  SK.stratPoseLabel = function (pose) { return POSE_LABEL[pose] || POSE_LABEL.idle; };
  SK.stratPoseZoom = function (id, pose) { return POSE_ZOOM[String(id) + '_' + (pose || 'idle')] || 1; };
  var PASS_ID = 'pass_strategist';   /* v6.55 — 더 이상 팔지 않는다. 테스트 기간에 묶음 패스를 해금했던
                                          기기 기록만 전원 해금으로 인정한다(옛 검수 데이터 보호) */
  var UNIT_PRICE = 2200;             /* v7.33 — 여군사 1인 단품 가격 정본 (2,200원 · 여기 한 곳만 고치면 상점·결제가 함께 바뀜) */
  var FREE_ID = 'deoksun';           /* v7.33 — 기본 무료 참모(아줌마 군사). 이 한 명만 처음부터 열려 있다 */

  /* ───────────── 명부 ─────────────
     keys — 위 머리말의 키와 값(퍼센트 포인트). desc 는 상세 창에 줄 단위로 적는다. */
  var LIST = [
    /* ── v7.33 — 기본 무료 참모: 아줌마 군사 '덕순' ──
       승인 시안 preview/strat_fix/ajumma_1_warm.png(찐빵 바구니·주판 든 푸근한 살림꾼).
       미소녀 여군사 12인은 전원 유료이고, 이 한 명만 처음부터 열려 있다. */
    {
      id: 'deoksun', name: '덕순', hanja: '德順', role: '안살림 참모', tier: '기본', free: true, ajumma: true,
      keys: { gold: 4, food: 4, conscript: 4 },
      fx: '세금·군량·징병 +4%',
      lines: ['세금(금 수입) +4%', '군량 수확·농원 생산 +4%', '징병량 +4%'],
      desc: '읍 살림 20년 차. 찐빵은 덕순이 제일 맛있게 찐다. 장부, 곡식 자루, 주판 소리까지 이 사람 손을 거친다.',
      quote: '“밥은 먹고 싸워야지. 장부는 내가 볼 테니, 군주님은 사람이나 챙겨요.”',
    },
    {
      id: 'hayeon', name: '하연', hanja: '夏娟', role: '백성 서기', tier: '특별',
      keys: { gold: 5, food: 5 },
      fx: '세금·군량 +5%',
      lines: ['세금(금 수입) +5%', '군량 수확·농원 생산 +5%'],
      desc: '읍 호적과 장부를 혼자 지켜 온 서기. 누가 얼마 냈는지 다 적어 두고, 깎아 달라는 말에는 장부를 펼쳐 보인다.',
      quote: '“장부는 거짓말 안 해요. 일단 장부부터 봐요, 군주님.”',
    },
    {
      id: 'seoryeong', name: '서령', hanja: '瑞靈', role: '병부 기록관', tier: '특별',
      keys: { conscript: 5, train: 5 },
      fx: '징병·훈련 +5%',
      lines: ['징병량 +5%', '병사 훈련도 +5%'],
      desc: '병부 징병 장부와 훈련 일지를 맡은 기록관. 어느 마을에서 장정이 몇 명 나오는지 눈 감고도 댄다.',
      quote: '“명부만 있으면 병사는 모여요. 훈련은 제가 시킬게요.”',
    },
    {
      id: 'cheongran', name: '청란', hanja: '靑蘭', role: '경위대장', tier: '특별',
      keys: { order: 20, comfort: 20, loyalty: 1 },
      fx: '민심·치안',
      lines: ['치안 상승 +20%', '백성 위로(민심) +20%', '매달 민심 +1'],
      desc: '밤마다 시장을 도는 경위대장. 칼보다 먼저 말을 거는 편이라 싸움이 나기 전에 끝난다.',
      quote: '“칼은 나중에요. 일단 웃어 보세요. 그게 치안이에요.”',
    },
    {
      id: 'seolhwa', name: '설화', hanja: '雪花', role: '시전 행수', tier: '특별',
      keys: { gold: 12 },
      fx: '상업 수입 +12%',
      lines: ['세금·시장 수입 +12%'],
      desc: '다섯 도시 시전을 돌며 값을 맞춰 온 행수. 상인의 말버릇만 봐도 누가 속이는지 안다.',
      quote: '“값은 사람 마음이 정해요. 마음만 읽으면 이문은 따라와요.”',
    },
    {
      id: 'soeun', name: '소은', hanja: '昭隱', role: '밀정 두목', tier: '특별',
      keys: { ploy: 12, spy: 1 },
      fx: '정찰·계략',
      lines: ['아군 계략 위력 +12%', '적 성 사정을 늘 훤히 (첩보 상시)'],
      desc: '낮에는 약재상, 밤에는 밀정 두목. 적 성의 곡식 값과 성문 교대 시간을 편지로 올려 보낸다.',
      quote: '“성문은 자정에 한 번 바뀌어요. 우리가 아는 시간은 그때뿐이에요.”',
    },
    {
      id: 'chaerin', name: '채린', hanja: '彩麟', role: '수군 참모', tier: '특별',
      keys: { naval: 10, supply: 15 },
      fx: '수전·원정 보급',
      lines: ['수전·도하에서 아군 방어 +10%', '출진·원정 보급 소모 −15%'],
      desc: '강어귀에서 배를 몰고 자란 수군 참모. 지도에 없는 물길을 제 등에 새겨 두었다고 우긴다.',
      quote: '“물길은 지도에 없어요. 제 등에 있죠. 믿기 싫으면 빠지시든가요.”',
    },
    {
      id: 'aran', name: '아란', hanja: '雅蘭', role: '보물 사냥꾼', tier: '특별',
      keys: { search: 30 },
      fx: '보물·명마 탐색 ↑',
      lines: ['탐색에서 보물이 나올 확률 +30%'],
      desc: '폐사지와 옛 무덤을 뒤지는 보물 사냥꾼. 흙 냄새만 맡고 ‘여기 나온다’고 하는데, 가끔 맞는다.',
      quote: '“여기 땅이 이상해요. 한 자만 파 보면 뭐 나올걸요?”',
    },
    {
      id: 'yeonhwa', name: '연화', hanja: '蓮花', role: '군악수', tier: '특별',
      keys: { morale: 12, loyalty: 1 },
      fx: '사기·충성 회복',
      lines: ['전장에 들어설 때 아군 사기 +12', '매달 민심 +1'],
      desc: '북과 피리를 한꺼번에 다루는 군악수. 한 곡 뽑으면 지친 병사도 어깨를 편다.',
      quote: '“북이 울리면 발이 먼저 움직여요. 마음은 그 뒤에 따라오고요.”',
    },
    {
      id: 'jua', name: '주아', hanja: '珠娥', role: '역참 장교', tier: '특별',
      /* v7.16 — 출진이 그 달에 바로 개전하게 바뀌어 '행군 개월 단축'은 의미가 없어졌다.
         대신 개전 사기를 올린다 (전장이 열릴 때 아군 사기 +5 · SK.stratBattleAura). */
      keys: { morale: 5, encounter: 25 },
      fx: '개전 사기·인카운터',
      lines: ['전투에 들어설 때 아군 사기 +5', '탐색 인카운터 확률 +25%'],
      desc: '역참의 말과 갈아타는 곳을 줄줄 외는 장교. 말은 아끼는 게 아니라 제때 쓰는 거라고 잔소리한다.',
      quote: '“말은 아끼라고 있는 게 아니에요. 때맞춰 쓰라고 있죠.”',
    },
    {
      id: 'danbi', name: '단비', hanja: '丹菲', role: '의관', tier: '특별',
      keys: { wound: 12, healRate: 25 },
      fx: '부상병 회복',
      lines: ['전사 대신 부상병으로 남는 비율 +12%p', '부상병 달마다 회복 +25%'],
      desc: '군영 의관. 죽을 뻔한 병사도 약탕 한 사발로 다시 창을 들게 만든다. 그 대신 잔소리가 길다.',
      quote: '“숨이 붙어 있으면 제 일은 안 끝난 거예요. 일단 누우세요.”',
    },
    {
      id: 'eunseo', name: '은서', hanja: '銀書', role: '내정 총괄', tier: '특별',
      keys: { domestic: 8 },
      fx: '올내정 효율 +8%',
      lines: ['금·군량·징병·훈련·치안 +8%'],
      desc: '여섯 성의 장부를 한 손에 들고 도는 내정 총괄. 벌이는 사람 뒤에서 마무리하는 쪽이다.',
      quote: '“일은 벌이는 사람보다 마무리하는 사람이 필요해요.”',
    },
    {
      id: 'biyeon', name: '비연', hanja: '飛燕', role: '천문관', tier: '특별',
      keys: { magic: 12 },
      fx: '기상·화계·행운',
      lines: ['아군 계략·화계 피해 +12%'],
      desc: '밤하늘과 바람을 읽는 천문관. 불을 놓을 때를 맞추는 건 이 사람 몫이다.',
      quote: '“오늘 밤은 북서풍이에요. 불 놓기 딱 좋죠.”',
    },
  ];
  var BY_ID = {};
  LIST.forEach(function (s) {
    BY_ID[s.id] = s;
    /* v7.33 — 여군사 12인 전부 1인 단품 상품을 갖는다 (무료는 기본 참모 덕순 한 명뿐) */
    if (!s.free) {
      s.productId = s.productId || ('strat_' + s.id);
      if (s.price == null) s.price = UNIT_PRICE;
    }
  });
  SK.STRATEGISTS = LIST;
  SK.STRATEGIST_BY_ID = BY_ID;
  SK.STRATEGIST_PASS = PASS_ID;
  SK.STRATEGIST_PRICE = UNIT_PRICE;
  SK.STRAT_FREE_ID = FREE_ID;                       /* v7.33 — 기본 무료 참모(덕순) id */
  SK.STRAT_FREE_NAME = (BY_ID[FREE_ID] || {}).name || '덕순';
  SK.stratFreeId = function () { return FREE_ID; };
  /* 화면 문구용 — 아줌마 군사는 '참모', 미소녀 12인은 '여군사' */
  SK.stratLabel = function (d) { return (d && d.ajumma) ? '참모' : '여군사'; };
  SK.stratProductId = function (id) { var s = BY_ID[id]; return s && !s.free ? s.productId : null; };
  SK.stratPrice = function (id) { var s = BY_ID[id]; return s && !s.free ? s.price : 0; };

  /* ───────────── 해금 · 임명 상태 ───────────── */
  /* v6.55 — 단품 해금 판정: 이 한 명의 상품(strat_<id>)을 샀는지만 본다.
     관리자 모드는 전원, 테스트 기간의 옛 묶음 패스 기록(pass_strategist)은 10인 전원으로 인정한다. */
  function owned(id) {
    if (SK.adminMode === true) return true;              /* 관리자 모드 — 전원 해금 */
    var d = BY_ID[id];
    if (!d) return false;
    if (d.free) return true;
    /* v7.41 — 맛보기: 첫 승전 뒤 3개월 임시 참모(SK.state.strategists.trial) */
    try { var _t = SK.state && SK.state.strategists && SK.state.strategists.trial; if (_t && _t.id === id && _t.left > 0) return true; } catch (e) { /* ignore */ }
    try {
      if (SK.DLC && typeof SK.DLC.isUnlocked === 'function') {
        if (SK.DLC.isUnlocked(d.productId || ('strat_' + id))) return true;
        if (SK.DLC.isUnlocked(PASS_ID)) return true;      /* 옛 묶음 패스 기록(테스트 기기) */
        /* v7.33 — 『여군사 패스』(4,900원 · 여군사 12인)를 사면 전원 열린다 */
        if (SK.DLC.isUnlocked('pass_strategist_pack')) return true;
      }
    } catch (e) { /* 상점이 아직 안 떴으면 잠금으로 본다 */ }
    return false;
  }
  function unlocked(def) {
    if (!def) return false;
    return owned(def.id);
  }
  SK.stratUnlocked = function (id) { return unlocked(BY_ID[id]); };
  /* 목록 창 바닥줄 — 몇 명 중 몇 명을 샀는지 */
  function ownedN() {
    if (SK.adminMode === true) return LIST.length;
    return LIST.filter(function (s) { return owned(s.id); }).length;
  }
  SK.stratOwnedN = ownedN;

  function ensure(s) {
    s = s || SK.state;
    if (!s) return null;
    var o = s.strategists;
    if (!o || typeof o !== 'object') {
      /* v7.33 — 옛 세이브는 '기본 참모(덕순) 임명'으로 읽는다.
         (하연이 유료가 되어 그대로 두면 참모가 비고, 옛 이용자가 보너스를 잃는다) */
      o = { active: FREE_ID, tour: 0 };
      s.strategists = o;
    }
    if (o.active && !BY_ID[o.active]) o.active = FREE_ID;
    /* v7.33 — 유료로 바뀐 하연·서령을 임명해 둔 옛 세이브는 기본 참모로 옮긴다 */
    if (o.active && !unlocked(BY_ID[o.active])) o.active = FREE_ID;   // 기본 무료 참모
    if (o.tour == null) o.tour = 0;
    return o;
  }
  SK.stratEnsure = function (s) { return ensure(s); };

  function activeDef() {
    var o = ensure();
    if (!o || !o.active) return null;
    var d = BY_ID[o.active];
    return unlocked(d) ? d : null;
  }
  SK.stratActive = function () {
    var d = activeDef();
    if (!d) return null;
    return {
      id: d.id, name: d.name, role: d.role, fx: d.fx,
      portrait: DIR + d.id + '.webp' + ASSET_Q, full: DIR + d.id + '_full.png',
      idle: poseUrl(d.id, 'idle'), think: poseUrl(d.id, 'think'), action: poseUrl(d.id, 'action'),
    };
  };
  /* 승전 결산 창에 붙는 '함께 기뻐하는' 한 줄 (js/battle.js battleModal 이 부른다).
     참모가 없으면 빈 문자열 — 창 모양이 달라지지 않는다. */
  SK.stratWinStrip = function () {
    var d = activeDef();
    if (!d) return '';
    return '<div class="strat-win-strip" data-strat="' + d.id + '">' +
        '<img class="sws-pic" src="' + poseUrl(d.id, 'action') + '" alt="' + d.name + ' 환호" loading="lazy" ' +
          'data-pose="action" onerror="this.style.visibility=\'hidden\'">' +
        '<div class="sws-tx"><b>🌸 ' + SK.stratLabel(d) + ' ' + d.name + ' — 승전을 함께 기뻐합니다</b>' +
          '<span>' + d.role + ' · ' + d.fx + '</span></div>' +
      '</div>';
  };
  SK.stratActiveId = function () { var d = activeDef(); return d ? d.id : null; };

  /* ── 보너스 값 하나 — 다른 파일이 읽는 유일한 자리 ── */
  var DOMESTIC_KEYS = { gold: 1, food: 1, conscript: 1, train: 1, order: 1, comfort: 1 };
  function stratPct(key) {
    var d = activeDef();
    if (!d) return 0;
    var v = Number(d.keys[key]) || 0;
    if (DOMESTIC_KEYS[key] && d.keys.domestic) v += Number(d.keys.domestic) || 0;
    return v;
  }
  SK.stratPct = stratPct;
  SK.stratOn = function (key) { return stratPct(key) > 0; };
  /* 매달 민심 회복분(정수) — advanceMonth */
  SK.stratLoyalty = function () {
    var d = activeDef();
    return d ? Math.max(0, Math.round(Number(d.keys.loyalty) || 0)) : 0;
  };
  /* v7.16 — 출진이 그 달에 바로 개전하므로 행군 단축은 더 쓰지 않는다 (옛 호출 호환용) */
  SK.stratMarchCut = function () { return 0; };
  /* 화면 표기용 — 이 참모의 보너스 한 줄 */
  SK.stratFxShort = function () {
    var d = activeDef();
    return d ? d.fx : '참모 없음';
  };

  /* ───────────── 임명 / 해제 ───────────── */
  function equip(id) {
    var s = SK.state;
    var o = ensure(s);
    var d = BY_ID[id];
    if (!s || !o || !d) return false;
    if (!unlocked(d)) {
      var pid = d.productId || ('strat_' + d.id);
      if (!storeOpen()) {
        if (SK.toast) SK.toast('『' + d.name + '』는 출시 준비 중입니다 — 여군사 단품은 상점이 열릴 때 판매합니다.');
        return false;
      }
      if (SK.toast) SK.toast('『' + d.name + '』는 ' + (d.price || UNIT_PRICE).toLocaleString('ko-KR') + '원 단품입니다 — 상점 [🌸 여군사]에서 구매하세요.');
      if (SK.DlcBilling && SK.DlcBilling.purchase) {
        var r = SK.DlcBilling.purchase(pid);
        /* v7.36 — 결제 브리지가 없으면 '정식 결제 연동 중' 안내만 (해금·지급 없음) */
        if (r === 'unavailable' && SK.DLC && SK.DLC.paySoon) { try { SK.DLC.paySoon(pid); } catch (e) { /* ignore */ } }
      }
      return false;
    }
    var before = o.active;
    o.active = d.id;
    if (SK.save) { try { SK.save(); } catch (e) { /* ignore */ } }
    if (before !== d.id) {
      if (SK.toast) SK.toast('🌸 참모 임명 — ' + d.name + ' · ' + d.fx);
      if (SK.sfx) { try { SK.sfx.play('coin'); } catch (e) { /* ignore */ } }
    }
    paintEntry();
    return true;
  }
  SK.stratEquip = function (id) { return equip(id); };
  function unequip() {
    var s = SK.state;
    var o = ensure(s);
    if (!s || !o || !o.active) return false;
    var d = BY_ID[o.active];
    o.active = null;
    if (SK.save) { try { SK.save(); } catch (e) { /* ignore */ } }
    if (SK.toast) SK.toast('참모 자리를 비웠습니다' + (d ? ' — ' + d.name + '의 보너스가 멈춥니다' : ''));
    paintEntry();
    return true;
  }
  SK.stratUnequip = unequip;

  /* ───────────── 성 화면 진입 줄 ───────────── */
  function paintEntry() {
    var btn = document.getElementById('btn-strat');
    if (!btn) return;
    var d = activeDef();
    var nm = document.getElementById('strat-name');
    var fx = document.getElementById('strat-fx');
    var face = document.getElementById('strat-face');
    if (nm) nm.textContent = d ? (SK.stratLabel(d) + ' · ' + d.name) : '참모 · 없음';
    if (fx) fx.textContent = d ? (d.role + ' · ' + d.fx) : '참모를 임명하면 내정·계략이 강해집니다';
    if (face) {
      var src = SK.stratFaceUrl(d ? d.id : FREE_ID);
      if (face.getAttribute('src') !== src) face.setAttribute('src', src);
    }
    btn.classList.toggle('off', !d);
  }
  SK.stratPaintEntry = paintEntry;

  /* ───────────── 전신 넘기기 창 (v6.58) ───────────── */
  /* v6.55 — 상점이 닫힌 기간(일반 유저)에는 가격 대신 '준비 중' 배지를 단다.
     테스트 기간에는 상점 자체가 관리자 모드에서만 열리므로, 일반 유저에게 결제로 이어지는
     문이 열려 있지 않다 — 눌렀을 때 막다른 길이 되지 않도록 문구를 나눈다. */
  function storeOpen() {
    try { return !!(SK.DLC && typeof SK.DLC.isOpen === 'function' && SK.DLC.isOpen()); } catch (e) { return false; }
  }
  /* v6.58 — 전신 넘기기(슬라이드) 창
     사용자: "사진들이 다 깨지네.. 전신으로 넘기면서 보게 하는게 좋을듯"
     ▸ 예전 3열 얼굴 격자는 256px 초상에서 얼굴만 잘라 105px 칸에 넣어 뭉개졌고,
       맨 위 [다시 보기] 버튼도 잘렸다. 이제 **한 번에 한 명**씩 전신 일러스트(…_full.png)를
       크게 띄우고 ‹ › 화살표 · 좌우 스와이프 · 12점 인디케이터로 넘긴다.
     ▸ 임명/해제·구매는 창 아래 고정 버튼(modal-actions)이 지금 보고 있는 사람에게 그대로 걸린다
       — 넘겨 보기만 하고, 마음에 드는 사람이 나왔을 때 한 번 누르면 된다. */
  var carIdx = 0;
  var carPose = 'idle';               /* v6.87 — 지금 보고 있는 동작(기본/계책/환호) */
  function badgeOf(d) { return storeOpen() ? ((d.price || UNIT_PRICE).toLocaleString('ko-KR') + '원') : '준비 중'; }
  function idxOf(id) { for (var i = 0; i < LIST.length; i++) if (LIST[i].id === id) return i; return -1; }
  function clampIdx(i) { i = Number(i) || 0; return Math.max(0, Math.min(LIST.length - 1, i)); }
  /* v6.87 — 지금 보이는 동작 외의 두 장을 미리 받아 둔다(사람당 최대 2장 · 한 번만).
     넘길 때마다 전부 받으면 36장(6MB)이 한꺼번에 내려오므로 한 명씩만 미리 받는다. */
  var warmed = {};
  function warmPoses(id, keep) {
    if (!id) return;
    POSES.forEach(function (p) {
      if (p === keep) return;
      var k = id + '_' + p;
      if (warmed[k]) return;
      warmed[k] = 1;
      try { var im = new Image(); im.decoding = 'async'; im.src = poseUrl(id, p); } catch (e) { /* ignore */ }
    });
  }
  function ctaLabel(d, on, open) {
    if (on) return '임명 해제';
    if (open) return '참모로 임명하기';
    return storeOpen() ? (badgeOf(d) + ' 단품 구매') : '출시 준비 중';
  }

  function carHtml() {
    return '<div class="strat-car">' +
        '<div class="sc-bar">' +
          '<span class="sc-now"></span>' +
          '<span class="sc-owned"></span>' +
        '</div>' +
        '<div class="sc-stage" id="sc-stage">' +
          '<div class="sc-pic"><img id="sc-pic" src="' + poseUrl((LIST[carIdx] || LIST[0]).id, carPose) + '" alt="" draggable="false"></div>' +
          '<button type="button" class="sc-nav prev" data-act="prev" aria-label="이전 여군사">‹</button>' +
          '<button type="button" class="sc-nav next" data-act="next" aria-label="다음 여군사">›</button>' +
          '<span class="sc-idx" id="sc-idx"></span>' +
          '<span class="sc-flag" id="sc-flag"></span>' +
        '</div>' +
        /* v6.87 — 1인 3동작: 지금 보고 있는 여군사의 동작을 직접 바꿀 수 있다.
           (상황에 따른 자동 전환은 투어·내정 조언·승전 창이 맡고, 이 창은 셋을 다 보이는 자리다) */
        '<div class="sc-poses" id="sc-poses" role="group" aria-label="동작 고르기">' +
          POSES.map(function (p) {
            return '<button type="button" class="sc-pose" data-pose="' + p + '" aria-label="' + POSE_LABEL[p] + ' 동작">' + POSE_LABEL[p] + '</button>';
          }).join('') +
        '</div>' +
        '<div class="sc-info">' +
          '<div class="sc-name-row"><b class="sc-name" id="sc-name"></b><small class="sc-hanja" id="sc-hanja"></small><em class="sc-tier" id="sc-tier"></em></div>' +
          '<p class="sc-role" id="sc-role"></p>' +
          '<ul class="sc-lines" id="sc-lines"></ul>' +
        '</div>' +
        '<div class="sc-dots" id="sc-dots" aria-label="여군사 빠른 이동">' + LIST.map(function (x, i) {
          return '<button type="button" class="sc-dot" data-dot="' + i + '" aria-label="' + (i + 1) + '번 ' + x.name + '"></button>';
        }).join('') + '</div>' +
        '<button type="button" class="strat-tour-btn" data-act="tour">📖 여군사 전신 튜토리얼 다시 보기</button>' +
      '</div>';
  }

  /* 지금 보고 있는 한 명을 화면에 그린다 (넘길 때마다 부른다) */
  function paintCar(m) {
    if (!m || !m.el) return;
    var d = LIST[carIdx];
    if (!d) return;
    var o = ensure();
    var on = !!(o && o.active === d.id);
    var open = unlocked(d);
    var q = function (sel) { return m.el.querySelector(sel); };
    var pic = q('#sc-pic');
    var pose = POSES.indexOf(carPose) < 0 ? 'idle' : carPose;
    var src = poseUrl(d.id, pose);
    if (pic && pic.getAttribute('src') !== src) {
      pic.setAttribute('src', src);
      pic.setAttribute('alt', d.name + ' ' + POSE_LABEL[pose] + ' 동작');
      pic.classList.remove('posein');
      void pic.offsetWidth;               /* 애니메이션 다시 시작 */
      pic.classList.add('posein');
    }
    /* 점프·양팔 벌림 포즈(aran_action 등)는 같은 높이에서 작아 보인다 — 발끝 기준으로 살짝 키운다 */
    if (pic) {
      var z = POSE_ZOOM[d.id + '_' + pose] || 1;
      pic.style.transform = Math.abs(z - 1) > 0.01 ? 'scale(' + z + ')' : '';
    }
    var poseBar = q('#sc-poses');
    if (poseBar) {
      poseBar.querySelectorAll('.sc-pose').forEach(function (b) {
        var onP = b.getAttribute('data-pose') === pose;
        b.classList.toggle('on', onP);
        b.setAttribute('aria-pressed', onP ? 'true' : 'false');
      });
    }
    /* 이 사람의 다른 두 동작을 미리 받아 둔다 — 동작을 바꿀 때 비지 않게 */
    warmPoses(d.id, pose);
    var stage = q('#sc-stage');
    if (stage) stage.classList.toggle('lock', !open);
    var idx = q('#sc-idx');
    if (idx) idx.textContent = (carIdx + 1) + ' / ' + LIST.length;
    var flag = q('#sc-flag');
    if (flag) {
      flag.textContent = on ? '임명 중' : (open ? (d.free ? '기본' : '특별') : '🔒 ' + badgeOf(d));
      flag.className = 'sc-flag' + (on ? ' on' : (open ? '' : ' lock'));
    }
    var nm = q('#sc-name'); if (nm) nm.textContent = d.name;
    var hj = q('#sc-hanja'); if (hj) hj.textContent = d.hanja;
    var tier = q('#sc-tier');
    if (tier) { tier.textContent = d.free ? '기본' : '특별'; tier.className = 'sc-tier' + (d.free ? ' free' : ''); }
    var role = q('#sc-role'); if (role) role.textContent = d.role + ' · ' + d.fx;
    var lines = q('#sc-lines');
    if (lines) lines.innerHTML = d.lines.map(function (t) { return '<li>' + t + '</li>'; }).join('');
    var now = q('.sc-now');
    if (now) {
      var act = activeDef();
      now.innerHTML = act ? ('지금 참모 · <b>' + act.name + '</b>') : '지금 참모 · <b class="none">없음</b>';
    }
    var owned = q('.sc-owned');
    if (owned) owned.textContent = ownedN() === LIST.length ? ('여군사 ' + LIST.length + '인 모두 해금') : ('여군사 ' + ownedN() + '/' + LIST.length + ' 해금');
    m.el.querySelectorAll('.sc-dot').forEach(function (b, i) {
      var x = LIST[i];
      var has = unlocked(x);
      b.className = 'sc-dot' + (i === carIdx ? ' cur' : '') + (has ? ' has' : '') + (o && o.active === x.id ? ' on' : '');
      b.setAttribute('aria-current', i === carIdx ? 'true' : 'false');
    });
    /* 창 아래 고정 버튼 = 지금 보고 있는 사람에 대한 동작 */
    var btn = m.el.querySelector('.modal-actions .btn');
    if (btn) btn.textContent = ctaLabel(d, on, open);
  }

  function slideTo(m, i) {
    carIdx = clampIdx(i);
    paintCar(m);
    if (SK.sfx) { try { SK.sfx.play('tap'); } catch (e) { /* ignore */ } }
  }

  /* 넘겨 보고 있는 사람에게 임명·해제·구매를 건다 */
  function actCurrent(m) {
    var d = LIST[carIdx];
    if (!d) return;
    var o = ensure();
    var on = !!(o && o.active === d.id);
    if (on) {
      unequip();
      paintCar(m);
      return;
    }
    if (unlocked(d)) {
      equip(d.id);
      paintCar(m);
      return;
    }
    /* 잠긴 여군사 — 상점이 열려 있으면 그 자리에서 단품 구매 흐름으로 */
    if (!storeOpen()) {
      if (SK.toast) SK.toast('여군사 단품은 상점이 열릴 때 판매합니다.');
      return;
    }
    var pid = d.productId || ('strat_' + d.id);
    var r = (SK.DlcBilling && SK.DlcBilling.purchase) ? SK.DlcBilling.purchase(pid) : 'unavailable';
    if (r === 'unavailable') {
      /* v7.36 — 상점이 공개되어도 결제 브리지가 없으면 구매 버튼과 같은 '정식 결제 연동 중' 안내만 띄운다 */
      if (SK.DLC && SK.DLC.paySoon) { try { SK.DLC.paySoon(pid); paintCar(m); return; } catch (e) { /* 아래 안내로 */ } }
      if (SK.toast) SK.toast('스토어 앱 정식 결제 연동 중입니다 (출시 후 결제 가능)');
    }
    paintCar(m);
  }

  function openPanel(startId) {
    var o = ensure();
    if (!o) { if (SK.toast) SK.toast('아직 판이 열리지 않았습니다.'); return null; }
    if (startId) { var i0 = idxOf(startId); if (i0 >= 0) carIdx = i0; }
    /* 처음 열 때는 임명 중인 사람부터 (없으면 처음 사람) */
    if (!startId) {
      var ai = o.active ? idxOf(o.active) : -1;
      if (ai >= 0 && carIdx === 0) carIdx = ai;
    }
    carIdx = clampIdx(carIdx);
    var m = SK.modal({
      kicker: '🌸 참모', title: '누구를 참모로 앉힐까', body: carHtml(), wide: true, dark: true,
      cls: 'strat-modal',
      actions: [
        { label: '참모로 임명하기', primary: true, keepOpen: true, onClick: function () { actCurrent(m); } },
        { label: '닫기', ghost: true },
      ],
    });
    if (!m || !m.el) return m;
    paintCar(m);
    var prev = m.el.querySelector('.sc-nav.prev');
    var next = m.el.querySelector('.sc-nav.next');
    if (prev) prev.onclick = function () { slideTo(m, carIdx - 1 < 0 ? LIST.length - 1 : carIdx - 1); };
    if (next) next.onclick = function () { slideTo(m, carIdx + 1 > LIST.length - 1 ? 0 : carIdx + 1); };
    m.el.querySelectorAll('.sc-dot').forEach(function (b) {
      b.onclick = function () { slideTo(m, Number(b.dataset.dot)); };
    });
    /* v6.87 — 동작(기본/계책/환호) 고르기 */
    m.el.querySelectorAll('.sc-pose').forEach(function (b) {
      b.onclick = function () {
        carPose = b.getAttribute('data-pose') || 'idle';
        paintCar(m);
        if (SK.sfx) { try { SK.sfx.play('tap'); } catch (e) { /* ignore */ } }
      };
    });
    var tb = m.el.querySelector('[data-act="tour"]');
    if (tb) tb.onclick = function () {
      m.close();
      if (SK.stratTour && SK.stratTour.open) SK.stratTour.open(true);
    };
    /* 좌우 스와이프 — 손가락을 34px 넘게 밀면 다음/이전 (세로 스크롤은 그대로) */
    var stage = m.el.querySelector('#sc-stage');
    if (stage) {
      var sx = null, sy = null;
      stage.addEventListener('pointerdown', function (e) { sx = e.clientX; sy = e.clientY; });
      stage.addEventListener('pointerup', function (e) {
        if (sx == null) return;
        var dx = e.clientX - sx, dy = e.clientY - sy;
        sx = null; sy = null;
        if (Math.abs(dx) < 34 || Math.abs(dx) < Math.abs(dy)) return;
        slideTo(m, carIdx + (dx < 0 ? 1 : -1));
      });
      stage.addEventListener('pointercancel', function () { sx = null; sy = null; });
    }
    return m;
  }
  SK.stratOpen = openPanel;

  /* 옛 이름 — 상세 창은 이제 전신 넘기기 창의 그 자리다 */
  function openDetail(id, parent) {
    var i = idxOf(id);
    if (i < 0) return null;
    carIdx = i;
    if (parent && parent.close) { try { parent.close(); } catch (e) { /* ignore */ } }
    return openPanel(id);
  }
  SK.stratDetail = openDetail;

  /* ───────────── 전장 아우라 (js/battle.js 가 전장을 열 때 한 번 부른다) ───────────── */
  SK.stratBattleAura = function (B, type) {
    var d = activeDef();
    if (!d || !B || !B.units) return null;
    var fx = {
      magic: (Number(d.keys.magic) || 0) / 100,
      morale: Number(d.keys.morale) || 0,
      ji: (Number(d.keys.ploy) || 0) / 100,
      naval: (Number(d.keys.naval) || 0) / 100,
    };
    B.stratFx = fx;
    B.stratName = d.name;
    var any = false;
    B.units.forEach(function (u) {
      if (!u || u.side !== 'ally' || !u.alive) return;
      if (fx.morale) {
        u.moraleMax = (u.moraleMax || 100) + fx.morale;
        u.morale = Math.min(u.moraleMax, (u.morale == null ? 100 : u.morale) + fx.morale);
        any = true;
      }
      if (fx.ji) { u.ji = Math.round(u.ji * (1 + fx.ji)); any = true; }
      if (fx.naval && (type === 'naval' || type === 'ford')) { u.def = u.def * (1 + fx.naval); any = true; }
    });
    if (any && SK.toast) {
      var bits = [];
      if (fx.morale) bits.push('사기 +' + fx.morale);
      if (fx.ji) bits.push('계략 +' + Math.round(fx.ji * 100) + '%');
      if (fx.naval && (type === 'naval' || type === 'ford')) bits.push('수전 방어 +' + Math.round(fx.naval * 100) + '%');
      if (fx.magic) bits.push('화계 +' + Math.round(fx.magic * 100) + '%');
      setTimeout(function () { try { SK.toast('🌸 ' + SK.stratLabel(d) + ' ' + d.name + ' — ' + bits.join(' · ')); } catch (e) { /* ignore */ } }, 1200);
    }
    return fx;
  };

  /* ───────────── 연결 ───────────── */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var b = t.closest('#btn-strat');
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    openPanel();
  }, true);

  /* 성 화면을 열 때마다 이름·초상이 맞도록 가볍게 되칠한다 */
  setInterval(function () { try { paintEntry(); } catch (e) { /* ignore */ } }, 1200);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(paintEntry, 80); });
  else setTimeout(paintEntry, 80);
})(typeof window !== 'undefined' ? window : this);
