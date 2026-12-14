import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

def show(p, tag):
    print(f'--- {tag} modal:', g.modal_text(p)[:600].replace('\n',' | '), flush=True)
    print('    btns:', json.dumps(g.modal_buttons(p), ensure_ascii=False)[:500], flush=True)

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    p.tap_sel('#btn-capital', wait=2200, label='내 본성')
    p.tap_sel('#btn-dom-advice', wait=900, label='내정 실행')
    p.tap_text('조언대로 진행', wait=1200, sel='button', label='조언대로 징병')
    show(p,'recruit-pick')
    # 추천 장수 카드
    r = p.pg.evaluate("""()=>{const b=[...document.querySelectorAll('#modal-root .modal button, #modal-root .modal .target-card, #modal-root .modal .hero-pick')].filter(e=>{const r=e.getBoundingClientRect();return r.width>1&&/관우/.test(e.innerText);}); if(!b.length)return null; const r=b[0].getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:b[0].innerText.slice(0,40)};}""")
    print('pick card', r, flush=True)
    if r: p.tap_xy(r['x'],r['y'],wait=700,label='관우 선택')
    show(p,'recruit-after-pick')
    p.shot('31_recruit_pick')
    # 실행 버튼 찾기
    for t in ('징병 실행','실행','징병','확인'):
        rr = p.find_text(t, sel='#modal-root button')
        if rr and (rr.get('y') or 0) < 844:
            p.tap_xy(rr['x'], rr['y'], wait=1400, label=f'btn {t}')
            break
    show(p,'recruit-done')
    print('TOAST:', p.pg.evaluate("()=>{const t=document.getElementById('toast'); return t&&!t.hidden? t.innerText:''}"), flush=True)
    p.shot('31_recruit_done')
    g.dump(p,'after-recruit')
    p.report('recruit2')
    g.save_state(ctx)
    br.close()
