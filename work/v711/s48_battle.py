import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    ms=[m['t'] for m in g.modals(p)]
    print('resume modals', ms, flush=True)
    # 이어하기 후 남은 창(요격전 확인)이 있을 수 있음
    if ms:
        print(g.modal_text(p)[:500].replace('\n',' | '), flush=True)
        p.shot('48_resume_state')
        g.tap_last(p,'길목에서', wait=2200)
    p.pg.wait_for_timeout(1500)
    print('MODALS', [m['t'] for m in g.modals(p)], flush=True)
    print('TXT', g.modal_text(p)[:500].replace('\n',' | '), flush=True)
    print('ACTIVE', p.pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(e=>e.id)"), flush=True)
    p.shot('48_battle_intro')
    # 개전 대사 건너뛰기
    for _ in range(3):
        r=p.find_text('건너뛰기', sel='button')
        if not r: break
        p.tap_xy(r['x'],r['y'],wait=800,label='건너뛰기')
    p.pg.wait_for_timeout(900)
    p.shot('48_field')
    info = p.pg.evaluate("""()=>{const t=id=>{const e=document.getElementById(id);return e?e.innerText:null};
      return {name:t('battle-name'), kind:t('battle-kind'), turn:t('battle-turn'), phase:t('battle-phase'),
        ally:t('count-ally'), enemy:t('count-enemy'), obj:t('battle-objective'),
        uc:{name:t('uc-name'), hp:t('uc-hp-txt'), mp:t('uc-mp-txt'), troop:t('uc-troops'), mov:t('uc-mov')},
        acts:[...document.querySelectorAll('#battle-actions .act')].filter(e=>!e.hidden).map(e=>e.innerText.replace(/\\n/g,'/'))};}""")
    print('BATTLE', json.dumps(info, ensure_ascii=False), flush=True)
    p.report('battle-open')
    g.save_state(ctx)
    br.close()
