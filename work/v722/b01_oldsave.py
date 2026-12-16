#!/usr/bin/env python3
"""v7.22 (B) 기존 세이브 호환 — s.onb 가 없는 옛 세이브를 불러오면
   ① 아무 메뉴도 잠기지 않고 ② 가이드/숨김이 없고 ③ [다음 달]로 진행이 멈추지 않는지.
   (옛 세이브 모양 = 지금 세이브에서 onb 필드만 지운 것 — 실제 옛 세이브가 그 모양이다)
"""
import json
import os
import sys
import time

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h

SAVE_KEY = 'samgukji-jojo-v4-save'


def locks(p):
    return p.evaluate("""() => [...document.querySelectorAll('.city-commands .cmd[data-grp]')].map(b =>
        (b.dataset.grp + ':' + (b.classList.contains('ob-lock') ? 'LOCK' : 'open')))""")


def guide(p):
    return p.evaluate("""() => {
      const g = document.getElementById('ob-guide');
      return {box: !!(g && !g.hidden), body: document.body.className,
              onb: !!(SK.state && SK.state.onb)};
    }""")


def main():
    h.serve()
    with sync_playwright() as pw:
        br, p, errs, bad = h.new_page(pw)
        # 1) 새 판을 하나 만들어 '중반 세이브' 재료를 만든다
        h.enter_game(p)
        h.open_city(p)
        h.close_modal(p)
        h.tap_sel(p, '#btn-city-next', 2.0, 'month 1')
        print('  confirm?', repr(h.modal(p)['text'][-40:]), flush=True)
        h.tap(p, '다음 달 ▶', 3.5, quiet=True)
        h.close_modal(p)
        time.sleep(1.5)
        h.close_modal(p)
        time.sleep(1.0)
        before = p.evaluate("() => { const v = localStorage.getItem('" + SAVE_KEY + "'); return v ? JSON.parse(v).turn : null; }")
        print('  save turn', before, flush=True)

        # 2) 옛 세이브 모양으로 — onb 필드만 지운다
        gone = p.evaluate("""() => {
          const k = '""" + SAVE_KEY + """';
          const raw = localStorage.getItem(k);
          if (!raw) return 'NO SAVE';
          const s = JSON.parse(raw);
          delete s.onb;
          localStorage.setItem(k, JSON.stringify(s));
          return s.turn;
        }""")
        print('  stripped onb, turn', gone, flush=True)

        # 3) 새로고침 → 이어하기
        p.goto(h.URL, wait_until='load')
        time.sleep(2.4)
        h.tap(p, '이어하기', 3.2)
        h.close_modal(p)
        time.sleep(1.2)
        h.shot(p, 'b01_old_map')
        print('  old map', guide(p), flush=True)
        h.open_city(p)
        h.close_modal(p)
        time.sleep(1.0)
        print('  old city locks', locks(p), guide(p), flush=True)
        h.shot(p, 'b02_old_city')

        # 4) 진행이 멈추지 않는지 — [다음 달] 한 번
        t0 = p.evaluate("() => SK.state.turn")
        h.tap_sel(p, '#btn-city-next', 2.0, 'next month')
        h.tap(p, '다음 달 ▶', 3.5, quiet=True)
        h.close_modal(p)
        time.sleep(1.6)
        h.close_modal(p)
        time.sleep(1.0)
        t1 = p.evaluate("() => SK.state.turn")
        print('  turn', t0, '→', t1, flush=True)
        h.shot(p, 'b03_old_next_month')
        print('  errors', errs[:5], bad[:5], flush=True)
        br.close()


if __name__ == '__main__':
    main()
