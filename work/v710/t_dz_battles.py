import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()

def run(p, era, no, tag):
    print('=== ', tag, flush=True)
    n = F.open_chapter(p, no)
    p.pg.wait_for_timeout(600); F.clear_cutin(p); p.pg.wait_for_timeout(900)
    m=p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal');return m?m.innerText.slice(0,60):null;}")
    print(' brief:', (m or 'NONE').replace('\n',' | '))
    p.shot(f'{tag}_brief')
    r=p.find_text('출진', sel='#modal-root button')
    if not r: print('  no deploy btn'); return
    p.tap_xy(r['x'],r['y'],wait=2800,label='출진')
    r=p.find_text('건너뛰기', sel='button')
    if r: p.tap_xy(r['x'],r['y'],wait=1500,label='skip-intro')
    st=F.bstate(p)
    print(' battle:', st and (st['turn'], st['limit'], len([u for u in st['allies'] if u['alive']]), len([e for e in st['enemies'] if e['alive']])))
    p.shot(f'{tag}_start')
    r=p.find_text('자동 결산', sel='button')
    if r:
        p.tap_xy(r['x'],r['y'],wait=1000,label='자동 결산')
        # 확인 창
        for lab in ('결산','시작','확인'):
            rr=p.find_text(lab, sel='#modal-root button')
            if rr: p.tap_xy(rr['x'],rr['y'],wait=800,label='confirm '+lab); break
        for i in range(40):
            p.pg.wait_for_timeout(1000)
            st=F.bstate(p)
            m=p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal');return m?m.innerText.slice(0,120):null;}")
            if st and st['over']: break
            if m and ('승리' in m or '패배' in m): break
        print(' after settle:', st and (st['turn'], st['over']), 'modal:', (m or '').replace('\n',' | ')[:120], flush=True)
    p.shot(f'{tag}_result')
    win=p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal');return m?m.innerText.slice(0,700):null;}")
    print(' RESULT:', (win or '').replace('\n',' | ')[:700], flush=True)

with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    F.start_admin(p); F.new_game(p)
    p.tap_sel('#sc-story-dongzhuo', wait=2400, label='4막')
    F.open_era(p,'제2부')
    run(p,'제2부',21,'dz21')
    # 로비로 돌아가기
    m=p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal');return m?m.innerText.slice(0,30):null;}")
    print(' modal now', m)
    r=p.find_text('열전으로', sel='#modal-root button')
    if r: p.tap_xy(r['x'],r['y'],wait=1800,label='열전으로')
    F.open_era(p,'제4부')
    run(p,'제4부',49,'dz49')
    r=p.find_text('열전으로', sel='#modal-root button')
    if r: p.tap_xy(r['x'],r['y'],wait=1800,label='열전으로')
    F.open_era(p,'제4부')
    run(p,'제4부',50,'dz50')
    p.report('dz-battles')
    br.close()
