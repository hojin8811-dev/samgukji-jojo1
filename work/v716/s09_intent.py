#!/usr/bin/env python3
"""v7.16 — 적 페이즈 의도 칩 · 행동 순서 확인 (턴 종료로 적 턴을 연다)."""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h
from playwright.sync_api import sync_playwright

ORDER = """() => { const B = window.SKBattle.debug.battle; if (!B) return null;
  return { turn: B.turn, phase: B.phase, intents: B.aiIntents || null, focus: B.aiFocus || null,
    log: (B.aiIntentTrace || null) }; }"""


def dismiss(p, n=6):
    for _ in range(n):
        b = p.evaluate("""()=>{const c=document.querySelector('#battle-overlay .intro-card, #battle-overlay .event-card');
          if(!c) return null; const r=c.getBoundingClientRect(); if(r.width<2) return null;
          return {x:Math.round(r.right-24),y:Math.round(r.bottom-8)};}""")
        if not b:
            return
        p.mouse.click(b['x'], b['y'])
        time.sleep(0.5)


h.serve()
with sync_playwright() as pw:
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
    dismiss(p)
    time.sleep(0.8)
    # 적 진영 쪽으로 확대 — 의도 칩을 눈으로 보려고
    h.tap_sel(p, '#b-zoom-in', 0.7, '+')
    h.tap_sel(p, '#b-zoom-in', 0.9, '+')
    h.shot(p, 'h01_ally_phase')
    # 턴 종료 → 적 페이즈 (의도 칩이 이때 붙는다)
    h.tap_sel(p, '#btn-end-turn', 1.2, '턴 종료')
    time.sleep(1.0)
    h.shot(p, 'h02_enemy_phase')
    print('  ORDER', p.evaluate(ORDER), flush=True)
    time.sleep(1.6)
    h.shot(p, 'h03_enemy_phase2')
    print('  ORDER2', p.evaluate(ORDER), flush=True)
    print('  errs', errs[:8], flush=True)
    br.close()
