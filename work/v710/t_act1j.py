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
    # 확인 창 → 출진
    for lap in range(3):
        r=p.find_text('출진', sel='#modal-root button')
        if r: p.tap_xy(r['x'],r['y'],wait=2500,label='출진 확정'); break
        r=p.find_text('확인', sel='#modal-root button')
        if r: p.tap_xy(r['x'],r['y'],wait=1800,label='확인')
    p.pg.wait_for_timeout(2500)
    st=F.bstate(p)
    print('battle?', st and (st['name'], st['turn']))
    p.shot('a1_battle2')
    if st:
        r=p.find_text('건너뛰기', sel='button')
        if r: p.tap_xy(r['x'],r['y'],wait=1500,label='skip-intro')
        st=F.bstate(p)
        me=[a for a in st['allies'] if a['alive']][0]
        foes=[e for e in st['enemies'] if e['alive']]
        print('me',(me['name'],me['x'],me['y']),'foes',[(e['name'],e['x'],e['y']) for e in foes][:3])
        F.tap_tile(p, me['x'], me['y'], wait=700, label='select')
        # 가장 가까운 적 쪽으로 이동
        f=min(foes, key=lambda e: abs(e['x']-me['x'])+abs(e['y']-me['y']))
        F.tap_tile(p, f['x'], f['y'], wait=1200, label='적 쪽으로')
        st2=F.bstate(p)
        u2=[a for a in st2['allies'] if a['name']==me['name']][0]
        print('after tap', (u2['x'],u2['y']), 'sel', st2['sel'])
        p.shot('a1_battle_move2')
        r=p.find_text('자동 결산', sel='button')
        if r:
            p.tap_xy(r['x'],r['y'],wait=900,label='자동 결산')
            for lab in ('결산','시작','확인'):
                rr=p.find_text(lab, sel='#modal-root button')
                if rr: p.tap_xy(rr['x'],rr['y'],wait=800,label='conf'); break
            m=None
            for i in range(60):
                p.pg.wait_for_timeout(1000)
                m=p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal');return m?m.innerText.slice(0,220):null;}")
                if m and ('승리' in m or '패배' in m): break
            print('RESULT:', (m or '').replace('\n',' | ')[:260])
            p.shot('a1_result2')
    p.report('act1-battle2')
    br.close()
