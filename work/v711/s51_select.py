import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

def uc(p):
    return p.pg.evaluate("""()=>{const t=id=>{const e=document.getElementById(id);return e?e.innerText:null};
      return {name:t('uc-name'), hp:t('uc-hp-txt'), tr:t('uc-troops'), mov:t('uc-mov'), rng:t('uc-rng'),
        turn:t('battle-turn'), phase:t('battle-phase'), ally:t('count-ally'), enemy:t('count-enemy')};}""")

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    if g.modals(p): g.tap_last(p,'이어하기',1800)
    p.pg.wait_for_timeout(800)
    for (x,y,label) in [(175,600,'조운?'),(231,610,'제갈량?'),(195,645,'강유?')]:
        p.tap_xy(x,y,wait=600,label=label)
        print(label, json.dumps(uc(p), ensure_ascii=False), flush=True)
        p.shot('51_tap_'+label.replace('?',''))
        if uc(p)['name']!='부대를 선택하세요': break
    p.report('select')
    g.save_state(ctx)
    br.close()
