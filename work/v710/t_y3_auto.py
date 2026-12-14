import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    F.start_admin(p); F.new_game(p); F.open_yubi(p)
    F.open_chapter_brief(p,3)
    r=p.find_text('출진', sel='#modal-root button'); p.tap_xy(r['x'],r['y'],wait=2600,label='출진')
    r=p.find_text('건너뛰기', sel='button')
    if r: p.tap_xy(r['x'],r['y'],wait=1600,label='skip-intro')
    r=p.find_text('자동 결산', sel='button'); p.tap_xy(r['x'],r['y'],wait=1200,label='자동 결산')
    for lab in ('결산','시작','확인'):
        rr=p.find_text(lab, sel='#modal-root button')
        if rr: p.tap_xy(rr['x'],rr['y'],wait=900,label='confirm '+lab); break
    for i in range(40):
        p.pg.wait_for_timeout(1000)
        m=p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal');return m?m.innerText.slice(0,200):null;}")
        if m and ('승리' in m or '패배' in m): break
    print('RESULT:', (m or '').replace('\n',' | ')[:300])
    p.shot('y3_auto_result')
    # 다음 ▸ 넘겨서 결산 창
    for k in range(6):
        r=p.find_text('다음', sel='#modal-root button')
        if not r: break
        p.tap_xy(r['x'],r['y'],wait=900,label='다음')
    win=p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal');return m?m.innerText.slice(0,600):null;}")
    print('WIN:', (win or '').replace('\n',' | ')[:600])
    p.shot('y3_auto_win')
    p.report('y3auto')
    br.close()
