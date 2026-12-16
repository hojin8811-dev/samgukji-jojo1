#!/usr/bin/env python3
"""v7.22 (C) 새 게임에서 달이 흐르면 잠긴 메뉴가 순서대로 열리는가 (2턴 인사·탐색 / 3턴 외교·계략 / 4턴 기술 연구)."""
import os
import sys
import time

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h

MODAL_BTN = """(labels) => {
  const ls = [...document.querySelectorAll('#modal-root .modal-layer:not(.out)')];
  const l = ls[ls.length - 1];
  if (!l) return null;
  const bs = [...l.querySelectorAll('.modal-actions .btn, .modal-actions button, button')];
  for (const want of labels) {
    for (const b of bs) {
      const t = (b.innerText || '').trim();
      if (!t.includes(want)) continue;
      const r = b.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) continue;
      return {x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), t: t.slice(0, 30)};
    }
  }
  return null;
}"""


def pump(p, rounds=10):
    """열린 창을 [지도로·계속·다음 달·확인·닫기] 순서로 눌러 끝까지 넘긴다."""
    for _ in range(rounds):
        time.sleep(1.1)
        if p.evaluate("() => !document.querySelector('#modal-root .modal-layer:not(.out)')"):
            return
        b = p.evaluate(MODAL_BTN, ['계속', '다음 달', '지도로', '거절', '확인', '닫기', '그래도'])
        if not b:
            return
        p.mouse.click(b['x'], b['y'])
        print('    modal tap', b['t'], flush=True)


def info(p):
    return p.evaluate("""() => ({
      turn: SK.state && SK.state.turn,
      ann: SK.state && SK.state.onb ? SK.state.onb.ann : null,
      fin: SK.state && SK.state.onb ? SK.state.onb.fin : null,
      banner: (() => { const b = document.getElementById('novice-quest-banner'); return b ? !b.hidden : null; })(),
      guide: (() => { const g = document.getElementById('ob-guide'); return g ? !g.hidden : false; })(),
      body: document.body.className})""")


def locks(p):
    return p.evaluate("""() => [...document.querySelectorAll('.city-commands .cmd[data-grp]')].map(b =>
        (b.dataset.grp + ':' + (b.classList.contains('ob-lock') ? 'LOCK(' + ((b.querySelector('small')||{}).textContent||'') + ')' : 'open')))""")


def main():
    h.serve()
    with sync_playwright() as pw:
        br, p, errs, bad = h.new_page(pw)
        h.enter_game(p)
        h.open_city(p)
        h.close_modal(p)
        time.sleep(0.8)
        print('  turn1', info(p), 'locks', locks(p), flush=True)
        h.shot(p, 'c01_turn1')

        for i in range(4):
            # [다음 달] → 확인 창 → 월정산 → 사건 창 … 전부 넘긴다
            if not h.box(p, '#btn-city-next'):
                h.open_city(p)
                time.sleep(1.2)
            h.tap_sel(p, '#btn-city-next', 1.4, 'city next (turn %d)' % (i + 1))
            b = p.evaluate(MODAL_BTN, ['다음 달', '계속'])
            if b:
                p.mouse.click(b['x'], b['y'])
                print('    confirm tap', b['t'], flush=True)
            pump(p)
            time.sleep(1.2)
            print('    stuck modal:', repr(h.modal(p)['text'][:200]), flush=True)
            print('  after month %d:' % (i + 1), info(p), flush=True)
            print('    locks', locks(p), flush=True)
            h.shot(p, 'c0%d_turn%d' % (2 + i, 2 + i))
        print('  errs', errs[:4], bad[:4], flush=True)
        br.close()


if __name__ == '__main__':
    main()
