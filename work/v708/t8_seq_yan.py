"""v7.08 — 2막 제1부(1~10화)를 순서대로 손클릭으로 깬다(자동 결산 · 패배하면 [다시 도전] 최대 5회).
   10화까지 끝나면 시나리오 카드 리본이 여전히 '🏆 50화 완주 → S급 특전'(미해금)인지 확인한다.
"""
import sys
sys.path.insert(0,'/workspace')
import v701_harness as H
from playwright.sync_api import sync_playwright
H.serve()

def mi(pg):
    return pg.evaluate("""()=>{
      const m=[...document.querySelectorAll('#modal-root .modal-layer:not(.out)')].pop();
      if(!m) return null;
      return {title:(m.querySelector('h3')||{}).textContent,
        body:(m.querySelector('.modal-body')||{}).textContent.replace(/\\s+/g,' ').trim(),
        btns:[...m.querySelectorAll('.modal-actions button')].map(b=>b.textContent.trim())};
    }""")

def tap_modal(pg, want, wait=1200):
    box = pg.evaluate("""(want)=>{
      const m=[...document.querySelectorAll('#modal-root .modal-layer:not(.out)')].pop();
      if(!m) return null;
      const b=[...m.querySelectorAll('button')].find(x=>x.textContent.includes(want));
      if(!b) return null; const c=b.getBoundingClientRect();
      return {x:c.left+c.width/2,y:c.top+c.height/2,t:b.textContent.replace(/\\s+/g,' ').trim().slice(0,36)};}""", want)
    if not box: return False
    pg.mouse.click(box['x'], box['y']); pg.wait_for_timeout(wait)
    return True

def tap_el(pg, sel, wait=700, label=''):
    ok = pg.evaluate("""(sel)=>{const e=document.querySelector(sel); if(!e) return false;
        e.scrollIntoView({block:'center'}); return true;}""", sel)
    if not ok: print('  MISS sel', sel, flush=True); return False
    pg.wait_for_timeout(230)
    return H.tap_sel(pg, sel, wait=wait, label=label or sel)

def cutin(pg, wait=700):
    for sel in ['[id$="eracut"].show', '.sy-eracut.show']:
        if pg.evaluate("(s)=>!!document.querySelector(s)", sel):
            H.tap_sel(pg, sel, wait=wait, label='cutin'); return True
    return False

def fight(pg):
    m=None
    for i in range(20):
        cutin(pg)
        m = mi(pg)
        if m and any('출진' in t for t in m['btns']): break
        pg.wait_for_timeout(500)
    if not m: print('  !! 브리핑 없음', flush=True); return None
    tap_modal(pg,'출진',wait=1200)
    c=None
    for i in range(30):
        if H.find_by_text(pg,'건너뛰기'): H.tap_text(pg,'건너뛰기',wait=700)
        c = H.find_by_text(pg,'자동 결산',sel='button,.btn')
        if c: break
        pg.wait_for_timeout(500)
    if not c: print('  !! 자동결산 없음', flush=True); return None
    pg.mouse.click(c['x'], c['y']); pg.wait_for_timeout(800)
    m2 = mi(pg)
    if m2 and '계속 지휘' in m2['btns'] and '자동 결산' in m2['btns']: tap_modal(pg,'자동 결산',wait=900)
    for i in range(90):
        pg.wait_for_timeout(1100)
        m2 = mi(pg)
        if not m2 or not m2['btns']: continue
        ts = m2['btns']
        if len(ts)==1 and ('다음' in ts[0] or '건너뛰기' in ts[0]):
            tap_modal(pg,ts[0],wait=650); continue
        if '계속 지휘' in ts and '자동 결산' in ts:
            tap_modal(pg,'자동 결산',wait=800); continue
        if '열전으로' in ts: return m2
        if len(ts)==1: tap_modal(pg,ts[0],wait=650); continue
    return None

with sync_playwright() as pw:
    br, ctx, pg = H.new_page(pw, '/workspace/samgukji_v663/preview/v708')
    pg.goto(f'http://127.0.0.1:{H.PORT}/index.html?admin=1', wait_until='load'); pg.wait_for_timeout(2200)
    if H.find_by_text(pg,'건너뛰기'): H.tap_text(pg,'건너뛰기',wait=800)
    H.tap_text(pg,'새로 시작',wait=1700,sel='button,.tt-main')
    tap_el(pg,'#sc-story-yan',wait=1800,label='2막 카드')
    cutin(pg, wait=900)
    pg.evaluate("()=>{const b=document.querySelector('#sy-dev'); if(b) b.scrollIntoView({block:'center'});}")
    pg.wait_for_timeout(230)
    H.tap_sel(pg,'#sy-dev',wait=1200,label='DEV 전체 열기')
    cleared = 0
    for no in range(1, 11):
        ch = f'yan_{no:02d}'
        done = False
        for attempt in range(1, 6):
            tap_el(pg, f'article[data-ch="{ch}"]', wait=800, label=ch)
            res = fight(pg)
            if not res:
                print(f'  !! {ch} 결과 없음', flush=True); break
            ok = '승리' in (res['title'] or '')
            print(f'  {ch} try{attempt}: {res["title"]} | {res["body"][:50]}', flush=True)
            if ok:
                # 완결 창(10화)이면 닫고, 아니면 열전으로
                fin = None
                for t in res['btns']:
                    if t in ('열전으로','다시 도전') or '표지' in t: continue
                    fin = t; break
                if fin:
                    tap_modal(pg, fin, wait=2000)
                    f = mi(pg)
                    print('   finale:', f and f['title'], flush=True)
                    H.shot(pg, f'seq_{ch}_finale')
                    tap_modal(pg,'열전으로',wait=1200)
                else:
                    tap_modal(pg,'열전으로',wait=1200)
                cutin(pg, wait=800)
                done = True; cleared += 1
                break
            if '다시 도전' in res['btns']:
                tap_modal(pg,'다시 도전',wait=1300)
                cutin(pg, wait=700)
            else:
                break
        if not done:
            print(f'  FAILED at {ch}', flush=True); break
    print('  cleared', cleared, '/10', flush=True)
    pg.evaluate("()=>{const b=document.querySelector('#sy-back'); if(b) b.scrollIntoView({block:'center'});}")
    pg.wait_for_timeout(230)
    if H.has(pg,'#sy-back'): H.tap_sel(pg,'#sy-back',wait=1200,label='뒤로')
    pg.wait_for_timeout(700)
    print('  screens', pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(x=>x.id)"), flush=True)
    print('  ribbons:', pg.evaluate("""()=>[...document.querySelectorAll('#scenario-list .scbn .scbn-perk')].map(p=>({t:p.textContent.trim(),on:p.classList.contains('on')}))"""), flush=True)
    H.shot(pg,'seq_cards_after10')
    print('  errs', pg._errs[:6], flush=True)
    store = pg.evaluate("()=>Object.keys(localStorage).filter(k=>k.indexOf('samgukji')===0).map(k=>[k,localStorage.getItem(k)])")
    open('/workspace/samgukji_v663/work/v708/state_yan10.json','w').write(__import__('json').dumps(dict(store), ensure_ascii=False))
    br.close()
