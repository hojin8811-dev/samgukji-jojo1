#!/usr/bin/env python3
"""모달·탭 탐색용 — 각 단계에서 보이는 단추 문구를 찍는다."""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h
from playwright.sync_api import sync_playwright

BTNS = """()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
  const root = m || document;
  return [...root.querySelectorAll('button')].map(e=>{const r=e.getBoundingClientRect();
  return {t:(e.innerText||'').trim().replace(/\\s+/g,' ').slice(0,40),x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2),w:Math.round(r.width)};}).filter(b=>b.w>1);}"""


def dump(p, tag):
    print(f'--- {tag}: modal={h.modal(p)["text"][:200].replace(chr(10), " | ")!r}', flush=True)
    print('   BTNS', [b['t'] for b in p.evaluate(BTNS)][:20], flush=True)


h.serve()
with sync_playwright() as pw:
    br, p, errs, bad = h.new_page(pw)
    h.enter_game(p)
    # 튜토리얼 접기
    r = h.find(p, '건너뛰기')
    print('tour skip', r[:2], flush=True)
    if r:
        p.mouse.click(r[0]['x'], r[0]['y'])
        time.sleep(1.2)
    h.shot(p, 'c00_map_clean')
    h.open_city(p)
    r = h.find(p, '건너뛰기')
    print('tour skip2', r[:2], flush=True)
    if r:
        p.mouse.click(r[0]['x'], r[0]['y'])
        time.sleep(1.2)
    h.shot(p, 'c01_city_clean')
    dump(p, 'city')
    h.tap(p, '시설', 1.6)
    h.shot(p, 'c02_city_facility')
    h.tap(p, '장수', 1.6)
    h.shot(p, 'c03_city_generals')
    dump(p, 'generals')
    # 장수 한 명 눌러 상세
    card = p.evaluate("""()=>{const e=document.querySelector('#city-generals .cg, #city-generals button, .gen-card, .city-general-strip button');
      if(!e) return null; e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect();
      return {x:r.left+r.width/2,y:r.top+r.height/2,t:e.innerText.slice(0,40),cls:e.className};}""")
    print('GEN CARD', card, flush=True)
    if card:
        p.mouse.click(card['x'], card['y'])
        time.sleep(1.6)
        h.shot(p, 'c04_general_detail')
        dump(p, 'gen-detail')
    print('errs', errs[:4], flush=True)
    br.close()
