import sys, json
sys.path.insert(0,'/workspace')
import v701_harness as H
from playwright.sync_api import sync_playwright
H.serve()
with sync_playwright() as pw:
    br,ctx,pg=H.new_page(pw,'/workspace/samgukji_v663/preview/v709')
    pg.goto(f'http://127.0.0.1:{H.PORT}/index.html?admin=1',wait_until='load'); pg.wait_for_timeout(2200)
    # 준비: 손오공을 '유료 구매'한 계정 + 게임 상태
    pg.evaluate("""()=>{localStorage.setItem('dlcPaidGoods', JSON.stringify(['dlc_hero_01']));
        localStorage.setItem('unlockedDlc', JSON.stringify(['dlc_hero_01']));
        localStorage.removeItem('dlcDupComp_wukong'); localStorage.removeItem('couponUsedCodes');}""")
    pg.reload(wait_until='load'); pg.wait_for_timeout(2400)
    if H.find_by_text(pg,'건너뛰기'): H.tap_text(pg,'건너뛰기',wait=800)
    H.tap_text(pg,'새로 시작',wait=1600,sel='button,.tt-main'); pg.wait_for_timeout(400)
    H.tap_sel(pg,'.scbn[data-sc]',wait=1600,label='1막'); pg.wait_for_timeout(800)
    b = pg.evaluate("""()=>{const cards=[...document.querySelectorAll('.fx-card')];
      for(const c of cards){ if(c.textContent.includes('동탁군')){ const r=c.getBoundingClientRect();
        return {x:r.left+r.width/2, y:r.top+r.height/2}; } } return null;}""")
    pg.mouse.click(b['x'],b['y']); pg.wait_for_timeout(1500)
    mb = pg.evaluate("""()=>{const m=[...document.querySelectorAll('#modal-root .modal-layer:not(.out)')].pop(); if(!m) return null;
        const t=[...m.querySelectorAll('button')].find(x=>/이 세력으로 시작/.test(x.textContent)); if(!t) return null;
        const r=t.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    if mb: pg.mouse.click(mb['x'],mb['y']); pg.wait_for_timeout(3500)
    print('state', pg.evaluate("()=>!!(window.SK&&SK.state)"), flush=True)
    print('before', pg.evaluate("()=>{const s=SK.state,c=s.cities[s.playerCapital]; return {gold:c.gold, tre:(s.treasures||[]).length};}"), flush=True)
    # 메뉴 → 쿠폰
    pg.evaluate("()=>{const b=document.getElementById('btn-map-menu'); if(b) b.click();}"); pg.wait_for_timeout(900)
    c = pg.evaluate("""()=>{const m=[...document.querySelectorAll('#modal-root .modal-layer:not(.out)')].pop(); if(!m) return null;
        const b=[...m.querySelectorAll('button')].find(x=>x.textContent.includes('쿠폰')); if(!b) return null;
        const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:b.textContent.trim()};}""")
    print('menu coupon', c, flush=True)
    if c: pg.mouse.click(c['x'],c['y']); pg.wait_for_timeout(1500)
    # 코드 입력
    inp = pg.evaluate("""()=>{const i=document.querySelector('#cp-input'); if(!i) return null; const r=i.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    print('input', inp, flush=True)
    if inp:
        pg.mouse.click(inp['x'],inp['y']); pg.wait_for_timeout(300)
        pg.keyboard.type('MANGO2026', delay=40); pg.wait_for_timeout(300)
        go = pg.evaluate("""()=>{const b=document.querySelector('#cp-go'); const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
        pg.mouse.click(go['x'],go['y']); pg.wait_for_timeout(1800)
        body = pg.evaluate("""()=>{const m=[...document.querySelectorAll('#modal-root .modal-layer:not(.out)')].pop();
            return m? (m.querySelector('.modal-body')||{}).textContent.replace(/\\s+/g,' ').trim().slice(0,400):null;}""")
        print('result:', body, flush=True)
        print('after', pg.evaluate("()=>{const s=SK.state,c=s.cities[s.playerCapital]; return {gold:c.gold, tre:(s.treasures||[]).length};}"), flush=True)
        print('comp flag', pg.evaluate("()=>localStorage.getItem('dlcDupComp_wukong')"), flush=True)
        H.shot(pg,'t11_coupon_comp')
    print('errs', pg._errs[:8], flush=True)
    br.close()
