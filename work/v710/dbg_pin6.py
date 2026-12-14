import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    F.start_admin(p); F.new_game(p); F.open_yubi(p)
    r=p.pg.evaluate("()=>{const e=document.querySelector('.sy-pin[data-ch=\"yubi_03\"]');const b=e.getBoundingClientRect();return {x:b.left,y:b.top,w:b.width,h:b.height,cx:b.left+b.width/2,cy:b.top+b.height/2};}")
    print('rect', r)
    for pt in [(184,333),(184,334),(180,330)]:
        before=p.pg.evaluate("()=>document.querySelectorAll('#modal-root .modal').length")
        p.pg.mouse.click(pt[0],pt[1]); p.pg.wait_for_timeout(900)
        after=p.pg.evaluate("()=>document.querySelectorAll('#modal-root .modal').length")
        print(pt,'modal',before,'->',after)
        if after:
            print('  opened:', p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal'); return m?(m.innerText||'').slice(0,80):null;}"))
            break
    p.shot('dbg_pin6')
    br.close()
