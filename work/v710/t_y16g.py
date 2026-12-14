import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
def tap_any(p, labels, wait=900):
    for lab in labels:
        r=p.find_text(lab, sel='#modal-root button')
        if r: return p.tap_xy(r['x'],r['y'],wait=wait,label=lab), lab
    return None,None
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    F.start_admin(p); F.new_game(p); F.open_yubi(p)
    F.open_chapter_era(p,'제4장',16)
    r=p.find_text('출진', sel='#modal-root button'); print('출진 btn', r)
    p.tap_xy(r['x'],r['y'],wait=2600,label='출진')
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
            m=p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal');return m?m.innerText.slice(0,20):null;}")
            if m and '목표 달성' in m: break
            if m: F.close_modals(p)
        m=p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal');return m?m.innerText.slice(0,20):null;}")
        if m and '목표 달성' in m: break
    print('cutin up:', m)
    for k in range(8):
        txt=p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal');return m?m.innerText.slice(-60):null;}")
        print(k, repr(txt))
        if txt and '결산' in txt:
            r=p.find_text('결산', sel='#modal-root button'); p.tap_xy(r['x'],r['y'],wait=2500,label='결산'); break
        r=p.find_text('다음', sel='#modal-root button')
        if not r: print('no next'); break
        p.tap_xy(r['x'],r['y'],wait=900,label='다음')
    p.shot('y16_win2')
    win=p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal');return m?m.innerText.slice(0,500):null;}")
    print('WIN:', (win or '').replace('\n',' | ')[:600])
    p.report('y16g')
    br.close()
