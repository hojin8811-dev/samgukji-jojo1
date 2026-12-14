import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    # 초보 카드 접기
    p.tap_text('접기', wait=600, sel='button', label='초보카드 접기')
    # 영안 성 탭 (지도 핀)
    r = p.pg.evaluate("""()=>{const els=[...document.querySelectorAll('.m-hit,.m-city,.map-city,[data-city]')];
      let best=null; for(const e of els){ if(/영안/.test(e.innerText||'')){best=e;break;} }
      if(!best) return null; const r=best.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2, cls:best.className};}""")
    print('city hit', r, flush=True)
    if r: p.tap_xy(r['x'], r['y'], wait=2000, label='영안')
    print('ENV', p.pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(e=>e.id)"), flush=True)
    print('MODAL', g.modal_text(p)[:400], flush=True)
    p.shot('24_city')
    # 성 화면 요약 읽기
    info = p.pg.evaluate("""()=>{const t=id=>{const e=document.getElementById(id);return e?e.innerText:null};
      return {name:t('city-name'), date:t('city-date'), gold:t('city-gold'), food:t('city-food'), troop:t('city-troops'),
        dev:document.getElementById('city-dev')?document.getElementById('city-dev').innerText.slice(0,300):null,
        info:document.getElementById('city-info')?document.getElementById('city-info').innerText.slice(0,500):null,
        ap:document.getElementById('city-ap')?document.getElementById('city-ap').innerText.slice(0,300):null,
        slots:(document.getElementById('city-slots')||{}).innerText};}""")
    print('CITY INFO', json.dumps(info, ensure_ascii=False)[:2000], flush=True)
    p.report('city-open')
    g.save_state(ctx)
    br.close()
