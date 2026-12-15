#!/usr/bin/env python3
"""v7.14 — 라이브 390×844 손터치 검증(함정 좌표 수정 2화).

① 2막 4화 「빈집을 노려라!」(yan_04) — 함정이 복병 등장 칸에서 빠졌는지.
   개전에 부대가 함정 칸에 서지 않고, 6턴 역매복이 와도 복병이 함정 위에 나타나지 않으며,
   1턴부터 적이 함정을 밟지 않는지 60ms 샘플링으로 본다.
② 4막 19화 「왕윤의 연환계」(dz_19) — 작전 '연못 우회'를 손으로 골라 출진했을 때
   아군이 함정 칸(옛 9,5)에서 시작하지 않는지.

BASE=live|local · VQ=283
"""
import os, sys, json, time
SHOT = os.environ.get('QA_SHOT', '/workspace/work/qa-v714/shots')
os.environ['QA_SHOT'] = SHOT
os.makedirs(SHOT, exist_ok=True)
sys.path.insert(0, '/workspace/work/qa-v712')
import h
h.SHOT = SHOT

BASE = os.environ.get('BASE', 'live')
V = os.environ.get('VQ', '283')
ROOT = os.environ.get('ROOT', '/workspace/repos/jojo-traps')
if BASE == 'local':
    port = int(os.environ.get('PORT', '8841'))
    h.serve(root=ROOT, port=port)
    URL = f'http://127.0.0.1:{port}/index.html?admin=1&v={V}'
else:
    URL = f'https://hojin8811-dev.github.io/samgukji-jojo1/?admin=1&v={V}'

from playwright.sync_api import sync_playwright


def btns(p):
    return p.pg.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal')]; const m=ms[ms.length-1]; if(!m) return [];
      return [...m.querySelectorAll('button')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>1&&r.height>1;})
        .map(e=>{const r=e.getBoundingClientRect(); return {t:(e.innerText||'').trim().slice(0,40), x:Math.round(r.left+r.width/2), y:Math.round(r.top+r.height/2)};});}""")


def tap_btn(p, text, wait=1400):
    for b in btns(p):
        if text in b['t']:
            return p.tap_xy(b['x'], b['y'], wait=wait, label=text)
    print('   MISS', text, [b['t'] for b in btns(p)], flush=True)
    return None


def modal(p):
    return p.pg.evaluate("()=>{const ms=[...document.querySelectorAll('#modal-root .modal')]; const m=ms[ms.length-1]; return m? m.innerText : ''}")


STATE = """()=>{const d=window.SKBattle&&SKBattle.debug; const B=d&&d.battle; if(!B) return null;
  return {turn:B.turn, limit:B.turnLimit, plan:(B.storyPlanApplied||{}).id||B.planId||null,
    traps:(B.objs||[]).filter(o=>o.kind==='trap').map(o=>[o.x,o.y,o.done?1:0,o.known?1:0]),
    trapN:B.trapN||0, lastTrap:B.lastTrap||null,
    units:B.units.filter(u=>u.alive).map(u=>[u.side[0],u.x,u.y,u.name,u.cls])};}"""

SAMPLE = """()=>{window.__s=[]; clearInterval(window.__st); window.__st=setInterval(()=>{
   try{const d=window.SKBattle&&SKBattle.debug; const B=d&&d.battle; if(!B) return;
     window.__s.push({t:B.turn, u:B.units.filter(x=>x.alive).map(x=>[x.side[0],x.x,x.y,x.name]),
       tr:(B.objs||[]).filter(o=>o.kind==='trap').map(o=>[o.x,o.y,o.done?1:0]),
       tn:B.trapN||0, lt:B.lastTrap||null});}catch(e){}},60); return true;}"""


def enter_chapter(p, card, chid, plan_text=None):
    for _ in range(3):
        r = p.find_text('건너뛰기', sel='button')
        if not r:
            break
        p.tap_xy(r['x'], r['y'], wait=650, label='skip-opening')
    print('  VER', p.pg.evaluate("()=>{const e=document.getElementById('title-ver');return e?e.innerText:null}"), flush=True)
    p.tap_sel('#btn-start', wait=2600, label='새로 시작')
    for _ in range(3):
        m = modal(p)
        if m and ('시작' in m or '새로' in m):
            tap_btn(p, '시작', 2400)
        else:
            break
    c = p.pg.evaluate("""(id)=>{const e=document.getElementById(id); if(!e) return null; e.scrollIntoView({block:'center'});
      const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:e.innerText.slice(0,40)};}""", card)
    print('  CARD', c, flush=True)
    if not c:
        return False
    p.tap_xy(c['x'], c['y'], wait=3200, label='막 카드')
    p.pg.wait_for_timeout(1500)
    print('  LOBBY', modal(p)[:120].replace('\n', ' | '), flush=True)
    for _ in range(3):
        if not modal(p):
            break
        tap_btn(p, '닫기', 700)
    # 관리자 DEV 전체 열기(앞 화 미클리어 화도 손으로 열 수 있게) — 화면의 단추를 직접 누른다
    dev = p.pg.evaluate("""()=>{const ids=['sy-dev','yb-dev','dz-dev','gs-dev'];
      for (const id of ids){const e=document.getElementById(id); if(e && !e.hidden && e.getBoundingClientRect().width>1){
        e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect();
        return {id, x:r.left+r.width/2, y:r.top+r.height/2, on:e.classList.contains('on')};}}
      return null;}""")
    print('  DEV', dev, flush=True)
    if dev and not dev['on']:
        p.tap_xy(dev['x'], dev['y'], wait=1400, label='DEV 전체 열기')
    ch = p.pg.evaluate("""(id)=>{const e=document.querySelector('.sy-ch-go[data-ch="'+id+'"]')||document.querySelector('button[data-ch="'+id+'"]');
      if(!e) return null; e.scrollIntoView({block:'center'});
      const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:e.innerText.trim().slice(0,60)};}""", chid)
    print('  CH', ch, flush=True)
    if not ch:
        return False
    p.tap_xy(ch['x'], ch['y'], wait=1800, label=chid)
    for _ in range(12):
        p.pg.wait_for_timeout(700)
        if modal(p):
            break
        # 시대 컷인·대사가 먼저 뜨면 눌러서 넘긴다
        p.pg.mouse.click(195, 720)
        p.pg.wait_for_timeout(300)
    print('  BRIEF', modal(p)[:300].replace('\n', ' | '), flush=True)
    print('  BRIEF BUTTONS', [b['t'] for b in btns(p)], flush=True)
    p.shot(f'{TAG}_{chid}_brief')
    if plan_text:
        tap_btn(p, plan_text, 1100)
        print('  PLAN PICKED', plan_text, flush=True)
        p.shot(f'{TAG}_{chid}_plan')
    tap_btn(p, '출진', 3200)
    p.pg.wait_for_timeout(1800)
    for _ in range(6):
        s = p.find_text('건너뛰기', sel='button')
        if not s:
            break
        p.tap_xy(s['x'], s['y'], wait=600, label='skip-lines')
    return True


def verify_yan04(pw):
    print('=== ① 엄백호전 4화 「빈집을 노려라!」', flush=True)
    br, ctx, p = h.new_page(pw)
    p.pg.goto(URL, wait_until='load')
    p.pg.wait_for_timeout(2800)
    ok = enter_chapter(p, 'sc-story-yan', 'yan_04')
    if not ok:
        p.shot(TAG + '_yan04_fail'); p.report(TAG + ' yan04'); br.close(); return None
    st = p.pg.evaluate(STATE)
    if not st:
        print('  전장이 열리지 않음', flush=True); p.shot(TAG + '_yan04_nobattle'); br.close(); return None
    p.shot(TAG + '_yan04_start')
    traps = {(x, y) for (x, y, d, k) in st['traps']}
    print('  start: turn', st['turn'], 'plan', st['plan'], flush=True)
    print('  traps', sorted(traps), flush=True)
    print('  units', st['units'], flush=True)
    on = [u for u in st['units'] if (u[1], u[2]) in traps]
    print('  ▶ 개전에 함정 칸에 선 부대', on if on else '없음 (0)', flush=True)
    res = {'chapter': 'yan_04', 'start_turn': st['turn'], 'traps': sorted(traps), 'on_trap_at_start': on,
           'units': st['units'], 'trap_at_10_9': (10, 9) in traps,
           'trap_at_9_8_gone': (9, 8) not in traps}
    # 6턴 역매복까지 자동으로 돌린다
    p.pg.evaluate(SAMPLE)
    p.tap_sel('button[data-act="auto"]', wait=1200, label='자동')
    def advance_dialog(p):
        """전장 대사(복병 기습·역정찰)가 뜨면 [다음▸]을 손으로 눌러 넘긴다."""
        b = p.pg.evaluate("""()=>{const d=document.querySelector('#dlg-layer .dlg-next, #battle-dlg .dlg-next, .dlg-card .dlg-next, button.dlg-next');
          if(!d) return null; const r=d.getBoundingClientRect(); if(r.width<2) return null;
          return {x:r.left+r.width/2, y:r.top+r.height/2, t:(d.innerText||'').trim().slice(0,12)};}""")
        if not b:
            b = p.find_text('다음', sel='button')
        if b:
            p.tap_xy(b['x'], b['y'], wait=420, label='다음')
            return True
        return False

    t0 = time.time()
    amb_seen = []
    while time.time() - t0 < 250:
        p.pg.wait_for_timeout(1200)
        advance_dialog(p)
        s = p.pg.evaluate("""()=>{const d=window.SKBattle&&SKBattle.debug; const B=d&&d.battle; if(!B) return null;
          return {t:B.turn, over:!!B.over, amb:B.units.filter(u=>u.alive&&u.side==='enemy'&&/복병/.test(u.name)).map(u=>[u.x,u.y,u.name])};}""")
        if s and s['amb'] and not amb_seen:
            amb_seen = s['amb']
            p.shot(TAG + '_yan04_ambush')
            print('  ▶ 복병 등장', s['amb'], '턴', s['t'], flush=True)
        if not s or s['over'] or (amb_seen and s['t'] >= 7):
            break
    samples = p.pg.evaluate("()=>window.__s||[]")
    p.shot(TAG + '_yan04_after')
    # 적이 (살아 있는) 함정 칸에 선 샘플
    bad, amb, springs = [], [], []
    prev, lastTrapSeen = {}, None
    for s in samples:
        live = {(x, y) for (x, y, d) in s['tr'] if not d}
        for u in s['u']:
            key = u[3]
            pos = (u[1], u[2])
            if u[0] == 'e' and pos in live:
                bad.append({'turn': s['t'], 'unit': key, 'xy': list(pos)})
            if u[0] == 'e' and key not in prev:
                amb.append({'turn': s['t'], 'unit': key, 'xy': list(pos), 'on_trap': pos in live})
            prev[key] = pos
        lt = s['lt']
        if lt and (not lastTrapSeen or (lt.get('turn'), lt.get('x'), lt.get('y'), lt.get('name')) != lastTrapSeen):
            lastTrapSeen = (lt.get('turn'), lt.get('x'), lt.get('y'), lt.get('name'))
            springs.append(lt)
    res.update({'ambush_units': amb_seen, 'samples': len(samples), 'turns_seen': max([s['t'] for s in samples], default=0),
                'enemy_on_live_trap': bad, 'enemy_first_seen': amb,
                'trapN': samples[-1]['tn'] if samples else None,
                'lastTrap': samples[-1]['lt'] if samples else None, 'springs': springs})
    print('  ▶ 함정 발동', springs, flush=True)
    print('  ▶ 샘플', len(samples), '· 본 턴', res['turns_seen'], flush=True)
    print('  ▶ 적이 살아 있는 함정 칸에 선 샘플', len(bad), bad[:6], flush=True)
    print('  ▶ 적 부대가 처음 보인 자리', [(a['unit'], a['xy'], a['on_trap']) for a in amb][:12], flush=True)
    print('  ▶ trapN', res['trapN'], 'lastTrap', res['lastTrap'], flush=True)
    p.report(TAG + ' yan04')
    res['console_errors'] = p.errs[:10]
    res['http_4xx'] = [f'{s} {u}' for (s, u) in p.reqs if s >= 400][:10]
    br.close()
    return res


def verify_dz19(pw):
    print('=== ② 동탁전 19화 「왕윤의 연환계」 — 작전 연못 우회', flush=True)
    br, ctx, p = h.new_page(pw)
    p.pg.goto(URL, wait_until='load')
    p.pg.wait_for_timeout(2800)
    ok = enter_chapter(p, 'sc-story-dongzhuo', 'dz_19', plan_text='연못 우회')
    if not ok:
        p.shot(TAG + '_dz19_fail'); p.report(TAG + ' dz19'); br.close(); return None
    st = p.pg.evaluate(STATE)
    if not st:
        print('  전장이 열리지 않음', flush=True); p.shot(TAG + '_dz19_nobattle'); br.close(); return None
    p.shot(TAG + '_dz19_start')
    traps = {(x, y) for (x, y, d, k) in st['traps']}
    allies = [u for u in st['units'] if u[0] == 'a']
    on = [u for u in allies if (u[1], u[2]) in traps]
    print('  start: turn', st['turn'], 'plan', st['plan'], flush=True)
    print('  traps', sorted(traps), flush=True)
    print('  allies', allies, flush=True)
    print('  ▶ 아군이 함정 칸에서 시작', on if on else '없음 (0)', flush=True)
    res = {'chapter': 'dz_19', 'plan': st['plan'], 'traps': sorted(traps), 'allies': allies,
           'ally_on_trap_at_start': on, 'trap_at_11_5': (11, 5) in traps, 'trap_at_9_5_gone': (9, 5) not in traps}
    p.pg.evaluate(SAMPLE)
    p.tap_sel('button[data-act="auto"]', wait=1200, label='자동')
    p.pg.wait_for_timeout(9000)
    samples = p.pg.evaluate("()=>window.__s||[]")
    p.shot(TAG + '_dz19_after')
    bad = []
    for s in samples:
        live = {(x, y) for (x, y, d) in s['tr'] if not d}
        for u in s['u']:
            if u[0] == 'e' and (u[1], u[2]) in live:
                bad.append({'turn': s['t'], 'unit': u[3], 'xy': [u[1], u[2]]})
    res.update({'ambush_units': amb_seen, 'samples': len(samples), 'enemy_on_live_trap': bad,
                'trapN': samples[-1]['tn'] if samples else None,
                'lastTrap': samples[-1]['lt'] if samples else None})
    print('  ▶ 샘플', len(samples), '· 적이 함정 칸에 선 샘플', len(bad), bad[:5], flush=True)
    print('  ▶ trapN', res['trapN'], 'lastTrap', res['lastTrap'], flush=True)
    p.report(TAG + ' dz19')
    res['console_errors'] = p.errs[:10]
    res['http_4xx'] = [f'{s} {u}' for (s, u) in p.reqs if s >= 400][:10]
    br.close()
    return res


TAG = os.environ.get('TAG', 'v714_' + BASE)
ONLY = os.environ.get('ONLY', '')
out = {}
with sync_playwright() as pw:
    if ONLY in ('', 'yan04', 'yan'):
        out['yan04'] = verify_yan04(pw)
    if ONLY in ('', 'dz19', 'dz'):
        out['dz19'] = verify_dz19(pw)
json.dump(out, open(os.path.join(os.environ.get('OUTDIR', '/workspace/work/qa-v714'), 'verify.json'), 'w'),
          ensure_ascii=False, indent=1)
print(json.dumps(out, ensure_ascii=False)[:400])
