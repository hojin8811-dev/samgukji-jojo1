#!/usr/bin/env python3
"""v7.16 — 성 요약·개발 카드 텍스트 다이어트 패치 (정확 치환 + 검증)."""
import io
import re
import sys

P = 'js/app.js'
src = io.open(P, encoding='utf-8').read()
orig = src

# ① const monthHtml 앞에 foodRisk·capWarn·ciCell 빌더를 넣고 머리 문구를 줄인다
old_month_head = '''      const monthHtml = `<div class="ci-month">
        <div class="ci-mon-head"><b>이 성의 한 달</b><span>지금 상태로 다음 달 정산</span></div>'''
new_month_head = '''      /* v7.16 — 객관적 UI(텍스트 다이어트): 성 요약은 숫자만 보이고,
         부연 문장(충원 상한·유지비 내역·대수확 예상)은 경고가 있거나 [상세]를 누를 때만 펼친다. */
      const foodRisk = mf.foodNet < 0 && SK.totalFood(s) < Math.abs(mf.foodNet) * 2;
      const capWarn = pct >= 100;
      const ciCell = (o) => `<div class="ci-cell${o.warn ? ' warn' : ''}${o.cls ? ' ' + o.cls : ''}">`
        + `<span>${o.label}${o.help || ''}</span>`
        + `<b${o.bCls ? ` class="${o.bCls}"` : ''}${o.bTitle ? ` title="${o.bTitle}"` : ''}>${o.val}</b>`
        + `${o.core ? `<em class="ci-core">${o.core}</em>` : ''}`
        + `${o.sub ? `<em class="ci-sub">${o.sub}</em>` : ''}`
        + `${o.btn || ''}</div>`;
      const monthHtml = `<div class="ci-month">
        <div class="ci-mon-head"><b>이 성의 한 달</b><span>다음 달 정산</span></div>'''
assert src.count(old_month_head) == 1, ('month head', src.count(old_month_head))
src = src.replace(old_month_head, new_month_head)

# ② 성 요약 8칸 — 숫자만 + 경고만 펼침 + [상세] 단추
start = src.find('      info.innerHTML = `<div class="ci-head"><b>성 요약</b>')
assert start > 0
end_mark = '${monthHtml}${cityUpgradeRowHtml(cityId)}`;\n'
end = src.find(end_mark, start)
assert end > start, 'end not found'
end += len(end_mark)
new_info = '''      /* v7.16 — 성 요약 머리에 [상세]: 누르면 8칸의 셈 내역·시설 목록이 함께 펼친다 */
      info.classList.toggle('ci-detail', !!ciDetailOn);
      info.innerHTML = `<div class="ci-head"><b>성 요약</b><span>${c.name} · ${typeName(c.type)}</span>`
        + `<button type="button" class="ci-more" id="btn-ci-more" aria-expanded="${ciDetailOn ? 'true' : 'false'}">${ciDetailOn ? '접기 ⌃' : '상세 ⌄'}</button></div>`
        + `${cityTraitHtml(c, { compact: true })}${defWarnHtml}
        <div class="ci-grid">
          ${ciCell({ label: '최대 병력', val: fmt(cap), help: helpDot('pop') })}
          ${ciCell({ label: '주둔병', bCls: capWarn ? 'full' : '', val: fmt(cs.troops), core: `${pct}%`, sub: `충원 상한 ${fmt(cap)}${capWarn ? ' · 가득' : ''}`, warn: capWarn })}
          ${ciCell({ cls: `wound${wound ? ' on' : ''}`, label: '부상병', val: fmt(wound), core: wound ? '' : '없음', sub: wound ? '달마다 일부가 저절로 돌아옵니다' : '', warn: wound > 0, btn: wound ? '<button class="ci-heal" id="btn-heal-wounded" type="button">치료</button>' : '' })}
          ${ciCell({ label: `훈련도${helpDot('train')}`, val: `${Math.round(cs.train == null ? 50 : cs.train)}<i class="ci-train-pct">${trainPctTxt(cs.train)}</i>`, bTitle: `전장 공·방 ${trainPctTxt(cs.train)} · 징병하면 신병(훈련도 25)만큼 내려집니다` })}
          ${ciCell({ label: '이 성 월 군량 유지', bCls: 'minus', val: `−${fmt(mf.upkeep)}`, sub: `징병·충원까지 끝난 병력 기준 · 1,000당 ${ECON.upkeepPer1000}`, warn: foodRisk })}
          ${ciCell({ label: `${s.month === ECON.harvestMonth ? '가을 대수확' : '대수확'}${helpDot('harvest')}`, val: s.month === ECON.harvestMonth ? '거둠' : `${monthsUntilHarvest(s)}개월`, core: `+${fmt(harvestFood)}`, sub: '대수확 예상' })}
          ${ciCell({ label: '태수', val: `${govName}${govIsLord ? ' <em>(군주)</em>' : ''}` })}
          ${ciCell({ label: '군사', val: advName })}
        </div>${monthHtml}${cityUpgradeRowHtml(cityId)}
        ${foldNote(`<p>보유 시설 — ${facsDetail || '없음'}</p><p>인구 상한 ${fmt(popCap)} · ${mf.full ? `징병 멈춤(상한 ${fmt(mf.cap)})` : `가득까지 ${fmt(mf.cap - cs.troops)}명`}</p>`)}`;
      const moreBtn = info.querySelector('#btn-ci-more');
      if (moreBtn) moreBtn.onclick = (e) => {
        e.stopPropagation(); SK.sfx.play('ui');
        ciDetailOn = !ciDetailOn;
        renderCityDev(cityId);
      };
'''
src = src[:start] + new_info + src[end:]

# ③ 시설 목록 문자열(facsDetail) 준비 — cs.slots 에서 만든다
anchor = """      const wound = Math.round(cs.wounded || 0);
      const harvestFood = (harvestOf(s).rows.find((r) => r.city === c.name) || { food: 0 }).food;
"""
assert src.count(anchor) == 1
facs_line = anchor + '''      /* v7.16 — 시설 목록은 [상세] 안으로 접는다 (성 그림 위 표지와 같은 내용) */
      const facsDetail = (Array.isArray(cs.slots) ? cs.slots : []).filter((sl) => sl && sl.key)
        .map((sl) => `${SLOT_DEFS[sl.key] ? SLOT_DEFS[sl.key].name : sl.key} Lv.${sl.lv || 1}`).join(' · ');
'''
src = src.replace(anchor, facs_line)

# ④ ciDetailOn 상태 변수 — renderCityDev 바로 위
anchor2 = "  function renderCityDev(cityId) {\n"
assert src.count(anchor2) == 1
src = src.replace(anchor2, '''  /* v7.16 — 성 요약 [상세] 접힘 상태 (성 화면을 다시 그려도 그대로) */
  let ciDetailOn = false;
''' + anchor2)

io.open(P, 'w', encoding='utf-8').write(src)
print('patched', len(orig), '->', len(src))
