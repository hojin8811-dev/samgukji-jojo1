import sys, os, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h
from playwright.sync_api import sync_playwright

ST = '/workspace/work/playtest/v710-act1-deep-qa/state.json'
PORT = 8781

def ensure_serve():
    h.serve(port=PORT)
    return PORT

SAVE_JS = """()=>{
  const raw = localStorage.getItem('samgukji-jojo-v4-save');
  if(!raw) return {save:null};
  const s = JSON.parse(raw); const st = s.state||s;
  const C = st.cities||{};
  const mine = Object.keys(C).filter(k=>String(C[k].owner)===String(st.playerFaction));
  const sum = f => mine.reduce((a,k)=>a+(Number(C[k][f])||0),0);
  return {turn: st.turn, year: st.year, month: st.month, era: st.eraYear,
    faction: st.playerFaction, capital: st.playerCapital, lastCity: st.lastCity,
    gold: sum('gold'), food: sum('food'), cities: mine.map(k=>({id:k, t:C[k].troops, d:C[k].def, gens:(C[k].genIds||[]).length})),
    heroes: (st.heroes||[]).length,
    treasures: st.treasures,
    marches: (st.marches||[]).map(m=>({to:m.targetId, arrive:m.arrive||m.eta, kind:m.kind, troop:m.troops})),
    pendingMarch: st.pendingMarch||null,
    battle: st.battleInProgress||null,
    affinity: st.affinity, corps: st.corps,
    invasion: st.invasionQueue||[]};
}"""

def boot(pw, state=True, url_extra=''):
    br, ctx, p = h.new_page(pw)
    if state and os.path.exists(ST):
        ctx2 = br.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, is_mobile=True, has_touch=True,
            user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36',
            locale='ko-KR', timezone_id='Asia/Seoul', storage_state=ST)
        p = h.Page(ctx2.new_page()); ctx = ctx2
    p.pg.goto(f'http://127.0.0.1:{PORT}/index.html?admin=1&v=279{url_extra}', wait_until='load')
    p.pg.wait_for_timeout(2600)
    for _ in range(3):
        r = p.find_text('건너뛰기', sel='button')
        if not r: break
        p.tap_xy(r['x'], r['y'], wait=650, label='skip-opening')
    return br, ctx, p

def save_state(ctx):
    ctx.storage_state(path=ST)

def modals(p):
    return p.pg.evaluate("""()=>[...document.querySelectorAll('#modal-root .modal')].map(m=>({t:(m.querySelector('.modal-title,.m-title,h3,b')||{}).innerText||'', txt:m.innerText.slice(0,700)}))""")

def modal_text(p):
    return p.pg.evaluate("""()=>{const a=[...document.querySelectorAll('#modal-root .modal')];const m=a[a.length-1];return m?m.innerText:''}""")

def tap_last(p, text, wait=900, exact=False, nth=0):
    """마지막(맨 위) 모달의 버튼 중 text 를 담은 것을 눌러라 — 후보를 모두 받아 파이썬에서 고른다."""
    p.pg.wait_for_timeout(300)
    cands = p.pg.evaluate("""()=>{const a=[...document.querySelectorAll('#modal-root .modal')];const m=a[a.length-1]; if(!m) return [];
      return [...m.querySelectorAll('button')].map(e=>{const r=e.getBoundingClientRect(); const s=getComputedStyle(e);
        return {t:(e.innerText||'').trim(), x:r.left+r.width/2, y:r.top+r.height/2, w:r.width, h:r.height, dis:!!e.disabled, vis:(s.display!=='none'&&s.visibility!=='hidden'&&r.width>1&&r.height>1)};});}""")
    pick=[]
    for c in cands:
        if not c['vis']: continue
        ok = (c['t']==text) if exact else (text in c['t'])
        if ok: pick.append(c)
    if not pick:
        print(f'   MISS last-modal text {text} (cands={[c["t"][:12] for c in cands]})', flush=True); return None
    c=pick[min(nth,len(pick)-1)]
    print(f'   [tap_last] {text} -> {c["t"][:20]} @({int(c["x"])},{int(c["y"])})', flush=True)
    return p.tap_xy(c['x'], c['y'], wait=wait, label=f'last:{text}')

def modal_buttons(p):
    return p.pg.evaluate("""()=>[...document.querySelectorAll('#modal-root .modal button')].filter(e=>{const r=e.getBoundingClientRect();return r.width>1&&r.height>1}).map(e=>({t:(e.innerText||'').trim().slice(0,40), cls:(e.className||'').toString().slice(0,30)}))""")

def state(p):
    return p.pg.evaluate(SAVE_JS)

def dump(p, tag=''):
    print('STATE', tag, json.dumps(state(p), ensure_ascii=False)[:1200], flush=True)
