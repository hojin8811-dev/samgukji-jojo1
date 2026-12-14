import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    msgs=[]
    p.pg.on('console', lambda m: msgs.append(m.type+': '+m.text[:200]))
    F.start_admin(p); F.new_game(p); F.open_yubi(p)
    p.pg.evaluate("""()=>{['pointerdown','pointerup','click','touchstart','touchend'].forEach(t=>document.addEventListener(t,e=>console.log('EV',t,e.target.tagName+'.'+(e.target.className||'').toString().slice(0,20)),true));}""")
    p.pg.mouse.click(183,332); p.pg.wait_for_timeout(900)
    print('EVENTS:', [m for m in msgs if m.startswith('EV')][:10])
    print('ERRORS:', [m for m in msgs if m.startswith('error')][:10])
    print('state', json.dumps(p.pg.evaluate("()=>({modal:document.querySelectorAll('#modal-root .modal').length})")))
    br.close()
