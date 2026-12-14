import sys, json
sys.path.insert(0,'/workspace/work/playtest/v710-act1-deep-qa')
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
    p.tap_xy(rr['x'], rr['y'], wait=1200, label='주점 row')
    d = p.pg.evaluate("""([text,exact])=>{const a=[...document.querySelectorAll('#modal-root .modal')];const m=a[a.length-1];
      const detail=[...m.querySelectorAll('button')].map(e=>{const t=(e.innerText||'').trim(); return {t, idx:t.indexOf(text), match: exact? t===text : t.indexOf(text)>=0};});
      return {text, exact, detail, n:a.length, lastCls:m.className};}""", ['짓기', False])
    print(json.dumps(d, ensure_ascii=False), flush=True)
    br.close()
