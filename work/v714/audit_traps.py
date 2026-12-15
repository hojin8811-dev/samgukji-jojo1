#!/usr/bin/env python3
"""v7.14 🪤 함정·기믹 좌표 전수 조사 v2 — 열전 4막 200화 + 기타 스테이지 데이터.

지도는 라이브 페이지에서 받은 SK.MAPS·SK.MAP_META(dump_maps.py)를 그대로 쓰고,
부대 시작 칸은 js/battle.js storyAllySlots / storyEnemySlots / placeSide / findFree 를 옮겨 계산한다.
(계산이 게임과 같은지 두 화로 대조: 엄백호전 1화·유비전 4화의 실제 개전 부대 좌표와 100% 일치)

검사
 A. 함정 X 가 적 시작 칸
 B. 함정 X 가 아군 시작 칸(기본 작전 + 시작 자리를 옮기는 작전 전부)
 C. 함정 X 가 본진·마을 칸(부대가 설 수 없는 칸의 함정 = 밟을 수 없는 함정)
 D. 부대 시작 칸이 다른 기믹 칸(기름통 I·군량고 Q·무기고 Y·봉화대 Z)
 E. 복병(ambush.units)·증원(reinforce.spec) 좌표가 함정 칸
 F. 합류(join) 아군이 서는 칸(findFree)이 함정 칸
 G. 같은 칸에 함정·기름통 중복(격자 문자상 불가 — 지도 밖/통행불가 위 함정 확인)
"""
import json, glob, os
HERE = os.path.dirname(os.path.abspath(__file__))
MAPS = json.load(open(os.environ.get('MAPS', os.path.join(HERE, 'maps.json'))))
M, MM = MAPS['maps'], MAPS['meta']
DATA = os.environ.get('DATA', os.path.join(os.path.abspath(os.path.join(HERE, '..', '..')), 'data') + '/')
FILES = ['story_yan', 'story_yubi', 'story_dongzhuo', 'story_gongsun']
OBJ = 'XIQYZ'
PASSABLE = lambda ch: ch not in ('C', 'H', 'N')


def _base(pb, mb):
    return {'x': pb[0], 'y': pb[1]} if pb else mb


def ally_slots(meta, cols, rows, pb):
    base = _base(pb, (meta.get('allyBase') if meta else None)) or {'x': cols // 2, 'y': rows - 2}
    return [[base['x'] + dx, base['y'] + dy] for dy in (0, -1, -2) for dx in (-2, -1, 0, 1, 2)
            if 0 <= base['x'] + dx < cols and 0 <= base['y'] + dy < rows] or [[base['x'], base['y']]]


def enemy_slots(meta, cols, rows, pb):
    base = _base(pb, (meta.get('enemyBase') if meta else None)) or {'x': cols // 2, 'y': 2}
    out = []
    for dy in range(4):
        for dx in range(-2, 3):
            x, y = base['x'] + dx, base['y'] + dy
            if 0 <= x < cols and 0 <= y < rows:
                out.append([x, y])
        if dy > 0:
            for dx in range(-2, 3):
                x, y = base['x'] + dx, base['y'] - dy
                if 0 <= x < cols and 0 <= y < rows:
                    out.append([x, y])
    return out or [[base['x'], base['y']]]


def find_free(tiles, cx, cy, cols, rows, taken, blocked):
    for r in range(max(cols, rows)):
        for dy in range(-r, r + 1):
            for dx in range(-r, r + 1):
                x, y = cx + dx, cy + dy
                if not (0 <= x < cols and 0 <= y < rows):
                    continue
                if not PASSABLE(tiles[y][x]):
                    continue
                if (x, y) in taken or (x, y) in blocked:
                    continue
                return x, y
    return 1, 1


def place(slots, n, tiles, cols, rows, blocked):
    taken, out = set(), []
    for i in range(n):
        x, y = slots[i % len(slots)]
        if not (0 <= x < cols and 0 <= y < rows) or not PASSABLE(tiles[y][x]) or (x, y) in taken or (x, y) in blocked:
            x, y = find_free(tiles, x, y, cols, rows, taken, blocked)
        taken.add((x, y))
        out.append([x, y])
    return out


def main():
    issues, summary = [], []
    for f in FILES:
        d = json.load(open(DATA + f + '.json'))
        for ch in d['chapters']:
            sid = ch.get('stage')
            if not sid:
                continue
            st = d['stage'][sid]
            mk = st.get('map')
            if mk not in M:
                issues.append({'kind': 'G', 'mod': f, 'ch': ch['id'], 'note': f'맵 없음 {mk}'})
                continue
            meta = MM.get(mk)
            grid = M[mk]
            cols = meta['cols'] if meta else len(grid[0])
            rows = meta['rows'] if meta else len(grid)
            tiles = [list(r) for r in grid]
            traps = {(x, y) for y in range(rows) for x in range(cols) if tiles[y][x] == 'X'}
            blocked = set()
            if meta:
                for b in (meta.get('allyBase'), meta.get('enemyBase')):
                    if b:
                        blocked.add((b['x'], b['y']))
                for v in meta.get('villages') or []:
                    blocked.add((v['x'], v['y']))
            base = {'mod': f, 'ch': ch['id'], 'no': ch.get('no'), 'title': ch.get('title'), 'map': mk,
                    'traps': sorted(traps), 'n_trap': len(traps)}
            variants = [{'id': '(기본)', 'base': None, 'enemyBase': None, 'traps': None}]
            for p in (ch.get('plans') or []):
                e = p.get('effects') or {}
                if 'base' in e or 'enemyBase' in e:
                    variants.append({'id': p.get('id') or p.get('name'), 'base': e.get('base'),
                                     'enemyBase': e.get('enemyBase'), 'traps': e.get('traps')})
            n_ally = max([int(st.get('maxDeploy') or 0), len(st.get('allies') or []), int(ch.get('maxDeploy') or 0)])
            n_enemy = len(st.get('enemies') or [])
            base.update({'n_ally': n_ally, 'n_enemy': n_enemy})
            for v in variants:
                asl = ally_slots(meta, cols, rows, v['base'])
                esl = enemy_slots(meta, cols, rows, v['enemyBase'])
                ally_cells = place(asl, n_ally, tiles, cols, rows, blocked)
                enemy_cells = place(esl, n_enemy, tiles, cols, rows, blocked)
                for (x, y) in traps:
                    if (x, y) in set(map(tuple, enemy_cells)):
                        issues.append(dict(base, kind='A', trap=[x, y], plan=v['id'], cells='enemy'))
                    if (x, y) in set(map(tuple, ally_cells)):
                        issues.append(dict(base, kind='B', trap=[x, y], plan=v['id'], cells='ally'))
                for (x, y) in enemy_cells:
                    c = tiles[y][x]
                    if c in OBJ and c != 'X':
                        issues.append(dict(base, kind='D', cell=[x, y], obj=c, side='enemy', plan=v['id']))
                for (x, y) in ally_cells:
                    c = tiles[y][x]
                    if c in OBJ and c != 'X':
                        issues.append(dict(base, kind='D', cell=[x, y], obj=c, side='ally', plan=v['id']))
            for (x, y) in sorted(traps):
                if (x, y) in blocked:
                    issues.append(dict(base, kind='C', trap=[x, y]))
            # E. 복병·증원 좌표
            amb = st.get('ambush') or {}
            ambs = amb if isinstance(amb, list) else [amb]
            for u in [u for a in ambs if isinstance(a, dict) for u in (a.get('units') or [])]:
                if 'x' in u and 'y' in u and (u['x'], u['y']) in traps:
                    issues.append(dict(base, kind='E', trap=[u['x'], u['y']], src='ambush', name=u.get('name')))
            rf = (st.get('reinforce') or {}).get('spec') or {}
            if 'x' in rf and 'y' in rf and (rf['x'], rf['y']) in traps:
                issues.append(dict(base, kind='E', trap=[rf['x'], rf['y']], src='reinforce', name=rf.get('name')))
            # F. 합류 아군 자리 (findFree from allyHQ = meta.allyBase, 금지칸 없음)
            jn = st.get('join') or {}
            if jn.get('cast'):
                ab = (meta or {}).get('allyBase')
                if ab:
                    jx, jy = find_free(tiles, ab['x'], ab['y'], cols, rows, set(), set())
                    if (jx, jy) in traps:
                        issues.append(dict(base, kind='F', trap=[jx, jy], src='join', name=jn.get('cast')))
            summary.append(base)

    print(json.dumps({'stages': len(summary), 'traps_total': sum(s['n_trap'] for s in summary),
                      'issues': len(issues)}, ensure_ascii=False))
    for i in issues:
        print(json.dumps(i, ensure_ascii=False))
    json.dump({'summary': summary, 'issues': issues}, open(os.environ.get('OUT', os.path.join(HERE, 'audit.json')), 'w'),
              ensure_ascii=False, indent=1)


main()
