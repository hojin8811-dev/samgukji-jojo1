#!/usr/bin/env python3
"""v7.16 — 성 요약·장수 창·전투 예고 손클릭 확인."""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h
from playwright.sync_api import sync_playwright


def dump(p, tag):
    print(f'--- {tag}: modal={h.modal(p)["text"][:400].replace(chr(10), " | ")!r}', flush=True)


h.serve()
with sync_playwright() as pw:
    br, p, errs, bad = h.new_page(pw)
    h.enter_game(p)
    r = h.find(p, '건너뛰기')
    if r:
        p.mouse.click(r[0]['x'], r[0]['y'])
        time.sleep(1.0)
    h.open_city(p)
    h.shot(p, 'f01_city_diet')
    print('  INFO', p.evaluate("()=>document.getElementById('city-info').innerText"), flush=True)
    print('  OVERFLOW', h.overflow(p), flush=True)
    h.tap_sel(p, '#btn-ci-more', 1.2, '상세')
    h.shot(p, 'f02_city_detail')
    print('  INFO2', p.evaluate("()=>document.getElementById('city-info').innerText"), flush=True)
    h.tap_sel(p, '#btn-ci-more', 1.0, '접기')
    # 장수 상세
    h.tap_sel(p, '.ct-tab[data-tab="generals"]', 1.6, '장수')
    card = p.evaluate("""()=>{const e=document.querySelector('#city-generals .gen-card');
      if(!e) return null; e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect();
      return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)};}""")
    if card:
        p.mouse.click(card['x'], card['y'])
        time.sleep(1.4)
        h.shot(p, 'f03_general_first')
        dump(p, '장수 첫탭')
    # ⓘ 로 상세
    b = p.evaluate("""()=>{const e=document.querySelector('#city-generals .gc-info');
      if(!e) return null; e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect();
      return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)};}""")
    if b:
        p.mouse.click(b['x'], b['y'])
        time.sleep(1.5)
        h.shot(p, 'f04_hero_info')
        dump(p, '장수 상세')
        print('  NOTE?', p.evaluate("()=>{const e=document.querySelector('#modal-root .modal-layer:last-child .txf');return e? e.outerHTML.slice(0,200):null}"), flush=True)
    print('  errs', errs[:6], flush=True)
    print('  bad', bad[:6], flush=True)
    br.close()
