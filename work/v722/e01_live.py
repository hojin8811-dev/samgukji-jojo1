#!/usr/bin/env python3
"""v7.22 라이브 검수 — https://hojin8811-dev.github.io/samgukji-jojo1/?v=291
   표지 v7.22 확인 → 새 게임 → 지도 가이드 → 성 화면 잠금 3칸 → 잠긴 단추 한 줄 안내."""
import os
import sys
import time

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h

LIVE = 'https://hojin8811-dev.github.io/samgukji-jojo1/?v=292'


def main():
    with sync_playwright() as pw:
        br, p, errs, bad = h.new_page(pw, url=LIVE, w=390, hh=844)
        h.enter_game(p)
        time.sleep(1.4)
        print('  LIVE guide', p.evaluate("""() => { const g = document.getElementById('ob-guide');
          return {box: g ? !g.hidden : false, n: g ? (g.querySelector('.obg-n')||{}).textContent : '',
                  text: g ? (g.querySelector('.obg-tx')||{}).innerText : '', body: document.body.className}; }"""), flush=True)
        h.shot(p, 'e01_live_map')
        h.open_city(p)
        h.close_modal(p)
        time.sleep(1.0)
        print('  LIVE locks', p.evaluate("""() => [...document.querySelectorAll('.city-commands .cmd[data-grp]')].map(b =>
            b.dataset.grp + ':' + (b.classList.contains('ob-lock') ? ((b.querySelector('small')||{}).textContent||'LOCK') : 'open'))"""), flush=True)
        print('  LIVE guide(city)', p.evaluate("() => { const g = document.getElementById('ob-guide'); return g ? !g.hidden : false; }"), flush=True)
        h.shot(p, 'e02_live_city')
        h.tap_sel(p, '.city-commands .cmd[data-grp="tech"]', 1.0, 'locked tech')
        print('  LIVE locked tap toast', p.evaluate("()=>{const t=document.getElementById('toast');return t&&!t.hidden?t.textContent:''}"), flush=True)
        h.shot(p, 'e03_live_locked')
        print('  LIVE ver', p.evaluate("() => { const e = document.getElementById('title-ver'); return e ? e.textContent : null; }"), flush=True)
        print('  LIVE errs', errs[:5], bad[:5], flush=True)
        br.close()


if __name__ == '__main__':
    main()
