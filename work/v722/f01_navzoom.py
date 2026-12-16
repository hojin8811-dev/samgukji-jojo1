#!/usr/bin/env python3
"""v7.22 — 잠금 줄 가독성 확인: 하단 명령줄만 잘라 3배로 확대해 눈으로 본다."""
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
        time.sleep(1.0)
        box = p.evaluate("""() => { const n = document.querySelector('.city-commands');
          const r = n.getBoundingClientRect();
          return {x: r.x, y: r.y, width: r.width, height: r.height}; }""")
        print('  nav box', box, flush=True)
        p.screenshot(path=os.path.join(h.SHOT, 'f03_nav_zoom.png'), clip=box)
        p.evaluate("""() => { document.querySelectorAll('.city-commands .cmd[data-grp]').forEach(b => {
            const s = b.querySelector('small');
            if (s) console.log(b.dataset.grp, JSON.stringify(s.textContent), s.getBoundingClientRect().width);
          }); }""")
        disp = p.evaluate("""() => [...document.querySelectorAll('.city-commands .cmd[data-grp]')].map(b => {
            const s = b.querySelector('small');
            const cs = s ? getComputedStyle(s) : null;
            const r = s ? s.getBoundingClientRect() : null;
            return {grp: b.dataset.grp, txt: s ? s.textContent : null,
                    w: r ? Math.round(r.width) : null, h: r ? Math.round(r.height) : null,
                    fs: cs ? cs.fontSize : null, color: cs ? cs.color : null,
                    display: cs ? cs.display : null, opacity: cs ? cs.opacity : null};
          })""")
        tg = p.evaluate("""() => [...document.querySelectorAll('.city-commands .cmd.ob-tag')].map(t => {
            const r = t.getBoundingClientRect();
            return {txt: t.textContent, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)};
          })""")
        print('  tags', tg, flush=True)
        for d in disp:
            print('  ', d, flush=True)
        br.close()


if __name__ == '__main__':
    main()
