import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright
g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = h.new_page(pw)
    p.pg.goto(f'http://127.0.0.1:{g.PORT}/index.html?admin=1&v=280', wait_until='load')
    p.pg.wait_for_timeout(2300)
    for _ in range(3):
        r=p.find_text('건너뛰기', sel='button')
        if not r: break
        p.tap_xy(r['x'],r['y'],wait=550,label='skip')
    p.tap_sel('#btn-start', wait=2100, label='새로 시작')
    rr = p.pg.evaluate("""()=>{const e=document.getElementById('sc-story-yubi'); e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    p.tap_xy(rr['x'], rr['y'], wait=2500, label='3막')
    p.pg.wait_for_timeout(1500)
    print('actives', p.pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(e=>e.id)"), flush=True)
    print('chs', p.pg.evaluate("()=>[...document.querySelectorAll('.sy-ch')].map(e=>e.dataset.ch).slice(0,20)"), flush=True)
    print('pins', p.pg.evaluate("()=>[...document.querySelectorAll('.sy-pin')].map(e=>e.dataset.ch).slice(0,20)"), flush=True)
    br.close()
