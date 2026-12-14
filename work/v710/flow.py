#!/usr/bin/env python3
"""열전(유비전) 플레이 도우미 — 표지 → 새로 시작 → 3막 유비전 → 화 열기 → 브리핑 → 출진 → 전장 조작."""
import sys, json, os
sys.path.insert(0, '/workspace/work/qa12')
import h

def skip_opening(p, tries=3):
    for _ in range(tries):
        r = p.find_text('건너뛰기', sel='button')
        if not r: break
        p.tap_xy(r['x'], r['y'], wait=650, label='skip-open')

def start_admin(p, url=None):
    url = url or f'http://127.0.0.1:{h.PORT}/index.html?admin=1'
    p.pg.goto(url, wait_until='load')
    p.pg.wait_for_timeout(2200)
    skip_opening(p)

def new_game(p, wait=1500):
    p.tap_sel('#btn-start', wait=wait, label='새로 시작')

def open_yubi(p, wait=2000):
    p.tap_sel('#sc-story-yubi', wait=wait, label='3막 유비전')

def open_chapter(p, no):
    """화 목록 핀에서 no번 화를 연다 (핀 텍스트가 숫자)."""
    r = p.pg.evaluate("""(no)=>{
      const re=new RegExp('^'+no+'(?![0-9])');
      const pins=[...document.querySelectorAll('.sy-pin')].filter(e=>re.test(e.textContent.trim()));
      if(!pins.length) return null; const r=pins[0].getBoundingClientRect();
      return {x:r.left+r.width/2,y:r.top+r.height/2};}""", no)
    if not r:
        print(f'   MISS pin {no}', flush=True); return None
    return p.tap_xy(r['x'], r['y'], wait=900, label=f'pin {no}')

def deploy(p, plan=None):
    """브리핑/대기실 화면에서 [출진] 을 누른다. plan 이 있으면 그 작전 카드를 먼저 고른다."""
    if plan:
        p.tap_text(plan, wait=600, sel='button,.plan-card,.sy-plan,div')
    for t in ('출진', '전투 시작', '⚔️ 출진'):
        r = p.find_text(t, sel='button')
        if r:
            return p.tap_xy(r['x'], r['y'], wait=1200, label='출진')
    print('   MISS 출진 button', flush=True); return None

def clear_cutin(p, tries=3):
    """시대 연표 컷인이 떠 있으면 눌러서 닫는다."""
    for _ in range(tries):
        vis = p.pg.evaluate("()=>{const b=document.getElementById('yb-eracut')||document.getElementById('dz-eracut')||document.getElementById('gs-eracut')||document.getElementById('sy-eracut'); return !!(b && !b.hidden);}")
        if not vis: return False
        p.pg.mouse.click(195, 780)
        p.pg.wait_for_timeout(700)
    return True

def open_chapter_brief(p, no, wait=900):
    """핀 → (연대기 컷인) → 브리핑 창까지. 컷인이 늦게 떠도 잡는다."""
    open_chapter(p, no)
    for _ in range(8):
        p.pg.wait_for_timeout(500)
        n = p.pg.evaluate("()=>document.querySelectorAll('#modal-root .modal').length")
        if n: return n
        clear_cutin(p)
    return p.pg.evaluate("()=>document.querySelectorAll('#modal-root .modal').length")


def skip_intro(p, times=6):
    for _ in range(times):
        r = p.find_text('건너뛰기', sel='button')
        if not r: break
        p.tap_xy(r['x'], r['y'], wait=500, label='skip')
    for _ in range(times):
        r = p.find_text('다음', sel='button')
        if not r: break
        p.tap_xy(r['x'], r['y'], wait=400, label='next')

BATTLE_STATE = """()=>{const d=window.SKBattle&&SKBattle.debug; if(!d||!d.battle) return null; const B=d.battle;
 return {turn:B.turn, phase:B.phase, over:!!B.over, sel:B.sel?B.sel.name:null, selMode:(B.sel?B.sel.acted:null),
  objective:B.objective, name:B.name, limit:B.turnLimit||0,
  allies:B.units.filter(u=>u.side==='ally').map(u=>({name:u.name,x:u.x,y:u.y,hp:Math.round(u.hp),max:u.maxHp,alive:!!u.alive,acted:!!u.acted,mp:u.mp})),
  enemies:B.units.filter(u=>u.side==='enemy').map(u=>({name:u.name,x:u.x,y:u.y,hp:Math.round(u.hp),alive:!!u.alive,boss:!!u.storyBoss})),
  busy:d.busy, anims:d.anims};}"""

def bstate(p):
    return p.pg.evaluate(BATTLE_STATE)

def tile_xy(p, x, y):
    t = p.pg.evaluate("""([x,y])=>{const t=SKBattle.debug.tileScreen(x,y); return t?{x:t.pageX,y:t.pageY}:null;}""", [x, y])
    return t

def tap_tile(p, x, y, wait=650, label=''):
    t = tile_xy(p, x, y)
    if not t:
        print(f'   MISS tile {x},{y}', flush=True); return None
    return p.tap_xy(t['x'], t['y'], wait=wait, label=label or f'tile {x},{y}')

def btns(p, tag='', maxn=40):
    b = p.pg.evaluate(r"""()=>[...document.querySelectorAll('button,.btn,a,[role=button]')].filter(e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);
      return r.width>2&&r.height>2&&s.display!=='none'&&s.visibility!=='hidden'&&r.top<innerHeight&&r.bottom>0;})
      .map(e=>{const r=e.getBoundingClientRect();return [ (e.id||e.className.toString().slice(0,14)), (e.innerText||'').trim().replace(/\s+/g,' ').slice(0,22), Math.round(r.left+r.width/2), Math.round(r.top+r.height/2)];})""")
    print(f'[{tag}] n={len(b)}', json.dumps(b[:maxn], ensure_ascii=False)[:2400], flush=True)
    return b

def tiles_of(p):
    return p.pg.evaluate("()=>{const B=SKBattle.debug.battle; return B? B.tiles.map(r=>r.slice()):null;}")

WALK = set('PRFMDSUBO')  # 이동 가능 지형(성문 G·벽 C·물 W·목책 N·함정 X·기름 I 제외)

def move_unit_toward(p, name, tx, ty, tries=6, wait=700):
    """유닛을 선택하고 목표 쪽으로 한 번 이동한다. 실제로 칸이 바뀌었는지 돌려준다."""
    st = bstate(p)
    me = next((u for u in st['allies'] if u['name'] == name and u['alive']), None)
    if not me: return {'ok': False, 'why': 'no unit'}
    tiles = tiles_of(p)
    # 부대 선택
    tap_tile(p, me['x'], me['y'], wait=450, label=f'select {name}')
    foe = {(u['x'], u['y']) for u in st['enemies'] if u['alive']}
    cand = []
    for dy in range(-5, 6):
        for dx in range(-5, 6):
            x, y = me['x'] + dx, me['y'] + dy
            if x < 0 or y < 0 or y >= len(tiles) or x >= len(tiles[0]): continue
            if tiles[y][x] not in WALK: continue
            if (x, y) in foe: continue
            if (x, y) == (me['x'], me['y']): continue
            d = abs(x - tx) + abs(y - ty)
            cand.append((d, dx * dx + dy * dy, x, y))
    cand.sort()
    for d, _, x, y in cand[:tries]:
        close_modals(p)
        tap_tile(p, x, y, wait=wait, label=f'{name}->{x},{y}')
        st2 = bstate(p)
        me2 = next((u for u in st2['allies'] if u['name'] == name), None)
        if me2 and (me2['x'], me2['y']) == (x, y):
            return {'ok': True, 'to': [x, y], 'acted': me2['acted']}
        # 선택이 풀렸으면 다시 선택
        tap_tile(p, me2['x'], me2['y'], wait=350, label='reselect')
    st3 = bstate(p)
    me3 = next((u for u in st3['allies'] if u['name'] == name), None)
    return {'ok': False, 'at': [me3['x'], me3['y']] if me3 else None}


def close_modals(p, loops=6):
    """전장 위에 뜬 장수 정보·연출 대사 창을 닫는다 (모달이 남아 있으면 다음 터치가 먹힌다)."""
    done = 0
    for _ in range(loops):
      n = p.pg.evaluate("()=>document.querySelectorAll('#modal-root .modal').length")
      if not n: return done
      r = p.pg.evaluate("""()=>{const btns=[...document.querySelectorAll('#modal-root .modal button')];
        const b=btns.find(e=>/^(다음|계속|닫기|확인|취소|그만|▶)/.test((e.innerText||'').trim())); if(!b) return null;
        const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:b.innerText.trim()};}""")
      if not r: return done
      p.pg.mouse.click(r['x'], r['y']); p.pg.wait_for_timeout(500)
      done += 1
    return done

def end_turn(p, wait=2600):
    close_modals(p)
    p.tap_sel('#btn-end-turn', wait=wait, label='턴 종료')
    return bstate(p)

def open_era(p, era_label):
    r = p.pg.evaluate("""(lab)=>{const c=[...document.querySelectorAll('.sy-era-chip')].find(e=>e.textContent.indexOf(lab)>=0);
      if(!c) return null; const b=c.getBoundingClientRect(); return {x:b.left+b.width/2,y:b.top+b.height/2};}""", era_label)
    if not r: print('   MISS era chip', era_label, flush=True); return None
    return p.tap_xy(r['x'], r['y'], wait=900, label='era '+era_label)

def open_chapter_era(p, era_label, no):
    open_era(p, era_label)
    open_chapter(p, no)
    p.pg.wait_for_timeout(600)
    clear_cutin(p)
    p.pg.wait_for_timeout(800)
    return p.pg.evaluate("()=>document.querySelectorAll('#modal-root .modal').length")

def advance_turn(p, max_tries=8, wait=2600):
    """턴을 한 번 넘긴다. 적군 페이즈·모달에 막히면 닫고 다시 누른다."""
    st = bstate(p)
    t0 = st['turn']
    for _ in range(max_tries):
        if st['over']: return st
        close_modals(p)
        st = bstate(p)
        if st['over']: return st
        if st['phase'] != 'ally':
            p.pg.wait_for_timeout(900); continue
        p.tap_sel('#btn-end-turn', wait=wait, label='턴 종료')
        st = bstate(p)
        if st['over'] or st['turn'] > t0: return st
        p.pg.wait_for_timeout(600)
    return bstate(p)
