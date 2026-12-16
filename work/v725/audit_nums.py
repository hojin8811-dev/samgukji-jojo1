#!/usr/bin/env python3
"""v7.25 ③ — 화면별 수치 대조: 상단 헤더 · 성 요약 · 월정산 · 출진/전투 진입."""
import sys, time, json, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h
from playwright.sync_api import sync_playwright

MONTHS = int(os.environ.get('MONTHS', '2'))

def snap(p, tag):
    d = p.evaluate("""()=>{
      const q=(s)=>{const e=document.querySelector(s); return e?e.innerText.replace(/\\n/g,' | '):null;};
      const t=(s)=>{const e=document.querySelector(s); return e?e.innerText.replace(/\\n/g,' / '):null;};
      return {screen:(document.querySelector('.screen.active')||{}).id,
        hud:{gold:q('#map-gold'), food:q('#map-food'), troops:q('#map-troops'), date:q('#map-date'), ecoG:q('#eco-gold'), ecoF:q('#eco-food'), harv:q('#eco-harvest')},
        city:{gold:q('#city-gold'), goldT:q('#city-gold-total'), food:q('#city-food'), foodT:q('#city-food-total'), troops:q('#city-troops')},
        info:t('#city-info .ci-grid'), month:t('#city-info .ci-month'),
        sum:q('.month-report .mr-sum'),
        mr: (()=>{const e=document.querySelector('.month-report'); if(!e) return null; return [...e.querySelectorAll('.mr-row')].map(r=>r.innerText.replace(/\\n/g,' '));})(),
        modal:(()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')]; const m=ms[ms.length-1]; return m?m.innerText.replace(/\\n/g,' | ').slice(0,220):'';})()
      }; }""")
    print('=====', tag, json.dumps(d, ensure_ascii=False)[:2800], flush=True)
    return d

def main():
    h.serve()
    with sync_playwright() as pw:
        br, p, errs, bad = h.new_page(pw, f'http://127.0.0.1:{h.PORT}/index.html?v=295&admin=1')
        h.enter_game(p, faction='조조군')
        for _ in range(4):
            if h.box(p, '.city-commands .cmd[data-grp="military"]'): break
            mt = h.modal(p)['text']
            if '참전' in mt: h.tap(p, '참전 확정', 1.0)
            elif mt: h.close_modal(p)
            time.sleep(0.5)
        h.close_modal(p)
        if not h.box(p, '.city-commands .cmd[data-grp="military"]'):
            h.open_city(p); time.sleep(1.2); h.close_modal(p)
        snap(p, 'T1 city')
        for m in range(MONTHS):
            h.tap_sel(p, '#btn-city-next', 1.2, '다음 달')
            h.tap(p, '다음 달 ▶', 2.5)
            d = snap(p, f'month report {m+1}')
            if m == 0: h.shot(p, 'n1_month_report')
            h.tap(p, '계속', 2.0)
            # close follow-up modals (choice events etc.)
            for _ in range(3):
                if h.modal(p)['text']:
                    h.close_modal(p); time.sleep(0.5)
                else: break
            snap(p, f'after report {m+1}')
        print('errs', errs[:4], 'bad', bad[:4])
        br.close()

if __name__ == '__main__':
    main()
