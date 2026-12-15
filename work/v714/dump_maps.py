#!/usr/bin/env python3
"""v7.14 — 게임이 실제로 만든 지도(SK.MAPS·SK.MAP_META)를 그대로 받아 둔다.

지도는 js/*.js 가 코드로 찍어 내므로 파이썬으로 다시 그리지 않는다(다시 그리면 어긋난다).
브라우저에서 한 번 덤프해 두고, 그 덤프로 전 화의 좌표를 검사한다(work/v714/audit_traps.py).

  python3 work/v714/dump_maps.py            # 라이브 ?v=283 → work/v714/maps.json
  URL=http://127.0.0.1:8800/index.html?v=283 python3 work/v714/dump_maps.py   # 로컬 서버
"""
import os, sys, json
sys.path.insert(0, '/workspace/work/qa-v712')   # 390×844 손터치 하네스(h.serve·h.new_page)
import h

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get('OUT', os.path.join(HERE, 'maps.json'))
URL = os.environ.get('URL', 'https://hojin8811-dev.github.io/samgukji-jojo1/?v=283')

DUMP = """()=>{
  const M = window.SK && SK.MAPS, MM = window.SK && SK.MAP_META;
  if (!M) return null;
  const maps = {}, meta = {};
  Object.keys(M).forEach((k) => { if (k.slice(0, 2) === '__') maps[k] = M[k]; });
  Object.keys(MM || {}).forEach((k) => { meta[k] = MM[k]; });
  return { maps, meta };
}"""

from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    br, ctx, p = h.new_page(pw)
    p.pg.goto(URL, wait_until='load')
    p.pg.wait_for_timeout(3000)
    d = p.pg.evaluate(DUMP)
    if not d:
        print('SK.MAPS 없음'); sys.exit(1)
    json.dump(d, open(OUT, 'w'), ensure_ascii=False)
    print('maps', len(d['maps']), 'meta', len(d['meta']), '->', OUT)
    br.close()
