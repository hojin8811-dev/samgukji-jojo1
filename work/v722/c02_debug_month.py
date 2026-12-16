#!/usr/bin/env python3
"""v7.22 — 달 넘김 창 흐름 확인용(디버그): 새 판 → 건너뛰기 → [다음 달]을 누르며 뜨는 창을 그대로 찍는다."""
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
        h.enter_game(p)
        h.open_city(p)
        h.close_modal(p)
        h.tap(p, '건너뛰기', 1.0)
        time.sleep(1.2)
        for step in range(6):
            h.tap(p, '다음 달' if step == 0 else '계속', 2.4, quiet=True) if False else None
            if step == 0:
                h.tap_sel(p, '#btn-city-next', 1.8, 'city next')
            else:
                h.tap(p, '계속', 2.4, quiet=True)
            for k in range(4):
                time.sleep(1.2)
                t = h.modal(p)['text']
                print('  [%d.%d] modal: %r' % (step, k, t[:90].replace('\n', ' | ')), flush=True)
                if not t:
                    break
                if '다음 달' in t:
                    h.tap(p, '다음 달 ▶', 3.0, quiet=True)
                elif '계속' in t:
                    h.tap(p, '계속', 2.6, quiet=True)
                else:
                    h.close_modal(p)
            print('  turn now', p.evaluate('() => SK.state.turn'), 'screen',
                  p.evaluate("() => [...document.querySelectorAll('.screen')].filter(e=>e.classList.contains('active')).map(e=>e.id)"), flush=True)
            if h.box(p, '#btn-city-next'):
                pass
            else:
                h.open_city(p, 2.0)
                h.close_modal(p)
        print('  errs', errs[:4], bad[:4], flush=True)
        br.close()


if __name__ == '__main__':
    main()
