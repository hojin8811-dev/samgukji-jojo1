#!/usr/bin/env python3
"""v7.25 ② — 2.3배 열세 성에 '가장 만만'이 뜨지 않고 ⚠ 경고만, 문구 잘림 없는지 (390×844 손클릭).
   유비군 + 패왕 난이도(세력 선택 화면에서 선택) → 성도만 정찰 → 출진 목표 카드."""
import json, os, sys, time
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h

URL = f'http://127.0.0.1:{h.PORT}/index.html?v=295&admin=1'


def main():
    h.serve()
    with sync_playwright() as pw:
        br, p, errs, bad = h.new_page(pw, URL)
        for _ in range(4):
            r = h.find(p, '건너뛰기')
            if not r: break
            p.mouse.click(r[0]['x'], r[0]['y']); time.sleep(0.8)
        h.tap(p, '새로 시작', 2.6)
        h.close_modal(p)
        # 난이도 패왕 선택 (시나리오 선택 화면의 난이도 줄)
        b = p.evaluate("""()=>{const es=[...document.querySelectorAll('.fd-btn[data-diff=\"king\"]')];
          for (const e of es) { const r=e.getBoundingClientRect(); if (r.width>2 && r.height>2) { e.scrollIntoView({block:'center'}); break; } } return true;}""")
        time.sleep(0.4)
        b = p.evaluate("""()=>{const es=[...document.querySelectorAll('.fd-btn[data-diff=\"king\"]')];
          for (const e of es) { const r=e.getBoundingClientRect(); if (r.width>2 && r.height>2) {
            for (let y=r.top+3; y<r.bottom-3; y+=3) for (let x=r.left+3; x<r.right-3; x+=3) {
              const t=document.elementFromPoint(x,y); if (t && (e.contains(t) || t.contains(e))) return {x:Math.round(x),y:Math.round(y),w:r.width,t:e.innerText.replace(/\\s+/g,' ')};
            }
            return {blocked:true, l:r.left, t:r.top, w:r.width};
          } } return null;}""")
        print('DIFF BTN:', b, flush=True)
        if b and not b.get('blocked'):
            p.mouse.click(b['x'], b['y']); time.sleep(0.6)
            on = p.evaluate("""()=>{const es=[...document.querySelectorAll('.fd-btn[data-diff=\"king\"]')]; return es.some(e=>e.classList.contains('on') && e.getBoundingClientRect().width>2);}""")
            print('DIFF KING ON:', on, flush=True)
            h.shot(p, 'v725_10_difficulty_king')
        p.evaluate("""()=>{const bs=[...document.querySelectorAll('button')].filter(b=>b.innerText.includes('1막')); if(bs.length) bs[0].scrollIntoView({block:'center'});}""")
        time.sleep(0.4)
        h.tap(p, '1막', 2.2)
        h.tap(p, '유비군', 2.2)
        h.tap(p, '이 세력으로 시작', 3.0)
        time.sleep(0.5)
        h.tap(p, '난투 시작', 3.0)
        h.close_modal(p); time.sleep(0.8)
        for _ in range(4):
            if h.box(p, '.city-commands .cmd[data-grp="military"]'): break
            mt = h.modal(p)['text']
            if '참전' in mt: h.tap(p, '참전 확정', 1.0)
            elif mt: h.close_modal(p)
            time.sleep(0.45)
        if not h.box(p, '.city-commands .cmd[data-grp="military"]'):
            h.open_city(p); h.close_modal(p); time.sleep(0.8)
        # 정찰 성도
        h.tap_sel(p, '.city-commands .cmd[data-grp="diplomacy"]', 1.2, '외교·계략')
        h.tap(p, '정찰', 1.4); time.sleep(0.6)
        pt = p.evaluate("""()=>{const el=document.querySelector('.marker.pickable[data-id="chengdu"] .m-hit'); if(!el) return null; const r=el.getBoundingClientRect();
          for (let y=r.top+1; y<r.bottom; y+=2) for (let x=r.left+1; x<r.right; x+=2) { const t=document.elementFromPoint(x,y); const m=t&&t.closest?t.closest('.marker'):null;
            if (m && m.dataset.id==='chengdu' && m.classList.contains('pickable')) return {x:Math.round(x), y:Math.round(y)}; } return null; }""")
        print('chengdu marker:', pt, flush=True)
        if pt:
            p.mouse.click(pt['x'], pt['y']); time.sleep(0.9)
            n = p.evaluate("""()=>{const b=document.querySelector('.target-card[data-uid]'); if(!b) return null; b.scrollIntoView({block:'center'}); const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
            if n: p.mouse.click(n['x'], n['y']); time.sleep(1.1)
            for _ in range(4):
                if not h.modal(p)['text']: break
                h.close_modal(p); time.sleep(0.35)
            if not h.box(p, '.city-commands .cmd[data-grp="military"]'):
                r = h.find(p, '내 본성')
                if r: p.mouse.click(r[0]['x'], r[0]['y']); time.sleep(2.0)
        h.tap_sel(p, '.city-commands .cmd[data-grp="military"]', 1.1, '군사')
        h.tap_sel(p, '#modal-root .grp-row[data-k="sortie"]', 1.4, '출진')
        time.sleep(0.6)
        cards = p.evaluate("""()=>[...document.querySelectorAll('#map-pick-bar .pk-list .pk-card')].map(c=>{
          const r=c.getBoundingClientRect();
          const tag=c.querySelector('.pk-tag');
          const tr=tag?tag.getBoundingClientRect():null;
          return {id:c.dataset.id, reco:c.classList.contains('reco'), text:c.innerText.replace(/\\n/g,' | '),
            box:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)],
            clip:c.scrollWidth>c.clientWidth+1||c.scrollHeight>c.clientHeight+1,
            tag: tag?{t:tag.innerText, l:Math.round(tr.left), r:Math.round(tr.right), w:Math.round(tr.width), h:Math.round(tr.height),
              clip: tag.scrollWidth>tag.clientWidth+1||tag.scrollHeight>tag.clientHeight+1, ws:getComputedStyle(tag).whiteSpace,
              cardR:Math.round(r.right)}:null};})""")
        print('CARDS:', json.dumps(cards, ensure_ascii=False), flush=True)
        print('CHIPS:', p.evaluate("()=>{const e=document.querySelector('#map-pick-bar .pk-chips'); return e?e.innerText.replace(/\\n/g,' | '):null;}"), flush=True)
        h.shot(p, 'v725_11_outnumbered_king_cards')
        # 열린 카드 눌러 편성 창 비교 수치도 확인
        if cards:
            cid = cards[0]['id']
            h.tap_sel(p, f'#map-pick-bar .pk-list .pk-card[data-id="{cid}"]', 1.6, '편성')
            risk = p.evaluate("()=>{const e=document.querySelector('#dp-risk'); return e?e.innerText.replace(/\\n/g,' | '):null;}")
            print('DEPLOY RISK:', risk, flush=True)
            h.shot(p, 'v725_12_outnumbered_king_deploy')
        print('OVERFLOW:', h.overflow(p), 'ERRS:', errs[:4], 'BAD:', bad[:4])
        br.close()


if __name__ == '__main__':
    main()
