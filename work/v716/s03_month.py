#!/usr/bin/env python3
"""다음 달 넘겨 행군 → 요격전/공성전 진입까지."""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h
from playwright.sync_api import sync_playwright

BTNS = """()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
  const root = m || document;
  return [...root.querySelectorAll('button')].map(e=>{const r=e.getBoundingClientRect();
  return {t:(e.innerText||'').trim().replace(/\\s+/g,' ').slice(0,44),x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)};}).filter(b=>b.t);}"""


def state(p):
    return p.evaluate("""()=>({
      screen: [...document.querySelectorAll('.screen.active')].map(e=>e.id),
      modal: (()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];return m?m.innerText.slice(0,160):''})(),
      battle: !!document.querySelector('#screen-battle.active')
    })""")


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
        print('  ST', i, state(p), flush=True)
        if state(p)['battle']:
            break
        b = p.evaluate(BTNS)
        if b:
            print('   BTNS', [x['t'] for x in b][:10], flush=True)
            p.mouse.click(b[-1]['x'], b[-1]['y'])
            time.sleep(1.4)
        h.tap(p, '다음 달', 2.6)
        h.shot(p, f'd07_month{i}')
    print('  ST end', state(p), flush=True)
    h.shot(p, 'd08_battle')
    # 전투 화면이면 부대·적 탭
    if state(p)['battle']:
        time.sleep(2.0)
        h.shot(p, 'd09_battle_ready')
        print('  BINFO', p.evaluate("""()=>{const d=window.SKBattle&&SKBattle.debug;const B=d&&d.battle;if(!B)return null;
          return {turn:B.turn,phase:B.phase,units:B.units.filter(u=>u.alive).map(u=>[u.side[0],u.x,u.y,u.name,u.cls,u.hp])};}"""), flush=True)
        # 아군 부대 선택 → 적 부대 탭 = 예고 창
        ally = p.evaluate("""()=>{const d=window.SKBattle.debug;const u=d.battle.units.find(u=>u.side==='ally'&&u.alive);
          return u&&u._hit?{x0:u._hit.x0,y0:u._hit.y0,x1:u._hit.x1,y1:u._hit.y1,n:u.name}:null;}""")
        print('  ALLY', ally, flush=True)
    print('  errs', errs[:4], flush=True)
    br.close()
