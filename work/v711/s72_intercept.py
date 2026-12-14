import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

def st(p):
    return p.pg.evaluate("""()=>{const t=id=>{const e=document.getElementById(id);return e?e.innerText:null};
      return {name:t('battle-name'), turn:t('battle-turn'), phase:t('battle-phase'), ally:t('count-ally'), enemy:t('count-enemy'),
        obj:t('battle-objective'), uc:t('uc-name'), modals:[...document.querySelectorAll('#modal-root .modal')].map(m=>m.innerText.slice(0,80))};}""")

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    t=g.modal_text(p)
    print('modal:', t[:200].replace('\n',' | '), flush=True)
    if '요격전' in t:
        g.tap_last(p,'길목 요격전', 2600)
    p.pg.wait_for_timeout(1200)
    p.shot('72_intercept_intro')
    for _ in range(3):
        r=p.find_text('건너뛰기', sel='button')
        if not r: break
        p.tap_xy(r['x'],r['y'],wait=800,label='건너뛰기')
    p.pg.wait_for_timeout(900)
    print('battle', json.dumps(st(p), ensure_ascii=False)[:300], flush=True)
    p.shot('72_intercept_field')
    p.report('intercept-open')
    g.save_state(ctx)
    br.close()
