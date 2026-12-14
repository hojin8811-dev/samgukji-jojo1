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
    p.pg.wait_for_timeout(1000)
    t = g.modal_text(p)
    print('boot modal:', t[:250].replace('\n',' | '), flush=True)
    if '요격전' in t:
        g.tap_last(p,'길목 요격전', 2500)
        p.pg.wait_for_timeout(1200)
        t = g.modal_text(p)
        print('after intercept offer:', t[:250].replace('\n',' | '), flush=True)
        print('BTNS', json.dumps([b['t'][:18] for b in g.modal_buttons(p)], ensure_ascii=False), flush=True)
    if '수성전' in g.modal_text(p):
        g.tap_last(p,'수성전', 2400)
        print('DEPLOY:', g.modal_text(p)[:160].replace('\n',' | '), flush=True)
        r=p.find_text('수성전 시작', sel='#modal-root button')
        if r: p.tap_xy(r['x'],r['y'],wait=2600,label='수성전 시작')
        for _ in range(3):
            rr=p.find_text('건너뛰기', sel='button')
            if not rr: break
            p.tap_xy(rr['x'],rr['y'],wait=700,label='건너뛰기')
        p.pg.wait_for_timeout(900)
        print('battle', p.pg.evaluate("""()=>{const t=id=>{const e=document.getElementById(id);return e?e.innerText:null}; return {name:t('battle-name'), turn:t('battle-turn'), ally:t('count-ally'), enemy:t('count-enemy')};}"""), flush=True)
        before = g.state(p)
        print('BEFORE', [(c['id'],c['t']) for c in before['cities']], flush=True)
        p.shot('94_defense_start')
        p.pg.reload(wait_until='load')
        p.pg.wait_for_timeout(2600)
        for _ in range(3):
            rr=p.find_text('건너뛰기', sel='button')
            if not rr: break
            p.tap_xy(rr['x'],rr['y'],wait=600,label='skip')
        p.tap_sel('#btn-continue', wait=2600, label='이어하기')
        p.pg.wait_for_timeout(1400)
        print('RECOVERY:', g.modal_text(p)[:600].replace('\n',' | '), flush=True)
        print('BTNS', json.dumps([b['t'][:20] for b in g.modal_buttons(p)], ensure_ascii=False), flush=True)
        p.shot('94_recovery_defense')
        mid = g.state(p)
        print('MID', [(c['id'],c['t']) for c in mid['cities']], flush=True)
        g.tap_last(p,'자동 결산', 3200)
        p.pg.wait_for_timeout(9000)
        print('modals after settle', [m['t'][:50] for m in g.modals(p)], flush=True)
        p.shot('94_after_settle')
        if g.modals(p): print('SETTLE TEXT:', g.modal_text(p)[:700].replace('\n',' | '), flush=True)
        g.dump(p,'after-settle')
    p.report('defense-fix')
    g.save_state(ctx)
    br.close()
