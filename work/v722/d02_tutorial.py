#!/usr/bin/env python3
"""v7.22 (D-2) 3분 입문(튜토리얼) — 이 가이드·잠금이 끼어들지 않는지."""
import os
import sys
import time

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h


def main():
    h.serve()
    with sync_playwright() as pw:
        br, p, errs, bad = h.new_page(pw)
        # 오프닝 4컷 건너뛰기
        for _ in range(5):
            r = h.find(p, '건너뛰기')
            if not r:
                break
            p.mouse.click(r[0]['x'], r[0]['y'])
            time.sleep(1.0)
        h.tap(p, '3분 입문', 4.0)
        h.close_modal(p)
        time.sleep(2.0)
        h.shot(p, 'd04_tutorial_open')
        print('  tut flags', p.evaluate("""() => ({
          isTut: !!(SK.isTutorial && SK.isTutorial()), st: SK.state ? !!SK.state.tutorial : null,
          screen: [...document.querySelectorAll('.screen')].filter(e=>e.classList.contains('active')).map(e=>e.id),
          guide: (() => { const g = document.getElementById('ob-guide'); return g ? !g.hidden : false; })(),
          body: document.body.className,
          onb: !!(SK.state && SK.state.onb)})"""), flush=True)
        # 성 화면으로 가서 잠금이 없는지
        h.open_city(p)
        h.close_modal(p)
        time.sleep(1.0)
        print('  tut locks', p.evaluate("() => [...document.querySelectorAll('.city-commands .cmd[data-grp]')].map(b => b.dataset.grp + ':' + (b.classList.contains('ob-lock') ? 'LOCK' : 'open'))"), flush=True)
        h.shot(p, 'd05_tutorial_city')
        print('  errs', errs[:4], bad[:4], flush=True)
        br.close()


if __name__ == '__main__':
    main()
