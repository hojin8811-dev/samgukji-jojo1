import sys, json
sys.path.insert(0, '/workspace/work/qa-v712')
import q, h
from playwright.sync_api import sync_playwright

q.ensure_serve()
CH = sys.argv[1] if len(sys.argv) > 1 else 'gongsun_02'


def btns(p):
    return p.pg.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal')]; const m=ms[ms.length-1]; if(!m) return [];
      return [...m.querySelectorAll('button')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>1&&r.height>1;})
        .map(e=>{const r=e.getBoundingClientRect(); return {t:(e.innerText||'').trim().slice(0,26), x:Math.round(r.left+r.width/2), y:Math.round(r.top+r.height/2)};});}""")


def tap_btn(p, text, wait=1300):
    for b in btns(p):
        if text in b['t']:
            return p.tap_xy(b['x'], b['y'], wait=wait, label=text)
    print('   MISS', text, [b['t'] for b in btns(p)], flush=True)
    return None


def dialogues(p, n=30):
    for _ in range(n):
        b = btns(p)
        if not b:
            return
        go = [x for x in b if x['t'] in ('다음 ▸', '계속 ▸')]
        if not go:
            return
        p.tap_xy(go[0]['x'], go[0]['y'], wait=520, label='대사')


with sync_playwright() as pw:
    br, ctx, p = q.boot(pw, state=True)
    cards = p.pg.evaluate("""()=>[...document.querySelectorAll('.scbn.story')].map(e=>e.innerText.replace(/\\n/g,' ').slice(0,50))""") if False else None
    p.tap_sel('#btn-start', wait=2200, label='시나리오 목록')
    p.pg.wait_for_timeout(1000)
    print('CARDS', json.dumps(p.pg.evaluate("""()=>[...document.querySelectorAll('.scbn.story')].map(e=>e.innerText.replace(/\\n/g,' ').slice(0,46))"""), ensure_ascii=False), flush=True)
    card = p.pg.evaluate("""()=>{const e=document.getElementById('sc-story-gongsun'); e.scrollIntoView({block:'center'});
      const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    p.tap_xy(card['x'], card['y'], wait=2800, label='5막')
    p.pg.wait_for_timeout(1500)
    ch = p.pg.evaluate("""(id)=>{const e=document.querySelector('[data-ch="'+id+'"]'); if(!e) return null; e.scrollIntoView({block:'center'});
      const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""", CH)
    print('ch', ch, flush=True)
    p.tap_xy(ch['x'], ch['y'], wait=1500, label=CH)
    for _ in range(8):
        p.pg.wait_for_timeout(500)
        if q.modals(p):
            break
        p.pg.mouse.click(195, 790); p.pg.wait_for_timeout(500)
    print('BRIEF', q.modal_text(p)[:120].replace('\n', ' | '), flush=True)
    tap_btn(p, '출진', 2800)
    p.pg.wait_for_timeout(1400)
    for _ in range(4):
        s = p.find_text('건너뛰기', sel='button')
        if not s:
            break
        p.tap_xy(s['x'], s['y'], wait=750, label='건너뛰기')
    p.pg.wait_for_timeout(1200)
    dialogues(p)
    asb = p.pg.evaluate("""()=>{const b=[...document.querySelectorAll('button')].find(e=>/자동 결산/.test(e.innerText)&&e.getBoundingClientRect().width>1); if(!b) return null;
      const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    p.tap_xy(asb['x'], asb['y'], wait=3000, label='자동 결산')
    p.pg.wait_for_timeout(2000)
    if '자동 결산' in q.modal_text(p):
        tap_btn(p, '자동 결산', 4000)
    for _ in range(12):
        p.pg.wait_for_timeout(2000)
        dialogues(p, 12)
        t = q.modal_text(p)
        if t and ('승리' in t or '패배' in t):
            break
    print('RESULT:', q.modal_text(p)[:200].replace('\n', ' | '), flush=True)
    tap_btn(p, '결산', 3000)
    p.pg.wait_for_timeout(2200)
    print('SETTLE:', q.modal_text(p)[:600].replace('\n', ' | '), flush=True)
    print('BTNS', [b['t'] for b in btns(p)], flush=True)
    probe = p.pg.evaluate("""()=>{const m=[...document.querySelectorAll('#modal-root .modal')].pop(); if(!m) return null;
      const R=e=>{if(!e) return null; const r=e.getBoundingClientRect(); return {y:Math.round(r.top),b:Math.round(r.bottom),h:Math.round(r.height)};};
      const h=m.querySelector('.modal-scroll-hint'); const fl=document.getElementById('toast'); const it=m.querySelector('.inline-toast');
      return {hint:R(h), hintTxt:h?h.innerText:null, hintOff:h?h.classList.contains('off'):null,
        float: fl&&!fl.hidden? fl.innerText.slice(0,50):null, inline: it?it.innerText.slice(0,60):null, body:R(m.querySelector('.modal-body'))};}""")
    print('PROBE', json.dumps(probe, ensure_ascii=False), flush=True)
    p.shot('46_gs_settle')
    p.report('gs-settle2')
    q.save_state(ctx)
    br.close()
