import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
def dump(p, tag, n=16):
    b=p.pg.evaluate(r"""()=>[...document.querySelectorAll('button,.row,.pick,.tgt,.unit-pick,.deploy-row,.sy-card')].filter(e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);
      return r.width>2&&r.height>2&&s.display!=='none'&&s.visibility!=='hidden'&&r.top<innerHeight&&r.bottom>0;})
      .map(e=>{const r=e.getBoundingClientRect();return [ (e.id||e.className.toString().slice(0,12)), (e.innerText||e.title||'').trim().replace(/\s+/g,' ').slice(0,26), Math.round(r.left+r.width/2), Math.round(r.top+r.height/2)];})""")
    print(f'[{tag}]', json.dumps(b[:n], ensure_ascii=False)[:1300], flush=True)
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
    p.tap_text('출진', sel='button,.row', wait=1600, label='출진')
    dump(p,'출진-1'); p.shot('a1_sortie1')
    # 이웃 성 목록에서 첫 후보
    cand=p.pg.evaluate("""()=>{const rows=[...document.querySelectorAll('.tgt,.target-row,.city-target,.row')].filter(e=>/전력|수비|정찰/.test(e.innerText||''));
      if(!rows.length) return null; const r=rows[0].getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:rows[0].innerText.slice(0,40)};}""")
    print('target', cand)
    if cand: p.tap_xy(cand['x'],cand['y'],wait=1600,label='목표 성')
    dump(p,'출진-2'); p.shot('a1_sortie2')
    p.report('act1-sortie')
    br.close()
