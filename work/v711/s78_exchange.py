import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

def dismiss(p):
    for lab in ('넘긴다','계속','확인','닫기','나중에','지도로','취소','거절'):
        if lab in g.modal_text(p):
            g.tap_last(p, lab, 800); return True
    return False

def tap_prefix(p, prefix, wait=900, nth=0):
    r = p.pg.evaluate("""([pf,nth])=>{const a=[...document.querySelectorAll('#modal-root .modal')]; const m=a[a.length-1]; if(!m) return null;
      const bs=[...m.querySelectorAll('button')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>1&&(e.innerText||'').trim().startsWith(pf);});
      const e=bs[nth]; if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:(e.innerText||'').trim().slice(0,40)};}""", [prefix,nth])
    if not r: print('MISS prefix', prefix, flush=True); return None
    return p.tap_xy(r['x'], r['y'], wait=wait, label=f'prefix:{prefix}')

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    for _ in range(6): dismiss(p)
    p.tap_sel('#btn-capital', wait=2000, label='내 본성')
    before = g.state(p)
    print('BEFORE gold/food/aff', before['gold'], before['food'], before['affinity'], flush=True)
    p.tap_text('외교', wait=900, sel='.cmd', label='외교·계략')
    tap_prefix(p,'친화도 외교', 1200)
    tap_prefix(p,'교환 금 1,000', 1200)
    p.pg.wait_for_timeout(300)
    print('TOAST', p.pg.evaluate("()=>{const t=document.getElementById('toast'); return t&&!t.hidden?t.innerText:''}"), flush=True)
    print('MODAL', g.modal_text(p)[:250].replace('\n',' | '), flush=True)
    p.shot('78_exchanged')
    after = g.state(p)
    print('AFTER gold/food/aff', after['gold'], after['food'], after['affinity'], flush=True)
    p.report('exchange')
    g.save_state(ctx)
    br.close()
