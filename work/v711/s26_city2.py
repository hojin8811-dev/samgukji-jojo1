import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    p.tap_sel('#btn-capital', wait=2200, label='내 본성')
    p.shot('24_city')
    print('ENV', p.pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(e=>e.id)"), flush=True)
    info = p.pg.evaluate("""()=>{const t=id=>{const e=document.getElementById(id);return e?e.innerText:null};
      return {name:t('city-name'), date:t('city-date'), gold:t('city-gold'), food:t('city-food'), troop:t('city-troops'),
        strip:(document.querySelector('.res-strip')||{}).innerText,
        dev:(document.getElementById('city-dev')||{}).innerText,
        info:(document.getElementById('city-info')||{}).innerText,
        ap:(document.getElementById('city-ap')||{}).innerText,
        slots:(document.getElementById('city-slots')||{}).innerText,
        warn:(document.getElementById('city-warn')||{}).innerText,
        banner:(document.getElementById('dom-banner')||{}).innerText,
        tabs:[...document.querySelectorAll('#city-tabs .ct-tab')].map(e=>e.innerText),
        cmds:[...document.querySelectorAll('.city-cmds .cmd')].map(e=>e.innerText.replace('\\n','/'))};}""")
    print('CITY', json.dumps(info, ensure_ascii=False)[:2500], flush=True)
    p.geom('city')
    p.report('city')
    g.save_state(ctx)
    br.close()
