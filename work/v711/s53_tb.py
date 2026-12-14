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
    d = p.pg.evaluate("""()=>{const B=SK.TB; if(!B) return {none:1};
      return {keys:Object.keys(B).slice(0,60),
        units:(B.units||[]).map(u=>({id:u.id,name:u.name,side:u.side,x:u.x,y:u.y,hp:u.hp,tr:u.troops,acted:u.acted})),
        view: B.view||B.cam||B.viewBox||null, sel:B.sel||null, turn:B.turn, phase:B.phase};}""")
    print(json.dumps(d, ensure_ascii=False)[:1800], flush=True)
    br.close()
