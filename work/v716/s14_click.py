#!/usr/bin/env python3
"""#sy-start 클릭 확인."""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h
from playwright.sync_api import sync_playwright

h.serve()
with sync_playwright() as pw:
    br, p, errs, bad = h.new_page(pw)
    for _ in range(4):
        r = h.find(p, '건너뛰기')
        if not r:
            break
        p.mouse.click(r[0]['x'], r[0]['y'])
        time.sleep(0.8)
    h.tap(p, '새로 시작', 2.8)
    h.close_modal(p)
    h.tap_sel(p, '#sc-story-yan', 2.6, '2막')
    time.sleep(1.0)
    for _ in range(3):
        if not h.modal(p)['text']:
            break
        h.tap(p, '닫기', 0.8)
    h.tap_sel(p, '.sy-ch-go[data-ch="yan_01"]', 2.6, '1화')
    time.sleep(5.2)
    print('  BEFORE', p.evaluate("""()=>({active:[...document.querySelectorAll('.screen.active')].map(e=>e.id),
      sy:!!document.querySelector('#screen-story.active')})"""), flush=True)
    b = h.box(p, '#sy-start')
    print('  BOX', b, flush=True)
    print('  TOP', p.evaluate("(b)=>{const e=document.elementFromPoint(b.x,b.y);return e?e.tagName+'.'+String(e.className).slice(0,30)+'|'+(e.innerText||'').slice(0,20):null;}", b), flush=True)
    p.mouse.click(b['x'], b['y'])
    time.sleep(2.5)
    print('  AFTER', p.evaluate("""()=>({active:[...document.querySelectorAll('.screen.active')].map(e=>e.id),
      modal:(()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];return m?m.innerText.slice(0,80):''})()})"""), flush=True)
    h.shot(p, 'm01_after_start')
    br.close()
