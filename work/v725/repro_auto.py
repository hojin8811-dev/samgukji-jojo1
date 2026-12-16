#!/usr/bin/env python3
"""소패 공성전 — [자동](data-act=auto) 버튼과 수동 1턴 뒤 [자동 결산] 경로 확인."""
import json, os, sys, time
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h

URL_ADMIN = f'http://127.0.0.1:{h.PORT}/index.html?v=295&admin=1'
MODE = os.environ.get('MODE', 'auto')

VIEW = """() => {
  const d = window.SKBattle && SKBattle.debug; const B = d && d.battle;
  if (!B) return { noB: true };
  return {
    turn: B.turn, phase: B.phase, over: B.over, busy: d.busy,
    gates: (B.gates || []).map(g => ({ row: g.row, hp: Math.round(g.hp), side: !!g.side })),
    gateStall: B._gateStall,
    auto: !!d.auto,
    units: B.units.map(u => ({ n: u.name, side: u.side, alive: !!u.alive, acted: !!u.acted, x: u.x, y: u.y,
      hp: Math.round(u.hp), cls: u.cls, hold: u._holdN || 0, plank: u._aiPlan ? (u._aiPlan.kind + ':' + (u._aiPlan.why||'') + '@' + u._aiPlan.x + ',' + u._aiPlan.y) : '' })),
    hits: (B.lastHits || []).slice(-3),
    aiLog: (B.aiLog || []).slice(-6).map(r => r.name + ':' + r.kind + ':' + r.why + '@' + r.x + ',' + r.y),
    feed: (() => { const f = document.getElementById('battle-feed'); return f ? f.innerText.replace(/\\n/g, ' | ').slice(-160) : ''; })(),
    modal: (() => { const ms = [...document.querySelectorAll('#modal-root .modal-layer')]; const m = ms[ms.length - 1]; return m ? m.innerText.replace(/\\n/g, ' | ').slice(0, 80) : ''; })(),
  };
}"""

def setup_battle(p):
    h.enter_game(p, faction='조조군')
    for _ in range(4):
        if h.box(p, '.city-commands .cmd[data-grp="military"]'):
            break
        mt = h.modal(p)['text']
        if '참전' in mt: h.tap(p, '참전 확정', 1.0)
        elif mt: h.close_modal(p)
        time.sleep(0.5)
    if not h.box(p, '.city-commands .cmd[data-grp="military"]'):
        h.open_city(p); h.close_modal(p); time.sleep(0.8)
    h.tap_sel(p, '.city-commands .cmd[data-grp="military"]', 1.3, '군사')
    h.tap_sel(p, '#modal-root .grp-row[data-k="sortie"]', 1.6, '출진')
    time.sleep(0.8)
    h.tap_sel(p, '#map-pick-bar .pk-list .pk-card[data-id="xiaopei"]', 2.2, '소패')
    h.tap(p, '출진!', 2.0); time.sleep(0.8); h.close_modal(p); time.sleep(0.6)
    if h.box(p, '#btn-city-next'):
        h.tap_sel(p, '#btn-city-next', 2.2, '다음 달(성)')
    else:
        h.tap_sel(p, '#btn-next-month', 2.2, '다음 달(지도)')
    h.tap(p, '다음 달 ▶', 3.0)
    h.tap(p, '공성전 시작', 3.0)
    for _ in range(3):
        if h.tap(p, '건너뛰기', 1.2, quiet=True): break
        time.sleep(0.6)
    time.sleep(1.4)

def main():
    h.serve()
    with sync_playwright() as pw:
        br, p, errs, bad = h.new_page(pw, URL_ADMIN)
        setup_battle(p)
        st = p.evaluate(VIEW)
        print('start T%s' % st['turn'], 'gates', st['gates'], flush=True)
        if MODE == 'auto':
            b = p.evaluate("""()=>{const e=document.querySelector('#battle-actions .act.auto'); if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
            print('auto btn', b, flush=True)
            p.mouse.click(b['x'], b['y']); time.sleep(0.5)
        elif MODE == 'manual1':
            h.tap_sel(p, '#btn-end-turn', 0.5, '턴종료 1')
            for _ in range(160):
                s2 = p.evaluate(VIEW)
                if s2['phase'] == 'ally' and not s2['busy'] and s2['turn'] >= 2: break
                time.sleep(0.25)
            print('after turn end T', p.evaluate(VIEW)['turn'], flush=True)
            el = p.evaluate("""()=>{const e=document.getElementById('btn-auto-settle'); const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width};}""")
            p.mouse.click(el['x'], el['y']); time.sleep(0.7)
            mb = p.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')]; const m=ms[ms.length-1]; const b=[...m.querySelectorAll('.modal-actions button')].find(e=>/자동 결산/.test(e.innerText)); const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
            p.mouse.click(mb['x'], mb['y']); time.sleep(0.6)
        t0 = time.time(); last = -1; n = 0
        while time.time() - t0 < 90:
            st = p.evaluate(VIEW)
            if st.get('noB'): print('noB'); break
            if st['turn'] != last:
                last = st['turn']
                print(f"T{st['turn']} ph={st['phase']} over={st['over']} busy={st['busy']} gh={sum(g['hp'] for g in st['gates'])} stall={st.get('gateStall')} hits={st['hits'][-1] if st['hits'] else None}", flush=True)
                print('   ai:', st['aiLog'][:4], flush=True)
                print('   ally:', [(u['n'][:5], u['x'], u['y'], u['hp'], u['hold'], u['plank'][:28]) for u in st['units'] if u['side']=='ally' and u['alive']][:4], flush=True)
            if st['over']:
                print('OVER', st['turn'], st['modal'][:90]); h.shot(p, f'b_final_{MODE}'); break
            if n < 3 and st['turn'] >= 3 + n * 3:
                h.shot(p, f'b_{MODE}_t{st["turn"]}'); n += 1
            time.sleep(0.3)
        st = p.evaluate(VIEW)
        print('final', {k: st.get(k) for k in ('turn','over','gates','gateStall')}, st.get('modal','')[:80])
        print('errs', errs[:5], 'bad', bad[:5])
        br.close()

if __name__ == '__main__':
    main()
