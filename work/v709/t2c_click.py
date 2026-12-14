#!/usr/bin/env python3
"""핀 → 브리핑, 상인 → 상점. 클릭 뒤 5초 동안 모달 변화를 지켜본다."""
import sys
sys.path.insert(0, '/workspace')
import v701_harness as H
from playwright.sync_api import sync_playwright

H.serve()

def modals(pg):
    return pg.evaluate("""()=>[...document.querySelectorAll('#modal-root .modal-layer')].map(m=>({
        out:m.classList.contains('out'),
        title:(m.querySelector('h3')||{}).textContent,
        cls:m.className,
        btns:[...m.querySelectorAll('.modal-actions button')].map(b=>b.textContent.trim()).slice(0,5)}))""")

with sync_playwright() as pw:
    br, ctx, pg = H.new_page(pw, '/workspace/samgukji_v663/preview/v709')
    pg.goto(f'http://127.0.0.1:{H.PORT}/index.html?admin=1', wait_until='load')
    pg.wait_for_timeout(2400)
    if H.find_by_text(pg, '건너뛰기'): H.tap_text(pg, '건너뛰기', wait=800)
    H.tap_text(pg, '새로 시작', wait=1800, sel='button,.tt-main')
    pg.wait_for_timeout(400)
    if H.find_by_text(pg, '건너뛰기'): H.tap_text(pg, '건너뛰기', wait=900)
    pg.evaluate("()=>{const b=document.querySelector('#sc-story-dongzhuo'); if(b) b.scrollIntoView({block:'center'});}")
    pg.wait_for_timeout(300)
    H.tap_sel(pg, '#sc-story-dongzhuo', wait=2400, label='4막')
    pg.wait_for_selector('#dz-pins .sy-pin', timeout=15000)
    pg.wait_for_timeout(500)
    H.tap_sel(pg, '#dz-era .sy-era-chip', nth=2, wait=1000, label='3부 칩')
    # 핀 클릭
    b = pg.evaluate("""()=>{const p=document.querySelector('#dz-pins .sy-pin[data-ch="dz_28"]'); const r=p.getBoundingClientRect();
        return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    pg.mouse.click(b['x'], b['y'])
    for i in range(10):
        pg.wait_for_timeout(500)
        m = modals(pg)
        if m: print('pin click ->', i, m, flush=True); break
    else:
        print('pin click -> no modal. current screen', pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(x=>x.id)"), flush=True)
        print('errs', pg._errs[-5:], flush=True)
    # 닫기
    pg.evaluate("""()=>{const m=[...document.querySelectorAll('#modal-root .modal-layer:not(.out)')].pop(); if(m){const b=[...m.querySelectorAll('.modal-actions button')].pop(); if(b) b.click();}}""")
    pg.wait_for_timeout(900)
    # 상인
    mch = pg.evaluate("""()=>{const b=document.querySelector('#dz-den-stage .sy-mch'); const r=b.getBoundingClientRect();
        return {x:r.left+r.width/2,y:r.top+r.height/2,onclick:!!b.onclick};}""")
    print('merchant box', mch, flush=True)
    pg.mouse.click(mch['x'], mch['y'])
    for i in range(10):
        pg.wait_for_timeout(500)
        m = modals(pg)
        if m: print('merchant click ->', i, m, flush=True); break
    else:
        print('merchant click -> no modal', flush=True)
    H.shot(pg, 'h_dz_probe')
    print('errs', pg._errs[:8], flush=True)
    br.close()
