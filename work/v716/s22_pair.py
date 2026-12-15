#!/usr/bin/env python3
"""v7.16 — 근접 순간을 잡아 예고 창 3요소를 눈으로 확인 (소패 공성 · 자동 → 정지 → 선택)."""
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
  const ok = (p) => p.x > r.left + 14 && p.x < r.right - 14 && p.y > r.top + 46 && p.y < r.bottom - 10;
  const allies = B.units.filter(u => u.alive && u.side === 'ally' && !u.acted);
  const foes = B.units.filter(u => u.alive && u.side === 'enemy');
  for (const a of allies) {
    for (const e of foes) {
      const dd = Math.abs(a.x - e.x) + Math.abs(a.y - e.y);
      const rng = a.rng || 1, minR = a.minRng || 1;
      if (dd > rng || dd < minR) continue;
      const pa = sc(a), pe = sc(e);
      if (!ok(pa) || !ok(pe)) continue;
      return { hit: true, ally: a.name, foe: e.name, ax: pa.x, ay: pa.y, ex: pe.x, ey: pe.y, d: dd };
    }
  }
  return { hit: false, turn: B.turn, phase: B.phase,
           allies: allies.map(a => [a.name, a.x, a.y, a.rng, a.acted]),
           foes: foes.map(e => [e.name, e.x, e.y]) };
}"""


def clear_intro(p):
    for _ in range(4):
        ib = p.evaluate("""()=>{const c=document.querySelector('#battle-overlay .intro-card, #battle-overlay .event-card');
          if(!c) return null; const r=c.getBoundingClientRect(); if(r.width<2) return null;
          return {x:Math.round(r.right-24),y:Math.round(r.bottom-8)};}""")
        if not ib:
            return
        p.mouse.click(ib['x'], ib['y'])
        time.sleep(0.3)


def click_modal(p, rx):
    b = p.evaluate("""(rx)=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
      if(!m) return null; const b=[...m.querySelectorAll('.modal-actions button')].find(e=>new RegExp(rx).test(e.innerText));
      if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""", rx)
    if b:
        p.mouse.click(b['x'], b['y'])
        time.sleep(1.5)
    return b


h.serve()
with sync_playwright() as pw:
    br, p, errs, bad = h.new_page(pw)
    h.enter_game(p)
    r = h.find(p, '건너뛰기')
    if r:
        p.mouse.click(r[0]['x'], r[0]['y'])
        time.sleep(1.0)
    h.open_city(p)
    h.tap_sel(p, '.city-commands .cmd[data-grp="military"]', 1.5, '군사')
    h.tap(p, '출진 — 이웃 적성 공략', 1.8)
    h.tap(p, '소패', 1.8)
    h.tap(p, '출진!', 3.0)
    h.tap(p, '다음 달', 2.0)
    click_modal(p, '다음 달')
    click_modal(p, '시작|맞아친다|싸운다')
    time.sleep(1.2)
    clear_intro(p)
    h.tap_sel(p, '#b-zoom-fit', 0.8, '전체 보기')
    # 자동을 켜 두고, 근접이 잡히는 순간 바로 끈다
    h.tap_sel(p, '#battle-actions .act.auto', 0.4, '자동')
    found = None
    for i in range(200):
        time.sleep(0.2)
        clear_intro(p)
        st = p.evaluate(PAIR)
        if st is None:
            break
        if st.get('hit'):
            found = st
            break
        if i % 25 == 24:
            on = p.evaluate("()=>{const b=document.querySelector('#battle-actions .act.auto');return !!(b&&b.classList.contains('active'));}")
            if not on:
                h.tap_sel(p, '#battle-actions .act.auto', 0.3, '자동 재시작')
    print('  FOUND', found, flush=True)
    if found:
        h.tap_sel(p, '#battle-actions .act.auto', 0.5, '정지')
        clear_intro(p)
        time.sleep(0.3)
        p.mouse.click(found['ax'], found['ay'])
        time.sleep(0.8)
        p.mouse.click(found['ex'], found['ey'])
        time.sleep(1.0)
        # 적 정보 창이 뜨면 그 안의 [공격 예고] 단추를 눌러 예고 창을 연다
        if True:
            b = p.evaluate("""()=>{const e=document.getElementById('gi-attack');
              if(!e) return null; const r=e.getBoundingClientRect(); if(r.height<2) return null;
              return {x:r.left+r.width/2,y:r.top+r.height/2,t:e.innerText.slice(0,30)};}""")
            print('  GI-ATTACK', b, flush=True)
            if b:
                p.mouse.click(b['x'], b['y'])
                time.sleep(1.2)
        print('  PREVIEW', h.modal(p)['text'][:300].replace('\n', ' | '), flush=True)
        h.shot(p, 'u11_preview')
        h.tap_sel(p, '.ap-detail > summary', 0.9, '자세히')
        h.shot(p, 'u12_preview_detail')
        h.tap(p, '취소', 0.8)
    else:
        h.shot(p, 'u00_nopair')
    print('  errs', errs[:6], flush=True)
    br.close()
