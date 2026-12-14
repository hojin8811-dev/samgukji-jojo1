import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    ms=[m['t'] for m in g.modals(p)]
    print('modals', ms, flush=True)
    if ms and '함락' in g.modal_text(p):
        g.tap_last(p,'지도로', 2500)
    p.pg.wait_for_timeout(1200)
    print('active', p.pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(e=>e.id)"), flush=True)
    p.shot('67_map_after_capture')
    # 성 화면(본성 영안 아닌 새 성 강릉) — 성 전환 ▶ 버튼
    p.tap_sel('#btn-capital', wait=2000, label='내 본성')
    p.pg.wait_for_timeout(600)
    # 다음 성으로 이동
    p.tap_sel('#btn-city-go', wait=1600, label='다음 성')
    info = p.pg.evaluate("""()=>{const t=id=>{const e=document.getElementById(id);return e?e.innerText:null};
      return {name:t('city-name'), step:t('city-stepno'), gold:t('city-gold'), food:t('city-food'), troop:t('city-troops'),
        info:(document.getElementById('city-info')||{}).innerText,
        warn:(document.getElementById('city-warn')||{}).innerText,
        banner:(document.getElementById('dom-banner')||{}).innerText};}""")
    print('CITY', json.dumps(info, ensure_ascii=False)[:1800], flush=True)
    p.shot('67_city_jiangling')
    p.report('capture-city')
    g.save_state(ctx)
    br.close()
