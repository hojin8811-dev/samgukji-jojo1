import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

def info(p):
    return p.pg.evaluate("""()=>{const t=id=>{const e=document.getElementById(id);return e?e.innerText:null};
      return {name:t('battle-name'), kind:t('battle-kind'), turn:t('battle-turn'), phase:t('battle-phase'),
        ally:t('count-ally'), enemy:t('count-enemy'), obj:t('battle-objective'),
        acts:[...document.querySelectorAll('#battle-actions .act')].filter(e=>!e.hidden).map(e=>e.innerText.replace(/\\n/g,'/')),
        modals:[...document.querySelectorAll('#modal-root .modal')].map(m=>m.innerText.slice(0,120))};}""")

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    # 전투 복구 창 (야전 결과 이후일 수 있음)
    ms=[m['t'] for m in g.modals(p)]
    print('boot modals', ms, flush=True)
    if ms: print(g.modal_text(p)[:400].replace('\n',' | '), flush=True)
    p.shot('60_boot')
    br.close()
