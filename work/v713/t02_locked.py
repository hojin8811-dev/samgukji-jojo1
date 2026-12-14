#!/usr/bin/env python3
"""v7.13 ② — 잠긴 화 스포일러 가림 검증(일반 유저 모드).

BASE=local|live. 일반 모드(admin 없이)로 2막 엄백호전 대기실을 열어 화 목록 카드의
제목·기믹·줄거리·클리어 보물·등용 장수 노출 여부를 본다(1화 미클리어 상태).
"""
import os, sys, json
SHOT = os.environ.get('QA_SHOT', '/workspace/work/qa-v713/shots')
os.environ['QA_SHOT'] = SHOT
os.makedirs(SHOT, exist_ok=True)
sys.path.insert(0, '/workspace/work/qa-v712')
import h
h.SHOT = SHOT

BASE = os.environ.get('BASE', 'local')
PORT = 8802
V = os.environ.get('VQ', '282')
TAG = os.environ.get('TAG', 'locked_' + BASE)
if BASE == 'local':
    h.ROOT = '/workspace/work/jojo-v712'
    h.serve(port=PORT)
    URL = f'http://127.0.0.1:{PORT}/index.html?v={V}'
else:
    URL = f'https://hojin8811-dev.github.io/samgukji-jojo1/?v={V}'

from playwright.sync_api import sync_playwright

CARD = os.environ.get('CARD', 'sc-story-yan')   # 2막 엄백호전

CARDS = """()=>[...document.querySelectorAll('#screen-yan .sy-ch, .sy-ch')].map(e=>({
  ch: e.dataset.ch||null, cls: e.className,
  label: (e.querySelector('.sy-ch-label')||{}).innerText||'',
  title: (e.querySelector('.sy-ch-title')||{}).innerText||'',
  text: (e.innerText||'').replace(/\\n+/g,' | ').slice(0,200)
}))"""


with sync_playwright() as pw:
    br, ctx, p = h.new_page(pw)
    p.pg.goto(URL, wait_until='load')
    p.pg.wait_for_timeout(3000)
    for _ in range(3):
        r = p.find_text('건너뛰기', sel='button')
        if not r:
            break
        p.tap_xy(r['x'], r['y'], wait=650, label='skip-opening')
    print('URL', p.pg.url, flush=True)
    print('VER', p.pg.evaluate("()=>{const e=document.getElementById('title-ver');return e?e.innerText:null}"), flush=True)
    p.tap_sel('#btn-start', wait=2600, label='새로 시작')
    for _ in range(3):
        m = p.pg.evaluate("()=>{const a=[...document.querySelectorAll('#modal-root .modal')];const x=a[a.length-1];return x?x.innerText:''}")
        if m and '시작' in m:
            r = p.pg.evaluate("""()=>{const a=[...document.querySelectorAll('#modal-root .modal')];const m=a[a.length-1];
              const b=[...m.querySelectorAll('button')].filter(e=>(e.innerText||'').includes('시작'));
              const e=b[b.length-1]; if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
            if r:
                p.tap_xy(r['x'], r['y'], wait=2400, label='시작 확인')
        else:
            break
    card = p.pg.evaluate("""(id)=>{const e=document.getElementById(id); if(!e) return null; e.scrollIntoView({block:'center'});
      const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:e.innerText.slice(0,40)};}""", CARD)
    print('CARD', card, flush=True)
    p.tap_xy(card['x'], card['y'], wait=3200, label=CARD)
    p.pg.wait_for_timeout(1800)
    print('ACTIVE', p.pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(e=>e.id)"), flush=True)
    for _ in range(3):
        m = p.pg.evaluate("()=>{const a=[...document.querySelectorAll('#modal-root .modal')];const x=a[a.length-1];return x?x.innerText:''}")
        if not m:
            break
        r = p.pg.evaluate("""()=>{const a=[...document.querySelectorAll('#modal-root .modal')];const m=a[a.length-1];
          const b=[...m.querySelectorAll('button')].filter(e=>/닫기|확인|나중에/.test(e.innerText||''));
          const e=b[0]; if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
        if not r:
            break
        p.tap_xy(r['x'], r['y'], wait=900, label='modal close')
    # 화 목록 탭
    r = p.pg.evaluate("""()=>{const a=[...document.querySelectorAll('.sy-tabs button, .sy-tabs li, .sy-tabs a, .sy-tab')].filter(e=>/화\\s*목록/.test(e.innerText||''));
      const e=a[0]; if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    if r:
        p.tap_xy(r['x'], r['y'], wait=900, label='화 목록 탭')
    p.pg.wait_for_timeout(600)
    cards = p.pg.evaluate(CARDS)
    for c in cards:
        print('CARD>', json.dumps(c, ensure_ascii=False), flush=True)
    p.shot(TAG + '_list')
    p.pg.evaluate("()=>{const e=document.querySelector('.sy-ch'); if(e) e.scrollIntoView({block:'start'});}")
    p.pg.wait_for_timeout(400)
    p.shot(TAG + '_list2')
    # 스포일러 잔존 검사 — 잠긴 카드에 제목·기믹·보물·등용 문구가 있는지
    leak = p.pg.evaluate("""()=>{const bad=[]; document.querySelectorAll('.sy-ch').forEach(e=>{
        const cls=e.className||''; const t=e.innerText||'';
        if(!/seq-lock/.test(cls)) return;
        const hasRealTitle = !!e.querySelector('.sy-ch-title') && (e.querySelector('.sy-ch-title').innerText||'').trim()!=='???';
        if(hasRealTitle || /클리어 보물|등용|⚙/.test(t)) bad.push({cls:cls, t:t.replace(/\\n+/g,' | ').slice(0,160)});
      }); return bad;}""")
    print('LEAK', json.dumps(leak, ensure_ascii=False), flush=True)
    p.report(TAG)
    br.close()
