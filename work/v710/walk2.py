import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h
from playwright.sync_api import sync_playwright
h.serve()
def btns(p, tag=''):
    b=p.pg.evaluate(r"""()=>[...document.querySelectorAll('button,.btn,a,[role=button]')].filter(e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);
      return r.width>2&&r.height>2&&s.display!=='none'&&s.visibility!=='hidden'&&r.top<innerHeight&&r.bottom>0;})
      .map(e=>{const r=e.getBoundingClientRect();return [ (e.id||e.className.toString().slice(0,18)), (e.innerText||'').trim().replace(/\s+/g,' ').slice(0,26), Math.round(r.left+r.width/2), Math.round(r.top+r.height/2)];})""")
    print(f'[{tag}] BUTTONS:', json.dumps(b, ensure_ascii=False)[:1800], flush=True)
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    p.pg.goto(f'http://127.0.0.1:{h.PORT}/index.html?admin=1', wait_until='load')
    p.pg.wait_for_timeout(2500)
    print('opening imgs:', p.pg.evaluate(r"""()=>[...document.querySelectorAll('#screen-title img, .opening img, img')].slice(0,8).map(i=>({src:i.getAttribute('src'),nw:i.naturalWidth,cls:i.className.toString().slice(0,30)}))"""), flush=True)
    p.tap_sel('#op-skip', wait=1200, label='op-skip')
    p.geom('after-skip'); btns(p,'title'); p.shot('w1_title')
    p.report('title')
    br.close()
