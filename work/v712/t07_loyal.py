import sys, json
sys.path.insert(0, '/workspace/work/qa-v712')
import q, h
from playwright.sync_api import sync_playwright

q.ensure_serve()

FIXTURE = """(loyal)=>{
  const key='samgukji-jojo-v4-save';
  const raw=JSON.parse(localStorage.getItem(key));
  const st=raw.state||raw;
  const h=st.heroes.find(x=>x.name==='제갈량');
  h.loyal=loyal; delete h.treGift; h.equip={};
  const used=Object.values(st.heroes.reduce((a,x)=>Object.assign(a,x.equip||{}),{})).map(Number);
  const wp=Object.values(SK.TREASURE_BY_ID).filter(t=>t&&SK.treasureSlot(t)==='weapon'&&!used.includes(Number(t.id))).slice(0,2);
  st.treasures=[Number(wp[0].id), Number(wp[1].id)];
  localStorage.setItem(key, JSON.stringify(raw));
  return {loyal, bag: st.treasures, names: wp.map(t=>t.id+':'+t.name)};
}"""

LOY = """()=>{
  const raw=JSON.parse(localStorage.getItem('samgukji-jojo-v4-save'));
  const st=raw.state||raw;
  const h=st.heroes.find(x=>x.name==='제갈량');
  return {loyal:h.loyal, equip:h.equip, treGift:h.treGift, bag:(st.treasures||[]).slice()};
}"""

TOAST = """()=>{
  const m=[...document.querySelectorAll('#modal-root .modal')].pop();
  const it=m?m.querySelector('.inline-toast'):null;
  const f=document.getElementById('toast');
  return it? it.innerText : (f && !f.hidden ? f.innerText : '');
}"""


def dismiss(p):
    t = q.modal_text(p)
    if not t:
        return False
    for lab in ('넘긴다', '계속', '확인', '닫기', '나중에', '지도로', '취소', '거절'):
        if lab in t:
            q.tap_last(p, lab, 800); return True
    return False


def tap_in_modal(p, js_find, label=''):
    r = p.pg.evaluate(js_find)
    if not r:
        print(f'   MISS {label}', flush=True); return None
    return p.tap_xy(r['x'], r['y'], wait=1200, label=label)


def gift_once(p, want=None, tag=''):
    # 포상 목록에서 제갈량 줄의 [보물] 단추
    ok = tap_in_modal(p, """()=>{
      const m=[...document.querySelectorAll('#modal-root .modal')].pop(); if(!m) return null;
      const rows=[...m.querySelectorAll('div,li')].filter(e=>/제갈량/.test(e.innerText||'') && e.querySelectorAll('button').length && e.querySelectorAll('button').length<4);
      const row=rows[rows.length-1]; if(!row) return null;
      const b=[...row.querySelectorAll('button')].find(e=>/보물/.test(e.innerText||''));
      if(!b) return null; b.scrollIntoView({block:'center'}); const r=b.getBoundingClientRect();
      return {x:r.left+r.width/2,y:r.top+r.height/2,t:b.innerText};}""", '제갈량 보물 단추')
    if not ok:
        return None
    cards = p.pg.evaluate("""()=>[...document.querySelectorAll('#modal-root .target-card')].map(e=>{const r=e.getBoundingClientRect();
      return {t:e.innerText.split('\\n')[0], x:r.left+r.width/2, y:r.top+r.height/2};})""")
    print('   보관함 카드:', [c['t'] for c in cards], flush=True)
    if not cards:
        return None
    c = cards[0]
    if want:
        hit = [x for x in cards if want in x['t']]
        if not hit:
            print('   MISS 보물', want, flush=True); return None
        c = hit[0]
    p.tap_xy(c['x'], c['y'], wait=1300, label=f'보물 {c["t"]}')
    st = p.pg.evaluate(LOY)
    tx = p.pg.evaluate(TOAST)
    print('   [%s] 충성=%s equip=%s treGift=%s | 알림: %s' % (tag, st['loyal'], st['equip'], st['treGift'], tx), flush=True)
    return st


with sync_playwright() as pw:
    br, ctx, p = q.boot(pw, state=True)
    LOY0 = int(sys.argv[1]) if len(sys.argv)>1 else 70
    fx = p.pg.evaluate(FIXTURE, LOY0)
    print('FIXTURE', json.dumps(fx, ensure_ascii=False), flush=True)
    p.pg.reload(wait_until='load')
    p.pg.wait_for_timeout(2600)
    for _ in range(3):
        r = p.find_text('건너뛰기', sel='button')
        if not r:
            break
        p.tap_xy(r['x'], r['y'], wait=650, label='skip')
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    for _ in range(8):
        if not dismiss(p):
            break
    p.tap_sel('#btn-capital', wait=2200, label='내 본성')
    for _ in range(3):
        if not dismiss(p):
            break
    FIRST = fx['names'][0].split(':')[1]
    print('FIRST', FIRST, flush=True)
    print('LOY start', json.dumps(p.pg.evaluate(LOY), ensure_ascii=False), flush=True)

    pin = p.pg.evaluate("""()=>{const a=[...document.querySelectorAll('#scene-hotspots .hs-pin, #scene-hotspots .hotspot')].filter(e=>/관아/.test(e.innerText));
      const e=a[0]; if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    p.tap_xy(pin['x'], pin['y'], wait=1200, label='관아 핀')
    tap_in_modal(p, """()=>{const m=[...document.querySelectorAll('#modal-root .modal')].pop();
      const b=[...m.querySelectorAll('button')].find(e=>/포상/.test(e.innerText||''));
      if(!b) return null; b.scrollIntoView({block:'center'}); const r=b.getBoundingClientRect();
      return {x:r.left+r.width/2,y:r.top+r.height/2};}""", '포상 단추')
    print('REWARD OPEN:', q.modal_text(p)[:80].replace('\n', ' | '), flush=True)

    gift_once(p, None, 'A 첫 포상')
    p.shot('10_gift_A_%d' % LOY0)
    gift_once(p, None, 'B 다른 보물로 교체')
    p.shot('11_gift_B_%d' % LOY0)
    p.pg.wait_for_timeout(800)
    gift_once(p, FIRST[0], 'A 다시 (차단 기대)')
    p.shot('12_gift_A_again_%d' % LOY0)
    p.report('loyal70')
    q.save_state(ctx)
    br.close()
