import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    F.start_admin(p); F.new_game(p)
    p.tap_sel('#sc-story-dongzhuo', wait=2500, label='4막')
    F.open_era(p,'제4부')
    r=p.pg.evaluate("""()=>{const e=[...document.querySelectorAll('.sy-pin')].find(x=>x.textContent.trim().startsWith('49'));
      if(!e) return null; const b=e.getBoundingClientRect(); return {x:b.left+b.width/2,y:b.top+b.height/2,t:e.dataset.ch,txt:e.textContent.slice(0,20)};}""")
    print('pin49 rect', r)
    if r:
        p.tap_xy(r['x'],r['y'],wait=1500,label='pin49')
        print('toasts:', p.pg.evaluate("()=>[...document.querySelectorAll('.toast,.sk-toast,#toast')].map(e=>e.innerText)"))
        print('modals:', p.pg.evaluate("()=>document.querySelectorAll('#modal-root .modal').length"))
        p.shot('dbg49')
    br.close()
