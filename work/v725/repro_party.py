#!/usr/bin/env python3
"""소패 공성전 — 편성별 자동결산(단일 부대/지원 병과만 등)에서 공격이 일어나는가."""
import json, os, sys, time
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h

URL = f'http://127.0.0.1:{h.PORT}/index.html?v=295&admin=1'
KEEP = os.environ.get('KEEP', '정욱')   # keep only heroes whose name contains KEEP; comma separated
VIEW = """() => {
  const d = window.SKBattle && SKBattle.debug; const B = d && d.battle;
  const ms = [...document.querySelectorAll('#modal-root .modal-layer')]; const m = ms[ms.length - 1];
  return { turn: B ? B.turn : null, phase: B ? B.phase : null, over: B ? B.over : null,
    gates: B ? (B.gates || []).map(g => Math.round(g.hp)) : [], stall: B ? B._gateStall : null,
    allyHits: B ? (B.allyHits || 0) : null,
    units: B ? B.units.map(u => ({ n: u.name, side: u.side, cls: u.cls, x: u.x, y: u.y, hp: Math.round(u.hp), maxHp: Math.round(u.maxHp), alive: !!u.alive,
      plan: u._aiPlan ? (u._aiPlan.kind + ':' + u._aiPlan.why + '@' + u._aiPlan.x + ',' + u._aiPlan.y) : '' })) : [],
    modal: m ? m.innerText.replace(/\\n/g, ' | ').slice(0, 130) : '' };
}"""

def click_modal(p, re_):
    return p.evaluate("""(re) => {
      const ms=[...document.querySelectorAll('#modal-root .modal-layer')]; const m=ms[ms.length-1]; if(!m) return null;
      const b=[...m.querySelectorAll('button')].find(e=>new RegExp(re).test(e.innerText)); if(!b) return null;
      const r=b.getBoundingClientRect(); if(r.width<2) return null;
      return {x:r.left+r.width/2, y:r.top+r.height/2, t:b.innerText.trim()};
    }""", re_)

def main():
    h.serve()
    with sync_playwright() as pw:
        br, p, errs, bad = h.new_page(pw, URL)
        h.enter_game(p, faction='조조군')
        for _ in range(4):
            if h.box(p, '.city-commands .cmd[data-grp="military"]'): break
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
        time.sleep(0.6)
        # 편성: KEEP 에 없는 장수 줄을 눌러 끈다
        keeps = [s for s in KEEP.split(',') if s]
        for _ in range(6):
            rows = p.evaluate("""()=>[...document.querySelectorAll('#modal-root .hero-pick')].map(e=>({uid:e.dataset.uid, on:e.classList.contains('on'), t:(e.innerText||'').replace(/\\n/g,' ').slice(0,30)}))""")
            print('rows:', rows, flush=True)
            target = None
            for r in rows:
                if r['on'] and not any(k in r['t'] for k in keeps):
                    target = r; break
            if not target: break
            el = p.evaluate("""(uid)=>{const e=document.querySelector('#modal-root .hero-pick[data-uid="'+uid+'"]'); const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""", target['uid'])
            p.mouse.click(el['x'], el['y']); time.sleep(0.5)
        txt = h.modal(p)['text']
        print('편성 후:', repr(txt[:200].replace('\n',' | ')), flush=True)
        h.shot(p, f'p_{KEEP}_deploy')
        # 출진! → (전멸 위험 확인창 나오면 그래도 출진)
        h.tap(p, '출진!', 1.5)
        b = click_modal(p, '그대로 출진|그래도 출진')
        if b:
            print('risk confirm:', b, flush=True)
            p.mouse.click(b['x'], b['y']); time.sleep(1.5)
        time.sleep(0.5); h.close_modal(p); time.sleep(0.6)
        if h.box(p, '#btn-city-next'): h.tap_sel(p, '#btn-city-next', 2.2, '다음 달(성)')
        else: h.tap_sel(p, '#btn-next-month', 2.2, '다음 달(지도)')
        h.tap(p, '다음 달 ▶', 3.0)
        b = click_modal(p, '공성전 시작|길목에서 맞아친다|싸운다')
        if b: p.mouse.click(b['x'], b['y']); time.sleep(2.4)
        ov = p.evaluate("""()=>{const e=document.querySelector('#battle-overlay .intro-settle'); if(!e) return null; const r=e.getBoundingClientRect(); return r.width>2?{x:r.left+r.width/2,y:r.top+r.height/2}:null;}""")
        if ov: p.mouse.click(ov['x'], ov['y']); time.sleep(1.2)
        t0=time.time()
        while time.time()-t0 < 30:
            s = p.evaluate(VIEW)
            if s['over'] or not s['turn']: break
            time.sleep(0.3)
        s = p.evaluate(VIEW)
        print(f'RESULT[{KEEP}]: turn={s["turn"]} over={s["over"]} gates={s["gates"]} allyHits={s["allyHits"]} modal={s["modal"][:80]!r}', flush=True)
        print('  units:', [(u['n'][:6], u['side'], u['cls'], u['x'], u['y'], u['hp'], u['maxHp'], u['alive'], u['plan']) for u in s['units']], flush=True)
        h.shot(p, f'p_{KEEP}_result')
        print('errs', errs[:3], 'bad', bad[:3])
        br.close()

if __name__ == '__main__':
    main()
