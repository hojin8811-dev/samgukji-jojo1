import sys
sys.path.insert(0,'/workspace')
import v701_harness as H
from playwright.sync_api import sync_playwright
H.serve()

with sync_playwright() as pw:
    br, ctx, pg = H.new_page(pw, '/workspace/samgukji_v663/preview/v708')
    pg.goto(f'http://127.0.0.1:{H.PORT}/index.html?admin=1', wait_until='load')
    pg.wait_for_timeout(2200)
    if H.find_by_text(pg,'건너뛰기'): H.tap_text(pg,'건너뛰기',wait=800)
    H.tap_text(pg,'새로 시작',wait=1600,sel='button,.tt-main')
    H.tap_sel(pg,'#sc-story-dongzhuo',wait=1800)
    H.geom(pg,'dongzhuo lobby')
    print(pg.evaluate("""()=>{
      const scr=document.querySelector('#screen-dongzhuo');
      const rows=[...scr.querySelectorAll('.dz-ch,.dz-row,.dz-chap,[data-ch]')].slice(0,8).map(x=>({cls:x.className,t:(x.textContent||'').replace(/\\s+/g,' ').trim().slice(0,60)}));
      const btns=[...scr.querySelectorAll('button')].filter(b=>b.offsetParent).map(b=>({t:(b.textContent||'').replace(/\\s+/g,' ').trim().slice(0,30),id:b.id,cls:b.className}));
      return {ids:[...scr.querySelectorAll('[id]')].map(e=>e.id).slice(0,40), rows, btns:btns.slice(0,25)};
    }"""))
    br.close()
