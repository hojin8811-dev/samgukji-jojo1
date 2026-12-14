import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

def dismiss(p):
    for lab in ('넘긴다','계속','확인','닫기','나중에','지도로','취소','거절'):
        if lab in g.modal_text(p):
            g.tap_last(p, lab, 800); return True
    return False

def tap_map_btn(p, label, wait=1400):
    r = p.pg.evaluate("""(lab)=>{const a=[...document.querySelectorAll('#screen-map button')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>10&&r.height>10&&(e.innerText||'').includes(lab);});
      const e=a[0]; if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:(e.innerText||'').replace(/\\n/g,'/').slice(0,30)};}""", label)
    if not r: print('MISS map btn', label, flush=True); return None
    return p.tap_xy(r['x'], r['y'], wait=wait, label=label)

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    for _ in range(6): dismiss(p)
    p.shot('80_map')
    for lab, shot in [('연무장','80_arena'),('세력일람','80_factions'),('총도독','80_corps')]:
        hit = tap_map_btn(p, lab)
        if hit is None: continue
        p.shot(shot)
        print(f'--- {lab}:', g.modal_text(p)[:700].replace('\n',' | '), flush=True)
        print('    BTNS', json.dumps([b['t'][:22] for b in g.modal_buttons(p)], ensure_ascii=False)[:500], flush=True)
        for _ in range(3): dismiss(p)
    p.report('map-menus')
    g.save_state(ctx)
    br.close()
