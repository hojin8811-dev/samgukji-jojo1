"""v7.08 — 세션을 나눠 한 막씩 완주한다(브라우저 저장소는 work/v708/state.json 으로 이어받는다).
   사용: python3 t5b_arc.py <cardSel> <chId> <prefix>
   전부 손클릭(마우스)만 쓴다 — 게임 함수 호출·상태 변경 없음.
"""
import sys, json, os
sys.path.insert(0,'/workspace')
import v701_harness as H
from playwright.sync_api import sync_playwright

card, ch, pref = sys.argv[1], sys.argv[2], sys.argv[3]
ST = '/workspace/samgukji_v663/work/v708/state.json'
H.serve()

def tap_el(pg, sel, wait=700, label=''):
    ok = pg.evaluate("""(sel)=>{const e=document.querySelector(sel); if(!e) return false;
        e.scrollIntoView({block:'center'}); return true;}""", sel)
    if not ok:
        print('  MISS sel', sel, flush=True); return False
    pg.wait_for_timeout(240)
    return H.tap_sel(pg, sel, wait=wait, label=label or sel)

def cutin(pg, wait=700):
    for sel in ['[id$="eracut"].show', '.sy-eracut.show']:
        if pg.evaluate("(s)=>!!document.querySelector(s)", sel):
            H.tap_sel(pg, sel, wait=wait, label='era cutin'); return True
    return False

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

def wait_brief(pg, seconds=20):
    for i in range(seconds*2):
        cutin(pg)
        m = mi(pg)
        if m and any('출진' in t for t in m['btns']): return m
        pg.wait_for_timeout(500)
    return None

def wait_auto(pg, seconds=25):
    for i in range(seconds*2):
        if H.find_by_text(pg, '건너뛰기'): H.tap_text(pg, '건너뛰기', wait=800)
        c = H.find_by_text(pg, '자동 결산', sel='button,.btn')
        if c: return c
        pg.wait_for_timeout(500)
    return None

with sync_playwright() as pw:
    br, ctx, pg = H.new_page(pw, '/workspace/samgukji_v663/preview/v708')
    pg.goto(f'http://127.0.0.1:{H.PORT}/index.html?admin=1', wait_until='load')
    pg.wait_for_timeout(1200)
    if os.path.exists(ST):
        store = json.load(open(ST))
        pg.evaluate("""(o)=>{Object.keys(o).forEach(k=>localStorage.setItem(k,o[k]));}""", store)
        pg.reload(wait_until='load')
        pg.wait_for_timeout(2000)
        print('  (storage restored:', len(store), 'keys)', flush=True)
    if H.find_by_text(pg,'건너뛰기'): H.tap_text(pg,'건너뛰기',wait=800)
    H.tap_text(pg, '새로 시작', wait=1700, sel='button,.tt-main')
    print('  screens', pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(x=>x.id)"), flush=True)
    tap_el(pg, card, wait=1800, label='card')
    cutin(pg, wait=900)
    tap_el(pg, f'article[data-ch="{ch}"]', wait=900, label='chapter '+ch)
    m = wait_brief(pg)
    if not m:
        print('  !! 브리핑 없음', flush=True); br.close(); sys.exit(1)
    print('  brief', m['title'], '|', flush=True)
    tap_modal(pg, '출진', wait=1300)
    c = wait_auto(pg)
    if not c:
        print('  !! 자동결산 없음', flush=True); br.close(); sys.exit(1)
    pg.mouse.click(c['x'], c['y'])
    pg.wait_for_timeout(900)
    m2 = mi(pg)
    if m2 and '계속 지휘' in m2['btns'] and '자동 결산' in m2['btns']:
        tap_modal(pg, '자동 결산', wait=1000)
    res = None
    for i in range(140):
        pg.wait_for_timeout(1200)
        m2 = mi(pg)
        if not m2 or not m2['btns']: continue
        ts = m2['btns']
        if len(ts) == 1 and ('다음' in ts[0] or '건너뛰기' in ts[0]):
            tap_modal(pg, ts[0], wait=700); continue
        if '계속 지휘' in ts and '자동 결산' in ts:
            tap_modal(pg, '자동 결산', wait=900); continue
        if '열전으로' in ts or '다시 도전' in ts or '다시 출진' in ts:
            res = m2; break
        if len(ts) == 1:
            tap_modal(pg, ts[0], wait=700); continue
    if not res:
        print('  !! 결과 창 없음', flush=True); br.close(); sys.exit(1)
    print('  result:', res['title'], '|', res['body'][:70], flush=True)
    H.shot(pg, f'{pref}_win')
    final = None
    for t in res['btns']:
        if t in ('열전으로', '다시 도전', '다시 출진') or '표지' in t: continue
        final = t; break
    print('  finale button:', final, flush=True)
    tap_modal(pg, final, wait=2400)
    pg.wait_for_timeout(800)
    f = mi(pg)
    print('  finale:', f and f['title'], flush=True)
    if f:
        print('  has perk line:', ('오십 화 완주 특전' in f['body']), flush=True)
        print('  perk text:', f['body'][f['body'].find('오십 화를 끝낸 증표'):][:120] if '오십 화를 끝낸 증표' in f['body'] else '-', flush=True)
    H.shot(pg, f'{pref}_finale')
    store = pg.evaluate("()=>Object.keys(localStorage).filter(k=>k.indexOf('samgukji')===0).map(k=>[k,localStorage.getItem(k)])")
    open(ST,'w').write(json.dumps(dict(store), ensure_ascii=False))
    print('  saved storage keys:', [k for k,_ in store], flush=True)
    print('  errs', pg._errs[:6], flush=True)
    br.close()
