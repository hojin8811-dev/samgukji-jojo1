#!/usr/bin/env python3
"""v7.16 — 라이브(hojin8811-dev.github.io)에서 ?v=285 확인: 표지 버전 · 성 요약 · 출진 즉시 개전 · 월정산."""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h
from playwright.sync_api import sync_playwright

LIVE = 'https://hojin8811-dev.github.io/samgukji-jojo1/?v=285'

ST = """() => { const s = window.SK && SK.state;
  return { month: s && s.month, turn: s && s.turn, marches: (s && s.marches || []).length,
    settle: !!(s && s.sortieSettle), battle: !!(window.SKBattle && SKBattle.debug && SKBattle.debug.battle),
    modal: (() => { const ms = [...document.querySelectorAll('#modal-root .modal-layer')];
      const m = ms[ms.length - 1]; return m ? m.innerText.slice(0, 70).replace(/\\n/g, ' | ') : ''; })() }; }"""


def click_modal(p, rx):
    b = p.evaluate("""(rx)=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
      if(!m) return null; const b=[...m.querySelectorAll('.modal-actions button')].find(e=>new RegExp(rx).test(e.innerText));
      if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:b.innerText.slice(0,18)};}""", rx)
    if b:
        p.mouse.click(b['x'], b['y'])
        print('   click', b['t'], flush=True)
        time.sleep(1.8)
    return b


with sync_playwright() as pw:
    br, p, errs, bad = h.new_page(pw, url=LIVE)
    print('  TITLE VER', p.evaluate("()=>{const e=document.getElementById('title-ver');return e?e.innerText:null}"), flush=True)
    for _ in range(4):
        r = h.find(p, '건너뛰기')
        if not r:
            break
        p.mouse.click(r[0]['x'], r[0]['y'])
        time.sleep(0.8)
    h.tap(p, '새로 시작', 2.8)
    h.close_modal(p)
    h.tap(p, '1막', 2.4)
    h.tap(p, '조조군', 2.4)
    h.tap(p, '이 세력으로 시작', 3.0)
    time.sleep(0.6)
    h.tap(p, '난투 시작', 3.0)
    h.close_modal(p)
    time.sleep(1.2)
    h.shot(p, 'x01_live_map')
    r = h.find(p, '건너뛰기')
    if r:
        p.mouse.click(r[0]['x'], r[0]['y'])
        time.sleep(1.0)
    h.open_city(p)
    p.evaluate("()=>{document.getElementById('city-info').scrollIntoView({block:'start'});}")
    time.sleep(0.5)
    h.shot(p, 'x02_live_summary')
    print('  SUMMARY', p.evaluate("()=>document.getElementById('city-info').innerText.replace(/\\n/g,' | ')")[:200], flush=True)
    h.tap_sel(p, '#btn-ci-more', 0.9, '상세')
    print('  DETAIL', p.evaluate("()=>document.getElementById('city-info').innerText.replace(/\\n/g,' | ')")[220:420], flush=True)
    h.tap_sel(p, '#btn-ci-more', 0.8, '접기')
    h.tap_sel(p, '.city-commands .cmd[data-grp="military"]', 1.5, '군사')
    h.tap(p, '출진 — 이웃 적성 공략', 1.8)
    h.tap(p, '소패', 1.8)
    h.tap(p, '출진!', 3.0)
    h.shot(p, 'x03_live_ready')
    print('  MARK', p.evaluate("()=>[...document.querySelectorAll('.march-mark')].map(e=>e.innerText.replace(/\\n/g,' '))"), flush=True)
    h.tap(p, '다음 달', 2.0)
    click_modal(p, '다음 달')
    print('  ARRIVAL', p.evaluate(ST), flush=True)
    h.shot(p, 'x04_live_arrival')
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
    h.shot(p, 'x05_live_battle')
    h.tap_sel(p, '#btn-auto-settle', 1.4, '자동 결산')
    p.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
      if(!m) return; const b=[...m.querySelectorAll('.modal-actions button')].find(e=>e.innerText.includes('자동 결산'));
      if(b) b.setAttribute('data-qa','sg');}""")
    h.tap_sel(p, '[data-qa="sg"]', 2.0, '확인')
    for i in range(30):
        time.sleep(1.2)
        st = p.evaluate(ST)
        if '월정산' in (st['modal'] or ''):
            print('  SETTLE', st, flush=True)
            break
        click_modal(p, '지도로')
    h.shot(p, 'x06_live_settle')
    print('  OVERFLOW', h.overflow(p), flush=True)
    print('  errs', errs[:8], flush=True)
    print('  bad', bad[:8], flush=True)
    br.close()
