#!/usr/bin/env python3
"""v7.22 (A) 신규 게임 — 단계별 잠금·1분 가이드 → 내정 → 출진 → [다음 달] 즉시 개전 → 승리 → 해금.

390×844 순수 손클릭. 앱 함수는 부르지 않고 화면 좌표만 누른다.
읽기 전용으로 DOM 텍스트·SK.onb._state() 만 확인한다.
"""
import os
import sys
import time

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h

Q = os.environ.get('Q', '291')


def st(p):
    return p.evaluate("() => (window.SK && SK.onb && SK.onb._state) ? SK.onb._state() : null")


def locks(p):
    return p.evaluate("""() => [...document.querySelectorAll('.city-commands .cmd[data-grp]')].map(b => ({
        grp: b.dataset.grp, lock: b.classList.contains('ob-lock'),
        small: (b.querySelector('small') || {}).textContent,
        aria: b.getAttribute('aria-disabled')}))""")


def guide(p):
    return p.evaluate("""() => {
      const g = document.getElementById('ob-guide');
      const r = document.getElementById('ob-ring');
      return {box: !!(g && !g.hidden), text: g ? (g.querySelector('.obg-tx') || {}).innerText : '',
              n: g ? (g.querySelector('.obg-n') || {}).textContent : '',
              ring: !!(r && !r.hidden),
              ringBox: r && !r.hidden ? [r.style.left, r.style.top, r.style.width, r.style.height] : null,
              body: document.body.className};
    }""")


def main():
    h.serve()
    with sync_playwright() as pw:
        br, p, errs, bad = h.new_page(pw)
        h.enter_game(p)
        print('  MAP guide', guide(p), flush=True)
        print('  MAP st', st(p), flush=True)
        h.shot(p, 'a01_map_guide')

        h.open_city(p)
        h.close_modal(p)
        time.sleep(0.8)
        print('  CITY guide', guide(p), flush=True)
        print('  CITY locks', locks(p), flush=True)
        h.shot(p, 'a02_city_guide_locks')

        # 잠긴 [인사·탐색]을 먼저 눌러 본다 — 창이 열리지 않고 한 줄 안내만
        h.tap_sel(p, '.city-commands .cmd[data-grp="talent"]', 1.0, 'locked talent')
        print('  AFTER LOCKED TAP modal=', h.modal(p)['text'][:60].replace('\n', ' '), flush=True)
        print('  AFTER LOCKED TAP toast=', p.evaluate("()=>{const t=document.getElementById('toast');return t&&!t.hidden?t.textContent:''}"), flush=True)
        h.shot(p, 'a03_locked_tap')

        # ① 가이드 1단계 — [시설 관리] → 공터 건물 하나
        h.tap_sel(p, '.city-commands .cmd[data-grp="facility"]', 1.4, 'facility')
        print('  FACILITY guide', guide(p), flush=True)
        h.shot(p, 'a04_facility_menu')
        # 건설 목록으로
        rows = h.find(p, '건설')
        print('  build rows', [r['t'] for r in rows][:6], flush=True)
        h.tap(p, '내성 시설 보기', 1.6)
        h.shot(p, 'a05_build_list')
        h.tap(p, '빈 자리', 1.6)
        h.shot(p, 'a06_build_pick')
        h.close_modal(p)
        h.shot(p, 'a07_after_build_menu')
        # 공터를 눌러 기본 건물 하나 (시장 등) — 목록 첫 줄
        b = p.evaluate("""() => {
          const el = [...document.querySelectorAll('.build-row, .slot-add, .city-slot.plus, [data-build]')]
            .filter(e => e.getBoundingClientRect().width > 8)[0];
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return {x: Math.round(r.left + r.width/2), y: Math.round(r.top + r.height/2), t: (el.innerText||'').trim().slice(0,30)};
        }""")
        print('  plus cell', b, flush=True)
        print('  ERR', errs[:4], bad[:4], flush=True)
        br.close()


if __name__ == '__main__':
    main()
