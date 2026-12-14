import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    F.start_admin(p); F.new_game(p)
    # 3화 전장 → 목표 칸 표시 확인
    F.open_yubi(p)
    F.open_chapter_brief(p,3)
    r=p.find_text('출진', sel='#modal-root button'); p.tap_xy(r['x'],r['y'],wait=2600,label='출진')
    r=p.find_text('건너뛰기', sel='button')
    if r: p.tap_xy(r['x'],r['y'],wait=1600,label='skip-intro')
    p.pg.wait_for_timeout(800)
    p.shot('verify_y3_goal')
    print('state', json.dumps(F.bstate(p), ensure_ascii=False)[:200])
    p.report('verify-goal')
    br.close()
