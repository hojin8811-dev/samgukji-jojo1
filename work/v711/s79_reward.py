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

def loyal(p, name):
    return p.pg.evaluate("""(nm)=>{const raw=localStorage.getItem('samgukji-jojo-v4-save'); const st=JSON.parse(raw);
      const h=(st.heroes||[]).find(x=>x.name===nm); return h? {loyal:h.loyal, treGift:h.treGift, equip:h.equip}:null;}""", name)

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    for _ in range(6): dismiss(p)
    p.tap_sel('#btn-capital', wait=2000, label='내 본성')
    # 관아 열기
    r = p.pg.evaluate("""()=>{const a=[...document.querySelectorAll('#scene-hotspots *')].filter(e=>/관아/.test(e.innerText||'')); if(!a.length) return null; const r=a[0].getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:a[0].innerText};}""")
    print('관아', r, flush=True)
    if r: p.tap_xy(r['x'], r['y'], wait=1200, label='관아')
    print('관아 창:', g.modal_text(p)[:300].replace('\n',' | '), flush=True)
    print('BTNS', json.dumps([b['t'][:26] for b in g.modal_buttons(p)], ensure_ascii=False)[:600], flush=True)
    p.shot('79_gwan')
    tap_prefix(p,'포상', 1200)
    print('포상 창:', g.modal_text(p)[:400].replace('\n',' | '), flush=True)
    p.shot('79_reward')
    print('BTNS', json.dumps([b['t'][:30] for b in g.modal_buttons(p)], ensure_ascii=False)[:500], flush=True)
    print('관우 loyal before', json.dumps(loyal(p,'관우'), ensure_ascii=False), flush=True)
    g.save_state(ctx)
    br.close()
