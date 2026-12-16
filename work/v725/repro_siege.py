#!/usr/bin/env python3
"""v7.25 — ① 1막 소패 공성전 자동결산 재현: 아군 AI가 36턴 동안 공격 0회인지 관측."""
import json, os, sys, time
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h

URL_ADMIN = f'http://127.0.0.1:{h.PORT}/index.html?v=295' + ('&admin=1' if os.environ.get('ADMIN','1')=='1' else '')

VIEW = """() => {
  const d = window.SKBattle && SKBattle.debug; const B = d && d.battle;
  if (!B) return { noB: true, active: document.getElementById('screen-battle').classList.contains('active') };
  return {
    turn: B.turn, phase: B.phase, over: B.over, busy: d.busy, intro: B.introDone,
    limit: (window.SKBattle && SKBattle.battleTurnLimit) ? SKBattle.battleTurnLimit() : null,
    gates: (B.gates || (B.gate ? [B.gate] : [])).map(g => ({ row: g.row, hp: Math.round(g.hp), maxHp: g.maxHp,
      x: g.tiles ? g.tiles.map(t => t.x) : null, side: !!g.side })),
    gateStall: B._gateStall,
    units: B.units.map(u => ({ n: u.name, side: u.side, alive: !!u.alive, acted: !!u.acted, moved: !!u.movedThisTurn,
      x: u.x, y: u.y, hp: Math.round(u.hp), maxHp: Math.round(u.maxHp), rng: u.rng, minRng: u.minRng || 1,
      cls: u.cls, items: u.items })),
    hits: (B.lastHits || []).slice(-8),
    gateHits: (B.gateHits || []).slice(-5),
    feed: (() => { const f = document.getElementById('battle-feed'); return f ? f.innerText.replace(/\\n/g, ' | ').slice(-260) : ''; })(),
    settleMsg: (() => { const e = document.getElementById('settle-busy'); return e && !e.hidden ? e.innerText.replace(/\\n/g, ' | ').slice(0, 120) : ''; })(),
    modal: (() => { const ms = [...document.querySelectorAll('#modal-root .modal-layer')]; const m = ms[ms.length - 1]; return m ? m.innerText.replace(/\\n/g, ' | ').slice(0, 120) : ''; })(),
  };
}"""

def main():
    h.serve()
    with sync_playwright() as pw:
        br, p, errs, bad = h.new_page(pw, URL_ADMIN)
        h.enter_game(p, faction=os.environ.get('FACTION','조조군'))
        for _ in range(4):
            if h.box(p, '.city-commands .cmd[data-grp="military"]'):
                break
            mt = h.modal(p)['text']
            if '참전' in mt:
                h.tap(p, '참전 확정', 1.0)
            elif mt:
                h.close_modal(p)
            time.sleep(0.5)
        if not h.box(p, '.city-commands .cmd[data-grp="military"]'):
            h.open_city(p)
            h.close_modal(p)
            time.sleep(0.8)
        h.tap_sel(p, '.city-commands .cmd[data-grp="military"]', 1.3, '군사')
        h.tap_sel(p, '#modal-root .grp-row[data-k="sortie"]', 1.6, '출진')
        time.sleep(0.8)
        cards = p.evaluate("""()=>[...document.querySelectorAll('#map-pick-bar .pk-list .pk-card')].map(e=>({id:e.dataset.id,t:e.innerText.replace(/\\n/g,' | ')}))""")
        print('  출진 카드:', json.dumps(cards[:8], ensure_ascii=False), flush=True)
        pick = None
        tgt = os.environ.get('TARGET', '소패')
        for c in cards:
            if tgt in c['t']:
                pick = c['id']
        pick = pick or (cards[0]['id'] if cards else None)
        print('  pick', pick, flush=True)
        h.tap_sel(p, f'#map-pick-bar .pk-list .pk-card[data-id="{pick}"]', 2.2, '편성')
        time.sleep(0.6)
        print('  편성 창:', repr(h.modal(p)['text'][:160].replace('\n', ' | ')), flush=True)
        h.tap(p, '출진!', 2.0)
        time.sleep(0.8)
        h.close_modal(p)
        time.sleep(0.6)
        if h.box(p, '#btn-city-next'):
            h.tap_sel(p, '#btn-city-next', 2.2, '다음 달(성)')
        else:
            h.tap_sel(p, '#btn-next-month', 2.2, '다음 달(지도)')
        h.tap(p, '다음 달 ▶', 3.0)
        print('  도착 창:', repr(h.modal(p)['text'][:160].replace('\n', ' | ')), flush=True)
        h.shot(p, 'a0_arrive')
        if not h.tap(p, '공성전 시작', 3.0):
            for lbl in ('싸운다', '출진', '개전'):
                if h.tap(p, lbl, 2.5):
                    break
        mode = os.environ.get('MODE', 'hud')
        if mode == 'introsettle':
            ov = p.evaluate("""()=>{const e=document.querySelector('#battle-overlay .intro-settle'); if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height};}""")
            print('  intro-settle btn:', ov, flush=True)
            if ov and ov['w'] > 2:
                h.shot(p, 'a1_intro_overlay')
                p.mouse.click(ov['x'], ov['y']); time.sleep(0.8)
        else:
            for _ in range(3):
                if h.tap(p, '건너뛰기', 1.2, quiet=True):
                    break
                time.sleep(0.6)
            time.sleep(1.6)
        st = p.evaluate(VIEW)
        print('  전장:', st.get('turn'), st.get('phase'), 'gates', st.get('gates'), flush=True)
        print('  units:', [(u['n'], u['side'], u['x'], u['y'], u['cls'], u['rng'], u['minRng']) for u in st.get('units', [])], flush=True)
        h.shot(p, 'a1_battle_start')

        # [자동 결산] 버튼 → 확인 창
        h.shot(p, 'a2_before_settle')
        el = p.evaluate("""()=>{const e=document.getElementById('btn-auto-settle'); if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height,hidden:e.hidden,disp:getComputedStyle(e).display};}""")
        print('  auto-settle btn:', el, flush=True)
        if mode == 'introsettle':
            print('  (intro-settle already clicked, polling)', flush=True)
        elif el and el['w'] > 2:
            p.mouse.click(el['x'], el['y']); time.sleep(0.8)
            print('  확인 창:', repr(h.modal(p)['text'][:160].replace('\n', ' | ')), flush=True)
            h.shot(p, 'a3_settle_confirm')
            mb = p.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')]; const m=ms[ms.length-1]; if(!m) return null;
              const b=[...m.querySelectorAll('.modal-actions button')].find(e=>/자동 결산/.test(e.innerText)); if(!b) return null;
              const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:b.innerText};}""")
            print('  modal action btn:', mb, flush=True)
            if mb:
                p.mouse.click(mb['x'], mb['y']); time.sleep(1.0)
        # poll
        t0 = time.time()
        last_turn = -1
        shot_n = 0
        while time.time() - t0 < 55:
            st = p.evaluate(VIEW)
            if st.get('noB'):
                print('  noB', flush=True); break
            if st['turn'] != last_turn:
                last_turn = st['turn']
                gh = sum(g['hp'] for g in st['gates'])
                print(f"  T{st['turn']} phase={st['phase']} over={st['over']} busy={st['busy']} gateHP={gh} stall={st.get('gateStall')} msg={st.get('settleMsg')!r}", flush=True)
                print('    ally:', [(u['n'][:6], u['x'], u['y'], u['hp'], u['acted']) for u in st['units'] if u['side'] == 'ally' and u['alive']][:8], flush=True)
                print('    foe :', [(u['n'][:6], u['x'], u['y'], u['hp']) for u in st['units'] if u['side'] == 'enemy' and u['alive']][:8], flush=True)
                if shot_n < 4:
                    h.shot(p, f'a4_turn_{st["turn"]}'); shot_n += 1
            if st['over']:
                print('  OVER turn', st['turn'], 'modal:', repr(st['modal'][:140]), flush=True)
                break
            time.sleep(0.25)
        st = p.evaluate(VIEW)
        print('  final hits:', json.dumps(st.get('hits', [])[-4:], ensure_ascii=False)[:300])
        print('  gateHits:', json.dumps(st.get('gateHits', []), ensure_ascii=False)[:200])
        print('  feed:', repr(st.get('feed', '')))
        h.shot(p, 'a5_final')
        print('  errs', errs[:5], 'bad', bad[:5], flush=True)
        br.close()

if __name__ == '__main__':
    main()
