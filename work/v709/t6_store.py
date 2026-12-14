import sys
sys.path.insert(0,'/workspace')
import v701_harness as H
from playwright.sync_api import sync_playwright
H.serve()
def sw_center(pg, prod):
    return pg.evaluate("""(prod)=>{const c=[...document.querySelectorAll('#modal-root .dlc-card.goods')].find(x=>x.getAttribute('data-prod')===prod);
      if(!c) return null; const lab=c.querySelector('.dlc-sw'); if(!lab) return null;
      c.scrollIntoView({block:'center'}); const r=lab.getBoundingClientRect();
      return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height, checked:c.querySelector('input[data-act="test"]').checked};}""", prod)
with sync_playwright() as pw:
    br,ctx,pg=H.new_page(pw,'/workspace/samgukji_v663/preview/v709')
    pg.goto(f'http://127.0.0.1:{H.PORT}/index.html?admin=1',wait_until='load'); pg.wait_for_timeout(2500)
    if H.find_by_text(pg,'건너뛰기'): H.tap_text(pg,'건너뛰기',wait=800)
    H.tap_text(pg,'새로 시작',wait=1800,sel='button,.tt-main'); pg.wait_for_timeout(800)
    if H.find_by_text(pg,'건너뛰기'): H.tap_text(pg,'건너뛰기',wait=900)
    print('state?', pg.evaluate("()=>!!SK.state"), flush=True)
    if pg.evaluate("()=>!!SK.state"):
        print('before', pg.evaluate("()=>{const s=SK.state; const c=s.playerCapital && s.cities[s.playerCapital]; return {gold:(c||{}).gold, food:(c||{}).food, tre:(s.treasures||[]).length};}"), flush=True)
    pg.evaluate("()=>SK.DLC.openShop('goods')"); pg.wait_for_timeout(1800)
    for prod in ('pack_starter_first','pack_dlc_ep1_bundle','pass_strategist_pack'):
        pg.wait_for_timeout(300)
        c = sw_center(pg, prod)
        print(prod, 'switch', c, flush=True)
        if not c: continue
        pg.mouse.click(c['x'], c['y']); pg.wait_for_timeout(1500)
        print('   -> checked', pg.evaluate("""(prod)=>{const c=[...document.querySelectorAll('#modal-root .dlc-card.goods')].find(x=>x.getAttribute('data-prod')===prod);
            return c? c.querySelector('input[data-act="test"]').checked : null;}""", prod), flush=True)
        if prod=='pack_starter_first':
            print('   state now', pg.evaluate("()=>{const s=SK.state; const c=s.playerCapital && s.cities[s.playerCapital]; return {gold:(c||{}).gold, food:(c||{}).food, tre:(s.treasures||[]).length, starterGrant:!!s.starterGrant};}"), flush=True)
            print('   toast', pg.evaluate("()=>{const t=document.getElementById('toast')||document.querySelector('.toast'); return t?t.textContent.trim():null;}"), flush=True)
        else:
            print('   unlocked list', pg.evaluate("()=>JSON.parse(localStorage.getItem('unlockedDlc')||'[]').slice(-14)"), flush=True)
    H.shot(pg,'t6_store')
    print('errs', pg._errs[:6], flush=True)
    br.close()
