import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    F.start_admin(p); F.new_game(p); F.open_yubi(p)
    print(p.pg.evaluate(r"""()=>[...document.querySelectorAll('.sy-pin')].map(e=>({t:JSON.stringify(e.textContent), cls:e.className, r:(()=>{const b=e.getBoundingClientRect();return [Math.round(b.x),Math.round(b.y),Math.round(b.width)]})()}))"""))
    br.close()
