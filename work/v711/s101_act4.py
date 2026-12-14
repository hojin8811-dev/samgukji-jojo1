import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

def close_era(p, eid):
    for _ in range(2):
        vis = p.pg.evaluate("(id)=>{const b=document.getElementById(id); return !!(b && !b.hidden);}", eid)
        if not vis: return
        p.pg.mouse.click(195, 790); p.pg.wait_for_timeout(650)

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = h.new_page(pw)
    for ch in (41,44,46):
        p.pg.goto(f'http://127.0.0.1:{g.PORT}/index.html?admin=1&v=280', wait_until='load')
        p.pg.wait_for_timeout(2300)
        for _ in range(3):
            r=p.find_text('건너뛰기', sel='button')
            if not r: break
            p.tap_xy(r['x'],r['y'],wait=550,label='skip')
        p.tap_sel('#btn-start', wait=2100, label='새로 시작')
        rr = p.pg.evaluate("""()=>{const e=document.getElementById('sc-story-dongzhuo'); e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
        p.tap_xy(rr['x'], rr['y'], wait=2500, label='4막')
        p.pg.wait_for_timeout(1400); close_era(p,'dz-eracut')
        r2 = p.pg.evaluate("""(ch)=>{const sels=['.sy-ch-go[data-ch="'+ch+'"]','.sy-ch[data-ch="'+ch+'"]'];
          for(const s of sels){const e=document.querySelector(s); if(e){e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}} return null;}""", f'dz_{ch}')
        if not r2: print(ch,'MISS ch', flush=True); continue
        p.tap_xy(r2['x'], r2['y'], wait=1300, label=f'ch {ch}')
        for _ in range(8):
            p.pg.wait_for_timeout(500)
            if g.modals(p): break
            close_era(p,'dz-eracut')
        if not g.modals(p): print(ch,'NO BRIEF', flush=True); continue
        print(ch,'BRIEF:', g.modal_text(p)[:100].replace('\n',' | '), flush=True)
        if not g.tap_last(p,'출진', 2800): print(ch,'NO 출진', flush=True); continue
        p.pg.wait_for_timeout(1400)
        for _ in range(4):
            s=p.find_text('건너뛰기', sel='button')
            if not s: break
            p.tap_xy(s['x'],s['y'],wait=650,label='skip intro')
        rs = p.find_text('자동 결산', sel='button')
        if rs:
            p.tap_xy(rs['x'],rs['y'],wait=900,label='자동결산')
            p.pg.wait_for_timeout(600)
            if '맡길까요' in g.modal_text(p): g.tap_last(p,'자동 결산',1400)
        for i in range(80):
            p.pg.wait_for_timeout(1400)
            if g.modals(p): break
        print(ch,'RESULT:', g.modal_text(p)[:260].replace('\n',' | '), flush=True)
        p.shot(f'101_dz{ch}_result')
    p.report('act4c')
    br.close()
