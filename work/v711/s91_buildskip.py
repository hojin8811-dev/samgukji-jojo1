import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

def dismiss(p):
    t=g.modal_text(p)
    if not t: return False
    if '특전 영웅' in t:
        g.tap_last(p,'모두 제외',700); g.tap_last(p,'참전 확정',1200); return True
    for lab in ('넘긴다','계속','확인','닫기','나중에','지도로','취소','거절'):
        if lab in t:
            g.tap_last(p, lab, 800); return True
    return False

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True, url_extra='')
    p.pg.goto(f'http://127.0.0.1:{g.PORT}/index.html?admin=1&v=280', wait_until='load')
    p.pg.wait_for_timeout(2400)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    for _ in range(8): dismiss(p)
    p.tap_sel('#btn-capital', wait=2000, label='내 본성')
    for _ in range(3): dismiss(p)
    p.tap_text('시설', wait=900, sel='#city-tabs .ct-tab', label='시설 탭')
    r = p.pg.evaluate("""()=>{const a=[...document.querySelectorAll('button')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>1&&/공터/.test(e.innerText)&&r.top>100&&r.bottom<840;}); if(!a.length) return null; const r=a[0].getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    print('공터', r, flush=True)
    p.tap_xy(r['x'], r['y'], wait=1000, label='공터')
    print('LIST:', g.modal_text(p)[:150].replace('\n',' | '), flush=True)
    p.shot('91_build_list')
    skip = p.pg.evaluate("""()=>{const e=document.getElementById('br-skip'); if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2, checked:e.checked};}""")
    print('SKIP', skip, flush=True)
    gold0 = g.state(p)['gold']
    if skip:
        p.tap_xy(skip['x'], skip['y'], wait=500, label='확인없이 짓기 ON')
        # 주점(첫 추천) 바로 짓기
        row = p.pg.evaluate("""()=>{const e=document.querySelector('#modal-root .build-row.rec'); const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:e.innerText.slice(0,12)};}""")
        p.tap_xy(row['x'], row['y'], wait=1400, label='주점 바로 짓기')
        print('after:', g.modal_text(p)[:200].replace('\n',' | '), flush=True)
        print('MODALS', [m['t'][:20] for m in g.modals(p)], flush=True)
        gold1 = g.state(p)['gold']
        print('gold', gold0, '->', gold1, flush=True)
        print('TOAST', p.pg.evaluate("()=>{const t=document.getElementById('toast'); return t&&!t.hidden?t.innerText:''}"), flush=True)
        p.shot('91_build_skip_result')
    p.report('buildskip')
    g.save_state(ctx)
    br.close()
