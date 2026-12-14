#!/usr/bin/env python3
"""핀·상인 클릭이 실제로 무엇을 때리는지 elementFromPoint 로 확인."""
import sys
sys.path.insert(0, '/workspace')
import v701_harness as H
from playwright.sync_api import sync_playwright

H.serve()
with sync_playwright() as pw:
    br, ctx, pg = H.new_page(pw, '/workspace/samgukji_v663/preview/v709')
    pg.goto(f'http://127.0.0.1:{H.PORT}/index.html?admin=1', wait_until='load')
    pg.wait_for_timeout(2400)
    if H.find_by_text(pg, '건너뛰기'): H.tap_text(pg, '건너뛰기', wait=800)
    H.tap_text(pg, '새로 시작', wait=1800, sel='button,.tt-main')
    pg.wait_for_timeout(400)
    if H.find_by_text(pg, '건너뛰기'): H.tap_text(pg, '건너뛰기', wait=900)
    pg.evaluate("()=>{const b=document.querySelector('#sc-story-dongzhuo'); if(b) b.scrollIntoView({block:'center'});}")
    pg.wait_for_timeout(300)
    H.tap_sel(pg, '#sc-story-dongzhuo', wait=2400, label='4막')
    pg.wait_for_selector('#dz-pins .sy-pin', timeout=15000)
    pg.wait_for_timeout(600)
    H.tap_sel(pg, '#dz-era .sy-era-chip', nth=2, wait=900, label='3부 칩')
    pg.wait_for_timeout(600)
    info = pg.evaluate("""()=>{
      const pin=document.querySelector('#dz-pins .sy-pin[data-ch="dz_28"]');
      if(!pin) return {err:'no pin'};
      const r=pin.getBoundingClientRect();
      const cx=r.left+r.width/2, cy=r.top+r.height/2;
      const el=document.elementFromPoint(cx,cy);
      const mch=document.querySelector('#dz-den-stage .sy-mch');
      const mr=mch?mch.getBoundingClientRect():null;
      const mel=mr?document.elementFromPoint(mr.left+mr.width/2, mr.top+mr.height/2):null;
      return {pin:{x:cx,y:cy,w:r.width,h:r.height},
        pinHit: el? (el.className+'|'+(el.closest('.sy-pin')?'PIN':'')+'|'+(el.tagName)) : null,
        mch: mr?{x:mr.left+mr.width/2,y:mr.top+mr.height/2} : null,
        mchHit: mel? (mel.className+'|'+(mel.closest('.sy-mch')?'MCH':'')+'|'+mel.tagName):null,
        scroll: document.querySelector('#dz-scroll') ? document.querySelector('#dz-scroll').scrollTop : -1,
        pinVisible: r.top>=0 && r.bottom<=844, denTop: (()=>{const d=document.getElementById('dz-den'); const q=d.getBoundingClientRect(); return {t:q.top,b:q.bottom,h:q.height};})()};
    }""")
    print(info, flush=True)
    br.close()
