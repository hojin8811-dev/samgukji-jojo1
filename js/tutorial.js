/* =====================================================================
 * 《삼국지-꼬마영웅 난타전》 v6.65 — 🎓 입문 튜토리얼 (js/tutorial.js)
 *  내정 풀사이클 → 짧은 전장 체험까지 한 편으로 잇는 입문 모드.
 *
 *  표지 [새로 시작] 아래 [🎓 튜토리얼] 버튼으로 들어온다.
 *  · 진류(아군, 소도시 6칸 전부 공터 · 금 3,000 · 군량 5,000 · 장수 12명)
 *    ↔ 허창(재야 수비병 1,200 · 1중 성벽) 두 거점만 쓰는 작은 판.
 *  · 8단계 미션 (사용자 지시 2026-12-07의 6단계를, v6.91에 위로·징병·훈련을 하나씩 떼어 8단계로):
 *      1) 빈터에 기본 6종 건물 — 시장·농원·병영·주점·연병장·순찰소 (진행 x/6 표시)
 *      2) 6곳에 전체 인원 배치 ([＋ 빈 자리 자동 배치] 또는 개별 배속)
 *      3) 남은 인원으로 백성 위로 · 군사 징병 · 군사 훈련 (각 1회)
 *      4) 남는 인원으로 [인사·탐색] → 탐색
 *      5) [다음 달]로 턴 종료 → 주점 배속으로 인한 등용 성공/실패 결과 확인
 *      6) [군사] → [출진]으로 허창 공성 → 짧은 전장 체험 → 승리
 *    마지막에 “이렇게 내정을 다스리고 군사를 늘려 영지를 늘리세요” 안내 후 퇴장.
 *
 *  ── v6.91 (2026-12-13) — 3단계를 명령 하나씩 분리 (사용자 제보 반영) ──────────
 *   3단계가 `백성 위로 + 징병 + 훈련` 세 명령을 한 단계에 묶고 있어서, 백성 위로만
 *   하면 단계가 안 넘어가고 카드를 접으면 ✓ 표시마저 사라져 "안 넘어간다"로 보였다.
 *   → 3·4·5단계를 백성 위로 / 징병 / 훈련으로 나누고, 각 명령 1회로 바로 다음 단계로
 *     넘어간다. 순서를 바꿔 먼저 해 둔 명령은 그 단계에 오는 즉시 자동 통과시킨다.
 *   → 접힌(한 줄) 상태에서도 현재 단계 목표+진행을 한 줄로 남기고,
 *     명령 결과창이 떠 있는 동안에는 창 안에 "닫으면 이어집니다" 한 줄을 넣어
 *     화면이 멈춘 것처럼 보이지 않게 했다. (전체 8단계)
 *  · 본편 세이브(SAVE_KEY 'samgukji-jojo-v4-save')와 완전히 분리:
 *      - 튜토리얼 중 SK.save()는 전용 키(sk_tutorial_v598)로만 적는다
 *      - 전투 이탈 복구 스냅샷(SNAP_KEY)도 건드리지 않고, 시작 전 값을 되돌려 놓는다
 *      - 나가면 SK.state와 진류의 원래 성 규모(type)를 본편 값으로 되돌린다
 *  · SK.isTutorial() 가드 — 천하통일·보스 침공·광고·초보 3단계 배너가 이 판에서 돌지 않는다.
 * ===================================================================== */
(function (g) {
  'use strict';
  var SK = g.SK || (g.SK = {});

  var TKEY = 'sk_tutorial_v598';            /* 튜토리얼 전용 저장 (본편과 분리) */
  var SNAP_KEY = 'samgukji-jojo-battle-snap-v1';
  var HOME = 'chenliu';                     /* 진류 (아군) */
  var FOE = 'xuchang';                      /* 허창 (재야) */

  /* v6.65 — 스샷의 `장수 12` 감각: 군주 조조 + 위나라 초기 장수 11명 */
  var HEROES = ['조조', '하후돈', '하후연', '조인', '조홍', '악진',
    '이전', '우금', '곽가', '순욱', '정욱', '전위'];
  /* 주점 재야 풀 — 다음 달 주점 배속이 반드시 한 명을 협상하도록 확실히 앉혀 둔다 */
  var TALENTS = ['허저', '전만', '조휴'];
  var BASE6 = ['market', 'farm', 'barracks', 'tavern', 'training', 'patrol'];
  var BUILD_NAME = { market: '시장', farm: '농원', barracks: '병영', tavern: '주점', training: '연병장', patrol: '순찰소' };
  var HOME_GOLD = 3000, HOME_FOOD = 5000, HOME_TROOPS = 8000;
  var FOE_TROOPS = 1200;
  var TOTAL_STEPS = 8;

  var T = {
    active: false, step: 0, sub: '', prevState: null, prevSnap: null, prevType: null,
    timer: 0, inBattle: false, won: false,
    done: { comfort: false, recruit: false, train: false, explore: false },
    tavern: null, monthSeen: false, monthDone: false, before5: null, hint: '',
    waitTicks: 0, justActed: 0,
  };

  var STEPS = {
    1: { tag: '1/8 · 기본 건물', text: '진류의 <b>공터(＋)</b>를 눌러 <b>기본 건물 6종</b>을 지으세요 — 시장 · 농원 · 병영 · 주점 · 연병장 · 순찰소' },
    2: { tag: '2/8 · 인원 배치', text: '지은 건물 <b>6곳</b>에 장수를 앉히세요 — <b>[＋ 빈 자리 자동 배치]</b>을 누르면 알맞은 장수가 한 번에 앉습니다' },
    3: { tag: '3/8 · 백성 위로', text: '남은 장수로 <b>[시설 관리] → [백성 위로]</b>를 <b>한 번</b> 하세요 — 한 번이면 바로 다음 단계(징병)로 넘어갑니다' },
    4: { tag: '4/8 · 징병', text: '<b>[군사] → [징병]</b>으로 병력을 늘리세요 — <b>한 번</b>이면 바로 다음 단계(훈련)로 넘어갑니다' },
    5: { tag: '5/8 · 훈련', text: '<b>[군사] → [훈련]</b>으로 병사 훈련도를 올리세요 — <b>한 번</b>이면 바로 다음 단계(탐색)로 넘어갑니다' },
    6: { tag: '6/8 · 탐색', text: '남는 인원을 <b>[인사·탐색] → 탐색</b>으로 산야에 보내 보물·인재를 찾으세요' },
    7: { tag: '7/8 · 다음 달', text: '<b>[다음 달]</b>을 눌러 달을 넘기고 <b>주점 배속</b>이 데려온 등용 결과를 확인하세요' },
    8: { tag: '8/8 · 출진', text: '<b>[군사] → [출진]</b>으로 허창(수비병 1,200)을 치세요 — 짧은 격자 전장이 열립니다' },
  };
  /* 단계를 마쳤을 때 띄우는 한 줄 — 다음에 무엇을 누를지 바로 알려 준다 */
  var ADV_NOTE = {
    1: '기본 건물 6곳 완성! 이제 장수를 배치하세요',
    2: '건물마다 담당이 앉았습니다 — 이제 [시설 관리] → [백성 위로]를 한 번 하세요',
    3: '백성 위로 완료! 다음은 [군사] → [징병]입니다',
    4: '징병 완료! 다음은 [군사] → [훈련]입니다',
    5: '훈련 완료! 이제 [인사·탐색] → 탐색입니다',
    6: '탐색 완료! [다음 달]로 달을 넘겨 주점 등용 결과를 보세요',
    7: '달을 넘겼습니다 — 이제 [군사] → [출진]으로 허창을 칩니다',
  };

  /* ───────────── 저장 분리 ───────────── */
  var saveHooked = false;
  function hookSave() {
    if (saveHooked || typeof SK.save !== 'function') return;
    saveHooked = true;
    var orig = SK.save;
    SK.save = function () {
      if (T.active) {
        try { localStorage.setItem(TKEY, JSON.stringify(SK.state)); } catch (e) { /* ignore */ }
        return;
      }
      return orig.apply(this, arguments);
    };
  }
  hookSave();

  /* 허창은 대도시(3중 성벽)지만, 입문에서는 1중 성벽의 작은 전장으로 연다 */
  var ringsHooked = false;
  function hookRings() {
    if (ringsHooked || typeof SK.siegeRingsOfCity !== 'function') return;
    ringsHooked = true;
    var orig = SK.siegeRingsOfCity;
    SK.siegeRingsOfCity = function (city) {
      if (T.active && city && city.id === FOE) return 1;
      return orig.apply(this, arguments);
    };
  }
  hookRings();

  /* v6.65 — 미션 6단계 전에는 [출진]을 잠근다 (입문 판에서 다른 성을 치면 안내가 어긋난다) */
  var sortieHooked = false;
  function hookSortie() {
    if (sortieHooked || typeof SK.openSortiePrep !== 'function') return;
    sortieHooked = true;
    var orig = SK.openSortiePrep;
    SK.openSortiePrep = function (targetId, fromCityId) {
      if (T.active && T.step < 8) {
        SK.sfx.play && SK.sfx.play('deny');
        SK.toast('먼저 내정 미션을 마쳐 주세요 — 8단계에서 허창으로 출진합니다.');
        return;
      }
      return orig.apply(this, arguments);
    };
  }

  /* v6.91 — 명령 결과창이 떠 있는 동안 배너는 창(z80) 아래에 가리고, 하단 명령줄은 창이 막는다.
     그래서 화면이 멈춘 것처럼 보였다(제보). 튜토리얼 중에 뜼는 다른 창에는
     '결과를 확인하고 창을 닫으면 이어집니다' 한 줄을 창 안에 붙인다. (튜토리얼 자신의 창은 tutOwn 로 제외) */
  var modalHooked = false;
  function hookModal() {
    if (modalHooked || typeof SK.modal !== 'function') return;
    modalHooked = true;
    var orig = SK.modal;
    SK.modal = function (opts) {
      var m = orig.apply(SK, arguments);
      try {
        /* 명령을 막 마친 직후(5초 안)에 뜨는 창만 '결과창'으로 보고 한 줄을 붙인다.
           건설 목록처럼 '고르는' 창에는 붙이지 않는다. */
        if (T.active && opts && !opts.tutOwn && m && m.el && m.el.querySelector && (Date.now() - (T.justActed || 0) < 5000)) {
          var body = m.el.querySelector('.modal-body');
          if (body && !body.querySelector('.tut-inwin')) {
            var p = document.createElement('p');
            p.className = 'tut-inwin';
            p.innerHTML = '🎓 <b>튜토리얼</b> — 결과를 확인하고 창을 닫으면 미션 배너가 이어집니다';
            body.insertBefore(p, body.firstChild);
          }
        }
      } catch (e) { /* 창을 막지 않는다 */ }
      return m;
    };
  }
  hookModal();
  hookSortie();

  /* ───────────── 상태 만들기 ───────────── */
  /* 받침에 맞는 조사만 돌려준다 (이름은 따로 적고 조사만 붙일 때) */
  function hasBatchim(word) {
    var w = String(word || '').trim();
    if (!w) return false;
    var c = w.charCodeAt(w.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return false;
    return (c - 0xAC00) % 28 !== 0;
  }
  function josaSuffix(word, kind) {
    var b = hasBatchim(word);
    if (kind === 'i') return b ? '이' : '가';
    if (kind === 'eul') return b ? '을' : '를';
    return b ? '은' : '는';
  }

  /* 본편 세력 수 — 기본 시나리오(190)의 실제 세력 수. 데이터가 늘어도 마무리 안내가 틀리지 않게 센다.
     (SK.FACTIONS 는 중립·기본 세력만 담은 최소 사전이라 세는 데 쓰지 않는다) */
  function factionCount() {
    try {
      var sc = (SK.HIST && SK.HIST[0]) || null;
      var n = sc && sc.factions ? sc.factions.length : 0;
      return n > 0 ? n : 28;
    } catch (e) { return 28; }
  }

  function talentIdOf(name) {
    var g0 = (SK.GENERALS || []).filter(function (x) { return x && x.name === name; })[0];
    return g0 ? g0.id : null;
  }

  function buildState() {
    var sc = {
      id: 900, year: 190, title: '입문 — 내정의 한 바퀴',
      factions: [{
        id: 'caocao', name: '조조군', leader: '조조', capital: '진류',
        cities: ['진류'], generals: HEROES.slice(),
      }],
    };
    var st = SK.newState(sc, 'caocao');
    st.tutorial = 1;
    st.tutorialStep = 1;
    st.difficulty = 'normal';
    st.fame = 0; st.turn = 1; st.month = 0; st.year = 1; st.eraYear = 190;
    st.marches = []; st.marchSeq = 0; st.pendingMarch = null;
    st.pendingInvasion = null; st.invasionWarn = null; st.invasionWarns = []; st.invasionQueue = [];
    st.fallQueue = []; st.aiNews = []; st.buildLog = []; st.transitQueue = []; st.corps = [];
    st.truce = {}; st.pacts = {}; st.prisoners = []; st.captured = [];
    st.playerCapital = HOME; st.lastCity = HOME; st.purseCity = HOME;

    /* 세력은 조조군 하나만 — 다른 세력이 달마다 움직여 입문 안내를 흔들지 않게 */
    Object.keys(st.factions || {}).forEach(function (k) {
      if (k !== 'caocao') delete st.factions[k];
    });
    var fac = st.factions.caocao = st.factions.caocao || {};
    fac.id = 'caocao'; fac.cities = [HOME]; fac.capital = HOME;
    if (!fac.name) fac.name = '조조군';
    if (!fac.lord) fac.lord = '조조';
    fac.generals = HEROES.slice();

    /* 다른 거점은 전부 재야 · 얇은 수비 (입문에서는 쓰지 않는다) */
    SK.CITY_LIST.forEach(function (c) {
      if (c.id === HOME || c.id === FOE) return;
      var cs = st.cities[c.id];
      if (!cs) return;
      cs.owner = 'neutral'; cs.troops = 300; cs.genIds = []; cs.talents = [];
      cs.bandit = true; cs.def = Math.min(50, cs.def || 50);
    });

    /* 진류 — 6칸 전부 공터인 소도시로 맞춘다 (원래 규모는 나갈 때 되돌린다) */
    var c = SK.CITY[HOME];
    T.prevType = T.prevType || (c ? c.type : null);
    if (c) c.type = 'town';
    var home = st.cities[HOME];
    home.owner = 'caocao'; home.troops = HOME_TROOPS; home.def = 60; home.train = 60;
    home.gold = HOME_GOLD; home.food = HOME_FOOD;
    home.loyalty = 70; home.order = 60; home.bandit = false; home.wounded = 0;
    home.pop = Math.max(home.pop || 0, 160000);
    home.genIds = []; home.advisor = null; home.governor = null; home.auto = false;
    home.talents = []; home.grandMerchant = 0; home.scoutedUntil = 0;
    if (SK.ensureSlots) SK.ensureSlots(home, c);
    home.slots = [];
    for (var i = 0; i < 6; i++) home.slots.push({ key: null, lv: 0, uid: null, exp: 0 });

    /* 주점 재야 — 확실히 앉혀 두어 다음 달 등용 결과가 실제로 판정된다 */
    home.talents = TALENTS.map(talentIdOf).filter(function (x) { return x != null; });
    home.wanderCd = 6;

    /* 허창 — 재야 수비병 1,200 · 1중 성벽 */
    var foe = st.cities[FOE];
    foe.owner = 'neutral'; foe.troops = FOE_TROOPS; foe.def = 40; foe.train = 40;
    foe.gold = 200; foe.food = 300; foe.genIds = []; foe.bandit = true;
    foe.loyalty = 40; foe.order = 45; foe.talents = []; foe.wounded = 0;

    /* 장수는 조조 + 위 초기 장수 11명 = 12명만 */
    var seen = {};
    st.heroes = (st.heroes || []).filter(function (h) {
      if (!h || HEROES.indexOf(h.name) < 0 || seen[h.name]) return false;
      seen[h.name] = 1;
      h.city = HOME; h.actedThisMonth = false; h.transitTo = null; h.marchId = null;
      h.rfgTo = null; h.captured = false;
      return true;
    });
    st.heroes.forEach(function (h) { if (h.hp == null) h.hp = 1; });

    SK.state = st;
    if (SK.installPurse) { try { SK.installPurse(st); } catch (e) { /* ignore */ } }
    st.cities[HOME].gold = HOME_GOLD;
    st.cities[HOME].food = HOME_FOOD;
    T.inBattle = false; T.won = false;
    T.done = { comfort: false, recruit: false, train: false, explore: false };
    try { syncDone(); } catch (e) { /* ignore */ }
    T.tavern = null; T.monthSeen = false; T.monthDone = false; T.before5 = null;
    return st;
  }

  /* ───────────── 상태 읽기 ───────────── */
  function homeCs() {
    var s = SK.state;
    return (s && s.cities && s.cities[HOME]) || null;
  }
  function builtTypes() {
    var cs = homeCs();
    if (!cs || !cs.slots) return [];
    return BASE6.filter(function (k) {
      return cs.slots.some(function (sl) { return sl && sl.key === k; });
    });
  }
  function dutyCount() {
    var cs = homeCs();
    if (!cs || !cs.slots) return 0;
    var s = SK.state;
    var n = 0;
    BASE6.forEach(function (k) {
      var sl = cs.slots.filter(function (x) { return x && x.key === k; })[0];
      if (!sl || !sl.uid) return;
      var h = (s.heroes || []).filter(function (x) { return x.uid === sl.uid && x.city === HOME; })[0];
      if (h) n += 1;
    });
    return n;
  }
  function idleCount() {
    var s = SK.state;
    if (!s) return 0;
    var cs = homeCs();
    var duty = {};
    ((cs && cs.slots) || []).forEach(function (sl) { if (sl && sl.uid) duty[sl.uid] = 1; });
    return (s.heroes || []).filter(function (h) {
      return h.city === HOME && !h.actedThisMonth && !duty[h.uid] && !h.transitTo && !h.marchId;
    }).length;
  }
  function tavernOwnerName() {
    var cs = homeCs();
    if (!cs || !cs.slots) return '';
    var sl = cs.slots.filter(function (x) { return x && x.key === 'tavern'; })[0];
    if (!sl || !sl.uid) return '';
    var h = (SK.state.heroes || []).filter(function (x) { return x.uid === sl.uid; })[0];
    return h ? h.name : '';
  }

  /* ───────────── 미션 배너 ───────────── */
  var banner = null;
  function ensureBanner() {
    if (banner && banner.parentNode) return banner;
    banner = document.createElement('div');
    banner.id = 'tut-mission';
    banner.className = 'tut-mission';
    banner.setAttribute('role', 'status');
    banner.setAttribute('aria-live', 'polite');
    (document.getElementById('app') || document.body).appendChild(banner);
    return banner;
  }
  /* v6.67 — 배너 높이를 CSS 변수(--tut-h)로 내보내, 성·지도 화면의 스크롤 아래 여백을
     배너 실제 높이만큼 확보한다. 예전엔 132px 고정이라 진행 칩·안내 줄이 붙은 단계에서
     배너가 시설 슬롯 4~6번째 줄을 덮었다(390×844 실플레이 QA). */
  function syncTutSpace(el) {
    try {
      var h = el && el.offsetHeight ? el.offsetHeight : 0;
      if (h > 0) document.documentElement.style.setProperty('--tut-h', h + 'px');
    } catch (e) { /* ignore */ }
  }
  function placeBanner(el) {
    el.classList.toggle('compact', document.body.classList.contains('tut-battle'));
    if (!el.style) return;
    if (document.body.classList.contains('tut-battle')) {
      var head = document.querySelector('.battle-top');
      el.style.top = ((head ? head.offsetHeight : 40) + 3) + 'px';
      el.style.bottom = 'auto';
      syncTutSpace(el);
      return;
    }
    el.style.top = 'auto';
    var bar = document.querySelector('#screen-city.active .city-commands') ||
    document.querySelector('#screen-map.active .map-bottom');
    el.style.bottom = ((bar ? bar.offsetHeight : 62) + 6) + 'px';
    syncTutSpace(el);
  }
  function hideBanner() { if (banner && banner.parentNode) banner.parentNode.removeChild(banner); banner = null; }

  function chip(label, on) {
    return '<i class="' + (on ? 'on' : '') + '">' + (on ? '✓ ' : '') + label + '</i>';
  }
  function progressHtml() {
    if (T.step === 1) {
      var have = builtTypes();
      var left = BASE6.filter(function (k) { return have.indexOf(k) < 0; });
      var cs0 = homeCs();
      var freeN = ((cs0 && cs0.slots) || []).filter(function (x) { return x && !x.key; }).length;
      var note = left.length
        ? ' · 남은 것: <b>' + left.map(function (k) { return BUILD_NAME[k]; }).join(' · ') + '</b>'
        : ' · 모두 지었습니다!';
      if (left.length && freeN === 0) note += ' · 공터가 다른 건물로 찼습니다 — 건물 카드의 <b>[철거]</b>로 비운 뒤 다시 지으세요';
      return '<div class="tm-prog">' + BASE6.map(function (k) {
        return chip(BUILD_NAME[k], have.indexOf(k) >= 0);
      }).join('') + '</div>' +
        '<p class="tm-note">기본 건물 <b>' + have.length + '/6</b>' + note + '</p>';
    }
    if (T.step === 2) {
      var d = dutyCount();
      return '<div class="tm-prog">' + chip('담당 ' + d + '/6', d >= 6) + chip('대기 ' + idleCount() + '명', false) + '</div>';
    }
    if (T.step === 3 || T.step === 4 || T.step === 5) {
      /* v6.91 — 3·4·5단계(백성 위로·징병·훈련)는 같은 칩 줄을 쓰고, 지금 단계만 강조한다.
         한 명령을 마치면 바로 다음 단계로 넘어가므로 '남은 것'이 한눈에 보여야 한다. */
      var done3 = [T.done.comfort, T.done.recruit, T.done.train];
      var left3 = ['백성 위로', '징병', '훈련'].filter(function (_, i) { return !done3[i]; });
      var note3 = left3.length > 1
        ? '이번 단계는 <b>' + ['백성 위로', '징병', '훈련'][T.step - 3] + '</b> — 한 번이면 다음 단계로 넘어갑니다 (남은 명령: ' + left3.join(' · ') + ')'
        : (left3.length ? '이번 단계는 <b>' + left3[0] + '</b> — 한 번이면 다음 단계로 넘어갑니다' : '세 명령을 모두 마쳤습니다!');
      return '<div class="tm-prog">' + chip('백성 위로', T.done.comfort) + chip('징병', T.done.recruit) +
        chip('훈련', T.done.train) + chip('대기 ' + idleCount() + '명', false) + '</div>' +
        '<p class="tm-note">' + note3 + '</p>';
    }
    if (T.step === 6) {
      return '<div class="tm-prog">' + chip('탐색', T.done.explore) + chip('대기 ' + idleCount() + '명', false) + '</div>';
    }
    if (T.step === 7) {
      var who = tavernOwnerName();
      return '<div class="tm-prog">' + chip('주점 담당 ' + (who || '없음'), !!who) + chip('다음 달', (SK.state.turn || 1) >= 2) + '</div>';
    }
    if (T.step === 8) {
      return '<div class="tm-prog">' + chip('내정 7단계 완료', true) + chip('허창 공략', !!T.inBattle) + '</div>';
    }
    return '';
  }

  /* v6.91 — 접힌(한 줄) 상태에서도 '지금 단계 목표 + 진행'을 한 줄로 남긴다.
     예전에는 본문·칩·진행이 모두 숨고 단계 이름만 남아, 백성 위로를 하고도 ✓가 보이지 않아
     '안 넘어간다'로 읽혔다(사용자 제보). */
  function foldLine() {
    var s = SK.state || {};
    if (T.step === 1) {
      var have = builtTypes().length;
      return '기본 건물 <b>' + have + '/6</b>' + (have >= 6 ? ' ✓' : ' — 공터(＋)에 지으세요');
    }
    if (T.step === 2) {
      var d = dutyCount();
      return '담당 <b>' + d + '/6</b>' + (d >= 6 ? ' ✓' : ' — [＋ 빈 자리 자동 배치]');
    }
    if (T.step === 3 || T.step === 4 || T.step === 5) {
      /* 접힌 한 줄: 지금 할 명령을 굵게, 마친 명령은 ✓ */
      var cur = ['comfort', 'recruit', 'train'][T.step - 3];
      var mk = function (k, label) {
        var on = !!T.done[k];
        var body = on ? '✓ ' + label : label;
        return k === cur ? '<b>' + body + '</b>' : body;
      };
      return mk('comfort', '백성 위로') + ' · ' + mk('recruit', '징병') + ' · ' + mk('train', '훈련') +
        ' · 대기 <b>' + idleCount() + '명</b>';
    }
    if (T.step === 6) return '탐색 ' + (T.done.explore ? '<b>✓ 완료</b>' : '— [인사·탐색]') + ' · 대기 <b>' + idleCount() + '명</b>';
    if (T.step === 7) return '다음 달 ' + ((s.turn || 1) >= 2 ? '<b>✓ 넘김</b>' : '— [다음 달]') + ' · 주점 담당 <b>' + (tavernOwnerName() || '없음') + '</b>';
    return '허창 공성 ' + (T.inBattle ? '— <b>전장</b>' : '— [군사] → [출진]');
  }

  function battleText() {
    var st = null;
    try { st = (g.SKBattle && g.SKBattle.debug && g.SKBattle.debug.state) ? g.SKBattle.debug.state() : null; } catch (e) { st = null; }
    var fought = !!(st && st.allyHits > 0);
    return fought
      ? '<b>[필살기]</b>·<b>[자동]</b>과 <b>[×배속]</b>으로 마무리! 고지대는 사거리·명중이 오릅니다'
      : '부대를 눌러 <b>파란 칸으로 이동</b> → <b>붉은 적</b>을 공격 — 성문을 부수면 승리';
  }

  function stepText() {
    if (T.step === 8 && T.inBattle) return battleText();
    var st = STEPS[T.step] || STEPS[1];
    return st.text;
  }
  function render() {
    if (!T.active) { hideBanner(); return; }
    var el = ensureBanner();
    /* v6.65 — 전장에서는 18×18 격자를 가리지 않도록 한 줄 슬림 배너로 바꿔 단다 */
    if (document.body.classList.contains('tut-battle')) {
      el.classList.add('slim');
      el.innerHTML = '<div class="tm-slim"><span class="tm-kicker">8/8 · 전장</span>' +
        '<b class="tm-stext">' + stepText() + '</b>' +
        '<button type="button" class="tm-exit">나가기</button></div>';
      var xb = el.querySelector('.tm-exit');
      if (xb) xb.onclick = function () {
        if (T.inBattle) { SK.toast('전투 중입니다 — 먼저 [‹ 후퇴]로 물러난 뒤 나가 주세요.'); return; }
        askExit();
      };
      placeBanner(el);
      return;
    }
    el.classList.remove('slim');
    var st = STEPS[T.step] || STEPS[1];
    var dots = '';
    for (var n = 1; n <= TOTAL_STEPS; n++) {
      dots += '<i class="' + (n < T.step ? 'on' : (n === T.step ? 'cur' : '')) + '"></i>';
    }
    el.innerHTML = '<div class="tm-top"><span class="tm-kicker">' + st.tag + '</span>' +
      '<span class="tm-btns"><button type="button" class="tm-fold" aria-label="미션 배너 접기/펴기">접기 ⌃</button>' +
      '<button type="button" class="tm-exit">튜토리얼 나가기</button></span></div>' +
      '<p class="tm-text">' + stepText() + '</p>' + progressHtml() +
      '<p class="tm-foldline">' + foldLine() + '</p>' +
      '<div class="tm-dots">' + dots + '</div>';
    var x = el.querySelector('.tm-exit');
    if (x) x.onclick = askExit;
    /* v6.67 — 접기 토글: 한 줄 슬림으로 접어 성 화면 시설 슬롯을 가리지 않는다(선택은 세션 동안 유지) */
    var fold = el.querySelector('.tm-fold');
    var folded = false;
    try { folded = sessionStorage.getItem('tut-folded') === '1'; } catch (e) { folded = false; }
    el.classList.toggle('folded', folded);
    if (fold) {
      fold.textContent = folded ? '펼치기 ⌄' : '접기 ⌃';
      fold.onclick = function () {
        var on = !el.classList.contains('folded');
        el.classList.toggle('folded', on);
        fold.textContent = on ? '펼치기 ⌄' : '접기 ⌃';
        try { sessionStorage.setItem('tut-folded', on ? '1' : '0'); } catch (e) { /* ignore */ }
        placeBanner(el);
      };
    }
    placeBanner(el);
  }
  if (g.addEventListener) {
    g.addEventListener('resize', function () { if (T.active && banner) placeBanner(banner); });
    g.addEventListener('orientationchange', function () { setTimeout(function () { if (T.active && banner) placeBanner(banner); }, 260); });
  }

  function goCity(tab) {
    if (!SK.state) return;
    if (SK.setCityTab && tab) { try { SK.setCityTab(tab, { silent: true }); } catch (e) { /* ignore */ } }
    if (!document.querySelector('#screen-city.active')) { try { SK.openCity(HOME); } catch (e) { /* ignore */ } }
    else if (SK.renderCitySlots) { try { SK.renderCitySlots(HOME); } catch (e) { /* ignore */ } }
  }

  function setStep(n, note) {
    if (!T.active || T.step === n) return;
    T.step = n; T.sub = '';
    T.waitTicks = 0;
    if (SK.state) SK.state.tutorialStep = n;
    /* v7.01 — 단계가 바뀔 때마다 입문 저장을 확정한다 (새로고침해도 이 단계부터 이어서) */
    try { SK.save(); } catch (e) { /* ignore */ }
    /* 달을 먼저 넘겨 버린 경우(3~6단계에서 [다음 달])에도 7단계가 막히지 않게 — */
    if (n === 7 && SK.state && (SK.state.turn || 1) >= 2) T.monthSeen = true;
    if (n === 7 && SK.state && (SK.state.turn || 1) < 2) {
      var cs = homeCs();
      T.before5 = {
        turn: SK.state.turn || 1,
        gold: SK.totalGold ? SK.totalGold(SK.state) : (cs ? cs.gold : 0),
        food: SK.totalFood ? SK.totalFood(SK.state) : (cs ? cs.food : 0),
        troops: cs ? cs.troops : 0,
      };
    }
    render();
    if (note && SK.toast) SK.toast(note);
    setTimeout(function () {
      if (!T.active) return;
      if (n === 1 || n === 2) goCity('facility');
      else if (n >= 3) goCity('domestic');
      if (T.active && banner) placeBanner(banner);
    }, 60);
  }

  /* v6.91 — 단계별 '참' 조건을 한 곳에 모은다. 각 단계는 그 단계의 명령 '1회'만 본다. */
  function stepReqDone(n) {
    if (n === 1) return builtTypes().length >= 6;
    if (n === 2) return dutyCount() >= 6;
    if (n === 3) return !!T.done.comfort;
    if (n === 4) return !!T.done.recruit;
    if (n === 5) return !!T.done.train;
    if (n === 6) return !!T.done.explore;
    if (n === 7) return (Number((SK.state || {}).turn) || 1) >= 2;
    return false;
  }

  /* ───────────── 단계 확인 (가벼운 폴링) ───────────── */
  function tick() {
    if (!T.active) return;
    try {
      var s = SK.state;
      if (!s || !s.cities) return;
      /* v6.91 — 단계 판정은 stepReqDone 한 곳에서 본다. 3~5단계를 명령 하나씩 나눴으므로
         '지금 단계가 이미 참'이면 곧바로 다음 단계로 밀어 올린다(순서를 벌려 해 둔 경우도
         그 단계에 오는 즉시 자동 통과). 한 틱에 여러 단계를 건너뛸 수 있다.
         v7.39 — [P2] while 문은 6→7까지만 올린다. 7단계는 아래에서 주점 등용 결과 창을
         먼저 보여 주고, 그 창의 [출진 준비]를 누를 때 8단계로 넘어간다.
         (예전에는 while 문이 stepReqDone(7)=turn>=2 를 보고 7→8을 먼저 올려버려
          주점 등용 결과 창이 한 번도 뜨지 않았다) */
      var guard = 0;
      while (T.step >= 1 && T.step <= 6 && stepReqDone(T.step) && guard++ < 8) {
        var done = T.step;
        setStep(done + 1, ADV_NOTE[done]);
      }
      if (T.step === 7) {
        if (T.monthDone) {
          /* 결과 창을 다른 방법으로 닫았을 때를 대비한 안전장치 — 창이 없으면 8단계로 */
          if (!document.querySelector('#modal-root .modal-layer:not(.out)')) setStep(8, ADV_NOTE[7]);
          render();
          return;
        }
        /* 달을 넘기면 월정산·사건 창이 줄줄이 뜬다 — 창이 모두 닫힌 뒤에 등용 결과를 보여 준다 */
        if ((s.turn || 1) >= 2) {
          if (document.querySelector('#modal-root .month-report')) T.monthSeen = true;
          var open = document.querySelector('#modal-root .modal-layer:not(.out)');
          if (open) { render(); return; }
          /* 월정산 창을 못 보고 지나쳤어도(설정 등) 3틱(≈1.3초) 뒤에는 결과로 넘어간다 */
          T.waitTicks = (T.waitTicks || 0) + 1;
          if (T.monthSeen || T.waitTicks >= 3) showTavernResult();
        }
        render();
        return;
      }
      if (T.step === 8) {
        if (T.inBattle) { render(); return; }
        /* 출진 전 허창 수비병을 입문 값(1,200)으로 되돌려 둔다 (달이 바뀌며 자동 징집으로 늘어난다) */
        var fs = s.cities[FOE];
        if (fs && fs.owner === 'neutral' && fs.troops !== FOE_TROOPS) fs.troops = FOE_TROOPS;
        return;
      }
      render();
    } catch (e) { /* 안내가 게임을 막지 않게 */ }
  }

  /* ───────────── 주점 등용 결과 (7단계) ───────────── */
  function tavernLines() {
    var out = [];
    var log = T.tavern || [];
    log.forEach(function (l) {
      if (!l) return;
      if (l.city && l.city !== '진류') return;
      out.push(l);
    });
    return out;
  }
  function showTavernResult() {
    if (!T.active || T.monthDone) return;
    T.monthDone = true;
    var s = SK.state;
    var cs = homeCs();
    var who = tavernOwnerName();
    var lines = tavernLines();
    var kindOf = { recruit: '등용 성공', refuse: '등용 실패', explore: '자동 탐색', wander: '방랑 재야', skip: '건너뜀' };
    var rows = lines.map(function (l) {
      var txt = String(l.text || '').replace(/^주점 — /, '');
      return '<div class="tv-row ' + (l.kind || '') + '">' +
        '<b>' + (kindOf[l.kind] || '주점') + '</b><span>' + txt + (l.gain ? ' · ' + l.gain : '') + '</span></div>';
    }).join('');
    var okLine = lines.some(function (l) { return l.kind === 'recruit'; });
    var failLine = lines.some(function (l) { return l.kind === 'refuse'; });
    var lead = !who
      ? '주점에 담당을 앉히지 않아 자동 등용이 돌지 않았습니다. <b>건물 배속</b>이 곧 다음 달의 결과입니다.'
      : (okLine ? '<b>' + who + '</b>' + josaSuffix(who, 'i') + ' 주점 담당으로 앉아 <b>다음 달 등용</b>이 실제로 성사되었습니다!'
        : (failLine ? '<b>' + who + '</b>' + josaSuffix(who, 'i') + ' 주점 담당으로 협상에 나섰지만 이번 달은 <b>등용에 실패</b>했습니다 — 담당을 바꾸거나 다음 달에 다시 시도합니다.'
          : '<b>' + who + '</b>의 주점 배속이 이번 달 재야 인재를 만나지 못해 <b>소문 탐색</b>으로 돌았습니다.'));
    var delta = '';
    if (T.before5 && s && (s.turn || 0) === T.before5.turn + 1) {
      var dg = Math.round((SK.totalGold ? SK.totalGold(s) : cs.gold) - T.before5.gold);
      var df = Math.round((SK.totalFood ? SK.totalFood(s) : cs.food) - T.before5.food);
      var dt = Math.round((cs ? cs.troops : 0) - T.before5.troops);
      var sign = function (n) { return (n >= 0 ? '+' : '−') + Math.abs(n).toLocaleString('ko-KR'); };
      delta = '<div class="tv-month"><span>이번 달</span><b class="' + (dg >= 0 ? 'plus' : 'minus') + '">금 ' + sign(dg) + '</b>' +
        '<b class="' + (df >= 0 ? 'plus' : 'minus') + '">군량 ' + sign(df) + '</b>' +
        '<b class="' + (dt >= 0 ? 'plus' : 'minus') + '">병력 ' + sign(dt) + '</b></div>';
    }
    if (SK.sfx) { try { SK.sfx.play(okLine ? 'levelup' : 'ui'); } catch (e) { /* ignore */ } }
    SK.modal({
      battleOk: true, wide: true, dismissible: false,
      kicker: '5/6 · 다음 달 · 주점 배속 결과',
      title: '달이 바뀌었습니다 — 등용 결과',
      body: '<div class="tut-tavern">' +
        '<p class="modal-p">' + lead + '</p>' +
        (rows ? '<div class="tv-list">' + rows + '</div>' : '<p class="tut-note">이번 달 주점 배속 보고는 없습니다.</p>') +
        delta +
        '<p class="modal-sub">등용은 장수를 <b>주점</b>에 배속해 두면 <b>다음 달</b>에 자동으로 협상됩니다. 성공하면 그 장수가 성으로 합류합니다.</p>' +
        '</div>',
      actions: [{
        label: '출진 준비', primary: true, onClick: function () {
          setStep(8, '이제 [군사] → [출진]으로 허창을 칩니다');
        },
      }],
    });
  }

  /* ───────────── 시작 / 나가기 ───────────── */
  /* v7.01 — 새로고침해도 입문 진행을 잃지 않는다.
     예전에는 start()가 늘 새 판(buildState)을 만들어, 건물 6채를 짓고 2/8이던 판도
     새로고침 뒤 [3분 입문]을 다시 누르면 1/8 · 시설 0으로 돌아갔다.
     이제 입문 전용 저장(sk_tutorial_v598)이 있으면 그 판을 그대로 이어받는다. */
  function loadSaved() {
    var raw = null;
    try { raw = localStorage.getItem(TKEY); } catch (e) { return null; }
    if (!raw) return null;
    var j = null;
    try { j = JSON.parse(raw); } catch (e) { return null; }
    if (!j || !j.tutorial || !j.cities || !j.cities[HOME] || !Array.isArray(j.heroes)) return null;
    return j;
  }
  /* v7.39 — [P1] 입문 공성전 도중 새로고침으로 전장이 닫히면 출진하며 성에서 빠져나간 병력을
     그대로 되돌려 놓는다. 입문 전투는 본편 이탈 복구 스냅샷을 쓰지 않아, 예전에는 병력만 사라진 채
     8단계에 남아 다시 출진할수록 줄어들다 최소 편성(1,000명) 미달로 막혔다.
     출진 전 병력(back)을 돌려주고, 되돌린 뒤의 총병력을 반환한다(되돌릴 것이 없으면 0). */
  function restoreBattleBackup(saved) {
    if (!saved) return 0;
    var bk = saved.tutBattleBackup;
    if (!bk || typeof bk !== 'object') return 0;
    var cs = saved.cities && saved.cities[bk.origin || HOME];
    try { delete saved.tutBattleBackup; } catch (e) { saved.tutBattleBackup = null; }
    saved.battleInProgress = null;
    if (!cs) return 0;
    var cur = Math.max(0, Math.round(Number(cs.troops) || 0));
    var back = Math.round(Number(bk.troops) || 0);
    if (back <= cur) return 0;
    cs.troops = back;
    return back;
  }
  function resume(saved) {
    /* 진류 성 규모를 다시 소도시 6칸으로 (나갈 때 되돌린다) */
    var c0 = SK.CITY[HOME];
    T.prevType = T.prevType || (c0 ? c0.type : null);
    if (c0) c0.type = 'town';
    SK.state = saved;
    if (SK.installPurse) { try { SK.installPurse(saved); } catch (e) { /* ignore */ } }
    T.active = true; T.sub = ''; T.won = false; T.inBattle = false;
    T.done = { comfort: false, recruit: false, train: false, explore: false };
    T.step = Math.max(1, Math.min(TOTAL_STEPS, Number(saved.tutorialStep) || 1));
    T.tavern = Array.isArray(saved.tutTavern) ? saved.tutTavern.slice() : null;
    T.monthSeen = (Number(saved.turn) || 1) >= 2; T.monthDone = false; T.waitTicks = 0;
    T.before5 = null;
    document.body.classList.add('tut-on');
    document.body.classList.remove('tut-battle');
    try { syncDone(); } catch (e) { /* ignore */ }
    var restoredTo = 0;
    try { restoredTo = restoreBattleBackup(saved); } catch (e) { restoredTo = 0; }
    if (restoredTo > 0) {
      /* 출진 때 자동 해제됐던 건물 담당을 빈 자리에 다시 앉힌다 */
      if (SK.autoAssignDuty) { try { SK.autoAssignDuty(HOME, { silent: true }); } catch (e) { /* ignore */ } }
      try { SK.save(); } catch (e) { /* ignore */ }
    }
    if (SK.refreshHud) { try { SK.refreshHud(); } catch (e) { /* ignore */ } }
    if (!T.timer) T.timer = setInterval(tick, 420);
    goCity(T.step >= 2 ? 'facility' : 'domestic');
    render();
    /* 출진 전 상태로 되돌린 경우는 아래 안내 창이 설명하므로 토스트를 겹쳐 띄우지 않는다 */
    if (SK.toast && !(restoredTo > 0)) SK.toast('입문 진행을 이어서 합니다 — ' + T.step + '/8단계');
    if (restoredTo > 0) {
      setTimeout(function () {
        if (!T.active) return;
        SK.modal({
          battleOk: true, wide: true,
          kicker: '전투 중 이탈 · 입문',
          title: '출진 전 상태로 되돌렸습니다',
          body: '<div class="tut-done"><p class="modal-p">허창 공성전 도중 앱을 닫거나 새로고침해서 전장이 닫혔습니다. ' +
            '입문에서는 잃은 병력 없이 <b>출진 전 병력 ' + Number(restoredTo).toLocaleString('ko-KR') + '명</b> 그대로 다시 도전할 수 있습니다.</p>' +
            '<p class="modal-sub">[군사] → [출진]으로 허창에 다시 도전해 보세요.</p></div>',
          actions: [{ label: '확인', primary: true }],
        });
      }, 420);
    }
    setTimeout(function () { if (T.active) goCity(T.step >= 2 ? 'facility' : 'domestic'); }, 460);
  }
  function start() {
    if (T.active) return;
    var go = function () {
      T.prevState = SK.state || null;
      T.prevSnap = null;
      try { T.prevSnap = localStorage.getItem(SNAP_KEY); } catch (e) { /* ignore */ }
      /* v7.01 — 저장된 입문 판이 있으면 이어서 한다 */
      var saved = loadSaved();
      if (saved) { resume(saved); return; }
      buildState();
      T.active = true; T.step = 0; T.sub = ''; T.won = false; T.inBattle = false;
      document.body.classList.add('tut-on');
      document.body.classList.remove('tut-battle');
      if (!T.timer) T.timer = setInterval(tick, 420);
      welcome();
    };
    if (SK.ensureData) Promise.resolve(SK.ensureData()).then(go, go);
    else go();
  }

  function welcome() {
    SK.modal({
      battleOk: true, wide: true, dismissible: false,
      kicker: '🎓 입문 · 내정의 한 바퀴',
      title: '진류에서 허창까지 — 내정으로 시작해 첫 승리까지',
      body: '<div class="tut-intro">' +
        '<p class="modal-p">이번 입문은 <b>실제 내정 명령을 그대로</b> 따라갑니다. 빈 성에 기본 건물을 짓고, 장수를 배치하고, ' +
        '남은 인원으로 <b>백성 위로 → 징병 → 훈련</b>을 하나씩 하고 탐색을 돌린 뒤 달을 넘겨 <b>주점 등용</b> 결과를 보고, 마지막에 허창을 쳐서 ' +
        '격자 전장을 한 판 맛봅니다. <b>명령 하나를 마치면 바로 다음 단계로 넘어갑니다.</b> 본편 세이브와는 완전히 따로 놀기 때문에 여기서 무엇을 해도 본편 진행은 그대로입니다.</p>' +
        '<ul class="tut-sl">' +
        '<li><b class="tnum">1</b><span class="tlx">빈터에 <b>기본 6종</b> 건물 — 시장·농원·병영·주점·연병장·순찰소</span></li>' +
        '<li><b class="tnum">2</b><span class="tlx">건물 6곳에 <b>전체 인원 배치</b></span></li>' +
        '<li><b class="tnum">3</b><span class="tlx"><b>백성 위로</b> 한 번</span></li>' +
        '<li><b class="tnum">4</b><span class="tlx"><b>징병</b> 한 번</span></li>' +
        '<li><b class="tnum">5</b><span class="tlx"><b>훈련</b> 한 번</span></li>' +
        '<li><b class="tnum">6</b><span class="tlx">남는 인원으로 <b>탐색</b></span></li>' +
        '<li><b class="tnum">7</b><span class="tlx"><b>다음 달</b> — 주점 배속 <b>등용 결과</b> 확인</span></li>' +
        '<li><b class="tnum">8</b><span class="tlx"><b>출진</b> — 허창 공성으로 첫 승리</span></li>' +
        '</ul>' +
        '<div class="tut-armies"><span class="ta ally"><b>아군 진류</b>조조 · 하후돈 · 곽가 외 12명<br>병력 8,000 · 금 3,000 · 군량 5,000</span>' +
        '<span class="ta vs">VS</span>' +
        '<span class="ta foe"><b>적 허창</b>재야 수비병<br>병력 1,200 · 성벽 1중</span></div>' +
        '<p class="modal-sub">언제든 미션 배너의 [튜토리얼 나가기]로 표지로 돌아갈 수 있습니다.</p>' +
        '</div>',
      actions: [
        { label: '나가기', onClick: function () { exit(); backToTitle(); } },
        {
          label: '튜토리얼 시작!', primary: true, onClick: function () {
            T.step = 1;
            if (SK.state) SK.state.tutorialStep = 1;
            goCity('facility');
            render();
            setTimeout(function () {
              if (!T.active) return;
              goCity('facility');
            }, 420);
          },
        },
      ],
    });
  }

  function backToTitle() {
    try {
      if (SK.show) SK.show('screen-title');
      var cont = document.getElementById('btn-continue');
      if (cont) cont.hidden = !(SK.hasSave && SK.hasSave());
      if (g.JojoBGM && JojoBGM.play) { try { JojoBGM.play('title'); } catch (e) { /* ignore */ } }
    } catch (e) { /* ignore */ }
  }

  function exit() {
    if (!T.active && !T.prevState) return;
    T.active = false;
    if (T.timer) { clearInterval(T.timer); T.timer = 0; }
    hideBanner();
    document.body.classList.remove('tut-on');
    document.body.classList.remove('tut-battle');
    try { localStorage.removeItem(TKEY); } catch (e) { /* ignore */ }
    /* 진류의 원래 성 규모를 되돌린다 (입문에서 소도시 6칸으로 바꿔 두었다) */
    if (T.prevType && SK.CITY[HOME]) SK.CITY[HOME].type = T.prevType;
    T.prevType = null;
    SK.state = T.prevState || null;
    T.prevState = null;
    try {
      if (T.prevSnap) localStorage.setItem(SNAP_KEY, T.prevSnap);
      else localStorage.removeItem(SNAP_KEY);
    } catch (e) { /* ignore */ }
    T.prevSnap = null;
    T.step = 0; T.inBattle = false;
    if (SK.refreshHud) { try { SK.refreshHud(); } catch (e) { /* ignore */ } }
  }

  function askExit() {
    SK.modal({
      battleOk: true,
      kicker: '튜토리얼', title: '튜토리얼을 나갈까요?',
      body: '<p class="modal-p">지금까지의 입문 진행은 저장되지 않습니다. <b>본편 세이브는 그대로</b> 남아 있습니다.</p>',
      actions: [
        { label: '계속 하기' },
        { label: '나가기', primary: true, onClick: function () { exit(); backToTitle(); } },
      ],
      dismissible: true,
    });
  }

  /* ───────────── 출진 → 전투 ───────────── */
  function openSortie() {
    if (!T.active) return;
    var s = SK.state;
    if (!s || !s.cities) return;
    if (!s.cities[HOME] || s.cities[HOME].owner !== (s.playerFaction || 'caocao')) {
      SK.toast('진류를 먼저 차지해야 합니다.');
      return;
    }
    if (T.step < 8) {
      SK.toast('먼저 내정 미션을 마쳐 주세요 — 8단계에서 허창으로 출진합니다.');
      return;
    }
    if (SK.openDeploy) { SK.openDeploy(HOME, FOE); return; }
  }

  function battleStart(o) {
    if (!T.active || !SK.startBattle) return;
    var s = SK.state;
    var units = (o && o.units) || [];
    T.inBattle = true;
    T.step = 8;
    if (s) {
      s.tutorialStep = 8; s.lastCity = HOME; s.purseCity = HOME;
      /* v7.39 — [P1] 새로고침으로 전투가 끊겼을 때 되돌릴 출진 전 병력을 적어 둔다.
         app.js 가 이 호출 직전에 성 병력을 (보유 − 출진)으로 줄여 놓았으므로,
         지금 성 병력 + 내보낸 부대 병력 = 출진 전 병력이다. */
      var org = (o && o.origin) || HOME;
      var cs = s.cities && s.cities[org];
      if (cs) {
        var sent = 0;
        units.forEach(function (u) { sent += Math.max(0, Number(u && u.troops) || 0); });
        s.tutBattleBackup = { origin: org, troops: Math.max(0, Math.round(Number(cs.troops) || 0)) + sent, at: Date.now() };
      }
      try { SK.save(); } catch (e) { /* ignore */ }
    }
    document.body.classList.add('tut-battle');
    render();
    try {
      SK.startBattle({
        origin: (o && o.origin) || HOME,
        targetId: (o && o.targetId) || FOE,
        type: 'siege',
        units: units,
        reserve: 0,
      });
    } catch (e) {
      T.inBattle = false;
      document.body.classList.remove('tut-battle');
      if (g.console) console.warn('[tut] battle error', e);
      SK.toast('전장을 열지 못했습니다 — 다시 시도해 주세요.');
    }
  }

  /* 8단계 승리 → 마무리 안내 → 퇴장 */
  function onWin(info) {
    T.won = true; T.inBattle = false;
    document.body.classList.remove('tut-battle');
    hideBanner();
    var cityName = (info && info.cityName) || '허창';
    SK.modal({
      battleOk: true, wide: true, dismissible: false,
      kicker: '🎓 입문 완료',
      title: '내정의 한 바퀴를 다 돌았습니다',
      body: '<div class="tut-done">' +
        '<div class="td-seal">완</div>' +
        '<p class="modal-p"><b>' + cityName + '</b>' + josaSuffix(cityName, 'eul') + ' 함락했습니다. 건물을 짓고 장수를 배치해 내정을 돌리고, ' +
        '남은 인원으로 병력을 키운 뒤 달을 넘겨 <b>주점 등용</b>까지 확인하고, 그 힘으로 성을 하나 늘렸습니다.</p>' +
        '<div class="tut-final">이렇게 내정을 다스리고 군사를 늘려<br>영지를 늘리세요</div>' +
        '<ul class="tut-sl done">' +
        '<li><span class="tlx"><b>시설</b> 공터에 지은 기본 건물(시장·농원·병영·주점·연병장·순찰소)은 담당이 없어도 효과의 절반이 돌고, 장수를 앉히면 100~150%가 됩니다</span></li>' +
        '<li><span class="tlx"><b>인원</b> 한 달에 장수 한 명은 <b>건물 담당</b>이거나 <b>명령 한 번</b> — 남는 인원을 어디에 쓸지가 내정의 핵심입니다</span></li>' +
        '<li><span class="tlx"><b>주점</b> 배속해 두면 <b>다음 달</b>에 반값 등용을 자동으로 협상합니다</span></li>' +
        '<li><span class="tlx"><b>전장</b> 고지대는 사거리·명중, 갈대밭은 엄폐, 성문을 부수면 함락입니다</span></li>' +
        '</ul>' +
        '<p class="modal-sub">본편은 87개 거점 · ' + factionCount() + '세력입니다. 입문 추천은 <b>유비군</b> — 떨어져 있고 좋은 장수가 많습니다.</p>' +
        '</div>',
      actions: [{
        label: '확인', primary: true, onClick: function () { exit(); backToTitle(); },
      }],
    });
  }

  function onLose() {
    T.inBattle = false;
    document.body.classList.remove('tut-battle');
    T.step = 8;
    var cs = homeCs();
    if (SK.state) {
      SK.state.tutorialStep = 8;
      if (SK.state.cities[FOE]) SK.state.cities[FOE].troops = FOE_TROOPS;
      if (cs && cs.troops < 3000) cs.troops = 4000;   /* 재도전할 수 있게 최소 병력은 되돌려 준다 */
      /* v7.39 — 패배로 전투가 끝났으니 출진 전 병력 백업은 지운다 */
      if (SK.state.tutBattleBackup) { try { delete SK.state.tutBattleBackup; } catch (e) { SK.state.tutBattleBackup = null; } }
      try { SK.save(); } catch (e) { /* ignore */ }
    }
    render();
    setTimeout(function () {
      if (!T.active) return;
      if (SK.state && SK.state.cities[HOME] && SK.state.cities[HOME].owner === 'caocao') SK.openCity(HOME);
      SK.toast('다시 [군사] → [출진]으로 도전해 보세요 — [자동]·[×배속]을 쓰면 빠릅니다');
    }, 380);
  }

  /* ───────────── app.js 훅 수신 ───────────── */
  /* v6.71 — '이번 판에서 실제로 한 내정 명령'은 **어느 단계에 있든** 세이브에 남긴다.
     2단계에서 먼저 백성 위로를 해 두면 3단계에서 ✓가 안 붙어 같은 명령을 또 시키던
     문제(사용자 12-10 제보 "튜토리얼에서 백성 위로 했는데 계속하게 함")를 막는다.
     판정은 s.tutActs 한 곳에서만 하고, T.done 은 그 사본이다. */
  var ACT_KEYS = { comfort: 1, recruit: 1, train: 1, explore: 1 };
  function actMap(s) {
    s = s || SK.state;
    if (!s) return {};
    if (!s.tutActs || typeof s.tutActs !== 'object') s.tutActs = {};
    return s.tutActs;
  }
  function syncDone() {
    var a = actMap();
    Object.keys(ACT_KEYS).forEach(function (k) { if (a[k]) T.done[k] = true; });
  }
  function noteAction(key, cityId) {
    if (!T.active) return;
    if (!T.step) return;
    if (!ACT_KEYS[key]) return;
    var first = !T.done[key];
    T.done[key] = true;
    T.justActed = Date.now();
    actMap()[key] = Number((SK.state && SK.state.turn) || 1);
    try { SK.save(); } catch (e) { /* ignore */ }
    if (!first) return;
    render();
    try { tick(); } catch (e) { /* ignore */ }
  }
  function noteTavern(log) {
    if (!T.active) return;
    if (!Array.isArray(log)) return;
    T.tavern = log.slice();
    /* v7.39 — [P2] 등용 결과 창을 보기 전에 새로고침해도 결과를 다시 보여 줄 수 있게 세이브에도 남긴다 */
    try { if (SK.state) SK.state.tutTavern = T.tavern.slice(0, 20); } catch (e) { /* ignore */ }
  }

  /* v6.19c — 본편 쪽(app.js)이 '지금 입문 판인가'를 물어볼 수 있게 열어 둔다. */
  SK.isTutorial = function () {
    return !!(T.active || (SK.state && SK.state.tutorial));
  };

  g.SKTUT = {
    get active() { return T.active; },
    get step() { return T.step; },
    isTutorial: SK.isTutorial,
    start: start,
    exit: exit,
    openSortie: openSortie,
    battleStart: battleStart,
    onWin: onWin,
    onLose: onLose,
    noteAction: noteAction,
    noteTavern: noteTavern,
    keys: { save: TKEY, home: HOME, foe: FOE },
  };
})(typeof window !== 'undefined' ? window : this);
