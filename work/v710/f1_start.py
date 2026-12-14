import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h
from playwright.sync_api import sync_playwright
h.serve()
def btns(p, tag=''):
    b=p.pg.evaluate(r"""()=>[...document.querySelectorAll('button,.btn,a,[role=button],.hs-pin,.yard-b')].filter(e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);
      return r.width>2&&r.height>2&&s.display!=='none'&&s.visibility!=='hidden'&&r.top<innerHeight&&r.bottom>0;})
      .map(e=>{const r=e.getBoundingClientRect();return [ (e.id||e.className.toString().slice(0,16)), (e.innerText||'').trim().replace(/\s+/g,' ').slice(0,24), Math.round(r.left+r.width/2), Math.round(r.top+r.height/2)];})""")
    print(f'[{tag}]', json.dumps(b, ensure_ascii=False)[:1900], flush=True)
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    p.pg.goto(f'http://127.0.0.1:{h.PORT}/index.html?admin=1', wait_until='load')
    p.pg.wait_for_timeout(2500)
    for _ in range(4):
        r=p.find_text('건너뛰기', sel='button'); 
        if not r: break
        p.tap_xy(r['x'],r['y'],wait=700,label='skip-open')
    btns(p,'title')
    p.tap_sel('#btn-start', wait=1800, label='새로 시작')
    btns(p,'after-start'); p.shot('f1a')
    p.geom('after-start')
    for t in ('건너뛰기','닫기','확인'):
        r=p.find_text(t, sel='button')
        if r: p.tap_xy(r['x'],r['y'],wait=900,label='close:'+t); break
    btns(p,'after-close'); p.shot('f1b')
    p.report('flow1')
    br.close()
