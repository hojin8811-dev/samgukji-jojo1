import sys
sys.path.insert(0,'/workspace')
import v701_harness as H
from playwright.sync_api import sync_playwright
H.serve()
with sync_playwright() as pw:
    br,ctx,pg=H.new_page(pw,'/workspace/samgukji_v663/preview/v709')
    pg.goto(f'http://127.0.0.1:{H.PORT}/index.html',wait_until='load'); pg.wait_for_timeout(2400)
    if H.find_by_text(pg,'건너뛰기'): H.tap_text(pg,'건너뛰기',wait=800)
    H.tap_text(pg,'새로 시작',wait=1600,sel='button,.tt-main'); pg.wait_for_timeout(600)
    if H.find_by_text(pg,'건너뛰기'): H.tap_text(pg,'건너뛰기',wait=800)
    print('screen', pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(x=>x.id)"), flush=True)
    for sel,label in (('#sc-story-yubi','3막'),('#sc-story-dongzhuo','4막'),('#sc-story-gongsun','5막')):
        pg.evaluate("(s)=>{const b=document.querySelector(s); if(b) b.scrollIntoView({block:'center'});}", sel)
        pg.wait_for_timeout(300)
        c = H.center(pg, sel)
        if not c: print(label,'MISS card', flush=True); continue
        pg.mouse.click(c['x'],c['y']); pg.wait_for_timeout(1200)
        print(label,'-> screen', pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(x=>x.id)"),
              '| toast', pg.evaluate("()=>{const t=document.getElementById('toast')||document.querySelector('.toast'); return t&&t.textContent.trim().slice(0,60);}"), flush=True)
    print('errs', pg._errs[:6], flush=True)
    H.shot(pg,'t13_gate')
    br.close()
