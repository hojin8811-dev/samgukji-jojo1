#!/usr/bin/env python3
"""v7.14 — 여군사 패스 '테스트 해금' 스위치로 지급 경로(잠금→해금) 확인."""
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
  const btn = c.querySelector('button.dlc-buy');
  const sw = c.querySelector('input[data-act="test"]');
  const r = sw ? sw.closest('label').getBoundingClientRect() : null;
  return { btn: btn ? btn.innerText.trim() : null, disabled: btn ? btn.disabled : null,
           swOn: sw ? sw.checked : null,
           swXY: r ? [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)] : null,
           unlocked: (() => { try { return JSON.parse(localStorage.getItem('unlockedDlc') || '[]'); } catch (e) { return null; } })() };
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
                         ('조조군', 1.5), ('이 세력으로 시작', 2.5), ('난투 시작', 1.8),
                         ]:
        h.tap(p, needle, wait)
    print('  shop open:', open_shop(p))
    h.tap_tab(p, '여군사')
    before = p.evaluate(CARD)
    print('  BEFORE', json.dumps({k: before[k] for k in ('btn', 'disabled', 'swOn', 'unlocked')}, ensure_ascii=False))
    x, y = before['swXY']
    p.mouse.click(x, y)
    time.sleep(1.6)
    after = p.evaluate(CARD)
    print('  AFTER ', json.dumps({k: after[k] for k in ('btn', 'disabled', 'swOn', 'unlocked')}, ensure_ascii=False))
    h.shot(p, '11_pass_unlocked')
    # 다시 꺼서 잠금 상태로 되돌린다(검수 흔적 남기지 않기 — localStorage 는 이 브라우저에만)
    p.mouse.click(x, y)
    time.sleep(1.2)
    back = p.evaluate(CARD)
    print('  REVOKE', json.dumps({k: back[k] for k in ('btn', 'disabled', 'swOn', 'unlocked')}, ensure_ascii=False))
    print('errors', errs)
    print('bad', bad)
    br.close()
