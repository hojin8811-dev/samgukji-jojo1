import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    p.tap_sel('#btn-capital', wait=2200, label='내 본성')
    p.tap_text('군사', wait=900, sel='.cmd', label='군사')
    g.tap_last(p,'출진', wait=1500)
    p.pg.wait_for_timeout(600)
    d = p.pg.evaluate("""()=>{const out=[];
      document.querySelectorAll('img').forEach(e=>{const r=e.getBoundingClientRect(); if(r.width>60&&r.height>120){
        let chain=[], n=e; for(let i=0;i<5&&n;i++){chain.push((n.tagName||'')+'.'+((n.className||'').toString().slice(0,24))+(n.id?'#'+n.id:'')); n=n.parentElement;}
        out.push({src:e.getAttribute('src'), x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height), chain});}});
      return {out, active:[...document.querySelectorAll('.screen.active')].map(e=>e.id)};}""")
    print(json.dumps(d, ensure_ascii=False, indent=0)[:2000], flush=True)
    br.close()
