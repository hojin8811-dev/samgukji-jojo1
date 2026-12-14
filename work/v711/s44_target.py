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
    print('TARGET MODAL:', g.modal_text(p)[:900].replace('\n',' | '), flush=True)
    print('BTNS', json.dumps([b['t'][:20] for b in g.modal_buttons(p)], ensure_ascii=False), flush=True)
    p.shot('44_target_modal')
    # 정찰 (1회 무료) 먼저
    if '정찰' in g.modal_text(p):
        for i,b in enumerate(g.modal_buttons(p)):
            if '정찰' in b['t']:
                g.tap_last(p,'정찰', wait=1300); break
        print('AFTER SCOUT:', g.modal_text(p)[:600].replace('\n',' | '), flush=True)
        print('TOAST', p.pg.evaluate("()=>{const t=document.getElementById('toast'); return t&&!t.hidden?t.innerText:''}"), flush=True)
        p.shot('44_scouted')
    p.report('target-modal')
    g.save_state(ctx)
    br.close()
