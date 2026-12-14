import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

def close_all(p, n=5):
    for _ in range(n):
        if not g.modals(p): return
        t=g.modal_text(p)
        for lab in ('계속','확인','닫기','알겠습니다','나중에','지도로','전투 시작'):
            if lab in t:
                g.tap_last(p, lab, 900); break
        else:
            g.tap_last(p,'닫기',700)
        p.pg.wait_for_timeout(300)

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    close_all(p)
    for m in range(3):
        # 다음 달 (지도 또는 성 화면 버튼)
        btn = p.pg.evaluate("""()=>{for(const id of ['btn-next-month','btn-city-next']){const e=document.getElementById(id); if(e){const r=e.getBoundingClientRect(); if(r.width>1) return {x:r.left+r.width/2,y:r.top+r.height/2,id};}} return null;}""")
        if not btn: print('no next-month btn'); break
        p.tap_xy(btn['x'], btn['y'], wait=1200, label='다음 달 '+btn['id'])
        p.pg.wait_for_timeout(900)
        if g.modals(p):
            print(f'[{m}] modal1:', g.modal_text(p)[:120].replace('\n',' | '), flush=True)
            g.tap_last(p,'넘어가', 1500) or g.tap_last(p,'다음 달', 1500) or g.tap_last(p,'계속',1500)
        p.pg.wait_for_timeout(1500)
        ms=[m2['t'] for m2 in g.modals(p)]
        print(f'[{m}] after month modals:', ms, flush=True)
        if ms:
            print('   ', g.modal_text(p)[:400].replace('\n',' | '), flush=True)
        p.shot(f'69_month_{m}')
        g.dump(p, f'month{m}')
        # 침공/사건 창이면 멈춘다
        if any(k in x for x in ms for k in ('침공','수성','습격','공격해')):
            print('INVASION-LIKE', ms, flush=True); break
        close_all(p)
    p.report('months')
    g.save_state(ctx)
    br.close()
