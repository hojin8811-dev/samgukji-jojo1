#!/usr/bin/env python3
"""v7.14 — 상점 [🌸 여군사] 탭 손클릭 검수용 공용 헬퍼.

요소를 data-qaid 로 표시한 뒤 Playwright locator 로 '진짜 클릭'한다(스크롤·가림 판정 포함).
앱 함수를 직접 호출하지 않는다.
"""
import functools
import http.server
import json
import os
import socketserver
import threading
import time

ROOT = '/workspace/samgukji_v663'
SHOT = '/workspace/samgukji_v663/preview/v715'
os.makedirs(SHOT, exist_ok=True)
PORT = 8814
URL = f'http://127.0.0.1:{PORT}/index.html?admin=1&v=284'


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    handler = functools.partial(Q, directory=ROOT)
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


MARK = """(needle) => {
  const els = [...document.querySelectorAll('button, [role=button], .dlc-tab, .dlc-buy, .dlc-fchip, input[type=checkbox], .goods-card, .dlc-card')];
  let i = 0;
  for (const el of els) {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const st = getComputedStyle(el);
    if (st.visibility === 'hidden' || st.display === 'none') continue;
    const t = (el.innerText || el.getAttribute('aria-label') || '').trim().replace(/\\s+/g, ' ');
    if (!t.includes(needle)) continue;
    el.setAttribute('data-qaid', 'qa' + (i++));
  }
  return i;
}"""

TEXT = """() => {
  const ms = [...document.querySelectorAll('#modal-root .modal-layer')];
  const m = ms[ms.length - 1];
  return { layers: ms.length, shop: !!document.querySelector('#modal-root .dlc-shop'),
           tab: (document.querySelector('.dlc-tab.on') || {}).innerText || null,
           text: m ? m.innerText : '' };
}"""


SAY_INFO = """(needle) => {
  const els = [...document.querySelectorAll('button, [role=button], .dlc-tab, .dlc-buy, .dlc-fchip, input[type=checkbox]')];
  for (const el of els) {
    const t = (el.innerText || el.getAttribute('aria-label') || '').trim().replace(/\\s+/g, ' ');
    if (!t.includes(needle)) continue;
    el.scrollIntoView({block: 'center'});
    const r = el.getBoundingClientRect();
    const x = Math.round(r.left + r.width / 2), y = Math.round(r.top + r.height / 2);
    const top = document.elementFromPoint(x, y);
    const hits = !!(top && (top === el || el.contains(top) || top.contains(el)));
    return {x, y, w: Math.round(r.width), h: Math.round(r.height), hits,
            top: top ? (top.tagName + '.' + String(top.className).split(' ')[0]).slice(0, 40) : null};
  }
  return null;
}"""


def tap(p, needle, wait=1.2, nth=0):
    box = p.evaluate(SAY_INFO, needle)
    if not box:
        print(f'  MISS "{needle}"')
        return False
    if not box['hits']:
        print(f'  OCCLUDED "{needle}" by {box["top"]} at ({box["x"]},{box["y"]})')
    p.mouse.click(box['x'], box['y'])
    time.sleep(wait)
    print(f'  TAP "{needle}" ({box["x"]},{box["y"]}) {box["w"]}x{box["h"]} hit={box["hits"]}')
    return True


TABS = """() => [...document.querySelectorAll('.dlc-tab')].map(e => {
  const r = e.getBoundingClientRect();
  return {t: (e.innerText||'').trim().replace(/\\s+/g,' '), x: Math.round(r.left + r.width/2), y: Math.round(r.top + r.height/2), w: Math.round(r.width), h: Math.round(r.height)};
})"""


def tap_tab(p, needle, wait=1.6):
    tabs = p.evaluate(TABS)
    for t in tabs:
        if needle in t['t']:
            p.mouse.click(t['x'], t['y'])
            time.sleep(wait)
            print(f'  TAB "{t["t"]}" ({t["x"]},{t["y"]})')
            return True
    print('  MISS TAB', needle, tabs)
    return False


def info(p):
    return p.evaluate(TEXT)


def shot(p, name):
    path = os.path.join(SHOT, name + '.png')
    p.screenshot(path=path)
    print('  shot', path)
    return path


def new_page(pw):
    br = pw.chromium.launch()
    ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                         is_mobile=True, has_touch=True, locale='ko-KR')
    p = ctx.new_page()
    errs, bad = [], []
    p.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    p.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
    p.on('response', lambda r: bad.append(f'{r.status} {r.url}') if r.status >= 400 else None)
    p.goto(URL, wait_until='load')
    time.sleep(2.2)
    return br, p, errs, bad
