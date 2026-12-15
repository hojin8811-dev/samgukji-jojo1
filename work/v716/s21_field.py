#!/usr/bin/env python3
"""v7.16 — 복양(여포군) 공략: 턴 종료 즉시 길목 요격전 → 예고 창 3요소 → 이어서 공성전 → 월정산."""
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
  const inView = (p) => p.x > r.left + 14 && p.x < r.right - 14 && p.y > r.top + 46 && p.y < r.bottom - 10;
  const allies = B.units.filter(u => u.alive && u.side === 'ally' && !u.acted);
  const foes = B.units.filter(u => u.alive && u.side === 'enemy');
  for (const a of allies) {
    for (const e of foes) {
      const dd = Math.abs(a.x - e.x) + Math.abs(a.y - e.y);
      if (dd > 3) continue;
      const pa = sc(a), pe = sc(e);
      if (!inView(pa) || !inView(pe)) continue;
      return { near: true, ally: a.name, foe: e.name, ax: pa.x, ay: pa.y, ex: pe.x, ey: pe.y, d: dd };
    }
  }
  return { none: true, turn: B.turn, phase: B.phase, type: B.type,
           allies: allies.map(a => [a.name, a.x, a.y, a.cls]),
           foes: foes.map(e => [e.name, e.x, e.y, e.cls]) };
}"""

STATE = """() => { const s = window.SK && SK.state;
  return { month: s && s.month, marches: (s && s.marches || []).length, settle: !!(s && s.sortieSettle),
    battle: !!(window.SKBattle && SKBattle.debug && SKBattle.debug.battle),
    modal: (() => { const ms = [...document.querySelectorAll('#modal-root .modal-layer')];
      const m = ms[ms.length - 1]; return m ? m.innerText.slice(0, 60).replace(/\\n/g, ' | ') : ''; })() }; }"""


def click_modal(p, rx, label=''):
    b = p.evaluate("""(rx)=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
      if(!m) return null; const b=[...m.querySelectorAll('.modal-actions button')].find(e=>new RegExp(rx).test(e.innerText));
      if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:b.innerText.slice(0,20)};}""", rx)
    if b:
        p.mouse.click(b['x'], b['y'])
        print('   click', label or rx, b['t'], flush=True)
        time.sleep(1.8)
    return b


def clear_intro(p):
    for _ in range(8):
        ib = p.evaluate("""()=>{const c=document.querySelector('#battle-overlay .intro-card, #battle-overlay .event-card');
          if(!c) return null; const r=c.getBoundingClientRect(); if(r.width<2) return null;
          return {x:Math.round(r.right-24),y:Math.round(r.bottom-8)};}""")
        if not ib:
            return
        p.mouse.click(ib['x'], ib['y'])
        time.sleep(0.4)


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
    h.tap(p, '복양', 1.8)
    h.tap(p, '출진!', 3.0)
    h.tap(p, '다음 달', 2.0)
    click_modal(p, '다음 달', 'confirm')
    print('  ARRIVAL', p.evaluate(STATE), flush=True)
    h.shot(p, 't01_intercept_window')
    click_modal(p, '시작|맞아친다|싸운다', 'battle-start')
    time.sleep(1.5)
    clear_intro(p)
    print('  BATTLE', p.evaluate(STATE), flush=True)
    h.tap_sel(p, '#b-zoom-fit', 1.0, '전체 보기')
    info = p.evaluate(PAIR)
    print('  PAIR', info, flush=True)
    h.shot(p, 't02_field_start')
    # 근접이 바로 없으면 [자동]으로 몇 턴
    tries = 0
    while info and info.get('none') and tries < 12:
        tries += 1
        on = p.evaluate("()=>{const b=document.querySelector('#battle-actions .act.auto');return !!(b&&b.classList.contains('active'));}")
        if not on:
            h.tap_sel(p, '#battle-actions .act.auto', 0.6, '자동')
        time.sleep(1.4)
        clear_intro(p)
        info = p.evaluate(PAIR)
    if info and not info.get('none'):
        on = p.evaluate("()=>{const b=document.querySelector('#battle-actions .act.auto');return !!(b&&b.classList.contains('active'));}")
        if on:
            h.tap_sel(p, '#battle-actions .act.auto', 0.8, '자동 끄기')
        clear_intro(p)
        p.mouse.click(info['ax'], info['ay'])
        time.sleep(1.0)
        h.shot(p, 't03_selected')
        p.mouse.click(info['ex'], info['ey'])
        time.sleep(1.2)
        print('  PREVIEW', h.modal(p)['text'][:260].replace('\n', ' | '), flush=True)
        h.shot(p, 't04_preview')
        h.tap_sel(p, '.ap-detail > summary', 0.9, '자세히')
        h.shot(p, 't05_preview_detail')
        h.tap(p, '취소', 0.8)
    print('  errs', errs[:6], flush=True)
    print('  bad', bad[:6], flush=True)
    br.close()
