#!/usr/bin/env python3
"""v7.16 — 전투 예고 창: 긴 줄 대신 [상성 · 지형 · 예상 피해] 3요소 한 줄 + [자세히]."""
import io

P = 'js/battle.js'
src = io.open(P, encoding='utf-8').read()
n0 = len(src)

old = '''    const dMin = d.minRng || 1;
    const m = battleModal({
      kicker: '전투 예고',
      title: `${a.name} → ${d.name}`,
      body: `<div class="atk-preview">
        <div class="ap-row"><span>예상 피해</span><b>${atk.dmg}</b><em>치명타 ${critChance}%</em></div>'''
assert src.count(old) == 1, ('head', src.count(old))

new = '''    const dMin = d.minRng || 1;
    /* v7.16 — 텍스트 다이어트: 긴 설명 대신 [상성 ▲/▼ · 지형 · 예상 피해] 세 요소를 한 줄에.
       나머지(명중·반격·보정·사기·보물·인연)는 [자세히]를 누를 때만 펼친다. */
    const triPct = Math.round((tri.mul - 1) * 100);
    const terrPct = Math.round((Number(tr.def) || 0) * 100);
    const ap3 = [
      tri.mul > 1 ? `<span class="ap3 up">상성 ▲ +${triPct}%</span>`
        : tri.mul < 1 ? `<span class="ap3 down">상성 ▼ −${Math.abs(triPct)}%</span>`
          : '<span class="ap3 flat">상성 —</span>',
      `<span class="ap3 ${terrPct > 0 ? 'up' : terrPct < 0 ? 'down' : 'flat'}">지형 ${terrPct > 0 ? '+' : (terrPct < 0 ? '−' : '')}${Math.abs(terrPct)}%</span>`,
      `<span class="ap3 dmg">예상 피해 <b>${atk.dmg}</b></span>`,
    ].join('');
    const m = battleModal({
      kicker: '전투 예고',
      title: `${a.name} → ${d.name}`,
      body: `<div class="atk-preview">
        <div class="ap3-line">${ap3}</div>
        <p class="ap3-sub">${tr.name} · ${canCounter ? `반격 ${cnt.dmg}` : '반격 없음'} · 명중 ${hitPct}%</p>
        <details class="txf ap-detail"><summary>자세히</summary><div class="txf-b">
        <div class="ap-row"><span>예상 피해</span><b>${atk.dmg}</b><em>치명타 ${critChance}%</em></div>'''
src = src.replace(old, new)

# 본문 끝 — 기존 `</div>` 닫힘을 details 로 닫는다
old2 = '''        <p class="ap-note">${d.name} ${storyScaleOn() ? 'HP' : '병력'} ${Math.round(d.hp).toLocaleString('ko-KR')} / ${Math.round(d.maxHp).toLocaleString('ko-KR')}</p>
      </div>`,'''
new2 = '''        <p class="ap-note">${d.name} ${storyScaleOn() ? 'HP' : '병력'} ${Math.round(d.hp).toLocaleString('ko-KR')} / ${Math.round(d.maxHp).toLocaleString('ko-KR')}</p>
        </div></details>
      </div>`,'''
assert src.count(old2) == 1, ('tail', src.count(old2))
src = src.replace(old2, new2)

io.open(P, 'w', encoding='utf-8').write(src)
print('patched', n0, '->', len(src))
