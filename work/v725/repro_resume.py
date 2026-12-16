#!/usr/bin/env python3
"""소패 공성전 도중 새로고침 → 이어하기/자동결산 복구 경로 확인."""
import json, os, sys, time
from playwright.sync_api import sync_playwright
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h

URL = f'http://127.0.0.1:{h.PORT}/index.html?v=295&admin=1'
VIEW = """() => {
  const d = window.SKBattle && SKBattle.debug; const B = d && d.battle;
  const ms = [...document.querySelectorAll('#modal-root .modal-layer')]; const m = ms[ms.length - 1];
  return { hasB: !!B, turn: B ? B.turn : null, phase: B ? B.phase : null, over: B ? B.over : null,
    gates: B ? (B.gates || []).map(g => Math.round(g.hp)) : [], busy: d ? d.busy : null,
    modal: m ? m.innerText.replace(/\\n/g, ' | ').slice(0, 200) : '',
    btns: m ? [...m.querySelectorAll('button')].map(b => b.innerText.replace(/\\n/g, ' ').trim()).filter(t => t) : [] };
}"""

def click_modal(p, re_):
    return p.evaluate("""(re) => {
      const ms=[...document.querySelectorAll('#modal-root .modal-layer')]; const m=ms[ms.length-1]; if(!m) return null;
      const b=[...m.querySelectorAll('button')].find(e=>new RegExp(re).test(e.innerText)); if(!b) return null;
      const r=b.getBoundingClientRect(); if(r.width<2) return null;
      return {x:r.left+r.width/2, y:r.top+r.height/2, t:b.innerText.trim()};
    }""", re_)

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
            time.sleep(0.5)
        if not h.box(p, '.city-commands .cmd[data-grp="military"]'):
            h.open_city(p); h.close_modal(p); time.sleep(0.8)
        h.tap_sel(p, '.city-commands .cmd[data-grp="military"]', 1.3, '군사')
        h.tap_sel(p, '#modal-root .grp-row[data-k="sortie"]', 1.6, '출진')
        time.sleep(0.8)
        h.tap_sel(p, '#map-pick-bar .pk-list .pk-card[data-id="xiaopei"]', 2.2, '소패')
        h.tap(p, '출진!', 2.0); time.sleep(0.8); h.close_modal(p); time.sleep(0.6)
        if h.box(p, '#btn-city-next'): h.tap_sel(p, '#btn-city-next', 2.2, '다음 달(성)')
        else: h.tap_sel(p, '#btn-next-month', 2.2, '다음 달(지도)')
        h.tap(p, '다음 달 ▶', 3.0)
        h.tap(p, '공성전 시작', 3.0)
        for _ in range(3):
            if h.tap(p, '건너뛰기', 1.2, quiet=True): break
            time.sleep(0.6)
        time.sleep(1.2)
        # 한 턴 수동 종료
        h.tap_sel(p, '#btn-end-turn', 0.4, '턴 종료')
        time.sleep(1.5)
        print('before reload:', p.evaluate(VIEW), flush=True)
        # 새로고침
        p.reload(wait_until='load'); time.sleep(2.5)
        print('after reload title?', p.evaluate("()=>{const b=document.getElementById('btn-continue'); return b?b.innerText:null}"), flush=True)
        h.shot(p, 'r0_after_reload')
        # 이어하기(표지) 클릭
        cont = h.find(p, '이어하기')
        print('continue btns:', cont[:2], flush=True)
        if cont:
            p.mouse.click(cont[0]['x'], cont[0]['y']); time.sleep(2.6)
        h.shot(p, 'r1_resume_prompt')
        s = p.evaluate(VIEW)
        print('resume prompt:', s['modal'][:160], s['btns'], flush=True)
        b = click_modal(p, '자동 결산')
        print('click auto settle in prompt:', b, flush=True)
        if b:
            p.mouse.click(b['x'], b['y']); time.sleep(1.5)
        for i in range(40):
            s = p.evaluate(VIEW)
            if s['over'] or (s['modal'] and ('승리' in s['modal'] or '패배' in s['modal'])):
                print('result:', s['turn'], s['gates'], s['modal'][:140], flush=True)
                h.shot(p, 'r2_result')
                break
            if i % 5 == 0: print(f'  +{i*0.5:.1f}s', {k: s[k] for k in ('hasB','turn','phase','over','gates','busy')}, flush=True)
            time.sleep(0.5)
        else:
            print('NO RESULT', p.evaluate(VIEW), flush=True)
        print('errs', errs[:5], 'bad', bad[:5])
        br.close()

if __name__ == '__main__':
    main()
