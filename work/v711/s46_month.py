import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    p.shot('46_map_after_sortie')
    # 다음 달
    p.tap_sel('#btn-city-next, #btn-next-month', wait=1200, label='다음 달')
    p.pg.wait_for_timeout(1500)
    print('MODALS:', [m['t'] for m in g.modals(p)], flush=True)
    print('TXT:', g.modal_text(p)[:1200].replace('\n',' | '), flush=True)
    p.shot('46_month_report')
    p.report('month')
    g.save_state(ctx)
    br.close()
