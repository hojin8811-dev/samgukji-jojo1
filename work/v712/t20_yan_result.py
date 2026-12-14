import sys, json
sys.path.insert(0, '/workspace/work/qa-v712')
import q, h
from playwright.sync_api import sync_playwright

q.ensure_serve()


def btns(p):
    return p.pg.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal')]; const m=ms[ms.length-1]; if(!m) return [];
      return [...m.querySelectorAll('button')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>1&&r.height>1;})
        .map(e=>{const r=e.getBoundingClientRect(); return {t:(e.innerText||'').trim().slice(0,26), x:Math.round(r.left+r.width/2), y:Math.round(r.top+r.height/2)};});}""")


def tap_btn(p, text, wait=1200):
    for b in btns(p):
        if text in b['t']:
            return p.tap_xy(b['x'], b['y'], wait=wait, label=text)
    print('   MISS', text, [b['t'] for b in btns(p)], flush=True)
    return None


def dialogues(p, n=30):
    for _ in range(n):
        b = btns(p)
        if not b:
            return
        go = [x for x in b if x['t'] in ('다음 ▸', '계속 ▸')]
        if not go:
            return
        p.tap_xy(go[0]['x'], go[0]['y'], wait=520, label='대사')


with sync_playwright() as pw:
    br, ctx, p = q.boot(pw, state=True)
    p.pg.wait_for_timeout(1200)
    if q.modal_text(p):
        tap_btn(p, '이어하기', 2800)
    p.pg.wait_for_timeout(1800)
    for _ in range(3):
        s = p.find_text('건너뛰기', sel='button')
        if not s:
            break
        p.tap_xy(s['x'], s['y'], wait=700, label='skip')
    p.pg.wait_for_timeout(1200)
    dialogues(p)
    # 열려 있는 장수 정보 창 닫기
    for lab in ('×', '닫기'):
        r = p.pg.evaluate("""(t)=>{const e=[...document.querySelectorAll('#gen-info button, .modal button')].find(x=>(x.innerText||'').trim()===t||x.getAttribute('aria-label')===t);
          if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""", lab)
        if r:
            p.tap_xy(r['x'], r['y'], wait=800, label=f'닫기 {lab}')
            break

    asb = p.pg.evaluate("""()=>{const b=[...document.querySelectorAll('button')].find(e=>/자동 결산/.test(e.innerText)&&e.getBoundingClientRect().width>1); if(!b) return null;
      const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:b.innerText.slice(0,12)};}""")
    print('auto btn', asb, flush=True)
    p.tap_xy(asb['x'], asb['y'], wait=3000, label='자동 결산')
    p.pg.wait_for_timeout(2000)
    if '자동 결산' in q.modal_text(p):
        tap_btn(p, '자동 결산', 4000)
    for i in range(10):
        p.pg.wait_for_timeout(2000)
        dialogues(p, 10)
        t = q.modal_text(p)
        if t and ('승리' in t or '패배' in t or '결산' in t):
            break
    print('RESULT:', q.modal_text(p)[:500].replace('\n', ' | '), flush=True)
    print('BTNS', [b['t'] for b in btns(p)], flush=True)
    # 결과 창 구조: 힌트 알약/토스트 겹침 확인
    probe = p.pg.evaluate("""()=>{const m=[...document.querySelectorAll('#modal-root .modal')].pop(); if(!m) return null;
      const R=e=>{if(!e) return null; const r=e.getBoundingClientRect(); return {y:Math.round(r.top),b:Math.round(r.bottom),h:Math.round(r.height),w:Math.round(r.width)};};
      const hint=m.querySelector('.modal-scroll-hint'); const fl=document.getElementById('toast');
      const it=m.querySelector('.inline-toast');
      return {modal:R(m), body:R(m.querySelector('.modal-body')), hint:R(hint), hintTxt:hint?hint.innerText:null,
        floatToast: fl&&!fl.hidden? {txt:fl.innerText.slice(0,40), show:fl.classList.contains('show')} : null,
        inlineToast: it? it.innerText.slice(0,60):null};}""")
    print('PROBE', json.dumps(probe, ensure_ascii=False), flush=True)
    p.shot('34_yan_result_win')
    # 본문 스크롤 → 힌트 사라지는지
    p.pg.evaluate("""()=>{const m=[...document.querySelectorAll('#modal-root .modal')].pop(); const b=m.querySelector('.modal-body'); if(b) b.scrollTop=b.scrollHeight;}""")
    p.pg.wait_for_timeout(900)
    print('HINT AFTER SCROLL', p.pg.evaluate("""()=>{const m=[...document.querySelectorAll('#modal-root .modal')].pop(); const h=m.querySelector('.modal-scroll-hint'); return h? {shown:!h.classList.contains('off'), r:Math.round(h.getBoundingClientRect().top)}:null;}"""), flush=True)
    p.shot('35_yan_result_bottom')
    # 열전으로
    tap_btn(p, '열전으로', 2600)
    p.pg.wait_for_timeout(2200)
    print('LOBBY?', p.pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(e=>e.id)"), flush=True)
    prog = p.pg.evaluate("""()=>{const s=localStorage.getItem('samgukji-jojo-story-v1')||localStorage.getItem('samgukji-jojo-story-yan-v1');
      try{const o=JSON.parse(s||'{}'); return {keys:Object.keys(o).slice(0,8), clears:o.clears||null};}catch(e){return s?s.slice(0,120):null;}}""")
    print('STORY SAVE', json.dumps(prog, ensure_ascii=False)[:300], flush=True)
    p.shot('36_yan_lobby_after')
    p.report('yan-done')
    q.save_state(ctx)
    br.close()
