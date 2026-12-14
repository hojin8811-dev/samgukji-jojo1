import sys, json
sys.path.insert(0, '/workspace/work/qa-v712')
import q, h
from playwright.sync_api import sync_playwright

q.ensure_serve()

HINT_JS = """()=>{
  const m=[...document.querySelectorAll('#modal-root .modal')].pop(); if(!m) return null;
  const g=e=>{if(!e) return null; const r=e.getBoundingClientRect(); const s=getComputedStyle(e);
    return {x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height),
            padB:s.paddingBottom, ov:s.overflowY, cls:(e.className||'').toString().slice(0,40)};};
  const hint=m.querySelector('.modal-scroll-hint');
  const body=m.querySelector('.modal-body');
  return {modal:g(m), body:g(body), hint:g(hint), hintTxt: hint? hint.innerText : null,
          bodyScroll: body? {st:body.scrollTop, sh:body.scrollHeight, ch:body.clientHeight}:null,
          vh: innerHeight};
}"""


def dismiss(p):
    t = q.modal_text(p)
    if not t:
        return False
    if '특전 영웅' in t:
        q.tap_last(p, '모두 제외', 700); q.tap_last(p, '참전 확정', 1200); return True
    for lab in ('넘긴다', '계속', '확인', '닫기', '나중에', '지도로', '취소', '거절', '시작'):
        if lab in t:
            q.tap_last(p, lab, 800); return True
    return False


with sync_playwright() as pw:
    br, ctx, p = q.boot(pw, state=False)
    p.shot('01_title')
    p.tap_sel('#btn-start', wait=2400, label='새로 시작')
    p.tap_sel('.scbn', wait=2200, label='1막 카드')
    r = p.pg.evaluate("""()=>{const c=[...document.querySelectorAll('.fx-card')].find(e=>/유비군/.test(e.innerText)); if(!c) return null; const r=c.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    print('faction', r, flush=True)
    p.tap_xy(r['x'], r['y'], wait=2400, label='유비군')
    p.tap_text('이 세력으로 시작', wait=3200, sel='button', label='시작')
    for _ in range(6):
        if not dismiss(p):
            break
    p.shot('02_map')
    print('tour', json.dumps(q.tour_state(p), ensure_ascii=False), flush=True)
    q.dump(p, 'start')

    # 내 본성
    p.tap_sel('#btn-capital', wait=2400, label='내 본성')
    for _ in range(3):
        if not dismiss(p):
            break
    p.shot('03_city')
    print('tour', json.dumps(q.tour_state(p), ensure_ascii=False), flush=True)

    # 1) 공터 건설 창 — 힌트/토글 측정
    p.tap_text('시설', wait=900, sel='#city-tabs .ct-tab', label='시설 탭')
    r = p.pg.evaluate("""()=>{const a=[...document.querySelectorAll('button')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>1&&/공터/.test(e.innerText)&&r.top>60&&r.bottom<844;}); if(!a.length) return null; const r=a[0].getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:a[0].innerText.slice(0,10)};}""")
    print('공터 btn', r, flush=True)
    if r:
        p.tap_xy(r['x'], r['y'], wait=1100, label='공터')
        p.shot('04_build_list')
        print('HINT', json.dumps(p.pg.evaluate(HINT_JS), ensure_ascii=False), flush=True)
        lab = p.pg.evaluate("""()=>{const l=document.querySelector('#modal-root .br-skip'); if(!l) return null;
          const r=l.getBoundingClientRect(); const sp=l.querySelector('span'); const em=l.querySelector('em');
          const g=e=>{const b=e.getBoundingClientRect(); return {x:Math.round(b.left),y:Math.round(b.top),w:Math.round(b.width),h:Math.round(b.height),txt:e.innerText, lh:getComputedStyle(e).lineHeight};};
          return {box:g(l), span:g(sp), em:g(em), html:l.innerHTML};}""")
        print('SKIPLABEL', json.dumps(lab, ensure_ascii=False), flush=True)
        q.close_all(p, 2)
    p.report('build')
    q.save_state(ctx)
    br.close()
