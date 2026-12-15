#!/usr/bin/env python3
"""v7.16 — 성 요약 상세 재확인 + 여군사 주아 문구 확인."""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h
from playwright.sync_api import sync_playwright

h.serve()
with sync_playwright() as pw:
    br, p, errs, bad = h.new_page(pw)
    h.enter_game(p)
    r = h.find(p, '건너뛰기')
    if r:
        p.mouse.click(r[0]['x'], r[0]['y'])
        time.sleep(1.0)
    h.open_city(p)
    p.evaluate("()=>{document.getElementById('city-info').scrollIntoView({block:'start'});}")
    time.sleep(0.5)
    print('  COLLAPSED', p.evaluate("()=>document.getElementById('city-info').innerText.replace(/\\n/g,' | ')")[200:520], flush=True)
    h.tap_sel(p, '#btn-ci-more', 0.9, '상세')
    time.sleep(0.4)
    print('  DETAIL', p.evaluate("()=>document.getElementById('city-info').innerText.replace(/\\n/g,' | ')")[200:560], flush=True)
    h.shot(p, 'z11_summary_detail')
    h.tap_sel(p, '#btn-ci-more', 0.8, '접기')
    # 여군사 창 — 12명 중 주아까지 넘기며 문구 확인
    h.tap_sel(p, '#btn-strat', 1.8, '여군사')
    found = None
    for i in range(14):
        txt = p.evaluate("()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];return m?m.innerText:'';}")
        if '주아' in txt:
            found = txt
            break
        b = p.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
          if(!m) return null; const b=[...m.querySelectorAll('button')].find(e=>/›|다음/.test(e.innerText));
          if(!b) return null; const r=b.getBoundingClientRect(); if(r.width<2) return null;
          return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
        if not b:
            break
        p.mouse.click(b['x'], b['y'])
        time.sleep(0.9)
    print('  JUA', (found or '')[:260].replace('\n', ' | '), flush=True)
    h.shot(p, 'z12_jua')
    print('  errs', errs[:4], flush=True)
    br.close()
