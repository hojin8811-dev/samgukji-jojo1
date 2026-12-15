#!/usr/bin/env python3
"""v7.16 — 출진 → [턴 종료] → 즉시 개전 → 전투 → 월정산 → 다음 달 (390×844 손클릭)."""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h
from playwright.sync_api import sync_playwright

STATE = """() => {
  const s = window.SK && SK.state;
  return {
    month: s ? s.month : null, turn: s ? s.turn : null,
    marches: (s && s.marches || []).map(m => [m.id, m.left, m.total, m.ready ? 1 : 0, m.target]),
    sortieSettle: !!(s && s.sortieSettle),
    screen: [...document.querySelectorAll('.screen.active')].map(e => e.id),
    battle: !!(window.SKBattle && SKBattle.debug && SKBattle.debug.battle),
    modal: (() => { const ms = [...document.querySelectorAll('#modal-root .modal-layer')];
      const m = ms[ms.length - 1]; return m ? m.innerText.slice(0, 90).replace(/\\n/g, ' | ') : ''; })(),
  };
}"""


def dismiss_battle(p, n=8):
    for _ in range(n):
        b = p.evaluate("""()=>{const c=document.querySelector('#battle-overlay .intro-card, #battle-overlay .event-card');
          if(!c) return null; const r=c.getBoundingClientRect(); if(r.width<2) return null;
          return {x:Math.round(r.right-24),y:Math.round(r.bottom-8)};}""")
        if b:
            p.mouse.click(b['x'], b['y'])
            time.sleep(0.45)
            continue
        b2 = p.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
          if(!m) return null; const b=[...m.querySelectorAll('.modal-actions button')].find(e=>/다음|계속|닫기|확인/.test(e.innerText));
          if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
        if b2:
            p.mouse.click(b2['x'], b2['y'])
            time.sleep(0.6)
            continue
        return


h.serve()
with sync_playwright() as pw:
    br, p, errs, bad = h.new_page(pw)
    h.enter_game(p)
    r = h.find(p, '건너뛰기')
    if r:
        p.mouse.click(r[0]['x'], r[0]['y'])
        time.sleep(1.0)
    h.open_city(p)
    print('  0 START', p.evaluate(STATE), flush=True)
    h.tap_sel(p, '.city-commands .cmd[data-grp="military"]', 1.6, '군사')
    h.tap(p, '출진 — 이웃 적성 공략', 2.0)
    h.shot(p, 'o01_pick')
    h.tap(p, '소패', 2.0)
    h.shot(p, 'o02_formation')
    print('  1 FORMATION', p.evaluate(STATE), flush=True)
    h.tap(p, '출진!', 3.0)
    h.shot(p, 'o03_map_after')
    print('  2 AFTER SORTIE', p.evaluate(STATE), flush=True)
    print('     MARKS', p.evaluate("""()=>[...document.querySelectorAll('.march-mark')].map(e=>e.innerText.replace(/\\n/g,' '))"""), flush=True)
    # [턴 종료] = 도시 화면의 [다음 달] 또는 지도 [다음 달]
    h.tap(p, '다음 달', 2.2)
    h.shot(p, 'o04_after_turnend')
    st = p.evaluate(STATE)
    print('  3 AFTER TURN END', st, flush=True)
    # 확인 창이면 [다음 달 ▶]
    for i in range(3):
        b = p.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
          if(!m) return null; const b=[...m.querySelectorAll('.modal-actions button')].find(e=>/다음 달/.test(e.innerText));
          if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
        if not b:
            break
        p.mouse.click(b['x'], b['y'])
        time.sleep(1.6)
        print('  3b CONFIRM', p.evaluate(STATE), flush=True)
    h.shot(p, 'o05_arrival')
    # 도착 창(공성전 시작/길목 요격) → 손으로 누른다
    b = p.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
      if(!m) return null; const b=[...m.querySelectorAll('.modal-actions button')].find(e=>/시작|맞아친다|싸운다/.test(e.innerText));
      if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:b.innerText.slice(0,20)};}""")
    print('  ARRIVAL BTN', b, flush=True)
    if b:
        p.mouse.click(b['x'], b['y'])
        time.sleep(3.5)
    dismiss_battle(p)
    print('  4 BATTLE', p.evaluate(STATE), flush=True)
    h.shot(p, 'o06_battle')
    # 자동 결산으로 끝까지
    h.tap_sel(p, '#b-auto-settle, #btn-auto-settle', 1.6, '자동 결산')
    p.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
      if(!m) return; const b=[...m.querySelectorAll('.modal-actions button')].find(e=>e.innerText.includes('자동 결산'));
      if(b) b.setAttribute('data-qa','settle-go');}""")
    h.tap_sel(p, '[data-qa="settle-go"]', 2.0, '확인')
    # 전투 → 승리 창 → 지도로 → 월정산
    for i in range(50):
        time.sleep(1.5)
        st = p.evaluate(STATE)
        if i % 3 == 1:
            h.shot(p, f'o07_flow{i}')
            print('  5 FLOW', i, st, flush=True)
        if st['modal'] and ('월정산' in st['modal'] or '년차' in st['modal']):
            print('  6 SETTLE OPENED', st, flush=True)
            h.shot(p, 'o08_month_settle')
            break
        # 승리 창이면 [지도로]
        b = p.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
          if(!m) return null; const t=m.innerText;
          if(!/승리|패배|함락|무승부/.test(t)) return null;
          const b=[...m.querySelectorAll('.modal-actions button')].find(e=>/지도로|다음/.test(e.innerText));
          if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:b.innerText.slice(0,16)};}""")
        if b:
            print('  click', b, flush=True)
            p.mouse.click(b['x'], b['y'])
            time.sleep(1.5)
    print('  FINAL', p.evaluate(STATE), flush=True)
    print('  errs', errs[:8], flush=True)
    print('  bad', bad[:8], flush=True)
    h.shot(p, 'o09_final')
    br.close()
