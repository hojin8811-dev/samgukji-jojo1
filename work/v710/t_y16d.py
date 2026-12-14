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
    # 턴 종료를 한 번씩만, 충분히 기다리며
    for i in range(12):
        st=F.bstate(p)
        print('# before',st['turn'],st['phase'],st['over'], flush=True)
        if st['over']: break
        F.close_modals(p)
        p.tap_sel('#btn-end-turn', wait=600, label='end')
        for s in range(20):
            p.pg.wait_for_timeout(1000)
            st=F.bstate(p)
            if st['over'] or st['turn']>i+1 or st['phase']=='ally': break
        print('#  after',st['turn'],st['phase'],st['over'],'waited',s+1,'s', flush=True)
        if st['over']: break
    print('MODAL:', (p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal');return m?m.innerText.slice(0,200):null;}") or '').replace('\n',' | '))
    p.shot('y16d')
    p.report('y16d')
    br.close()
