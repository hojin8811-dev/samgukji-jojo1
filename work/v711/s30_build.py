import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    p.tap_sel('#btn-capital', wait=2200, label='내 본성')
    p.shot('30_city_before')
    # 1) 조언대로 징병
    p.tap_sel('#btn-dom-advice', wait=900, label='내정 실행')
    p.tap_text('조언대로 진행', wait=1200, sel='button', label='조언대로 징병')
    p.shot('30_recruit')
    print('TOAST:', p.pg.evaluate("()=>{const t=document.getElementById('toast'); return t&&!t.hidden? t.innerText:''}"), flush=True)
    print('MODAL after recruit:', g.modal_text(p)[:300], flush=True)
    g.dump(p,'after-recruit')
    # 2) 시설: 공터 건설
    if g.modal_text(p): 
        p.tap_text('닫기', wait=600, sel='button', label='닫기')
    r = p.pg.evaluate("""()=>{const b=[...document.querySelectorAll('#city-slots button')].find(e=>/공터/.test(e.innerText)); if(!b)return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:b.innerText.replace('\\n','/')};}""")
    print('slot + btn', r, flush=True)
    if r: p.tap_xy(r['x'], r['y'], wait=900, label='공터 건설')
    p.shot('30_build_modal')
    print('BUILD MODAL:', g.modal_text(p)[:900], flush=True)
    print('BTNS', json.dumps(g.modal_buttons(p), ensure_ascii=False)[:900], flush=True)
    p.report('recruit-build')
    g.save_state(ctx)
    br.close()
