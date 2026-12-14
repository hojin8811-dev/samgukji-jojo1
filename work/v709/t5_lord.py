import sys
sys.path.insert(0,'/workspace')
import v701_harness as H
from playwright.sync_api import sync_playwright
SHOT='/workspace/samgukji_v663/preview/v709'
H.serve()
def card(pg, prod):
    return pg.evaluate("""(prod)=>{const c=[...document.querySelectorAll('#modal-root .dlc-card.goods')].find(x=>x.getAttribute('data-prod')===prod);
      if(!c) return null;
      const b=[...c.querySelectorAll('button')].map(x=>({t:x.textContent.trim().slice(0,40)}));
      return {name:(c.querySelector('.dlc-name')||{}).textContent, own:((c.querySelector('.dlc-own')||{}).textContent||''),
        warn:((c.querySelector('.goods-lord-warn')||{}).textContent||''), btns:b};}""", prod)
def tapcard(pg, prod, act):
    pg.evaluate("""(prod)=>{const c=[...document.querySelectorAll('#modal-root .dlc-card.goods')].find(x=>x.getAttribute('data-prod')===prod); if(c) c.scrollIntoView({block:'center'});}""", prod)
    pg.wait_for_timeout(500)
    b = pg.evaluate("""([prod,act])=>{const c=[...document.querySelectorAll('#modal-root .dlc-card.goods')].find(x=>x.getAttribute('data-prod')===prod);
      const t = act==='test' ? c.querySelector('input[data-act="test"]') : c.querySelector('[data-act="'+act+'"]');
      if(!t) return null; const r=t.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""", [prod, act])
    if not b: return False
    pg.mouse.click(b['x'], b['y']); pg.wait_for_timeout(1400); return True
with sync_playwright() as pw:
    br,ctx,pg=H.new_page(pw,SHOT)
    pg.goto(f'http://127.0.0.1:{H.PORT}/index.html?admin=1',wait_until='load'); pg.wait_for_timeout(2400)
    if H.find_by_text(pg,'건너뛰기'): H.tap_text(pg,'건너뛰기',wait=800)
    H.tap_text(pg,'새로 시작',wait=1800,sel='button,.tt-main'); pg.wait_for_timeout(600)
    if H.find_by_text(pg,'건너뛰기'): H.tap_text(pg,'건너뛰기',wait=800)
    pg.evaluate("()=>SK.DLC.openShop('goods')"); pg.wait_for_timeout(1800)
    print('before', card(pg,'pass_lord_30d'), flush=True)
    print('toggle', tapcard(pg,'pass_lord_30d','test'), flush=True)
    print('after toggle', card(pg,'pass_lord_30d'), flush=True)
    print('state', pg.evaluate("()=>({u:SK.DLC.lordUntil(),d:SK.DLC.lordDaysLeft(),a:SK.DLC.lordActive()})"), flush=True)
    print('cover', pg.evaluate("()=>({auto:SK.DLC.hasPass('pass_auto_city'),ads:SK.DLC.hasPass('pass_ad_remove'),slot2:SK.slotUnlocked(2),slot3:SK.slotUnlocked(3)})"), flush=True)
    print('banner', pg.evaluate("()=>{const b=document.querySelector('.dlc-lord-bar'); return b?b.textContent.replace(/\\s+/g,' ').trim():null;}"), flush=True)
    H.shot(pg,'t_lord_on')
    print('soon', tapcard(pg,'pass_lord_30d','lordsoon'), flush=True)
    print('after soon', card(pg,'pass_lord_30d'), flush=True)
    print('days', pg.evaluate("()=>SK.DLC.lordDaysLeft()"), flush=True)
    print('banner2', pg.evaluate("()=>{const b=document.querySelector('.dlc-lord-bar'); return b?b.textContent.replace(/\\s+/g,' ').trim():null;}"), flush=True)
    H.shot(pg,'t_lord_soon')
    # 연장 (구매 버튼) — 실제 결제는 unavailable → 안내 창
    print('extend', tapcard(pg,'pass_lord_30d','buy'), flush=True)
    print('after extend state', pg.evaluate("()=>({d:SK.DLC.lordDaysLeft()})"), flush=True)
    print('modal', pg.evaluate("""()=>{const m=[...document.querySelectorAll('#modal-root .modal-layer:not(.out)')].pop(); return m?(m.querySelector('h3')||{}).textContent:null;}"""), flush=True)
    print('errs', pg._errs[:6], flush=True)
    br.close()
