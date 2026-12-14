import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    F.start_admin(p); F.new_game(p); F.open_yubi(p)
    F.open_chapter(p, 3)
    p.pg.wait_for_timeout(900)
    F.btns(p,'briefing'); p.shot('y3_brief')
    p.report('brief')
    br.close()
