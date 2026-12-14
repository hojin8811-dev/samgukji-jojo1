import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

def info(p):
    return p.pg.evaluate("""()=>{const t=id=>{const e=document.getElementById(id);return e?e.innerText:null};
      return {name:t('battle-name'), kind:t('battle-kind'), turn:t('battle-turn'), phase:t('battle-phase'),
        ally:t('count-ally'), enemy:t('count-enemy'), obj:t('battle-objective'), uc:t('uc-name'),
        acts:[...document.querySelectorAll('#battle-actions .act')].filter(e=>!e.hidden).map(e=>e.innerText.replace(/\\n/g,'/')),
        modals:[...document.querySelectorAll('#modal-root .modal')].map(m=>m.innerText.slice(0,100))};}""")

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    if g.modals(p): g.tap_last(p,'수상 공성전 시작', wait=2600)
    p.pg.wait_for_timeout(1500)
    p.shot('61_siege_intro')
    for _ in range(3):
        r=p.find_text('건너뛰기', sel='button')
        if not r: break
        p.tap_xy(r['x'],r['y'],wait=900,label='건너뛰기')
    p.pg.wait_for_timeout(900)
    p.shot('61_siege_field')
    print('INFO', json.dumps(info(p), ensure_ascii=False), flush=True)
    g.dump(p,'siege-start')
    p.report('siege-open')
    g.save_state(ctx)
    br.close()
