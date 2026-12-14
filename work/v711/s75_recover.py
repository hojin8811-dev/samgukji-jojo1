import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    p.pg.wait_for_timeout(1200)
    print('MODAL:', g.modal_text(p)[:700].replace('\n',' | '), flush=True)
    print('BTNS', json.dumps([b['t'][:20] for b in g.modal_buttons(p)], ensure_ascii=False), flush=True)
    p.shot('75_recover_modal')
    g.dump(p,'before-recover')
    g.tap_last(p,'병력만 회수', 2400)
    p.pg.wait_for_timeout(1500)
    print('after modals:', json.dumps(g.modals(p), ensure_ascii=False)[:500], flush=True)
    print('active', p.pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(e=>e.id)"), flush=True)
    print('TOAST', p.pg.evaluate("()=>{const t=document.getElementById('toast'); return t&&!t.hidden?t.innerText:''}"), flush=True)
    p.shot('75_after_recover')
    g.dump(p,'after-recover')
    p.report('recover')
    g.save_state(ctx)
    br.close()
