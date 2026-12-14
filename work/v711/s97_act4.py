import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

def close_era(p):
    for _ in range(2):
        vis = p.pg.evaluate("()=>{const b=document.getElementById('dz-eracut'); return !!(b && !b.hidden);}")
        if not vis: return
        p.pg.mouse.click(195, 790); p.pg.wait_for_timeout(700)

def tap_pin(p, ch):
    r = p.pg.evaluate("""(ch)=>{const a=[...document.querySelectorAll('.sy-pin')].filter(e=>String(e.dataset.ch||'')===ch);
      const e=a[0]; if(!e) return null; e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""", f'dz_{ch}')
    if not r: print('MISS pin', ch, flush=True); return None
    return p.tap_xy(r['x'], r['y'], wait=1200, label=f'pin {ch}')

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = h.new_page(pw)
    p.pg.goto(f'http://127.0.0.1:{g.PORT}/index.html?admin=1&v=280', wait_until='load')
    p.pg.wait_for_timeout(2400)
    for _ in range(3):
        r=p.find_text('건너뛰기', sel='button')
        if not r: break
        p.tap_xy(r['x'],r['y'],wait=600,label='skip')
    p.tap_sel('#btn-start', wait=2200, label='새로 시작')
    rr = p.pg.evaluate("""()=>{const e=document.getElementById('sc-story-dongzhuo'); e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    p.tap_xy(rr['x'], rr['y'], wait=2600, label='4막 카드')
    p.pg.wait_for_timeout(1500); close_era(p)
    for ch in (40,41,44,46):
        close_era(p)
        tap_pin(p, ch)
        for _ in range(8):
            p.pg.wait_for_timeout(500)
            if g.modals(p): break
            close_era(p)
        if not g.modals(p):
            print(ch, 'NO BRIEF', flush=True); continue
        print(ch, 'BRIEF:', g.modal_text(p)[:130].replace('\n',' | '), flush=True)
        p.shot(f'97_dz{ch}_brief')
        if not g.tap_last(p,'출진', 2800):
            print(ch, 'NO 출진', flush=True); continue
        p.pg.wait_for_timeout(1400)
        for _ in range(4):
            s=p.find_text('건너뛰기', sel='button')
            if not s: break
            p.tap_xy(s['x'],s['y'],wait=700,label='skip intro')
        rs = p.find_text('자동 결산', sel='button')
        if rs: p.tap_xy(rs['x'],rs['y'],wait=1200,label='자동 결산')
        for i in range(70):
            p.pg.wait_for_timeout(1500)
            if g.modals(p): break
        txt = g.modal_text(p)
        print(ch, 'RESULT:', txt[:220].replace('\n',' | '), flush=True)
        p.shot(f'97_dz{ch}_result')
        for lab in ('돌아가기','대기실','지도로','계속','닫기'):
            if lab in g.modal_text(p):
                g.tap_last(p, lab, 1200); break
        p.pg.wait_for_timeout(1000)
    p.report('act4')
    br.close()
