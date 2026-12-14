import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = h.new_page(pw)
    p.pg.goto(f'http://127.0.0.1:{g.PORT}/index.html?admin=1&v=280', wait_until='load')
    p.pg.wait_for_timeout(2300)
    for _ in range(3):
        r=p.find_text('건너뛰기', sel='button')
        if not r: break
        p.tap_xy(r['x'],r['y'],wait=550,label='skip')
    p.tap_sel('#btn-start', wait=2100, label='새로 시작')
    rr = p.pg.evaluate("""()=>{const e=document.getElementById('sc-story-yubi'); e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    p.tap_xy(rr['x'], rr['y'], wait=2500, label='3막')
    p.pg.wait_for_timeout(1400)
    for _ in range(2):
        vis = p.pg.evaluate("()=>{const b=document.getElementById('yb-eracut'); return !!(b&&!b.hidden);}")
        if not vis: break
        p.pg.mouse.click(195,790); p.pg.wait_for_timeout(600)
    r2 = p.pg.evaluate("""()=>{const e=document.querySelector('.sy-ch-go[data-ch="yubi_03"]'); if(!e) return null; e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:e.innerText};}""")
    print('ch3 btn', r2, flush=True)
    p.tap_xy(r2['x'], r2['y'], wait=1300, label='ch3')
    for _ in range(8):
        p.pg.wait_for_timeout(500)
        if g.modals(p): break
        p.pg.mouse.click(195,790); p.pg.wait_for_timeout(500)
    print('BRIEF:', g.modal_text(p)[:900].replace('\n',' | '), flush=True)
    p.shot('103_yubi3_brief')
    # 기본 작전 확인 (첫 작전 카드) — 그대로 출진
    g.tap_last(p,'출진', 2800)
    p.pg.wait_for_timeout(1400)
    for _ in range(4):
        s=p.find_text('건너뛰기', sel='button')
        if not s: break
        p.tap_xy(s['x'],s['y'],wait=650,label='skip intro')
    print('battle', p.pg.evaluate("""()=>{const t=id=>{const e=document.getElementById(id);return e?e.innerText:null}; return {name:t('battle-name'), turn:t('battle-turn'), obj:t('battle-objective')};}"""), flush=True)
    rs = p.find_text('자동 결산', sel='button')
    if rs:
        p.tap_xy(rs['x'],rs['y'],wait=900,label='자동결산')
        p.pg.wait_for_timeout(600)
        if '맡길까요' in g.modal_text(p): g.tap_last(p,'자동 결산',1400)
    for i in range(60):
        p.pg.wait_for_timeout(1400)
        if g.modals(p): break
    print('RESULT:', g.modal_text(p)[:400].replace('\n',' | '), flush=True)
    p.shot('103_yubi3_result')
    p.report('yb3')
    br.close()
