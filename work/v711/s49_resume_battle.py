import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    # 이미 전투 중이면 자동으로 이어하기/전장 복구가 뜰 수 있다
    ms=[m['t'] for m in g.modals(p)]
    print('modals', ms, g.modal_text(p)[:400].replace('\n',' | '), flush=True)
    if ms:
        p.shot('49_resume_modal')
        for t in ('이어하기','길목에서','계속'):
            g.tap_last(p,t,1500)
    print('ACTIVE', p.pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(e=>e.id)"), flush=True)
    print('BATTLE', p.pg.evaluate("""()=>{const t=id=>{const e=document.getElementById(id);return e?e.innerText:null};
      return {name:t('battle-name'), turn:t('battle-turn'), phase:t('battle-phase'), ally:t('count-ally'), enemy:t('count-enemy'), uc:t('uc-name')};}"""), flush=True)
    p.shot('49_field0')
    p.report('resume-battle')
    g.save_state(ctx)
    br.close()
