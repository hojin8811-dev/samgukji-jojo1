#!/usr/bin/env python3
"""v7.16 최종 검수 (390×844 · ?v=285): 성 요약 · 장수 상세 · 여군사 주아 · 출진 즉시 개전."""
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


h.serve()
with sync_playwright() as pw:
    br, p, errs, bad = h.new_page(pw)
    h.enter_game(p)
    print('  VER', p.evaluate("()=>document.getElementById('title-ver')?1:0"), flush=True)
    r = h.find(p, '건너뛰기')
    if r:
        p.mouse.click(r[0]['x'], r[0]['y'])
        time.sleep(1.0)
    h.open_city(p)
    # ① 성 요약 접힘/펼침
    p.evaluate("()=>{document.getElementById('city-info').scrollIntoView({block:'start'});}")
    time.sleep(0.5)
    h.shot(p, 'z01_summary')
    print('  SUMMARY', p.evaluate("()=>document.getElementById('city-info').innerText.replace(/\\n/g,' | ')")[:300], flush=True)
    h.tap_sel(p, '#btn-ci-more', 0.9, '상세')
    time.sleep(0.4)
    h.shot(p, 'z02_summary_detail')
    print('  SUMMARY2', p.evaluate("()=>document.getElementById('city-info').innerText.replace(/\\n/g,' | ')")[:300], flush=True)
    h.tap_sel(p, '#btn-ci-more', 0.8, '접기')
    # ② 여군사 주아 문구
    h.tap_sel(p, '#btn-strat', 1.6, '여군사')
    txt = p.evaluate("()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];return m?m.innerText:'';}")
    print('  STRAT has 주아', '주아' in txt, '| 개전 사기', '개전 사기' in txt or '사기 +5' in txt, flush=True)
    h.shot(p, 'z03_strategist')
    click_modal(p, '닫기')
    h.tap(p, '닫기', 0.8)
    # ③ 장수 상세 ? 접힘
    h.tap_sel(p, '.ct-tab[data-tab="generals"]', 1.5, '장수')
    b = p.evaluate("""()=>{const e=document.querySelector('#city-generals .gc-info');
      if(!e) return null; e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect();
      return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)};}""")
    if b:
        p.mouse.click(b['x'], b['y'])
        time.sleep(1.4)
        h.shot(p, 'z04_hero')
        print('  HERO folds', p.evaluate("()=>document.querySelectorAll('#modal-root .modal-layer:last-child details.txf').length"), flush=True)
        h.tap(p, '닫기', 0.8)
    h.tap_sel(p, '.ct-tab[data-tab="domestic"]', 1.2, '내정')
    # ④ 출진 → 턴 종료 → 개전 → 월정산
    h.tap_sel(p, '.city-commands .cmd[data-grp="military"]', 1.5, '군사')
    h.tap(p, '출진 — 이웃 적성 공략', 1.8)
    h.tap(p, '소패', 1.8)
    h.tap(p, '출진!', 3.0)
    h.shot(p, 'z05_map_ready')
    print('  MARK', p.evaluate("()=>[...document.querySelectorAll('.march-mark')].map(e=>e.innerText.replace(/\\n/g,' '))"), flush=True)
    h.tap(p, '다음 달', 2.0)
    click_modal(p, '다음 달')
    print('  ARRIVAL', p.evaluate(STATE), flush=True)
    h.shot(p, 'z06_arrival')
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
    h.shot(p, 'z07_battle')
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
    h.shot(p, 'z08_settle')
    print('  OVERFLOW', h.overflow(p), flush=True)
    print('  errs', errs[:8], flush=True)
    print('  bad', bad[:8], flush=True)
    br.close()
