import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    F.start_admin(p); F.new_game(p); F.open_yubi(p)
    print('onclick?', p.pg.evaluate("()=>!!document.querySelector('.sy-pin').onclick"))
    print('listeners?', p.pg.evaluate("()=>{const e=document.querySelector('.sy-pin'); return typeof getEventListeners==='function'? 'chrome-only':null}"))
    # 진짜 좌표 클릭 두 번
    for i in range(2):
        p.pg.mouse.click(183,332); p.pg.wait_for_timeout(900)
        print(i, json.dumps(p.pg.evaluate("()=>({modal:document.querySelectorAll('#modal-root .modal').length, sel:[...document.querySelectorAll('.sy-pin.sel')].map(e=>e.dataset.ch)})"), ensure_ascii=False))
    # 짧은 이동을 포함한 탭(터치처럼)
    p.pg.mouse.move(183,332); p.pg.mouse.down(); p.pg.wait_for_timeout(60); p.pg.mouse.up(); p.pg.wait_for_timeout(1200)
    print('after slow tap', json.dumps(p.pg.evaluate("()=>({modal:document.querySelectorAll('#modal-root .modal').length, sel:[...document.querySelectorAll('.sy-pin.sel')].map(e=>e.dataset.ch), t:[...document.querySelectorAll('#modal-root *')].slice(0,3).map(e=>e.className)})"), ensure_ascii=False)[:400])
    p.shot('dbg_pin3')
    br.close()
