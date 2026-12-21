/* ═══════════════════════════════════════════════════════════════════════
   js/story_yan.js — 열전 《🐯 엄백호전》 (v6.19)
   · 조조전식 시나리오 캠페인. 제1막 1~3화 + 제2막 4~5화(6화 예고)를 연다.
   · 데이터(주인공 4인방 능력치·고유 특기·전용 책략·보물·대사·적 편성·무대)는
     data/story_yan.json 하나가 들고 있다. 이 파일은 그것을 게임에 붙인다.
   · 본편 밸런스는 건드리지 않는다:
       - 능력치·특기는 이 파일이 만드는 '열전 전용 장수 객체'에만 있다
       - data/generals.json · SK.GENERALS · 주점·탐색·도감·보물 도감 어디에도 들어가지 않는다
       - 열전 보물은 이 파일의 data.treasures에만 있고 SK.TREASURES에는 넣지 않는다
       - 전장은 battle.js 의 type:'story' 경로 (성·영토·금·전적에 아무것도 남기지 않는다)
   · v6.18 성장/계승: 레벨·경험치·보물을 localStorage(같은 키의 roster)에 남기고
     다음 화 출진 때 그대로 이어 쓴다. 대기실 카드에 레벨·EXP·보유 보물을 보여 준다.
   · v6.19 조조전식 개편:
       ① 시대 연표(184 황건적의 난 / 190 반동탁연합) + 연대기 컷인
       ② 강동 지도 위 거점 핀 5개·행군 경로 — 핀을 누르면 연표→브리핑으로 이어진다
       ③ 산적 소굴 막사 무대에 합류한 동료 SD가 도열(터치하면 상세·보물 관리)
          + 산채 상인 NPC → 열전 전용 상점(군자금·회복약·장비 사고팔기·장착)
       ④ 화가 끝날 때마다 병과가 다른 동료가 등용된다(장흠 궁수 · 여범 풍수사 · 능조 기병)
       ⑤ 화 목록·장수·줄거리는 아래 탭으로 정리
   · 입장은 관리자 전용: ?admin=1 · 표지 제목 5연타 · ?story=1
     일반 접속에서는 표지에 버튼이 절대 나타나지 않는다.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var SK = (window.SK = window.SK || {});
  var DATA_URL = 'data/story_yan.json';
  /* { yan_01: { clear, at, turns, best, kills }, roster: { <castId>: { lv, exp, treasures:[id] } } }
     v6.15의 옛 기록(화 키만 있는 객체)도 그대로 읽는다. */
  var SAVE_KEY = 'samgukji-jojo-story-v1';
  var SAVE_VER = 702;           // v7.02 — 제3~5부 21~50화 추가 판 (1~20화 기록은 그대로 이어 쓴다)
  var SAVE_VER_REFORM = 624;    // v6.24 — 6~10화 강동 패권전 재편 판 (이보다 옛 기록이면 새 캠페인을 권한다)
  /* v6.37 — 제2부(11~20화)는 출시 전 관리자 선행. 일반 유저에게는 1~10화만 공개한다.
     출시 후 이 한 줄을 20으로 바꾸면 전 유저에게 11~20화가 열린다. */
  var PUBLIC_PART_END = 10;
  var BTN_ID = 'btn-story-yan';
  /* v7.02 — 21~50화 확장으로 성장 상한을 30까지 연다(본편 장수 상한과 같다).
     1~20화 밸런스는 그대로다 — 경험치·필요량·적 편성이 바뀌지 않고, 상한에 걸려
     버려지던 경험치가 12레벨 이후에도 이어진다. */
  var LV_CAP = 30;
  /* v6.40 — 출진 상한. 열전은 아무리 동료가 많아도 한 전장에 10팀까지만 나간다.
     화(무대)마다 data 의 maxDeploy(6·8·10)가 그 화의 상한이고, 없으면 이 값이 상한이다.
     군주 엄백호는 어떤 화에서도 반드시 출진한다(빈 편성으로 나가는 일이 없다). */
  var MAX_DEPLOY = 10;
  var MUST_DEPLOY = ['yanbaihu'];

  var data = null;
  var loading = null;
  var isOpen = false;
  var chapterNow = null;      // 지금 전투 중인 화
  var stageState = null;      // 전투 중 이벤트 1회 가드
  var lastReport = null;
  var lastGain = null;        // 마지막 클리어의 성장 결과 (검수·표시용)
  var devOpen = false;        // ?admin=1 개발 모드: 미클리어 화도 바로 출진
  var curEra = 'act1';        // 지금 배너에 걸린 시대 (핀·화를 고르면 바뀐다)
  var eraShown = {};          // 이번 접속에서 이미 연대기 컷인을 보여 준 시대
  var cutinTimer = null;      // 연대기 컷인 자동 닫힘 타이머
  var curTab = 'chapters';    // 화 목록 / 장수 / 줄거리
  var planPick = {};          // v6.20 — 화별로 고른 작전 id (브리핑에서 고른다)
  var choicePick = {};        // v6.21 — 화별 빨강/파랑 결의 (5화·10화)
  var dlgQ = [];              // v6.21 — 전투 중 대사 팝업 큐 (겹쳐 뜨지 않게 하나씩)
  var dlgBusy = false;
  var dlgModal = null;        /* v7.06 — 지금 떠 있는 대사 창 핸들 (전투가 끝날 때 확실히 걷어낸다) */
  var CAST_ORDER = ['yanbaihu', 'yanyu', 'wuban', 'zhangxin', 'zhoutai', 'lvfan', 'nengcao',
    'taishici', 'huanggai', 'xusheng',
    /* v6.37 — 제2부 11~17화 합류: 한당·진무·장소·감녕·주연·능통·반장 (총 17인) */
    'handang', 'zhenwu', 'zhangzhao', 'ganning', 'zhuran', 'lingtong', 'panzhang',
    /* v7.02 — 제5부 47화 도원의 합류: 관우·장비·조운 (총 20인) */
    'guanyu', 'zhangfei', 'zhaoyun'];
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
        SK.StoryYan.loadError = String((e && e.message) || e);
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
    return CAST_ORDER.filter(function (id) { return data.cast[id] && joinedOf(id); });
  }
  /* 그 화를 깨면 합류하는 장수 (recruits 목록에 없는 우번·주태도 찾는다) */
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
    MUST_DEPLOY.forEach(function (id) { if (out.length < max) out.push(id); });
    squadOrder(ch).forEach(function (id) {
      if (out.length >= max || out.indexOf(id) >= 0) return;
      if (bench.indexOf(id) >= 0) return;
      out.push(id);
    });
    return out;
  }
  /* 편성에서 군주를 뺄 수는 없다 — 벤치(대기) 목록에서도 지운다 */
  function toggleBenchSafe(id) {
    if (!id || MUST_DEPLOY.indexOf(id) >= 0) return benchAll();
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
  function reveal() {
    var btn = document.getElementById(BTN_ID);
    if (btn) {
      /* v6.20 — 열전은 일반 유저에게도 공개한다 (스토리 모드). DEV 전체 열기만 관리자 전용
         v6.25 — 입구를 시나리오 화면 2막 카드(#sc-story-yan)로 옮겼다. 표지 버튼이 없는 판에서도 안전하다 */
      btn.hidden = false;
      var publicNow = !data || !data.entry || data.entry.public !== false;
      btn.innerHTML = '🐯 엄백호전 <em>' + (publicNow ? '스토리 모드' : '열전 · DEV') + '</em>';
      var ser = seriesInfo();
      /* v6.72 — 총 관문 수 같은 전체 계획은 관리자 모드에서만 적는다 */
      btn.title = publicNow
        ? (ser.released ? '열전 《엄백호전》 — ' + ser.part + ' 1~' + ser.released + '화 스토리 모드'
          + (adminOn() && ser.total ? ' · 총 ' + ser.total + '관문' : '')
          : '열전 《엄백호전》 — 스토리 모드')
        : '열전 (개발 중)';
    }
    /* v7.06 — 시나리오 2막 카드는 데이터가 오기 전에 그려져 폴백으로 '클리어 10/50' 같은
       어긋난 숫자를 보여 줬다(실플레이 QA 3-1). 데이터가 도착하면 카드를 한 번 다시 칠한다. */
    if (!scRepainted && data) {
      scRepainted = true;
      try {
        if (document.getElementById('sc-story-yan') && SK.paintScenarioList) SK.paintScenarioList();
      } catch (e) { /* ignore */ }
    }
  }
  /* v7.06 — 시나리오 화면이 그려질 때 열전 데이터를 미리 받아 2막 카드 숫자가 처음부터 맞게 한다 */
  function preload() {
    if (data) { reveal(); return Promise.resolve(true); }
    return load().then(function (ok) { if (ok) reveal(); return ok; });
  }
  var scRepainted = false;   /* v7.06 — 데이터가 늦게 도착했을 때 시나리오 2막 카드를 한 번 다시 칠했는지 */
  /* v6.25 — 시나리오 화면 2막 카드가 읽는 진도 (네트워크 없이 저장만 본다) */
  function progress() {
    var s = readSave();
    var list = (data && data.chapters) || [];
    var clear = 0;
    for (var i = 0; i < list.length; i++) if (list[i].stage && s[list[i].id] && s[list[i].id].clear) clear += 1;
    if (!list.length) {
      /* 아직 데이터를 안 불렀어도 저장 키(yan_01~yan_50)로 센다.
         v7.06 — 50화 완결본이라 1~10화만 세면 카드에 클리어 10/50 처럼 어긋났다 */
      for (var n = 1; n <= 50; n++) { var k = 'yan_' + (n < 10 ? '0' + n : n); if (s[k] && s[k].clear) clear += 1; }
    }
    var ser = data ? seriesInfo() : null;
    return {
      clear: clear,
      playable: (ser ? ser.released : (list.length || 10)),
      implemented: (ser ? ser.implemented : (list.length || 10)),
      partEnd: (ser && ser.partEnd) || 10,
      part2End: (ser && ser.part2End) || 20,
      total: (ser && ser.total) || 50,
      /* 데이터를 아직 안 불렀어도(시나리오 카드) 관리자 여부만으로 제2부 공개를 알린다 */
      part2Open: adminOn(),
    };
  }
  /* 표지 제목 5연타 — 관리자 모드와 열전 입구를 함께 연다 (expedition.js 가 부른다) */
  SK.adminUnlock = function (silent) {
    SK.adminMode = true;
    reveal();
    var exp = document.getElementById('btn-expedition');
    if (exp) exp.hidden = false;
    if (!silent && SK.toast) SK.toast('🔓 관리자 모드 — 시나리오 화면 2막에 🐯 엄백호전 입구가 있습니다');
    if (!silent) devMenu();
  };
  /* 개발 입구 — 5연타 직후 어디로 갈지 한 번에 고른다 */
  function devMenu() {
    if (!SK.modal) return;
    var m = SK.modal({
      kicker: 'DEV · 관리자 모드',
      title: '어디로 들어갈까',
      body: '<p class="modal-p">열전 《엄백호전》은 시나리오 화면의 2막 카드에서 들어갑니다(1부 1~10화 공개). 원정 시나리오는 개발 중 콘텐츠입니다.</p>',
      actions: [
        { label: '🐯 엄백호전', primary: true, onClick: function () { open(); } },
        { label: '⚔️ 원정 시나리오', onClick: function () { if (window.Expedition) window.Expedition.open(); } },
        { label: '닫기', ghost: true },
      ],
    });
    return m;
  }
  SK.StoryYan = {
    open: open, close: close, isOpen: function () { return isOpen; }, progress: progress, preload: preload,
    startChapter: startChapter, unlock: reveal, devMenu: devMenu,
    /* v6.76 — 전투 이탈 복구 (스냅샷 → 그 화 다시 열기 · 이벤트 진행 상태) */
    resumeBattle: resumeBattle, snapState: snapState, applySnapState: applySnapState,
    /* battle.js 가 부르는 두 자리 — 열전 전투의 이벤트와 결산 */
    battleTick: battleTick, battleEnd: battleEnd,
    /* v6.20 — 아군이 걸음을 옮길 때마다 매복 구역 진입을 본다 (battle.js moveUnit) */
    battleMove: battleMove,
    /* v6.20 — 작전(전략 분기) 검수 훅 */
    plansOf: plansOf,
    planOf: function (chId) { var ch = chapterOf(chId); return planOf(ch); },
    pickPlan: function (chId, id) { return pickPlan(chapterOf(chId), id); },
    planId: function (chId) { var p = planOf(chapterOf(chId)); return p ? p.id : null; },
    /* v6.21 — 빨강/파랑 결의 검수 훅 */
    choice: function (chId) { var c = choicePickOf(chapterOf(chId)); return c ? c.id : null; },
    pickChoice: function (chId, id) { return pickChoice(chapterOf(chId), id); },
    gifts: giftFlags,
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
  /* v6.37 — 제2부 공개 판정. 관리자 모드(?admin=1·?story=1·5연타)에서는 11~20화도 열린다. */
  function chapterOpenToUser(ch) {
    if (!ch) return false;
    var end = Number(PUBLIC_PART_END) || 10;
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
    var list = ((data && data.chapters) || []).filter(function (c) { return c.era === eraId && c.stage; });
    if (!list.length) return false;
    return list.every(function (c) { return !chapterOpenToUser(c); });
  }
  /* v6.24 — 1부(1~10화)만 공개된 전체 50관문 대장정을 화면에 드러낸다.
     숫자 정본은 data/story_yan.json 의 series.total 하나이고, 없으면 공개 화 수로 줄여서 동작한다. */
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
      part3End: Number(s.part3End) || all,
      part4End: Number(s.part4End) || all,
      part5End: Number(s.part5End) || total,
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
  /* v6.24 — 1부 다음 구간(예: 제11~18화 강동 패권 완결)을 줄로 보여 준다 */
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
    /* v6.37 — 관리자 모드에서는 제2부(11~20화)의 출판 잠금이 자동으로 풀린다 */
    if (adminOn() && Number(ch.no) > (Number(PUBLIC_PART_END) || 10)) return true;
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
      var to = rw.to || 'yanbaihu';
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
    load().then(function (ok) {
      if (!ok) {
        if (SK.toast) SK.toast('열전 데이터를 불러오지 못했습니다. 잠시 뒤 다시 여세요.');
        return;
      }
      refreshHeroes();
      var cur = document.querySelector('.screen.active');
      openedFrom = cur ? cur.id : null;
      /* v6.25 — 시나리오 화면에서 들어왔으면 뒤로 버튼도 '시나리오'로 맞춘다 */
      var backBtn = document.getElementById('sy-back');
      if (backBtn) {
        var fromSc = openedFrom === 'screen-scenario';
        backBtn.textContent = fromSc ? '← 2막' : '← 표지';
        backBtn.setAttribute('aria-label', fromSc ? '시나리오 화면으로 돌아가기' : '표지로 돌아가기');
      }
      isOpen = true;
      reveal();
      /* 들어올 때는 이어서 할 화의 시대부터 보여 준다 (전부 깼으면 마지막 화의 시대) */
      var nc = nextChapter();
      if (nc && nc.era) curEra = nc.era;
      render();
      SK.show('screen-story');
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
    /* v6.72 (2026-12-10 사용자 확정) — 유저용/관리자용 문구 분리.
       일반 유저에게는 '총 50관문 대장정'·'5화씩 순차 업데이트' 같은 운영·분량 계획을 적지 않는다.
       내부 계획 문구는 관리자 모드(?admin=1·표지 5연타)에서만 보인다. */
    var serHead = seriesInfo();
    try {
      var sm = document.querySelector('#screen-story .sy-heading small');
      if (sm) sm.textContent = adminOn()
        ? '열전 · 총 ' + serHead.total + '관문 대장정'
        : '열전 · 산적에서 천하로';
      var chSm = document.querySelector('#screen-story [data-pane="chapters"] .sy-sec-h small');
      if (chSm) chSm.textContent = adminOn()
        ? '총 ' + serHead.total + '화 · 5화씩 순차 업데이트'
        : '1화부터 차례대로';
      var roadH = document.querySelector('#screen-story [data-pane="road"] .sy-sec-h');
      if (roadH) roadH.textContent = adminOn()
        ? '줄거리 · ' + serHead.total + '화 대장정'
        : '줄거리 · 산적에서 천하로';
    } catch (e) { /* ignore */ }
    var badge = document.getElementById('sy-clear-badge');
    if (badge) {
      /* v6.24 — '10화로 끝'이 아니라 '1부 5 / 10 · 총 50화' 로 보이게 */
      var ser = seriesInfo();
      /* v6.67 — 배지 문구를 실제 공개 범위에 맞춘다. 예전엔 '구현'(관리자 선행 포함)으로 판단해
         일반 유저 화면에도 '제1~2부 0/10'처럼 2부가 열린 것처럼 보였다(카드 '1부 1~10화'와 불일치).
         이제 '공개된 화(ser.released)'가 1부 끝을 넘을 때만 '제1~2부'로 적는다. */
      var partTxt = ser.released > (Number(ser.part4End) || 42) ? '제1~5부'
        : ser.released > (Number(ser.part3End) || 34) ? '제1~4부'
        : ser.released > ser.part2End ? '제1~3부'
        : ser.released > ser.partEnd ? '제1~2부' : ser.part;
      /* v6.72 — 총 화수·남은 관문은 관리자 모드에서만 */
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
    var start = document.getElementById('sy-start');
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
    var btn = document.getElementById('sy-dev');
    if (!btn) return;
    btn.hidden = !adminOn();
    btn.classList.toggle('on', devOpen);
    btn.textContent = devOpen ? '🔓 DEV 전체 열기 · 켜짐' : '🔓 DEV 전체 열기';
  }
  function renderCast() {
    var box = document.getElementById('sy-cast');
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
    var box = document.getElementById('sy-chapters');
    if (!box) return;
    /* v6.72 — 일반 유저의 화 목록은 '지금 열린 화'까지만. 11~20화(선행 구현분) 카드는
       관리자 모드에서만 보여 준다(제목·보스 스포 방지). 다음 이야기는 아래 예고 카드 하나로만. */
    var shownChapters = (data.chapters || []).filter(function (c) {
      if (!c.stage) return adminOn();
      return chapterOpenToUser(c) || adminOn();
    });
    var listHtml = shownChapters.map(function (c) {
      var playable = !!c.stage;
      /* v6.37 — 제2부(11~20화)는 출시 전 일반 유저에게 잠금. 관리자 모드에서는 열린다 */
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
        btn = adminOn()
          ? '<p class="sy-ch-note">' + esc(seriesInfo().part2) + '(' + (seriesInfo().partEnd + 1) + '~' + seriesInfo().part2End + '화)는 다음 업데이트에서 열립니다. 제1부의 기록·레벨·보물은 그대로 이어집니다.</p>'
          : '<p class="sy-ch-note">다음 이야기를 준비하고 있습니다. 지금까지의 기록·레벨·보물은 그대로 이어집니다.</p>';
      } else if (playable && !open) {
        /* v7.33 — 앞 화 미클리어 화로 건너뛰는 DEV 출진 버튼을 없앴다 (미클리어면 그냥 잠김) */
        btn = '<p class="sy-ch-note">🔒 잠김 — 이전 화를 클리어하면 열립니다.</p>';
      } else if (playable && !open) {
        btn = '<p class="sy-ch-note">앞 화를 먼저 클리어하면 열립니다.</p>';
      } else {
        btn = adminOn()
          ? '<p class="sy-ch-note">제' + (nextUnbuiltNo()) + '화 이후는 다음 업데이트에서 이어집니다.</p>'
          : '<p class="sy-ch-note">다음 이야기를 준비하고 있습니다.</p>';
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
        + (c.gimmick ? '<p class="sy-ch-gim">⚙ ' + esc(c.gimmick) + ' · 작전 ' + (c.plans || []).length + '가지</p>' : '')
        + '<p class="sy-ch-teaser">' + esc(c.teaser || '') + '</p>'
        + rwTxt + recTxt
        + btn
        + '</article>';
    }).join('');
    /* v6.24 — 10화 아래 잠긴 예고 카드: 전체 50관문 중 1부만 공개됐다는 것을 화 목록에서 바로 보여 준다
       v6.72 — 그 계획(제11~50화·남은 관문·부 목록)은 관리자 모드에서만. 일반 유저는 '다음 이야기 · 준비 중' 하나. */
    var ser = seriesInfo();
    var nextHtml = !ser.remain ? '' : (adminOn()
      ? '<article class="sy-ch next-part" data-part="next" aria-label="다음 부 예고">'
        + '<div class="sy-ch-top"><span class="sy-ch-label soon">제' + ser.nextNo + '~' + ser.total + '화</span>'
        + '<b class="sy-ch-title">' + esc(ser.nextTitle) + '</b>'
        + '<em class="sy-ch-lock">🔒 ' + esc(ser.nextWhen) + '</em></div>'
        + '<p class="sy-ch-act">총 ' + ser.total + '관문 중 ' + esc(ser.part) + '·' + esc(ser.part2) + '(1~' + ser.implemented + '화) 구현 · 남은 ' + ser.remain + '관문</p>'
        + (ser.nextDesc ? '<p class="sy-ch-teaser">' + esc(ser.nextDesc) + '</p>' : '')
        + partsRows(ser, 'sy-ch-nextlist')
        + '<p class="sy-ch-note">제' + ser.nextNo + '화는 다음 업데이트에서 열립니다. 여기까지의 기록·레벨·보물은 그대로 이어집니다.</p>'
        + '</article>'
      : '<article class="sy-ch next-part" data-part="next" aria-label="다음 이야기 예고">'
        + '<div class="sy-ch-top"><span class="sy-ch-label soon">다음 이야기</span>'
        + '<b class="sy-ch-title">강동 너머, 새 이야기</b>'
        + '<em class="sy-ch-lock">🔒 준비 중</em></div>'
        + '<p class="sy-ch-act">지금 ' + ser.released + '화까지 열려 있습니다</p>'
        + '<p class="sy-ch-note">제' + (ser.released + 1) + '화부터 이어집니다. 기록·레벨·보물은 그대로 이어집니다.</p>'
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
    var box = document.getElementById('sy-road');
    if (!box) return;
    /* v6.72 — 일반 유저에게는 지금 열린 화까지의 막만 보여 준다.
       11화 이후(제5~9막)는 앞으로의 계획이므로 관리자 모드에서만. */
    var rows = (data.roadmap || []);
    if (!adminOn()) {
      var ser = seriesInfo();
      rows = rows.filter(function (r) {
        var m = String(r.note || '').match(/(\d+)\s*~/);
        var start = m ? Number(m[1]) : 999;
        return start <= ser.released;
      });
    }
    /* v7.33 — 도달하지 않은 막은 제목·연도를 가리고 '🔒 제N막 · 미개방'만 */
    box.innerHTML = rows.map(function (r, i) {
      if (!roadReached(r)) {
        return '<li class="sy-rd-lock"><span class="sy-rd-n">🔒</span><div><b>'
          + esc(lockTag(r.title) ? lockTag(r.title) + ' · 미개방' : '다음 이야기 · 미개방') + '</b><small>이전 막을 클리어하면 열립니다</small></div></li>';
      }
      return '<li><span class="sy-rd-n">' + (i + 1) + '</span><div><b>' + esc(r.title) + '</b><small>' + esc(r.note) + '</small></div></li>';
    }).join('');
  }


  /* ═══════════════════ v6.19 — 조조전식 대기실 ═══════════════════ */

  function renderCoin() {
    var el = document.getElementById('sy-coin');
    if (el) el.innerHTML = '💰 <b>' + coinOf() + '</b>';
  }

  /* ── ① 시대 연표 배너 ───────────────────────────────────── */
  function renderEra() {
    var box = document.getElementById('sy-era');
    if (!box) return;
    var list = (data && data.eras) || [];
    /* v6.72a — 일반 유저의 연표에는 아직 하나도 열리지 않은 막(제5~7막 = 11~20화)을 두지 않는다.
       막 제목·연도만 봐도 다음 이야기가 드러나므로 관리자 모드에서만 보인다. */
    if (!adminOn()) {
      var openList = list.filter(function (e) { return !isLockedEra(e.id); });
      if (openList.length) list = openList;
    }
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
    var box = document.getElementById('sy-fresh');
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

  /* ── ② 강동 지도 + 거점 핀 ──────────────────────────────── */
  function renderMap() {
    var box = document.getElementById('sy-pins');
    var svg = document.getElementById('sy-map-route');
    if (!box || !data || !data.map) return;
    var allPins = data.map.pins || [];
    var next = nextChapter();
    /* v6.37 — 20개 핀을 한 지도에 다 얹으면 겹치므로 지금 시대(막)의 핀만 그린다.
       시대 칩을 누르면 그 막의 거점·행군 경로로 바뀐다. */
    var pins = allPins.filter(function (p) { var ch = chapterOf(p.ch); return ch && ch.era === curEra; });
    /* v7.02 — 제3~5부(중원·하북·관중)는 강동 지도 밖이라 핀이 없다. 예전에는 핀이 없으면
       강동 핀 전체를 대신 그려 '낙양'이 강동 위에 찍히는 것처럼 보였다.
       이제 핀이 없는 시대는 핀·행군로를 지우고 '지도 밖 원정로' 안내만 남긴다. */
    var offMap = pins.length === 0;
    var lastClearedIdx = -1;
    pins.forEach(function (p, i) { if (clearedOf(p.ch)) lastClearedIdx = Math.max(lastClearedIdx, i); });
    /* 지도 위 행군 경로 — 지나온 구간은 금빛, 남은 구간은 흐린 점선 */
    if (svg) {
      var pts = pins.map(function (q) { return q.x + ',' + q.y; }).join(' ');
      var donePts = pins.slice(0, Math.max(1, lastClearedIdx + 1)).map(function (q) { return q.x + ',' + q.y; }).join(' ');
      svg.innerHTML = '<polyline class="sy-rt-base" points="' + pts + '" vector-effect="non-scaling-stroke"></polyline>'
        + '<polyline class="sy-rt-done" points="' + donePts + '" vector-effect="non-scaling-stroke"></polyline>';
    }
    if (offMap) {
      box.innerHTML = '<div class="sy-pins-off"><b>강동 지도 밖</b>'
        + '<span>' + esc((eraOf(curEra) || {}).year || '') + ' · ' + esc((eraOf(curEra) || {}).label || '')
        + ' — 중원·하북·관중 원정은 아래 화 목록에서 고르세요</span></div>';
    } else box.innerHTML = pins.map(function (p, i) {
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
    var lab = document.getElementById('sy-map-label');
    var note = document.getElementById('sy-map-note');
    if (lab) lab.textContent = offMap
      ? ((eraOf(curEra) || {}).label || '지도 밖') + ' · 원정로'
      : (data.map.label || '강동 · 오군 일대');
    if (note) note.textContent = offMap
      ? '강동 지도 밖 — 중원·하북·관중 원정은 아래 화 목록에서 고르세요'
      : (data.map.note || '');
    var art = document.getElementById('sy-map-art');
    if (art && data.map.art) art.src = data.map.art;
  }

  function flashPin(chId) {
    var box = document.getElementById('sy-pins');
    if (!box) return;
    var pin = box.querySelector('.sy-pin[data-ch="' + chId + '"]');
    if (!pin) return;
    pin.classList.add('flash', 'sel');
    setTimeout(function () { pin.classList.remove('flash'); }, 1300);
    box.querySelectorAll('.sy-pin.sel').forEach(function (p) { if (p !== pin) p.classList.remove('sel'); });
    curEra = (chapterOf(chId) || {}).era || curEra;
    var lab = document.getElementById('sy-map-note');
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
     v6.21 — 5화(오성 점령) 전에는 산적 소굴, 클리어 뒤에는 오성 본진 대청으로 바뀌다. */
  function denScene() {
    var den = (data && data.den) || {};
    var hall = den.hall || null;
    var on = !!(hall && clearedOf(hall.switchAfter || 'yan_05'));
    return {
      on: on,
      art: on ? hall.art : den.art,
      tag: on ? (hall.tag || '오성 본진') : '산적 소굴',
      label: on ? (hall.label || '오성 본진 · 대청') : (den.label || '오군 산채 · 막사'),
      note: on ? (hall.note || den.note) : den.note,
      merchant: den.merchant || {},
    };
  }
  function renderDen() {
    var stage = document.getElementById('sy-den-stage');
    if (!stage || !data || !data.den) return;
    var sc = denScene();
    var denEl = document.getElementById('sy-den');
    if (denEl) denEl.classList.toggle('hall', sc.on);
    var art = document.getElementById('sy-den-art');
    if (art && sc.art) art.src = sc.art;
    var tag = document.getElementById('sy-den-tag-label');
    if (tag) tag.textContent = sc.tag;
    var lab = document.getElementById('sy-den-label');
    if (lab) lab.textContent = sc.label;
    var note = document.getElementById('sy-den-note');
    if (note) note.textContent = sc.note;
    var all = members();
    var n = all.length;
    /* v6.37 — 제2부까지 다 합류하면 17인. 390px 무대에 17기를 세우면 이름표가 겹치므로
       무대에는 9기 + '＋N명 더' 자리만 세우고, 나머지는 장수 탭에서 본다. */
    var MAX_SCENE = 10;
    var ids = n > MAX_SCENE ? all.slice(0, MAX_SCENE - 1) : all;
    var moreN = n - ids.length;
    var cn = document.getElementById('sy-den-n');
    if (cn) cn.textContent = n + '인';
    var castN = document.getElementById('sy-cast-n');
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
      return '<button type="button" class="sy-sd' + (id === 'yanbaihu' ? ' lord' : '') + (isBack ? ' back' : '') + '" data-cast="' + id + '" '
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
    var mchHtml = '<button type="button" class="sy-mch" id="sy-merchant" aria-label="' + esc(mch.title || '산채 상인') + ' 상점 열기">'
      + '<span class="sy-mch-sign">상인</span>'
      + '<img src="' + (mch.art || 'assets/story/yan/merchant.webp') + '" alt="">'
      + '<span class="sy-mch-tag"><b>' + esc(mch.name || '행상') + '</b><i>상점</i></span>'
      + '</button>';
    stage.innerHTML = slotHtml + sdHtml + moreHtml + mchHtml;
    stage.querySelectorAll('.sy-sd').forEach(function (b) {
      b.onclick = function () { openHero(b.dataset.cast); };
    });
    var more = document.getElementById('sy-more-cast');
    if (more) more.onclick = function () { setTab('cast'); };
    var mb = document.getElementById('sy-merchant');
    if (mb) mb.onclick = function () { openShop(); };
  }

  /* ── 탭 ────────────────────────────────────────────────── */
  function renderTabs() {
    var nav = document.getElementById('sy-tabs');
    if (!nav) return;
    nav.querySelectorAll('button[data-tab]').forEach(function (b) {
      b.classList.toggle('on', b.dataset.tab === curTab);
      b.onclick = function () { setTab(b.dataset.tab); };
    });
    document.querySelectorAll('#screen-story .sy-pane').forEach(function (p) {
      p.hidden = p.dataset.pane !== curTab;
    });
  }
  function setTab(name) {
    curTab = name || 'chapters';
    renderTabs();
    var sc = document.getElementById('sy-scroll');
    if (sc) {
      var nav = document.getElementById('sy-tabs');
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
    var box = document.getElementById('sy-eracut');
    if (!box) { if (cb) cb(); return; }
    var art = document.getElementById('sy-eracut-art');
    if (art) art.style.backgroundImage = 'url("assets/story/yan/era_scroll.webp")';
    var seal = document.getElementById('sy-eracut-seal');
    var kick = document.getElementById('sy-eracut-kicker');
    var year = document.getElementById('sy-eracut-year');
    var title = document.getElementById('sy-eracut-title');
    var line = document.getElementById('sy-eracut-line');
    var hint = document.getElementById('sy-eracut-hint');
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
    var box = document.getElementById('sy-eracut');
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
    if (!ch.stage) { if (SK.toast) SK.toast(adminOn() ? ('제' + ((ch.no || 0) + 1) + '화는 다음 업데이트에서 이어집니다.') : '다음 이야기를 준비하고 있습니다.'); return; }
    if (!chapterOpenToUser(ch)) {
      if (SK.toast) SK.toast(adminOn() ? '🔒 제2부(11~20화)는 다음 업데이트에서 열립니다 — 제1부의 기록은 그대로 이어집니다.' : '🔒 다음 이야기를 준비하고 있습니다 — 지금까지의 기록은 그대로 이어집니다.');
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
    }).join('') : '<li class="sy-hi-none">보관함이 비었습니다. 산채 상인에게서 사세요.</li>';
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
      kicker: '산채 식구 · ' + roleName(c), title: c.name + ' 상세', wide: true, body: html,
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

  /* ── 산채 상인 상점 ───────────────────────────────────── */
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
      + '<img class="sy-shop-face" src="' + (mch.art || 'assets/story/yan/merchant.webp') + '" alt="">'
      + '<div class="sy-shop-hi"><b>' + esc(mch.name || '행상 진씨') + '</b><em>' + esc(mch.title || '산채 상인') + '</em>'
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
      kicker: '산채 상인 · 열전 군자금', title: '산채 상점', wide: true,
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
    /* v7.06 — 적 두목 칩이 점선 빈칸으로 보이던 문제(실플레이 QA 3-7).
       무대가 준 초상 → 이름으로 903명 명부(SK.ART) → 병과 공용 얼굴 순으로 찾아 넣는다. */
    var foePt = foe ? foePortraitOf(foe) : null;
    /* v6.40 — 출진 편성 칩: 군주(필수) + 참전 인원 + 대기 인원. 상한(maxDeploy)이 찰 때까지 고른다. */
    var maxD = maxDeployOf(ch);
    var order = squadOrder(ch);
    var rest = order.filter(function (id) { return MUST_DEPLOY.indexOf(id) < 0 && id !== joinCast; });
    var onList = rest.filter(function (id) { return party.indexOf(id) >= 0; });
    var offList = rest.filter(function (id) { return party.indexOf(id) < 0; });
    function benchChip(id, on) {
      var h = heroById(id) || {};
      return '<button type="button" class="sy-bench' + (on ? ' on' : '') + '" data-bench="' + id + '">'
        + '<img src="' + SK.ptSrc(h.portrait) + '" alt=""><b>' + esc(h.name) + '</b><i>Lv.' + (h.lv || 1) + '</i>'
        + '<em>' + (on ? '참전' : '대기') + '</em></button>';
    }
    var mustChip = MUST_DEPLOY.filter(function (id) { return order.indexOf(id) >= 0; }).map(function (id) {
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
      + (foe ? '<span class="sy-bp foe tf">'
        + (foePt ? '<img src="' + SK.ptSrc(foePt) + '" alt="' + esc(foe.name) + '">' : '')
        + '<em>' + esc(foe.name) + '</em><i>Lv.' + (foe.lv || 3) + ' 두목</i></span>' : '')
      + '</div>'
      + choiceHtml(ch)
      + (chips ? benchHtml : '')
      + '<ul class="sy-brief-list">' + (ch.brief || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>'
      + '<p class="sy-brief-goal">🎯 ' + esc(ch.objective) + '</p>'
      + supTxt + rcTxt
      + '</div>';
  }
  /* v7.06 — 브리핑 적 두목 초상 찾기: 무대 지정 → 이름(903명 명부) → 병과 공용 그림 */
  function foePortraitOf(foe) {
    if (!foe) return null;
    if (foe.portrait) return foe.portrait;
    var nm = String(foe.name || '');
    var key = nm.split('·')[0].trim();
    var names = [nm, key];
    for (var i = 0; i < names.length; i++) {
      var n = names[i];
      if (!n) continue;
      if (SK.artPortrait) { var a = SK.artPortrait(n); if (a) return a; }
      var art = SK.ART && SK.ART[n];
      if (art && art.portrait) return art.portrait;
    }
    try { if (SK.genPortrait) return SK.genPortrait({ name: nm, cls: foe.cls, tier: 'A' }); } catch (e) { /* ignore */ }
    return null;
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
              if (MUST_DEPLOY.indexOf(was[i]) < 0) { dropId = was[i]; break; }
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

  function startChapter(chId, opt) {
    opt = opt || {};
    load().then(function (ok) {
      if (!ok) { if (SK.toast) SK.toast('열전 데이터를 불러오지 못했습니다.'); return; }
      var ch = chapterOf(chId);
      if (!ch || !ch.stage) { if (SK.toast) SK.toast('아직 준비 중인 화입니다.'); return; }
      if (!chapterOpenToUser(ch)) { if (SK.toast) SK.toast(adminOn() ? '🔒 제2부(11~20화)는 다음 업데이트에서 열립니다.' : '🔒 다음 이야기를 준비하고 있습니다.'); return; }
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
    /* v6.24 — 두목이 아닌 적장도 자기 이름·초상으로 말한다 (예: 주유·여몽·주혼) */
    if (L.who) {
      var st2 = (data.stage || {})[(ch && ch.stage) || ''] || {};
      var e2 = (st2.enemies || []).filter(function (e) { return e.name === L.who; })[0] || {};
      return { name: L.who, portrait: e2.portrait || (SK.CLASS_PORTRAIT && SK.CLASS_PORTRAIT[e2.cls || 'sanjeok']) || 'gen_sanjeok' };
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
     · battle.js 의 스냅샷에 화 id와 이벤트 진행 상태(stageState)를 남기고,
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
  /* 스냅샷으로 그 화를 다시 연다 (이어하기·자동 결산) */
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
    stageState = { joinDone: joinAlready, bossDone: false, rivalDone: false, chapter: ch.id, party: party.slice(),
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
        id: 'yan', chapter: ch.id, name: '🐯 ' + ch.title,
        lvCap: LV_CAP,   /* v7.12 — 책략 창이 이 열전의 레벨 상한을 알고 '열리지 않는 책략'을 구분한다 */
        objective: ch.objective || '적 두목을 격파하라',
        turns: ch.turns || 15,
        bossWin: true,
        map: stage.map || '__yan01',
        heroes: heroes,
        enemies: stage.enemies || [],
        /* v7.06 — 무대별 난이도 톱니 보정(23~37화 +8% · 48화 −6%)과 눈보라 연출 */
        tune: Number(stage.tune) > 0 ? Number(stage.tune) : 1,
        weather: stage.weather || null,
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
     · 데이터: data/story_yan.json chapters[n].tutorial.tips[key] = {ic,t,x}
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

  function battleTick(B) {
    if (!B || !B.story || !stageState || B.over) return;
    var stage = B.story.stage || {};
    var ch = B.story.chapter || chapterNow || {};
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
    /* ② 첫 조우 설전 (2화 주태) — 이름이 맞는 적 2칸 안에 아군이 오면 1회 */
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
     data 의 chapter.duels = [{ foe:'손책', cast:'yanbaihu', dist:2, kind:'duel'|'talk',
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
      if (i >= item.lines.length) {
        dlgBusy = false;
        unlockDlg();
        dlgModal = null;
        dlgQ.shift();
        try { if (item.done) item.done(); } catch (e) { console.warn('열전 대사 뒤 처리 실패', e); }
        setTimeout(pumpLines, 80);
        return;
      }
      var L = item.lines[i++];
      var sp = speakerOf(L, item.opt.chapter || chapterNow || {});
      var last = i >= item.lines.length;
      dlgModal = SK.modal({
        battleOk: true,
        kicker: item.opt.kicker || '열전 · 엄백호전',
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
  /* 전투가 끊기면 남은 대사 큐를 버린다 (끝난 판의 대사가 결과 창 위에 뜨지 않게)
     v7.06 — 큐뿐 아니라 **지금 떠 있는 대사 창**까지 닫는다. 예전에는 두목 조우 컷신이
     뜬 채로 같은 턴에 두목이 쓰러지면 그 창이 스택에 남아, 승리 창·엔딩 창과 겹쳐
     [다음 ▸]을 눌러도 반응이 없는 것처럼 보였다(실플레이 QA #15238 P1). */
  function clearDialogue() {
    dlgQ = [];
    dlgBusy = false;
    unlockDlg();
    if (dlgModal) {
      try { dlgModal.close(); } catch (e) { /* ignore */ }
      dlgModal = null;
    }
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
      var to = rw.to || 'yanbaihu';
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
  /* v6.21 — 본편 연계 특전 플래그. app.js(SK.StoryGift)가 이 키를 읽는다. */
  var GIFT_KEY = 'samgukji-jojo-story-gift-v1';
  function markGift(level) {
    try {
      var raw = localStorage.getItem(GIFT_KEY);
      var o = raw ? JSON.parse(raw) : null;
      if (!o || typeof o !== 'object') o = {};
      if (!o[level]) { o[level] = { at: Date.now() }; localStorage.setItem(GIFT_KEY, JSON.stringify(o)); }
    } catch (e) { /* ignore */ }
  }
  function giftFlags() {
    try {
      var raw = localStorage.getItem(GIFT_KEY);
      var o = raw ? JSON.parse(raw) : null;
      return { five: !!(o && o.five), ten: !!(o && o.ten) };
    } catch (e) { return { five: false, ten: false }; }
  }
  function giftHtml() {
    var g = giftFlags();
    if (!g.five && !g.ten) return '';
    var rows = [];
    if (g.five) rows.push('<li class="on">🎁 <b>5화 완주 특전</b> — 「호피망토」 본편 보물 지급</li>');
    if (g.ten) rows.push('<li class="on">🏆 <b>1부(1~10화) 완료 특전</b> — 「옥새」 + 엄백호 특전(금·군량)</li>');
    if (!g.ten) rows.push('<li>🔒 10화를 완주하면 최종 특전이 열립니다</li>');
    return '<div class="sy-gift-box"><b>본편 연계 특전</b><ul>' + rows.join('') + '</ul>'
      + '<small>본편 지도로 들어가면 자동으로 지급됩니다.</small></div>';
  }
  function renderGift() {
    var box = document.getElementById('sy-gift');
    if (!box) return;
    var h = giftHtml();
    box.innerHTML = h;
    box.hidden = !h;
  }
  function battleEnd(report, storyInfo) {
    var ch = chapterNow || (storyInfo && storyInfo.chapter) || {};
    lastReport = report;
    clearDialogue();          /* v6.21 — 끝난 판의 남은 대사를 버린다 */
    if (tutEl) tutEl.classList.remove('show');   /* v6.44 — 튜토리얼 카드 정리 */
    if (!report) return;
    if (report.win) {
      var wasCleared = clearedOf(ch.id || 'yan_01');
      var rc = recruitOf(ch.id);
      var willRecruit = !!(rc && rc.cast && !joinedOf(rc.cast));
      saveChoice(ch);         /* v6.21 — 빨강/파랑 결의를 기록 */
      if (ch.id === 'yan_05') markGift('five');
      if (ch.id === 'yan_10') markGift('ten');
      var rec = markClear(ch.id || 'yan_01', report);
      var gain = awardProgress(ch, report, wasCleared);
      renderGift();
      playLines(ch.outro || [], { kicker: '승리 · ' + (report.reason ? report.reason + ' · ' : '') + (ch.title || ''), chapter: ch, lastLabel: '열전으로 ▸' }, function () {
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
        title: '산채로 물러났다',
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
          { label: '다시 도전', primary: true, onClick: function () { startChapter(ch.id || 'yan_01'); } },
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
    if (tact.boomN) tactChips.push('기름통 폭발 ×' + tact.boomN);
    if (tact.fedCut) tactChips.push('군량고 차단 ×' + tact.fedCut);
    if (tact.beaconTaken) tactChips.push('봉화대 점령');
    if (tact.trapCleared) tactChips.push('함정 해제 ×' + tact.trapCleared);
    if (tact.trapN) tactChips.push('함정 피해 ×' + tact.trapN);
    var amb = (stageState && stageState.amb) || [];
    var ambRevealed = amb.filter(function (a) { return a.revealed; }).length;
    var ambSprung = amb.filter(function (a) { return a.done && !a.revealed; }).length;
    if (ambRevealed) tactChips.push('복병 간파 ×' + ambRevealed);
    if (ambSprung) tactChips.push('복병 기습 ×' + ambSprung);
    var duelsDone = ((stageState && stageState.duels) || []).filter(function (d) { return d && d.done && !d.missing; }).length;
    if (duelsDone) tactChips.push('인접 설전·일기토 ×' + duelsDone);
    var tactHtml = tactChips.length ? '<div class="sy-win-tact">' + tactChips.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' : '';
    var hpLine = (report.allies || []).map(function (a) {
      var pct = a.alive ? Math.round(a.maxHp ? Math.max(0, Math.min(1, a.hp / a.maxHp)) * 100 : 0) + '%' : '이탈';
      /* v6.36 — % 옆에 개인 체력·기력 실제 수치를 함께 적는다 */
      var hpAbs = a.alive ? '<em>HP ' + Math.round(a.hp) + '/' + Math.round(a.maxHp) + (a.maxMp ? ' · MP ' + Math.round(a.mp || 0) + '/' + Math.round(a.maxMp) : '') + '</em>' : '';
      return '<span class="sy-vp' + (a.alive ? '' : ' down') + '">' + esc(a.name) + '<i>' + pct + '</i>' + hpAbs + '</span>';
    }).join('');
    var gainLine = '';
    if (gain) {
      var upTxt = gain.ups.length
        ? gain.ups.map(function (u) { return '<span class="sy-lvup">⬆ ' + esc(u.name) + ' Lv.' + u.from + ' → <b>Lv.' + u.to + '</b></span>'; }).join('')
        : '<p class="sy-gain-note">레벨은 그대로 — 경험치는 다음 화로 이어집니다.</p>';
      gainLine = '<div class="sy-gain">'
        + '<div class="sy-gain-top"><span class="sy-gain-exp">EXP +' + gain.exp + '</span><span class="sy-gain-party">참전 ' + gain.party.length + '명</span></div>'
        + upTxt
        + (gain.treasure ? '<div class="sy-gain-tre"><b>' + esc(gain.treasure.name) + '</b> → ' + esc(gain.treasure.toName) + '<i>' + esc(gain.treasure.effect || '') + '</i></div>' : '')
        + (gain.coin ? '<div class="sy-gain-coin">군자금 +' + gain.coin + ' <span>보유 ' + coinOf() + '</span></div>' : '')
        + (gain.recruit ? '<div class="sy-gain-rec"><b>' + esc(gain.recruit.name) + '</b> 등용 — 산적 소굴에 합류했습니다</div>' : '')
        + '</div>';
    }
    SK.modal({
      kicker: ch.act + ' · ' + ch.label + ' 클리어' + ((ch.reward && ch.reward.title) ? ' · ' + ch.reward.title : ''),
      title: ch.title + ' — 승리!',
      wide: true,
      body: '<div class="sy-win">'
        + '<p class="sy-win-reason">승리 사유: ' + esc(report.reason || '적 두목 격파') + '</p>'
        + '<p class="sy-win-line">' + (report.bossDown ? '적 두목이 쓰러졌습니다 — 남은 잔당은 스스로 물러납니다. ' : '')
        + (ch.id === 'yan_10' ? '레벨과 보물은 다음 이야기로 그대로 이어집니다.'
          : (ch.id === 'yan_20' ? '제2부의 마지막 성문이 열렸습니다. 레벨과 보물은 다음 부로 이어집니다.'
            : (ch.id === 'yan_50' ? '오십 화의 마지막 문이 열렸습니다. 엄백호전이 여기서 완결됩니다.'
              : '다음 화에서도 레벨과 보물이 그대로 이어집니다.'))) + '</p>'
        + '<div class="sy-win-row"><span>' + report.turns + '턴</span><span>격파 ' + (report.kills || 0) + '부대</span><span>최고 기록 ' + (rec && rec.best ? rec.best + '턴' : report.turns + '턴') + '</span></div>'
        + ((report.envKills || 0) > 0 ? '<p class="sy-win-env">환경·함정·화공으로 쓰러진 적 <b>' + report.envKills + '부대</b>도 격파에 포함</p>' : '')
        + tactHtml
        + '<div class="sy-win-hp">' + hpLine + '</div>'
        + gainLine
        + (next.title ? '<div class="sy-next"><em>' + esc(partEndLabelOf(ch, next)) + '</em><b>' + esc(next.title) + '</b><p>' + esc(next.text || '') + '</p></div>' : '')
        + '</div>',
      actions: (ch.id === 'yan_10')
        ? [
          { label: '1부 완결 엔딩', primary: true, onClick: function () { showFinale(ch); } },
          { label: '열전으로', ghost: true, onClick: function () { open(); } },
        ]
        : (ch.id === 'yan_20')
          ? [
            { label: '제2부 완결 엔딩', primary: true, onClick: function () { showFinale2(ch); } },
            { label: '열전으로', ghost: true, onClick: function () { open(); } },
          ]
          : (ch.id === 'yan_50')
          ? [
            { label: '🐯 대단원 엔딩', primary: true, onClick: function () { showFinale50(ch); } },
            { label: '열전으로', ghost: true, onClick: function () { open(); } },
          ]
          : [
          { label: '열전으로', primary: true, onClick: function () { open(); } },
          { label: '다시 출진', ghost: true, onClick: function () { startChapter(ch.id || 'yan_01'); } },
        ],
      dismissible: false,
    });
  }

  /* ═════════════ v6.21 — 열전 완결 엔딩 (10화) ═════════════
     빨강/파랑 결의에 따라 문구가 갈리고, 본편 특전 안내를 함께 보여 준다. */
  /* v6.24 — '열전 완결(=시리즈 끝)'이 아니라 '1부(1~10화) 완료 · 총 50관문 중 40관문 남음' 으로 보여 준다. */
  function showFinale(ch) {
    var pick = savedChoice('yan_10') || (choicePickOf(ch) || {}).id || 'blue';
    var c = (ch && ch.choice) || {};
    var def = c[pick] || c.blue || {};
    var ending = def.ending || '산적 왕의 깃발이 중원의 문턱에 섰다. 1부는 여기서 막을 내린다.';
    var ser = seriesInfo();
    var g = giftFlags();
    var nm = (data.cast || {}).yanbaihu || {};
    var cleared = clearCount();
    var pct = Math.round(cleared / Math.max(1, ser.total) * 100);
    var pickTxt = pick === 'red' ? '야심의 길(패왕)' : '덕의 길(덕왕)';
    /* v6.37 — 1부를 끝낸 시점에서 다음 부는 11~20화(제2부). 관리자(선행 공개)면 21화부터. */
    var nextNo = ser.released + 1;
    var nextEnd = nextNo <= ser.part2End ? ser.part2End : ser.total;
    var plist = (ser.parts || []).slice();
    if (nextNo <= ser.part2End) {
      plist.unshift({ range: '제' + nextNo + '~' + ser.part2End + '화', title: '강동 너머 — 여강·회남·형주·서주',
        cast: '유훈 · 기령 · 원술 · 황조 · 유표 · 여포',
        note: '강동을 제패한 엄백호가 북상해 하비성 여포까지 겨루는 제2부' + (ser.released < ser.implemented ? ' (관리자 선행 공개)' : ' (다음 업데이트)') });
    }
    var giftRows = [
      '<li class="' + (g.five ? 'on' : '') + '">🎁 5화 완주 — 본편 보물 「호피망토」' + (g.five ? ' ✔' : '') + '</li>',
      '<li class="' + (g.ten ? 'on' : '') + '">🏆 1부(1~10화) 완료 특전 — 「옥새」 + 엄백호 특전(금 +3,000 · 군량 +3,000)' + (g.ten ? ' ✔' : '') + '</li>',
      /* v6.58 — 본판 S급 특전 (js/yan_perk_v658.js 가 명부에 적용) */
      '<li class="' + (g.ten ? 'on' : '') + '">🐯 <b>본판 S급 특전</b> — 엄백호 · 엄여 · 우번이 본편에서 S급으로 시작' + (g.ten ? ' ✔' : '') + '</li>'
    ].join('');
    SK.modal({
      /* v6.72 — 총 관문 수·남은 분량은 관리자 모드에서만. 일반 유저는 '제1부 완료 · 제10화' */
      kicker: adminOn()
        ? esc(ser.finaleKicker) + ' · ' + pickTxt
        : esc(ser.part) + ' 완료 · 제' + ser.released + '화 · ' + pickTxt,
      title: '🏁 엄백호전 제1부 완결 — 천하의 주인은 누구인가',
      wide: true,
      body: '<div class="sy-fin">'
        + '<div class="sy-fin-hero tf"><img src="' + SK.ptSrc(nm.portrait || 'gen_sanjeong') + '" alt="엄백호"></div>'
        + '<p class="sy-fin-end">' + esc(ending) + '</p>'
        + '<div class="sy-fin-part"><div class="sy-fin-part-top"><b>' + esc(ser.part) + ' ' + cleared + '/' + playableChapters().length + '</b>'
        + '<em>' + (adminOn() ? ('총 ' + ser.total + '관문 중 ' + ser.remain + '개 남음')
          : (esc(ser.part) + ' ' + cleared + '화 완주')) + '</em></div>'
        + '<span class="sy-fin-bar"><i style="width:' + Math.max(2, Math.min(100, pct)) + '%"></i></span></div>'
        + '<div class="sy-fin-row"><span>결의 · ' + esc(pickTxt) + '</span><span>군자금 ' + coinOf() + '</span><span>산채 식구 ' + members().length + '인</span></div>'
        + '<div class="sy-fin-gift"><b>본편 연계 특전</b><ul>' + giftRows + '</ul>'
        + '<small>본편 지도로 들어가면 자동으로 지급됩니다.</small></div>'
        + (adminOn()
          ? '<div class="sy-fin-next"><b>다음 이야기 · 제' + nextNo + '~' + nextEnd + '화</b>'
            + '<p>' + esc(ser.nextDesc || ser.nextTitle) + '</p>'
            + partsRows({ parts: plist }, 'sy-fin-next-parts')
            + '</div>'
          : '<div class="sy-fin-next"><b>다음 이야기 · 준비 중</b>'
            + '<p>제' + nextNo + '화부터 이어집니다. 여기까지의 기록·레벨·보물·등용은 그대로 이어집니다.</p>'
            + '</div>')
        + '<p class="sy-fin-thanks">' + esc(adminOn() && ser.finaleThanks
          ? ser.finaleThanks
          : '1화의 산채에서 10화의 강동까지 — 1부를 끝까지 함께해 주셔서 감사합니다.') + '</p>'
        + '</div>',
      actions: [
        { label: '열전으로', primary: true, onClick: function () { open(); } },
        { label: '🐯 표지로', ghost: true, onClick: function () { close(); } },
      ],
      dismissible: false,
    });
  }

  /* ═════════════ v6.37 — 제2부 완결 엔딩 (20화 하비성) ═════════════
     제2부의 결의(빨강 = 중원으로 / 파랑 = 서주 밥상)에 따라 문구가 갈린다. */
  function showFinale2(ch) {
    var pick = savedChoice('yan_20') || (choicePickOf(ch) || {}).id || 'blue';
    var c = (ch && ch.choice) || {};
    var def = c[pick] || c.blue || {};
    var ending = def.ending || '하비성의 문이 열렸다. 서주 너머로 중원이 보인다 — 제2부는 여기서 막을 내린다.';
    var ser = seriesInfo();
    var nm = (data.cast || {}).yanbaihu || {};
    var cleared = clearCount();
    var pct = Math.round(cleared / Math.max(1, ser.total) * 100);
    var pickTxt = pick === 'red' ? '천하의 길(중원으로)' : '서주의 길(밥상부터)';
    var list = (ser.parts || []).slice();
    /* v7.06 — 50화 완결본에서 '제50~50화 · 총 50관문 중 0개 남음' 이 나오던 계산 오류.
       다음 부는 정확히 제21화에서 시작하고, 남은 수는 (총 관문 − 지금까지 클리어)로 센다.
       분모도 구현 화수가 아니라 제2부 끝(20)으로 두어 '제1부·제2부 20/20' 으로 읽히게 한다. */
    var nx = ser.part2End + 1;
    var nextEnd = ser.total;
    var remain = Math.max(0, ser.total - cleared);
    var partEndNo = ser.part2End || 20;
    SK.modal({
      kicker: adminOn()
        ? ser.part2 + ' 완료 · 제' + partEndNo + '화 / 총 ' + ser.total + '관문 · ' + pickTxt
        : ser.part2 + ' 완료 · 제' + partEndNo + '화 · ' + pickTxt,
      title: '🏁 엄백호전 제2부 완결 — 서주 너머, 천하의 문',
      wide: true,
      body: '<div class="sy-fin">'
        + '<div class="sy-fin-hero tf"><img src="' + SK.ptSrc(nm.portrait || 'gen_sanjeong') + '" alt="엄백호"></div>'
        + '<p class="sy-fin-end">' + esc(ending) + '</p>'
        + '<div class="sy-fin-part"><div class="sy-fin-part-top"><b>' + esc(ser.part) + '·' + esc(ser.part2) + ' ' + Math.min(cleared, partEndNo) + '/' + partEndNo + '</b>'
        + '<em>' + (adminOn() ? ('총 ' + ser.total + '관문 중 ' + remain + '개 남음')
          : (esc(ser.part2) + ' ' + Math.min(cleared, partEndNo) + '화 완주')) + '</em></div>'
        + '<span class="sy-fin-bar"><i style="width:' + Math.max(2, Math.min(100, Math.round(Math.min(cleared, partEndNo) / Math.max(1, partEndNo) * 100))) + '%"></i></span></div>'
        + '<div class="sy-fin-row"><span>결의 · ' + esc(pickTxt) + '</span><span>군자금 ' + coinOf() + '</span><span>산채 식구 ' + members().length + '인</span></div>'
        + '<div class="sy-fin-next"><b>다음 이야기 · 제' + nx + '~' + nextEnd + '화</b>'
        + '<p>제2부에서 서주를 얻었습니다 — 중원(제21~34화) · 하북(제35~42화) · 관중(제43~50화)이 이어집니다. 지금까지의 레벨·보물·등용은 그대로 넘어갑니다.</p>'
        + partsRows({ parts: list }, 'sy-fin-next-parts')
        + '</div>'
        + '<p class="sy-fin-thanks">여강 물목에서 하비성까지 — 제2부를 끝까지 함께해 주셔서 감사합니다. 제1부의 특전과 마찬가지로, 여기까지의 레벨·보물·등용은 다음 부로 그대로 이어집니다.</p>'
        + '</div>',
      actions: [
        { label: '열전으로', primary: true, onClick: function () { open(); } },
        { label: '🐯 표지로', ghost: true, onClick: function () { close(); } },
      ],
      dismissible: false,
    });
  }

  /* ═════════════ v7.02 — 승리 창의 다음 화 예고 제목 ═════════════
     부(部)·막이 끝나는 화에서는 '다음 화 예고'가 아니라 그 부의 완결로 적는다. */
  function partEndLabelOf(ch, next) {
    var id = (ch && ch.id) || '';
    if (id === 'yan_10') return adminOn() ? '1부 완결 · 제2부 예고' : '1부 완결 · 다음 이야기 예고';
    if (id === 'yan_20') return '2부 완결 · 다음 부 예고';
    if (id === 'yan_34') return '제3부(제8막) 완결 · 제4부 예고';
    if (id === 'yan_42') return '제4부(제9막) 완결 · 제5부 예고';
    if (id === 'yan_47') return '도원의 합류 · 다음 화 예고';
    if (id === 'yan_49') return '마왕 격파 · 대단원 예고';
    if (id === 'yan_50') return '대단원 · 엄백호전 완결';
    return '다음 화 예고';
  }

  /* ═════════════ v7.02 — 대단원 엔딩 (50화) ═════════════
     오십 화 완결 축하 + 3막(유장전)·4막(동탁전)·5막(공손강전) 예고 연결고리.
     · 유저 화면: 지금 열린 이야기 기준의 문구만
     · 관리자: 총 50관문·남은 분량까지
     v7.08 — 오십 화 완주 → 본판 S급 특전(엄백호·엄여·우번) 안내를 함께 적는다. */
  /* v7.08 — 열전 50화 완주 → 본판 3인 S급 특전 한 줄 (js/story_perk_v708.js)
     이 화를 깬 순간 특전 깃발을 찍고 장수 명부에도 바로 반영한다. */
  function perkNote(key) {
    try { if (SK.StoryPerk && SK.StoryPerk.onFinale) return SK.StoryPerk.onFinale(key); } catch (e) { /* ignore */ }
    return '';
  }
  function showFinale50(ch) {
    var ser = seriesInfo();
    var nm = (data.cast || {}).yanbaihu || {};
    var cleared = clearCount();
    var pct = Math.round(cleared / Math.max(1, ser.total) * 100);
    var people = 0;
    try { people = members().length; } catch (e) { people = 0; }
    /* 3막·4막·5막 예고 — 이 세계의 평행세계 구도 */
    var nextActs = [
      { range: '제3막', title: '유장전 · 익주의 눈물', cast: '유장 · 엄안 · 황권 · 제갈량',
        note: '촉의 주인이 바뀐 뒤, 성도의 창고를 다시 세는 이야기 — 도원의 세 사람이 그 중심에 선다.' },
      { range: '제4막', title: '동탁전 · 마왕의 이십 년', cast: '동탁 · 여포 · 가후 · 이각 · 곽사',
        note: '낙양을 태우고 장안으로 간 마왕의 시점. 그가 세운 것과 버린 것을 이십 년으로 센다.' },
      { range: '제5막', title: '공손강전 · 하북의 눈보라', cast: '공손강 · 전예 · 장연 · 관정',
        note: '원소와 공손찬을 밀어낸 하북의 패자가 겨울을 나는 법 — 불가침의 곡식 조항이 여기서 시작된다.' },
    ];
    SK.modal({
      kicker: adminOn()
        ? esc(ser.finaleKicker || '엄백호전 완결 · 제50화')
        : '엄백호전 완결 · 제50화',
      title: '🏁 엄백호전 대단원 — 천하 백성의 식구',
      wide: true,
      body: '<div class="sy-fin sy-fin50">'
        + '<div class="sy-fin-hero tf"><img src="' + SK.ptSrc(nm.portrait || 'gen_sanjeong') + '" alt="엄백호"></div>'
        + '<p class="sy-fin-end">오군 산채의 산적 왕은 천하 백성의 식구가 되었다. 성문을 부수는 대신 열었고, 창고를 닫는 대신 세었다. 오십 화의 셈이 여기서 끝난다 — 밥은 여전히 짓고 있다.</p>'
        + '<div class="sy-fin-part"><div class="sy-fin-part-top"><b>' + (adminOn() ? '전 50화' : '오십 화') + ' ' + cleared + '/' + ser.total + '</b>'
        + '<em>' + (adminOn() ? ('총 ' + ser.total + '관문 중 ' + ser.remain + '개 남음') : '완결') + '</em></div>'
        + '<span class="sy-fin-bar"><i style="width:' + Math.max(2, Math.min(100, pct)) + '%"></i></span></div>'
        + '<div class="sy-fin-row"><span>군자금 ' + coinOf() + '</span><span>산채 식구 ' + people + '인</span><span>완결 · 제50화</span></div>'
        + '<div class="sy-fin-gift"><b>오십 화를 끝낸 증표</b><ul>'
        + '<li class="on">🎁 「천하 백성의 밥그릇」 — 엄백호 보관함에 지급' + (hasItemAnywhere('sy_cheonha') ? ' ✔' : '') + '</li>'
        + '<li class="on">🐯 도원의 세 사람 — 관우 · 장비 · 조운이 산채 식구로 남았습니다</li>'
        + '<li class="on">🏆 오십 화 완주 — 레벨·보물·등용이 그대로 남습니다</li>'
        + perkNote('yan')
        + '</ul></div>'
        + '<div class="sy-fin-next"><b>다음 이야기 — 세 갈래의 평행세계</b>'
        + '<p>' + esc(ser.nextDesc || '엄백호전 이후의 세계는 다른 세 사람의 시점에서 이어집니다.') + '</p>'
        + partsRows({ parts: nextActs }, 'sy-fin-next-parts')
        + '</div>'
        + '<p class="sy-fin-thanks">' + esc(adminOn() && ser.finaleThanks
          ? ser.finaleThanks
          : '오군 산채의 산적 왕이 천하 백성의 식구가 되기까지 — 오십 화를 끝까지 함께해 주셔서 감사합니다.') + '</p>'
        + '</div>',
      actions: [
        { label: '열전으로', primary: true, onClick: function () { open(); } },
        { label: '🐯 표지로', ghost: true, onClick: function () { close(); } },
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
    var back = document.getElementById('sy-back');
    if (back) back.onclick = function () { close(); };
    var start = document.getElementById('sy-start');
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
    var dev = document.getElementById('sy-dev');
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
          window.__storyAutoOpen = 'yan'; setTimeout(open, 400); } } catch (e) { /* ignore */ }
    }
    /* v6.19 — 탭·연대기 컷인 */
    renderTabs();
    var cut = document.getElementById('sy-eracut');
    if (cut) cut.onclick = function () { closeEraCutin(); };
    var coinEl = document.getElementById('sy-coin');
    if (coinEl) coinEl.onclick = function () { openShop(); };
    /* v6.20 — 새 캠페인 안내 버튼 */
    var fs = document.getElementById('sy-fresh-start');
    if (fs) fs.onclick = function () { confirmFresh(); };
    var fk = document.getElementById('sy-fresh-keep');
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
  SK.StoryYan.state = function () {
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
      gifts: giftFlags(),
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
      publicPartEnd: Number(PUBLIC_PART_END) || 10,
      series: data ? seriesInfo() : null,
      progress: data ? progress() : null,
      lastReport: lastReport,
      lastGain: lastGain,
    };
  };
  SK.StoryYan.heroInfo = heroInfo;
  /* v6.40 — 출진 상한·편성 검수 훅. party=이 화에 나갈 장수, max=이 화의 상한(팀) */
  SK.StoryYan.deploy = function (chId) {
    var ch = chapterOf(chId);
    if (!ch) return null;
    var party = partyOf(ch);
    return {
      chapter: ch.id, max: maxDeployOf(ch), globalMax: MAX_DEPLOY,
      party: party, size: party.length,
      order: squadOrder(ch), bench: benchAll(), must: MUST_DEPLOY.slice(),
      available: members().length,
      dataAllies: ((data.stage || {})[ch.stage] || {}).allies ? ((data.stage || {})[ch.stage].allies).length : 0,
      dataMaxDeploy: ((data.stage || {})[ch.stage] || {}).maxDeploy || null,
    };
  };
  /* 검수·밸런스: 브리핑을 거치지 않고 자동결산(skip)으로 바로 한 판 돈다 */
  SK.StoryYan.simulate = function (chId) {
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
  SK.StoryYan.devOpen = function (on) {
    if (on == null) return devOpen;
    devOpen = !!on;
    if (isOpen) render();
    return devOpen;
  };
  /* QA: 이벤트를 기다리지 않고 즉시 띄운다 (전투 중 아무 때나) */
  SK.StoryYan.forceEvent = function (kind) {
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
  SK.StoryYan.clearSave = function () { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } };
})();
