#!/usr/bin/env python3
"""v7.22 (C) 턴이 흐르면 잠긴 메뉴가 하나씩 열리는가 + [건너뛰기] 뒤 초보 배너 복귀 + 관리자 모드 무잠금."""
import os
import sys
import time

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h


def locks(p):
    return p.evaluate("""() => [...document.querySelectorAll('.city-commands .cmd[data-grp]')].map(b =>
        (b.dataset.grp + ':' + (b.classList.contains('ob-lock') ? 'LOCK(' + ((b.querySelector('small')||{}).textContent||'') + ')' : 'open')))""")


def info(p):
    return p.evaluate("""() => ({
      turn: SK.state && SK.state.turn,
      onb: SK.state && SK.state.onb ? SK.state.onb : null,
      banner: (() => { const b = document.getElementById('novice-quest-banner'); return b ? !b.hidden : null; })(),
      guide: (() => { const g = document.getElementById('ob-guide'); return g ? !g.hidden : null; })(),
      body: document.body.className,
    })""")


def next_month(p):
    if h.box(p, '#btn-city-next'):
        h.tap_sel(p, '#btn-city-next', 1.6, 'city next')
    else:
        h.tap_sel(p, '#btn-next-month', 1.6, 'map next')
    for _ in range(5):
        t = h.modal(p)['text']
        if not t:
            break
        if '다음 달' in t:
            h.tap(p, '다음 달 ▶', 3.4, quiet=True)
        elif '계속' in t:
            h.tap(p, '계속', 2.6, quiet=True)
        else:
            h.close_modal(p)
        time.sleep(0.9)
    for _ in range(3):
        if not h.modal(p)['text']:
            break
        h.close_modal(p)
        time.sleep(0.9)


def main():
    h.serve()
    with sync_playwright() as pw:
        # ── ① 새 게임: 건너뛰기 → 초보 배너 복귀 → 턴 2·3·4 해금
        br, p, errs, bad = h.new_page(pw)
        h.enter_game(p)
        h.open_city(p)
        h.close_modal(p)
        time.sleep(0.8)
        print('  turn1', info(p), flush=True)
        h.shot(p, 'c01_turn1')
        h.tap(p, '건너뛰기', 1.2)
        time.sleep(1.6)
        print('  after skip', info(p), flush=True)
        h.shot(p, 'c02_after_skip')
        for i in range(3):
            next_month(p)
            print('  month →', info(p), 'locks', locks(p), flush=True)
            h.shot(p, 'c0%d_month%d' % (3 + i, 3 + i))
            if not h.box(p, '#btn-city-next'):
                h.open_city(p)
                h.close_modal(p)
        print('  errs', errs[:4], bad[:4], flush=True)
        br.close()

        # ── ② 관리자 모드 새 게임: 잠금 0
        br, p, errs, bad = h.new_page(pw, url=h.URL + '&admin=1')
        h.enter_game(p)
        h.open_city(p)
        h.close_modal(p)
        time.sleep(0.9)
        print('  ADMIN', info(p), 'locks', locks(p), flush=True)
        h.shot(p, 'c07_admin_city')
        print('  admin errs', errs[:4], bad[:4], flush=True)
        br.close()


if __name__ == '__main__':
    main()
