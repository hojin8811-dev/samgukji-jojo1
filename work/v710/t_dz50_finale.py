import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    F.start_admin(p); F.new_game(p)
    p.tap_sel('#sc-story-dongzhuo', wait=2500, label='4막')
    F.open_era(p,'제4부')
    F.open_chapter_brief(p,50)
    r=p.find_text('출진', sel='#modal-root button'); p.tap_xy(r['x'],r['y'],wait=2600,label='출진')
    r=p.find_text('건너뛰기', sel='button')
    if r: p.tap_xy(r['x'],r['y'],wait=1600,label='skip-intro')
    r=p.find_text('자동 결산', sel='button'); p.tap_xy(r['x'],r['y'],wait=1200,label='자동 결산')
    for lab in ('결산','시작','확인'):
        rr=p.find_text(lab, sel='#modal-root button')
        if rr: p.tap_xy(rr['x'],rr['y'],wait=900,label='confirm'); break
    for i in range(40):
        p.pg.wait_for_timeout(1000)
        m=p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal');return m?m.innerText.slice(0,200):null;}")
        if m and ('승리' in m or '패배' in m): break
    for k in range(10):
        txt=p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal');return m?m.innerText.slice(0,400):null;}")
        if txt and '격파' in txt: break
        r=p.find_text('결산', sel='#modal-root button') or p.find_text('다음', sel='#modal-root button')
        if not r: break
        p.tap_xy(r['x'],r['y'],wait=1400,label='next/결산')
    print('WIN:', (txt or '').replace('\n',' | ')[:500])
    p.shot('dz50_win')
    # 완결 버튼
    r=p.find_text('완결', sel='#modal-root button')
    print('완결 btn', r and r['txt'][:20])
    if r:
        p.tap_xy(r['x'],r['y'],wait=2000,label='완결')
        fin=p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal');return m?m.innerText.slice(0,900):null;}")
        print('FINALE:', (fin or '').replace('\n',' | ')[:900])
        p.shot('dz50_finale')
    p.report('dz50f')
    br.close()
