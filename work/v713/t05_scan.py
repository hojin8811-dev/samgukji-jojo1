#!/usr/bin/env python3
"""v7.13 — 후보 화의 함정 좌표와 부대 시작 좌표만 훑는다(플레이 없음).

함정이 부대 시작 칸과 겹치지 않고, 양쪽 부대 사이에 놓인 화를 고르기 위한 사전 조사.
"""
import os, sys, json
SHOT = os.environ.get('QA_SHOT', '/workspace/work/qa-v713/shots')
os.environ['QA_SHOT'] = SHOT
sys.path.insert(0, '/workspace/work/qa-v712')
import h
h.SHOT = SHOT
h.ROOT = '/workspace/work/jojo-v712'
PORT = int(os.environ.get('PORT', '8813'))
h.serve(port=PORT)
URL = f'http://127.0.0.1:{PORT}/index.html?admin=1&v=282'

STAGES = json.loads(os.environ.get('STAGES', '[["sc-story-yan","yan_01"],["sc-story-yan","yan_02"],["sc-story-yan","yan_03"]]'))

from playwright.sync_api import sync_playwright

DUMP = """()=>{const d=window.SKBattle&&SKBattle.debug; const B=d&&d.battle; if(!B) return null;
  return {limit:B.turnLimit, traps:(B.objs||[]).filter(o=>o.kind==='trap').map(o=>[o.x,o.y]),
    oil:(B.objs||[]).filter(o=>o.kind==='oil').map(o=>[o.x,o.y]),
    units:B.units.filter(u=>u.alive).map(u=>[u.side[0],u.x,u.y,u.name])};}"""


def modal(p):
    return p.pg.evaluate("()=>{const ms=[...document.querySelectorAll('#modal-root .modal')]; const m=ms[ms.length-1]; return m? m.innerText : ''}")


def tap_btn(p, text, wait=1200):
    r = p.pg.evaluate("""(text)=>{const ms=[...document.querySelectorAll('#modal-root .modal')]; const m=ms[ms.length-1]; if(!m) return null;
      const b=[...m.querySelectorAll('button')].filter(e=>(e.innerText||'').includes(text)&&e.getBoundingClientRect().width>1);
      const e=b[0]; if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""", text)
    if r:
        return p.tap_xy(r['x'], r['y'], wait=wait, label=text)
    return None


with sync_playwright() as pw:
    for card, ch in STAGES:
        br, ctx, p = h.new_page(pw)
        p.pg.goto(URL, wait_until='load')
        p.pg.wait_for_timeout(2600)
        for _ in range(3):
            r = p.find_text('건너뛰기', sel='button')
            if not r:
                break
            p.tap_xy(r['x'], r['y'], wait=600, label='skip')
        p.tap_sel('#btn-start', wait=2400, label='새로 시작')
        for _ in range(3):
            m = modal(p)
            if m and '시작' in m:
                tap_btn(p, '시작', 2200)
            else:
                break
        c = p.pg.evaluate("""(id)=>{const e=document.getElementById(id); if(!e) return null; e.scrollIntoView({block:'center'});
          const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""", card)
        if not c:
            print('MISS card', card, flush=True); br.close(); continue
        p.tap_xy(c['x'], c['y'], wait=2800, label=card)
        p.pg.wait_for_timeout(1400)
        for _ in range(3):
            if not modal(p):
                break
            tap_btn(p, '닫기', 700) or tap_btn(p, '확인', 700)
        e = p.pg.evaluate("""(id)=>{const el=document.querySelector('.sy-ch-go[data-ch="'+id+'"]')||document.querySelector('[data-ch="'+id+'"]');
          if(!el) return null; el.scrollIntoView({block:'center'}); const r=el.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""", ch)
        if not e:
            print('MISS ch', ch, flush=True); br.close(); continue
        p.tap_xy(e['x'], e['y'], wait=1600, label=ch)
        for _ in range(8):
            p.pg.wait_for_timeout(600)
            if modal(p):
                break
            p.pg.mouse.click(195, 780); p.pg.wait_for_timeout(450)
        tap_btn(p, '출진', 2600)
        p.pg.wait_for_timeout(1200)
        for _ in range(5):
            s = p.find_text('건너뛰기', sel='button')
            if not s:
                break
            p.tap_xy(s['x'], s['y'], wait=700, label='skip intro')
        p.pg.wait_for_timeout(1000)
        d = p.pg.evaluate(DUMP)
        print('STAGE', ch, json.dumps(d, ensure_ascii=False), flush=True)
        br.close()
