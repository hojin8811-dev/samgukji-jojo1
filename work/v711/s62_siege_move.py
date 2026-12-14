import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

def uc(p):
    return p.pg.evaluate("""()=>{const t=id=>{const e=document.getElementById(id);return e?e.innerText:null};
      return {name:t('uc-name'), hp:t('uc-hp-txt'), mov:t('uc-mov'), rng:t('uc-rng'), turn:t('battle-turn'), phase:t('battle-phase'),
        ally:t('count-ally'), enemy:t('count-enemy'), obj:t('battle-objective'),
        tip:(document.querySelector('#battle-hint,#battle-tip,.battle-hint')||{}).innerText};}""")

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    if g.modals(p): g.tap_last(p,'수상 공성전', wait=2600)
    for _ in range(3):
        r=p.find_text('건너뛰기', sel='button')
        if not r: break
        p.tap_xy(r['x'],r['y'],wait=800,label='건너뛰기')
    p.pg.wait_for_timeout(800)
    # 강유 선택
    p.tap_xy(147, 620, wait=700, label='강유?')
    print('sel', json.dumps(uc(p), ensure_ascii=False), flush=True)
    p.shot('62_sel')
    # 위로 이동
    p.tap_xy(147, 520, wait=1000, label='이동 위')
    print('moved', json.dumps(uc(p), ensure_ascii=False), flush=True)
    p.shot('62_moved')
    print('TOAST', p.pg.evaluate("()=>{const t=document.getElementById('toast'); return t&&!t.hidden?t.innerText:''}"), flush=True)
    g.dump(p,'siege-move')
    p.report('siege-move')
    g.save_state(ctx)
    br.close()
