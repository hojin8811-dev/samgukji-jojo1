import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    p.pg.goto(f'http://127.0.0.1:{h.PORT}/index.html', wait_until='load')
    p.pg.wait_for_timeout(2400)
    for _ in range(2):
        r=p.find_text('건너뛰기', sel='button')
        if r: p.tap_xy(r['x'],r['y'],wait=600,label='skip-open')
    p.shot('a1_title')
    p.tap_sel('#btn-start', wait=2000, label='새로 시작')
    F.btns(p,'scenario',12)
    p.shot('a1_scenario')
    # 1막 시작
    r=p.pg.evaluate("()=>{const b=document.getElementById('scbn')||document.querySelector('.scbn'); const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:b.innerText.slice(0,20)};}")
    p.tap_xy(r['x'],r['y'],wait=2600,label='1막 카드')
    F.btns(p,'after-card',16)
    p.shot('a1_after_card')
    p.report('act1-open')
    br.close()
