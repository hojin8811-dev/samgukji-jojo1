import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    p.tap_sel('#btn-capital', wait=2200, label='내 본성')
    # 남은 창 닫기
    for _ in range(4):
        if not g.modals(p): break
        g.tap_last(p,'닫기',500); p.pg.wait_for_timeout(250)
    p.tap_text('내정', wait=700, sel='#city-tabs .ct-tab', label='내정 탭')
    p.tap_text('군사', wait=900, sel='.cmd', label='군사')
    print('MIL:', g.modal_text(p)[:400].replace('\n',' | '), flush=True)
    p.shot('40_military')
    g.tap_last(p,'출진', wait=1400)
    print('TARGETS:', g.modal_text(p)[:800].replace('\n',' | '), flush=True)
    p.shot('40_targets')
    print('BTNS', json.dumps(g.modal_buttons(p), ensure_ascii=False)[:800], flush=True)
    p.report('sortie-targets')
    g.save_state(ctx)
    br.close()
