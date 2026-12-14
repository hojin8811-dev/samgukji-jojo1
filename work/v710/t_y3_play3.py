import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
GOAL=(9,3)
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    F.start_admin(p); F.new_game(p); F.open_yubi(p)
    F.open_chapter_brief(p,3)
    r=p.find_text('출진', sel='#modal-root button'); p.tap_xy(r['x'],r['y'],wait=2500,label='출진')
    r=p.find_text('건너뛰기', sel='button')
    if r: p.tap_xy(r['x'],r['y'],wait=1500,label='skip-intro')
    for turn in range(1,10):
        st=F.bstate(p)
        print('T',st['turn'],[(u['name'],u['x'],u['y'],u['hp']) for u in st['allies']], 'over',st['over'], flush=True)
        if st['over']: break
        for name in ('유비','관우','장비','간옹'):
            st=F.bstate(p)
            u=next((u for u in st['allies'] if u['name']==name and u['alive']), None)
            if not u or u['acted']: continue
            res=F.move_unit_toward(p,name,GOAL[0],GOAL[1])
            print('  ',name,res, flush=True)
            st=F.bstate(p)
            if st['over'] or st['turn']!=turn: break
        if F.bstate(p)['over']: break
        p.shot(f'y3_t{turn}')
        st=F.end_turn(p)
        print('  -> now turn',st['turn'],'over',st['over'],'phase',st['phase'], flush=True)
        if st['over']: break
    p.shot('y3_end2')
    print('MODAL:', p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal');return m?m.innerText.slice(0,300):null;}"))
    p.report('y3play3')
    br.close()
