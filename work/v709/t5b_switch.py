import sys
sys.path.insert(0,'/workspace')
import v701_harness as H
from playwright.sync_api import sync_playwright
H.serve()
with sync_playwright() as pw:
    br,ctx,pg=H.new_page(pw,'/workspace/samgukji_v663/preview/v709')
    pg.goto(f'http://127.0.0.1:{H.PORT}/index.html?admin=1',wait_until='load'); pg.wait_for_timeout(2400)
    if H.find_by_text(pg,'건너뛰기'): H.tap_text(pg,'건너뛰기',wait=800)
    H.tap_text(pg,'새로 시작',wait=1800,sel='button,.tt-main'); pg.wait_for_timeout(600)
    if H.find_by_text(pg,'건너뛰기'): H.tap_text(pg,'건너뛰기',wait=800)
    pg.evaluate("()=>SK.DLC.openShop('goods')"); pg.wait_for_timeout(1600)
    pg.evaluate("()=>{const c=[...document.querySelectorAll('#modal-root .dlc-card.goods')].find(x=>x.getAttribute('data-prod')==='pass_lord_30d'); if(c) c.scrollIntoView({block:'center'});}")
    pg.wait_for_timeout(500)
    info = pg.evaluate("""()=>{const c=[...document.querySelectorAll('#modal-root .dlc-card.goods')].find(x=>x.getAttribute('data-prod')==='pass_lord_30d');
      const i=c.querySelector('input[data-act="test"]'); const r=i.getBoundingClientRect();
      const cx=r.left+r.width/2, cy=r.top+r.height/2;
      const el=document.elementFromPoint(cx,cy);
      return {rect:[r.left,r.top,r.width,r.height], cx, cy, checked:i.checked,
        hit: el? el.tagName+'.'+el.className : null, hitIsInput: el===i, hasHandler: !!i.onchange};}""")
    print(info, flush=True)
    pg.mouse.click(info['cx'], info['cy']); pg.wait_for_timeout(1200)
    print('after', pg.evaluate("""()=>{const c=[...document.querySelectorAll('#modal-root .dlc-card.goods')].find(x=>x.getAttribute('data-prod')==='pass_lord_30d');
      const i=c.querySelector('input[data-act="test"]');
      return {checked:i.checked, until:SK.DLC.lordUntil(), unlocked:SK.DLC.isUnlocked('pass_lord_30d')};}"""), flush=True)
    print('errs', pg._errs[:5], flush=True)
    br.close()
