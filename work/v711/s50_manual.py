import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

def uc(p):
    return p.pg.evaluate("""()=>{const t=id=>{const e=document.getElementById(id);return e?e.innerText:null};
      return {name:t('uc-name'), hp:t('uc-hp-txt'), mp:t('uc-mp-txt'), tr:t('uc-troops'), mov:t('uc-mov'), rng:t('uc-rng'),
        turn:t('battle-turn'), phase:t('battle-phase'), ally:t('count-ally'), enemy:t('count-enemy'),
        targets:(document.getElementById('battle-targets')||{}).innerText};}""")

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    if g.modals(p): g.tap_last(p,'이어하기',1800)
    p.pg.wait_for_timeout(800)
    p.shot('50_pre')
    # 1) 조운 선택 (우리 진영 오른쪽)
    p.tap_xy(320, 610, wait=700, label='조운 선택?')
    print('UC1', json.dumps(uc(p), ensure_ascii=False), flush=True)
    p.shot('50_sel1')
    # 2) 위로 3칸 이동 시도
    p.tap_xy(320, 500, wait=900, label='이동(위)')
    print('UC2', json.dumps(uc(p), ensure_ascii=False), flush=True)
    p.shot('50_moved1')
    print('TOAST', p.pg.evaluate("()=>{const t=document.getElementById('toast'); return t&&!t.hidden?t.innerText:''}"), flush=True)
    g.dump(p,'after-move')
    p.report('manual1')
    g.save_state(ctx)
    br.close()
