/* =====================================================================
 * 《삼국지-꼬마영웅 난타전》 v6.55 — 🏆 3단계: 초반 3막 캠페인 · 수집 도감 & 업적
 *                                                        (js/campaign_v655.js)
 *
 *  ■ ⚔️ 명장 3막 캠페인 — 5분 컷 단편 시나리오 3편
 *     제1막 · 황건적 토벌(영천전) : 유비·관우·장비 vs 장각 — 6턴 안에 격파
 *     제2막 · 호로관 여포        : 여포의 돌진을 세 형제가 막아선다 — 8턴
 *     제3막 · 적벽의 화공        : 주유·황개·감녕이 화계로 조조 대군을 뚫는다 — 14턴
 *    · 전투는 본편과 같은 18~24칸 격자 엔진(SK.startBattle · type 'story')을 그대로 쓴다.
 *      이야기 전장이라 **세이브의 성·병력·금·전적에 아무것도 남기지 않는다**(열전과 같은 규칙).
 *    · ★★★ 평가: 승리 1★ · 제한 턴의 2/3 이내 승리 2★ · 거기에 아군 전원 생존 3★
 *    · 첫 클리어 보상(금·군량·보물)은 **막마다 한 번**. 세이브가 없으면 보관해 두었다가
 *      세이브를 연 뒤 도감·업적 창을 열 때 지급한다(store.pending).
 *    · 진행(★·최고 기록·첫 클리어)은 localStorage 'samgukji-jojo-campaign-v1'.
 *
 *  ■ 📖 도감 · 업적 — 표지 [도감] · 지도 [도감] · 메뉴 [도감] 이 모두 이 창을 연다
 *    · 수집률 바 3줄: 인물 903 · 보물 350 · 여군사 12
 *    · 탭: 인물(등급·세력 필터 + 이름 검색) / 보물(등급·종류 + 검색) / 여군사(해금·임명) / 업적(12)
 *    · 업적 12개: 첫 출진 · 첫 성 함락 · 백전노장 · S급 등용 · 열 개의 깃발 · 인물 100 ·
 *      보물 30 · 여군사 임명 · 3막 개막 · 3막 올스타 · 중원 통일 · 한국 보스 격파
 *    · 보상 수령 연출은 SK.sfx 'statUp'(금)·'buildDone'(보물) + 금빛 팝(p3-gain).
 *    · 인물·보물 상세는 기존 도감 상세(SK.openCodexGen · SK.openCodexTre)를 그대로 연다.
 *
 *  ■ 건드리지 않는 것
 *    · js/battle.js — 손대지 않는다(같은 시기 다른 작업이 이 파일을 고친다). 전투 훅은
 *      SK.startBattle 호출과 SK.StoryYan.battleEnd 감싸기만 쓴다(내 무대 id 만 받아 처리).
 *    · 본편 87거점 샌드박스·여군사 초보 안내(js/strat_tour_v653.js)·오프닝(js/opening_v654.js)
 *      흐름은 그대로 — 이 창들은 모달이라 뒤 화면을 막지 않는다.
 *
 *  모양·색은 css/game.css 끝의 v6.55 블록(.p3c- · .p3h- · .p3t- · .p3a- · .p3s-).
 * ===================================================================== */
'use strict';
(function (g) {
  var SK = g.SK || (g.SK = {});
  var KEY = 'samgukji-jojo-campaign-v1';
  var STORY_ID = 'campaign_v655';

  /* ═══════════════ 작은 도구 ═══════════════ */
  function fmt(n) { return Math.round(Number(n) || 0).toLocaleString('ko-KR'); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function toast(msg) { if (SK.toast) { try { SK.toast(msg); } catch (e) { /* ignore */ } } }
  function sfx(name) { if (SK.sfx && SK.sfx.play) { try { SK.sfx.play(name); } catch (e) { /* ignore */ } } }
  function track(ev, o) { try { if (typeof g.skTrack === 'function') g.skTrack(ev, o || {}); } catch (e) { /* ignore */ } }
  function query(sel, el) { return (el || document).querySelector(sel); }

  /* ═══════════════ 저장 ═══════════════
     { v:1, acts:{ a1:{stars,bestTurns,clears,first} }, ach:{ id:시각 }, strat:{ id:1 }, pending:[{gold,food,treasure,label}] } */
  var S = null;
  function blank() { return { v: 1, acts: {}, ach: {}, strat: {}, pending: [] }; }
  function store() {
    if (S) return S;
    try {
      var raw = localStorage.getItem(KEY);
      var o = raw ? JSON.parse(raw) : null;
      if (!o || typeof o !== 'object') o = blank();
      o.acts = (o.acts && typeof o.acts === 'object') ? o.acts : {};
      o.ach = (o.ach && typeof o.ach === 'object') ? o.ach : {};
      o.strat = (o.strat && typeof o.strat === 'object') ? o.strat : {};
      o.pending = Array.isArray(o.pending) ? o.pending : [];
      S = o;
    } catch (e) { S = blank(); }
    return S;
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(store())); } catch (e) { /* 저장이 막혀도 이번 판은 그대로 */ }
  }
  function actRec(id) {
    var o = store().acts;
    if (!o[id] || typeof o[id] !== 'object') o[id] = { stars: 0, bestTurns: 0, clears: 0, first: false };
    var r = o[id];
    r.stars = Math.max(0, Math.min(3, Number(r.stars) || 0));
    r.clears = Math.max(0, Number(r.clears) || 0);
    r.bestTurns = Math.max(0, Number(r.bestTurns) || 0);
    r.first = !!r.first;
    return r;
  }
  function totalStars() {
    var n = 0;
    ACTS.forEach(function (a) { n += actRec(a.id).stars; });
    return n;
  }

  /* ═══════════════ 3막 정의 ═══════════════ */
  var ACTS = [
    {
      id: 'a1', no: '제1막', title: '황건적 토벌', sub: '영천전 · 첫 출진',
      kick: '“창천이 죽고, 황건이 일어난다!”',
      desc: '장각의 황건 무리가 영천 들판을 삼켰다. 유비·관우·장비 세 형제가 처음으로 나란히 창을 든다.',
      objective: '장각을 6턴 안에 격파하라',
      turns: 6, map: '__yan12', base: [8, 10], trapsOff: true,
      allies: [
        { name: '유비', lv: 6, troops: 520 },
        { name: '관우', lv: 7, troops: 600 },
        { name: '장비', lv: 7, troops: 590 }
      ],
      enemies: [
        { name: '장각', cls: 'dosa', lv: 5, troops: 240, boss: true, holdRange: 6 },
        { name: '장량', cls: 'dosa', lv: 4, troops: 140 },
        { name: '장보', cls: 'dosa', lv: 4, troops: 150 }
      ],
      intro: [
        { name: '장각', from: 'enemy', text: '창천이 죽고, 황건이 일어난다! 이 들판은 오늘부터 우리 땅이다!' },
        { name: '유비', text: '백성의 곡식을 밟는 자를 그냥 두지 않겠다. 관우, 장비 — 간다!' },
        { name: '장비', text: '형님, 저 도사 녀석 머리통부터 쳐야겠는데요?!' },
        { name: '관우', text: '먼저 왼쪽 무리를 흩어라. 두목은 내가 직접 받겠다.' }
      ],
      tips: ['장각은 4칸 안에 들어오기 전까지 진지를 지킨다 — 관우(기병)로 곧장 파고들어라.',
        '도사는 사거리 3의 책략을 쓴다. 한 칸에 뭉치면 화계에 통째로 탄다.'],
      reward: { gold: 700, food: 500 }
    },
    {
      id: 'a2', no: '제2막', title: '호로관 여포', sub: '반동탁 연합 · 돌진 저지',
      kick: '“여포가 온다 — 관문이 뚫린다!”',
      desc: '호로관 앞, 연합군이 여포 한 명에게 무너지고 있다. 세 형제가 관문 길목에 나란히 선다.',
      objective: '여포를 8턴 안에 격파하라',
      turns: 8, map: '__yan07', base: null,
      allies: [
        { name: '유비', lv: 9, troops: 600 },
        { name: '관우', lv: 10, troops: 680 },
        { name: '장비', lv: 10, troops: 670 }
      ],
      enemies: [
        { name: '여포', cls: 'gibi', lv: 10, troops: 620, boss: true, holdRange: 40 },
        { name: '화웅', cls: 'gibi', lv: 7, troops: 240 },
        { name: '동탁군', cls: 'changbyung', lv: 5, troops: 190 },
        { name: '동탁군', cls: 'gungsu', lv: 5, troops: 170 }
      ],
      intro: [
        { name: '여포', from: 'enemy', text: '나를 아는 놈은 비켜라. 오늘 관문 앞에 설 놈은 나 하나뿐이다!' },
        { name: '장비', text: '삼성가 노릇 하는 놈이 어디서! 나 장비가 상대다!' },
        { name: '관우', text: '장비, 혼자 나서지 마라. 셋이 함께 받는다.' },
        { name: '유비', text: '관문 길은 좁다 — 창을 앞세우고 활은 뒤에서 받쳐라.' }
      ],
      tips: ['여포는 진지를 지키지 않고 곧장 돌진한다(기병 이동 6). 좁은 길목에서 맞아라.',
        '창병·검병은 기병에게 강하다. 장비(창병)를 여포 앞에 세워라.'],
      reward: { gold: 1200, food: 300, treasure: 15, treasureName: '방천화극' }
    },
    {
      id: 'a3', no: '제3막', title: '적벽의 화공', sub: '적벽대전 · 화계 돌파',
      kick: '“북서풍이 분다 — 오늘 밤, 강이 탄다.”',
      desc: '조조의 대군이 강을 메웠다. 주유의 화계가 갈대밭에 불을 옮기고, 황개와 감녕이 배를 몰아 뚫는다.',
      objective: '조조를 14턴 안에 격파하라',
      turns: 14, map: '__yan08', base: [8, 13], enemyBase: [14, 3],
      allies: [
        { name: '주유', lv: 11, troops: 620 },
        { name: '황개', lv: 10, troops: 670 },
        { name: '감녕', lv: 10, troops: 660 }
      ],
      enemies: [
        { name: '조조', cls: 'gunwoong', lv: 10, troops: 760, boss: true, holdRange: 1 },
        { name: '조조 대군', cls: 'geombyung', lv: 6, troops: 380, holdRange: 40 },
        { name: '조조 대군', cls: 'gungsu', lv: 6, troops: 330, holdRange: 40 }
      ],
      intro: [
        { name: '조조', from: 'enemy', text: '강을 배로 메웠다. 오늘 이 물길이 천하의 끝이다.' },
        { name: '주유', text: '북서풍이 분다. 갈대밭에 불을 놓아라 — 길이 타면 배가 못 온다.' },
        { name: '황개', text: '불길은 제가 엽니다. 감녕, 뒤를 받쳐 주시오!' },
        { name: '감녕', text: '물 위는 내 집이다. 따라와라!' }
      ],
      tips: ['조조는 진지에서 나오지 않는다 — 갈대밭 안으로 들어가 진영째 태워야 한다(연소한 칸은 매 턴 피해).',
        '진영 옆 기름통을 화공·포격으로 터뜨리면 주변 2칸이 통째로 휩쓸린다.',
        '수적(황개·감녕)은 물 위를 걸어 다닌다. 다리를 두고 강을 곧장 건너라.'],
      reward: { gold: 1500, food: 800, treasure: 104, treasureName: '화공방화포' }
    }
  ];
  /* v6.84 — 3막 올스타 보상은 두 갈래로 나눠 준다 (사용자 제보 #13520: 캠페인 올스타 2,000 과
     업적 '3막 올스타' 2,000 이 같은 순간에 두 번 들어와 중복처럼 보였고 보물만 한 번 들어왔다).
     · 캠페인 전막 완성 보너스 = 이 상수(금 1,000 · 군량 1,500 · 태평요술서) — 9★ 를 채운 순간 자동
     · 업적 '3막 올스타' = 금 1,000 (ACH list) — 업적 창에서 [받기]
     합치면 예전과 같은 금 2,000 · 군량 1,500 · 보물 1 이고, 화면마다 다른 보상으로 읽힌다. */
  var ALLSTAR = { gold: 1000, food: 1500, treasure: 62, treasureName: '태평요술서' };

  function actById(id) {
    for (var i = 0; i < ACTS.length; i++) if (ACTS[i].id === id) return ACTS[i];
    return null;
  }
  function actNo(id) {
    for (var i = 0; i < ACTS.length; i++) if (ACTS[i].id === id) return i;
    return -1;
  }

  /* ═══════════════ 장수·적 만들기 ═══════════════ */
  function genOf(name) {
    if (!name || !SK.GEN_BY_NAME) return null;
    return SK.GEN_BY_NAME[name] || null;
  }
  function heroObj(spec) {
    var g = genOf(spec.name);
    if (!g || !SK.makeHero) return null;
    var h = null;
    try { h = SK.makeHero(g.name, null, spec.lv || 1); } catch (e) { h = null; }
    return h;
  }
  function portraitOf(name, cls) {
    var g = genOf(name);
    if (g && SK.genPortrait) { try { return SK.genPortrait(g); } catch (e) { /* ignore */ } }
    return (SK.CLASS_PORTRAIT && SK.CLASS_PORTRAIT[cls || 'geombyung']) || 'gen_geombyung';
  }

  /* ═══════════════ 전투 열기 ═══════════════ */
  function launch(id) {
    var act = actById(id);
    if (!act) return false;
    if (typeof SK.startBattle !== 'function') { toast('전장 엔진을 아직 불러오지 못했습니다.'); return false; }
    if (SK.battleLive && SK.battleLive()) { toast('전장이 아직 열려 있습니다 — 한 판을 마치고 다시 시도해 주세요.'); return false; }
    var heroes = [], byName = {}, units = [];
    act.allies.forEach(function (a) {
      var h = heroObj(a);
      if (!h) return;
      heroes.push(h);
      byName[h.name] = h;
      units.push({ kind: 'hero', uid: h.uid, troops: a.troops, moraleBonus: 4 });
    });
    if (!units.length) { toast('출진할 장수를 세우지 못했습니다.'); return false; }
    var intro = (act.intro || []).map(function (L) {
      var mine = byName[L.name];
      return {
        who: L.name, hanja: '', side: L.from === 'enemy' ? 'enemy' : 'ally',
        pt: (mine && mine.portrait) || portraitOf(L.name, L.from === 'enemy' ? null : 'geombyung'),
        text: L.text
      };
    });
    var story = {
      id: STORY_ID, actId: act.id,
      name: act.no + ' · ' + act.title,
      objective: act.objective,
      turns: act.turns,
      bossWin: true,
      map: act.map,
      heroes: heroes,
      enemies: act.enemies,
      intro: intro,
      plan: {
        id: 'campaign', name: act.title, traps: act.trapsOff ? 'off' : null,
        base: Array.isArray(act.base) ? act.base : null,
        /* v6.84 — 적 진영 자리도 막이 정할 수 있다 (3막: 조조 진영을 북안 갈대밭 안으로) */
        enemyBase: Array.isArray(act.enemyBase) ? act.enemyBase : null
      }
    };
    /* 결과 창이 뜨는 동안 어떤 막이었는지 기억한다 (battleEnd 는 story 만 넘어온다) */
    pendingAct = act.id;
    prevScreen = (function () {
      var ids = ['screen-title', 'screen-scenario', 'screen-faction', 'screen-expedition', 'screen-story', 'screen-map', 'screen-city'];
      for (var i = 0; i < ids.length; i++) {
        var el = document.getElementById(ids[i]);
        if (el && el.classList.contains('active')) return ids[i];
      }
      return null;
    })();
    try {
      SK.startBattle({ type: 'story', story: story, units: units });
    } catch (e) {
      pendingAct = null;
      if (g.console) console.warn('[p3] campaign battle error', e);
      toast('전장을 열지 못했습니다 — 다시 시도해 주세요.');
      return false;
    }
    track('campaign_start', { act: act.id });
    /* v6.55 — 이제 전장 목표 칩(#battle-objective)이 이 막의 실제 목표를 그대로 보여 준다
       (battle.js 가 story 전장의 목표를 '적 전멸'로 덮지 않는다). 입장 직후 중앙 배너로 막 이름·목표만 한 번 각인. */
    setTimeout(function () {
      if (SK.battleLive && SK.battleLive() && SK.eventBanner) SK.eventBanner(act.no + ' · ' + act.title, '🎯 ' + act.objective);
    }, 1200);
    return true;
  }
  var pendingAct = null;
  var prevScreen = null;

  /* ★ 판정 — 승리 1★ · 제한 턴의 2/3 이내 2★ · +아군 전원 생존 3★ */
  function evalStars(act, report) {
    if (!report || !report.win) return 0;
    var s = 1;
    var fastTurn = Math.max(1, Math.ceil((Number(act.turns) || 6) * 2 / 3));
    if ((Number(report.turns) || 99) <= fastTurn) s = 2;
    if (s === 2 && (Number(report.allyAlive) || 0) >= (Number(report.allyTotal) || 1)) s = 3;
    return s;
  }
  function fastTurnOf(act) { return Math.max(1, Math.ceil((Number(act.turns) || 6) * 2 / 3)); }
  function starsHtml(n, cls) {
    var out = '';
    for (var i = 0; i < 3; i++) out += '<i class="' + (i < n ? 'on' : '') + '">★</i>';
    return '<span class="p3c-stars ' + (cls || '') + '">' + out + '</span>';
  }

  /* ═══════════════ 보상 지급 ═══════════════ */
  function purseOf(s) { return (SK.purseCs && s) ? SK.purseCs(s) : null; }
  function grantNow(rw) {
    var s = SK.state;
    if (!s) return [];
    var got = [];
    var purse = purseOf(s);
    if (rw.gold && purse) { purse.gold = Math.max(0, Math.round(Number(purse.gold) || 0)) + Math.round(rw.gold); got.push('금 +' + fmt(rw.gold)); }
    if (rw.food && purse) { purse.food = Math.max(0, Math.round(Number(purse.food) || 0)) + Math.round(rw.food); got.push('군량 +' + fmt(rw.food)); }
    if (rw.treasure != null) {
      var t = (SK.TREASURE_BY_ID && SK.TREASURE_BY_ID[rw.treasure]) || null;
      s.treasures = Array.isArray(s.treasures) ? s.treasures : [];
      if (s.treasures.indexOf(rw.treasure) < 0) s.treasures.push(rw.treasure);
      if (SK.codexTreasure) { try { SK.codexTreasure(rw.treasure); } catch (e) { /* ignore */ } }
      got.push('🎁 ' + ((t && t.name) || rw.treasureName || '보물'));
    }
    if ((rw.gold || rw.food) && SK.purseHudPoke) { try { SK.purseHudPoke(); } catch (e) { /* ignore */ } }
    if (SK.save) { try { SK.save(); } catch (e) { /* ignore */ } }
    return got;
  }
  function rewardText(rw) {
    var out = [];
    if (rw.gold) out.push('금 ' + fmt(rw.gold));
    if (rw.food) out.push('군량 ' + fmt(rw.food));
    if (rw.treasure != null) out.push('🎁 ' + (rw.treasureName || '보물'));
    return out.join(' · ');
  }
  /* 세이브가 없을 때 받아 둔 보상 — 세이브가 생기면 도감·업적 창을 열 때 지급 */
  function queuePending(rw, label) {
    if (!rw) return;
    store().pending.push({ gold: rw.gold || 0, food: rw.food || 0, treasure: (rw.treasure == null ? null : rw.treasure), treasureName: rw.treasureName || '', label: label || '' });
    save();
  }
  function flushPending(silent) {
    var p = store().pending;
    if (!p.length || !SK.state) return 0;
    var n = 0, names = [];
    p.slice().forEach(function (rw) {
      var got = grantNow(rw);
      if (got.length) { n += 1; names.push(got.join(' · ') + (rw.label ? ' (' + rw.label + ')' : '')); }
    });
    store().pending = [];
    save();
    if (n && !silent) {
      sfx('statUp');
      toast('📦 보관해 둔 보상 ' + n + '건을 받았습니다 — ' + names.join(' / '));
    }
    return n;
  }

  /* ═══════════════ 전투 결산 훅 ═══════════════
     battle.js 는 story 결산을 SK.StoryYan.battleEnd 로 넘긴다. 열전 모듈은 그대로 두고,
     내 무대(id === STORY_ID)일 때만 가로챈다. js/battle.js 는 건드리지 않는다. */
  function hookBattleEnd() {
    var SY = SK.StoryYan;
    if (!SY || typeof SY.battleEnd !== 'function' || SY.__p3wrapped) return !!SY;
    var prev = SY.battleEnd;
    SY.battleEnd = function (report, info) {
      if (report && info && info.id === STORY_ID) { campaignEnd(report, info); return; }
      return prev.apply(this, arguments);
    };
    SY.__p3wrapped = true;
    return true;
  }

  function campaignEnd(report, info) {
    var id = (info && info.actId) || pendingAct;
    pendingAct = null;
    var act = actById(id);
    if (!act) return;
    var rec = actRec(id);
    var stars = evalStars(act, report);
    var before = rec.stars;
    var isFirstWin = !!(report.win && !rec.first);
    if (report.win) {
      rec.clears += 1;
      if (!rec.bestTurns || (Number(report.turns) || 0) < rec.bestTurns) rec.bestTurns = Math.max(1, Number(report.turns) || 1);
      if (stars > rec.stars) rec.stars = stars;
      if (isFirstWin) rec.first = true;
    }
    /* 이 전장에서 만난 이름들은 인물 도감에 조우로 남긴다 */
    if (SK.codexMeet) {
      var ids = [];
      act.allies.concat(act.enemies).forEach(function (x) {
        var gg = genOf(x.name);
        if (gg) ids.push(gg.id);
      });
      try { SK.codexMeet(ids); } catch (e) { /* ignore */ }
    }
    /* 첫 클리어 보상 */
    var gain = [];
    var queued = false;
    if (isFirstWin && act.reward) {
      if (SK.state) gain = grantNow(act.reward);
      else { queuePending(act.reward, act.no + ' 첫 클리어'); queued = true; rec.first = true; }
    }
    /* 3막 올스타 — 9★ 를 처음 채운 순간 한 번 */
    var allBonus = [], allQueued = false;
    if (!store().allstar && totalStars() >= 9) {
      store().allstar = Date.now();
      if (SK.state) allBonus = grantNow(ALLSTAR);
      else { queuePending(ALLSTAR, '3막 올스타 완성 보너스'); allQueued = true; }
    }
    save();
    track('campaign_end', { act: id, win: !!report.win, stars: stars, turns: report.turns });

    /* 전장 화면에서 나와 결과 창을 띄운다 — 전투 전에 보던 화면으로 되돌린다 */
    var back = prevScreen || (SK.state ? 'screen-map' : 'screen-title');
    if (back === 'screen-battle') back = SK.state ? 'screen-map' : 'screen-title';
    try { SK.show(back); } catch (e) { /* ignore */ }
    setTimeout(function () { showResult(act, report, stars, before, gain, queued, allBonus, allQueued); }, 360);
  }

  function showResult(act, report, stars, before, gain, queued, allBonus, queuedAllstar) {
    var rec = actRec(act.id);
    var win = !!report.win;
    var idx = actNo(act.id);
    var next = win && idx >= 0 && idx < ACTS.length - 1 ? ACTS[idx + 1] : null;
    var reason = win ? (report.reason || '적 두목 격파')
      : (report.reason === '턴 제한' ? act.turns + '턴 안에 두목을 잡지 못했습니다'
        : report.reason === '후퇴' ? '아군이 스스로 물러났습니다'
          : '아군이 모두 쓰러졌습니다');
    var up = stars > before;
    var rows = [];
    rows.push('<div class="p3c-rline"><span>' + (Number(report.turns) || 1) + '턴</span><span>격파 ' + (Number(report.kills) || 0) + '부대</span>'
      + '<span>잔존 ' + (Number(report.allyAlive) || 0) + ' / ' + (Number(report.allyTotal) || 0) + '</span></div>');
    if (win) {
      rows.push('<p class="p3c-rgoal">★★★ 조건 — 제한 ' + act.turns + '턴 · 빠른 승리 ' + fastTurnOf(act) + '턴 이내 · 아군 전원 생존</p>');
    } else {
      rows.push('<p class="p3c-rlose">' + esc(reason) + '</p>');
    }
    if (act.tips && act.tips.length && !win) {
      rows.push('<ul class="p3c-rtip">' + act.tips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>');
    }
    var gainHtml = '';
    if (gain && gain.length) gainHtml += '<div class="p3c-gainrow"><b>첫 클리어 보상</b>' + gain.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div>';
    else if (queued) gainHtml += '<div class="p3c-gainrow"><b>첫 클리어 보상</b><span>세이브를 열면 지급됩니다 (보관됨)</span></div>';
    if (allBonus && allBonus.length) gainHtml += '<div class="p3c-gainrow gold"><b>🏆 3막 올스타 완성 보너스</b>' + allBonus.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div>';
    else if (queuedAllstar) gainHtml += '<div class="p3c-gainrow gold"><b>🏆 3막 올스타 완성 보너스</b><span>세이브를 열면 지급됩니다 (보관됨)</span></div>';
    var acts = [];
    if (next) acts.push({ label: next.no + ' 보기 ▶', primary: true, onClick: function () { setTimeout(function () { openCampaign(next.id); }, 160); } });
    acts.push({ label: '🔁 다시 도전', ghost: true, onClick: function () { setTimeout(function () { launch(act.id); }, 160); } });
    acts.push({ label: '⚔️ 캠페인으로', onClick: function () { setTimeout(function () { openCampaign(); }, 160); } });

    sfx(win ? 'victory' : 'defeat');
    holdTour();
    /* v6.55 — 첫 승리·기록 갱신 순간에만 가벼운 리본 파티클 */
    if (win && SK.confetti) SK.confetti(20);
    SK.modal({
      kicker: win ? (act.no + ' · ' + act.title + ' 클리어') : (act.no + ' · 패배'),
      title: win ? (up ? '★ 기록 경신!' : '승리!') : '다시 도전하자',
      wide: true, battleOk: true, cls: 'p3c-modal p3c-result',
      body: '<div class="p3c-res ' + (win ? 'win' : 'lose') + '">'
        + '<div class="p3c-res-top">' + starsHtml(stars) + (up ? '<em class="p3c-new">NEW</em>' : '') + '</div>'
        + '<p class="p3c-res-obj">' + esc(act.objective) + '</p>'
        + rows.join('')
        + gainHtml
        + '</div>',
      actions: acts,
      dismissible: false
    });
  }

  /* ═══════════════ ⚔️ 캠페인 창 ═══════════════ */
  var campModal = null;
  /* 창이 떠 있는 동안 여군사 초보 안내를 잠깐 감춘다(단계는 그대로 — #strat-tour 는 #app 밖 z70 이라 창 위에 겹친다) */
  var p3Sync = null;
  function syncP3Class() {
    var any = null;
    try { any = document.querySelector('#modal-root .p3c-modal, #modal-root .p3h-modal'); } catch (e) { any = null; }
    if (any) { try { document.body.classList.add('p3-on'); } catch (e) { /* ignore */ } return; }
    try { document.body.classList.remove('p3-on'); } catch (e) { /* ignore */ }
    if (p3Sync) { clearInterval(p3Sync); p3Sync = null; }
  }
  function holdTour() {
    try { document.body.classList.add('p3-on'); } catch (e) { /* ignore */ }
    if (!p3Sync) p3Sync = setInterval(syncP3Class, 400);
  }
  function openCampaign(focusId) {
    hookBattleEnd();
    flushPending(false);
    holdTour();
    var m = null;
    var acts = ACTS.map(function (a) {
      var r = actRec(a.id);
      var rw = rewardText(a.reward);
      return '<div class="p3c-act' + (r.stars >= 3 ? ' full' : '') + '" data-act="' + a.id + '">'
        + '<div class="p3c-act-top"><span class="p3c-no">' + esc(a.no) + '</span>'
        + starsHtml(r.stars) + '<em class="p3c-sub">' + esc(a.sub) + '</em></div>'
        + '<b class="p3c-title">' + esc(a.title) + '</b>'
        + '<p class="p3c-kick">' + esc(a.kick) + '</p>'
        + '<p class="p3c-desc">' + esc(a.desc) + '</p>'
        + '<div class="p3c-goal"><span>🎯 ' + esc(a.objective) + '</span></div>'
        + '<div class="p3c-foot">'
        + '<span class="p3c-rw">' + (r.first ? '보상 완료' : '첫 클리어 — ' + esc(rw)) + '</span>'
        + (r.clears ? '<span class="p3c-best">최고 ' + r.bestTurns + '턴 · ' + r.clears + '승</span>' : '')
        + '<button type="button" class="p3c-go" data-go="' + a.id + '">출진 ▶</button>'
        + '</div></div>';
    }).join('');
    var st = totalStars();
    m = SK.modal({
      kicker: '단편 시나리오 · 5분 컷', title: '⚔️ 명장 3막 캠페인', wide: true, cls: 'p3c-modal',
      body: '<div class="p3c">'
        + '<div class="p3c-head"><b>총 ' + st + ' / 9 ★</b><span>본편 87성 지도와 상관없이 언제든 — 세이브에는 아무것도 남지 않습니다</span></div>'
        + '<div class="p3c-list">' + acts + '</div>'
        + '<p class="p3c-note">★ 승리 · ★★ 제한 턴의 2/3 이내 · ★★★ 아군 전원 생존. 첫 클리어 보상은 막마다 한 번, 9★ 를 채우면 올스타 보상.</p>'
        + '</div>',
      actions: [
        { label: '📖 도감·업적', onClick: function () { setTimeout(function () { openHub(); }, 160); } },
        { label: '닫기', primary: true }
      ]
    });
    campModal = m;
    m.el.querySelectorAll('[data-go]').forEach(function (b) {
      b.onclick = function () {
        var id = b.dataset.go;
        try { m.close(); } catch (e) { /* ignore */ }
        setTimeout(function () { launch(id); }, 120);
      };
    });
    if (focusId) {
      var t = m.el.querySelector('[data-act="' + focusId + '"]');
      if (t && t.scrollIntoView) { try { t.scrollIntoView({ block: 'nearest' }); } catch (e) { /* ignore */ } }
    }
    track('campaign_open', {});
    return m;
  }

  /* ═══════════════ 📖 도감 · 업적 ═══════════════ */
  var GEN_FACS = ['전체', '위', '촉', '오', '군웅', '한국', '재야'];
  var TIERS = ['전체', 'S', 'A', 'B', 'C'];
  var TRE_GRADES = ['전체', '전설', '영웅', '희귀', '일반'];
  var PAGE = 60;
  var hub = { tab: 'gen', q: '', fac: '전체', tier: '전체', type: '전체', grade: '전체', limit: PAGE, modal: null };

  var _hs = null, _hsAt = 0;
  function invalidateStats() { _hs = null; }
  function hubStats() {
    var now = Date.now();
    if (_hs && (now - _hsAt) < 1200) return _hs;
    var st = (SK.codexStats ? SK.codexStats() : null) || { store: { g: {}, t: {} }, gens: SK.GENERALS || [], tres: SK.TREASURES || [], gHave: 0, tHave: 0 };
    var sList = SK.STRATEGISTS || [];
    var sHave = 0;
    sList.forEach(function (d) {
      var got = (SK.stratUnlocked && SK.stratUnlocked(d.id)) || store().strat[d.id];
      if (got) sHave += 1;
    });
    var gT = st.gens.length || 1, tT = st.tres.length || 1, sT = sList.length || 1;
    _hs = {
      st: st, sList: sList, gHave: st.gHave, gTotal: st.gens.length, tHave: st.tHave, tTotal: st.tres.length,
      sHave: sHave, sTotal: sList.length,
      gPct: st.gHave / gT * 100, tPct: st.tHave / tT * 100, sPct: sHave / sT * 100,
      allPct: (st.gHave / gT + st.tHave / tT + sHave / sT) / 3 * 100
    };
    _hsAt = now;
    return _hs;
  }
  function bar(label, have, total, pct) {
    return '<div class="p3h-bar"><span class="p3h-bl">' + label + '</span>'
      + '<i><s style="width:' + Math.max(1.5, pct).toFixed(1) + '%"></s></i>'
      + '<b>' + fmt(have) + '<em>/' + fmt(total) + '</em></b>'
      + '<strong>' + pct.toFixed(1) + '%</strong></div>';
  }
  function chips(list, cur, kind) {
    return list.map(function (v) {
      return '<button type="button" class="p3h-chip' + (v === cur ? ' on' : '') + '" data-f="' + kind + '" data-v="' + esc(v) + '">' + esc(v) + '</button>';
    }).join('');
  }

  /* 인물 목록 */
  function genCells(H) {
    var st = H.st, q = (hub.q || '').trim().toLowerCase();
    var hit = function (x) {
      return !q || String(x.name).toLowerCase().indexOf(q) >= 0 || String(x.faction || '').toLowerCase().indexOf(q) >= 0;
    };
    var list = (st.gens || []).filter(function (x) {
      if (hub.fac !== '전체') {
        var fac = String(x.faction || '재야');
        var kr = SK.generalGroup ? SK.generalGroup(x) === '한국' : false;
        if (hub.fac === '한국') { if (!kr) return false; }
        else if (hub.fac === '재야') { if (fac !== '재야' || kr) return false; }
        else if (fac !== hub.fac) return false;
      }
      if (hub.tier !== '전체' && String(x.tier) !== hub.tier) return false;
      return hit(x);
    });
    var order = { S: 0, A: 1, B: 2, C: 3 };
    list.sort(function (a, b) {
      var ga = st.store.g[String(a.id)] ? 0 : 1, gb = st.store.g[String(b.id)] ? 0 : 1;
      return (ga - gb) || ((order[a.tier] == null ? 4 : order[a.tier]) - (order[b.tier] == null ? 4 : order[b.tier]))
        || String(a.name).localeCompare(String(b.name));
    });
    hub.lastCount = list.length;
    var shown = list.slice(0, hub.limit);
    var cells = shown.map(function (x) {
      var got = !!st.store.g[String(x.id)];
      var cls = SK.genClass ? SK.genClass(x) : 'geombyung';
      var cname = (SK.CLASSES[cls] && SK.CLASSES[cls].name) || x.job || '';
      return '<button type="button" class="p3h-cell' + (got ? ' got' : '') + ' t' + esc(x.tier || 'C') + '" data-gid="' + x.id + '" aria-label="' + esc(x.name) + ' · ' + esc(cname) + ' · ' + esc(x.faction || '재야') + (got ? ' · 보유' : ' · 미수집') + '">'
        + '<span class="p3h-face"><img class="' + (SK.tcls ? SK.tcls(x) : '') + '" src="' + SK.ptSrc(SK.genPortrait ? SK.genPortrait(x) : x.portrait) + '" alt="" loading="lazy">'
        + '<i class="p3h-tier">' + esc(x.tier || 'C') + '</i>' + (got ? '<i class="p3h-own">✓</i>' : '') + '</span>'
        + '<b>' + esc(x.name) + '</b><small>' + esc(cname) + '</small></button>';
    }).join('');
    var more = list.length > shown.length
      ? '<button type="button" class="p3h-more" data-more="1">' + fmt(list.length - shown.length) + '명 더 보기</button>' : '';
    return '<div class="p3h-grid">' + (cells || '<p class="p3h-empty">조건에 맞는 인물이 없습니다.</p>') + '</div>' + more;
  }

  /* 보물 목록 */
  function treTypes(tres) {
    var seen = [], out = ['전체'];
    (tres || []).forEach(function (t) {
      var k = String(t.type || '기타');
      if (seen.indexOf(k) < 0) { seen.push(k); out.push(k); }
    });
    return out;
  }
  function treRows(H) {
    var st = H.st, q = (hub.q || '').trim().toLowerCase();
    var hit = function (t) {
      return !q || String(t.name).toLowerCase().indexOf(q) >= 0
        || String(t.effect || '').toLowerCase().indexOf(q) >= 0
        || String(t.dropHint || '').toLowerCase().indexOf(q) >= 0;
    };
    var list = (st.tres || []).filter(function (t) {
      if (hub.type !== '전체' && String(t.type) !== hub.type) return false;
      if (hub.grade !== '전체' && String(t.grade) !== hub.grade) return false;
      return hit(t);
    });
    var order = { '전설': 0, '영웅': 1, '희귀': 2, '일반': 3 };
    list.sort(function (a, b) {
      var ga = st.store.t[String(a.id)] ? 0 : 1, gb = st.store.t[String(b.id)] ? 0 : 1;
      return (ga - gb) || ((order[a.grade] == null ? 3 : order[a.grade]) - (order[b.grade] == null ? 3 : order[b.grade]))
        || String(a.name).localeCompare(String(b.name));
    });
    hub.lastCount = list.length;
    var shown = list.slice(0, hub.limit);
    var rows = shown.map(function (t) {
      var got = !!st.store.t[String(t.id)];
      /* v6.98 — 보물 그림 (그림이 없으면 등급 글자 칩으로 돌아간다) */
      var art = SK.treasureImg ? SK.treasureImg(t, 'tr-art-p3h') : '';
      return '<div class="p3h-row' + (got ? ' got' : '') + '" data-tid="' + t.id + '" role="button" tabindex="0" style="--gc:' + (SK.GRADE_COLOR && SK.GRADE_COLOR[t.grade] || '#9a8a66') + '">'
        + (art ? '<span class="p3h-tart">' + art + '<i class="p3h-tg">' + esc(t.grade) + '</i></span>'
                : '<span class="p3h-gd">' + esc(t.grade) + '</span>')
        + '<div><b>' + esc(t.name) + '</b><small>' + esc(t.type || '') + (t.effect ? ' · ' + esc(t.effect) : '') + '</small></div>'
        + '<em class="p3h-check">' + (got ? '✓' : '·') + '</em></div>';
    }).join('');
    var more = list.length > shown.length
      ? '<button type="button" class="p3h-more" data-more="1">' + fmt(list.length - shown.length) + '종 더 보기</button>' : '';
    return '<div class="p3h-rows">' + (rows || '<p class="p3h-empty">조건에 맞는 보물이 없습니다.</p>') + '</div>' + more;
  }

  /* 여군사 목록 */
  function stratCards(H) {
    var active = SK.stratActiveId ? SK.stratActiveId() : null;
    return '<div class="p3s-grid">' + H.sList.map(function (d) {
      var open = SK.stratUnlocked ? SK.stratUnlocked(d.id) : !!d.free;
      var on = active === d.id;
      return '<div class="p3s-card' + (open ? '' : ' locked') + (on ? ' on' : '') + '" data-sid="' + esc(d.id) + '">'
        + '<span class="p3s-face"><img src="' + (SK.stratFaceUrl ? esc(SK.stratFaceUrl(d.id)) : ('assets/strategists/' + esc(d.id) + '.webp')) + '" alt="" loading="lazy">'
        + (on ? '<i class="p3s-on">임명</i>' : '') + (!open ? '<i class="p3s-lock">🔒</i>' : '') + '</span>'
        + '<div class="p3s-main"><b>' + esc(d.name) + '</b><small>' + esc(d.role) + ' · ' + esc(d.tier) + '</small>'
        + '<em>' + esc(d.fx) + '</em></div>'
        + '<button type="button" class="p3s-btn" data-sgo="' + esc(d.id) + '"' + (open ? '' : ' data-locked="1"') + (on ? ' disabled' : '') + '>'
        + (on ? '임명 중' : open ? '임명' : '🔒 패스') + '</button>'
        + '</div>';
    }).join('') + '</div>'
      + '<p class="p3h-note">기본 여군사 2인(하연·서령)은 처음부터 열려 있습니다. 특별 10인은 『여군사 패스』로 열립니다. 임명하면 내정·계략 보너스가 바로 붙습니다.</p>';
  }

  /* 업적 12 */
  function sCityCount() {
    var s = SK.state;
    if (!s || !s.cities || !SK.CITY_LIST) return 0;
    var n = 0;
    SK.CITY_LIST.forEach(function (c) { var cs = s.cities[c.id]; if (cs && cs.owner === s.playerFaction) n += 1; });
    return n;
  }
  function sTierOwned() {
    var s = SK.state;
    if (!s) return 0;
    return (s.heroes || []).filter(function (h) {
      if (!h) return false;
      var t = h.tier;
      if (!t && h.genId != null && SK.GEN_BY_ID && SK.GEN_BY_ID[h.genId]) t = SK.GEN_BY_ID[h.genId].tier;
      return t === 'S';
    }).length;
  }
  function ACHS() {
    var s = SK.state;
    var rec = (s && s.rec) || { battles: 0, wins: 0 };
    var H = null;
    var lazy = function () { if (!H) H = hubStats(); return H; };
    return [
      { id: 'first_sortie', ic: '🚩', t: '첫 출진', d: '본편에서 첫 전투를 치른다', goal: 1, cur: function () { return Math.min(1, Number(rec.battles) || 0); }, rw: { gold: 300 } },
      { id: 'first_city', ic: '🏯', t: '첫 성 함락', d: '성을 하나 차지한다', goal: 1, cur: function () { return Math.min(1, Math.max(Number(rec.wins) || 0, sCityCount() - 1)); }, rw: { gold: 500, food: 300 } },
      { id: 'win10', ic: '⚔️', t: '백전노장', d: '전투에서 10번 이긴다', goal: 10, cur: function () { return Number(rec.wins) || 0; }, rw: { gold: 1000 } },
      { id: 's_gen', ic: '🌟', t: 'S급 등용', d: 'S급 장수를 거느린다', goal: 1, cur: function () { return Math.min(1, sTierOwned()); }, rw: { gold: 800 } },
      { id: 'city10', ic: '🗺️', t: '열 개의 깃발', d: '거점 10곳을 차지한다', goal: 10, cur: sCityCount, rw: { gold: 1200, food: 800 } },
      { id: 'codex100', ic: '📖', t: '인물 100명', d: '인물 도감에 100명을 남긴다', goal: 100, cur: function () { return lazy().gHave; }, rw: { gold: 700 } },
      { id: 'tre30', ic: '🎁', t: '보물 30종', d: '보물 도감에 30종을 남긴다', goal: 30, cur: function () { return lazy().tHave; }, rw: { gold: 700 } },
      { id: 'strat', ic: '🌸', t: '여군사 임명', d: '성에 여군사를 임명한다', goal: 1, cur: function () { return (SK.stratActiveId && SK.stratActiveId()) ? 1 : 0; }, rw: { gold: 300 } },
      { id: 'act1', ic: '🎬', t: '3막 개막', d: '3막 캠페인 한 막을 클리어', goal: 1, cur: function () { return actRec('a1').stars > 0 ? 1 : 0; }, rw: { gold: 400 } },
      { id: 'stars9', ic: '🏆', t: '3막 올스타', d: '3막 캠페인에서 별 9개를 모은다 (전막 완성 보너스는 따로 지급)', goal: 9, cur: totalStars, rw: { gold: 1000 } },
      { id: 'unify', ic: '👑', t: '중원 통일', d: '천하를 모두 내 깃발 아래 둔다', goal: 1, cur: function () { return (s && s.unified) ? 1 : 0; }, rw: { gold: 5000 } },
      { id: 'koreaboss', ic: '🐯', t: '한국 보스 격파', d: '중원 통일 뒤 한국 보스 세력을 꺾는다', goal: 1, cur: function () { return (s && s.unified && s.koreaBoss) ? 1 : 0; }, rw: { gold: 3000, treasure: 63, treasureName: '손자병법' } }
    ];
  }
  function achState() {
    var out = ACHS().map(function (a) {
      var cur = 0;
      try { cur = Math.max(0, Math.min(a.goal, Number(a.cur()) || 0)); } catch (e) { cur = 0; }
      return { a: a, cur: cur, done: cur >= a.goal, claimed: !!store().ach[a.id] };
    });
    return out;
  }
  function achCount() {
    var list = achState();
    return { done: list.filter(function (x) { return x.done; }).length, claimed: list.filter(function (x) { return x.claimed; }).length, total: list.length };
  }
  function achRows() {
    var list = achState();
    var haveState = !!SK.state;
    return '<div class="p3a-list">' + list.map(function (x) {
      var pct = Math.round(x.cur / x.a.goal * 100);
      var btn;
      if (x.claimed) btn = '<button type="button" class="p3a-btn done" disabled>✓ 수령</button>';
      else if (x.done && haveState) btn = '<button type="button" class="p3a-btn" data-ach="' + x.a.id + '">🎁 받기</button>';
      else if (x.done) btn = '<button type="button" class="p3a-btn wait" disabled>세이브 필요</button>';
      else btn = '<span class="p3a-btn gray">진행 중</span>';
      return '<div class="p3a-row' + (x.done ? ' done' : '') + (x.claimed ? ' claimed' : '') + '">'
        + '<span class="p3a-ic">' + x.a.ic + '</span>'
        + '<div class="p3a-main"><b>' + esc(x.a.t) + '</b><small>' + esc(x.a.d) + '</small>'
        + '<i class="p3a-prog"><s style="width:' + pct + '%"></s></i>'
        + '<em class="p3a-num">' + fmt(x.cur) + ' / ' + fmt(x.a.goal) + ' · ' + rewardText(x.a.rw) + '</em></div>'
        + btn + '</div>';
    }).join('') + '</div>';
  }

  /* 창 전체 */
  function hubBody() {
    var H = hubStats();
    var ac = achCount();
    var tabs = [
      { k: 'gen', n: '인물', b: fmt(H.gHave) + '/' + fmt(H.gTotal) },
      { k: 'tre', n: '보물', b: fmt(H.tHave) + '/' + fmt(H.tTotal) },
      { k: 'stg', n: '여군사', b: fmt(H.sHave) + '/' + fmt(H.sTotal) },
      { k: 'ach', n: '업적', b: ac.done + '/' + ac.total }
    ];
    var tabsHtml = tabs.map(function (t) {
      return '<button type="button" class="p3h-tab' + (hub.tab === t.k ? ' on' : '') + '" data-t="' + t.k + '"><span>' + t.n + '</span><b>' + t.b + '</b></button>';
    }).join('');
    var search = '';
    if (hub.tab === 'gen' || hub.tab === 'tre') {
      var ph = hub.tab === 'tre' ? '보물 이름·효과로 찾기 — 예: 청룡언월도, 기절' : '장수 이름·세력으로 찾기 — 예: 관우, 촉';
      search = '<div class="p3h-search"><span aria-hidden="true">🔍</span>'
        + '<input id="p3h-q" type="search" autocomplete="off" enterkeyhint="search" placeholder="' + esc(ph) + '" value="' + esc(hub.q) + '" aria-label="도감 검색">'
        + '<button type="button" id="p3h-qc" aria-label="검색어 지우기"' + (hub.q ? '' : ' hidden') + '>✕</button></div>';
    }
    return '<div class="p3h">'
      + '<div class="p3h-bars">'
      + bar('인물', H.gHave, H.gTotal, H.gPct)
      + bar('보물', H.tHave, H.tTotal, H.tPct)
      + bar('여군사', H.sHave, H.sTotal, H.sPct)
      + '</div>'
      + '<div class="p3h-tabs">' + tabsHtml + '</div>'
      + (SK.state ? '' : '<p class="p3h-note off">본편 세이브를 시작하면 진행도가 쌓이고 보상을 받을 수 있습니다 — 지금은 3막 캠페인 ★ 기록만 남습니다.</p>')
      + search
      + '<div class="p3h-filters" id="p3h-filters"></div>'
      + '<div class="p3h-list" id="p3h-list"></div>'
      + '</div>';
  }
  function hubFilters() {
    if (hub.tab === 'gen') {
      return '<div class="p3h-chips">' + chips(GEN_FACS, hub.fac, 'fac') + '</div><div class="p3h-chips">' + chips(TIERS, hub.tier, 'tier') + '</div>';
    }
    if (hub.tab === 'tre') {
      var H = hubStats();
      return '<div class="p3h-chips">' + chips(TRE_GRADES, hub.grade, 'grade') + '</div><div class="p3h-chips">' + chips(treTypes(H.st.tres), hub.type, 'type') + '</div>';
    }
    return '';
  }
  function hubList() {
    var H = hubStats();
    if (hub.tab === 'tre') return treRows(H);
    if (hub.tab === 'stg') return stratCards(H);
    if (hub.tab === 'ach') return achRows();
    return genCells(H);
  }
  function renderHub(m) {
    var wrap = m.el.querySelector('.p3h');
    if (!wrap) return;
    var list = m.el.querySelector('#p3h-list');
    var flt = m.el.querySelector('#p3h-filters');
    if (flt) flt.innerHTML = hubFilters();
    if (list) list.innerHTML = hubList();
    var tabs = m.el.querySelectorAll('.p3h-tab');
    tabs.forEach(function (b) {
      b.classList.toggle('on', b.dataset.t === hub.tab);
    });
    bindHubList(m);
    bindHubFilters(m);
  }
  function bindHubFilters(m) {
    m.el.querySelectorAll('[data-f]').forEach(function (b) {
      b.onclick = function () {
        hub[b.dataset.f] = b.dataset.v;
        hub.limit = PAGE;
        sfx('tap');
        renderHub(m);
      };
    });
    var more = m.el.querySelector('[data-more]');
    if (more) more.onclick = function () { hub.limit += PAGE; renderHub(m); };
  }
  function bindHubList(m) {
    m.el.querySelectorAll('[data-gid]').forEach(function (b) {
      b.onclick = function () {
        var id = Number(b.dataset.gid);
        if (SK.openCodexGen) SK.openCodexGen(id);
        else toast('인물 상세를 열 수 없습니다.');
      };
    });
    m.el.querySelectorAll('[data-tid]').forEach(function (b) {
      b.onclick = function () {
        var id = Number(b.dataset.tid);
        if (SK.openCodexTre) SK.openCodexTre(id);
        else toast('보물 상세를 열 수 없습니다.');
      };
    });
    m.el.querySelectorAll('[data-sid]').forEach(function (b) {
      b.onclick = function (e) {
        if (e && e.target && e.target.closest('[data-sgo]')) return;
        if (SK.stratOpen) SK.stratOpen();
      };
    });
    m.el.querySelectorAll('[data-sgo]').forEach(function (b) {
      b.onclick = function () {
        var id = b.dataset.sgo;
        if (b.dataset.locked) { toast('『여군사 패스』로 열리는 특별 여군사입니다.'); return; }
        if (SK.stratEquip && SK.stratEquip(id)) {
          store().strat[id] = Date.now();
          save();
          invalidateStats();
          renderHub(m);
        }
      };
    });
    m.el.querySelectorAll('[data-ach]').forEach(function (b) {
      b.onclick = function () { claimAch(b.dataset.ach, m, b); };
    });
  }
  /* 업적 보상 수령 — statUp/buildDone 연출 + 금빛 팝 */
  function claimAch(id, m, btn) {
    var list = achState();
    var hit = null;
    list.forEach(function (x) { if (x.a.id === id) hit = x; });
    if (!hit || !hit.done || hit.claimed) return;
    if (!SK.state) { toast('세이브를 연 뒤에 받을 수 있습니다.'); return; }
    var got = grantNow(hit.a.rw);
    store().ach[id] = Date.now();
    save();
    invalidateStats();
    sfx(hit.a.rw.treasure != null ? 'buildDone' : 'statUp');
    if (got.length) popGain(got, btn);
    else toast('보상을 받았습니다.');
    track('achievement_claim', { id: id });
    var H = hubStats();
    var body = m.el.querySelector('.p3h-bars');
    if (body) {
      body.innerHTML = bar('인물', H.gHave, H.gTotal, H.gPct) + bar('보물', H.tHave, H.tTotal, H.tPct) + bar('여군사', H.sHave, H.sTotal, H.sPct);
    }
    setTimeout(function () { renderHub(m); }, 380);
  }
  function popGain(items, near) {
    try {
      var el = document.createElement('div');
      el.className = 'p3-gain';
      el.innerHTML = items.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('');
      var r = near && near.getBoundingClientRect ? near.getBoundingClientRect() : null;
      if (r) { el.style.left = Math.round(r.left + r.width / 2) + 'px'; el.style.top = Math.round(r.top) + 'px'; }
      else { el.style.left = '50%'; el.style.top = '42%'; }
      document.body.appendChild(el);
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1500);
    } catch (e) { /* 연출이 실패해도 보상은 이미 들어갔다 */ }
  }

  function openHub(tab) {
    hookBattleEnd();
    if (tab === 'gen' || tab === 'tre' || tab === 'stg' || tab === 'ach') hub.tab = tab;
    flushPending(false);
    hub.limit = PAGE;
    hub.q = '';
    holdTour();
    var m = SK.modal({
      kicker: '기록 · 수집', title: '📖 도감 · 업적', wide: true, cls: 'p3h-modal',
      body: hubBody(),
      actions: [
        { label: '⚔️ 3막 캠페인', onClick: function () { setTimeout(function () { openCampaign(); }, 160); } },
        { label: '닫기', primary: true }
      ]
    });
    hub.modal = m;
    /* 탭 */
    m.el.querySelectorAll('.p3h-tab').forEach(function (b) {
      b.onclick = function () {
        hub.tab = b.dataset.t;
        hub.q = '';
        hub.limit = PAGE;
        sfx('tap');
        var wrap = m.el.querySelector('.p3h');
        if (wrap) {
          var H = hubStats();
          var ac = achCount();
          var boxes = m.el.querySelectorAll('.p3h-tab b');
          if (boxes[0]) boxes[0].textContent = fmt(H.gHave) + '/' + fmt(H.gTotal);
          if (boxes[1]) boxes[1].textContent = fmt(H.tHave) + '/' + fmt(H.tTotal);
          if (boxes[2]) boxes[2].textContent = fmt(H.sHave) + '/' + fmt(H.sTotal);
          if (boxes[3]) boxes[3].textContent = ac.done + '/' + ac.total;
        }
        var host = m.el.querySelector('.p3h');
        if (host) {
          var old = m.el.querySelector('.p3h-search');
          if (old) old.parentNode.removeChild(old);
          if (hub.tab === 'gen' || hub.tab === 'tre') {
            var d = document.createElement('div');
            d.innerHTML = '<div class="p3h-search"><span aria-hidden="true">🔍</span>'
              + '<input id="p3h-q" type="search" autocomplete="off" enterkeyhint="search" placeholder="'
              + (hub.tab === 'tre' ? '보물 이름·효과로 찾기 — 예: 청룡언월도, 기절' : '장수 이름·세력으로 찾기 — 예: 관우, 촉')
              + '" value="" aria-label="도감 검색"><button type="button" id="p3h-qc" aria-label="검색어 지우기" hidden>✕</button></div>';
            var node = d.firstChild;
            var tabsEl = m.el.querySelector('.p3h-tabs');
            if (tabsEl && tabsEl.parentNode) tabsEl.parentNode.insertBefore(node, tabsEl.nextSibling);
            bindSearch(m, node);
          }
        }
        renderHub(m);
      };
    });
    var s0 = m.el.querySelector('.p3h-search');
    if (s0) bindSearch(m, s0);
    renderHub(m);
    track('codex_hub_open', { tab: hub.tab });
    return m;
  }
  function bindSearch(m, node) {
    var inp = node.querySelector('#p3h-q');
    var clr = node.querySelector('#p3h-qc');
    if (!inp) return;
    var paint = function () { if (clr) clr.hidden = !(hub.q || '').trim(); };
    inp.oninput = function () { hub.q = inp.value; hub.limit = PAGE; paint(); renderHub(m); };
    inp.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } };
    if (clr) clr.onclick = function () { hub.q = ''; inp.value = ''; hub.limit = PAGE; paint(); renderHub(m); inp.focus(); };
  }

  /* ═══════════════ 입구 연결 ═══════════════ */
  /* 표지 독 [도감] · 지도 [도감] · 메뉴 [도감] — app.js 가 부르는 SK.openCodex 를 이 창으로 */
  var prevOpenCodex = SK.openCodex;
  SK.openCodex = function (tab) {
    /* 'gen' · 'tre' · 'stg' · 'ach' 만 받는다 (그 밖의 값은 인물 탭) */
    return openHub(tab);
  };
  SK.openCodexClassic = prevOpenCodex;   /* 옛 인물·보물 창(필요할 때만) */

  /* 📖 입문 가이드 아래 버튼줄 — [⚔️ 3막 캠페인] [📖 도감·업적] */
  (function hookGuide() {
    var prev = SK.openIntroGuide;
    if (typeof prev !== 'function') return;
    SK.openIntroGuide = function (opts) {
      var m = prev.apply(this, arguments);
      try {
        if (opts && opts.firstTime) return m;          /* 처음 자동으로 뜬 안내에는 붙이지 않는다 */
        var bar = m && m.el && m.el.querySelector('.modal-actions');
        if (bar && !bar.querySelector('.p3-guide-btn')) {
          var b1 = document.createElement('button');
          b1.type = 'button';
          b1.className = 'btn btn-paper p3-guide-btn';
          b1.textContent = '⚔️ 3막 캠페인';
          b1.addEventListener('click', function () {
            try { m.close(); } catch (e) { /* ignore */ }
            setTimeout(function () { openCampaign(); }, 140);
          });
          var b2 = document.createElement('button');
          b2.type = 'button';
          b2.className = 'btn btn-paper p3-guide-btn';
          b2.textContent = '📖 도감·업적';
          b2.addEventListener('click', function () {
            try { m.close(); } catch (e) { /* ignore */ }
            setTimeout(function () { openHub(); }, 140);
          });
          bar.insertBefore(b2, bar.firstChild);
          bar.insertBefore(b1, bar.firstChild);
        }
      } catch (e) { /* 안내 창 모양이 바뀌어도 캠페인은 그대로 동작한다 */ }
      return m;
    };
  })();

  /* 표지 — 입문 바 옆에 [⚔️ 3막 캠페인] 얇은 바 (index.html 에 자리가 있다 · 없으면 만들어 끼운다) */
  function wireTitle() {
    var b = document.getElementById('btn-campaign-p3');
    if (!b) {
      var tut = document.getElementById('btn-tutorial');
      if (!tut || !tut.parentNode) return false;
      var row = document.createElement('div');
      row.className = 'tt-bars';
      tut.parentNode.insertBefore(row, tut);
      row.appendChild(tut);
      b = document.createElement('button');
      b.id = 'btn-campaign-p3';
      b.type = 'button';
      b.className = 'tt-bar tt-bar-act';
      b.innerHTML = '⚔️ <b>3막 캠페인</b>';
      b.setAttribute('aria-label', '명장 3막 캠페인 — 5분 컷 단편 시나리오');
      row.appendChild(b);
    }
    if (b.__p3bound) return true;
    b.__p3bound = true;
    b.addEventListener('click', function () { openCampaign(); });
    return true;
  }

  /* ═══════════════ 시작 ═══════════════ */
  function boot() {
    hookBattleEnd();
    wireTitle();
    flushPending(true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  /* 다른 모듈이 늦게 SK.StoryYan 을 세우는 경우까지 한 번 더 */
  setTimeout(function () { hookBattleEnd(); wireTitle(); }, 900);

  /* QA·점검용 */
  SK.CampaignP3 = {
    open: openCampaign,
    launch: launch,
    hub: openHub,
    acts: ACTS,
    ach: ACHS,
    stars: totalStars,
    rec: actRec,
    store: store,
    stats: hubStats,
    achState: achState,
    result: function () { return pendingAct; },
    _internal: { store: store, save: save, flushPending: flushPending, evalStars: evalStars }
  };
})(window);
