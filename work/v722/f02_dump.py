#!/usr/bin/env python3
"""v7.22 — 하단 명령줄 잠금 표식의 실제 DOM/스타일 덤프 (무엇이 그 알약을 그리는지)."""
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
        time.sleep(1.5)
        dump = p.evaluate("""() => {
          const b = document.querySelector('.city-commands .cmd[data-grp="talent"]');
          const kids = [...b.querySelectorAll('*')].map(e => {
            const cs = getComputedStyle(e); const r = e.getBoundingClientRect();
            return {tag: e.tagName, cls: e.className, txt: (e.textContent||'').slice(0,14),
                    disp: cs.display, x: Math.round(r.x), y: Math.round(r.y),
                    w: Math.round(r.width), h: Math.round(r.height)};
          });
          return {html: b.outerHTML.slice(0, 400), cls: b.className, kids,
                  tags: document.querySelectorAll('.ob-tag').length};
        }""")
        print('  cls', dump['cls'], 'tags', dump['tags'], flush=True)
        print('  html', dump['html'], flush=True)
        for k in dump['kids']:
            print('   ', k, flush=True)
        print('  errs', errs[:3], flush=True)
        br.close()


if __name__ == '__main__':
    main()
