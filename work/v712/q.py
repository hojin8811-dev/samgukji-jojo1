import os, sys, json
os.environ['QA_ROOT'] = '/workspace/work/jojo-v712'
os.environ['QA_SHOT'] = '/workspace/work/qa-v712/shots'
sys.path.insert(0, '/workspace/work/qa-v712')
import h
from playwright.sync_api import sync_playwright

ST = '/workspace/work/qa-v712/state.json'
PORT = 8791
V = '281'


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
  return {turn: st.turn, year: st.year, month: st.month, faction: st.playerFaction,
    capital: st.playerCapital, lastCity: st.lastCity, gold: sum('gold'), food: sum('food'),
    cities: mine.map(k=>({id:k, t:C[k].troops, d:C[k].def})),
    heroes: (st.heroes||[]).length,
    treasures: st.treasures, strat: st.strategists,
    battle: st.battleInProgress||null, invasion: st.invasionQueue||[]};
}"""


def boot(pw, state=True, extra='', fresh=False, wait=2600):
    br, ctx, p = h.new_page(pw)
    if state and not fresh and os.path.exists(ST):
        ctx.close()
        ctx = br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                             is_mobile=True, has_touch=True,
                             user_agent='Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36',
                             locale='ko-KR', timezone_id='Asia/Seoul', storage_state=ST)
        p = h.Page(ctx.new_page())
    p.pg.goto(f'http://127.0.0.1:{PORT}/index.html?admin=1&v={V}{extra}', wait_until='load')
    p.pg.wait_for_timeout(wait)
    for _ in range(3):
        r = p.find_text('건너뛰기', sel='button')
        if not r:
            break
        p.tap_xy(r['x'], r['y'], wait=650, label='skip-opening')
    return br, ctx, p


def save_state(ctx):
    ctx.storage_state(path=ST)


def modals(p):
    return p.pg.evaluate("""()=>[...document.querySelectorAll('#modal-root .modal')].map(m=>({t:(m.querySelector('h3')||{}).innerText||'', txt:m.innerText.slice(0,500)}))""")


def modal_text(p):
    return p.pg.evaluate("""()=>{const a=[...document.querySelectorAll('#modal-root .modal')];const m=a[a.length-1];return m?m.innerText:''}""")


def tap_last(p, text, wait=900, exact=False, nth=0):
    p.pg.wait_for_timeout(250)
    cands = p.pg.evaluate("""()=>{const a=[...document.querySelectorAll('#modal-root .modal')];const m=a[a.length-1]; if(!m) return [];
      return [...m.querySelectorAll('button')].map(e=>{const r=e.getBoundingClientRect(); const s=getComputedStyle(e);
        return {t:(e.innerText||'').trim(), x:r.left+r.width/2, y:r.top+r.height/2, w:r.width, h:r.height, dis:!!e.disabled, vis:(s.display!=='none'&&s.visibility!=='hidden'&&r.width>1&&r.height>1)};});}""")
    pick = []
    for c in cands:
        if not c['vis']:
            continue
        if ((c['t'] == text) if exact else (text in c['t'])) and not c['dis']:
            pick.append(c)
    if not pick:
        print(f'   MISS last-modal {text} (cands={[c["t"][:14] for c in cands]})', flush=True)
        return None
    c = pick[min(nth, len(pick) - 1)]
    print(f'   [tap_last] {text} -> {c["t"][:22]} @({int(c["x"])},{int(c["y"])})', flush=True)
    return p.tap_xy(c['x'], c['y'], wait=wait, label=f'last:{text}')


def state(p):
    return p.pg.evaluate(SAVE_JS)


def dump(p, tag=''):
    print('STATE', tag, json.dumps(state(p), ensure_ascii=False)[:900], flush=True)


def close_all(p, n=4, wait=400):
    for _ in range(n):
        if not modals(p):
            return
        tap_last(p, '닫기', wait=wait)
        p.pg.wait_for_timeout(200)


def tour_state(p):
    return p.pg.evaluate("""()=>{
      const r = document.getElementById('strat-tour');
      if (!r) return {none:true};
      const c = r.querySelector('.stt-card');
      const cr = c ? c.getBoundingClientRect() : null;
      return {hidden: !!r.hidden, active: !!(SK.stratTour && SK.stratTour.isOpen && SK.stratTour.isOpen()),
        card: cr ? {x:Math.round(cr.left), y:Math.round(cr.top), w:Math.round(cr.width), h:Math.round(cr.height),
                    cls:c.className} : null, mini: r.classList.contains('mini')};
    }""")


def modal_buttons(p):
    return p.pg.evaluate("""()=>[...document.querySelectorAll('#modal-root .modal button')].filter(e=>{const r=e.getBoundingClientRect();return r.width>1&&r.height>1}).map(e=>({t:(e.innerText||'').trim().slice(0,40), cls:(e.className||'').toString().slice(0,30)}))""")
