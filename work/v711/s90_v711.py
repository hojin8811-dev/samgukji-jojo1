import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

def dismiss(p):
    for lab in ('넘긴다','계속','확인','닫기','나중에','지도로','취소','거절'):
        if lab in g.modal_text(p):
            g.tap_last(p, lab, 800); return True
    return False

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.pg.goto(f'http://127.0.0.1:{g.PORT}/index.html?admin=1&v=280', wait_until='load')
    p.pg.wait_for_timeout(2600)
    print('title ver', p.pg.evaluate("()=>{const e=document.getElementById('title-ver'); return e?e.innerText:null;}"), flush=True)
    print('console errs', p.errs[:5], flush=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    for _ in range(8): dismiss(p)
    print('active', p.pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(e=>e.id)"), flush=True)
    p.shot('90_v711_boot')
    # 시설 → 공터 목록: [확인 없이 바로 짓기] 토글 확인
    p.tap_sel('#btn-capital', wait=2000, label='내 본성')
    p.tap_text('시설', wait=900, sel='#city-tabs .ct-tab', label='시설 탭')
    r = p.pg.evaluate("""()=>{const a=[...document.querySelectorAll('button')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>1&&/공터/.test(e.innerText)&&r.top>100&&r.bottom<840;}); if(!a.length) return null; const r=a[0].getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    if r:
        p.tap_xy(r['x'], r['y'], wait=1000, label='공터')
        print('BUILD LIST:', g.modal_text(p)[:300].replace('\n',' | '), flush=True)
        skip = p.pg.evaluate("""()=>{const e=document.getElementById('br-skip'); if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2, checked:e.checked};}""")
        print('SKIP TOGGLE', skip, flush=True)
        p.shot('90_build_skip')
    p.report('v711')
    g.save_state(ctx)
    br.close()
