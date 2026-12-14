import sys, json
sys.path.insert(0, '/workspace/work/qa-v712')
import q, h
from playwright.sync_api import sync_playwright

q.ensure_serve()

PROBE = """()=>{
  const m=[...document.querySelectorAll('#modal-root .modal')].pop(); if(!m) return null;
  const cs=getComputedStyle(m); const be=getComputedStyle(m,'::before'); const af=getComputedStyle(m,'::after');
  const hint=m.querySelector('.modal-scroll-hint');
  const hs=hint?getComputedStyle(hint):null;
  return {cls:m.className, modalBg:cs.backgroundImage.slice(0,120), modalBgColor:cs.backgroundColor,
    before:{bg:be.backgroundImage.slice(0,120), color:be.backgroundColor, content:be.content, pos:be.position, inset:[be.top,be.left,be.right,be.bottom], z:be.zIndex},
    after:{bg:af.backgroundImage.slice(0,80), content:af.content},
    hintCls: hint? hint.className : null,
    hintShow: hs? {disp:hs.display, ai:hs.alignItems, bg:hs.backgroundImage.slice(0,120), color:hs.color, z:hs.zIndex} : null};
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
    if r:
        p.tap_xy(r['x'], r['y'], wait=1100, label='공터')
        print('PROBE', json.dumps(p.pg.evaluate(PROBE), ensure_ascii=False, indent=1), flush=True)
    p.report('probe2')
    br.close()
