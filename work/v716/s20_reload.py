#!/usr/bin/env python3
"""v7.16 — 출진 도착 창이 뜬 상태에서 새로고침 → 이어하기 → 전투 → 월정산 복귀 확인."""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h
from playwright.sync_api import sync_playwright

STATE = """() => {
  const s = window.SK && SK.state;
  return { month: s ? s.month : null, turn: s ? s.turn : null,
    marches: (s && s.marches || []).map(m => [m.id, m.left, m.target, !!m.ready]),
    pm: !!(s && s.pendingMarch), settle: !!(s && s.sortieSettle),
    battle: !!(window.SKBattle && SKBattle.debug && SKBattle.debug.battle),
    modal: (() => { const ms = [...document.querySelectorAll('#modal-root .modal-layer')];
      const m = ms[ms.length - 1]; return m ? m.innerText.slice(0, 60).replace(/\\n/g, ' | ') : ''; })() };
}"""


def click_modal(p, rx, label=''):
    b = p.evaluate("""(rx)=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
      if(!m) return null; const b=[...m.querySelectorAll('.modal-actions button')].find(e=>new RegExp(rx).test(e.innerText));
      if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:b.innerText.slice(0,18)};}""", rx)
    if b:
        p.mouse.click(b['x'], b['y'])
        print('   click', label or rx, b['t'], flush=True)
        time.sleep(1.8)
    return b


def clear_intro(p):
    for _ in range(6):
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
    h.tap(p, '소패', 1.8)
    h.tap(p, '출진!', 3.0)
    h.tap(p, '다음 달', 2.0)
    click_modal(p, '다음 달', 'confirm')
    print('  ARRIVAL', p.evaluate(STATE), flush=True)
    h.shot(p, 'r01_arrival')
    # 새로고침 (전투 전에 앱을 닫은 상황)
    p.reload(wait_until='load')
    time.sleep(3.0)
    for _ in range(4):
        r = h.find(p, '건너뛰기')
        if not r:
            break
        p.mouse.click(r[0]['x'], r[0]['y'])
        time.sleep(0.7)
    h.tap(p, '이어하기', 3.2)
    time.sleep(2.0)
    print('  RELOADED', p.evaluate(STATE), flush=True)
    h.shot(p, 'r02_reloaded')
    # 도착 창이 다시 뜨면 전투 시작
    click_modal(p, '시작|맞아친다|싸운다', 'battle-start')
    time.sleep(1.5)
    clear_intro(p)
    print('  BATTLE', p.evaluate(STATE), flush=True)
    h.tap_sel(p, '#btn-auto-settle', 1.4, '자동 결산')
    p.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
      if(!m) return; const b=[...m.querySelectorAll('.modal-actions button')].find(e=>e.innerText.includes('자동 결산'));
      if(b) b.setAttribute('data-qa','sg');}""")
    h.tap_sel(p, '[data-qa="sg"]', 2.0, '확인')
    done = False
    for i in range(30):
        time.sleep(1.2)
        st = p.evaluate(STATE)
        if '월정산' in (st['modal'] or ''):
            print('  SETTLE REACHED', st, flush=True)
            done = True
            break
        click_modal(p, '지도로', 'to-map')
    h.shot(p, 'r03_settle')
    print('  END', p.evaluate(STATE), 'reached', done, flush=True)
    print('  errs', errs[:8], flush=True)
    print('  bad', bad[:8], flush=True)
    br.close()
