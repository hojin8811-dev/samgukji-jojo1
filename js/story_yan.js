/* ═══════════════════════════════════════════════════════════════════════
   js/story_yan.js — 열전 《🐯 엄백호전》 (v6.15)
   · 조조전식 시나리오 캠페인. 1화 '오군 산채의 불청객'부터 시작한다.
   · 데이터(주인공 3인방 능력치·고유 특기·전용 책략·대사·적 편성)는
     data/story_yan.json 하나가 들고 있다. 이 파일은 그것을 게임에 붙인다.
   · 본편 밸런스는 건드리지 않는다:
       - 능력치·특기는 이 파일이 만드는 '열전 전용 장수 객체'에만 있다
       - data/generals.json · SK.GENERALS · 주점·탐색·도감 어디에도 들어가지 않는다
       - 전장은 battle.js 의 type:'story' 경로 (성·영토·금·전적에 아무것도 남기지 않는다)
   · 입장은 관리자 전용: ?admin=1 · 표지 제목 5연타 · ?story=1
     일반 접속에서는 표지에 버튼이 절대 나타나지 않는다.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var SK = (window.SK = window.SK || {});
  var DATA_URL = 'data/story_yan.json';
  var SAVE_KEY = 'samgukji-jojo-story-v1';   // { yan_01: { clear:true, at, turns, best } }
  var BTN_ID = 'btn-story-yan';

  var data = null;
  var loading = null;
  var isOpen = false;
  var chapterNow = null;      // 지금 전투 중인 화
  var stageState = null;      // 전투 중 이벤트 1회 가드
  var lastReport = null;

  /* ───────────────────────────── 데이터 ───────────────────────────── */
  function load() {
    if (data) return Promise.resolve(true);
    if (loading) return loading;
    loading = fetch(DATA_URL, { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (json) {
        data = json || {};
        registerSkills();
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
  /* 열전 전용 장수 객체 — 본편 명부와 완전히 분리된 사본이다 */
  function buildHeroes() {
    if (!data || !data.cast) return [];
    return Object.keys(data.cast).map(function (id) {
      var c = data.cast[id];
      var st = c.stat || {};
      return {
        uid: c.uid || ('story_' + id),
        baseId: 'story', genId: null,
        name: c.name, hanja: '',
        cls: c.cls, portrait: c.portrait, unit: c.unit,
        lv: c.lv || 1, exp: 0,
        wu: st.wu || 60, tong: st.tong || 60, ji: st.ji || 60,
        pol: st.pol || 60, cha: st.cha || 60,
        loyal: 100, equip: {}, appoint: null,
        hp: null, mp: null,
        storyId: id,
        storyFx: (c.passive && c.passive.fx) || null,
        storySkills: (c.skills || []).slice(),
        storyTitle: (c.passive && c.passive.title) || '',
      };
    });
  }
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
  function clearCount() {
    var n = 0;
    ((data && data.chapters) || []).forEach(function (c) { if (c.stage && clearedOf(c.id)) n += 1; });
    return n;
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
    if (badge) badge.textContent = clearCount() + ' / 1 클리어';
    renderCast();
    renderChapters();
    renderRoad();
    var start = document.getElementById('sy-start');
    if (start) {
      var first = (data.chapters || []).filter(function (c) { return !!c.stage; })[0];
      start.hidden = !first;
      if (first) {
        var b = start.querySelector('b'), sm = start.querySelector('small');
        if (b) b.textContent = first.label + ' 출진';
        if (sm) sm.textContent = first.title;
      }
    }
  }
  function renderCast() {
    var box = document.getElementById('sy-cast');
    if (!box) return;
    var order = ['yanbaihu', 'yanyu', 'wuban'];
    box.innerHTML = order.map(function (id) {
      var c = data.cast[id];
      if (!c) return '';
      var st = c.stat || {};
      var sk = (data.skills || {})[c.skills && c.skills[0]] || {};
      return '<article class="sy-card" data-cast="' + id + '">'
        + '<div class="sy-face tf"><img src="' + SK.ptSrc(c.portrait) + '" alt="' + esc(c.name) + '"></div>'
        + '<div class="sy-card-body">'
        + '<div class="sy-card-top"><b>' + esc(c.name) + '</b><span class="sy-cls">' + esc(roleName(c)) + '</span><em class="sy-lv">Lv.' + (c.lv || 1) + '</em></div>'
        + '<p class="sy-role">' + esc(c.role || '') + '</p>'
        + '<div class="sy-stats">'
        + '<span>통솔 <b>' + (st.tong || 0) + '</b></span><span>무력 <b>' + (st.wu || 0) + '</b></span>'
        + '<span>지력 <b>' + (st.ji || 0) + '</b></span><span>정치 <b>' + (st.pol || 0) + '</b></span>'
        + '<span>매력 <b>' + (st.cha || 0) + '</b></span>'
        + '</div>'
        + '<p class="sy-pass"><em>고유 특기</em> 「' + esc((c.passive && c.passive.title) || '') + '」<span>' + esc((c.passive && c.passive.summary) || '') + '</span></p>'
        + (sk.name ? '<p class="sy-skill"><em>전용 책략</em> 「' + esc(sk.name) + '」<span>' + esc(sk.desc || '') + '</span></p>' : '')
        + '</div></article>';
    }).join('');
  }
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
      return '<article class="sy-ch' + (playable ? '' : ' locked') + (cleared ? ' cleared' : '') + '">'
        + '<div class="sy-ch-top"><span class="sy-ch-label">' + esc(c.label) + '</span>'
        + '<b class="sy-ch-title">' + esc(c.title) + '</b>'
        + (cleared ? '<em class="sy-ch-clear">✔ 클리어' + (rec && rec.best ? ' · 최고 ' + rec.best + '턴' : '') + '</em>'
          : (playable ? '<em class="sy-ch-ready">출진 가능</em>' : '<em class="sy-ch-lock">준비 중</em>'))
        + '</div>'
        + '<p class="sy-ch-act">' + esc(c.act || '') + ' · ' + esc(c.where || '') + '</p>'
        + '<p class="sy-ch-teaser">' + esc(c.teaser || '') + '</p>'
        + (playable
          ? '<button type="button" class="sy-ch-go" data-ch="' + c.id + '">' + (cleared ? '🔁 다시 출진' : '⚔️ ' + c.label + ' 출진') + '</button>'
          : '<p class="sy-ch-note">2화 이후는 다음 업데이트에서 이어집니다.</p>')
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
    var foe = (stage.enemies || []).filter(function (e) { return e.boss; })[0];
    return '<div class="sy-brief">'
      + '<div class="sy-bp-row">' + allyHtml
      + (stage.join ? '<span class="sy-bp join"><em>+ 합류</em><i>우번</i></span>' : '')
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
      var sp = speakerOf(L);
      return { who: sp.name, hanja: '', pt: sp.portrait, side: L.side || 'ally', text: L.text };
    });
  }
  function speakerOf(L) {
    if (!L) return { name: '?', portrait: null };
    if (L.cast === 'foe') {
      var f = data.foe || {};
      return { name: f.name || '적장', portrait: f.portrait || (SK.CLASS_PORTRAIT && SK.CLASS_PORTRAIT[f.cls || 'sanjeok']) || 'gen_sanjeok' };
    }
    var c = (data.cast || {})[L.cast];
    if (!c) return { name: '?', portrait: null };
    return { name: c.name, portrait: c.portrait };
  }

  function beginBattle(ch) {
    var stage = (data.stage || {})[ch.stage] || {};
    if (!SK.startBattle) { if (SK.toast) SK.toast('전장을 열 수 없습니다.'); return; }
    stageState = { villageDone: false, bossDone: false, chapter: ch.id };
    var heroes = (stage.allies || []).map(function (a) { return heroById(a.cast); }).filter(Boolean);
    var joinHero = stage.join ? heroById(stage.join.cast) : null;
    if (joinHero) heroes = heroes.concat([joinHero]);
    var units = (stage.allies || []).map(function (a) {
      var h = heroById(a.cast);
      return { kind: 'hero', uid: h.uid, troops: Math.round(Number(h && (data.cast[h.storyId].troops)) || 2000) };
    });
    SK.startBattle({
      type: 'story',
      story: {
        id: 'yan', chapter: ch.id, name: '🐯 ' + ch.title,
        objective: ch.objective || '적 두목을 격파하라',
        turns: ch.turns || 15,
        bossWin: true,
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

  function battleTick(B) {
    if (!B || !B.story || !stageState || B.over) return;
    var stage = B.story.stage || {};
    var ch = B.story.chapter || chapterNow || {};
    /* ① 마을 구원 — 2턴째가 되었거나 아군이 마을 칸에 닿으면 우번이 합류한다 */
    if (!stageState.villageDone && stage.join) {
      var onVillage = B.units.some(function (u) {
        if (!u.alive || u.side !== 'ally') return false;
        var s = siteAt(B, u.x, u.y);
        return !!(s && s.type === 'village');
      });
      var byTurn = B.turn >= (Number(stage.join.afterTurn) || 2);
      if (onVillage || byTurn) {
        stageState.villageDone = true;
        villageEvent(B, ch, stage.join, onVillage);
        return;
      }
    }
    /* ② 두목 조우 — 두목 2칸 안에 아군이 닿으면 설전 컷인 */
    if (!stageState.bossDone && ch.bossEvent) {
      var boss = B.units.filter(function (u) { return u.storyBoss && u.alive; })[0];
      if (!boss) { stageState.bossDone = true; return; }
      var near = B.units.some(function (u) { return u.alive && u.side === 'ally' && dist(u, boss) <= 2; });
      if (near) {
        stageState.bossDone = true;
        playLines(ch.bossEvent.lines, { kicker: '적 두목 조우 · ' + (ch.title || '') }, null);
      }
    }
  }

  function villageEvent(B, ch, join, byTile) {
    var ev = ch.villageEvent || {};
    playLines(ev.lines || [], { kicker: '마을 구원 · ' + (ch.title || '') }, function () {
      /* 보상 — 사기·기력 회복 (열전은 금·군량 경제가 없다) */
      var mo = Number(ev.morale) || 0, mp = Number(ev.mp) || 0;
      B.units.forEach(function (u) {
        if (!u.alive || u.side !== 'ally') return;
        if (mo && SKBattle && SKBattle.storyMorale) SKBattle.storyMorale(u, mo);
        if (mp) u.mp = Math.min(u.maxMp, (u.mp || 0) + mp);
      });
      if (SK.toast) SK.toast('마을을 구했습니다 — 아군 사기 +' + mo + ' · 기력 +' + mp);
      /* 우번 합류 */
      var h = heroById(join.cast);
      var added = (SKBattle && SKBattle.addStoryAlly) ? SKBattle.addStoryAlly({ uid: h.uid, troops: Number((data.cast[join.cast] || {}).troops) || 1500 }) : null;
      if (added && SK.toast) SK.toast('🎋 ' + added.name + '이(가) 아군으로 합류했습니다');
    });
  }

  /* 말풍선형 컷인 대사 — battleOk 로 전투 중에도 곧바로 열린다 */
  function playLines(lines, opt, done) {
    var i = 0;
    if (!lines || !lines.length) { if (done) done(); return; }
    function step() {
      if (i >= lines.length) { if (done) done(); return; }
      var L = lines[i++];
      var sp = speakerOf(L);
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

  /* ─────────────────────── 전투 결산 ─────────────────────── */
  function battleEnd(report, storyInfo) {
    var ch = chapterNow || (storyInfo && storyInfo.chapter) || {};
    lastReport = report;
    if (!report) return;
    if (report.win) {
      var rec = markClear(ch.id || 'yan_01', report);
      playLines(ch.outro || [], { kicker: '승리 · ' + (ch.title || ''), lastLabel: '열전으로 ▸' }, function () {
        showVictory(ch, report, rec);
      });
    } else {
      SK.modal({
        kicker: '패배 · ' + (ch.title || ''),
        title: '산채로 물러났다',
        body: '<div class="sy-lose">'
          + '<p class="sy-lose-line">' + (report.reason === '후퇴' ? '아군이 물러났습니다.'
            : report.reason === '턴 제한' ? '15턴 안에 두목을 잡지 못했습니다.' : '아군이 모두 쓰러졌습니다.') + '</p>'
          + '<p class="sy-lose-note">' + report.turns + '턴 · 격파 ' + (report.kills || 0) + '부대 · 남은 적 ' + (report.enemyAlive || 0) + '부대</p>'
          + '<p class="sy-lose-tip">갈대밭과 숲으로 적을 끌어들인 뒤 엄여의 「백호 쌍참」을 쓰면 훨씬 수월합니다. 우번이 합류한 뒤에는 「역학 화공」으로 목책 앞을 태워 보세요.</p>'
          + '</div>',
        actions: [
          { label: '🔁 다시 도전', primary: true, onClick: function () { startChapter(ch.id || 'yan_01'); } },
          { label: '열전으로', ghost: true, onClick: function () { open(); } },
        ],
        dismissible: false,
      });
    }
  }

  function showVictory(ch, report, rec) {
    var next = ch.next || {};
    var hpLine = (report.allies || []).map(function (a) {
      return '<span class="sy-vp' + (a.alive ? '' : ' down') + '">' + esc(a.name) + '<i>' + (a.alive ? Math.round(a.maxHp ? a.hp / a.maxHp * 100 : 0) + '%' : '이탈') + '</i></span>';
    }).join('');
    SK.modal({
      kicker: ch.act + ' · ' + ch.label + ' 클리어',
      title: '🏯 ' + ch.title + ' — 승리!',
      wide: true,
      body: '<div class="sy-win">'
        + '<p class="sy-win-line">적 두목을 꺾고 마을의 곡식을 되찾았습니다.</p>'
        + '<div class="sy-win-row"><span>' + report.turns + '턴</span><span>격파 ' + (report.kills || 0) + '부대</span><span>최고 기록 ' + (rec && rec.best ? rec.best + '턴' : report.turns + '턴') + '</span></div>'
        + '<div class="sy-win-hp">' + hpLine + '</div>'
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
      var first = ((data && data.chapters) || []).filter(function (c) { return !!c.stage; })[0];
      if (first) startChapter(first.id);
      else load().then(function () {
        var f2 = ((data && data.chapters) || []).filter(function (c) { return !!c.stage; })[0];
        if (f2) startChapter(f2.id);
      });
    };
    if (adminOn()) {
      SK.adminMode = true;
      var exp = document.getElementById('btn-expedition');
      if (exp && /[?&]admin=(1|true)/.test(location.search)) exp.hidden = false;
      try { if (/[?&]story=1/.test(location.search)) setTimeout(open, 400); } catch (e) { /* ignore */ }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();

  /* ─────────────────────── 검수용 노출 ─────────────────────── */
  SK.StoryYan.state = function () {
    return {
      loaded: !!data,
      chapters: ((data && data.chapters) || []).map(function (c) { return { id: c.id, title: c.title, playable: !!c.stage, clear: !!c.stage && clearedOf(c.id) }; }),
      cast: ((data && data._heroes) || []).map(function (h) { return { name: h.name, uid: h.uid, cls: h.cls, lv: h.lv, fx: h.storyFx, skills: h.storySkills }; }),
      clearCount: data ? clearCount() : 0,
      lastReport: lastReport,
    };
  };
  /* QA: 이벤트를 기다리지 않고 즉시 띄운다 (전투 중 아무 때나) */
  SK.StoryYan.forceEvent = function (kind) {
    var B = (window.SKBattle && SKBattle.debug && SKBattle.debug.battle) || null;
    if (!B || !B.story || !stageState) return null;
    var ch = B.story.chapter || {};
    if (kind === 'village') { stageState.villageDone = true; villageEvent(B, ch, (B.story.stage || {}).join || {}, true); return 'village'; }
    if (kind === 'boss' && ch.bossEvent) { stageState.bossDone = true; playLines(ch.bossEvent.lines, { kicker: '적 두목 조우' }, null); return 'boss'; }
    return null;
  };
  SK.StoryYan.clearSave = function () { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } };
})();
