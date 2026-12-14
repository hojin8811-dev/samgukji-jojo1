#!/usr/bin/env python3
"""v7.09 — 상점 검수: 4개 신상품 + 30일 군주 패스 (관리자 테스트 해금으로 확인)."""
import sys, json
sys.path.insert(0, '/workspace')
import v701_harness as H
from playwright.sync_api import sync_playwright

SHOT = '/workspace/samgukji_v663/preview/v709'
H.serve()

def modals(pg):
    return pg.evaluate("""()=>{const m=[...document.querySelectorAll('#modal-root .modal-layer:not(.out)')].pop();
      if(!m) return null; return {title:(m.querySelector('h3')||{}).textContent,
        body:(m.querySelector('.modal-body')||{}).textContent.replace(/\\s+/g,' ').trim().slice(0,700)};}""")

def click_in_modal(pg, want, wait=1000):
    b = pg.evaluate("""(want)=>{const m=[...document.querySelectorAll('#modal-root .modal-layer:not(.out)')].pop(); if(!m) return null;
      const el=[...m.querySelectorAll('button')].find(x=>x.textContent.includes(want)); if(!el) return null;
      const r=el.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:el.textContent.trim().slice(0,40)};}""", want)
    if not b: return False
    pg.mouse.click(b['x'], b['y']); pg.wait_for_timeout(wait); return True

with sync_playwright() as pw:
    br, ctx, pg = H.new_page(pw, SHOT)
    pg.goto(f'http://127.0.0.1:{H.PORT}/index.html?admin=1', wait_until='load')
    pg.wait_for_timeout(2500)
    if H.find_by_text(pg, '건너뛰기'): H.tap_text(pg, '건너뛰기', wait=800)
    H.tap_text(pg, '새로 시작', wait=2000, sel='button,.tt-main')
    pg.wait_for_timeout(800)
    if H.find_by_text(pg, '건너뛰기'): H.tap_text(pg, '건너뛰기', wait=900)
    print('screens', pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(x=>x.id)"), flush=True)
    print('visible pills', pg.evaluate("""()=>[...document.querySelectorAll('.map-pill')].map(b=>({id:b.id,hidden:b.hidden,disp:getComputedStyle(b).display}))"""), flush=True)
    pill = pg.evaluate("""()=>{const b=document.getElementById('btn-dlc-pill'); if(!b||b.hidden) return null;
        const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    print('dlc pill', pill, flush=True)
    if not pill or pill['x'] < 2:
        print('NO PILL — 상점 화면은 앱의 상점 입구(SK.DLC.openShop)로 연다', flush=True)
        pg.evaluate("()=>SK.DLC.openShop('goods')")
    else:
        pg.mouse.click(pill['x'], pill['y'])
    pg.wait_for_timeout(2000)
    print('shop modal', modals(pg), flush=True)
    tabs = pg.evaluate("""()=>[...document.querySelectorAll('#modal-root .modal-layer:not(.out) .dlc-tab, #modal-root .modal-layer:not(.out) [data-tab]')].map(b=>b.textContent.trim().slice(0,30))""")
    print('tabs', tabs, flush=True)
    H.shot(pg, 's1_goods')
    # 편의·후원 탭에서 상품 확인
    for tabname in ('편의·후원', '특전 영웅', '여군사'):
        if click_in_modal(pg, tabname, wait=900):
            cards = pg.evaluate("""()=>[...document.querySelectorAll('#modal-root .modal-layer:not(.out) .dlc-card.goods')].map(c=>({
              prod:c.getAttribute('data-prod'), name:(c.querySelector('.dlc-name')||{}).textContent,
              one:(c.querySelector('.dlc-one')||{}).textContent, btn:((c.querySelector('.dlc-buy')||{}).textContent||'').trim(),
              own:((c.querySelector('.dlc-own')||{}).textContent||'')}))""")
            print('==', tabname, flush=True)
            for c in cards: print('   ', c, flush=True)
            H.shot(pg, 's2_' + tabname.replace('·', '_'))
    # 테스트 해금: 여군사 패스
    did = pg.evaluate("""()=>{const m=[...document.querySelectorAll('#modal-root .modal-layer:not(.out)')].pop(); if(!m) return null;
        const c=[...m.querySelectorAll('.dlc-card.goods')].find(x=>x.getAttribute('data-prod')==='pass_strategist_pack');
        if(!c) return null; const i=c.querySelector('input[data-act="test"]'); const r=i.getBoundingClientRect();
        return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    print('strat pass toggle', did, flush=True)
    if did:
        pg.mouse.click(did['x'], did['y']); pg.wait_for_timeout(1400)
        got = pg.evaluate("""()=>{const D=SK.DLC; const out={};
            ['cheongran','seolhwa','soeun','chaerin','aran','yeonhwa','jua','danbi','eunseo','biyeon'].forEach(id=>out[id]=SK.stratUnlocked?SK.stratUnlocked(id):null);
            return out;}""")
        print('strategists unlocked', got, flush=True)
        H.shot(pg, 's3_strat_pass')
    br.close()
