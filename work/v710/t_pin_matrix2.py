import sys, json, os; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
def probe(p, off):
    r=p.pg.evaluate("()=>{const e=document.querySelector('.sy-pin[data-ch=\"yubi_03\"]');const b=e.getBoundingClientRect();return {cx:b.left+b.width/2,cy:b.top+b.height/2};}")
    p.pg.mouse.click(int(r['cx'])+off[0], int(r['cy'])+off[1]); p.pg.wait_for_timeout(6000)
    st=p.pg.evaluate("""()=>({cutin:!!document.querySelector('.sy-eracut-art'), modal:document.querySelectorAll('#modal-root .modal').length})""")
    if False:
        p.pg.mouse.click(195,800); p.pg.wait_for_timeout(1200)
        st=p.pg.evaluate("""()=>({cutin:!!document.querySelector('.sy-eracut-art'), modal:document.querySelectorAll('#modal-root .modal').length})""")
    return st
with sync_playwright() as pw:
    for off in [(0,0),(-6,-6),(-9,-9),(9,9)]:
        br,ctx,p = h.new_page(pw)
        F.start_admin(p); F.new_game(p); F.open_yubi(p)
        print('FIX', off, json.dumps(probe(p, off)), flush=True)
        br.close()
