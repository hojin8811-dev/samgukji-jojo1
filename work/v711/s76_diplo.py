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
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    for _ in range(6): dismiss(p)
    p.tap_sel('#btn-capital', wait=2000, label='내 본성')
    g.dump(p,'pre-affinity')
    # 외교·계략
    p.tap_text('외교', wait=900, sel='.cmd', label='외교·계략')
    print('DIPLO:', g.modal_text(p)[:400].replace('\n',' | '), flush=True)
    p.shot('76_diplo')
    g.tap_last(p,'친화도', wait=1200)
    print('AFF:', g.modal_text(p)[:800].replace('\n',' | '), flush=True)
    print('BTNS', json.dumps([b['t'][:24] for b in g.modal_buttons(p)], ensure_ascii=False)[:600], flush=True)
    p.shot('76_affinity')
    p.report('affinity-open')
    g.save_state(ctx)
    br.close()
