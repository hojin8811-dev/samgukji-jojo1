import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    F.start_admin(p); F.new_game(p)
    print(json.dumps(p.pg.evaluate("()=>[...document.querySelectorAll('.screen.active .scbn')].map(e=>({id:e.id,t:e.innerText.replace(/\\n/g,' | ').slice(0,60)}))"), ensure_ascii=False)[:700])
    r=p.pg.evaluate("()=>{const b=document.querySelector('#sc-story-gongsun'); if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,dis:b.disabled};}")
    print('card', r)
    if r: p.tap_xy(r['x'],r['y'],wait=2200,label='5막')
    print('active', p.pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(e=>e.id)"))
    print('toast', p.pg.evaluate("()=>[...document.querySelectorAll('.toast')].map(e=>e.innerText)"))
    p.shot('dbg_gs')
    br.close()
