/* =====================================================================
 * 《삼국지-꼬마영웅 난타전》 v6.66 — 🌱 초보 내정 안내 배너 (js/novice_v639.js)
 *
 *  표지 [새로 시작] → 시나리오 → 세력 선택으로 **본편을 새로 시작한 유저**에게만 붙는
 *  지도 상단 진행 배너. (입문 튜토리얼·열전·원정 판, 4개월차 이후 옛 세이브에는 뜨지 않는다)
 *
 *  ── v6.66 — 단계를 여군사 안내(js/strat_tour_v653.js)와 **하나로 합쳤다** ─────
 *   v6.39~v6.65는 이 배너가 따로 '① 인재 등용 ② 병사 1,000 ③ 가벼운 내정 1회'를 세어
 *   여군사 안내와 다른 말을 했다(사용자 지적: "내가 말한 대로 안 하고 주점 짓고 등용을
 *   하라고 한다"). 이제 **단계·문구·완료 판정은 strat_tour 의 SK.stratTourStatus() 한 곳**
 *   에서만 나오고, 이 배너는 그것을 그대로 보여 준다.
 *
 *     1단계 · 기본 건물 채우기   — 공터에 기본 6종 중 없는 건물
 *     2단계 · 전체 인원 배치     — 시설마다 장수 배속
 *     3단계 · 백성 위로           — 1회
 *     4단계 · 징병               — 1회
 *     5단계 · 훈련               — 1회
 *     6단계 · 탐색               — [인사·탐색] → 탐색 1회
 *     7단계 · [다음 달]          — 월정산 뒤 주점 배속 등용 성공/실패 확인
 *
 *   v6.91 — 예전 3단계가 '위로·징병·훈련'을 한 단계에 묶어 백성 위로 1회로는 넘어가지
 *   않던 것을 명령 하나씩 단계로 나눴다(사용자 제보). 배너도 같은 7단계를 센다.
 *
 *   보상은 strat_tour 가 단계가 끝날 때 한 번만 지급한다(1단계 금 +1,000 · 3단계 쌀
 *   +2,000 · 7단계 보물 1개). 예전처럼 [🎁 받기]를 따로 두지 않아 두 안내가 서로 다른
 *   보상을 약속하는 일이 없다. 7단계까지 끝나면 여군사 안내와 함께 깔끔히 사라진다.
 *
 *  · 진행 상황은 세이브(s.noviceQuest)에 남는다. 이 필드가 없으면 첫 지도 그리기 때
 *    한 번 만들되, 4개월차 이후(턴 > 3)면 조용히 접어 둔다(legacy).
 *  · 관리자 🤖 올 자동 중에는 배너를 숨겨 자동 플레이를 방해하지 않는다.
 *  · [접기]로 한 줄 칩으로 줄일 수 있고, 다시 [펼치기].
 *  · 배너 DOM 은 index.html(#novice-quest-banner), 모양은 css/game.css 의 v6.39 블록.
 * ===================================================================== */
(function (g) {
  'use strict';
  var SK = g.SK || (g.SK = {});
  var STEP_COUNT = 7;

  /* 배너 한 줄 문구 — 단계 번호·제목은 strat_tour 의 STEPS 와 같은 순서를 쓴다.
     (여기 문구는 '짧은 안내'일 뿐이고, 판정과 단계 이름은 strat_tour 가 정본이다) */
  var LINE = {
    1: '공터(＋)에 <b>기본 건물</b>을 채우세요 — 시장·농원·병영·주점·연병장·순찰소',
    2: '장수를 <b>건물마다 배속</b>하세요',
    3: '남은 인원으로 <b>백성 위로</b>를 한 번 — 그러면 다음 단계(징병)로 넘어갑니다',
    4: '<b>[군사] → [징병]</b>을 한 번 — 다음은 훈련입니다',
    5: '<b>[군사] → [훈련]</b>을 한 번 — 다음은 탐색입니다',
    6: '남는 인원을 <b>[인사·탐색] → 탐색</b>으로 보내세요',
    7: '<b>[다음 달]</b>로 달을 넘겨 <b>주점 등용 결과</b>를 확인하세요'
  };
  var TIP = {
    1: '<em class="nq-hint">[시설 관리] → 건설에서 공터를 누르면 기본 6종이 맨 위에 옵니다</em>',
    2: '<em class="nq-hint">[시설] 탭의 [＋ 빈 자리 자동 배치]을 누르면 한 번에 앉습니다</em>',
    3: '<em class="nq-hint">[시설 관리]의 백성 위로 — 대기 장수가 모자라면 [다음 달]</em>',
    4: '<em class="nq-hint">금이 들고 장수 한 명의 이번 달 행동을 씁니다</em>',
    5: '<em class="nq-hint">징병으로 내려간 병사 훈련도를 되돌리는 명령입니다</em>',
    6: '<em class="nq-hint">대기 장수가 없으면 배속을 한 명 풀거나 [다음 달]로 넘기세요</em>',
    7: '<em class="nq-hint">주점에 배속한 장수가 다음 달에 반값 등용을 협상합니다</em>'
  };

  function pfOf(s) { return (s && s.playerFaction) || 'caocao'; }
  function myCities(s) {
    var pf = pfOf(s);
    return (SK.CITY_LIST || []).filter(function (c) { return s.cities[c.id] && s.cities[c.id].owner === pf; });
  }
  function curCityId(s) {
    var id = s && s.lastCity;
    if (id && s.cities[id] && s.cities[id].owner === pfOf(s)) return id;
    var mine = myCities(s);
    return mine.length ? mine[0].id : null;
  }
  function cityHasTavern(s, id) {
    var cs = s && s.cities && s.cities[id];
    if (!cs) return false;
    return (cs.slots || []).some(function (sl) { return sl && sl.key === 'tavern'; });
  }

  /* ───────────── 상태 준비 ───────────── */
  function ensure(s) {
    s = s || SK.state;
    if (!s || !s.cities) return null;
    if (s.noviceQuest && typeof s.noviceQuest === 'object') {
      var q = s.noviceQuest;
      if (!q.legacy && q.tv2 !== 1) {
        /* v6.39~v6.65 세이브 — 단계 번호가 달라 새 흐름으로 다시 잡는다 */
        if ((s.turn || 1) > 3) { q.legacy = 1; q.step = STEP_COUNT + 1; q.hidden = true; }
        else { q.tv2 = 1; q.step = 1; q.at = s.turn || 1; }
      }
      return q;
    }
    /* 처음 만나는 세이브 — 새 게임이면 1단계부터, 이미 굴러간 판이면 접어 둔다 */
    var fresh = (s.turn || 1) <= 3 && !s.tutorial && !s.story;
    var q2 = fresh
      ? { tv2: 1, step: 1, hidden: false, at: s.turn || 1 }
      : { step: STEP_COUNT + 1, hidden: true, legacy: 1, done: 0 };
    s.noviceQuest = q2;
    return q2;
  }
  SK.noviceQuestEnsure = ensure;

  /* 새 게임(newState)에서 그 자리에서 만들어 둔다 */
  SK.noviceQuestInit = function (s) {
    if (!s || !s.cities) return null;
    if (s.noviceQuest && typeof s.noviceQuest === 'object') return s.noviceQuest;
    s.noviceQuest = { tv2: 1, step: 1, hidden: false, at: s.turn || 1 };
    return s.noviceQuest;
  };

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

  /* 여군사 안내와 같은 상태 한 벌 */
  function shared(s) {
    if (!SK.stratTour || !SK.stratTour.status) return null;
    try { return SK.stratTour.status(s); } catch (e) { return null; }
  }
  function stepTitles() {
    try { return (SK.stratTour && SK.stratTour.stepsData) || null; } catch (e) { return null; }
  }
  function stepName(n) {
    var list = stepTitles();
    var k = list && list[n - 1] ? String(list[n - 1].k || '') : '';
    var parts = k.split('·');
    return parts.length > 1 ? parts[1].trim() : ('초보 ' + n);
  }

  /* 지금 보여야 하는 상태 한 벌 — 숨김이면 null */
  function view(s) {
    s = s || SK.state;
    if (!s) return null;
    var q = ensure(s);
    if (!q || q.legacy) return null;
    if (s.tutorial || s.story || (SK.isTutorial && SK.isTutorial())) return null;
    if (s.over) return null;
    if (autoPlaying()) return null;
    /* v7.40 — P1-5: 안내 3종(첫 5분 가이드 · 여군사 카드 · 초보 배너)이 한꺼번에 펼쳐지지 않는다.
       우선순위가 높은 안내가 떠 있으면 이 배너는 숨기지 않고 한 줄 배지(접힘)로만 남긴다. */
    var higher = false;
    if (SK.stratTour && SK.stratTour.isOpen && SK.stratTour.isOpen()) higher = true;
    if (SK.onb && SK.onb.isActive && SK.onb.isActive()) higher = true;
    var st = shared(s);
    if (!st) return null;
    if (st.finished || q.step > STEP_COUNT) return null;
    /* 흐름이 시작된 달에서 5개월이 지나면 배너도 조용히 접는다 */
    if (st.turn > st.t0 + 5) return null;
    /* 지금 할 단계 = 아직 못 이룬 첫 단계 (여군사 카드와 같은 기준) */
    var n = 0;
    for (var i = 1; i <= STEP_COUNT; i++) { if (!st.done[i]) { n = i; break; } }
    if (!n) return null;                       /* 다 이뤘으면 여군사 안내가 마무리를 맡는다 */
    var txt = LINE[n] || '';
    /* 1단계: 이 성에 주점이 없으면 지어야 열린다는 것을 콕 집어 준다 */
    if (n === 1 && !cityHasTavern(s, curCityId(s)) && (st.built || []).indexOf('tavern') < 0) {
      txt += '<em class="nq-hint">주점은 이 성에서 인재를 만나는 건물입니다</em>';
    }
    return {
      step: n,
      hidden: !!q.hidden || (higher && !q.manual),
      foldedByOther: higher && !q.manual,
      kicker: '🌱 초보 ' + n + '/' + STEP_COUNT + ' · ' + stepName(n),
      text: txt + (TIP[n] || ''),
      claim: false,
      label: '초보 ' + n + '/' + STEP_COUNT,
      st: st,
    };
  }
  SK.noviceQuestView = function (s) { return view(s); };
  SK.noviceQuestReady = function () { return false; };   /* v6.66 — 보상은 단계 완료 때 자동 지급 */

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
    var sig = [v.step, v.hidden ? 1 : 0, v.text].join('|');
    if (sig !== lastSig) {
      var k = el.querySelector('.nq-kicker');
      var tx = el.querySelector('.nq-tx');
      var dots = el.querySelectorAll('.nq-dots i');
      if (k) k.textContent = v.kicker;
      if (tx) tx.innerHTML = v.text;
      Array.prototype.forEach.call(dots, function (d, i) {
        var n = i + 1;
        d.className = (n < v.step || (v.st && v.st.done[n])) ? 'on' : (n === v.step ? 'cur' : '');
      });
      var claim = el.querySelector('.nq-claim');
      if (claim) claim.hidden = true;
      var fold = el.querySelector('.nq-fold');
      if (fold) fold.textContent = v.hidden ? '펼치기' : '접기';
      el.classList.toggle('folded', !!v.hidden);
      el.classList.remove('ready');
      el.setAttribute('aria-label', '초보 안내 ' + v.step + '단계 / ' + STEP_COUNT);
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

  /* ───────────── 다음에 누를 곳에 금빛 펄스 ─────────────
     단계는 strat_tour 와 같다 — 성 화면 명령 버튼·열린 창의 줄·지도의 내 성에 링을 붙인다.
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
    var elCity = document.getElementById('screen-city');
    var inCity = !!(elCity && elCity.classList.contains('active'));
    var elMap = document.getElementById('screen-map');
    var inMap = !!(elMap && elMap.classList.contains('active'));
    var cur = curCityId(s);
    var step = v.step;

    /* ① 지도 — 내 성부터 */
    if (inMap) {
      if (cur) pushAll(out, '#city-markers .marker[data-id="' + cur + '"]');
      if (step === 7) pushAll(out, '#btn-next-month');
    }
    /* ② 성 화면 명령 버튼 */
    if (inCity) {
      if (step === 1) pushAll(out, '#screen-city .city-commands .cmd[data-grp="facility"]');
      if (step === 2) {
        pushAll(out, '#btn-fill-empty');
        pushAll(out, '#city-tabs .ct-tab[data-tab="facility"]');
      }
      if (step === 3) pushAll(out, '#screen-city .city-commands .cmd[data-grp="facility"]');
      if (step === 4 || step === 5) pushAll(out, '#screen-city .city-commands .cmd[data-grp="military"]');
      if (step === 6) pushAll(out, '#screen-city .city-commands .cmd[data-grp="talent"]');
      if (step === 7) pushAll(out, '#btn-city-next');
    }
    /* ③ 열린 선택창 안의 줄 */
    if (step === 1) { pushAll(out, '.grp-row[data-k="build"]'); pushAll(out, '.build-row.rec'); }
    if (step === 2) { pushAll(out, '#btn-fill-empty'); }
    if (step === 3) pushAll(out, '.grp-row[data-k="comfort"]');
    if (step === 4) pushAll(out, '.grp-row[data-k="recruit"]');
    if (step === 5) pushAll(out, '.grp-row[data-k="train"]');
    if (step === 6) pushAll(out, '.grp-row[data-k="explore"]');
    return out;
  }
  SK.noviceQuestPulse = function () { pulseSet(pulseTargets()); };

  /* ───────────── 끝 ───────────── */
  /* 여군사 안내가 끝나면 배너도 함께 사라진다 (index.html 의 #novice-quest-banner) */
  SK.noviceQuestDone = function () {
    var s = SK.state;
    var q = ensure(s);
    if (!q) return;
    q.step = STEP_COUNT + 1;
    q.done = (s && s.turn) || 1;
    q.hidden = true;
    if (SK.save) { try { SK.save(); } catch (e) { /* ignore */ } }
    lastSig = '';
    pulseSet([]);
    paint();
  };

  function toggleFold() {
    var q = ensure(SK.state);
    if (!q) return;
    /* v7.40 — 다른 안내 때문에 배지로 접혀 있을 때 [펼치기]를 누르면 사용자가 펼친 것으로 기억한다 */
    if (q.manual) q.manual = 0;
    else if (view(SK.state) && view(SK.state).foldedByOther) q.manual = 1;
    else q.hidden = !q.hidden;
    if (SK.save) { try { SK.save(); } catch (e) { /* ignore */ } }
    paint();
  }

  /* ───────────── 입력 ───────────── */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var f = t.closest('#novice-quest-banner .nq-fold');
    if (f) { e.preventDefault(); e.stopPropagation(); toggleFold(); return; }
    var c = t.closest('#novice-quest-banner .nq-claim');
    if (c) { e.preventDefault(); e.stopPropagation(); return; }   /* v6.66 — 보상은 자동 지급 */
  }, true);

  /* 가벼운 되칠 — 명령은 여러 창을 거치므로 1.2초마다 한 번 맞춘다. */
  setInterval(paint, 1200);
  setInterval(function () { try { pulseSet(pulseTargets()); } catch (e) { /* ignore */ } }, 500);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(paint, 60); });
  else setTimeout(paint, 60);
})(typeof window !== 'undefined' ? window : this);
