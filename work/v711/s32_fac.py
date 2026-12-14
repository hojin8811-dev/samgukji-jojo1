import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

def show(p, tag):
    print(f'--- {tag} modal:', g.modal_text(p)[:500].replace('\n',' | '), flush=True)
    print('    btns:', json.dumps(g.modal_buttons(p), ensure_ascii=False)[:400], flush=True)

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    p.tap_sel('#btn-capital', wait=2200, label='내 본성')
    # 시설 탭
    p.tap_text('시설', wait=900, sel='#city-tabs .ct-tab', label='시설 탭')
    p.shot('32_fac_tab')
    print('FAC TAB:', p.pg.evaluate("()=>{const e=document.querySelector('#city-facility, .city-facility, #fac-list'); return e?e.innerText.slice(0,700):document.body.innerText.slice(0,400);}"), flush=True)
    show(p,'fac')
    # 공터 건설 버튼(보이는 것)
    cands = p.pg.evaluate("""()=>[...document.querySelectorAll('button')].filter(e=>{const r=e.getBoundingClientRect(); const s=getComputedStyle(e); return r.width>1&&r.height>1&&s.display!=='none'&&/공터|건설/.test(e.innerText)&&r.top>0&&r.bottom<900;}).map(e=>{const r=e.getBoundingClientRect(); return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2),t:e.innerText.replace(/\\n/g,'/').slice(0,40)};}).slice(0,8)""")
    print('build cands', json.dumps(cands, ensure_ascii=False), flush=True)
    if cands:
        c=cands[0]; p.tap_xy(c['x'],c['y'],wait=900,label='건설')
        show(p,'build-list')
        p.shot('32_build_list')
    p.report('facility')
    g.save_state(ctx)
    br.close()
