#!/usr/bin/env python3
"""v7.16 회귀 — ① 출진 없이 [턴 종료] → 바로 월정산 ② 열전 2막 1화 [자동 결산] 승리."""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h
from playwright.sync_api import sync_playwright

ST = """() => { const s = window.SK && SK.state;
  return { month: s && s.month, turn: s && s.turn, battle: !!(window.SKBattle && SKBattle.debug && SKBattle.debug.battle),
    modal: (() => { const ms = [...document.querySelectorAll('#modal-root .modal-layer')];
      const m = ms[ms.length - 1]; return m ? m.innerText.slice(0, 60).replace(/\\n/g, ' | ') : ''; })() }; }"""


def click_modal(p, rx):
    b = p.evaluate("""(rx)=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
      if(!m) return null; const b=[...m.querySelectorAll('.modal-actions button')].find(e=>new RegExp(rx).test(e.innerText));
      if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:b.innerText.slice(0,18)};}""", rx)
    if b:
        p.mouse.click(b['x'], b['y'])
        print('   click', b['t'], flush=True)
        time.sleep(1.6)
    return b


h.serve()
with sync_playwright() as pw:
    # ① 출진 없이 턴 종료
    br, p, errs, bad = h.new_page(pw)
    h.enter_game(p)
    r = h.find(p, '건너뛰기')
    if r:
        p.mouse.click(r[0]['x'], r[0]['y'])
        time.sleep(1.0)
    h.open_city(p)
    h.tap(p, '다음 달', 2.0)
    click_modal(p, '다음 달')
    print('  1 PLAIN TURN END', p.evaluate(ST), flush=True)
    h.shot(p, 'w01_plain_month')
    print('  1 errs', errs[:4], flush=True)
    h.tap(p, '계속', 1.5)
    h.tap(p, '닫기', 1.2)
    print('  1b', p.evaluate(ST), flush=True)
    br.close()

    # ② 열전 2막 1화 자동 결산
    br2, p2, errs2, bad2 = h.new_page(pw)
    for _ in range(4):
        r = h.find(p2, '건너뛰기')
        if not r:
            break
        p2.mouse.click(r[0]['x'], r[0]['y'])
        time.sleep(0.8)
    h.tap(p2, '새로 시작', 2.8)
    h.close_modal(p2)
    h.tap_sel(p2, '#sc-story-yan', 2.6, '2막')
    time.sleep(1.0)
    for _ in range(3):
        if not h.modal(p2)['text']:
            break
        h.tap(p2, '닫기', 0.8)
    h.tap_sel(p2, '.sy-ch-go[data-ch="yan_01"]', 2.4, '1화')
    for i in range(14):
        time.sleep(0.8)
        if '작전' in h.modal(p2)['text']:
            break
    b = p2.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
      if(!m) return null; const b=[...m.querySelectorAll('.modal-actions button')].find(e=>/출진/.test(e.innerText));
      if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    if b:
        p2.mouse.click(b['x'], b['y'])
        time.sleep(3.2)
    # 인트로 대사 넘기기
    for _ in range(10):
        ib = p2.evaluate("""()=>{const c=document.querySelector('#battle-overlay .intro-card, #battle-overlay .event-card');
          if(!c) return null; const r=c.getBoundingClientRect(); if(r.width<2) return null;
          return {x:Math.round(r.right-24),y:Math.round(r.bottom-8)};}""")
        if ib:
            p2.mouse.click(ib['x'], ib['y'])
            time.sleep(0.4)
            continue
        b2 = p2.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
          if(!m) return null; const b=[...m.querySelectorAll('.modal-actions button')].find(e=>/다음 ▸|계속/.test(e.innerText));
          if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
        if b2:
            p2.mouse.click(b2['x'], b2['y'])
            time.sleep(0.5)
            continue
        break
    print('  2 STORY BATTLE', p2.evaluate(ST), flush=True)
    h.tap_sel(p2, '#btn-auto-settle', 1.4, '자동 결산')
    p2.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
      if(!m) return; const b=[...m.querySelectorAll('.modal-actions button')].find(e=>e.innerText.includes('자동 결산'));
      if(b) b.setAttribute('data-qa','sg');}""")
    h.tap_sel(p2, '[data-qa="sg"]', 2.0, '확인')
    res = ''
    for i in range(40):
        time.sleep(1.2)
        st = p2.evaluate(ST)
        if '승리' in (st['modal'] or '') or '패배' in (st['modal'] or ''):
            res = st['modal']
            break
        if i % 8 == 7:
            for _ in range(4):
                ib = p2.evaluate("""()=>{const c=document.querySelector('#battle-overlay .intro-card, #battle-overlay .event-card');
                  if(!c) return null; const r=c.getBoundingClientRect(); if(r.width<2) return null;
                  return {x:Math.round(r.right-24),y:Math.round(r.bottom-8)};}""")
                if not ib:
                    break
                p2.mouse.click(ib['x'], ib['y'])
                time.sleep(0.4)
    print('  2 RESULT', res.replace('\n', ' | ')[:120], flush=True)
    h.shot(p2, 'w02_story_result')
    print('  2 errs', errs2[:6], flush=True)
    print('  2 bad', bad2[:4], flush=True)
    br2.close()
