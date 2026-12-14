import sys, json
sys.path.insert(0, '/workspace/work/playtest/v710-act1-deep-qa')
import h, g
from playwright.sync_api import sync_playwright

g.ensure_serve()
with sync_playwright() as pw:
    br, ctx, p = h.new_page(pw)
    p.pg.goto(f'http://127.0.0.1:{g.PORT}/index.html?admin=1&v=280', wait_until='load')
    p.pg.wait_for_timeout(2300)
    for _ in range(3):
        r=p.find_text('건너뛰기', sel='button')
        if not r: break
        p.tap_xy(r['x'],r['y'],wait=550,label='skip')
    p.tap_sel('#btn-start', wait=2100, label='새로 시작')
    rr = p.pg.evaluate("""()=>{const e=document.getElementById('sc-story-dongzhuo'); e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    p.tap_xy(rr['x'], rr['y'], wait=2500, label='4막')
    p.pg.wait_for_timeout(1400)
    p.pg.mouse.click(195,790); p.pg.wait_for_timeout(600)
    r2 = p.pg.evaluate("""()=>{const e=document.querySelector('.sy-ch-go[data-ch="dz_46"]'); if(!e) return null; e.scrollIntoView({block:'center'}); const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    p.tap_xy(r2['x'], r2['y'], wait=1300, label='ch46')
    for _ in range(8):
        p.pg.wait_for_timeout(500)
        if g.modals(p): break
        p.pg.mouse.click(195,790); p.pg.wait_for_timeout(500)
    print('BRIEF', g.modal_text(p)[:120].replace('\n',' | '), flush=True)
    g.tap_last(p,'출진', 2800)
    p.pg.wait_for_timeout(1400)
    for _ in range(4):
        s=p.find_text('건너뛰기', sel='button')
        if not s: break
        p.tap_xy(s['x'],s['y'],wait=650,label='skip intro')
    p.pg.wait_for_timeout(800)
    # 책략 단추 → 목록
    acts = p.pg.evaluate("""()=>{const b=document.querySelector('#battle-actions .act.skill'); if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    print('skill btn', acts, flush=True)
    # 아군 부대 선택: 디버그 좌표가 있으면 사용
    info = p.pg.evaluate("""()=>{const d=window.SKBattle&&SKBattle.debug; if(!d||!d.battle) return null; const B=d.battle;
      const a=B.units.filter(u=>u.side==='ally'&&u.alive)[0];
      const t=d.tileScreen(a.x,a.y); return {name:a.name, lv:a.lv, x:t.pageX, y:t.pageY};}""")
    print('ally0', info, flush=True)
    if info:
        p.tap_xy(info['x'], info['y'], wait=700, label='부대 선택')
        p.tap_xy(acts['x'], acts['y'], wait=1000, label='책략')
        print('SKILL PANEL:', g.modal_text(p)[:700].replace('\n',' | '), flush=True)
        p.shot('102_dz46_skills')
    p.report('skills')
    br.close()
