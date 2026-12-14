import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

def uc(p):
    return p.pg.evaluate("""()=>{const t=id=>{const e=document.getElementById(id);return e?e.innerText:null};
      return {name:t('uc-name'), hp:t('uc-hp-txt'), tr:t('uc-troops'), mov:t('uc-mov'), turn:t('battle-turn'), phase:t('battle-phase'), ally:t('count-ally'), enemy:t('count-enemy'), tg:(document.getElementById('battle-targets')||{}).innerText};}""")

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    if g.modals(p): g.tap_last(p,'이어하기',1800)
    p.pg.wait_for_timeout(800)
    p.tap_xy(231, 607, wait=600, label='제갈량')
    print('sel', json.dumps(uc(p), ensure_ascii=False), flush=True)
    p.tap_xy(231, 560, wait=900, label='위로 이동')
    print('after move', json.dumps(uc(p), ensure_ascii=False), flush=True)
    p.shot('54_move1')
    p.report('move1')
    g.save_state(ctx)
    br.close()
