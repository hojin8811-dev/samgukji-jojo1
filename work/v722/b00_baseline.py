#!/usr/bin/env python3
"""v7.22 — 현재(v7.21) 새 게임 첫 화면 그대로 찍어 정보량을 눈으로 본다 (수정 전 기준)."""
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
        h.shot(p, 'b00_map_new')
        h.open_city(p)
        h.shot(p, 'b01_city_new')
        h.close_modal(p)
        h.shot(p, 'b02_city_new2')
        p.evaluate("() => window.scrollTo(0, 0)")
        print('  ERR', h.errs_of(p) if hasattr(h, 'errs_of') else '', flush=True)
        print('  ERRORS', errs[:5], bad[:5], flush=True)
        br.close()


if __name__ == '__main__':
    main()
