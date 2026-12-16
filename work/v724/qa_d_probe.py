#!/usr/bin/env python3
"""v7.24 QA-D — 손클릭 이동·공격이 실제로 먹히는지 좌표·상태로 확인하는 진단 스크립트."""
import json
import os
import sys
import time

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h
import qa_c_story as C

V = os.environ.get('VQ', '294')
URL_ADMIN = f'http://127.0.0.1:{h.PORT}/index.html?v={V}&admin=1'

D = """() => {
  const d = window.SKBattle && SKBattle.debug; const B = d.battle;
  const sel = B.sel ? B.sel.name : null;
  return { sel: sel, busy: d.busy, phase: B.phase, turn: B.turn, intro: !!B.introDone,
           tip: (document.getElementById('battle-tip') || {}).textContent,
           top: (() => { const c = document.getElementById('battle-canvas'); const r = c.getBoundingClientRect();
                 return { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; })() };
}"""


def main():
    h.serve()
    with sync_playwright() as pw:
        br, p, errs, bad = h.new_page(pw, URL_ADMIN)
        C.enter_story(p)
        print('  state', json.dumps(p.evaluate(D), ensure_ascii=False), flush=True)
        u = '엄백호'
        sc = p.evaluate("""(n)=>{const s=window.SKBattle.debug.screenOf(n); const c=document.getElementById('battle-canvas').getBoundingClientRect();
          return s?{x:Math.round(c.left+s.x), y:Math.round(c.top+s.y), s:s.s}:null;}""", u)
        print('  unit screen', sc, flush=True)
        # 캔버스 안에서 눌리면 어떤 요소가 잡히는지
        print('  elementFromPoint', p.evaluate("""(pt)=>{const e=document.elementFromPoint(pt[0],pt[1]); return e?{tag:e.tagName, id:e.id, cls:String(e.className).slice(0,40)}:null;}""", [sc['x'], sc['y']]), flush=True)
        p.mouse.click(sc['x'], sc['y'])
        time.sleep(0.8)
        print('  after unit tap', json.dumps(p.evaluate(D), ensure_ascii=False), flush=True)
        reach = p.evaluate("""(n)=>{const r=window.SKBattle.debug.reach(n); return r?r.tiles.slice(0,60):null;}""", u)
        print('  reach tiles', len(reach or []), (reach or [])[:12], flush=True)
        # reach 타일 하나의 화면 좌표와 눌림 확인
        tp = p.evaluate("""(a)=>{const d=window.SKBattle.debug; const t=a[1].split(',').map(Number); const s=d.tileScreen(t[0],t[1]);
          const c=document.getElementById('battle-canvas').getBoundingClientRect();
          return {tile:t, x:Math.round(c.left+s.x), y:Math.round(c.top+s.y), s:s.s};}""", [u, reach[min(6, len(reach)-1)]])
        print('  target tile', tp, flush=True)
        print('  elementFromPoint(tile)', p.evaluate("""(pt)=>{const e=document.elementFromPoint(pt[0],pt[1]); return e?{tag:e.tagName, id:e.id, cls:String(e.className).slice(0,40)}:null;}""", [tp['x'], tp['y']]), flush=True)
        p.mouse.click(tp['x'], tp['y'])
        time.sleep(1.6)
        st = p.evaluate(D)
        print('  after tile tap', json.dumps(st, ensure_ascii=False), flush=True)
        print('  unit pos', p.evaluate("""(n)=>{const B=SKBattle.debug.battle; const u=B.units.find(o=>o.name===n); return u?{x:u.x,y:u.y,acted:u.acted,moved:u.movedThisTurn}:null;}""", u), flush=True)
        h.shot(p, 'e1_after_move')
        print('  errs', errs[:4], flush=True)
        br.close()


if __name__ == '__main__':
    main()
