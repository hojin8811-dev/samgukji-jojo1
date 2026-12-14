import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

def uc(p):
    return p.pg.evaluate("""()=>{const t=id=>{const e=document.getElementById(id);return e?e.innerText:null};
      return {name:t('uc-name'), hp:t('uc-hp-txt'), mov:t('uc-mov'), rng:t('uc-rng'), turn:t('battle-turn'), phase:t('battle-phase'),
        ally:t('count-ally'), enemy:t('count-enemy'), obj:t('battle-objective'),
        acts:[...document.querySelectorAll('#battle-actions .act')].filter(e=>!e.hidden).map(e=>e.innerText.replace(/\\n/g,'/')),
        tip:(document.querySelector('.battle-tip,#battle-tip')||{}).innerText};}""")

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    if g.modals(p): g.tap_last(p,'이어하기', 2600)
    p.pg.wait_for_timeout(1200)
    # 유비(획) 선택
    p.tap_xy(162, 637, wait=700, label='유비 선택')
    print('sel', json.dumps(uc(p), ensure_ascii=False), flush=True)
    p.shot('64_sel')
    p.tap_xy(162, 560, wait=1100, label='이동 위')
    print('moved', json.dumps(uc(p), ensure_ascii=False), flush=True)
    p.shot('64_moved')
    print('TOAST', p.pg.evaluate("()=>{const t=document.getElementById('toast'); return t&&!t.hidden?t.innerText:''}"), flush=True)
    p.report('siege-manual')
    g.save_state(ctx)
    br.close()
