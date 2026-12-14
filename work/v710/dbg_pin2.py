import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    F.start_admin(p); F.new_game(p); F.open_yubi(p)
    F.open_chapter(p,3)
    p.pg.wait_for_timeout(1500)
    print(json.dumps(p.pg.evaluate(r"""()=>({
      toasts:[...document.querySelectorAll('.toast,.sk-toast,#toast')].map(e=>e.innerText),
      modal:document.querySelectorAll('#modal-root .modal').length,
      active:[...document.querySelectorAll('.screen.active')].map(e=>e.id),
      pins:[...document.querySelectorAll('.sy-pin')].map(e=>({ch:e.dataset.ch,cls:e.className}))
    })"""), ensure_ascii=False)[:900])
    p.shot('dbg_pin2')
    br.close()
