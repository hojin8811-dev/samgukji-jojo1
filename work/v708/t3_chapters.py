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
    print(pg.evaluate("""()=>{
      const box=document.querySelector('#dz-chapters');
      if(!box) return 'none';
      const kids=[...box.children];
      return {n:kids.length, first:[...kids.slice(0,2)].map(x=>x.outerHTML.slice(0,400)),
        last:[...kids.slice(-2)].map(x=>x.outerHTML.slice(0,500))};
    }"""))
    br.close()
