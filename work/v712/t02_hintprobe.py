import sys, json
sys.path.insert(0, '/workspace/work/qa-v712')
import q, h
from playwright.sync_api import sync_playwright

q.ensure_serve()

PROBE = """()=>{
  const m=[...document.querySelectorAll('#modal-root .modal')].pop(); if(!m) return null;
  const R=e=>{if(!e) return null; const r=e.getBoundingClientRect(); return {x:+r.left.toFixed(1),y:+r.top.toFixed(1),w:+r.width.toFixed(1),h:+r.height.toFixed(1),b:+r.bottom.toFixed(1)};};
  const hint=m.querySelector('.modal-scroll-hint');
  const acts=m.querySelector('.modal-actions');
  const body=m.querySelector('.modal-body');
  const hs = hint ? window.getComputedStyle(hint) : null;
  // 텍스트 노드 실제 상자
  let tr=null;
  if (hint) { const rg=document.createRange(); rg.selectNodeContents(hint); const b=rg.getBoundingClientRect(); tr={x:+b.left.toFixed(1),y:+b.top.toFixed(1),w:+b.width.toFixed(1),h:+b.height.toFixed(1),b:+b.bottom.toFixed(1)}; }
  const at=(x,y)=>{const e=document.elementFromPoint(x,y); return e? (e.id?'#'+e.id:e.tagName+'.'+String(e.className).slice(0,30)) : null;};
  return {modal:R(m), body:R(body), hint:R(hint), hintText:tr, actions:R(acts),
    hintCss: hs? {h:hs.height, lh:hs.lineHeight, fs:hs.fontSize, ai:hs.alignItems, pos:hs.position, bg:hs.backgroundImage.slice(0,80), z:hs.zIndex}:null,
    modalCss:{ov:getComputedStyle(m).overflowY, padB:getComputedStyle(m).paddingBottom},
    at690:at(195,690), at700:at(195,700), at705:at(195,705), at710:at(195,710), at715:at(195,715),
    vh:innerHeight};
}"""


def dismiss(p):
    t = q.modal_text(p)
    if not t:
        return False
    for lab in ('넘긴다', '계속', '확인', '닫기', '나중에', '지도로', '취소', '거절'):
        if lab in t:
            q.tap_last(p, lab, 800); return True
    return False


with sync_playwright() as pw:
    br, ctx, p = q.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    for _ in range(8):
        if not dismiss(p):
            break
    p.tap_sel('#btn-capital', wait=2200, label='내 본성')
    for _ in range(3):
        if not dismiss(p):
            break
    p.tap_text('시설', wait=900, sel='#city-tabs .ct-tab', label='시설 탭')
    r = p.pg.evaluate("""()=>{const a=[...document.querySelectorAll('button')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>1&&/공터/.test(e.innerText)&&r.top>60&&r.bottom<844;}); if(!a.length) return null; const r=a[0].getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    print('공터', r, flush=True)
    if r:
        p.tap_xy(r['x'], r['y'], wait=1100, label='공터')
        print('PROBE', json.dumps(p.pg.evaluate(PROBE), ensure_ascii=False), flush=True)
        p.shot('05_hint_probe')
    p.report('probe')
    br.close()
