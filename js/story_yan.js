/* ═══════════════════════════════════════════════════════════════════════
   js/story_yan.js — 열전 《🐯 엄백호전》 (v6.18)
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
  var BTN_ID = 'btn-story-yan';
  var LV_CAP = 12;

  var data = null;
  var loading = null;
  var isOpen = false;
  var chapterNow = null;      // 지금 전투 중인 화
  var stageState = null;      // 전투 중 이벤트 1회 가드
  var lastReport = null;
  var lastGain = null;        // 마지막 클리어의 성장 결과 (검수·표시용)
  var devOpen = false;        // ?admin=1 개발 모드: 미클리어 화도 바로 출진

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
    if (btn) btn.hidden = false;
  }
  /* 표지 제목 5연타 — 관리자 모드와 열전 입구를 함께 연다 (expedition.js 가 부른다) */
  SK.adminUnlock = function (silent) {
    SK.adminMode = true;
    reveal();
    var exp = document.getElementById('btn-expedition');
    if (exp) exp.hidden = false;
    if (!silent && SK.toast) SK.toast('🔓 관리자 모드 — 표지에 🐯 엄백호전 입구가 열렸습니다');
    if (!silent) devMenu();
  };
  /* 개발 입구 — 5연타 직후 어디로 갈지 한 번에 고른다 */
  function devMenu() {
    if (!SK.modal) return;
    var m = SK.modal({
      kicker: 'DEV · 관리자 모드',
      title: '어디로 들어갈까',
      body: '<p class="modal-p">열전 《엄백호전》과 원정 시나리오는 개발 중 콘텐츠입니다. 표지에도 입구가 남아 있으니 다음부터는 버튼으로 바로 들어갈 수 있습니다.</p>',
      actions: [
        { label: '🐯 엄백호전', primary: true, onClick: function () { open(); } },
        { label: '⚔️ 원정 시나리오', onClick: function () { if (window.Expedition) window.Expedition.open(); } },
        { label: '닫기', ghost: true },
      ],
    });
    return m;
  }
  SK.StoryYan = {
    open: open, close: close, isOpen: function () { return isOpen; },
    startChapter: startChapter, unlock: reveal, devMenu: devMenu,
    /* battle.js 가 부르는 두 자리 — 열전 전투의 이벤트와 결산 */
    battleTick: battleTick, battleEnd: battleEnd,
    heroes: function () { return (data && data._heroes) || []; },
    heroInfo: heroInfo,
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
  function playableChapters() {
    return ((data && data.chapters) || []).filter(function (c) { return !!c.stage; });
  }
  function clearCount() {
    var n = 0;
    ((data && data.chapters) || []).forEach(function (c) { if (c.stage && clearedOf(c.id)) n += 1; });
    return n;
  }
  /* 순차 해금 — 앞선 화(무대가 있는 화)를 모두 클리어해야 다음 화가 열린다 */
  function unlockedOf(ch) {
    if (!ch || !ch.stage) return false;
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
  function open() {
    load().then(function (ok) {
      if (!ok) {
        if (SK.toast) SK.toast('열전 데이터를 불러오지 못했습니다. 잠시 뒤 다시 여세요.');
        return;
      }
      refreshHeroes();
      isOpen = true;
      render();
      SK.show('screen-story');
      try { if (window.JojoBGM) JojoBGM.play('map'); } catch (e) { /* ignore */ }
    });
  }
  function close() {
    isOpen = false;
    SK.show('screen-title');
  }
  function render() {
    if (!data) return;
    var badge = document.getElementById('sy-clear-badge');
    if (badge) badge.textContent = clearCount() + ' / ' + playableChapters().length + ' 클리어';
    renderCast();
    renderChapters();
    renderRoad();
    renderDevBtn();
    var start = document.getElementById('sy-start');
    if (start) {
      /* 이어서 할 화: 아직 클리어하지 않은 첫 화 (없으면 1화 다시) */
      var list = playableChapters();
      var next = null;
      for (var i = 0; i < list.length; i++) {
        if (!clearedOf(list[i].id) && (unlockedOf(list[i]) || devOpen)) { next = list[i]; break; }
      }
      if (!next) next = list[list.length - 1] || null;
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
    var order = ['yanbaihu', 'yanyu', 'wuban', 'zhoutai'];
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
      return '<article class="sy-card" data-cast="' + id + '">'
        + '<div class="sy-face tf"><img src="' + SK.ptSrc(c.portrait) + '" alt="' + esc(c.name) + '"></div>'
        + '<div class="sy-card-body">'
        + '<div class="sy-card-top"><b>' + esc(c.name) + '</b><span class="sy-cls">' + esc(roleName(c)) + '</span><em class="sy-lv">Lv.' + lv + '</em></div>'
        + '<p class="sy-role">' + esc(c.role || '') + '</p>'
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
    box.innerHTML = (data.chapters || []).map(function (c) {
      var playable = !!c.stage;
      var cleared = playable && clearedOf(c.id);
      var rec = cleared ? (readSave()[c.id] || {}) : null;
      var open = playable && (unlockedOf(c) || devOpen);
      var cls = 'sy-ch' + (playable ? '' : ' locked') + (cleared ? ' cleared' : '') + (playable && !open ? ' seq-lock' : '');
      var tag = cleared ? '<em class="sy-ch-clear">✔ 클리어' + (rec && rec.best ? ' · 최고 ' + rec.best + '턴' : '') + '</em>'
        : (!playable ? '<em class="sy-ch-lock">준비 중</em>'
          : (open ? '<em class="sy-ch-ready">출진 가능</em>' : '<em class="sy-ch-lock">🔒 앞 화 클리어</em>'));
      var btn = '';
      if (playable && open) {
        btn = '<button type="button" class="sy-ch-go" data-ch="' + c.id + '">' + (cleared ? '🔁 다시 출진' : '⚔️ ' + c.label + ' 출진') + '</button>';
      } else if (playable && !open && adminOn()) {
        btn = '<button type="button" class="sy-ch-go dev" data-ch="' + c.id + '">🔓 DEV 출진 (앞 화 미클리어)</button>';
      } else if (playable && !open) {
        btn = '<p class="sy-ch-note">앞 화를 먼저 클리어하면 열립니다.</p>';
      } else {
        btn = '<p class="sy-ch-note">제' + ((c.no || 0) + 1) + '화 이후는 다음 업데이트에서 이어집니다.</p>';
      }
      var rw = c.reward || {};
      var rwTxt = (rw.treasure && treasureOf(rw.treasure))
        ? '<p class="sy-ch-reward">🎁 클리어 보물 「' + esc(treasureOf(rw.treasure).name) + '」 · ' + esc(treasureOf(rw.treasure).effect || '') + '</p>'
        : '';
      return '<article class="' + cls + '">'
        + '<div class="sy-ch-top"><span class="sy-ch-label">' + esc(c.label) + '</span>'
        + '<b class="sy-ch-title">' + esc(c.title) + '</b>' + tag
        + '</div>'
        + '<p class="sy-ch-act">' + esc(c.act || '') + ' · ' + esc(c.where || '') + ' · ' + (c.turns ? c.turns + '턴' : '—') + '</p>'
        + '<p class="sy-ch-teaser">' + esc(c.teaser || '') + '</p>'
        + rwTxt
        + btn
        + '</article>';
    }).join('');
    box.querySelectorAll('.sy-ch-go').forEach(function (b) {
      b.onclick = function () { startChapter(b.dataset.ch); };
    });
  }
  function renderRoad() {
    var box = document.getElementById('sy-road');
    if (!box) return;
    box.innerHTML = (data.roadmap || []).map(function (r, i) {
      return '<li><span class="sy-rd-n">' + (i + 1) + '</span><div><b>' + esc(r.title) + '</b><small>' + esc(r.note) + '</small></div></li>';
    }).join('');
  }

  /* ─────────────────────────── 화 시작 ─────────────────────────── */
  function briefHtml(ch) {
    var stage = (data.stage || {})[ch.stage] || {};
    var allyHtml = (stage.allies || []).map(function (a) {
      var h = heroById(a.cast);
      if (!h) return '';
      return '<span class="sy-bp tf"><img src="' + SK.ptSrc(h.portrait) + '" alt="' + esc(h.name) + '"><em>' + esc(h.name) + '</em><i>Lv.' + h.lv + '</i></span>';
    }).join('');
    var joinHero = stage.join ? heroById(stage.join.cast) : null;
    var foe = (stage.enemies || []).filter(function (e) { return e.boss; })[0];
    return '<div class="sy-brief">'
      + '<div class="sy-bp-row">' + allyHtml
      + (joinHero ? '<span class="sy-bp join"><em>+ 합류</em><i>' + esc(joinHero.name) + ' Lv.' + joinHero.lv + '</i></span>' : '')
      + (foe ? '<span class="sy-bp foe"><em>' + esc(foe.name) + '</em><i>Lv.' + (foe.lv || 3) + ' 두목</i></span>' : '')
      + '</div>'
      + '<ul class="sy-brief-list">' + (ch.brief || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>'
      + '<p class="sy-brief-goal">🎯 ' + esc(ch.objective) + '</p>'
      + '</div>';
  }
  function startChapter(chId) {
    load().then(function (ok) {
      if (!ok) { if (SK.toast) SK.toast('열전 데이터를 불러오지 못했습니다.'); return; }
      var ch = chapterOf(chId);
      if (!ch || !ch.stage) { if (SK.toast) SK.toast('아직 준비 중인 화입니다.'); return; }
      if (!unlockedOf(ch) && !devOpen) { if (SK.toast) SK.toast('앞 화를 먼저 클리어하면 열립니다.'); return; }
      refreshHeroes();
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
      return m;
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
    var c = (data.cast || {})[L.cast];
    if (!c) return { name: '?', portrait: null };
    return { name: c.name, portrait: c.portrait };
  }

  function troopsOf(castId) {
    var c = (data.cast || {})[castId] || {};
    var h = heroById(castId) || {};
    var base = Number(c.troops) || 2000;
    var grow = Math.max(0, (Number(h.lv) || Number(c.lv) || 1) - (Number(c.lv) || 1));
    return Math.min(5200, Math.round(base + grow * 180));
  }

  function beginBattle(ch) {
    var stage = (data.stage || {})[ch.stage] || {};
    if (!SK.startBattle) { if (SK.toast) SK.toast('전장을 열 수 없습니다.'); return; }
    stageState = { joinDone: false, bossDone: false, rivalDone: false, chapter: ch.id };
    var heroes = (stage.allies || []).map(function (a) { return heroById(a.cast); }).filter(Boolean);
    var joinHero = stage.join ? heroById(stage.join.cast) : null;
    if (joinHero) heroes = heroes.concat([joinHero]);
    var units = (stage.allies || []).map(function (a) {
      var h = heroById(a.cast);
      return { kind: 'hero', uid: h.uid, troops: troopsOf(a.cast) };
    });
    SK.startBattle({
      type: 'story',
      story: {
        id: 'yan', chapter: ch.id, name: '🐯 ' + ch.title,
        objective: ch.objective || '적 두목을 격파하라',
        turns: ch.turns || 15,
        bossWin: true,
        map: stage.map || '__yan01',
        heroes: heroes,
        enemies: stage.enemies || [],
        intro: introLinesOf(ch),
        stage: stage,
        chapter: ch,
      },
      units: units,
    });
    isOpen = false;
    try { window.skTrack && window.skTrack('story_start', { chapter: ch.id }); } catch (e) { /* ignore */ }
  }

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

  function battleTick(B) {
    if (!B || !B.story || !stageState || B.over) return;
    var stage = B.story.stage || {};
    var ch = B.story.chapter || chapterNow || {};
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
      if ((mo || mp) && SK.toast) SK.toast('아군 사기 +' + mo + ' · 기력 +' + mp);
      /* 합류 */
      var h = heroById(join.cast);
      if (!h) return;
      var added = (SKBattle && SKBattle.addStoryAlly) ? SKBattle.addStoryAlly({ uid: h.uid, troops: troopsOf(join.cast) }) : null;
      if (added && SK.toast) SK.toast('🌊 ' + added.name + '이(가) 아군으로 합류했습니다');
    });
  }

  /* 말풍선형 컷인 대사 — battleOk 로 전투 중에도 곧바로 열린다 */
  function playLines(lines, opt, done) {
    var i = 0;
    if (!lines || !lines.length) { if (done) done(); return; }
    function step() {
      if (i >= lines.length) { if (done) done(); return; }
      var L = lines[i++];
      var sp = speakerOf(L, (opt && opt.chapter) || chapterNow || {});
      var last = i >= lines.length;
      SK.modal({
        battleOk: true,
        kicker: (opt && opt.kicker) || '열전 · 엄백호전',
        title: '',
        body: '<div class="sy-cut ' + (L.side || 'ally') + '">'
          + '<span class="sy-cut-face tf"><img src="' + SK.ptSrc(sp.portrait || 'gen_sanjeok') + '" alt="' + esc(sp.name) + '"></span>'
          + '<div class="sy-cut-box"><b class="sy-cut-name">' + esc(sp.name) + '</b>'
          + '<p class="sy-cut-text">' + esc(L.text) + '</p></div></div>',
        actions: [{ label: last ? ((opt && opt.lastLabel) || '계속 ▸') : '다음 ▸', primary: true, onClick: step }],
        dismissible: false,
      });
    }
    step();
  }

  /* ─────────────────────── 성장 정산 ─────────────────────── */
  /* 클리어한 화의 참전 장수에게 경험치를 주고, 레벨이 오르면 roster에 남긴다.
     레벨 상승은 다음 화 출진 때 장수 객체(공·방·기력·병과 책략 해금)에 그대로 반영된다. */
  function awardProgress(ch, report) {
    var stage = (data.stage || {})[ch.stage] || {};
    var rw = ch.reward || {};
    var kills = Math.max(0, Number(report && report.kills) || 0);
    var gain = Math.max(0, Number(rw.exp) || 120) + kills * 12;
    var party = (stage.allies || []).map(function (a) { return a.cast; });
    if (stage.join && (!stageState || stageState.joinDone)) party.push(stage.join.cast);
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
      if (ro2.treasures.indexOf(rw.treasure) < 0) {
        var list = ro2.treasures.concat([rw.treasure]);
        setRoster(to, { treasures: list });
        got = { id: rw.treasure, name: treasureOf(rw.treasure).name, effect: treasureOf(rw.treasure).effect, to: to,
          toName: ((data.cast || {})[to] || {}).name || to };
      }
    }
    refreshHeroes();
    lastGain = { exp: gain, ups: ups, treasure: got, party: party };
    return lastGain;
  }

  /* ─────────────────────── 전투 결산 ─────────────────────── */
  function battleEnd(report, storyInfo) {
    var ch = chapterNow || (storyInfo && storyInfo.chapter) || {};
    lastReport = report;
    if (!report) return;
    if (report.win) {
      var rec = markClear(ch.id || 'yan_01', report);
      var gain = awardProgress(ch, report);
      playLines(ch.outro || [], { kicker: '승리 · ' + (ch.title || ''), chapter: ch, lastLabel: '열전으로 ▸' }, function () {
        showVictory(ch, report, rec, gain);
      });
    } else {
      SK.modal({
        kicker: '패배 · ' + (ch.title || ''),
        title: '산채로 물러났다',
        body: '<div class="sy-lose">'
          + '<p class="sy-lose-line">' + (report.reason === '후퇴' ? '아군이 물러났습니다.'
            : report.reason === '턴 제한' ? '턴 안에 두목을 잡지 못했습니다.' : '아군이 모두 쓰러졌습니다.') + '</p>'
          + '<p class="sy-lose-note">' + report.turns + '턴 · 격파 ' + (report.kills || 0) + '부대 · 남은 적 ' + (report.enemyAlive || 0) + '부대</p>'
          + '<p class="sy-lose-tip">' + esc(ch.loseTip || '고지대와 숲을 먼저 잡고, 전용 책략은 기력이 찰 때 아껴 쓰세요. 아군이 부족하면 합류 이벤트를 기다려 보십시오.') + '</p>'
          + '</div>',
        actions: [
          { label: '🔁 다시 도전', primary: true, onClick: function () { startChapter(ch.id || 'yan_01'); } },
          { label: '열전으로', ghost: true, onClick: function () { open(); } },
        ],
        dismissible: false,
      });
    }
  }

  function showVictory(ch, report, rec, gain) {
    var next = ch.next || {};
    var hpLine = (report.allies || []).map(function (a) {
      return '<span class="sy-vp' + (a.alive ? '' : ' down') + '">' + esc(a.name) + '<i>' + (a.alive ? Math.round(a.maxHp ? a.hp / a.maxHp * 100 : 0) + '%' : '이탈') + '</i></span>';
    }).join('');
    var gainLine = '';
    if (gain) {
      var upTxt = gain.ups.length
        ? gain.ups.map(function (u) { return '<span class="sy-lvup">⬆ ' + esc(u.name) + ' Lv.' + u.from + ' → <b>Lv.' + u.to + '</b></span>'; }).join('')
        : '<p class="sy-gain-note">레벨은 그대로 — 경험치는 다음 화로 이어집니다.</p>';
      gainLine = '<div class="sy-gain">'
        + '<div class="sy-gain-top"><span class="sy-gain-exp">EXP +' + gain.exp + '</span><span class="sy-gain-party">참전 ' + gain.party.length + '명</span></div>'
        + upTxt
        + (gain.treasure ? '<div class="sy-gain-tre">🎁 <b>' + esc(gain.treasure.name) + '</b> → ' + esc(gain.treasure.toName) + '<i>' + esc(gain.treasure.effect || '') + '</i></div>' : '')
        + '</div>';
    }
    SK.modal({
      kicker: ch.act + ' · ' + ch.label + ' 클리어' + ((ch.reward && ch.reward.title) ? ' · ' + ch.reward.title : ''),
      title: '🏯 ' + ch.title + ' — 승리!',
      wide: true,
      body: '<div class="sy-win">'
        + '<p class="sy-win-line">적 두목을 꺾었습니다. 다음 화에서도 레벨과 보물이 그대로 이어집니다.</p>'
        + '<div class="sy-win-row"><span>' + report.turns + '턴</span><span>격파 ' + (report.kills || 0) + '부대</span><span>최고 기록 ' + (rec && rec.best ? rec.best + '턴' : report.turns + '턴') + '</span></div>'
        + '<div class="sy-win-hp">' + hpLine + '</div>'
        + gainLine
        + (next.title ? '<div class="sy-next"><em>다음 화 예고</em><b>' + esc(next.title) + '</b><p>' + esc(next.text || '') + '</p></div>' : '')
        + '</div>',
      actions: [
        { label: '📖 열전으로', primary: true, onClick: function () { open(); } },
        { label: '🔁 다시 출진', ghost: true, onClick: function () { startChapter(ch.id || 'yan_01'); } },
      ],
      dismissible: false,
    });
  }

  /* ─────────────────────── 화면 이벤트 연결 ─────────────────────── */
  function bind() {
    var btn = document.getElementById(BTN_ID);
    if (btn) {
      btn.onclick = function (e) { if (e) e.preventDefault(); open(); };
      if (adminOn()) btn.hidden = false;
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
      try { if (/[?&]story=1/.test(location.search)) setTimeout(open, 400); } catch (e) { /* ignore */ }
    }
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
      chapters: ((data && data.chapters) || []).map(function (c) {
        return { id: c.id, title: c.title, playable: !!c.stage, clear: !!c.stage && clearedOf(c.id),
          unlocked: unlockedOf(c) || devOpen };
      }),
      cast: ((data && data._heroes) || []).map(function (h) {
        return { name: h.name, uid: h.uid, cls: h.cls, lv: h.lv, exp: h.exp, fx: h.storyFx,
          skills: h.storySkills, treasures: h.storyTreasures };
      }),
      roster: rosterAll(),
      clearCount: data ? clearCount() : 0,
      playableCount: data ? playableChapters().length : 0,
      lastReport: lastReport,
      lastGain: lastGain,
    };
  };
  SK.StoryYan.heroInfo = heroInfo;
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
