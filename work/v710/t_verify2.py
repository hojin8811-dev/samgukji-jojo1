import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    F.start_admin(p); F.new_game(p)
    p.tap_sel('#sc-story-dongzhuo', wait=2500, label='4막')
    # 탭 스티키: 탭을 화면에 올린 뒤 아래로 스크롤
    p.pg.evaluate("()=>{const s=document.querySelector('#dz-scroll'), t=document.querySelector('#dz-tabs'); if(s&&t) s.scrollTop=t.offsetTop-70;}")
    p.pg.wait_for_timeout(600)
    before=p.pg.evaluate("()=>{const r=document.querySelector('#dz-tabs').getBoundingClientRect(); return Math.round(r.top);}")
    p.pg.evaluate("()=>{const s=document.querySelector('#dz-scroll'); s.scrollTop = s.scrollTop + 900;}")
    p.pg.wait_for_timeout(600)
    after=p.pg.evaluate("""()=>{const r=document.querySelector('#dz-tabs').getBoundingClientRect();
      const e=document.elementFromPoint(195, r.top+14);
      return {top:Math.round(r.top), hit: e?(e.id||e.className.toString().slice(0,24)):null};}""")
    print('tabs top before/after scroll:', before, after)
    p.shot('verify_tabs_sticky')
    # 탭 전환 실제로 눌리는지
    p.tap_text('장수', wait=700, sel='#dz-tabs button')
    print('cast pane head:', (p.pg.evaluate("()=>{const e=document.querySelector('#dz-cast');return e?e.innerText.slice(0,40):null;}") or '').replace('\n',' '))
    p.shot('verify_tabs_cast')
    p.report('verify2')
    br.close()
