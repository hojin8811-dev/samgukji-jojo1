import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    p.tap_sel('#btn-capital', wait=2200, label='내 본성')
    p.tap_sel('#btn-dom-advice', wait=900, label='내정 실행')
    d = p.pg.evaluate("""()=>{const m=document.querySelector('#modal-root .modal');
      const hits=[...m.querySelectorAll('*')].filter(e=>/적성/.test(e.textContent)&&!e.children.length).map(e=>e.innerHTML);
      const full=m.innerText; const i=full.indexOf('적성');
      return {hits, seg: full.slice(i-40, i+60), cityName:(SK.CITY['chengdu']||{}).name};}""")
    print(json.dumps(d, ensure_ascii=False), flush=True)
    br.close()
