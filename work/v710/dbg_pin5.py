import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    msgs=[]
    p.pg.on('console', lambda m: msgs.append(m.type+': '+m.text[:160]))
    F.start_admin(p); F.new_game(p); F.open_yubi(p)
    p.pg.evaluate("""()=>{['pointerdown','pointerup','click'].forEach(t=>window.addEventListener(t,e=>console.log('W',t,e.target.tagName+'.'+(e.target.className||'').toString().slice(0,18)),true));}""")
    for pt in [(195,600),(183,332),(225,323)]:
        msgs.clear()
        p.pg.mouse.click(pt[0],pt[1]); p.pg.wait_for_timeout(600)
        print(pt, [m for m in msgs if m.startswith('W')][:4])
    print('modal', p.pg.evaluate("()=>document.querySelectorAll('#modal-root .modal').length"))
    br.close()
