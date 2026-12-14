import sys, json; sys.path.insert(0,'/workspace/work/qa12')
import h, flow as F
from playwright.sync_api import sync_playwright
h.serve()
with sync_playwright() as pw:
    br,ctx,p = h.new_page(pw)
    F.start_admin(p); F.new_game(p); F.open_yubi(p)
    F.open_chapter_era(p,'제4장',16)
    r=p.find_text('출진', sel='#modal-root button'); p.tap_xy(r['x'],r['y'],wait=2600,label='출진')
    r=p.find_text('건너뛰기', sel='button')
    if r: p.tap_xy(r['x'],r['y'],wait=1600,label='skip-intro')
    for i in range(6):
        st=F.bstate(p)
        print('# T',st['turn'],st['phase'],st['over'], flush=True)
        if st['over']: break
        st=F.advance_turn(p, max_tries=4)
        if st['turn']>=4: break
    p.pg.wait_for_timeout(1000)
    diag = p.pg.evaluate("""()=>{const d=SKBattle.debug;
      return {turn:d.battle.turn, phase:d.battle.phase, over:!!d.battle.over, busy:d.busy, anims:d.anims,
        dialogs: (SK.StoryYubi&&SK.StoryYubi.dialogue)?SK.StoryYubi.dialogue():null,
        modals:[...document.querySelectorAll('#modal-root .modal')].map(e=>e.className),
        overlays:[...document.querySelectorAll('.sy-lines,.sy-dlg,.battle-dialogue,[class*=dlg]')].filter(e=>{const r=e.getBoundingClientRect();return r.width>50&&r.height>50;}).map(e=>e.className.toString().slice(0,40)),
        endTurn: (()=>{const b=document.getElementById('btn-end-turn'); const r=b.getBoundingClientRect(); return {dis:b.disabled, aria:b.getAttribute('aria-disabled'), cls:b.className, x:Math.round(r.left+r.width/2), y:Math.round(r.top+r.height/2)};})(),
        hud: document.getElementById('battle-turn')?document.getElementById('battle-turn').innerText:null};}""")
    print(json.dumps(diag, ensure_ascii=False)[:900])
    p.shot('y16_stuck')
    br.close()
