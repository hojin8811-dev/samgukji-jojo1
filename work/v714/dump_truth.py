#!/usr/bin/env python3
"""v7.14 — 계산으로 구한 부대 시작 칸이 게임과 같은지 대조한다(대조용).

SK.StoryYubi.startChapter(화) → 브리핑 창 [⚔️ 출진] → 전장 → SKBattle.debug.battle 덤프.
audit_traps.py 의 ally_slots/enemy_slots/place 계산과 이 덤프의 부대 좌표가 같아야 한다.

  TARGETS='[["yan","yan_04"],["yubi","yubi_01"]]' python3 work/v714/dump_truth.py
"""
import os, sys, json
sys.path.insert(0, '/workspace/work/qa-v712')
import h

HERE = os.path.dirname(os.path.abspath(__file__))
SHOT = os.environ.get('QA_SHOT', '/workspace/work/qa-v714/shots')
os.makedirs(SHOT, exist_ok=True)
h.SHOT = SHOT

BASE = os.environ.get('BASE', 'live')
V = os.environ.get('VQ', '283')
ROOT = os.environ.get('ROOT', os.path.abspath(os.path.join(HERE, '..', '..')))
if BASE == 'local':
    port = int(os.environ.get('PORT', '8821'))
    h.serve(root=ROOT, port=port)
    URL = f'http://127.0.0.1:{port}/index.html?admin=1&v={V}'
else:
    URL = f'https://hojin8811-dev.github.io/samgukji-jojo1/?admin=1&v={V}'

TARGETS = json.loads(os.environ.get('TARGETS', '[["yubi","yubi_04"]]'))
MODID = {'yan': 'Yan', 'yubi': 'Yubi', 'dongzhuo': 'Dongzhuo', 'gongsun': 'Gongsun'}

DUMP = """()=>{const d=window.SKBattle&&SKBattle.debug; const B=d&&d.battle; if(!B) return null;
  return {plan:(B.storyPlanApplied||{}).id||B.planId||null, turn:B.turn, limit:B.turnLimit,
    map:(B.story&&B.story.map)||null,
    traps:(B.objs||[]).filter(o=>o.kind==='trap').map(o=>[o.x,o.y,o.done?1:0]),
    oils:(B.objs||[]).filter(o=>o.kind==='oil').map(o=>[o.x,o.y]),
    units:B.units.filter(u=>u.alive).map(u=>[u.side[0],u.x,u.y,u.name,u.cls])};}"""

out = []
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    for mod, ch in TARGETS:
        br, ctx, p = h.new_page(pw)
        p.pg.goto(URL, wait_until='load')
        p.pg.wait_for_timeout(2800)
        for _ in range(2):
            r = p.find_text('건너뛰기', sel='button')
            if not r:
                break
            p.tap_xy(r['x'], r['y'], wait=500, label='skip')
        print(f'--- {mod}/{ch}', flush=True)
        p.pg.evaluate("(a)=>SK['Story'+a[0]].startChapter(a[1],{noCutin:true})", [MODID[mod], ch])
        p.pg.wait_for_timeout(1800)
        btn = p.find_text('출진', sel='#modal-root button')
        if not btn:
            print('   출진 단추 없음', flush=True); br.close(); continue
        p.tap_xy(btn['x'], btn['y'], wait=2200, label='출진')
        p.pg.wait_for_timeout(1800)
        d = p.pg.evaluate(DUMP)
        if not d:
            print('   전장이 열리지 않음', flush=True); br.close(); continue
        out.append({'mod': mod, 'ch': ch, **d})
        print('   plan', d['plan'], 'traps', d['traps'], flush=True)
        print('   units', d['units'], flush=True)
        p.shot(f'{mod}_{ch}_start')
        br.close()
json.dump(out, open(os.path.join(HERE, 'truth.json'), 'w'), ensure_ascii=False, indent=1)
print('saved truth.json')
