#!/usr/bin/env python3
"""v7.25 ② 출진 카드: 390×844에서 문구 잘림·열세 '가장 만만' 노출 측정 (순수 손클릭 흐름)."""
import json, os, sys, time
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h

URL_ADMIN = f'http://127.0.0.1:{h.PORT}/index.html?v=295&admin=1'
FACTION = os.environ.get('FACTION', '조조군')

def scout_first(p, targets=None):
    if targets is None:
        targets = tuple(os.environ.get('SCOUT', 'xiaopei,xuchang,puyang,huluguan').split(','))
    h.tap_sel(p, '.city-commands .cmd[data-grp="diplomacy"]', 1.2, '외교·계략')
    h.tap(p, '정찰', 1.5)
    time.sleep(0.8)
    for cand in targets:
        pt = p.evaluate("""(id)=>{const el=document.querySelector('.marker.pickable[data-id="'+id+'"] .m-hit'); if(!el) return null; const r=el.getBoundingClientRect();
          for (let y=r.top+1; y<r.bottom; y+=2) for (let x=r.left+1; x<r.right; x+=2) { const t=document.elementFromPoint(x,y); const m=t&&t.closest?t.closest('.marker'):null; if (m && m.dataset.id===id && m.classList.contains('pickable')) return {x:Math.round(x), y:Math.round(y)}; } return null; }""", cand)
        if pt:
            print('  tap marker', cand, pt, flush=True)
            p.mouse.click(pt['x'], pt['y']); time.sleep(1.0)
            break
    else:
        # 아무 pickable 마커나 (330 근처)
        pt = p.evaluate("""()=>{const els=[...document.querySelectorAll('.marker.pickable .m-hit')];
          for (const el of els) { const r=el.getBoundingClientRect(); for (let y=r.top+1; y<r.bottom; y+=2) for (let x=r.left+1; x<r.right; x+=2) {
            if (x<8||x>382||y<80||y>790) continue; const t=document.elementFromPoint(x,y); const m=t&&t.closest?t.closest('.marker'):null; if (m&&m.classList.contains('pickable')) return {x:Math.round(x), y:Math.round(y), id:m.dataset.id}; } } return null; }""")
        if pt:
            print('  tap any marker', pt, flush=True)
            p.mouse.click(pt['x'], pt['y']); time.sleep(1.0)
    n = p.evaluate("""()=>{const b=document.querySelector('.target-card[data-uid]'); if(!b) return null; b.scrollIntoView({block:'center'}); const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:b.innerText.slice(0,20)};}""")
    if n:
        p.mouse.click(n['x'], n['y']); time.sleep(1.2)
    for _ in range(4):
        if not h.modal(p)['text']: break
        h.close_modal(p); time.sleep(0.4)
    if not h.box(p, '.city-commands .cmd[data-grp="military"]'):
        r = h.find(p, '내 본성')
        if r: p.mouse.click(r[0]['x'], r[0]['y']); time.sleep(2.2)

def measure(p):
    return p.evaluate("""()=>[...document.querySelectorAll('#map-pick-bar .pk-list .pk-card')].map(c=>{
      const r=c.getBoundingClientRect();
      const kids=[...c.children].map(e=>{const kr=e.getBoundingClientRect(); const st=getComputedStyle(e);
        return {tag:e.tagName, cls:e.className, t:e.innerText, x:Math.round(kr.left), r:Math.round(kr.right), w:Math.round(kr.width), h:Math.round(kr.height),
          sw:e.scrollWidth, cw:e.clientWidth, sh:e.scrollHeight, ch:e.clientHeight, clipped: (e.scrollWidth>e.clientWidth+1 || e.scrollHeight>e.clientHeight+1),
          ws:st.whiteSpace, of:st.overflow};});
      return {id:c.dataset.id, reco:c.classList.contains('reco'), box:{l:Math.round(r.left), r:Math.round(r.right), w:Math.round(r.width), h:Math.round(r.height)},
        text:c.innerText.replace(/\\n/g,' | '), clipped:c.scrollWidth>c.clientWidth+1||c.scrollHeight>c.clientHeight+1,
        sw:c.scrollWidth, cw:c.clientWidth, sh:c.scrollHeight, ch:c.clientHeight, kids};})""")

def main():
    h.serve()
    with sync_playwright() as pw:
        br, p, errs, bad = h.new_page(pw, URL_ADMIN)
        h.enter_game(p, faction=FACTION)
        for _ in range(4):
            if h.box(p, '.city-commands .cmd[data-grp="military"]'): break
            mt = h.modal(p)['text']
            if '참전' in mt: h.tap(p, '참전 확정', 1.0)
            elif mt: h.close_modal(p)
            time.sleep(0.5)
        if not h.box(p, '.city-commands .cmd[data-grp="military"]'):
            h.open_city(p); time.sleep(0.8)
        scout_first(p, tuple(s for s in os.environ.get('SCOUT','xiaopei,xuchang,puyang,huluguan').split(',') if s))
        h.tap_sel(p, '.city-commands .cmd[data-grp="military"]', 1.2, '군사')
        h.tap_sel(p, '#modal-root .grp-row[data-k="sortie"]', 1.5, '출진')
        time.sleep(0.8)
        # maybe need second tap to enter sortie if scouting state? just print screen
        cards = measure(p)
        print('CARDS:', flush=True)
        for c in cards:
            print(' -', c['id'], 'reco', c['reco'], 'box', c['box'], 'clip', c['clipped'], 'sw/cw', c['sw'], c['cw'])
            print('   text:', c['text'])
            for k in c['kids']:
                if k['clipped'] or k['sw'] > k['cw'] + 1:
                    print('   KID CLIP', k)
        ov = h.overflow(p); print('overflow', ov, flush=True)
        # page-level horizontal overflow of cards beyond 390
        ext = p.evaluate("""()=>[...document.querySelectorAll('#map-pick-bar .pk-card')].map(c=>{const r=c.getBoundingClientRect(); return [c.dataset.id, Math.round(r.left), Math.round(r.right)];})""")
        print('cards x:', ext, flush=True)
        h.shot(p, f'card_{FACTION}')
        print('errs', errs[:3], 'bad', bad[:3])
        br.close()

if __name__ == '__main__':
    main()
