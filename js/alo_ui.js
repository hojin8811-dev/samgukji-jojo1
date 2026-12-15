/* ══════════════════════════════════════════════════════════════
   v7.17 — al-office 시안 1~4 (① 승리·패배 리본 & 3성 스탬프 ④ 사극 타이포 대표 이모지 → 2D 컬러 아이콘)
   · SK.modal 을 한 번만 감싼다(promo_v699 과 같은 방식). 전투·보상·진행·저장 로직은 건드리지 않는다.
   · 대상 창: 전투 결과(.result-modal win/lose) · 열전 클리어(.sy-win) · 3막 캠페인(.p3c-res)
   · 3성 판정은 SK.battleResultStars()(battle.js, 읽기 전용)가 준 이번 판 수치만 쓴다 —
     승리 1★ · 제한 턴의 2/3 이내 2★ · 거기에 아군 전원 생존 3★ (3막 캠페인과 같은 규칙).
     ★는 화면 표시일 뿐, 보상·기록·진행 어디에도 쓰이지 않는다.
   · 리본·별·아이콘은 전부 흐름(in-flow) 안에 놓아 390×844·360×800 에서 창 밖으로 잘리지 않는다.
   ══════════════════════════════════════════════════════════════ */
'use strict';
(function () {
  const SK = window.SK;
  if (!SK || !SK.modal || SK.__aloUi) return;
  SK.__aloUi = true;

  const RIBBON = {
    win: 'assets/ui/alo/ribbon_victory.webp',
    lose: 'assets/ui/alo/ribbon_defeat.webp',
  };
  const STAR_ON = 'assets/ui/alo/star_filled.webp';
  const STAR_OFF = 'assets/ui/alo/star_empty.webp';

  /* 대표 이모지 → 2D 컬러 아이콘(assets/icons/alo, al-office color-icons 192×192 WebP) */
  const ICON_MAP = {
    '🔥': 'fire_flame', '🪙': 'coins_pile', '🎁': 'gift_box', '🌾': 'rice_bag',
    '👑': 'crown_imperial', '🔍': 'magnifying_glass', '🏆': 'trophy_gold',
    '⚔️': 'swords_crossed', '⚔': 'swords_crossed', '💚': 'potion_heal',
    '⚡': 'orb_lightning', '💰': 'coins_pile', '🏯': 'castle_fort',
    '📜': 'scroll_tactic', '🛡️': 'shield_emblem', '🛡': 'shield_emblem',
    '🏅': 'medal_gold', '⭐': 'star_badge', '⏳': 'hourglass_turn',
    '🚩': 'flag_banner', '🔨': 'hammer_build', '💎': 'gem_blue',
  };
  const ICON_RE = new RegExp('(' + Object.keys(ICON_MAP).join('|') + ')', 'g');

  function iconTag(file) {
    return '<img class="alo-ic" src="assets/icons/alo/' + file + '.webp" alt="">';
  }

  function swapIcons(html) {
    return html.replace(ICON_RE, (m) => iconTag(ICON_MAP[m] || 'star_badge'));
  }

  /* ★ 판정 — 3막 캠페인(evalStars)과 같은 규칙. 표시 전용. */
  function rateStars(st) {
    if (!st) return 1;
    let n = 1;
    const lim = Number(st.limit) || 0;
    if (lim && Number(st.turn) <= Math.ceil(lim * 2 / 3)) n = 2;
    if (n === 2 && Number(st.allyTotal) > 0 && Number(st.allyAlive) >= Number(st.allyTotal)) n = 3;
    return n;
  }

  function starsTag(n) {
    let out = '<div class="alo-stars" aria-label="별 ' + n + '개">';
    for (let i = 0; i < 3; i++) {
      const on = i < n;
      out += '<img class="' + (on ? 'on' : 'off') + (i === 1 ? ' alo-s2' : '') + '" src="'
        + (on ? STAR_ON : STAR_OFF) + '" alt="' + (on ? '★' : '☆') + '">';
    }
    return out + '</div>';
  }

  function capTag(n) {
    const txt = n >= 3 ? '완벽한 승리 — 빠른 승리 · 아군 전원 생존'
      : n === 2 ? '빠른 승리 — 제한 턴의 2/3 이내'
        : '3★ 조건 — 턴 제한의 2/3 이내 승리 + 아군 전원 생존';
    return '<p class="alo-starcap">' + txt + '</p>';
  }

  function headTag(win, withStars, n) {
    return '<div class="alo-reshead">'
      + '<div class="alo-ribbon ' + (win ? 'alo-win' : 'alo-lose') + '"><i></i><b>'
      + (win ? '승리' : '패배') + '</b></div>'
      + (withStars && win ? starsTag(n) + capTag(n) : '')
      + '</div>';
  }

  /* 이 창이 어느 결과 창인지 — 아니면 null */
  function kindOf(body) {
    if (/class="result-modal\s+win"/.test(body)) return { k: 'battle', win: true };
    if (/class="result-modal\s+lose"/.test(body)) return { k: 'battle', win: false };
    if (/class="sy-win"/.test(body)) return { k: 'story', win: true };
    if (/class="p3c-res\s+win"/.test(body)) return { k: 'campaign', win: true };
    if (/class="p3c-res\s+lose"/.test(body)) return { k: 'campaign', win: false };
    return null;
  }

  function decorate(opts) {
    if (!opts || typeof opts.body !== 'string') return opts;
    const body = opts.body;
    const kind = kindOf(body);
    if (!kind) return opts;

    /* 3성 — 전투·열전은 이번 판 수치로. 3막 캠페인은 자기 ★(p3c-stars)를 그대로 쓴다 */
    const st = kind.k === 'campaign' ? null : (typeof SK.battleResultStars === 'function' ? SK.battleResultStars() : null);
    const n = rateStars(st);
    const withStars = kind.k !== 'campaign';
    const head = headTag(kind.win, withStars, n);

    let out;
    if (kind.k === 'battle') {
      out = body.replace(/<div class="result-modal\s+(win|lose)">/, (m, w) =>
        '<div class="result-modal ' + w + ' alo-res">' + head);
    } else if (kind.k === 'story') {
      out = body.replace(/<div class="sy-win">/, '<div class="sy-win alo-res">' + head);
    } else {
      out = body.replace(/<div class="p3c-res\s+(win|lose)">/, (m, w) =>
        '<div class="p3c-res ' + w + ' alo-res">' + head);
    }
    if (out === body) return opts;   // 자리를 못 찾으면 원본 그대로

    const next = Object.assign({}, opts, { body: swapIcons(out) });
    /* 아이콘이 들어간 창은 줄 높이가 살짝 달라지므로 스크롤 힌트를 다시 재게 둔다(기본 동작 그대로) */
    return next;
  }

  const orig = SK.modal;
  SK.modal = function (opts) {
    let o = opts;
    try { o = decorate(opts); } catch (e) { o = opts; }
    return orig.call(SK, o);
  };

  SK.AloUI = { decorate, rateStars, iconTag, ICON_MAP };
})();
