import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

def dismiss(p):
    t=g.modal_text(p)
    if not t: return False
    if '특전 영웅' in t:
        g.tap_last(p,'모두 제외',700); g.tap_last(p,'참전 확정',1100); return True
    for lab in ('넘긴다','계속','확인','닫기','나중에','지도로','취소','거절'):
        if lab in t:
            g.tap_last(p, lab, 700); return True
    return False

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.pg.goto(f'http://127.0.0.1:{g.PORT}/index.html?admin=1&v=280', wait_until='load')
    p.pg.wait_for_timeout(2400)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    for _ in range(8): dismiss(p)
    p.tap_sel('#btn-capital', wait=2000, label='내 본성')
    for _ in range(3): dismiss(p)
    p.tap_text('군사', wait=900, sel='.cmd', label='군사')
    g.tap_last(p,'출진', wait=1500)
    p.pg.wait_for_timeout(600)
    cards = p.pg.evaluate("""()=>[...document.querySelectorAll('.pk-card')].map(e=>{const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:e.innerText.replace(/\\n/g,' ').slice(0,40)};})""")
    print('CARDS', json.dumps(cards, ensure_ascii=False), flush=True)
    if cards:
        p.tap_xy(cards[0]['x'], cards[0]['y'], wait=1500, label='대상 카드')
        p.pg.wait_for_timeout(700)
        risk = p.pg.evaluate("""()=>{const e=document.querySelector('.deploy-risk'); return e?e.innerText:null;}""")
        print('RISK PANEL:', (risk or '').replace('\n',' | ')[:700], flush=True)
        p.shot('92_deploy_risk')
    p.report('deploy')
    g.save_state(ctx)
    br.close()
