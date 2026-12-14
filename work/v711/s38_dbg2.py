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
    d = p.pg.evaluate("""()=>{const a=[...document.querySelectorAll('#modal-root .modal')]; const m=a[a.length-1];
      const bs=[...m.querySelectorAll('button')].map(e=>{const r=e.getBoundingClientRect(); return {t:(e.innerText||'').trim().slice(0,20), x:Math.round(r.left+r.width/2), y:Math.round(r.top+r.height/2)};});
      const hit=[...m.querySelectorAll('button')].filter(e=>(e.innerText||'').trim().indexOf('짓기')>=0).map(e=>{const r=e.getBoundingClientRect(); return {t:e.innerText.trim(), x:r.left+r.width/2, y:r.top+r.height/2};});
      return {n:a.length, bs, hit};}""")
    print(json.dumps(d, ensure_ascii=False), flush=True)
    res = g.tap_last(p, '짓기', wait=1500)
    print('tap_last res', res, flush=True)
    print('MODALS', [m['t'] for m in g.modals(p)], flush=True)
    g.dump(p,'built?')
    br.close()
