"""v7.08 — ① 50화 완주 뒤 시나리오 카드가 '🏆 S급 특전 해금'으로 바뀌는지
   ② 특전 안내가 한 판에 한 번만 뜨는지(새로고침 뒤 다시 지도에 들어와도 반복되지 않는지) 확인.
"""
import sys, json
sys.path.insert(0,'/workspace')
import v701_harness as H
from playwright.sync_api import sync_playwright
ST = '/workspace/samgukji_v663/work/v708/state.json'
H.serve()

def mi(pg):
    return pg.evaluate("""()=>{const m=[...document.querySelectorAll('#modal-root .modal-layer:not(.out)')].pop(); if(!m) return null;
      return {title:(m.querySelector('h3')||{}).textContent,
        body:(m.querySelector('.modal-body')||{}).textContent.replace(/\\s+/g,' ').trim(),
        btns:[...m.querySelectorAll('.modal-actions button')].map(b=>b.textContent.trim())};}""")
def tap_modal(pg,w,wait=1100):
    box=pg.evaluate("""(want)=>{const m=[...document.querySelectorAll('#modal-root .modal-layer:not(.out)')].pop(); if(!m) return null;
      const b=[...m.querySelectorAll('button')].find(x=>x.textContent.includes(want)); if(!b) return null;
      const c=b.getBoundingClientRect(); return {x:c.left+c.width/2,y:c.top+c.height/2};}""",w)
    if not box: return False
    pg.mouse.click(box['x'],box['y']); pg.wait_for_timeout(wait); return True
def ribbons(pg):
    return pg.evaluate("""()=>[...document.querySelectorAll('#scenario-list .scbn .scbn-perk')].map(p=>({t:p.textContent.trim(),on:p.classList.contains('on'),title:p.getAttribute('title')}))""")

with sync_playwright() as pw:
    br, ctx, pg = H.new_page(pw, '/workspace/samgukji_v663/preview/v708')
    pg.goto(f'http://127.0.0.1:{H.PORT}/index.html?admin=1', wait_until='load'); pg.wait_for_timeout(1200)
    store = json.load(open(ST))
    pg.evaluate("(o)=>{Object.keys(o).forEach(k=>localStorage.setItem(k,o[k]));}", store)
    pg.reload(wait_until='load'); pg.wait_for_timeout(2000)
    if H.find_by_text(pg,'건너뛰기'): H.tap_text(pg,'건너뛰기',wait=900)
    H.tap_text(pg,'새로 시작',wait=1700,sel='button,.tt-main')
    print('  ribbons(50화 완주 후):', json.dumps(ribbons(pg), ensure_ascii=False), flush=True)
    H.shot(pg,'on_cards')
    H.tap_sel(pg,'.scbn[data-sc]',wait=1500,label='1막')
    c = H.find_by_text(pg,'동탁', sel='.fac-card,button')
    if c: pg.mouse.click(c['x'],c['y']); pg.wait_for_timeout(1400)
    m = mi(pg)
    if m and any('난투' in t for t in m['btns']): tap_modal(pg,[t for t in m['btns'] if '난투' in t][0], wait=2500)
    seen=[]
    for i in range(12):
        pg.wait_for_timeout(1300)
        m = mi(pg)
        if not m: continue
        if 'S급 특전' in (m['title'] or ''):
            seen.append(m['title']); H.shot(pg, f'on_perk_{len(seen)}')
        tap_modal(pg, m['btns'][-1] if m['btns'] else '확인', wait=900)
    print('  첫 진입 특전 창:', len(seen), flush=True)
    # 저장이 끝날 시간을 주고 새로고침 → 이어하기 → 지도 재진입
    pg.wait_for_timeout(2500)
    pg.reload(wait_until='load'); pg.wait_for_timeout(2200)
    if H.find_by_text(pg,'건너뛰기'): H.tap_text(pg,'건너뛰기',wait=800)
    H.tap_text(pg,'이어하기',wait=3000,sel='button,.tt-main')
    pg.wait_for_timeout(1500)
    again=[]
    for i in range(8):
        m = mi(pg)
        if not m: break
        print('  after reload modal:', m['title'], flush=True)
        if 'S급 특전' in (m['title'] or ''): again.append(m['title'])
        tap_modal(pg, m['btns'][-1] if m['btns'] else '확인', wait=800)
        pg.wait_for_timeout(900)
    print('  재진입 특전 창(0이어야 함):', len(again), flush=True)
    print('  screens', pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(x=>x.id)"), flush=True)
    H.shot(pg,'on_map_again')
    print('  errs', pg._errs[:6], flush=True)
    br.close()
