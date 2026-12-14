import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.shot('23_title_resume')
    print('title buttons', json.dumps(p.pg.evaluate("""()=>[...document.querySelectorAll('#screen-title button')].filter(e=>e.getBoundingClientRect().width>1).map(e=>({id:e.id,t:(e.innerText||'').trim().slice(0,20),h:!e.hidden}))"""), ensure_ascii=False), flush=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    p.shot('23_map')
    p.geom('map')
    g.dump(p,'map')
    p.report('resume-map')
    g.save_state(ctx)
    br.close()
