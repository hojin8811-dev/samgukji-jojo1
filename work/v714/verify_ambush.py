#!/usr/bin/env python3
"""v7.14 — 2막 4화 「빈집을 노려라!」 6턴 역매복 복병이 함정 위에 나타나는지 본다.

[자동]으로는 아군이 빨리 이겨 복병이 나오기 전에 판이 끝나므로,
손으로 [턴 종료]만 여섯 번 눌러 6턴 역매복(triggerTurn 6)을 직접 띄운 뒤
복병이 선 칸과 함정 칸을 대조한다.
"""
import os, sys, json
SHOT = '/workspace/work/qa-v714/shots'
os.environ['QA_SHOT'] = SHOT
sys.path.insert(0, '/workspace/work/qa-v712')
import h
h.SHOT = SHOT
URL = 'https://hojin8811-dev.github.io/samgukji-jojo1/?admin=1&v=' + os.environ.get('VQ', '283')

from playwright.sync_api import sync_playwright


def modal(p):
    return p.pg.evaluate("()=>{const ms=[...document.querySelectorAll('#modal-root .modal')]; const m=ms[ms.length-1]; return m?m.innerText:''}")


def tap_btn(p, text, wait=900):
    r = p.pg.evaluate("""(text)=>{const ms=[...document.querySelectorAll('#modal-root .modal')]; const m=ms[ms.length-1]; if(!m) return null;
      const b=[...m.querySelectorAll('button')].filter(e=>(e.innerText||'').includes(text)&&e.getBoundingClientRect().width>1)[0];
      if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""", text)
    if r:
        return p.tap_xy(r['x'], r['y'], wait=wait, label=text)
    return None


STATE = """()=>{const d=window.SKBattle&&SKBattle.debug; const B=d&&d.battle; if(!B) return null;
  return {turn:B.turn, phase:B.phase, over:!!B.over, trapN:B.trapN||0, lastTrap:B.lastTrap||null,
    traps:(B.objs||[]).filter(o=>o.kind==='trap').map(o=>[o.x,o.y,o.done?1:0]),
    amb:B.units.filter(u=>u.alive&&/복병/.test(u.name)).map(u=>[u.side,u.x,u.y,u.name]),
    onTrap:(()=>{const live=new Set((B.objs||[]).filter(o=>o.kind==='trap'&&!o.done).map(o=>o.x+','+o.y));
      return B.units.filter(u=>u.alive&&live.has(u.x+','+u.y)).map(u=>[u.side,u.name,u.x,u.y]);})()};}"""

with sync_playwright() as pw:
    br, ctx, p = h.new_page(pw)
    p.pg.goto(URL, wait_until='load'); p.pg.wait_for_timeout(2800)
    for _ in range(3):
        r = p.find_text('건너뛰기', sel='button')
        if not r:
            break
        p.tap_xy(r['x'], r['y'], wait=600, label='skip')
    p.tap_sel('#btn-start', wait=2600, label='새로 시작')
    for _ in range(2):
        if modal(p) and '시작' in modal(p):
            tap_btn(p, '시작', 2400)
        else:
            break
    c = p.pg.evaluate("""()=>{const e=document.getElementById('sc-story-yan'); if(!e) return null; e.scrollIntoView({block:'center'});
      const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    p.tap_xy(c['x'], c['y'], wait=3000, label='2막 카드')
    p.pg.wait_for_timeout(1500)
    dev = p.pg.evaluate("""()=>{const e=document.getElementById('sy-dev'); if(!e||e.hidden) return null; e.scrollIntoView({block:'center'});
      const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,on:e.classList.contains('on')};}""")
    if dev and not dev['on']:
        p.tap_xy(dev['x'], dev['y'], wait=1300, label='DEV 전체 열기')
    ch = p.pg.evaluate("""()=>{const e=document.querySelector('.sy-ch-go[data-ch="yan_04"]'); if(!e) return null; e.scrollIntoView({block:'center'});
      const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:e.innerText.trim().slice(0,30)}; }""")
    print('CH', ch, flush=True)
    p.tap_xy(ch['x'], ch['y'], wait=2000, label='4화')
    for _ in range(12):
        p.pg.wait_for_timeout(700)
        if modal(p):
            break
    tap_btn(p, '출진', 3000)
    p.pg.wait_for_timeout(1500)
    # 개전 대사(전장 안쪽 말풍선)를 모두 넘긴다 — 대사 중에는 지휘 단추가 잠긴다
    for _ in range(30):
        bub = p.pg.evaluate("""()=>{const t=document.body.innerText||''; return t.indexOf('터치하여 계속')>=0;}""")
        if not bub:
            break
        p.tap_xy(195, 700, wait=520, label='대사 넘기기')
    st = p.pg.evaluate(STATE)
    print('START traps', st['traps'], 'turn', st['turn'], flush=True)
    # 손으로 [턴 종료]만 눌러 6턴 역매복을 띄운다
    for i in range(40):
        # 턴 중 대사가 떠 있으면 먼저 넘긴다
        for _ in range(6):
            if tap_btn(p, '다음', 420) or tap_btn(p, '계속', 420):
                continue
            if p.pg.evaluate("""()=>((document.body.innerText||'').indexOf('터치하여 계속')>=0)"""):
                p.tap_xy(195, 700, wait=420, label='대사')
                continue
            break
        st = p.pg.evaluate(STATE)
        if st['amb']:
            break
        if st['over']:
            break
        et = p.pg.evaluate("""()=>{const e=document.getElementById('btn-end-turn'); if(!e) return null;
          const r=e.getBoundingClientRect(); if(r.width<2) return null;
          return {x:r.left+r.width/2, y:r.top+r.height/2, dis:e.disabled||e.classList.contains('off')};}""")
        if not et:
            print('   턴 종료 단추 없음', flush=True); break
        p.tap_xy(et['x'], et['y'], wait=1600, label=f'턴 종료 {i+1}')
    for _ in range(4):
        if not tap_btn(p, '다음', 500):
            break
    st = p.pg.evaluate(STATE)
    p.shot('v714_ambush_yan04')
    print('AFTER turn', st['turn'], 'over', st['over'], flush=True)
    print('복병', st['amb'], flush=True)
    print('함정', st['traps'], flush=True)
    print('▶ 살아 있는 함정 칸에 선 부대', st['onTrap'] if st['onTrap'] else '없음 (0)', flush=True)
    print('▶ trapN', st['trapN'], 'lastTrap', st['lastTrap'], flush=True)
    p.report('ambush')
    out = {'turn': st['turn'], 'ambush': st['amb'], 'traps': st['traps'], 'on_trap': st['onTrap'],
           'trapN': st['trapN'], 'lastTrap': st['lastTrap'], 'console_errors': p.errs[:8],
           'http_4xx': [f'{s} {u}' for (s, u) in p.reqs if s >= 400][:8]}
    json.dump(out, open('/workspace/work/qa-v714/ambush.json', 'w'), ensure_ascii=False, indent=1)
    br.close()
