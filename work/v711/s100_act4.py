import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

def close_era(p, eid):
    for _ in range(2):
        vis = p.pg.evaluate("(id)=>{const b=document.getElementById(id); return !!(b && !b.hidden);}", eid)
        if not vis: return
        p.pg.mouse.click(195, 790); p.pg.wait_for_timeout(650)

def tap_ch(p, ch, prefix):
    r = p.pg.evaluate("""([ch])=>{const sels=['.sy-ch-go[data-ch="'+ch+'"]','.sy-ch[data-ch="'+ch+'"]'];
      for(const s of sels){const e=document.querySelector(s); if(e){e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}}
      return null;}""", [ch])
    if not r: print('MISS ch', ch, flush=True); return None
    return p.tap_xy(r['x'], r['y'], wait=1300, label=f'ch {ch}')

def auto_settle(p, tag):
    rs = p.find_text('자동 결산', sel='button')
    if not rs: print(tag,'NO 자동결산', flush=True); return
    p.tap_xy(rs['x'],rs['y'],wait=1000,label='자동 결산(HUD)')
    p.pg.wait_for_timeout(600)
    t=g.modal_text(p)
    if '남은 전투를' in t or '맡길까요' in t:
        g.tap_last(p,'자동 결산', 1500)
    for i in range(80):
        p.pg.wait_for_timeout(1500)
        if g.modals(p): break
    print(tag,'RESULT:', g.modal_text(p)[:200].replace('\n',' | '), flush=True)
    p.shot(f'{"100_"+tag}_result')

def close_result(p):
    for lab in ('돌아가기','대기실','지도로','다음 화','계속','닫기'):
        if lab in g.modal_text(p):
            g.tap_last(p, lab, 1300); return
    g.tap_last(p,'닫기',900)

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
    p.pg.wait_for_timeout(1500); close_era(p,'dz-eracut')
    for ch in (40,41,44,46):
        close_era(p,'dz-eracut')
        if not tap_ch(p, f'dz_{ch}', 'dz'): continue
        for _ in range(8):
            p.pg.wait_for_timeout(500)
            if g.modals(p): break
            close_era(p,'dz-eracut')
        if not g.modals(p): print(ch,'NO BRIEF', flush=True); continue
        if not g.tap_last(p,'출진', 2800): print(ch,'NO 출진', flush=True); continue
        p.pg.wait_for_timeout(1400)
        for _ in range(4):
            s=p.find_text('건너뛰기', sel='button')
            if not s: break
            p.tap_xy(s['x'],s['y'],wait=700,label='skip intro')
        auto_settle(p, f'dz{ch}')
        close_result(p)
        p.pg.wait_for_timeout(1200)
    p.report('act4b')
    br.close()
