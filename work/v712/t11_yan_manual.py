import sys, json
sys.path.insert(0, '/workspace/work/qa-v712')
import q, h
from playwright.sync_api import sync_playwright

q.ensure_serve()


def btns(p):
    return p.pg.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal')]; const m=ms[ms.length-1]; if(!m) return [];
      return [...m.querySelectorAll('button')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>1&&r.height>1;})
        .map(e=>{const r=e.getBoundingClientRect(); return {t:(e.innerText||'').trim().slice(0,24), x:Math.round(r.left+r.width/2), y:Math.round(r.top+r.height/2), inView:r.top>=0&&r.bottom<=844};});}""")


def tap_btn(p, text, wait=1200):
    for b in btns(p):
        if text in b['t']:
            if not b['inView']:
                p.pg.evaluate("""(t)=>{const ms=[...document.querySelectorAll('#modal-root .modal')]; const m=ms[ms.length-1];
                  const e=[...m.querySelectorAll('button')].find(x=>(x.innerText||'').includes(t)); if(e) e.scrollIntoView({block:'center'});}""", text)
                p.pg.wait_for_timeout(400)
                return tap_btn(p, text, wait)
            return p.tap_xy(b['x'], b['y'], wait=wait, label=text)
    print('   MISS btn', text, [b['t'] for b in btns(p)], flush=True)
    return None


BINFO = """()=>{const t=id=>{const e=document.getElementById(id);return e?e.innerText:null};
  const d=window.SKBattle&&SKBattle.debug; const B=d&&d.battle;
  return {name:t('battle-name'), turn:t('battle-turn'), phase:t('battle-phase'), ally:t('count-ally'), enemy:t('count-enemy'),
    sel: B&&B.sel? B.sel.name : null, mode: B?B.mode:null,
    objs: B? (B.objs||[]).map(o=>o.kind+'@'+o.x+','+o.y+(o.done?'(done)':'')+(o.known?'(known)':'')) : null,
    units: B? B.units.filter(u=>u.alive).map(u=>u.side+':'+u.name+' '+u.hp+'/'+u.maxHp+' @'+u.x+','+u.y+(u.acted?'(acted)':'')) : null};}"""

with sync_playwright() as pw:
    br, ctx, p = q.boot(pw, state=True)
    p.pg.wait_for_timeout(1000)
    print('MODAL', q.modal_text(p)[:120].replace('\n', ' | '), flush=True)
    print('BTNS', [b['t'] for b in btns(p)], flush=True)
    tap_btn(p, '이어하기', 2800)
    p.pg.wait_for_timeout(1800)
    for _ in range(3):
        s = p.find_text('건너뛰기', sel='button')
        if not s:
            break
        p.tap_xy(s['x'], s['y'], wait=700, label='skip')
    p.pg.wait_for_timeout(1200)
    print('ACTIVE', p.pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(e=>e.id)"), flush=True)
    print('B0', json.dumps(p.pg.evaluate(BINFO), ensure_ascii=False)[:900], flush=True)
    p.shot('18_yan_field')

    # ── 수동 조작: 엄백호 선택 → 이동 → (닿으면) 공격
    d = p.pg.evaluate("""()=>{const d=window.SKBattle.debug; const B=d.battle;
      const u=B.units.find(u=>u.side==='ally'&&u.alive&&!u.acted);
      const s=d.tileScreen(u.x,u.y);
      return {name:u.name, x:s.pageX, y:s.pageY, mx:u.x, my:u.y};}""")
    print('SELECT', d, flush=True)
    p.tap_xy(d['x'], d['y'], wait=900, label=f"부대 {d['name']}")
    reach = p.pg.evaluate("""()=>{const d=window.SKBattle.debug; const B=d.battle;
      const t=(B.reachTiles||B.moveTiles||[]); if(!t.length) return null;
      // 적에게 가장 가까운 칸
      const foes=B.units.filter(u=>u.side==='enemy'&&u.alive);
      let best=null, bd=999;
      t.forEach(c=>{ const cell=c.x!=null?c:c; foes.forEach(f=>{const dd=Math.abs(f.x-cell.x)+Math.abs(f.y-cell.y); if(dd<bd){bd=dd;best=cell;}});});
      if(!best) return null; const s=d.tileScreen(best.x,best.y);
      return {x:s.pageX,y:s.pageY,mx:best.x,my:best.y,dist:bd};}""")
    print('MOVE TARGET', reach, flush=True)
    if reach:
        p.tap_xy(reach['x'], reach['y'], wait=1600, label='이동')
        p.shot('19_yan_moved')
    print('AFTER MOVE', json.dumps(p.pg.evaluate(BINFO), ensure_ascii=False)[:600], flush=True)

    # ── 기믹 칸(기름통/함정) 실제 터치 → 안내 창
    gim = p.pg.evaluate("""()=>{const d=window.SKBattle.debug; const B=d.battle;
      const o=(B.objs||[]).find(o=>(o.kind==='oil'||o.kind==='trap'||o.kind==='granary')&&!o.done);
      if(!o) return null; const s=d.tileScreen(o.x,o.y); return {kind:o.kind, x:s.pageX,y:s.pageY,mx:o.x,my:o.y};}""")
    print('GIMMICK', gim, flush=True)
    if gim:
        p.tap_xy(gim['x'], gim['y'], wait=1300, label=f"기믹 {gim['kind']}")
        print('GIMMICK PANEL:', q.modal_text(p)[:260].replace('\n', ' | '), flush=True)
        p.shot('20_yan_gimmick')
        tap_btn(p, '닫기', 900)
    p.report('yan-manual')
    q.save_state(ctx)
    br.close()
