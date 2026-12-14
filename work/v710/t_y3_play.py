import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    F.start_admin(p); F.new_game(p); F.open_yubi(p)
    print('modal?', F.open_chapter_brief(p, 3))
    p.shot('y3_brief2')
    F.btns(p,'brief-modal',12)
    # 출진
    r=p.find_text('출진', sel='#modal-root button')
    print('deploy btn', r)
    if r: p.tap_xy(r['x'],r['y'],wait=2500,label='출진')
    p.shot('y3_after_deploy')
    F.btns(p,'after-deploy',20)
    print('battle state:', json.dumps(F.bstate(p), ensure_ascii=False)[:800])
    p.report('y3')
    br.close()
