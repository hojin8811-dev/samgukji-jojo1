/* =====================================================================
 * 《삼국지-꼬마영웅 난타전》 v6.53 — 🌸 여군사(참모) 시스템 (js/strategists_v653.js)
 *
 *  성에 상주하는 **여군사(참모)** 한 명을 임명해 내정·계략을 돕게 한다.
 *  · 903명 장수 풀(SK.GENERALS)과 완전히 별도다 — 출진·주점·적 AI 어디에도 나오지 않고
 *    전장에 서지도 않는다. 오직 '성의 참모 자리' 하나만 쓴다.
 *  · 기본 2인은 처음부터 열려 있다: 하연(세금·군량 +5%) · 서령(징병·훈련 +5%)
 *  · 특별 10인은 **1인 단품 판매**(v6.55 — 묶음 『여군사 패스』를 거두고 단품으로 바꿈).
 *    상품 ID 'strat_<id>' (예: strat_cheongran) · 가격은 아래 UNIT_PRICE 한 곳에서 정한다.
 *    관리자 모드에서는 전원 해금.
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
 *  세이브: s.strategists = { active: 'hayeon', tour: 0 }. 이 필드가 없는 옛 세이브는
 *  하연을 임명한 것으로 읽는다(수치·구조 그대로 — 이관 코드 없음).
 * ===================================================================== */
(function (g) {
  'use strict';
  var SK = g.SK || (g.SK = {});
  var DIR = 'assets/strategists/';
  var PASS_ID = 'pass_strategist';   /* v6.55 — 더 이상 팔지 않는다. 테스트 기간에 묶음 패스를 해금했던
                                          기기 기록만 전원 해금으로 인정한다(옛 검수 데이터 보호) */
  var UNIT_PRICE = 1900;             /* v6.55 — 특별 여군사 1인 단품 가격 정본 (여기 한 곳만 고치면 상점·결제가 함께 바뀜) */

  /* ───────────── 명부 ─────────────
     keys — 위 머리말의 키와 값(퍼센트 포인트). desc 는 상세 창에 줄 단위로 적는다. */
  var LIST = [
    {
      id: 'hayeon', name: '하연', hanja: '夏娟', role: '백성 서기', tier: '기본', free: true,
      keys: { gold: 5, food: 5 },
      fx: '세금·군량 +5%',
      lines: ['세금(금 수입) +5%', '군량 수확·농원 생산 +5%'],
      desc: '읍의 호적과 장부를 홀로 맡아 온 서기. 숫자를 쥐고 있어 백성의 형편을 누구보다 먼저 안다.',
      quote: '“장부는 거짓말을 하지 않아요. 그러니 장부부터 봐요, 군주님.”',
    },
    {
      id: 'seoryeong', name: '서령', hanja: '瑞靈', role: '병부 기록관', tier: '기본', free: true,
      keys: { conscript: 5, train: 5 },
      fx: '징병·훈련 +5%',
      lines: ['징병량 +5%', '병사 훈련도 +5%'],
      desc: '병부의 징병 장부와 훈련 일지를 관리하는 기록관. 누가 어디서 몇 명을 끌어올 수 있는지 통째로 외우고 있다.',
      quote: '“명부만 있으면 병사는 모입니다. 훈련은 제가 시킬게요.”',
    },
    {
      id: 'cheongran', name: '청란', hanja: '靑蘭', role: '경위대장', tier: '특별',
      keys: { order: 20, comfort: 20, loyalty: 1 },
      fx: '민심·치안',
      lines: ['치안 상승 +20%', '백성 위로(민심) +20%', '매달 민심 +1'],
      desc: '야간 순찰과 시장 단속을 맡아 온 경위대장. 백성의 불만이 터지기 전에 대화로 눅이는 데 능하다.',
      quote: '“칼을 뽑기 전에 한 번 웃어 보세요. 그게 치안이에요.”',
    },
    {
      id: 'seolhwa', name: '설화', hanja: '雪花', role: '시전 행수', tier: '특별',
      keys: { gold: 12 },
      fx: '상업 수입 +12%',
      lines: ['세금·시장 수입 +12%'],
      desc: '다섯 도시의 시전을 돌며 값과 물량을 맞춰 온 행수. 상인의 말버릇과 눈치를 꿰뚫는다.',
      quote: '“값은 사람 마음에서 정해지는 거예요. 마음을 읽으면 이익이 보여요.”',
    },
    {
      id: 'soeun', name: '소은', hanja: '昭隱', role: '밀정 두목', tier: '특별',
      keys: { ploy: 12, spy: 1 },
      fx: '정찰·계략',
      lines: ['아군 계략 위력 +12%', '적 성 사정을 늘 훤히 (첩보 상시)'],
      desc: '낮에는 약재상, 밤에는 밀정. 적 성의 곡식 값과 성문 교대 시간까지 편지로 올려 보낸다.',
      quote: '“성문은 자정에 한 번 바뀌어요. 그때가 우리가 아는 시간입니다.”',
    },
    {
      id: 'chaerin', name: '채린', hanja: '彩麟', role: '수군 참모', tier: '특별',
      keys: { naval: 10, supply: 15 },
      fx: '수전·원정 보급',
      lines: ['수전·도하에서 아군 방어 +10%', '출진·원정 보급 소모 −15%'],
      desc: '강어귀에서 배를 몰고 자란 참모. 조수와 물길을 읽어 부대를 마르지 않는 길로 안내한다.',
      quote: '“물길은 지도에 없어요. 제 등에 새겨져 있죠.”',
    },
    {
      id: 'aran', name: '아란', hanja: '雅蘭', role: '보물 사냥꾼', tier: '특별',
      keys: { search: 30 },
      fx: '보물·명마 탐색 ↑',
      lines: ['탐색에서 보물이 나올 확률 +30%'],
      desc: '옛 무덤과 폐사지를 뒤져 명마와 비보를 캐내는 사냥꾼. 산길의 냄새만으로 수확을 안다.',
      quote: '“여기 땅이 이상해요. 한 자만 파 보면 뭐가 나올걸요?”',
    },
    {
      id: 'yeonhwa', name: '연화', hanja: '蓮花', role: '군악수', tier: '특별',
      keys: { morale: 12, loyalty: 1 },
      fx: '사기·충성 회복',
      lines: ['전장에 들어설 때 아군 사기 +12', '매달 민심 +1'],
      desc: '북과 피리를 함께 다루는 군악수. 한 곡으로 지친 군사의 어깨를 펴게 한다.',
      quote: '“북이 울리면 발이 먼저 움직여요. 마음은 그 뒤에 따라오고요.”',
    },
    {
      id: 'jua', name: '주아', hanja: '珠娥', role: '역참 장교', tier: '특별',
      keys: { speed: 1, encounter: 25 },
      fx: '행군 속도·인카운터',
      lines: ['행군 개월 수 1개월 단축(최소 1개월)', '탐색 인카운터 확률 +25%'],
      desc: '역참의 말과 갈아타는 지점을 줄줄이 아는 장교. 부대가 쉬어야 할 곳과 달려야 할 곳을 안다.',
      quote: '“말은 아끼라고 있는 게 아니에요. 때에 맞게 쓰라고 있죠.”',
    },
    {
      id: 'danbi', name: '단비', hanja: '丹菲', role: '의관', tier: '특별',
      keys: { wound: 12, healRate: 25 },
      fx: '부상병 회복',
      lines: ['전사 대신 부상병으로 남는 비율 +12%p', '부상병 달마다 회복 +25%'],
      desc: '군영의 의관. 죽을 병사도 살려 내어 다시 창을 들게 한다.',
      quote: '“숨이 붙어 있으면 제 일은 아직 안 끝난 거예요.”',
    },
    {
      id: 'eunseo', name: '은서', hanja: '銀書', role: '내정 총괄', tier: '특별',
      keys: { domestic: 8 },
      fx: '올내정 효율 +8%',
      lines: ['금·군량·징병·훈련·치안 +8%'],
      desc: '여섯 성의 장부를 한 손에 들고 도는 내정 총괄. 어느 성이 무엇을 먼저 손봐야 하는지 안다.',
      quote: '“일은 벌이는 사람보다 마무리하는 사람이 필요해요.”',
    },
    {
      id: 'biyeon', name: '비연', hanja: '飛燕', role: '천문관', tier: '특별',
      keys: { magic: 12 },
      fx: '기상·화계·행운',
      lines: ['아군 계략·화계 피해 +12%'],
      desc: '밤하늘의 별과 바람을 읽어 불길을 부르는 천문관. 바람이 바뀌는 순간을 놓치지 않는다.',
      quote: '“오늘 밤은 북서풍이에요. 불을 놓기에 딱 좋은 바람이죠.”',
    },
  ];
  var BY_ID = {};
  LIST.forEach(function (s) {
    BY_ID[s.id] = s;
    /* v6.55 — 특별 10인은 1인 단품 상품을 갖는다 (기본 2인은 무료라 상품 없음) */
    if (!s.free) {
      s.productId = s.productId || ('strat_' + s.id);
      if (s.price == null) s.price = UNIT_PRICE;
    }
  });
  SK.STRATEGISTS = LIST;
  SK.STRATEGIST_BY_ID = BY_ID;
  SK.STRATEGIST_PASS = PASS_ID;
  SK.STRATEGIST_PRICE = UNIT_PRICE;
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
    try {
      if (SK.DLC && typeof SK.DLC.isUnlocked === 'function') {
        if (SK.DLC.isUnlocked(d.productId || ('strat_' + id))) return true;
        if (SK.DLC.isUnlocked(PASS_ID)) return true;      /* 옛 묶음 패스 기록(테스트 기기) */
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
      /* 옛 세이브 — 하연을 임명한 것으로 읽는다 */
      o = { active: 'hayeon', tour: 0 };
      s.strategists = o;
    }
    if (o.active && !BY_ID[o.active]) o.active = null;
    if (o.active && !unlocked(BY_ID[o.active])) o.active = null;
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
    return d ? { id: d.id, name: d.name, role: d.role, fx: d.fx, portrait: DIR + d.id + '.webp', full: DIR + d.id + '_full.png' } : null;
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
  /* 행군 개월 단축분 — startMarch */
  SK.stratMarchCut = function () {
    var d = activeDef();
    return d ? Math.max(0, Math.round(Number(d.keys.speed) || 0)) : 0;
  };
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
        if (SK.toast) SK.toast('『' + d.name + '』는 출시 준비 중입니다 — 특별 여군사 단품은 상점이 열릴 때 판매합니다.');
        return false;
      }
      if (SK.toast) SK.toast('『' + d.name + '』는 ' + (d.price || 1900).toLocaleString('ko-KR') + '원 단품입니다 — 상점 [🌸 여군사]에서 구매하세요.');
      if (SK.DlcBilling && SK.DlcBilling.purchase) {
        var r = SK.DlcBilling.purchase(pid);
        if (r === 'unavailable' && SK.DLC && SK.DLC.openShop) { try { SK.DLC.openShop('strat'); } catch (e) { /* ignore */ } }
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
    if (nm) nm.textContent = d ? '여군사 · ' + d.name : '여군사 · 참모 없음';
    if (fx) fx.textContent = d ? (d.role + ' · ' + d.fx) : '참모를 임명하면 내정·계략이 강해집니다';
    if (face) {
      var src = DIR + (d ? d.id : 'hayeon') + '.webp';
      if (face.getAttribute('src') !== src) face.setAttribute('src', src);
    }
    btn.classList.toggle('off', !d);
  }
  SK.stratPaintEntry = paintEntry;

  /* ───────────── 목록 창 ───────────── */
  /* v6.55 — 상점이 닫힌 기간(일반 유저)에는 가격 대신 '준비 중' 배지를 단다.
     테스트 기간에는 상점 자체가 관리자 모드에서만 열리므로, 일반 유저에게 결제로 이어지는
     문이 열려 있지 않다 — 눌렀을 때 막다른 길이 되지 않도록 문구를 나눈다. */
  function storeOpen() {
    try { return !!(SK.DLC && typeof SK.DLC.isOpen === 'function' && SK.DLC.isOpen()); } catch (e) { return false; }
  }
  function cardHtml(d) {
    var o = ensure();
    var on = o && o.active === d.id;
    var open = unlocked(d);
    var badge = storeOpen() ? ((d.price || 1900).toLocaleString('ko-KR') + '원') : '준비 중';
    return '<button type="button" class="strat-card' + (on ? ' on' : '') + (open ? '' : ' lock') + '" data-sid="' + d.id + '">' +
      '<span class="strat-th"><img src="' + DIR + d.id + '.webp" alt="" loading="lazy">' +
        (open ? '' : '<i class="strat-lock" aria-hidden="true">🔒</i>') + '</span>' +
      '<b>' + d.name + ' <i>' + (d.free ? '기본' : '특별') + '</i></b>' +
      '<span class="strat-role">' + d.role + '</span>' +
      '<em class="strat-fx">' + d.fx + '</em>' +
      (on ? '<u class="strat-badge">임명 중</u>' : (open ? '' : '<u class="strat-badge lock">' + badge + '</u>')) +
      '</button>';
  }

  function openPanel() {
    var o = ensure();
    if (!o) { if (SK.toast) SK.toast('아직 판이 열리지 않았습니다.'); return null; }
    var d = activeDef();
    var body =
      '<div class="strat-wrap">' +
        '<div class="strat-now' + (d ? '' : ' empty') + '">' +
          '<span class="strat-now-th"><img src="' + DIR + (d ? d.id : 'hayeon') + '.webp" alt=""></span>' +
          '<span class="strat-now-tx">' +
            '<small>지금 참모</small>' +
            '<b>' + (d ? d.name + ' <i>' + d.role + '</i>' : '아무도 임명하지 않았습니다') + '</b>' +
            '<em>' + (d ? d.fx : '카드를 눌러 한 명을 임명하세요') + '</em>' +
          '</span>' +
          (d ? '<button type="button" class="strat-mini" data-act="unequip">해제</button>' : '') +
        '</div>' +
        '<p class="strat-note">참모는 <b>전장에 나가지 않습니다</b>. 성에 남아 내정·계략만 돕고, <b>한 번에 한 명</b>만 임명할 수 있습니다. 특별 여군사 10인은 <b>1인 단품</b>이며, 하연·서령 두 명은 처음부터 무료입니다.</p>' +
        '<div class="strat-foot">' +
          '<button type="button" class="strat-tour-btn" data-act="tour">📖 여군사 전신 튜토리얼 다시 보기</button>' +
          '<span class="strat-foot-n">' + (ownedN() === LIST.length ? '여군사 ' + LIST.length + '인 모두 해금' : ('여군사 ' + ownedN() + '/' + LIST.length + ' 해금 · ' + (storeOpen() ? '상점 [🌸 여군사]' : '특별 10인 출시 준비 중'))) + '</span>' +
        '</div>' +
        '<div class="strat-grid">' + LIST.map(cardHtml).join('') + '</div>' +
      '</div>';
    var m = SK.modal({
      kicker: '🌸 여군사', title: '누구를 참모로 앉힐까', body: body, wide: true, dark: true,
      cls: 'strat-modal',
      actions: [{ label: '닫기' }],
    });
    if (!m || !m.el) return m;
    m.el.querySelectorAll('.strat-card[data-sid]').forEach(function (b) {
      b.onclick = function () { openDetail(b.dataset.sid, m); };
    });
    var un = m.el.querySelector('[data-act="unequip"]');
    if (un) un.onclick = function () { unequip(); m.close(); openPanel(); };
    var tb = m.el.querySelector('[data-act="tour"]');
    if (tb) tb.onclick = function () {
      m.close();
      if (SK.stratTour && SK.stratTour.open) SK.stratTour.open(true);
    };
    return m;
  }
  SK.stratOpen = openPanel;

  function openDetail(id, parent) {
    var d = BY_ID[id];
    if (!d) return null;
    var o = ensure();
    var on = o && o.active === d.id;
    var open = unlocked(d);
    var body =
      '<div class="strat-detail">' +
        '<div class="strat-art"><img src="' + DIR + d.id + '_full.png" alt="' + d.name + ' 전신"></div>' +
        '<div class="strat-info">' +
          '<p class="strat-dk">' + (d.free ? '기본 여군사' : '특별 여군사') + ' · ' + d.role + '</p>' +
          '<h4 class="strat-dn">' + d.name + ' <small>' + d.hanja + '</small></h4>' +
          '<ul class="strat-lines">' + d.lines.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>' +
          '<p class="strat-desc">' + d.desc + '</p>' +
          '<p class="strat-quote">' + d.quote + '</p>' +
        '</div>' +
      '</div>';
    /* 목록 창이 뒤에 겹쳐 두 겹이 되지 않게 먼저 닫는다 ([목록]으로 돌아온다) */
    if (parent && parent.close) { try { parent.close(); } catch (e) { /* ignore */ } }
    var acts = [];
    if (!open && !storeOpen()) {
      acts.push({ label: '출시 준비 중', primary: true, onClick: function () {
        if (SK.toast) SK.toast('특별 여군사 단품은 상점이 열릴 때 판매합니다.');
      } });
    } else if (!open) {
      var price = (d.price || 1900).toLocaleString('ko-KR');
      acts.push({ label: price + '원 단품 구매', primary: true, onClick: function () {
        var pid = d.productId || ('strat_' + d.id);
        var r = (SK.DlcBilling && SK.DlcBilling.purchase) ? SK.DlcBilling.purchase(pid) : 'unavailable';
        if (r === 'unavailable') {
          if (SK.toast) SK.toast('웹에서는 바로 결제할 수 없습니다 — 상점 [🌸 여군사]의 테스트 해금으로 확인하세요.');
          if (SK.DLC && SK.DLC.openShop) { try { SK.DLC.openShop('strat'); } catch (e) { /* ignore */ } }
        }
      } });
    } else if (on) {
      acts.push({ label: '임명 해제', onClick: function () { unequip(); openPanel(); } });
    } else {
      acts.push({ label: '이 사람을 참모로', primary: true, onClick: function () {
        equip(d.id); openPanel();
      } });
    }
    acts.push({ label: '목록', ghost: true, onClick: function () { openPanel(); } });
    var m = SK.modal({
      kicker: '🌸 여군사 · ' + d.role, title: d.name, body: body, wide: true, dark: true, cls: 'strat-modal',
      actions: acts,
    });
    return m;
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
      setTimeout(function () { try { SK.toast('🌸 여군사 ' + d.name + ' — ' + bits.join(' · ')); } catch (e) { /* ignore */ } }, 1200);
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
