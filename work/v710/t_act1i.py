import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    p.pg.goto(f'http://127.0.0.1:{h.PORT}/index.html', wait_until='load')
    p.pg.wait_for_timeout(2400)
    for _ in range(2):
        r=p.find_text('건너뛰기', sel='button')
        if r: p.tap_xy(r['x'],r['y'],wait=600,label='skip-open')
    p.tap_sel('#btn-start', wait=2000, label='새로 시작')
    r=p.pg.evaluate("()=>{const b=[...document.querySelectorAll('.scbn')].find(e=>/1막/.test(e.innerText)); const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}")
    p.tap_xy(r['x'],r['y'],wait=2200,label='1막')
    p.tap_sel('.fx-card.reco', wait=2400, label='유비군')
    p.tap_text('이 세력으로 시작', sel='button', wait=2600, label='시작')
    r=p.find_text('난투 시작', sel='button')
    if r: p.tap_xy(r['x'],r['y'],wait=2600,label='난투')
    r=p.find_text('내 본성', sel='button'); p.tap_xy(r['x'],r['y'],wait=2400,label='본성')
    r=p.find_text('건너뛰기', sel='button')
    if r: p.tap_xy(r['x'],r['y'],wait=800,label='tut skip')
    p.tap_sel('.cmd.sortie', wait=1300, label='군사')
    p.tap_text('출진', sel='button,.row', wait=1600, label='출진')
    p.tap_sel('.pk-card', nth=1, wait=1800, label='강릉')
    for i in range(4):
        txt=p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal');return m?m.innerText.slice(0,140):null;}")
        print('modal:', (txt or 'NONE').replace('\n',' | ')[:140])
        for lab in ('출진','확인','다음','예'):
            r=p.find_text(lab, sel='#modal-root button')
            if r: p.tap_xy(r['x'],r['y'],wait=1800,label=lab); break
        else: break
    p.shot('a1_battle')
    st=F.bstate(p)
    print('battle:', st and (st['turn'], st['name'], sum(1 for u in st['allies'] if u['alive']), sum(1 for u in st['enemies'] if u['alive'])))
    if st:
        # 수동: 첫 아군 선택 후 옆 칸으로 이동, 적 인접 시 공격
        me=st['allies'][0]
        F.tap_tile(p, me['x'], me['y'], wait=600, label='select')
        print('sel:', (F.bstate(p) or {}).get('sel'))
        F.tap_tile(p, me['x'], me['y']-1, wait=900, label='move up')
        print('after move:', [(a['name'],a['x'],a['y']) for a in F.bstate(p)['allies']])
        p.shot('a1_battle_move')
        r=p.find_text('자동 결산', sel='button')
        if r:
            p.tap_xy(r['x'],r['y'],wait=900,label='자동 결산')
            for lab in ('결산','시작','확인'):
                rr=p.find_text(lab, sel='#modal-root button')
                if rr: p.tap_xy(rr['x'],rr['y'],wait=800,label='confirm'); break
            m=None
            for i in range(50):
                p.pg.wait_for_timeout(1000)
                m=p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal');return m?m.innerText.slice(0,200):null;}")
                if m and ('승리' in m or '패배' in m): break
            print('RESULT:', (m or '').replace('\n',' | ')[:250])
            p.shot('a1_result')
    p.report('act1-battle')
    br.close()
