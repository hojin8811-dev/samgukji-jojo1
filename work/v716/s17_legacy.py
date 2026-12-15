#!/usr/bin/env python3
"""v7.16 — 옛 세이브(m.left > 0 행군) 호환: 첫 [턴 종료]에 그대로 개전하는지."""
import json
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h
from playwright.sync_api import sync_playwright

STATE = """() => {
  const s = window.SK && SK.state;
  return { month: s ? s.month : null, turn: s ? s.turn : null,
    marches: (s && s.marches || []).map(m => [m.id, m.left, m.total, !!m.ready]),
    sortieSettle: !!(s && s.sortieSettle), battle: !!(window.SKBattle && SKBattle.debug && SKBattle.debug.battle),
    modal: (() => { const ms = [...document.querySelectorAll('#modal-root .modal-layer')];
      const m = ms[ms.length - 1]; return m ? m.innerText.slice(0, 80).replace(/\\n/g, ' | ') : ''; })() };
}"""

h.serve()
with sync_playwright() as pw:
    br, p, errs, bad = h.new_page(pw)
    h.enter_game(p)
    r = h.find(p, '건너뛰기')
    if r:
        p.mouse.click(r[0]['x'], r[0]['y'])
        time.sleep(1.0)
    h.open_city(p)
    h.tap_sel(p, '.city-commands .cmd[data-grp="military"]', 1.6, '군사')
    h.tap(p, '출진 — 이웃 적성 공략', 2.0)
    h.tap(p, '소패', 2.0)
    h.tap(p, '출진!', 3.0)
    # 옛 세이브 흉내: 저장된 march 를 '행군 2개월째'로 되돌리고 ready 를 지운다 (테스트 픽스처)
    got = p.evaluate("""()=>{
      const raw = localStorage.getItem('samgukji-jojo-v4-save');
      if (!raw) return 'no-save';
      const o = JSON.parse(raw);
      const s = o.state || o;
      if (!s.marches || !s.marches.length) return 'no-march';
      s.marches[0].left = 2; s.marches[0].total = 2; delete s.marches[0].ready;
      localStorage.setItem('samgukji-jojo-v4-save', JSON.stringify(o));
      return JSON.stringify(s.marches[0]).slice(0, 120);
    }""")
    print('  FIXTURE', got, flush=True)
    p.reload(wait_until='load')
    time.sleep(3.0)
    for _ in range(4):
        r = h.find(p, '건너뛰기')
        if not r:
            break
        p.mouse.click(r[0]['x'], r[0]['y'])
        time.sleep(0.8)
    h.tap(p, '이어하기', 3.2)
    time.sleep(1.5)
    h.close_modal(p)
    print('  AFTER RELOAD', p.evaluate(STATE), flush=True)
    h.tap(p, '다음 달', 2.0)
    for i in range(3):
        b = p.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
          if(!m) return null; const b=[...m.querySelectorAll('.modal-actions button')].find(e=>/다음 달/.test(e.innerText));
          if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
        if not b:
            break
        p.mouse.click(b['x'], b['y'])
        time.sleep(1.8)
    print('  AFTER TURN END', p.evaluate(STATE), flush=True)
    h.shot(p, 'p01_legacy_arrival')
    print('  errs', errs[:6], flush=True)
    br.close()
