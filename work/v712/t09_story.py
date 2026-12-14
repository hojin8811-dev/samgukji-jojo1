import sys, json
sys.path.insert(0, '/workspace/work/qa-v712')
import q, h
from playwright.sync_api import sync_playwright

q.ensure_serve()

CARD = sys.argv[1] if len(sys.argv) > 1 else 'sc-story-yan'   # 2막
CH = sys.argv[2] if len(sys.argv) > 2 else 'yan_01'
TAG = sys.argv[3] if len(sys.argv) > 3 else 'yan'

BINFO = """()=>{const t=id=>{const e=document.getElementById(id);return e?e.innerText:null};
  const d=window.SKBattle&&SKBattle.debug; const B=d&&d.battle;
  return {name:t('battle-name'), turn:t('battle-turn'), phase:t('battle-phase'), ally:t('count-ally'), enemy:t('count-enemy'),
    obj:t('battle-objective'), kind:t('battle-kind'),
    story: B&&B.story? {moduleId:B.story.moduleId, chapter:B.story.chapter, name:B.story.name, lvCap:B.story.lvCap}:null,
    objs: B? (B.objs||[]).map(o=>o.kind+'@'+o.x+','+o.y+(o.done?'(done)':'')) : null,
    units: B? B.units.filter(u=>u.alive).map(u=>u.side+':'+u.name+'('+u.lv+') '+u.hp+'/'+u.maxHp+' @'+u.x+','+u.y) : null,
    acts: [...document.querySelectorAll('#battle-actions .act')].filter(e=>!e.hidden).map(e=>e.innerText.replace(/\\n/g,'/')).slice(0,12)};}"""


def dismiss(p, n=4):
    for _ in range(n):
        t = q.modal_text(p)
        if not t:
            return
        if '특전 영웅' in t:
            q.tap_last(p, '모두 제외', 700); q.tap_last(p, '참전 확정', 1200); continue
        acted = False
        for lab in ('넘긴다', '계속', '확인', '닫기', '나중에', '지도로', '취소', '거절', '닫기'):
            if lab in t:
                q.tap_last(p, lab, 800); acted = True; break
        if not acted:
            return


with sync_playwright() as pw:
    br, ctx, p = q.boot(pw, state=False)
    p.tap_sel('#btn-start', wait=2200, label='새로 시작')
    card = p.pg.evaluate("""(id)=>{const e=document.getElementById(id); if(!e) return null; e.scrollIntoView({block:'center'});
      const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:e.innerText.slice(0,26)};}""", CARD)
    print('card', card, flush=True)
    p.tap_xy(card['x'], card['y'], wait=2800, label=CARD)
    p.pg.wait_for_timeout(1500)
    print('LOBBY', q.modal_text(p)[:120].replace('\n', ' | '), flush=True)
    print('ACTIVE', p.pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(e=>e.id)"), flush=True)
    p.shot(f'{TAG}_lobby')
    # 대기실 탭 확인(화 목록·장수·줄거리)
    for tab in ('장수', '줄거리'):
        r = p.pg.evaluate("""(t)=>{const a=[...document.querySelectorAll('.sy-tabs button, .sy-tabs li, .sy-tabs a, .sy-tab')].filter(e=>e.innerText.trim()===t);
          const e=a[0]; if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:e.innerText.trim()};}""", tab)
        if r:
            p.tap_xy(r['x'], r['y'], wait=1100, label=f'탭 {tab}')
            p.shot(f'{TAG}_tab_{tab}')
        else:
            print('MISS tab', tab, flush=True)
    # 화 목록 탭 복귀
    r = p.pg.evaluate("""()=>{const a=[...document.querySelectorAll('.sy-tabs button, .sy-tabs li, .sy-tabs a, .sy-tab')].filter(e=>/화\\s*목록|화 목록/.test(e.innerText));
      const e=a[0]; if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    if r:
        p.tap_xy(r['x'], r['y'], wait=900, label='화 목록 탭')
    # 화 선택
    ch = p.pg.evaluate("""(id)=>{const e=document.querySelector('.sy-ch-go[data-ch="'+id+'"]')||document.querySelector('[data-ch="'+id+'"]');
      if(!e) return null; e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:e.innerText.slice(0,20)};}""", CH)
    print('chapter', ch, flush=True)
    if not ch:
        p.shot(f'{TAG}_nochapter')
        p.report(TAG)
        br.close(); sys.exit()
    p.tap_xy(ch['x'], ch['y'], wait=1400, label=CH)
    for _ in range(8):
        p.pg.wait_for_timeout(500)
        if q.modals(p):
            break
        p.pg.mouse.click(195, 790); p.pg.wait_for_timeout(500)
    print('BRIEF', q.modal_text(p)[:140].replace('\n', ' | '), flush=True)
    p.shot(f'{TAG}_brief')
    q.tap_last(p, '출진', 2800)
    p.pg.wait_for_timeout(1400)
    for _ in range(4):
        s = p.find_text('건너뛰기', sel='button')
        if not s:
            break
        p.tap_xy(s['x'], s['y'], wait=800, label='건너뛰기')
    p.pg.wait_for_timeout(1200)
    print('BATTLE', json.dumps(p.pg.evaluate(BINFO), ensure_ascii=False), flush=True)
    p.shot(f'{TAG}_battle0')
    p.report(TAG)
    q.save_state(ctx)
    br.close()
