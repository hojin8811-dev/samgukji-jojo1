import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    p.tap_sel('#btn-next-month', wait=1200, label='다음 달')
    g.tap_last(p,'다음 달', wait=1800)
    for i in range(4):
        p.pg.wait_for_timeout(1200)
        ms=[m['t'] for m in g.modals(p)]
        print(f'[{i}] modals={ms}', flush=True)
        print('    txt:', g.modal_text(p)[:700].replace('\n',' | '), flush=True)
        p.shot(f'47_month_{i}')
        if not ms: break
        # 닫기/확인 계열
        if any(k in m for m in ms for k in ('월정산','결산')):
            g.tap_last(p,'확인', 1000) or g.tap_last(p,'닫기',1000) or g.tap_last(p,'계속',1000)
        else:
            break
    g.dump(p,'after-month')
    p.shot('47_after_month')
    p.report('month2')
    g.save_state(ctx)
    br.close()
