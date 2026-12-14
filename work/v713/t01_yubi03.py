#!/usr/bin/env python3
"""v7.13 — 유비전 3화 「광종성의 불똥」 기본 작전(부교 정면 돌격) [자동 결산] 검증.

BASE 환경변수로 로컬(http://127.0.0.1:PORT) 또는 라이브(https://hojin8811-dev.github.io/samgukji-jojo1)
를 고른다. 390×844 세로 · 손터치(좌표 mouse.click)로만 진행한다.
"""
import os, sys, json
SHOT = os.environ.get('QA_SHOT', '/workspace/work/qa-v713/shots')
os.environ['QA_SHOT'] = SHOT
os.makedirs(SHOT, exist_ok=True)
sys.path.insert(0, '/workspace/work/qa-v712')
import h
h.SHOT = SHOT

BASE = os.environ.get('BASE', 'local')
PORT = 8801
V = os.environ.get('VQ', '282')
if BASE == 'local':
    h.ROOT = '/workspace/work/jojo-v712'
    h.serve(port=PORT)
    URL = f'http://127.0.0.1:{PORT}/index.html?admin=1&v={V}'
else:
    URL = f'https://hojin8811-dev.github.io/samgukji-jojo1/?admin=1&v={V}'

TAG = os.environ.get('TAG', 'yubi03_' + BASE)

from playwright.sync_api import sync_playwright


def btns(p):
    return p.pg.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal')]; const m=ms[ms.length-1]; if(!m) return [];
      return [...m.querySelectorAll('button')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>1&&r.height>1;})
        .map(e=>{const r=e.getBoundingClientRect(); return {t:(e.innerText||'').trim().slice(0,30), x:Math.round(r.left+r.width/2), y:Math.round(r.top+r.height/2)};});}""")


def tap_btn(p, text, wait=1400):
    for b in btns(p):
        if text in b['t']:
            return p.tap_xy(b['x'], b['y'], wait=wait, label=text)
    print('   MISS', text, [b['t'] for b in btns(p)], flush=True)
    return None


def modal(p):
    return p.pg.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal')]; const m=ms[ms.length-1]; return m? m.innerText : ''}""")


BINFO = """()=>{const t=id=>{const e=document.getElementById(id);return e?e.innerText:null};
  const d=window.SKBattle&&SKBattle.debug; const B=d&&d.battle;
  return {name:t('battle-name'), turn:t('battle-turn'), phase:t('battle-phase'), ally:t('count-ally'), enemy:t('count-enemy'),
    obj:t('battle-objective'), kind:t('battle-kind'), limit: B?B.turnLimit:null, turnNo: B?B.turn:null,
    goal: B&&B.story?(B.story.stage||{}).goal:null, plan: B&&B.story?B.story.plan:null,
    objs: B? (B.objs||[]).map(o=>o.kind+'@'+o.x+','+o.y+(o.done?'(done)':'')) : null,
    units: B? B.units.filter(u=>u.alive).map(u=>u.side+':'+u.name+'('+u.lv+') '+u.hp+'/'+u.maxHp+' @'+u.x+','+u.y) : null};}"""


with sync_playwright() as pw:
    br, ctx, p = h.new_page(pw)
    ctx.clear_cookies()
    p.pg.goto(URL, wait_until='load')
    p.pg.wait_for_timeout(2800)
    for _ in range(3):
        r = p.find_text('건너뛰기', sel='button')
        if not r:
            break
        p.tap_xy(r['x'], r['y'], wait=650, label='skip-opening')
    print('URL', p.pg.url, flush=True)
    print('VER', p.pg.evaluate("()=>{const e=document.getElementById('title-ver');return e?e.innerText:null}"), flush=True)
    p.tap_sel('#btn-start', wait=2600, label='새로 시작')
    # 새로 시작 확인 창이 있으면 통과
    for _ in range(3):
        m = modal(p)
        if m and ('새로' in m or '시작' in m):
            tap_btn(p, '시작', 2400)
        else:
            break
    card = p.pg.evaluate("""()=>{const e=document.getElementById('sc-story-yubi'); if(!e) return null; e.scrollIntoView({block:'center'});
      const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:e.innerText.slice(0,40)};}""")
    print('CARD', card, flush=True)
    if not card:
        p.shot(TAG + '_nocard'); p.report(TAG); br.close(); sys.exit()
    p.tap_xy(card['x'], card['y'], wait=3000, label='3막 카드')
    p.pg.wait_for_timeout(1600)
    print('LOBBY', modal(p)[:160].replace('\n', ' | '), flush=True)
    print('ACTIVE', p.pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(e=>e.id)"), flush=True)
    p.shot(TAG + '_lobby')
    for _ in range(3):
        m = modal(p)
        if not m:
            break
        tap_btn(p, '닫기', 800) or tap_btn(p, '확인', 800)
    # 화 목록에서 3화
    ch = p.pg.evaluate("""()=>{const e=document.querySelector('.sy-ch-go[data-ch="yubi_03"]')||document.querySelector('[data-ch="yubi_03"]');
      if(!e) return null; e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:e.innerText.slice(0,60)};}""")
    print('CH3', ch, flush=True)
    if not ch:
        p.shot(TAG + '_noch3'); p.report(TAG); br.close(); sys.exit()
    p.tap_xy(ch['x'], ch['y'], wait=1800, label='3화')
    for _ in range(8):
        p.pg.wait_for_timeout(600)
        if modal(p):
            break
        p.pg.mouse.click(195, 780); p.pg.wait_for_timeout(500)
    brief = modal(p)
    print('BRIEF', brief[:400].replace('\n', ' | '), flush=True)
    p.shot(TAG + '_brief')
    tap_btn(p, '출진', 3000)
    p.pg.wait_for_timeout(1500)
    # 작전 고르기 창이면 기본(부교 정면 돌격)이 이미 선택된 상태 — 그대로 출진
    m = modal(p)
    print('AFTER_CHULJIN', m[:400].replace('\n', ' | '), flush=True)
    if m and ('작전' in m):
        p.shot(TAG + '_plans')
        tap_btn(p, '부교 정면 돌격', 900)
        tap_btn(p, '출진', 3000)
        p.pg.wait_for_timeout(1200)
    for _ in range(5):
        s = p.find_text('건너뛰기', sel='button')
        if not s:
            break
        p.tap_xy(s['x'], s['y'], wait=800, label='건너뛰기')
    p.pg.wait_for_timeout(1500)
    print('BATTLE0', json.dumps(p.pg.evaluate(BINFO), ensure_ascii=False), flush=True)
    p.shot(TAG + '_battle0')
    # [자동 결산]
    r = p.pg.evaluate("""()=>{const e=document.getElementById('btn-auto-settle'); if(!e) return null; const b=e.getBoundingClientRect();
      return {x:b.left+b.width/2,y:b.top+b.height/2,vis:b.width>1,hidden:!!e.hidden, txt:e.innerText};}""")
    print('SETTLE_BTN', r, flush=True)
    if r and r['vis']:
        p.tap_xy(r['x'], r['y'], wait=1200, label='자동 결산')
        m = modal(p)
        if m:
            print('SETTLE_CONFIRM', m[:300].replace('\n', ' | '), flush=True)
            tap_btn(p, '결산', 1200)
    # 진행 대기
    for i in range(40):
        p.pg.wait_for_timeout(1000)
        m = modal(p)
        if m and ('승리' in m or '패배' in m or '결산' in m and '진행' not in m):
            break
    res = modal(p)
    print('RESULT', res[:700].replace('\n', ' | '), flush=True)
    p.shot(TAG + '_outro')
    # 승리 창(턴·격파·최고 기록)까지 다음 ▸ 을 눌러 진행
    for _ in range(14):
        row = p.pg.evaluate("()=>{const e=document.querySelector('#modal-root .sy-win-row'); return e?e.innerText.replace(/\\n/g,' / '):null}")
        if row:
            print('WIN_ROW', row, flush=True)
            break
        nxt = None
        for b in btns(p):
            if ('다음' in b['t']) or ('결산' in b['t']) or ('열전으로' in b['t']):
                nxt = b
                break
        if not nxt:
            p.pg.wait_for_timeout(900)
            continue
        p.tap_xy(nxt['x'], nxt['y'], wait=1100, label=nxt['t'])
    print('WIN', modal(p)[:900].replace('\n', ' | '), flush=True)
    print('BATTLE_END', json.dumps(p.pg.evaluate(BINFO), ensure_ascii=False), flush=True)
    p.shot(TAG + '_result')
    p.report(TAG)
    br.close()
