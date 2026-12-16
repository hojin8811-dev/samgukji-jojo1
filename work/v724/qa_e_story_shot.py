#!/usr/bin/env python3
"""v7.24 QA-E — 열전 2막 1화 근접 타격: 카메라를 다른 곳에 치운 뒤 때리면 전투 지점으로 돌아오는지
   (전/후 스크린샷 e1_before_pan · e2_panned · e3_hit). 390×844 순수 손클릭."""
import json
import os
import sys
import time

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import h
import qa_c_story as C

V = os.environ.get('VQ', '294')
URL_ADMIN = f'http://127.0.0.1:{h.PORT}/index.html?v={V}&admin=1'


def main():
    h.serve()
    with sync_playwright() as pw:
        br, p, errs, bad = h.new_page(pw, URL_ADMIN)
        C.enter_story(p)
        hit = None
        for turn_i in range(8):
            st = C.wait_ally(p)
            if st['over']:
                break
            for _ in range(8):
                st = p.evaluate(C.STATE)
                if st['modal']:
                    h.close_modal(p); time.sleep(0.4); st = p.evaluate(C.STATE)
                if st['phase'] != 'ally' or st['over']:
                    break
                mine = [u for u in st['units'] if u['side'] == 'ally' and u['alive'] and not u['acted']]
                foes = [u for u in st['units'] if u['side'] == 'enemy' and u['alive']]
                if not mine or not foes:
                    break
                sc = p.evaluate(C.SCR, [u['n'] for u in mine] + [u['n'] for u in foes])
                pair = None
                for u in mine:
                    for f in foes:
                        if abs(u['x'] - f['x']) + abs(u['y'] - f['y']) <= 1 and sc.get(u['n']) and sc.get(f['n']):
                            pair = (u, f); break
                    if pair:
                        break
                if pair:
                    u, f = pair
                    p.mouse.click(sc[u['n']]['x'], sc[u['n']]['y']); time.sleep(0.6)
                    h.shot(p, 'e1_before_pan')
                    pre = p.evaluate(C.STATE)
                    p.mouse.move(120, 300); p.mouse.down(); p.mouse.move(340, 580, steps=10); p.mouse.up()
                    time.sleep(0.5)
                    pan = p.evaluate(C.STATE)
                    h.shot(p, 'e2_panned')
                    h.tap_sel(p, '#battle-actions .act.atk', 0.5, '공격')
                    sc2 = p.evaluate(C.SCR, [f['n']])
                    tgt = sc2.get(f['n']) or sc[f['n']]
                    n0 = len(p.evaluate(C.STATE)['hits'])
                    p.mouse.click(tgt['x'], tgt['y']); time.sleep(0.9)
                    mg = p.evaluate(C.FORECAST)
                    print('  예고 창:', (mg or {}).get('t'), flush=True)
                    if mg and mg.get('btn'):
                        p.mouse.click(mg['btn']['x'], mg['btn']['y']); time.sleep(0.35)
                    t1 = time.time()
                    while time.time() - t1 < 6:
                        sx = p.evaluate(C.STATE)
                        if len(sx['hits']) > n0:
                            scr3 = p.evaluate(C.SCR, [u['n'], f['n']])
                            ok, mid = C.frame_ok(scr3.get(u['n']), scr3.get(f['n']))
                            hit = {'hit': sx['hits'][-1], 'pre_cam': pre['cam'], 'pan_cam': pan['cam'],
                                   'cam': sx['cam'], 'mid': mid, 'ok': ok, 'unit': scr3.get(u['n']), 'foe': scr3.get(f['n'])}
                            break
                        time.sleep(0.07)
                    h.shot(p, 'e3_hit')
                    if hit:
                        print('  타격 카메라:', json.dumps(hit, ensure_ascii=False), flush=True)
                        time.sleep(0.5)
                        h.shot(p, 'e4_after')
                        break
                    h.close_modal(p); time.sleep(0.5)
                u = mine[0]
                if not sc.get(u['n']):
                    break
                p.mouse.click(sc[u['n']]['x'], sc[u['n']]['y']); time.sleep(0.5)
                tp = p.evaluate(C.REACH, u['n'])
                if tp and (tp['tx'] != u['x'] or tp['ty'] != u['y']):
                    p.mouse.click(tp['x'], tp['y']); time.sleep(1.7)
                h.tap(p, '대기', 0.5, quiet=True)
            if hit:
                break
            st = p.evaluate(C.STATE)
            if st['over']:
                break
            h.tap_sel(p, '#btn-end-turn', 0.35, '턴 종료')
            t0 = time.time()
            while time.time() - t0 < 20:
                sx = p.evaluate(C.STATE)
                if sx['over'] or (sx['phase'] == 'ally' and not sx['busy']):
                    break
                time.sleep(0.1)
            print('  T%s 끝' % p.evaluate(C.STATE)['turn'], flush=True)
        print('  결과:', json.dumps(hit, ensure_ascii=False), flush=True)
        print('  errs', errs[:5], 'bad', bad[:5], flush=True)
        br.close()


if __name__ == '__main__':
    main()
