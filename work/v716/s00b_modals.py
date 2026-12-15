#!/usr/bin/env python3
"""모달 안 단추 목록을 본다 (닫기 경로 찾기)."""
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
    print('MODALS', h.modal(p)['text'][:300], flush=True)
    h.shot(p, 'x1')
    h.tap(p, '1막', 2.4)
    h.tap(p, '조조군', 2.4)
    h.tap(p, '이 세력으로 시작', 3.0)
    time.sleep(0.6)
    h.tap(p, '난투 시작', 3.0)
    print('MODAL2', h.modal(p)['text'][:400], flush=True)
    print('BTNS', p.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
      if(!m)return[];return [...m.querySelectorAll('button')].map(e=>{const r=e.getBoundingClientRect();
      return {t:(e.innerText||'').trim().slice(0,30),x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2),w:Math.round(r.width)};}).filter(b=>b.w>1);}"""), flush=True)
    h.shot(p, 'x2')
    br.close()
