import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
GOAL=(9,3)
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    F.start_admin(p); F.new_game(p); F.open_yubi(p)
    F.open_chapter_brief(p,3)
    r=p.find_text('출진', sel='#modal-root button')
    p.tap_xy(r['x'],r['y'],wait=2500,label='출진')
    # 개전 연출 건너뛰기
    r=p.find_text('건너뛰기', sel='button')
    if r: p.tap_xy(r['x'],r['y'],wait=1500,label='skip-intro')
    p.shot('y3_battle_start')
    for turn in range(1,8):
        st=F.bstate(p)
        print('T',st['turn'],'allies',[(u['name'],u['x'],u['y']) for u in st['allies']], flush=True)
        for name in ('유비','관우','장비','간옹'):
            u=next((u for u in st['allies'] if u['name']==name and u['alive']), None)
            if not u or u['acted']: continue
            res=F.move_unit_toward(p,name,GOAL[0],GOAL[1])
            print('  move',name,res, flush=True)
            st=F.bstate(p)
            if st['over']: break
        if st['over']: break
        p.shot(f'y3_t{turn}')
        p.tap_sel('#btn-end-turn', wait=2200, label='턴 종료')
        st=F.bstate(p)
        print('  -> turn', st['turn'], 'over', st['over'], flush=True)
        if st['over']: break
    p.shot('y3_end')
    F.btns(p,'after-battle',10)
    print('final', json.dumps(F.bstate(p) or {}, ensure_ascii=False)[:400])
    p.report('y3play')
    br.close()
