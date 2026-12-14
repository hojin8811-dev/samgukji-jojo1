import sys, json
sys.path.insert(0,'/workspace')
import v701_harness as H
from playwright.sync_api import sync_playwright
H.serve()
with sync_playwright() as pw:
    br,ctx,pg=H.new_page(pw,'/workspace/samgukji_v663/preview/v709')
    pg.goto(f'http://127.0.0.1:{H.PORT}/index.html?admin=1',wait_until='load'); pg.wait_for_timeout(2400)
    if H.find_by_text(pg,'건너뛰기'): H.tap_text(pg,'건너뛰기',wait=800)
    H.tap_text(pg,'새로 시작',wait=1600,sel='button,.tt-main'); pg.wait_for_timeout(400)
    H.tap_sel(pg,'.scbn[data-sc]',wait=1600,label='1막'); pg.wait_for_timeout(900)
    # 동탁군 카드의 '동탁' 글자 위치를 직접 찾아 누른다 (카드 전체가 단추)
    b = pg.evaluate("""()=>{const cards=[...document.querySelectorAll('.fx-card')];
      for(const c of cards){ if(c.textContent.includes('동탁군')){ const r=c.getBoundingClientRect();
        return {x:r.left+r.width/2, y:r.top+r.height/2, t:c.textContent.replace(/\\s+/g,' ').slice(0,24)}; } }
      return null;}""")
    print('target', b, flush=True)
    if b:
        hit = pg.evaluate("""([x,y])=>{const el=document.elementFromPoint(x,y); return el? el.tagName+'.'+el.className+'|'+(el.closest('.fx-card')?'CARD':'') : null;}""", [b['x'], b['y']])
        print('hit', hit, flush=True)
        pg.mouse.click(b['x'], b['y'])
        for i in range(12):
            pg.wait_for_timeout(700)
            if pg.evaluate("()=>!!(window.SK&&SK.state)"): break
    print('screen', pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(x=>x.id)"), 'state', pg.evaluate("()=>!!(window.SK&&SK.state)"), flush=True)
    if pg.evaluate("()=>!!(window.SK&&SK.state)"):
        print('capital', pg.evaluate("()=>{const s=SK.state; return {cap:s.playerCapital, gold:(s.cities[s.playerCapital]||{}).gold, food:(s.cities[s.playerCapital]||{}).food, tre:(s.treasures||[]).length};}"), flush=True)
    H.shot(pg,'t10_state')
    br.close()
