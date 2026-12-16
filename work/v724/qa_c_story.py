#!/usr/bin/env python3
"""v7.24 QA-C — 열전 2막 1화(야전) 수동 실플레이: 때릴 때 카메라가 공격자·피격자를 잡는가
   + 열전에서는 [군량] 버튼이 그대로 남아 있는가(본편만 숨겼는지 확인).

390×844 순수 손클릭 — 앱 함수는 부르지 않고, 상태는 읽기 전용으로만 읽는다.
"""
import json
import os
import sys
import time

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h

V = os.environ.get('VQ', '294')
URL_ADMIN = f'http://127.0.0.1:{h.PORT}/index.html?v={V}&admin=1'
CH = os.environ.get('CH', 'yan_01')

STATE = """() => {
  const d = window.SKBattle && SKBattle.debug; const B = d && d.battle;
  const item = document.querySelector('#battle-actions .act.item');
  const rf = item ? item.getBoundingClientRect() : null;
  return {
    turn: B ? B.turn : null, phase: B ? B.phase : null, over: B ? B.over : null, busy: d ? d.busy : null,
    sel: B && B.sel ? B.sel.name : null,
    cam: d ? d.camInfo : null,
    item: item ? { hidden: !!item.hidden, w: Math.round(rf.width), h: Math.round(rf.height), t: item.innerText.trim(),
                   d: getComputedStyle(item).display } : null,
    units: B ? B.units.map((u) => ({ n: u.name, side: u.side, alive: !!u.alive, acted: !!u.acted, moved: !!u.movedThisTurn,
      x: u.x, y: u.y, items: u.items, hp: Math.round(u.hp), maxHp: Math.round(u.maxHp) })) : [],
    hits: B ? (B.lastHits || []).slice(-6) : [],
    feed: (() => { const f = document.getElementById('battle-feed'); return f ? f.innerText.replace(/\\n/g, ' | ').slice(-200) : ''; })(),
    modal: (() => { const ms = [...document.querySelectorAll('#modal-root .modal-layer')]; const m = ms[ms.length - 1]; return m ? m.innerText.replace(/\\n/g, ' | ').slice(0, 60) : ''; })(),
  };
}"""

SCR = """(names) => {
  const d = window.SKBattle && SKBattle.debug; const B = d && d.battle; if (!B) return {};
  const c = document.getElementById('battle-canvas'); const r = c.getBoundingClientRect();
  const out = {};
  names.forEach((n) => { const s = d.screenOf(n); if (s) out[n] = { x: Math.round(r.left + s.x), y: Math.round(r.top + s.y) }; });
  return out;
}"""

REACH = """(name) => {
  const d = window.SKBattle && SKBattle.debug; const B = d.battle;
  const r = d.reach(name); if (!r) return null;
  const cv = document.getElementById('battle-canvas'); const cb = cv.getBoundingClientRect();
  const u = B.units.find(o => o.name === name);
  const foes = B.units.filter(o => o.side !== u.side && o.alive);
  let best = null;
  r.tiles.forEach((k) => {
    const q = k.split(',').map(Number);
    if (B.units.some(o => o.alive && o.x === q[0] && o.y === q[1])) return;
    const s = d.tileScreen(q[0], q[1]); if (!s) return;
    const px = cb.left + s.x, py = cb.top + s.y;
    if (px < 16 || px > 374 || py < 120 || py > 690) return;
    const foe = Math.min.apply(null, foes.map(o => Math.abs(o.x - q[0]) + Math.abs(o.y - q[1])));
    if (!best || foe < best.foe) best = { x: Math.round(px), y: Math.round(py), foe: foe, tx: q[0], ty: q[1] };
  });
  return best;
}"""

FORECAST = """() => {
  const ms = [...document.querySelectorAll('#modal-root .modal-layer')];
  const m = ms[ms.length - 1];
  if (!m) return null;
  const b = [...m.querySelectorAll('button')].find((e) => /공격!/.test(e.innerText));
  const r = b ? b.getBoundingClientRect() : null;
  return { t: m.innerText.replace(/\\n/g, ' | ').slice(0, 90),
           btn: r ? { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) } : null };
}"""


def frame_ok(a, b, w=390, hh=844):
    if not a or not b:
        return False, None
    mx, my = (a['x'] + b['x']) / 2, (a['y'] + b['y']) / 2
    inside = all(0 <= p['x'] <= w and 0 <= p['y'] <= hh for p in (a, b))
    centered = (40 <= mx <= 350) and (150 <= my <= 600)
    return inside and centered, {'mx': round(mx), 'my': round(my)}


def enter_story(p):
    for _ in range(4):
        r = h.find(p, '건너뛰기')
        if not r:
            break
        p.mouse.click(r[0]['x'], r[0]['y']); time.sleep(0.8)
    h.tap(p, '새로 시작', 2.8); h.close_modal(p)
    h.tap_sel(p, '#sc-story-yan', 2.8, '2막 카드'); time.sleep(1.0)
    for _ in range(3):
        if not h.modal(p)['text']:
            break
        h.tap(p, '닫기', 0.9)
    p.evaluate("(ch)=>{const e=document.querySelector('.sy-ch-go[data-ch=\"'+ch+'\"]'); if(e) e.scrollIntoView({block:'center'});}", CH)
    h.tap_sel(p, f'.sy-ch-go[data-ch="{CH}"]', 1.2, CH)
    for _ in range(24):
        time.sleep(0.4)
        if '출진' in h.modal(p)['text']:
            break
    bt = p.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')];const m=ms[ms.length-1];
      if(!m) return null; const b=[...m.querySelectorAll('.modal-actions button')].find(e=>/출진/.test(e.innerText));
      if(!b) return null; const r=b.getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2, t:b.innerText};}""")
    print('  브리핑 출진:', bt and bt['t'], flush=True)
    if bt:
        p.mouse.click(bt['x'], bt['y']); time.sleep(2.4)
    sk = p.evaluate("""()=>{const e=document.querySelector('#battle-overlay .intro-skip'); if(!e) return null; const r=e.getBoundingClientRect(); return r.width>2?{x:r.left+r.width/2,y:r.top+r.height/2}:null;}""")
    if sk:
        p.mouse.click(sk['x'], sk['y']); time.sleep(0.8)
    for _ in range(12):
        btn = p.evaluate("""()=>{const ms=[...document.querySelectorAll('#modal-root .modal-layer')]; const m=ms[ms.length-1]; if(!m) return null;
          const b=[...m.querySelectorAll('button')].filter(x=>x.getBoundingClientRect().width>2); if(!b.length) return null;
          const r=b[b.length-1].getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2,t:b[b.length-1].innerText.trim().slice(0,12)};}""")
        if not btn:
            break
        p.mouse.click(btn['x'], btn['y']); time.sleep(0.5)


def wait_ally(p):
    for _ in range(120):
        st = p.evaluate(STATE)
        if st['over']:
            return st
        if st['phase'] == 'ally' and not st['busy']:
            return st
        time.sleep(0.2)
    return p.evaluate(STATE)


def main():
    h.serve()
    with sync_playwright() as pw:
        br, p, errs, bad = h.new_page(pw, URL_ADMIN)
        enter_story(p)
        s = p.evaluate(STATE)
        print('  ⓪ 전장 turn=%s phase=%s cam=%s' % (s['turn'], s['phase'], s['cam']), flush=True)
        print('  ① [군량] 버튼(열전)', json.dumps(s['item'], ensure_ascii=False), flush=True)
        h.shot(p, 'd1_story_battle')

        checks = []
        enemy_log = []
        for turn_i in range(10):
            st = wait_ally(p)
            if st['over']:
                break
            for _ in range(8):
                st = p.evaluate(STATE)
                if st['modal']:
                    h.close_modal(p); time.sleep(0.4)
                    st = p.evaluate(STATE)
                if st['over'] or st['phase'] != 'ally':
                    break
                mine = [u for u in st['units'] if u['side'] == 'ally' and u['alive'] and not u['acted']]
                foes = [u for u in st['units'] if u['side'] == 'enemy' and u['alive']]
                if not mine or not foes:
                    break
                sc = p.evaluate(SCR, [u['n'] for u in mine] + [u['n'] for u in foes])
                pair = None
                for u in mine:
                    for f in foes:
                        if abs(u['x'] - f['x']) + abs(u['y'] - f['y']) <= 1 and sc.get(u['n']) and sc.get(f['n']):
                            pair = (u, f); break
                    if pair:
                        break
                if pair and len(checks) < 3:
                    u, f = pair
                    pre = p.evaluate(STATE)
                    h.shot(p, f'd2_before_attack_{len(checks)}')
                    p.mouse.click(sc[u['n']]['x'], sc[u['n']]['y'])
                    time.sleep(0.6)
                    # 지도를 손으로 끌어 카메라를 다른 곳으로 치워 둔다 (제보 상황 재현)
                    p.mouse.move(200, 380)
                    p.mouse.down()
                    p.mouse.move(80, 250, steps=8)
                    p.mouse.up()
                    time.sleep(0.5)
                    pan = p.evaluate(STATE)
                    print('    끌어서 카메라 치움 cam=%s (전 %s)' % (pan['cam'], pre['cam']), flush=True)
                    h.shot(p, f'd2b_panned_{len(checks)}')
                    h.tap_sel(p, '#battle-actions .act.atk', 0.6, '공격')
                    near2 = p.evaluate(SCR, [f['n']])
                    n0 = len(p.evaluate(STATE)['hits'])
                    tgt = near2.get(f['n']) or sc[f['n']]
                    p.mouse.click(tgt['x'], tgt['y'])
                    time.sleep(0.9)
                    mg = p.evaluate(FORECAST)
                    print('    전투 예고:', (mg or {}).get('t'), flush=True)
                    if not (mg and mg.get('btn')):
                        # 열전 대사·복병 안내 창이 먼저 뜰 수 있다 — 닫고 한 번 더
                        h.close_modal(p)
                        time.sleep(0.5)
                        near3 = p.evaluate(SCR, [f['n']])
                        tgt3 = near3.get(f['n']) or sc[f['n']]
                        h.tap_sel(p, '#battle-actions .act.atk', 0.5, '공격(재)')
                        p.mouse.click(tgt3['x'], tgt3['y'])
                        time.sleep(0.9)
                        mg = p.evaluate(FORECAST)
                        print('    전투 예고(재):', (mg or {}).get('t'), flush=True)
                    if mg and mg.get('btn'):
                        p.mouse.click(mg['btn']['x'], mg['btn']['y'])
                        time.sleep(0.35)
                    rec = None
                    t1 = time.time()
                    while time.time() - t1 < 6:
                        stx = p.evaluate(STATE)
                        if len(stx['hits']) > n0:
                            scr2 = p.evaluate(SCR, [u['n'], f['n']])
                            ok, mid = frame_ok(scr2.get(u['n']), scr2.get(f['n']))
                            rec = {'hit': stx['hits'][-1], 'pan_cam': pan['cam'], 'cam': stx['cam'],
                                   'unit': scr2.get(u['n']), 'foe': scr2.get(f['n']), 'mid': mid, 'ok': ok}
                            break
                        time.sleep(0.07)
                    print('  ⓐ 아군 타격 %s→%s: %s' % (u['n'][:8], f['n'][:8], json.dumps(rec, ensure_ascii=False)), flush=True)
                    h.shot(p, f'd3_hit_{len(checks)}')
                    if rec:
                        checks.append(rec)
                        continue
                    h.close_modal(p)
                    time.sleep(0.6)
                # 인접한 적이 없다 — 걸어간다
                u = mine[0]
                if not sc.get(u['n']):
                    break
                p.mouse.click(sc[u['n']]['x'], sc[u['n']]['y'])
                time.sleep(0.6)
                tp = p.evaluate(REACH, u['n'])
                if tp and (tp['tx'] != u['x'] or tp['ty'] != u['y']):
                    p.mouse.click(tp['x'], tp['y'])
                    time.sleep(1.7)
                    st2 = p.evaluate(STATE)
                    uu = [x for x in st2['units'] if x['n'] == u['n']][0]
                    print('  걷기 %s → 칸(%s,%s) cam=%s' % (u['n'][:8], uu['x'], uu['y'], st2['cam']), flush=True)
                h.tap(p, '대기', 0.7, quiet=True)
            st = p.evaluate(STATE)
            if st['over']:
                break
            # 적군 턴 전에 카메라를 반대쪽으로 끌어 둔다 (적이 때릴 때 따라오는지)
            p.mouse.move(120, 300)
            p.mouse.down()
            p.mouse.move(320, 560, steps=8)
            p.mouse.up()
            time.sleep(0.4)
            panE = p.evaluate(STATE)
            print('    적군 턴 전 카메라', panE['cam'], flush=True)
            h.tap_sel(p, '#btn-end-turn', 0.35, '턴 종료')
            last = st['hits'][-1] if st['hits'] else None
            t0 = time.time()
            while time.time() - t0 < 22:
                st = p.evaluate(STATE)
                if st['hits'] and st['hits'][-1] != last:
                    last = st['hits'][-1]
                    nm = [last['a'], last['d']]
                    scr = p.evaluate(SCR, nm)
                    ok, mid = frame_ok(scr.get(nm[0]), scr.get(nm[1]))
                    enemy_log.append({'hit': last, 'pan_cam': panE['cam'], 'cam': st['cam'], 'mid': mid, 'ok': ok})
                    print('  ⓑ 적군 타격 %s→%s dmg %s pan_cam=%s → cam=%s mid=%s ok=%s' % (nm[0][:8], nm[1][:8], last['dmg'], panE['cam'], st['cam'], mid, ok), flush=True)
                    h.shot(p, f'd4_enemy_hit_{len(enemy_log)}')
                if st['over'] or (st['phase'] == 'ally' and not st['busy']):
                    break
                time.sleep(0.1)
            print('  T%s 끝 — 아군 타격 %s건 · 적군 타격 %s건' % (st['turn'], len(checks), len(enemy_log)), flush=True)
            if len(checks) >= 2 and len(enemy_log) >= 3:
                break

        ok_a = sum(1 for c in checks if c['ok'])
        ok_e = sum(1 for c in enemy_log if c['ok'])
        print('  결과: 아군 수동 타격 카메라 %s/%s · 적군 타격 카메라 %s/%s' % (ok_a, len(checks), ok_e, len(enemy_log)), flush=True)
        h.shot(p, 'd5_final')
        print('  가로넘침', h.overflow(p), flush=True)
        print('  errs', errs[:6], 'bad', bad[:6], flush=True)
        br.close()


if __name__ == '__main__':
    main()
