#!/usr/bin/env python3
"""v7.16 — 자동 결산 3판: 승패·턴·소요 (홀드라인 개선이 공성을 늘어뜨리지 않는지)."""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h
from playwright.sync_api import sync_playwright


def run(pw, tag):
    br, p, errs, bad = h.new_page(pw)
    h.enter_game(p)
    r = h.find(p, '건너뛰기')
    if r:
        p.mouse.click(r[0]['x'], r[0]['y'])
        time.sleep(1.0)
    h.open_city(p)
    h.tap_sel(p, '.city-commands .cmd[data-grp="military"]', 1.6, '군사')
    h.tap(p, '출진 — 이웃 적성 공략', 2.0)
    h.tap(p, '소패', 2.0)
    h.tap(p, '출진!', 3.5)
    for i in range(4):
        if p.evaluate("()=>!!document.querySelector('#screen-battle.active')"):
            break
        b = p.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
          if(!m) return null; const btns=[...m.querySelectorAll('button')]; const l=btns[btns.length-1];
          const r=l.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
        if b:
            p.mouse.click(b['x'], b['y'])
            time.sleep(1.2)
        h.tap(p, '다음 달', 2.6)
    time.sleep(1.5)
    h.tap(p, '공성전 시작', 2.2)
    h.tap(p, '요격전 시작', 2.2)
    for _ in range(8):
        b = p.evaluate("""()=>{const c=document.querySelector('#battle-overlay .intro-card, #battle-overlay .event-card');
          if(!c) return null; const r=c.getBoundingClientRect(); if(r.width<2) return null;
          return {x:Math.round(r.right-24),y:Math.round(r.bottom-8)};}""")
        if not b:
            break
        p.mouse.click(b['x'], b['y'])
        time.sleep(0.5)
    t0 = time.time()
    h.tap_sel(p, '#btn-auto-settle', 1.6, '자동 결산 열기')
    p.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
      if(!m) return null; const b=[...m.querySelectorAll('.modal-actions button')].find(e=>e.innerText.includes('자동 결산'));
      if(b) b.setAttribute('data-qa','settle-go'); return true;}""")
    h.tap_sel(p, '[data-qa="settle-go"]', 2.0, '자동 결산 확인')
    res = None
    for i in range(60):
        st = p.evaluate("""()=>{const d=window.SKBattle&&SKBattle.debug;const B=d&&d.battle;
          const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
          const t=m?m.innerText:'';
          return {over:!B, turn:B?B.turn:-1, done:/승리|패배|무승부|함락/.test(t),
                  modal:t.slice(0,160)};}""")
        if st['done'] or st['over']:
            res = f"turn {st['turn']} :: " + st['modal']
            break
        time.sleep(1.5)
    h.shot(p, f'base_{tag}_result')
    print(f'  [{tag}] {round(time.time()-t0)}s', (res or '').replace('\n', ' | ')[:180], flush=True)
    print(f'  [{tag}] last', p.evaluate("()=>{const d=window.SKBattle&&SKBattle.debug;return d?d._last:null}"), flush=True)
    print(f'  [{tag}] errs', errs[:4], flush=True)
    br.close()


h.serve()
with sync_playwright() as pw:
    for i in range(3):
        run(pw, f'r{i+1}')
