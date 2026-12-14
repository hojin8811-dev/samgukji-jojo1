import sys
sys.path.insert(0,'/workspace')
import v701_harness as H
from playwright.sync_api import sync_playwright
H.serve()
with sync_playwright() as pw:
    br,ctx,pg=H.new_page(pw,'/workspace/samgukji_v663/preview/v709')
    pg.goto(f'http://127.0.0.1:{H.PORT}/index.html?admin=1',wait_until='load'); pg.wait_for_timeout(2400)
    if H.find_by_text(pg,'건너뛰기'): H.tap_text(pg,'건너뛰기',wait=800)
    H.tap_text(pg,'새로 시작',wait=1600,sel='button,.tt-main'); pg.wait_for_timeout(400)
    H.tap_sel(pg,'.scbn[data-sc]',wait=1600,label='1막')
    pg.wait_for_timeout(800)
    print('screen', pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(x=>x.id)"), flush=True)
    print('cards', pg.evaluate("""()=>[...document.querySelectorAll('#screen-faction .fac-card, #screen-faction button')].slice(0,14).map(b=>({t:b.textContent.replace(/\\s+/g,' ').trim().slice(0,26), c:b.className.slice(0,26)}))"""), flush=True)
    H.shot(pg,'t9_fac')
    br.close()
