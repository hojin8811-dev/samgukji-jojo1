"""v7.08 — 4개 열전 50화 기록 상태에서 본편을 특정 세력으로 시작해, 그 세력의 특전 3인방 등급을 확인한다.
   사용: python3 t11_faction.py <세력검색어> <이름1,이름2>
"""
import sys, json
sys.path.insert(0,'/workspace')
import v701_harness as H
from playwright.sync_api import sync_playwright
ST = '/workspace/samgukji_v663/work/v708/state.json'
want = sys.argv[1]
names = sys.argv[2].split(',')
H.serve()

def mi(pg):
    return pg.evaluate("""()=>{const m=[...document.querySelectorAll('#modal-root .modal-layer:not(.out)')].pop(); if(!m) return null;
      return {title:(m.querySelector('h3')||{}).textContent,
        btns:[...m.querySelectorAll('.modal-actions button')].map(b=>b.textContent.trim())};}""")
def tap_modal(pg,w,wait=1100):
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
    H.tap_sel(pg,'.scbn[data-sc]',wait=1500,label='1막')
    c = H.find_by_text(pg,want, sel='.fac-card,button')
    print('  faction card:', c and c['t'], flush=True)
    # 카드가 화면 밖이면 먼저 끌어올린다
    pg.evaluate("""(w)=>{const b=[...document.querySelectorAll('.fac-card,button')].find(x=>x.offsetParent!==null&&x.textContent.includes(w));
        if(b) b.scrollIntoView({block:'center'});}""", want)
    pg.wait_for_timeout(400)
    c = H.find_by_text(pg,want, sel='.fac-card,button')
    print('  after scroll:', c and c['box'], flush=True)
    pg.mouse.click(c['x'],c['y']); pg.wait_for_timeout(1500)
    m = mi(pg)
    if m and any('난투' in t for t in m['btns']): tap_modal(pg,[t for t in m['btns'] if '난투' in t][0], wait=2500)
    for i in range(12):
        pg.wait_for_timeout(1200)
        m = mi(pg)
        if not m: continue
        tap_modal(pg, m['btns'][-1] if m['btns'] else '확인', wait=900)
    pg.wait_for_timeout(800)
    H.tap_sel(pg,'#btn-map-menu',wait=1200,label='메뉴')
    H.tap_text(pg,'장수 명부',wait=1600)
    rows = pg.evaluate("""()=>[...document.querySelectorAll('#rs-body .rs-row')].map(r=>({
        name:(r.querySelector('.rs-nm-top b')||{}).textContent, cls:r.querySelector('.rs-name img').className}))""")
    hit = [r for r in rows if r['name'] in names]
    print('  명부 대상:', json.dumps(hit, ensure_ascii=False), flush=True)
    print('  명부 전체:', json.dumps([r['name']+':'+r['cls'] for r in rows], ensure_ascii=False), flush=True)
    H.shot(pg, 'ng2_roster_'+want)
    br.close()
