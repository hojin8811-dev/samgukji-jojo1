import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

def dismiss(p):
    if not g.modals(p): return False
    for lab in ('넘긴다','계속','확인','닫기','알겠습니다','나중에','지도로','취소'):
        if lab in g.modal_text(p):
            g.tap_last(p, lab, 900); p.pg.wait_for_timeout(300); return True
    return False

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    for _ in range(8): dismiss(p)
    for m in range(4):
        btn = p.pg.evaluate("""()=>{for(const id of ['btn-next-month','btn-city-next']){const e=document.getElementById(id); if(e){const r=e.getBoundingClientRect(); if(r.width>1) return {x:r.left+r.width/2,y:r.top+r.height/2,id};}} return null;}""")
        if not btn: print('no btn'); break
        p.tap_xy(btn['x'], btn['y'], wait=1300, label='다음 달')
        p.pg.wait_for_timeout(900)
        if g.modals(p):
            t=g.modal_text(p)
            print(f'[{m}] pre:', t[:160].replace('\n',' | '), flush=True)
            if '다음 달' in t:
                g.tap_last(p,'다음 달',1600)
            else:
                dismiss(p)
        p.pg.wait_for_timeout(1600)
        ms=[x['t'] for x in g.modals(p)]
        print(f'[{m}] modals:', ms, flush=True)
        if ms:
            print('   ', g.modal_text(p)[:500].replace('\n',' | '), flush=True)
            p.shot(f'70_month_{m}')
            if any('침공' in x or '수성' in x or '습격' in x for x in ms):
                print('INVASION!', flush=True); break
            for _ in range(6): dismiss(p)
        g.dump(p, f'm{m}')
    p.report('months2')
    g.save_state(ctx)
    br.close()
