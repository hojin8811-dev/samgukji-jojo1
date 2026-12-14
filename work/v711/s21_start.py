import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=False)
    p.tap_sel('#btn-start', wait=2200, label='새로 시작')
    p.tap_sel('.scbn', wait=2000, label='1막 카드')
    r = p.pg.evaluate("""()=>{const c=[...document.querySelectorAll('.fx-card')].find(e=>/유비군/.test(e.innerText)); const r=c.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    p.tap_xy(r['x'], r['y'], wait=2400, label='유비군')
    p.tap_text('이 세력으로 시작', wait=3000, sel='button', label='이 세력으로 시작')
    p.shot('21_after_start')
    print('MODAL:', g.modal_text(p)[:900], flush=True)
    print('BTNS:', json.dumps(g.modal_buttons(p), ensure_ascii=False)[:600], flush=True)
    p.geom('after_start')
    print('env:', p.pg.evaluate("()=>{const a=[...document.querySelectorAll('.screen')].filter(e=>e.classList.contains('active')).map(e=>e.id); return a;}"), flush=True)
    g.dump(p, 'start')
    g.save_state(ctx)
    p.report('act1-start')
    br.close()
