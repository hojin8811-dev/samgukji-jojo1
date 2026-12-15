#!/usr/bin/env python3
"""v7.16 — 같은 턴에 두 부대 출진: 턴 종료 → 전투 → 전투 → 월정산 순서 확인."""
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
    q: (s && s.marchQueue || []).length, settle: !!(s && s.sortieSettle),
    battle: !!(window.SKBattle && SKBattle.debug && SKBattle.debug.battle),
    modal: (() => { const ms = [...document.querySelectorAll('#modal-root .modal-layer')];
      const m = ms[ms.length - 1]; return m ? m.innerText.slice(0, 70).replace(/\\n/g, ' | ') : ''; })() };
}"""


def sortie(p, target):
    h.open_city(p)
    h.tap_sel(p, '.city-commands .cmd[data-grp="military"]', 1.5, '군사')
    h.tap(p, '출진 — 이웃 적성 공략', 1.8)
    h.tap(p, target, 1.8)
    h.tap(p, '출진!', 3.0)


def click_modal(p, rx, label=''):
    b = p.evaluate("""(rx)=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
      if(!m) return null; const b=[...m.querySelectorAll('.modal-actions button')].find(e=>new RegExp(rx).test(e.innerText));
      if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:b.innerText.slice(0,18)};}""", rx)
    if b:
        p.mouse.click(b['x'], b['y'])
        print('   click', label or rx, b['t'], flush=True)
        time.sleep(1.8)
    return b


h.serve()
with sync_playwright() as pw:
    br, p, errs, bad = h.new_page(pw)
    h.enter_game(p)
    r = h.find(p, '건너뛰기')
    if r:
        p.mouse.click(r[0]['x'], r[0]['y'])
        time.sleep(1.0)
    sortie(p, '소패')
    sortie(p, '호로관')
    print('  1 TWO MARCHES', p.evaluate(STATE), flush=True)
    h.tap(p, '다음 달', 2.0)
    print('  2 AFTER NEXT', p.evaluate(STATE), flush=True)
    for rnd in range(2):
        click_modal(p, '다음 달', 'confirm')
        st = p.evaluate(STATE)
        print(f'  ARR{rnd}', st, flush=True)
        # 첫 출진이 0.8 확률로 길목 요격전이면 순서대로 처리
        for k in range(3):
            b = click_modal(p, '시작|맞아친다|싸운다', 'battle-start')
            if b:
                break
            if p.evaluate(STATE)['battle']:
                break
        time.sleep(2.0)
        # 전장 인트로 넘기기 + 자동 결산
        for _ in range(6):
            ib = p.evaluate("""()=>{const c=document.querySelector('#battle-overlay .intro-card, #battle-overlay .event-card');
              if(!c) return null; const r=c.getBoundingClientRect(); if(r.width<2) return null;
              return {x:Math.round(r.right-24),y:Math.round(r.bottom-8)};}""")
            if not ib:
                break
            p.mouse.click(ib['x'], ib['y'])
            time.sleep(0.4)
        h.tap_sel(p, '#btn-auto-settle', 1.4, '자동 결산')
        p.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
          if(!m) return; const b=[...m.querySelectorAll('.modal-actions button')].find(e=>e.innerText.includes('자동 결산'));
          if(b) b.setAttribute('data-qa','sg');}""")
        h.tap_sel(p, '[data-qa="sg"]', 2.0, '확인')
        for i in range(30):
            time.sleep(1.2)
            st = p.evaluate(STATE)
            if '월정산' in (st['modal'] or ''):
                print('  SETTLE after battle', rnd, st, flush=True)
                break
            b = click_modal(p, '지도로', 'to-map')
            if b:
                continue
    print('  END', p.evaluate(STATE), flush=True)
    h.shot(p, 'q01_two_sorties_end')
    print('  errs', errs[:6], flush=True)
    print('  bad', bad[:6], flush=True)
    br.close()
