import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

def show(p, tag):
    print(f'--- {tag}:', g.modal_text(p)[:300].replace('\n',' | '), flush=True)
    print('    btns:', json.dumps(g.modal_buttons(p), ensure_ascii=False)[:300], flush=True)

def tap_sel_js(p, sel, nth=0, wait=800, label=''):
    r = p.pg.evaluate("""([sel,nth])=>{const a=[...document.querySelectorAll(sel)].filter(e=>{const r=e.getBoundingClientRect(); const s=getComputedStyle(e); return r.width>1&&r.height>1&&s.display!=='none'&&s.visibility!=='hidden';}); const e=a[nth]; if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:(e.innerText||'').trim().slice(0,30)};}""",[sel,nth])
    if not r: print('MISS sel', sel, flush=True); return None
    return p.tap_xy(r['x'], r['y'], wait=wait, label=label or f'{sel}[{nth}] {r["t"]}')

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    p.tap_sel('#btn-capital', wait=2200, label='내 본성')
    tap_sel_js(p,'#city-tabs .ct-tab',1,900,'시설 탭')
    tap_sel_js(p,'button.hs-build, #city-slots button',0,200,'probe')  # may miss
    # 공터 hotspot: click the first visible button containing 공터 in scene
    r = p.pg.evaluate("""()=>{const a=[...document.querySelectorAll('button')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>1&&/공터/.test(e.innerText)&&r.top>100&&r.bottom<840;}); if(!a.length)return null; const r=a[0].getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:a[0].innerText.replace(/\\n/g,'/')};}""")
    print('공터 btn', r, flush=True)
    p.tap_xy(r['x'], r['y'], wait=900, label='공터 열기')
    show(p,'build-list')
    tap_sel_js(p,'#modal-root .build-row.rec',0,1200,'주점 건설')
    show(p,'after-build')
    print('GOLD', g.state(p)['gold'], 'TOAST:', p.pg.evaluate("()=>{const t=document.getElementById('toast'); return t&&!t.hidden? t.innerText:''}"), flush=True)
    p.shot('34_built2')
    p.report('build2')
    g.save_state(ctx)
    br.close()
