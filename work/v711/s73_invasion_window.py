import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    print('FULL:', g.modal_text(p)[:1600].replace('\n',' | '), flush=True)
    print('BTNS', json.dumps(g.modal_buttons(p), ensure_ascii=False)[:800], flush=True)
    p.shot('73_invasion_window')
    g.tap_last(p,'수성전', 2800)
    p.pg.wait_for_timeout(1500)
    print('after 수성전 modals', json.dumps(g.modals(p), ensure_ascii=False)[:600], flush=True)
    print('active', p.pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(e=>e.id)"), flush=True)
    p.shot('73_after_siege_choice')
    g.dump(p,'after-choice')
    p.report('invasion-window')
    g.save_state(ctx)
    br.close()
