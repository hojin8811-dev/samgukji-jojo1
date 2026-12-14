#!/usr/bin/env python3
"""v7.09 — 열전 3·4·5막 데이터 일괄 수정 (JSON).

- 문구·숫자 잔재(40화/60화/30화, 제51~50화, 0화 남음, 빈 완결 대사)
- 동탁전: 줄거리 로드맵 추가 · 지도 핀 겹침 정리 · 1부 완결을 12화로 · 후반 턴/보스 완화
- 공손강전: cast 스프라이트 복붙 제거 · 완결 라벨 · 일기토 이름 일치 · 후반 보스 상향
- 유비전: 45·46화 세계관(공손강 휘하) · 완결 숫자 · 초반 턴 완화 · 9화 여포 완화 · 후반 보강
"""
import json, re, sys, io

ROOT = '/workspace/samgukji_v663/data'
def load(n):
    with io.open(f'{ROOT}/{n}', encoding='utf-8') as f:
        return json.load(f)
def save(n, d):
    with io.open(f'{ROOT}/{n}', 'w', encoding='utf-8') as f:
        json.dump(d, f, ensure_ascii=False, indent=1)
        f.write('\n')

def rep(s, a, b, n=1):
    if s is None: return s
    return s.replace(a, b, n)

# ══════════════════════════════ 4막 동탁전 ══════════════════════════════
dz = load('story_dongzhuo.json')

dz['tagline'] = rep(dz['tagline'], '코믹 40화', '코믹 50화')
dz['entry']['note'] = '스토리 모드 · 50화 · 제1부 서량의 고기 왕(1~12) → 제2부 18로의 벽(13~27) → 제3부 사분지계 요격(28~44) → 제4부 천하의 고기(45~50 대단원)'

# 줄거리(로드맵) — 누락분 추가 (1~50화)
dz['roadmap'] = [
    {"title": "제1부 · 서량과 낙양 (1~12화)",
     "note": "서량 제압 → 목장 사수 → 낙양 무혈입성 → 조조·원소 추방 → 여포 영입 → 낙양의 첫 겨울 (완결)"},
    {"title": "제2부 · 18로의 벽 (13~27화)",
     "note": "사수관·호로관 각개격파 → 허창 함락 → 연환계 간파와 결혼 → 가후 합류 (완결)"},
    {"title": "제3부 · 사분지계 요격 (28~44화)",
     "note": "동오 엄백호 → 서촉 유장 → 하북 공손강 → 사방 잔당 (완결)"},
    {"title": "제4부 · 천하의 고기 (45~50화)",
     "note": "남은 깃발 넷 → 천단 최후 결전 → 대단원 고기 파티 (대단원)"},
    {"title": "세계관 · 막장 천하사분지계",
     "note": "정사 위·촉·오가 아니라 마이너 군웅 넷이 천하를 4등분한 평행세계 — 동오 엄백호, 익주 유장, 중원 동탁, 하북 공손강"},
]

ser = dz['series']
ser['partEnd'] = 12
ser['part2End'] = 27
ser['part3End'] = 44
ser['part4'] = '제4부'
ser['part4End'] = 50
ser['nextDesc'] = '제4막 동탁전은 50화로 완결됩니다. 다음 막은 《공손강전》 — 하북의 왕이 북쪽에서 문을 두드립니다.'
ser['finaleKicker'] = '제4막 완결 · 50화 / 총 50화'

# ── 1부 완결: 11화 → 12화로 옮기고 숫자를 12화 기준으로 ──
ch = dz['chapters']
f1 = ch[10].pop('finale', None)
assert f1 is not None, 'dz_11 finale missing'
ch[10]['title'] = '서량 패왕, 낙양에 앉다'
ch[9]['next']['title'] = '제11화 · 서량 패왕, 낙양에 앉다'
f1['label'] = '제1부 완결 엔딩'
f1['kicker'] = '제1부 완결 · 12화 / 총 50화'
f1['partLabel'] = '제1부 1~12화'
f1['thanks'] = ('제1부 1~12화를 끝까지 함께해 주셔서 감사합니다. 이어서 제13화(사수관)부터 '
                '제2부 18로의 벽이 열립니다. 레벨·보물·등용은 그대로 이어집니다.')
ch[11]['finale'] = f1
ch[11]['next']['title'] = '제13화 · 사수관의 북소리'
assert ch[11]['next'], 'dz_12 next missing'

# 2부 완결 숫자
f2 = ch[26]['finale']
f2['kicker'] = '제2부 완결 · 27화 / 총 50화'
f2['partLabel'] = '제2부 13~27화'
f2['thanks'] = ('제2부 13~27화를 끝까지 함께해 주셔서 감사합니다. 이어서 제28화부터 제3부 사분지계 요격 — '
                '남쪽 엄백호, 서쪽 유장·관우·장비, 북쪽 공손강이 한꺼번에 옵니다.')

# 지도 핀 — 같은 시대 안에서 좌표가 겹치면 뒤 핀이 앞 핀을 덮어(28번 눌러 33화) 엉뚱한 화가 열린다.
# 시대별로 겹친 좌표를 조금씩 비켜 놓는다.
era_of = {c['id']: c.get('era') for c in ch}
seen = {}
for p in dz['map']['pins']:
    key = (era_of.get(p['ch']), round(p['x']), round(p['y']))
    if key not in seen:
        seen[key] = 0
        continue
    seen[key] += 1
    k = seen[key]
    # 오른쪽 아래로 살짝씩 비켜 겹침을 푼다 (지도 위 1~3%p)
    p['x'] = round(p['x'] + 3.2 * k, 1)
    p['y'] = round(p['y'] + (1.6 if k % 2 else -1.6), 1)

# 후반 난이도/턴 완화 (자동 결산 12연패) — 지도 막힘을 고친 뒤에도 숨 쉴 턴을 준다
TURN_UP = {'dz_43': 22, 'dz_44': 22, 'dz_46': 22, 'dz_49': 24}
for c in ch:
    if c['id'] in TURN_UP:
        old = int(c.get('turns') or 16)
        c['turns'] = TURN_UP[c['id']]
        c['objective'] = re.sub(r'·\s*\d+턴', f"· {c['turns']}턴", c.get('objective') or '')
STAGE_TURNS = {'dz_43': 22, 'dz_44': 22, 'dz_46': 22, 'dz_49': 24}
for key, t in STAGE_TURNS.items():
    st = dz['stage'].get(key)
    if st: st['turns'] = t
# 보스가 진지에만 웅크려 16턴 무승부가 나던 판 — holdRange 를 넓혀 호위와 함께 나오게
for key in ('dz_40', 'dz_41', 'dz_43', 'dz_44', 'dz_46', 'dz_49'):
    st = dz['stage'].get(key) or {}
    for e in st.get('enemies', []):
        if e.get('boss') or e.get('rival'):
            e['holdRange'] = max(40, int(e.get('holdRange') or 20))
# 43·44·46·49화 적 병력 소폭 완화 (아군 10부대 기준 22~24턴 안에 결판)
for key in ('dz_43', 'dz_44', 'dz_46', 'dz_49'):
    st = dz['stage'].get(key) or {}
    for e in st.get('enemies', []):
        if e.get('troops'):
            e['troops'] = max(180, int(round(e['troops'] * 0.9)))

save('story_dongzhuo.json', dz)

# ══════════════════════════════ 5막 공손강전 ══════════════════════════════
gs = load('story_gongsun.json')
gs['tagline'] = rep(gs['tagline'], '— 30화 대장정', '— 50화 대장정')
gs['entry']['note'] = '스토리 모드 · 요동에서 하북, 그리고 천하까지 50화 완결'
gs['series']['part3End'] = 32
gs['series']['nextDesc'] = '요동 구석에서 장안까지 — 촌놈들의 오십 화 대장정이 끝났습니다.'
gs['series']['nextTitle'] = '전 50화 완결'
# 완결 대사가 비어 있던 자리(빈 박스) — 한 줄씩 채운다
FIN = {
    10: ('제1부 완결 엔딩', '제1부 완결 · 10화 / 총 50화', '제1부 1~10화',
         '요동과 유주를 지나 여기까지 왔습니다. 요동 구석 촌놈들은 아직 남쪽 쌀밥을 먹지 못했습니다.'),
    20: ('제2부 완결 엔딩', '제2부 완결 · 20화 · 총 50화'.replace(' · ', ' · '), '제2부 11~20화',
         '원소의 하북을 삼켰습니다. 이제 천하에는 세 왕이 남았습니다 — 동탁, 엄백호, 유장.'),
    32: ('제3부 완결 엔딩', '제3부 완결 · 32화 / 총 50화', '제3부 21~32화',
         '황하를 건너 중원을 평정했습니다. 남은 것은 동오의 산적 왕과 장안의 마왕입니다.'),
    42: ('제4부 완결 엔딩', '제4부 완결 · 42화 / 총 50화', '제4부 33~42화',
         '강동의 호랑이들이 모두 문을 열었습니다. 이제 촉의 관문과 장안의 마왕만 남았습니다.'),
    50: ('제5부 대단원 · 천하통일', '전 50화 완결 · 천하통일', '제5부 43~50화',
         '요동 구석 촌놈들이 장안 궁성의 마지막 잔을 받았습니다. 오십 화의 겨울이 끝났습니다.'),
}
for no, (lab, kick, part, text) in FIN.items():
    c = gs['chapters'][no - 1]
    f = c.setdefault('finale', {})
    f['label'] = lab
    f['kicker'] = kick
    f['partLabel'] = part
    f['text'] = text
    f.setdefault('title', '')
    if not f.get('title'):
        f['title'] = {
            10: '요동의 겨울이 유주에서 끝났다 — 제1부 완결',
            20: '요동 촌놈, 하북의 왕이 되다 — 제2부 완결',
            32: '황하를 건너 중원을 밟다 — 제3부 완결',
            42: '강동의 호랑이들이 문을 열다 — 제4부 완결',
            50: '천하 어디서나 따뜻한 이밥 — 대단원',
        }[no]
gs['chapters'][19]['choice']['desc'] = '이 선택은 제50화 엔딩 문구에 남습니다.'
gs['eras'][5]['sub'] = '불타는 낙양과 동관·낙양 성 안의 서량 철기 — 26~32화'
gs['treasures']['gs_boyeolro']['from'] = '제50화 클리어'
# 오십 화 하극상 문구가 1부 완결 창에 노출되던 것 — 다음 부 예고는 화 데이터가 정한다
for c in gs['chapters']:
    nxt = c.get('next') or {}
    if c.get('finale'):
        c['finale']['nextTitle'] = nxt.get('title', '')
        c['finale']['nextText'] = nxt.get('text', '')

# cast — 10명이 모두 공손강 기병 스프라이트를 복붙하고 있었다. 공손강만 전용, 나머지는 병과 기본.
for cid, c in gs['cast'].items():
    if cid == 'gongsunkang':
        continue
    if c.get('unit') == 'assets/units/v520/gongsunkang.webp':
        c.pop('unit', None)

# 일기토 — 엔진은 적 이름이 정확히 같을 때만 발동한다. 적 명부의 실제 이름으로 맞춘다.
def fix_duels(chapters, stages):
    fixed = 0
    for c in chapters:
        st = stages.get(c.get('stage') or '') or {}
        names = [e['name'] for e in st.get('enemies', [])]
        for d in (c.get('duels') or []):
            foe = d.get('foe')
            if not foe or foe in names:
                continue
            cand = [n for n in names if foe in n]
            if not cand:
                # 이름이 다른 인물(전예·장합 같은 귀순자)은 무대에 같은 이름의 적을 세운다
                cand = []
            if not cand:
                # 가장 가까운 이름(부분 일치 반대 방향)
                cand = [n for n in names if n and n.split(' ')[-1] in foe]
            if not cand:
                continue
            cand.sort(key=len)
            d['foe'] = cand[0]
            for ln in d.get('lines', []):
                if ln.get('who') == foe:
                    ln['who'] = cand[0]
            fixed += 1
    return fixed
print('gongsun duels renamed:', fix_duels(gs['chapters'], gs['stage']))

# 9화 전예 · 18화 장합 — 무대에 인물이 없어 설전이 불발되던 판. 이름 그대로 적 부대로 세운다.
st9 = gs['stage']['gongsun_09']
if not any(e['name'] == '전예' for e in st9['enemies']):
    st9['enemies'].insert(1, {"name": "전예", "cls": "changbyung", "lv": 7, "troops": 168,
                              "holdRange": 1, "portrait": "assets/portraits/v589a/218_r.webp"})
st18 = gs['stage']['gongsun_18']
if not any(e['name'] == '장합' for e in st18['enemies']):
    st18['enemies'].insert(1, {"name": "장합", "cls": "gibi", "lv": 9, "troops": 196,
                               "holdRange": 2, "portrait": "assets/portraits/v579/10_r.webp"})

# 후반(30~50화) 너무 쉬움 — 보스 병력 532~900 → 1,000~1,500, 호위도 함께 올린다
for no in range(30, 51):
    c = gs['chapters'][no - 1]
    st = gs['stage'].get(c.get('stage') or '')
    if not st:
        continue
    scale = 1.0 + (no - 30) * 0.012     # 30화 1.00 → 50화 1.24
    for e in st.get('enemies', []):
        t = int(e.get('troops') or 0)
        if not t:
            continue
        if e.get('boss'):
            e['troops'] = int(round(max(1000, min(1500, t * 1.55 * scale))))
            e['hpMul'] = round(max(1.0, float(e.get('hpMul') or 1.0)), 2)
            e['atkMul'] = round(max(1.05, float(e.get('atkMul') or 1.0)), 2)
        else:
            e['troops'] = int(round(t * 1.12 * scale))
save('story_gongsun.json', gs)

# ══════════════════════════════ 3막 유비전→유장전 ══════════════════════════════
yb = load('story_yubi.json')
yb['tagline'] = '유비전 1~15화 → 길 위의 객사 → 유장전 16~50화. 세 형제의 50화 대장정'
yb['entry']['note'] = '스토리 모드 · 50화 완결 · 1~15화 유비전 → 16화부터 유장전 · 50화 천하통일'
yb['eras'][0]['more'] = rep(yb['eras'][0]['more'], '60화 대장정', '50화 대장정')
ch = yb['chapters']
# 완결 숫자 — 총 60화 잔재, 장 구간 표기
FIX = {
    5: ('제1장 완결 · 5화 / 총 50화', '제1장 1~5화'),
    10: ('제2장 완결 · 10화 / 총 50화', '제2장 6~10화'),
    15: ('제3장 완결 · 15화 / 총 50화', '제3장 11~15화'),
}
for no, (kick, part) in FIX.items():
    f = ch[no - 1]['finale']
    f['kicker'] = kick
    f['partLabel'] = part
# 50화 대단원 '60화 완결' 잔재
for c in ch:
    f = c.get('finale') or {}
    for k in ('kicker', 'partLabel', 'text', 'thanks', 'title'):
        if isinstance(f.get(k), str):
            f[k] = f[k].replace('60화 완결', '50화 완결').replace('총 60화', '총 50화')

# 45·46화 세계관 — 5막에서 공손강이 원소를 멸망시켰다. 원소는 이미 없고, 안량·문추는 거둬진 잔당이다.
c45 = ch[44]; s45 = yb['stage'][c45['stage']]
c46 = ch[45]; s46 = yb['stage'][c46['stage']]
NEW45 = '공손강군 대장 양조'
for e in s45['enemies']:
    if e['name'] == '공손강군 대장 원소':
        e['name'] = NEW45
        e['cls'] = 'changbyung'
        e.pop('skills', None)
        e['skills'] = ["yb_cheolgi"]
c45['objective'] = '업성 문을 열고 양조를 꺾어라 · 18턴'
for key in ('intro', 'outro', 'bossEvent'):
    obj = c45.get(key)
    lines = obj if isinstance(obj, list) else (obj or {}).get('lines', [])
    for ln in lines or []:
        if ln.get('who') == '공손강군 대장 원소':
            ln['who'] = NEW45
        if isinstance(ln.get('text'), str):
            ln['text'] = ln['text'].replace('공손강군 대장 원소', NEW45)
c45['intro'] = [x if not (x.get('text', '').startswith('성문 앞에 원소가')) else
                {'cast': 'zhaoyun', 'side': 'ally', 'text': '성문 앞에 양조가 있습니다. 공손강의 하북 창입니다 — 원소가 죽은 뒤 거둬진 자입니다.'}
                for x in c45['intro']]
for d in c45.get('duels') or []:
    if d.get('foe') == '공손강군 대장 원소':
        d['foe'] = NEW45
        d['kicker'] = d.get('kicker', '').replace('원소', '양조')
        for ln in d.get('lines', []):
            if ln.get('who') == '공손강군 대장 원소':
                ln['who'] = NEW45

# 46화 — 안량·문추는 원소의 잔당. 이름을 5막과 같은 '하북의 창 안량'·'하북의 북 문추'로.
N46 = {'공손강군 대장 안량': '하북의 창 안량', '공손강군 대장 문추': '하북의 북 문추'}
for e in s46['enemies']:
    if e['name'] in N46:
        e['name'] = N46[e['name']]
c46['objective'] = '관도에서 하북의 두 창, 안량과 문추를 꺾어라 · 18턴'
c46['intro'].insert(0, {'cast': 'pangtong', 'side': 'ally',
                        'text': '원소가 죽은 뒤 안량과 문추는 공손강에게 거둬졌습니다. 주인을 잃은 창은 더 무섭습니다.'})
for key in ('intro', 'outro', 'bossEvent'):
    obj = c46.get(key)
    lines = obj if isinstance(obj, list) else (obj or {}).get('lines', [])
    for ln in lines or []:
        if ln.get('who') in N46:
            ln['who'] = N46[ln['who']]
        if isinstance(ln.get('text'), str):
            for a, b in N46.items():
                ln['text'] = ln['text'].replace(a, b)
for d in c46.get('duels') or []:
    if d.get('foe') in N46:
        d['foe'] = N46[d['foe']]
        d['kicker'] = d.get('kicker', '').replace('안량', N46['공손강군 대장 안량']).replace('하북의 창 하북의 창', '하북의 창')
        for ln in d.get('lines', []):
            if ln.get('who') in N46:
                ln['who'] = N46[ln['who']]

# 초반 턴 완화 (턴 패배 방지)
for no, t in {2: 14, 4: 12, 7: 18, 20: 22}.items():
    c = ch[no - 1]
    if int(c.get('turns') or 0) < t:
        c['turns'] = t
        c['objective'] = re.sub(r'·\s*\d+턴', f'· {t}턴', c.get('objective') or '')
        st = yb['stage'].get(c.get('stage') or '')
        if st: st['turns'] = t
# 9화 여포 스파이크 완화
s9 = yb['stage'][ch[8]['stage']]
for e in s9['enemies']:
    if e['name'] == '여포':
        e['troops'] = 380
        e['lv'] = max(1, int(e.get('lv') or 1) - 1)
    elif e['name'] == '장료':
        e['troops'] = 220
# 40~50화 후반 보강 (너무 쉬운 구간)
for no in range(40, 51):
    c = ch[no - 1]
    st = yb['stage'].get(c.get('stage') or '')
    if not st:
        continue
    for e in st.get('enemies', []):
        t = int(e.get('troops') or 0)
        if not t:
            continue
        if e.get('boss'):
            e['troops'] = int(round(max(1000, t * 1.18)))
            e['atkMul'] = round(max(1.06, float(e.get('atkMul') or 1.0)), 2)
        else:
            e['troops'] = int(round(t * 1.10))
save('story_yubi.json', yb)
print('done')
