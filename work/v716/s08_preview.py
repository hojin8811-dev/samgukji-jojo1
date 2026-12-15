#!/usr/bin/env python3
"""v7.16 — 전장: 자동 몇 턴 뒤 예고 창 확인 (아군 선택 → 적 탭)."""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h
from playwright.sync_api import sync_playwright

PAIR = """() => {
  const d = window.SKBattle.debug, B = d.battle, c = d.cam, T = d.world.tile;
  if (!B) return null;
  const cv = document.getElementById('battle-canvas');
  const r = cv.getBoundingClientRect();
  const sc = (u) => ({ x: Math.round(r.left + c.x + (u.x + 0.5) * T * c.s),
                       y: Math.round(r.top + c.y + (u.y + 0.78) * T * c.s) });
  const inView = (p) => p.x > r.left + 20 && p.x < r.right - 20 && p.y > r.top + 60 && p.y < r.bottom - 20;
  const allies = B.units.filter(u => u.alive && u.side === 'ally');
  const foes = B.units.filter(u => u.alive && u.side === 'enemy');
  for (const a of allies) {
    for (const e of foes) {
      const d2 = Math.abs(a.x - e.x) + Math.abs(a.y - e.y);
      const rng = (a.rng || 1);
      if (d2 > rng + 1) continue;
      const pa = sc(a), pe = sc(e);
      if (!inView(pa) || !inView(pe)) continue;
      return { ally: a.name, foe: e.name, ax: pa.x, ay: pa.y, ex: pe.x, ey: pe.y, d: d2 };
    }
  }
  return { none: true, cam: c, rect: { l: r.left, r: r.right, t: r.top, b: r.bottom },
           allies: allies.map(a => [a.name, a.x, a.y, sc(a).x, sc(a).y]),
           foes: foes.map(e => [e.name, e.x, e.y, sc(e).x, sc(e).y]) };
}
"""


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
    time.sleep(2.0)
    dismiss(p)
    # 줌 아웃 두 번 — 양쪽 부대가 한 화면에
    for _ in range(2):
        h.tap_sel(p, '#b-zoom-out', 0.8, 'zoom-out')
    time.sleep(1.0)
    h.shot(p, 'g10_battle_zoomout')
    print('  PAIR0', p.evaluate(PAIR), flush=True)

    # [자동]을 눌러 몇 턴 진행 → 근접전이 생기면 멈춘다
    h.tap_sel(p, '#battle-actions .act.auto, .act.auto', 1.0, '자동')
    found = None
    for i in range(40):
        time.sleep(1.2)
        st = p.evaluate("""()=>{const d=window.SKBattle&&SKBattle.debug;const B=d&&d.battle;return {turn:B?B.turn:-1,over:!B};}""")
        if st['over']:
            break
        info = p.evaluate(PAIR)
        if info and not info.get('none'):
            found = info
            break
    h.tap_sel(p, '#battle-actions .act.auto, .act.auto', 0.8, '자동끄기')
    print('  FOUND', found, flush=True)
    if p.evaluate("()=>{const d=window.SKBattle&&SKBattle.debug;return !!(d&&d.battle);}"):
        h.shot(p, 'g11_battle_mid')
        print('  STATE', p.evaluate("""()=>{const B=window.SKBattle.debug.battle;
          return {turn:B.turn, focus:B.aiFocus, intents:B.aiIntents,
                  units:B.units.filter(u=>u.alive).map(u=>[u.side[0],u.name,u.cls,u.x,u.y,Math.round(u.hp)])};}"""), flush=True)
        if found and not found.get('none'):
            p.mouse.click(found['ax'], found['ay'])
            time.sleep(1.0)
            h.shot(p, 'g12_select')
            p.mouse.click(found['ex'], found['ey'])
            time.sleep(1.2)
            print('  PREVIEW', h.modal(p)['text'][:300].replace('\n', ' | '), flush=True)
            h.shot(p, 'g13_preview')
            h.tap(p, '자세히', 0.9)
            h.shot(p, 'g14_preview_detail')
            h.tap(p, '취소', 0.8)
    # 자동 결산
    h.tap(p, '자동 결산', 4.0)
    for i in range(40):
        st = p.evaluate("""()=>{const d=window.SKBattle&&SKBattle.debug;const B=d&&d.battle;return {over:!B};}""")
        if st['over']:
            break
        time.sleep(1.5)
    h.shot(p, 'g15_result')
    print('  RESULT', h.modal(p)['text'][:260].replace('\n', ' | '), flush=True)
    print('  errs', errs[:8], flush=True)
    print('  bad', bad[:8], flush=True)
    br.close()
