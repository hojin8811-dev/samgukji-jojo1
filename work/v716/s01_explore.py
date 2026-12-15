#!/usr/bin/env python3
"""출진 → 전장 진입까지 화면 탐색 (셀렉터 클릭)."""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h
from playwright.sync_api import sync_playwright

BTNS = """()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
  const root = m || document;
  return [...root.querySelectorAll('button')].map(e=>{const r=e.getBoundingClientRect();
  return {t:(e.innerText||'').trim().replace(/\\s+/g,' ').slice(0,44),x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2),w:Math.round(r.width)};}).filter(b=>b.w>1);}"""


def dump(p, tag):
    print(f'--- {tag}: modal={h.modal(p)["text"][:300].replace(chr(10), " | ")!r}', flush=True)
    print('   BTNS', [b['t'] for b in p.evaluate(BTNS)][:24], flush=True)


h.serve()
with sync_playwright() as pw:
    br, p, errs, bad = h.new_page(pw)
    h.enter_game(p)
    r = h.find(p, '건너뛰기')
    if r:
        p.mouse.click(r[0]['x'], r[0]['y'])
        time.sleep(1.0)
    h.open_city(p)
    h.tap_sel(p, '.city-commands .cmd[data-grp="military"]', 1.8, '군사')
    dump(p, '군사')
    h.shot(p, 'd01_military')
    h.tap(p, '출진', 2.0)
    dump(p, '출진')
    h.shot(p, 'd02_sortie')
    print('  errs', errs[:4], flush=True)
    br.close()
