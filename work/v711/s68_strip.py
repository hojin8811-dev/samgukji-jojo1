import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    for _ in range(3):
        if not g.modals(p): break
        if '특전' in g.modal_text(p):
            g.tap_last(p,'모두 제외', 800); g.tap_last(p,'참전 확정', 1200)
        else:
            g.tap_last(p,'닫기', 700)
    print('active', p.pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(e=>e.id)"), flush=True)
    # 상단 월 세수 요약 요소
    d = p.pg.evaluate("""()=>{const out=[];
      document.querySelectorAll('#screen-map *').forEach(e=>{const r=e.getBoundingClientRect(); const t=(e.innerText||'').trim();
        if(r.width>60&&r.height>8&&r.top<200&&/세수|봉급|군량/.test(t)&&t.length<60) out.push({id:e.id, cls:(e.className||'').toString().slice(0,40), t, x:Math.round(r.left+r.width/2), y:Math.round(r.top+r.height/2), w:Math.round(r.width), tag:e.tagName});});
      return out.slice(0,10);}""")
    print('STRIP', json.dumps(d, ensure_ascii=False), flush=True)
    p.shot('68_map')
    if d:
        c=d[0]
        p.tap_xy(c['x'], c['y'], wait=1200, label='월 세수 요약 터치')
        print('after strip tap modals:', json.dumps(g.modals(p), ensure_ascii=False)[:400], flush=True)
        p.shot('68_strip_tap')
        p.report('strip')
    g.save_state(ctx)
    br.close()
