/* =====================================================================
 * 《삼국지-꼬마영웅 난타전》 v7.22 — 🚀 첫 5분 (단계별 해금 + 1분 가이드)
 *
 *  외부 유저 리뷰 피드백 3건을 한 덩어리로 받아 만든 파일이다.
 *   ① "눈에 들어오는 정보가 너무 많음"
 *   ② "제가 글을 못 읽는 건지 의심됨"
 *   ③ "삼국지 플레이가 쉽지 않음"
 *
 *  ── 무엇을 하나 ────────────────────────────────────────────────────
 *  ① **단계별 메뉴 해금** — **새 게임(newState)으로 시작한 판에서만** 성 화면 명령줄의
 *     인사·탐색(2턴) · 외교·계략(3턴 또는 첫 전투) · 기술 연구(4턴)를 흐리게 잠그고
 *     단추 아래 작은 줄을 `🔒 2턴` 으로 바꾼다. 잠긴 단추를 누르면 아무 창도 열지 않고
 *     "2턴째에 열립니다 — [다음 달]로 한 달만 넘겨 보세요" 한 줄만 띄운다.
 *     열리면 `🔓 [외교·계략]이 열렸습니다` 알림이 한 번 뜬다.
 *     · 세이브 필드 `s.onb` 는 **newState 에서만** 만들어진다 → **기존 세이브·실유저 세이브·
 *       ?admin=1 에서는 이 파일이 아무것도 잠그지 않는다**(모든 메뉴가 그대로 열려 있다).
 *  ② **1분 가이드** — 길게 읽는 카드 대신 **지금 누를 곳 1곳**만 금빛 링으로 짚고,
 *     그 옆에 **한 줄**(+ [건너뛰기])만 띄운다.
 *         지도 → "지도에서 내 성을 눌러 시작하세요"
 *         1) "먼저 [시설 관리]를 눌러 성을 키워 보세요"  → 공터를 눌러 건물 하나
 *         2) "이제 [군사 → 출진]으로 첫 전투에 나서 보세요" → [출진] 편성
 *         3) "[다음 달]을 누르면 바로 전투가 시작됩니다!"
 *     단계는 **세이브 상태로만** 판정한다(건물을 지었나 · 출진 부대가 섰나 · 달이 갔나).
 *     다 하면 스스로 사라지고, 3개월이 지나도 안 끝나면 조용히 접힌다.
 *  ③ **첫 화면 정보 압축** — 첫 5분 동안(body.ob-first) 지도 위 연무장·총도독 알약과
 *     성 화면의 여군사 상품 줄(#btn-strat)을 감춘다. 그리고 이 가이드가 도는 동안에는
 *     **여군사 전신 카드(js/strat_tour_v653.js)와 초보 배너(js/novice_v639.js)가
 *     같은 말을 두 번 하지 않도록 스스로 접힌다** — 둘 다 [📖 입문]·[다시 보기]로 언제든
 *     열 수 있고, 이 가이드가 끝나면 원래대로 돌아온다.
 *  ④ **첫 전투 1줄 팁** — 새 판의 첫 전투 개전 연출이 걷힌 뒤
 *     "⚔️ 병과 상성 — 적의 ▲ 표식 쪽으로 치면 크게 이깁니다" 한 줄만 띄운다(판당 1회).
 *
 *  ── 지키는 것 ──────────────────────────────────────────────────────
 *  · 전투 규칙·피해 공식·확률·보상·확정 명부·유료 상품 가격·세이브 구조(version: 5) 무변경.
 *    `s.onb` 는 옛 세이브에 없는 **추가 필드**일 뿐이고, 없으면 이 파일은 전부 no-op 이다.
 *  · 안내 링·말풍선은 `pointer-events:none`(말풍선의 [건너뛰기]만 누를 수 있다) —
 *    뒤의 진짜 단추를 그대로 누를 수 있다.
 *  · 게임 창(#modal-root .modal-layer)이 떠 있으면 말풍선은 접고, 창이 닫히면 돌아온다.
 *  · 관리자 🤖 올 자동·입문 튜토리얼·열전·패망(over)에서는 뜨지 않는다.
 *
 *  · 검수: 390×844 순수 손클릭(work/v722/*.py), 스크린샷 preview/v722/.
 * ===================================================================== */
(function (g) {
  'use strict';
  var SK = g.SK || (g.SK = {});

  /* 잠그는 메뉴 — 새 게임 첫 달에 시선을 흩뜨리던 셋.
     · turn  : 이 턴이 되면 열린다
     · battle: 첫 전투를 마치면 그 턴에도 바로 열린다 */
  var LOCKS = [
    { grp: 'talent',    name: '인사·탐색', turn: 2, badge: '🔒 2턴', note: '2턴째' },
    { grp: 'diplomacy', name: '외교·계략', turn: 3, badge: '🔒 3턴', note: '3턴째', battle: true },
    { grp: 'tech',      name: '기술 연구', turn: 4, badge: '🔒 4턴', note: '4턴째' }
  ];
  var STEP_N = 3;

  /* ───────────── 상태 ───────────── */
  function S() { return SK.state; }
  function onb(s) { s = s || S(); return (s && s.onb && s.onb.v === 1) ? s.onb : null; }
  function turnOf(s) { return Math.max(1, Number((s || S() || {}).turn) || 1); }
  function battlesOf(s) {
    var r = (s || S() || {}).rec;
    return Math.max(0, Math.round(Number(r && r.battles) || 0));
  }
  function isAdmin() { try { return !!(SK.isAdmin && SK.isAdmin()); } catch (e) { return false; } }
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
  function specialMode(s) {
    if (!s) return true;
    if (s.tutorial || s.story) return true;
    if (SK.isTutorial && SK.isTutorial()) return true;
    return false;
  }
  function screenNow() {
    try {
      if (document.getElementById('screen-battle').classList.contains('active')) return 'battle';
      if (document.getElementById('screen-city').classList.contains('active')) return 'city';
      if (document.getElementById('screen-map').classList.contains('active')) return 'map';
    } catch (e) { /* ignore */ }
    return '';
  }
  function modalOpen() {
    try {
      if (document.querySelector('#modal-root .modal-layer:not(.out)')) return true;
      /* v7.12 와 같은 규칙 — 지도에서 목표 성을 고르는 동안(#map-pick-bar)도 '창이 열린' 것으로 본다 */
      var pk = document.getElementById('map-pick-bar');
      if (pk && !pk.hidden && pk.offsetHeight > 4) return true;
    } catch (e) { /* ignore */ }
    return false;
  }

  /* 새 판의 첫 5분인가 — 잠금·숨김·가이드의 공통 조건 */
  function fresh(s) {
    s = s || S();
    if (!onb(s)) return false;          /* 옛 세이브·관리자 저장 → 전부 no-op */
    if (isAdmin() || autoPlaying()) return false;
    if (specialMode(s) || s.over) return false;
    return turnOf(s) <= 3;              /* 4개월째부터는 저절로 끝난다 */
  }

  /* 가이드가 아직 도는가 (다른 안내 모듈이 이 값을 보고 스스로 접는다) */
  function isActive(s) {
    s = s || S();
    var o = onb(s);
    if (!o || o.sk || o.fin) return false;
    if (!fresh(s)) return false;
    return !!screenNow();
  }

  /* ───────────── 단계 판정 (세이브 상태만 본다) ───────────── */
  function ensureMarks(s) {
    var o = onb(s);
    if (!o) return null;
    if (!o.m || typeof o.m !== 'object') o.m = {};
    var m = o.m;
    /* v7.26 — 1/3 건설 단계는 완공(buildLog)뿐 아니라 **착공/건설 대기열(buildQueue)** 에
       들어간 순간에도 완료로 본다(공사가 걸린 판에서 가이드가 1/3 에 머물지 않게). */
    var bq = s.buildQueue;
    var bqN = Array.isArray(bq) ? bq.length : (bq && typeof bq === 'object' ? Object.keys(bq).length : 0);
    if (!m.b1 && ((s.buildLog || []).length || bqN > 0)) m.b1 = 1;
    if (!m.b2 && ((s.marches || []).length || battlesOf(s) > 0)) m.b2 = 1;
    if (!m.b3 && turnOf(s) > 1) m.b3 = 1;
    return m;
  }
  /* v7.67 — 2/3 담당 배치 판정 도우미
     · emptyDutyCount : 이 성에서 담당이 비어 있는 건물 수(수련관 제외 · 떠난 장수 uid 는 빈 자리로)
     · marchDone      : 출진(행군·전투)을 이미 했는가 */
  function emptyDutyCount(s) {
    var id = s && (s.lastCity || s.playerCapital);
    var cs = s && s.cities && s.cities[id];
    if (!cs || !cs.slots) return 0;
    var here = {};
    (s.heroes || []).forEach(function (h) {
      if (h && h.city === id && !h.marchId && !h.rfgTo && !h.captured && !h.transitTo) here[h.uid] = 1;
    });
    var n = 0;
    cs.slots.forEach(function (sl) {
      if (sl && sl.key && sl.key !== 'academy' && (!sl.uid || !here[sl.uid])) n += 1;
    });
    return n;
  }
  function marchDone(s) {
    var o = onb(s || S());
    return !!(o && o.m && o.m.b2);
  }
  function stepOf(s) {
    var m = ensureMarks(s);
    if (!m) return 0;
    if (!m.b1) return 1;
    /* v7.67 — 2/3 담당 배치를 누르면(빈 자리 0곳이어도) m.d2 로 표시해 3/3 으로 넘어간다.
       출진(행군·전투)을 이미 했으면 m.b2 로 바로 3/3. */
    if (!m.b2 && !m.d2) return 2;
    if (!m.b3) return 3;
    return 0;                            /* 다 했다 */
  }

  /* 지금 화면에서 가리킬 곳 + 한 줄
     · 열린 창 안의 줄을 먼저 본다(지도에서 출진을 고르면 화면은 지도인 채로 편성 창이 뜬다) */
  function plan(s) {
    var n = stepOf(s);
    if (!n) return null;
    var scr = screenNow();
    var sortied = marchDone(s);

    /* ① 지금 열려 있는 창 안의 '다음 한 곳' */
    if (n === 1) {
      var pick0 = byText('#modal-root .build-row.rec', '기본 추천');
      if (pick0) return { n: n, el: pick0, text: '<b>주점</b>처럼 추천 건물을 눌러 지어 보세요' };
      var br = document.querySelector('#modal-root .grp-row[data-k="build"]');
      if (br && visible(br)) return { n: n, el: br, text: '<b>[내성 시설 보기 · 건설]</b>을 누르세요' };
    }
    if (n === 2) {
      var go = byText('#modal-root .modal-actions .btn', '출진!');
      if (go) return { n: n, el: go, text: '부대를 고르고 <b>[출진!]</b>을 누르세요' };
      var sr = document.querySelector('#modal-root .grp-row[data-k="sortie"]');
      if (sr && visible(sr)) return { n: n, el: sr, text: '<b>[출진]</b>을 눌러 첫 전투에 나가 보세요' };
    }
    if (n === 3) {
      /* [다음 달]을 눌렀을 때 뜨는 '대기 장수가 있습니다' 확인 창에서도 같은 곳을 짚는다 */
      var nm0 = byText('#modal-root .modal-actions .btn', '다음 달');
      if (nm0) return { n: n, el: nm0, text: '한 번 더 <b>[다음 달]</b>을 누르면 <b>전투</b>가 시작됩니다!' };
      /* v7.67 — 담당 배치를 마치고 3/3 이 됐는데 아직 출진 전이면 [군사 → 출진]을 안내한다 */
      if (!sortied && scr === 'city') {
        return { n: n, el: document.querySelector('#screen-city .city-commands .cmd[data-grp="military"]'),
          text: '이제 <b>[군사 → 출진]</b>으로 첫 전투에 나서 보세요!' };
      }
    }

    if (scr === 'map') {
      if (n === 3 && sortied) {
        var nm = document.getElementById('btn-next-month');
        if (nm && visible(nm)) return { n: n, el: nm, text: '<b>[다음 달]</b>을 누르면 <b>바로 전투</b>가 시작됩니다!' };
      }
      var cap = s.playerCapital || s.lastCity;
      var mk = cap ? document.querySelector('#city-markers .marker[data-id="' + cap + '"]') : null;
      var txt = n === 1 ? '지도에서 <b>내 성</b>을 눌러 시작하세요'
        : n === 2 ? '내 성을 눌러 <b>[시설]</b> 탭의 <b>[＋ 빈 자리 자동 배치]</b>로 장수를 앉히고 <b>[군사 → 출진]</b>으로 가세요'
          : (sortied ? '내 성을 눌러 <b>[다음 달]</b>을 누르세요' : '내 성을 눌러 <b>[군사 → 출진]</b>으로 첫 전투에 나가 보세요');
      return { n: n, el: mk || document.getElementById('go-capital'), text: txt };
    }
    if (scr !== 'city') return null;
    if (n === 1) {
      return { n: n, el: document.querySelector('#screen-city .city-commands .cmd[data-grp="facility"]'),
        text: '먼저 <b>[시설 관리]</b>를 눌러 성을 키워 보세요' };
    }
    if (n === 2) {
      /* v7.40 — P1-5: 2/3 안내에 [시설] 탭 → '빈 자리 자동 배치'를 먼저 쓰도록 보완 */
      var tabF = document.querySelector('#city-tabs .ct-tab[data-tab="facility"]');
      var autoD = document.getElementById('btn-fill-empty');
      var inFac = tabF && (tabF.getAttribute('aria-selected') === 'true' || tabF.classList.contains('active') || tabF.classList.contains('on'));
      if (!inFac && tabF) {
        return { n: n, el: tabF,
          text: '<b>[시설]</b> 탭에서 <b>[＋ 빈 자리 자동 배치]</b>로 장수를 앉힌 뒤 <b>[군사 → 출진]</b>으로 나가 보세요' };
      }
      if (autoD && visible(autoD)) {
        /* v7.67 — 이미 모든 시설에 담당이 있으면(빈 자리 0곳) 문구를 바꾼다.
           눌러도 '빈 시설 자리가 없습니다' 토스트만 뜨고 막히던 2/3 소프트락 수정 — 누르면 3/3 으로 넘어간다. */
        if (!emptyDutyCount(s)) {
          return { n: n, el: autoD,
            text: '모든 시설 배치 완료! <b>[＋ 빈 자리 자동 배치]</b>를 눌러 다음으로' };
        }
        return { n: n, el: autoD,
          text: '<b>[＋ 빈 자리 자동 배치]</b>를 누르면 빈 건물에 장수가 한 번에 앉습니다' };
      }
      return { n: n, el: document.querySelector('#screen-city .city-commands .cmd[data-grp="military"]'),
        text: '이제 <b>[군사 → 출진]</b>으로 첫 전투에 나서 보세요' };
    }
    return { n: n, el: document.getElementById('btn-city-next'),
      text: '<b>[다음 달]</b>을 누르면 바로 <b>전투</b>가 시작됩니다!' };
  }
  /* 글자로 단추 찾기 — [출진!]·기본 추천처럼 클래스가 여럿인 것 */
  function byText(sel, needle) {
    var list = document.querySelectorAll(sel);
    for (var i = 0; i < list.length; i++) {
      var t = String(list[i].textContent || '');
      if (t.indexOf(needle) >= 0 && visible(list[i])) return list[i];
    }
    return null;
  }
  function visible(el) {
    if (!el) return false;
    var r = rectOf(el);
    if (!r || r.width < 4 || r.height < 4) return false;
    var cs = window.getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0.05;
  }
  /* 지도 마커(.marker)는 겉 상자가 0×0 이고 아이콘·히트박스(.m-hit·.m-icon)가 따로 그려진다.
     그럴 때는 자식들의 합친 네모를 목표 상자로 쓴다(js/strat_tour_v653.js rectOf 와 같은 규칙). */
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
    return { left: l, top: t, right: ri, bottom: b, width: ri - l, height: b - t };
  }

  /* ───────────── DOM ───────────── */
  var box = null, ring = null;
  function build() {
    if (box) return;
    box = document.createElement('div');
    box.id = 'ob-guide';
    box.className = 'obg';
    box.hidden = true;
    box.innerHTML = '<div class="obg-card" role="status" aria-live="polite">' +
      '<span class="obg-k">🚀 첫 5분 <b class="obg-n"></b></span>' +
      '<p class="obg-tx"></p>' +
      '<button type="button" class="obg-skip">건너뛰기</button>' +
      '</div>';
    document.body.appendChild(box);
    var sk = box.querySelector('.obg-skip');
    if (sk) sk.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      skip();
    }, true);
    ring = document.createElement('div');
    ring.id = 'ob-ring';
    ring.className = 'obr';
    ring.hidden = true;
    document.body.appendChild(ring);
  }

  function hide() {
    if (box && !box.hidden) box.hidden = true;
    if (ring && !ring.hidden) ring.hidden = true;
  }

  function put(p) {
    if (!p || !p.el || !visible(p.el)) { hide(); return; }
    var r = rectOf(p.el);
    if (!r) { hide(); return; }
    var vw = window.innerWidth, vh = window.innerHeight;
    ring.hidden = false;
    ring.style.left = Math.round(r.left - 6) + 'px';
    ring.style.top = Math.round(r.top - 6) + 'px';
    ring.style.width = Math.round(r.width + 12) + 'px';
    ring.style.height = Math.round(r.height + 12) + 'px';

    var n = box.querySelector('.obg-n');
    var tx = box.querySelector('.obg-tx');
    var want = p.n + '/' + STEP_N;
    if (n && n.textContent !== want) n.textContent = want;
    if (tx && tx.dataset.n !== p.text) { tx.innerHTML = p.text; tx.dataset.n = p.text || ''; }
    box.hidden = false;

    var gw = Math.min(300, vw - 24);
    box.style.width = gw + 'px';
    var gh = box.offsetHeight || 80;
    var left = r.left + r.width / 2 - gw / 2;
    left = Math.max(10, Math.min(left, vw - gw - 10));
    /* 화면 위쪽 절반에 있는 것을 짚을 때는 말풍선을 **아래**에 — 창 제목줄을 덮지 않게.
       아래쪽(하단 명령줄·지도 표식)은 위에 띄운다. */
    var top;
    if ((r.top + r.height / 2) < vh * 0.55) top = r.bottom + 12;
    else top = r.top - gh - 12;
    if (top + gh > vh - 10) top = Math.max(58, r.top - gh - 12);
    if (top < 58) top = Math.min(vh - gh - 10, r.bottom + 12);
    box.style.left = Math.round(left) + 'px';
    box.style.top = Math.round(top) + 'px';
  }

  /* ───────────── 잠금 ───────────── */
  /* v7.30 — ② 안내(여군사 7단계 · 초보 배너)가 **지금 가리키는 메뉴**는 잠그지 않는다.
     실플레이 제보: 1년차 1월(턴 1)에 여군사 안내 6/7 '탐색'이 [인사·탐색 🔒 2턴] 단추를
     링으로 짚어, 초보가 안내를 따라가도 잠긴 단추만 눌러 진행이 막혔다.
     잠금 규칙(2·3·4턴)은 그대로 두고, 안내가 그 메뉴를 필요로 하는 동안만 열어 준다
     (안내가 다음 단계로 넘어가면 다시 잠긴다 — 4개월째부터는 구조적으로 전부 열린다). */
  function guideNeeds(grp, s) {
    try {
      if (SK.stratTour && SK.stratTour.isOpen && SK.stratTour.isOpen()) {
        var n = Number(SK.stratTour.step ? SK.stratTour.step() : 0) || 0;
        if (n === 6 && grp === 'talent') return true;
        if ((n === 4 || n === 5) && grp === 'military') return true;
        if ((n === 1 || n === 3) && grp === 'facility') return true;
      }
      if (SK.noviceQuestView) {
        var v = SK.noviceQuestView(s);
        if (v && v.step) {
          if (v.step === 6 && grp === 'talent') return true;
          if ((v.step === 4 || v.step === 5) && grp === 'military') return true;
          if ((v.step === 1 || v.step === 3) && grp === 'facility') return true;
        }
      }
    } catch (e) { /* ignore */ }
    return false;
  }

  function lockState(s) {
    var o = onb(s);
    var out = {};
    LOCKS.forEach(function (L) {
      if (!o) { out[L.grp] = null; return; }
      var open = turnOf(s) >= L.turn || (L.battle && battlesOf(s) > 0);
      out[L.grp] = open ? null : L;
    });
    return out;
  }

  function clearLocks() {
    var bs = document.querySelectorAll('.city-commands .cmd[data-grp]');
    Array.prototype.forEach.call(bs, function (b) {
      if (!b.classList.contains('ob-lock')) return;
      b.classList.remove('ob-lock');
      b.removeAttribute('aria-disabled');
      b.removeAttribute('data-ob-lock');
      if (b.title) b.removeAttribute('title');
      var tg0 = b.querySelector('.ob-tag');
      if (tg0) tg0.remove();
      var sm = b.querySelector('small');
      if (sm && b.hasAttribute('data-ob-small')) {
        sm.textContent = b.getAttribute('data-ob-small');
        b.removeAttribute('data-ob-small');
      }
    });
  }

  function applyLocks(s) {
    var city = document.getElementById('screen-city');
    var o = onb(s);
    if (!o || isAdmin() || autoPlaying() || specialMode(s) || (city && city.classList.contains('corps-locked'))) {
      clearLocks();
      return;
    }
    var st = lockState(s);
    var bs = document.querySelectorAll('.city-commands .cmd[data-grp]');
    Array.prototype.forEach.call(bs, function (b) {
      var grp = b.getAttribute('data-grp');
      /* v7.30 — 안내가 그 메뉴를 필요로 하면 잠그지 않는다 */
      var L = guideNeeds(grp, s) ? null : (st[grp] || null);
      var sm = b.querySelector('small');
      if (!L) {
        if (b.classList.contains('ob-lock')) {
          b.classList.remove('ob-lock');
          b.removeAttribute('aria-disabled');
          b.removeAttribute('data-ob-lock');
          if (b.getAttribute('title') && /열립니다|해금/.test(b.getAttribute('title') || '')) b.removeAttribute('title');
          var tg1 = b.querySelector('.ob-tag');
          if (tg1) tg1.remove();
          if (sm && b.hasAttribute('data-ob-small')) {
            sm.textContent = b.getAttribute('data-ob-small');
            b.removeAttribute('data-ob-small');
          }
          announceOnce(s, grp);
        }
        return;
      }
      if (!b.classList.contains('ob-lock')) {
        b.classList.add('ob-lock');
        if (sm && !b.hasAttribute('data-ob-small')) b.setAttribute('data-ob-small', sm.textContent);
      }
      b.setAttribute('aria-disabled', 'true');
      b.setAttribute('data-ob-lock', L.badge);
      b.title = SK.josa(L.name, 'eun') + ' ' + L.note + '에 열립니다';
      if (sm && sm.textContent !== L.badge) sm.textContent = L.badge;
      /* v7.22 — 390px 에서는 단추 아래 `<small>` 줄이 CSS로 숨겨져(display:none) 잠금 글자가
         보이지 않았다(실측 0×0). 그래서 단추 **오른쪽 위 모서리에 작은 알약**을 따로 붙인다. */
      var tag = b.querySelector('.ob-tag');
      var want = String(L.badge).replace(/\s+/g, '');
      if (!tag) {
        tag = document.createElement('i');
        tag.className = 'ob-tag';
        tag.setAttribute('aria-hidden', 'true');
        b.appendChild(tag);
      }
      if (tag.textContent !== want) tag.textContent = want;
    });
  }

  /* 열렸다는 알림은 판마다 한 번만 */
  function announceOnce(s, grp) {
    var o = onb(s);
    if (!o) return;
    if (!o.ann || typeof o.ann !== 'object') o.ann = {};
    if (o.ann[grp]) return;
    o.ann[grp] = 1;
    try { if (SK.save) SK.save(); } catch (e) { /* ignore */ }
    var L = null;
    LOCKS.forEach(function (x) { if (x.grp === grp) L = x; });
    if (L && SK.toast && screenNow() === 'city') SK.toast('🔓 [' + L.name + ']이 열렸습니다!');
  }

  /* 잠긴 단추를 눌렀을 때 — 창을 열지 않고 한 줄만 */
  function onLockedClick(b) {
    var grp = b.getAttribute('data-grp');
    var L = null;
    LOCKS.forEach(function (x) { if (x.grp === grp) L = x; });
    if (!L) return;
    var s = S();
    var msg = '[' + L.name + ']' + SK.josaPart(L.name, 'eun') + ' ' + L.note + '에 열립니다';
    if (L.battle) msg += ' — 첫 전투를 마치면 바로 열립니다';
    else msg += ' — [다음 달]로 한 달만 넘겨 보세요';
    if (SK.sfx) { try { SK.sfx.play('deny'); } catch (e) { /* ignore */ } }
    if (SK.toast) SK.toast(msg);
    /* 잠금 줄을 한 번 톡 튕겨 시선을 준다 */
    try {
      b.classList.remove('ob-shake');
      void b.offsetWidth;
      b.classList.add('ob-shake');
      setTimeout(function () { try { b.classList.remove('ob-shake'); } catch (e) { /* ignore */ } }, 520);
    } catch (e) { /* ignore */ }
  }

  /* ───────────── 그리기 ───────────── */
  var lastSig = '';
  function paint() {
    var s = S();
    build();
    if (!s || !s.cities) { hide(); return; }
    applyLocks(s);

    var o = onb(s);
    /* 첫 5분 숨김(지도 알약·여군사 상품 줄)은 **가이드가 도는 동안만** —
       [건너뛰기]·완주 뒤에는 바로 걷는다 */
    try { document.body.classList.toggle('ob-first', !!fresh(s) && !!o && !o.sk && !o.fin); } catch (e) { /* ignore */ }

    if (!o || o.sk || o.fin) { hide(); return; }
    if (!fresh(s)) {
      hide();
      /* 3개월이 지났거나 판이 끝났으면 조용히 접는다.
         관리자·올자동·특수 모드 때문에 잠깐 안 보이는 것과는 구분한다(그때는 접지 않는다). */
      if (turnOf(s) > 3 || s.over) finish(s, true);
      return;
    }
    var scr = screenNow();
    if (!scr || scr === 'battle') { hide(); battleTip(s); return; }
    battleTip(s);

    var p = plan(s);
    if (!p) { hide(); finish(s, false); return; }
    /* v7.29 — N1: 창(모달·편성 시트)이 열려 있으면 가이드 말풍선은 접는다.
       전에는 창 안의 요소([출진!] 등)를 가리킬 때 말풍선을 창 안에 띄워 편성 시트의
       [돌아가기] 단추를 덮고 터치를 막았다(QA N1·치명). 창이 닫히면 다음 paint 에서 돌아온다. */
    if (modalOpen()) { hide(); return; }
    put(p);
    var sig = [p.n, p.text, scr].join('|');
    if (sig !== lastSig) lastSig = sig;
  }
  SK.onbPaint = paint;

  /* ───────────── 끝내기 ───────────── */
  function finish(s, silent) {
    var o = onb(s || S());
    if (!o || o.fin) return;
    o.fin = 1;
    try { if (SK.save) SK.save(); } catch (e) { /* ignore */ }
    hide();
    try { document.body.classList.remove('ob-first'); } catch (e) { /* ignore */ }
    if (!silent && SK.toast) {
      var extra = turnOf(s) < 2 ? ' [인사·탐색]이 열렸습니다 — 새 메뉴는 한 달에 하나씩 열립니다.'
        : turnOf(s) < 3 ? ' [외교·계략]이 다음 달에 열립니다.'
          : '';
      SK.toast('🎉 첫걸음 완주!' + extra);
    }
  }
  function skip() {
    var s = S();
    var o = onb(s);
    if (!o) return;
    o.sk = 1;
    try { if (SK.save) SK.save(); } catch (e) { /* ignore */ }
    hide();
    try { document.body.classList.remove('ob-first'); } catch (e) { /* ignore */ }
    if (SK.toast) SK.toast('가이드를 접었습니다 — [📖 입문]에서 언제든 다시 볼 수 있습니다.');
  }

  /* ───────────── 첫 전투 1줄 팁 (판당 1회) ───────────── */
  function battleTip(s) {
    var o = onb(s);
    if (!o || o.tip) return;
    if (screenNow() !== 'battle') return;
    if (specialMode(s) || isAdmin()) return;
    var ov = document.getElementById('battle-overlay');
    if (ov && !ov.hidden && ov.offsetHeight > 0) return;   /* 개전 연출이 걷힌 뒤에 */
    o.tip = 1;
    try { if (SK.save) SK.save(); } catch (e) { /* ignore */ }
    /* 개전 직후의 '전장 변수' 알림이 지나간 뒤에 한 줄 — 두 알림이 겹치지 않게 */
    setTimeout(function () {
      if (SK.toast) SK.toast('⚔️ 병과 상성 — 적 위의 ▲ 표식 쪽으로 치면 크게 이깁니다');
    }, 2800);
  }

  /* ───────────── 입력 ───────────── */
  function bind() {
    var city = document.getElementById('screen-city');
    if (city) {
      city.addEventListener('click', function (e) {
        var t = e.target;
        if (!t || !t.closest) return;
        var b = t.closest('.city-commands .cmd[data-grp]');
        if (!b || !b.classList.contains('ob-lock')) return;
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        onLockedClick(b);
      }, true);
    }
    /* 누를 때마다 한 번 더 칠한다 — 화면이 막 바뀐 순간(성 화면 진입 직후)에도 잠금 알약이
       곧바로 보이게. 600ms 주기만으로는 한 박자 늦게 나타났다. */
    document.addEventListener('click', function () { setTimeout(function () { try { paint(); } catch (e) { /* ignore */ } }, 80); }, true);
    window.addEventListener('resize', function () { try { paint(); } catch (e) { /* ignore */ } });
    window.addEventListener('scroll', function () { try { paint(); } catch (e) { /* ignore */ } }, true);
  }

  /* ───────────── 새 판 초기화 ───────────── */
  SK.onbInit = function (s) {
    if (!s) return null;
    if (!s.onb || s.onb.v !== 1) s.onb = { v: 1, fin: 0, sk: 0, m: {}, ann: {} };
    return s.onb;
  };

  /* 다른 모듈이 묻는 값들 */
  SK.onb = {
    isActive: function () { try { return isActive(); } catch (e) { return false; } },
    active: function () { try { return isActive(); } catch (e) { return false; } },
    step: function () { var s = S(); return s ? stepOf(s) : 0; },
    isNewGame: function (s) { return !!onb(s || S()); },
    locks: function (s) { return lockState(s || S()); },
    skip: skip,
    /* v7.67 — 2/3 [＋ 빈 자리 자동 배치] 클릭 뒤(app.js doFillEmptyDuty) 호출:
       빈 자리가 0곳이거나 다 채워졌으면 담당 배치 단계를 완료 표시(m.d2)하고 3/3 으로 넘긴다. */
    dutyDone: function () {
      var s = S();
      var o = onb(s);
      if (!o || o.sk || o.fin || !fresh(s)) return false;
      if (stepOf(s) !== 2) return false;
      o.m = o.m || {};
      if (o.m.d2) return false;
      o.m.d2 = 1;
      try { if (SK.save) SK.save(); } catch (e) { /* ignore */ }
      try { paint(); } catch (e) { /* ignore */ }
      return true;
    },
    marchDone: function (s) { return marchDone(s); },
    emptyDuty: function (s) { return emptyDutyCount(s || S()); },
    _state: function () {
      var s = S();
      var o = onb(s);
      return {
        hasOnb: !!o, fin: o ? !!o.fin : null, sk: o ? !!o.sk : null,
        marks: o && o.m ? o.m : null, ann: o && o.ann ? o.ann : null,
        step: s ? stepOf(s) : 0, turn: turnOf(s), battles: battlesOf(s),
        fresh: !!fresh(s), active: false, screen: screenNow(),
        box: !!(box && !box.hidden), ring: !!(ring && !ring.hidden),
      };
    },
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { setTimeout(function () { build(); bind(); paint(); }, 80); });
  } else { setTimeout(function () { build(); bind(); paint(); }, 80); }

  setInterval(function () { try { paint(); } catch (e) { /* ignore */ } }, 600);
})(typeof window !== 'undefined' ? window : this);
