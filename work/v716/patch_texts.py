#!/usr/bin/env python3
"""v7.16 — 출진 문구: '행군 N개월' → '이번 턴 개전'. 지도 행군 표식 · 주아 특기."""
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


patch('js/app.js', [
    # ① 지도에서 고르는 카드 — 몇 개월 행군 → 이번 턴 개전
    ('''        sub: `${armyName(fi) || '재야'} · 성벽 ${known ? defN : '?'} · ${(CITY[fromId] || {}).name || ''}에서 ${marchTurns(fromId, id)}개월 행군`,
        title: `${(CITY[fromId] || {}).name || '출발 성'} → ${c2.name || id} · ${marchTurns(fromId, id)}개월 뒤 도착`,''',
     '''        sub: `${armyName(fi) || '재야'} · 성벽 ${known ? defN : '?'} · ${(CITY[fromId] || {}).name || ''}에서 이번 턴 개전`,
        title: `${(CITY[fromId] || {}).name || '출발 성'} → ${c2.name || id} · [턴 종료]에 바로 전투`,''',
     'card sub'),

    # ② 편성 창 안내 한 줄
    ('''      <p class="march-note">${(window.SKTUT && window.SKTUT.active) ? `<b>입문</b> · ${SK.CITY[origin].name} → ${tc.name} — [출진!]을 누르면 행군 없이 바로 공성전이 열립니다` : `<b>행군 ${marchTurns(origin, targetId)}개월</b> · ${SK.CITY[origin].name} → ${tc.name}${viaTxt ? `<b class="mn-via">${viaTxt}</b>` : ''}${marchTurns(origin, targetId) >= 3 ? ' — 먼 원정입니다. 2개월째에 중도 야영·보급을 고릅니다' : (marchTurns(origin, targetId) >= 2 ? ' — 길에서 적 요격대를 만날 수 있습니다' : ' — 바로 이어진 길 · 도착하면 80% 확률로 길목 요격전 뒤 공성전')}`}</p>''',
     '''      <p class="march-note">${(window.SKTUT && window.SKTUT.active) ? `<b>입문</b> · ${SK.CITY[origin].name} → ${tc.name} — [출진!]을 누르면 행군 없이 바로 공성전이 열립니다` : `<b>출진 대기</b> · ${SK.CITY[origin].name} → ${tc.name}${viaTxt ? `<b class="mn-via">${viaTxt}</b>` : ''} — [출진!] 뒤 [턴 종료]를 누르면 그 자리에서 바로 전투가 열립니다`}</p>''',
     'march note'),

    # ③ 도움말 한 줄
    ('''<div class="help-item"><b>행군</b><p>${SK.CITY[origin].name} → ${tc.name}은 <b>${marchTurns(origin, targetId)}개월</b>${viaTxt ? ` (${viaTxt.replace(/[()]/g, '')})` : ''}입니다. 2개월 이상이면 길에서 적 요격대를 만날 수 있고, 도착해 수비병이 2,500 이상이면 80% 확률로 길목 요격전을 치른 뒤 공성전으로 이어집니다.</p></div>''',
     '''<div class="help-item"><b>출진</b><p>${SK.CITY[origin].name} → ${tc.name}${viaTxt ? ` (${viaTxt.replace(/[()]/g, '')})` : ''}은 <b>출진한 그 달의 [턴 종료]에 바로 개전</b>합니다. 수비병이 2,500 이상이면 80% 확률로 길목 요격전을 먼저 치른 뒤 공성전으로 이어집니다.</p></div>''',
     'help item'),

    # ④ [출진!] 단추 결과 줄
    ('''        { label: '출진!', desc: `${marchTurns(origin, targetId)}개월 뒤 ${tc.name} 도착`, primary: true, keepOpen: true, onClick: () => {''',
     '''        { label: '출진!', desc: `[턴 종료]에 ${tc.name} 개전`, primary: true, keepOpen: true, onClick: () => {''',
     'sortie button'),

    # ⑤ 출진 직후 안내
    ('''          SK.toast(`행군 시작 — ${turns}개월 뒤 ${tc.name} 도착 · 지도에 행군 부대가 표시됩니다`);''',
     '''          SK.toast(`출진 준비 — [턴 종료]를 누르면 ${tc.name} 앞에서 바로 개전합니다`);''',
     'sortie toast'),

    # ⑥ 도착 창 문구 — 출진한 달에 바로 붙는다
    ('''            <p>${m.total === 1 ? '하룻길을 달려' : `${m.total}개월 행군 끝에`} <b>${tc.name}</b> 성 아래에 닿았습니다.</p>''',
     '''            <p>${m.ready ? '출진한 부대가' : (m.total === 1 ? '하룻길을 달려' : `${m.total}개월 행군 끝에`)} <b>${tc.name}</b> 성 아래에 닿았습니다.</p>''',
     'arrive text'),
])

# 도착·요격 창의 kicker '행군 N개월' → '출진'
s = io.open('js/app.js', encoding='utf-8').read()
s2 = s.replace("kicker: `행군 ${Math.max(1, m.total || 1)}개월 · ${SK.CITY[m.origin].name} → ${tc.name}${waitTag}`",
               "kicker: `${m.ready ? '출진' : `행군 ${Math.max(1, m.total || 1)}개월`} · ${SK.CITY[m.origin].name} → ${tc.name}${waitTag}`")
s2 = s2.replace("kicker: `행군 ${m.total}/${m.total}개월${m.surprise ? ' · 강행군 한 달 당김' : ''}${waitTag}`",
                "kicker: `${m.ready ? '출진' : `행군 ${m.total}/${m.total}개월`}${m.surprise ? ' · 강행군 한 달 당김' : ''}${waitTag}`")
s2 = s2.replace("kicker: `행군 ${m.total - m.left}/${m.total}개월 · ${SK.CITY[m.origin].name} → ${tc.name}${waitTag}`",
                "kicker: `${m.ready ? '출진' : `행군 ${m.total - m.left}/${m.total}개월`} · ${SK.CITY[m.origin].name} → ${tc.name}${waitTag}`")
io.open('js/app.js', 'w', encoding='utf-8').write(s2)
print('kickers replaced:', s.count('kicker: `행군'), '->', s2.count('kicker: `행군'))
