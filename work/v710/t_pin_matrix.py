import sys, json, os; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
def probe(p, off):
    r=p.pg.evaluate("()=>{const e=document.querySelector('.sy-pin[data-ch=\"yubi_03\"]');const b=e.getBoundingClientRect();return {cx:b.left+b.width/2,cy:b.top+b.height/2};}")
    p.pg.mouse.click(int(r['cx'])+off[0], int(r['cy'])+off[1]); p.pg.wait_for_timeout(1100)
    st=p.pg.evaluate("""()=>({modal:document.querySelectorAll('#modal-root .modal').length,
      cutin:!!document.querySelector('.sy-era-cutin:not([hidden]), #era-cutin:not([hidden]), .era-cutin'),
      bodies:[...document.querySelectorAll('.screen.active,#modal-root .modal')].map(e=>e.id||e.className.toString().slice(0,20))})""")
    return st
with sync_playwright() as pw:
    for off in [(0,0),(-1,-1),(4,4),(-6,-6),(8,5)]:
        br,ctx,p = h.new_page(pw)
        F.start_admin(p); F.new_game(p); F.open_yubi(p)
        st = probe(p, off)
        print(off, json.dumps(st, ensure_ascii=False)[:200], flush=True)
        p.pg.screenshot(path=f'/workspace/work/qa12/shots/pin_{off[0]}_{off[1]}.png')
        br.close()
