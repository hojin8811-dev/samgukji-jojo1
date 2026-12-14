import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    p.tap_sel('#btn-capital', wait=2200, label='내 본성')
    p.tap_text('시설', wait=900, sel='#city-tabs .ct-tab', label='시설 탭')
    r = p.pg.evaluate("""()=>{const a=[...document.querySelectorAll('button')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>1&&/공터/.test(e.innerText)&&r.top>100&&r.bottom<840;}); const r=a[0].getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    p.tap_xy(r['x'], r['y'], wait=900, label='공터')
    rr = p.pg.evaluate("""()=>{const e=document.querySelector('#modal-root .build-row.rec'); const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    p.tap_xy(rr['x'], rr['y'], wait=1000, label='주점 row')
    d = p.pg.evaluate("""()=>{const out=[]; document.querySelectorAll('#modal-root .modal').forEach((m,mi)=>{
      [...m.querySelectorAll('button')].forEach(e=>{const r=e.getBoundingClientRect(); const s=getComputedStyle(e);
        out.push({mi, t:(e.innerText||'').trim().slice(0,20), x:Math.round(r.left+r.width/2), y:Math.round(r.top+r.height/2), w:Math.round(r.width), h:Math.round(r.height), vis:s.display!=='none'&&r.width>0, z:s.zIndex});});});
      const layers=[...document.querySelectorAll('#modal-root .modal-layer')].map(l=>({cls:l.className, z:getComputedStyle(l).zIndex, kids:l.querySelectorAll('.modal').length}));
      return {out, layers, dom:document.getElementById('modal-root').innerHTML.length};}""")
    print(json.dumps(d, ensure_ascii=False)[:3000], flush=True)
    br.close()
