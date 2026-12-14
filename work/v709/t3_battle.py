#!/usr/bin/env python3
"""v7.09 — 열전 한 화를 손클릭으로 출진 → 자동 결산 → 결과 기록.
   사용: python3 t3_battle.py <arc: yubi|dongzhuo|gongsun> <chId,쉼표구분> [repeat]
   결과 한 줄: chapter | 승/패 | 턴 | 격파 | 비고
"""
import sys, json
sys.path.insert(0, '/workspace')
import v701_harness as H
from playwright.sync_api import sync_playwright

ARC = sys.argv[1]
CHS = sys.argv[2].split(',')
REP = int(sys.argv[3]) if len(sys.argv) > 3 else 1
CARD = {'yubi': '#sc-story-yubi', 'dongzhuo': '#sc-story-dongzhuo', 'gongsun': '#sc-story-gongsun',
        'yan': '#sc-story-yan'}[ARC]
SHOT = '/workspace/samgukji_v663/preview/v709'
H.serve()

def modals(pg):
    return pg.evaluate("""()=>{const m=[...document.querySelectorAll('#modal-root .modal-layer:not(.out)')].pop();
      if(!m) return null; return {title:(m.querySelector('h3')||{}).textContent,
        body:(m.querySelector('.modal-body')||{}).textContent.replace(/\\s+/g,' ').trim(),
        btns:[...m.querySelectorAll('.modal-actions button')].map(b=>({t:b.textContent.trim(),
          x:(()=>{const r=b.getBoundingClientRect(); return r.left+r.width/2})(), y:(()=>{const r=b.getBoundingClientRect(); return r.top+r.height/2})()}))};}""")

def tap_btn(pg, want, wait=1400):
    b = pg.evaluate("""(want)=>{const m=[...document.querySelectorAll('#modal-root .modal-layer:not(.out)')].pop();
      if(!m) return null; const bt=[...m.querySelectorAll('.modal-actions button')].find(x=>x.textContent.includes(want));
      if(!bt) return null; const r=bt.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:bt.textContent.trim()};}""", want)
    if not b: return False
    pg.mouse.click(b['x'], b['y']); pg.wait_for_timeout(wait)
    return True

def clear_cutin(pg, wait=900):
    """시대 연대기 컷인(눌러서 계속)이 떠 있으면 걷는다"""
    for sel in ['#dz-eracut:not([hidden])', '#yb-eracut:not([hidden])', '#gs-eracut:not([hidden])',
                '.sy-eracut:not([hidden])']:
        if pg.evaluate("(s)=>!!document.querySelector(s)", sel):
            c = H.center(pg, sel)
            if c:
                pg.mouse.click(c['x'], c['y']); pg.wait_for_timeout(wait)
                return True
    return False

def one(pg, chId):
    # 화 목록 탭으로
    tabs = pg.evaluate("()=>[...document.querySelectorAll('.screen.active .sy-tabs button')]")
    H.tap_sel(pg, '.screen.active .sy-tabs button', nth=0, wait=600, label='화 목록')
    # 카드 스크롤 후 클릭
    got = pg.evaluate("""(ch)=>{const a=document.querySelector('.screen.active article[data-ch="'+ch+'"]');
      if(!a) return false; a.scrollIntoView({block:'center'}); return true;}""", chId)
    if not got:
        return {'err': 'no card'}
    pg.wait_for_timeout(400)
    c = H.center(pg, f'.screen.active article[data-ch="{chId}"]')
    pg.mouse.click(c['x'], c['y'])
    pg.wait_for_timeout(1200)
    clear_cutin(pg)
    mi = None
    for _ in range(30):
        mi = modals(pg)
        if mi and any('출진' in b['t'] for b in mi['btns']): break
        clear_cutin(pg, 700)
        pg.wait_for_timeout(500)
    if not mi or not any('출진' in b['t'] for b in mi['btns']):
        return {'err': 'no brief', 'modal': mi}
    brief = {'title': mi['title'], 'body': mi['body'][:120]}
    tap_btn(pg, '출진', wait=1800)
    # 개전 연출 건너뛰기 → 자동 결산
    for _ in range(40):
        if H.find_by_text(pg, '건너뛰기'):
            H.tap_text(pg, '건너뛰기', wait=800)
        if H.find_by_text(pg, '자동 결산', sel='button,.btn'):
            break
        clear_cutin(pg, 600)
        pg.wait_for_timeout(400)
    c = H.find_by_text(pg, '자동 결산', sel='button,.btn')
    if not c:
        return {'err': 'no auto button'}
    pg.mouse.click(c['x'], c['y'])
    pg.wait_for_timeout(900)
    mi = modals(pg)
    if mi and any(b['t'] == '자동 결산' for b in mi['btns']):
        tap_btn(pg, '자동 결산', wait=1200)
    # 결과 기다리기
    res = None
    for i in range(120):
        pg.wait_for_timeout(1000)
        mi = modals(pg)
        if not mi or not mi['btns']:
            continue
        ts = [b['t'] for b in mi['btns']]
        if len(ts) == 1 and ('다음' in ts[0] or '계속' in ts[0] or '건너뛰기' in ts[0]):
            tap_btn(pg, ts[0], wait=700); continue
        if '계속 지휘' in ts and '자동 결산' in ts:
            tap_btn(pg, '자동 결산', wait=900); continue
        if '열전으로' in ts or '다시 도전' in ts or '다시 출진' in ts:
            res = mi; break
        if len(ts) == 1:
            tap_btn(pg, ts[0], wait=700); continue
    if not res:
        return {'err': 'no result'}
    body = res['body']
    return {'title': res['title'], 'body': body[:300], 'brief': brief}

with sync_playwright() as pw:
    br, ctx, pg = H.new_page(pw, SHOT)
    pg.goto(f'http://127.0.0.1:{H.PORT}/index.html?admin=1', wait_until='load')
    pg.wait_for_timeout(2400)
    if H.find_by_text(pg, '건너뛰기'): H.tap_text(pg, '건너뛰기', wait=800)
    H.tap_text(pg, '새로 시작', wait=1800, sel='button,.tt-main')
    pg.wait_for_timeout(500)
    if H.find_by_text(pg, '건너뛰기'): H.tap_text(pg, '건너뛰기', wait=900)
    pg.evaluate("(s)=>{const b=document.querySelector(s); if(b) b.scrollIntoView({block:'center'});}", CARD)
    pg.wait_for_timeout(400)
    c = H.center(pg, CARD)
    pg.mouse.click(c['x'], c['y'])
    pg.wait_for_timeout(2400)
    pg.wait_for_selector('.screen.active .sy-tabs button', timeout=15000)
    for chId in CHS:
        for k in range(REP):
            r = one(pg, chId)
            if r.get('err'):
                print(f'{chId}\tERROR\t{r}', flush=True)
            else:
                print(f"{chId}\t{r['title']}\t{r['body']}", flush=True)
            # 완결 창이 있으면 열어 본문을 남긴다
            if not r.get('err'):
                for want in ('완결','엔딩','대단원'):
                    if tap_btn(pg, want, wait=2000):
                        mi = modals(pg)
                        print('  FINALE:', mi['title'] if mi else None, flush=True)
                        print('  FINALE BODY:', (mi or {}).get('body','')[:900], flush=True)
                        print('  FINALE BTNS:', [b['t'] for b in (mi or {}).get('btns',[])], flush=True)
                        H.shot(pg, f'fin_{chId}')
                        break
            if not r.get('err'):
                for want in ('열전으로',):
                    tap_btn(pg, want, wait=1600)
                clear_cutin(pg, 500)
                pg.wait_for_timeout(500)
            print('   errs', pg._errs[-3:], flush=True)
    br.close()
