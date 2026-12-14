import sys, json
sys.path.insert(0,'/workspace')
import v701_harness as H
from playwright.sync_api import sync_playwright
H.serve()
with sync_playwright() as pw:
    br,ctx,pg=H.new_page(pw,'/workspace/samgukji_v663/preview/v709')
    pg.goto(f'http://127.0.0.1:{H.PORT}/index.html?admin=1',wait_until='load'); pg.wait_for_timeout(2400)
    print('title btns', pg.evaluate("()=>[...document.querySelectorAll('#screen-title button')].map(b=>b.textContent.replace(/\\s+/g,' ').trim().slice(0,40))"), flush=True)
    # 3분 입문
    c = H.find_by_text(pg,'3분 입문', sel='button')
    print('tut btn', c, flush=True)
    if c:
        pg.mouse.click(c['x'],c['y']); pg.wait_for_timeout(2500)
    print('screens', pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(x=>x.id)"), flush=True)
    print('state?', pg.evaluate("()=>!!(window.SK&&SK.state)"), flush=True)
    if not pg.evaluate("()=>!!(window.SK&&SK.state)"):
        # 세력 고르기 화면이면 첫 카드 + 확인
        print('fac cards', pg.evaluate("()=>[...document.querySelectorAll('.fac-card')].slice(0,4).map(b=>b.textContent.replace(/\\s+/g,' ').trim().slice(0,30))"), flush=True)
        btns = pg.evaluate("""()=>[...document.querySelectorAll('button')].map(b=>b.textContent.replace(/\\s+/g,' ').trim().slice(0,24)).filter(t=>/시작|출발|확인|결의|진입|선택/.test(t))""")
        print('start-like btns', btns[:12], flush=True)
    H.shot(pg,'t8_state')
    br.close()
