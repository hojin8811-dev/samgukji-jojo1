/* ══════════════════════════════════════════════════════════════
   v6.32 — 📱 진동 손맛 · ⚙ 설정 · 🏆 내 전적(명예의 전당)
   ──────────────────────────────────────────────────────────────
   · 이 파일은 app.js·battle.js 뒤에 읽는다 (로드 순서 = 의존성).
   · 엔진 쪽 손대는 곳은 세 군데뿐이다.
       ① js/battle.js  SK.vibrate('hit'|'heavy'|'crit'|'ult'|'duel'|'siege')
       ② js/app.js     SK.hofSortie([장수 이름…])  — 출진 확정
       ③ js/app.js     SK.hofClear(snapshot)      — 천하통일
     전투 승리는 본편 승패 함수가 이미 부르는 SK.recBattle 을 감싸서 센다
     (연무장·열전은 recBattle 을 부르지 않으므로 연습 대전은 안 세진다).
   · 세이브(`samgukji-jojo-v4-save`)와 완전히 분리된 영구 기록
     `samgukji-jojo-hof-v1` 만 쓴다 — [처음부터 시작]·새 천하에도 남는다.
   ══════════════════════════════════════════════════════════════ */
'use strict';
(function () {
  const SK = window.SK || (window.SK = {});

  /* ═══════════════════ ① 진동 (햅틱) ═══════════════════ */
  const VIBE_KEY = 'samgukji-jojo-vibe';
  /* v6.84 — 일반 타격 9ms · 큰 피해 3박 · 치명타 18ms · 필살기 3박 · 일기토 일격 3박 · 성 함락(문 파괴) 3박 */
  const VIBE_PAT = {
    hit: [9],
    heavy: [16, 20, 30],
    crit: [18],
    ult: [28, 30, 42],
    duel: [22, 25, 32],
    siege: [35, 40, 60],
    tap: [12],
  };
  let vibeOn = true;
  try { vibeOn = localStorage.getItem(VIBE_KEY) !== 'off'; } catch (e) { vibeOn = true; }

  function vibeSupported() {
    try { return !!(typeof navigator !== 'undefined' && navigator && typeof navigator.vibrate === 'function'); } catch (e) { return false; }
  }
  const lastVibe = {};
  const vibeLog = { n: 0, last: null, at: 0 };   // v6.84 — 검수용 진동 호출 기록
  /* 같은 순간에 두 번 울리지 않게 60ms 안의 같은 종류는 솎아 낸다 */
  function vibrate(kind) {
    if (!vibeOn) return false;
    if (!vibeSupported()) return false;           // 아이폰 사파리 등 미지원 — 조용히 넘어간다
    const p = VIBE_PAT[kind] || VIBE_PAT.tap;
    const now = Date.now();
    if (lastVibe[kind] && now - lastVibe[kind] < 60) return false;
    lastVibe[kind] = now;
    try { navigator.vibrate(p); } catch (e) { return false; }
    vibeLog.n += 1; vibeLog.last = kind; vibeLog.at = now;
    return true;
  }
  function vibeGet() { return vibeOn; }
  function vibeSet(on) {
    vibeOn = !!on;
    try { localStorage.setItem(VIBE_KEY, vibeOn ? 'on' : 'off'); } catch (e) { /* 막힌 브라우저는 이번 판만 */ }
    if (vibeOn) vibrate('tap');
    return vibeOn;
  }
  SK.vibrate = vibrate;
  SK.vibeLog = () => ({ n: vibeLog.n, last: vibeLog.last, at: vibeLog.at, on: vibeOn, supported: vibeSupported() });
  SK.vibeOn = vibeGet;
  SK.setVibe = vibeSet;
  SK.vibeSupported = vibeSupported;

  /* ═══════════════════ ② 내 전적 (영구 기록) ═══════════════════ */
  const HOF_KEY = 'samgukji-jojo-hof-v1';
  const n0 = (v) => { const n = Math.round(Number(v) || 0); return n > 0 ? n : 0; };
  function hofLoad() {
    let o = null;
    try { o = JSON.parse(localStorage.getItem(HOF_KEY) || 'null'); } catch (e) { o = null; }
    if (!o || typeof o !== 'object' || Array.isArray(o)) o = {};
    o.v = 1;
    o.clears = n0(o.clears);
    o.bestTurn = o.bestTurn == null ? null : Math.max(1, n0(o.bestTurn));
    o.bestFaction = typeof o.bestFaction === 'string' ? o.bestFaction : '';
    o.wins = n0(o.wins);
    o.duelTotal = n0(o.duelTotal);
    o.duelWins = Math.min(o.duelTotal, n0(o.duelWins));
    o.sorties = n0(o.sorties);
    if (!o.heroes || typeof o.heroes !== 'object' || Array.isArray(o.heroes)) o.heroes = {};
    return o;
  }
  function hofWrite(o) {
    try { localStorage.setItem(HOF_KEY, JSON.stringify(o)); } catch (e) { /* 기록 실패는 게임을 막지 않는다 */ }
  }
  function hofUpdate(mut) {
    const o = hofLoad();
    mut(o);
    o.at = Date.now();
    hofWrite(o);
    return o;
  }
  /* 전투 승리 — js/battle.js 의 승패 함수가 부르는 recBattle 을 감싼다 */
  const recBattle = SK.recBattle;
  if (typeof recBattle === 'function') {
    SK.recBattle = function (win) {
      const r = recBattle.apply(this, arguments);
      try { if (win) hofUpdate((o) => { o.wins += 1; }); } catch (e) { /* ignore */ }
      return r;
    };
  }
  /* 일기토 1판 — 무승부도 한 판으로 센다(승률 = 이긴 판 / 겨룬 판) */
  SK.hofDuel = function (won) {
    try {
      hofUpdate((o) => {
        o.duelTotal += 1;
        if (won === true) o.duelWins += 1;
      });
    } catch (e) { /* ignore */ }
    if (SK.refreshHofBtn) SK.refreshHofBtn();
  };
  /* 출진 확정 — 부대에 태운 장수마다 1회 (최애 장수 = 출진 1위) */
  SK.hofSortie = function (names) {
    const list = (names || []).filter((n) => n && typeof n === 'string');
    if (!list.length) return;
    try {
      hofUpdate((o) => {
        o.sorties += 1;
        list.forEach((n) => { o.heroes[n] = n0(o.heroes[n]) + 1; });
      });
    } catch (e) { /* ignore */ }
  };
  /* 천하통일 — clears +1, 최단 통일 갱신 */
  SK.hofClear = function (sn) {
    const months = Math.max(1, Math.round(Number(sn && sn.months) || 1));
    try {
      hofUpdate((o) => {
        o.clears += 1;
        if (!o.bestTurn || months < o.bestTurn) {
          o.bestTurn = months;
          o.bestFaction = (sn && sn.factionName) || '';
        }
        o.lastClearAt = Date.now();
      });
    } catch (e) { /* ignore */ }
    if (SK.refreshHofBtn) SK.refreshHofBtn();
  };
  SK.hofLoad = hofLoad;

  function hofTop(o) {
    let top = null;
    Object.keys(o.heroes || {}).forEach((n) => {
      const c = n0(o.heroes[n]);
      if (!c) return;
      if (!top || c > top.n) top = { name: n, n: c };
    });
    return top;
  }
  const comma = (v) => Math.round(Number(v) || 0).toLocaleString('ko-KR');

  function openHof() {
    if (!SK.modal) return;
    const o = hofLoad();
    const top = hofTop(o);
    const s = SK.state;
    const curTurn = s && s.turn ? Math.max(1, Math.round(Number(s.turn))) : 0;
    const curWins = s && s.rec ? n0(s.rec.wins) : 0;
    const duelRate = o.duelTotal ? Math.round((o.duelWins / o.duelTotal) * 100) : null;
    const empty = !o.clears && !o.wins && !o.duelTotal && !o.sorties;
    const best = o.bestTurn
      ? `<b>${comma(o.bestTurn)}<em>개월</em></b><i>${o.bestFaction || '내 세력'}${o.clears > 1 ? ` · 통일 ${o.clears}회` : ''}</i>`
      : '<b class="hof-none">—</b><i>아직 통일 전</i>';
    const body = `<div class="hof-wrap">
      <div class="hof-hero">
        <span class="hof-cup" aria-hidden="true">🏆</span>
        <div class="hof-hero-main">
          <b>천하통일 <em>${comma(o.clears)}</em>회</b>
          <span>${o.bestTurn ? `가장 빠른 통일 ${comma(o.bestTurn)}개월` : '아직 천하통일 기록이 없습니다'}${curTurn ? ` · 이번 판 ${comma(curTurn)}개월` : ''}</span>
        </div>
      </div>
      <div class="hof-grid">
        <div class="hof-card"><span>최단 통일</span>${best}</div>
        <div class="hof-card"><span>승리 전투</span><b>${comma(o.wins)}<em>승</em></b><i>${curWins ? `이번 판 ${comma(curWins)}승 포함` : '본편 전투만 집계'}</i></div>
        <div class="hof-card"><span>일기토 승률</span><b>${duelRate == null ? '<span class="hof-none">—</span>' : `${duelRate}<em>%</em>`}</b><i>${o.duelTotal ? `${comma(o.duelWins)}승 / ${comma(o.duelTotal)}판` : '겨룬 일기토 없음'}</i></div>
        <div class="hof-card"><span>출진</span><b>${comma(o.sorties)}<em>회</em></b><i>부대 편성 기준</i></div>
        <div class="hof-card wide"><span>최애 장수</span><b>${top ? top.name : '<span class="hof-none">—</span>'}</b><i>${top ? `출진 ${comma(top.n)}회` : '첫 출진을 하면 여기에 남습니다'}</i></div>
      </div>
      ${empty ? '<p class="hof-note first">첫 전투를 이기거나 일기토를 겨루면 이 기록이 바로 쌓입니다.</p>' : '<p class="hof-note">새 천하를 시작해도 이 기록은 이 기기에 남습니다.</p>'}
    </div>`;
    const acts = [{ label: '닫기', primary: true }];
    const hall = (SK.hallList ? SK.hallList() : []);
    SK.modal({
      kicker: '내 전적 · 이 기기에 영구 기록', title: '명예의 전당', wide: true,
      body,
      actions: hall.length ? [{ label: `📜 통일 기록 ${hall.length}건`, onClick: () => SK.openHall() }].concat(acts) : acts,
    });
    SK.sfx.play('ui');
  }
  SK.openHof = openHof;

  /* 표지 [🏆 내 전적] 버튼 — 통일 기록이 있으면 제목에 한 번 더 알린다 */
  function refreshHofBtn() {
    const b = document.getElementById('btn-hof');
    if (!b) return;
    const o = hofLoad();
    /* v6.41 — 옻칠 표지 독: 🏆 이모지를 걼어내고 글자만 바꿔 단다(SVG 아이콘은 마크업에 있다) */
    const lb = b.querySelector('b');
    if (lb) {
      lb.textContent = o.clears ? `내 전적 ${o.clears}` : '내 전적';
      b.title = o.clears ? `내 전적 — 천하통일 ${o.clears}회` : '내 전적';
    } else b.textContent = o.clears ? `🏆 내 전적 · 통일 ${o.clears}` : '🏆 내 전적';
  }
  SK.refreshHofBtn = refreshHofBtn;

  /* ═══════════════════ ③ 설정 (소리 · 진동 · 볼륨) ═══════════════════ */
  function openSettings() {
    if (!SK.modal) return;
    const soundOn = !(SK.sfx && SK.sfx.muted);
    const vibOn = vibeGet();
    const sup = vibeSupported();
    /* v7.24 — 효과음 · 터치음 · 배경음 볼륨 슬라이더 (0~100, localStorage 저장) */
    const vols = (SK.sfx && SK.sfx.volumes) ? SK.sfx.volumes() : { sfx: 60, touch: 35, bgm: 100 };
    const volRow = (kind, ico, name, sub) => `<div class="set-vol" data-v="${kind}">
        <span class="set-ico" aria-hidden="true">${ico}</span>
        <label class="set-main" for="set-vol-${kind}"><b>${name}</b><em>${sub}</em></label>
        <input type="range" class="set-range" id="set-vol-${kind}" min="0" max="100" step="5" value="${vols[kind]}" aria-label="${name} 볼륨" />
        <output class="set-val" id="set-vol-${kind}-val" for="set-vol-${kind}">${vols[kind]}%</output>
      </div>`;
    const m = SK.modal({
      kicker: '설정', title: '소리 · 진동 · 볼륨',
      body: `<div class="set-wrap">
        <button type="button" class="set-row" data-s="sound">
          <span class="set-ico" aria-hidden="true">🔊</span>
          <span class="set-main"><b>소리</b><em>효과음 · 배경음 한 번에 끄기</em></span>
          <span class="set-sw${soundOn ? ' on' : ''}" id="set-sound">${soundOn ? '켜짐' : '꺼짐'}</span>
        </button>
        ${volRow('sfx', '⚔️', '효과음', '전투 · 타격 · 기계음')}
        ${volRow('touch', '👆', '터치음', '단추 · 카드 누를 때')}
        ${volRow('bgm', '🎵', '배경음', 'BGM')}
        <button type="button" class="set-row" data-s="vibe">
          <span class="set-ico" aria-hidden="true">📳</span>
          <span class="set-main"><b>진동</b><em>크리티컬 · 필살기 · 일기토 · 성 함락</em></span>
          <span class="set-sw${vibOn && sup ? ' on' : ''}" id="set-vibe">${vibOn && sup ? '켜짐' : '꺼짐'}</span>
        </button>
        <p class="set-note">${sup
          ? '볼륨은 이 기기에 저장됩니다. 진동은 짧게 한 번 울려 손맛만 더합니다 — 원하지 않으면 여기서 끄면 바로 멈춥니다.'
          : '볼륨은 이 기기에 저장됩니다. 이 브라우저는 진동을 지원하지 않습니다 — 아이폰 사파리에서는 소리만 납니다.'}</p>
      </div>`,
      actions: [{ label: '닫기', primary: true }],
    });
    m.el.querySelectorAll('.set-row').forEach((row) => {
      row.onclick = () => {
        const k = row.dataset.s;
        if (k === 'sound') {
          if (SK.sfx && SK.sfx.toggle) SK.sfx.toggle();
          const on = !(SK.sfx && SK.sfx.muted);
          const sw = m.el.querySelector('#set-sound');
          if (sw) { sw.textContent = on ? '켜짐' : '꺼짐'; sw.classList.toggle('on', on); }
        } else {
          const on = vibeSet(!vibeGet());
          const sw = m.el.querySelector('#set-vibe');
          if (sw) { sw.textContent = on && sup ? '켜짐' : '꺼짐'; sw.classList.toggle('on', on && sup); }
        }
      };
    });
    m.el.querySelectorAll('.set-vol').forEach((row) => {
      const kind = row.dataset.v;
      const inp = row.querySelector('.set-range');
      const out = row.querySelector('.set-val');
      if (!inp) return;
      const apply = () => {
        const v = Math.max(0, Math.min(100, Math.round(Number(inp.value) || 0)));
        if (out) out.textContent = v + '%';
        if (SK.sfx && SK.sfx.setVolume) SK.sfx.setVolume(kind, v);
      };
      inp.oninput = apply;
      /* 손을 뗄 때(new change) 한 번 미리듣기 — 소리가 꺼져 있으면 들리지 않는다 */
      inp.onchange = () => {
        apply();
        if (SK.sfx && SK.sfx.play) SK.sfx.play(kind === 'touch' ? 'uiTap' : kind === 'sfx' ? 'hit' : 'ui');
      };
    });
    SK.sfx.play('ui');
  }
  SK.openSettings = openSettings;

  function bindSettingsButtons() {
    document.querySelectorAll('.js-settings').forEach((b) => {
      b.onclick = (e) => { e.stopPropagation(); openSettings(); };
      b.setAttribute('title', '설정 — 소리 · 진동 · 볼륨');
    });
    const hof = document.getElementById('btn-hof');
    if (hof) hof.onclick = () => openHof();
    refreshHofBtn();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindSettingsButtons);
  } else {
    bindSettingsButtons();
  }
})();
