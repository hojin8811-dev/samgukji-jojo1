#!/usr/bin/env python3
"""v7.15 — 상점 [🌸 여군사] 탭 여군사 패스 카드 실측(가격·단추·Billing ID) · 390×844 손클릭."""
import json
import sys
import time

sys.path.insert(0, '/workspace/work/v714')
import h
from playwright.sync_api import sync_playwright

h.serve()
time.sleep(0.4)

CARD = """() => {
  const c = document.querySelector('.dlc-card[data-prod="pass_strategist_pack"]');
  if (!c) return null;
  const r = c.getBoundingClientRect();
  const btn = c.querySelector('button.dlc-buy');
  const br = btn ? btn.getBoundingClientRect() : null;
  const sw = c.querySelector('input[data-act="test"]');
  const sr = sw ? sw.closest('label').getBoundingClientRect() : null;
  return { text: c.innerText,
    box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)],
    btn: btn ? btn.innerText.trim() : null, disabled: btn ? btn.disabled : null,
    btnBox: br ? [Math.round(br.left), Math.round(br.top), Math.round(br.width), Math.round(br.height)] : null,
    swOn: sw ? sw.checked : null,
    swXY: sr ? [Math.round(sr.left + sr.width / 2), Math.round(sr.top + sr.height / 2)] : null,
    inViewport: r.top >= 0 && r.bottom <= innerHeight };
}"""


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
                         ('조조군', 1.5), ('이 세력으로 시작', 2.5), ('난투 시작', 1.8)]:
        h.tap(p, needle, wait)
    print('  shop open:', open_shop(p), 'tab:', h.info(p)['tab'])
    h.tap_tab(p, '여군사')
    print('  tab now:', h.info(p)['tab'].replace('\n', ' '))
    c = p.evaluate(CARD)
    print('  CARD', json.dumps({k: c[k] for k in ('box', 'btn', 'disabled', 'btnBox', 'swOn', 'swXY', 'inViewport')}, ensure_ascii=False))
    print('  TEXT', c['text'].replace('\n', ' | '))
    h.shot(p, '09_shop_strat')
    p.evaluate("""() => { const c = document.querySelector('.dlc-card[data-prod="pass_strategist_pack"]');
        if (c) c.scrollIntoView({block: 'center'}); }""")
    time.sleep(0.6)
    h.shot(p, '10_pass_card')
    print('errors', errs)
    print('bad', bad)
    br.close()
