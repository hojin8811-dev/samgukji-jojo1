import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
def tabs_into_view(p, scr='#dz-scroll', tab='#dz-tabs'):
    p.pg.evaluate("""([scr,tab])=>{const s=document.querySelector(scr), t=document.querySelector(tab);
      if(s&&t) s.scrollTop = t.offsetTop - 60;}""", [scr,tab])
    p.pg.wait_for_timeout(500)
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    F.start_admin(p); F.new_game(p)
    p.tap_sel('#sc-story-dongzhuo', wait=2400, label='4막')
    tabs_into_view(p)
    F.btns(p,'tabs-visible',12); p.shot('dz_tabs_visible')
    # 장수 탭
    p.tap_text('장수', wait=900, sel='#dz-tabs button')
    p.shot('dz_cast')
    txt=p.pg.evaluate("()=>document.querySelector('#dz-cast').innerText")
    print('CAST PANE:', txt[:600].replace('\n',' | '))
    # 장수 한 명 눌러 상세
    r=p.pg.evaluate("()=>{const b=document.querySelector('#dz-cast .sy-sd, #dz-cast button, #dz-cast [data-cast]'); if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,cls:b.className};}")
    print('hero card', r)
    if r: p.tap_xy(r['x'],r['y'],wait=1000,label='hero detail')
    det=p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal'); return m? m.innerText.slice(0,900):null;}")
    print('DETAIL:', (det or '').replace('\n',' | ')[:1200])
    p.shot('dz_hero_detail')
    br.close()
