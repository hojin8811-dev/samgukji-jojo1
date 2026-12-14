import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    ms=[m['t'] for m in g.modals(p)]
    print('modals', ms, flush=True)
    if ms:
        print('TEXT', g.modal_text(p)[:600].replace('\n',' | '), flush=True)
        g.tap_last(p,'이어하기', 2800)
    p.pg.wait_for_timeout(1500)
    print('active', p.pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(e=>e.id)"), flush=True)
    print('modals2', [m['t'] for m in g.modals(p)], flush=True)
    p.shot('63_siege_resumed')
    g.save_state(ctx)
    br.close()
