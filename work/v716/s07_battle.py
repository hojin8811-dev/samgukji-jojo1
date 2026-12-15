#!/usr/bin/env python3
"""v7.16 — 전장: 예고 창 3요소 · AI 행동 순서 · 의도 칩 · 자동 결산 확인."""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h
from playwright.sync_api import sync_playwright

UXY = """(nm) => {
  const d = window.SKBattle.debug, B = d.battle, c = d.cam, T = d.world.tile;
  if (!B) return null;
  const u = B.units.find((o) => o.name === nm && o.alive);
  if (!u) return null;
  const cv = document.getElementById('battle-canvas');
  const r = cv.getBoundingClientRect();
  return { x: Math.round(r.left + c.x + (u.x + 0.5) * T * c.s),
           y: Math.round(r.top + c.y + (u.y + 0.78) * T * c.s),
           side: u.side, cls: u.cls, hp: Math.round(u.hp) };
}"""

ROSTER = """() => { const B = window.SKBattle.debug.battle; if (!B) return null;
  return { turn: B.turn, phase: B.phase, over: !!B.over,
    focus: (B.aiFocus || {}).enemy || null, intents: B.aiIntents || null,
    units: B.units.filter(u => u.alive).map(u => [u.side[0], u.name, u.cls, u.x, u.y, Math.round(u.hp)]) }; }"""


def dismiss(p, n=6):
    """개전 컷인(인트로 카드)을 손으로 넘긴다 — 카드 오른쪽 '터치하여 계속' 자리를 누른다."""
    for _ in range(n):
        b = p.evaluate("""()=>{const c=document.querySelector('#battle-overlay .intro-card, #battle-overlay .event-card');
          if(!c) return null; const r=c.getBoundingClientRect(); if(r.width<2) return null;
          return {x:Math.round(r.right-24),y:Math.round(r.bottom-8)};}""")
        if not b:
            return
        p.mouse.click(b['x'], b['y'])
        time.sleep(0.6)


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
        st = p.evaluate("""()=>({b:!!document.querySelector('#screen-battle.active')})""")
        if st['b']:
            break
        b = p.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
          if(!m) return null; const btns=[...m.querySelectorAll('button')]; const l=btns[btns.length-1];
          const r=l.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:(l.innerText||'').slice(0,20)};}""")
        if b:
            p.mouse.click(b['x'], b['y'])
            time.sleep(1.2)
        h.tap(p, '다음 달', 2.6)
        h.shot(p, f'g00_month{i}')
    time.sleep(2.0)
    dismiss(p)
    h.shot(p, 'g01_battle_start')
    print('  ROSTER', p.evaluate(ROSTER), flush=True)

    # 아군 선택 → 적 탭 = 예고 창
    ally = p.evaluate("""()=>{const d=window.SKBattle.debug,B=d.battle,c=d.cam,T=d.world.tile;
      const u=B.units.find(o=>o.side==='ally'&&o.alive); const cv=document.getElementById('battle-canvas');
      const r=cv.getBoundingClientRect();
      return {n:u.name,x:Math.round(r.left+c.x+(u.x+0.5)*T*c.s),y:Math.round(r.top+c.y+(u.y+0.78)*T*c.s)};}""")
    p.mouse.click(ally['x'], ally['y'])
    time.sleep(1.2)
    h.shot(p, 'g02_ally_selected')
    print('  ALLY', ally, flush=True)
    # 적 하나를 눌러 예고
    en = p.evaluate("""()=>{const d=window.SKBattle.debug,B=d.battle,c=d.cam,T=d.world.tile;
      const u=B.units.find(o=>o.side==='enemy'&&o.alive); const cv=document.getElementById('battle-canvas');
      const r=cv.getBoundingClientRect();
      return {n:u.name,x:Math.round(r.left+c.x+(u.x+0.5)*T*c.s),y:Math.round(r.top+c.y+(u.y+0.78)*T*c.s)};}""")
    print('  ENEMY', en, flush=True)
    p.mouse.click(en['x'], en['y'])
    time.sleep(1.2)
    print('  MODAL', h.modal(p)['text'][:200].replace('\n', ' | '), flush=True)
    h.shot(p, 'g03_attack_preview')
    # 자세히 펼치기
    h.tap(p, '자세히', 1.0)
    h.shot(p, 'g04_attack_detail')
    h.tap(p, '취소', 1.0)
    # 자동 결산
    h.tap(p, '자동 결산', 4.0)
    for i in range(30):
        st = p.evaluate("""()=>{const d=window.SKBattle&&SKBattle.debug;const B=d&&d.battle;return {over:!(!!B), turn:B?B.turn:-1, modal:(()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];return m?m.innerText.slice(0,80):''})()};}""")
        if st['over']:
            break
        time.sleep(2)
        if i % 3 == 1:
            h.shot(p, f'g05_auto{i}')
    h.shot(p, 'g06_result')
    print('  RESULT', h.modal(p)['text'][:300].replace('\n', ' | '), flush=True)
    print('  errs', errs[:8], flush=True)
    print('  bad', bad[:8], flush=True)
    br.close()
