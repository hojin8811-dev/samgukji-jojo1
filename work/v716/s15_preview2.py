#!/usr/bin/env python3
"""v7.16 — 열전 1화: 근접이 생길 때까지 [자동] → 아군 선택 → 적 탭 = 예고 창 3요소."""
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
  const inView = (p) => p.x > r.left + 14 && p.x < r.right - 14 && p.y > r.top + 46 && p.y < r.bottom - 10;
  const allies = B.units.filter(u => u.alive && u.side === 'ally');
  const foes = B.units.filter(u => u.alive && u.side === 'enemy');
  for (const a of allies) {
    for (const e of foes) {
      const dd = Math.abs(a.x - e.x) + Math.abs(a.y - e.y);
      if (dd > (a.rng || 1) || dd < (a.minRng || 1)) continue;
      const pa = sc(a), pe = sc(e);
      if (!inView(pa) || !inView(pe)) continue;
      return { ally: a.name, foe: e.name, ax: pa.x, ay: pa.y, ex: pe.x, ey: pe.y, d: dd,
               cls: a.cls, rng: a.rng };
    }
  }
  return { none: true, turns: B.turn, phase: B.phase,
           allies: allies.map(a => [a.name, a.x, a.y, a.cls, a.rng]),
           foes: foes.map(e => [e.name, e.x, e.y, e.cls]) };
}
"""


PAIR2 = """() => {
  const d = window.SKBattle.debug, B = d.battle, c = d.cam, T = d.world.tile;
  if (!B) return null;
  const cv = document.getElementById('battle-canvas');
  const r = cv.getBoundingClientRect();
  const sc = (u) => ({ x: Math.round(r.left + c.x + (u.x + 0.5) * T * c.s),
                       y: Math.round(r.top + c.y + (u.y + 0.78) * T * c.s) });
  const inView = (p) => p.x > r.left + 14 && p.x < r.right - 14 && p.y > r.top + 46 && p.y < r.bottom - 10;
  const allies = B.units.filter(u => u.alive && u.side === 'ally' && !u.acted);
  const foes = B.units.filter(u => u.alive && u.side === 'enemy');
  for (const a of allies) {
    for (const e of foes) {
      const dd = Math.abs(a.x - e.x) + Math.abs(a.y - e.y);
      if (dd > 3) continue;
      const pa = sc(a), pe = sc(e);
      if (!inView(pa) || !inView(pe)) continue;
      return { near: true, ally: a.name, foe: e.name, ax: pa.x, ay: pa.y, ex: pe.x, ey: pe.y, d: dd };
    }
  }
  return { none: true, turn: B.turn };
}
"""


def dismiss(p, n=12):
    """전장 위에 뜬 연출(인트로 카드·열전 대사 창)을 손으로 넘긴다."""
    for _ in range(n):
        b = p.evaluate("""()=>{const c=document.querySelector('#battle-overlay .intro-card, #battle-overlay .event-card');
          if(!c) return null; const r=c.getBoundingClientRect(); if(r.width<2) return null;
          return {x:Math.round(r.right-24),y:Math.round(r.bottom-8)};}""")
        if b:
            p.mouse.click(b['x'], b['y'])
            time.sleep(0.45)
            continue
        b2 = p.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
          if(!m) return null; const b=[...m.querySelectorAll('.modal-actions button')].find(e=>/다음|계속|닫기|확인/.test(e.innerText));
          if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
        if b2:
            p.mouse.click(b2['x'], b2['y'])
            time.sleep(0.6)
            continue
        return


def enter_yan01(p):
    for _ in range(4):
        r = h.find(p, '건너뛰기')
        if not r:
            break
        p.mouse.click(r[0]['x'], r[0]['y'])
        time.sleep(0.8)
    h.tap(p, '새로 시작', 2.8)
    h.close_modal(p)
    h.tap_sel(p, '#sc-story-yan', 2.6, '2막')
    time.sleep(1.0)
    for _ in range(3):
        if not h.modal(p)['text']:
            break
        h.tap(p, '닫기', 0.8)
    h.tap_sel(p, '.sy-ch-go[data-ch="yan_01"]', 2.4, '1화')
    for i in range(14):
        time.sleep(0.8)
        if '작전' in h.modal(p)['text']:
            break
    b = p.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
      if(!m) return null; const b=[...m.querySelectorAll('.modal-actions button')].find(e=>/출진/.test(e.innerText));
      if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    if b:
        p.mouse.click(b['x'], b['y'])
        time.sleep(3.2)
    dismiss(p)
    time.sleep(1.2)


h.serve()
with sync_playwright() as pw:
    br, p, errs, bad = h.new_page(pw)
    enter_yan01(p)
    h.tap_sel(p, '#b-zoom-fit', 1.0, '전체 보기')
    # [자동]으로 붙을 때까지 돌리되, 근접(2칸)이 보이면 멈추고 직접 눌러 예고 창을 띄운다
    auto_on = False
    found = None
    for i in range(36):
        if not p.evaluate("()=>{const d=window.SKBattle&&SKBattle.debug;return !!(d&&d.battle);}"):
            break
        dismiss(p, 2)
        on = p.evaluate("()=>{const b=document.querySelector('#battle-actions .act.auto');return !!(b&&b.classList.contains('active'));}")
        if not on:
            h.tap_sel(p, '#battle-actions .act.auto', 0.5, '자동')
            auto_on = True
        time.sleep(1.0)
        info = p.evaluate(PAIR2)
        if info and not info.get('none') and info.get('near'):
            h.tap_sel(p, '#battle-actions .act.auto', 0.6, '자동 끄기')
            auto_on = False
            p.mouse.click(info['ax'], info['ay'])
            time.sleep(0.9)
            p.mouse.click(info['ex'], info['ey'])
            time.sleep(1.0)
            if '전투 예고' in h.modal(p)['text']:
                found = info
                break
            h.tap(p, '닫기', 0.6)
            h.tap(p, '취소', 0.6)
    print('  FOUND', found, flush=True)
    h.shot(p, 'n01_story_mid')
    if found and not found.get('none'):
        p.mouse.click(found['ax'], found['ay'])
        time.sleep(1.0)
        p.mouse.click(found['ex'], found['ey'])
        time.sleep(1.2)
        print('  PREVIEW', h.modal(p)['text'][:300].replace('\n', ' | '), flush=True)
        h.shot(p, 'n02_preview3')
        h.tap_sel(p, '.ap-detail > summary', 1.0, '자세히')
        h.shot(p, 'n03_preview_detail')
        h.tap(p, '취소', 0.9)
        # 장수 정보(적) 열어 접힌 설명 확인
        p.mouse.click(found['ex'], found['ey'])
        time.sleep(1.2)
        print('  GENINFO', h.modal(p)['text'][:200].replace('\n', ' | '), flush=True)
        h.shot(p, 'n04_geninfo')
        h.tap(p, '닫기', 0.8)
    print('  errs', errs[:6], flush=True)
    print('  bad', bad[:6], flush=True)
    br.close()
