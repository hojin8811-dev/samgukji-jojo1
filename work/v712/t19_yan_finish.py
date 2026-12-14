import sys, json
sys.path.insert(0, '/workspace/work/qa-v712')
import q, h
from playwright.sync_api import sync_playwright

q.ensure_serve()


def btns(p):
    return p.pg.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal')]; const m=ms[ms.length-1]; if(!m) return [];
      return [...m.querySelectorAll('button')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>1&&r.height>1;})
        .map(e=>{const r=e.getBoundingClientRect(); return {t:(e.innerText||'').trim().slice(0,26), x:Math.round(r.left+r.width/2), y:Math.round(r.top+r.height/2)};});}""")


def tap_btn(p, text, wait=900):
    for b in btns(p):
        if text in b['t']:
            return p.tap_xy(b['x'], b['y'], wait=wait, label=text)
    return None


def dialogues(p, n=25):
    for _ in range(n):
        b = btns(p)
        if not b:
            return
        go = [x for x in b if x['t'] in ('다음 ▸', '계속 ▸')]
        if not go:
            return
        p.tap_xy(go[0]['x'], go[0]['y'], wait=520, label='대사')


def tile_xy(p, x, y):
    return p.pg.evaluate("""([x,y])=>{const s=window.SKBattle.debug.tileScreen(x,y); return [s.pageX,s.pageY];}""", [x, y])


def units(p):
    return p.pg.evaluate("""()=>{const B=window.SKBattle.debug.battle;
      return {turn:B.turn, phase:B.phase, over:B.over, sel:B.sel?B.sel.name:null,
        allies:B.units.filter(u=>u.side==='ally'&&u.alive).map(u=>({n:u.name,x:u.x,y:u.y,acted:u.acted,hp:u.hp})),
        foes:B.units.filter(u=>u.side==='enemy'&&u.alive).map(u=>({n:u.name,x:u.x,y:u.y,hp:u.hp}))};}""")


def select(p, name):
    for dx, dy in ((0, -8), (0, 0), (0, -14), (6, -6), (-6, -6)):
        u = [a for a in units(p)['allies'] if a['n'] == name]
        if not u:
            return False
        xy = tile_xy(p, u[0]['x'], u[0]['y'])
        p.tap_xy(xy[0] + dx, xy[1] + dy, wait=700, label=f'{name} 탭')
        if units(p)['sel'] == name:
            return True
    return False


def step(p, name):
    """적에게 한 칸 다가간다 (가능한 방향 순서대로)."""
    st = units(p)
    me = [a for a in st['allies'] if a['n'] == name]
    if not me:
        return
    me = me[0]
    foes = st['foes']
    if not foes:
        return
    near = min(foes, key=lambda f: abs(f['x'] - me['x']) + abs(f['y'] - me['y']))
    cand = []
    if near['x'] > me['x']:
        cand += [(1, 0), (1, -1)]
    if near['x'] < me['x']:
        cand += [(-1, 0), (-1, 1)]
    if near['y'] < me['y']:
        cand += [(0, -1), (1, -1)]
    if near['y'] > me['y']:
        cand += [(0, 1), (-1, 1)]
    cand += [(1, 0), (0, -1), (-1, 0), (0, 1)]
    for dx, dy in cand:
        xy = tile_xy(p, me['x'] + dx, me['y'] + dy)
        if not (4 <= xy[0] <= 386 and 84 <= xy[1] <= 700):
            continue
        p.tap_xy(xy[0], xy[1], wait=1400, label=f'{name} 이동')
        dialogues(p, 6)
        me2 = [a for a in units(p)['allies'] if a['n'] == name]
        if me2 and (me2[0]['x'], me2[0]['y']) != (me['x'], me['y']):
            return True
    return False


with sync_playwright() as pw:
    br, ctx, p = q.boot(pw, state=True)
    p.pg.wait_for_timeout(1200)
    if q.modal_text(p):
        r = p.pg.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal')];const m=ms[ms.length-1];
          const e=[...m.querySelectorAll('button')].find(x=>(x.innerText||'').includes('이어하기')); if(!e) return null;
          const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
        if r:
            p.tap_xy(r['x'], r['y'], wait=2600, label='이어하기')
    p.pg.wait_for_timeout(1800)
    for _ in range(3):
        s = p.find_text('건너뛰기', sel='button')
        if not s:
            break
        p.tap_xy(s['x'], s['y'], wait=700, label='skip')
    p.pg.wait_for_timeout(1000)
    dialogues(p)

    for turn in range(3):
        st = units(p)
        if st['over']:
            break
        print(f"TURN {st['turn']} phase={st['phase']} allies={[(a['n'],a['x'],a['y'],a['hp']) for a in st['allies']]}", flush=True)
        for a in units(p)['allies']:
            if a['acted']:
                continue
            if not select(p, a['n']):
                print('   MISS select', a['n'], flush=True); continue
            dialogues(p, 4)
            moved = step(p, a['n'])
            print(f"   {a['n']} moved={moved}", flush=True)
            # 인접 적이면 공격
            st2 = units(p)
            me = [x for x in st2['allies'] if x['n'] == a['n']]
            if me:
                me = me[0]
                adj = [f for f in st2['foes'] if abs(f['x'] - me['x']) + abs(f['y'] - me['y']) <= 1]
                if adj:
                    xy = tile_xy(p, adj[0]['x'], adj[0]['y'])
                    p.tap_xy(xy[0], xy[1], wait=2000, label=f"공격 {adj[0]['n']}")
                    dialogues(p, 8)
                    print('   attacked', adj[0]['n'], flush=True)
        te = p.pg.evaluate("""()=>{const b=[...document.querySelectorAll('#battle-actions .act')].find(e=>/턴 종료/.test(e.innerText)); if(!b) return null;
          const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
        if te:
            p.tap_xy(te['x'], te['y'], wait=2600, label='턴 종료')
        p.pg.wait_for_timeout(2600)
        dialogues(p, 12)
        p.shot(f'32_yan_turn{turn+2}')

    print('FINAL', json.dumps(units(p), ensure_ascii=False)[:400], flush=True)
    # 자동 결산으로 끝까지
    asb = p.pg.evaluate("""()=>{const b=[...document.querySelectorAll('button')].find(e=>/자동 결산/.test(e.innerText)); if(!b) return null;
      const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    print('auto-settle', asb, flush=True)
    if asb:
        p.tap_xy(asb['x'], asb['y'], wait=4000, label='자동 결산')
    p.pg.wait_for_timeout(4000)
    for _ in range(6):
        t = q.modal_text(p)
        if '다음 ▸' in t or '계속 ▸' in t:
            dialogues(p, 8)
        p.pg.wait_for_timeout(1200)
        if q.modal_text(p) and ('승리' in q.modal_text(p) or '결산' in q.modal_text(p) or '패배' in q.modal_text(p)):
            break
    print('RESULT:', q.modal_text(p)[:400].replace('\n', ' | '), flush=True)
    print('BTNS', [b['t'] for b in btns(p)], flush=True)
    p.shot('33_yan_result')
    p.report('yan-result')
    q.save_state(ctx)
    br.close()
