import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
def cards(p):
    return p.pg.evaluate(r"""()=>[...document.querySelectorAll('#screen-scenario .scbn')].map(e=>({id:e.id, txt:(e.innerText||'').replace(/\n/g,' | ').slice(0,90)}))""")
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    # 일반 유저 (admin 없이)
    p.pg.goto(f'http://127.0.0.1:{h.PORT}/index.html', wait_until='load')
    p.pg.wait_for_timeout(2200)
    for _ in range(2):
        r=p.find_text('건너뛰기', sel='button')
        if r: p.tap_xy(r['x'],r['y'],wait=600,label='skip')
    p.tap_sel('#btn-start', wait=1600, label='새로 시작')
    print('USER cards:', json.dumps(cards(p), ensure_ascii=False)[:800])
    p.shot('user_cards')
    # 2막 카드 탭 → 대기실? (PUBLIC 1~10)
    p.tap_sel('#sc-story-yan', wait=2200, label='2막 카드')
    print('after 2막 tap:', json.dumps(p.pg.evaluate("()=>({act:[...document.querySelectorAll('.screen.active')].map(e=>e.id), toast:[...document.querySelectorAll('.toast')].map(e=>e.innerText)})"), ensure_ascii=False)[:300])
    p.shot('user_yan_lobby')
    # 3막 카드 탭 → 잠금
    p.tap_sel('#yb-back', wait=1200, label='back')
    p.tap_sel('#sc-story-yubi', wait=1500, label='3막 카드')
    print('after 3막 tap:', json.dumps(p.pg.evaluate("()=>({act:[...document.querySelectorAll('.screen.active')].map(e=>e.id), toast:[...document.querySelectorAll('.toast')].map(e=>e.innerText)})"), ensure_ascii=False)[:300])
    p.shot('user_yubi_locked')
    p.tap_sel('#sc-story-gongsun', wait=1500, label='5막 카드')
    print('after 5막 tap:', json.dumps(p.pg.evaluate("()=>({act:[...document.querySelectorAll('.screen.active')].map(e=>e.id), toast:[...document.querySelectorAll('.toast')].map(e=>e.innerText)})"), ensure_ascii=False)[:300])
    p.report('locks')
    br.close()
