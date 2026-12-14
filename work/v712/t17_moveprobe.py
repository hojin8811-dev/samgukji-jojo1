import sys, json
sys.path.insert(0, '/workspace/work/qa-v712')
import q, h
from playwright.sync_api import sync_playwright

q.ensure_serve()

ST = """()=>{const B=window.SKBattle.debug.battle; const d=window.SKBattle.debug;
  const u=B.units.find(u=>u.side==='ally'&&u.alive);
  return {sel:B.sel?B.sel.name:null, mode:B.mode, phase:B.phase, intro:B.introDone, busy:d.busy,
    turn:B.turn, u:{n:u.name,x:u.x,y:u.y,acted:u.acted,mov:u.mov},
    cam:{s:+d.tileScreen(0,0).s.toFixed(2), x:+d.tileScreen(0,0).cam.x.toFixed(1), y:+d.tileScreen(0,0).cam.y.toFixed(1)},
    ts015:(()=>{const s=d.tileScreen(0,15);return [Math.round(s.pageX),Math.round(s.pageY)];})()};}"""

with sync_playwright() as pw:
    br, ctx, p = q.boot(pw, state=True)
    p.pg.wait_for_timeout(1200)
    if q.modal_text(p):
        r = p.pg.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal')];const m=ms[ms.length-1];
          const e=[...m.querySelectorAll('button')].find(x=>(x.innerText||'').includes('이어하기')); if(!e) return null;
          const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
        if r:
            p.tap_xy(r['x'], r['y'], wait=2600, label='이어하기')
    p.pg.wait_for_timeout(2000)
    for _ in range(3):
        s = p.find_text('건너뛰기', sel='button')
        if not s:
            break
        p.tap_xy(s['x'], s['y'], wait=700, label='skip')
    p.pg.wait_for_timeout(1200)
    print('S0', json.dumps(p.pg.evaluate(ST), ensure_ascii=False), flush=True)

    s = p.pg.evaluate(ST)
    p.tap_xy(s['ts015'][0], s['ts015'][1], wait=1000, label='부대 탭')
    print('S1 after select', json.dumps(p.pg.evaluate(ST), ensure_ascii=False), flush=True)
    p.shot('28_select')

    for tx, ty in ((1, 15), (2, 15), (3, 15), (2, 14)):
        s = p.pg.evaluate(ST)
        o = p.pg.evaluate("""()=>{const r=document.getElementById('battle-canvas').getBoundingClientRect(); return {x:0,y:0};}""")
        t = p.pg.evaluate("""([x,y])=>{const s=window.SKBattle.debug.tileScreen(x,y); return [s.pageX,s.pageY];}""", [tx, ty])
        print(f'  tap tile ({tx},{ty}) at {[round(v) for v in t]}', flush=True)
        p.tap_xy(t[0], t[1], wait=2000, label=f'이동 {tx},{ty}')
        print('   after', json.dumps(p.pg.evaluate(ST), ensure_ascii=False), flush=True)
    p.shot('29_move')
    p.report('move-probe')
    br.close()
