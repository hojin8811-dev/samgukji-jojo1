/* ═══════════════════════════════════════════════════════════════════════
   js/cheer.js — 💬 응원 댓글판 (v6.33, 서버 없이 동작)
   · 목적: 유저가 한 줄 응원을 남기면 **그 자리에서 손오공 코드(MANGO2026)가
     열리고**, 옆의 [🎟️ 바로 손오공 받기] 로 특전 영웅 손오공(dlc_hero_01)이
     즉시 해금된다. (해금 자체는 js/coupon.js 의 redeem 이 그대로 맡는다 —
     코드 검증·사용 기록·본성 합류 규칙을 한 곳에서 유지하려고)
   · 저장: 이 저장소에는 Firebase·Worker 같은 **서버가 없다.** 그래서 댓글은
     localStorage 'skCheerMine' 에 이 기기 것만 쌓고, 목록에는 제작자가 남긴
     공식 응원(SEED)을 함께 보여 준다. 화면 아래 안내로 "이 기기에만 저장"을
     숨기지 않고 적는다(다른 유저 댓글인 척하지 않는다).
   · 서버를 붙일 자리: 아래 REMOTE 를 채우면 remotePull/remotePush 가 켜진다
     (Firebase Realtime Database REST 형식). 지금은 null 이라 실행되지 않는다.
     → 사용자가 Firebase 프로젝트를 만들면 databaseURL 만 넣으면 된다.
   · 규칙: 닉네임 1~12자 · 응원 5~120자 · 빈칸/욕설/링크·연락처/도배(같은 글·
     같은 문자 반복)/60초 쿨다운을 막는다. 쿨다운은 첫 작성 뒤 '한마디 더'에만
     적용한다(처음 한 번은 바로 받을 수 있게).
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var SK = (window.SK = window.SK || {});

  var MINE_KEY = 'skCheerMine';       // [{id, nick, text, ts}]
  var NICK_KEY = 'skCheerNick';       // 마지막에 쓴 닉네임
  var LAST_KEY = 'skCheerLast';       // 마지막 등록 시각(ms) — 도배 쿨다운
  var COOL_MS = 60 * 1000;
  var NICK_MAX = 12;
  var TEXT_MIN = 5;
  var TEXT_MAX = 120;
  var CODE = 'MANGO2026';             // js/coupon.js 의 공통 이벤트 코드
  var HERO_PID = 'dlc_hero_01';       // 손오공 상품 ID
  var SAVE_KEY = 'samgukji-jojo-v4-save';

  /* ── 서버 연결 자리 (지금은 꺼져 있다) ────────────────────────────────
     예) REMOTE = { url: 'https://nantajeon-cheer-default-rtdb.firebaseio.com', path: 'cheer' };
     채우면 목록을 열 때 GET 으로 남의 응원을 받아 오고, 등록할 때 POST 로 올린다.
     보안 규칙은 'cheer' 경로만 읽기/쓰기 허용으로 열어야 한다. */
  var REMOTE = null;

  /* ── 제작자 공식 응원 — 다른 유저인 척하지 않고 '제작자' 표기를 붙인다 ── */
  var SEED = [
    { id: 'seed1', nick: '제작자', official: true, text: '응원 한 줄 남기면 손오공 코드가 바로 열립니다. 오늘도 한 판!', ts: ts('2026-11-30T09:10:00+09:00') },
    { id: 'seed2', nick: '제작자', official: true, text: '손오공은 여의봉 광역 타격에 기절 30%까지 붙는 S급입니다. 댓글 쓰고 데려가세요.', ts: ts('2026-11-29T21:40:00+09:00') },
    { id: 'seed3', nick: '제작자', official: true, text: '80거점 천하통일 엔딩까지 넣었습니다. 어디까지 가는지 댓글로 알려 주세요.', ts: ts('2026-11-29T12:05:00+09:00') },
    { id: 'seed4', nick: '제작자', official: true, text: '불편한 점·버그를 댓글로 남겨 주시면 다음 업데이트에 반영합니다.', ts: ts('2026-11-28T19:20:00+09:00') },
    { id: 'seed5', nick: '제작자', official: true, text: '첫 댓글은 제작자가 씁니다 — 모두 즐겁게 난타전!', ts: ts('2026-11-28T10:00:00+09:00') },
  ];
  function ts(iso) { var v = Date.parse(iso); return isNaN(v) ? 0 : v; }

  /* ─────────────────────── 저장 ─────────────────────── */
  function readMine() {
    try {
      var raw = localStorage.getItem(MINE_KEY);
      var list = raw ? JSON.parse(raw) : [];
      if (Array.isArray(list)) {
        return list.filter(function (c) { return c && c.text; }).map(function (c) {
          return { id: String(c.id || ''), nick: String(c.nick || ''), text: String(c.text || ''), ts: Number(c.ts) || 0 };
        });
      }
    } catch (e) { /* 깨진 값은 빈 목록 */ }
    return [];
  }
  function writeMine(list) {
    try { localStorage.setItem(MINE_KEY, JSON.stringify(list.slice(0, 50))); } catch (e) { /* ignore */ }
  }
  function readStr(k) {
    try { return localStorage.getItem(k) || ''; } catch (e) { return ''; }
  }
  function writeStr(k, v) {
    try { localStorage.setItem(k, v); } catch (e) { /* ignore */ }
  }
  function lastTs() {
    var v = Number(readStr(LAST_KEY)) || 0;
    return v;
  }
  function coolLeft() {
    var left = COOL_MS - (Date.now() - lastTs());
    return left > 0 ? Math.ceil(left / 1000) : 0;
  }

  /* 목록 = 내 댓글 + 제작자 공식 응원 (최신 순) */
  function all() {
    return readMine().concat(SEED).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
  }

  /* ─────────────────────── 검사 ─────────────────────── */
  var BAD = ['씨발', '시발', 'ㅅㅂ', '병신', 'ㅂㅅ', '지랄', '좆', '좇', '새끼', '개색', '닥쳐', '꺼져', '엿먹', 'fuck', 'shit', 'bitch', 'asshole'];
  function badWord(s) {
    var t = String(s).replace(/\s/g, '').toLowerCase();
    for (var i = 0; i < BAD.length; i++) { if (t.indexOf(BAD[i]) >= 0) return BAD[i]; }
    return '';
  }
  function norm(s) {
    return String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  }
  /* 링크·연락처는 댓글판에서 받지 않는다(광고·개인정보 유입 차단) */
  var LINK_RE = /(https?:\/\/|www\.|\.(com|net|kr|io|ly|me|co)\b|@[a-z0-9._-]+\.[a-z]{2,})/i;
  var PHONE_RE = /\d{2,3}[-.\s]?\d{3,4}[-.\s]?\d{4}/;

  var MSG = {
    nick_empty: '닉네임을 적어 주세요.',
    nick_long: '닉네임은 ' + NICK_MAX + '자까지 쓸 수 있습니다.',
    nick_bad: '닉네임에 쓰기 어려운 말이 들어 있습니다. 고운 말로 바꿔 주세요.',
    nick_link: '닉네임에는 링크·연락처를 넣을 수 없습니다.',
    text_empty: '응원 한 줄을 적어 주세요.',
    text_short: '응원은 ' + TEXT_MIN + '자 이상 적어 주세요. (지금 ',
    text_long: '응원은 ' + TEXT_MAX + '자까지 쓸 수 있습니다.',
    text_bad: '쓰기 어려운 말이 들어 있습니다. 응원은 고운 말로 남겨 주세요.',
    text_link: '댓글에 링크·연락처는 넣을 수 없습니다.',
    text_spam: '같은 글자만 반복한 응원은 등록할 수 없습니다. 한마디로 적어 주세요.',
    dup: '방금 남긴 응원과 같습니다. 다른 한마디로 남겨 주세요.',
    cool: '도배 방지로 잠시 뒤에 남길 수 있습니다.',
  };

  /* 결과: {ok:true, item} 또는 {ok:false, reason} */
  function add(nickRaw, textRaw) {
    var nick = norm(nickRaw);
    var text = norm(textRaw);
    if (!nick) return { ok: false, reason: 'nick_empty' };
    if (nick.length > NICK_MAX) return { ok: false, reason: 'nick_long' };
    if (badWord(nick)) return { ok: false, reason: 'nick_bad' };
    if (LINK_RE.test(nick) || PHONE_RE.test(nick)) return { ok: false, reason: 'nick_link' };
    if (!text) return { ok: false, reason: 'text_empty' };
    if (text.length < TEXT_MIN) return { ok: false, reason: 'text_short', len: text.length };
    if (text.length > TEXT_MAX) return { ok: false, reason: 'text_long' };
    if (badWord(text)) return { ok: false, reason: 'text_bad' };
    if (LINK_RE.test(text) || PHONE_RE.test(text)) return { ok: false, reason: 'text_link' };
    /* 도배 — 같은 문자 7번 이상 연속, 또는 8자 이상인데 서로 다른 글자가 3가지 이하 */
    if (/(.)\1{6,}/.test(text)) return { ok: false, reason: 'text_spam' };
    if (text.length >= 8) {
      var set = {};
      for (var i = 0; i < text.length; i++) set[text.charAt(i)] = 1;
      if (Object.keys(set).length <= 3) return { ok: false, reason: 'text_spam' };
    }
    var mine = readMine();
    for (var j = 0; j < mine.length; j++) {
      if (mine[j].text === text && Date.now() - (mine[j].ts || 0) < 10 * 60 * 1000) return { ok: false, reason: 'dup' };
    }
    if (mine.length && coolLeft() > 0) return { ok: false, reason: 'cool', left: coolLeft() };
    var item = { id: 'c' + Date.now().toString(36), nick: nick, text: text, ts: Date.now() };
    mine.push(item);
    writeMine(mine);
    writeStr(NICK_KEY, nick);
    writeStr(LAST_KEY, String(item.ts));
    remotePush(item);
    return { ok: true, item: item };
  }

  /* ─────────────────────── 서버 연결 자리(지금은 꺼짐) ─────────────────────── */
  function remoteReady() { return !!(REMOTE && REMOTE.url && REMOTE.path); }
  function remotePush(item) {
    if (!remoteReady()) return;
    try {
      fetch(REMOTE.url.replace(/\/+$/, '') + '/' + REMOTE.path + '.json', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nick: item.nick, text: item.text, ts: item.ts }),
      }).catch(function () { /* 서버가 없거나 막혀도 이 기기 기록은 남는다 */ });
    } catch (e) { /* ignore */ }
  }
  function remotePull(done) {
    if (!remoteReady()) { done([]); return; }
    try {
      fetch(REMOTE.url.replace(/\/+$/, '') + '/' + REMOTE.path + '.json?orderBy="ts"&limitToLast=50', { cache: 'no-cache' })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (json) {
          var out = [];
          Object.keys(json || {}).forEach(function (k) {
            var v = json[k] || {};
            if (!v.text) return;
            out.push({ id: 'r' + k, nick: String(v.nick || '용사'), text: String(v.text), ts: Number(v.ts) || 0 });
          });
          done(out);
        })
        .catch(function () { done([]); });
    } catch (e) { done([]); }
  }

  /* ─────────────────────── 화면 ─────────────────────── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function hero() {
    var D = SK.DLC;
    return D && D.heroOf ? D.heroOf('dlc_01') : null;
  }
  function hasHero() {
    var D = SK.DLC;
    if (!D) return false;
    if (D.isUnlocked && D.isUnlocked(HERO_PID)) return true;
    return !!(D.findHero && D.findHero('dlc_01'));
  }
  function dateStr(t) {
    if (!t) return '';
    var d = new Date(t);
    var now = new Date();
    var mm = d.getMonth() + 1, dd = d.getDate();
    if (d.getFullYear() !== now.getFullYear()) return d.getFullYear() + '.' + mm + '.' + dd;
    var diff = Date.now() - t;
    if (diff < 60 * 1000) return '방금';
    if (diff < 60 * 60 * 1000) return Math.floor(diff / 60000) + '분 전';
    if (diff < 24 * 60 * 60 * 1000) return Math.floor(diff / 3600000) + '시간 전';
    return mm + '.' + dd;
  }
  /* 저장된 세이브의 군주 이름을 닉네임 기본값으로 (없으면 빈칸) */
  function defaultNick() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return '';
      var st = JSON.parse(raw);
      if (st && st.state) st = st.state;
      var f = st && st.factions && st.factions[st.playerFaction];
      var n = f && (f.lord || f.lordName);
      return n ? String(n).slice(0, NICK_MAX) : '';
    } catch (e) { return ''; }
  }

  function noticeHTML() {
    if (remoteReady()) return '댓글은 서버에 저장되어 모든 유저에게 보입니다.';
    return '이 버전은 댓글을 <b>이 기기에만</b> 저장합니다 — 다른 기기 유저의 응원은 보이지 않습니다.';
  }

  function bodyHTML() {
    return '<div class="ch-wrap">' +
      '<div class="ch-head"><span class="ch-ic">💬</span><div>' +
        '<b>손오공 응원 이벤트</b>' +
        '<p>한 줄 응원을 남기면 <b>손오공 코드</b>가 바로 열리고, 그 자리에서 <b>손오공(제천대성)</b>이 본성으로 합류합니다.</p>' +
      '</div></div>' +
      '<p class="ch-note">ⓘ ' + noticeHTML() + '</p>' +
      '<div id="ch-code"></div>' +
      '<div id="ch-form"></div>' +
      '<div class="ch-sect"><div class="ch-sect-head"><b>최신 응원</b><em id="ch-count"></em></div>' +
        '<div id="ch-list" class="ch-list"></div></div>' +
    '</div>';
  }

  function winHTML(r) {
    var h = r.hero || hero() || {};
    var src = h.portrait ? (SK.ptSrc ? SK.ptSrc(h.portrait) : h.portrait) : '';
    var where = r.joined
      ? '<b>' + esc(r.city || '본성') + '</b>에 합류했습니다. 장수 명부에서 출진에 넣을 수 있습니다.'
      : '게임에 들어가면 본성에 합류합니다.';
    return '<div class="ch-win">' +
      '<p class="ch-win-k">🎉 손오공 지급 완료</p>' +
      '<div class="ch-win-main">' +
        (src ? '<div class="ch-win-port"><img src="' + esc(src) + '" alt="손오공"></div>' : '') +
        '<div class="ch-win-tx"><b>' + esc(h.name || '손오공') + '</b>' +
          '<em>' + esc(h.title || '제천대성') + ' · ' + esc(h.tier || 'S') + '급</em>' +
          '<p>' + where + '</p></div>' +
      '</div></div>';
  }

  function paintCode(m, root) {
    var box = root.querySelector('#ch-code');
    if (!box) return;
    var wrote = readMine().length > 0;
    var owned = hasHero();
    if (!wrote && !owned && !m._chWin) { box.innerHTML = ''; box.hidden = true; return; }
    box.hidden = false;
    var html = m._chWin ? winHTML(m._chWin) : '';
    html += '<div class="ch-code-card">' +
      '<p class="ch-code-k">🎟️ 손오공 이벤트 코드</p>' +
      '<div class="ch-code-row"><code id="ch-code-txt">' + CODE + '</code>' +
        '<button type="button" class="ch-copy" id="ch-copy">복사</button></div>' +
      (owned
        ? '<p class="ch-own">✓ 손오공 보유 중 — 본성 장수 명부에서 확인하세요.</p>' +
          '<button type="button" class="ch-claim alt" id="ch-roster">장수 명부 열기</button>'
        : '<button type="button" class="ch-claim" id="ch-claim">🎟️ 바로 손오공 받기</button>') +
      '<div class="ch-msg" id="ch-msg"' + (m._chMsg ? '' : ' hidden') + (m._chMsgBad ? ' bad' : '') + '>' + esc(m._chMsg || '') + '</div>' +
    '</div>';
    box.innerHTML = html;

    var copy = box.querySelector('#ch-copy');
    if (copy) copy.onclick = function () { doCopy(CODE); };
    var claim = box.querySelector('#ch-claim');
    if (claim) claim.onclick = function () { doClaim(m, root); };
    var rb = box.querySelector('#ch-roster');
    if (rb) rb.onclick = function () {
      m.close();
      setTimeout(function () { try { SK.openRoster(); } catch (e) { /* ignore */ } }, 260);
    };
  }

  function doCopy(txt) {
    var ok = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt); ok = true; }
    } catch (e) { ok = false; }
    if (!ok) {
      try {
        var ta = document.createElement('textarea');
        ta.value = txt; document.body.appendChild(ta); ta.select();
        ok = document.execCommand('copy'); document.body.removeChild(ta);
      } catch (e) { ok = false; }
    }
    if (SK.toast) SK.toast(ok ? '코드 ' + txt + ' 를 복사했습니다.' : '복사가 막혔습니다 — 코드를 길게 눌러 직접 복사해 주세요.');
  }

  function doClaim(m, root) {
    if (!SK.Coupon || !SK.Coupon.redeem) {
      m._chMsg = '쿠폰 기능을 아직 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.';
      m._chMsgBad = true; paintCode(m, root); return;
    }
    var r = SK.Coupon.redeem(CODE);
    if (r.ok) {
      m._chWin = r; m._chMsg = ''; m._chMsgBad = false;
      if (SK.sfx) { try { SK.sfx.play('ui'); } catch (e) { /* ignore */ } }
      if (SK.toast) SK.toast('🎟️ 손오공이 합류했습니다!');
      paint(m);
      var card = root.querySelector('.ch-win');
      if (card) { try { card.scrollIntoView({ block: 'nearest' }); } catch (e) { /* ignore */ } }
      return;
    }
    var txt = r.reason === 'used' ? '이미 사용한 코드입니다. 다른 기기에서 받았는지 확인해 주세요.'
      : r.reason === 'owned' ? '이미 손오공을 보유하고 있습니다 — 중복 지급되지 않습니다.'
      : r.reason === 'notready' ? '특전 영웅 데이터를 아직 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.'
      : '코드를 받지 못했습니다. 잠시 뒤 다시 시도해 주세요.';
    m._chMsg = '⚠️ ' + txt; m._chMsgBad = true;
    paintCode(m, root);
  }

  function paintForm(m, root) {
    var box = root.querySelector('#ch-form');
    if (!box) return;
    var wrote = readMine().length > 0;
    if (m._chMode === 'idle' && wrote) {
      box.innerHTML = '<div class="ch-done-row"><span>✅ 응원 등록 완료</span>' +
        '<button type="button" class="ch-more" id="ch-more">한마디 더 남기기</button></div>';
      var more = box.querySelector('#ch-more');
      if (more) more.onclick = function () { m._chMode = 'extra'; paintForm(m, root); var t = root.querySelector('#ch-text'); if (t) { try { t.focus(); } catch (e) { /* ignore */ } } };
      return;
    }
    var full = !wrote;
    var nick = readStr(NICK_KEY) || defaultNick();
    box.innerHTML = '<div class="ch-form">' +
      '<div class="ch-form-head"><b>' + (full ? '한 줄 응원 남기기' : '한마디 더 남기기') + '</b>' +
        '<em>' + (full ? '등록하면 손오공 코드가 열립니다' : '도배 방지 1분 간격') + '</em></div>' +
      '<label class="ch-label" for="ch-nick">닉네임 <em>1~' + NICK_MAX + '자</em></label>' +
      '<input id="ch-nick" class="ch-input" type="text" maxlength="' + NICK_MAX + '" autocomplete="off" ' +
        'placeholder="예) 난타전고수" value="' + esc(nick) + '">' +
      '<label class="ch-label" for="ch-text">한 줄 응원 <em>' + TEXT_MIN + '~' + TEXT_MAX + '자</em></label>' +
      '<textarea id="ch-text" class="ch-text" rows="2" maxlength="' + TEXT_MAX + '" ' +
        'placeholder="예) 80거점 천하통일까지 달린다! 재밌게 하고 있어요"></textarea>' +
      '<div class="ch-meta"><span id="ch-cnt">0 / ' + TEXT_MAX + '</span><em id="ch-cool"></em></div>' +
      '<div class="ch-msg" id="ch-err" hidden></div>' +
      '<button type="button" class="ch-send" id="ch-send">' + (full ? '💬 댓글 등록하고 손오공 받기' : '💬 응원 남기기') + '</button>' +
    '</div>';

    var ta = box.querySelector('#ch-text');
    var cnt = box.querySelector('#ch-cnt');
    if (ta && cnt) {
      ta.addEventListener('input', function () {
        cnt.textContent = ta.value.trim().length + ' / ' + TEXT_MAX;
        cnt.className = ta.value.trim().length > TEXT_MAX ? 'over' : '';
      });
    }
    var send = box.querySelector('#ch-send');
    if (send) send.onclick = function () { submit(m, root); };
    if (ta) {
      ta.addEventListener('keydown', function (e) {
        if ((e.ctrlKey || e.metaKey) && (e.key === 'Enter' || e.keyCode === 13)) { e.preventDefault(); submit(m, root); }
      });
    }
    tickCool(m, root);
  }

  /* 쿨다운 남은 초를 버튼 옆에 보여 주고, 0이 되면 버튼을 되살린다 */
  function tickCool(m, root) {
    var el = root.querySelector('#ch-cool');
    var send = root.querySelector('#ch-send');
    if (!el || !send) return;
    if (m._chTick) { clearInterval(m._chTick); m._chTick = null; }
    var sync = function () {
      if (!document.body.contains(el)) { if (m._chTick) clearInterval(m._chTick); m._chTick = null; return; }
      var left = readMine().length ? coolLeft() : 0;
      if (left > 0) {
        el.textContent = '⏳ ' + left + '초 뒤에 다시 남길 수 있습니다';
        send.disabled = true;
        send.classList.add('off');
        send.textContent = '잠시 후 다시 (' + left + '초)';
      } else {
        el.textContent = '';
        send.disabled = false;
        send.classList.remove('off');
        send.textContent = readMine().length ? '💬 응원 남기기' : '💬 댓글 등록하고 손오공 받기';
        if (m._chTick) { clearInterval(m._chTick); m._chTick = null; }
      }
    };
    sync();
    if (coolLeft() > 0) m._chTick = setInterval(sync, 1000);
  }

  function showErr(root, text) {
    var el = root.querySelector('#ch-err');
    if (!el) return;
    el.hidden = !text;
    el.className = 'ch-msg' + (text ? ' bad' : '');
    el.textContent = text || '';
  }

  function submit(m, root) {
    var nick = root.querySelector('#ch-nick');
    var text = root.querySelector('#ch-text');
    var r = add(nick ? nick.value : '', text ? text.value : '');
    if (!r.ok) {
      var msg = MSG[r.reason] || MSG.text_empty;
      if (r.reason === 'text_short') msg = msg + (r.len || 0) + '/' + TEXT_MIN + ')';
      if (r.reason === 'cool') msg = MSG.cool + ' (약 ' + (r.left || 60) + '초)';
      showErr(root, (r.reason === 'cool' || r.reason === 'dup' ? '⚠️ ' : '❌ ') + msg);
      if (SK.sfx) { try { SK.sfx.play('ui'); } catch (e) { /* ignore */ } }
      return r;
    }
    m._chMode = 'idle';
    m._chMsg = ''; m._chMsgBad = false;
    paint(m);
    if (SK.sfx) { try { SK.sfx.play('ui'); } catch (e) { /* ignore */ } }
    if (SK.toast) SK.toast('💬 응원이 등록되었습니다 — 손오공 코드를 확인하세요!');
    var code = root.querySelector('#ch-code');
    if (code) { try { code.scrollIntoView({ block: 'nearest' }); } catch (e) { /* ignore */ } }
    return r;
  }

  function paintList(m, root) {
    var box = root.querySelector('#ch-list');
    var cnt = root.querySelector('#ch-count');
    if (!box) return;
    /* 이 기기 기록 + 제작자 공식 + (서버를 붙였으면) 받아 온 목록 → 최신 순 */
    var rows = all().concat(m._rows || []);
    var seen = {};
    rows = rows.filter(function (c) {
      var k = c.id || (c.nick + '|' + c.text);
      if (seen[k]) return false;
      seen[k] = 1; return true;
    }).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    if (cnt) cnt.textContent = rows.length + '개';
    box.innerHTML = rows.map(function (c) {
      return '<div class="ch-row">' +
        '<div class="ch-row-head"><b class="ch-nick">' + esc(c.nick) + '</b>' +
          (c.official ? '<span class="ch-official">공식</span>' : '') +
          '<em class="ch-date">' + esc(dateStr(c.ts)) + '</em></div>' +
        '<p class="ch-ptext">' + esc(c.text) + '</p>' +
      '</div>';
    }).join('');
  }

  function paint(m) {
    var root = m.el.querySelector('.ch-wrap');
    if (!root) return;
    paintCode(m, root);
    paintForm(m, root);
    paintList(m, root);
  }

  function open() {
    if (!SK.modal) return null;
    var dup = document.querySelector('#modal-root .modal-layer .ch-wrap');
    if (dup) { var l0 = dup.closest('.modal-layer'); if (l0) l0.scrollTop = 0; return null; }
    var m = SK.modal({
      kicker: '응원 이벤트',
      title: '💬 응원 댓글판',
      body: bodyHTML(),
      scrollHint: true,
      actions: [{ label: '닫기', primary: true }],
      dismissible: true,
    });
    m._chMode = readMine().length ? 'idle' : 'full';
    m._chWin = null; m._chMsg = ''; m._chMsgBad = false; m._rows = null; m._chTick = null;
    paint(m);
    /* 서버를 붙였을 때만 실제로 돈다(지금은 REMOTE=null 이라 호출되지 않는다) */
    if (remoteReady()) {
      remotePull(function (rows) {
        if (!rows || !rows.length) return;
        m._rows = rows;
        var root = m.el.querySelector('.ch-wrap');
        if (root) paintList(m, root);
      });
    }
    return m;
  }

  /* 표지 [💬 응원 댓글판] */
  function bindTitle() {
    var b = document.getElementById('btn-cheer');
    if (!b || b._chBound) return;
    b._chBound = true;
    b.onclick = function () { open(); };
  }
  function boot() {
    bindTitle();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindTitle);
  }
  boot();

  SK.Cheer = {
    open: open,
    add: add,
    list: all,
    mine: readMine,
    code: CODE,
    /* 검수용 — 이 기기 기록 지우기 */
    reset: function () { writeMine([]); writeStr(LAST_KEY, '0'); return true; }
  };
})();
