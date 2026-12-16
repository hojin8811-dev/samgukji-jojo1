#!/usr/bin/env python3
"""v7.22 (A) 신규 게임 첫 5분 — 가이드 3단계 → 출진 → [다음 달] 즉시 개전 → 첫 전투 → 해금.

390×844 순수 손클릭. 앱 함수는 부르지 않고 화면 좌표만 누른다.
"""
import os
import sys
import time

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h


def guide(p):
    return p.evaluate("""() => {
      const g = document.getElementById('ob-guide');
      const r = document.getElementById('ob-ring');
      return {box: !!(g && !g.hidden), n: g ? (g.querySelector('.obg-n')||{}).textContent : '',
              text: g ? (g.querySelector('.obg-tx')||{}).innerText : '', ring: !!(r && !r.hidden)};
    }""")


def state(p):
    return p.evaluate("() => (SK.onb && SK.onb._state) ? SK.onb._state() : null")


def locks(p):
    return p.evaluate("""() => [...document.querySelectorAll('.city-commands .cmd[data-grp]')].map(b =>
        (b.dataset.grp + ':' + (b.classList.contains('ob-lock') ? 'LOCK(' + (b.querySelector('small')||{}).textContent + ')' : 'open')))""")


def battle(p):
    return p.evaluate("""() => {
      const b = document.getElementById('screen-battle');
      if (!b || !b.classList.contains('active')) return null;
      const o = document.getElementById('battle-overlay');
      return {active: true, overlay: !!(o && !o.hidden && o.offsetHeight > 0),
              turn: (document.getElementById('battle-turn')||{}).textContent,
              name: (document.getElementById('battle-name')||{}).textContent,
              tip: (document.getElementById('battle-tip')||{}).textContent};
    }""")


def battle_counts(p):
    return p.evaluate("() => ({ally: (document.getElementById('count-ally')||{}).textContent, enemy: (document.getElementById('count-enemy')||{}).textContent})")


def main():
    h.serve()
    with sync_playwright() as pw:
        br, p, errs, bad = h.new_page(pw)
        h.enter_game(p)
        time.sleep(1.2)
        print('  MAP guide', guide(p), flush=True)
        h.shot(p, 'a01_map_guide')

        h.open_city(p)
        h.close_modal(p)
        time.sleep(0.8)
        print('  CITY guide', guide(p), 'locks', locks(p), flush=True)
        h.shot(p, 'a02_city_guide_locks')

        # 잠긴 [인사·탐색] — 창이 열리지 않고 한 줄 안내만
        h.tap_sel(p, '.city-commands .cmd[data-grp="talent"]', 0.9, 'locked talent')
        print('  locked tap → modal=', repr(h.modal(p)['text'][:40]),
              'toast=', p.evaluate("()=>{const t=document.getElementById('toast');return t&&!t.hidden?t.textContent:''}"), flush=True)
        h.shot(p, 'a03_locked_tap')

        # ── 1단계: [시설 관리] → [내성 시설 보기·건설] → 주점(기본 추천)
        h.tap_sel(p, '.city-commands .cmd[data-grp="facility"]', 1.3, 'facility')
        print('  facility menu guide', guide(p), flush=True)
        h.shot(p, 'a04_facility_menu')
        h.tap_sel(p, '#modal-root .grp-row[data-k="build"]', 1.5, 'build row')
        print('  build list guide', guide(p), flush=True)
        h.shot(p, 'a05_build_list')
        h.tap_sel(p, '#modal-root .build-row.rec', 1.3, 'recommended build')
        print('  confirm modal', repr(h.modal(p)['text'][:80]), flush=True)
        h.shot(p, 'a06_build_confirm')
        h.tap(p, '짓기', 1.6)
        print('  after build state', state(p), flush=True)
        h.shot(p, 'a07_after_build')
        h.close_modal(p)
        time.sleep(0.8)
        print('  city guide after build', guide(p), flush=True)
        h.shot(p, 'a08_city_step2')

        # ── 2단계: [군사] → [출진] → [출진!]
        h.tap_sel(p, '.city-commands .cmd[data-grp="military"]', 1.3, 'military')
        print('  military menu guide', guide(p), flush=True)
        h.shot(p, 'a09_military_menu')
        h.tap_sel(p, '#modal-root .grp-row[data-k="sortie"]', 1.6, 'sortie row')
        print('  after sortie tap: state', state(p), 'modal=', repr(h.modal(p)['text'][:60]), flush=True)
        h.shot(p, 'a10_map_target')
        # 지도에서 칠 적성 고르기 — 카드 [소패]
        h.tap(p, '소패', 1.8)
        h.shot(p, 'a11_deploy')
        print('  deploy guide', guide(p), flush=True)
        h.tap(p, '출진!', 1.8)
        print('  after 출진 state', state(p), flush=True)
        h.shot(p, 'a12_after_sortie')
        h.close_modal(p)
        time.sleep(0.6)
        print('  city guide after sortie', guide(p), flush=True)
        h.shot(p, 'a13_city_step3')

        # ── 3단계: [다음 달] → 즉시 개전 (지도 아래 [다음 달]도 같은 길)
        if not h.box(p, '#btn-city-next'):
            h.tap_sel(p, '#btn-next-month', 2.0, 'next month (map)')
        else:
            h.tap_sel(p, '#btn-city-next', 2.0, 'next month (city)')
        h.shot(p, 'a14a_month_confirm')
        print('  month confirm guide', guide(p), flush=True)
        h.tap(p, '다음 달 ▶', 2.6)
        h.shot(p, 'a15_arrive')
        print('  arrive modal', repr(h.modal(p)['text'][:60]), flush=True)
        h.tap(p, '공성전 시작', 3.0)
        print('  battle', battle(p), 'counts', battle_counts(p), flush=True)
        h.shot(p, 'a16_battle_open')
        h.close_modal(p)
        h.tap(p, '건너뛰기', 1.6)
        time.sleep(0.8)
        print('  battle play', battle(p), 'toast', p.evaluate("()=>{const t=document.getElementById('toast');return t&&!t.hidden?t.textContent:''}"), flush=True)
        time.sleep(3.4)
        print('  tip toast', p.evaluate("()=>{const t=document.getElementById('toast');return t&&!t.hidden?t.textContent:''}"), flush=True)
        h.shot(p, 'a17_battle_tip')
        h.tap(p, '자동 결산', 2.0)
        print('  settle confirm', repr(h.modal(p)['text'][-60:]), flush=True)
        h.tap(p, '자동 결산', 6.0, nth=1)
        time.sleep(3.0)
        print('  result modal', repr(h.modal(p)['text'][:220]), flush=True)
        h.shot(p, 'a18_result')
        h.tap(p, '지도로', 3.5)
        time.sleep(1.5)
        print('  after result modal', repr(h.modal(p)['text'][:200]), flush=True)
        h.shot(p, 'a19_settle')
        h.tap(p, '닫기', 2.0, quiet=True)
        time.sleep(1.5)
        print('  after settle modal', repr(h.modal(p)['text'][:120]), flush=True)
        h.close_modal(p)
        time.sleep(1.5)
        print('  state after turn', state(p), flush=True)
        print('  toast', p.evaluate("()=>{const t=document.getElementById('toast');return t&&!t.hidden?t.textContent:''}"), flush=True)
        h.shot(p, 'a20_map_after_turn')
        print('  locks(map screen, dom still city)', locks(p), flush=True)
        h.open_city(p)
        h.close_modal(p)
        time.sleep(1.0)
        print('  city locks', locks(p), flush=True)
        print('  city guide', guide(p), flush=True)
        h.shot(p, 'a21_city_after_turn')
        print('  errors', errs[:5], bad[:5], flush=True)
        br.close()


if __name__ == '__main__':
    main()
