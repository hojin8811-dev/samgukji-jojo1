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
    p.tap_sel('#btn-start', wait=2000, label='새로 시작')
    r=p.pg.evaluate("""()=>{const b=[...document.querySelectorAll('.scbn')].find(e=>/1막/.test(e.innerText));
      if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    print('1막카드', r)
    p.tap_xy(r['x'],r['y'],wait=2400,label='1막 카드')
    p.tap_sel('.fx-card.reco', wait=2800, label='유비군')
    p.pg.wait_for_timeout(1500)
    print('active:', p.pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(e=>e.id)"))
    F.btns(p,'city',26)
    p.shot('a1_city')
    p.geom('city')
    # 개전 연출/튜토리얼 닫기
    for t in ('건너뛰기','닫기','확인','시작'):
        r=p.find_text(t, sel='button')
        if r: p.tap_xy(r['x'],r['y'],wait=900,label='close '+t)
    F.btns(p,'city2',26)
    p.shot('a1_city2')
    p.report('act1-city')
    br.close()
