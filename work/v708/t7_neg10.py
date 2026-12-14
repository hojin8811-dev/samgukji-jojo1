"""v7.08 — 기준 상향 확인: 2막 제1부(10화)만 깬 상태에서는 S급 특전이 열리지 않아야 한다.
   (v6.58 은 10화 완주에서 열렸다 → v7.08 은 50화 완주에서만)
   손클릭만 쓴다. 자동 결산이 지면 [다시 도전]으로 다시 눌러 이길 때까지 시도한다.
"""
import sys, json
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

def ribbon(pg):
    return pg.evaluate("""()=>[...document.querySelectorAll('#scenario-list .scbn .scbn-perk')].map(p=>({
        t:p.textContent.trim(), on:p.classList.contains('on')}))""")

def fight(pg):
    """브리핑 [출진] → 자동 결산 → 결과 창. 결과 dict 반환"""
    m = None
    for i in range(20):
        cutin(pg)
        m = mi(pg)
        if m and any('출진' in t for t in m['btns']): break
        pg.wait_for_timeout(500)
    if not m:
        print('  !! 브리핑 없음', flush=True); return None
    print('  brief:', m['title'], flush=True)
    tap_modal(pg,'출진',wait=1300)
    c=None
    for i in range(30):
        if H.find_by_text(pg,'건너뛰기'): H.tap_text(pg,'건너뛰기',wait=800)
        c = H.find_by_text(pg,'자동 결산',sel='button,.btn')
        if c: break
        pg.wait_for_timeout(500)
    if not c:
        print('  !! 자동결산 없음', flush=True); return None
    pg.mouse.click(c['x'], c['y']); pg.wait_for_timeout(900)
    m2 = mi(pg)
    if m2 and '계속 지휘' in m2['btns'] and '자동 결산' in m2['btns']:
        tap_modal(pg,'자동 결산',wait=1000)
    for i in range(90):
        pg.wait_for_timeout(1200)
        m2 = mi(pg)
        if not m2 or not m2['btns']: continue
        ts = m2['btns']
        if len(ts)==1 and ('다음' in ts[0] or '건너뛰기' in ts[0]):
            tap_modal(pg,ts[0],wait=700); continue
        if '계속 지휘' in ts and '자동 결산' in ts:
            tap_modal(pg,'자동 결산',wait=900); continue
        if '열전으로' in ts or '다시 도전' in ts:
            return m2
        if len(ts)==1:
            tap_modal(pg,ts[0],wait=700); continue
    return None

with sync_playwright() as pw:
    br, ctx, pg = H.new_page(pw, '/workspace/samgukji_v663/preview/v708')
    pg.goto(f'http://127.0.0.1:{H.PORT}/index.html?admin=1', wait_until='load')
    pg.wait_for_timeout(2200)
    if H.find_by_text(pg,'건너뛰기'): H.tap_text(pg,'건너뛰기',wait=800)
    H.tap_text(pg,'새로 시작',wait=1700,sel='button,.tt-main')
    print('  ribbons (before):', ribbon(pg), flush=True)
    tap_el(pg,'#sc-story-yan',wait=1800,label='2막 카드')
    cutin(pg, wait=900)
    pg.evaluate("()=>{const b=document.querySelector('#sy-dev'); if(b) b.scrollIntoView({block:'center'});}")
    pg.wait_for_timeout(250)
    H.tap_sel(pg,'#sy-dev',wait=1200,label='DEV 전체 열기')
    tap_el(pg,'article[data-ch="yan_10"]',wait=900,label='yan_10')
    won = None
    for attempt in range(1, 7):
        res = fight(pg)
        if not res:
            print('  !! 결과 없음', flush=True); break
        print(f'  attempt {attempt}: {res["title"]} | {res["body"][:60]}', flush=True)
        if '승리' in (res['title'] or ''):
            won = res; break
        if '다시 도전' in res['btns']:
            tap_modal(pg,'다시 도전',wait=1500)
            cutin(pg, wait=800)
            continue
        break
    print('  WON 10화:', bool(won), flush=True)
    if won:
        H.shot(pg,'neg_yan10_win')
        fin = None
        for t in won['btns']:
            if t in ('열전으로','다시 도전','다시 출진') or '표지' in t: continue
            fin=t; break
        print('  finale btn:', fin, flush=True)
        if fin:
            tap_modal(pg, fin, wait=2200)
            f = mi(pg)
            print('  finale:', f and f['title'], flush=True)
            H.shot(pg,'neg_yan10_finale')
            tap_modal(pg,'열전으로', wait=1200)
        for sel in ['#sy-back']:
            if pg.evaluate("(s)=>!!document.querySelector(s)", sel): tap_el(pg, sel, wait=1000, label='back')
        pg.wait_for_timeout(700)
        if not pg.evaluate("()=>!!document.querySelector('#screen-title.active')"):
            if H.find_by_text(pg,'표지'): H.tap_text(pg,'표지', wait=1200)
        print('  screens now', pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(x=>x.id)"), flush=True)
        H.tap_text(pg,'새로 시작',wait=1600,sel='button,.tt-main')
        print('  ribbons (after 10화 clear):', ribbon(pg), flush=True)
        H.shot(pg, 'neg_cards_after10')
        # 새 게임에서 S급 특전 창이 뜨지 않아야 한다
        H.tap_sel(pg,'.scbn[data-sc]',wait=1500,label='1막 카드')
        c = H.find_by_text(pg,'동탁', sel='.fac-card,button')
        if c: pg.mouse.click(c['x'], c['y']); pg.wait_for_timeout(1400)
        m = mi(pg)
        if m and any('난투' in t for t in m['btns']):
            tap_modal(pg, [t for t in m['btns'] if '난투' in t][0], wait=2400)
        titles=[]
        for i in range(12):
            pg.wait_for_timeout(1400)
            m = mi(pg)
            if not m: continue
            titles.append(m['title'])
            print('  modal:', m['title'], '|', m['btns'], flush=True)
            tap_modal(pg, m['btns'][-1] if m['btns'] else '확인', wait=1000)
        print('  modals seen:', titles, flush=True)
        print('  S급 특전 창 있었나:', any('S급 특전' in (t or '') for t in titles), flush=True)
    print('  errs', pg._errs[:6], flush=True)
    br.close()
