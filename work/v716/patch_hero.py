#!/usr/bin/env python3
"""v7.16 — 장수 창(성 장수 상세)의 긴 부연 설명을 [?] 뒤로 접는다."""
import io

P = 'js/app.js'
src = io.open(P, encoding='utf-8').read()
n0 = len(src)

# ① 전투 능력 5종 설명 3문장
old = '''        <p class="lg-note">Lv·승급·관직·기술·충성·보물을 모두 반영했습니다. <b>공격</b>은 한 방의 무게, <b>방어</b>는 받는 피해를 깎는 힘, <b>정신</b>은 계략 피해를 줄이는 힘입니다. <b>치명·회피</b>는 훈련도 ${Math.round(cbt.train)}·매력·병과·보물까지 포함한 확률입니다.</p>'''
new = '''        ${foldNote(`<p>Lv·승급·관직·기술·충성·보물을 모두 반영했습니다. <b>공격</b>은 한 방의 무게, <b>방어</b>는 받는 피해를 깎는 힘, <b>정신</b>은 계략 피해를 줄이는 힘입니다. <b>치명·회피</b>는 훈련도 ${Math.round(cbt.train)}·매력·병과·보물까지 포함한 확률입니다.</p>`)}'''
assert src.count(old) == 1, ('cbt note', src.count(old))
src = src.replace(old, new)

# ② 지휘 상한 셈 내역
old2 = '''      <p class="lg-note">지휘 상한 내역 — 기본 ${fmt(capParts.base)} + 레벨 +${fmt(capParts.lvBonus)} + 관직 +${fmt(capParts.officeBonus)}${capParts.isLord ? ` + 명성 +${fmt(capParts.fameBonus)}` : ''} (최대 ${fmt(capParts.capMax)})</p>'''
new2 = '''      ${foldNote(`<p>지휘 상한 내역 — 기본 ${fmt(capParts.base)} + 레벨 +${fmt(capParts.lvBonus)} + 관직 +${fmt(capParts.officeBonus)}${capParts.isLord ? ` + 명성 +${fmt(capParts.fameBonus)}` : ''} (최대 ${fmt(capParts.capMax)})</p>`)}'''
assert src.count(old2) == 1, ('cap note', src.count(old2))
src = src.replace(old2, new2)

# ③ 병종 설명 한 문단
old3 = '''      <p class="lg-desc">${C.desc}</p>'''
new3 = '''      ${foldNote(`<p>${C.desc}</p>`)}'''
assert src.count(old3) == 1, ('desc', src.count(old3))
src = src.replace(old3, new3)

io.open(P, 'w', encoding='utf-8').write(src)
print('patched', n0, '->', len(src))
