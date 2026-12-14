import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

PREF = ('거절','넘긴다','계속','확인','닫기','나중에','지도로','취소','알겠습니다')

def dismiss(p):
    if not g.modals(p): return False
    t=g.modal_text(p)
    for lab in PREF:
        if lab in t:
            g.tap_last(p, lab, 900); p.pg.wait_for_timeout(250); return True
    return False

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    for _ in range(8): dismiss(p)
    for m in range(6):
        btn = p.pg.evaluate("""()=>{for(const id of ['btn-next-month','btn-city-next']){const e=document.getElementById(id); if(e){const r=e.getBoundingClientRect(); if(r.width>1) return {x:r.left+r.width/2,y:r.top+r.height/2,id};}} return null;}""")
        if not btn: print('no btn'); break
        p.tap_xy(btn['x'], btn['y'], wait=1300, label='다음 달')
        p.pg.wait_for_timeout(1000)
        for k in range(6):
            if not g.modals(p): break
            t=g.modal_text(p)
            if any(x in t for x in ('침공','수성','습격','공격해 온')):
                print('INVASION MODAL:', t[:700].replace('\n',' | '), flush=True)
                p.shot(f'71_invasion_{m}')
                g.tap_last(p,'수성전',1500) if '수성전' in t else None
                p.pg.wait_for_timeout(1200)
                p.shot(f'71_invasion_after_{m}')
                print('after:', g.modal_text(p)[:400].replace('\n',' | '), flush=True)
                print('active', p.pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(e=>e.id)"), flush=True)
                g.dump(p,'invasion')
                p.report('invasion')
                g.save_state(ctx)
                br.close(); sys.exit(0)
            if '다음 달' in t and m>=0 and '넘어갈까요' in t:
                g.tap_last(p,'다음 달',1600)
            else:
                dismiss(p)
            p.pg.wait_for_timeout(500)
        p.pg.wait_for_timeout(1200)
        if g.modals(p):
            print(f'[{m}] left:', g.modal_text(p)[:200].replace('\n',' | '), flush=True)
            p.shot(f'71_m{m}')
        g.dump(p,f'm{m}')
    print('NO INVASION in loop', flush=True)
    p.report('months3')
    g.save_state(ctx)
    br.close()
