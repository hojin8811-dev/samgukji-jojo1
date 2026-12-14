import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
def close_modal(p):
    p.tap_text('닫기', wait=500, sel='button', label='닫기')
    p.pg.wait_for_timeout(300)

with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    p.tap_sel('#btn-capital', wait=2200, label='내 본성')
    # 초보 카드 접기 (⌃)
    r = p.pg.evaluate("""()=>{const b=[...document.querySelectorAll('#strat-tour button, .tour-card button')].find(e=>/⌃/.test(e.innerText)); if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    print('collapse btn', r, flush=True)
    if r: p.tap_xy(r['x'], r['y'], wait=600, label='초보카드 접기')
    p.shot('25_city_collapsed')
    # 여군사 창
    p.tap_sel('#btn-strat', wait=900, label='여군사')
    p.shot('25_strat')
    print('STRAT MODAL:', g.modal_text(p)[:900], flush=True)
    print('BTNS', json.dumps(g.modal_buttons(p), ensure_ascii=False)[:500], flush=True)
    # 토스트 위치 겹침 측정
    ov = p.pg.evaluate("""()=>{const t=document.getElementById('toast'); const m=document.querySelector('#modal-root .modal .modal-actions');
      const tr=t&&!t.hidden?t.getBoundingClientRect():null; const mr=m?m.getBoundingClientRect():null;
      return {toast: tr?{y:Math.round(tr.top),h:Math.round(tr.height),txt:t.innerText.slice(0,80)}:null, actions: mr?{y:Math.round(mr.top),h:Math.round(mr.height)}:null};}""")
    print('TOAST/ACTIONS', ov, flush=True)
    close_modal(p)
    p.shot('25_after_strat')
    # 내정 실행 창
    p.tap_sel('#btn-dom-advice', wait=900, label='내정 실행')
    p.shot('25_advice')
    print('ADVICE:', g.modal_text(p)[:1500], flush=True)
    print('BTNS', json.dumps(g.modal_buttons(p), ensure_ascii=False)[:800], flush=True)
    p.report('women-advisor')
    g.save_state(ctx)
    br.close()
