import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=False)
    p.shot('20_title')
    p.tap_sel('#btn-start', wait=2200, label='새로 시작')
    # 1막 카드
    p.tap_sel('.scbn', wait=2000, label='1막 카드')
    p.shot('20_faction_pick')
    # 유비군 (입문 추천)
    r = p.pg.evaluate("""()=>{const c=[...document.querySelectorAll('.fx-card')].find(e=>/유비군/.test(e.innerText)); if(!c)return null; const r=c.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:c.innerText.slice(0,30)};}""")
    print('faction card', r, flush=True)
    p.tap_xy(r['x'], r['y'], wait=2400, label='유비군')
    p.shot('20_after_faction')
    print('MODAL:', g.modal_text(p)[:800], flush=True)
    print('BTNS:', json.dumps(g.modal_buttons(p), ensure_ascii=False)[:600], flush=True)
    p.geom('after_faction')
    p.report('act1-enter')
    br.close()
