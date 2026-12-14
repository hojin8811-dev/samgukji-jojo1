"""v7.08 — 한 세션에서 4개 열전 50화를 차례로 완주하고, 그 기록으로 본편 새 게임을 시작해
   S급 특전(안내 창 · 명부 등급)까지 확인한다. 전부 손클릭(마우스)만 쓴다.
"""
import sys
sys.path.insert(0,'/workspace')
import v701_harness as H
from playwright.sync_api import sync_playwright

H.serve()
SHOT = '/workspace/samgukji_v663/preview/v708'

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

def run_arc(pg, card, ch, pref):
    print(f'=== {pref}', flush=True)
    tap_el(pg, card, wait=1800, label='card')
    cutin(pg, wait=900)
    tap_el(pg, f'article[data-ch="{ch}"]', wait=900, label='chapter '+ch)
    m = wait_brief(pg)
    if not m:
        print('  !! 브리핑 없음', flush=True); return False
    print('  brief', m['title'], flush=True)
    tap_modal(pg, '출진', wait=1300)
    c = wait_auto(pg)
    if not c:
        print('  !! 자동결산 없음', flush=True); return False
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
        print('  !! 결과 창 없음', flush=True); return False
    print('  result', res['title'], '|', res['body'][:80], flush=True)
    H.shot(pg, f'{pref}_win')
    final = None
    for t in res['btns']:
        if t in ('열전으로', '다시 도전', '다시 출진') or '표지' in t: continue
        final = t; break
    print('  finale btn', final, flush=True)
    if not final: return False
    tap_modal(pg, final, wait=2200)
    pg.wait_for_timeout(800)
    f = mi(pg)
    print('  finale', f and f['title'], flush=True)
    if f:
        print('  finale perk line:', '오십 화 완주 특전' in f['body'], '|', flush=True)
    H.shot(pg, f'{pref}_finale')
    # 표지로 나간다 (없으면 열전으로 → 뒤로)
    if not tap_modal(pg, '표지로', wait=1600):
        tap_modal(pg, '열전으로', wait=1200)
        for sel in ['#sy-back', '#dz-back', '#gs-back', '#yb-back']:
            if pg.evaluate("(s)=>!!document.querySelector(s)", sel):
                tap_el(pg, sel, wait=1000, label='back'); break
        pg.wait_for_timeout(600)
        if not pg.evaluate("()=>!!document.querySelector('#screen-title.active')"):
            # 열전 화면에서 표지로: 브라우저 뒤로가기 대신 표지 버튼을 찾는다
            H.tap_text(pg, '표지', wait=1200)
    pg.wait_for_timeout(800)
    scr = pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(x=>x.id)")
    print('  now screens', scr, flush=True)
    return True

with sync_playwright() as pw:
    br, ctx, pg = H.new_page(pw, SHOT)
    pg.goto(f'http://127.0.0.1:{H.PORT}/index.html?admin=1', wait_until='load')
    pg.wait_for_timeout(2200)
    if H.find_by_text(pg,'건너뛰기'): H.tap_text(pg,'건너뛰기',wait=800)

    ARCS = [
        ('#sc-story-yan', 'yan_50', 'a_yan'),
        ('#sc-story-yubi', 'yubi_50', 'b_yubi'),
        ('#sc-story-dongzhuo', 'dz_50', 'c_dz'),
        ('#sc-story-gongsun', 'gongsun_50', 'd_gs'),
    ]
    ok = True
    for card, ch, pref in ARCS:
        H.tap_text(pg, '새로 시작', wait=1700, sel='button,.tt-main')
        if not pg.evaluate("()=>!!document.querySelector('#screen-scenario.active')"):
            print('  !! 시나리오 화면 아님 — ', pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(x=>x.id)"), flush=True)
            ok = False; break
        if not run_arc(pg, card, ch, pref):
            ok = False; break
    print('ALL ARCS OK' if ok else 'ARC FAIL', flush=True)
    print('errs', pg._errs[:8], flush=True)
    # 세션을 이어서 본편 검증까지 하려면 스토리지가 필요하다 — 파일로 남긴다
    st = pg.evaluate("()=>Object.keys(localStorage).filter(k=>k.indexOf('samgukji')===0).map(k=>[k,localStorage.getItem(k)])")
    import json
    open('/workspace/samgukji_v663/work/v708/state_after4.json','w').write(json.dumps(dict(st), ensure_ascii=False))
    print('storage keys', [k for k,_ in st], flush=True)
    br.close()
