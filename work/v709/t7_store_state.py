import sys, json
sys.path.insert(0,'/workspace')
import v701_harness as H
from playwright.sync_api import sync_playwright
H.serve()

def to_map(pg):
    if H.find_by_text(pg,'건너뛰기'): H.tap_text(pg,'건너뛰기',wait=900)
    H.tap_text(pg,'새로 시작',wait=1700,sel='button,.tt-main')
    pg.wait_for_timeout(500)
    H.tap_sel(pg,'.scbn[data-sc]',wait=1600,label='1막 카드')
    pg.wait_for_timeout(800)
    c = pg.evaluate("""()=>{const b=[...document.querySelectorAll('.fx-card')].find(x=>x.textContent.includes('동탁'));
        if(!b) return null; b.scrollIntoView({block:'center'}); const r=b.getBoundingClientRect();
        return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    print('fac card', c, flush=True)
    if c: pg.mouse.click(c['x'], c['y']); pg.wait_for_timeout(1600)
    # 위치 미리보기 창 → '이 세력으로 시작'
    mb = pg.evaluate("""()=>{const m=[...document.querySelectorAll('#modal-root .modal-layer:not(.out)')].pop(); if(!m) return null;
        const b=[...m.querySelectorAll('button')].find(x=>/시작/.test(x.textContent)); if(!b) return {title:(m.querySelector('h3')||{}).textContent, btns:[...m.querySelectorAll('button')].map(x=>x.textContent.trim()).slice(0,6)};
        const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:b.textContent.trim().slice(0,20)};}""")
    print('preview modal', mb, flush=True)
    if mb and mb.get('x') is not None:
        pg.mouse.click(mb['x'], mb['y']); pg.wait_for_timeout(3500)
    print('after fac', pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(x=>x.id)"), 'state', pg.evaluate("()=>!!(window.SK&&SK.state)"), flush=True)
    # 세력 확정 단추
    for want in ('이 세력으로 시작','시작','확정','결의'):
        d = pg.evaluate("""(w)=>{const b=[...document.querySelectorAll('#screen-faction button')].find(x=>x.textContent.includes(w));
            if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:b.textContent.trim().slice(0,30)};}""", want)
        if d:
            print('confirm tap', d, flush=True); pg.mouse.click(d['x'], d['y']); pg.wait_for_timeout(2200); break
    if H.find_by_text(pg,'건너뛰기'): H.tap_text(pg,'건너뛰기',wait=900)
    for _ in range(6):
        if pg.evaluate("()=>!!documentSK") if False else True: pass
        if pg.evaluate("()=>!!(window.SK&&SK.state)"): break
        pg.wait_for_timeout(800)

with sync_playwright() as pw:
    br,ctx,pg=H.new_page(pw,'/workspace/samgukji_v663/preview/v709')
    pg.goto(f'http://127.0.0.1:{H.PORT}/index.html?admin=1',wait_until='load'); pg.wait_for_timeout(2400)
    to_map(pg)
    print('screens', pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(x=>x.id)"), flush=True)
    print('state?', pg.evaluate("()=>!!(window.SK&&SK.state)"), flush=True)
    print('before', pg.evaluate("""()=>{const s=SK.state; if(!s) return null; const c=s.playerCapital&&s.cities[s.playerCapital];
        return {gold:(c||{}).gold, food:(c||{}).food, tre:(s.treasures||[]).length, cap:s.playerCapital};}"""), flush=True)
    pg.evaluate("()=>SK.DLC.openShop('goods')"); pg.wait_for_timeout(1800)
    def sw(prod):
        pg.evaluate("(prod)=>{const c=[...document.querySelectorAll('#modal-root .dlc-card.goods')].find(x=>x.getAttribute('data-prod')===prod); if(c) c.scrollIntoView({block:'center'});}", prod)
        pg.wait_for_timeout(400)
        r = pg.evaluate("""(prod)=>{const c=[...document.querySelectorAll('#modal-root .dlc-card.goods')].find(x=>x.getAttribute('data-prod')===prod);
          if(!c) return null; const lab=c.querySelector('.dlc-sw'); if(!lab) return null; const b=lab.getBoundingClientRect();
          return {x:b.left+b.width/2,y:b.top+b.height/2,chk:c.querySelector('input[data-act="test"]').checked};}""", prod)
        return r
    def tab(name):
        b = pg.evaluate("""(w)=>{const m=[...document.querySelectorAll('#modal-root .modal-layer:not(.out)')].pop();
            const t=[...m.querySelectorAll('button')].find(x=>x.textContent.includes(w));
            if(!t) return null; const r=t.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""", name)
        if b: pg.mouse.click(b['x'],b['y']); pg.wait_for_timeout(900)
    for prod in ('pack_starter_first','pack_dlc_ep1_bundle','pass_strategist_pack','pass_lord_30d'):
        tab({'pack_starter_first':'편의','pack_dlc_ep1_bundle':'특전 영웅','pass_strategist_pack':'여군사','pass_lord_30d':'편의'}[prod])
        r=sw(prod); print(prod,'sw',r, flush=True)
        if not r: continue
        if r['chk']:
            pg.mouse.click(r['x'],r['y']); pg.wait_for_timeout(900)   # 관리자 전체 보유 → 먼저 끄고
            r=sw(prod) or r
        pg.mouse.click(r['x'],r['y']); pg.wait_for_timeout(1600)      # 다시 켜서 지급 경로를 탄다
        st = pg.evaluate("""(prod)=>{const c=[...document.querySelectorAll('#modal-root .dlc-card.goods')].find(x=>x.getAttribute('data-prod')===prod);
            const s=SK.state; const cc=s&&s.playerCapital&&s.cities[s.playerCapital];
            return {chk:c?c.querySelector('input[data-act="test"]').checked:null,
              gold:cc?cc.gold:null, food:cc?cc.food:null, tre:s?(s.treasures||[]).length:null,
              starter:s?!!s.starterGrant:null, lord:SK.DLC.lordDaysLeft(),
              unlocked:JSON.parse(localStorage.getItem('unlockedDlc')||'[]').slice(-12)};}""", prod)
        print('   ->', st, flush=True)
    H.shot(pg,'t7_store')
    print('errs', pg._errs[:8], flush=True)
    br.close()
