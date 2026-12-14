import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    if not g.modals(p):
        print('no modal; invasion window missing'); br.close(); sys.exit(0)
    g.tap_last(p,'수성전', 2400)
    print('BTNS', json.dumps([b['t'][:30] for b in g.modal_buttons(p)], ensure_ascii=False)[:600], flush=True)
    p.shot('74_deploy')
    # 4명까지 출진: 관우/장비 이미 외성. 전투 시작 버튼 찾기
    for lab in ('수성전 시작','전투 시작','출진!'):
        r=p.find_text(lab, sel='#modal-root button')
        if r:
            p.tap_xy(r['x'],r['y'],wait=2600,label=lab); break
    p.pg.wait_for_timeout(1200)
    print('modals', json.dumps(g.modals(p), ensure_ascii=False)[:300], flush=True)
    p.shot('74_siege_intro')
    for _ in range(3):
        r=p.find_text('건너뛰기', sel='button')
        if not r: break
        p.tap_xy(r['x'],r['y'],wait=800,label='건너뛰기')
    p.pg.wait_for_timeout(1000)
    print('battle', p.pg.evaluate("""()=>{const t=id=>{const e=document.getElementById(id);return e?e.innerText:null};
      return {name:t('battle-name'), turn:t('battle-turn'), ally:t('count-ally'), enemy:t('count-enemy'), obj:t('battle-objective')};}"""), flush=True)
    p.shot('74_defense_field')
    p.report('defense')
    g.save_state(ctx)
    br.close()
