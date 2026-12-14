import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    F.start_admin(p); F.new_game(p)
    p.tap_sel('#sc-story-dongzhuo', wait=2400, label='4막 동탁전')
    F.btns(p,'dz-lobby', 30); p.shot('dz_lobby'); p.geom('dz-lobby')
    print('tabs', p.pg.evaluate("()=>[...document.querySelectorAll('#screen-dongzhuo .sy-tabs button')].map(b=>b.textContent.trim())"))
    # 장수 탭
    tabs=p.pg.evaluate("()=>[...document.querySelectorAll('#screen-dongzhuo .sy-tabs button')].length")
    for i in range(tabs):
        p.tap_sel('#screen-dongzhuo .sy-tabs button', nth=i, wait=800, label=f'tab{i}')
        st=p.pg.evaluate("""()=>{const sc=document.querySelector('#screen-dongzhuo .sy-scroll, #dz-scroll');
          const tb=document.querySelector('#screen-dongzhuo .sy-tabs'); const hd=document.querySelector('#screen-dongzhuo .sy-head, #screen-dongzhuo header');
          const r=tb?tb.getBoundingClientRect():null; const rh=hd?hd.getBoundingClientRect():null;
          return {tab: r?{top:Math.round(r.top),h:Math.round(r.height)}:null, head: rh?{top:Math.round(rh.top),h:Math.round(rh.height)}:null,
                  scrollTop: sc?Math.round(sc.scrollTop):null, scrollH: sc?Math.round(sc.scrollHeight):null, clientH: sc?Math.round(sc.clientHeight):null};}""")
        print('tab',i,json.dumps(st,ensure_ascii=False))
        p.shot(f'dz_tab{i}')
        # 스크롤해서 탭바가 헤더 뒤로 숨는지
        p.pg.evaluate("""()=>{const sc=document.querySelector('#screen-dongzhuo .sy-scroll, #dz-scroll'); if(sc) sc.scrollTop=sc.scrollHeight;}""")
        p.pg.wait_for_timeout(500)
        st2=p.pg.evaluate("""()=>{const tb=document.querySelector('#screen-dongzhuo .sy-tabs'); const hd=document.querySelector('#screen-dongzhuo .sy-head, #screen-dongzhuo header');
          const r=tb?tb.getBoundingClientRect():null; const rh=hd?hd.getBoundingClientRect():null;
          const e=document.elementFromPoint(195, r? r.top+8 : 0);
          return {tabTop: r?Math.round(r.top):null, headBottom: rh?Math.round(rh.bottom):null,
                  elemAtTab: e? (e.id||e.className.toString().slice(0,40)):null};}""")
        print('  scrolled', json.dumps(st2,ensure_ascii=False))
        p.shot(f'dz_tab{i}_scrolled')
    p.report('dz-lobby')
    br.close()
