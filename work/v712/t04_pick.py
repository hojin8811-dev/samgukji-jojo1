import sys, json
sys.path.insert(0, '/workspace/work/qa-v712')
import q, h
from playwright.sync_api import sync_playwright

q.ensure_serve()


def dismiss(p):
    t = q.modal_text(p)
    if not t:
        return False
    for lab in ('넘긴다', '계속', '확인', '닫기', '나중에', '지도로', '취소', '거절'):
        if lab in t:
            q.tap_last(p, lab, 800); return True
    return False


PICK_JS = """()=>{
  const pb=document.getElementById('map-pick-bar');
  const r=pb?pb.getBoundingClientRect():null;
  const cards=[...document.querySelectorAll('#map-pick-bar .target-card, #map-pick-bar .pk-item, .pk-list *')].slice(0,3).map(e=>{const b=e.getBoundingClientRect();return {t:(e.innerText||'').slice(0,14), r:Math.round(b.right), b:Math.round(b.bottom)};});
  const tr=document.getElementById('strat-tour');
  const c=tr?tr.querySelector('.stt-card'):null;
  return {bar: r? {x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height),hidden:pb.hidden}:null,
    screen:[...document.querySelectorAll('.screen.active')].map(e=>e.id),
    tour: tr? {hidden:tr.hidden, mini:tr.classList.contains('mini'), card: c? (()=>{const b=c.getBoundingClientRect();return {y:Math.round(b.top),h:Math.round(b.height)}})():null}: {none:true},
    cards: cards, body: document.body.innerText.slice(0,0)};
}"""

with sync_playwright() as pw:
    br, ctx, p = q.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    for _ in range(8):
        if not dismiss(p):
            break
    p.tap_sel('#btn-capital', wait=2200, label='내 본성')
    for _ in range(3):
        if not dismiss(p):
            break

    # ── (3a) 토스트 → 창 안쪽 띠 이동: 연속 건설
    p.tap_text('시설', wait=900, sel='#city-tabs .ct-tab', label='시설 탭')
    r = p.pg.evaluate("""()=>{const a=[...document.querySelectorAll('button')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>1&&/공터/.test(e.innerText)&&r.top>60&&r.bottom<844;}); if(!a.length) return null; const r=a[0].getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    p.tap_xy(r['x'], r['y'], wait=1100, label='공터')
    skip = p.pg.evaluate("""()=>{const e=document.getElementById('br-skip'); if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2, checked:e.checked};}""")
    print('SKIP', skip, flush=True)
    if skip and not skip['checked']:
        p.tap_xy(skip['x'], skip['y'], wait=400, label='연속 건설 ON')
    row = p.pg.evaluate("""()=>{const e=document.querySelector('#modal-root .build-row.rec')||document.querySelector('#modal-root .build-row'); const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:e.innerText.slice(0,12)};}""")
    g0 = q.state(p)['gold']
    p.tap_xy(row['x'], row['y'], wait=1500, label='바로 짓기')
    print('after build gold', g0, '->', q.state(p)['gold'], flush=True)
    print('MODALS', [m['t'][:18] for m in q.modals(p)], flush=True)
    info = p.pg.evaluate("""()=>{
      const fl=document.getElementById('toast');
      const m=[...document.querySelectorAll('#modal-root .modal')].pop();
      const it=m?m.querySelector('.inline-toast'):null;
      const r=it?it.getBoundingClientRect():null;
      const mr=m?m.querySelector('.modal-body').getBoundingClientRect():null;
      return {float:{hidden:fl.hidden, show:fl.classList.contains('show'), txt:(fl.textContent||'').slice(0,40)},
              inline: it? {txt:it.innerText, y:Math.round(r.top), h:Math.round(r.height), bodyTop:Math.round(mr.top)}:null,
              modalTitle: m? (m.querySelector('h3')||{}).innerText : null};}""")
    print('TOASTMOVE', json.dumps(info, ensure_ascii=False), flush=True)
    p.shot('06_build_toast_inline')
    q.close_all(p, 3)

    # ── (4) 초보 안내 카드 vs 출진 목표 고르기
    back = p.pg.evaluate("""()=>{const b=document.querySelector('#btn-city-back, .city-top .back, .city-top button'); if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:b.innerText.slice(0,10)};}""")
    print('BACK', back, flush=True)
    if back:
        p.tap_xy(back['x'], back['y'], wait=1800, label='지도로')
    p.shot('07_map')
    print('tour map', json.dumps(q.tour_state(p), ensure_ascii=False), flush=True)
    p.tap_sel('#btn-capital', wait=2000, label='내 본성')
    for _ in range(3):
        if not dismiss(p):
            break
    p.tap_text('군사', wait=1000, sel='.cmd', label='군사')
    print('MIL', q.modal_text(p)[:120].replace('\n', ' | '), flush=True)
    q.tap_last(p, '출진', wait=1800)
    p.pg.wait_for_timeout(1200)
    print('PICK', json.dumps(p.pg.evaluate(PICK_JS), ensure_ascii=False), flush=True)
    p.shot('08_pick_bar')
    p.report('pick')
    q.save_state(ctx)
    br.close()
