#!/usr/bin/env python3
"""v7.14 — 상점 [🌸 여군사] 탭에서 여군사 패스 2,200원 표기 검수 (로컬 390×844 손클릭)."""
import os
import sys
import time

sys.path.insert(0, '/workspace/work/v714')
import h
from playwright.sync_api import sync_playwright

h.serve()
time.sleep(0.4)

with sync_playwright() as pw:
    br, p, errs, bad = h.new_page(pw)
    h.tap(p, '건너뛰기', 1.2)
    h.tap(p, '새로 시작', 1.8)
    h.tap(p, '1막 천하제일 대난투', 2.0)
    h.tap(p, '조조군', 1.5)
    h.tap(p, '이 세력으로 시작', 2.5)
    h.tap(p, '난투 시작', 1.8)
    h.tap(p, '메뉴', 1.5)
    h.tap(p, '이세계 상점', 2.5)
    print('  INFO', h.info(p)['layers'], h.info(p)['shop'], h.info(p)['tab'])
    h.shot(p, '08_shop_hero')
    # 🌸 여군사 탭으로
    n = p.evaluate("""() => [...document.querySelectorAll('.dlc-tab')]
        .map(e => (e.innerText||'').trim().replace(/\\s+/g,' '))""")
    print('  tabs', n)
    for t in n:
        if '여군사' in t:
            h.tap(p, t, 1.6)
            break
    st = h.info(p)
    print('  INFO tab=', st['tab'])
    h.shot(p, '09_shop_strat')
    body = st['text']
    print('  --- 상점 본문 ---')
    print(body[:1600])
    print('errors', errs)
    print('bad', bad)
    br.close()
