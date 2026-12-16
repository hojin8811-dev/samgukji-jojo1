#!/usr/bin/env python3
"""허창 intercept→siege 추적: 공성전 자동결산 동안 턴별 gate/allyHits/위치 기록 (진단용)."""
import json, os, sys, time
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h

URL_ADMIN = f'http://127.0.0.1:{h.PORT}/index.html?v=295&admin=1'
TARGET = os.environ.get('TARGET', 'xuchang')

REC = """() => {
  window.__rec = [];
  if (window.__recT) clearInterval(window.__recT);
  window.__recT = setInterval(() => {
    const d = window.SKBattle && SKBattle.debug; const B = d && d.battle;
    if (!B) return;
    const r = window.__rec;
    const cur = { turn: B.turn, phase: B.phase, over: !!B.over,
      gh: (B.gates || []).map(g => Math.round(g.hp)), stall: B._gateStall || 0, push: !!B._siegePush,
      hits: B.allyHits || 0, stall2: B._noHitTurns || 0,
      ally: B.units.filter(u => u.side === 'ally' && u.alive).map(u => [u.name.slice(0,2), u.x, u.y, Math.round(u.hp), Math.round(u.healSpent||0), u.acted ? 1 : 0]),
      foe: B.units.filter(u => u.side === 'enemy' && u.alive).map(u => [u.name.slice(0,3), Math.round(u.hp)]) };
    const last = r[r.length - 1];
    const sig = (o) => o ? [o.turn, o.phase, o.over, o.gh.join(','), o.stall, o.push, o.hits, o.stall2, o.ally.map(x=>x.join(':')).join('|'), o.foe.length].join('#') : '';
    if (!last || sig(last) !== sig(cur)) r.push(cur);
  }, 4);
  return true;
}"""

def click_modal_btn(p, text_re):
    return p.evaluate("""(re) => {
      const ms=[...document.querySelectorAll('#modal-root .modal-layer')]; const m=ms[ms.length-1]; if(!m) return null;
      const b=[...m.querySelectorAll('button')].find(e=>new RegExp(re).test(e.innerText));
      if(!b) return null; const r=b.getBoundingClientRect(); if(r.width<2) return null;
      return {x:r.left+r.width/2, y:r.top+r.height/2, t:b.innerText.trim()};
    }""", text_re)

def main():
    h.serve()
    with sync_playwright() as pw:
        br, p, errs, bad = h.new_page(pw, URL_ADMIN)
        h.enter_game(p, faction='조조군')
        for _ in range(4):
            if h.box(p, '.city-commands .cmd[data-grp="military"]'): break
            mt = h.modal(p)['text']
            if '참전' in mt: h.tap(p, '참전 확정', 1.0)
            elif mt: h.close_modal(p)
            time.sleep(0.5)
        if not h.box(p, '.city-commands .cmd[data-grp="military"]'):
            h.open_city(p); h.close_modal(p); time.sleep(0.8)
        h.tap_sel(p, '.city-commands .cmd[data-grp="military"]', 1.3, '군사')
        h.tap_sel(p, '#modal-root .grp-row[data-k="sortie"]', 1.6, '출진')
        time.sleep(0.8)
        h.tap_sel(p, f'#map-pick-bar .pk-list .pk-card[data-id="{TARGET}"]', 2.2, TARGET)
        h.tap(p, '출진!', 2.0); time.sleep(0.8); h.close_modal(p); time.sleep(0.6)
        if h.box(p, '#btn-city-next'): h.tap_sel(p, '#btn-city-next', 2.2, '다음 달(성)')
        else: h.tap_sel(p, '#btn-next-month', 2.2, '다음 달(지도)')
        h.tap(p, '다음 달 ▶', 3.0)
        b = click_modal_btn(p, '길목에서 맞아친다|공성전 시작|싸운다')
        if b: p.mouse.click(b['x'], b['y']); time.sleep(2.2)
        # intercept battle: intro-settle (first battle)
        ov = p.evaluate("""()=>{const e=document.querySelector('#battle-overlay .intro-settle'); if(!e) return null; const r=e.getBoundingClientRect(); return r.width>2?{x:r.left+r.width/2,y:r.top+r.height/2}:null;}""")
        if ov: p.mouse.click(ov['x'], ov['y']); time.sleep(1.2)
        # wait over
        for _ in range(60):
            s = p.evaluate("()=>{const d=window.SKBattle&&SKBattle.debug; const B=d&&d.battle; return B?{over:!!B.over,type:B.type}:null;}")
            if s and s['over']: break
            time.sleep(0.3)
        print('intercept over:', p.evaluate("()=>{const d=window.SKBattle&&SKBattle.debug; const B=d&&d.battle; return B?{type:B.type,turn:B.turn,gates:(B.gates||[]).map(g=>g.hp),ally:B.units.filter(u=>u.side==='ally').map(u=>[u.name,Math.round(u.hp),Math.round(u.maxHp)])}:null;}"), flush=True)
        b = click_modal_btn(p, '성으로 공격한다')
        if b: p.mouse.click(b['x'], b['y']); time.sleep(2.0)
        b = click_modal_btn(p, '공성전 시작')
        print('siege start btn:', b, flush=True)
        if b: p.mouse.click(b['x'], b['y']); time.sleep(2.0)
        print('siege opened:', p.evaluate("()=>{const d=window.SKBattle&&SKBattle.debug; const B=d&&d.battle; return B?{type:B.type,turn:B.turn,gates:(B.gates||[]).map(g=>[g.row,g.hp,!!g.side]),units:B.units.map(u=>[u.name,u.side,u.cls,u.x,u.y,Math.round(u.hp),u.rng,u.minRng])}:null;}"), flush=True)
        p.evaluate(REC)
        # click intro-settle for siege
        ov = p.evaluate("""()=>{const e=document.querySelector('#battle-overlay .intro-settle'); if(!e) return null; const r=e.getBoundingClientRect(); return r.width>2?{x:r.left+r.width/2,y:r.top+r.height/2}:null;}""")
        if ov: p.mouse.click(ov['x'], ov['y']); time.sleep(1.2)
        for _ in range(120):
            s = p.evaluate("()=>{const d=window.SKBattle&&SKBattle.debug; const B=d&&d.battle; return B?{over:!!B.over}:{noB:true};}")
            if s.get('noB') or s.get('over'): break
            time.sleep(0.3)
        rec = p.evaluate("()=>{ if(window.__recT) clearInterval(window.__recT); return window.__rec || []; }")
        print('REC count:', len(rec), flush=True)
        prev = None
        for r in rec:
            # print when turn/phase or notable changes
            key = (r['turn'], r['phase'], r['over'])
            if key != prev or r['stall2'] or r['push']:
                print(f"T{r['turn']:>2}[{r['phase'][:3]}] over={r['over']} gh={r['gh']} stall={r['stall']}/{r['stall2']} push={r['push']} hits={r['hits']} ally={r['ally']} foeN={len(r['foe'])}", flush=True)
                prev = key
        print('final modal:', h.modal(p)['text'][:200].replace('\n',' | '), flush=True)
        print('errs', errs[:4], 'bad', bad[:4])
        br.close()

if __name__ == '__main__':
    main()
