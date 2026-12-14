import sys, json
sys.path.insert(0, '/workspace/work/qa-v712')
import q, h
from playwright.sync_api import sync_playwright

q.ensure_serve()

ST = """()=>{const B=window.SKBattle.debug.battle; const d=window.SKBattle.debug;
  const u=B.units.find(u=>u.side==='ally'&&u.alive);
  const ts=d.tileScreen(0,0); const c=document.getElementById('battle-canvas').getBoundingClientRect();
  return {sel:B.sel?B.sel.name:null, mode:B.mode, zoom:+ts.s.toFixed(2), canvas:[Math.round(c.left),Math.round(c.top)],
    allies:B.units.filter(u=>u.side==='ally'&&u.alive).map(u=>u.name+'@'+u.x+','+u.y+(u.acted?'*':''))};}"""


def unit_tap_xy(p, name):
    return p.pg.evaluate("""(n)=>{const d=window.SKBattle.debug; const B=d.battle; const u=B.units.find(u=>u.name===n); if(!u) return null;
      const s=d.tileScreen(u.x,u.y); return [s.pageX, s.pageY];}""", name)


def zoom(p, times=2, direction='in'):
    for _ in range(times):
        r = p.pg.evaluate("""(dir)=>{const bs=[...document.querySelectorAll('#battle-zoom button, .battle-zoom button, button')].filter(e=>{
            const t=(e.innerText||'').trim(); const a=(e.getAttribute('aria-label')||'');
            return dir==='in' ? (t==='＋'||t==='+'||/확대/.test(a)) : (t==='−'||t==='-'||/축소/.test(a));});
          const e=bs[0]; if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:(e.innerText||'').trim()};}""", direction)
        if not r:
            print('   MISS zoom btn', direction, flush=True); return False
        p.tap_xy(r['x'], r['y'], wait=700, label=f"zoom {direction}")
    return True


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
    p.pg.wait_for_timeout(1000)
    print('S0', json.dumps(p.pg.evaluate(ST), ensure_ascii=False), flush=True)

    zoom(p, 2, 'in')
    p.pg.wait_for_timeout(800)
    print('S1 zoom', json.dumps(p.pg.evaluate(ST), ensure_ascii=False), flush=True)
    p.shot('30_zoomed')

    # 엄백호 선택 — 스프라이트 위쪽(-12px)까지 훑어 본다
    ok = False
    for dx, dy in ((0, 0), (0, -8), (0, -16), (6, -6), (-6, -6), (10, 0), (-10, 0)):
        xy = unit_tap_xy(p, '엄백호')
        p.tap_xy(xy[0] + dx, xy[1] + dy, wait=800, label=f'엄백호 탭 {dx},{dy}')
        sel = p.pg.evaluate("()=>{const B=window.SKBattle.debug.battle; return B.sel?B.sel.name:null;}")
        print('   sel=', sel, flush=True)
        if sel == '엄백호':
            ok = True
            break
        # 다른 부대가 잡혔으면 선택 해제를 위해 빈 칸을 한 번 (선택은 유지되므로 그냥 계속)
    print('SELECTED', ok, flush=True)
    if ok:
        before = p.pg.evaluate("""()=>{const B=window.SKBattle.debug.battle; const u=B.units.find(u=>u.name==='엄백호'); return [u.x,u.y];}""")
        for dx, dy in ((0, -1), (1, 0), (1, -1), (0, -2)):
            tx, ty = before[0] + dx, before[1] + dy
            xy = p.pg.evaluate("""([x,y])=>{const s=window.SKBattle.debug.tileScreen(x,y); return [s.pageX,s.pageY];}""", [tx, ty])
            p.tap_xy(xy[0], xy[1], wait=1800, label=f'이동 ({tx},{ty})')
            after = p.pg.evaluate("""()=>{const B=window.SKBattle.debug.battle; const u=B.units.find(u=>u.name==='엄백호'); return [u.x,u.y];}""")
            print('   move', before, '->', after, flush=True)
            if after != before:
                print('MOVED OK', flush=True)
                break
        p.shot('31_moved')
    p.report('zoom-move')
    q.save_state(ctx)
    br.close()
