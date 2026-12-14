"""v7.08 — 도감 검색으로 본편 장수 등급을 확인한다(이름 검색 → 상세 kicker 'X급').
   사용: python3 t12_codex.py 이름1,이름2,...
"""
import sys, json
sys.path.insert(0,'/workspace')
import v701_harness as H
from playwright.sync_api import sync_playwright
ST = '/workspace/samgukji_v663/work/v708/state.json'
names = sys.argv[1].split(',')
H.serve()

def mi(pg):
    return pg.evaluate("""()=>{const m=[...document.querySelectorAll('#modal-root .modal-layer:not(.out)')].pop(); if(!m) return null;
      return {title:(m.querySelector('h3')||{}).textContent, kicker:(m.querySelector('.modal-kicker')||{}).textContent,
        btns:[...m.querySelectorAll('.modal-actions button')].map(b=>b.textContent.trim())};}""")
def tap_modal(pg,w,wait=1000):
    box=pg.evaluate("""(want)=>{const m=[...document.querySelectorAll('#modal-root .modal-layer:not(.out)')].pop(); if(!m) return null;
      const b=[...m.querySelectorAll('button')].find(x=>x.textContent.includes(want)); if(!b) return null;
      const c=b.getBoundingClientRect(); return {x:c.left+c.width/2,y:c.top+c.height/2};}""",w)
    if not box: return False
    pg.mouse.click(box['x'],box['y']); pg.wait_for_timeout(wait); return True

with sync_playwright() as pw:
    br, ctx, pg = H.new_page(pw, '/workspace/samgukji_v663/preview/v708')
    pg.goto(f'http://127.0.0.1:{H.PORT}/index.html?admin=1', wait_until='load'); pg.wait_for_timeout(1200)
    pg.evaluate("(o)=>{Object.keys(o).forEach(k=>localStorage.setItem(k,o[k]));}", json.load(open(ST)))
    pg.reload(wait_until='load'); pg.wait_for_timeout(2000)
    if H.find_by_text(pg,'건너뛰기'): H.tap_text(pg,'건너뛰기',wait=900)
    H.tap_text(pg,'새로 시작',wait=1700,sel='button,.tt-main')
    H.tap_sel(pg,'.scbn[data-sc]',wait=1500)
    c=H.find_by_text(pg,'동탁군',sel='.fac-card,button'); pg.mouse.click(c['x'],c['y']); pg.wait_for_timeout(1500)
    m=mi(pg)
    if m and any('난투' in t for t in m['btns']): tap_modal(pg,[t for t in m['btns'] if '난투' in t][0],wait=2500)
    for i in range(12):
        pg.wait_for_timeout(1200); m=mi(pg)
        if not m: continue
        tap_modal(pg, m['btns'][-1] if m['btns'] else '확인', wait=900)
    H.tap_sel(pg,'#btn-map-menu',wait=1200,label='메뉴')
    tap_modal(pg,'도감',wait=1600)
    m = mi(pg)
    print('  codex open:', m and m['title'], flush=True)
    for nm in names:
        # 검색어 비우고 입력
        pg.fill('#cdx-q', '')
        pg.wait_for_timeout(300)
        pg.fill('#cdx-q', nm)
        pg.wait_for_timeout(900)
        rows = pg.evaluate("""()=>[...document.querySelectorAll('#cdx-body button')].slice(0,6).map(b=>({t:b.textContent.replace(/\\s+/g,' ').trim().slice(0,40), cls:(b.querySelector('img')||{}).className||''}))""")
        print('  search', nm, '->', json.dumps(rows, ensure_ascii=False)[:300], flush=True)
        # 이름이 정확히 첫 줄인 항목 클릭
        box = pg.evaluate("""(nm)=>{const b=[...document.querySelectorAll('#cdx-body button')].find(x=>x.textContent.includes(nm)); if(!b) return null;
            const c=b.getBoundingClientRect(); return {x:c.left+c.width/2,y:c.top+c.height/2};}""", nm)
        if not box:
            print('   MISS entry', nm, flush=True); continue
        pg.mouse.click(box['x'], box['y']); pg.wait_for_timeout(1300)
        d = mi(pg)
        print('   detail:', d and d['title'], '|', d and d['kicker'], flush=True)
        H.shot(pg, f'cdx_{nm}')
        tap_modal(pg,'닫기',wait=900)
        # 다시 도감 창이 남아 있는지
        m2 = mi(pg)
        if not m2 or '수집' not in (m2['title'] or ''):
            tap_modal(pg,'도감',wait=1200)
    br.close()
