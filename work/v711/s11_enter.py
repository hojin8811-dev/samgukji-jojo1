import sys, json, os
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h
from playwright.sync_api import sync_playwright

STATE_JS = """()=>{
  const raw = localStorage.getItem('samgukji-jojo-v4-save');
  if(!raw) return {save:null};
  const s = JSON.parse(raw);
  const st = s.state||s;
  const out = {ver: st.version, year: st.year, month: st.month, turn: st.turn,
    faction: st.faction && st.faction.id,
    gold: st.gold, food: st.food,
    cities: (st.cities||[]).filter(c=>c.owner===st.playerFaction||c.mine).map(c=>({id:c.id,name:c.name,owner:c.owner,troop:c.troop})),
    keys: Object.keys(st).slice(0,60)};
  out.pending = st.battleInProgress||null;
  return out;
}"""

h.serve()
print('PORT', h.PORT, flush=True)
with sync_playwright() as pw:
    br, ctx, p = h.new_page(pw)
    p.pg.goto(f'http://127.0.0.1:{h.PORT}/index.html?admin=1&v=279', wait_until='load')
    p.pg.wait_for_timeout(2400)
    for _ in range(3):
        r = p.find_text('건너뛰기', sel='button')
        if not r: break
        p.tap_xy(r['x'], r['y'], wait=700, label='skip')
    p.tap_sel('#btn-start', wait=2200, label='새로 시작')
    p.shot('11_scenario')
    # 난이도 보통 확인
    p.tap_sel('.scbn', wait=2000, label='1막 카드')
    p.shot('11_after_card')
    p.geom('after_card')
    txt = p.pg.evaluate("()=>{const m=document.querySelector('#modal-root .modal'); return m? m.innerText : document.body.innerText.slice(0,800);}")
    print('AFTER CARD:\n', txt[:1500], flush=True)
    btns = p.pg.evaluate("""()=>[...document.querySelectorAll('#modal-root button, .screen.active button')].filter(e=>{const r=e.getBoundingClientRect();return r.width>1&&r.height>1}).map(e=>({id:e.id, cls:(e.className||'').toString().slice(0,30), t:(e.innerText||'').trim().slice(0,40)}))""")
    print('BTNS', json.dumps(btns, ensure_ascii=False)[:2000], flush=True)
    p.report('enter')
    br.close() if False else None
