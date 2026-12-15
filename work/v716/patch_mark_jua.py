#!/usr/bin/env python3
"""v7.16 — 지도 출진 표식 + 여군사 주아 특기 교체."""
import io


def patch(path, pairs):
    s = io.open(path, encoding='utf-8').read()
    n0 = len(s)
    for old, new, tag in pairs:
        c = s.count(old)
        assert c == 1, (path, tag, c)
        s = s.replace(old, new)
    io.open(path, 'w', encoding='utf-8').write(s)
    print(path, n0, '->', len(s))


patch('js/map.js', [
    # 지도 표식 — 출진한 부대는 '출진 대기', 옛 세이브의 행군은 몇 개월째인지
    ('''      el.innerHTML = `<span class="mm-dot">⚔</span><span class="mm-tag">행군</span>`;''',
     '''      /* v7.16 — 출진은 그 달에 바로 개전하므로 표식도 '행군' 대신 '출진 대기'로 적는다 */
      el.innerHTML = `<span class="mm-dot">⚔</span><span class="mm-tag">${(m && (m.ready || m.left <= 0)) ? '출진 대기' : '행군'}</span>`;''',
     'mark tag'),
    ('''      const leg = Math.min(m.total, Math.max(1, m.total - m.left + 1));
      /* v5.65 — 턴은 한 달 — '행군 1/2일'이 아니라 '행군 1/2개월' */
      if (tag) tag.textContent = `행군 ${leg}/${m.total}개월`;''',
     '''      const leg = Math.min(m.total, Math.max(1, m.total - m.left + 1));
      /* v5.65 — 턴은 한 달 — '행군 1/2일'이 아니라 '행군 1/2개월'
         v7.16 — 이번에 출진한 부대는 '출진 대기 · [턴 종료] 개전' */
      if (tag) {
        tag.textContent = (m.ready || m.left <= 0)
          ? '출진 대기 · 이번 턴 개전'
          : `행군 ${leg}/${m.total}개월`;
      }''',
     'mark text'),
])

patch('js/strategists_v653.js', [
    # 주아 — 행군 단축은 사라졌으니 '개전 사기 +5'
    ('''      keys: { speed: 1, encounter: 25 },
      fx: '행군 속도·인카운터',
      lines: ['행군 개월 수 1개월 단축(최소 1개월)', '탐색 인카운터 확률 +25%'],
      desc: '역참의 말과 갈아타는 지점을 줄줄이 아는 장교. 부대가 쉬어야 할 곳과 달려야 할 곳을 안다.',
      quote: '“말은 아끼라고 있는 게 아니에요. 때에 맞게 쓰라고 있죠.”',''',
     '''      /* v7.16 — 출진이 그 달에 바로 개전하게 바뀌어 '행군 개월 단축'은 의미가 없어졌다.
         대신 개전 사기를 올린다 (전장이 열릴 때 아군 사기 +5 · SK.stratBattleAura). */
      keys: { morale: 5, encounter: 25 },
      fx: '개전 사기·인카운터',
      lines: ['전투에 들어설 때 아군 사기 +5', '탐색 인카운터 확률 +25%'],
      desc: '역참의 말과 갈아타는 지점을 줄줄이 아는 장교. 부대가 개전 직전에 기세를 올릴 자리를 안다.',
      quote: '“말은 아끼라고 있는 게 아니에요. 때에 맞게 쓰라고 있죠.”',''',
     'jua'),
    ('''  /* 행군 개월 단축분 — startMarch */
  SK.stratMarchCut = function () {
    var d = activeDef();
    return d ? Math.max(0, Math.round(Number(d.keys.speed) || 0)) : 0;
  };''',
     '''  /* v7.16 — 출진이 그 달에 바로 개전하므로 행군 단축은 더 쓰지 않는다 (옛 호출 호환용) */
  SK.stratMarchCut = function () { return 0; };''',
     'stratMarchCut'),
])
