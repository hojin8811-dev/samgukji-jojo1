#!/usr/bin/env python3
"""브리핑 창이 어디에 그려지는지 확인."""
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
    time.sleep(1.0)
    print('  OUTER', p.evaluate("""()=>{const b=[...document.querySelectorAll('button')].filter(e=>/출진/.test(e.innerText)&&e.getBoundingClientRect().width>2);
      return b.map(e=>{const r=e.getBoundingClientRect();
        const chain=[]; let n=e; while(n&&n.id!==undefined&&chain.length<6){chain.push((n.id?'#'+n.id:'')+'.'+(typeof n.className==='string'?n.className.split(' ')[0]:'')); n=n.parentElement;}
        return {t:e.innerText.trim().slice(0,16), x:Math.round(r.left+r.width/2), y:Math.round(r.top+r.height/2), chain:chain.join('<')};});}"""), flush=True)
    br.close()
