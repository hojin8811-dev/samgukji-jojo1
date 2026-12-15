#!/usr/bin/env python3
"""v7.14 — 다른 1,900원 상품(세이브 슬롯·응원 팩)이 그대로인지 확인."""
import json
import sys
import time

sys.path.insert(0, '/workspace/work/v714')
import h
from playwright.sync_api import sync_playwright

h.serve()
time.sleep(0.4)

GOODS = """() => [...document.querySelectorAll('.dlc-card.goods')].map(c => {
  const b = c.querySelector('button.dlc-buy');
  return { prod: c.getAttribute('data-prod'), btn: b ? b.innerText.trim() : null };
})"""


def open_shop(p):
    for attempt in range(3):
        if h.info(p)['shop']:
            return True
        if attempt == 0:
            h.tap(p, '메뉴', 1.4)
        h.tap(p, '이세계 상점', 2.6)
    return h.info(p)['shop']


with sync_playwright() as pw:
    br, p, errs, bad = h.new_page(pw)
    for needle, wait in [('건너뛰기', 1.2), ('새로 시작', 1.8), ('1막 천하제일 대난투', 2.0),
                         ('조조군', 1.5), ('이 세력으로 시작', 2.5), ('난투 시작', 1.8),
                         ]:
        h.tap(p, needle, wait)
    print('  shop open:', open_shop(p))
    h.tap_tab(p, '편의')
    rows = p.evaluate(GOODS)
    for r in rows:
        print(f"  {r['prod']:<24} {r['btn']}")
    h.shot(p, '12_shop_goods')
    h.tap_tab(p, '여군사')
    rows2 = p.evaluate("""() => [...document.querySelectorAll('.dlc-card[data-prod^=\\"strat_\\"]')].map(c => {
      const b = c.querySelector('button.dlc-buy'); return { prod: c.getAttribute('data-prod'), btn: b ? b.innerText.trim() : null }; })""")
    print('  단품(관리자 모드라 전부 보유로 보임):', json.dumps(rows2[:3], ensure_ascii=False))
    print('  UNIT_PRICE(코드 정본):', p.evaluate('() => (window.SK && SK.STRATEGIST_PRICE) || null'))
    print('errors', errs)
    print('bad', bad)
    br.close()
