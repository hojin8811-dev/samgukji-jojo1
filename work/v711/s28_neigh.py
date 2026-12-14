import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    d = p.pg.evaluate("""()=>{const out=[]; for(const k in (SK.CITY||{})){const c=SK.CITY[k]; if(/정도|정/.test(c.name)) out.push([k,c.name]);}
      const nb = SK.allNeighbors ? SK.allNeighbors('yongan').map(id=>({id, name:(SK.CITY[id]||{}).name, t:(SK.state.cities[id]||{}).troops})) : null;
      return {matches:out, nb};}""")
    print(json.dumps(d, ensure_ascii=False), flush=True)
    br.close()
