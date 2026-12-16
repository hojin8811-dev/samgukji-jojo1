#!/usr/bin/env python3
"""v7.24 QA-B3 — 1막 소패 공성전: 성문을 부수고 성 안으로 들어가 **아군↔적군 실제 타격**에서
   카메라가 싸우는 두 부대를 화면 안에 잡는지 (전후 스크린샷). 390×844 순수 손클릭."""
import json
import os
import sys
import time

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h
import qa_b2_siege as S

V = os.environ.get('VQ', '294')
URL_ADMIN = f'http://127.0.0.1:{h.PORT}/index.html?v={V}&admin=1'


def main():
    h.serve()
    with sync_playwright() as pw:
        br, p, errs, bad = h.new_page(pw, URL_ADMIN)
        S.enter_battle(p)
        st = p.evaluate(S.STATE)
        gate = next((g for g in st['gates'] if g['main']), st['gates'][0])
        gy = max(t['y'] for t in gate['tiles'])
        gxc = sum(t['x'] for t in gate['tiles']) // len(gate['tiles'])
        print('  성문 y=%s x≈%s hp=%s · [군량] %s' % (gy, gxc, gate['hp'], st['item']), flush=True)

        fight = None
        for turn_i in range(10):
            st = p.evaluate(S.STATE)
            if st['over']:
                break
            for _ in range(8):
                st = p.evaluate(S.STATE)
                if st['modal']:
                    h.close_modal(p); time.sleep(0.4)
                    st = p.evaluate(S.STATE)
                if st['phase'] != 'ally' or st['over']:
                    break
                mine = [u for u in st['units'] if u['side'] == 'ally' and u['alive'] and not u['acted']]
                foes = [u for u in st['units'] if u['side'] == 'enemy' and u['alive']]
                if not mine:
                    break
                sc = p.evaluate(S.SCR, [u['n'] for u in mine] + [u['n'] for u in foes])
                gnow = next((g for g in st['gates'] if g['hp'] > 0), None)
                # ① 성 안의 적과 붙었으면 공격 (진짜 부대끼리 타격)
                pair = None
                for u in mine:
                    for f in foes:
                        if abs(u['x'] - f['x']) + abs(u['y'] - f['y']) <= 1 and sc.get(u['n']) and sc.get(f['n']):
                            pair = (u, f); break
                    if pair:
                        break
                if pair and not fight:
                    u, f = pair
                    p.mouse.click(sc[u['n']]['x'], sc[u['n']]['y']); time.sleep(0.6)
                    h.shot(p, 'f1_before_fight')
                    pre = p.evaluate(S.STATE)
                    # 카메라를 반대편으로 끌어 둔다
                    p.mouse.move(120, 300); p.mouse.down(); p.mouse.move(330, 560, steps=8); p.mouse.up()
                    time.sleep(0.4)
                    pan = p.evaluate(S.STATE)
                    h.tap_sel(p, '#battle-actions .act.atk', 0.5, '공격')
                    sc2 = p.evaluate(S.SCR, [f['n']])
                    tgt = sc2.get(f['n']) or sc[f['n']]
                    n0 = len(p.evaluate(S.STATE)['hits'])
                    p.mouse.click(tgt['x'], tgt['y'])
                    time.sleep(0.9)
                    conf = p.evaluate(S.GOCONF)
                    print('    확인 창:', (conf or {}).get('t'), flush=True)
                    if conf and conf.get('btn'):
                        p.mouse.click(conf['btn']['x'], conf['btn']['y']); time.sleep(0.3)
                    rec = None
                    t1 = time.time()
                    while time.time() - t1 < 6:
                        sx = p.evaluate(S.STATE)
                        if len(sx['hits']) > n0:
                            scr3 = p.evaluate(S.SCR, [u['n'], f['n']])
                            ok, mid = S.frame_ok(scr3.get(u['n']), scr3.get(f['n']))
                            rec = {'hit': sx['hits'][-1], 'pan_cam': pan['cam'], 'cam': sx['cam'], 'mid': mid, 'ok': ok,
                                   'unit': scr3.get(u['n']), 'foe': scr3.get(f['n']), 'pre_cam': pre['cam']}
                            break
                        time.sleep(0.07)
                    print('    ④ 성 안 아군↔적 타격: %s' % json.dumps(rec, ensure_ascii=False), flush=True)
                    h.shot(p, 'f2_fight_hit')
                    time.sleep(0.4)
                    h.shot(p, 'f3_fight_after')
                    fight = rec
                    break
                # ② 성문이 남아 있고 성문 앞이면 성문 공격
                u = sorted(mine, key=lambda x: x['y'])[0]
                if gnow and u['y'] == gy + 1 and u['x'] in (t['x'] for t in gnow['tiles']):
                    p.mouse.click(sc[u['n']]['x'], sc[u['n']]['y']); time.sleep(0.5)
                    h.tap_sel(p, '#battle-actions .act.atk', 0.5, '공격')
                    gp = p.evaluate(S.TILE, [u['x'], gy])
                    p.mouse.click(gp['x'], gp['y']); time.sleep(0.9)
                    conf = p.evaluate(S.GOCONF)
                    if conf and conf.get('btn'):
                        p.mouse.click(conf['btn']['x'], conf['btn']['y']); time.sleep(0.6)
                    stx = p.evaluate(S.STATE)
                    print('    성문 타격 feed=%s' % stx['feed'][-40:], flush=True)
                    continue
                # ③ 아니면 성문 쪽으로 걸어간다
                if not sc.get(u['n']):
                    break
                p.mouse.click(sc[u['n']]['x'], sc[u['n']]['y']); time.sleep(0.5)
                if gnow:
                    tp = p.evaluate(S.REACH_NEAR, [u['n'], gy, gxc])
                else:
                    tp = p.evaluate(S.REACH_NEAR, [u['n'], min(f['y'] for f in foes), foes[0]['x']]) if foes else None
                if tp and (tp['tx'] != u['x'] or tp['ty'] != u['y']):
                    p.mouse.click(tp['x'], tp['y']); time.sleep(1.7)
                    st2 = p.evaluate(S.STATE)
                    uu = [x for x in st2['units'] if x['n'] == u['n']][0]
                    print('    걷기 %s → (%s,%s)' % (u['n'][:6], uu['x'], uu['y']), flush=True)
                h.tap(p, '대기', 0.5, quiet=True)
            if fight:
                break
            st = p.evaluate(S.STATE)
            if st['over']:
                break
            h.tap_sel(p, '#btn-end-turn', 0.35, '턴 종료')
            t0 = time.time()
            while time.time() - t0 < 18:
                sx = p.evaluate(S.STATE)
                if sx['over'] or (sx['phase'] == 'ally' and not sx['busy']):
                    break
                time.sleep(0.1)
            gates = [(g['hp']) for g in p.evaluate(S.STATE)['gates']]
            print('  T%s 끝 · 성문 hp %s' % (p.evaluate(S.STATE)['turn'], gates), flush=True)
        print('  결과 성 안 타격:', json.dumps(fight, ensure_ascii=False), flush=True)
        h.shot(p, 'f4_final')
        print('  가로넘침', h.overflow(p), flush=True)
        print('  errs', errs[:6], 'bad', bad[:6], flush=True)
        br.close()


if __name__ == '__main__':
    main()
