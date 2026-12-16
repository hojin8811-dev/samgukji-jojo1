#!/usr/bin/env python3
"""v7.25 최종 검수 A — 조조군 1막: ②출진 카드 ③수치 대조 ①소패 공성 자동결산 ④회복 한도.
   모든 진행은 390×844 순수 손클릭. 상태는 읽기 전용(DOM·SKBattle.debug)만 본다."""
import json, os, re, sys, time
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h

URL = f'http://127.0.0.1:{h.PORT}/index.html?v=295&admin=1'
OUT = {}


def num(s):
    if s is None: return None
    s = str(s).replace(',', '').replace('−', '-').replace('＋', '+').replace('–', '-')
    m = re.search(r'[-+]?\d+(?:\.\d+)?', s)
    return float(m.group()) if m else None


def modal_click(p, rx, wait=1.2):
    b = p.evaluate("""(re) => {
      const ms=[...document.querySelectorAll('#modal-root .modal-layer')]; const m=ms[ms.length-1]; if(!m) return null;
      const bs=[...m.querySelectorAll('button')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>2&&r.height>2;});
      const b=bs.find(e=>new RegExp(re).test(e.innerText.trim())) || bs.find(e=>new RegExp(re).test(e.getAttribute('aria-label')||''));
      if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2, y:r.top+r.height/2, t:b.innerText.trim().replace(/\\s+/g,' ')};
    }""", rx)
    if b:
        print('  MODAL TAP', b, flush=True)
        p.mouse.click(b['x'], b['y']); time.sleep(wait)
    return b


def clear_modals(p, maxn=5):
    for _ in range(maxn):
        t = h.modal(p)['text']
        if not t: return
        b = modal_click(p, '계속|확인|거절|닫기|나중에|보류|지도로', 1.0)
        if not b:
            h.close_modal(p); time.sleep(0.4)
        time.sleep(0.3)


def read_hud(p):
    return p.evaluate("""()=>{
      const q=(s)=>{const e=document.querySelector(s); return e?e.innerText.replace(/\\s+/g,' ').trim():null;};
      return {gold:q('#map-gold'), food:q('#map-food'), troops:q('#map-troops'), date:q('#map-date'),
        ecoG:q('#eco-gold'), ecoF:q('#eco-food'),
        cGold:q('#city-gold'), cGoldT:q('#city-gold-total'), cFood:q('#city-food'), cFoodT:q('#city-food-total'), cTroops:q('#city-troops'),
        info:q('#city-info .ci-grid'), month:q('#city-info .ci-month'),
        screen:(document.querySelector('.screen.active')||{}).id }; }""")


def measure_cards(p):
    return p.evaluate("""()=>[...document.querySelectorAll('#map-pick-bar .pk-list .pk-card')].map(c=>{
      const r=c.getBoundingClientRect();
      const kids=[...c.querySelectorAll('b, span, em')].map(e=>{const k=e.getBoundingClientRect(); const st=getComputedStyle(e);
        return {t:e.innerText, l:Math.round(k.left), r:Math.round(k.right), w:Math.round(k.width), h:Math.round(k.height),
          clip: e.scrollWidth>e.clientWidth+1 || e.scrollHeight>e.clientHeight+1, ws:st.whiteSpace};});
      return {id:c.dataset.id, reco:c.classList.contains('reco'), text:c.innerText.replace(/\\n/g,' | '),
        box:[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)],
        clip:c.scrollWidth>c.clientWidth+1||c.scrollHeight>c.clientHeight+1, kids};})""")


def main():
    h.serve()
    with sync_playwright() as pw:
        br, p, errs, bad = h.new_page(pw, URL)
        h.enter_game(p, faction='조조군')
        for _ in range(4):
            if h.box(p, '.city-commands .cmd[data-grp="military"]'): break
            mt = h.modal(p)['text']
            if '참전' in mt: h.tap(p, '참전 확정', 1.0)
            elif mt: h.close_modal(p)
            time.sleep(0.45)
        if not h.box(p, '.city-commands .cmd[data-grp="military"]'):
            h.open_city(p); h.close_modal(p); time.sleep(0.8)
        # ── 출진 카드 (②) ── 정찰 소패
        h.tap_sel(p, '.city-commands .cmd[data-grp="diplomacy"]', 1.2, '외교·계략')
        h.tap(p, '정찰', 1.4)
        time.sleep(0.6)
        pt = p.evaluate("""()=>{const el=document.querySelector('.marker.pickable[data-id="xiaopei"] .m-hit'); if(!el) return null; const r=el.getBoundingClientRect();
          for (let y=r.top+1; y<r.bottom; y+=2) for (let x=r.left+1; x<r.right; x+=2) { const t=document.elementFromPoint(x,y); const m=t&&t.closest?t.closest('.marker'):null;
            if (m && m.dataset.id==='xiaopei' && m.classList.contains('pickable')) return {x:Math.round(x), y:Math.round(y)}; } return null; }""")
        assert pt, '소패 마커 없음'
        p.mouse.click(pt['x'], pt['y']); time.sleep(0.9)
        n = p.evaluate("""()=>{const b=document.querySelector('.target-card[data-uid]'); if(!b) return null; b.scrollIntoView({block:'center'}); const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
        if n: p.mouse.click(n['x'], n['y']); time.sleep(1.1)
        for _ in range(4):
            if not h.modal(p)['text']: break
            h.close_modal(p); time.sleep(0.35)
        if not h.box(p, '.city-commands .cmd[data-grp="military"]'):
            r = h.find(p, '내 본성')
            if r: p.mouse.click(r[0]['x'], r[0]['y']); time.sleep(2.0)
        # ③ 기준: 성 화면 수치
        hud0 = read_hud(p)
        print('HUD0:', json.dumps(hud0, ensure_ascii=False), flush=True)
        OUT['hud_before'] = hud0
        h.shot(p, 'v725_01_city_before')
        h.tap_sel(p, '.city-commands .cmd[data-grp="military"]', 1.1, '군사')
        h.tap_sel(p, '#modal-root .grp-row[data-k="sortie"]', 1.4, '출진')
        time.sleep(0.6)
        cards = measure_cards(p)
        print('CARDS:', json.dumps(cards, ensure_ascii=False)[:1200], flush=True)
        OUT['cards'] = cards
        h.shot(p, 'v725_02_sortie_cards')
        # 소패 카드 클릭 → 편성
        h.tap_sel(p, '#map-pick-bar .pk-list .pk-card[data-id="xiaopei"]', 1.8, '편성 열기')
        time.sleep(0.6)
        dp = p.evaluate("""()=>({risk:(document.querySelector('#dp-risk')||{}).innerText||'', avail:(document.getElementById('dp-avail')||{}).innerText,
          cost:(document.getElementById('dp-cost')||{}).innerText, supply:(document.getElementById('dp-supply')||{}).innerText,
          left:(document.getElementById('dp-left')||{}).innerText, units:(document.getElementById('dp-units')||{}).innerText,
          body:(document.querySelector('#modal-root .modal-layer .modal')||{}).innerText||''})""")
        print('DEPLOY:', json.dumps({k:v for k,v in dp.items() if k!='body'}, ensure_ascii=False), flush=True)
        print('DEPLOY body head:', dp['body'][:500].replace('\n',' | '), flush=True)
        OUT['deploy'] = {k:v for k,v in dp.items() if k!='body'}
        h.shot(p, 'v725_03_deploy')
        # 출진! → 닫기 → 다음 달
        h.tap(p, '출진!', 1.8); 
        # keepOpen: modal stays; close via 돌아가기? after 출진! maybe modal closes automatically? handle
        time.sleep(0.6)
        if h.modal(p)['text']:
            h.close_modal(p); time.sleep(0.6)
        # 출진 직후 자원: 성 화면 다시 읽기 (보급 차감 확인)
        if not h.box(p, '.city-commands .cmd[data-grp="military"]'):
            r = h.find(p, '내 본성')
            if r: p.mouse.click(r[0]['x'], r[0]['y']); time.sleep(1.6)
        hud1 = read_hud(p)
        print('HUD after 출진:', json.dumps(hud1, ensure_ascii=False), flush=True)
        OUT['hud_after_launch'] = hud1
        # 다음 달
        if h.box(p, '#btn-city-next'): h.tap_sel(p, '#btn-city-next', 1.6, '다음 달(성)')
        else: h.tap_sel(p, '#btn-next-month', 1.6, '다음 달(지도)')
        h.tap(p, '다음 달 ▶', 2.6)
        arr = h.modal(p)['text']
        print('ARRIVE:', arr[:220].replace('\n',' | '), flush=True)
        OUT['arrive'] = arr
        h.shot(p, 'v725_04_arrive')
        # 공성전 시작 (요격전이면 처리)
        ok = modal_click(p, '공성전 시작', 2.6)
        if not ok:
            b = modal_click(p, '길목에서 맞아친다', 2.2)
            if b:
                # 요격전: 자동 결산으로 넘김
                ovr = p.evaluate("""()=>{const e=document.querySelector('#battle-overlay .intro-settle'); if(!e) return null; const r=e.getBoundingClientRect(); return r.width>2?{x:r.left+r.width/2,y:r.top+r.height/2}:null;}""")
                if ovr: p.mouse.click(ovr['x'], ovr['y'])
                else:
                    el = p.evaluate("""()=>{const e=document.getElementById('btn-auto-settle'); if(!e||e.hidden) return null; const r=e.getBoundingClientRect(); return r.width>2?{x:r.left+r.width/2,y:r.top+r.height/2}:null;}""")
                    if el:
                        p.mouse.click(el['x'], el['y']); time.sleep(0.7); modal_click(p, '자동 결산', 0.8)
                for _ in range(120):
                    s = p.evaluate("()=>{const d=window.SKBattle&&SKBattle.debug; const B=d&&d.battle; return B?{over:!!B.over}:{noB:true};}")
                    if s.get('noB') or s.get('over'): break
                    time.sleep(0.25)
                modal_click(p, '성으로 공격한다', 2.2)
                modal_click(p, '공성전 시작', 2.6)
        # 전장 HUD
        for _ in range(3):
            if h.tap(p, '건너뛰기', 1.0, quiet=True): break
            time.sleep(0.5)
        time.sleep(1.4)
        hud = p.evaluate("""()=>({ally:(document.getElementById('count-ally')||{}).innerText, enemy:(document.getElementById('count-enemy')||{}).innerText,
          turn:(document.getElementById('battle-turn')||{}).innerText, name:(document.getElementById('battle-name')||{}).innerText,
          gateHp:(window.SKBattle&&SKBattle.debug&&SKBattle.debug.battle)?(SKBattle.debug.battle.gates||[]).map(g=>Math.round(g.hp)):null,
          units:(window.SKBattle&&SKBattle.debug&&SKBattle.debug.battle)?SKBattle.debug.battle.units.map(u=>({n:u.name,s:u.side,hp:Math.round(u.hp),mx:Math.round(u.maxHp),x:u.x,y:u.y})):null})""")
        print('BATTLE HUD:', json.dumps(hud, ensure_ascii=False)[:900], flush=True)
        OUT['battle_hud'] = {k:hud[k] for k in ('ally','enemy','turn','name','gateHp')}
        h.shot(p, 'v725_05_battle_entry')
        # 자동 결산 (버튼 → 확인 → 실행)
        el = p.evaluate("""()=>{const e=document.getElementById('btn-auto-settle'); if(!e) return null; const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,hidden:e.hidden};}""")
        print('auto-settle btn:', el, flush=True)
        p.mouse.click(el['x'], el['y']); time.sleep(0.8)
        conf = h.modal(p)['text']
        print('CONFIRM:', conf[:200].replace('\n',' | '), flush=True)
        OUT['settle_confirm'] = conf
        modal_click(p, '^자동 결산$|자동 결산', 1.0)
        t0 = time.time(); last = -1
        while time.time() - t0 < 60:
            st = p.evaluate("""()=>{const d=window.SKBattle&&SKBattle.debug; const B=d&&d.battle; if(!B) return {noB:true};
              return {turn:B.turn, phase:B.phase, over:!!B.over,
                gates:(B.gates||[]).map(g=>({row:g.row,hp:Math.round(g.hp),maxHp:Math.round(g.maxHp)})),
                hits:B.allyHits||0, gateStall:B._gateStall||0, noHit:B._noHitTurns||0, push:!!B._siegePush,
                units:B.units.map(u=>({n:u.name,side:u.side,alive:!!u.alive,hp:Math.round(u.hp),mx:Math.round(u.maxHp),heal:Math.round(u.healSpent||0)})),
                lastHits:(B.lastHits||[]).slice(-6)}; }""")
            if st.get('noB'): break
            if st['turn'] != last:
                last = st['turn']
                print(f"  T{st['turn']} {st['phase']} over={st['over']} gateHP={[g['hp'] for g in st['gates']]} hits={st['hits']} stall={st['gateStall']} noHit={st['noHit']} push={st['push']}", flush=True)
            if st['over']: break
            time.sleep(0.2)
        time.sleep(0.8)
        fin = p.evaluate("""()=>{const d=window.SKBattle&&SKBattle.debug; const B=d&&d.battle;
          return B?{turn:B.turn, over:!!B.over, win:B.win, gates:(B.gates||[]).map(g=>Math.round(g.hp)),
            hits:B.allyHits||0, noHit:B._noHitTurns||0, push:!!B._siegePush,
            units:B.units.filter(u=>u.side==='ally').map(u=>({n:u.name,alive:!!u.alive,hp:Math.round(u.hp),mx:Math.round(u.maxHp),heal:Math.round(u.healSpent||0)})),
            lastHits:(B.lastHits||[]).slice(-6)}:null;}""")
        res_modal = p.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')]; const m=ms[ms.length-1]; return m?{t:m.innerText.replace(/\\n/g,' | ').slice(0,400), bs:[...m.querySelectorAll('.modal-actions button, button.btn')].map(b=>b.innerText.trim().replace(/\\s+/g,' '))}:null;}""")
        print('FINAL:', json.dumps(fin, ensure_ascii=False), flush=True)
        print('RESULT MODAL:', json.dumps(res_modal, ensure_ascii=False)[:500], flush=True)
        OUT['battle_final'] = fin; OUT['result_modal'] = res_modal
        h.shot(p, 'v725_06_autosettle_result')
        # 결과 창 닫기 → 지도/성
        for rx in ('지도로', '계속', '확인', '좋다'):
            if modal_click(p, rx, 1.8): break
        time.sleep(0.6)
        clear_modals(p)
        time.sleep(0.6)
        # 성 화면 열기 → 승리 후 수치 (막는 모달이 있으면 먼저 정리)
        clear_modals(p)
        b = h.tap(p, '내 본성', 2.0)
        if not b: h.open_city(p)
        time.sleep(0.8)
        clear_modals(p)
        if read_hud(p)['screen'] != 'screen-city':
            h.open_city(p); time.sleep(1.5); clear_modals(p)
        hud3 = read_hud(p)
        print('HUD city after win:', json.dumps(hud3, ensure_ascii=False), flush=True)
        OUT['hud_city_after_win'] = hud3
        h.shot(p, 'v725_07_city_after_win')
        # 다음 달 전 예고값 저장
        forecast_before = {'ecoG': hud3['ecoG'], 'ecoF': hud3['ecoF'], 'month': hud3['month'],
          'egTitle': p.evaluate("()=>{const e=document.getElementById('eco-gold'); return e?e.title:null;}"),
          'efTitle': p.evaluate("()=>{const e=document.getElementById('eco-food'); return e?e.title:null;}")}
        print('FORECAST TITLES:', forecast_before['egTitle'], '||', forecast_before['efTitle'], flush=True)
        OUT['forecast_before_month'] = forecast_before
        # 다음 달 → 월정산
        clear_modals(p)
        if h.box(p, '#btn-city-next'): h.tap_sel(p, '#btn-city-next', 1.4, '다음 달(성)')
        else: h.tap_sel(p, '#btn-next-month', 1.4, '다음 달(지도)')
        b = h.tap(p, '다음 달 ▶', 2.8)
        if not b:
            clear_modals(p)
            if h.box(p, '#btn-city-next'): h.tap_sel(p, '#btn-city-next', 1.2, '다음 달(성)a')
            else: h.tap_sel(p, '#btn-next-month', 1.2, '다음 달(지도)a')
            h.tap(p, '다음 달 ▶', 2.8)
        for _ in range(20):
            if p.evaluate("()=>!!document.querySelector('.month-report')"): break
            t = h.modal(p)['text']
            if t and ('외교' in t or '사자' in t):
                modal_click(p, '거절', 1.0); continue
            time.sleep(0.3)
        rep = p.evaluate("""()=>{const e=document.querySelector('.month-report'); if(!e) return null;
          const sum=e.querySelector('.mr-sum')?e.querySelector('.mr-sum').innerText.replace(/\\n/g,' | '):'';
          const mrs=[...e.querySelectorAll('.mr-sum .mrs')].map(d=>({k:(d.querySelector('span')||{}).innerText, v:(d.querySelector('b')||{}).innerText, em:(d.querySelector('em')||{}).innerText}));
          const rows=[...e.querySelectorAll('.mr-row')].map(r=>r.innerText.replace(/\\n/g,' '));
          const modal=(document.querySelector('#modal-root .modal-layer .modal')||{}).innerText||'';
          return {sum, mrs, rows, modalHead:modal.slice(0,260).replace(/\\n/g,' | ')};}""")
        print('REPORT:', json.dumps(rep, ensure_ascii=False)[:1800], flush=True)
        OUT['report'] = rep
        h.shot(p, 'v725_08_month_report')
        # 보고서 닫기
        modal_click(p, '계속|확인', 2.0)
        clear_modals(p)
        hud4 = read_hud(p)
        print('HUD after month:', json.dumps(hud4, ensure_ascii=False), flush=True)
        OUT['hud_after_month'] = hud4
        h.shot(p, 'v725_09_city_after_month')
        # 넘침/오류
        ov = h.overflow(p)
        print('OVERFLOW:', ov, 'ERRS:', errs[:5], 'BAD:', bad[:5], flush=True)
        OUT['overflow'] = ov; OUT['errs'] = errs; OUT['bad'] = bad
        with open('/workspace/samgukji_v663/work/v725/qa_final_a.json','w',encoding='utf-8') as f:
            json.dump(OUT, f, ensure_ascii=False, indent=1)
        br.close()


if __name__ == '__main__':
    main()
