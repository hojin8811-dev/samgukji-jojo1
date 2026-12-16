#!/usr/bin/env python3
"""v7.16 — UI 다이어트 · 전투 AI 검수 공용 헬퍼 (390×844 순수 손클릭).

앱 함수는 부르지 않는다. 화면의 요소를 좌표로 눌러 화면 이동만 한다.
상태를 읽을 때만 DOM 텍스트·`SKBattle.debug` 같은 읽기 전용 값을 쓴다.
"""
import functools
import http.server
import json
import os
import socketserver
import threading
import time

ROOT = '/workspace/samgukji_v663'
SHOT = os.path.join(ROOT, 'preview', 'v724')
os.makedirs(SHOT, exist_ok=True)
PORT = int(os.environ.get('PORT', '8814'))
V = os.environ.get('VQ', '290')
URL = f'http://127.0.0.1:{PORT}/index.html?v={V}'


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    handler = functools.partial(Q, directory=ROOT)
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


FIND = """(needle) => {
  const out = [];
  const els = [...document.querySelectorAll('button, [role=button], .sc-banner, .fx-card, .act, [data-act], a')];
  for (const el of els) {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const st = getComputedStyle(el);
    if (st.visibility === 'hidden' || st.display === 'none' || Number(st.opacity) === 0) continue;
    const t = (el.innerText || el.getAttribute('aria-label') || el.getAttribute('title') || '').trim().replace(/\\s+/g, ' ');
    if (!t.includes(needle)) continue;
    out.push({t: t.slice(0, 80), x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2),
              w: Math.round(r.width), h: Math.round(r.height), cls: String(el.className).slice(0, 40)});
  }
  return out;
}"""

POINT = """(p) => {
  const el = document.elementFromPoint(p[0], p[1]);
  if (!el) return null;
  return {tag: el.tagName, cls: String(el.className).slice(0, 50), t: (el.innerText || '').trim().slice(0, 40)};
}"""


def find(p, needle):
    return p.evaluate(FIND, needle)


def tap(p, needle, wait=1.2, nth=0, quiet=False):
    res = find(p, needle)
    if not res:
        print(f'  MISS "{needle}"', flush=True)
        return None
    b = res[nth] if nth < len(res) else res[0]
    top = p.evaluate(POINT, [b['x'], b['y']])
    hit = bool(top and (needle in (top.get('t') or '') or b['cls'].split(' ')[0] in (top.get('cls') or '')))
    p.mouse.click(b['x'], b['y'])
    time.sleep(wait)
    if not quiet:
        print(f'  TAP "{needle}" ({b["x"]},{b["y"]}) {b["w"]}x{b["h"]} hit={hit} top={top}', flush=True)
    return b


def box(p, sel):
    """CSS 셀렉터의 화면 좌표(가운데) — 화면 밖이면 scrollIntoView."""
    return p.evaluate("""(sel) => {
      const e = document.querySelector(sel);
      if (!e) return null;
      const r0 = e.getBoundingClientRect();
      if (r0.width < 2 || r0.height < 2) return null;
      e.scrollIntoView({block: 'center'});
      const r = e.getBoundingClientRect();
      return {x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2),
              w: Math.round(r.width), h: Math.round(r.height), t: (e.innerText || '').trim().slice(0, 50)};
    }""", sel)


def tap_sel(p, sel, wait=1.4, label=''):
    b = box(p, sel)
    if not b:
        print(f'  MISS SEL {sel}', flush=True)
        return None
    p.mouse.click(b['x'], b['y'])
    time.sleep(wait)
    print(f'  TAPSEL {sel} ({b["x"]},{b["y"]}) {b["w"]}x{b["h"]} {b["t"][:30]!r} {label}', flush=True)
    return b


def tap_xy(p, x, y, wait=1.2, label=''):
    p.mouse.click(x, y)
    time.sleep(wait)
    print(f'  TAPXY {label} ({x},{y})', flush=True)


TEXT = """() => {
  const ms = [...document.querySelectorAll('#modal-root .modal-layer, #modal-root .modal')];
  const m = ms[ms.length - 1];
  return {layers: ms.length, text: m ? m.innerText : ''};
}"""


def modal(p):
    return p.evaluate(TEXT)


def close_modal(p, tries=3):
    for _ in range(tries):
        t = modal(p)
        if not t['text']:
            return
        for b in (find(p, '계속') + find(p, '지도로') + find(p, '닫기') + find(p, '취소')
                  + find(p, '나중에') + find(p, '확인')):
            top = p.evaluate(POINT, [b['x'], b['y']])
            if top and 'modal' in (top.get('cls') or ''):
                continue
            p.mouse.click(b['x'], b['y'])
            time.sleep(0.7)
            break
        else:
            # 바탕(위쪽 여백)을 눌러 닫기
            p.mouse.click(195, 60)
            time.sleep(0.7)


def shot(p, name):
    path = os.path.join(SHOT, name + '.png')
    p.screenshot(path=path)
    print('  shot', path, flush=True)
    return path


def new_page(pw, url=None, w=390, hh=844):
    br = pw.chromium.launch()
    ctx = br.new_context(viewport={'width': w, 'height': hh}, device_scale_factor=2,
                         is_mobile=True, has_touch=True, locale='ko-KR')
    p = ctx.new_page()
    errs, bad = [], []
    p.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    p.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
    p.on('response', lambda r: bad.append(f'{r.status} {r.url}') if r.status >= 400 else None)
    p.goto(url or URL, wait_until='load')
    time.sleep(2.4)
    return br, p, errs, bad


def enter_game(p, skip_open=True, faction='조조군'):
    """표지 → 새로 시작 → 1막 → 세력 → 난투 시작! → 지도"""
    if skip_open:
        for _ in range(4):
            r = find(p, '건너뛰기')
            if not r:
                break
            p.mouse.click(r[0]['x'], r[0]['y'])
            time.sleep(0.8)
    print('  VER', p.evaluate("()=>{const e=document.getElementById('title-ver');return e?e.innerText:null}"), flush=True)
    tap(p, '새로 시작', 2.8)
    close_modal(p)
    tap(p, '1막', 2.4)
    tap(p, faction, 2.4)
    tap(p, '이 세력으로 시작', 3.0)
    time.sleep(0.6)
    tap(p, '난투 시작', 3.0)
    close_modal(p)
    time.sleep(1.0)


def open_city(p, wait=2.4):
    tap(p, '내 본성', wait)


ERRORS = """() => window.__errs || window.__errors || null"""


def errs_of(p):
    return p.evaluate("""() => ({
      errs: (window.__errs && window.__errs.length) ? window.__errs.slice(-8) : [],
      docW: document.documentElement.scrollWidth, vw: window.innerWidth,
      bodyW: document.body.scrollWidth
    })""")


def overflow(p):
    """가로 넘침 검사 — 문서 폭이 뷰포트(390)보다 넓으면 넘침."""
    return p.evaluate("""() => {
      const vw = window.innerWidth;
      const bad = [];
      document.querySelectorAll('#modal-root *').forEach((e) => {
        const r = e.getBoundingClientRect();
        if (r.width > 1 && (r.right > vw + 1.5 || r.left < -1.5)) {
          if (!bad.some((b) => b.el.contains(e) || e.contains(b.el))) {
            bad.push({el: e, t: (e.innerText || e.className || '').toString().slice(0, 30), l: Math.round(r.left), r: Math.round(r.right)});
          }
        }
      });
      return {docW: document.documentElement.scrollWidth, bodyW: document.body.scrollWidth, vw, n: bad.length,
              sample: bad.slice(0, 4).map((b) => [b.t, b.l, b.r])};
    }""")
