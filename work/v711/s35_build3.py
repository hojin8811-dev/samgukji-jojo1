import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    p.tap_sel('#btn-capital', wait=2200, label='내 본성')
    p.tap_text('시설', wait=900, sel='#city-tabs .ct-tab', label='시설 탭')
    r = p.pg.evaluate("""()=>{const a=[...document.querySelectorAll('button')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>1&&/공터/.test(e.innerText)&&r.top>100&&r.bottom<840;}); const r=a[0].getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    p.tap_xy(r['x'], r['y'], wait=900, label='공터')
    # 주점 row 클릭
    rr = p.pg.evaluate("""()=>{const e=document.querySelector('#modal-root .build-row.rec'); const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2, rect:[r.left,r.top,r.width,r.height]};}""")
    print('row rect', rr, flush=True)
    p.tap_xy(rr['x'], rr['y'], wait=1200, label='주점 row')
    print('MODALS:', json.dumps(g.modals(p), ensure_ascii=False)[:1200], flush=True)
    p.shot('35_after_row')
    p.report('build3')
    br.close()
