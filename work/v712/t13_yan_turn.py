import sys, json
sys.path.insert(0, '/workspace/work/qa-v712')
import q, h
from playwright.sync_api import sync_playwright

q.ensure_serve()


def btns(p):
    return p.pg.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal')]; const m=ms[ms.length-1]; if(!m) return [];
      return [...m.querySelectorAll('button')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>1&&r.height>1;})
        .map(e=>{const r=e.getBoundingClientRect(); return {t:(e.innerText||'').trim().slice(0,24), x:Math.round(r.left+r.width/2), y:Math.round(r.top+r.height/2)};});}""")


def tap_btn(p, text, wait=1000):
    for b in btns(p):
        if text in b['t']:
            return p.tap_xy(b['x'], b['y'], wait=wait, label=text)
    print('   MISS btn', text, [b['t'] for b in btns(p)], flush=True)
    return None


def dialogues(p, n=25):
    """전장 대사·컷인 창(다음 ▸ / 계속 ▸)을 끝까지 넘긴다."""
    for _ in range(n):
        b = btns(p)
        if not b:
            return 0
        go = [x for x in b if x['t'] in ('다음 ▸', '계속 ▸', '계속', '다음')]
        if not go:
            return 0
        p.tap_xy(go[0]['x'], go[0]['y'], wait=550, label='대사 넘김')
    return 0


BINFO = """()=>{const t=id=>{const e=document.getElementById(id);return e?e.innerText:null};
  const d=window.SKBattle&&SKBattle.debug; const B=d&&d.battle;
  return {name:t('battle-name'), turn:t('battle-turn'), phase:t('battle-phase'), ally:t('count-ally'), enemy:t('count-enemy'),
    sel: B&&B.sel? B.sel.name : null, over: B?B.over:null,
    units: B? B.units.filter(u=>u.alive).map(u=>u.side+':'+u.name+' '+u.hp+' @'+u.x+','+u.y+(u.acted?'*':'')) : null};}"""

TILE = """([x,y])=>{const d=window.SKBattle.debug; const s=d.tileScreen(x,y); return {x:s.pageX,y:s.pageY};}"""


def first_ally(p):
    return p.pg.evaluate("""()=>{const d=window.SKBattle.debug; const B=d.battle;
      const u=B.units.find(u=>u.side==='ally'&&u.alive&&!u.acted) || B.units.find(u=>u.side==='ally'&&u.alive);
      if(!u) return null; const s=d.tileScreen(u.x,u.y); return {name:u.name,x:s.pageX,y:s.pageY,mx:u.x,my:u.y};}""")


def pos_of(p, name):
    return p.pg.evaluate("""(n)=>{const B=window.SKBattle.debug.battle; const u=B.units.find(u=>u.name===n); return u?{x:u.x,y:u.y,hp:u.hp,acted:!!u.acted}:null;}""", name)


with sync_playwright() as pw:
    br, ctx, p = q.boot(pw, state=True)
    p.pg.wait_for_timeout(1200)
    if q.modal_text(p):
        tap_btn(p, '이어하기', 2800)
    p.pg.wait_for_timeout(1500)
    for _ in range(3):
        s = p.find_text('건너뛰기', sel='button')
        if not s:
            break
        p.tap_xy(s['x'], s['y'], wait=700, label='skip')
    p.pg.wait_for_timeout(1000)
    dialogues(p)
    print('ACTIVE', p.pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(e=>e.id)"), flush=True)
    print('B0', json.dumps(p.pg.evaluate(BINFO), ensure_ascii=False)[:500], flush=True)

    a = first_ally(p)
    print('ALLY', a, flush=True)
    p.tap_xy(a['x'], a['y'], wait=900, label=f"부대 {a['name']}")
    dialogues(p, 5)
    for dx, dy in ((1, 0), (0, -1), (1, -1), (0, 1), (2, 0)):
        pos = pos_of(p, a['name'])
        if not pos:
            break
        tp = p.pg.evaluate(TILE, [pos['x'] + dx, pos['y'] + dy])
        if not (4 <= tp['x'] <= 386 and 80 <= tp['y'] <= 830):
            print('  off-screen', dx, dy, {k: round(v) for k, v in tp.items()}, flush=True); continue
        p.tap_xy(tp['x'], tp['y'], wait=1500, label=f'이동 {dx},{dy}')
        dialogues(p, 8)
        pos2 = pos_of(p, a['name'])
        print('  move', (pos['x'], pos['y']), '->', (pos2['x'], pos2['y']), flush=True)
        if (pos2['x'], pos2['y']) != (pos['x'], pos['y']):
            break
    p.shot('22_yan_moved')

    # 기믹 안내 — 화면 안 기름통/함정
    gim = p.pg.evaluate("""()=>{const d=window.SKBattle.debug; const B=d.battle; const out=[];
      (B.objs||[]).forEach(o=>{ if(o.done) return; const s=d.tileScreen(o.x,o.y);
        if(s.pageX>10&&s.pageX<380&&s.pageY>90&&s.pageY<790) out.push({kind:o.kind,x:s.pageX,y:s.pageY}); });
      return out;}""")
    print('GIMMICKS', gim, flush=True)
    for g in gim[:2]:
        p.tap_xy(g['x'], g['y'], wait=1200, label=f"기믹 {g['kind']}")
        txt = q.modal_text(p)
        print('  panel:', txt[:150].replace('\n', ' | '), flush=True)
        if txt:
            p.shot(f"23_yan_gim_{g['kind']}")
            tap_btn(p, '닫기', 800)
            tap_btn(p, '다음 ▸', 800)
            dialogues(p, 6)

    # 턴 종료 → 적 페이즈
    te = p.pg.evaluate("""()=>{const b=[...document.querySelectorAll('#battle-actions .act')].find(e=>/턴 종료/.test(e.innerText)); if(!b) return null;
      const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    p.tap_xy(te['x'], te['y'], wait=2400, label='턴 종료')
    p.pg.wait_for_timeout(2200)
    dialogues(p, 10)
    print('AFTER TURN', json.dumps(p.pg.evaluate(BINFO), ensure_ascii=False)[:600], flush=True)
    p.shot('24_yan_turn2')
    p.report('yan-turn2')
    q.save_state(ctx)
    br.close()
