import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    if g.modals(p): g.tap_last(p,'이어하기',1800)
    p.pg.wait_for_timeout(800)
    d = p.pg.evaluate("""()=>{const out={};
      try{ out.battleKeys = Object.keys(SK).filter(k=>/battle|Battle|B$/i.test(k)).slice(0,30);}catch(e){out.e1=String(e);}
      try{ out.glob = Object.keys(window).filter(k=>/^(B|SK|GAME|APP)$/.test(k));}catch(e){}
      try{ const c=document.getElementById('battle-canvas'); out.canvas={w:c.width,h:c.height,css:[c.getBoundingClientRect().width,c.getBoundingClientRect().height]};}catch(e){}
      return out;}""")
    print(json.dumps(d, ensure_ascii=False), flush=True)
    br.close()
