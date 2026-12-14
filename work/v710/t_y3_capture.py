import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
PATH=[(9,14),(9,12),(9,10),(9,9),(9,7),(9,5),(9,3)]
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    F.start_admin(p); F.new_game(p); F.open_yubi(p)
    F.open_chapter_brief(p,3)
    r=p.find_text('출진', sel='#modal-root button'); p.tap_xy(r['x'],r['y'],wait=2600,label='출진')
    r=p.find_text('건너뛰기', sel='button')
    if r: p.tap_xy(r['x'],r['y'],wait=1600,label='skip-intro')
    p.tap_sel('#b-zoom-fit', wait=900, label='전체 보기')
    p.shot('y3_fit')
    for i in range(10):
        st=F.bstate(p)
        u=next((a for a in st['allies'] if a['name']=='유비'), None)
        print('# T',st['turn'],'유비',(u['x'],u['y'],u['hp']),'over',st['over'], flush=True)
        if st['over']: break
        if (u['x'],u['y'])==(9,3): break
        F.close_modals(p)
        # 목표로 한 칸씩
        tx,ty=9,3
        tap_tile_ok=False
        F.tap_tile(p,u['x'],u['y'],wait=400,label='select')
        for dx,dy in [(0,-2),(0,-1),(-1,0),(1,0),(0,-3),(-2,0),(2,0)]:
            nx,ny=u['x']+dx,u['y']+dy
            tiles=F.tiles_of(p)
            if tiles[ny][nx] not in F.WALK: continue
            F.close_modals(p)
            F.tap_tile(p,nx,ny,wait=800,label=f'move {nx},{ny}')
            st2=F.bstate(p); u2=next((a for a in st2['allies'] if a['name']=='유비'),None)
            if u2 and (u2['x'],u2['y'])==(nx,ny):
                tap_tile_ok=True; break
            if st2['over']: break
            F.tap_tile(p,u2['x'],u2['y'],wait=300,label='reselect')
        print('   moved?',tap_tile_ok, flush=True)
        st=F.bstate(p)
        if st['over']: break
        m=p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal');return m?m.innerText.slice(0,60):null;}")
        if m and '목표' in m:
            print('   GOAL CUTIN:', m.replace('\n',' | ')); p.shot('y3_goal_cutin'); break
        F.advance_turn(p)
        st=F.bstate(p)
        m=p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal');return m?m.innerText.slice(0,60):null;}")
        if m and '목표' in m:
            print('   GOAL CUTIN:', m.replace('\n',' | ')); p.shot('y3_goal_cutin'); break
    p.shot('y3_capture_end')
    p.report('y3capture')
    br.close()
