/* ══════════════════════════════════════════════════════════════
   삼국지-꼬마영웅 난타전 — 상태·화면·내정
   ══════════════════════════════════════════════════════════════ */
'use strict';
(function () {
  const SK = window.SK;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const fmt = (n) => Math.round(n).toLocaleString('ko-KR');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  function hasBatchim(word) {
    const s = String(word || '').trim();
    if (!s) return false;
    const c = s.charCodeAt(s.length - 1);
    if (c < 0xAC00 || c > 0xD7A3) return false;
    return (c - 0xAC00) % 28 !== 0;
  }
  function josa(word, kind) {
    const b = hasBatchim(word);
    const m = { eun: b ? '은' : '는', i: b ? '이' : '가', eul: b ? '을' : '를', euro: b ? '으로' : '로', gwa: b ? '과' : '와' };
    return word + (m[kind] || '');
  }
  SK.josa = josa;
  const MONTHS = SK.MONTH_NAMES;
  const SAVE_KEY = 'samgukji-jojo-v4-save';

  /* ───────────── 도시 런타임 ───────────── */
  const CITY = SK.CITY;

  let cityActorUid = null;   // 이번 달 내정을 맡을 장수
  function PF() { return (SK.state && SK.state.playerFaction) || 'neutral'; }
  SK.PF = PF;

  /* ══════════════════════════════════════════════════════════════
     v5.49 — 책략(기술)에는 반격이 없는 대신, 모든 부대의 최대 MP를 절반으로
     · 한 전투에 책략을 2~3번만 쓰게 되어 점령한 마을(MP +8)·본진(+10)의 값이 커진다
     · 아군 장수는 maxMpOf, 일반·적 부대는 battle.js maxMpBase가 같은 비율(0.5)
     v5.59 — 문관(책사·도사·풍수사)만 0.65 — 평타가 약해 책략이 마르면 할 일이 없다.
     배율은 data.js `SK.mpScaleOf` 한 곳에 있다.
     ══════════════════════════════════════════════════════════════ */

  /* ══════════════════════════════════════════════════════════════
     v5.48 — 관아(본부) 배속과 능력치별 소폭 가산점
     · 관아는 시설 칸(6/8/10)을 쓰지 않는 성의 본부 건물이다.
       본성은 군주가, 지성은 임명된 태수가 자동으로 머리 자리에 앉는다.
     · 배속은 이름표만 붙는 것이라 군주·태수의 이번 달 행동을 잠그지 않는다.
     · 정치 → 생산(금 수입·농원 수확·병영 징병) 최대 +8%
       통솔 → 징병량 · 훈련(훈련도·[훈련] 효율) 최대 +6%
       무력 → 순찰·치안(매달 치안 상승·도적 억제) 최대 +6%
       지력 → 계략(적 계략 방어 · 우리 첩보·계략 성공률) 최대 +6%
       매력 → 탐색·등용 최대 +6%
       40 이하는 0%, 40에서 0.12%씩 올라 60 +2.4% · 70 +3.6% · 80 +4.8% · 90 +6.0%
       (정치만 100에서 +7.2%, 상한 +8%) — 밸런스가 무너지지 않을 만큼만 준다.
     ══════════════════════════════════════════════════════════════ */
  const OFFICE_CAPS = { pol: 0.08, tong: 0.06, wu: 0.06, ji: 0.06, cha: 0.06 };
  SK.OFFICE_CAPS = OFFICE_CAPS;
  function officePctOf(stat, cap) {
    return Math.min(cap, Math.max(0, ((Number(stat) || 0) - 40) * 0.0012));
  }
  SK.officePctOf = officePctOf;
  function officeHeadOf(cityId) {
    const s = SK.state;
    const cs = s && s.cities && s.cities[cityId];
    if (!cs || cs.owner !== PF()) return null;
    const g = officerOf(cityId, 'gov');
    if (!g) return null;
    const lord = (SK.factionInfo(PF()) || {}).lord || '';
    return { cityId: cityId, hero: g, title: lord && g.name === lord ? '군주' : '태수',
      capital: cityId === s.playerCapital };
  }
  SK.officeHeadOf = officeHeadOf;
  function officeBonusOf(cityId) {
    const head = officeHeadOf(cityId);
    if (!head) return { head: null, pol: 0, tong: 0, wu: 0, ji: 0, cha: 0, any: 0 };
    const h = head.hero;
    const b = {
      head: head,
      pol: officePctOf(effStat(h, 'pol'), OFFICE_CAPS.pol),
      tong: officePctOf(effStat(h, 'tong'), OFFICE_CAPS.tong),
      wu: officePctOf(effStat(h, 'wu'), OFFICE_CAPS.wu),
      ji: officePctOf(effStat(h, 'ji'), OFFICE_CAPS.ji),
      cha: officePctOf(effStat(h, 'cha'), OFFICE_CAPS.cha),
    };
    b.any = Math.max(b.pol, b.tong, b.wu, b.ji, b.cha);
    return b;
  }
  SK.officeBonusOf = officeBonusOf;
  /* 화면·보고용 — 한 자리 소수 퍼센트 (0%는 그대로 0.0%) */
  function pctTxt(v) { return (Math.round(v * 1000) / 10).toFixed(1); }
  SK.pctTxt = pctTxt;
  function officeChips(b) {
    const p = b || officeBonusOf(null);
    return [
      { key: 'pol', label: '생산', v: p.pol, tip: '금 수입 · 농원 수확 · 병영 징병' },
      { key: 'tong', label: '징병·훈련', v: p.tong, tip: '달마다 병영 징병량 · 훈련도와 [훈련] 효율' },
      { key: 'wu', label: '순찰', v: p.wu, tip: '달마다 치안 상승 · 도적 억제' },
      { key: 'ji', label: '계략', v: p.ji, tip: '적 계략 방어 · 첩보·계략 성공률' },
      { key: 'cha', label: '탐색·등용', v: p.cha, tip: '탐색 보물·인재 발견 · 주점 등용 확률' },
    ].map((x) => ({ ...x, text: `${x.label} +${pctTxt(x.v)}%` }));
  }
  SK.officeChips = officeChips;
  function officeChipHtml(b) {
    return `<span class="oh-chips">${officeChips(b).map((x) => `<i class="oh-chip k-${x.key}${x.v ? '' : ' zero'}" title="${x.tip}">${x.text}</i>`).join('')}</span>`;
  }
  SK.officeChipHtml = officeChipHtml;

  /* ══════════════════════════════════════════════════════════════
     v5.11 — 성마다 따로 쓰는 금·군량 창고
     · 모든 성이 자기 금(cs.gold)·군량(cs.food)을 가진다
     · 지금 다루는 성은 s.purseCity. s.gold / s.food는 그 성의 창고를 가리키는
       가상 속성이라, 기존 명령·건설·징병·수송 코드가 그대로 성 단위로 동작한다
     · 세력 전체 합계는 SK.totalGold / SK.totalFood로 센다
     ══════════════════════════════════════════════════════════════ */
  function purseCs(s) {
    s = s || SK.state;
    if (!s || !s.cities) return null;
    const pf = s.playerFaction || PF();
    const owned = (id) => { const cs = s.cities[id]; return cs && cs.owner === pf ? cs : null; };
    const want = [s.purseCity, s.lastCity, s.playerCapital];
    for (let i = 0; i < want.length; i++) { const cs = want[i] ? owned(want[i]) : null; if (cs) return cs; }
    const c = SK.CITY_LIST.find((x) => owned(x.id));
    return c ? owned(c.id) : null;
  }
  SK.purseCs = purseCs;
  /* v5.95 — 지금 금·군량이 잡히는 성의 id (purseCs와 같은 순서: purseCity → lastCity → playerCapital → 아무 내 성) */
  function purseIdOf(s) {
    s = s || SK.state;
    if (!s || !s.cities) return null;
    const pf = s.playerFaction || PF();
    const owned = (id) => { const cs = id ? s.cities[id] : null; return cs && cs.owner === pf ? cs : null; };
    const want = [s.purseCity, s.lastCity, s.playerCapital];
    for (let i = 0; i < want.length; i++) { if (owned(want[i])) return want[i]; }
    const c = SK.CITY_LIST.find((x) => owned(x.id));
    return c ? c.id : null;
  }
  SK.purseIdOf = purseIdOf;
  SK.setPurse = function (cityId) {
    const s = SK.state;
    if (!s || !cityId || !s.cities || !s.cities[cityId]) return;
    if (s.cities[cityId].owner === PF()) s.purseCity = cityId;
  };
  function installPurse(st) {
    ['gold', 'food'].forEach((k) => {
      try { delete st[k]; } catch (e) { /* ignore */ }
      Object.defineProperty(st, k, {
        enumerable: false, configurable: true,
        get() { const cs = purseCs(st); return cs ? Math.max(0, Math.round(Number(cs[k]) || 0)) : 0; },
        set(v) {
          const cs = purseCs(st);
          if (cs) cs[k] = Math.max(0, Math.round(Number(v) || 0));
          /* v5.95 — 금·군량이 바뀌는 순간 상단(지도·성 화면) 숫자를 다시 칠한다.
             포상·승격·등용처럼 창을 다시 열지 않는 소비에서도 숫자가 바로 줄어들게. */
          if (SK.purseHudPoke) SK.purseHudPoke();
        },
      });
    });
  }
  SK.installPurse = installPurse;
  SK.totalGold = function (s) {
    s = s || SK.state;
    if (!s || !s.cities) return 0;
    return SK.CITY_LIST.reduce((a, c) => { const cs = s.cities[c.id]; return a + (cs && cs.owner === PF() ? Math.round(cs.gold || 0) : 0); }, 0);
  };
  SK.totalFood = function (s) {
    s = s || SK.state;
    if (!s || !s.cities) return 0;
    return SK.CITY_LIST.reduce((a, c) => { const cs = s.cities[c.id]; return a + (cs && cs.owner === PF() ? Math.round(cs.food || 0) : 0); }, 0);
  };
  SK.ownedPurses = function (s) {
    s = s || SK.state;
    if (!s || !s.cities) return [];
    return SK.CITY_LIST.filter((c) => s.cities[c.id] && s.cities[c.id].owner === PF())
      .map((c) => ({ id: c.id, name: c.name, gold: Math.round(s.cities[c.id].gold || 0), food: Math.round(s.cities[c.id].food || 0),
        troops: Math.round(s.cities[c.id].troops || 0) }));
  };

  /* 도시 등급 — 농업·상업·성벽·민심의 평균이 오르면 Lv.1→Lv.5 */
  function cityLevel(cs) {
    if (!cs) return 1;
    const score = (cs.agri || 0) * 0.35 + (cs.comm || 0) * 0.30 + (cs.loyalty || 0) * 0.20 + (cs.def || 0) * 0.15;
    if (score >= 80) return 5;
    if (score >= 66) return 4;
    if (score >= 52) return 3;
    if (score >= 38) return 2;
    return 1;
  }
  SK.cityLevel = cityLevel;

  /* 징병 상한 — 인구의 15~20% (v5: 인구를 실제 규모로 올린 만큼 비율을 낮춰 병력 밸런스를 지킨다) */
  const CAP_RATE = 0.17;   // v5.41 — 도움말·시트 문구도 이 상수에서 만들어진다
  SK.CAP_RATE = CAP_RATE;
  function cityCap(cs) { return Math.max(1500, Math.floor((cs.pop || 10000) * CAP_RATE)); }
  SK.cityCap = cityCap;

  /* 시작 등급 — 대도시·중도시는 Lv.2, 소도시·관문·요새는 Lv.1 */
  function enforceStartLevel(cs, c) {
    const want = (c.type === 'capital' || c.type === 'mid') ? 2 : 1;
    let guard = 0;
    while (cityLevel(cs) < want && guard++ < 60) {
      cs.agri = Math.min(100, cs.agri + 2);
      cs.comm = Math.min(100, cs.comm + 2);
    }
    while (cityLevel(cs) > want && guard++ < 140) {
      cs.agri = Math.max(0, cs.agri - 2);
      cs.comm = Math.max(0, cs.comm - 2);
    }
  }

  /* v5.5 — 대도시 12 · 중도시 20 · 소도시 37 · 관문 9 · 요새 2 (80거점).
     관문·요새는 도시의 40~45%, 중도시는 소도시의 1.22배 수입을 가진다 */
  const ECON_MUL = { capital: 1.5, mid: 1.22, town: 1, pass: 0.42, fortress: 0.45 };
  function econMul(c) { return ECON_MUL[c.type] || 1; }
  SK.econMul = econMul;
  /* v5 — 인구를 실제 도시 규모로 올린다
     관문·요새 3~6만 · 소도시 8~15만 · 중도시 15~24만 · 대도시 25~45만 */
  const BIG_CAPITALS = ['luoyang', 'changan', 'ye', 'chengdu', 'jianye', 'xuchang'];
  function basePop(c) {
    const h = hashStr(c.id);
    const v = (h % 1000) / 1000;                     // 0~1 고정 난수
    if (c.type === 'capital') {
      const big = BIG_CAPITALS.indexOf(c.id) >= 0;
      const lo = big ? 300000 : 250000, hi = big ? 450000 : 380000;
      return Math.round(lo + (hi - lo) * v);
    }
    if (c.type === 'mid') return Math.round(150000 + 90000 * v);
    if (c.type === 'town') return Math.round(80000 + 70000 * v);
    if (c.type === 'pass') return Math.round(30000 + 30000 * v);
    return Math.round(36000 + 24000 * v);            // 요새
  }
  function cityPopCap(c) {
    return Math.round(({ capital: 700000, mid: 420000, town: 260000, pass: 90000, fortress: 110000 }[c.type] || 150000));
  }

  /* v5.5 — 매달 인구 증감. 민심·치안·농업·상업·시설 Lv 합이 오를수록 더 빨리 늘고,
     민심·치안이 무너지면 줄어든다. 성 화면 (+N/월)과 월정산이 같은 함수를 쓴다. */
  /* v5.59 — 주둔병이 최대 병력(인구 17%)에 가득 차면 징병은 더 못 하지만,
     병영이 놀지 않게 **인구가 더 빨리 는다**. 병영 Lv이 높을수록 조금 더 붙는다.
       Lv.0(병영 없음) ×1.35 · Lv.1 ×1.38 · Lv.2 ×1.41 · Lv.3 ×1.44 · Lv.4 ×1.47 · Lv.5 ×1.50
     기존 민심·치안 가속(최대 ×1.7)과는 곱해지므로 함께 오르면 더 빠르다.
     (인구가 늘면 상한도 함께 올라 다음 달에 다시 징병할 수 있게 된다) */
  function barracksLvOf(cs) {
    const sl = ((cs && cs.slots) || []).find((x) => x && x.key === 'barracks');
    return sl ? clamp(Math.round(Number(sl.lv) || 1), 1, 5) : 0;
  }
  SK.barracksLvOf = barracksLvOf;
  function popFullMul(cs) {
    if (!cs) return 1;
    const full = (cs.troops || 0) >= cityCap(cs);
    if (!full) return 1;
    return Math.min(1.5, 1.35 + 0.03 * barracksLvOf(cs));
  }
  SK.popFullMul = popFullMul;
  SK.cityFullPop = function (cs) { return popFullMul(cs) > 1; };
  function popMonthly(cs, c) {
    if (!cs) return 0;
    const morale = cs.loyalty == null ? 50 : cs.loyalty;
    const order = cs.order == null ? 55 : cs.order;
    const lvSum = (cs.slots || []).reduce((a, sl) => a + (sl.key ? (sl.lv || 1) : 0), 0);
    const tech = SK.techPct ? SK.techPct('popPct') : 0;
    const baseRate = 0.0022
      + (cs.agri || 0) / 100 * 0.0060
      + (cs.comm || 0) / 100 * 0.0035
      + (morale - 50) / 100 * 0.0060
      + (order - 50) / 100 * 0.0030
      + lvSum * 0.00009
      + tech / 100;
    /* v5.52 — 민심·치안이 함께 좋으면 인구가 눈에 띄게 빨리 는다.
       60을 넘는 순간부터 비례해 붙고, 둘 다 90 이상이면 +70%(1.7배)까지.
       한쪽만 높아서는 보너스가 없다 — 다스림이 고르게 좋아야 사람이 모인다. */
    const calm = Math.max(0, Math.min(1, (morale - 60) / 30)) * Math.max(0, Math.min(1, (order - 60) / 30));
    /* v5.59 — 주둔병 가득 보너스 (×1.35~1.50). 민심·치안 가속과 곱해서 붙는다. */
    const full = popFullMul(cs);
    const rate = baseRate * (1 + 0.70 * calm) * full;
    const r = clamp(rate, -0.012, 0.032);
    const cap = cityPopCap(c || CITY[cs.id] || { type: 'town' });
    const raw = Math.round((cs.pop || 0) * r);
    if (raw > 0 && (cs.pop || 0) + raw > cap) return Math.max(0, cap - (cs.pop || 0));
    return raw;
  }
  SK.popMonthly = popMonthly;
  /* v5.52 — 민심·치안 인구 가속 배율 (도움말·검수용) */
  SK.popCalmMul = function (cs) {
    if (!cs) return 1;
    const morale = cs.loyalty == null ? 50 : cs.loyalty;
    const order = cs.order == null ? 55 : cs.order;
    const calm = Math.max(0, Math.min(1, (morale - 60) / 30)) * Math.max(0, Math.min(1, (order - 60) / 30));
    return 1 + 0.70 * calm;
  };

  /* ══════════════════════════════════════════════════════════════
     v5.4 — 내정 경제 밸런스
     · 매달 금: 도시 세수 + 시장 Lv.1~5 + 군주 녹봉 − 휘하 장수 봉급
     · 매달 군량: 도시 기본 쌀 수확은 없앴다. 병력 1,000명당 유지비만 나간다
     · 10월: 농업도·민심·농원 Lv·기술을 합산한 🌾 가을 대수확 한 번
     ══════════════════════════════════════════════════════════════ */
  const ECON = {
    upkeepPer1000: 19,            // v5.87b — 20→19 (5% 완화): 관문·요새 병영·성장한 병력의 군량 부담 경감
    startFoodMonths: 13.0,        // 시작 군량 — 첫 수확까지 버티는 유지비 개월치 (v5.22 10.5→12 · v5.75 12→13: 유비군처럼 성이 적은 판의 초반 군량 적자 완화)
    harvestMonth: 9,              // 0-indexed 10월
    harvestBase: 0.30,            // 도시 기본 곡식(c.food) → 대수확 기준량
    harvestFarm: 0.09,            // 농원 Lv × 담당 배율 → 대수확 추가 배율
    farmTrickle: 30,              // 농원 Lv.1당 매달 비축 군량 (담당 배율 전). 주 수입은 10월 대수확
    marketGold: [0, 120, 200, 310, 440, 610],   // v5.87b — 110/180/280/400/560 → 약 +9% (성 증축 10,000금 저축을 돕는다)
    salary: { S: 28, A: 19, B: 14, C: 10 },     // 장수 등급별 매달 금 봉급
    lordExtra: 4,                 // 군주는 봉급이 조금 더 든다
    buildNew: 220,                // 공터 건설 (v5.35 300→220: 첫 성에서도 첫 달에 한 칸은 지을 수 있게)
    buildUp: [0, 350, 700, 1300, 2200],         // Lv.1→2 … Lv.4→5 증축 (v5.35 현실화 — 수입 대비 두세 달이면 회수)
    famineLoyalty: 3,             // 군량이 바닥나면 성마다 민심 −3
    famineDesert: 0.03,           // 병력 3%가 굶어 대열을 떠난다
  };
  SK.ECON = ECON;

  /* ══════════════════════════════════════════════════════════════
     v5.31 — 보물의 내정·외교 효과를 성/장수 단위로 읽는다
     · 옥환대(내정 수입 +10%)·금관옥보(도시 내정 효율 +18%)·측우기(농업·수리 +14%) 같은
       문구가 '그 장수가 있는 성'의 세수·시장·군량 유지비에 실제로 붙는다.
     · 외교 성공률·호감도는 사자를 보내는 장수(actor)가 지닌 보물로 본다.
     ══════════════════════════════════════════════════════════════ */
  const heroTfxCache = new Map();
  function heroTfx(h) {
    if (!h || !SK.heroTreasureFx) return null;
    const key = h.uid + '|' + Object.values(h.equip || {}).join(',');
    const hit = heroTfxCache.get(key);
    if (hit) return hit;
    const fx = SK.heroTreasureFx(h);
    heroTfxCache.set(key, fx);
    if (heroTfxCache.size > 400) heroTfxCache.clear();
    return fx;
  }
  /* 성에 있는 장수들의 보물 효과 합 (상한을 둬서 보물 몇 개로 경제가 뒤집히지 않게) */
  function cityTfx(cityId, key, cap) {
    const s = SK.state;
    if (!s || !s.heroes) return 0;
    let v = 0;
    s.heroes.forEach((h) => {
      if (h.city !== cityId || h.captured) return;
      const fx = heroTfx(h);
      if (fx && fx[key]) v += fx[key];
    });
    return Math.min(cap == null ? 40 : cap, v);
  }
  SK.cityTfx = cityTfx;
  SK.heroTfx = heroTfx;
  /* v5.58 — 기술 연구처럼 세력 전체에 걸리는 비용은 '우리 성 중 가장 좋은 값'을 쓴다
     (연구는 성 하나의 일이 아니라 나라 전체의 일이라, 그 보물을 가진 장수가 어느 성에 있어도 인정) */
  function realmTfx(key, cap) {
    const s = SK.state;
    if (!s || !s.cities) return 0;
    let best = 0;
    SK.CITY_LIST.forEach((c) => {
      const cs = s.cities[c.id];
      if (!cs || cs.owner !== PF()) return;
      const v = cityTfx(c.id, key, cap);
      if (v > best) best = v;
    });
    return best;
  }
  SK.realmTfx = realmTfx;

  /* v5.56 — 성에 주둔한 장수의 **내정형 고유 특기**(data/unique_passives.json 의 kind:'domestic')가
     그 성의 금 수입·군량 수확·훈련도·징병량을 키운다. (태수·군사·건물 담당 모두 포함, 합계 상한 15%) */
  function cityPassivePct(cityId, key) {
    const s = SK.state;
    if (!s || !s.heroes || !SK.PASSIVES) return 0;
    /* v5.81 — '징병량'은 이제 행정 특기 adm.conscript 가 맡는다 (등용 성공률과 이름이 갈렸다) */
    if (key === 'recruit') return cityAdminPct(cityId, 'conscript');
    let v = 0;
    s.heroes.forEach((h) => {
      if (h.city !== cityId || h.captured) return;
      const p = SK.PASSIVES[h.name];
      if (!p) return;
      /* v5.82 — 내정 수치는 adm에 모았다 (dom 은 옛 저장·호환용) */
      const src = p.adm || p.dom;
      if (!src || !src[key]) return;
      v += Number(src[key]) || 0;
    });
    return Math.min(0.15, v / 100);
  }
  SK.cityPassivePct = cityPassivePct;
  /* ══════════════════════════════════════════════════════════════
     v5.81 — B·C급 장수의 행정형 고유 특기 (data/unique_passives.json 의 adm)
     · 이 성에 주둔한 장수들의 adm 값을 키별로 더한다. 키마다 상한을 둔다.
       gold·food·build·recruit(등용)·diplo·spy·supply·conscript·healCost·healRate
     · 도시 하나에 몰아도 판이 뒤집히지 않게 상한: gold/food 15% · build 30% ·
       recruit/diplo 25%p · supply 40% · healCost 40% · conscript/healRate 30% */
  const ADMIN_CAP = { gold: 0.15, food: 0.15, build: 0.30, recruit: 0.25, diplo: 0.25, diploCost: 0.30,
    spy: 1, supply: 0.40, supplyLoss: 0.9, conscript: 0.30, healCost: 0.40, healRate: 0.30 };
  function cityAdminPct(cityId, key) {
    const s = SK.state;
    if (!s || !s.heroes || !SK.PASSIVES) return 0;
    let v = 0;
    s.heroes.forEach((h) => {
      if (h.city !== cityId || h.captured) return;
      const p = SK.PASSIVES[h.name];
      if (!p) return;
      const adm = p.adm || (p.kind === 'domestic' ? p.dom : null);
      if (!adm || adm[key] == null) return;
      v += Number(adm[key]) || 0;
    });
    if (key === 'supplyLoss') return Math.min(0.9, v / 100);
    if (key === 'spy') return v > 0 ? 1 : 0;
    return Math.min(ADMIN_CAP[key] == null ? 0.3 : ADMIN_CAP[key], v / 100);
  }
  SK.cityAdminPct = cityAdminPct;
  /* 이 성에 첩보형 특기(밀정망)가 있는가 — 지도·침공 예고에 적성 정보를 보여 준다 */
  function cityHasIntel(cityId) { return cityAdminPct(cityId, 'spy') > 0; }
  SK.cityHasIntel = cityHasIntel;
  /* 화면·보고용 — 이 성에서 도는 내정 특기 한눈에 */
  function cityPassiveLines(cityId) {
    const s = SK.state;
    if (!s || !s.heroes || !SK.PASSIVES) return [];
    const label = { gold: '금 수입', food: '군량 수확', train: '훈련도', farm: '개간·농업', recruit: '등용 성공',
      build: '건설비 감소', diplo: '외교 성공', diploCost: '외교 비용 감소', spy: '첩보',
      supply: '보급 소모 감소', supplyLoss: '약탈 손실 방지', conscript: '징병량',
      healCost: '치료비 감소', healRate: '치료 회복' };
    const out = [];
    s.heroes.forEach((h) => {
      if (h.city !== cityId || h.captured) return;
      const p = SK.PASSIVES[h.name];
      if (!p) return;
      const src = p.adm || p.dom;
      if (!src) return;
      Object.keys(src).forEach((k) => {
        const v = src[k];
        const unit = (k === 'recruit' || k === 'diplo') ? '%p' : (k === 'spy' ? '' : '%');
        out.push({ name: h.name, title: p.title, key: k, v: v,
          text: k === 'spy' ? '적성 정보 파악' : `${label[k] || k} +${v}${unit}` });
      });
    });
    return out;
  }
  SK.cityPassiveLines = cityPassiveLines;

  /* 행군 중인 병력 — 성에서 빠져나갔지만 군량은 먹는다 */
  function marchTroopsOf(s) {
    return (s.marches || []).reduce((a, m) => a + (m.units || []).reduce((b, u) => b + (u.troops || 0), 0), 0);
  }
  /* 이번 달 병력 유지비 (군량) */
  function upkeepOf(s) {
    s = s || SK.state;
    if (!s) return 0;
    let up = 0;
    SK.CITY_LIST.forEach((c) => {
      const cs = s.cities[c.id];
      if (!cs || cs.owner !== PF()) return;
      /* v5.31 — 목우유마설계도(군량 소모 −25%) 같은 보물은 그 성 병력의 유지비를 깎는다 */
      const cut = Math.min(0.4, cityTfx(c.id, 'supply', 40) / 100);
      up += Math.ceil((cs.troops || 0) / 1000 * ECON.upkeepPer1000 * (1 - cut));
    });
    up += Math.ceil(marchTroopsOf(s) / 1000 * ECON.upkeepPer1000);
    return up;
  }
  SK.upkeepOf = upkeepOf;

  /* 장수 한 명의 매달 금 봉급 — 등급 + 레벨. 군주는 조금 더 든다 */
  function heroSalary(h) {
    const s = SK.state;
    const base = ECON.salary[h.tier] || ECON.salary.B;
    const lord = s && s.factions ? ((s.factions[PF()] || {}).lord || '') : '';
    const extra = (lord && h.name === lord) ? ECON.lordExtra : 0;
    /* v5.8 — 관직 봉급이 더해진다 */
    const office = SK.officeSalary ? SK.officeSalary(h) : 0;
    return Math.round((base + extra + office) * (1 + Math.max(0, (h.lv || 1) - 1) * 0.03));
  }
  SK.heroSalary = heroSalary;
  function payrollOf(s) {
    s = s || SK.state;
    if (!s || !s.heroes) return 0;
    return s.heroes.reduce((a, h) => a + heroSalary(h), 0);
  }
  SK.payrollOf = payrollOf;

  /* 다음 가을 대수확까지 남은 개월 (이번 달 이미 거둔 10월이면 12) */
  function monthsUntilHarvest(s) {
    s = s || SK.state;
    const d = ((ECON.harvestMonth - ((s && s.month) || 0)) + 12) % 12;
    return d || 12;
  }
  SK.monthsUntilHarvest = monthsUntilHarvest;

  /* 10월 대수확 — 성마다 농업도·민심·농원 Lv·기술을 함께 센다 */
  function harvestOf(s) {
    s = s || SK.state;
    const fPct = 1 + (SK.techPct ? SK.techPct('foodPct') : 0) / 100;
    /* v5.75 — 보물 세트(비보)가 켜지면 10월 대수확에 영구 보정이 붙는다 */
    const setHarvest = 1 + (SK.treasureSetBonus ? SK.treasureSetBonus().harvest : 0);
    let total = 0; const rows = [];
    SK.CITY_LIST.forEach((c) => {
      const cs = s.cities[c.id];
      if (!cs || cs.owner !== PF()) return;
      let farmM = 0;
      (cs.slots || []).forEach((sl) => {
        if (sl.key !== 'farm') return;
        farmM += ECON.harvestFarm * (sl.lv || 1) * slotMul(cs, sl, slotOwner(c.id, sl));
      });
      const agriM = 0.6 + (cs.agri || 0) / 100;
      const morM = 0.85 + (cs.loyalty == null ? 50 : cs.loyalty) / 250;
      /* v5.40 — 정책(농업 중시 +30%)·보물(군량 생산 +N%)이 대수확에 붙는다 */
      const polM = 1 + (policyFxOf(cs).harvest || 0);
      const foodM = 1 + Math.min(0.4, cityTfx(c.id, 'food', 40) / 100);
      /* v5.56 — 내정형 고유 특기 (예: 유언 「지역 개발」 — 그 성에 주둔하면 금·군량이 는다) */
      const domM = 1 + cityPassivePct(c.id, 'food');
      /* v5.48 — 관아 머리(군주·태수)의 정치가 대수확에도 그대로 붙는다 */
      const officeM = 1 + officeBonusOf(c.id).pol;
      const v = Math.round(c.food * ECON.harvestBase * agriM * morM * (1 + farmM) * fPct * polM * foodM * officeM * domM * setHarvest);
      if (v > 0) { total += v; rows.push({ id: c.id, city: c.name, food: v, farm: Math.round(farmM * 100) }); }
    });
    return { total: total, rows: rows };
  }
  SK.harvestOf = harvestOf;

  /* 이번 달 예상 수지 — 상단 경제 줄과 월정산이 같은 계산을 쓴다 */
  function econForecast(s) {
    s = s || SK.state;
    if (!s) return null;
    let tax = 0, market = 0, farm = 0;
    const gPct = 1 + (SK.techPct ? SK.techPct('goldPct') : 0) / 100;
    const taxMul = taxRateOf(s).mul;
    SK.CITY_LIST.forEach((c) => {
      const st = s.cities[c.id];
      if (!st || st.owner !== PF()) return;
      const base = econMul(c);
      const morale = st.loyalty;
      const moraleMul = morale >= 70 ? 1.15 : morale < 40 ? 0.85 : 1;
      /* v5.31 — 보물 내정 수입 (+N%) · v5.40 — 정책 금 수입 배율 */
      const incMul = 1 + cityTfx(c.id, 'income', 60) / 100;
      const pol = policyFxOf(st);
      const goldM = 1 + (pol.gold || 0);
      const foodM = 1 + (pol.food || 0);
      /* v5.48 — 관아 머리의 정치 가산점 (금 수입·농원 수확·병영 징병) */
      const obM = 1 + officeBonusOf(c.id).pol;
      /* v5.56 — 내정형 고유 특기의 금 수입 배율 */
      const domGold = 1 + cityPassivePct(c.id, 'gold');
      tax += Math.round((c.gold / 22 + morale * 1.1) * base * moraleMul * (0.85 + st.comm / 250) * gPct * taxMul * incMul * goldM * obM * domGold);
      (st.slots || []).forEach((sl) => {
        if (!sl.key) return;
        const mul = slotMul(st, sl, slotOwner(c.id, sl)) * incMul * (sl.key === 'farm' ? foodM : goldM) * obM;
        if (sl.key === 'market') market += Math.round(ECON.marketGold[clamp(sl.lv, 1, 5)] * mul);
        else if (sl.key === 'workshop') market += Math.round((40 + sl.lv * 40) * mul);
        else if (sl.key === 'farm') farm += Math.round(ECON.farmTrickle * sl.lv * mul * econMul(c));
      });
    });
    const rank = SK.rankFor(s.fame);
    const payroll = payrollOf(s);
    const upkeep = upkeepOf(s);
    return {
      tax, market, rank: rank.salaryGold || 0, payroll, heroes: (s.heroes || []).length,
      goldNet: tax + market + (rank.salaryGold || 0) - payroll,
      farm, upkeep, foodNet: farm - upkeep,
      months: monthsUntilHarvest(s), harvest: s.month === ECON.harvestMonth ? 0 : harvestOf(s).total,
    };
  }
  SK.econForecast = econForecast;

  /* ══════════════════════════════════════════════════════════════
     v5.63 — 성 하나의 '한 달' 정산액 (성 요약 카드)
     advanceMonth·runSlots 와 **같은 식**을 쓰는 헬퍼만 모았다.
     여기 숫자를 고치면 실제 결산도 같이 움직인다(따로 계산하지 않는다).
     ══════════════════════════════════════════════════════════════ */
  /* 이 성의 한 달 세수 — advanceMonth 안의 식 그대로 */
  function cityTaxOf(c) {
    const s = SK.state;
    const st = s && s.cities ? s.cities[c.id] : null;
    if (!st) return 0;
    const morale = st.loyalty == null ? 50 : st.loyalty;
    const moraleMul = morale >= 70 ? 1.15 : morale < 40 ? 0.85 : 1;
    const incMul = 1 + cityTfx(c.id, 'income', 60) / 100;
    const pfx = policyFxOf(st);
    const officeM = 1 + officeBonusOf(c.id).pol;
    const gPct = 1 + (SK.techPct ? SK.techPct('goldPct') : 0) / 100;
    const taxMul = taxRateOf(s).mul;
    /* v5.75 — 보물 세트(문물·비보)가 켜지면 세수에 영구 보정이 붙는다 */
    const setTax = 1 + (SK.treasureSetBonus ? SK.treasureSetBonus().tax : 0);
    return Math.round((c.gold / 22 + morale * 1.1) * econMul(c) * moraleMul * (0.85 + (st.comm || 0) / 250) * gPct * taxMul * incMul * (1 + (pfx.gold || 0)) * officeM * setTax);
  }
  SK.cityTaxOf = cityTaxOf;
  /* 이 성 시설의 생산 배율 — runSlots 와 공유 */
  function citySlotMul(c, cs) {
    const pfx = policyFxOf(cs);
    const ob = officeBonusOf(c.id);
    return {
      goldM: 1 + (pfx.gold || 0),
      foodM: 1 + (pfx.food || 0) + Math.min(0.4, cityTfx(c.id, 'food', 40) / 100),
      recM: 1 + (pfx.recruit || 0) + Math.min(0.4, cityTfx(c.id, 'recruit', 40) / 100),
      trnM: 1 + (pfx.train || 0) + Math.min(0.4, cityTfx(c.id, 'train', 40) / 100),
      wallM: 1 + (pfx.wall || 0),
      obProdM: 1 + ob.pol,
      obTrainM: 1 + ob.tong,
      obPatrolM: 1 + ob.wu,
      pfx: pfx,
    };
  }
  /* 시설 하나가 한 달에 내놓는 금·군량·징병 — runSlots 와 공유 */
  function slotMonthlyYield(c, cs, sl, mul, M) {
    if (!sl || !sl.key) return {};
    const m = M || citySlotMul(c, cs);
    const lv = sl.lv || 1;
    if (sl.key === 'market') return { gold: Math.round(ECON.marketGold[clamp(lv, 1, 5)] * mul * m.goldM * m.obProdM) };
    if (sl.key === 'workshop') return { gold: Math.round((40 + lv * 40) * mul * m.goldM * m.obProdM) };
    if (sl.key === 'farm') return { food: Math.round(ECON.farmTrickle * lv * mul * econMul(c) * m.foodM * m.obProdM) };
    if (sl.key === 'barracks') return { troops: Math.round((140 + lv * 100) * mul * m.recM * m.obProdM * m.obTrainM) };
    return {};
  }
  /* 이 성 시설 전체의 한 달 생산 합계 */
  function citySlotYields(c, cs) {
    const M = citySlotMul(c, cs);
    let gold = 0, food = 0, troops = 0;
    ((cs && cs.slots) || []).forEach((sl) => {
      if (!sl || !sl.key) return;
      const y = slotMonthlyYield(c, cs, sl, slotMul(cs, sl, slotOwner(c.id, sl)), M);
      gold += y.gold || 0; food += y.food || 0; troops += y.troops || 0;
    });
    return { gold: gold, food: food, troops: troops };
  }
  SK.citySlotYields = citySlotYields;

  /* 성 요약 '이 성의 한 달' — 월 금 순수입 · 월 군량 수지 · 월 징병량 */
  function cityMonthForecast(cityId) {
    const s = SK.state;
    if (!s || !s.cities) return null;
    const c = CITY[cityId], cs = s.cities[cityId];
    if (!c || !cs) return null;
    const tax = cityTaxOf(c);
    const slot = citySlotYields(c, cs);
    /* advanceMonth — 봉급은 그 장수가 있는 성에서 낸다(성이 우리 것이 아니면 수도) */
    let payroll = 0;
    (s.heroes || []).forEach((h) => {
      const cid = (h.city && s.cities[h.city] && s.cities[h.city].owner === PF()) ? h.city : s.playerCapital;
      if (cid === cityId) payroll += heroSalary(h);
    });
    const isCap = cityId === s.playerCapital;
    const rankGold = isCap ? (SK.rankFor(s.fame).salaryGold || 0) : 0;
    const cap = cityCap(cs);
    const troops = cs.troops || 0;
    const full = troops >= cap;
    /* advanceMonth — 매달 자동 징집 160 × 도시 배율 × 관아 통솔 가산, 그 뒤 병영 징병 */
    /* v5.81 — 모병 특기(adm.conscript): 자동 징집량 +N% */
    const draftAll = Math.round(160 * econMul(c) * (1 + officeBonusOf(cityId).tong) * (1 + cityAdminPct(cityId, 'conscript')));
    const afterDraft = clamp(troops + draftAll, 0, cap);
    const draft = Math.max(0, Math.round(afterDraft - troops));
    const barracks = Math.max(0, Math.round(Math.min(cap - afterDraft, slot.troops || 0)));
    const foodCut = Math.min(0.4, cityTfx(cityId, 'supply', 40) / 100);
    /* advanceMonth는 이번 달 징병·병영 충원이 끝난 병력으로 유지비를 뺀다 → 결산과 같게 '정산 후 병력' 기준 */
    const upkeep = Math.ceil((troops + draft + barracks) / 1000 * ECON.upkeepPer1000 * (1 - foodCut));
    const harvest = (harvestOf(s).rows.find((r) => r.id === cityId) || { food: 0 }).food;
    return {
      tax: tax, market: slot.gold, payroll: payroll, rankGold: rankGold,
      goldNet: tax + slot.gold + rankGold - payroll,
      farm: slot.food, upkeep: upkeep, foodNet: slot.food - upkeep,
      harvest: harvest, harvestThisMonth: s.month === ECON.harvestMonth, monthsToHarvest: monthsUntilHarvest(s),
      draft: draft, barracks: barracks, troopGain: draft + barracks,
      full: full, cap: cap, popMul: popFullMul(cs), barracksLv: barracksLvOf(cs),
    };
  }
  SK.cityMonthForecast = cityMonthForecast;

  /* ══════════════════════════════════════════════════════════════
     v5.7 — 태수 위임 방침 5종 · 세율 3단계 · 군량 시세
     ══════════════════════════════════════════════════════════════ */
  const POLICIES = {
    balanced: { name: '균형', short: '민심·농업·상업·수비 고루', desc: '민심·병력·성벽·재정·훈련을 차례로 살핍니다. 전 분야가 조금씩 좋아집니다.',
      fx: '금 수입 +5% · 군량·수확 +5% · 징병 +5% · 훈련 +5% · 성벽 방어 +5%', fxShort: '금·군량·징병·훈련·성벽 +5%' },
    trade:    { name: '상업 중시', short: '시장·상업 개발 우선', desc: '상업과 금고를 먼저 키웁니다. 병력은 상한의 75%만 채웁니다.',
      fx: '금 수입 +25% · 징병 -15%', fxShort: '금 +25% · 징병 -15%' },
    farm:     { name: '농업 중시', short: '농원·개간·민심 우선', desc: '개간과 민심으로 10월 대수확을 키웁니다.',
      fx: '군량 수확 +30% · 매달 민심 +2 · 금 수입 -10%', fxShort: '수확 +30% · 민심 +2 · 금 -10%' },
    war:      { name: '전시 체제', short: '징병·훈련·성벽 우선', desc: '징병·훈련·성벽 보수로 성을 요새로 만듭니다.',
      fx: '징병·훈련 +30% · 성벽 방어 +10% · 금 수입 -15% · 매달 민심 -1', fxShort: '징병·훈련 +30% · 성벽 +10% · 금 -15% · 민심 -1' },
    supply:   { name: '수송 중시', short: '잉여 병력·금·군량을 지정 성으로', desc: '싸우지 않고 남는 병력과 금·군량을 지정한 성으로 매달 보냅니다.',
      fx: '지정 성으로 병력·금·군량 자동 수송 · 남기는 병력 35%', fxShort: '자동 수송 · 남기는 병력 35%' },
  };
  SK.POLICIES = POLICIES;
  const POLICY_KEYS = ['balanced', 'trade', 'farm', 'war', 'supply'];
  SK.POLICY_KEYS = POLICY_KEYS;
  function policyOf(cs) { return cs && POLICIES[cs.policy] ? cs.policy : 'balanced'; }
  SK.policyOf = policyOf;
  /* v5.40 — 정책이 실제 수치로 돈다. 금·군량·수확·징병·훈련·성벽 배율과 매달 민심.
     (예전에는 태수의 내정 순서만 바꿨고 수치는 그대로였다) */
  function policyFxOf(cs) {
    const key = policyOf(cs);
    if (key === 'trade') return { gold: 0.25, recruit: -0.15 };
    if (key === 'farm') return { gold: -0.10, harvest: 0.30, food: 0.10, loyalty: 2 };
    if (key === 'war') return { gold: -0.15, recruit: 0.30, train: 0.30, wall: 0.10, loyalty: -1 };
    if (key === 'supply') return { supply: 1 };
    return { gold: 0.05, harvest: 0.05, food: 0.05, recruit: 0.05, train: 0.05, wall: 0.05 };
  }
  SK.policyFxOf = policyFxOf;

  /* 세율 — 전 거점 공통. 낮음은 민심이 오르고, 높음은 금이 늘고 민심이 준다 */
  const TAX_RATES = {
    low:    { name: '낮음', mul: 0.75, loyal: 2, desc: '세수×0.75 · 민심+2' },
    normal: { name: '보통', mul: 1, loyal: 0, desc: '세수×1 · 민심 그대로' },
    high:   { name: '높음', mul: 1.35, loyal: -3, desc: '세수×1.35 · 민심−3' },
  };
  SK.TAX_RATES = TAX_RATES;
  function taxRateOf(s) { return TAX_RATES[(s && s.taxRate) || 'normal'] || TAX_RATES.normal; }
  SK.taxRateOf = taxRateOf;

  /* 군량 시세 — 금 100으로 살 수 있는 쌀(군량). 10월 수확 뒤에 싸고 봄에 비싸다 */
  const RICE_YIELD = [96, 88, 85, 90, 96, 104, 118, 132, 150, 160, 148, 120];
  function ricePrice(s) {
    s = s || SK.state;
    if (!s) return 120;
    const base = RICE_YIELD[((s.month % 12) + 12) % 12] || 120;
    const j = (hashStr('rice' + (s.turn || 1)) % 13) - 6;    // 매달 ±6 변동
    return clamp(Math.round(base + j), 80, 160);
  }
  SK.ricePrice = ricePrice;
  function riceCheap(s) { return ricePrice(s) >= 130; }
  SK.riceCheap = riceCheap;

  /* ═══════════════════════════════════════════
     v5.93 — 수련관(academy): 장수 전용 다인 배속 육성
     · 한 수련관에 최대 4명까지 배속한다 (sl.trainees = [uid...]).
     · 달이 바뀔 때 배속 장수는 수련 경험치를 얻고,
       17% 확률로 5대 능력치(무·지·통·정·매) 중 하나가 +1 (상한 100).
       1년 내리 배속하면 기대치 약 +2 — 명세의 '1년 5대 능력치 최대 약 +2'.
     · 배속 장수는 출진·다른 내정 명령을 잠그지 않는다 (v5.88 규칙 그대로).
     ═══════════════════════════════════════════ */
  const ACADEMY_MAX = 4;
  const ACADEMY_STAT_KEYS = ['wu', 'ji', 'tong', 'pol', 'cha'];
  const ACADEMY_STAT_LABEL = { wu: '무력', ji: '지력', tong: '통솔', pol: '정치', cha: '매력' };
  SK.ACADEMY_MAX = ACADEMY_MAX;
  SK.ACADEMY_STAT_LABEL = ACADEMY_STAT_LABEL;
  function academyTraineesOf(sl) {
    if (!sl) return [];
    if (!Array.isArray(sl.trainees)) sl.trainees = [];
    return sl.trainees;
  }
  SK.academyTraineesOf = academyTraineesOf;
  /* 수련관 하나에 지금 배속된 장수 (성 단위 — 수련관이 여러 채면 합친다) */
  function academyCrewOf(cs) {
    const out = [];
    (cs && cs.slots || []).forEach((sl) => {
      if (!sl || sl.key !== 'academy') return;
      academyTraineesOf(sl).forEach((uid) => { if (out.indexOf(uid) < 0) out.push(uid); });
    });
    return out;
  }
  SK.academyCrewOf = academyCrewOf;
  function academySlotOf(cs, uid) {
    return (cs && cs.slots || []).find((sl) => sl && sl.key === 'academy' && academyTraineesOf(sl).indexOf(uid) >= 0) || null;
  }
  SK.academySlotOf = academySlotOf;
  function crewGain(sl, h) {
    const lv = sl && sl.lv ? sl.lv : 1;
    return Math.round(40 + lv * 12 + ((h && h.tong) || 60) * 0.2);
  }
  SK.crewGain = crewGain;
  /* v5.93 — 수련관 한 달치: 경험치 + (가끔) 능력치 +1. 표에서는 양쪽이 함께 쓴다 */
  function academyTrainOnce(sl, h) {
    const gain = crewGain(sl, h);
    SK.gainExp(h, gain);
    h.academyMonths = (h.academyMonths || 0) + 1;
    let up = null;
    if (Math.random() < 0.17) {
      const open = ACADEMY_STAT_KEYS.filter((k) => (Number(h[k]) || 0) < 100);
      if (open.length) {
        const k = open[Math.floor(Math.random() * open.length)];
        h[k] = Math.min(100, Math.round(Number(h[k]) || 0) + 1);
        up = { key: k, label: ACADEMY_STAT_LABEL[k], val: h[k] };
      }
    }
    return { gain, up };
  }
  SK.academyTrainOnce = academyTrainOnce;

  /* 충성 — 포상으로 오르고, 낮으면 전투에서 힘을 덜 쓴다 (v5.8 이간·항복의 바탕) */
  function loyalOf(h) { return h && h.loyal != null ? h.loyal : 100; }
  SK.loyalOf = loyalOf;
  function loyalGain(loyal, kind) {
    if (kind === 'treasure') return 15;
    const l = loyal == null ? 100 : loyal;
    if (l >= 90) return 2;
    if (l >= 70) return 4;
    return 8;
  }
  SK.loyalGain = loyalGain;

  function hashStr(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return Math.abs(h);
  }

  /* ───────────── 상태 ───────────── */
  /* ───────────── 새 게임 상태 ───────────── */
  function newState(sc, factionId) {
    const cities = {};
    SK.CITY_LIST.forEach((c) => {
      const base = basePop(c);
      const h = hashStr(c.id);
      cities[c.id] = {
        owner: c.faction || 'neutral',
        troops: Math.min(c.baseTroops, Math.round(base * 0.17)),
        def: Math.min(100, c.defense + (c.type === 'pass' ? 8 : c.type === 'fortress' ? 6 : 0)),
        loyalty: 62 + (h % 12),
        order: 56 + (h % 14),
        pop: base,
        agri: ({ capital: 34, mid: 29, town: 25, pass: 19, fortress: 21 }[c.type] || 24) + (h % 9),
        comm: ({ capital: 31, mid: 26, town: 23, pass: 17, fortress: 19 }[c.type] || 22) + ((h >> 3) % 10),
        train: 50,                        // 시작 훈련도는 50 (v4.2)
        gold: 0, food: 0, genIds: [], advisor: null, governor: null, auto: true, bandit: false,
        slots: null, scoutedUntil: 0, wounded: 0,          // v5.9 — 부상병(회복중)
      };
      ensureSlots(cities[c.id], c);
    });
    const st = {
      version: 5, year: 1, month: 0, gold: 0, food: 0, fame: 0, turn: 1,
      cities, heroes: [], citiesOwned: 0, log: [], lastCity: 'xuchang', treasures: [],
      playerFaction: factionId || 'caocao', factions: {}, scenario: sc ? Number(sc.id) : null,
      eraYear: sc ? Number(sc.year) : 200, timelineSeen: [], talentLuck: 0, talentsVersion: 3,
      rp: 0, techs: [], truce: {}, pacts: {}, aiPacts: {}, genLoyal: {}, deadGens: {}, deadNames: {},
      marches: [], marchSeq: 0, pendingMarch: null, recruitFail: {}, autoBestDuty: false,
      corps: [],               // v5.75 — 총도독(군단) 위임 [{ id, name, governorId, cityIds, policy }]
      corpsBattleQueue: [],    // v6.12 — 총도독 출진 대기 (관전/자동결산을 고를 때까지)
      transitQueue: [],        // v5.88 — 수송·장수 이동 대기열 [{ id, from, to, left, total, troops, gold, food, heroes }]
      buildLog: [],            // v5.88 — 이 달 지은·올린 건물 [{ cityId, key, name, from, to, turn }]
      capitalAuto: false,      // v5.66 — 수도(본성) 자동 내정 (기본 꺼짐)
      prisoners: [], captured: [],   // v5.11 — 억류 포로 · 적에게 사로잡힌 아군
      codex: { g: {}, t: {} },        // v5.16 — 인물·보물 도감 누적 기록
      /* v6.10 — 천하통일 결산용: 판을 시작한 연월 · 전투 전적(전투/승) */
      startedAt: { year: sc ? Number(sc.year) : 200, month: 0 },
      rec: { battles: 0, wins: 0 },
      /* v6.13 — 회차(New Game+). 1회차가 기본, 2회차부터 적이 강화된다 */
      round: 1,
      carryInfo: null,
      /* v6.14 — 캠페인 모드. 'jungwon' = 기본판(중원), 'korea' = 한국 패키지(한반도).
         koreaBoss/chinaBoss 는 반대편 대륙 보스가 깨어났는지 기억한다(봉인 해제 깃발). */
      campaignMode: (sc && sc.mode === 'korea') ? 'korea' : 'jungwon',
      koreaBoss: null,
      chinaBoss: null,
    };
    SK.CITY_LIST.forEach((c) => enforceStartLevel(cities[c.id], c));
    if (sc) {
      const res = SK.applyScenario(cities, sc);
      if (res) st.factions = res.factions;
    }
    if (!st.factions[st.playerFaction]) {
      // 폴백 — 시나리오 데이터가 없을 때
      st.factions = st.factions || {};
      if (!st.factions[st.playerFaction]) {
        st.factions[st.playerFaction] = { id: st.playerFaction, name: SK.factionInfo(st.playerFaction).name,
          lord: SK.factionInfo(st.playerFaction).lord, mark: SK.markOf(SK.factionInfo(st.playerFaction)),
          color: SK.factionInfo(st.playerFaction).color, generals: [], cities: [], capital: null, allies: [], enemies: [] };
      }
    }
    // 빈 세력(영지 0)은 목록에서 감춘다
    Object.keys(st.factions).forEach((k) => {
      if (st.factions[k].id !== 'neutral' && !st.factions[k].cities.length) delete st.factions[k];
    });
    st.playerFaction = factionId || st.playerFaction;
    if (!st.factions[st.playerFaction]) {
      const anyOwned = SK.CITY_LIST.find((c) => st.cities[c.id].owner === st.playerFaction);
      if (anyOwned) {
        st.factions[st.playerFaction] = { id: st.playerFaction, name: SK.factionInfo(st.playerFaction).name,
          lord: SK.factionInfo(st.playerFaction).lord, mark: SK.markOf(SK.factionInfo(st.playerFaction)),
          color: SK.factionInfo(st.playerFaction).color, generals: [], cities: [], capital: anyOwned.id, allies: [], enemies: [] };
      }
    }
    // v4.2 — 세력 명부를 585장수로 두텁게 채운다 (지역 분리 엄수)
    enrichFactions(st);
    // v4.2 — 공백지는 산적·호족이 지키는 얇은 병력만 둔다
    SK.CITY_LIST.forEach((c) => {
      const cs = st.cities[c.id];
      if (cs.owner !== 'neutral') return;
      const h = hashStr(c.id);
      /* v5.11 — 중립 공백지도 토호 수비병 1,500~2,500명은 지킨다 (거저먹기 방지) */
      cs.troops = 1500 + (h % 1001);
      cs.def = Math.max(40, Math.min(cs.def, 62));
      cs.loyalty = 40 + (h % 15);
      cs.genIds = [];
      cs.bandit = true;
    });
    const ownedIds = SK.CITY_LIST.filter((c) => st.cities[c.id].owner === st.playerFaction).map((c) => c.id);
    const f = st.factions[st.playerFaction] || {};
    const capital = (f.capital && ownedIds.indexOf(f.capital) >= 0) ? f.capital : (ownedIds[0] || 'xuchang');
    st.playerCapital = capital;
    st.lastCity = capital;
    const playerCities = SK.CITY_LIST.filter((c) => st.cities[c.id].owner === st.playerFaction);
    /* v5.0.1 — 첫 달부터 건설·정찰·징병·등용이 실제로 눌리게 시작 자금을 올린다
       1성 소세력 1,200~1,500 · 대세력 2,500~4,000 */
    const nOwn = Math.max(1, playerCities.length);
    /* v5.8 — 난이도: 쉬움은 시작 자금을 35% 더 주고, 어려움은 20% 덜다 */
    st.difficulty = DIFFICULTIES[chosenDiff] ? chosenDiff : 'normal';
    const dMul = (DIFFICULTIES[st.difficulty] || DIFFICULTIES.normal).goldMul;
    st.gold = Math.round(Math.min(4000, 1150 + nOwn * 330 + (hashStr('g' + st.playerFaction) % 90)) * dMul);
    /* v5.4 — 시작 군량은 첫 해 10월 대수확까지 버티는 유지비 10.5개월치.
       병력이 많은 대세력은 더 많이, 1성 소세력은 적게 시작한다(±5%). */
    let startTroops = 0;
    playerCities.forEach((c) => { startTroops += (st.cities[c.id].troops || 0); });
    const startUpkeep = Math.ceil(startTroops / 1000 * ECON.upkeepPer1000);
    const fVar = 1 + ((hashStr('f' + st.playerFaction) % 80) - 40) / 800;
    st.food = Math.round(startUpkeep * ECON.startFoodMonths * fVar);
    seedRoster(st, f, capital, ownedIds);
    giveStarters(st);
    assignGarrisons(st);
    seedTalents(st);
    appointDefaults(st);
    /* v5.11 — 시작 금·군량을 성별 창고로 나눠 담는다 (인구 비례, 나머지는 수도) */
    SK.CITY_LIST.forEach((c) => {
      const cs = st.cities[c.id];
      if (cs.owner !== st.playerFaction) {
        const hh = hashStr('p' + c.id);
        cs.gold = cs.owner === 'neutral' ? 120 + (hh % 180) : 240 + (hh % 420);
        cs.food = cs.owner === 'neutral' ? 200 + (hh % 320) : 380 + (hh % 620);
        return;
      }
      cs.gold = 0; cs.food = 0;
    });
    const totalG = Math.round(st.gold || 0), totalF = Math.round(st.food || 0);
    const sumPop = playerCities.reduce((a, c) => a + (st.cities[c.id].pop || 1), 0) || 1;
    let leftG = totalG, leftF = totalF;
    playerCities.forEach((c, i) => {
      const cs = st.cities[c.id];
      const last = i === playerCities.length - 1;
      const share = (cs.pop || 1) / sumPop;
      const g = last ? leftG : Math.round(totalG * share);
      const ff = last ? leftF : Math.round(totalF * share);
      cs.gold = Math.max(0, g); cs.food = Math.max(0, ff);
      leftG -= cs.gold; leftF -= cs.food;
      if (c.id === capital) { cs.gold += Math.max(0, leftG); cs.food += Math.max(0, leftF); leftG = 0; leftF = 0; }
    });
    /* v5.75 — "초반 군량 적자" 보정: 군량은 인구 비례로 나뉘고 유지비는 병력 비례라,
       병력이 많은 시작 성이 첫 달부터 굶는 일이 있었다. 성마다 자기 유지비 4개월치를 바닥으로 깔아 준다. */
    playerCities.forEach((c) => {
      const cs = st.cities[c.id];
      if (!cs) return;
      const ownUpkeep = Math.ceil((cs.troops || 0) / 1000 * ECON.upkeepPer1000);
      const floorFood = Math.max(0, Math.round(ownUpkeep * 4));
      if ((cs.food || 0) < floorFood) cs.food = floorFood;
    });
    st.gold = 0; st.food = 0;   // 아래 installPurse가 가상 속성으로 바꾸기 전 임시값
    delete st.gold; delete st.food;
    st.purseCity = capital;
    installPurse(st);
    /* v5.87b — 이번 판의 세력 색을 지금 팔레트(data.js SK.FACTION_COLOR)로 맞춘다 */
    applyFactionColors(st);
    st.affinity = {};
    st.cityUpgrade = {};
    return st;
  }

  /* ══════════════════════════════════════════════════════════════
     v5.72 — 세력 색 다시 칠하기
     · 색의 정본은 data.js 한 곳(SK.FACTION_COLOR)이다. 판(s.factions)에 색이 굳어
       저장돼 있어도, 새 판을 열거나 저장을 불러올 때 여기서 한 번 맞춘다.
     · 팔레트에 없는 세력(앞으로 추가될 판)은 예비색을 돌려 쓴다.
     · 지도는 map.js territorySignature 가 세력 색까지 서명에 넣어 두어서,
       색이 바뀌면 SKMap.refresh() 때 영토를 다시 칠한다.
     ══════════════════════════════════════════════════════════════ */
  const FACTION_EXTRA_COLORS = ['#FF4FA3', '#2DD4BF', '#FACC15', '#60A5FA', '#FB7185', '#A3E635'];
  function applyFactionColors(s) {
    s = s || SK.state;
    if (!s || !s.factions) return 0;
    const table = SK.FACTION_COLOR || {};
    let n = 0, extra = 0;
    Object.keys(s.factions).forEach((k) => {
      const f = s.factions[k];
      if (!f || k === 'neutral') return;
      const c = table[k] || table[f.id] || '';
      const next = c || FACTION_EXTRA_COLORS[extra++ % FACTION_EXTRA_COLORS.length];
      if (f.color !== next) { f.color = next; n += 1; }
    });
    if (n && window.SKMap && SKMap.refresh) { try { SKMap.refresh(); } catch (e) { /* 지도가 아직 없으면 넘어간다 */ } }
    return n;
  }
  SK.applyFactionColors = applyFactionColors;

  /* 세력 하나가 거느릴 장수 수 — 큰 세력은 12~25명, 작은 군웅은 6~10명 */
  const MAJOR_FACTIONS = ['dongzhuo', 'yuanshao', 'caocao', 'liubei', 'sunjian', 'sunquan', 'yuanshu',
    'liubiao', 'liuyan', 'mateng', 'gongsunzan', 'taoqian', 'liuzhang', 'liuzong',
    'cao_wei_pre', 'cao_wei', 'shu_han', 'sun_wu', 'goguryeo', 'baekje', 'silla', 'joseon', 'goryeo'];
  function rosterTarget(fid, nCities) {
    const base = 10 + nCities * 2;
    if (MAJOR_FACTIONS.indexOf(fid) >= 0) return Math.max(12, Math.min(25, base));
    return Math.max(6, Math.min(10, base));
  }

  /* v4.2 — 시나리오가 지정한 장수 뒤에 585장수 풀에서 같은 지역 인물을 더 채운다.
     한국 인물은 한국 세력에만, 중국 인물은 중국 세력에만 간다. */
  /* v5 — 인물 풀은 세력 계열별로 완전히 갈라 둔다.
     위=위 인물, 촉=촉 인물, 오=오 인물, 군웅(원소·도겸·동탁·공융·유요·엄백호·왕랑·장로 등)=군웅 인물, 한국=한국 인물.
     아직 등장 연도(debutYear)가 되지 않은 인물은 어느 풀에도 들지 않는다. */
  function poolGroupOf(fid) {
    const g = SK.factionGroup(fid);
    if (g === '위' || g === '촉' || g === '오') return g;
    if (g === '한국') return '한국';
    return '군웅';
  }
  function genPoolGroup(g) {
    if (!g) return '군웅';
    if (SK.generalGroup(g) === '한국') return '한국';
    const f = g.faction || '';
    if (f === '위' || f === '촉' || f === '오') return f;
    return '군웅';                       // 군웅·재야
  }
  SK.poolGroupOf = poolGroupOf;
  SK.genPoolGroup = genPoolGroup;
  function eraYearOf(st) { return Number((st && (st.eraYear || (195 + (st.year || 0)))) || 190); }
  SK.eraYearOf = eraYearOf;

  function enrichFactions(st) {
    if (!SK.GENERALS.length) return;
    const year = eraYearOf(st);
    const used = new Set();
    const fids = Object.keys(st.factions).filter((k) => k !== 'neutral');
    fids.forEach((k) => {
      const f = st.factions[k];
      const names = [];
      const add = (n, locked) => {
        const nm = SK.normName(n);
        const g = nm ? SK.GEN_BY_NAME[nm] : null;
        if (!g || used.has(g.id)) return;
        /* v5.19 — 시나리오가 명시한 startGenerals는 등장 연도와 상관없이 그 세력 장수다.
           (190년 1막 드림팀: 제갈량·강유·주유·여몽 등) */
        if (!locked && !SK.debutOk(g, year)) return;          // 아직 세상에 나오지 않은 인물
        names.push(nm); used.add(g.id);
      };
      /* v5.2 — 시나리오 단계에서 확정한 시작 명부(startGenerals)를 그대로 쓴다.
         카드에 보이는 장수 수와 인게임 시작 장수 수가 어긋나지 않는다. */
      if (f.startGenerals && f.startGenerals.length) {
        f.startGenerals.forEach((n) => add(n, true));
        f.generals = names;
        f.group = SK.factionGroup(f.id);
        f.pool = poolGroupOf(f.id);
        return;
      }
      if (f.lord) add(f.lord);
      const want = rosterTarget(f.id, (f.cities || []).length);
      (f.generals || []).forEach((n) => { if (names.length < want) add(n); });
      /* v5.0.1 — 세력별 초기 식구만 더한다.
         지역·시대가 다른 장수(익주·형주 인물, 아직 합류하지 않은 명장)는 끌어오지 않고
         본래 세력이나 재야·주점·수비 배치로 남긴다. */
      const early = (SK.EARLY_RETAINERS || {})[k] || [];
      early.forEach((n) => { if (names.length < want) add(n); });
      f.generals = names;
      f.group = SK.factionGroup(f.id);
      f.pool = poolGroupOf(f.id);
    });
  }

  /* 시작할 때 각 성의 태수(정치·통솔)와 군사(지력·매력)를 가장 알맞은 장수로 앉힌다.
     언제든 관아에서 바꿀 수 있고, 자동 내정은 태수가 있는 성에서만 움직인다. */
  function appointDefaults(st) {
    const lord = (st.factions[st.playerFaction] || {}).lord;
    SK.CITY_LIST.forEach((c) => {
      const cs = st.cities[c.id];
      if (cs.owner !== st.playerFaction) return;
      const all = st.heroes.filter((h) => h.city === c.id);
      /* v5.0.3 — 군주가 주둔한 성은 군주가 친히 다스린다 (태수 = 군주, 군사는 나머지 중 최적) */
      const lordHero = all.find((h) => h.name === lord) || null;
      if (lordHero) {
        cs.governor = lordHero.uid;
        const strat = all.filter((h) => h.uid !== lordHero.uid)
          .sort((a, b) => (b.ji * 0.7 + b.cha * 0.3) - (a.ji * 0.7 + a.cha * 0.3))[0];
        cs.advisor = strat ? strat.uid : null;
        return;
      }
      const gens = all;
      if (!gens.length) { cs.governor = null; cs.advisor = null; return; }
      const gov = gens.slice().sort((a, b) => (b.pol * 0.6 + b.tong * 0.4) - (a.pol * 0.6 + a.tong * 0.4))[0];
      cs.governor = gov ? gov.uid : null;
      const strat = gens.filter((h) => h.uid !== gov.uid)
        .sort((a, b) => (b.ji * 0.7 + b.cha * 0.3) - (a.ji * 0.7 + a.cha * 0.3))[0];
      cs.advisor = strat ? strat.uid : null;
    });
  }

  /* v5.0.3 — 군주가 있는 성은 반드시 군주가 태수다.
     군주가 다른 성으로 옴기면 그 성의 태수가 되고, 떠난 성은 남은 장수 중 가장 나은 사람이 맡는다.
     플레이어가 고른 태수는 군주가 그 성에 없는 한 그대로 둔다. */
  function enforceLordGovernor(st) {
    st = st || SK.state;
    if (!st || !st.factions) return false;
    const fid = st.playerFaction;
    const lord = (st.factions[fid] || {}).lord;
    if (!lord) return false;
    const lordHero = (st.heroes || []).find((h) => h.name === lord);
    const lordCity = lordHero && st.cities[lordHero.city] && st.cities[lordHero.city].owner === fid
      ? lordHero.city : null;
    let changed = false;
    SK.CITY_LIST.forEach((c) => {
      const cs = st.cities[c.id];
      if (!cs || cs.owner !== fid) return;
      const gens = (st.heroes || []).filter((h) => h.city === c.id);
      if (c.id === lordCity) {
        if (cs.governor !== lordHero.uid) { cs.governor = lordHero.uid; changed = true; }
        if (cs.advisor === lordHero.uid) {
          const strat = gens.filter((h) => h.uid !== lordHero.uid)
            .sort((a, b) => (b.ji * 0.7 + b.cha * 0.3) - (a.ji * 0.7 + a.cha * 0.3))[0];
          cs.advisor = strat ? strat.uid : null;
          changed = true;
        }
        /* v5.27 — 군주가 다스리는 성도 군사가 비어 있으면 앉혀 둔다 */
        if (!cs.advisor) {
          const strat = gens.filter((h) => h.uid !== lordHero.uid)
            .sort((a, b) => (b.ji * 0.7 + b.cha * 0.3) - (a.ji * 0.7 + a.cha * 0.3))[0];
          if (strat) { cs.advisor = strat.uid; changed = true; }
        }
        return;
      }
      if (lordHero && cs.governor === lordHero.uid) { cs.governor = null; changed = true; }
      if (cs.governor == null && gens.length) {
        const gov = gens.slice().sort((a, b) => (b.pol * 0.6 + b.tong * 0.4) - (a.pol * 0.6 + a.tong * 0.4))[0];
        if (gov) { cs.governor = gov.uid; changed = true; }
      }
      /* v5.8 — 태수와 군사가 같은 사람이 되지 않게 한다 (군주가 성을 떠난 뒤 자주 생김) */
      if (gens.length && cs.advisor && cs.advisor === cs.governor) {
        const strat = gens.filter((h) => h.uid !== cs.governor)
          .sort((a, b) => (b.ji * 0.7 + b.cha * 0.3) - (a.ji * 0.7 + a.cha * 0.3))[0];
        cs.advisor = strat ? strat.uid : null;
        changed = true;
      }
      /* v5.27 — 새로 차지한 성에 군사가 빈 채로 남던 문제. 장수가 둘 이상이면
         태수와 다른 사람 중 지력·매력이 가장 나은 장수를 군사로 앉힌다. */
      if (gens.length > 1 && !cs.advisor) {
        const strat = gens.filter((h) => h.uid !== cs.governor)
          .sort((a, b) => (b.ji * 0.7 + b.cha * 0.3) - (a.ji * 0.7 + a.cha * 0.3))[0];
        if (strat) { cs.advisor = strat.uid; changed = true; }
      }
    });
    return changed;
  }
  SK.enforceLordGovernor = enforceLordGovernor;

  /* v5.33 — 군주가 있는 성이 곧 본성(사용자 제보 '군주가 있는 곳이 본성이 되도록 자동으로').
     · 군주가 내 성에 주둔해 있으면 그 성을 s.playerCapital로 삼는다 (새 성 점령·전출·월말 정산)
     · 군주가 행군·지원군 파견으로 성 밖에 있거나 포로라면 기존 본성을 그대로 둔다
     본성은 자동 내정에서 빠지고(플레이어가 직접 지휘) [내 본성 ▶] 버튼이 가리키는 성이다. */
  function syncPlayerCapital(st) {
    st = st || SK.state;
    if (!st || !st.factions || !st.cities) return false;
    const f = st.factions[st.playerFaction] || {};
    const lord = f.lord;
    if (!lord) return false;
    const hero = (st.heroes || []).find((h) => h.name === lord);
    if (!hero || !hero.city || hero.marchId || hero.rfgTo) return false;
    const cs = st.cities[hero.city];
    if (!cs || cs.owner !== st.playerFaction) return false;
    if (st.playerCapital === hero.city) return false;
    st.playerCapital = hero.city;
    return true;
  }
  SK.syncPlayerCapital = syncPlayerCapital;

  /* 인물 하나를 내정 장수로 — 모든 장수는 Lv.1에서 출발한다 */
  function makeHero(name, cityId, lv) {
    const g = SK.GEN_BY_NAME[SK.normName(name)];
    if (!g) return null;
    const cls = SK.genClass(g);
    const level = lv || 1;
    const art = SK.artFor(g.name);
    return {
      uid: 'g_' + g.id, baseId: 'gen', genId: g.id, name: g.name, hanja: '',
      cls, portrait: art && art.portrait ? art.portrait : SK.genPortrait(g), unit: (art && art.unit) || null,
      lv: level, wu: g.war, ji: g.intel, tong: g.leadership,
      pol: g.politics || 60, cha: g.charm || 60, loyal: 100,
      tier: g.tier, skillName: g.skill || '',
      hp: maxHpOf(cls, level), mp: maxMpOf(cls, level), city: cityId, generic: true,
      exp: 0, tierLv: 0, equip: {}, actedThisMonth: false,
    };
  }

  /* ══════════════════════════════════════════════════════════════
     v5.65 — 늦게 합류한 장수의 레벨 보정 (사용자 요청)
     · 예전에는 주점·방랑·포로 설득으로 데려온 장수가 Lv.1(또는 등급 기본
       레벨)로 와서, 중반 이후에는 전력이 되지 못했다. 이제는 이 시대 AI
       세력 장수들의 평균 레벨을 기준으로 (평균 −1)까지 올려 합류한다.
     · 이미 그보다 높은 장수는 깎지 않는다 (max).
     ══════════════════════════════════════════════════════════════ */
  function aiAverageGenLevel() {
    const s = SK.state;
    if (!s || !s.cities) return 0;
    let sum = 0, n = 0;
    SK.CITY_LIST.forEach((c) => {
      const cs = s.cities[c.id];
      if (!cs || cs.owner === PF() || cs.owner === 'neutral') return;
      (cs.genIds || []).forEach((gid) => {
        sum += clamp(Math.round(Number(cs.genLv && cs.genLv[gid]) || 1), 1, 30);
        n += 1;
      });
    });
    return n ? sum / n : 0;
  }
  SK.aiAverageGenLevel = aiAverageGenLevel;

  /* 새로 합류하는 장수의 레벨 — 등급 기본 레벨과 시대(AI 평균) 중 높은 쪽 */
  function joinLevelOf(g) {
    const s = SK.state;
    const base = (g && SK.genLv(g)) || 1;
    const ai = aiAverageGenLevel();
    const aiTarget = ai ? Math.max(1, Math.round(ai) - 1) : 0;
    /* AI 장수가 하나도 없을 때(초반·멸망 직전)는 연차로만 완만히 */
    const eraTarget = ai ? 0 : 1 + Math.floor(((s && s.turn) || 1) / 12);
    return clamp(Math.max(base, aiTarget, eraTarget), 1, 30);
  }
  SK.joinLevelOf = joinLevelOf;

  /* 세력의 군주·장수를 수도와 영지에 배치 */
  function seedRoster(st, f, capital, ownedIds) {
    const names = [];
    const push = (n) => {
      const nm = SK.normName(n);
      if (!nm || names.indexOf(nm) >= 0) return;
      if (!SK.GEN_BY_NAME[nm]) return;
      names.push(nm);
    };
    if (f && f.lord) push(f.lord);
    ((f && f.generals) || []).forEach(push);
    const towns = ownedIds.filter((id) => id !== capital);
    // 수도에 3명, 나머지는 성마다 고르게 — 한 성에 장수가 몰리지 않게 한다
    names.forEach((nm, i) => {
      let cityId = capital;
      if (i >= 3 && towns.length) cityId = towns[(i - 3) % towns.length];
      const h = makeHero(nm, cityId, 1);
      if (h) SK.addHero(st, h);
    });
    // 수도에 장수가 하나도 없으면 세력 장수 한 명을 불러온다 (같은 계열 인물만)
    if (!st.heroes.some((h) => h.city === capital)) {
      const grp = (f && f.pool) || poolGroupOf(st.playerFaction);
      const spare = SK.GENERALS.find((g) => !st.heroes.some((h) => h.genId === g.id)
        && genPoolGroup(g) === grp && SK.debutOk(g, eraYearOf(st)));
      if (spare) { const h = makeHero(spare.name, capital, 1); if (h) SK.addHero(st, h); }
    }
  }

  /* v5.0.1 — 역사 고증 시작 보물. 장수 이름 → 보물 이름(슬롯에 맞게 장착) */
  const SIGNATURE_TREASURES = {
    '유비': ['쌍고검'], '조조': ['의천검', '절영'],
    '관우': ['청룡언월도'], '장비': ['장팔사모'], '여포': ['방천화극', '적토마'],
    '손견': ['고정도'], '손책': ['고정도'], '조운': ['청강검'], '전위': ['쌍철극'],
    '원소': ['사검'], '마초': ['서량철창'], '황충': ['백발궁'], '태사자': ['백우선'],
    '하후돈': ['철척'], '허저': ['팔모금강봉'], '감녕': ['비도단검'],
  };
  /* v5.36 — 고증 전용 보물(주인 장수의 전용 무기·명마)은 일반 탐색·상단·대상인에서 나오지 않는다.
     이름 → 주인 장수 역인덱스를 만들어, 그 주인을 전장에서 격파했을 때만 후보에 올린다. */
  const SIG_TREASURE_OWNER = {};
  Object.keys(SIGNATURE_TREASURES).forEach((owner) => {
    (SIGNATURE_TREASURES[owner] || []).forEach((nm) => { SIG_TREASURE_OWNER[nm] = owner; });
  });
  function sigOwnerOf(t) { return t ? SIG_TREASURE_OWNER[t.name] || null : null; }
  /* 일반 경로(탐색·상단·대상인·몸값)에서 고를 수 있는 보물인가 */
  function treasureOpen(t) { return !sigOwnerOf(t); }
  /* 전장 경로 — 격파한 장수 목록에 그 보물의 주인이 있으면 열린다 */
  function sigOwnerDown(t, names) {
    const owner = sigOwnerOf(t);
    if (!owner) return true;
    return (names || []).some((n) => n && String(n).indexOf(owner) >= 0);
  }
  SK.sigOwnerOf = sigOwnerOf;
  SK.treasureOpen = treasureOpen;

  function giveStarters(st) {
    if (!SK.TREASURES.length) return;
    st.treasures = [];
    const f = st.factions[st.playerFaction] || {};
    const lord = f.lord;
    const grant = (hero, name) => {
      if (!hero) return false;
      const t = SK.TREASURES.find((x) => x.name === name);
      if (!t) return false;
      const slot = SK.treasureSlot(t);
      hero.equip = hero.equip || {};
      if (hero.equip[slot]) return false;
      hero.equip[slot] = t.id;
      return true;
    };
    let granted = 0;
    st.heroes.forEach((h) => {
      (SIGNATURE_TREASURES[h.name] || []).forEach((nm) => { if (grant(h, nm)) granted += 1; });
    });
    // 고증 보물이 하나도 없으면 군주에게 희귀 무기를 쥐여 준다
    const lordHero = st.heroes.find((h) => h.name === lord) || st.heroes[0];
    if (!granted && lordHero) {
      const sword = SK.TREASURES.find((t) => t.type === '무기' && t.grade === '희귀');
      if (sword) lordHero.equip.weapon = sword.id;
    }
  }

  /* ══════════════════════════════════════════════════════════════
     v5.32 — 세상에 이미 소속이 있는 장수 id 모음.
     주점(seedTalents·refillTalents)·탐색·선택지가 이 장수들을 '재야 인재'로 다시 풀지 않는다.
     · 내 장수·포로·각 성 주둔(genIds)·주점에 이미 선 인재
     · AI 세력 명부(f.generals)에 올라 있는 장수 — 성에 다 앉히지 못했더라도 소속이 있다
     ══════════════════════════════════════════════════════════════ */
  function garrisonedIds(st) {
    const used = new Set();
    if (!st) return used;
    (st.heroes || []).forEach((h) => { if (h && h.genId != null) used.add(h.genId); });
    (st.prisoners || []).forEach((r) => { if (r && r.gid != null) used.add(r.gid); });
    SK.CITY_LIST.forEach((c) => {
      const cs = st.cities && st.cities[c.id];
      if (!cs) return;
      (cs.genIds || []).forEach((id) => used.add(id));
      (cs.talents || []).forEach((id) => used.add(id));
    });
    Object.keys(st.factions || {}).forEach((fid) => {
      if (fid === 'neutral') return;
      const f = st.factions[fid];
      if (!f) return;
      (f.generals || []).forEach((n) => { const g = SK.GEN_BY_NAME[n]; if (g) used.add(g.id); });
    });
    return used;
  }
  SK.garrisonedIds = garrisonedIds;

  /* 적성 수비 장수 — 그 성의 세력 인물로만 (지역·계열이 다른 인물은 세우지 않는다)
     v5.32 — 성마다 3~4명만 앉히고 남은 장수를 버리던 버그 수정:
     · 1성 세력은 그 성에 전원 배치 (성도 유언군 6명·하비 도겸군 6명·거록 장각군 7명)
     · 여러 성이면 성마다 고루 나눠 남는 장수 0명
     · 남는 장수가 없으니 진등·요화 같은 타 세력 장수가 주점에 새어 나오지 않는다 */
  function assignGarrisons(st) {
    if (!SK.GENERALS.length) return;
    const year = eraYearOf(st);
    const used = new Set();
    st.heroes.forEach((h) => { if (h.genId) used.add(h.genId); });
    const rank = { S: 0, A: 1, B: 2, C: 3 };
    const byFaction = {};
    Object.keys(st.factions).forEach((k) => {
      const f = st.factions[k];
      const grp = f && f.pool ? f.pool : poolGroupOf(k);
      /* v5.32 — 장부(f.generals)에 올라 있는 장수는 그 세력 소속이다. 예전에는 데이터상
         계열(진등·요화 = 촉)이 세력 풀(군웅)과 다르면 배치에서 빠져 주점으로 새어 나갔다.
         이제 계열 일치는 '수도 앞자리 우선순위'로만 쓴다.
         v5.33 — 시나리오가 정한 시작 명부(startGenerals)는 등장 연도를 건너뛴다.
         padStartRosters가 190년 1막 드림팀(제갈량·강유·손책·이순신 등)을 이미 명부에 넣어 두는데,
         배치에서만 등장 연도로 다시 걸러 조선 10명·맹획군 11명이 성에서 통째로 빠졌다(빈 성).
         명부에 적힌 이름은 그대로 성에 앉힌다 — 카드의 《장수 N》과 성 안 장수 수가 같아진다. */
      const locked = new Set(((f && f.startGenerals) || []).map((n) => SK.normName(n)));
      const pool = ((f && f.generals) || []).map((n) => SK.GEN_BY_NAME[n]).filter(Boolean)
        .filter((g) => locked.has(g.name) || SK.debutOk(g, year));
      const inPool = (g) => (genPoolGroup(g) === grp ? 1 : 0);
      pool.sort((a, b) => (inPool(b) - inPool(a)) || (rank[a.tier] - rank[b.tier]) || (b.war + b.intel) - (a.war + a.intel));
      byFaction[k] = pool;
    });
    // 수도를 먼저 채워 우두머리가 수도에 서게 한다
    const order = SK.CITY_LIST.slice().sort((a, b) => (a.type === 'capital' ? -1 : 0) - (b.type === 'capital' ? -1 : 0));
    const citiesOf = {};
    order.forEach((c) => {
      const cs = st.cities[c.id];
      if (!cs) return;
      if (cs.owner === 'neutral') { cs.genIds = []; return; }
      if (cs.owner === st.playerFaction) return;
      (citiesOf[cs.owner] = citiesOf[cs.owner] || []).push({ c, cs });
    });
    Object.keys(citiesOf).forEach((fid) => {
      const cities = citiesOf[fid];
      const pool = (byFaction[fid] || []).filter((g) => !used.has(g.id));
      cities.forEach(({ cs }) => { cs.genIds = []; });
      /* 도시 데이터의 태수는 자기 성에 먼저 앉힌다 */
      const reserved = new Set();
      cities.forEach(({ c, cs }) => {
        const gov = SK.GEN_BY_NAME[SK.normName(c.governor)];
        if (!gov || reserved.has(gov.id) || used.has(gov.id)) return;
        if (!pool.some((g) => g.id === gov.id)) return;
        cs.genIds.push(gov.id); reserved.add(gov.id); used.add(gov.id);
      });
      const rest = pool.filter((g) => !reserved.has(g.id));
      let idx = 0;
      /* 1차 — 성마다 기본 인원 (수도 4 · 그 밖 3) */
      cities.forEach(({ c, cs }) => {
        const want = c.type === 'capital' ? 4 : 3;
        while (cs.genIds.length < want && idx < rest.length) {
          const g = rest[idx++];
          if (used.has(g.id)) continue;
          cs.genIds.push(g.id); used.add(g.id);
        }
      });
      /* 2차 — 남은 장수는 성을 돌아가며 전원 배치 (한 성뿐이면 그 성에 모두) */
      let guard = 0;
      while (idx < rest.length && guard++ < 4000) {
        cities.forEach(({ cs }) => {
          while (idx < rest.length) {
            const g = rest[idx++];
            if (used.has(g.id)) continue;
            cs.genIds.push(g.id); used.add(g.id);
            return;
          }
        });
      }
    });
  }
  SK.assignGarrisons = assignGarrisons;

  /* v5.32 — QA: 다른 세력 소속 장수가 주점·주둔 명부에 섞였는지 전수 검사 */
  SK.garrisonLeaks = function () {
    const st = SK.state;
    const out = [];
    if (!st) return out;
    const ownerOf = {};
    Object.keys(st.factions || {}).forEach((fid) => {
      if (fid === 'neutral') return;
      ((st.factions[fid] || {}).generals || []).forEach((n) => { const g = SK.GEN_BY_NAME[n]; if (g) ownerOf[g.id] = fid; });
    });
    SK.CITY_LIST.forEach((c) => {
      const cs = st.cities[c.id];
      if (!cs) return;
      (cs.talents || []).forEach((id) => {
        if (ownerOf[id]) out.push({ city: c.name, kind: 'talent', gen: (SK.GEN_BY_ID[id] || {}).name, faction: ownerOf[id], owner: cs.owner });
      });
      (cs.genIds || []).forEach((id) => {
        const fid = ownerOf[id];
        if (fid && fid !== cs.owner) out.push({ city: c.name, kind: 'garrison', gen: (SK.GEN_BY_ID[id] || {}).name, faction: fid, owner: cs.owner });
      });
    });
    return out;
  };

  /* v5.33 — QA: 1막 시작 시 세력마다 성에 실제로 선 장수 수를 전수 검사한다.
     · AI 세력 = 그 세력 성들의 genIds 합
     · 내 세력 = 그 세력 성에 있는 heroes (플레이어 장수는 genIds가 아니라 heroes로 산다)
     명부(roster)와 주둔(stationed)이 다르거나 6명에 못 미치면 문제로 돌려준다. */
  SK.rosterAudit = function (st) {
    st = st || SK.state;
    const out = [];
    if (!st || !st.cities) return out;
    Object.keys(st.factions || {}).forEach((fid) => {
      if (fid === 'neutral') return;
      const f = st.factions[fid];
      const owned = SK.CITY_LIST.filter((c) => st.cities[c.id] && st.cities[c.id].owner === fid);
      if (!owned.length) return;
      let stationed = 0;
      const rows = owned.map((c) => {
        const n = fid === st.playerFaction
          ? (st.heroes || []).filter((h) => h.city === c.id).length
          : (st.cities[c.id].genIds || []).length;
        stationed += n;
        return c.name + ':' + n;
      });
      const roster = (f.generals || []).length;
      if (stationed < SK.START_ROSTER_MIN || stationed !== roster) {
        out.push({ fid: fid, name: f.name, roster: roster, stationed: stationed, cities: rows.join(' ') });
      }
    });
    return out;
  };

  /* 재야 인재 — 성마다 고정된 지역 인재 풀 (전국 풀에서 텔레포트하지 않는다)
     v4.1: 보통(B·C급)이 주류, A급은 가끔, S급은 다섯 성에 하나꼴로만 숨어 있게 나눈다.
     v4.2: 한국 인재와 중국 인재를 지역별로 완전히 갈라 둔다. */
  function tavernGroupOf(st, cityId) {
    const cs = st && st.cities ? st.cities[cityId] : null;
    const owner = cs ? cs.owner : null;
    if (owner && owner !== 'neutral' && st.factions[owner]) {
      return st.factions[owner].pool || poolGroupOf(owner);
    }
    return SK.cityGroup(cityId) === '한국' ? '한국' : '군웅';
  }
  SK.tavernGroupOf = tavernGroupOf;

  function seedTalents(st) {
    const year = eraYearOf(st);
    /* v5.32 — 각 성 주둔 장수뿐 아니라 AI 세력 명부(f.generals)의 장수까지 '소속 있음'으로 잡는다.
       예전에는 배치에서 탈락한 진등(도겸군)·요화(장각군)가 그대로 재야 인재로 주점에 섰다. */
    const used = garrisonedIds(st);
    const lordName = (st.factions[st.playerFaction] || {}).lord;
    /* v5.20 — 다른 세력의 군주·왕은 주점 인재 줄에 앉지 않는다 */
    const lordSet = SK.lordNameSet(st);
    const groups = ['위', '촉', '오', '군웅', '한국'];
    const buckets = {};
    groups.forEach((grp) => { buckets[grp] = { S: [], A: [], B: [], C: [] }; });
    SK.GENERALS.forEach((g) => {
      if (used.has(g.id) || g.name === lordName) return;
      if (SK.isLordOnly(g, lordSet)) return;
      if (!SK.debutOk(g, year)) return;          // 아직 나오지 않은 인물은 주점에도 없다
      const grp = genPoolGroup(g);
      (buckets[grp][g.tier] || buckets[grp].C).push(g);
    });
    groups.forEach((grp) => Object.keys(buckets[grp]).forEach((t) => {
      buckets[grp][t].sort((a, b) => SK.genScore(b) - SK.genScore(a) || a.id - b.id);
    }));
    // 한 성이 2~4명씩 가져가도록 B·C를 촘촘히, A를 드문드문 섞은 순서
    const MIX = ['C', 'B', 'C', 'C', 'B', 'A', 'C', 'B', 'C', 'C', 'B', 'A', 'C', 'C', 'B', 'B', 'C', 'A', 'B', 'C',
      'C', 'B', 'C', 'C', 'B'];
    const seq = {};
    groups.forEach((grp) => {
      const b = buckets[grp];
      const out = [];
      let guard = 0;
      while (guard++ < 200) {
        let moved = 0;
        MIX.forEach((t) => { if (b[t].length) { out.push(b[t].shift()); moved += 1; } });
        if (!moved) break;
      }
      seq[grp] = out;
    });
    const cursor = {}; const seen = {};
    groups.forEach((grp) => { cursor[grp] = 0; seen[grp] = 0; });
    SK.CITY_LIST.forEach((c) => {
      const cs = st.cities[c.id];
      cs.talents = cs.talents || [];
      if (cs.talents.length) return;
      const grp = tavernGroupOf(st, c.id);
      const h = hashStr(c.id);
      const n = 2 + (h % 3);
      const list = seq[grp] || [];
      const take = [];
      for (let k = 0; k < n && cursor[grp] < list.length; k++) {
        const g = list[cursor[grp]++];
        if (!g || used.has(g.id)) { k -= 1; continue; }
        take.push(g.id); used.add(g.id);
      }
      // S급은 다섯 성에 한 곳꼴 — 만나면 확실히 사건이 된다
      const sPool = buckets[grp].S;
      const idx = seen[grp]++;
      if (sPool.length && idx % 5 === 4) {
        const g = sPool.shift();
        if (g && !used.has(g.id)) { take.unshift(g.id); used.add(g.id); }
      }
      cs.talents = take;
    });
    /* v5.22 — 왕실 인물을 재야에서 빼면서 한국 주점 풀이 바닥나, 내 본성(완산 등)에
       인재가 한 명도 없는 판이 생겼다. 남은 재야로 빈 성을 한 명, 내 본성은 두 명까지 채운다. */
    const spare = {};
    groups.forEach((grp) => { spare[grp] = []; });
    SK.GENERALS.forEach((g) => {
      if (used.has(g.id) || SK.isLordOnly(g, lordSet) || !SK.debutOk(g, year)) return;
      const grp = genPoolGroup(g);
      if (spare[grp]) spare[grp].push(g.id);
    });
    groups.forEach((grp) => spare[grp].sort((a, b) => SK.genScore(SK.GEN_BY_ID[b]) - SK.genScore(SK.GEN_BY_ID[a]) || a - b));
    const homeCap = SK.CITY_LIST.find((c) => c.type === 'capital' && st.cities[c.id].owner === st.playerFaction)
      || SK.CITY_LIST.find((c) => st.cities[c.id].owner === st.playerFaction);
    /* v5.23 — 빈 주점의 긴급 보충은 '같은 지역' 안에서만 한다.
       전에는 한국 풀이 바닥나면 위·촉·오 인물을 한국 성에 앉혀, 완산·개성 주점에
       관우·조조 같은 중국 인재가 서는 일이 있었다. 이제 한국 성은 한국 인재로만 채운다. */
    const regionOf = (grp) => (grp === '한국' ? '한국' : '중국');
    SK.CITY_LIST.forEach((c) => {
      const cs = st.cities[c.id];
      const want = homeCap && homeCap.id === c.id ? 2 : 1;
      if ((cs.talents || []).length >= want) return;
      const grp = tavernGroupOf(st, c.id);
      const pools = [spare[grp] || []].concat(groups.filter((x) => x !== grp && regionOf(x) === regionOf(grp)).map((x) => spare[x]));
      for (let pi = 0; pi < pools.length && cs.talents.length < want; pi++) {
        while (pools[pi].length && cs.talents.length < want) {
          const id = pools[pi].shift();
          if (used.has(id) || cs.talents.indexOf(id) >= 0) continue;
          cs.talents.push(id); used.add(id);
        }
      }
    });
  }

  /* 해가 바뀔 때 — 새로 성년이 된 명장을 각지 주점에 풀어 놓는다 (v5) */
  SK.refreshDebut = function (st) {
    const yr = eraYearOf(st);
    const lordSet = SK.lordNameSet(st);
    const used = new Set();
    st.heroes.forEach((h) => { if (h.genId) used.add(h.genId); });
    SK.CITY_LIST.forEach((c) => {
      const cs = st.cities[c.id];
      (cs.talents || []).forEach((id) => used.add(id));
      (cs.genIds || []).forEach((id) => used.add(id));
    });
    const fresh = SK.GENERALS.filter((g) => Number(g.debutYear) === yr && !used.has(g.id) && !SK.isLordOnly(g, lordSet));
    const out = [];
    fresh.forEach((g) => {
      const grp = genPoolGroup(g);
      let cands = SK.CITY_LIST.filter((c) => tavernGroupOf(st, c.id) === grp);
      if (!cands.length) cands = SK.CITY_LIST.filter((c) => SK.cityGroup(c.id) === (grp === '한국' ? '한국' : '중국'));
      if (!cands.length) return;
      const c = cands[Math.floor(Math.random() * cands.length)];
      const cs = st.cities[c.id];
      cs.talents = cs.talents || [];
      cs.talents.unshift(g.id);
      out.push(g);
    });
    return out;
  };

  /* 그 성에 지금 있는 재야 인재 (주점) */
  function localTalents(cityId) {
    const cs = SK.state.cities[cityId];
    if (!cs) return [];
    cs.talents = cs.talents || [];
    return cs.talents.map((id) => SK.GEN_BY_ID[id]).filter(Boolean);
  }
  SK.localTalents = localTalents;

  function removeLocalTalent(cityId, genId) {
    const cs = SK.state.cities[cityId];
    if (!cs || !cs.talents) return;
    cs.talents = cs.talents.filter((id) => id !== genId);
  }

  function maxHpOf(cls, lv) { return 100; }
  /* v5.49 — 책략(기술)에는 반격이 없는 대신, 모든 부대의 최대 MP를 절반으로 낮춘다
     (제갈량 64 → 32, 1선 장수 16~26 → 12~14). 한 전투에 책략을 2~3번만 쓰게 되어
     마을(+8 MP)·본진(+10 MP)에서 MP를 채우는 판단이 중요해진다.
     최소 12 — 가장 싼 책략(8~10)을 적어도 한 번은 쓸 수 있게.
     v5.59 — 책사·도사·풍수사(와 상위 전직)만 0.65로 조금 올린다 (SK.mpScaleOf).
       책사 Lv.1 60 → 30 → 39 · 도사 64 → 32 → 42 · 풍수사 70 → 35 → 46.
       화계(10)·혼란(16)을 섞어 3~4번은 쓸 수 있게 되고, 나머지 병과는 그대로다. */
  function maxMpOf(cls, lv) {
    const scale = SK.mpScaleOf ? SK.mpScaleOf(cls) : 0.5;
    return Math.max(12, Math.round((SK.CLASSES[cls].mp + (lv - 1) * 2) * scale));
  }
  SK.maxHpOf = maxHpOf; SK.maxMpOf = maxMpOf;

  /* v5.10 — 공훈치. 경험치와 함께 쌓이는 장수 개인의 공적 (관직 서임 기준) */
  SK.gainMerit = function (h, n) {
    if (!h || !n) return SK.meritOf ? SK.meritOf(h) : 0;
    h.merit = Math.max(0, Math.round((Number(h.merit) || 0) + Number(n)));
    return h.merit;
  };

  SK.gainExp = function (h, amount, merit) {
    if (!h) return [];
    /* v5.29 — 보물 '부대 경험치 획득량 +N%' (삼략육도 등) */
    const expFx = (SK.heroTreasureFx ? SK.heroTreasureFx(h).exp : 0) || 0;
    if (expFx) amount = Math.round((Number(amount) || 0) * (1 + Math.max(-0.6, Math.min(1.0, expFx / 100))));
    /* v5.10 — 따로 적지 않으면 경험치의 1/12이 공훈치로 따라온다 (전투·탐색·등용이 자연히 쌓인다) */
    const m = merit == null ? Math.max(1, Math.round((Number(amount) || 0) / 12)) : merit;
    if (m) SK.gainMerit(h, m);
    h.exp = (h.exp || 0) + amount;
    const ups = [];
    let guard = 0;
    while (h.lv < 30 && h.exp >= SK.expNeed(h.lv) && guard++ < 40) {
      h.exp -= SK.expNeed(h.lv);
      const before = SK.classTitle(h.cls, h.lv);
      h.lv += 1;
      h.wu = Math.min(100, h.wu + 1);
      h.ji = Math.min(100, h.ji + 1);
      h.tong = Math.min(100, h.tong + 1);
      h.mp = maxMpOf(h.cls, h.lv);
      h.rank = SK.tierForLv(h.lv);
      const after = SK.classTitle(h.cls, h.lv);
      ups.push({ lv: h.lv, promote: after !== before, title: after, before });
      /* v5.17 — Lv.10/20/30 전직 연출 대기열 */
      if (after !== before && SK.isPromoLv(h.lv)) SK.queuePromotion(h, h.lv);
    }
    if (h.lv >= 30) h.exp = Math.min(h.exp, SK.expNeed(30));
    return ups;
  };

  /* ══════════════════════════════════════════════════════════════
     v5.17 — 전직 연출 (Lv.10 → Lv.20 → Lv.30)
     레벨이 전직 지점을 넘으면 대기열에 넣고, 다른 창(승리 결산 등)이 닫힌 뒤
     한 명씩 전직 팝업을 띄운다. 새로 해금된 병종 기술도 함께 보여 준다.
     ══════════════════════════════════════════════════════════════ */
  SK.promoQueue = [];
  function skillsAtLevel(cls, lv) {
    const C = SK.CLASSES[cls] || {};
    return (C.skills || []).map((k) => SK.SKILLS[k]).filter((s) => s && Number(s.unlockLv) === Number(lv));
  }
  SK.skillsAtLevel = skillsAtLevel;
  let promoFlushTimer = null;
  SK.queuePromotion = function (h, lv) {
    if (!h || !SK.isPromoLv(lv)) return;
    if ((SK.promoQueue || []).some((x) => x.uid === h.uid && x.lv === lv)) return;
    SK.promoQueue.push({ uid: h.uid, name: h.name, cls: h.cls, lv: lv,
      title: SK.classTitle(h.cls, lv), stage: SK.promoStageOf(lv) });
    if (promoFlushTimer) return;
    promoFlushTimer = setTimeout(SK.flushPromotions, 900);
  };
  SK.flushPromotions = function () {
    promoFlushTimer = null;
    if (!SK.promoQueue || !SK.promoQueue.length) return;
    if (document.querySelector('#modal-root .modal-layer')) { promoFlushTimer = setTimeout(SK.flushPromotions, 1400); return; }
    /* v5.28 — 전장이 열려 있는 동안에는 전직 팝업을 띄우지 않는다 (전투 중 조작 방해) */
    const battleOpen = !!(document.querySelector('#screen-battle.active') && document.getElementById('battle-overlay') && !document.getElementById('battle-overlay').hidden);
    if (battleOpen) { promoFlushTimer = setTimeout(SK.flushPromotions, 1600); return; }
    const p = SK.promoQueue.shift();
    const h = (SK.state && SK.state.heroes || []).find((x) => x.uid === p.uid);
    const cls = SK.CLASSES[p.cls] || {};
    const news = skillsAtLevel(p.cls, p.lv);
    const crown = p.stage >= 3 ? '👑' : p.stage === 2 ? '⚑' : '★';
    const col = p.stage >= 3 ? '#ffd35c' : p.stage === 2 ? '#dfe6ee' : '#c98b3a';
    SK.sfx.play('victory');
    SK.modal({
      kicker: `전직 ${p.stage}단계 · Lv.${p.lv}`,
      title: `${p.name} — ${p.title}`,
      body: `<div class="promo-pop">
        <div class="promo-seal" style="--pc:${col}">${crown}</div>
        <p class="promo-line"><b>${p.name}</b>${hasBatchim(p.name) ? '이' : '가'} Lv.${p.lv}에 이르러 <b>${cls.name || ''}</b>에서 <b>${p.title}</b>${hasBatchim(p.title) ? '으로' : '로'} 전직했습니다.</p>
        <div class="promo-rings"><span class="pr-dot done"></span><span class="pr-dot ${p.stage >= 2 ? 'done' : ''}"></span><span class="pr-dot ${p.stage >= 3 ? 'done' : ''}"></span><em>${p.stage} / 3 전직</em></div>
        ${news.length ? `<div class="promo-skills"><span class="ps-head">새 기술 해금</span>${news.map((sk) => `<div class="ps-row"><b>${sk.name}</b><i>MP ${sk.mp}</i><em>${sk.desc || ''}</em></div>`).join('')}</div>` : '<p class="promo-note">병력 상한과 지휘 능력이 한 단계 올랐습니다.</p>'}
        <p class="promo-note">전장에서 ${p.stage >= 3 ? '금테 오라와 왕관' : p.stage === 2 ? '은테와 깃발' : '동테'}로 한층 위엄 있게 서게 됩니다.${h && p.lv >= 30 ? ' 더 오를 곳이 없는 최종 전직입니다.' : ''}</p>
      </div>`,
      actions: [{ label: '전직을 받아들인다', primary: true, onClick: () => setTimeout(SK.flushPromotions, 400) }],
      dismissible: false,
    });
  };

  SK.state = null;

  /* ══════════════════════════════════════════════════════════════
     v5.82 — 장수 중복 영입 방지
     · 주점 영입·포로 등용·탐색 이벤트·항복 합병·지원군까지 모든 영입은 SK.addHero를 거친다.
       내 장수에 같은 genId(없으면 같은 이름)가 있으면 넣지 않는다.
     · 저장을 열 때도 s.heroes·성 genIds의 중복을 1명만 남기고 정리한다.
     ══════════════════════════════════════════════════════════════ */
  function heroKeyOf(h) {
    if (!h) return '';
    return h.genId != null ? 'g' + h.genId : 'n' + h.name;
  }
  function hasHero(s, hero) {
    if (!s || !hero) return false;
    const key = heroKeyOf(hero);
    return (s.heroes || []).some((h) => h && (heroKeyOf(h) === key || (hero.name && h.name === hero.name)));
  }
  function addHero(s, hero) {
    s = s || SK.state;
    if (!s || !hero) return null;
    s.heroes = s.heroes || [];
    if (hasHero(s, hero)) return null;
    s.heroes.push(hero);
    return hero;
  }
  function dedupeHeroes(s) {
    if (!s) return 0;
    let removed = 0;
    s.heroes = (s.heroes || []).filter(Boolean);
    const seen = {};
    const keep = [];
    s.heroes.forEach((h) => {
      const k = heroKeyOf(h);
      if (seen[k] || (h.name && seen['n' + h.name])) { removed += 1; return; }
      seen[k] = 1;
      if (h.name) seen['n' + h.name] = 1;
      keep.push(h);
    });
    s.heroes = keep;
    Object.keys(s.cities || {}).forEach((cid) => {
      const cs = s.cities[cid];
      if (!cs || !Array.isArray(cs.genIds)) return;
      const seenG = {};
      cs.genIds = cs.genIds.filter((id) => {
        const k = String(id);
        if (seenG[k]) { removed += 1; return false; }
        seenG[k] = 1;
        return true;
      });
    });
    return removed;
  }
  SK.hasHero = hasHero;
  SK.addHero = addHero;
  SK.dedupeHeroes = dedupeHeroes;

  SK.save = function () {
    /* v5.33 — 군주가 옮겨 간 성을 본성으로 맞춘다 (점령·전출·월말 정산이 모두 저장을 거친다) */
    if (SK.state && syncPlayerCapital) { try { syncPlayerCapital(SK.state); } catch (e) { /* ignore */ } }
    /* v5.16 — 저장할 때마다 도감 누적 기록을 지금 상태와 맞춘다 */
    if (SK.codexMerge) { try { SK.codexMerge(); } catch (e) { /* ignore */ } }
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(SK.state)); } catch (e) { /* ignore */ }
  };
  SK.load = function () {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      /* v5.33 — 예전 저장도 군주 자리로 본성을 맞춘다 */
      if (!raw) return false;
      const s = JSON.parse(raw);
      if (!s || s.version !== 5) return false;
      s.treasures = s.treasures || [];
      /* v6.10 — 옛 세이브에는 시작 연월·전투 전적이 없다. 지난 해·달 수로 시작 연월을 되짚고,
         전적은 0에서 새로 센다(결산표에 '기록 없음'으로 나간다). */
      if (!s.startedAt || typeof s.startedAt !== 'object') {
        s.startedAt = { year: (Number(s.eraYear) || (195 + (Number(s.year) || 1))) - Math.max(0, (Number(s.year) || 1) - 1), month: 0 };
      }
      s.rec = (s.rec && typeof s.rec === 'object')
        ? { battles: Math.max(0, Number(s.rec.battles) || 0), wins: Math.max(0, Number(s.rec.wins) || 0) }
        : { battles: 0, wins: 0 };
      /* v6.13 — 회차(New Game+). 옛 세이브는 1회차 */
      s.round = Math.max(1, Math.min(99, Math.round(Number(s.round) || 1)));
      if (!s.carryInfo || typeof s.carryInfo !== 'object') s.carryInfo = null;
      /* v5.75 — 총도독 군단 저장 형식 보정 (옛 저장에는 없다) */
      s.corps = Array.isArray(s.corps) ? s.corps.filter((c) => c && Array.isArray(c.cityIds)) : [];
      /* v6.14a — ‘누가 마지막 성을 빼았갔는지’ 기록 (멸망 속보용 · 옛 저장에는 없다) */
      s.lastCaptureBy = (s.lastCaptureBy && typeof s.lastCaptureBy === 'object') ? s.lastCaptureBy : {};
      /* v5.88 — 수송·장수 이동 대기열·건설 기록 (옛 저장에는 없다) */
      s.transitQueue = Array.isArray(s.transitQueue)
        ? s.transitQueue.filter((e) => e && e.to && s.cities[e.to] && (Number(e.left) || 0) > 0) : [];
      s.buildLog = Array.isArray(s.buildLog) ? s.buildLog.slice(-24) : [];
      (s.heroes || []).forEach((h) => {
        if (h.transitTo && !s.transitQueue.some((e) => (e.heroes || []).indexOf(h.uid) >= 0)) { h.transitTo = null; h.transitLeft = 0; }
      });
      (s.heroes || []).forEach((h) => { h.equip = h.equip || {}; });
      /* v6.16 — S급 승격 12명: 옛 세이브에 이미 들어 있는 내 장수도 새 등급·상향 수치로 맞춘다.
         레벨·전직·장비·경험은 건드리지 않고, 수치는 내려가지 않게 max로만 올린다.
         (설전 승리 지력 +1 같은 개인 보정이 있어도 깎이지 않는다) */
      const V616_UP = {
        '장료': [95, 94, 78, 58, 79], '하후돈': [91, 93, 58, 70, 81], '하후연': [88, 93, 55, 52, 76],
        '황충': [87, 95, 60, 52, 75], '손견': [93, 93, 74, 71, 90], '태사자': [88, 95, 66, 58, 79],
        '여몽': [94, 81, 92, 78, 82], '원소': [90, 69, 70, 84, 95], '동탁': [90, 92, 68, 41, 22],
        '온달': [88, 95, 48, 44, 85], '정약용': [62, 34, 96, 96, 88], '황진이': [34, 20, 90, 80, 98],
      };
      (s.heroes || []).forEach((h) => {
        const up = V616_UP[h.name];
        if (!up) return;
        const g = SK.GEN_BY_NAME[h.name];
        h.tong = Math.max(Number(h.tong) || 0, up[0]);
        h.wu = Math.max(Number(h.wu) || 0, up[1]);
        h.ji = Math.max(Number(h.ji) || 0, up[2]);
        h.pol = Math.max(Number(h.pol) || 0, up[3]);
        h.cha = Math.max(Number(h.cha) || 0, up[4]);
        if (g && g.tier === 'S') h.tier = 'S';
      });
      /* v5.29 — 옛 저장의 단일 침공 경고(invasionWarn)를 배열로 옮기고, 대기열도 정리한다 */
      s.invasionQueue = (s.invasionQueue || []).filter((q) => q && s.cities && s.cities[q.target]);
      if (s.invasionWarn && !Array.isArray(s.invasionWarn)) s.invasionWarns = [s.invasionWarn];
      s.invasionWarns = (s.invasionWarns || []).filter((w) => w && s.cities && s.cities[w.target]);
      s.invasionWarn = null;
      if (s.pendingInvasion && (!s.cities[s.pendingInvasion.target] || s.cities[s.pendingInvasion.target].owner !== s.playerFaction)) s.pendingInvasion = null;
      // v4.2 저장 이관 — 훈련도·태수·군사·자동 내정 자리 만들기
      SK.CITY_LIST.forEach((c) => {
        const cs = s.cities && s.cities[c.id];
        if (!cs) return;
        if (cs.train == null) cs.train = 50;
        if (cs.governor === undefined) cs.governor = null;
        if (cs.advisor === undefined) cs.advisor = null;
        if (cs.auto == null) cs.auto = true;
        if (cs.order == null) cs.order = 55;   // v5.2 — 치안 분리
        ensureSlots(cs, c);                 // v5 — 공터 슬롯 이관
        if (cs.scoutedUntil == null) cs.scoutedUntil = 0;
        if (cs.wounded == null) cs.wounded = 0;   // v5.9 — 부상병
      });
      /* v6.15 — 80거점 시절 저장을 이어할 때 81~85번 성(살수·대마도·울릉도·길주·동모산)이 없다.
         v6.19 — 85거점 세이브에는 86~87번(익산·춘천)이 없다. 아래는 '목록에 있는데 세이브에 없는 성'을
         모두 받아 주는 범용 이관이라 80·85·86성 어느 세이브든 한 번에 채워진다.
         없는 성만 재야(산적·호족)로 새로 놓고, 이미 있는 성·세력·진행은 그대로 둔다.
         (재야로 두므로 내 성이 늘지 않고, 천하통일 판정도 SK.CITY_LIST 길이를 그대로 따라간다) */
      SK.CITY_LIST.forEach((c) => {
        if (!s.cities || s.cities[c.id]) return;
        const h = hashStr(c.id);
        const cs = {
          owner: 'neutral',
          troops: 1500 + (h % 1001),
          def: Math.max(40, Math.min(c.defense + (c.type === 'pass' ? 8 : c.type === 'fortress' ? 6 : 0), 62)),
          loyalty: 40 + (h % 15),
          order: 55,
          pop: basePop(c),
          agri: ({ capital: 34, mid: 29, town: 25, pass: 19, fortress: 21 }[c.type] || 24) + (h % 9),
          comm: ({ capital: 31, mid: 26, town: 23, pass: 17, fortress: 19 }[c.type] || 22) + ((h >> 3) % 10),
          train: 50, gold: 0, food: 0, genIds: [], advisor: null, governor: null,
          auto: true, bandit: true, slots: null, scoutedUntil: 0, wounded: 0,
        };
        ensureSlots(cs, c);
        s.cities[c.id] = cs;
      });
      /* v5.11 — 옛 저장: 세력 공용 s.gold / s.food를 성별 창고로 나눠 담는다 */
      const legacyG = Number(s.gold) || 0, legacyF = Number(s.food) || 0;
      const hasPurse = SK.CITY_LIST.some((c) => s.cities[c.id] && s.cities[c.id].gold != null);
      SK.CITY_LIST.forEach((c) => {
        const cs = s.cities[c.id];
        if (!cs) return;
        if (cs.gold == null) cs.gold = 0;
        if (cs.food == null) cs.food = 0;
      });
      if (!hasPurse) {
        const mine = SK.CITY_LIST.filter((c) => s.cities[c.id] && s.cities[c.id].owner === (s.playerFaction || 'neutral'));
        const sum = mine.reduce((a, c) => a + (s.cities[c.id].pop || 1), 0) || 1;
        let lg = Math.max(0, Math.round(legacyG)), lf = Math.max(0, Math.round(legacyF));
        mine.forEach((c, i) => {
          const cs = s.cities[c.id];
          const last = i === mine.length - 1;
          const share = (cs.pop || 1) / sum;
          const g = last ? lg : Math.round(legacyG * share);
          const ff = last ? lf : Math.round(legacyF * share);
          cs.gold = Math.max(0, g); cs.food = Math.max(0, ff);
          lg -= cs.gold; lf -= cs.food;
        });
      }
      delete s.gold; delete s.food;
      if (!s.purseCity || !s.cities[s.purseCity] || s.cities[s.purseCity].owner !== s.playerFaction) {
        s.purseCity = s.lastCity && s.cities[s.lastCity] && s.cities[s.lastCity].owner === s.playerFaction ? s.lastCity
          : (s.playerCapital || (SK.CITY_LIST.find((c) => s.cities[c.id] && s.cities[c.id].owner === s.playerFaction) || {}).id || null);
      }
      installPurse(s);
      /* v5.0.3 — 예전 저장 파일: 군주를 태수에서 빼 둔 것을 되돌린다 */
      enforceLordGovernor(s);
      const lordName = ((s.factions || {})[s.playerFaction] || {}).lord;
      if (lordName) {
        SK.CITY_LIST.forEach((c) => {
          const cs = s.cities && s.cities[c.id];
          if (!cs) return;
          const a = (s.heroes || []).find((h) => h.uid === cs.advisor);
          if (a && a.name === lordName) cs.advisor = null;
        });
      }
      s.techs = s.techs || [];
      /* v5.97 — 진행형 기술 연구 자리 (옛 저장에는 없음) */
      s.techResearch = (s.techResearch && typeof s.techResearch === 'object') ? s.techResearch : null;
      s.truce = s.truce || {};
      /* v5.72 — AI끼리의 동맹·휴전 자리, 그리고 새 세력 색 팔레트 이관 */
      s.aiPacts = s.aiPacts || {};
      applyFactionColors(s);
      /* v5.87b — 성 증축·세력 친화도 자리 (옛 저장에는 없다) */
      s.affinity = (s.affinity && typeof s.affinity === 'object') ? s.affinity : {};
      s.cityUpgrade = (s.cityUpgrade && typeof s.cityUpgrade === 'object') ? s.cityUpgrade : {};
      applyCityUpgrades(s);
      s.rp = s.rp || 0;
      s.marches = s.marches || [];
      s.recruitFail = s.recruitFail || {};
      if (s.autoBestDuty == null) s.autoBestDuty = false;
      /* v5.66 — 옛 저장은 수도 자동 내정 꺼짐 · 항복 제안 기록 없음 */
      if (s.capitalAuto == null) s.capitalAuto = false;
      if (s.surrenderAsk == null) s.surrenderAsk = null;
      s.prisoners = s.prisoners || [];   // v5.11 — 억류 포로
      s.codex = s.codex || { g: {}, t: {} };   // v5.16 — 도감
      s.captured = s.captured || [];     // v5.11 — 적에게 사로잡힌 아군
      if (s.pendingMarch == null) s.pendingMarch = null;
      /* v5.28 — 같은 달 도착 대기열: 없는 저장은 빈 배열, 사라진 행군은 걸러 낸다 */
      s.marchQueue = (s.marchQueue || []).filter((q) => q && q.marchId && (s.marches || []).some((m) => m.id === q.marchId));
      /* v5.66 — 이미 도착한(m.left ≤ 0) 부대가 대기열에서 빠져 영영 멈춰 서는 일이 없게
         (전투 중 이탈·재접속) 도착 사건으로 되살린다. 도착 창이 이미 떠 있으면
         성하 야전 경과 문구는 그대로 둔다. */
      (s.marches || []).forEach((m) => {
        if ((m.left || 0) > 0) return;
        if (!s.pendingMarch) m.fieldSeen = false;
        marchQueuePush(s, 'arrive', m.id);
      });
      (s.heroes || []).forEach((h) => { if (!s.marches.some((m) => m.id === h.marchId)) h.marchId = null; });
      /* v5.9 — 저장을 다시 열면 전투가 없으므로, 지원군은 원래 성으로 돌려보낸다 */
      if (s.reinforce) {
        const r = s.reinforce;
        const home = s.cities && s.cities[r.from];
        const back = (r.units || []).reduce((a, u) => a + (u.troops || 0), 0);
        if (home) home.troops = Math.min(cityCap(home), Math.round(home.troops || 0) + back);
        s.reinforce = null;
      }
      (s.heroes || []).forEach((h) => { delete h.rfgTo; });
      /* v5.27 — 전투 중에 앱을 닫거나 새로고침했으면 그 전투는 저장되지 않는다.
         출진해 둔 병력이 그대로 사라지지 않게 출발 성으로 돌려보내고 알린다. */
      s.battleRecover = null;
      if (s.battleInProgress) {
        const bi = s.battleInProgress;
        /* v5.40 — 요격전 도중 앱을 닫으면 그 요격전이 사라졌다.
           행군이 아직 살아 있으면(요격전) 병력은 행군 안에 그대로 있으니
           출발 성으로 돌려보내지 않고, 요격 사건을 다시 예약한다. */
        const lm = bi.marchId ? (s.marches || []).find((m) => m.id === bi.marchId) : null;
        if (lm) {
          if (bi.intercept) {
            if (!lm.raiders && bi.raiders) lm.raiders = bi.raiders;
            if (!lm.interceptType && bi.type) lm.interceptType = bi.type;
            s.battleRecover = { resume: 'intercept', city: lm.origin, target: lm.target, troops: 0 };
            /* 이미 같은 행군의 요격 사건이 대기 중이면 큐에 또 넣지 않는다 */
            const dupPending = s.pendingMarch && s.pendingMarch.marchId === lm.id;
            if (!dupPending) marchQueuePush(s, 'intercept', lm.id);
          } else {
            marchQueuePush(s, 'arrive', lm.id);
            s.battleRecover = { resume: 'march', city: lm.origin, target: lm.target, troops: 0 };
          }
        } else {
          /* v5.31 — 출발 성이 이미 함락됐으면 가장 가까운 아군 성으로 복귀한다.
             v5.40 — 여기서는 아직 SK.state가 이전 판(또는 null)이라 PF()를 쓰면 세력을 놓친다.
             저장 직전 상태(s)의 playerFaction으로 직접 찾는다. */
          let hid = (s.cities[bi.origin] && s.cities[bi.origin].owner === s.playerFaction) ? bi.origin : null;
          if (!hid) {
            const from = SK.CITY[bi.origin];
            let best = null;
            SK.CITY_LIST.forEach((c) => {
              const cs = s.cities[c.id];
              if (!cs || cs.owner !== s.playerFaction) return;
              const d = from ? Math.hypot((from.u - c.u) * 2000, (from.v - c.v) * 1333) : 0;
              if (!best || d < best.d) best = { id: c.id, d: d };
            });
            hid = best ? best.id : null;
          }
          const home = hid && s.cities ? s.cities[hid] : null;
          if (home && home.owner === s.playerFaction && bi.troops > 0) {
            /* v5.97 — 전투 스냅샷이 남아 있으면 병력을 바로 돌려보내지 않고
               [이어하기 / 자동 결산 / 병력 회수]를 고르게 한다. 고르지 않으면
               기존처럼 병력을 돌려보낸다(안전 장치 유지). */
            const snap = (window.SKBattle && SK.battleSnap) ? SK.battleSnap() : null;
            if (snap && snap.opts && snap.opts.targetId === bi.targetId) {
              pendingBattleSnap = { snap: snap, homeId: hid, troops: Math.round(bi.troops), from: bi.origin };
            } else {
              home.troops = Math.min(cityCap(home), Math.round((home.troops || 0) + bi.troops));
              s.battleRecover = { city: hid, troops: Math.round(bi.troops), from: bi.origin };
            }
          }
        }
        s.battleInProgress = null;
      }
      SK.state = s;
      /* v5.82 — 저장을 열어도 중복 장수(같은 genId·같은 이름)는 1명만 남긴다 */
      try { const dup = dedupeHeroes(s); if (dup) console.info('[v5.82] 중복 장수', dup, '명 정리'); } catch (e) { /* ignore */ }
      /* v5.28 — 옛 저장에 남은 0성 유령 세력을 정리 */
      try { pruneLandlessFactions(s); } catch (e) { /* ignore */ }
      /* v5.28 — 저장을 열었을 때 도착 대기열만 남아 있으면 첫 사건을 올린다 */
      if (!s.pendingMarch && s.marchQueue && s.marchQueue.length) promoteMarchQueue(s);
      /* v5.33 — 군주가 있는 성을 본성으로 맞춰 둔다 */
      try { syncPlayerCapital(s); } catch (e) { /* ignore */ }
      // v4.2 인재 분포 — 한국/중국 인재를 갈라 다시 놓는다
      if (s.talentsVersion !== 3 && SK.GENERALS.length) {
        s.talentsVersion = 3;
        SK.CITY_LIST.forEach((c) => { const cs = s.cities[c.id]; if (cs) cs.talents = []; });
        try { seedTalents(s); } catch (e) { /* ignore */ }
      }
      return true;
    } catch (e) { return false; }
  };
  SK.hasSave = function () { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } };

  /* ══════════════════════════════════════════════════════════════
     v5.11 — 수동 세이브 5슬롯 (+ 자동 저장 1)
     각 슬롯에 군주 초상·세력명·연월·거점 수·저장 시각을 보여 준다.
     ══════════════════════════════════════════════════════════════ */
  const SLOT_KEY = (i) => `samgukji-jojo-slot-${i}`;
  const SLOT_COUNT = 5;
  SK.SLOT_COUNT = SLOT_COUNT;
  function slotInfo(i) {
    try {
      const raw = localStorage.getItem(SLOT_KEY(i));
      if (!raw) return null;
      const box = JSON.parse(raw);
      if (!box || !box.state) return null;
      return box.meta || {};
    } catch (e) { return null; }
  }
  SK.slotInfo = slotInfo;
  SK.autoSlotInfo = function () {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      const f = (s.factions || {})[s.playerFaction] || {};
      const owned = SK.CITY_LIST.filter((c) => s.cities && s.cities[c.id] && s.cities[c.id].owner === s.playerFaction).length;
      const lordG = f.lord ? SK.GEN_BY_NAME[f.lord] : null;
      return { faction: f.name || '', lord: f.lord || '', date: SK.dateLabel(s.eraYear || 190, s.month || 0, s), cities: owned,
        round: Math.max(1, Math.round(Number(s.round) || 1)),
        portrait: lordG ? SK.genPortrait(lordG) : 'caocao', tier: SK.tierOfPerson(lordG), savedAt: '자동 저장' };
    } catch (e) { return null; }
  };
  function metaOf(s) {
    const f = (s.factions || {})[s.playerFaction] || {};
    const owned = SK.CITY_LIST.filter((c) => s.cities && s.cities[c.id] && s.cities[c.id].owner === s.playerFaction).length;
    const lordG = f.lord ? SK.GEN_BY_NAME[f.lord] : null;
    return { faction: f.name || '세력', lord: f.lord || '', color: f.color || '#8a6a2c',
      portrait: lordG ? SK.genPortrait(lordG) : 'caocao', tier: SK.tierOfPerson(lordG),
      date: SK.dateLabel(s.eraYear || 190, s.month || 0, s), cities: owned,
      round: Math.max(1, Math.round(Number(s.round) || 1)),
      savedAt: new Date().toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) };
  }
  SK.saveTo = function (i) {
    if (!SK.state) return false;
    try { localStorage.setItem(SLOT_KEY(i), JSON.stringify({ meta: metaOf(SK.state), state: SK.state })); return true; } catch (e) { return false; }
  };
  SK.loadFrom = function (i) {
    try {
      const raw = localStorage.getItem(SLOT_KEY(i));
      if (!raw) return false;
      localStorage.setItem(SAVE_KEY, JSON.stringify(JSON.parse(raw).state));
      return SK.load();
    } catch (e) { return false; }
  };
  SK.deleteSlot = function (i) { try { localStorage.removeItem(SLOT_KEY(i)); return true; } catch (e) { return false; } };

  /* ══════════════════════════════════════════════════════════════
     v6.12 — 세이브 슬롯 유료화 (사용자 확정)
     · 1번 슬롯만 기본 무료, 2~5번은 슬롯당 1,900원 유료 해금
     · 상품 ID는 save_slot_2 ~ save_slot_5 (js/dlc.js GOODS · Billing에 등록)
     · 이미 저장이 들어 있는 슬롯은 결제 여부와 무관하게 불러오기·표시 가능(기존 유저 호환)
     ══════════════════════════════════════════════════════════════ */
  const SAVE_SLOT_PRICE = 1900;
  SK.SAVE_SLOT_PRICE = SAVE_SLOT_PRICE;
  function slotProductId(i) { return 'save_slot_' + i; }
  SK.slotProductId = slotProductId;
  function slotPurchased(i) {
    if (Number(i) <= 1) return true;
    try { return !!(window.SK && SK.DLC && SK.DLC.hasPass && SK.DLC.hasPass(slotProductId(i))); } catch (e) { return false; }
  }
  /* 저장이 이미 있는 슬롯은 잠그지 않는다 (기존 유저가 자기 세이브를 못 여는 일 방지) */
  function slotUnlocked(i) { return slotPurchased(i) || !!slotInfo(i); }
  SK.slotUnlocked = slotUnlocked;
  function unlockSaveSlot(i) {
    const pid = slotProductId(i);
    if (!window.SK || !SK.DLC) { SK.toast('상점 데이터를 아직 불러오지 못했습니다 — 잠시 뒤 다시 시도하세요.'); return false; }
    const ok = SK.DLC.grantGoods ? SK.DLC.grantGoods(pid) : false;
    if (ok) { SK.toast(`슬롯 ${i} 해금 — 이제 이 슬롯에 저장할 수 있습니다.`); }
    return ok;
  }
  SK.unlockSaveSlot = unlockSaveSlot;
  /* 슬롯 해금 구매/안내 (웹에서는 테스트 해금) */
  function buySaveSlot(i) {
    const pid = slotProductId(i);
    const price = SAVE_SLOT_PRICE.toLocaleString('ko-KR');
    const testable = !!(window.SK && SK.DLC && SK.DLC.isOpen && SK.DLC.isOpen());
    const r = (window.SK && SK.DlcBilling) ? SK.DlcBilling.purchase(pid) : 'unavailable';
    if (r === 'already') { unlockSaveSlot(i); return; }
    if (r === 'pending') return;
    SK.modal({
      kicker: `세이브 슬롯 ${i}`, title: `슬롯 ${i} 해금 — ${price}원`,
      body: `<div class="ss-buy-note">
        <p class="modal-p">세이브 슬롯 5개 중 <b>1번은 무료</b>이고, <b>2~5번은 슬롯당 ${price}원</b>입니다.
        한 번 사면 그 계정에서 <b>영구히</b> 같은 슬롯을 쓸 수 있습니다.</p>
        <ul class="ss-buy-list">
          <li>슬롯 ${i} — ${price}원 (상품 ID <code>${pid}</code>)</li>
          <li>결제는 앱(안드로이드)의 Google Play 결제로 열립니다.</li>
          ${testable ? '<li>지금은 테스트 모드입니다 — 아래 [테스트 해금]으로 바로 확인할 수 있습니다.</li>' : ''}
        </ul>
        ${slotInfo(i) ? `<p class="modal-sub">이 슬롯에는 이미 저장이 있어 <b>지금도 불러올 수 있습니다</b>. 해금은 새로 저장할 때 필요합니다.</p>` : ''}
      </div>`,
      actions: [
        { label: '닫기' },
        testable ? { label: '테스트 해금', primary: true, onClick: () => { unlockSaveSlot(i); setTimeout(() => SK.openSaveSlots('save'), 160); } } : null,
      ].filter(Boolean),
    });
  }
  SK.buySaveSlot = buySaveSlot;

  function slotRow(label, info, idx, isAuto) {
    const has = !!info;
    const locked = !isAuto && !has && !slotUnlocked(idx);
    if (locked) {
      return `<div class="save-slot locked">
        <span class="ss-no">${label}</span>
        <span class="ss-pt empty lock">🔒</span>
        <div class="ss-main"><b>잠긴 슬롯</b><span>슬롯당 ${SAVE_SLOT_PRICE.toLocaleString('ko-KR')}원 · 1번 슬롯은 무료</span><em>구매하면 이 계정에서 영구히 쓸 수 있습니다</em></div>
        <div class="ss-btns"><button class="ss-buy" data-buy="${idx}" title="슬롯 해금">${SAVE_SLOT_PRICE.toLocaleString('ko-KR')}원 해금</button></div>
      </div>`;
    }
    return `<div class="save-slot ${has ? 'on' : ''} ${isAuto ? 'auto' : ''}">
      <span class="ss-no">${label}</span>
      ${has ? `<img class="ss-pt ${SK.tcls(info.tier || SK.tierOfPerson(info.lord))}" src="${SK.ptSrc(info.portrait || 'caocao')}" alt="">` : '<span class="ss-pt empty">＋</span>'}
      <div class="ss-main">${has
        ? `<b>${info.faction || '세력'}${info.lord ? ` · ${info.lord}` : ''}</b><span>${info.date} · 거점 ${info.cities}곳${info.round > 1 ? ` · <em class="ss-round">${info.round}회차</em>` : ''}</span><em>${info.savedAt}</em>`
        : `<b>빈 슬롯</b><span>${idx > 1 && slotPurchased(idx) ? '해금됨 — 저장할 수 있습니다' : '저장하면 여기에 군주와 연월이 표시됩니다'}</span>`}</div>
      <div class="ss-btns">
        ${!isAuto ? `<button class="ss-save" data-save="${idx}" title="저장">저장</button>` : ''}
        ${has ? `<button class="ss-load" data-load="${idx}" data-auto="${isAuto ? 1 : 0}" title="불러오기">불러오기</button>` : ''}
        ${has ? `<button class="ss-del" data-del="${idx}" data-auto="${isAuto ? 1 : 0}" title="삭제">삭제</button>` : ''}
        ${(!isAuto && idx > 1 && !slotPurchased(idx) && has) ? `<button class="ss-buy" data-buy="${idx}" title="이 슬롯 해금">해금</button>` : ''}
      </div>
    </div>`;
  }

  SK.openSaveSlots = function (mode) {
    const auto = SK.autoSlotInfo();
    const ownN = [2, 3, 4, 5].filter((i) => slotPurchased(i)).length;
    const body = `<div class="save-wrap">
      <p class="talent-note">수동 슬롯 5개와 자동 저장 1개를 따로 둡니다. <b>1번 슬롯은 무료</b>, <b>2~5번은 슬롯당 ${SAVE_SLOT_PRICE.toLocaleString('ko-KR')}원</b>(영구)입니다 — 지금 해금한 유료 슬롯 <b>${ownN}/4</b>.</p>
      ${[1, 2, 3, 4, 5].map((i) => slotRow(`슬롯 ${i}`, slotInfo(i), i, false)).join('')}
      ${slotRow('자동', auto, 0, true)}
    </div>`;
    const m = SK.modal({ kicker: '세이브 · 불러오기', title: mode === 'load' ? '어느 저장으로 돌아갈까' : '세이브 슬롯', body, wide: true, actions: [{ label: '닫기' }] });
    m.el.querySelectorAll('[data-buy]').forEach((b) => {
      b.onclick = () => buySaveSlot(Number(b.dataset.buy));
    });
    m.el.querySelectorAll('[data-save]').forEach((b) => {
      b.onclick = () => {
        if (!SK.state) { SK.toast('게임을 시작한 뒤 저장할 수 있습니다.'); return; }
        const i = Number(b.dataset.save);
        if (!slotUnlocked(i)) { buySaveSlot(i); return; }
        const info = slotInfo(i);
        const doSave = () => { SK.saveTo(i); SK.sfx.play('ui'); m.close(); SK.toast(`슬롯 ${i}에 저장했습니다.`); setTimeout(() => SK.openSaveSlots('save'), 120); };
        if (info) SK.modal({ title: `슬롯 ${i} 덮어쓰기`, body: `<p class="modal-p">${info.faction} · ${info.date} 저장을 덮어쓸까요?</p>`, actions: [{ label: '취소' }, { label: '덮어쓰기', primary: true, onClick: doSave }] });
        else doSave();
      };
    });
    m.el.querySelectorAll('[data-load]').forEach((b) => {
      b.onclick = () => {
        const i = Number(b.dataset.load), isAuto = b.dataset.auto === '1';
        const go = () => {
          const ok = isAuto ? SK.load() : SK.loadFrom(i);
          if (!ok) { SK.toast('불러오지 못했습니다.'); return; }
          m.close();
          SK.startGame(false);
          SK.toast('저장을 불러왔습니다.');
        };
        SK.modal({ title: '불러오기', body: '<p class="modal-p">지금 진행 중인 내용은 사라집니다. 불러올까요?</p>', actions: [{ label: '취소' }, { label: '불러오기', primary: true, onClick: go }] });
      };
    });
    m.el.querySelectorAll('[data-del]').forEach((b) => {
      b.onclick = () => {
        const i = Number(b.dataset.del), isAuto = b.dataset.auto === '1';
        /* v5.41 — [저장]·[불러오기]처럼 삭제도 확인 창을 거친다.
           바로 옆의 작은 빨간 칩이라 손가락이 미끄러지면 그 달까지의 진행이 통째로 날아갔다. */
        const label = isAuto ? '자동 저장' : `슬롯 ${i}`;
        const doDel = () => {
          if (isAuto) { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } }
          else SK.deleteSlot(i);
          m.close(); SK.toast('저장을 지웠습니다.'); setTimeout(() => SK.openSaveSlots(mode), 120);
        };
        const info = isAuto ? SK.autoSlotInfo() : slotInfo(i);
        SK.modal({
          kicker: '세이브 삭제',
          title: `${label} 삭제`,
          body: `<p class="modal-p">이 슬롯의 저장 데이터를 삭제할까요?<br><b>${info ? `${info.faction || '세력'}${info.lord ? ` · ${info.lord}` : ''} · ${info.date}` : label}</b><br>되돌릴 수 없습니다.</p>`,
          actions: [{ label: '취소' }, { label: '지우기', primary: true, onClick: doDel }],
        });
      };
    });
  };

  /* ───────────── 알림 ───────────── */
  let toastTimer = null;
  SK.toast = function (msg) {
    const t = $('#toast');
    t.textContent = msg;
    /* v5.35 — 닫히는 중(.out)인 창은 '열린 창'으로 치지 않는다.
       예전에는 창을 닫고 바로 띄운 알림이 하단 명령줄을 덮었다. */
    t.classList.toggle('top', [...document.querySelectorAll('#modal-root .modal-layer')].some((l) => !l.classList.contains('out')));
    t.hidden = false;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.classList.remove('show'); setTimeout(() => (t.hidden = true), 260); }, 2400);
  };

  /* v5.23 — 열린 모달을 스택으로 관리한다. 안드로이드 뒤로가기(js/backguard.js)가
     '맨 위 모달만 닫기'를 하려면 어떤 모달이 열려 있고 닫을 수 있는지 알아야 한다. */
  /* v6.11 — 전장이 열려 있는지 (격자 전투·일기토·수성전·관전·자동결산) */
  SK.battleLive = function () {
    try {
      if (window.SKBattle && SKBattle.debug && SKBattle.debug.battle) return true;
      const ov = document.getElementById('battle-overlay');
      const scr = document.getElementById('screen-battle');
      if (ov && scr && !ov.hidden && (scr.classList.contains('active') || scr.classList.contains('spectating'))) return true;
    } catch (e) { /* ignore */ }
    return false;
  };
  /* v6.11 — 전투 중 보류한 월정산·사건·소식 창을 담는 큐 */
  SK.popupQueue = SK.popupQueue || [];
  /* 전투가 끝나고 다른 창도 없을 때 보류한 팝업을 하나 연다 */
  SK.flushPopups = function () {
    if (SK.battleLive()) return false;
    const now = Date.now();
    /* 이미 하나를 여는 중(200ms 지연)인데 다른 경로가 또 부르면 겹쳐 열리지 않게 */
    if (SK._flushBusy && now < SK._flushBusy) return true;
    if (document.querySelector('#modal-root .modal-layer')) return false;
    const item = SK.popupQueue.shift();
    if (!item) return false;
    SK._flushBusy = now + 900;
    setTimeout(() => {
      SK._flushBusy = 0;
      try {
        if (SK.battleLive()) { SK.popupQueue.unshift(item); return; }
        if (document.querySelector('#modal-root .modal-layer')) { SK.popupQueue.unshift(item); return; }
        if (typeof item.fn === 'function') item.fn();
        else SK.modal(item.opts);
      } catch (e) { /* ignore */ }
    }, 200);
    return true;
  };
  /* 창이 아닌 화면(멸망 속보 배너 등)도 전투가 끝난 뒤로 미룰 때 쓴다 */
  SK.queuePopup = function (fn) { if (typeof fn === 'function') SK.popupQueue.push({ fn: fn }); };
  SK.popupPending = function () { return SK.popupQueue.length; };

  /* ══════════════════════════════════════════════════════════════
     v6.14e — 헤드리스 [자동결산] 진행 표시
     · 6v6 공성전 자동결산은 3~24초 걸리는데 그동안 지도가 그대로 보였다.
       그때 [다음 달] 등을 누르면 SK.battleLive() 때문에 창이 popupQueue 에 밀려
       '버튼이 먹통'으로 느껴졌다(사용자 제보).
     · 결산이 도는 동안 지도 하단에 배너를 띄우고, 그때 눌러도 미뤄지는 버튼은
       즉시 토스트로 이유를 알린다. 결산이 끝나면 배너·표시가 스스로 풀린다.
     ══════════════════════════════════════════════════════════════ */
  let settleWatch = null;
  /* 전장 화면이 보이지 않는 자동결산(지도 위에서 도는 결산)인가
     · 화면 노출 판정은 screen-battle 의 'active' 클래스다. 관전·자동결산은
       'spectating' 클래스를 따로 붙이므로 그것으로 판정하면 안 된다. */
  function settleBusy() {
    try {
      const b = window.SKBattle && SKBattle.debug ? SKBattle.debug.battle : null;
      if (!b || b.over) return false;
      const map = document.getElementById('screen-map');
      if (!map || !map.classList.contains('active')) return false;
      const scr = document.getElementById('screen-battle');
      if (scr && scr.classList.contains('active')) return false;
      return true;
    } catch (e) { return false; }
  }
  SK.settleBusy = settleBusy;
  function paintSettleBar() {
    const on = settleBusy();
    const bar = document.getElementById('settle-bar');
    if (bar) bar.hidden = !on;
    const nm = document.getElementById('btn-next-month');
    if (nm) nm.classList.toggle('settling', on);
    if (on) { if (!settleWatch) settleWatch = setInterval(paintSettleBar, 350); }
    else if (settleWatch) { clearInterval(settleWatch); settleWatch = null; }
  }
  SK.paintSettleBar = paintSettleBar;
  /* 전투 엔진(battle.js)이 자동결산을 시작·종료할 때 부른다 */
  SK.settleBar = function (on) {
    if (!on) {
      const bar = document.getElementById('settle-bar');
      if (bar) bar.hidden = true;
      const nm = document.getElementById('btn-next-month');
      if (nm) nm.classList.remove('settling');
      if (settleWatch) { clearInterval(settleWatch); settleWatch = null; }
      return;
    }
    paintSettleBar();
  };
  /* 결산 중에는 지도 위 버튼이 '보류'되므로, 누른 즉시 이유를 알린다(무반응 오해 방지) */
  const SETTLE_LIVE_SEL = '#zoom-in, #zoom-out, #zoom-fit, #go-capital, #legend-toggle, #btn-pick-cancel';
  document.addEventListener('click', (e) => {
    if (!settleBusy()) return;
    const t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('#settle-bar')) return;
    const map = t.closest('#screen-map');
    if (!map) return;
    const hit = t.closest('button, .btn, .map-pill, .city-marker, [role="button"]');
    if (!hit || hit.closest(SETTLE_LIVE_SEL)) return;
    e.preventDefault();
    e.stopPropagation();
    SK.toast('⚔️ 자동 결산 중입니다 — 잠시만 기다려 주세요');
  }, true);
  SK.modalStack = SK.modalStack || [];
  SK.modal = function (opts) {
    if (opts && opts.delay) {
      const t = setTimeout(() => SK.modal(Object.assign({}, opts, { delay: 0 })), opts.delay);
      return { close() { clearTimeout(t); }, el: document.createElement('div') };
    }
    /* v6.11 — 전투 중에는 월정산·사건·소식 창이 전장 화면을 덮지 않게 큐에 보류한다.
       (전투 자체가 쓰는 창은 battleOk: true 로 곧바로 연다 — battle.js battleModal)
       전투가 끝나면 SK.flushPopups 가 차례로 다시 연다. */
    if (!opts.battleOk && SK.battleLive()) {
      const item = { opts: opts };
      SK.popupQueue.push(item);
      return {
        el: document.createElement('div'), queued: true,
        close() { const i = SK.popupQueue.indexOf(item); if (i >= 0) SK.popupQueue.splice(i, 1); },
      };
    }
    const root = $('#modal-root');
    const wrap = document.createElement('div');
    wrap.className = 'modal-layer';
    wrap.innerHTML = `
      <div class="modal ${opts.wide ? 'wide' : ''}">
        ${opts.kicker ? `<p class="modal-kicker">${opts.kicker}</p>` : ''}
        <h3>${opts.title || ''}</h3>
        <div class="modal-body">${opts.body || ''}</div>
        <div class="modal-actions"></div>
      </div>`;
    const actions = wrap.querySelector('.modal-actions');
    /* v6.8a — 스크롤 힌트: 본문이 길어 아래가 가려졌을 때 그라데이션·화살표로 알린다.
       (월정산처럼 긴 창에서 중요한 사건 요약이 화면 밖에 있는 걸 모르고 닫던 문제) */
    if (opts.scrollHint) {
      const hint = document.createElement('div');
      hint.className = 'modal-scroll-hint';
      hint.innerHTML = '<span>아래로 더 보기</span><b>⌄</b>';
      wrap.querySelector('.modal').insertBefore(hint, actions);
      const sync = () => {
        const b = wrap.querySelector('.modal-body');
        if (!b) return;
        const more = b.scrollHeight - b.scrollTop - b.clientHeight > 12;
        hint.classList.toggle('off', !more);
      };
      const b0 = wrap.querySelector('.modal-body');
      if (b0) b0.addEventListener('scroll', sync, { passive: true });
      requestAnimationFrame(sync);
      setTimeout(sync, 280);
      setTimeout(sync, 900);
    }
    (opts.actions || [{ label: '닫기' }]).forEach((a) => {
      const b = document.createElement('button');
      b.className = 'btn ' + (a.primary ? 'btn-primary' : a.ghost ? 'btn-ghost' : 'btn-paper');
      b.textContent = a.label;
      b.onclick = () => {
        if (!a.keepOpen) close();
        if (a.onClick) a.onClick();
      };
      actions.appendChild(b);
    });
    let closed = false;
    function close() {
      if (closed) return;
      closed = true;
      const i = SK.modalStack.indexOf(layer);
      if (i >= 0) SK.modalStack.splice(i, 1);
      wrap.classList.add('out');
      setTimeout(() => wrap.remove(), 220);
      /* v5.28 — 창을 닫은 뒤에도 기다리던 도착·침공 사건이 있으면 이어서 연다
         (포로 처리처럼 시간이 걸리는 창을 오래 열어 두어도 사건이 굳지 않게) */
      setTimeout(() => {
        if (document.querySelector('#modal-root .modal-layer')) return;
        /* v6.11 — 전투 중 보류해 둔 팝업이 있으면 그것을 먼저 연다 */
        if (SK.flushPopups && SK.flushPopups()) return;
        if (SK.chainPendingEvents) SK.chainPendingEvents();
      }, 380);
    }
    const layer = { el: wrap, dismissible: opts.dismissible !== false, close };
    SK.modalStack.push(layer);
    wrap.addEventListener('click', (e) => { if (e.target === wrap && opts.dismissible !== false) close(); });
    root.appendChild(wrap);
    requestAnimationFrame(() => wrap.classList.add('in'));
    return { close, el: wrap };
  };

  /* ───────────── 화면 전환 ───────────── */
  /* v6.15 — 열전 《엄백호전》 대기실(screen-story)도 같은 화면 전환 목록에 둔다 */
  const SCREENS = ['screen-title', 'screen-scenario', 'screen-faction', 'screen-expedition', 'screen-story', 'screen-map', 'screen-city', 'screen-battle'];
  let lastTheme = null;
  function bgm(theme) {
    if (!window.JojoBGM) return;
    /* v5.9 — 전투 화면은 battle.js가 JojoBGM을 직접 부르므로, 실제 재생 중인 곡과 견준다
       (그러지 않으면 전투를 마치고 지도로 돌아와도 전장 음악이 그대로 남는다) */
    const cur = window.JojoBGM.debug && window.JojoBGM.debug.current;
    if (cur != null ? cur === theme : lastTheme === theme) return;
    lastTheme = theme;
    try { JojoBGM.play(theme); } catch (e) { /* ignore */ }
  }
  SK.bgm = bgm;

  /* v5.25 — 표지 아래 수치를 실제 데이터에서 다시 채운다 (장수 623 → 697처럼 낡지 않게) */
  function refreshTitleFoot() {
    const el = document.querySelector('.title-foot');
    if (!el) return;
    const n = (SK.GENERALS || []).length, c = (SK.CITY_LIST || []).length, k = Object.keys(SK.CLASSES || {}).length;
    if (!n || !c || !k) return;
    el.textContent = `${c}개 거점 · ${k}개 병과 · ${n}명 장수 · 최대 32×32 대형 전장`;
  }
  SK.refreshTitleFoot = refreshTitleFoot;

  /* v5.25 — 달이 바뀐 뒤 꼭 열려야 할 사건(행군 도착·요격·적 침공)이 모달에 가려
     영영 안 뜨는 일이 없도록 몇 초 동안 다시 확인한다. */
  let pendingWatch = null;
  /* v5.97 — 전투 중 이탈: 복구 스냅샷이 있으면 다음 실행에서 선택지를 띄운다 */
  let pendingBattleSnap = null;
  function armPendingWatch() {
    if (pendingWatch) clearTimeout(pendingWatch);
    let left = 10;
    const tick = () => {
      pendingWatch = null;
      const s = SK.state;
      if (!s || s.over) return;
      /* v5.28 — 전투 중에는 다음 사건을 열지 않는다 (전투가 끝나면 closeBattle이 다시 무장한다) */
      const btl = document.getElementById('battle-overlay');
      if ((window.SKBattle && SKBattle.debug && SKBattle.debug.battle)
        || (document.querySelector('#screen-battle.active') && btl && !btl.hidden)) return;
      if (document.querySelector('#modal-root .modal-layer')) {
        if (left-- > 0) pendingWatch = setTimeout(tick, 700);
        return;
      }
      /* v6.11 — 전투 중에 미뤄 둔 팝업(월정산·사건·소식)을 먼저 열고 다음 차례를 기다린다 */
      if (SK.flushPopups && SK.flushPopups()) return;
      /* v5.47 — 내 공격 도착이 적 침공보다 먼저 열린다 (침공은 도착 사건이 다른 뒤에 이어진다)
         v5.28 — 같은 달 도착 대기열이 남아 있으면 다음 사건을 올린다 */
      if (SK.promoteMarchQueue && SK.promoteMarchQueue(s)) { if (left-- > 0) pendingWatch = setTimeout(tick, 220); return; }
      if (s.pendingMarch) { if (SK.openPendingMarch) SK.openPendingMarch(); return; }
      /* v5.29 — 같은 달에 여러 성이 침공받으면 침공 대기열도 이어서 연다 */
      if (SK.promoteInvasionQueue && SK.promoteInvasionQueue(s)) { if (left-- > 0) pendingWatch = setTimeout(tick, 220); return; }
      if (s.pendingInvasion) { if (SK.openPendingInvasion) SK.openPendingInvasion(); return; }
      if (left-- > 0) pendingWatch = setTimeout(tick, 700);
    };
    pendingWatch = setTimeout(tick, 900);
  }
  SK.armPendingWatch = armPendingWatch;
  SK.show = function (id) {
    SCREENS.forEach((s) => $('#' + s).classList.toggle('active', s === id));
    /* v5.46 — 성 화면으로 넘어왔으면(어떤 경로든) 1년차 1월 첫 진입 입문서를 검사한다 */
    if (id === 'screen-city' && SK.maybeAutoIntro) SK.maybeAutoIntro();
  };
  let endingPreviewed = false;   // v6.10 — ?ending=1 미리보기 1회
  SK.showMap = function () {
    SK.show('screen-map');
    bgm('map');
    /* v5.11 — 지도 HUD는 마지막으로 열었던 성의 금고를 기준으로 보여 준다 */
    if (SK.state && SK.state.lastCity && SK.state.cities[SK.state.lastCity] && SK.state.cities[SK.state.lastCity].owner === PF()) {
      SK.state.purseCity = SK.state.lastCity;
    }
    SK.refreshHud();
    if (window.SKMap) { SKMap.init(); SKMap.refresh(); setTimeout(() => SKMap.relayout && SKMap.relayout(), 30); }
    /* v5.3 — 저장을 다시 열었을 때 남아 있는 행군·침공 사건을 이어서 보여 준다 */
    if (SK.state && (SK.state.pendingMarch || SK.state.pendingInvasion
      || (SK.state.invasionQueue || []).length)) armPendingWatch();
    /* v5.16 — 모든 거점을 손에 넣었으면 천하통일 엔딩으로 */
    if (SK.checkUnification) setTimeout(() => SK.checkUnification(), 620);
    /* v6.10 — 미리보기: 주소에 ?ending=1 을 붙이면 지도에 처음 들어올 때 엔딩 창을 한 번 띄운다.
       판정(s.unified)·저장은 건드리지 않는다 — 실제 통일은 80거점 판정으로만. */
    if (!endingPreviewed && SK.state && /[?&]ending=1(?:&|$)/.test(location.search)) {
      endingPreviewed = true;
      setTimeout(() => { try { if (SK.showUnification) SK.showUnification(); } catch (e) { /* ignore */ } }, 900);
    }
    /* v5.66 — 60성 이상 + 압도적 우세면 일괄 항복을 한 번 물어본다 */
    if (SK.maybeSurrenderOffer) setTimeout(() => SK.maybeSurrenderOffer(), 1400);
  };

  /* ══════════════════════════════════════════════════════════════
     v5.36 — 지도에서 대상 거점 고르기 (출진·정찰·외교·계략·전출·수송)
     목록 창 대신 지도를 열고, 고를 수 있는 성만 금빛으로 두드려 보이게 한다.
     고른 성은 그대로 onPick(id)으로 넘기고, 취소는 onCancel()로 돌려보낸다.
     안드로이드 뒤로가기도 취소로 받는다 (backguard.js).
     ══════════════════════════════════════════════════════════════ */
  let mapPickCfg = null;

  /* 배지에 들어가는 짧은 수 (3,400 → 3.4천 / 12,000 → 1.2만) */
  function shortNum(n) {
    const v = Math.round(Number(n) || 0);
    if (v >= 10000) return `${(v / 10000).toFixed(v % 10000 === 0 ? 0 : 1).replace(/\.0$/, '')}만`;
    if (v >= 1000) return `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1).replace(/\.0$/, '')}천`;
    return String(v);
  }

  function pickBarEls() {
    const bar = document.getElementById('map-pick-bar');
    if (!bar) return null;
    return {
      bar, kicker: bar.querySelector('.pk-kicker'), title: bar.querySelector('.pk-title'),
      hint: bar.querySelector('.pk-hint'), count: bar.querySelector('.pk-count'),
      cancel: bar.querySelector('.pk-cancel'),
    };
  }

  function endMapPick() {
    const cfg = mapPickCfg;
    mapPickCfg = null;
    const els = pickBarEls();
    if (els) {
      els.bar.hidden = true;
      const l = els.bar.querySelector('.pk-list');
      if (l) { l.hidden = true; l.innerHTML = ''; }
    }
    const scr = document.getElementById('screen-map');
    if (scr) scr.classList.remove('picking');
    if (window.SKMap && SKMap.setPick) { try { SKMap.setPick(null); } catch (e) { /* ignore */ } }
    return cfg;
  }

  function cancelMapPick() {
    const cfg = endMapPick();
    if (!cfg) return;
    if (SK.sfx) SK.sfx.play('ui');
    if (cfg.onCancel) { cfg.onCancel(); return; }
    if (cfg.fromScreen === 'screen-city' && cfg.origin && CITY[cfg.origin]) { SK.openCity(cfg.origin); return; }
    SK.showMap();
  }
  SK.cancelMapPick = cancelMapPick;
  SK.mapPickActive = () => !!mapPickCfg;
  SK.mapPickInfo = () => (mapPickCfg ? { ids: mapPickCfg.ids, origin: mapPickCfg.origin, title: mapPickCfg.title } : null);

  /* cfg: { kicker, title, hint, origin, ids, chips, block, onPick, onCancel } */
  /* ══════════════════════════════════════════════════════════════
     v5.58 — 계략·첩보 대상: '이웃 1칸'만 보던 것을 '내 성에서 3칸 이내'로 넓힌다
     (사용자: "계략은 주변국이 아니라 내 성에서 가까운 곳부터. 약 3칸까지")
     · 도로·바다 길을 따라 BFS로 몇 칸 걸리는지 세고, 가까운 순으로 돌려준다
     · 같은 칸 수면 성 이름 순으로 안정 정렬 (매달 순서가 흔들리지 않게)
     ══════════════════════════════════════════════════════════════ */
  const SCHEME_HOPS = 3;
  function cityHops(fromId, maxHop) {
    const out = {};
    if (!fromId) return out;
    const seen = {};
    seen[fromId] = 0;
    let frontier = [fromId];
    for (let d = 1; d <= (maxHop || SCHEME_HOPS); d++) {
      const next = [];
      frontier.forEach((id) => {
        (SK.allNeighbors(id) || []).forEach((n) => {
          if (seen[n] != null) return;
          seen[n] = d;
          out[n] = d;
          next.push(n);
        });
      });
      frontier = next;
      if (!frontier.length) break;
    }
    return out;
  }
  SK.cityHops = cityHops;
  /* cfg: { kinds: ['enemy'|'hostile'|'any'], maxHop } */
  function citiesWithinHops(fromId, opts) {
    const o = opts || {};
    const s = SK.state;
    const hops = cityHops(fromId, o.maxHop || SCHEME_HOPS);
    const list = Object.keys(hops).filter((id) => {
      const st = s && s.cities ? s.cities[id] : null;
      if (!st || !CITY[id]) return false;
      if (SK.isSealed && SK.isSealed(id)) return false;      // v6.14 — 봉인된 땅은 후보가 아니다
      const mine = st.owner === PF();
      if (o.skipMine !== false && mine) return false;
      if (o.enemyOnly && (mine || st.owner === 'neutral')) return false;
      return true;
    }).map((id) => ({ id: id, hop: hops[id], name: CITY[id].name }));
    list.sort((a, b) => (a.hop - b.hop) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    return list;
  }
  SK.citiesWithinHops = citiesWithinHops;

  function pickCityOnMap(cfg) {
    if (!window.SKMap || !SKMap.setPick) { SK.toast('지도를 열 수 없습니다.'); return false; }
    const s = SK.state;
    const ids = (cfg.ids || []).filter((id) => id && CITY[id] && s.cities[id]);
    if (!ids.length) return false;
    endMapPick();
    mapPickCfg = Object.assign({}, cfg, { ids, origin: cfg.origin || null });
    mapPickCfg.fromScreen = (document.querySelector('.screen.active') || {}).id || '';
    const els = pickBarEls();
    /* 지도를 먼저 띄운 뒤 선택 모드를 건다 (지도가 그려진 다음에야 배율·중심을 맞출 수 있다) */
    SK.showMap();
    if (els) {
      els.kicker.textContent = cfg.kicker || '지도에서 고르기';
      els.title.textContent = cfg.title || '지도를 눌러 고르세요';
      els.hint.innerHTML = cfg.hint || '';
      els.count.textContent = `고를 수 있는 성 ${ids.length}곳`;
      els.bar.hidden = false;
      els.cancel.onclick = (e) => { e.stopPropagation(); cancelMapPick(); };
      /* v6.8a — 지도 위 20px 배지를 직접 찍지 않아도 고를 수 있게, 고를 수 있는 성을
         시트 안의 카드 목록으로도 보여 준다 (cfg.items 가 있을 때만). */
      let listEl = els.bar.querySelector('.pk-list');
      if (!listEl) {
        listEl = document.createElement('div');
        listEl.className = 'pk-list';
        const foot = els.bar.querySelector('.pk-foot');
        if (foot) els.bar.insertBefore(listEl, foot); else els.bar.appendChild(listEl);
      }
      const items = (cfg.items || []).filter((it) => it && it.id && ids.indexOf(it.id) >= 0);
      if (items.length) {
        const onPickCard = cfg.onPick;
        listEl.hidden = false;
        listEl.innerHTML = items.map((it) => `<button type="button" class="pk-card${it.hot ? ' hot' : ''}" data-id="${it.id}">
          <b>${it.name}</b>${it.chip ? `<em>${it.chip}</em>` : ''}<span>${it.sub || ''}</span></button>`).join('');
        listEl.querySelectorAll('.pk-card').forEach((b) => {
          b.onclick = (e) => {
            e.stopPropagation();
            const id = b.dataset.id;
            if (SK.sfx) SK.sfx.play('ui');
            endMapPick();
            if (onPickCard) onPickCard(id);
          };
        });
      } else {
        listEl.hidden = true;
        listEl.innerHTML = '';
      }
    }
    const scr = document.getElementById('screen-map');
    if (scr) scr.classList.add('picking');
    SKMap.setPick({
      ids, origin: mapPickCfg.origin, chips: cfg.chips || {},
      block: cfg.block || '지금은 고를 수 없는 거점입니다.',
      onPick: (id) => {
        const c = mapPickCfg;
        endMapPick();
        if (c && c.onPick) c.onPick(id);
      },
    });
    return true;
  }
  SK.pickCityOnMap = pickCityOnMap;

  /* ───────────── 499 장수 로드 ───────────── */
  async function loadTreasures() {
    if (SK.TREASURES.length) return true;
    try {
      const res = await fetch('data/treasures.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      SK.setTreasures(await res.json());
      return true;
    } catch (e) { console.warn('보물 데이터를 불러오지 못했습니다.', e); return false; }
  }
  SK.loadTreasures = loadTreasures;

  async function loadScenarios() {
    if (SK.HIST.length) return true;
    try {
      const res = await fetch('data/historical_scenarios.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      SK.setHistorical(await res.json());
      return true;
    } catch (e) { console.warn('시나리오를 불러오지 못했습니다.', e); return false; }
  }
  SK.loadScenarios = loadScenarios;

  /* v6.14 — 한국 패키지 캠페인(한반도 스타팅). data/korea_campaign.json 한 장이
     시나리오 형식(factions 배열)을 그대로 들고 있어 resolveScenario 가 그대로 읽는다.
     SK.HIST 뒤에 붙여 histById(914) 로 저장된 판의 연표를 다시 찾을 수 있게 한다. */
  async function loadKoreaCampaign() {
    if (SK.KOREA_CAMPAIGN) return true;
    try {
      const res = await fetch('data/korea_campaign.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const j = await res.json();
      SK.KOREA_CAMPAIGN = j;
      if (!SK.HIST.some((sc) => Number(sc.id) === Number(j.id))) SK.HIST.push(j);
      return true;
    } catch (e) {
      console.warn('한국 패키지 캠페인 데이터를 불러오지 못했습니다.', e);
      return false;
    }
  }
  SK.loadKoreaCampaign = loadKoreaCampaign;

  async function loadCities() {
    if (SK.CITY_LIST.length) return true;
    try {
      const res = await fetch('data/cities.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      SK.setCities(await res.json());
      return true;
    } catch (e) { console.warn('거점 데이터를 불러오지 못했습니다.', e); return false; }
  }
  SK.loadCities = loadCities;

  async function loadEvents() {
    if (SK.EVENTS.length) return true;
    try {
      const res = await fetch('data/events.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      SK.setEvents(await res.json());
      return true;
    } catch (e) { console.warn('이벤트 데이터를 불러오지 못했습니다.', e); return false; }
  }
  SK.loadEvents = loadEvents;

  async function loadClasses() {
    if (SK._classesLoaded) return true;
    try {
      const res = await fetch('data/classes.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      SK.applyClassData(await res.json());
      SK._classesLoaded = true;
      return true;
    } catch (e) { console.warn('병과 데이터를 불러오지 못했습니다.', e); return false; }
  }
  SK.loadClasses = loadClasses;

  async function loadTopArt() {
    if (Object.keys(SK.ART).length) return true;
    try {
      const res = await fetch('data/top100_art_manifest.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      SK.setTopArt(await res.json());
      /* v5.8 — 새로 그린 A급 18인·한국 12인의 초상/SD를 위에 얹는다 */
      try {
        const r2 = await fetch('data/v58_art_manifest.json', { cache: 'no-cache' });
        if (r2.ok) SK.addTopArt(await r2.json());
      } catch (e2) { console.warn('v5.8 신규 일러스트 목록을 불러오지 못했습니다.', e2); }
      /* v5.23 — 한국 재야 풀 20인 전용 초상(5×4 시트를 256×256으로 잘라 넣은 것) */
      try {
        const r3 = await fetch('data/korea_v523_art.json', { cache: 'no-cache' });
        if (r3.ok) SK.addTopArt(await r3.json());
      } catch (e3) { console.warn('v5.23 한국 초상 목록을 불러오지 못했습니다.', e3); }
      /* v5.42 — 18장 통합 시트에서 잘라 낸 A급 이하 SD 228명 (assets/units/unified) */
      try {
        const r4 = await fetch('data/a_rank_units_manifest.json', { cache: 'no-cache' });
        if (r4.ok) SK.addTopArt(await r4.json());
      } catch (e4) { console.warn('v5.42 통합 SD 목록을 불러오지 못했습니다.', e4); }
      /* v5.76 — 새 A급 17인 초상(5×4 시트에서 잘라 낸 투명 WebP). 위 목록보다 나중에 얹어 이 그림이 이긴다. */
      try {
        const r5 = await fetch('data/v576_art_manifest.json', { cache: 'no-cache' });
        if (r5.ok) SK.addTopArt(await r5.json());
      } catch (e5) { console.warn('v5.76 A급 17인 초상 목록을 불러오지 못했습니다.', e5); }
      /* v5.79 — 새 초상 시트 11장에서 잘라 낸 179명(S 99 + A 80). 맨 마지막에 얹어 이 그림이 이긴다. */
      try {
        const r6 = await fetch('data/v579_art_manifest.json', { cache: 'no-cache' });
        if (r6.ok) SK.addTopArt(await r6.json());
      } catch (e6) { console.warn('v5.79 179명 초상 목록을 불러오지 못했습니다.', e6); }
      /* v5.89a — A급 나머지 163명(9~25탄, 시트 17장) 초상. 맨 마지막에 얹어 이 그림이 이긴다. */
      try {
        const r7 = await fetch('data/v589a_art_manifest.json', { cache: 'no-cache' });
        if (r7.ok) SK.addTopArt(await r7.json());
      } catch (e7) { console.warn('v5.89a A급 163명 초상 목록을 불러오지 못했습니다.', e7); }
      /* v6.4b — 5×2 시트 5장에서 잘라 낸 50명(한국 재야 19 + A·B급 31) 초상. 맨 마지막에 얹어 이 그림이 이긴다. */
      try {
        const r8 = await fetch('data/v64b_art_manifest.json', { cache: 'no-cache' });
        if (r8.ok) SK.addTopArt(await r8.json());
      } catch (e8) { console.warn('v6.4b 50명 초상 목록을 불러오지 못했습니다.', e8); }
      /* v6.4c — 5×2 시트 2장에서 잘라 낸 20명(세력 군주 10 + 이지란·주창 재제작·B급 8) 초상.
         이지란·주창은 v64b 파일을 덮어썼고, 나머지 18명은 v64c 폴더에 새로 넣었다. 맨 마지막에 얹어 이 그림이 이긴다. */
      try {
        const r9 = await fetch('data/v64c_art_manifest.json', { cache: 'no-cache' });
        if (r9.ok) SK.addTopArt(await r9.json());
      } catch (e9) { console.warn('v6.4c 20명 초상 목록을 불러오지 못했습니다.', e9); }
      /* v6.5 — 고증·오류 초상 8명(무령왕·연남생·율돌골·온조왕·세종대왕·설총·조층 + 남성 알천). */
      try {
        const r10 = await fetch('data/v650_art_manifest.json', { cache: 'no-cache' });
        if (r10.ok) SK.addTopArt(await r10.json());
      } catch (e10) { console.warn('v6.5 초상 8명 목록을 불러오지 못했습니다.', e10); }
      /* v6.6 — 한국 삼국 왕 10명(중국 구슬 면류관·깃털 추장 → 한국 금관·곤룡포) 전용 초상.
         구수왕·벌휴이사금·내해이사금은 병과 공용 얼굴이던 것을 이때 처음 전용으로 그렸다.
         맨 마지막에 얹어 이 그림이 이긴다. */
      try {
        const r11 = await fetch('data/v660_art_manifest.json', { cache: 'no-cache' });
        if (r11.ok) SK.addTopArt(await r11.json());
      } catch (e11) { console.warn('v6.6 한국 왕 10명 초상 목록을 불러오지 못했습니다.', e11); }
      /* v6.16 — S급 승격 12명 중 화풍이 어긋나던 6명(장료·하후돈·태사자·온달·정약용·황진이)을
         v64b 화풍으로 다시 그려 얹었다. 온달은 전장 SD도 새로 만들어 함께 연결한다. 맨 마지막에 얹어 이 그림이 이긴다. */
      try {
        const r12 = await fetch('data/v616_art_manifest.json', { cache: 'no-cache' });
        if (r12.ok) SK.addTopArt(await r12.json());
      } catch (e12) { console.warn('v6.16 S급 초상 목록을 불러오지 못했습니다.', e12); }
      applyLordArt();
      return true;
    } catch (e) { console.warn('전용 일러스트 목록을 불러오지 못했습니다.', e); return false; }
  }
  SK.loadTopArt = loadTopArt;

  async function loadTechTree() {
    if (SK.TECHS && SK.TECHS.length) return true;
    try {
      const res = await fetch('data/tech_tree.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      SK.TECHS = await res.json();
      return true;
    } catch (e) { console.warn('기술 데이터를 불러오지 못했습니다.', e); SK.TECHS = SK.TECHS || []; return false; }
  }
  SK.loadTechTree = loadTechTree;

  async function loadPassives() {
    if (SK.PASSIVES && Object.keys(SK.PASSIVES).length) return true;
    try {
      const res = await fetch('data/unique_passives.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const list = await res.json();
      SK.PASSIVES = {};
      (list || []).forEach((p) => { if (p && p.name) SK.PASSIVES[p.name] = p; });
      return true;
    } catch (e) { console.warn('고유 특기를 불러오지 못했습니다.', e); SK.PASSIVES = SK.PASSIVES || {}; return false; }
  }
  SK.loadPassives = loadPassives;

  async function loadQuotesAndRanks() {
    if (SK.RANKS.length) return true;
    try {
      const res = await fetch('data/quotes_and_ranks.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      SK.setQuotesAndRanks(await res.json());
      return true;
    } catch (e) { console.warn('관작 데이터를 불러오지 못했습니다.', e); return false; }
  }
  SK.loadQuotesAndRanks = loadQuotesAndRanks;

  async function loadDomesticEvents() {
    if (SK.DOMESTIC_EVENTS.length) return true;
    try {
      const res = await fetch('data/domestic_events.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      SK.setDomesticEvents(await res.json());
      return true;
    } catch (e) { console.warn('내정 이벤트를 불러오지 못했습니다.', e); return false; }
  }
  SK.loadDomesticEvents = loadDomesticEvents;

  async function loadBonds() {
    if (SK.BONDS.length) return true;
    try {
      const res = await fetch('data/bonds.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      SK.setBonds(await res.json());
      return true;
    } catch (e) { console.warn('인연 데이터를 불러오지 못했습니다.', e); return false; }
  }
  SK.loadBonds = loadBonds;

  /* v5.12 — 꼬마영웅 개그 한마디 */
  async function loadGags() {
    if (SK.GAGS && Object.keys(SK.GAGS.named || {}).length) return true;
    try {
      const res = await fetch('data/hero_gags.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      SK.setGags(await res.json());
      return true;
    } catch (e) { console.warn('개그 한마디를 불러오지 못했습니다.', e); SK.GAGS = SK.GAGS || { named: {}, classes: {}, tiers: {} }; return false; }
  }
  SK.loadGags = loadGags;

  async function loadGenerals() {
    if (SK.GENERALS.length) return true;
    try {
      const res = await fetch('data/generals.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const list = await res.json();
      SK.setGenerals(list);
      /* v5.81 — A급 필살기 수 (검수·보고용) */
      SK.A_ULT_COUNT = SK.aUltCount ? SK.aUltCount() : 0;
      return true;
    } catch (e) {
      console.warn('장수 데이터를 불러오지 못했습니다.', e);
      return false;
    }
  }
  SK.loadGenerals = loadGenerals;

  /* 전용 일러스트가 있으면 타이틀·지도 초상화도 교체 */
  function applyLordArt() {
    const pt = SK.artPortrait('조조');
    if (!pt) return;
    ['#title-lord', '#lord-mini'].forEach((sel) => {
      const el = $(sel);
      if (el) el.src = pt;
    });
  }
  SK.applyLordArt = applyLordArt;

  /* v5.97 — 전투 중 이탈 복구 선택지: 이어하기 / 자동 결산 / 병력 회수 */
  function showBattleResume(info) {
    const s = SK.state;
    if (!s || !info || !info.snap) return;
    const snap = info.snap;
    const cityName = CITY[snap.opts.targetId] ? CITY[snap.opts.targetId].name : '전장';
    const tn = (SK.BATTLE_TYPES[snap.opts.type] || {}).name || '전투';
    const giveBack = () => {
      const home = s.cities && s.cities[info.homeId];
      if (home && home.owner === PF() && info.troops > 0) {
        home.troops = Math.min(cityCap(home), Math.round((home.troops || 0) + info.troops));
        SK.save(); SK.refreshHud();
        SK.toast(`출진했던 병력 ${fmt(info.troops)}명을 ${CITY[info.homeId] ? SK.josa(CITY[info.homeId].name, 'euro') : '성으로'} 돌려보냈습니다.`);
      }
    };
    const go = (skip) => {
      if (window.SKBattle && SK.resumeBattle) {
        const ok = SK.resumeBattle(snap, { skip: !!skip });
        if (ok) return;
      }
      giveBack();
      SK.toast('전투를 다시 열지 못했습니다 — 병력을 성으로 돌려보냈습니다.');
    };
    const m = SK.modal({
      kicker: '전투 중 이탈', title: '전장이 남아 있습니다',
      body: `<div class="resume-card">
        <div class="rc-top"><span class="rc-chip">${tn}</span><b>${cityName}</b><em>${Math.max(1, Math.round(Number(snap.turn) || 1))}턴째 · 멈춘 자리</em></div>
        <p class="modal-p">전투가 끝나기 전에 앱을 닫거나 새로고침했습니다. <b>멈춘 그 자리에서 이어서</b> 싸우거나, <b>끝까지 자동으로 결산</b>할 수 있습니다.</p>
        <p class="modal-sub">[병력 회수]를 고르면 지금까지처럼 이번 전투를 포기하고 출진 병력 ${fmt(info.troops)}명을 성으로 돌려보냅니다.</p>
      </div>`,
      actions: [
        { label: '병력만 회수', onClick: () => { m.close(); giveBack(); } },
        { label: '자동 결산', onClick: () => { m.close(); setTimeout(() => go(true), 120); } },
        { label: '이어하기', primary: true, onClick: () => { m.close(); setTimeout(() => go(false), 120); } },
      ],
      dismissible: false,
    });
  }
  SK.showBattleResume = showBattleResume;

  /* ───────────── 시작 ───────────── */
  /* v5.98 — 데이터 로딩만 따로 묶는다 (튜토리얼이 표지에서 바로 시작할 때도 같은 준비를 거친다) */
  async function ensureData() {
    if (!SK.CITY_LIST.length) await loadCities();
    if (!SK.SCENARIOS.length) await loadScenarios();
    if (!SK.KOREA_CAMPAIGN) await loadKoreaCampaign();
    if (!SK._classesLoaded) await loadClasses();
    if (!SK.EVENTS.length) await loadEvents();
    if (!SK.GENERALS.length) await loadGenerals();
    if (!SK.GAGS || !Object.keys(SK.GAGS.named || {}).length) await loadGags();
    if (!SK.BONDS.length) await loadBonds();
    if (!SK.DOMESTIC_EVENTS.length) await loadDomesticEvents();
    if (!SK.RANKS.length) await loadQuotesAndRanks();
    if (!Object.keys(SK.ART).length) await loadTopArt();
    if (!SK.TECHS || !SK.TECHS.length) await loadTechTree();
    if (!SK.PASSIVES || !Object.keys(SK.PASSIVES).length) await loadPassives();
    applyLordArt();
    if (!SK.TREASURES.length) await loadTreasures();
    /* v5.83 — 관리자 모드에서 저장해 둔 오버라이드(장수·보물·병과)를 데이터 위에 얹는다 */
    if (SK.adminApply) { try { SK.adminApply(); } catch (e) { /* 관리자 값이 깨져도 게임은 연다 */ } }
  }
  SK.ensureData = ensureData;

  async function startGame(fresh) {
    await ensureData();
    if (fresh) { openScenarioPicker(); return; }
    if (!SK.state) { SK.state = newState(SK.HIST[SK.HIST.length - 1] || null, 'caocao'); SK.save(); }
    if (SK.adminApply) { try { SK.adminApply(); } catch (e) { /* ignore */ } }
    SK.showMap();
    SK.refreshHud();
    if (window.SKMap) SKMap.resetCamera();
    setTimeout(() => {
      if (false) {
        SK.modal({
          kicker: '190년 1월',
          title: '천하의 서막',
          body: `<div class="intro-modal">
            <div class="intro-portrait tf tier-S"><img src="assets/portraits/v2/caocao.webp" alt="조조"></div>
            <p>“천하는 넓고, 내 길은 멀다.”</p>
            <ul>
              <li><b>지도</b> — 87개 거점을 눌러 내정하고, 적성 인근에서 출진합니다.</li>
              <li><b>내정</b> — 개간·상업·징병·인재·보수로 성을 키웁니다.</li>
              <li><b>전장</b> — 24×24(요격·소도시)·28×28(중도시)·32×32(대도시) 격자를 끌어 이동하며 부대를 지휘합니다.</li>
            </ul>
          </div>`,
          actions: [{ label: '출발한다', primary: true }],
        });
      } else {
        SK.toast('저장된 천하를 이어받았습니다.');
      }
      /* v5.27 — 전투 중에 나갔다 돌아왔으면 출진 병력이 성으로 돌아왔다는 것을 알린다
         v5.40 — 요격전이 중단됐으면 병력을 돌려보내지 않고 요격전부터 다시 연다 */
      const rec = SK.state && SK.state.battleRecover;
      if (pendingBattleSnap) {
        const info = pendingBattleSnap;
        pendingBattleSnap = null;
        setTimeout(() => showBattleResume(info), 420);
        return;
      }
      if (rec && rec.resume === 'intercept') {
        SK.state.battleRecover = null;
        const tgt = rec.target && CITY[rec.target] ? CITY[rec.target].name : '적성';
        setTimeout(() => {
          SK.modal({
            kicker: '전투 중 이탈', title: '요격전부터 다시 시작합니다',
            body: `<p class="modal-p">요격전이 끝나기 전에 앱을 닫거나 새로고침해서 전장이 사라졌습니다. 행군 부대의 병력은 그대로 남아 있고, <b>${tgt}으로 가는 길의 요격전</b>부터 다시 엽니다.</p>`,
            actions: [{ label: '계속', primary: true }],
          });
        }, 420);
      } else if (rec && rec.troops) {
        SK.state.battleRecover = null;
        setTimeout(() => {
          SK.modal({
            kicker: '전투 중 이탈', title: '부대가 성으로 돌아왔습니다',
            body: `<p class="modal-p">전투가 끝나기 전에 앱을 닫거나 새로고침해서 전장이 사라졌습니다. 출진했던 병력 <b>${fmt(rec.troops)}</b>명이 ${CITY[rec.city] ? SK.josa(CITY[rec.city].name, 'euro') : '출발 성으로'} 돌아왔습니다. 장수들도 성에 그대로 있습니다.</p>`,
            actions: [{ label: '알겠습니다', primary: true }],
          });
        }, 420);
      }
    }, 260);
  }

  /* ───────────── 시나리오 · 세력 선택 ───────────── */
  function factionCard(f) {
    const n = (f.cities || []).length;
    /* v5.2 — 카드의 장수 N = 인게임 시작 장수 수 (같은 명부를 센다) */
    const roster = (f.startGenerals && f.startGenerals.length ? f.startGenerals : (f.generals || [])).length;
    return `<button class="fac-card" data-fid="${f.id}" style="--fc:${f.color}">
      <span class="fc-seal">${SK.markOf(f)}</span>
      <div class="fc-main">
        <b>${f.name}</b>
        <span>${f.lord} · ${SK.typeName((SK.CITY[f.capital] || {}).type || 'capital')}</span>
        <em>수도 ${f.capitalName} · 거점 ${n} · 장수 ${roster}</em>
      </div>
      <span class="fc-go">▸</span>
    </button>`;
  }

  /* v16 — 시나리오 선택은 모달 대신 전용 화면(#screen-scenario)에 도안 A 배너로 그린다 */
  const SC_BADGE = { 190: '#7a2b26', 200: '#2b3f6b', 208: '#8a2f24', 220: '#4b2f6b' };
  /* v5.12 — 정사 연도 뱃지 대신 코믹 막(幕) 표기 */
  const SC_ACT = { 190: '1막', 200: '2막', 208: '3막', 220: '4막' };
  /* v6.4a — 말투는 다시 귀엽고 코믹한 난투 컨셉 (거친 표현만 순화) */
  const actOf = (sc) => SC_ACT[sc && sc.year] || '난투';
  /* v5.18 — 지금 열려 있는 것은 1막뿐. 2·3·4막 자리는 '새 컨텐츠 준비중' 카드로 둔다 */
  const SOON_ACTS = [
    { act: '2막', art: 'scen_200', color: '#2b3f6b' },
    { act: '3막', art: 'scen_208', color: '#8a2f24' },
    { act: '4막', art: 'scen_220', color: '#4b2f6b' },
  ];
  const OPEN_SCENARIO_YEAR = 190;
  function scenarioLine(sc) {
    const n = (sc.factions || []).length;
    return `${n}개 세력 · 전 영웅 집합!`;
  }

  function soonCard(s) {
    return `<button class="scbn soon" data-soon="${s.act}" style="--ac:${s.color}" aria-disabled="true">
        <span class="scbn-art"><img src="assets/scenarios/${s.art}.webp" alt="" /></span>
        <span class="scbn-soon-tag" aria-hidden="true">🚧 공사중</span>
        <span class="scbn-body">
          <span class="scbn-year">${s.act}</span>
          <span class="scbn-name">새 컨텐츠 준비중</span>
          <span class="scbn-sub">곧 새로운 모드가 업데이트됩니다!</span>
        </span>
        <span class="scbn-lock" aria-hidden="true">🔒</span>
      </button>`;
  }

  /* v6.13 — 2회차 계승 예정이면 시나리오·세력 화면 위에 배지를 띄운다 */
  function paintCarryBanner() {
    const c = carryGet();
    ['screen-scenario', 'screen-faction'].forEach((id) => {
      const scr = document.getElementById(id);
      if (!scr) return;
      let el = scr.querySelector('.carry-banner');
      if (!c) { if (el) el.hidden = true; return; }
      if (!el) {
        el = document.createElement('div');
        el.className = 'carry-banner';
        const top = scr.querySelector('.sc-top');
        if (top && top.parentNode === scr) scr.insertBefore(el, top.nextSibling);
        else scr.insertBefore(el, scr.firstChild);
      }
      el.hidden = false;
      el.innerHTML = `<b>🔁 ${c.round}회차 천하 대란</b>
        <span>${c.from.faction || '직전 천하'} 통일의 드림팀 <b>${c.heroes.length}명</b> · 보물 <b>${(c.treasures || []).length}점</b>을 들고 시작합니다</span>
        <button type="button" class="cb-off">계승 취소</button>`;
      const off = el.querySelector('.cb-off');
      if (off) off.onclick = () => { carryClear(); paintCarryBanner(); SK.toast('계승을 취소했습니다 — 새 천하를 처음부터 시작합니다.'); };
    });
  }

  /* v6.14 — 한국 패키지 캠페인 카드 · 진입 (시나리오 화면) */
  function koreaCampaign() { return SK.KOREA_CAMPAIGN || null; }
  function koreaPackOwned() { return !!(SK.DLC && SK.DLC.hasKorea && SK.DLC.hasKorea()); }
  SK.koreaCampaign = koreaCampaign;
  SK.koreaPackOwned = koreaPackOwned;
  function koreaPackCardHtml() {
    const j = koreaCampaign();
    if (!j) return '';
    const owned = koreaPackOwned();
    const price = (SK.DLC && SK.DLC.priceOf) ? SK.DLC.priceOf('pack_korea') : '4,900원';
    return `<button class="scbn pack${owned ? ' on' : ' locked'}" id="sc-pack-korea" type="button">
        <span class="scbn-art pack-art"><span class="pk-flag">韓</span></span>
        <span class="scbn-body">
          <span class="scbn-year">한국 패키지${owned ? ' · 보유' : ' · ' + price}</span>
          <span class="scbn-name">한반도 대난투</span>
          <span class="scbn-sub">한반도 전용 지도 · 한국 세력 스타팅</span>
          <span class="scbn-meta">한반도 통일 → 중원 중국 보스전${owned ? '' : ' · 🔒'}</span>
        </span>
        <span class="scbn-go" aria-hidden="true">›</span>
      </button>`;
  }
  function openPackKoreaShop() {
    const price = (SK.DLC && SK.DLC.priceOf) ? SK.DLC.priceOf('pack_korea') : '4,900원';
    const open = !!(SK.DLC && SK.DLC.isOpen && SK.DLC.isOpen());
    SK.modal({
      kicker: '한국 패키지 · ' + price,
      title: '한반도에서 시작하는 캠페인',
      body: `<div class="pack-korea-intro"><span class="pki-seal">韓</span>
        <p class="modal-p">한반도 전용 지도에서 <b>고구려 · 백제 · 신라 · 고려 · 조선</b> 중 하나로 시작합니다.
        다섯 왕조 모두 <b>수도 한 성</b>만 쥐고 출발하고, 나머지 한반도는 <b>공백지(재야)</b> — 1턴부터 빈 땅을 넓혀 나갑니다.
        한반도를 통일하고 서진해 <b>업 · 진양 · 평원</b> 세 관문을 차지하면 <b>중국 보스전</b>이 열리고,
        그 보스(조조 · 사마의 · 여포 · 제갈량)까지 격파하면 최종 천하통일입니다.</p>
        <ul class="pki-list">
          <li>기본판(중원)은 <b>무료 그대로</b> — 중원을 통일하면 <b>한국 보스가 침공</b>하는 엔드 콘텐츠도 무료입니다.</li>
          <li>이 패키지는 방향이 반대인 캠페인을 더합니다. 한국 영웅 33명 · 보물 · 시너지는 잠그지 않습니다.</li>
        </ul></div>`,
      actions: open
        ? [{ label: '닫기' }, { label: '상점에서 보기', primary: true, onClick: () => { if (SK.DLC && SK.DLC.openShop) SK.DLC.openShop(); } }]
        : [{ label: '닫기', primary: true }],
    });
  }
  function openKoreaCampaign() {
    const j = koreaCampaign();
    if (!j) { SK.toast('한국 패키지 데이터를 불러오지 못했습니다.'); return; }
    if (!koreaPackOwned()) { openPackKoreaShop(); return; }
    openFactionPicker(j, { korea: true });
  }
  SK.openKoreaCampaign = openKoreaCampaign;

  function openScenarioPicker() {
    if (!SK.HIST.length) { beginScenario(null, null); return; }
    const list = $('#scenario-list');
    /* v5.18 — 1막만 플레이 가능한 카드로 열고, 나머지 막은 준비중 카드 3장 */
    const open = SK.HIST.find((sc) => Number(sc.year) === OPEN_SCENARIO_YEAR) || SK.HIST[0];
    if (list) {
      const act1 = open ? `<button class="scbn" data-sc="${open.id}" style="--ac:${SC_BADGE[open.year] || '#7a2b26'}">
        <span class="scbn-art"><img src="assets/scenarios/scen_${open.year}.webp" alt="" /></span>
        <span class="scbn-body">
          <span class="scbn-year">${actOf(open)}</span>
          <span class="scbn-name">${open.title}</span>
          ${open.subtitle ? `<span class="scbn-sub">${open.subtitle}</span>` : ''}
          <span class="scbn-meta">${scenarioLine(open)}</span>
        </span>
        <span class="scbn-go" aria-hidden="true">›</span>
      </button>` : '';
      list.innerHTML = act1 + koreaPackCardHtml() + SOON_ACTS.map(soonCard).join('');
      list.scrollTop = 0;
      const btn = list.querySelector('.scbn[data-sc]');
      if (btn) btn.onclick = () => openFactionPicker(open);
      const pkBtn = list.querySelector('#sc-pack-korea');
      if (pkBtn) pkBtn.onclick = () => openKoreaCampaign();
      list.querySelectorAll('.scbn[data-soon]').forEach((b) => {
        b.onclick = () => SK.toast(`${b.dataset.soon}은 새 컨텐츠 준비중입니다. 곧 업데이트됩니다!`);
      });
    }
    SK.show('screen-scenario');
    /* v6.13 — 계승(2회차) 배지 */
    paintCarryBanner();
    /* v5.81 — 시나리오 화면에서도 난이도(보통/어려움/패왕)를 고른다 */
    renderDiffRow();
    const back = $('#btn-scenario-back');
    if (back) back.onclick = () => { if (SK.state) SK.showMap(); else SK.show('screen-title'); };
  }
  SK.openScenarioPicker = openScenarioPicker;

  /* v5.3 — 세력 선택은 모달이 아니라 시나리오 화면과 같은 먹·나무결·금테 전용 화면(#screen-faction)이다 */
  /* v6.4a — 시나리오 한 줄 소개는 귀엽고 코믹한 톤 (거친 표현만 순화) */
  const SC_NOTE = {
    190: '살아남는 건 하나뿐 — 도망치기 없기! 한 판 붙어 보자~',
    200: '발밑에 금 그어 놓고 "여긴 내 거!" 영토 쟁탈전.',
    208: '배를 다 묶어 놨다… 화공 한 방, 진짜 될까?',
    220: '이제 셋만 남았어요. 치킨도 셋이 나눠 먹는데!',
  };
  function factionScreenCard(f, rec) {
    const n = (f.cities || []).length;
    const roster = (f.startGenerals && f.startGenerals.length ? f.startGenerals : (f.generals || [])).length;
    const lord = SK.GEN_BY_NAME[f.lord];
    const pt = lord ? SK.genPortrait(lord) : (SK.CLASS_PORTRAIT.gunwoong || 'gen_bobyung');
    /* v5.13 — 시공초월 올스타: 군주 등급(S/A)을 초상 옆에 바로 보여 준다 */
    const tier = lord && lord.tier ? String(lord.tier) : '';
    return `<button class="fx-card ${rec ? 'reco' : ''}" data-fid="${f.id}" style="--fc:${f.color}">
      <span class="fx-port"><img class="${SK.tcls(lord)}" src="${SK.ptSrc(pt)}" alt=""><em class="fx-badge">${f.mark}</em>${tier ? `<em class="fx-tier t-${tier}">${tier}</em>` : ''}${rec ? '<em class="fx-reco">⭐ 입문 추천</em>' : ''}</span>
      <div class="fx-main">
        <b class="fx-name">${f.name}</b>
        <span class="fx-lord">${f.lord || '재야'}</span>
        <span class="fx-cap">수도 ${f.capitalName}</span>
        <span class="fx-nums"><i>거점 <b>${n}</b></i><i>장수 <b>${roster}</b></i></span>
      </div>
    </button>`;
  }

  /* v5.8 — 난이도. v5.81 — 보통 / 어려움 / 패왕 3단계로 개편 (사용자 요청).
     · stat: 적 부대 스펙 배율 · recruit: AI 징병 배율 · aggr: AI 공세 배율 ·
       lvf: AI 장수 레벨 동기화 배율 · grace: 플레이어 침공 유예 개월
     · easy는 옛 저장 호환용으로만 남기고 선택 화면에는 띄우지 않는다. */
  const DIFFICULTIES = {
    easy: { key: 'easy', name: '쉬움', desc: '옛 저장 호환', goldMul: 1.35, grace: 8, stat: 0.95, recruit: 0.85, aggr: 0.85, lvf: 0.85, hidden: true },
    normal: { key: 'normal', name: '보통', desc: '적 스펙 100% · 침공 4개월 유예', goldMul: 1, grace: 4, stat: 1.00, recruit: 1.00, aggr: 1.00, lvf: 0.90 },
    hard: { key: 'hard', name: '어려움', desc: '적 스펙 +12% · 징병 +25% · 공세 +20%', goldMul: 0.8, grace: 2, stat: 1.12, recruit: 1.25, aggr: 1.20, lvf: 1.00 },
    king: { key: 'king', name: '패왕', desc: '적 스펙 +25% · 징병 +50% · 공세 +40%', goldMul: 0.65, grace: 1, stat: 1.25, recruit: 1.50, aggr: 1.40, lvf: 1.10 },
  };
  let chosenDiff = 'normal';
  function diffOf(s) { return DIFFICULTIES[(s && s.difficulty) || chosenDiff] || DIFFICULTIES.normal; }
  SK.diffOf = diffOf;
  function graceOf(s) { return diffOf(s).grace; }
  SK.graceOf = graceOf;

  /* v5.98 — 입문 추천 세력은 '거점이 가장 많은 곳'이 아니라 유비군으로 고정한다.
     (사용자: "입문 추천은 약간 떨어져있고 좋은장수가 많은 유비로 정하고")
     유비군은 영안(촉)에서 시작해 초반 적 침공이 덜 들어오고, 관우·장비·조운 같은
     S·A급 장수가 명부에 가득해 첫 판을 익히기에 가장 편하다. */
  const RECO_FACTION = 'liubei';
  /* v6.14 — 한국 캠페인의 입문 추천: 북방 강자 고구려(광개토대왕) */
  const KOREA_RECO_FACTION = 'goguryeo';
  function openFactionPicker(sc, pickOpts) {
    const koreaOnly = !!(pickOpts && pickOpts.korea);
    const res = SK.resolveScenario(sc);
    let facs = Object.keys(res ? res.factions : {}).filter((k) => k !== 'neutral' && res.factions[k].cities.length);
    /* v6.14 — 한국 패키지 캠페인은 한국 세력 중에서만 고른다 */
    if (koreaOnly) {
      facs = facs.filter((k) => SK.factionGroup(k) === '한국');
    } else {
      /* v6.14 — 기본판(중원)은 중원 세력으로 시작한다. 한국 세력은 한반도가 봉인(다음 보스)이라
         1성으로 고립되므로 목록에서 뺀다 — 한국 세력 스타팅은 한국 패키지 캠페인 몫이다. */
      facs = facs.filter((k) => SK.factionGroup(k) !== '한국');
    }
    facs = facs.map((k) => res.factions[k])
      .sort((a, b) => {
        /* 입문 추천 세력을 목록 맨 위에 세우고, 나머지는 거점 수 순 */
        const topId = koreaOnly ? KOREA_RECO_FACTION : RECO_FACTION;
        const ra = a.id === topId ? 0 : 1, rb = b.id === topId ? 0 : 1;
        if (ra !== rb) return ra - rb;
        return b.cities.length - a.cities.length;
      });
    /* v5.98 — 입문 추천 = 유비군 (없는 시대면 거점이 가장 많은 세력) */
    const recId = facs.some((f) => f.id === (koreaOnly ? KOREA_RECO_FACTION : RECO_FACTION))
      ? (koreaOnly ? KOREA_RECO_FACTION : RECO_FACTION) : (facs.length ? facs[0].id : null);
    const list = $('#faction-list');
    if (list) {
      list.innerHTML = facs.map((f) => factionScreenCard({
        id: f.id, name: f.name, lord: f.lord, color: f.color, mark: SK.markOf(f),
        capital: f.capital, capitalName: (SK.CITY[f.capital] || {}).name || '-',
        cities: f.cities, generals: f.generals, startGenerals: f.startGenerals,
      }, f.id === recId)).join('') || '<p class="fx-empty">이 시대에 일어설 세력이 없습니다.</p>';
      list.scrollTop = 0;
      list.querySelectorAll('.fx-card').forEach((b) => {
        /* v5.47 — 바로 시작하지 않고 위치 미리보기 창을 연다 */
        b.onclick = () => openFactionPreview(sc, b.dataset.fid);
      });
    }
    const yr = $('#fx-year'); if (yr) yr.textContent = actOf(sc);
    const nm = $('#fx-scname'); if (nm) nm.textContent = sc.title;
    const nt = $('#fx-note'); if (nt) nt.textContent = SC_NOTE[sc.year] || sc.subtitle || '';
    renderDiffRow();
    SK.show('screen-faction');
    /* v6.13 — 세력을 고르는 동안에도 계승 배지를 유지 */
    paintCarryBanner();
    const back = $('#btn-faction-back');
    if (back) back.onclick = () => openScenarioPicker();
  }

  /* ════════════════════════════════════════════════════════════
     v5.47 — 세력 위치 미리보기
     세력 카드를 누르면 바로 시작하지 않고, 전국 지도를 축소해 그린 미니 지도에
     그 세력의 영지·수도가 반짝 뜨고 이웃 적성이 이름으로 보인다.
     [이 세력으로 시작!]을 눌러야 그제서야 게임이 시작된다.
     (사용자: "이 화면에서 군주를 누르면 지도상 어느 위치인지 알면 좋겠어")
     ════════════════════════════════════════════════════════════ */
  const MINI_RAD = { capital: 132, mid: 112, town: 98, pass: 92, fortress: 96 };
  function drawFactionMiniMap(canvas, res, fid) {
    if (!canvas || !res) return 0;
    const CW = 340, CH = Math.round(CW * 1333 / 2000);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = CW * dpr; canvas.height = CH * dpr;
    canvas.style.width = '100%';
    canvas.style.height = 'auto';
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, CW, CH);
    /* 바다 — 양피지보다 살짝 잿빛 */
    ctx.fillStyle = '#d3cfb2';
    ctx.fillRect(0, 0, CW, CH);
    /* 육지 — mapgeo 육지 폴리곤을 그대로 축소해 채운다 */
    const land = (SK.MAPGEO && SK.MAPGEO.land) || [];
    ctx.fillStyle = '#eee3c2';
    land.forEach((flat) => {
      if (!flat || flat.length < 6) return;
      ctx.beginPath();
      ctx.moveTo(flat[0] * CW / 2000, flat[1] * CH / 1333);
      for (let i = 2; i < flat.length; i += 2) ctx.lineTo(flat[i] * CW / 2000, flat[i + 1] * CH / 1333);
      ctx.closePath();
      ctx.fill();
    });
    const colOf = (o) => (res.factions[o] && res.factions[o].color) || '#8b8677';
    /* 영토 — 거점 주위로 세력색 원을 살짝 깐다 (본 지도의 영토 색칠 축소판) */
    ctx.globalAlpha = 0.34;
    SK.CITY_LIST.forEach((c) => {
      const o = res.owner[c.id];
      if (!o || o === 'neutral') return;
      const r = (MINI_RAD[c.type] || 100) * CW / 2000;
      const g = ctx.createRadialGradient(c.u * CW, c.v * CH, r * 0.25, c.u * CW, c.v * CH, r);
      g.addColorStop(0, colOf(o)); g.addColorStop(1, colOf(o) + '00');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(c.u * CW, c.v * CH, r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
    /* 도로·해로 */
    ctx.lineWidth = 1;
    SK.CITY_LIST.forEach((c) => {
      (SK.neighbors(c.id) || []).forEach((nid) => {
        if (String(nid) <= String(c.id)) return;
        const n = SK.CITY[nid]; if (!n) return;
        ctx.strokeStyle = 'rgba(110, 86, 40, 0.5)';
        ctx.beginPath(); ctx.moveTo(c.u * CW, c.v * CH); ctx.lineTo(n.u * CW, n.v * CH); ctx.stroke();
      });
      (SK.seaNeighbors(c.id) || []).forEach((nid) => {
        if (String(nid) <= String(c.id)) return;
        const n = SK.CITY[nid]; if (!n) return;
        ctx.strokeStyle = 'rgba(90, 108, 130, 0.5)';
        ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(c.u * CW, c.v * CH); ctx.lineTo(n.u * CW, n.v * CH); ctx.stroke();
        ctx.setLineDash([]);
      });
    });
    /* 이웃 세력·이웃 거점 목록 (라벨용) */
    const mine = SK.CITY_LIST.filter((c) => res.owner[c.id] === fid);
    const neighIds = new Set();
    const neighF = new Set();
    mine.forEach((c) => {
      SK.allNeighbors(c.id).forEach((nid) => {
        const o = res.owner[nid];
        if (o && o !== fid) { neighIds.add(nid); if (o !== 'neutral') neighF.add(o); }
      });
    });
    /* 거점 점 — 내 것은 크고 밝게, 이웃은 이름표와 함께 */
    ctx.font = '800 9px ui-serif, serif';
    ctx.textAlign = 'center';
    const label = (c, color, bold) => {
      ctx.fillStyle = 'rgba(30, 22, 8, 0.55)';
      ctx.font = (bold ? '900 10px' : '700 9px') + ' ui-serif, serif';
      ctx.fillText(c.name, c.u * CW, c.v * CH - 7);
    };
    SK.CITY_LIST.forEach((c) => {
      const o = res.owner[c.id] || 'neutral';
      const isMine = o === fid;
      const isNeigh = neighIds.has(c.id);
      const r = c.type === 'capital' ? 5 : c.type === 'mid' ? 4 : c.type === 'pass' || c.type === 'fortress' ? 2.6 : 3;
      ctx.beginPath();
      ctx.arc(c.u * CW, c.v * CH, isMine ? r + 1.2 : r, 0, Math.PI * 2);
      ctx.fillStyle = isMine ? '#ffe9a8' : colOf(o);
      ctx.fill();
      ctx.lineWidth = isMine ? 1.6 : 1;
      ctx.strokeStyle = isMine ? '#8a5a12' : 'rgba(40, 30, 12, 0.7)';
      ctx.stroke();
      if (isMine || isNeigh) label(c, null, isMine);
    });
    return { CW, CH, neighF };
  }

  function openFactionPreview(sc, factionId) {
    const res = SK.resolveScenario(sc);
    if (!res || !res.factions[factionId]) { beginScenario(sc, factionId); return; }
    const f = res.factions[factionId];
    const cap = f.capital ? SK.CITY[f.capital] : null;
    const lord = f.lord ? SK.GEN_BY_NAME[f.lord] : null;
    const gens = (f.startGenerals && f.startGenerals.length ? f.startGenerals : f.generals || []).slice(0, 8);
    const pt = lord ? SK.genPortrait(lord) : (SK.CLASS_PORTRAIT.gunwoong || 'gen_bobyung');
    const tier = lord && lord.tier ? String(lord.tier) : '';
    const genChips = gens.map((nm) => {
      const g = SK.GEN_BY_NAME[nm];
      return g ? `<span class="fprev-gen"><img class="${SK.tcls(g)}" src="${SK.ptSrc(SK.genPortrait(g))}" alt="">${nm}</span>` : '';
    }).join('');
    const mm = SK.modal({
      kicker: sc ? `${actOf(sc)} · 세력 미리보기` : '세력 미리보기',
      title: `${f.name} — 어디서 일어서나`,
      wide: true,
      body: `<div class="fprev">
        <div class="fprev-map" id="fprev-map"><canvas id="fprev-canvas"></canvas></div>
        <div class="fprev-head">
          <span class="fprev-port"><img class="${SK.tcls(lord)}" src="${SK.ptSrc(pt)}" alt="">${tier ? `<em class="fx-tier t-${tier}">${tier}</em>` : ''}</span>
          <div class="fprev-title">
            <b>${f.name} <i class="fprev-mark" style="background:${f.color}">${SK.markOf(f)}</i></b>
            <span>군주 <b>${f.lord || '-'}</b> · 수도 <b>${cap ? cap.name : '-'}</b></span>
            <span>거점 ${(f.cities || []).length}곳 · 시작 장수 ${(f.startGenerals || f.generals || []).length}명</span>
          </div>
        </div>
        ${genChips ? `<div class="fprev-gens">${genChips}</div>` : ''}
        <p class="fprev-note">지도에서 <b>밝게 반짝이는 점</b>이 이 세력의 시작 거점입니다. 이름 적힌 옆 성이 바로 첫 상대 — 눌러서 시작하세요.</p>
      </div>`,
      actions: [
        { label: '다른 세력 고르기', onClick: () => {} },
        { label: '이 세력으로 시작!', primary: true, onClick: () => { mm.close(); beginScenario(sc, factionId); } },
      ],
    });
    /* 지도를 그리고, 내 거점 위에 반짝임을 얹는다 (모달이 뜬 뒤에) */
    setTimeout(() => {
      const canvas = mm.el.querySelector('#fprev-canvas');
      const meta = drawFactionMiniMap(canvas, res, factionId);
      const wrap = mm.el.querySelector('#fprev-map');
      if (wrap && meta) {
        SK.CITY_LIST.forEach((c) => {
          if (res.owner[c.id] !== factionId) return;
          const d = document.createElement('span');
          d.className = 'fprev-pulse' + (c.id === f.capital ? ' cap' : '');
          d.style.left = (c.u * 100).toFixed(3) + '%';
          d.style.top = (c.v * 100).toFixed(3) + '%';
          wrap.appendChild(d);
        });
        const nf = Array.from(meta.neighF || []).map((o) => (res.factions[o] || {}).name || o);
        const note = mm.el.querySelector('.fprev-note');
        if (note && nf.length) note.innerHTML += `<br><b>이웃 세력</b> — ${nf.join(' · ')}`;
      }
    }, 60);
  }
  SK.openFactionPreview = openFactionPreview;

  /* 난이도 줄 — 세력 선택 화면 위쪽 */
  function renderDiffRow() {
    /* v5.81 — 보통 / 어려움 / 패왕. 세력 선택 화면과 시나리오 선택 화면 두 곳에 같은 줄을 그린다. */
    ['#fx-diff', '#fx-diff-sc'].forEach((sel) => {
      const box = $(sel);
      if (!box) return;
      box.innerHTML = Object.keys(DIFFICULTIES).filter((k) => !DIFFICULTIES[k].hidden)
        .map((k) => `<button class="fd-btn ${chosenDiff === k ? 'on' : ''}" data-diff="${k}">
        <b>${DIFFICULTIES[k].name}</b><span>${DIFFICULTIES[k].desc}</span></button>`).join('');
      box.querySelectorAll('[data-diff]').forEach((b) => {
        b.onclick = () => { chosenDiff = b.dataset.diff; renderDiffRow(); };
      });
    });
  }
  SK.renderDiffRow = renderDiffRow;

  function beginScenario(sc, factionId) {
    SK.state = newState(sc, factionId);
    /* v6.13 — 2회차 천하 대란: 직전 회차의 드림팀·보물을 새 판에 얹는다 */
    const carry = carryGet();
    let carryRes = null;
    if (carry) {
      try { carryRes = applyCarry(SK.state, carry); } catch (e) { carryRes = null; }
      carryClear();
    }
    /* v6.21 — 봉인 대륙은 다섯 세력 중 하나가 미리 통일해 두고 대기한다 */
    try { seedSealedBoss(SK.state); } catch (e) { /* 새 판 시작을 막지 않는다 */ }
    SK.save();
    /* v5.66a — GA4: 세력을 골라 새 게임을 시작했을 때 */
    try {
      const st0 = SK.state;
      const f0 = st0.factions[st0.playerFaction] || {};
      if (window.skTrack) window.skTrack('start_game', { faction: f0.name || st0.playerFaction, difficulty: st0.difficulty || 'normal' });
    } catch (e) { /* ignore */ }
    SK.showMap();
    if (window.SKMap) { SKMap.resetCamera(); }
    SK.refreshHud();
    const s = SK.state;
    const f = s.factions[s.playerFaction] || {};
    const lord = SK.GEN_BY_NAME[f.lord];
    const cap = SK.CITY[s.playerCapital];
    /* v5.87b — 오프닝 문구: "총 N명의 군주가 데스매치를 시작한다" (v6.4a 귀엽고 코믹한 톤) */
    const aliveN = (() => {
      const set = new Set();
      SK.CITY_LIST.forEach((c) => {
        const o = s.cities[c.id] && s.cities[c.id].owner;
        if (o && o !== 'neutral') set.add(o);
      });
      return set.size || Object.keys(s.factions || {}).length;
    })();
    setTimeout(() => {
      SK.modal({
        kicker: sc ? `시공초월 · ${actOf(sc)}` : '시공초월',
        title: sc ? sc.title : '천하 대난투 개전!',
        body: `<div class="intro-modal">
          <div class="intro-portrait tf ${SK.tcls(lord)}"><img src="${SK.ptSrc(lord ? SK.genPortrait(lord) : 'caocao')}" alt=""></div>
          <p class="dm-open">총 <b>${aliveN}</b>명의 군주가 데스매치를 시작한다.<br><b>도망치기 없기! 한 판 붙어 보자~</b></p>
          <p>“${SK.quoteOf(f.lord, 'deploy') || '천하는 넓고, 내 길은 멀다.'}”</p>
          <ul>
            <li><b>세력</b> ${f.name || '-'} · ${f.lord || '-'}</li>
            <li><b>수도</b> ${cap ? cap.name : '-'} · <b>영지</b> ${(f.cities || []).length}곳</li>
            <li><b>목표</b> 살아남는 건 하나뿐 — 옆 성부터 하나씩!</li>
            ${sc && sc.mode === 'korea' ? '<li><b>캠페인</b> 한반도 통일 → 업·진양·평원 → 중국 보스전</li>' : ''}
          </ul>
          ${carryRes ? `<p class="sc-carry">🔁 <b>${s.round}회차 천하 대란</b> — 직전 천하의 장수 <b>${carryRes.added + carryRes.upgraded}명</b>이 보물과 함께 수도에 합류했습니다. 적 장수는 전원 S급 특기로 무장합니다.</p>` : ''}
          ${sc && sc.historyNote ? `<p class="sc-summary">${sc.historyNote}</p>` : ''}
        </div>`,
        actions: [{ label: '가즈아 — 시작!', primary: true }],
      });
    }, 320);
    /* v5.88 — 시작 달 연표 카드(시공초월 소식)도 띄우지 않는다. 개전 데스매치 창 1회만 남긴다.
       이미 본 사건으로만 기록해 두어 다시 뜨지 않게 한다. */
    const ev = sc ? SK.timelineFor(sc, s.eraYear, s.month + 1) : null;
    if (ev) {
      s.timelineSeen = s.timelineSeen || [];
      s.timelineSeen.push(ev.title);
    }
  }

  /* 연표 — 역사 사건 카드 */
  function showTimelineCard(ev, intro, after) {
    if (!ev) return;
    SK.modal({
      kicker: intro ? '시공초월 소식' : '천하 대난투 소식',
      title: ev.title,
      body: `<div class="timeline-card">
        <span class="tl-seal">톡</span>
        <p>${ev.text}</p>
        <p class="tl-date">${SK.seasonOf(Number(ev.month) - 1)} · ${SK.monthName(Number(ev.month) - 1)}</p>
      </div>`,
      actions: [{ label: '가보자고!', primary: true, onClick: () => { if (after) setTimeout(after, 240); } }],
      wide: true,
      dismissible: false,   // v5.28 — 뒤로가기·바탕 터치로 닫혀 다음 사건(도착·침공)이 끊기지 않게
    });
  }

  /* v5.4 — 경제 현황 — 상단 경제 줄을 누르면 열린다.
     다음 달에 들어올 세수·봉급·군량 유지비와 다음 가을 대수확 예상량을 한 화면에 보여 준다. */
  function openEcon() {
    const s = SK.state;
    if (!s) return;
    const eco = econForecast(s);
    const har = harvestOf(s);
    const fPct = 1 + (SK.techPct ? SK.techPct('foodPct') : 0) / 100;
    const totalG = SK.totalGold(s), totalF = SK.totalFood(s);
    const monthsOfFood = eco.upkeep ? Math.floor(totalF / eco.upkeep) : 99;
    const coverPct = eco.upkeep ? Math.round(har.total / (eco.upkeep * 12) * 100) : 0;
    const cityRows = SK.CITY_LIST.filter((c) => s.cities[c.id].owner === PF()).map((c) => {
      const cs = s.cities[c.id];
      const row = har.rows.find((r) => r.city === c.name) || { food: 0, farm: 0 };
      return `<div class="ec-city"><b>${c.name}</b><span>농업 ${Math.round(cs.agri)} · 민심 ${Math.round(cs.loyalty)} · 농원 +${row.farm}%</span><em>+${fmt(row.food)}</em></div>`;
    }).join('');
    const topPay = (s.heroes || []).slice().sort((a, b) => heroSalary(b) - heroSalary(a)).slice(0, 5);
    const payRows = topPay.map((h) => `<span class="ec-pay"><b>${h.name}</b>${h.tier}급 · Lv.${h.lv}<em>${fmt(heroSalary(h))}</em></span>`).join('');
    const sign = (v) => (v >= 0 ? '+' : '−') + fmt(Math.abs(v));
    SK.modal({
      kicker: SK.dateLabel(s.eraYear || (195 + s.year), s.month),
      title: '경제 현황',
      body: `<div class="econ-modal">
        <div class="ec-head"><span>금</span><em>금고 <b>${fmt(totalG)}</b> <small>(전체 성 합계)</small></em></div>
        <div class="ec-line"><span>도시 세수</span><b class="plus">+${fmt(eco.tax)}</b></div>
        <div class="ec-line"><span>시장 · 공방</span><b class="plus">+${fmt(eco.market)}</b></div>
        <div class="ec-line"><span>군주 녹봉 · ${SK.rankFor(s.fame).title}</span><b class="plus">+${fmt(eco.rank)}</b></div>
        <div class="ec-line"><span>장수 봉급 ${eco.heroes}명</span><b class="minus">−${fmt(eco.payroll)}</b></div>
        <div class="ec-line sum"><span>이번 달 세수 − 봉급</span><b class="${eco.goldNet >= 0 ? 'plus' : 'minus'}">${sign(eco.goldNet)}</b></div>
        <p class="ec-note" style="margin:-2px 0 2px">축제·상단·구제 같은 그 달의 지출은 빠지지 않은 예상치입니다. 실제 금고 증감은 달이 바뀔 때 월정산에 표시됩니다.</p>
        <div class="ec-head"><span>군량</span><em>창고 <b>${fmt(totalF)}</b> · 약 ${monthsOfFood}개월치</em></div>
        <div class="ec-purses">${SK.ownedPurses(s).map((p) => `<div class="ec-purse"><b>${p.name}</b><span>금 ${fmt(p.gold)}</span><em>군량 ${fmt(p.food)}</em></div>`).join('')}</div>
        <div class="ec-line"><span>병력 유지 ${fmt(totalTroops() + marchTroopsOf(s))}명</span><b class="minus">−${fmt(eco.upkeep)}</b></div>
        <div class="ec-line"><span>농원 비축</span><b class="plus">+${fmt(eco.farm)}</b></div>
        <div class="ec-line sum"><span>이번 달 군량</span><b class="${eco.foodNet >= 0 ? 'plus' : 'minus'}">${sign(eco.foodNet)}</b></div>
        <div class="ec-harvest">
          <div class="eh-top"><b>🌾 다음 가을 대수확</b><em>${s.month === ECON.harvestMonth ? '이번 달 거뒀습니다' : `${monthsUntilHarvest(s)}개월 뒤 · 10월`}</em></div>
          <div class="eh-num">예상 <b>+${fmt(har.total)}</b> <i>미</i></div>
          <p>지금 병력 유지비로 <b>${Math.round(har.total / Math.max(1, eco.upkeep))}개월</b>치${coverPct >= 100 ? ' — 1년을 넉넉히 넘깁니다' : ' — 1년치에 ' + (100 - coverPct) + '% 모자랍니다. 농원 증축·개간으로 채우십시오'}${fPct > 1 ? ` · 기술 보정 +${Math.round((fPct - 1) * 100)}%` : ''}</p>
          <div class="eh-cities">${cityRows || '<span>거점이 없습니다.</span>'}</div>
        </div>
        <div class="ec-head"><span>봉급이 큰 장수</span><em>등급 S·A일수록, Lv이 높을수록 금이 듭니다</em></div>
        <div class="ec-pays">${payRows || '<span>휘하 장수가 없습니다.</span>'}</div>
        <p class="ec-note">매달 1일이 되면 세수와 봉급, 병력 유지비가 정산됩니다. 군량이 바닥나면 민심 −${ECON.famineLoyalty}과 병력 이탈이 생기니, 10월 전에는 <b>시설 관리 → 농원 증축</b>과 [탐색]으로 버티십시오.</p>
      </div>`,
      wide: true,
      actions: [{ label: '닫기', primary: true }],
    });
  }
  SK.openEcon = openEcon;

  /* ───────────── HUD ───────────── */
  /* ══════════════════════════════════════════════════════════════
     v5.95 — 금·군량 숫자만 다시 칠하는 얇은 함수 (지도 HUD + 성 화면 머리)
     · 수입·봉급·인구까지 다시 계산하는 refreshHud와 달리 DOM 8곳만 고쳐
       금이 바뀌는 순간(금고 setter)마다 불러도 달 정산이 느려지지 않는다.
     ══════════════════════════════════════════════════════════════ */
  function paintMoney(s) {
    s = s || SK.state;
    if (!s || !s.cities) return;
    /* v5.11 — 상단 HUD는 지금 성의 금고 + 세력 전체 합계를 함께 보여 준다
       v5.95 — s.gold가 실제로 잡히는 성(purseCs와 같은 순서)을 그대로 쓴다. purseCity와
         보고 있는 성(lastCity)이 어긋나도 상단 숫자와 실제 소비 금고가 서로 다르지 않게. */
    const purseId = purseIdOf(s);
    const pcs = purseId ? s.cities[purseId] : null;
    const tg = SK.totalGold(s), tf = SK.totalFood(s);
    const mg = $('#map-gold'), mf = $('#map-food');
    if (mg) mg.textContent = fmt(pcs ? pcs.gold : 0);
    if (mf) mf.textContent = fmt(pcs ? pcs.food : 0);
    const gtot = $('#map-gold-total'), ftot = $('#map-food-total');
    /* 성이 하나뿐이라 합계가 같으면 보조 표기는 감춘다 (좁은 상단 줄 보호) */
    if (gtot) { const same = pcs && Math.round(tg) === Math.round(pcs.gold || 0); gtot.textContent = same ? '' : `/ ${fmt(tg)}`; gtot.title = '전체 성 금고 합계'; }
    if (ftot) { const same = pcs && Math.round(tf) === Math.round(pcs.food || 0); ftot.textContent = same ? '' : `/ ${fmt(tf)}`; ftot.title = '전체 성 창고 합계'; }
    const gcell = $('#map-gold-cell'), fcell = $('#map-food-cell');
    if (gcell) gcell.title = `${purseId ? CITY[purseId].name : '현재 성'} 금고 ${fmt(pcs ? pcs.gold : 0)} · 전체 ${fmt(tg)}`;
    if (fcell) fcell.title = `${purseId ? CITY[purseId].name : '현재 성'} 창고 ${fmt(pcs ? pcs.food : 0)} · 전체 ${fmt(tf)}`;
    /* v5.95 — 성 화면(#city-gold·#city-gold-total·#city-food·#city-food-total)도 함께 갱신한다.
       포상·성 승격·등용처럼 openCity를 다시 부르지 않는 금 소비에서도 성 화면 머리 숫자가
       즉시 줄어들게 하려는 것 (사용자 요청 '금은 실시간으로 사용할 때마다'). */
    const shownId = (SK.cityScreenId && s.cities[SK.cityScreenId] && s.cities[SK.cityScreenId].owner === PF())
      ? SK.cityScreenId : purseId;
    const scs = shownId ? s.cities[shownId] : null;
    if (scs) {
      const cg = $('#city-gold'), cf = $('#city-food');
      if (cg) cg.textContent = fmt(scs.gold);
      if (cf) cf.textContent = fmt(scs.food);
      const cgt = $('#city-gold-total'), cft = $('#city-food-total');
      if (cgt) { cgt.textContent = Math.round(tg) === Math.round(scs.gold || 0) ? '' : `/ ${fmt(tg)}`; cgt.title = '전체 성 금고 합계'; }
      if (cft) { cft.textContent = Math.round(tf) === Math.round(scs.food || 0) ? '' : `/ ${fmt(tf)}`; cft.title = '전체 성 창고 합계'; }
    }
  }
  SK.paintMoney = paintMoney;

  SK.refreshHud = function () {
    const s = SK.state;
    if (!s) return;
    // 상단 깃발 — 플레이 세력의 색·한자·군주 초상
    const pfInfo = SK.factionInfo(PF());
    const chip = $('.flag-chip');
    if (chip) {
      chip.style.borderColor = pfInfo.color || '#b8862f';
      const span = chip.querySelector('span');
      if (span) { span.textContent = SK.markOf(pfInfo); span.title = pfInfo.name || ''; }
      const mini = $('#lord-mini');
      const lordG = pfInfo.lord ? SK.GEN_BY_NAME[pfInfo.lord] : null;
      if (mini && lordG) { mini.src = SK.ptSrc(SK.genPortrait(lordG)); SK.paintTier(mini, SK.tierOfPerson(lordG)); }
    }
    /* v5.40 — '위/고/촉' 글자 대신 성·깃발 아이콘. 세력 글자는 작은 배지로만 곁들인다 */
    const capBtn = $('#go-capital');
    if (capBtn) {
      const capName = (s.playerCapital && CITY[s.playerCapital]) ? CITY[s.playerCapital].name : '본성';
      if (!capBtn.querySelector('.cap-ic')) {
        capBtn.innerHTML = '<svg class="cap-ic" viewBox="0 0 24 24" aria-hidden="true"><use href="#ic-capital"></use></svg>';
      }
      /* 세력 색은 버튼 테두리로만 (글자 배지는 27px에서 읽히지 않아 뺐다) */
      capBtn.style.borderColor = pfInfo.color || 'rgba(227, 189, 99, 0.5)';
      capBtn.title = `수도로 — ${capName}`;
      capBtn.setAttribute('aria-label', `수도로 — ${capName}`);
    }
    paintMoney(s);
    /* v6.9a — 응원 팩 후원자 표식 (군주 초상 위 왕관) */
    const supFlag = $('#flag-sup');
    if (supFlag) {
      supFlag.hidden = !s.supporter;
      supFlag.title = s.supporter ? `후원자 — ${(SK.factionInfo(PF()) || {}).lord || '군주'}` : '';
    }
    /* v5.40 — 상단 병력은 주둔 + 행군을 합친 '총병력'. (예전에는 행군 부대가 빠져
       출진 직후 10,000 → 2,000처럼 보였다) */
    const gateT = totalTroops();
    const marchT = marchTroopsOf(s);
    $('#map-troops').textContent = fmt(gateT + marchT);
    const tmEl = $('#map-troops-march');
    /* 좁은 상단 줄 — 행군 병력은 '+4k'처럼 짧게. 정확한 수는 툴팁에 적는다 */
    const marchShort = marchT >= 10000 ? `+${Math.round(marchT / 1000)}k`
      : (marchT >= 1000 ? `+${Math.round(marchT / 100) / 10}k` : (marchT ? `+${Math.round(marchT)}` : ''));
    if (tmEl) tmEl.textContent = marchShort;
    const tcell = $('#map-troops-cell');
    if (tcell) tcell.title = `총병력 ${fmt(gateT + marchT)} — 주둔 ${fmt(gateT)}${marchT ? ` · 행군 ${fmt(marchT)}` : ''}`;
    /* v5.21 — 상단 자원 줄 밀도: 숫자가 5~6자리로 길어지면 글씨·아이콘·보조 합계를 단계적으로 줄여
       우측 도감 버튼과 겹치지 않게 한다 (좁은 폰 390px 기준) */
    const topBar = document.querySelector('.map-top');
    if (topBar) {
      const digits = ['#map-gold', '#map-food', '#map-troops'].reduce((a, sel) => {
        const el = $(sel);
        return a + (el ? el.textContent.replace(/[^0-9]/g, '').length : 0);
      }, 0) + ['#map-gold-total', '#map-food-total', '#map-troops-march'].reduce((a, sel) => {
        const el = $(sel);
        return a + (el ? el.textContent.replace(/[^0-9]/g, '').length : 0);
      }, 0);
      topBar.dataset.res = digits >= 20 ? 'xlong' : (digits >= 15 ? 'long' : 'short');
    }
    $('#map-date').textContent = SK.dateLabel(s.eraYear || (195 + s.year), s.month);
    $('#map-fame').textContent = '명성 ' + fmt(s.fame);
    const rank = SK.rankFor(s.fame);
    const rk = $('#map-rank');
    if (rk) {
      rk.textContent = rank.title;
      const nx = SK.nextRank(s.fame);
      rk.title = nx ? `관작 ${rank.title} · 다음 ${nx.title}까지 명성 ${fmt(nx.minRenown - s.fame)}` : `관작 ${rank.title}`;
    }
    const se = $('#map-season');
    if (se) {
      const sName = SK.seasonOf(s.month);
      se.textContent = sName;
      se.title = `${sName} 계절`;
    }
    /* v6.13 — 2회차 이상이면 지도 띠에 'N회차 천하 대란' 배지를 띄운다 */
    const rd = $('#map-round');
    if (rd) {
      const rr = roundOf(s);
      rd.hidden = rr <= 1;
      rd.textContent = `${rr}회차`;
      rd.title = `${rr}회차 천하 대란 — 적 장수 전원 S급 특기 · 회차별 레벨·병력 보정`;
    }
    const owned = SK.CITY_LIST.filter((c) => s.cities[c.id].owner === PF()).length;
    const aliveN = Object.keys(s.factions || {}).filter((fid) => fid !== 'neutral'
      && SK.CITY_LIST.some((c) => s.cities[c.id] && s.cities[c.id].owner === fid)).length;
    const fpill = $('#faction-pill-n');
    if (fpill) fpill.textContent = aliveN;
    /* v5.75 — 지도 『총도독』 배지: 내 성 4개 이상일 때만 열리고, 편성한 군단 수를 적는다 */
    const cpill = $('#btn-corps-pill');
    if (cpill) {
      const nCp = Array.isArray(s.corps) ? s.corps.length : 0;
      const nCn = $('#corps-pill-n');
      if (nCn) nCn.textContent = nCp;
      cpill.classList.toggle('ready', owned >= 4);
      cpill.title = owned >= 4
        ? `총도독(군단) — 최대 20성 위임 · 지금 ${nCp}개 군단`
        : `총도독(군단) — 내 성이 4개 이상이면 열립니다 (지금 ${owned}성)`;
    }
    const fname = SK.factionName(PF());
    /* v5.4 — 상단 경제 줄: 이번 달 예상 순금·군량과 다음 가을 대수확까지 */
    const eco = econForecast(s);
    const eg = $('#eco-gold'), ef = $('#eco-food'), eh = $('#eco-harvest');
    if (eg && eco) {
      eg.textContent = `월 세수−봉급 ${eco.goldNet >= 0 ? '+' : '−'}${fmt(Math.abs(eco.goldNet))}`;
      eg.title = `도시 세수 ${fmt(eco.tax)} + 시장·공방 ${fmt(eco.market)} + 군주 녹봉 ${fmt(eco.rank)} − 장수 봉급 ${fmt(eco.payroll)} (그 달 지출 제외)`;
      eg.classList.toggle('down', eco.goldNet < 0);
      ef.textContent = `월 군량 ${eco.foodNet >= 0 ? '+' : '−'}${fmt(Math.abs(eco.foodNet))}`;
      ef.classList.toggle('down', eco.foodNet < 0);
      ef.title = `병력 유지 −${fmt(eco.upkeep)} · 농원 +${fmt(eco.farm)}`;
      const m = monthsUntilHarvest(s);
      const harv = harvestOf(s).total;
      eh.textContent = s.month === ECON.harvestMonth ? '🌾 대수확 거뒀음' : `🌾 대수확 ${m}개월`;
      eh.classList.toggle('soon', m <= 2);
      eh.classList.toggle('done', s.month === ECON.harvestMonth);
      eh.title = `10월 가을 대수확 예상 군량 +${fmt(harv)}`;
    }
    const hintEl = $('#map-hint');
    if (hintEl) hintEl.textContent = mapHintText(s, fname, owned);
  };
  /* v5.95 — 금·군량이 바뀌는 '그 순간' 상단(지도·성 화면) 숫자를 다시 칠한다.
     금고 setter가 부르므로 포상·성 승격·등용·건설·사건 등 어느 경로로 소비하든 빠짐없이 갱신된다.
     refreshHud 안에서 다시 setter가 불려도 한 번만 돌게 막는다(무한 재귀 방지). */
  let purseHudBusy = false;
  SK.purseHudPoke = function () {
    if (purseHudBusy || !SK.refreshHud || !SK.state) return;
    purseHudBusy = true;
    try { paintMoney(SK.state); } catch (e) { /* 화면이 아직 없으면 조용히 넘어간다 */ }
    finally { purseHudBusy = false; }
  };
  function totalTroops() {
    return SK.CITY_LIST.reduce((sum, c) => sum + (SK.state.cities[c.id].owner === PF() ? SK.state.cities[c.id].troops : 0), 0);
  }
  SK.totalTroops = totalTroops;

  /* 관작에 따라 성의 병력 상한이 올라간다 */
  function troopCap() {
    const rank = SK.rankFor(SK.state ? SK.state.fame : 0);
    return 20000 + (rank.maxTroopsBonus || 0);
  }
  SK.troopCap = troopCap;

  /* ───────────── 도시 시트 (지도 하단) ───────────── */
  function isScouted(st) {
    const s = SK.state;
    return !!(st && st.scoutedUntil && Number(st.scoutedUntil) >= (s ? s.turn : 1));
  }
  SK.isScouted = isScouted;

  function scoutCost() { return 45; }
  SK.scoutCost = scoutCost;
  /* v5.41 — 계략·정찰의 실제 값과 기간을 한 곳에 모은다 (도움말·정보 시트 문구가 여기서 만들어진다) */
  const ESTRANGE_COST = 120;
  SK.ESTRANGE_COST = ESTRANGE_COST;
  const SCOUT_BASE = 3, SCOUT_TOP = 5;    // scoutMonths: 기본 3 · 눈이 밝으면 5 (보물을 쓰면 2)
  const SCOUT_SPAN = `${SCOUT_BASE}~${SCOUT_TOP}개월`;
  SK.SCOUT_SPAN = SCOUT_SPAN;

  /* v5.5 — 첩자로 보낼 수 있는 대기 장수 (이번 달 아직 행동하지 않은 사람) */
  function scoutActors(cityId) {
    /* v5.32 — 첩자 후보도 대기 장수가 먼저 (건물 담당은 뒤로) */
    return actorPoolBy(cityId, (g) => (g.ji || 60) + (g.cha || 60));
  }
  SK.scoutActors = scoutActors;

  /* 정찰 — 길로 이어진 아군 성에서 대기 장수를 첩자로 보낸다.
     금 45 + 그 장수의 이번 달 행동. 지력·매력이 높으면 더 오래 살핀다. */
  SK.scoutCity = function (id, fromId, actor) {
    SK.setPurse(fromId);
    const s = SK.state;
    const st = s.cities[id];
    if (!st || st.owner === PF()) return false;
    if (s.gold < scoutCost()) { SK.sfx.play('deny'); SK.toast(`금이 부족합니다. (정찰 금 ${scoutCost()})`); return false; }
    const from = fromId || SK.allNeighbors(id).find((n) => s.cities[n] && s.cities[n].owner === PF());
    if (!from) { SK.toast('정찰을 보낼 아군 성이 맞닿아 있지 않습니다.'); return false; }
    let spy = actor || null;
    if (!spy) {
      spy = scoutActors(from)[0] || null;
      if (!spy) { SK.sfx.play('deny'); SK.toast('첩자로 보낼 대기 장수가 없습니다. (모두 이번 달 일을 마쳤습니다)'); return false; }
    }
    s.gold -= scoutCost();
    consumeDispatch(from, spy);
    SK.gainExp(spy, 10);
    const eye = ((spy.ji || 60) * 0.6 + (spy.cha || 60) * 0.4) - 60;
    const months = 3 + (eye >= 20 ? 2 : eye >= 6 ? 1 : 0) + (Math.random() < 0.3 ? 1 : 0);
    st.scoutedUntil = s.turn + months;
    st.scoutedFrom = from;
    st.scoutedBy = spy.uid;
    SK.save();
    SK.refreshHud();
    SK.sfx.play('ui');
    SK.toast(`${josa(spy.name, 'eul')} 첩자로 보냈습니다 — ${CITY[id].name} ${months}개월간 훔쳐봅니다. (금 −${scoutCost()})`);
    if (document.querySelector('#screen-map.active')) SK.openCitySheet(id);
    else if (document.querySelector('#screen-city.active')) SK.openCity(from);
    return true;
  };

  SK.openCitySheet = function (id) {
    const c = CITY[id];
    const st = SK.state.cities[id];
    /* v6.14 — 봉인된 거점은 정보 대신 '왜 못 가는지'를 보여 준다 */
    if (st && st.owner !== PF() && SK.isSealed && SK.isSealed(id)) { SK.sealedNote(id); return; }
    const f = SK.factionInfo(st.owner);
    const mine = st.owner === PF();
    const scouted = mine || isScouted(st);
    const ownGens = SK.state.heroes.filter((h) => h.city === id);
    const defGens = mine ? [] : (st.genIds || []).map((gid) => SK.GEN_BY_ID[gid]).filter(Boolean);
    const generals = mine ? ownGens : (scouted ? defGens : []);
    const canAttack = !mine && SK.allNeighbors(id).some((n) => SK.state.cities[n].owner === PF());
    const hidden = '? <em class="fog">미정찰</em>';
    const sheet = $('#city-sheet');
    sheet.hidden = false;
    sheet.innerHTML = `
      <div class="sheet-grip"></div>
      <div class="sheet-head">
        <span class="faction-badge" style="--fc:${f.color}">${SK.markOf(f)}</span>
        <div class="sheet-title"><h3>${c.name}</h3>
          <p>${f.name}${mine ? SK.supBadge(f.lord) : ''} · ${typeName(c.type)} · ${c.region}${!mine && scouted ? ' · <b class="scout-on">정찰됨</b>' : ''}</p></div>
        <button class="sheet-close" aria-label="닫기">✕</button>
      </div>
      <div class="sheet-stats ${scouted ? '' : 'fogged'}">
        <div><span>수비병</span><b>${scouted ? fmt(st.troops) : hidden}</b></div>
        <div><span>성벽</span><b>${scouted ? Math.round(st.def) : hidden}</b></div>
        <div><span>민심</span><b>${scouted ? Math.round(st.loyalty) : hidden}</b></div>
        <div><span>장수</span><b>${scouted ? generals.length : hidden}</b></div>
      </div>
      ${cityTraitHtml(c, { facilities: scouted, tax: mine })}
      ${generals.length ? `<div class="sheet-gens">${generals.slice(0, 6).map((g) => {
        const cls = SK.genClass(g);
        const cdef = SK.CLASSES[cls] || { name: '무장' };
        return `<div class="mini-gen" title="통솔 ${g.tong || g.leadership} 무력 ${g.wu || g.war} 지력 ${g.ji || g.intel} 정치 ${g.pol || g.politics || 60} 매력 ${g.cha || g.charm || 60}">
          <span class="mg-frame tf ${SK.tcls(g)}"><img src="${SK.ptSrc(g.portrait || SK.genPortrait(g))}" alt=""></span>
          <div><span>${g.name}</span><em class="mg-job j-${cls}">${cdef.name}</em>
            <em>통${g.tong || g.leadership} 무${g.wu || g.war} 지${g.ji || g.intel} 정${g.pol || g.politics || 60} 매${g.cha || g.charm || 60}</em></div></div>`;
      }).join('')}</div>` : ''}
      ${!mine && !scouted ? `<p class="fog-note">첩자가 닿지 않아 성안을 알 수 없습니다. [정찰 보내기]로 ${SK.SCOUT_SPAN} 동안 병력·성벽·장수를 살필 수 있습니다.</p>` : ''}
      <div class="sheet-actions">
        ${mine ? `<button class="btn btn-primary" data-a="enter">입성 · 내정</button>` : ''}
        ${!mine && canAttack ? `<button class="btn btn-primary danger" data-a="attack">출진 · 공격</button>` : ''}
        ${!mine && !scouted ? `<button class="btn btn-paper" data-a="scout">정찰 보내기 <em>금 ${scoutCost()}</em></button>` : ''}
        ${!mine && !canAttack ? `<button class="btn btn-paper" data-a="far">원정 불가</button>` : ''}
        <button class="btn btn-paper" data-a="close">닫기</button>
      </div>`;
    sheet.querySelector('.sheet-close').onclick = () => (sheet.hidden = true);
    sheet.querySelectorAll('[data-a]').forEach((b) => {
      b.onclick = () => {
        const a = b.dataset.a;
        if (a === 'enter') { sheet.hidden = true; SK.openCity(id); }
        else if (a === 'attack') {
          if (!isScouted(st)) {
            SK.modal({
              kicker: `${c.name} · 미정찰`,
              title: '보이지 않는 성을 칠까',
              body: `<p class="modal-p">아직 첩자가 닿지 않아 ${c.name}의 병력·성벽·장수를 모릅니다. 먼저 정찰하면 출진할 때 적의 전력을 알고 편성할 수 있습니다.</p>`,
              actions: [
                { label: '닫기' },
                { label: `정찰 먼저 (금 ${scoutCost()})`, onClick: () => SK.openScoutSheet(id) },
                { label: '그래도 출진', onClick: () => { sheet.hidden = true; SK.openSortiePrep(id, null); } },
              ],
            });
            return;
          }
          sheet.hidden = true;
          /* v5.87b — 인접 1칸만 출진한다. 마지막 성에서 곧바로 이어지지 않으면
             openSortiePrep 이 목표에 붙은 아군 성으로 물러나거나 거리 안내를 띄운다. */
          SK.openSortiePrep(id, null);
        }
        else if (a === 'scout') { SK.openScoutSheet(id); }
        else if (a === 'far') { SK.toast('인접한 아군 거점에서만 출진할 수 있습니다.'); }
        else sheet.hidden = true;
      };
    });
  };
  SK.closeCitySheet = function () { const s = $('#city-sheet'); if (s) s.hidden = true; };

  function typeName(t) {
    return { capital: '대도시', mid: '중도시', town: '소도시', pass: '관문', fortress: '요새' }[t] || '거점';
  }
  SK.typeName = typeName;

  /* ══════════════════════════════════════════════════════════════
     v6.8 — 거점 특전 배지
     방금 점령한(또는 지금 서 있는) 거점이 무슨 역할을 하는 곳인지
     한눈에 보이게 한다. 숫자는 모두 이 코드가 실제로 쓰는 값이다.
       · 세수 배율   = ECON_MUL (cityTaxOf·slotMonthlyYield 가 쓰는 값)
       · 성벽 겹수   = siegeRingsOfCity (대도시 3중 · 중도시 2중 · 그 밖 1중)
       · 시설 칸수   = SLOT_MAX (대도시 10 · 중도시 8 · 소도시 6 · 관문/요새 5)
       · 성벽 방어 ×2 = fortressWallMul (관문·요새)
     ══════════════════════════════════════════════════════════════ */
  const CITY_TRAIT = {
    capital: { icon: '🏛️', role: '고수입 · 대규모 내정', chips: ['세수 ×1.5', '성벽 3중', '시설 10칸'] },
    mid: { icon: '🏯', role: '중규모 내정 거점', chips: ['세수 ×1.22', '성벽 2중', '시설 8칸'] },
    town: { icon: '🏘️', role: '기본 내정 거점', chips: ['세수 ×1', '성벽 1중', '시설 6칸'] },
    pass: { icon: '🏰', role: '길목을 막는 방어 거점', chips: ['성벽 방어 ×2', '시설 5칸', '세수 ×0.42'] },
    fortress: { icon: '🏰', role: '요충을 지키는 방어 거점', chips: ['성벽 방어 ×2', '시설 5칸', '세수 ×0.45'] },
  };
  SK.CITY_TRAIT = CITY_TRAIT;
  /* opts.facilities — 지어진 시설을 적는다(미정찰 적성에서는 감춘다)
     opts.tax — 이번 달 세수를 붙인다(내 성일 때만 의미가 있다)
     opts.maxFac — 시설을 몇 개까지 적을지 (기본 6) */
  function cityTraitHtml(c, opts) {
    if (!c) return '';
    const t = CITY_TRAIT[c.type] || CITY_TRAIT.town;
    const o = opts || {};
    const st = (SK.state && SK.state.cities) ? SK.state.cities[c.id] : null;
    const chips = t.chips.slice();
    if (o.tax && st) {
      let tax = 0;
      try { tax = SK.cityTaxOf ? SK.cityTaxOf(c) : 0; } catch (e) { tax = 0; }
      if (tax > 0) chips.push(`월 세수 +${fmt(tax)}`);
    }
    let facs = [];
    if (o.facilities && st && Array.isArray(st.slots)) {
      facs = st.slots.filter((sl) => sl && sl.key)
        .map((sl) => `${((SLOT_DEFS[sl.key] || {}).name) || sl.key} Lv.${sl.lv || 1}`);
    }
    const maxFac = o.maxFac || 6;
    const facTxt = facs.slice(0, maxFac).join(' · ') + (facs.length > maxFac ? ` 외 ${facs.length - maxFac}` : '');
    return `<div class="city-trait tone-${c.type}${o.compact ? ' compact' : ''}">
      <div class="ct-head"><span class="ct-ico" aria-hidden="true">${t.icon}</span><b class="ct-name">${typeName(c.type)}</b><em class="ct-role">${t.role}</em></div>
      <div class="ct-chips">${chips.map((x) => `<i>${x}</i>`).join('')}</div>
      ${facs.length ? `<div class="ct-fac"><span class="ct-fac-lb">보유 시설</span><span class="ct-fac-list">${facTxt}</span></div>` : ''}
    </div>`;
  }
  SK.cityTraitHtml = cityTraitHtml;

  /* ───────────── 내정 화면 — 6개 시설 ───────────── */
  /* v5.0.1 — 성 마당의 실제 건물·공터 자리 (성 그림 위 %).
     공터 슬롯(소도시 5 · 대도시 8 · 관문 2 · 요새 3)이 이 자리에 그대로 그려지고,
     건물을 누르면 건설/증축/담당 배치가 바로 열린다. */
  /* v5.3 — 시장은 깃발에 가리지 않게 왼쪽 아래 상가 쪽으로, 관아는 성문 위로 */
  const YARD_SPOTS = [
    { x: 11, y: 34 }, { x: 34, y: 21 }, { x: 66, y: 21 }, { x: 82, y: 26 },
    { x: 18, y: 58 }, { x: 34, y: 62 }, { x: 66, y: 62 }, { x: 82, y: 58 },
    /* v5.17 — 대도시 10칸 · 중도시 8칸: 안뜰 가운데 두 자리를 더 쓴다 */
    { x: 50, y: 44 }, { x: 50, y: 70 },
  ];
  /* v5.0.3 — 성벽은 안뜰이 아니라 성문·외벽 위에 둔다 (2026-11-20 지적) */
  const WALL_SPOT = { x: 50, y: 82 };
  /* v5.4 — 관아 표지는 지붕 처마 아래로 내려 붙인다 (원형 아이콘 대신 금테 목재 간판) */
  const OFFICE_SPOT = { x: 50, y: 20.5 };
  const HOTSPOTS = [{ key: 'office', name: '관아', x: OFFICE_SPOT.x, y: OFFICE_SPOT.y }];

  /* ══════════════════════════════════════════════════════════
     v5.7 — 성 화면 안에서 내 거점을 ◀ ▶ 로 넘긴다
     (본성 → 나머지는 지도 위→아래·왼→오른 순서)
     ══════════════════════════════════════════════════════════ */
  function ownedCityList() {
    const s = SK.state;
    if (!s) return [];
    const cap = s.playerCapital;
    const list = SK.CITY_LIST.filter((c) => s.cities[c.id] && s.cities[c.id].owner === PF());
    list.sort((a, b) => {
      if (a.id === cap) return -1;
      if (b.id === cap) return 1;
      return (a.v - b.v) || (a.u - b.u);
    });
    return list;
  }
  SK.ownedCityList = ownedCityList;

  function renderCityNav(cityId) {
    const list = ownedCityList();
    const i = list.findIndex((c) => c.id === cityId);
    const prev = $('#btn-city-prev'), next = $('#btn-city-go'), no = $('#city-stepno');
    const solo = list.length < 2;
    [prev, next].forEach((b) => {
      if (!b) return;
      b.disabled = solo;
      b.style.visibility = solo ? 'hidden' : '';
    });
    if (no) no.textContent = solo ? '' : `${i < 0 ? 1 : i + 1} / ${list.length}`;
  }
  SK.renderCityNav = renderCityNav;

  function stepCity(dir) {
    const s = SK.state;
    const list = ownedCityList();
    if (list.length < 2) { SK.toast('거점이 하나뿐입니다. 성을 더 차지하면 여기서 바로 넘길 수 있습니다.'); return; }
    let i = list.findIndex((c) => c.id === s.lastCity);
    if (i < 0) i = 0;
    const nx = list[(i + dir + list.length) % list.length];
    SK.sfx.play('ui');
    SK.openCity(nx.id);
  }
  SK.stepCity = stepCity;

  function openCityPicker() {
    const s = SK.state;
    const list = ownedCityList();
    /* v5.29 — 후반(20성 이상)에는 목록이 길어져 "어느 성을 먼저 봐야 하나"가 병목이 된다.
       머리에 총계를 올리고, [전방 / 손볼 곳]으로 걸러 볼 수 있게 한다. */
    const info = (c) => {
      const cs = s.cities[c.id];
      const gens = s.heroes.filter((h) => h.city === c.id && !h.marchId).length;
      const built = (cs.slots || []).filter((sl) => sl.key).length;
      const front = (SK.allNeighbors(c.id) || []).some((n) => s.cities[n] && s.cities[n].owner !== PF() && s.cities[n].owner !== 'neutral');
      const cap = cityCap(cs);
      const wound = Math.round(cs.wounded || 0);
      const need = [];
      if (!gens) need.push('장수 없음');
      else if (!cs.governor) need.push('태수 없음');
      if (wound > 0) need.push(`부상병 ${fmt(wound)}`);
      /* 전방 성만 병력을 따진다 — 후방 성이 비어 있는 것은 정상이다 */
      if (front && cap && (cs.troops || 0) < cap * 0.25) need.push('병력 부족');
      if ((cs.food || 0) < 600) need.push('군량 부족');
      return { cs, gens, built, front, need };
    };
    const totals = list.reduce((a, c) => {
      const cs = s.cities[c.id];
      a.troops += Math.round(cs.troops || 0); a.food += Math.round(cs.food || 0); a.gold += Math.round(cs.gold || 0);
      if (info(c).front) a.front += 1;
      if (info(c).need.length) a.need += 1;
      return a;
    }, { troops: 0, food: 0, gold: 0, front: 0, need: 0 });
    let mode = 'all';
    const m = SK.modal({
      kicker: '내 거점', title: `보유 ${list.length}곳`,
      body: `<p class="talent-note">성을 누르면 그 성으로 바로 넘어갑니다. 성 이름을 눌러도 이 목록이 열립니다.</p>
        <div class="cp-sum"><span>총 병력 <b>${fmt(totals.troops)}</b></span><span>금고 <b>${fmt(s.gold)}</b></span><span>창고 <b>${fmt(totals.food)}</b></span><span>전방 <b>${totals.front}</b>곳</span></div>
        <div class="cp-chips"><button data-f="all" class="on">전체 ${list.length}</button><button data-f="front">전방 ${totals.front}</button><button data-f="need">손볼 곳 ${totals.need}</button></div>
        <div class="city-pick" id="cp-list"></div>`,
      wide: true, actions: [{ label: '닫기' }],
    });
    const draw = () => {
      const rows = list.filter((c) => {
        const it = info(c);
        if (mode === 'front') return it.front;
        if (mode === 'need') return it.need.length > 0;
        return true;
      }).sort((a, b) => {
        const ia = info(a), ib = info(b);
        return (ib.need.length - ia.need.length) || (Number(ib.front) - Number(ia.front)) || (a.id === s.playerCapital ? -1 : b.id === s.playerCapital ? 1 : 0);
      }).map((c) => {
        const it = info(c);
        return `<button class="city-pick-row ${c.id === s.lastCity ? 'on' : ''}" data-c="${c.id}">
        <span class="cp-lv" style="background:${SK.factionColor(PF())}">${cityLevel(it.cs)}</span>
        <span class="cp-main"><b>${c.name}${c.id === s.playerCapital ? ' <em style="font-style:normal;font-size:8.5px;color:#8a5f2a">본성</em>' : ''}${it.front ? ' <em class="cp-front">전방</em>' : ''}</b>
          <span>${typeName(c.type)} · 병력 ${fmt(it.cs.troops)}/${fmt(cityCap(it.cs))} · 민심 ${Math.round(it.cs.loyalty)} · 장수 ${it.gens}명</span>
          ${it.need.length ? `<span class="cp-need">${it.need.join(' · ')}</span>` : ''}</span>
        <span class="cp-cap">${it.built}시설</span>
        <span class="cp-go">▸</span>
      </button>`;
      }).join('');
      const box = m.el.querySelector('#cp-list');
      if (!box) return;
      box.innerHTML = rows || `<p class="tr-empty">${mode === 'front' ? '전방(적과 접한) 성이 없습니다.' : '지금 손볼 성이 없습니다.'}</p>`;
      box.querySelectorAll('.city-pick-row').forEach((b) => { b.onclick = () => { m.close(); SK.openCity(b.dataset.c); }; });
    };
    m.el.querySelectorAll('[data-f]').forEach((b) => {
      b.onclick = () => {
        mode = b.dataset.f;
        m.el.querySelectorAll('[data-f]').forEach((x) => x.classList.toggle('on', x === b));
        draw();
      };
    });
    draw();
  }
  SK.openCityPicker = openCityPicker;

  SK.openCity = function (id) {
    /* v5.36 — 지도에서 고르던 중에 다른 화면(성·전장 등)으로 넘어가면 선택 모드를 끈다 */
    if (mapPickCfg) endMapPick();
    const s = SK.state;
    const c = CITY[id];
    const st = s.cities[id];
    /* v5.87b — 저장해 둔 성 증축을 다시 칠한다 (지도 데이터를 새로 받아 왔어도 유지) */
    if (s.cityUpgrade && s.cityUpgrade[id]) applyCityUpgrades(s);
    if (st.owner !== PF()) { SK.openCitySheet(id); return; }
    /* v5.0.3 — 군주가 주둔한 성은 언제나 군주가 친히 다스린다 */
    if (enforceLordGovernor(s)) SK.save();
    s.lastCity = id;
    s.purseCity = id;          // v5.11 — 이 성의 금고를 연다
    SK.cityScreenId = id;      // v5.95 — 성 화면이 지금 그리는 성 (상단 금·군량 실시간 갱신용)
    SK.save();
    const f = SK.factionInfo(st.owner);
    /* v5.18 — 성 이름이 길어 헤더에서 잘리지 않게, 관문·요새는 종류를 뺀 짧은 이름을 쓴다
       (종류는 바로 아래 '관문 · 1중 성벽' 배지가 이미 말해 준다) */
    $('#city-name').textContent = String(c.name).replace(/\s*(관문|요새)$/, '');
    const ringNo = SK.siegeRingsOfCity ? SK.siegeRingsOfCity(c) : 1;
    $('#city-hanja').textContent = `${typeName(c.type)} · ${ringNo}중 성벽`;
    $('#city-faction').textContent = SK.markOf(f);
    $('#city-faction').style.background = f.color;
    const lordImgEl = $('#city-lord-img');
    lordImgEl.src = `${SK.ptSrc(heroPortrait(id))}`;
    SK.paintTier(lordImgEl.parentElement, SK.tierOfPerson(SK.state.heroes.find((h) => h.city === id) || null));
    const scene = sceneFor(c);
    $('#city-scene-img').src = `assets/scenes/${scene}.webp`;
    $('#city-gold').textContent = fmt(st.gold);
    $('#city-food').textContent = fmt(st.food);
    const cgt = $('#city-gold-total'), cft = $('#city-food-total');
    const allG = SK.totalGold(s), allF = SK.totalFood(s);
    if (cgt) { cgt.textContent = Math.round(allG) === Math.round(st.gold || 0) ? '' : `/ ${fmt(allG)}`; cgt.title = '전체 성 금고 합계'; }
    if (cft) { cft.textContent = Math.round(allF) === Math.round(st.food || 0) ? '' : `/ ${fmt(allF)}`; cft.title = '전체 성 창고 합계'; }
    $('#city-troops').textContent = fmt(st.troops);
    const gens = s.heroes.filter((h) => h.city === id);
    if (!gens.length) cityActorUid = null;
    ensureSlots(st, c);
    $('#city-weather').textContent = `${monthWeather(s)} · ${st.loyalty > 75 ? '민심 안정' : st.loyalty > 50 ? '민심 보통' : '민심 흉흉'}`;
    const cr = $('#city-rank');
    if (cr) cr.textContent = SK.rankFor(s.fame).title;
    const cd = $('#city-date');
    if (cd) cd.textContent = SK.dateLabel(s.eraYear || (195 + s.year), s.month);
    /* v5.12 — 대상인 체류 중이면 상단에 남은 개월 칩 */
    const gmc = $('#city-merchant');
    if (gmc) {
      const left = Number(st.grandMerchant) || 0;
      gmc.hidden = left <= 0;
      /* v5.32 — 칩을 누르면 바로 군량 상인(대상인) 창이 열린다 (문구·커서도 버튼처럼) */
      gmc.textContent = left > 0 ? `대상인 체류 ${left}개월 ▸` : '';
      gmc.title = left > 0 ? '눌러서 군량 상인(대상인) 열기 — 군량 특가 · 보물 판매' : '';
      gmc.setAttribute('aria-label', left > 0 ? `대상인 체류 ${left}개월 — 군량 상인 열기` : '군량 상인 열기');
      gmc.onclick = left > 0 ? (e) => {
        e.stopPropagation();
        if (SK.openRiceTrader) SK.openRiceTrader(id);
      } : null;
    }
    renderCityNav(id);
    renderCityDev(id);
    renderCityGuide();
    renderCorpsLock(id);          // v5.88 — 군단 위임 성이면 명령 잠금 안내줄
    renderCitySlots(id);
    renderSceneLevel(id);
    renderCityGens(id);
    renderYard(id);
    renderCityTabs(id);
    SK.show('screen-city');
    bgm('domestic');
    if (SK.cityLife) SK.cityLife.start(id);
    /* v5.46 — 1년차 1월에 처음 성으로 들어오면 입문 가이드를 한 번 띄운다 */
    maybeAutoIntro();
  };

  /* ══════════════════════════════════════════════════════════════
     v5.9 시안 A — 성 화면 3단 탭 [내정] · [시설] · [장수]
     ══════════════════════════════════════════════════════════════ */
  let cityTab = 'domestic';
  function setCityTab(tab, opts) {
    const ok = ['domestic', 'facility', 'generals'];
    cityTab = ok.indexOf(tab) >= 0 ? tab : 'domestic';
    document.querySelectorAll('#city-tabs .ct-tab').forEach((b) => {
      const on = b.dataset.tab === cityTab;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    document.querySelectorAll('.city-panes .city-pane').forEach((p) => {
      p.classList.toggle('on', p.dataset.pane === cityTab);
    });
    const pane = document.querySelector(`.city-panes .city-pane[data-pane="${cityTab}"]`);
    if (pane && pane.dataset.fresh !== '1') pane.dataset.fresh = '1';
    if (!(opts && opts.silent)) SK.sfx.play('ui');
  }
  SK.setCityTab = setCityTab;
  function renderCityTabs(cityId) {
    const cs = SK.state.cities[cityId];
    const nSlots = (cs.slots || []).length;
    const built = (cs.slots || []).filter((sl) => sl.key).length;
    const gens = cityGens(cityId).length;
    const val = { domestic: '', facility: nSlots ? `${built}/${nSlots}` : '', generals: gens ? `${gens}` : '' };
    document.querySelectorAll('#city-tabs .ct-tab').forEach((b) => {
      let em = b.querySelector('em');
      const v = val[b.dataset.tab];
      if (v) {
        if (!em) { em = document.createElement('em'); b.appendChild(em); }
        em.textContent = v;
      } else if (em) em.remove();
      b.onclick = () => setCityTab(b.dataset.tab);
    });
    setCityTab(cityTab, { silent: true });
  }

  /* v5.8 — 책사 첫걸음: 첫 3턴 동안 성 화면 맨 위에 한 줄 안내 (×로 닫으면 다시 안 뜨다) */
  const GUIDE_LINES = {
    1: '<b>① 배속</b> — 아래 <b>[시설 관리]</b>(왼쪽 첫 칸)에서 공터에 건물을 지으면 수입이 늘어납니다. 장수를 배속하면 건물이 더 빨리 자랍니다. 다 됐으면 <b>[다음 달]</b>을 누르세요.',
    2: '<b>② 건설</b> — <b>[시설 관리 → 내성 시설 보기]</b>를 누르면 건설 목록이 바로 열립니다. 시장·농원·병영을 골라 <b>[짓기]</b>로 확인하고, 지은 건물을 눌러 증축하세요. 증축은 경험이 차면 열립니다.',
    3: '<b>③ 정찰·출진</b> — <b>[외교·계략 → 정찰]</b>로 적성(어느 지역이든)을 살피고, <b>[군사 → 출진]</b>으로 성을 치세요. 성을 하나 차지하면 천하가 열립니다.',
  };
  function renderCityGuide() {
    /* v5.88 — '책사 첫걸음' 배너 삭제. 처음 몇 달 성 화면 위를 덮던 3단 안내 줄을 걷어낸다
       (입문 안내는 성 그림의 [📖 입문] 버튼 하나로 남긴다). */
    const box = $('#city-guide');
    if (box) box.hidden = true;
  }
  SK.renderCityGuide = renderCityGuide;

  function heroPortrait(cityId) {
    const g = SK.state.heroes.find((h) => h.city === cityId);
    return g ? g.portrait : 'caocao';
  }
  function sceneFor(c) {
    if (c.region === '한국' || c.region === '대만') return 'city_mountain';
    if (c.region === '서촉' || c.region === '서량' || c.region === '익주') return 'city_mountain';
    if (['강동', '회남', '형주', '광동'].indexOf(c.region) >= 0) return 'city_river';
    return 'city_main';
  }
  function monthWeather(s) {
    const arr = ['맑음', '구름 조금', '바람', '비', '안개'];
    return arr[(s.month + 2) % arr.length];
  }

  function bondLines(name) {
    const bonds = SK.bondsOf ? SK.bondsOf(name) : [];
    if (!bonds.length) return '';
    const rows = bonds.map((b) => {
      const p = SK.bondPartner(b, name);
      const rival = b.relation === '숙적';
      return `<div class="hb-row ${rival ? 'rival' : 'friend'}">
        <span class="hb-rel">${rival ? '숙적' : '친밀'}</span>
        <div><b>${p}</b><span>${b.title}</span><em>${b.effect}</em></div>
      </div>`;
    }).join('');
    return `<div class="hi-bonds"><p class="hb-title">인연</p>${rows}</div>`;
  }

  /* 우리 군주와 숙적인 인물은 등용을 거부한다 */
  function lordRival(name) {
    const lord = SK.factionInfo(PF()).lord;
    if (!lord) return false;
    return (SK.bondsOf ? SK.bondsOf(name) : []).some((b) => b.relation === '숙적' && (b.a === lord || b.b === lord));
  }
  SK.lordRival = lordRival;

  function equipLines(g) {
    const eq = SK.equipBonus(g);
    const rows = Object.keys(SK.SLOT_NAMES).map((sl) => {
      const id = (g.equip || {})[sl];
      const t = id ? SK.TREASURE_BY_ID[id] : null;
      if (!t) return `<span class="eq-chip none"><i>${SK.SLOT_NAMES[sl]}</i>없음</span>`;
      return `<span class="eq-chip" style="--gc:${SK.GRADE_COLOR[t.grade]}"><i>${SK.SLOT_NAMES[sl]}</i>${t.name}</span>`;
    }).join('');
    const bonus = [];
    if (eq.war) bonus.push(`무력+${eq.war}`);
    if (eq.intel) bonus.push(`지력+${eq.intel}`);
    if (eq.leadership) bonus.push(`통솔+${eq.leadership}`);
    if (eq.politics) bonus.push(`정치+${eq.politics}`);
    if (eq.charm) bonus.push(`매력+${eq.charm}`);
    if (eq.move) bonus.push(`이동+${eq.move}`);
    if (eq.rng) bonus.push(`사거리+${eq.rng}`);
    /* v5.29 — 보물 문구가 전장 계산에 실제로 넣는 값 (같은 파서를 쓴다)
       v5.59 — 전장 효과와 내정·외교 효과를 나눠 적는다 (청동령 `징병량 +10%`가
         "전장 적용 징병량 +10%"로 보이던 것을 고쳤다) */
    const fx = SK.heroTreasureFx ? SK.heroTreasureFx(g) : null;
    const sc = fx ? SK.fxScopes(fx) : { battle: [], domestic: [] };
    return `<div class="hi-equip">${rows}</div>${bonus.length ? `<p class="hi-bonus">보물 보정 — ${bonus.join(' · ')}</p>` : '<p class="hi-bonus">보물 보정 — 없음</p>'}
      ${sc.battle.length ? `<p class="hi-bonus hi-fx">${SK.TREASURE_SCOPE_LABEL.battle} — ${sc.battle.join(' · ')}</p>` : ''}
      ${sc.domestic.length ? `<p class="hi-bonus hi-fx">${SK.TREASURE_SCOPE_LABEL.domestic} — ${sc.domestic.join(' · ')}</p>` : ''}`;
  }

  function openTreasures(hero) {
    const s = SK.state;
    hero.equip = hero.equip || {};
    s.treasures = s.treasures || [];
    let slot = 'weapon';
    const m = SK.modal({
      kicker: `${hero.name}의 보물`,
      title: '장비를 갖추다',
      body: '<div id="tr-body"></div>',
      wide: true,
      actions: [
        { label: '← 뒤로', onClick: () => setTimeout(() => showHeroInfo(hero.uid), 40) },
        { label: '닫기', primary: true },
      ],
    });
    const render = () => {
      const bonusLine = (t) => {
        const st = SK.treasureStats(t);
        const b = [];
        if (st.war) b.push(`무력+${st.war}`);
        if (st.intel) b.push(`지력+${st.intel}`);
        if (st.leadership) b.push(`통솔+${st.leadership}`);
        if (st.politics) b.push(`정치+${st.politics}`);
        if (st.charm) b.push(`매력+${st.charm}`);
        if (st.move) b.push(`이동+${st.move}`);
        if (st.rng) b.push(`사거리+${st.rng}`);
        return b.join(' · ');
      };
      /* v5.29 — 문구 → 전장 적용/미적용을 같은 파서 결과로 보여 준다
         v5.30 — 숫자가 없어 기본값으로 옮긴 절도 밝힌다
         v5.59 — 전장 적용과 내정·외교 적용을 두 줄로 나눈다 */
      const fxLine = (t, cls) => {
        const sc = SK.treasureFxScopes(t);
        const notes = SK.treasureFxNotes(t);
        const dflt = SK.treasureFxDefaults(t);
        const line = (label, arr) => (arr.length ? `<span class="tp-fx-line"><b>${label}</b> ${arr.join(' · ')}</span>` : '');
        const body = line(SK.TREASURE_SCOPE_LABEL.battle, sc.battle) + line(SK.TREASURE_SCOPE_LABEL.domestic, sc.domestic);
        if (!body && !notes.length) return '';
        return `<span class="${cls}">${body}${dflt.length ? ` <em class="tr-dflt">(숫자 없는 ${dflt.length}절은 기본값)</em>` : ''}${notes.length ? `<i>미적용: ${notes.join(' / ')}</i>` : ''}</span>`;
      };
      const slots = Object.keys(SK.SLOT_NAMES).map((sl) => {
        const id = hero.equip[sl];
        const t = id ? SK.TREASURE_BY_ID[id] : null;
        return `<button class="tr-slot ${slot === sl ? 'sel' : ''}" data-slot="${sl}" style="--gc:${t ? SK.GRADE_COLOR[t.grade] : '#9a8a66'}">
          <span class="ts-type">${SK.SLOT_NAMES[sl]}</span>
          <b style="color:${t ? SK.GRADE_COLOR[t.grade] : '#9a8a66'}">${t ? t.name : '비어 있음'}</b>
          ${t ? `<em class="ts-grade">${t.grade}</em><span class="ts-bonus">${bonusLine(t)}</span><span class="ts-effect">${t.effect}</span>${fxLine(t, 'ts-fx')}` : ''}
        </button>`;
      }).join('');
      const owned = new Set();
      s.heroes.forEach((h) => Object.values(h.equip || {}).forEach((id) => owned.add(id)));
      const inv = s.treasures.map((id) => SK.TREASURE_BY_ID[id]).filter((t) => t && SK.treasureSlot(t) === slot);
      const list = inv.length ? inv.map((t) => `<button class="tr-item" data-id="${t.id}" style="--gc:${SK.GRADE_COLOR[t.grade]}">
          <span class="tr-grade">${t.grade}</span>
          <div><b>${t.name}</b><span class="tr-bonus">${bonusLine(t)}</span><span class="tr-eff">${t.effect}</span>${fxLine(t, 'tr-fx')}</div>
          <em>장착</em>
        </button>`).join('') : `<p class="tr-empty">${SK.SLOT_NAMES[slot]} 보물이 없습니다. 전장이나 [탐색]으로 얻을 수 있습니다.</p>`;
      const cur = hero.equip[slot] ? `<button class="btn btn-paper tr-unequip" id="tr-unequip">${SK.SLOT_NAMES[slot]} 해제</button>` : '';
      const sum = SK.heroTreasureFx(hero);
      const sumSc = SK.fxScopes(sum);
      const sumLine = [SK.TREASURE_SCOPE_LABEL.battle + (sumSc.battle.length ? ` ${sumSc.battle.join(' · ')}` : ' — 없음'),
        SK.TREASURE_SCOPE_LABEL.domestic + (sumSc.domestic.length ? ` ${sumSc.domestic.join(' · ')}` : ' — 없음')].join(' / ');
      m.el.querySelector('#tr-body').innerHTML = `
        <div class="tr-slots">${slots}</div>
        <div class="tr-sum"><span>${hero.name}의 적용 합계</span><b>${sumLine}</b></div>
        <div class="tr-inv-head"><span>보유 ${SK.SLOT_NAMES[slot]}</span>${cur}</div>
        <div class="tr-list">${list}</div>
        <p class="tr-note">보물은 무기·방어구·명마·병법서 한 자리씩 장착됩니다. 전장이나 [탐색]으로 얻을 수 있습니다.</p>
        <p class="tr-note tr-fxnote"><b>전장 적용</b> 은 공격·방어·책략·치명·회피·반격·회복과 사기·상태이상(기절·혼란·위축·중독·화상·둔화) 판정에 실제로 들어갑니다. <b>내정·외교 적용</b> 은 그 장수가 있는 성의 세수·군량·민심·징병·훈련과 사자·첩보·연구·건축 비용에 들어갑니다. 게임에 그 판정이 없는 문구는 가장 가까운 판정으로 옮겨 적었습니다.</p>
        <p class="tr-note">숫자가 없는 문구는 기본값으로 적용되고 카드에 그 절 수를 적었습니다. <b>내정 수입</b>은 그 장수가 있는 성의 세수, <b>외교 성공률</b>은 사자를 보낸 장수의 협상 확률에 붙습니다.</p>`;
      m.el.querySelectorAll('.tr-slot').forEach((b) => { b.onclick = () => { slot = b.dataset.slot; render(); }; });
      m.el.querySelectorAll('.tr-item').forEach((b) => {
        b.onclick = () => {
          const id = Number(b.dataset.id);
          if (hero.equip[slot]) s.treasures.push(hero.equip[slot]);
          hero.equip[slot] = id;
          s.treasures = s.treasures.filter((x) => x !== id);
          SK.save();
          render();
          SK.toast(`${josa(hero.name, 'i')} ${josa(SK.TREASURE_BY_ID[id].name, 'eul')} 장착했습니다.`);
        };
      });
      const un = m.el.querySelector('#tr-unequip');
      if (un) un.onclick = () => {
        if (!hero.equip[slot]) return;
        s.treasures.push(hero.equip[slot]);
        delete hero.equip[slot];
        SK.save(); render();
      };
    };
    render();
    return m;
  }
  SK.openTreasures = openTreasures;

  /* ══════════════════════════════════════════════════════════════
     v5.81 — 보물 350종 · 한국 175 : 삼국지 175 균형 추첨 (사용자 제보: 한국 보물만 편중)
     원인: 등급 가중치가 일반 = 5로 가장 높은데 일반 35종이 전부 한국 보물이었고,
          진영을 보는 규칙이 없어 일반이 뽑힐 때마다 한국만 나왔다.
     고침: ① 등급을 먼저 뽑고 ② 그 등급 안에서 진영을 최근 획득 기록으로 번갈아 고르며
          ③ 같은 등급·진영 후보가 없을 때만 다른 진영으로 넘어간다. 
          지역·장수 힌트는 '진영을 고른 뒤 같은 진영 후보 안의 가중치'로만 쓴다.
     ══════════════════════════════════════════════════════════════ */
  /* v5.87b — 보물 등급 확률을 '얻는 자리'별로 나누고 고급(S·A — 전설·영웅)을 낮췄다.
     v5.86까지는 한 테이블(전설 2% · 영웅 10%)을 모든 자리가 같이 썼다.
       탐색 0.8%·5.2% · 공방 1.2%·7.0% · 상인 2.0%·9.5% · 성 함락 1.4%·7.5% · 선택지 1.0%·6.0%
     80성을 다 돌며 보물 250종을 다 모으던 속도를 늦추고, 전설은 정말 드물게 만든다. */
  const T_GRADE_W = { '전설': 0.02, '영웅': 0.10, '희귀': 0.30, '일반': 0.58 };   // 옛 기준(호환·기본값)
  const T_GRADE_SRC = {
    explore: { '전설': 0.008, '영웅': 0.052, '희귀': 0.250, '일반': 0.690 },
    workshop: { '전설': 0.012, '영웅': 0.070, '희귀': 0.288, '일반': 0.630 },
    merchant: { '전설': 0.020, '영웅': 0.095, '희귀': 0.315, '일반': 0.570 },
    battle: { '전설': 0.014, '영웅': 0.075, '희귀': 0.281, '일반': 0.630 },
    choice: { '전설': 0.010, '영웅': 0.060, '희귀': 0.270, '일반': 0.660 },
    default: { '전설': 0.012, '영웅': 0.070, '희귀': 0.288, '일반': 0.630 },
  };
  SK.T_GRADE_SRC = T_GRADE_SRC;
  function gradeTableOf(source) { return T_GRADE_SRC[source] || T_GRADE_SRC.default; }
  function treasureOriginLog(s) {
    s.treasureOriginLog = Array.isArray(s.treasureOriginLog) ? s.treasureOriginLog : [];
    return s.treasureOriginLog;
  }
  SK.treasureOriginLog = treasureOriginLog;
  SK.rollTreasureFrom = function (pool, opts) {
    opts = opts || {};
    const s = SK.state;
    if (!Array.isArray(pool) || !pool.length) return null;
    const table = gradeTableOf(opts.source);
    const grades = opts.grades || Object.keys(table);
    let grade = opts.grade;
    if (!grade) {
      const tw = grades.reduce((a, g) => a + (table[g] || 0), 0) || 1;
      let r = Math.random() * tw;
      for (const g of grades) { r -= (table[g] || 0); if (r <= 0) { grade = g; break; } }
      grade = grade || grades[grades.length - 1];
    }
    let cand = pool.filter((t) => t.grade === grade);
    if (!cand.length) cand = pool.slice();
    /* 최근 10개 획득의 진영을 보고 더 적은 쪽을 고른다 (동률이면 무작위) */
    const log = s ? treasureOriginLog(s) : [];
    const recent = log.slice(-10);
    const krN = recent.filter((o) => o === 'korea').length;
    const skN = recent.filter((o) => o === 'threeKingdoms').length;
    let origin = opts.forceOrigin;
    if (!origin) origin = krN < skN ? 'korea' : (skN < krN ? 'threeKingdoms' : (Math.random() < 0.5 ? 'korea' : 'threeKingdoms'));
    let list = cand.filter((t) => (t.origin || 'threeKingdoms') === origin);
    if (!list.length) {
      origin = origin === 'korea' ? 'threeKingdoms' : 'korea';
      list = cand.filter((t) => (t.origin || 'threeKingdoms') === origin);
    }
    if (!list.length) list = cand;
    /* 지역·장수 힌트 가중치 — 같은 진영 후보 안에서만 완만하게 작용한다 */
    const names = opts.names || [];
    const cityName = String(opts.cityName || '').replace(' 요새', '').replace(' 관문', '');
    const weights = list.map((t) => {
      let b = 1;
      const hint = String(t.dropHint || '');
      if (names.some((n) => n && hint.includes(n))) b = 6;
      else if (cityName && hint.includes(cityName)) b = 4;
      else if (SK.treasureWhere && cityName) {
        const w = SK.treasureWhere(t);
        if (w.regions.some((r) => r.cities.some((nm) => String(nm).replace(' 요새', '').replace(' 관문', '') === cityName))) b = 2;
      }
      return b;
    });
    const total = weights.reduce((a, b) => a + b, 0);
    let pick = list[0], r = Math.random() * total;
    for (let i = 0; i < list.length; i++) { r -= weights[i]; if (r <= 0) { pick = list[i]; break; } }
    if (s && pick) {
      log.push(pick.origin || 'threeKingdoms');
      while (log.length > 20) log.shift();
    }
    return pick;
  };

  SK.rollTreasure = function (names, cityName) {
    if (!SK.TREASURES.length) return null;
    const s = SK.state;
    if (Math.random() > 0.62) return null;
    const owned = new Set(s.treasures || []);
    s.heroes.forEach((h) => Object.values(h.equip || {}).forEach((id) => owned.add(id)));
    /* v5.36 — 고증 전용 보물은 주인 장수를 격파했을 때만 후보에 오른다 */
    const pool = SK.TREASURES.filter((t) => !owned.has(t.id) && sigOwnerDown(t, names));
    if (!pool.length) return null;
    const pick = SK.rollTreasureFrom(pool, { names, cityName, source: 'battle' });
    if (!pick) return null;
    s.treasures.push(pick.id);
    if (SK.codexTreasure) SK.codexTreasure(pick.id);
    return pick;
  };

  /* ───────────── 장수 명부 (Koei풍 표) ───────────── */
  const ROSTER_COLS = [
    { key: 'name', label: '이름', w: 'wide', sort: (h) => h.name },
    /* v5.64 — 이름 옆 레벨 열. Lv.10/20/30 병종 책략 해금까지 얼마나 남았는지 한눈에 보이게
       배지 안에 다음 해금까지의 진행 막대를 함께 그린다(rsLvCell). */
    { key: 'lv', label: '레벨', num: true, sort: (h) => h.lv || 1 },
    /* v5.89 — 능력치 정렬도 보물 보정을 더한 실제 값(statSum)으로 */
    { key: 'tong', label: '통솔', num: true, sort: (h) => statSum(h, 'tong').total },
    { key: 'wu', label: '무력', num: true, sort: (h) => statSum(h, 'wu').total },
    { key: 'ji', label: '지략', num: true, sort: (h) => statSum(h, 'ji').total },
    { key: 'pol', label: '정치', num: true, sort: (h) => statSum(h, 'pol').total },
    { key: 'cha', label: '매력', num: true, sort: (h) => statSum(h, 'cha').total },
    { key: 'loyal', label: '충성', num: true, sort: (h) => (h.loyal == null ? 100 : h.loyal) },
    { key: 'role', label: '직책', sort: (h) => roleOf(h) },
    { key: 'city', label: '위치', sort: (h) => (CITY[h.city] || {}).name || '' },
  ];

  /* v5 — 나이 (세는나이: 올해 - 태어난 해 + 1). 태어난 해를 모르면 0 */
  function heroAge(h) {
    if (!h) return 0;
    const g = h.genId ? SK.GEN_BY_ID[h.genId] : SK.GEN_BY_NAME[h.name];
    if (!g) return 0;
    const yr = SK.state ? Number(SK.state.eraYear || 190) : 190;
    return SK.ageOf ? SK.ageOf(g, yr) : 0;
  }
  SK.heroAge = heroAge;

  /* v5.64 — 장수 명부 레벨 칸: `Lv.12` 배지 + 다음 해금(Lv.10/20/30)까지의 진행 막대.
     이미 그 레벨이면 금테(`now`), 30 이상이면 모두 해금(`max`)으로 표시한다. */
  const LV_TIERS = [1, 10, 20, 30];
  function lvCellInfo(lv) {
    const L = Math.max(1, Number(lv) || 1);
    const next = LV_TIERS.find((t) => t > L) || 0;
    const prev = LV_TIERS.filter((t) => t <= L).pop() || 1;
    const pct = next ? Math.max(0, Math.min(100, Math.round((L - prev) / (next - prev) * 100))) : 100;
    const need = next ? next - L : 0;
    const near = next > 0 && need <= 2;
    const title = next
      ? `Lv.${L} · 다음 책략 해금 Lv.${next}까지 ${need}`
      : `Lv.${L} · 병종 책략 모두 해금`;
    return { lv: L, next, pct, need, near, max: !next, now: LV_TIERS.indexOf(L) >= 0 && L > 1, title };
  }
  SK.lvCellInfo = lvCellInfo;
  function rsLvCell(h) {
    const i = lvCellInfo(h.lv);
    const cls = ['rs-lv', i.max ? 'max' : '', i.now ? 'now' : '', i.near && !i.now ? 'near' : ''].filter(Boolean).join(' ');
    return `<span class="${cls}" title="${i.title}"><b>Lv.${i.lv}</b>`
      + `<i class="rs-lv-bar"><em style="width:${i.pct}%"></em></i></span>`;
  }

  function roleOf(h) {
    const s = SK.state;
    const f = s.factions[PF()] || {};
    if (h.name === f.lord) return '군주';
    const cs = s.cities[h.city];
    if (cs && cs.governor === h.uid) return '태수';
    if (cs && cs.advisor === h.uid) return '군사';
    if (cs && cs.governor == null) {
      const peers = s.heroes.filter((x) => x.city === h.city);
      if (peers.length) {
        const top = peers.slice().sort((a, b) => (b.pol * 0.6 + b.tong * 0.4) - (a.pol * 0.6 + a.tong * 0.4))[0];
        if (top.uid === h.uid) return '태수';
      }
    }
    return '일반';
  }
  SK.roleOf = roleOf;

  function openRoster(tab) {
    let cur = tab || 'gen';
    let sortKey = 'tong';
    let dir = -1;
    let cityFilter = null;      // v5.52 — 성(거점)별 필터 칩

    const m = SK.modal({
      kicker: '내 장수',
      title: '장수 명부',
      body: `<div class="roster">
        <div class="rs-tabs">
          <button data-t="gen" class="on">장수</button>
          <button data-t="item">보물</button>
          <button data-t="map">배치</button>
        </div>
        <div class="rs-body" id="rs-body"></div>
      </div>`,
      wide: true,
      actions: [{ label: '닫기', primary: true }],
      dismissible: true,
    });

    function rows() {
      const list = SK.state.heroes.filter((h) => !cityFilter || h.city === cityFilter).slice();
      const col = ROSTER_COLS.find((c) => c.key === sortKey) || ROSTER_COLS[0];
      list.sort((a, b) => {
        const va = col.sort(a), vb = col.sort(b);
        if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir;
        return String(va).localeCompare(String(vb), 'ko') * dir;
      });
      return list;
    }

    /* v5.52 — 성(거점)별 필터 칩 — 표 바로 위에서 한 번에 거른다 */
    function cityChips() {
      const s = SK.state;
      const counts = {};
      s.heroes.forEach((h) => { counts[h.city] = (counts[h.city] || 0) + 1; });
      const mine = (id) => (s.cities[id] && s.cities[id].owner === PF() ? 1 : 0);
      const isCap = (id) => ((CITY[id] || {}).type === 'capital' ? 1 : 0);
      const ids = Object.keys(counts).sort((a, b) => {
        if (mine(a) !== mine(b)) return mine(b) - mine(a);
        if (isCap(a) !== isCap(b)) return isCap(b) - isCap(a);
        return (counts[b] - counts[a]) || String((CITY[a] || {}).name || '').localeCompare(String((CITY[b] || {}).name || ''), 'ko');
      });
      const all = s.heroes.length;
      return `<div class="rs-citybar">
        <button type="button" class="rs-citychip ${cityFilter ? '' : 'on'}" data-city="">전체 <b>${all}</b></button>
        ${ids.map((id) => `<button type="button" class="rs-citychip ${cityFilter === id ? 'on' : ''}" data-city="${id}">${(CITY[id] || {}).name || id} <b>${counts[id]}</b></button>`).join('')}
      </div>`;
    }

    function renderGen() {
      const list = rows();
      const head = ROSTER_COLS.map((c) => `<button class="rs-th ${c.num ? 'num' : ''} ${sortKey === c.key ? 'on' : ''}" data-k="${c.key}">${c.label}${sortKey === c.key ? `<i class="rs-arrow">${dir < 0 ? '▲' : '▼'}</i>` : ''}</button>`).join('');
      const body = list.map((h) => `<button class="rs-row" data-uid="${h.uid}">
          <span class="rs-name"><img class="${SK.tcls(h)}" src="${SK.ptSrc(h.portrait)}" alt="">${SK.supBadge(h.name, 'crown')}
            <span class="rs-nm"><span class="rs-nm-top"><b>${h.name}</b></span>
              <em class="rs-cls">${(SK.CLASSES[h.cls] || {}).name || '장수'}</em></span></span>
          ${rsLvCell(h)}
          ${statCellRO(h, 'tong')}
          ${statCellRO(h, 'wu')}
          ${statCellRO(h, 'ji')}
          ${statCellRO(h, 'pol', true)}
          ${statCellRO(h, 'cha', true)}
          <span class="rs-num dim">${h.loyal == null ? 100 : h.loyal}</span>
          <span class="rs-role r-${roleOf(h)}">${roleOf(h)}</span>
          <span class="rs-city">${(CITY[h.city] || {}).name || '-'}</span>
        </button>`).join('');
      m.el.querySelector('#rs-body').innerHTML = `${cityChips()}<div class="rs-table">
          <div class="rs-head">${head}</div>
          <div class="rs-rows">${body || '<p class="rs-empty">아직 휘하에 장수가 없습니다. 주점에서 인재를 등용하세요.</p>'}</div>
        </div>
        <p class="rs-note">머리글 정렬 · Lv.10·20·30 병종 책략 해금 · 장수를 누르면 상세</p>`;
      m.el.querySelectorAll('.rs-citychip').forEach((b) => {
        b.onclick = () => { cityFilter = b.dataset.city || null; renderGen(); };
      });
      m.el.querySelectorAll('.rs-th').forEach((b) => {
        b.onclick = () => {
          const k = b.dataset.k;
          if (sortKey === k) dir = -dir;
          else { sortKey = k; dir = (k === 'name' || k === 'role' || k === 'city') ? 1 : -1; }
          renderGen();
        };
      });
      m.el.querySelectorAll('.rs-row').forEach((b) => {
        b.onclick = () => { m.close(); setTimeout(() => showHeroInfo(b.dataset.uid), 40); };
      });
    }

    function renderItem() {
      const s = SK.state;
      const owned = new Set();
      s.heroes.forEach((h) => Object.values(h.equip || {}).forEach((id) => owned.add(id)));
      const inv = (s.treasures || []).map((id) => SK.TREASURE_BY_ID[id]).filter(Boolean);
      const rowsHtml = s.heroes.map((h) => {
        const chips = Object.keys(SK.SLOT_NAMES).map((sl) => {
          const t = SK.TREASURE_BY_ID[(h.equip || {})[sl]];
          return t ? `<span class="eq-chip" style="--gc:${SK.GRADE_COLOR[t.grade]}">${t.name}</span>` : '';
        }).join('');
        return `<button class="rs-item" data-uid="${h.uid}">
          <img class="${SK.tcls(h)}" src="${SK.ptSrc(h.portrait)}" alt="">
          <div><b>${h.name}</b><span>${chips || '<em class="eq-none">장비 없음</em>'}</span></div>
          <em>관리 ▸</em>
        </button>`;
      }).join('');
      m.el.querySelector('#rs-body').innerHTML = `<div class="rs-inv"><b>보관 중인 보물 ${inv.length}점 <em>칩을 누르면 자세히</em></b>
          <span>${inv.map((t) => `<button type="button" class="rs-inv-chip" data-tid="${t.id}" style="--gc:${SK.GRADE_COLOR[t.grade]}">${t.name}</button>`).join('') || '없음'}</span></div>
        <div class="rs-items">${rowsHtml}</div>`;
      m.el.querySelectorAll('.rs-inv-chip').forEach((b) => {
        b.onclick = () => openStoredTreasure(b.dataset.tid);
      });
      m.el.querySelectorAll('.rs-item').forEach((b) => {
        b.onclick = () => {
          const h = SK.state.heroes.find((x) => x.uid === b.dataset.uid);
          m.close();
          setTimeout(() => openTreasures(h), 40);
        };
      });
      void owned;
    }

    function renderMap() {
      const s = SK.state;
      const ids = SK.CITY_LIST.filter((c) => s.cities[c.id].owner === PF())
        .sort((a, b) => (CITY[b.id].type === 'capital' ? 1 : 0) - (CITY[a.id].type === 'capital' ? 1 : 0));
      const html = ids.map((c) => {
        const cs = s.cities[c.id];
        const gens = s.heroes.filter((h) => h.city === c.id);
        return `<button class="rs-citycard" data-c="${c.id}">
          <span class="rc-badge" style="background:${SK.factionColor(PF())}">${cityLevel(cs)}</span>
          <div class="rc-main"><b>${c.name}</b>
            <span>인구 ${fmt(Math.round(cs.pop))} · 병력 ${fmt(cs.troops)}/${fmt(cityCap(cs))} · 민심 ${Math.round(cs.loyalty)}</span></div>
          <span class="rc-gens">${gens.length}명</span>
        </button>`;
      }).join('');
      m.el.querySelector('#rs-body').innerHTML = `<div class="rs-map">${html}</div>`;
      m.el.querySelectorAll('.rs-citycard').forEach((b) => {
        b.onclick = () => { m.close(); setTimeout(() => { SK.openCity(b.dataset.c); }, 40); };
      });
    }

    function render() {
      m.el.querySelectorAll('.rs-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === cur));
      if (cur === 'gen') renderGen();
      else if (cur === 'item') renderItem();
      else renderMap();
    }
    m.el.querySelectorAll('.rs-tabs button').forEach((b) => {
      b.onclick = () => { cur = b.dataset.t; render(); };
    });
    render();
    return m;
  }
  SK.openRoster = openRoster;

  /* 계열별 초상화 오라 색 — 위 파랑 · 촉 옥빛 초록 · 오 크림슨 · 한국 금/틸 · 군웅 보랏빛/호박 */
  const GROUP_AURA = { '위': '#3B82F6', '촉': '#22A06B', '오': '#DC2626', '한국': '#D4A017', '군웅': '#8B5CF6' };
  function genAura(genId, name) {
    const g = genId ? SK.GEN_BY_ID[genId] : (name ? SK.GEN_BY_NAME[name] : null);
    const grp = g ? genPoolGroup(g) : '군웅';
    return GROUP_AURA[grp] || GROUP_AURA['군웅'];
  }
  SK.genAura = genAura;

  /* ══════════════════════════════════════════════════════════════
     v5.82 — 장수 세부창의 필살기 설명란
     이름 · 등급(S/A) · 한 줄 효과 · 대사 를 hi-passive 아래에 나란히 보여 준다.
     ══════════════════════════════════════════════════════════════ */
  function ultBoxHTML(name, tier) {
    const spec = SK.ULTIMATES && SK.ULTIMATES[name];
    if (!spec) return '';
    const t = spec.tier || (tier === 'A' ? 'A' : 'S');
    const desc = spec.desc || (SK.ultDescText ? SK.ultDescText(spec) : '고유 필살기');
    const line = spec.q ? `<p class="hu-line">“${spec.q}”</p>` : '';
    const once = t === 'A' ? '전투당 1회 · A급' : '전투당 1회';
    return `<div class="hi-ultimate t${t}">
      <span>필살기 <i class="hu-tier t${t}">${t}급</i><em class="hu-once">${once}</em></span>
      <b>「${spec.n}」</b>
      <p>${desc}</p>
      ${line}
    </div>`;
  }
  SK.ultBoxHTML = ultBoxHTML;

  function showHeroInfo(uid, opts) {
    const g = SK.state.heroes.find((h) => h.uid === uid);
    if (!g) return;
    const C = SK.CLASSES[g.cls];
    const hpM = maxHpOf(g.cls, g.lv), mpM = maxMpOf(g.cls, g.lv);
    /* v5.10 — 보물 보정을 합친 실제 능력치 (+N 표시)와 공훈치 */
    const eq = SK.equipBonus(g);
    const attrs = [
      { k: '통솔', v: g.tong, add: eq.leadership },
      { k: '무력', v: g.wu, add: eq.war },
      { k: '지력', v: g.ji, add: eq.intel },
      { k: '정치', v: g.pol || 60, add: eq.politics },
      { k: '매력', v: g.cha || 60, add: eq.charm },
    ].map((a) => `<div><span>${a.k}</span><b>${a.v + a.add}${a.add ? `<em class="hi-plus">(+${a.add})</em>` : ''}</b></div>`).join('');
    const merit = SK.meritOf(g);
    const nxOffice = SK.nextOfficeOf ? SK.nextOfficeOf(g) : null;
    const meritLine = `<p class="hi-merit">공훈치 <b>${fmt(merit)}</b>${nxOffice ? ` <em>· ${nxOffice.name}까지 ${fmt(Math.max(0, nxOffice.merit - merit))} 남음 (공훈 ${fmt(nxOffice.merit)})</em>` : ' <em>· 최고 관직</em>'}</p>`;
    const gag = SK.gagOf ? SK.gagOf(g.name, g.cls, g.tier) : '';
    /* v5.62 — 성 내정의 장수 상세에도 병종 책략 4종을 모두 보여 준다.
       이 장수 레벨에 아직 안 열린 기술은 흐리게 + `🔒 Lv.N 해금` 배지로 남긴다. */
    const skRows = (SK.allSkillsOf ? SK.allSkillsOf(g.cls) : []).map((k) => {
      const sk = SK.SKILLS[k];
      const need = SK.skillLockLv ? SK.skillLockLv(k, g.lv) : 0;
      const state = need > 0 ? ' lock' : ((g.mp || 0) < sk.mp ? ' off' : '');
      const badge = need > 0 ? `<em class="sk-lock">🔒 Lv.${need} 해금</em>` : '';
      const rng = sk.radius ? `반경 ${sk.radius}` : `사거리 ${sk.range || 1}`;
      return `<div class="skill-row${state}"><span class="sk-mp">${sk.mp}</span>
        <div><b>${sk.name}${badge}<em class="sk-rng">${rng}</em></b><span>${sk.desc || ''}</span></div></div>`;
    }).join('');
    SK.modal({
      title: `${g.name}<em class="hi-lv">Lv.${g.lv}</em>`,          body: `<div class="hi-gag">
        <span class="gg-tag">꼬마영웅 개그 한마디</span>
        <p class="gg-line">“${gag}”</p>
      </div>
      <div class="hero-info">
        <div class="hi-portrait tf ${SK.tcls(g)}"><img src="${SK.ptSrc(g.portrait)}" alt=""></div>
        <div class="hi-body">
          <p class="hi-cls">${SK.classTitle(g.cls, g.lv)} · ${C.role}${g.tier ? ` · ${g.tier}급` : ''}</p>
          ${(SK.PASSIVES && SK.PASSIVES[g.name]) ? `<div class="hi-passive"><span>고유 특기 <i class="gp-tier t${(g.tier || SK.PASSIVES[g.name].tier || 'C')}">${g.tier || SK.PASSIVES[g.name].tier || 'C'}급</i></span><b>${SK.PASSIVES[g.name].title}</b><p>${SK.PASSIVES[g.name].effect}</p>${SK.PASSIVES[g.name].applied ? `<p class="hi-passive-applied">${SK.PASSIVES[g.name].applied}</p>` : ''}</div>` : ''}
          ${ultBoxHTML(g.name, g.tier)}
          <div class="hi-exp"><i style="width:${Math.min(100, Math.round((g.exp || 0) / SK.expNeed(g.lv) * 100))}%"></i><em>EXP ${g.exp || 0} / ${SK.expNeed(g.lv)}</em></div>
          <p class="hi-next">${SK.nextPromo(g.lv) ? `다음 승급 Lv.${SK.nextPromo(g.lv)} · ${SK.PROMO[g.cls] ? SK.PROMO[g.cls].names[Math.min(4, SK.PROMO[g.cls].names.length - 1)] : ''}` : '최고 승급 단계'}</p>
          <div class="hi-bars"><span class="hi-hp">출진 최소 ${fmt(SK.DEPLOY_MIN)} · 기본 ${fmt(SK.DEPLOY_BASE)} / 상한 <b>${SK.troopCapOf(g).toLocaleString('ko-KR')}</b></span><span class="hi-mp">MP ${g.mp}/${mpM}</span></div>
          <p class="hi-cap-note">지휘 상한 내역 — 기본 ${fmt(SK.troopCapParts(g).base)} + 레벨 +${fmt(SK.troopCapParts(g).lvBonus)} + 관직 +${fmt(SK.troopCapParts(g).officeBonus)}${SK.troopCapParts(g).isLord ? ` + 명성 +${fmt(SK.troopCapParts(g).fameBonus)}` : ''} (최대 ${fmt(SK.troopCapParts(g).capMax)})</p>
          <div class="hi-attrs five">${attrs}</div>
          ${equipLines(g)}
          ${meritLine}
          <p class="hi-desc">${C.desc}</p>
          ${skRows ? `<div class="hi-skills"><p class="hi-skills-head">보유 책략 <em>Lv.${g.lv}</em></p><div class="skill-list">${skRows}</div></div>` : ''}
          ${bondLines(g.name)}
          <p class="hi-quote">“${SK.quoteOf(g.name, 'deploy') || '필승을 기원한다.'}”</p>
        </div>
      </div>`,
      actions: [
        ...(opts && opts.noBack ? [] : [{ label: '← 뒤로', onClick: () => setTimeout(() => openRoster('gen'), 40) }]),
        { label: '보물', onClick: () => openTreasures(g) },
        { label: '지휘 상한', onClick: () => openOfficeGuide(g) },
        ...(SK.state.cities[g.city] && SK.state.cities[g.city].owner === PF()
          ? [{ label: '전출', onClick: () => openTransfer(g) }] : []),
        { label: '닫기', primary: true },
      ],
    });
  }
  SK.showHeroInfo = showHeroInfo;

  function openTransfer(g) {
    const s = SK.state;
    if (SK.corpsGuard && SK.corpsGuard(g.city)) return;
    const towns = SK.CITY_LIST.filter((c) => s.cities[c.id].owner === PF() && c.id !== g.city);
    if (!towns.length) { SK.toast('옮겨 갈 다른 성이 없습니다.'); return; }
    const rows = towns.map((c) => `<button class="target-card" data-c="${c.id}">
      <span class="tc-flag" style="background:${SK.factionColor(PF())}">${SK.markOf(SK.factionInfo(PF()))}</span>
      <div class="tc-main"><b>${c.name}</b><span>${typeName(c.type)} · 주둔 ${s.heroes.filter((h) => h.city === c.id).length}명</span></div>
      <span class="tc-troops"><span>수비병</span><b>${fmt(s.cities[c.id].troops)}</b></span>
      <span class="tc-go">▸</span></button>`).join('');
    const m = SK.modal({ kicker: `${g.name} 이동`, title: '어느 성으로 갈까', body: `<div class="target-list">${rows}</div>`, chest: true, actions: [{ label: '취소' }], wide: true });
    m.el.querySelectorAll('.target-card').forEach((b) => {
      b.onclick = () => {
        const dest = b.dataset.c;
        /* v5.88 — 장수 이동도 한 칸에 한 달. 이동 중에는 어느 성에도 주둔하지 않는다 */
        const turns = transitTurns(g.city, dest);
        const fromId = g.city;
        releaseDuty(fromId, g.uid);
        if (s.cities[fromId]) {
          if (s.cities[fromId].governor === g.uid) s.cities[fromId].governor = null;
          if (s.cities[fromId].advisor === g.uid) s.cities[fromId].advisor = null;
        }
        transitPush(s, { kind: 'hero', from: fromId, to: dest, left: turns, total: turns, heroes: [g.uid] });
        enforceLordGovernor(s);
        syncPlayerCapital(s);
        SK.save();
        m.close();
        SK.toast(`${josa(g.name, 'i')} ${josa(CITY[dest].name, 'euro')} 가는 길에 올랐습니다 — ${turns}개월 뒤 도착.`);
        if (document.querySelector('#screen-city.active')) SK.openCity(s.lastCity);
      };
    });
  }
  SK.openTransfer = openTransfer;

  /* v5.11 — 인사·탐색의 [장수 전출] 바로가기: 이 성 장수를 골라 다른 성으로
     v5.33 — 여러 명을 체크해 한 번에 옮긴다(사용자 제보 '장수이동도 복수선택 가능케').
     · 전체 / 대기만 / 선택 해제 버튼, 고른 수가 버튼에 바로 뜬다
     · 건물 담당·부장·연병장 수련·태수·군사 자리는 옮길 때 자동으로 비운다(releaseDuty + governor/advisor)
     · 행군·지원군 파견 중인 장수는 목록에서 잠그고, 정원(99명)을 넘으면 남는 사람은 그대로 둔다 */
  function canMoveHero(g) { return !!(g && !g.marchId && !g.rfgTo && !g.transitTo); }
  function doTransferMany(fromId, destId, list) {
    const s = SK.state;
    const src = s.cities[fromId], dst = s.cities[destId];
    if (!src || !dst) return { moved: [], stayed: [], turns: 0 };
    const inDest = s.heroes.filter((h) => h.city === destId && !h.transitTo).length;
    let room = Math.max(0, 99 - inDest);
    const moved = [], stayed = [];
    const uids = [];
    list.forEach((g) => {
      if (!g || !canMoveHero(g)) { stayed.push(g && g.name); return; }
      if (room <= 0) { stayed.push(g.name); return; }
      releaseDuty(fromId, g.uid);
      if (src.governor === g.uid) src.governor = null;
      if (src.advisor === g.uid) src.advisor = null;
      if (dst.governor === g.uid) dst.governor = null;
      if (dst.advisor === g.uid) dst.advisor = null;
      uids.push(g.uid);
      moved.push(g.name);
      room -= 1;
    });
    /* v5.88 — 한 명씩 바로 옮기지 않고, 길이 걸리는 만큼 달이 지나 도착한다 */
    const turns = moved.length ? transitTurns(fromId, destId) : 0;
    if (moved.length) {
      transitPush(s, { kind: 'hero', from: fromId, to: destId, left: turns, total: turns, heroes: uids });
      enforceLordGovernor(s);
      syncPlayerCapital(s);
      SK.save();
    }
    return { moved, stayed: stayed.filter(Boolean), turns };
  }
  SK.doTransferMany = doTransferMany;

  /* ══════════════════════════════════════════════════════════════
     v5.89 — [장수 데려오기] 다른 아군 성의 장수를 이 성으로 소환
     · 전출(이 성 → 다른 성)의 반대 방향. 인사·탐색 메뉴에 둔다.
     · 이동은 전출과 같은 transitQueue — 1칸 = 1개월, 도착해야 이 성 장수가 된다.
     · 오는 동안은 어느 성에도 주둔하지 않는다(cityGens 제외, '이동 중').
     ══════════════════════════════════════════════════════════════ */
  function summonCandidates(cityId) {
    const s = SK.state;
    if (!s || !cityId || !Array.isArray(s.heroes)) return [];
    const moving = new Set();
    (s.transitQueue || []).forEach((e) => (e.heroes || []).forEach((uid) => moving.add(String(uid))));
    return s.heroes.filter((h) => h && h.city && String(h.city) !== String(cityId)
      && s.cities[h.city] && s.cities[h.city].owner === PF()
      && !h.marchId && !h.rfgTo && !h.captured && !h.transitTo && !moving.has(String(h.uid)));
  }
  SK.summonCandidates = summonCandidates;

  function doSummon(cityId, uid) {
    const s = SK.state;
    const h = (s.heroes || []).find((x) => x.uid === uid);
    const dst = s.cities[cityId];
    if (!h || !dst || !summonCandidates(cityId).some((x) => x.uid === uid)) return false;
    const from = h.city;
    const turns = Math.max(1, transitTurns(from, cityId));
    releaseDuty(from, h.uid);
    const src = s.cities[from];
    if (src) {
      if (src.governor === h.uid) src.governor = null;
      if (src.advisor === h.uid) src.advisor = null;
    }
    transitPush(s, { kind: 'hero', from: from, to: cityId, left: turns, total: turns, heroes: [h.uid] });
    enforceLordGovernor(s);
    syncPlayerCapital(s);
    SK.save();
    SK.sfx.play('month');
    SK.toast(`${josa(h.name, 'eul')} ${josa(CITY[cityId].name, 'euro')} 데려옵니다 — ${turns}개월 뒤 도착.`);
    return true;
  }
  SK.doSummon = doSummon;

  function openSummon(cityId) {
    if (SK.corpsGuard && SK.corpsGuard(cityId)) return;
    const list = summonCandidates(cityId);
    if (!list.length) { SK.toast('데려올 수 있는 다른 내 성 장수가 없습니다.'); return; }
    const rows = list.map((h) => {
      const t = Math.max(1, transitTurns(h.city, cityId));
      const v = (k) => { const r = statSum(h, k); return `${r.total}${r.add ? `<em class="sd-up">+${r.add}</em>` : ''}`; };
      return `<button class="target-card" type="button" data-summon="${h.uid}">
        <img class="tc-portrait ${SK.tcls(h)}" src="${SK.ptSrc(h.portrait)}" alt="">
        <div class="tc-main"><b>${h.name}</b><span>${CITY[h.city].name} · ${SK.classTitle(h.cls, h.lv)} · 통${v('tong')} 무${v('wu')} 지${v('ji')}</span></div>
        <span class="tc-troops"><span>이동</span><b>${t}개월</b></span>
        <span class="tc-go">▸</span></button>`;
    }).join('');
    const m = SK.modal({
      kicker: `${CITY[cityId].name} 인사`, title: `장수 데려오기 → ${CITY[cityId].name}`,
      body: `<p class="talent-note">다른 내 성에 있는 장수를 이 성으로 불러옵니다. <b>1칸에 한 달</b>이 걸리고, 오는 동안은 어느 성에도 주둔하지 않습니다(이동 중). 건물 담당·태수·군사 자리는 떠날 때 비웁니다.</p>
        <div class="target-list pick-scroll">${rows}</div>`,
      wide: true, actions: [{ label: '닫기' }],
    });
    m.el.querySelectorAll('[data-summon]').forEach((b) => {
      b.onclick = () => {
        if (doSummon(cityId, b.dataset.summon)) {
          m.close();
          openSummon(cityId);
          if (document.querySelector('#screen-city.active')) renderCityGens(SK.state.lastCity);
        }
      };
    });
  }
  SK.openSummon = openSummon;

  function openTransferDest(fromId, uids) {
    const s = SK.state;
    const list = uids.map((uid) => s.heroes.find((h) => h.uid === uid)).filter(Boolean);
    if (!list.length) { SK.toast('옮길 장수를 고르세요.'); return; }
    const towns = SK.CITY_LIST.filter((c) => s.cities[c.id].owner === PF() && c.id !== fromId);
    if (!towns.length) { SK.toast('옮겨 갈 다른 성이 없습니다.'); return; }
    /* v5.36 — 목적지도 지도에서 고른다 (정원 99명이 찬 성은 흐리게) */
    const ids = [], chips = {};
    towns.forEach((c) => {
      const n = s.heroes.filter((h) => h.city === c.id).length;
      if (n >= 99) return;
      ids.push(c.id);
      chips[c.id] = `주둔 ${n}`;
    });
    if (!ids.length) { SK.toast('옮겨 갈 성이 모두 정원(99명)입니다.'); return; }
    const names = list.map((g) => g.name).join(' · ');
    const ok = pickCityOnMap({
      kicker: `${CITY[fromId].name} 인사`,
      title: `${list.length}명을 어느 성으로 보낼까`,
      hint: `${names}<br>금빛 성을 누르세요. 배지는 지금 그 성에 주둔한 장수 수입니다.`,
      origin: fromId, ids, chips,
      block: '지금은 이 성으로 옮길 수 없습니다.',
      onPick: (id) => transferTo(fromId, id, list),
    });
    if (!ok) SK.toast('옮겨 갈 성이 없습니다.');
  }
  /* 고른 성으로 실제 전출하고, 안내를 띄운 뒤 출발 성 화면으로 돌아온다 */
  function transferTo(fromId, dest, list) {
    const res = doTransferMany(fromId, dest, list);
    if (res.moved.length) {
      SK.sfx.play('drum');
      SK.toast(`${res.moved.length === 1 ? res.moved[0] : res.moved.join('·') + ' ' + res.moved.length + '명'} → ${josa(CITY[dest].name, 'euro')} 가는 길에 올랐습니다 — ${res.turns}개월 뒤 도착.`);
    }
    if (res.stayed.length) SK.toast(`${res.stayed.join(' · ')}은(는) 이번에 옮기지 못했습니다(행군 중이거나 정원 초과).`);
    if (SK.state.cities[fromId] && SK.state.cities[fromId].owner === PF()) SK.openCity(fromId);
    else SK.showMap();
  }
  SK.openTransferDest = openTransferDest;

  function openTransferPick(cityId) {
    if (SK.corpsGuard && SK.corpsGuard(cityId)) return;
    const s = SK.state;
    const gens = cityGens(cityId).slice().sort((a, b) => {
      const da = dutyLabelOf(cityId, a) ? 1 : 0, db = dutyLabelOf(cityId, b) ? 1 : 0;
      return da - db || (b.wu + b.ji + b.pol) - (a.wu + a.ji + a.pol);
    });
    if (!gens.length) { SK.toast('이 성에 옮길 장수가 없습니다.'); return; }
    const sel = new Set();
    const rows = gens.map((h) => {
      const locked = !canMoveHero(h);
      const duty = dutyLabelOf(cityId, h);
      const tags = [SK.classTitle(h.cls, h.lv), `Lv.${h.lv}`, duty || '', h.uid === s.cities[cityId].governor ? '태수' : '', h.uid === s.cities[cityId].advisor ? '군사' : '', locked ? '행군 중' : '']
        .filter(Boolean).join(' · ');
      return `<div class="crew-row" data-u="${h.uid}" ${locked ? 'data-locked="1"' : ''}>
          <img class="${SK.tcls(h)}" src="${SK.ptSrc(h.portrait)}" alt="">
          <div class="cw-main"><b>${h.name}</b><span>${tags}</span></div>
          <button class="onoff" data-pick="${h.uid}" ${locked ? 'disabled' : ''}>고르기</button>
        </div>`;
    }).join('');
    const m = SK.modal({
      kicker: `${CITY[cityId].name} 인사`, title: '누구를 전출할까', wide: true,
      body: `<p class="talent-note">여러 명을 한 번에 고를 수 있습니다. 고른 장수의 건물 담당·태수·군사 자리는 옮길 때 비워집니다.</p>
        <div class="tr-bar"><button class="tr-mini" data-sel="all">전체</button><button class="tr-mini" data-sel="idle">대기만</button><button class="tr-mini" data-sel="none">선택 해제</button><span class="tr-count" id="tr-count">0명 선택</span></div>
        <div class="crew-list" id="tr-list">${rows}</div>`,
      actions: [{ label: '취소' }, { label: '0명 이동', primary: true, keepOpen: true, onClick: () => {
        if (!sel.size) { SK.toast('옮길 장수를 고르세요.'); return; }
        const uids = gens.filter((h) => sel.has(h.uid)).map((h) => h.uid);
        m.close();
        openTransferDest(cityId, uids);
      } }],
    });
    const primary = m.el.querySelector('.modal-actions .btn-primary');
    const countEl = m.el.querySelector('#tr-count');
    const paint = () => {
      m.el.querySelectorAll('[data-pick]').forEach((b) => {
        const on = sel.has(b.dataset.pick);
        b.classList.toggle('on', on);
        b.textContent = on ? '선택됨' : '고르기';
      });
      m.el.querySelectorAll('.crew-row').forEach((row) => row.classList.toggle('sel', sel.has(row.dataset.u)));
      if (countEl) countEl.textContent = `${sel.size}명 선택`;
      if (primary) {
        primary.textContent = sel.size ? `${sel.size}명 이동` : '0명 이동';
        primary.disabled = !sel.size;
        primary.classList.toggle('off', !sel.size);
      }
    };
    m.el.querySelectorAll('[data-pick]').forEach((b) => {
      b.onclick = () => {
        if (b.disabled) return;
        const uid = b.dataset.pick;
        if (sel.has(uid)) sel.delete(uid); else sel.add(uid);
        paint();
      };
    });
    m.el.querySelectorAll('[data-sel]').forEach((b) => {
      b.onclick = () => {
        const mode = b.dataset.sel;
        sel.clear();
        if (mode !== 'none') {
          gens.forEach((h) => {
            if (!canMoveHero(h)) return;
            if (mode === 'idle' && dutyLabelOf(cityId, h)) return;
            sel.add(h.uid);
          });
        }
        paint();
      };
    });
    m.el.querySelectorAll('.crew-row').forEach((row) => {
      row.onclick = (e) => {
        if (e.target.closest('[data-pick]')) return;
        const btn = row.querySelector('[data-pick]');
        if (btn && !btn.disabled) btn.click();
      };
    });
    paint();
  }
  SK.openTransferPick = openTransferPick;

  /* ───────────── 내정 명령 · 행동력 ───────────── */
  const DOMESTIC = ['farm', 'trade', 'recruit', 'train', 'talent', 'repair'];
  const ACTION_SFX = { farm: 'chop', trade: 'coin', recruit: 'drum', train: 'drum', talent: 'coin', repair: 'hammer' };
  const CUTIN_LINES = {
    farm: ['삽질 한 번에 밥 한 그릇! 이게 내 개간 비법이야~', '씨앗 심고 노래 불렀더니 벼가 콩콩 자라네?!',
      '흙 먹고 자란 사람이 흙을 안다! 삽 들라!', '풍년 예감! 창고 문짝 새로 달아야겠어~',
      '오늘은 밭, 내일은 밥. 완벽한 계획이지!', '벼가 내 이름을 부르는 소리가 들려… 아 배고픈가?'],
    trade: ['비싸게 팔고 싸게 사기! 이게 상도의 기본!', '저잣거리 아저씨들이 오늘따라 다정하네~',
      '금화 소리 딸깍딸깍~ 이게 내 자장가야.', '흥정 한 판! 내가 이겼다, 아니 우리가 이겼다!',
      '상인: “이건 원가야~” 나: “그럼 두 개 주세요.”', '지갑이 두둑해졌다! …내 지갑은 아니지만.'],
    recruit: ['짠! 신병 모집! 점심은 군량밥이야~', '목이 긴 사람, 창 들기 좋아요~ 모여라!',
      '지원자: “힘들어요?” 나: “재밌어요!” (합격)', '긁적긁적… 신병이 늘었네! 훈련은 내일부터!',
      '창 하나씩 들고 오세요~ 줄 서 주세요!', '신병: “밥은 주나요?” 나: “그게 제일 중요하지!”'],
    train: ['하나, 둘! 발 맞춰! 왼발이 아니고 오른발!', '삐빅 — 대열 삐뚤! 다시!',
      '훈련 끝나면 맛있는 거 줄게~ 진짜로!', '적보다 발부터 맞추자! 하나, 둘!',
      '한 번 더! …한 번만 더! (열 번째)', '병사들아, 이 동작이 이기면 내가 쏜다!'],
    talent: ['이력서에 “천하무적”이라 적었네? 채용!', '술 한 잔 하면서 얘기해요~ (내가 마심)',
      '재야의 고수인 척했는데 진짜 고수였네?!', '면접 질문: “야근 되세요?” “…. 네.” 합격!',
      '이 사람 눈빛이 다르다! …졸린 눈빛이지만.', '인재 한 명 얻었다! 이제 일은 누가 하지?'],
    repair: ['돌 하나, 흙 한 줌 — 참 쉽죠? (아님)', '성벽아, 미안해. 내가 부실했어. 다시 튼튼해지자!',
      '망치질 삼천 번! 오늘도 근육이 자란다~', '이제 성문이 내 어깨만큼 단단해!',
      '두드리고 두드려도 안 무너지는 게 성벽의 매력!', '성벽 보수 완료! 문 두드리지 마세요~'],
  };
  /* v6.4b — 코믹 개그 대사(내정)를 여섯 갈래 모두에 덧붙인다
     v6.12 — 이제 명령별 풀(extra.domesticBy)이 있으면 그 풀을 그 명령에만 붙인다 */
  (function () {
    const EX = (typeof window !== 'undefined' && window.SK_COMEDY && window.SK_COMEDY.extra) || {};
    const C = EX.domestic || [];
    const by = EX.domesticBy || {};
    Object.keys(CUTIN_LINES).forEach((k) => {
      C.forEach((s) => { if (CUTIN_LINES[k].indexOf(s) < 0) CUTIN_LINES[k].push(s); });
      (by[k] || []).forEach((s) => { if (CUTIN_LINES[k].indexOf(s) < 0) CUTIN_LINES[k].push(s); });
    });
    if (typeof window !== 'undefined') { window.SK_QA = window.SK_QA || {}; window.SK_QA.cutinLines = CUTIN_LINES; }
  })();

  function fail(msg) { SK.toast(msg); return null; }
  function roll(p) { return Math.random() < p; }
  function pickLine(key) {
    const arr = CUTIN_LINES[key] || [''];
    return arr[Math.floor(Math.random() * arr.length)];
  }
  /* 행군 중인 장수는 성에 없는 것으로 친다 (v5.3) */
  function cityGens(cityId) { return SK.state.heroes.filter((h) => h.city === cityId && !h.marchId && !h.rfgTo && !h.captured && !h.transitTo); }
  /* v5.93 — 이 성에 주점이 있는가. 주점이 없으면 인재 등용(인사·탐색)을 잠근다 */
  function hasTavernOf(cityId) {
    const cs = SK.state && SK.state.cities && SK.state.cities[cityId];
    if (!cs || !Array.isArray(cs.slots)) return false;
    return cs.slots.some((sl) => sl && sl.key === 'tavern');
  }
  SK.hasTavernOf = hasTavernOf;
  /* v5.96 — 이 성에 수련관이 있는가. 주점과 같은 방식으로 [인사·탐색] 안의 수련관 줄을 잠근다 */
  function hasAcademyOf(cityId) {
    const cs = SK.state && SK.state.cities && SK.state.cities[cityId];
    if (!cs || !Array.isArray(cs.slots)) return false;
    return cs.slots.some((sl) => sl && sl.key === 'academy');
  }
  SK.hasAcademyOf = hasAcademyOf;

  /* 세력 이름 뒤에 '군'을 한 번만 붙인다 (공융군군 → 공융군) */
  function armyName(f) {
    const n = String((f && f.name) || '재야');
    return /군$/.test(n) ? n : n + '군';
  }
  SK.armyName = armyName;

  /* ══════════════════════════════════════════════════════════════
     v5.77 — 성을 빼앗긴 세력의 남은 장수는 같은 세력의 다른 성으로 물러난다.
     예전에는 함락 순간 그 성의 genIds를 통째로 비워, 포로로 잡히지도 등용되지도
     않은 적 장수가 이름만 남은 채 증발했다(사용자 제보: 맹획군 영창이 남아 있는데
     운남 함락 뒤 맹획·축융·올돌골이 사라짐). 남은 성이 0개면 그대로 해산(멸망)이다.
     excludeGids — 포로·등용 등 이미 새 주인에게 간 장수(중복 배치 방지).
     ══════════════════════════════════════════════════════════════ */
  function retreatEnemyGens(s, prevOwner, lostCityId, rawGenIds, excludeGids) {
    const none = { cityId: null, cityName: '', count: 0, genIds: [] };
    if (!s || !prevOwner || prevOwner === 'neutral' || prevOwner === SK.playerFaction()) return none;
    const skip = {};
    (excludeGids || []).forEach((id) => { skip[id] = true; });
    /* 이미 우리 편이 된 장수는 퇴각 대상이 아니다 */
    (s.heroes || []).forEach((h) => { if (h && h.genId) skip[h.genId] = true; });
    const ids = [];
    (rawGenIds || []).forEach((id) => {
      if (!id || skip[id]) return;
      skip[id] = true;
      ids.push(id);
    });
    if (!ids.length) return none;
    /* 같은 세력이 아직 지키는 성 — 함락된 성에서 지도상 가장 가까운 곳으로 물러난다 */
    const from = SK.CITY[lostCityId] || null;
    let home = null;
    let bestD = Infinity;
    SK.CITY_LIST.forEach((c) => {
      if (c.id === lostCityId) return;
      const cs = s.cities[c.id];
      if (!cs || cs.owner !== prevOwner) return;
      const d = from ? Math.hypot((c.u || 0) - (from.u || 0), (c.v || 0) - (from.v || 0)) : 0;
      if (d < bestD) { bestD = d; home = c; }
    });
    if (!home) return { cityId: null, cityName: '', count: 0, genIds: ids };   // 남은 성 없음 → 해산
    const hcs = s.cities[home.id];
    hcs.genIds = hcs.genIds || [];
    ids.forEach((id) => { if (hcs.genIds.indexOf(id) < 0) hcs.genIds.push(id); });
    return { cityId: home.id, cityName: home.name, count: ids.length, genIds: ids };
  }
  SK.retreatEnemyGens = retreatEnemyGens;

  /* ══════════════════════════════════════════════════════════════
     v5 내정 개편 1단계 — 설치식 내성 건설(공터 슬롯) · 5묶음 메뉴
     · 공터에 건물을 지어 두면 담당자가 없어도 50% 효과가 돌아간다
     · 담당 장수를 앉히면 능력치에 따라 100~150% 효과 + 매달 경험치
     · 장수는 한 달에 한 번, '건물 담당'이거나 '직접 명령' 중 하나를 한다
     ══════════════════════════════════════════════════════════════ */
  const SLOT_DEFS = {
    market: { name: '시장', icon: 'market', stat: 'pol', res: 'gold', desc: '매달 금을 벌어들입니다 (Lv가 오를수록 수입이 크게 늡니다)' },
    farm: { name: '농원', icon: 'farm', stat: 'pol', res: 'food', desc: '10월 가을 대수확을 키웁니다 (매달 비축은 조금)' },
    barracks: { name: '병영', icon: 'barracks', stat: 'tong', res: 'troops', desc: '매달 수비병을 모읍니다' },
    /* v5.93 — 연병장은 병사 전용(훈련도·사기). 장수 육성은 새로 지은 수련관(academy)이 맡는다 */
    training: { name: '연병장', icon: 'training', stat: 'tong', res: 'train', desc: '거점에 주둔한 병사의 훈련도와 사기를 올립니다 (장수 육성은 수련관)' },
    academy: { name: '수련관', icon: 'academy', stat: 'tong', res: 'train', desc: '장수를 최대 4명 수련 등록해 매달 수련 경험치와 5대 능력치(무·지·통·정·매)를 키웁니다' },
    patrol: { name: '순찰소', icon: 'patrol', stat: 'cha', res: 'loyalty', desc: '민심과 치안을 다스립니다' },
    tavern: { name: '주점', icon: 'tavern', stat: 'cha', res: 'talent', desc: '재야 인재가 모여듭니다' },
    wall: { name: '성벽', icon: 'wall', stat: 'tong', res: 'def', desc: '성벽을 손보고 적 첩보·계략을 막습니다' },
    /* v5.39 — 연구소 → 첩보소. 지력(ji) 담당이 매달 자동 첩보·이간·유언비어를 편다.
       기술 연구는 이 시설과 무관하게 상단 [기술 연구]에서 그대로 할 수 있다. */
    lab: { name: '첩보소', icon: 'lab', stat: 'ji', res: 'intel', desc: '담당 배속 시 매달 주변 적성 자동 첩보·이간·유언비어' },
    workshop: { name: '공방', icon: 'workshop', stat: 'pol', res: 'gold', desc: '병기를 만들어 6개월마다 보물을 하나 만듭니다 (금 수입도)' },
  };
  /* v5.35 — 시설 카드에 '담당 없음 · 수입 50%'가 병영·연병장·성벽에도 붙어 오해를 샀다.
     건물마다 실제로 반값이 되는 효과를 적어 준다. */
  const SLOT_HALF = {
    market: '수입 50%', farm: '수확 50%', barracks: '모집 50%', training: '훈련 50%', academy: '수련 50%',
    patrol: '민심·치안 50%', tavern: '소문 50%', wall: '보수·방첩 50%', lab: '자동 첩보 정지', workshop: '수입 50% · 제작 정지',
  };
  SK.SLOT_DEFS = SLOT_DEFS;
  /* v5.17 — 도시 규모별 공터·시설 칸: 소도시 6 · 중도시 8 · 대도시 10
     v5.87b — 관문·요새도 4칸 (병영·성벽·시장·농장을 한 성에 같이 둘 수 있게) */
  /* v5.93 — 요새 거점은 5칸 (고정 4 + 자유 1). 아래 enforceFortressSlots가 그 4칸을 지킨다
     v5.95 — 관문도 요새와 똑같이 5칸(고정 4 + 자유 1) · 성벽 방어 ×2.
       사용자 요청 2026-11-25 "관문도 요새처럼 바꾸고" */
  const SLOT_MAX = { capital: 10, mid: 8, town: 6, pass: 5, fortress: 5 };
  SK.SLOT_MAX = SLOT_MAX;
  /* ══════════════════════════════════════════════════════════════
     v6.14b — 시설 레벨별 내정 상한 (사용자 합의 2026-11-28)
     · 농원 Lv ↔ 농업(agri) · 시장 Lv ↔ 상업(comm) · 순찰소 Lv ↔ 치안(order) · 성벽 Lv ↔ 성벽(def)
     · 농원·시장 Lv.1 60 · Lv.2 75 · Lv.3 90 · Lv.4~5 100
     · 치안만 따로 부드럽게 (v6.14d) — Lv.1 65 · Lv.2 78 · Lv.3 90 · Lv.4~5 100
     · 성벽만 따로 부드럽게 (v6.14c) — Lv.1 75 · Lv.2 85 · Lv.3 92 · Lv.4~5 100
     · 그 시설이 없는 성은 Lv.1로 본다 — 소도시는 순찰소·성벽이 기본으로 없으므로
       치안·성벽을 더 올리려면 공터에 그 시설을 먼저 지어야 한다.
     · 이미 상한보다 높게 시작한 성(성도 85 · 낙양 88 · 장안 84 …)은 수치를 깎지 않는다.
       상한에 '닿은' 것으로 보고 더 오르지 않게만 막는다(화면에는 '상한 위'로 적는다).
     ══════════════════════════════════════════════════════════════ */
  const DOM_CAP_STEPS = [60, 75, 90, 100, 100];
  /* v6.14c — 성벽(def)만 상한을 더 부드럽게 (사용자 지시 2026-11-28): 75 / 85 / 92 / 100 / 100 */
  const DOM_CAP_STEPS_DEF = [75, 85, 92, 100, 100];
  /* v6.14d — 치안(order)도 따로 부드럽게 (사용자 지시 2026-11-29): 65 / 78 / 90 / 100 / 100
     순찰소가 없는 성이 많아 초반에 60에서 전부 잠기던 문제를 성벽과 같은 방식으로 푼다. */
  const DOM_CAP_STEPS_ORDER = [65, 78, 90, 100, 100];
  /* stat → 상한표 한 곳 (농원·시장 공용 · 치안 전용 · 성벽 전용) */
  const DOM_CAP_TABLE = { agri: DOM_CAP_STEPS, comm: DOM_CAP_STEPS, order: DOM_CAP_STEPS_ORDER, def: DOM_CAP_STEPS_DEF };
  const DOM_CAP_FAC = { agri: 'farm', comm: 'market', order: 'patrol', def: 'wall' };
  const DOM_CAP_NAME = { agri: '농업', comm: '상업', order: '치안', def: '성벽' };
  function domCapSlot(cs, stat) {
    const fk = DOM_CAP_FAC[stat];
    if (!fk || !cs || !Array.isArray(cs.slots)) return null;
    return cs.slots.find((sl) => sl && sl.key === fk) || null;
  }
  function domCapLv(cs, stat) {
    const sl = domCapSlot(cs, stat);
    return clamp(sl ? (Number(sl.lv) || 1) : 1, 1, 5);
  }
  /* stat별 상한표 — 성벽 DOM_CAP_STEPS_DEF · 치안 DOM_CAP_STEPS_ORDER · 농원·시장 DOM_CAP_STEPS */
  function domCapStep(stat, lv) {
    const steps = DOM_CAP_TABLE[stat] || DOM_CAP_STEPS;
    return steps[clamp(Number(lv) || 1, 1, 5) - 1];
  }
  function domCapOf(cs, stat) { return domCapStep(stat, domCapLv(cs, stat)); }
  function domCapFacName(stat) { return (SLOT_DEFS[DOM_CAP_FAC[stat]] || {}).name || '시설'; }
  /* 상한에 닿았는가 — 상한보다 높게 시작한 성도 '닿은' 것으로 본다(수치는 깎지 않는다) */
  function domCapped(cs, stat) { return (Number(cs[stat]) || 0) >= domCapOf(cs, stat); }
  function domRoomOf(cs, stat) { return Math.max(0, domCapOf(cs, stat) - (Number(cs[stat]) || 0)); }
  /* 오르는 값을 상한에서 멈춘다 — 내려가지는 않는다 */
  function domGrow(cur, add, cap) {
    const c = Number(cur) || 0;
    if (!add || add < 0) return c;
    return Math.min(100, Math.max(c, Math.min(cap, c + add)));
  }
  /* 화면용 한 줄 — '농원 Lv.1 상한 60' */
  function domCapLabel(cs, stat) {
    const sl = domCapSlot(cs, stat);
    return `${domCapFacName(stat)} ${sl ? `Lv.${domCapLv(cs, stat)}` : '없음(Lv.1)'} 상한 ${domCapOf(cs, stat)}`;
  }
  /* v6.14d — 그 시설 슬롯이 아예 없으면 '증축'이 아니라 '건설'부터 안내한다
     (사용자 제보 2026-11-29: 영안·개성처럼 성벽이 없는 성에 "성벽을 증축하십시오"가 떴다) */
  function domCapHasSlot(cs, stat) { return !!domCapSlot(cs, stat); }
  /* '시설을 어떻게 올리라'는 한 줄 — 조언·토스트·상세창이 같은 말을 쓴다 */
  function domCapActionLine(cs, stat) {
    const fac = domCapFacName(stat);
    const cur = Math.round(Number(cs[stat]) || 0);
    const cap = domCapOf(cs, stat);
    if (!domCapHasSlot(cs, stat)) {
      return cur > cap
        ? `[시설 관리]에서 ${josa(fac, 'eul')} 건설하고 Lv.2 상한(${domCapStep(stat, 2)})까지 올려야 합니다.`
        : `[시설 관리]에서 ${josa(fac, 'eul')} 건설하십시오.`;
    }
    const lv = domCapLv(cs, stat);
    return lv < 5
      ? `[시설]에서 ${josa(fac, 'eul')} Lv.${lv + 1}(상한 ${domCapStep(stat, lv + 1)})로 증축하십시오.`
      : `${fac}은 이미 최고 상한(100)입니다.`;
  }
  /* 막힌 이유 — 명령 가드·조언 안내·상세창이 같은 문장을 쓴다 */
  function domCapWhy(cs, stat) {
    const cap = domCapOf(cs, stat);
    const cur = Math.round(Number(cs[stat]) || 0);
    const fac = domCapFacName(stat);
    const name = DOM_CAP_NAME[stat];
    /* v6.14d — 시설이 없는 성은 '건설'로 분기 (지어도 Lv.1이라 상한 위 값은 Lv.2까지 안내) */
    if (!domCapHasSlot(cs, stat)) {
      const head = `${fac} 미건설(Lv.1) 상한(${cap})`;
      return cur > cap
        ? `${head} — 지금 ${name} ${cur}, 상한 위입니다. [시설 관리]에서 ${josa(fac, 'eul')} 건설하고 Lv.2 상한(${domCapStep(stat, 2)})까지 올려야 더 오릅니다.`
        : `${head} 도달 — 지금 ${name} ${cur}. [시설 관리]에서 ${josa(fac, 'eul')} 건설해야 더 올릴 수 있습니다.`;
    }
    const lv = domCapLv(cs, stat);
    const head = `${fac} Lv.${lv} 상한(${cap})`;
    const next = lv < 5 ? `${fac} Lv.${lv + 1} 상한(${domCapStep(stat, lv + 1)})` : `${fac} 최고 상한(100)`;
    return cur > cap
      ? `${head} — 지금 ${name} ${cur}, 상한 위입니다. ${next}으로 증축해야 더 오릅니다.`
      : `${head} 도달 — 지금 ${name} ${cur}. ${next}으로 증축해야 더 올릴 수 있습니다.`;
  }
  /* 상한에 막혀 내정을 못 할 때 월정산·자동 내정이 쓰는 한 줄 (없으면 빈 문자열) */
  function domCapIdleNote(cs) {
    const hit = Object.keys(DOM_ACT_STAT).filter((k) => domCapped(cs, DOM_ACT_STAT[k]));
    const growHit = ['agri', 'comm', 'order', 'def'].filter((st) => domCapped(cs, st));
    const list = (hit.length ? hit : []).map((k) => domCapLabel(cs, DOM_ACT_STAT[k]));
    const uniq = Array.from(new Set(list.length ? list : growHit.map((st) => domCapLabel(cs, st))));
    /* v6.14d — 시설이 없는 성은 '증축'이 아니라 '건설'이 필요하다 */
    const hitStats = (hit.length ? hit : []).map((k) => DOM_ACT_STAT[k]).concat(growHit);
    const needBuild = hitStats.some((st) => !domCapHasSlot(cs, st));
    return uniq.length ? `${uniq.slice(0, 2).join(' · ')}에 닿아 ${needBuild ? '건설' : '증축'}이 필요합니다` : '';
  }
  /* 내정 명령 키 → 상한이 걸리는 수치 (farm=개간 · trade=상업 · repair=성벽 보수) */
  const DOM_ACT_STAT = { farm: 'agri', trade: 'comm', repair: 'def' };
  function domActBlocked(cs, key) {
    const stat = DOM_ACT_STAT[key];
    return stat ? domCapped(cs, stat) : false;
  }
  SK.DOM_CAP_STEPS = DOM_CAP_STEPS;
  SK.DOM_CAP_STEPS_DEF = DOM_CAP_STEPS_DEF;
  SK.DOM_CAP_STEPS_ORDER = DOM_CAP_STEPS_ORDER;
  SK.DOM_CAP_TABLE = DOM_CAP_TABLE;
  SK.domCapStep = domCapStep;
  SK.domCapHasSlot = domCapHasSlot;
  SK.domCapActionLine = domCapActionLine;
  SK.DOM_CAP_FAC = DOM_CAP_FAC;
  SK.DOM_CAP_NAME = DOM_CAP_NAME;
  SK.DOM_ACT_STAT = DOM_ACT_STAT;
  SK.domCapSlot = domCapSlot;
  SK.domCapLv = domCapLv;
  SK.domCapOf = domCapOf;
  SK.domCapped = domCapped;
  SK.domRoomOf = domRoomOf;
  SK.domGrow = domGrow;
  SK.domCapLabel = domCapLabel;
  SK.domCapWhy = domCapWhy;
  SK.domActBlocked = domActBlocked;
  SK.domCapIdleNote = domCapIdleNote;
  const SLOT_DEFAULT = {
    capital: ['market', 'farm', 'barracks', 'training', 'patrol', 'wall'],
    mid: ['market', 'farm', 'barracks', 'training', 'patrol', 'wall'],
    town: ['market', 'farm', 'barracks'],
    /* v5.95 — 관문: 요새와 같은 고정 4 + 자유 1 */
    pass: ['barracks', 'wall', 'academy', 'training', null],
    /* v5.93 — 요새: 병영·성벽·수련관·연병장 고정 + 마지막 1칸 자유 */
    fortress: ['barracks', 'wall', 'academy', 'training', null],
  };
  function slotCount(type) { return SLOT_MAX[type] || 4; }
  /* ═══════════════════════════════════════════
     v5.93 — 요새(거점) 시설 5칸 = 고정 4 + 자유 1
     · 병령·성벽·수련관·연병장은 요새에 늘 있는 고정 시설(철거 불가).
       (명세의 '막사'는 이 엔진에 별도 건물이 없어, 성벽과 함께 군사 시설인 연병장으로 대신한다.)
     · 5번째 칸 하나만 자유 건설 — 시장·농원·주점·순찰소·첨보소·공방.
     · 구세이브(요새 4칸)는 빈 칸에 고정 시설을 채워 넣고, 이미 지어 둔 건물은 옮기거나 지우지 않는다.
     ═══════════════════════════════════════════ */
  const FORT_FIXED = ['barracks', 'wall', 'academy', 'training'];
  SK.FORT_FIXED = FORT_FIXED;
  function isFortFixedKey(k) { return FORT_FIXED.indexOf(k) >= 0; }
  SK.isFortFixedKey = isFortFixedKey;
  /* v5.95 — 요새와 '똑같은 규칙'을 쓰는 거점: 요새 + 관문(9곳).
     시설 5칸(고정 4 + 자유 1) · 고정 시설 철거 불가 · 성벽 방어 ×2를 함께 쓴다. */
  function isFortLike(c) { return !!c && (c.type === 'fortress' || c.type === 'pass'); }
  SK.isFortLike = isFortLike;
  function enforceFortressSlots(cs) {
    if (!cs) return cs;
    if (!Array.isArray(cs.slots)) cs.slots = [];
    while (cs.slots.length < 5) cs.slots.push({ key: null, lv: 0, uid: null, exp: 0 });
    /* 5칸을 넘는 옛 배열은 자유 칸에 몰아 두고(건물을 지우지 않는다) 나머지만 덜어 낸다 */
    if (cs.slots.length > 5) {
      cs.slots.slice(5).forEach((sl) => {
        if (sl && sl.key && (!cs.slots[4] || !cs.slots[4].key)) cs.slots[4] = sl;
      });
      cs.slots.length = 5;
    }
    FORT_FIXED.forEach((k) => {
      if (cs.slots.some((sl) => sl && sl.key === k)) return;
      /* 빈 칸이 먼저 — 고정 칸 순서(0~3)에만 넣는다. 자유 칸(4)은 비워 둔다. */
      let idx = cs.slots.findIndex((sl, i) => i < 4 && sl && !sl.key);
      if (idx < 0) {
        /* 0~3칸이 모두 다른 건물로 찼다면 그 건물을 자유 칸으로 잠시 옮기고 그 자리를 쓴다.
           (구세이브에서 지어 둔 건물을 지우지 않기 위한 것) */
        const holder = cs.slots.findIndex((sl, i) => i < 4 && sl && sl.key && !isFortFixedKey(sl.key));
        if (holder >= 0 && (!cs.slots[4] || !cs.slots[4].key)) {
          cs.slots[4] = cs.slots[holder];
          cs.slots[holder] = { key: null, lv: 0, uid: null, exp: 0 };
          idx = holder;
        }
      }
      if (idx < 0) return;   /* 자리가 없으면 아무것도 지우지 않고 둔다 */
      cs.slots[idx] = { key: k, lv: 1, exp: 0, uid: null, fixed: true };
    });
    cs.slots.forEach((sl) => {
      if (!sl) return;
      sl.fixed = !!(sl.key && isFortFixedKey(sl.key));
    });
    return cs;
  }
  SK.enforceFortressSlots = enforceFortressSlots;
  /* v5.2 — 시설 경험치. 담당 장수를 앉혀 몇 달 굴려야 다음 Lv이 열린다
     v5.4 — 첫 증축(Lv.1→2)은 두어 달이면 눌린다. 비용은 금이 크게 문다
     v5.36 — 요구량 상향: Lv.1→2 120 · Lv.2→3 200 · Lv.3→4 300 · Lv.4→5 420
     v5.90 — 시설이 너무 빨리 만렙이 되어 '증축할 게 없다'가 되던 것을 늦춘다.
       요구량 [0, 240, 420, 650, 950] + 월 경험 완화(담당 16+lv*5 · 부장 9+lv*2 · 무배속 5)
       → 실제 적립은 정치 60 담당 Lv.1 월 +20(240/20 ≈ 12개월) · 조조(정치 94) +25(≈10개월)
         · 부장만 +11(≈22개월) · 무배속 +5(≈48개월). (예전 담당 정치 60은 월 +32 · 3.8개월) */
  const SLOT_EXP_NEED = [0, 240, 420, 650, 950];
  function slotExpNeed(lv) {
    const L = clamp(Math.round(Number(lv) || 1), 1, 4);
    return SLOT_EXP_NEED[L];
  }
  SK.slotExpNeed = slotExpNeed;
  /* v5.35 — 한 달에 차는 시설 경험. 담당·부장 유무로 갈리고, 안내 문구도 이 값으로 계산한다
     (예전에는 담당이 없어도 '2개월 뒤'라고 적어 실제와 어긋났다) */
  function slotExpMonthly(cs, sl, g, dep) {
    const lv = (sl && sl.lv) || 1;
    /* v5.90 — 예전 담당 (26 + lv*8)의 약 60% 수준 */
    if (g) return Math.round((16 + lv * 5) * slotMul(cs, sl, g));
    if (dep) return 9 + lv * 2;
    return 5;
  }
  SK.slotExpMonthly = slotExpMonthly;
  function slotExpRatio(sl) {
    if (!sl || !sl.key) return 0;
    const need = slotExpNeed(sl.lv);
    return Math.max(0, Math.min(1, (sl.exp || 0) / need));
  }
  SK.slotExpRatio = slotExpRatio;
  function ensureSlots(cs, c) {
    if (!cs) return;
    const n = slotCount(c.type);
    if (!Array.isArray(cs.slots)) cs.slots = [];
    const defs = SLOT_DEFAULT[c.type] || SLOT_DEFAULT.town;
    while (cs.slots.length < n) {
      const i = cs.slots.length;
      cs.slots.push({ key: defs[i] || null, lv: defs[i] ? 1 : 0, uid: null });
    }
    if (cs.slots.length > n) cs.slots.length = n;
    cs.slots.forEach((sl) => {
      if (sl.lv == null) sl.lv = sl.key ? 1 : 0;
      if (sl.uid === undefined) sl.uid = null;
      if (sl.exp == null) sl.exp = 0;
    });
    if (cs.order == null) cs.order = 55;
    /* v5.95 — 관문도 요새와 같이 5칸(고정 4 + 자유 1)·성벽 ×2 */
    if (isFortLike(c)) { enforceFortressSlots(cs); cs.wallMul = 2; }
    else if (cs.wallMul) cs.wallMul = 1;
  }
  SK.ensureSlots = ensureSlots;

  /* 시설 아이콘 — 현재 Lv의 외형 (Lv.5는 기존 그림, 없으면 그 그림으로 폴백) */
  function bldSrc(icon, lv) {
    const key = icon || 'market';
    const L = clamp(Math.round(Number(lv) || 1), 1, 5);
    return `assets/buildings/${key}_lv${L}.webp`;
  }
  SK.bldSrc = bldSrc;
  function bldFallback(icon) { return `this.onerror=null;this.src='assets/buildings/${icon || 'market'}.webp';`; }
  SK.bldFallback = bldFallback;

  /* v5.10 — 보물 보정을 더한 실제 능력치. 내정 효율·탐색·등용 판정이 이 값을 쓴다 */
  function effStat(h, key) {
    if (!h) return 60;
    const eq = SK.equipBonus ? SK.equipBonus(h) : {};
    const base = Number(h[key] == null ? 60 : h[key]) || 0;
    const add = key === 'wu' ? eq.war : key === 'ji' ? eq.intel : key === 'tong' ? eq.leadership
      : key === 'pol' ? eq.politics : key === 'cha' ? eq.charm : 0;
    return base + (Number(add) || 0);
  }
  SK.effStat = effStat;

  /* ══════════════════════════════════════════════════════════════
     v5.89 — 보물로 오른 능력치를 화면에 '합산'해 보여 준다
     · 지금까지 성 장수 카드·시설 담당 카드는 장수의 기본값만 적어,
       보물로 오른 통·무·지·정·매가 어디에도 드러나지 않았다.
     · statSum이 기본+보정을 한 번에 돌려주고, 화면 표기는
       `72(+4)` 처럼 총합과 보정분을 함께 적는다.
     ══════════════════════════════════════════════════════════════ */
  function statAdd(h, key) {
    if (!h || !SK.equipBonus) return 0;
    const eq = SK.equipBonus(h) || {};
    const v = key === 'wu' ? eq.war : key === 'ji' ? eq.intel : key === 'tong' ? eq.leadership
      : key === 'pol' ? eq.politics : key === 'cha' ? eq.charm : 0;
    return Number(v) || 0;
  }
  function statSum(h, key) {
    const base = Number(h && (h[key] != null ? h[key] : 60)) || 0;
    const add = statAdd(h, key);
    return { base: base, add: add, total: base + add };
  }
  SK.statSum = statSum;
  SK.statAdd = statAdd;
  /* 성 장수 카드용 — 총합 + 작은 보정 배지 */
  function statTag(h, key, label) {
    const v = statSum(h, key);
    return `<i>${label}<b>${v.total}</b>${v.add ? `<em class="gc-up">+${v.add}</em>` : ''}</i>`;
  }
  /* 시설 담당·부장 카드용 — `통 72(+4)` */
  function statLineHTML(h) {
    return [['tong', '통'], ['wu', '무'], ['ji', '지'], ['pol', '정'], ['cha', '매']].map(([k, l]) => {
      const v = statSum(h, k);
      return `${l} <b>${v.total}</b>${v.add ? `<em class="sd-up">(+${v.add})</em>` : ''}`;
    }).join(' · ');
  }
  SK.statLineHTML = statLineHTML;
  /* 장수 명부 표용 — 총합 숫자 (툴팁에 내역) */
  function statCellRO(h, key, dim) {
    const v = statSum(h, key);
    return `<span class="rs-num${dim ? ' dim' : ''}${v.add ? ' up' : ''}" title="기본 ${v.base}${v.add ? ` + 보물 ${v.add}` : ''}">${v.total}</span>`;
  }

  /* v5.12 — 주담당 + 부장(최대 2명). 부장이 있으면 건물 효과 +45% */
  function slotMul(cs, sl, g) {
    if (!sl || !sl.key) return 0;
    const base = 0.5;
    const dep = sl.deputy ? ((SK.state && SK.state.heroes) || []).find((h) => h.uid === sl.deputy) : null;
    if (!g) return base * (dep ? 1.45 : 1);
    const def = SLOT_DEFS[sl.key] || {};
    const stat = effStat(g, def.stat || 'pol');
    return Math.min(1.9, Math.min(1.5, 1 + Math.max(-0.15, (stat - 60) * 0.0075)) * (0.92 + sl.lv * 0.03) * (dep ? 1.45 : 1));
  }
  SK.slotMul = slotMul;

  function slotOwner(cityId, sl) { return sl && sl.uid ? cityGens(cityId).find((g) => g.uid === sl.uid) || null : null; }
  function slotDeputy(cityId, sl) { return sl && sl.deputy ? cityGens(cityId).find((g) => g.uid === sl.deputy) || null : null; }
  SK.slotDeputy = slotDeputy;

  /* 장수 상태 — 건물 담당(건물 이름) / 대기 / 완료 */
  function dutyOf(h, cityId) {
    /* v5.97 — 기술 연구에 매인 장수는 장수 목록에서 '연구중 N개월'로 보인다 */
    const res = SK.researchOf(h);
    if (res) return `연구중 ${Math.max(0, Number(res.monthsLeft) || 0)}개월`;
    const cs = SK.state.cities[cityId || h.city];
    if (cs && Array.isArray(cs.trainCrew) && cs.trainCrew.indexOf(h.uid) >= 0) return '연병장 수련';
    const sl = cs && (cs.slots || []).find((x) => x.uid === h.uid);
    const dsl = cs && (cs.slots || []).find((x) => x.deputy === h.uid);
    if (sl || dsl) {
      /* v5.4 — '건물 담당' 대신 '순찰소 담당'처럼 맡은 시설 이름을 보여 준다 */
      const s2 = sl || dsl;
      const def = SLOT_DEFS[s2.key] || {};
      return `${def.name || '시설'} ${sl ? '담당' : '부장'}`;
    }
    if (h.actedThisMonth) return '이번 달 완료';
    return '대기';
  }
  function onDuty(h, cityId) {
    const cs = SK.state.cities[cityId || h.city];
    return !!(cs && (cs.slots || []).some((sl) => sl.uid === h.uid || sl.deputy === h.uid));
  }
  SK.onDuty = onDuty;
  SK.dutyOf = dutyOf;

  /* v5.7.1 — 건물 담당·수련 중인 장수를 파견 창에서 바로 뽑아 쓸 수 있게 한다.
     (배속은 행동이 아니다. 파견하면 그 자리에서 배속을 풀고 행동을 쓴다) */
  function dutySlotOf(cityId, uid) {
    const cs = SK.state.cities[cityId];
    const sl = cs && ((cs.slots || []).find((x) => x.uid === uid) || (cs.slots || []).find((x) => x.deputy === uid));
    return sl || null;
  }
  function dutyLabelOf(cityId, g) {
    if (!g) return '';
    /* v5.97 — 기술 연구에 매인 장수는 그 자리에 묶여 있다는 것을 먼저 보여 준다 */
    const res = SK.researchOf(g);
    if (res) return `연구중 ${Math.max(0, Number(res.monthsLeft) || 0)}개월`;
    const sl = dutySlotOf(cityId, g.uid);
    if (sl) {
      const nm = (SLOT_DEFS[sl.key] || {}).name || '건물';
      return `${nm} ${sl.uid === g.uid ? '담당' : '부장'}`;
    }
    const cs = SK.state.cities[cityId];
    if (cs && Array.isArray(cs.trainCrew) && cs.trainCrew.indexOf(g.uid) >= 0) return '연병장 수련';
    return '';
  }
  SK.dutyLabelOf = dutyLabelOf;
  /* 배속 해지 — 파견 직전에 부른다 */
  function releaseDuty(cityId, uid) {
    const cs = SK.state.cities[cityId];
    if (!cs) return '';
    let name = '';
    (cs.slots || []).forEach((sl) => {
      if (sl.uid === uid) { name = (SLOT_DEFS[sl.key] || {}).name || '건물'; sl.uid = null; }
      else if (sl.deputy === uid) { name = name || `${(SLOT_DEFS[sl.key] || {}).name || '건물'} 부장`; sl.deputy = null; }
    });
    if (Array.isArray(cs.trainCrew)) {
      const i = cs.trainCrew.indexOf(uid);
      if (i >= 0) { cs.trainCrew.splice(i, 1); name = name || '연병장 수련'; }
    }
    return name;
  }
  SK.releaseDuty = releaseDuty;
  /* 파견 가능 명단 — 이번 달 일을 마친 장수는 빼고, 배속된 장수는 포함한다 */
  function dispatchPool(cityId) {
    /* v5.11 — 아무것도 안 하는 '대기' 장수를 먼저, 건물 담당은 그 아래로
       v5.97 — 기술 연구에 매인 장수는 파견 후보에서 뺀다 (비전투 활동 금지)**/
    const list = cityGens(cityId).filter((g) => !SK.researchOf(g) && (!g.actedThisMonth || !!dutyLabelOf(cityId, g)));
    return list.sort((a, b) => {
      const da = dutyLabelOf(cityId, a) ? 1 : 0;
      const db = dutyLabelOf(cityId, b) ? 1 : 0;
      if (da !== db) return da - db;
      return ((a.actedThisMonth ? 1 : 0) - (b.actedThisMonth ? 1 : 0)) || ((b.wu + b.ji + b.pol) - (a.wu + a.ji + a.pol));
    });
  }
  SK.dispatchPool = dispatchPool;
  /* 파견 = 배속 해지 + 이번 달 행동 소모 */
  function consumeDispatch(cityId, g) {
    if (!g) return '';
    const was = releaseDuty(cityId, g.uid);
    g.actedThisMonth = true;
    return was;
  }
  SK.consumeDispatch = consumeDispatch;
  /* 목록에 붙일 짧은 꼬리표 */
  function dutyTail(cityId, g) {
    const label = dutyLabelOf(cityId, g);
    return label ? ` · ${label} · 파견 시 자동 해제` : '';
  }
  SK.dutyTail = dutyTail;

  /* v5.4 — 증축 비용. v5.35 — Lv.1→2 350금부터 Lv.4→5 2,200금까지 (시장 Lv.2 +70금/달 → 5달이면 회수) */
  /* 성 상태 객체 → 성 id (상태 객체에는 id를 넣지 않는다) */
  function cityIdOf(cs) {
    if (!cs) return null;
    if (cs.__id) return cs.__id;
    const s = SK.state;
    if (!s || !s.cities) return null;
    for (let i = 0; i < SK.CITY_LIST.length; i++) {
      const id = SK.CITY_LIST[i].id;
      if (s.cities[id] === cs) { cs.__id = id; return id; }
    }
    return null;
  }
  SK.cityIdOf = cityIdOf;
  /* v5.88 — 이 달에 지은·올린 건물을 기록한다.
     월정산이 '시장, 농장 끌어올렸습니다' 같은 뭉뚱그린 말 대신
     `영안 시장 Lv.2 완공`처럼 성·건물·레벨을 그대로 적기 위한 바탕. */
  function noteBuild(cityId, key, from, to) {
    const s = SK.state;
    if (!s || !key) return;
    s.buildLog = Array.isArray(s.buildLog) ? s.buildLog : [];
    s.buildLog.push({ cityId: cityId, key: key, name: (SLOT_DEFS[key] || {}).name || key, from: Number(from) || 0, to: Number(to) || 1, turn: s.turn || 1 });
    if (s.buildLog.length > 24) s.buildLog = s.buildLog.slice(-24);
  }
  SK.noteBuild = noteBuild;

  /* v5.58 — 건축·성벽 수리 비용 (거중기·화성 축성 기록 같은 보물이 그 성의 증축비를 깎는다) */
  function buildCost(sl, cityId) {
    const base = sl.key ? ECON.buildUp[clamp(sl.lv, 1, 4)] : ECON.buildNew;
    const cut = cityId ? Math.min(0.4, cityTfx(cityId, 'buildCost', 40) / 100) : 0;
    /* v5.81 — 토목 영선(행정 특기): 이 성 장수의 건설 할인 */
    const adm = cityId ? cityAdminPct(cityId, 'build') : 0;
    return Math.max(1, Math.round(base * (1 - cut) * (1 - adm)));
  }
  SK.buildCost = buildCost;

  function renderCitySlots(cityId) {
    const s = SK.state;
    const cs = s.cities[cityId];
    const c = CITY[cityId];
    const box = $('#city-slots');
    if (!box) return;
    ensureSlots(cs, c);
    const built = cs.slots.filter((sl) => sl.key).length;
    const free = cs.slots.length - built;
    /* v5.7 — 경험이 차고 Lv.5가 아닌 시설이 있으면 [모두 증축] */
    const upList = upgradableSlots(cs);
    const upCost = upList.reduce((a, x) => a + x.cost, 0);
    /* v5.9 시안 A — 2열 건물 카드 그리드 (아이콘·이름·Lv·경혐 바·담당 장수)
       v5.10 — [＋ 자동 배속]·[매달 최선]을 장수 탭에서 이 탭 상단으로 옮겼다 */
    const bestOn = !!s.autoBestDuty;
    const gens = cityGens(cityId);
    const dutyN = gens.filter((g) => cs.slots.some((x) => x.uid === g.uid)).length;
    const doneN = gens.filter((g) => g.actedThisMonth && !cs.slots.some((x) => x.uid === g.uid)).length;
    const readyN = gens.length - dutyN - doneN;
    /* v5.36 — 담당 없는 건물이 있으면 카드에 '배속' 표를 달고 위에 한 줄 안내를 둔다
       v5.97 — 수련관은 배속(수련 등록)으로 운영되므로 '담당이 빈 건물' 집계에서 뺀다 */
    const noOwnerN = cs.slots.filter((sl) => sl.key && sl.key !== 'academy' && !slotOwner(cityId, sl)).length;
    box.innerHTML = `<div class="slot-head">
        <b>내성 시설</b><span>${built}/${cs.slots.length}칸 · 공터 ${free}</span>
        ${upList.length ? `<button class="slot-upall" id="btn-up-all">모두 증축<em>${upList.length}곳 · 금 ${fmt(upCost)}</em></button>` : ''}
      </div>
      <div class="slot-tools">
        <button class="st-btn auto" id="btn-auto-duty" type="button"><span>＋</span>자동 배속</button>
        <button class="st-btn best ${bestOn ? 'on' : ''}" id="btn-auto-best" type="button"><i></i>매달 최선 ${bestOn ? 'ON' : 'OFF'}</button>
        <span class="st-note">담당 ${dutyN} · 대기 ${readyN} · 완료 ${doneN}</span>
      </div>
      ${(noOwnerN && readyN) ? `<p class="slot-hint">담당이 빈 건물 <b>${noOwnerN}</b>곳 · 대기 장수 <b>${readyN}</b>명 — <b>[＋ 자동 배속]</b>을 누르면 알맞은 사람이 앉습니다.</p>` : ''}
      ${(() => {
        /* v5.48 — 관아는 시설 칸을 쓰지 않는 성의 본부 건물. 시설 탭 맨 위에 고정 카드로 둔다 */
        const ob = officeBonusOf(cityId);
        const head = ob.head;
        const h = head ? head.hero : null;
        return `<div class="hq-card${h ? '' : ' vacant'}" id="hq-card" role="button" tabindex="0" aria-label="관아 — ${h ? head.title + ' ' + h.name : '태수 미임명'}">
          <img class="hq-ico" src="assets/buildings/palace.webp" alt="">
          <div class="hq-main">
            <b>관아${h ? ` <em class="hq-title">${head.title}</em> ${h.name}` : ' <em class="hq-title off">미임명</em>'}${helpDot('office')}</b>
            ${h ? officeChipHtml(ob) : '<span class="hq-vacant">태수 미임명 — [태수 임명]으로 배속</span>'}
            <span class="hq-sub">${h ? `성의 본부 · 시설 칸을 쓰지 않음${head.title === '군주' ? ' · 본성은 군주가 친히' : ''}` : '배속하면 정치·통솔·무력·지력·매력만큼 소폭 가산'}</span>
          </div>
          ${h ? `<img class="hq-face ${SK.tcls(h)}" src="${SK.ptSrc(h.portrait)}" alt="">` : ''}
          <span class="hq-go">▸</span>
        </div>`;
      })()}
      <div class="slot-grid">${cs.slots.map((sl, i) => {
        if (!sl.key) {
          return `<button class="slot-card empty" data-slot="${i}">
            <span class="sc-plus">＋</span>
            <span class="sc-empty-main"><b>공터</b><small>건설 금 ${fmt(ECON.buildNew)}</small></span></button>`;
        }
        const def = SLOT_DEFS[sl.key] || { name: sl.key, icon: 'market' };
        const g = slotOwner(cityId, sl);
        const ep = slotExpRatio(sl);
        const full = sl.lv >= 5 || ep >= 1;
        const dep = slotDeputy(cityId, sl);
        /* v6.14b — 이 건물이 정하는 내정 수치가 상한에 닿았으면 카드에 '상한' 배지를 단다 */
        const capStat = { market: 'comm', farm: 'agri', patrol: 'order', wall: 'def' }[sl.key];
        const capOn = capStat ? domCapped(cs, capStat) : false;
        const capBadge = capOn
          ? `<b class="sc-cap" title="${domCapWhy(cs, capStat)}">상한 ${domCapOf(cs, capStat)}</b>`
          : '';
        /* v5.40 — 공방 제작 진행도 · 성벽 방첩률을 카드에서 바로 보여 준다 */
        const extra = sl.key === 'workshop'
          ? `<i class="sc-craft">제작 ${sl.craft || 0}/${CRAFT_MONTHS}${g ? '' : ' 정지'}</i>`
          : (sl.key === 'wall' ? `<i class="sc-craft">계략방어 ${Math.round(schemeGuardOf(cityId).block * 100)}%</i>`
          : (sl.key === 'lab' && g && !spyTargets(cityId).length ? '<i class="sc-craft warn">3칸 안 적성 없음</i>' : ''));
        return `<button class="slot-card${full && sl.lv < 5 ? ' ready' : ''}" data-slot="${i}">
          <img class="sc-ico" src="${bldSrc(def.icon, sl.lv)}" onerror="${bldFallback(def.icon)}" alt="">
          <div class="sc-main">
            <div class="sc-top"><b>${def.name}</b>${extra}<em>Lv.${sl.lv}</em></div>
            <div class="sc-exp${full && sl.lv < 5 ? ' full' : ''}"><i style="width:${Math.round(Math.min(1, ep) * 100)}%"></i></div>
            <div class="sc-owner ${dep ? 'pair' : ''}">${g ? `<img class="sc-face ${SK.tcls(g)}" src="${SK.ptSrc(g.portrait)}" alt="">${g.name}` : (sl.key === 'academy' ? `<em class="sc-trainee">수련생 ${academyTraineesOf(sl).length}/${ACADEMY_MAX}명</em>` : `<em>담당 없음 · ${SLOT_HALF[sl.key] || '효과 50%'}</em>`)}${dep ? `<span class="sc-dep"><img class="sc-face ${SK.tcls(dep)}" src="${SK.ptSrc(dep.portrait)}" alt="">${dep.name}</span>` : (g ? '<em class="sc-dep-empty">부장 없음</em>' : '')}${(!g && readyN && sl.key !== 'academy') ? '<b class="sc-need">배속</b>' : ''}${full && sl.lv < 5 ? '<b class="sc-up">증축</b>' : ''}${capBadge}${(isFortLike(c) && (sl.fixed || isFortFixedKey(sl.key))) ? `<i class="sc-demolish off" data-fixed="${i}" role="button" tabindex="0" title="${typeName(c.type)} 고정 시설은 철거할 수 없습니다">고정</i>` : `<i class="sc-demolish" data-demolish="${i}" role="button" tabindex="0">철거</i>`}</div>
          </div></button>`;
      }).join('')}</div>
      <p class="slot-note">건물을 누르면 증축·배속·수입을 봅니다. 성 그림의 이름표를 눌러도 같은 창이 열립니다.</p>`;
    box.querySelectorAll('.slot-card').forEach((b) => {
      b.onclick = (ev) => {
        /* v5.81 — 카드 안 [철거] 칩을 누르면 상세창 대신 철거 확인창 */
        if (ev && ev.target && ev.target.closest && ev.target.closest('[data-demolish]')) {
          SK.sfx.play('ui');
          demolishSlot(cityId, Number(ev.target.closest('[data-demolish]').dataset.demolish));
          return;
        }
        /* v5.97 — 고정 시설 칩: 모바일에는 title 툴팁이 없으니 탭하면 안내 토스트를 띄운다 */
        if (ev && ev.target && ev.target.closest && ev.target.closest('[data-fixed]')) {
          SK.sfx.play('deny');
          SK.toast(`${typeName(c.type)}의 고정 시설(병영·성벽·수련관·연병장)은 철거할 수 없습니다 — 자유 칸 1곳에만 지을 수 있습니다.`);
          return;
        }
        openSlot(cityId, Number(b.dataset.slot));
      };
    });
    /* v5.48 — 관아 고정 카드: 누르면 관아 창(미임명이면 태수 임명 창)이 열린다 */
    const hq = box.querySelector('#hq-card');
    if (hq) hq.onclick = (ev) => {
      if (ev && ev.target && ev.target.closest && ev.target.closest('[data-help]')) return;   /* v5.48 — ? 도움말 점은 카드 열기와 분리 */
      SK.sfx.play('ui');
      if (officeHeadOf(cityId)) openOffice(cityId);
      else openGovernorPick(cityId);
    };
    const upAll = box.querySelector('#btn-up-all');
    if (upAll) upAll.onclick = () => upgradeAll(cityId);
    /* v5.10 — 건물 배속 편의 버튼(장수 탭에서 이동) */
    const autoBtn = box.querySelector('#btn-auto-duty');
    if (autoBtn) {
      autoBtn.classList.toggle('dim', !built);
      autoBtn.onclick = () => {
        if (!built) { SK.toast('배속할 건물이 없습니다. 먼저 공터에 건물을 지으세요.'); return; }
        SK.sfx.play('ui');
        autoAssignDuty(cityId);
      };
    }
    const bestBtn = box.querySelector('#btn-auto-best');
    if (bestBtn) {
      bestBtn.onclick = () => {
        s.autoBestDuty = !s.autoBestDuty;
        SK.save();
        SK.sfx.play('ui');
        renderCitySlots(cityId);
        renderCityGens(cityId);
        SK.toast(s.autoBestDuty
          ? '매달 최선 배속을 켰습니다 — 달이 바뀌면 건물 배속을 다시 잡습니다.'
          : '매달 최선 배속을 껐습니다.');
      };
    }
  }
  SK.renderCitySlots = renderCitySlots;

  /* ══════════════════════════════════════════════════════════════
     v5.81 — 내정 시설 철거 (사용자 요청 2026-11-24)
     · 이미 지어진 시설을 확인 뒤 허물어 공터로 되돌린다 → 다른 시설을 지을 자리가 생긴다.
     · 담당·부장은 자동으로 해제되고, 건설비는 돌려받지 않는다(확인 창에 그대로 적는다).
     ══════════════════════════════════════════════════════════════ */
  function demolishSlot(cityId, idx) {
    const s = SK.state;
    const cs = s && s.cities[cityId];
    if (!cs || !Array.isArray(cs.slots)) return false;
    const sl = cs.slots[idx];
    if (!sl || !sl.key) { SK.toast('이미 비어 있는 공터입니다.'); return false; }
    const cityMeta = CITY[cityId];
    /* v5.93 — 요새의 고정 시설(병영·성벽·수련관·연병장)은 허물 수 없다
       v5.95 — 관문도 같은 규칙 */
    if (cityMeta && isFortLike(cityMeta) && (sl.fixed || isFortFixedKey(sl.key))) {
      SK.toast(`${typeName(cityMeta.type)}의 고정 시설(병영·성벽·수련관·연병장)은 철거할 수 없습니다.`);
      return false;
    }
    const def = SLOT_DEFS[sl.key] || { name: sl.key, icon: 'market' };
    const owner = slotOwner(cityId, sl);
    const dep = slotDeputy(cityId, sl);
    const m = SK.modal({
      kicker: `${CITY[cityId].name} · 철거`,
      title: `${def.name} Lv.${sl.lv}을(를) 허물까요?`,
      body: `<div class="demolish-card">
        <img src="${bldSrc(def.icon, sl.lv)}" onerror="${bldFallback(def.icon)}" alt="">
        <div><b>${def.name} <em>Lv.${sl.lv}</em></b>
        <span>${def.desc}</span>
        <em>${owner ? `담당 ${owner.name} 해제` : '담당 없음'}${dep ? ` · 부장 ${dep.name} 해제` : ''}</em></div>
      </div>
      <p class="talent-note">철거하면 이 칸이 <b>공터</b>가 되어 다른 시설을 지을 수 있습니다. <b>건설비는 돌려받지 못하고, 시설 경험도 사라집니다.</b></p>`,
      actions: [{ label: '취소' }, { label: '철거하기', primary: true, onClick: () => {
        /* 슬롯을 공터로 되돌린다 */
        sl.key = null; sl.lv = 0; sl.exp = 0; sl.uid = null; sl.deputy = null; sl.craft = 0;
        if (owner) owner.actedThisMonth = false;
        if (dep) dep.actedThisMonth = false;
        SK.save(); m.close();
        SK.openCity(cityId);
        SK.sfx.play('hammer');
        SK.toast(`${def.name}을(를) 철거했습니다 — 이 칸은 이제 공터입니다.`);
      } }],
    });
    return true;
  }
  SK.demolishSlot = demolishSlot;

  /* 증축 가능한 시설 목록 — 경험이 찼고 Lv.5 미만 */
  function upgradableSlots(cs) {
    const out = [];
    (cs.slots || []).forEach((sl, i) => {
      if (!sl.key || sl.lv >= 5) return;
      if ((sl.exp || 0) < slotExpNeed(sl.lv)) return;
      out.push({ sl, i, cost: buildCost(sl, cityIdOf(cs)), name: (SLOT_DEFS[sl.key] || {}).name || sl.key });
    });
    out.sort((a, b) => (b.sl.exp / slotExpNeed(b.sl.lv)) - (a.sl.exp / slotExpNeed(a.sl.lv)));
    return out;
  }
  SK.upgradableSlots = upgradableSlots;

  /* [모두 증축] — 가능한 시설을 1탭으로 올린다 (금이 모자라면 앞에서부터) */
  function upgradeAll(cityId) {
    SK.setPurse(cityId);
    const s = SK.state;
    const cs = s.cities[cityId];
    const list = upgradableSlots(cs);
    if (!list.length) { SK.toast('지금 증축할 수 있는 시설이 없습니다. (시설 경험이 차야 합니다)'); return; }
    const total = list.reduce((a, x) => a + x.cost, 0);
    const cash = Math.floor(s.gold);
    let spend = 0, run = 0;
    list.forEach((x) => { if (spend + x.cost <= cash) { spend += x.cost; run += 1; } });
    const rows = list.map((x) => `<div class="upall-row">
        <img src="${bldSrc(SLOT_DEFS[x.sl.key].icon, x.sl.lv)}" onerror="${bldFallback(SLOT_DEFS[x.sl.key].icon)}" alt="">
        <b>${x.name} <span>Lv.${x.sl.lv} → Lv.${x.sl.lv + 1}</span></b>
        <span>경험 ${Math.round(x.sl.exp || 0)}/${slotExpNeed(x.sl.lv)}</span>
        <em>금 ${fmt(x.cost)}</em></div>`).join('');
    const m = SK.modal({
      kicker: `${CITY[cityId].name} · 증축`, title: `${list.length}곳을 한 번에`,
      body: `<div class="upall-list">${rows}</div>
        <div class="upall-total"><span>필요 금 합계</span><b>${fmt(total)}</b></div>
        <p class="talent-note">금고 ${fmt(s.gold)}${cash < total ? ` — 금이 모자라 <b>${run}곳</b>만 증축되고 <b>${fmt(total - spend)}</b>은 남습니다` : ' — 모두 증축할 수 있습니다'}.</p>`,
      wide: true,
      actions: [{ label: '취소' }, { label: run ? `${run}곳 증축` : '증축 불가', primary: true, onClick: () => {
        if (!run) { SK.toast('금이 부족합니다.'); return; }
        let n = 0, paid = 0;
        list.forEach((x) => {
          if (s.gold < x.cost) return;
          s.gold -= x.cost;
          x.sl.exp = Math.max(0, (x.sl.exp || 0) - slotExpNeed(x.sl.lv));
          x.sl.lv += 1;
          noteBuild(cityId, x.sl.key, x.sl.lv - 1, x.sl.lv);
          n += 1; paid += x.cost;
        });
        SK.save(); SK.refreshHud(); m.close(); SK.openCity(cityId);
        SK.sfx.play('hammer');
        SK.toast(`${n}곳을 증축했습니다 — 금 −${fmt(paid)}`);
      } }],
    });
  }
  SK.upgradeAll = upgradeAll;

  /* 마당 그림 위의 건물·공터 — v5.9 시안 A
     · 그림을 가리던 담당 장수 얼굴 스티커·건물 아이콘·이중 Lv 배지를 걷어내고
       건물 위에 1줄 이름표만 남긴다 (레벨·경험은 [시설] 탭 카드에서 본다) */
  function renderYard(cityId) {
    const s = SK.state;
    const cs = s.cities[cityId];
    const c = CITY[cityId];
    const hs = $('#scene-hotspots');
    if (!hs || !cs) return;
    ensureSlots(cs, c);
    const office = `<button class="hs-pin hotspot office" style="left:${OFFICE_SPOT.x}%;top:${OFFICE_SPOT.y}%" data-key="office" aria-label="관아"><span class="hs-name">관아</span></button>`;
    const yard = cs.slots.map((sl, i) => {
      const sp = sl.key === 'wall' ? WALL_SPOT : (YARD_SPOTS[i] || { x: 50, y: 60 });
      if (!sl.key) {
        return `<button class="hs-pin yard-b empty" data-slot="${i}" style="left:${sp.x}%;top:${sp.y}%" aria-label="공터 건설">
          <span class="hs-name"><em class="hs-plus">＋</em>공터</span></button>`;
      }
      const def = SLOT_DEFS[sl.key] || { name: sl.key, icon: 'market' };
      return `<button class="hs-pin yard-b built" data-slot="${i}" style="left:${sp.x}%;top:${sp.y}%" aria-label="${def.name} Lv.${sl.lv}">
        <span class="hs-name">${def.name}</span></button>`;
    }).join('');
    hs.innerHTML = office + yard;
    hs.querySelectorAll('[data-slot]').forEach((b) => {
      b.onclick = () => openSlot(cityId, Number(b.dataset.slot));
    });
    const off = hs.querySelector('.hotspot');
    if (off) off.onclick = () => doCommand('office');
  }
  SK.renderYard = renderYard;

  /* ══════════════════════════════════════════════════════════════
     v5.65 — 공터 건설 목록 · 건설 확인
     · [시설 관리 → 내성 시설 보기]를 누르면 모달만 닫히고 "공터를 눌러라"
       토스트만 뜨던 막다른 안내를 없앴다. 빈 공터가 있으면 이 목록이 바로 열린다.
     · 시설을 탭하면 건물명·비용·효과를 보여 주고 [짓기] [취소]를 거친다
       (예전에는 확인 없이 금이 바로 빠졌고, 같은 건물을 더 지을 때만 확인했다).
     ══════════════════════════════════════════════════════════════ */
  /* v6.8a — 공터 건설 목록의 '기대 효과' 한 줄. 실제 코드(runSlots·slotMonthlyYield·crewGain)의
     Lv.1·담당 없음(기본 효과 50%) 수치를 그대로 계산해 적는다 (같은 220금 건물들이 뭐가 다른지 바로). */
  function slotBuildFx(cityId, k) {
    const s = SK.state;
    const c = CITY[cityId], cs = s && s.cities[cityId];
    if (!c || !cs || !SLOT_DEFS[k]) return '';
    const M = citySlotMul(c, cs);
    const ob = officeBonusOf(cityId);
    const mul = 0.5;                       // 담당 없음 — 기본 효과의 절반
    const n1 = (v) => Math.round(Number(v) * 10) / 10;
    const y = slotMonthlyYield(c, cs, { key: k, lv: 1 }, mul, M);
    if (k === 'market') return `월 금 +${fmt(y.gold || 0)}`;
    if (k === 'workshop') return `월 금 +${fmt(y.gold || 0)} · 담당 시 6개월에 보물 1개`;
    if (k === 'farm') return `월 군량 +${fmt(y.food || 0)} · 10월 대수확 +${n1(ECON.harvestFarm * mul * 100)}%`;
    if (k === 'barracks') return `월 병력 +${fmt(y.troops || 0)}`;
    if (k === 'training') return `월 훈련도 +${n1(0.5 * mul * M.trnM * (1 + ob.tong))}`;
    if (k === 'academy') return `수련 4명 · 1인당 월 EXP +${crewGain({ lv: 1 }, { tong: 60 })} · 17% 확률 능력 +1`;
    if (k === 'patrol') return `월 치안 +${n1(1.1 * mul * M.obPatrolM)} · 민심 +${n1(0.25 * mul)}`;
    if (k === 'wall') return `월 성벽 +${n1(0.6 * mul * M.wallM)} · 방첩(첩보·계략 차단) 최대 55%`;
    if (k === 'tavern') return '담당 시 반값 등용 · 재야 소문 탐색';
    if (k === 'lab') return '담당 시 월 1건 자동 첩보(3칸 이내)';
    return '';
  }
  SK.slotBuildFx = slotBuildFx;

  function openBuildList(cityId, idx) {
    if (SK.corpsGuard && SK.corpsGuard(cityId)) return;
    SK.setPurse(cityId);
    const s = SK.state;
    const cs = s.cities[cityId];
    const c = CITY[cityId];
    ensureSlots(cs, c);
    const sl = cs.slots[idx];
    if (!sl || sl.key) return false;
    const rows = Object.keys(SLOT_DEFS).map((k) => {
      const def = SLOT_DEFS[k];
      const same = cs.slots.filter((x) => x.key === k).length;
      return `<button class="build-row" data-k="${k}">
        <img src="${bldSrc(def.icon, 1)}" onerror="${bldFallback(def.icon)}" alt="">
        <div><b>${def.name}${same ? ` <em>이미 ${same}곳</em>` : ''}</b><span>${def.desc}</span>
          <span class="br-fx">Lv.1 기대 효과 — ${slotBuildFx(cityId, k)}</span></div>
        <em class="br-cost">금 ${fmt(ECON.buildNew)}${same ? ` · ${same + 1}채째` : ''}</em></button>`;
    }).join('');
    const m = SK.modal({
      kicker: `${c.name} · 공터 ${idx + 1}번째`, title: '무엇을 지을까',
      body: `<p class="talent-note">대부분의 건물은 담당자가 없어도 기본 효과의 50%를 냅니다. <b>첩보소는 담당이 있어야만 돌고, 공방은 담당이 있어야 보물을 만듭니다.</b> 담당 장수를 앉히면 정치·통솔·매력에 따라 100~150%까지 오르고, 그 장수는 그달 건물 일을 맡습니다.</p>
        <div class="build-list">${rows}</div>`, wide: true, actions: [{ label: '닫기' }],
    });
    m.el.querySelectorAll('.build-row').forEach((b) => {
      b.onclick = () => openBuildConfirm(cityId, idx, b.dataset.k, () => m.close());
    });
    return true;
  }
  SK.openBuildList = openBuildList;

  function openBuildConfirm(cityId, idx, k, closeList) {
    const s = SK.state;
    const cs = s.cities[cityId];
    const c = CITY[cityId];
    ensureSlots(cs, c);
    const sl = cs.slots[idx];
    if (!sl || sl.key) return;
    const def = SLOT_DEFS[k] || { name: k, desc: '' };
    const cost = ECON.buildNew;
    const same = cs.slots.filter((x) => x.key === k).length;
    const short = s.gold < cost;
    const extra = [
      k === 'lab' ? '담당 장수가 없으면 자동 첩보가 돌지 않습니다.' : '',
      k === 'workshop' ? '담당 장수가 없으면 보물 제작이 멈춥니다.' : '',
      same ? `이 성에 ${josa(def.name, 'i')} 이미 ${same}곳 — 효과가 합쳐집니다.` : '',
    ].filter(Boolean).map((t) => `<p class="talent-note">${t}</p>`).join('');
    const m = SK.modal({
      kicker: `${c.name} · 공터`, title: `${josa(def.name, 'eul')} 지을까`,
      body: `<div class="build-confirm">
          <div class="bc-row"><span>건물</span><b>${def.name}</b></div>
          <div class="bc-row"><span>비용</span><b>금 ${fmt(cost)}</b></div>
          <div class="bc-row"><span>Lv.1 기대 효과</span><b>${slotBuildFx(cityId, k)}</b></div>
          <div class="bc-row"><span>지금 금고</span><b class="${short ? 'bad' : ''}">${fmt(s.gold)}${short ? ' — 금이 모자랍니다' : ` → ${fmt(s.gold - cost)}`}</b></div>
          <p class="bc-fx"><b>효과</b> ${def.desc}</p>
        </div>${extra}`,
      actions: [
        { label: '취소' },
        { label: short ? '금 부족' : `짓기 (금 ${fmt(cost)})`, primary: true, onClick: () => {
          if (s.gold < cost) { SK.sfx.play('deny'); SK.toast(`금이 부족합니다. (필요 금 ${fmt(cost)})`); return; }
          s.gold -= cost;
          sl.key = k; sl.lv = 1; sl.uid = null; sl.exp = 0;
          if (k === 'workshop') sl.craft = 0;
          noteBuild(cityId, k, 0, 1);
          SK.save(); SK.refreshHud();
          if (closeList) closeList();
          m.close();
          SK.openCity(cityId);
          SK.sfx.play('hammer');
          SK.toast(`${josa(def.name, 'eul')} 지었습니다 — 금 -${fmt(cost)}`);
        } },
      ],
    });
    return m;
  }
  SK.openBuildConfirm = openBuildConfirm;

  /* 명령 키 → 마당 좌표 (컷인·불꽃이 건물 위에서 터진다) */
  function spotFor(key) {
    if (!key || key === 'office') return OFFICE_SPOT;
    const map = { farm: 'farm', trade: 'market', repair: 'wall', talent: 'tavern', recruit: 'barracks', train: 'training' };
    const s = SK.state;
    const cs = s && s.cities[s.lastCity];
    const idx = cs && cs.slots ? cs.slots.findIndex((sl) => sl.key === map[key]) : -1;
    return YARD_SPOTS[idx >= 0 ? idx : 0] || OFFICE_SPOT;
  }

  function openSlot(cityId, idx) {
    SK.setPurse(cityId);
    const s = SK.state;
    const cs = s.cities[cityId];
    const c = CITY[cityId];
    ensureSlots(cs, c);
    const sl = cs.slots[idx];
    if (!sl) return;
    /* v5.65 — 공터 건설은 openBuildList 하나로 (시설 관리 메뉴에서도 같은 목록) */
    if (!sl.key) { openBuildList(cityId, idx); return; }
    const def = SLOT_DEFS[sl.key];
    const g = slotOwner(cityId, sl);
    const depG = slotDeputy(cityId, sl);
    const cost = buildCost(sl, cityId);
    const needEp = slotExpNeed(sl.lv);
    const ep = Math.round(sl.exp || 0);
    const epOk = ep >= needEp;
    const free = dutyCandidates(cityId, cs, def).filter((h) => !g || h.uid !== g.uid);
    const targetRole = !g ? 'uid' : (!depG ? 'deputy' : null);
    const opts = free.map((h, i) => `<button class="target-card" data-uid="${h.uid}">
        <img class="tc-portrait ${SK.tcls(h)}" src="${SK.ptSrc(h.portrait)}" alt="">
        <div class="tc-main"><b>${h.name}${i === 0 ? ' <em class="duty-reco">추천</em>' : ''}</b><span>${SK.CLASSES[h.cls].name} · ${STAT_LABEL[def.stat] || '정치'} ${effStat(h, def.stat)}</span></div>
        <span class="tc-go">▸</span></button>`).join('');
    /* v5.10 — 담당 장수를 창 안에서 바로 본다 (누르면 장수 상세창으로) */
    const ownerOff = g && SK.officeOf ? SK.officeOf(g) : null;
    const ownerExp = g ? Math.round((g.exp || 0) / SK.expNeed(g.lv) * 100) : 0;
    const ownerCard = g ? `<button class="sd-owner" data-owner="${g.uid}" type="button">
        <img class="sd-face ${SK.tcls(g)}" src="${SK.ptSrc(g.portrait)}" alt="">
        <div class="sd-oname">
          <b>${g.name} <em>Lv.${g.lv}</em>${ownerOff && ownerOff.key !== 'none' ? `<i>${ownerOff.name}</i>` : ''}</b>
          <span class="sd-stats">${statLineHTML(g)}</span>
          <span class="sd-lvline"><span class="sd-exp"><i style="width:${Math.max(2, Math.min(100, ownerExp))}%"></i></span><em class="sd-exptxt">EXP ${g.exp || 0}/${SK.expNeed(g.lv)}</em></span>
        </div>
        <span class="sd-go">▸</span>
      </button>` : '';
    /* v5.12 — 부장(2번째) 카드 */
    const depCard = depG ? `<button class="sd-owner dep" data-owner="${depG.uid}" type="button">
        <img class="sd-face ${SK.tcls(depG)}" src="${SK.ptSrc(depG.portrait)}" alt="">
        <div class="sd-oname">
          <b>${depG.name} <em>Lv.${depG.lv}</em><i class="sd-role">부장</i></b>
          <span class="sd-stats">${statLineHTML(depG)}</span>
        </div>
        <span class="sd-go">▸</span>
      </button>` : '';
    const m = SK.modal({
      kicker: `${c.name} · ${def.name}`, title: `Lv.${sl.lv} ${def.name}`,
      body: `<div class="slot-detail">
          <img class="sd-ico" src="${bldSrc(def.icon, sl.lv)}" onerror="${bldFallback(def.icon)}" alt="">
          <div><b>${def.desc}</b>
            <span>효과 ${Math.round(slotMul(cs, sl, g) * 100)}% ${g ? `· 담당 ${g.name}` : (sl.key === 'academy' ? `· 수련생 ${academyTraineesOf(sl).length}/${ACADEMY_MAX}명` : '· 담당 없음')}${depG ? ` · 부장 ${depG.name}(+45%)` : ''}</span>
            <em>${sl.lv < 5 ? `증축 금 ${fmt(cost)}` : '최고 등급'}</em></div>
        </div>
        ${sl.key === 'workshop' ? `<div class="ws-craft">
          <div class="wc-head"><b>공방 제작</b><span>${sl.craft || 0} / ${CRAFT_MONTHS}개월</span></div>
          <div class="wc-bar"><i style="width:${Math.round((sl.craft || 0) / CRAFT_MONTHS * 100)}%"></i></div>
          <p>${g ? `${josa(g.name, 'i')} 매달 병기를 만듭니다 — <b>${CRAFT_MONTHS}개월째에 보물 1개</b> 완성 (공방 Lv.${sl.lv} · 정치·지력이 높을수록 회귀·영웅 확률 상승, 전설은 극히 드물다).` : '담당 장수가 없어 제작이 멈춰 있습니다 — 담당을 앉히면 매달 1개월씩 찹니다.'}</p>
        </div>` : ''}
        ${sl.key === 'wall' ? (() => {
          const gd = schemeGuardOf(cityId) || { wallBlock: 0, orderBlock: 0, block: 0, order: 55 };
          const wp = Math.round(gd.wallBlock * 100), op = Math.round(gd.orderBlock * 100), tp = Math.round(gd.block * 100);
          return `<div class="ws-craft"><div class="wc-head"><b>성벽·치안 계략 방어</b><span>차단 ${tp}%</span></div>
          <div class="wc-bar"><i style="width:${tp}%"></i></div>
          <p class="ws-def">성벽 Lv.${sl.lv}${g ? ` · 담당 ${g.name}` : ' · 담당 없음(절반)'} → <b>${wp}%</b> + 치안 ${Math.round(gd.order)} → <b>${op}%</b>${gd.officeBlock ? ` + 관아 ${gd.head ? gd.head.name : ''} 지력 → <b>${Math.round(gd.officeBlock * 100)}%</b>` : ''} = <b>${tp}%</b>${gd.capped ? ' (80% 상한)' : ''} — 적의 첩보·이간·유언비어를 이만큼 막습니다.</p>
          <p class="ws-def">합계는 <b>최대 80%</b>에서 멈춥니다. 성벽과 치안을 모두 끌어올려도 적 계략이 100% 막히지는 않습니다. 치안은 [순찰소] 담당 배속으로 오르고, 40 아래면 방어가 0%에 도적까지 듭니다.</p></div>`;
        })() : ''}
        ${ownerCard}
        ${depCard}
        ${(() => {
          /* v6.14b — 이 시설이 정하는 내정 상한 (수도창이 아니라 증축의 이유를 바로 보이게) */
          const stat = { market: 'comm', farm: 'agri', patrol: 'order', wall: 'def' }[sl.key];
          if (!stat) return '';
          const cap = domCapOf(cs, stat), cur = Math.round(Number(cs[stat]) || 0);
          const on = cur >= cap;
          const nextTxt = sl.lv < 5 ? `Lv.${sl.lv + 1}(상한 ${domCapStep(stat, sl.lv + 1)})` : '최고 상한 100';
          return `<div class="slot-capbox${on ? ' on' : ''}">
            <div class="scb-head"><b>내정 상한 — ${DOM_CAP_NAME[stat]}</b><span>${cur} / ${cap}</span></div>
            <i class="scb-bar"><s style="width:${Math.max(2, Math.min(100, Math.round(cur / cap * 100)))}%"></s></i>
            <p>${on
              ? `${def.name} Lv.${sl.lv} 상한은 <b>${cap}</b>입니다 — 지금 ${DOM_CAP_NAME[stat]} <b>${cur}</b>${cur > cap ? ', 상한 위' : ', 상한에 닿음'}. ${def.name}을 <b>${nextTxt}</b>로 올리면 더 오릅니다.`
              : `${def.name} Lv.${sl.lv}까지 <b>${DOM_CAP_NAME[stat]} ${cap}</b>입니다 — ${nextTxt}로 올리면 상한이 오릅니다.`}</p>
          </div>`;
        })()}
        ${sl.lv < 5 ? `<div class="slot-expbox">
          <div class="se-head"><b>시설 경험</b><span>${ep} / ${needEp}</span></div>
          <div class="se-bar"><i style="width:${Math.round(Math.min(1, ep / needEp) * 100)}%"></i></div>
          <p>${epOk ? '경험이 가득 찼습니다 — 증축할 수 있습니다.' : `지금은 달마다 약 +${slotExpMonthly(cs, sl, g, depG)}씩 찹니다 — <b>${Math.max(1, Math.ceil((needEp - ep) / Math.max(1, slotExpMonthly(cs, sl, g, depG))))}개월</b> 뒤 증축할 수 있습니다.${g ? '' : ' 담당 장수를 앉히면 훨씬 빨리 찹니다.'}`}</p>
        </div>` : ''}
        <div class="menu-list">
          ${sl.lv < 5 ? `<button data-a="up" ${(s.gold < cost || !epOk) ? 'disabled' : ''}>증축 — 금 ${fmt(cost)} (Lv.${sl.lv + 1})${epOk ? '' : ' · 경험 부족'}</button>` : ''}
          ${(!targetRole && sl.key !== 'academy') ? `<button data-a="assign">주담당 ${g ? '교체' : '임명'}</button>` : ''}
          ${(g && !targetRole) ? `<button data-a="assignDep">부장 교체 — 효과 +45%</button>` : ''}
          ${depG ? '<button data-a="freeDep">부장 해제</button>' : ''}
          ${g ? '<button data-a="free">주담당 해제 — 이번 달 자유 행동</button>' : ''}
          ${sl.key === 'academy' ? `<button data-a="crew">수련관 — 수련생 고르기 (${academyTraineesOf(sl).length}/${ACADEMY_MAX}명)</button>` : ''}
          ${sl.key === 'training' ? '<p class="talent-note slot-fixed-note">연병장은 주둔 병사의 훈련도·사기만 올립니다. 장수 육성은 <b>수련관</b>에서 합니다.</p>' : ''}
          ${(isFortLike(c) && (sl.fixed || isFortFixedKey(sl.key)))
            ? `<button data-a="demolish" class="slot-demolish" disabled>철거 불가 — ${typeName(c.type)} 고정 시설</button>`
            : '<button data-a="demolish" class="slot-demolish">철거 — 공터로 되돌리기</button>'}
        </div>
        ${targetRole && free.length ? `<p class="duty-pick-head">${targetRole === 'deputy' ? '부장' : '주담당'}으로 앉힐 장수 <em>카드를 누르면 바로 배속됩니다</em></p><div class="target-list">${opts}</div>` : ''}`,
      wide: true, actions: [{ label: '닫기' }],
    });
    m.el.querySelectorAll('[data-a]').forEach((b) => {
      b.onclick = () => {
        const a = b.dataset.a;
        if (a === 'up') {
          if (s.gold < cost) { SK.toast('금이 부족합니다.'); return; }
          if ((sl.exp || 0) < slotExpNeed(sl.lv)) { SK.toast(`시설 경험이 부족합니다. (${Math.round(sl.exp || 0)}/${slotExpNeed(sl.lv)})`); return; }
          s.gold -= cost;
          sl.exp = Math.max(0, (sl.exp || 0) - slotExpNeed(sl.lv));
          const fromLv = sl.lv;
          sl.lv += 1;
          noteBuild(cityId, sl.key, fromLv, sl.lv);
          SK.save(); SK.refreshHud(); m.close(); SK.openCity(cityId);
          SK.toast(`${def.name} Lv.${sl.lv} 증축 완료`);
          SK.sfx.play('hammer');
        } else if (a === 'free') {
          sl.uid = null;
          SK.save(); m.close(); SK.openCity(cityId);
          SK.toast('주담당을 해제했습니다. 이번 달 자유 행동이 돌아옵니다.');
        } else if (a === 'freeDep') {
          sl.deputy = null;
          SK.save(); m.close(); SK.openCity(cityId);
          SK.toast('부장을 해제했습니다.');
        } else if (a === 'assign') {
          m.close();
          openDutyPick(cityId, idx, 'uid');
        } else if (a === 'assignDep') {
          m.close();
          openDutyPick(cityId, idx, 'deputy');
        } else if (a === 'crew') {
          m.close();
          openAcademy(cityId, idx);
        } else if (a === 'demolish') {
          m.close();
          setTimeout(() => demolishSlot(cityId, idx), 40);
        }
      };
    });
    m.el.querySelectorAll('.target-card[data-uid]').forEach((b) => {
      b.onclick = () => {
        sl[targetRole || 'uid'] = b.dataset.uid;
        const h = cityGens(cityId).find((x) => x.uid === b.dataset.uid);
        SK.save(); m.close(); SK.openCity(cityId);
        SK.toast(`${josa(h ? h.name : '', 'i')} ${def.name} ${targetRole === 'deputy' ? '부장' : '담당'}이 되었습니다. (배속은 행동을 쓰지 않습니다)`);
      };
    });
    /* v5.10 — 담당 장수 카드를 누르면 장수 상세창(스탯·보물·경험)으로
       v5.12 — 부장 카드도 같은 방식 */
    m.el.querySelectorAll('.sd-owner').forEach((btn) => {
      btn.onclick = () => {
        const uid = btn.dataset.owner;
        m.close();
        setTimeout(() => { if (SK.showHeroInfo) SK.showHeroInfo(uid); }, 60);
      };
    });
  }
  SK.openSlot = openSlot;
  /* 브리프에서 부르는 이름 — 장수 상세창 */
  SK.openGeneralDetail = function (uid) { showHeroInfo(uid); };

  /* v5.7 — 연병장 수련 명단: 남는 대기 장수를 여러 명 넣어 두고 매달 경험치를 쌓는다 */
  /* v5.93 — 수련관 창: 장수 최대 4명을 배속해 매달 수련시킨다 (연병장의 장수 육성 기능을 옮겨 왔다) */
  function openAcademy(cityId, idx) {
    SK.setPurse(cityId);
    const s = SK.state;
    const cs = s.cities[cityId];
    ensureSlots(cs, CITY[cityId]);
    let sl = (cs.slots || [])[idx];
    if (!sl || sl.key !== 'academy') sl = (cs.slots || []).find((x) => x.key === 'academy') || sl || { lv: 1 };
    const crew = academyTraineesOf(sl);
    const allHere = cityGens(cityId);
    /* v5.97 — 기술 연구에 매인 장수는 수련관 후보에서도 빠진다 */
    const gens = allHere.filter((g) => (!onDuty(g, cityId) || crew.indexOf(g.uid) >= 0) && (!SK.researchOf(g) || crew.indexOf(g.uid) >= 0));
    const slotHtml = [];
    for (let i = 0; i < ACADEMY_MAX; i += 1) {
      const uid = crew[i];
      const h = uid ? allHere.find((x) => x.uid === uid) : null;
      slotHtml.push(h
        ? `<button type="button" class="academy-trainee-slot filled" data-uid="${h.uid}" title="${h.name} 빼기">
             <img class="${SK.tcls(h)}" src="${SK.ptSrc(h.portrait)}" alt="">
             <em>${h.name}</em><i class="ats-out">×</i></button>`
        : `<span class="academy-trainee-slot empty" aria-label="빈 수련 자리">＋</span>`);
    }
    const rows = gens.map((h) => {
      const on = crew.indexOf(h.uid) >= 0;
      const months = h.academyMonths || 0;
      return `<div class="crew-row">
        <img class="${SK.tcls(h)}" src="${SK.ptSrc(h.portrait)}" alt="">
        <div class="cw-main"><b>${h.name}</b><span>${SK.classTitle(h.cls, h.lv)} · Lv.${h.lv} · 무 ${h.wu} 지 ${h.ji} 통 ${h.tong} 정 ${h.pol} 매 ${h.cha}${months ? ` · 수련 ${months}개월` : ''}${onDuty(h.uid, cityId) ? ' · 담당 중' : ''}</span></div>
        <span class="cw-gain">EXP +${crewGain(sl, h)}</span>
        <button class="onoff ${on ? 'on' : ''}" data-uid="${h.uid}">${on ? '빼기' : '넣기'}</button>
      </div>`;
    }).join('');
    const m = SK.modal({
      kicker: `${CITY[cityId].name} 수련관`, title: `장수 수련 — Lv.${sl.lv || 1} · ${crew.length}/${ACADEMY_MAX}명`,
      body: `<p class="talent-note">수련 등록한 장수는 <b>달이 바뀔 때 수련 경험치</b>를 얻고, 가끔 <b>5대 능력치(무·지·통·정·매)</b> 중 하나가 +1 오릅니다(상한 100, 1년이면 대략 +2).</p>
        <div class="academy-trainee-wrap">${slotHtml.join('')}</div>
        <p class="talent-note"><b>수련 중에도 출진과 다른 내정 명령을 그대로 할 수 있습니다.</b> 연병장은 이제 병사 훈련만 맡습니다.</p>
        <div class="crew-list academy-list">${rows || '<p class="tr-empty">수련에 넣을 수 있는 장수가 없습니다. (건물 담당 장수는 뺄 수 없습니다)</p>'}</div>
        <p class="talent-note">지금 ${crew.length}명 수련 중 · 수련관 하나에 최대 ${ACADEMY_MAX}명.</p>`,
      wide: true, actions: [{ label: '닫기' }],
    });
    m.el.querySelectorAll('button[data-uid]').forEach((b) => {
      b.onclick = () => {
        const uid = b.dataset.uid;
        const cur = academyTraineesOf(sl);
        const i = cur.indexOf(uid);
        if (i >= 0) {
          cur.splice(i, 1);
          const h0 = s.heroes.find((x) => x.uid === uid);
          SK.toast(`${josa(h0 ? h0.name : '', 'eul')} 수련관에서 뺐습니다.`);
        } else {
          if (cur.length >= ACADEMY_MAX) { SK.toast(`수련관 한 곳에는 ${ACADEMY_MAX}명까지 수련 등록할 수 있습니다.`); return; }
          cur.push(uid);
          const h0 = s.heroes.find((x) => x.uid === uid);
          SK.toast(`${josa(h0 ? h0.name : '', 'eul')} 수련생으로 등록했습니다 — 달이 바뀌면 수련이 시작됩니다.`);
        }
        SK.save();
        m.close();
        openAcademy(cityId, idx);
      };
    });
  }
  SK.openAcademy = openAcademy;
  /* 옛 이름 호출 자리(내정 메뉴 등)는 수련관으로 잇는다 */
  SK.openTrainCrew = openAcademy;

  /* 달이 바뀔 때 수련관 배속 장수가 경험치·능력치를 얻는다.
     행동력은 쓰지 않는다 — v5.88의 '시설 배속 장수도 출진 가능' 규칙 그대로. */
  function runAcademy(s) {
    const rows = [];
    SK.CITY_LIST.forEach((c) => {
      const cs = s.cities[c.id];
      if (!cs || cs.owner !== PF()) return;
      (cs.slots || []).forEach((sl) => {
        if (!sl || sl.key !== 'academy') return;
        const keep = [];
        academyTraineesOf(sl).forEach((uid) => {
          const h = s.heroes.find((x) => x.uid === uid);
          if (!h || h.city !== c.id || h.marchId) return;   // 다른 성으로 갔거나 행군 중이면 빠진다
          const r = academyTrainOnce(sl, h);
          rows.push({ city: CITY[c.id].name, name: h.name, gain: r.gain, up: r.up, months: h.academyMonths || 0 });
          keep.push(uid);
        });
        sl.trainees = keep;
      });
      /* v5.93 — 연병장의 옛 수련 명단(trainCrew)은 폐지 — 저장에 남아 있으면 비운다 */
      if (Array.isArray(cs.trainCrew) && cs.trainCrew.length) cs.trainCrew = [];
    });
    return rows;
  }
  SK.runAcademy = runAcademy;
  SK.runTrainCrew = function () { return []; };

  /* v5.3 — 9종 건물 모두 해당 능력치가 높은 순으로 앉힐 후보를 정렬하고 1등에게 [추천] */
  const STAT_LABEL = { pol: '정치', cha: '매력', tong: '통솔', wu: '무력', ji: '지력' };
  function dutyCandidates(cityId, cs, def) {
    const stat = (def && def.stat) || 'pol';
    const free = cityGens(cityId).filter((h) => !SK.researchOf(h) && !cs.slots.some((x) => x.uid === h.uid || x.deputy === h.uid));
    return free.slice().sort((a, b) => {
      const d = effStat(b, stat) - effStat(a, stat);
      return d || String(a.name).localeCompare(String(b.name));
    });
  }

  /* v5.5 — 장수가 건물에 어울리는 점수 (해당 능력치 중심 + 종합 능력치 약간) */
  function dutyScore(h, def) {
    const stat = effStat(h, (def && def.stat) || 'pol');
    const total = effStat(h, 'pol') + effStat(h, 'tong') + effStat(h, 'cha') + effStat(h, 'ji') + effStat(h, 'wu');
    return stat * 10 + total * 0.25;
  }

  /* v5.5 — 성의 건물-장수 최선 배속안. 지어진 건물 전체를 놓고 점수가 높은 짝부터 고른다 */
  function bestDutyPlan(cityId) {
    const s = SK.state;
    const cs = s.cities[cityId];
    if (!cs) return [];
    const lord = ((s.factions[PF()] || {}).lord) || '';
    const slots = (cs.slots || []).filter((sl) => sl.key);
    const onDutyUids = {};
    slots.forEach((sl) => { if (sl.uid) onDutyUids[sl.uid] = true; if (sl.deputy) onDutyUids[sl.deputy] = true; });
    const depUids = {};
    slots.forEach((sl) => { if (sl.deputy) depUids[sl.deputy] = true; });
    /* v5.97 — 기술 연구에 매인 장수는 배속 후보에서 빠진다 */
    const gens = cityGens(cityId).filter((g) => g.name !== lord && !depUids[g.uid] && !SK.researchOf(g) && (!g.actedThisMonth || onDutyUids[g.uid]));
    const pairs = [];
    slots.forEach((sl) => {
      const def = SLOT_DEFS[sl.key] || { stat: 'pol' };
      gens.forEach((g) => pairs.push({ sl: sl, g: g, score: dutyScore(g, def) }));
    });
    pairs.sort((a, b) => b.score - a.score || String(a.g.name).localeCompare(String(b.g.name)));
    const usedG = {}, usedS = {};
    const plan = [];
    pairs.forEach((p) => {
      const si = slots.indexOf(p.sl);
      if (usedG[p.g.uid] || usedS[si]) return;
      usedG[p.g.uid] = true; usedS[si] = true;
      plan.push(p);
    });
    return plan;
  }
  SK.bestDutyPlan = bestDutyPlan;

  /* v5.5 — [자동 배속] 빈 건물만 채우지 않고, 성 안 건물 전체를 최선으로 다시 앉힌다.
     월이 바뀔 때도 돌릴 수 있게 silent 옵션을 둔다(알림·화면 갱신 없음). */
  function autoAssignDuty(cityId, opts) {
    const silent = !!(opts && opts.silent);
    const s = SK.state;
    const cs = s.cities[cityId];
    if (!cs) return 0;
    const slots = (cs.slots || []).filter((sl) => sl.key);
    if (!slots.length) { if (!silent) SK.toast('배속할 건물이 없습니다. 먼저 공터에 건물을 지으세요.'); return 0; }
    const before = slots.map((sl) => `${sl.uid || ''}+${sl.deputy || ''}`).join('|');
    const plan = bestDutyPlan(cityId);
    if (!plan.length) { if (!silent) SK.toast('앉힐 수 있는 대기 장수가 없습니다.'); return 0; }
    /* v5.12 — 자동 배속은 주담당 자리만 채운다. 부장(2번째)은 사용자가 직접 임명한다
       (탐색·등용·징병·훈련에 보낼 대기 장수를 남겨 두기 위해서) */
    slots.forEach((sl) => { sl.uid = null; });
    plan.forEach((p) => { p.sl.uid = p.g.uid; });
    const after = slots.map((sl) => `${sl.uid || ''}+${sl.deputy || ''}`).join('|');
    const changed = before !== after;
    if (!silent) {
      SK.save();
      SK.openCity(cityId);
      SK.sfx.play('ui');
      SK.toast(changed
        ? `건물 ${plan.length}곳의 주담당을 최선으로 다시 앉혔습니다. (부장은 직접 임명)`
        : `이미 최선의 주담당 배속입니다 — 건물 ${plan.length}곳.`);
    }
    return changed ? plan.length : 0;
  }
  SK.autoAssignDuty = autoAssignDuty;

  function openDutyPick(cityId, idx, role) {
    const cs = SK.state.cities[cityId];
    const sl = cs.slots[idx];
    const def = SLOT_DEFS[sl.key];
    const isDep = role === 'deputy';
    const other = isDep ? sl.uid : sl.deputy;
    const free = dutyCandidates(cityId, cs, def).filter((h) => h.uid !== other);
    if (!free.length) { SK.toast('앉힐 수 있는 장수가 없습니다. (모두 다른 건물을 맡고 있습니다)'); return; }
    const rows = free.map((h, i) => `<button class="target-card" data-uid="${h.uid}">
      <img class="tc-portrait ${SK.tcls(h)}" src="${SK.ptSrc(h.portrait)}" alt="">
      <div class="tc-main"><b>${h.name}${i === 0 ? ' <em class="duty-reco">추천</em>' : ''}</b><span>${SK.CLASSES[h.cls].name} · ${STAT_LABEL[def.stat] || '정치'} ${effStat(h, def.stat)}</span></div>
      <span class="tc-go">▸</span></button>`).join('');
    const m = SK.modal({ kicker: `${CITY[cityId].name} · ${def.name}`, title: isDep ? '부장은 누구로?' : '누구에게 맡길까',
      body: `<p class="talent-note">${isDep ? '부장은 주담당과 함께 건물 효과를 +45% 올리고, 매달 시설 경험과 공훈치를 함께 받습니다.' : '주담당은 그달 건물 일을 맡습니다. (배속은 행동을 쓰지 않습니다)'}</p>
        <div class="target-list">${rows}</div>`, wide: true, actions: [{ label: '취소' }] });
    m.el.querySelectorAll('.target-card[data-uid]').forEach((b) => {
      b.onclick = () => {
        sl[isDep ? 'deputy' : 'uid'] = b.dataset.uid;
        const h = cityGens(cityId).find((x) => x.uid === b.dataset.uid);
        SK.save(); m.close(); SK.openCity(cityId);
        SK.toast(`${josa(h ? h.name : '', 'i')} ${def.name} ${isDep ? '부장' : '담당'}이 되었습니다. (배속은 행동을 쓰지 않습니다)`);
      };
    });
  }

  /* v5.10 — 농원·시장 담당 장수가 달을 넘기면 도시의 농업·상업이 실제로 오른다 (+1~3)
     = 건물 레벨과 담당 장수의 정치(농사는 정치·통솔) 능력에 비례 */
  function statGrowOf(sl, g) {
    const def = SLOT_DEFS[sl.key] || { stat: 'pol' };
    const st = (g && (g[def.stat] || 60)) || 60;
    const raw = 1 + ((Number(sl.lv) || 1) - 1) * 0.34 + (st - 60) / 45;
    return clamp(Math.round(raw), 1, 3);
  }
  SK.statGrowOf = statGrowOf;

  /* ══════════════════════════════════════════════════════════════
     v5.40 — 공방 제작: 담당 장수가 앉아 있으면 매달 게이지 +1,
     6개월째에 보물 1개를 만든다. 공방 Lv·담당 정치/지력이 높을수록
     회귀·영웅 확률이 오르고 전설은 극히 드물다.
     ══════════════════════════════════════════════════════════════ */
  const CRAFT_MONTHS = 6;   // v5.58 — 오래 해 보니 3개월은 너무 잦았다: 6개월에 1개
  SK.CRAFT_MONTHS = CRAFT_MONTHS;
  function workshopCraft(st, c, cs, sl, g) {
    if (!sl || sl.key !== 'workshop') return null;
    sl.craft = (sl.craft || 0) + 1;
    if (sl.craft < CRAFT_MONTHS) {
      return { progress: sl.craft, need: CRAFT_MONTHS, done: false, city: c.name, hero: g ? g.name : '' };
    }
    sl.craft = 0;
    const s = SK.state || st;
    const lv = clamp(Math.round(sl.lv || 1), 1, 5);
    const q = ((g ? effStat(g, 'pol') : 60) + (g ? effStat(g, 'ji') : 60)) / 2;
    const w = {
      '일반': Math.max(8, 58 - lv * 5 - Math.max(0, q - 60) * 0.6),
      '회귀': 30 + lv * 2,
      '영웅': 10 + lv * 3 + Math.max(0, q - 60) * 0.35,
      '전설': 0.3 + lv * 0.3 + Math.max(0, q - 70) * 0.04,
    };
    const grades = Object.keys(w);
    const totalW = grades.reduce((a, k) => a + w[k], 0);
    let r = Math.random() * totalW, grade = '일반';
    for (const k of grades) { r -= w[k]; if (r <= 0) { grade = k; break; } }
    const owned = new Set(s.treasures || []);
    (s.heroes || []).forEach((h) => Object.values(h.equip || {}).forEach((id) => owned.add(id)));
    let pool = SK.TREASURES.filter((t) => !owned.has(t.id) && treasureOpen(t) && t.grade === grade);
    if (!pool.length) pool = SK.TREASURES.filter((t) => !owned.has(t.id) && treasureOpen(t));
    if (!pool.length) return { progress: CRAFT_MONTHS, need: CRAFT_MONTHS, done: false, full: true, city: c.name, hero: g ? g.name : '' };
    /* v5.81 — 공방도 진영을 번갈아 고른다 */
    const t = SK.rollTreasureFrom(pool, { grade: pool.some((x) => x.grade === grade) ? grade : null, source: 'workshop' }) || pool[0];
    s.treasures = s.treasures || [];
    s.treasures.push(t.id);
    if (SK.codexTreasure) SK.codexTreasure(t.id);
    if (g && SK.gainExp) SK.gainExp(g, 18);
    return { progress: CRAFT_MONTHS, need: CRAFT_MONTHS, done: true, city: c.name, hero: g ? g.name : '',
      treasure: t.name, grade: t.grade, tid: t.id };
  }
  SK.workshopCraft = workshopCraft;

  /* ══════════════════════════════════════════════════════════════
     v5.40 — 성벽의 방첩: 성벽 시설 Lv와 담당 통솔이 높을수록
     적의 첩보·이간·유연비어가 성문 앞에서 막힌다 (최대 55% 차단)
     ══════════════════════════════════════════════════════════════ */
  function wallGuardOf(cityId) {
    const s = SK.state;
    const cs = s && s.cities[cityId];
    if (!cs || cs.owner !== PF()) return null;
    const sl = (cs.slots || []).find((x) => x.key === 'wall');
    if (!sl) return null;
    const lv = clamp(Math.round(sl.lv || 1), 1, 5);
    const g = slotOwner(cityId, sl);
    let block = lv * 0.05;                            // 담당 없이도 Lv만큼 5~25%
    if (g) block += 0.05 + Math.max(0, effStat(g, 'tong') - 60) * 0.002;
    block = clamp(block, 0, 0.55);
    return { sl, lv, g, block };
  }
  SK.wallGuardOf = wallGuardOf;

  /* ══════════════════════════════════════════════════════════════
     v5.46 — 치안(order)의 계략 방어
     · 성벽 방첩(최대 55%)에 치안 방어(50부터 100까지 최대 +25%)를 더한다
     · 합계는 80%에서 막는다 — 성벽 Lv.5·통솔 100에 치안 100이어도
       100% 차단은 없다(적 계략이 최소 20%는 통한다)
     ══════════════════════════════════════════════════════════════ */
  const SCHEME_CAP = { wall: 0.55, order: 0.25, office: 0.06, total: 0.80 };
  SK.SCHEME_CAP = SCHEME_CAP;
  function orderGuardOf(cs) {
    const o = cs && cs.order != null ? clamp(cs.order, 0, 100) : 55;
    return o >= 50 ? Math.min(SCHEME_CAP.order, (o - 50) * 0.005) : 0;
  }
  function schemeGuardOf(cityId) {
    const s = SK.state;
    const cs = s && s.cities[cityId];
    if (!cs || cs.owner !== PF()) return null;
    const wall = wallGuardOf(cityId);
    const wallBlock = wall ? wall.block : 0;
    const order = cs.order == null ? 55 : clamp(cs.order, 0, 100);
    const orderBlock = orderGuardOf(cs);
    /* v5.48 — 관아 머리(군주·태수)의 지력 → 계략 방어. 최대 +6%지만
       성벽·치안과 합쳐 80%를 넘지 못한다 (100% 차단은 여전히 없다) */
    const ob = officeBonusOf(cityId);
    const officeBlock = ob.ji;
    const block = Math.min(SCHEME_CAP.total, wallBlock + orderBlock + officeBlock);
    const raw = wallBlock + orderBlock + officeBlock;
    return {
      sl: wall ? wall.sl : null, lv: wall ? wall.lv : 0, g: wall ? wall.g : null,
      wallBlock, order, orderBlock, officeBlock, raw, capped: raw > SCHEME_CAP.total + 1e-9,
      head: ob.head ? ob.head.hero : null, block,
    };
  }
  SK.orderGuardOf = orderGuardOf;
  SK.schemeGuardOf = schemeGuardOf;

  /* 달이 바뀔 때 건물이 내놓는 결산 — 담당 장수는 경험치를 얻는다 */
  function runSlots(st) {
    const log = [];
    SK.CITY_LIST.forEach((c) => {
      const cs = st.cities[c.id];
      if (!cs || cs.owner !== PF()) return;
      ensureSlots(cs, c);
      let gold = 0, food = 0, troops = 0, train = 0, loyalty = 0, def = 0, order = 0;
      let agri = 0, comm = 0;          // v5.10 — 배속 장수가 밀어 올린 농업·상업
      let merit = 0;                   // v5.10 — 이 성에서 이번 달에 쌓인 공훈치
      const grow = [];                 // v5.4 — 월정산에 보여 줄 시설 성장 기록
      /* v5.40 — 정책·보물이 이 성의 시설 생산에도 그대로 붙는다 */
      /* v5.63 — 배율·시설 생산은 citySlotMul·slotMonthlyYield 한 곳에서 (성 요약과 같은 값) */
      const officeB = officeBonusOf(c.id);
      const obTrainM = 1 + officeB.tong;   /* v5.48 — 통솔: 병영 징병량 + 연병장·훈련 */
      const M = citySlotMul(c, cs);
      /* v6.14b — 시설 담당 장수가 밀어 올리는 내정도 시설 Lv 상한에서 멈춘다 */
      const capA = domCapOf(cs, 'agri'), capC = domCapOf(cs, 'comm');
      const capO = domCapOf(cs, 'order'), capD = domCapOf(cs, 'def');
      const before = { agri: Number(cs.agri) || 0, comm: Number(cs.comm) || 0 };
      let craft = null;                // v5.40 — 공방 제작 (6개월에 보물 1개)
      if (cs.order == null) cs.order = 55;
      cs.slots.forEach((sl) => {
        if (!sl.key) return;
        const g = slotOwner(c.id, sl);
        const dep = slotDeputy(c.id, sl);
        const mul = slotMul(cs, sl, g);
        const lv = sl.lv;
        /* v5.2 — 시설 경험치. 담당 장수가 있으면 빨리, 없으면 천천히 쌓인다 */
        if (lv < 5) {
          /* v5.90 — 실제 적립도 slotExpMonthly 한 곳에서 (예전엔 이 줄에 식이 따로 박혀
             slotExpMonthly를 고쳐도 성장 속도가 바뀌지 않았다) */
          let gain = slotExpMonthly(cs, sl, g, dep);
          /* v5.41 — 첩보소는 살필 이웃 성이 없으면 일을 안 하므로 경험도 절반만 쌓는다 */
          if (sl.key === 'lab' && !spyTargets(c.id).length) gain = Math.round(gain * 0.5);
          sl.exp = (sl.exp || 0) + gain;
          grow.push({ city: c.name, key: sl.key, name: (SLOT_DEFS[sl.key] || {}).name || sl.key,
            lv: lv, gain: gain, exp: sl.exp, need: slotExpNeed(lv), duty: !!g });
        }
        /* v5.63 — 생산액·생산량은 slotMonthlyYield 하나가 정한다 */
        const y = slotMonthlyYield(c, cs, sl, mul, M);
        if (y.gold) gold += y.gold;
        if (y.food) food += y.food;
        if (y.troops) troops += y.troops;
        if (sl.key === 'market') { if (g) comm += statGrowOf(sl, g); if (dep) comm += Math.max(1, Math.round(statGrowOf(sl, dep) * 0.5)); }
        else if (sl.key === 'farm') { if (g) agri += statGrowOf(sl, g); if (dep) agri += Math.max(1, Math.round(statGrowOf(sl, dep) * 0.5)); }
        else if (sl.key === 'training') { train += 0.5 * lv * mul * M.trnM * obTrainM; if (g) SK.gainExp(g, Math.round(40 * lv * mul)); }
        else if (sl.key === 'patrol') { order += 1.1 * lv * mul * M.obPatrolM; loyalty += 0.25 * lv * mul; }
        else if (sl.key === 'wall') def += 0.6 * lv * mul * M.wallM;
        else if (sl.key === 'workshop') {
          /* v5.40 — 담당이 앉아 있으면 매달 제작 +1, 6개월째에 보물 1개 */
          if (g) craft = workshopCraft(st, c, cs, sl, g);
        }
        else if (sl.key === 'tavern') { if (g) SK.gainExp(g, 20); }
        if (g && sl.key !== 'training' && sl.key !== 'tavern') SK.gainExp(g, Math.round(16 * lv * mul));
        /* v5.10 — 건물 일을 맡은 장수는 공훈치도 쌓는다 */
        if (g) { const m = 2 + Math.round(lv * 0.6); SK.gainMerit(g, m); merit += m; }
        /* v5.12 — 부장도 함께 EXP·공훈치를 얻는다 */
        if (dep) {
          if (sl.key !== 'training' && sl.key !== 'tavern') SK.gainExp(dep, Math.round(10 * lv));
          const m2 = 1 + Math.round(lv * 0.35);
          SK.gainMerit(dep, m2); merit += m2;
        }
      });
      /* v5.11 — 건물 수입도 그 성의 금고·창고로 들어간다 */
      if (gold) cs.gold = (cs.gold || 0) + gold;
      if (food) cs.food = (cs.food || 0) + food;
      if (troops) cs.troops = clamp(cs.troops + troops, 0, cityCap(cs));
      if (train) cs.train = clamp((cs.train == null ? 50 : cs.train) + train, 0, 100);
      if (loyalty) cs.loyalty = clamp(cs.loyalty + loyalty, 0, 100);
      if (order) cs.order = domGrow(cs.order, order, capO);
      /* 순찰소가 없으면 치안이 조금씩 풀린다 — 관아 머리의 무력이 높으면 더 늦게 풀린다 */
      else cs.order = clamp(cs.order - 0.5 * (1 - officeB.wu * 0.5), 0, 100);
      if (def) cs.def = domGrow(cs.def, def, capD);
      if (agri) cs.agri = domGrow(cs.agri, agri, capA);
      if (comm) cs.comm = domGrow(cs.comm, comm, capC);
      /* 상한에서 잘린 뒤의 실제 증가만 보고한다 */
      agri = Math.round((Number(cs.agri) || 0) - before.agri);
      comm = Math.round((Number(cs.comm) || 0) - before.comm);
      if (gold || food || troops || grow.length || agri || comm || craft) {
        log.push({ city: c.name, gold, food, troops, grow, agri, comm, merit, craft });
      }
    });
    return log;
  }
  SK.runSlots = runSlots;

  /* ══════════════════════════════════════════════════════════════
     v5.39 — 첩보소(옛 연구소 자리)
     · 지력 담당을 앉힌 성은 달마다 3칸 안 적성 하나를 자동 정찰 (가까운 순)
     · 이미 정찰한 적성에는 시설 Lv·담당 지력 비례로 이간계/유언비어
     · 결과는 월정산 '첩보소 첩보'에 한 줄씩 보고한다
     ══════════════════════════════════════════════════════════════ */
  const SPY_SCOUT_MONTHS = 3;
  function spyOfficeAt(cityId) {
    const s = SK.state;
    const cs = s && s.cities[cityId];
    if (!cs || cs.owner !== PF()) return null;
    const sl = (cs.slots || []).find((x) => x.key === 'lab');
    if (!sl) return null;
    const g = slotOwner(cityId, sl);
    if (!g) return null;
    return { sl, g, dep: slotDeputy(cityId, sl) };
  }
  SK.spyOfficeAt = spyOfficeAt;
  function spyTargets(cityId) {
    const s = SK.state;
    /* v5.41 — 재야(중립) 성도 첩보 대상에 넣는다. [출진]으로 공격할 수 있는 대상인데
       첩보소만 적성을 고집해, 고구려·신라·조선처럼 이웃이 전부 재야인 세력은
       담당을 앉혀도 몇 달째 아무 일도 하지 않았다.
       v5.58 — 이웃 1칸만 보던 것을 '내 성에서 3칸 이내, 가까운 순'으로 넓힌다 */
    return citiesWithinHops(cityId, { maxHop: SCHEME_HOPS }).map((x) => x.id);
  }
  function runSpyOffices(s) {
    const log = [], news = [], wall = [];
    SK.CITY_LIST.forEach((c) => {
      const off = spyOfficeAt(c.id);
      if (!off) return;
      const lv = clamp(Math.round(off.sl.lv || 1), 1, 5);
      const ji = effStat(off.g, 'ji') + (off.dep ? Math.round(effStat(off.dep, 'ji') * 0.4) : 0);
      const targets = spyTargets(c.id);
      if (!targets.length) {
        /* v5.41 — 살필 성이 아예 없으면 조용히 끝내지 않고 한 번은 보고한다
           (시설 경험치는 runSlots에서 절반만 쌓인다) */
        if (!off.sl.spyIdleNoted) {
          off.sl.spyIdleNoted = 1;
          log.push({ city: c.name, hero: off.g.name, acts: [], fail: 0, note: '이웃에 살필 성이 없습니다 — 첩보소가 대기합니다' });
        }
        return;
      }
      off.sl.spyIdleNoted = 0;
      const row = { city: c.name, hero: off.g.name, acts: [], fail: 0 };
      /* 1) 자동 정찰 — 아직 안 본 성, 또는 두 달 안에 만료되는 성 */
      const need = targets.filter((id) => {
        const st = s.cities[id];
        return !isScouted(st) || Number(st.scoutedUntil) - s.turn <= 1;
      });
      if (need.length) {
        /* v5.58 — 가까운 성부터 (같은 칸 수 안에서만 무작위) */
        const hd = {};
        citiesWithinHops(c.id, { maxHop: SCHEME_HOPS }).forEach((x) => { hd[x.id] = x.hop; });
        const hmin = Math.min.apply(null, need.map((id) => hd[id] || 9));
        const pool = need.filter((id) => (hd[id] || 9) === hmin);
        const id = pool[Math.floor(Math.random() * pool.length)];
        const st = s.cities[id];
        const fresh = !isScouted(st);
        st.scoutedUntil = s.turn + SPY_SCOUT_MONTHS;
        st.scoutedFrom = c.id;
        st.scoutedBy = off.g.uid;
        row.acts.push({ kind: 'scout', text: `${CITY[id].name} ${fresh ? '정찰' : '재정찰'} (${SPY_SCOUT_MONTHS}개월)` });
        SK.gainExp(off.g, 6);
      }
      /* 2) 이간계 · 유언비어 — 이미 정찰한 3칸 안 적성 하나 (같은 성은 2달 쉬어 간다: 한 성만 파고들지 않게) */
      const seen = targets.filter((id) => isScouted(s.cities[id]) && Number(s.cities[id].spyHitTurn || -9) <= s.turn - 2);
      if (seen.length) {
        /* v5.58 — 계략도 가까운 성부터 */
        const hd2 = {};
        citiesWithinHops(c.id, { maxHop: SCHEME_HOPS }).forEach((x) => { hd2[x.id] = x.hop; });
        const hmin2 = Math.min.apply(null, seen.map((id) => hd2[id] || 9));
        const pool2 = seen.filter((id) => (hd2[id] || 9) === hmin2);
        const id = pool2[Math.floor(Math.random() * pool2.length)];
        const st = s.cities[id];
        const gens = (st.genIds || []).map((gid) => SK.GEN_BY_ID[gid]).filter(Boolean);
        const estrange = gens.length > 0 && Math.random() < 0.55;
        /* v5.40 — 보물의 첩보 성공률(+N%)이 자동 계략에도 붙는다 */
        const spyM = 1 + Math.min(0.5, cityTfx(c.id, 'spy', 50) / 100);
        /* v5.48 — 관아 머리(군주·태수)의 지력 → 첩보소 계략 성공률 (최대 +6%) */
        const obSpy = 1 + officeBonusOf(c.id).ji;
        const p = clamp((0.30 + lv * 0.07 + (ji - 60) * 0.006) * spyM * obSpy, 0.15, 0.95);
        if (Math.random() < p) {
          if (estrange) {
            const g = gens.slice().sort((a, b) => enemyLoyal(a) - enemyLoyal(b))[0];
            const before = enemyLoyal(g);
            const cut = 8 + lv * 2 + Math.floor(Math.random() * 4);
            const after = setEnemyLoyal(g.id, before - cut);
            row.acts.push({ kind: 'estrange', text: `${CITY[id].name} 이간계 성공 — ${g.name} 충성 ${before}→${after}` });
          } else {
            const before = Math.round(st.loyalty);
            const cut = 5 + lv + Math.floor(Math.random() * 3);
            st.loyalty = clamp(st.loyalty - cut, 10, 100);
            row.acts.push({ kind: 'rumor', text: `${CITY[id].name} 유언비어 성공 (민심 −${before - Math.round(st.loyalty)})` });
          }
          SK.gainMerit(off.g, 2);
          st.spyHitTurn = s.turn;
        } else {
          row.fail += 1;
        }
      }
      if (row.acts.length || row.fail) log.push(row);
    });
    /* AI 세력도 첩보소가 남아 있으면(우리 성을 빼앗아 시설이 그대로 남은 경우) 가볍게 소문만 — 과하지 않게
       v5.40 — 우리 성에 성벽과 담당이 있으면 그만큼 막힌다 */
    SK.CITY_LIST.forEach((c) => {
      const st = s.cities[c.id];
      if (!st || st.owner === PF() || st.owner === 'neutral') return;
      const sl = (st.slots || []).find((x) => x.key === 'lab');
      if (!sl || Math.random() > 0.12) return;
      const mine = (SK.allNeighbors(c.id) || []).filter((n) => s.cities[n] && s.cities[n].owner === PF() && s.cities[n].loyalty > 30);
      if (!mine.length) return;
      const id = mine[Math.floor(Math.random() * mine.length)];
      /* v5.46 — 성벽 방첩 + 치안 방어를 합쳐 막는다 (합계 80% 상한) */
      const guard = schemeGuardOf(id);
      if (guard && guard.block > 0 && Math.random() < guard.block) {
        wall.push({ city: CITY[id].name, block: guard.block, wallBlock: guard.wallBlock, orderBlock: guard.orderBlock,
          officeBlock: guard.officeBlock || 0, capped: !!guard.capped,
          order: guard.order, lv: guard.lv, hero: guard.g ? guard.g.name : '',
          from: c.name, text: `${c.name}의 첩자를 성벽 순라와 치안망, 관아 판단이 막았습니다` });
        return;
      }
      s.cities[id].loyalty = clamp(s.cities[id].loyalty - 2, 10, 100);
      news.push({ kind: 'warn', text: `${c.name}의 첩자가 ${CITY[id].name}에 유언비어를 흘렸습니다 (민심 −2)` });
    });
    return { log, news, wall };
  }
  SK.runSpyOffices = runSpyOffices;

  /* ══════════════════════════════════════════════════════════════
     v5.46 — 치안이 무너진 성은 달마다 도적이 든다 (치안 40 미만)
     · 도움말이 오래전부터 '치안이 낮으면 병력이 새어 나간다'고 적어 두었는데
       실제로는 아무 일도 없었다. 치안이 계략 방어까지 맡게 된 김에 실제 손실을 넣는다.
     · 확률 40에서 3% → 0에서 51%, 금은 성 금고에서 최대 280, 병력은 1% 미만
     ══════════════════════════════════════════════════════════════ */
  function runBandits(s) {
    const out = [];
    SK.CITY_LIST.forEach((c) => {
      const cs = s.cities[c.id];
      if (!cs || cs.owner !== PF()) return;
      const o = cs.order == null ? 55 : clamp(cs.order, 0, 100);
      if (o >= 40) return;
      /* v5.48 — 관아 머리의 무력 → 도적 억제 (최대 +6%: 출몰 확률·손실을 그만큼 덜는다) */
      const obWu = officeBonusOf(c.id).wu;
      const chance = (0.03 + (40 - o) * 0.012) * (1 - obWu);
      if (Math.random() > chance) return;
      const dmgM = 1 - obWu;
      const goldCut = Math.min(Math.round(cs.gold || 0), Math.round((40 + Math.floor(Math.random() * 120) + Math.round((40 - o) * 4)) * dmgM));
      const troopCut = Math.min(Math.round(cs.troops || 0), Math.round((cs.troops || 0) * (0.003 + Math.random() * 0.006) * dmgM));
      cs.gold = Math.max(0, Math.round((cs.gold || 0) - goldCut));
      cs.troops = Math.max(0, Math.round((cs.troops || 0) - troopCut));
      out.push({ city: c.name, order: Math.round(o), gold: goldCut, troops: troopCut, guard: obWu });
    });
    return out;
  }
  SK.runBandits = runBandits;

  /* ══════════════════════════════════════════════════════════════
     v5.89 — 시설 배속은 '행동'이 아니다 (사용자 제보 핫픽스)
     · v5.53까지는 달이 바뀔 때마다 applyDuty가 배속 장수 전원에게
       actedThisMonth = true를 찍어, 둘째 달부터 배속된 장수가 출진·탐색·징병
       명단에서 통째로 사라졌다(시장 담당 제갈량이 영원히 성에만 갇혔다).
     · 이제 배속만으로는 그 달 행동을 쓰지 않는다. 출진을 확정하면
       consumeDispatch/releaseDuty가 배속만 풀고, 그때 행동을 소모한다.
     ══════════════════════════════════════════════════════════════ */
  function applyDuty(st) { /* 배속은 행동을 소모하지 않는다 — v5.89 */ }
  SK.applyDuty = applyDuty;

  /* ───────────── 탐색 — 금 0 · 여러 사건 (v5.0.1) ─────────────
     탐색은 금이 들지 않고 장수의 그달 행동만 쓴다. 보물 확률을 낮춘 대신
     금·군량·의용병·은거 인재·산적 퇴치·맹수 사냥·일기토 사건을 고루 섞는다. */
  function exploreCost() { return 0; }
  function explore(cityId, actor, opts) {
    SK.setPurse(cityId);
    const s = SK.state;
    const c = CITY[cityId];
    const cs = s.cities[cityId];
    const lucky = (actor ? effStat(actor, 'cha') : 60) + (actor ? effStat(actor, 'ji') : 60);
    /* v5.48 — 관아 머리(군주·태수)의 매력 → 탐색 가산점 (최대 +6%) */
    const obCha = officeBonusOf(cityId).cha;
    const bonus = Math.min(0.22, Math.max(0, (lucky - 120) * 0.0025)) + obCha;
    /* v5.10 — 주점 배속 자동 탐색은 주점 레벨만큼 보너스를 얻는다 (최대 +50%) */
    const boost = clamp((opts && opts.boost) || 0, 0, 0.5);
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    /* v5.12 — 탐색 실패. 장수의 (지력+매력)/2 가 낮을수록 산길을 헤맨다.
       90+ 5% · 70 18% · 50 36% · 주점 보너스가 있으면 실패가 줄어든다. */
    const avg = actor ? (effStat(actor, 'ji') + effStat(actor, 'cha')) / 2 : 60;
    let failP = clamp(0.40 - (avg - 45) * 0.0085, 0.05, 0.40) * (1 - boost * 0.5) * (1 - obCha * 0.6);
    if (Math.random() < failP) {
      return {
        ok: true, kind: 'fail', fail: true,
        title: '탐색 실패 — 산책만 실컷',
        text: `${actor ? josa(actor.name, 'i') : '탐색대가'} 하루 종일 산을 헤매었어요. 돌아온 손에는 도토리 하나… “이거라도 드릴까요?” (지력·매력이 높은 장수를 보내면 더 잘 찾아요)`,
        gain: '경험치 +10 · 자원 없음',
      };
    }
    const roll = Math.random();
    const w = [
      { k: 'treasure', p: 0.14 + bonus * 0.6 + boost * 0.18 },
      { k: 'talent', p: 0.16 + bonus + boost * 0.22 },
      { k: 'goods', p: 0.23 },
      { k: 'volunteer', p: 0.16 },
      { k: 'bandit', p: 0.12 },
      { k: 'beast', p: 0.09 },
      { k: 'duel', p: 0.10 },
    ];
    let acc = 0, kind = 'goods';
    for (let i = 0; i < w.length; i++) { acc += w[i].p; if (roll <= acc) { kind = w[i].k; break; } }
    if (kind === 'treasure') {
      const owned = new Set(s.treasures || []);
      s.heroes.forEach((h) => Object.values(h.equip || {}).forEach((id) => owned.add(id)));
      /* v5.36 — 고증 전용 보물(장팔사모·청룡언월도·적토마 등)은 탐색에서 나오지 않는다 */
      const pool = SK.TREASURES.filter((t) => !owned.has(t.id) && treasureOpen(t));
      if (pool.length) {
        /* v5.81 — 등급 → 진영(한국/삼국지 번갈아) → 같은 진영 안에서 지역 힌트 가중치 */
        const hereName = String(c.name).replace(' 요새', '').replace(' 관문', '');
        const hit = SK.rollTreasureFrom(pool, { cityName: hereName, source: 'explore' });
        if (!hit) return null;
        s.treasures.push(hit.id);
        if (SK.codexTreasure) SK.codexTreasure(hit.id);
        return { ok: true, kind: 'treasure', title: `보물을 찾았다 — ${hit.name}`, text: `${c.name} 근방 산야에서 ${hit.grade} 등급의 ${josa(hit.name, 'eul')} 캐냈습니다. ${hit.effect}`, gain: '보관함에 넣었습니다' };
      }
    }
    if (kind === 'talent') {
      const grp = tavernGroupOf(s, cityId);
      const lordSet = SK.lordNameSet(s);
      /* v5.32 — 소속 있는 장수(내 장수·포로·전 성 주둔·AI 세력 명부)는 은거 인재로 다시 나오지 않는다 */
      const used = garrisonedIds(s);
      const pool = SK.GENERALS.filter((g) => !used.has(g.id) && genPoolGroup(g) === grp && SK.debutOk(g, eraYearOf(s)) && !SK.isDead(g.id, g.name) && !SK.isLordOnly(g, lordSet));
      if (pool.length) {
        const g2 = pool[Math.floor(Math.random() * pool.length)];
        cs.talents = cs.talents || [];
        cs.talents.unshift(g2.id);
        return { ok: true, kind: 'talent', title: `은거하던 인재 — ${g2.name}`, text: `${c.name} 인근에서 ${g2.name}(${g2.tier}급 ${SK.CLASSES[SK.genClass(g2)].name})${hasBatchim(g2.name) ? '을' : '를'} 만났습니다. 주점에 소문을 내 두었습니다.`, gain: '주점에 등장' };
      }
    }
    if (kind === 'volunteer') {
      const cap = cityCap(cs);
      const add = Math.min(cap - cs.troops, 180 + Math.floor(Math.random() * 240) + Math.round(bonus * 450));
      if (add > 0) {
        cs.troops += add;
        cs.loyalty = clamp(cs.loyalty + 2, 0, 100);
        return { ok: true, kind: 'troops', title: '의용병이 모였다', text: `${c.name} 향민들이 “성을 지키겠다”며 창을 들었습니다. 젊은이들이 스스로 대열에 섰습니다.`, gain: `수비병 +${fmt(add)} · 민심 +2` };
      }
    }
    if (kind === 'bandit') {
      /* v5.12 — 탐색 보상 하향(약 40~45%): 내정·수확의 긴장감을 지킨다 */
      const base = 70 + Math.floor(Math.random() * 150) + Math.round(Math.max(0, ((actor ? (actor.wu || 60) : 60) - 60) * 0.5));
      s.gold += base; s.fame += 2;
      cs.loyalty = clamp(cs.loyalty + 2, 0, 100);
      return { ok: true, kind: 'battle', title: '산적 퇴치', text: `${c.name} 외곽 산채의 산적 떼가 길을 막고 있었습니다. ${actor ? josa(actor.name, 'i') : '탐색대가'} 앞장서 소굴을 쓸어 버렸습니다.`, gain: `금 +${fmt(base)} · 명성 +2 · 민심 +2` };
    }
    if (kind === 'beast') {
      const food = 90 + Math.floor(Math.random() * 130);
      const gold = 25 + Math.floor(Math.random() * 60);
      s.food += food; s.gold += gold;
      return { ok: true, kind: 'hunt', title: '맹수 사냥', text: `산중에서 호랑이가 나타났습니다. ${actor ? josa(actor.name, 'i') : '사냥꾼이'} 활을 쏘아 잡았고, 고기와 가죽이 성으로 들어왔습니다.`, gain: `군량 +${fmt(food)} · 금 +${fmt(gold)}` };
    }
    if (kind === 'duel') {
      /* v5.31 — 고릉보검 '일기토 제안 성공률 상승' → 일기토 승리 확률 +N%p */
      const duelBonus = actor ? Math.min(0.25, (heroTfx(actor).duel || 0) / 100) : 0;
      const win = Math.random() < 0.45 + Math.min(0.25, ((actor ? (actor.wu || 60) : 60) - 60) * 0.006) + duelBonus;
      if (win) {
        const fame = 3 + Math.floor(Math.random() * 3);
        const gold = 60 + Math.floor(Math.random() * 100);
        s.fame += fame; s.gold += gold;
        return { ok: true, kind: 'duel', title: '일기토 승리', text: `${c.name} 길목에서 떠돌이 장수가 대결을 청했습니다. ${actor ? josa(actor.name, 'i') : '장수가'} 세 합 만에 승부를 냈습니다.`, gain: `명성 +${fame} · 금 +${fmt(gold)}` };
      }
      s.fame += 1;
      return { ok: true, kind: 'duel', title: '일기토 — 무승부', text: `떠돌이 장수와 겨루었으나 끝내 승부가 나지 않았습니다. 그래도 백성들이 그 용맹을 이야기합니다.`, gain: '명성 +1' };
    }
    const gold = 70 + Math.floor(Math.random() * 150) + Math.round(bonus * 170 + boost * 380);
    const food = 95 + Math.floor(Math.random() * 125);
    s.gold += gold; s.food += food;
    return { ok: true, kind: 'goods', title: '탐색 성과 — 은닉한 재물', text: `${c.name} 산기슭의 옛 창고에서 금 ${fmt(gold)}, 군량 ${fmt(food)}를 찾았습니다.`, gain: `금 +${fmt(gold)} · 군량 +${fmt(food)}` };
  }
  SK.explore = explore;

  /* v5.8 — 탐색은 아무나 쓰지 않는다. 보낼 장수를 직접 고르고, 건물 담당 장수도 뽑아 쓸 수 있다 */
  function openExplore(cityId) {
    const s = SK.state;
    /* v5.32 — 놀고 있는 '대기' 장수가 먼저 [추천], 건물 담당은 그 아래로.
       예전에는 매력+지력 순으로만 정렬해 시장 담당 제갈량이 맨 위에 서고 대기 장수가 밀렸다. */
    const pool = actorPoolBy(cityId, (g) => (g.cha || 60) + (g.ji || 60));
    if (!pool.length) {
      SK.sfx.play('deny');
      SK.toast('탐색에 보낼 장수가 없습니다. (모두 이번 달 일을 마쳤습니다)');
      return;
    }
    /* v5.46 — [한 명씩]·[여러 명 한번에] 탭을 없애고 한 가지 방식만 쓴다.
       보낼 장수를 체크해 한 번에 보낸다 — 한 명만 체크하면 그대로 한 명 탐색이다. */
    const sel = new Set();            // 보낼 장수 uid
    if (pool.length === 1) sel.add(pool[0].uid);   // 보낼 수 있는 장수가 한 명뿐이면 미리 체크

    /* 체크한 장수를 한번에 — 고른 장수마다 배속 해지 + 탐색 + 경험치, 결과는 한 창에 모은다 */
    const sendMany = () => {
      const picked = pool.filter((g) => sel.has(g.uid));
      if (!picked.length) { SK.toast('보낼 장수를 체크하세요.'); return; }
      const out = [];
      let freedN = 0;
      picked.forEach((actor) => {
        const freed = consumeDispatch(cityId, actor);
        if (freed) freedN += 1;
        const res = explore(cityId, actor);
        if (!res || !res.ok) {
          out.push({ name: actor.name, kind: 'fail', title: '탐색 실패', text: '', gain: (res && res.msg) || '아무것도 찾지 못했습니다', fail: true, freed });
          return;
        }
        SK.gainExp(actor, res.fail ? 10 : 22);
        out.push({ name: actor.name, kind: res.kind || 'misc', title: res.title, text: res.text || '', gain: res.gain || '', fail: !!res.fail, freed });
      });
      cityActorUid = null;
      SK.save(); SK.refreshHud();
      SK.openCity(cityId);
      SK.sfx.play('coin');
      /* 한 명만 보냈으면 그 장수의 사연을 한 창에 그대로 보여 준다 (탭을 없앤 대신 결은 그대로) */
      if (out.length === 1) {
        const r = out[0];
        SK.modal({
          kicker: `${CITY[cityId].name} 탐색 · ${r.name}`, title: r.title,
          body: `<div class="explore-card ${r.kind}"><p>${r.text || r.gain}</p>${r.text ? `<b>${r.gain}</b>` : ''}${r.freed ? `<em class="ex-duty">${r.freed} 배속을 풀고 내보냈습니다</em>` : ''}</div>`,
          actions: [{ label: '확인', primary: true }],
        });
        return;
      }
      const good = out.filter((r) => !r.fail).length;
      SK.modal({
        kicker: `${CITY[cityId].name} 탐색 · ${out.length}명`, title: '탐색 결과',
        body: `<p class="talent-note"><b>${out.length}명</b>을 한 번에 보냈습니다 — 성과 ${good}건${freedN ? ` · 건물 담당 ${freedN}명은 배속을 풀고 나갔습니다` : ''}. 보낸 장수는 이번 달 행동을 마쳤습니다.</p>
          <div class="exr-list">${out.map((r) => `<div class="exr-row ${r.fail ? 'fail' : ''}">
            <b>${r.name}</b>
            <div><span>${r.title}</span><em>${r.gain}</em></div>
          </div>`).join('')}</div>`,
        actions: [{ label: '확인', primary: true }],
      });
    };

    const render = (m) => {
      const bar = `<div class="ex-many-bar">
          <button id="ex-all">대기 장수 전체 선택</button>
          <button id="ex-none">선택 해제</button>
          <b id="ex-count">${sel.size}명 선택</b>
        </div>`;
      const note = `<p class="talent-note"><b>보낼 장수를 체크하고 아래 [탐색 보내기]를 누르세요.</b> 한 명만 체크해도 그대로 한 명 탐색입니다. 탐색은 금이 들지 않고, 고른 장수마다 이번 달 행동을 씁니다. 매력·지력이 높을수록 보물·인재를 더 잘 찾습니다. 건물 담당 중인 장수를 고르면 그 배속은 지금 풀립니다.</p>`;
      const cards = pool.map((g, i) => {
        const on = sel.has(g.uid);
        return `<button class="target-card ex-pick ${on ? 'on' : ''}" data-pick="${g.uid}">
          <span class="ex-check ${on ? 'on' : ''}">✓</span>
          <img class="tc-portrait gold ${SK.tcls(g)}" src="${SK.ptSrc(g.portrait)}" alt="">
          <div class="tc-main"><b>${g.name}${i === 0 ? ' <em class="duty-reco">추천</em>' : ''}</b>
            <span>${SK.CLASSES[g.cls].name} · Lv.${g.lv}${dutyTail(cityId, g)}</span></div>
          <div class="tc-troops"><span>매력 ${g.cha} · 지력 ${g.ji}</span><b class="tc-state${g.actedThisMonth ? ' done' : ''}">${g.actedThisMonth ? '이번 달 완료' : '파견 가능'}</b></div>
          <span class="tc-go">▸</span></button>`;
      }).join('');
      const wrap = m.el.querySelector('#ex-wrap');
      wrap.innerHTML = `${note}${bar}<div class="target-list pick-scroll">${cards}</div>`;
      /* v5.46 — 탭이 없어졌으니 주 버튼 하나가 늘 보이고, 체크한 수를 바로 읽어 준다 */
      const act = m.el.querySelector('.modal-actions .btn-primary');
      if (act) {
        act.textContent = sel.size ? `${sel.size}명 탐색 보내기` : '장수를 체크하세요';
        act.disabled = !sel.size;
      }
      wrap.querySelectorAll('[data-pick]').forEach((b) => {
        b.onclick = () => {
          const uid = b.dataset.pick;
          if (sel.has(uid)) sel.delete(uid); else sel.add(uid);
          SK.sfx.play('ui');
          render(m);
        };
      });
      const all = wrap.querySelector('#ex-all');
      if (all) all.onclick = () => {
        pool.forEach((g) => { if (!dutyLabelOf(cityId, g)) sel.add(g.uid); });
        SK.sfx.play('ui'); render(m);
      };
      const none = wrap.querySelector('#ex-none');
      if (none) none.onclick = () => { sel.clear(); SK.sfx.play('ui'); render(m); };
    };

    const m = SK.modal({
      kicker: `${CITY[cityId].name} 탐색`, title: '누구를 보낼까',
      body: `<div id="ex-wrap"></div>`,
      wide: true,
      actions: [
        { label: '취소' },
        { label: '탐색 보내기', primary: true, onClick: () => {
          if (!sel.size) { SK.toast('보낼 장수를 체크하세요.'); return; }
          sendMany();
        } },
      ],
    });
    render(m);
  }
  SK.openExplore = openExplore;

  /* ═══════════ v5.12 — 징병 · 훈련도 장수를 직접 고른다 ═══════════
     탐색·등용과 같은 방식: 대기 장수가 먼저, 건물 담당은 아래.
     고른 장수가 이번 달 행동을 쓰고, 통솔·매력(징병) / 통솔·무력(훈련)으로
     효율이 달라지며 경험치 + 공훈치를 얻는다. */
  function actorPoolBy(cityId, statOf) {
    return dispatchPool(cityId).slice().sort((a, b) => {
      const da = dutyLabelOf(cityId, a) ? 1 : 0;
      const db = dutyLabelOf(cityId, b) ? 1 : 0;
      if (da !== db) return da - db;
      return statOf(b) - statOf(a);
    });
  }

  function openRecruit(cityId) {
    const s = SK.state;
    const st = s.cities[cityId];
    const cap = cityCap(st);
    const pool = actorPoolBy(cityId, (g) => (g.tong || 60) + (g.cha || 60));
    if (!pool.length) {
      SK.sfx.play('deny');
      SK.toast('징병에 보낼 장수가 없습니다. (모두 이번 달 일을 마쳤습니다)');
      return;
    }
    const tech = 1 + (SK.techPct ? SK.techPct('recruitPct') : 0) / 100;
    const est = (g) => {
      const recM0 = 1 + (policyFxOf(st).recruit || 0) + Math.min(0.4, cityTfx(cityId, 'recruit', 40) / 100);
      const want = Math.round(1200 * conMul(cityId, g) * tech * recM0);
      return Math.max(0, Math.min(want, cap - st.troops, Math.floor((st.pop - 6000) * 0.9)));
    };
    const rows = pool.map((g, i) => {
      const want = est(g);
      const drop = clamp(5 - Math.round(((g.cha || 60) - 60) * 0.04), 2, 7);
      /* v5.56 — 이 장수를 보내면 성의 훈련도가 얼마나 내려가는지 미리 보여 준다 */
      const tch = recruitTrainAfter(st, want);
      return `<button class="target-card" data-uid="${g.uid}">
        <img class="tc-portrait gold ${SK.tcls(g)}" src="${SK.ptSrc(g.portrait)}" alt="">
        <div class="tc-main"><b>${g.name}${i === 0 ? ' <em class="duty-reco">추천</em>' : ''}</b>
          <span>${SK.CLASSES[g.cls].name} · Lv.${g.lv}${dutyTail(cityId, g)}</span></div>
        <div class="tc-troops"><span>통솔 ${g.tong} · 매력 ${g.cha || 60}</span><b>+${fmt(want)}명 · 민심 -${drop}</b>
          ${tch.down ? `<em class="tc-train-down">훈련도 ${tch.before}→${tch.after} (−${tch.down})</em>` : `<em class="tc-train-down flat">훈련도 ${tch.before} 유지</em>`}</div>
        <span class="tc-go">▸</span></button>`;
    }).join('');
    const m = SK.modal({
      kicker: `${CITY[cityId].name} 징병`, title: '누구를 보낼까',
      body: `<p class="talent-note">금 150 · 군량 120이 들고, 보낸 장수의 이번 달 행동을 씁니다. 통솔·매력이 높을수록 더 많이 뽑고 민심 타격도 적습니다. <b>새로 뽑은 신병은 훈련도 ${RECRUIT_TRAIN}</b>이라, 많이 뽑을수록 성의 평균 훈련도(지금 ${Math.round(st.train == null ? 50 : st.train)})가 내려갑니다 — 전장 공·방 보정(지금 <b>${trainPctTxt(st.train)}</b>)도 그만큼 줄어듭니다. 뽑은 뒤 [병영 → 훈련]으로 다시 올리세요. 건물 담당 중인 장수를 고르면 그 배속은 지금 풀립니다.</p>
        <div class="target-list">${rows}</div>`,
      wide: true, actions: [{ label: '취소' }],
    });
    m.el.querySelectorAll('.target-card[data-uid]').forEach((b) => {
      b.onclick = () => {
        const actor = pool.find((g) => g.uid === b.dataset.uid);
        if (!actor) return;
        m.close();
        const freed = consumeDispatch(cityId, actor);
        const res = CMDS.recruit.run(cityId, actor);
        if (!res || res.pending) { actor.actedThisMonth = false; return; }
        if (res.msg && /부족|상한|불가/.test(res.msg) && !res.hot) {
          actor.actedThisMonth = false;
          SK.sfx.play('deny'); SK.toast(res.msg);
          return;
        }
        if (freed && res) res.msg += ` · ${freed} 배속을 풀고 보냈습니다`;
        finishAction(cityId, actor, 'recruit', res);
      };
    });
  }
  SK.openRecruit = openRecruit;

  function openTrain(cityId) {
    const s = SK.state;
    const cs = s.cities[cityId];
    const pool = actorPoolBy(cityId, (g) => (g.tong || 60) + (g.wu || 60));
    if (!pool.length) {
      SK.sfx.play('deny');
      SK.toast('훈련할 장수가 없습니다. [인재]로 등용하세요.');
      return;
    }
    const trainNow = Math.round(cs.train == null ? 50 : cs.train);
    const rows = pool.map((g, i) => {
      const avg = ((g.tong || 60) + (g.wu || 60)) / 2;
      const eff = clamp(0.8 + (avg - 50) * 0.008, 0.8, 1.35);
      const exp = Math.round(180 * eff);
      return `<button class="target-card" data-uid="${g.uid}">
        <img class="tc-portrait gold ${SK.tcls(g)}" src="${SK.ptSrc(g.portrait)}" alt="">
        <div class="tc-main"><b>${g.name}${i === 0 ? ' <em class="duty-reco">추천</em>' : ''}</b>
          <span>${SK.CLASSES[g.cls].name} · Lv.${g.lv}${dutyTail(cityId, g)}</span></div>
        <div class="tc-troops"><span>통솔 ${g.tong} · 무력 ${g.wu}</span><b>EXP +${fmt(exp)}</b></div>
        <span class="tc-go">▸</span></button>`;
    }).join('');
    const m = SK.modal({
      kicker: `${CITY[cityId].name} 훈련`, title: '누구를 지휘관으로 세울까',
      body: `<p class="talent-note">금 80이 들고, 고른 장수가 이번 달 행동을 씁니다. 훈련도 ${trainNow} <b>(전장 공·방 ${trainPctTxt(trainNow)})</b> — 한 번에 병사 훈련도 +7~11이 오르고, 통솔·무력이 높은 장수가 지휘하면 더 오릅니다. <b>훈련도는 50이 기준</b>이고 100이면 공·방 +12%·치명 +4%p까지 붙습니다. 징병으로 신병이 섞여 내려간 훈련도를 이걸로 되돌리세요. 주둔 장수 전원이 경험치를 얻습니다. (연병장 담당자도 이 훈련으로 성장합니다)</p>
        <div class="target-list">${rows}</div>`,
      wide: true, actions: [{ label: '취소' }],
    });
    m.el.querySelectorAll('.target-card[data-uid]').forEach((b) => {
      b.onclick = () => {
        const actor = pool.find((g) => g.uid === b.dataset.uid);
        if (!actor) return;
        m.close();
        const freed = consumeDispatch(cityId, actor);
        const res = CMDS.train.run(cityId, actor);
        if (!res || res.pending) { actor.actedThisMonth = false; return; }
        if (res.msg && /부족|없습니다/.test(res.msg) && !res.hot) {
          actor.actedThisMonth = false;
          SK.sfx.play('deny'); SK.toast(res.msg);
          return;
        }
        if (freed) res.msg += ` · ${freed} 배속을 풀었습니다`;
        finishAction(cityId, actor, 'train', res);
      };
    });
  }
  SK.openTrain = openTrain;

  /* ══════════════════════════════════════════════════════════════
     v5.97 — 기술 연구 개편: 장수 1명 전담 · 3~6개월 진행형
       · 노드를 누르면 확인 창(비용·효과·기간·담당 장수)이 먼저 열린다 (오탭 결제 방지)
       · 1티어 3개월 → 2티어 4 → 3티어 5 → 4티어 6개월 (최대 6개월, 첫 연구는 3개월)
       · 지력+정치가 높은 장수를 세우면 연구비(금)가 최대 30% 깎인다
       · 연구 중인 장수는 비전투 활동(내정 명령·건물 배속·수련·탐색)에서 빠지고,
         전쟁(출진·수성전)에는 나갈 수 있다 — 연구는 그대로 이어진다
       · 연구는 한 번에 1건. 달이 바뀔 때마다 남은 개월이 1씩 줄고 0이 되면 완료
     ══════════════════════════════════════════════════════════════ */
  const TECH_TIER_MONTHS = { 1: 3, 2: 4, 3: 5, 4: 6 };
  const TECH_MONTH_MIN = 3;
  function techBaseMonths(t) { return TECH_TIER_MONTHS[clamp(Number(t && t.tier) || 1, 1, 4)] || 4; }
  SK.techBaseMonths = techBaseMonths;
  /* 지력·정치 가산점 — 합 120이 기준선, 320에서 금 30% 할인.
     v5.97 — 사용자 지시 "지력, 정치 가산점 가격"에 맞춰 기간은 3~6개월 고정,
     가산점은 연구비(금)를 깎는 쪽으로만 붙인다 (첫 단계 연구는 항상 3개월). */
  function techGenBonus(h) {
    const sum = (Number(h && h.ji) || 0) + (Number(h && h.pol) || 0);
    const disc = clamp((sum - 120) * 0.0015, 0, 0.30);
    return { sum: sum, disc: disc, cut: 0 };
  }
  SK.techGenBonus = techGenBonus;
  function techRealmCut() { return Math.min(0.5, realmTfx('techCost', 50) / 100); }
  /* 장수 한 명을 세웠을 때의 실제 견적 (금·개월) */
  function techQuoteOf(t, h) {
    const cut = techRealmCut();
    const b = techGenBonus(h);
    return {
      baseCost: Math.max(1, Math.round(t.costGold * (1 - cut))),
      baseMonths: techBaseMonths(t),
      cost: Math.max(1, Math.round(t.costGold * (1 - cut) * (1 - b.disc))),
      months: Math.max(TECH_MONTH_MIN, techBaseMonths(t) - b.cut),
      disc: b.disc, cutMonths: b.cut, sum: b.sum,
    };
  }
  SK.techQuoteOf = techQuoteOf;
  function techResearching() { return (SK.state && SK.state.techResearch) || null; }
  SK.techResearching = techResearching;
  /* 이 장수가 지금 연구에 매인 장수인가 */
  function researchOf(g) {
    const r = techResearching();
    return (r && g && r.genUid === g.uid) ? r : null;
  }
  SK.researchOf = researchOf;
  function researchBadgeOf(g) {
    const r = researchOf(g);
    if (!r) return '';
    return `연구중 ${Math.max(0, Number(r.monthsLeft) || 0)}개월`;
  }
  SK.researchBadgeOf = researchBadgeOf;
  /* 담당 장수 후보 — 지력+정치가 높은 순, 수도 장수를 먼저 */
  function techGenPool() {
    const s = SK.state;
    if (!s) return [];
    const owned = (h) => h && !h.captured && h.city && s.cities[h.city] && s.cities[h.city].owner === PF();
    return (s.heroes || []).filter(owned).slice().sort((a, b) => {
      const ca = String(a.city) === String(s.playerCapital) ? 0 : 1;
      const cb = String(b.city) === String(s.playerCapital) ? 0 : 1;
      return (ca - cb) || ((b.ji + b.pol) - (a.ji + a.pol));
    });
  }
  SK.techGenPool = techGenPool;

  /* 연구 시작 — 금을 내고 장수를 그 자리에 묶는다 */
  function startTechResearch(t, h) {
    const s = SK.state;
    if (!s || !t || !h) return { ok: false, msg: '연구할 기술이나 장수를 고르세요.' };
    if (s.techs.includes(t.id)) return { ok: false, msg: '이미 연구가 끝난 기술입니다.' };
    if (techResearching()) return { ok: false, msg: '이미 진행 중인 연구가 있습니다 — 한 번에 1건만 합니다.' };
    if (t.prereq && !s.techs.includes(t.prereq)) return { ok: false, msg: '앞 단계 기술이 필요합니다.' };
    if (s.heroes.indexOf(h) < 0) return { ok: false, msg: '그 장수는 지금 우리 편이 아닙니다.' };
    const q = techQuoteOf(t, h);
    if (s.gold < q.cost) return { ok: false, msg: `금이 부족합니다. (필요 금 ${fmt(q.cost)})` };
    s.gold -= q.cost;
    /* 연구에 매이면 건물 배속은 자동으로 풀린다 (수련 등록도 해제) */
    const freed = h.city && s.cities[h.city] ? releaseDuty(h.city, h.uid) : '';
    if (h.city && s.cities[h.city]) AcademyCrewRemove(h.city, h.uid);
    s.techResearch = {
      id: t.id, name: t.name, genUid: h.uid, genName: h.name, city: h.city || s.playerCapital,
      monthsLeft: q.months, monthsTotal: q.months, cost: q.cost,
      startedTurn: s.turn || 1, startedAt: `${s.eraYear || (195 + s.year)}년 ${s.month + 1}월`,
      bonSum: q.sum, disc: q.disc,
    };
    s.techs = s.techs || [];
    SK.save(); SK.refreshHud();
    try { SK.sfx.play('levelup'); } catch (e) { /* ignore */ }
    return { ok: true, q: q, freed: freed, tech: t, gen: h };
  }
  SK.startTechResearch = startTechResearch;
  /* 수련관 등록 해제 (연구에 매일 때) */
  function AcademyCrewRemove(cityId, uid) {
    const cs = SK.state && SK.state.cities && SK.state.cities[cityId];
    if (!cs || !Array.isArray(cs.slots)) return '';
    for (let i = 0; i < cs.slots.length; i++) {
      const sl = cs.slots[i];
      if (!sl || sl.key !== 'academy') continue;
      const crew = academyTraineesOf(sl);
      const k = crew.indexOf(uid);
      if (k >= 0) { crew.splice(k, 1); return '수련관'; }
    }
    return '';
  }
  /* 달이 바뀔 때 — 남은 개월 1 감소, 0이면 완료 */
  function runTechResearch(s) {
    const log = [];
    const r = s && s.techResearch;
    if (!r) return log;
    const t = (SK.TECHS || []).find((x) => x.id === r.id);
    const g = (s.heroes || []).find((h) => h.uid === r.genUid) || null;
    const cityName = (CITY[r.city] || {}).name || '';
    r.monthsLeft = Math.max(0, (Number(r.monthsLeft) || 0) - 1);
    if (!t) { s.techResearch = null; return log; }
    if (r.monthsLeft <= 0) {
      s.techs = s.techs || [];
      if (s.techs.indexOf(t.id) < 0) s.techs.push(t.id);
      s.techResearch = null;
      log.push({ done: true, id: t.id, name: t.name, summary: t.summary, gen: g ? g.name : r.genName, city: cityName, total: r.monthsTotal });
      if (SK.noteTechDone) SK.noteTechDone(t);
    } else {
      log.push({ done: false, id: t.id, name: t.name, gen: g ? g.name : r.genName, city: cityName, left: r.monthsLeft, total: r.monthsTotal });
    }
    return log;
  }
  SK.runTechResearch = runTechResearch;

  function openTech() {
    if (SK.state) SK.setPurse(SK.state.playerCapital);
    const s = SK.state;
    s.techs = s.techs || [];
    s.techResearch = s.techResearch || null;
    const list = SK.TECHS || [];
    if (!list.length) { SK.toast('기술 데이터를 불러오지 못했습니다.'); return; }
    const cats = [];
    list.forEach((t) => { if (cats.indexOf(t.category) < 0) cats.push(t.category); });
    const can = (t) => !s.techs.includes(t.id) && (!t.prereq || s.techs.includes(t.prereq));
    const techCut = techRealmCut();
    const flatCost = (base) => Math.max(1, Math.round(base * (1 - techCut)));
    const run = techResearching();
    const rows = cats.map((cat) => {
      const items = list.filter((t) => t.category === cat).sort((a, b) => a.tier - b.tier);
      return `<div class="tech-branch"><p class="tb-name">${cat}</p>
        ${items.map((t) => {
          const done = s.techs.includes(t.id);
          const ok = can(t);
          const running = !!(run && run.id === t.id);
          return `<button class="tech-node ${done ? 'done' : running ? 'running' : ok ? 'ready' : 'locked'}" data-t="${t.id}" ${done || running || !ok || s.gold < flatCost(t.costGold) ? 'disabled' : ''}>
            <span class="tn-lv">${['I','II','III','IV'][Math.min(3, t.tier - 1)]}</span>
            <div><b>${t.name}</b><span>${t.summary}</span></div>
            <em>${done ? '완료' : running ? `연구중 ${run.monthsLeft}개월` : `금 ${fmt(flatCost(t.costGold))} · ${techBaseMonths(t)}개월`}</em></button>`;
        }).join('')}
      </div>`;
    }).join('');
    const runCard = run ? (() => {
      const g = (s.heroes || []).find((h) => h.uid === run.genUid);
      const pct = Math.round((1 - run.monthsLeft / Math.max(1, run.monthsTotal)) * 100);
      return `<div class="tech-run">
        <div class="tr-top"><span class="tr-chip">진행 중</span><b>${run.name}</b><em>${run.monthsLeft}개월 남음 / 총 ${run.monthsTotal}개월</em></div>
        <div class="tr-bar"><i style="width:${Math.max(2, pct)}%"></i></div>
        <div class="tr-sub">담당 ${g ? g.name : run.genName || '?'}${(CITY[run.city] || {}).name ? ` · ${(CITY[run.city] || {}).name}` : ''} — 연구가 끝날 때까지 내정·배속·수련에서 빠지고, 전쟁에는 나갈 수 있습니다.</div>
      </div>`;
    })() : '';
    const m = SK.modal({
      kicker: '기술 연구 · 장수 1명 전담', title: `연구 ${s.techs.length} / ${list.length}`,
      body: `<p class="talent-note">기술은 여섯 계열 24종입니다. 노드를 누르면 <b>비용·효과·기간·담당 장수</b>를 확인한 뒤 연구를 시작합니다. 연구는 <b>장수 1명이 전담</b>해 <b>3~6개월</b>이 걸리고(첫 단계 3개월 · 위 단계일수록 길어 최대 6개월), <b>지력·정치가 높은 장수</b>를 세우면 <b>연구비가 최대 30% 깎입니다</b>. 한 번에 <b>1건</b>만 진행합니다.</p>
        ${runCard}
        <div class="tech-wrap">${rows}</div>`,
      wide: true, actions: [{ label: '닫기' }],
    });
    m.el.querySelectorAll('.tech-node').forEach((b) => {
      b.onclick = () => {
        const t = list.find((x) => x.id === b.dataset.t);
        if (!t) return;
        if (techResearching()) { SK.toast('이미 진행 중인 연구가 있습니다 — 끝난 뒤에 시작하세요.'); return; }
        if (t.prereq && !s.techs.includes(t.prereq)) { SK.toast('앞 단계 기술이 필요합니다.'); return; }
        ensureTechConfirm(t, m);
      };
    });
  }
  SK.openTech = openTech;

  /* 확인 창 — 기본 견적과 장수별 보정을 나란히 보여 주고, 고른 장수로 시작한다 */
  function ensureTechConfirm(t, parent) {
    const s = SK.state;
    const pool = techGenPool();
    const best = pool[0] || null;
    let pick = best ? best.uid : null;
    const base = techQuoteOf(t, null);
    const rowHtml = (h) => {
      const q = techQuoteOf(t, h);
      const on = pick === h.uid;
      const sum = (Number(h.ji) || 0) + (Number(h.pol) || 0);
      return `<button type="button" class="target-card tech-pick ${on ? 'on' : ''}" data-uid="${h.uid}">
        <img class="tc-portrait ${SK.tcls(h)}" src="${SK.ptSrc(h.portrait)}" alt="">
        <div class="tc-main"><b>${h.name}${h === best ? ' <em class="duty-reco">추천</em>' : ''}</b>
          <span>${(CITY[h.city] || {}).name || ''} · ${SK.CLASSES[h.cls].name} · 지력 ${h.ji} 정치 ${h.pol} <i class="tp-sum">합 ${sum}</i></span></div>
        <div class="tc-troops"><span>금 ${fmt(q.cost)}${q.disc > 0 ? ` <i class="tp-cut">−${Math.round(q.disc * 100)}%</i>` : ''}</span><b>${q.months}개월</b></div>
      </button>`;
    };
    const wrap = SK.modal({
      kicker: `기술 연구 · ${t.category}`, title: t.name,
      body: `<div class="tech-confirm">
        <div class="tc-effect"><span class="tce-lv">${['I','II','III','IV'][Math.min(3, t.tier - 1)]}단계</span><b>${t.summary}</b></div>
        <div class="tc-quote">
          <div><span>기본</span><b>금 ${fmt(base.baseCost)} · ${base.baseMonths}개월</b></div>
          <div><span>보정</span><b class="hot">지력+정치로 금 할인 (최대 −30%)</b><em>장수를 고르면 아래에 실제 금액이 나옵니다</em></div>
        </div>
        <div class="tc-sum" id="tc-sum"></div>
        <p class="talent-note">담당 장수를 고르세요 — <b>지력+정치</b>가 높을수록 연구비(금)가 깎입니다(최대 −30%). 기간은 표에 적힌 그대로이고, 고른 장수는 연구가 끝날 때까지 내정·배속·수련에서 빠지며 <b>전쟁에는 나갈 수 있습니다</b>.</p>
        <div class="target-list pick-scroll tech-pick-list">${pool.map(rowHtml).join('') || '<p class="tr-empty">연구를 맡길 장수가 없습니다.</p>'}</div>
      </div>`,
      wide: true,
      actions: [{ label: '뒤로' }, { label: '연구 시작', primary: true, onClick: () => {
        const h = s.heroes.find((x) => x.uid === pick);
        if (!h) { SK.toast('담당 장수를 고르세요.'); return; }
        const res = startTechResearch(t, h);
        if (!res.ok) { SK.toast(res.msg); SK.sfx.play('deny'); return; }
        wrap.close();
        if (parent) parent.close();
        const q = res.q;
        SK.toast(`${t.name} 연구를 시작했습니다 — ${h.name} 전담 · 금 ${fmt(q.cost)} · ${q.months}개월${res.freed ? ` · ${res.freed} 배속을 풀었습니다` : ''}`);
        setTimeout(() => { if (document.querySelector('#screen-city.active')) SK.openCity(s.lastCity); }, 160);
      } }],
    });
    const paint = () => {
      const h = s.heroes.find((x) => x.uid === pick);
      const q = h ? techQuoteOf(t, h) : base;
      wrap.el.querySelectorAll('.tech-pick').forEach((b) => b.classList.toggle('on', b.dataset.uid === pick));
      const box = wrap.el.querySelector('#tc-sum');
      if (box) {
        box.innerHTML = h
          ? `<div class="tcs-row"><span>담당</span><b>${h.name}</b></div>
             <div class="tcs-row"><span>금</span><b>${fmt(base.baseCost)} → <b class="hot">${fmt(q.cost)}</b>${q.disc > 0 ? ` <i class="tp-cut">−${Math.round(q.disc * 100)}%</i>` : ''}</b></div>
             <div class="tcs-row"><span>기간</span><b class="hot">${q.months}개월</b> <i class="tcs-note">지력·정치와 무관하게 고정</i></div>
             <div class="tcs-row"><span>금고</span><b class="${s.gold >= q.cost ? '' : 'minus'}">${fmt(s.gold)}${s.gold >= q.cost ? '' : ' — 부족'}</b></div>`
          : '<p class="tr-empty">담당 장수를 고르세요.</p>';
      }
      const act = wrap.el.querySelector('.modal-actions .btn-primary');
      if (act) { act.disabled = !h || s.gold < q.cost; act.textContent = h && s.gold >= q.cost ? `연구 시작 · 금 ${fmt(q.cost)}` : (h ? '금이 부족합니다' : '장수를 고르세요'); }
    };
    wrap.el.querySelectorAll('.tech-pick').forEach((b) => {
      b.onclick = () => { pick = b.dataset.uid; SK.sfx.play('ui'); paint(); };
    });
    paint();
  }
  SK.ensureTechConfirm = ensureTechConfirm;
  function techPct(key) {
    const s = SK.state;
    if (!s || !s.techs || !s.techs.length) return 0;
    let v = 0;
    (SK.TECHS || []).forEach((t) => { if (s.techs.includes(t.id)) v += (t.bonus && t.bonus[key]) || 0; });
    return v;
  }
  SK.techPct = techPct;

  /* ───────────── 5묶음 메뉴 (시설·인사/탐색·외교/계략·기술·군사) ───────────── */
  const GROUPS = {
    facility: {
      name: '시설 관리', sub: '건설·증축·민심',
      items: [
        { key: 'build', label: '내성 시설 보기 · 건설/증축', desc: '공터에 시장·농원·병영·연병장·순찰소 등을 짓고 Lv.1~5로 키웁니다' },
        /* v5.87b — 성 증축 */
        { key: 'upgrade', label: '성 증축 — 소도시→중도시→대도시', desc: '금 10,000 · 인구·발전도를 채우면 시설 칸·인구 상한·수입 배율이 올라갑니다' },
        { key: 'rice', label: '군량 상인 — 쌀 사고팔기', desc: '이번 달 시세로 금과 군량을 바꿉니다 (금 100에 쌀 80~160)' },
        { key: 'comfort', label: '백성 위로', desc: '대기 장수를 파견합니다 — 금 100 + 행동, 매력·정치만큼 민심 상승' },
        { key: 'office', label: '관아 — 태수·군사·자동 내정', desc: '성을 맡길 사람과 자동 내정을 정합니다' },
      ],
    },
    talent: {
      name: '인사·탐색', sub: '등용·탐색·명부',
      items: [
        { key: 'talent', label: '주점 — 인재 등용', desc: '사신을 골라 보냅니다 — 매력이 높으면 값이 줄고 성공률이 오릅니다' },
        { key: 'explore', label: '탐색 — 보물·은거 인재', desc: '금 0 · 장수의 이번 달 행동으로 산야를 뒤져 보물·인재·의용병·산적 퇴치를 찾습니다' },
        /* v5.93 — 연병장의 장수 육성은 수련관으로 옮겼다 (최대 4명 수련 등록·5대 능력치 성장) */
        { key: 'academy', label: '수련관 — 장수 최대 4명 수련 등록', desc: '수련 등록한 장수는 달마다 수련 경험치를 얻고, 가끔 5대 능력치가 +1 오릅니다 (출진은 그대로)' },
        { key: 'transfer', label: '장수 전출 — 다른 내 성으로 이동', desc: '장수 한 명을 골라 다른 아군 성으로 옮깁니다' },
        /* v5.89 — 반대 방향: 다른 성의 장수를 이 성으로 데려온다 */
        { key: 'summon', label: '장수 데려오기 — 다른 내 성에서 소환', desc: '다른 아군 성의 장수를 이 성으로 불러옵니다 (1칸 = 1개월)' },
        { key: 'roster', label: '장수 명부 · 보물 · 배치', desc: '전체 장수를 표로 보고 장비를 관리합니다' },
      ],
    },
    diplomacy: {
      name: '외교·계략', sub: '이간·항복·동맹',
      items: [
        { key: 'scout', label: '정찰 — 적성 첩보(어느 지역이든)', desc: `금 ${scoutCost()} + 대기 장수 1명의 행동 — 3~5개월 동안 적성 내부를 봅니다` },
        { key: 'recruitScout', label: '정찰된 적성 등용 — 적장 회유', desc: '금 100 · 3칸 안에서 정찰해 둔 적성의 장수를 충성도·성공률 보고 데려옵니다 (이간계로 충성을 깎으면 확률↑)' },
        { key: 'estrange', label: '이간계 — 적 장수 지목', desc: `금 ${ESTRANGE_COST} · 적 성의 장수 한 명을 지목해 충성을 깎고, 50 이하면 바로 회유합니다` },
        { key: 'surrender', label: '항복 권고 — 싸움 없이 성 받기', desc: '금 300 · 규모 차가 큰 약소 세력에 사자를 보내 성을 넘겨받습니다' },
        { key: 'spy', label: '계략 — 적성 수비 약화', desc: '금 100 · 적성 수비병과 성벽을 깎습니다' },
        { key: 'rumor', label: '유언비어 — 적성 민심 흔들기', desc: '금 80 · 적성 민심과 병력을 깎습니다' },
        { key: 'peace', label: '동맹·휴전 — 불가침 맺기', desc: '금 200/600 · 6개월 휴전(친화도 40+) 또는 12개월 동맹(친화도 65+)' },
        /* v5.87b — 친화도 외교 */
        { key: 'affinity', label: '친화도 외교 — 증정·교환', desc: '금·쌀을 증정하거나 교환해 세력 친화도를 올립니다 (휴전 40+ · 동맹 65+)' },
      ],
    },
    tech: {
      name: '기술 연구', sub: `24종 트리 · 연구 ${(SK.state && (SK.state.techs || []).length) || 0}/24${(SK.state && SK.state.techResearch) ? ` · 진행 중 ${SK.state.techResearch.monthsLeft}개월` : ''}`,
      items: [{ key: 'tech', label: '기술 트리 열기', desc: '군사·치안·경제·개발·정무·계략 6계열 24종 — 장수 1명이 전담해 3~6개월' }],
    },
    military: {
      name: '군사 출진·수송', sub: '출진·수송',
      items: [
        { key: 'sortie', label: '출진 — 이웃 적성 공략', desc: '부대를 편성해 전장으로 나갑니다' },
        { key: 'transport', label: '수송 — 병력·군량·장수 전출', desc: '후방 성에서 전방 성으로 병력·금·군량을 보내고 장수도 옮깁니다' },
        { key: 'train', label: '훈련 — 지휘관을 골라 병법 훈련', desc: '금 80 · 병사 훈련도(+7~11)와 장수 경험치가 함께 오릅니다' },
        { key: 'recruit', label: '징병 — 장수를 골라 병력 모으기', desc: '금 150 · 군량 120 · 통솔·매력이 높은 장수가 더 많이 뽑습니다' },
        /* v5.87b — 총도독 개방 완화 */
        { key: 'corps', label: '총도독(군단) — 성 1곳부터 위임', desc: '수도 밖 성 1곳만 있어도 총도독에게 맡겨 내정·수송·공략을 스스로 하게 합니다' },
      ],
    },
  };

  function openGroupMenu(grp) {
    const g = GROUPS[grp];
    if (!g) return;
    const cityId = SK.state.lastCity;
    /* v5.93 — 주점이 없는 성은 [주점 — 인재 등용] 줄을 회색으로 잠근다 */
    /* v5.96 — 수련관도 같은 모양으로 잠근다 (없는 시설은 회색 + 'OO 필요' 배지 + 건설 안내) */
    const LOCK = {
      talent: hasTavernOf(cityId) ? null : {
        badge: '주점 필요',
        hint: '주점 건설 필요 — [시설 관리]에서 공터에 주점을 지으면 열립니다',
        toast: '주점 건설 필요 — [시설 관리]에서 공터에 주점을 지으면 인재를 등용할 수 있습니다.',
      },
      academy: hasAcademyOf(cityId) ? null : {
        badge: '수련관 필요',
        hint: '수련관 건설 필요 — [시설 관리]에서 공터에 수련관을 지으면 열립니다',
        toast: '수련관 건설 필요 — [시설 관리]에서 공터에 수련관을 지으면 장수를 수련시킬 수 있습니다.',
      },
    };
    const rows = g.items.map((it) => {
      const lock = LOCK[it.key] || null;
      const off = !!lock;
      return `<button class="grp-row${off ? ' disabled' : ''}" data-k="${it.key}"${off ? ` data-off="${it.key}"` : ''}>
      <div><b>${it.label}</b><span>${off ? lock.hint : it.desc}</span></div><span class="grp-go">${off ? lock.badge : '▸'}</span></button>`;
    }).join('');
    const m = SK.modal({
      kicker: `${CITY[cityId].name} · ${g.name}`, title: g.sub,
      body: `<div class="grp-list">${rows}</div>`, actions: [{ label: '닫기' }], wide: true,
    });
    m.el.querySelectorAll('.grp-row').forEach((b) => {
      b.onclick = () => {
        const lock = b.dataset.off ? (LOCK[b.dataset.k] || null) : null;
        if (lock) { SK.sfx.play('deny'); SK.toast(lock.toast); return; }
        const k = b.dataset.k; m.close(); setTimeout(() => groupAction(k, cityId), 30);
      };
    });
    /* 주점이 없으면 열자마자 한 번 안내한다 */
    if (grp === 'talent' && LOCK.talent) setTimeout(() => SK.toast('주점 건설 필요 — 이 성에는 주점이 없어 인재 등용이 잠겨 있습니다.'), 120);
  }
  SK.openGroupMenu = openGroupMenu;

  function groupAction(k, cityId) {
    /* v5.88 — 군단 위임 성은 총도독이 맡는다. 직접 명령은 잠그고 해제만 안내한다. */
    if (corpsGuard(cityId)) return;
    /* v5.93 — 주점이 없는 성은 등용 명령이 잠긴다 */
    if (k === 'talent' && !hasTavernOf(cityId)) {
      SK.sfx.play('deny');
      SK.toast('주점 건설 필요 — [시설 관리]에서 공터에 주점을 지으면 인재를 등용할 수 있습니다.');
      return;
    }
    if (k === 'build') {
      /* v5.65 — 공터가 있으면 건설 목록을 바로 연다 (모달만 닫히고 토스트만 뜨던 막다른 안내) */
      const s = SK.state;
      const cs = s.cities[cityId];
      const c = CITY[cityId];
      ensureSlots(cs, c);
      const idx = cs.slots.findIndex((sl) => !sl.key);
      if (idx >= 0) { openBuildList(cityId, idx); return; }
      const box = $('#city-slots');
      if (box) box.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const ups = upgradableSlots(cs);
      SK.toast(ups.length
        ? `공터가 없습니다 — 증축할 수 있는 시설 ${ups.length}곳이 있습니다. 지은 건물을 눌러 증축하세요.`
        : '공터가 없습니다 — 지은 건물을 눌러 증축·담당을 정하세요.');
      return;
    }
    if (k === 'comfort') { openComfort(cityId); return; }
    if (k === 'office') { openOffice(cityId); return; }
    if (k === 'roster') { SK.openRoster(); return; }
    if (k === 'explore') { openExplore(cityId); return; }
    if (k === 'recruit') { openRecruit(cityId); return; }
    if (k === 'train') { openTrain(cityId); return; }
    if (k === 'tech') { openTech(); return; }
    if (k === 'scout') { openScoutPick(cityId); return; }
    if (k === 'recruitScout') { openRecruitScouted(cityId); return; }
    if (k === 'estrange') { openEstrange(cityId); return; }
    if (k === 'surrender') { openSurrenderAdvice(cityId); return; }
    if (k === 'spy') { openSpy(cityId, 'spy'); return; }
    if (k === 'rumor') { openSpy(cityId, 'rumor'); return; }
    if (k === 'peace') { openPeace(cityId); return; }
    /* v5.87b — 성 증축 · 친화도 외교 · 총도독 */
    if (k === 'upgrade') { openCityUpgrade(cityId); return; }
    if (k === 'affinity') { openAffinity(cityId); return; }
    if (k === 'corps') { SK.openCorpsPanel(); return; }
    if (k === 'transport') { openTransport(cityId); return; }
    if (k === 'rice') { openRiceTrader(cityId); return; }
    if (k === 'transfer') { openTransferPick(cityId); return; }
    if (k === 'summon') { openSummon(cityId); return; }   // v5.89 — 장수 데려오기
    if (k === 'academy' || k === 'traincrew') {
      const ci = SK.state.cities[cityId];
      ensureSlots(ci, CITY[cityId]);
      const ti = (ci.slots || []).findIndex((sl) => sl.key === 'academy');
      if (ti < 0) {
        SK.sfx.play('deny');
        SK.toast('수련관 건설 필요 — [시설 관리]에서 공터에 수련관을 지으면 열립니다.');
        return;
      }
      openAcademy(cityId, ti);
      return;
    }
    doCommand(k);
  }

  /* v5.5 — 정찰: 먼저 어느 성을 살필지, 다음은 누구를 첩자로 보낼지 고른다 */
  function openScoutPick(cityId) {
    const s = SK.state;
    /* v5.58 — 정찰(첩보)은 거리 제한 없이 지도 어디든 적성 (사용자: "일반 첩보는 어느 지역이든 가능")
       다만 지도에서 가까운 성부터 보이도록 3칸 안을 앞에 둔다 */
    const all = citiesWithinHops(cityId, { maxHop: 999 });
    const targets = all.map((x) => x.id);
    if (!targets.length) { SK.toast('정찰할 적성이 없습니다.'); return; }
    /* v5.36 — 살필 성은 지도에서 고른다 (배지: 정찰중 / 미정찰) */
    const chips = {};
    targets.forEach((id) => { chips[id] = isScouted(s.cities[id]) ? '정찰중' : '미정찰'; });
    const ok = pickCityOnMap({
      kicker: `${CITY[cityId].name} 첩보`,
      title: '어느 성을 살필까',
      hint: `금빛 적성을 누르세요 — 어느 지역이든 적성에 보낼 수 있습니다(가까운 성부터 보입니다). 정찰하면 3~5개월 동안 병력·성벽·민심·장수를 봅니다. 금 ${scoutCost()} + 첩자 한 명의 이번 달 행동.`,
      origin: cityId, ids: targets, chips,
      block: '적성에만 첩자를 보낼 수 있습니다.',
      onPick: (id) => openScoutEnvoy(cityId, id),
      onCancel: () => SK.openCity(cityId),
    });
    if (!ok) SK.toast('정찰할 적성이 없습니다.');
  }

  function scoutMonths(actor) {
    const eye = ((actor.ji || 60) * 0.6 + (actor.cha || 60) * 0.4) - 60;
    /* v5.31 — 청동거울·화류마: '매복·은신 탐지 범위'는 첩자 정찰 기간을 한 달 줄인다 */
    const detect = actor ? Math.min(1, Math.round((heroTfx(actor).detect || 0) > 0 ? 1 : 0)) : 0;
    return Math.max(2, 3 + (eye >= 20 ? 2 : eye >= 6 ? 1 : 0) - detect);
  }

  /* 첩자로 보낼 장수 고르기 — 지력·매력이 높을수록 오래 살핀다 */
  function openScoutEnvoy(fromId, targetId) {
    const actors = scoutActors(fromId);
    if (!actors.length) {
      SK.sfx.play('deny');
      SK.toast('첩자로 보낼 대기 장수가 없습니다. (모두 이번 달 일을 마쳤습니다)');
      return;
    }
    const rows = actors.map((g, i) => `<button class="target-card" data-uid="${g.uid}">
      <img class="tc-portrait gold ${SK.tcls(g)}" src="${SK.ptSrc(g.portrait)}" alt="">
      <div class="tc-main"><b>${g.name}${i === 0 ? ' <em class="duty-reco">추천</em>' : ''}</b>
        <span>${SK.CLASSES[g.cls].name} · Lv.${g.lv}${dutyTail(fromId, g)}</span></div>
      <div class="tc-troops"><span>지력 ${g.ji} · 매력 ${g.cha}</span><b>${scoutMonths(g)}개월</b></div>
      <span class="tc-go">▸</span></button>`).join('');
    const m = SK.modal({
      kicker: `${CITY[fromId].name} → ${CITY[targetId].name}`,
      title: '누구를 첩자로 보낼까',
      body: `<p class="talent-note">금 ${scoutCost()} + 보낸 장수의 이번 달 행동을 씁니다. 지력·매력이 높으면 더 오래 성안을 살핍니다.</p>
        <div class="target-list">${rows}</div>`,
      wide: true, actions: [{ label: '취소' }],
    });
    m.el.querySelectorAll('.target-card[data-uid]').forEach((b) => {
      b.onclick = () => {
        const hero = cityGens(fromId).find((g) => g.uid === b.dataset.uid);
        if (!hero) return;
        m.close();
        SK.scoutCity(targetId, fromId, hero);
      };
    });
  }
  SK.openScoutEnvoy = openScoutEnvoy;

  /* 지도 적성 시트의 [정찰 보내기] — 맞닿은 내 성의 대기 장수 중에서 고른다 */
  SK.openScoutSheet = function (targetId) {
    const s = SK.state;
    if (targetId && SK.isSealed && SK.isSealed(targetId)) { SK.sealedNote(targetId); return; }
    /* v5.58 — 첩보는 어느 지역이든 보낼 수 있다. 맞닿은 성이 아니어도 내 성 아무 곳에서
       대기 장수를 보낼 수 있게, 내 성을 '목표에서 가까운 순'으로 늘어놓는다 */
    const hops = cityHops(targetId, 999);
    const froms = SK.CITY_LIST.map((c) => c.id)
      .filter((id) => s.cities[id] && s.cities[id].owner === PF())
      .sort((a, b) => ((hops[a] == null ? 99 : hops[a]) - (hops[b] == null ? 99 : hops[b])));
    const rows = [];
    froms.forEach((fid) => {
      scoutActors(fid).slice(0, 4).forEach((g, i) => {
        rows.push(`<button class="target-card" data-city="${fid}" data-uid="${g.uid}">
          <img class="tc-portrait gold ${SK.tcls(g)}" src="${SK.ptSrc(g.portrait)}" alt="">
          <div class="tc-main"><b>${g.name}${i === 0 ? ' <em class="duty-reco">추천</em>' : ''}</b>
            <span>${CITY[fid].name} 주둔 · ${SK.CLASSES[g.cls].name}${dutyTail(fid, g)}</span></div>
          <div class="tc-troops"><span>지력 ${g.ji} · 매력 ${g.cha}</span><b>${scoutMonths(g)}개월</b></div>
          <span class="tc-go">▸</span></button>`);
      });
    });
    if (!rows.length) {
      SK.sfx.play('deny');
      SK.toast('첩자로 보낼 대기 장수가 없습니다. (모든 장수가 이번 달 일을 마쳤습니다)');
      return;
    }
    const m = SK.modal({
      kicker: `${CITY[targetId].name} 첩보`, title: '누구를 첩자로 보낼까',
      body: `<p class="talent-note">금 ${scoutCost()} + 보낸 장수의 이번 달 행동을 씁니다.</p>
        <div class="target-list">${rows.join('')}</div>`,
      wide: true, actions: [{ label: '취소' }],
    });
    m.el.querySelectorAll('.target-card[data-uid]').forEach((b) => {
      b.onclick = () => {
        const hero = cityGens(b.dataset.city).find((g) => g.uid === b.dataset.uid);
        if (!hero) return;
        m.close();
        SK.scoutCity(targetId, b.dataset.city, hero);
      };
    });
  };

  /* ══════════════════════════════════════════════════════════════
     v5.61 — 외교·계략을 '숫자로' 보여 준다
     · 실행 전: 사자로 나설 장수(이름·지력/매력)와 예상 성사 확률(%)
     · 실행 후: 성공/실패와 함께 정확한 전후 수치(before → after)
     · 확률식은 여기에만 두고 미리보기와 실제 판정이 같은 식을 쓴다
     ══════════════════════════════════════════════════════════════ */
  const pctOf = (p) => `${Math.round(clamp(p, 0, 1) * 100)}%`;
  /* 이번 달 [계략]을 맡을 장수 — pickActor와 같은 규칙(도시 선택 장수 → 대기 순)으로 미리 본다 */
  function previewActor(cityId) {
    if (!cityGens(cityId).length) return null;
    const ready = dispatchPool(cityId);
    if (!ready.length) return null;
    return ready.find((g) => g.uid === cityActorUid) || ready[0];
  }
  SK.previewActor = previewActor;
  /* 계략·유언비어 성사 확률 (spyStrike와 같은 식) */
  function spyChance(kind, cityId, actor) {
    if (!actor) return 0;
    const base = kind === 'spy' ? 0.55 : 0.65;
    const bonus = Math.min(0.25, Math.max(0, ((actor.ji || 60) - 60) * 0.005));
    const spyM = 1 + Math.min(0.5, cityTfx(cityId, 'spy', 50) / 100);
    return Math.min(0.95, (base + bonus) * spyM * (1 + officeBonusOf(cityId).ji));
  }
  SK.spyChance = spyChance;
  /* 이간계 성사 확률 */
  function estrangeChance(cityId, actor, g) {
    if (!actor || !g) return 0;
    return clamp((0.52 + ((actor.ji || 60) - 60) * 0.009 - ((g.intel || 60) - 60) * 0.005) * (1 + officeBonusOf(cityId).ji), 0.12, 0.88);
  }
  SK.estrangeChance = estrangeChance;
  /* 회유·등용 성사 확률 — 충성이 낮을수록, 사자 매력이 높을수록 오른다.
     v5.61 — 바닥(10%)에 눌려 모든 적장이 똑같이 10%로 보이던 것을 고쳤다.
     이제 충성 92는 10%, 72는 16%, 50은 43%, 30은 67%처럼 충성 차이가 그대로 드러나고,
     이간계로 충성을 깎으면 같은 장수의 확률이 크게 오른다 (이간계→회유 / 정찰 등용 공통). */
  function lureChance(g, actor) {
    if (!actor || !g) return 0;
    const s = SK.state;
    const loy = enemyLoyal(g);
    return clamp(0.44 + ((actor.cha || 60) - 60) * 0.008 + (35 - loy) * 0.012 + Math.min(0.1, (s.fame || 0) * 0.00002), 0.1, 0.9);
  }
  SK.lureChance = lureChance;
  /* 항복 권고 성사 확률 */
  function surrenderChance(cityId, actor, tid) {
    const s = SK.state;
    if (!actor || !s || !s.cities[tid]) return 0;
    const fid = s.cities[tid].owner;
    const fCities = SK.CITY_LIST.filter((c) => s.cities[c.id].owner === fid);
    const fTroops = fCities.reduce((a, c) => a + (s.cities[c.id].troops || 0), 0);
    const mine = SK.CITY_LIST.filter((c) => s.cities[c.id].owner === PF()).reduce((a, c) => a + (s.cities[c.id].troops || 0), 0);
    const ratio = mine / Math.max(1, fTroops);
    /* v5.81 — 절충 사절(행정 특기): 사자를 보낸 성의 외교 성공률 */
    const diplo = cityAdminPct(actor.city || cityId, 'diplo');
    return clamp(0.1 + ((actor.cha || 60) - 60) * 0.008 + Math.max(0, ratio - 1.4) * 0.14 + Math.max(0, 3 - fCities.length) * 0.07 + diplo, 0.05, 0.9);
  }
  SK.surrenderChance = surrenderChance;
  /* 휴전·동맹 성사 확률 */
  function peaceChance(actor, term) {
    const s = SK.state;
    if (!actor || !term) return 0;
    const fx = heroTfx(actor) || {};
    const diploB = Math.min(0.25, (fx.diplo || 0) / 100);
    /* v5.81 — 절충 사절(행정 특기) */
    const diploA = cityAdminPct(actor.city || s.playerCapital, 'diplo');
    return clamp(term.base + Math.min(0.3, ((actor.cha || 60) - 60) * 0.006) + Math.min(0.1, (s.fame || 0) * 0.00002) + diploB + diploA, 0.08, 0.95);
  }
  SK.peaceChance = peaceChance;
  /* N개월 뒤가 몇 년차 몇 월인지 (휴전·동맹 만료 시점) */
  function monthLabelAfter(months) {
    const s = SK.state;
    const by = s.year || 1;
    const total = by * 12 + (s.month || 0) + months;
    const y = Math.floor(total / 12), m = total % 12;
    const era = (s.eraYear || (195 + by)) + (y - by);
    return SK.dateLabel(era, m, s);
  }
  SK.monthLabelAfter = monthLabelAfter;
  /* 결과 창 공통 — 전후 수치 한 줄 (before → after, 변화량) */
  function deltaRow(label, before, after, opts) {
    const o = opts || {};
    const d = after - before;
    const unit = o.unit || '';
    const sign = d > 0 ? '+' : d < 0 ? '−' : '';
    const cls = d > 0 ? (o.goodUp ? 'up' : 'down') : d < 0 ? (o.goodUp ? 'down' : 'up') : 'flat';
    return `<div><span>${label}</span><b>${fmt ? fmt(before) : before}${unit}</b><i>→</i><strong>${fmt ? fmt(after) : after}${unit}</strong><em class="${cls}">${d === 0 ? '변화 없음' : `${sign}${fmt ? fmt(Math.abs(d)) : Math.abs(d)}`}</em></div>`;
  }
  SK.deltaRow = deltaRow;
  function actorLine(actor, stat) {
    if (!actor) return '<b>사자</b> 없음 — 이번 달 파견할 대기 장수가 없습니다';
    const v = stat === 'ji' ? `지력 ${actor.ji}` : stat === 'cha' ? `매력 ${actor.cha}` : `지력 ${actor.ji} · 매력 ${actor.cha}`;
    return `<b>사자 ${actor.name}</b> · ${v}`;
  }

  /* 계략 — 이간계·유언비어 */
  function openSpy(cityId, kind) {
    SK.setPurse(cityId);
    const s = SK.state;
    const cost = kind === 'spy' ? 100 : 80;
    /* v5.58 — 내 성에서 3칸 이내 적성(중립 제외), 가까운 순 */
    const targets = citiesWithinHops(cityId, { maxHop: SCHEME_HOPS, enemyOnly: true }).map((x) => x.id);
    if (!targets.length) { SK.toast('계략을 펼칠 적성이 3칸 안에 없습니다.'); return; }
    /* v5.61 — 누가 가는지·성사가 몇 %인지 고르기 전에 보여 준다 */
    const actor = previewActor(cityId);
    if (!actor) { SK.sfx.play('deny'); SK.toast('이번 달 파견할 대기 장수가 없습니다. [다음 달]로 넘어가세요.'); return; }
    const p = spyChance(kind, cityId, actor);
    /* v5.36 — 계략을 펼 성은 지도에서 고른다 (배지: 성벽·민심) */
    const chips = {};
    targets.forEach((id) => {
      const st = s.cities[id];
      if (!isScouted(st)) { chips[id] = '?'; return; }
      chips[id] = kind === 'spy' ? `벽 ${Math.round(st.def)}` : `민심 ${Math.round(st.loyalty)}`;
    });
    const ok = pickCityOnMap({
      kicker: `${CITY[cityId].name} 계략`,
      title: kind === 'spy' ? '계략을 펼 성' : '유언비어를 풀 성',
      hint: `${actorLine(actor, 'ji')} · 예상 성사 <b>${pctOf(p)}</b><br>${kind === 'spy' ? '적 장수 사이를 갈라 수비병과 성벽을 약화시킵니다.' : '거짓 소문을 풀어 적성 민심을 흔듭니다.'} 금 ${cost} · 장수 1명의 이번 달 행동 — 실패해도 금은 나갑니다.`,
      origin: cityId, ids: targets, chips,
      block: '내 성에서 3칸 이내 적성에만 계략을 펼칠 수 있습니다.',
      onPick: (id) => spyStrike(cityId, kind, id),
      onCancel: () => SK.openCity(cityId),
    });
    if (!ok) SK.toast('계략을 펼 적성이 3칸 안에 없습니다.');
  }

  function spyStrike(cityId, kind, targetId) {
    const s = SK.state;
    const cost = kind === 'spy' ? 100 : 80;
    if (s.gold < cost) { SK.sfx.play('deny'); SK.toast(`금이 부족합니다. (필요 금 ${cost})`); SK.openCity(cityId); return; }
    /* v5.61 — 사자를 먼저 정하고 금을 낸다 (예전에는 장수가 없어도 금이 먼저 나갔다) */
    const actor = pickActor(cityId);
    if (!actor) { SK.openCity(cityId); return; }
    const st = s.cities[targetId];
    const before = { troops: Math.round(st.troops), def: Math.round(st.def), loyalty: Math.round(st.loyalty) };
    const p = spyChance(kind, cityId, actor);
    const ok = Math.random() < p;
    s.gold -= cost;
    consumeDispatch(cityId, actor);
    SK.gainExp(actor, 14);
    if (ok) {
      if (kind === 'spy') { st.troops = Math.max(200, Math.round(st.troops * 0.88)); st.def = Math.max(20, st.def - 4); }
      else { st.loyalty = Math.max(10, st.loyalty - 8); st.troops = Math.max(200, Math.round(st.troops * 0.94)); }
    }
    const after = { troops: Math.round(st.troops), def: Math.round(st.def), loyalty: Math.round(st.loyalty) };
    SK.save(); SK.refreshHud(); SK.openCity(cityId);
    SK.sfx.play(ok ? 'ui' : 'deny');
    const rows = kind === 'spy'
      ? deltaRow('성벽', before.def, after.def) + deltaRow('수비병', before.troops, after.troops)
      : deltaRow('민심', before.loyalty, after.loyalty) + deltaRow('수비병', before.troops, after.troops);
    SK.modal({
      kicker: `${CITY[cityId].name} 계략`, title: ok ? (kind === 'spy' ? '계략이 통했습니다' : '유언비어가 퍼졌습니다') : '계략이 들통났습니다',
      body: `<div class="scheme-result">
        <p class="sr-head">${actorLine(actor, 'ji')} · ${CITY[targetId].name} · 예상 성사 ${pctOf(p)}</p>
        <div class="sr-rows">${rows}</div>
        <p class="sr-note">${ok
          ? (kind === 'spy' ? `${CITY[targetId].name}의 장수들이 서로를 의심했습니다. 금 −${cost} · ${actor.name}의 이번 달 행동을 썼습니다.` : `${CITY[targetId].name}에 거짓 소문이 퍼졌습니다. 금 −${cost} · ${actor.name}의 이번 달 행동을 썼습니다.`)
          : `상대가 첩자를 붙잡았습니다. 성의 수치는 그대로이고 금 ${cost}과 ${actor.name}의 이번 달 행동만 나갔습니다.`}</p>
      </div>`,
      actions: [{ label: '확인', primary: true }],
    });
  }

  /* ══════════════════════════════════════════════════════════════
     v5.8 — 외교·계약
     · 이간계: 적 성의 장수 한 명을 지목해 충성을 깎고, 낮아지면 회유한다
     · 항복 권고: 규모 차이가 큰 약소 세력에 어사를 보내 싸움 없이 성을 받는다
     · 동맹·휴전: 6~12개월 불가침 — AI도 그 기간에는 치지 않는다
     ══════════════════════════════════════════════════════════════ */
  const PEACE_TERMS = {
    truce: { key: 'truce', label: '휴전', months: 6, gold: 200, base: 0.44, desc: '6개월간 상대가 먼저 치지 않습니다' },
    pact: { key: 'pact', label: '동맹', months: 12, gold: 600, base: 0.26, desc: '12개월 불가침 — 국경을 맞대고도 서로 치지 않습니다' },
  };
  function enemyLoyal(g) {
    const s = SK.state || {};
    const v = s.genLoyal && g && s.genLoyal[g.id];
    if (v != null) return v;
    return ({ S: 92, A: 82, B: 72, C: 62 }[g.tier] || 72);
  }
  function setEnemyLoyal(gid, v) {
    const s = SK.state;
    s.genLoyal = s.genLoyal || {};
    s.genLoyal[gid] = clamp(Math.round(v), 0, 100);
    return s.genLoyal[gid];
  }
  SK.enemyLoyal = enemyLoyal;

  /* 이간계 — 성을 고르고, 그 성의 장수 한 명을 지목한다 */
  function openEstrange(cityId) {
    SK.setPurse(cityId);
    const s = SK.state;
    /* v5.58 — 이간계도 내 성에서 3칸 이내 적성, 가까운 순 */
    const targets = citiesWithinHops(cityId, { maxHop: SCHEME_HOPS, enemyOnly: true })
      .map((x) => x.id).filter((id) => (s.cities[id].genIds || []).length);
    if (!targets.length) { SK.toast('이간계를 펼 적성이 3칸 안에 없습니다. (장수가 있는 성이 없습니다)'); return; }
    /* v5.36 — 흔들 성은 지도에서 고른다 (배지: 장수 수) */
    const chips = {};
    targets.forEach((id) => { chips[id] = `장수 ${(s.cities[id].genIds || []).length}`; });
    const ok = pickCityOnMap({
      kicker: `${CITY[cityId].name} 이간계`,
      title: '어느 성을 흔들까',
      hint: '금빛 적성을 누르세요. 금 120과 장수 한 명의 이번 달 행동을 씹니다. 지력이 높으면 성사가 쉽습니다.',
      origin: cityId, ids: targets, chips,
      block: '내 성에서 3칸 이내 적성에만 이간계를 펼칠 수 있습니다.',
      onPick: (id) => openEstrangeGen(cityId, id),
      onCancel: () => SK.openCity(cityId),
    });
    if (!ok) SK.toast('이간계를 펼 적성이 3칸 안에 없습니다.');
  }
  function openEstrangeGen(cityId, targetId) {
    SK.setPurse(cityId);
    const s = SK.state;
    const st = s.cities[targetId];
    const gens = (st.genIds || []).map((id) => SK.GEN_BY_ID[id]).filter(Boolean);
    if (!gens.length) { SK.toast('이 성에는 흔들 장수가 없습니다.'); return; }
    /* v5.61 — 누가 가고, 그 장수에게 이간계가 몇 % 통하는지 고르기 전에 보여 준다 */
    const actor = previewActor(cityId);
    if (!actor) { SK.sfx.play('deny'); SK.toast('이번 달 파견할 대기 장수가 없습니다. [다음 달]로 넘어가세요.'); return; }
    const rows = gens.map((g) => {
      const loy = enemyLoyal(g);
      const p = estrangeChance(cityId, actor, g);
      return `<button class="target-card estr" data-g="${g.id}">
        <img class="tc-portrait ${SK.tcls(g)}" src="${SK.ptSrc(SK.genPortrait(g))}" alt="">
        <div class="tc-main"><b>${g.name}</b><span>${SK.CLASSES[SK.genClass(g)].name} · ${g.tier}급 · 지력 ${g.intel}</span>
          <span class="estr-bar"><i style="width:${loy}%"></i><em>충성 ${loy}</em></span></div>
        <div class="tc-troops"><span>이간 성사</span><b>${pctOf(p)}</b></div>
        <span class="tc-go">▸</span></button>`;
    }).join('');
    const m = SK.modal({
      kicker: `${CITY[targetId].name} 이간계`, title: '누구를 흔들까',
      body: `<p class="talent-note">${actorLine(actor, 'ji')} — 금 ${ESTRANGE_COST}과 이번 달 행동을 씁니다. 성사하면 충성이 26~41 떨어지고(실패하면 +4), 50 이하가 되면 그 자리에서 회유를 권합니다.</p>
        <div class="target-list">${rows}</div>`, wide: true, actions: [{ label: '취소' }],
    });
    m.el.querySelectorAll('.target-card[data-g]').forEach((b) => {
      b.onclick = () => {
        if (s.gold < ESTRANGE_COST) { SK.sfx.play('deny'); SK.toast(`금이 부족합니다. (필요 금 ${ESTRANGE_COST})`); return; }
        const g = SK.GEN_BY_ID[Number(b.dataset.g)];
        const p = estrangeChance(cityId, actor, g);
        const before = enemyLoyal(g);
        s.gold -= ESTRANGE_COST;
        consumeDispatch(cityId, actor);
        SK.gainExp(actor, 12);
        const ok = Math.random() < p;
        if (ok) setEnemyLoyal(g.id, before - (26 + Math.floor(Math.random() * 16)));
        else setEnemyLoyal(g.id, Math.min(100, before + 4));
        const after = enemyLoyal(g);
        SK.save(); SK.refreshHud(); m.close(); SK.openCity(cityId);
        SK.sfx.play(ok ? 'ui' : 'deny');
        const lure = ok && after <= 50;
        const res = SK.modal({
          kicker: `${CITY[targetId].name} 이간계`, title: ok ? `${g.name}의 충성이 흔들렸다` : '이간계가 들통났다',
          body: `<div class="scheme-result">
            <p class="sr-head">${actorLine(actor, 'ji')} · 대상 <b>${g.name}</b> (${CITY[targetId].name}) · 예상 성사 ${pctOf(p)}</p>
            <div class="sr-rows">${deltaRow(`${g.name} 충성`, before, after, { goodUp: false })}</div>
            <p class="sr-note">${ok
              ? `${josa(actor.name, 'i')} 적진에 거짓 편지를 풀었습니다. ${lure ? `지금 회유하면 성사 ${pctOf(lureChance(g, actor))} — 넘어올 수 있습니다.` : `지금 회유하면 성사 ${pctOf(lureChance(g, actor))} — 아직은 마음이 굳습니다.`} 명성 변화 없음 · 금 −${ESTRANGE_COST}`
              : `${josa(g.name, 'i')} 보낸 사람을 의심해 충성이 오히려 올랐습니다. 금 ${ESTRANGE_COST}과 ${actor.name}의 이번 달 행동만 나갔습니다.`}</p>
          </div>`,
          actions: lure ? [
            { label: '나중에' },
            { label: `${g.name} 회유`, primary: true, onClick: () => lureGen(cityId, targetId, g, actor) },
          ] : [{ label: '확인', primary: true }],
        });
        void res;
      };
    });
  }
  /* 충성이 떨어진 적장을 회유 — 매력 대결. 성공하면 내 장수가 된다 */
  function lureGen(cityId, targetId, g, actor, opts) {
    const s = SK.state;
    const o = opts || {};
    const costNote = o.cost ? ` · 금 −${o.cost}` : '';
    const loy = enemyLoyal(g);
    const p = lureChance(g, actor);
    const ok = Math.random() < p;
    if (ok) {
      const st = s.cities[targetId];
      const fameBefore = s.fame || 0;
      st.genIds = (st.genIds || []).filter((id) => id !== g.id);
      const hero = makeHero(g.name, cityId, joinLevelOf(g));
      if (hero) {
        hero.loyal = 55;
        SK.addHero(s, hero);
        s.fame = (s.fame || 0) + 6;
      }
      delete (s.genLoyal || {})[g.id];
      SK.save(); SK.refreshHud();
      SK.sfx.play('ui');
      SK.modal({
        kicker: '회유 성공', title: `${g.name}, 우리에게로`, wide: true,
        body: `<div class="lure-card"><img class="${SK.tcls(g)}" src="${SK.ptSrc(SK.genPortrait(g))}" alt="">
          <div><b>${g.name}</b><span>${SK.CLASSES[SK.genClass(g)].name} · ${g.tier}급 · ${CITY[targetId].name} → ${CITY[cityId].name}</span></div></div>
          <div class="scheme-result">
            <p class="sr-head">${actorLine(actor, 'cha')} · 예상 성사 ${pctOf(p)}</p>
            <div class="sr-rows">${deltaRow(`${g.name} 충성`, loy, 55, { goodUp: false })}${deltaRow('명성', fameBefore, s.fame || 0, { goodUp: true })}</div>
            <p class="sr-note">${josa(g.name, 'i')} 사자를 따라 ${CITY[cityId].name}으로 왔습니다 — 아군 장수로 합류했고 충성 55로 시작합니다. [포상]으로 마음을 잡으십시오.${costNote}</p>
          </div>`,
        actions: [{ label: '맞이한다', primary: true }],
      });
    } else {
      const after = setEnemyLoyal(g.id, Math.min(100, loy + 12));
      const fameBefore = s.fame || 0;
      s.fame = Math.max(0, fameBefore - 2);
      SK.save();
      SK.sfx.play('deny');
      SK.modal({
        kicker: '회유 실패', title: '마음을 돌리지 못했다', wide: true,
        body: `<div class="scheme-result">
          <p class="sr-head">${actorLine(actor, 'cha')} · 대상 <b>${g.name}</b> (${CITY[targetId].name}) · 예상 성사 ${pctOf(p)}</p>
          <div class="sr-rows">${deltaRow(`${g.name} 충성`, loy, after, { goodUp: false })}${deltaRow('명성', fameBefore, s.fame, { goodUp: true })}</div>
          <p class="sr-note">${josa(g.name, 'i')} 사자를 돌려보냈습니다. 충성이 오히려 올라 다음에는 더 어렵습니다.${costNote}</p>
        </div>`,
        actions: [{ label: '확인', primary: true }],
      });
    }
  }

  /* ══════════════════════════════════════════════════════════════
     v5.61 — 정찰된 적성 등용(회유)
     · 정찰(첩보)로 성안을 들여다본 적성(3칸 이내)의 장수를 한 줄로 세운다
     · 충성도와 예상 등용 성공률(%)을 보고 금 100으로 회유를 시도한다
     · 이간계로 충성을 깎아 둔 장수는 같은 식(lureChance)으로 성공률이 크게 오른다
     ══════════════════════════════════════════════════════════════ */
  const RECRUIT_COST = 100;
  SK.RECRUIT_COST = RECRUIT_COST;
  function openRecruitScouted(cityId) {
    SK.setPurse(cityId);
    const s = SK.state;
    const targets = citiesWithinHops(cityId, { maxHop: SCHEME_HOPS, enemyOnly: true })
      .map((x) => x.id)
      .filter((id) => isScouted(s.cities[id]) && (s.cities[id].genIds || []).length);
    if (!targets.length) {
      SK.sfx.play('deny');
      SK.toast('3칸 안에 정찰해 둔 적성이 없습니다. [정찰]로 적성 내부를 먼저 살피십시오.');
      return;
    }
    const actor = previewActor(cityId);
    if (!actor) { SK.sfx.play('deny'); SK.toast('이번 달 사자로 나설 대기 장수가 없습니다. [다음 달]로 넘어가세요.'); return; }
    const chips = {};
    targets.forEach((id) => { chips[id] = `장수 ${(s.cities[id].genIds || []).length}`; });
    const ok = pickCityOnMap({
      kicker: `${CITY[cityId].name} 외교`,
      title: '어느 성의 장수를 데려올까',
      hint: `${actorLine(actor, 'cha')} · 금 ${RECRUIT_COST}과 이번 달 행동을 씁니다. <b>정찰해 둔 적성</b>만 명단을 볼 수 있고, 3칸 안의 적성만 고를 수 있습니다.`,
      origin: cityId, ids: targets, chips,
      block: '3칸 안의, 정찰해 둔 적성에만 사자를 보낼 수 있습니다.',
      onPick: (id) => openRecruitScoutedGen(cityId, id),
      onCancel: () => SK.openCity(cityId),
    });
    if (!ok) SK.toast('3칸 안에 정찰해 둔 적성이 없습니다.');
  }
  function openRecruitScoutedGen(cityId, targetId) {
    SK.setPurse(cityId);
    const s = SK.state;
    const st = s.cities[targetId];
    const gens = (st.genIds || []).map((id) => SK.GEN_BY_ID[id]).filter(Boolean);
    if (!gens.length) { SK.toast('이 성에는 데려올 장수가 없습니다.'); return; }
    if (!isScouted(st)) { SK.toast('정찰 기간이 끝났습니다. 다시 [정찰]로 살핀 뒤 시도하십시오.'); return; }
    const actor = previewActor(cityId);
    if (!actor) { SK.sfx.play('deny'); SK.toast('이번 달 사자로 나설 대기 장수가 없습니다. [다음 달]로 넘어가세요.'); return; }
    const rows = gens.map((g) => {
      const loy = enemyLoyal(g);
      const p = lureChance(g, actor);
      return `<button class="target-card estr" data-g="${g.id}">
        <img class="tc-portrait ${SK.tcls(g)}" src="${SK.ptSrc(SK.genPortrait(g))}" alt="">
        <div class="tc-main"><b>${g.name}</b><span>${SK.CLASSES[SK.genClass(g)].name} · ${g.tier}급 · 무력 ${g.war} · 지력 ${g.intel}</span>
          <span class="estr-bar"><i style="width:${loy}%"></i><em>충성 ${loy}</em></span></div>
        <div class="tc-troops"><span>등용 성사</span><b>${pctOf(p)}</b></div>
        <span class="tc-go">▸</span></button>`;
    }).join('');
    const m = SK.modal({
      kicker: `${CITY[targetId].name} 장수 등용`, title: '누구를 데려올까',
      body: `<p class="talent-note">${actorLine(actor, 'cha')} — 금 ${RECRUIT_COST}과 이번 달 행동을 씁니다. 충성이 낮을수록 성사가 크게 오르며, <b>[이간계]로 충성을 먼저 깎아 두면 같은 장수의 확률이 올라갑니다.</b> 실패하면 그 장수의 충성이 +12 오르고 명성 −2입니다.</p>
        <div class="target-list">${rows}</div>`, wide: true, actions: [{ label: '취소' }],
    });
    m.el.querySelectorAll('.target-card[data-g]').forEach((b) => {
      b.onclick = () => {
        if (s.gold < RECRUIT_COST) { SK.sfx.play('deny'); SK.toast(`금이 부족합니다. (필요 금 ${RECRUIT_COST})`); return; }
        const g = SK.GEN_BY_ID[Number(b.dataset.g)];
        if (!g) return;
        s.gold -= RECRUIT_COST;
        consumeDispatch(cityId, actor);
        SK.gainExp(actor, 10);
        m.close();
        SK.openCity(cityId);
        lureGen(cityId, targetId, g, actor, { cost: RECRUIT_COST });
      };
    });
  }
  SK.openRecruitScouted = openRecruitScouted;
  SK.openRecruitScoutedGen = openRecruitScoutedGen;

  /* 항복 권고 — 규모 차이가 큰 약소 세력·고립된 한 성을 싸움 없이 받는다 */
  function openSurrenderAdvice(cityId) {
    const s = SK.state;
    const mine = SK.CITY_LIST.filter((c) => s.cities[c.id].owner === PF()).reduce((a, c) => a + (s.cities[c.id].troops || 0), 0);
    const cand = [];
    SK.allNeighbors(cityId).forEach((id) => {
      const st = s.cities[id];
      if (!st || st.owner === PF() || st.owner === 'neutral') return;
      const fid = st.owner;
      const fCities = SK.CITY_LIST.filter((c) => s.cities[c.id].owner === fid);
      const fTroops = fCities.reduce((a, c) => a + (s.cities[c.id].troops || 0), 0);
      const ratio = mine / Math.max(1, fTroops);
      if (fCities.length > 2 && ratio < 2) return;
      cand.push({ id, fid, ratio, cities: fCities.length });
    });
    if (!cand.length) {
      SK.toast('항복을 권할 만한 약소 세력이 이웃에 없습니다. (보유 3성 이하이거나 병력 2배 우위일 때)')
      return;
    }
    /* v5.36 — 항복을 권할 성은 지도에서 고른다 (배지: 우리 병력 대비 배수 · 예상 성사) */
    /* v5.61 — 사자로 나설 장수와 성사 확률을 먼저 보여 준다 */
    const actor = previewActor(cityId);
    if (!actor) { SK.sfx.play('deny'); SK.toast('이번 달 파견할 대기 장수가 없습니다. [다음 달]로 넘어가세요.'); return; }
    const chips = {};
    cand.forEach((c) => { chips[c.id] = `${c.ratio.toFixed(1)}배 · ${pctOf(surrenderChance(cityId, actor, c.id))}`; });
    const ok = pickCityOnMap({
      kicker: `${CITY[cityId].name} 외교`,
      title: '어느 세력에 항복을 권할까',
      hint: `${actorLine(actor, 'cha')} · 금 300을 들여 사자를 보냅니다. 배지는 우리 병력 대비 그 세력 전체 병력의 배수와 예상 성사입니다. 배수가 클수록·세력이 작을수록 쉽습니다.`,
      origin: cityId, ids: cand.map((c) => c.id), chips,
      block: '지금은 항복을 권할 수 없는 거점입니다.',
      onPick: (id) => surrenderStrike(cityId, id, mine),
      onCancel: () => SK.openCity(cityId),
    });
    if (!ok) SK.toast('항복을 권할 만한 약소 세력이 이웃에 없습니다.');
  }

  function surrenderStrike(cityId, tid, mine) {
    const s = SK.state;
    /* v5.81 — 절충 사절(행정 특기): 외교 비용 -N% */
    const diploCost = Math.max(150, Math.round(300 * (1 - cityAdminPct(cityId, 'diploCost'))));
    if (s.gold < diploCost) { SK.sfx.play('deny'); SK.toast(`금이 부족합니다. (필요 금 ${fmt(diploCost)})`); SK.openCity(cityId); return; }
    const ts = s.cities[tid];
    const fid = ts.owner;
    const fCities = SK.CITY_LIST.filter((c) => s.cities[c.id].owner === fid);
    const fTroops = fCities.reduce((a, c) => a + (s.cities[c.id].troops || 0), 0);
    const ratio = mine / Math.max(1, fTroops);
    const actor = pickActor(cityId);
    if (!actor) { SK.openCity(cityId); return; }
    const p = surrenderChance(cityId, actor, tid);
    const tsTroopsBefore = Math.round(ts.troops || 0);
    const tsDefBefore = Math.round(ts.def || 50);
    const prevSurrOwner = ts.owner;                 // v6.14a — 멸망 속보용
    s.gold -= diploCost;
    consumeDispatch(cityId, actor);
    const ok = Math.random() < p;
    if (ok) {
      const prevGenIds = (ts.genIds || []).slice();
      const join = [];
      (ts.genIds || []).forEach((gid) => {
        if (Math.random() < 0.45) { join.push(gid); return; }
      });
      if (SK.noteCapture) SK.noteCapture(tid, prevSurrOwner, PF());   // v6.14a
      ts.owner = PF();
      ts.troops = Math.max(800, Math.round((ts.troops || 800) * 0.7));
      ts.loyalty = 50;
      ts.def = Math.max(28, Math.round((ts.def || 50) * 0.85));
      ts.bandit = false;
      ts.governor = null;
      ts.advisor = null;
      ts.auto = true;
      ts.genIds = [];
      join.forEach((gid) => {
        const g = SK.GEN_BY_ID[gid];
        if (!g) return;
        const hero = makeHero(g.name, tid, joinLevelOf(g));
        if (hero) { hero.loyal = 60; SK.addHero(s, hero); }
      });
      /* v5.77 — 등용되지 않은 옛 장수는 그 세력의 남은 성으로 퇴각한다 */
      const retreat = SK.retreatEnemyGens ? SK.retreatEnemyGens(s, fid, tid, prevGenIds, join) : null;
      if (retreat && retreat.count) SK.toast(`${SK.factionName(fid)} 장수 ${retreat.count}명이 ${SK.josa(retreat.cityName, 'euro')} 퇴각했습니다.`);
      s.fame = (s.fame || 0) + 8;
      syncFactionCities(s);
      /* v5.8 — 세력을 모두 잃으면 명부에서 지우므로, 이름은 지우기 전에 적어 둔다 */
      const fname = SK.factionName(fid);
      /* v5.61 — 마지막 성을 넘겨받아 0성이 된 세력은 그 자리에서 정리하고(유령 세력 방지),
         승전 창에 멸망 배너를 띄운다. 그 세력이 사로잡고 있던 아군 포로도 함께 센다. */
      const freedByFall = (s.captured || []).filter((c) => c.by === fid).map((c) => c.name);
      let prunedNames = [];
      if (SK.pruneLandlessFactions) { try { prunedNames = SK.pruneLandlessFactions(s) || []; } catch (e) { /* ignore */ } }
      const fallen = !(s.factions && s.factions[fid]);
      const factionsLeft = Object.keys(s.factions || {}).filter((k) => k !== 'neutral').length;
      void prunedNames;
      SK.save(); SK.refreshHud();
      if (window.SKMap) { try { SKMap.refresh(); } catch (e) { /* ignore */ } }
      SK.sfx.play('ui');
      SK.openCity(cityId);
      if (SK.checkUnification) setTimeout(() => SK.checkUnification(), 700);
      SK.modal({
        kicker: '항복 권고 성사', title: `${SK.josa(CITY[tid].name, 'i')} 문을 열었다`, wide: true,
        body: `${fallen ? `<div class="rm-fall-banner"><b>🏆 ${fname} 멸망!</b><span>마지막 성을 넘겨받아 ${josa(fname, 'i')} 천하에서 사라졌습니다 · 남은 세력 ${factionsLeft}곳</span></div>` : ''}
          <div class="surr-card"><span class="surr-seal">降</span>
          <div><b>${fname}</b>
          <p>${josa(actor.name, 'i')} 설득한 끝에 상대가 싸우지 않고 성을 넘겼습니다. 명성 +8 · 성안 병력의 70%(${fmt(ts.troops)}명)를 받았습니다.</p>
          ${join.length ? `<em>성안 장수 ${join.map((id) => (SK.GEN_BY_ID[id] || {}).name).filter(Boolean).join(' · ')} 항복</em>` : '<em>성안 장수는 성을 떠났습니다</em>'}</div></div>
          <div class="scheme-result">
            <p class="sr-head">${actorLine(actor, 'cha')} · 대상 ${fname} (${CITY[tid].name}) · 예상 성사 ${pctOf(p)}</p>
            <div class="sr-rows">${deltaRow('성안 병력', tsTroopsBefore, Math.round(ts.troops || 0), { goodUp: true })}${deltaRow('성벽', tsDefBefore, Math.round(ts.def || 0), { goodUp: true })}</div>
            <p class="sr-note">금 −300 · 명성 +8${freedByFall.length ? ` · 해방된 아군 포로 ${freedByFall.join(' · ')}` : ''}</p>
          </div>`,
        actions: [{ label: '성으로', primary: true }],
      });
    } else {
      SK.save(); SK.refreshHud();
      SK.sfx.play('deny');
      SK.modal({
        kicker: '항복 권고', title: '상대가 거절했습니다', wide: true,
        body: `<div class="scheme-result">
          <p class="sr-head">${actorLine(actor, 'cha')} · 대상 ${SK.factionName(fid)} (${CITY[tid].name}) · 예상 성사 ${pctOf(p)}</p>
          <p class="sr-note">${josa(SK.factionName(fid), 'i')} 사자의 말을 받아들이지 않았습니다. 사자 ${actor.name}은 빈손으로 돌아왔고, 금 300과 이번 달 행동만 나갔습니다.</p>
        </div>`,
        actions: [{ label: '확인', primary: true }],
      });
    }
  }

  function openPeace(cityId) {
    const s = SK.state;
    const me = PF();
    const fids = {};
    SK.CITY_LIST.forEach((c) => {
      const st = s.cities[c.id];
      if (st.owner && st.owner !== me && st.owner !== 'neutral') fids[st.owner] = true;
    });
    const list = Object.keys(fids);
    if (!list.length) { SK.toast('화친을 청할 세력이 없습니다.'); return; }

    /* v5.27 — 이웃이 아닌 27개 세력이 모두 '교전 중'으로 줄줄이 나와 어느 쪽이 급한지 알 수 없던
       외교 화면을 상태 배지 + 관련도순 묶음으로 정리한다.
       · 거리: 우리 성에서 도로·해로로 몇 칸 떨어졌나 (BFS 3칸까지)
       · 1칸 = 국경을 맞댄 세력, 2칸 = 가까운 세력, 그 밖은 먼 세력 */
    const myCities = SK.CITY_LIST.filter((c) => s.cities[c.id].owner === me).map((c) => c.id);
    const dist = {};
    myCities.forEach((id) => { dist[id] = 0; });
    let frontier = myCities.slice();
    for (let hop = 1; hop <= 3; hop++) {
      const next = [];
      frontier.forEach((id) => {
        (SK.neighbors(id) || []).concat(SK.seaNeighbors ? SK.seaNeighbors(id) : []).forEach((n) => {
          if (dist[n] == null) { dist[n] = hop; next.push(n); }
        });
      });
      frontier = next;
    }
    const rows = list.map((fid) => {
      const f = SK.factionInfo(fid);
      const left = (s.truce && s.truce[fid]) ? Math.max(0, s.truce[fid] - s.turn) : 0;
      const kind = (s.pacts && s.pacts[fid]) ? s.pacts[fid].kind : null;
      const cities = SK.CITY_LIST.filter((c) => s.cities[c.id].owner === fid);
      let near = 99, ring = 0;
      cities.forEach((c) => {
        const d = dist[c.id] == null ? 99 : dist[c.id];
        if (d < near) near = d;
        if (d <= 1) ring += 1;
      });
      const status = left > 0 ? (kind === 'pact' ? 'pact' : 'truce') : 'war';
      return { fid, f, left, kind, status, near, ring, cities: cities.length };
    });
    const groups = [
      { key: 'pact', label: '휴전·동맹 중', desc: '기간이 끝나면 다시 적이 됩니다', items: [] },
      { key: 'near', label: '국경을 맞댄 세력', desc: '지금 바로 침공해 올 수 있습니다', items: [] },
      { key: 'close', label: '두 칸 안쪽 세력', desc: '곧 닿습니다', items: [] },
      { key: 'far', label: '먼 세력', desc: '당장은 국경이 닿지 않습니다', items: [] },
    ];
    rows.forEach((r) => {
      if (r.status !== 'war') groups[0].items.push(r);
      else if (r.near <= 1) groups[1].items.push(r);
      else if (r.near <= 2) groups[2].items.push(r);
      else groups[3].items.push(r);
    });
    groups.forEach((g) => {
      g.items.sort((a, b) => (a.near - b.near) || (b.ring - a.ring) || (a.f.name < b.f.name ? -1 : 1));
    });
    const badgeOf = (r) => r.status === 'pact'
      ? `<span class="dp-badge dp-pact">동맹 ${r.left}개월</span>`
      : r.status === 'truce' ? `<span class="dp-badge dp-truce">휴전 ${r.left}개월</span>`
      : `<span class="dp-badge dp-war">교전</span>`;
    const subOf = (r) => {
      if (r.status === 'war' && r.near > 2) return `${r.cities}성`;
      const bits = [`${r.cities}성`];
      if (r.ring) bits.push(`국경 ${r.ring}곳`);
      else if (r.near <= 2) bits.push('두 칸');
      return bits.join(' · ');
    };
    const cardOf = (r) => `<button class="target-card dp-card" data-f="${r.fid}">
        <span class="tc-flag" style="background:${r.f.color}">${SK.markOf(r.f)}</span>
        <div class="tc-main"><b>${r.f.name}</b><span>${subOf(r)}</span></div>
        ${badgeOf(r)}
        <span class="tc-go">▸</span></button>`;
    /* v5.27 — 먼 세력은 접어 둔다 (27개가 한 줄로 늘어서면 정작 급한 세력이 묻힌다) */
    const body = groups.filter((g) => g.items.length).map((g) => {
      const head = `<div class="dp-grp"><span>${g.label}</span><em>${g.items.length}</em><i>${g.desc}</i></div>`;
      if (g.key === 'far' && g.items.length > 4) {
        const first = g.items.slice(0, 3).map(cardOf).join('');
        const rest = g.items.slice(3).map(cardOf).join('');
        return `${head}${first}<div class="dp-far" hidden>${rest}</div>
          <button class="dp-more" data-more="1">먼 세력 ${g.items.length - 3}곳 더 보기 ▾</button>`;
      }
      return head + g.items.map(cardOf).join('');
    }).join('');
    const ringN = rows.filter((r) => r.status === 'war' && r.near <= 1).length;
    const pactN = rows.filter((r) => r.status !== 'war').length;
    const m = SK.modal({ kicker: `${CITY[cityId].name} 외교`, title: '어떤 세력과 만날까',
      body: `<p class="talent-note">사자를 보내 휴전(6개월 · 금 200)이나 동맹(12개월 · 금 600)을 맺습니다. 매력이 높은 장수가 나서면 성사가 쉽고, 기간 중에는 상대가 먼저 치지 않습니다.<br>국경을 맞댄 세력 <b>${ringN}</b> · 휴전·동맹 <b>${pactN}</b> · 나머지 <b>${rows.length - ringN - pactN}</b></p><div class="target-list">${body}</div>`,
      wide: true, actions: [{ label: '취소' }] });
    m.el.querySelectorAll('.target-card').forEach((b) => {
      b.onclick = () => { m.close(); setTimeout(() => openPeaceTerms(cityId, b.dataset.f), 30); };
    });
    const moreBtn = m.el.querySelector('.dp-more');
    if (moreBtn) {
      moreBtn.onclick = () => {
        const box = m.el.querySelector('.dp-far');
        if (!box) return;
        box.hidden = !box.hidden;
        moreBtn.textContent = box.hidden ? moreBtn.dataset.closed : '먼 세력 접기 ▴';
        SK.sfx.play('ui');
      };
      moreBtn.dataset.closed = moreBtn.textContent;
    }
  }

  /* ══════════════════════════════════════════════════════════════
     v5.63 — 지도 『세력일람』
     살아 있는(성을 하나라도 가진) 세력을 성 수 순으로 — 깃발·세력명·군주·
     보유 성 수·장수 수·병력·휴전/동맹/교전 배지. 누르면 가진 성이 펼쳐진다.
     ══════════════════════════════════════════════════════════════ */
  function factionRosterCount(fid) {
    const s = SK.state;
    if (!s) return 0;
    if (fid === PF()) return (s.heroes || []).filter((h) => !h.captured).length;
    /* AI 세력 — 자기 성에 실제로 앉아 있는 장수(genIds). 봉인된 땅은 세지 않는다 */
    let n = 0;
    SK.CITY_LIST.forEach((c) => {
      const cs = s.cities[c.id];
      if (!cs || cs.owner !== fid) return;
      if (SK.isSealed && SK.isSealed(c.id)) return;
      n += (cs.genIds || []).length;
    });
    return n;
  }
  SK.factionRosterCount = factionRosterCount;

  function factionListRows() {
    const s = SK.state;
    if (!s) return [];
    const me = PF();
    return Object.keys(s.factions || {}).filter((fid) => fid !== 'neutral').map((fid) => {
      const f = SK.factionInfo(fid);
      /* v6.21 — 봉인된 땅은 세력일람에도 드러내지 않는다 (보스는 봉인 해제 때 등장) */
      const cities = SK.CITY_LIST.filter((c) => s.cities[c.id] && s.cities[c.id].owner === fid
        && !(SK.isSealed && SK.isSealed(c.id)));
      if (!cities.length) return null;          // 멸망했거나 아직 안개 속인 세력은 뺐다
      const left = (s.truce && s.truce[fid]) ? Math.max(0, s.truce[fid] - s.turn) : 0;
      const kind = (s.pacts && s.pacts[fid]) ? s.pacts[fid].kind : null;
      return {
        fid: fid, f: f, cities: cities, n: cities.length,
        gens: factionRosterCount(fid),
        troops: cities.reduce((a, c) => a + (s.cities[c.id].troops || 0), 0),
        status: fid === me ? 'me' : (left > 0 ? (kind === 'pact' ? 'pact' : 'truce') : 'war'),
        left: left,
      };
    }).filter(Boolean).sort((a, b) => (b.n - a.n) || (b.gens - a.gens) || (a.f.name < b.f.name ? -1 : 1));
  }

  function factionBadgeOf(r) {
    if (r.status === 'me') return '<span class="dp-badge fl-me">내 세력</span>';
    if (r.status === 'pact') return `<span class="dp-badge dp-pact">동맹 ${r.left}개월</span>`;
    if (r.status === 'truce') return `<span class="dp-badge dp-truce">휴전 ${r.left}개월</span>`;
    return '<span class="dp-badge dp-war">교전</span>';
  }

  /* v5.75 — AI끼리의 동맹·휴전(s.aiPacts)을 세력일람에 드러낸다.
     형식: s.aiPacts = { "a|b": { type:'ally'|'truce', until: 턴 } } */
  function aiPactCountsOf(fid, s) {
    s = s || SK.state;
    const now = (s && s.turn) || 0;
    let ally = 0, truce = 0;
    Object.keys((s && s.aiPacts) || {}).forEach((k) => {
      const p = s.aiPacts[k] || {};
      if (p.until != null && p.until <= now) return;
      const pair = k.split('|');
      if (pair[0] !== fid && pair[1] !== fid) return;
      if (p.type === 'ally') ally += 1; else truce += 1;
    });
    return { ally: ally, truce: truce };
  }
  SK.aiPactCountsOf = aiPactCountsOf;
  function aiPactsTotal(s) {
    s = s || SK.state;
    const now = (s && s.turn) || 0;
    let ally = 0, truce = 0;
    Object.keys((s && s.aiPacts) || {}).forEach((k) => {
      const p = s.aiPacts[k] || {};
      if (p.until != null && p.until <= now) return;
      if (p.type === 'ally') ally += 1; else truce += 1;
    });
    return { ally: ally, truce: truce, total: ally + truce };
  }
  SK.aiPactsTotal = aiPactsTotal;
  function aiPactBadgesOf(fid) {
    const c = aiPactCountsOf(fid);
    return `${c.ally ? `<span class="dp-badge dp-ai-ally">🤝 동맹 ${c.ally}</span>` : ''}${c.truce ? `<span class="dp-badge dp-ai-truce">🕊 휴전 ${c.truce}</span>` : ''}`;
  }

  function openFactionList() {
    const s = SK.state;
    if (!s) return;
    const rows = factionListRows();
    if (!rows.length) { SK.toast('아직 세력이 없습니다.'); return; }
    const totalCities = rows.reduce((a, r) => a + r.n, 0) || 1;
    const mine = rows.find((r) => r.status === 'me') || null;
    const others = rows.filter((r) => r.status !== 'me');
    const pactN = rows.filter((r) => r.status === 'pact' || r.status === 'truce').length;
    const rowOf = (r) => {
      const pct = Math.max(2, Math.round(r.n / totalCities * 100));
      return `<div class="fl-row${r.status === 'me' ? ' mine' : ''}" data-fid="${r.fid}" role="button" tabindex="0">
        <span class="fl-flag" style="background:${r.f.color || '#8b8677'}">${SK.markOf(r.f)}</span>
        <span class="fl-main">
          <span class="fl-l1"><b class="fl-name">${r.f.name}</b>${factionBadgeOf(r)}${r.status === 'me' ? '' : aiPactBadgesOf(r.fid)}</span>
          <span class="fl-l2">군주 ${r.f.lord || '재야'} · 성 <b>${r.n}</b> · 장수 <b>${r.gens}</b></span>
          <i class="fl-bar"><em style="width:${pct}%;background:${r.f.color || '#8b8677'}"></em></i>
        </span>
        <span class="fl-go">▾</span>
      </div>
      <div class="fl-detail" hidden>
        <span class="fl-cities">${r.cities.map((c) => c.name).join(' · ')}</span><em>병력 ${fmt(r.troops)}</em>
        ${factionHeroChips(r)}
      </div>`;
    };
    const body = `
      <p class="talent-note">세력을 가진 곳 <b>${rows.length}곳</b> 가운데 휴전·동맹 <b>${pactN}</b> · 교전 <b>${rows.length - pactN - (mine ? 1 : 0)}</b>${(() => { const ap = aiPactsTotal(s); return ap.total ? ` · AI끼리 동맹 <b>${ap.ally}</b>·휴전 <b>${ap.truce}</b>` : ''; })()}. 막대는 세력이 가진 <b>${totalCities}성</b> 중 비중입니다. 줄을 누르면 가진 성이 펼쳐집니다.</p>
      ${(() => {
        const ap = aiPactsTotal(s);
        if (!ap.total) return '';
        const list = SK.listAiPacts(s).filter((p) => p.left > 0);
        return `<div class="fa-pact-strip"><b>🤝 AI끼리 조약 ${ap.total}건</b><span>${list.slice(0, 6).map((p) => p.text).join(' · ')}${list.length > 6 ? ' 외' : ''}</span></div>`;
      })()}
      ${mine ? rowOf(mine) : ''}
      <div class="dp-grp"><span>다른 세력</span><em>${others.length}</em><i>성 수가 많은 순</i></div>
      <div class="fl-list">${others.map(rowOf).join('')}</div>`;
    const m = SK.modal({
      kicker: '천하 정세', title: '세력일람', wide: true, body: body,
      actions: [
        { label: '⚑ 총도독(군단)', onClick: () => setTimeout(() => SK.openCorpsPanel(), 80) },
        { label: '닫기', primary: true },
      ],
    });
    m.el.querySelectorAll('.fl-row').forEach((el) => {
      el.onclick = () => {
        const d = el.nextElementSibling;
        if (!d || !d.classList.contains('fl-detail')) return;
        d.hidden = !d.hidden;
        el.classList.toggle('open', !d.hidden);
        SK.sfx.play('ui');
      };
    });
    /* v5.72 — 소속 장수 이름을 누르면 그 장수의 상세 창이 세력일람 위로 뜬다 */
    m.el.querySelectorAll('.fh-badge').forEach((b) => {
      b.onclick = (ev) => {
        if (ev && ev.stopPropagation) ev.stopPropagation();
        SK.sfx.play('ui');
        SK.openFactionHero(b.dataset.fid, b.dataset.hero, b.dataset.city);
      };
    });
  }
  SK.openFactionList = openFactionList;

  /* ══════════════════════════════════════════════════════════════
     v5.72 — 세력일람 펼침 영역의 『소속 장수』
     · 내 세력: 성에 있는 아군 장수(s.heroes, 초상·레벨·충성까지 있는 실제 장수)
     · 다른 세력: 그 세력 성에 주둔한 적장(s.cities[].genIds → SK.GEN_BY_ID)
     · 이름을 누르면 장수 보기 — 내 장수는 기존 상세창, 적장은 읽기 전용 상세창
     ══════════════════════════════════════════════════════════════ */
  const TIER_ORDER = { S: 0, A: 1, B: 2, C: 3 };
  function factionHeroChips(r) {
    const s = SK.state;
    if (!s) return '';
    const rows = [];
    if (r.fid === PF()) {
      (s.heroes || []).forEach((h) => {
        if (h.captured) return;
        const cs = s.cities[h.city];
        if (!cs || cs.owner !== r.fid) return;
        rows.push({ id: h.uid, city: h.city, name: h.name, lv: h.lv || 1, tier: h.tier || '' });
      });
    } else {
      r.cities.forEach((c) => {
        const cs = s.cities[c.id];
        (cs.genIds || []).forEach((gid) => {
          const g = SK.GEN_BY_ID[gid];
          if (!g) return;
          const lv = (cs.genLv && Number(cs.genLv[gid])) || SK.genLv(g);
          rows.push({ id: gid, city: c.id, name: g.name, lv: lv, tier: g.tier || '' });
        });
      });
    }
    if (!rows.length) {
      return `<div class="fh-wrap"><div class="fh-title">소속 장수</div><div class="fh-empty">거느린 장수가 없습니다</div></div>`;
    }
    rows.sort((a, b) => (TIER_ORDER[a.tier] ?? 4) - (TIER_ORDER[b.tier] ?? 4) || b.lv - a.lv || (a.name < b.name ? -1 : 1));
    const chips = rows.map((h) => `<button type="button" class="fh-badge${h.tier ? ' t' + h.tier : ''}" data-fid="${r.fid}" data-hero="${h.id}" data-city="${h.city}" title="${h.name} 장수 보기가 열립니다">${h.name}<i>${h.lv}</i></button>`).join('');
    return `<div class="fh-wrap"><div class="fh-title">소속 장수 <small>${rows.length}명</small><em>이름을 누르면 장수 보기</em></div>
      <div class="fh-list">${chips}</div></div>`;
  }
  SK.factionHeroChips = factionHeroChips;

  /* 다른 세력 장수 — 내 장수처럼 초상·등급·능력치·특기를 보여 주는 읽기 전용 창 */
  function openFactionHero(fid, id, cityId) {
    const s = SK.state;
    if (!s) return;
    if (fid === PF()) {
      const own = (s.heroes || []).find((x) => x.uid === id);
      if (own) { showHeroInfo(own.uid, { noBack: true }); return; }
    }
    const g = SK.GEN_BY_ID[id] || (s.heroes || []).find((x) => x.uid === id);
    if (!g) { SK.toast('장수 정보를 찾을 수 없습니다.'); return; }
    const f = SK.factionInfo(fid);
    const cs = cityId ? s.cities[cityId] : null;
    const cityName = cityId && CITY[cityId] ? CITY[cityId].name : '';
    const lv = (cs && cs.genLv && Number(cs.genLv[id])) || SK.genLv(g);
    const cls = SK.genClass(g);
    const C = SK.CLASSES[cls] || {};
    const loy = (s.genLoyal && s.genLoyal[id]) || (g.tier === 'S' ? 92 : g.tier === 'A' ? 82 : g.tier === 'B' ? 72 : 62);
    const ps = SK.PASSIVES && SK.PASSIVES[g.name];
    const attrs = [
      { k: '통솔', v: g.leadership }, { k: '무력', v: g.war }, { k: '지력', v: g.intel },
      { k: '정치', v: g.politics }, { k: '매력', v: g.charm },
    ].map((a) => `<div><span>${a.k}</span><b>${Number(a.v) || 0}</b></div>`).join('');
    const mm = SK.modal({
      kicker: `${f.name}${cityName ? ' · ' + cityName + ' 주둔' : ''}`,
      title: `${g.name}<em class="hi-lv">Lv.${lv}</em><em class="fh-tier t${g.tier || 'C'}">${g.tier || 'C'}급</em>`,
      body: `<div class="hero-info">
        <div class="hi-portrait tf ${SK.tcls(g)}"><img src="${SK.ptSrc(SK.genPortrait(g))}" alt=""></div>
        <div class="hi-body">
          <p class="hi-cls">${SK.classTitle(cls, lv)} · ${C.role || '장수'}</p>
          <div class="hi-attrs five">${attrs}</div>
          <p class="hi-merit">충성 <b>${loy}</b>${g.birthYear ? ` · ${SK.ageOf(g)}세` : ''}${cityName ? ` · ${cityName} 주둔` : ''}</p>
          ${ps ? `<div class="hi-passive"><span>고유 특기 <i class="gp-tier t${g.tier || ps.tier || 'C'}">${g.tier || ps.tier || 'C'}급</i></span><b>${ps.title}</b><p>${ps.effect}</p>${ps.applied ? `<p class="hi-passive-applied">${ps.applied}</p>` : ''}</div>` : ''}
          ${ultBoxHTML(g.name, g.tier)}
          <p class="hi-desc">${C.desc || ''}</p>
          <p class="hi-quote">“${SK.quoteOf(g.name, 'deploy') || '필승을 기원한다.'}”</p>
        </div>
      </div>
      <p class="fh-note">다른 세력의 장수입니다 — 능력치·특기만 볼 수 있습니다.</p>`,
      actions: [{ label: '닫기', primary: true }],
    });
    /* 세력일람 창 위로 — 같은 #modal-root 안에서 이 층이 더 높게 쌓인다 */
    try { mm.el.style.zIndex = String(4 + (SK.modalStack ? SK.modalStack.length : 1)); } catch (e) { /* ignore */ }
  }
  SK.openFactionHero = openFactionHero;

  function openPeaceTerms(cityId, fid) {
    const s = SK.state;
    /* v6.21 — 봉인 중인 보스 세력과는 사자를 주고받을 수 없다 */
    if (SK.sealedBossDormant && SK.sealedBossDormant(s) === fid) {
      SK.sfx.play('deny');
      SK.toast('봉인된 땅의 세력과는 아직 사자를 주고받을 수 없습니다.');
      return;
    }
    const f = SK.factionInfo(fid);
    const left = (s.truce && s.truce[fid]) ? Math.max(0, s.truce[fid] - s.turn) : 0;
    const kindNow = (s.pacts && s.pacts[fid]) ? s.pacts[fid].kind : null;
    /* v5.61 — 사자와 성사 확률을 청하기 전에 보여 준다 */
    const actor = previewActor(cityId);
    if (!actor) { SK.sfx.play('deny'); SK.toast('이번 달 사자로 나설 대기 장수가 없습니다. [다음 달]로 넘어가세요.'); return; }
    /* v5.87b — 친화도 문턱: 휴전 40 · 동맹 65 */
    const aff = affinityOf(fid);
    const needOf = (k) => (k === 'pact' ? AFF.ALLY_MIN : AFF.TRUCE_MIN);
    const rows = Object.keys(PEACE_TERMS).map((k) => {
      const t = PEACE_TERMS[k];
      const need = needOf(k);
      const affOk = aff >= need;
      return `<button class="grp-row${affOk ? '' : ' locked'}" data-t="${k}"${affOk ? '' : ' disabled style="opacity:0.62;"'}>
        <div><b>${t.label} — ${t.months}개월</b><span>${affOk ? `${t.desc} · 금 ${t.gold} · 예상 성사 ${pctOf(peaceChance(actor, t))} · 만료 ${monthLabelAfter(t.months)}` : `친화도 ${need} 이상 필요 (지금 ${aff}) — [친화도 외교]에서 증정·교환으로 올리세요`}</span></div>
        <span class="grp-go">${affOk ? '▸' : '🔒'}</span></button>`;
    }).join('');
    const m = SK.modal({
      kicker: `${f.name} ${left ? `· ${left}개월 남음` : ''}`, title: '무엇을 청할까',
      body: `<div class="aff-mini"><span>친화도 <b>${aff}</b> / 100 · ${affinityLabel(aff)}</span><i class="aff-mini-bar"><em style="width:${aff}%"></em></i>
          <span class="aff-mini-need">휴전 ${AFF.TRUCE_MIN}+ · 동맹 ${AFF.ALLY_MIN}+</span></div>
        <p class="talent-note">${actorLine(actor, 'cha')} — 매력이 높으면 성사가 쉽습니다. 기간이 끝나면 다시 적이 됩니다. 동맹은 사신 값이 비싸지만 두 배로 깁니다.${left ? `<br><b>지금 ${kindNow === 'pact' ? '동맹' : '휴전'} 중 — ${left}개월 남았습니다.</b> 다시 청하면 남은 기간을 갱신합니다.` : ''}</p><div class="grp-list">${rows}</div>`,
      wide: true, actions: [{ label: '취소' }],
    });
    m.el.querySelectorAll('[data-t]').forEach((b) => {
      b.onclick = () => {
        const term = PEACE_TERMS[b.dataset.t];
        if (s.gold < term.gold) { SK.sfx.play('deny'); SK.toast(`금이 부족합니다. (필요 금 ${term.gold})`); return; }
        const p = peaceChance(actor, term);
        const untilLabel = monthLabelAfter(term.months);
        const wasLeft = (s.truce && s.truce[fid]) ? Math.max(0, s.truce[fid] - s.turn) : 0;
        s.gold -= term.gold;
        consumeDispatch(cityId, actor);
        const ok = Math.random() < p;
        s.truce = s.truce || {};
        s.pacts = s.pacts || {};
        if (ok) {
          s.truce[fid] = s.turn + term.months;
          s.pacts[fid] = { kind: term.key, until: s.turn + term.months };
          /* v5.87b — 성사하면 친화도가 그 조약 수준까지 오른다 (동맹 80 · 휴전 55) */
          setAffinity(fid, Math.max(affinityOf(fid), term.key === 'pact' ? 80 : 55));
          fameAdd('diplomacy', { fid, kind: term.key });
        }
        SK.save(); SK.refreshHud(); m.close(); SK.openCity(cityId);
        SK.sfx.play(ok ? 'ui' : 'deny');
        const stillLeft = ok ? term.months : ((s.truce && s.truce[fid]) ? Math.max(0, s.truce[fid] - s.turn) : 0);
        SK.modal({
          kicker: '외교', title: ok ? `${SK.josa(term.label, 'i')} 성립했습니다` : '사자가 빈손으로 돌아왔습니다',
          body: `<div class="scheme-result">
            <p class="sr-head">${actorLine(actor, 'cha')} · 대상 ${f.name} · 예상 성사 ${pctOf(p)}</p>
            <div class="sr-rows">
              ${ok
                ? `<div><span>${term.label} 기간</span><b>${wasLeft ? `잔여 ${wasLeft}개월` : '없음'}</b><i>→</i><strong>${term.months}개월</strong><em class="up">${untilLabel}까지</em></div>`
                : (stillLeft ? `<div><span>${term.label} 기간</span><b>잔여 ${stillLeft}개월</b><em class="flat">그대로</em></div>` : '')}
            </div>
            <p class="sr-note">${ok
              ? `${josa(f.name, 'gwa')} ${term.months}개월 ${josa(term.label, 'eul')} 맺었습니다 — <b>${untilLabel}까지</b> 상대는 먼저 치지 않습니다. 금 −${term.gold}`
              : `${josa(f.name, 'i')} 사자 ${actor.name}을 물리쳤습니다. 금 ${term.gold}과 이번 달 행동만 나갔습니다.${stillLeft ? ` 이미 ${(s.pacts && s.pacts[fid] && s.pacts[fid].kind === 'pact') ? '동맹' : '휴전'} 중이며 <b>${stillLeft}개월</b> 남아 있습니다.` : ''}`}</p>
          </div>`,
          actions: [{ label: '확인', primary: true }],
        });
      };
    });
  }

  /* 수송 — 아군 성 사이에 병력·군량·금과 장수를 옮긴다 (v5.7 장수 전출 포함) */
  function openTransport(cityId) {
    if (SK.corpsGuard && SK.corpsGuard(cityId)) return;
    SK.setPurse(cityId);
    const s = SK.state;
    const dests = SK.CITY_LIST.filter((c) => c.id !== cityId && s.cities[c.id].owner === PF());
    if (!dests.length) { SK.toast('수송할 다른 아군 성이 없습니다.'); return; }
    /* v5.36 — 보낼 성도 지도에서 고른다 (배지: 받을 수 있는 병력 자리) */
    const src = s.cities[cityId];
    const ids = [], chips = {};
    dests.forEach((c) => {
      const st = s.cities[c.id];
      const room = Math.max(0, cityCap(st) - (st.troops || 0));
      ids.push(c.id);
      chips[c.id] = `빈자리 ${shortNum(room)}`;
    });
    const ok = pickCityOnMap({
      kicker: `${CITY[cityId].name} 수송`,
      title: '어디로 보낼까',
      hint: `이 성의 병력 ${fmt(src.troops)} / ${fmt(cityCap(src))} · 금 ${fmt(s.gold)} · 군량 ${fmt(s.food)}. 내 성 중 하나를 누르면 병력·금·군량과 전출 장수를 정합니다.`,
      origin: cityId, ids, chips,
      block: '내 성으로만 수송할 수 있습니다.',
      onPick: (id) => openTransportAmount(cityId, id),
    });
    if (!ok) SK.toast('수송할 다른 아군 성이 없습니다.');
  }
  SK.openTransport = openTransport;
  SK.openTransportAmount = openTransportAmount;   // v5.59 — 검수에서 지도 선택 없이 바로 여는 훅
  function openTransportAmount(from, to) {
    if (SK.corpsGuard && SK.corpsGuard(from)) return;
    if (SK.corpsGuard && SK.corpsGuard(to)) return;
    SK.setPurse(from);
    const s = SK.state;
    const src = s.cities[from];
    const dst = s.cities[to];
    /* v5.40 — 수송 중시면 한 번에 실을 수 있는 병력 상한이 60% → 75% */
    const maxT = Math.max(0, Math.floor(src.troops * (policyOf(src) === 'supply' ? 0.75 : 0.6)));
    const maxG = Math.floor(s.gold * 0.5);
    const maxF = Math.floor(s.food * 0.5);
    const room = Math.max(0, cityCap(dst) - dst.troops);
    const heroPool = cityGens(from);
    const move = {};
    /* v5.11 — 호송 장수 1명을 직접 고른다 (통솔이 높으면 더 많이 실어 나른다) */
    const escortPool = dispatchPool(from);
    let escortUid = escortPool.length ? escortPool[0].uid : null;
    const maxTBase = maxT;
    const escortCap = () => {
      const h = s.heroes.find((x) => x.uid === escortUid);
      return Math.round(maxTBase * (h ? clamp(1 + ((h.tong || 60) - 60) * 0.006, 0.9, 1.25) : 0.85));
    };
    /* v5.59 — 병력·금·군량 세 줄 모두 **숫자 직접 입력 + 슬라이더**가 서로 즉시 맞물린다.
       · inputmode=numeric — 폰에서 숫자 키패드만 올라온다
       · 예전 병력 옆에 붙어 있던 −1/＋1 스피너 버튼은 없애고, 오른쪽에 ‘최대’ 한 칸만 남겼다
       · 값은 0 ~ 최대 가능치로 클램프된다 (병력은 받는 성의 빈자리·호송 장수 한도까지) */
    const tMaxNow = () => {
      const capE = escortUid ? escortCap() : maxT;
      return Math.max(0, Math.min(maxT, room, capE));
    };
    const maxOf = { t: () => tMaxNow(), g: () => maxG, f: () => maxF };
    let t = Math.min(tMaxNow(), 3000), g = Math.min(maxG, 600), f = Math.min(maxF, 1200);
    const getV = { t: () => t, g: () => g, f: () => f };
    const setV = { t: (v) => { t = v; }, g: (v) => { g = v; }, f: (v) => { f = v; } };
    const amtRow = (name, key, val, unit) => `<div class="tp-row" data-row="${key}">
        <div class="tp-head">
          <span class="tp-name">${name}</span>
          <button type="button" class="tp-max" data-fill="${key}">최대 ${fmt(maxOf[key]())}</button>
          <span class="tp-box"><input class="tp-num" id="tp-${key}n" type="number" inputmode="numeric" min="0" max="${maxOf[key]()}" step="1" value="${val}" autocomplete="off" enterkeyhint="done" aria-label="${name} 직접 입력"><em class="tp-unit">${unit}</em></span>
        </div>
        <input class="tp-range" id="tp-${key}" type="range" min="0" max="${maxOf[key]()}" step="1" value="${val}" aria-label="${name} 슬라이더">
      </div>`;
    const m = SK.modal({
      kicker: `${CITY[from].name} → ${CITY[to].name}`, title: '수송품을 정하세요',
      body: `<div class="transport tp2">
        ${amtRow('병력', 't', t, '명')}
        ${amtRow('금', 'g', g, '')}
        ${amtRow('군량', 'f', f, '')}
        <p class="talent-note">보내는 성 병력 ${fmt(src.troops)} / ${fmt(cityCap(src))} · 받는 성 병력 ${fmt(dst.troops)} / ${fmt(cityCap(dst))} — 남는 자리 <b>${fmt(room)}</b>.</p>
        <p class="talent-note tr-eta">길이 <b>${transitTurns(from, to)}칸</b>이라 <b>${transitTurns(from, to)}개월</b> 뒤에 도착합니다 — 실은 병력·금·군량은 지금 출발 성에서 빠지고, 도착한 달 정산에 받는 성으로 들어갑니다.</p>
      </div>
      <div class="deploy-section"><span>호송 장수</span><em>한 명을 고르십시오 — 통솔이 높으면 많이 실어 나릅니다</em></div>
      <div class="escort-row">${escortPool.length ? escortPool.map((h) => `<button class="ev-chip ${h.uid === escortUid ? 'on' : ''}" data-esc="${h.uid}">
        <img class="${SK.tcls(h)}" src="${SK.ptSrc(h.portrait)}" alt=""><b>${h.name}</b><em>통 ${h.tong}</em>${dutyLabelOf(from, h) ? '<i class="ev-duty">담당</i>' : ''}</button>`).join('') : '<em class="ev-none">이번 달 호송할 수 있는 장수가 없습니다 (병력·금·군량만 보냅니다)</em>'}</div>
      <div class="deploy-section"><span>장수 전출</span><em>함께 옮길 장수 (그달 행동은 쓰지 않습니다)</em></div>
      <div class="crew-list" id="tp-gens">${heroPool.map((h) => `<div class="crew-row">
          <img class="${SK.tcls(h)}" src="${SK.ptSrc(h.portrait)}" alt="">
          <div class="cw-main"><b>${h.name}</b><span>${SK.classTitle(h.cls, h.lv)} · Lv.${h.lv} · ${dutyOf(h, from)}${h.uid === src.governor ? ' · 태수' : ''}${h.uid === src.advisor ? ' · 군사' : ''}</span></div>
          <button class="onoff" data-mv="${h.uid}">이동</button>
        </div>`).join('') || '<p class="tr-empty">이 성에 전출할 장수가 없습니다.</p>'}</div>`,
      wide: true,
      actions: [{ label: '취소' }, { label: '수송 보내기', primary: true, onClick: () => {
        const movers = Object.keys(move).filter((uid) => move[uid]);
        const actor = s.heroes.find((x) => x.uid === escortUid && x.city === from) || null;
        const roomNow = Math.max(0, cityCap(dst) - dst.troops);
        const sendT = Math.min(t, roomNow);
        if (!sendT && !g && !f && !movers.length) { SK.sfx.play('deny'); SK.toast('보낼 것이 없습니다. 병력·금·군량을 정하거나 장수를 고르세요.'); return; }
        /* v5.88 — 누르자마자 도착하지 않는다. 길(육로·해로)을 따라 한 칸에 한 달 */
        const turns = transitTurns(from, to);
        src.troops = Math.max(0, src.troops - sendT);
        s.gold = Math.max(0, s.gold - g);
        s.food = Math.max(0, s.food - f);
        if (actor) { consumeDispatch(from, actor); SK.gainExp(actor, 18, 4); }
        movers.forEach((uid) => {
          const h = s.heroes.find((x) => x.uid === uid);
          if (!h) return;
          releaseDuty(from, uid);
          h.actedThisMonth = true;
        });
        if (src.governor && movers.indexOf(src.governor) >= 0) src.governor = null;
        if (src.advisor && movers.indexOf(src.advisor) >= 0) src.advisor = null;
        enforceLordGovernor(s);
        cityActorUid = null;
        transitPush(s, { kind: 'supply', from: from, to: to, left: turns, total: turns, troops: sendT, gold: g, food: f, heroes: movers.slice() });
        SK.save(); SK.refreshHud(); m.close(); SK.openCity(from);
        SK.sfx.play('drum');
        SK.toast(`${CITY[to].name}까지 ${turns}개월 — 수송대가 길을 떠났습니다 (병력 ${fmt(sendT)} · 금 ${fmt(g)} · 군량 ${fmt(f)}${movers.length ? ` · 장수 ${movers.length}명` : ''})`);
      } }],
    });
    m.el.querySelectorAll('[data-esc]').forEach((b) => {
      b.onclick = () => {
        escortUid = b.dataset.esc;
        m.el.querySelectorAll('[data-esc]').forEach((x) => x.classList.toggle('on', x === b));
        SK.sfx.play('ui');
        syncMaxT();
      };
    });
    m.el.querySelectorAll('[data-mv]').forEach((b) => {
      b.onclick = () => {
        const uid = b.dataset.mv;
        move[uid] = !move[uid];
        b.classList.toggle('on', !!move[uid]);
        b.textContent = move[uid] ? '같이 감' : '이동';
      };
    });
    /* ── v5.59 — 숫자 입력 ↔ 슬라이더 양방향 ────────────────────── */
    const q = (sel) => m.el.querySelector(sel);
    const els = {
      t: { rng: q('#tp-t'), num: q('#tp-tn') },
      g: { rng: q('#tp-g'), num: q('#tp-gn') },
      f: { rng: q('#tp-f'), num: q('#tp-fn') },
    };
    const clampVal = (k, raw) => Math.max(0, Math.min(maxOf[k](), Math.round(Number(raw) || 0)));
    /* src: 'num' = 숫자 칸에서 들어옴 · 'rng' = 슬라이더 · 'fill' = 최대 버튼 */
    const apply = (k, raw, src) => {
      const v = clampVal(k, raw);
      setV[k](v);
      const e = els[k];
      if (!e) return v;
      if (src !== 'num' && e.num) e.num.value = String(v);
      if (src !== 'rng' && e.rng) e.rng.value = String(v);
      return v;
    };
    const syncMaxT = () => {
      const mx = tMaxNow();
      if (els.t.rng) els.t.rng.max = String(mx);
      if (els.t.num) els.t.num.max = String(mx);
      const b = q('.tp-max[data-fill="t"]');
      if (b) b.textContent = `최대 ${fmt(mx)}`;
      if (t > mx) apply('t', mx, 'fill');
    };
    ['t', 'g', 'f'].forEach((k) => {
      const e = els[k];
      if (e.rng) e.rng.oninput = () => apply(k, e.rng.value, 'rng');
      if (!e.num) return;
      /* 숫자를 지우는 중(빈 칸)에 0을 덮어쓰지 않고 기다린다 — 포커스를 잃으면 현재 값으로 돌린다 */
      e.num.oninput = () => {
        const raw = String(e.num.value).trim();
        if (raw === '' || raw === '-') return;
        const v = apply(k, raw, 'num');
        if (String(v) !== raw) e.num.value = String(v);
      };
      e.num.onchange = () => {
        const raw = String(e.num.value).trim();
        if (raw === '' || raw === '-') return;   // 빈 칸은 blur 가 현재 값으로 되돌린다
        apply(k, raw, 'num');
      };
      e.num.onblur = () => { if (String(e.num.value).trim() === '' || e.num.value === '-') e.num.value = String(getV[k]()); };
    });
    m.el.querySelectorAll('.tp-max[data-fill]').forEach((b) => {
      b.onclick = () => { SK.sfx.play('ui'); apply(b.dataset.fill, maxOf[b.dataset.fill](), 'fill'); };
    });
  }

  /* ───────────── 명성과 관작 ───────────── */
  function openRank() {
    const s = SK.state;
    const rank = SK.rankFor(s.fame);
    const nx = SK.nextRank(s.fame);
    const pct = nx ? Math.min(100, Math.round((s.fame - rank.minRenown) / Math.max(1, nx.minRenown - rank.minRenown) * 100)) : 100;
    const list = (SK.RANKS || []).map((r) => {
      const on = r.title === rank.title;
      return `<div class="rank-row ${on ? 'on' : ''}"><span class="rr-lv">${r.level}</span>
        <b>${r.title}</b><span>명성 ${fmt(r.minRenown)}</span>
        <em>봉급 금 ${fmt(r.salaryGold || 0)} · 병력 +${fmt(r.maxTroopsBonus || 0)}</em></div>`;
    }).join('');
    SK.modal({
      kicker: '명성과 관작', title: `${rank.title} — 다음은 ${nx ? nx.title : '없음'}`,
      body: `<div class="rank-wrap">
        <div class="rank-progress"><i style="width:${pct}%"></i></div>
        <p class="rank-note">현재 명성 <b>${fmt(s.fame)}</b>${nx ? ` · ${nx.title}까지 <b>${fmt(Math.max(0, nx.minRenown - s.fame))}</b> 남았습니다` : ' · 최고 관작입니다'}</p>
        <p class="talent-note">명성은 달이 바뀔 때, 성을 함락할 때, 큰 인물을 등용할 때 오릅니다. 관작이 오르면 매달 받는 <b>군주 녹봉</b>과 거느릴 수 있는 병력이 늘어납니다.</p>
        <div class="rank-list">${list}</div>
      </div>`,
      wide: true, actions: [{ label: '닫기', primary: true }],
    });
  }
  SK.openRank = openRank;

  function pickActor(cityId) {
    const gens = cityGens(cityId);
    if (!gens.length) { SK.toast('이 성에 주둔한 장수가 없습니다. [인재]로 등용하세요.'); return null; }
    /* v5.7.1 — 건물 담당 장수도 일을 시킬 수 있다 (쓰면 그 건물 배속은 풀린다) */
    const ready = dispatchPool(cityId);
    if (!ready.length) {
      SK.sfx.play('deny');
      SK.toast('이번 달 내정 행동을 모두 마쳤습니다. [다음 달]로 넘어가세요.');
      return null;
    }
    const chosen = ready.find((g) => g.uid === cityActorUid) || ready[0];
    cityActorUid = chosen.uid;
    return chosen;
  }

  /* v5.65 — 주점에 보낼 사신의 기본값: 이 성에서 매력이 가장 높은 대기 장수.
     (예전에는 내정용 pickActor를 그대로 써서, 먼저 잡힌 매력 낮은 군주가
      사신 자리에 앉아 있었다 — 사용자 제보) */
  function pickTavernActor(cityId) {
    const gens = cityGens(cityId);
    if (!gens.length) { SK.toast('이 성에 주둔한 장수가 없습니다. [인재]로 등용하세요.'); return null; }
    const ready = dispatchPool(cityId);
    if (!ready.length) {
      SK.sfx.play('deny');
      SK.toast('이번 달 내정 행동을 모두 마쳤습니다. [다음 달]로 넘어가세요.');
      return null;
    }
    /* 건물 담당을 뺏지 않게 '대기' 장수를 먼저, 그 안에서 매력 순 */
    const chosen = ready.slice().sort((a, b) => ((dutyLabelOf(cityId, a) ? 1 : 0) - (dutyLabelOf(cityId, b) ? 1 : 0))
      || ((b.cha || 60) - (a.cha || 60)) || ((b.ji || 60) - (a.ji || 60)))[0];
    cityActorUid = chosen.uid;
    return chosen;
  }

  /* ── 도시 개발도 · 인구 · 등급 ── */
  const LV_TEXT = ['', '초라한 성', '자라나는 성', '번성하는 성', '큰 성', '천하의 명성'];
  /* ── v5.8 물음표 도움말 — 민심·치안·훈련도·대수확·세율 옆의 ? 버튼 ── */
  const HELP_TIPS = {
    loyal: { t: '민심', lines: ['백성이 다스림을 따르는 마음입니다. 세수와 인구가 민심을 따라 오르내립니다.', '40 아래로 떨어지면 소란이 나 병력이 줄고, 70을 넘으면 세수 15%가 붙습니다. [관아 → 백성 위로]로 올립니다.', '<b>치안과 함께 60을 넘으면 인구가 더 빨라지고, 둘 다 90이면 인구 증가가 최대 1.7배</b>까지 붙습니다.'] },
    order: { t: '치안', lines: ['성안이 얼마나 안전한지입니다. 동시에 <b>적의 계략(첩보·이간·유언비어)을 막는 힘</b>입니다 — 50부터 오르기 시작해 100이면 +25%. 성벽 방어와 합쳐 <b>최대 80%</b>까지만 막히고, 100% 차단은 없습니다.', '40 아래면 계략 방어가 <b>0%</b>가 되고 <b>도적</b>이 들어 금·병력이 새어 나갑니다. 순찰소에 장수를 배속하면 달마다 오르고, 배속이 없으면 조금씩 풀립니다.', '<b>민심과 함께 60을 넘으면 인구가 빨리 늘고, 둘 다 90이면 최대 1.7배</b> — 다스림이 고를수록 사람이 모입니다.', '<b>시설 상한</b> — 치안은 <b>순찰소 Lv</b>이 정합니다: Lv.1 <b>65</b> · Lv.2 <b>78</b> · Lv.3 <b>90</b> · Lv.4~5 <b>100</b> (성벽처럼 조금 넉넉하게 잡았습니다). 순찰소가 없는 성(소도시·관문 등)은 Lv.1(65)로 보며, 상한에 닿으면 <b>[시설 관리]에서 순찰소를 건설</b>하고 필요하면 증축해야 더 오릅니다.'] },
    wall: { t: '성벽 · 계략 방어', lines: ['성을 지키는 높이(방어도)이자, 적의 첩보·이간·유언비어를 걸러 내는 그물입니다.', '성벽 Lv과 담당 통솔이 높을수록 더 막습니다(최대 55%). 여기에 <b>치안이 최대 +25%</b>, <b>관아 머리의 지력이 최대 +6%</b>를 더하지만, 모두 합쳐도 <b>80%까지</b>입니다 — 아무리 높여도 적 계략이 20%는 통합니다.', '<b>시설 상한</b> — 성벽 수치는 <b>성벽 Lv</b>이 정합니다: Lv.1 <b>75</b> · Lv.2 <b>85</b> · Lv.3 <b>92</b> · Lv.4~5 <b>100</b> (성벽은 농원·시장·순찰소보다 상한이 조금 높습니다 — Lv.1 75부터). 이미 상한보다 높게 시작한 성(장안·낙양·성도 등)은 수치를 깎지 않고 그대로 두며, 성벽이 없는 성은 <b>[시설 관리]에서 성벽을 건설</b>하고(그래도 모자라면 Lv.2까지 증축) 더 보수할 수 있습니다.'] },
    train: { t: '훈련도', lines: [
      '이 성 병사들의 숙련도입니다. <b>전장에서는 50이 기준(100%)</b>이고, 50을 중심으로 <b>연속 비례</b>해서 공·방이 오르내립니다. <b>100 → 공·방 +12% · 치명 +4%p</b>, 75 → +6%, 50 → 0%, 25 → −5%, 0 → −10%.',
      '<b>[병영 → 훈련]</b> 또는 연병장으로 올립니다. 출진할 때 이 수치가 부대 훈련도로 그대로 넘어갑니다.',
      '<b>징병하면 훈련도가 내려갑니다.</b> 새로 뽑은 신병은 훈련도 <b>25</b>이라, 기존 수비병과 병력 비례로 섮입니다 — 예: 훈련도 80에 3,000명이 있는 성에서 1,200명을 뽑으면 <b>80 → 64</b>. 뽑은 뒤에는 [훈련]으로 다시 올리세요. (태수 자동 내정도 훈련도가 72 밑으로 떨어지면 훈련을 먼저 합니다)',
    ] },
    harvest: { t: '10월 대수확', lines: ['한 해 군량은 10월에 한 번에 들어옵니다. 농업도·민심·농원 Lv가 많을수록 많이 걷습니다.', '그 전까지는 <b>농원 증축(시설 관리)</b>·[탐색]·[군량 상인]으로 버티고, 병력 유지비는 매달 나갑니다.'] },
    tax: { t: '세율', lines: ['세금을 많이 걷으면 금은 빨리 모이지만 민심이 달마다 떨어집니다.', '낮게 두면 당장 금은 줄어도 민심이 올라 다음 달 세수와 인구가 늘어납니다.'] },
    pop: { t: '인구', lines: ['인구가 많을수록 <b>최대 병력 상한(인구의 17%)</b>과 <b>월 세수</b>가 커집니다.', '민심이 높으면 매달 인구가 빨리 늘고, 전쟁·기근·낮은 민심이면 줄어듭니다.', '<b>민심·치안이 함께 60을 넘는 순간부터 인구 증가가 비례해 붙고, 둘 다 90 이상이면 최대 1.7배(＋70%)</b>까지 빨라집니다. 인구 상한은 성 등급이 정합니다.', '<b>주둔병이 최대 병력까지 가득 차면</b> 징병은 멈추지만, 그동안 <b>인구가 ×1.35~×1.50으로 더 빨리</b> 늘어나 상한이 올라갑니다(병영 Lv.5 ×1.50 · 병영이 없으면 ×1.35). 민심·치안 가속과 함께 적용됩니다.'] },
    agri: { t: '농업', lines: ['<b>10월 대수확 때 들어오는 군량(쌀) 양</b>을 키웁니다.', '<b>시설 관리 → 농원 증축</b>이나 [농원] 담당 배속, 장수 내정(개간)으로 올립니다.', '<b>시설 상한</b> — 농업은 <b>농원 Lv</b>이 정합니다: Lv.1 <b>60</b> · Lv.2 <b>75</b> · Lv.3 <b>90</b> · Lv.4~5 <b>100</b>. 상한에 닿으면 개간이 막히니 농원을 증축하세요(농원이 없는 성은 Lv.1인 60 — [시설 관리]에서 먼저 건설).'] },
    comm: { t: '상업', lines: ['<b>매달 들어오는 금(세금) 수입</b>을 키웁니다.', '[상업 진흥]이나 [시장] 담당 배속으로 올립니다.', '<b>시설 상한</b> — 상업은 <b>시장 Lv</b>이 정합니다: Lv.1 <b>60</b> · Lv.2 <b>75</b> · Lv.3 <b>90</b> · Lv.4~5 <b>100</b>. 상한에 닿으면 상업 명령이 막히니 시장을 증축하세요(시장이 없는 성은 [시설 관리]에서 먼저 건설).'] },
    office: { t: '관아 — 성의 본부', lines: [
      '관아는 <b>시설 칸(6/8/10)을 쓰지 않는 성의 본부 건물</b>입니다. 본성은 <b>군주</b>가, 지성은 임명한 <b>태수</b>가 자동으로 관아 머리에 앉습니다(태수가 없으면 [태수 임명]으로 배속).',
      '머리 자리에 앉았다고 그 달 행동을 잠그지는 않습니다 — 군주·태수는 내정도 출진도 그대로 할 수 있습니다.',
      '<b>수도(본성) 자동 내정</b> — 기본은 꺼짐입니다. 관아의 <b>[수도 자동 내정]</b>을 켜면 달이 바뀔 때 수도도 태수 자동 내정과 같은 규칙(증축 → 방침별 징병·훈련·개간)으로 내정합니다. 성이 많아진 중후반에 손이 덜 힘듭니다.',
      '능력치마다 <b>소폭 가산점</b>이 붙습니다(40 이하 0%, 90에서 상한): <b>정치 → 생산</b>(금 수입·농원 수확·병영 징병, 최대 +8%) · <b>통솔 → 징병·훈련</b>(최대 +6%) · <b>무력 → 순찰·치안</b>(매달 치안·도적 억제, 최대 +6%) · <b>지력 → 계략</b>(적 계략 방어·우리 첩보 성공, 최대 +6%) · <b>매력 → 탐색·등용</b>(최대 +6%).',
      '가산점은 성벽·치안과 합처도 <b>계략 방어 80% 상한</b>을 넘지 못합니다 — 밸런스가 무너지지 않도록 최대치를 작게 잡았습니다.',
    ] },
  };
  function helpDot(key) {
    return `<button class="help-dot" data-help="${key}" aria-label="설명 보기">?</button>`;
  }
  function showHelpTip(key) {
    const tip = HELP_TIPS[key];
    if (!tip) return;
    SK.modal({
      kicker: '쉬운 설명', title: tip.t,
      body: `<div class="help-tip">${tip.lines.map((l) => `<p>${l}</p>`).join('')}</div>`,
      actions: [{ label: '알겠습니다', primary: true }],
    });
  }
  document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest ? e.target.closest('[data-help]') : null;
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    showHelpTip(b.dataset.help);
  });

  /* ══════════════════════════════════════════════════════════════
     v5.9 — 부상병(wounded)
     · 공격전·수성전에서 잃은 아군 병력의 35~50%가 전사 대신 부상병으로 남는다
       (병영 Lv.1마다 +3%p, 아무 병영이 없으면 35%)
     · 달이 바뀌면 부상병의 35%(최소 200명)가 주둔병으로 돌아온다
     · 병영에서 금으로 바로 치료할 수도 있다 ([부상병 치료])
     ══════════════════════════════════════════════════════════════ */
  const WOUND = {
    base: 0.35, perBarracks: 0.03, max: 0.50,
    healMonth: 0.35, healMin: 200, capRatio: 0.5, cost: 0.45,
  };
  SK.WOUND = WOUND;
  function barracksLv(cityId) {
    const cs = SK.state && SK.state.cities[cityId];
    const sl = cs && (cs.slots || []).find((x) => x.key === 'barracks');
    return sl ? (sl.lv || 1) : 0;
  }
  SK.barracksLv = barracksLv;
  function woundedRatio(cityId) {
    const blv = barracksLv(cityId);
    return Math.min(WOUND.max, WOUND.base + (blv ? (blv - 1) * WOUND.perBarracks : 0));
  }
  SK.woundedRatio = woundedRatio;
  function woundedCap(cityId) {
    const cs = SK.state && SK.state.cities[cityId];
    return cs ? Math.round(cityCap(cs) * WOUND.capRatio) : 0;
  }
  SK.woundedCap = woundedCap;
  /* 전투 손실 일부를 그 성의 부상병으로 돌린다 (돌려준 실제 인원) */
  SK.addWounded = function (cityId, lost, opts) {
    const s = SK.state;
    const cs = s && s.cities && s.cities[cityId];
    const lostN = Math.max(0, Math.round(lost || 0));
    if (!cs || !lostN) return 0;
    const ratio = opts && opts.ratio != null ? opts.ratio : woundedRatio(cityId);
    const cap = woundedCap(cityId);
    const room = Math.max(0, cap - Math.round(cs.wounded || 0));
    const add = Math.min(room, Math.round(lostN * ratio));
    if (add > 0) cs.wounded = Math.round(cs.wounded || 0) + add;
    return add;
  };
  /* 부상병 치료 비용 — 1명당 금 0.45 (v5.81 — 모야·야전치료 특기가 있는 성은 할인) */
  SK.healCostOf = function (n, cityId) {
    const cut = cityId ? cityAdminPct(cityId, 'healCost') : 0;
    return Math.max(1, Math.ceil(Math.max(0, n) * WOUND.cost * (1 - cut)));
  };
  /* 금을 내고 치료 — 주둔병 상한까지 돌아온다 (돌려준 인원) */
  SK.tendWounded = function (cityId, opts) {
    SK.setPurse(cityId);
    const s = SK.state;
    const cs = s && s.cities && s.cities[cityId];
    if (!cs) return 0;
    const n = Math.round(cs.wounded || 0);
    if (!n) return 0;
    const cap = cityCap(cs);
    const room = Math.max(0, cap - Math.round(cs.troops || 0));
    const can = Math.min(n, room);
    if (can <= 0) { if (!(opts && opts.silent)) SK.toast('주둔병이 이미 최대입니다 — 자리가 날 때까지 회복을 기다리세요.'); return 0; }
    const payN = can;
    const cost = SK.healCostOf(payN, cityId);
    if (Math.floor(s.gold) < cost) { if (!(opts && opts.silent)) SK.toast(`금이 모자랍니다 — 치료에 금 ${fmt(cost)}이 필요합니다.`); return 0; }
    s.gold -= cost;
    cs.wounded = Math.max(0, n - payN);
    cs.troops = Math.min(cap, Math.round(cs.troops || 0) + can);
    SK.save();
    SK.refreshHud();
    if (document.querySelector('#screen-city.active')) SK.openCity(cityId);
    SK.toast(`부상병 ${fmt(can)}명을 치료했습니다 — 금 −${fmt(cost)}`);
    SK.sfx.play('coin');
    return can;
  };
  function openHealWounded(cityId) {
    const s = SK.state;
    const cs = s.cities[cityId];
    const c = CITY[cityId];
    const n = Math.round(cs.wounded || 0);
    if (!n) { SK.toast('치료할 부상병이 없습니다.'); return; }
    const cap = cityCap(cs);
    const room = Math.max(0, cap - Math.round(cs.troops || 0));
    const can = Math.min(n, room);
    const cost = SK.healCostOf(can, cityId);
    const m = SK.modal({
      kicker: `${c.name} · 병영`, title: `부상병 ${fmt(n)}명`,
      body: `<div class="wound-card">
        <div class="wc-num"><svg class="wc-ic" viewBox="0 0 24 24" aria-hidden="true"><use href="#ic-wound"></use></svg><b>${fmt(n)}</b><span>회복중</span></div>
        <p>전투에서 다친 병사들입니다. 달이 바뀌면 <b>${fmt(Math.max(Math.round(n * WOUND.healMonth), Math.min(n, WOUND.healMin)))}명</b>이 저절로 돌아오고, 지금 금을 내면 한 번에 치료합니다.</p>
        <div class="wc-rows">
          <div><span>지금 치료</span><b>${fmt(can)}명</b></div>
          <div><span>필요한 금</span><b class="${s.gold >= cost ? '' : 'minus'}">${fmt(cost)}</b></div>
          <div><span>금고</span><b>${fmt(s.gold)}</b></div>
          <div><span>주둔 자리</span><b>${fmt(room)}명</b></div>
        </div>
        ${can < n ? '<p class="talent-note">주둔병이 최대치에 가까워 지금은 일부만 돌아올 수 있습니다.</p>' : ''}
      </div>`,
      actions: [
        { label: '나중에' },
        { label: can ? `금 ${fmt(cost)}로 치료` : '치료 불가', primary: !!can, onClick: () => { if (can) { m.close(); SK.tendWounded(cityId); } } },
      ],
    });
  }
  SK.openHealWounded = openHealWounded;

  /* v5.9 시안 A — 내정 탭: 2열 막대 카드(+ 하단 요약은 #city-info) */
  function devCard(o) {
    const delta = o.delta ? `<em class="dc-delta ${o.delta.charAt(0) === '+' ? 'up' : 'down'}">${o.delta}</em>` : '';
    /* v6.14b — 시설 상한을 값 오른쪽에 '/60'으로 붙이고, 상한에 닿으면 색으로 알린다 */
    const cap = o.cap ? `<i class="dc-cap${o.capped ? ' on' : ''}" title="${o.capped ? `시설 상한(${o.cap})에 닿았습니다 — 시설을 증축해야 더 오릅니다` : `시설 상한 ${o.cap}`}">/${o.cap}</i>` : '';
    return `<div class="dev-card${o.warn ? ' warn' : ''}">
      <svg class="dc-ic" viewBox="0 0 24 24" aria-hidden="true"><use href="#ic-${o.icon}"></use></svg>
      <div class="dc-main">
        <div class="dc-row"><span class="dc-label">${o.label}${o.help ? helpDot(o.help) : ''}</span><b class="dc-val">${o.val}${cap}</b>${delta}</div>
        <i class="dc-bar"><em style="width:${Math.max(2, Math.min(100, Math.round(o.pct)))}%;background:${o.color}"></em></i>
      </div>
    </div>`;
  }
  function renderCityDev(cityId) {
    const s = SK.state;
    const cs = s.cities[cityId];
    const c = CITY[cityId];
    const lv = cityLevel(cs);
    const dev = $('#city-dev');
    if (!dev) return;
    const pd = popMonthly(cs, c);
    const popCap = cityPopCap(c);
    const order = cs.order == null ? 55 : cs.order;
    /* v5.59 — 주둔병이 가득 차면 인구 가속 중임을 머리에 적어 준다 */
    const fullMul = popFullMul(cs);
    const fullTxt = fullMul > 1 ? `×${fullMul.toFixed(2).replace(/0$/, '')}` : '';
    dev.innerHTML = `
      <div class="dev-head">
        <span class="dev-lv">Lv.${lv}<em>/5</em></span>
        <b class="dev-name">${LV_TEXT[lv]}</b>
        <span class="dev-note${fullMul > 1 ? ' dev-full' : ''}"${fullMul > 1 ? ' title="주둔병이 최대 병력에 찬 동안 징병 대신 인구가 빨리 늡니다"' : ''}>${fullMul > 1 ? `주둔병 가득 · 인구 ${fullTxt}` : '병력 상한 = 인구 17%'}</span>
      </div>
      <div class="dev-grid">
        ${devCard({ label: '인구', icon: 'pop', val: fmt(Math.round(cs.pop)), delta: `${pd >= 0 ? '+' : '−'}${fmt(Math.abs(pd))}/월`, pct: popCap ? cs.pop / popCap * 100 : 0, color: 'linear-gradient(90deg,#5f8b34,#8cbb54)', help: 'pop' })}
        ${devCard({ label: '농업', icon: 'agri', val: Math.round(cs.agri), pct: cs.agri, color: 'linear-gradient(90deg,#5f8b34,#8cbb54)', help: 'agri', cap: domCapOf(cs, 'agri'), capped: domCapped(cs, 'agri') })}
        ${devCard({ label: '민심', icon: 'loyal', val: Math.round(cs.loyalty), pct: cs.loyalty, color: 'linear-gradient(90deg,#a8443a,#d97a63)', help: 'loyal', warn: cs.loyalty < 40 })}
        ${devCard({ label: '상업', icon: 'comm', val: Math.round(cs.comm), pct: cs.comm, color: 'linear-gradient(90deg,#b8862f,#e8c268)', help: 'comm', cap: domCapOf(cs, 'comm'), capped: domCapped(cs, 'comm') })}
        ${devCard({ label: (isFortLike(c) ? '성벽 ×2' : '성벽'), icon: 'wall', val: Math.round(cs.def), pct: cs.def, color: 'linear-gradient(90deg,#5b7387,#8fa8bd)', help: 'wall', cap: domCapOf(cs, 'def'), capped: domCapped(cs, 'def') })}
        ${devCard({ label: '치안', icon: 'order', val: Math.round(order), pct: order, color: 'linear-gradient(90deg,#3f6b8a,#7fb0cf)', help: 'order', warn: order < 40, cap: domCapOf(cs, 'order'), capped: domCapped(cs, 'order') })}
      </div>${transitStripHtml(cityId)}`;
    const info = $('#city-info');
    if (info) {
      const cap = cityCap(cs);
      const pct = Math.round(cs.troops / cap * 100);
      const govG = cityGens(cityId).find((g) => g.uid === cs.governor) || null;
      const govName = govG ? govG.name : '없음';
      const lordNow = SK.factionInfo(PF()).lord;
      const govIsLord = !!(govG && lordNow && govG.name === lordNow);
      const advName = (cityGens(cityId).find((g) => g.uid === cs.advisor) || {}).name || '없음';
      const wound = Math.round(cs.wounded || 0);
      const harvestFood = (harvestOf(s).rows.find((r) => r.city === c.name) || { food: 0 }).food;
      /* v5.63 — 이 성의 한 달: 월 금 순수입 · 월 군량 수지 · 월 징병량 */
      const mf = cityMonthForecast(cityId);
      const sign = (n) => (n >= 0 ? '+' : '−') + fmt(Math.abs(Math.round(n)));
      const gSub = (() => {
        const plus = [`세수 ${fmt(mf.tax)}`, `시장·공방 ${fmt(mf.market)}`];
        if (mf.rankGold) plus.push(`녹봉 ${fmt(mf.rankGold)}`);
        return `${plus.join(' + ')} − 봉급 ${fmt(mf.payroll)}`;
      })();
      const fSub = `농원 +${fmt(mf.farm)} − 유지비 ${fmt(mf.upkeep)}${mf.upkeep !== Math.ceil((cs.troops || 0) / 1000 * ECON.upkeepPer1000) ? '(정산 병력)' : ''}`;
      const harvLine = mf.harvest ? (mf.harvestThisMonth
        ? ` · 🌾 이번 달 대수확 +${fmt(mf.harvest)}`
        : ` · 🌾 ${mf.monthsToHarvest}개월 뒤 대수확 +${fmt(mf.harvest)}`) : '';
      const tSub = mf.full
        ? `징병 멈춤 · 상한 ${fmt(mf.cap)} · 다음 달 인구 ×${(mf.popMul || 1).toFixed(2).replace(/0$/, '')}`
        : `자동 징집 +${fmt(mf.draft)}${mf.barracks ? ` · 병영 Lv.${mf.barracksLv} +${fmt(mf.barracks)}` : ' · 병영 없음'} · 가득까지 ${fmt(mf.cap - cs.troops)}`;
      const monthHtml = `<div class="ci-month">
        <div class="ci-mon-head"><b>이 성의 한 달</b><span>지금 상태로 다음 달 정산</span></div>
        <div class="cm-row"><span class="cm-lb">월 금 순수입</span><b class="cm-val ${mf.goldNet >= 0 ? 'plus' : 'minus'}">${sign(mf.goldNet)}</b><em class="cm-sub">${gSub}</em></div>
        <div class="cm-row"><span class="cm-lb">월 군량 수지</span><b class="cm-val ${mf.foodNet >= 0 ? 'plus' : 'minus'}">${sign(mf.foodNet)}</b><em class="cm-sub" title="정산 때는 이번 달 징병이 끝난 병력으로 유지비를 뺀다">${fSub}${harvLine}</em></div>
        <div class="cm-row"><span class="cm-lb">월 징병량</span><b class="cm-val ${mf.full ? 'full' : 'plus'}">${mf.full ? '가득' : '+' + fmt(mf.troopGain)}</b><em class="cm-sub">${tSub}</em></div>
      </div>`;
      /* v5.75 — 전방 성에 배치 장수가 1명 이하면 성 요약에 바로 경고를 띄운다 */
      const frontFoeNames = SK.allNeighbors(cityId).filter((n) => s.cities[n] && s.cities[n].owner !== PF() && SK.CITY[n]).map((n) => SK.CITY[n].name);
      const gensHere = cityGens(cityId).length;
      const defWarnHtml = (frontFoeNames.length && gensHere <= 1)
        ? `<div class="ci-defwarn">⚠ 방어 장수 부족 — ${frontFoeNames.slice(0, 2).join('·')}${frontFoeNames.length > 2 ? ' 외' : ''} 방면 적성과 맞닿았는데 주둔 장수가 <b>${gensHere}명</b>입니다. [장수] 탭에서 태수·장수를 앉히세요.</div>`
        : '';
      info.innerHTML = `<div class="ci-head"><b>성 요약</b><span>${c.name} · ${typeName(c.type)}</span></div>${cityTraitHtml(c, { facilities: true, compact: true, maxFac: 5 })}${defWarnHtml}
        <div class="ci-grid">
          <div class="ci-cell"><span>최대 병력</span><b>${fmt(cap)}</b><em>인구 17%</em></div>
          <div class="ci-cell"><span>주둔병</span><b class="${pct >= 100 ? 'full' : ''}">${fmt(cs.troops)}</b><em>${pct}%${pct >= 100 ? ` · 가득 ${fullTxt}` : ''}</em></div>
          <div class="ci-cell wound${wound ? ' on' : ''}"><span>부상병</span><b>${fmt(wound)}</b>${wound ? `<button class="ci-heal" id="btn-heal-wounded" type="button">치료</button>` : '<em>없음</em>'}</div>
          <div class="ci-cell"><span>훈련도${helpDot('train')}</span><b title="전장 공·방 ${trainPctTxt(cs.train)} · 징병하면 신병(훈련도 25)만큼 내려갑니다">${Math.round(cs.train == null ? 50 : cs.train)}<i class="ci-train-pct">${trainPctTxt(cs.train)}</i></b></div>
          <div class="ci-cell"><span>월 군량 유지</span><b class="minus">−${fmt(Math.ceil((cs.troops || 0) / 1000 * ECON.upkeepPer1000))}</b><em>이 성 병력 기준 · 1,000당 ${ECON.upkeepPer1000}</em></div>
          <div class="ci-cell"><span>${s.month === ECON.harvestMonth ? '가을 대수확' : '대수확'}${helpDot('harvest')}</span><b>${s.month === ECON.harvestMonth ? '거둠' : `${monthsUntilHarvest(s)}개월`}</b><em>대수확 예상 +${fmt(harvestFood)}</em></div>
          <div class="ci-cell"><span>태수</span><b>${govName}${govIsLord ? ' <em>(군주)</em>' : ''}</b></div>
          <div class="ci-cell"><span>군사</span><b>${advName}</b></div>
        </div>${monthHtml}${cityUpgradeRowHtml(cityId)}`;
      const heal = info.querySelector('#btn-heal-wounded');
      if (heal) heal.onclick = (e) => { e.stopPropagation(); SK.sfx.play('ui'); openHealWounded(cityId); };
      const upBtn = info.querySelector('#btn-city-upgrade');
      if (upBtn) upBtn.onclick = (e) => { e.stopPropagation(); SK.sfx.play('ui'); openCityUpgrade(cityId); };
    }
    /* v6.14d — 내정 탭 상단 [군사 조언 · 내정 실행]
       장수 탭에만 있던 조언 진입을 내정 탭에서도 한눈에 보게 한다.
       누르면 그 성 군사의 조언 창(민심·병력·성벽·이웃 적을 읽은 지금 할 일)이 열린다. */
    const domEntry = $('#btn-dom-advice');
    if (domEntry) {
      const advG = cityGens(cityId).find((g) => g.uid === cs.advisor) || null;
      const advName = advG ? advG.name : (cityGens(cityId).length ? '군사' : '군사 없음');
      const titleEl = domEntry.querySelector('#de-title');
      if (titleEl) titleEl.textContent = `${advName} 조언 · 내정 실행`;
      domEntry.title = advG ? `${advG.name}의 조언을 열기` : '군사를 임명하고 조언 보기';
      domEntry.onclick = (e) => {
        e.stopPropagation();
        SK.sfx.play('ui');
        if (!advG) { openAdvisorPick(cityId); return; }
        openAdvice(cityId);
      };
    }
    const lvEl = $('#city-level');
    if (lvEl) { lvEl.textContent = `Lv.${lv}`; lvEl.dataset.lv = lv; }
    /* v5.94 — 하단 [인사·탐색] 버튼은 주점 유무와 상관없이 늘 정상(색·라벨 그대로)이다.
       v5.93에서 주점이 없으면 이 버튼까지 회색으로 잠갔는데, 사용자 요청대로 회색은
       [인사·탐색] 창 안의 '주점 — 인재 등용' 줄(openGroupMenu)에만 남긴다. */
    const talentBtn = document.querySelector('.city-commands .cmd[data-grp="talent"]');
    if (talentBtn) {
      talentBtn.classList.remove('disabled');
      talentBtn.setAttribute('aria-disabled', 'false');
      talentBtn.title = '인사·탐색 — 주점에서 인재 등용';
      const sm = talentBtn.querySelector('small');
      if (sm) sm.textContent = '등용·탐색';
    }
  }
  SK.renderCityDev = renderCityDev;
  SK.cityLevelOf = function (id) { return cityLevel(SK.state.cities[id]); };

  /* ── 성 등급에 따른 장면 변화 (깃발·등불·인파·온기) ── */
  const SCENE_FILE = { 1: 'city_lv1', 2: 'city_lv2', 3: 'city_lv3', 4: 'city_lv3', 5: 'city_lv5' };
  /* v5.10 — 계절 그림을 먼저 걸고, 없으면 기존 그림으로 곶 떨어진다 */
  function setSceneSrc(img, chain) {
    let i = 0;
    const apply = () => {
      if (i >= chain.length) { img.onerror = null; return; }
      const src = chain[i];
      img.onerror = () => { i += 1; apply(); };
      if (img.getAttribute('src') !== src) img.src = src;
    };
    apply();
  }
  function sceneChainFor(file, base) {
    const season = (SK.seasonKeyOf && SK.state) ? SK.seasonKeyOf(SK.state.month) : 'summer';
    const chain = [];
    if (season !== 'summer') chain.push(`assets/scenes/${season}/${file}.webp`);
    chain.push(`assets/scenes/${file}.webp`);
    if (base) chain.push(base);
    return chain;
  }
  function sceneImageFor(base, lv) {
    const img = $('#city-scene-img');
    if (!img) return;
    const file = SCENE_FILE[lv] || 'city_lv1';
    setSceneSrc(img, sceneChainFor(file, base));
  }
  function renderSceneLevel(cityId) {
    const s = SK.state;
    const cs = s.cities[cityId];
    const c = CITY[cityId];
    const lv = cityLevel(cs);
    /* v5.17 — 성곽 겹수(1·2·3중)를 성 그림 테두리와 배지로 보여 준다 */
    const rings = SK.siegeRingsOfCity ? SK.siegeRingsOfCity(c) : 1;
    const scene = $('#city-scene');
    if (scene) scene.className = 'city-scene lv-' + lv + ' ring-' + rings;
    sceneImageFor(`assets/scenes/${sceneFor(c)}.webp`, lv);
    /* v5.10 — 성 그림 위 계절 파티클 */
    if (SK.seasonFX) SK.seasonFX.attach($('#city-season'), () => SK.currentSeason());
    const box = $('#scene-lv');
    if (!box) return;
    let html = `<i class="sb-wall-badge r${rings}">${rings}중 성벽</i>`;
    const banners = 1 + lv;
    for (let i = 0; i < banners; i++) {
      html += `<i class="sb-flag" style="left:${16 + i * (66 / banners)}%; animation-delay:${(i * 0.35).toFixed(2)}s"></i>`;
    }
    /* v5.34 — 성 안 사람은 아래 CityLife 캔버스가 도트 시민 6종 스프라이트
       (assets/townsfolk/folk_0~5)로 걷게 하고, 머리 위에 조그만 말풍선을 띄운다. */
    if (lv >= 3) {
      for (let i = 0; i < 6; i++) {
        html += `<i class="sb-lamp" style="left:${12 + i * 15}%;top:${54 + (i % 2) * 9}%;animation-delay:${(i * 0.5).toFixed(2)}s"></i>`;
      }
    }
    if (lv >= 5) html += '<i class="sb-glow"></i>';
    box.innerHTML = html;
  }
  SK.renderSceneLevel = renderSceneLevel;

  /* ══════════════════════════════════════════════════════════════
     v5.34 — 성 안을 걷는 도트 시민 6종 + 조그만 말풍선 (경량 2D 캔버스)
     · v5.33까지 코드로 그리던 2등신 인물을, 추출해 둔 도트 스프라이트 6종
       (assets/townsfolk/folk_0~5.webp)으로 갈아 끼웠다.
       0 삿갓 행인 · 1 보따리 상인 · 2 부채 서생 · 3 창 순찰병 · 4 한복 여인 · 5 바구니 농부
     · 성 마당 가운데 큰길과 성문 앞 마당을 걷는다. 건물 이름표(.hs-name)의 실제 사각형을
       재서 그 안에는 서지도 걷지도 않게 한다(라벨과 겹침 최소화).
     · 한 번에 1~2명만 머리 위에 조그만 말풍선을 2.5~3초 띄웠다가 부드럽게 지운다.
     ══════════════════════════════════════════════════════════════ */
  const CityLife = (function () {
    const FOLK = [
      { src: 'assets/townsfolk/folk_0.webp', kind: 'citizen' },  /* 삿갓 행인 */
      { src: 'assets/townsfolk/folk_1.webp', kind: 'merchant' }, /* 보따리 상인 */
      { src: 'assets/townsfolk/folk_2.webp', kind: 'scholar' },  /* 부채 서생 */
      { src: 'assets/townsfolk/folk_3.webp', kind: 'guard' },    /* 창 순찰병 */
      { src: 'assets/townsfolk/folk_4.webp', kind: 'citizen' },  /* 한복 여인 */
      { src: 'assets/townsfolk/folk_5.webp', kind: 'farmer' },   /* 바구니 농부 */
    ];
    /* 역할·상황 맞춤 대사 — 순찰병/시민/상인/농부/서생 */
    const LINES = {
      guard: ['근무 중 이상 무!', '성문 경계 이상 없습니다!', '오늘도 튼튼합니다!'],
      citizen: ['좋은 아침이에요, 성주님!', '성주님 덕에 든든합니다', '오늘 날씨 참 좋네요~'],
      merchant: ['장사가 잘됩니다!', '물건이 쏙쏙 나가요~'],
      farmer: ['올해도 풍년이겠소!', '밭이 기름집니다~'],
      scholar: ['책 읽기 좋은 날이군요', '민심이 아주 좋습니다'],
    };
    /* v6.4b — 코믹 개그 대사(js/comedy_v64b.js)를 역할별로 덧붙인다 */
    (function () {
      const C = (typeof window !== 'undefined' && window.SK_COMEDY && window.SK_COMEDY.citizen) || {};
      Object.keys(C).forEach((k) => {
        if (!LINES[k]) return;
        C[k].forEach((s) => { if (LINES[k].indexOf(s) < 0) LINES[k].push(s); });
      });
      if (typeof window !== 'undefined') { window.SK_QA = window.SK_QA || {}; window.SK_QA.cityLines = LINES; }
    })();
    const LINE_WINTER = ['눈길 조심하세요!'];
    const LINE_LOW = ['먹고살기 팍팍하네요...'];
    const LINE_HIGH = ['태평성대가 따로 없네!'];

    /* 걷는 길 — 성 마당 가운데 큰길과 성문 앞 마당(캔버스 대비 비율)
       · 성 그림(city_lv1~5·mountain·river)마다 배치가 달라, 어느 그림에서나 길인
         가운데 띠(y 25~59%)만 걷게 한다. 성벽·성문(y 60% 아래)은 걷지 않는다. */
    const LANES = [
      { key: 'road', x0: 0.398, x1: 0.602, y0: 0.255, y1: 0.600, share: 6 },
      { key: 'yard', x0: 0.345, x1: 0.655, y0: 0.470, y1: 0.600, share: 4 },
    ];
    const FONT = '"Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif';
    const BUB = 9;            /* 말풍선 글자 크기(px) */
    const BUB_H = 15;         /* 말풍선 높이(px) */
    const MAX_TALK = 2;       /* 동시에 뜨는 말풍선 수 */
    const TALK_COOL = 7;      /* 같은 사람이 다시 말하기까지(초) */

    const IMG = FOLK.map((f) => {
      const im = new Image();
      im.decoding = 'async';
      im.src = f.src;
      return im;
    });

    let cv = null, ctx = null, raf = 0, W = 0, H = 0, dpr = 1;
    let people = [], cityId = null, last = 0, running = false;
    let labelBoxes = [], talkTimer = 0.6, spriteH = 17.5;
    let talkFails = 0;
    let LOD = [];   /* 화면 크기로 미리 줄여 둔 스프라이트(도트가 뭉개지지 않게 단계별 축소) */
    const cityLevelOf = (id) => {
      const s = SK.state, cs = s && s.cities ? s.cities[id] : null;
      if (!cs) return 1;
      return (typeof cityLevel === 'function') ? cityLevel(cs) : 1;
    };

    /* ── 건물 이름표가 차지하는 실제 사각형(캔버스 좌표) ── */
    function boxOf(el, cb, padX, padY) {
      const r = el.getBoundingClientRect();
      if (!r.width) return null;
      return { x0: r.left - cb.left - padX, x1: r.right - cb.left + padX, y0: r.top - cb.top - padY, y1: r.bottom - cb.top + padY };
    }
    function measureLabels() {
      const hs = document.getElementById('scene-hotspots');
      const out = [];
      if (!cv || !hs) return out;
      const cb = cv.getBoundingClientRect();
      hs.querySelectorAll('.hs-pin').forEach((el) => {
        const b = boxOf(el.querySelector('.hs-name') || el, cb, 2, 3);   /* 실제 글자판만(버튼 여백 제외) */
        if (b) out.push(b);
      });
      return out;
    }
    /* ── 말풍선이 가리면 안 되는 것 — 이름표 + 깃발·등불(캔버스보다 위에 그려지는 DOM) ── */
    function measureDeco() {
      const out = labelBoxes.slice();
      const lv = document.getElementById('scene-lv');
      if (!cv || !lv) return out;
      const cb = cv.getBoundingClientRect();
      lv.querySelectorAll('.sb-flag, .sb-lamp').forEach((el) => {
        const b = boxOf(el, cb, 1, 1);
        if (b) out.push(b);
      });
      return out;
    }
    const overlap = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
    /* 발끝(p.x, p.y)에 선 사람의 몸이 이름표를 건드리는가 */
    function feetHit(x, y, h) {
      const box = { x0: x - h * 0.34, x1: x + h * 0.34, y0: y - h * 1.02, y1: y };
      for (let i = 0; i < labelBoxes.length; i++) if (overlap(box, labelBoxes[i])) return true;
      return false;
    }

    function laneRect(ln) {
      return { x0: ln.x0 * W, x1: ln.x1 * W, y0: ln.y0 * H, y1: ln.y1 * H };
    }

    function pickSpot(taken, minD) {
      for (let tries = 0; tries < 60; tries++) {
        const ln = LANES[Math.random() * (LANES[0].share + LANES[1].share) < LANES[0].share ? 0 : 1];
        const r = laneRect(ln);
        const x = r.x0 + Math.random() * Math.max(1, r.x1 - r.x0);
        const y = r.y0 + Math.random() * Math.max(1, r.y1 - r.y0);
        if (feetHit(x, y, spriteH)) continue;
        let near = false;
        for (let i = 0; i < taken.length; i++) {
          if (Math.hypot(taken[i].x - x, taken[i].y - y) < minD) { near = true; break; }
        }
        if (near) continue;
        return { x: x, y: y, ln: ln };
      }
      return null;
    }

    function resize() {
      if (!cv) return;
      const r = cv.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = Math.max(1, Math.round(r.width));
      H = Math.max(1, Math.round(r.height));
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;   /* 도트를 1:1로 또렷하게 */
      spriteH = Math.max(15, Math.min(19, H * 0.068));
      buildLods();
    }

    /* 원본(300px대)을 18px로 한 번에 줄이면 점이 뭉개지므로 반씩 줄여 내려온다 */
    function buildLods() {
      const th = Math.max(18, Math.round(spriteH * dpr));
      LOD = IMG.map((im) => {
        if (!im.complete || !im.naturalWidth) return null;
        let cur = im, cw = im.naturalWidth, ch = im.naturalHeight;
        while (ch > th * 2) {
          const nch = Math.round(ch / 2);
          const nw = Math.max(1, Math.round(cw * nch / ch));
          const c = document.createElement('canvas');
          c.width = nw; c.height = nch;
          const cx = c.getContext('2d');
          cx.imageSmoothingEnabled = true;
          cx.imageSmoothingQuality = 'high';
          cx.drawImage(cur, 0, 0, nw, nch);
          cur = c; cw = nw; ch = nch;
        }
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(cw * th / ch));
        c.height = th;
        const cx = c.getContext('2d');
        cx.imageSmoothingEnabled = true;
        cx.imageSmoothingQuality = 'high';
        cx.drawImage(cur, 0, 0, c.width, c.height);
        return c;
      });
    }

    function spawn() {
      const s = SK.state;
      const cs = s && s.cities[cityId];
      people = [];
      if (!cs) return;
      labelBoxes = measureLabels();
      const lv = cityLevelOf(cityId);
      const morale = cs.loyalty == null ? 50 : cs.loyalty;
      const built = (cs.slots || []).filter((sl) => sl && sl.key).length;
      /* 8~12명 — 성 등급·시설·민심이 오르면 사람이 늘어난다 */
      let n = 8 + (lv >= 2 ? 1 : 0) + (lv >= 4 ? 1 : 0) + (built >= 5 ? 1 : 0) + (morale >= 75 ? 1 : 0);
      n = Math.max(8, Math.min(12, n));
      /* 6종이 골고루 — 먼저 한 사람씩 6종을 세우고, 남는 자리는 무작위.
         서로 22px은 떨어뜨리고, 자리가 모자라면 간격을 줄여 다시 놓는다. */
      let spots = [];
      const gaps = [22, 17, 13];
      for (let g = 0; g < gaps.length; g++) {
        spots = [];
        for (let i = 0; i < n; i++) {
          const spot = pickSpot(spots, gaps[g]);
          if (!spot) continue;
          spots.push(spot);
        }
        if (spots.length >= Math.min(8, n)) break;
      }
      for (let i = 0; i < spots.length; i++) {
        const spot = spots[i];
        const sprite = people.length < 6 ? people.length : Math.floor(Math.random() * 6);
        const p = {
          sprite: sprite,
          kind: FOLK[sprite].kind,
          h: spriteH * (0.94 + Math.random() * 0.12),
          x: spot.x, y: spot.y, tx: spot.x, ty: spot.y,
          lx0: spot.ln.x0 * W, lx1: spot.ln.x1 * W,
          ly0: spot.ln.y0 * H, ly1: spot.ln.y1 * H,
          sp: 8 + Math.random() * 6,
          ph: Math.random() * Math.PI * 2,
          wait: Math.random() * 2.2,
          face: Math.random() < 0.5 ? -1 : 1,
          talk: null, lastTalk: -99,
        };
        people.push(p);
        pickTarget(p);
      }
      people.sort((a, b) => a.y - b.y);
      talkTimer = 0.5 + Math.random() * 0.6;
    }

    function pickTarget(p) {
      for (let i = 0; i < 10; i++) {
        const tx = p.lx0 + Math.random() * Math.max(1, p.lx1 - p.lx0);
        const ty = p.ly0 + Math.random() * Math.max(1, p.ly1 - p.ly0);
        if (feetHit(tx, ty, p.h)) continue;
        if (Math.hypot(tx - p.x, ty - p.y) < 12) continue;
        /* 다른 사람이 서 있는 자리로는 가지 않는다 (한 곳에 몰려 보이지 않게) */
        let taken = false;
        for (let k = 0; k < people.length; k++) {
          const q = people[k];
          if (q === p) continue;
          if (Math.hypot(q.x - tx, q.y - ty) < 17) { taken = true; break; }
        }
        if (taken) continue;
        p.tx = tx; p.ty = ty;
        return;
      }
      p.tx = p.x; p.ty = p.y;
    }

    /* ── 대사 고르기 (역할 + 계절·민심 반응) ── */
    function lineFor(p) {
      const s = SK.state || {};
      const cs = s.cities ? s.cities[cityId] : null;
      const morale = cs && cs.loyalty != null ? cs.loyalty : 60;
      const season = (SK.seasonKeyOf && s.month != null) ? SK.seasonKeyOf(s.month) : 'summer';
      const r = Math.random();
      if (season === 'winter' && r < 0.2) return LINE_WINTER[0];
      if (morale <= 45 && r < 0.42) return LINE_LOW[0];
      if (morale >= 85 && r < 0.42) return LINE_HIGH[0];
      const pool = LINES[p.kind] || LINES.citizen;
      return pool[Math.floor(Math.random() * pool.length)];
    }

    /* 말풍선 자리 — 머리 위를 먼저 보고, 이름표와 겹치면 머리 옆으로 비켜 단다 */
    function bubbleBox(q, text, others) {
      if (!ctx) return null;
      ctx.font = `700 ${BUB}px ${FONT}`;
      const bw = Math.ceil(ctx.measureText(text).width) + 12;
      const bh = BUB_H;
      const head = q.y - q.h;
      const spots = [
        { bx: q.x - bw / 2, by: head - 5 - bh, side: 'b' },
        { bx: q.x - bw + 4, by: head - bh - 1, side: 'b' },
        { bx: q.x - 4, by: head - bh - 1, side: 'b' },
        { bx: q.x + 9, by: head - bh * 0.5 + 2, side: 'l' },
        { bx: q.x - bw - 9, by: head - bh * 0.5 + 2, side: 'r' },
        { bx: q.x - bw / 2, by: head - 7 - bh - 8, side: 'b' },
      ];
      const deco = measureDeco();
      for (let i = 0; i < spots.length; i++) {
        const s = spots[i];
        const x0 = Math.max(3, Math.min(W - bw - 3, s.bx));
        const y0 = Math.max(2, Math.min(H - bh - 2, s.by));
        const box = { x0: x0, x1: x0 + bw, y0: y0, y1: y0 + bh, w: bw, h: bh, side: s.side };
        if (deco.some((b) => overlap(box, b))) continue;
        if (others.some((b) => overlap(box, b))) continue;
        return box;
      }
      return null;
    }

    function startTalk() {
      if (!people.length || !ctx) return;
      let talking = 0;
      for (let i = 0; i < people.length; i++) if (people[i].talk) talking += 1;
      if (talking >= MAX_TALK) return;
      const now = performance.now() / 1000;
      labelBoxes = measureLabels();   /* 이름표가 다시 그려졌을 수 있어 매번 새로 잰다 */
      const cand = people.filter((q) => !q.talk && now - q.lastTalk > TALK_COOL);
      if (!cand.length) return;
      const talkingBoxes = people.filter((q) => q.talk).map((q) => q.talk.box);
      for (let k = 0; k < cand.length; k++) {
        const q = cand.splice(Math.floor(Math.random() * cand.length), 1)[0];
        const text = lineFor(q);
        const box = bubbleBox(q, text, talkingBoxes);
        if (!box) continue;
        q.talk = { text: text, t: 0, dur: 2.5 + Math.random() * 0.5, box: box };   /* 2.5~3초 */
        q.lastTalk = now;
        q.wait = q.talk.dur + 0.25;   /* 말하는 동안은 걸음을 멈춘다 */
        return;
      }
      talkFails += 1;
    }

    function roundRect(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }

    function drawBubble(q) {
      const b = q.talk.box, a = Math.max(0, Math.min(1, q.talk.t / 0.25, (q.talk.dur - q.talk.t) / 0.4));
      if (a <= 0) return;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `700 ${BUB}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      /* 꼬리 — 머리를 향해 */
      const headY = q.y - q.h + 2;
      const edgeY = Math.max(b.y0 + 4, Math.min(b.y1 - 4, headY));
      ctx.beginPath();
      if (b.side === 'l') {
        ctx.moveTo(b.x0 + 1, edgeY - 3.4);
        ctx.lineTo(b.x0 + 1, edgeY + 3.4);
        ctx.lineTo(b.x0 - 4, headY);
      } else if (b.side === 'r') {
        ctx.moveTo(b.x1 - 1, edgeY - 3.4);
        ctx.lineTo(b.x1 - 1, edgeY + 3.4);
        ctx.lineTo(b.x1 + 4, headY);
      } else {
        const tx = Math.max(b.x0 + 7, Math.min(b.x1 - 7, q.x));
        ctx.moveTo(tx - 3.4, b.y1 - 1);
        ctx.lineTo(tx + 3.4, b.y1 - 1);
        ctx.lineTo(q.x >= b.x0 + 4 && q.x <= b.x1 - 4 ? q.x : tx, b.y1 + 4);
      }
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 250, 239, 0.97)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(96, 68, 28, 0.8)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      /* 판 */
      roundRect(b.x0 + 0.5, b.y0 + 0.5, b.w - 1, b.h - 1, 3.5);
      ctx.fillStyle = 'rgba(255, 250, 239, 0.97)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(96, 68, 28, 0.8)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.fillStyle = '#3b2c14';
      ctx.fillText(q.talk.text, b.x0 + b.w / 2, b.y0 + b.h / 2 + 0.6);
      ctx.restore();
    }

    function draw(p) {
      const bob = p.wait <= 0 ? Math.abs(Math.sin(p.ph)) * 1.1 : 0;
      const y = p.y - bob;
      /* 바닥 그림자 */
      ctx.fillStyle = 'rgba(24, 15, 5, 0.22)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 0.5, p.h * 0.30, p.h * 0.10, 0, 0, Math.PI * 2);
      ctx.fill();
      const small = LOD[p.sprite];
      if (!small) return;
      const w = p.h * (small.width / small.height);
      ctx.save();
      ctx.translate(p.x, y);
      if (p.face < 0) ctx.scale(-1, 1);
      ctx.drawImage(small, -w / 2, -p.h, w, p.h);
      ctx.restore();
    }

    function frame(ts) {
      if (!running) return;
      const scr = document.getElementById('screen-city');
      if (!scr || !scr.classList.contains('active')) { stop(); return; }
      const dt = Math.min(0.05, Math.max(0, (ts - last) / 1000));
      last = ts;
      ctx.clearRect(0, 0, W, H);
      /* 말풍선 띄우기 — 1.4~2.4초마다 한 명씩, 최대 2개 */
      talkTimer -= dt;
      if (talkTimer <= 0) { startTalk(); talkTimer = 1.4 + Math.random() * 1.0; }
      for (let i = 0; i < people.length; i++) {
        const p = people[i];
        if (p.talk) {
          p.talk.t += dt;
          if (p.talk.t >= p.talk.dur) p.talk = null;
          else if (labelBoxes.some((b) => overlap(p.talk.box, b))) p.talk = null;   /* 이름표가 비키면 끝낸다 */
        }
        if (p.wait > 0) {
          p.wait -= dt;
        } else {
          const dx = p.tx - p.x, dy = p.ty - p.y;
          const d = Math.hypot(dx, dy);
          if (d < 1.6) { p.wait = 0.7 + Math.random() * 2.6; pickTarget(p); }
          else {
            const step = p.sp * dt;
            p.x += dx / d * step; p.y += dy / d * step;
            p.face = dx >= 0 ? 1 : -1;
            p.ph += dt * 8;
          }
        }
      }
      people.sort((a, b) => a.y - b.y);
      for (let i = 0; i < people.length; i++) draw(people[i]);
      for (let i = 0; i < people.length; i++) if (people[i].talk) drawBubble(people[i]);
      raf = requestAnimationFrame(frame);
    }

    function start(id) {
      cv = document.getElementById('city-life');
      if (!cv) return;
      ctx = cv.getContext('2d');
      cityId = id || (SK.state && SK.state.lastCity);
      stop();
      IMG.forEach((im) => { if (!im.complete) im.addEventListener('load', buildLods, { once: true }); });
      resize();
      spawn();
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
    function stop() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (ctx) ctx.clearRect(0, 0, W, H);
    }
    return {
      start: start, stop: stop,
      info() {
        let loaded = 0;
        for (let i = 0; i < IMG.length; i++) if (IMG[i].complete && IMG[i].naturalWidth) loaded += 1;
        return {
          running: running, count: people.length, speaking: people.filter((q) => q.talk).length,
          sprites: loaded, spriteH: Math.round(spriteH * 10) / 10,
          labels: labelBoxes.length, talkFails: talkFails, w: W, h: H, city: cityId,
        };
      },
      resize() { resize(); spawn(); },
      /* QA — 이름표·사람·말풍선 사각형을 그대로 꺼내 본다 */
      debug() {
        return {
          w: W, h: H, spriteH: spriteH, labels: labelBoxes,
          people: people.map((q) => ({
            sprite: q.sprite, x: Math.round(q.x * 10) / 10, y: Math.round(q.y * 10) / 10,
            h: Math.round(q.h * 10) / 10, talk: q.talk ? { text: q.talk.text, box: q.talk.box } : null,
          })),
        };
      },
    };
  })();
  SK.cityLife = CityLife;

  /* ══════════════════════════════════════════════════════════════
     v5.10 — 사계절 파티클 (지도·성 그림 위 경량 캔버스)
     · 봄 벚꽃잎 · 여름 반딧불 · 가을 단풍잎 · 겨울 눈송이
     · 캔버스마다 rAF 하나만 돌리고, 캔버스가 화면에서 사라지면 스스로 멈춘다
     · 계절이 바뀌면(달이 바뀌면) 스스로 다시 뿌린다
     ══════════════════════════════════════════════════════════════ */
  const SeasonFX = (function () {
    const CONF = {
      spring: { n: 24, kind: 'petal' },
      summer: { n: 16, kind: 'firefly' },
      autumn: { n: 20, kind: 'leaf' },
      winter: { n: 34, kind: 'snow' },
    };
    const PETAL = ['#ffd6e6', '#ffe9f2', '#f6bcd2', '#fff2f7'];
    const LEAF = ['#d9822b', '#c1552c', '#e0a83a', '#a8443a'];
    const SNOW = ['#ffffff', '#eef7ff', '#dcecfb'];
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function seedParticle(kind, w, h) {
      const p = { x: Math.random() * w, y: Math.random() * h, ph: Math.random() * Math.PI * 2 };
      if (kind === 'firefly') {
        Object.assign(p, { r: rnd(1.0, 2.1), vy: rnd(-0.14, 0.14), vx: rnd(-0.18, 0.18), sw: rnd(0.5, 1.2), glow: rnd(0.45, 1) });
      } else if (kind === 'snow') {
        Object.assign(p, { r: rnd(0.9, 2.6), vy: rnd(0.24, 0.7), vx: rnd(-0.12, 0.2), sw: rnd(0.5, 1.4),
          a: rnd(0.55, 0.95), c: SNOW[Math.floor(Math.random() * SNOW.length)] });
      } else {
        const petal = kind === 'petal';
        Object.assign(p, {
          r: rnd(petal ? 3.2 : 3.6, petal ? 6.6 : 7.6), vy: rnd(0.26, 0.7), vx: rnd(-0.28, 0.5), sw: rnd(0.6, 1.5),
          rot: Math.random() * Math.PI * 2, spin: rnd(-0.024, 0.024),
          c: (petal ? PETAL : LEAF)[Math.floor(Math.random() * 4)], a: rnd(0.7, 0.95),
        });
      }
      return p;
    }
    function draw(ctx, kind, p, t) {
      const sway = Math.sin(t * 0.001 * p.sw + p.ph) * (kind === 'snow' ? 8 : 14);
      ctx.save();
      ctx.translate(p.x + sway, p.y);
      if (kind === 'snow') {
        ctx.globalAlpha = p.a;
        ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(0, 0, p.r, 0, 6.2832); ctx.fill();
      } else if (kind === 'firefly') {
        const pulse = 0.32 + 0.68 * Math.abs(Math.sin(t * 0.0011 + p.ph * 2));
        ctx.globalAlpha = p.glow * pulse;
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, p.r * 6);
        grad.addColorStop(0, '#fffcd0');
        grad.addColorStop(0.35, 'rgba(255,230,120,0.75)');
        grad.addColorStop(1, 'rgba(255,220,90,0)');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(0, 0, p.r * 6, 0, 6.2832); ctx.fill();
      } else {
        ctx.globalAlpha = p.a;
        ctx.rotate(p.rot);
        ctx.fillStyle = p.c;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r, p.r * (kind === 'petal' ? 0.55 : 0.42), 0, 0, 6.2832);
        ctx.fill();
        if (kind === 'leaf') {
          ctx.strokeStyle = 'rgba(90,40,10,0.45)'; ctx.lineWidth = 0.7;
          ctx.beginPath(); ctx.moveTo(-p.r * 0.8, 0); ctx.lineTo(p.r * 0.8, 0); ctx.stroke();
        }
      }
      ctx.restore();
    }
    function attach(canvas, getSeason) {
      if (!canvas) return null;
      if (canvas.__sxfx) {
        if (getSeason) canvas.__sxfx.getSeason = getSeason;
        return canvas.__sxfx;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      const st = { parts: [], season: '', kind: 'snow', raf: 0, w: 0, h: 0, dpr: 1, last: 0, getSeason: getSeason };
      const reseed = () => {
        const season = (st.getSeason && st.getSeason()) || 'summer';
        st.season = season;
        const conf = CONF[season] || CONF.summer;
        const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const want = calm ? Math.max(4, Math.round(conf.n / 3)) : conf.n;
        st.kind = conf.kind;
        st.parts = [];
        for (let i = 0; i < want; i++) st.parts.push(seedParticle(conf.kind, st.w, st.h));
      };
      const resize = () => {
        const r = canvas.getBoundingClientRect();
        st.dpr = Math.min(2, window.devicePixelRatio || 1);
        st.w = Math.max(1, Math.round(r.width));
        st.h = Math.max(1, Math.round(r.height));
        canvas.width = Math.round(st.w * st.dpr);
        canvas.height = Math.round(st.h * st.dpr);
        ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
        reseed();
      };
      const step = (t) => {
        const dt = Math.min(48, t - (st.last || t)) / 16.67;
        st.last = t;
        if (!canvas.isConnected || !st.w || !st.h) { st.raf = 0; return; }
        const cur = (st.getSeason && st.getSeason()) || 'summer';
        if (cur !== st.season) reseed();
        ctx.clearRect(0, 0, st.w, st.h);
        const drift = st.kind === 'firefly' ? 1 : 1.4;
        for (let i = 0; i < st.parts.length; i++) {
          const p = st.parts[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt * drift;
          if (p.spin) p.rot += p.spin * dt;
          if (p.y > st.h + 12) { p.y = -12; p.x = Math.random() * st.w; }
          if (p.y < -14) p.y = st.h + 10;
          if (p.x < -18) p.x = st.w + 12; else if (p.x > st.w + 18) p.x = -12;
          draw(ctx, st.kind, p, t);
        }
        ctx.globalAlpha = 1;
        st.raf = requestAnimationFrame(step);
      };
      st.reseed = reseed;
      st.stop = () => { if (st.raf) { cancelAnimationFrame(st.raf); st.raf = 0; } };
      st.start = () => { if (!st.raf) { st.last = 0; st.raf = requestAnimationFrame(step); } };
      canvas.__sxfx = st;
      resize();
      window.addEventListener('resize', () => { if (canvas.__sxfx === st) resize(); });
      if (window.ResizeObserver) {
        const ro = new ResizeObserver(() => { if (canvas.__sxfx === st) resize(); });
        ro.observe(canvas);
      }
      st.start();
      return st;
    }
    return {
      attach: attach,
      reseed(canvas) { const st = canvas && canvas.__sxfx; if (st) st.reseed(); },
      count(canvas) { const st = canvas && canvas.__sxfx; return st ? st.parts.length : 0; },
      season(canvas) { const st = canvas && canvas.__sxfx; return st ? st.season : null; },
      kind(canvas) { const st = canvas && canvas.__sxfx; return st ? st.kind : null; },
    };
  })();
  SK.seasonFX = SeasonFX;

  /* ── 장수 선택 · 행동력 표시 (v5.9 시안 A — 장수 카드 목록) ── */
  function renderCityGens(cityId) {
    const gens = cityGens(cityId);
    const cur = gens.find((g) => g.uid === cityActorUid && !g.actedThisMonth);
    if (!cur) {
      const ready = gens.filter((g) => !g.actedThisMonth);
      cityActorUid = ready.length ? ready[0].uid : null;
    }
    const el = $('#city-generals');
    if (!el) return;
    el.innerHTML = `<div class="gl-head"><b>주둔 장수 <em>${gens.length}명</em></b>
        <button class="gl-all" data-all="1" type="button">장수 명부 ▸</button></div>
      <div class="gen-list">${gens.map((g) => {
      const duty = dutyOf(g, cityId);
      const done = duty === '이번 달 완료';
      const isDuty = onDuty(g, cityId);
      const sel = !done && !isDuty && g.uid === cityActorUid;
      const role = roleOf(g);
      const off = SK.officeOf ? SK.officeOf(g) : null;
      const isRes = duty.indexOf('연구중') === 0;
      const dutyText = isRes ? duty : (done ? '완료' : duty === '대기' ? '대기' : (duty.indexOf('수련') >= 0 ? '수련' : '담당'));
      const dutyTone = isRes ? 'duty' : (done ? 'done' : dutyText === '대기' ? 'ready' : dutyText === '수련' ? 'train' : 'duty');
      const cls = `${done ? 'done' : ''} ${isDuty ? 'duty' : ''} ${sel ? 'sel' : ''}`.trim();
      return `<div class="gen-card ${cls}" data-uid="${g.uid}" role="button" tabindex="0">
        <span class="gc-pt tf ${SK.tcls(g)}"><img src="${SK.ptSrc(g.portrait)}" alt=""></span>
        <span class="gc-body">
          <span class="gc-line1">
            <b class="gc-name">${g.name}</b>
            <em class="gc-lv" title="Lv.${g.lv} — 다음 승급까지 EXP ${g.exp || 0}/${SK.expNeed(g.lv)}">Lv.${g.lv}</em>
            ${off && off.key !== 'none' ? `<i class="gc-off">${off.name}</i>` : ''}
            ${(g.merit || 0) > 0 ? `<i class="gc-merit">공훈 ${fmt(g.merit || 0)}</i>` : ''}
            <em class="gc-flag ${dutyTone}">${dutyText}</em>
          </span>
          <span class="gc-line2">${role === SK.CLASSES[g.cls].name ? role : `${role} · ${SK.CLASSES[g.cls].name}`}</span>
          <span class="gc-nums">${statTag(g, 'tong', '통')}${statTag(g, 'wu', '무')}${statTag(g, 'ji', '지')}${statTag(g, 'pol', '정')}${statTag(g, 'cha', '매')}<i class="loy">충<b>${Math.round(loyalOf(g))}</b></i></span>
        </span>
      </div>`;
    }).join('') || '<p class="empty-gens">주둔한 장수가 없습니다. 주점에서 인재를 등용하세요.</p>'}</div>`;
    el.querySelectorAll('.gen-card, .gl-all').forEach((b) => {
      b.onclick = () => { if (b.dataset.all) { SK.openRoster('gen'); return; } onGenChip(b.dataset.uid); };
    });
    renderApBar(gens);
  }

  function onGenChip(uid) {
    const g = SK.state.heroes.find((h) => h.uid === uid);
    if (!g) return;
    if (g.actedThisMonth) {
      SK.sfx.play('deny');
      SK.toast(`${josa(g.name, 'eun')} 이번 달 행동을 마쳤습니다.`);
      return;
    }
    if (g.uid === cityActorUid) { showHeroInfo(uid); return; }
    cityActorUid = uid;
    SK.sfx.play('ui');
    renderCityGens(SK.state.lastCity);
  }

  /* 장수 상태판 — 공용 행동력 숫자 대신 담당·대기·완료로 보여 준다 (v5)
     v5.10 — [＋ 자동 배속]·[매달 최선]은 [시설] 탭으로 옮겼다. 여기는 상태 요약과 군사 조언만 */
  function renderApBar(gens) {
    const bar = $('#city-ap');
    if (!bar) return;
    const cityId = SK.state.lastCity;
    const cs = SK.state.cities[cityId] || {};
    const slots = cs.slots || [];
    const onSlot = (g) => slots.some((sl) => sl.uid === g.uid || sl.deputy === g.uid);
    const dutyN = gens.filter(onSlot).length;
    const doneN = gens.filter((g) => g.actedThisMonth && !onSlot(g)).length;
    const readyN = gens.length - dutyN - doneN;
    const advisor = gens.find((g) => g.uid === cs.advisor);
    const actor = gens.find((g) => g.uid === cityActorUid && !g.actedThisMonth);
    bar.innerHTML = `
      <div class="ap-head">
        <span class="ap-title">장수 상태</span>
        <div class="ap-dots">
          <i class="duty"></i><em>담당 ${dutyN}</em>
          <i class="ready"></i><em>대기 ${readyN}</em>
          <i class="spent"></i><em>완료 ${doneN}</em>
        </div>
      </div>
      <div class="ap-row2">
        <span class="ap-actor">${actor
          ? `<img class="${SK.tcls(actor)}" src="${SK.ptSrc(actor.portrait)}" alt="">${actor.name} 차례`
          : (readyN ? '대기 장수를 고르세요' : '다음 달에 다시')}</span>
        <button class="ap-delegate" id="btn-delegate" title="군사에게 지금 성에 필요한 조언을 듣는다">
          <span>${advisor ? advisor.name : '군사'}</span>${advisor ? '조언' : '임명'}
        </button>
      </div>`;
    const del = bar.querySelector('#btn-delegate');
    if (del) {
      del.onclick = () => {
        if (!advisor) { openAdvisorPick(cityId); return; }
        openAdvice(cityId);
      };
    }
  }

  /* ── 컷인 · 파티클 ── */
  let cutinTimer = null;
  function showCutin(actor, line) {
    const el = $('#city-cutin');
    if (!el || !actor) return;
    el.innerHTML = `<div class="ci-portrait tf ${SK.tcls(actor)}"><img src="${SK.ptSrc(actor.portrait)}" alt=""></div>
      <div class="ci-body"><b>${actor.name}</b><em>${SK.classTitle(actor.cls, actor.lv)} · ${SK.CLASSES[actor.cls].name}</em>
      <p>${line}</p></div>`;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    clearTimeout(cutinTimer);
    cutinTimer = setTimeout(() => el.classList.remove('show'), 1850);
  }
  SK.showCutin = showCutin;

  function floatHotspot(key, text) {
    const h = spotFor(key);
    const wrap = $('#city-floats');
    if (!h || !wrap || !text) return;
    const el = document.createElement('div');
    el.className = 'hot-float';
    el.style.left = h.x + '%';
    el.style.top = h.y + '%';
    el.innerHTML = `<b>${text}</b>`;
    wrap.appendChild(el);
    setTimeout(() => el.remove(), 1500);
  }

  function sparkleAt(key) {
    const h = spotFor(key);
    const wrap = $('#city-floats');
    if (!h || !wrap) return;
    const spot = YARD_SPOTS.findIndex((p) => p.x === h.x && p.y === h.y);
    const btn = spot >= 0 ? document.querySelector(`.yard-b[data-slot="${spot}"]`) : document.querySelector('.hotspot[data-key="office"]');
    if (btn) { btn.classList.remove('bump'); void btn.offsetWidth; btn.classList.add('bump'); }
    for (let i = 0; i < 8; i++) {
      const sp = document.createElement('i');
      sp.className = 'spark';
      sp.style.left = h.x + '%';
      sp.style.top = h.y + '%';
      sp.style.setProperty('--dx', (Math.random() * 2 - 1).toFixed(2));
      sp.style.setProperty('--dy', (-0.4 - Math.random()).toFixed(2));
      sp.style.animationDelay = (i * 45) + 'ms';
      wrap.appendChild(sp);
      setTimeout(() => sp.remove(), 1250);
    }
  }
  SK.sparkleAt = sparkleAt;

  /* ── 태수 · 군사 — 성의 내정 보정 (v4.2) ──
     태수는 정치·통솔로 개간·상업·보수·민심을, 군사는 지력·매력으로 징병·등용·조언을 돕는다. */
  function officerOf(cityId, which) {
    const cs = SK.state && SK.state.cities[cityId];
    if (!cs) return null;
    const uid = which === 'gov' ? cs.governor : cs.advisor;
    if (!uid) return null;
    return cityGens(cityId).find((g) => g.uid === uid) || null;
  }
  SK.officerOf = officerOf;

  function polMul(cityId, actor) {
    const gov = officerOf(cityId, 'gov');
    const pol = (actor ? effStat(actor, 'pol') : 60) * 0.55 + (gov ? effStat(gov, 'pol') : 60) * 0.35 + (gov ? effStat(gov, 'tong') : 60) * 0.10;
    return 1 + Math.max(-0.15, Math.min(0.34, (pol - 60) * 0.0085));
  }
  /* v5.12 — 징병 효율은 보낸 장수의 매력·통솔을 함께 본다 */
  function conMul(cityId, actor) {
    const gov = officerOf(cityId, 'gov');
    const cha = (actor ? effStat(actor, 'cha') : 60) * 0.35 + (actor ? effStat(actor, 'tong') : 60) * 0.15
      + (gov ? effStat(gov, 'cha') : 60) * 0.25 + (gov ? effStat(gov, 'tong') : 60) * 0.25;
    return 1 + Math.max(-0.15, Math.min(0.30, (cha - 60) * 0.0075));
  }
  function talentMul(cityId, actor) {
    const strat = officerOf(cityId, 'adv');
    const cha = (actor ? effStat(actor, 'cha') : 60) * 0.5 + (strat ? effStat(strat, 'cha') : 60) * 0.3 + (strat ? effStat(strat, 'ji') : 60) * 0.2;
    return Math.max(0.82, 1 - Math.max(0, (cha - 60) * 0.005));
  }
  SK.polMul = polMul; SK.conMul = conMul; SK.talentMul = talentMul;

  /* 민심 위로 — 관아·조언·자동 내정이 같이 쓴다 (v5.5: 매력·정치 가중치) */
  function comfortGain(actor) {
    const cha = actor ? effStat(actor, 'cha') : 60;
    const pol = actor ? effStat(actor, 'pol') : 60;
    const mix = cha * 0.6 + pol * 0.4;
    return Math.max(2, Math.min(16, Math.round(3 + (mix - 60) * 0.16)));
  }
  function comfortCity(cityId, actor) {
    SK.setPurse(cityId);
    const s = SK.state;
    const cs = s.cities[cityId];
    if (!cs) return { ok: false, msg: '성 정보가 없습니다.' };
    if (s.gold < 100) return { ok: false, msg: '금이 부족합니다. (필요 금 100)' };
    const gain = comfortGain(actor);
    s.gold -= 100;
    cs.loyalty = clamp(cs.loyalty + gain, 0, 100);
    return { ok: true, gain, msg: `백성을 위로했습니다 — 민심 +${gain}` };
  }
  SK.comfortCity = comfortCity;
  SK.comfortGain = comfortGain;

  /* v5.5 — [백성을 위로한다]: 대기 장수를 골라 파견한다. 매력+정치가 높을수록 민심이 크게 오른다 */
  function openComfort(cityId) {
    const s = SK.state;
    const cs = s.cities[cityId];
    if (s.gold < 100) { SK.sfx.play('deny'); SK.toast('금이 부족합니다. (필요 금 100)'); return; }
    const ready = actorPoolBy(cityId, comfortGain);
    if (!ready.length) {
      SK.sfx.play('deny');
      SK.toast('백성을 위로하러 보낼 장수가 없습니다. (모두 이번 달 일을 마쳤습니다)');
      return;
    }
    const rows = ready.map((g, i) => `<button class="target-card" data-uid="${g.uid}">
      <img class="tc-portrait gold ${SK.tcls(g)}" src="${SK.ptSrc(g.portrait)}" alt="">
      <div class="tc-main"><b>${g.name}${i === 0 ? ' <em class="duty-reco">추천</em>' : ''}</b>
        <span>${SK.CLASSES[g.cls].name} · 매력 ${g.cha} · 정치 ${g.pol || 60}${dutyTail(cityId, g)}</span></div>
      <div class="tc-troops"><span>민심</span><b>+${comfortGain(g)}</b></div>
      <span class="tc-go">▸</span></button>`).join('');
    const m = SK.modal({
      kicker: `${CITY[cityId].name} 관아`, title: '누구를 보내 백성을 위로할까',
      body: `<p class="talent-note">금 100과 보낸 장수의 이번 달 행동을 씁니다. 매력과 정치가 높은 장수가 나서면 민심이 크게 오릅니다. 지금 민심 ${Math.round(cs.loyalty)}.</p>
        <div class="target-list">${rows}</div>`,
      wide: true, actions: [{ label: '취소' }],
    });
    m.el.querySelectorAll('.target-card[data-uid]').forEach((b) => {
      b.onclick = () => {
        const g = cityGens(cityId).find((x) => x.uid === b.dataset.uid);
        if (!g) return;
        const res = comfortCity(cityId, g);
        if (!res.ok) { SK.sfx.play('deny'); SK.toast(res.msg); return; }
        const was = consumeDispatch(cityId, g);
        SK.gainExp(g, 8);
        SK.save(); SK.refreshHud(); m.close();
        SK.openCity(cityId);
        floatHotspot('office', `민심 +${res.gain}`);
        SK.toast(`${g.name} — ${res.msg}${was ? ` (${was} 배속 해제)` : ''}`);
      };
    });
  }
  SK.openComfort = openComfort;

  /* ── 명령 정의 ── */
  /* v5.56 — 징병은 성의 평균 훈련도를 병력 비례로 끌어내린다.
     새로 뽑은 신병은 훈련도 25이라, 1,200명을 뽑으면 기존 수비병의 훈련도가 희석된다.
     (예전에는 병력만 늘고 훈련도는 그대로여서, 뽑을수록 공짜로 강해졌다) */
  const RECRUIT_TRAIN = 25;
  function recruitTrainAfter(cs, add) {
    const old = Math.max(0, Math.round(cs.troops || 0));
    const oldT = cs.train == null ? 50 : cs.train;
    const addN = Math.max(0, Math.round(add || 0));
    const tot = old + addN;
    if (!tot || !addN) return { before: Math.round(oldT), after: Math.round(oldT), down: 0, raw: RECRUIT_TRAIN };
    const after = clamp(Math.round((old * oldT + addN * RECRUIT_TRAIN) / tot), 0, 100);
    return { before: Math.round(oldT), after, down: Math.max(0, Math.round(oldT) - after), raw: RECRUIT_TRAIN };
  }
  SK.recruitTrainAfter = recruitTrainAfter;
  /* 전장에서 쓰는 훈련도 배율 (50 기준 ±, battle.js와 같은 식) */
  function trainMulOf(v) {
    const t = clamp(Number(v) || 0, 0, 100);
    return t >= 50 ? 1 + (t - 50) * 0.0024 : 1 - (50 - t) * 0.0020;
  }
  function trainPctTxt(v) {
    const p = Math.round((trainMulOf(v) - 1) * 1000) / 10;
    return `${p >= 0 ? '+' : ''}${p}%`;
  }
  SK.trainMulOf = trainMulOf;
  SK.trainPctTxt = trainPctTxt;

  const CMDS = {
    farm: { name: '개간', run(cityId, actor) {
      const s = SK.state; const st = s.cities[cityId];
      if (s.gold < 100) return fail('금이 부족합니다. (필요 금 100)');
      /* v6.14b — 농원 Lv 상한에 닿았으면 턴·금을 쓰지 않고 이유를 알려 준다 */
      if (domCapped(st, 'agri')) return fail(domCapWhy(st, 'agri'));
      /* v5.82 — 개간가(고유 특기): 이 성의 개간·농업 효과 +N% */
      const farmDom = 1 + cityPassivePct(cityId, 'farm');
      const m = polMul(cityId, actor) * farmDom;
      const capAgri = domCapOf(st, 'agri');
      const roomAgri = domRoomOf(st, 'agri');
      const agri = Math.min(roomAgri, Math.max(2, Math.round(6 * m)));
      const food = Math.round(300 * m);
      s.gold -= 100; s.food += food;
      st.agri = clamp(st.agri + agri, 0, capAgri);
      st.pop = Math.round(st.pop * 1.01);
      let msg = `개간 완료 — 농업 +${agri}, 군량 +${fmt(food)}, 인구 +${fmt(Math.round(st.pop * 0.01))}`;
      let hot = `농업 +${agri}`;
      if (roll(0.22)) { const extra = Math.round(160 * m); const bonus = Math.min(2, Math.max(0, roomAgri - agri)); s.food += extra; st.agri = clamp(st.agri + bonus, 0, capAgri); hot = `농업 +${agri + bonus}`; msg += ` · 대풍년! 군량 +${fmt(extra)}`; }
      return { msg, hotKey: 'farm', hot, exp: 12 };
    } },
    trade: { name: '상업', run(cityId, actor) {
      const s = SK.state; const st = s.cities[cityId];
      if (s.food < 80) return fail('군량이 부족합니다. (필요 미 80)');
      /* v6.14b — 시장 Lv 상한 */
      if (domCapped(st, 'comm')) return fail(domCapWhy(st, 'comm'));
      const m = polMul(cityId, actor);
      const capComm = domCapOf(st, 'comm');
      const roomComm = domRoomOf(st, 'comm');
      const comm = Math.min(roomComm, Math.max(2, Math.round(6 * m)));
      const gold = Math.round(240 * m);
      s.food -= 80; s.gold += gold;
      st.comm = clamp(st.comm + comm, 0, capComm);
      let msg = `상업 완료 — 상업 +${comm}, 금 +${fmt(gold)}`;
      let hot = `상업 +${comm}`;
      if (roll(0.2)) { const extra = Math.round(200 * m); const bonus = Math.min(2, Math.max(0, roomComm - comm)); s.gold += extra; st.comm = clamp(st.comm + bonus, 0, capComm); hot = `상업 +${comm + bonus}`; msg += ` · 대상인 방문! 금 +${fmt(extra)}`; }
      return { msg, hotKey: 'trade', hot, exp: 12 };
    } },
    recruit: { name: '징병', run(cityId, actor) {
      const s = SK.state; const st = s.cities[cityId];
      if (s.gold < 150 || s.food < 120) return fail('금이나 군량이 부족합니다. (필요 금 150 · 군량 120)');
      const cap = cityCap(st);
      if (st.troops >= cap) return fail(`인구 대비 병력 상한입니다. (최대 ${fmt(cap)} · 인구 17%)`);
      if (st.pop < 9000) return fail(`인구가 너무 적습니다. (인구 ${fmt(st.pop)})`);
      const m = conMul(cityId, actor);
      const rPct = 1 + (SK.techPct ? SK.techPct('recruitPct') : 0) / 100;
      /* v5.21 — 징병량 절반(2,500 → 1,200 · 보너스 800 → 350). 비용은 금 150 · 군량 120 그대로 */
      /* v5.40 — 정책·보물의 징병 배율 (전시 체제 +30% · 상업 중시 -15%) */
      const recM = 1 + (policyFxOf(st).recruit || 0) + Math.min(0.4, cityTfx(cityId, 'recruit', 40) / 100);
      /* v5.56 — 내정형 고유 특기 중 징병량 계열 */
      const recDom = 1 + cityPassivePct(cityId, 'recruit');
      /* v5.48 — 관아 머리의 통솔 → 징병량 (최대 +6%) */
      const recOff = 1 + officeBonusOf(cityId).tong;
      const want = Math.min(Math.round((1200 + (roll(0.2) ? 350 : 0)) * m * rPct * recM * recOff * recDom), cap - st.troops, Math.floor((st.pop - 6000) * 0.9));
      if (want < 300) return fail('징병할 수 있는 인구가 부족합니다.');
      const drop = clamp(5 - Math.round(((actor ? actor.cha : 60) - 60) * 0.04), 2, 7);
      s.gold -= 150; s.food -= 120;
      /* v5.56 — 신병이 섞여 훈련도가 내려간다 (병력 비례 가중 평균) */
      const tch = recruitTrainAfter(st, want);
      st.troops += want;
      st.train = tch.after;
      /* 훈련도가 70 아래로 내려가면 다음 달 AI·태수가 훈련을 먼저 챙긴다 */
      st.trainAlert = tch.after < 70 ? 1 : 0;
      st.pop = Math.max(6000, st.pop - Math.round(want * 0.8));
      st.loyalty = clamp(st.loyalty - drop, 0, 100);
      return { msg: `징병 완료 — 수비병 +${fmt(want)} · 인구 -${fmt(Math.round(want * 0.8))} · 민심 -${drop}`
        + (tch.down ? ` · 훈련도 ${tch.before}→${tch.after}` : ''),
        hotKey: 'repair', hot: `병력 +${fmt(want)}${tch.down ? ` · 훈련도 −${tch.down}` : ''}`, exp: 12, train: tch.after };
    } },
    train: { name: '훈련', run(cityId, actor) {
      const s = SK.state;
      if (s.gold < 80) return fail('금이 부족합니다. (필요 금 80)');
      const gens = cityGens(cityId);
      if (!gens.length) return fail('훈련할 장수가 없습니다. [인재]로 등용하세요.');
      s.gold -= 80;
      const cs = s.cities[cityId];
      const beforeTrain = cs.train == null ? 50 : cs.train;
      /* v5.12 — 고른 지휘관의 통솔·무력으로 훈련 효율이 달라진다 */
      const avg = actor ? (((actor.tong || 60) + (actor.wu || 60)) / 2) : 60;
      const eff = clamp(0.8 + (avg - 50) * 0.008, 0.8, 1.35);
      /* v5.32 — 병사 훈련도를 한 번에 +7~+11 올린다 (예전 +2~+4는 체감이 없었다) */
      /* v5.40 — 정책·보물의 훈련 배율 */
      const trM = 1 + (policyFxOf(cs).train || 0) + Math.min(0.4, cityTfx(cityId, 'train', 40) / 100);
      /* v5.56 — 내정형 고유 특기 중 훈련 계열 */
      const trDom = 1 + cityPassivePct(cityId, 'train');
      const trnOff = 1 + officeBonusOf(cityId).tong;   /* v5.48 — 관아 머리의 통솔 → 훈련 효율 (최대 +6%) */
      cs.train = clamp(beforeTrain + Math.max(5, Math.round(8 * eff * trM * trnOff * trDom)), 0, 100);
      if (cs.train >= 70) cs.trainAlert = 0;
      const trainGain = Math.round(cs.train) - Math.round(beforeTrain);
      /* v5.93 — 연병장 병사 전용화: 장수 개인 경험치는 주지 않는다 (장수 육성은 수련관).
         지휘를 선 장수에게는 지휘 공훈만 조금 준다. */
      if (actor) SK.gainMerit(actor, Math.max(1, Math.round(8 * eff)));
      const rows = gens.map((h) => {
        const isActor = actor && h.uid === actor.uid;
        return `<div class="train-row">
          <img class="${SK.tcls(h)}" src="${SK.ptSrc(h.portrait)}" alt="">
          <div class="tr-main"><b>${h.name}${isActor ? ' <em class="tr-lead">지휘</em>' : ''}</b><span>${SK.classTitle(h.cls, h.lv)} · Lv.${h.lv}</span></div>
          <span class="tr-gain">${isActor ? '병사 훈련 지휘' : '병사와 함께 훈련'}</span>
        </div>`;
      }).join('');
      return {
        msg: `훈련 완료 — 병사 훈련도 ${Math.round(beforeTrain)}→${Math.round(cs.train)}${actor ? ` · ${actor.name} 지휘` : ''}`,
        hotKey: 'repair', hot: `훈련도 ${Math.round(cs.train)}`, exp: 0, train: cs.train,
        after: () => SK.modal({ kicker: `${CITY[cityId].name} 훈련장`, title: '병법을 익혔다',
          body: `<div class="train-banner">
              <div class="tb-top"><span>병사 훈련도</span>
                <b>${Math.round(beforeTrain)} <em>→</em> ${Math.round(cs.train)}</b>
                <em class="tb-gain">${trainGain > 0 ? `+${trainGain}` : '최고'}</em></div>
              <i class="tb-bar"><s style="width:${clamp(Math.round(cs.train), 0, 100)}%"></s><u style="left:${clamp(Math.round(beforeTrain), 0, 100)}%"></u></i>
              <p class="tb-note">${trainGain > 0 ? `이 성에서 출진하는 부대의 전장 훈련도가 함께 올라갑니다 — 공·방 <b>${trainPctTxt(cs.train)}</b> (50 기준).` : '이미 최고 훈련도입니다.'}</p>
            </div>
            <div class="train-list">${rows}</div>
            <p class="talent-note train-academy-note">연병장은 <b>병사 훈련</b>만 맡습니다. 장수 경험치와 능력치 육성은 <b>수련관</b>(최대 4명 수련 등록)에서 하세요.</p>`,
          actions: [{ label: '확인', primary: true }] }),
      };
    } },
    talent: { name: '인재', run(cityId, actor) {
      const s = SK.state;
      /* v5.93 — 주점이 없는 성에서는 등용할 수 없다 */
      if (!hasTavernOf(cityId)) return fail('주점 건설이 필요합니다 — [시설 관리]에서 공터에 주점을 지으세요.');
      if (cityGens(cityId).length >= 99) return fail('이 성에는 더 이상 장수를 둘 수 없습니다.');
      if (!tavernPool(cityId).length) return fail('주점에 소문난 인재가 없습니다. 다른 성의 주점을 찾아보세요.');
      openTavern(cityId, actor);
      return { pending: true };
    } },
    repair: { name: '보수', run(cityId, actor) {
      const s = SK.state; const st = s.cities[cityId];
      if (s.gold < 120) return fail('금이 부족합니다. (필요 금 120)');
      if (st.def >= 100) return fail('성벽이 이미 완벽합니다.');
      /* v6.14b — 성벽 Lv 상한. 이미 시작 성벽이 높은 성은 더 오르지 않는다 */
      if (domCapped(st, 'def')) return fail(domCapWhy(st, 'def'));
      const m = polMul(cityId, actor);
      const wPct = 1 + (SK.techPct ? SK.techPct('wallPct') : 0) / 100;
      /* v5.40 — 정책·보물의 성벽 보수 배율 (전시 체제 +10%) */
      const wM = 1 + (policyFxOf(st).wall || 0);
      const capDef = domCapOf(st, 'def');
      const roomDef = domRoomOf(st, 'def');
      const up = Math.min(roomDef, Math.max(3, Math.round(9 * m * wPct * wM)));
      s.gold -= 120; st.def = clamp(st.def + up, 0, capDef);
      st.loyalty = clamp(st.loyalty + 1, 0, 100);
      let msg = `보수 완료 — 성벽 +${up}, 민심 +1`;
      let hot = `성벽 +${up}`;
      if (roll(0.2)) { const bonus = Math.min(3, Math.max(0, roomDef - up)); st.def = clamp(st.def + bonus, 0, capDef); hot = `성벽 +${up + bonus}`; msg += ' · 좋은 석재' + (bonus ? ` +${bonus}` : ''); }
      return { msg, hotKey: 'repair', hot, exp: 12 };
    } },
  };

  /* ── 주점 — 이 성과 길로 이어진 옆 성의 재야 인재까지 만난다 (v4.1) ── */
  const TALENT_COST = { S: 1600, A: 1000, B: 620, C: 380 };
  const RUMORS = {
    S: ['천하에 이름을 떨치는 큰 인물이라 합니다', '한 번 앉히면 일이 척척 풀린다더군요', '제후들이 앞다퉈 청했다는 소문이 있습니다'],
    A: ['관가에서도 눈여겨보는 인물입니다', '글과 무예를 겸비했다 합니다', '요즘 주점마다 이 이름이 오릅니다'],
    B: ['쓸 만한 인재라 합니다', '한 고을을 맡길 만하다는 평입니다', '아직 세상에 알려지지 않았을 뿐이지요'],
    C: ['젊은 데다 패기가 있습니다', '발이 빠르다 합니다', '성실하다는 소문입니다'],
  };
  /* v5.0.3 — 성 하나에 장수 10명 제한을 없앴다. 삼국지처럼 한 성에 인재를 모을 수 있다 */
  const TALENT_LIMIT = 99;

  /* ══════════════════════════════════════════════════════════════
     v5.80 — 이미 우리 장수이거나 억류 포로인 인물인가
     (포로 등용·설득으로 아군이 된 장수가 주점에 그대로 앉아 있던 버그)
     ══════════════════════════════════════════════════════════════ */
  function isAllyOrPrisoner(st, g) {
    if (!g) return true;
    const s = st || SK.state;
    if (!s) return false;
    const nm = SK.normName ? SK.normName(g.name) : g.name;
    const mine = (s.heroes || []).some((h) => h && (h.genId === g.id || (SK.normName ? SK.normName(h.name) : h.name) === nm));
    if (mine) return true;
    const jailed = (s.prisoners || []).some((r) => r && (r.gid === g.id || (SK.normName ? SK.normName(r.name) : r.name) === nm));
    if (jailed) return true;
    const held = (s.captured || []).some((c) => c && (SK.normName ? SK.normName(c.name) : c.name) === nm);
    return !!held;
  }
  SK.isAllyOrPrisoner = isAllyOrPrisoner;

  /* v5.80 — 우리 장수가 된 인물은 모든 성의 재야 명부·옛 군주 명부에서 지운다 */
  SK.claimWildGen = function (g) {
    const s = SK.state;
    if (!s || !g) return;
    const nm = SK.normName ? SK.normName(g.name) : g.name;
    SK.CITY_LIST.forEach((c) => {
      const cs = s.cities && s.cities[c.id];
      if (!cs || !cs.talents || !cs.talents.length) return;
      cs.talents = cs.talents.filter((x) => x !== g.id && x !== nm);
    });
    if (Array.isArray(s.exLords) && s.exLords.length) s.exLords = s.exLords.filter((n) => n !== nm);
  };

  /* 이 성 + 길로 이어진 성의 재야 인재 (주점 진열) — 같은 지역 인물만 보인다 */
  function tavernPool(cityId) {
    const out = [];
    const seen = new Set();
    const st = SK.state;
    const grp = tavernGroupOf(st, cityId);
    const lordSet = SK.lordNameSet(st);
    const take = (g, fromId, here) => {
      if (!g || seen.has(g.id)) return;
      if (isAllyOrPrisoner(st, g)) return;   // v5.80 — 아군·포로는 주점에 앉지 않는다
      /* v5.61 — 이 성 주점에 이미 앉아 있는 장수(here)는 계열 검사를 건너뛰고 그대로 보여 준다.
         runWanderers가 같은 계열이 고갈됐을 때 다른 계열(중국↔한국) 재야를 cs.talents에 넣기 때문에,
         여기서 genPoolGroup으로 걸러 버리면 주점에 사람이 앉아 있는데도 화면이 비어 보였다. */
      if (!here && genPoolGroup(g) !== grp) return;
      if (SK.isLordOnly(g, lordSet)) return;   // v5.20 — 군주·왕은 재야 인재가 아니다
      if (!SK.debutOk(g, eraYearOf(st))) return;
      if (SK.isDead(g.id, g.name)) return;          // v5.8 — 처형한 장수는 다시 나오지 않는다
      seen.add(g.id);
      out.push({ g, cityId: fromId, here });
    };
    localTalents(cityId).forEach((g) => take(g, cityId, true));
    SK.allNeighbors(cityId).forEach((nid) => {
      if (!SK.CITY[nid] || nid === cityId) return;
      localTalents(nid).forEach((g) => take(g, nid, false));
    });
    const rank = { S: 0, A: 1, B: 2, C: 3 };
    out.sort((a, b) => {
      if (a.here !== b.here) return a.here ? -1 : 1;
      const d = (rank[a.g.tier] || 3) - (rank[b.g.tier] || 3);
      return d || String(a.g.name).localeCompare(String(b.g.name));
    });
    return out;
  }
  SK.tavernPool = tavernPool;

  /* ══════════════════════════════════════════════════════════════
     v5.52 — 주점 방랑 재야 유입
     v5.58 — 6개월마다 한 명으로 고정 (사용자: "오래 해 보니 성마다 10명씩은 채워야 하는데 인원이 부족")
     · 먼 고을을 떠돌던 같은 계열(위·촉·오·군웅·한국)의 재야 인재가
       주점이 있는 성에 6개월에 한 번 찾아온다 (주점 Lv·매력과 상관없이 6개월)
     · 주점에 이미 두 명이 서 있으면 그달은 쉬고 다음 6개월을 센다
     · 성마다 남은 개월(cs.wanderCd)을 따로 세어 매달 쏟아지지 않는다
     ══════════════════════════════════════════════════════════════ */
  const WANDER_MIN = 6, WANDER_MAX = 6;   // v5.58 — 6개월 고정
  /* v6.11 — 거점 8곳을 넘기면 빈 성에 장수가 모자라기 시작한다.
     거점 수에 따라 완만하게(8곳 0 → 20곳 1) 주점 재야·포로 등용 기회를 넓힌다.
     초중반(8곳 이하) 수치는 하나도 건드리지 않는다. */
  function landPressure(s) {
    s = s || SK.state;
    if (!s || !s.cities) return 0;
    const n = ownedCount(s);
    if (n <= 8) return 0;
    return Math.min(1, (n - 8) / 12);
  }
  SK.landPressure = landPressure;
  function wanderInterval(cityId) {
    const cs = SK.state && SK.state.cities ? SK.state.cities[cityId] : null;
    if (!cs) return WANDER_MAX;
    const sl = (cs.slots || []).find((x) => x.key === 'tavern');
    const lv = sl ? (sl.lv || 1) : 1;
    const owner = sl && sl.uid ? (SK.state.heroes || []).find((h) => h.uid === sl.uid) : null;
    const cha = owner ? effStat(owner, 'cha') : 40;
    const lvScore = Math.max(0, Math.min(1, (lv - 1) / 4));
    const chaScore = Math.max(0, Math.min(1, (cha - 40) / 50));
    const k = lvScore * 0.55 + chaScore * 0.45;
    /* v6.11 — 거점이 많아지면 주점에 재야가 드는 간격이 최대 2개월 짧아진다 (6→4) */
    const base = WANDER_MAX - (WANDER_MAX - WANDER_MIN) * k - landPressure() * 2;
    return Math.max(3, Math.round(base));
  }
  SK.wanderInterval = wanderInterval;

  function runWanderers(s) {
    const log = [];
    if (!s || !SK.GENERALS || !SK.GENERALS.length) return log;
    const used = garrisonedIds(s);
    const lordSet = SK.lordNameSet(s);
    const yr = eraYearOf(s);
    const inTavern = new Set();
    SK.CITY_LIST.forEach((c) => { (((s.cities[c.id] || {}).talents) || []).forEach((id) => inTavern.add(id)); });
    SK.CITY_LIST.forEach((c) => {
      const cs = s.cities[c.id];
      if (!cs || cs.owner !== PF()) return;
      if (cs.wanderCd == null) { cs.wanderCd = wanderInterval(c.id); return; }
      if (cs.wanderCd > 0) { cs.wanderCd -= 1; return; }
      /* v5.58 — 두 명까지는 받는다 (예전에는 한 명이라도 서 있으면 쉬어 인원이 모자랐다)
         v6.11 — 거점이 8곳을 넘으면 주점 대기 자리가 2→3~4명으로 늘어난다 */
      const tavernCap = 2 + Math.round(landPressure(s) * 2);
      if ((cs.talents || []).length >= tavernCap) { cs.wanderCd = wanderInterval(c.id); return; }
      const grp = tavernGroupOf(s, c.id);
      const region = grp === '한국' ? '한국' : '중국';
      const pickPool = (strict) => SK.GENERALS.filter((g) => {
        if (!g || used.has(g.id) || inTavern.has(g.id)) return false;
        if (SK.isLordOnly(g, lordSet) || !SK.debutOk(g, yr) || SK.isDead(g.id, g.name)) return false;
        const gg = genPoolGroup(g);
        return strict ? gg === grp : ((gg === '한국') === (region === '한국'));
      });
      let pool = pickPool(true);
      if (!pool.length) pool = pickPool(false);
      if (!pool.length) { cs.wanderCd = Math.max(2, Math.round(wanderInterval(c.id) / 2)); return; }
      pool.sort((a, b) => SK.genScore(b) - SK.genScore(a));
      const top = pool.slice(0, Math.min(6, pool.length));
      const g = top[Math.floor(Math.random() * top.length)];
      cs.talents = cs.talents || [];
      cs.talents.push(g.id);
      inTavern.add(g.id);
      cs.wanderInfo = { id: g.id, name: g.name, at: (s.year || 0) * 12 + (s.month || 0) };
      log.push({ city: c.name, id: g.id, name: g.name, tier: g.tier });
      cs.wanderCd = wanderInterval(c.id);
    });
    return log;
  }
  SK.runWanderers = runWanderers;

  /* 성을 새로 얻었을 때 그 성의 주점을 다시 채운다 (깃발에 맞는 지역 인물만) */
  SK.refillTalents = function (cityId) {
    const s = SK.state;
    const cs = s && s.cities ? s.cities[cityId] : null;
    if (!cs || !SK.GENERALS.length) return;
    /* v5.32 — AI 세력 소속 장수까지 막는다 (성에 다 앉히지 못한 장수가 주점에 새는 길 차단) */
    const used = garrisonedIds(s);
    const grp = tavernGroupOf(s, cityId);
    const yr = eraYearOf(s);
    const lordSet = SK.lordNameSet(s);
    const pool = SK.GENERALS.filter((g) => !used.has(g.id) && genPoolGroup(g) === grp && SK.debutOk(g, yr) && !SK.isDead(g.id, g.name) && !SK.isLordOnly(g, lordSet))
      .sort((a, b) => SK.genScore(b) - SK.genScore(a));
    const start = Math.max(0, Math.min(pool.length - 1, Math.floor(pool.length * 0.5)));
    /* v6.11 — 새로 얻은 성(빈 성)의 주점은 거점이 많을수록 한 명 더 채운다 (3→4) */
    const take = 3 + (landPressure(s) > 0 ? 1 : 0);
    cs.talents = pool.slice(start, start + take).map((g) => g.id);
  };

  /* 등용 비용 — 매력이 높은 장수가 나서면 값이 줄어든다 */
  function talentCost(cityId, g, actor) {
    const base = TALENT_COST[g.tier] || 620;
    return Math.max(200, Math.round(base * talentMul(cityId, actor) / 10) * 10);
  }

  /* v5.3 — 등용 성공률(%): 등급 + 보낸 장수의 매력·지력 + 군주 명성 + 친밀 인연.
     실패해도 금은 쓰지 않고, 보낸 장수의 이번 달 행동만 소모한다. */
  const RECRUIT_BASE = { S: 12, A: 26, B: 48, C: 70 };
  function recruitChance(cityId, g, actor) {
    const s = SK.state;
    let p = RECRUIT_BASE[g.tier] || 48;
    if (actor) p += (effStat(actor, 'cha') - 60) * 0.55 + (effStat(actor, 'ji') - 60) * 0.18;
    /* v5.31 — 옥선·비단전포·옥대: '외교·등용 효율'은 등용 성공률 +N%p */
    if (actor) p += Math.min(20, (heroTfx(actor).diplo || 0) * 0.6);
    p += Math.min(14, (s.fame || 0) * 0.05);
    /* v5.48 — 관아 머리(군주·태수)의 매력 → 등용 성공률 (최대 +6%p) */
    const obChaChance = (SK.officeBonusOf ? SK.officeBonusOf(cityId).cha : 0) * 100;
    p += obChaChance;
    const bond = actor ? SK.bondBetween(actor.name, g.name) : null;
    if (bond && bond.relation === '친밀') p += 15;
    else if (bond && bond.relation === '숙적') p -= 15;
    /* v5.81 — 설객의 달변(행정 특기): 이 성의 등용 성공률 +N%p */
    p += cityAdminPct(cityId, 'recruit') * 100;
    /* v6.11 — 거점이 8곳을 넘으면 빈 성 메우기용으로 등용 성공률 +최대 4%p */
    p += landPressure(s) * 4;
    if (s.recruitFail && s.recruitFail[g.id] === s.turn) p = 0;
    return clamp(Math.round(p), 0, 95);
  }
  SK.recruitChance = recruitChance;

  const REFUSE_LINES = [
    '“죄송해요, 오늘은 집에서 빨래 널기로 했어요.”',
    '“저… 성격이 안 맞을 것 같아요. 전 조용한 편이라.”',
    '“다음 기회에요! (다음 기회가 올지는 모르겠지만)”',
    '“세상이 아직 저를 부르지 않는군요. 알람은 맞춰 뒀어요.”',
    '“밥은 먹고 하나요? …아, 거절이요? 그럼 됐어요.”',
  ];
  /* v6.4b — 코믹 개그 대사(등용 거절) — 기존 대사와 같은 모양으로 앞뒤에 따옴표를 붙인다 */
  (function () {
    const C = (typeof window !== 'undefined' && window.SK_COMEDY && window.SK_COMEDY.extra && window.SK_COMEDY.extra.recruit_refuse) || [];
    C.forEach((s) => {
      const line = '“' + String(s).replace(/^["“'']|["”'']$/g, '') + '”';
      if (REFUSE_LINES.indexOf(line) < 0) REFUSE_LINES.push(line);
    });
    if (typeof window !== 'undefined') { window.SK_QA = window.SK_QA || {}; window.SK_QA.refuseLines = REFUSE_LINES; }
  })();

  /* v6.4b — 주점·포상 코믹 한마디 (js/comedy_v64b.js) */
  function comedyPick(list) { return (list && list.length) ? list[Math.floor(Math.random() * list.length)] : ''; }
  function comedyExtra(key) {
    const ex = (typeof window !== 'undefined' && window.SK_COMEDY && window.SK_COMEDY.extra) || {};
    return comedyPick(ex[key] || []);
  }
  function tavernQuip() {
    const q = comedyExtra('tavern');
    return q ? `“${q}”` : '';
  }
  function rewardQuip() {
    const q = comedyExtra('reward');
    return q ? ` · “${q}”` : '';
  }

  function openTavern(cityId, actor) {
    SK.setPurse(cityId);
    const s = SK.state;
    if (!s.recruitFail) s.recruitFail = {};
    const c = CITY[cityId];
    const pool = tavernPool(cityId);
    /* v5.16 — 주점에서 마주친 인재는 도감에 조우로 남는다 */
    if (SK.codexMeet) SK.codexMeet(pool.map((p) => p.g.id));
    const hereN = pool.filter((p) => p.here).length;
    const rows = pool.map(({ g, cityId: fromId, here }) => {
      const cls = SK.genClass(g);
      const cost = talentCost(cityId, g, actor);
      const refuse = lordRival(g.name);
      const rate = recruitChance(cityId, g, actor);
      const tried = !refuse && rate === 0;
      const ok = s.gold >= cost && !refuse && !tried && cityGens(cityId).length < TALENT_LIMIT;
      const rumor = RUMORS[g.tier][hashStr(g.name) % RUMORS[g.tier].length];
      const from = here ? '현재 성' : `${CITY[fromId].name} · 인접`;
      return `<button class="gen-pick ${ok ? '' : 'off'} ${refuse ? 'refuse' : ''}" data-gid="${g.id}" data-city="${fromId}">
        <span class="tier t${g.tier}">${g.tier}</span>
        <img class="${SK.tcls(g)}" src="${SK.ptSrc(SK.genPortrait(g))}" alt="">
        <div class="gp-main">
          <b>${g.name}<em class="gp-city ${here ? 'here' : ''}">${from}</em></b>
          <span>${SK.CLASSES[cls].name} · ${g.skill || '특기 없음'}</span>
          ${(SK.PASSIVES && SK.PASSIVES[g.name]) ? `<em class="gp-passive">${SK.PASSIVES[g.name].title}</em>` : ''}
          <em class="gp-rumor">“${rumor}”</em>
          <em class="gp-stats"><i>통 <b>${g.leadership}</b></i><i>무 <b>${g.war}</b></i><i>지 <b>${g.intel}</b></i><i>정 <b>${g.politics || 60}</b></i><i>매 <b>${g.charm || 60}</b></i></em>
          <em class="gp-join">합류 Lv.${joinLevelOf(g)}</em>
        </div>
        <span class="gp-cost">${refuse ? '등용 거부' : tried ? '이번 달 거절' : `금 ${fmt(cost)}<small class="gp-rate ${rate < 30 ? 'low' : rate < 60 ? 'mid' : ''}">등용 ${rate}%</small>`}</span>
      </button>`;
    }).join('') || '<p class="tr-empty">주점이 조용합니다. 이 성과 옆 성에도 소문난 인재가 없습니다.</p>';
    /* v5.5 — 사신을 직접 고른다. 매력이 높을수록 등용 확률·값이 유리하다
       v5.7.1 — 건물 담당 장수도 사신으로 세울 수 있다 (보내면 그 건물 배속은 풀린다) */
    const ready = actorPoolBy(cityId, (g) => (g.cha || 60));
    const envoyRow = `<div class="envoy-row">
      <span class="ev-label">사신</span>
      ${ready.length ? ready.slice(0, 8).map((g) => `<button class="ev-chip ${actor && actor.uid === g.uid ? 'on' : ''}" data-envoy="${g.uid}" title="${dutyLabelOf(cityId, g) ? dutyLabelOf(cityId, g) + ' · 파견 시 자동 해제' : '대기'}${g.actedThisMonth ? ' · 이번 달 완료' : ''}">
        <img class="${SK.tcls(g)}" src="${SK.ptSrc(g.portrait)}" alt=""><b>${g.name}</b><em>매력 ${g.cha}</em>${dutyLabelOf(cityId, g) ? '<i class="ev-duty">담당</i>' : ''}</button>`).join('')
        : '<em class="ev-none">이번 달 보낼 수 있는 장수가 없습니다</em>'}
    </div>`;
    const m = SK.modal({
      kicker: `${c.name} 주점`,
      title: '어떤 인재가 있나',
      body: `<p class="talent-note tavern-quip">${tavernQuip()}</p><p class="talent-note">${actor ? `${josa(actor.name, 'i')} 이번 달 주점을 찾았습니다. ` : ''}이 성에서 ${hereN}명, 길로 이어진 옆 성에서 ${pool.length - hereN}명을 만났습니다. 등용하면 ${actor ? actor.name + ' 님의 행동력과 ' : ''}새로 온 장수의 이번 달 행동이 끝납니다. 매력이 높은 장수가 사신으로 나서면 값이 줄고 성공률이 오릅니다.${actor && dutyLabelOf(cityId, actor) ? ` 사신 <b>${josa(actor.name, 'i')}</b> ${dutyLabelOf(cityId, actor)} 중이라 시도하는 순간 배속이 풀립니다.` : ''}<br><b>보통 인재(B·C급)가 흔하고, S·A급은 좀처럼 모습을 드러내지 않습니다.</b> 이 성 깃발에 맞는 동네 인물만 찾아옵니다.<br>늦게 합류하는 장수는 이 시대 AI 장수들의 평균 레벨에 맞춰 <b>합류 Lv.</b>로 옵니다 — 이미 그보다 높은 장수는 그대로입니다.</p>
        ${envoyRow}
        <div class="gen-pick-list">${rows}</div>`,
      wide: true,
      actions: [{ label: '나가기' }],
    });
    m.el.querySelectorAll('.ev-chip[data-envoy]').forEach((b) => {
      b.onclick = () => {
        const g = cityGens(cityId).find((x) => x.uid === b.dataset.envoy);
        if (!g || (actor && g.uid === actor.uid)) return;
        m.close();
        openTavern(cityId, g);
      };
    });
    m.el.querySelectorAll('.gen-pick').forEach((b) => {
      b.onclick = () => {
        const g = SK.GEN_BY_ID[Number(b.dataset.gid)];
        if (!g) return;
        const fromId = b.dataset.city || cityId;
        const cost = talentCost(cityId, g, actor);
        if (lordRival(g.name)) {
          SK.sfx.play('deny');
          SK.toast(`${josa(g.name, 'eun')} 우리 군주와 숙적이라 등용을 거부합니다.`);
          return;
        }
        if (s.gold < cost) { SK.sfx.play('deny'); SK.toast(`금이 부족합니다. (필요 금 ${fmt(cost)})`); return; }
        if (cityGens(cityId).length >= TALENT_LIMIT) { SK.toast('이 성의 장수가 99명을 넘었습니다. 다른 성으로 옮겨 주십시오.'); return; }
        if (s.recruitFail && s.recruitFail[g.id] === s.turn) { SK.toast('이번 달에는 이미 거절당했습니다. 다음 달에 다시 청해 보십시오.'); return; }
        const rate = recruitChance(cityId, g, actor);
        if (Math.random() * 100 >= rate) {
          /* 실패 — 금은 그대로, 보낸 장수의 이번 달 행동만 쓴다 */
          s.recruitFail[g.id] = s.turn;
          if (actor) { consumeDispatch(cityId, actor); }
          cityActorUid = null;
          SK.save();
          m.close();
          SK.openCity(cityId);
          const line = REFUSE_LINES[hashStr(g.name + s.turn) % REFUSE_LINES.length];
          showCutin({ name: g.name, portrait: SK.genPortrait(g), cls: SK.genClass(g), lv: SK.genLv(g), tier: g.tier }, line);
          SK.sfx.play('deny');
          SK.toast(`${g.name} — 등용 실패 (성공률 ${rate}%) · 금은 쓰지 않았습니다`);
          return;
        }
        s.gold -= cost;
        const hero = makeHero(g.name, cityId, joinLevelOf(g));
        if (!hero) return;
        hero.actedThisMonth = true;          // 등용 직후 자동 턴 종료
        SK.addHero(s, hero);
        removeLocalTalent(fromId, g.id);
        SK.claimWildGen(g);                  // v5.80 — 다른 성 주점에 남은 같은 인물도 지운다
        if (actor) { consumeDispatch(cityId, actor); SK.gainExp(actor, 18); }
        cityActorUid = null;
        SK.save();
        m.close();
        SK.openCity(cityId);
        if (actor) showCutin(actor, pickLine('talent'));
        floatHotspot('talent', `${g.name} 합류`);
        sparkleAt('talent');
        SK.sfx.play('levelup');
        SK.toast(`${g.name} 합류 — Lv.${hero.lv} · 금 -${fmt(cost)}${fromId !== cityId ? ` · ${CITY[fromId].name}에서 왔습니다` : ''}`);
      };
    });
  }

  SK.openTavern = openTavern;

  /* ══════════════════════════════════════════════════════════════
     v5.10 — 주점 배속의 실제 효과 (달이 바뀔 때 한 번)
     ① 이 성·이웃 성에 재야 인재가 있으면 반값(50%) 등용 협상 자동 시도
     ② 재야 인재가 없으면 주점 소문 덕에 보너스(+주점 Lv×10%)를 받는 자동 탐색
     ══════════════════════════════════════════════════════════════ */
  function runTavernDuty(st) {
    const out = [];
    SK.CITY_LIST.forEach((c) => {
      const cs = st.cities[c.id];
      if (!cs || cs.owner !== PF() || !cs.slots) return;
      const sl = cs.slots.find((x) => x.key === 'tavern' && x.uid);
      if (!sl) return;
      const g = st.heroes.find((h) => h.uid === sl.uid && h.city === c.id);
      if (!g) return;
      const lv = Math.max(1, Number(sl.lv) || 1);
      const pool = tavernPool(c.id).filter((p) => p && p.g
        && !lordRival(p.g.name)
        && !(st.recruitFail && st.recruitFail[p.g.id] === st.turn));
      if (pool.length) {
        const p = pool[0];
        const half = Math.max(100, Math.round(talentCost(c.id, p.g, g) * 0.5 / 10) * 10);
        const rate = clamp(recruitChance(c.id, p.g, g) + 6 + lv * 2, 5, 92);
        if (cityGens(c.id).length >= TALENT_LIMIT) {
          out.push({ city: c.name, kind: 'skip', text: `주점 — 장수 정원이 가득 차 ${p.g.name} 등용을 건넜습니다` });
          return;
        }
        if (st.gold < half) {
          out.push({ city: c.name, kind: 'skip', text: `주점 — ${p.g.name} 반값 등용에 금 ${fmt(half)} 필요 (금고 부족)` });
          return;
        }
        if (Math.random() * 100 < rate) {
          st.gold -= half;
          const hero = makeHero(p.g.name, c.id, joinLevelOf(p.g));
          if (!hero) return;
          hero.actedThisMonth = true;
          SK.addHero(st, hero);
          const src = st.cities[p.cityId] || {};
          src.talents = (src.talents || []).filter((id) => id !== p.g.id);
          if (SK.claimWildGen) SK.claimWildGen(p.g);
          SK.gainExp(g, 14, 6);
          out.push({ city: c.name, kind: 'recruit',
            text: `주점 소문 — ${josa(p.g.name, 'i')} 합류했습니다 · 금 −${fmt(half)} (반값)` });
        } else {
          st.recruitFail = st.recruitFail || {};
          st.recruitFail[p.g.id] = st.turn;
          SK.gainExp(g, 8, 2);
          out.push({ city: c.name, kind: 'refuse', text: `주점 — ${p.g.name} 반값 등용 실패 (${rate}%) · 금은 쓰지 않았습니다` });
        }
        return;
      }
      /* 재야 인재가 없으면 — 주점 소문 보너스가 붙은 자동 탐색 */
      const res = explore(c.id, g, { boost: lv * 0.1 });
      SK.gainExp(g, 18, 4);
      if (res && res.ok) {
        out.push({ city: c.name, kind: 'explore', text: `주점 — 자동 탐색: ${res.title}`, gain: res.gain });
      }
    });
    return out;
  }
  SK.runTavernDuty = runTavernDuty;

  /* ── 병영 — 징병 · 훈련 선택 ── */
  function openBarracksMenu(cityId) {
    const cs = SK.state.cities[cityId];
    const wound = Math.round(cs.wounded || 0);
    const cap = cityCap(cs);
    const room = Math.max(0, cap - Math.round(cs.troops || 0));
    const healCost = SK.healCostOf(Math.min(wound, room));
    /* v5.56 — 징병하면 성 훈련도가 내려간다는 것을 누르기 전에 알려 준다 */
    const tnow = Math.round(cs.train == null ? 50 : cs.train);
    const estAdd = Math.min(1550, room);
    const tch = recruitTrainAfter(cs, estAdd);
    const m = SK.modal({
      kicker: `${CITY[cityId].name} 병영`,
      title: '군사를 일으킨다',
      body: `<div class="menu-list">
        <button data-b="recruit">징병 — 금 150 · 군량 120 · 병력 1,200+ (통솔·매력 보정)</button>
        <button data-b="train">훈련 — 금 80 · 병사 훈련도 +7~11 · 장수 경험치</button>
        ${wound ? `<button data-b="heal">부상병 치료 — ${fmt(wound)}명 회복중 · 금 ${fmt(healCost)}</button>` : ''}
      </div>
      <p class="talent-note">지금 훈련도 <b>${tnow}</b> (전장 공·방 <b>${trainPctTxt(tnow)}</b>). 신병(훈련도 ${RECRUIT_TRAIN})이 섞이면 <b>훈련도 ${tch.before}→${tch.after}</b>로 내려갑니다 — 뽑은 뒤 [훈련]으로 다시 올리세요.</p>
      ${wound ? `<p class="talent-note">부상병은 달이 바뀌면 35%(최소 200명)씩 저절로 돌아옵니다. 지금 금을 내면 한 번에 치료합니다.</p>` : ''}`,
      actions: [{ label: '닫기' }],
    });
    m.el.querySelectorAll('[data-b]').forEach((b) => {
      b.onclick = () => {
        const k = b.dataset.b;
        m.close();
        if (k === 'heal') { SK.openHealWounded(cityId); return; }
        doCommand(k);
      };
    });
  }
  SK.openBarracksMenu = openBarracksMenu;

  /* ── 관아 — 민심 · 태수/군사 임명 · 자동 내정 · 위임 · 포상 · 세율 · 군량 상인 ── */
  /* v5.14 — 테스트·자동화에서 관아를 바로 열 수 있게 내보낸다 */
  function openOffice(cityId) {
    const s = SK.state;
    const cs = s.cities[cityId];
    const gens = cityGens(cityId);
    const advisor = gens.find((g) => g.uid === cs.advisor) || null;
    const gov = gens.find((g) => g.uid === cs.governor) || null;
    const isCapital = cityId === s.playerCapital;
    /* v5.48 — 관아 머리(군주·태수)와 능력치별 가산점 */
    const ob = officeBonusOf(cityId);
    const headTitle = ob.head ? ob.head.title : (isCapital ? '군주' : '태수');
    const ready = gens.filter((g) => !g.actedThisMonth).length;
    const autoOn = cs.auto !== false;
    const capAuto = !!s.capitalAuto;
    const pol = policyOf(cs);
    const supplyName = cs.supplyTo && s.cities[cs.supplyTo] && s.cities[cs.supplyTo].owner === PF()
      ? CITY[cs.supplyTo].name : '지정 안 됨';
    const tax = taxRateOf(s);
    const price = ricePrice(s);
    const lowLoyal = gens.filter((g) => loyalOf(g) < 40).length;
    const m = SK.modal({
      kicker: `${CITY[cityId].name} 관아`,
      title: '성을 다스린다',
      body: `<div class="office-wrap">
        <div class="office-hq${gov ? '' : ' vacant'}" data-o="head" role="button" tabindex="0">
          <img class="oh-ico" src="assets/buildings/palace.webp" alt="">
          <div class="oh-main">
            <b>관아 배속 ${gov ? `<em class="oh-title">${headTitle}</em> ${gov.name}` : '<em class="oh-title off">미임명</em>'}${helpDot('office')}</b>
            ${gov ? officeChipHtml(ob) : '<span class="oh-vacant">태수 미임명 — [태수 임명]으로 배속</span>'}
            <span class="oh-sub">${gov ? `${headTitle}는 관아에 배속되어도 이번 달 행동·출진을 그대로 씁니다 · 관아는 시설 칸을 쓰지 않습니다` : '태수를 앉혀야 가산점이 생깁니다 (정치·통솔·무력·지력·매력)'}</span>
          </div>
          ${gov ? `<img class="oh-face ${SK.tcls(gov)}" src="${SK.ptSrc(gov.portrait)}" alt="">` : ''}
          <span class="oh-go">▸</span>
        </div>
        <div class="office-stats">
          <div><span>민심</span><b>${Math.round(cs.loyalty)}</b></div>
          <div><span>성벽</span><b>${Math.round(cs.def)}</b></div>
          <div><span>훈련도</span><b>${Math.round(cs.train == null ? 50 : cs.train)}</b></div>
          <div><span>대기 장수</span><b>${ready} / ${gens.length}</b></div>
        </div>
        <div class="office-officers">
          <button class="office-officer" data-o="governor" ${gens.length ? '' : 'disabled'}>
            <span>태수</span><b>${gov ? gov.name + (SK.factionInfo(PF()).lord === gov.name ? ' (군주)' : '') + SK.supBadge(gov.name) : '임명 필요'}</b>
            <em>${gov ? `정치 ${gov.pol} · 통솔 ${gov.tong} · 매력 ${gov.cha}` : '정치·통솔이 높을수록 개간·상업·보수·민심이 좋아집니다'}</em>
          </button>
          <button class="office-officer" data-o="advisor" ${gens.length ? '' : 'disabled'}>
            <span>군사</span><b>${advisor ? advisor.name : '임명 필요'}</b>
            <em>${advisor ? `지력 ${advisor.ji} · 매력 ${advisor.cha}` : '지력·매력이 높을수록 징병·등용·조언이 좋아집니다'}</em>
          </button>
        </div>
        <div class="office-policy">
          <p>위임 방침 — 달이 바뀔 때 내정 순서와 <b>실제 수치</b>가 함께 바뀝니다${isCapital ? ' (본성에도 적용)' : ''}</p>
          <div class="op-grid">${POLICY_KEYS.map((k) => `<button class="op-btn ${pol === k ? 'on' : ''}" data-pol="${k}"><b>${POLICIES[k].name}</b><span class="op-fx">${POLICIES[k].fxShort || POLICIES[k].fx}</span></button>`).join('')}</div>
          <p class="op-note"><b>지금 적용 — ${POLICIES[pol].name}</b> · ${POLICIES[pol].fx}${pol === 'supply' ? ` · 보내는 곳 <b>${supplyName}</b>` : ''}<br>${POLICIES[pol].desc}${isCapital ? `<br>수도 자동 내정이 ${capAuto ? '켜져 있어 방침대로 수도도 내정합니다' : '꺼져 있어도 방침의 수치 효과는 수도에 그대로 붙습니다'}.` : ''}</p>
          ${pol === 'supply' ? `<button class="grp-row" data-o="supplyTo" style="margin-top:4px"><div><b>수송 목적지 — ${supplyName}</b><span>남는 병력·금·군량을 매달 이 성으로 보냅니다</span></div><span class="grp-go">▸</span></button>` : ''}
        </div>
        ${isCapital ? `<button class="office-auto ${capAuto ? 'on' : ''}" data-o="capAuto">
          <b>수도 자동 내정 ${capAuto ? '켜짐' : '꺼짐'}</b>
          <span>${capAuto
            ? `달이 바뀌면 ${gov ? josa(gov.name, 'i') + ' 남은 행동으로' : '수도의 군주·대기 장수가'} 이 수도도 내정합니다 (징병·훈련·개간·증축)`
            : '기본은 꺼짐 — 수도는 직접 지시합니다. 켜면 달마다 알아서 징병·훈련·개간을 돕습니다'}</span>
        </button>` : `<button class="office-auto ${autoOn ? 'on' : ''}" data-o="auto">
          <b>자동 내정 ${autoOn ? '켜짐' : '꺼짐'}</b>
          <span>${gov ? `달이 바뀌면 ${josa(gov.name, 'i')} 남은 행동으로 내정합니다` : '태수를 앉히지 않으면 자동 내정하지 않습니다'}</span>
        </button>`}
        <div class="office-tax">
          <p class="op-note">세율 — 전 거점 공통 · 지금 ${tax.name}${helpDot('tax')}</p>
          <div class="tax-row">${Object.keys(TAX_RATES).map((k) => `<button data-tax="${k}" class="${(s.taxRate || 'normal') === k ? 'on' : ''}">${TAX_RATES[k].name}<small>${TAX_RATES[k].desc}</small></button>`).join('')}</div>
        </div>
        <p class="office-note">태수·군사는 언제든 바꿀 수 있고, 이 성의 내정은 언제나 직접 할 수 있습니다. 대기 장수에게 남은 내정을 한 번에 맡기려면 아래 [대기 장수 일괄 내정]을 쓰십시오.</p>
        <div class="menu-list">
          <button data-o="comfort">백성을 위로한다 — 금 100 · 대기 장수를 보낸다</button>
          <button data-o="appoint">관직 — 문관·무관 24단계 (출진 상한·내정·공방 보너스)</button>
          <button data-o="reward">포상 — 금·보물로 장수 충성 올리기${lowLoyal ? ` <em style="color:#a8443a;font-style:normal;font-weight:900">· 충성 낮은 장수 ${lowLoyal}명</em>` : ''}</button>
          <button data-o="prisoners">포로 — 설득·몸값 협상${(s.prisoners || []).length ? ` <em style="color:#a8443a;font-style:normal;font-weight:900">· ${s.prisoners.length}명 억류 중</em>` : ''}</button>
          <button data-o="rice">군량 상인 — 지금 금 100에 쌀 ${price} (사고팔기)</button>
          <button data-o="advice">군사 조언 — 지금 필요한 것</button>
          <button data-o="delegate" ${ready ? '' : 'disabled'}>대기 장수 일괄 내정 (${ready}명)</button>
        </div>
      </div>`,
      actions: [{ label: '닫기' }],
      wide: true,
    });
    m.el.querySelectorAll('[data-o]').forEach((b) => {
      b.onclick = (ev) => {
        if (ev && ev.target && ev.target.closest && ev.target.closest('[data-help]')) return;   /* v5.48 — ? 도움말 점은 카드 열기와 분리 */
        const k = b.dataset.o;
        if (k === 'comfort') {
          m.close();
          openComfort(cityId);
        } else if (k === 'head' || k === 'governor') {
          m.close();
          openGovernorPick(cityId);
        } else if (k === 'advisor') {
          m.close();
          openAdvisorPick(cityId);
        } else if (k === 'auto') {
          cs.auto = !autoOn;
          SK.save();
          m.close();
          openOffice(cityId);
          SK.toast(`자동 내정을 ${cs.auto ? '켰습니다' : '껐습니다'}.`);
        } else if (k === 'capAuto') {
          /* v5.66 — 수도(본성) 자동 내정 켜기/끄기 */
          s.capitalAuto = !capAuto;
          SK.save();
          m.close();
          openOffice(cityId);
          SK.toast(`수도 자동 내정을 ${s.capitalAuto ? '켰습니다 — 달이 바뀌면 수도도 알아서 내정합니다' : '껐습니다 — 수도는 직접 지시합니다'}.`);
        } else if (k === 'advice') {
          m.close();
          openAdvice(cityId);
        } else if (k === 'delegate') {
          m.close();
          runDelegation(cityId);
        } else if (k === 'reward') {
          m.close();
          openReward(cityId);
        } else if (k === 'appoint') {
          m.close();
          openAppoint(cityId);
        } else if (k === 'rice') {
          m.close();
          openRiceTrader(cityId);
        } else if (k === 'prisoners') {
          m.close();
          openPrison();
        } else if (k === 'supplyTo') {
          m.close();
          openSupplyPick(cityId);
        }
      };
    });
    /* 방침 5종 — 누르면 즉시 저장하고 관아를 다시 그린다 */
    m.el.querySelectorAll('[data-pol]').forEach((b) => {
      b.onclick = () => {
        const k = b.dataset.pol;
        cs.policy = k;
        if (k === 'supply' && !(cs.supplyTo && s.cities[cs.supplyTo] && s.cities[cs.supplyTo].owner === PF())) {
          const alt = ownedCityList().find((c) => c.id !== cityId);
          cs.supplyTo = alt ? alt.id : null;
        }
        SK.save();
        m.close();
        openOffice(cityId);
        SK.toast(`${CITY[cityId].name} 위임 방침 — ${POLICIES[k].name}`);
      };
    });
    m.el.querySelectorAll('[data-tax]').forEach((b) => {
      b.onclick = () => {
        s.taxRate = b.dataset.tax;
        SK.save();
        m.close();
        openOffice(cityId);
        SK.toast(`세율을 ${SK.josa(TAX_RATES[s.taxRate].name, 'euro')} 바꿨습니다 — ${TAX_RATES[s.taxRate].desc}`);
      };
    });
  }

  /* v5.78 — 지금 명성·공훈으로 한 단계라도 오를 수 있는 장수를 모은다.
     각자 현재 분과(무관/문관)에서 열리는 가장 높은 자리를 후보로 삼고,
     봉급은 서임 전후의 실제 값(heroSalary) 차이로 계산한다. */
  function batchOfficeCandidates(s) {
    s = s || SK.state;
    const fame = (s && s.fame) || 0;
    const out = [];
    ((s && s.heroes) || []).forEach((h) => {
      const cur = SK.officeOf(h);
      const branch = cur.branch === 'none' ? 'mil' : cur.branch;
      const best = SK.bestOfficeFor(h, branch, fame);
      if (!best || best.key === 'none' || best.key === cur.key) return;
      const prev = h.appoint;
      const before = heroSalary(h);
      h.appoint = best.key;
      const after = heroSalary(h);
      h.appoint = prev;
      out.push({ h, office: best, gain: Math.max(0, after - before) });
    });
    return out;
  }

  /* v5.8 — 관직 서임. 군주 명성이 오르면 교위 → 중랑장 → 진동·진서장군 → 대장군까지 내린다 */
  function openAppoint(cityId) {
    const s = SK.state;
    const fame = s.fame || 0;
    const batch = batchOfficeCandidates(s);
    const batchGain = batch.reduce((a, b) => a + b.gain, 0);
    const gens = s.heroes.slice().sort((a, b) => (SK.officeAdd(b) - SK.officeAdd(a)) || (b.tong - a.tong));
    const rows = gens.map((h) => {
      const off = SK.officeOf(h);
      const nx = SK.nextOfficeOf ? SK.nextOfficeOf(h) : null;
      const merit = SK.meritOf(h);
      const ready = nx && (s.fame || 0) >= nx.fame && merit >= nx.merit;
      return `<button class="ap-row ${h.appoint ? 'on' : ''} ${ready ? 'ready' : ''}" data-uid="${h.uid}">
        <img class="${SK.tcls(h)}" src="${SK.ptSrc(h.portrait)}" alt="">
        <div><b>${h.name}</b><span>${SK.classTitle(h.cls, h.lv)} · Lv.${h.lv} · 충성 ${loyalOf(h)} · 봉급 ${fmt(heroSalary(h))}</span>
          <em class="ap-merit">공훈 ${fmt(merit)}${nx ? ` · ${nx.name} ${fmt(nx.merit)}` : ' · 최고'}</em></div>
        <em class="ap-office">${off.key === 'none' ? '관직 없음' : off.name}</em>
        <span class="ap-cap" title="${(() => { const pt = SK.troopCapParts(h); return `기본 ${fmt(pt.base)} + 레벨 +${fmt(pt.lvBonus)} + 관직 +${fmt(pt.officeBonus)}${pt.isLord ? ` + 명성 +${fmt(pt.fameBonus)}` : ''}`; })()}">출진 상한 <b>${fmt(SK.troopCapOf(h))}</b></span>
      </button>`;
    }).join('');
    const m = SK.modal({
      kicker: '관직 · 명성 ' + fmt(fame), title: '누구에게 관직을 내릴까',
      body: `<p class="talent-note">관직을 내리면 그 장수의 공격·방어 보정과 충성이 오르고, 봉급이 조금 늘어 달마다 금이 더 나갑니다. 문관 자리는 내정(정치)·책략(지력)에 보탬이 됩니다.<br>
        <b>출진 상한</b>은 기본 <b>2,000명</b>에서 시작해 <b>레벨(Lv당 +50 · 최대 +1,000)</b>과 <b>관직(최대 +2,000)</b>을 채워 올라갑니다 — 일반 장수 <b>5,000</b>, 군주는 명성 보너스까지 붙어 <b>10,000</b>까지 열립니다.
        <br><b>이제는 군주 명성과 장수 개인의 공훈치를 함께</b> 채워야 서임할 수 있습니다 — 건물 담당·탐색·등용·계략·전투로 쌓입니다.</p>
        <button class="ap-batch" data-guide="1" style="background:rgba(156,117,56,0.12);border:1px solid #9c7538;">
          <b>지휘 병력 상한 안내</b>
          <span>기본 2,000 + 레벨 + 관직 · 관직별 추가 병력 24단계와 지금 장수 내역</span>
        </button>
        ${batch.length >= 2 ? `<button class="ap-batch" data-batch="1">
          <b>일괄 관직 서임 (${batch.length}명 · 월 봉급 +${fmt(batchGain)})</b>
          <span>${batch.slice(0, 5).map((b) => `${b.h.name} → ${b.office.name}`).join(' · ')}${batch.length > 5 ? ` 외 ${batch.length - 5}명` : ''}</span>
        </button>` : ''}
        <div class="ap-list">${rows || '<p class="rs-empty">휘하에 장수가 없습니다.</p>'}</div>`,
      wide: true, actions: [{ label: '닫기' }],
    });
    m.el.querySelectorAll('.ap-row').forEach((b) => {
      b.onclick = () => { m.close(); setTimeout(() => openAppointPick(cityId, b.dataset.uid), 30); };
    });
    /* v5.78 — [일괄 관직 서임] — 가능한 장수에게 각각 가장 높은 자리를 한 번에 준다 */
    const guideBtn = m.el.querySelector('[data-guide]');
    if (guideBtn) guideBtn.onclick = () => openOfficeGuide(null);
    const batchBtn = m.el.querySelector('[data-batch]');
    if (batchBtn) {
      batchBtn.onclick = () => {
        let cnt = 0, gain = 0;
        batch.forEach(({ h, office, gain: g }) => {
          h.appoint = office.key;
          if (office.loyal) h.loyal = Math.min(100, loyalOf(h) + office.loyal);
          cnt += 1;
          gain += g;
        });
        SK.save(); SK.refreshHud(); m.close();
        SK.sfx.play('levelup');
        SK.toast(`${cnt}명 일괄 서임 완료 — 월 봉급 +${fmt(gain)}G`);
        setTimeout(() => { openAppoint(cityId); }, 60);
      };
    }
  }
  SK.batchOfficeCandidates = batchOfficeCandidates;
  function openAppointPick(cityId, uid) {
    const s = SK.state;
    const h = s.heroes.find((x) => x.uid === uid);
    if (!h) return;
    const cur = h.appoint || 'none';
    const merit = SK.meritOf(h);
    const rows = SK.OFFICES.map((o) => {
      const fameOk = (s.fame || 0) >= o.fame;
      const meritOk = merit >= (o.merit || 0);
      const locked = !fameOk || !meritOk;
      const on = cur === o.key;
      /* v5.87b — 이 자리에 앉혔을 때의 실제 출진 상한 */
      const cap = SK.troopCapOf({ name: h.name, lv: h.lv, appoint: o.key, rank: h.rank });
      const why = !fameOk ? `명성 ${fmt(o.fame)} 필요` : !meritOk ? `공훈 ${fmt(o.merit)} 필요 (지금 ${fmt(merit)})` : '서임 가능';
      const branch = o.branch === 'civ' ? '문관' : o.branch === 'mil' ? '무관' : '';
      const bonus = o.branch === 'civ' ? `· 내정 +${o.pol || 0} · 책략 +${o.intel || 0} ` : o.branch === 'mil' ? `· 공격 +${o.atk || 0}% · 방어 +${o.def || 0}% ` : '';
      return `<button class="ap-pick branch-${o.branch || 'none'} ${on ? 'on' : ''} ${locked ? 'locked' : ''}" data-k="${o.key}" ${locked ? 'disabled' : ''}>
        <b>${branch ? `<i class="ap-branch">${branch}</i> ` : ''}${o.name}${on ? ' · 현재' : ''}</b>
        <span>${o.fame ? `명성 ${fmt(o.fame)} · 공훈 ${fmt(o.merit || 0)}` : '처음 상태'} · <b class="ap-pick-cap">상한 ${fmt(cap)}</b></span>
        <em>${why} · ${bonus}· 봉급 +${o.salary} · 충성 +${o.loyal}</em>
      </button>`;
    }).join('');
    const m = SK.modal({
      kicker: `${h.name} · 명성 ${fmt(s.fame || 0)} · 공훈 ${fmt(merit)}`, title: '어떤 관직을 내릴까',
      body: `<div class="ap-picks">${rows}</div>
        <p class="talent-note">관직은 언제든 바꿀 수 있습니다. 높은 관직은 군주의 명성과 그 장수의 공훈치가 모두 그만큼 높아야 내릴 수 있습니다 — 공훈은 건물 담당·탐색·등용·계략·전투로 쌓입니다.<br>
          <b>출진 상한</b> = 기본 2,000 + 레벨(Lv당 +50) + 관직 보너스 — 지금 <b>${fmt(SK.troopCapOf(h))}명</b></p>`,
      wide: true, actions: [{ label: '닫기' }],
    });
    m.el.querySelectorAll('[data-k]:not([disabled])').forEach((b) => {
      b.onclick = () => {
        const o = SK.OFFICE_BY_KEY[b.dataset.k];
        if (!o) return;
        h.appoint = o.key === 'none' ? null : o.key;
        if (o.loyal) h.loyal = Math.min(100, loyalOf(h) + o.loyal);
        SK.save(); SK.refreshHud(); m.close();
        SK.sfx.play('ui');
        SK.toast(`${h.name} — ${o.name}${o.add ? ` · 출진 상한 ${fmt(SK.troopCapOf(h))}` : ''}`);
        openAppoint(cityId);
      };
    });
  }

  SK.openAppoint = openAppoint;
  SK.openAppointPick = openAppointPick;

  /* 수송 중시 방침의 목적지 — 본성이나 전방 성을 고른다 */
  function openSupplyPick(cityId) {
    const s = SK.state;
    const list = ownedCityList().filter((c) => c.id !== cityId);
    if (!list.length) { SK.toast('보낼 다른 성이 없습니다.'); return; }
    /* v5.36 — 수송 중시 목적지도 지도에서 고른다 */
    const ids = list.map((c) => c.id), chips = {};
    list.forEach((c) => {
      const cs = s.cities[c.id];
      chips[c.id] = `병력 ${shortNum(cs.troops)}`;
    });
    const ok = pickCityOnMap({
      kicker: `${CITY[cityId].name} 수송`,
      title: '병력을 보낼 성',
      hint: '달이 바뀔 때 이 성의 병력을 상한의 45%까지 남기고, 남는 병력을 고른 성으로 보냅니다.',
      origin: cityId, ids, chips,
      block: '내 성으로만 병력을 보낼 수 있습니다.',
      onPick: (id) => {
        s.cities[cityId].supplyTo = id;
        SK.save();
        SK.toast(`수송 목적지 — ${CITY[id].name}`);
        SK.openCity(cityId);
        openOffice(cityId);
      },
      onCancel: () => { SK.openCity(cityId); openOffice(cityId); },
    });
    if (!ok) SK.toast('보낼 다른 성이 없습니다.');
  }

  /* ── 포상 — 금·보물로 장수 충성(loyal)을 올린다 ── */
  /* v5.89 — 포상 대상은 이 성만이 아니라 내 모든 성의 장수.
     성마다 관아를 돌며 금을 내리던 것을 한 창에서 처리하고, 각 줄에 성 이름을 붙인다. */
  function rewardTargets(cityId) {
    const s = SK.state;
    if (!s || !Array.isArray(s.heroes)) return [];
    return s.heroes.filter((h) => h && !h.captured && h.city && s.cities[h.city] && s.cities[h.city].owner === PF())
      .sort((a, b) => {
        const ha = String(a.city) === String(cityId) ? 0 : 1;
        const hb = String(b.city) === String(cityId) ? 0 : 1;
        if (ha !== hb) return ha - hb;
        return (loyalOf(a) - loyalOf(b)) || String(CITY[a.city].name).localeCompare(String(CITY[b.city].name), 'ko');
      });
  }
  SK.rewardTargets = rewardTargets;

  function openReward(cityId) {
    SK.setPurse(cityId);
    const s = SK.state;
    const gens = rewardTargets(cityId);
    if (!gens.length) { SK.toast('포상할 아군 장수가 없습니다.'); return; }
    const hereN = gens.filter((h) => String(h.city) === String(cityId)).length;
    const inv = (s.treasures || []).map((id) => SK.TREASURE_BY_ID[id]).filter(Boolean);
    const rowsFor = () => gens.map((h) => {
      const l = loyalOf(h);
      const chip = l >= 70 ? '' : l >= 40 ? 'mid' : 'low';
      const gain = loyalGain(l);
      const here = String(h.city) === String(cityId);
      const cname = CITY[h.city] ? CITY[h.city].name : '?';
      return `<div class="reward-row">
        <img class="${SK.tcls(h)}" src="${SK.ptSrc(h.portrait)}" alt="">
        <div class="rw-main"><b>${h.name} <em class="loyal-chip ${chip}">충성 ${l}</em></b>
          <span><em class="rw-where${here ? ' here' : ''}">${cname}${here ? ' · 이 성' : ''}</em> ${SK.classTitle(h.cls, h.lv)} · Lv.${h.lv}</span>
          <em class="rw-note ${chip}">${l < 40 ? '마음이 흔들림 · 이간에 약함' : l < 70 ? '아직 마음이 반즐' : '충심이 굳음'}</em></div>
        <button data-gold="${h.uid}" ${s.gold < 100 || l >= 100 ? 'disabled' : ''}>${l >= 100 ? '충성 100 ✓' : `금 100 +${gain}`}</button>
        <button class="gift" data-gift="${h.uid}" ${inv.length && l < 100 ? '' : 'disabled'}>${l >= 100 ? '완료' : '보물 +15'}</button>
      </div>`;
    }).join('');
    const noteFor = () => `<p class="talent-note">금이나 보물을 내려 장수의 충성을 올립니다. <b>다른 내 성의 장수에게도 내릴 수 있습니다</b>(성 이름 표시). 충성이 100이면 더 오르지 않고, 충성이 70 아래인 장수는 전투에서 힘을 덜 씁니다(40 아래는 큰 폭). 금고 ${fmt(s.gold)} · 보관 보물 ${inv.length}점 · 이 성 ${hereN}명 포함</p>`;
    const m = SK.modal({
      kicker: `${CITY[cityId].name} 관아`, title: `포상 — 아군 장수 ${gens.length}명`,
      body: `<div id="reward-body">${noteFor()}<div class="reward-list">${rowsFor()}</div></div>`,
      wide: true, actions: [{ label: '닫기' }],
    });
    /* v6.12 — 포상 뒤 목록만 다시 그리고 스크롤 위치를 그대로 둔다.
       예전에는 창을 닫았다 다시 열어 목록이 맨 위로 튀었다(연속 포상이 힘들었다). */
    const bind = () => {
      const box = m.el.querySelector('#reward-body');
      if (!box) return;
      box.querySelectorAll('[data-gold]').forEach((b) => { b.onclick = () => pay(b.dataset.gold, 'gold'); });
      box.querySelectorAll('[data-gift]').forEach((b) => { b.onclick = () => pay(b.dataset.gift, 'treasure'); });
    };
    const rerender = () => {
      const box = m.el.querySelector('#reward-body');
      const scroller = m.el.querySelector('.modal-body') || box;
      const top = scroller ? scroller.scrollTop : 0;
      if (!box) return;
      box.innerHTML = `${noteFor()}<div class="reward-list">${rowsFor()}</div>`;
      bind();
      if (scroller) scroller.scrollTop = top;
    };
    const pay = (uid, kind) => {
      const h = s.heroes.find((x) => x.uid === uid);
      if (!h) return;
      if (kind === 'gold') {
        if (s.gold < 100) { SK.toast('금이 부족합니다. (필요 금 100)'); return; }
        const gain = loyalGain(loyalOf(h));
        s.gold -= 100;
        h.loyal = clamp(loyalOf(h) + gain, 0, 100);
        SK.save(); SK.refreshHud();
        SK.sfx.play('coin');
        rerender();
        SK.toast(`${h.name}(${CITY[h.city] ? CITY[h.city].name : ''})에게 금 100을 내렸습니다 — 충성 +${gain} (${h.loyal})${rewardQuip()}`);
        return;
      }
      openTreasureGift(cityId, uid, () => rerender());
    };
    bind();
  }
  SK.openReward = openReward;

  function openTreasureGift(cityId, uid, onDone) {
    const s = SK.state;
    const h = s.heroes.find((x) => x.uid === uid);
    if (!h) return;
    const inv = (s.treasures || []).map((id) => SK.TREASURE_BY_ID[id]).filter(Boolean);
    if (!inv.length) { SK.toast('보관 중인 보물이 없습니다.'); if (onDone) onDone(); return; }
    const rows = inv.map((t) => `<button class="target-card" data-t="${t.id}">
      <span class="tc-flag" style="background:${SK.GRADE_COLOR[t.grade] || '#8a6a2a'}">${t.name.charAt(0)}</span>
      <div class="tc-main"><b>${t.name}</b><span>${t.grade} · ${t.type} · ${t.effect || ''}</span></div>
      <span class="tc-go">▸</span></button>`).join('');
    const m = SK.modal({
      kicker: `${h.name} — 포상`, title: '어떤 보물을 내릴까',
      body: `<p class="talent-note">보물을 내리면 충성 +15. 그 자리에 이미 장비가 있으면 보관함으로 돌아옵니다.</p><div class="target-list">${rows}</div>`,
      wide: true, actions: [{ label: '취소' }],
    });
    m.el.querySelectorAll('.target-card').forEach((b) => {
      b.onclick = () => {
        const t = SK.TREASURE_BY_ID[b.dataset.t];
        if (!t) return;
        const slot = SK.treasureSlot(t);
        h.equip = h.equip || {};
        const prev = h.equip[slot];
        h.equip[slot] = t.id;
        s.treasures = (s.treasures || []).filter((id) => id !== t.id);
        if (prev) s.treasures.push(prev);
        h.loyal = clamp(loyalOf(h) + 15, 0, 100);
        SK.save(); SK.refreshHud(); m.close();
        SK.sfx.play('levelup');
        if (onDone) onDone(); else openReward(cityId);
        SK.toast(`${h.name}에게 ${SK.josa(t.name, 'eul')} 내렸습니다 — 충성 +15 (${h.loyal})`);
      };
    });
  }

  /* ── 군량 상인 — 이번 달 시세로 쌀을 사고팔는다 ── */
  function openRiceTrader(cityId) {
    SK.setPurse(cityId);
    const s = SK.state;
    const csG = s.cities[cityId];
    const gmLeft = Number(csG.grandMerchant) || 0;
    const gmMul = gmLeft > 0 ? 1.18 : 1;
    const gmPrice = (t) => ({ '전설': 2600, '영웅': 1600, '희귀': 900, '일반': 350 }[t.grade] || 1200);
    let mode = 'buy';
    const m = SK.modal({
      kicker: `${CITY[cityId].name} 저잣거리`, title: gmLeft > 0 ? '군량 상인 · 대상인' : '군량 상인',
      body: '<div id="rice-body"></div>', wide: true, actions: [{ label: '닫기' }],
    });
    const render = () => {
      const price = Math.round(ricePrice(s) * (Number(csG.grandMerchant) > 0 ? 1.18 : 1));
      const box = m.el.querySelector('#rice-body');
      if (!box) return;
      const steps = [100, 500, 1000];
      const gm = Number(csG.grandMerchant) || 0;
      const stock = (csG.gmStock || []).map((id) => SK.TREASURE_BY_ID[id]).filter(Boolean);
      box.innerHTML = `${gm > 0 ? `<div class="gm-banner"><b>대상인 체류 중 (남은 ${gm}개월)</b>
          <span>먼 길을 걸어온 상인입니다 — 군량 특가 +18% · 희귀 보물 판매. 기간이 지나면 별을 떠납니다.</span></div>` : ''}
        <div class="rice-quote">
          <div class="rq-main"><b>금 100 → 쌀 ${price}</b><span>${SK.dateLabel(s.eraYear || (195 + s.year), s.month)} 시세${riceCheap(s) ? ' · 수확철이라 쌀이 쌈' : ' · 품귀라 쌀이 비쌈'}</span></div>
          <div class="rq-side"><span>금고 <b>${fmt(s.gold)}</b></span><span>창고 <b>${fmt(s.food)}</b></span></div>
        </div>
        <div class="rice-modes">
          <button data-m="buy" class="${mode === 'buy' ? 'on' : ''}">사기</button>
          <button data-m="sell" class="${mode === 'sell' ? 'on' : ''}">팔기</button>
        </div>
        <div class="rice-btns">${steps.map((v) => {
          const qty = Math.round(price * v / 100);
          const dis = mode === 'buy' ? s.gold < v : s.food < qty;
          return `<button class="${mode === 'sell' ? 'sell' : ''}" data-v="${v}" ${dis ? 'disabled' : ''}>
            ${mode === 'buy' ? '금 ' + fmt(v) : '쌀 ' + fmt(qty)}<small>${mode === 'buy' ? '→ 쌀 ' + fmt(qty) : '→ 금 ' + fmt(v)}</small></button>`;
        }).join('')}</div>
        <p class="talent-note">
          ${mode === 'buy' ? '금으로 군량을 삽니다 — 10월 수확 뒤(10~11월)가 가장 쌈니다.' : '군량을 팔아 금으로 바꿉니다 — 쌀이 귀한 봄(3~5월)에 팔면 이득입니다.'}
          시세는 매달 바뀌고, 금 100당 쌀 80~160 사이를 오갑니다.${gm > 0 ? ' 지금은 대상인 특가로 쌀을 18% 더 받습니다.' : ''}
        </p>
        ${stock.length ? `<div class="gm-shop"><p class="gm-shop-title">대상인의 보물 상자 — 금으로 삽니다</p>
          ${stock.map((t) => `<button class="gm-item" data-tr="${t.id}" ${s.gold < gmPrice(t) ? 'disabled' : ''}>
            <span class="gmi-g" style="--gc:${SK.GRADE_COLOR[t.grade]}">${t.grade}</span>
            <div><b>${t.name}</b><span>${t.effect}</span></div>
            <em>금 ${fmt(gmPrice(t))}</em></button>`).join('')}
        </div>` : ''}`;
      box.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { mode = b.dataset.m; render(); }; });
      box.querySelectorAll('[data-v]').forEach((b) => {
        b.onclick = () => {
          const v = Number(b.dataset.v);
          const p = Math.round(ricePrice(s) * gmMul);
          const qty = Math.round(p * v / 100);
          if (mode === 'buy') {
            if (s.gold < v) { SK.toast('금이 부족합니다.'); return; }
            s.gold -= v; s.food += qty;
            SK.sfx.play('coin');
            SK.toast(`쌀 ${fmt(qty)} 사들였습니다 — 금 −${fmt(v)}`);
          } else {
            if (s.food < qty) { SK.toast('창고의 군량이 부족합니다.'); return; }
            s.food -= qty; s.gold += v;
            SK.sfx.play('coin');
            SK.toast(`쌀 ${fmt(qty)} 판매 — 금 +${fmt(v)}`);
          }
          SK.save(); SK.refreshHud();
          if (document.querySelector('#screen-city.active')) {
            const g = document.getElementById('city-gold'), f = document.getElementById('city-food');
            if (g) g.textContent = fmt(s.gold);
            if (f) f.textContent = fmt(s.food);
          }
          render();
        };
      });
      /* v5.12 — 대상인의 보물 판매 */
      box.querySelectorAll('.gm-item[data-tr]').forEach((btn) => {
        btn.onclick = () => {
          const t = SK.TREASURE_BY_ID[Number(btn.dataset.tr)];
          if (!t) return;
          const cost = gmPrice(t);
          if (s.gold < cost) { SK.toast('금이 부족합니다.'); return; }
          s.gold -= cost;
          s.treasures = s.treasures || [];
          s.treasures.push(t.id);
          csG.gmStock = (csG.gmStock || []).filter((id) => Number(id) !== Number(t.id));
          SK.save(); SK.refreshHud();
          SK.sfx.play('coin');
          SK.toast(`${t.name}${josa(t.name, 'eul')} 샀습니다 — 금 −${fmt(cost)}`);
          render();
        };
      });
    };
    render();
  }
  SK.openRiceTrader = openRiceTrader;

  /* ══════════════════════════════════════════════════════════════
     v5.11 — 포로 억류 · 설득 · 몸값 협상
     · 가둔 지 2개월까지 탈출 불가 → 3개월째부터 매달 기본 10% 탈출
     · 성의 순찰소 Lv·치안이 높으면 2~3%대까지 억제
     · 매달 충성 −4~6, 가둔 쪽은 매달 설득(등용) 시도 가능
     · 상대 세력이 등급에 맞춰 금·군량·보물 몸값을 제안
     ══════════════════════════════════════════════════════════════ */
  function patrolLvOf(cs) {
    const sl = ((cs && cs.slots) || []).find((x) => x.key === 'patrol');
    return sl ? (sl.lv || 1) : 0;
  }
  function prisonEscapeChance(rec, cs) {
    if (!cs || rec.months < 3) return 0;
    const lv = patrolLvOf(cs);
    const order = Math.max(0, Math.min(100, cs.order == null ? 55 : cs.order));
    return clamp(0.10 - lv * 0.015 - (order / 100) * 0.03, 0.02, 0.10);
  }
  SK.prisonEscapeChance = prisonEscapeChance;


  /* v5.17 — 포로를 잡았던 세력(rec.by)이 아직 살아 있는가, 그 세력의 이름은 무엇인가 */
  function offerFactionAlive(rec, g) {
    const s = SK.state || {};
    const id = rec && rec.by ? rec.by : '';
    if (!id || id === '재야' || id === 'neutral') return false;
    const f = (s.factions || {})[id];
    if (!f) return false;
    const owns = SK.CITY_LIST.some((c) => s.cities && s.cities[c.id] && s.cities[c.id].owner === id);
    /* v5.28 — 성이 하나도 없는 세력은 이미 멸망한 것으로 본다 */
    if (!owns) return false;
    return true;
  }
  function offerFromOf(rec, g) {
    const s = SK.state || {};
    const id = rec && rec.by ? rec.by : '';
    const f = id ? (s.factions || {})[id] : null;
    if (f && f.name) return f.name;
    if (f && f.lord) return `${f.lord}군`;
    return '적 세력';
  }

  function prisonTick(s) {
    s.prisoners = s.prisoners || [];
    const news = [];
    const rank = { S: 900, A: 650, B: 450, C: 300 };
    s.prisoners = s.prisoners.filter((rec) => {
      if (!rec || !SK.GEN_BY_ID[rec.gid]) return false;
      rec.months = (rec.months || 0) + 1;
      rec.recruitTried = false;
      const drop = 4 + Math.floor(Math.random() * 3);
      rec.loyal = clamp((rec.loyal == null ? 70 : rec.loyal) - drop, 0, 100);
      /* v5.17 — 잡았던 세력이 사라졌으면 몸값 제안도 끝난다 (한 번만 알린다) */
      if (!offerFactionAlive(rec, SK.GEN_BY_ID[rec.gid])) {
        if (!rec.orphan) {
          rec.orphan = true;
          news.push({ kind: 'orphan', text: `${josa(rec.name, 'eul')} 잡았던 세력이 사라져 몸값 제안이 끊겼습니다 — 이제는 [설득]과 [석방]뿐입니다.` });
        }
        rec.offer = null;
      }
      /* 몸값 제안 — 가둔 지 한 달이 지나면 원 소속 세력이 협상해 온다 */
      if (!rec.orphan && !rec.offer && rec.months >= 1 && Math.random() < 0.35) {
        const g = SK.GEN_BY_ID[rec.gid];
        const base = rank[rec.tier] || 350;
        const vm = 0.8 + Math.random() * 0.5;
        const offer = { gold: Math.round(base * vm), food: Math.round(base * vm * 0.8), expires: 2, treasure: null, type: 'ransom' };
        if ((rec.tier === 'S' || rec.tier === 'A') && Math.random() < 0.22 && SK.TREASURES && SK.TREASURES.length) {
          /* v5.36 — 고증 전용 보물은 몸값으로 나오지 않는다 */
          const tPool = SK.TREASURES.filter((x) => treasureOpen(x));
          const t = SK.rollTreasureFrom(tPool);
          if (t) offer.treasure = { id: t.id, name: t.name };
        }
        /* 적이 사로잡은 아군이 있으면 '포로 교환'을 제안해 온다
           v5.29 — 제안자는 포로의 원 소속 세력(rec.by)이므로, 그 세력이 사로잡고 있는
           아군이어야 맞바꿀 수 있다. 예전에는 s.captured[0]를 무조건 골라
           다른 세력에 잡힌 아군을 교환 조건으로 내세우는 일이 있었다. */
        const captorId = rec.by || '';
        const hold = (s.captured || []).find((x) => x && x.uid && (!captorId || x.by === captorId));
        if (hold && Math.random() < 0.45) {
          offer.type = 'exchange';
          offer.exchangeUid = hold.uid;
          offer.exchangeName = hold.name;
          offer.exchangeBy = hold.by;
        }
        /* v5.17 — 제안자는 포로의 "원 소속 세력". 그 세력이 멸망했으면 제안이 끊긴다. */
        offer.from = offerFromOf(rec, g);
        rec.offer = offer;
        news.push({ kind: 'offer', text: offer.type === 'exchange'
          ? `${offer.from}의 포로 교환 제안 — ${josa(g.name, 'gwa')} 사로잡힌 ${josa(hold.name, 'eul')} 맞바꾸자고 합니다.`
          : `${offer.from}의 포로 몸값 제안 — ${g.name}의 몸값으로 금 ${fmt(offer.gold)}${offer.food ? ` · 군량 ${fmt(offer.food)}` : ''}${offer.treasure ? ` · 보물 ${offer.treasure.name}` : ''}을 제안했습니다.` });
      } else if (rec.offer) {
        rec.offer.expires = (rec.offer.expires || 1) - 1;
        if (rec.offer.expires <= 0) { rec.offer = null; news.push({ kind: 'expire', text: `${rec.name}의 몸값 협상이 결렬되었습니다.` }); }
      }
      /* 탈출 판정 */
      const cs = s.cities[rec.city];
      const ch = prisonEscapeChance(rec, cs);
      if (ch > 0 && Math.random() < ch) {
        news.push({ kind: 'escape', text: `${josa(rec.name, 'i')} ${cs ? CITY[rec.city].name : '성'}에서 탈출했습니다.${lvLabel(cs)}` });
        return false;
      }
      return true;
    });
    return news;
  }
  SK.prisonTick = prisonTick;
  function lvLabel(cs) {
    const lv = patrolLvOf(cs);
    return lv ? ` (순찰소 Lv.${lv})` : ' (순찰소 없음)';
  }

  /* v6.11 — 포로 설득(등용) 성공률 한 곳. 거점이 8곳을 넘으면 빈 성을 메우기 위해
     필요해서 최대 +10%p까지 완만하게 오른다(표시와 실제 판정이 같은 함수를 쓴다). */
  function prisonHireChance(rec, cha) {
    const s = SK.state;
    const base = 0.35 + ((cha || 62) - 60) * 0.006 - ((rec && rec.loyal) || 70) * 0.003;
    return clamp(base + landPressure(s) * 0.10, 0.05, 0.85);
  }
  SK.prisonHireChance = prisonHireChance;

  function openPrison() {
    const s = SK.state;
    s.prisoners = s.prisoners || [];
    const lordName = ((s.factions || {})[s.playerFaction] || {}).lord || '';
    const lordG = lordName ? SK.GEN_BY_NAME[lordName] : null;
    const cha = (lordG && lordG.charm) || 62;
    const rows = s.prisoners.map((rec, i) => {
      const g = SK.GEN_BY_ID[rec.gid];
      if (!g) return '';
      const cs = s.cities[rec.city];
      const chance = prisonEscapeChance(rec, cs);
      const hireP = prisonHireChance(rec, cha);
      /* v5.28 — 제안한 세력이 이미 멸망했으면 그 자리에서 취소한다 (유령 세력 이름 방지) */
      let offer = rec.offer;
      if (offer && !offerFactionAlive(rec, g)) { offer = null; rec.offer = null; SK.save(); }
      return `<div class="prison-row">
        <img class="pr-pt ${SK.tcls(g)}" src="${SK.ptSrc(SK.genPortrait(g))}" alt="">
        <div class="pr-main">
          <b>${g.name} <i class="pr-tier t${rec.tier}">${rec.tier}</i></b>
          <span>${CITY[rec.city] ? CITY[rec.city].name : '성'} 억류 ${rec.months}개월 · 충성 ${rec.loyal} · 등용 성공 ${Math.round(hireP * 100)}%</span>
          <em class="pr-esc ${chance > 0.06 ? 'hot' : ''}">${rec.months < 3 ? `탈출 불가 — ${3 - rec.months}개월 남음` : `이번 달 탈출 ${Math.round(chance * 100)}%${lvLabel(cs)}`}</em>
          ${offer ? `<div class="pr-offer"><span>${offer.from}의 ${offer.type === 'exchange' ? '포로 교환' : '포로 몸값'} 제안</span><b>${offer.type === 'exchange' ? `${g.name} ↔ ${offer.exchangeName}` : `금 ${fmt(offer.gold)}${offer.food ? ` · 군량 ${fmt(offer.food)}` : ''}${offer.treasure ? ` · ${offer.treasure.name}` : ''}`}</b><small>${offer.expires}개월 뒤 철회</small>
            <div class="pr-offer-btns"><button data-accept="${i}">수락</button><button data-refuse="${i}">거절</button></div></div>` : ''}
        </div>
        <div class="pr-btns">
          <button class="pr-hire" data-hire="${i}" ${rec.recruitTried ? 'disabled' : ''}>${rec.recruitTried ? '이번 달 시도함' : '설득'}</button>
          <button class="pr-free" data-free="${i}">석방</button>
        </div>
      </div>`;
    }).join('');
    const m = SK.modal({
      kicker: `포로 관리 · ${s.prisoners.length}명`, title: '포로를 어떻게 할까', wide: true,
      body: `<p class="talent-note">억류한 포로는 <b>가둔 지 2개월까지는 탈출하지 못하고</b>, 3개월째부터 매달 기본 10%로 탈출합니다. 성의 <b>순찰소 Lv·치안</b>이 높으면 2~3%까지 떨어집니다. 매달 충성이 4~6씩 내려가고, 달마다 [설득]으로 등용을 시도할 수 있습니다. 상대 세력이 몸값을 제안하면 금·군량·보물을 받고 풀어 줄 수 있습니다.</p>
        ${(s.captured || []).length ? `<div class="cap-box"><p class="talent-note cap-head"><b>적에게 사로잡힌 아군 ${s.captured.length}명</b> — 그 세력이 낸 포로 교환 제안에 응하면 돌아옵니다.</p>
          <div class="cap-list">${s.captured.map((c) => `<span class="cap-row"><b>${c.name}</b><em>${SK.factionName(c.by) || '알 수 없는 세력'}에 억류</em></span>`).join('')}</div></div>` : ''}
        <div class="prison-list">${rows || '<p class="tr-empty">포로가 없습니다. 전투에서 이기면 적 장수를 억류할 수 있습니다.</p>'}</div>`,
      actions: [{ label: '닫기' }],
    });
    const refresh = () => { m.close(); setTimeout(openPrison, 40); };
    m.el.querySelectorAll('[data-hire]').forEach((b) => {
      b.onclick = () => {
        const rec = s.prisoners[Number(b.dataset.hire)];
        if (!rec || rec.recruitTried) return;
        rec.recruitTried = true;
        const g = SK.GEN_BY_ID[rec.gid];
        const p = prisonHireChance(rec, cha);
        if (Math.random() < p) {
          const hero = SK.makeHero(g.name, rec.city, joinLevelOf(g));
          if (hero) { hero.loyal = 55; hero.actedThisMonth = true; if (SK.addHero(s, hero)) s.fame += 2; }
          s.prisoners = s.prisoners.filter((x) => x !== rec);
          if (SK.claimWildGen) SK.claimWildGen(g);   // v5.80 — 등용된 포로는 주점 재야 명부에서도 지운다
          SK.sfx.play('ui'); SK.toast(`${g.name} — 설득 성공! 충성 55로 합류했습니다.`);
        } else {
          rec.loyal = clamp((rec.loyal || 70) + 2, 0, 100);
          SK.sfx.play('deny'); SK.toast(`${g.name} — “아직은 아닙니다.” 설득 실패.`);
        }
        SK.save(); refresh();
      };
    });
    m.el.querySelectorAll('[data-free]').forEach((b) => {
      b.onclick = () => {
        const rec = s.prisoners[Number(b.dataset.free)];
        if (!rec) return;
        const g = SK.GEN_BY_ID[rec.gid];
        s.prisoners = s.prisoners.filter((x) => x !== rec);
        s.fame += 1;
        /* v5.78 — 석방한 포로는 재야로 풀려나 주점에 다시 앉는다 */
        if (g && SK.wildRelease) SK.wildRelease(g, rec.city);
        SK.save(); SK.toast(`${josa(rec.name, 'eul')} 풀어 주었습니다. 명성 +1`); refresh();
      };
    });
    m.el.querySelectorAll('[data-accept]').forEach((b) => {
      b.onclick = () => {
        const rec = s.prisoners[Number(b.dataset.accept)];
        if (!rec || !rec.offer) return;
        const offer = rec.offer;
        /* v5.28 — 제안한 세력이 그사이 멸망했으면 수락하지 않는다 */
        if (!offerFactionAlive(rec, SK.GEN_BY_ID[rec.gid])) {
          rec.offer = null; rec.orphan = true; SK.save();
          SK.toast('제안한 세력이 이미 사라졌습니다 — 몸값 협상이 취소되었습니다.');
          refresh();
          return;
        }
        if (offer.type === 'exchange') {
          const h = s.heroes.find((x) => x.uid === offer.exchangeUid);
          /* v5.26 — 교환할 아군이 이미 돌아오거나 사라졌으면 포로만 놓아주지 않는다 */
          if (!h || !(s.captured || []).some((x) => x.uid === offer.exchangeUid)) {
            rec.offer = null; SK.save();
            SK.toast('교환할 아군이 이미 없습니다 — 제안이 취소되었습니다.');
            refresh();
            return;
          }
          /* v5.29 — 제안한 세력이 그 아군을 아직 붙잡고 있는지 다시 본다 */
          const capRec = (s.captured || []).find((x) => x.uid === offer.exchangeUid);
          if (capRec && offer.exchangeBy && capRec.by !== offer.exchangeBy) {
            rec.offer = null; SK.save();
            SK.toast('그 아군은 다른 세력이 데려갔습니다 — 교환이 성립하지 않습니다.');
            refresh();
            return;
          }
          h.captured = false; h.city = rec.city; h.hp = Math.max(1, Math.round(SK.maxHpOf(h.cls, h.lv) * 0.5));
          s.captured = (s.captured || []).filter((x) => x.uid !== offer.exchangeUid);
          s.prisoners = s.prisoners.filter((x) => x !== rec);
          s.fame += 2; SK.save(); SK.sfx.play('ui');
          SK.toast(`포로 교환 — ${josa(offer.exchangeName, 'i')} 돌아오고 ${josa(rec.name, 'eul')} 풀어 주었습니다.`);
          refresh();
          return;
        }
        const cs = s.cities[rec.city] || purseCs(s);
        if (cs) { cs.gold = (cs.gold || 0) + offer.gold; cs.food = (cs.food || 0) + offer.food; }
        if (offer.treasure && s.treasures) s.treasures.push(offer.treasure.id);
        s.prisoners = s.prisoners.filter((x) => x !== rec);
        s.fame += 2; SK.save(); SK.sfx.play('coin');
        SK.toast(`몸값을 받고 ${josa(rec.name, 'eul')} 풀어 주었습니다 — 금 +${fmt(offer.gold)} · 명성 +2`);
        refresh();
      };
    });
    m.el.querySelectorAll('[data-refuse]').forEach((b) => {
      b.onclick = () => {
        const rec = s.prisoners[Number(b.dataset.refuse)];
        if (!rec) return;
        rec.offer = null; SK.save(); SK.toast('몸값 제안을 거절했습니다.'); refresh();
      };
    });
  }
  SK.openPrison = openPrison;

  /* ══════════════════════════════════════════════════════════════
     v5.16 — 인물·보물 도감 (수집 체크리스트)
     · 인물 : SK.GENERALS 625명 중 내 장수·포로로 만났거나 전장·주점에서 조우한 사람
     · 보물 : SK.TREASURES 250종 중 보유·획득한 것
     · 누적 기록은 localStorage 'samgukji-jojo-codex'에 남아 다음 회차에도 이어진다
     ══════════════════════════════════════════════════════════════ */
  const CODEX_KEY = 'samgukji-jojo-codex';
  const GEN_FACS = ['전체', '위', '촉', '오', '군웅', '한국', '재야'];
  const TIERS = ['전체', 'S', 'A', 'B', 'C'];
  /* v5.40 — 250종: 새 등급 '일반'과 새 갈래(병법서·문물·비보)까지 거를 수 있다 */
  const TRE_TYPES = ['전체', '무기', '방어구', '명마', '병법서·보물', '병법서', '문물', '비보'];
  const TRE_GRADES = ['전체', '전설', '영웅', '희귀', '일반'];
  const CDX_PAGE = 120;
  /* v6.4e — 보물 능력치 표기 순서 (도감 목록·상세가 같은 순서를 쓴다) */
  const TRE_STAT_MAP = [['war', '무력'], ['intel', '지력'], ['leadership', '통솔'], ['charm', '매력'], ['politics', '정치'], ['move', '이동'], ['rng', '사거리']];

  function codexRead() {
    try {
      const raw = localStorage.getItem(CODEX_KEY);
      const o = raw ? JSON.parse(raw) : null;
      if (!o || typeof o !== 'object') return { g: {}, t: {} };
      return { g: o.g || {}, t: o.t || {} };
    } catch (e) { return { g: {}, t: {} }; }
  }
  function codexWrite(store) {
    try { localStorage.setItem(CODEX_KEY, JSON.stringify(store)); } catch (e) { /* ignore */ }
  }
  /* 지금 상태(내 장수·포로·보물·장비)를 누적 기록에 합치고 state.codex에도 비춘다 */
  function codexMerge() {
    const store = codexRead();
    const s = SK.state;
    if (s) {
      (s.heroes || []).forEach((h) => { if (h && h.genId != null) store.g[String(h.genId)] = 1; });
      (s.prisoners || []).forEach((r) => { if (r && r.gid != null) store.g[String(r.gid)] = 1; });
      const tids = [];
      (s.treasures || []).forEach((id) => tids.push(id));
      (s.heroes || []).forEach((h) => Object.keys(h.equip || {}).forEach((k) => tids.push(h.equip[k])));
      tids.forEach((num) => { if (num != null) store.t[String(num)] = 1; });
      s.codex = { g: store.g, t: store.t };
    }
    codexWrite(store);
    return store;
  }
  SK.codexMerge = codexMerge;
  SK.codexMeet = function (ids) {
    const list = Array.isArray(ids) ? ids : [ids];
    const store = codexRead();
    let added = 0;
    list.forEach((id) => {
      if (id == null) return;
      const k = String(id);
      if (SK.GEN_BY_ID && !SK.GEN_BY_ID[id]) return;
      if (!store.g[k]) { store.g[k] = 1; added += 1; }
    });
    if (added) codexWrite(store);
    return added;
  };
  SK.codexTreasure = function (ids) {
    const list = Array.isArray(ids) ? ids : [ids];
    const store = codexRead();
    let added = 0;
    list.forEach((id) => {
      if (id == null) return;
      const k = String(id);
      if (!store.t[k]) { store.t[k] = 1; added += 1; }
    });
    if (added) codexWrite(store);
    return added;
  };
  function codexStats() {
    const store = codexMerge();
    const gens = SK.GENERALS || [];
    const tres = SK.TREASURES || [];
    const gHave = gens.filter((g) => store.g[String(g.id)]).length;
    const tHave = tres.filter((t) => store.t[String(t.id)]).length;
    return { store, gens, tres, gHave, tHave,
      gPct: gens.length ? (gHave / gens.length) * 100 : 0,
      tPct: tres.length ? (tHave / tres.length) * 100 : 0 };
  }
  SK.codexStats = codexStats;

  function codexBar(label, have, total, pct) {
    return `<div class="cdx-prog">
      <div class="cdx-prog-top"><b>${label}</b><span><em>${fmt(have)}</em> / ${fmt(total)}종</span><strong>${pct.toFixed(1)}%</strong></div>
      <i class="cdx-bar"><s style="width:${Math.max(1.2, pct).toFixed(1)}%"></s></i>
    </div>`;
  }

  let cdx = { tab: 'gen', fac: '전체', tier: '전체', type: '전체', grade: '전체', limit: CDX_PAGE, q: '' };

  function codexGenCells(st) {
    const store = st.store;
    const q = (cdx.q || '').trim().toLowerCase();
    /* v5.33 — 이름 검색. 검색어가 있으면 아직 만나지 못한 장수도 '이름 + 미수집'으로 보여 준다.
       (예전에는 모은 장수 안에서만 찾을 수 있어, 찾고 싶은 이름이 안 나오면 이유도 알 수 없었다) */
    const hit = (g) => !q || String(g.name).toLowerCase().indexOf(q) >= 0
      || String(g.faction || '').toLowerCase().indexOf(q) >= 0;
    let list = st.gens.filter((g) => {
      /* v6.7 — '한국' 필터는 세력(faction)이 아니라 지역(SK.generalGroup)으로 거른다.
         연남생·유금필처럼 세력이 '재야'인데 region만 '한국'인 45명이 한국 필터에서
         통째로 빠져 있었다(올돌골은 남만 맹획군 소속이라 한국 인물이 아니다 — 그대로 제외).
         같은 사람이 두 칩에 겹쳐 보이지 않게 '재야' 칩에서는 한국 인물을 뺀다. */
      if (cdx.fac !== '전체') {
        const fac = String(g.faction || '재야');
        const kr = SK.generalGroup(g) === '한국';
        if (cdx.fac === '한국') { if (!kr) return false; }
        else if (cdx.fac === '재야') { if (fac !== '재야' || kr) return false; }
        else if (fac !== cdx.fac) return false;
      }
      if (cdx.tier !== '전체' && String(g.tier) !== cdx.tier) return false;
      return hit(g);
    });
    const order = { S: 0, A: 1, B: 2, C: 3 };
    /* v5.16 — 수집한 인물을 먼저 보여 준다 (모은 보람이 바로 보이게) */
    const gotOf = (g) => (store.g[String(g.id)] ? 0 : 1);
    list.sort((a, b) => (gotOf(a) - gotOf(b)) || ((order[a.tier] ?? 4) - (order[b.tier] ?? 4)) || String(a.name).localeCompare(String(b.name)));
    cdx.lastCount = list.length;
    const shown = list.slice(0, cdx.limit);
    const cells = shown.map((g) => {
      const got = !!store.g[String(g.id)];
      const cls = SK.genClass(g);
      const cname = (SK.CLASSES[cls] && SK.CLASSES[cls].name) || g.job || '';
      /* v6.4e — 도감 전체 열람: 미수집 장수도 실제 초상·이름·병과·세력을 그대로 보여 주고,
         누르면 openCodexGen 상세가 열린다. 보유 여부는 초상 위 작은 ✓ 배지로만 구분한다. */
      const name = g.name;
      const sub = `${cname} · ${String(g.faction || '재야')}`;
      return `<button class="cdx-cell ${got ? 'got' : ''} t${g.tier}" data-gid="${g.id}" aria-label="${name} · ${sub}${got ? ' · 보유' : ''}">
        <span class="cdx-face"><img class="${SK.tcls(g)}" src="${SK.ptSrc(SK.genPortrait(g))}" alt="" loading="lazy"><i class="cdx-tier">${g.tier}</i>${got ? '<i class="cdx-own">✓</i>' : ''}</span>
        <b class="cdx-name">${name}</b>
        <small>${sub}</small>
      </button>`;
    }).join('');
    const more = list.length > shown.length
      ? `<button class="cdx-more" data-more="1">${fmt(list.length - shown.length)}명 더 보기</button>` : '';
    return `<div class="cdx-grid">${cells || '<p class="tr-empty">조건에 맞는 장수가 없습니다.</p>'}</div>${more}`;
  }

  function codexTreRows(st) {
    const store = st.store;
    const q = (cdx.q || '').trim().toLowerCase();
    /* v5.33 — 보물도 이름·효과·획득 경로로 찾는다 ('기절' → 그 효과가 붙은 보물들) */
    const hit = (t) => !q || String(t.name).toLowerCase().indexOf(q) >= 0
      || String(t.effect || '').toLowerCase().indexOf(q) >= 0
      || String(t.dropHint || '').toLowerCase().indexOf(q) >= 0;
    let list = st.tres.filter((t) => {
      if (cdx.type !== '전체' && String(t.type) !== cdx.type) return false;
      if (cdx.grade !== '전체' && String(t.grade) !== cdx.grade) return false;
      return hit(t);
    });
    const order = { '전설': 0, '영웅': 1, '희귀': 2, '일반': 3 };
    const gotOf = (t) => (store.t[String(t.id)] ? 0 : 1);
    list = list.slice().sort((a, b) => (gotOf(a) - gotOf(b)) || ((order[a.grade] ?? 3) - (order[b.grade] ?? 3)) || String(a.name).localeCompare(String(b.name)));
    cdx.lastCount = list.length;
    const shown = list.slice(0, cdx.limit);
    const rows = shown.map((t) => {
      const got = !!store.t[String(t.id)];
      /* v5.32 — 얻지 못한 보물도 획득 경로(dropHint)를 보여 준다. 예전에는 도감에
         이름·효과만 있고 '어디서 나오는지'가 어디에도 적히지 않았다.
         v5.33 — 검색으로 찾아낸 보물은 이름을 그대로 보여 준다. */
      /* v5.33 — 힌트가 '지역·사건'만 말하던 72종도 어느 성·지역에서 노릴지 보인다 */
      /* v6.4e — 보물 도감 전체 열람: 미수집 보물도 이름·종류·효과·능력치·획득 경로를 그대로 보여 준다 */
      const name = t.name;
      const hint = t.dropHint ? `획득 경로 — ${t.dropHint}` : '';
      const where = SK.treasurePathText ? SK.treasurePathText(t) : '';
      const tst = SK.treasureStats ? (SK.treasureStats(t) || {}) : {};
      const statTxt = TRE_STAT_MAP.filter(([k]) => tst[k]).map(([k, n]) => `${n} ${tst[k] > 0 ? '+' : ''}${tst[k]}`).join(' · ');
      return `<div class="cdx-row ${got ? 'got' : ''}" data-tid="${t.id}" role="button" tabindex="0" style="--gc:${SK.GRADE_COLOR[t.grade] || '#9a8a66'}">
        <span class="cdx-gd">${t.grade}</span>
        <div><b>${name}</b><small>${t.type}${t.effect ? ` · ${t.effect}` : ''}</small>${statTxt ? `<em class="cdx-stat-line">능력치 ${statTxt}</em>` : ''}${hint ? `<em class="cdx-hint">${hint}</em>` : ''}${where ? `<em class="cdx-where">노릴 곳 — ${where}</em>` : ''}</div>
        <em class="cdx-check" title="${got ? '보유' : '미보유'}">${got ? '✓' : '·'}</em>
      </div>`;
    }).join('');
    const more = list.length > shown.length
      ? `<button class="cdx-more" data-more="1">${fmt(list.length - shown.length)}종 더 보기</button>` : '';
    return `<div class="cdx-list">${rows || '<p class="tr-empty">조건에 맞는 보물이 없습니다.</p>'}</div>${more}`;
  }

  function codexBody(st) {
    if (cdx.tab === 'tre') return codexTreRows(st);
    return codexGenCells(st);
  }
  function codexChips(list, cur, kind) {
    return list.map((v) => `<button class="cdx-chip ${v === cur ? 'on' : ''}" data-f="${kind}" data-v="${v}">${v}</button>`).join('');
  }
  /* v5.33 — 도감 검색창 (인물·보물 공통). 탭을 바꿀 때만 다시 그려 입력 중 포커스가 날아가지 않는다 */
  function codexSearchBar() {
    const ph = cdx.tab === 'tre'
      ? '보물 이름·효과로 찾기 — 예: 청룡언월도, 기절'
      : '장수 이름으로 찾기 — 예: 이순신, 조조';
    return `<span class="cs-ico" aria-hidden="true">🔍</span>
      <input id="cdx-q" type="search" autocomplete="off" enterkeyhint="search" placeholder="${ph}" value="${String(cdx.q || '').replace(/"/g, '&quot;')}" aria-label="도감 검색">
      <button id="cdx-q-clear" type="button" aria-label="검색어 지우기" ${cdx.q ? '' : 'hidden'}>✕</button>`;
  }
  function codexRefresh(m) {
    const st = codexStats();
    const body = m.el.querySelector('#cdx-body');
    const tabs = m.el.querySelector('.cdx-tabs');
    const info = m.el.querySelector('#cdx-qinfo');
    if (tabs) {
      tabs.innerHTML = `<button class="cdx-tab ${cdx.tab === 'gen' ? 'on' : ''}" data-ct="gen">인물 도감 <b>${st.gHave}/${st.gens.length}</b><em>${st.gPct.toFixed(1)}%</em></button>
        <button class="cdx-tab ${cdx.tab === 'tre' ? 'on' : ''}" data-ct="tre">보물 도감 <b>${st.tHave}/${st.tres.length}</b><em>${st.tPct.toFixed(1)}%</em></button>`;
      tabs.querySelectorAll('[data-ct]').forEach((b) => {
        b.onclick = () => { cdx.tab = b.dataset.ct; cdx.q = ''; cdx.limit = CDX_PAGE; m._qTab = null; codexRefresh(m); };
      });
    }
    const bar = m.el.querySelector('#cdx-search');
    if (bar && m._qTab !== cdx.tab) {
      m._qTab = cdx.tab;
      bar.innerHTML = codexSearchBar();
      const inp = bar.querySelector('#cdx-q');
      const clr = bar.querySelector('#cdx-q-clear');
      const paint = () => { if (clr) clr.hidden = !(cdx.q || '').trim(); };
      if (inp) {
        inp.oninput = () => { cdx.q = inp.value; cdx.limit = CDX_PAGE; paint(); render(); };
        inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } };
      }
      if (clr) clr.onclick = () => { cdx.q = ''; if (inp) inp.value = ''; cdx.limit = CDX_PAGE; paint(); render(); if (inp) inp.focus(); };
    }
    function render() {
      if (!body) return;
      if (cdx.tab === 'gen') {
        body.innerHTML = `${codexBar('인물 수집', st.gHave, st.gens.length, st.gPct)}
          <div class="cdx-filters"><div>${codexChips(GEN_FACS, cdx.fac, 'fac')}</div><div>${codexChips(TIERS, cdx.tier, 'tier')}</div></div>
          ${codexGenCells(st)}`;
      } else {
        /* v5.81 — 보물 구성(한국 : 삼국지)을 도감에서 바로 보여 준다 */
        const krN = (SK.TREASURES || []).filter((t) => t.origin === 'korea').length;
        const skN = (SK.TREASURES || []).filter((t) => t.origin === 'threeKingdoms').length;
        const originLine = `<p class="cdx-origin">한국 보물 <b>${krN}</b>종 · 삼국지 보물 <b>${skN}</b>종 — 합 <b>${krN + skN}</b>종</p>`;
        body.innerHTML = `${codexBar('보물 수집', st.tHave, st.tres.length, st.tPct)}
          ${originLine}
          ${treasureSetStripHtml()}
          <div class="cdx-filters"><div class="cdx-types">${codexChips(TRE_TYPES, cdx.type, 'type')}</div><div>${codexChips(TRE_GRADES, cdx.grade, 'grade')}</div></div>
          ${codexTreRows(st)}`;
      }
      body.querySelectorAll('[data-f]').forEach((b) => {
        b.onclick = () => { cdx[b.dataset.f] = b.dataset.v; cdx.limit = CDX_PAGE; render(); };
      });
      const more = body.querySelector('[data-more]');
      if (more) more.onclick = () => { cdx.limit += CDX_PAGE; render(); };
      body.querySelectorAll('[data-gid]').forEach((b) => {
        b.onclick = () => { if (!b.disabled) openCodexGen(Number(b.dataset.gid)); };
      });
      /* v5.75 — 보물 세트 요약 → 세트 효과 창 */
      body.querySelectorAll('[data-tsx-open]').forEach((b) => { b.onclick = () => openTreasureSets(); });
      /* v5.32 — 보물 줄을 누르면 효과·획득 경로를 크게 본다 */
      body.querySelectorAll('[data-tid]').forEach((row) => {
        row.onclick = () => openCodexTre(Number(row.dataset.tid));
      });
      if (info) {
        const q = (cdx.q || '').trim();
        const n = cdx.lastCount || 0;
        const unit = cdx.tab === 'gen' ? '명' : '종';
        info.textContent = q ? `‘${q}’ — ${fmt(n)}${unit}` : '';
        info.hidden = !q;
      }
    }
    render();
  }


  /* v5.50 — 보관 중인 보물 한 점 상세 (장수 명부 → 보물 → '보관 중인 보물' 칩을 누를 때).
     등급·부위·능력치 보너스·특수 효과를 한 화면에 보여 주고 [확인]으로 닫는다. */
  function openStoredTreasure(tid) {
    const t = SK.TREASURE_BY_ID[tid];
    if (!t) return;
    const slot = SK.SLOT_NAMES[SK.treasureSlot(t)] || t.type || '보조';
    const st = SK.treasureStats(t) || {};
    const statMap = [['war', '무력'], ['intel', '지력'], ['leadership', '통솔'], ['charm', '매력'], ['politics', '정치'], ['move', '이동'], ['rng', '사거리']];
    const stats = statMap.filter(([k]) => st[k]).map(([k, n]) => `${n} ${st[k] > 0 ? '+' : ''}${st[k]}`);
    const gc = SK.GRADE_COLOR[t.grade] || '#8a6a2a';
    const holders = ((SK.state && SK.state.heroes) || [])
      .filter((h) => Object.values(h.equip || {}).includes(t.id)).map((h) => h.name);
    SK.modal({
      kicker: `보관 중인 보물 · ${t.grade}`, title: t.name,
      body: `<div class="tr-det">
        <div class="tr-det-top">
          <span class="tr-gd" style="--gc:${gc}">${t.grade}</span>
          <b>${t.type || slot}</b><em>${slot} 슬롯</em>
        </div>
        ${stats.length ? `<p class="tr-det-stat">${stats.join(' · ')}</p>` : '<p class="tr-det-stat none">능력치 보너스 없음</p>'}
        <p class="tr-det-effect">${t.effect || '특수 효과 없음'}</p>
        <p class="tr-det-hint">${holders.length
          ? `${holders.join(' · ')} 님이 장착 중입니다.`
          : `지금은 보물고에 있습니다. [장수 명부 → 장수 → 관리]에서 같은 부위(${slot})와 바꿔 장착할 수 있습니다.`}</p>
      </div>`,
      actions: [{ label: '확인', primary: true }],
    });
  }
  SK.openStoredTreasure = openStoredTreasure;

  function openCodexGen(gid) {
    const g = SK.GEN_BY_ID[gid];
    if (!g) return;
    const s = SK.state;
    const cls = SK.genClass(g);
    const cname = (SK.CLASSES[cls] && SK.CLASSES[cls].name) || g.job || '';
    const hero = (s && s.heroes || []).find((h) => h.genId === gid) || null;
    const mine = !!hero;
    const jailed = (s && s.prisoners || []).some((r) => r.gid === gid);
    /* v6.4e — 도감 전체 열람으로 미보유 장수도 상세가 열리므로, 기록도 '미보유'로 정직하게 적는다 */
    const got = !!codexRead().g[String(gid)];
    const stat = (k, v) => `<span class="cdx-stat"><i>${k}</i><b>${v == null ? '-' : v}</b></span>`;
    /* v5.32 — 전원 열전: 이름 전용 대사가 없어도 병종·등급 대사로 697명 모두 한 줄이 남는다 */
    const gag = SK.gagOf ? SK.gagOf(g.name, cls, g.tier) : '';
    /* v6.5 — 도감에는 생년월일·나이·등장연도를 적지 않는다. 지금 어디에 있는지만 한 줄로 남긴다 */
    const where = mine && hero.city && SK.CITY[hero.city] ? `${SK.CITY[hero.city].name} 주둔` : '';
    const meta = where;
    SK.modal({
      kicker: `인물 도감 · ${g.tier}급 ${cname}`,
      title: g.name,
      body: `<div class="cdx-detail">
        <img class="${SK.tcls(g)}" src="${SK.ptSrc(SK.genPortrait(g))}" alt="">
        <div class="cdx-detail-main">
          <p class="cdx-detail-tag">${String(g.faction || '재야')} · ${cname}${mine ? ' · <b>내 장수</b>' : jailed ? ' · <b>억류 중</b>' : got ? ' · 조우 기록' : ' · 미보유'}</p>
          <div class="cdx-stats">${stat('통솔', g.leadership)}${stat('무력', g.war)}${stat('지력', g.intel)}${stat('정치', g.politics)}${stat('매력', g.charm)}</div>
          <p class="cdx-detail-skill">${g.skill ? `고유특기 — <b>${g.skill}</b>` : '고유특기 없음'}</p>
          ${gag ? `<p class="cdx-detail-story">“${gag}”</p>` : ''}
          ${meta ? `<p class="cdx-detail-meta">${meta}</p>` : ''}
        </div>
      </div>`,
      actions: [{ label: '닫기', primary: true }],
    });
  }

  /* v5.32 — 보물 한 점 자세히: 효과 수치·장착 부위·획득 경로 */
  function openCodexTre(tid) {
    const t = SK.TREASURE_BY_ID[tid];
    if (!t) return;
    const s = SK.state;
    const got = !!codexRead().t[String(tid)];
    const slot = SK.SLOT_NAMES[SK.treasureSlot(t)] || '병법서';
    const st = SK.treasureStats(t);
    const statTxt = TRE_STAT_MAP.filter(([k]) => st[k]).map(([k, n]) => `${n} ${st[k] > 0 ? '+' : ''}${st[k]}`).join(' · ');
    const owners = ((s && s.heroes) || []).filter((h) => Object.values(h.equip || {}).includes(tid)).map((h) => h.name);
    const inStore = ((s && s.treasures) || []).includes(tid);
    const hold = owners.length ? `${owners.join(' · ')} 장착` : inStore ? '보물고에 보관 중' : (got ? '이전에 손에 넣었던 보물' : '아직 얻지 못했습니다');
    SK.modal({
      kicker: `보물 도감 · ${t.grade} ${slot} · ${t.originName || (t.origin === 'korea' ? '한국' : '삼국지')}`,
      /* v6.4e — 도감 전체 열람: 미수집 보물도 이름·효과·능력치를 그대로 보여 준다 */
      title: t.name,
      body: `<div class="cdx-tre">
        <div class="cdx-tre-top"><span class="cdx-gd" style="--gc:${SK.GRADE_COLOR[t.grade] || '#9a8a66'}">${t.grade}</span>
          <b>${t.type}</b><em>${hold}</em><em class="cdx-origin-tag">${t.origin === 'korea' ? '한국' : '삼국지'}</em></div>
        <p class="cdx-tre-effect">${t.effect || '효과 없음'}</p>
        <p class="cdx-tre-stat">${statTxt ? `능력치 ${statTxt}` : '능력치 보너스 없음'}</p>
        <p class="cdx-tre-hint"><b>획득 경로</b> ${t.dropHint || '어디서 나오는지 알려지지 않았습니다.'}</p>
        <p class="cdx-tre-where"><b>노릴 곳</b> ${SK.treasurePathText ? SK.treasurePathText(t, true) : '전투·탐색'}<br><small>${((SK.treasureWhere ? SK.treasureWhere(t) : { regions: [], cities: [] }).regions.length || (SK.treasureWhere ? SK.treasureWhere(t) : { cities: [] }).cities.length)
          ? '그 지역 성에서 [탐색]을 돌리거나 그곳 성을 공격해 이기면 나올 확률이 오릅니다(지역 일치 4~8배).'
          : '지역 힌트가 따로 없는 보물입니다 — 어느 성에서든 [탐색]이나 전투 보상으로 나옵니다.'}</small></p>
      </div>`,
      actions: [{ label: '닫기', primary: true }],
    });
  }

  function openCodex(tab) {
    if (tab) cdx.tab = tab;
    cdx.limit = CDX_PAGE;
    const st = codexStats();
    const m = SK.modal({
      kicker: '도감', title: '수집 기록', wide: true,
      body: `<p class="talent-note">내 장수로 맞이했거나 전장·주점에서 마주친 인물, 그리고 손에 넣은 보물을 기록합니다. <b>기록은 다음 회차에도 이어집니다.</b></p>
        <div class="cdx-tabs"></div>
        <div class="cdx-search" id="cdx-search"></div>
        <div class="cdx-qinfo" id="cdx-qinfo" hidden></div>
        <div class="cdx-body" id="cdx-body"></div>`,
      actions: [{ label: '닫기', primary: true }],
    });
    m.st = st;
    codexRefresh(m);
    return m;
  }
  SK.openCodex = openCodex;


  /* 태수 임명 — 정치·통솔이 높은 장수가 내정과 징병을 끌어올린다
     v5.14 — 건물 배속과 같이 적합도(정치 60% + 통솔 40%) 순으로 세우고 상위 2명에게 [추천] */
  function govScore(g) { return effStat(g, 'pol') * 0.6 + effStat(g, 'tong') * 0.4; }
  function openGovernorPick(cityId) {
    const cs = SK.state.cities[cityId];
    const lord = SK.factionInfo(PF()).lord;
    const all = cityGens(cityId);
    const lordHero = all.find((g) => g.name === lord) || null;
    const gens = lordHero ? [lordHero].concat(all.filter((g) => g.uid !== lordHero.uid)) : all;
    if (!gens.length) { SK.toast('이 성에 태수로 앉힐 장수가 없습니다.'); return; }
    const score = govScore;
    /* v5.14 — 군주가 앉은 성이라도 나머지는 적합도 순으로 (군주는 맨 위 고정) */
    const list = lordHero
      ? [lordHero].concat(gens.filter((g) => g.uid !== lordHero.uid).sort((a, b) => score(b) - score(a) || String(a.name).localeCompare(String(b.name))))
      : gens.slice().sort((a, b) => score(b) - score(a) || String(a.name).localeCompare(String(b.name)));
    const rows = list.map((g, i) => `<button class="target-card" data-uid="${g.uid}">
      <img class="tc-portrait ${SK.tcls(g)}" src="${SK.ptSrc(g.portrait)}" alt="">
      <div class="tc-main"><b>${g.name}${i < 2 ? ' <em class="duty-reco">추천</em>' : ''}${cs.governor === g.uid ? ' <em>태수</em>' : ''}${g.name === lord ? ' <em>군주</em>' : ''}</b>
        <span>${SK.CLASSES[g.cls].name} · Lv.${g.lv} · 적합도 ${Math.round(score(g))}</span></div>
      <div class="tc-troops"><span>정치 ${Math.round(effStat(g, 'pol'))} · 통솔</span><b>${Math.round(effStat(g, 'tong'))}</b></div>
      <span class="tc-go">▸</span>
    </button>`).join('');
    const m = SK.modal({
      kicker: `${CITY[cityId].name} 인사`,
      title: '태수로 임명할 장수',
      body: `<p class="talent-note">${lordHero ? `군주 <b>${lordHero.name}</b>${hasBatchim(lordHero.name) ? '이' : '가'} 이 성에 주둔하고 있어 친히 다스립니다. 군주가 있는 동안에는 다른 장수를 태수로 앉힐 수 없습니다.` : '태수의 정치·통솔이 높을수록 개간·상업·성벽 보수·민심 위로가 잘 되고, 징병도 많이 모입니다. <b>정치 60% + 통솔 40%</b> 순으로 세우고 상위 2명에게 <em class="duty-reco">추천</em>을 달았습니다.'} 달이 바뀔 때 남은 행동으로 내정을 맡깁니다(수도는 [수도 자동 내정]을 켴 때만).</p><div class="target-list">${rows}</div>`,
      actions: [{ label: '취소' }],
      wide: true,
    });
    m.el.querySelectorAll('.target-card').forEach((b) => {
      b.onclick = () => {
        const pickUid = b.dataset.uid;
        const pick = gens.find((g) => g.uid === pickUid);
        if (lordHero && pickUid !== lordHero.uid) {
          SK.toast(`군주 ${josa(lordHero.name, 'i')} 주둔한 성은 군주가 친히 다스립니다. 군주를 옮기면 다른 장수에게 맡길 수 있습니다.`);
          return;
        }
        cs.governor = pickUid;
        SK.save();
        m.close();
        const g = SK.state.heroes.find((h) => h.uid === cs.governor);
        SK.toast(`${josa(g.name, 'eul')} 태수로 임명했습니다.`);
        SK.openCity(cityId);
      };
    });
  }
  SK.openGovernorPick = openGovernorPick;
  SK.openAdvisorPick = openAdvisorPick;

  /* v5.14 — 군사는 지력 60% + 매력 40%가 높은 순, 상위 2명에게 [추천] */
  function advScore(g) { return effStat(g, 'ji') * 0.6 + effStat(g, 'cha') * 0.4; }
  function openAdvisorPick(cityId) {
    const cs = SK.state.cities[cityId];
    const lord = SK.factionInfo(PF()).lord;
    const gens = cityGens(cityId).filter((g) => g.name !== lord);
    if (!gens.length) { SK.toast('이 성에 군사로 앉힐 장수가 없습니다. (군주는 군사를 겸하지 않습니다)'); return; }
    const score = advScore;
    const list = gens.slice().sort((a, b) => score(b) - score(a) || String(a.name).localeCompare(String(b.name)));
    const rows = list.map((g, i) => `<button class="target-card" data-uid="${g.uid}">
      <img class="tc-portrait ${SK.tcls(g)}" src="${SK.ptSrc(g.portrait)}" alt="">
      <div class="tc-main"><b>${g.name}${i < 2 ? ' <em class="duty-reco">추천</em>' : ''}${cs.advisor === g.uid ? ' <em>군사</em>' : ''}</b>
        <span>${SK.CLASSES[g.cls].name} · Lv.${g.lv} · 적합도 ${Math.round(score(g))}</span></div>
      <div class="tc-troops"><span>지력 ${Math.round(effStat(g, 'ji'))} · 매력</span><b>${Math.round(effStat(g, 'cha'))}</b></div>
      <span class="tc-go">▸</span>
    </button>`).join('');
    const m = SK.modal({
      kicker: `${CITY[cityId].name} 인사`,
      title: '군사로 임명할 장수',
      body: `<p class="talent-note">지력과 매력이 높은 장수가 좋은 조언을 하고 징병·등용을 돕습니다. <b>지력 60% + 매력 40%</b> 순으로 세우고 상위 2명에게 <em class="duty-reco">추천</em>을 달았습니다. 조언은 행동력을 쓰지 않습니다.</p><div class="target-list">${rows}</div>`,
      actions: [{ label: '취소' }],
      wide: true,
    });
    m.el.querySelectorAll('.target-card').forEach((b) => {
      b.onclick = () => {
        cs.advisor = b.dataset.uid;
        SK.save();
        m.close();
        const g = SK.state.heroes.find((h) => h.uid === cs.advisor);
        SK.toast(`${josa(g.name, 'eul')} 군사로 임명했습니다.`);
        SK.openCity(cityId);
      };
    });
  }

  /* v5.26 — 위임 내정도 태수 자동 내정처럼 같은 일을 한 달에 한두 번으로 묶는다.
     (예전에는 장수 10명이 모두 '징병'을 골라 한 번에 +13,000 병력이 나왔다) */
  function chooseDelegatedAction(cityId, done) {
    const s = SK.state;
    const cs = s.cities[cityId];
    const cap = cityCap(cs);
    const n = done || {};
    const once = (k) => !n[k];
    const trNow = Math.round(cs.train == null ? 50 : cs.train);
    if (cs.troops < cap * 0.7 && s.gold >= 150 && s.food >= 120 && cs.pop > 12000 && once('recruit')) return 'recruit';
    /* v5.56 — 징병으로 훈련도가 내려갔거나 72 아래면 훈련을 먼저 챙긴다 */
    if ((cs.trainAlert || trNow < 72) && s.gold >= 80 && once('train')) return 'train';
    /* v6.14b — 시설 상한에 닿은 내정(개간·상업·보수)은 고르지 않는다 */
    if (cs.def < 65 && s.gold >= 120 && once('repair') && !domActBlocked(cs, 'repair')) return 'repair';
    if (s.food < upkeepOf(s) * 4 && s.gold >= 100 && once('farm') && !domActBlocked(cs, 'farm')) return 'farm';   // v5.4 — 유지비 4개월치 아래면 비상 개간
    if (s.gold < 6000 && s.food >= 80 && (n.trade || 0) < 2 && !domActBlocked(cs, 'trade')) return 'trade';
    if (cs.def < 92 && s.gold >= 120 && once('repair') && !domActBlocked(cs, 'repair')) return 'repair';
    if (s.gold >= 80 && once('train')) return 'train';
    if (cs.loyalty < 70 && s.gold >= 100 && once('comfort')) return 'comfort';
    if (s.gold >= 100 && (n.farm || 0) < 2 && !domActBlocked(cs, 'farm')) return 'farm';
    return null;
  }

  SK.openOffice = openOffice;
  /* v5.56 — 검수용: 내정 AI가 다음에 고를 일과 위임 태수의 선택을 그대로 돌려준다 */
  SK.debugAI = {
    auto: (cityId, done) => chooseAutoAction(cityId, done || {}),
    delegated: (cityId, done) => chooseDelegatedAction(cityId, done || {}),
    lowTrain: (cityId) => {
      const cs = SK.state.cities[cityId];
      const t = Math.round(cs.train == null ? 50 : cs.train);
      return { train: t, alert: !!cs.trainAlert, pct: trainPctTxt(t) };
    },
  };

  /* 달이 바뀔 때 태수가 남은 행동으로 고르는 내정 — 태수 위임 방침에 따라 순서가 달라진다 */
  function chooseAutoAction(cityId, done) {
    const s = SK.state;
    const cs = s.cities[cityId];
    const cap = cityCap(cs);
    const n = done || {};
    if (s.gold < 200) return null;                       // 군자금은 남겨 둔다
    const pol = policyOf(cs);
    const lowFood = s.food < upkeepOf(s) * 5;
    const poor = s.gold < 5000;
    const thin = cs.troops < cap * 0.75;
    const canRecruit = s.gold >= 150 && s.food >= 120 && cs.pop > 12000 && cs.troops < cap * 0.98;
    /* v5.56 — 징병 직후(trainAlert) 또는 훈련도 72 미만이면 태수가 훈련을 먼저 챙긴다 */
    const trainNow = Math.round(cs.train == null ? 50 : cs.train);
    const lowTrain = trainNow < 72 || !!cs.trainAlert;
    const weakWall = cs.def < 70;
    const rows = {
      balanced: [
        [cs.loyalty < 55 && s.gold >= 100 && !n.comfort, 'comfort'],
        [thin && canRecruit && !n.recruit, 'recruit'],
        [lowTrain && s.gold >= 80 && !n.train, 'train'],
        [weakWall && s.gold >= 120 && !n.repair, 'repair'],
        [lowFood && s.gold >= 100 && (n.farm || 0) < 2, 'farm'],
        [poor && s.food >= 80 && (n.trade || 0) < 2, 'trade'],
        [cs.def < 95 && s.gold >= 120 && !n.repair, 'repair'],
        [cs.loyalty < 70 && s.gold >= 100 && !n.comfort, 'comfort'],
        [s.gold >= 100 && (n.farm || 0) < 2, 'farm'],
        [s.food >= 80 && (n.trade || 0) < 2, 'trade'],
      ],
      trade: [
        [cs.loyalty < 45 && s.gold >= 100 && !n.comfort, 'comfort'],
        [cs.def < 55 && s.gold >= 120 && !n.repair, 'repair'],
        [s.food >= 80 && (n.trade || 0) < 2, 'trade'],
        [thin && canRecruit && !n.recruit, 'recruit'],
        [lowTrain && s.gold >= 80 && !n.train, 'train'],
        [lowFood && s.gold >= 100 && (n.farm || 0) < 1, 'farm'],
        [cs.loyalty < 65 && s.gold >= 100 && !n.comfort, 'comfort'],
      ],
      farm: [
        [cs.loyalty < 65 && s.gold >= 100 && !n.comfort, 'comfort'],
        [s.gold >= 100 && (n.farm || 0) < 2, 'farm'],
        [thin && canRecruit && !n.recruit, 'recruit'],
        [lowTrain && s.gold >= 80 && !n.train, 'train'],
        [weakWall && s.gold >= 120 && !n.repair, 'repair'],
        [s.food >= 200 && s.gold < 4000 && (n.trade || 0) < 1, 'trade'],
      ],
      war: [
        [thin && canRecruit && !n.recruit, 'recruit'],
        [lowTrain && s.gold >= 80 && !n.train, 'train'],
        [cs.def < 85 && s.gold >= 120 && !n.repair, 'repair'],
        [cs.loyalty < 50 && s.gold >= 100 && !n.comfort, 'comfort'],
        [lowFood && s.gold >= 100 && (n.farm || 0) < 1, 'farm'],
      ],
      supply: [
        [cs.loyalty < 60 && s.gold >= 100 && !n.comfort, 'comfort'],
        [lowTrain && s.gold >= 80 && !n.train, 'train'],
        [lowFood && s.gold >= 100 && (n.farm || 0) < 1, 'farm'],
        [s.food >= 120 && s.gold < 4500 && (n.trade || 0) < 1, 'trade'],
      ],
    }[pol] || [];
    /* v5.56 — 징병으로 훈련도가 내려갔거나(trainAlert) 65 밑으로 떨어졌다면, 무엇보다 먼저 훈련을 챙긴다.
       (단, 민심이 급하게 무너진 성은 백성 위로를 먼저 둔다) */
    const urgentTrain = (cs.trainAlert || trainNow < 65) && s.gold >= 80 && !n.train;
    if (urgentTrain) {
      const at = (rows[0] && rows[0][1] === 'comfort' && rows[0][0]) ? 1 : 0;
      rows.splice(at, 0, [true, 'train']);
    }
    const hit = rows.find((r) => r[0] && !domActBlocked(cs, r[1]));
    return hit ? hit[1] : null;
  }

  /* 위임 성 태수 자동 증축 — 경험이 찬 시설을 금이 닿는 만큼 올린다.
     v5.50 — 예전에는 남기는 금을 400으로 크게 잡아, 금 1,014가 있어도 Lv.1→2(350)조차
     올리지 못하는 일이 있었다(사용자 제보: '영안' 6칸이 다 준비됐는데 방치).
     남기는 금은 100으로 낮추고, 수입이 큰 시설(시장·병원·병영·순활소…)부터
     한 달에 최대 2칸까지 올린다. */
  const AUTO_UPGRADE_RESERVE = 100;
  const AUTO_UPGRADE_MAX = 2;
  const AUTO_UP_PRIORITY = { market: 0, farm: 1, barracks: 2, patrol: 3, training: 4, wall: 5, tavern: 6, lab: 7 };
  function pickAutoUpgrade(cs, s, used) {
    if (!cs || !Array.isArray(cs.slots)) return null;
    let best = null;
    cs.slots.forEach((sl) => {
      if (!sl.key || sl.lv >= 5) return;
      if (used && used.indexOf(sl) >= 0) return;
      if ((sl.exp || 0) < slotExpNeed(sl.lv)) return;
      const cost = buildCost(sl, cityIdOf(cs));
      if (s.gold - cost < AUTO_UPGRADE_RESERVE) return;
      const pri = AUTO_UP_PRIORITY[sl.key] != null ? AUTO_UP_PRIORITY[sl.key] : 8;
      const r = (sl.exp || 0) / slotExpNeed(sl.lv) + sl.lv * 0.01;
      if (!best || pri < best.pri || (pri === best.pri && r > best.r)) {
        best = { sl, cost, r, pri, name: (SLOT_DEFS[sl.key] || {}).name || sl.key };
      }
    });
    return best;
  }

  /* v5.50 — 위임 거점 보고에 쓰는 행동 이름 (CMDS의 짧은 이름 대신 화면에 익숙한 말로) */
  const AUTO_ACT_NAME = { farm: '개간', trade: '상업', recruit: '징병', train: '훈련', repair: '성벽 보수', comfort: '백성 위로', supply: '수송', upgrade: '증축' };

  /* 태수 자동 내정 — 태수(또는 수도의 군주)가 앉은 성에서 움직인다.
     v5.66 — 수도(본성)도 [수도 자동 내정]을 켜면 달마다 자동으로 내정한다.
       · 기본값은 꺼짐 — 초반 튜토리얼과 군자금을 해치지 않게.
       · 켜면 태수 자동 내정과 같은 규칙(증축 → 방침별 순서)을 수도의 군주·대기 장수가 수행한다.
     v5.50 — 이번 달에 태수가 실제로 한 일(또는 아무 일도 못 한 이유)을 한 일마다
     이름·수치로 남겨 월정산 '위임 거점 보고'에 그대로 넘긴다. 한 일이 없는 성도
     한 줄 남겨서 '보고가 빠진 것처럼' 보이지 않게 한다. */
  function runAutoDomestic(s) {
    const out = [];
    SK.CITY_LIST.forEach((c) => {
      const isCap = c.id === s.playerCapital;
      if (isCap && !s.capitalAuto) return;
      const cs = s.cities[c.id];
      if (!cs || cs.owner !== PF()) return;
      if (cs.auto === false) return;
      const gov = officerOf(c.id, 'gov');
      if (!gov) return;
      s.purseCity = c.id;          // v5.11 — 이 성 금고로 내정한다
      const pol = policyOf(cs);
      const acts = [];
      const upActs = [];
      const done = {};
      let idle = null;
      /* v5.7 — 태수가 스스로 증축. v5.50 — 내정보다 **먼저** 증축한다.
         (예전엔 개간·징병으로 금을 쓴 뒤라, 금 1,014가 있어도 Lv.2(700) 증축이 막혔다)
         한 달 최대 2칸, 시장·농원·병영·순찰소… 순서. */
      const upUsed = [];
      for (let u = 0; u < AUTO_UPGRADE_MAX; u++) {
        const up = pickAutoUpgrade(cs, s, upUsed);
        if (!up) break;
        const from = up.sl.lv, to = from + 1;
        s.gold -= up.cost;
        up.sl.exp = Math.max(0, (up.sl.exp || 0) - slotExpNeed(from));
        up.sl.lv = to;
        noteBuild(c.id, up.sl.key, from, to);
        upUsed.push(up.sl);
        upActs.push({ key: 'upgrade', name: '증축', short: `${up.name} Lv.${from}→${to} 완공 · 금 −${fmt(up.cost)}` });
      }
      let guard = 0;
      while (guard++ < 8) {
        const actor = cityGens(c.id).find((g) => !g.actedThisMonth && !SK.researchOf(g));
        if (!actor) { idle = '일할 장수가 남지 않았습니다'; break; }
        const key = chooseAutoAction(c.id, done);
        if (!key) {
          /* v6.14b — 시설 상한 때문에 할 일이 없어진 경우는 그 이유를 적는다 */
          const capHit = domCapIdleNote(cs);
          idle = (s.gold < 200) ? '군자금 200 미만이라 아껴 두었습니다' : (capHit || '지금 시킬 내정이 없습니다');
          break;
        }
        const name = AUTO_ACT_NAME[key] || (CMDS[key] && CMDS[key].name) || '내정';
        /* 칩에 '상업 상업 +6'처럼 같은 말이 두 번 찍히지 않게 다듬는다 */
        const tidy = (txt, nm) => {
          let t = String(txt || '').trim();
          ['성벽', '훈련도'].forEach((w) => { if (t.indexOf(w + ' ') === 0) t = t.slice(w.length).trim(); });
          if (nm && t.indexOf(nm + ' ') === 0) t = t.slice(nm.length).trim();
          return t || String(txt || '');
        };
        /* v5.50 — 한 일의 곁들임 수치도 칩에 붙인다 (개간=군량, 상업=금, 징병=민심 −)
           그래야 보고와 달마다 실제 변화가 어꺻나지 않는다 */
        const extraOf = (msg, keys) => {
          const tail = String(msg || '').split('—')[1] || '';
          const segs = tail.split(/\s*,\s*|\s*·\s*/).map((x) => x.trim()).filter(Boolean);
          const hit = segs.find((x) => keys.some((k) => x.indexOf(k) === 0));
          return hit ? hit.replace(/\s*-\s*/g, ' −') : '';
        };
        let res;
        if (key === 'comfort') {
          res = comfortCity(c.id, gov);
          if (!res.ok) { idle = '금이 모자라 백성 위로를 못 했습니다'; break; }
          res.exp = 6;
          res.short = `민심 +${res.gain}`;
        } else {
          res = CMDS[key].run(c.id, actor);
          if (res && res.short == null) res.short = res.hot || CMDS[key].name;
        }
        if (!res) { idle = '금·군량이 모자라 다음 내정을 못 했습니다'; break; }
        if (res.pending) break;
        done[key] = (done[key] || 0) + 1;
        actor.actedThisMonth = true;
        if (res.exp) SK.gainExp(actor, res.exp);
        let shortTxt = tidy(res.short, name);
        const extraKeys = { farm: ['군량'], trade: ['금'], recruit: ['민심'] }[key];
        if (extraKeys) { const ex = extraOf(res.msg, extraKeys); if (ex) shortTxt += ` · ${ex}`; }
        acts.push({ key, name, short: shortTxt });
      }
      /* v5.7 — 수송 중시: 남는 병력을 지정한 성으로 매달 보낸다
         v5.90 — 병력만이 아니라 금·군량도 함께 보낸다. 문턱도 낮춰(병력 150 · 금 200 · 군량 300)
         소도시에서도 실제 수송이 일어나게 했다. */
      if (pol === 'supply') {
        const to = cs.supplyTo;
        const dst = to && s.cities[to];
        const sent = [];
        if (dst && dst.owner === PF() && to !== c.id) {
          /* 병력 — 남기는 병력 35%(최소 500), 받는 성 상한까지 */
          const keep = Math.max(500, Math.floor(cityCap(cs) * 0.35));
          const spare = Math.floor((cs.troops || 0) - keep);
          const room = Math.max(0, cityCap(dst) - (dst.troops || 0));
          const troopSend = Math.min(spare, room);
          if (troopSend >= 150) {
            cs.troops = Math.max(0, (cs.troops || 0) - troopSend);
            dst.troops = (dst.troops || 0) + troopSend;
            sent.push(`병력 +${fmt(troopSend)}`);
          }
          /* 금 — 1,200을 남기고 절반 (200 이상일 때만) */
          if ((cs.gold || 0) > 1200) {
            const goldSend = Math.floor(((cs.gold || 0) - 1200) * 0.5);
            if (goldSend >= 200) {
              cs.gold -= goldSend;
              dst.gold = (dst.gold || 0) + goldSend;
              sent.push(`금 +${fmt(goldSend)}`);
            }
          }
          /* 군량 — 2,000을 남기고 절반 (300 이상일 때만) */
          if ((cs.food || 0) > 2000) {
            const foodSend = Math.floor(((cs.food || 0) - 2000) * 0.5);
            if (foodSend >= 300) {
              cs.food -= foodSend;
              dst.food = (dst.food || 0) + foodSend;
              sent.push(`군량 +${fmt(foodSend)}`);
            }
          }
        }
        if (sent.length) {
          acts.push({ key: 'supply', name: '수송', short: `${CITY[to].name} · ${sent.join(' · ')}` });
        } else if (!acts.length && !upActs.length && !idle) {
          idle = '보낼 잉여 병력·금·군량이 없습니다';
        }
      }
      acts.push(...upActs);        // 보고는 '한 일 먼저, 증축은 끝에'
      if (!acts.length && !idle && cs.slots && cs.slots.some((sl) => sl.key && sl.lv < 5 && (sl.exp || 0) >= slotExpNeed(sl.lv)))
        idle = '증축할 금이 모자랍니다';
      if (acts.length) SK.gainExp(gov, 8 * acts.length);
      out.push({
        city: CITY[c.id].name, cityId: c.id, gov: gov.name, govUid: gov.uid, capital: isCap,
        policy: POLICIES[pol].name, policyKey: pol, acts, idle,
      });
    });
    return out;
  }
  SK.runAutoDomestic = runAutoDomestic;

  /* v5.50 — 월정산 '위임 거점 보고'.
     태수가 앉은 성마다 성 이름 · 태수 · 방침을 머리에 두고, 이번 달에 실제로 한 일을
     작은 칩으로 늘어놓는다. 성이 많으면 4곳까지 펼치고 나머지는 접어 둔다
     (스크롤을 잡아먹지 않으면서도 보고가 빠진 성이 없게). */
  function govReportHtml(rows) {
    if (!rows || !rows.length) return '';
    const acted = rows.filter((r) => r.acts.length);
    const idle = rows.filter((r) => !r.acts.length);
    const order = acted.concat(idle);   // 일한 성을 먼저, 대기한 성을 뒤에
    const LIMIT = 4;
    const capN = rows.filter((r) => r.capital).length;
    const rowHtml = (r) => `<div class="mgc${r.acts.length ? '' : ' idle'}">
        <div class="mgc-head"><b>${r.city}</b>${r.capital ? '<i class="mgc-cap">수도</i>' : ''}<span>${r.gov}</span><i class="mgc-pol">${r.policy}</i></div>
        <div class="mgc-acts">${r.acts.length
          ? r.acts.map((a) => `<span class="mgc-chip"><i>${a.name}</i>${a.short}</span>`).join('')
          : `<span class="mgc-chip rest">대기 — ${r.idle || '한 일이 없습니다'}</span>`}</div>
      </div>`;
    const shown = order.slice(0, LIMIT).map(rowHtml).join('');
    const folded = order.slice(LIMIT).map(rowHtml).join('');
    return `<div class="mr-auto mr-gov">
        <p class="mr-auto-title">위임 거점 보고 <em>자동 내정 ${rows.length}곳 · 활동 ${acted.length}곳${capN ? ' · 수도 포함' : ''}</em></p>
        ${shown}
        ${folded ? `<details class="mgc-more"><summary>${order.length - LIMIT}곳 더 보기</summary>${folded}</details>` : ''}
      </div>`;
  }
  SK.govReportHtml = govReportHtml;

  /* v6.11 — 개별 성 군량 고갈 억울함 해소 (월정산 2단계).
     성별 순수지 계산 결과(rows)에서 적자 성을 찾아, 다른 내 성의 '잉여'에서
     모자란 만큼만 옮긴다. 기증 성은 [앞으로 4개월 유지비 + 1,500]을 남기고,
     길로 이어진 가까운 성을 먼저 본다(모자라면 먼 성에서도).
     성과 성 사이의 내부 이동이므로 세력 전체 창고 총량은 그대로다. */
  function relieveFoodShortage(rows) {
    const log = [];
    if (!rows || !rows.length) return log;
    const reserveOf = (r) => Math.max(1500, Math.round((r.up || 0) * 4));
    const deficits = rows.filter((r) => r.after < 0).sort((a, b) => a.after - b.after);
    if (!deficits.length) return log;
    deficits.forEach((d) => {
      let need = -d.after;
      if (need <= 0) return;
      const nb = (SK.allNeighbors ? SK.allNeighbors(d.c.id) : []) || [];
      const donors = rows.filter((r) => r !== d && (r.after - reserveOf(r)) >= 300)
        .sort((a, b) => {
          const na = nb.indexOf(a.c.id) >= 0 ? 0 : 1;
          const nbv = nb.indexOf(b.c.id) >= 0 ? 0 : 1;
          if (na !== nbv) return na - nbv;
          return (b.after - reserveOf(b)) - (a.after - reserveOf(a));
        });
      const parts = [];
      let moved = 0;
      donors.forEach((dn) => {
        if (need <= 0) return;
        const spare = dn.after - reserveOf(dn);
        if (spare < 300) return;
        const give = Math.min(need, spare);
        dn.after -= give;
        d.after += give;
        need -= give;
        moved += give;
        parts.push(`${dn.c.name} −${fmt(give)}`);
      });
      if (moved > 0) {
        log.push({
          to: d.c.name,
          toId: d.c.id,
          from: donors.slice(0, parts.length).map((x) => x.c.name).join(' · '),
          amount: moved,
          text: `군량 +${fmt(moved)}${parts.length ? ` (${parts.join(' · ')})` : ''}`,
        });
      }
    });
    return log;
  }
  SK.relieveFoodShortage = relieveFoodShortage;

  /* v5.11 — 성이 많아져도 피로하지 않게: 굶주리거나 금고가 빈 성은
     길로 이어진 여유 있는 내 성이 스스로 보급 수송한다 (태수 위임 공통 규칙). */
  function autoSupplyNeighbors(s, opts) {
    const rows = [];
    /* v6.11 — 긴급 보급(relieveFoodShortage)을 이미 받은 성은 그 달 군랑을 한 번 더
       옮기지 않는다 (보고에 같은 보급이 두 줄로 겹치고, 기증 성 창고가 통째로 비지 않게) */
    const skipFood = (opts && opts.skipFood) || new Set();
    const upkeepPer = (cs) => Math.ceil((cs.troops || 0) / 1000 * ECON.upkeepPer1000);
    SK.CITY_LIST.forEach((c) => {
      const cs = s.cities[c.id];
      if (!cs || cs.owner !== PF()) return;
      const up = upkeepPer(cs);
      const needFood = !skipFood.has(c.id) && (cs.food || 0) < up * 2;
      const needGold = (cs.gold || 0) < 120;
      if (!needFood && !needGold) return;
      const donors = SK.allNeighbors(c.id).map((nid) => ({ id: nid, cs: s.cities[nid] }))
        .filter((o) => o.cs && o.cs.owner === PF());
      for (let i = 0; i < donors.length; i++) {
        const ns = donors[i].cs;
        const nUp = upkeepPer(ns);
        const parts = [];
        if (needFood && (ns.food || 0) > nUp * 6) {
          const give = Math.round(((ns.food || 0) - nUp * 4) * 0.4);
          if (give > 100) { ns.food -= give; cs.food = (cs.food || 0) + give; parts.push(`군량 +${fmt(give)}`); }
        }
        if (needGold && (ns.gold || 0) > 900) {
          const give = Math.round((ns.gold || 0) * 0.3);
          ns.gold -= give; cs.gold = (cs.gold || 0) + give; parts.push(`금 +${fmt(give)}`);
        }
        if (parts.length) { rows.push({ to: c.name, from: CITY[donors[i].id].name, text: parts.join(' · ') }); break; }
      }
    });
    return rows;
  }
  SK.autoSupplyNeighbors = autoSupplyNeighbors;

  const DELEGATE_LIMIT = 10;

  /* 군사 위임 — 남은 장수들의 행동력을 차례로 써서 내정을 처리한다 */
  function runDelegation(cityId) {
    const s = SK.state;
    SK.setPurse(cityId);
    const cs = s.cities[cityId];
    const gens = cityGens(cityId);
    const advisor = gens.find((g) => g.uid === cs.advisor) || gens.slice().sort((a, b) => (b.ji * 1.4 + b.tong) - (a.ji * 1.4 + a.tong))[0];
    if (!advisor) { SK.toast('군사를 임명할 장수가 없습니다.'); return; }
    if (!cs.advisor) cs.advisor = advisor.uid;
    const log = [];
    const done = {};
    let guard = 0;
    while (guard++ < DELEGATE_LIMIT) {
      const actor = cityGens(cityId).find((g) => !g.actedThisMonth && !SK.researchOf(g));
      if (!actor) break;
      const key = chooseDelegatedAction(cityId, done);
      if (!key) break;
      const res = key === 'comfort' ? comfortCity(cityId, actor) : CMDS[key].run(cityId, actor);
      if (key === 'comfort') {
        if (!res || !res.ok) break;               // 금이 모자라면 행동을 쓰지 않는다
        res.msg = `민심 +${res.gain}`; res.exp = 6;
      }
      if (!res || res.pending) break;
      done[key] = (done[key] || 0) + 1;
      actor.actedThisMonth = true;
      if (res.exp) SK.gainExp(actor, res.exp);
      log.push({ actor, key, msg: res.msg || (CMDS[key] ? CMDS[key].name : '내정') });
    }
    if (log.length && advisor) SK.gainExp(advisor, 12 * log.length);
    cityActorUid = null;
    SK.save();
    SK.refreshHud();
    const rows = log.map((r) => `<div class="train-row">
        <img class="${SK.tcls(r.actor)}" src="${SK.ptSrc(r.actor.portrait)}" alt="">
        <div class="tr-main"><b>${r.actor.name}</b><span>${CMDS[r.key] ? CMDS[r.key].name : '백성 위로'}</span></div>
        <span class="tr-gain">${r.msg}</span>
      </div>`).join('') || '<p class="tr-empty">금과 군량이 모자라 아무 일도 하지 못했습니다.</p>';
    SK.modal({
      kicker: `${CITY[cityId].name} 위임`,
      title: log.length ? `${advisor.name}의 위임 보고` : '위임할 일이 없습니다',
      body: `<div class="train-list">${rows}</div>`,
      actions: [{ label: '확인', primary: true, onClick: () => { if (document.querySelector('#screen-city.active')) SK.openCity(cityId); } }],
      wide: true,
    });
    SK.sfx.play('drum');
  }
  SK.runDelegation = runDelegation;

  /* ══════════════════════════════════════════════════════════════
     v6.9a — 편의 상품 『자동 내정 패스』(pass_auto_city)
     · 보유한 **모든 성**에서 이번 달에 아직 행동하지 않은 장수를 차례로 써서
       그 성의 형편(민심·병력·훈련도·성벽·금·군량)에 맞는 내정·징병·보급을 한 번에 지시한다.
     · 성마다 자기 금고(cs.gold·cs.food)로 계산하고, 끝나면 HUD·금고를 다시 칠한다.
     · 해금 게이트는 js/dlc.js(SK.DLC.hasPass)가 맡고, 여기서는 실제 게임 상태만 움직인다.
     ══════════════════════════════════════════════════════════════ */
  const AUTO_CITY_ACT = { farm: '개간', trade: '상업', recruit: '징병', train: '훈련', repair: '성벽 보수', comfort: '백성 위로' };
  const AUTO_CITY_GUARD = 12;          // 성 하나에서 한 번에 지시할 수 있는 최대 건수

  function autoCityReport() {
    const s = SK.state;
    if (!s) return null;
    const prevPurse = s.purseCity;
    const before = { gold: SK.totalGold(s), food: SK.totalFood(s), troops: SK.totalTroops() };
    const rows = [];
    let gens = 0, acts = 0, idleCities = 0, mine = 0;
    SK.CITY_LIST.forEach((c) => {
      const cs = s.cities[c.id];
      if (!cs || cs.owner !== PF()) return;
      mine += 1;
      SK.setPurse(c.id);
      const done = {};
      const log = [];
      const used = {};
      let idle = null;
      let guard = 0;
      while (guard++ < AUTO_CITY_GUARD) {
        const actor = cityGens(c.id).find((g) => !g.actedThisMonth && !SK.researchOf(g));
        if (!actor) { idle = '대기 중인 장수가 없습니다'; break; }
        const key = chooseDelegatedAction(c.id, done);
        if (!key) {
          idle = (s.gold < 150 ? '이 성 군자금이 모자랍니다' : (domCapIdleNote(cs) || '지금 시킬 내정이 없습니다'));
          break;
        }
        const res = key === 'comfort' ? comfortCity(c.id, actor) : CMDS[key].run(c.id, actor);
        if (key === 'comfort') {
          if (!res || !res.ok) { idle = '군자금이 모자라 백성 위로를 못 했습니다'; break; }
          res.msg = `민심 +${res.gain}`; res.exp = 6;
        }
        if (!res || res.pending) { idle = '금·군량이 모자라 다음 내정을 못 했습니다'; break; }
        done[key] = (done[key] || 0) + 1;
        actor.actedThisMonth = true;
        if (res.exp) SK.gainExp(actor, res.exp);
        used[actor.uid] = actor.name;
        log.push({ key, name: AUTO_CITY_ACT[key] || '내정', msg: String(res.msg || '') });
        acts += 1;
      }
      if (log.length) {
        const n = Object.keys(used).length;
        gens += n;
        rows.push({ cityId: c.id, city: c.name, gens: n, log, idle: null });
      } else {
        idleCities += 1;
        rows.push({ cityId: c.id, city: c.name, gens: 0, log: [], idle: idle || '지시할 일이 없습니다' });
      }
    });
    /* 보던 성의 금고 표시로 되돌린다 */
    if (prevPurse && s.cities[prevPurse] && s.cities[prevPurse].owner === PF()) s.purseCity = prevPurse;
    const after = { gold: SK.totalGold(s), food: SK.totalFood(s), troops: SK.totalTroops() };
    return {
      rows: rows, actedCities: rows.filter((r) => r.log.length).length, idleCities: idleCities,
      gens: gens, acts: acts, mineCities: mine, before: before, after: after,
      dGold: after.gold - before.gold, dFood: after.food - before.food, dTroops: after.troops - before.troops,
    };
  }
  SK.autoCityReport = autoCityReport;

  /* 한 줄 요약 — 토스트·검수용 */
  function autoCityLine(rep) {
    if (!rep) return '';
    const sgn = (v) => `${v >= 0 ? '+' : '−'}${fmt(Math.abs(v))}`;
    return `자동 내정 — 성 ${rep.actedCities}곳 · 장수 ${rep.gens}명 · ${rep.acts}건 (금 ${sgn(rep.dGold)} · 군량 ${sgn(rep.dFood)} · 병력 ${sgn(rep.dTroops)})`;
  }
  SK.autoCityLine = autoCityLine;

  /* 성별 결과 요약 창 */
  function openAutoCityAll() {
    const s = SK.state;
    if (!s) return null;
    if (SK.DLC && typeof SK.DLC.hasPass === 'function' && !SK.DLC.hasPass('pass_auto_city')) {
      SK.toast('『자동 내정 패스』를 보유해야 쓸 수 있습니다.');
      return null;
    }
    const rep = autoCityReport();
    if (!rep) return null;
    SK.save();
    SK.refreshHud();
    const sgn = (v) => `${v >= 0 ? '+' : '−'}${fmt(Math.abs(v))}`;
    const dirCls = (v) => (v > 0 ? 'up' : (v < 0 ? 'down' : 'flat'));
    const done = rep.rows.filter((r) => r.log.length);
    const idle = rep.rows.filter((r) => !r.log.length);
    /* 칩 글 — '상업 상업 +5'·'성벽 보수 성벽 +12'처럼 같은 말이 두 번 찍히지 않게 다듬는다 */
    const tidyMsg = (msg, label) => {
      let t = String(msg || '').replace(/^[^—]*—\s*/, '').trim();
      if (label.indexOf('성벽') === 0 && t.indexOf('성벽 ') === 0) t = t.slice(3).trim();
      if (label.indexOf('훈련') === 0 && t.indexOf('병사 ') === 0) t = t.slice(3).trim();
      if (label && t.indexOf(label + ' ') === 0) t = t.slice(label.length).trim();
      return t || String(msg || '');
    };
    const rowsHtml = done.slice(0, 8).map((r) => `<div class="acall-city">
        <div class="acall-head"><b>${r.city}</b><em>장수 ${r.gens}명 · ${r.log.length}건</em></div>
        <div class="acall-chips">${r.log.map((l) => `<span class="acall-chip"><i>${l.name}</i>${tidyMsg(l.msg, l.name)}</span>`).join('')}</div>
      </div>`).join('');
    /* 성이 많을 때는 8곳만 펼치고 나머지는 접는다 — 보고가 빠진 성은 없게 */
    const moreHtml = done.length > 8
      ? `<details class="acall-idle"><summary>나머지 ${done.length - 8}곳 더 보기</summary>${done.slice(8).map((r) => `<div class="acall-idle-row"><b>${r.city}</b><span>장수 ${r.gens}명 · ${r.log.length}건 — ${r.log.map((l) => l.name).join('·')}</span></div>`).join('')}</details>`
      : '';
    const idleHtml = idle.length
      ? `<details class="acall-idle"><summary>지시하지 못한 성 ${idle.length}곳</summary>${idle.map((r) => `<div class="acall-idle-row"><b>${r.city}</b><span>${r.idle}</span></div>`).join('')}</details>`
      : '';
    const body = done.length
      ? `<div class="acall-top">
          <div><span>지시한 성</span><b>${rep.actedCities}<em>/${rep.mineCities}</em></b></div>
          <div><span>동원 장수</span><b>${rep.gens}<em>명</em></b></div>
          <div><span>내정 건수</span><b>${rep.acts}<em>건</em></b></div>
        </div>
        <div class="acall-delta">
          <span class="g ${dirCls(rep.dGold)}">금 ${sgn(rep.dGold)}</span>
          <span class="f ${dirCls(rep.dFood)}">군량 ${sgn(rep.dFood)}</span>
          <span class="t ${dirCls(rep.dTroops)}">병력 ${sgn(rep.dTroops)}</span>
        </div>
        <p class="acall-note">성마다 그 성의 금고로 계산했습니다. 숫자는 이번 자동 내정의 <b>순변화</b>(수입 − 지출)입니다.</p>
        <div class="acall-list">${rowsHtml}</div>
        ${moreHtml}
        ${idleHtml}`
      : `<div class="acall-empty">
          <b>이번 달은 지시할 일이 없습니다</b>
          <span>${rep.idleCities}곳 모두 장수가 이미 행동을 마쳤거나, 금·군량이 모자랍니다.</span>
          <span>다음 달로 넘기면 다시 쓸 수 있습니다.</span>
        </div>${idleHtml}`;
    SK.toast(autoCityLine(rep));
    SK.sfx.play('drum');
    SK.modal({
      kicker: '자동 내정 패스',
      title: done.length ? '전체 자동 내정 보고' : '전체 자동 내정',
      body: body,
      wide: true,
      dismissible: true,
      actions: [{ label: '확인', primary: true, onClick: () => {
        const scr = document.querySelector('#screen-city.active');
        const cid = s.lastCity || s.purseCity;
        if (scr && cid && SK.openCity) SK.openCity(cid);
      } }],
    });
    return rep;
  }
  SK.openAutoCityAll = openAutoCityAll;

  /* ══════════════════════════════════════════════════════════════
     v6.9a — 『개발자 응원 팩』(pack_supporter_once) 초기 지원
     · 금 +3,000 · 군량 +3,000 · S/A급(전설·영웅) 보물 1개를 본성 금고로 지급한다.
     · 세이브에 s.supGrant 를 찍어 **한 세력당 한 번만** 지급한다(중복 지급 방지).
     · 새 게임을 시작해도 s.supGrant 가 없으므로 그 세력이 한 번 받는다.
     ══════════════════════════════════════════════════════════════ */
  const SUPPORT_GOLD = 3000, SUPPORT_FOOD = 3000;
  function grantSupporterSupport() {
    const s = SK.state;
    if (!s) return null;
    if (s.supGrant) return null;
    const capId = (s.playerCapital && s.cities[s.playerCapital] && s.cities[s.playerCapital].owner === PF()) ? s.playerCapital
      : (SK.CITY_LIST.find((c) => s.cities[c.id] && s.cities[c.id].owner === PF()) || {}).id;
    if (!capId) return null;
    const prevPurse = s.purseCity;
    SK.setPurse(capId);
    const cs = s.cities[capId];
    const g0 = Math.round(cs.gold || 0), f0 = Math.round(cs.food || 0);
    cs.gold = g0 + SUPPORT_GOLD;
    cs.food = f0 + SUPPORT_FOOD;
    if (prevPurse && s.cities[prevPurse] && s.cities[prevPurse].owner === PF()) s.purseCity = prevPurse;
    /* S/A급 보물 — 전설(S)·영웅(A) 중 아직 없는 것 하나 */
    let treasure = null;
    const all = SK.TREASURES || [];
    if (all.length) {
      const owned = new Set(s.treasures || []);
      const open = (t) => (typeof treasureOpen === 'function' ? treasureOpen(t) : true);
      let pool = all.filter((t) => !owned.has(t.id) && (t.grade === '전설' || t.grade === '영웅') && open(t));
      if (!pool.length) pool = all.filter((t) => !owned.has(t.id) && open(t));
      if (pool.length) {
        treasure = pool[Math.floor(Math.random() * pool.length)];
        s.treasures = s.treasures || [];
        s.treasures.push(treasure.id);
        if (SK.codexTreasure) SK.codexTreasure(treasure.id);
      }
    }
    s.supporter = true;
    s.supGrant = true;
    return { city: CITY[capId].name, cityId: capId, gold: SUPPORT_GOLD, food: SUPPORT_FOOD, treasure: treasure };
  }
  SK.grantSupporterSupport = grantSupporterSupport;
  SK.SUPPORT_PACK = { gold: SUPPORT_GOLD, food: SUPPORT_FOOD };

  /* 군주 이름 옆 [👑 후원자] 뱃지 — 후원 팩을 산 계정에서만, 군주 이름에만 붙는다 */
  SK.supBadge = function (name, compact) {
    const s = SK.state;
    if (!s || !s.supporter) return '';
    let lord = '';
    try { lord = (SK.factionInfo(PF()) || {}).lord || ''; } catch (e) { lord = ''; }
    if (name && lord && String(name) !== String(lord)) return '';
    const tip = '개발자 응원 팩으로 후원한 군주';
    if (compact === 'crown') return '<em class="sup-badge crown sup-crown" title="' + tip + '">👑</em>';
    return compact
      ? '<em class="sup-badge crown" title="' + tip + '">👑</em>'
      : '<em class="sup-badge" title="' + tip + '">👑 후원자</em>';
  };

  /* ───────────── 군사 조언 (v4.1) ─────────────
     군사를 임명하면 [군사] 버튼은 남은 행동력을 태우는 위임이 아니라,
     지금 이 성의 형편(민심·병력·성벽·재정·옆 성의 위협·주점 인재)을 읽은 조언을 연다.
     원할 때만 '조언대로 진행'으로 한 번에 실행한다. */
  function advisorOf(cityId) {
    const cs = SK.state.cities[cityId];
    if (!cs) return null;
    const gens = cityGens(cityId);
    return gens.find((g) => g.uid === cs.advisor) ||
      gens.slice().sort((a, b) => (b.ji * 1.4 + b.tong) - (a.ji * 1.4 + a.tong))[0] || null;
  }
  SK.advisorOf = advisorOf;

  function citySituation(cityId) {
    const s = SK.state;
    const cs = s.cities[cityId];
    const gens = cityGens(cityId);
    const ready = gens.filter((g) => !g.actedThisMonth).length;
    const nb = SK.allNeighbors(cityId).map((id) => SK.CITY[id]).filter(Boolean).map((c) => {
      const st = s.cities[c.id];
      return { id: c.id, name: c.name, mine: st.owner === PF(), troops: st.troops, def: st.def, type: c.type };
    });
    const foes = nb.filter((n) => !n.mine).sort((a, b) => b.troops - a.troops);
    const friends = nb.filter((n) => n.mine);
    const talents = tavernPool(cityId);
    return { s, cs, gens, ready, nb, foes, friends, cap: cityCap(cs), talents };
  }

  function buildAdvice(sit) {
    const { s, cs, ready, foes, cap, talents } = sit;
    const items = [];
    /* v6.14b — 시설 상한에 닿은 내정은 권하지 않고, 이유를 모아 창 아래에 적는다 */
    const capNotes = [];
    const push = (o) => {
      if (domActBlocked(cs, o.key)) {
        const stat = DOM_ACT_STAT[o.key];
        if (stat && !capNotes.some((n) => n.stat === stat)) capNotes.push({ stat, key: o.key, text: domCapWhy(cs, stat) });
        return;
      }
      if (!items.some((x) => x.key === o.key)) items.push(o);
    };
    const topFoe = foes[0] || null;
    const weakFoe = foes.slice().sort((a, b) => a.troops - b.troops)[0] || null;
    const capGap = cap - cs.troops;
    const trainNow = Math.round(cs.train == null ? 50 : cs.train);
    const troopPct = cap > 0 ? Math.round((cs.troops / cap) * 100) : 100;
    const canRecruit = s.gold >= 150 && s.food >= 120 && cs.pop > 12000 && capGap > 300;
    const threat = topFoe && topFoe.troops > cs.troops * 0.8;
    /* v6.14d — 징병 급함의 무한 고리 탈출
       · 우리 성 병력이 상한(cap)의 78%를 넘었으면 징병은 인구를 깎아 상한만 내린다 → 권하지 않는다
       · 민심 55 미만·훈련도 45 미만이면 징병보다 민심 위로·훈련이 먼저다 */
    const troopRoom = cap > 0 && cs.troops < cap * 0.78 && capGap > 300;
    const needCare = cs.loyalty < 55 || trainNow < 45;
    /* 바로 노릴 수 있는 성(약한 이웃) — 출진 권장이 급한 내정에 묻히지 않게 따로 기억한다 */
    const sortieReady = ready > 0 && weakFoe && cs.troops >= Math.max(1500, weakFoe.troops * 1.05) && cs.def >= 42;

    if (cs.loyalty < 58) {
      push({ key: 'comfort', tone: cs.loyalty < 55 ? 'urgent' : 'warn',
        title: `민심이 ${Math.round(cs.loyalty)}까지 내려앉았습니다`,
        body: `백성이 등을 돌리면 징병도 세수도 줄어듭니다. 관아에서 백성을 위로하면 금 100으로 민심을 5 올릴 수 있습니다.`,
        label: '관아 · 백성 위로 (금 100)', short: '민심 위로' });
    }

    if (threat) {
      const stronger = topFoe.troops > cs.troops;
      const threatWord = stronger ? '보다 많습니다' : '에 맞먹습니다';
      if (needCare) {
        /* v6.14d — 민심·훈련도가 낮으면 징병을 멈추고 그쪽을 먼저 권한다 */
        if (trainNow < 45) {
          push({ key: 'train', tone: 'urgent',
            title: `징병보다 훈련부터 — 지금 훈련도 ${trainNow}`,
            body: `이웃 ${topFoe.name}의 병력 ${fmt(topFoe.troops)}이 우리 ${fmt(cs.troops)}${threatWord}. 다만 지금 징병하면 인구가 줄어 병력 상한이 내려가고 민심·훈련도만 더 깎입니다. 연병장에서 훈련(금 80)해 훈련도를 50 위로 올리면 전장 공·방이 함께 오릅니다.`,
            label: '병영 · 훈련 (금 80)', short: '훈련' });
        }
      } else if (canRecruit && troopRoom) {
        push({ key: 'recruit', tone: 'urgent',
          title: `이웃 ${topFoe.name}의 병력 ${fmt(topFoe.troops)}이 우리 ${fmt(cs.troops)}${threatWord}`,
          body: `성벽 ${Math.round(cs.def)}도 넉넉하지 않습니다. 병영에서 징병해 병력을 채우고(금 150 · 군량 120), ${domCapped(cs, 'def') ? `성벽은 지금 시설 상한이니 ${domCapActionLine(cs, 'def')}` : '다음 달에 성벽을 보수하십시오.'}`,
          label: '병영 · 징병 (금 150 · 군량 120)', short: '징병' });
      } else if (!troopRoom) {
        /* v6.14d — 병력이 상한의 78% 이상: 더 징병하기보다 훈련으로 버틴다 */
        push({ key: 'train', tone: 'warn',
          title: `병력이 상한의 ${troopPct}% — 이제 징병은 헛수고입니다`,
          body: `이웃 ${topFoe.name}의 병력 ${fmt(topFoe.troops)}이 우리 ${fmt(cs.troops)}${threatWord}. 그래도 병력은 인구의 17%인 ${fmt(cap)}에서 멈추고, 더 징병하면 인구가 줄어 상한이 오히려 내려갑니다. 연병장 훈련(금 80)으로 훈련도를 올리고 ${domCapped(cs, 'def') ? domCapActionLine(cs, 'def') : '성벽을 보수해'} 버티십시오.`,
          label: '병영 · 훈련 (금 80)', short: '훈련' });
      } else if (s.gold >= 120 && cs.def < 95) {
        push({ key: 'repair', tone: 'urgent',
          title: `이웃 ${topFoe.name}이 병력 ${fmt(topFoe.troops)}으로 노리고 있습니다`,
          body: `지금은 군량과 금이 모자라 징병이 어렵습니다. 성벽(현재 ${Math.round(cs.def)})을 먼저 손보아 버티면서 재정을 세우십시오.`,
          label: '성벽 · 보수 (금 120)', short: '성벽 보수' });
      } else {
        push({ key: 'trade', tone: 'warn',
          title: `이웃 ${topFoe.name}의 위협이 큽니다`,
          body: `금 ${fmt(s.gold)} · 군량 ${fmt(s.food)}으로는 징병도 보수도 어렵습니다. 상업으로 금을 만들고(군량 80) 개간으로 군량을 채우십시오.`,
          label: '시장 · 상업 (군량 80)', short: '상업' });
      }
    } else if (capGap > cap * 0.32 && canRecruit) {
      push({ key: 'recruit', tone: 'info',
        title: `병력이 상한의 ${Math.round(cs.troops / cap * 100)}%입니다`,
        body: `이 성은 인구 ${fmt(cs.pop)}으로 ${fmt(cap)}까지 병력을 채울 수 있습니다. 징병으로 ${fmt(Math.min(capGap, 1200))}가량을 더 세울 수 있습니다.`,
        label: '병영 · 징병 (금 150 · 군량 120)', short: '징병' });
    }

    if (s.food < 4500 && s.gold >= 100) {
      push({ key: 'farm', tone: s.food < 1800 ? 'warn' : 'info',
        title: `군량이 ${fmt(s.food)}뿐입니다`,
        body: `출진과 징병에 군량이 듭니다. 조언의 [농장 · 개간]을 진행하거나 <b>시설 관리 → 농원 증축</b>으로 군량 +300과 농업 +6을 얻습니다.`,
        label: '농장 · 개간 (금 100)', short: '개간' });
    }
    if (s.gold < 900 && s.food >= 80) {
      push({ key: 'trade', tone: s.gold < 300 ? 'warn' : 'info',
        title: `금이 ${fmt(s.gold)}으로 마릅니다`,
        body: `징병·보수·등용 모두 금이 듭니다. 시장에서 상업을 벌이면 금 +240과 상업 +6을 얻습니다.`,
        label: '시장 · 상업 (군량 80)', short: '상업' });
    }

    if (talents.length) {
      const rank = { S: 0, A: 1, B: 2, C: 3 };
      const best = talents.slice().sort((a, b) => (rank[a.g.tier] || 3) - (rank[b.g.tier] || 3))[0];
      const where = best.here ? '이 성 주점' : `${CITY[best.cityId].name} 주점(길로 이어진 성)`;
      push({ key: 'talent', tone: 'good',
        title: `${where}에 ${best.g.name}(${best.g.tier}급)이 있습니다`,
        body: `${SK.CLASSES[SK.genClass(best.g)].name} · 지력 ${best.g.intel} · 통솔 ${best.g.leadership}. 등용하면 금 ${fmt(TALENT_COST[best.g.tier] || 620)}이 들고, 이번 달 행동이 끝납니다.`,
        label: '주점 · 인재 등용', short: '인재 등용' });
    }

    if (sortieReady) {
      push({ key: 'sortie', target: weakFoe.id, tone: 'good',
        title: `${weakFoe.name}을 노려볼 만합니다`,
        body: `우리 병력 ${fmt(cs.troops)} · 성벽 ${Math.round(cs.def)}, ${weakFoe.name}은 병력 ${fmt(weakFoe.troops)}입니다. 지금 출진하면 이길 만합니다.`,
        label: `출진 · ${weakFoe.name} 공략`, short: '출진' });
    }

    if (!items.length) {
      push({ key: 'train', tone: 'info',
        title: '지금은 성을 다질 때입니다',
        body: `민심 ${Math.round(cs.loyalty)} · 병력 ${fmt(cs.troops)}/${fmt(cap)} · 성벽 ${Math.round(cs.def)} · 금 ${fmt(s.gold)} · 군량 ${fmt(s.food)}. 급한 곳은 없으니 훈련으로 장수들을 키우십시오.`,
        label: '병영 · 훈련 (금 80)', short: '훈련' });
    }
    /* v6.14d — 네 줄로 자를 때 '바로 할 수 있는 출진'이 뒤로 밀려 사라지지 않게 정렬한다
       (급한 일 최대 2개 → 출진 → 나머지 → 밀린 급한 일 순) */
    const urgentRows = items.filter((x) => x.tone === 'urgent');
    const sortieRows = items.filter((x) => x.key === 'sortie' && x.tone !== 'urgent');
    const restRows = items.filter((x) => x.tone !== 'urgent' && x.key !== 'sortie');
    const ordered = urgentRows.slice(0, 2).concat(sortieRows, restRows, urgentRows.slice(2));
    const top = ordered.slice(0, 4);
    top.capNotes = capNotes;
    return top;
  }

  const TONE_LABEL = { urgent: '급함', warn: '주의', info: '권장', good: '기회' };

  function openAdvice(cityId) {
    const sit = citySituation(cityId);
    const adv = advisorOf(cityId);
    if (!adv) { openAdvisorPick(cityId); return; }
    if (!sit.cs.advisor) { sit.cs.advisor = adv.uid; SK.save(); }
    const items = buildAdvice(sit);
    const capNotes = items.capNotes || [];
    const top = items[0];
    const c = CITY[cityId];
    const rows = items.map((it) => `<div class="advice-row ${it.tone}">
        <div class="advice-head"><span class="advice-tone">${TONE_LABEL[it.tone] || '조언'}</span><b>${it.title}</b></div>
        <p>${it.body}</p>
        <span class="advice-go">${it.label}</span>
      </div>`).join('');
    /* v6.14b — 상한에 걸린 내정 안내 (누르면 [시설] 탭에서 증축하라고 알린다) */
    const capHtml = capNotes.length
      ? `<div class="advice-cap"><b>시설 상한</b>${capNotes.map((n) => `<p>${n.text}</p>`).join('')}</div>`
      : '';
    SK.modal({
      kicker: `${c.name} 군사 조언`,
      title: `${adv.name}의 조언`,
      body: `<div class="advice-wrap">
        <div class="advice-stats">
          <div><span>민심</span><b>${sit.cs.loyalty}</b></div>
          <div><span>성벽</span><b>${sit.cs.def}</b></div>
          <div><span>수비병</span><b>${fmt(sit.cs.troops)}</b></div>
          <div><span>대기 장수</span><b>${sit.ready}/${sit.gens.length}</b></div>
        </div>
        <p class="advice-sum">금 ${fmt(sit.s.gold)} · 군량 ${fmt(sit.s.food)} · 병력 상한 ${fmt(sit.cap)}
          ${sit.foes.length ? ` · 이웃 적성 ${sit.foes.map((f) => `${f.name}(${fmt(f.troops)})`).join(' · ')}` : ' · 이웃에 적성이 없습니다'}
          ${sit.talents.length ? ` · 주점 인재 ${sit.talents.length}명` : ''}</p>
        <div class="advice-list">${rows}</div>
        ${capHtml}
        <p class="office-note">조언은 행동력을 쓰지 않습니다. 진행을 누를 때만 장수 한 명의 이번 달 행동이 쓰입니다.</p>
      </div>`,
      wide: true,
      actions: [
        { label: '닫기', primary: true },
        top ? { label: `조언대로 진행 — ${top.short}`, onClick: () => runAdvice(cityId, top) } : null,
      ].filter(Boolean),
    });
    SK.sfx.play('ui');
  }
  SK.openAdvice = openAdvice;

  function runAdvice(cityId, item) {
    if (!item) return;
    if (item.key === 'comfort') {
      const res = comfortCity(cityId, SK.advisorOf(cityId));
      if (!res.ok) { SK.sfx.play('deny'); SK.toast(res.msg); return; }
      SK.save();
      SK.refreshHud();
      SK.openCity(cityId);
      floatHotspot('office', `민심 +${res.gain}`);
      SK.sfx.play('ui');
      SK.toast(res.msg);
      return;
    }
    if (item.key === 'sortie') { SK.openSortiePrep(item.target || null, cityId); return; }
    doCommand(item.key);
  }
  SK.runAdvice = runAdvice;

  function finishAction(cityId, actor, key, res) {
    const s = SK.state;
    if (actor) {
      const was = releaseDuty(cityId, actor.uid);
      actor.actedThisMonth = true;
      if (was && res) res.dutyReleased = was;
      if (res.exp) SK.gainExp(actor, res.exp);
      cityActorUid = null;
    }
    /* v5.87b — 내정을 끝낸 자리에 명성 +45 (v5.86까지는 내정으로 명성이 붙지 않았다) */
    if (res && !res.pending) fameAdd('domestic', { key, cityId });
    SK.save();
    SK.refreshHud();
    if (document.querySelector('#screen-city.active')) SK.openCity(cityId);
    if (actor) showCutin(actor, SK.quoteOf(actor.name, 'domestic') || res.line || pickLine(key));
    if (res.hotKey) { floatHotspot(res.hotKey, res.hot); sparkleAt(res.hotKey); }
    SK.sfx.play(ACTION_SFX[key] || 'ui');
    if (res.msg) SK.toast(res.msg);
    if (res.after) setTimeout(res.after, 820);
  }

  function doCommand(key) {
    const s = SK.state;
    const cityId = s.lastCity;
    if (key === 'map') { SK.showMap(); return; }
    if (key === 'sortie') { SK.openSortiePrep(null, cityId); return; }
    if (key === 'office') { openOffice(cityId); return; }
    if (key === 'barracks') { openBarracksMenu(cityId); return; }
    /* v5.12 — 징병·훈련도 장수를 직접 고른다 (예전 자동 실행 제거) */
    if (key === 'recruit') { openRecruit(cityId); return; }
    if (key === 'train') { openTrain(cityId); return; }
    const cmd = CMDS[key];
    if (!cmd) return;
    let actor = null;
    if (DOMESTIC.includes(key)) {
      /* v5.65 — 주점은 매력이 가장 높은 장수를 사신 기본값으로 */
      actor = (key === 'talent') ? pickTavernActor(cityId) : pickActor(cityId);
      if (!actor) return;
    }
    const res = cmd.run(cityId, actor);
    if (!res || res.pending) return;
    finishAction(cityId, actor, key, res);
  }

  /* ───────────── 출진 준비 ───────────── */
  SK.openSortiePrep = function (targetId, fromCityId) {
    const s = SK.state;
    /* v5.98 — 튜토리얼: 진류 → 허창 한 곳뿐이라 지도에서 고르는 단계를 건너뛰고 바로 편성 창을 연다 */
    if (window.SKTUT && window.SKTUT.active && SKTUT.step >= 3) { SKTUT.openSortie(fromCityId); return; }
    if (fromCityId && SK.corpsGuard && SK.corpsGuard(fromCityId)) return;
    let origin = fromCityId || s.lastCity ||
      SK.CITY_LIST.find((c) => s.cities[c.id].owner === PF() && SK.allNeighbors(c.id).some((n) => s.cities[n].owner !== PF()))?.id;
    /* v5.88 — 지도에서 적성을 눌러 들어왔을 때 마지막 성이 군단 위임 성이면,
       직접 지휘할 수 있는 다른 아군 성을 찾아 출진한다 (군단 성은 총도독 몫). */
    if (origin && SK.corpsLockOf && SK.corpsLockOf(origin)) {
      const alt = SK.CITY_LIST.find((c) => c.id !== origin && s.cities[c.id].owner === PF()
        && !SK.corpsLockOf(c.id)
        && (targetId ? SK.allNeighbors(c.id).includes(targetId) : true));
      if (alt) origin = alt.id;
      else if (SK.corpsGuard) { SK.corpsGuard(origin); return; }
    }
    if (!origin) { SK.toast('출진할 아군 거점이 없습니다.'); return; }
    /* v6.14 — 봉인된 땅은 목표가 될 수 없다 */
    if (targetId && SK.isSealed && SK.isSealed(targetId)) { SK.sealedNote(targetId); return; }
    const isEnemy = (id) => !!s.cities[id] && s.cities[id].owner !== PF() && !(SK.isSealed && SK.isSealed(id));
    const isAlly = (id) => !!s.cities[id] && s.cities[id].owner === PF();
    /* v5.87b — 출진은 SK.ROADS·SK.SEALANES로 직접 이어진 인접 1칸뿐이다.
       v5.71의 '아군 거점을 한 칸 거쳤다가 2칸 건너 치기'는 없앴다 —
       지도에서 선이 이어진 곳이 곧 국경이고, 그 너머로는 걸어서 갈 수 없다. */
    if (targetId) {
      /* 지도에서 적성을 직접 눌러 들어온 경우 */
      if (SK.allNeighbors(origin).includes(targetId)) { openDeploy(origin, targetId); return; }
      /* 출발지를 정해 주지 않았으면 목표에 붙은 아군 성으로 물러나 출진한다 */
      const adjAlly = SK.allNeighbors(targetId).filter(isAlly);
      if (!fromCityId && adjAlly.length) { openDeploy(adjAlly[0], targetId); return; }
      SK.modal({
        kicker: '출진 거리', title: '인접한 성에서만 출진할 수 있습니다',
        body: `<p class="modal-p">${CITY[origin].name}에서 ${(CITY[targetId] || {}).name || '그 성'}까지는 길이 곧바로 이어지지 않습니다. 장수·병력을 이웃한 아군 성으로 옮긴 뒤 그 성에서 출진하세요.</p>`,
        actions: [{ label: '닫기', primary: true }, { label: '지도로', onClick: () => SK.showMap() }],
      });
      return;
    }
    let targets = SK.allNeighbors(origin).filter(isEnemy).map((t) => ({ t, from: origin }));
    if (!targets.length) {
      const seen = new Set();
      SK.CITY_LIST.filter((c) => s.cities[c.id].owner === PF()).forEach((pc) => {
        SK.allNeighbors(pc.id).forEach((n) => {
          if (s.cities[n].owner === PF() || seen.has(n)) return;
          seen.add(n); targets.push({ t: n, from: pc.id });
        });
      });
    }
    if (!targets.length) {
      SK.modal({ title: '출진할 적성 없음', body: `<p class="modal-p">${CITY[origin].name} 인근의 적 거점을 모두 평정했습니다. 다른 성에서 출진하세요.</p>`, actions: [{ label: '지도로', primary: true, onClick: () => SK.showMap() }] });
      return;
    }
    /* v5.36 — 어느 적성을 칠지는 목록 대신 지도에서 고른다 (이웃하지 않은 성은 흐리게) */
    const fromOf = {};
    targets.forEach((x) => { if (!fromOf[x.t]) fromOf[x.t] = x.from; });
    const ids = Object.keys(fromOf);
    const chips = {};
    ids.forEach((id) => {
      const ts = s.cities[id];
      chips[id] = isScouted(ts) ? shortNum(ts.troops) : '?';
    });
    /* v6.8a — 시트 안 카드 목록: 성 이름 · 수비병 · 세력 · 출발 성. 지도 배지를 정확히 찍지 않아도
       카드 한 번으로 출진 편성을 연다. */
    const cards = ids.map((id) => {
      const st2 = s.cities[id];
      const c2 = CITY[id] || {};
      const fi = SK.factionInfo(st2.owner) || {};
      const known = isScouted(st2);
      const fromId = fromOf[id] || origin;
      return {
        id,
        name: c2.name || id,
        chip: known ? `수비병 ${shortNum(st2.troops)}` : '수비병 ?',
        sub: `${armyName(fi) || '재야'} · 성벽 ${Math.round(st2.def || 0)} · ${(CITY[fromId] || {}).name || ''}에서`,
        hot: known && (st2.troops || 0) < (s.cities[origin].troops || 0) * 0.6,
      };
    });
    const ok = pickCityOnMap({
      kicker: `${CITY[origin].name} 출진`,
      title: '어느 적성을 칠까',
      hint: `금빛으로 표시된 <b>${ids.length}</b>개 적성 중 하나를 누르거나 <b>아래 성 카드</b>를 누르세요. 배지는 수비병 수(미정찰은 ?)입니다. <b>길로 바로 이어진 인접 1칸</b> 거점에만 출진할 수 있습니다.`,
      origin, ids, chips, items: cards,
      block: '이웃한(길로 직접 이어진) 적성에만 출진할 수 있습니다.',
      onPick: (id) => openDeploy(fromOf[id] || origin, id),
      onCancel: () => SK.openCity(origin),
    });
    if (!ok) SK.toast('지도에서 고를 수 있는 적성이 없습니다.');
  };

  /* ══════════════════════════════════════════════════════════════
     v5.65 — 편성·도착 카드에 '전장에서 실제로 맞붙을 적 총병력'을 보여 준다.
     · battle.js SK.enemyPlan 과 같은 식 — 부대 수·부대별 병력을 한 곳에서 계산한다.
     · 원군(적 지원군)은 70% 확률로 성당 한 번이라 합계에 넣지 않고 '최대 +N'으로 보여 준다.
     ══════════════════════════════════════════════════════════════ */
  function enemyFieldForecast(cityId, support) {
    const s = SK.state;
    const ts = s && s.cities ? s.cities[cityId] : null;
    if (!ts || !SK.enemyPlan) return null;
    const info = SK.factionInfo(ts.owner);
    const plan = SK.enemyPlan({
      cityTroops: ts.troops,
      /* startBattle 과 같은 기준 — 장수 명부에 없는 id 는 세지 않는다 */
      defGens: (ts.genIds || []).filter((id) => SK.GEN_BY_ID[id]).length,
      hasBoss: !!(info && info.lord),
    });
    let supMax = 0;
    (support || []).forEach((sp) => {
      const n = Math.min(2, ((sp.gens || sp.genIds || []).length));
      if (!n) return;
      /* rollAiSupport 와 같은 눈금: 원 성 병력의 45%(최소 1,200)를 보내고, 장수마다 42%를 나눠 맡는다 */
      const send = Math.max(1200, Math.round((sp.troops || 0) * 0.45));
      supMax += Math.max(600, Math.round(send * 0.42 / n / 100) * 100) * n;
    });
    /* v5.81 — 난이도(어려움·패왕)만큼 예상 적 병력도 함께 올려 적는다 */
    const dStat = (diffOf(SK.state) || {}).stat || 1;
    return { total: Math.round(plan.total * dStat), count: plan.count, garrison: Math.round(ts.troops || 0), supportMax: supMax, diffStat: dStat };
  }
  SK.enemyFieldForecast = enemyFieldForecast;

  /* v5.75 — 아군 거점을 한 칸 거쳐 닿는 2칸 출진이면 경유 성을 돌려준다 (없으면 null)
     v5.87b — 2칸 출진을 없애 이 함수는 항상 null이다 (옛 호출 자리 호환용으로만 남긴다) */
  function deployViaCity(origin, targetId) {
    return null;
  }
  SK.deployViaCity = deployViaCity;

  function openDeploy(origin, targetId) {
    const s = SK.state;
    if (s.cities[origin] && s.cities[origin].owner === PF()) s.purseCity = origin;
    const tc = SK.CITY[targetId], ts = s.cities[targetId];
    const bt = SK.battleTypeFor(tc);
    const viaId = deployViaCity(origin, targetId);
    const viaTxt = viaId ? ` (${SK.CITY[viaId].name} 경유)` : '';
    const f = SK.factionInfo(ts.owner);
    /* v5.52 — 명장 출진 목록: 시설 담당이 없는 '대기' 장수를 맨 위로, 담당·이번 달 완료는 아래로
       (예전에는 능력치순이라 시장 담당 제갈량이 맨 위에 서고 놀고 있는 장수가 밀렸다) */
    const pool = cityGens(origin).slice().sort((a, b) => {
      const ra = (dutyLabelOf(origin, a) ? 2 : 0) + (a.actedThisMonth ? 1 : 0);
      const rb = (dutyLabelOf(origin, b) ? 2 : 0) + (b.actedThisMonth ? 1 : 0);
      if (ra !== rb) return ra - rb;
      return ((b.wu + b.ji + b.pol) - (a.wu + a.ji + a.pol));
    });
    /* v5.10 — 인접 적 성 원군 가능성 경고 */
    const aiSup = SK.aiSupportCandidates ? SK.aiSupportCandidates(targetId) : [];
    if (!pool.length && ts.troops < 1800) {
      SK.modal({ title: '출진 불가', body: `<p class="modal-p">${SK.CITY[origin].name}에 장수도 병력도 부족합니다. [인재]와 [징병]으로 전력을 갖추세요.</p>`, actions: [{ label: '닫기', primary: true }] });
      return;
    }
    const avail = Math.floor(s.cities[origin].troops);
    /* v5.3 — 명장 최소 출진 1,000 · 기본 출진 2,000 (v5.41 — 상수로 묶어 장수 상세 안내와 같은 값을 쓴다) */
    const MIN_T = SK.DEPLOY_MIN;
    const capOf = (h) => SK.troopCapOf(h);   // v5.2 — 군주 10,000 / 일반 5,000
    const baseTroops = (h) => clamp(SK.DEPLOY_BASE, MIN_T, capOf(h));
    const pick = {};          // uid → 병력
    let budget = avail;
    /* v5.80 — 이번 달에 이미 행동한 장수는 기본 선택에서 뺀다 */
    pool.filter((h) => !h.actedThisMonth).slice(0, 4).forEach((h) => {
      const c = baseTroops(h);
      if (c <= budget) { pick[h.uid] = c; budget -= c; }
    });
    const regs = {};
    SK.REGIMENTS.forEach((r) => { regs[r.cls] = 0; });
    const MAX_UNITS = 10;

    const heroOf = (uid) => s.heroes.find((x) => x.uid === uid);
    const heroCost = () => Object.keys(pick).reduce((sum, uid) => sum + (pick[uid] || 0), 0);
    const regCost = () => SK.REGIMENTS.reduce((sum, r) => sum + (regs[r.cls] || 0) * r.cost, 0);
    const totalCost = () => heroCost() + regCost();
    const unitCount = () => Object.keys(pick).length + SK.REGIMENTS.reduce((sum, r) => sum + (regs[r.cls] || 0), 0);
    const left = () => avail - totalCost();
    /* v5.65 — 화면의 수비병 수와 실제 전장 적 편성이 어긋나지 않게 총병력을 함께 적는다 */
    const fc = enemyFieldForecast(targetId, aiSup);

    const body = `<div class="deploy-wrap">
      <div class="deploy-banner" style="--fc:${f.color}">
        <span class="db-flag">${SK.markOf(f)}</span>
        <div><b>${armyName(f)} 수비병 ${fmt(ts.troops)}</b><span>${fc ? `전장 적 총병력 <b class="df-total">${fmt(fc.total)}</b> (${fc.count}부대)${fc.supportMax ? ` · 원군 최대 +${fmt(fc.supportMax)}` : ''} · ` : ''}성벽 ${ts.def}${isFortLike(tc) ? ` <b class="df-total">×2 (${typeName(tc.type)})</b>` : ''} · ${SK.BATTLE_TYPES[bt].desc}</span></div>
      </div>
      ${deployQuote(pool, Object.keys(pick), s)}
      <p class="march-note">${(window.SKTUT && window.SKTUT.active) ? `<b>입문</b> · ${SK.CITY[origin].name} → ${tc.name} — [출진!]을 누르면 행군 없이 바로 공성전이 열립니다` : `<b>행군 ${marchTurns(origin, targetId)}개월</b> · ${SK.CITY[origin].name} → ${tc.name}${viaTxt ? `<b class="mn-via">${viaTxt}</b>` : ''}${marchTurns(origin, targetId) >= 3 ? ' — 먼 원정입니다. 2개월째에 중도 야영·보급을 고릅니다' : (marchTurns(origin, targetId) >= 2 ? ' — 길에서 적 요격대를 만날 수 있습니다' : ' — 바로 이어진 길입니다. 다음 달 도착해 수비병 2,500 이상이면 80% 확률로 길목 요격전을 치르고 곧바로 공성전으로 이어집니다')}`}</p>
      ${(ts.genIds && ts.genIds.length) ? `<p class="enemy-gens">적장 — ${ts.genIds.map((gid) => SK.GEN_BY_ID[gid]).filter(Boolean).map((g) => `${g.name}(${g.tier})`).join(' · ')}</p>` : ''}
      ${aiSup.length ? `<p class="enemy-support">⚠ 인접 ${aiSup.map((x) => x.name).join(' · ')}에 원군 병력 — 수성전에 <b>적 지원군</b>이 합류할 수 있습니다</p>` : ''}
      <div class="troop-ledger">
        <div><span>보유 병력</span><b id="dp-avail">${fmt(avail)}</b></div>
        <div><span>출진 병력</span><b id="dp-cost" class="hot">0</b></div>
        <div><span>남는 병력</span><b id="dp-left">0</b></div>
        <div><span>출진 보급</span><b id="dp-supply">군량 0</b></div>
        <div><span>부대</span><b id="dp-units">0 / ${MAX_UNITS}</b></div>
      </div>
      <div class="deploy-risk" id="dp-risk" hidden></div>
      <p class="deploy-tip">${SK.BATTLE_TYPES[bt].skill} 병력이 곧 부대의 HP입니다. 장수 줄을 눌러 출진을 켜고 끄고, −／＋로 병력을 1명씩 조절하세요(길게 누르면 빠르게 오릅니다).</p>
      <div class="deploy-section"><span>명장 출진</span><em>장수별 병력 조절 (최소 1,000)</em></div>
      <div class="deploy-list" id="deploy-list">${pool.map((h) => heroPickRow(h, pick[h.uid] != null, pick[h.uid] != null ? pick[h.uid] : baseTroops(h))).join('') || '<p class="empty-gens">주둔 장수가 없습니다. 병종 부대만으로 출진할 수 있습니다.</p>'}</div>
      <div class="deploy-section"><span>병종 부대 편성</span><em>병력이 남으면 일반 부대를 더 편성할 수 있습니다</em></div>
      <div class="regiment-list" id="regiment-list">
        ${SK.REGIMENTS.map((r) => `<div class="reg-row" data-cls="${r.cls}">
          <span class="reg-emblem">${SK.CLASSES[r.cls].name.charAt(0)}</span>
          <div class="reg-main"><b>${r.name}</b><span>${SK.CLASSES[r.cls].role} · 병력 ${fmt(r.cost)}</span></div>
          <div class="reg-stepper"><button class="stepminus" aria-label="줄이기">−</button><b class="reg-count">0</b><button class="stepplus" aria-label="늘리기">＋</button></div>
        </div>`).join('')}
      </div>
      <p class="deploy-count"><b id="deploy-count">0</b> 부대 · 병력 <b id="dp-cost2">0</b> / ${fmt(avail)}</p>
    </div>`;

    const m = SK.modal({
      kicker: `${SK.BATTLE_TYPES[bt].name} · ${SK.CITY[origin].name} → ${tc.name}${viaTxt}`,
      title: `${tc.name} 공략`,
      body,
      wide: true,
      actions: [
        /* v5.36 — 지도에서 넘어왔으므로 '돌아가기'는 출발 성 화면으로 (예전에는 지도에 남았다) */
        { label: '돌아가기', onClick: () => { if (s.cities[origin] && s.cities[origin].owner === PF()) SK.openCity(origin); else SK.showMap(); } },
        { label: '출진!', primary: true, onClick: () => {
          /* v5.80 — 이번 달에 이미 행동한 장수가 섞여 있으면 출진을 막는다 */
          const stuck = Object.keys(pick).map((uid) => heroOf(uid)).filter((h) => h && h.actedThisMonth);
          if (stuck.length) {
            stuck.forEach((h) => { delete pick[h.uid]; });
            refresh();
            SK.sfx.play('deny');
            SK.toast(`${stuck.map((h) => h.name).join(', ')} — 이번 달 행동을 이미 마쳤습니다. 목록에서 빼 두었습니다.`);
            return;
          }
          if (!unitCount()) { SK.toast('부대를 한 개 이상 편성하세요.'); return; }
          if (totalCost() > avail) { SK.toast(`보유 병력이 ${fmt(totalCost() - avail)} 부족합니다. 부대를 줄이세요.`); return; }
          /* v5.11 — 출진 보급은 그 성 창고에서 (병력 1,000당 미 5)
             v5.81 — 병참 수송로(행정 특기)가 있는 성은 보급 소모가 준다 */
          const supply = Math.ceil(totalCost() / 1000 * 5 * (1 - cityAdminPct(origin, 'supply')));
          if ((s.cities[origin].food || 0) < supply) {
            SK.sfx.play('deny');
            SK.toast(`출진 보급 군량이 부족합니다 — ${SK.CITY[origin].name} 창고 ${fmt(s.cities[origin].food || 0)} / 필요 ${fmt(supply)}. [군량 상인]이나 이웃 성 수송으로 채우세요.`);
            return;
          }
          /* v6.8a — 적이 1.5배 이상 많으면 한 번 더 확인하고 나간다 (첫 출진 전멸 경고) */
          const launch = () => {
          s.cities[origin].food = Math.max(0, (s.cities[origin].food || 0) - supply);
          /* v5.88 — 시설에 배속된 장수도 이번 달 미행동이면 출진한다.
             출진을 확정하면 그 건물 배속만 자동으로 풀린다(장수는 성을 비운다). */
          const releasedSlots = [];
          Object.keys(pick).forEach((uid) => {
            const was = releaseDuty(origin, uid);
            if (was) releasedSlots.push(`${(heroOf(uid) || {}).name || ''}(${was})`);
          });
          const units = [];
          Object.keys(pick).forEach((uid) => units.push({ kind: 'hero', uid, troops: pick[uid] }));
          SK.REGIMENTS.forEach((r) => {
            for (let i = 0; i < (regs[r.cls] || 0); i++) units.push({ kind: 'regiment', cls: r.cls, name: r.name, troops: r.cost });
          });
          s.cities[origin].troops = Math.max(0, avail - totalCost());
          /* v5.98 — 튜토리얼은 행군 없이 그 자리에서 바로 공성전을 연다 (3분 입문) */
          if (window.SKTUT && window.SKTUT.active && SKTUT.step >= 3) {
            m.close();
            window.SKTUT.battleStart({ origin: origin, targetId: targetId, units: units });
            return;
          }
          /* v5.8 — 휴전·동맹 중인 세력을 치면 계약을 깨고 명성이 깎인다 */
          const tOwner = s.cities[targetId] && s.cities[targetId].owner;
          if (tOwner && s.truce && s.truce[tOwner] > (s.turn || 1)) {
            delete s.truce[tOwner];
            if (s.pacts) delete s.pacts[tOwner];
            s.fame = Math.max(0, (s.fame || 0) - 8);
            SK.toast('동맹을 깼습니다 — 명성 −8');
          }
          const turns = marchTurns(origin, targetId);
          startMarch({ origin, targetId, type: bt, units });
          SK.showMap();
          if (window.SKMap) { try { SKMap.setScale(1.25); SKMap.focusCity(origin, true); } catch (e) { /* ignore */ } }
          SK.toast(`행군 시작 — ${turns}개월 뒤 ${tc.name} 도착 · 지도에 행군 부대가 표시됩니다`);
          if (releasedSlots.length) SK.toast(`시설 배속 해제 — ${releasedSlots.join(' · ')}`);
          };
          const riskWhole = (fc && fc.total ? fc.total : Math.round(ts.troops || 0));
          const riskNow = riskWhole / Math.max(1, totalCost());
          if (riskNow >= 1.5) {
            SK.sfx.play('deny');
            SK.modal({
              kicker: '전력 열세', title: '이대로 출진할까요?',
              body: `<div class="risk-confirm">
                <p class="modal-p"><b>${tc.name}</b>의 적은 <b>${fmt(riskWhole)}</b>, 우리 출진 병력은 <b>${fmt(totalCost())}</b> — <b>${riskNow.toFixed(1)}배</b> 차이입니다.</p>
                <ul class="tut-sl">
                  <li><span class="tlx">이대로 가면 <b>전멸</b>하거나 큰 손실을 보고 물러날 수 있습니다.</span></li>
                  <li><span class="tlx">성 밖으로 나온 적을 <b>요격</b>하거나 계략·이웃 성 전출로 수비병을 먼저 줄이세요.</span></li>
                  <li><span class="tlx">부대는 <b>최대 ${MAX_UNITS}개</b>까지 — 지금 ${unitCount()}부대입니다.</span></li>
                </ul>
                <p class="modal-sub">쓸 수 있는 병력 ${fmt(avail)} · 지금 편성 ${fmt(totalCost())}</p>
              </div>`,
              actions: [
                { label: '다시 편성', primary: true, onClick: () => { setTimeout(() => { if (SK.openDeployFor) SK.openDeployFor(origin, targetId); }, 120); } },
                { label: '그래도 출진', onClick: () => { launch(); } },
              ],
              dismissible: true,
            });
            return;
          }
          launch();
        } },
      ],
    });

    const refresh = () => {
      m.el.querySelector('#dp-cost').textContent = fmt(totalCost());
      m.el.querySelector('#dp-cost2').textContent = fmt(totalCost());
      m.el.querySelector('#dp-left').textContent = fmt(left());
      m.el.querySelector('#dp-left').classList.toggle('bad', left() < 0);
      const sup = Math.ceil(totalCost() / 1000 * 5);
      const supEl = m.el.querySelector('#dp-supply');
      if (supEl) { supEl.textContent = `군량 ${sup > 0 ? '−' : ''}${fmt(sup)}`; supEl.classList.toggle('bad', (s.cities[origin].food || 0) < sup); }
      m.el.querySelector('#dp-units').textContent = `${unitCount()} / ${MAX_UNITS}`;
      m.el.querySelector('#deploy-count').textContent = unitCount();
      /* v6.8a — 출진 전력 비교: 우리가 데려가는 병력 vs 적 성 수비병(+전장 증원).
         1.5배 이상 열세면 붉은 '전멸 위험' 배지로 명확히 경고한다. */
      const riskEl = m.el.querySelector('#dp-risk');
      if (riskEl) {
        const ours = totalCost();
        const whole = fc && fc.total ? fc.total : Math.round(ts.troops || 0);
        const gar = Math.round(ts.troops || 0);
        const ratio = ours > 0 ? whole / ours : 0;
        let cls = 'idle', badge = '', txt = '';
        if (!ours) txt = '출진 병력을 고르면 적 수비병과 비교해 드립니다.';
        else if (ratio >= 2) {
          cls = 'danger'; badge = '전멸 위험';
          txt = `적 <b>${fmt(whole)}</b> vs 우리 <b>${fmt(ours)}</b> — <b>${ratio.toFixed(1)}배</b> 열세. 이대로 나가면 전멸하기 쉽습니다. 병력을 더 모으거나, 요격전·계략으로 수비병을 먼저 줄이세요.`;
        } else if (ratio >= 1.5) {
          cls = 'warn'; badge = '열세';
          txt = `적 <b>${fmt(whole)}</b> vs 우리 <b>${fmt(ours)}</b> — <b>${ratio.toFixed(1)}배</b>. 성문·지형을 이용해도 손실이 큽니다.`;
        } else if (ratio > 0 && ratio <= 0.8) {
          cls = 'good'; badge = '우세';
          txt = `적 <b>${fmt(whole)}</b> vs 우리 <b>${fmt(ours)}</b> — 우리가 <b>${(1 / ratio).toFixed(1)}배</b> 많습니다.`;
        } else {
          cls = 'even'; badge = '호각';
          txt = `적 <b>${fmt(whole)}</b> vs 우리 <b>${fmt(ours)}</b> — 비슷합니다. 성벽·지형이 변수입니다.`;
        }
        const extra = (fc && fc.total > gar) ? `<em>성 수비 ${fmt(gar)} + 전장 증원 ${fmt(fc.total - gar)}</em>` : '';
        riskEl.className = 'deploy-risk ' + cls;
        riskEl.hidden = false;
        riskEl.innerHTML = (badge ? `<b class="dr-badge">${badge}</b>` : '') + `<span>${txt}</span>${extra}`;
      }
      m.el.querySelectorAll('.hero-pick').forEach((el) => {
        const uid = el.dataset.uid;
        if (el.dataset.locked === '1') {   // v5.80 — 이번 달 행동 완료 장수는 선택 대상이 아니다
          el.classList.remove('on');
          el.classList.add('off');
          const chk0 = el.querySelector('.hp-check');
          if (chk0) chk0.textContent = '–';
          el.querySelectorAll('.hp-step button').forEach((b) => { b.disabled = true; });
          return;
        }
        const on = pick[uid] != null;
        el.classList.toggle('on', on);
        el.classList.toggle('off', !on);
        el.dataset.on = on ? '1' : '0';
        el.setAttribute('aria-pressed', on ? 'true' : 'false');
        /* v5.75 — 실제 선택(on)된 줄만 ✓, 나머지는 ○ + 병력 입력칸 비활성 */
        const chk = el.querySelector('.hp-check');
        if (chk) chk.textContent = on ? '✓' : '○';
        el.querySelectorAll('.hp-step button').forEach((b) => { b.disabled = !on; });
        const b = el.querySelector('.hp-count');
        if (b) b.textContent = fmt(on ? pick[uid] : baseTroops(heroOf(uid)));
      });
      m.el.querySelectorAll('.reg-row').forEach((row) => {
        const cls = row.dataset.cls;
        row.querySelector('.reg-count').textContent = regs[cls] || 0;
        row.classList.toggle('on', (regs[cls] || 0) > 0);
      });
    };

    const toggleHero = (uid) => {
      if (pick[uid] != null) { delete pick[uid]; refresh(); return; }
      const h = heroOf(uid);
      if (h && h.actedThisMonth) {   // v5.80 — 이번 달에 이미 행동한 장수는 출진 불가
        SK.sfx.play('deny');
        SK.toast(`${h.name} — 이번 달 행동을 이미 마쳤습니다. 다음 달에 출진할 수 있습니다.`);
        return;
      }
      if (unitCount() >= MAX_UNITS) { SK.toast(`부대는 최대 ${MAX_UNITS}개입니다.`); return; }
      const want = Math.min(baseTroops(h), Math.max(MIN_T, left()));
      if (want < MIN_T) { SK.toast('병력이 부족합니다. 다른 부대를 줄이세요.'); return; }
      pick[uid] = want;
      refresh();
    };
    const adjustHero = (uid, delta) => {
      const h = heroOf(uid);
      const cap = capOf(h);
      if (pick[uid] == null) {
        if (delta < 0) return;
        if (left() < MIN_T) { SK.toast('보유 병력이 부족합니다.'); return; }
        pick[uid] = MIN_T;
        refresh();
        return;
      }
      const next = clamp((pick[uid] || 0) + delta, MIN_T, cap);
      const diff = next - (pick[uid] || 0);
      if (diff > left()) { SK.toast('보유 병력이 부족합니다.'); return; }
      pick[uid] = next;
      refresh();
    };

    /* v5.2 — 병력 숫자를 누르면 키패드로 직접 입력.
       2000·3000처럼 큰 수를 바로 넣고, 최소 500 ~ 상한/남은 병력으로 자동 조정된다. */
    const openTroopInput = (uid) => {
      const h = heroOf(uid);
      if (!h) return;
      if (h.actedThisMonth) { SK.sfx.play('deny'); SK.toast(`${h.name} — 이번 달 행동을 이미 마쳤습니다.`); return; }
      const on = pick[uid] != null;
      const own = on ? pick[uid] : 0;
      const cur = on ? pick[uid] : baseTroops(h);
      const maxNow = Math.max(MIN_T, Math.min(capOf(h), left() + own));
      const im = SK.modal({
        kicker: `${h.name} · 병력`, title: '병력을 직접 입력',
        body: `<div class="troop-input">
          <label>병력 <em>${fmt(MIN_T)} ~ ${fmt(maxNow)}</em></label>
          <input id="ti-num" type="number" inputmode="numeric" pattern="[0-9]*" min="${MIN_T}" max="${maxNow}" step="100" value="${cur}">
          <div class="ti-quick">${[1000, 2000, 3000, 4000, 5000, 8000, 10000].filter((v) => v <= maxNow).map((v) => `<button data-v="${v}">${fmt(v)}</button>`).join('')}</div>
          <p class="ti-note">장수 상한 ${fmt(capOf(h))} · 남은 병력 ${fmt(left() + own)} 안에서 자동으로 맞줍니다.</p>
        </div>`,
        actions: [
          { label: '취소' },
          { label: '적용', primary: true, onClick: () => {
            const el = im.el.querySelector('#ti-num');
            const v = clamp(Math.round(Number(el.value) || 0), MIN_T, maxNow);
            pick[uid] = v;
            refresh();
            SK.toast(`${h.name} 병력 ${fmt(v)}`);
          } },
        ],
      });
      const inp = im.el.querySelector('#ti-num');
      im.el.querySelectorAll('.ti-quick button').forEach((b) => { b.onclick = () => { inp.value = b.dataset.v; }; });
      setTimeout(() => { try { inp.focus(); inp.select(); } catch (e) { /* ignore */ } }, 120);
    };

    m.el.querySelectorAll('.hero-pick').forEach((el) => {
      const uid = el.dataset.uid;
      el.onclick = (e) => {
        if (e.target.closest('.hp-step')) return;
        toggleHero(uid);
      };
      /* v5.0.3 — 병력은 1명 단위로. 길게 누르면 점점 빠르게(1→5→25→100) 오른다. */
      const cntBtn = el.querySelector('.hp-count');
      if (cntBtn) cntBtn.onclick = (e) => { e.stopPropagation(); openTroopInput(uid); };   // v5.2 — 숫자 탭 → 직접 입력
      el.querySelectorAll('.hp-step button[data-d]').forEach((b) => {
        const dir = Number(b.dataset.d);
        let timer = null, held = 0;
        const tick = () => {
          held += 1;
          const step = held < 12 ? 1 : held < 30 ? 5 : held < 60 ? 25 : 100;
          adjustHero(uid, dir * step);
        };
        const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
        b.onpointerdown = (e) => {
          e.stopPropagation();
          e.preventDefault();
          held = 0;
          tick();
          timer = setInterval(tick, 55);
        };
        b.onpointerup = stop;
        b.onpointerleave = stop;
        b.onpointercancel = stop;
      });
    });
    m.el.querySelectorAll('.reg-row').forEach((row) => {
      const cls = row.dataset.cls;
      const reg = SK.REGIMENTS.find((r) => r.cls === cls);
      row.querySelector('.stepplus').onclick = () => {
        if (unitCount() >= MAX_UNITS) { SK.toast(`부대는 최대 ${MAX_UNITS}개입니다.`); return; }
        if (totalCost() + reg.cost > avail) { SK.toast('병력이 부족합니다.'); return; }
        regs[cls] += 1; refresh();
      };
      row.querySelector('.stepminus').onclick = () => { regs[cls] = Math.max(0, regs[cls] - 1); refresh(); };
    });
    refresh();
  }

  SK.openDeploy = openDeploy;
  /* v6.8a — 열세 확인창의 [다시 편성]에서 같은 편성 창을 다시 연다 */
  SK.openDeployFor = openDeploy;

  /* ───────────── v5.6 — 행군 · 도중 요격전 ─────────────
     v5.15 — 성 공격은 행군을 거친다. 첫 달 길에서 요격전/대비를 거친다.
     v5.65 — 표기 통일: 턴은 한 달이므로 행군도 '일'이 아니라 '개월'로 적는다.
     v5.66 — 바로 길로 이어진 성(1홉)은 **1개월** 행군. 80성을 2개월씩 오가며
             확인사살하던 중후반 루즈를 줄인다(밸런스 분석: 성 하나당 행군 2개월 고정).
             1개월 행군도 성 아래에서 절반 확률로 성하 야전을 먼저 치른다(stepMarches).
             2홉 이상 먼 원정은 예전처럼 2~3개월이다. */
  const MARCH_MIN = 1, MARCH_MAX = 2, MARCH_LONG = 3;
  const MARCH_REF = ['xiapi', 'langya'];
  function marchRefDist() {
    const A = CITY[MARCH_REF[0]], B = CITY[MARCH_REF[1]];
    if (!A || !B) return 120;
    return Math.hypot((A.u - B.u) * 2000, (A.v - B.v) * 1333);
  }
  SK.marchRefDist = marchRefDist;
  /* 도로·해로를 따라 몇 홉인지 (BFS). 길이 없으면 99 */
  function marchHops(origin, targetId) {
    if (!CITY[origin] || !CITY[targetId]) return 99;
    if (origin === targetId) return 0;
    const seen = new Set([origin]);
    let frontier = [origin];
    for (let d = 1; d <= 6 && frontier.length; d++) {
      const next = [];
      frontier.forEach((id) => {
        const nb = SK.allNeighbors ? SK.allNeighbors(id) : (SK.neighbors(id) || []);
        nb.forEach((n) => {
          if (seen.has(n)) return;
          seen.add(n);
          next.push(n);
        });
      });
      if (seen.has(targetId)) return d;
      frontier = next;
    }
    return 99;
  }
  SK.marchHops = marchHops;
  function marchTurns(origin, targetId) {
    const a = CITY[origin], b = CITY[targetId];
    if (!a || !b) return MARCH_MAX;
    const d = Math.hypot((a.u - b.u) * 2000, (a.v - b.v) * 1333);
    const ref = marchRefDist();
    const hops = marchHops(origin, targetId);
    /* v5.66 — 바로 길로 이어진 성(육로 1홉)은 한 달.
       배로만 건너는 성(해로 1홉)은 항해라 2개월, 2홉 이상은 2~3개월로 남긴다. */
    const roadAdj = (SK.neighbors(origin) || []).indexOf(targetId) >= 0;
    if (hops === 1 && roadAdj) return MARCH_MIN;
    if (hops <= 1) return MARCH_MAX;
    if (hops >= 3 || d >= ref * 2.6) return MARCH_LONG;
    return MARCH_MAX;
  }
  SK.marchTurns = marchTurns;

  /* ══════════════════════════════════════════════════════════════
     v5.88 — 수송·장수 이동도 한 달 한 칸 (SK.state.transitQueue)
     · 예전에는 수송·전출을 누르면 그 자리에서 도착해 국경 너머 성에
       병력이 순간이동했다. 이제 SK.ROADS·SK.SEALANES로 이어진 칸 수만큼
       달이 걸리고, 월 턴이 바뀔 때 한 칸씩 당겨져 도착한다.
     · 1칸 = 1턴(다음 달 도착) · 2칸 = 2턴 · 3칸 이상도 그대로 (최대 6)
     · 실린 병력·금·군량은 출발 성에서 즉시 빠지고, 도착할 때 받는 성에 들어간다.
     · 장수는 이동 중에 어느 성에도 주둔하지 않는다 (cityGens 제외, '이동 중' 표시).
     ══════════════════════════════════════════════════════════════ */
  function transitTurns(from, to) {
    if (!from || !to || from === to) return 0;
    const hop = SK.marchHops ? SK.marchHops(from, to) : 1;
    const n = (hop >= 99 || hop < 1) ? 1 : hop;
    return Math.max(1, Math.min(6, n));
  }
  SK.transitTurns = transitTurns;

  function transitPush(s, entry) {
    s.transitQueue = Array.isArray(s.transitQueue) ? s.transitQueue : [];
    const e = Object.assign({ id: 'tr' + ((s.transitSeq = (s.transitSeq || 0) + 1)), started: s.turn || 1 }, entry);
    e.left = Math.max(1, Number(e.left) || 1);
    e.total = Math.max(e.left, Number(e.total) || e.left);
    (e.heroes || []).forEach((uid) => {
      const h = (s.heroes || []).find((x) => x.uid === uid);
      if (!h) return;
      h.transitTo = e.to; h.transitLeft = e.left; h.actedThisMonth = true;
    });
    s.transitQueue.push(e);
    return e;
  }
  SK.transitPush = transitPush;

  function transitCargoText(e) {
    const parts = [];
    if (e.troops) parts.push(`병력 ${fmt(e.troops)}`);
    if (e.gold) parts.push(`금 ${fmt(e.gold)}`);
    if (e.food) parts.push(`군량 ${fmt(e.food)}`);
    if ((e.heroes || []).length) parts.push(`장수 ${e.heroes.length}명`);
    return parts.join(' · ') || '빈 수레';
  }
  SK.transitCargoText = transitCargoText;

  /* 월 턴이 바뀔 때 한 칸씩 — 도착한 수송을 실제로 풀어 준다 */
  function transitStep(s) {
    const out = [];
    const q = Array.isArray(s.transitQueue) ? s.transitQueue : [];
    if (!q.length) return out;
    const keep = [];
    q.forEach((e) => {
      if (!e || !e.to) return;
      e.left = Math.max(0, (Number(e.left) || 0) - 1);
      (e.heroes || []).forEach((uid) => {
        const h = (s.heroes || []).find((x) => x.uid === uid);
        if (h) h.transitLeft = e.left;
      });
      if (e.left > 0) { keep.push(e); return; }
      /* 도착 — 받는 성이 아직 내 것이면 그대로 넣고, 아니면 출발지·가까운 내 성으로 돌려보낸다 */
      let dstId = e.to;
      let dst = s.cities[dstId];
      if (!dst || dst.owner !== PF()) {
        const back = (s.cities[e.from] && s.cities[e.from].owner === PF()) ? e.from : fieldHome(e.from);
        out.push({ kind: 'lost', text: `${CITY[e.to] ? CITY[e.to].name : '도착지'}이(가) 우리 것이 아니라 ${transitCargoText(e)}을(를) ${back && CITY[back] ? CITY[back].name : '가까운 성'}으로 되돌렸습니다` });
        dstId = back; dst = back ? s.cities[back] : null;
      }
      if (!dst) {
        out.push({ kind: 'lost', text: `${transitCargoText(e)}이(를) 길에서 사라졌습니다 (돌아갈 성이 없음)` });
        (e.heroes || []).forEach((uid) => { const h = (s.heroes || []).find((x) => x.uid === uid); if (h) { h.transitTo = null; h.transitLeft = 0; } });
        return;
      }
      const room = Math.max(0, cityCap(dst) - Math.round(dst.troops || 0));
      const put = Math.min(Number(e.troops) || 0, room);
      if (put) dst.troops = Math.round((dst.troops || 0) + put);
      if (e.gold) dst.gold = (dst.gold || 0) + e.gold;
      if (e.food) dst.food = (dst.food || 0) + e.food;
      const overflow = (Number(e.troops) || 0) - put;
      if (overflow > 0 && s.cities[e.from] && s.cities[e.from].owner === PF()) {
        s.cities[e.from].troops = Math.round((s.cities[e.from].troops || 0) + overflow);
      }
      const names = [];
      (e.heroes || []).forEach((uid) => {
        const h = (s.heroes || []).find((x) => x.uid === uid);
        if (!h) return;
        h.city = dstId; h.transitTo = null; h.transitLeft = 0;
        names.push(h.name);
      });
      const where = CITY[dstId] ? CITY[dstId].name : dstId;
      out.push({ kind: 'arrive', text: `${where} 도착 — ${transitCargoText(e)}${overflow > 0 ? ` (자리 부족으로 병력 ${fmt(overflow)}은 출발 성에 남음)` : ''}` });
    });
    s.transitQueue = keep;
    return out;
  }
  SK.transitStep = transitStep;

  /* 아직 수성전에 못 들어간 원군 — 다음 달이 되면 성으로 들어간다 */
  function reinforceStep(s) {
    const r = s.reinforce;
    if (!r || !r.target) return null;
    if (Number(r.arriveTurn || 0) > Number(s.turn || 1)) return null;
    if (s.pendingInvasion && s.pendingInvasion.target === r.target) return null;   // 그 수성전에서 함께 싸운다
    const dest = s.cities[r.target];
    const home = s.cities[r.from];
    const targetOk = !!(dest && dest.owner === PF());
    const total = (r.units || []).reduce((a, u) => a + (u.troops || 0), 0);
    const room = targetOk ? Math.max(0, cityCap(dest) - Math.round(dest.troops || 0)) : 0;
    const put = Math.min(total, room);
    if (targetOk && put) dest.troops = Math.round((dest.troops || 0) + put);
    if (!targetOk && home) home.troops = Math.min(cityCap(home), Math.round((home.troops || 0) + total));
    (r.units || []).forEach((u) => {
      if (!u.uid) return;
      const h = (s.heroes || []).find((x) => x.uid === u.uid);
      if (!h) return;
      delete h.rfgTo;
      if (targetOk) h.city = r.target;
      h.actedThisMonth = true;
    });
    s.reinforce = null;
    const nm = CITY[r.target] ? CITY[r.target].name : r.target;
    return { kind: targetOk ? 'arrive' : 'lost', text: targetOk
      ? `${nm} 원군 도착 — 병력 ${fmt(put)}${put < total ? ` (자리 부족 ${fmt(total - put)}은 원 성에 남음)` : ''}`
      : `${nm}이(가) 우리 것이 아니라 원군 병력 ${fmt(total)}이(가) ${CITY[r.from] ? CITY[r.from].name : '원 성'}으로 돌아갔습니다` };
  }
  SK.reinforceStep = reinforceStep;

  /* 성 화면 · 내정 탭에 붙는 '이동 중' 안내 */
  function transitStripHtml(cityId) {
    const s = SK.state;
    const q = (s && Array.isArray(s.transitQueue) ? s.transitQueue : []).filter((e) => e && (e.from === cityId || e.to === cityId));
    if (!q.length) return '';
    const rows = q.slice(0, 5).map((e) => {
      const outbound = e.from === cityId;
      const other = CITY[outbound ? e.to : e.from];
      const nm = outbound ? `이 성 → ${other ? other.name : '?'}` : `${other ? other.name : '?'} → 이 성`;
      const hn = (e.heroes || []).map((uid) => ((s.heroes || []).find((h) => h.uid === uid) || {}).name).filter(Boolean);
      return `<div class="ct-row"><b>${nm}</b><span>${transitCargoText(e)}${hn.length ? ` — ${hn.slice(0, 3).join('·')}${hn.length > 3 ? ' 외' : ''}` : ''}</span><em>${e.left}개월 남음</em></div>`;
    }).join('');
    return `<div class="city-transit"><p class="ct-head">이동 중 <em>칸마다 한 달 — 도착하면 다음 달 정산에 반영</em></p>${rows}${q.length > 5 ? `<p class="ct-more">${q.length - 5}건 더 있습니다.</p>` : ''}</div>`;
  }
  SK.transitStripHtml = transitStripHtml;

  function marchUnitTroops(units) { return (units || []).reduce((n, u) => n + (u.troops || 0), 0); }

  function startMarch(opts) {
    const s = SK.state;
    s.marches = s.marches || [];
    const id = 'm' + (s.marchSeq = (s.marchSeq || 0) + 1);
    const total = marchTurns(opts.origin, opts.targetId);
    const m = { id, origin: opts.origin, target: opts.targetId, type: opts.type,
      units: opts.units.map((u) => Object.assign({}, u)), total, left: total,
      heroes: opts.units.filter((u) => u.kind === 'hero').map((u) => u.uid), started: s.turn };
    s.marches.push(m);
    m.heroes.forEach((uid) => { const h = s.heroes.find((x) => x.uid === uid); if (h) { h.marchId = id; h.actedThisMonth = true; } });
    SK.save();
    return m;
  }
  SK.startMarch = startMarch;

  /* ══════════════════════════════════════════════════════════════
     v5.11 — 원정 부대 [긴급 회군]
     성이 침공받을 때 밖으로 나간 주력 부대를 즉시 불러들여 수성전에 합류시킨다.
     (행군 중이던 병력·장수는 출발 성으로 돌아온다)
     ══════════════════════════════════════════════════════════════ */
  function marchUnitsTroops(m) { return (m.units || []).reduce((a, u) => a + (u.troops || 0), 0); }
  /* ══════════════════════════════════════════════════════════════
     v5.31 — 행군 도중 출발 성을 잃었을 때 부대가 돌아갈 곳
     예전에는 회군·요격 패배·전투 중 이탈 병력이 '이제 적의 성이 된 출발지'에
     그대로 합쳐졌다(병력·장수가 적 성으로 사라졌다). 이제 같은 세력의 가장 가까운 성으로
     돌아가고, 남은 성이 하나도 없으면 null(=유랑군)을 돌려준다.
     ══════════════════════════════════════════════════════════════ */
  function fieldHome(originId) {
    const s = SK.state;
    if (!s || !s.cities) return null;
    const home = s.cities[originId];
    if (home && home.owner === PF()) return originId;
    const from = SK.CITY[originId];
    let best = null;
    SK.CITY_LIST.forEach((c) => {
      const cs = s.cities[c.id];
      if (!cs || cs.owner !== PF()) return;
      const d = from ? Math.hypot((from.u - c.u) * 2000, (from.v - c.v) * 1333) : 0;
      if (!best || d < best.d) best = { id: c.id, d };
    });
    return best ? best.id : null;
  }
  SK.fieldHome = fieldHome;
  /* v5.89 — 긴급 회군 삭제 (사용자 지시: 출병 탭·창에서 제거).
     남은 호출이 있어도 게임이 서지 않게 안내만 띄우고 아무것도 바꾸지 않는다. */
  SK.recallMarch = function () {
    SK.toast('긴급 회군은 v5.89에서 삭제되었습니다.');
    return false;
  };
  /* ══════════════════════════════════════════════════════════════
     v5.16 — 천하통일 엔딩
     · 모든 거점(80)이 내 깃발 아래 들어오면 한 번만 축하 화면을 연다
     · 걸린 달 수·장수·명성·도감 수집률을 함께 보여 주고, 계속 둘러볼 수 있게 한다
     ══════════════════════════════════════════════════════════════ */
  function ownedCount(s) {
    s = s || SK.state;
    if (!s || !s.cities) return 0;
    return SK.CITY_LIST.filter((c) => s.cities[c.id] && s.cities[c.id].owner === PF()).length;
  }
  SK.ownedCount = ownedCount;
  /* ══════════════════════════════════════════════════════════════
     v6.10 — 천하통일 엔딩 (80거점 · 왕조 목판·비단)
     · 내 깃발이 80거점에 모두 서면 한 번만 축하 화면을 연다 (s.unified 로 기억)
     · 적대 세력이 전멸해 지도에 적 성이 하나도 없으면, 남은 재야 호족 성을
       '스스로 문을 연 것'으로 넘겨받아 80/80을 맞추고 역시 통일로 본다
     · 결산표(통일 시점·소요 기간·전투 승률·장수·보물·등급) + MVP + 장수 코믹 축사
     · [🏆 명예의 전당 기록 & 새 천하] · [🗺️ 천하 계속 둘러보기]
     ══════════════════════════════════════════════════════════════ */
  const HALL_KEY = 'samgukji-jojo-hall-of-fame';
  const HALL_MAX = 20;

  /* 전투 전적 — js/battle.js 의 승패 함수가 부른다 (결산표의 'N전 N승') */
  function recBattle(win) {
    const s = SK.state;
    if (!s) return null;
    const r = s.rec || (s.rec = { battles: 0, wins: 0 });
    r.battles = Math.max(0, Math.round(Number(r.battles) || 0)) + 1;
    if (win) r.wins = Math.max(0, Math.round(Number(r.wins) || 0)) + 1;
    return r;
  }
  SK.recBattle = recBattle;

  /* 적대(비-공백) 세력이 아직 가진 성 — 0이면 재야 호족만 남은 것 */
  function hostileCities(s) {
    s = s || SK.state;
    if (!s || !s.cities) return [];
    return SK.CITY_LIST.filter((c) => {
      const st = s.cities[c.id];
      return !!st && st.owner !== PF() && st.owner !== 'neutral';
    });
  }
  SK.hostileCities = hostileCities;

  /* 남은 재야 호족 성을 넘겨받는다 (적대 세력 전멸 → 천하통일) */
  function sealNeutralCities(s) {
    /* v6.19c — 튜토리얼 판은 나머지 86거점이 일부러 재야다. 여기서 넘겨받으면
       첫 달에 천하통일이 터지므로 아예 손대지 않는다. */
    if (!s || s.tutorial || s.story) return 0;
    let n = 0;
    SK.CITY_LIST.forEach((c) => {
      const st = s.cities[c.id];
      if (!st || st.owner === PF()) return;
      st.owner = PF();
      st.genIds = [];
      st.governor = null;
      st.advisor = null;
      st.auto = true;
      st.bandit = false;
      st.scoutedUntil = 0;
      if (st.train == null) st.train = 50;
      if ((st.loyalty || 0) < 55) st.loyalty = 55;
      n += 1;
    });
    if (n) {
      s.neutralSealed = (Number(s.neutralSealed) || 0) + n;
      if (syncFactionCities) { try { syncFactionCities(s); } catch (e) { /* ignore */ } }
    }
    return n;
  }
  SK.sealNeutralCities = sealNeutralCities;

  /* ══════════════════════════════════════════════════════════════
     v6.14 — 한국 · 중원 분리 출시 (한국 패키지 pack_korea)
     ──────────────────────────────────────────────────────────────
     · 기본판(중원 모드 · campaignMode 'jungwon')
       요동까지가 내 대륙이다. 한반도(한국 지역)는 지도에서 봉인(안개)이고,
       중원(요동 포함)을 모두 차지하면 '한국 보스 세력 침공'이 발동하며
       한반도가 열리고 한국 명장 보스 세력이 등장한다. 그 보스까지 격파하면
       최종 천하통일(v6.13 후일담 크레딧 + 2회차 천하 대란).
     · 한국 패키지(한국 모드 · campaignMode 'korea')
       한반도(+요동)에서 한국 세력으로 시작한다. 중원은 봉인이고, 회랑
       (산해관 · 북평 · 계 · 남피 · 업 · 평원 · 진양)만 열려 있다.
       한반도를 통일하고 업 · 진양 · 평원 세 관문을 차지하면 '중국 보스전'이
       발동하며 중원 전체가 보스 땅으로 열린다. 그 보스까지 이기면 최종 통일.
     · 두 모드는 같은 문법의 대칭 구조다 — "내 대륙을 통일하면 반대편 대륙의
       보스가 온다". 한쪽만 최종 보스를 갖지 않는다.
     · 봉인된 땅은 지도 표시 · 출진 · AI 모두 막는다. 옛 세이브가 이미 가진
       성은 봉인하지 않으므로 기존 저장을 빼앗지 않는다.
     ══════════════════════════════════════════════════════════════ */
  const MODE_JUNGWON = 'jungwon', MODE_KOREA = 'korea';
  /* 중원 → 한반도로 넘어가는 회랑. 이 일곱 곳만 한국 캠페인에서 처음부터 열린다.
     (요동 → 산해관 → 북평 → 계 → 남피 → 업/평원, 업 → 진양) */
  const KOREA_CORRIDOR = ['shanhaiguan', 'beiping', 'ji', 'nanpi', 'ye', 'pingyuan', 'jinyang'];
  /* 한국 캠페인에서 '중국 보스전'을 여는 세 관문 (사용자 확정: 업 12 · 진양 9 · 평원 17) */
  const KOREA_GATEWAYS = ['ye', 'jinyang', 'pingyuan'];

  function campaignModeOf(s) {
    s = s || SK.state;
    return (s && s.campaignMode === MODE_KOREA) ? MODE_KOREA : MODE_JUNGWON;
  }
  SK.campaignModeOf = campaignModeOf;
  function koreaCityIds() { return SK.CITY_LIST.filter((c) => c.region === '한국').map((c) => c.id); }
  function nonKoreaCityIds() { return SK.CITY_LIST.filter((c) => c.region !== '한국').map((c) => c.id); }
  SK.koreaCityIds = koreaCityIds;
  SK.nonKoreaCityIds = nonKoreaCityIds;

  /* 봉인된 거점 집합 — 성 1곳을 차지할 때마다 다시 계산한다(가벼운 메모) */
  let sealCacheKey = '', sealCacheSet = null;
  /* v6.14 — v6.13 이전에 '한국 세력'으로 시작한 옛 세이브는 분리 이전 그대로 둔다.
     (그 세이브에는 봉인도, 한국 보스도 없다 — 80거점 천통을 예전처럼 노린다) */
  function legacyKoreaPlayer(s) {
    s = s || SK.state;
    return !!(s && s.playerFaction && SK.factionGroup(s.playerFaction) === '한국');
  }
  SK.legacyKoreaPlayer = legacyKoreaPlayer;
  function sealedSet(s) {
    s = s || SK.state;
    if (!s || !s.cities || !SK.CITY_LIST.length) return sealCacheSet || new Set();
    const pf = s.playerFaction;
    let mineN = 0;
    SK.CITY_LIST.forEach((c) => { const cs = s.cities[c.id]; if (cs && cs.owner === pf) mineN += 1; });
    const key = [campaignModeOf(s), s.koreaBoss ? 1 : 0, s.chinaBoss ? 1 : 0, mineN, SK.CITY_LIST.length].join('|');
    if (key === sealCacheKey && sealCacheSet) return sealCacheSet;
    const out = new Set();
    const mode = campaignModeOf(s);
    if (mode === MODE_JUNGWON && legacyKoreaPlayer(s)) {
      sealCacheKey = key; sealCacheSet = out;
      return out;
    }
    if (mode === MODE_KOREA) {
      if (!s.chinaBoss) {
        SK.CITY_LIST.forEach((c) => {
          if (c.region === '한국') return;                 // 한반도(+요동)는 내 대륙
          if (KOREA_CORRIDOR.indexOf(c.id) >= 0) return;    // 회랑은 전선 확장 대상
          const cs = s.cities[c.id];
          if (cs && cs.owner === pf) return;               // 옛 세이브가 이미 가진 성은 지킨다
          out.add(c.id);
        });
      }
    } else if (!s.koreaBoss) {
      SK.CITY_LIST.forEach((c) => {
        if (c.region !== '한국') return;                   // 중원(요동 포함)은 내 대륙
        const cs = s.cities[c.id];
        if (cs && cs.owner === pf) return;
        out.add(c.id);
      });
    }
    sealCacheKey = key; sealCacheSet = out;
    return out;
  }
  SK.sealedSet = sealedSet;
  function isSealed(id) { return sealedSet(SK.state).has(String(id)); }
  SK.isSealed = isSealed;
  function sealClear() { sealCacheKey = ''; sealCacheSet = null; }
  SK.sealClear = sealClear;

  /* 봉인된 땅 안내 — 지도에서 누르면 왜 못 가는지 한 창으로 알려 준다 */
  function sealedNote(id) {
    const s = SK.state;
    if (!s) return;
    const c = SK.CITY[id] || {};
    const name = c.name || '이 거점';
    if (campaignModeOf(s) === MODE_KOREA) {
      SK.modal({
        kicker: '봉인된 중원', title: `${name} — 아직 길이 열리지 않았습니다`,
        body: `<div class="pack-seal-note"><span class="psn-seal">封</span>
          <p class="modal-p">한국 패키지 캠페인은 <b>한반도</b>에서 시작합니다. 중원은 안개에 잠겨 있고,
          서쪽 <b>회랑</b>(산해관 · 북평 · 계 · 남피 · 업 · 평원 · 진양)만 열려 있습니다.</p>
          <ul class="psn-list">
            <li>한반도를 통일한 뒤 <b>업 · 진양 · 평원</b> 세 관문을 차지하세요.</li>
            <li>그 순간 <b>중국 보스전</b>이 열리고 중원 전체가 보스 땅이 됩니다.</li>
          </ul></div>`,
        actions: [{ label: '닫기', primary: true }],
      });
      return;
    }
    SK.modal({
      kicker: '봉인된 한반도', title: `${name} — 안개에 잠겨 있습니다`,
      body: `<div class="pack-seal-note"><span class="psn-seal">封</span>
        <p class="modal-p">기본판(중원)은 <b>요동까지</b>가 내 대륙입니다. 한반도 ${koreaCityIds().length}거점은 지금 봉인되어 있습니다.</p>
        <ul class="psn-list">
          <li><b>중원을 모두 통일</b>하면 <b>한국 보스 세력이 침공</b>하며 이 땅이 열립니다.</li>
          <li>한국 보스까지 격파하면 최종 천하통일입니다.</li>
          <li>한반도에서 시작하고 싶다면 <b>한국 패키지</b>(4,900원) 캠페인을 고르세요.</li>
        </ul></div>`,
      actions: [{ label: '닫기', primary: true }],
    });
  }
  SK.sealedNote = sealedNote;

  /* ══════════════════════════════════════════════════════════════
     v6.21 — 봉인 대륙의 랜덤 통일 보스
     · 새 게임을 시작하면 반대편 대륙(봉인 구역)은 다섯 세력 중 하나가 이미
       통일해 둔 땅이 된다 — 성은 시설 Lv.5 · 농업·상업·치안·성벽·훈련·민심 100
       · 풀병력으로 대기하고, 그 세력 장수가 성마다 앉아 있다.
     · 봉인이 풀리는 triggerBoss 순간 그 세력이 그대로 깨어나며,
       보스 장수 레벨은 그때 플레이어 장수 평균 + 3으로 맞춘다.
     · 봉인 중에는 그 세력이 밖으로 나가지 않는다(출진·외교·성장 정지).
     ══════════════════════════════════════════════════════════════ */
  const SEAL_BOSS_POOL = {
    korea: ['goguryeo', 'baekje', 'silla', 'goryeo', 'joseon'],
    china: ['caocao', 'liubei', 'sunquan', 'yuanshao', 'dongzhuo'],
  };
  SK.SEAL_BOSS_POOL = SEAL_BOSS_POOL;
  /* 봉인 통일 세력의 이름·군주 — 시나리오 표에 없는 세력(백제·신라 등)도 여기서 채운다 */
  const SEAL_BOSS_NAME = {
    goguryeo: '고구려', baekje: '백제', silla: '신라', goryeo: '고려', joseon: '조선',
    caocao: '조조군', liubei: '유비군', sunquan: '손권군', yuanshao: '원소군', dongzhuo: '동탁군',
  };
  const SEAL_BOSS_LORD = {
    goguryeo: '광개토대왕', baekje: '근초고왕', silla: '진흥왕', goryeo: '왕건', joseon: '이성계',
    caocao: '조조', liubei: '유비', sunquan: '손권', yuanshao: '원소', dongzhuo: '동탁',
  };
  /* 보스 등장 대사 — 게임 톤(귀엽고 코믹)에 맞춘 한 줄 */
  const SEAL_BOSS_INTRO = {
    goguryeo: '압록강은 우리가 다 건넜다! 이제 네가 건너올 차례야~',
    baekje: '한반도는 우리 접시였어요. 이제 서쪽 밥상도 좀 볼까요?',
    silla: '통일은 저희가 먼저 해 봤거든요? 화랑들이 심심해 죽겠답니다.',
    goryeo: '팔만대장경은 못 들고 왔지만, 팔만 군세는 들고 왔습니다!',
    joseon: '거북선 한 척이면 되는데… 아끼지 않고 전부 보냈습니다.',
    caocao: '중원은 전부 내 땅이다! 조조의 깃발 앞에 무릎… 어? 왜 안 꿇어?',
    liubei: '한반도에서 올라온 용사여, 인의의 이름으로 맞아 주겠다! (눈물)',
    sunquan: '강동의 배들은 다 준비됐다. 너희 뱃길은 우리가 끊는다!',
    yuanshao: '사세삼공의 위엄을 한반도까지 보여 주마! …식량은 누가 챙겼지?',
    dongzhuo: '중원은 내 것이다! 낙양으로 와서 내 잔치상이나 치워라!',
  };
  const BOSS_LV_GAP = 3;              // 봉인 해제 때 보스 장수 = 내 장수 평균 + 3
  const BOSS_LV_MAX = 30;
  SK.BOSS_LV_GAP = BOSS_LV_GAP;
  /* 어느 대륙의 보스가 이번 판에 봉인되어 있는가 — 중원 시작이면 한국, 한국 시작이면 중원 */
  function sealBossSideOf(s) {
    s = s || SK.state;
    return campaignModeOf(s) === MODE_KOREA ? 'china' : 'korea';
  }
  SK.sealBossSideOf = sealBossSideOf;
  /* 새 게임 시작 때 보스가 통일해 두는 땅 — 중원 시작은 한반도 25, 한국 시작은 봉인된 중원 55 */
  function sealedRegionIds(s, side) {
    s = s || SK.state;
    side = side || sealBossSideOf(s);
    if (!s || !s.cities) return [];
    const mine = (id) => !!(s.cities[id] && s.cities[id].owner === s.playerFaction);
    if (side === 'korea') return koreaCityIds().filter((id) => !mine(id));
    return Array.from(sealedSet(s)).filter((id) => {
      const c = SK.CITY[id];
      return !!c && c.region !== '한국' && !mine(id);
    });
  }
  SK.sealedRegionIds = sealedRegionIds;
  /* 아직 봉인된(잠들어 있는) 보스 세력 id — 깨어난 뒤에는 null */
  function sealedBossDormant(s) {
    s = s || SK.state;
    if (!s || !s.sealedBossFid) return null;
    const side = s.sealedBossSide || sealBossSideOf(s);
    if (side === 'korea' ? s.koreaBoss : s.chinaBoss) return null;
    return s.sealedBossFid;
  }
  SK.sealedBossDormant = sealedBossDormant;
  function sealedBossInfo(s) {
    s = s || SK.state;
    if (!s || !s.sealedBossFid) return null;
    const fid = s.sealedBossFid;
    const side = s.sealedBossSide || sealBossSideOf(s);
    const cities = SK.CITY_LIST.filter((c) => s.cities[c.id] && s.cities[c.id].owner === fid);
    return {
      fid, side, dormant: !!sealedBossDormant(s),
      name: (s.factions[fid] || {}).name || SEAL_BOSS_NAME[fid] || fid,
      lord: (s.factions[fid] || {}).lord || SEAL_BOSS_LORD[fid] || '',
      cities: cities.length,
      troops: cities.reduce((a, c) => a + (s.cities[c.id].troops || 0), 0),
    };
  }
  SK.sealedBossInfo = sealedBossInfo;
  /* 내 장수 전원의 현재 레벨 평균 — 보스 레벨 눈금의 기준 */
  function playerAvgGenLv(s) {
    s = s || SK.state;
    const hs = ((s && s.heroes) || []).filter((h) => h && !h.captured);
    if (!hs.length) return 1;
    return hs.reduce((a, h) => a + (Number(h.lv) || 1), 0) / hs.length;
  }
  SK.playerAvgGenLv = playerAvgGenLv;
  function bossLevelTarget(s) {
    const avg = playerAvgGenLv(s);
    return Math.min(BOSS_LV_MAX, Math.max(1, Math.round(avg) + BOSS_LV_GAP));
  }
  SK.bossLevelTarget = bossLevelTarget;
  /* 직전 판과 같은 세력이 연달아 나오지 않게 한 번은 비켜 뽑는다 */
  let lastSealBossFid = '';
  function pickSealBossFid(side, s) {
    s = s || SK.state;
    const all = SEAL_BOSS_POOL[side] || [];
    const pool = all.filter((fid) => fid !== s.playerFaction);
    const src = pool.length ? pool : all;
    if (!src.length) return null;
    let fid = src[Math.floor(Math.random() * src.length)];
    if (src.length > 1 && fid === lastSealBossFid) {
      fid = src[(src.indexOf(fid) + 1 + Math.floor(Math.random() * (src.length - 1))) % src.length];
    }
    lastSealBossFid = fid;
    return fid;
  }
  SK.pickSealBossFid = pickSealBossFid;
  /* 봉인 세력의 명부 — 초기 식구(EARLY_RETAINERS) 먼저, 그 뒤 같은 계열 인물로 채운다.
     계열 혼합 금지 규칙(위·촉·오·군웅·한국)은 여기서도 지킨다.
     · 봉인 대륙은 '시공에서 뽑혀 나온 통일 왕조'라 등장 연도 제한을 두지 않는다
       (제한을 두면 190년 기준 한국 인물이 26명만 남아 25거점을 못 채운다).
       대신 그 시대에 이미 등장한 인물을 앞세우고, 뒤에 다른 시대 인물을 붙인다.
     · 그래도 성이 비면 보스 데이터(korea_campaign.json bosses.*.elites)의 이름으로 채운다. */
  function sealBossRoster(s, fid, need, side) {
    const year = eraYearOf(s);
    const used = garrisonedIds(s);
    const grp = poolGroupOf(fid);
    const rank = { S: 0, A: 1, B: 2, C: 3 };
    const tRank = (t) => (rank[t] == null ? 3 : rank[t]);
    const norm = (n) => (SK.normName ? SK.normName(n) : String(n || '').trim());
    const out = [];
    const seen = new Set();
    const push = (g) => {
      if (!g || seen.has(g.id) || out.length >= need) return;
      seen.add(g.id);
      out.push(g);
    };
    /* ① 군주 → 그 세력의 초기 식구 */
    const lordN = norm(SEAL_BOSS_LORD[fid] || (SK.FACTIONS[fid] || {}).lord || '');
    if (lordN && SK.GEN_BY_NAME[lordN]) push(SK.GEN_BY_NAME[lordN]);
    (SK.EARLY_RETAINERS[fid] || []).forEach((n) => {
      const g = SK.GEN_BY_NAME[norm(n)];
      if (g && !used.has(g.id)) push(g);
    });
    /* ② 같은 계열 인물 — 지금 시대 인물 → 등급 → 능력치 순 */
    SK.GENERALS
      .filter((g) => g && genPoolGroup(g) === grp && !used.has(g.id) && !seen.has(g.id))
      .sort((a, b) => ((SK.debutOk && SK.debutOk(b, year) ? 1 : 0) - (SK.debutOk && SK.debutOk(a, year) ? 1 : 0))
        || (tRank(a.tier) - tRank(b.tier)) || ((b.war + b.intel) - (a.war + a.intel)))
      .forEach(push);
    /* ③ 마지막 — 보스 데이터의 정예 명단으로 빈 성을 메운다 */
    ((bossCfg(side).elites) || []).forEach((n) => {
      const g = SK.GEN_BY_NAME[norm(n)];
      if (g && !used.has(g.id)) push(g);
    });
    return out;
  }
  SK.sealBossRoster = sealBossRoster;
  /* 성 등급 순서 — 수도부터 장수를 앉힌다 */
  const SEAL_TYPE_ORDER = { capital: 0, mid: 1, town: 2, fortress: 3, pass: 4 };
  function seedSealedBoss(s, opts) {
    s = s || SK.state;
    const opt = opts || {};
    if (!s || !s.cities || !SK.CITY_LIST.length) return null;
    if (s.tutorial || s.story || (SK.isTutorial && SK.isTutorial())) return null;
    if (s.koreaBoss || s.chinaBoss) return null;
    if (s.sealedBossFid && s.factions && s.factions[s.sealedBossFid]) return s.sealedBossFid;
    const side = opt.side || sealBossSideOf(s);
    const ids = sealedRegionIds(s, side).slice();
    if (!ids.length) return null;
    const pool = (SEAL_BOSS_POOL[side] || []).filter((x) => x !== s.playerFaction);
    const fid = (opt.fid && pool.indexOf(opt.fid) >= 0) ? opt.fid : pickSealBossFid(side, s);
    if (!fid) return null;
    const f = ensureFactionEntry(s, fid, side);
    f.name = SEAL_BOSS_NAME[fid] || (SK.FACTIONS[fid] || {}).name || f.name;
    f.lord = SEAL_BOSS_LORD[fid] || f.lord || '';
    f.color = SK.FACTION_COLOR[fid] || f.color;
    f.mark = SK.FACTION_MARK[fid] || f.mark;
    f.allies = []; f.enemies = [];
    /* ① 성 — 시설 Lv.5 · 내정·성벽·훈련·민심 100 · 풀병력 */
    let troops = 0;
    ids.forEach((id) => {
      const cs = s.cities[id];
      if (!cs) return;
      const c = SK.CITY[id] || {};
      cs.owner = fid;
      cs.bandit = false; cs.auto = true; cs.wounded = 0; cs.scoutedUntil = 0;
      cs.genIds = []; cs.genLv = {}; cs.genExp = {}; cs.genMerit = {};
      if (!Array.isArray(cs.slots)) ensureSlots(cs, c);
      cs.slots.forEach((sl) => { if (sl && sl.key) sl.lv = 5; });     // 시설 전부 Lv.5
      cs.agri = 100; cs.comm = 100; cs.order = 100;
      cs.def = 100; cs.train = 100; cs.loyalty = 100;
      cs.troops = cityCap(cs);                                        // 풀병력(인구 상한 100%)
      troops += cs.troops;
    });
    /* ② 장수 — 수도·중도시부터 성마다 2~3명, 남는 인물은 큰 성부터 한 명씩 더 */
    const typeRank = (t) => (SEAL_TYPE_ORDER[t] == null ? 3 : SEAL_TYPE_ORDER[t]);
    const cities = ids.map((id) => SK.CITY[id]).filter(Boolean)
      .sort((a, b) => (typeRank(a.type) - typeRank(b.type))
        || ((b.baseTroops || 0) - (a.baseTroops || 0)));
    const roster = sealBossRoster(s, fid, Math.min(ids.length * 4, 240), side);
    const names = [];
    let ri = 0;
    const seat = (cs, g) => {
      if (!g || !cs) return;
      cs.genIds.push(g.id);
      cs.genLv[g.id] = clamp(Math.round(SK.genLv(g) || 1), 1, 30);
      cs.genExp[g.id] = 0; cs.genMerit[g.id] = 0;
      if (names.indexOf(g.name) < 0) names.push(g.name);
    };
    /* 성마다 돌아가며 앉힌다 — 명부가 모자라도 앞 성만 차고 뒤 성이 비지 않게 */
    const wants = cities.map((c) => ((c.type === 'capital' || c.type === 'mid') ? 3 : 2));
    const maxWant = wants.length ? Math.max.apply(null, wants) : 0;
    for (let k = 0; k < maxWant && ri < roster.length; k += 1) {
      cities.forEach((c, i) => {
        if (ri >= roster.length || k >= wants[i]) return;
        seat(s.cities[c.id], roster[ri++]);
      });
    }
    let spot = 0;
    while (ri < roster.length && cities.length && spot < 4000) {
      const c = cities[spot % cities.length]; spot += 1;
      seat(s.cities[c.id], roster[ri++]);
    }
    /* ③ 그래도 장수 없는 성은 그 대륙의 남은 인물로 한 명씩 — '거점마다 장수'를 비우지 않는다 */
    const empty = cities.filter((c) => !(s.cities[c.id].genIds || []).length);
    if (empty.length) {
      const used2 = garrisonedIds(s);
      const tRank2 = { S: 0, A: 1, B: 2, C: 3 };
      SK.GENERALS
        .filter((g) => g && !used2.has(g.id) && (side === 'korea' ? genPoolGroup(g) === '한국' : genPoolGroup(g) !== '한국'))
        .sort((a, b) => ((tRank2[a.tier] == null ? 3 : tRank2[a.tier]) - (tRank2[b.tier] == null ? 3 : tRank2[b.tier]))
          || ((b.war + b.intel) - (a.war + a.intel)))
        .slice(0, empty.length)
        .forEach((g, i) => seat(s.cities[empty[i].id], g));
    }
    f.generals = names.slice();
    if (names[0] && names[0] !== f.lord) f.lord = f.lord || names[0];
    f.capital = cities.length ? cities[0].id : f.capital;
    /* ③ 세이브 표식 */
    s.sealedBossFid = fid;
    s.sealedBossSide = side;
    s.sealedBossLord = f.lord;
    s.sealedBossAt = s.turn || 1;
    s.sealedBossTroops = troops;
    /* ④ 봉인 구역 밖의 성을 잃은 세력은 조용히 정리한다 — 시작하자마자 멸망 속보가 뜨면 안 된다 */
    const fallLen = (s.fallQueue || []).length;
    if (syncFactionCities) syncFactionCities(s);
    if (SK.pruneLandlessFactions) { try { SK.pruneLandlessFactions(s); } catch (e) { /* ignore */ } }
    if (s.fallQueue && s.fallQueue.length > fallLen) s.fallQueue.length = fallLen;
    sealClear();
    return fid;
  }
  SK.seedSealedBoss = seedSealedBoss;

  /* 지도 안내 줄 — 봉인이 있으면 '내 대륙 몇 / 몇'과 다음 목표를 함께 적는다 */
  function mapHintText(s, fname, owned) {
    s = s || SK.state;
    if (!s || !SK.CITY_LIST.length) return '';
    const total = SK.CITY_LIST.length;
    if (owned >= total) return `천하통일! 모든 거점이 ${fname}의 깃발 아래 있습니다.`;
    const sealed = sealedSet(s);
    if (!sealed.size) return `${fname} 거점 ${owned} / ${total} · 다음 달에 세수·봉급·군량 유지비가 정산됩니다.`;
    const pf = s.playerFaction;
    const openN = SK.CITY_LIST.filter((c) => !sealed.has(c.id)).length;
    const myN = SK.CITY_LIST.filter((c) => !sealed.has(c.id) && s.cities[c.id] && s.cities[c.id].owner === pf).length;
    if (campaignModeOf(s) === MODE_KOREA) {
      return `${fname} ${myN}/${openN} · 중원 ${sealed.size}곳 봉인 — 업·진양·평원을 차지하면 보스전`;
    }
    return `${fname} ${myN}/${openN} · 한반도 ${sealed.size}곳 봉인 — 중원 통일 시 한국 보스 침공`;
  }
  SK.mapHintText = mapHintText;

  /* ── 보스 설정 · 대륙 판정 ── */
  function bossCfg(side) {
    const d = (SK.KOREA_CAMPAIGN && SK.KOREA_CAMPAIGN.bosses) || {};
    return d[side] || {};
  }
  SK.bossCfg = bossCfg;

  /* 내 대륙을 다 차지했는가 — 차지했으면 깨워야 할 보스의 이름을 돌려준다 */
  function bossGate(s) {
    s = s || SK.state;
    if (!s || !s.cities) return null;
    const pf = s.playerFaction;
    const owned = (id) => !!(s.cities[id] && s.cities[id].owner === pf);
    /* 이미 전 거점을 가졌으면(일괄 항복 등) 부를 보스가 없다 */
    if (SK.CITY_LIST.length && SK.CITY_LIST.every((c) => owned(c.id))) return null;
    if (campaignModeOf(s) === MODE_JUNGWON) {
      if (s.koreaBoss) return null;
      if (legacyKoreaPlayer(s)) return null;   // 옛 한국 세력 세이브는 예전처럼 80거점 천통
      const core = nonKoreaCityIds();
      if (!core.length || !core.every(owned)) return null;
      return 'korea';
    }
    if (s.chinaBoss) return null;
    const kor = koreaCityIds();
    if (!kor.length || !kor.every(owned)) return null;
    if (!KOREA_GATEWAYS.every(owned)) return null;
    return 'china';
  }
  SK.bossGate = bossGate;

  /* 세력 항목이 지도에 없으면(FACTION_COLOR/MARK 만 남았으면) 다시 세운다 */
  function ensureFactionEntry(s, fid, side) {
    if (!s.factions) s.factions = {};
    const cfg = bossCfg(side);
    const base = SK.FACTIONS[fid] || {};
    let f = s.factions[fid];
    if (!f) {
      f = s.factions[fid] = { id: fid, cities: [], generals: [], allies: [], enemies: [], capital: null };
    }
    f.name = f.name || base.name || cfg.name || String(fid);
    f.lord = cfg.lord || f.lord || base.lord || '';
    f.mark = f.mark || SK.FACTION_MARK[fid] || String(f.name).replace(/군$/, '').charAt(0) || '보';
    f.color = f.color || SK.FACTION_COLOR[fid] || base.color || '#8b8677';
    f.allies = f.allies || []; f.enemies = f.enemies || [];
    f.generals = f.generals || []; f.cities = f.cities || [];
    return f;
  }

  /* ── 보스 소환 ──
     봉인된 대륙을 한 세력의 땅으로 넘기고, 병력·성벽·훈련도를 올리고,
     정예 장수를 성마다 앉힌다(수도부터). 이 함수는 판당 한 번만 돈다. */
  function bossFactionId(side, s) {
    const cfg = bossCfg(side);
    const want = cfg.faction || (side === 'korea' ? 'goguryeo' : 'caocao');
    if (want !== s.playerFaction) return want;
    /* 안전망 — 플레이어가 그 세력이면(옛 세이브) 다른 세력을 보스로 세운다 */
    const alts = side === 'korea' ? ['baekje', 'silla', 'goryeo', 'joseon'] : ['liubei', 'sunquan', 'dongzhuo'];
    return alts.find((id) => id !== s.playerFaction) || want;
  }
  function triggerBoss(side, opts) {
    const s = SK.state;
    if (!s) return false;
    /* v6.19c — 입문·열전 판에는 보스 침공을 부르지 않는다 (재야 거점이 보스로 바뀌는 사고 방지) */
    if (s.tutorial || s.story || (SK.isTutorial && SK.isTutorial())) return false;
    if (side === 'korea' ? s.koreaBoss : s.chinaBoss) return false;
    const cfg = bossCfg(side);
    /* v6.21 — 시작할 때 봉인 구역을 통일해 둔 세력이 그대로 깨어난다 (없는 옛 세이브는 예전 고정 세력) */
    const fid = (s.sealedBossFid && s.sealedBossFid !== s.playerFaction
      && (SEAL_BOSS_POOL[side] || []).indexOf(s.sealedBossFid) >= 0)
      ? s.sealedBossFid : bossFactionId(side, s);
    const regionIds = (side === 'korea' ? koreaCityIds() : nonKoreaCityIds())
      .filter((id) => s.cities[id] && s.cities[id].owner !== s.playerFaction);
    if (!regionIds.length) return false;      // 넘겨줄 땅이 없으면 보스를 부르지 않는다
    const f = ensureFactionEntry(s, fid, side);
    /* 이름·군주 — 봉인 통일 세력이면 그 세력의 이름·군주를 쓴다(고정 보스 문구로 덮지 않는다) */
    if (s.sealedBossFid === fid) {
      f.name = SEAL_BOSS_NAME[fid] || f.name;
      f.lord = s.sealedBossLord || SEAL_BOSS_LORD[fid] || f.lord || '';
    }
    if (side === 'korea') s.koreaBoss = { at: s.turn || 1, fid };
    else s.chinaBoss = { at: s.turn || 1, fid };
    const mark = side === 'korea' ? s.koreaBoss : s.chinaBoss;
    sealClear();
    const per = cfg.perCity || {};
    const mul = Number(cfg.troopMul) || 1;
    const defAdd = Number(cfg.defAdd) || 10;
    const train = Number(cfg.train) || 76;
    regionIds.forEach((id) => {
      const cs = s.cities[id];
      const c = SK.CITY[id] || {};
      if (SK.noteCapture) SK.noteCapture(id, cs.owner, fid);   // v6.14a
      /* v6.21 — 이미 그 세력 땅이면 앉아 있는 장수를 지우지 않는다 */
      if (cs.owner !== fid) cs.genIds = [];
      cs.owner = fid;
      cs.bandit = false;
      cs.auto = true;
      cs.scoutedUntil = 0;
      cs.wounded = 0;
      if (!Array.isArray(cs.slots)) ensureSlots(cs, c);
      const floor = per[c.type] || per.town || 11000;
      cs.troops = Math.round(Math.max(Number(cs.troops) || 0, floor) * mul);
      cs.def = Math.min(150, Math.round((Number(cs.def) || 60) + defAdd));
      cs.train = Math.max(Number(cs.train) || 50, train);
      cs.loyalty = Math.max(Number(cs.loyalty) || 50, 60);
      cs.order = Math.max(Number(cs.order) || 50, 55);
    });
    /* 정예 장수 — 큰 성(수도 → 중도시 순)부터 세 명씩 앉힌다 */
    const elites = (s.sealedBossFid === fid
      ? (f.generals || []).map((n) => SK.GEN_BY_NAME[SK.normName ? SK.normName(n) : n]).filter(Boolean)
      : (cfg.elites || []).map((n) => SK.GEN_BY_NAME[SK.normName ? SK.normName(n) : n]).filter(Boolean));
    const bossCities = SK.CITY_LIST.filter((c) => s.cities[c.id].owner === fid)
      .sort((a, b) => ((b.type === 'capital') - (a.type === 'capital'))
        || ((b.type === 'mid') - (a.type === 'mid')) || (b.baseTroops - a.baseTroops));    let ei = 0;
    const addG = (c) => {
      if (ei >= elites.length || !c) return;
      const cs = s.cities[c.id];
      cs.genIds = cs.genIds || [];
      const g = elites[ei]; ei += 1;
      if (g && cs.genIds.indexOf(g.id) < 0) cs.genIds.push(g.id);
    };
    /* 1차 — 성마다 최소 한 명, 2·3차 — 큰 성(수도 → 중도시)부터 한 명 더 */
    bossCities.forEach(addG);
    bossCities.forEach(addG);
    bossCities.forEach(addG);
    while (ei < elites.length && bossCities.length) addG(bossCities[0]);
    const names = [];
    (f.generals || []).forEach((n) => { const nm = SK.normName ? SK.normName(n) : n; if (nm && names.indexOf(nm) < 0) names.push(nm); });
    elites.forEach((g) => { if (names.indexOf(g.name) < 0) names.push(g.name); });
    if (f.lord && names.indexOf(f.lord) < 0) names.unshift(f.lord);
    f.generals = names;
    /* 봉인 통일 세력이면 그 세력의 군주를 그대로 둔다 (고정 보스 군주로 덮지 않는다) */
    if (cfg.lord && cfg.faction === fid && s.sealedBossFid !== fid) f.lord = cfg.lord;
    if (!f.capital || s.cities[f.capital].owner !== fid) f.capital = bossCities.length ? bossCities[0].id : f.capital;
    /* v6.21 — 봉인 해제 순간 보스 장수 레벨 = 내 장수 평균 + 3 (지금 레벨보다 낮추지 않는다)
       · 레벨은 전장의 능력치(lvMul)·병과 기술·훈련도에 그대로 붙는다
       · 성 병력은 인구 상한(풀병력)까지 채운다 */
    const avgLv = Math.round(playerAvgGenLv(s) * 10) / 10;
    const targetLv = bossLevelTarget(s);
    SK.CITY_LIST.forEach((c) => {
      const cs = s.cities[c.id];
      if (!cs || cs.owner !== fid) return;
      aiGenBook(cs);
      (cs.genIds || []).forEach((gid) => {
        const g = SK.GEN_BY_ID[gid] || {};
        const cur = clamp(Math.round(Number(cs.genLv[gid]) || SK.genLv(g) || 1), 1, 30);
        cs.genLv[gid] = Math.max(cur, targetLv);
        cs.genExp[gid] = 0;       // 레벨에 맞춘 상태로 되돌려 다음 달에 곧바로 또 오르지 않게
      });
      cs.troops = Math.max(Math.round(Number(cs.troops) || 0), cityCap(cs));
    });
    const seated = new Set();
    SK.CITY_LIST.forEach((c) => {
      const cs = s.cities[c.id];
      if (cs && cs.owner === fid) (cs.genIds || []).forEach((gid) => seated.add(gid));
    });
    const eliteNames = (f.generals || [])
      .map((n) => SK.GEN_BY_NAME[SK.normName ? SK.normName(n) : n])
      .filter((g) => g && seated.has(g.id))
      .map((g) => g.name)
      .filter((n, i, arr) => arr.indexOf(n) === i)
      .slice(0, 8);
    const bossTroops = SK.CITY_LIST.reduce((a, c) => {
      const cs = s.cities[c.id];
      return a + ((cs && cs.owner === fid) ? (cs.troops || 0) : 0);
    }, 0);
    if (mark) {
      mark.lv = targetLv;
      mark.avg = avgLv;
      mark.elites = eliteNames;
      mark.troops = bossTroops;
      mark.cities = SK.CITY_LIST.filter((c) => s.cities[c.id] && s.cities[c.id].owner === fid).length;
    }
    /* v6.22 — 🌶️ 매운맛: 중원 통일 순간, 후방 익주·남만 9성이 함께 반란을 일으킨다.
       (한국 시작·한국 패키지 보스전에서는 발동하지 않는다 — triggerNanmanRebellion 안 가드) */
    if (side === 'korea' && campaignModeOf(s) === MODE_JUNGWON) {
      const nn = triggerNanmanRebellion(s, opts);
      if (nn && mark) mark.nanman = nn;
    }
    if (typeof syncFactionCities === 'function') syncFactionCities(s);
    /* 봉인된 땅을 잃은 세력은 지도에서 정리한다 */
    if (SK.pruneLandlessFactions) { try { SK.pruneLandlessFactions(s); } catch (e) { /* ignore */ } }
    sealClear();
    s.aiNews = (s.aiNews || []).concat([{ kind: 'invasion', text: side === 'korea'
      ? `${SK.josa(f.name || '한국', 'i')} 침공했습니다 — 한반도 ${regionIds.length}거점의 봉인이 풀렸습니다 (보스 장수 Lv.${targetLv})`
      : `중국 보스전 개막 — ${f.name || '중원 연합'}이 중원 ${regionIds.length}거점을 차지했습니다 (보스 장수 Lv.${targetLv})` }]).slice(-6);
    try { SK.save(); } catch (e) { /* ignore */ }
    SK.refreshHud();
    if (window.SKMap && SKMap.refresh) { try { SKMap.refresh(); } catch (e) { /* ignore */ } }
    try {
      if (window.skTrack) window.skTrack('boss_event', { side, mode: campaignModeOf(s), month: Math.max(1, s.turn || 1) });
    } catch (e) { /* ignore */ }
    if (!(opts && opts.silent)) setTimeout(() => showBossEvent(side), 240);
    return true;
  }
  SK.triggerBoss = triggerBoss;

  /* ══════════════════════════════════════════════════════════════
     v6.21 — 긴급 파발 컷씬 (봉인 해제 · 보스 침공 경보)
     · 마지막 성을 함락한 직후의 축하 분위기를 끊고, 화면 전체에 붉은 경보
       플래시·비네트와 함께 두루마리 파발이 쿵 떨어진다.
     · 두루마리 위 경보음(신규 sfx 'alarm') → 모달이 그 아래서 기다린다.
     · 탭하면 건너뛰고, 2.6초 뒤 스스로 사라진다.
     ══════════════════════════════════════════════════════════════ */
  let bossAlertTimer = null;
  function bossAlertEl() {
    let el = document.getElementById('boss-alert');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'boss-alert';
    el.className = 'boss-alert';
    el.hidden = true;
    el.setAttribute('role', 'alertdialog');
    el.setAttribute('aria-live', 'assertive');
    el.innerHTML = `<i class="ba-flash"></i><i class="ba-vignette"></i>
      <div class="ba-scroll">
        <span class="ba-kicker">긴급 파발 · 팔백리</span>
        <span class="ba-seal">急</span>
        <p class="ba-line"></p>
        <p class="ba-joke"></p>
        <span class="ba-tag"></span>
        <div class="ba-foot"><span class="ba-skip">탭하면 건너뛰기</span><span class="ba-stamp">急報</span></div>
      </div>`;
    document.body.appendChild(el);
    return el;
  }
  /* 파발 본문 — 사용자 확정 문구(중원 시작=압록강 / 한국 시작=서쪽 관문)
     v6.22 — 중원 통일 순간에는 후방 남만 반란까지 한 장의 파발에 함께 적는다 */
  function bossAlertLine(side, d) {
    const fname = d.fname || (side === 'korea' ? '한국' : '중원');
    const man = d.man || '수십만';
    const nn = d.nanman;
    if (side === 'korea' && nn) {
      return `폐하, 변방에서 긴급 파발입니다! 동방을 통일한 [${fname}]이(가) ${man} 대군을 이끌고 압록강을 건넜습니다! …그런데 폐하, 등 뒤에서도 파발입니다 — 후방 남만 9성이 대반란을 일으켜 장수 ${nn.count}명이 짐을 쌌습니다!`;
    }
    return side === 'korea'
      ? `폐하, 변방에서 긴급 파발입니다! 동방을 통일한 [${fname}]이(가) ${man} 대군을 이끌고 압록강을 건너 침공을 개시했습니다!`
      : `폐하, 서쪽 관문 너머 긴급 파발입니다! 중원을 통일한 [${fname}]이(가) ${man} 대군을 이끌고 침공을 개시했습니다!`;
  }
  function bossAlertJoke(side, d) {
    const nn = d && d.nanman;
    if (side === 'korea' && nn) {
      return `남만 맹획: “기다렸다!” — 옛 군주들까지 ${nn.count}명이 짐 싸서 남만으로 도망쳤습니다! (※ 끼고 있던 보물 ${nn.treasures}점은 창고에 몰래 반납됨) 참모: “폐하, 축하 폭죽은 내려놓으시죠. 전선이… 두 개입니다!”`;
    }
    return side === 'korea'
      ? '“이제 우리 차례냐!” — 보스 군세가 압록강을 건넙니다. 참모: “폐하… 방금 준비하신 축하 폭죽은 일단 내려놓으시죠. 오늘 퇴근은 물 건너갔습니다!”'
      : '“중원 다 먹었으면 이제 우리 차례지!” — 보스 군세가 서쪽 관문을 넘습니다. 참모: “폐하… 한반도 통일 기념 회식은 취소입니다. 손님이 좀 크게 오셨어요!”';
  }
  function bossDispatch(side, d) {
    const info = d || {};
    const el = bossAlertEl();
    el.querySelector('.ba-line').textContent = bossAlertLine(side, info);
    el.querySelector('.ba-joke').textContent = bossAlertJoke(side, info);
    el.querySelector('.ba-tag').textContent = `보스 장수 전원 Lv.${info.lv || '-'} — 내 장수 평균 Lv.${info.avg || '-'} + ${BOSS_LV_GAP}`;
    /* v6.22 — 후방 남만 9성 반란 칩 */
    let tag2 = el.querySelector('.ba-tag2');
    if (!tag2) {
      tag2 = document.createElement('span');
      tag2.className = 'ba-tag ba-tag2';
      el.querySelector('.ba-scroll').insertBefore(tag2, el.querySelector('.ba-foot'));
    }
    if (info.nanman) {
      tag2.hidden = false;
      tag2.textContent = `후방 남만 9성 반란 — 장수 ${info.nanman.count}명 투항`;
    } else {
      tag2.hidden = true;
    }
    el.hidden = false;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    document.body.classList.add('boss-alert-on');
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      clearTimeout(bossAlertTimer);
      el.classList.remove('show');
      document.body.classList.remove('boss-alert-on');
      setTimeout(() => { if (closed) el.hidden = true; }, 280);
    };
    el.onclick = close;
    clearTimeout(bossAlertTimer);
    bossAlertTimer = setTimeout(close, 2600);
    /* 경보음 — 북소리와 함께 두 번 우는 사이렌 */
    try { SK.sfx.play('alarm'); } catch (e) { /* ignore */ }
    setTimeout(() => { try { SK.sfx.play('drum'); } catch (e) { /* ignore */ } }, 520);
    return el;
  }
  SK.bossDispatch = bossDispatch;

  function showBossEvent(side) {
    const s = SK.state;
    if (!s) return;
    const cfg = bossCfg(side);
    const mark = side === 'korea' ? s.koreaBoss : s.chinaBoss;
    const fid = (mark && mark.fid) || s.sealedBossFid || cfg.faction;
    const f = (s.factions && s.factions[fid]) || {};
    const cities = SK.CITY_LIST.filter((c) => s.cities[c.id] && s.cities[c.id].owner === fid);
    const lord = f.lord || cfg.lord || '';
    const g = lord ? SK.GEN_BY_NAME[SK.normName ? SK.normName(lord) : lord] : null;
    const lordSrc = g ? SK.ptSrc(SK.genPortrait(g)) : '';
    const cities0 = (mark && mark.cities) || cities.length;
    const troops = (mark && mark.troops) || cities.reduce((a, c) => a + (s.cities[c.id].troops || 0), 0);
    const man = troops >= 10000 ? `${Math.max(1, Math.round(troops / 10000))}만` : fmt(troops);
    const lv = (mark && mark.lv) || bossLevelTarget(s);
    const avg = (mark && mark.avg) || Math.round(playerAvgGenLv(s) * 10) / 10;
    const eliteList = (mark && mark.elites && mark.elites.length ? mark.elites : (cfg.elites || [])).slice(0, 8);
    const eliteTxt = eliteList.join(' · ');
    const intro = SEAL_BOSS_INTRO[fid] || cfg.intro || '';
    const lead = side === 'korea'
      ? '중원을 모두 차지했습니다. 그 순간, 봉인되어 있던 한반도의 안개가 걷히고 한국 명장들이 깨어났습니다.'
      : '한반도를 통일하고 서쪽 세 관문(업 · 진양 · 평원)을 넘었습니다. 이제 중원 최강의 보스 세력이 문을 엽니다.';
    const fname = f.name || SEAL_BOSS_NAME[fid] || cfg.name || (side === 'korea' ? '한국' : '중원');
    /* v6.22 — 중원 통일 순간의 후방 남만 9성 반란(양면 전쟁) */
    const nn = (side === 'korea' && s.koreaBoss && s.koreaBoss.nanman) ? s.koreaBoss.nanman : null;
    const head = nn ? '동방 통일 제국 침공 + 후방 남만 9성 대반란!'
      : (side === 'korea' ? '한국 보스 세력 침공!' : '중국 보스전 개막!');
    if (window.JojoBGM) { try { JojoBGM.play('battle_siege'); } catch (e) { /* ignore */ } }
    SK.modal({
      kicker: side === 'korea' ? '봉인 해제 · 한반도' : '봉인 해제 · 중원',
      title: head, wide: true, dismissible: false,
      body: `<div class="boss-open ${side}">
        <div class="bo-hero">
          ${lordSrc ? `<img src="${lordSrc}" alt="${lord}">` : ''}
          <span class="bo-seal">${side === 'korea' ? '韓' : '華'}</span>
          <b>${fname}</b>
          <em>${lord ? `군주 ${lord}` : '보스 세력'}</em>
        </div>
        <p class="bo-lead">${lead}</p>
        ${intro ? `<p class="bo-line">“${intro}”</p>` : ''}
        <p class="bo-lv">⚔️ 보스 장수 전원 <b>Lv.${lv}</b> — 내 장수 평균 Lv.${avg} + ${BOSS_LV_GAP}
          <em>“우리는 그동안 3년치 수련을 미리 해 뒀습니다요~”</em></p>
        ${nn ? `<div class="bo-nanman">
          <b>🌶️ 후방 남만 9성 대반란 · ${nn.count}명 투항!</b>
          <p>${nn.cityNames.join(' · ')}이(가) [${NANMAN_NAME}]으로 등을 돌렸습니다. 시설 Lv.5 · 내정 100 · 풀병력으로 무장한 채 뒤통수를 칩니다.</p>
          <p class="bo-njoke">남만 맹획: “기다렸다!” — 옛 군주들까지 ${nn.count}명이 짐 싸서 남만으로 도망쳤습니다! (※ 끼고 있던 보물 ${nn.treasures}점은 창고에 몰래 반납됨)</p>
          <p class="bo-nlist">배신 장수 — ${nn.names.slice(0, 8).join(' · ')}${nn.names.length > 8 ? ` 외 ${nn.names.length - 8}명` : ''}</p>
          <em>이제 전선이 둘입니다 — 동방의 제국, 그리고 등 뒤의 남만. 어느 쪽부터 칠까요?</em>
        </div>` : ''}
        <ul class="bo-list">
          <li>보스 땅 <b>${cities0}거점</b>의 봉인이 풀렸습니다 — 병력 <b>${man}</b>, 지도에서 바로 보입니다.</li>
          <li>정예 장수 — <b>${eliteTxt}</b> <em>(${eliteList.length}명, 전원 Lv.${lv})</em></li>
          <li>이 세력까지 격파하면 <b>최종 천하통일</b>입니다 (후일담 크레딧 · 2회차 천하 대란).</li>
        </ul>
        <p class="bo-foot">한국 패키지(4,900원) 캠페인은 반대 방향으로 진행됩니다 — 한반도에서 시작해 중원 보스를 부릅니다.</p>
      </div>`,
      actions: [{ label: '맞서 싸운다', primary: true, onClick: () => { if (SK.showMap) SK.showMap(); } }],
    });
    /* 창 뒤에서 붉은 경보가 터지고 파발 두루마리가 쿵 떨어진다 */
    bossDispatch(side, { fname, man, lv, avg, lord, nanman: nn });
  }
  SK.showBossEvent = showBossEvent;

  /* ══════════════════════════════════════════════════════════════
     v6.22 — 🌶️ 매운맛 남만 9성 반란 + 장수 50명 투항
     · 발동: 중원 시작(MODE_JUNGWON)에서 중원 62거점을 통일해
       triggerBoss('korea') 가 터지는 그 순간. 한국 시작(MODE_KOREA)에서는 발동하지 않는다.
     · 익주·남만 9성이 [남만 연합]으로 독립 — 시설 Lv.5 · 내정 100 · 성 최대 병력(풀병력).
     · 내 장수 최대 50명(남만 장수 → 옛 군주 → 충성 낮은 순)이 이적한다.
       군주·원년 장수 몇 명·성마다 지휘 장수 1명은 남는다.
     · 이적 직전에 끼고 있던 보물(무기·방어구·명마·병법서)은 창고(s.treasures)로 회수한다.
     · s.nanmanRebellion 플래그로 한 판에 한 번만 발동한다.
     ══════════════════════════════════════════════════════════════ */
  const NANMAN_FID = 'nanman';
  const NANMAN_NAME = '남만 연합';
  /* 반란 9성 — 영창 · 운남 · 건녕 · 노수 관문 · 성도 · 영안 · 자동 · 검각 · 양평관 */
  const NANMAN_CITY_IDS = ['yongchang', 'yunnan', 'jianning', 'lushui', 'chengdu', 'yongan', 'zhidong', 'jiange', 'yangping'];
  /* 남만 장수 — 오늘 판에 실제로 있는 인물 + 시나리오 명부(맹획군)의 얼굴들 */
  const NANMAN_LEADERS = ['맹획', '축융', '목록대왕', '올돌골', '타사대왕', '아회남', '동도나', '금환삼결', '대래동주', '맹우', '망아장'];
  const NANMAN_MAX_DEFECT = 50;        // 약 50명 — 최대 50명
  const NANMAN_PROTECT_CORE = 3;       // 군주 말고도 남는 원년 장수(관우·장비 같은 얼굴)
  function nnNorm(n) { return SK.normName ? SK.normName(n) : String(n || '').trim(); }
  const NANMAN_NAME_SET = (function () { const o = {}; NANMAN_LEADERS.forEach((n) => { o[nnNorm(n)] = 1; }); return o; })();
  function nnIsNanman(name) { return !!NANMAN_NAME_SET[nnNorm(name)]; }
  function nnTierRank(t) { const m = { S: 0, A: 1, B: 2, C: 3 }; return m[t] == null ? 3 : m[t]; }
  function nnTypeRank(t) { const m = { capital: 0, mid: 1, town: 2, fortress: 3, pass: 4 }; return m[t] == null ? 3 : m[t]; }
  function nnLoyal(h) { return h && h.loyal != null ? Number(h.loyal) : 100; }

  /* 남만 연합 세력 항목 — 없으면 세우고, 있으면 이름·색만 다시 맞춘다 */
  function nanmanFaction(s) {
    s.factions = s.factions || {};
    let f = s.factions[NANMAN_FID];
    if (!f) f = s.factions[NANMAN_FID] = { id: NANMAN_FID, cities: [], generals: [], allies: [], enemies: [] };
    f.name = NANMAN_NAME;
    f.mark = SK.FACTION_MARK[NANMAN_FID] || '만';
    f.color = SK.FACTION_COLOR[NANMAN_FID] || '#C2410C';
    f.allies = [];
    f.enemies = [];
    f.generals = f.generals || [];
    f.cities = f.cities || [];
    if (!f.lord) f.lord = '맹획';
    return f;
  }

  /* 배신 장수 선별 — ① 남만 장수 ② 옛 군주·군주형 ③ 충성 85 미만 ④ 나머지
     · 군주 본인은 절대 뺀다. 원년 장수 3명은 남긴다.
     · 성마다 가장 충성 높은 장수 1명은 지휘관으로 남긴다(빈 성 방지).
     · 최대 50명. */
  function nanmanDefectorPlan(s) {
    const f = s.factions[s.playerFaction] || {};
    const lordNm = nnNorm(f.lord || '');
    const mine = (s.heroes || []).filter((h) => h && h.genId != null
      && !h.captured && !h.marchId && !h.transitTo
      && h.city && s.cities[h.city] && s.cities[h.city].owner === s.playerFaction);
    const keep = new Set();
    const lordHero = mine.find((h) => lordNm && nnNorm(h.name) === lordNm) || null;
    if (lordHero) keep.add(lordHero.uid);
    /* 원년 장수 — 등급 높은 순, 충성 높은 순으로 3명 보호(있으면 최소 2명은 남는다) */
    const early = ((SK.EARLY_RETAINERS || {})[s.playerFaction] || []).map(nnNorm);
    mine.filter((h) => !keep.has(h.uid) && early.indexOf(nnNorm(h.name)) >= 0)
      .sort((a, b) => (nnTierRank(a.tier) - nnTierRank(b.tier))
        || (nnLoyal(b) - nnLoyal(a)) || ((b.lv || 1) - (a.lv || 1)))
      .slice(0, NANMAN_PROTECT_CORE)
      .forEach((h) => keep.add(h.uid));
    /* 성마다 지휘 장수 1명 — 가장 충성 높고 등급 높은 장수를 남긴다 */
    const byCity = {};
    mine.forEach((h) => { if (!keep.has(h.uid)) (byCity[h.city] = byCity[h.city] || []).push(h); });
    Object.keys(byCity).forEach((cid) => {
      const top = byCity[cid].slice().sort((a, b) => (nnLoyal(b) - nnLoyal(a))
        || (nnTierRank(a.tier) - nnTierRank(b.tier)) || ((b.lv || 1) - (a.lv || 1)))[0];
      if (top) keep.add(top.uid);
    });
    const rankOf = (h) => {
      const g = SK.GEN_BY_ID[h.genId] || {};
      if (nnIsNanman(h.name)) return 0;
      if ((s.exLords || []).some((n) => nnNorm(n) === nnNorm(h.name)) || g.job === '군주') return 1;
      if (nnLoyal(h) < 85) return 2;
      return 3;
    };
    const pool = mine.filter((h) => !keep.has(h.uid));
    pool.sort((a, b) => (rankOf(a) - rankOf(b))
      || (nnLoyal(a) - nnLoyal(b))
      || (nnTierRank(a.tier) - nnTierRank(b.tier))
      || ((b.lv || 1) - (a.lv || 1)));
    return { lordHero, keep, pool: pool.slice(0, NANMAN_MAX_DEFECT), total: mine.length, rankOf };
  }
  SK.nanmanDefectorPlan = nanmanDefectorPlan;

  /* 반란 발동 — 스스로는 조건을 다시 확인하고, 이미 발동했으면 null */
  function triggerNanmanRebellion(s, opts) {
    s = s || SK.state;
    if (!s || !s.cities) return null;
    if (s.tutorial || s.story || (SK.isTutorial && SK.isTutorial())) return null;
    if (s.nanmanRebellion) return null;                              // 한 판에 한 번
    if (campaignModeOf(s) !== MODE_JUNGWON) return null;             // 한국 시작에서는 발동하지 않는다
    const ids = NANMAN_CITY_IDS.filter((id) => s.cities[id]);
    if (!ids.length) return null;
    if (!ids.some((id) => s.cities[id].owner === s.playerFaction)) return null;  // 넘겨줄 땅이 없으면 반란 없음

    const plan = nanmanDefectorPlan(s);
    /* ① 보물 자동 회수 — 이적 직전에 끼고 있던 보물은 창고로 돌아온다(증발 오해 방지) */
    let treasures = 0;
    plan.pool.forEach((h) => {
      const eq = h.equip || {};
      Object.keys(eq).forEach((slot) => {
        const tid = eq[slot];
        if (!tid) return;
        treasures += 1;
        s.treasures = s.treasures || [];
        if (s.treasures.indexOf(tid) < 0) s.treasures.push(tid);
      });
      h.equip = {};
    });
    /* ② 내 명부에서 빼고, 쓰던 자리(건물 담당·태수·군사·군단·연구)를 비운다 */
    plan.pool.forEach((h) => {
      try { SK.releaseDuty(h.city, h.uid); } catch (e) { /* ignore */ }
      const cs = s.cities[h.city];
      if (cs) {
        if (cs.advisor === h.uid) cs.advisor = null;
        if (cs.governor === h.uid) cs.governor = null;
      }
      if (s.techResearch && s.techResearch.genUid === h.uid) s.techResearch = null;
      (s.corps || []).forEach((cp) => { if (cp && cp.governorId === h.uid) cp.governorId = null; });
    });
    const defUids = new Set(plan.pool.map((h) => h.uid));
    s.heroes = (s.heroes || []).filter((h) => !h || !defUids.has(h.uid));
    /* ③ 9성 반란 — 잃은 성의 남은 장수는 가장 가까운 내 성으로 물러난다(loseCity) */
    ids.forEach((id) => {
      if (s.cities[id].owner !== s.playerFaction) return;
      try { loseCity(id, NANMAN_FID, { garrison: 800, troops: 0 }); } catch (e) { /* ignore */ }
    });
    const f = nanmanFaction(s);
    /* ④ 반란 성 무장 — 시설 Lv.5 · 내정/성벽/훈련/민심 100 · 성 최대 병력(풀병력) */
    ids.forEach((id) => {
      const cs = s.cities[id];
      if (!cs) return;
      const c = SK.CITY[id] || {};
      cs.owner = NANMAN_FID;
      cs.bandit = false; cs.auto = true; cs.wounded = 0; cs.scoutedUntil = 0;
      if (!Array.isArray(cs.slots)) ensureSlots(cs, c);
      cs.slots.forEach((sl) => { if (!sl) return; if (sl.key) sl.lv = 5; sl.uid = null; sl.deputy = null; });
      cs.trainCrew = [];
      cs.governor = null; cs.advisor = null;
      cs.agri = 100; cs.comm = 100; cs.order = 100;
      cs.def = 100; cs.train = 100; cs.loyalty = 100;
      cs.genIds = []; cs.genLv = {}; cs.genExp = {}; cs.genMerit = {};
      cs.troops = cityCap(cs);
    });
    /* ⑤ 투항 장수 배치 — 성도·영안 같은 큰 성부터 돌아가며. 지도자는 운남(남만왕)에 */
    const cities = ids.map((id) => SK.CITY[id]).filter(Boolean)
      .sort((a, b) => (nnTypeRank(a.type) - nnTypeRank(b.type)) || ((b.baseTroops || 0) - (a.baseTroops || 0)));
    const order = cities.map((c) => c.id);
    const lordCityId = ids.indexOf('yunnan') >= 0 ? 'yunnan' : (order[0] || ids[0]);
    const names = [];
    const seat = (cs, g, lv, exp) => {
      if (!cs || !g) return false;
      cs.genIds = cs.genIds || [];
      if (cs.genIds.indexOf(g.id) >= 0) return true;
      cs.genIds.push(g.id);
      cs.genLv[g.id] = clamp(Math.round(Number(lv) || SK.genLv(g) || 1), 1, 30);
      cs.genExp[g.id] = Math.max(0, Number(exp) || 0);
      cs.genMerit[g.id] = 0;
      if (names.indexOf(g.name) < 0) names.push(g.name);
      return true;
    };
    /* 지도자 — 맹획(투항했으면 그 사람, 아니면 자유 남만 인물) */
    let lordPick = plan.pool.find((h) => nnNorm(h.name) === nnNorm('맹획')) || null;
    if (!lordPick) lordPick = plan.pool.find((h) => nnIsNanman(h.name)) || null;
    let ci = 0;
    plan.pool.forEach((h) => {
      const g = SK.GEN_BY_ID[h.genId];
      if (!g) return;
      let cid;
      if (lordPick && h.uid === lordPick.uid) cid = lordCityId;
      else { ci = (ci + 1) % order.length; cid = order[ci]; }
      seat(s.cities[cid], g, h.lv, h.exp);
    });
    /* ⑥ 장수 없는 반란 성은 남만 인물 → 중원 인물 순으로 한 명씩 채운다 */
    const empty = order.filter((id) => !(s.cities[id].genIds || []).length);
    if (empty.length) {
      const used = garrisonedIds(s);
      const free = SK.GENERALS.filter((g) => g && !used.has(g.id)
        && genPoolGroup(g) !== '한국' && !SK.isDead(g.id, g.name));
      const nnFree = free.filter((g) => nnIsNanman(g.name));
      const restFree = free.filter((g) => !nnIsNanman(g.name))
        .sort((a, b) => (nnTierRank(a.tier) - nnTierRank(b.tier)) || ((b.war + b.intel) - (a.war + a.intel)));
      const fill = nnFree.concat(restFree);
      let fi = 0;
      empty.forEach((id) => { const g = fill[fi]; if (g) { fi += 1; seat(s.cities[id], g, SK.genLv(g), 0); } });
    }
    f.generals = names.slice();
    const lordName = (lordPick ? lordPick.name : '') || names[0] || '맹획';
    f.lord = lordName;
    f.capital = lordCityId || order[0] || null;
    /* ⑦ 기록 — 같은 판에서 다시 발동하지 않는다 */
    const cityNames = ids.map((id) => (SK.CITY[id] || {}).name || id);
    const defNames = plan.pool.map((h) => h.name);
    s.nanmanRebellion = {
      at: s.turn || 1, fid: NANMAN_FID, side: 'korea',
      cities: ids.slice(), cityNames,
      count: defNames.length, names: defNames, treasures,
      lord: f.lord, lordCity: lordCityId,
    };
    s.aiNews = (s.aiNews || []).concat([{ kind: 'rebellion', text:
      `후방 급보 — 남만 9성 대반란! ${cityNames.join('·')}이(가) [${NANMAN_NAME}]으로 등을 돌렸습니다. 장수 ${defNames.length}명 투항 · 낡은 보물 ${treasures}점은 창고로 회수` }]).slice(-6);
    if (typeof syncFactionCities === 'function') syncFactionCities(s);
    try { SK.save(); } catch (e) { /* ignore */ }
    if (!(opts && opts.silent) && window.SKMap && SKMap.refresh) { try { SKMap.refresh(); } catch (e) { /* ignore */ } }
    return s.nanmanRebellion;
  }
  SK.triggerNanmanRebellion = triggerNanmanRebellion;
  SK.NANMAN_CITY_IDS = NANMAN_CITY_IDS;
  SK.NANMAN_MAX_DEFECT = NANMAN_MAX_DEFECT;

  SK.checkUnification = function (force) {
    const s = SK.state;
    if (!s) return false;
    /* v6.19c — 🎓 입문 튜토리얼(·열전)은 87거점 중 진류 1성만 아군이고 나머지가 재야라
       hostileCities 가 0이 된다. 그대로 두면 달을 넘길 때마다 재야 거점이 전부 조조군으로
       넘어가며 '천하통일' 엔딩이 떠 버린다. 튜토리얼 중에는 판정 자체를 하지 않는다.
       (강제 호출 force 는 예전처럼 통과 — 일괄 항복 선언 등) */
    if (!force && (s.tutorial || s.story || (SK.isTutorial && SK.isTutorial()))) return false;
    if (s.unified && !force) return false;
    if (ownedCount(s) < 1) return false;                 // 거점이 하나도 없으면 통일이 아니다
    /* v6.14 — 내 대륙을 다 먹었으면 곧바로 끝내지 않고 반대편 보스를 깨운다 */
    const gate = force ? null : bossGate(s);
    if (gate) { triggerBoss(gate); return false; }
    if (hostileCities(s).length) return false;           // 아직 칠 적이 남아 있다
    if (ownedCount(s) < SK.CITY_LIST.length && !sealNeutralCities(s)) return false;
    if (ownedCount(s) < SK.CITY_LIST.length) return false;
    const wasUnified = !!s.unified;
    s.unified = true;
    try { SK.save(); } catch (e) { /* ignore */ }
    /* v5.66a — GA4: 처음 천하통일을 이뤘을 때만 한 번 (강제 재호출은 세지 않는다) */
    if (!wasUnified) {
      try {
        const f = s.factions[s.playerFaction] || {};
        if (window.skTrack) window.skTrack('unification', { faction: f.name || s.playerFaction, months: Math.max(1, s.turn || 1) });
      } catch (e) { /* ignore */ }
    }
    setTimeout(() => showUnification(), 380);
    return true;
  };

  /* ── 결산 스냅샷: 엔딩 창과 명예의 전당이 같은 값을 본다 ── */
  function unifyDateLabel(year, month) {
    if (SK.dateLabel) { try { return SK.dateLabel(year, month); } catch (e) { /* ignore */ } }
    return `${year}년차 ${SK.monthName(month)}`;
  }
  function unifySnapshot() {
    const s = SK.state;
    if (!s) return null;
    const months = Math.max(1, Number(s.turn) || 1);
    const f = (s.factions && s.factions[s.playerFaction]) || {};
    const endYear = Number(s.eraYear) || (195 + (Number(s.year) || 1));
    const endMonth = Number(s.month) || 0;
    const st0 = (s.startedAt && Number(s.startedAt.year)) ? s.startedAt
      : { year: endYear - Math.max(0, (Number(s.year) || 1) - 1), month: 0 };
    const startYear = Number(st0.year) || endYear;
    const startMonth = Number(st0.month) || 0;
    const rec = s.rec || {};
    const battles = Math.max(0, Math.round(Number(rec.battles) || 0));
    const wins = Math.min(battles, Math.max(0, Math.round(Number(rec.wins) || 0)));
    const rate = battles ? Math.round((wins * 100) / battles) : null;
    const heroes = (s.heroes || []).slice();
    const ranked = heroes.slice().sort((a, b) => (SK.meritOf(b) - SK.meritOf(a)) || ((Number(b.lv) || 1) - (Number(a.lv) || 1)));
    const mvp = ranked[0] || null;
    const owned = {};
    heroes.forEach((h) => Object.keys(h.equip || {}).forEach((k) => { if (h.equip[k]) owned[String(h.equip[k])] = 1; }));
    (s.treasures || []).forEach((id) => { if (id) owned[String(id)] = 1; });
    const q = SK.codexStats ? SK.codexStats() : { gPct: 0, tPct: 0 };
    /* 천하 등급 — 36개월 안에 끝내고 승률 70% 이상이면 S, 72개월 안이면 A, 그 밖은 B */
    const grade = (months <= 36 && (rate == null || rate >= 70)) ? 'S' : (months <= 72 ? 'A' : 'B');
    return {
      factionId: s.playerFaction,
      factionName: f.name || SK.factionName(s.playerFaction),
      lordName: f.lord || '',
      mark: f.mark || SK.FACTION_MARK[s.playerFaction] || '天',
      months, startYear, startMonth, endYear, endMonth,
      startLabel: unifyDateLabel(startYear, startMonth),
      endLabel: unifyDateLabel(endYear, endMonth),
      battles, wins, rate,
      cities: ownedCount(s), total: SK.CITY_LIST.length,
      heroN: heroes.length, treasureN: Object.keys(owned).length, fame: Math.round(Number(s.fame) || 0),
      grade,
      mvp: mvp ? { name: mvp.name, merit: SK.meritOf(mvp), lv: Number(mvp.lv) || 1, tier: SK.tierOfPerson(mvp) } : null,
      gPct: Number(q.gPct) || 0, tPct: Number(q.tPct) || 0,
      sealedFactions: ((s.surrenderSealed && s.surrenderSealed.factions) || []).slice(0, 6),
      neutralSealed: Math.max(0, Number(s.neutralSealed) || 0),
      /* v6.14 — 어느 쪽 대륙 보스를 꺾고 얻은 천하인가 */
      boss: s.koreaBoss ? 'korea' : (s.chinaBoss ? 'china' : ''),
      spokes: ranked.slice(0, 5).map((h) => h.name),
    };
  }
  SK.unifySnapshot = unifySnapshot;

  /* 통일 축사 — 장수 고유 코믹 승리 대사 → 통일 전용 코믹 풀 순서로 고른다 */
  const UNIFY_SPEECH = [
    '이제 야근 없는 천하다! …아직 야근 중이지만!',
    '천하통일했으니 월급은 오르는 거죠?',
    '내가 이렇게까지 할 줄 알았어? 나도 몰랐어.',
    '적이 없으니 심심하다. 다음 판 가자.',
    '온 천하가 우리 것이니 밥값은 이제 그만 내도 되나요?',
    '이 은혜는 간식으로 갚겠습니다.',
    '이겼다! 오늘은 간식 두 개!',
    '천하는 넓고 내 잠은 짧다. 자러 가자.',
    '내 이름을 새겨라! …오타 나면 안 되는데.',
    '이 정도면 저도 좀 쉬어도 되죠?',
    '전쟁 끝! 이제 밭 갈러 갑니다.',
    '천하통일 기념으로 노래 한 곡! …박수는 됐고요.',
    '성 87개 관리할 사람 구합니다. 월급은 명성으로.',
    '적장들도 이제 우리 회식 멤버죠?',
  ];
  function unifySpeechOf(name) {
    const own = (typeof window !== 'undefined' && window.SK_COMEDY && window.SK_COMEDY.quotes
      && window.SK_COMEDY.quotes[name] && window.SK_COMEDY.quotes[name].victory) || null;
    if (own && own.length) return own[hashStr(name) % own.length];
    const q = SK.quoteOf ? SK.quoteOf(name, 'victory') : '';
    if (q) return q;
    return UNIFY_SPEECH[hashStr(name) % UNIFY_SPEECH.length];
  }
  function unifyPic(name) {
    const g = (SK.GEN_BY_NAME && SK.GEN_BY_NAME[name]) || null;
    try { return g ? SK.ptSrc(SK.genPortrait(g)) : SK.ptSrc(''); } catch (e) { return SK.ptSrc(''); }
  }
  /* 금빛 꽃가루 18 + 폭죽 3 — CSS 만으로 돈다(그림·캔버스 없음) */
  function unifyFxHtml() {
    const parts = [];
    for (let i = 0; i < 18; i += 1) {
      const x = Math.round((i * 37 + 11) % 100);
      const dl = Math.round(((i * 13) % 28)) / 10;
      const dx = (i % 2 ? -1 : 1) * (((i * 7) % 22) + 4);
      parts.push(`<i style="--x:${x}%;--dl:${dl}s;--dx:${dx}px"></i>`);
    }
    [[26, 30, 0], [72, 24, 0.7], [50, 46, 1.4]].forEach((b) => {
      parts.push(`<b style="--x:${b[0]}%;--y:${b[1]}%;--dl:${b[2]}s"></b>`);
    });
    return `<div class="unify-fx" aria-hidden="true">${parts.join('')}</div>`;
  }

  /* ══════════════════════════════════════════════════════════════
     v6.13 — 천통 엔드게임: ① 장수 후일담 크레딧 ② 2회차 천하 대란
     · 통일 엔딩 아래에 장수별 코믹 후일담을 크레딧처럼 붙이고,
       다음 도전(다른 세력·한국 영웅) 배지와 [2회차 천하 대란 시작]·[내 통일 덱 코드 공유]를 단다.
     · 2회차는 내가 키운 장수(레벨·능력치·특기)와 보물을 들고 새 회차로 넘어가고,
       적 장수 전원이 S급 특기 + 회차별 레벨·병력 보정을 받는다(battle.js).
     ══════════════════════════════════════════════════════════════ */
  const AFTERSTORY = {
    '조조': '천하를 얻고 마침내 꿀잠을 잤다. 베개는 의천검 대신 푹신한 것으로 바꿨다.',
    '하후돈': '외눈 안경 브랜드를 런칭했다. 슬로건은 “한쪽만 봐도 충분히 잘 보입니다”.',
    '하후연': '천 리를 뛰는 배송 서비스를 열었다. 다음 날 아침이면 어디든 닿는다.',
    '유비': '짚신 장사를 다시 열어 대박이 났다. 관우·장비는 1호점 점장이 되었다.',
    '관우': '수염 관리 유튜버로 전향해 구독자 100만을 찍었다. 조회수도 청룡급.',
    '장비': '큰 소리 내지 않는 명상 교실을 열었다. 3일 만에 폐업했다.',
    '제갈량': '마침내 정시에 퇴근했다. 다음 날 야근이 없다는 사실에 두 번 놀랐다.',
    '조운': '아이 구하는 전문 구조대를 차렸다. 칠 진을 뚫는 솜씨는 그대로다.',
    '여포': '천하무쌍 헬스장을 개업했다. 적토마는 로또 대신 러닝머신 담당이다.',
    '초선': '춤 학원을 열어 전국에 지점을 냈다. 수강생은 모두 발끝만 본다.',
    '손권': '강동 수영장을 인수했다. 호랑이 두 마리가 안전요원으로 근무 중이다.',
    '주유': '불꽃놀이 축제를 기획해 대성공을 거뒀다. 소방서와는 아직 사이가 나쁘다.',
    '손상향': '궁술 동아리를 만들어 전국 대회를 휩쓸었다. 상대 팀은 과녁만 봤다.',
    '사마의': '은퇴를 선언한 날부터 세 번이나 복귀 기자회견을 열었다.',
    '원소': '가문 자랑 대회를 열었으나 우승은 늘 남의 집안이었다.',
    '동탁': '다이어트 예능에 출연해 3개월 만에 하차했다. 이유는 비밀이다.',
    '마초': '서량 승마 교실을 열었다. 낙마 사고 0건, 말이 더 얌전해졌다.',
    '황충': '백발 궁술 강좌를 열었다. 백 걸음 백 발, 칠판까지 맞힌다.',
    '이순신': '거북선 크루즈 사업을 시작했다. 승선객은 전원 “학익진 자리”를 요구한다.',
    '계백': '황산벌 관광 안내소를 열었다. 해설이 너무 진지해 관광객이 조용해진다.',
    '을지문덕': '살수에서 낚시 교실을 연다. 물고기가 먼저 항복한다고 한다.',
    '척준경': '철퇴 대신 프라이팬을 들고 요리사가 되었다. 설거지는 아무도 못 말린다.',
    '김유신': '통일 이후 화합 축제를 기획했다. 초대장은 옛 적장에게도 보냈다.',
  };
  const AFTERSTORY_POOL = [
    '천하통일 이후 첫 휴가를 떠났다. 목적지는 물론 우리 성이다.',
    '전쟁이 끝나자 매일 아침잠을 잤다. 그런데 아침잠이 더 힘들단다.',
    '마을 아이들에게 전쟁 놀이를 가르쳤다. 규칙이 너무 복잡해 다들 도망갔다.',
    '명예 훈장을 받고 액자에 걸었다. 벽지 색과 안 어울린다고 다시 걸었다.',
    '간식 값을 아끼려고 3년을 모았다. 그런데 간식이 더 비싸졌다.',
    '성 87개 관리 일을 그만두고 밭을 갈기 시작했다. 요즘 제일 행복하다.',
    '새로 연 가게 이름이 “천하통일 분식”. 메뉴는 김밥 두 줄이다.',
    '전쟁 때 쓴 갑옷을 리폼해 우산꽂이로 만들었다.',
    '매일 아침 성벽 위에 올라가 노을을 본다. 적이 없어서 좋단다.',
    '동료들과 회식을 열었다. 계산은 늘 제일 센 사람이 했다.',
    '천하 지도를 벽에 붙여 놓고 하루에 한 번씩 “다 내 거야”라고 중얼거린다.',
    '말에게도 퇴직금을 줬다. 말은 당근 열 개를 요구했다.',
    '일기토 상대를 찾아 전국을 돌았으나 아무도 나서지 않았다.',
    '새 취미는 낚시. 강에 앉아 있으면 옛 전우들이 자꾸 떠오른단다.',
    '통일 기념 노래를 녹음했다. 음원 순위는 99위였는데 만족한단다.',
    '요즘은 아무도 안 때리고 아무 데도 안 뺏는다. 그게 제일 어렵다.',
  ];

  function afterstoryOf(name) {
    if (!name) return '';
    if (AFTERSTORY[name]) return AFTERSTORY[name];
    return AFTERSTORY_POOL[hashStr('af' + name) % AFTERSTORY_POOL.length];
  }
  SK.afterstoryOf = afterstoryOf;

  function afterstoryList(sn) {
    const s = SK.state;
    const heroes = (s && s.heroes ? s.heroes : []).slice();
    const ranked = heroes.sort((a, b) => ((SK.meritOf(b) || 0) - (SK.meritOf(a) || 0)) || ((b.lv || 1) - (a.lv || 1)));
    const out = [];
    const seen = {};
    const push = (n) => {
      if (!n || seen[n]) return;
      seen[n] = 1;
      if (!(SK.GEN_BY_NAME && SK.GEN_BY_NAME[n])) return;
      out.push(n);
    };
    /* ① 시대의 주역들 — 통일한 천하의 얼굴 */
    ['조조', '유비', '손권', '여포', '제갈량', '관우', '조운', '하후돈', '이순신'].forEach(push);
    /* ② 내 휘하 주력 — 공훈·레벨 상위 */
    ranked.forEach((h) => push(h.name));
    return out.slice(0, 12);
  }
  SK.afterstoryList = afterstoryList;

  /* ── 회차(New Game+) ── */
  function roundOf(s) {
    s = s || SK.state;
    const n = Math.round(Number(s && s.round) || 1);
    return Math.max(1, Math.min(99, n));
  }
  SK.roundOf = roundOf;
  function roundTag(s) {
    const r = roundOf(s);
    return r > 1 ? `${r}회차 천하 대란` : '';
  }
  SK.roundTag = roundTag;

  /* 2회차 이상 적 장수의 S급 특기 풀 (고유 특기 중 tier S·전투형) */
  let ROUND_S_POOL = null;
  function roundSPool() {
    if (ROUND_S_POOL) return ROUND_S_POOL;
    const out = [];
    Object.keys(SK.PASSIVES || {}).forEach((k) => {
      const p = SK.PASSIVES[k];
      if (!p || p.tier !== 'S') return;
      if (p.trigger && p.trigger !== 'passive') return;
      if (p.kind === 'domestic' || p.role === 'domestic') return;
      if (p.v582 && /^d_/.test(String(p.v582))) return;
      out.push(p);
    });
    ROUND_S_POOL = out.length ? out : null;
    return ROUND_S_POOL;
  }
  function roundPassiveOf(name, round) {
    const pool = roundSPool();
    if (!pool || !pool.length) return null;
    return pool[hashStr(String(name || '') + ':r' + (Number(round) || 2)) % pool.length];
  }
  SK.roundPassiveOf = roundPassiveOf;

  /* ── 계승(캐리) — 내 드림팀과 보물을 새 회차로 ── */
  const CARRY_KEY = 'samgukji-jojo-carry-v1';
  const CARRY_MAX_HERO = 12;
  const CARRY_TIER = { S: 4, A: 3, B: 2, C: 1 };
  function carryCandidates(s) {
    s = s || SK.state;
    const list = (s && s.heroes ? s.heroes : []).filter((h) => h && h.genId);
    const score = (h) => (CARRY_TIER[h.tier] || 0) * 1000 + (Number(h.lv) || 1) * 10;
    list.sort((a, b) => score(b) - score(a));
    return list.slice(0, CARRY_MAX_HERO);
  }
  SK.carryCandidates = carryCandidates;
  function makeCarry(s) {
    s = s || SK.state;
    if (!s) return null;
    const f = (s.factions || {})[s.playerFaction] || {};
    const heroes = carryCandidates(s).map((h) => ({
      genId: h.genId, name: h.name, cls: h.cls, lv: Math.max(1, Number(h.lv) || 1),
      exp: Number(h.exp) || 0, tierLv: Number(h.tierLv) || 0, tier: h.tier || '',
      wu: Number(h.wu) || 0, ji: Number(h.ji) || 0, tong: Number(h.tong) || 0,
      pol: Number(h.pol) || 0, cha: Number(h.cha) || 0,
      equip: Object.assign({}, h.equip || {}),
    }));
    const tids = [];
    (s.treasures || []).forEach((id) => { const n = Number(id); if (n && tids.indexOf(n) < 0) tids.push(n); });
    heroes.forEach((h) => Object.keys(h.equip).forEach((k) => {
      const n = Number(h.equip[k]);
      if (n && tids.indexOf(n) < 0) tids.push(n);
    }));
    return {
      v: 1, round: roundOf(s) + 1, at: Date.now(),
      from: { faction: f.name || '', lord: f.lord || '', round: roundOf(s),
        date: SK.dateLabel ? SK.dateLabel(s.eraYear || 190, s.month || 0, s) : '', months: Number(s.turn) || 1 },
      heroes: heroes, treasures: tids,
    };
  }
  SK.makeCarry = makeCarry;
  function carrySet(c) { try { localStorage.setItem(CARRY_KEY, JSON.stringify(c)); } catch (e) { /* ignore */ } }
  function carryGet() {
    try {
      const raw = localStorage.getItem(CARRY_KEY);
      const o = raw ? JSON.parse(raw) : null;
      if (!o || o.v !== 1 || !Array.isArray(o.heroes)) return null;
      return o;
    } catch (e) { return null; }
  }
  function carryClear() { try { localStorage.removeItem(CARRY_KEY); } catch (e) { /* ignore */ } }
  SK.carryGet = carryGet;
  SK.carryClear = carryClear;
  SK.carrySet = carrySet;

  /* 계승 적용 — 새 회차 상태에 내 장수·보물을 얹는다 */
  function applyCarry(s, c) {
    if (!s || !c || !Array.isArray(c.heroes)) return null;
    s.round = Math.max(2, Math.min(99, Number(c.round) || 2));
    s.carryInfo = { from: c.from || {}, heroes: c.heroes.length, treasures: (c.treasures || []).length, round: s.round };
    s.treasures = Array.isArray(s.treasures) ? s.treasures : [];
    (c.treasures || []).forEach((id) => {
      const n = Number(id);
      if (n && s.treasures.indexOf(n) < 0 && (!SK.TREASURE_BY_ID || SK.TREASURE_BY_ID[n])) s.treasures.push(n);
    });
    const cap = s.playerCapital || s.lastCity;
    let added = 0, upgraded = 0;
    c.heroes.forEach((h0) => {
      const g = (SK.GEN_BY_ID && SK.GEN_BY_ID[h0.genId]) || (SK.GEN_BY_NAME && SK.GEN_BY_NAME[h0.name]);
      if (!g) return;
      let h = (s.heroes || []).find((x) => x.genId === g.id);
      if (!h) {
        h = makeHero(g.name, cap, 1);
        if (!h) return;
        h.carry = true;
        SK.addHero(s, h);
        added += 1;
      } else upgraded += 1;
      h.carry = true;          // 계승 장수 표식 (명부에서 '계승' 으로 보인다)
      h.lv = clamp(Math.round(Number(h0.lv) || 1), 1, 30);
      h.exp = Math.max(0, Number(h0.exp) || 0);
      h.tierLv = Math.max(0, Number(h0.tierLv) || 0);
      ['wu', 'ji', 'tong', 'pol', 'cha'].forEach((k) => { if (Number(h0[k])) h[k] = Number(h0[k]); });
      if (h0.tier) h.tier = h0.tier;
      h.loyal = 100;
      h.city = cap;
      h.hp = SK.maxHpOf(h.cls, h.lv);
      h.mp = SK.maxMpOf(h.cls, h.lv);
      h.equip = h.equip || {};
      Object.keys(h0.equip || {}).forEach((k) => {
        const id = Number(h0.equip[k]);
        if (id && (!SK.TREASURE_BY_ID || SK.TREASURE_BY_ID[id])) h.equip[k] = id;
      });
    });
    return { added: added, upgraded: upgraded };
  }
  SK.applyCarry = applyCarry;

  /* 통일 엔딩의 [2회차 천하 대란 시작] — 계승을 챙기고 세력 다시 고르기로 넘긴다 */
  function openNextRound() {
    const s = SK.state;
    if (!s) return;
    const c = makeCarry(s);
    if (!c) { startGame(true); return; }
    SK.modal({
      kicker: `${roundOf(s) + 1}회차 · 천하 대란`, title: '내 드림팀을 들고 다시 시작할까',
      body: `<div class="nr-wrap">
        <p class="modal-p">새 회차에서는 <b>내가 키운 장수 ${c.heroes.length}명</b>(레벨·능력치·특기 그대로)과 <b>보물 ${c.treasures.length}점</b>이 그대로 따라옵니다. 세력과 시나리오는 새로 고릅니다.</p>
        <ul class="nr-list">
          <li>내 장수는 <b>수도에 합류</b>해 처음부터 함께합니다(보물 장착도 그대로).</li>
          <li>적 장수는 <b>전원 S급 특기</b>를 들고 <b>레벨·병력이 회차만큼 오릅니다</b> — 내 드림팀으로 깨는 맛입니다.</li>
          <li>배지는 지도·세이브에 <b>${roundOf(s) + 1}회차 천하 대란</b>으로 남습니다.</li>
        </ul>
        <p class="nr-note">지금 세이브는 새 회차로 넘어갑니다. 명예의 전당 기록은 그대로 남습니다.</p>
      </div>`,
      actions: [
        { label: '닫기' },
        { label: `${roundOf(s) + 1}회차 시작`, primary: true, onClick: () => {
          carrySet(c);
          startGame(true);
        } },
      ],
    });
  }
  SK.openNextRound = openNextRound;

  function showUnification() {
    const s = SK.state;
    if (!s) return;
    const sn = unifySnapshot();
    if (!sn) return;
    const rank = sn.months <= 24 ? '전설의 난투왕' : sn.months <= 48 ? '백전노장' : '천하의 주인';
    const lordSrc = sn.lordName ? unifyPic(sn.lordName) : '';
    const winTxt = sn.rate == null ? '전적 기록 없음' : `${sn.wins}승 <em>${sn.rate}%</em>`;
    /* 축사 — MVP 다음으로 공훈이 높은 장수 3~4명 (MVP 도 포함해 최소 3명) */
    let spokes = (sn.spokes || []).filter((n) => n && (!sn.mvp || n !== sn.mvp.name)).slice(0, 4);
    if (spokes.length < 3 && sn.mvp) spokes = [sn.mvp.name].concat(spokes);
    const speechHtml = spokes.map((n) => `<div class="us-card"><img src="${unifyPic(n)}" alt="">
        <div class="us-bub"><b>${n}</b><span>“${unifySpeechOf(n)}”</span></div></div>`).join('');
    const sealLines = [];
    if (sn.sealedFactions.length) sealLines.push(`마지막은 칼이 아니라 <b>항복</b>이었습니다 — ${sn.sealedFactions.join(' · ')}이(가) 문을 열었습니다.`);
    if (sn.neutralSealed) sealLines.push(`재야 호족 <b>${sn.neutralSealed}곳</b>도 스스로 깃발을 내렸습니다.`);
    /* v6.13 — 장수 후일담 크레딧 (엔딩 직후에 이어지는 코믹 에필로그) */
    const afterRows = afterstoryList(sn).map((n, i) => `<div class="uc-row" style="--i:${i}">
        <img src="${unifyPic(n)}" alt="">
        <div><b>${n}</b><span>${afterstoryOf(n)}</span></div></div>`).join('');
    SK.sfx.play('victory');
    if (window.JojoBGM) { try { JojoBGM.play('victory'); } catch (e) { /* ignore */ } }
    const m = SK.modal({
      kicker: roundOf(s) > 1 ? `大業 · ${roundOf(s)}회차 천하통일` : '大業 · 천하통일', title: '', wide: true, scrollHint: true,
      body: `<div class="unify-hero">
        ${unifyFxHtml()}
        <span class="unify-emblem">${sn.mark}</span>
        ${lordSrc ? `<img class="unify-lord" src="${lordSrc}" alt="${sn.lordName}">` : ''}
        <span class="unify-title">천하통일 대업 달성!</span>
        <p class="unify-sub"><b>${sn.factionName}</b>${sn.lordName ? ` · 군주 ${sn.lordName}` : ''}</p>
        <div class="unify-rank">${sn.grade}급 · ${rank}</div>
      </div>
      <p class="unify-period">${sn.startLabel} → <b>${sn.endLabel}</b> · <b>${sn.months}개월</b>의 난투</p>
      ${sn.boss ? `<p class="unify-boss">${sn.boss === 'korea' ? '韓' : '華'} <b>${sn.boss === 'korea' ? '한국 보스 세력' : '중국 보스 세력'}</b>까지 꺾은 끝에 얻은 천하입니다 — 봉인 너머의 대륙까지 내 깃발 아래.</p>` : ''}
      <div class="unify-report">
        <div><span>통일 시점</span><b>${sn.endLabel}</b></div>
        <div><span>소요 기간</span><b>${sn.months}개월</b></div>
        <div><span>전투</span><b>${sn.battles}전 ${winTxt}</b></div>
        <div><span>거점</span><b>${sn.cities} / ${sn.total}</b></div>
        <div><span>보유 장수</span><b>${sn.heroN}명</b></div>
        <div><span>보물</span><b>${sn.treasureN}점</b></div>
        <div><span>명성</span><b>${fmt(sn.fame)}</b></div>
        <div class="ur-grade"><span>천하 등급</span><b>${sn.grade}</b></div>
      </div>
      ${sn.mvp ? `<div class="unify-mvp">
        <span class="um-ribbon">MVP</span>
        <img src="${unifyPic(sn.mvp.name)}" alt="">
        <div class="um-main"><b>${sn.mvp.name}<i>Lv.${sn.mvp.lv}</i></b>
          <span>공훈 ${fmt(sn.mvp.merit)} · ${sn.mvp.tier}급 · 이번 천하 최고 공훈 장수</span></div>
      </div>` : ''}
      ${speechHtml ? `<div class="unify-speech"><p class="us-head">장수들의 한마디 <em>천하통일을 축하하며</em></p>${speechHtml}</div>` : ''}
      ${sealLines.length ? `<p class="unify-seal-line">${sealLines.join('<br>')}</p>` : ''}
      <div class="unify-credits">
        <p class="uc-head">장수 후일담 <em>천하통일 이후, 다들 뭐 하고 살까</em></p>
        <div class="uc-list">${afterRows}</div>
      </div>
      <div class="unify-next">
        <span class="un-badge">다음 도전 배지</span>
        <b>다음엔 다른 세력 또는 한국 영웅(이순신 등)으로 통일 도전!</b>
        <p class="un-sub">${sn.factionName} 통일의 기록은 남았습니다. 이제 내 드림팀을 들고 <b>${roundOf(s) + 1}회차 천하 대란</b>에 나가 보세요 — 적 장수 전원이 S급 특기로 무장합니다.</p>
        <div class="un-btns">
          <button type="button" class="un-btn primary" id="unify-next-round">🔁 ${roundOf(s) + 1}회차 천하 대란 시작</button>
          <button type="button" class="un-btn" id="unify-share-deck">📤 내 통일 덱 코드 공유</button>
        </div>
      </div>
      <p class="unify-note">인물 도감 ${sn.gPct.toFixed(1)}% · 보물 도감 ${sn.tPct.toFixed(1)}%. 도감은 다음 회차에도 이어집니다 — 아직 만나지 못한 장수와 보물을 모아 보십시오.</p>`,
      actions: [
        { label: '🏆 명예의 전당 기록 & 새 천하', primary: true, onClick: () => {
          const d = new Date();
          const pad = (n) => (n < 10 ? '0' + n : '' + n);
          SK.hallAdd(Object.assign({}, sn, {
            at: d.getTime(),
            round: roundOf(s),
            dateText: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`,
            ver: 'v6.13',
          }));
          setTimeout(() => SK.openHall({ fresh: true }), 260);
        } },
        { label: '🗺️ 천하 계속 둘러보기', onClick: () => { SK.showMap(); } },
      ],
      dismissible: false,
    });
    if (m && m.el) {
      const b1 = m.el.querySelector('#unify-next-round');
      if (b1) b1.onclick = () => { m.close(); setTimeout(openNextRound, 220); };
      const b2 = m.el.querySelector('#unify-share-deck');
      if (b2) {
        b2.onclick = () => {
          const code = (SK.Arena && SK.Arena.myCode) ? SK.Arena.myCode() : '';
          if (!code) { SK.toast('덱 코드를 만들지 못했습니다.'); return; }
          SK.Arena.copy(code, '내 통일 덱 코드를 복사했습니다 — 친구에게 보내면 이 천하 그대로 겨룹니다.');
        };
      }
    }
  }
  SK.showUnification = showUnification;

  /* ── 명예의 전당 (이 기기에 영구 기록 · 표지 [🏆 명예의 전당]) ── */
  function hallList() {
    try {
      const raw = localStorage.getItem(HALL_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.filter((x) => x && typeof x === 'object' && x.at) : [];
    } catch (e) { return []; }
  }
  SK.hallList = hallList;
  function hallWrite(arr) {
    try { localStorage.setItem(HALL_KEY, JSON.stringify(arr.slice(0, HALL_MAX))); } catch (e) { /* ignore */ }
  }
  function hallAdd(rec) {
    if (!rec || !rec.at) return false;
    const arr = hallList();
    if (arr.some((x) => x.at === rec.at)) return false;
    arr.unshift(rec);
    hallWrite(arr);
    if (SK.refreshHallBtn) SK.refreshHallBtn();
    return true;
  }
  SK.hallAdd = hallAdd;
  function hallClear() {
    try { localStorage.removeItem(HALL_KEY); } catch (e) { /* ignore */ }
    if (SK.refreshHallBtn) SK.refreshHallBtn();
  }
  SK.hallClear = hallClear;
  function refreshHallBtn() {
    const b = document.getElementById('btn-hall');
    if (!b) return;
    const n = hallList().length;
    b.hidden = !n;
    b.textContent = n ? `🏆 명예의 전당 (${n})` : '🏆 명예의 전당';
  }
  SK.refreshHallBtn = refreshHallBtn;

  function openHall(opts) {
    const arr = hallList();
    const rows = arr.map((r) => {
      const rate = (r.rate == null) ? '전적 기록 없음' : `${r.wins}/${r.battles}승 · 승률 ${r.rate}%`;
      return `<div class="hall-row g-${r.grade || 'B'}">
        <span class="hr-grade">${r.grade || 'B'}</span>
        <div class="hr-main"><b>${r.factionName || '천하'}${r.lordName ? ` <i>${r.lordName}</i>` : ''}${r.round > 1 ? ` <i>${r.round}회차</i>` : ''}</b>
          <span>${r.endLabel || ''} 통일 · ${r.months || 1}개월 · ${rate}</span>
          <span>장수 ${r.heroN || 0}명 · 보물 ${r.treasureN || 0}점${r.mvp && r.mvp.name ? ` · MVP ${r.mvp.name}` : ''}${r.dateText ? ` · ${r.dateText}` : ''}</span></div>
      </div>`;
    }).join('');
    SK.modal({
      kicker: '명예의 전당', title: '천하통일 기록', wide: true, scrollHint: true,
      body: `<div class="hall-wrap">
        ${arr.length ? `<div class="hall-list">${rows}</div>`
          : `<div class="hall-empty"><b>아직 기록이 없습니다</b><span>천하통일 엔딩에서 [🏆 명예의 전당 기록]을 누르면 이 기기에 기록이 남습니다.</span></div>`}
        ${opts && opts.fresh ? '<p class="hall-note brand">방금 통일을 <b>명예의 전당</b>에 기록했습니다. 새 천하를 시작해도 이 기록은 이 기기에 남습니다.</p>' : ''}
        <p class="hall-note">새 천하를 시작하면 지금 세이브는 새 판으로 넘어갑니다(전당 기록은 그대로 남습니다).</p>
      </div>`,
      actions: [
        { label: '닫기' },
        { label: '🌏 새 천하 시작', primary: true, onClick: () => { startGame(true); } },
      ],
    });
  }
  SK.openHall = openHall;

  /* ── 점검·검수용 문 — 언제든 엔딩 창을 즉시 띄운다 ── */
  if (typeof window !== 'undefined') {
    window.SK_QA = window.SK_QA || {};
    window.SK_QA.triggerEnding = function (opt) {
      if (!SK.state) return false;
      if (opt && opt.reset) SK.state.unified = false;
      showUnification();
      return true;
    };
    window.SK_QA.unifySnapshot = unifySnapshot;
    window.SK_QA.hallList = hallList;
    window.SK_QA.hallClear = hallClear;
    window.SK_QA.openHall = openHall;
  }

  /* ══════════════════════════════════════════════════════════════
     v5.66 — 60성 이상 장악 시 조기 천통(일괄 항복 권유)
     · 밸런스 분석: 성 30개를 넘으면 이미 이긴 판을 남은 50성 먹으려고
       한 달에 성 하나씩(행군 + 공성전) 반복하는 구간이 가장 늘어진다.
     · 전체의 75%(60성)를 차지하고 남은 세력 병력이 명백히 열세(우리 1.6배 이상)면
       한 번 물어본다.  [일괄 항복 권유(천하통일)] / [끝까지 직접 정복]
     · 거절하면 12개월 쿨다운 + 다시 5성을 더 먹기 전에는 묻지 않는다.
     ══════════════════════════════════════════════════════════════ */
  const SURRENDER_NEED = Math.max(1, Math.ceil(SK.CITY_LIST.length * 0.75));
  const SURRENDER_COOLDOWN = 12;
  const SURRENDER_AGAIN = 5;
  const SURRENDER_RATIO = 1.6;

  function surrenderStanding(s) {
    const mine = [], rest = [];
    SK.CITY_LIST.forEach((c) => {
      const st = s.cities[c.id];
      if (!st) return;
      if (st.owner === PF()) mine.push(c); else rest.push(c);
    });
    const aiRest = rest.filter((c) => s.cities[c.id].owner !== 'neutral');
    const neutral = rest.length - aiRest.length;
    const myTroops = mine.reduce((a, c) => a + (s.cities[c.id].troops || 0), 0) + marchTroopsOf(s);
    const theirTroops = rest.reduce((a, c) => a + (s.cities[c.id].troops || 0), 0);
    const byF = {};
    aiRest.forEach((c) => {
      const fid = s.cities[c.id].owner;
      const row = byF[fid] || (byF[fid] = { id: fid, name: SK.factionName(fid), cities: 0, troops: 0 });
      row.cities += 1;
      row.troops += Math.round(s.cities[c.id].troops || 0);
    });
    const rows = Object.keys(byF).map((k) => byF[k]).sort((a, b) => b.troops - a.troops);
    return {
      mine: mine.length, total: SK.CITY_LIST.length, rest: rest.length, neutral,
      myTroops: Math.round(myTroops), theirTroops: Math.round(theirTroops),
      ratio: myTroops / Math.max(1, theirTroops), factions: rows,
    };
  }
  SK.surrenderStanding = surrenderStanding;

  /* 지금 뜨일 형세인가 (쿨다운·조건 포함) */
  function surrenderReady(s) {
    if (!s || s.over || s.unified) return null;
    /* v6.14 — 봉인된 대륙(다음 보스)이 남아 있으면 일괄 항복으로 끝내지 않는다 */
    if (SK.sealedSet && SK.sealedSet(s).size) return null;
    const st = surrenderStanding(s);
    if (st.mine < SURRENDER_NEED) return null;
    if (!st.factions.length) return null;            // 남은 세력이 없으면(재야 정리만) 뜨지 않는다
    if (st.ratio < SURRENDER_RATIO) return null;     // 병력 우위가 확실할 때만
    const ask = s.surrenderAsk || null;
    if (ask && ask.turn && (s.turn || 1) - ask.turn < SURRENDER_COOLDOWN) return null;
    if (ask && ask.owned != null && st.mine < ask.owned + SURRENDER_AGAIN) return null;
    return st;
  }
  SK.surrenderReady = surrenderReady;

  function showSurrenderOffer(st) {
    const s = SK.state;
    const pct = Math.max(1, Math.min(99, Math.round(100 / Math.max(1.01, st.ratio))));
    SK.modal({
      kicker: '천하의 형세',
      title: '대세는 이미 기울었습니다',
      wide: true,
      body: `<div class="surrender-offer">
        <div class="surr-card"><span class="surr-seal">降</span>
          <div><b>남은 세력이 항복을 청할 형세입니다</b>
          <p>우리 깃발이 <b>${st.mine} / ${st.total} 거점</b>에 섰고, 남은 땅의 병력을 다 합쳐도 우리의 <b>${pct}%</b>에 못 미칩니다 (우리 병력 ${fmt(st.myTroops)} · 상대 ${fmt(st.theirTroops)}).</p>
          <em>${st.factions.length}개 세력이 아직 버티고 있습니다${st.neutral ? ` · 재야 호족 ${st.neutral}성` : ''}</em></div></div>
        <div class="so-rows">${st.factions.map((f) => `<div class="so-row"><b>${f.name}</b><span>거점 ${f.cities}곳</span><em>병력 ${fmt(f.troops)}</em></div>`).join('')}</div>
        <p class="so-note">[일괄 항복 권유]를 고르면 남은 세력과 재야 호족이 모두 문을 열어 <b>곧바로 천하통일</b>을 선언합니다. 성안 장수 일부는 새 조정에 남습니다.<br>[끝까지 직접 정복]을 고르면 지금처럼 하나씩 치러 갈 수 있습니다(한동안 다시 묻지 않습니다).</p>
      </div>`,
      actions: [
        { label: '끝까지 직접 정복', onClick: () => {
          s.surrenderAsk = { turn: s.turn, owned: st.mine };
          SK.save();
          SK.toast('끝까지 직접 정복합니다 — 한동안 다시 묻지 않습니다.');
        } },
        { label: '일괄 항복 권유(천하통일)', primary: true, onClick: () => {
          s.surrenderAsk = { turn: s.turn, owned: st.mine, accepted: true };
          acceptMassSurrender(st);
        } },
      ],
      dismissible: false,
    });
  }
  SK.showSurrenderOffer = showSurrenderOffer;

  function acceptMassSurrender(st) {
    const s = SK.state;
    if (!s || s.unified) return;
    const fids = {};
    st.factions.forEach((f) => { fids[f.id] = true; });
    const pool = [];
    const taken = [];
    SK.CITY_LIST.forEach((c) => {
      const ts = s.cities[c.id];
      if (!ts || ts.owner === PF()) return;
      taken.push(c.name);
      (ts.genIds || []).forEach((gid) => {
        const g = SK.GEN_BY_ID[gid];
        if (g && !s.heroes.some((h) => h.genId === g.id)) pool.push({ g, cityId: c.id });
      });
      ts.owner = PF();
      ts.genIds = [];
      ts.governor = null;
      ts.advisor = null;
      ts.auto = true;
      ts.bandit = false;
      ts.scoutedUntil = 0;
      if (ts.train == null) ts.train = 50;
      if ((ts.loyalty || 0) < 55) ts.loyalty = 55;
    });
    /* 항복한 성의 장수 일부는 새 조정에 남는다 (S·A급 우선, 최대 10명) */
    const rank = { S: 0, A: 1, B: 2, C: 3 };
    pool.sort((a, b) => (rank[a.g.tier] != null ? rank[a.g.tier] : 3) - (rank[b.g.tier] != null ? rank[b.g.tier] : 3));
    const joined = [];
    pool.forEach((x) => {
      if (joined.length >= 10) return;
      const p = (x.g.tier === 'S' || x.g.tier === 'A') ? 0.75 : 0.3;
      if (Math.random() >= p) return;
      const hero = makeHero(x.g.name, x.cityId, joinLevelOf(x.g));
      if (!hero) return;
      hero.loyal = 60;
      SK.addHero(s, hero);
      joined.push(hero.name);
    });
    /* 침공 예약 정리 — 성이 다 우리 것이 되었으니 적 침공은 없다 */
    s.pendingInvasion = null;
    s.invasionQueue = [];
    s.invasionWarns = [];
    s.fame = (s.fame || 0) + 30;
    const fnameList = st.factions.map((f) => f.name);
    s.surrenderSealed = { turn: s.turn, factions: fnameList, cities: st.rest, neutral: st.neutral };
    const freedBefore = (s.captured || []).filter((c) => fids[c.by]).map((c) => c.name);
    if (SK.syncFactionCities) syncFactionCities(s);
    if (SK.pruneLandlessFactions) { try { SK.pruneLandlessFactions(s); } catch (e) { /* ignore */ } }
    Object.keys(s.factions || {}).forEach((k) => {
      if (k !== 'neutral' && k !== s.playerFaction) delete s.factions[k];
      if (s.truce) delete s.truce[k];
      if (s.pacts && k !== s.playerFaction) delete s.pacts[k];
    });
    SK.save(); SK.refreshHud();
    if (window.SKMap) { try { SKMap.refresh(); } catch (e) { /* ignore */ } }
    SK.sfx.play('victory');
    SK.modal({
      kicker: '천하통일', title: '모두가 문을 열었습니다', wide: true,
      body: `<div class="surrender-offer">
        <div class="surr-card"><span class="surr-seal">降</span>
          <div><b>${fnameList.join(' · ')}</b> 항복했습니다
          <p>남은 <b>${taken.length}개 거점</b>의 성문이 한꺼번에 열렸습니다. 피 한 방울 흘리지 않고 천하가 한 깃발 아래 모였습니다.</p>
          ${joined.length ? `<em>새 조정에 남은 장수 — ${joined.join(' · ')}</em>` : '<em>성안 장수들은 고향으로 돌아갔습니다</em>'}</div></div>
        <div class="so-rows"><div class="so-row"><b>거점</b><span>전 거점 장악</span><em>${SK.CITY_LIST.length} / ${SK.CITY_LIST.length}</em></div>
          <div class="so-row"><b>명성</b><span>항복을 받아낸 위엄</span><em>+30</em></div>
          ${freedBefore.length ? `<div class="so-row"><b>해방</b><span>사로잡혀 있던 아군</span><em>${freedBefore.join(' · ')}</em></div>` : ''}</div>
        <p class="so-note">걸린 달 ${Math.max(1, s.turn || 1)}개월 — 이제 천하통일을 선언합니다.</p>
      </div>`,
      actions: [{ label: '천하통일 선언', primary: true, onClick: () => {
        if (SK.checkUnification) SK.checkUnification(true);
        else if (SK.showUnification) SK.showUnification();
      } }],
      dismissible: false,
    });
  }
  SK.acceptMassSurrender = acceptMassSurrender;

  /* 월말·점령 뒤 지도로 돌아올 때 한 번씩 형세를 살핀다 (다른 창이 떠 있으면 건너뜀) */
  SK.maybeSurrenderOffer = function () {
    const s = SK.state;
    if (!s || document.querySelector('#modal-root .modal-layer')) return false;
    const st = surrenderReady(s);
    if (!st) return false;
    SK.save();
    showSurrenderOffer(st);
    return true;
  };

  /* ══════════════════════════════════════════════════════════════
     v5.11 — 유랑군 배수진
     성을 모두 잃어도 이미 출발한 원정 주력이 살아 있으면 1회 점령 도전.
     성공하면 그 성을 되찾아 재기하고, 실패하면 패망한다.
     ══════════════════════════════════════════════════════════════ */
  /* v5.20 — 패망 잠금: 행군·침공 예약을 지우고 다음 달 진행을 막는다 */
  SK.lockRun = function () {
    const s = SK.state;
    if (!s) return;
    s.over = true;
    s.marches = [];
    s.pendingMarch = null;
    s.pendingInvasion = null;
    s.reinforce = null;
    try { SK.save(); } catch (e) { /* ignore */ }
  };
  SK.gameOver = function (reason) {
    const s = SK.state;
    /* v5.20 — 패망한 뒤에도 [다음 달]이 그대로 돌아가 행군·요격 이벤트가 계속 뜨던 문제.
       패망 선언 순간 행군·침공 예약을 지우고, 다음 달 진행을 잠근다. */
    SK.lockRun();
    SK.modal({
      kicker: '천하 패배', title: '패망',
      body: `<div class="result-modal lose"><div class="rm-seal">망</div>
        <p class="rm-reason">패배 사유: ${reason || '천하를 잃었습니다'}</p>
        <p class="rm-line">${reason || '천하를 잃었습니다.'}</p>
        <p class="rm-note">처음부터 다시 도전할 수 있습니다. 아래 <b>[새로 시작]</b>으로 새 판을 열어 보세요.</p></div>`,
      actions: [
        { label: '지도 보기', onClick: () => SK.showMap() },
        { label: '새로 시작', primary: true, onClick: () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } startGame(true); } },
      ], dismissible: false,
    });
  };
  SK.lastStandDone = false;
  SK.openLastStand = function () {
    const s = SK.state;
    const army = (s.marches || []).filter((m) => (m.units || []).some((u) => u.uid && u.troops > 0));
    if (!army.length) { SK.gameOver('되찾을 원정 부대가 없습니다.'); return; }
    const rows = army.map((m) => {
      const cand = [m.target || m.to].concat(SK.allNeighbors(m.target || m.to || m.origin || m.from)).filter((id) => id && s.cities[id] && s.cities[id].owner !== PF());
      const target = cand[0];
      const heroes = (m.units || []).filter((u) => u.uid).map((u) => { const h = s.heroes.find((x) => x.uid === u.uid); return h ? h.name : ''; }).filter(Boolean);
      return `<div class="recall-row"><div><b>${CITY[target] ? CITY[target].name : '적성'} 공략</b>
        <span>병력 ${fmt(marchUnitsTroops(m))} · ${heroes.join(' · ')}</span></div>
        <button data-stand="${m.id}">배수진</button></div>`;
    }).join('');
    const m = SK.modal({
      kicker: '유랑군', title: '한 번뿐인 배수진', wide: true,
      body: `<p class="talent-note">성을 모두 잃었지만 원정 주력이 남아 있습니다. 남은 병력으로 적성 하나를 쳐서 되찾으면 재기할 수 있고, 지면 그대로 패망합니다. <b>도전은 한 번뿐입니다.</b></p><div class="recall-list">${rows}</div>`,
      actions: [{ label: '패망을 받아들인다', onClick: () => { m.close(); SK.gameOver('유랑군이 길에서 흩어졌습니다.'); } }],
    });
    m.el.querySelectorAll('[data-stand]').forEach((b) => {
      b.onclick = () => {
        const march = (s.marches || []).find((x) => x.id === b.dataset.stand);
        if (!march) return;
        const cand = [march.target || march.to].concat(SK.allNeighbors(march.target || march.to || march.origin || march.from)).filter((id) => id && s.cities[id] && s.cities[id].owner !== PF());
        const target = cand[0];
        if (!target) { m.close(); SK.gameOver('공격할 적성이 없습니다.'); return; }
        m.close();
        SK.startBattle({ targetId: target, origin: march.origin || march.from, type: SK.battleTypeFor(SK.CITY[target]),
          units: (march.units || []).filter((u) => u.troops > 0), marchId: march.id, lastStand: true });
      };
    });
  };

  SK.openRecall = function () {
    SK.toast('긴급 회군은 v5.89에서 삭제되었습니다 — 행군은 도착까지 이어집니다.');
  };

  function segCross(ax, ay, bx, by, cx, cy, dx, dy) {
    const o = (px, py, qx, qy, rx, ry) => (qx - px) * (ry - py) - (qy - py) * (rx - px);
    const o1 = o(ax, ay, bx, by, cx, cy), o2 = o(ax, ay, bx, by, dx, dy);
    const o3 = o(cx, cy, dx, dy, ax, ay), o4 = o(cx, cy, dx, dy, bx, by);
    return (o1 * o2 < 0) && (o3 * o4 < 0);
  }
  function pathCrossesRiver(a, b) {
    const pts = SK.roadPoints(a, b);
    const rivers = (SK.MAPGEO && SK.MAPGEO.rivers) || [];
    for (let i = 0; i < pts.length - 1; i++) {
      const ax = pts[i][0], ay = pts[i][1], bx = pts[i + 1][0], by = pts[i + 1][1];
      for (let r = 0; r < rivers.length; r++) {
        const flat = rivers[r].p || [];
        for (let k = 0; k + 3 < flat.length; k += 2) {
          if (segCross(ax, ay, bx, by, flat[k], flat[k + 1], flat[k + 2], flat[k + 3])) return true;
        }
      }
    }
    return false;
  }

  /* v5.15 — 요격전 8종을 지형에 맞게 고르되 전부 고르게 등장시킨다.
     바다 = 수전 / 강 건너 = 도하전 / 관문·산길 = 산전·협곡 / 요새 = 요새전 /
     그 밖의 육로 = 평야·밀림·야영. */
  /* v6.0 — 요격전 9종: 보급대 습격(convoy)·나루터 부교(bridge)·북방 초원(steppe)을 더했다.
     FIELD_CHANCE(성하 야전 80%)는 그대로 두고, 뜨는 지형만 길과 목표 성에 맞춰 고르게 편다. */
  const INTERCEPT_POOL = ['plain', 'forest', 'camp', 'gorge', 'mountain', 'ford', 'convoy', 'bridge', 'steppe'];
  function pickFrom(tbl, r) {
    let acc = 0;
    for (let i = 0; i < tbl.length; i++) { acc += tbl[i][1]; if (r < acc) return tbl[i][0]; }
    return tbl[0][0];
  }
  function interceptTypeFor(m) {
    const A = SK.CITY[m.origin], B = SK.CITY[m.target];
    if (A && (A.sea || []).indexOf(m.target) >= 0) return 'naval';
    const r = Math.random();
    /* 강을 건너는 길 — 여울·부교가 먼저 뜨고, 보급대를 끊는 습격전도 섞는다 */
    if (pathCrossesRiver(m.origin, m.target)) {
      return pickFrom([['ford', 0.28], ['bridge', 0.24], ['plain', 0.12], ['forest', 0.1], ['gorge', 0.08], ['camp', 0.08], ['convoy', 0.10]], r);
    }
    if (B && B.type === 'pass') {
      return pickFrom([['mountain', 0.34], ['gorge', 0.34], ['forest', 0.16], ['bridge', 0.06], ['convoy', 0.10]], r);
    }
    if (B && B.type === 'fortress') {
      return pickFrom([['fortress', 0.24], ['plain', 0.2], ['camp', 0.2], ['mountain', 0.16], ['convoy', 0.1], ['steppe', 0.1]], r);
    }
    /* v6.0 — 북방 초원(평원) 거점으로 가는 길은 초원·목책전이 잘 뜬다 (부여·옥저 등) */
    if (B && (B.battleType === 'plain' || B.battleType === 'steppe')) {
      return pickFrom([['steppe', 0.38], ['plain', 0.18], ['camp', 0.16], ['convoy', 0.14], ['forest', 0.14]], r);
    }
    /* 그 밖의 육로 — 9종을 고르게 편다 (한 지형만 반복되지 않게) */
    return pickFrom([['plain', 0.18], ['forest', 0.16], ['camp', 0.14], ['gorge', 0.10], ['mountain', 0.10],
      ['ford', 0.08], ['convoy', 0.10], ['bridge', 0.08], ['steppe', 0.06]], r);
  }
  SK.interceptTypeFor = interceptTypeFor;

  /* ══════════════════════════════════════════════════════════════
     v5.80 — 맞공격 충돌 (사용자 제보)
     · 아군이 A→B로 출진한 그 달에 적도 B→A로 침공해 오면,
       다음 달 시작에 성 공성전·수성전이 따로 벌어지지 않고
       같은 길목에서 야전(요격전)으로 부딪힌다.
     · 이기면 적 침공은 꺾이고 아군은 원래 목표(B) 공성전으로 이어진다.
     · 지면 행군이 무산되고 적이 A 성 앞까지 밀고 들어온다(수성전).
     ══════════════════════════════════════════════════════════════ */
  function headOnInvasionOf(s, m) {
    if (!s || !m || m.clash || m.clashSeen) return null;
    const hit = (inv) => !!(inv && inv.from === m.target && inv.target === m.origin);
    if (hit(s.pendingInvasion)) return { inv: s.pendingInvasion, where: 'pending' };
    const i = (s.invasionQueue || []).findIndex(hit);
    if (i >= 0) return { inv: s.invasionQueue[i], where: 'queue' };
    return null;
  }
  SK.headOnInvasionOf = headOnInvasionOf;
  /* 충돌한 침공은 이번 달 침공 대기열에서 빼 둔다 (성 공방전으로 또 열리지 않게) */
  function takeHeadOnInvasion(s, found) {
    if (!found || !found.inv) return null;
    if (found.where === 'pending') { s.pendingInvasion = null; return found.inv; }
    s.invasionQueue = (s.invasionQueue || []).filter((x) => x !== found.inv);
    return found.inv;
  }
  SK.takeHeadOnInvasion = takeHeadOnInvasion;
  /* 길목 야전의 적 편성 — 침공군이 데려온 병력·장수를 그대로 세운다 */
  function headOnInterceptOf(s, m, inv) {
    const fromName = SK.CITY[inv.from] ? SK.CITY[inv.from].name : '적 성';
    return {
      marchId: m.id,
      name: `${fromName} 길목`,
      troops: Math.max(800, Math.round(inv.troops || 0)),
      faction: inv.faction,
      from: inv.from,
      genIds: (inv.genIds || []).slice(0, 6),
      headOn: { cityId: m.target, homeId: m.origin, invasion: inv },
    };
  }
  SK.headOnInterceptOf = headOnInterceptOf;

  /* ══════════════════════════════════════════════════════════════
     v5.28 — 같은 달에 여러 부대가 도착·요격을 맞아도 한 사건씩 차례로 처리한다.
     · 도착·요격은 marchQueue 에 쌓아 두고, 앞 사건(전투 결산)이 끝나면 다음 사건을 연다
     · 예전에는 pendingMarch 하나뿐이라 두 번째 부대가 다음 달로 밀렸다
     ══════════════════════════════════════════════════════════════ */
  function marchQueuePush(s, kind, marchId) {
    s.marchQueue = s.marchQueue || [];
    if (s.marchQueue.some((q) => q.marchId === marchId)) return;
    s.marchQueue.push({ kind, marchId });
  }
  function marchQueueDrop(s, marchId) {
    if (!s || !s.marchQueue) return;
    s.marchQueue = s.marchQueue.filter((q) => q.marchId !== marchId);
  }
  SK.marchQueueDrop = marchQueueDrop;
  function queuedIds(s) {
    return new Set(((s && s.marchQueue) || []).map((q) => q.marchId));
  }
  /* 대기 중인 도착·요격 하나를 꺼내 pendingMarch 로 올린다
     v5.47 — 내가 먼저 보낸 공격이 같은 달에 온 적 침공(수성전)에 밀려 뒤로 가지 않게,
     침공이 pendingInvasion 으로 대기 중이어도(이미 침공 창이 열려 있어도) 도착 사건을 먼저 꺼낸다.
     (사용자: "내가 먼저 쳤는데 왜 얘네 먼저 전쟁이냐") */
  function promoteMarchQueue(s) {
    s = s || SK.state;
    if (!s || s.over || s.pendingMarch) return false;
    /* 전투 중에는 다음 도착 사건을 꺼내지 않는다 */
    if (window.SKBattle && SKBattle.debug && SKBattle.debug.battle) return false;
    const alive = new Set((s.marches || []).map((m) => m.id));
    s.marchQueue = (s.marchQueue || []).filter((q) => alive.has(q.marchId));
    if (!s.marchQueue.length) return false;
    const q = s.marchQueue.shift();
    s.pendingMarch = { kind: q.kind, marchId: q.marchId };
    SK.save();
    return true;
  }
  SK.promoteMarchQueue = promoteMarchQueue;
  /* 전투·결산이 끝난 뒤 다음 도착 사건으로 자연스럽게 이어 준다 */
  function chainPendingEvents() {
    const s = SK.state;
    if (!s || s.over) return;
    if (document.querySelector('#modal-root .modal-layer')) return;
    /* 전장이 열려 있는 동안에는 다음 사건을 띄우지 않는다.
       화면 전환이늦어 overlay 가 아직 안 보일 때도 있으므로 전투 객체까지 본다. */
    const btl = document.getElementById('battle-overlay');
    const battleLive = !!(window.SKBattle && SKBattle.debug && SKBattle.debug.battle);
    if (battleLive || (document.querySelector('#screen-battle.active') && btl && !btl.hidden)) return;
    if (promoteMarchQueue(s)) { setTimeout(() => { if (SK.openPendingMarch) SK.openPendingMarch(); }, 320); return; }
    if (promoteInvasionQueue(s)) { setTimeout(() => { if (SK.openPendingInvasion) SK.openPendingInvasion(); }, 320); return; }
    if (s.pendingInvasion && SK.openPendingInvasion) setTimeout(() => { if (SK.openPendingInvasion) SK.openPendingInvasion(); }, 320);
    /* v6.12 — 총도독 출진(관전/자동결산 선택)은 다른 사건이 모두 끝난 바에 연다 */
    if (!s.pendingInvasion && s.corpsBattleQueue && s.corpsBattleQueue.length && SK.openCorpsBattle) {
      setTimeout(() => { if (SK.openCorpsBattle) SK.openCorpsBattle(); }, 380);
      return;
    }
    /* v5.66 — 월말 사건이 모두 끝난 뒤 형세를 살핀다 (60성 이상 일괄 항복) */
    if (SK.maybeSurrenderOffer) setTimeout(() => SK.maybeSurrenderOffer(), 700);
  }
  SK.chainPendingEvents = chainPendingEvents;

  /* ───────────── v5.29 — 침공 대기열 ─────────────
     한 달에 두 성이 동시에 침공받거나, 수성전이 끝난 같은 달에 행군 도착이 겹칠 때
     예전에는 pendingInvasion 하나가 덮어써져 뒤 침공이 사라졌다.
     이제 침공은 invasionQueue에 쌓고 pendingInvasion 하나씩 순서대로 연다. */
  function pushInvasion(s, inv) {
    s = s || SK.state;
    if (!s || !inv) return null;
    s.invasionQueue = s.invasionQueue || [];
    if (!s.pendingInvasion && !s.invasionQueue.length) { s.pendingInvasion = inv; return inv; }
    s.invasionQueue.push(inv);
    return inv;
  }
  SK.pushInvasion = pushInvasion;
  function promoteInvasionQueue(s) {
    s = s || SK.state;
    if (!s || s.over || s.pendingInvasion || s.pendingMarch) return false;
    if (window.SKBattle && SKBattle.debug && SKBattle.debug.battle) return false;
    s.invasionQueue = s.invasionQueue || [];
    /* 이미 내 성이 아닌 곳을 노리는 침공은 버리고 다음을 고른다.
       v5.47 — [성에서 기다리기]로 다음 달로 미룬 침공(due 가 미래)은 대기열에 그대로 남는다. */
    let opened = null;
    const turn = s.turn || 0;
    s.invasionQueue = s.invasionQueue.filter((inv) => {
      if (opened) return true;
      const ts = inv && s.cities[inv.target];
      if (!ts || ts.owner !== PF()) return false;
      if (inv.due && turn < inv.due) return true;
      opened = inv;
      return false;
    });
    if (opened) { s.pendingInvasion = opened; SK.save(); return true; }
    SK.save();
    return false;
  }
  SK.promoteInvasionQueue = promoteInvasionQueue;
  /* 대기 중인 침공 수 (화면 표시용) */
  function pendingInvasionCount(s) {
    s = s || SK.state;
    if (!s) return 0;
    return (s.pendingInvasion ? 1 : 0) + ((s.invasionQueue || []).length);
  }
  SK.pendingInvasionCount = pendingInvasionCount;

  /* 한 달에 한 사건만 — 도착이 먼저, 없으면 요격. 같은 달 사건은 큐에 쌓아 차례로 연다 */
  /* v5.66 — 1개월 행군의 성하 야전.
     · 바로 이어진 성을 한 달 만에 치면 길에서 요격전을 만날 틈이 없어
       공성전만 반복된다. 그래서 도착하는 순간, 수비병이 충분(2,500+)하면
       적이 성 밖 길목에 진을 치고 요격전을 벌인다.
     · v5.89 — 요격전이 80%로 상시 발생한다(사용자 지시: 출병 1턴 전환에 맞춰
       공성·수성 모두 80% 길목 요격전). 이기면 나온 적만큼 수비병이 줄어든 채
       **같은 달 바로 공성전**으로 이어지고, 지면 기존 요격 패전과 같다(남은 병력 회군). */
  const FIELD_MIN_TROOPS = 2500;
  const FIELD_CHANCE = 0.8;      // v5.89 — 성하 야전 = 길목 요격전 80%
  const FIELD_RATIO = 0.42;      // 길목에 나오는 수비병 비율
  const FIELD_MAX = 6000;
  function stepMarches(s) {
    if (!s.marches || !s.marches.length) return s.pendingMarch;
    if (s.pendingMarch) return s.pendingMarch;
    const queued = queuedIds(s);
    for (let i = 0; i < s.marches.length; i++) {
      const m = s.marches[i];
      if (queued.has(m.id)) continue;      // v5.28 — 이미 도착 대기 중인 부대는 더 세지 않는다
      if (m.left > 0) m.left -= 1;
      if (m.left <= 0) {
        /* v5.80 — 맞공격: 이번 달 도착하는데 적도 같은 길로 우리 성에 온다 → 길목 야전 */
        const clashFound = headOnInvasionOf(s, m);
        if (clashFound) {
          const clashInv = takeHeadOnInvasion(s, clashFound);
          m.clash = { from: clashInv.from, troops: Math.round(clashInv.troops || 0), faction: clashInv.faction, inv: clashInv };
          m.interceptType = interceptTypeFor(m);
          marchQueuePush(s, 'clash', m.id);
          continue;
        }
        /* v5.66 — 1개월 행군 도착: 길목 요격전 판돈을 한 번 저울질한다 (v5.89 80%) */
        if ((m.total || 2) <= 1 && !m.fieldSeen && !m.fieldDone) {
          const ts0 = s.cities[m.target];
          if (ts0 && ts0.owner !== PF() && (ts0.troops || 0) >= FIELD_MIN_TROOPS && Math.random() < FIELD_CHANCE) {
            m.fieldSeen = true;
            m.fieldTroops = Math.max(1200, Math.min(FIELD_MAX, Math.round((ts0.troops || 0) * FIELD_RATIO)));
            m.interceptType = interceptTypeFor(m);
            marchQueuePush(s, 'field', m.id);
            continue;
          }
        }
        marchQueuePush(s, 'arrive', m.id);
        continue;
      }
      /* v5.32 — 3개월 원정의 2개월째는 요격 주사위 대신 중도 야영/보급 선택을 연다.
         먼 원정이 '요격 또 요격'으로만 흘러가지 않게, 군량을 써서 사기를 지키거나
         병력을 깎아 한 달을 당기는 판단을 넣는다. */
      if (m.total >= 3 && m.left === 1 && !m.campSeen) {
        m.campSeen = true;
        marchQueuePush(s, 'camp', m.id);
        continue;
      }
      const ts = s.cities[m.target];
      const c = SK.CITY[m.target];
      if (!ts || !c) continue;
      let p = 0.28 + Math.min(0.24, (ts.troops || 0) / 50000) + Math.max(-0.08, Math.min(0.14, ((ts.def || 60) - 65) / 250));
      if (c.type === 'pass' || c.type === 'fortress') p += 0.08;
      p = clamp(p, 0.2, 0.7);
      if (Math.random() < p) {
        /* v5.21 — 요격대 병력 뻥튀기 수정.
           옛 식은 부대 수 5 × 부대당 최소 900명이라 2,000명 성에도 무조건 4,500명이 나왔다.
           이제 요격대 총합은 목표 성 병력의 25~40%, 부대 수 2~6, 부대당 최소 병력도 성 규모에 맞춘다.
           v5.26 — 출진군이 성 수비병보다 클 때 700명 요격대가 8,000명 대군을 막는 헛전투가 났다.
           출진군의 20~30%(최대 60%)까지 같이 본다 — 덩치에 맞는 길막이가 되게. */
        const tgt = Math.max(200, Math.round(ts.troops || 2000));
        const marchT = marchUnitsTroops(m);
        const room = Math.min(6000, Math.max(tgt, Math.round(marchT * 0.6)));
        const total = clamp(Math.max(Math.round(tgt * (0.25 + Math.random() * 0.15)),
          Math.round(marchT * (0.2 + Math.random() * 0.1))), Math.min(400, room), room);
        const cnt = clamp(2 + Math.round(Math.max(tgt, marchT) / 6000), 2, 6);
        const per = Math.max(120, Math.round((total / cnt) / 50) * 50);
        m.raiders = per * cnt;
        m.interceptType = interceptTypeFor(m);
        marchQueuePush(s, 'intercept', m.id);
      }
    }
    /* 큐에 쌓인 사건 중 첫 번째를 이번 사건으로 올린다 */
    promoteMarchQueue(s);
    return s.pendingMarch;
  }
  SK.stepMarches = stepMarches;

  /* ══════════════════════════════════════════════════════════════
     v5.32 — 3개월 원정 2개월째: 중도 야영 · 보급 / 강행군
     · 야영 · 보급: 행군 성 창고의 군량을 내어 쉰다 — 병력 2% 보충, 전장 시작 사기 +12
     · 강행군: 병력 4%를 잃고(탈진·낙오) 한 달을 당겨 이번 달 도착, 적이 진을 못 친다(적 사기 −8)
     · 그대로 진군: 아무 일 없이 다음 달 도착
     군량은 출발 성(함락됐으면 가장 가까운 우리 성) 창고에서 나간다.
     ══════════════════════════════════════════════════════════════ */
  /* 야영 군량 = 원정 병력 한 달치 유지비(1,000명당 20) — '군량 일부를 내고 쉰다'가 실제로 값이 되게 */
  function marchCampCost(troops) { return Math.max(40, Math.ceil((Number(troops) || 0) / 1000 * 20)); }
  function openMarchCamp(m, troops, originNote) {
    const s = SK.state;
    const tc = SK.CITY[m.target];
    const homeId = fieldHome(m.origin);
    const home = homeId ? s.cities[homeId] : null;
    const cost = marchCampCost(troops);
    const food = home ? Math.round(home.food || 0) : 0;
    const canCamp = !!home && food >= cost;
    const heal = Math.max(20, Math.round(troops * 0.02));
    const loss = Math.max(30, Math.round(troops * 0.04));
    const done = () => { s.pendingMarch = null; SK.save(); setTimeout(() => SK.chainPendingEvents && SK.chainPendingEvents(), 240); };
    const mm = SK.modal({
      kicker: `행군 2/${m.total}개월 · ${SK.CITY[m.origin].name} → ${tc.name}`,
      title: '중도 야영지',
      body: `<div class="march-event">
          <div class="me-flag" style="background:#7a6524">營</div>
          <p>긴 원정의 둘째 달, 길가에 물가와 빈 군영이 보입니다. 이번 달을 어떻게 보낼지 정하십시오.</p>
          <div class="me-nums"><span>원정 병력 <b>${fmt(troops)}</b></span><span>남은 행군 <b>1개월</b></span>
            <span>${home ? `${SK.CITY[homeId].name} 군량 <b>${fmt(food)}</b>` : '군량을 댈 성 <b>없음</b>'}</span></div>
          ${originNote}
          <p class="me-note"><b>야영 · 보급</b> — 군량 ${fmt(cost)}을 내고 쉰다. 병력 ${fmt(heal)} 보충, 다음 달 전장에 <b>사기 +12</b>로 들어갑니다.${canCamp ? '' : ' <b class="me-warn">군량이 모자랍니다.</b>'}<br>
            <b>강행군</b> — 병력 ${fmt(loss)}(4%)를 잃는 대신 <b>이번 달 바로 도착</b>합니다. 적이 미처 진을 못 쳐 <b>적 사기 −8</b>.<br>
            <b>그대로 진군</b> — 손해도 이득도 없이 다음 달 도착합니다.</p>
        </div>`,
      actions: [
        { label: '그대로 진군', keepOpen: true, onClick: () => { mm.close(); done(); SK.toast('야영을 건너뛰고 진군을 이어갑니다.'); } },
        { label: '강행군', keepOpen: true, onClick: () => {
          (m.units || []).forEach((u) => {
            u.troops = Math.max(300, Math.round((u.troops || 0) * 0.96));
            u.moraleBonus = (u.moraleBonus || 0) - 4;
          });
          m.surprise = 1;
          m.camp = 'forced';
          m.left = 0;
          marchQueuePush(s, 'arrive', m.id);
          mm.close();
          done();
          SK.toast(`강행군 — 병력 ${fmt(loss)}을 잃고 한 달을 당겼습니다 (기습)`);
        } },
        { label: '야영 · 보급', primary: true, keepOpen: true, onClick: () => {
          if (!canCamp) {
            /* 창을 닫지 않고 그대로 두어 다른 선택을 고르게 한다 */
            SK.sfx.play('deny');
            SK.toast(home ? `군량이 부족합니다 — ${SK.CITY[homeId].name} 창고 ${fmt(food)} / 필요 ${fmt(cost)}` : '군량을 댈 성이 없어 야영할 수 없습니다.');
            return;
          }
          home.food = Math.max(0, (home.food || 0) - cost);
          (m.units || []).forEach((u) => {
            u.troops = Math.round((u.troops || 0) * 1.02);
            u.moraleBonus = (u.moraleBonus || 0) + 12;
          });
          m.camp = 'rest';
          mm.close();
          done();
          SK.toast(`야영 · 보급 — 군량 ${fmt(cost)} 사용, 병력 보충 · 사기 +12`);
        } },
      ],
      dismissible: false,
    });
  }

  function openPendingMarch() {
    const s = SK.state;
    if (!s || !s.pendingMarch) return;
    if (document.querySelector('#modal-root .modal-layer')) return;
    const m = (s.marches || []).find((x) => x.id === s.pendingMarch.marchId);
    if (!m) { s.pendingMarch = null; SK.save(); setTimeout(() => SK.chainPendingEvents && SK.chainPendingEvents(), 260); return; }
    const tc = SK.CITY[m.target], ts = s.cities[m.target];
    const f = SK.factionInfo(ts.owner);
    const troops = marchUnitTroops(m.units);
    const waitN = (s.marchQueue || []).length;
    const waitTag = waitN ? ` · 뒤이어 도착 ${waitN}부대` : '';
    /* v5.28 — 앞선 부대가 먼저 그 성을 차지했으면(같은 성으로 두 부대) 싸우지 않고 성에 들어간다 */
    if (ts.owner === PF()) {
      const add = Math.round(troops);
      const room = Math.max(0, cityCap(ts) + 6000 - Math.round(ts.troops || 0));
      const moved = Math.min(add, room);
      ts.troops = Math.round(ts.troops || 0) + moved;
      (m.units || []).forEach((u) => {
        if (!u.uid) return;
        const h = s.heroes.find((x) => x.uid === u.uid);
        if (h) { h.marchId = null; h.actedThisMonth = true; h.city = m.target; }   // v5.80
      });
      s.marches = (s.marches || []).filter((x) => x.id !== m.id);
      marchQueueDrop(s, m.id);
      s.pendingMarch = null;
      SK.save(); SK.refreshHud();
      if (window.SKMap) { try { SKMap.refresh(); } catch (e) { /* ignore */ } }
      SK.toast(`${tc.name}은 이미 아군 성입니다 — 도착한 부대가 성으로 들어갔습니다 (병력 +${fmt(moved)})`);
      setTimeout(() => SK.chainPendingEvents && SK.chainPendingEvents(), 360);
      return;
    }
    /* v5.31 — 행군 중 출발 성이 함락됐는지 (모달에 그대로 알린다) */
    const originSt = s.cities[m.origin];
    const originLost = !!(originSt && originSt.owner !== PF());
    const originNote = originLost
      ? `<p class="me-note me-warn">⚠ 출발 성 ${josa(SK.CITY[m.origin] ? SK.CITY[m.origin].name : '본성', 'i')} 이미 함락되었습니다 — 이 성을 차지하면 여기에 주둔하고, 지면 가장 가까운 아군 성으로 회군합니다.</p>`
      : '';
    if (s.pendingMarch.kind === 'camp') {
      openMarchCamp(m, troops, originNote);
      return;
    }
    if (s.pendingMarch.kind === 'clash') {
      /* v5.80 ─ 길목 맞부딪힘 — 우리 공격대와 적 침공군이 같은 길에서 만났다 */
      let htype = m.interceptType || 'plain';
      if (htype === 'ambush') htype = 'forest';
      const hdef = SK.BATTLE_TYPES[htype] || SK.BATTLE_TYPES.plain;
      const cl = m.clash || {};
      const foe = Math.max(800, Math.round(cl.troops || 0));
      const foeName = SK.factionName(cl.faction);
      const foeFrom = SK.CITY[cl.from] ? SK.CITY[cl.from].name : '적 성';
      SK.modal({
        kicker: `행군 ${Math.max(1, m.total || 1)}개월 · ${SK.CITY[m.origin].name} → ${tc.name}${waitTag}`,
        title: `길목 맞부딪힘 — ${hdef.name}`,
        body: `<div class="march-event">
            <div class="me-flag" style="background:${f.color}">${SK.markOf(f)}</div>
            <p>우리가 ${josa(tc.name, 'euro')} 가는 길목에서, <b>${josa(foeName, 'i')}</b> ${josa(foeFrom, 'euro')} <b>${josa(SK.CITY[m.origin].name, 'eul')}</b> 치러 오고 있습니다. 같은 길에서 두 군세가 마주쳤습니다. <b>${hdef.desc}</b></p>
            <div class="me-nums"><span>우리 병력 <b>${fmt(troops)}</b></span><span>적 침공군 <b>${fmt(foe)}</b></span><span>내 성 수비병 <b>${fmt((originSt ? originSt.troops : 0) || 0)}</b></span></div>
            <p class="me-note">${hdef.skill || ''} 이기면 적 침공을 꺾고 그대로 <b>${tc.name}</b> 공성전으로 이어집니다. 지면 행군이 무산되고 적이 <b>${SK.CITY[m.origin].name}</b> 성 앞까지 밀고 들어옵니다(수성전).</p>
            ${originNote}
          </div>`,
        actions: [{ label: '길목에서 맞아친다', primary: true, onClick: () => {
          s.pendingMarch = null;
          marchQueueDrop(s, m.id);
          SK.save();
          const inv0 = cl.inv || { from: m.target, target: m.origin, faction: (ts ? ts.owner : null), troops: foe };
          SK.startBattle({ origin: m.origin, targetId: m.target, type: htype, units: m.units,
            intercept: headOnInterceptOf(s, m, inv0) });
        } }],
        dismissible: false,
      });
      return;
    }
    if (s.pendingMarch.kind === 'field') {
      /* v5.66 ─ 길목 요격전 — 1개월 행군으로 바로 닿은 성에서 적이 길목에 진을 친다
         v5.89 — 확률 80%, 이름을 '길목 요격전'(공성전 앞 야전)으로 */
      let ftype = m.interceptType || 'plain';
      if (ftype === 'ambush') ftype = 'forest';
      const fdef = SK.BATTLE_TYPES[ftype] || SK.BATTLE_TYPES.plain;
      const fieldT = m.fieldTroops || 2400;
      const tsNow = s.cities[m.target];
      const stayed = Math.max(0, Math.round((tsNow ? tsNow.troops : 0) || 0) - fieldT);
      SK.modal({
        kicker: `행군 ${Math.max(1, m.total || 1)}개월 · ${SK.CITY[m.origin].name} → ${tc.name}${waitTag}`,
        title: `길목 요격전 — ${fdef.name}`,
        body: `<div class="march-event">
            <div class="me-flag" style="background:${f.color}">${SK.markOf(f)}</div>
            <p><b>${josa(tc.name, 'euro')}</b> 가는 길목에 적군이 진을 쳤습니다. 성으로 들이대기 전에 길에서 먼저 맞붙습니다. <b>${fdef.desc}</b></p>
            <div class="me-nums"><span>우리 병력 <b>${fmt(troops)}</b></span><span>길목의 적 <b>${fmt(fieldT)}</b></span><span>성안 잔류 <b>${fmt(stayed)}</b></span></div>
            <p class="me-note">${fdef.skill || ''} 이기면 길목의 적만큼 수비병이 줄어든 채 <b>같은 달 바로 공성전</b>으로 이어집니다. 지면 남은 병력으로 회군합니다.</p>
            ${originNote}
          </div>`,
        actions: [{ label: '길목에서 맞아친다', primary: true, onClick: () => {
          s.pendingMarch = null;
          marchQueueDrop(s, m.id);
          SK.save();
          SK.startBattle({ origin: m.origin, targetId: m.target, type: ftype, units: m.units,
            intercept: { marchId: m.id, name: `${tc.name} 길목`, troops: fieldT,
              faction: tsNow ? tsNow.owner : null, field: { cityId: m.target, troops: fieldT } } });
        } }],
        dismissible: false,
      });
      return;
    }
    if (s.pendingMarch.kind === 'intercept') {
      /* v5.15 — 옛 저장의 ambush 요격전은 밀림전으로 이어진다 */
      let itype = m.interceptType || 'plain';
      if (itype === 'ambush') itype = 'forest';
      const idef = SK.BATTLE_TYPES[itype] || SK.BATTLE_TYPES.plain;
      const raiders = m.raiders || 2400;
      SK.modal({
        kicker: `행군 ${m.total - m.left}/${m.total}개월 · ${SK.CITY[m.origin].name} → ${tc.name}${waitTag}`,
        title: `도중 요격 — ${idef.name}`,
        body: `<div class="march-event">
            <div class="me-flag" style="background:${f.color}">${SK.markOf(f)}</div>
            <p>${f.name}의 요격대가 길을 막았습니다. <b>${idef.desc}</b></p>
            <div class="me-nums"><span>우리 병력 <b>${fmt(troops)}</b></span><span>적 요격대 <b>${fmt(raiders)}</b></span></div>
            <p class="me-note">${idef.skill || ''} 승리하면 행군을 이어가고, 패하면 남은 병력으로 본성으로 돌아갑니다.</p>
            ${originNote}
          </div>`,
        actions: [{ label: '싸운다', primary: true, onClick: () => {
          s.pendingMarch = null;
          marchQueueDrop(s, m.id);
          SK.save();
          SK.startBattle({ origin: m.origin, targetId: m.target, type: itype, units: m.units,
            intercept: { marchId: m.id, name: `${tc.name} 가는 길`, troops: raiders,
              faction: s.cities[m.target] ? s.cities[m.target].owner : null } });
        } }],
        dismissible: false,
      });
    } else {
      const supCands = SK.aiSupportCandidates ? SK.aiSupportCandidates(m.target) : [];
      const fc = enemyFieldForecast(m.target, supCands);
      /* v5.32 — 중도 야영·강행군의 결과를 도착 창에 한 줄로 남긴다 */
      const campNote = m.camp === 'rest'
        ? `<p class="me-support">야영 · 보급 — 군량을 나눠 쉬었습니다. 아군 사기 +12로 전장에 들어갑니다</p>`
        : (m.surprise ? `<p class="me-support">강행군 기습 — 적이 미처 진을 치지 못했습니다 (적 사기 −8)</p>` : '');
      const fieldNote = m.clashSeen
        ? `<p class="me-support">길목 맞공격에서 이겼습니다 — 적 침공은 꺾였고, 남은 수비병으로 성을 칩니다</p>`
        : (m.fieldSeen
          ? `<p class="me-support">길목 요격전에서 이겼습니다 — 길목의 적은 이미 꺾였고, 남은 수비병으로 성을 지킵니다</p>`
          : '');
      SK.modal({
        kicker: `행군 ${m.total}/${m.total}개월${m.surprise ? ' · 강행군 한 달 당김' : ''}${waitTag}`,
        title: `${tc.name} 성 앞 도착`,
        body: `<div class="march-event">
            <div class="me-flag" style="background:${f.color}">${SK.markOf(f)}</div>
            <p>${m.total === 1 ? '하룻길을 달려' : `${m.total}개월 행군 끝에`} <b>${tc.name}</b> 성 아래에 닿았습니다.</p>
            <div class="me-nums"><span>도착 병력 <b>${fmt(troops)}</b></span><span>적 수비병 <b>${fmt(ts.troops)}</b></span>${fc ? `<span>전장 적 총병력 <b>${fmt(fc.total)}</b> (${fc.count}부대)</span>` : ''}</div>
            <p class="me-note">${SK.BATTLE_TYPES[m.type].name} — ${SK.BATTLE_TYPES[m.type].desc}</p>
            ${campNote}
            ${fieldNote}
            ${originNote}
            ${supCands.length ? `<p class="me-support">⚠ 인접 ${supCands.map((x) => x.name).join(' · ')}의 원군이 성으로 들어가고 있습니다 — 적 지원군이 합류할 수 있습니다</p>` : ''}
          </div>`,
        actions: [{ label: `${SK.BATTLE_TYPES[m.type].name} 시작`, primary: true, onClick: () => {
          s.pendingMarch = null;
          s.marches = (s.marches || []).filter((x) => x.id !== m.id);
          marchQueueDrop(s, m.id);
          /* v5.10 — 인접 적 성 지원군 합류 판정 (병력은 원 성에서 빠진다) */
          const aiSupport = SK.rollAiSupport ? SK.rollAiSupport(m.target) : [];
          SK.save();
          SK.startBattle({ origin: m.origin, targetId: m.target, type: m.type, units: m.units, marchId: m.id, aiSupport, surprise: !!m.surprise });
        } }],
        dismissible: false,
      });
    }
  }
  SK.openPendingMarch = openPendingMarch;

  /* ══════════════════════════════════════════════════════════════
     v5.66 — 성하 야전 승리 뒤 같은 달 공성전으로 이어 준다.
     (battle.js `interceptVictory` 가 적 수비병을 깎은 뒤 이 함수를 부른다)
     행군대는 남아 있으니 도착 사건(arrive)을 다시 큐에 올려 도착 창을 연다.
     ══════════════════════════════════════════════════════════════ */
  SK.afterFieldBattle = function (marchId, kind) {
    const s = SK.state;
    const m = marchId ? (s && (s.marches || []).find((x) => x.id === marchId)) : null;
    if (!s || !m) { if (SK.showMap) SK.showMap(); return false; }
    if (kind === 'clash') {
      /* v5.80 — 길목 요격 승리: 아직 가는 길이면 행군을 이어가고, 도착한 달이면 바로 공성전 */
      m.clashSeen = true;
      m.fieldSeen = true;
      m.fieldDone = true;
      s.pendingMarch = null;
      if ((m.left || 0) <= 0) marchQueuePush(s, 'arrive', m.id);
      SK.save();
      if (SK.showMap) SK.showMap();
      if ((m.left || 0) > 0) return true;
      setTimeout(() => {
        if (SK.promoteMarchQueue) SK.promoteMarchQueue(s);
        if (s.pendingMarch && SK.openPendingMarch) SK.openPendingMarch();
      }, 380);
      return true;
    }
    m.left = 0;
    m.fieldSeen = true;
    m.fieldDone = true;
    s.pendingMarch = null;
    marchQueuePush(s, 'arrive', m.id);
    SK.save();
    if (SK.showMap) SK.showMap();
    setTimeout(() => {
      if (SK.promoteMarchQueue) SK.promoteMarchQueue(s);
      if (s.pendingMarch && SK.openPendingMarch) SK.openPendingMarch();
    }, 380);
    return true;
  };

  /* ══════════════════════════════════════════════════════════════
     v6.8a — 성하 야전 승리 뒤 '이번 달 물러난다(회군)'.
     · 성은 못 빼앗지만 살아 돌아온 병력은 출발 성으로 그대로 돌아간다
     · 적 수비병은 야전에서 줄어든 상태로 그대로 남는다 (다음 달 다시 치면 유리)
     · 달·턴은 건드리지 않는다 — 다음 달을 눌러 평소처럼 월정산으로 이어진다
     ══════════════════════════════════════════════════════════════ */
  SK.fieldRetreat = function (marchId) {
    const s = SK.state;
    const m = marchId ? ((s && s.marches) || []).find((x) => x.id === marchId) : null;
    if (!s) { if (SK.showMap) SK.showMap(); return false; }
    const origin = m ? m.origin : null;
    const st0 = origin && s.cities ? s.cities[origin] : null;
    const home = (st0 && st0.owner === PF()) ? origin : fieldHome(origin);
    const hs = (home && s.cities) ? s.cities[home] : null;
    let back = 0;
    const units = m ? (m.units || []) : [];
    units.forEach((u) => { back += Math.max(0, Math.round(Number(u.troops) || 0)); });
    units.forEach((u) => {
      if (!u || u.kind !== 'hero' || !u.uid) return;
      const h = (s.heroes || []).find((x) => x.uid === u.uid);
      if (!h) return;
      h.marchId = null; h.actedThisMonth = true;
      if (hs) h.city = home;
    });
    if (hs && back > 0) hs.troops = clamp(Math.round((hs.troops || 0) + back), 0, cityCap(hs));
    if (m) {
      s.marches = (s.marches || []).filter((x) => x.id !== m.id);
      marchQueueDrop(s, m.id);
    }
    if (s.pendingMarch && (!m || s.pendingMarch.marchId === m.id)) s.pendingMarch = null;
    if (hs) s.purseCity = home;
    SK.save();
    if (SK.refreshHud) { try { SK.refreshHud(); } catch (e) { /* ignore */ } }
    if (SK.showMap) SK.showMap();
    SK.toast(hs ? `회군 — ${SK.CITY[home] ? SK.CITY[home].name : '본성'}으로 돌아왔습니다 · 병력 ${fmt(back)} 보존` : '회군했습니다');
    setTimeout(() => { if (SK.chainPendingEvents) SK.chainPendingEvents(); }, 420);
    return true;
  };

  function deployQuote(pool, picked, s) {
    const lead = (picked || []).map((uid) => s.heroes.find((h) => h.uid === uid)).find((h) => h && SK.quoteOf(h.name, 'deploy'))
      || (pool || []).find((h) => SK.quoteOf(h.name, 'deploy'));
    const lordName = SK.factionInfo(PF()).lord || '조조';
    const leadHero = lead || null;
    const q = lead ? SK.quoteOf(lead.name, 'deploy') : (SK.quoteOf(lordName, 'deploy') || SK.quoteOf('조조', 'deploy'));
    if (!q) return '';
    /* v6.4b — 군주 대사인데 이름표가 늘 '조조'로 박혔던 것을 실제 화자로 고친다 */
    const who = leadHero ? leadHero.name : lordName;
    return `<p class="deploy-quote">“${q}” — ${who}</p>`;
  }
  SK.deployQuote = deployQuote;

  function heroPickRow(h, on, cost) {
    /* v5.7 — 소속 성·현재 상태 배지 (업무 중인 장수를 실수로 빼지 않게)
       v5.75 — 선택 상태를 한눈에: 고른 장수만 ✓·병력칸 활성, 나머지는 ○·흐림
       v5.80 — 이번 달에 이미 행동한 장수(내정·주점·출전)는 출진 목록에서 고를 수 없다 */
    const duty = dutyOf(h, h.city);
    const loy = loyalOf(h);
    const locked = !!h.actedThisMonth;
    const busy = !locked && duty !== '대기' && duty !== '이번 달 완료';
    const dutyTxt = locked ? '이번 달 행동 완료' : duty;
    return `<div class="hero-pick ${locked ? 'locked' : (on ? 'on' : 'off')} ${busy ? 'busy' : ''}" data-uid="${h.uid}" data-on="0" data-locked="${locked ? '1' : '0'}" aria-pressed="false"${locked ? ' aria-disabled="true"' : ''}>
      <img class="${SK.tcls(h)}" src="${SK.ptSrc(h.portrait)}" alt="">
      <div class="hp-main"><b>${h.name}</b><span>${SK.classTitle(h.cls, h.lv)} · Lv.${h.lv}</span>
        <em class="hp-badges"><i class="hp-city">${(CITY[h.city] || {}).name || '-'}</i><i class="hp-duty ${locked || duty !== '대기' ? 'hp-duty-busy' : 'hp-duty-wait'}" title="${busy ? '시설 배속 중 — 이번 달 미행동이면 출진할 수 있고, 출진하면 배속만 자동으로 풀립니다' : ''}">${dutyTxt}</i>${loy < 40 ? `<i class="hp-loyal-low">충성 ${loy}</i>` : ''}</em></div>
      <div class="hp-stats"><span>무 ${h.wu}</span><span>지 ${h.ji}</span><span>통 ${h.tong}</span></div>
      <div class="hp-step"><button data-d="-1" aria-label="줄이기" ${on && !locked ? '' : 'disabled'}>−</button><button class="hp-count" type="button" title="직접 입력" ${on && !locked ? '' : 'disabled'}>${fmt(cost)}</button><button data-d="1" aria-label="늘리기" ${on && !locked ? '' : 'disabled'}>＋</button></div>
      <span class="hp-check" aria-hidden="true">${locked ? '–' : (on ? '✓' : '○')}</span>
    </div>`;
  }

  /* ══════════════════════════════════════════════════════════════
     v5.7 — 세계제패형 AI
     · AI 세력도 달마다 병력 우위가 서면 이웃 중립·약소 세력을 실제로 점령한다
     · 첫 4개월은 플레이어를 치지 않는다. 그 뒤에도 하루아침에 치지 않고
       한 달 전에 첩보로 경고하고, 그다음 달에 수성전이 벌어진다
     ══════════════════════════════════════════════════════════════ */
  const AI_GRACE_TURNS = 4;       // 1~4월은 플레이어 적응 보호
  const AI_CITY_RESERVE = 900;    // 성을 비우지 않을 최소 병력

  /* v5.93 — 요새 거점은 성벽이 두 배로 버틴다 (cs.wallMul = 2 · 일반 성 1) */
  function cityPower(cs) { return (cs.troops || 0) + (cs.def || 0) * 6 * (cs.wallMul || 1) + 300; }
  SK.cityPower = cityPower;

  function syncFactionCities(s) {
    if (!s || !s.factions) return;
    Object.keys(s.factions).forEach((k) => {
      const f = s.factions[k];
      if (!f) return;
      f.cities = SK.CITY_LIST.filter((c) => s.cities[c.id] && s.cities[c.id].owner === k).map((c) => c.id);
    });
  }
  SK.syncFactionCities = syncFactionCities;

  /* ══════════════════════════════════════════════════════════════
     v5.28 — 성을 모두 잃은 세력을 명부에서 지운다.
     예전에는 플레이어가 마지막 성을 함락했을 때만 멸망 처리가 되어,
     AI끼리 성을 빼앗아 0성이 된 세력이 외교 명부·몸값 제안에 유령으로 남았다.
     ══════════════════════════════════════════════════════════════ */
  function pruneLandlessFactions(s) {
    s = s || SK.state;
    const gone = [];
    if (!s || !s.factions) return gone;
    Object.keys(s.factions).forEach((fid) => {
      if (fid === 'neutral' || fid === s.playerFaction) return;
      const owns = SK.CITY_LIST.some((c) => s.cities[c.id] && s.cities[c.id].owner === fid);
      if (owns) return;
      const f = s.factions[fid] || {};
      gone.push(f.name || SK.factionName(fid));
      /* v6.14a — 누가 마지막 거점을 가져갔는지 속보에 적기 위해 점령 기록을 꺼낸다 */
      const cap = (s.lastCaptureBy || {})[fid] || null;
      if (cap) delete s.lastCaptureBy[fid];
      /* v5.78 — 멸망 속보를 띄우려고 세력의 깃발·색·군주를 지우기 전에 적어 둔다 */
      s.fallQueue = s.fallQueue || [];
      s.fallQueue.push({
        id: fid,
        name: f.name || SK.factionName(fid),
        lord: SK.normName ? SK.normName(f.lord || '') : (f.lord || ''),
        mark: f.mark || SK.FACTION_MARK[fid] || String(f.name || '').replace(/군$/, '').charAt(0),
        color: f.color || SK.FACTION_COLOR[fid] || '#8b8677',
        /* v6.14a — 멸망을 일으킨 점령 세력과 빼앗긴 성 (특수 멸망이면 빈 값 → 기존 문구) */
        by: (cap && cap.by) ? cap.by : '',
        byName: (cap && cap.by) ? SK.factionName(cap.by) : '',
        cityName: (cap && cap.cityId && SK.CITY[cap.cityId]) ? SK.CITY[cap.cityId].name : '',
      });
      /* v5.78 — 나라를 잃은 군주는 재야가 될 수 있다 (주점 필터에서 빼 준다) */
      const exLord = SK.normName ? SK.normName(f.lord || '') : (f.lord || '');
      if (exLord) {
        s.exLords = s.exLords || [];
        if (s.exLords.indexOf(exLord) < 0) s.exLords.push(exLord);
      }     
      delete s.factions[fid];
      if (s.truce) delete s.truce[fid];
      if (s.pacts) delete s.pacts[fid];
      /* 몸값·교환 제안이 유령 세력 이름으로 남지 않게 */
      if (s.prisoners) s.prisoners.forEach((pr) => {
        if (pr.by !== fid) return;
        pr.by = '';
        pr.orphan = true;
        pr.offer = null;
      });
      /* 그 세력이 사로잡고 있던 아군 장수는 풀려나 내 성으로 돌아온다 */
      if (s.captured && s.captured.length) {
        const home = (s.playerCapital && s.cities[s.playerCapital] && s.cities[s.playerCapital].owner === s.playerFaction)
          ? s.playerCapital
          : (SK.CITY_LIST.find((c) => s.cities[c.id] && s.cities[c.id].owner === s.playerFaction) || {}).id || null;
        s.captured = s.captured.filter((cap) => {
          if (cap.by !== fid) return true;
          const h = (s.heroes || []).find((x) => x.uid === cap.uid);
          if (h && home) {
            h.captured = false;
            h.marchId = null;
            h.city = home;
            h.hp = Math.max(1, Math.round(SK.maxHpOf(h.cls, h.lv) * 0.4));
          }
          return false;
        });
      }
    });
    if (gone.length) syncFactionCities(s);
    /* v5.29 — 아군 포로(s.captured) 잔여 기록 정리.
       이미 풀려났거나 더 이상 존재하지 않는 장수의 기록, 세력이 사라졌는데 남은 기록을 지우고,
       기록 없이 captured 표시만 남은 장수는 성으로 되돌린다. */
    if (s.captured && s.captured.length) {
      s.captured = s.captured.filter((cap) => {
        if (!cap || !cap.uid) return false;
        const h = (s.heroes || []).find((x) => x.uid === cap.uid);
        if (!h || !h.captured) return false;
        const by = cap.by || '';
        if (by && by !== 'neutral' && !s.factions[by]) return false;   // 사라진 세력
        return true;
      });
    }
    (s.heroes || []).forEach((h) => {
      if (!h.captured) return;
      if ((s.captured || []).some((c) => c.uid === h.uid)) return;
      /* 기록 없는 captured 표식 — 풀려난 것으로 보고 성으로 돌린다 */
      h.captured = false;
      if (!h.city || !s.cities[h.city] || s.cities[h.city].owner !== s.playerFaction) {
        const home = (s.playerCapital && s.cities[s.playerCapital] && s.cities[s.playerCapital].owner === s.playerFaction)
          ? s.playerCapital
          : (SK.CITY_LIST.find((c) => s.cities[c.id] && s.cities[c.id].owner === s.playerFaction) || {}).id || null;
        if (home) h.city = home;
      }
    });
    return gone;
  }
  SK.pruneLandlessFactions = pruneLandlessFactions;

  /* ══════════════════════════════════════════════════════════════
     v5.78 — 세력 멸망 코믹 속보 배너 + 포로를 재야로 풀어 주기
     · 멸망한 세력은 pruneLandlessFactions 가 s.fallQueue 에
       { id, name, lord, mark, color } 를 적어 둔다 (세력을 지우기 전에).
     · 달이 바뀌면 advanceMonth 가 월정산 창보다 먼저 큐를 비우며 배너를 띄운다.
     · 플레이어 공성으로 멸망하면 승전 창에서 [포로 N명 처리하러 가기 →] 로 잇는다.
     ══════════════════════════════════════════════════════════════ */
  function fallQueueOf(s) {
    s = s || SK.state;
    if (!s) return [];
    s.fallQueue = s.fallQueue || [];
    return s.fallQueue;
  }
  /* 큐를 비우며 꺼낸다 — skipId 세력은 다른 창에서 이미 띄웠을 때 뺀다 */
  SK.takeFallQueue = function (s, skipId) {
    s = s || SK.state;
    const q = fallQueueOf(s).slice();
    s.fallQueue = [];
    return q.filter((x) => x && x.id && x.id !== skipId);
  };

  /* v5.78 — 등용에 실패하거나 석방한 포로는 어느 성에도 속하지 않은 재야가 되어
     주점에 다시 앉는다 (군주도 포함 — 나라를 잃었으니 더는 군주가 아니다). */
  function wildRelease(g, cityId) {
    const s = SK.state;
    if (!s || !g) return null;
    const gid = g.id;
    const nm = SK.normName ? SK.normName(g.name) : g.name;
    /* 성 명부에서는 빠진다 (수비대로 다시 나오지 않게) */
    SK.CITY_LIST.forEach((c) => {
      const cs = s.cities && s.cities[c.id];
      if (!cs || !Array.isArray(cs.genIds)) return;
      if (cs.genIds.indexOf(gid) >= 0) cs.genIds = cs.genIds.filter((x) => x !== gid);
    });
    /* 이미 어느 성 주점에 앉아 있으면 그대로 둔다 */
    const already = SK.CITY_LIST.find((c) => {
      const cs = s.cities && s.cities[c.id];
      return cs && Array.isArray(cs.talents) && cs.talents.indexOf(gid) >= 0;
    });
    if (already) return already.id;
    /* 함락한 성·가장 가까운 내 성·수도 순서로 자리를 잡는다 */
    const owned = SK.CITY_LIST.filter((c) => s.cities[c.id] && s.cities[c.id].owner === s.playerFaction);
    let host = (cityId && s.cities[cityId]) ? cityId : null;
    if (!host || (s.cities[host] && s.cities[host].owner !== s.playerFaction)) {
      const home = s.playerCapital && s.cities[s.playerCapital] && s.cities[s.playerCapital].owner === s.playerFaction
        ? s.playerCapital : (owned[0] || {}).id;
      host = home || cityId || null;
    }
    const cs = host ? s.cities[host] : null;
    if (!cs) return null;
    cs.talents = cs.talents || [];
    cs.talents.push(gid);
    /* 옛 군주는 주점 필터(SK.isLordOnly)에서 빼 둔다 */
    if (nm) {
      s.exLords = s.exLords || [];
      if (SK.isLordOnly(g, null) && s.exLords.indexOf(nm) < 0) s.exLords.push(nm);
    }
    return host;
  }
  SK.wildRelease = wildRelease;

  /* v6.14a — 성을 빼앗을 때마다 '누가 가져갔는지'를 적어 둔다.
     멸망 속보(세력 멸망)에서 “누구에게 최후의 거점을 빼았겼는지”를 보여 주기 위한 기록이다.
     점령 경로(플레이어 공성·AI 습격·야전 함락·항복·보스 침공·군단 출진)가 모두 이 함수를 부른다. */
  function noteCapture(cityId, prevOwner, byFaction) {
    const s = SK.state;
    if (!s || !cityId || !prevOwner) return null;
    if (prevOwner === 'neutral' || prevOwner === byFaction) return null;
    s.lastCaptureBy = s.lastCaptureBy || {};
    s.lastCaptureBy[prevOwner] = { by: byFaction || '', cityId: cityId, turn: s.turn || 0 };
    return s.lastCaptureBy[prevOwner];
  }
  SK.noteCapture = noteCapture;

  function fallShortName(item) {
    const nm = String((item && item.name) || (SK.FACTIONS[(item || {}).id] || {}).name || '적군');
    return nm.replace(/군$/, '') || '적군';
  }

  function showFallBanner(item, onNext) {
    const it = item || {};
    const s = SK.state || {};
    const short = fallShortName(it);
    const army = /군$/.test(short) ? short : `${short}군`;
    const base = SK.FACTIONS[it.id] || {};
    const lord = it.lord || base.lord || '';
    const lordG = lord ? SK.GEN_BY_NAME[lord] : null;
    const color = it.color || SK.FACTION_COLOR[it.id] || base.color || '#b91c1c';
    const mark = it.mark || base.mark || SK.FACTION_MARK[it.id] || short.charAt(0);
    const quote = SK.fallLineOf(it.id, short, lord);
    const list = (it.prisoners || []).filter(Boolean);
    const n = list.length;
    const byPlayer = !!it.byPlayer;
    const cityName = it.cityName || '';
    const byName = it.byName || '';
    const byIsMe = !!it.by && it.by === s.playerFaction;
    const factionsLeft = Object.keys(s.factions || {}).filter((k) => k !== 'neutral').length;
    const face = lordG
      ? `<img class="fb-face-img" src="${SK.ptSrc(SK.genPortrait(lordG))}" alt="${lord}">`
      : `<span class="fb-face-fallback">${String(lord || short).charAt(0)}</span>`;
    const box = byPlayer
      ? `<div class="fb-prison-box"><b>⚔️ 마지막 성 함락!</b> 군주 <b>${lord || army + ' 군주'}</b> 포함 적장 <b>${n}명</b>이 포로 명단에 올랐습니다.</div>`
      /* v6.14a — 누가 멸망시켰는지(점령 세력·빼앗긴 성)를 밝힌다. 기록이 없는 특수 멸망만 기존 문구. */
      : (byName
        ? `<div class="fb-prison-box quiet"><b>🏴 ${army} 멸망</b> — <b>${byIsMe ? '내 군' : byName}</b>에게 최후의 거점${cityName ? `(<b>${cityName}</b>)` : ''}을 빼앗겼습니다. 남은 세력 ${factionsLeft}곳</div>`
        : `<div class="fb-prison-box quiet"><b>🏴 ${army}이 최후의 거점을 잃었습니다.</b> 남은 세력 ${factionsLeft}곳${cityName ? ` · 마지막 성 ${cityName}` : ''}</div>`);
    const m = SK.modal({
      kicker: '🚨 세력 멸망 속보',
      title: '',
      wide: true,
      dismissible: false,
      body: `<div class="fb-card">
        <div class="fb-top">
          <span class="fb-breaking">🚨 긴급 전황</span>
          <span class="fb-when">${SK.dateLabel ? SK.dateLabel(s.eraYear || (195 + (s.year || 0)), s.month || 0) : '전황'}</span>
        </div>
        <div class="fb-title">
          <span class="fb-flag" style="background:${color}">${mark}</span>
          <b class="fb-name">${army} 멸망!</b>
          <span class="fb-stamp">亡</span>
        </div>
        <div class="fb-stage">
          <div class="fb-face">${face}<span class="fb-sweat">💦</span><span class="fb-tear l">💧</span><span class="fb-tear r">💧</span></div>
          <div class="fb-meta">
            <em class="fb-role">${short} 군주</em>
            <b>${lord || '군주'}</b>
            <span>최후의 성 함락 · 세력 와해</span>
          </div>
        </div>
        <div class="fb-bubble"><p>${quote}</p></div>
        ${box}
      </div>`,
      actions: [{
        label: byPlayer && n ? `포로 ${n}명 처리하러 가기 →` : '확인',
        primary: true,
        onClick: () => { setTimeout(() => { if (typeof onNext === 'function') onNext(); }, 280); },
      }],
    });
    SK.sfx.play('drum');
    void m;
  }
  SK.showFallBanner = showFallBanner;

  /* 여러 세력이 한 달에 무너졌으면 하나씩 차례로 띄우고 마지막에 done() */
  SK.showFallBanners = function (list, done) {
    const arr = (list || []).slice();
    const next = () => {
      if (!arr.length) { if (typeof done === 'function') done(); return; }
      showFallBanner(arr.shift(), next);
    };
    next();
  };

  function nearestOwnedCity(s, id) {
    const a = CITY[id];
    if (!a) return null;
    let best = null;
    SK.CITY_LIST.forEach((c) => {
      if (c.id === id || !s.cities[c.id] || s.cities[c.id].owner !== PF()) return;
      const d = Math.hypot((a.u - c.u) * 2000, (a.v - c.v) * 1333);
      if (!best || d < best.d) best = { id: c.id, d };
    });
    return best ? best.id : null;
  }
  SK.nearestOwnedCity = nearestOwnedCity;

  /* 성을 잃을 때 — 병력·장수를 가까운 내 성으로 물리고 소유를 넘긴다 */
  function loseCity(id, faction, opts) {
    const s = SK.state;
    const ts = s.cities[id];
    if (!ts) return { refuge: null, moved: 0 };
    const o = opts || {};
    const lostTo = ts.owner;                       // v6.14a — 빼앗기는 쪽(멸망 속보용)
    if (SK.noteCapture) SK.noteCapture(id, lostTo, faction);
    const refuge = nearestOwnedCity(s, id);
    const gens = cityGens(id);
    const survivors = Math.max(0, Math.round(o.troops || 0));
    let moved = 0;
    if (refuge) {
      const dst = s.cities[refuge];
      const room = Math.max(0, cityCap(dst) - (dst.troops || 0));
      moved = Math.min(survivors, room);
      dst.troops = (dst.troops || 0) + moved;
      gens.forEach((h) => { h.city = refuge; h.marchId = null; });
      (ts.slots || []).forEach((sl) => { sl.uid = null; });
      ts.trainCrew = [];
    }
    ts.owner = faction;
    ts.troops = Math.max(600, Math.round(o.garrison || 800));    ts.def = Math.max(25, Math.round((ts.def || 50) * 0.7));
    ts.loyalty = 40;
    ts.governor = null;
    ts.advisor = null;
    ts.auto = true;
    ts.bandit = false;
    ts.policy = 'balanced';
    ts.genIds = o.genIds || [];
    if (s.playerCapital === id) s.playerCapital = refuge || null;
    /* v6.14e — 잃은 성은 군단 관할에서 즉시 뺀다.
       예전에는 다음 달 runCorpsTurn 까지 cityIds 에 남아, 그 사이 지도 표시·잠금·
       군단 내정 판정이 남의 성을 내 성처럼 보았다(사용자 제보). */
    if (Array.isArray(s.corps)) {
      s.corps.forEach((cp) => {
        if (!cp || !Array.isArray(cp.cityIds)) return;
        const k = cp.cityIds.indexOf(id);
        if (k >= 0) cp.cityIds.splice(k, 1);
      });
    }
    syncFactionCities(s);
    SK.save();
    return { refuge, moved };
  }
  SK.loseCity = loseCity;

  /* ══════════════════════════════════════════════════════════════
     v5.72 — AI ↔ AI 동맹 · 휴전 (s.aiPacts)
     · 플레이어와 맺는 휴전(s.truce)·동맹(s.pacts)과는 별개로, AI 세력끼리도
       맞닿은 이웃과 손을 잡는다. 전력 격차가 크면 휴전, 비슷하면 동맹.
     · 조약이 살아 있는 동안은 서로를 치지 않는다 (aiAttackPlan 후보에서 제외).
     · 체결·만료·파기는 그 달 '천하 소식'에 남는다.
     · 저장 형식: s.aiPacts = { "a|b": { type:'ally'|'truce', until: 턴 } } (키는 id 정렬)
     ══════════════════════════════════════════════════════════════ */
  const AI_PACT_MAX = 2;          // 한 세력이 동시에 맺을 수 있는 조약 수
  function aiPactKey(a, b) { return a < b ? a + '|' + b : b + '|' + a; }
  function aiPactOf(s, a, b) {
    if (!s || !a || !b || a === b) return null;
    return (s.aiPacts || {})[aiPactKey(a, b)] || null;
  }
  function aiPactLive(s, a, b) {
    s = s || SK.state;
    const p = aiPactOf(s, a, b);
    return !!p && p.until > ((s && s.turn) || 0);
  }
  SK.aiPactOf = aiPactOf;
  SK.aiPactLive = aiPactLive;
  function aiPactCount(s, fid) {
    let n = 0;
    Object.keys(s.aiPacts || {}).forEach((k) => {
      const pair = k.split('|');
      if (pair[0] === fid || pair[1] === fid) n += 1;
    });
    return n;
  }
  function aiFactionPower(s, fid) {
    let p = 0;
    SK.CITY_LIST.forEach((c) => {
      const cs = s.cities[c.id];
      if (cs && cs.owner === fid) p += cityPower(cs);
    });
    return p;
  }
  function aiOwnsCity(s, fid) {
    return SK.CITY_LIST.some((c) => s.cities[c.id] && s.cities[c.id].owner === fid);
  }
  /* 달마다 한 번 — 만료·소멸·파기를 정리하고 새 조약을 맺는다. 소식은 news 배열에 쌓는다 */
  function updateAiPacts(s, news) {
    s = s || SK.state;
    if (!s) return;
    s.aiPacts = s.aiPacts || {};
    const push = (kind, text) => { if (news) news.push({ kind, text }); };
    const now = s.turn || 0;
    /* 1) 만료 · 성을 다 잃은 세력 · 이따금 파기 */
    Object.keys(s.aiPacts).forEach((k) => {
      const pair = k.split('|');
      const A = SK.factionName(pair[0]), B = SK.factionName(pair[1]);
      const p = s.aiPacts[k];
      if (!p || !aiOwnsCity(s, pair[0]) || !aiOwnsCity(s, pair[1])) { delete s.aiPacts[k]; return; }
      if (p.until <= now) {
        delete s.aiPacts[k];
        push(p.type === 'ally' ? 'pactEnd' : 'pactEnd',
          p.type === 'ally' ? `${SK.josa(A, 'gwa')} ${B}의 동맹 기간이 끝났습니다` : `${SK.josa(A, 'gwa')} ${B}의 휴전이 끝났습니다`);
        return;
      }
      if (p.type === 'ally' && Math.random() < 0.04) {
        delete s.aiPacts[k];
        push('pactEnd', `${SK.josa(A, 'i')} ${SK.josa(B, 'gwa')}의 동맹을 깨고 등을 돌렸습니다`);
      }
    });
    /* 2) 체결 — 서로 맞닿은 AI 세력끼리, 소국일수록 적극적 */
    const me = PF();
    /* v6.21 — 봉인 중인 보스 세력은 외교를 걸지 않는다 (봉인 해제 뒤에는 평소대로) */
    const dormantFid = sealedBossDormant(s);
    const ai = Object.keys(s.factions || {}).filter((fid) => fid !== 'neutral' && fid !== me && fid !== dormantFid && aiOwnsCity(s, fid));
    if (ai.length < 2) return;
    const pw = {};
    ai.forEach((fid) => { pw[fid] = aiFactionPower(s, fid) || 1; });
    const sorted = ai.map((fid) => pw[fid]).sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)] || 0;
    const neighboursOf = (fid) => {
      const out = new Set();
      SK.CITY_LIST.forEach((c) => {
        const cs = s.cities[c.id];
        if (!cs || cs.owner !== fid) return;
        SK.allNeighbors(c.id).forEach((nid) => {
          const ns = s.cities[nid];
          const o = ns && ns.owner;
          if (o && o !== fid && o !== 'neutral' && o !== me) out.add(o);
        });
      });
      return out;
    };
    ai.forEach((a) => {
      neighboursOf(a).forEach((b) => {
        if (!ai.includes(b) || a >= b) return;                 // 쌍당 한 번만 판정
        if (s.aiPacts[aiPactKey(a, b)]) return;
        if (aiPactCount(s, a) >= AI_PACT_MAX || aiPactCount(s, b) >= AI_PACT_MAX) return;
        const weak = pw[a] < median || pw[b] < median;          // 약소국은 더 적극적으로 손을 잡는다
        if (Math.random() >= (weak ? 0.12 : 0.05)) return;
        const hi = Math.max(pw[a], pw[b]), lo = Math.min(pw[a], pw[b]);
        const type = (hi / lo) > 1.6 ? 'truce' : 'ally';        // 격차가 크면 휴전, 비슷하면 동맹
        const months = type === 'ally' ? 12 + Math.floor(Math.random() * 13) : 6 + Math.floor(Math.random() * 7);
        s.aiPacts[aiPactKey(a, b)] = { type, until: now + months };
        const A = SK.factionName(a), B = SK.factionName(b);
        push('pact', type === 'ally' ? `${SK.josa(A, 'gwa')} ${SK.josa(B, 'i')} 동맹을 맺었습니다` : `${SK.josa(A, 'gwa')} ${SK.josa(B, 'i')} 휴전했습니다`);
      });
    });
  }
  SK.updateAiPacts = updateAiPacts;
  /* 세력일람·디버그에서 보는 지금 살아 있는 AI 조약 목록 */
  SK.listAiPacts = function (s) {
    s = s || SK.state;
    if (!s) return [];
    const now = s.turn || 0;
    return Object.keys(s.aiPacts || {}).map((k) => {
      const pair = k.split('|'), p = s.aiPacts[k] || {};
      return {
        a: pair[0], b: pair[1], type: p.type, until: p.until, left: Math.max(0, (p.until || 0) - now),
        text: `${SK.factionName(pair[0])}·${SK.factionName(pair[1])} ${p.type === 'ally' ? '동맹' : '휴전'} (~${p.until}월)`,
      };
    });
  };

  /* AI 세력 하나가 노릴 만한 이웃 성 (플레이어 성은 제외 — 따로 경고·침공) */
  function aiAttackPlan(s, fid) {
    const owned = SK.CITY_LIST.filter((c) => s.cities[c.id].owner === fid);
    /* 세력별 성 수 — 상대의 마지막 성을 노리면 그 세력이 지도에서 사라진다 */
    const countBy = {};
    SK.CITY_LIST.forEach((c) => { const st = s.cities[c.id]; countBy[st.owner] = (countBy[st.owner] || 0) + 1; });
    /* v5.66 — 중후반 교전 조건: 12개월까지 1.45배 그대로, 60개월에는 1.15배까지 낮춰
       대국이 약소 세력을 실제로 삼키게 한다. 재야 선호는 초반에만 두고,
       중후반에는 세력 성(이미 자란 땅)을 치는 쪽에 가산점을 준다. */
    const late = aiAggroPhase(s);
    /* 성을 많이 가진 대국은 이웃을 더 세게 압박한다 (군세를 모아 치는 셈) */
    const fsize = clamp((owned.length - 2) / 10, 0, 1);
    /* 초반(late=0)에는 예전과 똑같은 1.45배 — 대국 압박도 중후반에만 붙는다 */
    const needRatio = 1.45 - 0.30 * late - 0.15 * fsize * late;
    /* v5.90 — 성 1~2곳뿐인 소국(특히 한국 세력)은 재야·약한 이웃을 노릴 때 문턱을 1.20까지 낮춘다 */
    const smallFaction = owned.length <= 2;
    let best = null;
    owned.forEach((a) => {
      const as = s.cities[a.id];
      /* v6.14 — 봉인된 땅에서는 나가지 않는다 (보스 침공 뒤에 열린다) */
      if (SK.isSealed && SK.isSealed(a.id)) return;
      const strength = (as.troops || 0) - AI_CITY_RESERVE;
      if (strength < 1600) return;
      /* v6.12 — 전쟁만 좇지 않는다: 훈련도가 바닥인 성은 이번 달은 내정·훈련에 쓰고
         다음 달에 나간다 (병력만 많고 훈련도 없는 군세가 계속 소모되던 문제) */
      if ((as.train == null ? 50 : as.train) < 45) return;
      SK.allNeighbors(a.id).forEach((tid) => {
        const ts = s.cities[tid];
        if (!ts || ts.owner === fid || ts.owner === PF()) return;
        if (SK.isSealed && SK.isSealed(tid)) return;      // v6.14 — 봉인된 땅은 치지 않는다
        /* v5.72 — 동맹·휴전 중인 AI 세력의 성은 후보에서 뺀다 */
        if (aiPactLive(s, fid, ts.owner)) return;
        const ratio = strength / cityPower(ts);
        /* v5.90 — 소국이 재야나 자기보다 확실히 약한 이웃을 칠 때는 1.20배까지만 요구한다
           (그래야 1~2성 소국이 초반부터 인접 성을 하나씩 넓힌다) */
        const want = (smallFaction && (ts.owner === 'neutral' || (ts.troops || 0) < strength * 0.8))
          ? Math.min(needRatio, 1.20) : needRatio;
        if (ratio < want) return;
        /* v5.66 — 중후반에는 마지막 한 성만 남은 약소 세력을 마무리하는 쪽에 가산점
           (세력 수가 자연히 줄어 대국 중심으로 재편된다) */
        const finish = (ts.owner !== 'neutral' && countBy[ts.owner] === 1) ? (0.2 + 0.2 * late) * late : 0;
        const aiBonus = (0.12 + 0.3 * late) * late;
        const score = ratio + (ts.owner === 'neutral' ? 0.18 * (1 - late) : aiBonus) + finish;
        if (!best || score > best.score) best = { from: a.id, target: tid, strength, ratio, score, needRatio: want };
      });
    });
    return best;
  }
  SK.aiAttackPlan = aiAttackPlan;

  function resolveAiRaid(s, plan, fid) {
    const as = s.cities[plan.from];
    const ts = s.cities[plan.target];
    const commit = Math.round(plan.strength * 0.8);
    as.troops = Math.max(AI_CITY_RESERVE, (as.troops || 0) - commit);
    /* v5.66 — 중후반 교전은 우세한 쪽이 더 자주 이긴다 (같은 배율이면 예전과 같은 식) */
    const needRatio = plan.needRatio != null ? plan.needRatio : 1.45 - 0.30 * aiAggroPhase(s);
    const winP = clamp(0.32 + (plan.ratio - needRatio) * 0.5, 0.25, 0.92);
    const win = Math.random() < winP;
    if (win) {
      const prev = ts.owner;
      const prevGenIds = (ts.genIds || []).slice();
      if (SK.noteCapture) SK.noteCapture(plan.target, prev, fid);   // v6.14a — 멸망 속보용
      ts.owner = fid;
      /* v5.66 — 이긴 군세가 성에 들어가 주둔한다 (예전엔 70%가 증발해 전쟁이
         병력만 태우고 대국이 서지 못했다) */
      ts.troops = Math.max(600, Math.round(commit * (0.55 + Math.random() * 0.2)));
      ts.def = Math.max(28, Math.round((ts.def || 50) * 0.7));
      ts.loyalty = 40;
      ts.bandit = false;
      ts.governor = null;
      ts.advisor = null;
      ts.auto = true;
      /* 점령군 장수를 주둔시킨다. 공격군에 여유 장수가 없으면 성에 남아 있던 장수 1명을 그대로 둔다 */
      const stayed = (as.genIds && as.genIds.length > 1) ? [as.genIds.pop()] : prevGenIds.slice(0, 1);
      ts.genIds = stayed.slice();
      /* v5.77 — 성에 남지 않은 옛 장수는 그 세력의 남은 성으로 퇴각한다 (예전엔 덮어써서 증발) */
      if (SK.retreatEnemyGens) { try { SK.retreatEnemyGens(s, prev, plan.target, prevGenIds, stayed); } catch (e) { /* ignore */ } }
      syncFactionCities(s);
      return { win: true, from: plan.from, target: plan.target, faction: fid, prev };
    }
    const back = Math.round(commit * 0.45);
    as.troops = Math.min(cityCap(as), (as.troops || 0) + back);
    /* v5.12 — 실패한 공격으로 재야 수비병이 300명까지 깎여 거저먹기 표적이 되지 않게
       중립 성은 기지의 40%(최소 600명) 아래로는 내려가지 않는다. */
    const floor = ts.owner === 'neutral' ? Math.round((1500 + (hashStr(plan.target) % 1001)) * 0.4) : 300;
    ts.troops = Math.max(floor, (ts.troops || 0) - Math.round(commit * 0.35));
    return { win: false, from: plan.from, target: plan.target, faction: fid };
  }

  /* 플레이어 접경 성을 노리는 침공 — 한 달 전에 경고만 남긴다
     v5.13 — 인접 성 1곳만 보지 않고 같은 세력의 인접 성 출진 병력을 합산해 판단한다.
     기준 배율도 1.55 → 1.20으로 낮춰 적이 실제로 플레이어를 노린다 (graceOf 유예는 그대로).
     v5.21 — 2칸 건너(ring) 성은 침공 출발지에서 뺀다. 예전에는 경주 → 부산(재야) → 완산처럼
     길이 이어지지 않은 남의 성을 건너뛰어 치는 '점프 침공'이 나왔다.
     이제 같은 세력이라도 직접 도로·해로로 이어진 인접 성(adj)에서만 출진한다.
     v5.35 — 1.20 → 1.35로 올리고, 방어 뒤 쿨다운·병력 상한을 넣어 침공 템포를 늦췄다. */
  const INVASION_RATIO = 1.35;
  /* v5.35 — 내정을 즐길 수 있는 템포로 조정 (사용자: "진짜 미친듯이 쳐들어오네")
     · 방어·요격으로 침공을 꺾으면 두 달간 천하가 조용해진다 (s.invasionCalmUntil)
     · 한 번 막은 성은 석 달간 다시 노려지지 않는다 (cs.lastRepelledTurn)
     · 첩보 경고는 한 달에 한 곳 (성 6곳 이상일 때만 두 곳)
     · 침공군은 대상 성 전력의 2.4배를 넘지 않는다 (지킬 수 없는 침공이 매달 오지 않게) */
  const INVASION_QUIET_MONTHS = 2;      // 막은 뒤 온 천하가 쉬는 달
  const INVASION_CITY_QUIET = 3;        // 막은 성이 다시 노려지기까지
  const INVASION_POWER_CAP = 2.4;       // 침공 병력 상한 = 성 전력 × 2.4
  function markInvasionRepelled(cityId, s) {
    s = s || SK.state;
    if (!s) return;
    const cs = s.cities[cityId];
    const turn = s.turn || 0;
    if (cs) cs.lastRepelledTurn = turn;
    s.invasionCalmUntil = Math.max(s.invasionCalmUntil || 0, turn + INVASION_QUIET_MONTHS);
  }
  SK.markInvasionRepelled = markInvasionRepelled;
  /* v5.29 — 한 달에 성 두 곳까지 동시에 침공받을 수 있다. (v5.35 — 성 6곳 이상일 때만 두 곳)
     예전에는 invasionWarn·pendingInvasion이 하나뿐이라 두 번째 침공이 아예 생기지 않았고,
     행군 도착과 겹치면 늦은 쪽이 다음 달로 밀렸다.
     이제 경고는 s.invasionWarns(배열)에 쌓고, 실제 침공은 s.invasionQueue로 차례로 처리한다. */
  function invasionWarnList(s) {
    const list = [];
    if (Array.isArray(s.invasionWarns)) list.push(...s.invasionWarns);
    if (s.invasionWarn && !Array.isArray(s.invasionWarn)) list.push(s.invasionWarn);   // 옛 저장 호환
    return list.filter(Boolean);
  }
  SK.invasionWarnList = invasionWarnList;
  function planPlayerInvasion(s) {
    if ((s.turn || 1) <= graceOf(s)) return [];
    const turn = s.turn || 0;
    /* v5.35 — 방어·요격으로 막은 직후의 두 달은 새 침공을 계획하지 않는다 */
    if (turn < (s.invasionCalmUntil || 0)) return [];
    const pendingTargets = new Set((invasionWarnList(s) || []).map((w) => w.target));
    if (s.pendingInvasion) pendingTargets.add(s.pendingInvasion.target);
    const ownCities = SK.CITY_LIST.filter((c) => s.cities[c.id].owner === PF()).length;
    const MAX_WARN = ownCities >= 6 ? 2 : 1;
    if (pendingTargets.size >= MAX_WARN) return [];
    const found = [];
    /* v5.81 — 수비가 가장 약한 내 성을 먼저 노린다 (기습). 난이도가 높을수록 문턱도 낮다 */
    const myPowers = SK.CITY_LIST.filter((c) => s.cities[c.id].owner === PF())
      .map((c) => ({ id: c.id, p: cityPower(s.cities[c.id]) })).sort((a, b) => a.p - b.p);
    const weakestId = myPowers.length ? myPowers[0].id : null;
    const aggr = diffOf(s).aggr || 1;
    SK.CITY_LIST.forEach((pc) => {
      if (s.cities[pc.id].owner !== PF()) return;
      if (pendingTargets.has(pc.id)) return;
      if (SK.isSealed && SK.isSealed(pc.id)) return;
      /* v5.35 — 방금 막아낸 성은 석 달 쉰다 */
      const lastRep = s.cities[pc.id].lastRepelledTurn;
      if (typeof lastRep === 'number' && (turn - lastRep) < INVASION_CITY_QUIET) return;
      const adj = SK.allNeighbors(pc.id);
      const byF = {};
      adj.forEach((aid) => {
        const as = s.cities[aid];
        if (!as || as.owner === PF() || as.owner === 'neutral') return;
        if (SK.isSealed && SK.isSealed(aid)) return;     // v6.14 — 봉인된 땅에서는 오지 않는다
        if (s.truce && s.truce[as.owner] > turn) return;
        const strength = (as.troops || 0) - AI_CITY_RESERVE;
        if (strength < 800) return;
        (byF[as.owner] = byF[as.owner] || []).push({ id: aid, strength, front: true });
      });
      Object.keys(byF).forEach((fid) => {
        const crew = byF[fid].sort((a, b) => b.strength - a.strength || (b.front ? 1 : 0) - (a.front ? 1 : 0));
        const lead = crew.find((c) => c.front) || crew[0];
        const sum = crew.reduce((a, c) => a + c.strength, 0);
        /* v5.75 — 내 평균 병력이 커지면 적도 그만큼 병력을 모아 온다 (침공 판단에 배율) */
        const pScale = aiPowerScale(s);
        const ratio = (sum * pScale) / cityPower(s.cities[pc.id]);
        /* v5.81 — 난이도 공세 + 가장 약한 성 기습 (문턱 15% 완화) */
        const need = INVASION_RATIO / aggr * (pc.id === weakestId ? 0.85 : 1);
        if (ratio < need) return;
        /* v5.35 — 지킬 수 없는 규모가 매달 몰려오지 않게 대상 전력의 2.4배로 묶는다
           v5.75 — 내 평균 병력이 큰 중후반에는 상한도 조금 풀어 큰 군세가 실제로 온다 */
        const capTroops = Math.max(1200, Math.round(cityPower(s.cities[pc.id]) * INVASION_POWER_CAP * (1 + 0.3 * Math.max(0, pScale - 1))));
        found.push({
          from: lead.id, target: pc.id, faction: fid, ratio, need,
          raid: pc.id === weakestId,
          troops: Math.min(capTroops, Math.round(sum * 0.7 * (0.9 + 0.25 * (aggr - 1) + (pc.id === weakestId ? 0.06 : 0)))),
          cap: capTroops,
          helpers: crew.filter((c) => c.id !== lead.id).slice(0, 2).map((c) => c.id),
        });
      });
    });
    /* 성 하나당 가장 센 세력 하나씩, 비율이 높은 순서로 남은 자리만큼 */
    const byTarget = {};
    found.forEach((f) => { if (!byTarget[f.target] || f.ratio > byTarget[f.target].ratio) byTarget[f.target] = f; });
    const best = Object.values(byTarget).sort((a, b) => (b.ratio + (b.raid ? 0.12 : 0)) - (a.ratio + (a.raid ? 0.12 : 0)))
      .slice(0, Math.max(0, MAX_WARN - pendingTargets.size));
    if (!best.length) return [];
    const list = invasionWarnList(s).concat(best.map((b) => Object.assign({ turn: s.turn }, b)));
    s.invasionWarns = list;
    s.invasionWarn = null;
    return best;
  }

  /* ══════════════════════════════════════════════════════════════
     v5.90 — 소국(성 1~2곳) 전용 출진 슬롯
     · runAiCampaigns는 성이 많은 대국부터 돌기 때문에, 대국이 raidCap(초반 2회)을
       다 쓰면 성 1~2곳 소국(고구려·백제·신라·조선·고려·사섭군 등)은 한 달에 한 번도
       나가지 못해 지도 위에서 거의 자라지 않았다.
     · 대국 몫(raidCap)과 별개로 소국 몫을 둔다: 한국 세력은 한 달 2회, 그 밖의 소국은 1회.
       소국이 쓴 횟수는 raids(대국 카운터)에서 깎지 않아 대국에 밀리지 않는다.
     ══════════════════════════════════════════════════════════════ */
  function v590OwnedCount(s, fid) {
    return SK.CITY_LIST.filter((c) => s.cities[c.id] && s.cities[c.id].owner === fid).length;
  }
  /* 한국 성을 하나라도 가진 세력인가 — s.cities는 { [id]: cityState } 객체라 c.id로 찾는다 */
  function v590IsKorean(s, fid) {
    return SK.CITY_LIST.some((c) => s.cities[c.id] && s.cities[c.id].owner === fid && SK.cityGroup(c.id) === '한국');
  }
  function v590SmallQuota(s, fid) {
    return v590IsKorean(s, fid) ? 2 : 1;
  }
  /* 이번 달 소국별 사용량 — 한 달(턴)마다 새로 센다. 세이브에 남지 않게 모듈 변수로 둔다 */
  let v590RaidMonth = { turn: -1, small: {} };
  function v590RaidUsed(s) {
    const t = s.turn || 0;
    if (v590RaidMonth.turn !== t) v590RaidMonth = { turn: t, small: {} };
    return v590RaidMonth.small;
  }
  /* 대국은 남은 raidCap으로, 소국은 자기 전용 슬롯으로 나갈 수 있는가 */
  function v590RaidAllowed(s, fid, raids, raidCap) {
    if (v590OwnedCount(s, fid) > 2) return raids < raidCap;
    const used = v590RaidUsed(s)[fid] || 0;
    return used < v590SmallQuota(s, fid);
  }
  SK.v590RaidAllowed = v590RaidAllowed;

  function runAiCampaigns(s) {
    const news = [];
    if (!s) return news;
    /* v5.72 — AI끼리의 동맹·휴전을 먼저 갱신한다 (체결·만료·파기 소식도 여기 쌓인다) */
    try { updateAiPacts(s, news); } catch (e) { console.error('[aiPacts]', e); }
    /* 1) 지난달 경고는 이번 달 실제 침공으로 이어진다 (여러 성이면 대기열에 차례로) */
    const warns = invasionWarnList(s);
    if (warns.length) {
      warns.forEach((w) => {
        const ts = s.cities[w.target], as = s.cities[w.from];
        if (!(ts && as && ts.owner === PF() && as.owner === w.faction)) return;
        /* v5.13 — 예고한 인접+주변 성이 함께 출진한다 (경고 병력과 실제 병력이 어긋나지 않게)
           v5.35 — 예고한 상한(w.cap)을 넘지 않게 출진분을 비례해서 깎는다 */
        const helpers = (w.helpers || []).filter((id) => { const hs = s.cities[id]; return hs && hs.owner === w.faction; });
        const srcs = [{ cs: as, part: Math.round((as.troops || 0) * 0.55) }];
        helpers.forEach((id) => {
          const hs = s.cities[id];
          srcs.push({ cs: hs, part: Math.round(Math.max(0, (hs.troops || 0) - AI_CITY_RESERVE) * 0.45) });
        });
        let commit = srcs.reduce((a, x) => a + Math.max(0, x.part), 0);
        const cap = w.cap || Math.max(1200, Math.round(cityPower(ts) * INVASION_POWER_CAP));
        if (commit > cap) {
          const k = cap / commit;
          srcs.forEach((x) => { x.part = Math.round(Math.max(0, x.part) * k); });
          commit = srcs.reduce((a, x) => a + x.part, 0);
        }
        srcs.forEach((x) => { x.cs.troops = Math.max(AI_CITY_RESERVE, Math.round((x.cs.troops || 0) - x.part)); });
        SK.pushInvasion(s, {
          from: w.from, target: w.target, faction: w.faction,
          troops: Math.max(1200, commit), turn: s.turn, helpers,
          /* v5.33 — 침공군은 출발 성 장수를 최대 6명 데려온다 (수성전·요격전에 이름 있는 적장이 서게) */
          genIds: (as.genIds || []).slice(0, 6),
        });
        news.push({ kind: 'invasion', text: `${SK.josa(SK.factionName(w.faction), 'i')} ${SK.josa(CITY[w.target].name, 'euro')} 진군했습니다 — 수성전` });
      });
      s.invasionWarn = null;
      s.invasionWarns = [];
    }
    if ((s.turn || 1) <= graceOf(s)) return news;
    /* 2) 다른 세력·중립 성 침공
       v5.66 — 한 달 교전 상한을 중후반으로 갈수록 늘린다(2 → 5).
       강한 세력부터 순서를 잡아 대국이 약소 성을 삼켜 세력 수가 자연히 줄어들게 한다. */
    const lateAI = aiAggroPhase(s);
    const fids = Object.keys(s.factions || {}).filter((k) => k !== 'neutral' && k !== PF());
    const sizeOf = (fid) => SK.CITY_LIST.filter((c) => s.cities[c.id].owner === fid).length;
    const order = fids.slice().sort((a, b) => (sizeOf(b) - sizeOf(a)));
    const raidCap = AI_RAID_BASE + Math.round(AI_RAID_LATE * lateAI);
    let raids = 0;
    order.forEach((fid) => {
      /* v5.90 — 소국은 대국 카운터와 무관한 자기 슬롯으로 나간다 */
      if (!v590RaidAllowed(s, fid, raids, raidCap)) return;
      const isSmall = sizeOf(fid) <= 2;
      /* 성 6곳 이상 대국은 두 방향으로 동시에 나간다 (군세를 모아 치는 셈)
         v5.90 — 한국 소국은 한 달 두 번까지 나가 본다 */
      const tries = isSmall ? v590SmallQuota(s, fid) : ((lateAI > 0 && sizeOf(fid) >= 6) ? 2 : 1);
      for (let t = 0; t < tries && v590RaidAllowed(s, fid, raids, raidCap); t++) {
        const plan = aiAttackPlan(s, fid);
        if (!plan) return;
        const r = resolveAiRaid(s, plan, fid);
        if (isSmall) {
          /* 소국의 출진은 raids를 깎지 않는다 — 대국 몫을 축내지 않게 */
          const used = v590RaidUsed(s);
          used[fid] = (used[fid] || 0) + 1;
        } else {
          raids += 1;
        }
        news.push({
          kind: r.win ? 'capture' : 'repelled',
          text: r.win
            ? `${SK.josa(SK.factionName(fid), 'i')} ${SK.josa(CITY[r.target].name, 'eul')} 차지했습니다`
            : `${SK.factionName(fid)}의 공격을 ${SK.josa(CITY[r.target].name, 'i')} 막아냈습니다`,
        });
      }
    });
    /* 3) 플레이어 접경 성에 대한 첩보 경고 (한 달 두 곳까지) */
    const warned = planPlayerInvasion(s);
    (warned || []).forEach((w) => {
      /* v5.81 — 밀정망(첩보 특기)이 있는 성은 적 침공 병력까지 보여 준다 */
      const intel = cityHasIntel(w.target)
        ? ` — 적 병력 약 ${fmt(Math.round((s.cities[w.from].troops || 0) * 0.55))}${(w.helpers || []).length ? ' · 합류 ' + w.helpers.length + '곳' : ''}`
        : '';
      news.push({ kind: 'warn', text: `첩보 — ${SK.josa(SK.factionName(w.faction), 'i')} ${CITY[w.from].name}에 병력을 모읍니다. ${SK.josa(CITY[w.target].name, 'eul')} 노립니다${w.raid ? ' (수비가 얇은 곳을 노린 기습)' : ''}${intel}` });
      w.intel = intel;
    });
    if (news.length) s.aiNews = (s.aiNews || []).concat(news).slice(-6);
    return news;
  }
  SK.runAiCampaigns = runAiCampaigns;
  SK.planPlayerInvasion = planPlayerInvasion;   // v5.13 — 침공 판단 점검용
  SK.cityPower = cityPower;

  /* ══════════════════════════════════════════════════════════════
     v5.10 — 적 AI 세력도 달마다 내정·등용·장수 성장을 함께 굴린다
     · 병력·성벽뿐 아니라 농업·상업·치안이 오르고, 재야 인재를 등용한다
     · 소속 장수는 아군과 같은 눈금으로 경험치·공훈치를 쌓아 레벨이 오른다
     ══════════════════════════════════════════════════════════════ */
  function aiGenBook(cs) {
    if (!cs.genLv) cs.genLv = {};
    if (!cs.genExp) cs.genExp = {};
    if (!cs.genMerit) cs.genMerit = {};
    return cs;
  }
  /* 성을 지키는 적 장수의 레벨 (전투에서 그대로 쓴다). 어려움 난이도는 소폭 보정 */
  function enemyGenLevel(cityId, genId) {
    const s = SK.state;
    const cs = s && s.cities ? s.cities[cityId] : null;
    let lv = (cs && cs.genLv && Number(cs.genLv[genId])) || 1;
    /* v5.81 — 난이도: 어려움 +1, 패왕 +2 */
    if (s && s.difficulty === 'hard') lv += 1;
    else if (s && s.difficulty === 'king') lv += 2;
    /* v6.13 — 2회차 이상: 회차마다 적 장수 레벨 +2 */
    lv += Math.max(0, (roundOf(s) - 1) * 2);
    return clamp(Math.round(lv), 1, 30);
  }
  SK.enemyGenLevel = enemyGenLevel;

  /* v5.66 — 중후반 AI 스케일링 (밸런스 분석: 41개월에 AI 성 병력이 5,000~8,000에서 멈춤)
     · 12개월까지 boost 0 — 초반 1~10개월 난이도는 예전 그대로
     · 60개월에 최대(1.0). 자기 세력 성이 많을수록(16성에서 최대) 더 크게 붙는다
     · 징병 상한(성 인구 17% × 최대 +55%)·징병 속도·훈련도·성벽·농업·상업·인구가 함께 오른다 */
  const AI_LATE_FROM = 12, AI_LATE_FULL = 60, AI_CAP_BONUS = 0.55;
  const AI_RAID_BASE = 2, AI_RAID_LATE = 4;     // 한 달 AI끼리 교전 수 2 → 6
  function aiLatePhase(s) {
    return clamp(((s && s.turn || 1) - AI_LATE_FROM) / (AI_LATE_FULL - AI_LATE_FROM), 0, 1);
  }
  SK.aiLatePhase = aiLatePhase;
  /* v5.66 — AI끼리 교전 템포: 10개월까지 0(예전 그대로), 40개월에 최대.
     성장 스케일(12~60개월)보다 빨리 올려 41개월 무렵 이미 대국이 서게 한다. */
  const AI_AGGRO_FROM = 10, AI_AGGRO_FULL = 40;
  function aiAggroPhase(s) {
    return clamp(((s && s.turn || 1) - AI_AGGRO_FROM) / (AI_AGGRO_FULL - AI_AGGRO_FROM), 0, 1);
  }
  SK.aiAggroPhase = aiAggroPhase;
  function aiLateBoost(s, cityCount) {
    const late = aiLatePhase(s);
    const size = clamp(((cityCount || 1) - 1) / 15, 0, 1);
    return late * (0.65 + 0.35 * size);
  }
  SK.aiLateBoost = aiLateBoost;

  /* v5.81 — AI 장수 성장 목표: 내 주력(레벨 상위 5명) 평균 레벨 */
  function aiLevelGoal(s) {
    s = s || SK.state;
    if (!s || !s.heroes || !s.heroes.length) return 1;
    const top = s.heroes.filter((h) => !h.captured).map((h) => Number(h.lv) || 1).sort((a, b) => b - a).slice(0, 5);
    if (!top.length) return 1;
    return Math.max(1, Math.round(top.reduce((a, b) => a + b, 0) / top.length));
  }
  SK.aiLevelGoal = aiLevelGoal;

  function runAiDomestic(s) {
    const news = [];    /* v5.75 — 내 평균 성 병력이 커진 만큼 적도 더 징병한다 (중후반 추격) */
    const pScale = aiPowerScale(s);
    /* v5.66 — 세력별 성 수 (자기 세력이 클수록 더 세게 자란다) */
    const ownCount = {};
    SK.CITY_LIST.forEach((c) => {
      const st0 = s.cities[c.id];
      if (!st0 || st0.owner === PF() || st0.owner === 'neutral') return;
      ownCount[st0.owner] = (ownCount[st0.owner] || 0) + 1;
    });
    SK.CITY_LIST.forEach((c) => {
      const st = s.cities[c.id];
      if (!st || st.owner === PF() || st.owner === 'neutral') return;
      /* v6.21 — 봉인된 땅은 봉인이 풀릴 때까지 성장하지 않는다(풀업·풀병력 그대로 대기) */
      if (SK.isSealed && SK.isSealed(c.id)) return;
      /* v5.66 — 중후반 스케일 (초반 12개월은 예전과 똑같음) */
      const boost = aiLateBoost(s, ownCount[st.owner] || 1);
      /* 군비 */
      const tBefore = Math.round(st.troops || 0);
      /* v5.75 — 병력 상한·월 징병량이 내 평균 병력을 따라간다 (pScale 1.0~2.2) */
      const aiCap = Math.round(cityCap(st) * (1 + AI_CAP_BONUS * boost) * (1 + 0.25 * Math.max(0, pScale - 1)));
      /* v5.81 — 난이도: 어려움·패왕은 같은 조건에서 더 많이 징병한다 */
      const dMul = diffOf(s).recruit || 1;
      const recruitGain = Math.round(((st.troops || 0) * (0.04 + 0.05 * boost) + (120 + 260 * boost) * pScale) * dMul);
      const tAfter = Math.min(aiCap, Math.round((st.troops || 0) + recruitGain));
      st.troops = tAfter;
      /* v5.56 — 적 AI도 징병한 신병만큼 훈련도가 내려가고, 그래서 훈련을 챙긴다.
         훈련도가 72 미만이면 달마다 +3, 그 위면 +1 (아군 태수 자동 내정과 같은 마음쓰기)
         v5.66 — 중후반에는 +3/+1에 최대 +3을 더 붙여 성벽·수비병과 함께 따라 올라간다 */
      const addT = Math.max(0, tAfter - tBefore);
      if (addT > 0) {
        const tch = recruitTrainAfter(st, addT);
        st.train = tch.after;
      }
      const trNow = st.train == null ? 50 : Math.round(st.train);
      st.train = clamp(trNow + (trNow < 72 ? 3 : 1) + Math.round(3 * boost), 0, 100);
      st.pop = Math.round((st.pop || 10000) * (1.003 + 0.004 * boost));
      /* v6.14b — AI도 같은 시설 상한을 쓴다. AI 성은 시설을 직접 올리지 않으므로
         세력이 커진 만큼(boost 0→1) 시설 Lv을 1→5로 함께 올려 잡는다.
         →초반 Lv.1(상한 60)·중반 Lv.2~3·후반 Lv.4~5(상한 100)로 예전 성장 곡선을 지킨다. */
      const aiFacLv = clamp(1 + Math.round(boost * 4), 1, 5);
      /* v6.14c — 성벽은 성벽 전용 상한표(75/85/92/100/100)를 쓴다 */
      const aiDefCap = domCapStep('def', aiFacLv);
      if (st.def < Math.min(95, aiDefCap) && Math.random() < 0.4 + 0.35 * boost) {
        st.def = domGrow(st.def, boost > 0.5 && Math.random() < 0.4 ? 2 : 1, Math.min(100, aiDefCap));
      }
      /* 내정 — 농업·상업·치안 (시설 상한 안에서) */
      const aiDomCap = domCapStep('agri', aiFacLv);
      /* v6.14d — 치안은 치안 전용 표(65/78/90/100/100)를 쓴다 */
      const aiOrdCap = domCapStep('order', aiFacLv);
      const pollCap = Math.min(95 + Math.round(5 * boost), aiDomCap);
      const pollP = 0.62 + 0.3 * boost;
      if (st.agri < pollCap) st.agri = domGrow(st.agri || 50, Math.random() < pollP ? 1 : 0, pollCap);
      if (st.comm < pollCap) st.comm = domGrow(st.comm || 50, Math.random() < pollP ? 1 : 0, pollCap);
      const oq = st.order == null ? 55 : st.order;
      if (oq < Math.min(92, aiOrdCap)) st.order = domGrow(oq, Math.random() < 0.45 + 0.3 * boost ? 1 : 0, Math.min(100, aiOrdCap));
      if (st.loyalty < 82 && Math.random() < 0.35) st.loyalty = clamp(st.loyalty + 1, 0, 100);
      /* 장수 성장 — 경험치·공훈치·레벨업 */
      aiGenBook(st);
      /* v5.81 — AI 장수 레벨을 내 주력 5명 평균에 맞춰 끌어올린다 (달 +2 한도, 난이도 배율) */
      const lvGoal = Math.round(aiLevelGoal(s) * (diffOf(s).lvf || 1));
      (st.genIds || []).forEach((gid) => {
        let lv = Number(st.genLv[gid]) || 1;
        let exp = (Number(st.genExp[gid]) || 0) + 26 + Math.floor(Math.random() * 18);
        let guard = 0;
        while (lv < 30 && exp >= SK.expNeed(lv) && guard++ < 40) { exp -= SK.expNeed(lv); lv += 1; }
        if (lvGoal > lv) lv = Math.min(lvGoal, lv + 2);
        st.genLv[gid] = lv;
        st.genExp[gid] = Math.round(exp);
        st.genMerit[gid] = (Number(st.genMerit[gid]) || 0) + 2;
      });
      /* v5.81 — 성마다 S·A급 에이스 장수에게 병력을 몰아준다 (전투 편성에서 공유) */
      const aces = (st.genIds || []).map((gid) => ({ gid, g: SK.GEN_BY_ID[gid], lv: Number(st.genLv[gid]) || 1 }))
        .filter((x) => x.g && (x.g.tier === 'S' || x.g.tier === 'A'))
        .sort((a, b) => (SK.TIER_LV[b.g.tier] || 0) - (SK.TIER_LV[a.g.tier] || 0) || b.lv - a.lv);
      st.aceId = aces.length ? aces[0].gid : null;
      /* 재야 인재 등용 — 가끔, 성 장수가 비좁지 않을 때 */
      st.talents = st.talents || [];
      if (st.talents.length && (st.genIds || []).length < 5 && Math.random() < 0.18) {
        const gid = st.talents[0];
        const g = SK.GEN_BY_ID[gid];
        if (g && !SK.isDead(gid, g.name)) {
          st.talents.shift();
          st.genIds = (st.genIds || []).concat([gid]);
          aiGenBook(st);
          st.genLv[gid] = 1;
          st.genExp[gid] = 0;
          st.genMerit[gid] = 0;
          if (g.tier === 'S' || g.tier === 'A') {
            news.push({ kind: 'recruit',
              text: `${c.name}에서 ${josa(SK.factionName(st.owner), 'i')} ${josa(g.name, 'eul')} 등용했습니다` });
          }
        }
      }
    });
    /* v6.12 — 적 AI도 장수를 성 사이에 재배치한다 (후방 → 전방, 새 성에 태수 배치).
       예전엔 장수가 처음 배치된 성에 영원히 머물러 전선 보강·후방 내정 균형이 없었다. */
    try { aiMoveGenerals(s, news); } catch (e) { /* ignore */ }
    return news;
  }
  SK.runAiDomestic = runAiDomestic;

  /* ══════════════════════════════════════════════════════════════
     v6.12 — 적 AI 세력의 장수 재배치
     · 전방 성에 장수가 2명 미만이면 후방(3명 이상)에서 가장 강한 장수를 옮긴다
     · 장수 없는 성에는 후방에서 한 명 보내 태수를 앉힌다 (그 성도 내정이 돌게)
     · 세력당 한 달 최대 3명 — 지도가 순식간에 바뀌지 않게
     ══════════════════════════════════════════════════════════════ */
  function aiMoveGenerals(s, news) {
    if (!s || !s.cities || !s.factions) return 0;
    /* v6.21 — 봉인 중인 보스 세력은 성 사이로 장수를 옮기지 않는다 (대기 배치 그대로) */
    const dormant = sealedBossDormant(s);
    const fids = Object.keys(s.factions).filter((k) => k !== 'neutral' && k !== PF() && k !== dormant);
    let total = 0;
    fids.forEach((fid) => {
      const ids = SK.CITY_LIST.filter((c) => s.cities[c.id] && s.cities[c.id].owner === fid).map((c) => c.id);
      if (ids.length < 2) return;
      const isFront = (id) => SK.allNeighbors(id).some((n) => s.cities[n] && s.cities[n].owner !== fid);
      let moved = 0;
      const moveOne = (toId) => {
        if (moved >= 3) return false;
        const donors = ids.filter((id) => !isFront(id) && (s.cities[id].genIds || []).length >= 3)
          .sort((a, b) => (s.cities[b].genIds || []).length - (s.cities[a].genIds || []).length);
        if (!donors.length) return false;
        const from = s.cities[donors[0]];
        const to = s.cities[toId];
        if (!from || !to) return false;
        const pool = (from.genIds || []).slice().sort((a, b) => {
          const ga = SK.GEN_BY_ID[a] || {}, gb = SK.GEN_BY_ID[b] || {};
          return ((gb.war || 0) + (gb.leadership || 0)) - ((ga.war || 0) + (ga.leadership || 0));
        });
        const gid = pool[0];
        if (gid == null) return false;
        from.genIds = (from.genIds || []).filter((x) => x !== gid);
        to.genIds = (to.genIds || []).concat([gid]);
        aiGenBook(to);
        if (from.genLv && from.genLv[gid] != null) { to.genLv[gid] = from.genLv[gid]; delete from.genLv[gid]; }
        if (from.genExp && from.genExp[gid] != null) { to.genExp[gid] = from.genExp[gid]; delete from.genExp[gid]; }
        if (from.genMerit && from.genMerit[gid] != null) { to.genMerit[gid] = from.genMerit[gid]; delete from.genMerit[gid]; }
        moved += 1; total += 1;
        return true;
      };
      ids.filter((id) => isFront(id))
        .sort((a, b) => ((s.cities[a].genIds || []).length) - ((s.cities[b].genIds || []).length))
        .forEach((id) => {
          while ((s.cities[id].genIds || []).length < 2 && moved < 3) { if (!moveOne(id)) break; }
        });
      ids.forEach((id) => {
        if (moved >= 3) return;
        if ((s.cities[id].genIds || []).length === 0) moveOne(id);
      });
    });
    if (total) news.push({ kind: 'move', text: `적 세력 장수 ${total}명이 성 사이를 옮겼습니다 (전선 보강·후방 내정)` });
    return total;
  }
  SK.aiMoveGenerals = aiMoveGenerals;

  /* 수성전에 내보낼 부대 — 주둔 장수와 수비병을 나눠 편성 */
  function defenseUnits(cityId) {
    const s = SK.state;
    const st = s.cities[cityId];
    const gens = cityGens(cityId).slice()
      .sort((a, b) => (b.tong * 0.6 + b.wu * 0.4) - (a.tong * 0.6 + a.wu * 0.4))
      .slice(0, 6);
    const total = Math.floor(st.troops || 0);
    const units = [];
    const used = () => units.reduce((a, u) => a + u.troops, 0);
    if (gens.length) {
      const per = Math.max(400, Math.round(total / gens.length / 100) * 100);
      gens.forEach((h) => {
        const room = total - used();
        if (room < 300) return;
        units.push({ kind: 'hero', uid: h.uid, troops: Math.min(SK.troopCapOf(h), per, room) });
      });
    }
    let rest = total - used();
    let guard = 0;
    while (rest >= 500 && units.length < 8 && guard++ < 8) {
      const t = Math.min(2000, rest);
      units.push({ kind: 'regiment', cls: 'changbyung', name: `${CITY[cityId].name} 수비병`, troops: t });
      rest -= t;
    }
    return units;
  }
  SK.defenseUnits = defenseUnits;

  /* ══════════════════════════════════════════════════════════════
     v5.10 — 적 인접 성 지원군 (플레이어의 [지원군 파견]에 대한 맞대응)
     · 같은 세력의 인접 성에 여유 병력(4,000+)과 장수가 있으면 수성전에 합류
     · 원 성에서 병력을 실제로 빼 가므로, 막아내면 그 성이 약해진다
     ══════════════════════════════════════════════════════════════ */
  function aiSupportCandidates(targetId) {
    const s = SK.state;
    if (!s) return [];
    const ts = s.cities[targetId];
    if (!ts || ts.owner === PF() || ts.owner === 'neutral') return [];
    const out = [];
    (SK.allNeighbors(targetId) || []).forEach((nid) => {
      if (nid === targetId) return;
      const ns = s.cities[nid];
      if (!ns || ns.owner !== ts.owner) return;
      const troops = Math.round(ns.troops || 0);
      if (troops < 4000) return;
      const gens = (ns.genIds || []).map((id) => SK.GEN_BY_ID[id]).filter(Boolean);
      if (!gens.length) return;
      out.push({ id: nid, name: CITY[nid].name, troops, gens });
    });
    return out;
  }
  SK.aiSupportCandidates = aiSupportCandidates;

  /* 실제 합류 편성 — 70% 확률로 성당 한 번, 원 성에서 병력을 실제로 빼 간다 */
  function rollAiSupport(targetId, opts) {
    const s = SK.state;
    const cands = aiSupportCandidates(targetId);
    if (!cands.length) return [];
    const force = !!(opts && opts.force);
    const picks = [];
    cands.slice(0, 2).forEach((c) => {
      if (!force && Math.random() > 0.7) return;
      const ns = s.cities[c.id];
      const send = Math.max(1200, Math.round((ns.troops || 0) * 0.45));
      ns.troops = Math.max(600, Math.round((ns.troops || 0) - send));
      const gens = c.gens.slice().sort((a, b) => (SK.TIER_LV[b.tier] || 3) - (SK.TIER_LV[a.tier] || 3)).slice(0, 2);
      picks.push({
        from: c.id, name: c.name, troops: send,
        genIds: gens.map((g) => g.id),
        gens: gens.map((g) => ({ id: g.id, name: g.name, lv: enemyGenLevel(c.id, g.id) })),
      });
    });
    return picks;
  }
  SK.rollAiSupport = rollAiSupport;

  /* ══════════════════════════════════════════════════════════════
     v5.9 — 인접 아군 성 [지원군 파견]
     적 침공 첩보·수성전 때, 육로/해로로 이어진 내 성에서 장수와 병력을 보내
     수비 부대에 합류시킨다. 전투가 끝나면 살아남은 원군은 원래 성으로 돌아간다.
     ══════════════════════════════════════════════════════════════ */
  function reinforceNeighbors(cityId) {
    const s = SK.state;
    if (!s) return [];
    const land = new Set(SK.neighbors(cityId) || []);
    const sea = new Set(SK.seaNeighbors(cityId) || []);
    const out = [];
    (SK.allNeighbors(cityId) || []).forEach((id) => {
      const cs = s.cities[id];
      if (!cs || cs.owner !== PF() || id === cityId) return;
      if (out.some((o) => o.id === id)) return;
      const gens = cityGens(id).length;
      const troops = Math.round(cs.troops || 0);
      if (troops < 300 && !gens) return;
      out.push({ id, name: CITY[id].name, via: land.has(id) ? '육로' : (sea.has(id) ? '해로' : '길'), troops, gens });
    });
    return out;
  }
  SK.reinforceNeighbors = reinforceNeighbors;

  function openReinforce(targetId) {
    const s = SK.state;
    const list = reinforceNeighbors(targetId);
    if (!list.length) { SK.toast('옆 성에 보낼 병력이나 장수가 없습니다.'); return; }
    const inv = s.pendingInvasion;
    const rows = list.map((o) => `<button class="rfg-row" data-c="${o.id}">
        <span class="rr-flag">${o.via}</span>
        <span class="rr-main"><b>${o.name}</b><em>주둔병 ${fmt(o.troops)} · 장수 ${o.gens}명</em></span>
        <span class="rr-go">▸</span></button>`).join('');
    const m = SK.modal({
      kicker: `${CITY[targetId].name} 위급`, title: '어느 성에서 보낼까',
      body: `<p class="talent-note">${inv ? `적 병력 <b>${fmt(inv.troops)}</b> — ` : ''}육로·해로로 이어진 내 성에서 장수와 병력을 보내 수성전에 합류시킵니다. 전투가 끝나면 살아남은 원군은 원래 성으로 돌아갑니다.</p>
        <div class="rfg-list">${rows}</div>`,
      wide: true, actions: [{ label: '닫기' }],
    });
    m.el.querySelectorAll('.rfg-row').forEach((b) => {
      b.onclick = () => { m.close(); setTimeout(() => openReinforcePick(targetId, b.dataset.c), 130); };
    });
  }
  SK.openReinforce = openReinforce;

  function openReinforcePick(targetId, srcId) {
    const s = SK.state;
    const cs = s.cities[srcId];
    const c = CITY[srcId];
    /* v5.88 — 지원 후보도 이번 달 미행동이면 시설 배속 중이어도 보낼 수 있다 (파견 시 배속 해제) */
    const onDutyN = cityGens(srcId).filter((g) => !g.actedThisMonth && dutyLabelOf(srcId, g)).length;
    const gens = cityGens(srcId).filter((g) => !g.actedThisMonth);
    const pool = Math.max(0, Math.round(cs.troops || 0) - 300);
    let send = Math.min(pool, Math.max(pool >= 600 ? 600 : 0, Math.round(pool * 0.5 / 100) * 100));
    const picked = [];
    const genRows = gens.length ? gens.map((g) => `<button class="rp-gen" data-uid="${g.uid}">
        <img class="${SK.tcls(g)}" src="${SK.ptSrc(g.portrait)}" alt="">
        <span class="rp-main"><b>${g.name}</b><em>${SK.CLASSES[g.cls].name} · Lv.${g.lv}${dutyLabelOf(srcId, g) ? ` · ${dutyLabelOf(srcId, g)}` : ''}</em><i>통${g.tong} 무${g.wu} 지${g.ji}</i></span>
        <em class="rp-tick">＋</em></button>`).join('')
      : `<p class="empty-gens">이번 달에 보낼 수 있는 장수가 없습니다 — 병력만 보냅니다.${onDutyN ? ` (배속 ${onDutyN}명은 이미 이번 달 일을 했습니다)` : ''}</p>`;
    const m = SK.modal({
      kicker: `${c.name} → ${CITY[targetId].name}`, title: '지원군 편성',
      body: `<div class="rfg-pick">
        <div class="rp-head"><b>보낼 장수</b><em>최대 3명 · 눌러서 고르기</em></div>
        <div class="rp-gens">${genRows}</div>
        <div class="rp-troops">
          <div class="rp-row"><span>보낼 병력</span><b id="rp-val">${fmt(send)}</b><em>/ ${fmt(pool)}명</em></div>
          <input type="range" id="rp-range" min="0" max="${pool}" step="100" value="${send}" />
        </div>
        <p class="talent-note" id="rp-note">남는 병력은 성에 둡니다. 원군은 수성전에서 함께 싸우고, 끝나면 이 성으로 돌아옵니다.</p>
      </div>`,
      wide: true,
      actions: [
        { label: '취소' },
        { label: '파견', primary: true, onClick: () => { dispatchReinforce(targetId, srcId, picked, send); } },
      ],
    });
    const range = m.el.querySelector('#rp-range');
    const val = m.el.querySelector('#rp-val');
    if (range) range.oninput = () => { send = Number(range.value) || 0; if (val) val.textContent = fmt(send); };
    m.el.querySelectorAll('.rp-gen').forEach((b) => {
      b.onclick = () => {
        const uid = b.dataset.uid;
        const i = picked.indexOf(uid);
        if (i >= 0) picked.splice(i, 1);
        else if (picked.length >= 3) { SK.sfx.play('deny'); SK.toast('장수는 3명까지 보낼 수 있습니다.'); return; }
        else picked.push(uid);
        b.classList.toggle('on', picked.indexOf(uid) >= 0);
        const tick = b.querySelector('.rp-tick');
        if (tick) tick.textContent = picked.indexOf(uid) >= 0 ? '✓' : '＋';
        SK.sfx.play('ui');
      };
    });
  }
  SK.openReinforcePick = openReinforcePick;

  function dispatchReinforce(targetId, srcId, uids, troops) {
    const s = SK.state;
    const cs = s.cities[srcId];
    if (!cs) return;
    const sel = (uids || []).map((u) => s.heroes.find((h) => h.uid === u)).filter(Boolean).slice(0, 3);
    const total = Math.max(0, Math.min(Math.round(troops || 0), Math.round(cs.troops || 0)));
    const units = [];
    if (sel.length) {
      const per = Math.max(400, Math.floor(total / sel.length / 100) * 100);
      sel.forEach((h) => units.push({ kind: 'hero', uid: h.uid, troops: Math.min(SK.troopCapOf(h), per) }));
    }
    let rest = total - units.reduce((a, u) => a + u.troops, 0);
    let guard = 0;
    while (rest >= 500 && units.length < 8 && guard++ < 8) {
      const t = Math.min(2000, rest);
      units.push({ kind: 'regiment', cls: 'changbyung', name: `${CITY[srcId].name} 원군`, troops: t });
      rest -= t;
    }
    const sent = units.reduce((a, u) => a + u.troops, 0);
    if (!units.length) { SK.toast('보낼 병력이나 장수를 고르세요.'); return; }
    cs.troops = Math.max(0, Math.round(cs.troops || 0) - sent);
    sel.forEach((h) => { releaseDuty(srcId, h.uid); h.rfgTo = targetId; });
    /* v5.88 — 지원군도 거리를 건넌다. 이웃 성(1칸)이라도 1개월이 걸려
       그 달에 곧바로 벌어지는 수성전에는 합류하지 못한다(성에서 기다리면 다음 달에 합류). */
    const rfgTurns = Math.max(1, transitTurns(srcId, targetId));
    s.reinforce = { target: targetId, from: srcId, units, turn: s.turn, arriveTurn: (s.turn || 1) + rfgTurns, turns: rfgTurns };
    SK.save();
    SK.refreshHud();
    SK.sfx.play('month');
    SK.toast(`${CITY[srcId].name}에서 원군 ${fmt(sent)}명${sel.length ? ` · 장수 ${sel.length}명` : ''}이 달려갑니다.`);
    if (s.pendingInvasion && !document.querySelector('#modal-root .modal-layer')) setTimeout(openPendingInvasion, 260);
  }
  SK.dispatchReinforce = dispatchReinforce;

  /* ══════════════════════════════════════════════════════════════
     v5.32 — 침공 [요격 출진]: 성문을 닫고 기다리는 대신, 성 밖 길목에서 먼저 맞는다.
     · 이기면 성벽 피해 없이 침공이 꺾이고 적 잔여 병력은 출발 성으로 쫓겨난다
     · 지면 살아남은 아군은 성으로 물러나고, 줄어든 적 병력으로 수성전이 이어진다
     ══════════════════════════════════════════════════════════════ */
  function openInterceptSortie(inv) {
    const s = SK.state;
    const cid = inv.target;
    const c = SK.CITY[cid], ts = s.cities[cid];
    if (!c || !ts) return;
    const gens = cityGens(cid).slice().sort((a, b) => ((b.tong || 60) + (b.wu || 60)) - ((a.tong || 60) + (a.wu || 60)));
    const avail = Math.floor(ts.troops || 0);
    if (!gens.length || avail < 1200) {
      SK.sfx.play('deny');
      SK.toast('요격 나갈 장수와 병력이 부족합니다 (병력 1,200 이상 필요).');
      return;
    }
    const itype = interceptTypeFor({ origin: inv.from, target: cid });
    const idef = SK.BATTLE_TYPES[itype] || SK.BATTLE_TYPES.plain;
    const keep = Math.max(600, Math.round(avail * 0.3));       // 성에 남길 병력
    const budget = Math.max(0, avail - keep);
    const picked = new Set(gens.slice(0, Math.min(5, gens.length)).map((g) => g.uid));
    const perOf = (n) => Math.max(300, Math.min(3000, Math.floor(budget / Math.max(1, n) / 100) * 100));
    const sumOf = () => { const n = picked.size; const per = perOf(n); return per * n; };

    const render = (m) => {
      const n = picked.size;
      const per = perOf(n);
      const send = sumOf();
      const rows = gens.map((g, i) => {
        const on = picked.has(g.uid);
        return `<button class="target-card ex-pick ${on ? 'on' : ''}" data-pick="${g.uid}">
          <span class="ex-check ${on ? 'on' : ''}">✓</span>
          <img class="tc-portrait gold ${SK.tcls(g)}" src="${SK.ptSrc(g.portrait)}" alt="">
          <div class="tc-main"><b>${g.name}${i === 0 ? ' <em class="duty-reco">추천</em>' : ''}</b>
            <span>${SK.CLASSES[g.cls].name} · Lv.${g.lv}${dutyTail(cid, g)}</span></div>
          <div class="tc-troops"><span>통 ${g.tong} · 무 ${g.wu}</span><b>${fmt(on ? per : 0)}</b></div>
          <span class="tc-go">▸</span></button>`;
      }).join('');
      const wrap = m.el.querySelector('#is-wrap');
      wrap.innerHTML = `<p class="talent-note">길목 지형 — <b>${idef.name}</b> · ${idef.desc}<br>${idef.skill || ''}</p>
        <div class="is-sum"><span>출진 <b>${n}명</b></span><span>나갈 병력 <b>${fmt(send)}</b></span><span>성에 남는 병력 <b>${fmt(avail - send)}</b></span></div>
        <div class="target-list pick-scroll">${rows}</div>`;
      wrap.querySelectorAll('[data-pick]').forEach((b) => {
        b.onclick = () => {
          const uid = b.dataset.pick;
          if (picked.has(uid)) picked.delete(uid); else picked.add(uid);
          SK.sfx.play('ui');
          render(m);
        };
      });
      const act = m.el.querySelector('.modal-actions .btn-primary');
      if (act) {
        act.textContent = n && send <= budget ? `요격 출진 — ${fmt(send)}` : '장수를 고르세요';
        act.disabled = !(n && send <= budget);
      }
    };
    /* 고른 장수로 길목 요격전을 연다 (모달 하단 고정 버튼) */
    const startSortie = () => {
      if (!picked.size) { SK.toast('요격에 나갈 장수를 한 명 이상 고르세요.'); return; }
      const per = perOf(picked.size);
      const units = gens.filter((g) => picked.has(g.uid)).map((g) => ({ kind: 'hero', uid: g.uid, troops: per }));
      const total = units.reduce((a, u) => a + u.troops, 0);
      if (total > budget) { SK.toast('나갈 병력이 너무 많습니다 — 장수를 줄이세요.'); return; }
      ts.troops = Math.max(0, avail - total);
      SK.save();
      SK.startBattle({
        origin: cid, targetId: cid, type: itype, units,
        intercept: { name: `${SK.CITY[inv.from] ? SK.CITY[inv.from].name : '적'} → ${c.name} 길목`, troops: inv.troops,
          faction: inv.faction, from: inv.from, genIds: inv.genIds || [], invasion: inv },
      });
    };
    const m = SK.modal({
      kicker: `${c.name} 요격 출진 · ${SK.factionName(inv.faction)}의 침공`,
      title: '누구를 길목에 세울까',
      body: `<div id="is-wrap"></div>`,
      wide: true,
      actions: [{ label: '취소' }, { label: '요격 출진', primary: true, onClick: () => startSortie() }],
    });
    render(m);
  }
  SK.openInterceptSortie = openInterceptSortie;

  /* ════════════════════════════════════════════════════════════
     v5.47 — [성에서 기다리기]: 요격도 수성전도 하지 않고 문을 걸어 잠근다.
     · 적군은 성 아래에 당도하지만, 공성은 다음 달로 1턴 미뤄진다
     · 그 사이 한 달 — 징병·훈련·원군을 준비하거나, 밖에 나간 우리 공격(공성전)이 먼저 터지게 둘 수 있다
     · 침공은 invasionQueue 로 돌아가 due(다음 달)가 될 때까지 대기하고,
       지도에는 붉은 ⚔ 표식이 성 위에 붙어 다음 달 도착을 알린다
     ════════════════════════════════════════════════════════════ */
  function deferSiege(inv) {
    const s = SK.state;
    if (!s || !inv) return;
    inv.due = (s.turn || 0) + 1;
    inv.waited = true;
    s.pendingInvasion = null;
    s.invasionQueue = s.invasionQueue || [];
    s.invasionQueue.push(inv);
    SK.save();
    SK.sfx.play('ui');
    SK.toast('성문을 걸어 잠그고 수비 준비 — 적군이 다음 달 성 아래 도착합니다.');
    if (window.SKMap) { try { SKMap.refresh(); } catch (e) { /* ignore */ } }
    /* 대기 중인 우리 공격 도착 같은 다음 사건이 있으면 이어서 연다 */
    setTimeout(() => { if (SK.chainPendingEvents) SK.chainPendingEvents(); }, 320);
  }
  SK.deferSiege = deferSiege;

  /* ══════════════════════════════════════════════════════════════
     v5.89 — 수성전 앞 길목 요격전 (80%)
     · 출병이 1칸 = 1개월로 바뀐 뒤 공성·수성 모두 길에서 먼저 부딪히게 한다.
       적이 우리 성으로 들어오는 길목에서 수비병이 나가 먼저 맞는다.
     · 이기면 성벽 피해 없이 침공이 꺾이고(기존 invasionInterceptVictory),
       지면 살아남은 병력이 성으로 돌아가 줄어든 적과 수성전을 치른다
       (기존 invasionInterceptDefeat → openDefenseDeploy).
     · 한 침공에 한 번만 굴린다(inv.interceptRolled).
     ══════════════════════════════════════════════════════════════ */
  const INVASION_INTERCEPT_RATE = 0.8;
  function openInvasionIntercept(inv) {
    const s = SK.state;
    if (!s || !inv || inv.intercepted || inv.interceptRolled) return false;
    inv.interceptRolled = true;
    if (Math.random() >= INVASION_INTERCEPT_RATE) { SK.save(); return false; }
    const ts = s.cities[inv.target];
    const c = CITY[inv.target];
    const gens = cityGens(inv.target).slice()
      .sort((a, b) => ((b.tong * 0.6 + b.wu * 0.4) - (a.tong * 0.6 + a.wu * 0.4)));
    const avail = Math.floor((ts && ts.troops) || 0);
    if (!ts || !gens.length || avail < 1200) { SK.save(); return false; }
    const itype = interceptTypeFor({ origin: inv.from, target: inv.target });
    const idef = SK.BATTLE_TYPES[itype] || SK.BATTLE_TYPES.plain;
    const keep = Math.max(600, Math.round(avail * 0.35));      // 성에 남길 병력
    const budget = Math.max(0, avail - keep);
    const pickN = Math.min(gens.length, 6);
    const per = Math.max(300, Math.min(3000, Math.floor(budget / pickN / 100) * 100));
    const send = Math.min(budget, per * pickN);
    const foe = SK.factionInfo(inv.faction);
    SK.modal({
      kicker: `${c.name} 길목 · ${SK.factionName(inv.faction)}의 침공`,
      title: `길목 요격전 — ${idef.name}`,
      body: `<div class="march-event">
        <div class="me-flag" style="background:${foe.color}">${SK.markOf(foe)}</div>
        <p>적이 <b>${josa(c.name, 'euro')}</b> 오는 길목에서 우리 수비대와 마주쳤습니다. 성문을 닫기 전에 길에서 먼저 맞붙습니다. <b>${idef.desc}</b></p>
        <div class="me-nums"><span>적 침공군 <b>${fmt(inv.troops)}</b></span><span>나갈 수비병 <b>${fmt(send)}</b></span><span>성에 남는 병력 <b>${fmt(avail - send)}</b></span></div>
        <p class="me-note">${idef.skill || ''} 이기면 <b>성벽 피해 없이</b> 침공이 꺾입니다. 지면 살아남은 병력이 성으로 돌아가, 줄어든 적과 수성전을 치릅니다.</p>
      </div>`,
      actions: [{ label: `길목 요격전 — ${fmt(send)} 출진`, primary: true, onClick: () => {
        const units = [];
        gens.slice(0, pickN).forEach((h) => {
          const room = budget - units.reduce((a, u) => a + u.troops, 0);
          if (room < 300) return;
          units.push({ kind: 'hero', uid: h.uid, troops: Math.min(SK.troopCapOf(h), per, room) });
        });
        let rest = budget - units.reduce((a, u) => a + u.troops, 0);
        let guard = 0;
        while (rest >= 500 && units.length < 8 && guard++ < 8) {
          const t = Math.min(2000, rest);
          units.push({ kind: 'regiment', cls: 'changbyung', name: `${c.name} 수비병`, troops: t });
          rest -= t;
        }
        const total = units.reduce((a, u) => a + u.troops, 0);
        if (!units.length || total <= 0) { SK.toast('요격에 나갈 병력이 없습니다 — 성문에서 지킵니다.'); return; }
        ts.troops = Math.max(0, avail - total);
        SK.save();
        SK.startBattle({
          origin: inv.target, targetId: inv.target, type: itype, units,
          intercept: { name: `${SK.CITY[inv.from] ? SK.CITY[inv.from].name : '적 성'} → ${c.name} 길목`,
            troops: inv.troops, faction: inv.faction, from: inv.from, genIds: inv.genIds || [], invasion: inv },
        });
      } }],
      dismissible: false,
    });
    return true;
  }
  SK.openInvasionIntercept = openInvasionIntercept;

  /* ══════════════════════════════════════════════════════════════
     v6.12 — 길목 요격전 관전/자동결산 (군단 위임 성 포함)
     · 수성전뿐 아니라 성 밖 길목에서 벌어지는 필드 교전도 [관전하기]·[자동결산]으로 고른다.
     · 군단 성은 총도독이 수비병을 내보내고, 플레이어는 지켜보거나 결과만 받는다.
     ══════════════════════════════════════════════════════════════ */
  function launchInvasionIntercept(inv, opts) {
    const s = SK.state;
    const ts = s && inv && s.cities[inv.target];
    const c = CITY[inv.target];
    if (!ts || !c) return false;
    const gens = cityGens(inv.target).slice()
      .sort((a, b) => ((b.tong * 0.6 + b.wu * 0.4) - (a.tong * 0.6 + a.wu * 0.4)));
    const avail = Math.floor(ts.troops || 0);
    if (!gens.length || avail < 1200) return false;
    const itype = interceptTypeFor({ origin: inv.from, target: inv.target });
    const keep = Math.max(600, Math.round(avail * 0.35));
    const budget = Math.max(0, avail - keep);
    const pickN = Math.min(gens.length, 6);
    const per = Math.max(300, Math.min(3000, Math.floor(budget / pickN / 100) * 100));
    const units = [];
    gens.slice(0, pickN).forEach((h) => {
      const room = budget - units.reduce((a, u) => a + u.troops, 0);
      if (room < 300) return;
      units.push({ kind: 'hero', uid: h.uid, troops: Math.min(SK.troopCapOf(h), per, room) });
    });
    let rest = budget - units.reduce((a, u) => a + u.troops, 0);
    let guard = 0;
    while (rest >= 500 && units.length < 8 && guard++ < 8) {
      const t = Math.min(2000, rest);
      units.push({ kind: 'regiment', cls: 'changbyung', name: `${c.name} 수비병`, troops: t });
      rest -= t;
    }
    const total = units.reduce((a, u) => a + u.troops, 0);
    if (!units.length || total <= 0) return false;
    ts.troops = Math.max(0, avail - total);
    SK.save();
    SK.startBattle({
      origin: inv.target, targetId: inv.target, type: itype, units,
      spectate: !!(opts && opts.spectate), skip: !!(opts && opts.skip),
      intercept: { name: `${SK.CITY[inv.from] ? SK.CITY[inv.from].name : '적 성'} → ${c.name} 길목`,
        troops: inv.troops, faction: inv.faction, from: inv.from, genIds: inv.genIds || [], invasion: inv },
    });
    return true;
  }
  SK.launchInvasionIntercept = launchInvasionIntercept;

  function openPendingInvasion() {
    const s = SK.state;
    if (!s || !s.pendingInvasion) return;
    if (document.querySelector('#modal-root .modal-layer')) return;
    const inv = s.pendingInvasion;
    const ts = s.cities[inv.target];
    if (!ts || ts.owner !== PF()) { s.pendingInvasion = null; SK.save(); setTimeout(() => { if (SK.chainPendingEvents) SK.chainPendingEvents(); }, 160); return; }
    const c = CITY[inv.target];
    const f = SK.factionInfo(inv.faction);
    const gens = cityGens(inv.target);
    /* v5.88 — 군단 위임 성은 플레이어에게 지원을 청하지 않는다. 총도독이 성을 스스로 지킨다. */
    const invCorps = corpsOfCity(inv.target);
    if (invCorps) {
      const govHero = invCorps.governorId ? (s.heroes || []).find((h) => h.uid === invCorps.governorId) : null;
      SK.modal({
        kicker: `${c.name} · 군단 위임`,
        title: '총도독 전쟁 — 관전하시겠습니까?',
        body: `<div class="invasion-card">
          <h4>${SK.josa(f.name, 'i')} ${SK.josa(c.name, 'euro')} 진군했습니다</h4>
          <p><b>${invCorps.name}</b>${govHero ? ` (총도독 ${govHero.name})` : ''}에 맡긴 성이라 <b>지원 요청을 띄우지 않습니다</b> — 총도독이 주둔 장수·수비병으로 성을 직접 지킵니다.</p>
          <div class="invasion-nums"><span>적 병력 <b>${fmt(inv.troops)}</b></span><span>우리 수비병 <b>${fmt(ts.troops)}</b></span><span>성벽 <b>${Math.round(ts.def)}</b></span><span>주둔 장수 <b>${gens.length}명</b></span></div>
          <p class="talent-note"><b>[관전하기]</b> — AI 자동전투로만 진행됩니다. <b>직접 조작은 불가능</b>합니다(관전 전용 배너가 뜨고 명령 버튼이 잠깁니다).<br><b>[건너뛰기]</b> — 전장을 지켜보지 않고 결과만 빠르게 자동 결산합니다(같은 전투 엔진).</p>
          ${(gens.length && (ts.troops || 0) >= 1200) ? '<p class="talent-note"><b>[길목 요격]</b> — 성문을 닫기 전에 수비병을 길목에 내보내 먼저 맞습니다. 이기면 성벽 피해 없이 침공이 꺾입니다. 관전과 자동결산을 모두 고를 수 있습니다.</p>' : ''}
          <p class="talent-note">직접 지휘·철수·요격을 하려면 이 성을 군단에서 빼 직할로 회수한 뒤 다음 침공부터 고르면 됩니다.</p>
        </div>`,
        actions: [
          { label: '건너뛰기 (자동 결산)', onClick: () => { setTimeout(() => startDefense(inv, null, { skip: true }), 80); } },
          (gens.length && (ts.troops || 0) >= 1200) ? { label: '길목 요격 — 자동결산', onClick: () => {
            s.pendingInvasion = null; SK.save();
            setTimeout(() => { if (!launchInvasionIntercept(inv, { skip: true })) startDefense(inv, null, { skip: true }); }, 80);
          } } : null,
          (gens.length && (ts.troops || 0) >= 1200) ? { label: '길목 요격 — 관전', onClick: () => {
            s.pendingInvasion = null; SK.save();
            setTimeout(() => { if (!launchInvasionIntercept(inv, { spectate: true })) startDefense(inv, null, { spectate: true }); }, 80);
          } } : null,
          { label: '관전하기 (수성전)', primary: true, onClick: () => { setTimeout(() => startDefense(inv, null, { spectate: true }), 80); } },
        ].filter(Boolean),
        dismissible: false,
      });
      return;
    }
    /* v5.33 — 이미 요격 출진에서 진 침공이면 선택 창을 건너뛰고 수성전 배치로 바로 간다 */
    if (inv.intercepted) {
      setTimeout(() => { if (SK.openDefenseDeploy) SK.openDefenseDeploy(inv); }, 140);
      return;
    }
    /* v5.80 — 맞공격: 우리 군이 이미 그 적 성으로 가고 있으면, 성 공방전 대신 길목 야전 */
    const clashMarch = (s.marches || []).find((mm) => mm && mm.origin === inv.target && mm.target === inv.from
      && (mm.units || []).length && !mm.clash);
    if (clashMarch) {
      clashMarch.clash = { from: inv.from, troops: Math.round(inv.troops || 0), faction: inv.faction, inv };
      clashMarch.interceptType = SK.interceptTypeFor ? SK.interceptTypeFor(clashMarch) : 'plain';
      s.pendingInvasion = null;
      marchQueuePush(s, 'clash', clashMarch.id);
      SK.save();
      setTimeout(() => {
        if (SK.promoteMarchQueue) SK.promoteMarchQueue(s);
        if (s.pendingMarch && SK.openPendingMarch) SK.openPendingMarch();
      }, 260);
      return;
    }
    /* v5.89 — 수성전 앞 길목 요격전 80% (성 밖에서 먼저 맞는다) */
    if (openInvasionIntercept(inv)) return;
    /* v5.29 — 같은 달에 더 들어오는 침공이 있으면 미리 알린다 */
    const more = (s.invasionQueue || []).filter((q) => q && s.cities[q.target]);
    const moreLine = more.length ? `<div class="rfg-tip"><b>뒤이을 침공 ${more.length}곳</b><span>${more.map((q) => `${CITY[q.target].name}(${SK.factionName(q.faction)} ${fmt(q.troops)})`).join(' · ')} — 이 수성전을 마치면 이어서 벌어집니다</span></div>` : '';
    /* v5.9 — 옆 성에서 원군을 보낼 수 있는가 */
    const near = reinforceNeighbors(inv.target);
    const rfgAll = (s.reinforce && s.reinforce.target === inv.target) ? s.reinforce : null;
    /* v5.88 — 지원군도 1칸에 한 달. 아직 길에 있으면 이번 수성전에는 합류하지 못한다 */
    const rfgReady = !!(rfgAll && (!rfgAll.arriveTurn || Number(rfgAll.arriveTurn) <= Number(s.turn || 1)));
    const rfg = rfgReady ? rfgAll : null;
    const rfgTroops = rfg ? rfg.units.reduce((a, u) => a + (u.troops || 0), 0) : 0;
    const rfgGens = rfg ? rfg.units.filter((u) => u.uid).length : 0;
    const rfgWait = (!rfgReady && rfgAll) ? Math.max(1, Number(rfgAll.arriveTurn || 0) - Number(s.turn || 1)) : 0;
    const woundNow = Math.round(ts.wounded || 0);
    SK.modal({
      kicker: `${c.name} 위급`, title: `${SK.factionName(inv.faction)}의 침공`,
      body: `<div class="invasion-card">
        <h4>${SK.josa(f.name, 'i')} ${SK.josa(c.name, 'euro')} 진군했습니다</h4>
        ${gens.length <= 1 ? `<div class="sk-defense-warn">⚠ 방어 장수 부족 — 이 성에 주둔한 장수가 <b>${gens.length}명</b>입니다. 수성전에 설 장수가 거의 없습니다. 옆 성에서 [지원군 파견]을 보내거나, [철수]로 병력을 빼 두십시오.</div>` : ''}
        <p>한 달 전 첩보대로 적이 움직였습니다. 성을 지킬지, 병력을 빼고 성을 내줄지 정하십시오. 강제로 성을 잃지는 않습니다.</p>
        ${moreLine}
        <div class="invasion-nums"><span>적 병력 <b>${fmt(inv.troops)}</b></span><span>우리 수비병 <b>${fmt(ts.troops)}</b></span><span>성벽 <b>${Math.round(ts.def)}</b></span><span>주둔 장수 <b>${gens.length}명</b></span>${woundNow ? `<span>부상병 <b>${fmt(woundNow)}</b></span>` : ''}</div>
        ${rfg ? `<div class="rfg-ready"><b>${CITY[rfg.from].name} 원군 대기</b><span>병력 ${fmt(rfgTroops)}${rfgGens ? ` · 장수 ${rfgGens}명` : ''} — 수성전에 함께 들어갑니다</span></div>`
          : rfgAll ? `<div class="rfg-tip"><b>${CITY[rfgAll.from].name} 원군 이동 중 — ${rfgWait}개월 뒤 도착</b><span>거리를 건너는 중이라 <b>이번 [수성전]에는 합류하지 못합니다</b>. [성에서 기다리기]로 한 달 미루면 원군과 함께 싸웁니다.</span></div>`
          : (near.length ? `<div class="rfg-tip"><b>지원군을 보낼 수 있습니다</b><span>${near.map((o) => `${o.name}(${o.via}·${fmt(o.troops)})`).join(' · ')} — 보내도 1개월이 걸려 다음 달에 도착합니다</span></div>` : '')}
        <p class="talent-note">[수성전] — 격자 전장에서 성을 지킵니다. 출진 장수(최대 10명)와 자리(외성·망루·내성)를 먼저 고릅니다. 이기면 적을 물리치고, 지면 성을 잃고 남은 병력·장수는 가까운 내 성으로 물러납니다.</p>
        <p class="talent-note">[요격 출진] — 성 밖 길목으로 나가 적을 먼저 맞아 싸웁니다. 이기면 <b>성벽 피해 없이</b> 침공을 꺾고 적 잔여 병력은 출발 성으로 쫓겨납니다. 지면 살아남은 병력이 성으로 돌아오고, 줄어든 적과 수성전을 치릅니다. 병력 1,200 이상이 필요합니다.</p>
        <p class="talent-note">[성에서 기다리기] — 싸우지 않고 성문을 걸어 잠급니다. 적은 다음 달 성 아래에 닿고, 수성전도 다음 달로 미뤄집니다 — 그동안 징병·원군·내 정비를 할 수 있습니다.</p>
        <p class="talent-note">[철수] — 싸우지 않고 병력 85%와 장수를 가까운 내 성으로 빼고 성을 내줍니다.</p>
      </div>`,
      actions: [
        { label: '철수', onClick: () => surrenderCity(inv) },
        near.length || rfg ? { label: rfg ? '지원군 다시' : '지원군 파견', onClick: () => { if (rfg) { cancelReinforce(); } setTimeout(() => openReinforce(inv.target), 140); } } : null,
        (gens.length && (ts.troops || 0) >= 1200 && !inv.intercepted) ? { label: '요격 출진', onClick: () => { setTimeout(() => openInterceptSortie(inv), 160); } } : null,
        { label: '성에서 기다리기', onClick: () => deferSiege(inv) },
        { label: rfg ? '수성전 (원군 합류)' : '수성전', primary: true, onClick: () => { setTimeout(() => openDefenseDeploy(inv), 140); } },
      ].filter(Boolean),
      dismissible: false,
    });
  }
  SK.openPendingInvasion = openPendingInvasion;

  function startDefense(inv, plan, extra) {
    const s = SK.state;
    const units = (plan && plan.units && plan.units.length) ? plan.units : defenseUnits(inv.target);
    if (!units.length) {
      SK.toast('지킬 병력이 없습니다 — 철수합니다.');
      surrenderCity(inv);
      return;
    }
    const from = s.cities[inv.from] || {};
    /* v5.9 — 인접 성에서 보낸 원군을 수비 부대에 합류시킨다 */
    const rfgRaw = (s.reinforce && s.reinforce.target === inv.target) ? s.reinforce : null;
    /* v5.88 — 도착 턴이 지난 원군만 합류한다 (1칸 = 1개월) */
    const rfg = (rfgRaw && (!rfgRaw.arriveTurn || Number(rfgRaw.arriveTurn) <= Number(s.turn || 1))) ? rfgRaw : null;
    const all = rfg ? units.concat(rfg.units.map((u) => Object.assign({}, u, { rfg: 1 }))) : units;
    s.pendingInvasion = null;
    SK.save();
    SK.startBattle({
      origin: inv.target, targetId: inv.target, type: 'defense', units: all,
      /* v5.89 — 총도독 위임 성의 [관전하기] / [건너뛰기] */
      spectate: !!(extra && extra.spectate),
      skip: !!(extra && extra.skip),
      /* v5.33 — 요격전에서 살아남은 적 부대 편성을 그대로 넘긴다 (병종이 새로 뽑히지 않게) */
      defense: { faction: inv.faction, troops: inv.troops, from: inv.from, genIds: (inv.genIds && inv.genIds.length ? inv.genIds : ((from.genIds || []).length > 1 ? (from.genIds || []).slice(0, Math.min(6, (from.genIds || []).length - 1)) : (from.genIds || []).slice(0, 1))),
        survivingEnemies: inv.survivingEnemies || null },
      reinforce: rfg,
      /* v5.21 — 고르지 않아 성에 남긴 예비 병력 (이기면 성에 그대로 남는다) */
      reserve: (plan && plan.reserve) || 0,
    });
  }
  SK.startDefense = startDefense;

  /* ══════════════════════════════════════════════════════════════
     v5.21 — 수성전 배치: 최대 10명 출진 장수를 고르고 각자 설 자리를 정한다.
     · 외성(1중 성벽 안쪽 마당) · 망루(좌·우 망루) · 내성(2중 성벽·본진 앞)
     · 고르지 않은 장수의 병력과 10부대를 넘는 병력은 성에 남아 예비대가 된다
     ══════════════════════════════════════════════════════════════ */
  const DEF_ZONES = [
    { key: 'wall', name: '외성', mark: '성', desc: '1중 성벽 안쪽 마당 — 성문 앞을 막는다' },
    { key: 'tower', name: '망루', mark: '루', desc: '좌·우 망루 — 궁수·연노병이 성 밖을 쏜다' },
    { key: 'keep', name: '내성', mark: '내', desc: '성 안쪽 마지막 방어선 — 보조 병과는 성벽 바로 뒤 후방에서 지원' },
  ];
  function defZoneDefault(h) {
    const c = h && h.cls;
    if (c === 'gungsu' || c === 'yeonnobyung' || c === 'gunggi' || c === 'balseokcha' || c === 'pocha') return 'tower';
    if (c === 'chaeksa' || c === 'pungsusa' || c === 'dosa' || c === 'gunakdae' || c === 'muhui') return 'keep';
    return 'wall';
  }
  /* 고른 장수·자리로 부대를 짠다. 남는 부대 자리(최대 10부대)는 수비병 부대로 채운다 */
  function buildDefensePlan(cityId, pick, zones) {
    const s = SK.state;
    const st = s.cities[cityId];
    const avail = Math.floor(st.troops || 0);
    const MAXU = 10;
    const chosen = pick.map((uid) => s.heroes.find((h) => h.uid === uid)).filter(Boolean);
    const units = [];
    const used = () => units.reduce((a, u) => a + u.troops, 0);
    if (chosen.length) {
      const reserveSlots = Math.max(0, Math.min(3, MAXU - chosen.length));   // 수비병 부대 몫
      const per = Math.max(400, Math.round(avail / (chosen.length + reserveSlots) / 100) * 100);
      chosen.forEach((h) => {
        const room = avail - used();
        if (room < 300) return;
        const t = Math.min(SK.troopCapOf(h), per, room);
        units.push({ kind: 'hero', uid: h.uid, troops: t, zone: zones[h.uid] || defZoneDefault(h) });
      });
    }
    let rest = avail - used();
    let guard = 0;
    while (rest >= 500 && units.length < (chosen.length ? MAXU - 1 : 8) && guard++ < 10) {
      const t = Math.min(2000, rest);
      units.push({ kind: 'regiment', cls: 'changbyung', name: `${CITY[cityId].name} 수비병`, troops: t, zone: 'wall' });
      rest -= t;
    }
    return { units, reserve: Math.max(0, rest) };
  }
  function openDefenseDeploy(inv) {
    const s = SK.state;
    const cityId = inv.target;
    /* v6.14e — 군단 위임 성은 어떤 경로로 불려도 수동 배치 창을 띄우지 않는다.
       (위임 = 총도독이 지휘 — 배치 창이 뜨면 위임한 성에 직접 명령을 하라는 뜻이 된다) */
    if (inv && SK.corpsOfCity && SK.corpsOfCity(cityId)) {
      if (SK.startDefense) setTimeout(() => SK.startDefense(inv, null, { skip: true }), 120);
      return;
    }
    const c = CITY[cityId];
    const st = s.cities[cityId];
    const f = SK.factionInfo(inv.faction);
    const gens = cityGens(cityId).slice().sort((a, b) => (b.tong * 0.6 + b.wu * 0.4) - (a.tong * 0.6 + a.wu * 0.4));
    const rfg = (s.reinforce && s.reinforce.target === cityId) ? s.reinforce : null;
    const rfgIds = rfg ? (rfg.units || []).map((u) => u.uid).filter(Boolean) : [];
    const pool = gens.filter((h) => rfgIds.indexOf(h.uid) < 0);
    const MAXH = 10;
    const zones = {};
    pool.forEach((h) => { zones[h.uid] = defZoneDefault(h); });
    let pick = pool.slice(0, MAXH).map((h) => h.uid);
    const rfgTroops = rfg ? rfg.units.reduce((a, u) => a + (u.troops || 0), 0) : 0;
    const rfgGens = rfg ? rfg.units.filter((u) => u.uid).length : 0;

    const rowsHTML = () => pool.map((h) => {
      const on = pick.indexOf(h.uid) >= 0;
      const z = zones[h.uid] || defZoneDefault(h);
      return `<div class="def-row ${on ? 'on' : ''}" data-uid="${h.uid}">
        <img class="dr-pt ${SK.tcls(h)}" src="${SK.ptSrc(h.portrait)}" alt="">
        <div class="dr-main"><b>${h.name}</b><span>${SK.classTitle(h.cls, h.lv)} · Lv.${h.lv} · 통 ${h.tong} 무 ${h.wu}</span></div>
        <div class="dr-zones">${DEF_ZONES.map((zz) => `<button type="button" class="dz ${on && z === zz.key ? 'on' : ''}" data-z="${zz.key}" title="${zz.desc}">${zz.name}</button>`).join('')}</div>
        <button type="button" class="dr-toggle ${on ? 'on' : ''}" data-t="1" aria-label="출진">${on ? '출진' : '대기'}</button>
      </div>`;
    }).join('') || '<p class="empty-gens">주둔 장수가 없습니다. 수비병 부대만으로 성을 지킵니다.</p>';

    const summaryHTML = () => {
      const plan = buildDefensePlan(cityId, pick, zones);
      const heroN = plan.units.filter((u) => u.kind === 'hero').length;
      const regN = plan.units.length - heroN;
      const total = plan.units.reduce((a, u) => a + u.troops, 0);
      const byZone = { wall: 0, tower: 0, keep: 0 };
      plan.units.forEach((u) => { byZone[u.zone] = (byZone[u.zone] || 0) + 1; });
      return `<div class="def-sum">
        <div><span>출진 장수</span><b>${heroN} / ${MAXH}명</b></div>
        <div><span>수비병 부대</span><b>${regN}부대</b></div>
        <div><span>출진 병력</span><b>${fmt(total)}</b></div>
        <div><span>성에 남는 예비</span><b>${fmt(plan.reserve)}</b></div>
        <div><span>자리</span><b>외성 ${byZone.wall} · 망루 ${byZone.tower} · 내성 ${byZone.keep}</b></div>
      </div>`;
    };

    const m = SK.modal({
      kicker: `${c.name} 수성전 · ${SK.factionName(inv.faction)}의 침공`,
      title: '누가 어디서 지킬까',
      wide: true,
      body: `<div class="def-prep">
        <div class="invasion-nums"><span>적 병력 <b>${fmt(inv.troops)}</b></span><span>우리 수비병 <b>${fmt(st.troops)}</b></span><span>성벽 <b>${Math.round(st.def)}</b></span>${st.wounded ? `<span>부상병 <b>${fmt(Math.round(st.wounded))}</b></span>` : ''}</div>
        ${gens.length <= 1 ? `<div class="sk-defense-warn">⚠ 방어 장수 부족 — 주둔 장수가 ${gens.length}명입니다. 고를 장수가 없어 수비병 부대만으로 성벽을 지켜야 합니다.</div>` : ''}
        ${rfg ? `<div class="rfg-ready"><b>${CITY[rfg.from].name} 원군</b><span>병력 ${fmt(rfgTroops)}${rfgGens ? ` · 장수 ${rfgGens}명` : ''} — 함께 들어갑니다</span></div>` : ''}
        <p class="deploy-tip">출진할 장수를 고르고, 각자 설 자리를 정하세요. <b>외성</b>은 성문 안쪽 마당을 막고, <b>망루</b>는 좌우 망루에서 성 밖 적을 쏘며, <b>내성</b>은 마지막 방어선입니다 — 책사·풍수사·군악대 같은 보조 병과는 여기 서면 성벽 바로 뒤 후방에 자리해 1턴부터 성벽의 아군을 회복·지원합니다. 고르지 않은 장수의 병력은 성에 남아 예비대가 됩니다.</p>
        <div class="def-list" id="def-list">${rowsHTML()}</div>
        <div id="def-sum">${summaryHTML()}</div>
      </div>`,
      actions: [
        { label: '철수', onClick: () => surrenderCity(inv) },
        { label: '수성전 시작', primary: true, onClick: () => {
          const plan = buildDefensePlan(cityId, pick, zones);
          startDefense(inv, plan);
        } },
      ],
      dismissible: false,
    });
    const paint = () => {
      const list = m.el.querySelector('#def-list');
      if (list) list.innerHTML = rowsHTML();
      const sum = m.el.querySelector('#def-sum');
      if (sum) sum.innerHTML = summaryHTML();
      bind();
    };
    const bind = () => {
      m.el.querySelectorAll('.def-row').forEach((row) => {
        const uid = row.dataset.uid;
        row.querySelectorAll('.dz').forEach((b) => {
          b.onclick = (e) => {
            e.stopPropagation();
            if (pick.indexOf(uid) < 0) { SK.toast('먼저 출진을 켜십시오.'); return; }
            zones[uid] = b.dataset.z;
            paint();
          };
        });
        const tg = row.querySelector('.dr-toggle');
        if (tg) tg.onclick = (e) => {
          e.stopPropagation();
          const i = pick.indexOf(uid);
          if (i >= 0) pick.splice(i, 1);
          else {
            if (pick.length >= MAXH) { SK.toast(`출진 장수는 ${MAXH}명까지입니다.`); return; }
            pick.push(uid);
          }
          paint();
        };
      });
    };
    bind();
  }
  SK.openDefenseDeploy = openDefenseDeploy;

  /* 지원군 편성을 취소하고 원래 성으로 되돌린다 */
  function cancelReinforce() {
    const s = SK.state;
    const r = s.reinforce;
    if (!r) return;
    const home = s.cities[r.from];
    const back = (r.units || []).reduce((a, u) => a + (u.troops || 0), 0);
    if (home) home.troops = Math.min(cityCap(home), Math.round(home.troops || 0) + back);
    (r.units || []).forEach((u) => {
      if (!u.uid) return;
      const h = s.heroes.find((x) => x.uid === u.uid);
      if (h) delete h.rfgTo;
    });
    s.reinforce = null;
    SK.save();
  }
  SK.cancelReinforce = cancelReinforce;

  function surrenderCity(inv) {
    const s = SK.state;
    const c = CITY[inv.target];
    if (s.reinforce && s.reinforce.target === inv.target) cancelReinforce();
    const ts = s.cities[inv.target];
    const survivors = Math.round((ts.troops || 0) * 0.85);
    const res = loseCity(inv.target, inv.faction, {
      troops: survivors,
      garrison: Math.max(600, Math.round(inv.troops * 0.5)),
      genIds: (s.cities[inv.from] || {}).genIds || [],
    });
    s.pendingInvasion = null;
    s.fame = Math.max(0, (s.fame || 0) - 8);
    SK.save();
    SK.refreshHud();
    SK.showMap();
    if (window.SKMap) { try { SKMap.refresh(); } catch (e) { /* ignore */ } }
    /* v5.29 — 철수로 한 침공을 닫았으면 대기 중인 다음 침공을 이어서 연다 */
    setTimeout(() => { if (SK.chainPendingEvents) SK.chainPendingEvents(); }, 700);
    /* v5.20 — 마지막 성을 '철수'로 내주면 도시 0·수도 null인 채로 게임이 계속 돌던 문제.
       남은 원정대가 있으면 배수진을, 없으면 패망을 바로 연다. */
    const left = SK.CITY_LIST.filter((x) => s.cities[x.id].owner === PF()).length;
    if (!left) {
      const army = (s.marches || []).filter((m) => (m.units || []).some((u) => u.uid && u.troops > 0));
      if (army.length && SK.openLastStand) {
        SK.modal({
          kicker: '천하 패배 직전', title: '마지막 성을 내주었습니다',
          body: `<div class="result-modal lose"><div class="rm-seal">망</div>
            <p class="rm-line">성을 모두 내주었지만 밖에 나가 있던 원정 주력 <b>${army.length}부대</b>가 살아 있습니다.</p>
            <p class="rm-note">유랑군이 되어 성 하나를 되찾는 <b>배수진</b>에 한 번 도전할 수 있습니다.</p></div>`,
          actions: [{ label: '패망을 받아들인다', onClick: () => SK.gameOver('유랑군이 길에서 흩어졌습니다.') },
            { label: '유랑군 배수진', primary: true, onClick: () => SK.openLastStand() }],
          dismissible: false,
        });
        return;
      }
      SK.gameOver('마지막 성을 내주어 천하를 잃었습니다.');
      return;
    }
    SK.modal({
      kicker: '철수', title: `${SK.josa(c.name, 'eul')} 내주었습니다`,
      body: `<div class="result-modal lose"><div class="rm-seal">퇴</div>
        <p class="rm-line">싸우지 않고 병력과 장수를 빼냈습니다.${res.refuge ? ` 병력 ${fmt(res.moved)}과 장수들이 <b>${josa(CITY[res.refuge].name, 'euro')}</b> 물러났습니다.` : ''}</p>
        <p class="rm-note">명성 −8 · 군량과 금은 그대로입니다.</p></div>`,
      actions: [{ label: '지도로', primary: true }],
    });
    SK.sfx.play('defeat');
  }
  SK.surrenderCity = surrenderCity;

  /* ───────────── 다음 달 ───────────── */
  const MONTH_EVENTS = [
    { title: '풍년', hanja: '풍', text: '들녘마다 곡식이 익어 창고가 넘칩니다.',
      apply(s) { const v = 400 + Math.floor(Math.random() * 400); s.food += v; return `군량 +${fmt(v)}`; } },
    { title: '대상인 방문', hanja: '상', text: '서역 대상인이 값진 물건을 두고 갔습니다.',
      apply(s) { const v = 300 + Math.floor(Math.random() * 300); s.gold += v; return `금 +${fmt(v)}`; } },
    { title: '재야의 소문', hanja: '현', text: '재야에 뛰어난 인재가 숨어 있다는 소문이 돕니다.',
      apply(s) { s.talentLuck = 2; return '다음 인재 탐색에 상급 인재 등장'; } },
    { title: '성벽 보수', hanja: '벽', text: '백성들이 스스로 성벽을 손봤습니다.',
      apply(s) { let n = 0; SK.CITY_LIST.forEach((c) => { const st = s.cities[c.id]; if (st.owner === PF() && st.def < 100) { st.def = clamp(st.def + 4, 0, 100); n += 1; } }); return n ? '전 거점 성벽 +4' : '성벽이 이미 완벽'; } },
    { title: '유민 유입', hanja: '민', text: '전란을 피해 백성이 몰려와 병사로 나섰습니다.',
      apply(s) { SK.CITY_LIST.forEach((c) => { const st = s.cities[c.id]; if (st.owner === PF()) st.troops = clamp(st.troops + 400, 0, cityCap(st)); }); return '전 거점 수비병 +400'; } },
    { title: '마을 축제', hanja: '락', text: '마을마다 풍악이 울리고 민심이 흡족합니다.',
      apply(s) { SK.CITY_LIST.forEach((c) => { const st = s.cities[c.id]; if (st.owner === PF()) st.loyalty = clamp(st.loyalty + 3, 0, 100); }); return '전 거점 민심 +3'; } },
  ];

  /* ══════════════════════════════════════════════════════════════
     v5.8 — 달 포대 선택지 이벤트
     달이 바뀔 때 일정 확률로 2~3개 선택지가 있는 사건이 열린다
     (상단 방문 · 홍수·역병 구제 · 재야 명장 소문)
     ══════════════════════════════════════════════════════════════ */
  function pickChoiceTreasure(s) {
    const owned = new Set(s.treasures || []);
    s.heroes.forEach((h) => Object.values(h.equip || {}).forEach((id) => owned.add(id)));
    const pool = SK.TREASURES.filter((t) => !owned.has(t.id) && treasureOpen(t) && (t.grade === '희귀' || t.grade === '영웅'));
    return pool.length ? SK.rollTreasureFrom(pool, { grades: ['희귀', '영웅'], source: 'choice' }) : null;
  }
  function ownedCitySample(s, n) {
    const list = SK.CITY_LIST.filter((c) => s.cities[c.id].owner === PF());
    const out = [];
    while (list.length && out.length < n) out.push(list.splice(Math.floor(Math.random() * list.length), 1)[0]);
    return out;
  }
  function choiceTalentPool(s, loose) {
    const grp = poolGroupOf(PF());
    const region = grp === '한국' ? '한국' : '중국';
    /* v5.32 — 돌발 선택지의 인재 제안도 소속 있는 장수를 재야로 데려오지 않는다 */
    const used = garrisonedIds(s);
    const lordSet = SK.lordNameSet(s);
    /* v5.63 — runWanderers와 같은 두 단계: 같은 계열 → 같은 권역(중국↔한국) */
    return SK.GENERALS.filter((g) => {
      if (!g || used.has(g.id) || !SK.debutOk(g, eraYearOf(s)) || SK.isDead(g.id, g.name)) return false;
      if (SK.isLordOnly(g, lordSet)) return false;
      const gg = genPoolGroup(g);
      return loose ? ((gg === '한국') === (region === '한국')) : gg === grp;
    });
  }
  /* v5.63 — 뽑을 인재가 정말 없으면 null (빈 팝업을 띄우지 않는다) */
  function pickChoiceTalent(s) {
    let pool = choiceTalentPool(s, false);
    if (!pool.length) pool = choiceTalentPool(s, true);
    if (!pool.length) return null;
    pool.sort((a, b) => SK.genScore(b) - SK.genScore(a));
    const top = pool.slice(0, Math.min(3, pool.length));
    return top[Math.floor(Math.random() * top.length)] || null;
  }
  SK.pickChoiceTalent = pickChoiceTalent;
  SK.choiceTalentPool = choiceTalentPool;
  function rollChoiceEvent(s, forceKind) {
    if (s && s.tutorial) return null;   // v5.98 — 튜토리얼은 선택지 사건 없이 4단계만
    if ((s.turn || 1) < 3) return null;
    if (!forceKind && Math.random() > 0.45) return null;
    const cap = CITY[s.playerCapital] || CITY[s.lastCity] || { name: '본성' };
    const kinds = ['merchant', 'disaster', 'talent'];
    const kind = forceKind || kinds[Math.floor(Math.random() * kinds.length)];
    if (kind === 'merchant') {
      const t = pickChoiceTreasure(s);
      const price = t ? (t.grade === '영웅' ? 900 : 600) : 0;
      return {
        id: 'merchant', seal: '商', title: '상단이 찾아왔다',
        text: t ? `서역 상단이 ${cap.name}에 들렀습니다. “값은 비싸도 물건은 확실합니다.” — ${t.grade} 등급 ${t.name}` : `서역 상단이 ${cap.name}에 들렀지만, 이번엔 살 만한 물건이 없습니다.`,
        options: [
          { label: t ? `보물을 산다 — 금 ${fmt(price)}` : '살 만한 물건이 없다', sub: t ? `${t.name} · ${t.effect}` : '이번 상단은 그냥 지나갑니다', disabled: !t || (s.gold || 0) < price,
            run: () => { if (!t) return '상단을 보냈습니다.'; s.gold -= price; s.treasures.push(t.id); s.fame += 2;
              SK.sfx.play('coin'); return `금 ${fmt(price)}을 주고 ${josa(t.name, 'eul')} 샀습니다. 보관함에 넣었습니다. 명성 +2`; } },
          { label: '그냥 보낸다', sub: '금을 아끼고 명성만 조금 챙깁니다',
            run: () => { s.fame += 1; return '값이 비싸 사지 않았습니다. 명성 +1.'; } },
        ],
      };
    }
    if (kind === 'disaster') {
      const cities = ownedCitySample(s, 2);
      const names = cities.map((c) => c.name).join(' · ');
      const gold = 400, food = 300;
      return {
        id: 'disaster', seal: '災', title: '홍수와 역병',
        text: `${names}에 큰비가 내리고 역병이 들었습니다. 곳간을 열어 백성을 구제할지, 아껴 군량을 지킬지 정해야 합니다.`,
        options: [
          { label: `구제한다 — 금 ${fmt(gold)} · 군량 ${fmt(food)}`, sub: '민심과 인구를 지킵니다', disabled: (s.gold || 0) < gold || (s.food || 0) < food,
            run: () => { s.gold -= gold; s.food -= food;
              cities.forEach((c) => { const st = s.cities[c.id]; st.loyalty = clamp(st.loyalty + 7, 0, 100); st.pop += Math.round(c.basePop || st.pop * 0.01); });
              s.fame += 4; SK.sfx.play('ui');
              return `${names}에 곡식을 풀고 의원을 보냈습니다. 민심 +7씩 · 명성 +4.`; } },
          { label: '아껴서 넘긴다', sub: '금과 군량을 지키지만 민심이 상합니다',
            run: () => { cities.forEach((c) => { const st = s.cities[c.id]; st.loyalty = clamp(st.loyalty - 7, 0, 100); st.pop = Math.max(6000, Math.round(st.pop * 0.97)); });
              s.fame = Math.max(0, s.fame - 2);
              return `${names}의 민심이 흔들렸습니다. 민심 −7 · 인구 −3% · 명성 −2.`; } },
        ],
      };
    }
    const g = pickChoiceTalent(s);
    /* v5.63 — 재야가 어디에도 없으면 '소문이 없다' 빈 팝업을 띄우지 않고
       다른 돌발 사건(상단·홍수)으로 넘긴다. 그것도 안 되면 조용히 건너뛴다. */
    if (!g) {
      if (forceKind) return null;
      return rollChoiceEvent(s, Math.random() < 0.5 ? 'merchant' : 'disaster');
    }
    const cost = ({ S: 1200, A: 900, B: 650, C: 450 }[g.tier] || 650);
    return {
      id: 'talent', seal: '賢', title: '재야 명장의 소문',
      text: `“${g.name}(${g.tier}급 ${SK.CLASSES[SK.genClass(g)].name})${hasBatchim(g.name) ? '이' : '가'} 이 근처에 숨어 지난다”는 소문이 돌았습니다. 예물을 갖춰 사람을 보낼 수 있습니다.`,
      options: [
        { label: `사자를 보낸다 — 금 ${fmt(cost)}`, sub: `성공하면 ${josa(g.name, 'i')} 합류합니다`, disabled: (s.gold || 0) < cost,
          run: () => {
            s.gold -= cost;
            const p = clamp(0.55 + Math.min(0.2, (s.fame || 0) * 0.00003), 0.2, 0.85);
            if (Math.random() < p) {
              const hero = makeHero(g.name, s.playerCapital, joinLevelOf(g));
              if (hero) { hero.loyal = 70; SK.addHero(s, hero); }
              s.fame += 5; SK.sfx.play('ui');
              return `${josa(g.name, 'i')} 예물을 받고 ${CITY[s.playerCapital] ? CITY[s.playerCapital].name : '본성'}으로 왔습니다. 명성 +5.`;
            }
            SK.sfx.play('deny');
            return `${josa(g.name, 'i')} 예물을 되돌려 보냈습니다. 금 ${fmt(cost)}만 나갔습니다.`;
          } },
        { label: '넘긴다', sub: '다음 기회를 노립니다',
          run: () => '소문만 듣고 넘겼습니다.' },
      ],
    };
  }

  /* 선택지 이벤트 모달 — 고를 때마다 효과를 보여 주고 after로 넘긴다 */
  function showChoiceEvent(ev, after) {
    const s = SK.state;
    if (!ev || !s) { if (after) after(); return; }
    const m = SK.modal({
      kicker: '돌발 사건', title: ev.title, wide: true, dismissible: false,
      body: `<div class="choice-card"><span class="cc-seal">${ev.seal}</span>
        <p class="cc-text">${ev.text}</p>
        <div class="cc-opts">${ev.options.map((o, i) => `<button class="cc-opt" data-i="${i}" ${o.disabled ? 'disabled' : ''}>
          <b>${o.label}</b><span>${o.sub || ''}</span></button>`).join('')}</div>
      </div>`,
      actions: [],
    });
    m.el.querySelectorAll('.cc-opt').forEach((b) => {
      b.onclick = () => {
        const o = ev.options[Number(b.dataset.i)];
        if (!o || o.disabled) return;
        const line = o.run ? o.run() : '';
        SK.save(); SK.refreshHud();
        m.close();
        setTimeout(() => {
          SK.modal({
            kicker: ev.title, title: '결과',
            body: `<p class="modal-p">${line}</p>`,
            actions: [{ label: '계속', primary: true, onClick: () => { if (after) after(); } }],
            dismissible: false,   // v5.28 — 결과창을 뒤로가기로 닫아도 다음 흐름이 증발하지 않게
          });
        }, 220);
      };
    });
  }

  function rollMonthEvent(s) {
    /* v5.98 — 튜토리얼에서는 돌발 내정 사건(산적·흉년 등)을 열지 않는다.
       입문 약속(병력 8,000 · 금 1,000 · 군량 3,000)이 첫 달에 흔들리지 않게. */
    if (s && s.tutorial) return null;
    const season = seasonOf(s.month);
    const list = SK.DOMESTIC_EVENTS || [];
    if (list.length) {
      if (Math.random() > 0.72) return null;
      const pool = list.filter((e) => e.season === season || e.season === '상시');
      if (!pool.length) return null;
      const good = pool.filter((e) => e.type !== '위기');
      const bad = pool.filter((e) => e.type === '위기');
      const wantBad = Math.random() < 0.35;
      const bag = wantBad && bad.length ? bad : (good.length ? good : pool);
      const ev = bag[Math.floor(Math.random() * bag.length)];
      return {
        title: ev.title,
        hanja: ev.type === '위기' ? '재' : '길',
        text: ev.text,
        gain: applyDomesticEvent(ev, s),
        type: ev.type || '긍정',
        season: ev.season === '상시' ? '상시' : `${ev.season} 이벤트`,
      };
    }
    // 폴백 — 이벤트 데이터를 불러오지 못했을 때
    if (Math.random() > 0.6) return null;
    const ev = MONTH_EVENTS[Math.floor(Math.random() * MONTH_EVENTS.length)];
    let gain = '';
    try { gain = ev.apply(s) || ''; } catch (e) { gain = ''; }
    return { title: ev.title, hanja: ev.hanja, text: ev.text, gain, type: '긍정', season: '상시' };
  }

  /* v5.11 — 계절 판정. s.month는 0이 1월이다.
     봄 4~5월(벚꽃) · 여름 6~9월(신록) · 가을 10~11월(단풍) · 겨울 12~3월(설경) */
  const SEASON_KEYS = ['winter', 'winter', 'winter', 'spring', 'spring', 'summer',
    'summer', 'summer', 'summer', 'autumn', 'autumn', 'winter'];
  const SEASON_NAMES = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' };
  function seasonKeyOf(month) {
    const m = Number(month) || 0;
    return SEASON_KEYS[((m % 12) + 12) % 12];
  }
  function seasonOf(month) { return SEASON_NAMES[seasonKeyOf(month)]; }
  SK.seasonKeyOf = seasonKeyOf;
  SK.seasonOf = seasonOf;
  SK.seasonName = function (key) { return SEASON_NAMES[key] || '여름'; };
  /* 지금 계절 — 저장이 없으면 4월(봄)로 본다 */
  SK.currentSeason = function () { return seasonKeyOf(SK.state ? SK.state.month : 3); };

  function applyDomesticEvent(ev, s) {
    const eff = ev.effect || {};
    const cities = SK.CITY_LIST.filter((c) => s.cities[c.id].owner === PF());
    const parts = [];
    const sign = (v) => (v > 0 ? '+' : '') + fmt(v);
    let gold = 0, food = 0, troops = 0, morale = 0;
    /* v5.4 — 한 달 이벤트의 금·군량은 세력 규모에 맞춰 줄인다.
       유지비 1개월(기준 240)을 1로 보아 0.35배로 잡는다 — 10월 대수확이 주 수입이고
       이벤트는 석 달치 안팎의 보태기·위기가 되게. */
    let taxBase = 0;
    cities.forEach((c) => { taxBase += (c.gold / 22 + 60) * econMul(c); });
    const fScale = clamp(upkeepOf(s) / 240, 0.55, 4.5);
    const gScale = clamp(taxBase / 600, 0.55, 4.5);
    if (eff.gold) { gold = Math.round(eff.gold * 0.35 * gScale); s.gold = Math.max(0, s.gold + gold); }
    if (eff.food) { food = Math.round(eff.food * 0.35 * fScale); s.food = Math.max(0, s.food + food); }
    if (eff.troops && cities.length) {
      const per = Math.round(eff.troops / cities.length);
      cities.forEach((c) => { const st = s.cities[c.id]; st.troops = clamp(st.troops + per, 0, cityCap(st)); });
      troops = per * cities.length;
    }
    if (eff.morale && cities.length) {
      morale = Math.round(eff.morale);
      cities.forEach((c) => { const st = s.cities[c.id]; st.loyalty = clamp(st.loyalty + morale, 0, 100); });
    }
    if (gold) parts.push(`금 ${sign(gold)}`);
    if (food) parts.push(`군량 ${sign(food)}`);
    if (troops) parts.push(`수비병 ${sign(troops)}`);
    if (morale) parts.push(`민심 ${sign(morale)}`);
    return parts.join(' · ');
  }

  /* ───────────── 다음 달 — 어터치 방지 확인 + 월 전환 배너 (v5.0.1) ───────────── */
  function pendingCount() {
    const s = SK.state;
    if (!s) return 0;
    let n = 0;
    SK.CITY_LIST.forEach((c) => {
      const cs = s.cities[c.id];
      if (!cs || cs.owner !== PF()) return;
      /* v5.33 — 위임성(본성이 아니고 태수가 앉은 자동 내정 성)은 태수가 알아서 굴린다.
         그 성의 '대기' 장수까지 세어 [다음 달]마다 경고를 띄우지 않는다(사용자 제보). */
      if (c.id !== s.playerCapital && cs.governor && cs.auto !== false) return;
      const slots = cs.slots || [];
      s.heroes.forEach((h) => {
        if (h.city !== c.id) return;
        if (h.actedThisMonth) return;
        /* v5.11 — 행군·지원군·연병장 수련 중인 장수는 '대기'가 아니다 */
        if (h.marchId || h.rfgTo) return;
        if ((cs.trainCrew || []).indexOf(h.uid) >= 0) return;
        if (slots.some((sl) => sl.uid === h.uid || sl.deputy === h.uid)) return;
        n += 1;
      });
    });
    return n;
  }
  SK.pendingCount = pendingCount;

  function showMonthBanner(text) {
    const el = $('#month-banner');
    if (!el) return;
    const span = el.querySelector('span');
    if (span) span.textContent = text;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 1500);
  }
  SK.showMonthBanner = showMonthBanner;

  function confirmNextMonth() {
    const s = SK.state;
    if (!s) return;
    if (s.over) { SK.toast('이미 천하를 잃었습니다. [새로 시작]으로 새 판을 열어 주세요.'); return; }
    const n = pendingCount();
    SK.modal({
      kicker: SK.dateLabel(s.eraYear || (195 + s.year), s.month),
      title: '다음 달로 넘어갈까요',
      body: `<div class="next-month-confirm">
        <p class="nm-main">${n ? `아직 대기 중인 장수가 <b>${n}명</b> 있습니다.<br>다음 달로 넘어가시겠습니까?` : '모든 장수가 이번 달 일을 마쳤습니다.<br>다음 달로 넘어가시겠습니까?'}</p>
        <p class="nm-sub">넘어가면 달마다 세수·군량과 건설 결산이 들어오고, 대기 장수의 행동이 새로 생깁니다.</p>
      </div>`,
      actions: [
        { label: '조금 더 둘러본다' },
        { label: '다음 달 ▶', primary: true, onClick: () => advanceMonth() },
      ],
    });
  }
  SK.confirmNextMonth = confirmNextMonth;

  /* ══════════════════════════════════════════════════════════════
     v5.75 — ① 보물 250종 유지형 세트 효과 · ② 총도독(군단) 위임
             ③ 플레이어 병력 비례 AI 스케일링
     ══════════════════════════════════════════════════════════════ */

  /* ── 1. 보물 세트 — data/treasures.json의 type(명마·무기·방어구·병법서·문물·비보) 그대로 ── */
  const TREASURE_SETS = [
    { key: 'horse',  label: '명마 세트',      types: ['명마'],                       icon: '🐎', buff: '공격 +3% · 방어 +1%', atk: 0.03, def: 0.01, tax: 0,    harvest: 0 },
    { key: 'weapon', label: '명검·병기 세트', types: ['무기'],                       icon: '⚔', buff: '공격 +5%',            atk: 0.05, def: 0,    tax: 0,    harvest: 0 },
    { key: 'armor',  label: '갑주 세트',      types: ['방어구'],                     icon: '🛡', buff: '방어 +5%',            atk: 0,    def: 0.05, tax: 0,    harvest: 0 },
    { key: 'book',   label: '병법서 세트',    types: ['병법서', '병법서·보물'],      icon: '📜', buff: '공격 +4% · 방어 +2%', atk: 0.04, def: 0.02, tax: 0,    harvest: 0 },
    { key: 'relic',  label: '문물 세트',      types: ['문물'],                       icon: '🏺', buff: '세수 +6%',            atk: 0,    def: 0,    tax: 0.06, harvest: 0 },
    { key: 'secret', label: '비보 세트',      types: ['비보'],                       icon: '🔮', buff: '대수확 +5% · 세수 +3%', atk: 0, def: 0,   tax: 0.03, harvest: 0.05 },
  ];
  const TREASURE_SET_BY_TYPE = {};
  TREASURE_SETS.forEach((set) => set.types.forEach((tp) => { TREASURE_SET_BY_TYPE[tp] = set.key; }));
  const TREASURE_SET_CAP = { atk: 0.12, def: 0.09, tax: 0.09, harvest: 0.05 };

  function ownedTreasureList() {
    const s = SK.state;
    if (!s) return [];
    const ids = new Set();
    (s.treasures || []).forEach((id) => { const n = Number(id); if (!isNaN(n)) ids.add(n); });
    (s.heroes || []).forEach((h) => Object.keys(h.equip || {}).forEach((sl) => {
      const n = Number(h.equip[sl]); if (!isNaN(n)) ids.add(n);
    }));
    return Array.from(ids).map((id) => SK.TREASURE_BY_ID[id]).filter(Boolean);
  }
  SK.ownedTreasureList = ownedTreasureList;

  function treasureSetKeyOf(t) {
    if (!t) return null;
    return TREASURE_SET_BY_TYPE[t.type] || null;
  }
  SK.treasureSetKeyOf = treasureSetKeyOf;

  /* 보유 보물을 계열로 나눠 세트 상태를 낸다. 같은 계열 3종부터 발동(영구). */
  function treasureSetState() {
    const owned = ownedTreasureList();
    const by = {};
    TREASURE_SETS.forEach((set) => { by[set.key] = []; });
    owned.forEach((t) => { const k = treasureSetKeyOf(t); if (k && by[k]) by[k].push(t); });
    const counts = {};
    TREASURE_SETS.forEach((set) => { counts[set.key] = by[set.key].length; });
    const active = TREASURE_SETS.filter((set) => by[set.key].length >= 3);
    const totals = { atk: 0, def: 0, tax: 0, harvest: 0 };
    active.forEach((set) => {
      totals.atk += set.atk || 0;
      totals.def += set.def || 0;
      totals.tax += set.tax || 0;
      totals.harvest += set.harvest || 0;
    });
    Object.keys(totals).forEach((k) => { totals[k] = Math.min(TREASURE_SET_CAP[k], totals[k]); });
    return { owned: owned, by: by, counts: counts, active: active, totals: totals, setCount: TREASURE_SETS.length };
  }
  SK.treasureSetState = treasureSetState;
  /* 세수·대수확·전장 계산이 한 줄로 읽는 값 (없으면 0) */
  function treasureSetBonus() {
    try { return treasureSetState().totals; } catch (e) { return { atk: 0, def: 0, tax: 0, harvest: 0 }; }
  }
  SK.treasureSetBonus = treasureSetBonus;

  function treasureSetCardsHtml(st) {
    st = st || treasureSetState();
    return TREASURE_SETS.map((set) => {
      const n = st.counts[set.key] || 0;
      const on = n >= 3;
      return `<div class="tsx-set${on ? ' on' : ''}">
        <span class="tsx-ic">${set.icon}</span>
        <div class="tsx-main"><b>${set.label}</b><span>${set.buff}</span></div>
        <em class="tsx-n">${on ? `${n}종 발동` : `${n}/3`}</em>
      </div>`;
    }).join('');
  }
  SK.treasureSetCardsHtml = treasureSetCardsHtml;

  /* 도감 『보물』 탭 머리에 붙는 한 줄 요약 (누르면 세트 상세) */
  function treasureSetStripHtml() {
    const st = treasureSetState();
    const parts = TREASURE_SETS.map((set) => {
      const n = st.counts[set.key] || 0;
      return `<span class="tsx-mini${n >= 3 ? ' on' : ''}">${set.icon}${n}/3</span>`;
    }).join('');
    return `<button type="button" class="tsx-strip" data-tsx-open="1">
      <b>✦ 보물 세트 ${st.active.length}/${st.setCount}</b>
      <span class="tsx-minis">${parts}</span>
      <em>공격 +${Math.round(st.totals.atk * 100)}% · 방어 +${Math.round(st.totals.def * 100)}% · 세수 +${Math.round(st.totals.tax * 100)}% · 대수확 +${Math.round(st.totals.harvest * 100)}% ›</em>
    </button>`;
  }
  SK.treasureSetStripHtml = treasureSetStripHtml;

  function openTreasureSets() {
    const st = treasureSetState();
    const ownedSet = new Set(st.owned.map((t) => t.id));
    const catalog = SK.TREASURES || [];
    const groupHtml = TREASURE_SETS.map((set) => {
      const list = catalog.filter((t) => treasureSetKeyOf(t) === set.key);
      const got = list.filter((t) => ownedSet.has(t.id)).length;
      return `<div class="tsx-group">
        <div class="tsx-group-head"><b>${set.icon} ${set.label}</b><em>보유 ${got} / ${list.length}종 · ${set.buff}</em></div>
        <div class="tsx-items">${list.map((t) => `<span class="tsx-item${ownedSet.has(t.id) ? ' got' : ''}">${ownedSet.has(t.id) ? '✦ ' : ''}${t.name}<i>${t.grade}</i></span>`).join('')}</div>
      </div>`;
    }).join('');
    SK.modal({
      kicker: `보물 도감 · 보유 ${st.owned.length} / ${catalog.length}종`,
      title: '보물 세트 효과',
      wide: true,
      body: `<div class="tsx-wrap">
        <p class="talent-note">같은 계열 보물을 <b>3종 이상</b> 모으면 세트가 <b>영구히</b> 켜집니다(보관·장착 모두 보유로 칩니다). 보물 250종 데이터는 그대로이며, 분류는 <code>treasures.json</code>의 <b>type</b>을 씁니다.</p>
        <div class="tsx-total">세트 ${st.active.length} / ${st.setCount} 발동 — 공격 <b>+${Math.round(st.totals.atk * 100)}%</b> · 방어 <b>+${Math.round(st.totals.def * 100)}%</b> · 세수 <b>+${Math.round(st.totals.tax * 100)}%</b> · 대수확 <b>+${Math.round(st.totals.harvest * 100)}%</b></div>
        <div class="tsx-sets">${treasureSetCardsHtml(st)}</div>
        <div class="tsx-groups">${groupHtml}</div>
      </div>`,
      actions: [{ label: '닫기', primary: true }],
    });
  }
  SK.openTreasureSets = openTreasureSets;

  /* ── 2. 총도독(군단) 위임 ──
     · 플레이어 성이 4개 이상일 때 3~5개 성을 묶어 총도독 1명에게 맡긴다
     · 수도(본성)는 군단에 넣을 수 없다 (직할 1곳 이상 보장)
     · 달마다 자동 내정·징병 → 후방→전방 수송 → 이웃 적성 자동 출진·점령 */
  function playerCityList() {
    const s = SK.state;
    if (!s) return [];
    return SK.CITY_LIST.filter((c) => s.cities[c.id] && s.cities[c.id].owner === PF());
  }
  SK.playerCityList = playerCityList;
  function corpsOfCity(cityId) {
    const s = SK.state;
    if (!s || !Array.isArray(s.corps)) return null;
    return s.corps.find((cp) => (cp.cityIds || []).indexOf(cityId) >= 0) || null;
  }
  SK.corpsOfCity = corpsOfCity;
  /* v6.12 — 총도독(군단) 관할 성 상한을 5성 → 20성으로 넓힌다.
     군단 여러 개를 합쳐 20성까지 맡길 수 있고(합산 상한), 넘으면 편성에서 막는다. */
  const CORPS_CITY_MAX = 20;
  const CORPS_TOTAL_MAX = 20;
  SK.CORPS_CITY_MAX = CORPS_CITY_MAX;
  SK.CORPS_TOTAL_MAX = CORPS_TOTAL_MAX;
  /* 지금 군단에 맡긴 성 수 (모든 군단 합산) */
  function corpsCitiesTotal(s, exceptId) {
    const st = s || SK.state;
    if (!st || !Array.isArray(st.corps)) return 0;
    let n = 0;
    st.corps.forEach((cp) => { if (!cp || cp.id === exceptId) return; n += (cp.cityIds || []).length; });
    return n;
  }
  SK.corpsCitiesTotal = corpsCitiesTotal;
  function corpsAttachCity(s, corpsId, cityId) {
    const st = s || SK.state;
    if (!st || !corpsId || !cityId) return false;
    const cp = (st.corps || []).find((x) => x.id === corpsId);
    if (!cp) return false;
    cp.cityIds = cp.cityIds || [];
    if (cp.cityIds.indexOf(cityId) < 0) {
      if (cp.cityIds.length >= CORPS_CITY_MAX || corpsCitiesTotal(st, cp.id) >= CORPS_TOTAL_MAX) return false;
      cp.cityIds.push(cityId);
    }
    const cs = st.cities[cityId];
    if (cs) cs.auto = true;
    if (window.SKMap) { try { SKMap.refresh(); } catch (e) { /* ignore */ } }
    return true;
  }
  SK.corpsAttachCity = corpsAttachCity;

  /* ══════════════════════════════════════════════════════════════
     v5.88 — 총도독(군단) 위임 성의 직접 명령 잠금
     · 군단에 맡긴 성은 총도독이 내정·출진·인사·수송·시설을 대신한다.
       플레이어는 해제 전까지 직접 명령을 내릴 수 없고, 안내 창에서
       [군단 해제](그 성만 직할 회수 또는 군단 해산)만 할 수 있다.
     ══════════════════════════════════════════════════════════════ */
  function corpsLockOf(cityId) {
    const s = SK.state;
    if (!s || !cityId) return null;
    const cp = corpsOfCity(cityId);
    if (!cp) return null;
    return { cp: cp, name: cp.name || '군단', gov: (s.heroes || []).find((h) => h.uid === cp.governorId) || null };
  }
  SK.corpsLockOf = corpsLockOf;

  function releaseCityFromCorps(cityId) {
    const s = SK.state;
    const cp = corpsOfCity(cityId);
    if (!cp) return false;
    if ((cp.cityIds || []).length <= 1) {
      s.corps = (s.corps || []).filter((x) => x.id !== cp.id);
      (cp.cityIds || []).forEach((id) => { const cs = s.cities[id]; if (cs && cs.auto === false) cs.auto = true; });
      SK.toast(`${cp.name} 군단을 해산했습니다 — ${CITY[cityId].name}이 직할로 돌아왔습니다.`);
    } else {
      cp.cityIds = cp.cityIds.filter((id) => id !== cityId);
      const cs = s.cities[cityId];
      if (cs && cs.auto === false) cs.auto = true;
      SK.toast(`${CITY[cityId].name}을(를) 군단에서 빼 직할로 회수했습니다.`);
    }
    SK.save();
    if (window.SKMap) { try { SKMap.refresh(); } catch (e) { /* ignore */ } }
    if (document.querySelector('#screen-city.active')) SK.openCity(SK.state.lastCity || cityId);
    return true;
  }
  SK.releaseCityFromCorps = releaseCityFromCorps;

  function corpsLockNotice(cityId) {
    const lock = corpsLockOf(cityId);
    if (!lock) return;
    const c = CITY[cityId] || { name: cityId };
    SK.modal({
      kicker: `${c.name} · 군단 위임`,
      title: '군단 위임 중 — 총도독 해제 후 직접 명령 가능',
      body: `<p class="modal-p"><b>${lock.name}</b>${lock.gov ? ` (총도독 <b>${lock.gov.name}</b>)` : ''}에 맡긴 성입니다. 이 성의 <b>내정·출진·인사·수송·시설</b> 명령은 총도독이 달마다 대신 합니다 — 플레이어가 직접 명령을 내릴 수 없습니다.</p>
        <p class="modal-p">직접 다스리려면 이 성을 군단에서 빼거나 군단을 해산하세요. 병력·금·군량·장수는 그대로 남습니다.</p>`,
      actions: [
        { label: '닫기' },
        { label: '군단 해제', primary: true, onClick: () => releaseCityFromCorps(cityId) },
      ],
    });
  }
  SK.corpsLockNotice = corpsLockNotice;

  function corpsGuard(cityId) {
    if (!cityId || !corpsLockOf(cityId)) return false;
    corpsLockNotice(cityId);
    return true;
  }
  SK.corpsGuard = corpsGuard;

  function renderCorpsLock(cityId) {
    const scr = document.getElementById('screen-city');
    const lock = corpsLockOf(cityId);
    const prev = document.getElementById('corps-lock-bar');
    if (prev) prev.remove();
    if (scr) scr.classList.toggle('corps-locked', !!lock);
    /* 잠긴 성에서는 5개 명령 줄(시설·인사·외교·기술·군사)을 눌러도 열리지 않게 disabled */
    document.querySelectorAll('.city-commands .cmd[data-grp]').forEach((b) => { b.disabled = !!lock; });
    if (!lock) return;
    const bar = document.createElement('div');
    bar.id = 'corps-lock-bar';
    bar.className = 'corps-lock-bar';
    bar.innerHTML = `<span class="clb-ic">⚑</span>
      <div class="clb-main"><b>군단 위임 중 — 총도독 해제 후 직접 명령 가능</b>
        <span>${lock.name}${lock.gov ? ` · 총도독 ${lock.gov.name}` : ''} — 내정·출진·인사·수송·시설은 총도독이 맡습니다.</span></div>
      <button type="button" class="clb-btn" id="btn-corps-release">군단 해제</button>`;
    const wrap = document.getElementById('city-mid') || scr;
    if (wrap) wrap.insertBefore(bar, wrap.firstChild);
    const btn = bar.querySelector('#btn-corps-release');
    if (btn) btn.onclick = () => releaseCityFromCorps(cityId);
    bindCorpsLockCapture();
  }
  SK.renderCorpsLock = renderCorpsLock;

  let corpsLockBound = false;
  function bindCorpsLockCapture() {
    if (corpsLockBound) return;
    const scr = document.getElementById('screen-city');
    if (!scr) return;
    corpsLockBound = true;
    /* 잠긴 성 화면에서는 명령 줄·시설·장수 카드를 눌러도 아무 일도 일어나지 않게 막고 안내만 띄운다.
       [다음 달]·지도·뒤로·음소리·입문은 그대로 쓸 수 있다. */
    scr.addEventListener('click', (e) => {
      if (!scr.classList.contains('corps-locked')) return;
      const t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('#btn-corps-release') || t.closest('#btn-city-back') || t.closest('#btn-city-map')
        || t.closest('#btn-city-next') || t.closest('.icon-btn') || t.closest('.js-sound') || t.closest('#btn-city-intro')) return;
      /* v6.12 — 군단 위임 성에서도 [장수 자세히 보기]는 열어 준다.
         (스탯·특기·보물·충성을 확인하는 것은 명령이 아니다) */
      const card = t.closest('.gen-card[data-uid]');
      if (card) {
        e.preventDefault();
        e.stopPropagation();
        if (SK.showHeroInfo) SK.showHeroInfo(card.getAttribute('data-uid'));
        return;
      }
      if (t.closest('.gl-all')) {
        e.preventDefault();
        e.stopPropagation();
        if (SK.openRoster) SK.openRoster('gen');
        return;
      }
      /* v6.14a — 위임 중에도 장수 확인은 막지 않는다: [내정]·[시설]·[장수] 탭 전환과
         장수 탭 내용(카드·장수 명부·상태)은 조회다. 성을 바꾸는 [군사 임명](#btn-delegate)만 막는다. */
      if (t.closest('#city-tabs')) return;
      if (t.closest('.city-pane[data-pane="generals"]') && !t.closest('#btn-delegate')) return;
      if (t.closest('.city-commands .cmd[data-grp]') || t.closest('.city-pane')
        || t.closest('#scene-hotspots') || t.closest('#city-generals')) {
        e.preventDefault();
        e.stopPropagation();
        corpsLockNotice(SK.state.lastCity || '');
      }
    }, true);
  }
  function enemyNeighborsOf(cityId) {
    const s = SK.state;
    return SK.allNeighbors(cityId).filter((n) => s.cities[n] && s.cities[n].owner !== PF()
      && !(SK.isSealed && SK.isSealed(n)));
  }

  function openCorpsPanel() {
    const s = SK.state;
    if (!s) return;
    s.corps = Array.isArray(s.corps) ? s.corps : [];
    let editingId = null;
    let draft = { name: '', govUid: '', policy: 'attack', cityIds: [] };
    const myCities = () => playerCityList();
    const myHeroes = () => (s.heroes || []).filter((h) => !h.captured && !h.marchId);

    const m = SK.modal({
      kicker: '군령 · 총도독', title: '총도독(군단) 위임', wide: true,
      body: '<div id="corps-body"></div>',
      actions: [{ label: '닫기', primary: true }],
    });

    const render = () => {
      const cities = myCities();
      const cap = s.playerCapital;
      const corpN = s.corps.length;
      const inCorps = new Set();
      s.corps.forEach((cp) => (cp.cityIds || []).forEach((id) => inCorps.add(id)));
      const direct = cities.filter((c) => !inCorps.has(c.id));
      /* v5.87b — 군단 개방 완화: 내 성 4개 이상 → 수도 밖 성 1곳부터 */
      const canCreate = cities.filter((c) => c.id !== cap).length >= 1;
      const corpsHtml = s.corps.length ? s.corps.map((cp) => {
        const gov = (s.heroes || []).find((h) => h.uid === cp.governorId) || null;
        const chips = (cp.cityIds || []).map((id) => {
          const c = SK.CITY[id], cs = s.cities[id];
          if (!c || !cs) return '';
          const foe = enemyNeighborsOf(id).length;
          return `<span class="cp-chip${foe ? ' front' : ''}">${c.name}<i>${fmt(cs.troops)}${foe ? ' · 전방' : ''}</i>${cp.cityIds.length > 3 ? `<button type="button" class="cp-chip-x" data-recall="${id}" data-cp="${cp.id}" title="이 성을 직할로 회수">회수</button>` : ''}</span>`;
        }).join('');
        return `<div class="cp-card">
          <div class="cp-card-head"><b>⚑ ${cp.name}</b><em>${cp.policy === 'grow' ? '내정·수비' : '적극 공세'}</em></div>
          <div class="cp-card-meta">총도독 <b>${gov ? gov.name : '미임명'}</b> · 편성 <b>${cp.cityIds.length}/${CORPS_CITY_MAX}성</b> · 합산 <b>${corpsCitiesTotal(s)}/${CORPS_TOTAL_MAX}성</b></div>
          <div class="cp-chips">${chips}</div>
          <div class="cp-gens">${(cp.cityIds || []).map((id) => {
            const gs = cityGens(id);
            if (!gs.length) return '';
            return `<span class="cp-gen-city"><b>${CITY[id] ? CITY[id].name : id}</b>${gs.map((g) => `<button type="button" class="cp-gen${g.uid === cp.governorId ? ' gov' : ''}" data-gen="${g.uid}" title="${g.name} — 장수 자세히 보기">${g.name}</button>`).join('')}</span>`;
          }).join('') || '<span class="cp-gen-none">관할 성에 주둔 장수가 없습니다</span>'}</div>
          <div class="cp-card-foot">
            <button class="btn btn-paper cp-edit" data-cp="${cp.id}" type="button">수정</button>
            <button class="btn btn-paper cp-disband" data-cp="${cp.id}" type="button">군단 해산(직할 회수)</button>
          </div>
        </div>`;
      }).join('') : '<p class="cp-empty">아직 군단이 없습니다. <b>수도(직할) 말고 성이 하나만 있어도</b> 그 성을 총도독에게 맡길 수 있습니다.</p>';
      const pickable = cities.filter((c) => c.id !== cap && (!inCorps.has(c.id) || draft.cityIds.indexOf(c.id) >= 0));
      const cityBoxes = pickable.map((c) => {
        const cs = s.cities[c.id];
        const on = draft.cityIds.indexOf(c.id) >= 0;
        return `<label class="cp-city${on ? ' on' : ''}"><input type="checkbox" data-city="${c.id}" ${on ? 'checked' : ''}><span>${c.name}<i>${fmt(cs.troops)}</i></span></label>`;
      }).join('');
      const govOpts = ['<option value="">— 총도독 선택 —</option>'].concat(myHeroes().map((h) => `<option value="${h.uid}" ${h.uid === draft.govUid ? 'selected' : ''}>${h.name} (무 ${h.wu} · 통 ${h.tong})${h.city && SK.CITY[h.city] ? ' · ' + SK.CITY[h.city].name : ''}</option>`)).join('');
      const body = m.el.querySelector('#corps-body');
      body.innerHTML = `
        <div class="cp-sum"><span>보유 성 <b>${cities.length}</b></span><span>군단 <b>${corpN}</b></span><span>직할 <b>${direct.length}</b> <em>(수도 포함)</em></span></div>
        <p class="talent-note">총도독을 세운 군단은 달이 바뀔 때 <b>스스로 내정·징병</b>하고, 후방 성의 병력·금·군량을 <b>전방 성으로 보내며</b>, 전력이 모이면 이웃 적성을 <b>직접 공략</b>합니다. 결과는 월정산에 보고됩니다. 수도는 군단에 넣을 수 없습니다(직할 1곳 보장).</p>
        <div class="cp-list">${corpsHtml}</div>
        <div class="cp-form">
          <div class="cp-form-head"><b>${editingId ? '군단 수정' : '새 군단 편성'}</b><em>${draft.cityIds.length} / ${CORPS_CITY_MAX}성 선택 · 1성 이상</em></div>
          <div class="cp-row"><label>군단명<input id="cp-name" type="text" maxlength="12" value="${draft.name.replace(/"/g, '')}" placeholder="예: 전군"></label>
          <label>방침<select id="cp-policy"><option value="attack" ${draft.policy === 'attack' ? 'selected' : ''}>적극 공세 (수송·자동 출진)</option><option value="grow" ${draft.policy === 'grow' ? 'selected' : ''}>내정·수비 (징병·전방 보급)</option></select></label></div>
          <label class="cp-gov">총도독<select id="cp-gov">${govOpts}</select></label>
          <div class="cp-cities">${cityBoxes || '<p class="cp-empty">군단에 넣을 수 있는 성이 없습니다 — 수도는 직할로 남습니다.</p>'}</div>
          <div class="cp-form-foot">${editingId ? `<button class="btn btn-paper" id="cp-cancel" type="button">편집 취소</button>` : ''}<button class="btn btn-primary" id="cp-save" type="button" ${canCreate ? '' : 'disabled'}>${editingId ? '군단 저장' : '군단 창설'}</button></div>
          ${canCreate ? '' : '<p class="cp-warn">수도는 직할로 남습니다 — 성을 하나 더 차지하면 바로 군단을 세울 수 있습니다.</p>'}
        </div>`;

      body.querySelector('#cp-name').oninput = (e) => { draft.name = e.target.value; };
      body.querySelector('#cp-policy').onchange = (e) => { draft.policy = e.target.value; };
      body.querySelector('#cp-gov').onchange = (e) => { draft.govUid = e.target.value; };
      body.querySelectorAll('[data-city]').forEach((cb) => {
        cb.onchange = () => {
          const id = cb.dataset.city;
          if (cb.checked) {
            if (draft.cityIds.length >= CORPS_CITY_MAX) { cb.checked = false; SK.toast(`군단은 최대 ${CORPS_CITY_MAX}성까지입니다.`); return; }
            if (corpsCitiesTotal(s, editingId) + draft.cityIds.length >= CORPS_TOTAL_MAX) { cb.checked = false; SK.toast(`총도독 관할은 합산 ${CORPS_TOTAL_MAX}성까지입니다.`); return; }
            if (draft.cityIds.indexOf(id) < 0) draft.cityIds.push(id);
          } else {
            draft.cityIds = draft.cityIds.filter((x) => x !== id);
          }
          render();
        };
      });
      const cancel = body.querySelector('#cp-cancel');
      if (cancel) cancel.onclick = () => { editingId = null; draft = { name: '', govUid: '', policy: 'attack', cityIds: [] }; render(); };
      body.querySelector('#cp-save').onclick = () => {
        const ids = draft.cityIds.slice();
        if (ids.length < 1 || ids.length > CORPS_CITY_MAX) { SK.toast(`군단은 1~${CORPS_CITY_MAX}성까지 맡길 수 있습니다.`); return; }
        if (ids.indexOf(cap) >= 0) { SK.toast('수도는 군단에 넣을 수 없습니다(직할 1곳 보장).'); return; }
        const other = new Set();
        s.corps.forEach((cp) => { if (cp.id !== editingId) (cp.cityIds || []).forEach((id) => other.add(id)); });
        if (ids.some((id) => other.has(id))) { SK.toast('다른 군단에 들어간 성이 있습니다.'); return; }
        if (!draft.govUid) { SK.toast('총도독으로 세울 장수를 고르세요.'); return; }
        if (editingId) {
          const cp = s.corps.find((x) => x.id === editingId);
          if (cp) { cp.name = draft.name.trim() || cp.name; cp.governorId = draft.govUid; cp.cityIds = ids; cp.policy = draft.policy; }
          SK.toast('군단을 고쳤습니다.');
        } else {
          const gov = (s.heroes || []).find((h) => h.uid === draft.govUid);
          s.corps.push({ id: 'corps' + (s.turn || 0) + '_' + s.corps.length, name: draft.name.trim() || (gov ? gov.name + ' 군단' : `${s.corps.length + 1}군단`), governorId: draft.govUid, cityIds: ids, policy: draft.policy, formed: s.turn || 0 });
          SK.toast('총도독을 세웠습니다 — 달이 바뀌면 군단이 움직입니다.');
        }
        if (window.SKMap) { try { SKMap.refresh(); } catch (e) { /* ignore */ } }
        SK.save();
        editingId = null;
        draft = { name: '', govUid: '', policy: 'attack', cityIds: [] };
        render();
      };
      body.querySelectorAll('.cp-gen').forEach((b) => {
        b.onclick = (e) => {
          e.stopPropagation();
          if (SK.showHeroInfo) SK.showHeroInfo(b.dataset.gen);
        };
      });
      body.querySelectorAll('.cp-edit').forEach((b) => {
        b.onclick = () => {
          const cp = s.corps.find((x) => x.id === b.dataset.cp);
          if (!cp) return;
          editingId = cp.id;
          draft = { name: cp.name, govUid: cp.governorId || '', policy: cp.policy || 'attack', cityIds: (cp.cityIds || []).slice() };
          render();
        };
      });
      /* v5.75 — 성 하나만 직할로 회수 (군단은 최소 3성 유지) */
      body.querySelectorAll('[data-recall]').forEach((b) => {
        b.onclick = (e) => {
          e.stopPropagation();
          const cp = s.corps.find((x) => x.id === b.dataset.cp);
          if (!cp) return;
          if ((cp.cityIds || []).length <= 1) { SK.toast('군단은 최소 1성을 유지해야 합니다 — 해산을 쓰세요.'); return; }
          const cityId = b.dataset.recall;
          cp.cityIds = cp.cityIds.filter((id) => id !== cityId);
          SK.save();
          SK.toast(`${SK.CITY[cityId] ? SK.CITY[cityId].name : cityId}을 직할로 회수했습니다.`);
          render();
        };
      });
      body.querySelectorAll('.cp-disband').forEach((b) => {
        b.onclick = () => {
          const cp = s.corps.find((x) => x.id === b.dataset.cp);
          if (!cp) return;
          SK.modal({
            kicker: cp.name, title: '군단을 해산할까',
            body: `<p class="modal-p">소속 ${cp.cityIds.length}개 성이 <b>직할</b>로 돌아갑니다. 병력·금·군량은 그대로 남습니다.</p>`,
            actions: [
              { label: '그대로 둔다' },
              { label: '해산', primary: true, onClick: () => {
                s.corps = s.corps.filter((x) => x.id !== cp.id);
                (cp.cityIds || []).forEach((id) => { const cs = s.cities[id]; if (cs && cs.auto === false) cs.auto = true; });
                SK.save(); SK.toast('군단을 해산했습니다.');
                if (window.SKMap) { try { SKMap.refresh(); } catch (e) { /* ignore */ } }
                render();
              } },
            ],
          });
        };
      });
    };
    render();
  }
  SK.openCorpsPanel = openCorpsPanel;

  /* ══════════════════════════════════════════════════════════════
     v6.12 — 총도독의 출진도 [관전하기] / [자동결산]으로 고른다
     · 달 바꿈 계산 중에는 창을 띄울 수 없으므로, 군단이 노릴 성을 큐에 남기고
       월정산·사건 창이 끝난 뒤(chainPendingEvents) 한 건씩 고르게 한다.
     · 고른 결과가 [관전하기]면 격자 전장(관전 전용), [자동결산]이면 화면 없이 같은 엔진으로 결산.
     ══════════════════════════════════════════════════════════════ */
  function corpsBattleQueuePush(s, item) {
    if (!s || !item) return;
    s.corpsBattleQueue = (s.corpsBattleQueue || []).filter((q) => q && q.corpsId !== item.corpsId);
    s.corpsBattleQueue.push(item);
    if (s.corpsBattleQueue.length > 6) s.corpsBattleQueue = s.corpsBattleQueue.slice(-6);
  }
  SK.corpsBattleQueuePush = corpsBattleQueuePush;

  function startCorpsBattle(item, opts) {
    const s = SK.state;
    if (!s || !item) return false;
    const as = s.cities[item.from];
    const tcs = s.cities[item.target];
    const c = CITY[item.target];
    if (!as || !tcs || !c || as.owner !== PF() || tcs.owner === PF()) return false;
    const gens = cityGens(item.from).slice(0, 6);
    if (!gens.length) return false;
    const send = Math.max(600, Math.min(Math.round(item.troops || 0), Math.round((as.troops || 0) * 0.66)));
    const per = Math.max(300, Math.floor(send / gens.length / 100) * 100);
    const units = gens.map((h) => ({ kind: 'hero', uid: h.uid, troops: Math.max(300, Math.min(SK.troopCapOf(h), per)) }));
    let rest = send - units.reduce((a, u) => a + u.troops, 0);
    if (rest >= 400) units.push({ kind: 'regiment', cls: 'changbyung', name: `${CITY[item.from].name} 부대`, troops: rest });
    const total = units.reduce((a, u) => a + u.troops, 0);
    if (total < 600) return false;
    as.troops = Math.max(0, Math.round((as.troops || 0) - total));
    SK.save();
    SK.startBattle({
      origin: item.from, targetId: item.target, type: SK.battleTypeFor(c), units,
      spectate: !!(opts && opts.spectate), skip: !!(opts && opts.skip),
      corpsId: item.corpsId || null,
    });
    return true;
  }
  SK.startCorpsBattle = startCorpsBattle;

  function openCorpsBattle() {
    const s = SK.state;
    if (!s) return false;
    const q = s.corpsBattleQueue || [];
    if (!q.length) return false;
    if (document.querySelector('#modal-root .modal-layer')) return false;
    const item = q[0];
    const cp = (s.corps || []).find((x) => x.id === item.corpsId);
    const as = s.cities[item.from];
    const tcs = s.cities[item.target];
    if (!cp || !as || !tcs || as.owner !== PF() || tcs.owner === PF()) {
      s.corpsBattleQueue.shift(); SK.save();
      return q.length > 1 ? openCorpsBattle() : false;
    }
    const c = CITY[item.target];
    const fromName = CITY[item.from].name;
    const gens = cityGens(item.from).slice(0, 6);
    const foe = SK.factionInfo(tcs.owner);
    SK.modal({
      kicker: `${cp.name} · 총도독 출진`, title: `${fromName} → ${c.name}`,
      body: `<div class="march-event">
        <div class="me-flag" style="background:${foe.color || '#8a6a2c'}">${SK.markOf(foe)}</div>
        <p><b>${cp.name}</b>${cp.governorId ? `(총도독 <b>${((s.heroes || []).find((h) => h.uid === cp.governorId) || {}).name || ''}</b>)` : ''}이 ${SK.josa(c.name, 'eul')} 치러 나섭니다. <b>${SK.factionName(tcs.owner)}</b>이 지키는 성입니다.</p>
        <div class="me-nums"><span>출진 병력 <b>${fmt(Math.round((as.troops || 0) * 0.66))}</b></span><span>출진 장수 <b>${gens.length}명</b></span><span>적 수비병 <b>${fmt(tcs.troops)}</b></span><span>성벽 <b>${Math.round(tcs.def || 0)}</b></span></div>
        <p class="me-note"><b>[관전하기]</b> — 격자 전장에서 AI끼리 벌이는 공성전을 지켜봅니다(직접 조작은 잠김).<br><b>[자동결산]</b> — 전장에 들어가지 않고 같은 전투 엔진으로 결과(승패·피해·포로·점령)만 바로 받습니다.</p>
      </div>`,
      actions: [
        { label: '자동결산 (결과만)', onClick: () => {
          s.corpsBattleQueue.shift(); SK.save();
          setTimeout(() => { if (!startCorpsBattle(item, { skip: true })) SK.toast('출진 병력이 모자라 이번 출진은 취소되었습니다.'); }, 90);
        } },
        { label: '관전하기', primary: true, onClick: () => {
          s.corpsBattleQueue.shift(); SK.save();
          setTimeout(() => { if (!startCorpsBattle(item, { spectate: true })) SK.toast('출진 병력이 모자라 이번 출진은 취소되었습니다.'); }, 90);
        } },
      ],
      dismissible: false,
    });
    return true;
  }
  SK.openCorpsBattle = openCorpsBattle;

  /* 달마다 군단이 스스로 움직인다 — 내정·징병 → 수송 → 출진·점령 */
  function runCorpsTurn(s) {
    const lines = [];
    const news = [];
    if (!s) return { lines: lines, news: news };
    s.corps = Array.isArray(s.corps) ? s.corps : [];
    if (!s.corps.length) return { lines: lines, news: news };
    /* 성을 잃거나 수도가 끼면 정리한다 */
    for (let i = s.corps.length - 1; i >= 0; i--) {
      const cp = s.corps[i];
      cp.cityIds = (cp.cityIds || []).filter((id) => s.cities[id] && s.cities[id].owner === PF() && id !== s.playerCapital);
      if (cp.cityIds.length < 1) {
        news.push({ kind: 'warn', text: `${cp.name} 군단이 마지막 성을 잃어 직할로 돌아갔습니다` });
        s.corps.splice(i, 1);
      }
    }
    const setB = treasureSetBonus();
    s.corps.forEach((cp) => {
      const ids = cp.cityIds.slice();
      const corpSet = new Set(ids);
      const gov = (s.heroes || []).find((h) => h.uid === cp.governorId) || null;
      const govMul = 1 + Math.min(0.15, gov ? (gov.wu + gov.tong) * 0.0008 : 0);
      let acts = [];
      /* v6.12 — 군단 성 장수 정리: ① 태수·군사가 빈 성에 앉힌다 (빈 성은 자동 내정이 멈춘다)
         ② 후방에 묶인 장수를 전방·새로 얻은 성으로 옮긴다 (인재 재배치) */
      let appointN = 0, moveN = 0;
      ids.forEach((id) => {
        const c = SK.CITY[id], cs = s.cities[id];
        if (!c || !cs) return;
        /* v6.12 — 군단 성은 반드시 자동 내정 상태로 둔다. auto=false 로 남아 있으면
           그 성 장수 전원이 내정을 못 해 통째로 멈춘다(사용자 제보의 원인). */
        if (cs.auto !== true) cs.auto = true;
        const gs = cityGens(id);
        if (!gs.length) return;
        if (!gs.some((g) => g.uid === cs.governor)) {
          const gov2 = gs.slice().sort((a, b) => (b.pol * 0.6 + b.tong * 0.4) - (a.pol * 0.6 + a.tong * 0.4))[0];
          if (gov2) { cs.governor = gov2.uid; appointN += 1; }
        }
        if (cs.advisor && !gs.some((g) => g.uid === cs.advisor)) cs.advisor = null;
        if (!cs.advisor && gs.length > 1) {
          const st2 = gs.filter((g) => g.uid !== cs.governor)
            .sort((a, b) => (b.ji * 0.7 + b.cha * 0.3) - (a.ji * 0.7 + a.cha * 0.3))[0];
          if (st2) { cs.advisor = st2.uid; appointN += 1; }
        }
      });
      const frontNow = ids.filter((id) => enemyNeighborsOf(id).length > 0);
      const rearNow = ids.filter((id) => enemyNeighborsOf(id).length === 0);
      frontNow.forEach((fid) => {
        let guard = 0;
        while (cityGens(fid).length < 3 && moveN < 2 && guard++ < 3) {
          const donors = rearNow.filter((rid) => cityGens(rid).length >= 4)
            .sort((a, b) => cityGens(b).length - cityGens(a).length);
          if (!donors.length) break;
          const donor = donors[0];
          const h = cityGens(donor).slice().sort((a, b) => (b.wu + b.tong) - (a.wu + a.tong))[0];
          if (!h) break;
          h.city = fid;
          h.actedThisMonth = true;   // 이달은 이동으로 썼다
          if (s.cities[donor] && s.cities[donor].governor === h.uid) s.cities[donor].governor = null;
          acts.push(`${h.name} ${CITY[donor].name}→${CITY[fid].name} 이동`);
          moveN += 1;
        }
      });
      if (appointN) acts.push(`태수·군사 임명 ${appointN}건`);
      if (moveN) news.push({ kind: 'move', text: `${cp.name} — 장수 ${moveN}명을 전방으로 재배치했습니다` });
      /* ① 자동 내정·징병 */
      let drafted = 0, developed = 0;
      ids.forEach((id) => {
        const c = SK.CITY[id], cs = s.cities[id];
        if (!c || !cs) return;
        /* v6.14b — 군단 자동 내정도 시설 Lv 상한 안에서만 오른다 */
        const capA = domCapOf(cs, 'agri'), capC = domCapOf(cs, 'comm');
        if ((cs.gold || 0) >= 380 && (cs.agri < Math.min(92, capA) || cs.comm < Math.min(92, capC))) {
          cs.gold -= 150;
          if (cs.agri >= Math.min(92, capA)) cs.comm = domGrow(cs.comm, 4, capC);
          else if (cs.comm >= Math.min(92, capC)) cs.agri = domGrow(cs.agri, 4, capA);
          else if (cs.agri <= cs.comm) cs.agri = domGrow(cs.agri, 4, capA);
          else cs.comm = domGrow(cs.comm, 4, capC);
          developed += 1;
        }
        const room = Math.max(0, cityCap(cs) - Math.round(cs.troops || 0));
        const want = Math.min(room, Math.round((cp.policy === 'grow' ? 520 : 380) * (1 + (gov ? gov.tong * 0.002 : 0))));
        if (want >= 80 && (cs.gold || 0) >= Math.round(want * 0.5) && (cs.food || 0) >= Math.round(want * 0.6)) {
          cs.gold = (cs.gold || 0) - Math.round(want * 0.5);
          cs.food = (cs.food || 0) - Math.round(want * 0.6);
          cs.troops = Math.round(cs.troops || 0) + want;
          drafted += want;
        }
      });
      if (developed || drafted) acts.push(`내정 ${developed}곳 · 징병 +${fmt(drafted)}`);
      /* ② 후방 → 전방 수송 (병력·금·군량) */
      const front = ids.filter((id) => enemyNeighborsOf(id).length > 0);
      const rear = ids.filter((id) => enemyNeighborsOf(id).length === 0);
      let moved = 0;
      if (front.length && rear.length) {
        const targetId = front.slice().sort((a, b) => (s.cities[a].troops || 0) - (s.cities[b].troops || 0))[0];
        const tc = s.cities[targetId];
        rear.forEach((id) => {
          const rc = s.cities[id];
          const keepT = Math.max(1000, Math.round(cityCap(rc) * 0.25));
          const sendT = Math.max(0, Math.round(((rc.troops || 0) - keepT) * 0.6));
          const sendG = Math.max(0, Math.round(((rc.gold || 0) - 300) * 0.5));
          const sendF = Math.max(0, Math.round(((rc.food || 0) - 420) * 0.5));
          if (sendT > 0) { rc.troops -= sendT; tc.troops = (tc.troops || 0) + sendT; moved += sendT; }
          if (sendG > 0) { rc.gold -= sendG; tc.gold = (tc.gold || 0) + sendG; }
          if (sendF > 0) { rc.food -= sendF; tc.food = (tc.food || 0) + sendF; }
        });
        if (moved > 0) acts.push(`수송 ${SK.CITY[targetId].name} 병력 +${fmt(moved)}`);
      }
      /* ③ 적극 공세면 이웃 적성 하나를 자동 공략 (군단당 달 1회) */
      if (cp.policy !== 'grow') {
        for (const id of front) {
          const cs = s.cities[id];
          const troops = Math.round(cs.troops || 0);
          const food = Math.round(cs.food || 0);
          if (troops < 3200 || food < 600) continue;
          const cands = enemyNeighborsOf(id).filter((tid) => {
            const f = s.cities[tid].owner;
            if (f === 'neutral') return true;
            if (s.truce && s.truce[f] > (s.turn || 1)) return false;
            if (s.pacts && s.pacts[f] && s.pacts[f].kind === 'pact') return false;
            return true;
          }).sort((a, b) => cityPower(s.cities[a]) - cityPower(s.cities[b]));
          if (!cands.length) continue;
          const tid = cands[0];
          const tcs = s.cities[tid];
          const send = Math.round(troops * 0.66);
          /* v6.12 — 장수가 있는 군단 성은 '실제 전장'으로 출진한다.
             달 바꿈 중에는 창을 띄울 수 없어 큐에 넣고, 월정산 뒤에
             [관전하기] / [자동결산]을 고르게 한다 (예전에는 화면 없이 숫자로만 결산됐다). */
          const squad = cityGens(id).slice(0, 6);
          if (squad.length) {
            corpsBattleQueuePush(s, { corpsId: cp.id, corpsName: cp.name, from: id, target: tid, troops: send });
            acts.push(`${SK.CITY[id].name} → ${SK.CITY[tid].name} 출진 (${fmt(send)})`);
            break;
          }
          const atk = send * govMul * (1 + setB.atk) * (0.92 + Math.random() * 0.16);
          const def = cityPower(tcs) * 1.05;
          cs.troops = troops - send;
          cs.food = Math.max(0, food - Math.round(send / 1000 * 20));
          const prevOwner = tcs.owner;
          if (atk > def) {
            const prevGenIds = (tcs.genIds || []).slice();
            const join = [];
            (tcs.genIds || []).forEach((gid) => { if (Math.random() < 0.3 && join.length < 1) join.push(gid); });
            if (SK.noteCapture) SK.noteCapture(tid, prevOwner, PF());   // v6.14a — 멸망 속보용
            tcs.owner = PF();
            tcs.troops = Math.max(600, Math.round(send - def * 0.7));
            tcs.def = Math.max(28, Math.round((tcs.def || 50) * 0.85));
            tcs.loyalty = 48;
            tcs.bandit = false;
            tcs.governor = null;
            tcs.advisor = null;
            tcs.auto = true;
            tcs.genIds = [];
            join.forEach((gid) => {
              const g = SK.GEN_BY_ID[gid];
              if (!g || (s.heroes || []).some((h) => h.genId === gid)) return;
              const hero = makeHero(g.name, tid, joinLevelOf(g));
              if (hero) { hero.loyal = 62; SK.addHero(s, hero); }
            });
            /* v5.77 — 점령당한 성의 옛 장수는 자기 세력의 남은 성으로 퇴각한다 */
            const retreat = SK.retreatEnemyGens ? SK.retreatEnemyGens(s, prevOwner, tid, prevGenIds, join) : null;
            if (retreat && retreat.count) acts.push(`옛 ${SK.factionName(prevOwner)} 장수 ${retreat.count}명 ${SK.CITY[retreat.cityId].name}으로 퇴각`);
            if (cp.cityIds.length < CORPS_CITY_MAX && corpsCitiesTotal(s, cp.id) < CORPS_TOTAL_MAX) cp.cityIds.push(tid);
            if (SK.fameAdd) SK.fameAdd('cityCapture', { cityId: tid, type: (SK.CITY[tid] || {}).type });
            else s.fame = (s.fame || 0) + 6;
            if (SK.pruneLandlessFactions) { try { SK.pruneLandlessFactions(s); } catch (e) { /* ignore */ } }
            syncFactionCities(s);
            acts.push(`${SK.CITY[id].name} → ${SK.CITY[tid].name} 점령! (${SK.factionName(prevOwner)}에서 넘겨받음)`);
            news.push({ kind: 'capture', text: `총도독 ${cp.name}(${SK.CITY[id].name})이 ${SK.CITY[tid].name}을 점령했습니다` });
            break;
          } else {
            tcs.troops = Math.max(300, Math.round((tcs.troops || 0) - atk * 0.5));
            acts.push(`${SK.CITY[id].name} → ${SK.CITY[tid].name} 공략 실패 (적 잔여 ${fmt(tcs.troops)})`);
            news.push({ kind: 'repelled', text: `총도독 ${cp.name}의 ${SK.CITY[tid].name} 공략이 막혔습니다` });
            break;
          }
        }
      }
      if (acts.length) lines.push({ corps: `${cp.name} · ${gov ? gov.name : '미임명'}`, text: acts.join(' · ') });
    });
    /* 점령으로 군단에 새 성이 붙으면 지도 마커·색을 다시 그린다 */
    if (news.some((n) => n.kind === 'capture')) {
      if (typeof syncFactionCities === 'function') syncFactionCities(s);
    }
    return { lines: lines, news: news };
  }
  SK.runCorpsTurn = runCorpsTurn;

  /* ══════════════════════════════════════════════════════════════
     v5.87b — 명성 보상 상향 (왕 40,000 · 황제 60,000까지 실제로 닿게)
     · 성 함락 350~500 · 세력 멸망 1,200 · 전투 승리 120~250 · 수성 승리 160
     · 내정 명령 완료 45 · 탐색 60 · 외교 성사 25 · 성 증축 300
     v5.86까지 성 함락이 +12였으므로 80성을 다 먹어도 명성이 1,000을 넘지 못했다.
     이제 80성 + 27세력 멸망 + 내정·전투로 왕(40,000)·황제(60,000)에 닿는다.
     ══════════════════════════════════════════════════════════════ */
  const FAME_GAIN = {
    cityCapture: 350, capitalBonus: 150, midBonus: 75, fortBonus: 50,
    factionDestroy: 1200, battleWin: 120, battleWinMax: 250, defendWin: 160,
    domestic: 45, explore: 60, diplomacy: 25, upgradeCity: 300,
  };
  SK.FAME_GAIN = FAME_GAIN;
  function fameGainOf(kind, ctx) {
    const c = ctx || {};
    switch (kind) {
      case 'cityCapture': {
        const t = c.type || ((CITY[c.cityId] || {}).type) || 'town';
        return FAME_GAIN.cityCapture
          + (t === 'capital' ? FAME_GAIN.capitalBonus : t === 'mid' ? FAME_GAIN.midBonus
            : (t === 'pass' || t === 'fortress') ? FAME_GAIN.fortBonus : 0);
      }
      case 'factionDestroy': return FAME_GAIN.factionDestroy * Math.max(1, Number(c.count) || 1);
      case 'battleWin': {
        const down = Math.max(0, Number(c.defeated) || 0);
        return clamp(FAME_GAIN.battleWin + Math.floor(down / 120), FAME_GAIN.battleWin, FAME_GAIN.battleWinMax);
      }
      case 'defendWin': return FAME_GAIN.defendWin;
      case 'domestic': return FAME_GAIN.domestic;
      case 'explore': return FAME_GAIN.explore;
      case 'diplomacy': return FAME_GAIN.diplomacy;
      case 'upgradeCity': return FAME_GAIN.upgradeCity;
      default: return 0;
    }
  }
  /* 명성을 더하고, 작위가 올랐으면 그 자리에서 알린다 */
  function fameAdd(kind, ctx) {
    const s = SK.state;
    if (!s) return 0;
    const gain = fameGainOf(kind, ctx);
    if (!gain) return 0;
    const before = Number(s.fame) || 0;
    s.fame = Math.max(0, before + gain);
    const prev = SK.rankFor(before);
    const now = SK.rankFor(s.fame);
    if (now && prev && now.title !== prev.title) {
      SK.toast(`명성 ${fmt(s.fame)} — 작위가 [${now.title}](으)로 올랐습니다!`);
      if (SK.sfx) SK.sfx.play('levelup');
    }
    return gain;
  }
  SK.fameAdd = fameAdd;
  SK.fameGainOf = fameGainOf;

  /* ══════════════════════════════════════════════════════════════
     v5.87b — 성 증축 (소도시 → 중도시 → 대도시)
     · 아군 성의 금고에서 금 10,000을 쓰고, 인구·평균 발전도를 채우면 승격
     · 승격하면 시설 칸(6→8→10) · 인구 상한(26만→42만→70만)이 늘어
       최대 병력(인구 17%)과 월 수입(도시 배율 1 → 1.22 → 1.5)이 함께 오른다
     · 성 종류는 SK.CITY(정적 데이터)에 살므로, 저장에는 s.cityUpgrade 만 남기고
       불러올 때 applyCityUpgrades 가 다시 칠한다
     ══════════════════════════════════════════════════════════════ */
  const CITY_UP_RULES = {
    town: { from: '소도시', next: 'mid', to: '중도시', cost: 10000, minPop: 130000, minDev: 55 },
    mid: { from: '중도시', next: 'capital', to: '대도시', cost: 10000, minPop: 240000, minDev: 70 },
  };
  SK.CITY_UP_RULES = CITY_UP_RULES;
  function cityDevAvg(cs) {
    if (!cs) return 0;
    return Math.round(((Number(cs.agri) || 0) + (Number(cs.comm) || 0) + (Number(cs.def) || 0) + (Number(cs.loyalty) || 0)) / 4);
  }
  SK.cityDevAvg = cityDevAvg;
  /* 저장에 남긴 승격을 SK.CITY·슬롯에 다시 적용한다 (불러오기·새 판 시작) */
  function applyCityUpgrades(s) {
    const up = s && s.cityUpgrade;
    if (!up) return 0;
    let n = 0;
    Object.keys(up).forEach((id) => {
      const meta = CITY[id];
      const want = up[id];
      if (!meta || (want !== 'mid' && want !== 'capital')) return;
      if (meta.type !== want) { meta.type = want; n++; }
      meta.maxSlots = Math.max(Number(meta.maxSlots) || 0, slotCount(want));
      const cs = s.cities && s.cities[id];
      if (cs) ensureSlots(cs, meta);
    });
    return n;
  }
  SK.applyCityUpgrades = applyCityUpgrades;
  function canUpgradeCity(cityId) {
    const s = SK.state;
    const meta = CITY[cityId];
    const cs = s && s.cities && s.cities[cityId];
    if (!s || !meta || !cs) return { ok: false, reasons: ['없는 거점입니다.'] };
    const rule = CITY_UP_RULES[meta.type];
    if (!rule) return { ok: false, rule: null, meta, cs, reasons: [`${typeName(meta.type)}는 더 올릴 수 없습니다.`] };
    const reasons = [];
    if (cs.owner !== PF()) reasons.push('아군 성만 증축할 수 있습니다.');
    const gold = Math.round(cs.gold || 0);
    const pop = Math.round(cs.pop || 0);
    const dev = cityDevAvg(cs);
    if (gold < rule.cost) reasons.push(`이 성 금고가 모자랍니다 (금 ${fmt(rule.cost)} 필요 · 지금 ${fmt(gold)})`);
    if (pop < rule.minPop) reasons.push(`인구가 모자랍니다 (${fmt(rule.minPop)} 필요 · 지금 ${fmt(pop)})`);
    if (dev < rule.minDev) reasons.push(`평균 발전도가 모자랍니다 (${rule.minDev} 필요 · 지금 ${dev})`);
    return { ok: reasons.length === 0, reasons, rule, meta, cs, gold, pop, dev };
  }
  SK.canUpgradeCity = canUpgradeCity;
  function doCityUpgrade(cityId) {
    const check = canUpgradeCity(cityId);
    if (!check.ok) {
      if (SK.sfx) SK.sfx.play('deny');
      SK.toast(check.reasons[0] || '성 증축 조건이 모자랍니다.');
      return check;
    }
    const s = SK.state, meta = check.meta, cs = check.cs, rule = check.rule;
    cs.gold = Math.max(0, Math.round((cs.gold || 0) - rule.cost));
    s.cityUpgrade = s.cityUpgrade || {};
    s.cityUpgrade[cityId] = rule.next;
    meta.type = rule.next;
    meta.maxSlots = Math.max(Number(meta.maxSlots) || 0, slotCount(rule.next));
    ensureSlots(cs, meta);
    cs.def = clamp((Number(cs.def) || 0) + 3, 0, 100);
    const fameGain = fameAdd('upgradeCity', { cityId });
    SK.save();
    SK.refreshHud();
    if (window.SKMap) { try { SKMap.refresh(); } catch (e) { /* ignore */ } }
    if (SK.sfx) SK.sfx.play('levelup');
    SK.toast(`${meta.name} — ${SK.josa(rule.to, 'euro')} 승격! 시설 ${slotCount(rule.next)}칸 · 인구 상한 ${fmt(cityPopCap(meta))} · 명성 +${fameGain}`);
    return { ok: true, cityId, type: rule.next, slots: slotCount(rule.next), fameGain };
  }
  SK.doCityUpgrade = doCityUpgrade;
  function openCityUpgrade(cityId) {
    if (SK.corpsGuard && SK.corpsGuard(cityId)) return;
    const s = SK.state;
    if (!s || !cityId) return;
    const check = canUpgradeCity(cityId);
    const meta = CITY[cityId], cs = s.cities[cityId];
    const cur = typeName(meta.type);
    const rule = check.rule;
    const okTag = (on, v) => `<b class="cup-v ${on ? 'on' : 'off'}">${v}</b>`;
    let body = '';
    if (!rule) {
      body = `<div class="cup"><p class="cup-head"><b>${meta.name}</b> · ${cur}</p>
        <p class="cup-note">더 위의 도시로는 올릴 수 없는 거점입니다 — 시설 ${slotCount(meta.type)}칸 · 인구 상한 ${fmt(cityPopCap(meta))}.</p></div>`;
    } else {
      const goldOk = check.gold >= rule.cost;
      const popOk = check.pop >= rule.minPop;
      const devOk = check.dev >= rule.minDev;
      body = `<div class="cup">
        <p class="cup-head"><b>${meta.name}</b> · ${cur} → <b class="cup-to">${rule.to}</b></p>
        <div class="cup-rows">
          <div><span>비용 (이 성 금고)</span>${okTag(goldOk, `${fmt(rule.cost)} / ${fmt(check.gold)}`)}</div>
          <div><span>인구</span>${okTag(popOk, `${fmt(rule.minPop)} / ${fmt(check.pop)}`)}</div>
          <div><span>평균 발전도 <em>(농업·상업·성벽·민심 평균)</em></span>${okTag(devOk, `${rule.minDev} / ${check.dev}`)}</div>
        </div>
        <div class="cup-gain">
          <b>승격하면</b>
          <span>시설 ${slotCount(meta.type)} → <b>${slotCount(rule.next)}칸</b></span>
          <span>인구 상한 ${fmt(cityPopCap(meta))} → <b>${fmt(cityPopCap({ type: rule.next }))}</b></span>
          <span>최대 병력(인구 17%) ${fmt(Math.floor((cs.pop || 0) * CAP_RATE))} → 인구가 자라는 만큼 <b>${fmt(Math.floor(cityPopCap({ type: rule.next }) * CAP_RATE))}</b>까지</span>
          <span>월 수입 배율 ${econMul(meta)} → <b>${econMul({ type: rule.next })}</b> · 성벽 ${(SK.siegeRingsOfCity ? SK.siegeRingsOfCity(meta) : 1)}중 → <b>${SK.siegeRingsOfCity ? SK.siegeRingsOfCity({ type: rule.next }) : 1}중</b> · 명성 +${FAME_GAIN.upgradeCity}</span>
        </div>
        ${check.ok ? '<p class="cup-note">조건을 모두 채웠습니다. 승격하면 되돌릴 수 없습니다.</p>'
          : `<p class="cup-note warn">아직 조건이 남았습니다 — ${check.reasons.join(' · ')}</p>`}
      </div>`;
    }
    const actions = [{ label: '닫기' }];
    if (rule && check.ok) {
      actions.push({ label: `승격 (금 ${fmt(rule.cost)})`, primary: true, onClick: () => {
        doCityUpgrade(cityId);
        if (document.querySelector('#screen-city.active')) SK.openCity(cityId);
      } });
    }
    SK.modal({ kicker: `성 증축 · ${meta.name}`, title: rule ? `${rule.to}로 올릴까` : '증축할 수 없음', body, actions, wide: true });
  }
  SK.openCityUpgrade = openCityUpgrade;
  /* 성 요약(내정 탭)에 붙는 증축 줄 — 성 화면에서 바로 승격으로 들어간다 */
  function cityUpgradeRowHtml(cityId) {
    const check = canUpgradeCity(cityId);
    const rule = check.rule;
    const meta = CITY[cityId];
    if (!rule) return `<div class="ci-up"><span class="ci-up-lb">성 규모</span><b>${typeName(meta.type)}</b><em>최고 규모</em></div>`;
    return `<div class="ci-up${check.ok ? ' ready' : ''}">
      <span class="ci-up-lb">성 증축</span>
      <b>${typeName(meta.type)} → ${rule.to}</b>
      ${check.ok ? `<button type="button" id="btn-city-upgrade" class="ci-up-btn">승격 ▸</button>`
        : `<em>금 ${fmt(rule.cost)} · 인구 ${fmt(rule.minPop)} · 발전도 ${rule.minDev}</em><button type="button" id="btn-city-upgrade" class="ci-up-btn ghost">조건 보기</button>`}
    </div>`;
  }
  SK.cityUpgradeRowHtml = cityUpgradeRowHtml;

  /* ══════════════════════════════════════════════════════════════
     v5.87b — 외교 친화도 (세력별 0~100) · 증정 · 교환 · 동맹 조건
     · 기본 30에서 시작해 금·쌀을 주고(증정) 사고팔면(교환) 오른다
     · 40 이상이면 휴전, 65 이상이면 동맹을 청할 수 있다
     · 값은 s.affinity[fid] 에 남고, 없으면 지금 조약(동맹 80 · 휴전 55)에서 유추한다
     ══════════════════════════════════════════════════════════════ */
  const AFF = {
    DEFAULT: 30, TRUCE_MIN: 40, ALLY_MIN: 65,
    GIFT_GOLD: { amount: 1500, gain: 12 },
    GIFT_FOOD: { amount: 3000, gain: 12 },
    TRADE_G2F: { giveGold: 1000, getFood: 2000, gain: 6 },
    TRADE_F2G: { giveFood: 2400, getGold: 1000, gain: 6 },
  };
  SK.AFF = AFF;
  function affinityOf(fid) {
    const s = SK.state;
    if (!s || fid == null) return AFF.DEFAULT;
    if (String(fid) === String(PF())) return 100;
    const v = s.affinity && s.affinity[fid];
    if (typeof v === 'number') return clamp(Math.round(v), 0, 100);
    const kind = s.pacts && s.pacts[fid] && s.pacts[fid].kind;
    if (kind === 'pact') return 80;
    const left = s.truce && s.truce[fid] ? (Number(s.truce[fid]) || 0) - (s.turn || 1) : 0;
    if (left > 0) return 55;
    return AFF.DEFAULT;
  }
  SK.affinityOf = affinityOf;
  function setAffinity(fid, v) {
    const s = SK.state;
    if (!s || fid == null) return AFF.DEFAULT;
    s.affinity = s.affinity || {};
    s.affinity[fid] = clamp(Math.round(Number(v) || 0), 0, 100);
    return s.affinity[fid];
  }
  function addAffinity(fid, d) { return setAffinity(fid, affinityOf(fid) + (Number(d) || 0)); }
  SK.setAffinity = setAffinity;
  SK.addAffinity = addAffinity;
  function affinityLabel(v) {
    if (v >= 80) return '굳은 우호';
    if (v >= AFF.ALLY_MIN) return '동맹 가능';
    if (v >= AFF.TRUCE_MIN) return '휴전 가능';
    if (v >= 20) return '경계';
    return '적대';
  }
  SK.affinityLabel = affinityLabel;
  /* 증정 — 이 성의 금고·창고에서 내준다 */
  function giftFaction(cityId, fid, kind) {
    const s = SK.state;
    if (!s || !fid) return { ok: false };
    SK.setPurse(cityId);
    const preset = kind === 'food' ? AFF.GIFT_FOOD : AFF.GIFT_GOLD;
    const res = kind === 'food' ? 'food' : 'gold';
    const label = res === 'gold' ? '금' : '쌀';
    if ((Number(s[res]) || 0) < preset.amount) {
      if (SK.sfx) SK.sfx.play('deny');
      SK.toast(`${label}이(가) 모자랍니다 — 이 성에 ${fmt(preset.amount)} 필요(지금 ${fmt(Number(s[res]) || 0)}).`);
      return { ok: false };
    }
    s[res] = Math.max(0, (Number(s[res]) || 0) - preset.amount);
    const aff = addAffinity(fid, preset.gain);
    SK.refreshHud();
    SK.save();
    if (SK.sfx) SK.sfx.play('coin');
    SK.toast(`${SK.factionName(fid)}에 ${label} ${fmt(preset.amount)} 증정 — 친화도 +${preset.gain} (${aff}/100)`);
    return { ok: true, affinity: aff };
  }
  function tradeFaction(cityId, fid, mode) {
    const s = SK.state;
    if (!s || !fid) return { ok: false };
    SK.setPurse(cityId);
    const r = mode === 'foodToGold' ? AFF.TRADE_F2G : AFF.TRADE_G2F;
    if (mode === 'foodToGold') {
      if ((Number(s.food) || 0) < r.giveFood) {
        if (SK.sfx) SK.sfx.play('deny');
        SK.toast(`쌀이 모자랍니다 (${fmt(r.giveFood)} 필요).`);
        return { ok: false };
      }
      s.food = Math.max(0, (Number(s.food) || 0) - r.giveFood);
      s.gold = (Number(s.gold) || 0) + r.getGold;
    } else {
      if ((Number(s.gold) || 0) < r.giveGold) {
        if (SK.sfx) SK.sfx.play('deny');
        SK.toast(`금이 모자랍니다 (${fmt(r.giveGold)} 필요).`);
        return { ok: false };
      }
      s.gold = Math.max(0, (Number(s.gold) || 0) - r.giveGold);
      s.food = (Number(s.food) || 0) + r.getFood;
    }
    const aff = addAffinity(fid, r.gain);
    SK.refreshHud();
    SK.save();
    if (SK.sfx) SK.sfx.play('coin');
    SK.toast(mode === 'foodToGold'
      ? `${SK.factionName(fid)}과 교환 — 쌀 ${fmt(r.giveFood)} → 금 ${fmt(r.getGold)} (친화도 ${aff})`
      : `${SK.factionName(fid)}과 교환 — 금 ${fmt(r.giveGold)} → 쌀 ${fmt(r.getFood)} (친화도 ${aff})`);
    return { ok: true, affinity: aff };
  }
  SK.giftFaction = giftFaction;
  SK.tradeFaction = tradeFaction;
  /* 친화도 외교 창 — 세력 목록 + 증정·교환·휴전·동맹 */
  function openAffinity(cityId) {
    const s = SK.state;
    if (!s) return;
    const me = PF();
    SK.setPurse(cityId);
    const byF = {};
    SK.CITY_LIST.forEach((c) => {
      const cs = s.cities[c.id];
      if (!cs || !cs.owner || cs.owner === me || cs.owner === 'neutral') return;
      const row = byF[cs.owner] || (byF[cs.owner] = { fid: cs.owner, cities: 0, near: 99 });
      row.cities += 1;
    });
    const mine = SK.CITY_LIST.filter((c) => s.cities[c.id] && s.cities[c.id].owner === me);
    const dist = {};
    mine.forEach((c) => { dist[c.id] = 0; });
    let frontier = mine.map((c) => c.id);
    for (let hop = 1; hop <= 3; hop++) {
      const next = [];
      frontier.forEach((id) => {
        (SK.neighbors(id) || []).concat(SK.seaNeighbors ? SK.seaNeighbors(id) : []).forEach((n) => {
          if (dist[n] == null) { dist[n] = hop; next.push(n); }
        });
      });
      frontier = next;
    }
    SK.CITY_LIST.forEach((c) => {
      const cs = s.cities[c.id];
      const row = byF[cs && cs.owner];
      if (!row) return;
      const d = dist[c.id] == null ? 99 : dist[c.id];
      if (d < row.near) row.near = d;
    });
    const rows = Object.keys(byF).map((k) => byF[k])
      .sort((a, b) => (a.near - b.near) || (affinityOf(b.fid) - affinityOf(a.fid)));
    if (!rows.length) { SK.toast('외교할 세력이 없습니다.'); return; }
    const nearN = rows.filter((r) => r.near <= 1).length;
    const cardOf = (r) => {
      const fid = r.fid;
      const f = SK.factionInfo(fid);
      const aff = affinityOf(fid);
      const kind = s.pacts && s.pacts[fid] ? s.pacts[fid].kind : null;
      const left = s.truce && s.truce[fid] ? Math.max(0, (Number(s.truce[fid]) || 0) - (s.turn || 1)) : 0;
      const status = left > 0 ? (kind === 'pact' ? `동맹 ${left}개월` : `휴전 ${left}개월`) : '교전';
      const truceOk = aff >= AFF.TRUCE_MIN, allyOk = aff >= AFF.ALLY_MIN;
      return `<div class="aff-card" data-fid="${fid}">
        <div class="aff-head"><span class="aff-flag" style="background:${f.color}">${SK.markOf(f)}</span>
          <b>${f.name}</b><em>성 ${r.cities}${r.near <= 1 ? ' · 국경' : ''}</em>
          <span class="aff-badge ${allyOk ? 'ally' : truceOk ? 'truce' : 'war'}">${status}</span></div>
        <div class="aff-meter">
          <i class="aff-fill" style="width:${aff}%"></i>
          <s class="aff-tick" style="left:${AFF.TRUCE_MIN}%" title="휴전 ${AFF.TRUCE_MIN}"></s>
          <s class="aff-tick ally" style="left:${AFF.ALLY_MIN}%" title="동맹 ${AFF.ALLY_MIN}"></s>
          <span class="aff-num">친화도 <b>${aff}</b> / 100 · ${affinityLabel(aff)}</span>
        </div>
        <div class="aff-btns">
          <button type="button" data-act="gift-gold" data-fid="${fid}">증정 금 ${fmt(AFF.GIFT_GOLD.amount)} <em>+${AFF.GIFT_GOLD.gain}</em></button>
          <button type="button" data-act="gift-food" data-fid="${fid}">증정 쌀 ${fmt(AFF.GIFT_FOOD.amount)} <em>+${AFF.GIFT_FOOD.gain}</em></button>
          <button type="button" data-act="trade-g2f" data-fid="${fid}">교환 금 ${fmt(AFF.TRADE_G2F.giveGold)}→쌀 ${fmt(AFF.TRADE_G2F.getFood)} <em>+${AFF.TRADE_G2F.gain}</em></button>
          <button type="button" data-act="trade-f2g" data-fid="${fid}">교환 쌀 ${fmt(AFF.TRADE_F2G.giveFood)}→금 ${fmt(AFF.TRADE_F2G.getGold)} <em>+${AFF.TRADE_F2G.gain}</em></button>
          <button type="button" class="wide${truceOk ? '' : ' off'}" data-act="truce" data-fid="${fid}">휴전 (${AFF.TRUCE_MIN}+)</button>
          <button type="button" class="wide${allyOk ? '' : ' off'}" data-act="ally" data-fid="${fid}">동맹 (${AFF.ALLY_MIN}+)</button>
        </div>
        ${(!truceOk || !allyOk) ? `<p class="aff-why">${aff < AFF.TRUCE_MIN ? `휴전까지 친화도 ${AFF.TRUCE_MIN - aff} · ` : ''}${aff < AFF.ALLY_MIN ? `동맹까지 ${AFF.ALLY_MIN - aff} 남았습니다 — 증정·교환으로 올리세요.` : ''}</p>` : ''}
      </div>`;
    };
    const near = rows.filter((r) => r.near <= 2);
    const far = rows.filter((r) => r.near > 2);
    const body = `<p class="talent-note">세력마다 <b>친화도 0~100</b>이 있습니다(기본 30). 금·쌀을 <b>증정</b>하거나 <b>교환</b>하면 오르고,
      <b>${AFF.TRUCE_MIN} 이상</b>이면 휴전 · <b>${AFF.ALLY_MIN} 이상</b>이면 동맹을 청할 수 있습니다. 국경을 맞댄 세력 <b>${nearN}</b>곳.</p>
      <div class="aff-list">${near.map(cardOf).join('')}</div>
      ${far.length ? `<button class="dp-more" data-affmore="1">먼 세력 ${far.length}곳 더 보기 ▾</button><div class="aff-list" data-afffar="1" hidden>${far.map(cardOf).join('')}</div>` : ''}`;
    const m = SK.modal({ kicker: `${CITY[cityId].name} · 외교`, title: '친화도 외교', body, wide: true, actions: [{ label: '닫기' }] });
    const more = m.el.querySelector('[data-affmore]');
    if (more) {
      more.onclick = () => {
        const box = m.el.querySelector('[data-afffar]');
        if (!box) return;
        box.hidden = !box.hidden;
        more.textContent = box.hidden ? more.dataset.closed : '먼 세력 접기 ▴';
        SK.sfx.play('ui');
      };
      more.dataset.closed = more.textContent;
    }
    const reopen = () => { m.close(); setTimeout(() => openAffinity(cityId), 40); };
    m.el.querySelectorAll('[data-act]').forEach((b) => {
      b.onclick = () => {
        const fid = b.dataset.fid;
        const act = b.dataset.act;
        if (act === 'gift-gold') { if (giftFaction(cityId, fid, 'gold').ok) reopen(); }
        else if (act === 'gift-food') { if (giftFaction(cityId, fid, 'food').ok) reopen(); }
        else if (act === 'trade-g2f') { if (tradeFaction(cityId, fid, 'goldToFood').ok) reopen(); }
        else if (act === 'trade-f2g') { if (tradeFaction(cityId, fid, 'foodToGold').ok) reopen(); }
        else if (act === 'truce' || act === 'ally') {
          const need = act === 'ally' ? AFF.ALLY_MIN : AFF.TRUCE_MIN;
          const aff = affinityOf(fid);
          if (aff < need) {
            if (SK.sfx) SK.sfx.play('deny');
            SK.toast(`${act === 'ally' ? '동맹' : '휴전'}은 친화도 ${need} 이상에서 청할 수 있습니다 (지금 ${aff}).`);
            return;
          }
          m.close();
          setTimeout(() => openPeaceTerms(cityId, fid), 40);
        }
      };
    });
  }
  SK.openAffinity = openAffinity;

  /* ══════════════════════════════════════════════════════════════
     v5.87b — 관직 · 지휘 병력 상한 안내 (상세·관직창 공용)
     ══════════════════════════════════════════════════════════════ */
  function officeCapRows(branch) {
    const pool = SK.OFFICES.filter((o) => o.branch === branch);
    return pool.map((o) => {
      const bonus = SK.officeTroopBonusOf({ appoint: o.key }) || 0;
      return `<div class="ocg-row"><span>${o.name}</span><b>+${fmt(bonus)}명</b></div>`;
    }).join('');
  }
  function openOfficeGuide(hero) {
    const parts = hero ? SK.troopCapParts(hero) : null;
    const line = (n, v) => `<div class="ocg-row"><span>${n}</span><b>${v}</b></div>`;
    const heroBox = parts ? `<div class="ocg-now">
      <b>${hero.name}</b> <em>Lv.${parts.lv}${parts.isLord ? ' · 군주' : ''}</em>
      <div class="ocg-rows">
        ${line('기본', `+${fmt(parts.base)}`)}
        ${line(`레벨 (Lv.${parts.lv})`, `+${fmt(parts.lvBonus)}`)}
        ${line(`관직 (${SK.officeOf(hero).name})`, `+${fmt(parts.officeBonus)}`)}
        ${parts.isLord ? line('명성', `+${fmt(parts.fameBonus)}`) : ''}
        ${line('지금 출진 상한', `<b class="ocg-cap">${fmt(parts.cap)}명</b>`)}
      </div></div>` : '';
    const body = `<div class="ocg">
      ${heroBox}
      <p class="ocg-sum">기본 <b>2,000명</b> + 레벨 보너스(<b>Lv당 +50 · Lv.21부터 +1,000 상한</b>) + 관직 보너스(<b>최대 +2,000</b>)
        ${hero && parts && parts.isLord ? ' + 군주 명성 보너스(<b>명성/12 · 최대 +5,000</b>)' : ''}<br>
        → 일반 장수 최대 <b>5,000명</b> · 군주 최대 <b>10,000명</b></p>
      <div class="ocg-cols">
        <div><p class="ocg-h">무관</p><div class="ocg-rows">${officeCapRows('mil')}</div></div>
        <div><p class="ocg-h">문관</p><div class="ocg-rows">${officeCapRows('civ')}</div></div>
      </div>
      <p class="ocg-note">관직 없음은 보너스 0입니다. 레벨은 전투·내정·탐색으로 오르고, 관직은 군주 명성과 장수 공훈으로 서임합니다.</p>
    </div>`;
    SK.modal({ kicker: '관직 · 지휘', title: '지휘 병력 상한 안내', body, wide: true, actions: [{ label: '닫기', primary: true }] });
  }
  SK.openOfficeGuide = openOfficeGuide;

  /* ── 3. 플레이어 병력 비례 AI 스케일링 ──
     중후반에 내 평균 성 병력이 커지면 적도 그만큼 징병·침공한다 (0.8~2.2배로 제한) */
  function playerArmyAvg(s) {
    s = s || SK.state;
    if (!s) return 0;
    const mine = SK.CITY_LIST.filter((c) => s.cities[c.id] && s.cities[c.id].owner === PF());
    if (!mine.length) return 0;
    return mine.reduce((a, c) => a + (s.cities[c.id].troops || 0), 0) / mine.length;
  }
  function aiArmyAvg(s) {
    s = s || SK.state;
    if (!s) return 0;
    const ai = SK.CITY_LIST.filter((c) => {
      const o = s.cities[c.id] && s.cities[c.id].owner;
      return o && o !== PF() && o !== 'neutral';
    });
    if (!ai.length) return 0;
    return ai.reduce((a, c) => a + (s.cities[c.id].troops || 0), 0) / ai.length;
  }
  function aiPowerScale(s) {
    s = s || SK.state;
    const p = playerArmyAvg(s), a = aiArmyAvg(s);
    if (!p || !a) return 1;
    const raw = clamp(p / Math.max(1200, a), 0.8, 2.2);
    /* v5.81 — 3개월부터 조기 가동 (사용자 요청). 3개월 0 → 24개월 1.0 */
    const phase = clamp(((s.turn || 1) - 3) / 21, 0, 1);
    /* 난이도 공세 배율: 어려움·패왕은 같은 병력 차이에서도 더 세게 붙는다 */
    const aggr = (diffOf(s).aggr || 1);
    return (1 + (raw - 1) * phase) * (1 + (aggr - 1) * 0.5);
  }
  SK.aiPowerScale = aiPowerScale;
  SK.playerArmyAvg = playerArmyAvg;
  SK.aiArmyAvg = aiArmyAvg;

  function advanceMonth() {
    const s = SK.state;
    if (!s || s.over) return;
    /* v5.26 — 월정산의 '세수−봉급'과 '실제 금고 증감'이 다를 때 이유를 보여 주려고 시직값을 잡아 둔다 */
    const goldStart = SK.totalGold(s), foodStart = SK.totalFood(s);
    /* v5.96 — 월정산 맨 위 요약(금·군량·병력)을 위한 달 시작 병력 */
    const troopsStart = totalTroops() + marchTroopsOf(s);
    const prevYear = s.eraYear || (195 + s.year);
    s.month += 1;
    if (s.month >= 12) { s.month = 0; s.year += 1; if (s.eraYear) s.eraYear += 1; }
    s.turn += 1;
    /* v5.27 — 새로 차지한 성에 장수가 들어와도 태수·군사가 비어 있어
       (성 화면을 열기 전까지) 자동 내정이 돌지 않았다. 달이 바뀌 때마다
       군주 우선 규칙으로 빈 태수·군사를 다시 앉힌다. */
    if (enforceLordGovernor(s)) SK.save();
    /* v5.88 — 길에 오른 수송대·장수가 한 칸씩 나아가고, 도착한 것은 이 달에 풀린다 */
    const transitLog = transitStep(s);
    const rfgLog = reinforceStep(s);
    if (rfgLog) transitLog.push(rfgLog);
    /* v5.88 — 지난달에 지은·올린 건물 (월정산 '완공' 줄) */
    const buildRows = (s.buildLog || []).filter((e) => e && e.turn === (s.turn || 1) - 1);
    // 달이 바뀌기 전에 태수들이 남은 행동으로 내정을 마친다 (본성·태수 없는 성 제외)
    const autoLog = runAutoDomestic(s);
    let tax = 0, pop = 0, popGrowth = 0, popLoss = 0, unrest = 0, growCities = 0, shrinkCities = 0;
    /* v5.59 — 주둔병이 가득 차 징병 대신 인구가 가속된 성 (월정산 보고용) */
    let fullCities = 0;
    const gPct = 1 + (SK.techPct ? SK.techPct('goldPct') : 0) / 100;
    const taxRate = taxRateOf(s);
    SK.CITY_LIST.forEach((c) => {
      const st = s.cities[c.id];
      if (st.owner !== PF()) return;
      const base = econMul(c);
      const morale = st.loyalty;
      /* v5.40 — 정책 금 수입 배율 (상업 중시 +25% · 전시 체제 -15% 등) */
      const pfxMonth = policyFxOf(st);
      /* v5.63 — 세수식은 cityTaxOf 한 곳에 있다 (성 요약의 '월 금 순수입'과 같은 값) */
      const cityTax = cityTaxOf(c);
      tax += cityTax;
      st.gold = (st.gold || 0) + cityTax;   // v5.11 — 세수는 그 성 금고로
      // v5.5 — 인구는 민심·치안·농업·상업·시설 Lv 합을 함께 본다 (popMonthly)
      // v5.59 — 주둔병이 가득 찬 성은 징병을 멈추는 대신 인구가 더 빨리 는다(popFullMul)
      if (popFullMul(st) > 1) fullCities += 1;
      const growing = popMonthly(st, c);
      if (growing > 0) { popGrowth += growing; growCities += 1; }
      else if (growing < 0) { popLoss += -growing; shrinkCities += 1; }
      if (morale < 40) {
        unrest += 1;
        st.loyalty = clamp(st.loyalty - 1, 0, 100);
      }
      st.pop = Math.max(6000, st.pop + growing);
      /* v5.41 — 징집 보고와 실제 충원을 한 값으로 묶는다.
         예전에는 보고만 경제 배율을 곱해(+195) 실제로는 160만 들어가,
         월정산 숫자와 병력 유지가 매달 35명씩 어긋났다. */
      /* v5.48 — 관아 머리의 통솔 → 매달 자동 징집량 (최대 +6%)
         v5.81 — 모병 특기(adm.conscript) → +N% */
      const draftGain = Math.round(160 * base * (1 + officeBonusOf(c.id).tong) * (1 + cityAdminPct(c.id, 'conscript')));
      const troopsBefore = st.troops;
      st.troops = clamp(st.troops + draftGain, 0, cityCap(st));
      pop += Math.max(0, Math.round(st.troops - troopsBefore));
      st.pop = Math.min(cityPopCap(c), st.pop);
      if ((st.def < Math.min(100, domCapOf(st, 'def'))) && Math.random() < 0.25) st.def = domGrow(st.def, 1, domCapOf(st, 'def'));
      /* v5.40 — 정책의 매달 민심 (농업 +2 · 전시 -1) + 보물 민심(+N% → 그 확률로 +1) */
      st.loyalty = clamp(st.loyalty + (Math.random() < 0.5 ? 1 : -1) + taxRate.loyal + (pfxMonth.loyalty || 0), 0, 100);
      if (Math.random() < Math.min(0.4, cityTfx(c.id, 'loyalty', 40) / 100)) st.loyalty = clamp(st.loyalty + 1, 0, 100);
      // 엉망인 성은 조금씩 스스로 회복한다
      if (st.agri < Math.min(45, domCapOf(st, 'agri')) && Math.random() < 0.3) st.agri = domGrow(st.agri, 1, domCapOf(st, 'agri'));
      if (st.comm < Math.min(45, domCapOf(st, 'comm')) && Math.random() < 0.3) st.comm = domGrow(st.comm, 1, domCapOf(st, 'comm'));
    });
    /* v5.12 — 대상인: 시장이 큰 성을 우선으로 가끔 찾아와 2개월 머문다.
       (남은 달은 grandMerchant에 저장. 군량 특가 + 보물 판매) */
    SK.CITY_LIST.forEach((c) => {
      const st = s.cities[c.id];
      if (!st || st.owner !== PF()) return;
      if (st.grandMerchant > 0) {
        st.grandMerchant -= 1;
        if (st.grandMerchant <= 0) { st.grandMerchant = 0; st.gmStock = []; }
      }
    });
    let gmVisit = null;
    if (Math.random() < 0.18) {
      const owned = SK.CITY_LIST.filter((c) => s.cities[c.id].owner === PF() && !(s.cities[c.id].grandMerchant > 0));
      if (owned.length) {
        const weight = (c) => {
          const sl = ((s.cities[c.id].slots) || []).find((x) => x.key === 'market');
          return sl ? 1 + (sl.lv || 1) * 1.6 : 1;
        };
        let tot = owned.reduce((a, c) => a + weight(c), 0), r = Math.random() * tot, chosen = owned[0];
        for (let i = 0; i < owned.length; i++) { r -= weight(owned[i]); if (r <= 0) { chosen = owned[i]; break; } }
        const csG = s.cities[chosen.id];
        csG.grandMerchant = 2;
        const ownedT = new Set(s.treasures || []);
        s.heroes.forEach((h) => Object.values(h.equip || {}).forEach((id) => ownedT.add(id)));
        const pool = SK.TREASURES.filter((t) => !ownedT.has(t.id) && treasureOpen(t));
        csG.gmStock = [];
        const nStock = 1 + (Math.random() < 0.4 ? 1 : 0);
        /* v5.87b — 상인 진열도 등급 확률을 따른다 (전설·영웅이 무더기로 깔리지 않게) */
        for (let i = 0; i < nStock && pool.length; i++) {
          const t = SK.rollTreasureFrom(pool, { source: 'merchant' });
          if (!t) break;
          csG.gmStock.push(t.id);
          pool.splice(pool.indexOf(t), 1);
        }
        gmVisit = { city: chosen.name, id: chosen.id };
      }
    }
    /* v5.12 — 재야 토호의 수비병 회복. AI의 실패한 요격으로 300명까지 깎인
       공백지가 거저먹기 표적이 되지 않게, 달마다 6%(최소 30명)씩 제자리로 돌아간다. */
    SK.CITY_LIST.forEach((c) => {
      const st = s.cities[c.id];
      if (!st || st.owner !== 'neutral') return;
      const base = 1500 + (hashStr(c.id) % 1001);
      if (st.troops < base) st.troops = Math.min(base, Math.round((st.troops || 0) + Math.max(60, base * 0.1)));
    });
    s.fame += 3;
    const rank = SK.rankFor(s.fame);
    const rankGold = rank.salaryGold || 0;
    /* v5.10 — 적 세력도 달마다 병력·성벽·내정·등용·장수 레벨을 함께 굴린다 */
    const aiGrowNews = runAiDomestic(s);
    s.heroes.forEach((h) => {
      h.actedThisMonth = false;
      if (s.cities[h.city] && s.cities[h.city].owner === PF()) {
        h.hp = maxHpOf(h.cls, h.lv);
        h.mp = maxMpOf(h.cls, h.lv);
      }
    });
    /* v5.93 — 수련관 배속 장수가 이번 달 수련 경험치·능력치를 얻는다 (행동력은 쓰지 않는다) */
    const academyLog = runAcademy(s);
    /* v5.97 — 기술 연구: 달이 바뀔 때마다 남은 개월 1 감소, 0이면 완료·해금 */
    const techLog = runTechResearch(s);
    /* v5.75 — 총도독 군단의 달 운영 (자동 내정·징병 → 후방 수송 → 자동 출진·점령) */
    const corpsRun = runCorpsTurn(s);
    /* v5.7 — AI 세력의 확장·공세 (플레이어 침공은 한 달 전 경고 뒤에 온다) */
    const aiNews = runAiCampaigns(s).concat(aiGrowNews || []).concat(corpsRun.news || []);
    /* v5.75 — 군단 점령·공략 소식도 지도 쪽 소식 목록에 남긴다 */
    if (corpsRun.news && corpsRun.news.length) s.aiNews = (s.aiNews || []).concat(corpsRun.news).slice(-6);
    /* v5.28 — AI끼리 성을 빼앗아 0성이 된 세력 정리 + 소식 */
    try {
      /* v6.14a — 소식에도 누가 마지막 성을 가져갔는지 적는다 */
      const q0 = (s.fallQueue || []).length;
      const goneNames = SK.pruneLandlessFactions ? SK.pruneLandlessFactions(s) : [];
      const newFalls = (s.fallQueue || []).slice(q0);
      goneNames.forEach((nm) => {
        const it = newFalls.find((x) => x && (x.name === nm || (x.name || '').replace(/군$/, '') === String(nm).replace(/군$/, ''))) || null;
        const by = (it && it.byName)
          ? ` — ${it.byName}에게 마지막 성${it.cityName ? `(${it.cityName})` : ''}마저 빼앗겼습니다`
          : '';
        aiNews.push({ kind: 'warn', text: `${SK.josa(nm, 'i')} 마지막 성을 잃고 천하에서 사라졌습니다${by}` });
      });
    } catch (e) { /* ignore */ }
    // v5 — 건물 담당 장수는 이번 달 건물 일을 한 것으로 치고, 건물이 결산을 내놓는다
    /* v5.5 — [매달 최선]이 켜져 있으면 달이 바뀔 때 성마다 건물 배속을 다시 잡는다 */
    if (s.autoBestDuty) {
      SK.CITY_LIST.forEach((c) => {
        const st = s.cities[c.id];
        if (st.owner === PF()) autoAssignDuty(c.id, { silent: true });
      });
    }
    applyDuty(s);
    const slotLog = runSlots(s);
    /* v5.10 — 주점 배속: 반값 등용 협상 또는 보너스 탐색 */
    const tavernLog = runTavernDuty(s);
    /* v5.52 — 주점이 빈 성에 방랑 재야가 들어오면 주점 소식으로 먼저 알린다 */
    runWanderers(s).slice().reverse().forEach((w) => {
      tavernLog.unshift({ city: w.city, kind: 'wander',
        text: `방랑 재야 — ${SK.josa(w.name, 'i')} ${w.city} 주점(${w.tier}급)에 새로 모습을 드러냈습니다` });
    });
    /* v5.39 — 첩보소: 달마다 자동 첩보·이간·유언비어 (AI 첩보소 소식은 천하 소식에 합침) */
    const spyRun = runSpyOffices(s);
    const spyLog = spyRun.log;
    const wallLog = spyRun.wall || [];
    spyRun.news.forEach((n) => aiNews.push(n));
    /* v5.46 — 치안 40 미만 성의 도적 출몰 (금·병력 손실) */
    const banditLog = runBandits(s);
    const growth = [];
    slotLog.forEach((l) => (l.grow || []).forEach((g) => growth.push(g)));
    growth.sort((a, b) => (b.exp / b.need) - (a.exp / a.need));
    /* v5.40 — 공방 제작 보고 (완성·진행도) */
    const craftLog = slotLog.map((l) => l.craft).filter(Boolean);
    const marketGold = slotLog.reduce((a, x) => a + (x.gold || 0), 0);
    const farmGain = slotLog.reduce((a, x) => a + (x.food || 0), 0);
    /* ── v5.11 성별 금 결산: 세수·시장은 이미 각 성 금고에 들어갔다.
       장수 봉급은 그 장수가 있는 성에서, 군주 녹봉은 수도에서 낸다. ── */
    const payroll = payrollOf(s);
    const goldNet = tax + marketGold + rankGold - payroll;
    const payByCity = {};
    s.heroes.forEach((h) => {
      const cid = (h.city && s.cities[h.city] && s.cities[h.city].owner === PF()) ? h.city : s.playerCapital;
      if (!cid || !s.cities[cid]) return;
      payByCity[cid] = (payByCity[cid] || 0) + heroSalary(h);
    });
    let goldShort = 0;
    Object.keys(payByCity).forEach((cid) => {
      const cs = s.cities[cid];
      if (!cs) return;
      const need = payByCity[cid];
      if ((cs.gold || 0) >= need) cs.gold -= need;
      else { goldShort += need - (cs.gold || 0); cs.gold = 0; }
    });
    const capCs = s.cities[s.playerCapital];
    if (capCs && capCs.owner === PF()) capCs.gold = (capCs.gold || 0) + rankGold;
    /* ── v5.11 성별 군량 결산: 농원 비축(runSlots) + 10월 대수확 − 그 성 병력 유지비 ── */
    const isHarvest = s.month === ECON.harvestMonth;
    const harvest = isHarvest ? harvestOf(s) : { total: 0, rows: [] };
    const harvestBy = {};
    harvest.rows.forEach((r) => { harvestBy[r.id] = (harvestBy[r.id] || 0) + r.food; });
    const marchUpBy = {};
    (s.marches || []).forEach((m) => {
      const t = (m.units || []).reduce((a, u) => a + (u.troops || 0), 0);
      const mo = m.origin || m.from; if (mo) marchUpBy[mo] = (marchUpBy[mo] || 0) + t;
    });
    let upkeep = 0, foodNet = 0, famine = null;
    /* v5.65 — 군량 경고에 어느 성인지 이름을 붙인다 (예: 호로관 군량 바닥!) */
    const famineNames = (f) => {
      const names = (f && f.cities) || [];
      if (!names.length) return '군량이 바닥났습니다!';
      return names.length > 3 ? `${names.slice(0, 3).join(' · ')} 외 ${names.length - 3}곳` : names.join(' · ');
    };
    /* v5.20 — 목록의 '군량 순'은 농원 비축(runSlots가 이미 각 성 창고에 넣은 양)까지 더한 값이어야
       상단 '월 군량'과 실제 창고 증감이 맞는다. (예전에는 유지비만 빠져 −193처럼 보였다) */
    foodNet += farmGain;
    /* v6.11 — 군량 정산을 3단계로 나눈다 (개별 성 군량 고갈 억울함 해소)
       ① 성마다 순수지(창고 + 수확 − 유지비)만 계산한다
       ② 모자란 성은 다른 내 성의 잉여 군량에서 자동 보급한다 (relieveFoodShortage)
       ③ 그래도 모자란 성만 페널티 — 처음 바닥난 성은 그 달은 '경고'만 하고,
          다음 달까지 보급이 없을 때 민심·병력 손실을 준다(1턴 유예). */
    const foodRows = [];
    SK.CITY_LIST.forEach((c) => {
      const cs = s.cities[c.id];
      if (!cs || cs.owner !== PF()) return;
      /* v5.31 — 보물 군량 소모 −N% (성 단위) */
      const foodCut = Math.min(0.4, cityTfx(c.id, 'supply', 40) / 100);
      const up = Math.ceil(((cs.troops || 0) + (marchUpBy[c.id] || 0)) / 1000 * ECON.upkeepPer1000 * (1 - foodCut));
      upkeep += up;
      const harv = harvestBy[c.id] || 0;
      foodNet += harv - up;
      const before = Math.round(cs.food || 0);
      foodRows.push({ c, cs, up, harv, before, after: before + harv - up });
    });
    /* ② 세력 전체(이웃·후방 성)의 잉여 군량으로 모자란 성을 먼저 메운다 */
    const reliefLog = relieveFoodShortage(foodRows);
    /* ③ 남은 적자만 페널티 · 첫 달은 경고 유예 */
    const foodWarn = [];
    foodRows.forEach((r) => {
      const cs = r.cs;
      if (r.after < 0) {
        const short = -r.after;
        if (cs.foodWarn) {
          if (!famine) famine = { short: 0, lost: 0, cities: [] };
          famine.short += short;
          famine.cities.push(r.c.name);
          cs.food = 0;
          cs.loyalty = clamp(cs.loyalty - ECON.famineLoyalty, 0, 100);
          const lost = Math.round((cs.troops || 0) * ECON.famineDesert);
          cs.troops = Math.max(0, (cs.troops || 0) - lost);
          famine.lost += lost;
        } else {
          cs.food = 0;
          cs.foodWarn = true;
          foodWarn.push({ name: r.c.name, short });
        }
      } else {
        cs.food = r.after;
        if (r.after > 0 && cs.foodWarn) delete cs.foodWarn;
      }
    });
    /* v5.11 — 굶주리거나 금고가 빈 성에 이웃 내 성이 자동 보급 수송
       v6.11 — 세력 전체 잉여로 이미 긴급 보급한 성은 군랑을 또 보내지 않는다 */
    const supplyLog = autoSupplyNeighbors(s, { skipFood: new Set(reliefLog.map((r) => r.toId).filter(Boolean)) });
    /* v5.11 — 억류 포로: 충성 하락 · 탈출 · 몸값 제안 */
    const prisonNews = SK.prisonTick(s);
    const foodAfter = SK.totalFood(s);
    const troopsNow = totalTroops() + marchTroopsOf(s);
    /* v5.96 — 요약 줄의 병력 증감(달 시작 → 달 끝, 행군 병력 포함) */
    const troopDelta = Math.round(troopsNow - troopsStart);
    // 해가 바뀌면 새로 성년이 된 명장이 주점에 나타난다
    let debuted = [];
    if (s.month === 0 && (s.eraYear || 0) !== prevYear) debuted = SK.refreshDebut(s);
    cityActorUid = null;
    const ev = rollMonthEvent(s);
    /* v5.8 — 달 포대 선택지 사건 (상단·홍수역병·재야 명장) */
    const choiceEv = rollChoiceEvent(s);
    // 역사 연표 이벤트
    const sc = s.scenario ? SK.histById(s.scenario) : null;
    const tl = sc ? SK.timelineFor(sc, s.eraYear, s.month + 1) : null;
    /* v5.88 — 월별 역사 연표 팝업('천하 대난투 소식' — 3월 호로관 여포, 5월 동탁 장안 이사 …)을 끈다.
       사건은 본 것으로만 기록하고, 달이 바뀔 때 창을 띄우지 않는다. */
    let tlEv = null;
    if (tl) {
      s.timelineSeen = s.timelineSeen || [];
      if (s.timelineSeen.indexOf(tl.title) < 0) s.timelineSeen.push(tl.title);
    }
    /* v5.3 — 행군대가 한 달씩 전진하고, 도착·요격 사건을 예약한다 */
    stepMarches(s);
    /* v5.5 — 내정 수치는 모두 정수로 통일한다 (소수점 잔재 제거) */
    SK.CITY_LIST.forEach((c) => {
      const st = s.cities[c.id];
      if (!st) return;
      ['agri', 'comm', 'loyalty', 'order', 'def', 'train', 'pop', 'troops'].forEach((k) => {
        if (st[k] != null) st[k] = Math.round(st[k]);
      });
      (st.slots || []).forEach((sl) => { sl.exp = Math.round(sl.exp || 0); });
    });
    /* v5.9 — 부상병 회복: 달이 바뀌면 부상병의 35%(최소 200명)가 주둔병으로 돌아온다 */
    let woundHeal = 0;
    SK.CITY_LIST.forEach((c) => {
      const st = s.cities[c.id];
      if (!st || st.owner !== PF()) return;
      const w = Math.round(st.wounded || 0);
      if (!w) return;
      const cap = cityCap(st);
      const room = Math.max(0, cap - Math.round(st.troops || 0));
      /* v5.81 — 모병과 야전치료 특기: 달마다 회복률 +N% */
      const hRate = cityAdminPct(c.id, 'healRate');
      const heal = Math.min(w, room, Math.round(Math.max(Math.round(w * WOUND.healMonth), Math.min(w, WOUND.healMin)) * (1 + hRate)));
      if (heal <= 0) return;
      st.wounded = w - heal;
      st.troops = Math.round(st.troops || 0) + heal;
      woundHeal += heal;
    });
    SK.save();
    SK.refreshHud();
    if (window.SKMap) SKMap.refresh();
    /* v5.0.3 — 성 화면에서 [다음 달]을 누르면 열려 있던 성 화면도 새 달로 다시 그린다.
       (예전에는 대기 0명·이번 달 완료 표시가 그대로 남아 있었다) */
    const cityScr = document.getElementById('screen-city');
    const inCity = cityScr && cityScr.classList.contains('active');
    if (inCity && s.lastCity && s.cities[s.lastCity] && s.cities[s.lastCity].owner === PF()) {
      SK.openCity(s.lastCity);
    }
    SK.sfx.play('month');
    showMonthBanner(SK.dateLabel(s.eraYear || (195 + s.year), s.month));
    /* v5.96 — 월정산 세부 내정 로그 접기: 제목·건수만 보이고 본문은 <details>로 접는다 */
    const mrFold = (title, sub, chip, inner) => `<details class="mr-fold"><summary><span>${title}</span>${sub ? `<em>${sub}</em>` : ''}${chip ? `<i>${chip}</i>` : ''}</summary><div class="mr-fold-body">${inner}</div></details>`;
    /* v6.8a — 월정산 위 요약의 '병력 증감'과 본문(징집·부상병·이탈) 숫자가 달라 보이던 문제.
       징집·부상병·굶주림으로 설명되는 몫(troopKnown)과 그 밖의 변동(사건·전투·출진 귀환·수송 등)을
       나누어 '이 달 실제 병력(변동분 → 최종)'을 본문 맨 아래에 명시한다. */
    const troopKnown = Math.round(pop || 0) + Math.round(woundHeal || 0) - Math.round((famine && famine.lost) || 0);
    const troopOther = Math.round(troopDelta - troopKnown);
    const showReport = () => SK.modal({
      delay: 900,
      dismissible: false,   // v5.25 — 바깥을 잘못 눌러 월정산이 닫혀도 뒤이을 사건(요격·침공·선택지)이 사라지지 않게
      scrollHint: true,     // v6.8a — 아래에 더 있다는 것을 그라데이션·화살표로 바로 알린다
      kicker: SK.dateLabel(s.eraYear || (195 + s.year), s.month),
      title: '월정산',
      body: `<div class="month-report">
        <div class="mr-sum">
          <div class="mrs"><span>금 순수지</span><b class="${goldNet >= 0 ? 'plus' : 'minus'}">${goldNet >= 0 ? '+' : '−'}${fmt(Math.abs(goldNet))}</b><em>금고 ${fmt(SK.totalGold(s))}</em></div>
          <div class="mrs"><span>군량 순수지</span><b class="${foodNet >= 0 ? 'plus' : 'minus'}">${foodNet >= 0 ? '+' : '−'}${fmt(Math.abs(foodNet))}</b><em>창고 ${fmt(SK.totalFood(s))}</em></div>
          <div class="mrs"><span>병력 증감</span><b class="${troopDelta >= 0 ? 'plus' : 'minus'}">${troopDelta >= 0 ? '+' : '−'}${fmt(Math.abs(troopDelta))}</b><em>${fmt(troopsNow)}명</em></div>
        </div>
        ${govReportHtml(autoLog)}
        ${transitLog.length ? `<div class="mr-auto"><p class="mr-auto-title">수송·장수 이동 <em>1칸 = 1개월</em></p>
          ${transitLog.slice(0, 6).map((l) => `<div class="mr-auto-row"><b>${l.kind === 'lost' ? '되돌림' : '도착'}</b><span>${l.text}</span></div>`).join('')}${transitLog.length > 6 ? `<p class="mr-note">${transitLog.length - 6}건 더 있습니다.</p>` : ''}</div>` : ''}
        ${buildRows.length ? `<div class="mr-auto"><p class="mr-auto-title">건설·증축 완공 <em>이번 달에 끝난 공사</em></p>
          ${buildRows.slice(0, 6).map((b) => `<div class="mr-auto-row"><b>${(CITY[b.cityId] || {}).name || b.cityId}</b><span>${b.name} Lv.${b.to} 완공${b.from ? ` <i>(Lv.${b.from}→${b.to})</i>` : ' <i>(신축)</i>'}</span></div>`).join('')}${buildRows.length > 6 ? `<p class="mr-note">${buildRows.length - 6}곳 더 있습니다.</p>` : ''}</div>` : ''}
        <div class="mr-sec"><span>금</span><em>세수 · 녹봉 − 봉급</em></div>
        <div class="mr-row"><span>도시 세수</span><b class="plus">금 +${fmt(tax)}</b></div>
        ${marketGold ? `<div class="mr-row"><span>시장 · 공방</span><b class="plus">금 +${fmt(marketGold)}</b></div>` : ''}
        <div class="mr-row"><span>군주 녹봉 <em>관작 ${rank.title} · 명성이 오를수록 늘어남</em></span><b class="plus">금 +${fmt(rankGold)}</b></div>
        <div class="mr-row"><span>장수 봉급 <em>${(s.heroes || []).length}명 · 등급·레벨</em></span><b class="minus">금 −${fmt(payroll)}</b></div>
        <div class="mr-row total"><span>세수 − 봉급</span><b class="${goldNet >= 0 ? 'plus' : 'minus'}">${goldNet >= 0 ? '+' : '−'}${fmt(Math.abs(goldNet))}<em>전체 금고 ${fmt(SK.totalGold(s))}</em></b></div>
        ${(SK.totalGold(s) - goldStart) !== goldNet ? `<div class="mr-row"><span>이 달 실제 금고 <em>사건·거래 포함</em></span><b class="${SK.totalGold(s) - goldStart >= 0 ? 'plus' : 'minus'}">${SK.totalGold(s) - goldStart >= 0 ? '+' : '−'}${fmt(Math.abs(SK.totalGold(s) - goldStart))}<em>${fmt(goldStart)} → ${fmt(SK.totalGold(s))}</em></b></div>` : ''}
        ${goldShort ? `<div class="mr-row famine"><span>금고가 비었습니다</span><b class="minus">봉급 ${fmt(goldShort)} 미지급</b></div>` : ''}
        <div class="mr-sec"><span>군량</span><em>${s.month === ECON.harvestMonth ? '가을 대수확' : `대수확까지 ${monthsUntilHarvest(s)}개월`}</em></div>
        <div class="mr-row"><span>병력 유지 <em>${fmt(troopsNow)}명 · 1,000명당 ${ECON.upkeepPer1000}</em></span><b class="minus">군량 −${fmt(upkeep)}</b></div>
        ${farmGain ? `<div class="mr-row"><span>농원 비축</span><b class="plus">군량 +${fmt(farmGain)}</b></div>` : ''}
        ${isHarvest && harvest.total ? `<div class="mr-harvest"><span class="mh-ic">🌾</span>
          <div class="mh-main"><b>10월 가을 대수확!</b><span>${harvest.rows.slice(0, 6).map((r) => `${r.city} +${fmt(r.food)}`).join(' · ')}${harvest.rows.length > 6 ? ' 외' : ''}</span></div>
          <em>군량 +${fmt(harvest.total)}</em></div>` : ''}
        <div class="mr-row total"><span>군량 수지</span><b class="${foodNet >= 0 ? 'plus' : 'minus'}">${foodNet >= 0 ? '+' : '−'}${fmt(Math.abs(foodNet))}<em>전체 창고 ${fmt(SK.totalFood(s))}</em></b></div>
        ${(SK.totalFood(s) - foodStart) !== foodNet ? `<div class="mr-row"><span>이 달 실제 창고 <em>사건·거래 포함</em></span><b class="${SK.totalFood(s) - foodStart >= 0 ? 'plus' : 'minus'}">${SK.totalFood(s) - foodStart >= 0 ? '+' : '−'}${fmt(Math.abs(SK.totalFood(s) - foodStart))}<em>${fmt(foodStart)} → ${fmt(SK.totalFood(s))}</em></b></div>` : ''}
        ${reliefLog.length ? `<div class="mr-auto"><p class="mr-auto-title">군량 긴급 보급 <em>다른 내 성의 잉여에서 자동으로 메웠습니다</em></p>
          ${reliefLog.map((r) => `<div class="mr-auto-row"><b>${r.from} → ${r.to}</b><span>${r.text}</span></div>`).join('')}</div>` : ''}
        ${foodWarn.length ? `<div class="mr-row famine"><span>${foodWarn.map((w) => w.name).join(' · ')} 군량 경고 <em>이번 달은 손실 없음</em></span><b class="minus">민심 −${ECON.famineLoyalty} 예고</b></div>` : ''}
        ${famine ? `<div class="mr-row famine"><span>${famineNames(famine)} 군량 바닥!</span><b class="minus">민심 −${ECON.famineLoyalty} · 병력 −${fmt(famine.lost)} 이탈</b></div>` : ''}
        ${supplyLog.length ? `<div class="mr-auto"><p class="mr-auto-title">이웃 성 자동 보급</p>
          ${supplyLog.map((r) => `<div class="mr-auto-row"><b>${r.from} → ${r.to}</b><span>${r.text}</span></div>`).join('')}</div>` : ''}
        ${prisonNews.length ? `<div class="mr-auto"><p class="mr-auto-title">포로 동향 <em>탈출 · 몸값</em></p>
          ${prisonNews.map((n) => `<div class="mr-auto-row"><b>${n.kind === 'escape' ? '탈출' : n.kind === 'offer' ? '제안' : '종결'}</b><span>${n.text}</span></div>`).join('')}</div>` : ''}
        ${!isHarvest ? `<p class="mr-note">다음 가을 대수확까지 ${monthsUntilHarvest(s)}개월 — 그때 1년치 군량이 한 번에 들어옵니다. 그 전에는 <b>시설 관리 → 농원 증축</b>과 [탐색]으로 버팁니다.</p>` : ''}
        <div class="mr-row"><span>징집 <em>성마다 실제로 늘어난 수비병</em></span><b>병 +${fmt(pop)}</b></div>
        ${woundHeal ? `<div class="mr-row"><span>부상병 회복</span><b class="plus">병 +${fmt(woundHeal)}</b></div>` : ''}
        ${troopOther ? `<div class="mr-row"><span>그 밖의 변동 <em>사건·전투·출진 귀환·수송 등</em></span><b class="${troopOther > 0 ? 'plus' : 'minus'}">${troopOther > 0 ? '＋' : '−'}${fmt(Math.abs(troopOther))}</b></div>` : ''}
        <div class="mr-row total"><span>이 달 실제 병력 <em>달 시작 → 달 끝</em></span><b class="${troopDelta >= 0 ? 'plus' : 'minus'}">${troopDelta >= 0 ? '＋' : '−'}${fmt(Math.abs(troopDelta))}<em>${fmt(troopsStart)} → ${fmt(troopsNow)}</em></b></div>
        ${growth.length ? `<div class="mr-grow">
          <p class="mr-grow-title">건물 현황 <em>성·건물별 실제 레벨과 공사 진행도</em></p>
          ${growth.slice(0, 6).map((g) => {
            const pct = Math.min(100, Math.round((g.exp || 0) / Math.max(1, g.need) * 100));
            return `<div class="mr-grow-row${pct >= 100 ? ' up' : ''}">
            <b>${g.city} ${g.name} <i>Lv.${g.lv}→${g.lv + 1}</i></b>
            <span class="mg-bar"><i style="width:${pct}%"></i></span>
            <em>${pct >= 100 ? 'Lv.' + (g.lv + 1) + ' 완공 가능!' : '진행 ' + pct + '%'}<i> (${Math.round(g.exp || 0)}/${g.need})</i></em>
          </div>`;
          }).join('')}
          ${growth.length > 6 ? `<p class="mr-note">${growth.length - 6}곳 더 있습니다.</p>` : ''}
        </div>` : ''}
        <div class="mr-row"><span>인구 <em>성장 ${growCities}곳 · 감소 ${shrinkCities}곳</em></span><b class="${popGrowth - popLoss >= 0 ? 'plus' : 'minus'}">${popGrowth - popLoss >= 0 ? '＋' : '−'}${fmt(Math.abs(popGrowth - popLoss))}</b></div>
        ${fullCities ? `<div class="mr-row"><span>주둔병 가득 <em>${fullCities}곳 — 징병 대신 인구 ×1.35~1.50</em></span><b class="plus">인구 가속</b></div>` : ''}
        ${gmVisit ? `<div class="mr-auto"><p class="mr-auto-title">대상인 방문</p>
          <div class="mr-auto-row"><b>${gmVisit.city}</b><span>먼 길을 걸어온 대상인이 2개월 머뭅니다 — 군량 특가 · 보물 판매</span></div></div>` : ''}
        ${unrest ? `<div class="mr-row"><span>민심 흔들리는 성</span><b class="minus">${unrest}곳</b></div>` : ''}
        <div class="mr-row"><span>명성</span><b>+3</b></div>
        ${academyLog.length ? `<div class="mr-auto"><p class="mr-auto-title">수련관 <em>수련 등록 장수 육성</em></p>
          ${academyLog.slice(0, 6).map((l) => `<div class="mr-auto-row"><b>${l.city} ${l.name}</b><span>EXP +${l.gain}${l.up ? ` · <b class="plus">${l.up.label} +1 → ${l.up.val}</b>` : ''}<i> (수련 ${l.months}개월)</i></span></div>`).join('')}${academyLog.length > 6 ? `<p class="mr-note">${academyLog.length - 6}명 더 수련했습니다.</p>` : ''}</div>` : ''}
        ${techLog.length ? `<div class="mr-auto mr-tech"><p class="mr-auto-title">기술 연구 <em>장수 1명 전담 · 3~6개월</em></p>
          ${techLog.map((l) => `<div class="mr-auto-row"><b>${l.done ? '완료' : `진행 ${l.total - l.left}/${l.total}`}</b><span>${l.name} — ${l.gen}${l.city ? ` (${l.city})` : ''}${l.done ? ` · <b class="plus">${l.summary}</b>` : ` · <i>남은 ${l.left}개월</i>`}</span></div>`).join('')}</div>` : ''}
        ${corpsRun.lines.length ? `<div class="mr-auto"><p class="mr-auto-title">총도독 군단 <em>자동 내정·수송·출진</em></p>
          ${corpsRun.lines.slice(0, 8).map((l) => `<div class="mr-auto-row"><b>${l.corps}</b><span>${l.text}</span></div>`).join('')}${corpsRun.lines.length > 8 ? `<p class="mr-note">${corpsRun.lines.length - 8}개 군단 더 움직였습니다.</p>` : ''}</div>` : ''}
        ${aiNews.length ? `<div class="mr-ai"><p class="mr-ai-title">천하 소식 — 다른 세력의 움직임</p>
          ${aiNews.map((n) => `<div class="mr-ai-row"><em>${n.kind === 'warn' ? '❗' : n.kind === 'invasion' ? '⚔' : n.kind === 'capture' ? '◈' : n.kind === 'pact' ? '⚑' : n.kind === 'pactEnd' ? '⌛' : '·'}</em><span>${n.text}</span></div>`).join('')}</div>` : ''}
        ${ev ? `<div class="mr-event ${ev.type === '위기' ? 'crisis' : ''}"><span class="me-seal">${ev.hanja}</span>
          <div class="me-main"><b>${ev.title} <em class="me-season">${ev.type || ''} · ${ev.season || ''}</em></b><span>${ev.text}</span><em>${ev.gain}</em></div></div>` : ''}
        ${slotLog.some((l) => l.troops) ? mrFold('병영 징집', '성마다 실제로 늘어난 수비병', `${slotLog.filter((l) => l.troops).length}곳`,
          slotLog.filter((l) => l.troops).slice(0, 6).map((l) => `<div class="mr-auto-row"><b>${l.city}</b><span>수비병 +${fmt(l.troops)}</span></div>`).join('')) : ''}
        ${slotLog.some((l) => l.agri || l.comm) ? mrFold('농업·상업 성장', '담당 장수가 밀어 올렸습니다', `${slotLog.filter((l) => l.agri || l.comm).length}곳`,
          slotLog.filter((l) => l.agri || l.comm).slice(0, 6).map((l) => `<div class="mr-auto-row"><b>${l.city}</b><span>${l.agri ? `농업 +${l.agri}` : ''}${l.agri && l.comm ? ' · ' : ''}${l.comm ? `상업 +${l.comm}` : ''}</span></div>`).join('')) : ''}
        ${tavernLog.length ? mrFold('주점 배속', '반값 등용 · 소문 탐색', `${tavernLog.length}곳`,
          tavernLog.slice(0, 6).map((l) => `<div class="mr-auto-row"><b>${l.city}</b><span>${l.text}${l.gain ? ` · ${l.gain}` : ''}</span></div>`).join('')) : ''}
        ${craftLog.length ? mrFold('공방 제작', '담당이 앉은 공방은 6개월에 보물 1개', `${craftLog.length}곳`,
          craftLog.slice(0, 6).map((l) => `<div class="mr-auto-row"><b>${l.city} 공방 ${l.hero || ''}</b><span>${l.full ? '보물을 모두 모아 더 만들 것이 없습니다' : l.done ? `${l.treasure} (${l.grade}) 완성!` : `제작 ${l.progress}/${l.need}개월`}</span></div>`).join('')
          + (craftLog.length > 6 ? `<p class="mr-note">${craftLog.length - 6}곳 더 있습니다.</p>` : '')) : ''}
        ${wallLog.length ? mrFold('계략 방어', '성벽 + 치안 + 관아가 적 첩자를 막았습니다', `${wallLog.length}곳`,
          wallLog.slice(0, 6).map((l) => `<div class="mr-auto-row"><b>${l.city}</b><span>${l.text} (차단 ${Math.round(l.block * 100)}% = 성벽 ${Math.round((l.wallBlock || 0) * 100)}% + 치안 ${Math.round((l.orderBlock || 0) * 100)}%${l.officeBlock ? ` + 관아 ${Math.round(l.officeBlock * 100)}%` : ''}${l.capped ? ' · 80% 상한' : ''}${l.hero ? ` · ${l.hero}` : ''})</span></div>`).join('')) : ''}
        ${banditLog.length ? `<div class="mr-auto"><p class="mr-auto-title">도적 출몰 <em>치안 40 아래 — 순찰소로 올리세요</em></p>
          ${banditLog.slice(0, 4).map((l) => `<div class="mr-auto-row"><b>${l.city}</b><span>치안 ${l.order} — 도적이 들어 금 −${fmt(l.gold)} · 병력 −${fmt(l.troops)}</span></div>`).join('')}</div>` : ''}
        ${spyLog.length ? mrFold('첩보소 첩보', '자동 첩보 · 이간 · 유언비어', `${spyLog.length}곳`,
          spyLog.slice(0, 6).map((l) => `<div class="mr-auto-row"><b>${l.city} 첩보소</b><span>${l.note ? l.note : `${l.hero} — ${l.acts.map((a) => a.text).join(' · ')}${l.fail ? `${l.acts.length ? ' · ' : ''}첩보 ${l.fail}건은 들통` : ''}`}</span></div>`).join('')
          + (spyLog.length > 6 ? `<p class="mr-note">${spyLog.length - 6}곳 더 있습니다.</p>` : '')) : ''}
        ${debuted.length ? `<div class="mr-event"><span class="me-seal">영</span><div class="me-main"><b>새 명장이 세상에 나왔습니다</b><span>${debuted.slice(0, 6).map((g) => g.name).join(' · ')}${debuted.length > 6 ? ' 외' : ''} — 각지 주점에 소문이 돕니다.</span></div></div>` : ''}
        <p class="mr-note">주둔 장수의 체력이 회복되고, 이번 달 행동력이 모두 돌아왔습니다. 태수가 앉은 성은 달이 바뀔 때 대기 장수로 내정을 마칩니다(수도는 [수도 자동 내정]을 켰을 때만). 건물 담당 장수는 건물 일을 맡은 것으로 칩니다.</p>
      </div>`,
      actions: [{ label: '계속', primary: true, onClick: () => {
        /* v5.75 — 군단 자동 점령으로 마지막 거점까지 차지했을 수 있다. 통일 엔딩을 먼저 띄운다
           (뒤이을 행군·침공은 armPendingWatch가 다시 열어 준다) */
        let unifiedNow = false;
        try { unifiedNow = SK.checkUnification ? !!SK.checkUnification() : false; } catch (e) { /* ignore */ }
        if (unifiedNow) return;
        const inv = () => { if (s.pendingInvasion) setTimeout(openPendingInvasion, 280); };
        /* v5.47 — 도착(우리 공격) 먼저, 침공(수성전)은 그 뒤에 */
        const go = () => {
          if (SK.promoteMarchQueue) SK.promoteMarchQueue(s);
          if (s.pendingMarch) { setTimeout(openPendingMarch, 280); return; }
          if (SK.promoteInvasionQueue) SK.promoteInvasionQueue(s);
          inv();
        };
        const flow = () => {
          if (SK.promoteMarchQueue) SK.promoteMarchQueue(s);
          if (s.pendingMarch) { setTimeout(openPendingMarch, 280); return; }
          if (s.pendingInvasion) { inv(); return; }
          if (tlEv) setTimeout(() => showTimelineCard(tlEv, false, go), 220);
          else setTimeout(go, 260);
        };
        /* v5.8 — 돌발 선택지 이벤트가 있으면 월정산 다음에 먼저 연다 */
        if (choiceEv) setTimeout(() => showChoiceEvent(choiceEv, flow), 200);
        else flow();
      } }],
    });
    /* v5.78 — 이번 달(또는 지난 달)에 문을 닫은 세력이 있으면 월정산 창보다 먼저
       코믹 멸망 속보를 차례로 띄우고, 배너를 다 넘기면 월정산을 연다. */
    const falls = SK.takeFallQueue ? SK.takeFallQueue(s) : [];
    /* v6.11 — 전투 중이면 멸망 속보·월정산을 전투가 끝난 뒤로 미룬다 */
    if (falls.length && SK.showFallBanners && SK.battleLive()) {
      if (SK.queuePopup) SK.queuePopup(() => SK.showFallBanners(falls, showReport));
    } else if (falls.length && SK.showFallBanners) SK.showFallBanners(falls, showReport);
    else showReport();
    /* v5.25 — 월정산이 어떤 이유로든 일찍 닫혀도 행군·침공 사건을 다시 띄운다 */
    if (s.pendingMarch || s.pendingInvasion) armPendingWatch();
  }

  /* ───────────── 메뉴 ───────────── */
  function openMenu() {
    const m = SK.modal({
      kicker: '군령',
      title: '메뉴',
      body: `<div class="menu-list">
        <button data-m="guide">📖 입문 가이드 — 자원·건물·출진 1분</button>
        <button data-m="codex">도감 · 인물·보물 수집</button>
        <button data-m="roster">장수 명부 · 보물 · 배치</button>
        <button data-m="arena">⚔️ 천하 연무장 (내 덱 코드로 1:1 대전)</button>
        <button data-m="slots">세이브 슬롯 (5칸 + 자동)</button>
        <button data-m="help">조작법 보기</button>
        <button data-m="reset">처음부터 시작</button>
      </div>`,
      actions: [{ label: '닫기' }],
    });
    m.el.querySelectorAll('[data-m]').forEach((b) => {
      b.onclick = () => {
        const k = b.dataset.m;
        m.close();
        if (k === 'guide') SK.openIntroGuide({});
        if (k === 'codex') SK.openCodex();
        if (k === 'roster') SK.openRoster();
        if (k === 'arena') { if (SK.Arena) SK.Arena.open(); else SK.toast('연무장을 아직 불러오지 못했습니다.'); }
        if (k === 'help') SK.showHelp();
        if (k === 'slots') SK.openSaveSlots('save');
        if (k === 'reset') {
          SK.modal({ title: '처음부터 시작할까요?', body: '<p class="modal-p">저장된 진행이 모두 사라집니다.</p>', actions: [
            { label: '취소' }, { label: '새로 시작', primary: true, onClick: () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} startGame(true); } },
          ] });
        }
      };
    });
  }

  /* ══════════════════════════════════════════════════════════════
     v5.46 — 초보자 입문 가이드 (📖 입문서)
     · 삼국지·코에이 게임이 처음인 사람을 위한 1분 안내
     · ① 자원·민심·치안 ② 건물 9종 ③ 징병·출진 3단계 세 탭
     · 1년차 1월에 처음 성으로 들어오면 한 번만 저절로 열리고,
       '알겠습니다'나 '다시 자동으로 열지 않기'를 누르면 sk_intro_seen=1로 다시 뜨지 않는다
     ══════════════════════════════════════════════════════════════ */
  const INTRO_SEEN_KEY = 'sk_intro_seen';
  let introAutoDone = false;
  let introAutoQueued = false;
  function introSeen() {
    try { return localStorage.getItem(INTRO_SEEN_KEY) === '1'; } catch (e) { return true; }
  }
  function markIntroSeen() {
    try { localStorage.setItem(INTRO_SEEN_KEY, '1'); } catch (e) { /* 저장이 막힌 브라우저는 그냥 넘긴다 */ }
  }

  const INTRO_RES = [
    { ico: '💰', name: '금', sub: '돈', tag: '시장·세수로 매달', tone: 'gold',
      text: '건물 건설·증축, 징병·훈련, 외교·계략에 씁니다.' },
    { ico: '🌾', name: '쌀', sub: '군량', tag: '10월 대수확', tone: 'green',
      text: '병력 1,000명당 매달 20씩 유지비로 나갑니다. 10월에 한 해치가 한 번에 들어옵니다. 바닥나면 민심이 떨어지고 병사가 이탈합니다.' },
    { ico: '🛡️', name: '병력', sub: '군사', tag: '인구의 17%까지', tone: 'blue',
      text: '성을 지키고 출진하는 힘입니다. [군사 → 징병]이나 [병영]에서 모읍니다.' },
    { ico: '😊', name: '민심', sub: '백성의 마음', tag: '70↑ 보너스 · 40↓ 손실', tone: 'rose',
      text: '70 이상이면 세수 <b>+15%</b>, 40 아래면 세수 <b>−15%</b>에 소란·병력 이탈이 생깁니다. [시설 관리 → 백성 위로](금 100)와 낮은 세율로 올립니다.' },
    { ico: '🚓', name: '치안', sub: '성안의 안전', tag: '계략 방어 +최대 25%', tone: 'sky',
      text: '50부터 적 계략(첩보·이간·유언비어)을 막습니다. 성벽과 합쳐 <b>최대 80%</b>까지만 막히고 100%는 없습니다. 40 아래면 방어 0%에 <b>도적</b>이 들어 금·병력이 새어 나갑니다. [순찰소]에 장수를 배속하면 매달 오릅니다.' },
  ];
  const INTRO_BLD = [
    { ico: '🏪', name: '시장', stat: '정치', text: '매달 금을 법니다. Lv이 오를수록 크게 늡니다.' },
    { ico: '🌱', name: '농원', stat: '정치', text: '10월 가을 대수확을 키웁니다 (매달 조금씩 비축).' },
    { ico: '⚔️', name: '병영', stat: '통솔', text: '매달 수비병을 모읍니다. 부상병 치료도 여기서.' },
    { ico: '🏋️', name: '연병장', stat: '통솔', text: '훈련도를 올리고 대기 장수를 수련시킵니다.' },
    { ico: '🔔', name: '순찰소', stat: '매력', text: '민심과 <b>치안</b>을 올립니다 — 계략 방어의 바탕.' },
    { ico: '🕵️', name: '첩보소', stat: '지력', text: '매달 3칸 안 적성을 가까운 순으로 자동 정찰·이간·유언비어 (담당 없으면 정지).' },
    { ico: '🥋', name: '공방', stat: '정치', text: '6개월마다 보물 1개를 만듭니다. 금 수입도.' },
    { ico: '🏯', name: '성벽', stat: '통솔', text: '성을 지키고 적 계략을 막습니다 (성벽만 최대 55%).' },
    { ico: '🍶', name: '주점', stat: '매력', text: '재야 인재가 모입니다 — 등용과 탐색의 창구.' },
    { ico: '🏛️', name: '관아', stat: '본부', text: '시설 칸을 쓰지 않는 성의 본부입니다. <b>본성은 군주, 지성은 태수</b>가 자동으로 앉아 다섯 능력치만큼 <b>소폭 가산점</b>을 줍니다 — 정치→생산(최대 +8%) · 통솔→징병·훈련 · 무력→순찰·치안 · 지력→계략 · 매력→탐색·등용(각 +6%). 배속되어도 그달 행동·출진은 그대로.' },
  ];

  function introBody(cid) {
    const s = SK.state;
    const cs = s && cid ? s.cities[cid] : null;
    const now = cs && cs.owner === PF()
      ? `<div class="bg-now"><b>${CITY[cid].name}</b> 지금 민심 <em>${Math.round(cs.loyalty)}</em> · 치안 <em>${Math.round(cs.order == null ? 55 : cs.order)}</em> · 병력 <em>${fmt(cs.troops)}</em></div>`
      : '';
    const p1 = `${now}${INTRO_RES.map((r) => `<div class="bg-card ${r.tone}">
        <span class="bg-ico">${r.ico}</span>
        <div class="bg-body"><div class="bg-head"><b>${r.name}</b><em>${r.sub}</em><span class="bg-tag">${r.tag}</span></div>
          <p>${r.text}</p></div></div>`).join('')}
      <p class="bg-note">처음 한 달은 이 다섯 숫자만 보면 됩니다. 금·쌀이 들어오고, 민심·치안이 40 위에 있으면 성이 굴러갑니다.</p>`;
    const p2 = `<div class="bg-grid">${INTRO_BLD.map((b) => `<div class="bg-bld">
        <span class="bg-ico sm">${b.ico}</span>
        <div><b>${b.name}</b><i>${b.stat}</i><p>${b.text}</p></div></div>`).join('')}</div>
      <div class="bg-rule"><b>가장 중요한 규칙</b><p>건물은 <b>빈 칸이 아니라 장수를 배속해야</b> 100% 효과가 나고 매달 자랍니다. 담당이 없으면 절반(첩보소는 정지)이고, <b>부장</b>을 앉히면 +45%가 더 붙습니다. 건물을 누르면 배속·증축 창이 열립니다.</p></div>
      <p class="bg-note">시설 칸은 성 규모에 따라 6~10칸입니다. 같은 건물을 한 채 더 지을 때는 확인 창이 뜹니다. <b>관아는 이 칸을 쓰지 않는 성의 본부</b>로, [시설] 탭 맨 위 카드나 성 그림의 관아 간판으로 엽니다 — 본성은 군주, 지성은 태수가 자동 배속되어 정치·통솔·무력·지력·매력만큼 작은 가산점을 줍니다(최대 +6~8%, ? 버튼에 자세히).</p>`;
    const p3 = `<div class="bg-steps">
        <div class="bg-step"><span class="bg-num">1</span><div><b>금·민심 다지기</b><p>[시설 관리]에서 공터에 <b>시장·농원</b>을 짓고 장수를 배속하세요. 민심이 낮으면 [백성 위로].</p></div></div>
        <div class="bg-step"><span class="bg-num">2</span><div><b>병사 모으기</b><p>[군사 → 징병](금 150 · 군량 120) 또는 지은 [병영]으로 주둔병을 채웁니다.</p></div></div>
        <div class="bg-step"><span class="bg-num">3</span><div><b>출진해서 성 하나 차지</b><p>[군사 → 출진]에서 지도로 목표 성을 고르면 전장이 열립니다. 이웃한 성만 칠 수 있고, 미정찰 성은 [외교·계략 → 정찰]로 먼저 살피세요.</p></div></div>
      </div>
      <div class="bg-rule"><b>달을 넘기는 법</b><p>아래 <b>[다음 달]</b>을 누르면 세수·군량·건물 결산이 들어오고 장수의 행동이 새로 생깁니다. 장수는 한 달에 <b>한 번</b> — 건물 담당이거나 직접 명령 하나입니다.</p></div>`;
    const p4 = `<div class="bg-card blue"><span class="bg-ico">💪</span><div class="bg-body"><div class="bg-head"><b>사기</b><em>80에서 시작</em><span class="bg-tag">80↑ 100% · 20↓ 붕괴</span></div>
        <p>전투는 <b>양쪽 모두 사기 80</b>으로 시작합니다. <b>80 이상은 그대로 100% 전투력</b>이고, 80 아래로 떨어질수록 <b>공격과 방어가 함께</b> 완만하게 약해집니다 — 60 → −5%, 40 → −10%, 20 → −15%.</p></div></div>
      <div class="bg-card rose"><span class="bg-ico">💥</span><div class="bg-body"><div class="bg-head"><b>사기 붕괴</b><em>20 이하</em><span class="bg-tag">상태이상 + 사기 50 복귀</span></div>
        <p>사기가 <b>20 이하</b>로 떨어지면 그 자리에서 <b>붕괴</b>합니다 — 기절(1턴)·혼란(2턴)·중독(2턴)·이동불가(2턴) 중 <b>하나</b>가 붙고, 사기는 <b>50</b>으로 돌아와 다시 쌓입니다. 한 번 무너진 부대가 판 내내 잠기지는 않습니다.</p></div></div>
      <div class="bg-rule"><b>사기가 내려가는 때 · 올리는 때</b><p>한 번에 최대 병력의 15% 이상을 잃으면 사기 −4, <b>전우가 쓰러지면 3칸 안 아군 −8 · 전장의 다른 아군 −4</b>(쓰러뜨린 쪽 +6)입니다. 올리려면 <b>군악대(북)</b>·<b>무희(춤)</b>를 곁에 두고(주변 아군 사기 +), <b>지휘·고무</b> 책략을 쓰세요. 사기가 55 밑으로 기운 아군이 있으면 군악대·무희가 먼저 사기를 올려 줍니다.</p></div>
      <div class="bg-card green"><span class="bg-ico">🎯</span><div class="bg-body"><div class="bg-head"><b>훈련도</b><em>50이 기준</em><span class="bg-tag">100 → 공·방 +12%</span></div>
        <p>성의 훈련도가 출진 부대에 그대로 넘어갑니다. <b>50이 기준(100%)</b>이고 <b>100이면 공·방 +12% · 치명 +4%p</b>, 25면 −5%입니다. 올리려면 <b>[병영 → 훈련]</b>·연병장. <b>징병하면 신병(훈련도 25)이 섮여 훈련도가 내려가니</b>, 뽑은 뒤에는 꼭 훈련으로 되돌리세요.</p></div></div>
      <div class="bg-rule"><b>장수 고유 특기</b><p>모든 이름 있는 장수는 <b>등급(S&gt;A&gt;B&gt;C)에 따른 고유 특기</b>를 가집니다 — 전투형은 공격·방어·사기·회복에, 내정형은 그 성의 <b>금 수입·군량 수확·훈련도·징병량</b>에 붙습니다. 《장수 정보》의 「고유 특기」에 실제 수치가 적혀 있습니다.</p></div>`;
    return `<div class="bg-wrap">
      <div class="bg-tabs">
        <button type="button" data-bg="1" class="on">① 자원·민심</button>
        <button type="button" data-bg="2">② 건물</button>
        <button type="button" data-bg="3">③ 출진</button>
        <button type="button" data-bg="4">④ 사기·훈련</button>
      </div>
      <div class="bg-pane on" data-bgpane="1">${p1}</div>
      <div class="bg-pane" data-bgpane="2">${p2}</div>
      <div class="bg-pane" data-bgpane="3">${p3}</div>
      <div class="bg-pane" data-bgpane="4">${p4}</div>
    </div>`;
  }

  SK.openIntroGuide = function (opts) {
    opts = opts || {};
    const s = SK.state;
    const cid = opts.cityId || (s && (s.lastCity || s.playerCapital)) || null;
    const first = !!opts.firstTime;
    const actions = first
      ? [
        { label: '다시 자동으로 열지 않기', onClick: markIntroSeen },
        { label: '알겠습니다 (게임 시작)', primary: true, onClick: markIntroSeen },
      ]
      : [{ label: '닫기', primary: true }];
    const m = SK.modal({
      kicker: '처음이라면 1분만', title: '📖 입문 가이드',
      body: introBody(cid), wide: true, actions,
    });
    m.el.querySelectorAll('[data-bg]').forEach((b) => {
      b.onclick = () => {
        const k = b.dataset.bg;
        m.el.querySelectorAll('[data-bg]').forEach((x) => x.classList.toggle('on', x === b));
        m.el.querySelectorAll('[data-bgpane]').forEach((p) => p.classList.toggle('on', p.dataset.bgpane === k));
        const body = m.el.querySelector('.modal-body');
        if (body) body.scrollTop = 0;
        SK.sfx.play('ui');
      };
    });
    return m;
  };

  /* 성 화면에 처음 들어온 1년차 1월에 한 번만 저절로 열어 준다.
     개전 브리핑(320ms)·시작 연표 카드(900ms)가 먼저 뜨는 동안은 기다렸다가,
     그 창들이 닫힌 뒤 성에 다시 들어올 때 연다(SK.show의 screen-city 훅이 부른다). */
  function maybeAutoIntro() {
    /* v5.88 — 처음 성에 들어올 때 저절로 뜨던 입문 안내 창도 띄우지 않는다.
       개전 데스매치 창 1회만 남기고, 입문서는 성 그림의 [📖 입문] 버튼으로 연다. */
    return;
    const s = SK.state;
    if (!s || introAutoDone || SK.introGuideOff) return;
    if (introSeen()) return;
    if (!((s.turn || 1) <= 1 && (s.month || 0) === 0)) return;
    if (!introAutoQueued) {
      introAutoQueued = true;   // 시작 창들이 스스로 닫길 때까지 1회 건너뛴다
      setTimeout(() => { introAutoQueued = false; }, 3200);
      return;
    }
    introAutoDone = true;
    setTimeout(() => {
      if (document.querySelector('#modal-root .modal-layer')) { introAutoDone = false; return; }   // 다른 창이 떠 있으면 다음 성 진입에서 다시 시도
      SK.openIntroGuide({ firstTime: true, cityId: s.lastCity || s.playerCapital });
    }, 500);
  }
  SK.maybeAutoIntro = maybeAutoIntro;

  SK.showHelp = function () {
    SK.modal({
      kicker: '조작법',
      title: '이렇게 싸운다',
      body: `<div class="help-body">
        <div class="help-item"><b>지도</b><p>두 손가락으로 확대·축소하고, 한 손가락으로 끌어 이동합니다. 우리 성을 누르면 내정, 적성을 누르면 공격 정보가 열립니다. 아래 [내 본성 ▶]을 누르면 언제든 내 수도로 돌아갑니다.</p></div>
        <div class="help-item"><b>태수·군사와 자동 내정</b><p>관아에서 태수(정치·통솔)와 군사(지력·매력)를 앉힙니다. 태수가 앉은 성은 [다음 달]을 누를 때 대기 장수로 개간·징병·보수·민심·훈련을 스스로 마치고 월정산에 보고합니다. 본성과 태수가 없는 성은 자동으로 움직이지 않으며, 관아에서 자동 내정을 끄거나 언제든 직접 지시할 수 있습니다.</p></div>
        <div class="help-item"><b>내성 시설과 담당 장수</b><p>성 안의 공터에 시장·농원·병영·연병장·순찰소·성벽·첩보소·공방을 직접 지을 수 있습니다(소도시 ${SK.SLOT_MAX.town}칸 · 중도시 ${SK.SLOT_MAX.mid}칸 · 대도시 ${SK.SLOT_MAX.capital}칸 · 관문 ${SK.SLOT_MAX.pass}칸 · 요새 ${SK.SLOT_MAX.fortress}칸). 관문·요새는 병영·성벽·수련관·연병장 4칸이 <b>고정 시설</b>(철거 불가)이고 마지막 1칸만 자유롭게 지을 수 있으며, 성벽 방어가 <b>×2</b>로 버팁니다. 담당 장수가 없어도 효과의 절반은 돌고, 정치·통솔·매력이 높은 장수를 앉히면 100~150%까지 오릅니다. 건물을 눌러 Lv.1→5로 증축하면 외형과 효과가 함께 자랍니다. 같은 건물을 한 채 더 지을 때는 확인 창이 뜹니다.</p></div>
        <div class="help-item"><b>공방 — 6개월에 보물 1개</b><p>공방에 담당 장수를 앉히면 매달 제작 게이지가 <b>1/6 → … → 6/6</b>으로 차고, 6개월째에 <b>보물 1개</b>가 완성됩니다(보관함). 공방 Lv과 담당의 정치·지력이 높을수록 희귀·영웅 등급이 잘 나오고 전설은 극히 드뭅니다. 담당이 없으면 제작이 멈춥니다. 진행도는 시설 카드와 상세 창, 월정산 <b>[공방 제작]</b>에 나옵니다.</p></div>
        <div class="help-item"><b>성벽 + 치안 — 적 첩보·계략 차단</b><p>성벽 시설 Lv과 담당 통솔이 높을수록 적의 첩보·이간·유언비어가 성문에서 막힙니다(성벽 <b>최대 55%</b>). 여기에 <b>치안</b>이 더해집니다 — 치안 50에서 100까지 <b>최대 +25%</b>. 둘을 합쳐도 <b>80%에서 막혀</b> 아무리 높여도 100% 차단은 없습니다. 막아 낸 달은 월정산 <b>[계략 방어]</b>에 성벽·치안 몫과 함께 한 줄로 보고됩니다. 성벽 카드·상세 창에 지금 차단률이 표시됩니다.</p></div>
        <div class="help-item"><b>치안 — 도적과 계략</b><p>치안은 순찰소 담당 배속으로 오릅니다(배속이 없으면 달마다 조금씩 풀립니다). <b>40 아래</b>면 계략 방어가 0%가 되고 도적이 들어 금·병력이 새어 나가며, 인구도 덜 늘어납니다. <b>50부터</b> 계략 방어가 붙기 시작해 100이면 +25%입니다.</p></div>
        <div class="help-item"><b>위임 방침의 실제 수치</b><p>관아의 방침은 내정 순서만 바꾸던 것을 실제 수치로 바꿨습니다 — <b>균형</b> 금·군량·징병·훈련·성벽 +5%, <b>상업 중시</b> 금 +25%·징병 -15%, <b>농업 중시</b> 수확 +30%·매달 민심 +2·금 -10%, <b>전시 체제</b> 징병·훈련 +30%·성벽 +10%·금 -15%·매달 민심 -1, <b>수송 중시</b> 지정 성 자동 수송·수송 상한 60→75%. 방침은 성마다 따로이며 <b>본성에도 그대로 적용</b>됩니다.</p></div>
        <div class="help-item"><b>첩보소 — 매달 자동 첩보·계략</b><p>지력이 높은 장수를 담당으로 앉히면 달이 바뀔 때마다 <b>내 성에서 3칸 이내 성 하나(가까운 순·재야 성 포함)</b>를 <b>자동으로 정찰</b>합니다(${SK.SCOUT_SPAN} 지속, 금 없음). 이미 정찰한 3칸 안의 성에는 시설 Lv·담당 지력에 비례한 확률로 <b>이간계</b>(적 장수 충성 −) 또는 <b>유언비어</b>(민심 −)를 펼칩니다. 결과는 월정산 <b>[첩보소 첩보]</b>에 한 줄로 보고됩니다. 담당이 없으면 아무 일도 하지 않고, 부장을 앉히면 확률이 더 오릅니다.</p></div>
        <div class="help-item"><b>장수는 한 달에 한 번</b><p>장수는 <b>건물 담당</b>, 아니면 직접 명령(탐색·등용·수송·계략·출진) 중 하나를 합니다. 담당을 맡은 장수는 매달 자동으로 건물 효과를 내므로, 급히 출진에 쓰고 싶으면 그 건물에서 담당을 해제하세요. 행동력 숫자는 없앴고 장수 카드에 <b>건물 담당 / 대기 / 이번 달 완료</b>로만 표시됩니다.</p></div>
        <div class="help-item"><b>인사·탐색</b><p>주점에서 재야 인재를 등용하고, [탐색]은 <b>금이 들지 않고</b> 장수의 그달 행동만 씁니다. 탐색에서는 보물·은거 인재·금·군량·의용병 합류·산적 퇴치·맹수 사냥·일기토가 고루 나옵니다. 태수·군사는 관아에서 언제든 바꿉니다.</p></div>
        <div class="help-item"><b>외교·계략</b><p>정찰(금 ${scoutCost()})로 ${SK.SCOUT_SPAN} 적성 내부를 보고, 이간계(금 ${ESTRANGE_COST})·유언비어(금 80)·계략(금 100)으로 적의 병력·성벽·민심을 깎고, 화친(금 200)으로 6개월 휴전을 청합니다.</p></div>
        <div class="help-item"><b>기술 연구</b><p>군사·치안·경제·개발·정무·계략 6계열 24종입니다. 앞 단계를 먼저 연구하면 다음이 열리고, 공격·방어·세수·군량·징병·성벽 효과가 실제 전투와 내정에 반영됩니다. 연구는 <b>성 안 시설과 상관없이</b> 상단 [기술 연구]에서 금으로 언제든 할 수 있습니다(첩보소는 연구 시설이 아닙니다).</p></div>
        <div class="help-item"><b>명성과 관작</b><p>지도 위 관작 표식(현령·태수·자사…)을 누르면 승진 진행도가 열립니다. 명성은 달이 바뀔 때, 성을 함락할 때, 인물을 등용할 때 오르고, 관작이 오르면 매달 받는 군주 녹봉과 거느릴 수 있는 병력이 늘어납니다.</p></div>
        <div class="help-item"><b>미정찰 적성</b><p>첩자가 닿지 않은 성은 병력·성벽·민심·장수가 <b>? (미정찰)</b>로 보입니다. 도시 팝업의 [정찰 보내기]나 외교·계략의 [정찰]로 ${SK.SCOUT_SPAN} 동안 성안을 살필 수 있습니다.</p></div>
        <div class="help-item"><b>인구와 징병</b><p>징병은 그 성의 인구에서 병사를 빼옵니다. 주둔병은 인구의 ${Math.round(SK.CAP_RATE * 100)}%를 넘을 수 없고, 징병하면 민심이 내려갑니다(매력이 높으면 덜 내려갑니다). 민심이 70 이상이면 세수와 인구가 더 늘고, 40 아래면 줄어듭니다.</p></div>
        <div class="help-item"><b>군사 조언</b><p>관아나 행동력 줄의 [군사] 버튼으로 군사를 임명하면, 그 성의 민심·병력·성벽·재정과 이웃 적성·주점 인재를 읽어 지금 필요한 일을 조언합니다. 조언은 행동력을 쓰지 않고, '조언대로 진행'을 눌러야 실행됩니다. 대기 장수에게 남은 내정을 통째로 맡기려면 관아의 [대기 장수 일괄 내정]을 쓰십시오.</p></div>
        <div class="help-item"><b>장수 명부</b><p>메뉴나 도시 장수 줄의 [전체]로 장수·보물·배치를 한눈에 봅니다. 머리글을 누르면 정렬됩니다. 이름 옆 <b>Lv.N</b> 배지의 가느다란 막대가 <b>다음 책략 해금(Lv.10·20·30)까지 남은 거리</b>이고, [레벨] 머리글을 누르면 레벨순으로 정렬합니다.</p></div>
        <div class="help-item"><b>전장 이동</b><p>부대를 누르면 파란 타일이 나타납니다. 타일을 누르면 부대가 한 칸씩 걸어서 이동하고, 붉은 적을 눌러 공격합니다. <b>한 번 이동한 부대는 그 턴에 다시 움직일 수 없습니다</b> — 공격·책략·군량·대기 중 하나를 고르고, 이동을 물리고 싶으면 <b>폰의 뒤로가기</b>로 제자리로 돌아오면 됩니다. 화면을 끌면 24~32칸 전장을 넓게 볼 수 있고, 우측 상단 미니맵을 누르면 그 자리로 바로 갑니다. 미니맵 위 <b>⤢ 확대</b>를 누르면 미니맵이 두 배 가까이 커져 마을·본진·성문 위치를 한눈에 봅니다(다시 누르면 원래 크기).</p></div>
        <div class="help-item"><b>뒤로가기·종료</b><p>폰의 뒤로가기는 창을 닫고, 성 화면에서는 지도로 돌아갑니다. 지도·타이틀에서 뒤로가면 <b>게임을 종료하시겠습니까?</b> 확인 창이 뜨고, <b>계속하기</b>를 누르면 그대로 남습니다. 전장에서는 <b>방금 이동을 취소</b>해 제자리로 돌아오고, 취소할 이동이 없으면 후퇴 확인 창이 뜨니다.</p></div>
        <div class="help-item"><b>책략과 군량</b><p>[책략]으로 병과별 기술을 쓰고, [군량]으로 HP를 회복합니다. [대기] 후 다음 부대로 넘어갑니다. [공격]을 누르면 사거리 안에 적이 없어도 <b>공격 사거리 타일이 주황색으로 표시</b>됩니다 — 한 칸 더 붙을 자리를 눈으로 보며 움직이세요.</p></div>
        <div class="help-item"><b>병과 상성</b><p>창병 → 기병·야수 <b>+35%</b> · 기병·야수 → 보병 <b>+18%</b> · 보병(검병·등갑병·무도가) → 궁병 <b>+20%</b> · 궁병 → 기병·책략계 <b>+18%</b>, 창병 <b>+20%</b>. 공격 전에 뜨는 [전투 예고]에 상성 배율과 반격 피해가 그대로 찍힙니다.</p></div>
        <div class="help-item"><b>반격</b><p>맞은 쪽이 사거리 안이면 반격합니다. 피해는 <b>75%</b>(검병만 방패 맞다이 <b>90%</b>). 궁수·연노·포차처럼 최소 사거리가 있는 병과는 붙으면 반격하지 못합니다.</p></div>
        <div class="help-item"><b>군악대·무희</b><p>매 턴 시작에 마름모 2칸 아군을 돕습니다 — 군악대는 <b>MP +4 · 공격 +8%</b>, 무희는 아군 <b>회피·치명 +8%</b>에 적 공격 <b>−8%</b>. 세워 두기만 해도 밥값을 합니다.</p></div>
        <div class="help-item"><b>소리</b><p>상단 ♪ 버튼으로 효과음을 끄고 켜고 할 수 있습니다. 첫 터치 때 소리가 준비됩니다.</p></div>
        <div class="help-item"><b>마을 점령</b><p>마을은 전장 한가운데·성문 앞·다리 어귀에 있습니다. 밟으면 <b>그 자리에서 점령</b>되고, 점령한 부대는 바로 <b>사기 +10</b>(상한까지) · <b>MP +8</b> · <b>최대 병력 10% 회복</b>을 받습니다. 점령한 마을 위에 서 있는 동안은 <b>방어 +20% · 매 턴 최대 병력 15% 회복 · MP +5</b>. 전투에서 이기면 <b>아군이 차지한 마을 하나당 금 +150</b>이 결산에 더해집니다. 적이 다시 밟으면 빼앗기니, 한 번 잡은 마을은 지켜 두는 쪽이 이득입니다.</p></div>
        <div class="help-item"><b>사기 — 80에서 시작</b><p>전투는 <b>양쪽 모두 사기 80</b>으로 시작합니다. <b>80 이상은 정직하게 100% 전투력</b>이고, 80 아래로 떨어질수록 <b>공격·방어가 함께</b> 완만하게 약해집니다(60 → −5%, 40 → −10%, 20 → −15%). 전우가 쓰러지면 <b>3칸 안 아군 사기 −8, 전장의 다른 아군 −4</b>이고, 쓰러뜨린 쪽은 +6입니다. 턴마다 2(사기 50 아래면 3)씩 회복합니다.</p></div>
        <div class="help-item"><b>사기 붕괴 — 20 이하</b><p>사기가 <b>20 이하</b>로 떨어지면 그 자리에서 붕괴합니다 — <b>기절(1턴)·혼란(2턴)·중독(2턴)·이동불가(2턴)</b> 중 하나가 붙고 사기는 <b>50으로 복귀</b>합니다. 기절은 그 턴 행동 불가, 혼란은 아군·적을 가리지 않고 사거리 안 부대를 칩니다. 사기를 20 밑으로 몰아넣는 쪽이 싸움을 푸는 지름길입니다.</p></div>
        <div class="help-item"><b>훈련도 — 50이 기준</b><p>출진한 성의 훈련도가 부대에 그대로 넘어갑니다. <b>50 = 100%</b>이고 <b>연속 비례</b>합니다 — 60 → +2.4%, 75 → +6%, 90 → +9.6%, <b>100 → +12%</b>(치명 +4%p), 25 → −5%, 0 → −10%. 징병하면 신병(훈련도 <b>25</b>)이 섮여 <b>병력 비례로 훈련도가 내려가니</b>, 뽑은 뒤에는 [병영 → 훈련]으로 되돌리세요.</p></div>
        <div class="help-item"><b>본진과 사기</b><p>본진을 밟으면 그 자리에서 <b>1회</b> 점령됩니다 — 점령한 쪽 전군 <b>사기 +25</b>(상한 110), 빼앗긴 쪽 전군 <b>사기 −25</b>(하한 0). 사기 80이 100%이고 20 이하로 떨어지면 그 자리에서 붕괴하니, 본진을 먼저 밟아 상대 사기를 꺾은 뒤 미는 길이 가장 쌈니다. 점령된 본진에는 점령한 진영 색 깃발과 <b>[점령]</b> 표시가 남고, 그 뒤로는 다시 뒤집히지 않습니다.</p></div>
        <div class="help-item"><b>승리</b><p>본진 점령만으로는 전투가 끝나지 않습니다 — 적을 모두 쓰러뜨리면 성을 차지합니다. 본진을 먼저 밟아 사기를 꺾은 뒤 마무리하는 길도 있습니다. 성문·다리·숲의 지형 보정을 활용하세요.</p></div>
      </div>`,
      actions: [{ label: '알겠다', primary: true }],
    });
  };

  /* v5.13 — 모바일 세로 고정.
     PWA·전체화면에서는 screen.orientation.lock('portrait')으로 실제 잠그고,
     잠금이 막히는 일반 브라우저 탭은 CSS 오버레이(#rotate-guard)가 가로를 막는다. */
  let orientationTried = false;
  function lockPortrait() {
    try {
      const o = screen.orientation || window.orientation || null;
      const p = o && o.lock ? o.lock('portrait') : null;
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch (e) { /* 잠금 미지원 브라우저는 조용히 넘어간다 */ }
    orientationTried = true;
  }
  SK.lockPortrait = lockPortrait;

  /* ───────────── 이벤트 연결 ───────────── */
  function bind() {
    const has = SK.hasSave();
    $('#btn-continue').hidden = !has;
    /* v6.13 — 표지 이어하기 버튼에 회차 표기 (2회차 이상이면) */
    try {
      const m = has && SK.autoSlotInfo ? SK.autoSlotInfo() : null;
      if (m && Number(m.round) > 1) $('#btn-continue').textContent = `이어하기 · ${m.round}회차 천하 대란`;
    } catch (e) { /* ignore */ }
    $('#btn-start').onclick = () => startGame(true);
    /* v5.98 — 표지 [🎓 튜토리얼 (3분 입문)] — 본편 세이브와 분리된 1:1 입문 모드 */
    const tutBtn = $('#btn-tutorial');
    if (tutBtn) tutBtn.onclick = () => { if (window.SKTUT) window.SKTUT.start(); };
    $('#btn-continue').onclick = () => { if (SK.load()) startGame(false); else startGame(true); };
    const slotsBtn = $('#btn-slots');
    if (slotsBtn) slotsBtn.onclick = () => SK.openSaveSlots('load');
    /* v6.10 — 표지 [🏆 명예의 전당]: 천하통일 기록이 한 건이라도 있으면 보인다 */
    const hallBtn = $('#btn-hall');
    if (hallBtn) {
      hallBtn.onclick = () => SK.openHall({});
      if (SK.refreshHallBtn) SK.refreshHallBtn();
    }
    /* v5.11 — 표지 아무 곳이나 첫 터치/스크롤에 title BGM 잠금 해제 */
    const titleKick = () => {
      if (window.JojoBGM && JojoBGM.kick) { try { JojoBGM.kick('title'); } catch (e) { /* ignore */ } }
      const hint = $('#title-sound');
      if (hint) hint.classList.add('off');
    };
    ['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach((ev) => {
      window.addEventListener(ev, titleKick, { passive: true, once: true });
    });
    /* v5.13 — 첫 터치·전체화면 진입 때마다 세로 잠금을 다시 시도 */
    ['pointerdown', 'touchstart'].forEach((ev) => {
      window.addEventListener(ev, () => { if (!orientationTried) lockPortrait(); }, { passive: true, once: true });
    });
    document.addEventListener('fullscreenchange', () => { lockPortrait(); });
    /* 홈 화면 앱(standalone)으로 이미 열렸다면 첫 터치를 기다리지 않고 바로 시도 */
    try {
      const standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone;
      if (standalone) lockPortrait();
    } catch (e) { /* ignore */ }
    $('#btn-next-month').onclick = confirmNextMonth;
    const capitalBtn = $('#btn-capital');
    if (capitalBtn) capitalBtn.onclick = () => {
      const s = SK.state;
      if (!s) return;
      const owned = SK.CITY_LIST.filter((c) => s.cities[c.id].owner === PF());
      const capOk = s.playerCapital && s.cities[s.playerCapital] && s.cities[s.playerCapital].owner === PF();
      const id = capOk ? s.playerCapital : (owned[0] && owned[0].id);
      if (!id) { SK.toast('아직 거느린 성이 없습니다.'); return; }
      SK.closeCitySheet();
      SK.openCity(id);
    };
    $('#btn-map-menu').onclick = openMenu;
    /* v5.46 — 📖 입문 가이드: 지도·성·표지 어디서든 열린다 */
    const mi = $('#btn-map-intro');
    if (mi) mi.onclick = () => SK.openIntroGuide({});
    const ci = $('#btn-city-intro');
    if (ci) ci.onclick = () => SK.openIntroGuide({ cityId: SK.state && SK.state.lastCity });
    const ti = $('#btn-title-guide');
    if (ti) ti.onclick = () => SK.openIntroGuide({});
    const cdxBtn = $('#btn-map-codex');
    if (cdxBtn) cdxBtn.onclick = () => SK.openCodex();
    /* v5.63 — 지도 『세력일람』 */
    const flBtn = $('#btn-faction-list');
    if (flBtn) flBtn.onclick = () => SK.openFactionList();
    /* v5.75 — 지도 『총도독(군단)』 */
    const cpBtn = $('#btn-corps-pill');
    if (cpBtn) cpBtn.onclick = () => SK.openCorpsPanel();
    const estrip = $('#econ-strip');
    if (estrip) estrip.onclick = openEcon;
    $('#btn-city-back').onclick = () => SK.showMap();
    const cPrev = $('#btn-city-prev');
    if (cPrev) cPrev.onclick = () => stepCity(-1);
    const cNext = $('#btn-city-go');
    if (cNext) cNext.onclick = () => stepCity(1);
    const cName = $('#city-name');
    if (cName) cName.onclick = () => openCityPicker();
    $('#btn-battle-help').onclick = () => SK.showHelp();
    $$('.city-commands .cmd[data-grp]').forEach((b) => { b.onclick = () => openGroupMenu(b.dataset.grp); });
    const cn = $('#btn-city-next');
    if (cn) cn.onclick = () => confirmNextMonth();
    const cmap = $('#btn-city-map');
    if (cmap) cmap.onclick = () => { SK.closeCitySheet(); SK.showMap(); };
    const rk = $('#map-rank');
    if (rk) { rk.style.cursor = 'pointer'; rk.onclick = () => openRank(); }
    /* v5.23 — 전장 뒤로가기도 상단 ‹ 버튼과 똑같이 이 확인을 띄운다 */
    SK.confirmRetreat = function () {
      /* v6.14a — 관전 중에는 '후퇴'가 아니라 '관전 종료'다 (공격을 취소하지 않고 결과만 받는다) */
      if (window.SKBattle && SKBattle.spectateInfo) {
        const sp = SKBattle.spectateInfo();
        if (sp && sp.live && sp.spectate && SKBattle.leaveSpectate) {
          if (SK.askLeaveSpectate) SK.askLeaveSpectate();
          return;
        }
      }
      /* v6.13 — 전투 중에는 창이 보류 큐로 밀려 [후퇴]가 아무 반응이 없었다.
         전투 자체의 확인창이므로 battleOk 로 곧바로 연다. */
      SK.modal({ battleOk: true, title: '후퇴할까요?', body: '<p class="modal-p">전투에서 물러나면 이번 공격은 실패합니다.</p>', actions: [
        { label: '계속 싸운다' }, { label: '후퇴', onClick: () => { if (window.SKBattle) SKBattle.retreat(); } },
      ] });
    };
    $('#btn-retreat').onclick = () => SK.confirmRetreat();
  }

  /* ══════════════════════════════════════════════════════════════
     v5.37 — 개발자 전용 AI 관전(오토 플레이) 모드   ?dev=hojin
     · 주소에 dev=hojin 이 있을 때만 관전 바를 만든다.
       일반 주소(?v=51)에서는 이 블록이 DOM 을 하나도 만들지 않는다.
     · 관전을 켜면 플레이어 세력도 AI 처럼 매달 내정(건설·증축·배속·
       징병·수송·출진)을 하고, 월정산·침공 경고·전직·포로·보물·
       선택지·전투 결과 창을 스스로 넘긴다.
     · 플레이어 전투는 자동전투 ×4 로 돌리고, 천하통일 엔딩이나
       [⏸ 정지] 전까지 멈추지 않고 이어진다.
     ══════════════════════════════════════════════════════════════ */
  const DEV_OBS_CODE = 'hojin';
  /* v5.83 — ?admin=1 관리자 모드도 같은 관전 엔진을 쓴다 (관리자 패널은 js/admin.js) */
  const ADMIN_MODE = (function () {
    try { const v = new URLSearchParams(window.location.search).get('admin'); return v === '1' || v === 'true'; } catch (e) { return false; }
  })();
  const DEV_OBS_ON = (function () {
    try {
      const q = new URLSearchParams(window.location.search);
      return q.get('dev') === DEV_OBS_CODE || q.get('admin') === '1' || q.get('admin') === 'true';
    } catch (e) { return false; }
  })();
  const OBS = {
    on: false, speed: 1, timer: null, settleUntil: 0, turnDone: null,
    months: 0, stopped: '', log: [], lastOwn: null, curB: null, bar: null,
    seen: (typeof WeakMap === 'function' ? new WeakMap() : null),
    stats: { battles: 0, captures: 0, modals: 0 },
  };
  /* 배속별 리듬 — tick: 판단 주기, hold: 창을 보여 주는 시간, click: 창을 넘긴 뒤 흐름 여유
     v5.83 — ×1·×2·×5·×10 네 단계. 한 달에 쓰는 시간을 1500 / 배속 으로 잡는다
     (×1 1.5초 · ×2 0.75초 · ×5 0.3초 · ×10 0.15초 — 계획서의 호흡). */
  function obsCfg() {
    const sp = Math.max(1, Number(OBS.speed) || 1);
    const month = sp >= 10 ? 120 : 1500 / sp;   /* ×10만 계획서 값(0.12초)에 맞춘다 */
    return {
      month: Math.max(130, Math.round(month)),
      tick: Math.max(90, Math.round(month * 0.35)),
      hold: Math.max(110, Math.min(1600, Math.round(month * 0.45))),
      click: Math.max(100, Math.round(month * 0.4)),
    };
  }
  function obsLog(text) {
    if (!text) return;
    OBS.log.push(text);
    if (OBS.log.length > 8) OBS.log.shift();
    obsPaint();
  }
  function obsBtn(l, re) {
    const bs = Array.prototype.slice.call(l.querySelectorAll('.modal-actions button'))
      .filter((b) => b.offsetParent !== null);
    return bs.find((b) => re.test(String(b.textContent || ''))) || null;
  }

  /* ── 지도 위 관전 바 ───────────────────────────────────────── */
  function devObsInit() {
    if (OBS.bar || !DEV_OBS_ON) return;
    const host = document.getElementById('screen-map');
    if (!host) return;
    const bar = document.createElement('div');
    bar.id = 'dev-observer-bar';
    bar.className = 'dev-obs';
    bar.innerHTML = `<div class="do-row">
        <button id="obs-toggle" class="do-btn do-play" type="button">▶ 전 세력 AI 관전</button>
        <div class="do-speeds">
          <button class="do-sp on" data-sp="1" type="button">×1</button>
          <button class="do-sp" data-sp="2" type="button">×2</button>
          <button class="do-sp" data-sp="5" type="button">×5</button>
          <button class="do-sp" data-sp="10" type="button">×10</button>
        </div>
        <span class="do-tag">${ADMIN_MODE ? 'ADMIN' : 'DEV'}</span>
      </div>
      <div class="do-info">
        <span id="obs-month" class="do-date">—</span><i></i>
        <span id="obs-factions">세력 —</span><i></i>
        <span id="obs-top">1위 —</span><i></i>
        <span id="obs-troops">병력 —</span>
      </div>
      <div id="obs-log" class="do-log">▶ 를 누르면 AI가 대신 플레이합니다</div>`;
    const foot = host.querySelector('.map-bottom');
    if (foot && foot.parentNode) foot.parentNode.insertBefore(bar, foot);
    else host.appendChild(bar);
    OBS.bar = bar;
    bar.querySelector('#obs-toggle').onclick = () => {
      if (OBS.on) devObsStop('정지 — 관전을 멈췄습니다');
      else devObsStart();
    };
    bar.querySelectorAll('.do-sp').forEach((b) => {
      b.onclick = () => {
        OBS.speed = Number(b.dataset.sp) || 1;
        obsLog('배속 ×' + OBS.speed);
        obsPaint();
        if (OBS.on) obsSchedule(60);
      };
    });
    obsPaint();
  }

  function obsPaint() {
    const bar = OBS.bar;
    if (!bar) return;
    const s = SK.state;
    const monthEl = bar.querySelector('#obs-month');
    const facEl = bar.querySelector('#obs-factions');
    const topEl = bar.querySelector('#obs-top');
    const logEl = bar.querySelector('#obs-log');
    const troopsEl = bar.querySelector('#obs-troops');
    const btn = bar.querySelector('#obs-toggle');
    if (btn) {
      btn.textContent = OBS.on ? '⏸ 일시정지' : '▶ 전 세력 AI 관전';
      btn.classList.toggle('on', OBS.on);
    }
    Array.prototype.forEach.call(bar.querySelectorAll('.do-sp'), (b) => {
      b.classList.toggle('on', OBS.on && Number(b.dataset.sp) === OBS.speed);
    });
    if (!s) {
      if (monthEl) monthEl.textContent = '판 없음';
      if (facEl) facEl.textContent = '세력 —';
      if (topEl) topEl.textContent = '1위 —';
      if (logEl) logEl.textContent = '먼저 [새로 시작]으로 판을 여세요';
      bar.dataset.on = '0';
      return;
    }
    const date = SK.dateLabel(s.eraYear || (195 + s.year), s.month);
    if (monthEl) monthEl.textContent = date + (OBS.on ? ' ▶' : '');
    const tally = {};
    SK.CITY_LIST.forEach((c) => {
      const cs = s.cities[c.id];
      if (cs && cs.owner && cs.owner !== 'neutral') tally[cs.owner] = (tally[cs.owner] || 0) + 1;
    });
    const fids = Object.keys(tally);
    let top = null;
    fids.forEach((f) => { if (!top || tally[f] > tally[top]) top = f; });
    if (facEl) facEl.textContent = '세력 ' + fids.length;
    if (topEl) topEl.textContent = '1위 ' + (top ? SK.factionName(top) : '—') + ' ' + (top ? tally[top] : 0) + '/' + SK.CITY_LIST.length;
    if (troopsEl) {
      let troops = 0;
      SK.CITY_LIST.forEach((c) => {
        const cs = s.cities[c.id];
        if (cs && cs.owner && cs.owner !== 'neutral') troops += Number(cs.troops) || 0;
      });
      troopsEl.textContent = '병력 ' + fmt(troops);
    }
    if (logEl) logEl.textContent = OBS.log[OBS.log.length - 1] || (OBS.on ? '관전 중…' : '▶ 를 누르면 AI가 대신 플레이합니다');
    bar.dataset.on = OBS.on ? '1' : '0';
    bar.dataset.date = date;
    bar.dataset.months = String(OBS.months);
    bar.dataset.battles = String(OBS.stats.battles);
    bar.dataset.captures = String(OBS.stats.captures);
    bar.dataset.modals = String(OBS.stats.modals);
  }

  /* ── 시작·정지 ─────────────────────────────────────────────── */
  function devObsStart() {
    const s = SK.state;
    if (!s) { obsLog('먼저 게임을 시작하세요'); SK.toast('먼저 [새로 시작]으로 판을 여세요.'); return; }
    if (s.over) { obsLog('이미 끝난 판입니다 — 새 판을 여세요'); return; }
    const cityScr = document.getElementById('screen-city');
    if (cityScr && cityScr.classList.contains('active')) {
      try { SK.closeCitySheet(); } catch (e) { /* ignore */ }
      SK.showMap();
    }
    OBS.on = true;
    OBS.stopped = '';
    OBS.turnDone = null;
    OBS.curB = null;
    OBS.settleUntil = Date.now() + 400;
    obsLog('관전 시작 — ' + SK.dateLabel(s.eraYear || (195 + s.year), s.month));
    obsPaint();
    obsSchedule(80);
  }
  function devObsStop(msg) {
    OBS.on = false;
    if (OBS.timer) { clearTimeout(OBS.timer); OBS.timer = null; }
    /* 전투 중이면 자동전투도 멈춰 실제로 '정지'되게 한다 */
    try {
      const dbg = window.SKBattle && SKBattle.debug;
      if (dbg && dbg.battle && dbg.auto) dbg.toggleAuto(false);
    } catch (e) { /* ignore */ }
    if (msg) obsLog(msg);
    obsPaint();
  }
  function obsSchedule(ms) {
    if (OBS.timer) clearTimeout(OBS.timer);
    OBS.timer = setTimeout(devObsTick, ms);
  }
  function devObsTick() {
    OBS.timer = null;
    if (!OBS.on) return;
    try {
      devObsStep();
    } catch (e) {
      OBS.on = false;
      OBS.stopped = 'error';
      obsLog('⚠ 관전 오류: ' + (e && e.message ? e.message : e));
      try { console.error('[AI 관전]', e); } catch (e2) { /* ignore */ }
      obsPaint();
      return;
    }
    obsPaint();
    if (OBS.on) obsSchedule(obsCfg().tick);
  }

  /* ── 한 틱 ─────────────────────────────────────────────────── */
  function devObsStep() {
    const s = SK.state;
    if (!s) return;
    obsScan(s);
    if (s.over) { devObsStop('패망 — 관전을 멈춥니다'); return; }
    const B = (window.SKBattle && SKBattle.debug) ? SKBattle.debug.battle : null;
    /* 끝난 전투(B.over)는 결과 창을 넘겨야 하므로 battle 처리에서 빼 준다 */
    if (B && !B.over) { devObsBattle(B); return; }
    if (devObsModal()) return;
    if (Date.now() < OBS.settleUntil) return;
    /* 달이 바뀐 뒤 남은 사건(행군 도착·요격·침공)을 먼저 처리한다 — v5.47 도착 먼저 */
    if (SK.promoteMarchQueue && SK.promoteMarchQueue(s)) {
      setTimeout(() => { if (OBS.on && SK.openPendingMarch) SK.openPendingMarch(); }, 200);
      return;
    }
    if (s.pendingMarch) { if (SK.openPendingMarch) SK.openPendingMarch(); return; }
    if (SK.promoteInvasionQueue && SK.promoteInvasionQueue(s)) {
      setTimeout(() => { if (OBS.on && SK.openPendingInvasion) SK.openPendingInvasion(); }, 200);
      return;
    }
    if (s.pendingInvasion) { if (SK.openPendingInvasion) SK.openPendingInvasion(); return; }
    if (OBS.turnDone !== s.turn) { OBS.turnDone = s.turn; devObsPrepare(s); return; }
    devObsAdvance(s);
  }

  function devObsAdvance(s) {
    OBS.settleUntil = Date.now() + Math.max(420, obsCfg().month);   /* 월정산 창이 뜨는 900ms 를 덮는다 */
    OBS.turnDone = s.turn;
    SK.advanceMonth();
    OBS.months += 1;
    const st = SK.state;
    if (st) obsLog('📅 ' + SK.dateLabel(st.eraYear || (195 + st.year), st.month) + ' · ' + OBS.months + '개월째');
  }

  /* ── 플레이어 세력 자동 내정 ─────────────────────────────── */
  function devObsPrepare(s) {
    const owned = SK.CITY_LIST.filter((c) => s.cities[c.id] && s.cities[c.id].owner === PF());
    if (!owned.length) return;
    s.autoBestDuty = true;
    try { enforceLordGovernor(s); } catch (e) { /* ignore */ }
    owned.forEach((c) => {
      const cs = s.cities[c.id];
      SK.setPurse(c.id);
      try { ensureSlots(cs, c); } catch (e) { /* ignore */ }
      if (cs.auto === false) cs.auto = true;
      try { devObsBuild(c, cs); } catch (e) { /* ignore */ }
    });
    owned.forEach((c) => {
      const cs = s.cities[c.id];
      SK.setPurse(c.id);
      try { autoAssignDuty(c.id, { silent: true }); } catch (e) { /* ignore */ }
      try { devObsDelegate(c.id); } catch (e) { /* ignore */ }
      try { devObsUpgrade(c, cs); } catch (e) { /* ignore */ }
    });
    try { devObsTransport(s, owned); } catch (e) { /* ignore */ }
    try { devObsSortie(s, owned); } catch (e) { /* ignore */ }
    if (s.playerCapital && s.cities[s.playerCapital] && s.cities[s.playerCapital].owner === PF()) s.purseCity = s.playerCapital;
    SK.save();
    SK.refreshHud();
    if (window.SKMap) { try { SKMap.refresh(); } catch (e) { /* ignore */ } }
  }

  const OBS_BUILD_ORDER = ['market', 'farm', 'barracks', 'patrol', 'training', 'wall', 'lab', 'tavern', 'workshop'];
  function devObsBuild(c, cs) {
    if (!Array.isArray(cs.slots)) return;
    const empty = cs.slots.find((sl) => sl && !sl.key);
    if (!empty) return;
    if ((cs.gold || 0) < ECON.buildNew + 80) return;
    const counts = {};
    cs.slots.forEach((sl) => { if (sl && sl.key) counts[sl.key] = (counts[sl.key] || 0) + 1; });
    let key = OBS_BUILD_ORDER.find((k) => !counts[k]);
    if (!key) key = (counts.market || 0) <= (counts.farm || 0) ? 'market' : 'farm';
    cs.gold = Math.round((cs.gold || 0) - ECON.buildNew);
    empty.key = key; empty.lv = 1; empty.uid = null; empty.deputy = null; empty.exp = 0;
    obsLog(CITY[c.id].name + ' ' + (SLOT_DEFS[key] || { name: '시설' }).name + ' 건설');
  }

  function devObsDelegate(cityId) {
    const s = SK.state;
    const cs = s.cities[cityId];
    const gens = cityGens(cityId);
    if (!gens.length) return;
    if (!cs.advisor) {
      const best = gens.slice().sort((a, b) => (b.ji * 1.4 + b.tong) - (a.ji * 1.4 + a.tong))[0];
      if (best) cs.advisor = best.uid;
    }
    const done = {};
    let guard = 0;
    while (guard++ < 8) {
      const actor = cityGens(cityId).find((g) => !g.actedThisMonth && !SK.researchOf(g));
      if (!actor) break;
      const key = chooseDelegatedAction(cityId, done);
      if (!key) break;
      let res;
      if (key === 'comfort') {
        res = comfortCity(cityId, actor);
        if (!res || !res.ok) break;
        res.exp = 6;
      } else {
        res = CMDS[key].run(cityId, actor);
      }
      if (!res || res.pending) break;
      done[key] = (done[key] || 0) + 1;
      actor.actedThisMonth = true;
      if (res.exp) SK.gainExp(actor, res.exp);
    }
    cityActorUid = null;
  }

  function devObsUpgrade(c, cs) {
    const s = SK.state;
    const up = pickAutoUpgrade(cs, s);
    if (!up) return;
    s.gold = Math.round((s.gold || 0) - up.cost);
    up.sl.exp = Math.max(0, (up.sl.exp || 0) - slotExpNeed(up.sl.lv));
    up.sl.lv += 1;
    noteBuild(c.id, up.sl.key, up.sl.lv - 1, up.sl.lv);
    obsLog(CITY[c.id].name + ' ' + up.name + ' Lv.' + up.sl.lv + ' 증축');
  }

  function devObsTransport(s, owned) {
    owned.forEach((c) => {
      const cs = s.cities[c.id];
      const cap = cityCap(cs);
      const spare = Math.floor((cs.troops || 0) - Math.floor(cap * 0.55));
      if (spare < 1500) return;
      let best = null;
      SK.allNeighbors(c.id).forEach((nid) => {
        const ns = s.cities[nid];
        if (!ns || ns.owner !== PF() || nid === c.id) return;
        const need = cityCap(ns) - (ns.troops || 0);
        if (!best || need > best.need) best = { id: nid, need: need };
      });
      if (!best || best.need < 800) return;
      const send = Math.min(spare, best.need);
      cs.troops = Math.round((cs.troops || 0) - send);
      s.cities[best.id].troops = Math.round((s.cities[best.id].troops || 0) + send);
      obsLog(CITY[c.id].name + ' → ' + CITY[best.id].name + ' 수송 ' + fmt(send));
    });
  }

  function devObsSortie(s, owned) {
    const targeted = {};
    (s.marches || []).forEach((m) => { if (m && m.target) targeted[m.target] = 1; });
    /* 나가 있는 원정대가 있으면 새 출진은 미룬다 — 성이 비어 침공에 무너지지 않게 */
    if ((s.marches || []).length && owned.length < 4) return;
    let best = null;
    owned.forEach((c) => {
      const cs = s.cities[c.id];
      const avail = Math.floor(cs.troops || 0);
      if (avail < 6000) return;
      if (Math.floor(cs.food || 0) < 500) return;
      const gens = cityGens(c.id).filter((h) => !h.marchId && !h.rfgTo && !h.captured);
      if (!gens.length) return;
      SK.allNeighbors(c.id).forEach((nid) => {
        if (nid === c.id || targeted[nid]) return;
        const ns = s.cities[nid];
        if (!ns || ns.owner === PF()) return;
        if (ns.owner !== 'neutral' && s.truce && s.truce[ns.owner] > (s.turn || 1)) return;
        const ratio = avail / Math.max(600, cityPower(ns));
        if (ratio < 1.25) return;
        const turns = marchTurns(c.id, nid);
        const score = ratio / (1 + (turns - 2) * 0.35) + (ns.owner === 'neutral' ? 0.25 : 0);
        if (!best || score > best.score) best = { origin: c.id, target: nid, score: score, avail: avail, gens: gens };
      });
    });
    if (!best) return;
    const cs = s.cities[best.origin];
    const leaders = best.gens.slice()
      .sort((a, b) => (b.tong * 0.6 + b.wu * 0.4) - (a.tong * 0.6 + a.wu * 0.4))
      .slice(0, 6);
    let budget = Math.min(Math.floor(best.avail * 0.55), Math.max(2000, best.avail - 2600));
    const units = [];
    leaders.forEach((h) => {
      if (budget < 1000) return;
      const cap = SK.troopCapOf(h) || 5000;
      const give = Math.min(cap, Math.max(1000, Math.floor(budget / leaders.length / 100) * 100), budget);
      if (give < 1000) return;
      units.push({ kind: 'hero', uid: h.uid, troops: give });
      budget -= give;
    });
    while (budget >= 2000 && units.length < 10) {
      units.push({ kind: 'regiment', cls: 'changbyung', name: '창병대', troops: 2000 });
      budget -= 2000;
    }
    const total = units.reduce((a, u) => a + u.troops, 0);
    if (!units.length || total < 2000) return;
    const supply = Math.ceil(total / 1000 * 5 * (1 - cityAdminPct(best.origin, 'supply')));
    if ((cs.food || 0) < supply + 120) return;
    cs.food = Math.max(0, Math.round((cs.food || 0) - supply));
    cs.troops = Math.max(0, Math.round((cs.troops || 0) - total));
    const type = SK.battleTypeFor(SK.CITY[best.target]);
    startMarch({ origin: best.origin, targetId: best.target, type: type, units: units });
    obsLog('⚔ ' + CITY[best.origin].name + ' → ' + CITY[best.target].name + ' 출진 ' + fmt(total) + '명');
    SK.save();
    SK.refreshHud();
    if (window.SKMap) { try { SKMap.refresh(); } catch (e) { /* ignore */ } }
  }

  /* ── 전투: 자동 ×4 ─────────────────────────────────────────── */
  function devObsBattle(B) {
    const dbg = window.SKBattle && SKBattle.debug;
    if (!dbg) return;
    /* 인트로 카드는 터치로 넘어가므로 대신 눌러 준다 */
    if (!B.introDone) {
      const ov = document.getElementById('battle-overlay');
      if (ov && !ov.hidden && ov.onclick) { try { ov.click(); } catch (e) { try { ov.onclick({}); } catch (e2) { /* ignore */ } } }
      return;
    }
    if (OBS.curB !== B) {
      OBS.curB = B;
      OBS.stats.battles += 1;
      obsLog('⚔ ' + (B.name || '전투') + ' — ' + (B.def ? B.def.name : '전투') + ' 시작');
      /* v5.83 — 관리자 관전은 전투도 '결산'처럼 빠르게 지나가야 ×10 관전이 서지 않는다.
         전장이 열릴 때 양쪽 공격력을 한 번만 ×4 해서 턴 수를 줄인다(병력·판정 규칙은 그대로). */
      if (ADMIN_MODE) {
        try {
          B.units.forEach((u) => { if (u && u.atk) u.atk *= 4; });
          obsLog('⚡ 관전 가속 — 이 전투 공격력 ×4');
        } catch (e) { /* ignore */ }
      }
    }
    if (!dbg.auto) dbg.toggleAuto(true);
    if (dbg.speed < 4) dbg.toggleSpeed();
    /* v5.83 — 관리자 관전은 전투 연출까지 2배 더 빨리 돌려 ×10 관전이 전투에서 멈춰 보이지 않게 한다 */
    try { dbg.setTimeScale(ADMIN_MODE ? 8 : 4); } catch (e) { /* ignore */ }
    /* v5.83 — 관리자 관전은 전장 행동 간격도 6배 좁혀 전투 한 판을 몇 초로 단다 */
    if (ADMIN_MODE) { try { dbg.setPaceBoost(6); } catch (e) { /* ignore */ } }
    devObsStallWatch(B, dbg);
  }

  /* v5.37 — 전투가 멈춘 채로 관전이 서지 않게 지켜본다.
     같은 턴·같은 페이즈에 연출(anims) 변화 없이 20초가 지나면 한 번 재촉하고,
     그래도 8초 더 멈춰 있으면 그 전투만 닫고 다음 달로 넘어간다(로그에 남긴다). */
  function devObsStallWatch(B, dbg) {
    const st = (dbg && dbg.state) ? dbg.state() : null;
    const now = Date.now();
    const key = B.turn + '|' + B.phase;
    const anims = st ? st.anims : 0;
    if (!OBS.watch || OBS.watch.B !== B || OBS.watch.key !== key || OBS.watch.anims !== anims) {
      OBS.watch = { B: B, key: key, anims: anims, since: now, nudged: false };
      return;
    }
    const idle = now - OBS.watch.since;
    if (idle > 20000 && !OBS.watch.nudged) {
      OBS.watch.nudged = true;
      OBS.watch.nudgedAt = now;
      obsLog('⚠ ' + (B.name || '전투') + ' ' + B.turn + '턴 ' + (B.phase === 'ally' ? '아군' : '적군') + ' — 흐름을 재촉합니다');
      try { if (dbg.finish) dbg.finish(); } catch (e) { /* ignore */ }
      if (st) obsLog('   (아군 ' + st.ally + ' · 적 ' + st.enemy + ' · 연출 ' + st.anims + (st.busy ? ' · 대기중' : '') + ')');
    } else if (OBS.watch.nudged && now - (OBS.watch.nudgedAt || now) > 8000) {
      obsLog('⚠ 멈춘 전투를 닫고 지도로 돌아갑니다');
      OBS.watch = null;
      try { dbg.closeBattle(); } catch (e) { /* ignore */ }
      if (SK.chainPendingEvents) setTimeout(() => { if (OBS.on) SK.chainPendingEvents(); }, 420);
    }
  }

  /* ── 모달 자동 처리 ───────────────────────────────────────── */
  function devObsModal() {
    const layers = Array.prototype.slice.call(document.querySelectorAll('#modal-root .modal-layer'))
      .filter((l) => !l.classList.contains('out'));
    const l = layers[layers.length - 1];
    if (!l) return false;
    const h3 = l.querySelector('h3');
    const title = h3 ? String(h3.textContent || '') : '';
    const text = String(l.innerText || '').replace(/\s+/g, ' ');
    /* 끝 — 관전 종료 */
    if (title.indexOf('천하가 하나로 모였습니다') >= 0) { devObsStop('🏆 천하통일 — 관전을 마칩니다'); return true; }
    if (title.indexOf('패망') >= 0) { devObsStop('패망 — 관전을 멈춥니다'); return true; }
    /* 되돌릴 수 없는 창은 건드리지 않는다 */
    if (/처음부터 시작|불러오기|덮어쓰기|세이브 슬롯/.test(title)) {
      const b = obsBtn(l, /취소|닫기/);
      if (b) b.click();
      return true;
    }
    const cfg = obsCfg();
    const now = Date.now();
    let seenAt = OBS.seen ? OBS.seen.get(l) : l.__obsSeen;
    if (!seenAt) {
      seenAt = now;
      if (OBS.seen) OBS.seen.set(l, now); else l.__obsSeen = now;
    }
    if (now - seenAt < cfg.hold) return true;   /* 잠깐 보여 준 뒤 넘긴다 */
    let pick = null;
    if (text.indexOf('요격') >= 0) pick = obsBtn(l, /싸운다/);
    if (!pick && text.indexOf('성 앞 도착') >= 0) pick = obsBtn(l, /시작/);
    if (!pick && text.indexOf('침공') >= 0) pick = obsBtn(l, /수성전/);
    if (!pick && title.indexOf('후퇴할까요') >= 0) pick = obsBtn(l, /계속 싸운다/);
    if (!pick) {
      const acts = Array.prototype.slice.call(l.querySelectorAll('.modal-actions button'))
        .filter((b) => b.offsetParent !== null);
      pick = acts.find((b) => b.classList.contains('btn-primary')) || (acts.length ? acts[acts.length - 1] : null);
    }
    if (!pick) {
      /* 선택지·포로처럼 본문 안 버튼으로 고르는 창 */
      pick = l.querySelector('.cc-opt:not([disabled])')
        || l.querySelector('.prison-opt[data-p="hire"]')
        || l.querySelector('.prison-opt[data-p="free"]')
        || l.querySelector('.prison-opt');
    }
    if (OBS.seen) OBS.seen.delete(l); else delete l.__obsSeen;
    OBS.stats.modals += 1;
    OBS.settleUntil = now + cfg.click;
    if (pick) {
      try { pick.click(); } catch (e) { /* ignore */ }
      return true;
    }
    /* 버튼이 하나도 없는 안내창 — 닫고 흐름을 막지 않는다 */
    if (SK.modalStack && SK.modalStack.length) { try { SK.modalStack[SK.modalStack.length - 1].close(); } catch (e) { /* ignore */ } }
    else l.remove();
    return true;
  }

  /* ── 성 주인이 바뀐 것을 로그로 ───────────────────────────── */
  function obsScan(s) {
    const own = {};
    SK.CITY_LIST.forEach((c) => { const cs = s.cities[c.id]; own[c.id] = cs ? cs.owner : null; });
    const prev = OBS.lastOwn;
    OBS.lastOwn = own;
    if (!prev) return;
    SK.CITY_LIST.forEach((c) => {
      const a = prev[c.id], b = own[c.id];
      if (!a || !b || a === b) return;
      const mine = b === PF();
      if (mine) OBS.stats.captures += 1;
      obsLog((mine ? '◈ 점령 ' : '◈ 함락 ') + c.name + ' — ' + SK.factionName(b));
    });
  }

  if (DEV_OBS_ON) {
    SK.devObs = {
      get on() { return OBS.on; },
      get months() { return OBS.months; },
      get speed() { return OBS.speed; },
      stats: OBS.stats,
      log() { return OBS.log.slice(); },
      start: devObsStart,
      stop: devObsStop,
      setSpeed(v) { OBS.speed = Number(v) || 1; obsPaint(); if (OBS.on) obsSchedule(60); },
      tick: devObsTick,
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', devObsInit);
    else setTimeout(devObsInit, 0);
    /* 관전을 켜기 전에도 연월·세력·1위가 낡지 않게 지도 화면에서만 가볍게 다시 칠한다 */
    setInterval(() => {
      const mapScr = document.getElementById('screen-map');
      if (!OBS.on && OBS.bar && mapScr && mapScr.classList.contains('active')) obsPaint();
    }, 1500);
  }

  /* expose */
  SK.startGame = startGame;
  SK.advanceMonth = advanceMonth;
  SK.openMenu = openMenu;
  SK.doCommand = doCommand;
  SK.newState = newState;
  SK.makeHero = makeHero;
  SK.openEstrange = openEstrange;
  SK.openSurrenderAdvice = openSurrenderAdvice;
  SK.openAppoint = openAppoint;
  SK.rollChoiceEvent = rollChoiceEvent;
  SK.showChoiceEvent = showChoiceEvent;
  SK.diffOf = diffOf;
  SK.setDifficulty = (k) => { if (DIFFICULTIES[k]) chosenDiff = k; return chosenDiff; };
  SK.getDifficulty = () => chosenDiff;

  document.addEventListener('DOMContentLoaded', () => {
    /* v5.9 — 표지 화면의 테마 (첫 터치에서 소리가 열린다) */
    bgm('title');
    loadCities();
    loadScenarios();
    loadClasses();
    loadEvents();
    loadGenerals();
    loadBonds();
    loadDomesticEvents();
    loadQuotesAndRanks();
    loadTopArt();
    loadTreasures();
    loadTechTree();
    loadPassives();
    bind();
    if (hasSaveOnBoot()) $('#btn-continue').hidden = false;
    /* v5.25 — 표지 수치(거점·병과·장수)를 실제 데이터로 다시 적는다 */
    Promise.all([loadCities(), loadClasses(), loadGenerals()]).then(refreshTitleFoot).catch(() => {});
  });
  function hasSaveOnBoot() { return SK.hasSave(); }

  // 자동 저장
  setInterval(() => { if (SK.state && document.querySelector('#screen-map.active, #screen-city.active')) SK.save(); }, 8000);
})();
