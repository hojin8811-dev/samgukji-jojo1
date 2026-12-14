"""v7.08 — 열전 한 막의 제50화를 손클릭으로 완주해 완결 창(특전 안내)을 확인한다.
   사용: python3 t4_run_arc.py <arcKey> <cardSel> <chId> <shotPrefix>
"""
import sys
sys.path.insert(0,'/workspace')
import v701_harness as H
from playwright.sync_api import sync_playwright

arcKey, cardSel, chId, pref = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
planW = sys.argv[5] if len(sys.argv) > 5 else ''
choiceW = sys.argv[6] if len(sys.argv) > 6 else ''
H.serve()

def tap_el(pg, sel, wait=700, label=''):
    ok = pg.evaluate("""(sel)=>{const e=document.querySelector(sel); if(!e) return false;
        e.scrollIntoView({block:'center'}); return true;}""", sel)
    if not ok:
        print('  MISS sel', sel, flush=True); return False
    pg.wait_for_timeout(260)
    return H.tap_sel(pg, sel, wait=wait, label=label or sel)

def cutin(pg, wait=700):
    """시대 컷인(눌러서 계속)이 떠 있으면 눌러 걷는다"""
    for sel in ['[id$="eracut"].show', '.sy-eracut.show']:
        if pg.evaluate("(s)=>!!document.querySelector(s)", sel):
            H.tap_sel(pg, sel, wait=wait, label='era cutin')
            return True
    return False

def modal_info(pg):
    return pg.evaluate("""()=>{
      const m=[...document.querySelectorAll('#modal-root .modal-layer:not(.out)')].pop();
      if(!m) return null;
      return {title:(m.querySelector('h3')||{}).textContent,
        body:(m.querySelector('.modal-body')||{}).textContent.replace(/\\s+/g,' ').trim(),
        btns:[...m.querySelectorAll('.modal-actions button')].map((b,i)=>({i,t:b.textContent.trim()}))};
    }""")

def tap_modal_btn(pg, want, wait=1600):
    box = pg.evaluate("""(want)=>{
      const m=[...document.querySelectorAll('#modal-root .modal-layer:not(.out)')].pop();
      if(!m) return null;
      const b=[...m.querySelectorAll('.modal-actions button')].find(x=>x.textContent.includes(want));
      if(!b) return null;
      const c=b.getBoundingClientRect();
      return {x:c.left+c.width/2,y:c.top+c.height/2,t:b.textContent.trim()};
    }""", want)
    if not box:
        print('  MISS modal btn', want, flush=True); return False
    pg.mouse.click(box['x'], box['y'])
    pg.wait_for_timeout(wait)
    print(f'  tap modal "{want}" -> {box["t"]!r}', flush=True)
    return True

def wait_brief(pg, seconds=20):
    for i in range(seconds * 2):
        cutin(pg)
        mi = modal_info(pg)
        if mi and any('출진' in b['t'] for b in mi['btns']):
            return mi
        pg.wait_for_timeout(500)
    return None

def wait_auto(pg, seconds=25):
    """전장 HUD 의 [⏩ 자동 결산] 이 보일 때까지 — 개전 연출 [건너뛰기]도 걷는다"""
    for i in range(seconds * 2):
        if H.find_by_text(pg, '건너뛰기'):
            H.tap_text(pg, '건너뛰기', wait=900)
        c = H.find_by_text(pg, '자동 결산', sel='button,.btn')
        if c:
            return c
        pg.wait_for_timeout(500)
    return None

with sync_playwright() as pw:
    br, ctx, pg = H.new_page(pw, '/workspace/samgukji_v663/preview/v708')
    pg.goto(f'http://127.0.0.1:{H.PORT}/index.html?admin=1', wait_until='load')
    pg.wait_for_timeout(2200)
    if H.find_by_text(pg,'건너뛰기'): H.tap_text(pg,'건너뛰기',wait=800)
    H.tap_text(pg,'새로 시작',wait=1600,sel='button,.tt-main')
    tap_el(pg, cardSel, wait=1800, label='card '+arcKey)
    cutin(pg, wait=1000)
    H.geom(pg, 'lobby')
    tap_el(pg, f'article[data-ch="{chId}"]', wait=900, label='chapter '+chId)
    mi = wait_brief(pg)
    print('  [brief modal]', mi and mi['title'], '| btns', mi and mi['btns'], flush=True)
    H.shot(pg, f'{pref}_brief')
    if not mi:
        print('  !! 브리핑 창 못 찾음', flush=True); br.close(); sys.exit(1)
    # 작전·결의 고르기 (창 안에서만 누른다)
    for want in [planW, choiceW]:
        if not want: continue
        box = pg.evaluate("""(want)=>{
          const m=[...document.querySelectorAll('#modal-root .modal-layer:not(.out)')].pop();
          if(!m) return null;
          const b=[...m.querySelectorAll('.sy-plan,.sy-choice,button')].find(x=>x.textContent.includes(want));
          if(!b) return null; const c=b.getBoundingClientRect();
          return {x:c.left+c.width/2,y:c.top+c.height/2,t:b.textContent.replace(/\\s+/g,' ').trim().slice(0,30)};}""", want)
        if not box:
            print('  MISS plan/choice', want, flush=True); continue
        pg.mouse.click(box['x'], box['y']); pg.wait_for_timeout(700)
        print(f'  pick {want} ->', box['t'], flush=True)
    tap_modal_btn(pg, '출진', wait=1500)
    c = wait_auto(pg)
    print('  auto button', c and c['t'], flush=True)
    H.shot(pg, f'{pref}_battle')
    if not c:
        print('  !! 자동 결산 못 찾음', flush=True); br.close(); sys.exit(1)
    pg.mouse.click(c['x'], c['y'])
    # [자동 결산]은 한 번 더 확인 창을 띄운다 — 그 창의 '자동 결산'을 누른다
    pg.wait_for_timeout(900)
    mi_confirm = modal_info(pg)
    if mi_confirm and any(b['t'] == '자동 결산' for b in mi_confirm['btns']):
        print('  [confirm]', mi_confirm['title'], flush=True)
        tap_modal_btn(pg, '자동 결산', wait=1200)
    mi = None
    for i in range(140):
        pg.wait_for_timeout(1200)
        mi = modal_info(pg)
        if not mi or not mi['btns']:
            continue
        ts = [b['t'] for b in mi['btns']]
        # 전투 중 대사·연출 창은 계속 넘긴다
        if len(ts) == 1 and ('다음' in ts[0] or '계속' == ts[0] or '건너뛰기' in ts[0]):
            tap_modal_btn(pg, ts[0], wait=800)
            continue
        # 자동 결산 확인 창이 또 뜨면 다시 자동 결산
        if '계속 지휘' in ts and '자동 결산' in ts:
            tap_modal_btn(pg, '자동 결산', wait=1000)
            continue
        if '열전으로' in ts or '다시 도전' in ts or '다시 출진' in ts:
            break
        # 그 밖의 단일 단추 창은 넘긴다
        if len(ts) == 1:
            tap_modal_btn(pg, ts[0], wait=800)
            continue
    print('  [win modal]', mi and mi['title'], '| btns', mi and mi['btns'], flush=True)
    H.shot(pg, f'{pref}_win')
    if mi:
        print('  win body:', mi['body'][:300], flush=True)
    final_btn = None
    if mi:
        for b in mi['btns']:
            if b['t'] not in ('열전으로', '다시 출진', '계속 지휘', '자동 결산') and '표지' not in b['t']:
                final_btn = b['t']; break
    print('  final button ->', final_btn, flush=True)
    if final_btn:
        tap_modal_btn(pg, final_btn, wait=2600)
    pg.wait_for_timeout(1200)
    mb2 = modal_info(pg)
    print('  [finale modal]', mb2 and mb2['title'], flush=True)
    if mb2 and mb2['body']:
        print('  finale body:', mb2['body'][:1600], flush=True)
    H.shot(pg, f'{pref}_finale')
    print('  errs', pg._errs[:6], flush=True)
    br.close()
