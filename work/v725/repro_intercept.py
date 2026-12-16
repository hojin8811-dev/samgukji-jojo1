#!/usr/bin/env python3
"""허창 공성: 길목 요격전 → (자동 결산) → 공성전 → 자동 결산 추적."""
import json, os, sys, time
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h

URL_ADMIN = f'http://127.0.0.1:{h.PORT}/index.html?v=295&admin=1'

VIEW = """() => {
  const d = window.SKBattle && SKBattle.debug; const B = d && d.battle;
  const ms = [...document.querySelectorAll('#modal-root .modal-layer')];
  const m = ms[ms.length - 1];
  return {
    hasB: !!B,
    turn: B ? B.turn : null, phase: B ? B.phase : null, over: B ? B.over : null,
    busy: d ? d.busy : null, intro: B ? B.introDone : null,
    type: B ? B.type : null, defense: B ? !!B.defense : null,
    gates: B ? (B.gates || (B.gate ? [B.gate] : [])).map(g => ({ row: g.row, hp: Math.round(g.hp), maxHp: g.maxHp })) : [],
    units: B ? B.units.map(u => ({ n: u.name, side: u.side, alive: !!u.alive, acted: !!u.acted, x: u.x, y: u.y,
       hp: Math.round(u.hp), maxHp: Math.round(u.maxHp), items: u.items })) : [],
    sites: B ? (B.sites || []).map(s => ({ type: s.type, x: s.x, y: s.y, owner: s.owner, captured: s.captured })) : [],
    stall: B ? B._gateStall : null,
    modal: m ? m.innerText.replace(/\\n/g, ' | ').slice(0, 220) : '',
    modalBtns: m ? [...m.querySelectorAll('button')].map(b => b.innerText.replace(/\\n/g, ' ').trim()).filter(t => t) : [],
  };
}"""

def click_modal_btn(p, text_re):
    return p.evaluate("""(re) => {
      const ms=[...document.querySelectorAll('#modal-root .modal-layer')]; const m=ms[ms.length-1]; if(!m) return null;
      const b=[...m.querySelectorAll('button')].find(e=>new RegExp(re).test(e.innerText));
      if(!b) return null; const r=b.getBoundingClientRect(); if(r.width<2) return null;
      return {x:r.left+r.width/2, y:r.top+r.height/2, t:b.innerText.trim()};
    }""", text_re)

def main():
    h.serve()
    with sync_playwright() as pw:
        br, p, errs, bad = h.new_page(pw, URL_ADMIN)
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
        h.tap_sel(p, '#map-pick-bar .pk-list .pk-card[data-id="xuchang"]', 2.2, '허창')
        h.tap(p, '출진!', 2.0); time.sleep(0.8); h.close_modal(p); time.sleep(0.6)
        if h.box(p, '#btn-city-next'): h.tap_sel(p, '#btn-city-next', 2.2, '다음 달(성)')
        else: h.tap_sel(p, '#btn-next-month', 2.2, '다음 달(지도)')
        h.tap(p, '다음 달 ▶', 3.0)
        s = p.evaluate(VIEW)
        print('도착 modal:', s['modal'][:120], 'btns', s['modalBtns'], flush=True)
        h.shot(p, 'i0_arrive')
        b = click_modal_btn(p, '길목에서 맞아친다|공성전 시작|싸운다')
        print('clicked arrival btn', b, flush=True)
        if b: p.mouse.click(b['x'], b['y']); time.sleep(2.2)
        # intro overlay: click intro-settle (⏩ 자동 결산) directly? Use intro-skip then HUD settle to mimic QA.
        ov = p.evaluate("""()=>{const e=document.querySelector('#battle-overlay .intro-settle'); if(!e) return null; const r=e.getBoundingClientRect(); return r.width>2?{x:r.left+r.width/2,y:r.top+r.height/2}:null;}""")
        if ov:
            print('intro-settle click', ov, flush=True)
            p.mouse.click(ov['x'], ov['y']); time.sleep(1.2)
        else:
            sk = p.evaluate("""()=>{const e=document.querySelector('#battle-overlay .intro-skip'); if(!e) return null; const r=e.getBoundingClientRect(); return r.width>2?{x:r.left+r.width/2,y:r.top+r.height/2}:null;}""")
            if sk: p.mouse.click(sk['x'], sk['y']); time.sleep(1.0)
            h.tap_sel(p, '#btn-auto-settle', 0.8, '자동결산')
            mb = click_modal_btn(p, '자동 결산')
            if mb: p.mouse.click(mb['x'], mb['y']); time.sleep(0.8)

        for phase_i in range(4):
            t0 = time.time()
            done = False
            while time.time() - t0 < 40:
                s = p.evaluate(VIEW)
                if not s['hasB'] or s['over']:
                    done = True; break
                time.sleep(0.3)
            s = p.evaluate(VIEW)
            print(f'-- stage {phase_i} done={done} hasB={s["hasB"]} over={s["over"]} turn={s["turn"]} type={s["type"]} modal={s["modal"][:120]!r} btns={s["modalBtns"]}', flush=True)
            h.shot(p, f'i{phase_i+1}_stage')
            if s['units']:
                print('   ally:', [(u['n'][:5], u['side'], u['x'], u['y'], u['hp'], u['maxHp'], u['alive']) for u in s['units'] if u['side']=='ally'], flush=True)
                print('   sites:', s['sites'], flush=True)
            if not s['modal']:
                time.sleep(1.5); s = p.evaluate(VIEW)
                print('   after wait modal:', s['modal'][:160], 'btns', s['modalBtns'], flush=True)
            if not s['modalBtns']:
                break
            # prefer progressing buttons
            b = None
            for re_ in ('공성전으로', '성으로 공격', '공성전 시작', '계속', '이어서', '확인', '닫기'):
                b = click_modal_btn(p, re_)
                if b: break
            if not b:
                b2 = p.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')]; const m=ms[ms.length-1]; if(!m) return null; const b=[...m.querySelectorAll('button')].filter(x=>x.getBoundingClientRect().width>2); if(!b.length) return null; const e=b[b.length-1]; const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:e.innerText.trim().slice(0,20)};}""")
                b = b2
            print('   click:', b, flush=True)
            if not b: break
            p.mouse.click(b['x'], b['y']); time.sleep(2.0)
            # skip intro or battle started
            for _ in range(3):
                ov = p.evaluate("""()=>{const e=document.querySelector('#battle-overlay .intro-settle'); if(!e) return null; const r=e.getBoundingClientRect(); return r.width>2?{x:r.left+r.width/2,y:r.top+r.height/2}:null;}""")
                if ov:
                    print('   intro-settle click', ov, flush=True)
                    p.mouse.click(ov['x'], ov['y']); time.sleep(1.2); break
                time.sleep(0.5)
            # if battle screen with introDone and no auto, click HUD auto settle + confirm
            s2 = p.evaluate(VIEW)
            if s2['hasB'] and not s2['over'] and s2['intro']:
                el = p.evaluate("""()=>{const e=document.getElementById('btn-auto-settle'); if(!e) return null; const r=e.getBoundingClientRect(); return r.width>2?{x:r.left+r.width/2,y:r.top+r.height/2}:null;}""")
                if el:
                    p.mouse.click(el['x'], el['y']); time.sleep(0.6)
                    mb = click_modal_btn(p, '자동 결산')
                    if mb: p.mouse.click(mb['x'], mb['y']); time.sleep(0.8)
        print('errs', errs[:5], 'bad', bad[:5], flush=True)
        br.close()

if __name__ == '__main__':
    main()
