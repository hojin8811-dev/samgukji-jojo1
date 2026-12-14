/* ═══════════════════════════════════════════════════════════════════════
   js/story_yubi_maps.js — 열전 《🌾 유비전》 전용 18×18 무대 (v6.60 — 11~15화 5종 추가)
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

  /* ── 6화 · 사수관 (관문 앞) ──
     남쪽 들판 본진 → 관문 앞 큰길 → 북쪽 사수관 성문. 성 안에 봉화대·군량고.
     성벽 위 궁수 둘, 문 앞 기름통, 동쪽 숲 복병. */
  function yubi06Map() {
    var g = mkGrid(18, 'P');
    /* 사수관 성벽 + 성문(두 칸) · 성문 안쪽 마당 */
    hline(g, 2, 0, 17, 'C');
    setT(g, 8, 2, 'G'); setT(g, 9, 2, 'G');
    fillRect(g, 4, 13, 0, 1, 'D');
    /* 관문 앞 큰길 */
    vline(g, 8, 3, 16, 'R'); vline(g, 9, 3, 16, 'R');
    hline(g, 6, 2, 7, 'R'); hline(g, 6, 10, 16, 'R');
    hline(g, 11, 2, 7, 'R'); hline(g, 11, 10, 16, 'R');
    /* 서쪽 언덕 · 동쪽 숲(복병) */
    blob(g, 3, 8, 2, 'U', 661);
    blob(g, 5, 14, 1, 'U', 662);
    fillRect(g, 12, 15, 8, 11, 'F');
    blob(g, 14, 4, 1, 'F', 663);
    blob(g, 2, 4, 1, 'F', 664);
    /* 기름통 · 함정 */
    setT(g, 7, 4, 'I'); setT(g, 10, 4, 'I');
    setT(g, 8, 8, 'X'); setT(g, 9, 13, 'X'); setT(g, 4, 6, 'X');
    /* 봉화대 · 군량고 — 성문 안 */
    setT(g, 3, 1, 'Z'); setT(g, 14, 1, 'Q');
    /* 숨은 샛길 — 동쪽 숲을 따라 성벽 뒤로 */
    paint(g, [[16, 15], [16, 13], [16, 11], [16, 9], [16, 7], [16, 5], [16, 3],
      [15, 3], [15, 2], [14, 1]], 'p');
    return finish('__yubi06', g, { ally: [8, 16], enemy: [8, 1], villages: [[4, 12], [13, 13]] });
  }

  /* ── 7화 · 낙양의 재 (불탄 시가지) ──
     남동 본진 → 무너진 담장 블록 사이 거리 → 무너진 관아 마당(복병) → 서쪽 수문.
     담장(C)이 많아 길이 격자로만 이어진다 — 골목 매복과 화재가 이 전장의 축. */
  function yubi07Map() {
    var g = mkGrid(18, 'P');
    /* 성 안 거리 — 세로 두 줄 · 가로 세 줄 */
    vline(g, 5, 0, 17, 'R'); vline(g, 12, 0, 17, 'R');
    hline(g, 5, 0, 17, 'R'); hline(g, 10, 0, 17, 'R'); hline(g, 15, 0, 17, 'R');
    /* 불탄 담장 블록 (거리 사이) */
    [[1, 3, 1, 4], [7, 10, 1, 4], [14, 16, 1, 4], [1, 3, 6, 9], [7, 10, 6, 9],
      [14, 16, 6, 9], [1, 3, 11, 14], [7, 10, 11, 14], [14, 16, 11, 14]].forEach(function (b) {
      fillRect(g, b[0], b[1], b[2], b[3], 'C');
    });
    /* 무너진 관아 마당 · 빈 터 (블록 안쪽 구멍) */
    fillRect(g, 8, 9, 7, 8, 'D');
    setT(g, 2, 2, 'D'); setT(g, 15, 12, 'D'); setT(g, 8, 13, 'D'); setT(g, 2, 12, 'D');
    /* 불탄 관아 — 통행 불가 표지 */
    setT(g, 8, 2, 'H'); setT(g, 9, 2, 'H');
    /* 서쪽 성벽 + 수문 */
    vline(g, 0, 0, 17, 'C');
    setT(g, 0, 10, 'G');
    /* 군량고(빼앗기지 않은 곡식) · 기름통 · 함정 */
    setT(g, 2, 13, 'Q');
    setT(g, 5, 7, 'I'); setT(g, 12, 12, 'I'); setT(g, 3, 5, 'I');
    setT(g, 6, 10, 'X'); setT(g, 11, 5, 'X'); setT(g, 15, 10, 'X');
    /* 숨은 골목 — 담장 사이 좁은 틈 */
    paint(g, [[4, 6], [4, 7], [4, 8], [4, 9], [13, 6], [13, 7], [13, 8], [13, 9]], 'p');
    return finish('__yubi07', g, { ally: [15, 16], enemy: [5, 1], villages: [[8, 7], [15, 15]] });
  }

  /* ── 8화 · 형양의 다리 ──
     남쪽 본진 → 넓은 강(부교 둘 · 동쪽 여울) → 북쪽 추격대. 부교 북단이 차단 지점. */
  function yubi08Map() {
    var g = mkGrid(18, 'P');
    /* 강 — 가로로 가르고 부교·여울로만 건넌다 */
    fillRect(g, 0, 17, 8, 10, 'W');
    fillRect(g, 8, 9, 8, 10, 'L');
    fillRect(g, 14, 15, 8, 10, 'S');
    /* 길 */
    vline(g, 8, 2, 7, 'R'); vline(g, 9, 11, 16, 'R');
    hline(g, 13, 9, 16, 'R'); hline(g, 6, 8, 12, 'R');
    /* 북쪽 숲 · 남쪽 갈대밭 · 언덕 */
    blob(g, 3, 4, 2, 'F', 681); blob(g, 14, 4, 1, 'F', 682);
    blob(g, 2, 13, 1, 'U', 683); blob(g, 16, 14, 1, 'U', 684);
    fillRect(g, 4, 6, 12, 13, 'J');
    /* 기름통 · 함정 */
    setT(g, 10, 7, 'I'); setT(g, 7, 6, 'I');
    setT(g, 9, 12, 'X'); setT(g, 8, 14, 'X'); setT(g, 13, 11, 'X');
    /* 군량고 · 봉화대 (북) */
    setT(g, 4, 2, 'Q'); setT(g, 15, 2, 'Z');
    return finish('__yubi08', g, { ally: [8, 16], enemy: [8, 2], villages: [[5, 14], [12, 15]] });
  }

  /* ── 9화 · 호로관 (관문과 협곡) ──
     남쪽 들판 본진 → 좁은 협곡 길 → 북쪽 호로관 성문. 산지(M)가 양옆을 막는다. */
  function yubi09Map() {
    var g = mkGrid(18, 'P');
    /* 산지 — 서·동 바깥 벽과 협곡 벽 */
    fillRect(g, 0, 2, 0, 17, 'M');
    fillRect(g, 15, 17, 0, 17, 'M');
    fillRect(g, 3, 6, 3, 13, 'M');
    fillRect(g, 11, 14, 3, 13, 'M');
    /* 협곡 길 */
    vline(g, 8, 3, 16, 'R'); vline(g, 9, 3, 16, 'R');
    hline(g, 12, 3, 14, 'R');
    /* 호로관 — 북쪽 성벽 + 성문 + 안쪽 마당 */
    hline(g, 2, 5, 12, 'C');
    setT(g, 8, 2, 'G'); setT(g, 9, 2, 'G');
    fillRect(g, 5, 12, 0, 1, 'D');
    /* 고지대 · 숲 */
    setT(g, 3, 12, 'U'); setT(g, 14, 12, 'U');
    blob(g, 3, 8, 1, 'F', 691); blob(g, 14, 8, 1, 'F', 692);
    /* 기름통 · 함정 */
    setT(g, 8, 6, 'I'); setT(g, 9, 9, 'I');
    setT(g, 8, 10, 'X'); setT(g, 9, 13, 'X');
    setT(g, 6, 13, 'X');
    /* 봉화대 · 군량고 — 성문 안 */
    setT(g, 5, 1, 'Z'); setT(g, 12, 1, 'Q');
    /* 샛길 — 서쪽 산기슭 */
    paint(g, [[3, 16], [3, 15], [4, 14], [7, 14], [7, 15], [7, 16]], 'p');
    return finish('__yubi09', g, { ally: [8, 16], enemy: [8, 1], villages: [[5, 15], [11, 15]] });
  }

  /* ── 10화 · 평원성 (들판과 성) ──
     성벽이 남북을 가르고 성문 둘로만 드나든다. 아군은 안쪽 관아 마당에서 사수,
     적은 남쪽 들판·목책 진지에서 성문으로 밀려온다. */
  function yubi10Map() {
    var g = mkGrid(18, 'P');
    /* 평원성 — 가로 성벽 + 성문(두 칸) + 안쪽 마당 */
    hline(g, 3, 0, 17, 'C');
    setT(g, 10, 3, 'G'); setT(g, 11, 3, 'G');
    fillRect(g, 0, 17, 0, 2, 'D');
    setT(g, 9, 1, 'H'); setT(g, 10, 1, 'H');
    /* 길 */
    vline(g, 10, 4, 16, 'R'); vline(g, 11, 4, 16, 'R');
    hline(g, 9, 2, 16, 'R');
    /* 남쪽 목책 진지 */
    hline(g, 14, 1, 7, 'N');
    vline(g, 1, 11, 14, 'N'); vline(g, 7, 11, 14, 'N');
    /* 숲 · 언덕 · 갈대밭 */
    blob(g, 3, 6, 1, 'F', 701); blob(g, 14, 6, 1, 'F', 702);
    blob(g, 15, 12, 1, 'U', 703); blob(g, 2, 9, 1, 'U', 704);
    fillRect(g, 12, 14, 10, 12, 'J');
    /* 군량고 · 봉화대 · 기름통 · 함정 */
    setT(g, 8, 6, 'Q'); setT(g, 15, 4, 'Z');
    setT(g, 9, 7, 'I'); setT(g, 12, 7, 'I');
    setT(g, 10, 12, 'X'); setT(g, 6, 9, 'X');
    return finish('__yubi10', g, { ally: [10, 2], enemy: [10, 15], villages: [[4, 12], [13, 14]] });
  }

  /* ── 11화 · 북해성 아래 (공융 구원) ──
     남쪽 들판 본진 → 성문 앞 큰길 → 북해성 성문(성 안 마당).
     동쪽에 황건 목책 진지(봉화대·적 본진), 서쪽 갈대밭에 복병. */
  function yubi11Map() {
    var g = mkGrid(18, 'P');
    /* 북해성 — 성벽 + 성문(두 칸) + 성 안 마당 */
    hline(g, 3, 0, 17, 'C');
    setT(g, 8, 3, 'G'); setT(g, 9, 3, 'G');
    fillRect(g, 0, 17, 0, 2, 'D');
    setT(g, 4, 1, 'H'); setT(g, 5, 1, 'H');
    /* 성문 앞 큰길 */
    vline(g, 8, 4, 17, 'R'); vline(g, 9, 4, 17, 'R');
    hline(g, 12, 2, 16, 'R');
    /* 동쪽 황건 목책 진지 — 북·서를 두르고 남쪽으로 열린다 */
    hline(g, 7, 13, 17, 'N');
    vline(g, 12, 7, 9, 'N');
    /* 봉화대 · 군량고 */
    setT(g, 16, 8, 'Z'); setT(g, 2, 1, 'Q');
    /* 서쪽 갈대밭(복병) · 숲 · 고지대 */
    fillRect(g, 3, 4, 13, 14, 'J');
    blob(g, 3, 8, 2, 'U', 1101);
    blob(g, 14, 13, 2, 'F', 1102);
    blob(g, 5, 5, 1, 'F', 1103);
    /* 기름통 · 함정 */
    setT(g, 8, 6, 'I'); setT(g, 9, 9, 'I');
    setT(g, 8, 10, 'X'); setT(g, 4, 11, 'X'); setT(g, 14, 12, 'X');
    return finish('__yubi11', g, { ally: [8, 16], enemy: [15, 9], villages: [[4, 16], [12, 14]] });
  }

  /* ── 12화 · 서주 북쪽 들판 (빼앗긴 곡식 수레) ──
     남쪽 들판 본진 → 큰길 → 북쪽 여포군 목책 진지의 군량고(수레)가 점령 목표.
     동쪽 갈대밭 복병 · 동쪽 길 추격 철기. */
  function yubi12Map() {
    var g = mkGrid(18, 'P');
    /* 들판 큰길 */
    vline(g, 8, 1, 16, 'R'); vline(g, 9, 1, 16, 'R');
    hline(g, 8, 2, 15, 'R');
    hline(g, 12, 3, 14, 'R');
    /* 북쪽 여포군 목책 진지 — 가운데 두 칸이 어귀 */
    hline(g, 3, 5, 12, 'N');
    vline(g, 5, 1, 3, 'N');
    vline(g, 12, 1, 3, 'N');
    setT(g, 8, 3, 'P'); setT(g, 9, 3, 'P');
    /* 빼앗긴 곡식 수레(군량고) · 봉화대 */
    setT(g, 11, 2, 'Q'); setT(g, 13, 2, 'Z');
    /* 숲 · 고지대 · 갈대밭 */
    blob(g, 15, 5, 2, 'F', 1201); blob(g, 2, 12, 2, 'F', 1202);
    blob(g, 6, 5, 1, 'U', 1203); blob(g, 12, 10, 1, 'U', 1204);
    fillRect(g, 2, 4, 5, 7, 'J');
    fillRect(g, 13, 15, 13, 14, 'J');
    /* 기름통 · 함정 */
    setT(g, 8, 6, 'I'); setT(g, 9, 11, 'I');
    setT(g, 8, 9, 'X'); setT(g, 5, 10, 'X'); setT(g, 12, 8, 'X');
    return finish('__yubi12', g, { ally: [8, 16], enemy: [8, 1], villages: [[4, 14], [13, 9]] });
  }

  /* ── 13화 · 서주성 (성문 사수) ──
     아군은 성 안 관아 마당에서 10턴 사수, 적은 남쪽 목책 진지에서 성문으로 밀려온다. */
  function yubi13Map() {
    var g = mkGrid(18, 'P');
    /* 서주성 — 성벽 + 성문 + 안쪽 마당 */
    hline(g, 6, 0, 17, 'C');
    setT(g, 8, 6, 'G'); setT(g, 9, 6, 'G');
    fillRect(g, 0, 17, 0, 5, 'D');
    setT(g, 4, 1, 'H'); setT(g, 5, 1, 'H');
    /* 큰길 */
    vline(g, 8, 7, 16, 'R'); vline(g, 9, 7, 16, 'R');
    hline(g, 11, 2, 16, 'R');
    /* 남쪽 여포군 목책 진지 — 가운데를 열어 둔다 */
    hline(g, 13, 2, 7, 'N');
    vline(g, 7, 11, 13, 'N');
    hline(g, 13, 11, 16, 'N');
    /* 봉화대 · 군량고 */
    setT(g, 14, 12, 'Z'); setT(g, 3, 12, 'Q');
    /* 숲 · 고지대 · 갈대밭 */
    blob(g, 3, 9, 1, 'F', 1301); blob(g, 14, 9, 1, 'F', 1302);
    blob(g, 15, 14, 1, 'U', 1303); blob(g, 2, 14, 1, 'U', 1304);
    fillRect(g, 11, 13, 14, 15, 'J');
    /* 기름통 · 함정 */
    setT(g, 8, 9, 'I'); setT(g, 9, 14, 'I');
    setT(g, 8, 13, 'X'); setT(g, 11, 10, 'X'); setT(g, 5, 11, 'X');
    return finish('__yubi13', g, { ally: [8, 2], enemy: [8, 16], villages: [[5, 10], [12, 11]] });
  }

  /* ── 14화 · 회남 회수 (원술군 진지) ──
     남안 본진 → 부교(가운데)·여울(서) → 북안 원술군 진지(황제 깃발·군량고). */
  function yubi14Map() {
    var g = mkGrid(18, 'P');
    /* 회수 — 가로로 가르고 부교·여울로만 건넌다 */
    fillRect(g, 0, 17, 8, 10, 'W');
    fillRect(g, 8, 9, 8, 10, 'L');
    fillRect(g, 4, 5, 8, 10, 'S');
    /* 길 */
    vline(g, 8, 1, 7, 'R'); vline(g, 9, 1, 7, 'R');
    vline(g, 8, 11, 16, 'R'); vline(g, 9, 11, 16, 'R');
    hline(g, 13, 2, 16, 'R'); hline(g, 6, 2, 15, 'R');
    /* 북안 원술군 목책 진지 — 가운데 두 칸이 어귀 */
    hline(g, 4, 3, 12, 'N');
    vline(g, 3, 1, 4, 'N');
    vline(g, 12, 1, 4, 'N');
    setT(g, 7, 4, 'P'); setT(g, 8, 4, 'P');
    /* 황제 깃발(봉화대) · 군량고 */
    setT(g, 11, 2, 'Z'); setT(g, 4, 2, 'Q');
    /* 숲 · 고지대 · 갈대밭 */
    blob(g, 2, 6, 2, 'F', 1401); blob(g, 15, 5, 1, 'F', 1402);
    blob(g, 3, 12, 1, 'U', 1403); blob(g, 15, 12, 1, 'U', 1404);
    fillRect(g, 12, 14, 12, 13, 'J');
    /* 기름통 · 함정 */
    setT(g, 8, 6, 'I'); setT(g, 9, 13, 'I');
    setT(g, 8, 12, 'X'); setT(g, 5, 12, 'X'); setT(g, 13, 6, 'X');
    return finish('__yubi14', g, { ally: [8, 16], enemy: [8, 2], villages: [[6, 14], [13, 15]] });
  }

  /* ── 15화 · 계주 산길과 관문 (유언의 편지) ──
     관문 안 본진에서 12턴 사수. 산지가 양옆을 막고, 남쪽 협곡으로 여포군이 올라온다. */
  function yubi15Map() {
    var g = mkGrid(18, 'P');
    /* 계주 산지 — 바깥 벽과 협곡 벽 */
    fillRect(g, 0, 2, 0, 17, 'M');
    fillRect(g, 15, 17, 0, 17, 'M');
    fillRect(g, 3, 6, 6, 12, 'M');
    fillRect(g, 11, 14, 6, 12, 'M');
    /* 관문 — 성벽 + 성문 + 안쪽 마당 */
    hline(g, 4, 4, 13, 'C');
    setT(g, 8, 4, 'G'); setT(g, 9, 4, 'G');
    fillRect(g, 3, 14, 0, 3, 'D');
    setT(g, 5, 1, 'H'); setT(g, 6, 1, 'H');
    /* 협곡 길 */
    vline(g, 8, 5, 16, 'R'); vline(g, 9, 5, 16, 'R');
    hline(g, 14, 3, 14, 'R');
    /* 봉화대 · 군량고 — 관문 안 */
    setT(g, 10, 2, 'Z'); setT(g, 12, 2, 'Q');
    /* 고지대 · 갈대밭 */
    blob(g, 5, 14, 1, 'U', 1501); blob(g, 12, 14, 1, 'U', 1502);
    fillRect(g, 5, 6, 15, 16, 'J');
    /* 기름통 · 함정 */
    setT(g, 8, 7, 'I'); setT(g, 9, 12, 'I');
    setT(g, 8, 11, 'X'); setT(g, 10, 8, 'X'); setT(g, 6, 13, 'X');
    return finish('__yubi15', g, { ally: [8, 1], enemy: [8, 16], villages: [[4, 15], [13, 15]] });
  }

  yubi01Map(); yubi02Map(); yubi03Map(); yubi04Map(); yubi05Map();
  yubi06Map(); yubi07Map(); yubi08Map(); yubi09Map(); yubi10Map();
  yubi11Map(); yubi12Map(); yubi13Map(); yubi14Map(); yubi15Map();

  /* ═══════════════════════════════════════════════════════════════════
     v7.02 — 유장전 16~60화 무대 45종 (생성 표)
     · 좌표·마을 자리는 build 단계에서 계산해 MAP_META 에 그대로 넣는다.
     ═══════════════════════════════════════════════════════════════════ */
  var YUBI_ARC_MAPS = {
    __yubi16: { rows: [
      'PPPPPPPPPRPPPPPPPP',
      'PPPPPPPPERPPPPFFFP',
      'PPPPPPPPPRUPPPFFFP',
      'PPPPPPPPPRPPPPFFFP',
      'PPPPPPPPPRPPPPPPPP',
      'FFFPPPPPPRPPPPPPPP',
      'FFFPPPPPPRPPPPPPPP',
      'FFFPPPPPPRPPPPPPPP',
      'PPPPPPPPPRFFFFPPPP',
      'RRRRRRIRRRRRRRRRRR',
      'PPPPPPPPPRPFFFPPPP',
      'PPPPPPPPPRXPPPPPPP',
      'PPPPPPPPPRPUPPPPPP',
      'PPPPVUPPPRPPPPPPPP',
      'PPPPPPPPPRPPPVPPPP',
      'PPPPPPPPPRPPPPPPPP',
      'PPPPPPPPARPPPPPPPP',
      'PPPPPPPPPRPPPPPPPP'
    ], ally: [8, 16], enemy: [8, 1], villages: [[4, 13], [13, 14]] },
    __yubi17: { rows: [
      'DDDDDDDDDDDDDDDDDD',
      'DDDHHDDDEDDDDDDDDD',
      'DDDDDDDDDDDDDDDDDD',
      'CCCCCCCCGGCCCCCCCC',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRXPPPPPPP',
      'PPPPPPPIRRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPRRRRRRRRRRRRRRRP',
      'PPFFVPPPRRPPPPUPPP',
      'PPFFFPPPRRPPPVPPPP',
      'PPFFFPPPRRPPPPPPPP',
      'PPPPPPPPARPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP'
    ], ally: [8, 16], enemy: [8, 1], villages: [[4, 13], [13, 14]] },
    __yubi18: { rows: [
      'PPPPPPPPRPPPPPPPPP',
      'PPPPPPPPRPPPPPPPPP',
      'PPPPPFFFEPPPPPPPPP',
      'PPPPPFFFRPPPPPPPPP',
      'PPPPPFFFRPPPPPPPPP',
      'PPPPPPPPRPPFPPPPPP',
      'PPPPPPPPRPIPPPPFPP',
      'PPPPUPPPRPPPPPPPPP',
      'PPPPPFFFRVPPPPPPPP',
      'RRRRRRXRRRRRRRRRRR',
      'PPPPPFFFRPPPPPPPPP',
      'PPPPPPPPRPPPPVPFFF',
      'PPPPPVPPRPPPPPPFFF',
      'PPPPPPPPRUPPPPPFFF',
      'PPPPPPPPRPPPPPPPPP',
      'PPPPPPUPRPPPPPPPPP',
      'PPPPPPPPRAPPPPPPPP',
      'PPPPPPPPRPPPPPPPPP'
    ], ally: [9, 16], enemy: [8, 2], villages: [[5, 12], [13, 11], [9, 8]] },
    __yubi19: { rows: [
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPERPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMCCCCCGGCCCCCMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPIRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRXPPUPMMMM',
      'MMMMPVPPRRPPVPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPARPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM'
    ], ally: [8, 16], enemy: [8, 1], villages: [[5, 13], [12, 13]] },
    __yubi20: { rows: [
      'CCCPRCCCPRCCCPRPPP',
      'CDCPRCCCPRCCCPRPDP',
      'CCCERCCFPRCCCPRPPP',
      'PPPPRPPPPRPPPPRPPP',
      'RRRRVRRRRRRRRRRRRR',
      'CCCPRCCCPRCCCPRPPP',
      'CCCPRCCCPICDCPRPPP',
      'CCCPRCCCPRCCCPRPPP',
      'PPPPRPPPPRPPPPRPPP',
      'RRRRXRRRRRRRRRRRRR',
      'CCCPRCCCPRCCCPRPPP',
      'CCCPRCDCPRCCCPRPPP',
      'CCCPRCCCPRCCCPRPPP',
      'PPPPRPPPPRPVPPRPPP',
      'RRRRRRRRRRRRRRRRRR',
      'PPPPRPPPPRPPPPRPPP',
      'PDPPRPPPPRPPPPAPDP',
      'PPPPRPPPPRPPPPRPPP'
    ], ally: [14, 16], enemy: [3, 2], villages: [[4, 4], [11, 13]] },
  };
  Object.keys(YUBI_ARC_MAPS).forEach(function (k) {
    var d = YUBI_ARC_MAPS[k];
    SK.MAPS[k] = d.rows.slice();
    SK.MAP_META[k] = {
      cols: d.rows[0].length, rows: d.rows.length,
      allyBase: { x: d.ally[0], y: d.ally[1] },
      enemyBase: { x: d.enemy[0], y: d.enemy[1] },
      villages: d.villages.map(function (v) { return { type: 'village', x: v[0], y: v[1] }; }),
    };
  });

  /* ═══════════════════════════════════════════════════════════════════
     v7.02 — 유장전 16~60화 무대 45종 (생성 표)
     · 좌표·마을 자리는 build 단계에서 계산해 MAP_META 에 그대로 넣는다.
     ═══════════════════════════════════════════════════════════════════ */
  var YUBI_ARC_MAPS = {
    __yubi16: { rows: [
      'PPPPPPPPPRPPPPPPPP',
      'PPPPPPPPERPPPPFFFP',
      'PPPPPPPPPRUPPPFFFP',
      'PPPPPPPPPRPPPPFFFP',
      'PPPPPPPPPRPPPPPPPP',
      'FFFPPPPPPRPPPPPPPP',
      'FFFPPPPPPRPPPPPPPP',
      'FFFPPPPPPRPPPPPPPP',
      'PPPPPPPPPRFFFFPPPP',
      'RRRRRRIRRRRRRRRRRR',
      'PPPPPPPPPRPFFFPPPP',
      'PPPPPPPPPRXPPPPPPP',
      'PPPPPPPPPRPUPPPPPP',
      'PPPPVUPPPRPPPPPPPP',
      'PPPPPPPPPRPPPVPPPP',
      'PPPPPPPPPRPPPPPPPP',
      'PPPPPPPPARPPPPPPPP',
      'PPPPPPPPPRPPPPPPPP'
    ], ally: [8, 16], enemy: [8, 1], villages: [[4, 13], [13, 14]] },
    __yubi17: { rows: [
      'DDDDDDDDDDDDDDDDDD',
      'DDDHHDDDEDDDDDDDDD',
      'DDDDDDDDDDDDDDDDDD',
      'CCCCCCCCGGCCCCCCCC',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRXPPPPPPP',
      'PPPPPPPIRRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPRRRRRRRRRRRRRRRP',
      'PPFFVPPPRRPPPPUPPP',
      'PPFFFPPPRRPPPVPPPP',
      'PPFFFPPPRRPPPPPPPP',
      'PPPPPPPPARPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP'
    ], ally: [8, 16], enemy: [8, 1], villages: [[4, 13], [13, 14]] },
    __yubi18: { rows: [
      'PPPPPPPPRPPPPPPPPP',
      'PPPPPPPPRPPPPPPPPP',
      'PPPPPFFFEPPPPPPPPP',
      'PPPPPFFFRPPPPPPPPP',
      'PPPPPFFFRPPPPPPPPP',
      'PPPPPPPPRPPFPPPPPP',
      'PPPPPPPPRPIPPPPFPP',
      'PPPPUPPPRPPPPPPPPP',
      'PPPPPFFFRVPPPPPPPP',
      'RRRRRRXRRRRRRRRRRR',
      'PPPPPFFFRPPPPPPPPP',
      'PPPPPPPPRPPPPVPFFF',
      'PPPPPVPPRPPPPPPFFF',
      'PPPPPPPPRUPPPPPFFF',
      'PPPPPPPPRPPPPPPPPP',
      'PPPPPPUPRPPPPPPPPP',
      'PPPPPPPPRAPPPPPPPP',
      'PPPPPPPPRPPPPPPPPP'
    ], ally: [9, 16], enemy: [8, 2], villages: [[5, 12], [13, 11], [9, 8]] },
    __yubi19: { rows: [
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPERPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMCCCCCGGCCCCCMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPIRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRXPPUPMMMM',
      'MMMMPVPPRRPPVPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPARPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM'
    ], ally: [8, 16], enemy: [8, 1], villages: [[5, 13], [12, 13]] },
    __yubi20: { rows: [
      'CCCPRCCCPRCCCPRPPP',
      'CDCPRCCCPRCCCPRPDP',
      'CCCERCCFPRCCCPRPPP',
      'PPPPRPPPPRPPPPRPPP',
      'RRRRVRRRRRRRRRRRRR',
      'CCCPRCCCPRCCCPRPPP',
      'CCCPRCCCPICDCPRPPP',
      'CCCPRCCCPRCCCPRPPP',
      'PPPPRPPPPRPPPPRPPP',
      'RRRRXRRRRRRRRRRRRR',
      'CCCPRCCCPRCCCPRPPP',
      'CCCPRCDCPRCCCPRPPP',
      'CCCPRCCCPRCCCPRPPP',
      'PPPPRPPPPRPVPPRPPP',
      'RRRRRRRRRRRRRRRRRR',
      'PPPPRPPPPRPPPPRPPP',
      'PDPPRPPPPRPPPPAPDP',
      'PPPPRPPPPRPPPPRPPP'
    ], ally: [14, 16], enemy: [3, 2], villages: [[4, 4], [11, 13]] },
    __yubi21: { rows: [
      'DDDDDDDDDDDDDDDDDD',
      'DDDHHDDDDEDDDDDDDD',
      'DDDDDDDDDDDDDDDDDD',
      'DDDDDDDDDDDDDDDDDD',
      'CCCCCCCCCGGCCCCCCC',
      'PPPPPPPPPRRPPPPPPP',
      'PPPPPPPPPRRPPPPPPP',
      'PPPPPPPPPRRPPPPPPP',
      'PPPPPPPPPIRPPPPPPP',
      'PPPPPPPPPRRPPPPPPP',
      'PPPPPPPXPRRPPPPPPP',
      'PPPPPPPPPRRPPPPPPP',
      'PPRRRRRRRRRRRRRRRP',
      'PPFFVPPPPRRPPPVPPP',
      'PPFFFPPPPRRPPPPPPP',
      'PPFFFPPPPRRPPPPPPP',
      'PPPPPPPPARRPPPPPPP',
      'PPPPPPPPPRRPPPPPPP'
    ], ally: [8, 16], enemy: [9, 1], villages: [[4, 13], [14, 13]] },
    __yubi22: { rows: [
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPERPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMCCCCCGGCCCCCMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRIPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPXRRPPPPMMMM',
      'MMMMPVPPRRPPUVMMMM',
      'MMMMPFPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPARPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM'
    ], ally: [8, 16], enemy: [8, 1], villages: [[5, 12], [13, 12]] },
    __yubi23: { rows: [
      'PPPPPPPPWWPPPPPPPP',
      'PPPPPPPPWWPPPEPPPP',
      'PPPFPPPPWWPPPPPPPP',
      'PPPPPPPPWWPPPPPPPP',
      'RRRRRRRRRRRRRRRRRR',
      'PPPPPPPPBBPPRPPPPP',
      'PPPPPPPPBBPPRPPPPP',
      'PPPPPPPPWWPPXPPPPP',
      'PPPPPPPPWWFPRPPPPP',
      'PPPPPIPPWWPPRPPPPP',
      'PPPPPPPPWWPPRPPPPP',
      'PPPPPPPPSSPPRPPPPP',
      'PPPPPPPPSSPPRPPPPP',
      'PPPPVPPPWWPPRPVPPP',
      'RRRRRRRRRRRRRRRRRR',
      'PPPPPPPAWWFPPPPPPP',
      'PPPPPPPPWWPPPPPPPP',
      'PPPPPPPPWWPPPPPPPP'
    ], ally: [7, 15], enemy: [13, 1], villages: [[4, 13], [14, 13]] },
    __yubi24: { rows: [
      'DDDDDDDDDDDDDDDDDD',
      'DDDHHDDDEDDDDDDDDD',
      'DDDDDDDDDDDDDDDDDD',
      'CCCCCCCCGGCCCCCCCC',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPIRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRPXPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPRVRRRRRRRRRRRRRP',
      'PPFFFPPPRRPPPPVPPP',
      'PPFFFPPPRRPPPPPPPP',
      'PPFFFPPPRRPPPPPPPP',
      'PPPPPPPPARPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP'
    ], ally: [8, 16], enemy: [8, 1], villages: [[3, 12], [14, 13]] },
    __yubi25: { rows: [
      'PPPPPPPPPRPPPPPPPP',
      'PPPPPPPPPRPPPPPFFF',
      'PPPPPPPPPEPPPPPFFF',
      'PPPPPPPPPRPPPPPFFF',
      'PPPPPPPPPRPPPPPPPP',
      'PFFFPPPPPRPPPPPPPP',
      'PFFFPPPPPRPPPPPPPP',
      'PFFFPPPPPIPPPPPPPP',
      'PPPPPPPPPRPPPPPPPP',
      'RRRRRRRRRRRRRRRRRR',
      'PPPPPPXUPRPPPPPPPP',
      'PPPPFPPPPRPPPPPPPP',
      'PPPPVPPPPRPPPVPPPP',
      'PPPPPPPPPRPPPPPPPP',
      'PPPPPPFFFRPPPFPPPP',
      'PPPPPPFFFRPUPPPPPP',
      'PPPPPPFFARPPPPPPPP',
      'PPPPPPPPPRPPPPPPPP'
    ], ally: [8, 16], enemy: [9, 2], villages: [[4, 12], [13, 12]] },
    __yubi26: { rows: [
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPERPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMCCCCCGGCCCCCMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPIRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPVPMMMM',
      'MMMMPVPPRXPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPARPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM'
    ], ally: [8, 16], enemy: [8, 1], villages: [[5, 13], [12, 12]] },
    __yubi27: { rows: [
      'DDDDDDDDDDDDDDDDDD',
      'DDDHHDDDEDDDDDDDDD',
      'DDDDDDDDDDDDDDDDDD',
      'CCCCCCCCGGCCCCCCCC',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPIRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRXPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPRRRRRRRRRRRVRRRP',
      'PPFFVPPPRRPPPPUPPP',
      'PPFFFPPPRRPPPPPPPP',
      'PPFFFPPPRRPPPPPPPP',
      'PPPPPPPPARPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP'
    ], ally: [8, 16], enemy: [8, 1], villages: [[4, 13], [13, 12]] },
    __yubi28: { rows: [
      'PPPPPPPPRPPPPPPPPP',
      'PPPPPPPPRPPPPPPPPP',
      'PPPPPPPPRPPPPPPPPP',
      'PPPFFFPPRPPPPPEPPP',
      'PPPFFFPPRPPPPPPPPP',
      'PPPFFFPPRPNNNNNNNN',
      'PPPPPPPPRPNPPPPPPP',
      'PPPPPPPPRPNPPPPPPP',
      'PPPPPPPIRPNPPPPPPP',
      'PPPPPPPPRPNPPPPPPP',
      'PPPPPPPPRPPPPPPPPP',
      'RRRRRRRRRRRRRRRRRR',
      'PPPUPPPPRPXPFFFPPP',
      'PPPPVPPPRPPPVFFPPP',
      'PPPPPPPPRPPPFFFPPP',
      'PPPPPPPPRPPPPPPPPP',
      'PPPPPPPPAPPPPPPPPP',
      'PPPPPPPPRPPPPPPPPP'
    ], ally: [8, 16], enemy: [14, 3], villages: [[4, 13], [12, 13]] },
    __yubi29: { rows: [
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPERPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMCCCCCGGCCCCCMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRIPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPVPPRRPPUPMMMM',
      'MMMMPFPXRRPPVPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPARPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM'
    ], ally: [8, 16], enemy: [8, 1], villages: [[5, 12], [12, 13]] },
    __yubi30: { rows: [
      'PPPPPPPPRPPPPPPPPP',
      'PPPPPPPPRPPPPPPPPP',
      'PPPPPPPPEPPPPPPPPP',
      'PPPPPPPPRPPPPPPPPP',
      'PPPPPPPPRPPPPPPPPP',
      'PPPPPPPPRPPPPPPPPP',
      'PPPPPPPFRPPPPPPPPP',
      'PPPPPPPPRPPPPPPPPP',
      'PPPPPPPPRIPPPFPPPP',
      'RRRRRRRRRRRRRRRRRR',
      'PPPPPPPPRPPXUPPPPP',
      'PPPPPPPPRPFPPPPPPP',
      'PPPPPVPPRPPPPVPPPP',
      'PPPPPPPPRPPPPPPPPP',
      'PPPPPPPPRPPPPPPPPP',
      'PPPPPPUPRPPPPUPPPP',
      'PPPPPPPPAPPPPPPPPP',
      'PPPPPPPPRPPPPPPPPP'
    ], ally: [8, 16], enemy: [8, 2], villages: [[5, 12], [13, 12]] },
    __yubi31: { rows: [
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPERPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMCCCCCGGCCCCCMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPIRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRXPPVPMMMM',
      'MMMMPVPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPARPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM'
    ], ally: [8, 16], enemy: [8, 1], villages: [[5, 13], [12, 12]] },
    __yubi32: { rows: [
      'DDDDDDDDDDDDDDDDDD',
      'DDDHHDDDEDDDDDDDDD',
      'DDDDDDDDDDDDDDDDDD',
      'DDDDDDDDDDDDDDDDDD',
      'DDDDDDDDDDDDDDDDDD',
      'DDDDDDDDDDDDDDDDDD',
      'CCCCCCCCGGCCCCCCCC',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPIRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRXPPPPPPP',
      'PPRRRRRRRRRRRRRRRP',
      'PPFFVPPPRRPPPVUPPP',
      'PPFFFPPPRRPPPPPPPP',
      'PPFFFPPPARPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP'
    ], ally: [8, 15], enemy: [8, 1], villages: [[4, 13], [13, 13]] },
    __yubi33: { rows: [
      'CCCPRCCCPRCCCPRPPP',
      'CDCPECCCPRCCCPRPDP',
      'CCCPRCCFPRCCCPRPPP',
      'PPPPRPPPPRPPPPRPPP',
      'RRRRVRRRRRRRRRRRRR',
      'CCCPRCCCPRCCCPRPPP',
      'CCCPRCCCPRCDCPRPPP',
      'CCCPRCCCPICCCPRPPP',
      'PPPPRPPPPRPPPPRPPP',
      'RRRRRRRRRRRRRRRRRR',
      'CCCPRCCCPRCCCPRPPP',
      'CCCPRCDCPRCCCPRPPP',
      'CCCPXCCCPRCCCPRPPP',
      'PPPPRPPPPRPVPPRPPP',
      'RRRRRRRRRRRRRRRRRR',
      'PPPPRPPPPRPPPPRPPP',
      'PDPPRPPPPRPPPPRADP',
      'PPPPRPPPPRPPPPRPPP'
    ], ally: [15, 16], enemy: [4, 1], villages: [[4, 4], [11, 13]] },
    __yubi34: { rows: [
      'PPPPPPPPPRPPPPPPPP',
      'PPPPPPPFFRPPPPPPPP',
      'PPPPFFFFERPFFFPPPP',
      'PPPPFFFFFRPFFFPPPP',
      'PPPPFFFPPRPFFFPPPP',
      'PPPPPPPPPRPPPPPPPP',
      'PPPPPPPPPRPPPPPPPP',
      'PPPPPPPPPIFPPPPPPP',
      'PPPPPPPPPRPPPPPPPP',
      'RRRRRRRRRRRRRRRRRR',
      'PPPPPPPXPRPPPPPPPP',
      'PPPPPPPPPRPPUPPPPP',
      'PPPPPVPPPRPPPVPPPP',
      'PPPPPPPPPRPPPPPPPP',
      'PUPPPUPPPRPPPPPPPP',
      'PPPPPPPPPRPPPPPPPP',
      'PPPPPPPPPAPPPPPPPP',
      'PPPPPPPPPRPPPPPPPP'
    ], ally: [9, 16], enemy: [8, 2], villages: [[5, 12], [13, 12]] },
    __yubi35: { rows: [
      'PPWWEPPPPPPPPRPPPP',
      'PPWWPPPPPPPPPRPPPP',
      'PPPWWPPPPPPPPRPPPP',
      'PPPPWWPPPPPPPRPFPP',
      'PPPPVWWPPPPPPRPPPP',
      'PPPPPWWPPPPPXRPPPP',
      'PPPPPPSSPPPPPRPPPP',
      'PPPPPPPSSPPPPRPPPP',
      'PPPPPPPPWWPPPRPPPP',
      'PPPPPPPPWWIPPRPPPP',
      'PPPPPPPPPWWPPRPPPP',
      'PPPPPPPPPPWWPRPPPP',
      'PPPPPPPPPPPBBRVPPP',
      'PPPPPPPPPPPBBRPPPP',
      'PPPPPPPPPPPPWRPPPP',
      'RRRJRRRRRRRRRRRRRR',
      'PPPPPPPPPPPPPAWWPP',
      'PPPPPPPPPPPPPPWWPP'
    ], ally: [13, 16], enemy: [4, 0], villages: [[14, 12], [4, 4]] },
    __yubi36: { rows: [
      'DDDDDDDDDDDDDDDDDD',
      'DDDHHDDDDEDDDDDDDD',
      'DDDDDDDDDDDDDDDDDD',
      'CCCCCCCCCGGCCCCCCC',
      'PPPPPPPPPRRPPPPPPP',
      'PPPPPPPPPRRPPPPPPP',
      'PPPPPPPPPRRPPPPPPP',
      'PPPPPPPPPRRPPPPPPP',
      'PPPPPPPPPIRPPPPPPP',
      'PPPPPPPPPRRPPPPPPP',
      'PPPPPPPPPRRPPPPPPP',
      'PPPPPPPXPRRPPPPPPP',
      'PPRRRRRRRRRRRRVRRP',
      'PPFFVPPPPRRPPPUPPP',
      'PPFFFPPPPRRPPPPPPP',
      'PPFFFPPPPRRPPPPPPP',
      'PPPPPPPPPARPPPPPPP',
      'PPPPPPPPPRRPPPPPPP'
    ], ally: [9, 16], enemy: [9, 1], villages: [[4, 13], [14, 12]] },
    __yubi37: { rows: [
      'PPPPPPPPPRPPPPPPPP',
      'PPPPPPPPPRPPPPPPPP',
      'PPPPPPPPPEPPPPPPPP',
      'PPPPPPPPPRPPPPPPPP',
      'PPPPPPPPPRPPPPPFPP',
      'PPPPPPPPPRPPPPPPPP',
      'PPPPPPPPPRPPPPPPPP',
      'PPPPPPPPPRUPPPPPPP',
      'PPPUPPPPIRPPPPPPPP',
      'RRRRRRRRRRRRRRRRRR',
      'PPPUPPPPPRPPPPFFFP',
      'PPPFPPPPPRPXPPFFFP',
      'PPPPVPPPPRPPFVFFFP',
      'PPPPPPPPPRPPFFFPPP',
      'PPPPPPPPPRPPFFFPPP',
      'PPPPPPPPPRPPPPPPPP',
      'PPPPPPPPARPPPPPPPP',
      'PPPPPPPPPRPPPPPPPP'
    ], ally: [8, 16], enemy: [9, 2], villages: [[4, 12], [13, 12]] },
    __yubi38: { rows: [
      'PPPPPPPPWWPPPPPPPP',
      'PPPPPPPPWWPPPEPPPP',
      'PPPPPPPPWWPPPPPPPP',
      'PPPPFPPPWWPPPPPPPP',
      'RRRRRRRRRRRRRRRRRR',
      'PPPPPPPPWWPPRPPPPP',
      'PPPPPPPPBBPPRPPPPP',
      'PPPPPPPPBBPPRPPPPP',
      'PPPPPXPPWWPPRPFPPP',
      'PPPPPPPPWWPPRPPPPP',
      'PPPPPPPPWWIPRPPPPP',
      'PPPPPPPPWWPPRPPPPP',
      'PPPPPPPPSSPPRPPPPP',
      'PPPPVPPPSSPPFPVPPP',
      'RRRRRRRRRRRRRRRRRR',
      'PPPPPPPAWWPPPPPPPP',
      'PPPPPPPPWWPPPPPPPP',
      'PPPPPPPPWWPPPPPPPP'
    ], ally: [7, 15], enemy: [13, 1], villages: [[4, 13], [14, 13]] },
    __yubi39: { rows: [
      'DDDDDDDDDDDDDDDDDD',
      'DDDHHDDDEDDDDDDDDD',
      'DDDDDDDDDDDDDDDDDD',
      'DDDDDDDDDDDDDDDDDD',
      'CCCCCCCCGGCCCCCCCC',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPIRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRXPPPPPPP',
      'PPRRRRRRRRRRRVRRRP',
      'PPFFVPPPRRPPPPUPPP',
      'PPFFFPPPRRPPPPPPPP',
      'PPFFFPPPRRPPPPPPPP',
      'PPPPPPPPARPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP'
    ], ally: [8, 16], enemy: [8, 1], villages: [[4, 13], [13, 12]] },
    __yubi40: { rows: [
      'PPPPPPPPRPPPPPPPPP',
      'PPPPPPPPRPPPPPPPPP',
      'PPPPPPPPRPPPPPPPPP',
      'PPPFFFPPRPPPPEPPPP',
      'PPPFFFPPRPNNNNNNNN',
      'PPPFFFPPRPNPPPPPPP',
      'PPPPPPPPRPNPPPPPPP',
      'PPPPPPPPRPNPPPPPPP',
      'PPPPPPPPRPNPPPPPPP',
      'PPPPPPPIRPPPPPPPPP',
      'PPPPPPPPRPPPPPPPPP',
      'RRRRRRRRRRRRRRRRRR',
      'PPPUPPPPRPPXFFFPPP',
      'PPPPVPPPRPPPVFFPPP',
      'PPPPPPPPRPPPFFFPPP',
      'PPPPPPPPRPPPPPPPPP',
      'PPPPPPPPRAPPPPPPPP',
      'PPPPPPPPRPPPPPPPPP'
    ], ally: [9, 16], enemy: [13, 3], villages: [[4, 13], [12, 13]] },
    __yubi41: { rows: [
      'DDDDDDDDDDDDDDDDDD',
      'DDDHHDDDDEDDDDDDDD',
      'DDDDDDDDDDDDDDDDDD',
      'CCCCCCCCCGGCCCCCCC',
      'PPPPPPPPPRRPPPPPPP',
      'PPPPPPPPPRRPPPPPPP',
      'PPPPPPPPPRRPPPPPPP',
      'PPPPPPPPPRRPPPPPPP',
      'PPPPPPPPPIRPPPPPPP',
      'PPPPPPPPPRRPPPPPPP',
      'PPPPPPPXPRRPPPPPPP',
      'PPPPPPPPPRRPPPPPPP',
      'PPRRRRRRRRRRRRRRRP',
      'PPFFVPPPPRRPPPVPPP',
      'PPFFFPPPPRRPPPPPPP',
      'PPFFFPPPPRRPPPPPPP',
      'PPPPPPPPPARPPPPPPP',
      'PPPPPPPPPRRPPPPPPP'
    ], ally: [9, 16], enemy: [9, 1], villages: [[4, 13], [14, 13]] },
    __yubi42: { rows: [
      'PPWWPPPPPPPPPRPPPP',
      'PPWWPPPPPPPPPREPPP',
      'PPPWWPPPPPPPPRPPPP',
      'PPPPWWPPPPPPPRPFPP',
      'PPPPPWWPPPPPPRPPPP',
      'PPPPPWWPPPPPPRPPPP',
      'PPPPPPSSPPPPPRPPPP',
      'PPPPPPPSSPPPPRPPPP',
      'PPPPPPPPWWPPPRPPPP',
      'PPPPPPPPWWPPPRPPPP',
      'PPPPPPPPPWWPPRPPPP',
      'PPPPPPPPPPWWPRPPPP',
      'PPPPPPPPPPPXBRPPPP',
      'PPPVPPPPPPPBBRVPPP',
      'PPPPPPPPPPPPWRPPPP',
      'RRRJRRRRRRRRRRRRRR',
      'PPPPAPPPPPPPPPWWPP',
      'PPPPPPPPPPPPPPWWPP'
    ], ally: [4, 16], enemy: [14, 1], villages: [[3, 13], [14, 13]] },
    __yubi43: { rows: [
      'PPPPPPPPPRPPPPPPPP',
      'PPPPPPPPERPPPPPPPP',
      'PPPPPPPPPRPPPPPPPP',
      'PPPPPPPPPRPPPPPPPP',
      'PPPPPPPPPRPPPUPPPP',
      'PPPPPPPPPRPPPPPPPP',
      'PPFPPPPPPRPPPPPPPP',
      'PPPPPPPPPRPPPPPFPP',
      'PPPPPPPPPIPPPPPPPP',
      'RRRRRRRRRRRRRRRRRR',
      'FFFPPPPPPRPFFFFFFP',
      'FFFPPPXPPRPFFFFFFP',
      'PPPPVPPPPRPFFVFFFP',
      'PPPPPPPPPRPPPPPPPP',
      'PPPPPPPPPRPPPPPPPP',
      'PPUPUPPPPRPPPPPPPP',
      'PPPPPPPPARPPPPPPPP',
      'PPPPPPPPPRPPPPPPPP'
    ], ally: [8, 16], enemy: [8, 1], villages: [[4, 12], [13, 12]] },
    __yubi44: { rows: [
      'PPPPPPPPRPPPPPPPPP',
      'PPPPPPPPRPPPPPPPPP',
      'PPPPPPPPRPPPPPPPPP',
      'PPPFFFPPRPPPPEPPPP',
      'PPPFFFPPRPPPPPPPPP',
      'PPPFFFPPRPNNNNNNNN',
      'PPPPPPPPRPNPPPPPPP',
      'PPPPPPPPRPNPPPPPPP',
      'PPPPPPPPRPNPPPPPPP',
      'PPPPPPPPIPNPPPPPPP',
      'PPPPPPPPRPPPPPPPPP',
      'RRRRRRRRRRRRRRRRRR',
      'PPPUPPPPRPXPVFFPPP',
      'PPPPVPPPRPPPFFFPPP',
      'PPPPPPPPRPPPFFFPPP',
      'PPPPPPPPRPPPPPPPPP',
      'PPPPPPPPAPPPPPPPPP',
      'PPPPPPPPRPPPPPPPPP'
    ], ally: [8, 16], enemy: [13, 3], villages: [[4, 13], [12, 12]] },
    __yubi45: { rows: [
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPERPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMCCCCCGGCCCCCMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPIRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPVPPRRXPVPMMMM',
      'MMMMPFPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM',
      'MMMMPPPPARPPPPMMMM',
      'MMMMPPPPRRPPPPMMMM'
    ], ally: [8, 16], enemy: [8, 1], villages: [[5, 12], [12, 12]] },
    __yubi46: { rows: [
      'DDDDDDDDDDDDDDDDDD',
      'DDDHHDDDEDDDDDDDDD',
      'DDDDDDDDDDDDDDDDDD',
      'CCCCCCCCGGCCCCCCCC',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPIRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRPXPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPRRRRRRRRRRRRRRRP',
      'PPFVFPPPRRPPPPVPPP',
      'PPFFFPPPRRPPPPPPPP',
      'PPFFFPPPRRPPPPPPPP',
      'PPPPPPPPARPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP'
    ], ally: [8, 16], enemy: [8, 1], villages: [[3, 13], [14, 13]] },
    __yubi47: { rows: [
      'CCCPRCCCPRCCCPRPPP',
      'CDCPRCCCPRCCCPRPDP',
      'CCCPECCFPRCCCPRPPP',
      'PPPPRPPPPRPPPPRPPP',
      'RRRRVRRRRRRRRRRRRR',
      'CCCPRCCCPRCCCPRPPP',
      'CCCPRCCCPRCDCPRPPP',
      'CCCPRCCCPICCCPRPPP',
      'PPPPRPPPPRPPPPRPPP',
      'RRRRRRRRRRRRRRRRRR',
      'CCCPRCCCPRCCCPRPPP',
      'CCCPRCDCPRCCCPRPPP',
      'CCCPRCCCPRCCCPRPPP',
      'PPPPRPPPPRPVPPRPPP',
      'RRRRRRRRRRRRRRRRRR',
      'PPPPRPPPPRPPPPRPPP',
      'PDPPRPPPPRPPPPRADP',
      'PPPPRPPPPRPPPPRPPP'
    ], ally: [15, 16], enemy: [4, 2], villages: [[4, 4], [11, 13]] },
    __yubi48: { rows: [
      'CCCPRCCCPRCCCPRPPP',
      'CDCERCCCPRCCCPRPDP',
      'CCCPRCCFPRCCCPRPPP',
      'PPPPRPPPPRPPPPRPPP',
      'RRRRRRRRRRRRRRRRRR',
      'CCCPRCCCPRCCCPRPPP',
      'CCCPRCCCPRCDCPRPPP',
      'CCCPXCCCPRCCCPRPPP',
      'PPPPRPPPPRPPPPRPPP',
      'RRRRRRRRRRRVRRRRRR',
      'CCCPRCCCPRCCCPRPPP',
      'CCCPVCDCPRCCCPRPPP',
      'CCCPRCCCPRCCCPRPPP',
      'PPPPRPPPPRPPPPRPPP',
      'RRRRRRRRRRRRRRRRRR',
      'PPPPRPPPPRPPPPRPPP',
      'PDPPRPPPPRPPPPAPDP',
      'PPPPRPPPPRPPPPRPPP'
    ], ally: [14, 16], enemy: [3, 1], villages: [[4, 11], [11, 9]] },
    __yubi49: { rows: [
      'DDDDDDDDDDDDDDDDDD',
      'DDDHHDDDEDDDDDDDDD',
      'DDDDDDDDDDDDDDDDDD',
      'DDDDDDDDDDDDDDDDDD',
      'CCCCCCCCGGCCCCCCCC',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPIRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP',
      'PPRRRRRRRRXRRRRRRP',
      'PPFFVPPPRRPPPVUPPP',
      'PPFFFPPPRRPPPPPPPP',
      'PPFFFPPPRRPPPPPPPP',
      'PPPPPPPPARPPPPPPPP',
      'PPPPPPPPRRPPPPPPPP'
    ], ally: [8, 16], enemy: [8, 1], villages: [[4, 13], [13, 13]] },
    __yubi50: { rows: [
      'DDDDDDDDDDDDDDDDDD',
      'DDDHHDDDDEDDDDDDDD',
      'CCCCCCCCCGGCCCCCCC',
      'PPPPPPPPPRRPPPPPPP',
      'PPPPPPPPPRRPPPPPPP',
      'PPPPPPPPPRRPPPPPPP',
      'PPPPPPPPPRRPPPPPPP',
      'PPPPPPPPPIRPPPPPPP',
      'PPPPPPPPPRRPPPPPPP',
      'PPPPPPPPPRRPPPPPPP',
      'PPPPPPPXPRRPPPPPPP',
      'PPPPPPPPPRRPPPPPPP',
      'PPRVRRRRRRRRRRVRRP',
      'PPFFFPPPPRRPPPUPPP',
      'PPFFFPPPPRRPPPPPPP',
      'PPFFFPPPPRRPPPPPPP',
      'PPPPPPPPPARPPPPPPP',
      'PPPPPPPPPRRPPPPPPP'
    ], ally: [9, 16], enemy: [9, 1], villages: [[3, 12], [14, 12]] },
  };
  Object.keys(YUBI_ARC_MAPS).forEach(function (k) {
    var d = YUBI_ARC_MAPS[k];
    SK.MAPS[k] = d.rows.slice();
    SK.MAP_META[k] = {
      cols: d.rows[0].length, rows: d.rows.length,
      allyBase: { x: d.ally[0], y: d.ally[1] },
      enemyBase: { x: d.enemy[0], y: d.enemy[1] },
      villages: d.villages.map(function (v) { return { type: 'village', x: v[0], y: v[1] }; }),
    };
  });
})();
