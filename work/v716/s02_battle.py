#!/usr/bin/env python3
"""전장 진입 → 예고 창·장수 창 스샷."""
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
    print(f'--- {tag}: modal={h.modal(p)["text"][:400].replace(chr(10), " | ")!r}', flush=True)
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
    h.tap_sel(p, '.city-commands .cmd[data-grp="military"]', 1.6, '군사')
    h.tap(p, '출진 — 이웃 적성 공략', 2.0)
    h.tap(p, '소패', 2.0)
    h.tap(p, '출진!', 3.5)
    dump(p, '출진!')
    h.shot(p, 'd05_after_sortie')
    # 길목 요격전·도착 안내가 뜨면 진행
    for _ in range(6):
        b = p.evaluate(BTNS)
        if not b:
            break
        h.tap(p, '계속', 1.5) or h.tap(p, '확인', 1.5) or h.tap(p, '닫기', 1.5)
    h.shot(p, 'd06_map_marched')
    dump(p, 'after')
    print('  errs', errs[:4], flush=True)
    br.close()
