import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

def show(p, tag):
    print(f'--- {tag}:', g.modal_text(p)[:500].replace('\n',' | '), flush=True)
    print('    btns:', json.dumps(g.modal_buttons(p), ensure_ascii=False)[:500], flush=True)

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    p.tap_sel('#btn-capital', wait=2200, label='내 본성')
    p.tap_text('시설', wait=900, sel='#city-tabs .ct-tab', label='시설 탭')
    c = p.pg.evaluate("""()=>{const b=[...document.querySelectorAll('button')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>1&&/공터/.test(e.innerText)&&r.top>100&&r.bottom<800;}); if(!b.length)return null; const r=b[0].getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    p.tap_xy(c['x'], c['y'], wait=900, label='공터')
    show(p,'build-list')
    p.tap_text('주점', wait=1200, sel='#modal-root button', label='주점 건설')
    show(p,'after-build')
    print('TOAST:', p.pg.evaluate("()=>{const t=document.getElementById('toast'); return t&&!t.hidden? t.innerText:''}"), flush=True)
    p.shot('33_built_tavern')
    g.dump(p,'after-build')
    # 군사 메뉴
    p.tap_text('군사', wait=900, sel='.cmd', label='군사')
    show(p,'military')
    p.shot('33_military')
    p.tap_text('출진', wait=1000, sel='#modal-root button', label='출진')
    show(p,'sortie-targets')
    p.shot('33_sortie_targets')
    p.report('build-sortie')
    g.save_state(ctx)
    br.close()
