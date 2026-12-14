import sys, json, os
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h
from playwright.sync_api import sync_playwright

h.serve()
print('PORT', h.PORT, flush=True)
with sync_playwright() as pw:
    br, ctx, p = h.new_page(pw)
    p.pg.goto(f'http://127.0.0.1:{h.PORT}/index.html?admin=1&v=279', wait_until='load')
    p.pg.wait_for_timeout(2400)
    for _ in range(3):
        r = p.find_text('건너뛰기', sel='button')
        if not r: break
        p.tap_xy(r['x'], r['y'], wait=700, label='skip')
    p.shot('10_title')
    p.geom('title')
    # 새로 시작
    p.tap_sel('#btn-start', wait=2200, label='새로 시작')
    p.shot('10_scenario')
    p.geom('scenario')
    # 시나리오 화면 버튼 목록
    btns = p.pg.evaluate("""()=>[...document.querySelectorAll('button,.sc-card,.scbn')].filter(e=>{const r=e.getBoundingClientRect();return r.width>1&&r.height>1}).map(e=>({id:e.id, cls:(e.className||'').toString().slice(0,40), t:(e.innerText||'').trim().slice(0,50)}))""")
    print('BTNS', json.dumps(btns, ensure_ascii=False)[:3000], flush=True)
    p.report('boot')
    br.close()
