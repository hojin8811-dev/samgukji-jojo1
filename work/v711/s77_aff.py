import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

def dismiss(p):
    for lab in ('넘긴다','계속','확인','닫기','나중에','지도로','취소','거절'):
        if lab in g.modal_text(p):
            g.tap_last(p, lab, 800); return True
    return False

def tap_prefix(p, prefix, wait=900):
    r = p.pg.evaluate("""([pf])=>{const a=[...document.querySelectorAll('#modal-root .modal')]; const m=a[a.length-1]; if(!m) return null;
      const bs=[...m.querySelectorAll('button')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>1&&(e.innerText||'').trim().startsWith(pf);});
      const e=bs[0]; if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:(e.innerText||'').trim().slice(0,40)};}""", [prefix])
    if not r: print('MISS prefix', prefix, flush=True); return None
    return p.tap_xy(r['x'], r['y'], wait=wait, label=f'prefix:{prefix}')

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    for _ in range(6): dismiss(p)
    p.tap_sel('#btn-capital', wait=2000, label='내 본성')
    p.tap_text('외교', wait=900, sel='.cmd', label='외교·계략')
    tap_prefix(p,'친화도 외교', 1200)
    print('AFF WIN:', g.modal_text(p)[:700].replace('\n',' | '), flush=True)
    p.shot('77_aff_window')
    print('BTNS', json.dumps([b['t'][:30] for b in g.modal_buttons(p)], ensure_ascii=False)[:500], flush=True)
    # 유표군 선택
    tap_prefix(p,'표', 1200)
    print('FACTION:', g.modal_text(p)[:900].replace('\n',' | '), flush=True)
    print('BTNS', json.dumps([b['t'][:30] for b in g.modal_buttons(p)], ensure_ascii=False)[:600], flush=True)
    p.shot('77_aff_faction')
    g.dump(p,'pre-exchange')
    br.close()
