#!/usr/bin/env python3
"""진단(읽기 전용): 승리 직후 상태와 다음 달 예고 차이의 원인 확인."""
import json, sys, time, os
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h

URL = f'http://127.0.0.1:{h.PORT}/index.html?v=295&admin=1'


def modal_click(p, rx, wait=1.2):
    b = p.evaluate("""(re) => {
      const ms=[...document.querySelectorAll('#modal-root .modal-layer')]; const m=ms[ms.length-1]; if(!m) return null;
      const bs=[...m.querySelectorAll('button')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>2&&r.height>2;});
      const b=bs.find(e=>new RegExp(re).test(e.innerText.trim()));
      if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2, y:r.top+r.height/2, t:b.innerText.trim()};
    }""", rx)
    if b: p.mouse.click(b['x'], b['y']); time.sleep(wait)
    return b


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
        h.tap_sel(p, '.city-commands .cmd[data-grp="military"]', 1.2, '군사')
        h.tap_sel(p, '#modal-root .grp-row[data-k="sortie"]', 1.4, '출진')
        time.sleep(0.6)
        h.tap_sel(p, '#map-pick-bar .pk-list .pk-card[data-id="xiaopei"]', 1.8, '편성')
        time.sleep(0.5)
        h.tap(p, '출진!', 1.8); time.sleep(0.5); h.close_modal(p); time.sleep(0.5)
        if h.box(p, '#btn-city-next'): h.tap_sel(p, '#btn-city-next', 1.5, '다음 달(성)')
        else: h.tap_sel(p, '#btn-next-month', 1.5, '다음 달')
        h.tap(p, '다음 달 ▶', 2.6)
        modal_click(p, '공성전 시작', 2.4)
        for _ in range(3):
            if h.tap(p, '건너뛰기', 1.0, quiet=True): break
            time.sleep(0.5)
        time.sleep(1.2)
        el = p.evaluate("""()=>{const e=document.getElementById('btn-auto-settle'); const r=e.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2};}""")
        p.mouse.click(el['x'], el['y']); time.sleep(0.7); modal_click(p, '자동 결산', 1.0)
        for _ in range(150):
            s = p.evaluate("()=>{const d=window.SKBattle&&SKBattle.debug; const B=d&&d.battle; return B?{over:!!B.over}:{noB:true};}")
            if s.get('noB') or s.get('over'): break
            time.sleep(0.2)
        time.sleep(0.6)
        modal_click(p, '지도로', 1.6)
        for _ in range(4):
            if h.modal(p)['text']: modal_click(p, '계속|확인|닫기', 1.0)
            else: break
        # 승리 직후 상태 (읽기 전용)
        st = p.evaluate("""()=>{const s=SK.state; const c=(id)=>{const x=s.cities[id]; return x?{own:x.owner,gold:Math.round(x.gold),food:Math.round(x.food),troops:Math.round(x.troops),gov:x.governor,adv:x.advisor,auto:x.auto,slots:(x.slots||[]).map(z=>z.key+':'+(z.lv||0)).join(','),agri:x.agri,comm:x.comm,loyal:x.loyalty}:null;};
          const fc=(id)=>({gold:(SK.cityMonthForecast(id)||{}).goldNet, food:(SK.cityMonthForecast(id)||{}).foodNet, tax:(SK.cityMonthForecast(id)||{}).tax, market:(SK.cityMonthForecast(id)||{}).market, upkeep:(SK.cityMonthForecast(id)||{}).upkeep, payroll:(SK.cityMonthForecast(id)||{}).payroll, farm:(SK.cityMonthForecast(id)||{}).farm});
          const gv=(id)=>{const x=s.cities[id]; const g=s.heroes.find(z=>z.uid===x.governor); return g?g.name:null;};
          return {capital:s.playerCapital, capitalAuto:s.capitalAuto, month:s.month, turn:s.turn,
            chenliu:c('chenliu'), xiaopei:c('xiaopei'),
            govChen:gv('chenliu'), govXia:gv('xiaopei'),
            heroes: s.heroes.map(z=>({n:z.name, city:z.city, acted:!!z.actedThisMonth})).slice(0, 18),
            eco: SK.econForecast(s), fcChen: fc('chenliu'), fcXia: fc('xiaopei')};}""")
        print('AFTER WIN STATE:', json.dumps(st, ensure_ascii=False)[:2600], flush=True)
        # 다음 달 → 월정산 결과
        if h.box(p, '#btn-city-next'): h.tap_sel(p, '#btn-city-next', 1.5, '다음 달(성)')
        else: h.tap_sel(p, '#btn-next-month', 1.5, '다음 달')
        h.tap(p, '다음 달 ▶', 2.8)
        rep = p.evaluate("""()=>{const e=document.querySelector('.month-report'); return e?{sum:e.querySelector('.mr-sum').innerText.replace(/\\n/g,' | '), rows:[...e.querySelectorAll('.mr-row')].map(r=>r.innerText.replace(/\\n/g,' ')).slice(0,16)}:null;}""")
        print('REPORT:', json.dumps(rep, ensure_ascii=False)[:1800], flush=True)
        print('errs', errs[:3], 'bad', bad[:3])
        br.close()

if __name__ == '__main__':
    main()
