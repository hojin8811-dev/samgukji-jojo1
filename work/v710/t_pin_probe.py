import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    F.start_admin(p); F.new_game(p); F.open_yubi(p)
    r=p.pg.evaluate("()=>{const e=document.querySelector('.sy-pin[data-ch=\"yubi_03\"]');const b=e.getBoundingClientRect();return {cx:b.left+b.width/2,cy:b.top+b.height/2,w:b.width};}")
    print('center', r)
    p.pg.mouse.move(r['cx'], r['cy']); p.pg.mouse.down()
    p.pg.wait_for_timeout(120)
    print('during press:', p.pg.evaluate("()=>{const e=document.querySelector('.sy-pin[data-ch=\"yubi_03\"]');const b=e.getBoundingClientRect();return {x:Math.round(b.left),y:Math.round(b.top),w:b.width,transform:getComputedStyle(e).transform};}"))
    p.pg.mouse.up(); p.pg.wait_for_timeout(700)
    print('modal after:', p.pg.evaluate("()=>({n:document.querySelectorAll('#modal-root .modal').length})"))
    # 재현: -1,-1
    p.pg.wait_for_timeout(300)
    if p.pg.evaluate("()=>document.querySelectorAll('#modal-root .modal').length"):
        print('modal open, skipping')
    br.close()
