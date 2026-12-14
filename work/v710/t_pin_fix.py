import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    F.start_admin(p); F.new_game(p); F.open_yubi(p)
    r=p.pg.evaluate("()=>{const e=document.querySelector('.sy-pin[data-ch=\"yubi_03\"]');const b=e.getBoundingClientRect();return {cx:b.left+b.width/2,cy:b.top+b.height/2};}")
    print('center', r)
    for off in [(-1,-1),(-8,-8),(8,7),(-10,5)]:
        before=p.pg.evaluate("()=>document.querySelectorAll('#modal-root .modal').length")
        p.pg.mouse.click(r['cx']+off[0], r['cy']+off[1]); p.pg.wait_for_timeout(800)
        after=p.pg.evaluate("()=>document.querySelectorAll('#modal-root .modal').length")
        print('offset',off,before,'->',after)
        if after: break
    p.shot('pinfix')
    br.close()
