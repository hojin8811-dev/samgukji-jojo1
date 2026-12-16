#!/usr/bin/env python3
"""v7.24 QA-B2 — 1막 소패 공성전 손클릭 실플레이:
   ① [군량] 버튼 없음  ② 성문 앞까지 걸어가 성문 공격 → 카메라가 공격자·성문을 잡는가
   ③ 성벽·망루·궁병이 쏠 때 카메라가 그 지점을 잡는가

390×844 순수 손클릭 — 앱 함수는 부르지 않고 상태는 읽기 전용으로만 읽는다.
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

STATE = """() => {
  const d = window.SKBattle && SKBattle.debug; const B = d && d.battle;
  const item = document.querySelector('#battle-actions .act.item');
  const rf = item ? item.getBoundingClientRect() : null;
  return {
    turn: B ? B.turn : null, phase: B ? B.phase : null, over: B ? B.over : null, busy: d ? d.busy : null,
    cam: d ? d.camInfo : null,
    item: item ? { hidden: !!item.hidden, w: Math.round(rf.width), h: Math.round(rf.height), t: item.innerText.trim(), d: getComputedStyle(item).display } : null,
    units: B ? B.units.map((u) => ({ n: u.name, side: u.side, alive: !!u.alive, acted: !!u.acted, x: u.x, y: u.y, items: u.items, hp: Math.round(u.hp) })) : [],
    gates: B && B.gates ? B.gates.map((g) => ({ hp: Math.round(g.hp), main: !!g.main, tiles: g.tiles })) : [],
    hits: B ? (B.lastHits || []).slice(-6) : [],
    feed: (() => { const f = document.getElementById('battle-feed'); return f ? f.innerText.replace(/\\n/g, ' | ').slice(-160) : ''; })(),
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

REACH_NEAR = """(a) => {
  const name = a[0], gy = a[1], gxc = a[2];
  const d = window.SKBattle && SKBattle.debug; const B = d.battle;
  const r = d.reach(name); if (!r) return null;
  const cv = document.getElementById('battle-canvas'); const cb = cv.getBoundingClientRect();
  let best = null;
  r.tiles.forEach((k) => {
    const q = k.split(',').map(Number);
    if (B.units.some(o => o.alive && o.x === q[0] && o.y === q[1])) return;
    const s = d.tileScreen(q[0], q[1]); if (!s) return;
    const px = cb.left + s.x, py = cb.top + s.y;
    if (px < 16 || px > 374 || py < 120 || py > 690) return;
    const dist = Math.abs(q[1] - (gy + 1)) + Math.abs(q[0] - gxc) * 0.6;
    if (!best || dist < best.dist) best = { x: Math.round(px), y: Math.round(py), dist: dist, tx: q[0], ty: q[1] };
  });
  return best;
}"""

GOCONF = """() => {
  const ms = [...document.querySelectorAll('#modal-root .modal-layer')];
  const m = ms[ms.length - 1];
  if (!m) return null;
  const b = [...m.querySelectorAll('button')].find((e) => /^공격!$/.test(e.innerText.trim()));
  const r = b ? b.getBoundingClientRect() : null;
  return { t: m.innerText.replace(/\\n/g, ' | ').slice(0, 70),
           btn: r ? { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) } : null };
}"""

TILE = """(xy) => {
  const d = window.SKBattle && SKBattle.debug;
  const s = d.tileScreen(xy[0], xy[1]); if (!s) return null;
  const c = document.getElementById('battle-canvas'); const r = c.getBoundingClientRect();
  return { x: Math.round(r.left + s.x), y: Math.round(r.top + s.y) };
}"""


def frame_ok(a, b, w=390, hh=844):
    if not a or not b:
        return False, None
    mx, my = (a['x'] + b['x']) / 2, (a['y'] + b['y']) / 2
    inside = all(0 <= p['x'] <= w and 0 <= p['y'] <= hh for p in (a, b))
    centered = (30 <= mx <= 360) and (110 <= my <= 660)
    return inside and centered, {'mx': round(mx), 'my': round(my)}


def enter_battle(p):
    h.enter_game(p)
    for _ in range(4):
        if h.box(p, '.city-commands .cmd[data-grp="military"]'):
            break
        mt = h.modal(p)['text']
        if '참전' in mt:
            h.tap(p, '참전 확정', 1.0)
        elif mt:
            h.close_modal(p)
        time.sleep(0.5)
    if not h.box(p, '.city-commands .cmd[data-grp="military"]'):
        h.open_city(p); h.close_modal(p); time.sleep(0.8)
    h.tap_sel(p, '.city-commands .cmd[data-grp="military"]', 1.3, '군사')
    h.tap_sel(p, '#modal-root .grp-row[data-k="sortie"]', 1.6, '출진')
    time.sleep(0.8)
    h.tap_sel(p, '#map-pick-bar .pk-list .pk-card[data-id="xiaopei"]', 2.2, '소패')
    h.tap(p, '출진!', 2.0)
    time.sleep(0.6)
    h.close_modal(p)
    if h.box(p, '#btn-city-next'):
        h.tap_sel(p, '#btn-city-next', 2.2, '다음 달(성)')
    else:
        h.tap_sel(p, '#btn-next-month', 2.2, '다음 달(지도)')
    h.tap(p, '다음 달 ▶', 3.0)
    h.tap(p, '공성전 시작', 3.0)
    for _ in range(3):
        if h.tap(p, '건너뛰기', 1.0, quiet=True):
            break
        time.sleep(0.6)
    time.sleep(1.2)


def main():
    h.serve()
    with sync_playwright() as pw:
        br, p, errs, bad = h.new_page(pw, URL_ADMIN)
        enter_battle(p)
        s = p.evaluate(STATE)
        gate = next((g for g in s['gates'] if g['main']), s['gates'][0])
        gy = max(t['y'] for t in gate['tiles'])
        gxc = sum(t['x'] for t in gate['tiles']) // len(gate['tiles'])
        print('  ⓪ turn=%s cam=%s 성문 y=%s x≈%s hp=%s' % (s['turn'], s['cam'], gy, gxc, gate['hp']), flush=True)
        print('  ① [군량] 버튼', json.dumps(s['item'], ensure_ascii=False), flush=True)
        h.shot(p, 'c1_siege_open')

        enemy_hits = []
        gate_hit = None
        for turn_i in range(9):
            st = p.evaluate(STATE)
            if st['over']:
                break
            for _ in range(6):
                st = p.evaluate(STATE)
                if st['modal']:
                    h.close_modal(p); time.sleep(0.4)
                    st = p.evaluate(STATE)
                if st['phase'] != 'ally' or st['over']:
                    break
                mine = [u for u in st['units'] if u['side'] == 'ally' and u['alive'] and not u['acted']]
                if not mine:
                    break
                u = sorted(mine, key=lambda x: x['y'])[0]   # 성문에 가장 가까운(=y가 작은) 부대
                sc = p.evaluate(SCR, [u['n']])
                if not sc.get(u['n']):
                    break
                p.mouse.click(sc[u['n']]['x'], sc[u['n']]['y'])
                time.sleep(0.5)
                # 성문 바로 아래에 닿았으면 성문 공격
                if u['y'] == gy + 1 and u['x'] in (t['x'] for t in gate['tiles']):
                    h.tap_sel(p, '#battle-actions .act.atk', 0.5, '공격')
                    gp = p.evaluate(TILE, [u['x'], gy])
                    pan = p.evaluate(STATE)['cam']
                    print('    성문 공격 %s(%s,%s) → 문(%s,%s) 화면%s cam(전)=%s' % (u['n'][:6], u['x'], u['y'], u['x'], gy, gp, pan), flush=True)
                    n0 = len(p.evaluate(STATE)['hits'])
                    p.mouse.click(gp['x'], gp['y'])
                    time.sleep(0.9)
                    # '성문 공격' 확인 창의 [공격!]을 눌러 실제로 친다
                    cbtn = p.evaluate(GOCONF)
                    print('    성문 확인 창', (cbtn or {}).get('t'), flush=True)
                    if cbtn and cbtn.get('btn'):
                        p.mouse.click(cbtn['btn']['x'], cbtn['btn']['y'])
                        time.sleep(0.3)
                    t1 = time.time()
                    while time.time() - t1 < 5:
                        sx = p.evaluate(STATE)
                        if '성문' in sx['feed'] and ('피해' in sx['feed'][-40:]):
                            scr2 = p.evaluate(SCR, [u['n']])
                            ok, mid = frame_ok(scr2.get(u['n']), gp)
                            gate_hit = {'feed': sx['feed'][-70:], 'pan_cam': pan, 'cam': sx['cam'], 'unit': scr2.get(u['n']), 'gate': gp, 'mid': mid, 'ok': ok}
                            break
                        time.sleep(0.08)
                    print('    ③ 성문 타격', json.dumps(gate_hit, ensure_ascii=False), flush=True)
                    h.shot(p, 'c3_gate_attack')
                    break
                tp = p.evaluate(REACH_NEAR, [u['n'], gy, gxc])
                if tp and (tp['tx'] != u['x'] or tp['ty'] != u['y']):
                    p.mouse.click(tp['x'], tp['y'])
                    time.sleep(1.7)
                    st2 = p.evaluate(STATE)
                    uu = [x for x in st2['units'] if x['n'] == u['n']][0]
                    print('    걷기 %s → (%s,%s) cam=%s' % (u['n'][:6], uu['x'], uu['y'], st2['cam']), flush=True)
                h.tap(p, '대기', 0.6, quiet=True)
            if gate_hit:
                break
            st = p.evaluate(STATE)
            if st['over']:
                break
            # 적군 턴 — 카메라를 끌어 두고 쏘는 지점을 잡는지 본다
            p.mouse.move(120, 300); p.mouse.down(); p.mouse.move(300, 520, steps=8); p.mouse.up()
            time.sleep(0.35)
            panE = p.evaluate(STATE)['cam']
            h.tap_sel(p, '#btn-end-turn', 0.35, '턴 종료')
            last = st['hits'][-1] if st['hits'] else None
            t0 = time.time()
            while time.time() - t0 < 20:
                sx = p.evaluate(STATE)
                if sx['hits'] and sx['hits'][-1] != last:
                    last = sx['hits'][-1]
                    nm = [last['a'], last['d']]
                    scr = p.evaluate(SCR, nm)
                    ok, mid = frame_ok(scr.get(nm[0]), scr.get(nm[1]))
                    enemy_hits.append({'hit': last, 'pan_cam': panE, 'cam': sx['cam'], 'mid': mid, 'ok': ok})
                    print('    ② 적 타격 %s→%s dmg %s pan=%s cam=%s mid=%s ok=%s' % (nm[0][:6], nm[1][:6], last['dmg'], panE, sx['cam'], mid, ok), flush=True)
                    h.shot(p, f'c2_enemy_hit_{sx["turn"]}_{len(enemy_hits)}')
                if sx['over'] or (sx['phase'] == 'ally' and not sx['busy']):
                    break
                time.sleep(0.1)
            print('    T%s 끝' % sx['turn'], flush=True)
        ok_e = sum(1 for e in enemy_hits if e['ok'])
        print('  결과: 적 타격 카메라 %s/%s · 성문 타격 %s' % (ok_e, len(enemy_hits), json.dumps(gate_hit, ensure_ascii=False) if gate_hit else 'none'), flush=True)
        h.shot(p, 'c4_final')
        print('  가로넘침', h.overflow(p), flush=True)
        print('  errs', errs[:6], 'bad', bad[:6], flush=True)
        br.close()


if __name__ == '__main__':
    main()
