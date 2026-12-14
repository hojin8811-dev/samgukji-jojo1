import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    F.start_admin(p); F.new_game(p); F.open_yubi(p)
    # 탭 스티키 확인 (3막 로비는 탭이 없다 → 동탁전)
    p.tap_sel('#yb-back', wait=1200, label='back')
    p.tap_sel('#btn-scenario-back', wait=1200, label='back2')
    p.report('after-back')
    br.close()
