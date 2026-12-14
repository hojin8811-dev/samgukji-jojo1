import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h
from playwright.sync_api import sync_playwright
h.serve()
def btns(p, tag='', maxn=60):
    b=p.pg.evaluate(r"""()=>[...document.querySelectorAll('button,.btn,a,[role=button]')].filter(e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);
      return r.width>2&&r.height>2&&s.display!=='none'&&s.visibility!=='hidden'&&r.top<innerHeight&&r.bottom>0;})
      .map(e=>{const r=e.getBoundingClientRect();return [ (e.id||e.className.toString().slice(0,14)), (e.innerText||'').trim().replace(/\s+/g,' ').slice(0,22), Math.round(r.left+r.width/2), Math.round(r.top+r.height/2)];})""")
    print(f'[{tag}] n={len(b)}', json.dumps(b[:maxn], ensure_ascii=False)[:2400], flush=True)
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    p.pg.goto(f'http://127.0.0.1:{h.PORT}/index.html?admin=1', wait_until='load')
    p.pg.wait_for_timeout(2200)
    r=p.find_text('건너뛰기', sel='button')
    if r: p.tap_xy(r['x'],r['y'],wait=700,label='skip-open')
    p.tap_sel('#btn-start', wait=1600, label='새로 시작')
    p.tap_sel('#sc-story-yubi', wait=2200, label='3막 유비전')
    btns(p,'lobby'); p.shot('f2a'); p.geom('lobby')
    p.report('lobby')
    br.close()
