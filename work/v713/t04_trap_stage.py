#!/usr/bin/env python3
"""v7.13 ③ — 적 AI 함정 우회 검증(범용).

CARD(시나리오 카드 id) · CH(화 id) 로 전장을 고르고, [자동]을 손터치로 눌러
60ms 샘플링으로 적 부대와 함정 상태를 기록한다.

세는 것
· enemyOnLiveTrap  : 적이 '아직 발동하지 않은' 함정 칸에 선 횟수(= 규칙 위반)
· nearPass         : 적이 함정 옆 1칸에 붙어 지나간 샘플(간파 상태)
· seenButAvoided   : 함정이 적에게 보이는 상태(known 또는 적 3칸 이내)에서
                     적이 그 칸을 밟지 않은 채 2~3칸을 오간 기록
· consumed          : 함정이 발동한 순간의 좌표와 그 위에 있던 부대(편)
"""
import os, sys, json
SHOT = os.environ.get('QA_SHOT', '/workspace/work/qa-v713/shots')
os.environ['QA_SHOT'] = SHOT
os.makedirs(SHOT, exist_ok=True)
sys.path.insert(0, '/workspace/work/qa-v712')
import h
h.SHOT = SHOT

ROOT = os.environ.get('ROOT', '/workspace/work/jojo-v712')
PORT = int(os.environ.get('PORT', '8804'))
V = os.environ.get('VQ', '282')
BASE = os.environ.get('BASE', 'local')
CARD = os.environ.get('CARD', 'sc-story-yubi')
CH = os.environ.get('CH', 'yubi_03')
SPEED = int(os.environ.get('SPEED', '2'))
LIMIT = float(os.environ.get('LIMIT', '150'))
TAG = os.environ.get('TAG', 'trap_' + CH)
ADMIN = os.environ.get('ADMIN', '1') == '1'

if BASE == 'local':
    h.ROOT = ROOT
    h.serve(port=PORT)
    URL = f'http://127.0.0.1:{PORT}/index.html' + ('?admin=1' if ADMIN else '?') + f'&v={V}'
else:
    URL = f'https://hojin8811-dev.github.io/samgukji-jojo1/?admin=1&v={V}'

from playwright.sync_api import sync_playwright

REC = """()=>{
  window.__rec=[]; clearInterval(window.__recTimer); window.__trapDbg=[]; window.__moveDbg=[]; window.__pickDbg=[]; window.__traps=(window.__traps||[]);
  window.__recTimer=setInterval(()=>{ try{
    const d=window.SKBattle&&SKBattle.debug; const B=d&&d.battle; if(!B) return;
    window.__rec.push({turn:B.turn,
      u:B.units.filter(x=>x.alive).map(x=>[x.side[0],x.x,x.y,x.name,x.cls]),
      o:(B.objs||[]).filter(o=>o.kind==='trap').map(o=>[o.x,o.y,o.done?1:0,o.known?1:0])});
  }catch(e){}},60); return true;}"""

ANALYZE = """()=>{
  const rec=window.__rec||[];
  const manh=(a,b,c,d)=>Math.abs(a-c)+Math.abs(b-d);
  const out={samples:rec.length, turns:0, traps:[], stepsOnTrap:[], consumed:[], visibleSteps:0,
             nearVisible:0, avoidedMoves:0};
  const last={}, prevDone={}, seenKeys={};
  rec.forEach(r=>{
    out.turns=Math.max(out.turns, r.turn||0);
    r.o.forEach(t=>{ if(!out.traps.some(q=>q[0]===t[0]&&q[1]===t[1])) out.traps.push([t[0],t[1]]); });
    const live=r.o.filter(t=>!t[2]);
    r.u.forEach(u=>{
      const id=u[3]||('#'+u[1]+','+u[2]);
      const p=last[id];
      if(u[0]==='e' && p && (p[1]!==u[1]||p[2]!==u[2])){
        live.forEach(t=>{
          const dPrev=manh(p[1],p[2],t[0],t[1]);          // 결정 직전 위치에서의 거리
          const visPrev = p[4] || dPrev<=3;               // 결정 시점에 보였는가(known 또는 3칸)
          if(u[1]===t[0]&&u[2]===t[1]){
            const k='s'+r.turn+id+t[0]+t[1];
            if(!seenKeys[k]){ seenKeys[k]=1;
              out.stepsOnTrap.push({turn:r.turn, unit:id, cls:u[4], xy:[t[0],t[1]], dPrev:dPrev, visPrev:visPrev});
              if(visPrev) out.visibleSteps++; }
          } else if(visPrev && dPrev<=3){
            const k='a'+r.turn+id+t[0]+t[1];
            if(!seenKeys[k]){ seenKeys[k]=1; out.avoidedMoves++; }
          }
        });
      }
      last[id]=[u[0],u[1],u[2],u[3], r.o.some(t=>!t[2] && t[3]===1)];
    });
    r.o.forEach(t=>{ const k=t[0]+','+t[1];
      if(!(k in prevDone)) prevDone[k]=t[2];
      if(prevDone[k]===0 && t[2]===1) out.consumed.push({turn:r.turn, xy:[t[0],t[1]], on:r.u.filter(u=>u[1]===t[0]&&u[2]===t[1]).map(u=>u[0]+':'+u[3])});
      prevDone[k]=t[2];});
  });
  return out;}"""


def btns(p):
    return p.pg.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal')]; const m=ms[ms.length-1]; if(!m) return [];
      return [...m.querySelectorAll('button')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>1&&r.height>1;})
        .map(e=>{const r=e.getBoundingClientRect(); return {t:(e.innerText||'').trim().slice(0,30), x:Math.round(r.left+r.width/2), y:Math.round(r.top+r.height/2)};});}""")


def tap_btn(p, text, wait=1400):
    for b in btns(p):
        if text in b['t']:
            return p.tap_xy(b['x'], b['y'], wait=wait, label=text)
    return None


def modal(p):
    return p.pg.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal')]; const m=ms[ms.length-1]; return m? m.innerText : ''}""")


with sync_playwright() as pw:
    br, ctx, p = h.new_page(pw)
    p.pg.goto(URL, wait_until='load')
    p.pg.wait_for_timeout(3000)
    for _ in range(3):
        r = p.find_text('건너뛰기', sel='button')
        if not r:
            break
        p.tap_xy(r['x'], r['y'], wait=650, label='skip-opening')
    p.tap_sel('#btn-start', wait=2600, label='새로 시작')
    for _ in range(3):
        m = modal(p)
        if m and '시작' in m:
            r = p.pg.evaluate("""()=>{const a=[...document.querySelectorAll('#modal-root .modal')];const m=a[a.length-1];
              const b=[...m.querySelectorAll('button')].filter(e=>(e.innerText||'').includes('시작'));
              const e=b[b.length-1]; if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
            if r:
                p.tap_xy(r['x'], r['y'], wait=2400, label='시작 확인')
        else:
            break
    card = p.pg.evaluate("""(id)=>{const e=document.getElementById(id); if(!e) return null; e.scrollIntoView({block:'center'});
      const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""", CARD)
    if not card:
        print('MISS card', CARD, flush=True); p.shot(TAG+'_nocard'); p.report(TAG); br.close(); sys.exit()
    p.tap_xy(card['x'], card['y'], wait=3200, label=CARD)
    p.pg.wait_for_timeout(1600)
    for _ in range(3):
        if not modal(p):
            break
        tap_btn(p, '닫기', 800) or tap_btn(p, '확인', 800)
    ch = p.pg.evaluate("""(id)=>{const e=document.querySelector('.sy-ch-go[data-ch="'+id+'"]')||document.querySelector('[data-ch="'+id+'"]');
      if(!e) return null; e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""", CH)
    if not ch:
        print('MISS chapter', CH, flush=True); p.shot(TAG+'_noch'); p.report(TAG); br.close(); sys.exit()
    p.tap_xy(ch['x'], ch['y'], wait=1800, label=CH)
    for _ in range(8):
        p.pg.wait_for_timeout(600)
        if modal(p):
            break
        p.pg.mouse.click(195, 780); p.pg.wait_for_timeout(500)
    tap_btn(p, '출진', 3000)
    p.pg.wait_for_timeout(1500)
    for _ in range(5):
        s = p.find_text('건너뛰기', sel='button')
        if not s:
            break
        p.tap_xy(s['x'], s['y'], wait=800, label='건너뛰기')
    p.pg.wait_for_timeout(1200)
    # 배속 ×SPEED
    sp = p.pg.evaluate("""()=>{const e=document.getElementById('btn-speed'); if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2, t:e.innerText};}""")
    for _ in range(SPEED - 1):
        p.tap_xy(sp['x'], sp['y'], wait=500, label='배속')
    print('SPEED', p.pg.evaluate("()=>{const e=document.getElementById('btn-speed'); return e?e.innerText:null}"), flush=True)
    print('TRAPS', p.pg.evaluate("""()=>{const d=window.SKBattle&&SKBattle.debug; const B=d&&d.battle;
      return B? (B.objs||[]).filter(o=>o.kind==='trap').map(o=>o.x+','+o.y) : null;}"""), flush=True)
    print('GREP', p.pg.evaluate("""()=>{const d=window.SKBattle&&SKBattle.debug; const B=d&&d.battle;
      return B? {limit:B.turnLimit, turn:B.turn, goal:(B.story&&B.story.stage||{}).goal||null} : null;}"""), flush=True)
    p.pg.evaluate(REC)
    r = p.pg.evaluate("""()=>{const e=document.querySelector('#battle-actions .act.auto'); if(!e) return null;
      const b=e.getBoundingClientRect(); return {x:b.left+b.width/2,y:b.top+b.height/2,vis:b.width>1};}""")
    p.tap_xy(r['x'], r['y'], wait=900, label='자동')
    t0 = p.pg.evaluate("()=>Date.now()")
    while True:
        p.pg.wait_for_timeout(1500)
        m = modal(p)
        if m and ('승리' in m or '패배' in m):
            break
        if p.pg.evaluate("()=>Date.now()") - t0 > LIMIT * 1000:
            print('TIMEOUT', flush=True)
            break
    print('RESULT', modal(p)[:260].replace('\n', ' | '), flush=True)
    p.pg.evaluate("()=>{clearInterval(window.__recTimer); return true;}")
    print('TRAP_ANALYSIS', json.dumps(p.pg.evaluate(ANALYZE), ensure_ascii=False), flush=True)
    if os.environ.get('DBG') in ('3', '4'):
        js = open('/workspace/work/qa-v713/pick_js.txt', encoding='utf-8').read()
        print('PICK_DBG', json.dumps(p.pg.evaluate(js), ensure_ascii=False), flush=True)
    if os.environ.get('DBG') == '2':
        print('MOVE_DBG', json.dumps(p.pg.evaluate("""()=>{
          const mv=window.__moveDbg||[]; const td=window.__trapDbg||[];
          const traps=((window.__rec&&window.__rec[0]&&window.__rec[0].o)||[]).map(t=>[t[0],t[1]]);
          const keys=new Set(td.map(r=>r.turn+'|'+r.u));
          const hits=mv.filter(m=>traps.some(t=>t[0]===m.to[0]&&t[1]===m.to[1]));
          return hits.map(m=>({turn:m.turn, name:m.name, from:m.from, to:m.to, scored:keys.has(m.turn+'|'+m.name)}));}"""), ensure_ascii=False), flush=True)
    if os.environ.get('DBG') == '1':
        print('TRAP_DBG', json.dumps(p.pg.evaluate('''()=>{
          const rows=window.__trapDbg||[]; const g={};
          rows.forEach(r=>{ const k=r.turn+'|'+r.u; (g[k]=g[k]||[]).push(r); });
          const out=[];
          Object.keys(g).forEach(k=>{ const list=g[k];
            const chosen=list.reduce((a,b)=> b.sc<a.sc?b:a);
            const traps=list.filter(r=>r.pen>0);
            if(!traps.length) return;
            out.push({turn:list[0].turn, u:list[0].u, cls:list[0].cls, from:list[0].from, chosen:[chosen.xy, chosen.sc],
              chosenIsTrap: !!chosen.pen, bestNonTrap: Math.min.apply(null, list.filter(r=>!r.pen).map(r=>r.sc).concat([9999])),
              trapCands: traps.map(r=>[r.xy, r.sc, r.pen])});
          });
          return out;}'''), ensure_ascii=False), flush=True)
    p.shot(TAG + '_end')
    p.report(TAG)
    br.close()
