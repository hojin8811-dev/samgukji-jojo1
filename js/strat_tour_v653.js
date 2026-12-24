/* =====================================================================
 * 《삼국지-꼬마영웅 난타전》 v6.66 — 🌸 여군사 전신 튜토리얼 (js/strat_tour_v653.js)
 *
 *  기본 참모(아줌마 군사 **덕순** — v7.33)의 **전신 투명 PNG**가 화면 오른쪽에 서서 왼쪽 카드를 가리키며,
 *  본편 `[새로 시작]` 유저에게 **내정 풀사이클 7단계**를 안내한다.
 *
 *  ── v6.66 (본편 안내를 입문 튜토리얼과 같은 내정 풀사이클로) ─────────────
 *   사용자 지적: 본편 [새로 시작]으로 들어가도 여전히 "1단계: 주점을 짓고 인재 1명을
 *   등용하세요"가 떠서 "내가 말한 대로 안 하고 주점 짓고 등용을 하라고 한다".
 *   → v6.65 입문 튜토리얼(js/tutorial.js)과 **같은 순서**로 전면 개편.
 *
 *     1단계 · 기본 건물 채우기 — 내 성 공터(＋)에 기본 6종(시장·농원·병영·주점·
 *             연병장·순찰소) 중 아직 없는 건물을 짓는다.
 *             · 성마다 시작 건물/공터가 달라 `공터가 0개`이거나 `6종을 다 지었으면`
 *               자동 완료로 처리한다(영안처럼 공터 0인 성에서 막히지 않는다).
 *     2단계 · 전체 인원 배치 — 시설에 장수를 배속([＋ 빈 자리 자동 배치] 또는 개별 배속).
 *             `빈 시설이 모두 차거나 대기 장수가 모두 배치`되면 완료.
 *     3단계 · 백성 위로 · 군사 징병 · 군사 훈련 — 남은 인원으로 각 1회(✓ 표시).
 *     4단계 · 탐색 — [인사·탐색] → 탐색 1회.
 *     5단계 · 턴 종료([다음 달]) — 월정산 뒤 **주점 배속 등용 성공/실패 결과** 안내.
 *     마무리 — "이렇게 내정을 다스리고 군사를 늘려 영지를 늘리세요" 안내 뒤
 *             여군사 안내와 초보 퀘스트를 함께 깔끔히 종료(퇴장).
 *
 *  ── v6.56 이후 지켜 온 것 ────────────────────────────────────────────
 *   · 안내 카드는 어둠 상자와 금빛 점선 테두리로 지금 누를 곳을 가리키되,
 *     어둠·테두리는 pointer-events:none 이라 **뒤의 진짜 버튼을 그대로 누를 수 있다**.
 *   · 게임 창(#modal-root .modal-layer)이 뜨면 안내는 **스스로 접히고** 창이 닫히면
 *     되살아난다(창·[닫기]를 가리지 않는다). 안내를 열 때는 열려 있던 창을 먼저 닫는다.
 *   · 단계는 세이브 값으로 판정한다 — 명령을 실행하면 [다음]을 누르지 않아도
 *     '✓ 완료'를 잠깐 보여 주고 스스로 다음 단계로 넘어간다.
 *   · [다시 보기]는 아직 못 이룬 첫 단계부터 연다.
 *   · 입문 튜토리얼(s.tutorial / SK.isTutorial()), 열전(s.story), 원정 화면,
 *     관리자 🤖 올자동 중에는 뜨지 않는다.
 *
 *  ── 소세력·예외 상황 소프트락 방지 (v6.66) ───────────────────────────
 *   · 1단계: 공터 0 · 기본 6종 완료 · 금 부족 → 자동 완료 또는 [다음]으로 건너뛴다.
 *   · 2단계: 대기 장수가 없으면(모두 이번 달 일을 마침) 자동 완료.
 *   · 3·4단계: 배속을 일부 풀면 대기 장수가 생기고, [다음 달]로 달을 넘기면
 *     모두의 행동이 새로 생긴다. 그래도 안 되면 각 단계 [다음]이 건너뛰기다.
 *   · 완료 판정은 '지금 세이브의 실제 상태'만 본다(기준값을 찍어 두지 않는다).
 *
 *  · 진행 상태는 s.strategists(js/strategists_v653.js)에 남는다:
 *      { tv2:1, stStep:1, t0:시작 달, marks:{comfort,recruit,train,explore},
 *        tlog:[주점 배속 보고], rw:{1,3,5}, tour:0|1 }
 *  · 초보 퀘스트 배너(js/novice_v639.js)는 이 파일의 SK.stratTour.status() 를 그대로
 *    읽어 같은 단계·같은 문구를 보여 준다(두 안내가 서로 모순되지 않는다).
 * ===================================================================== */
(function (g) {
  'use strict';
  var SK = g.SK || (g.SK = {});
  var DIR = 'assets/strategists/';
  /* v7.33 — 안내 캐릭터는 **기본 무료 참모(아줌마 군사 덕순)**다.
     (미소녀 여군사 12인은 전원 유료가 되어, 처음 시작한 유저 곁에 있는 참모로 바꿨다) */
  var HERO_ID = (SK.STRAT_FREE_ID || 'deoksun');
  function heroName() { return SK.STRAT_FREE_NAME || '덕순'; }
  function heroUrl(pose) {
    if (SK.stratPoseUrl) { try { return SK.stratPoseUrl(HERO_ID, pose); } catch (e) { /* ignore */ } }
    return DIR + HERO_ID + '_' + pose + '.webp';
  }

  /* 내 성 공터에 채우는 기본 6종 — js/app.js openBuildList 의 BASE6 와 같은 목록 */
  var BASE6 = [
    { k: 'market', n: '시장' },
    { k: 'farm', n: '농원' },
    { k: 'barracks', n: '병영' },
    { k: 'tavern', n: '주점' },
    { k: 'training', n: '연병장' },
    { k: 'patrol', n: '순찰소' }
  ];
  var BNAME = { market: '시장', farm: '농원', barracks: '병영', tavern: '주점', training: '연병장', patrol: '순찰소' };

  var STEPS = [
    {
      k: '1 / 7 · 기본 건물',
      t: '공터에 기본 건물을 채워요',
      b: '성 화면 <b>[시설 관리]</b> → <b>[내성 시설 보기 · 건설]</b>에서 공터(＋)를 눌러 <b>기본 6종</b> 가운데 아직 없는 건물을 지으세요 — 시장 · 농원 · 병영 · 주점 · 연병장 · 순찰소.',
      doneT: '기본 건물 — 1단계 완료!',
      mapHint: '지도에서 <b>내 성</b>을 눌러 들어가면 시작할 수 있어요.',
      city: ['.city-commands .cmd[data-grp="facility"]']
    },
    {
      k: '2 / 7 · 인원 배치',
      t: '장수를 건물마다 앉혀요',
      b: '성 화면 <b>[시설]</b> 탭의 <b>[＋ 빈 자리 자동 배치]</b>을 누르면 알맞은 장수가 한 번에 앉습니다. 직접 앉히려면 건물 카드를 눌러 담당을 고르세요. <b>빈 건물이 모두 차면</b> 완료!',
      doneT: '인원 배치 — 2단계 완료!',
      mapHint: '지도에서 <b>내 성</b>을 눌러 <b>[시설]</b> 탭으로 들어가세요.',
      city: ['#btn-auto-duty', '#city-tabs .ct-tab[data-tab="facility"]']
    },
    {
      /* v6.91 — 예전 3단계는 위로·징병·훈련을 한 단계에 묶어 두어, 백성 위로 1회로는
         단계가 넘어가지 않았다(사용자 제보). 이제 명령 하나가 한 단계다. */
      k: '3 / 7 · 백성 위로',
      t: '백성 위로를 한 번 하세요',
      b: '<b>[시설 관리] → [백성 위로]</b>를 <b>한 번</b> 하면 바로 다음 단계(징병)로 넘어갑니다. 남은 인원 중 한 명이 이번 달 행동을 씁니다.',
      doneT: '백성 위로 — 3단계 완료!',
      mapHint: '지도에서 <b>내 성</b>을 눌러 <b>[시설 관리]</b>로 들어가세요.',
      city: ['.grp-row[data-k="comfort"]', '.city-commands .cmd[data-grp="facility"]']
    },
    {
      k: '4 / 7 · 징병',
      t: '징병으로 병력을 늘려요',
      b: '<b>[군사] → [징병]</b>을 <b>한 번</b> 하면 바로 다음 단계(훈련)로 넘어갑니다. 금이 들고 고른 장수가 이번 달 행동을 씁니다.',
      doneT: '징병 — 4단계 완료!',
      mapHint: '지도에서 <b>내 성</b>을 눌러 <b>[군사]</b>로 들어가세요.',
      city: ['.grp-row[data-k="recruit"]', '.city-commands .cmd[data-grp="military"]']
    },
    {
      k: '5 / 7 · 훈련',
      t: '훈련으로 병사 훈련도를 올려요',
      b: '<b>[군사] → [훈련]</b>을 <b>한 번</b> 하면 바로 다음 단계(탐색)로 넘어갑니다. 징병으로 섞인 신병 때문에 내려간 훈련도를 되돌리는 명령입니다.',
      doneT: '훈련 — 5단계 완료!',
      mapHint: '지도에서 <b>내 성</b>을 눌러 <b>[군사]</b>로 들어가세요.',
      city: ['.grp-row[data-k="train"]', '.city-commands .cmd[data-grp="military"]']
    },
    {
      k: '6 / 7 · 탐색',
      t: '남는 인원을 산야로 보내요',
      b: '성 화면 <b>[인사·탐색]</b> → <b>[탐색 — 보물·은거 인재]</b>에서 장수를 골라 보내면 보물·인재·의용병을 찾습니다. <b>탐색 1회</b>면 6단계 완료!',
      doneT: '탐색 — 6단계 완료!',
      mapHint: '지도에서 <b>내 성</b>을 눌러 <b>[인사·탐색]</b>으로 들어가세요.',
      city: ['.grp-row[data-k="explore"]', '.city-commands .cmd[data-grp="talent"]']
    },
    {
      k: '7 / 7 · 다음 달',
      t: '달을 넘겨 주점 등용 결과를 봐요',
      b: '<b>[다음 달]</b>을 눌러 월정산을 받으면, <b>주점에 배속한 장수</b>가 재야 인재와 반값 등용을 협상합니다. 성공하면 그 장수가 성으로 합류합니다.',
      doneT: '다음 달 — 7단계 완료!',
      mapHint: '지도 아래 <b>[다음 달]</b>을 눌러도 됩니다.',
      city: ['#btn-city-next'],
      map: ['#btn-next-month']
    }
  ];
  var FINAL_KICK = '🎓 마무리';
  var FINAL_TITLE = '내정의 한 바퀴를 다 돌았습니다';
  var FINAL_LINE = '이렇게 내정을 다스리고<br>군사를 늘려 영지를 늘리세요';

  var root = null, stepIdx = 0, timer = null, autoDone = false, lastSig = '';
  var justActed = 0;   /* v6.91 — 명령을 막 마친 뒤 뜨는 '결과창'에만 안내 한 줄을 붙인다 */
  /* v6.56 — active = 안내가 '돌고 있는' 상태. 창이 열려 잠깐 접혀 있어도(숨김) active 는 유지된다 */
  var active = false, doneAt = 0, doneIdx = -1, closedAt = 0;
  var phase = 'step';                 /* 'step' | 'final' */
  var grantLock = false;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function isOpen() { return !!(active && root && !root.hidden); }
  function screenActive(id) {
    var el = document.getElementById(id);
    return !!(el && el.classList.contains('active'));
  }
  function inBattle() {
    return screenActive('screen-battle') || (SK.battleLive && SK.battleLive());
  }
  /* 게임 창(SK.modal 한 겹 이상)이 떠 있는가 — #modal-root 는 #app 안, #strat-tour 는 body 라
     창이 뜬 채로 두면 안내가 창 위에 겹친다. 겹치면 안내를 접는다. */
  function windowOpen() {
    /* v7.01 — 지도 성 시트(적성 정보·[출진]/[정찰]/[닫기])도 '열린 창'으로 본다.
       안내 카드가 시트 단추줄을 덮어 출진을 누를 수 없던 문제를 막는다. */
    if (document.querySelector('#modal-root .modal-layer')) return true;
    var sh = document.querySelector('#city-sheet');
    if (sh && !sh.hidden) { var r = sh.getBoundingClientRect(); if (r.height > 2) return true; }
    /* v7.12 — 지도에서 목표(성)를 고르는 줄(#map-pick-bar)도 같은 창으로 본다. 예전에는
       이 줄을 모른 채 카드가 남아, 출진 목표 카드(심도·강릉)의 오른쪽 절반과 목표 안내 문단을
       덮었다(1막 내정 안내 실측). 고르기를 끝내면 카드가 다시 나타난다. */
    var pb = document.querySelector('#map-pick-bar');
    if (pb && !pb.hidden) { var pr = pb.getBoundingClientRect(); if (pr.height > 2) return true; }
    return false;
  }
  /* 열려 있는 게임 창을 모두 닫는다 (안내를 열 때 한 번) */
  function closeWindows() {
    var stack = [];
    try { stack = (SK.modalStack || []).slice(); } catch (e) { stack = []; }
    for (var i = stack.length - 1; i >= 0; i--) {
      try { if (stack[i] && stack[i].close) stack[i].close(); } catch (e) { /* ignore */ }
    }
    try {
      var rest = document.querySelectorAll('#modal-root .modal-layer');
      for (var j = 0; j < rest.length; j++) {
        var b = rest[j].querySelector('.modal-actions button');
        if (b) { try { b.click(); } catch (e) { /* ignore */ } }
      }
    } catch (e) { /* ignore */ }
  }
  /* 이 안내를 띄우면 안 되는 판인가 — 입문 튜토리얼·열전·원정·관리자 올자동 */
  function blockedMode(s) {
    s = s || SK.state;
    if (!s) return true;
    if (s.tutorial || s.story) return true;
    if (SK.isTutorial && SK.isTutorial()) return true;
    if (SK.devObs && SK.devObs.on) return true;
    if (screenActive('screen-expedition') || screenActive('screen-story') || screenActive('screen-yubi') || screenActive('screen-dongzhuo')) return true;
    return false;
  }

  /* ───────────── 진행 판정 (novice_v639.js 와 공유하는 단일 기준) ───────────── */
  function pfOf(s) { return (s && s.playerFaction) || 'caocao'; }
  function myCities(s) {
    var pf = pfOf(s);
    return (SK.CITY_LIST || []).filter(function (c) { return s.cities[c.id] && s.cities[c.id].owner === pf; });
  }
  /* 내 성 — 군주가 있는 수도 → 마지막에 열었던 성 → 첫 내 성 */
  function homeCityId(s) {
    if (!s || !s.cities) return null;
    var pf = pfOf(s);
    var cap = s.playerCapital;
    if (cap && s.cities[cap] && s.cities[cap].owner === pf) return cap;
    var last = s.lastCity;
    if (last && s.cities[last] && s.cities[last].owner === pf) return last;
    var mine = myCities(s);
    return mine.length ? mine[0].id : null;
  }
  function homeCs(s) {
    var id = homeCityId(s);
    return id ? ((s.cities && s.cities[id]) || null) : null;
  }
  function builtBase(s) {
    var cs = homeCs(s);
    if (!cs || !cs.slots) return [];
    return BASE6.filter(function (b) {
      return cs.slots.some(function (sl) { return sl && sl.key === b.k; });
    }).map(function (b) { return b.k; });
  }
  function freeSlots(s) {
    var cs = homeCs(s);
    if (!cs || !cs.slots) return 0;
    return cs.slots.filter(function (sl) { return sl && !sl.key; }).length;
  }
  /* 담당이 빈 시설 — 수련관은 '등록'으로 운영되므로 뺀다(app.js noOwnerN 과 같은 규칙) */
  function dutyStat(s) {
    var cs = homeCs(s);
    if (!cs || !cs.slots) return { total: 0, empty: 0 };
    var total = 0, empty = 0;
    cs.slots.forEach(function (sl) {
      if (!sl || !sl.key || sl.key === 'academy') return;
      total += 1;
      if (!sl.uid) empty += 1;
    });
    return { total: total, empty: empty };
  }
  /* 이번 달 아직 아무 일도 안 한 대기 장수 */
  function idleCount(s) {
    var id = homeCityId(s);
    var cs = s && s.cities && s.cities[id];
    if (!cs) return 0;
    var slots = cs.slots || [];
    return (s.heroes || []).filter(function (h) {
      if (!h || h.city !== id) return false;
      if (h.actedThisMonth || h.transitTo || h.marchId || h.rfgTo) return false;
      if (h.hp != null && h.hp <= 0) return false;
      if (SK.researchOf && SK.researchOf(h)) return false;
      if (slots.some(function (sl) { return sl && (sl.uid === h.uid || sl.deputy === h.uid); })) return false;
      return true;
    }).length;
  }
  function myCityCount(s) { return myCities(s).length; }
  function tavernOwnerOf(s, cityId) {
    var cs = s && s.cities && s.cities[cityId];
    if (!cs || !cs.slots) return '';
    var sl = cs.slots.filter(function (x) { return x && x.key === 'tavern'; })[0];
    if (!sl || !sl.uid) return '';
    var h = (s.heroes || []).filter(function (x) { return x.uid === sl.uid; })[0];
    return h ? h.name : '';
  }

  /* 여군사 진행 상태 — s.strategists 에 남긴다 */
  function flow(s) {
    s = s || SK.state;
    if (!s || !s.cities) return null;
    var o = null;
    try { o = SK.stratEnsure ? SK.stratEnsure(s) : (s.strategists || null); } catch (e) { o = s.strategists || null; }
    if (!o) return null;
    if (o.tv2 !== 1) {
      /* v6.39 이전 세이브 — 흐름 정보를 새로 잡는다. 이미 굴러간 판(4개월차 이후)은 손대지 않는다. */
      if ((s.turn || 1) > 3 || s.tutorial || s.story) return null;
      o.tv2 = 1;
      o.stStep = 1;
      o.t0 = s.turn || 1;
      o.marks = o.marks || {};
      o.tlog = o.tlog || [];
      o.rw = o.rw || {};
    }
    if (!o.marks) o.marks = {};
    if (!Array.isArray(o.tlog)) o.tlog = [];
    if (!o.rw) o.rw = {};
    if (o.t0 == null) o.t0 = s.turn || 1;
    return o;
  }
  SK.stratFlow = flow;

  function status(s) {
    s = s || SK.state;
    if (!s || !s.cities) return null;
    var o = flow(s);
    if (!o) return null;
    var built = builtBase(s);
    var free = freeSlots(s);
    var duty = dutyStat(s);
    var idle = idleCount(s);
    var m = o.marks || (o.marks = {});
    /* v7.57 — 한 번 이룬 건설·배치 단계는 되돌리지 않는다. 징병·위로에 담당 장수를 보내면 배속이 풀려
       '2/7 인원 배치'로 되돌아가 안내가 멈췄다(실기기 제보). 뒤 단계 명령을 이미 한 저장도 통과시킨다. */
    var later = !!(m.comfort || m.recruit || m.train || m.explore);
    var d1 = !!m.s1 || later || (built.length >= BASE6.length) || (free === 0);
    var d2 = !!m.s2 || later || (d1 && (duty.empty === 0 || idle === 0));
    if (o.marks) { if (d1) o.marks.s1 = 1; if (d2) o.marks.s2 = 1; }
    /* v6.91 — 명령 하나가 한 단계. 순서를 바꿔 먼저 해 둔 명령도 그 단계에서 바로 완료로 본다 */
    var d3 = !!m.comfort;
    var d4 = !!m.recruit;
    var d5 = !!m.train;
    var d6 = !!m.explore;
    var d7 = (Number(s.turn) || 1) > (Number(o.t0) || 1);
    return {
      started: true, finished: o.tour === 1,
      base6: BASE6, built: built, freeSlots: free, dutyTotal: duty.total, dutyEmpty: duty.empty,
      idle: idle, marks: m, cities: myCityCount(s), turn: Number(s.turn) || 1, t0: Number(o.t0) || 1,
      taverner: tavernOwnerOf(s, homeCityId(s)), tlog: o.tlog.slice(), cityId: homeCityId(s),
      done: { 1: d1, 2: d2, 3: d3, 4: d4, 5: d5, 6: d6, 7: d7 }
    };
  }
  SK.stratTourStatus = status;

  /* 단계 문구를 밖(초보 배너)과 공유한다 — 두 안내가 절대 다른 말을 하지 않게 */
  SK.stratTourSteps = STEPS.map(function (st) { return { k: st.k, t: st.t, b: st.b }; });

  function stepDone(i, s) {
    var st = status(s);
    if (!st) return false;
    return !!st.done[i + 1];
  }
  function firstTodo(s) {
    for (var i = 0; i < STEPS.length; i++) if (!stepDone(i, s)) return i;
    return -1;
  }
  function allDone(s) { return firstTodo(s) < 0; }

  /* ───────────── 보상 (초보 퀘스트) — 단계가 끝나면 자동 지급 ─────────────
     1단계 금 +1,000 · 3단계 쌀 +2,000 · 5단계 보물 1개(없으면 금·쌀 1,500).
     배너(js/novice_v639.js)가 따로 [받기]를 두지 않고 여기서 한 번만 지급해
     두 안내가 서로 다른 보상을 약속하는 일이 없다. */
  function grantTreasure(s) {
    var owned = {};
    (s.treasures || []).forEach(function (id) { owned[id] = 1; });
    (s.heroes || []).forEach(function (h) {
      Object.keys(h.equip || {}).forEach(function (k) { if (h.equip[k] != null) owned[h.equip[k]] = 1; });
    });
    var open = (typeof SK.treasureOpen === 'function') ? SK.treasureOpen : function () { return true; };
    var pool = (SK.TREASURES || []).filter(function (t) {
      return t && !owned[t.id] && (t.grade === '일반' || t.grade === '희귀') && open(t);
    });
    if (!pool.length) return null;
    var t = pool[Math.floor(Math.random() * pool.length)];
    s.treasures = s.treasures || [];
    s.treasures.push(t.id);
    if (SK.codexTreasure) { try { SK.codexTreasure(t.id); } catch (e) { /* ignore */ } }
    return t;
  }
  function grantRewards() {
    if (grantLock) return;
    var s = SK.state;
    if (!s || !s.cities) return;
    if (blockedMode(s)) return;
    var o = flow(s);
    if (!o || o.tour === 1) return;
    var st = status(s);
    if (!st) return;
    var give = [];
    if (st.done[1] && !o.rw[1]) {
      o.rw[1] = st.turn; s.gold += 1000;
      give.push('금 +1,000');
    }
    if (st.done[3] && !o.rw[3]) {
      o.rw[3] = st.turn; s.food += 2000;
      give.push('쌀 +2,000');
    }
    if (st.done[7] && !o.rw[5]) {
      o.rw[5] = st.turn;
      var t = grantTreasure(s);
      if (t) give.push('보물 「' + (t.name || '') + '」');
      else { s.gold += 1500; s.food += 1500; give.push('금 1,500 · 쌀 1,500'); }
    }
    if (!give.length) return;
    grantLock = true;
    try {
      if (SK.save) { try { SK.save(); } catch (e) { /* ignore */ } }
      if (SK.refreshHud) { try { SK.refreshHud(); } catch (e) { /* ignore */ } }
      if (SK.sfx) { try { SK.sfx.play('coin'); } catch (e) { /* ignore */ } }
      if (SK.toast) SK.toast('🌱 초보 보상 — ' + give.join(' · '));
    } finally { setTimeout(function () { grantLock = false; }, 600); }
  }

  /* v7.16 — 텍스트 다이어트: 입문 안내 문단은 두 줄만 보이고 [자세히]로 펼친다.
     (문장을 잘라내지 않고 그대로 두고, 보이는 높이만 줄인다) */
  function paintMore(card) {
    if (!card) return;
    var body = card.querySelector('.stt-body');
    var more = card.querySelector('.stt-more');
    if (!body || !more) return;
    body.classList.remove('open');
    more.hidden = true;
    more.textContent = '자세히 ⌄';
    requestAnimationFrame(function () {
      more.hidden = body.scrollHeight <= body.clientHeight + 2;
    });
  }

  /* ───────────── DOM ───────────── */
  function dotsHtml() {
    var out = '';
    for (var i = 0; i < STEPS.length; i++) out += '<i></i>';
    return out;
  }
  function build() {
    if (root) return root;
    root = document.createElement('div');
    root.id = 'strat-tour';
    root.className = 'stt';
    root.hidden = true;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'false');
    root.setAttribute('aria-label', '참모 ' + heroName() + '의 초보 안내');
    root.innerHTML =
      '<div class="stt-dim" aria-hidden="true"><i class="stt-sh top"></i><i class="stt-sh left"></i><i class="stt-sh right"></i><i class="stt-sh bottom"></i></div>' +
      '<svg class="stt-line" aria-hidden="true"><path d="M0 0 L0 0" /><circle cx="-9" cy="-9" r="3.2" /></svg>' +
      '<div class="stt-ring" aria-hidden="true"><b class="stt-here">지금 여기</b></div>' +
      '<img class="stt-hero" id="stt-hero" src="' + heroUrl('idle') + '" alt="참모 ' + heroName() + '" />' +
      '<div class="stt-card" role="document">' +
        '<div class="stt-top">' +
          '<span class="stt-kick"></span>' +
          /* v6.80 — QA D-3: 지도 1/3을 덮어 시야가 답답하다. 접기/펼치기 단추를 카드 머리에 둔다. */
          '<button type="button" class="stt-min" aria-label="초보 안내 접기" title="안내 접기(지도 보기)">⌃</button>' +
          '<span class="stt-dots" aria-hidden="true">' + dotsHtml() + '</span>' +
        '</div>' +
        '<b class="stt-title"></b>' +
        '<i class="stt-mstat" aria-hidden="true"></i>' +
        '<em class="stt-expand">펼치기 ⌄</em>' +
        '<p class="stt-body"></p>' +
        '<button type="button" class="stt-more" hidden>자세히 ⌄</button>' +
        '<div class="stt-chips" hidden></div>' +
        '<p class="stt-note" hidden></p>' +
        '<p class="stt-hint"></p>' +
        '<div class="stt-btns">' +
          '<button type="button" class="stt-prev" aria-label="이전 단계">◀</button>' +
          '<button type="button" class="stt-next">다음</button>' +
          '<button type="button" class="stt-skip">건너뛰기</button>' +
          /* v6.63 — 전신 일러스트 접기 토글 (하단 커맨드를 가리지 않게) */
          '<button type="button" class="stt-art" aria-label="여군사 그림 접기" title="여군사 그림 접기/펴기">🌸</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(root);

    root.querySelector('.stt-prev').addEventListener('click', function () { go(stepIdx - 1); });
    root.querySelector('.stt-next').addEventListener('click', function () {
      if (phase === 'final') { finishFlow(true); return; }
      if (stepIdx >= STEPS.length - 1) {
        /* 아직 달을 넘기지 않았으면 마무리로 넘어가지 않고 [다음 달]을 안내한다
           (결과를 못 보고 지나치는 일을 막는다 — 건너뛰기는 [건너뛰기]) */
        if (!stepDone(stepIdx, SK.state)) {
          if (SK.toast) SK.toast('성 화면이나 지도 아래의 [다음 달]을 누르면 월정산과 함께 주점 결과가 나옵니다.');
          return;
        }
        toFinal();
        return;
      }
      go(stepIdx + 1);
    });
    root.querySelector('.stt-skip').addEventListener('click', function () { finishFlow(true); });
    /* v7.16 — 두 줄로 접힌 안내 문단 펴기 */
    var moreBtn0 = root.querySelector('.stt-more');
    if (moreBtn0) moreBtn0.addEventListener('click', function (e) {
      e.stopPropagation();
      var body0 = root.querySelector('.stt-body');
      if (!body0) return;
      var on = body0.classList.toggle('open');
      moreBtn0.textContent = on ? '접기 ⌃' : '자세히 ⌄';
    });
    /* v6.63 — 그림 접기/펴기 (선택은 이 기기에 기억) */
    var artBtn = root.querySelector('.stt-art');
    function paintArtBtn() {
      var hid = root.classList.contains('art-hide');
      if (!artBtn) return;
      artBtn.classList.toggle('on', hid);
      artBtn.setAttribute('aria-label', hid ? '여군사 그림 펴기' : '여군사 그림 접기');
    }
    if (artBtn) artBtn.addEventListener('click', function () {
      root.classList.toggle('art-hide');
      paintArtBtn();
      try { localStorage.setItem('sk.stt.art', root.classList.contains('art-hide') ? '0' : '1'); } catch (e) { /* ignore */ }
    });
    try { if (localStorage.getItem('sk.stt.art') === '0') root.classList.add('art-hide'); } catch (e) { /* ignore */ }
    paintArtBtn();
    /* 카드 안 누름이 뒤 화면으로 새지 않게만 막는다 (나머지 화면은 그대로 조작 가능) */
    root.querySelector('.stt-card').addEventListener('click', function (e) {
      e.stopPropagation();
      /* v6.80 — 접힌 미니 카드를 누르면 다시 펼친다 (QA D-3) */
      if (root.classList.contains('mini')) { root.classList.remove('mini', 'mini-bottom'); root.dataset.miniManual = '1'; delete root.dataset.miniAuto; lastSig = ''; paint(); }
    });
    /* v6.80 — 접기: 카드를 한 줄 띠로 줄여 지도 시야를 살린다 */
    var minBtn = root.querySelector('.stt-min');
    if (minBtn) minBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      root.classList.add('mini');
      lastSig = ''; paint();          /* v6.91 — 접힌 띠 문구로 다시 그린다 */
    });
    return root;
  }

  /* ───────────── 목표 찾기 ───────────── */
  function findTarget(i, s) {
    var st = STEPS[i];
    if (!st) return null;
    if (screenActive('screen-city')) {
      var sels = st.city || [];
      for (var j = 0; j < sels.length; j++) {
        var el = document.querySelector(sels[j]);
        /* 다른 탭에 가려 화면에 없는 버튼은 건너뛴다(0×0). 그러면 마지막 후보(탭 버튼)가 잡힌다. */
        if (el) {
          var rr = el.getBoundingClientRect();
          if (rr && rr.width > 1 && rr.height > 1) return { el: el, where: 'city' };
        }
      }
      return null;
    }
    if (screenActive('screen-map')) {
      if (st.map) {
        for (var k = 0; k < st.map.length; k++) {
          var mb = document.querySelector(st.map[k]);
          if (mb && mb.getBoundingClientRect().width > 1) return { el: mb, where: 'map' };
        }
      }
      var cap = homeCityId(s);
      if (cap) {
        var m = document.querySelector('#city-markers .marker[data-id="' + cap + '"]');
        if (m) return { el: m, where: 'map' };
      }
    }
    return null;
  }

  /* ───────────── 그리기 ───────────── */
  /* 지도 마커(.marker)는 겉 상자가 0×0 이고 아이콘·히트박스가 따로 그려진다.
     그럴 때는 자식(그림·히트박스)들의 합친 네모를 목표 상자로 쓴다. */
  function rectOf(el) {
    if (!el || !el.getBoundingClientRect) return null;
    var r = el.getBoundingClientRect();
    if (r && r.width > 1 && r.height > 1) return r;
    var kids = el.querySelectorAll('.m-hit, .m-icon, img, svg, i');
    var l = null, t = null, ri = null, b = null;
    for (var i = 0; i < kids.length; i++) {
      var q = kids[i].getBoundingClientRect();
      if (!q || q.width < 1 || q.height < 1) continue;
      l = (l == null) ? q.left : Math.min(l, q.left);
      t = (t == null) ? q.top : Math.min(t, q.top);
      ri = (ri == null) ? q.right : Math.max(ri, q.right);
      b = (b == null) ? q.bottom : Math.max(b, q.bottom);
    }
    if (l == null) return null;
    if (ri - l < 12 || b - t < 12) {   /* 너무 작으면 손가락이 닿는 만큼 넓힌다 */
      var cx = (l + ri) / 2, cy = (t + b) / 2;
      l = cx - 18; ri = cx + 18; t = cy - 18; b = cy + 18;
    }
    return { left: l, top: t, right: ri, bottom: b, width: ri - l, height: b - t };
  }
  function placeDim(rect) {
    var W = window.innerWidth, H = window.innerHeight;
    var pad = 6;
    var x0 = rect ? Math.max(0, rect.left - pad) : 0;
    var y0 = rect ? Math.max(0, rect.top - pad) : 0;
    var x1 = rect ? Math.min(W, rect.right + pad) : 0;
    var y1 = rect ? Math.min(H, rect.bottom + pad) : 0;
    var sh = root.querySelectorAll('.stt-sh');
    var set = function (el, l, t, w, h) {
      el.style.left = l + 'px'; el.style.top = t + 'px';
      el.style.width = Math.max(0, w) + 'px'; el.style.height = Math.max(0, h) + 'px';
    };
    if (!rect) {
      set(sh[0], 0, 0, 0, 0); set(sh[1], 0, 0, 0, 0); set(sh[2], 0, 0, 0, 0);
      set(sh[3], 0, 0, W, H);
      return;
    }
    set(sh[0], 0, 0, W, y0);                 // 위
    set(sh[1], 0, y0, x0, y1 - y0);          // 왼
    set(sh[2], x1, y0, W - x1, y1 - y0);     // 오른
    set(sh[3], 0, y1, W, H - y1);            // 아래
  }
  function placeRing(rect) {
    var ring = root.querySelector('.stt-ring');
    if (!rect) { ring.hidden = true; return; }
    var pad = 6;
    ring.hidden = false;
    ring.style.left = Math.max(0, rect.left - pad) + 'px';
    ring.style.top = Math.max(0, rect.top - pad) + 'px';
    ring.style.width = Math.min(window.innerWidth, rect.width + pad * 2) + 'px';
    ring.style.height = Math.min(window.innerHeight, rect.height + pad * 2) + 'px';
    var here = ring.querySelector('.stt-here');
    /* 표는 테두리 위쪽에 — 화면 맨 위 요소면 안쪽으로 넣는다 */
    var top = rect.top - pad;
    here.classList.toggle('in', top < 34);
  }
  function placeCard(rect) {
    var card = root.querySelector('.stt-card');
    var H = window.innerHeight;
    var head = document.querySelector('#screen-city.active .city-top');
    var headBottom = head ? head.getBoundingClientRect().bottom : 0;
    /* v7.01 — 하단 명령줄 바로 위에 앉힌다 (예전엔 bottom:10px 이라 명령줄을 덮었다) */
    var bar = document.querySelector('#screen-city.active .city-commands')
      || document.querySelector('#screen-map.active .map-bottom');
    var barH = bar ? Math.round(bar.getBoundingClientRect().height) : 0;
    function clearShrink() { card.style.maxHeight = ''; root.classList.remove('mini-lite'); }
    function putTop() {
      clearShrink();
      card.classList.remove('mini', 'mini-bottom');
      card.classList.add('top'); card.classList.remove('bottom');
      root.classList.add('card-top');
      card.style.top = (headBottom > 0 ? Math.max(66, Math.round(headBottom) + 8) : 66) + 'px';
      card.style.bottom = '';
    }
    function putBottom() {
      clearShrink();
      card.classList.remove('mini', 'mini-bottom');
      card.classList.remove('top'); card.classList.add('bottom');
      root.classList.remove('card-top');
      card.style.top = '';
      /* v7.01 — 지도에서는 아래 배지(연무장·총도독·세력일람) 위로 (예전 map-safe 148px 유지) */
      var isMap = !!document.querySelector('#screen-map.active');
      card.style.bottom = (isMap ? Math.max(148, barH + 6) : Math.max(10, barH + 6)) + 'px';
    }
    /* v6.99 — 성 화면 세 번째 자리: 탭 줄 바로 아래(내정 목록 위). 장면 위 표지 핀을 덮지 않는 자리다. */
    function putUnderTabs() {
      var tabs = document.querySelector('#screen-city.active #city-tabs');
      if (!tabs) return false;
      var tb = tabs.getBoundingClientRect().bottom;
      clearShrink();
      card.classList.remove('mini', 'mini-bottom');
      card.classList.add('top'); card.classList.remove('bottom');
      root.classList.add('card-top');
      card.style.top = Math.round(tb + 8) + 'px';
      card.style.bottom = '';
      return true;
    }
    /* v7.01 — 네 번째 자리: 장면(탭 위)까지만 차지하게 높이를 줄이고 안쪽 스크롤로 읽는다 */
    function putShrink() {
      var tabs = document.querySelector('#screen-city.active #city-tabs');
      if (!tabs) return false;
      var top = headBottom > 0 ? Math.max(66, Math.round(headBottom) + 8) : 66;
      var limit = Math.round(tabs.getBoundingClientRect().top) - 8;
      if (limit - top < 130) return false;
      clearShrink();
      card.classList.add('top'); card.classList.remove('bottom');
      root.classList.add('card-top');
      card.style.top = top + 'px';
      card.style.bottom = '';
      card.style.maxHeight = (limit - top) + 'px';
      return true;
    }
    /* v7.01 — 진입 줄 바로 아래부터 명령줄 위까지만 차지하고 안쪽 스크롤로 읽는다
       (긴 안내문 때문에 카드가 자라 진입 줄을 덮던 자리를 바로잡는다) */
    function putBottomFit() {
      var gs = [].slice.call(document.querySelectorAll('#btn-dom-advice, #btn-strat, #btn-auto-city-city')).filter(function (e) {
        var r0 = e.getBoundingClientRect(); return r0.width > 2 && r0.height > 2 && !e.hidden;
      });
      var bottom = Math.max(10, barH + 6);
      var limit = H - bottom;
      var topLimit = 0;
      gs.forEach(function (e) { var r0 = e.getBoundingClientRect(); if (r0.bottom < limit) topLimit = Math.max(topLimit, r0.bottom); });
      var avail = limit - topLimit - 6;
      if (avail < 150) return false;
      putBottom();
      card.style.maxHeight = Math.round(avail) + 'px';
      return true;
    }
    /* v7.01 — 마지막 자리: 카드를 한 줄 띠(미니)로 접어 명령줄 위에 앉힌다.
       어느 자리도 주요 단추를 가리지 못할 때만 쓴다(유저가 누르면 다시 펴진다) */
    function putMini() {
      if (root.dataset.miniManual === '1') return false;   /* 유저가 펼친 카드는 다시 접지 않는다 */
      root.classList.add('mini');
      root.dataset.miniAuto = '1';
      card.classList.remove('top');
      card.classList.add('bottom'); card.classList.add('mini-bottom');
      root.classList.remove('card-top');
      card.style.top = '';
      card.style.maxHeight = '';
      card.style.bottom = Math.max(10, barH + 6) + 'px';
      return true;
    }
    /* v7.01 — 미니 띠의 한 줄 문구만 다시 채운다 (paint 를 부르면 placeCard 로 되돌아 무한 반복) */
    function fillMiniText() {
      try {
        var st = status(SK.state);
        if (!st) return;
        var c2 = root.querySelector('.stt-card');
        var k = c2.querySelector('.stt-kick');
        if (k) k.textContent = STEPS[stepIdx].k;
        var ti = c2.querySelector('.stt-title');
        if (ti) ti.textContent = String(STEPS[stepIdx].k).split('·').pop().trim();
        var ms = c2.querySelector('.stt-mstat');
        if (ms) ms.innerHTML = miniStat(stepIdx, st, !!st.done[stepIdx + 1]);
      } catch (e) { /* 문구 실패는 배치를 막지 않는다 */ }
    }
    var nearBottom = rect ? (rect.top + rect.height / 2) > H * 0.5 : false;
    if (nearBottom) putTop(); else putBottom();
    root.classList.toggle('no-target', !rect);
    /* 앞 판에서 자동으로 접힌 띠라면 이번 계산 뒤에도 띠 문구를 맞춘다 */

    /* v6.99 — 안내 카드가 장면 위 표지 핀([관아]·[주점]·[공터]…)을 덮어, 핀 가운데를 눌러도 열리지 않던 문제.
       v7.01 — 성 화면에서는 [군사 조언·내정 실행]·[여군사] 진입 줄과 탭·명령줄까지 지켜야 한다
       (제보: 카드가 내정 탭 첫 두 줄을 덮어 눌리지 않았다).
       자리 후보를 [헤더 아래 → 탭 아래 → 명령줄 위 → 장면만큼 축소 → 한 줄 띠] 순서로 눈여 보고
       목표물·핀·하단 명령줄·주요 진입 단추를 가리지 않는 첫 자리를 쓴다. */
    try {
      var cityOn = !!document.querySelector('#screen-city.active');
      if (cityOn) {
        var pins = [].slice.call(document.querySelectorAll('#scene-hotspots .hs-pin, #scene-hotspots .hotspot'));
        var guards = [].slice.call(document.querySelectorAll('#btn-dom-advice, #btn-strat, #btn-auto-city-city')).filter(function (e) {
          var r0 = e.getBoundingClientRect(); return r0.width > 2 && r0.height > 2 && !e.hidden;
        });
        var tabsEl = document.querySelector('#screen-city.active #city-tabs');
        var cmds = document.querySelector('#screen-city.active .city-commands');
        var overlap = function (a, b) {
          if (!a || !b) return 0;
          return Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)) *
            Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
        };
        var bad = function () {
          var cr = card.getBoundingClientRect();
          if (rect && overlap(cr, rect) > 0) return true;
          if (cmds && overlap(cr, cmds.getBoundingClientRect()) > 0) return true;
          if (tabsEl && overlap(cr, tabsEl.getBoundingClientRect()) > 0) return true;
          for (var g = 0; g < guards.length; g++) {
            if (overlap(cr, guards[g].getBoundingClientRect()) > 0) return true;
          }
          for (var i = 0; i < pins.length; i++) {
            var pr = pins[i].getBoundingClientRect();
            if (pr.width < 2 || pr.height < 2) continue;
            if (overlap(cr, pr) > 0) return true;
          }
          return cr.bottom > H - 4;
        };
        if (bad()) {
          var saved = { top: card.style.top, bottom: card.style.bottom, maxH: card.style.maxHeight,
            cls: card.className, rcls: root.className, mini: root.dataset.miniAuto || '' };
          var tries = [putUnderTabs, putBottom, putBottomFit, putTop, putShrink, putMini];
          var placed = false;
          for (var t = 0; t < tries.length; t++) {
            if (tries[t]() === false) continue;
            if (!bad()) { placed = true; break; }
            /* 실패하면 다음 후보를 위해 원래대로 되돌린다 */
            card.className = saved.cls; root.className = saved.rcls;
            card.style.top = saved.top; card.style.bottom = saved.bottom; card.style.maxHeight = saved.maxH;
            if (saved.mini) root.dataset.miniAuto = saved.mini; else delete root.dataset.miniAuto;
          }
          if (!placed) {
            card.className = saved.cls; root.className = saved.rcls;
            card.style.top = saved.top; card.style.bottom = saved.bottom; card.style.maxHeight = saved.maxH;
            if (saved.mini) root.dataset.miniAuto = saved.mini; else delete root.dataset.miniAuto;
          }
        }
      }
    } catch (e) { /* 안내 자리 계산 실패는 안내를 막지 않는다 */ }

    /* v6.91 — 성 화면에서 카드가 상단 헤더(‹ 지도로 · 성 이름 · 자원)를 덮던 문제.
       헤더 아래로 내려 놓고, 그래도 목표물을 가리면 반대편으로 뒤집는다. */
    if (rect) {
      var cr = card.getBoundingClientRect();
      var hit = Math.max(0, Math.min(cr.bottom, rect.bottom) - Math.max(cr.top, rect.top)) *
        Math.max(0, Math.min(cr.right, rect.right) - Math.max(cr.left, rect.left));
      if (hit > 0) { if (nearBottom) putBottom(); else putTop(); }
    }
    /* v6.75 — 지도 화면에서는 안내 카드가 아래 지도 배지(세력일람·총도독)를 덮지 않게 위로 올린다 */
    try {
      var onMap = !!document.querySelector('#screen-map.active');
      card.classList.toggle('map-safe', onMap);
    } catch (e) { /* ignore */ }
    if (root.classList.contains('mini')) fillMiniText();
  }
  function placeLine(rect) {
    var svg = root.querySelector('.stt-line');
    var path = svg.querySelector('path');
    var dot = svg.querySelector('circle');
    if (!rect) { path.setAttribute('d', 'M0 0 L0 0'); dot.setAttribute('cx', -20); dot.setAttribute('cy', -20); return; }
    var card = root.querySelector('.stt-card');
    var cr = card.getBoundingClientRect();
    /* 카드의 목표 쪽 모서리 → 목표 상자의 가운데 */
    var sx = Math.min(cr.right, Math.max(cr.left, (rect.left + rect.right) / 2));
    var sy = card.classList.contains('bottom') ? cr.top : cr.bottom;
    var ex = (rect.left + rect.right) / 2;
    var ey = (rect.top + rect.bottom) / 2;
    /* 목표가 카드 안쪽이면 선을 그리지 않는다 */
    var inside = ex > cr.left && ex < cr.right && ey > cr.top && ey < cr.bottom;
    if (inside) { path.setAttribute('d', 'M0 0 L0 0'); dot.setAttribute('cx', -20); dot.setAttribute('cy', -20); return; }
    var mx = sx + (ex - sx) * 0.45;
    var my = sy + (ey - sy) * 0.55;
    path.setAttribute('d', 'M' + sx.toFixed(1) + ' ' + sy.toFixed(1) + ' Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + ex.toFixed(1) + ' ' + ey.toFixed(1));
    dot.setAttribute('cx', ex.toFixed(1));
    dot.setAttribute('cy', ey.toFixed(1));
  }

  /* 안내를 보이거나 접는다 (창이 열려 있을 때는 접힘 — active 는 그대로) */
  function show(on) {
    if (!root) return;
    if (on && root.hidden) { root.hidden = false; }
    else if (!on && !root.hidden) { root.hidden = true; closedAt = Date.now(); }
  }

  function chip(label, on) {
    return '<i class="' + (on ? 'on' : '') + '">' + (on ? '✓ ' : '') + label + '</i>';
  }
  function josaHasBatchim(word) {
    var w = String(word || '').trim();
    if (!w) return false;
    var c = w.charCodeAt(w.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return false;
    return (c - 0xAC00) % 28 !== 0;
  }

  function progressHtml(st) {
    if (!st) return { chips: '', note: '' };
    var i = stepIdx + 1;
    var idleTxt = '대기 ' + st.idle + '명';
    if (i === 1) {
      var have = st.built;
      var left = BASE6.filter(function (b) { return have.indexOf(b.k) < 0; });
      var note;
      if (!left.length) note = '기본 건물 <b>6/6</b> — 모두 지었습니다!';
      else if (st.freeSlots === 0) note = '이 성은 <b>공터가 0곳</b> — 다른 건물로 가득 차 1단계를 건너뜁니다.';
      else note = '기본 건물 <b>' + have.length + '/6</b> · 공터 <b>' + st.freeSlots + '곳</b> · 남은 것: <b>' +
        left.map(function (b) { return b.n; }).join(' · ') + '</b>';
      return { chips: BASE6.map(function (b) { return chip(b.n, have.indexOf(b.k) >= 0); }).join(''), note: note };
    }
    if (i === 2) {
      return {
        chips: chip('담당 ' + (st.dutyTotal - st.dutyEmpty) + '/' + st.dutyTotal, st.dutyEmpty === 0) + chip(idleTxt, false),
        note: st.dutyEmpty ? '담당이 빈 시설 <b>' + st.dutyEmpty + '곳</b>' : '모든 시설에 담당이 앉았습니다!'
      };
    }
    if (i === 3 || i === 4 || i === 5) {
      /* v6.91 — 위로·징병·훈련은 각각 한 단계. 같은 칩 줄로 '무엇이 남았는지'를 늘 보여 준다 */
      var now = ['백성 위로', '징병', '훈련'][i - 3];
      var leftNow = [['comfort', '백성 위로'], ['recruit', '징병'], ['train', '훈련']]
        .filter(function (p) { return !st.marks[p[0]]; }).map(function (p) { return p[1]; });
      var note3 = st.idle === 0
        ? '이번 달 대기 장수가 없습니다 — <b>[다음 달]</b>로 넘기면 모두의 행동이 새로 생깁니다.'
        : (leftNow.length > 1
          ? '이번 단계는 <b>' + now + '</b> — 한 번이면 다음 단계로 넘어갑니다 (남은 명령: ' + leftNow.join(' · ') + ')'
          : '이번 단계는 <b>' + now + '</b> — 한 번이면 다음 단계로 넘어갑니다');
      return {
        chips: chip('백성 위로', !!st.marks.comfort) + chip('징병', !!st.marks.recruit) + chip('훈련', !!st.marks.train) + chip(idleTxt, false),
        note: note3
      };
    }
    if (i === 6) {
      return {
        chips: chip('탐색', !!st.marks.explore) + chip(idleTxt, false),
        note: st.idle === 0 ? '이번 달 대기 장수가 없습니다 — 배속을 한 명 풀거나 <b>[다음 달]</b>로 넘기세요.' : ''
      };
    }
    var who = st.taverner;
    return {
      chips: chip('주점 담당 ' + (who || '없음'), !!who) + chip('다음 달', (Number(st.turn) || 1) > (Number(st.t0) || 1)),
      note: who ? '' : '주점에 담당이 없으면 등용이 자동으로 돌지 않습니다 — 그래도 [다음 달]로 넘어가면 됩니다.'
    };
  }

  /* 7단계 — 주점 배속 등용 결과 줄 */
  function tavernRows(st) {
    var s = SK.state;
    var cname = (SK.CITY && SK.CITY[st.cityId] && SK.CITY[st.cityId].name) || '';
    var kindOf = { recruit: '등용 성공', refuse: '등용 실패', explore: '자동 탐색', wander: '방랑 재야', skip: '건너뜀' };
    var lines = (st.tlog || []).filter(function (l) { return l && (!l.city || !cname || l.city === cname); });
    var rows = lines.map(function (l) {
      var txt = String(l.text || '').replace(/^주점 — /, '');
      return '<div class="stt-tv ' + (l.kind || '') + '"><b>' + (kindOf[l.kind] || '주점') + '</b><span>' + esc(txt) + (l.gain ? ' · ' + esc(l.gain) : '') + '</span></div>';
    }).join('');
    var ok = lines.some(function (l) { return l.kind === 'recruit'; });
    var fail = lines.some(function (l) { return l.kind === 'refuse'; });
    var lead;
    if (!st.taverner) lead = '<b>' + esc(cname) + '</b> 주점에 담당을 앉히지 않아 자동 등용이 돌지 않았습니다. 다음 판에는 <b>[＋ 빈 자리 자동 배치]</b>으로 주점을 채워 보세요.';
    else if (ok) lead = '<b>' + esc(st.taverner) + '</b>' + (josaHasBatchim(st.taverner) ? '이' : '가') + ' 주점 담당으로 앉아 <b>등용에 성공</b>했습니다!';
    else if (fail) lead = '<b>' + esc(st.taverner) + '</b>' + (josaHasBatchim(st.taverner) ? '이' : '가') + ' 협상에 나섰지만 이번 달은 <b>등용에 실패</b>했습니다 — 다음 달에 다시 시도합니다.';
    else lead = '<b>' + esc(st.taverner) + '</b>의 주점 배속이 이번 달 재야 인재를 만나지 못해 <b>소문 탐색</b>으로 돌았습니다.';
    return '<div class="stt-tvlead">' + lead + '</div>' + (rows ? '<div class="stt-tvlist">' + rows + '</div>' : '');
  }

  function stepHtml(i, st, done) {
    var step = STEPS[i];
    var kick = step.k, title = step.t, body = step.b;
    var chips = '', note = '';
    if (done) {
      title = step.doneT;
      body = (i === STEPS.length - 1)
        ? tavernRows(st)
        : '<b>잘하셨습니다!</b> 다음 안내로 이어집니다.';
      if (i < STEPS.length - 1) {
        var ph = progressHtml(st);
        chips = ph.chips; note = ph.note;
      }
    } else {
      var ph2 = progressHtml(st);
      chips = ph2.chips; note = ph2.note;
    }
    return { kick: (done ? '✓ ' : '') + kick, title: title, body: body, chips: chips, note: note };
  }

  /* v6.91 — 접힌(미니) 카드의 한 줄: '지금 몇 단계 · 무엇을 했고 무엇이 남았는지'.
     예전에는 미니 카드에 단계 제목만 남아, 백성 위로를 해도 ✓가 보이지 않아
     '안 넘어간다'로 읽혔다(사용자 제보). */
  function miniStat(i, st, done) {
    var head = (i + 1) + '/' + STEPS.length;
    if (i === 0) return head + ' · 건물 <b>' + st.built.length + '/6</b>' + (done ? ' ✓' : '');
    if (i === 1) return head + ' · 담당 <b>' + (st.dutyTotal - st.dutyEmpty) + '/' + st.dutyTotal + '</b>' + (done ? ' ✓' : '');
    if (i === 2 || i === 3 || i === 4) {
      var mk = function (on, label) { return on ? '✓' + label : label; };
      return head + ' · ' + mk(!!st.marks.comfort, '위로') + ' · ' + mk(!!st.marks.recruit, '징병') +
        ' · ' + mk(!!st.marks.train, '훈련') + (done ? ' ✓' : '');
    }
    if (i === 5) return head + ' · 탐색 ' + (st.marks.explore ? '✓' : '—') + ' · 대기 <b>' + st.idle + '명</b>';
    return head + ' · 주점 <b>' + (st.taverner || '없음') + '</b> · 다음 달 ' + (st.turn > st.t0 ? '✓' : '—');
  }

  /* ───────────── 그림(하연)의 3동작 ─────────────
     안내가 말하는 내용에 맞춰 자세가 바뀐다.
       idle   첫 인사 · 첫 단계(기본 건물) — 붓을 들어 맞이하는 자세
       think  배치·명령·탐색·달넘김 안내 — 죽간을 펼쳐 장부를 보는 자세
       action 단계를 이뤘을 때(✓ 칭찬) · 마무리 — 주먹을 들고 환호하는 자세 */
  function heroPoseNow() {
    if (phase === 'final') return 'action';
    var s = SK.state;
    var st = s ? status(s) : null;
    if (st && st.done[stepIdx + 1]) return 'action';
    return stepIdx === 0 ? 'idle' : 'think';
  }
  function paintHero() {
    var el = root && root.querySelector('.stt-hero');
    if (!el) return;
    var p = heroPoseNow();
    var src = heroUrl(p);
    if (el.getAttribute('src') === src) return;
    el.setAttribute('src', src);
    el.setAttribute('alt', '참모 ' + heroName() + ' — ' + (p === 'think' ? '장부를 보는 자세' : (p === 'action' ? '환호하는 자세' : '안내하는 자세')));
    el.classList.remove('posein');
    void el.offsetWidth;
    el.classList.add('posein');
  }

  function paint() {
    if (!active) return;
    /* ① 게임 창이 떠 있으면 통째로 접는다 — 창 위에 겹치지 않게 (v6.56) */
    if (windowOpen()) { show(false); return; }
    show(true);
    try { paintHero(); } catch (e) { /* 그림 교체 실패가 안내를 막지 않는다 */ }
    var s = SK.state;
    if (!s) return;
    var st = status(s);
    if (!st) { close(); return; }

    if (phase === 'final') {
      var card0 = root.querySelector('.stt-card');
      card0.classList.add('done', 'final');
      root.classList.add('done', 'final');
      var sigF = 'final|' + (st.tlog ? st.tlog.length : 0) + '|' + st.turn;
      if (sigF !== lastSig) {
        card0.querySelector('.stt-kick').textContent = FINAL_KICK;
        card0.querySelector('.stt-title').textContent = FINAL_TITLE;
        card0.querySelector('.stt-body').innerHTML =
          '<b class="stt-final">' + FINAL_LINE + '</b>' +
          '<span class="stt-fsub">건물을 짓고 장수를 배치해 내정을 돌리고, 남은 인원으로 병력을 키운 뒤 달을 넘겨 주점 등용까지 확인했습니다.</span>';
        var chF = card0.querySelector('.stt-chips');
        chF.hidden = true;
        var ntF = card0.querySelector('.stt-note');
        ntF.hidden = true;
        card0.querySelector('.stt-hint').hidden = true;
        var dotsF = card0.querySelectorAll('.stt-dots i');
        Array.prototype.forEach.call(dotsF, function (d) { d.className = 'on'; });
        card0.querySelector('.stt-prev').disabled = true;
        card0.querySelector('.stt-next').textContent = '마치기';
        card0.querySelector('.stt-skip').hidden = true;
        lastSig = sigF;
      }
      placeDim(null); placeRing(null); placeCard(null); placeLine(null);
      return;
    }

    var done = !!st.done[stepIdx + 1];
    var tgt = done ? null : findTarget(stepIdx, s);
    var rect = tgt ? rectOf(tgt.el) : null;
    var inCity = screenActive('screen-city');
    var sig = [stepIdx, done ? 1 : 0, inCity ? 'c' : (screenActive('screen-map') ? 'm' : 'x'),
      st.built.length, st.freeSlots, st.dutyEmpty, st.idle, st.turn, st.t0,
      !!st.marks.comfort, !!st.marks.recruit, !!st.marks.train, !!st.marks.explore, st.taverner,
      (st.tlog || []).length,
      tgt ? (tgt.el.className || '') + (tgt.el.dataset ? JSON.stringify(tgt.el.dataset) : '') : '-',
      rect ? Math.round(rect.left) + ',' + Math.round(rect.top) + ',' + Math.round(rect.width) : '-'].join('|');
    if (sig !== lastSig) {
      var card = root.querySelector('.stt-card');
      card.classList.remove('final');
      var info = stepHtml(stepIdx, st, done);
      card.classList.toggle('done', done);
      root.classList.toggle('done', done);
      card.querySelector('.stt-kick').textContent = info.kick;
      /* v6.91 — 접힌(미니) 띠에서는 긴 목표 문장 대신 '3/7 · 백성 위로'처럼 짧게 적어
         진행 줄(.stt-mstat)이 잘리지 않게 한다 */
      card.querySelector('.stt-title').textContent = root.classList.contains('mini')
        ? String(STEPS[stepIdx].k).split('·').pop().trim() : info.title;
      card.querySelector('.stt-body').innerHTML = info.body;
      paintMore(card);
      var chEl = card.querySelector('.stt-chips');
      chEl.innerHTML = info.chips || '';
      chEl.hidden = !info.chips;
      var noteEl = card.querySelector('.stt-note');
      noteEl.innerHTML = info.note || '';
      noteEl.hidden = !info.note;
      var mstEl = card.querySelector('.stt-mstat');
      if (mstEl) mstEl.innerHTML = miniStat(stepIdx, st, done);
      var hintEl = card.querySelector('.stt-hint');
      var hint = '';
      if (done) hint = '';
      else if (!rect) hint = inCity ? '명령줄이 보이지 않아요 — 열린 창을 닫고 명령 버튼을 보세요.' : (STEPS[stepIdx].mapHint || '지도에서 내 성을 눌러 들어가세요.');
      hintEl.innerHTML = hint;
      hintEl.hidden = !hint;
      var dots = card.querySelectorAll('.stt-dots i');
      Array.prototype.forEach.call(dots, function (d, i) {
        d.className = (i === stepIdx && !done) ? 'on' : ((i < stepIdx || (i === stepIdx && done)) ? 'done' : '');
      });
      card.querySelector('.stt-prev').disabled = stepIdx === 0;
      card.querySelector('.stt-skip').hidden = false;
      card.querySelector('.stt-next').textContent = done
        ? (stepIdx >= STEPS.length - 1 ? '마무리 ▶' : '다음 단계 ▶')
        : (stepIdx >= STEPS.length - 1 ? '다음 달 안내' : '다음');
      card.querySelector('.stt-skip').textContent = stepIdx >= STEPS.length - 1 ? '닫기' : '건너뛰기';
      lastSig = sig;
    }
    placeDim(rect);
    placeRing(rect);
    placeCard(rect);
    placeLine(rect);
    /* 이룬 단계는 '✓ 완료'를 잠깐 보여 주고 스스로 다음으로 넘어간다 (5단계는 결과를 읽도록 조금 더) */
    if (done) {
      if (doneIdx !== stepIdx) { doneIdx = stepIdx; doneAt = Date.now(); }
      else if (Date.now() - doneAt > (stepIdx === STEPS.length - 1 ? 5200 : 1600)) { advance(); }
    } else {
      doneIdx = -1; doneAt = 0;
    }
  }

  function advance() {
    doneIdx = -1; doneAt = 0;
    if (stepIdx >= STEPS.length - 1) { toFinal(); return; }
    go(stepIdx + 1);
  }
  function toFinal() {
    phase = 'final';
    lastSig = '';
    doneIdx = -1; doneAt = 0;
    if (SK.toast) SK.toast('🌸 여군사 안내 — 내정의 한 바퀴를 다 돌았습니다');
    paint();
  }

  /* ───────────── 열기 / 닫기 ───────────── */
  function go(i) {
    if (i < 0) i = 0;
    if (i > STEPS.length - 1) i = STEPS.length - 1;
    stepIdx = i;
    phase = 'step';
    lastSig = '';
    doneIdx = -1; doneAt = 0;
    paint();
  }
  function markDone() {
    var s = SK.state;
    if (!s || !SK.stratEnsure) return;
    var o = SK.stratEnsure(s);
    if (!o) return;
    if (o.tour !== 1) {
      o.tour = 1;
      if (SK.save) { try { SK.save(); } catch (e) { /* ignore */ } }
    }
  }
  function finishFlow(byUser) {
    var s = SK.state;
    if (s) {
      var o = flow(s);
      if (o) {
        o.tour = 1;
        o.fin = Number(s.turn) || 1;
        if (byUser) o.skip = 1;
      }
      if (SK.save) { try { SK.save(); } catch (e) { /* ignore */ } }
    }
    close();
    if (SK.noviceQuestDone) { try { SK.noviceQuestDone(); } catch (e) { /* ignore */ } }
    if (SK.toast) SK.toast('🌸 여군사 안내를 마쳤습니다 — 이제 마음껏 내정을 다스리세요!');
  }
  function open(force) {
    build();
    var s = SK.state;
    if (inBattle()) return false;
    if (blockedMode(s)) return false;
    var st = status(s);
    if (!st) return false;
    if (!force && (st.finished || allDone(s))) { markDone(); return false; }
    if (force && allDone(s)) {
      if (SK.toast) SK.toast('🌸 이미 내정의 한 바퀴를 다 돌았습니다 — [다음 달]로 영지를 넓혀 보세요!');
      return false;
    }
    var first = firstTodo(s);
    stepIdx = first < 0 ? STEPS.length - 1 : first;
    phase = 'step';
    lastSig = '';
    doneIdx = -1; doneAt = 0;
    autoDone = true;
    active = true;
    root.classList.add('on');
    /* v7.40 — P1-5: 🚀 첫 5분 가이드가 도는 동안 [📖 입문]으로 열면 한 줄 띠로만 접어 둔다 */
    if (SK.onb && SK.onb.isActive && SK.onb.isActive()) {
      root.classList.add('mini');
      root.dataset.miniAuto = '1';
    }
    root.classList.remove('final');
    root.querySelector('.stt-card').classList.remove('final');
    /* 열려 있던 게임 창을 닫고 깨끗한 화면에서 시작 (겹침 0) */
    var hadWin = windowOpen();
    if (hadWin) closeWindows();
    paint();
    if (SK.noviceQuestPaint) { try { SK.noviceQuestPaint(); } catch (e) { /* ignore */ } }
    if (hadWin) setTimeout(function () { if (active) paint(); }, 340);
    if (timer) clearInterval(timer);
    timer = setInterval(function () {
      if (!active) return;
      /* 전장에 들어가면 안내는 접는다 — 전투 화면 위에 떠 있으면 안 된다 */
      if (inBattle()) { finishFlow(false); return; }
      try { paint(); } catch (e) { /* ignore */ }
    }, 400);
    return true;
  }
  function close() {
    active = false;
    phase = 'step';
    if (!root) return;
    root.hidden = true;
    root.classList.remove('on', 'done', 'noveil', 'final');
    root.querySelector('.stt-card').classList.remove('done', 'final');
    if (timer) { clearInterval(timer); timer = null; }
    if (SK.noviceQuestPaint) { try { SK.noviceQuestPaint(); } catch (e) { /* ignore */ } }
  }
  SK.stratTour = {
    open: open,
    close: close,
    isOpen: isOpen,
    step: function () { return stepIdx + 1; },
    steps: STEPS.length,
    status: status,
    stepsData: SK.stratTourSteps,
    finish: finishFlow,
    _paint: paint,
    /* 검수용 — 지금 단계·판정 근거 */
    _state: function () {
      var s = SK.state;
      var st = s ? status(s) : null;
      return {
        active: active, hidden: !!(root && root.hidden), phase: phase, step: stepIdx + 1,
        done: st ? st.done : null, built: st ? st.built : null, free: st ? st.freeSlots : null,
        dutyEmpty: st ? st.dutyEmpty : null, idle: st ? st.idle : null, marks: st ? st.marks : null,
        turn: st ? st.turn : null, t0: st ? st.t0 : null, tlog: st ? st.tlog : null,
        windowOpen: windowOpen(), inBattle: inBattle(),
      };
    },
  };

  /* ───────────── app.js 훅 수신 ───────────── */
  function noteAction(key, cityId) {
    var s = SK.state;
    if (!s) return;
    if (blockedMode(s)) return;
    var o = flow(s);
    if (!o || o.tour === 1) return;
    if (key === 'comfort' || key === 'recruit' || key === 'train' || key === 'explore') {
      var tk = Number(s.turn) || 1;
      /* v6.71 — 자동 내정·위임처럼 같은 달에 여러 번 불러도 저장·다시그리기는 한 번만 */
      if (o.marks[key] === tk) return;
      o.marks[key] = tk;
      justActed = Date.now();
      o.marksAt = o.marksAt || {};
      o.marksAt[key] = { turn: Number(s.turn) || 1, city: cityId || '' };
      try { if (SK.save) SK.save(); } catch (e) { /* ignore */ }
      if (active) { lastSig = ''; paint(); }
    }
  }
  function noteTavern(log) {
    var s = SK.state;
    if (!s) return;
    if (blockedMode(s)) return;
    var o = flow(s);
    if (!o || o.tour === 1) return;
    if (!Array.isArray(log)) return;
    o.tlog = log.slice(0, 12);
    o.tlogTurn = Number(s.turn) || 1;
    try { if (SK.save) SK.save(); } catch (e) { /* ignore */ }
    if (active) { lastSig = ''; paint(); }
  }
  SK.stratTour.noteAction = noteAction;
  SK.stratTour.noteTavern = noteTavern;

  /* v6.91 — 명령 결과창이 떠 있는 동안 안내 카드는 숨고(창 위에 겹치지 않게) 하단 명령줄은 창이 막는다.
     화면이 멈춘 것처럼 보이지 않도록, 안내가 도는 중에 뜨는 창에는
     '결과를 확인하고 창을 닫으면 이어집니다' 한 줄을 창 안에 붙인다. */
  var modalHooked = false;
  function hookModal() {
    if (modalHooked || typeof SK.modal !== 'function') return;
    modalHooked = true;
    var orig = SK.modal;
    SK.modal = function (opts) {
      var m = orig.apply(SK, arguments);
      try {
        if (active && m && m.el && m.el.querySelector && !(opts && opts.sttOwn) && (Date.now() - justActed < 5000)) {
          var body = m.el.querySelector('.modal-body');
          if (body && !body.querySelector('.stt-inwin')) {
            var p = document.createElement('p');
            p.className = 'stt-inwin';
            p.innerHTML = '🌸 <b>여군사 안내</b> — 결과를 확인하고 창을 닫으면 안내가 이어집니다';
            body.insertBefore(p, body.firstChild);
          }
        }
      } catch (e) { /* 창을 막지 않는다 */ }
      return m;
    };
  }
  hookModal();

  /* ───────────── 새 판에서 한 번 자동으로 ───────────── */
  function maybeAuto() {
    if (autoDone || active) return;
    /* v7.22 — 🚀 첫 5분 1분 가이드(js/onboard_v722.js)가 도는 동안에는 전신 카드를 저절로 열지 않는다.
       [📖 입문]·[📖 여군사]로 언제든 열 수 있고, 가이드가 끝나면 다시 이 흐름을 탄다. */
    if (SK.onb && SK.onb.isActive && SK.onb.isActive()) return;
    /* 게임이 먼저 띄운 창(세계관 안내·월정산·사건)이 떠 있으면 그 창을 닫은 뒤에 연다 */
    if (windowOpen()) return;
    var s = SK.state;
    if (!s || !s.cities) return;
    if (blockedMode(s)) return;
    if (inBattle()) return;
    /* 지도(내 성 누르기)와 성 화면(첫 명령) 어디서든 연다 — 1단계는 성 안에서 하는 일이다 */
    if (!screenActive('screen-map') && !screenActive('screen-city')) return;
    var o = flow(s);
    if (!o || o.tour === 1) return;
    /* 새로 시작한 판의 안내만 — 흐름이 시작된 달에서 5개월이 지나면 조용히 접는다
       (옛 세이브는 flow() 가 아예 만들지 않으므로 여기 오지 않는다) */
    if ((Number(s.turn) || 1) > (Number(o.t0) || 1) + 5) return;
    if (allDone(s)) {
      if (!o.rw || !o.rw[1] || !o.rw[3] || !o.rw[5]) grantRewards();
      markDone();
      if (SK.noviceQuestDone) { try { SK.noviceQuestDone(); } catch (e) { /* ignore */ } }
      return;
    }
    /* 지도가 그려질 시간을 조금 준다 */
    setTimeout(function () {
      if (active || autoDone) return;
      if (!screenActive('screen-map') && !screenActive('screen-city')) return;
      if (screenActive('screen-map') && !document.querySelector('#city-markers .marker')) return;
      if (windowOpen()) return;
      open(false);
    }, 1400);
  }
  setInterval(function () {
    try {
      if (active && inBattle()) { finishFlow(false); return; }
      if (active && blockedMode(SK.state)) { close(); return; }
      grantRewards();
      maybeAuto();
    } catch (e) { /* ignore */ }
  }, 1500);

  /* 초보 배너 옆 [다시 보기] — 배너 HTML 은 index.html, 버튼은 여기서 한 번 끼운다 */
  function bindReplay() {
    var banner = document.getElementById('novice-quest-banner');
    if (!banner) return;
    if (banner.querySelector('.nq-tour')) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'nq-tour';
    b.textContent = '📖 여군사';
    b.setAttribute('aria-label', '참모 ' + heroName() + '의 초보 안내 다시 보기');
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); open(true); });
    banner.insertBefore(b, banner.querySelector('.nq-fold'));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(bindReplay, 120); });
  else setTimeout(bindReplay, 120);

  window.addEventListener('resize', function () { if (active) paint(); });
})(typeof window !== 'undefined' ? window : this);
