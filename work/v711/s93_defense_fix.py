import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

def dismiss(p):
    t=g.modal_text(p)
    if not t: return False
    if '특전 영웅' in t:
        g.tap_last(p,'모두 제외',600); g.tap_last(p,'참전 확정',1000); return True
    for lab in ('거절','넘긴다','계속','확인','닫기','나중에','지도로','취소'):
        if lab in t:
            g.tap_last(p, lab, 700); return True
    return False

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.pg.goto(f'http://127.0.0.1:{g.PORT}/index.html?admin=1&v=280', wait_until='load')
    p.pg.wait_for_timeout(2400)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    for _ in range(8): dismiss(p)
    inv = False
    for m in range(8):
        btn = p.pg.evaluate("""()=>{for(const id of ['btn-next-month','btn-city-next']){const e=document.getElementById(id); if(e){const r=e.getBoundingClientRect(); if(r.width>1) return {x:r.left+r.width/2,y:r.top+r.height/2};}} return null;}""")
        if not btn: break
        p.tap_xy(btn['x'], btn['y'], wait=1200, label='다음 달')
        p.pg.wait_for_timeout(900)
        for k in range(6):
            if not g.modals(p): break
            t=g.modal_text(p)
            if '침공' in t and ('위급' in t or '어떻게 맞' in t):
                inv=True; print('INVASION WINDOW:', t[:300].replace('\n',' | '), flush=True); break
            if '다음 달' in t and '넘어갈까요' in t: g.tap_last(p,'다음 달',1500)
            else: dismiss(p)
            p.pg.wait_for_timeout(400)
        p.pg.wait_for_timeout(800)
        g.dump(p, f'm{m}')
        if inv: break
    if not inv:
        print('NO INVASION yet', flush=True)
        p.report('noinv'); g.save_state(ctx); br.close(); sys.exit(0)
    p.shot('93_invasion_window')
    g.tap_last(p,'수성전', 2400)
    print('DEPLOY:', g.modal_text(p)[:200].replace('\n',' | '), flush=True)
    r=p.find_text('수성전 시작', sel='#modal-root button')
    if r: p.tap_xy(r['x'],r['y'],wait=2600,label='수성전 시작')
    for _ in range(3):
        rr=p.find_text('건너뛰기', sel='button')
        if not rr: break
        p.tap_xy(rr['x'],rr['y'],wait=700,label='건너뛰기')
    p.pg.wait_for_timeout(800)
    print('battle', p.pg.evaluate("""()=>{const t=id=>{const e=document.getElementById(id);return e?e.innerText:null}; return {name:t('battle-name'), turn:t('battle-turn'), ally:t('count-ally'), enemy:t('count-enemy')};}"""), flush=True)
    before = g.state(p)
    print('BEFORE troops', [(c['id'],c['t']) for c in before['cities']], flush=True)
    p.shot('93_defense')
    # 새로고침 = 전투 중 이탈
    p.pg.reload(wait_until='load')
    p.pg.wait_for_timeout(2600)
    for _ in range(3):
        rr=p.find_text('건너뛰기', sel='button')
        if not rr: break
        p.tap_xy(rr['x'],rr['y'],wait=600,label='skip')
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    p.pg.wait_for_timeout(1200)
    print('RECOVERY MODAL:', g.modal_text(p)[:500].replace('\n',' | '), flush=True)
    print('BTNS', json.dumps([b['t'][:20] for b in g.modal_buttons(p)], ensure_ascii=False), flush=True)
    p.shot('93_recovery_defense')
    g.tap_last(p,'자동 결산', 3000)
    p.pg.wait_for_timeout(6000)
    print('after auto-settle modals', [m['t'][:40] for m in g.modals(p)], flush=True)
    p.shot('93_after_settle')
    g.dump(p,'after-settle')
    p.report('defense-recovery')
    g.save_state(ctx)
    br.close()
