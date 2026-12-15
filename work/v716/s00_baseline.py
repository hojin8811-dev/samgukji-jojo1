#!/usr/bin/env python3
"""v7.16 — 지금 화면이 어떻게 생겼는지 먼저 본다 (수정 전 기준 스샷)."""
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
    h.shot(p, 'b00_map')
    print('  MAP TEXT', p.evaluate("()=>document.getElementById('screen-map').innerText")[:600], flush=True)
    h.open_city(p)
    h.shot(p, 'b01_city_domestic')
    print('  CITY DEV', p.evaluate("()=>document.getElementById('city-dev').innerText"), flush=True)
    print('  CITY INFO', p.evaluate("()=>document.getElementById('city-info').innerText"), flush=True)
    print('  errs', errs[:6], 'bad', bad[:6], flush=True)
    br.close()
