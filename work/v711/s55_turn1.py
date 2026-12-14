import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

def uc(p):
    return p.pg.evaluate("""()=>{const t=id=>{const e=document.getElementById(id);return e?e.innerText:null};
      return {name:t('uc-name'), turn:t('battle-turn'), phase:t('battle-phase'), ally:t('count-ally'), enemy:t('count-enemy'), tip:(document.querySelector('.battle-hint,.battle-tip')||{}).innerText};}""")

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    if g.modals(p): g.tap_last(p,'이어하기',1800)
    p.pg.wait_for_timeout(800)
    # turn 1 나머지 3부대 위로 3칸
    for (x,y) in [(175,550),(231,565),(195,575)]:
        p.tap_xy(x,y,wait=500,label=f'유닛({x},{y})')
        n=uc(p)['name']
        p.tap_xy(x,y-140,wait=800,label=f'이동 {n}')
        print('moved', n, '->', uc(p)['name'], flush=True)
    p.shot('55_turn1_moved')
    # 턴 종료
    p.tap_text('턴 종료', wait=2200, sel='#btn-end-turn', label='턴 종료')
    p.pg.wait_for_timeout(1500)
    print('after end', json.dumps(uc(p), ensure_ascii=False), flush=True)
    p.shot('55_turn2')
    print('TOAST', p.pg.evaluate("()=>{const t=document.getElementById('toast'); return t&&!t.hidden?t.innerText:''}"), flush=True)
    g.dump(p,'turn2')
    p.report('turn1')
    g.save_state(ctx)
    br.close()
