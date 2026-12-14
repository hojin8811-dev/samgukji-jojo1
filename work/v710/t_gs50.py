import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    F.start_admin(p); F.new_game(p)
    p.pg.evaluate("()=>{const s=document.querySelector('#screen-scenario .sc-list, #screen-scenario'); if(s) s.scrollTop=600;}")
    p.pg.wait_for_timeout(600)
    r=p.pg.evaluate("()=>{const b=document.querySelector('#sc-story-gongsun'); if(!b) return null; b.scrollIntoView({block:'center'}); const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}")
    print('card', r)
    p.pg.wait_for_timeout(400)
    r=p.pg.evaluate("()=>{const b=document.querySelector('#sc-story-gongsun'); const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}")
    p.tap_xy(r['x'],r['y'],wait=2600,label='5막 카드')
    print('active', p.pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(e=>e.id)"))
    print('pins', p.pg.evaluate("()=>[...document.querySelectorAll('.sy-pin')].map(e=>e.dataset.ch).slice(0,12)"))
    p.shot('gs_lobby')
    # 5부 → 50화
    for lab in ('제5부','제4부'):
        rr=p.pg.evaluate("""(lab)=>{const c=[...document.querySelectorAll('.sy-era-chip')].find(e=>e.textContent.indexOf(lab)>=0);
          if(!c) return null; const b=c.getBoundingClientRect(); return {x:b.left+b.width/2,y:b.top+b.height/2};}""", lab)
        if rr:
            p.tap_xy(rr['x'],rr['y'],wait=900,label='era '+lab); break
    F.open_chapter_brief(p,50)
    m=p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal');return m?m.innerText.slice(0,60):null;}")
    print('brief:', (m or 'NONE').replace('\n',' | '))
    r=p.find_text('출진', sel='#modal-root button')
    if r:
        p.tap_xy(r['x'],r['y'],wait=2800,label='출진')
        r2=p.find_text('건너뛰기', sel='button')
        if r2: p.tap_xy(r2['x'],r2['y'],wait=1500,label='skip')
        st=F.bstate(p); print('battle', st and (st['turn'],st['limit']))
        p.shot('gs50_start')
        rs=p.find_text('자동 결산', sel='button')
        if rs:
            p.tap_xy(rs['x'],rs['y'],wait=900,label='자동 결산')
            for lab in ('결산','시작','확인'):
                rr=p.find_text(lab, sel='#modal-root button')
                if rr: p.tap_xy(rr['x'],rr['y'],wait=800,label='conf'); break
            m=None
            for i in range(50):
                p.pg.wait_for_timeout(1000)
                m=p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal');return m?m.innerText.slice(0,160):null;}")
                if m and ('승리' in m or '패배' in m): break
            print('RESULT:', (m or '').replace('\n',' | ')[:200])
            p.shot('gs50_result')
    p.report('gs50')
    br.close()
