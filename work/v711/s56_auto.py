import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

def st(p):
    return p.pg.evaluate("""()=>{const t=id=>{const e=document.getElementById(id);return e?e.innerText:null};
      return {turn:t('battle-turn'), phase:t('battle-phase'), ally:t('count-ally'), enemy:t('count-enemy'), uc:t('uc-name'), hp:t('uc-hp-txt')};}""")

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    if g.modals(p): g.tap_last(p,'이어하기',1800)
    p.pg.wait_for_timeout(1500)
    print('start', json.dumps(st(p), ensure_ascii=False), flush=True)
    p.shot('56_auto0')
    p.tap_text('자동', wait=1200, sel='#battle-actions .act.auto', label='자동 ON')
    for i in range(10):
        p.pg.wait_for_timeout(2000)
        s=st(p)
        print(i, json.dumps(s, ensure_ascii=False), flush=True)
        if s['enemy'] and s['enemy'].replace(',','') not in ('1,062','1062'): 
            p.shot(f'56_auto_{i}'); break
    p.shot('56_auto_mid')
    p.report('auto')
    g.save_state(ctx)
    br.close()
