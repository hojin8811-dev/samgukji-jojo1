import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    F.start_admin(p); F.new_game(p); F.open_yubi(p)
    p.pg.evaluate("""()=>{window.__ev=[];['pointerdown','pointerup','click'].forEach(t=>window.addEventListener(t,e=>{window.__ev.push(t+':'+(e.target.tagName||'')+'.'+((e.target.className||'')+'').slice(0,18));},true));}""")
    r=p.pg.evaluate("()=>{const e=document.querySelector('.sy-pin[data-ch=\"yubi_03\"]');const b=e.getBoundingClientRect();return {cx:b.left+b.width/2,cy:b.top+b.height/2};}")
    print('pt', r)
    p.pg.mouse.click(int(r['cx']), int(r['cy'])); p.pg.wait_for_timeout(1200)
    print('events', p.pg.evaluate("()=>window.__ev"))
    print('state', p.pg.evaluate("()=>({modal:document.querySelectorAll('#modal-root .modal').length, act:[...document.querySelectorAll('.screen.active')].map(e=>e.id)})"))
    # 버튼 하나(출진)로 대조
    p.pg.evaluate("()=>{window.__ev=[]}")
    p.pg.mouse.click(195,600); p.pg.wait_for_timeout(700)
    print('btn events', p.pg.evaluate("()=>window.__ev"))
    br.close()
