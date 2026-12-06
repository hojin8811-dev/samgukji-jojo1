/* =====================================================================
 * 《삼국지-꼬마영웅 난타전》 v6.39 — 🌱 초보 3단계 가이드 퀘스트 (js/novice_v639.js)
 *
 *  표지 [새로 시작] → 시나리오 → 세력 선택으로 **본편을 새로 시작한 유저**에게만 붙는
 *  지도 상단 진행 배너. (입문 튜토리얼·열전·원정 판, 4개월차 이후 옛 세이브에는 뜨지 않는다)
 *
 *  · 1단계 — 주점/탐색에서 인재 1명 등용       → 보상 금 +1,000
 *  · 2단계 — 본성(내 성) 병력 1,000명 이상 징병 → 보상 쌀(군량) +2,000
 *  · 3단계 — 가벼운 내정·훈련 1회               → 보상 보물 1개
 *             (미보유 일반(C)·희귀(B)급 보물, 후보가 없으면 금 1,500 · 쌀 1,500)
 *             v6.56 — 사용자 지시로 3단계에서 **출진(이웃 성 점령)은 뺐다**.
 *             v6.58 — 사용자 제보: 영안은 시작부터 시설 칸이 6/6(공터 0)이라
 *                     '시장·농원 건설/증축'을 시키면 초반에 비싼 증축을 강요했다.
 *                     → 3단계 = **개간·상업·백성 위로·훈련 중 하나를 한 번 실행**
 *                       (js/app.js domMark 가 s.domDone 를 +1, 기준값 b.d0 와 비교).
 *
 *  판정은 '시작 시점 기준값(기준 인원·병력·성 수)'과 지금 값을 비교한다.
 *  그래서 순서를 건너뛰어 먼저 달성해도(예: 1단계 전에 미리 징병·점령) 그 단계에 이르면
 *  바로 [🎁 보상 받기]가 열린다 — 브리프의 "이미 해당 조건을 달성했으면" 요구를 이 방식으로 만족한다.
 *
 *  · 진행 상황은 세이브(s.noviceQuest)에 남는다. 옛 세이브에 이 필드가 없으면
 *    첫 지도 그리기 때 한 번 만들되, 4개월차 이후(턴 > 3)면 조용히 접어 둔다(legacy).
 *  · 관리자 🤖 올 자동 중에는 배너를 숨겨 자동 플레이를 방해하지 않는다.
 *  · [접기]로 한 줄 칩으로 줄일 수 있고, 보상이 열리면 칩이 금빛으로 빛난다. 다시 [펼치기].
 *  · 배너 DOM 은 index.html(#novice-quest-banner), 모양은 css/game.css 파일 끝 v6.39 블록.
 * ===================================================================== */
(function (g) {
  'use strict';
  var SK = g.SK || (g.SK = {});

  var STEPS = {
    1: { kicker: '🌱 초보 1/3 · 인재', text: '주점에서 <b>인재 1명</b>을 등용하세요', reward: '금 +1,000', done: '등용 성공!' },
    2: { kicker: '🌱 초보 2/3 · 징병', text: '내 성에서 <b>[징병]</b>으로 <b>병사 1,000명 이상</b>을 모으세요', reward: '쌀 +2,000', done: '징병 완료!' },
    3: { kicker: '🌱 초보 3/3 · 내정', text: '<b>[내정]</b> 탭의 <b>[군사 조언 · 내정 실행]</b>에서 개간·상업·백성 위로·훈련 중 <b>하나를 한 번</b> 해 보세요', reward: '보물 1개', done: '내정 첫걸음 완료!' },
  };
  var STEP_COUNT = 3;
  /* 주점이 한 곳도 없으면 1단계가 막히므로 그때만 짓는 법을 덧붙인다 */
  var NO_TAVERN_HINT = ' <em class="nq-hint">주점이 없다면 [시설 관리]에서 공터에 주점(금 220)을 먼저 지으세요</em>';
  /* v6.52 — 이 성에는 주점이 없다 (다른 성에 있어도 여기서 등용하려면 먼저 지어야 한다) */
  var THIS_TAVERN_HINT = ' <em class="nq-hint">이 성에는 주점이 없어요 — [시설 관리] → 공터 → 주점(금 220)을 지으면 [인사·탐색]이 열립니다</em>';

  /* ───────────── 값 읽기 ───────────── */
  function pfOf(s) { return (s && s.playerFaction) || 'caocao'; }
  function myCities(s) {
    var pf = pfOf(s);
    var list = (SK.CITY_LIST || []);
    return list.filter(function (c) { return s.cities[c.id] && s.cities[c.id].owner === pf; });
  }
  function heroCount(s) { return (s && s.heroes) ? s.heroes.length : 0; }
  function troopSum(s) {
    return myCities(s).reduce(function (a, c) { return a + (s.cities[c.id].troops || 0); }, 0);
  }
  function cityCount(s) { return myCities(s).length; }
  /* v6.56 — 경제 시설 점수 (시장·농원 개수 + 레벨 합).
     v6.58부터 3단계 판정에는 쓰지 않고, 옛 세이브에 찍어 둔 e0 기준값만 그대로 둔다. */
  function ecoScore(s) {
    return myCities(s).reduce(function (a, c) {
      var cs = s.cities[c.id] || {};
      return a + (cs.slots || []).reduce(function (b, sl) {
        return b + ((sl && (sl.key === 'market' || sl.key === 'farm')) ? (Number(sl.lv) || 1) : 0);
      }, 0);
    }, 0);
  }
  /* v6.58 — 가벼운 내정·훈련 실행 횟수 (js/app.js domMark 가 +1) */
  function domDone(s) {
    if (SK.domDoneOf) { try { return SK.domDoneOf(s); } catch (e) { /* fall through */ } }
    return Number(s && s.domDone) || 0;
  }
  /* 주점이 있는 성을 하나라도 가졌는가 (1단계 안내를 바꾸는 데만 쓴다) */
  function hasTavern(s) {
    return myCities(s).some(function (c) {
      var cs = s.cities[c.id];
      return (cs.slots || []).some(function (sl) { return sl && sl.key === 'tavern'; });
    });
  }

  /* v6.52 — 지금 보고 있는 성(마지막에 열었던 내 성)에 주점이 있는가 */
  function cityHasTavern(s, id) {
    var cs = s && s.cities && s.cities[id];
    if (!cs) return false;
    return (cs.slots || []).some(function (sl) { return sl && sl.key === 'tavern'; });
  }
  function curCityId(s) {
    var id = s && s.lastCity;
    if (id && s.cities[id] && s.cities[id].owner === pfOf(s)) return id;
    var mine = myCities(s);
    return mine.length ? mine[0].id : null;
  }

  /* ───────────── 상태 준비 ───────────── */
  function ensure(s) {
    s = s || SK.state;
    if (!s || !s.cities) return null;
    if (s.noviceQuest && typeof s.noviceQuest === 'object') return s.noviceQuest;
    /* 처음 만나는 세이브 — 새 게임이면 1단계부터, 이미 굴러간 판이면 접어 둔다 */
    var fresh = (s.turn || 1) <= 3 && !s.tutorial && !s.story;
    var q = fresh
      ? { step: 1, hidden: false, h0: heroCount(s), t0: troopSum(s), c0: cityCount(s), e0: ecoScore(s), d0: domDone(s), m0: s.turn || 1, at: s.turn || 1 }
      : { step: 4, hidden: true, legacy: 1, done: 0 };
    s.noviceQuest = q;
    return q;
  }
  SK.noviceQuestEnsure = ensure;

  /* 새 게임(newState)에서 기준값을 그 자리에서 찍어 둔다 — 첫 지도 그리기보다 정확하다 */
  SK.noviceQuestInit = function (s) {
    if (!s || !s.cities) return null;
    if (s.noviceQuest && typeof s.noviceQuest === 'object') return s.noviceQuest;
    s.noviceQuest = { step: 1, hidden: false, h0: heroCount(s), t0: troopSum(s), c0: cityCount(s), e0: ecoScore(s), d0: domDone(s), m0: s.turn || 1, at: s.turn || 1 };
    return s.noviceQuest;
  };

  function ready(s, q) {
    if (!q) return false;
    if (q.step === 1) return heroCount(s) >= (Number(q.h0) || 0) + 1;
    if (q.step === 2) return troopSum(s) >= (Number(q.t0) || 0) + 1000;
    /* v6.58 — 가벼운 내정·훈련 1회: 개간·상업·백성 위로·훈련 중 하나를 실행하면 완료 */
    if (q.step === 3) {
      if (q.d0 == null) q.d0 = domDone(s);       // 옛 세이브는 지금 값을 기준으로
      return domDone(s) >= (Number(q.d0) || 0) + 1;
    }
    return false;
  }
  SK.noviceQuestReady = function (s) { s = s || SK.state; return ready(s, ensure(s)); };

  /* 관리자 🤖 올 자동 중인가 — 자동 플레이에는 배너를 띄우지 않는다 */
  function autoPlaying() {
    try {
      if (SK.devObs && SK.devObs.on) return true;
      var bar = document.getElementById('dev-observer-bar');
      if (bar && bar.dataset && bar.dataset.on === '1') return true;
      var t = document.getElementById('obs-toggle');
      if (t && /일시정지/.test(String(t.textContent || ''))) return true;
    } catch (e) { /* ignore */ }
    return false;
  }

  /* 지금 보여야 하는 상태 한 벌 — 숨김이면 null */
  function view(s) {
    s = s || SK.state;
    if (!s) return null;
    var q = ensure(s);
    if (!q || q.legacy) return null;
    if (!(q.step >= 1 && q.step <= STEP_COUNT)) return null;
    if (s.tutorial || s.story || (SK.isTutorial && SK.isTutorial())) return null;
    if (s.over) return null;
    if (autoPlaying()) return null;
    var st = STEPS[q.step];
    var ok = ready(s, q);
    var txt = st.text;
    if (!ok && q.step === 1) {
      /* v6.52 — 지금 성에 주점이 없으면 그 성에서 지어야 열린다는 것을 콕 집어 준다 */
      if (!cityHasTavern(s, curCityId(s))) txt += hasTavern(s) ? THIS_TAVERN_HINT : NO_TAVERN_HINT;
    }
    return {
      step: q.step,
      hidden: !!q.hidden,
      ready: ok,
      kicker: ok ? st.kicker.replace('🌱 ', '🎁 ') : st.kicker,
      text: ok ? (st.done + ' — <b>' + st.reward + '</b> 받으세요') : txt,
      claim: ok,
      label: '초보 ' + q.step + '/' + STEP_COUNT,
    };
  }
  SK.noviceQuestView = function (s) { return view(s); };

  /* ───────────── 그리기 ───────────── */
  var lastSig = '';
  function paint() {
    var el = document.getElementById('novice-quest-banner');
    if (!el) return;
    var v = null;
    try { v = view(SK.state); } catch (e) { v = null; }
    if (!v) {
      pulseSet([]);
      if (!el.hidden) {
        el.hidden = true;
        lastSig = '';
        relayoutSoon();
      }
      return;
    }
    var sig = [v.step, v.hidden ? 1 : 0, v.ready ? 1 : 0, v.text].join('|');
    if (sig !== lastSig) {
      var k = el.querySelector('.nq-kicker');
      var tx = el.querySelector('.nq-tx');
      var dots = el.querySelectorAll('.nq-dots i');
      if (k) k.textContent = v.kicker;
      if (tx) tx.innerHTML = v.text;
      Array.prototype.forEach.call(dots, function (d, i) {
        d.className = (i + 1 < v.step) ? 'on' : (i + 1 === v.step ? 'cur' : '');
      });
      var claim = el.querySelector('.nq-claim');
      if (claim) claim.hidden = !v.claim;
      var fold = el.querySelector('.nq-fold');
      if (fold) fold.textContent = v.hidden ? '펼치기' : '접기';
      el.classList.toggle('folded', !!v.hidden);
      el.classList.toggle('ready', !!v.ready);
      el.setAttribute('aria-label', '초보 퀘스트 ' + v.step + '단계 / ' + STEP_COUNT + (v.ready ? ' — 보상 받을 수 있음' : ''));
      lastSig = sig;
    }
    if (el.hidden) {
      el.hidden = false;
      relayoutSoon();
    }
  }
  SK.noviceQuestPaint = paint;

  function relayoutSoon() {
    if (window.SKMap && SKMap.relayout) {
      requestAnimationFrame(function () { try { SKMap.relayout(); } catch (e) { /* ignore */ } });
    }
  }

  /* ───────────── v6.52 — 다음에 누를 곳에 금빛 펄스 ─────────────
     배너 글만 보고는 처음 온 유저가 "그래서 어디를 누르지?"를 못 찾는다.
     지금 단계에 맞는 버튼(성 화면의 [인사·탐색]/[시설 관리]/[군사])과
     열린 창 안의 줄(주점·건설·징병·출진), 지도의 내 성·이웃 적성에 링을 붙인다.
     · 클릭 동작·레이아웃은 건드리지 않는다 (링은 pointer-events:none 의 ::after) */
  var lastPulse = [];
  function pushAll(list, sel) {
    var n = document.querySelectorAll(sel);
    for (var i = 0; i < n.length; i++) list.push(n[i]);
  }
  function pulseSet(els) {
    var keep = [];
    els.forEach(function (el) { if (el && keep.indexOf(el) < 0) keep.push(el); });
    lastPulse.forEach(function (el) {
      if (keep.indexOf(el) < 0) { try { el.classList.remove('nq-pulse'); } catch (e) { /* ignore */ } }
    });
    keep.forEach(function (el) {
      if (!el.classList.contains('nq-pulse')) {
        el.classList.add('nq-pulse');
        /* v6.52 — 건설 목록처럼 스크롤되는 상자 안의 줄이면 보이는 자리로 당긴다
           (빛나는 줄이 화면 밖에 있어 안내가 안 보이는 일을 막는다) */
        ensureInView(el);
      }
    });
    lastPulse = keep;
  }
  function ensureInView(el) {
    try {
      var r = el.getBoundingClientRect();
      if (!r.height) return;
      var box = el.parentElement;
      while (box && box !== document.body) {
        var cs = window.getComputedStyle(box);
        if (/(auto|scroll)/.test(cs.overflowY) && box.scrollHeight > box.clientHeight + 4) break;
        box = box.parentElement;
      }
      var top = 0, bot = window.innerHeight;
      if (box && box !== document.body) {
        var br = box.getBoundingClientRect();
        top = br.top; bot = br.bottom;
      }
      if (r.top < top + 6 || r.bottom > bot - 6) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    } catch (e) { /* ignore */ }
  }

  function pulseTargets() {
    var s = SK.state;
    if (!s) return [];
    var v = null;
    try { v = view(s); } catch (e) { v = null; }
    var out = [];
    if (!v) return out;
    /* 보상이 열렸으면 [받기]만 빛난다 */
    if (v.ready) { pushAll(out, '#novice-quest-banner .nq-claim'); return out; }
    var elCity = document.getElementById('screen-city');
    var inCity = !!(elCity && elCity.classList.contains('active'));
    var elMap = document.getElementById('screen-map');
    var inMap = !!(elMap && elMap.classList.contains('active'));
    var cur = curCityId(s);
    var step = v.step;
    var noTav = (step === 1) && !(cur && cityHasTavern(s, cur));

    /* ① 지도 — 내 성(먼저 누를 곳). 3단계도 이제 내 성으로 들어가 내정한다 (v6.56 — 적성 표시 삭제) */
    if (inMap) {
      if (cur) pushAll(out, '#city-markers .marker[data-id="' + cur + '"]');
    }
    /* ② 성 화면 하단 명령 버튼 (v6.58 — 3단계는 [내정] 탭의 조언·내정 실행으로 안내) */
    if (inCity) {
      if (step === 3) {
        pushAll(out, '#btn-dom-advice');
        pushAll(out, '#city-tabs .ct-tab[data-tab="domestic"]');
      } else {
        var grp = (step === 1) ? (noTav ? 'facility' : 'talent') : 'military';
        pushAll(out, '#screen-city .city-commands .cmd[data-grp="' + grp + '"]');
      }
    }
    /* ③ 열린 선택창 안의 줄 */
    if (step === 1) {
      pushAll(out, noTav ? '.grp-row[data-k="build"]' : '.grp-row[data-k="talent"]');
      if (noTav) pushAll(out, '.build-row[data-k="tavern"]');
    } else if (step === 2) {
      pushAll(out, '.grp-row[data-k="recruit"]');
    } else if (step === 3) {
      /* v6.58 — 가벼운 내정·훈련: [내정] 탭의 조언·내정 실행 진입 (다른 탭이면 탭부터) */
      pushAll(out, '#btn-dom-advice');
      pushAll(out, '#city-tabs .ct-tab[data-tab="domestic"]');
    }
    return out;
  }
  SK.noviceQuestPulse = function () { pulseSet(pulseTargets()); };

  /* ───────────── 보상 ───────────── */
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

  function claim() {
    var s = SK.state;
    var q = ensure(s);
    if (!q || !(q.step >= 1 && q.step <= STEP_COUNT) || !ready(s, q)) return false;
    var step = q.step;
    q.log = Array.isArray(q.log) ? q.log : [];
    if (step === 1) {
      s.gold += 1000;                       // 금고(수도 가상 속성)로 들어간다
      q.log.push({ step: 1, gold: 1000, turn: s.turn || 1 });
      if (SK.toast) SK.toast('🌱 초보 1단계 완료 — 금 +1,000');
      if (SK.sfx) { try { SK.sfx.play('coin'); } catch (e) { /* ignore */ } }
    } else if (step === 2) {
      s.food += 2000;
      q.log.push({ step: 2, food: 2000, turn: s.turn || 1 });
      if (SK.toast) SK.toast('🌱 초보 2단계 완료 — 쌀 +2,000');
      if (SK.sfx) { try { SK.sfx.play('coin'); } catch (e) { /* ignore */ } }
    } else {
      var t = grantTreasure(s);
      if (t) {
        q.log.push({ step: 3, treasure: t.id, turn: s.turn || 1 });
      } else {
        s.gold += 1500; s.food += 1500;
        q.log.push({ step: 3, gold: 1500, food: 1500, turn: s.turn || 1 });
      }
      q.step = STEP_COUNT + 1;
      q.done = s.turn || 1;
      q.hidden = false;
      finish(s, t);
      return true;
    }
    q.step = step + 1;
    if (q.step > STEP_COUNT) { q.step = STEP_COUNT + 1; q.done = s.turn || 1; }
    if (SK.save) { try { SK.save(); } catch (e) { /* ignore */ } }
    paint();
    if (SK.refreshHud) { try { SK.refreshHud(); } catch (e) { /* ignore */ } }
    return true;
  }
  SK.noviceQuestClaim = claim;

  /* 3단계까지 끝낸 순간 — 축하 창 한 번 띄우고 배너는 깔끔히 사라진다 */
  function finish(s, treasure) {
    if (SK.save) { try { SK.save(); } catch (e) { /* ignore */ } }
    lastSig = '';
    paint();
    if (SK.refreshHud) { try { SK.refreshHud(); } catch (e) { /* ignore */ } }
    var rewardLine = treasure
      ? '보물 <b>' + (treasure.name || '') + '</b>(' + (treasure.grade || '') + ')을 창고에 넣었습니다'
      : '보물 후보가 없어 <b>금 1,500 · 쌀 1,500</b>으로 대신 드렸습니다';
    if (!SK.modal) return;
    SK.modal({
      kicker: '🌱 초보 퀘스트 완료',
      title: '초보 군주, 첫걸음을 뗐습니다',
      body: '<div class="nq-done">' +
        '<ul class="nq-done-list">' +
        '<li><b>1</b><span>인재 등용 — 금 +1,000</span></li>' +
        '<li><b>2</b><span>병사 1,000명 징병 — 쌀 +2,000</span></li>' +
        '<li><b>3</b><span>가벼운 내정·훈련 1회 — ' + (treasure ? '보물 「' + (treasure.name || '') + '」' : '금·쌀 각 1,500') + '</span></li>' +
        '</ul>' +
        '<p class="modal-p">' + rewardLine + '.</p>' +
        '<p class="modal-sub">이제 <b>[다음 달]</b>로 달을 넘기며 성을 키우면 됩니다. 첫 <b>3개월</b>은 군량이 떨어져도 <b>탈영 없이</b> ' +
        '「초보 군주 보급 지원」이 버텨 주고, 4개월차부터 정상 규칙이 됩니다. 급하면 <b>시설 관리 → 농원 증축</b>과 <b>[탐색]</b>으로 군량을 채우세요.</p>' +
        '</div>',
      actions: [{ label: '지도로', primary: true }],
      dismissible: true,
    });
  }

  function toggleFold() {
    var q = ensure(SK.state);
    if (!q) return;
    q.hidden = !q.hidden;
    if (SK.save) { try { SK.save(); } catch (e) { /* ignore */ } }
    paint();
  }

  /* ───────────── 입력 ───────────── */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var c = t.closest('#novice-quest-banner .nq-claim');
    if (c) { e.preventDefault(); e.stopPropagation(); claim(); return; }
    var f = t.closest('#novice-quest-banner .nq-fold');
    if (f) { e.preventDefault(); e.stopPropagation(); toggleFold(); return; }
  }, true);

  /* 가벼운 되칠 — 등용·징병·점령은 여러 창을 거치므로 1.2초마다 한 번 맞춘다.
     배너는 지도 화면 안에 있어 성 화면에 있는 동안에는 보이지 않지만,
     돌아왔을 때 바로 맞는 값이 되도록 화면과 상관없이 칠해 둔다. */
  setInterval(paint, 1200);

  /* v6.52 — 금빛 펌스는 창이 열리고 닫히는 순간을 따라가야 하므로 0.5초마다 짧게 맞춘다
     (querySelector 몇 번짜리라 비용이 거의 없다). */
  setInterval(function () { try { pulseSet(pulseTargets()); } catch (e) { /* ignore */ } }, 500);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(paint, 60); });
  else setTimeout(paint, 60);
})(typeof window !== 'undefined' ? window : this);
