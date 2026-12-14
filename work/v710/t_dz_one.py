import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
NO = int(sys.argv[1]); ERA = sys.argv[2]; TAG = sys.argv[3]; ACT = sys.argv[4] if len(sys.argv)>4 else 'dongzhuo'
SEL = {'dongzhuo':'#sc-story-dongzhuo','gongsun':'#sc-story-gongsun','yubi':'#sc-story-yubi','yan':'#sc-story-yan'}[ACT]
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    F.start_admin(p); F.new_game(p)
    p.tap_sel(SEL, wait=2500, label=ACT)
    F.open_era(p, ERA)
    pins=p.pg.evaluate("()=>[...document.querySelectorAll('.sy-pin')].map(e=>e.dataset.ch)")
    print('pins', pins, flush=True)
    F.open_chapter_brief(p, NO)
    m=p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal');return m?m.innerText.slice(0,80):null;}")
    print('brief:', (m or 'NONE').replace('\n',' | '), flush=True)
    p.shot(f'{TAG}_brief')
    r=p.find_text('출진', sel='#modal-root button')
    if r:
        p.tap_xy(r['x'],r['y'],wait=2800,label='출진')
        r2=p.find_text('건너뛰기', sel='button')
        if r2: p.tap_xy(r2['x'],r2['y'],wait=1500,label='skip-intro')
        st=F.bstate(p)
        print('battle:', st and (st['turn'],st['limit'],sum(1 for u in st['allies'] if u['alive']),sum(1 for e in st['enemies'] if e['alive'])), flush=True)
        p.shot(f'{TAG}_start')
        rs=p.find_text('자동 결산', sel='button')
        if rs:
            p.tap_xy(rs['x'],rs['y'],wait=900,label='자동 결산')
            for lab in ('결산','시작','확인'):
                rr=p.find_text(lab, sel='#modal-root button')
                if rr: p.tap_xy(rr['x'],rr['y'],wait=800,label='확인 '+lab); break
            for i in range(45):
                p.pg.wait_for_timeout(1000)
                st=F.bstate(p)
                m=p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal');return m?m.innerText.slice(0,140):null;}")
                if (st and st['over']) or (m and ('승리' in m or '패배' in m)): break
            print('after settle:', st and (st['turn'],st['over']), flush=True)
        p.shot(f'{TAG}_result')
        win=p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal');return m?m.innerText.slice(0,800):null;}")
        print('RESULT:', (win or '').replace('\n',' | ')[:800], flush=True)
    p.report(TAG)
    br.close()
