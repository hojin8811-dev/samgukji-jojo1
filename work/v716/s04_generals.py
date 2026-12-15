#!/usr/bin/env python3
"""성 장수 탭 · 장수 상세 창 스샷."""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h
from playwright.sync_api import sync_playwright


def dump(p, tag):
    print(f'--- {tag}: modal={h.modal(p)["text"][:500].replace(chr(10), " | ")!r}', flush=True)


h.serve()
with sync_playwright() as pw:
    br, p, errs, bad = h.new_page(pw)
    h.enter_game(p)
    r = h.find(p, '건너뛰기')
    if r:
        p.mouse.click(r[0]['x'], r[0]['y'])
        time.sleep(1.0)
    h.open_city(p)
    h.tap_sel(p, '.ct-tab[data-tab="generals"]', 1.8, '장수탭')
    h.shot(p, 'e01_generals_tab')
    print('  AP', p.evaluate("()=>{const e=document.getElementById('city-ap');return e?e.innerText.slice(0,300):null}"), flush=True)
    print('  STRIP', p.evaluate("()=>{const e=document.getElementById('city-generals');return e?e.innerText.slice(0,400):null}"), flush=True)
    card = p.evaluate("""()=>{const e=document.querySelector('#city-generals button, #city-ap button');
      if(!e) return null; e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect();
      return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2),t:e.innerText.slice(0,40),cls:String(e.className)};}""")
    print('  CARD', card, flush=True)
    if card:
        p.mouse.click(card['x'], card['y'])
        time.sleep(1.6)
        dump(p, '상세')
        h.shot(p, 'e02_general_detail')
    print('  errs', errs[:4], flush=True)
    br.close()
