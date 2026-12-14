import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = h.new_page(pw)
    p.pg.goto(f'http://127.0.0.1:{g.PORT}/index.html?admin=1&v=280', wait_until='load')
    p.pg.wait_for_timeout(2400)
    for _ in range(3):
        r=p.find_text('건너뛰기', sel='button')
        if not r: break
        p.tap_xy(r['x'],r['y'],wait=600,label='skip')
    p.tap_sel('#btn-start', wait=2200, label='새로 시작')
    rr = p.pg.evaluate("""()=>{const e=document.getElementById('sc-story-dongzhuo'); e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    p.tap_xy(rr['x'], rr['y'], wait=2600, label='4막 카드')
    p.pg.wait_for_timeout(1500)
    p.pg.mouse.click(195,790); p.pg.wait_for_timeout(600)
    d = p.pg.evaluate("""()=>{const out=[];
      document.querySelectorAll('#screen-dongzhuo *').forEach(e=>{const ds=e.dataset||{}; if(ds.ch||ds.part||ds.idx){out.push({tag:e.tagName, cls:(e.className||'').toString().slice(0,30), ch:ds.ch||null, part:ds.part||null, t:(e.innerText||'').trim().replace(/\\n/g,' ').slice(0,30)});}});
      const tabs=[...document.querySelectorAll('.sy-tabs button')].map(e=>e.innerText);
      return {out:out.slice(0,40), n:out.length, tabs};}""")
    print(json.dumps(d, ensure_ascii=False)[:2500], flush=True)
    p.shot('98_dz_dom')
    br.close()
