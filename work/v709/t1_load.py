#!/usr/bin/env python3
"""v7.09 — 로컬 검수 1단계: 로드·화면·대기실·상점에 콘솔 에러/404/가로 넘침이 없는지."""
import sys, json
sys.path.insert(0, '/workspace')
import v701_harness as H
from playwright.sync_api import sync_playwright

SHOT = '/workspace/samgukji_v663/preview/v709'
H.serve()

def tap(pg, sel, wait=700, label=''):
    return H.tap_sel(pg, sel, nth=0, wait=wait, label=label or sel)

with sync_playwright() as pw:
    br, ctx, pg = H.new_page(pw, SHOT)
    reqs = []
    pg.on('response', lambda r: reqs.append((r.status, r.url)) if r.status >= 400 else None)
    pg.goto(f'http://127.0.0.1:{H.PORT}/index.html?admin=1', wait_until='load')
    pg.wait_for_timeout(2600)
    if H.find_by_text(pg, '건너뛰기'): H.tap_text(pg, '건너뛰기', wait=800)
    H.geom(pg, 'title')
    print('errs', pg._errs[:5], flush=True)
    H.tap_text(pg, '새로 시작', wait=1600, sel='button,.tt-main')
    pg.wait_for_timeout(600)
    if H.find_by_text(pg, '건너뛰기'): H.tap_text(pg, '건너뛰기', wait=800)
    # 시나리오 화면
    ok = False
    for txt in ['시나리오', '원정']:
        if H.find_by_text(pg, txt): ok = True
    print('scenario btn?', ok, flush=True)
    H.geom(pg, 'after-start')
    H.shot(pg, 'a_start')
    print('errs2', pg._errs[:8], flush=True)
    # 3·4·5막 대기실 — 관리자
    for arc, sel in (('yubi', '#sc-story-yubi'), ('dongzhuo', '#sc-story-dongzhuo'), ('gongsun', '#sc-story-gongsun')):
        if pg.evaluate("()=>!!document.querySelector('#screen-scenario.active')") is False:
            break
        tap(pg, sel, wait=2000, label=arc)
        pg.wait_for_timeout(1200)
        H.geom(pg, 'lobby-' + arc)
        H.shot(pg, f'b_lobby_{arc}')
        # 화 목록 탭 / 줄거리 탭
        tabs = pg.evaluate("""()=>[...document.querySelectorAll('.screen.active .sy-tabs button')].map(b=>b.textContent.trim())""")
        print(arc, 'tabs', tabs, flush=True)
        # 탭 순회 + 높이 측정
        n = pg.evaluate("()=>document.querySelectorAll('.screen.active .sy-tabs button').length")
        for i in range(n):
            H.tap_sel(pg, '.screen.active .sy-tabs button', nth=i, wait=500, label=f'{arc}-tab{i}')
            dims = pg.evaluate("""()=>{const d=document.querySelector('.screen.active .sy-den'); if(!d) return null;
              const r=d.getBoundingClientRect(); return {w:Math.round(r.width),h:Math.round(r.height)};
              }""")
            print('   tab', i, 'den', dims, flush=True)
        H.shot(pg, f'c_tabs_{arc}')
        back = pg.evaluate("()=>{const b=document.querySelector('.screen.active [id$=\"-back\"]'); if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:b.textContent.trim()};}")
        if back:
            pg.mouse.click(back['x'], back['y']); pg.wait_for_timeout(900)
        print('   errs', pg._errs[:4], flush=True)
    print('=== 404/4xx ===')
    for st, u in reqs[:30]:
        print(' ', st, u[:160])
    print('errs-final', pg._errs[:12], flush=True)
    br.close()
