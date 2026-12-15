#!/usr/bin/env python3
"""v7.16 — 의도 아이콘 그리기 + 팀 점사 계산 + 검수용 화면좌표 훅."""
import io

P = 'js/battle.js'
src = io.open(P, encoding='utf-8').read()
n0 = len(src)


def rep(old, new, tag):
    global src
    c = src.count(old)
    assert c == 1, (tag, c)
    src = src.replace(old, new)


# ① paintAiIntents — enemyPhase 에서 부르는 함수 + 의도 계산
rep('''  /* 팀 점사 대상 — 쓰러뜨리기 쉽고, 아군 여럿이 닿고, 지원 병과·보스 우선 */''',
    '''  /* v7.16 — 이번 턴 각 적 부대의 의도: 점사에 닿으면 'focus', 아니면 문을 두드리면 'door'.
     (전장에 짧은 칩으로 그려 '왜 저기로 가는지'가 보이게 한다) */
  function paintAiIntents() {
    if (!B) return;
    B.aiIntents = {};
    const allies = B.units.filter((u) => u.alive && u.side === 'ally');
    const focus = (B.aiFocus && B.aiFocus.enemy) || [];
    B.units.filter((u) => u.alive && u.side === 'enemy').forEach((e) => {
      const rng = effRng(e), mov = Number(e.mov) || 3;
      const onFocus = focus.some((k) => allies.some((f) => focusKeyOf(f) === k
        && manh(e.x, e.y, f.x, f.y) <= mov + rng));
      if (onFocus) B.aiIntents[focusKeyOf(e)] = 'focus';
      else if (isGateAttacker(e) && gateIntact()) B.aiIntents[focusKeyOf(e)] = 'door';
    });
  }

  /* 팀 점사 대상 — 쓰러뜨리기 쉽고, 아군 여럿이 닿고, 지원 병과·보스 우선 */''',
    'paintAiIntents')

# ② drawUnit — 병과 배지 위에 의도 칩
rep('''    // 병력 바
    /* v6.36 — 열전은 조조전식 2줄 게이지(위 HP · 아래 MP)로 그린다. 본편은 기존 그대로. */''',
    '''    /* v7.16 — AI 의도 칩: 이 부대가 이번 턴 무엇을 하려는지 (점사 / 성문).
       아이콘 글리프가 없는 기기에서도 읽히도록 글자 칩으로 그린다. */
    const intentNow = (B && B.aiIntents) ? B.aiIntents[focusKeyOf(u)] : null;
    if (intentNow && !veryDense && (u.side === 'enemy' || intentNow === 'focus')) {
      const itxt = intentNow === 'focus' ? '점사' : '성문';
      const isz = Math.max(6.4, Math.round(7.4 * k));
      ctx.save();
      ctx.font = `900 ${isz}px "Noto Sans CJK KR", "Apple SD Gothic Neo", sans-serif`;
      const iw2 = ctx.measureText(itxt).width + Math.round(9 * k);
      const ih2 = Math.round(12 * k);
      const ix2 = bx - iw2 / 2;
      const iy2 = pillY - Math.round(14 * k) - ih2;
      ctx.fillStyle = intentNow === 'focus' ? 'rgba(120,26,18,0.94)' : 'rgba(58,42,16,0.94)';
      ctx.strokeStyle = intentNow === 'focus' ? 'rgba(255,168,120,0.95)' : 'rgba(227,189,99,0.95)';
      ctx.lineWidth = 1.1;
      if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(ix2, iy2, iw2, ih2, ih2 / 2); ctx.fill(); ctx.stroke(); }
      else { ctx.fillRect(ix2, iy2, iw2, ih2); ctx.strokeRect(ix2, iy2, iw2, ih2); }
      ctx.fillStyle = intentNow === 'focus' ? '#ffd9c2' : '#f6e3ae';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(itxt, ix2 + iw2 / 2, iy2 + ih2 / 2 + 0.5);
      ctx.restore();
    }
    // 병력 바
    /* v6.36 — 열전은 조조전식 2줄 게이지(위 HP · 아래 MP)로 그린다. 본편은 기존 그대로. */''',
    'intent chip')

io.open(P, 'w', encoding='utf-8').write(src)
print('patched', n0, '->', len(src))
