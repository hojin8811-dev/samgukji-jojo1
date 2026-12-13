/* ══════════════════════════════════════════════════════════════
   v6.99 — 📣 결과 공유하기 (오픈 전 마지막 유입 장치 ①)
   · 전투 승리 · 성 점령 · 열전/3막 캠페인 클리어 · 천하통일 창 하단에
     [결과 공유하기] 단추 1개를 붙인다.
   · SK.modal 을 한 번 감싸서(다른 v6.xx 훅과 같은 방식) 결산 창이 그려진 뒤에 붙인다 —
     전투·내정·저장 로직은 한 줄도 건드리지 않는다.
   · navigator.share 가 있으면 공유 시트(사용자가 취소한 AbortError 는 조용히 무시),
     없거나 실패하면 클립보드 복사 + 안내 토스트, 클립보드까지 막힌 환경에서는
     문구를 길게 눌러 직접 복사할 수 있는 창을 띄운다.
   ══════════════════════════════════════════════════════════════ */
'use strict';
(function () {
  var SK = window.SK;
  if (!SK || typeof SK.modal !== 'function' || SK._promoShareHooked) return;
  SK._promoShareHooked = true;

  var GAME_URL = 'https://hojin8811-dev.github.io/samgukji-jojo1/';
  var GAME_NAME = '삼국지-꼬마영웅 난타전';

  /* ── 받침 조사 (을/를 · 이/가) ── */
  function hasBatchim(word) {
    var w = String(word || '').trim();
    if (!w) return false;
    var c = w.charCodeAt(w.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return false;
    return (c - 0xAC00) % 28 !== 0;
  }
  function josa(word, kind) {
    var b = hasBatchim(word);
    if (kind === 'i') return b ? '이' : '가';
    if (kind === 'eul') return b ? '을' : '를';
    return b ? '은' : '는';
  }

  /* 지금 열려 있는 전장 — 결산 창이 그려지는 순간에만 읽는다 */
  function curBattle() {
    try {
      return (window.SKBattle && SKBattle.debug && SKBattle.debug.battle) || null;
    } catch (e) { return null; }
  }

  /* 군주/세력 표기 — 세력 이름(군주) */
  function factionLabel() {
    var s = SK.state || {};
    var f = null;
    try { f = (s.factions && s.factions[s.playerFaction]) || null; } catch (e) { f = null; }
    var name = (f && f.name) || '';
    var lord = (f && f.lord) || '';
    if (!name && !lord) {
      try {
        var fid = SK.playerFaction ? SK.playerFaction() : (s.playerFaction || '');
        var info = (fid && SK.factionInfo) ? SK.factionInfo(fid) : null;
        name = (info && info.name) || '';
        lord = (info && info.lord) || '';
      } catch (e) { /* 없으면 빈 값 */ }
    }
    /* 군주 이름이 있으면 군주로 적는다('조조의 군세로' — 세력명과 겹쳐 '조조군(조조)'가 되지 않게) */
    return lord || name || '';
  }

  /* 거점 이름 — 전장이 있으면 대상 성, 없으면 창 제목('○○ 함락')에서 */
  function placeName(B, opts) {
    try {
      if (B && B.targetId && SK.CITY && SK.CITY[B.targetId] && SK.CITY[B.targetId].name) return SK.CITY[B.targetId].name;
      if (B && B.intercept && B.intercept.invasion) {
        var t = B.intercept.invasion.target;
        if (t && SK.CITY && SK.CITY[t] && SK.CITY[t].name) return SK.CITY[t].name;
      }
    } catch (e) { /* 아래 제목 폴백 */ }
    var title = String((opts && opts.title) || '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').trim();
    title = title.replace(/\s*(함락|승리|클리어|퇴각)\s*!?$/, '').trim();
    return title;
  }

  /* 이 창에 공유 단추를 붙일지 — 붙일 종류와 문구를 돌려준다 */
  function sharePayload(opts) {
    var body = String((opts && opts.body) || '');
    var kicker = String((opts && opts.kicker) || '');
    var title = String((opts && opts.title) || '');

    /* ① 천하통일 엔딩 */
    if (/unify-hero/.test(body)) {
      var who = factionLabel();
      return {
        kind: 'unify',
        title: GAME_NAME + ' — 천하통일',
        text: GAME_NAME + '에서 ' + (who ? who + '의 군세로 ' : '') + '천하통일을 이뤘습니다! ⚔️',
      };
    }
    /* ② 열전 클리어 (엄백호전·유비전 승리 창) */
    if (/sy-win/.test(body)) {
      var chName = title.replace(/^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
        .replace(/\s*—\s*승리\s*!?$/, '').trim();
      return {
        kind: 'story',
        title: GAME_NAME + ' — 열전 클리어',
        text: GAME_NAME + ' 열전 ' + (chName ? '〈' + chName + '〉' + josa(chName, 'eul') + ' 클리어했습니다!' : '한 화를 클리어했습니다!') + ' ⚔️',
      };
    }
    /* ③ 3막 캠페인 클리어 */
    if (/p3c-res\s+win/.test(body)) {
      var actName = kicker.replace(/\s*클리어\s*$/, '').trim();
      return {
        kind: 'campaign',
        title: GAME_NAME + ' — 3막 캠페인',
        text: GAME_NAME + ' 3막 캠페인 ' + (actName ? '〈' + actName + '〉' + josa(actName, 'eul') + ' 클리어했습니다!' : '한 막을 클리어했습니다!') + ' ⚔️',
      };
    }
    /* ④ 전투 승리 · 성 점령 (관전·튜토리얼은 뺀다) */
    if (/result-modal\s+win/.test(body)) {
      var B = curBattle();
      /* 관리자 AI 전쟁 관전은 내 승리가 아니라 붙이지 않는다.
         (자동 결산·관전은 B.skip·B.spectate 가 서지만 플레이어의 싸움이므로 붙인다 — v6.98 자동 결산 승리도 포함) */
      if (B && B.aiWatch) return null;
      var place = placeName(B, opts);
      var head = '전투에서 승리했습니다!';
      if (place) head = place + josa(place, 'eul') + ' 승리로 이끌었습니다!';
      var f = factionLabel();
      return {
        kind: 'battle',
        title: GAME_NAME + ' — 전투 승리',
        text: GAME_NAME + '에서 ' + (f ? f + '의 군세로 ' : '') + head + ' ⚔️',
      };
    }
    return null;
  }

  /* ── 클립보드 폴백 ── */
  function legacyCopy(txt) {
    try {
      var ta = document.createElement('textarea');
      ta.value = txt;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, ta.value.length);
      var done = !!(document.execCommand && document.execCommand('copy'));
      document.body.removeChild(ta);
      return done;
    } catch (e) { return false; }
  }

  /* 복사도 막힌 환경 — 문구를 그대로 띄워 길게 눌러 복사하게 한다 */
  var fallbackModal = null;
  function openManual(txt) {
    try {
      if (fallbackModal) { try { fallbackModal.close(); } catch (e) { /* ignore */ } fallbackModal = null; }
      fallbackModal = SK.modal({
        kicker: '공유 문구',
        title: '복사가 막혀 있습니다',
        cls: 'promo-share-manual',
        body: '<p class="psm-line">아래 문구를 길게 눌러 복사한 뒤, 원하는 곳에 붙여 넣어 주십시오.</p>'
          + '<textarea class="psm-text" readonly rows="4" aria-label="공유 문구">' + txt.replace(/</g, '&lt;') + '</textarea>',
        actions: [{ label: '닫기', primary: true }],
      });
      var box = fallbackModal && fallbackModal.el ? fallbackModal.el.querySelector('.psm-text') : null;
      if (box) {
        box.focus();
        setTimeout(function () { try { box.select(); } catch (e) { /* ignore */ } }, 60);
      }
    } catch (e) { if (SK.toast) SK.toast('공유 문구: ' + txt); }
  }

  function copyShare(data) {
    var txt = data.text + ' 도전하기: ' + GAME_URL;
    var okMsg = '공유 문구를 복사했습니다 — 붙여 넣어 자랑해 보십시오';
    var fallback = function () {
      if (legacyCopy(txt)) { if (SK.toast) SK.toast(okMsg); return; }
      openManual(txt);
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () {
          if (SK.toast) SK.toast(okMsg);
        }, fallback);
        return;
      }
    } catch (e) { /* 아래 폴백 */ }
    fallback();
  }

  function doShare(data) {
    try { if (SK.sfx) SK.sfx.play('ui'); } catch (e) { /* ignore */ }
    var nav = navigator;
    if (nav && typeof nav.share === 'function') {
      var p;
      try {
        p = nav.share({ title: data.title, text: data.text, url: GAME_URL });
      } catch (e) {
        /* 일부 브라우저는 사용자 제스처가 아니면 동기 예외 — 복사로 넘긴다 */
        copyShare(data);
        return;
      }
      if (p && typeof p.then === 'function') {
        p.then(function () { /* 공유 시트에서 마침 */ }, function (err) {
          /* 사용자가 공유 시트를 취소한 경우는 조용히 넘긴다 */
          if (err && err.name === 'AbortError') return;
          copyShare(data);
        });
      }
      return;
    }
    copyShare(data);
  }

  /* 결과 창 단추줄 아래에 [결과 공유하기] 한 칸을 붙인다 */
  function addShareButton(m, data) {
    if (!m || !m.el || !m.el.querySelector) return;
    var acts = m.el.querySelector('.modal-actions');
    if (!acts || acts.querySelector('.rm-share')) return;
    var b = document.createElement('button');
    b.type = 'button';
    /* 단추가 하나뿐인 창(전투 결산)은 주 단추 옆에 나란히, 여럿인 창(천하통일·캠페인)은
       맨 아래 한 줄 전체를 쓴다 — 라벨이 두 줄로 접히지 않게 */
    var solo = acts.querySelectorAll('button').length <= 1;
    b.className = 'btn btn-paper rm-share' + (solo ? ' solo' : '');
    b.innerHTML = '<svg class="rms-ic" viewBox="0 0 24 24" aria-hidden="true">'
      + '<path d="M12 15V4m0 0L8 8m4-4 4 4M5 14v4.2c0 .99.8 1.8 1.8 1.8h10.4c.99 0 1.8-.81 1.8-1.8V14" '
      + 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
      + '<span>결과 공유하기</span>';
    b.setAttribute('aria-label', '결과 공유하기 — 공유 시트를 열거나 공유 문구를 복사합니다');
    b.addEventListener('click', function (e) {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      doShare(data);
    });
    acts.appendChild(b);
  }

  /* 검수용 — 문구 만들기·붙이기를 밖에서 한 번씩 불러 볼 수 있게 (게임 로직과 무관) */
  SK._promoShare = { payload: sharePayload, attach: addShareButton, doShare: doShare };

  /* ── SK.modal 한 번 감싸기 ── */
  var orig = SK.modal;
  SK.modal = function (opts) {
    var m = orig.apply(this, arguments);
    try {
      var data = sharePayload(opts || {});
      if (data) addShareButton(m, data);
    } catch (e) { /* 공유 단추 실패가 결산 창을 막지 않는다 */ }
    return m;
  };
})();
