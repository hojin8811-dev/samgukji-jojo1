/* ═══════════════════════════════════════════════════════════════════════
   js/story_yubi_maps.js — 열전 《🌾 유비전》 전용 18×18 무대 (v6.57)
   · 화마다 다른 전장을 data/story_yubi.json 의 stage.map('__yubi01' …)으로 고른다.
   · 본편 전장(SK.MAPS 의 siege·plain…)과 이름이 겹치지 않게 __yubi 접두사를 쓴다.
   · 지형 문자는 본편과 같다: P 평지 · R 도로 · F 숲 · M 산지 · W 강물 · S 여울 ·
     B 다리 · G 성문 · C 성벽 · D 마당 · H 관아 · U 고지대 · J 갈대밭 ·
     Q 군량고 · Y 무기고 · N 목책 · L 부교 · O 포구 · V 마을 · A/E 본진 ·
     I 기름통 · X 함정 · Z 봉화대 · p 숨은 샛길
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var SK = (window.SK = window.SK || {});
  SK.MAPS = SK.MAPS || {};
  SK.MAP_META = SK.MAP_META || {};

  function mkGrid(n, ch) {
    var g = [];
    for (var y = 0; y < n; y++) {
      var row = [];
      for (var x = 0; x < n; x++) row.push(ch || 'P');
      g.push(row);
    }
    return g;
  }
  function setT(g, x, y, ch) { if (g[y] && g[y][x] != null) g[y][x] = ch; }
  function paint(g, list, ch) { list.forEach(function (p) { setT(g, p[1], p[0], ch); }); }
  function fillRect(g, x0, x1, y0, y1, ch) {
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) setT(g, x, y, ch);
  }
  function hline(g, y, x0, x1, ch) { for (var x = x0; x <= x1; x++) setT(g, x, y, ch); }
  function vline(g, x, y0, y1, ch) { for (var y = y0; y <= y1; y++) setT(g, x, y, ch); }
  function blob(g, cx, cy, r, ch, seed) {
    var s = Number(seed) || 7;
    for (var dy = -r; dy <= r; dy++) {
      for (var dx = -r; dx <= r; dx++) {
        var d = Math.sqrt(dx * dx + dy * dy);
        var wob = 0.55 + 0.45 * Math.sin((dx + dy + s) * 1.7);
        if (d <= r * (0.62 + wob * 0.42)) setT(g, cx + dx, cy + dy, ch);
      }
    }
  }
  /* 본진·마을 자리 — 원하는 칸이 벽·물·관아면 가까운 땅으로 옮긴다 */
  var SITE_OK = 'PRFMDSUBO';
  function placeSite(g, ch, x, y, taken) {
    var n = g.length;
    function ok(xx, yy) {
      if (xx < 0 || yy < 0 || xx >= n || yy >= n) return false;
      if (SITE_OK.indexOf(g[yy][xx]) < 0) return false;
      return !(taken || []).some(function (t) { return t.x === xx && t.y === yy; });
    }
    for (var r = 0; r < 8; r++) {
      for (var dy = -r; dy <= r; dy++) {
        for (var dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          if (ok(x + dx, y + dy)) { g[y + dy][x + dx] = ch; return { x: x + dx, y: y + dy }; }
        }
      }
    }
    return null;
  }
  function finish(key, g, spec) {
    var sites = [];
    var ally = placeSite(g, 'A', spec.ally[0], spec.ally[1], sites);
    if (ally) sites.push({ type: 'allyHQ', x: ally.x, y: ally.y });
    var enemy = placeSite(g, 'E', spec.enemy[0], spec.enemy[1], sites);
    if (enemy) sites.push({ type: 'enemyHQ', x: enemy.x, y: enemy.y });
    (spec.villages || []).forEach(function (v) {
      var p = placeSite(g, 'V', v[0], v[1], sites);
      if (p) sites.push({ type: 'village', x: p.x, y: p.y });
    });
    var rows = g.map(function (row) { return row.join(''); });
    SK.MAPS[key] = rows;
    SK.MAP_META[key] = {
      cols: g[0].length, rows: g.length,
      allyBase: ally, enemyBase: enemy,
      villages: sites.filter(function (s) { return s.type === 'village'; }),
    };
    return rows;
  }

  /* ── 1화 · 탁군 매화언덕 ──
     남서 본진 → 매화숲 → 개울(여울·부교) → 북동 마적 목책.
     매화숲(F)은 복병 자리, 갈대밭(J)은 화공, 동쪽 숲길(p)은 간옹의 샛길. */
  function yubi01Map() {
    var g = mkGrid(18, 'P');
    /* 개울 — 세로로 가르고 여울·부교 두 곳으로만 건넌다 */
    fillRect(g, 8, 9, 1, 16, 'W');
    fillRect(g, 8, 9, 12, 13, 'S');
    fillRect(g, 8, 9, 6, 7, 'L');
    /* 길 */
    hline(g, 15, 1, 7, 'R');
    vline(g, 7, 9, 15, 'R');
    hline(g, 9, 3, 7, 'R');
    hline(g, 14, 10, 13, 'R');
    vline(g, 13, 10, 14, 'R');
    hline(g, 10, 10, 12, 'R');
    vline(g, 11, 4, 10, 'R');
    hline(g, 4, 11, 14, 'R');
    /* 매화숲 · 언덕 */
    blob(g, 4, 12, 1, 'F', 601);
    blob(g, 13, 12, 1, 'F', 602);
    blob(g, 6, 4, 1, 'F', 603);
    blob(g, 12, 8, 1, 'F', 604);
    blob(g, 5, 6, 1, 'U', 605);
    /* 갈대밭 (장비의 성화 자리) */
    fillRect(g, 10, 12, 6, 7, 'J');
    /* 북동 마적 목책 — 북·서를 두르고 남쪽으로 열린다 */
    hline(g, 0, 11, 17, 'N');
    vline(g, 11, 0, 2, 'N');
    /* 군량고(빼앗은 곡식) · 기름통 · 함정 */
    setT(g, 14, 1, 'Q');
    setT(g, 7, 13, 'I');
    setT(g, 12, 6, 'I');
    setT(g, 10, 8, 'X');
    /* 숨은 샛길 — 동쪽 숲을 따라 목책 뒤로 */
    paint(g, [[15, 14], [16, 13], [16, 12], [16, 11], [16, 10], [16, 9], [16, 8], [16, 7],
      [16, 6], [16, 5], [15, 4], [14, 4]], 'p');
    return finish('__yubi01', g, { ally: [2, 15], enemy: [15, 2], villages: [[11, 11], [4, 7]] });
  }

  /* ── 2화 · 계양 들판 ──
     넓은 들판 + 황건 목책 진지(북) + 봉화대(북동) + 갈대밭 둘. */
  function yubi02Map() {
    var g = mkGrid(18, 'P');
    vline(g, 8, 1, 16, 'R');
    hline(g, 8, 2, 15, 'R');
    hline(g, 12, 4, 13, 'R');
    /* 황건 목책 — 북쪽을 두르고 가운데 두 칸을 연다 */
    hline(g, 1, 4, 12, 'N');
    vline(g, 4, 0, 2, 'N');
    vline(g, 12, 0, 2, 'N');
    setT(g, 8, 1, 'P');
    setT(g, 9, 1, 'P');
    /* 봉화대 · 군량고 */
    setT(g, 14, 2, 'Z');
    setT(g, 5, 2, 'Q');
    /* 갈대밭 (화공) */
    fillRect(g, 4, 6, 9, 10, 'J');
    fillRect(g, 12, 14, 10, 11, 'J');
    /* 숲 · 언덕 */
    blob(g, 2, 5, 1, 'F', 611);
    blob(g, 16, 5, 1, 'F', 612);
    blob(g, 3, 13, 1, 'U', 613);
    blob(g, 15, 13, 1, 'U', 614);
    setT(g, 6, 9, 'I');
    setT(g, 13, 10, 'I');
    setT(g, 9, 10, 'X');
    setT(g, 7, 6, 'X');
    /* 숨은 길 — 서쪽 숲을 따라 목책 뒤로 */
    paint(g, [[7, 14], [6, 13], [6, 11], [5, 10], [4, 9], [3, 8], [3, 6], [4, 5], [5, 4], [6, 3]], 'p');
    return finish('__yubi02', g, { ally: [8, 15], enemy: [8, 2], villages: [[5, 12], [11, 12], [8, 7]] });
  }

  /* ── 3화 · 광종성 ──
     남안 본진 → 강(부교 둘·여울) → 성문 → 안쪽 마당(점령 지점) → 관아. */
  function yubi03Map() {
    var g = mkGrid(18, 'P');
    fillRect(g, 0, 17, 10, 11, 'W');
    fillRect(g, 8, 9, 10, 11, 'S');
    fillRect(g, 4, 5, 10, 11, 'L');
    fillRect(g, 12, 13, 10, 11, 'L');
    /* 성벽 + 성문(두 칸) */
    hline(g, 2, 0, 17, 'C');
    setT(g, 8, 2, 'G');
    setT(g, 9, 2, 'G');
    /* 안쪽 마당 · 관아 */
    fillRect(g, 1, 16, 3, 8, 'D');
    fillRect(g, 6, 11, 4, 5, 'H');
    /* 길 */
    vline(g, 8, 3, 9, 'R');
    vline(g, 9, 3, 9, 'R');
    hline(g, 9, 2, 15, 'R');
    hline(g, 13, 3, 14, 'R');
    vline(g, 9, 12, 16, 'R');
    /* 갈대밭 · 숲 */
    fillRect(g, 2, 3, 8, 9, 'J');
    blob(g, 15, 13, 1, 'F', 621);
    blob(g, 2, 15, 1, 'F', 622);
    blob(g, 4, 4, 1, 'U', 623);
    /* 기름통 · 함정 */
    setT(g, 8, 9, 'I');
    setT(g, 12, 6, 'I');
    setT(g, 6, 9, 'X');
    setT(g, 12, 9, 'X');
    /* 숨은 틈 — 동쪽 성벽의 옛 배수구 */
    paint(g, [[16, 14], [16, 13], [16, 12], [16, 8], [16, 6], [16, 5], [16, 4], [16, 3], [15, 3]], 'p');
    setT(g, 16, 2, 'p');
    return finish('__yubi03', g, { ally: [8, 16], enemy: [14, 3], villages: [[4, 13], [13, 13]] });
  }

  /* ── 4화 · 안희현 관아 ──
     마을 한가운데 곡식 창고(Q). 적은 북쪽에서 세 갈래로 내려온다 — 8턴 사수. */
  function yubi04Map() {
    var g = mkGrid(18, 'P');
    vline(g, 9, 1, 16, 'R');
    hline(g, 9, 3, 15, 'R');
    hline(g, 13, 6, 12, 'R');
    /* 창고 담장 길 */
    hline(g, 14, 6, 12, 'R');
    /* 숲 · 언덕 */
    blob(g, 3, 6, 1, 'F', 631);
    blob(g, 15, 6, 1, 'F', 632);
    blob(g, 2, 12, 1, 'F', 633);
    blob(g, 4, 3, 1, 'U', 634);
    blob(g, 14, 3, 1, 'U', 635);
    /* 갈대밭 (화공 위험 · 복병 자리) */
    fillRect(g, 3, 4, 7, 8, 'J');
    fillRect(g, 14, 15, 7, 8, 'J');
    /* 기름통 · 함정 */
    setT(g, 7, 10, 'I');
    setT(g, 11, 10, 'I');
    setT(g, 9, 6, 'X');
    setT(g, 6, 8, 'X');
    setT(g, 12, 8, 'X');
    return finish('__yubi04', g, { ally: [9, 15], enemy: [9, 2], villages: [[6, 12], [12, 12], [9, 11]] });
  }

  /* ── 5화 · 하곡양 황건 본진 (밤) ──
     남쪽 본진 → 갈대밭 → 목책(두 칸 어귀) → 본진의 장량. 봉화대·군량고는 진지 안. */
  function yubi05Map() {
    var g = mkGrid(18, 'P');
    vline(g, 8, 3, 16, 'R');
    hline(g, 8, 3, 14, 'R');
    hline(g, 12, 2, 15, 'R');
    /* 황건 목책 — 가운데 두 칸만 어귀 */
    hline(g, 2, 2, 7, 'N');
    hline(g, 2, 10, 13, 'N');
    vline(g, 2, 0, 2, 'N');
    vline(g, 13, 0, 2, 'N');
    /* 진지 안: 봉화대 · 군량고 · 횃불 길 */
    setT(g, 14, 3, 'Z');
    setT(g, 4, 4, 'Q');
    hline(g, 4, 3, 12, 'D');
    /* 갈대밭 (역화공) · 숲 · 언덕 */
    fillRect(g, 5, 7, 8, 9, 'J');
    blob(g, 3, 12, 1, 'F', 641);
    blob(g, 14, 11, 1, 'F', 642);
    blob(g, 3, 6, 1, 'U', 643);
    blob(g, 15, 7, 1, 'U', 644);
    /* 기름통 · 함정 */
    setT(g, 8, 9, 'I');
    setT(g, 10, 5, 'I');
    setT(g, 6, 11, 'I');
    setT(g, 9, 7, 'X');
    setT(g, 7, 10, 'X');
    /* 숨은 길 — 동쪽 갈대 너머로 진지 후미 */
    paint(g, [[15, 14], [16, 13], [16, 12], [16, 11], [16, 10], [16, 9], [16, 8], [16, 7],
      [16, 6], [16, 5], [15, 4], [15, 3]], 'p');
    return finish('__yubi05', g, { ally: [8, 16], enemy: [8, 4], villages: [[5, 12], [11, 12]] });
  }

  yubi01Map(); yubi02Map(); yubi03Map(); yubi04Map(); yubi05Map();
})();
