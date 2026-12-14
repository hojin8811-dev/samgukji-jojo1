import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

def st(p):
    return p.pg.evaluate("""()=>{const t=id=>{const e=document.getElementById(id);return e?e.innerText:null};
      return {turn:t('battle-turn'), phase:t('battle-phase'), ally:t('count-ally'), enemy:t('count-enemy'), uc:t('uc-name'), auto:(document.querySelector('#battle-actions .act.auto')||{}).className};}""")

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    if g.modals(p): g.tap_last(p,'이어하기',1800)
    p.pg.wait_for_timeout(2500)
    print('now', json.dumps(st(p), ensure_ascii=False), flush=True)
    p.shot('58_state')
    p.report('state')
    g.save_state(ctx)
    br.close()
