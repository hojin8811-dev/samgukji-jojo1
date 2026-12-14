import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    p.tap_sel('#btn-capital', wait=2200, label='내 본성')
    p.tap_text('군사', wait=900, sel='.cmd', label='군사')
    g.tap_last(p,'출진', wait=1500)
    p.pg.wait_for_timeout(500)
    r = p.pg.evaluate("""()=>{const c=[...document.querySelectorAll('.pk-card')][1]; const r=c.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    p.tap_xy(r['x'], r['y'], wait=1200, label='강릉 카드')
    g.tap_last(p,'출진!', wait=1500)
    p.pg.wait_for_timeout(800)
    print('AFTER SORTIE MODALS:', [m['t'] for m in g.modals(p)], flush=True)
    print(g.modal_text(p)[:600].replace('\n',' | '), flush=True)
    p.shot('45_after_sortie')
    g.dump(p,'after-sortie')
    p.report('sortie-go')
    g.save_state(ctx)
    br.close()
