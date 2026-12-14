import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
def dump(p, tag, n=18):
    b=p.pg.evaluate(r"""()=>[...document.querySelectorAll('button,.row,.pick,.tgt,.unit-pick,.deploy-row')].filter(e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);
      return r.width>2&&r.height>2&&s.display!=='none'&&s.visibility!=='hidden'&&r.top<innerHeight&&r.bottom>0;})
      .map(e=>{const r=e.getBoundingClientRect();return [ (e.id||e.className.toString().slice(0,12)), (e.innerText||e.title||'').trim().replace(/\s+/g,' ').slice(0,26), Math.round(r.left+r.width/2), Math.round(r.top+r.height/2)];})""")
    print(f'[{tag}]', json.dumps(b[:n], ensure_ascii=False)[:1400], flush=True)
    return b
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    p.pg.goto(f'http://127.0.0.1:{h.PORT}/index.html', wait_until='load')
    p.pg.wait_for_timeout(2400)
    for _ in range(2):
        r=p.find_text('건너뛰기', sel='button')
        if r: p.tap_xy(r['x'],r['y'],wait=600,label='skip-open')
    p.tap_sel('#btn-start', wait=2000, label='새로 시작')
    r=p.pg.evaluate("()=>{const b=[...document.querySelectorAll('.scbn')].find(e=>/1막/.test(e.innerText)); const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}")
    p.tap_xy(r['x'],r['y'],wait=2200,label='1막')
    p.tap_sel('.fx-card.reco', wait=2400, label='유비군')
    p.tap_text('이 세력으로 시작', sel='button', wait=2600, label='시작')
    r=p.find_text('난투 시작', sel='button')
    if r: p.tap_xy(r['x'],r['y'],wait=2600,label='난투')
    r=p.find_text('내 본성', sel='button'); p.tap_xy(r['x'],r['y'],wait=2400,label='본성')
    r=p.find_text('건너뛰기', sel='button')
    if r: p.tap_xy(r['x'],r['y'],wait=800,label='tut skip')
    p.tap_sel('.cmd.sortie', wait=1300, label='군사')
    p.tap_text('징병', sel='button,.row', wait=1500, label='징병')
    dump(p,'징병창'); p.shot('a1_recruit')
    p.report('act1-recruit')
    br.close()
