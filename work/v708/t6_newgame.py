"""v7.08 — 4개 열전 50화 기록으로 본편 새 게임을 시작해 S급 특전 반영을 확인한다 (손클릭만)."""
import sys, json, os
sys.path.insert(0,'/workspace')
import v701_harness as H
from playwright.sync_api import sync_playwright

ST = '/workspace/samgukji_v663/work/v708/state.json'
H.serve()

def mi(pg):
    return pg.evaluate("""()=>{
      const m=[...document.querySelectorAll('#modal-root .modal-layer:not(.out)')].pop();
      if(!m) return null;
      return {title:(m.querySelector('h3')||{}).textContent,
        body:(m.querySelector('.modal-body')||{}).textContent.replace(/\\s+/g,' ').trim(),
        btns:[...m.querySelectorAll('.modal-actions button')].map(b=>b.textContent.trim())};
    }""")

def tap_modal(pg, want, wait=1400):
    box = pg.evaluate("""(want)=>{
      const m=[...document.querySelectorAll('#modal-root .modal-layer:not(.out)')].pop();
      if(!m) return null;
      const b=[...m.querySelectorAll('button')].find(x=>x.textContent.includes(want));
      if(!b) return null; const c=b.getBoundingClientRect();
      return {x:c.left+c.width/2,y:c.top+c.height/2,t:b.textContent.replace(/\\s+/g,' ').trim().slice(0,40)};}""", want)
    if not box:
        print('  MISS modal', want, flush=True); return False
    pg.mouse.click(box['x'], box['y']); pg.wait_for_timeout(wait)
    print(f'  modal tap "{want}" -> {box["t"]!r}', flush=True)
    return True

with sync_playwright() as pw:
    br, ctx, pg = H.new_page(pw, '/workspace/samgukji_v663/preview/v708')
    pg.goto(f'http://127.0.0.1:{H.PORT}/index.html?admin=1', wait_until='load')
    pg.wait_for_timeout(1200)
    store = json.load(open(ST))
    pg.evaluate("""(o)=>{Object.keys(o).forEach(k=>localStorage.setItem(k,o[k]));}""", store)
    pg.reload(wait_until='load'); pg.wait_for_timeout(2000)
    if H.find_by_text(pg,'건너뛰기'): H.tap_text(pg,'건너뛰기',wait=900)
    H.tap_text(pg,'새로 시작',wait=1700,sel='button,.tt-main')
    print('  screens', pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(x=>x.id)"), flush=True)
    H.tap_sel(pg,'.scbn[data-sc]',wait=1600,label='1막 카드')
    print('  screens', pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(x=>x.id)"), flush=True)
    H.shot(pg,'ng_faction')
    # 세력 카드 중 동탁군
    c = H.find_by_text(pg,'동탁', sel='.fac-card,button', exact=False)
    print('  faction card:', c and c['t'], flush=True)
    if c:
        pg.mouse.click(c['x'], c['y']); pg.wait_for_timeout(1400)
    H.geom(pg,'after faction pick')
    H.shot(pg,'ng_faction_pick')
    m = mi(pg)
    print('  modal after pick:', m and m['title'], m and m['btns'], flush=True)
    for lbl in ['출진','시작','이 세력으로','확정','결정']:
        if m and any(lbl in t for t in m['btns']):
            tap_modal(pg, lbl, wait=2500); break
    else:
        if H.find_by_text(pg,'출진'): H.tap_text(pg,'출진',wait=2500)
    pg.wait_for_timeout(2000)
    H.geom(pg,'map?')
    H.shot(pg,'ng_map')
    # 지도 진입 뒤 특전 안내 창(열전마다 한 번)을 차례로 확인
    seen = []
    for i in range(12):
        pg.wait_for_timeout(1500)
        m = mi(pg)
        if not m:
            continue
        if 'S급 특전' not in (m['title'] or ''):
            print('  other modal:', m['title'], '|', m['btns'], flush=True)
            # 특전 영웅 30인 선택 창 등은 첫 단추로 닫고 진행한다
            if m['btns']:
                tap_modal(pg, m['btns'][-1], wait=1200)
            else:
                H.shot(pg,'ng_blocked'); pg.keyboard.press('Escape'); pg.wait_for_timeout(600)
            continue
        seen.append(m['title'])
        print('  PERK', m['title'], '|', m['body'][:260], flush=True)
        H.shot(pg, f'ng_perk_{len(seen)}')
        tap_modal(pg, '받았습니다', wait=1200)
    print('  perk modals seen:', len(seen), seen, flush=True)
    # 남은 창을 모두 정리
    for i in range(6):
        m = mi(pg)
        if not m: break
        print('  leftover modal:', m['title'], m['btns'], flush=True)
        if m['btns']: tap_modal(pg, m['btns'][-1], wait=1000)
        else: break
    print('  screens', pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(x=>x.id)"), flush=True)
    print('  player faction', pg.evaluate("()=>{const h=document.querySelector('#map-hud .hud-fac, #hud-fac, .map-fac'); return h?h.textContent.trim().slice(0,40):null}"), flush=True)
    # 명부에서 S급 확인
    H.tap_sel(pg,'#btn-map-menu',wait=1200,label='메뉴')
    H.tap_text(pg,'장수 명부',wait=1600)
    m = mi(pg)
    print('  roster modal:', m and m['title'], flush=True)
    H.shot(pg,'ng_roster')
    rows = pg.evaluate("""()=>[...document.querySelectorAll('#rs-body .rs-row')].map(r=>({
        name:(r.querySelector('.rs-nm-top b')||{}).textContent, cls:r.querySelector('.rs-name img').className}))""")
    print('  roster rows:', json.dumps(rows[:20], ensure_ascii=False), flush=True)
    hit = [r for r in rows if r['name'] in ('동탁','이유','화웅')]
    print('  target rows:', json.dumps(hit, ensure_ascii=False), flush=True)
    # 화웅 상세 열기
    box = pg.evaluate("""(want)=>{
      const r=[...document.querySelectorAll('#rs-body .rs-row')].find(x=>((x.querySelector('.rs-nm-top b')||{}).textContent||'')===want);
      if(!r) return null; const c=r.getBoundingClientRect();
      return {x:c.left+c.width/2,y:c.top+c.height/2};}""", '화웅')
    if box:
        pg.mouse.click(box['x'], box['y']); pg.wait_for_timeout(1600)
        d = mi(pg)
        print('  hero detail:', d and d['title'], '|', d and d['body'][:300], flush=True)
        H.shot(pg,'ng_hero_huaxiong')
    print('  errs', pg._errs[:8], flush=True)
    br.close()
