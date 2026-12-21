/* ═══════════════════════════════════════════════════════════════════════
   js/story_dongzhuo.js — 열전 《🐗 동탁전 · 서량 패왕의 폭풍》 (제4막 · 50화 완결)
   · 조조전식 시나리오 캠페인. 총 50화 = 4부 (1부 1~12 · 2부 13~27 · 3부 28~44 · 4부 45~50).
     톤앤매너: 악당 주인공(피카레스크) 사이다 코믹.
   · 구조·연출·성장·상점·지도·연표는 엄백호전(js/story_yan.js)·유비전(js/story_yubi.js)과
     같은 엔진을 그대로 복제해 쓰되, 데이터·저장 키·화면(#screen-dongzhuo)·군주(동탁)만 바꿨다.
     → 세 열전은 서로의 저장·진행·데이터를 절대 건드리지 않는다.
     (저장 키 samgukji-jojo-story-dongzhuo-v1 — 엄백호전 story-v1 · 유비전 story-yubi-v1 과 별개)
   · 데이터(주인공 능력치·고유 특기·전용 책략·보물·대사·적 편성·무대)는
     data/story_dongzhuo.json 하나가 들고 있고, 무대 지도는 js/story_dongzhuo_maps.js.
   · 본편 밸런스는 건드리지 않는다:
       - 능력치·특기는 이 파일이 만드는 '열전 전용 장수 객체'에만 있다
       - data/generals.json · SK.GENERALS · 주점·탐색·도감·보물 도감 어디에도 들어가지 않는다
       - 열전 보물은 이 파일의 data.treasures에만 있고 SK.TREASURES에는 넣지 않는다
       - 전장은 battle.js 의 type:'story' 경로 (성·영토·금·전적에 아무것도 남기지 않는다)
   · v6.57 목표 다양화: 화마다 goal(격파·제한 턴·거점 점령·N턴 사수·보스전)을
     데이터로 정하고, 이 파일이 전투 중 조건을 확인해 SKBattle.storyWin 으로 결산한다.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var SK = (window.SK = window.SK || {});
  var DATA_URL = 'data/story_dongzhuo.json';
  /* { dz_01: { clear, at, turns, best, kills }, roster: { <castId>: { lv, exp, treasures:[id] } } }
     v6.15의 옛 기록(화 키만 있는 객체)도 그대로 읽는다. */
  var SAVE_KEY = 'samgukji-jojo-story-dongzhuo-v1';
  var SAVE_VER = 1;             // 제4막 동탁전 첫 판 (새 저장 키라 옛 기록이 없다)
  var SAVE_VER_REFORM = 0;
  /* 지금 유저가 출진할 수 있는 마지막 화 번호. 이 브랜치에서는 40화 전부 검수용으로 연다. */
  /* v7.10 — 일반 유저 잠금을 3·5막과 같게 0으로 맞춘다(카드도 '준비 중'으로 나온다).
     엔진만 50으로 열려 있어, 카드·엔진의 공개 범위가 서로 어긋나 있었다.
     출시할 때 이 한 줄을 50으로 올리면 4막 1~50화가 일반에 열린다. */
  var PUBLIC_PART_END = 0;    /* 1부 1~12 · 2부 13~27 · 3부 28~44 · 4부 45~50 (50화 완결) */
  var BTN_ID = 'btn-story-dongzhuo';
  var LV_CAP = 15;            /* 40화 대장정 — 레벨 상한 15 */
  /* 출진 상한. 화(무대)마다 data 의 maxDeploy 가 그 화의 상한이고, 없으면 이 값.
     군주 동탁은 어떤 화에서도 반드시 출진한다(빈 편성으로 나가는 일이 없다). */
  var MAX_DEPLOY = 10;
  /* 군주 필수 출진 — 동탁전은 40화 내내 동탁이 군주다(주인공 교체 없음). */
  var MUST_DEPLOY = ['dongzhuo'];
  var MUST_DEPLOY_AFTER = [];
  var ARC_SWITCH_NO = 9999;
  function mustOf(ch) {
    return (Number(ch && ch.no) >= ARC_SWITCH_NO) ? MUST_DEPLOY_AFTER : MUST_DEPLOY;
  }

  var data = null;
  var loading = null;
  var isOpen = false;
  var chapterNow = null;      // 지금 전투 중인 화
  var stageState = null;      // 전투 중 이벤트 1회 가드
  var lastReport = null;
  var lastGain = null;        // 마지막 클리어의 성장 결과 (검수·표시용)
  var devOpen = false;        // ?admin=1 개발 모드: 미클리어 화도 바로 출진
  var curEra = 'ch1';         // 지금 배너에 걸린 시대 (핀·화를 고르면 바뀐다)
  var eraShown = {};          // 이번 접속에서 이미 연대기 컷인을 보여 준 시대
  var cutinTimer = null;      // 연대기 컷인 자동 닫힘 타이머
  var curTab = 'chapters';    // 화 목록 / 장수 / 줄거리
  var planPick = {};          // v6.20 — 화별로 고른 작전 id (브리핑에서 고른다)
  var choicePick = {};        // v6.21 — 화별 빨강/파랑 결의 (5화·10화)
  var dlgQ = [];              // v6.21 — 전투 중 대사 팝업 큐 (겹쳐 뜨지 않게 하나씩)
  var dlgBusy = false;
  /* 동탁전 장수 명부 순서 — 화를 깨며 이 순서대로 합류한다 */
  var CAST_ORDER = ['dongzhuo', 'liyu', 'huaxiong', 'lijue', 'guosi', 'lvbu', 'jiaqu',
    'xuying', 'diaochan', 'zhangliao'];
  var MAX_TREASURE = 4;       // 장수 한 명이 낄 수 있는 보물·장비 수

  /* ───────────────────────────── 데이터 ───────────────────────────── */
  function load() {
    if (data) return Promise.resolve(true);
    if (loading) return loading;
    loading = fetch(DATA_URL, { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (json) {
        data = json || {};
        data.treasures = data.treasures || {};
        data.cast = data.cast || {};
        registerSkills();
        ensureSaveVer();        // v6.20 — 옛 기록이면 '새 캠페인' 안내를 띄운다
        syncRewards();          // 옛 기록으로 이미 클리어한 화의 보물도 한 번 채워 준다
        data._heroes = buildHeroes();
        return true;
      })
      .catch(function (e) {
        console.warn('열전 데이터를 불러오지 못했습니다.', e);
        SK.StoryDongzhuo.loadError = String((e && e.message) || e);
        return false;
      });
    return loading;
  }

  /* 전용 책략을 SK.SKILLS 에 등록한다 — 어느 병과도 참조하지 않으므로
     본편 책략 목록에는 나타나지 않고, 열전 부대(u.storySkills)만 연다. */
  function registerSkills() {
    if (!data || !data.skills) return;
    Object.keys(data.skills).forEach(function (k) {
      var sk = data.skills[k];
      SK.SKILLS[k] = Object.assign({ unlockLv: 1 }, sk, { storyOnly: true });
    });
  }

  /* ── 성장·보물 계승 ─────────────────────────────────────────────── */
  function rosterAll() {
    var s = readSave();
    var r = s.roster;
    if (!r || typeof r !== 'object') r = {};
    return r;
  }
  function rosterOf(id) {
    var r = rosterAll()[id] || {};
    var base = (data && data.cast && data.cast[id]) || {};
    return {
      lv: Math.max(1, Math.min(LV_CAP, Number(r.lv) || Number(base.lv) || 1)),
      exp: Math.max(0, Number(r.exp) || 0),
      treasures: Array.isArray(r.treasures) ? r.treasures.slice() : [],
      clears: Math.max(0, Number(r.clears) || 0),
    };
  }
  function setRoster(id, patch) {
    var s = readSave();
    var r = (s.roster && typeof s.roster === 'object') ? s.roster : {};
    r[id] = Object.assign({}, r[id] || {}, patch || {});
    s.roster = r;
    writeSave(s);
    return r[id];
  }
  function treasureOf(tid) { return (data && data.treasures && data.treasures[tid]) || null; }

  /* ── v6.19 열전 군자금(금화) · 보관함 · 보급 · 출진 편성 ─────────── */
  function coinOf() { var n = Number(readSave().coin); return isFinite(n) && n > 0 ? Math.round(n) : 0; }
  function setCoin(n) { var s = readSave(); s.coin = Math.max(0, Math.round(Number(n) || 0)); writeSave(s); return s.coin; }
  function addCoin(n) { return setCoin(coinOf() + (Number(n) || 0)); }
  function bagAll() { var b = readSave().bag; return (b && typeof b === 'object') ? b : {}; }
  function bagCount(id) { return Math.max(0, Number(bagAll()[id]) || 0); }
  function bagAdd(id, n) {
    var s = readSave(); var b = (s.bag && typeof s.bag === 'object') ? s.bag : (s.bag = {});
    var v = Math.max(0, (Number(b[id]) || 0) + (n == null ? 1 : n));
    if (v) b[id] = v; else delete b[id];
    writeSave(s); return v;
  }
  function bagList() {
    var b = bagAll();
    return Object.keys(b).filter(function (k) { return Number(b[k]) > 0; }).map(function (k) {
      return { id: k, count: Number(b[k]), item: shopItem(k) || treasureOf(k) || { name: k } };
    });
  }
  /* 이 보물·장비가 어디든(장수 장착·보관함) 있는지 — 클리어 보물 중복 지급 방지 */
  function hasItemAnywhere(id) {
    if (bagCount(id) > 0) return true;
    var r = rosterAll();
    return Object.keys(r).some(function (k) {
      var t = (r[k] && r[k].treasures) || [];
      return t.indexOf(id) >= 0;
    });
  }
  /* 보급은 보관함의 회복약 수량 그대로다 — 출진할 때 실제로 꺼내 쓴다(소모). */
  /* v7.20 — 보급은 **이 열전 상점의 실제 소모품**에서 읽는다 (id·수치·상한을 데이터 하나로).
     · 예전에는 네 열전 모두 'sy_item_rice'/'sy_item_wine' 을 고정으로 읽어서,
       유비전(yb_)·공손강전(gs_)·동탁전(dz_)에서는 60금짜리 보급을 사도 HP·사기가 0% 붙고
       물건도 소모되지 않았다(보관함에 3개까지 쌓이기만 함).
     · 상한은 상점 상한과 같은 1출진당 최대 3개. 수치는 아이템 문구(HP +N% · 사기 +N)를 그대로 쓴다. */
  var SUPPLY_MAX = 3;
  function supplyMaxOf(id) {
    var it = shopItem(id);
    var n = it ? Number(it.max) : 0;
    return Math.max(1, Math.min(SUPPLY_MAX, n > 0 ? n : SUPPLY_MAX));
  }
  function supplyIds() {
    var out = { rice: null, wine: null };
    var items = shopItems();
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (!it || it.kind !== 'consumable') continue;
      var t = String(it.effect || '') + ' ' + String(it.desc || '');
      if (!out.rice && /HP\s*\+?\s*\d+\s*%/.test(t)) out.rice = it.id;
      else if (!out.wine && /사기\s*\+\s*\d+/.test(t)) out.wine = it.id;
    }
    return out;
  }
  function supplyFx(id) {
    var it = id ? shopItem(id) : null;
    var t = it ? (String(it.effect || '') + ' ' + String(it.desc || '')) : '';
    return {
      hp: Number((/HP\s*\+?\s*(\d+)\s*%/.exec(t) || [])[1]) || 0,
      morale: Number((/사기\s*\+\s*(\d+)/.exec(t) || [])[1]) || 0,
    };
  }
  function supplyOf() {
    var ids = supplyIds();
    var fxR = supplyFx(ids.rice), fxW = supplyFx(ids.wine);
    return {
      rice: ids.rice ? Math.min(supplyMaxOf(ids.rice), bagCount(ids.rice)) : 0,
      wine: ids.wine ? Math.min(supplyMaxOf(ids.wine), bagCount(ids.wine)) : 0,
      ids: ids, riceFx: fxR, wineFx: fxW,
      hpPct: fxR.hp || 12,
      moralePct: (fxR.morale || 5) * (ids.rice ? 1 : 0) + (fxW.morale || 10) * (ids.wine ? 1 : 0),
      cap: SUPPLY_MAX,
    };
  }
  function spendSupply() {
    var sp = supplyOf();
    if (sp.rice && sp.ids && sp.ids.rice) bagAdd(sp.ids.rice, -sp.rice);
    if (sp.wine && sp.ids && sp.ids.wine) bagAdd(sp.ids.wine, -sp.wine);
    return sp;
  }
  /* 지금 보급으로 붙는 총 수치 — 브리핑·토스트·개전 적용이 모두 이 두 함수만 쓴다 */
  function supplyHpMul(sp) { return 1 + (Number(sp.hpPct) || 0) / 100 * (Number(sp.rice) || 0); }
  function supplyMoraleBonus(sp) {
    var a = (sp.riceFx && sp.riceFx.morale ? sp.riceFx.morale : 5) * (Number(sp.rice) || 0);
    var b = (sp.wineFx && sp.wineFx.morale ? sp.wineFx.morale : 0) * (Number(sp.wine) || 0);
    return a + b;
  }
  function supplyHpPct(sp) { return Math.round((Number(sp.hpPct) || 0) * (Number(sp.rice) || 0)); }
  function benchAll() { var b = readSave().bench; return Array.isArray(b) ? b.slice() : []; }
  function toggleBench(id) {
    var s = readSave(); var b = Array.isArray(s.bench) ? s.bench.slice() : [];
    var i = b.indexOf(id);
    if (i >= 0) b.splice(i, 1); else b.push(id);
    s.bench = b; writeSave(s); return b;
  }
  function shopItem(id) {
    var list = (data && data.shop && data.shop.items) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function shopItems() { return (data && data.shop && data.shop.items) || []; }
  function maxTreasure() { return Math.max(1, Number((data && data.shop && data.shop.max_treasures) || MAX_TREASURE)); }

  /* ── 합류(등용) — 가입 조건은 cast.joinAfter(그 화 클리어) 또는 등용 기록 ── */
  function joinedOf(id) {
    var c = (data && data.cast && data.cast[id]) || null;
    if (!c) return false;
    if (!c.joinAfter) return true;
    var s = readSave();
    if (s.recruited && s.recruited[id]) return true;
    return clearedOf(c.joinAfter);
  }
  function members() {
    return CAST_ORDER.filter(function (id) {
      var c = data.cast[id];
      if (!c || !joinedOf(id)) return false;
      /* v6.57 — leavesAfter(예: 동탁 15화 객사)를 지난 장수는 대기실·편성에서 빠진다 */
      if (c.leavesAfter && clearedOf(c.leavesAfter)) return false;
      return true;
    });
  }
  /* 그 화를 깨면 합류하는 장수 (recruits 목록에 없는 합류 장수도 찾는다) */
  function joinCastAfter(chId) {
    var cast = (data && data.cast) || {};
    if (recruitOf(chId)) return recruitOf(chId).cast;
    var ids = Object.keys(cast);
    for (var i = 0; i < ids.length; i++) if (cast[ids[i]].joinAfter === chId) return ids[i];
    return null;
  }
  function recruitOf(chId) {
    var list = (data && data.recruits) || [];
    for (var i = 0; i < list.length; i++) if (list[i].after === chId) return list[i];
    return null;
  }
  function grantRecruit(castId) {
    var s = readSave();
    var r = (s.recruited && typeof s.recruited === 'object') ? s.recruited : (s.recruited = {});
    r[castId] = true;
    writeSave(s);
    return ((data.cast || {})[castId] || {}).name || castId;
  }
  /* v6.40 — 이 화의 출진 상한(팀). 데이터 maxDeploy(6·8·10)를 읽고 1~MAX_DEPLOY 로 자른다. */
  function maxDeployOf(ch) {
    var stage = (data.stage || {})[(ch && ch.stage) || ''] || {};
    var n = Number(stage.maxDeploy) || MAX_DEPLOY;
    return Math.max(1, Math.min(MAX_DEPLOY, Math.round(n)));
  }
  /* 출진 후보 순서 — 무대가 정한 기본 편성(데이터 순서) → 나머지 등용 동료(CAST_ORDER).
     아직 합류하지 않은 장수는 후보에 넣지 않는다. */
  function squadOrder(ch) {
    var stage = (data.stage || {})[(ch && ch.stage) || ''] || {};
    var joined = members();
    var out = [];
    (stage.allies || []).forEach(function (a) {
      var id = a && a.cast;
      if (!id || out.indexOf(id) >= 0 || joined.indexOf(id) < 0) return;
      out.push(id);
    });
    joined.forEach(function (id) { if (out.indexOf(id) < 0) out.push(id); });
    return out;
  }
  /* 이 화에 함께 나설 장수 — 군주 필수 + 편성에서 뺀 사람 제외 + 상한(maxDeploy)까지 */
  function partyOf(ch) {
    var max = maxDeployOf(ch);
    var bench = benchAll();
    var out = [];
    mustOf(ch).forEach(function (id) { if (out.length < max && joinedOf(id)) out.push(id); });
    squadOrder(ch).forEach(function (id) {
      if (out.length >= max || out.indexOf(id) >= 0) return;
      if (bench.indexOf(id) >= 0) return;
      out.push(id);
    });
    return out;
  }
  /* 편성에서 군주를 뺄 수는 없다 — 벤치(대기) 목록에서도 지운다 */
  function toggleBenchSafe(id) {
    if (!id || MUST_DEPLOY.indexOf(id) >= 0 || MUST_DEPLOY_AFTER.indexOf(id) >= 0) return benchAll();
    return toggleBench(id);
  }
  function eraOf(id) {
    var list = (data && data.eras) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return list[0] || null;
  }
  function chapterByNo(n) { return ((data && data.chapters) || [])[n] || null; }
  /* 지금 눌러야 할 화 (앞에서부터 아직 클리어하지 않은 첫 화) */
  function nextChapter() {
    var list = playableChapters();
    for (var i = 0; i < list.length; i++) {
      if (!clearedOf(list[i].id) && (unlockedOf(list[i]) || devOpen)) return list[i];
    }
    return list[list.length - 1] || null;
  }
  /* 보유 보물 목록 → [{id, name, effect, grade, type}] */
  function heroTreasures(id) {
    return rosterOf(id).treasures.map(function (tid) {
      var t = treasureOf(tid);
      return t ? { id: tid, name: t.name, effect: t.effect, grade: t.grade, type: t.type } : { id: tid, name: tid, effect: '' };
    });
  }
  /* 특기 효과 + 보물 효과를 같은 눈금으로 더한다 (aura만 따로 합산) */
  function mergeFx(base, list) {
    var out = {};
    var b = base || {};
    Object.keys(b).forEach(function (k) {
      out[k] = (k === 'aura' && b[k]) ? { atk: Number(b[k].atk) || 0, def: Number(b[k].def) || 0, r: Number(b[k].r) || 2 } : b[k];
    });
    (list || []).forEach(function (tid) {
      var t = treasureOf(tid);
      if (!t || !t.fx) return;
      Object.keys(t.fx).forEach(function (k) {
        if (k === 'aura') {
          var a = out.aura || (out.aura = { atk: 0, def: 0, r: 2 });
          a.atk += Number(t.fx.aura.atk) || 0;
          a.def += Number(t.fx.aura.def) || 0;
          return;
        }
        out[k] = (Number(out[k]) || 0) + Number(t.fx[k] || 0);
      });
    });
    return out;
  }
  function treasureStats(list) {
    var out = { wu: 0, tong: 0, ji: 0, pol: 0, cha: 0 };
    (list || []).forEach(function (tid) {
      var t = treasureOf(tid);
      var sb = (t && t.statBonus) || {};
      out.wu += Number(sb.war) || 0;
      out.tong += Number(sb.leadership) || 0;
      out.ji += Number(sb.intel) || 0;
      out.pol += Number(sb.politics) || 0;
      out.cha += Number(sb.charm) || 0;
    });
    return out;
  }

  /* 열전 전용 장수 객체 — 본편 명부와 완전히 분리된 사본이다.
     레벨·경험치·보유 보물은 열전 세이브(roster)에서 읽어 그대로 이어 쓴다. */
  function buildHeroes() {
    if (!data || !data.cast) return [];
    return Object.keys(data.cast).map(function (id) {
      var c = data.cast[id];
      var st = c.stat || {};
      var ro = rosterOf(id);
      var bonus = treasureStats(ro.treasures);
      return {
        uid: c.uid || ('story_' + id),
        baseId: 'story', genId: null,
        name: c.name, hanja: '',
        cls: c.cls, portrait: c.portrait, unit: c.unit,
        lv: ro.lv, exp: ro.exp,
        wu: (st.wu || 60) + bonus.wu, tong: (st.tong || 60) + bonus.tong,
        ji: (st.ji || 60) + bonus.ji, pol: (st.pol || 60) + bonus.pol,
        cha: (st.cha || 60) + bonus.cha,
        loyal: 100, equip: {}, appoint: null,
        hp: null, mp: null,
        storyId: id,
        storyFx: mergeFx((c.passive && c.passive.fx) || null, ro.treasures),
        storySkills: (c.skills || []).slice(),
        storyTitle: (c.passive && c.passive.title) || '',
        storyTreasures: ro.treasures.slice(),
      };
    });
  }
  function refreshHeroes() { if (data) data._heroes = buildHeroes(); }
  function heroById(id) {
    var list = (data && data._heroes) || [];
    for (var i = 0; i < list.length; i++) if (list[i].storyId === id) return list[i];
    return null;
  }
  function heroByUid(uid) {
    var list = (data && data._heroes) || [];
    for (var i = 0; i < list.length; i++) if (list[i].uid === uid) return list[i];
    return null;
  }
  function chapterOf(id) {
    var list = (data && data.chapters) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  /* ─────────────────────────── 입장 게이트 ─────────────────────────── */
  function adminOn() {
    try {
      if (SK.adminMode === true) return true;
      var q = new URLSearchParams(location.search);
      if (q.get('admin') === '1' || q.get('admin') === 'true') return true;
      if (q.get('story') === '1') return true;
    } catch (e) { /* ignore */ }
    return false;
  }
  var scRepainted = false;    /* v6.59 — 데이터가 늦게 도착했을 때 시나리오 3막 카드를 한 번 다시 칠했는지 */
  function reveal() {
    var btn = document.getElementById(BTN_ID);
    if (btn) {
      /* v6.20 — 열전은 일반 유저에게도 공개한다 (스토리 모드). DEV 전체 열기만 관리자 전용
         v6.25 — 입구를 시나리오 화면 2막 카드(#sc-story-yan)로 옮겼다. 표지 버튼이 없는 판에서도 안전하다 */
      btn.hidden = false;
      var publicNow = !data || !data.entry || data.entry.public !== false;
      btn.innerHTML = '🐗 동탁전 <em>' + (publicNow ? '스토리 모드' : '열전 · DEV') + '</em>';
      var ser = seriesInfo();
      btn.title = publicNow
        ? (ser.total ? '열전 《동탁전》 — 1~' + ser.released + '화 스토리 모드 · 총 ' + ser.total + '화'
          : '열전 《동탁전》 — 스토리 모드')
        : '열전 (개발 중)';
    }
    /* v6.59 — 시나리오 3막 카드는 데이터가 오기 전에 그려져 '클리어 0/5' 로 남는다.
       데이터가 도착하면 한 번 다시 칠해 '클리어 0/10' 으로 맞춘다(화면에 카드가 있을 때만). */
    if (!scRepainted && data) {
      scRepainted = true;
      try {
        if (document.getElementById('sc-story-dongzhuo') && SK.paintScenarioList) SK.paintScenarioList();
      } catch (e) { /* ignore */ }
    }
  }
  /* v6.59 — 시나리오 화면이 그려질 때 데이터를 미리 받아 진도(0/10)가 처음부터 맞게 한다 */
  function preload() {
    if (data) { reveal(); return Promise.resolve(true); }
    return load().then(function (ok) { if (ok) reveal(); return ok; });
  }
  /* v6.57 — 시나리오 화면 3막 카드가 읽는 진도 (네트워크 없이 저장만 본다) */
  function progress() {
    var s = readSave();
    var list = (data && data.chapters) || [];
    var clear = 0;
    for (var i = 0; i < list.length; i++) if (list[i].stage && s[list[i].id] && s[list[i].id].clear) clear += 1;
    if (!list.length) {
      /* 아직 데이터를 안 불렀어도 저장 키(dz_01~dz_10)로 센다 */
      for (var n = 1; n <= 5; n++) { var k = 'dz_0' + n; if (s[k] && s[k].clear) clear += 1; }
    }
    var ser = data ? seriesInfo() : null;
    return {
      clear: clear,
      playable: (ser ? ser.released : (list.length || 5)),
      implemented: (ser ? ser.implemented : (list.length || 5)),
      partEnd: (ser && ser.partEnd) || 5,
      part2End: (ser && ser.part2End) || 60,
      part3End: (ser && ser.part3End) || 60,
      total: (ser && ser.total) || 60,
      batch: 5,
      /* 다음 묶음(6~10화)이 준비 중이라는 것을 카드가 읽는다 */
      nextBatch: (ser ? ser.nextNo : 6),
      part2Open: true,
    };
  }
  /* 표지 제목 5연타 — 관리자 모드와 열전 입구를 함께 연다 (expedition.js 가 부른다) */
  SK.adminUnlock = function (silent) {
    SK.adminMode = true;
    reveal();
    var exp = document.getElementById('btn-expedition');
    if (exp) exp.hidden = false;
    if (!silent && SK.toast) SK.toast('🔓 관리자 모드 — 시나리오 화면 4막에 🐗 동탁전 입구가 있습니다');
    if (!silent) devMenu();
  };
  /* 개발 입구 — 5연타 직후 어디로 갈지 한 번에 고른다 */
  function devMenu() {
    if (!SK.modal) return;
    var m = SK.modal({
      kicker: 'DEV · 관리자 모드',
      title: '어디로 들어갈까',
      body: '<p class="modal-p">열전 《동탁전 · 서량 패왕의 폭풍》은 시나리오 화면의 <b>4막 카드</b>에서 들어갑니다(1~50화 · 4부 완결, 이 브랜치에서는 전 화 검수용 개방). 원정 시나리오는 개발 중 콘텐츠입니다.</p>',
      actions: [
        { label: '🐗 동탁전', primary: true, onClick: function () { open(); } },
        { label: '⚔️ 원정 시나리오', onClick: function () { if (window.Expedition) window.Expedition.open(); } },
        { label: '닫기', ghost: true },
      ],
    });
    return m;
  }
  SK.StoryDongzhuo = {
    open: open, close: close, isOpen: function () { return isOpen; }, progress: progress, preload: preload,
    startChapter: startChapter, unlock: reveal, devMenu: devMenu,
    /* v6.76 — 전투 이탈 복구 (스냅샷 → 그 화 다시 열기 · 이벤트 진행 상태) */
    resumeBattle: resumeBattle, snapState: snapState, applySnapState: applySnapState,
    /* battle.js 가 부르는 두 자리 — 열전 전투의 이벤트와 결산 */
    battleTick: battleTick, battleEnd: battleEnd,
    /* v6.20 — 아군이 걸음을 옮길 때마다 매복 구역 진입을 본다 (battle.js moveUnit) */
    battleMove: battleMove,
    /* v6.59 — 턴 한도 직전에 목표 달성 여부를 동기로 답한다 (battle.js defeat 판정) */
    storyGoalMet: goalMetNow,
    /* v6.20 — 작전(전략 분기) 검수 훅 */
    plansOf: plansOf,
    planOf: function (chId) { var ch = chapterOf(chId); return planOf(ch); },
    pickPlan: function (chId, id) { return pickPlan(chapterOf(chId), id); },
    planId: function (chId) { var p = planOf(chapterOf(chId)); return p ? p.id : null; },
    /* v6.21 — 빨강/파랑 결의 검수 훅 */
    choice: function (chId) { var c = choicePickOf(chapterOf(chId)); return c ? c.id : null; },
    pickChoice: function (chId, id) { return pickChoice(chapterOf(chId), id); },
    dialogue: function () { return { busy: dlgBusy, queued: dlgQ.length }; },
    heroes: function () { return (data && data._heroes) || []; },
    heroInfo: heroInfo,
    /* v6.19 — 대기실 개편 API (검수·관리자용) */
    pickChapter: pickChapter, openHero: openHero, openShop: openShop,
    buy: buyItem, sell: sellItem, equip: equipItem, unequip: unequipItem,
    coin: coinOf, members: members, showEra: function (id) { if (id) { curEra = id; renderEra(); renderMap(); } return curEra; },
    eraCutin: function (id) { showEraCutin(eraOf(id || curEra), true); },
    skipEraCutin: closeEraCutin,
    tab: setTab,
    get data() { return data; },
  };

  /* v6.57 — battle.js 가 story.moduleId 로 이 모듈을 찾는다 (엄백호전과 동시에 살아 있어도 섞이지 않게) */
  SK.storyModules = SK.storyModules || {};
  SK.storyModules.dongzhuo = SK.StoryDongzhuo;

  /* ─────────────────────────── 기록(localStorage) ─────────────────────────── */
  function readSave() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      var o = raw ? JSON.parse(raw) : null;
      return (o && typeof o === 'object') ? o : {};
    } catch (e) { return {}; }
  }
  function writeSave(o) {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(o || {})); } catch (e) { /* ignore */ }
  }
  /* ── v6.20 — 기록 버전 마커 ─────────────────────────────────────
     v6.15~v6.19 기록은 화 키·roster 만 있고 ver 이 없다. 1~5화가 리워크되어
     낡은 클리어 기록을 그대로 두면 새 전장을 건너뛰게 되므로, '새 캠페인' 안내를
     한 번 띄우고 유저가 고르게 한다(강제로 지우지 않는다). */
  function ensureSaveVer() {
    var s = readSave();
    if (s.ver === SAVE_VER) return false;
    var had = Object.keys(s).some(function (k) { return k !== 'ver'; });
    /* v6.37 — 1부를 이미 진행한 기록(624 이상)은 제2부가 더해져도 새 캠페인을 권하지 않는다.
       6~10화가 재편되기 전(624 미만) 기록만 '새 캠페인' 안내를 띄운다. */
    var oldVer = Number(s.ver) || 0;
    s.ver = SAVE_VER;
    if (had && oldVer < SAVE_VER_REFORM) s.freshAdvice = true;
    writeSave(s);
    return had;
  }
  function freshAdvice() { return !!readSave().freshAdvice; }
  function keepFresh() {
    var s = readSave();
    delete s.freshAdvice;
    s.ver = SAVE_VER;
    writeSave(s);
    renderFresh();
    if (SK.toast) SK.toast('이전 기록을 그대로 이어서 플레이합니다');
  }
  /* 새 캠페인 — 화 클리어·장수 성장·등용·편성만 지운다(군자금은 남긴다) */
  function startFresh() {
    var s = readSave();
    ((data && data.chapters) || []).forEach(function (c) { delete s[c.id]; });
    delete s.roster; delete s.recruited; delete s.bench;
    s.coin = coinOf();
    s.ver = SAVE_VER;
    delete s.freshAdvice;
    writeSave(s);
    planPick = {};
    eraShown = {};
    refreshHeroes();
    if (isOpen) render();
    renderFresh();
    if (SK.toast) SK.toast('🔄 새 캠페인 — 1화부터 다시 시작합니다');
    return true;
  }
  function markClear(chId, report) {
    var s = readSave();
    var cur = s[chId] || {};
    var turns = Math.max(1, Number(report && report.turns) || 1);
    s[chId] = {
      clear: true,
      at: Date.now(),
      turns: turns,
      best: Math.min(Number(cur.best) || 99, turns),
      kills: Math.max(Number(cur.kills) || 0, Number(report && report.kills) || 0),
    };
    writeSave(s);
    return s[chId];
  }
  function clearedOf(chId) {
    var s = readSave();
    return !!(s[chId] && s[chId].clear);
  }
  /* v6.37 — 다음 부 공개 판정. 관리자 모드(?admin=1·?story=1·5연타)에서는 공개 범위 밖 화도 열린다. */
  function chapterOpenToUser(ch) {
    if (!ch) return false;
    var end = Number(PUBLIC_PART_END) || 5;
    if (!(Number(ch.no) > end)) return true;
    return adminOn();
  }
  function allPlayableChapters() {
    return ((data && data.chapters) || []).filter(function (c) { return !!c.stage; });
  }
  /* 지금 유저가 실제로 출진할 수 있는 화 — 일반은 1~10화, 관리자는 1~20화 */
  function playableChapters() {
    return allPlayableChapters().filter(chapterOpenToUser);
  }
  /* 아직 구현·공개되지 않은 다음 화 번호 (제21화) */
  function nextUnbuiltNo() {
    var max = 0;
    allPlayableChapters().forEach(function (c) { max = Math.max(max, Number(c.no) || 0); });
    return max + 1;
  }
  function clearCount() {
    var n = 0;
    ((data && data.chapters) || []).forEach(function (c) { if (c.stage && clearedOf(c.id)) n += 1; });
    return n;
  }
  /* v6.37 — 그 시대의 화가 모두 미공개(제2부 등)면 연표 칩에 자물쇠를 붙인다 */
  function isLockedEra(eraId) {
    var list = ((data && data.chapters) || []).filter(function (c) { return c.era === eraId; });
    if (!list.length) return false;
    /* v6.57 — 아직 무대(stage)가 없는 화만 있는 시대는 '다음 묶음'이라 잠금으로 보여 준다 */
    return list.every(function (c) { return !c.stage || !chapterOpenToUser(c); });
  }
  /* v6.24 — 1부(1~10화)만 공개된 전체 50관문 대장정을 화면에 드러낸다.
     숫자 정본은 data/story_dongzhuo.json 의 series.total 하나이고, 없으면 공개 화 수로 줄여서 동작한다. */
  function seriesInfo() {
    var s = (data && data.series) || {};
    var n = playableChapters().length;          // 유저가 지금 출진할 수 있는 화 수
    var all = allPlayableChapters().length;     // 구현된 화 수 (관리자 선행 포함)
    var total = Math.max(all, Number(s.total) || all);
    var nextNo = nextUnbuiltNo();
    return {
      total: total,
      part: s.part || '제1부',
      partEnd: Number(s.partEnd) || n,
      part2: s.part2 || '제2부',
      part2End: Number(s.part2End) || all,
      part3: s.part3 || '제3부',
      part3End: Number(s.part3End) || all,
      part4: s.part4 || '제4부',
      part4End: Number(s.part4End) || total,
      implemented: all,
      released: n,
      nextNo: nextNo,
      parts: Array.isArray(s.parts) ? s.parts : [],
      nextTitle: s.nextTitle || '다음 이야기',
      nextWhen: s.nextWhen || '업데이트 예정',
      nextDesc: s.nextDesc || '',
      finaleKicker: s.finaleKicker || ('제1부 완료 · ' + (n ? '제' + n + '화' : '') + ' / 총 ' + total + '관문'),
      finaleThanks: s.finaleThanks || '',
      remain: Math.max(0, total - all),
    };
  }
  /* 다음 묶음(제6~10화 등)의 구간을 줄로 보여 준다 */
  function partsRows(ser, cls) {
    var list = (ser && ser.parts) || [];
    if (!list.length) return '';
    return '<div class="' + cls + '">' + list.map(function (p) {
      if (typeof p === 'string') return '<div class="sy-next-row"><div class="sy-next-main"><b>' + esc(p) + '</b></div></div>';
      return '<div class="sy-next-row"><span class="sy-next-range">' + esc(p.range || '') + '</span>'
        + '<div class="sy-next-main"><b>' + esc(p.title || '') + '</b>'
        + (p.cast ? '<i>' + esc(p.cast) + '</i>' : '')
        + (p.note ? '<span class="sy-next-note">' + esc(p.note) + '</span>' : '') + '</div></div>';
    }).join('') + '</div>';
  }
  /* 순차 해금 — 앞선 화(무대가 있는 화)를 모두 클리어해야 다음 화가 열린다 */
  function unlockedOf(ch) {
    if (!ch || !ch.stage) return false;
    /* 관리자 모드에서는 50화 전부를 바로 열 수 있다 (일반 유저는 open() 단계에서 잠긴다) */
    if (adminOn()) return true;
    var list = playableChapters();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === ch.id) return i === 0 ? true : clearedOf(list[i - 1].id);
    }
    return false;
  }
  /* 옛 기록(클리어만 있고 보물·exp가 없는 저장)도 보상을 한 번씩 채워 준다 */
  function syncRewards() {
    var s = readSave();
    var r = (s.roster && typeof s.roster === 'object') ? s.roster : (s.roster = {});
    var changed = false;
    ((data && data.chapters) || []).forEach(function (ch) {
      var rw = ch.reward || {};
      if (!ch.stage || !rw.treasure || !clearedOf(ch.id)) return;
      var to = rw.to || 'dongzhuo';
      /* v6.19 — 이미 보관함에 있거나 다른 장수가 끼고 있으면 다시 주지 않는다 */
      if (hasItemAnywhere(rw.treasure)) return;
      r[to] = r[to] || {};
      var list = Array.isArray(r[to].treasures) ? r[to].treasures : (r[to].treasures = []);
      if (list.indexOf(rw.treasure) < 0 && treasureOf(rw.treasure)) { list.push(rw.treasure); changed = true; }
    });
    if (changed) writeSave(s);
    return changed;
  }

  /* ─────────────────────────── 화면 ─────────────────────────── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c];
    });
  }
  var openedFrom = null;      // v6.25 — 어느 화면에서 열었는지 (닫으면 그 화면으로 돌아간다)
  function open() {
    /* 제4막은 관리자 모드에서만 진입한다 (일반 유저는 시나리오 화면의 잠금 카드만 본다) */
    if (!adminOn()) {
      if (SK.toast) SK.toast('🐗 동탁전은 준비 중입니다 — 곧 열립니다.');
      return;
    }
    load().then(function (ok) {
      if (!ok) {
        if (SK.toast) SK.toast('열전 데이터를 불러오지 못했습니다. 잠시 뒤 다시 여세요.');
        return;
      }
      refreshHeroes();
      var cur = document.querySelector('.screen.active');
      openedFrom = cur ? cur.id : null;
      /* v6.25 — 시나리오 화면에서 들어왔으면 뒤로 버튼도 '시나리오'로 맞춘다 */
      var backBtn = document.getElementById('dz-back');
      if (backBtn) {
        var fromSc = openedFrom === 'screen-scenario';
        backBtn.textContent = fromSc ? '← 4막' : '← 표지';
        backBtn.setAttribute('aria-label', fromSc ? '시나리오 화면으로 돌아가기' : '표지로 돌아가기');
      }
      isOpen = true;
      reveal();
      /* 들어올 때는 이어서 할 화의 시대부터 보여 준다 (전부 깼으면 마지막 화의 시대) */
      var nc = nextChapter();
      if (nc && nc.era) curEra = nc.era;
      render();
      SK.show('screen-dongzhuo');
      try { if (window.JojoBGM) JojoBGM.play('map'); } catch (e) { /* ignore */ }
    });
  }
  function close() {
    isOpen = false;
    /* v6.25 — 시나리오 화면 2막 카드에서 들어왔으면 그 화면으로 돌아간다 */
    if (openedFrom === 'screen-scenario' && document.getElementById('screen-scenario')) {
      openedFrom = null;
      SK.show('screen-scenario');
      return;
    }
    openedFrom = null;
    SK.show('screen-title');
  }
  function render() {
    if (!data) return;
    var ser = seriesInfo();
    /* v6.57 — 16화(동탁 객사)를 지나면 열전 이름이 《유장전》으로 바뀐다 */
    try {
      var head = document.querySelector('#screen-dongzhuo .sy-heading b');
      if (head) {
        var nc = nextChapter();
        var arc = (nc && Number(nc.no) >= ARC_SWITCH_NO);
        head.textContent = arc ? '🐗 동탁전' : '🐗 동탁전';
        /* v6.68 — '총 60화 대장정' 같은 내부 계획 문구는 관리자 모드에서만 적는다 */
        var sm = document.querySelector('#screen-dongzhuo .sy-heading small');
        if (sm) sm.textContent = arc ? '열전 · 동탁의 동생들, 익주를 잇다'
          : (adminOn() ? '열전 · 총 ' + ser.total + '화 대장정' : '열전 · 낙양결의에서 천하까지');
        var chSm = document.querySelector('#screen-dongzhuo [data-pane="chapters"] .sy-sec-h small');
        if (chSm) chSm.textContent = adminOn()
          ? '총 ' + ser.total + '화 · 전편 완결'
          : '1화부터 차례로';
        var roadH = document.querySelector('#screen-dongzhuo [data-pane="road"] .sy-sec-h');
        if (roadH) roadH.textContent = adminOn()
          ? '줄거리 · ' + ser.total + '화 대장정'
          : '줄거리 · 세 형제의 길';
      }
    } catch (e) { /* ignore */ }
    var badge = document.getElementById('dz-clear-badge');
    if (badge) {
      /* v6.24 — '10화로 끝'이 아니라 '1부 5 / 10' 으로 보이게 */
      /* v6.60 — 3부까지 구현되면 '제1~3부' (series.part3End) */
      /* v6.67 — 실제 공개 범위(ser.released)로 판단 — 관리자 선행분 때문에 배지가 앞서 나가지 않게 */
      /* v7.09 — 4부까지 구현되면 '제1~4부' (series.part4End) */
      var partTxt = (ser.part4End && ser.released >= ser.part4End) ? '제1~4부'
        : (ser.part3End && ser.released >= ser.part3End) ? '제1~3부'
          : (ser.released > ser.partEnd ? '제1~2부' : ser.part);
      /* v6.68 — 총 화수는 관리자 모드에서만 붙인다 */
      badge.textContent = partTxt + ' ' + clearCount() + '/' + ser.released
        + (adminOn() ? ' · 총 ' + ser.total + '화' : '');
      badge.title = adminOn()
        ? '열전 클리어 기록 — ' + ser.part + ' ' + clearCount() + ' / ' + ser.released
          + (ser.released < ser.implemented ? ' (관리자 선행 ' + ser.implemented + '화)' : '')
          + ' · 전체 ' + ser.total + '관문 중 ' + ser.remain + '관문 남음'
        : '열전 클리어 기록 — ' + partTxt + ' ' + clearCount() + ' / ' + ser.released + '화';
    }
    renderCoin();
    renderEra();
    renderFresh();
    renderGift();
    renderMap();
    renderDen();
    renderCast();
    renderChapters();
    renderRoad();
    renderDevBtn();
    renderTabs();
    var start = document.getElementById('dz-start');
    if (start) {
      /* 이어서 할 화: 아직 클리어하지 않은 첫 화 (없으면 마지막 화 다시) */
      var list = playableChapters();
      var next = nextChapter();
      start.hidden = !next;
      if (next) {
        var b = start.querySelector('b'), sm = start.querySelector('small');
        var allDone = list.every(function (c) { return clearedOf(c.id); });
        if (b) b.textContent = allDone ? '다시 출진' : (next.label + (clearedOf(next.id) ? ' 다시 출진' : ' 출진'));
        if (sm) sm.textContent = allDone ? (next.label + ' · ' + next.title) : next.title;
        start.dataset.ch = next.id;
      }
    }
  }
  function renderDevBtn() {
    var btn = document.getElementById('dz-dev');
    if (!btn) return;
    btn.hidden = !adminOn();
    btn.classList.toggle('on', devOpen);
    btn.textContent = devOpen ? '🔓 DEV 전체 열기 · 켜짐' : '🔓 DEV 전체 열기';
  }
  function renderCast() {
    var box = document.getElementById('dz-cast');
    if (!box) return;
    var order = members();
    box.innerHTML = order.map(function (id) {
      var c = data.cast[id];
      if (!c) return '';
      var h = heroById(id) || {};
      var st = c.stat || {};
      var bonus = treasureStats(rosterOf(id).treasures);
      var sk = (data.skills || {})[c.skills && c.skills[0]] || {};
      var lv = h.lv || c.lv || 1;
      var exp = h.exp || 0;
      var need = needExp(lv);
      var tre = heroTreasures(id);
      var treHtml = tre.length
        ? '<div class="sy-tre-row">' + tre.map(function (t) {
          return '<span class="sy-tre" title="' + esc(t.effect || '') + '">🎁 <b>' + esc(t.name) + '</b></span>';
        }).join('') + '</div>'
        : '<div class="sy-tre-row empty"><span class="sy-tre-none">아직 보물 없음</span></div>';
      var statTxt = function (base, add) {
        return (base || 0) + (add ? '<i class="sy-plus">+' + add + '</i>' : '');
      };
      /* v6.36 — 병력/명 대신 개인 체력·기력 */
      var hm = hpMpOf(id);
      return '<article class="sy-card" data-cast="' + id + '">'
        + '<div class="sy-face tf"><img src="' + SK.ptSrc(c.portrait) + '" alt="' + esc(c.name) + '"></div>'
        + '<div class="sy-card-body">'
        + '<div class="sy-card-top"><b>' + esc(c.name) + '</b><span class="sy-cls">' + esc(roleName(c)) + '</span><em class="sy-lv">Lv.' + lv + '</em></div>'
        + '<p class="sy-role">' + esc(c.role || '') + '</p>'
        + '<div class="sy-hp-row"><span class="sy-hp">HP <b>' + hm.hp + '</b></span><span class="sy-mp">MP <b>' + hm.mp + '</b></span></div>'
        + '<div class="sy-exp-row"><span class="sy-exp"><i style="width:' + Math.max(2, Math.min(100, Math.round(exp / need * 100))) + '%"></i></span><em>EXP ' + exp + ' / ' + need + '</em></div>'
        + '<div class="sy-stats">'
        + '<span>통솔 <b>' + statTxt(st.tong, bonus.tong) + '</b></span><span>무력 <b>' + statTxt(st.wu, bonus.wu) + '</b></span>'
        + '<span>지력 <b>' + statTxt(st.ji, bonus.ji) + '</b></span><span>정치 <b>' + statTxt(st.pol, bonus.pol) + '</b></span>'
        + '<span>매력 <b>' + statTxt(st.cha, bonus.cha) + '</b></span>'
        + '</div>'
        + '<p class="sy-pass"><em>고유 특기</em> 「' + esc((c.passive && c.passive.title) || '') + '」<span>' + esc((c.passive && c.passive.summary) || '') + '</span></p>'
        + (sk.name ? '<p class="sy-skill"><em>전용 책략</em> 「' + esc(sk.name) + '」<span>' + esc(sk.desc || '') + '</span></p>' : '')
        + treHtml
        + '</div></article>';
    }).join('');
  }
  function needExp(lv) { return SK.expNeed ? SK.expNeed(lv) : (100 + lv * 45); }
  function roleName(c) {
    var cls = (SK.CLASSES && SK.CLASSES[c.cls]) || null;
    return cls ? cls.name : (c.cls || '');
  }
  function renderChapters() {
    var box = document.getElementById('dz-chapters');
    if (!box) return;
    /* v6.57 — 60화 대장정을 한 번에 늘어놓지 않는다: 지금 출진할 수 있는 화 + 다음 묶음 5화까지만
       카드로 보여 주고, 그 뒤는 아래 '다음 이야기' 예고 카드가 맡는다(5화씩 순차 업데이트).
       v6.68 — 다음 묶음 미리보기 카드는 관리자 모드에만. 일반 유저는 공개된 화까지만 보고
       다음 이야기는 예고 카드 하나로만 만난다(16화 '동탁전이 유장전이 되는 밤' 스포 방지). */
    var aheadEnd = nextUnbuiltNo() + 4;
    var shown = (data.chapters || []).filter(function (c) {
      return !!c.stage || (adminOn() && (Number(c.no) || 0) <= aheadEnd);
    });
    var listHtml = shown.map(function (c) {
      var playable = !!c.stage;
      /* v6.37 — 제4부(16~20화)는 출시 전 일반 유저에게 잠금. 관리자 모드에서는 열린다 */
      var soon = playable && !chapterOpenToUser(c);
      var cleared = playable && clearedOf(c.id);
      var rec = cleared ? (readSave()[c.id] || {}) : null;
      var open = playable && !soon && (unlockedOf(c) || devOpen);
      var cls = 'sy-ch' + (playable ? '' : ' locked') + (cleared ? ' cleared' : '')
        + (playable && !open ? ' seq-lock' : '');
      /* v7.13 — 잠긴 화 스포일러 가림: 아직 열리지 않은 화(앞 화 미클리어)는 일반 유저에게
         제목·기믹·줄거리·클리어 보물·등용 장수를 숨기고 잠금 안내만 보여 준다.
         (사용자 제보: 엄백호전 잠긴 3화 이후의 제목·기믹·줄거리·보물·등용이 그대로 노출) */
      var masked = playable && !soon && !open && !cleared;   /* v7.33 — 관리자도 미클리어면 가린다 */
      var tag = cleared ? '<em class="sy-ch-clear">✔ 클리어' + (rec && rec.best ? ' · 최고 ' + rec.best + '턴' : '') + '</em>'
        : (soon ? '<em class="sy-ch-lock">🔒 업데이트 예정</em>'
          : (!playable ? '<em class="sy-ch-lock">준비 중</em>'
            : (open ? '<em class="sy-ch-ready">출진 가능</em>' : '<em class="sy-ch-lock">🔒 앞 화 클리어</em>')));
      var btn = '';
      if (playable && open) {
        btn = '<button type="button" class="sy-ch-go" data-ch="' + c.id + '">' + (cleared ? '🔁 다시 출진' : '⚔️ ' + c.label + ' 출진') + '</button>';
      } else if (soon) {
        btn = '<p class="sy-ch-note">다음 업데이트에서 열립니다. 지금까지의 기록·레벨·보물은 그대로 이어집니다.</p>';
      } else if (playable && !open) {
        /* v7.33 — 앞 화 미클리어 화로 건너뛰는 DEV 출진 버튼을 없앴다 (미클리어면 그냥 잠김) */
        btn = '<p class="sy-ch-note">🔒 잠김 — 이전 화를 클리어하면 열립니다.</p>';
      } else if (playable && !open) {
        btn = '<p class="sy-ch-note">앞 화를 먼저 클리어하면 열립니다.</p>';
      } else {
        /* v6.68 — '다음 묶음은 제16~20화' 같은 운영 문구는 관리자 모드에서만 */
        btn = adminOn()
          ? '<p class="sy-ch-note">5화씩 순차 업데이트 — 다음 묶음은 제' + (nextUnbuiltNo()) + '~' + aheadEnd + '화입니다.</p>'
          : '<p class="sy-ch-note">다음 이야기를 준비하고 있습니다. 기록·레벨·보물은 그대로 이어집니다.</p>';
      }
      var rw = c.reward || {};
      var rwTxt = (rw.treasure && treasureOf(rw.treasure))
        ? '<p class="sy-ch-reward">🎁 클리어 보물 「' + esc(treasureOf(rw.treasure).name) + '」 · ' + esc(treasureOf(rw.treasure).effect || '') + '</p>'
        : '';
      var era = eraOf(c.era);
      var rc = recruitOf(c.id);
      var rcCast = rc ? rc.cast : joinCastAfter(c.id);
      var recTxt = rcCast ? '<p class="sy-ch-recruit">🤝 등용 「' + esc(((data.cast || {})[rcCast] || {}).name || '') + '」 · '
        + esc(roleName((data.cast || {})[rcCast] || {})) + (joinedOf(rcCast) ? ' <em>합류</em>' : '') + '</p>' : '';
      var coinTxt = rw.coin ? '<span class="sy-ch-coin">💰 ' + (cleared ? '재출진 ' : '') + Math.round(rw.coin * (cleared ? 0.2 : 1)) + '</span>' : '';
      if (masked) {
        /* v7.33 — 잠긴 화는 정말 한 줄만 — 제목·연도·기믹·본문·보물·등용 전부 가린다 */
        return '<article class="' + cls + ' masked" data-ch="' + c.id + '">'
          + '<div class="sy-ch-top"><b class="sy-ch-title">🔒 ' + esc(c.label) + ' · 이전 화 클리어 후 공개</b></div>'
          + '</article>';
      }
      return '<article class="' + cls + '" data-ch="' + c.id + '">'
        + '<div class="sy-ch-top"><span class="sy-ch-label">' + esc(c.label) + '</span>'
        + '<b class="sy-ch-title">' + esc(c.title) + '</b>' + tag
        + '</div>'
        + '<p class="sy-ch-era">' + (era ? esc(era.year + ' · ' + era.title) : '') + coinTxt + '</p>'
        + '<p class="sy-ch-act">' + esc(c.act || '') + ' · ' + esc(c.where || '') + ' · ' + (c.turns ? c.turns + '턴' : '—') + '</p>'
        + (c.gimmick ? '<p class="sy-ch-gim">⚙ ' + esc(c.gimmick) + ((c.plans && c.plans.length) ? ' · 작전 ' + c.plans.length + '가지' : '') + '</p>' : '')
        + '<p class="sy-ch-teaser">' + esc(c.teaser || '') + '</p>'
        + rwTxt + recTxt
        + btn
        + '</article>';
    }).join('');
    /* 다음 묶음 예고 카드 — 관리자는 60화 전체 계획, 일반 유저는 다음 이야기 안내만 (v6.68) */
    var ser = seriesInfo();
    var nextHtml = !ser.remain ? '' : (adminOn()
      ? '<article class="sy-ch next-part" data-part="next" aria-label="다음 부 예고">'
        + '<div class="sy-ch-top"><span class="sy-ch-label soon">제' + ser.nextNo + '~' + ser.total + '화</span>'
        + '<b class="sy-ch-title">' + esc(ser.nextTitle) + '</b>'
        + '<em class="sy-ch-lock">🔒 ' + esc(ser.nextWhen) + '</em></div>'
        + '<p class="sy-ch-act">총 ' + ser.total + '화 중 ' + ser.implemented + '화 구현'
        + (ser.remain ? ' · 남은 ' + ser.remain + '화' : ' · 전편 완결') + '</p>'
        + (ser.nextDesc ? '<p class="sy-ch-teaser">' + esc(ser.nextDesc) + '</p>' : '')
        + partsRows(ser, 'sy-ch-nextlist')
        + '<p class="sy-ch-note">제' + ser.nextNo + '화부터 다음 업데이트에서 이어집니다. 여기까지의 기록·레벨·보물은 그대로 이어집니다.</p>'
        + '</article>'
      : '<article class="sy-ch next-part" data-part="next" aria-label="다음 이야기 예고">'
        + '<div class="sy-ch-top"><span class="sy-ch-label soon">다음 이야기</span>'
        + '<b class="sy-ch-title">' + esc(ser.nextTitle) + '</b>'
        + '<em class="sy-ch-lock">🔒 준비 중</em></div>'
        + '<p class="sy-ch-act">지금 ' + ser.released + '화까지 열려 있습니다</p>'
        + '<p class="sy-ch-note">제' + ser.nextNo + '화부터 이어집니다. 기록·레벨·보물은 그대로 이어집니다.</p>'
        + '</article>');
    box.innerHTML = listHtml + nextHtml;
    box.querySelectorAll('.sy-ch-go').forEach(function (b) {
      b.onclick = function (e) {
        if (e) e.stopPropagation();
        startChapter(b.dataset.ch, { fromList: true });
      };
    });
    box.querySelectorAll('.sy-ch').forEach(function (card) {
      if (!card.dataset.ch) return;   /* v6.24 — 2부 예고 카드는 눌러도 아무 일 없음 */
      card.onclick = function (e) {
        if (e && e.target && e.target.closest && e.target.closest('.sy-ch-go')) return;
        pickChapter(card.dataset.ch, { silent: true });
      };
    });
  }

  /* ═══ v7.33 — ⑤ 아직 도달하지 않은 구간 스포일러 가림 (사용자 지시 2026-12-17) ═══
     · 화 목록: 미클리어 잠긴 화는 제목·연도·기믹·본문·보물·등용 장수를 모두 가리고
       '🔒 제N화 · 이전 화 클리어 후 공개' 한 줄만 남긴다 — 관리자(?admin=1)도 미클리어면 같다.
     · 시대 연표·줄거리: 도달하지 않은 막(부·장)의 제목·연도·부제는 '🔒 제N막 · 미개방'.
     · 지도: 미개방 거점 핀의 이름도 가린다. */
  function lockTag(txt) {
    var m = String(txt || '').match(/제\s*\d+\s*(?:막|부|장)/);
    return m ? m[0].replace(/\s+/g, '') : '';
  }
  function firstUnclearedNo() {
    var list = (data && data.chapters) || [];
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (!c || !c.stage) continue;
      if (!clearedOf(c.id)) return Number(c.no) || (i + 1);
    }
    return 9999;
  }
  function eraReached(e) {
    if (!e) return true;
    var chs = ((data && data.chapters) || []).filter(function (c) { return c && c.stage && c.era === e.id; });
    if (!chs.length) return true;
    var lim = firstUnclearedNo();
    return chs.some(function (c) { return clearedOf(c.id) || (Number(c.no) || 0) <= lim; });
  }
  function roadReached(r) {
    var txt = String((r && r.title) || '') + ' ' + String((r && r.note) || '');
    var m = txt.match(/(\d+)\s*~\s*\d+\s*화/);
    if (!m) return true;
    return Number(m[1]) <= firstUnclearedNo();
  }
  function lockLine(tag) { return '🔒 ' + (tag || '다음 이야기') + ' · 미개방'; }

  function renderRoad() {
    var box = document.getElementById('dz-road');
    if (!box) return;
    var ser = seriesInfo();
    /* v6.68 — 일반 유저에게는 공개된 부까지만 적는다(16화 '동탁 객사 → 유장전' 같은 앞날 스포 방지).
       관리자 모드는 12부 전체와 세계관 항목까지 그대로 본다. */
    var openParts = Math.max(1, Math.ceil(ser.released / 5));
    var rows = (data.roadmap || []).filter(function (r, i) {
      if (adminOn()) return true;
      var m = /^제(\d+)부/.exec(String(r.title || ''));
      if (!m) return i === (data.roadmap || []).length - 1;   /* 마지막 세계관 항목만 따로 남긴다 */
      return Number(m[1]) <= openParts;
    });
    /* v7.33 — 도달하지 않은 부·막은 제목·연도를 가리고 '🔒 제N부 · 미개방'만 */
    rows = rows.slice();
    var html = rows.map(function (r, i) {
      if (!roadReached(r)) {
        return '<li class="sy-rd-lock"><span class="sy-rd-n">🔒</span><div><b>'
          + esc(lockTag(r.title) ? lockTag(r.title) + ' · 미개방' : '다음 이야기 · 미개방') + '</b><small>이전 부를 클리어하면 열립니다</small></div></li>';
      }
      return '<li><span class="sy-rd-n">' + (i + 1) + '</span><div><b>' + esc(r.title) + '</b><small>' + esc(r.note) + '</small></div></li>';
    }).join('');
    if (!adminOn()) {
      html += '<li><span class="sy-rd-n">…</span><div><b>다음 이야기</b>'
        + '<small>지금은 제' + openParts + '부까지 열려 있습니다. 다음 이야기도 곧 이어집니다.</small></div></li>';
    }
    box.innerHTML = html;
  }


  /* ═══════════════════ v6.19 — 조조전식 대기실 ═══════════════════ */

  function renderCoin() {
    var el = document.getElementById('dz-coin');
    if (el) el.innerHTML = '💰 <b>' + coinOf() + '</b>';
  }

  /* ── ① 시대 연표 배너 ───────────────────────────────────── */
  function renderEra() {
    var box = document.getElementById('dz-era');
    if (!box) return;
    var list = (data && data.eras) || [];
    var era = eraOf(curEra) || list[0];
    if (!era) { box.innerHTML = ''; return; }
    var chips = list.map(function (e) {
      /* v7.33 — 도달하지 않은 막은 연도·제목을 가리고 '🔒 제N막 · 미개방'만 */
      var locked = !eraReached(e) || (!adminOn() && isLockedEra(e.id));
      if (locked) {
        return '<button type="button" class="sy-era-chip lock' + (e.id === era.id ? ' on' : '') + '" data-era="' + e.id + '">'
          + '<em>' + esc(lockLine(lockTag(e.act) || lockTag(e.label))) + '</em></button>';
      }
      return '<button type="button" class="sy-era-chip' + (e.id === era.id ? ' on' : '') + '" data-era="' + e.id + '">'
        + '<em>' + esc(e.act) + '</em><span>' + esc(e.year.replace('서기 ', '')) + ' · ' + esc(e.title) + '</span></button>';
    }).join('');
    /* v7.33 — 지금 고른 막이 아직 도달하지 않은 막이면 제목·연도·부제를 가린다 */
    var eraLocked = !eraReached(era);
    box.innerHTML = '<div class="sy-era-card' + (eraLocked ? ' lock' : '') + '" data-era="' + era.id + '">'
      + '<span class="sy-era-seal" aria-hidden="true">' + (eraLocked ? '🔒' : esc(era.seal)) + '</span>'
      + '<div class="sy-era-main">'
      + (eraLocked
        ? '<em class="sy-era-act">' + esc(lockLine(lockTag(era.act) || lockTag(era.label))) + '</em>'
          + '<p class="sy-era-sub">이전 막을 클리어하면 열립니다.</p>'
        : '<em class="sy-era-act">' + esc(era.label) + '</em>'
          + '<p class="sy-era-line"><b class="sy-era-year">' + esc(era.year) + '</b><strong class="sy-era-title">' + esc(era.title) + '</strong></p>'
          + '<p class="sy-era-sub">' + esc(era.sub) + '</p>')
      + '</div>'
      + (eraLocked ? '' : '<button type="button" class="sy-era-more" data-era="' + era.id + '">연대기<br>▸</button>')
      + '</div>'
      + '<div class="sy-era-chips" role="tablist" aria-label="시대 연표">' + chips + '</div>';
    box.querySelectorAll('.sy-era-chip').forEach(function (b) {
      b.onclick = function () {
        curEra = b.dataset.era;
        renderEra(); renderMap();
        if (SK.sfx) SK.sfx.play('tap');
      };
    });
    var more = box.querySelector('.sy-era-more');
    if (more) more.onclick = function () { showEraCutin(eraOf(curEra) || era, true); };
  }

  /* ── v6.20 — 구버전 기록 안내 ───────────────────────────── */
  function renderFresh() {
    var box = document.getElementById('dz-fresh');
    if (!box) return;
    box.hidden = !freshAdvice();
  }
  function confirmFresh() {
    var m = SK.modal({
      kicker: '새 캠페인', title: '1화부터 새로 시작할까요?',
      body: '<p class="modal-p">화 클리어 기록·장수 레벨·등용·편성이 초기화되고, 1화부터 새 전장으로 다시 플레이합니다. <b>군자금은 그대로 남습니다.</b></p>',
      actions: [
        { label: '🔄 새 캠페인 시작', primary: true, onClick: function () { startFresh(); } },
        { label: '취소', ghost: true },
      ],
    });
    return m;
  }

  /* ── ② 천하 지도 + 거점 핀 ──────────────────────────────── */
  function renderMap() {
    var box = document.getElementById('dz-pins');
    var svg = document.getElementById('dz-map-route');
    if (!box || !data || !data.map) return;
    var allPins = data.map.pins || [];
    var next = nextChapter();
    /* v6.37 — 20개 핀을 한 지도에 다 얹으면 겹치므로 지금 시대(막)의 핀만 그린다.
       시대 칩을 누르면 그 막의 거점·행군 경로로 바뀐다. */
    var pins = allPins.filter(function (p) { var ch = chapterOf(p.ch); return ch && ch.era === curEra; });
    if (!pins.length) pins = allPins;
    var lastClearedIdx = -1;
    pins.forEach(function (p, i) { if (clearedOf(p.ch)) lastClearedIdx = Math.max(lastClearedIdx, i); });
    /* 지도 위 행군 경로 — 지나온 구간은 금빛, 남은 구간은 흐린 점선 */
    if (svg) {
      var pts = pins.map(function (q) { return q.x + ',' + q.y; }).join(' ');
      var donePts = pins.slice(0, Math.max(1, lastClearedIdx + 1)).map(function (q) { return q.x + ',' + q.y; }).join(' ');
      svg.innerHTML = '<polyline class="sy-rt-base" points="' + pts + '" vector-effect="non-scaling-stroke"></polyline>'
        + '<polyline class="sy-rt-done" points="' + donePts + '" vector-effect="non-scaling-stroke"></polyline>';
    }
    box.innerHTML = pins.map(function (p, i) {
      var ch = chapterOf(p.ch);
      var cleared = clearedOf(p.ch);
      var isNow = !!(next && next.id === p.ch) && !cleared;
      var open = (unlockedOf(ch) || devOpen) && chapterOpenToUser(ch);
      var cls = 'sy-pin' + (cleared ? ' cleared' : '') + (open ? '' : ' lock') + (isNow ? ' now' : '');
      return '<button type="button" class="' + cls + '" data-ch="' + p.ch + '" style="left:' + p.x + '%;top:' + p.y + '%" '
        + 'aria-label="' + (open ? esc((ch ? ch.label + ' ' : '') + p.name) : '🔒 미개방 거점') + '">'
        + '<span class="sy-pin-dot">' + (cleared ? '✔' : (open ? (ch ? ch.no : i + 1) : '🔒')) + '</span>'
        + '<span class="sy-pin-lab">' + (open ? '<b>' + esc(p.name) + '</b><i>' + esc(p.sub) + '</i>' : '<b>🔒</b><i>미개방</i>') + '</span>'
        + '</button>';
    }).join('');
    box.querySelectorAll('.sy-pin').forEach(function (b) {
      b.onclick = function () { pickChapter(b.dataset.ch); };
    });
    var lab = document.getElementById('dz-map-label');
    var note = document.getElementById('dz-map-note');
    if (lab) lab.textContent = data.map.label || '중원 · 천하';
    if (note) note.textContent = data.map.note || '';
    var art = document.getElementById('dz-map-art');
    if (art && data.map.art) art.src = data.map.art;
  }

  function flashPin(chId) {
    var box = document.getElementById('dz-pins');
    if (!box) return;
    var pin = box.querySelector('.sy-pin[data-ch="' + chId + '"]');
    if (!pin) return;
    pin.classList.add('flash', 'sel');
    setTimeout(function () { pin.classList.remove('flash'); }, 1300);
    box.querySelectorAll('.sy-pin.sel').forEach(function (p) { if (p !== pin) p.classList.remove('sel'); });
    curEra = (chapterOf(chId) || {}).era || curEra;
    var lab = document.getElementById('dz-map-note');
    var pinData = (data.map.pins || []).filter(function (p) { return p.ch === chId; })[0];
    var ch = chapterOf(chId);
    if (lab && ch) {
      /* v7.33 — 미개방 거점은 이름·장소를 지도 아래 줄에도 적지 않는다 */
      var openNow = (unlockedOf(ch) || devOpen) && chapterOpenToUser(ch);
      lab.textContent = openNow
        ? ((pinData ? pinData.name + ' · ' : '') + ch.where + ' · ' + (ch.turns || 15) + '턴')
        : '🔒 미개방 거점 — 이전 화를 클리어하면 열립니다';
    }
  }

  /* ── ③ 거점 무대 (동료 SD 도열 + 상인) ─────────
     1~4화는 낙양(매화나무 아래 막사), 5화를 깨면 평원 관아 대청으로 바뀐다. */
  function denScene() {
    var den = (data && data.den) || {};
    var hall = den.hall || null;
    var on = !!(hall && clearedOf(hall.switchAfter || 'dz_05'));
    return {
      on: on,
      art: on ? hall.art : den.art,
      tag: on ? (hall.tag || '평원 관아') : '낙양',
      label: on ? (hall.label || '평원 관아 · 대청') : (den.label || '탁군 · 매화나무 아래'),
      note: on ? (hall.note || den.note) : den.note,
      merchant: den.merchant || {},
    };
  }
  function renderDen() {
    var stage = document.getElementById('dz-den-stage');
    if (!stage || !data || !data.den) return;
    var sc = denScene();
    var denEl = document.getElementById('dz-den');
    if (denEl) denEl.classList.toggle('hall', sc.on);
    var art = document.getElementById('dz-den-art');
    if (art && sc.art) art.src = sc.art;
    var tag = document.getElementById('dz-den-tag-label');
    if (tag) tag.textContent = sc.tag;
    var lab = document.getElementById('dz-den-label');
    if (lab) lab.textContent = sc.label;
    var note = document.getElementById('dz-den-note');
    if (note) note.textContent = sc.note;
    var all = members();
    var n = all.length;
    /* v6.37 — 제2부까지 다 합류하면 17인. 390px 무대에 17기를 세우면 이름표가 겹치므로
       무대에는 9기 + '＋N명 더' 자리만 세우고, 나머지는 장수 탭에서 본다. */
    var MAX_SCENE = 10;
    var ids = n > MAX_SCENE ? all.slice(0, MAX_SCENE - 1) : all;
    var moreN = n - ids.length;
    var cn = document.getElementById('dz-den-n');
    if (cn) cn.textContent = n + '인';
    var castN = document.getElementById('dz-cast-n');
    if (castN) castN.textContent = String(n);
    /* 도열: 합류 순서대로. 4인 이상이면 두 줄, v6.37 12인 이상(제2부)이면 세 줄로
       단체사진처럼 겹쳐 선다 — 가로로 넘치지 않게 줄 수를 하나 더 쓴다. */
    var front = [], mid = [], back = [];
    ids.forEach(function (id, i) { (i % 2 === 0 ? front : back).push(id); });
    var twoRow = ids.length >= 4;
    var threeRow = ids.length >= 12;
    if (threeRow) {
      front = []; mid = []; back = [];
      ids.forEach(function (id, i) { (i % 3 === 0 ? front : (i % 3 === 1 ? mid : back)).push(id); });
    }
    /* v6.21 — 10인까지 두 줄로 넘치지 않게 (8인 이상은 한 칸 더 작게)
       v6.37 — 무대에 서는 인원(ids)을 기준으로 크기를 정한다 */
    var m = ids.length;
    var size = m <= 3 ? 98 : (m <= 5 ? 84 : (m <= 7 ? 74 : 60));
    if (threeRow) size = 46;
    /* 한 줄에 사람이 적으면 가운데로 모으고(간격 최대 24%), 뒷줄은 반 칸 비켜 세운다 */
    function spread(j, k, lo, hi, shift) {
      var c0 = (lo + hi) / 2 + (shift || 0);
      if (k <= 1) return c0;
      var span = Math.min(hi - lo, 24 * (k - 1));
      return c0 - span / 2 + span * (j / (k - 1));
    }
    function sdBtn(id, j, k, lo, hi, bottom, sz, z, isBack) {
      var h = heroById(id) || {};
      var c = (data.cast || {})[id] || {};
      var x = spread(j, k, lo, hi, isBack ? 5 : 0);
      var tagLv = (k >= 5 && sz < 70) ? '' : '<i>Lv.' + (h.lv || 1) + '</i>';
      return '<button type="button" class="sy-sd' + (id === 'dongzhuo' ? ' lord' : '') + (isBack ? ' back' : '') + '" data-cast="' + id + '" '
        + 'style="left:' + x.toFixed(2) + '%;bottom:' + bottom + 'px;z-index:' + z + ';width:' + sz + 'px" '
        + 'aria-label="' + esc(h.name || id) + ' 상세">'
        /* v7.09 — cast.unit 이 없으면 병과 기본 SD(job_*.webp)를 쓴다.
           예전엔 병과 키를 ptSrc 에 넣어 assets/portraits/v2/gen_bobyung.webp 404 가 났다. */
        + '<img src="' + SK.unitSrc(c.unit || c.cls || 'sword') + '" alt="">'
        + '<span class="sy-sd-tag"><b>' + esc(h.name || id) + '</b>' + tagLv + '</span>'
        + '</button>';
    }
    var sdHtml = '';
    if (!twoRow) {
      sdHtml += ids.map(function (id, j) { return sdBtn(id, j, ids.length, 26, 56, 30, size, 30 + j, false); }).join('');
    } else if (threeRow) {
      sdHtml += back.map(function (id, j) { return sdBtn(id, j, back.length, 10, 78, 98, Math.round(size * 0.88), 8 + j, true); }).join('');
      sdHtml += mid.map(function (id, j) { return sdBtn(id, j, mid.length, 9, 79, 57, Math.round(size * 0.94), 20 + j, true); }).join('');
      sdHtml += front.map(function (id, j) { return sdBtn(id, j, front.length, 8, 80, 18, size, 40 + j, false); }).join('');
    } else {
      sdHtml += back.map(function (id, j) { return sdBtn(id, j, back.length, 10, 70, 96, Math.round(size * 0.82), 10 + j, true); }).join('');
      sdHtml += front.map(function (id, j) { return sdBtn(id, j, front.length, 8, 74, 52, size, 30 + j, false); }).join('');
    }
    /* 아직 등용하지 않은 동료 자리 — 앞으로 늘어날 자리를 점선으로 보여 준다 */
    var waiting = CAST_ORDER.filter(function (id) { return data.cast[id] && !joinedOf(id); });
    var slotHtml = waiting.length
      ? '<span class="sy-sd-empty" style="left:9%;bottom:40px" aria-hidden="true"><b>＋</b><i>' + waiting.length + '명<br>등용 대기</i></span>'
      : '';
    /* 합류 인원이 무대에 다 서지 못할 때 — 오른쪽 위 작은 칩 (누르면 장수 탭) */
    var moreHtml = moreN
      ? '<button type="button" class="sy-sd-more" id="sy-more-cast" aria-label="합류한 장수 ' + moreN + '명 더 보기"><b>＋' + moreN + '명</b><i>장수 탭</i></button>'
      : '';
    var mch = data.den.merchant || {};
    var mchHtml = '<button type="button" class="sy-mch" id="sy-merchant" aria-label="' + esc(mch.title || '행상') + ' 상점 열기">'
      + '<span class="sy-mch-sign">상인</span>'
      + '<img src="' + (mch.art || 'assets/story/yubi/merchant.webp') + '" alt="">'
      + '<span class="sy-mch-tag"><b>' + esc(mch.name || '행상') + '</b><i>상점</i></span>'
      + '</button>';
    stage.innerHTML = slotHtml + sdHtml + moreHtml + mchHtml;
    stage.querySelectorAll('.sy-sd').forEach(function (b) {
      b.onclick = function () { openHero(b.dataset.cast); };
    });
    var more = document.getElementById('sy-more-cast');
    if (more) more.onclick = function () { setTab('cast'); };
    /* v7.09 — 단추는 id="sy-merchant" 로 그리는데 여기서는 dz-merchant 를 찾아, 줄거리 탭에서
       상인을 눌러도 아무 일이 없었다(죽은 단추). 그린 그대로의 id 로 연결하고 클래스로도 한 번 더 잡는다. */
    var mb = document.getElementById('sy-merchant') || stage.querySelector('.sy-mch');
    if (mb) mb.onclick = function () { openShop(); };
  }

  /* ── 탭 ────────────────────────────────────────────────── */
  function renderTabs() {
    var nav = document.getElementById('dz-tabs');
    if (!nav) return;
    nav.querySelectorAll('button[data-tab]').forEach(function (b) {
      b.classList.toggle('on', b.dataset.tab === curTab);
      b.onclick = function () { setTab(b.dataset.tab); };
    });
    document.querySelectorAll('#screen-dongzhuo .sy-pane').forEach(function (p) {
      p.hidden = p.dataset.pane !== curTab;
    });
  }
  function setTab(name) {
    curTab = name || 'chapters';
    renderTabs();
    var sc = document.getElementById('dz-scroll');
    if (sc) {
      var nav = document.getElementById('dz-tabs');
      if (nav) sc.scrollTop = Math.max(0, nav.offsetTop - 8);
    }
  }

  /* ── 시대 연대기 컷인 ──────────────────────────────────── */
  var eraCutin = null;   // { era, done }
  function showEraCutin(era, force, done) {
    if (!era) { if (done) done(); return; }
    var back = typeof force === 'function' ? force : null;
    var cb = typeof done === 'function' ? done : back;
    if (!force || force === true) { /* 그대로 연다 */ }
    var box = document.getElementById('dz-eracut');
    if (!box) { if (cb) cb(); return; }
    var art = document.getElementById('dz-eracut-art');
    if (art) art.style.backgroundImage = 'url("assets/story/yan/era_scroll.webp")';
    var seal = document.getElementById('dz-eracut-seal');
    var kick = document.getElementById('dz-eracut-kicker');
    var year = document.getElementById('dz-eracut-year');
    var title = document.getElementById('dz-eracut-title');
    var line = document.getElementById('dz-eracut-line');
    var hint = document.getElementById('dz-eracut-hint');
    if (seal) seal.textContent = era.seal || '사';
    var rec = recruitOf((nextChapter() || {}).id);
    if (kick) kick.textContent = era.label + ' · 시대 연표';
    if (year) year.textContent = era.year;
    if (title) title.textContent = era.title;
    if (line) line.textContent = (era.lines || [])[0] || era.sub || '';
    if (hint) hint.textContent = '눌러서 계속 ▸';
    eraCutin = { era: era, done: cb || null };
    eraShown[era.id] = true;
    box.hidden = false;
    box.setAttribute('aria-hidden', 'false');
    box.classList.remove('out');
    /* 두 번째 문장은 잠시 뒤에 이어 붙인다 (연대기 낭독 느낌) */
    var lines = era.lines || [];
    if (cutinTimer) { clearTimeout(cutinTimer); cutinTimer = null; }
    var t2 = setTimeout(function () {
      if (!eraCutin || line == null) return;
      if (lines[1]) line.textContent = lines[1];
    }, 1400);
    var t3 = setTimeout(function () {
      if (!eraCutin) return;
      if (lines[2]) line.textContent = lines[2];
    }, 2800);
    cutinTimer = setTimeout(function () { closeEraCutin(); }, 4600);
    box._t2 = t2; box._t3 = t3;
    if (SK.sfx) { try { SK.sfx.play('drum'); } catch (e) { /* ignore */ } }
  }
  function closeEraCutin() {
    var box = document.getElementById('dz-eracut');
    if (!box || box.hidden) return;
    if (cutinTimer) { clearTimeout(cutinTimer); cutinTimer = null; }
    if (box._t2) clearTimeout(box._t2);
    if (box._t3) clearTimeout(box._t3);
    box.classList.add('out');
    var it = eraCutin; eraCutin = null;
    setTimeout(function () {
      box.hidden = true;
      box.classList.remove('out');
      box.setAttribute('aria-hidden', 'true');
    }, 260);
    if (it && it.done) setTimeout(it.done, 200);
  }

  /* ── 화 고르기: 핀 반짝 → (연대기) → 브리핑 ─────────────────── */
  function pickChapter(chId, opt) {
    var ch = chapterOf(chId);
    if (!ch) return;
    curEra = ch.era || curEra;
    renderEra();
    flashPin(chId);
    if (!ch.stage) { if (SK.toast) SK.toast('제' + ((ch.no || 0) + 1) + '화는 다음 업데이트에서 이어집니다.'); return; }
    if (!chapterOpenToUser(ch)) {
      if (SK.toast) SK.toast('🔒 제4부(16~20화)는 다음 업데이트에서 열립니다 — 제1~3부의 기록은 그대로 이어집니다.');
      return;
    }
    if (!unlockedOf(ch) && !devOpen) { if (SK.toast) SK.toast('앞 화를 먼저 클리어하면 열립니다.'); return; }
    startChapter(chId, { fromMap: true, silent: opt && opt.silent });
  }

  /* ── 장수 상세 (능력치·특기·전용 책략·레벨·보물 관리) ────────── */
  function openHero(castId) {
    if (!data) return;
    var c = (data.cast || {})[castId];
    if (!c) return;
    var h = heroById(castId);
    if (!h) return;
    var ro = rosterOf(castId);
    var bonus = treasureStats(ro.treasures);
    var sk = (data.skills || {})[(c.skills || [])[0]] || {};
    var need = needExp(h.lv);
    var maxT = maxTreasure();
    var eq = heroTreasures(castId);
    var eqHtml = eq.length ? eq.map(function (t) {
      return '<li class="sy-hi-tre"><span class="sy-hi-tre-n">' + (t.type === '상점 장비' ? '🗡' : '🎁') + ' <b>' + esc(t.name) + '</b><i>' + esc(t.effect || '') + '</i></span>'
        + '<button type="button" class="sy-hi-btn off" data-unequip="' + t.id + '">해제</button></li>';
    }).join('') : '<li class="sy-hi-none">아직 낀 보물이 없습니다.</li>';
    var bag = bagList().filter(function (b) { return b.item && (b.item.kind === 'gear' || b.item.type); });
    var bagHtml = bag.length ? bag.map(function (b) {
      var it = b.item;
      return '<li class="sy-hi-tre"><span class="sy-hi-tre-n">🗡 <b>' + esc(it.name) + '</b><i>' + esc(it.effect || '') + '</i></span>'
        + '<button type="button" class="sy-hi-btn" data-equip="' + b.id + '">장착 ×' + b.count + '</button></li>';
    }).join('') : '<li class="sy-hi-none">보관함이 비었습니다. 이유에게서 사세요.</li>';
    var statOf = function (label, base, add) {
      return '<span>' + label + ' <b>' + (base || 0) + '</b>' + (add ? '<i class="sy-plus">+' + add + '</i>' : '') + '</span>';
    };
    var html = '<div class="sy-hi">'
      + '<div class="sy-hi-top">'
      + '<span class="sy-hi-face tf"><img src="' + SK.ptSrc(c.portrait) + '" alt="' + esc(c.name) + '"></span>'
      + '<div class="sy-hi-id"><p class="sy-hi-name">' + esc(c.name) + '<em>' + esc(roleName(c)) + '</em></p>'
      + '<p class="sy-hi-role">' + esc(c.role || '') + '</p>'
      + '<p class="sy-hi-lv">Lv.' + h.lv + ' · EXP ' + h.exp + ' / ' + need + '<span>출진 ' + (ro.clears || 0) + '회</span></p>'
      + '</div></div>'
      + (function () { var hm = hpMpOf(castId); return '<div class="sy-hi-hp"><span class="sy-hp">HP <b>' + hm.hp + '</b></span><span class="sy-mp">MP <b>' + hm.mp + '</b></span></div>'; })()
      + '<div class="sy-hi-stats">' + statOf('통솔', c.stat && c.stat.tong, bonus.tong) + statOf('무력', c.stat && c.stat.wu, bonus.wu)
      + statOf('지력', c.stat && c.stat.ji, bonus.ji) + statOf('정치', c.stat && c.stat.pol, bonus.pol) + statOf('매력', c.stat && c.stat.cha, bonus.cha) + '</div>'
      + '<p class="sy-hi-pass"><em>고유 특기</em>「' + esc((c.passive && c.passive.title) || '') + '」<span>' + esc((c.passive && c.passive.summary) || '') + '</span></p>'
      + (sk.name ? '<p class="sy-hi-skill"><em>전용 책략</em>「' + esc(sk.name) + '」<span>' + esc(sk.desc || '') + '</span></p>' : '')
      + '<div class="sy-hi-sec"><h4>낀 보물 · 장비 <small>' + eq.length + ' / ' + maxT + '</small></h4><ul>' + eqHtml + '</ul></div>'
      + '<div class="sy-hi-sec"><h4>보관함에서 장착 <small>장비는 한 명당 ' + maxT + '개까지</small></h4><ul>' + bagHtml + '</ul></div>'
      + '</div>';
    var m = SK.modal({
      kicker: '서량 식구 · ' + roleName(c), title: c.name + ' 상세', wide: true, body: html,
      scrollHint: true,
      actions: [{ label: '닫기', ghost: true }],
    });
    var root = m && m.el;
    if (!root) return;
    root.querySelectorAll('[data-equip]').forEach(function (b) {
      b.onclick = function () { equipItem(castId, b.dataset.equip); if (m.close) m.close(); openHero(castId); };
    });
    root.querySelectorAll('[data-unequip]').forEach(function (b) {
      b.onclick = function () { unequipItem(castId, b.dataset.unequip); if (m.close) m.close(); openHero(castId); };
    });
  }

  function equipItem(castId, itemId) {
    var ro = rosterOf(castId);
    if (ro.treasures.length >= maxTreasure()) { if (SK.toast) SK.toast('보물은 한 명당 ' + maxTreasure() + '개까지 낄 수 있습니다. 먼저 하나를 해제하세요.'); return false; }
    if (bagCount(itemId) <= 0) { if (SK.toast) SK.toast('보관함에 없는 물건입니다.'); return false; }
    bagAdd(itemId, -1);
    setRoster(castId, { treasures: ro.treasures.concat([itemId]) });
    refreshHeroes(); renderDen(); renderCast();
    var nm = ((shopItem(itemId) || treasureOf(itemId) || {}).name) || itemId;
    if (SK.toast) SK.toast('🗡 ' + nm + ' — ' + (((data.cast || {})[castId] || {}).name || '') + '에게 장착했습니다');
    return true;
  }
  function unequipItem(castId, itemId) {
    var ro = rosterOf(castId);
    var i = ro.treasures.indexOf(itemId);
    if (i < 0) return false;
    var list = ro.treasures.slice(); list.splice(i, 1);
    setRoster(castId, { treasures: list });
    bagAdd(itemId, 1);
    refreshHeroes(); renderDen(); renderCast();
    var nm = ((shopItem(itemId) || treasureOf(itemId) || {}).name) || itemId;
    if (SK.toast) SK.toast('🎒 ' + nm + ' — 보관함으로 옮겼습니다');
    return true;
  }

  /* ── 낙양 상인(이유) 상점 ───────────────────────────────── */
  /* v6.21 — 상점 상단에 '지금 살 수 있는 장비 / 다음 장비까지 남은 군자금' 을 적고,
     각 장비 줄에 [구매 가능!] 배지와 추천 표시를 붙인다(상점 들를 재미). */
  function shopTipHtml(items, coin) {
    var gears = items.filter(function (it) { return it.kind === 'gear'; });
    var can = gears.filter(function (it) { return coin >= it.price; });
    var next = gears.filter(function (it) { return coin < it.price; })
      .sort(function (a, b) { return a.price - b.price; })[0];
    var best = can.sort(function (a, b) { return b.price - a.price; })[0];
    var left = next ? Math.max(0, next.price - coin) : 0;
    /* v6.24a(버그 4) — 살 수 있는 장비가 없을 때 원인을 맞춰 적는다.
       예전엔 군자금이 0이어도 "화를 하나 더 깨면 열립니다"라고 해서 오해를 샀다. */
    var line = best
      ? '🛒 지금 살 수 있는 최고 장비 <b>「' + esc(best.name) + '」</b>'
      : (gears.length
        ? (coin <= 0
          ? '🛒 군자금이 없습니다 — 전투로 코인을 모으면 살 수 있습니다'
          : '🛒 군자금이 모자랍니다 — 전투로 코인을 더 모으면 살 수 있습니다')
        : '🛒 아직 살 수 있는 장비가 없습니다 — 화를 하나 더 깨면 열립니다');
    var line2 = next ? '다음 장비 <b>「' + esc(next.name) + '」</b>까지 <b>' + left + '</b>' : '모든 장비를 살 수 있습니다';
    return '<div class="sy-shop-tip"><p>' + line + '</p><p>' + line2 + (can.length ? ' · 구매 가능 <b>' + can.length + '</b>종' : '') + '</p></div>';
  }
  function shopHtml() {
    var mch = (data.den && data.den.merchant) || {};
    var items = shopItems();
    var coin = coinOf();
    var gears = items.filter(function (it) { return it.kind === 'gear'; });
    var affordable = gears.filter(function (it) { return coin >= it.price; });
    var recId = affordable.sort(function (a, b) { return b.price - a.price; })[0];
    recId = recId ? recId.id : null;
    var rows = items.map(function (it) {
      var owned = bagCount(it.id);
      var cap = it.kind === 'consumable' ? Math.max(0, Math.min(3, Number(it.max) || 3) - owned) : 99;
      var can = coin >= it.price && cap > 0;
      var badge = can
        ? '<em class="sy-shop-badge">구매 가능!</em>'
        : (cap <= 0 ? '<em class="sy-shop-badge max">최대 보유</em>' : '<em class="sy-shop-badge lack">' + Math.max(0, it.price - coin) + ' 부족</em>');
      return '<li class="sy-shop-row' + (can ? '' : ' off') + (it.id === recId ? ' rec' : '') + '">'
        + '<span class="sy-shop-ic" aria-hidden="true">' + esc(it.icon || '📦') + '</span>'
        + '<span class="sy-shop-tx"><b>' + esc(it.name) + (it.id === recId ? ' <i class="sy-shop-rec">추천</i>' : '') + '</b>'
        + '<em>' + (it.kind === 'consumable' ? '회복·보급 · 1출진 최대 ' + Math.min(3, Number(it.max) || 3) + '개' : '장비') + (it.grade ? ' · ' + esc(it.grade) : '')
        + (owned ? ' · 보유 ' + owned : '') + '</em>'
        + '<i>' + esc(it.desc || it.effect || '') + '</i>' + badge + '</span>'
        + '<button type="button" class="sy-shop-buy" data-buy="' + it.id + '"' + (can ? '' : ' disabled') + '>💰 ' + it.price + '</button>'
        + '</li>';
    }).join('');
    var bag = bagList();
    var sellRows = bag.length ? bag.map(function (b) {
      var it = b.item;
      var price = Math.max(1, Math.floor((Number(it.price) || 60) * Number((data.shop || {}).sell_ratio || 0.5)));
      return '<li class="sy-shop-row sell"><span class="sy-shop-ic">📦</span>'
        + '<span class="sy-shop-tx"><b>' + esc(it.name) + '</b><em>보유 ' + b.count + '</em><i>' + esc(it.effect || '') + '</i></span>'
        + '<button type="button" class="sy-shop-sell" data-sell="' + b.id + '">팔기 +' + price + '</button></li>';
    }).join('') : '<li class="sy-shop-none">보관함이 비었습니다.</li>';
    return '<div class="sy-shop">'
      + '<div class="sy-shop-head">'
      + '<img class="sy-shop-face" src="' + (mch.art || 'assets/story/yubi/merchant.webp') + '" alt="">'
      + '<div class="sy-shop-hi"><b>' + esc(mch.name || '이유') + '</b><em>' + esc(mch.title || '행상') + '</em>'
      + '<p>' + esc(mch.greet || '') + '</p></div>'
      + '<span class="sy-shop-coin">💰 <b>' + coin + '</b></span>'
      + '</div>'
      + shopTipHtml(items, coin)
      + '<ul class="sy-shop-list">' + rows + '</ul>'
      + '<div class="sy-shop-sec"><h4>보관함 · 팔기</h4><ul class="sy-shop-list">' + sellRows + '</ul></div>'
      + '</div>';
  }
  function openShop() {
    if (!data) return;
    var m = SK.modal({
      kicker: '행상 이유 · 열전 군자금', title: '낙양 상점', wide: true,
      body: shopHtml(), actions: [{ label: '닫기', ghost: true }],
    });
    if (!m || !m.el) return;
    bindShop(m.el);
    m.el._refresh = function () {
      var b = m.el.querySelector('.modal-body');
      if (!b) return;
      b.innerHTML = shopHtml();
      bindShop(m.el);
    };
    return m;
  }
  function bindShop(root) {
    root.querySelectorAll('[data-buy]').forEach(function (b) {
      b.onclick = function () { buyItem(b.dataset.buy); refreshShopBtns(root); };
    });
    root.querySelectorAll('[data-sell]').forEach(function (b) {
      b.onclick = function () { sellItem(b.dataset.sell); refreshShopBtns(root); };
    });
  }
  function refreshShopBtns(root) {
    if (!root) return;
    var body = root.querySelector('.modal-body');
    if (!body) return;
    var scroll = body.scrollTop;
    body.innerHTML = shopHtml();
    body.scrollTop = scroll;
    bindShop(root);
  }
  function buyItem(id) {
    var it = shopItem(id);
    if (!it) return null;
    if (coinOf() < it.price) { if (SK.toast) SK.toast('군자금이 모자랍니다 — 화를 클리어해 모으세요.'); return null; }
    if (it.kind === 'consumable') {
      var cap = Math.max(0, Math.min(3, Number(it.max) || 3) - bagCount(id));
      if (cap <= 0) { if (SK.toast) SK.toast('더 살 수 없습니다 (최대 3개)'); return null; }
    }
    addCoin(-it.price);
    bagAdd(id, 1);
    renderCoin(); renderCast(); renderDen();
    if (SK.toast) SK.toast('🛒 ' + it.name + ' 구입 — 군자금 ' + coinOf());
    return { id: id, coin: coinOf() };
  }
  function sellItem(id) {
    if (bagCount(id) <= 0) return null;
    var it = shopItem(id) || treasureOf(id) || {};
    var price = Math.max(1, Math.floor((Number(it.price) || 60) * Number((data.shop || {}).sell_ratio || 0.5)));
    bagAdd(id, -1);
    addCoin(price);
    renderCoin(); renderCast(); renderDen();
    if (SK.toast) SK.toast('💰 ' + (it.name || id) + ' 판매 +' + price + ' (군자금 ' + coinOf() + ')');
    return { id: id, coin: coinOf() };
  }

  /* ─────────────────────────── 화 시작 ─────────────────────────── */
  /* v6.19 — 브리핑: 시대 연표 머리 + 출진 편성(등용 동료 켜고 끄기) + 보급 상태 */
  /* ── v6.20 — 출진 전 작전(전략 분기) ─────────────────────────── */
  function plansOf(ch) { return (ch && Array.isArray(ch.plans)) ? ch.plans : []; }
  function planOf(ch) {
    var list = plansOf(ch);
    if (!list.length) return null;
    var id = planPick[ch.id];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return list[0];
  }
  function pickPlan(ch, id) {
    if (!ch) return null;
    var list = plansOf(ch);
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) { planPick[ch.id] = id; return list[i]; }
    }
    return planOf(ch);
  }
  /* 작전 효과를 한 줄 칩으로 — 전장에서 실제로 무엇이 달라지는지 보여 준다 */
  function planChips(pl) {
    var e = (pl && pl.effects) || {};
    var out = [];
    if (e.secret) out.push('🥾 샛길 개방(전원)');
    if (e.traps === 'off') out.push('🧭 함정 해제');
    if (e.oil && e.oil.length) out.push('🔥 기름통 선제 폭발 ×' + e.oil.length);
    if (e.fire && e.fire.length) out.push('🔥 갈대밭 연소 ×' + e.fire.length);
    if (e.beacon === 'off') out.push('🏮 봉화대 선점');
    if (e.ambush === 'known') out.push('👁 복병 간파');
    if (Number(e.enemyMorale)) out.push('😱 적 사기 ' + (Number(e.enemyMorale) > 0 ? '+' : '') + e.enemyMorale);
    if (e.base) out.push('📍 시작 위치 변경');
    if (!out.length) out.push('⚔️ 기본 배치 · 기본 기습');
    return out;
  }
  /* v6.44 — 방향 보조: 작전 카드에 동·서 표식을 달고, 브리핑 위에 나침반 줄을 놓는다.
     전장은 위가 북쪽(지도와 같은 방위) — 동쪽이 오른쪽이다. */
  function dirOf(pl) {
    if (pl && pl.dir) return String(pl.dir);
    /* dir 자료가 없는 화 — 이름·설명에서 방위 낱말을 집어 낸다 */
    var t = ((pl && pl.name) || '') + ' ' + ((pl && pl.desc) || '');
    if (/정면|중앙/.test((pl && pl.name) || '')) return '⇢ 정면';
    if (/서쪽/.test(t)) return '⬅ 서쪽';
    if (/동쪽/.test(t)) return '➡ 동쪽';
    if (/북쪽|북안|북동/.test(t)) return '↑ 북쪽';
    if (/남쪽|남안|남서/.test(t)) return '↓ 남쪽';
    return '⇢ 중앙';
  }
  function compassHtml(ch) {
    var c = (ch && ch.compass) || '';
    var line = c ? esc(c) : '⬅ 왼쪽이 서쪽 ｜ 동쪽 ➡ ｜ 위쪽이 북쪽';
    return '<p class="sy-compass"><b>🧭 전장 방향</b><span>' + line + '</span></p>';
  }
  function planHtml(ch) {
    var list = plansOf(ch);
    if (!list.length) return '';
    var cur = planOf(ch);
    return '<div class="sy-plans"><em class="sy-plans-h">작전 선택 <small>하나를 고르면 전장이 실제로 달라집니다</small></em>'
      + compassHtml(ch)
      + '<div class="sy-plan-row">'
      + list.map(function (pl) {
        var on = cur && pl.id === cur.id;
        return '<button type="button" class="sy-plan' + (on ? ' on' : '') + '" data-plan="' + pl.id + '">'
          + '<b>' + esc(pl.icon || '⚔️') + ' ' + esc(pl.name) + '<em class="sy-plan-dir">' + esc(dirOf(pl)) + '</em></b>'
          + '<span>' + esc(pl.desc || '') + '</span>'
          + '<i>' + planChips(pl).join(' · ') + '</i>'
          + '</button>';
      }).join('') + '</div></div>';
  }
  function bindPlan(root, ch) {
    root.querySelectorAll('[data-plan]').forEach(function (b) {
      b.onclick = function () {
        pickPlan(ch, b.dataset.plan);
        var body = root.querySelector('.modal-body');
        if (!body) return;
        var top = body.scrollTop;
        body.innerHTML = briefHtml(ch);
        body.scrollTop = top;
        bindBench(root, ch);
        bindPlan(root, ch);
        bindChoice(root, ch);
        if (SK.sfx) SK.sfx.play('tap');
      };
    });
  }

  /* ── v6.21 — 조조전식 빨강/파랑 결의 (5화·10화) ─────────────────── */
  function choiceOf(ch) { return (ch && ch.choice) || null; }
  function choicePickOf(ch) {
    var c = choiceOf(ch);
    if (!c) return null;
    var id = choicePick[ch.id];
    if (id !== 'red' && id !== 'blue') id = 'blue';
    return { id: id, def: c[id] || null };
  }
  function pickChoice(ch, id) {
    if (!ch || !choiceOf(ch) || (id !== 'red' && id !== 'blue')) return null;
    choicePick[ch.id] = id;
    return id;
  }
  function choiceHtml(ch) {
    var c = choiceOf(ch);
    if (!c) return '';
    var cur = choicePickOf(ch);
    function card(id) {
      var o = c[id] || {};
      return '<button type="button" class="sy-choice ' + id + (cur && cur.id === id ? ' on' : '') + '" data-choice="' + id + '">'
        + '<em>' + esc(o.icon || (id === 'red' ? '🔴' : '🔵')) + ' ' + esc(o.label || id) + '</em>'
        + '<span>' + esc(o.desc || '') + '</span></button>';
    }
    return '<div class="sy-choice-wrap"><em class="sy-choice-h">' + esc(c.title || '결의') + '</em>'
      + '<small>' + esc(c.desc || '') + '</small>'
      + '<div class="sy-choice-row">' + card('red') + card('blue') + '</div></div>';
  }
  function bindChoice(root, ch) {
    root.querySelectorAll('[data-choice]').forEach(function (b) {
      b.onclick = function () {
        pickChoice(ch, b.dataset.choice);
        var body = root.querySelector('.modal-body');
        if (!body) return;
        var top = body.scrollTop;
        body.innerHTML = briefHtml(ch);
        body.scrollTop = top;
        bindBench(root, ch);
        bindPlan(root, ch);
        bindChoice(root, ch);
        if (SK.sfx) SK.sfx.play('tap');
      };
    });
  }
  /* 결의 기록 — 클리어 때 세이브에 남겨 엔딩·특전 문구가 읽는다 */
  function saveChoice(ch) {
    var c = choiceOf(ch);
    if (!c) return null;
    var cur = choicePickOf(ch);
    var s = readSave();
    s.choices = s.choices || {};
    s.choices[ch.id] = cur.id;
    writeSave(s);
    return cur.id;
  }
  function savedChoice(chId) {
    var s = readSave();
    return (s.choices && s.choices[chId]) || null;
  }

  function briefHtml(ch) {
    var stage = (data.stage || {})[ch.stage] || {};
    var party = partyOf(ch);
    var joinCast = stage.join && stage.join.cast;
    var joinAlready = joinCast ? party.indexOf(joinCast) >= 0 : false;
    var allyHtml = party.map(function (id) {
      var h = heroById(id);
      if (!h) return '';
      return '<span class="sy-bp tf"><img src="' + SK.ptSrc(h.portrait) + '" alt="' + esc(h.name) + '"><em>' + esc(h.name) + '</em><i>Lv.' + h.lv + '</i></span>';
    }).join('');
    var joinHero = (joinCast && !joinAlready) ? heroById(joinCast) : null;
    var foe = (stage.enemies || []).filter(function (e) { return e.boss; })[0];
    /* v6.40 — 출진 편성 칩: 군주(필수) + 참전 인원 + 대기 인원. 상한(maxDeploy)이 찰 때까지 고른다. */
    var maxD = maxDeployOf(ch);
    var order = squadOrder(ch);
    var mustNow = mustOf(ch);
    var rest = order.filter(function (id) { return mustNow.indexOf(id) < 0 && id !== joinCast; });
    var onList = rest.filter(function (id) { return party.indexOf(id) >= 0; });
    var offList = rest.filter(function (id) { return party.indexOf(id) < 0; });
    function benchChip(id, on) {
      var h = heroById(id) || {};
      return '<button type="button" class="sy-bench' + (on ? ' on' : '') + '" data-bench="' + id + '">'
        + '<img src="' + SK.ptSrc(h.portrait) + '" alt=""><b>' + esc(h.name) + '</b><i>Lv.' + (h.lv || 1) + '</i>'
        + '<em>' + (on ? '참전' : '대기') + '</em></button>';
    }
    var mustChip = mustNow.filter(function (id) { return order.indexOf(id) >= 0; }).map(function (id) {
      var h = heroById(id) || {};
      return '<span class="sy-bench on must"><img src="' + SK.ptSrc(h.portrait) + '" alt=""><b>' + esc(h.name) + '</b>'
        + '<i>Lv.' + (h.lv || 1) + '</i><em>군주 필수</em></span>';
    }).join('');
    var chips = mustChip
      + onList.map(function (id) { return benchChip(id, true); }).join('')
      + offList.map(function (id) { return benchChip(id, false); }).join('');
    var benchHtml = '<div class="sy-bench-wrap"><em class="sy-bench-h">출진 편성 <b>'
      + party.length + '/' + maxD + '팀</b>'
      + (maxD < MAX_DEPLOY ? ' <small>이 전장 상한 ' + maxD + '팀</small>' : '')
      + '<small>눌러서 참전·대기</small></em><div class="sy-bench-row">' + chips + '</div></div>';
    var era = eraOf(ch.era);
    var sup = supplyOf();
    var supTxt = (sup.rice || sup.wine)
      ? '<p class="sy-brief-sup">🍚 보급 적용 — '
        + [sup.rice ? 'HP +' + supplyHpPct(sup) + '%' : '', (sup.wine || sup.rice) ? '사기 +' + supplyMoraleBonus(sup) : ''].filter(Boolean).join(' · ')
        + ' <small>(이번 출진에서 소모 · 1출진 최대 ' + (sup.cap || 3) + '개)</small></p>'
      : '';
    var rc = recruitOf(ch.id);
    var rcTxt = rc ? '<p class="sy-brief-rec">🤝 클리어하면 「' + esc(((data.cast || {})[rc.cast] || {}).name || '') + '」(' + esc(roleName((data.cast || {})[rc.cast] || {})) + ') 등용</p>' : '';
    /* v6.44 — 튜토리얼 화(1화): 이번에 배우는 전장 사용법을 접힌 목록으로 둔다 */
    var tut = (ch && ch.tutorial) || null;
    var tutHtml = (tut && tut.learn && tut.learn.length)
      ? '<details class="sy-tut"><summary>🎓 ' + esc(tut.title || '이번 화에서 배우는 것')
        + '<em>' + tut.learn.length + '가지</em></summary><ul class="sy-tut-list">'
        + tut.learn.map(function (L) {
          return '<li><span class="st-ic" aria-hidden="true">' + esc(L.ic || '•') + '</span>'
            + '<b>' + esc(L.t || '') + '</b><em>' + esc(L.x || '') + '</em></li>';
        }).join('') + '</ul></details>'
      : '';
    return '<div class="sy-brief">'
      + (era ? '<div class="sy-brief-era"><span class="sy-brief-seal">' + esc(era.seal) + '</span>'
        + '<div><em>' + esc(era.year) + ' · ' + esc(era.label) + '</em><b>' + esc(era.title) + '</b></div></div>' : '')
      + (ch.gimmick ? '<p class="sy-brief-gim">⚙ 이번 전장 · ' + esc(ch.gimmick) + '</p>' : '')
      + tutHtml
      + planHtml(ch)
      + '<div class="sy-bp-row">' + allyHtml
      + (joinHero ? '<span class="sy-bp join"><em>+ 합류</em><i>' + esc(joinHero.name) + ' Lv.' + joinHero.lv + '</i></span>' : '')
      + (foe ? '<span class="sy-bp foe"><em>' + esc(foe.name) + '</em><i>Lv.' + (foe.lv || 3) + ' 두목</i></span>' : '')
      + '</div>'
      + choiceHtml(ch)
      + (chips ? benchHtml : '')
      + '<ul class="sy-brief-list">' + (ch.brief || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>'
      + '<p class="sy-brief-goal">🎯 ' + esc(ch.objective) + '</p>'
      + supTxt + rcTxt
      + '</div>';
  }
  function showBrief(ch) {
    chapterNow = ch;
    var m = SK.modal({
      kicker: ch.act + ' · ' + ch.label,
      title: ch.title,
      wide: true,
      body: briefHtml(ch),
      scrollHint: true,
      actions: [
        { label: '⚔️ 출진', primary: true, onClick: function () { beginBattle(ch); } },
        { label: '돌아가기', ghost: true },
      ],
    });
    if (!m || !m.el) return m;
    bindBench(m.el, ch);
    bindPlan(m.el, ch);
    bindChoice(m.el, ch);
    return m;
  }
  function bindBench(root, ch) {
    root.querySelectorAll('[data-bench]').forEach(function (b) {
      b.onclick = function () {
        var id = b.dataset.bench;
        var maxD = maxDeployOf(ch);
        var was = partyOf(ch);
        if (was.indexOf(id) >= 0) {
          /* 참전 → 대기 */
          toggleBenchSafe(id);
        } else {
          var bench = benchAll();
          var dropId = null;
          if (was.length >= maxD) {
            /* 상한이 다 찼다 — 편성 우선순위가 가장 낮은(뒤에 있는) 비필수 인원을 대기로 돌리고 자리를 내준다 */
            for (var i = was.length - 1; i >= 0; i--) {
              if (mustOf(ch).indexOf(was[i]) < 0) { dropId = was[i]; break; }
            }
            if (dropId) toggleBenchSafe(dropId);
          }
          if (bench.indexOf(id) >= 0) toggleBenchSafe(id);
          if (dropId && SK.toast) {
            var dn = (heroById(dropId) || {}).name || dropId;
            var hn = (heroById(id) || {}).name || id;
            SK.toast('⚑ ' + hn + ' 참전 · ' + dn + ' 대기 (' + maxD + '팀 상한)');
          }
        }
        var body = root.querySelector('.modal-body');
        if (!body) return;
        var top = body.scrollTop;
        body.innerHTML = briefHtml(ch);
        body.scrollTop = top;
        bindBench(root, ch);
        bindPlan(root, ch);
        bindChoice(root, ch);
        if (SK.sfx) SK.sfx.play('tap');
        renderDen(); renderCast();
      };
    });
  }
  /* v7.08 — 관리자 검수 편의: 후반 화를 새 세이브로 바로 열어도 그 화에 맞는 편성이 서도록
     '이미 합류했어야 할' 동료를 등용 처리하고, 레벨만 그 화 수준까지 올린다(내리는 일은 없다).
     adminOn() 밖에서는 아무 일도 하지 않으므로 일반 유저의 성장·등용 흐름은 그대로다.
     (v7.04c 유비전 devSeedFor 와 같은 규칙 — 2·4·5막에도 같은 검수 통로를 둔다) */
  function devSeedFor(ch) {
    if (!adminOn() || !ch) return false;
    var cast = (data && data.cast) || {};
    var no = Number(ch.no) || 0;
    var target = Math.max(5, Math.min(LV_CAP, Math.round(4 + (no - 15) * 0.72)));
    var s = readSave();
    var changed = false;
    if (!s.recruited || typeof s.recruited !== 'object') s.recruited = {};
    if (!s.roster || typeof s.roster !== 'object') s.roster = {};
    Object.keys(cast).forEach(function (id) {
      var c = cast[id] || {};
      var jn = Number(String(c.joinAfter || '').replace(/[^0-9]/g, '')) || 0;
      if (jn && jn > no) return;                                  /* 아직 합류 전 */
      var ln = Number(String(c.leavesAfter || '').replace(/[^0-9]/g, '')) || 0;
      if (ln && no > ln) return;                                  /* 이미 떠난 동료 */
      if (!s.recruited[id]) { s.recruited[id] = true; changed = true; }
      var ro = s.roster[id] || (s.roster[id] = {});
      if ((Number(ro.lv) || Number(c.lv) || 1) < target) { ro.lv = target; ro.exp = 0; changed = true; }
    });
    if (changed) { writeSave(s); refreshHeroes(); }
    return changed;
  }

  /* v7.10 — 이 화가 이 열전의 마지막 화인가.
     마지막 화(50화) 결산 창에서도 '다음 화에서도 레벨과 보물이 그대로 이어집니다'가 적혀
     다음 화가 있는 것처럼 읽혔다. */
  function isLastChapter(ch) {
    var list = (data && data.chapters) || [];
    if (!ch || !list.length) return false;
    var last = 0;
    list.forEach(function (c) { if (Number(c.no) > last) last = Number(c.no); });
    return Number(ch.no) >= last;
  }

  function startChapter(chId, opt) {
    opt = opt || {};
    if (!adminOn()) { if (SK.toast) SK.toast('🐗 동탁전은 준비 중입니다 — 곧 열립니다.'); return; }
    load().then(function (ok) {
      if (!ok) { if (SK.toast) SK.toast('열전 데이터를 불러오지 못했습니다.'); return; }
      var ch = chapterOf(chId);
      if (!ch || !ch.stage) { if (SK.toast) SK.toast('아직 준비 중인 화입니다.'); return; }
      if (!chapterOpenToUser(ch)) { if (SK.toast) SK.toast('🔒 이 화는 아직 공개되지 않았습니다.'); return; }
      if (!unlockedOf(ch) && !devOpen) { if (SK.toast) SK.toast('앞 화를 먼저 클리어하면 열립니다.'); return; }
      devSeedFor(ch);
      refreshHeroes();
      chapterNow = ch;
      curEra = ch.era || curEra;
      renderEra();
      flashPin(ch.id);
      /* 이번 접속에서 그 시대 연대기를 아직 안 봤을 때만 컷인을 먼저 띄운다 */
      if (!eraShown[curEra] && !opt.noCutin) showEraCutin(eraOf(curEra), true, function () { showBrief(ch); });
      else showBrief(ch);
    });
  }

  function introLinesOf(ch) {
    return (ch.intro || []).map(function (L) {
      var sp = speakerOf(L, ch);
      return { who: sp.name, hanja: '', pt: sp.portrait, side: L.side || 'ally', text: L.text };
    });
  }
  /* 화자의 이름·초상 — cast(4인방) · foe(1화 두목) · boss(이 화의 두목) */
  function speakerOf(L, ch) {
    if (!L) return { name: '?', portrait: null };
    if (L.cast === 'foe') {
      var f = (data && data.foe) || {};
      return { name: f.name || '적장', portrait: f.portrait || (SK.CLASS_PORTRAIT && SK.CLASS_PORTRAIT[f.cls || 'sanjeok']) || 'gen_sanjeok' };
    }
    if (L.cast === 'boss') {
      var stage = (data.stage || {})[(ch && ch.stage) || ''] || {};
      var b = (stage.enemies || []).filter(function (e) { return e.boss; })[0] || {};
      return { name: b.name || '적 두목', portrait: b.portrait || (SK.CLASS_PORTRAIT && SK.CLASS_PORTRAIT[b.cls || 'sanjeok']) || 'gen_sanjeok' };
    }
    /* v6.24 — 두목이 아닌 적장도 자기 이름·초상으로 말한다 (예: 주유·여몽·주혼)
       v6.59 — 적 편성(enemies)에 없는 복병·증원 부대도 자기 병과 그림으로 말한다 */
    if (L.who) {
      var st2 = (data.stage || {})[(ch && ch.stage) || ''] || {};
      var e2 = (st2.enemies || []).filter(function (e) { return e.name === L.who; })[0];
      if (!e2) {
        var pool = [];
        ambushGroups(st2).forEach(function (g) { (g.units || []).forEach(function (u) { pool.push(u); }); });
        if (st2.reinforce && st2.reinforce.spec) pool.push(st2.reinforce.spec);
        e2 = pool.filter(function (u) { return u.name === L.who; })[0];
      }
      e2 = e2 || {};
      /* v6.60 — 적 편성에 없는 아군 조연(공융·도겸 같은 NPC)도 병과 그림으로 말한다 */
      return { name: L.who, portrait: L.portrait || e2.portrait || (SK.CLASS_PORTRAIT && SK.CLASS_PORTRAIT[L.cls || e2.cls || 'sanjeok']) || 'gen_sanjeok' };
    }
    var c = (data.cast || {})[L.cast];
    if (!c) return { name: '?', portrait: null };
    return { name: c.name, portrait: c.portrait };
  }

  function troopsOf(castId) {
    var c = (data.cast || {})[castId] || {};
    var h = heroById(castId) || {};
    /* v6.36 — 열전은 조조전식 개인 체력 눈금(÷10). 레벨당 성장도 180 → 18 */
    var base = Number(c.troops) || 200;
    var grow = Math.max(0, (Number(h.lv) || Number(c.lv) || 1) - (Number(c.lv) || 1));
    return Math.min(520, Math.round(base + grow * 18));
  }
  /* v6.36 — 카드에 적는 개인 체력·기력 (전장 부대와 같은 식: troopsOf · SK.maxMpOf) */
  function hpMpOf(castId) {
    var c = (data.cast || {})[castId] || {};
    var h = heroById(castId) || {};
    var lv = Number(h.lv) || Number(c.lv) || 1;
    var mp = (SK.maxMpOf && c.cls) ? SK.maxMpOf(c.cls, lv) : 12;
    return { hp: troopsOf(castId), mp: mp };
  }

  /* ═══════════════ v6.76 — 열전 전투 이탈 복구 ═══════════════
     · 전투 중 새로고침해도 [이어하기 / 자동 결산 / 열전으로] 3택으로 돌아온다.
     · battle.js 스냅샷에 화 id와 이벤트 진행 상태(stageState)를 남기고,
       다시 열 때 이 모듈이 화 데이터로 전장을 세운 뒤 스냅샷 좌표·HP를 입힌다. */
  function snapState() {
    if (!stageState) return null;
    return {
      chapter: stageState.chapter || null,
      plan: planPick[stageState.chapter] || null,   /* v7.40 — 고른 작전(planId) 복원 */
      joinDone: !!stageState.joinDone, bossDone: !!stageState.bossDone,
      rivalDone: !!stageState.rivalDone, goalDone: !!stageState.goalDone,
      reinforced: !!stageState.reinforced, reinforceBlocked: !!stageState.reinforceBlocked,
      party: (stageState.party || []).slice(),
      amb: (stageState.amb || []).map(function (a) { return { done: !!(a && a.done), revealed: !!(a && a.revealed) }; }),
      duels: (stageState.duels || []).map(function (d) { return { done: !!(d && d.done), missing: !!(d && d.missing) }; }),
    };
  }
  function applySnapState(o) {
    if (!stageState || !o) return;
    /* v7.40 — 이탈·복원 뒤에도 브리핑에서 고른 작전이 유지되게 */
    if (o.plan) planPick[o.chapter || stageState.chapter] = o.plan;
    ['joinDone', 'bossDone', 'rivalDone', 'goalDone', 'reinforced', 'reinforceBlocked'].forEach(function (k) {
      if (o[k] != null) stageState[k] = !!o[k];
    });
    if (o.party && o.party.length) stageState.party = o.party.slice();
    if (o.amb && stageState.amb) {
      stageState.amb = stageState.amb.map(function (a, i) {
        var b = (o.amb || [])[i] || {};
        return { done: !!b.done, revealed: !!b.revealed };
      });
    }
    if (o.duels && stageState.duels) {
      stageState.duels = stageState.duels.map(function (d, i) {
        var b = (o.duels || [])[i] || {};
        return { done: !!b.done, missing: !!b.missing };
      });
    }
  }
  function resumeBattle(chId, snap, opt) {
    return load().then(function (ok) {
      if (!ok) return false;
      refreshHeroes();
      var ch = chapterOf(chId);
      if (!ch || !ch.stage) return false;
      chapterNow = ch;
      curEra = ch.era || curEra;
      beginBattle(ch, { snap: snap, skip: !!(opt && opt.skip) });
      return true;
    });
  }

  function beginBattle(ch, bopt) {
    bopt = bopt || {};
    /* v6.76 — 이탈 복구: 스냅샷과 함께 다시 열면 보급을 또 쓰지 않고, 그 판의 화 이벤트 진행 상태를 되살린다 */
    var snap = bopt.snap || null;
    /* v7.40 — 스냅샷의 작전을 planOf 보다 먼저 되살린다 */
    if (snap && snap.storyState && snap.storyState.plan) planPick[snap.storyState.chapter || ch.id] = snap.storyState.plan;
    var stage = (data.stage || {})[ch.stage] || {};
    if (!SK.startBattle) { if (SK.toast) SK.toast('전장을 열 수 없습니다.'); return; }
    /* v6.19 — 출진 편성: 무대 고정 인원 + 등용 동료(편성에서 뺀 사람 제외) */
    var party = partyOf(ch);
    var joinCast = stage.join && stage.join.cast;
    var joinAlready = joinCast ? party.indexOf(joinCast) >= 0 : false;
    /* v6.20 — 브리핑에서 고른 작전을 전장에 넘긴다 */
    var plan = planOf(ch);
    var planArg = plan ? Object.assign({ id: plan.id, name: plan.name }, plan.effects || {}) : null;
    /* v6.21 — 빨강/파랑 결의도 전장 효과로 들어간다 (적/아군 사기) */
    var cdef = choicePickOf(ch);
    if (cdef && cdef.def && cdef.def.effects) {
      planArg = Object.assign({ id: 'choice', name: cdef.def.label || '결의' }, planArg || {}, cdef.def.effects);
    }
    clearDialogue();
    tutReset();   /* v6.44 — 튜토리얼 카드는 판마다 처음부터 */
    stageState = { joinDone: joinAlready, bossDone: false, rivalDone: false, goalDone: false, chapter: ch.id, party: party.slice(),
      amb: ambushGroups(stage).map(function () { return { done: false, revealed: false }; }), reinforced: false,
      duels: ((ch && ch.duels) || []).map(function () { return { done: false }; }) };
    if (planArg && planArg.ambush === 'known') planArg.knownAtStart = true;
    if (snap && snap.storyState) applySnapState(snap.storyState);
    var heroes = party.map(heroById).filter(Boolean);
    /* 합류 예정 장수는 부대에는 없지만 heroes 풀에는 있어야 전투 중 addStoryAlly 가 찾는다 */
    if (joinCast && !joinAlready) {
      var jh = heroById(joinCast);
      if (jh && heroes.indexOf(jh) < 0) heroes = heroes.concat([jh]);
    }
    var sup = supplyOf();
    var mul = supplyHpMul(sup);
    var units = party.map(function (id) {
      var h = heroById(id);
      var spec = { kind: 'hero', uid: h.uid, troops: Math.round(troopsOf(id) * mul) };
      if (sup.rice || sup.wine) spec.moraleBonus = supplyMoraleBonus(sup);
      return spec;
    });
    if (!snap && (sup.rice || sup.wine)) {
      spendSupply();
      if (SK.toast) SK.toast('🍚 보급 소모 — HP +' + supplyHpPct(sup) + '% · 사기 +' + supplyMoraleBonus(sup) + ' <small>(상한 ' + sup.cap + '개)</small>');
    }
    SK.startBattle({
      type: 'story',
      story: {
        id: 'dongzhuo', moduleId: 'dongzhuo', chapter: ch.id, name: '🐗 ' + ch.title,
        lvCap: LV_CAP,   /* v7.12 — 책략 창이 이 열전의 레벨 상한을 알고 '열리지 않는 책략'을 구분한다 */
        objective: ch.objective || '적 두목을 격파하라',
        turns: ch.turns || 15,
        bossWin: true,
        map: stage.map || '__yan01',
        heroes: heroes,
        enemies: stage.enemies || [],
        intro: introLinesOf(ch),
        stage: stage,
        chapter: ch,
        plan: planArg,
      },
      units: units,
      skip: !!bopt.skip,
      snap: snap || undefined,
    });
    isOpen = false;
    try { window.skTrack && window.skTrack('story_start', { chapter: ch.id }); } catch (e) { /* ignore */ }
  }

  /* ═══════════════ v6.44 — 열전 튜토리얼 안내 카드 ═══════════════
     · 데이터: data/story_dongzhuo.json chapters[n].tutorial.tips[key] = {ic,t,x}
       (1화에서 기름통·함정·군량고·마을·책략·필살기·배속을 상황에 맞춰 짚어 준다)
     · 한 판에 키마다 한 번만, 전장 아래에 잠깐 떖다가 사라지는 카드(입력은 막지 않는다).
     · battle.js 가 오브젝트·책략·필살기 순간에 SK.storyTip(key) 로 부른다. */
  var tutEl = null, tutTimer = null, tutSeen = {};
  function tutOf() { return (chapterNow && chapterNow.tutorial) || (data && data.tutorial) || null; }
  function tutReset() {
    tutSeen = {};
    if (tutEl) tutEl.classList.remove('show');
  }
  function tutBox() {
    var stage = document.querySelector('#screen-battle .battle-stage');
    if (!stage) return null;
    if (!tutEl || !document.body.contains(tutEl) || tutEl.parentNode !== stage) {
      tutEl = document.createElement('div');
      tutEl.className = 'battle-tut';
      tutEl.id = 'battle-tut';
      tutEl.setAttribute('aria-live', 'polite');
      tutEl.innerHTML = '<span class="bt-ic" aria-hidden="true">🎓</span>'
        + '<div class="bt-tx"><b></b><p></p><em class="bt-extra" hidden></em></div>';
      stage.appendChild(tutEl);
    }
    return tutEl;
  }
  function storyTip(key, opt) {
    opt = opt || {};
    if (tutSeen[key]) return false;
    var t = tutOf();
    var tip = t && t.tips && t.tips[key];
    if (!tip) return false;
    if (!document.querySelector('#screen-battle.active')) return false;
    tutSeen[key] = 1;
    var el = tutBox();
    if (!el) return false;
    el.querySelector('.bt-ic').textContent = tip.ic || '🎓';
    el.querySelector('.bt-tx b').textContent = tip.t || '전장 안내';
    el.querySelector('.bt-tx p').textContent = tip.x || '';
    var ex = el.querySelector('.bt-extra');
    if (opt.extra) { ex.textContent = opt.extra; ex.hidden = false; } else { ex.textContent = ''; ex.hidden = true; }
    el.classList.add('show');
    clearTimeout(tutTimer);
    tutTimer = setTimeout(function () { el.classList.remove('show'); }, Number(opt.ms) || 7600);
    if (SK.sfx) { try { SK.sfx.play('ui'); } catch (e) { /* ignore */ } }
    return true;
  }
  SK.storyTip = storyTip;
  SK.storyTipReset = tutReset;

  /* ─────────────────────── 전투 중 이벤트 ─────────────────────── */
  function siteAt(B, x, y) {
    var list = (B && B.sites) || [];
    for (var i = 0; i < list.length; i++) if (list[i].x === x && list[i].y === y) return list[i];
    return null;
  }
  function dist(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
  function bossOf(B) {
    return (B.units || []).filter(function (u) { return u.storyBoss && u.alive; })[0] || null;
  }

  /* ═══════════════ v6.20 — 적 복병 · 역정찰 · 봉화대 증원 ═══════════════ */
  function ambushGroups(stage) {
    var a = stage && stage.ambush;
    if (!a) return [];
    return Array.isArray(a) ? a : [a];
  }
  function nearZone(zone, x, y, r) {
    if (!zone) return false;
    var rr = r == null ? 0 : r;
    for (var i = 0; i < zone.length; i++) {
      if (Math.abs(zone[i][0] - x) + Math.abs(zone[i][1] - y) <= rr) return true;
    }
    return false;
  }
  function fireNearZone(B, zone) {
    var keys = Object.keys((B && B.fire) || {});
    for (var i = 0; i < keys.length; i++) {
      var p = keys[i].split(',');
      if (nearZone(zone, Number(p[0]), Number(p[1]), 1)) return true;
    }
    var lb = B && B.lastBoom;
    if (lb && lb.turn === B.turn && nearZone(zone, lb.x, lb.y, 2)) return true;
    return false;
  }
  function strategistNear(B, zone, r) {
    return (B.units || []).some(function (u) {
      if (!u.alive || u.side !== 'ally') return false;
      if (!(SK.TACT_STRATEGISTS && SK.TACT_STRATEGISTS[u.cls])) return false;
      return nearZone(zone, u.x, u.y, r);
    });
  }
  /* 역정찰 — 복병이 혼란 + 사기 −20 상태로 드러난다 */
  function ambushReveal(B, g, gi) {
    var st = stageState && stageState.amb && stageState.amb[gi];
    if (!st || st.done) return;
    st.done = true; st.revealed = true;
    var c = g.counter || {};
    playLines(c.lines || [], { kicker: c.kicker || '역정찰 · 복병 간파', chapter: chapterNow }, function () {
      (g.units || []).forEach(function (sp) {
        if (SKBattle && SKBattle.storySpawnFoe) SKBattle.storySpawnFoe(sp, { x: sp.x, y: sp.y }, { confuse: true, morale: -20 });
      });
      B.units.forEach(function (u) { if (u.alive && u.side === 'ally' && SKBattle.storyMorale) SKBattle.storyMorale(u, 6, '복병 간파'); });
      if (SK.toast) SK.toast('👁 숨어 있던 복병을 미리 간파했다! 적 혼란 · 사기 −20');
      if (SK.sfx) { try { SK.sfx.play('drum'); } catch (e) { /* ignore */ } }
      stageState.lastAmbush = { group: gi, kind: 'reveal' };
    });
  }
  /* 기습 — 복병이 사기 높은 채로 튀어나오고 아군 사기가 눌린다 */
  function ambushSpring(B, g, gi) {
    var st = stageState && stageState.amb && stageState.amb[gi];
    if (!st || st.done) return;
    st.done = true;
    var s = g.spring || {};
    playLines(s.lines || [], { kicker: s.kicker || '복병 기습', chapter: chapterNow }, function () {
      (g.units || []).forEach(function (sp) {
        if (SKBattle && SKBattle.storySpawnFoe) SKBattle.storySpawnFoe(sp, { x: sp.x, y: sp.y }, { morale: 10 });
      });
      B.units.forEach(function (u) { if (u.alive && u.side === 'ally' && SKBattle.storyMorale) SKBattle.storyMorale(u, -10, '복병 기습'); });
      if (SK.toast) SK.toast('적 복병의 기습! 아군 사기 −10');
      if (SK.sfx) { try { SK.sfx.play('drum'); } catch (e) { /* ignore */ } }
      storyTip('ambush');   /* v6.44 — 처음 당했을 때 대처법을 짚어 준다 */
      stageState.lastAmbush = { group: gi, kind: 'spring' };
    });
  }
  function ambushTick(B, ch, stage) {
    var groups = ambushGroups(stage);
    if (!groups.length || !stageState) return;
    var plan = (B.story && B.story.plan) || {};
    groups.forEach(function (g, gi) {
      var st = stageState.amb && stageState.amb[gi];
      if (!st || st.done) return;
      var zone = g.zones || [];
      var rad = Number(g.revealRadius) || 3;
      var revealed = plan.ambush === 'known' || fireNearZone(B, zone) || strategistNear(B, zone, rad);
      if (revealed) { ambushReveal(B, g, gi); return; }
      var inside = zone.length ? B.units.some(function (u) { return u.alive && u.side === 'ally' && nearZone(zone, u.x, u.y, 0); }) : false;
      if (inside || B.turn >= (Number(g.triggerTurn) || 6)) ambushSpring(B, g, gi);
    });
  }
  /* 봉화대가 적 손에 있으면 증원대가 들어온다 — 점령·파괴했으면 오지 않는다 */
  function reinforceTick(B, ch, stage) {
    var rf = stage && stage.reinforce;
    if (!rf || !stageState || stageState.reinforced) return;
    var due = (rf.turn == null) ? 5 : Number(rf.turn);
    if (B.turn < due) return;
    var objs = (SKBattle && SKBattle.storyObjs) ? SKBattle.storyObjs() : [];
    var be = objs.filter(function (o) { return o.kind === 'beacon'; })[0];
    if (be && (be.done || be.owner === 'ally')) { stageState.reinforced = true; stageState.reinforceBlocked = true; return; }
    stageState.reinforced = true;
    var sp = rf.spec || {};
    if (SKBattle && SKBattle.storySpawnFoe) SKBattle.storySpawnFoe(sp, { x: sp.x, y: sp.y }, { morale: Number(rf.enemyMorale) || 0 });
    if (rf.feed && SK.toast) SK.toast('🏮 ' + rf.feed);
    stageState.lastReinforce = { turn: B.turn, name: sp.name || null };
  }
  /* 아군이 걸음을 옮길 때마다 — 매복 구역 진입·근접 정찰을 그 자리에서 본다 */
  function battleMove(B, u) {
    if (!B || !B.story || !stageState || B.over || !u) return;
    if (u.side !== 'ally') return;
    /* v7.10 — 목표 칸(마당·수문 등)에 발을 들이면 그 자리에서 점령으로 결산한다 */
    if (!stageState.goalDone && goalMetNow(B)) {
      setTimeout(function () { if (B && !B.over && stageState) goalTick(B); }, 320);
      return;
    }
    var stage = B.story.stage || {};
    var groups = ambushGroups(stage);
    if (!groups.length) return;
    var plan = (B.story && B.story.plan) || {};
    groups.forEach(function (g, gi) {
      var st = stageState.amb && stageState.amb[gi];
      if (!st || st.done) return;
      var zone = g.zones || [];
      if (!zone.length) return;
      var rad = Number(g.revealRadius) || 3;
      var scouted = SK.TACT_STRATEGISTS && SK.TACT_STRATEGISTS[u.cls] && nearZone(zone, u.x, u.y, rad);
      if (plan.ambush === 'known' || fireNearZone(B, zone) || scouted) { ambushReveal(B, g, gi); return; }
      if (nearZone(zone, u.x, u.y, 0)) ambushSpring(B, g, gi);
    });
  }

  /* ═══════════════ v6.57 — 화마다 다른 목표(격파·제한 턴·거점 점령·N턴 사수) ═══════════════
     데이터 stage.goal = { type:'capture'|'survive'|'boss', x, y, turns, label, reason, lines:[…] }
     · capture : 아군이 그 칸(성문 안쪽·군량고 등)에 서면 승리
     · survive : goal.turns 턴을 넘기면 승리 (거점 사수)
     · boss/없음 : battle.js 의 두목 격파·전멸 판정(기본값)
     목표를 채우면 그 자리에서 컷인을 띄우고 SKBattle.storyWin 으로 결산한다. */
  /* v6.59 — 목표를 '지금' 채웠는지만 본다 (연출 없음). battle.js 턴 한도 판정이
     이 함수를 먼저 보고, 목표를 채웠으면 패배로 끝내지 않고 다음 아군 페이즈에 결산한다.
     (N턴 사수 화에서 마지막 턴을 버티고도 '턴 제한' 패배가 뜨던 구멍) */
  function goalMetNow(B) {
    if (!B || !B.story) return false;
    var st = B.story.stage || {};
    var g = st.goal || null;
    if (!g) return false;
    if (g.type === 'survive') return B.turn > (Number(g.turns) || 8);
    if (g.type === 'capture') {
      var info = (SKBattle && SKBattle.storyInfo) ? SKBattle.storyInfo() : null;
      return !!(info && (info.allies || []).some(function (u) { return u.x === Number(g.x) && u.y === Number(g.y); }));
    }
    return false;
  }
  function goalTick(B) {
    if (!B || !stageState || stageState.goalDone) return false;
    var st = B.story && B.story.stage || {};
    var g = st.goal || null;
    if (!g) return false;
    var hit = goalMetNow(B);
    if (!hit) return false;
    stageState.goalDone = true;
    var reason = g.reason || (g.type === 'survive' ? '거점 사수' : '목표 점령');
    playLines(g.lines || [], { kicker: '목표 달성 · ' + (g.label || reason), chapter: chapterNow, lastLabel: '결산 ▸' }, function () {
      if (SK.toast) SK.toast('🎯 ' + (g.label || reason) + ' 성공!');
      if (SKBattle && SKBattle.storyWin) SKBattle.storyWin(reason);
    });
    return true;
  }

  function battleTick(B) {
    if (!B || !B.story || !stageState || B.over) return;
    var stage = B.story.stage || {};
    var ch = B.story.chapter || chapterNow || {};
    /* ⓪ v6.57 — 화의 목표(점령·사수)를 먼저 확인한다 */
    if (goalTick(B)) return;
    /* ⓿ v6.20 — 복병 판정 · 봉화대 증원 (다른 이벤트보다 먼저) */
    ambushTick(B, ch, stage);
    if (!B || B.over) return;
    reinforceTick(B, ch, stage);
    if (!B || B.over) return;
    /* v6.44 — 1화 튜토리얼: 첫 턴을 넘긴 뒤 턴 종료·자동·배속을 한 번 짚어 준다 */
    if (B.turn >= 2) storyTip('flow');
    /* ⓪ v6.21 — 메이저 장수 인접 드라마 (설전·미니 일기토) */
    duelTick(B, ch);
    if (!B || B.over) return;
    /* ① 동료 합류 — 조건(2턴째 · 마을 도달 · 두목 접근)을 만족하면 그 자리에서 */
    if (!stageState.joinDone && stage.join) {
      var j = stage.join;
      var cond = false;
      if (j.trigger === 'bossNear') {
        var b = bossOf(B);
        var near = Number(j.near) || 4;
        cond = !!b && B.units.some(function (u) { return u.alive && u.side === 'ally' && dist(u, b) <= near; });
      } else if (j.trigger === 'turn') {
        cond = false;
      } else {
        cond = B.units.some(function (u) {
          if (!u.alive || u.side !== 'ally') return false;
          var s = siteAt(B, u.x, u.y);
          return !!(s && s.type === 'village');
        });
      }
      var byTurn = B.turn >= (Number(j.afterTurn) || 2);
      if (cond || byTurn) {
        stageState.joinDone = true;
        joinEvent(B, ch, j, cond);
        return;
      }
    }
    /* ② 첫 조우 설전 — 이름이 맞는 적 2칸 안에 아군이 오면 1회 */
    if (!stageState.rivalDone && ch.rivalEvent) {
      var rv = ch.rivalEvent;
      var foe = B.units.filter(function (u) { return u.alive && u.side === 'enemy' && u.name === rv.matchName; })[0];
      if (!foe) { stageState.rivalDone = true; return; }
      var reach = Number(rv.dist) || 2;
      var near2 = B.units.some(function (u) { return u.alive && u.side === 'ally' && dist(u, foe) <= reach; });
      if (near2) {
        stageState.rivalDone = true;
        playLines(rv.lines, { kicker: '첫 조우 · ' + (ch.title || ''), chapter: ch }, null);
      }
    }
    /* ③ 두목 조우 — 두목 2칸 안에 아군이 닿으면 설전 컷인 */
    if (!stageState.bossDone && ch.bossEvent) {
      var boss = bossOf(B);
      if (!boss) { stageState.bossDone = true; return; }
      var near3 = B.units.some(function (u) { return u.alive && u.side === 'ally' && dist(u, boss) <= 2; });
      if (near3) {
        stageState.bossDone = true;
        playLines(ch.bossEvent.lines, { kicker: '적 두목 조우 · ' + (ch.title || ''), chapter: ch }, null);
      }
    }
  }

  /* ═══════════════ v6.21 — 전장 인접 드라마 (설전 · 미니 일기토) ═══════════════
     data 의 chapter.duels = [{ foe:'손책', cast:'dongzhuo', dist:2, kind:'duel'|'talk',
       hp:0.06, foeHp:0.10, morale:8, foeMorale:-14, kicker, lines:[…] }]
     · 적 이름(foe) N칸 안에 아군(cast, 없으면 아무나)이 오면 1회.
     · duel 은 양쪽 병력과 사기가 함께 흔들리고, talk 은 사기만 움직인다.
     · 병력은 최대 병력의 비율만큼만 깎아 죽지 않게 한다(1 이상 남김). */
  function castName(id) {
    var c = (data && data.cast && data.cast[id]) || null;
    return c ? c.name : null;
  }
  function duelTick(B, ch) {
    var list = (ch && ch.duels) || [];
    if (!list.length || !stageState) return;
    if (!stageState.duels) stageState.duels = list.map(function () { return { done: false }; });
    for (var i = 0; i < list.length; i++) {
      var d = list[i];
      var st = stageState.duels[i];
      if (!st || st.done) continue;
      var foe = B.units.filter(function (u) { return u.alive && u.side === 'enemy' && u.name === d.foe; })[0];
      if (!foe) { stageState.duels[i] = { done: true, missing: true, foe: d.foe }; continue; }
      var reach = Number(d.dist) || 2;
      var want = d.cast ? castName(d.cast) : null;
      var pick = null;
      var near = B.units.filter(function (u) {
        return u.alive && u.side === 'ally' && dist(u, foe) <= reach;
      });
      if (want) pick = near.filter(function (u) { return u.name === want; })[0] || null;
      if (!pick) pick = near[0] || null;
      if (!pick) continue;
      var allyUid = pick.uid;
      stageState.duels[i] = { done: true, kind: d.kind || 'talk', foe: d.foe, ally: pick.name };
      playLines(d.lines || [], { kicker: d.kicker || '전장 인접 · 설전', chapter: ch }, function () {
        applyDuel(B, allyUid, d.foe, d);
      });
      return;   /* 한 번에 하나씩 — 다음 턴에 다음 드라마 */
    }
  }
  function applyDuel(B, allyUid, foeName, d) {
    if (!B || B.over || !stageState) return;
    var ally = (B.units || []).filter(function (u) { return u.uid === allyUid && u.alive; })[0];
    var foe = (B.units || []).filter(function (u) { return u.alive && u.side === 'enemy' && u.name === foeName; })[0];
    if (!ally || !foe) return;
    var kind = d.kind || 'talk';
    var aPct = Number(d.hp) || 0, fPct = Number(d.foeHp) || 0;
    if (kind === 'duel') {
      if (fPct && foe.maxHp) foe.hp = Math.max(1, foe.hp - foe.maxHp * fPct);
      if (aPct && ally.maxHp) ally.hp = Math.max(1, ally.hp - ally.maxHp * aPct);
    }
    if (d.morale && SKBattle.storyMorale) SKBattle.storyMorale(ally, Number(d.morale), '인접 설전');
    if (d.foeMorale && SKBattle.storyMorale) SKBattle.storyMorale(foe, Number(d.foeMorale), '인접 설전');
    stageState.duelLast = { foe: foeName, ally: ally.name, kind: kind, hp: Math.round(foe.hp) };
    if (SK.toast) {
      SK.toast((kind === 'duel' ? '⚔ ' : '💬 ') + ally.name + ' × ' + foeName
        + (kind === 'duel' ? ' — 미니 일기토! 적 HP·사기 하락' : ' — 설전으로 사기가 흔들립니다'));
    }
    if (SK.sfx) { try { SK.sfx.play(kind === 'duel' ? 'drum' : 'tap'); } catch (e) { /* ignore */ } }
    if (SKBattle.refreshUI) { try { SKBattle.refreshUI(); } catch (e) { /* ignore */ } }
  }

  function joinEvent(B, ch, join, byCond) {
    var ev = ch.joinEvent || ch.villageEvent || {};
    playLines(ev.lines || [], { kicker: '동료 합류 · ' + (ch.title || ''), chapter: ch }, function () {
      /* 보상 — 사기·기력 회복 (열전은 금·군량 경제가 없다) */
      var mo = Number(ev.morale) || 0, mp = Number(ev.mp) || 0;
      B.units.forEach(function (u) {
        if (!u.alive || u.side !== 'ally') return;
        if (mo && SKBattle && SKBattle.storyMorale) SKBattle.storyMorale(u, mo);
        if (mp) u.mp = Math.min(u.maxMp, (u.mp || 0) + mp);
      });
      /* 합류 */
      var h = heroById(join.cast);
      var added = (h && SKBattle && SKBattle.addStoryAlly) ? SKBattle.addStoryAlly({ uid: h.uid, troops: troopsOf(join.cast) }) : null;
      /* v7.26 — 보상(사기·기력)과 합류를 한 줄 토스트로 함께 알린다(자동 결산 중에도 결과가 보이게). */
      var tips = [];
      if (added) tips.push('🌊 ' + (SK.josa ? SK.josa(added.name, 'i') : added.name + '이(가)') + ' 아군으로 합류했습니다');
      if (mo || mp) tips.push('아군 사기 +' + mo + ' · 기력 +' + mp);
      if (tips.length && SK.toast) SK.toast(tips.join(' · '));
    });
  }

  /* ══════════════════════════════════════════════════════════════════
     v6.21 — 전투 중 대사 팝업은 큐로 하나씩
     · 예전에는 battleTick 안에서 합류·설전·복병 대사가 같은 순간에 걸리면
       각자 battleOk 모달을 열어 뒤 대사가 앞 창에 가렸다(사용자 제보).
     · playLines 호출은 전부 dlgQ 에 쌓고, 앞의 대사가 끝난 뒤에만 다음 것을 연다.
     ══════════════════════════════════════════════════════════════════ */
  function playLines(lines, opt, done) {
    if (!lines || !lines.length) { if (done) done(); return; }
    dlgQ.push({ lines: lines.slice(), opt: opt || {}, done: done });
    pumpLines();
  }
  var lineModal = null;   /* v6.57 — 지금 떠 있는 전장 대사 창 (결산 때 확실히 닫는다) */
  /* v7.20 — 🎬 대사 컷신이 떠 있는 동안 [자동] 행군·적군 진행을 멈춘다 (battle.js 연출 잠금)
     · 큐를 열 때 잠그고, 큐가 비거나 판이 끊길 때 푼다. 예전에는 창이 떠 있어도 창 뒤에서
       자동 전투가 계속 돌아, 컷신을 읽는 사이 판이 혼자 흘러갔다(제5화 승리 컷신 제보). */
  function lockDlg() { try { if (window.SKBattle && SKBattle.lockScene) SKBattle.lockScene('story-dialogue'); } catch (e) { /* ignore */ } }
  function unlockDlg() { try { if (window.SKBattle && SKBattle.unlockScene) SKBattle.unlockScene('story-dialogue'); } catch (e) { /* ignore */ } }
  function pumpLines() {
    if (dlgBusy) return;
    var item = dlgQ[0];
    if (!item) return;
    /* v7.26 — [자동 결산]·스킵 중에는 대사 창을 열지 않고 자동으로 넘긴다.
       #settle-busy(z96)가 대사 창(z80)을 덮어 [다음]을 누를 수 없고, 결산이 끝나면
       clearSceneUI 가 창을 닫아 합류 콜백(보상·아군 합류)까지 사라지던 P0 (2막 1화 동료 합류). */
    if (window.SK && SK.battleSkipping && SK.battleSkipping()) {
      dlgBusy = true;
      unlockDlg();
      dlgModal = null;
      dlgQ.shift();
      try { if (item.done) item.done(); } catch (e) { console.warn('열전 대사 뒤 처리 실패', e); }
      dlgBusy = false;
      setTimeout(pumpLines, 0);
      return;
    }
    dlgBusy = true;
    lockDlg();
    var i = 0;
    function step() {
      /* v6.57 — 이미 판이 끝나 대사 큐가 비워졌으면 늦게 도착한 대사는 열지 않는다 */
      if (dlgQ[0] !== item) { dlgBusy = false; unlockDlg(); return; }
      if (i >= item.lines.length) {
        dlgBusy = false;
        unlockDlg();
        dlgQ.shift();
        try { if (item.done) item.done(); } catch (e) { console.warn('열전 대사 뒤 처리 실패', e); }
        setTimeout(pumpLines, 80);
        return;
      }
      var L = item.lines[i++];
      var sp = speakerOf(L, item.opt.chapter || chapterNow || {});
      var last = i >= item.lines.length;
      lineModal = SK.modal({
        battleOk: true,
        kicker: item.opt.kicker || '열전 · 동탁전',
        title: '',
        body: '<div class="sy-cut ' + (L.side || 'ally') + '">'
          + '<span class="sy-cut-face tf"><img src="' + SK.ptSrc(sp.portrait || 'gen_sanjeok') + '" alt="' + esc(sp.name) + '"></span>'
          + '<div class="sy-cut-box"><b class="sy-cut-name">' + esc(sp.name) + '</b>'
          + '<p class="sy-cut-text">' + esc(L.text) + '</p></div></div>'
          + (dlgQ.length > 1 ? '<p class="sy-cut-q">이어지는 장면 ' + (dlgQ.length - 1) + '</p>' : ''),
        actions: [{ label: last ? (item.opt.lastLabel || '계속 ▸') : '다음 ▸', primary: true, onClick: step }],
        dismissible: false,
      });
    }
    step();
  }
  /* 전투가 끊기면 남은 대사 큐를 버린다 (끝난 판의 대사가 결과 창 위에 뜨지 않게) */
  function clearDialogue() {
    dlgQ = [];
    dlgBusy = false;
    unlockDlg();
    /* v6.57 — 판이 끝났는데 남아 있는 대사 창은 닫는다 (결산 창 위에 '다음 ▸'이 겹치지 않게) */
    if (lineModal && lineModal.close) { try { lineModal.close(); } catch (e) { /* ignore */ } }
    lineModal = null;
  }

  /* ─────────────────────── 성장 정산 ─────────────────────── */
  /* 클리어한 화의 참전 장수에게 경험치를 주고, 레벨이 오르면 roster에 남긴다.
     레벨 상승은 다음 화 출진 때 장수 객체(공·방·기력·병과 책략 해금)에 그대로 반영된다. */
  function awardProgress(ch, report, wasCleared) {
    var stage = (data.stage || {})[ch.stage] || {};
    var rw = ch.reward || {};
    var kills = Math.max(0, Number(report && report.kills) || 0);
    /* v7.20 — 💰 재도전 보상 분리: 예전에는 이미 클리어한 화를 다시 돌아도
       경험치가 첫 클리어와 똑같고(격파 1부대당 +12) 군자금도 35%+격파분이 붙어,
       한 화를 반복 출진하면 레벨·군자금이 무한히 올랐다(상점 보급값 60~90보다 벌이가 컸다).
       · 첫 클리어: 지금까지와 같은 온전한 보상
       · 재도전: 경험치 20%(격파분 1/4) · 군자금 정액의 20%(격파분 없음) — 소모품값보다 적다
       · 보물·등용·특전 플래그는 원래부터 첫 클리어에만 붙는다 */
    var first = !wasCleared;
    var expBase = Math.max(0, Number(rw.exp) || 120);
    var gain = first ? (expBase + kills * 12) : Math.round(expBase * 0.2) + Math.floor(kills * 3);
    var coinBase = Math.max(0, Number(rw.coin) || 200);
    var coin = first ? (Math.round(coinBase) + kills * 8) : Math.round(coinBase * 0.2);
    /* v6.21 — 빨강 결의는 약탈 보너스(군자금)가 붙는다 (재도전은 첫 클리어분만) */
    var cdef = choicePickOf(ch);
    if (cdef && cdef.def && Number(cdef.def.coin)) coin += first ? Math.round(Number(cdef.def.coin)) : 0;
    addCoin(coin);
    /* 이 전투에 실제로 나선 인원에게만 경험치 (stageState.party) */
    var party = (stageState && stageState.party) ? stageState.party.slice()
      : (stage.allies || []).map(function (a) { return a.cast; });
    if (stage.join && (!stageState || stageState.joinDone) && party.indexOf(stage.join.cast) < 0) party.push(stage.join.cast);
    var ups = [];
    party.forEach(function (id) {
      var ro = rosterOf(id);
      var lv0 = ro.lv;
      var exp = ro.exp + gain;
      var lv = ro.lv;
      while (lv < LV_CAP && exp >= needExp(lv)) { exp -= needExp(lv); lv += 1; }
      if (lv >= LV_CAP) exp = Math.min(exp, needExp(LV_CAP));
      setRoster(id, { lv: lv, exp: exp, clears: ro.clears + 1, treasures: ro.treasures });
      var c = (data.cast || {})[id] || {};
      if (lv > lv0) ups.push({ id: id, name: c.name || id, from: lv0, to: lv });
    });
    /* 클리어 보물 */
    var got = null;
    if (rw.treasure && treasureOf(rw.treasure)) {
      var to = rw.to || 'dongzhuo';
      var ro2 = rosterOf(to);
      if (!hasItemAnywhere(rw.treasure)) {
        var list = ro2.treasures.concat([rw.treasure]);
        setRoster(to, { treasures: list });
        got = { id: rw.treasure, name: treasureOf(rw.treasure).name, effect: treasureOf(rw.treasure).effect, to: to,
          toName: ((data.cast || {})[to] || {}).name || to };
      }
    }
    refreshHeroes();
    lastGain = { exp: gain, ups: ups, treasure: got, party: party, coin: coin };
    renderCoin();
    return lastGain;
  }

  /* ─────────────────────── 전투 결산 ─────────────────────── */
  /* v6.57 — 동탁전은 본편 연계 특전을 두지 않는다. 묶음(5화) 완결은 화면 연출로만 알린다. */
  function renderGift() { }

  function battleEnd(report, storyInfo) {
    var ch = chapterNow || (storyInfo && storyInfo.chapter) || {};
    lastReport = report;
    clearDialogue();          /* v6.21 — 끝난 판의 남은 대사를 버린다 */
    if (tutEl) tutEl.classList.remove('show');   /* v6.44 — 튜토리얼 카드 정리 */
    if (!report) return;
    if (report.win) {
      var wasCleared = clearedOf(ch.id || 'dz_01');
      var rc = recruitOf(ch.id);
      var willRecruit = !!(rc && rc.cast && !joinedOf(rc.cast));
      saveChoice(ch);         /* v6.21 — 빨강/파랑 결의를 기록 */
      var rec = markClear(ch.id || 'dz_01', report);
      var gain = awardProgress(ch, report, wasCleared);
      renderGift();
      playLines(ch.outro || [], { kicker: '승리 · ' + (report.reason ? report.reason + ' · ' : '') + (ch.title || ''), chapter: ch, lastLabel: '결산 ▸' }, function () {
        if (willRecruit) {
          /* v6.19 — 화를 깨면 병과가 다른 동료가 등용된다 */
          var nm = grantRecruit(rc.cast);
          refreshHeroes();
          if (gain) gain.recruit = { id: rc.cast, name: nm, cls: ((data.cast || {})[rc.cast] || {}).cls };
          playLines(rc.lines || [], { kicker: (rc.kicker || '동료 등용') + ' · ' + rc.title, chapter: ch, lastLabel: '열전으로 ▸' }, function () {
            showVictory(ch, report, rec, gain);
          });
        } else showVictory(ch, report, rec, gain);
      });
    } else {
      SK.modal({
        kicker: '패배 · ' + (ch.title || ''),
        title: '낙양으로 물러났다',
        body: '<div class="sy-lose">'
          + '<p class="sy-lose-line">' + (report.reason === '후퇴' ? '아군이 물러났습니다.'
            : report.reason === '턴 제한' ? (function () {
                /* v7.10 — 목표가 있는 화(점령·N턴 사수)는 '두목을 잡지 못했습니다'가 아니라 그 목표로 적는다 */
                var stg = ((data && data.stage) || {})[ch.stage || ''] || {};
                var g = stg.goal || null;
                if (!g) return '턴 안에 두목을 잡지 못했습니다.';
                if (g.type === 'capture') return (g.label || '목표 지점') + '에 닿지 못했습니다.';
                if (g.type === 'survive') return (Number(g.turns) || 8) + '턴을 버티지 못했습니다.';
                return '턴 안에 두목을 잡지 못했습니다.';
              })() : '아군이 모두 쓰러졌습니다.') + '</p>'
          + '<p class="sy-lose-note">' + report.turns + '턴 · 격파 ' + (report.kills || 0) + '부대 · 남은 적 ' + (report.enemyAlive || 0) + '부대</p>'
          + '<p class="sy-lose-tip">' + esc(ch.loseTip || '고지대와 숲을 먼저 잡고, 전용 책략은 기력이 찰 때 아껴 쓰세요. 아군이 부족하면 합류 이벤트를 기다려 보십시오.') + '</p>'
          + '</div>',
        actions: [
          { label: '다시 도전', primary: true, onClick: function () { startChapter(ch.id || 'dz_01'); } },
          { label: '열전으로', ghost: true, onClick: function () { open(); } },
        ],
        dismissible: false,
      });
    }
  }

  function showVictory(ch, report, rec, gain) {
    var next = ch.next || {};
    var tact = (report && report.tact) || {};
    var tactChips = [];
    if (tact.boomN) tactChips.push('🔥 기름통 폭발 ×' + tact.boomN);
    if (tact.fedCut) tactChips.push('🌾 군량고 차단 ×' + tact.fedCut);
    if (tact.beaconTaken) tactChips.push('🏮 봉화대 점령');
    if (tact.trapCleared) tactChips.push('🧭 함정 해제 ×' + tact.trapCleared);
    if (tact.trapN) tactChips.push('💥 함정 피해 ×' + tact.trapN);
    var amb = (stageState && stageState.amb) || [];
    var ambRevealed = amb.filter(function (a) { return a.revealed; }).length;
    var ambSprung = amb.filter(function (a) { return a.done && !a.revealed; }).length;
    if (ambRevealed) tactChips.push('👁 복병 간파 ×' + ambRevealed);
    if (ambSprung) tactChips.push('⚠ 복병 기습 ×' + ambSprung);
    var duelsDone = ((stageState && stageState.duels) || []).filter(function (d) { return d && d.done && !d.missing; }).length;
    if (duelsDone) tactChips.push('💬 인접 설전·일기토 ×' + duelsDone);
    var tactHtml = tactChips.length ? '<div class="sy-win-tact">' + tactChips.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' : '';
    var hpLine = (report.allies || []).map(function (a) {
      var pct = a.alive ? Math.round(a.maxHp ? Math.max(0, Math.min(1, a.hp / a.maxHp)) * 100 : 0) + '%' : '이탈';
      var hpAbs = a.alive ? '<em>HP ' + Math.round(a.hp) + '/' + Math.round(a.maxHp) + (a.maxMp ? ' · MP ' + Math.round(a.mp || 0) + '/' + Math.round(a.maxMp) : '') + '</em>' : '';
      return '<span class="sy-vp' + (a.alive ? '' : ' down') + '">' + esc(a.name) + '<i>' + pct + '</i>' + hpAbs + '</span>';
    }).join('');
    var gainLine = '';
    if (gain) {
      var upTxt = gain.ups.length
        ? gain.ups.map(function (u) { return '<span class="sy-lvup">⬆ ' + esc(u.name) + ' Lv.' + u.from + ' → <b>Lv.' + u.to + '</b></span>'; }).join('')
        : (isLastChapter(ch) ? '<p class="sy-gain-note">레벨은 그대로 — 경험치는 이 열전의 기록으로 남습니다.</p>'
          : '<p class="sy-gain-note">레벨은 그대로 — 경험치는 다음 화로 이어집니다.</p>');
      gainLine = '<div class="sy-gain">'
        + '<div class="sy-gain-top"><span class="sy-gain-exp">EXP +' + gain.exp + '</span><span class="sy-gain-party">참전 ' + gain.party.length + '명</span></div>'
        + upTxt
        + (gain.treasure ? '<div class="sy-gain-tre"><b>' + esc(gain.treasure.name) + '</b> → ' + esc(gain.treasure.toName) + '<i>' + esc(gain.treasure.effect || '') + '</i></div>' : '')
        + (gain.coin ? '<div class="sy-gain-coin">군자금 +' + gain.coin + ' <span>보유 ' + coinOf() + '</span></div>' : '')
        + (gain.recruit ? '<div class="sy-gain-rec"><b>' + esc(gain.recruit.name) + '</b> 등용 — 서량 식구가 되었습니다</div>' : '')
        + '</div>';
    }
    var goalTxt = (ch.goalDoneText || '');
    SK.modal({
      kicker: ch.act + ' · ' + ch.label + ' 클리어' + ((ch.reward && ch.reward.title) ? ' · ' + ch.reward.title : ''),
      title: ch.title + ' — 승리!',
      wide: true,
      body: '<div class="sy-win">'
        + '<p class="sy-win-reason">승리 사유: ' + esc(report.reason || '적 두목 격파') + '</p>'
        + '<p class="sy-win-line">' + (goalTxt ? esc(goalTxt) + ' ' : '')
        + (isLastChapter(ch) ? '마지막 화입니다 — 레벨·보물·등용한 장수는 다음 열전으로 이어집니다.</p>'
          : '다음 화에서도 레벨과 보물이 그대로 이어집니다.</p>')
        + '<div class="sy-win-row"><span>' + report.turns + '턴</span><span>격파 ' + (report.kills || 0) + '부대</span><span>최고 기록 ' + (rec && rec.best ? rec.best + '턴' : report.turns + '턴') + '</span></div>'
        + tactHtml
        + '<div class="sy-win-hp">' + hpLine + '</div>'
        + gainLine
        + (next.title ? '<div class="sy-next"><em>' + (ch.finale ? '묶음 완결 · 다음 예고' : '다음 화 예고') + '</em><b>' + esc(next.title) + '</b><p>' + esc(next.text || '') + '</p></div>' : '')
        + '</div>',
      actions: ch.finale
        ? [
          { label: (ch.finale.label || '완결'), primary: true, onClick: function () { showFinale(ch); } },
          { label: '열전으로', ghost: true, onClick: function () { open(); } },
        ]
        : [
          { label: '열전으로', primary: true, onClick: function () { open(); } },
          { label: '다시 출진', ghost: true, onClick: function () { startChapter(ch.id || 'dz_01'); } },
        ],
      dismissible: false,
    });
  }

  /* ═════════════ v6.57 — 묶음(5화) 완결 엔딩 ═════════════
     화 데이터의 finale{label, kicker, title, text, thanks} 가 문구를 정한다.
     5화씩 묶음이 끝날 때마다 이 화면이 나오고, 다음 묶음(6~10화) 예고를 함께 보여 준다.
     v7.08 — 제50화 대단원에는 본판 S급 특전(동탁·이유·화웅) 안내를 한 줄 더한다. */
  function perkNote(key) {
    try { if (SK.StoryPerk && SK.StoryPerk.onFinale) return SK.StoryPerk.onFinale(key); } catch (e) { /* ignore */ }
    return '';
  }
  /* v7.09 — 대단원 성적표의 '보물'이 본편 세이브(SK.state.treasures)를 세어 언제나 0이었다.
     열전 세이브(roster·bag)에서 이 열전 보물만 세도록 바꿔다. */
  function ownedTreasureCount() {
    var seen = {};
    var r = readSave().roster || {};
    Object.keys(r).forEach(function (id) {
      ((r[id] && r[id].treasures) || []).forEach(function (tid) { if (treasureOf(tid)) seen[tid] = 1; });
    });
    Object.keys(bagAll()).forEach(function (tid) { if (Number(bagAll()[tid]) > 0 && treasureOf(tid)) seen[tid] = 1; });
    return Object.keys(seen).length;
  }
  /* v7.09 — 완결 창의 '다음 묶음 제51~50화'는 전체 화가 다 구현되면 nextUnbuiltNo()가 51이 되어
     생긴 계산식 오류였다. 이 화 다음 화(없으면 null=최종화)로 계산한다. */
  function nextNoOf(ch, ser) {
    var n = Number(ch.no) + 1;
    return n <= ser.total ? n : null;
  }
  function nextPackLabel(ch, ser) {
    var n = nextNoOf(ch, ser);
    if (!n) return '최종화 · 다음 이야기 없음';
    return '다음 묶음 제' + n + '~' + Math.min(ser.total, n + 4) + '화';
  }
  function showFinale(ch) {
    var f = ch.finale || {};
    var ser = seriesInfo();
    var nm = (data.cast || {}).dongzhuo || {};
    var admin = adminOn();    var cleared = clearCount();
    /* v6.68 — 일반 유저에게는 전체 화수·다음 열전 이름(내부 계획)을 적지 않는다 */
    var denom = admin ? ser.total : ser.released;
    var pct = Math.round(cleared / Math.max(1, denom) * 100);
    /* v6.59 — 묶음 표기(제1장/제2장 …)를 화 데이터가 정한다 (제2부 10화 완결에서 '제1장'이 남던 것) */
    var partLabel = f.partLabel || ('제1장 1~' + ser.released + '화');
    var kicker = admin ? (f.kicker || ser.finaleKicker) : (f.label || ('묶음 완결 · 제' + ch.no + '화'));
    var thanksTxt = f.thanks || ser.finaleThanks
      || '오늘의 묶음을 끝까지 함께해 주셔서 감사합니다. 레벨·보물·등용은 다음 묶음으로 그대로 이어집니다.';
    if (!admin && /유장전|총\s*\d+\s*화|순차 업데이트|구현/.test(thanksTxt)) {
      thanksTxt = '제' + ch.no + '화까지 끝까지 함께해 주셔서 감사합니다. 레벨·보물·등용은 다음 이야기로 그대로 이어집니다.';
    }
    /* 제4막 대단원 — 50화 완결 연출 (f.grand).
       일반 묶음 완결 창과 같은 뼈대에, 4부 성적표 · 완결 인장 · 제작진 한 줄 · 색종이를 얹는다. */
    if (f.grand) {
      var treN = ownedTreasureCount();   /* v7.09 — 본편 세이브가 아니라 동탁전에서 모은 보물 */
      var sList = SK.STRATEGISTS || [];
      var box = '<div class="sy-fin sy-fin-grand">'
        + '<div class="sy-fin-hero tf"><img src="' + SK.ptSrc(nm.portrait || 'gen_bobyung') + '" alt="동탁"></div>'
        + '<div class="dz-grand-seal" aria-hidden="true">終</div>'
        + '<p class="sy-fin-end">' + esc(f.text || '') + '</p>'
        + '<div class="dz-grand-score">'
        + '<span><b>' + cleared + '</b><small>클리어</small></span>'
        + '<span><b>' + members().length + '</b><small>서량 식구</small></span>'
        + '<span><b>' + treN + '</b><small>보물</small></span>'
        + '<span><b>' + Number(coinOf() || 0).toLocaleString('ko-KR') + '</b><small>군자금</small></span>'
        + '</div>'
        + '<div class="sy-fin-part"><div class="sy-fin-part-top"><b>' + esc(partLabel) + ' · ' + cleared + '/' + denom + '</b><em>대단원</em></div>'
        + '<span class="sy-fin-bar"><i style="width:' + Math.max(2, Math.min(100, pct)) + '%"></i></span></div>'
        + '<div class="sy-fin-gift"><b>오십 화를 끝낸 증표</b><ul>' + perkNote('dongzhuo') + '</ul></div>'
        + partsRows({ parts: (ser.parts || []) }, 'sy-fin-next-parts')
        + '<div class="dz-grand-credit">'
        + '<b>제4막 《동탁전 · 서량 패왕의 폭풍》 — 50화 완결</b>'
        + '<p>동탁 · 여포 · 이유 · 가후 · 화웅 · 서영 · 이각 · 곽사 · 장제 · 우보 · 초선 · 장료</p>'
        + '<p>마등 · 한수 · 십상시 · 조조 · 원소 · 손견 · 왕윤 · 엄백호·엄여·우번 · 유장·관우·장비·조운 · 공손강·장연·관정</p>'
        + '<em>고기와 말발굽의 50화 — 여기서 한 번 쉬어 갑니다</em>'
        + '</div>'
        + '<p class="sy-fin-thanks">' + esc(thanksTxt) + '</p>'
        + '</div>';
      try { if (SK.sfx) SK.sfx.play('victory'); } catch (e) { /* ignore */ }
      [0, 420, 980].forEach(function (ms) {
        setTimeout(function () { try { if (SK.confetti) SK.confetti(ms ? 26 : 40); } catch (e) { /* ignore */ } }, ms);
      });
      SK.modal({
        kicker: esc(kicker),
        title: '🏆 ' + esc(f.title || '천하의 고기 맛은 내가 다 본다'),
        wide: true, cls: 'dz-grand-modal',
        body: box,
        actions: [
          { label: '열전으로', primary: true, onClick: function () { open(); } },
          { label: '🐗 표지로', ghost: true, onClick: function () { close(); } },
        ],
        dismissible: false,
      });
      return;
    }
    SK.modal({
      kicker: esc(kicker),
      title: '🏁 ' + esc(f.title || '동탁전 — 오늘의 묶음을 마쳤습니다'),
      wide: true,
      body: '<div class="sy-fin">'
        + '<div class="sy-fin-hero tf"><img src="' + SK.ptSrc(nm.portrait || 'gen_bobyung') + '" alt="동탁"></div>'
        + '<p class="sy-fin-end">' + esc(f.text || '') + '</p>'
        + '<div class="sy-fin-part"><div class="sy-fin-part-top"><b>' + esc(partLabel) + ' · ' + cleared + '/' + denom + '</b>'
        + (admin ? (ser.remain > 0 ? '<em>총 ' + ser.total + '화 중 ' + ser.remain + '화 남음</em>' : '<em>총 ' + ser.total + '화 · 전편 완결</em>') : '<em>묶음 완결</em>') + '</div>'
        + '<span class="sy-fin-bar"><i style="width:' + Math.max(2, Math.min(100, pct)) + '%"></i></span></div>'
        + '<div class="sy-fin-row"><span>군자금 ' + coinOf() + '</span><span>서량 식구 ' + members().length + '인</span>'
        + '<span>' + (admin ? nextPackLabel(ch, ser) : '다음 이야기 준비 중') + '</span></div>'
        + '<div class="sy-fin-next"><b>' + (nextNoOf(ch, ser) ? '다음 이야기 · 제' + nextNoOf(ch, ser) + '화부터' : '다음 이야기 · 최종화') + '</b>'
        + '<p>' + esc(admin ? (ser.nextDesc || ser.nextTitle) : '다음 이야기를 준비하고 있습니다. 지금까지의 기록·레벨·보물은 그대로 이어집니다.') + '</p>'
        + (admin ? partsRows({ parts: (ser.parts || []).slice(0, 3) }, 'sy-fin-next-parts') : '')
        + '</div>'
        + '<p class="sy-fin-thanks">' + esc(thanksTxt) + '</p>'
        + '</div>',
      actions: [
        { label: '열전으로', primary: true, onClick: function () { open(); } },
        { label: '🐗 표지로', ghost: true, onClick: function () { close(); } },
      ],
      dismissible: false,
    });
  }

  /* ─────────────────────── 화면 이벤트 연결 ─────────────────────── */
  function bind() {
    var btn = document.getElementById(BTN_ID);
    if (btn) {
      btn.onclick = function (e) { if (e) e.preventDefault(); open(); };
      /* v6.20 — 일반 유저에게도 항상 보이는 스토리 모드 입구 (DEV 전체 열기는 관리자 전용 유지) */
      btn.hidden = false;
      load().then(function () { reveal(); });
    }
    var back = document.getElementById('dz-back');
    if (back) back.onclick = function () { close(); };
    var start = document.getElementById('dz-start');
    if (start) start.onclick = function () {
      var chId = start.dataset && start.dataset.ch;
      load().then(function () {
        var ch = chId ? chapterOf(chId) : null;
        if (ch && ch.stage) { startChapter(ch.id); return; }
        var list = playableChapters();
        if (list.length) startChapter(list[0].id);
      });
    };
    /* DEV 전체 열기 — 관리자 모드에서 미클리어 화도 바로 눌러 본다 */
    var dev = document.getElementById('dz-dev');
    if (dev) dev.onclick = function () {
      devOpen = !devOpen;
      render();
      if (SK.toast) SK.toast(devOpen ? '🔓 DEV — 모든 화를 바로 출진할 수 있습니다' : '🔒 DEV 전체 열기 해제 — 순차 해금으로 돌아갑니다');
    };
    if (adminOn()) {
      SK.adminMode = true;
      var exp = document.getElementById('btn-expedition');
      if (exp && /[?&]admin=(1|true)/.test(location.search)) exp.hidden = false;
      try { /* v7.10 — ?story=1 이 네 막을 동시에 열어 대기실이 겹치던 문제: 첫 모듈만 연다 */
        if (/[?&]story=1/.test(location.search) && !window.__storyAutoOpen) {
          window.__storyAutoOpen = 'dongzhuo'; setTimeout(open, 400); } } catch (e) { /* ignore */ }
    }
    /* v6.19 — 탭·연대기 컷인 */
    renderTabs();
    var cut = document.getElementById('dz-eracut');
    if (cut) cut.onclick = function () { closeEraCutin(); };
    var coinEl = document.getElementById('dz-coin');
    if (coinEl) coinEl.onclick = function () { openShop(); };
    /* v6.20 — 새 캠페인 안내 버튼 */
    var fs = document.getElementById('dz-fresh-start');
    if (fs) fs.onclick = function () { confirmFresh(); };
    var fk = document.getElementById('dz-fresh-keep');
    if (fk) fk.onclick = function () { keepFresh(); };
    renderFresh();
    /* 열전에 들어오면 관리자면 DEV 버튼을 보이게 (open()이 다시 그린다) */
    renderDevBtn();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();

  /* ─────────────────────── 검수용 노출 ─────────────────────── */
  function heroInfo(id) {
    var h = heroById(id);
    if (!h) return null;
    return {
      id: id, name: h.name, uid: h.uid, cls: h.cls, lv: h.lv, exp: h.exp, need: needExp(h.lv),
      wu: h.wu, tong: h.tong, ji: h.ji, pol: h.pol, cha: h.cha,
      fx: h.storyFx, skills: h.storySkills, treasures: heroTreasures(id),
    };
  }
  SK.StoryDongzhuo.state = function () {
    return {
      loaded: !!data,
      devOpen: devOpen,
      publicEntry: !!(data && data.entry && data.entry.public),
      entryLabel: (document.getElementById(BTN_ID) || {}).textContent || null,
      entryHidden: (document.getElementById(BTN_ID) || {}).hidden,
      chapters: ((data && data.chapters) || []).map(function (c) {
        return { id: c.id, no: c.no, title: c.title, era: c.era, playable: !!c.stage, clear: !!c.stage && clearedOf(c.id),
          open: chapterOpenToUser(c), soon: !!c.stage && !chapterOpenToUser(c),
          unlocked: unlockedOf(c) || devOpen, gimmick: c.gimmick || null,
          plans: (c.plans || []).map(function (p) { return p.id; }), plan: (planPick[c.id] || ((c.plans || [])[0] || {}).id) || null,
          choice: c.choice ? (choicePickOf(c) || {}).id : null,
          choices: c.choice ? ['red', 'blue'] : [],
          duels: (c.duels || []).map(function (d) { return d.foe + '×' + (d.cast || 'any'); }),
          ambushGroups: ((data.stage || {})[c.stage] ? ambushGroups((data.stage || {})[c.stage]).length : 0) };
      }),
      cast: ((data && data._heroes) || []).map(function (h) {
        return { name: h.name, uid: h.uid, cls: h.cls, lv: h.lv, exp: h.exp, fx: h.storyFx,
          skills: h.storySkills, treasures: h.storyTreasures };
      }),
      roster: rosterAll(),
      coin: coinOf(),
      bag: bagAll(),
      supply: supplyOf(),
      bench: benchAll(),
      members: data ? members() : [],
      era: curEra,
      tab: curTab,
      planPick: planPick,
      choices: readSave().choices || {},
      duelsNow: (stageState && stageState.duels) ? stageState.duels : null,
      dialogue: { busy: dlgBusy, queued: dlgQ.length },
      freshAdvice: readSave().freshAdvice === true,
      saveVer: readSave().ver || null,
      tact: (SKBattle && SKBattle.storyTact) ? SKBattle.storyTact() : null,
      ambushNow: (stageState && stageState.amb) ? { groups: stageState.amb, last: stageState.lastAmbush || null,
        reinforced: !!stageState.reinforced, blocked: !!stageState.reinforceBlocked } : null,
      clearCount: data ? clearCount() : 0,
      playableCount: data ? playableChapters().length : 0,
      allPlayableCount: data ? allPlayableChapters().length : 0,
      admin: adminOn(),
      publicPartEnd: Number(PUBLIC_PART_END) || 5,
      series: data ? seriesInfo() : null,
      progress: data ? progress() : null,
      lastReport: lastReport,
      lastGain: lastGain,
    };
  };
  SK.StoryDongzhuo.heroInfo = heroInfo;
  /* v6.40 — 출진 상한·편성 검수 훅. party=이 화에 나갈 장수, max=이 화의 상한(팀) */
  SK.StoryDongzhuo.deploy = function (chId) {
    var ch = chapterOf(chId);
    if (!ch) return null;
    var party = partyOf(ch);
    return {
      chapter: ch.id, max: maxDeployOf(ch), globalMax: MAX_DEPLOY,
      party: party, size: party.length,
      order: squadOrder(ch), bench: benchAll(), must: mustOf(ch).slice(),
      available: members().length,
      dataAllies: ((data.stage || {})[ch.stage] || {}).allies ? ((data.stage || {})[ch.stage].allies).length : 0,
      dataMaxDeploy: ((data.stage || {})[ch.stage] || {}).maxDeploy || null,
    };
  };
  /* 검수·밸런스: 브리핑을 거치지 않고 자동결산(skip)으로 바로 한 판 돈다 */
  SK.StoryDongzhuo.simulate = function (chId) {
    return load().then(function (ok) {
      if (!ok) return false;
      refreshHeroes();
      var ch = chapterOf(chId);
      if (!ch) return false;
      if (!unlockedOf(ch) && !devOpen) return false;
      beginBattle(ch, { skip: true });
      return true;
    });
  };
  SK.StoryDongzhuo.devOpen = function (on) {
    if (on == null) return devOpen;
    devOpen = !!on;
    if (isOpen) render();
    return devOpen;
  };
  /* QA: 이벤트를 기다리지 않고 즉시 띄운다 (전투 중 아무 때나) */
  SK.StoryDongzhuo.forceEvent = function (kind) {
    var B = (window.SKBattle && SKBattle.debug && SKBattle.debug.battle) || null;
    if (!B || !B.story || !stageState) return null;
    var ch = B.story.chapter || {};
    var stage = B.story.stage || {};
    /* v6.20 — 복병을 기다리지 않고 띄운다: 'ambush'(기습) · 'scout'(역정찰) */
    if (kind === 'ambush' || kind === 'scout') {
      var groups = ambushGroups(stage);
      for (var gi = 0; gi < groups.length; gi++) {
        var st = stageState.amb && stageState.amb[gi];
        if (st && !st.done) {
          if (kind === 'scout') ambushReveal(B, groups[gi], gi); else ambushSpring(B, groups[gi], gi);
          return kind;
        }
      }
      return null;
    }
    if (kind === 'reinforce') { reinforceTick(B, ch, Object.assign({}, stage, { reinforce: Object.assign({}, stage.reinforce || {}, { turn: 0 }) })); return 'reinforce'; }
    if (kind === 'village' || kind === 'join') {
      stageState.joinDone = true;
      joinEvent(B, ch, stage.join || {}, true);
      return 'join';
    }
    if (kind === 'rival' && ch.rivalEvent) {
      stageState.rivalDone = true;
      playLines(ch.rivalEvent.lines, { kicker: '첫 조우 · ' + (ch.title || ''), chapter: ch }, null);
      return 'rival';
    }
    if (kind === 'boss' && ch.bossEvent) {
      stageState.bossDone = true;
      playLines(ch.bossEvent.lines, { kicker: '적 두목 조우', chapter: ch }, null);
      return 'boss';
    }
    return null;
  };
  SK.StoryDongzhuo.clearSave = function () { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } };
})();
