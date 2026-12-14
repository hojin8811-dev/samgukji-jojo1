import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    p.tap_sel('#btn-capital', wait=2200, label='내 본성')
    p.tap_text('시설', wait=900, sel='#city-tabs .ct-tab', label='시설 탭')
    r = p.pg.evaluate("""()=>{const a=[...document.querySelectorAll('button')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>1&&/공터/.test(e.innerText)&&r.top>100&&r.bottom<840;}); const r=a[0].getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    p.tap_xy(r['x'], r['y'], wait=900, label='공터')
    rr = p.pg.evaluate("""()=>{const e=document.querySelector('#modal-root .build-row.rec'); const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    p.tap_xy(rr['x'], rr['y'], wait=1000, label='주점 row')
    g.tap_last(p, '짓기', wait=1400)
    print('TOAST', p.pg.evaluate("()=>{const t=document.getElementById('toast'); return t&&!t.hidden?t.innerText:''}"), flush=True)
    print('MODALS', [m['t'] for m in g.modals(p)], flush=True)
    p.shot('36_built')
    g.dump(p,'after-build')
    # 닫기 남은 창
    for _ in range(3):
        if not g.modals(p): break
        g.tap_last(p,'닫기',600)
        p.pg.wait_for_timeout(300)
    # 군사 → 출진
    p.tap_text('군사', wait=900, sel='.cmd', label='군사')
    print('MIL', g.modal_text(p)[:300].replace('\n',' | '), flush=True)
    p.shot('36_military')
    p.tap_text('출진', wait=1200, sel='#modal-root button', label='출진')
    print('SORTIE', g.modal_text(p)[:700].replace('\n',' | '), flush=True)
    print('BTNS', json.dumps(g.modal_buttons(p), ensure_ascii=False)[:600], flush=True)
    p.shot('36_sortie_targets')
    p.report('build4')
    g.save_state(ctx)
    br.close()
