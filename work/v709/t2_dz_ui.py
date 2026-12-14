#!/usr/bin/env python3
"""v7.09 — 동탁전 대기실: 핀 탭(28화), 상인 단추, 줄거리 로드맵, 시대 칩."""
import sys
sys.path.insert(0, '/workspace')
import v701_harness as H
from playwright.sync_api import sync_playwright

SHOT = '/workspace/samgukji_v663/preview/v709'
H.serve()

def click_el(pg, sel, wait=800, label='', nth=0):
    c = H.center(pg, sel, nth=nth)
    if not c:
        print('  MISS', sel, flush=True); return False
    pg.mouse.click(c['x'], c['y'])
    pg.wait_for_timeout(wait)
    print(f'  click {label or sel} -> {c["t"]!r}', flush=True)
    return True

with sync_playwright() as pw:
    br, ctx, pg = H.new_page(pw, SHOT)
    pg.goto(f'http://127.0.0.1:{H.PORT}/index.html?admin=1', wait_until='load')
    pg.wait_for_timeout(2400)
    if H.find_by_text(pg, '건너뛰기'): H.tap_text(pg, '건너뛰기', wait=800)
    H.tap_text(pg, '새로 시작', wait=1800, sel='button,.tt-main')
    pg.wait_for_timeout(500)
    if H.find_by_text(pg, '건너뛰기'): H.tap_text(pg, '건너뛰기', wait=900)
    # 4막 카드로
    pg.evaluate("()=>{const b=document.querySelector('#sc-story-dongzhuo'); if(b) b.scrollIntoView({block:'center'});}")
    pg.wait_for_timeout(400)
    click_el(pg, '#sc-story-dongzhuo', wait=2200, label='4막 카드')
    H.geom(pg, 'dz-lobby')
    # 3부 시대 칩
    chips = pg.evaluate("""()=>[...document.querySelectorAll('#dz-era .sy-era-chip')].map(b=>b.textContent.trim())""")
    print('era chips', chips, flush=True)
    click_el(pg, '#dz-era .sy-era-chip', nth=2, wait=900, label='3부 칩')
    H.shot(pg, 'd_dz_p3_map')
    pins = pg.evaluate("""()=>[...document.querySelectorAll('#dz-pins .sy-pin')].map(b=>({ch:b.dataset.ch,x:b.style.left,y:b.style.top,
        bx:Math.round(b.getBoundingClientRect().left),by:Math.round(b.getBoundingClientRect().top)}))""")
    print('pins', len(pins), flush=True)
    tgt = [p for p in pins if p['ch'] == 'dz_28']
    print('dz_28 pin', tgt, flush=True)
    if tgt:
        b = tgt[0]
        pg.mouse.click(b['bx'] + 12, b['by'] + 12)
        pg.wait_for_timeout(2800)
        mi = pg.evaluate("""()=>{const m=[...document.querySelectorAll('#modal-root .modal-layer:not(.out)')].pop();
            if(!m) return null; return {title:(m.querySelector('h3')||{}).textContent, body:(m.querySelector('.modal-body')||{}).textContent.replace(/\\s+/g,' ').slice(0,260)};}""")
        print('pin tap modal', mi, flush=True)
        H.shot(pg, 'e_dz_pin28')
        # 닫기
        if mi:
            pg.evaluate("""()=>{const m=[...document.querySelectorAll('#modal-root .modal-layer:not(.out)')].pop();
                if(m){const b=[...m.querySelectorAll('.modal-actions button')].pop(); if(b) b.click();}}""")
            pg.wait_for_timeout(700)
    # 줄거리 탭
    n = pg.evaluate("()=>document.querySelectorAll('#screen-dongzhuo .sy-tabs button').length")
    H.tap_sel(pg, '#screen-dongzhuo .sy-tabs button', nth=n - 1, wait=800, label='줄거리 탭')
    road = pg.evaluate("()=>{const b=document.querySelector('#dz-road'); return b? b.textContent.replace(/\\s+/g,' ').slice(0,400):null;}")
    print('roadmap:', road, flush=True)
    H.shot(pg, 'f_dz_road')
    # 상인 단추
    mch = pg.evaluate("""()=>{const b=document.getElementById('sy-merchant')||document.querySelector('#dz-den-stage .sy-mch'); if(!b) return null;
        const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:b.getAttribute('aria-label')};}""")
    print('merchant', mch, flush=True)
    if mch:
        pg.mouse.click(mch['x'], mch['y'])
        pg.wait_for_timeout(2200)
        mi = pg.evaluate("""()=>{const m=[...document.querySelectorAll('#modal-root .modal-layer:not(.out)')].pop();
            if(!m) return null; return {title:(m.querySelector('h3')||{}).textContent, body:(m.querySelector('.modal-body')||{}).textContent.replace(/\\s+/g,' ').slice(0,200)};}""")
        print('merchant modal', mi, flush=True)
        H.shot(pg, 'g_dz_shop')
        pg.evaluate("""()=>{const m=[...document.querySelectorAll('#modal-root .modal-layer:not(.out)')].pop();
            if(m){const b=[...m.querySelectorAll('.modal-actions button')].pop(); if(b) b.click();}}""")
        pg.wait_for_timeout(600)
    print('errs', pg._errs[:8], flush=True)
    br.close()
