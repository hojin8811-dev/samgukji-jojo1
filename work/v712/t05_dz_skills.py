import sys, json
sys.path.insert(0, '/workspace/work/qa-v712')
import q, h
from playwright.sync_api import sync_playwright

q.ensure_serve()

with sync_playwright() as pw:
    br, ctx, p = q.boot(pw, state=False)
    p.tap_sel('#btn-start', wait=2100, label='새로 시작')
    rr = p.pg.evaluate("""()=>{const e=document.getElementById('sc-story-dongzhuo'); e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    p.tap_xy(rr['x'], rr['y'], wait=2600, label='4막')
    p.pg.wait_for_timeout(1400)
    p.pg.mouse.click(195, 790); p.pg.wait_for_timeout(600)
    r2 = p.pg.evaluate("""()=>{const e=document.querySelector('.sy-ch-go[data-ch="dz_46"]'); if(!e) return null; e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    print('ch46', r2, flush=True)
    p.tap_xy(r2['x'], r2['y'], wait=1300, label='ch46')
    for _ in range(8):
        p.pg.wait_for_timeout(500)
        if q.modals(p):
            break
        p.pg.mouse.click(195, 790); p.pg.wait_for_timeout(500)
    print('BRIEF', q.modal_text(p)[:100].replace('\n', ' | '), flush=True)
    q.tap_last(p, '출진', 2800)
    p.pg.wait_for_timeout(1400)
    for _ in range(4):
        s = p.find_text('건너뛰기', sel='button')
        if not s:
            break
        p.tap_xy(s['x'], s['y'], wait=700, label='skip intro')
    p.pg.wait_for_timeout(900)
    # 동탁 부대 찾기(군주) — 화면 좌표는 실제 타일 좌표로 누른다(테스트는 손터치)
    ally = p.pg.evaluate("""()=>{const d=window.SKBattle&&SKBattle.debug; if(!d||!d.battle) return null; const B=d.battle;
      const us=B.units.filter(u=>u.side==='ally'&&u.alive);
      const a=us.find(u=>/동탁/.test(u.name))||us[0];
      const t=d.tileScreen(a.x,a.y); return {name:a.name, lv:a.lv, x:t.pageX, y:t.pageY, units:us.map(u=>u.name+':'+u.lv)};}""")
    print('ally', json.dumps(ally, ensure_ascii=False), flush=True)
    if ally:
        p.tap_xy(ally['x'], ally['y'], wait=800, label='부대 선택')
        sb = p.pg.evaluate("""()=>{const b=document.querySelector('#battle-actions .act.skill'); if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
        print('skill btn', sb, flush=True)
        if sb:
            p.tap_xy(sb['x'], sb['y'], wait=1100, label='책략')
            body = q.modal_text(p)
            print('SKILL PANEL:', body[:600].replace('\n', ' | '), flush=True)
            rows = p.pg.evaluate("""()=>[...document.querySelectorAll('#modal-root .skill-row')].map(r=>({n:(r.querySelector('b')||{}).innerText, lock:r.className, dis:!!r.disabled}))""")
            print('ROWS', json.dumps(rows, ensure_ascii=False), flush=True)
            p.shot('09_dz46_skills')
    p.report('dz46')
    br.close()
