import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    d = p.pg.evaluate("""()=>{
      const out=[];
      document.querySelectorAll('#screen-map *').forEach(e=>{
        const c=(e.className||'').toString(); if(!c) return; if(/city|m-hit|marker|pin|hit/.test(c)){
          const r=e.getBoundingClientRect(); if(r.width<1) return;
          out.push({c:c.slice(0,40), id:e.id, tag:e.tagName, x:Math.round(r.left+r.width/2), y:Math.round(r.top+r.height/2), w:Math.round(r.width), h:Math.round(r.height), t:(e.innerText||'').trim().slice(0,20), ds:e.dataset?Object.keys(e.dataset).join(','):''});
        }});
      return out.slice(0,60);}""")
    print(json.dumps(d, ensure_ascii=False, indent=0)[:4000], flush=True)
    p.report('probe-map')
    br.close()
