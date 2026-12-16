#!/usr/bin/env python3
"""v7.22 (D) 부작용 점검 — ① 3분 입문(튜토리얼)에서는 잠금·가이드 0 ② 가로 844×390 은 세로 전용 안내만
   ③ 넘침 0 · 콘솔 0 (세로/가로)."""
import os
import sys
import time

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h


def main():
    h.serve()
    with sync_playwright() as pw:
        # ① 입문 튜토리얼
        br, p, errs, bad = h.new_page(pw)
        h.tap(p, '3분 입문', 3.0)
        time.sleep(1.5)
        h.shot(p, 'd01_tutorial')
        print('  tutorial: guide', p.evaluate("() => { const g = document.getElementById('ob-guide'); return g ? !g.hidden : false; }"),
              'body', p.evaluate('() => document.body.className'),
              'locks', p.evaluate("() => document.querySelectorAll('.city-commands .cmd.ob-lock').length"), flush=True)
        print('  tutorial errs', errs[:3], bad[:3], flush=True)
        br.close()

        # ② 가로 844×390
        br, p, errs, bad = h.new_page(pw, w=844, hh=390)
        h.enter_game(p, skip_open=True)
        time.sleep(1.2)
        h.shot(p, 'd02_landscape')
        print('  landscape gate', p.evaluate("""() => {
          const g = document.querySelector('.rotate-gate');
          return g ? {shown: getComputedStyle(g).display !== 'none', text: (g.innerText||'').slice(0, 30)} : null;
        }"""), flush=True)
        print('  landscape errs', errs[:3], bad[:3], flush=True)
        br.close()

        # ③ 세로 새 게임 — 넘침·콘솔
        br, p, errs, bad = h.new_page(pw)
        h.enter_game(p)
        h.open_city(p)
        h.close_modal(p)
        time.sleep(1.0)
        print('  portrait', p.evaluate("""() => ({docW: document.documentElement.scrollWidth, vw: window.innerWidth,
            bodyW: document.body.scrollWidth, errs: (window.__errs||[]).length})"""), flush=True)
        h.shot(p, 'd03_portrait')
        print('  errs', errs[:5], bad[:5], flush=True)
        br.close()


if __name__ == '__main__':
    main()
