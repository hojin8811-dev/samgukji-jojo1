import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    F.start_admin(p); F.new_game(p); F.open_yubi(p)
    F.open_chapter_era(p,'제4장',16)
    r=p.find_text('출진', sel='#modal-root button'); p.tap_xy(r['x'],r['y'],wait=2600,label='출진')
    r=p.find_text('건너뛰기', sel='button')
    if r: p.tap_xy(r['x'],r['y'],wait=1600,label='skip-intro')
    for i in range(12):
        st=F.bstate(p)
        if st['over']: break
        F.close_modals(p)
        p.tap_sel('#btn-end-turn', wait=500, label='end')
        for s in range(16):
            p.pg.wait_for_timeout(1000)
            st=F.bstate(p)
            if st['over'] or st['turn']>i+1: break
            m=p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal');return m?m.innerText.slice(0,40):null;}")
            if m and '목표 달성' in m: break
            if m: F.close_modals(p)
        m=p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal');return m?m.innerText.slice(0,40):null;}")
        if m and '목표 달성' in m: break
    p.shot('y16_cutin')
    # 결산 ▸
    r=p.find_text('결산', sel='#modal-root button')
    print('결산 btn', r)
    if r: p.tap_xy(r['x'],r['y'],wait=2500,label='결산')
    p.shot('y16_win')
    win=p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal');return m?m.innerText.slice(0,600):null;}")
    print('WIN:', (win or '').replace('\n',' | ')[:700])
    p.report('y16f')
    br.close()
