#!/usr/bin/env python3
"""v7.16 — 가로 844×390: 성 화면 · 출진 → 턴 종료 개전 → 월정산 (넘침·에러 0)."""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h
from playwright.sync_api import sync_playwright

STATE = """() => { const s = window.SK && SK.state;
  return { month: s && s.month, turn: s && s.turn, marches: (s && s.marches || []).length,
    settle: !!(s && s.sortieSettle), battle: !!(window.SKBattle && SKBattle.debug && SKBattle.debug.battle),
    modal: (() => { const ms = [...document.querySelectorAll('#modal-root .modal-layer')];
      const m = ms[ms.length - 1]; return m ? m.innerText.slice(0, 60).replace(/\\n/g, ' | ') : ''; })() }; }"""


def click_modal(p, rx):
    b = p.evaluate("""(rx)=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
      if(!m) return null; const b=[...m.querySelectorAll('.modal-actions button')].find(e=>new RegExp(rx).test(e.innerText));
      if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:b.innerText.slice(0,18)};}""", rx)
    if b:
        p.mouse.click(b['x'], b['y'])
        print('   click', b['t'], flush=True)
        time.sleep(1.8)
    return b


h.serve()
with sync_playwright() as pw:
    br, p, errs, bad = h.new_page(pw, w=844, hh=390)
    h.enter_game(p)
    r = h.find(p, '건너뛰기')
    if r:
        p.mouse.click(r[0]['x'], r[0]['y'])
        time.sleep(1.0)
    h.shot(p, 'v01_land_map')
    print('  OVERFLOW map', h.overflow(p), flush=True)
    h.open_city(p)
    h.shot(p, 'v02_land_city')
    p.evaluate("()=>{const e=document.getElementById('city-info'); if(e) e.scrollIntoView({block:'start'});}")
    time.sleep(0.6)
    h.shot(p, 'v03_land_summary')
    print('  OVERFLOW city', h.overflow(p), flush=True)
    h.tap_sel(p, '.city-commands .cmd[data-grp="military"]', 1.5, '군사')
    h.tap(p, '출진 — 이웃 적성 공략', 1.8)
    h.shot(p, 'v04_land_pick')
    h.tap(p, '소패', 1.8)
    h.shot(p, 'v05_land_formation')
    print('  OVERFLOW formation', h.overflow(p), flush=True)
    h.tap(p, '출진!', 3.0)
    h.tap(p, '다음 달', 2.0)
    click_modal(p, '다음 달')
    print('  ARRIVAL', p.evaluate(STATE), flush=True)
    h.shot(p, 'v06_land_arrival')
    click_modal(p, '시작|맞아친다|싸운다')
    time.sleep(1.2)
    for _ in range(6):
        ib = p.evaluate("""()=>{const c=document.querySelector('#battle-overlay .intro-card, #battle-overlay .event-card');
          if(!c) return null; const r=c.getBoundingClientRect(); if(r.width<2) return null;
          return {x:Math.round(r.right-24),y:Math.round(r.bottom-8)};}""")
        if not ib:
            break
        p.mouse.click(ib['x'], ib['y'])
        time.sleep(0.4)
    h.shot(p, 'v07_land_battle')
    print('  OVERFLOW battle', h.overflow(p), flush=True)
    h.tap_sel(p, '#btn-auto-settle', 1.4, '자동 결산')
    p.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
      if(!m) return; const b=[...m.querySelectorAll('.modal-actions button')].find(e=>e.innerText.includes('자동 결산'));
      if(b) b.setAttribute('data-qa','sg');}""")
    h.tap_sel(p, '[data-qa="sg"]', 2.0, '확인')
    for i in range(30):
        time.sleep(1.2)
        st = p.evaluate(STATE)
        if '월정산' in (st['modal'] or ''):
            print('  SETTLE', st, flush=True)
            break
        click_modal(p, '지도로')
    h.shot(p, 'v08_land_settle')
    print('  OVERFLOW settle', h.overflow(p), flush=True)
    print('  errs', errs[:6], flush=True)
    print('  bad', bad[:6], flush=True)
    br.close()
