#!/usr/bin/env python3
"""v7.16 — 열전(2막 1화): 예고 창 3요소 + 자동 결산 회귀."""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h
from playwright.sync_api import sync_playwright

PAIR = """() => {
  const d = window.SKBattle.debug, B = d.battle, c = d.cam, T = d.world.tile;
  if (!B) return null;
  const cv = document.getElementById('battle-canvas');
  const r = cv.getBoundingClientRect();
  const sc = (u) => ({ x: Math.round(r.left + c.x + (u.x + 0.5) * T * c.s),
                       y: Math.round(r.top + c.y + (u.y + 0.78) * T * c.s) });
  const inView = (p) => p.x > r.left + 16 && p.x < r.right - 16 && p.y > r.top + 50 && p.y < r.bottom - 12;
  const allies = B.units.filter(u => u.alive && u.side === 'ally');
  const foes = B.units.filter(u => u.alive && u.side === 'enemy');
  for (const a of allies) {
    for (const e of foes) {
      const dd = Math.abs(a.x - e.x) + Math.abs(a.y - e.y);
      if (dd > (a.rng || 1)) continue;
      const pa = sc(a), pe = sc(e);
      if (!inView(pa) || !inView(pe)) continue;
      return { ally: a.name, foe: e.name, ax: pa.x, ay: pa.y, ex: pe.x, ey: pe.y, d: dd };
    }
  }
  return { none: true, turns: B.turn,
           allies: allies.map(a => [a.name, a.x, a.y, a.cls]),
           foes: foes.map(e => [e.name, e.x, e.y, e.cls]) };
}
"""


def dismiss(p, n=8):
    for _ in range(n):
        b = p.evaluate("""()=>{const c=document.querySelector('#battle-overlay .intro-card, #battle-overlay .event-card');
          if(!c) return null; const r=c.getBoundingClientRect(); if(r.width<2) return null;
          return {x:Math.round(r.right-24),y:Math.round(r.bottom-8)};}""")
        if not b:
            return
        p.mouse.click(b['x'], b['y'])
        time.sleep(0.5)


def enter_yan01(p):
    for _ in range(4):
        r = h.find(p, '건너뛰기')
        if not r:
            break
        p.mouse.click(r[0]['x'], r[0]['y'])
        time.sleep(0.8)
    h.tap(p, '새로 시작', 2.8)
    h.close_modal(p)
    h.tap_sel(p, '#sc-story-yan', 2.6, '2막 카드')
    time.sleep(1.0)
    for _ in range(3):
        if not h.modal(p)['text']:
            break
        h.tap(p, '닫기', 0.8)
    h.tap_sel(p, '.sy-ch-go[data-ch="yan_01"]', 2.4, '1화')
    # 시대 연대기 컷인(4.6초) → 브리핑 창
    for i in range(14):
        time.sleep(0.8)
        if '출진' in h.modal(p)['text'] or '작전' in h.modal(p)['text']:
            break
    print('  BRIEF', h.modal(p)['text'][:160].replace('\n', ' | '), flush=True)
    b = p.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
      if(!m) return null; const b=[...m.querySelectorAll('.modal-actions button')].find(e=>/출진/.test(e.innerText));
      if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    print('  SORTIE BTN', b, flush=True)
    if b:
        p.mouse.click(b['x'], b['y'])
        time.sleep(3.5)
    dismiss(p)
    time.sleep(1.5)


h.serve()
with sync_playwright() as pw:
    br, p, errs, bad = h.new_page(pw)
    enter_yan01(p)
    h.shot(p, 'k01_story_battle')
    info = p.evaluate(PAIR)
    print('  PAIR', info, flush=True)
    if info and not info.get('none'):
        p.mouse.click(info['ax'], info['ay'])
        time.sleep(1.0)
        p.mouse.click(info['ex'], info['ey'])
        time.sleep(1.2)
        print('  PREVIEW', h.modal(p)['text'][:260].replace('\n', ' | '), flush=True)
        h.shot(p, 'k02_preview')
        h.tap_sel(p, '.ap-detail > summary', 0.9, '자세히')
        h.shot(p, 'k03_preview_detail')
        h.tap(p, '취소', 0.8)
    # 자동 결산
    h.tap_sel(p, '#btn-auto-settle', 1.5, '자동 결산')
    p.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
      if(!m) return; const b=[...m.querySelectorAll('.modal-actions button')].find(e=>e.innerText.includes('자동 결산'));
      if(b) b.setAttribute('data-qa','settle-go');}""")
    h.tap_sel(p, '[data-qa="settle-go"]', 2.0, '확인')
    t0 = time.time()
    res = ''
    for i in range(60):
        st = p.evaluate("""()=>{const d=window.SKBattle&&SKBattle.debug;const B=d&&d.battle;
          const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
          const t=m?m.innerText:'';
          return {over:!B, turn:B?B.turn:-1, done:/승리|패배|무승부/.test(t), modal:t.slice(0,120)};}""")
        if st['done'] or st['over']:
            res = f"turn {st['turn']} :: " + st['modal']
            break
        time.sleep(1.2)
    print('  SETTLE', round(time.time() - t0), 's', res.replace('\n', ' | ')[:160], flush=True)
    h.shot(p, 'k04_story_result')
    print('  errs', errs[:6], flush=True)
    print('  bad', bad[:6], flush=True)
    br.close()
