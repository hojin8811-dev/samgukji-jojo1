import sys, json
sys.path.insert(0, '/workspace/work/qa-v712')
import q, h
from playwright.sync_api import sync_playwright

q.ensure_serve()

CARD = 'sc-story-gongsun'
CH = 'gongsun_01'


def btns(p):
    return p.pg.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal')]; const m=ms[ms.length-1]; if(!m) return [];
      return [...m.querySelectorAll('button')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>1&&r.height>1;})
        .map(e=>{const r=e.getBoundingClientRect(); return {t:(e.innerText||'').trim().slice(0,26), x:Math.round(r.left+r.width/2), y:Math.round(r.top+r.height/2)};});}""")


def tap_btn(p, text, wait=1100):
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
    p.tap_sel('#btn-start', wait=2200, label='새로 시작(시나리오 목록)')
    p.pg.wait_for_timeout(1200)
    cards = p.pg.evaluate("""()=>[...document.querySelectorAll('.scbn.story')].map(e=>({id:e.id, t:e.innerText.replace(/\\n/g,' ').slice(0,60)}))""")
    print('STORY CARDS', json.dumps(cards, ensure_ascii=False), flush=True)
    p.shot('38_scenario')
    card = p.pg.evaluate("""(id)=>{const e=document.getElementById(id); if(!e) return null; e.scrollIntoView({block:'center'});
      const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:e.innerText.slice(0,30)};}""", CARD)
    print('card', card, flush=True)
    p.tap_xy(card['x'], card['y'], wait=2800, label='5막 카드')
    p.pg.wait_for_timeout(1600)
    print('ACTIVE', p.pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(e=>e.id)"), flush=True)
    p.shot('39_gs_lobby')
    prog = p.pg.evaluate("""()=>{const e=document.querySelector('#screen-gongsun'); if(!e) return null;
      return e.innerText.replace(/\\n+/g,' | ').slice(0,300);}""")
    print('LOBBY TXT', prog, flush=True)
    # 대기실 탭 (장수·줄거리)
    for tab in ('장수', '줄거리'):
        r = p.pg.evaluate("""(t)=>{const a=[...document.querySelectorAll('#screen-gongsun .sy-tabs button, #screen-gongsun .sy-tab')].filter(e=>e.innerText.trim().indexOf(t)>=0);
          const e=a[0]; if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:e.innerText.trim()};}""", tab)
        if r:
            p.tap_xy(r['x'], r['y'], wait=1000, label=f'탭 {tab}')
            p.shot(f'39_gs_tab_{tab}')
    r = p.pg.evaluate("""()=>{const a=[...document.querySelectorAll('#screen-gongsun .sy-tabs button, #screen-gongsun .sy-tab')].filter(e=>e.innerText.trim().indexOf('화')>=0);
      const e=a[0]; if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    if r:
        p.tap_xy(r['x'], r['y'], wait=900, label='화 목록 탭')

    ch = p.pg.evaluate("""(id)=>{const e=document.querySelector('[data-ch="'+id+'"]'); if(!e) return null; e.scrollIntoView({block:'center'});
      const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:e.innerText.slice(0,24)};}""", CH)
    print('chapter', ch, flush=True)
    p.tap_xy(ch['x'], ch['y'], wait=1400, label=CH)
    for _ in range(8):
        p.pg.wait_for_timeout(500)
        if q.modals(p):
            break
        p.pg.mouse.click(195, 790); p.pg.wait_for_timeout(500)
    brief = q.modal_text(p)
    print('BRIEF', brief[:160].replace('\n', ' | '), flush=True)
    p.shot('40_gs_brief')
    tap_btn(p, '출진', 2800)
    p.pg.wait_for_timeout(1500)
    for _ in range(4):
        s = p.find_text('건너뛰기', sel='button')
        if not s:
            break
        p.tap_xy(s['x'], s['y'], wait=750, label='건너뛰기')
    p.pg.wait_for_timeout(1200)
    dialogues(p)
    info = p.pg.evaluate("""()=>{const t=id=>{const e=document.getElementById(id);return e?e.innerText:null};
      const B=window.SKBattle.debug.battle;
      return {name:t('battle-name'), turn:t('battle-turn'), obj:t('battle-objective'), kind:t('battle-kind'),
        lvCap:B.story&&B.story.lvCap, objs:(B.objs||[]).map(o=>o.kind), units:B.units.filter(u=>u.alive).length,
        ally:B.units.filter(u=>u.alive&&u.side==='ally').map(u=>u.name+' Lv'+u.lv)};}""")
    print('BATTLE', json.dumps(info, ensure_ascii=False), flush=True)
    p.shot('41_gs_battle')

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
    print('RESULT:', q.modal_text(p)[:400].replace('\n', ' | '), flush=True)
    print('BTNS', [b['t'] for b in btns(p)], flush=True)
    p.shot('42_gs_result')
    p.report('gs')
    q.save_state(ctx)
    br.close()
