#!/usr/bin/env python3
"""성 요약 스크롤 스샷 (기본 vs 상세)."""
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
    time.sleep(0.8)
    h.shot(p, 'f05_summary_collapsed')
    h.tap_sel(p, '#btn-ci-more', 1.0, '상세')
    p.evaluate("()=>{document.getElementById('city-info').scrollIntoView({block:'start'});}")
    time.sleep(0.8)
    h.shot(p, 'f06_summary_detail')
    print('  errs', errs[:4], flush=True)
    br.close()
