/* =====================================================================
 * js/v741_overlay.js — v7.41 참모 이벤트 · 전투 컷인 · 맛보기 · 도감 특전 (새 파일)
 * 기존 파일을 건드리지 않고 SK 의 공개 자리에만 걸린다. 깨져도 본 게임은 그대로 돈다(전부 try/catch).
 * index.html 에서 js/strategists_v653.js · app.js · battle.js · dlc.js 뒤에 불러야 한다.
 * ===================================================================== */
(function (g) {
  'use strict';
  var SK = g.SK || (g.SK = {});
  if (SK.V741) return;
  var V = SK.V741 = { ver: '7.41' };

  function S() { return SK.state; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function PF() { try { return SK.PF ? SK.PF() : (S() && S().playerFaction); } catch (e) { return null; } }
  function mine() {
    var s = S(); if (!s || !s.cities || !SK.CITY_LIST) return [];
    var f = PF();
    return SK.CITY_LIST.filter(function (c) { var cs = s.cities[c.id]; return cs && cs.owner === f; })
      .map(function (c) { return { id: c.id, name: c.name, cs: s.cities[c.id] }; });
  }
  function richest(key) {
    var m = mine().sort(function (a, b) { return (b.cs[key] || 0) - (a.cs[key] || 0); });
    return m[0] || null;
  }
  /* 사건 한 번의 기준 금액: 지금 가진 금의 6% (최소 80 · 최대 600) */
  function unit() {
    var t = 0; try { t = SK.totalGold ? SK.totalGold() : 0; } catch (e) { t = 0; }
    return clamp(Math.round(t * 0.06 / 10) * 10, 80, 600);
  }
  function addGold(n) { var c = richest('gold'); if (!c) return 0; c.cs.gold = Math.max(0, Math.round((c.cs.gold || 0) + n)); return n; }
  function addFood(n) { var c = richest('food'); if (!c) return 0; c.cs.food = Math.max(0, Math.round((c.cs.food || 0) + n)); return n; }
  function addAll(key, n, lo, hi) {
    mine().forEach(function (c) { c.cs[key] = clamp(Math.round((c.cs[key] || 0) + n), lo == null ? 0 : lo, hi == null ? 100 : hi); });
  }
  function rnd() { return Math.random(); }
  function won(n) { return n.toLocaleString('ko-KR') + '금'; }
  function buff() { var o = SK.stratEnsure ? SK.stratEnsure(S()) : null; if (!o) return {}; o.buff = o.buff || {}; return o.buff; }

  /* ───────────── 참모 전용 월간 사건 (임명한 참모 1명 · 월 1회) ───────────── */
  var EV = {
    deoksun: { title: '덕순의 찐빵 바구니', intro: '“군주님, 찐빵 쪄 왔어요. 배가 비면 정치도 안 돼요.”',
      a: { label: '찐빵 나눠 먹기', desc: '모든 성 민심 +2', run: function () { addAll('loyalty', 2); return '민심이 올랐어요 (+2).'; } },
      b: { label: '장부 같이 보기', desc: '금 +0.5단위', run: function (b) { addGold(Math.round(b * 0.5)); return '새는 돈을 잡았어요 (+' + won(Math.round(b * 0.5)) + ').'; } } },
    hayeon: { title: '하연의 장부 점검', intro: '“이번 달 장부에 틀린 데가 두 군데 있어요. 어떻게 할까요?”',
      a: { label: '꼼꼼히 바로잡기', desc: '금 +1단위 (확실)', run: function (b) { addGold(b); return '장부를 바로잡았어요 (+' + won(b) + ').'; } },
      b: { label: '밀린 세금 독촉', desc: '금 +2단위 · 50% 확률로 민심 -3', run: function (b) { addGold(2 * b); if (rnd() < 0.5) { addAll('loyalty', -3); return '독촉이 통했지만 원성이 났어요 (+' + won(2 * b) + ', 민심 -3).'; } return '조용히 거뒀어요 (+' + won(2 * b) + ').'; } } },
    seoryeong: { title: '서령의 병적 정리', intro: '“명부를 정리하다 보니 놀고 있는 장정이 꽤 있어요.”',
      a: { label: '자원병 받기', desc: '가장 병력 많은 성 병력 +5% (최소 150명)', run: function () { var c = richest('troops'); if (!c) return '받을 성이 없어요.'; var n = Math.max(150, Math.round((c.cs.troops || 0) * 0.05)); c.cs.troops = (c.cs.troops || 0) + n; return c.name + '에 병사 ' + n + '명이 들어왔어요.'; } },
      b: { label: '정예 훈련', desc: '모든 성 훈련도 +4', run: function () { addAll('train', 4); return '훈련도가 올랐어요 (+4).'; } } },
    cheongran: { title: '청란의 야시장 순찰', intro: '“야시장이 시끄러워요. 단속할까요, 한판 열어 줄까요?”',
      a: { label: '순찰 늘리기', desc: '모든 성 치안 +4', run: function () { addAll('order', 4); return '치안이 올랐어요 (+4).'; } },
      b: { label: '잔치 열어 주기', desc: '금 -0.4단위 · 모든 성 민심 +4', run: function (b) { addGold(-Math.round(b * 0.4)); addAll('loyalty', 4); return '잔치로 민심이 올랐어요 (민심 +4, ' + won(Math.round(b * 0.4)) + ' 썼어요).'; } } },
    seolhwa: { title: '설화의 시세 놀이', intro: '“오늘 시전 값이 들쭉날쭉이에요. 살짝 건드려 볼까요?”',
      a: { label: '푼돈 굴리기', desc: '금 +0.4단위 (확실)', run: function (b) { addGold(Math.round(b * 0.4)); return '소소하게 벌었어요 (+' + won(Math.round(b * 0.4)) + ').'; } },
      b: { label: '크게 걸기', desc: '금 1단위를 걸어 약 65%로 2.2단위 회수, 실패하면 0.4단위만 회수', run: function (b) { addGold(-b); if (rnd() < 0.65) { addGold(Math.round(2.2 * b)); return '대박이에요! 순이익 ' + won(Math.round(1.2 * b)) + '.'; } addGold(Math.round(0.4 * b)); return '값이 거꾸로 갔어요… 손해 ' + won(Math.round(0.6 * b)) + '.'; } } },
    soeun: { title: '소은의 밀정 보고', intro: '“적 성문 교대 시간을 알아냈어요. 이 정보를 어디에 쓸까요?”',
      a: { label: '성문 교대 노리기', desc: '다음 전투에서 적 사기 -12', run: function () { buff().enemyMorale = -12; return '다음 전투에서 적의 사기가 꺾인 채 시작해요.'; } },
      b: { label: '곡식 값 정보 팔기', desc: '금 +0.6단위', run: function (b) { addGold(Math.round(b * 0.6)); return '정보를 팔았어요 (+' + won(Math.round(b * 0.6)) + ').'; } } },
    chaerin: { title: '채린의 물길 지름길', intro: '“강 아래로 보급선이 하나 더 있어요. 지금 쓸 수 있어요.”',
      a: { label: '지름길로 보급', desc: '군량 +1.5단위', run: function (b) { addFood(Math.round(b * 1.5)); return '군량이 들어왔어요 (+' + Math.round(b * 1.5) + ').'; } },
      b: { label: '뱃노래로 사기 올리기', desc: '다음 전투 아군 사기 +8', run: function () { buff().allyMorale = 8; return '다음 전투에서 아군 사기가 높게 시작해요.'; } } },
    aran: { title: '아란의 땅 파기', intro: '“저기 둔덕 보여요? 한 자만 파 보면 뭐 나와요, 진짜로.”',
      a: { label: '얕게 파 보기', desc: '금 +0.5단위 (확실)', run: function (b) { addGold(Math.round(b * 0.5)); return '옛 동전 몇 닢이 나왔어요 (+' + won(Math.round(b * 0.5)) + ').'; } },
      b: { label: '깊이 파 보기', desc: '45%로 금 +2.6단위, 55%로 금 -0.3단위', run: function (b) { if (rnd() < 0.45) { addGold(Math.round(2.6 * b)); return '부장품이 나왔어요! (+' + won(Math.round(2.6 * b)) + ').'; } addGold(-Math.round(0.3 * b)); return '흙만 나왔어요… 인부 품삯 ' + won(Math.round(0.3 * b)) + '.'; } } },
    yeonhwa: { title: '연화의 북소리', intro: '“병영이 조용해요. 북 한 번 두드려 볼까요?”',
      a: { label: '저녁 연주', desc: '모든 성 민심 +3', run: function () { addAll('loyalty', 3); return '민심이 올랐어요 (+3).'; } },
      b: { label: '출정가 연습', desc: '다음 전투 아군 사기 +10', run: function () { buff().allyMorale = 10; return '다음 전투에서 아군 사기가 높게 시작해요.'; } } },
    jua: { title: '주아의 역참 점검', intro: '“역참 말이 놀고 있어요. 팔까요, 보급에 쓸까요?”',
      a: { label: '말 교환', desc: '금 +0.7단위', run: function (b) { addGold(Math.round(b * 0.7)); return '말을 바꿔 팔았어요 (+' + won(Math.round(b * 0.7)) + ').'; } },
      b: { label: '빠른 보급로', desc: '군량 +1.2단위', run: function (b) { addFood(Math.round(b * 1.2)); return '군량이 빨리 들어왔어요 (+' + Math.round(b * 1.2) + ').'; } } },
    danbi: { title: '단비의 약초 달이기', intro: '“약탕이 끓었어요. 누가 먼저 마실래요?”',
      a: { label: '부상병 돌보기', desc: '모든 성 부상병의 30%가 복귀 (없으면 민심 +1)', run: function () { var n = 0; mine().forEach(function (c) { var w = c.cs.wounded || 0; if (w > 0) { var h = Math.round(w * 0.3); c.cs.wounded = w - h; c.cs.troops = (c.cs.troops || 0) + h; n += h; } }); if (!n) { addAll('loyalty', 1); return '돌볼 부상병이 없어서 민심만 올랐어요 (+1).'; } return '부상병 ' + n + '명이 돌아왔어요.'; } },
      b: { label: '푹 쉬게 하기', desc: '모든 성 민심 +3 · 훈련도 -1', run: function () { addAll('loyalty', 3); addAll('train', -1); return '민심 +3, 훈련도 -1.'; } } },
    eunseo: { title: '은서의 장부 총정리', intro: '“성 하나에 몰아서 할까요, 전부 조금씩 할까요?”',
      a: { label: '한 성에 집중', desc: '금 +0.7단위 · 군량 +0.7단위', run: function (b) { addGold(Math.round(b * 0.7)); addFood(Math.round(b * 0.7)); return '금과 군량이 함께 늘었어요 (+' + Math.round(b * 0.7) + '씩).'; } },
      b: { label: '전 성 점검', desc: '모든 성 훈련도 +2 · 치안 +2', run: function () { addAll('train', 2); addAll('order', 2); return '훈련도와 치안이 올랐어요 (+2씩).'; } } },
    biyeon: { title: '비연의 별점', intro: '“별이 좋아요. 바람이 어느 쪽으로 불지 말해 줄까요?”',
      a: { label: '바람 읽기', desc: '다음 전투 아군 계략 위력 +10%', run: function () { buff().ji = 0.10; return '다음 전투에서 계략이 더 세져요.'; } },
      b: { label: '길일 택하기', desc: '금 +0.4단위 · 모든 성 민심 +2', run: function (b) { addGold(Math.round(b * 0.4)); addAll('loyalty', 2); return '길일을 잡았어요 (+' + won(Math.round(b * 0.4)) + ', 민심 +2).'; } } },
  };
  V.events = EV;

  function modalOpen() { try { return document.querySelectorAll('#modal-root .modal-layer:not(.out)').length > 0; } catch (e) { return true; } }
  function busy() {
    try { if (SK.adminMode === true) return true; } catch (e) { /* ignore */ }
    try { if (g.SKTUT && g.SKTUT.active) return true; } catch (e) { /* ignore */ }
    try { if (SK.battleLive && SK.battleLive()) return true; } catch (e) { return true; }
    return modalOpen() || (g.document && g.document.hidden);
  }
  function faceUrl(id) { try { return SK.stratPoseUrl ? SK.stratPoseUrl(id, 'think') : ''; } catch (e) { return ''; } }

  function showEvent(id) {
    var d = EV[id]; if (!d || !SK.modal) return false;
    var def = (SK.STRATEGIST_BY_ID || {})[id] || {};
    var b = unit();
    function pick(opt) {
      return { label: opt.label, desc: opt.desc.replace(/([0-9.]+)단위/g, function (m, n) { return String(Math.round(parseFloat(n) * b)); }), primary: opt === d.a, onClick: function () {
        var msg = ''; try { msg = opt.run(b) || ''; } catch (e) { msg = ''; }
        try { SK.save && SK.save(); } catch (e) { /* ignore */ }
        try { SK.refreshHud && SK.refreshHud(); } catch (e) { /* ignore */ }
        if (msg && SK.toast) SK.toast('🌸 ' + (def.name || '') + ' — ' + msg);
      } };
    }
    SK.modal({ kicker: '🌸 ' + (def.role || '참모') + ' ' + (def.name || ''), title: d.title,
      body: '<div class="v741-ev"><img class="v741-face" src="' + faceUrl(id) + '" alt="" onerror="this.style.display=\'none\'"><p>' + d.intro + '</p><p class="v741-sub">이번 달 기준 금액 ' + b + '금 (가진 금의 6%)</p></div>',
      actions: [pick(d.a), pick(d.b)] });
    return true;
  }

  /* ───────────── 맛보기 : 첫 승전 뒤 하연 3개월 ───────────── */
  var TRIAL_ID = 'hayeon', TRIAL_MONTHS = 3;
  function maybeStartTrial(s, o) {
    if (o.trialUsed || o.trial) return;
    var wins = (s.rec && s.rec.wins) || 0;
    if (wins < 1) return;
    /* v7.42 — 침공·외교·다른 창이 떠 있거나 대기 중이면 띄우지 않고 다음 틱에 다시 본다 */
    if (modalOpen() || s.pendingInvasion || (s.invasionQueue && s.invasionQueue.length) || s.pendingMarch) return;
    if (SK.stratUnlocked && SK.stratUnlocked(TRIAL_ID)) { o.trialUsed = 1; return; }
    o.trialUsed = 1; o.trial = { id: TRIAL_ID, left: TRIAL_MONTHS };
    o.active = TRIAL_ID;
    try { SK.save && SK.save(); } catch (e) { /* ignore */ }
    var def = (SK.STRATEGIST_BY_ID || {})[TRIAL_ID] || {};
    if (SK.modal) SK.modal({ kicker: '🌸 첫 승전 선물', title: '하연이 ' + TRIAL_MONTHS + '개월 도와드려요',
      body: '<div class="v741-ev"><img class="v741-face" style="width:auto;height:auto;max-width:34vw;max-height:20vh" src="' + faceUrl(TRIAL_ID) + '" alt="" onerror="this.style.display=\'none\'"><p>“첫 승전 축하드려요. ' + TRIAL_MONTHS + '개월 동안 제가 장부를 봐 드릴게요. 맘에 들면 나중에 또 불러 주세요.”</p><p class="v741-sub">세금·군량 +5% · 매달 장부 사건 1건 · 기간이 끝나면 덕순으로 돌아갑니다</p></div>',
      actions: [{ label: '좋아요', primary: true }] });
  }
  function tickTrial(o) {
    if (!o.trial) return;
    o.trial.left -= 1;
    if (o.trial.left <= 0) {
      delete o.trial;
      try { if (o.active === TRIAL_ID) o.active = SK.stratFreeId ? SK.stratFreeId() : 'deoksun'; } catch (e) { /* ignore */ }
      if (SK.toast) SK.toast('하연의 체험이 끝났어요. 계속 쓰려면 상점 [🌸 여군사]에서 만날 수 있어요.');
    }
  }

  /* ───────────── 매 틱 감시: 달이 바뀌었는지 · 도감 특전 ───────────── */
  var CODEX = [[100, 6000, '천하 만물 수집가'], [50, 3000, '박물군자'], [25, 1500, '도감 수집가'], [10, 600, '호기심 군주']];
  function codexPct() { try { var q = SK.codexStats(); return ((q.gPct || 0) + (q.tPct || 0)) / 2; } catch (e) { return 0; } }
  V.codexPct = codexPct;
  function codexTier() { var p = codexPct(); for (var i = 0; i < CODEX.length; i++) if (p >= CODEX[i][0]) return CODEX[i]; return null; }
  V.codexTier = codexTier;
  function applyCodexPerk(s) {
    s.v741 = s.v741 || {};
    if (s.v741.codexDone) return;
    s.v741.codexDone = 1;
    var t = codexTier(); if (!t) return;
    var c = richest('gold'); if (!c) return;
    c.cs.gold = Math.round((c.cs.gold || 0) + t[1]);
    s.v741.title = t[2];
    try { SK.save && SK.save(); } catch (e) { /* ignore */ }
    if (SK.toast) SK.toast('📖 도감 ' + codexPct().toFixed(1) + '% — 「' + t[2] + '」 특전: 시작 금 +' + t[1].toLocaleString('ko-KR'));
  }

  var lastSeenTurn = null;
  function tick() {
    try {
      var s = S(); if (!s || s.over || !s.cities) return;
      if (s.turn <= 1 && !(s.v741 && s.v741.codexDone)) { if (!busy()) applyCodexPerk(s); }
      var o = SK.stratEnsure ? SK.stratEnsure(s) : null; if (!o) return;
      if (o.evTurn == null) { o.evTurn = s.turn; return; }
      if (busy()) return;
      maybeStartTrial(s, o);
      if (s.turn > o.evTurn) {
        var dTurn = Math.max(1, Math.min(12, s.turn - o.evTurn));
        o.evTurn = s.turn;
        for (var ti = 0; ti < dTurn; ti++) tickTrial(o);
        o.evPending = 1; /* 다른 창이 떠 있으면 닫힐 때까지 기다렸다가 띄운다 */
        try { SK.save && SK.save(); } catch (e) { /* ignore */ }
      }
      if (o.evPending && !modalOpen()) {
        var a = SK.stratActive ? SK.stratActive() : null;
        o.evPending = 0;
        if (a && EV[a.id]) showEvent(a.id);
      }
    } catch (e) { /* 참모 사건이 깨져도 본 게임은 그대로 */ }
  }
  setInterval(tick, 900);

  /* ───────────── 전투 컷인 ───────────── */
  var LINES = {
    deoksun: { open: '“든든히 먹고 시작해요. 배고픈 군사는 질 수밖에 없어요.”', crisis: '“아이고, 이러다 곡식만 날리겠네. 얼른 물러서요!”' },
    hayeon: { open: '“손익은 이미 계산했어요. 이길 장사예요.”', crisis: '“적자예요, 이건. 병력 아껴요, 군주님.”' },
    seoryeong: { open: '“명부대로 움직이면 돼요. 한 명도 헛되이 쓰지 마요.”', crisis: '“명부에서 지워지는 이름이 늘어요. 대열부터 다시 짜요.”' },
    cheongran: { open: '“질서 있게 가요. 뛰어가면 다쳐요.”', crisis: '“진정해요! 흩어지면 더 다쳐요!”' },
    seolhwa: { open: '“밑천은 걸었어요. 본전은 뽑아 오세요.”', crisis: '“손절도 장사예요. 지금이 물러설 때예요.”' },
    soeun: { open: '“문 지키는 놈들 졸고 있어요. 지금이에요.”', crisis: '“매복이 더 있어요. 정보가 틀렸나…”' },
    chaerin: { open: '“바람 좋고 물살도 좋네요. 뱃길로 치고 가요!”', crisis: '“물때가 바뀌어요. 이러다 휩쓸려요!”' },
    aran: { open: '“여기 땅 밑에 뭐 있을 것 같은데… 아, 전투 먼저요.”', crisis: '“살아서 파야 보물도 있죠! 물러서요!”' },
    yeonhwa: { open: '“북 울려요! 발맞춰 가요!”', crisis: '“북소리가 흩어져요… 다시 한 번, 다 같이!”' },
    jua: { open: '“말은 준비됐어요. 때맞춰 치고 빠져요.”', crisis: '“말 먼저 빼요. 목숨이 먼저예요!”' },
    danbi: { open: '“다치면 바로 와요. 약탕 끓여 놨어요.”', crisis: '“그만 다쳐요! 약이 모자라요!”' },
    eunseo: { open: '“계획대로만 가면 돼요. 마무리는 제가 해요.”', crisis: '“계획이 틀어졌어요. 순서부터 다시 잡아요.”' },
    biyeon: { open: '“바람이 북서에서 와요. 불은 그쪽에서 붙어요.”', crisis: '“별이 어두워요. 오늘은 조심해요.”' },
  };
  V.lines = LINES;
  function css() {
    if (document.getElementById('v741-css')) return;
    var st = document.createElement('style'); st.id = 'v741-css';
    st.textContent = '.v741-cut{position:fixed;left:8px;right:8px;top:64px;z-index:9998;display:flex;gap:8px;align-items:center;padding:8px 10px;border:1px solid #c9a24b;border-radius:10px;background:rgba(24,16,8,.92);color:#f3e6c8;pointer-events:none;animation:v741in .25s ease-out,v741out .35s ease-in 2.6s forwards}.v741-cut img{width:44px;height:44px;border-radius:8px;object-fit:cover;object-position:top}.v741-cut b{display:block;font-size:12px;color:#e8c872}.v741-cut span{font-size:13px;line-height:1.35}@keyframes v741in{from{transform:translateY(-12px);opacity:0}to{transform:none;opacity:1}}@keyframes v741out{to{opacity:0;transform:translateY(-8px)}}.v741-ev{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-start}.v741-face{width:72px;height:72px;border-radius:10px;object-fit:cover;object-position:top}.v741-ev p{flex:1 1 180px;margin:0}.v741-sub{font-size:12px;opacity:.75}.v741-cdx{margin:8px 0;padding:8px 10px;border:1px solid #c9a24b;border-radius:8px;font-size:12px;line-height:1.5}';
    document.head.appendChild(st);
  }
  /* v7.60a — 참모 말풍선을 전장 머리줄(.battle-top)과 '아군 | 적군' 병력 띠(.battle-armies) **아래**로 내려 띄운다.
     예전에는 fixed top:64px 이라 전투 시작·이어하기 때 병력 띠를 2~3초 덮었다(390×844).
     실제 병력 띠의 아래 끝을 재서 그 밑 6px 에 앉히므로 세로·가로 배치가 달라도 겹치지 않는다. */
  function placeCut(el) {
    try {
      var bar = document.querySelector('#screen-battle .battle-armies');
      var r = bar ? bar.getBoundingClientRect() : null;
      var top = (r && r.height > 0) ? Math.round(r.bottom) + 6 : 0;
      if (!top) {
        var hd = document.querySelector('#screen-battle .battle-top');
        var rh = hd ? hd.getBoundingClientRect() : null;
        if (rh && rh.height > 0) top = Math.round(rh.bottom) + 34;
      }
      if (top) el.style.top = top + 'px';
    } catch (e) { /* ignore */ }
  }
  function cutin(id, text) {
    try {
      css();
      var def = (SK.STRATEGIST_BY_ID || {})[id] || {};
      var el = document.createElement('div'); el.className = 'v741-cut'; el.setAttribute('role', 'status');
      var img = SK.stratFaceUrl ? SK.stratFaceUrl(id) : '';
      el.innerHTML = '<img src="' + img + '" alt="" onerror="this.style.display=\'none\'"><div><b>🌸 ' + (def.name || '') + ' · ' + (def.role || '') + '</b><span>' + text + '</span></div>';
      document.body.appendChild(el);
      placeCut(el);
      /* 화면이 아직 그려지기 전에 불렸을 수 있어 다음 프레임에 한 번 더 잰다 */
      if (g.requestAnimationFrame) g.requestAnimationFrame(function () { placeCut(el); });
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 3100);
    } catch (e) { /* 컷인이 깨져도 전투는 그대로 */ }
  }
  V.cutin = cutin;
  V.placeCut = placeCut;

  var _aura = SK.stratBattleAura;
  SK.stratBattleAura = function (B, type) {
    var r = null;
    try { r = _aura ? _aura.apply(this, arguments) : null; } catch (e) { r = null; }
    try {
      var s = S(); var o = s && SK.stratEnsure ? SK.stratEnsure(s) : null;
      var bf = o && o.buff;
      if (bf && B && B.units) {
        B.units.forEach(function (u) {
          if (!u || !u.alive) return;
          if (u.side === 'ally') {
            if (bf.allyMorale) { u.moraleMax = (u.moraleMax || 100) + bf.allyMorale; u.morale = Math.min(u.moraleMax, (u.morale == null ? 100 : u.morale) + bf.allyMorale); }
            if (bf.ji) u.ji = Math.round(u.ji * (1 + bf.ji));
          } else if (bf.enemyMorale) { u.morale = Math.max(0, (u.morale == null ? 100 : u.morale) + bf.enemyMorale); }
        });
        o.buff = null;
      }
      var a = SK.stratActive ? SK.stratActive() : null;
      if (a && LINES[a.id]) { B._v741id = a.id; cutin(a.id, LINES[a.id].open); }
    } catch (e) { /* ignore */ }
    return r;
  };
  setInterval(function () {
    try {
      var B = g.SKBattle && g.SKBattle.debug && g.SKBattle.debug.battle;
      if (!B || B.over || !B._v741id || B._v741crisis || !B.units) return;
      var hp = 0, mx = 0;
      B.units.forEach(function (u) { if (u && u.side === 'ally') { mx += u.maxHp || 0; hp += u.alive ? (u.hp || 0) : 0; } });
      if (mx > 0 && hp / mx < 0.4) { B._v741crisis = 1; cutin(B._v741id, LINES[B._v741id].crisis); }
    } catch (e) { /* ignore */ }
  }, 1500);

  /* ───────────── 도감 화면에 특전 줄 ───────────── */
  try {
    var root = document.getElementById('modal-root');
    if (root && g.MutationObserver) {
      new g.MutationObserver(function () {
        try {
          var bars = root.querySelectorAll('.p3h-bars, .cdx-prog');
          if (!bars.length || root.querySelector('.v741-cdx')) return;
          css();
          var p = codexPct(), t = codexTier(), html = '';
          CODEX.slice().reverse().forEach(function (x) { html += (p >= x[0] ? '✅ ' : '⬜ ') + x[0] + '% — 시작 금 +' + x[1].toLocaleString('ko-KR') + ' · 「' + x[2] + '」<br>'; });
          var _tgt = bars[bars.length - 1]; if (_tgt.classList && _tgt.classList.contains('cdx-prog') && _tgt.parentNode && _tgt.parentNode.querySelector('.p3h-bars')) return;
          _tgt.insertAdjacentHTML('afterend', '<div class="v741-cdx"><b>📖 수집 특전 (새 판 시작 때 지급)</b><br>' + html + '<span style="opacity:.7">지금 수집률 ' + p.toFixed(1) + '% (인물·보물 평균)</span></div>');
        } catch (e) { /* ignore */ }
      }).observe(root, { childList: true, subtree: true });
    }
  } catch (e) { /* ignore */ }
})(typeof window !== 'undefined' ? window : this);
