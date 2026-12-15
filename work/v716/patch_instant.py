#!/usr/bin/env python3
"""v7.16 — 출진 → [턴 종료] 즉시 개전 구조 (정산보다 전투가 먼저).

① startMarch: 행군 개월 대기 없이 '출진 준비'(left 0) 로 세운다.
② stepMarches 의 도착 판정을 resolveArrival 하나로 모은다.
③ advanceMonth: 맨 앞에서 이번 턴 개전할 출진을 먼저 전투로 연다 (정산은 전투 뒤).
④ chainPendingEvents 끝에서 전투가 모두 끝났으면 정산으로 복귀한다.
⑤ 문구: 행군 N개월 → 이번 턴 개전.
"""
import io

P = 'js/app.js'
src = io.open(P, encoding='utf-8').read()
n0 = len(src)


def rep(old, new, tag):
    global src
    c = src.count(old)
    assert c == 1, (tag, c)
    src = src.replace(old, new)


# ── ① startMarch ──────────────────────────────────────────────────────
rep('''  function startMarch(opts) {
    const s = SK.state;
    s.marches = s.marches || [];
    const id = 'm' + (s.marchSeq = (s.marchSeq || 0) + 1);
    /* v6.53 — 여군사 주아: 행군 개월 수 1개월 단축(최소 1개월) */
    const total = Math.max(1, marchTurns(opts.origin, opts.targetId) - (SK.stratMarchCut ? SK.stratMarchCut() : 0));
    const m = { id, origin: opts.origin, target: opts.targetId, type: opts.type,
      units: opts.units.map((u) => Object.assign({}, u)), total, left: total,
      heroes: opts.units.filter((u) => u.kind === 'hero').map((u) => u.uid), started: s.turn };''',
    '''  function startMarch(opts) {
    const s = SK.state;
    s.marches = s.marches || [];
    const id = 'm' + (s.marchSeq = (s.marchSeq || 0) + 1);
    /* v7.16 — 출진은 그 달에 '출진 준비'로 세우고, [턴 종료]를 누르면 곧바로 개전한다.
       (예전: marchTurns 만큼 달을 기다려야 전투가 열렸다 — 삼국지처럼 출진하던 달에 붙는다)
       march 레코드(total·heroes·units)는 그대로 두어 지도 표시·병력 정산·세이브 호환이 같다. */
    const total = 1;
    const m = { id, origin: opts.origin, target: opts.targetId, type: opts.type,
      units: opts.units.map((u) => Object.assign({}, u)), total, left: 0, ready: true,
      heroes: opts.units.filter((u) => u.kind === 'hero').map((u) => u.uid), started: s.turn };''',
    'startMarch')

# ── ② stepMarches 의 도착 판정을 함수로 분리 ─────────────────────────
rep('''  function stepMarches(s) {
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
      }''',
    '''  /* 도착한 부대 하나를 어떤 전투로 열지 정한다 (맞부딪힘 → 길목 요격 → 공성)
     v7.16 — stepMarches 안에 있던 판정을 그대로 옮겨, [턴 종료] 즉시 개전도 같은 규칙을 쓴다. */
  function resolveArrival(s, m) {
    if (!s || !m) return;
    /* v5.80 — 맞공격: 이번 달 도착하는데 적도 같은 길로 우리 성에 온다 → 길목 야전 */
    const clashFound = headOnInvasionOf(s, m);
    if (clashFound) {
      const clashInv = takeHeadOnInvasion(s, clashFound);
      m.clash = { from: clashInv.from, troops: Math.round(clashInv.troops || 0), faction: clashInv.faction, inv: clashInv };
      m.interceptType = interceptTypeFor(m);
      marchQueuePush(s, 'clash', m.id);
      return;
    }
    /* v5.66 — 바로 이어진 성: 길목 요격전 판돈을 한 번 저울질한다 (v5.89 80%) */
    if ((m.total || 2) <= 1 && !m.fieldSeen && !m.fieldDone) {
      const ts0 = s.cities[m.target];
      if (ts0 && ts0.owner !== PF() && (ts0.troops || 0) >= FIELD_MIN_TROOPS && Math.random() < FIELD_CHANCE) {
        m.fieldSeen = true;
        m.fieldTroops = Math.max(1200, Math.min(FIELD_MAX, Math.round((ts0.troops || 0) * FIELD_RATIO)));
        m.interceptType = interceptTypeFor(m);
        marchQueuePush(s, 'field', m.id);
        return;
      }
    }
    marchQueuePush(s, 'arrive', m.id);
  }

  /* 이번 [턴 종료]에 개전할 출진 — 그 달에 세운 부대(ready)와 옛 세이브의 행군 부대 모두 */
  function sortieReadyNow(s) {
    if (!s || !s.marches || !s.marches.length) return [];
    const queued = queuedIds(s);
    return s.marches.filter((m) => m && !queued.has(m.id));
  }

  function stepMarches(s) {
    if (!s.marches || !s.marches.length) return s.pendingMarch;
    if (s.pendingMarch) return s.pendingMarch;
    const queued = queuedIds(s);
    for (let i = 0; i < s.marches.length; i++) {
      const m = s.marches[i];
      if (queued.has(m.id)) continue;      // v5.28 — 이미 도착 대기 중인 부대는 더 세지 않는다
      if (m.left > 0) m.left -= 1;
      if (m.left <= 0) {
        resolveArrival(s, m);
        continue;
      }''',
    'resolveArrival')

# ── ③ advanceMonth 맨 앞에서 개전 ─────────────────────────────────────
rep('''  function advanceMonth() {
    const s = SK.state;
    if (!s || s.over) return;
    monthBusy(true);''',
    '''  function advanceMonth(opts) {
    const s = SK.state;
    if (!s || s.over) return;
    /* v7.16 — [턴 종료] 즉시 개전: 이번 달에 출진한 부대가 있으면
       세금·인구 정산보다 **먼저** 그 전투를 연다. 전투가 끝나면(resumeSortieSettle) 정산으로 돌아온다.
       옛 세이브의 행군 부대(left > 0)도 첫 [턴 종료]에 그대로 전투로 이어진다. */
    if (!(opts && opts.resumed)) {
      const ready = sortieReadyNow(s);
      if (ready.length) {
        s.sortieSettle = true;
        ready.forEach((m) => { m.left = 0; m.ready = true; resolveArrival(s, m); });
        SK.save();
        if (promoteMarchQueue(s)) {
          if (window.SKMap) { try { SKMap.refresh(); } catch (e) { /* ignore */ } }
          setTimeout(() => { if (SK.openPendingMarch) SK.openPendingMarch(); }, 260);
          return;
        }
        s.sortieSettle = false;
      }
    }
    monthBusy(true);''',
    'advanceMonth head')

# ── ④ 전투가 모두 끝나면 정산으로 복귀 ───────────────────────────────
rep('''    /* v5.66 — 월말 사건이 모두 끝난 뒤 형세를 살핀다 (60성 이상 일괄 항복) */
    if (SK.maybeSurrenderOffer) setTimeout(() => SK.maybeSurrenderOffer(), 700);
  }
  SK.chainPendingEvents = chainPendingEvents;''',
    '''    /* v5.66 — 월말 사건이 모두 끝난 뒤 형세를 살핀다 (60성 이상 일괄 항복) */
    if (SK.maybeSurrenderOffer) setTimeout(() => SK.maybeSurrenderOffer(), 700);
    /* v7.16 — 출진 때문에 미뤄 둔 월정산: 남은 전투가 없으면 이어서 정산한다 */
    scheduleSortieResume(420);
  }
  SK.chainPendingEvents = chainPendingEvents;

  /* v7.16 — 출진 전투가 끝난 뒤 월정산으로 복귀.
     전투·사건 창이 하나도 남지 않았을 때만 연다 (창이 떠 있으면 잠시 뒤 다시 본다). */
  let sortieResumeTimer = 0;
  function resumeSortieSettle() {
    const s = SK.state;
    if (!s || s.over || !s.sortieSettle) return false;
    if (s.pendingMarch || (s.marchQueue || []).length || s.pendingInvasion) return false;
    if (window.SKBattle && SKBattle.debug && SKBattle.debug.battle) return false;
    if (document.querySelector('#modal-root .modal-layer')) return false;
    if (document.getElementById('screen-battle') && document.getElementById('screen-battle').classList.contains('active')) return false;
    s.sortieSettle = false;
    SK.save();
    setTimeout(() => advanceMonth({ resumed: true }), 240);
    return true;
  }
  function scheduleSortieResume(delay) {
    if (sortieResumeTimer) return;
    sortieResumeTimer = setTimeout(() => {
      sortieResumeTimer = 0;
      if (resumeSortieSettle()) return;
      const s = SK.state;
      if (s && s.sortieSettle) scheduleSortieResume(700);
    }, delay || 400);
  }
  SK.scheduleSortieResume = scheduleSortieResume;''',
    'resume settle')

io.open(P, 'w', encoding='utf-8').write(src)
print('patched', n0, '->', len(src))
