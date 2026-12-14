"""v7.08 — 2막 1~10화를 차례로 손클릭으로 깬다.
   · 결과 창에서 [열전으로]를 누른 뒤 대기실(screen-story)이 실제로 돌아올 때까지 기다린다.
   · 10화 완결 뒤: ① 1부 완료 특전(옥새) 창 ② 시나리오 카드 리본이 여전히 미해금인지 확인.
"""
import sys, json
sys.path.insert(0,'/workspace')
import v701_harness as H
from playwright.sync_api import sync_playwright
H.serve()
OUT = '/workspace/samgukji_v663/preview/v708'

def mi(pg):
    return pg.evaluate("""()=>{
      const m=[...document.querySelectorAll('#modal-root .modal-layer:not(.out)')].pop();
      if(!m) return null;
      return {title:(m.querySelector('h3')||{}).textContent,
        body:(m.querySelector('.modal-body')||{}).textContent.replace(/\\s+/g,' ').trim(),
        btns:[...m.querySelectorAll('.modal-actions button')].map(b=>b.textContent.trim())};
    }""")

def tap_modal(pg, want, wait=1000):
    box = pg.evaluate("""(want)=>{
      const m=[...document.querySelectorAll('#modal-root .modal-layer:not(.out)')].pop();
      if(!m) return null;
      const b=[...m.querySelectorAll('button')].find(x=>x.textContent.includes(want));
      if(!b) return null; const c=b.getBoundingClientRect();
      return {x:c.left+c.width/2,y:c.top+c.height/2};}""", want)
    if not box: return False
    pg.mouse.click(box['x'], box['y']); pg.wait_for_timeout(wait)
    return True

def cutin(pg, wait=700):
    for sel in ['[id$="eracut"].show', '.sy-eracut.show']:
        if pg.evaluate("(s)=>!!document.querySelector(s)", sel):
            H.tap_sel(pg, sel, wait=wait, label='cutin'); return True
    return False

def screens(pg):
    return pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(x=>x.id)")

def wait_lobby(pg, sec=12):
    for i in range(sec*2):
        cutin(pg)
        s = screens(pg)
        if 'screen-story' in s and not pg.evaluate("()=>!!document.querySelector('#modal-root .modal-layer:not(.out)')"):
            return True
        # 대기실로 돌아가는 중 남은 창이 있으면 넘긴다
        m = mi(pg)
        if m and m['btns'] and '열전으로' in m['btns']:
            tap_modal(pg, '열전으로', wait=800)
        pg.wait_for_timeout(500)
    return False

def click_row(pg, ch):
    ok = pg.evaluate("""(ch)=>{const e=document.querySelector('article[data-ch="'+ch+'"]'); if(!e) return false;
        e.scrollIntoView({block:'center'}); return true;}""", ch)
    if not ok: print('  MISS row', ch, flush=True); return False
    pg.wait_for_timeout(280)
    r = pg.evaluate("""(ch)=>{const e=document.querySelector('article[data-ch="'+ch+'"]'); const r=e.getBoundingClientRect();
        return {x:r.left+r.width/2,y:r.top+r.height/2,w:Math.round(r.width)};}""", ch)
    if r['w'] < 50: print('  row invisible', ch, r, flush=True); return False
    pg.mouse.click(r['x'], r['y']); pg.wait_for_timeout(900)
    return True

def fight(pg):
    m=None
    for i in range(20):
        cutin(pg); m = mi(pg)
        if m and any('출진' in t for t in m['btns']): break
        pg.wait_for_timeout(500)
    if not m: print('  !! 브리핑 없음', flush=True); return None
    brief = m['title']
    tap_modal(pg,'출진',wait=1100)
    c=None
    for i in range(30):
        if H.find_by_text(pg,'건너뛰기'): H.tap_text(pg,'건너뛰기',wait=650)
        c = H.find_by_text(pg,'자동 결산',sel='button,.btn')
        if c: break
        pg.wait_for_timeout(500)
    if not c: print('  !! 자동결산 없음', flush=True); return None
    pg.mouse.click(c['x'], c['y']); pg.wait_for_timeout(800)
    m2 = mi(pg)
    if m2 and '계속 지휘' in m2['btns']: tap_modal(pg,'자동 결산',wait=800)
    for i in range(90):
        pg.wait_for_timeout(1100)
        m2 = mi(pg)
        if not m2 or not m2['btns']: continue
        ts = m2['btns']
        if len(ts)==1 and ('다음' in ts[0] or '건너뛰기' in ts[0]):
            tap_modal(pg,ts[0],wait=600); continue
        if '계속 지휘' in ts: tap_modal(pg,'자동 결산',wait=700); continue
        if '열전으로' in ts:
            m2['brief'] = brief; return m2
        if len(ts)==1: tap_modal(pg,ts[0],wait=600); continue
    return None

with sync_playwright() as pw:
    br, ctx, pg = H.new_page(pw, OUT)
    _st=[]
    pg.on('pageerror', lambda e: _st.append('STACK '+str(e)+' :: '+str(getattr(e,'stack',''))[:800]))
    pg.on('console', lambda m: _st.append('CONSOLE '+m.text[:300]) if m.type=='error' else None)
    pg.goto(f'http://127.0.0.1:{H.PORT}/index.html?admin=1', wait_until='load'); pg.wait_for_timeout(2200)
    if H.find_by_text(pg,'건너뛰기'): H.tap_text(pg,'건너뛰기',wait=800)
    H.tap_text(pg,'새로 시작',wait=1700,sel='button,.tt-main')
    H.tap_sel(pg,'#sc-story-yan',wait=1800,label='2막')
    cutin(pg,wait=900)
    pg.evaluate("()=>{const b=document.querySelector('#sy-dev'); if(b) b.scrollIntoView({block:'center'});}"); pg.wait_for_timeout(230)
    H.tap_sel(pg,'#sy-dev',wait=1200,label='DEV')
    for no in range(1, 11):
        ch = f'yan_{no:02d}'
        done = False
        for att in range(1, 7):
            wait_lobby(pg, 6)
            if 'screen-story' in screens(pg):
                if not click_row(pg, ch): break
            res = fight(pg)
            if not res: print(f'  {ch} 결과 없음', flush=True); break
            print(f'  {ch} att{att}: {res["brief"]} -> {res["title"]}', flush=True)
            if '승리' in (res['title'] or ''):
                fin=None
                for t in res['btns']:
                    if t in ('열전으로','다시 도전','다시 출진','결과 공유하기') or '표지' in t or '공유' in t: continue
                    fin=t; break
                if fin:
                    tap_modal(pg, fin, wait=1800)
                    f = mi(pg)
                    print('   finale:', f and f['title'], flush=True)
                    H.shot(pg, f'seq10_{ch}_finale')
                    tap_modal(pg,'열전으로',wait=900)
                else:
                    tap_modal(pg,'열전으로',wait=900)
                done = True
                break
            if '다시 도전' in res['btns']:
                tap_modal(pg,'다시 도전',wait=1100)
            else:
                break
        if not done:
            print(f'  FAILED {ch}', flush=True); break
    print('  lobby?', wait_lobby(pg), screens(pg), flush=True)
    pg.evaluate("()=>{const b=document.querySelector('#sy-back'); if(b) b.scrollIntoView({block:'center'});}"); pg.wait_for_timeout(230)
    if pg.evaluate("()=>!!document.querySelector('#sy-back')"): H.tap_sel(pg,'#sy-back',wait=1400,label='뒤로')
    pg.wait_for_timeout(800)
    print('  screens', screens(pg), flush=True)
    print('  ribbons:', pg.evaluate("""()=>[...document.querySelectorAll('#scenario-list .scbn .scbn-perk')].map(p=>({t:p.textContent.trim(),on:p.classList.contains('on')}))"""), flush=True)
    H.shot(pg,'seq10_cards')
    print('  errs', pg._errs[:6], flush=True)
    print('  STACKS', _st[:5], flush=True)
    store = pg.evaluate("()=>Object.keys(localStorage).filter(k=>k.indexOf('samgukji')===0).map(k=>[k,localStorage.getItem(k)])")
    open('/workspace/samgukji_v663/work/v708/state_yan10.json','w').write(json.dumps(dict(store), ensure_ascii=False))
    br.close()
