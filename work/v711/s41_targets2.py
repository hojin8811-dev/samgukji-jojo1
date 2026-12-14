import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
def crop(p, name, x, y, w, h):
    pth = f'/workspace/work/playtest/v710-act1-deep-qa/shots/{name}.png'
    p.pg.screenshot(path=pth, clip={'x':x,'y':y,'width':w,'height':h})
    print('   crop', pth, flush=True)

with sync_playwright() as pw:
    br, ctx, p = g.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    p.tap_sel('#btn-capital', wait=2200, label='내 본성')
    # 도시 슬롯 상태
    d = p.pg.evaluate("""()=>{const raw=localStorage.getItem('samgukji-jojo-v4-save'); const st=JSON.parse(raw); const c=st.cities['yongan'];
      return {slots:(c.slots||[]).map(s=>s.key+':'+s.lv), gold:c.gold};}""")
    print('SLOTS', json.dumps(d, ensure_ascii=False), flush=True)
    # 초보 카드 텍스트
    t = p.pg.evaluate("""()=>{const e=document.getElementById('strat-tour'); return e? e.innerText : null;}""")
    print('TOUR CARD:', (t or '').replace('\n',' | ')[:500], flush=True)
    # 출진 화면 다시 열기
    p.tap_text('군사', wait=900, sel='.cmd', label='군사')
    g.tap_last(p,'출진', wait=1500)
    p.pg.wait_for_timeout(600)
    p.shot('41_targets')
    # 대상 카드 위치 / 여군사 그림 위치
    geo = p.pg.evaluate("""()=>{const cards=[...document.querySelectorAll('.pk-card, .sortie-card, .target-card')].map(e=>{const r=e.getBoundingClientRect(); return {cls:e.className, x:Math.round(r.left), y:Math.round(r.top), w:Math.round(r.width), h:Math.round(r.height), t:(e.innerText||'').replace(/\\n/g,' ').slice(0,40)};});
      const imgs=[...document.querySelectorAll('#screen-map img, #screen-city img, .strat-full, .strat-art')].map(e=>{const r=e.getBoundingClientRect(); return {cls:(e.className||'').toString().slice(0,30), id:e.id, x:Math.round(r.left), y:Math.round(r.top), w:Math.round(r.width), h:Math.round(r.height)};});
      const tour=document.getElementById('strat-tour'); const tr=tour?tour.getBoundingClientRect():null;
      return {cards, imgs, tour: tr?{x:Math.round(tr.left),y:Math.round(tr.top),w:Math.round(tr.width),h:Math.round(tr.height)}:null};}""")
    print('GEO', json.dumps(geo, ensure_ascii=False)[:1500], flush=True)
    crop(p,'41_targets_crop', 0, 620, 390, 224)
    p.report('targets2')
    g.save_state(ctx)
    br.close()
