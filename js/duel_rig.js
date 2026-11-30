/* ══════════════════════════════════════════════════════════════════════
   duel_rig.js — 삼국지 : 꼬마 일기토 대난투  v3 도트 SD 파츠 리거
   ─ 원본 도트 SD 일러스트(assets/units/**)에서 잘라낸 파츠
     (머리·몸통·손·무기·장화)를 관절로 이어 60fps 로 움직인다.
   ─ 리깅 0값 = 원화 그대로의 자세. 그 위에 관절 회전만 더하므로
     가만히 있을 때는 게임 본편의 도트 아트와 100% 같다.
   ─ 파츠·관절 좌표는 tools/duel_parts_build.py 가 만든 js/duel_parts.js.
   ─ duel.html 전용. localStorage·본편 전역변수를 쓰지 않는다.
   ══════════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  var TAU = Math.PI * 2;
  var SPR_H = 220;                       // 원본 캐릭터 키(px) — fighter.h 가 이 크기
  var PARTS = root.DUEL_PARTS || {};
  var IMG = Object.create(null);
  var SILC = Object.create(null);
  var SMOOTH = false;                    // 도트 픽셀 유지
  var BASE = root.DUEL_ASSET_BASE || '';  // 파츠 경로 접두(검수 페이지에서 '../' 지정)

  /* ─────────────────────────── 이미지 로드 ─────────────────────────── */
  var PENDING = [];                      // 로드 전에 요청된 초상 — 로드되면 다시 그린다
  (function preload() {
    for (var k in PARTS) {
      var d = PARTS[k];
      for (var n in d.parts) {
        var im = new Image();
        im.onload = function () { flushPending(); };
        im.src = BASE + 'assets/duel_parts/' + k + '/' + n + '.webp';
        IMG[k + '/' + n] = im;
      }
    }
  })();
  function flushPending() {
    if (!PENDING.length) return;
    var list = PENDING.slice();
    PENDING.length = 0;
    for (var i = 0; i < list.length; i++) {
      var a = list[i];
      try { drawPortrait(a[0], a[1], a[2], a[3]); } catch (e) { }
    }
  }

  function imgOf(key, name) {
    var im = IMG[key + '/' + name];
    return (im && im.complete && im.naturalWidth) ? im : null;
  }
  function ready(key) {
    var d = PARTS[key];
    if (!d) return false;
    for (var n in d.parts) if (!imgOf(key, n)) return false;
    return true;
  }
  function silOf(key, name, color) {
    var id = key + '|' + name + '|' + color;
    if (SILC[id]) return SILC[id];
    var im = imgOf(key, name);
    if (!im) return null;
    var cv = document.createElement('canvas');
    cv.width = im.naturalWidth; cv.height = im.naturalHeight;
    var g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(im, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = color;
    g.fillRect(0, 0, cv.width, cv.height);
    SILC[id] = cv;
    return cv;
  }

  /* ─────────────────────────── 수학 ─────────────────────────── */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function easeIn(t) { return t * t * t; }
  function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  /* ─────────────────────────── 자세 채널 ─────────────────────────── */
  /* 모든 값 0 = 원화 그대로. 각도 = rad(로컬 +x = 정면, +y = 아래) */
  function basePose() {
    return {
      bob: 0, air: 0, rot: 0, lean: 0, hipY: 0,
      headA: 0, headX: 0, headY: 0,
      armF: 0, armFX: 0, armFY: 0,
      armB: 0, armBX: 0, armBY: 0,
      wA: 0, wX: 0, wY: 0,
      legB: 0, legF: 0, sq: 1, two: 0, expr: 'idle'
    };
  }
  function P(o) { var b = basePose(), k; for (k in o) b[k] = o[k]; return b; }
  function mixPose(a, b, t) {
    var o = {}, k;
    for (k in a) {
      var va = a[k], vb = (k in b) ? b[k] : va;
      o[k] = (typeof va === 'number' && typeof vb === 'number') ? va + (vb - va) * t
        : (t < 0.5 ? va : vb);
    }
    for (k in b) if (!(k in o)) o[k] = b[k];
    return o;
  }
  function keys(list, u) {
    if (u <= list[0][0]) return list[0][1];
    for (var i = 1; i < list.length; i++) {
      if (u <= list[i][0]) {
        var a = list[i - 1], b = list[i];
        var k = (u - a[0]) / Math.max(1e-4, b[0] - a[0]);
        return mixPose(a[1], b[1], (b[2] || easeInOut)(clamp(k, 0, 1)));
      }
    }
    return list[list.length - 1][1];
  }

  /* ─────────────────────────── 기본 동작 ─────────────────────────── */
  var POSE = {};

  POSE.idle = function (f, t) {
    var b = P();
    var s = Math.sin(t * 2.3), s2 = Math.sin(t * 2.3 + 1.1);
    b.bob = s * 1.1;
    b.lean = 0.012 + s * 0.012;
    b.headA = s2 * 0.028;
    b.headY = s * 0.8;
    b.armF = s * 0.035;
    b.armB = -s * 0.03;
    b.wA = s2 * 0.03;
    b.legB = -0.015; b.legF = 0.02;
    b.expr = 'idle';
    return b;
  };

  POSE.walk = function (f, ph) {
    var b = P();
    var s = Math.sin(ph), c = Math.cos(ph);
    b.legB = -s * 0.30;
    b.legF = s * 0.30;
    b.bob = -Math.abs(s) * 2.6;
    b.lean = 0.075;
    b.headA = Math.abs(s) * 0.02;
    b.armF = -s * 0.14;
    b.armB = s * 0.16;
    b.wA = -s * 0.06;
    b.hipY = Math.abs(c) * 0.6;
    b.expr = 'idle';
    return b;
  };

  /* ── 무기 계열별 공격 키프레임 (u = 0..1) ── */
  var ATK = {
    /* 대도류 — 1타 내려베기 / 2타 올려베기 / 3타 뛰어내려찍기 */
    dao: [
      [[0, P({ lean: -0.02 })],
       [0.26, P({ lean: -0.13, armF: -0.55, wA: -1.05, headA: -0.06, bob: -1.5, legB: 0.08 }), easeOut],
       [0.44, P({ lean: 0.26, armF: 0.30, wA: 0.85, headA: 0.10, bob: 1.5, hipY: 2 }), easeIn],
       [0.62, P({ lean: 0.20, armF: 0.24, wA: 0.62, headA: 0.06, hipY: 1 }), easeOut],
       [1, P({ lean: 0.02 })]],
      [[0, P({ lean: 0.02 })],
       [0.24, P({ lean: 0.16, armF: 0.55, wA: 0.95, headA: 0.12, hipY: 2.5, legB: 0.12 }), easeOut],
       [0.46, P({ lean: -0.16, armF: -0.62, wA: -1.15, headA: -0.10, bob: -2.5, legB: -0.10 }), easeIn],
       [0.68, P({ lean: -0.08, armF: -0.30, wA: -0.55 }), easeOut],
       [1, P({ lean: 0.02 })]],
      [[0, P({ lean: 0.02 })],
       [0.22, P({ lean: -0.18, armF: -0.75, wA: -1.30, headA: -0.12, hipY: 3, legB: 0.16, legF: -0.10 }), easeOut],
       [0.40, P({ lean: 0.10, armF: -0.85, wA: -1.45, air: 16, headA: -0.05, legB: -0.18, legF: 0.14 }), easeOut],
       [0.56, P({ lean: 0.34, armF: 0.22, wA: 0.80, air: 4, headA: 0.16, hipY: 3, legB: 0.10, legF: -0.06 }), easeIn],
       [0.72, P({ lean: 0.24, armF: 0.16, wA: 0.55, headA: 0.10 }), easeOut],
       [1, P({ lean: 0.02 })]]
    ],
    /* 창류 — 연속 찌르기 */
    spear: [
      [[0, P({})],
       [0.22, P({ armFX: -5, armF: -0.10, wA: -0.20, lean: -0.10, headA: -0.04, hipY: 1.5 }), easeOut],
       [0.40, P({ armFX: 15, armF: 0.10, wA: 0.10, lean: 0.22, headA: 0.08 }), easeIn],
       [0.60, P({ armFX: 6, lean: 0.10 }), easeOut],
       [1, P({})]],
      [[0, P({})],
       [0.20, P({ armFX: -6, armF: -0.14, wA: -0.16, lean: -0.12, hipY: 2 }), easeOut],
       [0.38, P({ armFX: 18, armF: 0.14, wA: 0.14, lean: 0.26, headA: 0.10, legB: 0.12 }), easeIn],
       [0.58, P({ armFX: 7, lean: 0.12 }), easeOut],
       [1, P({})]],
      [[0, P({})],
       [0.20, P({ armFX: -8, armFY: -4, armF: -0.20, wA: -0.30, lean: -0.16, air: 6, legB: 0.14 }), easeOut],
       [0.36, P({ armFX: 22, armFY: 2, air: 14, wA: 0.05, lean: 0.30, headA: 0.14, legB: -0.16, legF: 0.12 }), easeIn],
       [0.56, P({ armFX: 10, air: 2, lean: 0.16 }), easeOut],
       [1, P({})]]
    ],
    /* 검류 — 빠른 베기(쌍검) */
    sword: [
      [[0, P({})],
       [0.20, P({ armF: -0.45, wA: -0.75, lean: -0.10, headA: -0.04 }), easeOut],
       [0.36, P({ armF: 0.30, wA: 0.85, lean: 0.22, headA: 0.08, hipY: 1.5 }), easeIn],
       [0.56, P({ armF: 0.16, wA: 0.45, lean: 0.10 }), easeOut],
       [1, P({})]],
      [[0, P({})],
       [0.18, P({ armF: 0.40, wA: 0.75, lean: 0.16, hipY: 2 }), easeOut],
       [0.34, P({ armF: -0.50, wA: -0.95, lean: -0.14, headA: -0.06, bob: -1.5 }), easeIn],
       [0.54, P({ armF: -0.25, wA: -0.45 }), easeOut],
       [1, P({})]],
      [[0, P({})],
       [0.18, P({ armF: -0.55, wA: -0.90, lean: -0.14, air: 8, legB: 0.14 }), easeOut],
       [0.34, P({ armF: 0.40, wA: 1.05, lean: 0.30, air: 12, headA: 0.12, legB: -0.14, legF: 0.10 }), easeIn],
       [0.54, P({ armF: 0.18, wA: 0.50, air: 2, lean: 0.14 }), easeOut],
       [1, P({})]]
    ],
    /* 부채 — 바람 밀치기 */
    fan: [
      [[0, P({})],
       [0.26, P({ armF: -0.35, wA: -0.55, lean: -0.12, headA: -0.05 }), easeOut],
       [0.44, P({ armF: 0.40, wA: 0.75, lean: 0.20, headA: 0.08 }), easeIn],
       [0.62, P({ armF: 0.22, wA: 0.40 }), easeOut],
       [1, P({})]],
      [[0, P({})],
       [0.24, P({ armF: 0.30, wA: 0.55, lean: 0.14 }), easeOut],
       [0.42, P({ armF: -0.45, wA: -0.85, lean: -0.14, headA: -0.06 }), easeIn],
       [0.62, P({ armF: -0.20, wA: -0.40 }), easeOut],
       [1, P({})]],
      [[0, P({})],
       [0.22, P({ armF: -0.55, wA: -0.95, lean: -0.16, air: 10, legB: 0.14 }), easeOut],
       [0.40, P({ armF: 0.55, wA: 1.10, lean: 0.28, air: 14, headA: 0.12 }), easeIn],
       [0.62, P({ armF: 0.25, wA: 0.55, air: 2 }), easeOut],
       [1, P({})]]
    ],
    /* 활 — 시위 당기고 놓기 */
    bow: [
      [[0, P({})],
       [0.34, P({ armFX: -4, armF: -0.12, wA: -0.10, armB: 0.55, armBX: -3, lean: -0.06, headA: -0.03 }), easeOut],
       [0.50, P({ armFX: 2, armF: 0.04, wA: 0.05, armB: -0.35, armBX: 6, lean: 0.04 }), easeIn],
       [0.70, P({ armB: 0.10, lean: 0.02 }), easeOut],
       [1, P({})]],
      [[0, P({})],
       [0.30, P({ armFX: -4, armF: -0.10, wA: -0.14, armB: 0.60, lean: -0.08 }), easeOut],
       [0.46, P({ armFX: 3, armF: 0.05, wA: 0.06, armB: -0.40, armBX: 7, lean: 0.06 }), easeIn],
       [0.66, P({ armB: 0.12 }), easeOut],
       [1, P({})]],
      [[0, P({})],
       [0.28, P({ armFX: -5, armF: -0.14, wA: -0.18, armB: 0.70, lean: -0.10, air: 4 }), easeOut],
       [0.44, P({ armFX: 4, armF: 0.08, wA: 0.08, armB: -0.5, armBX: 9, lean: 0.10, air: 8 }), easeIn],
       [0.64, P({ armB: 0.15, air: 2 }), easeOut],
       [1, P({})]]
    ],
    /* 화극 — 크게 휘두르기 */
    halberd: [
      [[0, P({})],
       [0.24, P({ armF: -0.60, wA: -1.10, lean: -0.16, headA: -0.06, hipY: 2 }), easeOut],
       [0.42, P({ armF: 0.38, wA: 1.00, lean: 0.28, headA: 0.12, legB: 0.10 }), easeIn],
       [0.62, P({ armF: 0.22, wA: 0.60, lean: 0.16 }), easeOut],
       [1, P({})]],
      [[0, P({})],
       [0.24, P({ armF: 0.50, wA: 0.95, lean: 0.20, hipY: 2 }), easeOut],
       [0.42, P({ armF: -0.70, wA: -1.25, lean: -0.18, headA: -0.10, bob: -2 }), easeIn],
       [0.64, P({ armF: -0.30, wA: -0.55 }), easeOut],
       [1, P({})]],
      [[0, P({})],
       [0.22, P({ armF: -0.85, wA: -1.45, lean: -0.20, air: 10, legB: 0.16 }), easeOut],
       [0.40, P({ armF: 0.45, wA: 1.15, lean: 0.32, air: 18, headA: 0.14, legB: -0.16, legF: 0.12 }), easeIn],
       [0.60, P({ armF: 0.20, wA: 0.55, air: 3, lean: 0.16 }), easeOut],
       [1, P({})]]
    ]
  };

  POSE.attack = function (f, u, kind, idx) {
    var tab = ATK[kind] || ATK.dao;
    var kf = tab[clamp((idx || 1) - 1, 0, tab.length - 1)];
    var b = keys(kf, clamp(u, 0, 1));
    b.expr = (u < 0.6 ? 'rage' : 'idle');
    return b;
  };

  /* 적 예비동작 — 크게 치켜들었다가 내려치기 */
  POSE.telegraph = function (f, u) {
    var b = keys([
      [0, P({})],
      [0.55, P({ lean: -0.20, armF: -0.55, wA: -1.00, headA: -0.08, hipY: 2.5, legB: 0.10 }), easeOut],
      [1, P({ lean: -0.26, armF: -0.70, wA: -1.20, headA: -0.10, hipY: 3, legB: 0.12 })]
    ], u);
    b.expr = 'rage';
    return b;
  };
  POSE.enemyStrike = function (f, u) {
    var b = keys([
      [0, P({ lean: -0.26, armF: -0.70, wA: -1.20, headA: -0.10, hipY: 3 })],
      [0.34, P({ lean: 0.34, armF: 0.34, wA: 0.95, headA: 0.14, hipY: 2, legB: 0.12 }), easeIn],
      [0.62, P({ lean: 0.22, armF: 0.22, wA: 0.55, headA: 0.08 }), easeOut],
      [1, P({ lean: 0.02 })]
    ], u);
    b.expr = 'shout';
    return b;
  };

  POSE.parry = function (f, u) {
    var b = keys([
      [0, P({})],
      [0.18, P({ lean: -0.10, armF: -0.30, wA: -0.55, headA: -0.05, armB: 0.35, hipY: 1.5 }), easeOut],
      [0.40, P({ lean: 0.06, armF: 0.22, wA: 0.42, headA: 0.04, armB: 0.30, sq: 0.985 }), easeOut],
      [1, P({ lean: 0.02, armF: 0.04, wA: 0.10 })]
    ], u);
    b.expr = 'guard';
    return b;
  };

  POSE.hit = function (f, u) {
    var b = keys([
      [0, P({})],
      [0.16, P({ lean: -0.22, headA: -0.22, bob: 1.5 }), easeOut],
      [0.45, P({ lean: -0.12, headA: -0.12, bob: 0.5 }), easeOut],
      [1, P({})]
    ], u);
    b.expr = 'hurt';
    return b;
  };

  POSE.stun = function (f, t) {
    var b = P();
    b.lean = Math.sin(t * 5.2) * 0.10 - 0.03;
    b.headA = Math.sin(t * 5.2 + 0.6) * 0.16;
    b.headX = Math.sin(t * 3.1) * 1.5;
    b.armF = Math.sin(t * 4.4) * 0.12 - 0.10;
    b.armB = -Math.sin(t * 4.4) * 0.12;
    b.wA = Math.sin(t * 4.4 + 1) * 0.20;
    b.bob = Math.sin(t * 5.2) * 1.2;
    b.legB = 0.05; b.legF = -0.05;
    b.expr = 'dizzy';
    return b;
  };

  POSE.dead = function (f, u) {
    var b = keys([
      [0, P({})],
      [0.34, P({ rot: -0.55, lean: -0.10, headA: -0.18, air: 4, bob: -2 }), easeOut],
      [0.70, P({ rot: -1.32, lean: 0.05, headA: -0.10, bob: 6 }), easeIn],
      [1, P({ rot: -1.45, lean: 0.10, headA: -0.05, bob: 8 }), easeOut]
    ], clamp(u, 0, 1));
    b.expr = 'dead';
    return b;
  };

  POSE.dodge = function (f, u) {
    var b = keys([
      [0, P({})],
      [0.24, P({ rot: 0.30, lean: -0.24, headA: -0.10, air: 5, legB: 0.14, legF: -0.10 }), easeOut],
      [0.62, P({ rot: -0.18, lean: -0.10, air: 3 })],
      [1, P({})]
    ], clamp(u, 0, 1));
    b.expr = 'idle';
    return b;
  };

  /* 필살기 컷인 — 크게 젖혔다가 내려찍는 한 컷 */
  var SP = [
    [0, P({ lean: -0.06, armF: -0.18, wA: -0.22, headA: -0.04 })],
    [0.26, P({ lean: -0.14, armF: -0.42, wA: -0.55, headA: -0.09, hipY: 2, legB: 0.10 }), easeOut],
    [0.46, P({ lean: 0.28, armF: 0.28, wA: 0.62, headA: 0.12, hipY: 2.5, legB: -0.12, legF: 0.10 }), easeIn],
    [0.72, P({ lean: 0.18, armF: 0.16, wA: 0.32, headA: 0.06 })],
    [1, P({ lean: 0.05, armF: 0.02, wA: 0.05 })]
  ];
  POSE.special = function (f, u) {
    var b = keys(SP, clamp(u, 0, 1));
    b.expr = 'rage';
    return b;
  };

  /* ─────────────────────────── 자세 선택 ─────────────────────────── */
  function poseFor(f, o) {
    var st = o.poseState || f.state || 'idle';
    var t = o.t || 0;
    var kind = f.weaponKind || (f.weapon && f.weapon.key) || (f.cfg && f.cfg.wepKind) || 'dao';
    if (st === 'attack') {
      if (f.side === -1 || f.cfg) {                    /* 적 */
        var c = f.cfg || {};
        var wu = c.windup || 0.55, rc = c.recover || 0.45, s = f.st || 0;
        if (s < wu) return POSE.telegraph(f, s / wu);
        return POSE.enemyStrike(f, clamp((s - wu) / Math.max(0.08, rc), 0, 1));
      }
      var w = f.weapon, i = f.atkIdx || 1;
      var dur = (w && w.dur) ? w.dur[i - 1] : 0.45;
      return POSE.attack(f, (f.st || 0) / dur, kind, i);
    }
    if (st === 'parry') return POSE.parry(f, (f.st || 0) / ((f.parryWin || 0.36) + 0.2));
    if (st === 'dodge') return POSE.dodge(f, (f.st || 0) / 0.36);
    if (st === 'hit') return POSE.hit(f, (f.st || 0) / 0.30);
    if (st === 'stun') return POSE.stun(f, (f.st || 0));
    if (st === 'dead') return POSE.dead(f, clamp((f.deadT || f.st || 0) / 0.85, 0, 1));
    if (st === 'special') return POSE.special(f, o.spT || 0);
    if (st === 'walk') return POSE.walk(f, (f.walkT || 0) * 9.5 + (o.walkPhase || 0));
    return POSE.idle(f, t);
  }

  /* ─────────────────────────── 파츠 그리기 ─────────────────────────── */
  function blit(ctx, key, name, pivot, o) {
    var d = PARTS[key];
    if (!d || !d.parts[name]) return false;
    var im = (o && o.sil) ? (silOf(key, name, o.sil) || imgOf(key, name)) : imgOf(key, name);
    if (!im) return false;
    var b = d.parts[name];
    ctx.drawImage(im, b.x - pivot[0], b.y - pivot[1]);
    return true;
  }

  function pxRect(ctx, x, y, w, h, col) {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  /* 장화 파츠가 없는 장수(마상)용 도트 장화 */
  function drawBoot(ctx, d, ang, front, o) {
    var col = d.boot || ['#3a2a18', '#22170e'];
    var L = Math.max(20, d.feet - d.hip[1]);
    var wd = 16, ox = front ? 3 : -7;
    var sil = o && o.sil;
    ctx.save();
    ctx.translate(d.hip[0] - d.cx + ox, d.hip[1] - d.feet);
    ctx.rotate(ang || 0);
    var c1 = sil || col[0], c2 = sil || col[1];
    pxRect(ctx, -wd / 2 - 1, -2, wd + 2, L * 0.66, c2);
    pxRect(ctx, -wd / 2, 0, wd - 1, L * 0.62, c1);
    pxRect(ctx, -wd / 2 - 1, L * 0.52, wd + 12, L * 0.40, c2);
    pxRect(ctx, -wd / 2, L * 0.56, wd + 10, L * 0.32, c1);
    pxRect(ctx, -wd / 2 - 1, L * 0.90, wd + 12, 3, sil || '#140e08');
    ctx.restore();
  }

  /* 표정 오버레이 — 원화 얼굴은 그대로 두고 위에 표식만 */
  function drawFaceFX(ctx, d, pose, t, o) {
    var ex = pose.expr;
    if (!ex || ex === 'idle' || ex === 'guard' || ex === 'shout' || ex === 'rage' || ex === 'proud') return;
    var fp = d.face || [d.neck[0], d.neck[1] - 30];
    var fx = fp[0] - d.neck[0], fy = fp[1] - d.neck[1];
    ctx.save();
    ctx.translate(fx, fy);
    var col = o && o.sil ? o.sil : '#2a2013';
    if (ex === 'comic' || ex === 'dizzy') {
      ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      for (var s = -1; s <= 1; s += 2) {
        ctx.beginPath();
        ctx.moveTo(s * 5 - 3, -2); ctx.lineTo(s * 5 + 3, 4);
        ctx.moveTo(s * 5 + 3, -2); ctx.lineTo(s * 5 - 3, 4);
        ctx.stroke();
      }
      ctx.fillStyle = o && o.sil ? o.sil : '#bfe6ff';
      ctx.beginPath();
      ctx.moveTo(-13, -7); ctx.quadraticCurveTo(-17, 1, -13, 2);
      ctx.quadraticCurveTo(-9, 1, -13, -7);
      ctx.fill();
      for (var i = 0; i < 3; i++) {
        var a = t * 3.4 + i * (TAU / 3);
        star(ctx, Math.cos(a) * 17, -20 + Math.sin(a) * 6, 4.6, o && o.sil ? o.sil : '#ffe36a');
      }
    } else if (ex === 'hurt') {
      ctx.strokeStyle = o && o.sil ? o.sil : '#ff6a4a';
      ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      for (var k = -1; k <= 1; k += 2) {
        ctx.beginPath();
        ctx.moveTo(k * 9, -6); ctx.lineTo(k * 13, -11);
        ctx.moveTo(k * 9, -1); ctx.lineTo(k * 14, -4);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function star(ctx, x, y, r, col) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = col;
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5;
      var rr = i % 2 ? r * 0.45 : r;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  /* ─────────────────────────── 캐릭터 1명 ─────────────────────────── */
  /* 파츠가 아직 안 왔거나 없으면 원본 스프라이트 1장으로 폴백 */
  function drawSprite(ctx, f, o) {
    var img = f.img;
    if (!img) return false;
    var box = f.sprBox || null;
    var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    var top = box ? box.y : 22, bh = box ? box.h : 220, cx = box ? box.x + box.w / 2 : w / 2;
    var S = (f.h || 168) / bh;
    var x = (o.x != null ? o.x : (f.x || 0));
    var y = (o.gy != null ? o.gy : (o.y != null ? o.y : (f.y || 0)));
    ctx.save();
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    ctx.imageSmoothingEnabled = false;
    ctx.translate(x, y);
    ctx.scale((f.facing < 0 ? -1 : 1) * S, S);
    ctx.drawImage(img, -cx, -top);
    ctx.restore();
    return true;
  }

  function draw(ctx, f, o) {
    if (!f) return false;
    o = o || {};
    /* v4 — 관우·화웅은 프레임 애니메이션 우선 (없으면 아래 리깅으로) */
    if (root.DUEL_FRAMES && root.DUEL_FRAMES.draw(ctx, f, o)) return true;
    var key = f.lookKey || 'guanyu';
    var d = PARTS[key];
    if (!d || !ready(key)) return drawSprite(ctx, f, o);

    var t = o.t || 0;
    var pose = poseFor(f, o);
    if (o.expr) pose.expr = o.expr;
    var S = ((f.h || 168) / SPR_H) * (o.scale || 1);
    var x = (o.x != null ? o.x : (f.x || 0));
    var y = (o.gy != null ? o.gy : (o.y != null ? o.y : (f.y || 0)));
    var facing = f.facing || 1;
    var oo = { sil: o.sil || null };

    ctx.save();
    if (o.alpha != null && o.alpha !== 1) ctx.globalAlpha *= o.alpha;
    ctx.imageSmoothingEnabled = SMOOTH;
    ctx.translate(x, y);
    ctx.scale(facing, 1);
    if (pose.rot) {
      ctx.translate(0, -S * 26);
      ctx.rotate(pose.rot);
      ctx.translate(0, S * 26);
    }
    ctx.translate(0, -(pose.air || 0) * S);
    ctx.scale(S, S * (pose.sq || 1));
    ctx.translate(0, pose.bob || 0);

    /* ── 골반 기준 몸통 그룹 ── */
    ctx.save();
    ctx.translate(d.hip[0] - d.cx, d.hip[1] - d.feet + (pose.hipY || 0));

    /* 뒷다리 · 앞다리 */
    if (d.parts.legB) {
      ctx.save();
      ctx.translate(d.pivotB[0] - d.hip[0], d.pivotB[1] - d.hip[1]);
      ctx.rotate(pose.legB || 0);
      blit(ctx, key, 'legB', d.pivotB, oo);
      ctx.restore();
    } else drawBoot(ctx, d, pose.legB || 0, false, oo);
    if (d.parts.legF) {
      ctx.save();
      ctx.translate(d.pivotF[0] - d.hip[0], d.pivotF[1] - d.hip[1]);
      ctx.rotate(pose.legF || 0);
      blit(ctx, key, 'legF', d.pivotF, oo);
      ctx.restore();
    } else drawBoot(ctx, d, pose.legF || 0, true, oo);

    /* ── 허리 회전 ── */
    ctx.save();
    ctx.rotate(pose.lean || 0);

    /* 몸통 */
    blit(ctx, key, 'torso', d.hip, oo);

    /* 반대손 (무기 뒤) */
    if (d.parts.handB) {
      ctx.save();
      ctx.translate(d.elbowB[0] - d.hip[0] + (pose.armBX || 0), d.elbowB[1] - d.hip[1] + (pose.armBY || 0));
      ctx.rotate(pose.armB || 0);
      blit(ctx, key, 'handB', d.elbowB, oo);
      ctx.restore();
    }

    /* 무기 — 앞손 회전에 매달린다 */
    var armF = pose.armF || 0;
    if (d.parts.weapon) {
      ctx.save();
      ctx.translate(d.elbowF[0] - d.hip[0] + (pose.armFX || 0),
        d.elbowF[1] - d.hip[1] + (pose.armFY || 0));
      ctx.rotate(armF);
      ctx.translate(d.grip[0] - d.elbowF[0] + (pose.wX || 0), d.grip[1] - d.elbowF[1] + (pose.wY || 0));
      ctx.rotate(pose.wA || 0);
      blit(ctx, key, 'weapon', d.grip, oo);
      ctx.restore();
    }

    /* 머리 */
    ctx.save();
    ctx.translate(d.neck[0] - d.hip[0] + (pose.headX || 0), d.neck[1] - d.hip[1] + (pose.headY || 0));
    ctx.rotate(pose.headA || 0);
    blit(ctx, key, 'head', d.neck, oo);
    drawFaceFX(ctx, d, pose, t, oo);
    ctx.restore();

    /* 앞손 (무기 위) */
    if (d.parts.handF) {
      ctx.save();
      ctx.translate(d.elbowF[0] - d.hip[0] + (pose.armFX || 0),
        d.elbowF[1] - d.hip[1] + (pose.armFY || 0));
      ctx.rotate(armF);
      blit(ctx, key, 'handF', d.elbowF, oo);
      ctx.restore();
    }

    /* 반대손 무기(유비 쌍검) */
    if (d.parts.weapon2 && d.parts.handB) {
      ctx.save();
      ctx.translate(d.elbowB[0] - d.hip[0] + (pose.armBX || 0), d.elbowB[1] - d.hip[1] + (pose.armBY || 0));
      ctx.rotate((pose.armB || 0) * 1.1);
      ctx.translate(d.grip2[0] - d.elbowB[0], d.grip2[1] - d.elbowB[1]);
      ctx.rotate((pose.wA || 0) * 0.55);
      blit(ctx, key, 'weapon2', d.grip2, oo);
      ctx.restore();
    }

    ctx.restore();   /* lean */
    ctx.restore();   /* hip */
    ctx.restore();   /* root */
    return true;
  }

  /* ─────────────────────────── 초상(선택 카드) ─────────────────────────── */
  function drawPortrait(cv, key, kind, size) {
    if (!cv) return;
    var d = PARTS[key];
    var ctx = cv.getContext('2d');
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = size || 68;
    cv.width = Math.round(w * dpr); cv.height = Math.round(w * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, w);
    ctx.imageSmoothingEnabled = false;
    if (!d || !d.parts.head) return;
    var im = imgOf(key, 'head');
    if (!im) {
      for (var i = 0; i < PENDING.length; i++) if (PENDING[i][0] === cv) return;
      PENDING.push([cv, key, kind, size]);
      return;
    }
    var hb = d.parts.head;
    var sc = Math.min((w * 1.06) / hb.w, (w * 1.06) / hb.h);
    ctx.save();
    ctx.translate(w / 2, w * 0.52);
    ctx.rotate(-0.03);
    ctx.scale(sc, sc);
    ctx.drawImage(im, -hb.w / 2, -hb.h / 2);
    ctx.restore();
  }

  /* 테스트/검수용 */
  root.DUEL_RIG = {
    draw: draw, drawPortrait: drawPortrait, POSE: POSE, PARTS: PARTS,
    poseFor: poseFor, ready: ready, SPR_H: SPR_H,
    setSmooth: function (v) { SMOOTH = !!v; }
  };
})(window);
