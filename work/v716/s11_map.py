#!/usr/bin/env python3
"""v7.16 — 입문 카드·지도 표식·타겟 선택 바 확인."""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h
from playwright.sync_api import sync_playwright

h.serve()
with sync_playwright() as pw:
    br, p, errs, bad = h.new_page(pw)
    # 표지 → 새로 시작까지만 (입문 카드가 뜨는 첫 화면)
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
    time.sleep(1.5)
    h.shot(p, 'j01_map_tour')
    print('  TOUR', p.evaluate("()=>{const e=document.getElementById('strat-tour');return e?e.innerText.slice(0,400):null}"), flush=True)
    # 건너뛰기로 입문 닫기
    r = h.find(p, '건너뛰기')
    if r:
        p.mouse.click(r[0]['x'], r[0]['y'])
        time.sleep(1.2)
    h.shot(p, 'j02_map_markers')
    print('  MARKERS', p.evaluate("""()=>[...document.querySelectorAll('.marker')].slice(0,10).map(e=>[e.dataset.id, e.className])"""), flush=True)
    # 출진 대상 고르기 바
    h.open_city(p)
    h.tap_sel(p, '.city-commands .cmd[data-grp="military"]', 1.6, '군사')
    h.tap(p, '출진 — 이웃 적성 공략', 2.2)
    h.shot(p, 'j03_pickbar')
    print('  PICKBAR', p.evaluate("()=>{const e=document.getElementById('map-pick-bar');return e?e.innerText:null}"), flush=True)
    print('  OVERFLOW', h.overflow(p), flush=True)
    print('  errs', errs[:6], flush=True)
    print('  bad', bad[:6], flush=True)
    br.close()
