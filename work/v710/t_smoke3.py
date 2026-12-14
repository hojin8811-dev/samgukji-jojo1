import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    F.start_admin(p); F.new_game(p)
    for sel,name,era in (('#sc-story-yan','2막','제1부'),('#sc-story-yubi','3막',None),('#sc-story-dongzhuo','4막','제1부'),('#sc-story-gongsun','5막','제1부')):
        p.tap_sel(sel, wait=2000, label=name)
        if era: F.open_era(p, era)
        ok=p.pg.evaluate("()=>{const a=[...document.querySelectorAll('.screen.active')].map(e=>e.id); const pins=document.querySelectorAll('.sy-pin').length; return {act:a, pins:pins};}")
        print(name, json.dumps(ok, ensure_ascii=False))
        b=p.pg.evaluate("()=>{const b=document.querySelector('.screen.active [id$=-back]'); if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}")
        if b: p.pg.mouse.click(b['x'],b['y']); p.pg.wait_for_timeout(1200)
        if p.pg.evaluate("()=>!!document.querySelector('#screen-scenario.active')") is False:
            bs=p.pg.evaluate("()=>{const b=document.getElementById('btn-scenario-back'); if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}")
            if bs: p.pg.mouse.click(bs['x'],bs['y']); p.pg.wait_for_timeout(1200)
    p.report('smoke3')
    br.close()
