import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = h.new_page(pw)
    p.pg.goto(f'http://127.0.0.1:{g.PORT}/index.html?admin=1&v=280', wait_until='load')
    p.pg.wait_for_timeout(2400)
    for _ in range(3):
        r=p.find_text('건너뛰기', sel='button')
        if not r: break
        p.tap_xy(r['x'],r['y'],wait=600,label='skip')
    p.tap_sel('#btn-start', wait=2200, label='새로 시작')
    r = p.pg.evaluate("""()=>{const e=document.getElementById('sc-story-dongzhuo'); if(!e) return null; e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2, t:e.innerText.slice(0,30)};}""")
    print('card', r, flush=True)
    p.tap_xy(r['x'], r['y'], wait=2600, label='4막 카드')
    p.pg.wait_for_timeout(1200)
    print('after open:', p.pg.evaluate("()=>{const a=[...document.querySelectorAll('.screen.active')].map(e=>e.id); return a;}"), flush=True)
    print('head:', p.pg.evaluate("()=>{const e=document.querySelector('#screen-story .sy-head, #dz-scroll .sy-head, #dz-lobby'); return e?e.innerText.slice(0,200):null;}"), flush=True)
    p.shot('96_after_card')
    print('pins', p.pg.evaluate("()=>[...document.querySelectorAll('.sy-pin')].map(e=>e.dataset.ch).slice(0,60)"), flush=True)
    p.report('dz-open')
    br.close()
