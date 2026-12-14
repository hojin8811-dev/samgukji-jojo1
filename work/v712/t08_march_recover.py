import sys, json
sys.path.insert(0, '/workspace/work/qa-v712')
import q, h
from playwright.sync_api import sync_playwright

q.ensure_serve()


def state(p):
    return p.pg.evaluate("""()=>{const raw=JSON.parse(localStorage.getItem('samgukji-jojo-v4-save'));
      const st=raw.state||raw; const C=st.cities||{};
      return {turn:st.turn, month:st.month, battle:st.battleInProgress||null,
        marches:(st.marches||[]).map(m=>({to:m.targetId,troops:m.troops,left:m.left,kind:m.kind,heroes:(m.heroIds||m.heroes||[]).length})),
        yongan:C['yongan']?{t:C['yongan'].troops}:null, invasion:(st.invasionQueue||[]).length};}""")


def clear_popups(p, n=6):
    for _ in range(n):
        t = q.modal_text(p)
        if not t:
            return
        if '특전 영웅' in t:
            q.tap_last(p, '모두 제외', 800)
            q.tap_last(p, '참전 확정', 1600)
            continue
        acted = False
        for lab in ('넘긴다', '계속', '확인', '닫기', '나중에', '지도로', '취소', '거절'):
            if lab in t:
                q.tap_last(p, lab, 900); acted = True; break
        if not acted:
            return


with sync_playwright() as pw:
    br, ctx, p = q.boot(pw, state=True)
    p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    clear_popups(p)
    s0 = state(p)
    print('BOOT STATE', json.dumps(s0, ensure_ascii=False), flush=True)

    if not s0['marches']:
        p.tap_sel('#btn-capital', wait=2200, label='내 본성')
        clear_popups(p)
        p.tap_text('군사', wait=1000, sel='.cmd', label='군사')
        r = p.pg.evaluate("""()=>{const m=[...document.querySelectorAll('#modal-root .modal')].pop();
          const b=[...m.querySelectorAll('button')].find(e=>/출진 —/.test(e.innerText||''));
          if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
        p.tap_xy(r['x'], r['y'], wait=1600, label='출진')
        p.pg.wait_for_timeout(900)
        card = p.pg.evaluate("""()=>{const c=document.querySelectorAll('#map-pick-bar .pk-card, .pk-card')[0];
          if(!c) return null; const r=c.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:c.innerText.slice(0,14)};}""")
        p.tap_xy(card['x'], card['y'], wait=1600, label='목표 성')
        q.tap_last(p, '출진!', wait=1800)
        p.pg.wait_for_timeout(900)
        t = q.modal_text(p)
        if '열세' in t or '그래도 출진' in t:
            q.tap_last(p, '그래도 출진', 2000)
            p.pg.wait_for_timeout(700)
        clear_popups(p)
        print('AFTER SORTIE', json.dumps(state(p), ensure_ascii=False), flush=True)
        p.shot('13_march')

    # 다음 달 → 행군 도착/요격
    clear_popups(p, 3)
    nb = p.pg.evaluate("""()=>{const b=document.getElementById('btn-next-month'); if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
    print('next-month', nb, flush=True)
    p.tap_xy(nb['x'], nb['y'], wait=2800, label='다음 달')
    for _ in range(8):
        t = q.modal_text(p)
        if not t:
            break
        print('  modal:', t[:80].replace('\n', ' | '), flush=True)
        print('    btns:', json.dumps([b['t'][:16] for b in q.modal_buttons(p)], ensure_ascii=False), flush=True)
        if '다음 달로 넘어갈까요' in t:
            for lab in ('넘어가기', '넘긴다', '다음 달'):
                if lab in t:
                    q.tap_last(p, lab, 2800, exact=False); break
        elif '요격' in t or '길목' in t:
            q.tap_last(p, '길목에서', 2600)
        elif '특전 영웅' in t:
            q.tap_last(p, '모두 제외', 700); q.tap_last(p, '참전 확정', 1500)
        else:
            acted = False
            for lab in ('넘어가기', '넘긴다', '계속', '확인', '닫기', '나중에', '지도로'):
                if lab in t:
                    q.tap_last(p, lab, 1100); acted = True; break
            if not acted:
                break
        p.pg.wait_for_timeout(700)
    p.pg.wait_for_timeout(1600)
    print('ACTIVE', p.pg.evaluate("()=>[...document.querySelectorAll('.screen.active')].map(e=>e.id)"), flush=True)
    for _ in range(5):
        s = p.find_text('건너뛰기', sel='button')
        if not s:
            break
        p.tap_xy(s['x'], s['y'], wait=800, label='건너뛰기')
    p.pg.wait_for_timeout(1500)
    s2 = state(p)
    print('BATTLE STATE', json.dumps(s2, ensure_ascii=False), flush=True)
    p.shot('14_battle')

    # 전투 중 이탈 → 새로고침 → 복구 창
    p.pg.reload(wait_until='load')
    p.pg.wait_for_timeout(2600)
    for _ in range(2):
        s = p.find_text('건너뛰기', sel='button')
        if not s:
            break
        p.tap_xy(s['x'], s['y'], wait=700, label='skip')
    if p.pg.evaluate("()=>!!document.getElementById('btn-continue')"):
        p.tap_sel('#btn-continue', wait=2600, label='이어하기')
    p.pg.wait_for_timeout(1500)
    # 특전 영웅 창 등이 먼저 뜨면 닫고 복구 창을 찾는다
    for _ in range(4):
        t = q.modal_text(p)
        if '병력만 회수' in t or '이어하기' in t and '전투' in t:
            break
        if '특전 영웅' in t:
            q.tap_last(p, '모두 제외', 800); q.tap_last(p, '참전 확정', 1600)
        elif t:
            break
        p.pg.wait_for_timeout(1200)
    txt = q.modal_text(p)
    print('RECOVER MODAL:', txt[:420].replace('\n', ' | '), flush=True)
    print('BTNS', json.dumps([b['t'][:20] for b in q.modal_buttons(p)], ensure_ascii=False), flush=True)
    p.shot('15_recover')
    before = state(p)
    print('BEFORE RECOVER', json.dumps(before, ensure_ascii=False), flush=True)
    if '병력만 회수' in txt:
        q.tap_last(p, '병력만 회수', 2600)
        p.pg.wait_for_timeout(1800)
        after = state(p)
        print('AFTER RECOVER', json.dumps(after, ensure_ascii=False), flush=True)
        print('TOAST', p.pg.evaluate("()=>{const t=document.getElementById('toast'); return t&&!t.hidden?t.innerText:''}"), flush=True)
        p.shot('16_after_recover')
    else:
        print('NO 병력만 회수 in modal', flush=True)
    p.report('march-recover')
    q.save_state(ctx)
    br.close()
