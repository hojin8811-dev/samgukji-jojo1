#!/usr/bin/env python3
"""v7.16 — 유저처럼 싸우는 전투 AI.

① 부대 행동 순서: [군악대·버프 → 탱커(보병·기병) → 원거리·딜러 → 힐러]
② 팀 목표 공유(점사) + 의도 아이콘
③ 때릴 수 없는 턴에는 적 사거리 끝에 걸쳐 서지 않고 사거리 1칸 밖에서 줄을 맞춘다
④ 성문·길목 자리 양보 (한 번 때린 부대·HP 40% 이하 부대는 옆으로)
"""
import io

P = 'js/battle.js'
src = io.open(P, encoding='utf-8').read()
n0 = len(src)


def rep(old, new, tag):
    global src
    c = src.count(old)
    assert c == 1, (tag, c)
    src = src.replace(old, new)


# ── ① 공용 헬퍼 (focusBonusAt 뒤에 붙인다) ─────────────────────────────
anchor = '''  /* ══════════ v6.26 — 기지·군량고·무기고·봉화대 선점 가치 ══════════'''
helpers = '''  /* ══════════════════════════════════════════════════════════════════════
     v7.16 — 유저처럼 싸우는 전투 AI (아군 자동 · 적군 공통)

     · aiActRank     : 행동 순서 [군악대·버프 0 → 탱커(보병·기병) 1 → 원거리·딜러 2 → 힐러 3]
     · pickTeamFocus : 턴마다 팀이 함께 노릴 점사 대상 1~2 (적·아군 모두)
     · teamFocusAt   : 점사 대상 가산 — 부대들이 흩어지지 않게
     · laneYieldScore: 성문 앞 병목에서 물러나 뒤의 풀피 아군에게 자리를 내주는 값
     값은 모두 '높을수록 좋은'(아군) 기준이다. 적군 AI는 부호를 뒤집어 쓴다.
     ══════════════════════════════════════════════════════════════════════ */
  const AI_ACT_RANK = {
    gunakdae: 0, muhui: 0, gunwoong: 0,                     /* 버프·진형·유혹 */
    geombyung: 1, changbyung: 1, deunggabyung: 1, gibi: 1,   /* 탱커·기병 — 길을 열고 붙는다 */
    pungsusa: 3, dosa: 3,                                    /* 힐러 — 피해를 보고 마지막에 */
  };
  function aiActRank(u) {
    if (!u) return 2;
    const k = AI_ACT_RANK[u.cls];
    return k == null ? 2 : k;
  }
  /* 팀 점사 대상 — 쓰러뜨리기 쉽고, 아군 여럿이 닿고, 지원 병과·보스 우선 */
  function pickTeamFocus(side) {
    if (!B) return [];
    const foes = B.units.filter((u) => u.alive && u.side !== side);
    const mates = B.units.filter((u) => u.alive && u.side === side);
    if (!foes.length) return [];
    return foes.map((f) => {
      const d = mates.length ? Math.min.apply(null, mates.map((m) => manh(m.x, m.y, f.x, f.y))) : 99;
      let sc = d;
      const r = f.hp / Math.max(1, f.maxHp);
      if (r <= 0.35) sc -= 8; else if (r <= 0.6) sc -= 4;
      if (SUPPORT_CLS_SET[f.cls]) sc -= 3;
      if (f.boss) sc -= 2;
      const helpers = mates.filter((m) => canStrikeFrom(m, m.x, m.y, [f], effRng(m), m.minRng || 1)).length;
      sc -= Math.min(3, helpers) * 3;
      return { key: f.id == null ? f.name : f.id, sc };
    }).sort((a, b) => a.sc - b.sc).slice(0, 2).map((x) => x.key);
  }
  function focusKeyOf(u) { return u == null ? null : (u.id == null ? u.name : u.id); }
  function teamFocusAt(side, foe) {
    if (!B || !B.aiFocus || !foe) return 0;
    const list = B.aiFocus[side];
    if (!list || !list.length) return 0;
    return list.indexOf(focusKeyOf(foe)) >= 0 ? 1 : 0;
  }
  /* 성문 앞 병목 양보 — 한 번 때렸거나 HP 40% 이하인 부대가, 뒤에 풀피 아군이 있으면
     한두 칸 옆으로 비켜 준다(문에서 2~3칸 안쪽, 다시 붙을 수 있는 거리). */
  function laneYieldScore(u, x, y, mates) {
    if (!B || !u) return 0;
    const gates = gateListIntact();
    if (!gates.length) return 0;
    const tiles = gates.reduce((a, g) => a.concat(g.tiles || []), []);
    if (!tiles.length) return 0;
    const gd = (tx, ty) => Math.min.apply(null, tiles.map((t) => manh(tx, ty, t.x, t.y)));
    if (gd(u.x, u.y) > 1) return 0;                       /* 지금 병목 앞줄이 아니다 */
    const hpR = Math.max(0, u.hp) / Math.max(1, u.maxHp);
    const justHit = u._gateHitTurn != null && B.turn - Number(u._gateHitTurn) <= 1;
    if (hpR > 0.4 && !justHit) return 0;
    const behind = (mates || []).filter((m) => m !== u && m.alive
      && m.hp / Math.max(1, m.maxHp) >= 0.7 && manh(m.x, m.y, u.x, u.y) <= 3).length;
    if (!behind) return 0;
    const out = gd(x, y);
    if (out < 2 || out > 3) return 0;                     /* 한두 칸 옆으로만 */
    if (manh(x, y, u.x, u.y) > 2) return 0;
    /* 뒤의 풀피 아군이 실제로 그 앞줄로 들어올 수 있는가 */
    const canStep = (mates || []).some((m) => m !== u && m.alive && m.hp / Math.max(1, m.maxHp) >= 0.7
      && manh(m.x, m.y, u.x, u.y) <= 2);
    return canStep ? 7 : 0;
  }
  /* 이번 턴 칠 수 있는가 — 사거리에 드는 칸이 하나라도 있으면 true */
  function canStrikeThisTurn(u, tilesList, foes, opts) {
    const o = opts || {};
    const minR = u.minRng || 1, rng = effRng(u);
    if (foes.some((f) => {
      const d = manh(u.x, u.y, f.x, f.y);
      return d >= minR && d <= rng && !wallBlocked(u, f);
    })) return true;
    if (o.gatePush) return true;                           /* 문을 두드리러 가는 턴은 그대로 */
    return (tilesList || []).some((t) => foes.some((f) => {
      const d = manh(t.x, t.y, f.x, f.y);
      if (d < minR || d > rng) return false;
      if (wallBlocked({ x: t.x, y: t.y }, f) && !canShootOut({ x: t.x, y: t.y, cls: u.cls, side: u.side })) return false;
      return true;
    }));
  }
  /* 적 사거리에 드는가 — 다음 턴 공짜 반격을 맞을 자리인가 */
  function inFoeRange(foes, x, y) {
    return (foes || []).some((f) => {
      const d = manh(x, y, f.x, f.y);
      return d >= (f.minRng || 1) && d <= effRng(f);
    });
  }

''' + anchor
rep(anchor, helpers, 'helpers')

# ── ② enemyLoop 정렬 ──────────────────────────────────────────────────
rep('''    const enemies = B.units.filter((u) => u.side === 'enemy' && u.alive).sort((a, b) => a.y - b.y);''',
    '''    /* v7.16 — 유저처럼 싸우는 AI: y좌표 순이 아니라 역할 순서로 행동한다.
       [군악대·버프 → 탱커(보병·기병) 전진 → 원거리·딜러 킬각 → 힐러].
       탱커가 먼저 길을 열고, 원거리가 그 뒤에서 쏘고, 힐러가 피해를 보고 마지막에 움직인다. */
    const enemies = B.units.filter((u) => u.side === 'enemy' && u.alive)
      .sort((a, b) => aiActRank(a) - aiActRank(b) || a.y - b.y || a.x - b.x);''',
    'enemy sort')

# ── ③ 적 페이즈 시작에 팀 점사·의도 계산 ──────────────────────────────
rep('''    /* v5.91 — 수비 측(공성전의 적) 망루 포격을 먼저 풀고 적 행동을 시작한다 */
    if (towerTurnFire('enemy', enemyActLoop)) return;
    enemyActLoop();''',
    '''    /* v7.16 — 팀 목표 공유: 이번 턴 적 전체가 노릴 아군 1~2를 먼저 정하고,
       전장 부대에 무엇을 하려는지 아이콘(🎯 점사 · 🚪 성문)을 띄운다. */
    B.aiFocus = B.aiFocus || {};
    B.aiFocus.enemy = pickTeamFocus('enemy');
    paintAiIntents();
    /* v5.91 — 수비 측(공성전의 적) 망루 포격을 먼저 풀고 적 행동을 시작한다 */
    if (towerTurnFire('enemy', enemyActLoop)) return;
    enemyActLoop();''',
    'enemy phase focus')

# ── ④ 아군 턴 시작에도 점사 갱신 ──────────────────────────────────────
rep('''        B.phase = 'ally';
        paintSettleProgress();   // v6.75 — 자동 결산 진행률(턴·부대 수)''',
    '''        B.phase = 'ally';
        /* v7.16 — 아군 자동전투도 턴마다 점사 대상을 함께 정한다 (부대가 흩어지지 않게) */
        B.aiFocus = B.aiFocus || {};
        B.aiFocus.ally = pickTeamFocus('ally');
        paintAiIntents();
        paintSettleProgress();   // v6.75 — 자동 결산 진행률(턴·부대 수)''',
    'ally phase focus')

# ── ⑤ 아군 자동 행동 순서 ─────────────────────────────────────────────
rep('''    const u = B.units.find((v) => v.side === 'ally' && v.alive && !v.acted);
    if (!u) {''',
    '''    /* v7.16 — [자동]도 역할 순서로: 버프 → 탱커 → 원거리 → 힐러 */
    const u = B.units.filter((v) => v.side === 'ally' && v.alive && !v.acted)
      .sort((a, b) => aiActRank(a) - aiActRank(b) || a.y - b.y || a.x - b.x)[0];
    if (!u) {''',
    'auto step order')

# ── ⑥ 적 목표 고르기에 팀 점사 가산 ───────────────────────────────────
rep('''      /* v6.26 — 일점사: 아군 여럿이 때릴 수 있거나 크게 다친 적을 우선 */
      sc -= focusBonusAt(t, mates);
      return !best || sc < best.sc ? { t, d, sc } : best;''',
    '''      /* v6.26 — 일점사: 아군 여럿이 때릴 수 있거나 크게 다친 적을 우선 */
      sc -= focusBonusAt(t, mates);
      /* v7.16 — 팀이 정한 점사 대상은 부대마다 같은 곳을 향한다 */
      if (teamFocusAt('enemy', t)) sc -= 4;
      return !best || sc < best.sc ? { t, d, sc } : best;''',
    'enemy focus target')

# ── ⑦ 적 이동 점수: 사거리 밖 대기 + 병목 양보 ────────────────────────
rep('''    freeTiles.forEach((t) => {
      const d = manh(t.x, t.y, target.x, target.y);
      const inRange = d >= minR && d <= rng;
      const dWalk = fldTFoe.dist(t.x, t.y);
      const dMove = dWalk < WALK_INF ? dWalk : d;
      let score = inRange ? -100 + d : (d < minR ? 150 - d : dMove);''',
    '''    /* v7.16 — 이번 턴 아무도 못 때리는 부대는 적 사거리 끝에 걸쳐 서지 않고
       사거리 1칸 밖에서 아군 라인을 맞추며 기다린다. */
    const gatePushNow = !!(isGateAttacker(e) && gateIntact());
    const strikeNow = canStrikeThisTurn(e, freeTiles, targets, { gatePush: gatePushNow });
    freeTiles.forEach((t) => {
      const d = manh(t.x, t.y, target.x, target.y);
      const inRange = d >= minR && d <= rng;
      const dWalk = fldTFoe.dist(t.x, t.y);
      const dMove = dWalk < WALK_INF ? dWalk : d;
      let score = inRange ? -100 + d : (d < minR ? 150 - d : dMove);
      if (!strikeNow && !gatePushNow) {
        /* 낮을수록 좋은 점수 — 사거리 밖 칸은 당기고, 걸쳐 서는 칸은 밀어낸다 */
        if (inFoeRange(targets, t.x, t.y)) score += 5;
        else score -= 5;
      }
      /* v7.16 — 병목 양보: 문 앞에서 한 번 때렸거나 HP 40% 이하인 부대는 옆으로 비켜 준다 */
      score -= laneYieldScore(e, t.x, t.y, mates);''',
    'enemy hold line')

# ── ⑧ 아군 자동: 점사 가산 ────────────────────────────────────────────
rep('''        /* v6.26 — 일점사: 아군이 여럿 때릴 수 있거나 크게 다친 적을 우선 */
        score += focusBonusAt(e, allies);''',
    '''        /* v6.26 — 일점사: 아군이 여럿 때릴 수 있거나 크게 다친 적을 우선 */
        score += focusBonusAt(e, allies);
        /* v7.16 — 팀이 정한 점사 대상에 부대를 모은다 */
        if (teamFocusAt('ally', e)) score += 16;''',
    'ally focus target')

# ── ⑨ 아군 자동: 이동 점수에 사거리 밖 대기 + 병목 양보 ───────────────
rep('''      /* 목표 거리(걸어서). 둘 다 못 닿으면 직선거리를 보조 잣대로 쓴다 */
      const objW = pushGate ? gateW : ((foeW < WALK_INF) ? foeW : gateW);
      const altW = Math.min(d, gy);''',
    '''      /* 목표 거리(걸어서). 둘 다 못 닿으면 직선거리를 보조 잣대로 쓴다 */
      const objW = pushGate ? gateW : ((foeW < WALK_INF) ? foeW : gateW);
      const altW = Math.min(d, gy);
      /* v7.16 — 이번 턴 칠 수 없는 부대는 적 사거리 끝에 걸쳐 서지 않고
         사거리 1칸 밖에서 줄을 맞춘다 (공짜 반격을 맞지 않게). */
      if (!home && foes.length && !pushGate && t.x != null) {
        if (inFoeRange(foes, t.x, t.y)) score -= 5;
        else score += 4;
      }
      /* v7.16 — 병목 양보: 문 앞에서 한 번 때렸거나 HP 40% 이하인 부대는 옆으로 */
      score += laneYieldScore(u, t.x, t.y, allies);''',
    'ally hold line')

# ── ⑩ 성문 타격 기록 (다음 턴 양보 판정) ──────────────────────────────
rep('''    B.gate = hitGate;
    busy = true;
    mode = 'idle';
    a.acted = true;''',
    '''    B.gate = hitGate;
    /* v7.16 — 한 번 문을 두드린 부대는 다음 턴 옆으로 비켜 줄 수 있다 (laneYieldScore) */
    a._gateHitTurn = B.turn;
    busy = true;
    mode = 'idle';
    a.acted = true;''',
    'gate hit mark')

io.open(P, 'w', encoding='utf-8').write(src)
print('patched', n0, '->', len(src))
