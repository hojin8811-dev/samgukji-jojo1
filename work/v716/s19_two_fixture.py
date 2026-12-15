#!/usr/bin/env python3
"""v7.16 — 같은 턴 두 부대 출진(픽스처): 전투1 → 전투2 → 월정산 순서 확인."""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h
from playwright.sync_api import sync_playwright

STATE = """() => {
  const s = window.SK && SK.state;
  return { month: s ? s.month : null, turn: s ? s.turn : null,
    marches: (s && s.marches || []).map(m => [m.id, m.left, m.target, !!m.ready]),
    q: (s && s.marchQueue || []).length, pm: !!(s && s.pendingMarch), settle: !!(s && s.sortieSettle),
    battle: !!(window.SKBattle && SKBattle.debug && SKBattle.debug.battle),
    modal: (() => { const ms = [...document.querySelectorAll('#modal-root .modal-layer')];
      const m = ms[ms.length - 1]; return m ? m.innerText.slice(0, 60).replace(/\\n/g, ' | ') : ''; })() };
}"""


def click_modal(p, rx, label=''):
    b = p.evaluate("""(rx)=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
      if(!m) return null; const b=[...m.querySelectorAll('.modal-actions button')].find(e=>new RegExp(rx).test(e.innerText));
      if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:b.innerText.slice(0,18)};}""", rx)
    if b:
        p.mouse.click(b['x'], b['y'])
        print('   click', label or rx, b['t'], flush=True)
        time.sleep(1.8)
    return b


def clear_intro(p):
    for _ in range(6):
        ib = p.evaluate("""()=>{const c=document.querySelector('#battle-overlay .intro-card, #battle-overlay .event-card');
          if(!c) return null; const r=c.getBoundingClientRect(); if(r.width<2) return null;
          return {x:Math.round(r.right-24),y:Math.round(r.bottom-8)};}""")
        if not ib:
            return
        p.mouse.click(ib['x'], ib['y'])
        time.sleep(0.4)


h.serve()
with sync_playwright() as pw:
    br, p, errs, bad = h.new_page(pw)
    h.enter_game(p)
    r = h.find(p, '건너뛰기')
    if r:
        p.mouse.click(r[0]['x'], r[0]['y'])
        time.sleep(1.0)
    h.open_city(p)
    h.tap_sel(p, '.city-commands .cmd[data-grp="military"]', 1.5, '군사')
    h.tap(p, '출진 — 이웃 적성 공략', 1.8)
    h.tap(p, '소패', 1.8)
    h.tap(p, '출진!', 3.0)
    # 픽스처 — 두 번째 출진 부대를 저장본에 직접 넣는다 (병종 부대만)
    got = p.evaluate("""()=>{
      const raw = localStorage.getItem('samgukji-jojo-v4-save');
      if (!raw) return 'no-save';
      const o = JSON.parse(raw); const s = o.state || o;
      const m = (s.marches || [])[0]; if (!m) return 'no-march';
      const m2 = JSON.parse(JSON.stringify(m));
      m2.id = 'm99'; m2.target = 'huluguan'; m2.heroes = [];
      m2.units = [{ kind: 'regiment', cls: 'gibi', name: '기병', troops: 1800 }];
      s.marches.push(m2);
      s.marchSeq = Math.max(Number(s.marchSeq) || 0, 99);
      localStorage.setItem('samgukji-jojo-v4-save', JSON.stringify(o));
      return JSON.stringify(s.marches.map(x => [x.id, x.target]));
    }""")
    print('  FIXTURE', got, flush=True)
    p.reload(wait_until='load')
    time.sleep(3.0)
    for _ in range(4):
        r = h.find(p, '건너뛰기')
        if not r:
            break
        p.mouse.click(r[0]['x'], r[0]['y'])
        time.sleep(0.7)
    h.tap(p, '이어하기', 3.2)
    time.sleep(1.2)
    h.close_modal(p)
    print('  LOADED', p.evaluate(STATE), flush=True)
    h.tap(p, '다음 달', 2.0)
    click_modal(p, '다음 달', 'confirm')
    print('  ARRIVAL1', p.evaluate(STATE), flush=True)
    for rnd in range(3):
        click_modal(p, '시작|맞아친다|싸운다', 'battle-start')
        time.sleep(1.5)
        clear_intro(p)
        if p.evaluate(STATE)['battle']:
            h.tap_sel(p, '#btn-auto-settle', 1.4, '자동 결산')
            p.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
              if(!m) return; const b=[...m.querySelectorAll('.modal-actions button')].find(e=>e.innerText.includes('자동 결산'));
              if(b) b.setAttribute('data-qa','sg');}""")
            h.tap_sel(p, '[data-qa="sg"]', 2.0, '확인')
        for i in range(24):
            time.sleep(1.2)
            st = p.evaluate(STATE)
            if '월정산' in (st['modal'] or ''):
                print('  SETTLE REACHED after', rnd + 1, 'battle(s)', st, flush=True)
                break
            if click_modal(p, '지도로', 'to-map'):
                continue
            if click_modal(p, '시작|맞아친다|싸운다', 'battle-start-2'):
                time.sleep(1.2)
                clear_intro(p)
                continue
            if st['modal'] and ('도착' in st['modal'] or '요격' in st['modal']):
                break
        st = p.evaluate(STATE)
        print(f'  ROUND{rnd}', st, flush=True)
        if '월정산' in (st['modal'] or ''):
            break
    h.shot(p, 'q02_two_end')
    print('  errs', errs[:6], flush=True)
    print('  bad', bad[:6], flush=True)
    br.close()
