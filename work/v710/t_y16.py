import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    F.start_admin(p); F.new_game(p); F.open_yubi(p)
    print('brief modal?', F.open_chapter_era(p,'제4장',16))
    p.shot('y16_brief')
    print('brief txt:', (p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal');return m?m.innerText.slice(0,160):null;}") or '').replace('\n',' | '))
    r=p.find_text('출진', sel='#modal-root button'); p.tap_xy(r['x'],r['y'],wait=2600,label='출진')
    r=p.find_text('건너뛰기', sel='button')
    if r: p.tap_xy(r['x'],r['y'],wait=1600,label='skip-intro')
    p.shot('y16_start')
    st=F.bstate(p); print('START turn',st['turn'],'limit',st['limit'],'obj',st['objective'],'alive',sum(1 for u in st['allies'] if u['alive']))
    for i in range(12):
        st=F.bstate(p)
        if st['over']: print('over at', st['turn']); break
        p.shot(f'y16_t{st["turn"]}')
        st=end=F.end_turn(p)
        print('# end -> turn', st['turn'], 'over', st['over'], 'phase', st['phase'],
              'modal', p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal');return m?m.innerText.slice(0,40):null;}"), flush=True)
        m=p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal');return m?m.innerText.slice(0,200):null;}")
        if m and ('턴' in m or '달성' in m or '승리' in m): print('  MODAL:', m.replace('\n',' | '))
    p.shot('y16_end')
    print('HUD:', p.pg.evaluate("()=>{const e=document.getElementById('battle-turn'); return e?e.innerText:null;}"))
    p.report('y16')
    br.close()
