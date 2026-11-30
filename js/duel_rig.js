/* ══════════════════════════════════════════════════════════════════════
   duel_rig.js — 삼국지 : 꼬마 일기토 대난투  관절 파츠(2D 리깅) 렌더러
   ─ 정지 스프라이트 1장을 기울이던 렌더링을 대체한다.
   ─ 팔·다리·몸통·머리·망토·무기를 각자 관절 각도로 60fps 실시간으로 그린다.
   ─ localStorage·본편 전역변수를 쓰지 않는 독립 모듈. duel.html 전용.
   ══════════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  var TAU = Math.PI * 2;
  var INK = '#2a2013';          // 굵은 먹선

  /* ─────────────────────────── 색 유틸 ─────────────────────────── */
  var _mix = Object.create(null);
  function mixc(a, b, t) {
    var k = a + b + t.toFixed(3);
    if (_mix[k]) return _mix[k];
    var ca = parseInt(a.slice(1), 16), cb = parseInt(b.slice(1), 16);
    var ar = (ca >> 16) & 255, ag = (ca >> 8) & 255, ab = ca & 255;
    var br = (cb >> 16) & 255, bg = (cb >> 8) & 255, bb = cb & 255;
    var r = Math.round(ar + (br - ar) * t), g = Math.round(ag + (bg - ag) * t), bl = Math.round(ab + (bb - ab) * t);
    return (_mix[k] = 'rgb(' + r + ',' + g + ',' + bl + ')');
  }
  function lt(c, t) { return mixc(c, '#ffffff', t); }
  function dk(c, t) { return mixc(c, '#20160a', t); }
  function hexA(h, a) {
    if (h && h.charAt(0) === '#') {
      var n = parseInt(h.slice(1), 16);
      return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
    }
    return h;
  }

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function easeBack(t) { var c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }

  /* ─────────────────────────── 장수 외형 데이터 ─────────────────────────── */
  /* rob=도포, arm=갑옷, arm2=갑옷 음영, trim=금테, pauld=견갑,
     cape=망토, pants=바지, boot=장화, hat=관모종류, hatC/hatC2, plume=깃털색 */
  var LOOKS = {
    guanyu: {
      name: '관우', build: 1.06, head: 1.0,
      skin: '#f8d9ae', skin2: '#e2b487',
      arm: '#2f8a56', arm2: '#1d5f3a', pauld: '#37a063', trim: '#eccb74', metal: '#d8b45c',
      rob: '#2b7a4c', rob2: '#1b5333',
      cape: '#1d5b38', cape2: '#123c26',
      pants: '#255f3e', boot: '#3a2a18',
      hair: '#241b12', beard: 'long', beardC: '#241b12',
      hat: 'phoenix', hatC: '#2f8a56', hatC2: '#eccb74', plume: '#8fe0a8'
    },
    zhaoyun: {
      name: '조운', build: 0.98, head: 1.0,
      skin: '#f9dcb4', skin2: '#e3b890',
      arm: '#cdd8e8', arm2: '#9aa8bd', pauld: '#e2ebf7', trim: '#d9c07a', metal: '#c8d2e2',
      rob: '#b8c6da', rob2: '#8e9db4',
      cape: '#c8443a', cape2: '#8e2a24',
      pants: '#8f9db3', boot: '#2f3746',
      hair: '#241b12', beard: 'none', beardC: '#241b12',
      hat: 'plume', hatC: '#d6dfec', hatC2: '#e4c983', plume: '#e8443a'
    },
    liubei: {
      name: '유비', build: 1.0, head: 1.0,
      skin: '#f8d9ae', skin2: '#e2b487',
      arm: '#b9873f', arm2: '#8a5f27', pauld: '#d9a94f', trim: '#f0d68a', metal: '#e0b95c',
      rob: '#efe0b8', rob2: '#cbb68a',
      cape: '#a8443a', cape2: '#78271f',
      pants: '#a67c3a', boot: '#3a2a18',
      hair: '#2b2118', beard: 'short', beardC: '#2b2118',
      hat: 'crown', hatC: '#2b2118', hatC2: '#efd68c', plume: null
    },
    zhugeliang: {
      name: '제갈량', build: 0.96, head: 1.02,
      skin: '#fae0bb', skin2: '#e5bd95',
      arm: '#f2ecdc', arm2: '#d3c9b3', pauld: '#fbf7ec', trim: '#bfae86', metal: '#d9d2c0',
      rob: '#f7f2e6', rob2: '#d8cfba',
      cape: '#dfe8f0', cape2: '#b6c4d2',
      pants: '#e6dfcf', boot: '#4a4033',
      hair: '#241b12', beard: 'thin', beardC: '#2b2118',
      hat: 'scholar', hatC: '#fbf8f0', hatC2: '#cdbf9d', plume: null
    },
    huangzhong: {
      name: '황충', build: 1.03, head: 1.0,
      skin: '#f3d2a6', skin2: '#d9ac7e',
      arm: '#8a7a3f', arm2: '#5f5326', pauld: '#a8934a', trim: '#e9cf78', metal: '#c8b064',
      rob: '#6f6132', rob2: '#4c411f',
      cape: '#7a4a2c', cape2: '#52301a',
      pants: '#5f5326', boot: '#33271a',
      hair: '#efeae0', beard: 'white', beardC: '#f2efe6',
      hat: 'general', hatC: '#7d6a34', hatC2: '#e9cf78', plume: '#f2efe6'
    },
    huaxiong: {
      name: '화웅', build: 1.22, head: 1.06,
      skin: '#eec39a', skin2: '#cf9a6e',
      arm: '#3b3630', arm2: '#24211d', pauld: '#4c4640', trim: '#a8823c', metal: '#7d6a48',
      rob: '#332f29', rob2: '#1f1c18',
      cape: '#6b2f22', cape2: '#431b12',
      pants: '#2b2722', boot: '#1d1a16',
      hair: '#1e1710', beard: 'bushy', beardC: '#8f2f1e',
      hat: 'horned', hatC: '#2e2a24', hatC2: '#8f7a44', plume: '#8f2f1e'
    },
    yanliang: {
      name: '안량', build: 1.10, head: 1.0,
      skin: '#f0c99b', skin2: '#d29f6d',
      arm: '#a5342a', arm2: '#72201a', pauld: '#c14534', trim: '#e6c063', metal: '#d8a94c',
      rob: '#8e2c22', rob2: '#611a12',
      cape: '#c0362a', cape2: '#8a2118',
      pants: '#7a231a', boot: '#2f2419',
      hair: '#241b12', beard: 'bushy', beardC: '#2b2118',
      hat: 'gold', hatC: '#d8a94c', hatC2: '#f3de8e', plume: '#d8402e'
    },
    wenchou: {
      name: '문추', build: 1.04, head: 1.0,
      skin: '#efc79b', skin2: '#d09d6d',
      arm: '#3f6f9e', arm2: '#284a6c', pauld: '#5486b8', trim: '#cfd8e2', metal: '#b8c6d6',
      rob: '#35608c', rob2: '#22415f',
      cape: '#2f5b86', cape2: '#1d3a56',
      pants: '#28425e', boot: '#242a33',
      hair: '#241b12', beard: 'short', beardC: '#2b2118',
      hat: 'silver', hatC: '#c2cddb', hatC2: '#8fa2b8', plume: '#5fa8e0'
    },
    xiahoudun: {
      name: '하후돈', build: 1.06, head: 1.0,
      skin: '#e9c096', skin2: '#c89465',
      arm: '#33302c', arm2: '#1e1c19', pauld: '#413d38', trim: '#8e7a46', metal: '#6f6350',
      rob: '#2c2925', rob2: '#191715',
      cape: '#4b3b64', cape2: '#2f2440',
      pants: '#262421', boot: '#1a1815',
      hair: '#1e1710', beard: 'bushy', beardC: '#241b12',
      hat: 'bandit', hatC: '#2b2723', hatC2: '#8e7a46', plume: '#241b12', patch: true
    },
    lvbu: {
      name: '여포', build: 1.10, head: 1.0,
      skin: '#f7d6a8', skin2: '#dfae7c',
      arm: '#3a2a2e', arm2: '#241a1d', pauld: '#54323a', trim: '#e8c364', metal: '#d8b45c',
      rob: '#8e2c22', rob2: '#5e1a13',
      cape: '#b02a20', cape2: '#721510',
      pants: '#31242a', boot: '#1d1418',
      hair: '#241b12', beard: 'none', beardC: '#241b12',
      hat: 'chimi', hatC: '#2b2230', hatC2: '#e8c364', plume: '#e0483a'
    }
  };

  function lookOf(f) {
    return LOOKS[f && f.lookKey] || LOOKS.guanyu;
  }

  /* ─────────────────────────── 기본 자세(채널) ─────────────────────────── */
  function basePose() {
    return {
      x: 0, air: 0, roll: 0, rollPivot: 40,
      lean: 0.07, hipH: 40, head: 0, headTilt: 0,
      bSh: 0.34, bEl: 0.62, fSh: -0.42, fEl: -0.92,
      bHip: 0.30, bKnee: 0.26, bAnk: 0, fHip: -0.26, fKnee: 0.28, fAnk: 0,
      wAng: -1.10, wAng2: 0, grip: 0, bowDraw: 0,
      cape: 0, capeK: 1, capeS: 1,
      expr: 'idle', squash: 1, stretch: 1
    };
  }

  /* ── 키프레임 보간 ── */
  function blendPose(a, b, k) {
    var o = {}, key;
    for (key in a) {
      var va = a[key], vb = (key in b) ? b[key] : va;
      if (typeof va === 'number' && typeof vb === 'number') o[key] = va + (vb - va) * k;
      else o[key] = k < 0.5 ? va : vb;
    }
    for (key in b) if (!(key in o)) o[key] = b[key];
    return o;
  }
  function sampleKeys(keys, t) {
    if (t <= keys[0][0]) return blendPose(keys[0][1], keys[0][1], 0);
    for (var i = 1; i < keys.length; i++) {
      if (t <= keys[i][0]) {
        var a = keys[i - 1], b = keys[i];
        var k = (t - a[0]) / Math.max(0.0001, (b[0] - a[0]));
        var e = b[2] || easeInOut;
        return blendPose(a[1], b[1], e(clamp(k, 0, 1)));
      }
    }
    return blendPose(keys[keys.length - 1][1], keys[keys.length - 1][1], 0);
  }
  function P(o) { var b = basePose(), k; for (k in o) b[k] = o[k]; return b; }

  /* ─────────────────────────── 동작별 자세 ─────────────────────────── */
  var POSE = {};

  POSE.idle = function (f, t) {
    var b = P();
    b.lean = 0.06;
    b.hipH = 39;
    b.fHip = -0.30; b.fKnee = 0.34;
    b.bHip = 0.24; b.bKnee = 0.16;
    b.fSh = -0.46; b.fEl = -0.95;
    b.bSh = 0.36; b.bEl = 0.70;
    b.wAng = f.side === -1 ? -1.32 : -1.10;
    b.expr = 'idle';
    b.capeK = 0.55;
    return b;
  };

  POSE.walk = function (f, ph) {
    var b = P();
    var s = Math.sin(ph), c = Math.cos(ph);
    b.hipH = 37.6 - Math.abs(s) * 1.6;
    b.fHip = -0.36 - s * 0.62;
    b.fKnee = 0.30 + Math.max(0, -s) * 0.85;
    b.bHip = 0.30 + s * 0.58;
    b.bKnee = 0.28 + Math.max(0, s) * 0.80;
    b.fAnk = s * 0.35; b.bAnk = -s * 0.30;
    b.lean = 0.13;
    b.fSh = -0.50 - s * 0.22;
    b.bSh = 0.36 + s * 0.32;
    b.bEl = 0.70 + Math.max(0, s) * 0.20;
    b.wAng = -1.05 + s * 0.12;
    b.capeK = 1.15;
    b.expr = 'idle';
    return b;
  };

  /* 플레이어 3단 콤보 — 타마다 완전히 다른 포즈 */
  var ATK1 = [
    [0.00, P({ lean: 0.10, hipH: 38, fSh: -0.55, fEl: -0.90, wAng: -1.15, fHip: -0.30, bHip: 0.30, crouch: 0 })],
    [0.20, P({ lean: -0.05, hipH: 37, fHip: 0.02, fKnee: 0.30, bHip: -0.12, bKnee: 0.42, fSh: -0.10, fEl: -0.60, wAng: -1.42, bSh: 0.60, head: -0.05, expr: 'shout' })],
    [0.40, P({ lean: 0.26, hipH: 36, fHip: -0.72, fKnee: 0.34, bHip: 0.58, bKnee: 0.16, fSh: -1.28, fEl: -0.16, wAng: -0.02, bSh: 0.95, head: 0.10, capeK: 1.7, expr: 'shout' })],
    [0.62, P({ lean: 0.20, hipH: 37, fHip: -0.62, fKnee: 0.40, bHip: 0.50, bKnee: 0.20, fSh: -1.10, fEl: -0.30, wAng: -0.16, head: 0.08, capeK: 1.2, expr: 'shout' })],
    [1.00, P({ lean: 0.08, hipH: 39, fSh: -0.48, fEl: -0.92, wAng: -1.12, fHip: -0.30, bHip: 0.30 })]
  ];
  var ATK2 = [
    [0.00, P({ lean: 0.10, hipH: 38, fSh: -0.52, fEl: -0.92, wAng: -1.15 })],
    [0.22, P({ lean: -0.14, hipH: 34, fHip: -0.52, fKnee: 0.70, bHip: 0.42, bKnee: 0.50, fSh: 0.55, fEl: -0.30, wAng: 1.05, bSh: 0.70, head: 0.14, capeK: 1.4, expr: 'shout' })],
    [0.44, P({ lean: -0.26, hipH: 40, fHip: -0.30, fKnee: 0.16, bHip: 0.50, bKnee: 0.30, fSh: -2.45, fEl: -0.22, wAng: -2.55, bSh: 1.10, head: -0.20, air: 6, capeK: 2.0, expr: 'shout' })],
    [0.64, P({ lean: -0.20, hipH: 39, fHip: -0.34, fKnee: 0.24, bHip: 0.46, bKnee: 0.34, fSh: -2.30, fEl: -0.30, wAng: -2.40, bSh: 0.95, head: -0.16, air: 2, capeK: 1.5, expr: 'shout' })],
    [1.00, P({ lean: 0.08, hipH: 39, fSh: -0.48, fEl: -0.92, wAng: -1.12 })]
  ];
  var ATK3 = [
    [0.00, P({ lean: 0.10, hipH: 38, fSh: -0.52, fEl: -0.92, wAng: -1.15 })],
    [0.22, P({ lean: -0.16, hipH: 38, fHip: -0.10, fKnee: 0.50, bHip: 0.20, bKnee: 0.55, fSh: -2.55, fEl: -0.40, wAng: -2.80, bSh: -1.90, bEl: -0.70, grip: 1, air: 16, head: -0.18, expr: 'shout' })],
    [0.40, P({ lean: -0.20, hipH: 38, fHip: -0.20, fKnee: 0.70, bHip: 0.30, bKnee: 0.80, fSh: -2.60, fEl: -0.45, wAng: -2.85, bSh: -1.95, bEl: -0.75, grip: 1, air: 22, head: -0.22, expr: 'shout' })],
    [0.58, P({ lean: 0.40, hipH: 31, fHip: -0.85, fKnee: 0.62, bHip: 0.70, bKnee: 0.20, fSh: -0.95, fEl: -0.10, wAng: 0.75, bSh: -0.55, bEl: -0.45, grip: 1, air: 0, head: 0.26, capeK: 2.2, expr: 'shout' })],
    [0.74, P({ lean: 0.32, hipH: 33, fHip: -0.72, fKnee: 0.62, bHip: 0.58, bKnee: 0.28, fSh: -0.80, fEl: -0.20, wAng: 0.88, bSh: -0.40, bEl: -0.55, grip: 1, head: 0.20, capeK: 1.2, expr: 'shout' })],
    [1.00, P({ lean: 0.08, hipH: 39, fSh: -0.48, fEl: -0.92, wAng: -1.12 })]
  ];

  /* 부채 — 크게 휘두르는 장풍 */
  var FAN1 = [
    [0.00, P({ lean: 0.08, fSh: -0.60, fEl: -0.85, wAng: -1.05 })],
    [0.22, P({ lean: -0.04, fSh: -0.30, fEl: -0.70, wAng: -1.55, head: -0.05 })],
    [0.42, P({ lean: 0.16, fSh: -1.35, fEl: -0.10, wAng: -0.30, bSh: 0.80, hipH: 38, fHip: -0.55, bHip: 0.45, expr: 'shout' })],
    [0.68, P({ lean: 0.10, fSh: -1.20, fEl: -0.25, wAng: -0.45, expr: 'shout' })],
    [1.00, P({ lean: 0.08, fSh: -0.60, fEl: -0.85, wAng: -1.05 })]
  ];
  var FAN2 = [
    [0.00, P({ lean: 0.08, fSh: -0.60, fEl: -0.85, wAng: -1.05 })],
    [0.24, P({ lean: -0.10, hipH: 35, fSh: 0.70, fEl: -0.30, wAng: 1.20, head: 0.12, fHip: -0.40, fKnee: 0.60, expr: 'shout' })],
    [0.46, P({ lean: -0.22, hipH: 40, fSh: -2.30, fEl: -0.20, wAng: -2.50, head: -0.18, air: 5, expr: 'shout', capeK: 1.8 })],
    [0.66, P({ lean: -0.16, fSh: -2.10, fEl: -0.26, wAng: -2.30, head: -0.14, expr: 'shout' })],
    [1.00, P({ lean: 0.08, fSh: -0.60, fEl: -0.85, wAng: -1.05 })]
  ];
  var FAN3 = [
    [0.00, P({ lean: 0.08, fSh: -0.60, fEl: -0.85, wAng: -1.05 })],
    [0.22, P({ lean: -0.18, hipH: 38, fSh: -2.50, fEl: -0.35, wAng: -2.75, bSh: -1.70, bEl: -0.60, grip: 1, air: 14, head: -0.16, expr: 'shout' })],
    [0.40, P({ lean: -0.16, fSh: -2.40, fEl: -0.40, wAng: -2.65, bSh: -1.60, bEl: -0.65, grip: 1, air: 20, head: -0.14, expr: 'shout' })],
    [0.58, P({ lean: 0.30, hipH: 33, fSh: -1.55, fEl: -0.05, wAng: -0.10, bSh: -1.10, bEl: -0.30, grip: 1, air: 0, fHip: -0.70, fKnee: 0.50, bHip: 0.60, head: 0.18, expr: 'shout', capeK: 2.0 })],
    [0.76, P({ lean: 0.18, fSh: -1.35, fEl: -0.20, wAng: -0.30, bSh: -0.90, bEl: -0.40, grip: 1, head: 0.10 })],
    [1.00, P({ lean: 0.08, fSh: -0.60, fEl: -0.85, wAng: -1.05 })]
  ];

  /* 활 — 시위를 당겼다 쏘는 모션 (wAng=-1.57 세로로 든 활) */
  var BOW1 = [
    [0.00, P({ lean: 0.06, fSh: -0.70, fEl: -0.75, wAng: -1.57, bSh: 0.20, bEl: 0.40, bowDraw: 0 })],
    [0.18, P({ lean: 0.02, fSh: -1.15, fEl: -0.30, wAng: -1.57, bSh: -1.10, bEl: -0.90, bowDraw: 0.72, head: 0.04, hipH: 38 })],
    [0.34, P({ lean: 0.02, fSh: -1.15, fEl: -0.30, wAng: -1.57, bSh: -1.10, bEl: -0.90, bowDraw: 0.72, head: 0.04, hipH: 38 })],
    [0.44, P({ lean: 0.12, fSh: -1.10, fEl: -0.35, wAng: -1.57, bSh: 0.60, bEl: 0.30, bowDraw: 0, head: 0.06, expr: 'shout', capeK: 1.5 })],
    [0.70, P({ lean: 0.08, fSh: -0.95, fEl: -0.50, wAng: -1.57, bSh: 0.45, bEl: 0.40, bowDraw: 0, expr: 'shout' })],
    [1.00, P({ lean: 0.06, fSh: -0.70, fEl: -0.75, wAng: -1.57, bSh: 0.20, bEl: 0.40, bowDraw: 0 })]
  ];
  var BOW2 = [
    [0.00, P({ lean: 0.06, fSh: -0.70, fEl: -0.75, wAng: -1.57, bowDraw: 0 })],
    [0.24, P({ lean: -0.10, fSh: -1.30, fEl: -0.20, wAng: -1.57, bSh: -1.35, bEl: -0.75, bowDraw: 0.9, head: -0.06, hipH: 36, expr: 'shout' })],
    [0.44, P({ lean: -0.10, fSh: -1.30, fEl: -0.20, wAng: -1.57, bSh: -1.35, bEl: -0.75, bowDraw: 0.9, head: -0.06, hipH: 36, expr: 'shout' })],
    [0.56, P({ lean: 0.16, fSh: -1.25, fEl: -0.25, wAng: -1.57, bSh: 0.75, bEl: 0.30, bowDraw: 0, head: 0.08, expr: 'shout', capeK: 1.7 })],
    [1.00, P({ lean: 0.06, fSh: -0.70, fEl: -0.75, wAng: -1.57, bowDraw: 0 })]
  ];
  var BOW3 = [
    [0.00, P({ lean: 0.06, fSh: -0.70, fEl: -0.75, wAng: -1.57, bowDraw: 0 })],
    [0.22, P({ lean: -0.22, hipH: 37, fSh: -1.45, fEl: -0.10, wAng: -1.57, bSh: -1.60, bEl: -0.60, bowDraw: 1, head: -0.12, fHip: -0.55, fKnee: 0.55, bHip: 0.50, bKnee: 0.55, expr: 'shout', air: 4 })],
    [0.46, P({ lean: -0.24, hipH: 37, fSh: -1.45, fEl: -0.10, wAng: -1.57, bSh: -1.60, bEl: -0.60, bowDraw: 1, head: -0.12, fHip: -0.55, fKnee: 0.55, bHip: 0.50, bKnee: 0.55, expr: 'shout', air: 4 })],
    [0.58, P({ lean: 0.26, fSh: -1.35, fEl: -0.20, wAng: -1.57, bSh: 0.90, bEl: 0.25, bowDraw: 0, head: 0.14, expr: 'shout', capeK: 2.2 })],
    [0.78, P({ lean: 0.18, fSh: -1.15, fEl: -0.35, wAng: -1.57, bSh: 0.70, bEl: 0.35, bowDraw: 0, head: 0.10, expr: 'shout' })],
    [1.00, P({ lean: 0.06, fSh: -0.70, fEl: -0.75, wAng: -1.57, bowDraw: 0 })]
  ];

  POSE.playerAttack = function (f) {
    var w = f.weapon || {};
    var i = clamp(f.atkIdx || 1, 1, 3);
    var dur = (w.dur && w.dur[i - 1]) || 0.4;
    var u = clamp((f.st || 0) / dur, 0, 1);
    var kind = w.key || 'sword';
    var keys = kind === 'fan' ? [FAN1, FAN2, FAN3] : kind === 'bow' ? [BOW1, BOW2, BOW3] : [ATK1, ATK2, ATK3];
    return sampleKeys(keys[i - 1], u);
  };

  /* 적 — 예비동작(와인드업) → 내려치기 → 회복 */
  POSE.enemyAttack = function (f) {
    var c = f.cfg || {};
    var wind = c.windup || 0.6, rec = c.recover || 0.5;
    var st = f.st || 0;
    var windKeys = [
      [0.00, P({ lean: 0.06, fSh: -0.45, fEl: -0.90, wAng: -1.10, bSh: 0.40, bEl: 0.70 })],
      [0.55, P({ lean: -0.16, hipH: 36, fSh: 0.55, fEl: -0.40, wAng: -2.15, bSh: 0.80, bEl: 0.90, head: -0.10, fHip: 0.10, bHip: -0.10, expr: 'rage' })],
      [1.00, P({ lean: -0.24, hipH: 34, fSh: 1.05, fEl: -0.55, wAng: -2.70, bSh: 1.05, bEl: 1.00, head: -0.16, fHip: 0.22, bHip: -0.18, expr: 'rage', capeK: 1.6 })]
    ];
    var swingKeys = [
      [0.00, P({ lean: 0.10, hipH: 37, fSh: -0.30, fEl: -0.75, wAng: -1.60, bSh: 0.60, bEl: 0.80, expr: 'shout' })],
      [0.26, P({ lean: 0.34, hipH: 35, fSh: -1.30, fEl: -0.10, wAng: 0.35, bSh: 0.95, bEl: 0.60, head: 0.16, fHip: -0.70, bHip: 0.55, expr: 'shout', capeK: 2.0 })],
      [0.52, P({ lean: 0.30, hipH: 36, fSh: -1.10, fEl: -0.20, wAng: 0.55, bSh: 0.90, bEl: 0.65, head: 0.12, fHip: -0.60, bHip: 0.50, expr: 'shout', capeK: 1.3 })],
      [1.00, P({ lean: 0.06, hipH: 39, fSh: -0.45, fEl: -0.90, wAng: -1.10, bSh: 0.40, bEl: 0.70, fHip: -0.26, bHip: 0.30 })]
    ];
    if (c.charge) {
      windKeys[1][1].lean = 0.30; windKeys[2][1].lean = 0.42;
      windKeys[1][1].wAng = -1.70; windKeys[2][1].wAng = -1.90;
      windKeys[2][1].fHip = -0.85; windKeys[2][1].bHip = 0.75;
    }
    if (st <= wind) return sampleKeys(windKeys, st / Math.max(0.01, wind));
    return sampleKeys(swingKeys, (st - wind) / Math.max(0.01, rec));
  };

  POSE.parry = function (f) {
    var b = P();
    var st = f.st || 0;
    var win = f.parryWin || 0.38;
    var hit = st < 0.14;               // 패링 성공 직후(연출 리셋)
    b.lean = hit ? -0.16 : -0.06;
    b.hipH = hit ? 34 : 36;
    b.fHip = -0.42; b.fKnee = 0.52; b.bHip = 0.42; b.bKnee = 0.50;
    b.fSh = hit ? -1.45 : -1.22;
    b.fEl = hit ? -0.20 : -0.52;
    b.wAng = hit ? -1.30 : -1.62;
    b.bSh = -0.75; b.bEl = -0.95; b.grip = 1;
    b.hand = 0;
    b.head = hit ? -0.10 : 0.04;
    b.expr = hit ? 'proud' : 'guard';
    b.capeK = 0.7;
    b.winT = st <= win;
    return b;
  };

  POSE.dodge = function (f) {
    var dur = 0.36;
    var p = clamp((f.st || 0) / dur, 0, 1);
    var b = P();
    b.roll = p * TAU;
    b.rollPivot = 34;
    b.air = Math.sin(p * Math.PI) * 34;
    b.lean = 0.55;
    b.hipH = 30;
    b.fHip = -1.65; b.fKnee = 1.95; b.bHip = -1.35; b.bKnee = 2.1;
    b.fSh = -1.75; b.fEl = -1.5; b.bSh = -1.35; b.bEl = -1.35;
    b.wAng = -1.9;
    b.head = 0.35;
    b.expr = 'shout';
    b.capeK = 2.4;
    return b;
  };

  POSE.hit = function (f) {
    var keys = [
      [0.00, P({ lean: -0.42, hipH: 36, head: -0.30, fSh: -2.30, fEl: -0.45, bSh: 1.25, bEl: 0.55, wAng: -2.10, fHip: -0.55, fKnee: 0.35, bHip: 0.55, bKnee: 0.20, expr: 'hurt', capeK: 2.2 })],
      [0.45, P({ lean: -0.26, hipH: 38, head: -0.18, fSh: -1.75, fEl: -0.60, bSh: 0.95, bEl: 0.65, wAng: -1.70, fHip: -0.40, fKnee: 0.40, bHip: 0.45, bKnee: 0.30, expr: 'hurt', capeK: 1.4 })],
      [1.00, P({ lean: 0.06, hipH: 39, fSh: -0.46, fEl: -0.92, wAng: -1.12, expr: 'idle' })]
    ];
    return sampleKeys(keys, clamp((f.st || 0) / 0.30, 0, 1));
  };

  POSE.stun = function (f, t) {
    var b = P();
    var s = Math.sin((f.st || 0) * 7.5);
    var c = Math.cos((f.st || 0) * 7.5);
    b.lean = s * 0.10;
    b.hipH = 37;
    b.head = s * 0.22; b.headTilt = c * 0.16;
    b.fSh = -0.30 + s * 0.18; b.fEl = -0.75;
    b.bSh = 0.45 - s * 0.18; b.bEl = 0.80;
    b.wAng = -1.30 + s * 0.25;
    b.fHip = -0.34; b.fKnee = 0.44; b.bHip = 0.36; b.bKnee = 0.40;
    b.expr = 'dizzy';
    b.capeK = 0.8;
    return b;
  };

  POSE.dead = function (f) {
    var p = clamp((f.deadT || 0) / 0.75, 0, 1);
    var b = P();
    b.roll = -1.42 * easeOut(p) * 1.0;
    b.rollPivot = 34;
    b.lean = -0.30 * (1 - p);
    b.hipH = 37;
    b.fHip = -0.70 + p * 0.3; b.fKnee = 0.70; b.bHip = 0.20; b.bKnee = 0.90;
    b.fSh = -1.9; b.fEl = -0.2; b.bSh = 1.4; b.bEl = 0.2;
    b.wAng = -2.3;
    b.head = -0.30;
    b.expr = p > 0.4 ? 'dead' : 'hurt';
    b.capeK = 1.6 * (1 - p * 0.5);
    b.air = p > 0.9 ? 0 : 0;
    return b;
  };

  /* 특수기 컷인 — 연속 난무 포즈 (t: 0~2.4) */
  var SP_POSES = [
    [0.00, P({ lean: 0.10, fSh: -0.50, fEl: -0.90, wAng: -1.15, expr: 'shout' })],
    [0.55, P({ lean: -0.24, hipH: 37, fSh: -2.55, fEl: -0.30, wAng: -2.70, bSh: -1.60, bEl: -0.60, grip: 1, head: -0.18, air: 8, expr: 'shout', capeK: 2.0 })],
    [0.72, P({ lean: 0.38, hipH: 33, fHip: -0.80, fKnee: 0.60, bHip: 0.65, bKnee: 0.25, fSh: -1.15, fEl: -0.10, wAng: 0.55, bSh: 0.95, bEl: 0.40, head: 0.24, expr: 'shout', capeK: 2.4 })],
    [0.90, P({ lean: -0.30, hipH: 38, fSh: -2.35, fEl: -0.25, wAng: -2.35, bSh: 1.10, bEl: 0.60, head: -0.20, air: 14, expr: 'shout', capeK: 2.2 })],
    [1.10, P({ lean: 0.20, hipH: 34, fHip: -0.70, fKnee: 0.50, bHip: 0.55, bKnee: 0.30, fSh: -1.60, fEl: -0.05, wAng: -0.10, head: 0.14, expr: 'shout', capeK: 1.6 })],
    [1.30, P({ lean: -0.20, hipH: 38, fSh: -2.50, fEl: -0.30, wAng: -2.60, bSh: -1.55, bEl: -0.55, grip: 1, head: -0.16, air: 10, expr: 'shout', capeK: 2.2 })],
    [1.55, P({ lean: 0.44, hipH: 31, fHip: -0.95, fKnee: 0.65, bHip: 0.78, bKnee: 0.18, fSh: -0.85, fEl: 0, wAng: 0.90, bSh: -0.30, bEl: -0.40, grip: 1, head: 0.30, expr: 'shout', capeK: 2.6 })],
    [2.40, P({ lean: 0.10, fSh: -0.50, fEl: -0.90, wAng: -1.15, expr: 'proud' })]
  ];

  /* ─────────────────────────── 자세 계산(관절 좌표) ─────────────────────────── */
  var U = {
    thigh: 18, shin: 17, foot: 4.6,
    torso: 26, shoulderX: 8.4, shoulderDrop: 4.2,
    upper: 12.5, fore: 11.5,
    headR: 13.2, neck: 6.0
  };

  function rot(x, y, a) {
    var c = Math.cos(a), s = Math.sin(a);
    return { x: x * c - y * s, y: x * s + y * c };
  }

  function buildJoints(P_, look) {
    var build = look.build || 1;
    var hipH = P_.hipH;
    var J = {};
    var hip = { x: 0, y: -hipH };
    J.hip = hip;
    var torsoV = rot(0, -U.torso, P_.lean);
    var chest = { x: hip.x + torsoV.x, y: hip.y + torsoV.y };
    J.chest = chest;
    var shF = rot(U.shoulderX * 0.55 * build, -U.shoulderDrop, P_.lean);
    var shB = rot(-U.shoulderX * 0.45 * build, -U.shoulderDrop, P_.lean);
    J.shF = { x: chest.x + shF.x, y: chest.y + shF.y };
    J.shB = { x: chest.x + shB.x, y: chest.y + shB.y };
    var neckV = rot(0, -U.neck, P_.lean);
    J.neck = { x: chest.x + neckV.x, y: chest.y + neckV.y };
    var hv = rot(0, -(U.headR * 0.86), P_.lean + (P_.head || 0));
    J.head = { x: J.neck.x + hv.x, y: J.neck.y + hv.y };

    /* 앞팔 FK */
    var a1 = P_.fSh, a2 = P_.fSh + P_.fEl;
    var e1 = rot(0, U.upper, a1);
    J.elF = { x: J.shF.x + e1.x, y: J.shF.y + e1.y };
    var e2 = rot(0, U.fore, a2);
    J.handF = { x: J.elF.x + e2.x, y: J.elF.y + e2.y };
    J.aF1 = a1; J.aF2 = a2;

    /* 무기 — 손 위치 + 절대 각도 */
    J.w = { x: J.handF.x, y: J.handF.y, a: P_.wAng };

    /* 뒷팔 — 두 손 그립이면 무기 자루를 향해 IK */
    if (P_.grip > 0.5) {
      var back = 15 + (1 - P_.grip) * 20;
      var tx = J.w.x - Math.cos(J.w.a) * back;
      var ty = J.w.y - Math.sin(J.w.a) * back;
      var ik = ik2(J.shB, { x: tx, y: ty }, U.upper, U.fore, -1);
      J.aB1 = ik.a1; J.aB2 = ik.a2;
      J.elB = ik.el; J.handB = ik.hand;
    } else {
      var b1 = P_.bSh, b2 = P_.bSh + P_.bEl;
      var f1 = rot(0, U.upper, b1);
      J.elB = { x: J.shB.x + f1.x, y: J.shB.y + f1.y };
      var f2 = rot(0, U.fore, b2);
      J.handB = { x: J.elB.x + f2.x, y: J.elB.y + f2.y };
      J.aB1 = b1; J.aB2 = b2;
    }

    /* 다리 */
    function leg(hx, hipA, kneeA, ankA) {
      var hp = { x: hx, y: hip.y };
      var k1 = rot(0, U.thigh, hipA);
      var knee = { x: hp.x + k1.x, y: hp.y + k1.y };
      var k2 = rot(0, U.shin, hipA + kneeA);
      var ank = { x: knee.x + k2.x, y: knee.y + k2.y };
      return { hip: hp, knee: knee, ankle: ank, a1: hipA, a2: hipA + kneeA, a3: hipA + kneeA + ankA };
    }
    J.legF = leg(3.4, P_.fHip, P_.fKnee, P_.fAnk);
    J.legB = leg(-3.4, P_.bHip, P_.bKnee, P_.bAnk);

    /* 발바닥이 땅에 닿도록 자동 보정 */
    var footF = J.legF.ankle.y + U.foot, footB = J.legB.ankle.y + U.foot;
    J.groundFix = -Math.max(footF, footB);
    return J;
  }

  function ik2(sh, target, l1, l2, bend) {
    var dx = target.x - sh.x, dy = target.y - sh.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    d = clamp(d, Math.abs(l1 - l2) + 0.4, l1 + l2 - 0.4);
    var base = Math.atan2(dy, dx);            // 목표 방향(도 단위 아님)
    var cosD = clamp((d * d + l1 * l1 - l2 * l2) / (2 * d * l1), -1, 1);
    var ang1 = base + bend * Math.acos(cosD);
    var elbow = { x: sh.x + Math.cos(ang1) * l1, y: sh.y + Math.sin(ang1) * l1 };
    return {
      a1: ang1 - Math.PI / 2,                 // (0,L)을 회전시키는 각도 규약으로 변환
      a2: Math.atan2(target.y - elbow.y, target.x - elbow.x) - Math.PI / 2,
      el: elbow, hand: target
    };
  }

  /* ─────────────────────────── 그리기 도구 ─────────────────────────── */
  function capsule(ctx, x1, y1, r1, x2, y2, r2) {
    var a = Math.atan2(y2 - y1, x2 - x1);
    ctx.beginPath();
    ctx.arc(x1, y1, r1, a + Math.PI / 2, a + Math.PI * 1.5);
    ctx.arc(x2, y2, r2, a - Math.PI / 2, a + Math.PI / 2);
    ctx.closePath();
  }

  function seg(ctx, x1, y1, r1, x2, y2, r2, fill, ow, sil) {
    capsule(ctx, x1, y1, r1, x2, y2, r2);
    ctx.fillStyle = sil || fill;
    ctx.fill();
    if (ow > 0) {
      ctx.lineWidth = ow * 2;
      ctx.strokeStyle = sil || INK;
      ctx.stroke();
    }
    if (!sil) {
      /* 윗면 하이라이트 */
      var a = Math.atan2(y2 - y1, x2 - x1);
      var px = Math.sin(a), py = -Math.cos(a);
      capsule(ctx, x1 + px * r1 * 0.34, y1 + py * r1 * 0.34, r1 * 0.38,
        x2 + px * r2 * 0.34, y2 + py * r2 * 0.34, r2 * 0.38);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fill();
    }
  }

  function path(ctx, pts, close) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    if (close !== false) ctx.closePath();
  }

  function blob(ctx, pts, fill, ow, sil) {
    /* pts: [[x,y],...] — 둥근 폴리곤 대용 (quadratic smoothing) */
    ctx.beginPath();
    var n = pts.length;
    var m0 = { x: (pts[n - 1][0] + pts[0][0]) / 2, y: (pts[n - 1][1] + pts[0][1]) / 2 };
    ctx.moveTo(m0.x, m0.y);
    for (var i = 0; i < n; i++) {
      var p = pts[i], q = pts[(i + 1) % n];
      ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle = sil || fill; ctx.fill(); }
    if (ow > 0) { ctx.lineWidth = ow * 2; ctx.strokeStyle = sil || INK; ctx.stroke(); }
  }

  /* ─────────────────────────── 몸통 ─────────────────────────── */
  function drawTorso(ctx, J, P_, look, S, sil, ow) {
    var c1 = sil || look.arm, c2 = sil || look.arm2;
    var p = P_;
    var build = look.build || 1;
    /* 골반 */
    blob(ctx, [[-8.0 * build, -1], [-7.6 * build, -9], [7.6 * build, -9], [8.0 * build, -1]],
      sil || look.pants, ow, sil);
    /* 몸통 — 허리에서 어깨로 */
    var wTop = 11.0 * build, wBot = 9.0 * build, top = -U.torso;
    blob(ctx, [
      [-wBot, -1], [-wTop - 1.2 * build, top * 0.55], [-wTop, top + 1],
      [0, top - 1.8], [wTop, top + 1], [wTop + 1.2 * build, top * 0.55], [wBot, -1]
    ], c1, ow, sil);

    if (!sil) {
      /* 가슴 판금 */
      ctx.beginPath();
      ctx.moveTo(-6.4 * build, top * 0.92);
      ctx.quadraticCurveTo(0, top * 1.02, 6.4 * build, top * 0.92);
      ctx.quadraticCurveTo(6.0 * build, top * 0.42, 0, top * 0.30);
      ctx.quadraticCurveTo(-6.0 * build, top * 0.42, -6.4 * build, top * 0.92);
      ctx.closePath();
      ctx.fillStyle = look.pauld;
      ctx.globalAlpha = 0.75; ctx.fill(); ctx.globalAlpha = 1;
      ctx.lineWidth = ow * 0.8; ctx.strokeStyle = dk(look.arm, 0.35); ctx.stroke();

      /* 문양(장수 표식) */
      ctx.beginPath();
      ctx.arc(1.2 * build, top * 0.62, 3.6, 0, TAU);
      ctx.fillStyle = look.trim; ctx.fill();
      ctx.lineWidth = ow * 0.6; ctx.strokeStyle = INK; ctx.stroke();
      ctx.beginPath();
      ctx.arc(1.2 * build + 0.6, top * 0.62 - 0.4, 1.5, 0.4, TAU - 0.4);
      ctx.strokeStyle = dk(look.trim, 0.55); ctx.lineWidth = 1.3; ctx.stroke();

      /* 좌우 금테 + 깃 */
      ctx.lineWidth = 1.9; ctx.strokeStyle = look.trim;
      for (var sd = -1; sd <= 1; sd += 2) {
        ctx.beginPath();
        ctx.moveTo(sd * wTop * 0.96, top + 1.4);
        ctx.quadraticCurveTo(sd * (wTop + 0.8), top * 0.5, sd * wBot * 0.94, -1.6);
        ctx.stroke();
      }
      /* 깃(V넥) */
      ctx.beginPath();
      ctx.moveTo(-5.4 * build, top + 1.2);
      ctx.lineTo(0.4, top * 0.44);
      ctx.lineTo(6.0 * build, top + 1.2);
      ctx.lineWidth = 1.5; ctx.strokeStyle = hexA(look.trim, 0.85); ctx.stroke();

      /* 허리 띠 */
      ctx.beginPath();
      ctx.moveTo(-wBot - 0.4, -3.4); ctx.lineTo(wBot + 0.4, -3.4);
      ctx.lineTo(wBot + 0.2, -7.4); ctx.lineTo(-wBot - 0.2, -7.4);
      ctx.closePath();
      ctx.fillStyle = look.trim; ctx.fill();
      ctx.lineWidth = ow * 0.7; ctx.strokeStyle = INK; ctx.stroke();
      /* 띠 매듭 */
      ctx.beginPath();
      ctx.arc(-2.2 * build, -5.4, 1.7, 0, TAU);
      ctx.fillStyle = dk(look.trim, 0.3); ctx.fill();
    }
  }

  /* 도포 자락 (관우·유비·제갈량) */
  function drawSkirt(ctx, J, P_, look, S, sil, ow, t) {
    if (!look.rob) return;
    var c = sil || look.rob;
    var sway = (P_.fHip + P_.bHip) * 5 + Math.sin(t * 3.2) * 0.9;
    var hemY = 11 + Math.abs(P_.fHip) * 3.2;
    var w = 9.2 * (look.build || 1);
    ctx.beginPath();
    ctx.moveTo(-w, -2);
    ctx.quadraticCurveTo(-w - 2.5, hemY * 0.5, -w - 1.5 + sway * 0.5, hemY);
    ctx.quadraticCurveTo(0, hemY + 2.4, w + 1.5 + sway * 0.5, hemY);
    ctx.quadraticCurveTo(w + 2.5, hemY * 0.5, w, -2);
    ctx.closePath();
    ctx.fillStyle = c; ctx.fill();
    ctx.lineWidth = ow * 1.15; ctx.strokeStyle = sil || INK; ctx.stroke();
    if (!sil) {
      ctx.beginPath();
      ctx.moveTo(-w - 1.1 + sway * 0.45, hemY - 0.4);
      ctx.quadraticCurveTo(0, hemY + 1.3, w + 1.1 + sway * 0.45, hemY - 0.4);
      ctx.lineWidth = 1.6; ctx.strokeStyle = look.trim; ctx.stroke();
      /* 주름 */
      ctx.lineWidth = 0.9; ctx.strokeStyle = dk(look.rob, 0.22);
      for (var i = -1; i <= 1; i += 2) {
        ctx.beginPath();
        ctx.moveTo(i * 3.2, 1);
        ctx.quadraticCurveTo(i * 5.4 + sway * 0.3, hemY * 0.6, i * (w - 1.6) + sway * 0.4, hemY - 1.6);
        ctx.stroke();
      }
    }
  }

  /* ─────────────────────────── 다리 ─────────────────────────── */
  function drawLeg(ctx, L, P_, look, S, sil, ow, back) {
    var c = sil || (back ? dk(look.pants, 0.16) : look.pants);
    seg(ctx, L.hip.x, L.hip.y, 6.0, L.knee.x, L.knee.y, 4.8, c, ow, sil);
    seg(ctx, L.knee.x, L.knee.y, 4.6, L.ankle.x, L.ankle.y, 3.9, c, ow, sil);
    /* 장화 */
    ctx.save();
    ctx.translate(L.ankle.x, L.ankle.y);
    ctx.rotate(L.a3);
    var bc = sil || (back ? dk(look.boot, 0.2) : look.boot);
    blob(ctx, [[-3.6, -1.2], [-3.4, 3.4], [3.2, 4.4], [7.4, 3.0], [7.8, 0.6], [3.4, -1.6]], bc, ow, sil);
    if (!sil) {
      ctx.beginPath();
      ctx.moveTo(-3.6, -0.6); ctx.lineTo(3.6, -1.0);
      ctx.lineWidth = 1.5; ctx.strokeStyle = look.trim; ctx.stroke();
    }
    ctx.restore();
  }

  /* ─────────────────────────── 망토 · 꿩깃 ─────────────────────────── */
  function drawCape(ctx, J, P_, look, S, sil, ow, t) {
    var c = sil || look.cape;
    var top = J.chest;
    var swing = (P_.cape || 0) + P_.lean * 20 + Math.sin(t * 3.1) * 1.8 * P_.capeK;
    var k = P_.capeK;
    var L = 46;
    var bx = top.x - 2, by = top.y + 3;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(bx + 5, by - 8);
    ctx.quadraticCurveTo(bx - 9 - swing * 0.6, by + 2, bx - 14 - swing + Math.sin(t * 3.6) * 2 * k, by + L * 0.62);
    ctx.quadraticCurveTo(bx - 10 - swing * 1.3 + Math.sin(t * 3.9 + 1) * 3 * k, by + L * 0.95,
      bx - 2 + Math.sin(t * 4.1) * 2.4 * k, by + L);
    ctx.quadraticCurveTo(bx - 3, by + L * 0.6, bx + 4, by + L * 0.2);
    ctx.quadraticCurveTo(bx + 9, by - 2, bx + 8, by - 8);
    ctx.closePath();
    ctx.fillStyle = c;
    ctx.fill();
    ctx.lineWidth = ow * 1.15; ctx.strokeStyle = sil || INK; ctx.stroke();
    if (!sil) {
      /* 안감 · 금테 */
      ctx.beginPath();
      ctx.moveTo(bx - 11 - swing + Math.sin(t * 3.6) * 1.8 * k, by + L * 0.6);
      ctx.quadraticCurveTo(bx - 9 - swing * 1.3, by + L * 0.92, bx - 2 + Math.sin(t * 4.1) * 2 * k, by + L * 0.96);
      ctx.strokeStyle = lt(look.cape, 0.18); ctx.lineWidth = 2.0; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx + 2, by - 6);
      ctx.quadraticCurveTo(bx - 8 - swing * 0.6, by + 2, bx - 12 - swing, by + L * 0.58);
      ctx.strokeStyle = hexA(look.trim, 0.55); ctx.lineWidth = 1.5; ctx.stroke();
    }
    ctx.restore();
  }

  /* 여포 치미 관모의 긴 꿩깃 2가닥 */
  function drawFeathers(ctx, head, P_, look, S, sil, ow, t) {
    var cols = [sil || look.plume, sil || dk(look.plume, 0.18)];
    for (var i = 0; i < 2; i++) {
      var dir = i === 0 ? 1 : -1;
      var ph = t * 2.3 + i * 1.1;
      var wav = Math.sin(ph) * 4.2 * P_.capeK + P_.lean * 14;
      var bx = head.x + 1 + dir * 2.4, by = head.y - 14.2;
      var mx = head.x - 16 - i * 3, my = head.y - 34 + dir * 3 + wav * 0.6;
      var ex = head.x - 34 - i * 4 + wav * 0.5, ey = head.y - 26 + dir * 8 + wav;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.bezierCurveTo(head.x - 8, head.y - 32 + dir * 2, mx, my, ex, ey);
      ctx.lineCap = 'round';
      ctx.lineWidth = 4.6; ctx.strokeStyle = sil || INK; ctx.stroke();
      ctx.lineWidth = 3.0; ctx.strokeStyle = cols[i]; ctx.stroke();
      /* 깃 끝의 무늬 */
      if (!sil) {
        ctx.beginPath();
        ctx.arc(ex, ey, 2.6, 0, TAU);
        ctx.fillStyle = '#f4e2a8'; ctx.fill();
      }
    }
  }

  /* ─────────────────────────── 팔 ─────────────────────────── */
  function drawArm(ctx, J, P_, look, S, sil, ow, back) {
    var sh = back ? J.shB : J.shF;
    var el = back ? J.elB : J.elF;
    var ha = back ? J.handB : J.handF;
    var c = sil || (back ? dk(look.arm, 0.30) : dk(look.arm, 0.12));
    var skin = sil || (back ? dk(look.skin, 0.14) : look.skin);
    /* 소매/어깨 견갑 */
    seg(ctx, sh.x, sh.y, 5.4, el.x, el.y, 4.4, c, ow, sil);
    /* 팔뚝(피부 or 소매) */
    seg(ctx, el.x, el.y, 4.4, ha.x, ha.y, 3.8, sil || (look.sleeve === false ? skin : c), ow, sil);
    /* 손 */
    ctx.beginPath();
    ctx.arc(ha.x, ha.y, 3.3, 0, TAU);
    ctx.fillStyle = skin; ctx.fill();
    ctx.lineWidth = ow; ctx.strokeStyle = sil || INK; ctx.stroke();
    /* 견갑(어깨 갑옷) */
    if (!back || P_.grip > 0.5) {
      ctx.save();
      ctx.translate(sh.x, sh.y + 1.4);
      ctx.rotate((back ? P_.bSh : P_.fSh) * 0.55);
      blob(ctx, [[-6.0, -3.2], [-7.2, 2.8], [0, 5.6], [7.0, 2.4], [6.0, -3.6]],
        sil || look.pauld, ow * 0.95, sil);
      if (!sil) {
        ctx.beginPath();
        ctx.moveTo(-6.0, 2.0); ctx.quadraticCurveTo(0, 4.6, 6.4, 1.6);
        ctx.lineWidth = 1.6; ctx.strokeStyle = hexA(look.trim, 0.9); ctx.stroke();
      }
      ctx.restore();
    }
  }

  /* ─────────────────────────── 무기 ─────────────────────────── */
  function metalGrad(ctx, len) {
    var g = ctx.createLinearGradient(0, -3, 0, 3);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.45, '#dfe6ee');
    g.addColorStop(1, '#9aa7b8');
    return g;
  }

  function drawWeapon(ctx, kind, look, sil, ow, opt) {
    opt = opt || {};
    var blade = sil || (opt.blade || '#e7eef6');
    var wood = sil || '#5a3a1c';
    var gold = sil || look.trim;
    var steel = sil || '#cfd8e4';
    ctx.save();
    ctx.lineCap = 'round';

    if (kind === 'dao') {
      /* 청룡언월도 — 긴 자루 + 넓은 곡도 */
      ctx.strokeStyle = sil || INK; ctx.lineWidth = 4.2 + ow * 2;
      ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(46, 0); ctx.stroke();
      ctx.strokeStyle = wood; ctx.lineWidth = 4.2;
      ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(46, 0); ctx.stroke();
      /* 자루 끝 장식 */
      ctx.beginPath(); ctx.arc(-14, 0, 2.6, 0, TAU); ctx.fillStyle = gold; ctx.fill();
      ctx.lineWidth = ow * 0.8; ctx.strokeStyle = sil || INK; ctx.stroke();
      /* 붉은 술 */
      ctx.beginPath();
      ctx.moveTo(40, -1); ctx.quadraticCurveTo(33, -7, 27, -3);
      ctx.lineWidth = 3.4; ctx.strokeStyle = sil || INK; ctx.stroke();
      ctx.lineWidth = 2.0; ctx.strokeStyle = sil || '#c8443a'; ctx.stroke();
      /* 날 */
      ctx.beginPath();
      ctx.moveTo(46, -3.2);
      ctx.quadraticCurveTo(64, -9, 74, -2.4);
      ctx.quadraticCurveTo(66, 5.6, 52, 4.6);
      ctx.quadraticCurveTo(47, 3.4, 46, -3.2);
      ctx.closePath();
      ctx.fillStyle = blade; ctx.fill();
      ctx.lineWidth = ow * 1.1; ctx.strokeStyle = sil || INK; ctx.stroke();
      if (!sil) {
        ctx.beginPath();
        ctx.moveTo(48, 3.2); ctx.quadraticCurveTo(62, 0.4, 70, -2.2);
        ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.3; ctx.stroke();
      }
      /* 금테 */
      ctx.beginPath(); ctx.arc(46, 0, 3.2, 0, TAU);
      ctx.fillStyle = gold; ctx.fill();
      ctx.lineWidth = ow * 0.8; ctx.strokeStyle = sil || INK; ctx.stroke();
    } else if (kind === 'halberd') {
      /* 방천화극 — 자루 + 창날 + 옆 초승달 날 */
      ctx.strokeStyle = sil || INK; ctx.lineWidth = 4.4 + ow * 2;
      ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(52, 0); ctx.stroke();
      ctx.strokeStyle = sil || '#3a2a20'; ctx.lineWidth = 4.4;
      ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(52, 0); ctx.stroke();
      ctx.beginPath(); ctx.arc(-20, 0, 2.8, 0, TAU); ctx.fillStyle = gold; ctx.fill();
      ctx.lineWidth = ow * 0.8; ctx.strokeStyle = sil || INK; ctx.stroke();
      /* 창날 */
      ctx.beginPath();
      ctx.moveTo(52, -3.4); ctx.lineTo(74, 0); ctx.lineTo(52, 3.4);
      ctx.closePath();
      ctx.fillStyle = blade; ctx.fill();
      ctx.lineWidth = ow * 1.05; ctx.strokeStyle = sil || INK; ctx.stroke();
      /* 초승달 날 */
      ctx.beginPath();
      ctx.moveTo(50, 2.6);
      ctx.quadraticCurveTo(58, 15, 44, 19);
      ctx.quadraticCurveTo(52, 11, 46, 3.0);
      ctx.closePath();
      ctx.fillStyle = steel; ctx.fill();
      ctx.lineWidth = ow * 0.95; ctx.strokeStyle = sil || INK; ctx.stroke();
      /* 붉은 술 */
      ctx.beginPath();
      ctx.moveTo(46, -2.4); ctx.quadraticCurveTo(38, 6, 30, 3.4);
      ctx.lineWidth = 3.2; ctx.strokeStyle = sil || INK; ctx.stroke();
      ctx.lineWidth = 1.9; ctx.strokeStyle = sil || '#d8402e'; ctx.stroke();
    } else if (kind === 'spear') {
      ctx.strokeStyle = sil || INK; ctx.lineWidth = 4.0 + ow * 2;
      ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(54, 0); ctx.stroke();
      ctx.strokeStyle = wood; ctx.lineWidth = 4.0;
      ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(54, 0); ctx.stroke();
      /* 술 */
      ctx.beginPath();
      ctx.moveTo(50, -1.6); ctx.quadraticCurveTo(43, -8, 36, -4.2);
      ctx.lineWidth = 3.0; ctx.strokeStyle = sil || INK; ctx.stroke();
      ctx.lineWidth = 1.8; ctx.strokeStyle = sil || '#d8402e'; ctx.stroke();
      /* 창날 */
      ctx.beginPath();
      ctx.moveTo(53, -3.6); ctx.lineTo(72, -0.6); ctx.lineTo(74, 0); ctx.lineTo(72, 0.6); ctx.lineTo(53, 3.6);
      ctx.closePath();
      ctx.fillStyle = blade; ctx.fill();
      ctx.lineWidth = ow * 1.05; ctx.strokeStyle = sil || INK; ctx.stroke();
      if (!sil) {
        ctx.beginPath(); ctx.moveTo(55, -0.6); ctx.lineTo(71, 0);
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2; ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(53, 0, 2.6, 0, TAU); ctx.fillStyle = gold; ctx.fill();
      ctx.lineWidth = ow * 0.8; ctx.strokeStyle = sil || INK; ctx.stroke();
    } else if (kind === 'sword') {
      /* 보검 */
      ctx.beginPath();
      ctx.moveTo(-7, -1.8); ctx.lineTo(-7, 1.8); ctx.lineTo(1, 2.0); ctx.lineTo(1, -2.0);
      ctx.closePath();
      ctx.fillStyle = sil || '#6b4a2a'; ctx.fill();
      ctx.lineWidth = ow * 0.9; ctx.strokeStyle = sil || INK; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0.6, -4.6); ctx.lineTo(3.4, -4.6); ctx.lineTo(3.4, 4.6); ctx.lineTo(0.6, 4.6);
      ctx.closePath();
      ctx.fillStyle = gold; ctx.fill();
      ctx.lineWidth = ow * 0.9; ctx.strokeStyle = sil || INK; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(3.2, -2.4); ctx.lineTo(34, -1.5); ctx.lineTo(39, 0); ctx.lineTo(34, 1.5); ctx.lineTo(3.2, 2.4);
      ctx.closePath();
      ctx.fillStyle = blade; ctx.fill();
      ctx.lineWidth = ow * 1.0; ctx.strokeStyle = sil || INK; ctx.stroke();
      if (!sil) {
        ctx.beginPath(); ctx.moveTo(6, -0.4); ctx.lineTo(36, 0.1);
        ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.1; ctx.stroke();
      }
    } else if (kind === 'fan') {
      /* 백우선 — 깃털 부채 */
      var spread = opt.fanOpen == null ? 1 : opt.fanOpen;
      var a0 = -0.86 * spread, a1 = 0.86 * spread;
      var R = 25;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, R, a0, a1);
      ctx.closePath();
      ctx.fillStyle = sil || '#fbf7ec'; ctx.fill();
      ctx.lineWidth = ow * 1.1; ctx.strokeStyle = sil || INK; ctx.stroke();
      if (!sil) {
        /* 깃털 결 */
        for (var fi = 0; fi <= 8; fi++) {
          var aa = lerp(a0, a1, fi / 8);
          ctx.beginPath();
          ctx.moveTo(Math.cos(aa) * 4, Math.sin(aa) * 4);
          ctx.lineTo(Math.cos(aa) * (R - 1), Math.sin(aa) * (R - 1));
          ctx.strokeStyle = 'rgba(120,104,74,0.45)'; ctx.lineWidth = 0.9; ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(0, 0, R * 0.72, a0 + 0.1, a1 - 0.1);
        ctx.strokeStyle = 'rgba(190,170,120,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
      }
      /* 자루 */
      ctx.beginPath();
      ctx.moveTo(-8, 0); ctx.lineTo(2, 0);
      ctx.lineWidth = 3.2; ctx.strokeStyle = sil || INK; ctx.stroke();
      ctx.lineWidth = 1.8; ctx.strokeStyle = sil || '#7a5a30'; ctx.stroke();
    } else if (kind === 'bow') {
      /* 낙일궁 — 세로로 든 활(현을 당긴다) */
      var draw = opt.draw || 0;
      var half = 26;
      ctx.beginPath();
      ctx.moveTo(0, -half);
      ctx.quadraticCurveTo(9, 0, 0, half);
      ctx.lineWidth = 4.2 + ow * 1.6; ctx.strokeStyle = sil || INK; ctx.stroke();
      ctx.lineWidth = 3.0; ctx.strokeStyle = sil || '#6b4a22'; ctx.stroke();
      /* 시위 */
      var nock = 1.5 - draw * 13;
      ctx.beginPath();
      ctx.moveTo(0, -half); ctx.lineTo(nock, 0); ctx.lineTo(0, half);
      ctx.lineWidth = 1.5; ctx.strokeStyle = sil || '#efe6cc'; ctx.stroke();
      /* 화살 */
      if (draw > 0.12) {
        ctx.beginPath();
        ctx.moveTo(nock, 0); ctx.lineTo(34, 0);
        ctx.lineWidth = 2.0; ctx.strokeStyle = sil || '#e8dcc0'; ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(40, 0); ctx.lineTo(33, -2.6); ctx.lineTo(33, 2.6);
        ctx.closePath();
        ctx.fillStyle = sil || '#dfe6ee'; ctx.fill();
        ctx.lineWidth = ow * 0.7; ctx.strokeStyle = sil || INK; ctx.stroke();
      }
      /* 손잡이 감개 */
      ctx.beginPath();
      ctx.moveTo(0, -5); ctx.lineTo(2.4, -5); ctx.lineTo(2.4, 5); ctx.lineTo(0, 5);
      ctx.closePath();
      ctx.fillStyle = sil || '#a8443a'; ctx.fill();
      ctx.lineWidth = ow * 0.6; ctx.strokeStyle = sil || INK; ctx.stroke();
    }
    ctx.restore();
  }

  /* ─────────────────────────── 머리 ─────────────────────────── */
  function drawFace(ctx, look, P_, sil, ow, t) {
    var expr = P_.expr || 'idle';
    var skin = sil || look.skin, skin2 = sil || look.skin2;
    var R = U.headR;
    /* 얼굴 */
    ctx.beginPath();
    ctx.ellipse(0, 0, R * 0.94, R, 0, 0, TAU);
    ctx.fillStyle = skin; ctx.fill();
    ctx.lineWidth = ow * 1.1; ctx.strokeStyle = sil || INK; ctx.stroke();
    if (sil) return;
    /* 볼 음영 */
    ctx.beginPath();
    ctx.ellipse(-R * 0.28, R * 0.2, R * 0.5, R * 0.62, 0.1, 0, TAU);
    ctx.fillStyle = 'rgba(210,150,110,0.18)'; ctx.fill();
    /* 귀 */
    ctx.beginPath();
    ctx.ellipse(-R * 0.82, R * 0.06, 3.0, 3.8, -0.2, 0, TAU);
    ctx.fillStyle = skin2; ctx.fill();
    ctx.lineWidth = ow * 0.85; ctx.strokeStyle = INK; ctx.stroke();

    /* 눈썹 · 눈 */
    var ex1 = R * 0.34, ex2 = -R * 0.30, ey = -R * 0.06;
    var open = 1, tilt = 0, brow = 0;
    ctx.strokeStyle = INK; ctx.lineCap = 'round';
    if (expr === 'idle' || expr === 'guard') { open = 1; brow = 0.22; }
    else if (expr === 'shout' || expr === 'rage') { open = 0.72; brow = 0.62; tilt = 0.16; }
    else if (expr === 'proud') { open = 0.85; brow = -0.10; }
    else if (expr === 'hurt') { open = 0.35; brow = -0.3; tilt = -0.2; }

    if (expr === 'comic' || expr === 'dizzy' || expr === 'dead') {
      /* X자 눈 */
      for (var s2 = 0; s2 < 2; s2++) {
        var cx = s2 === 0 ? R * 0.36 : -R * 0.30, cy = ey;
        var sz = s2 === 0 ? 3.6 : 3.0;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(cx - sz, cy - sz); ctx.lineTo(cx + sz, cy + sz);
        ctx.moveTo(cx + sz, cy - sz); ctx.lineTo(cx - sz, cy + sz);
        ctx.stroke();
      }
    } else {
      /* 흰자 + 눈동자 */
      for (var s = 0; s < 2; s++) {
        var cx2 = s === 0 ? ex1 : ex2;
        var rx = s === 0 ? 4.2 : 3.4, ry = (s === 0 ? 4.6 : 3.8) * open;
        var cy2 = ey + (1 - open) * 1.6 + (expr === 'shout' ? tilt * 3 : 0);
        ctx.beginPath();
        ctx.ellipse(cx2, cy2, rx, Math.max(0.9, ry), 0, 0, TAU);
        ctx.fillStyle = '#fffdf4'; ctx.fill();
        ctx.lineWidth = 1.5; ctx.strokeStyle = INK; ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx2 + (s === 0 ? 1.0 : 0.7), cy2 + (expr === 'hurt' ? -0.6 : 0.4), Math.max(1.1, 2.1 * open), 0, TAU);
        ctx.fillStyle = '#1d1710'; ctx.fill();
        if (!sil && (expr === 'proud' || expr === 'guard' || expr === 'idle')) {
          ctx.beginPath();
          ctx.arc(cx2 + 1.9, cy2 - 1.4, 0.9, 0, TAU);
          ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.fill();
        }
      }
      /* 눈꺼풀(기합) */
      if (expr === 'shout' || expr === 'rage') {
        ctx.beginPath();
        ctx.moveTo(R * 0.36 - 5, ey - 1.2); ctx.lineTo(R * 0.36 + 5, ey + 1.6);
        ctx.lineWidth = 2.2; ctx.strokeStyle = INK; ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-R * 0.30 - 4, ey - 0.6); ctx.lineTo(-R * 0.30 + 4, ey + 1.4);
        ctx.lineWidth = 2.0; ctx.stroke();
      }
    }

    /* 눈썹 */
    if (expr !== 'comic' && expr !== 'dizzy') {
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(ex1 - 4.6, ey - 5.4 - brow * 1.6);
      ctx.lineTo(ex1 + 4.4, ey - 6.6 + brow * 2.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ex2 - 3.8, ey - 6.0 + brow * 2.0);
      ctx.lineTo(ex2 + 3.4, ey - 5.2 - brow * 1.4);
      ctx.stroke();
    }
    /* 코 */
    ctx.beginPath();
    ctx.moveTo(R * 0.66, R * 0.12);
    ctx.quadraticCurveTo(R * 0.78, R * 0.28, R * 0.58, R * 0.30);
    ctx.lineWidth = 1.7; ctx.strokeStyle = INK; ctx.stroke();
    /* 입 */
    ctx.save();
    if (expr === 'shout' || expr === 'rage') {
      ctx.beginPath();
      ctx.ellipse(R * 0.42, R * 0.46, 3.4, 3.0, 0, 0, TAU);
      ctx.fillStyle = '#5e1a12'; ctx.fill();
      ctx.lineWidth = 1.5; ctx.strokeStyle = INK; ctx.stroke();
    } else if (expr === 'proud') {
      ctx.beginPath();
      ctx.moveTo(R * 0.24, R * 0.44);
      ctx.quadraticCurveTo(R * 0.46, R * 0.56, R * 0.62, R * 0.40);
      ctx.lineWidth = 1.9; ctx.stroke();
    } else if (expr === 'hurt') {
      ctx.beginPath();
      ctx.moveTo(R * 0.26, R * 0.50);
      ctx.quadraticCurveTo(R * 0.42, R * 0.38, R * 0.60, R * 0.52);
      ctx.lineWidth = 1.8; ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(R * 0.28, R * 0.46);
      ctx.lineTo(R * 0.56, R * 0.46);
      ctx.lineWidth = 1.7; ctx.stroke();
    }
    ctx.restore();
    /* 볼터치 */
    ctx.beginPath();
    ctx.ellipse(R * 0.30, R * 0.32, 3.4, 2.0, 0, 0, TAU);
    ctx.fillStyle = 'rgba(226,110,90,0.28)'; ctx.fill();
  }

  function drawBeard(ctx, look, sil, ow) {
    var b = look.beard;
    if (!b || b === 'none') return;
    var R = U.headR;
    var c = sil || look.beardC;
    ctx.save();
    if (b === 'long') {
      /* 관우 장수염 — 가슴까지 */
      ctx.beginPath();
      ctx.moveTo(-4.4, R * 0.66);
      ctx.quadraticCurveTo(-7.4, R * 0.98, -5.2, R * 1.42);
      ctx.quadraticCurveTo(-0.5, R * 1.56, 3.6, R * 1.20);
      ctx.quadraticCurveTo(5.2, R * 0.88, 3.4, R * 0.64);
      ctx.closePath();
      ctx.fillStyle = c; ctx.fill();
      ctx.lineWidth = ow * 0.95; ctx.strokeStyle = sil || INK; ctx.stroke();
      if (!sil) {
        ctx.beginPath();
        ctx.moveTo(-2.2, R * 0.76);
        ctx.quadraticCurveTo(-3.6, R * 1.1, -1.4, R * 1.32);
        ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 1.6; ctx.stroke();
      }
      /* 콧수염 */
      ctx.beginPath();
      ctx.moveTo(2.0, R * 0.52);
      ctx.quadraticCurveTo(6.8, R * 0.66, 9.2, R * 0.44);
      ctx.lineWidth = 1.9; ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.stroke();
    } else if (b === 'thin') {
      ctx.beginPath();
      ctx.moveTo(-1, R * 0.44);
      ctx.quadraticCurveTo(-4, R * 1.2, -2, R * 1.55);
      ctx.quadraticCurveTo(2, R * 1.3, 3, R * 0.5);
      ctx.closePath();
      ctx.fillStyle = c; ctx.fill();
      ctx.lineWidth = ow * 0.9; ctx.strokeStyle = sil || INK; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(1, R * 0.36);
      ctx.quadraticCurveTo(7, R * 0.46, 8.6, R * 0.24);
      ctx.lineWidth = 2.2; ctx.strokeStyle = c; ctx.stroke();
    } else if (b === 'white' || b === 'bushy') {
      var big = b === 'bushy' ? 1.05 : 1.0;
      ctx.beginPath();
      ctx.moveTo(-6.6, R * 0.46);
      ctx.quadraticCurveTo(-7.6, R * 0.92 * big, -2.6, R * 1.06 * big);
      ctx.quadraticCurveTo(2.8, R * 1.18 * big, 6.8, R * 0.82 * big);
      ctx.quadraticCurveTo(7.4, R * 0.56, 4.6, R * 0.44);
      ctx.closePath();
      ctx.fillStyle = c; ctx.fill();
      ctx.lineWidth = ow * 1.05; ctx.strokeStyle = sil || INK; ctx.stroke();
      if (!sil) {
        ctx.beginPath();
        ctx.arc(-1, R * 0.62, 2.6, 0, TAU);
        ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
      }
    } else if (b === 'short') {
      ctx.beginPath();
      ctx.moveTo(-4, R * 0.5);
      ctx.quadraticCurveTo(0, R * 0.86, 6, R * 0.5);
      ctx.quadraticCurveTo(2, R * 0.62, -4, R * 0.5);
      ctx.closePath();
      ctx.fillStyle = c; ctx.fill();
      ctx.lineWidth = ow * 0.9; ctx.strokeStyle = sil || INK; ctx.stroke();
    }
    ctx.restore();
  }

  function drawHat(ctx, look, P_, sil, ow, t) {
    var R = U.headR;
    var st = look.hat;
    var c1 = sil || look.hatC, c2 = sil || look.hatC2;
    ctx.save();
    ctx.lineCap = 'round';

    function dome(rx, ry, y, col) {
      ctx.beginPath();
      ctx.ellipse(0, y, rx, ry, 0, Math.PI * 1.02, Math.PI * 1.98);
      ctx.closePath();
      ctx.fillStyle = col; ctx.fill();
      ctx.lineWidth = ow * 1.1; ctx.strokeStyle = sil || INK; ctx.stroke();
    }

    if (st === 'phoenix') {
      /* 관우 — 봉황 투구 */
      dome(R * 1.0, R * 0.92, -R * 0.22, c1);
      /* 금테 */
      ctx.beginPath();
      ctx.ellipse(0, -R * 0.20, R * 1.02, R * 0.34, 0, Math.PI * 1.04, Math.PI * 1.96);
      ctx.lineWidth = 3.0; ctx.strokeStyle = c2; ctx.stroke();
      /* 봉황 깃 장식 */
      for (var fk = -1; fk <= 1; fk++) {
        ctx.beginPath();
        ctx.moveTo(R * 0.1 + fk * 1.6, -R * 0.95);
        ctx.quadraticCurveTo(R * (0.1 + fk * 0.55) - R * 0.5, -R * 1.62 - Math.abs(fk) * 0.1 * R,
          R * (0.1 + fk * 0.8), -R * (1.85 - Math.abs(fk) * 0.22));
        ctx.quadraticCurveTo(R * (0.1 + fk * 0.42), -R * 1.4, R * 0.1 + fk * 2.2, -R * 0.9);
        ctx.closePath();
        ctx.fillStyle = fk === 0 ? c2 : lt(c2, 0.25); ctx.fill();
        ctx.lineWidth = ow * 0.85; ctx.strokeStyle = sil || INK; ctx.stroke();
      }
      /* 옆 뺨 가리개 */
      for (var s = -1; s <= 1; s += 2) {
        ctx.beginPath();
        ctx.moveTo(s * R * 0.55, -R * 0.30);
        ctx.quadraticCurveTo(s * R * 1.12, R * 0.1, s * R * 0.82, R * 0.62);
        ctx.quadraticCurveTo(s * R * 0.55, R * 0.35, s * R * 0.45, -R * 0.2);
        ctx.closePath();
        ctx.fillStyle = c1; ctx.fill();
        ctx.lineWidth = ow * 0.9; ctx.strokeStyle = sil || INK; ctx.stroke();
      }
      /* 정수리 붉은 술 */
      ctx.beginPath();
      ctx.arc(R * 0.05, -R * 1.06, 2.4, 0, TAU);
      ctx.fillStyle = sil || '#c8443a'; ctx.fill();
      ctx.lineWidth = ow * 0.7; ctx.strokeStyle = sil || INK; ctx.stroke();
    } else if (st === 'plume' || st === 'gold' || st === 'silver' || st === 'general') {
      dome(R * 1.0, R * 0.9, -R * 0.24, c1);
      ctx.beginPath();
      ctx.ellipse(0, -R * 0.22, R * 1.02, R * 0.32, 0, Math.PI * 1.03, Math.PI * 1.97);
      ctx.lineWidth = 2.8; ctx.strokeStyle = c2; ctx.stroke();
      /* 뺨 가리개 */
      for (var s2 = -1; s2 <= 1; s2 += 2) {
        ctx.beginPath();
        ctx.moveTo(s2 * R * 0.62, -R * 0.28);
        ctx.quadraticCurveTo(s2 * R * 1.05, R * 0.2, s2 * R * 0.78, R * 0.68);
        ctx.quadraticCurveTo(s2 * R * 0.56, R * 0.34, s2 * R * 0.5, -R * 0.18);
        ctx.closePath();
        ctx.fillStyle = c1; ctx.fill();
        ctx.lineWidth = ow * 0.85; ctx.strokeStyle = sil || INK; ctx.stroke();
      }
      /* 깃털(술) — 바람에 흔들림 */
      var wv = Math.sin(t * 3.4) * 2.2 * (P_.capeK || 1);
      ctx.beginPath();
      ctx.moveTo(0, -R * 0.98);
      ctx.bezierCurveTo(-2 + wv, -R * 1.5, -8 + wv * 2, -R * 1.5, -10 + wv * 2, -R * 0.86);
      ctx.bezierCurveTo(-6 + wv, -R * 1.16, -2, -R * 1.14, 0, -R * 0.98);
      ctx.closePath();
      ctx.fillStyle = sil || look.plume || '#d8402e'; ctx.fill();
      ctx.lineWidth = ow * 0.85; ctx.strokeStyle = sil || INK; ctx.stroke();
      /* 투구 꼭대기 금구 */
      ctx.beginPath();
      ctx.arc(0, -R * 0.96, 2.0, 0, TAU);
      ctx.fillStyle = c2; ctx.fill();
      ctx.lineWidth = ow * 0.6; ctx.strokeStyle = sil || INK; ctx.stroke();
    } else if (st === 'horned') {
      dome(R * 1.02, R * 0.92, -R * 0.22, c1);
      ctx.beginPath();
      ctx.ellipse(0, -R * 0.2, R * 1.04, R * 0.30, 0, Math.PI * 1.04, Math.PI * 1.96);
      ctx.lineWidth = 2.8; ctx.strokeStyle = c2; ctx.stroke();
      /* 뿔 */
      for (var s3 = -1; s3 <= 1; s3 += 2) {
        ctx.beginPath();
        ctx.moveTo(s3 * R * 0.62, -R * 0.82);
        ctx.quadraticCurveTo(s3 * R * 1.55, -R * 1.3, s3 * R * 1.32, -R * 1.62);
        ctx.quadraticCurveTo(s3 * R * 1.2, -R * 1.1, s3 * R * 0.5, -R * 0.62);
        ctx.closePath();
        ctx.fillStyle = c2; ctx.fill();
        ctx.lineWidth = ow * 0.9; ctx.strokeStyle = sil || INK; ctx.stroke();
      }
      /* 뺨 가리개 */
      for (var s4 = -1; s4 <= 1; s4 += 2) {
        ctx.beginPath();
        ctx.moveTo(s4 * R * 0.66, -R * 0.2);
        ctx.quadraticCurveTo(s4 * R * 1.1, R * 0.28, s4 * R * 0.84, R * 0.8);
        ctx.quadraticCurveTo(s4 * R * 0.58, R * 0.4, s4 * R * 0.52, -R * 0.16);
        ctx.closePath();
        ctx.fillStyle = c1; ctx.fill();
        ctx.lineWidth = ow * 0.85; ctx.strokeStyle = sil || INK; ctx.stroke();
      }
    } else if (st === 'bandit') {
      dome(R * 1.0, R * 0.88, -R * 0.24, c1);
      ctx.beginPath();
      ctx.ellipse(0, -R * 0.24, R * 1.02, R * 0.3, 0, Math.PI * 1.03, Math.PI * 1.97);
      ctx.lineWidth = 2.6; ctx.strokeStyle = c2; ctx.stroke();
      /* 짧은 술 */
      ctx.beginPath();
      ctx.moveTo(0, -R * 0.94);
      ctx.quadraticCurveTo(-4, -R * 1.3, -8, -R * 0.9);
      ctx.quadraticCurveTo(-3, -R * 1.06, 0, -R * 0.94);
      ctx.closePath();
      ctx.fillStyle = sil || look.plume; ctx.fill();
      ctx.lineWidth = ow * 0.8; ctx.strokeStyle = sil || INK; ctx.stroke();
    } else if (st === 'crown') {
      /* 유비 — 군주관 */
      dome(R * 0.94, R * 0.72, -R * 0.34, c1);
      /* 관 판 */
      ctx.beginPath();
      ctx.moveTo(-R * 1.05, -R * 0.95);
      ctx.lineTo(R * 1.05, -R * 0.95);
      ctx.lineTo(R * 0.95, -R * 1.22);
      ctx.lineTo(-R * 0.95, -R * 1.22);
      ctx.closePath();
      ctx.fillStyle = c2; ctx.fill();
      ctx.lineWidth = ow * 1.05; ctx.strokeStyle = sil || INK; ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-R * 0.95, -R * 1.08); ctx.lineTo(R * 0.95, -R * 1.08);
      ctx.lineWidth = 1.6; ctx.strokeStyle = sil || '#8a2a20'; ctx.stroke();
      /* 늘어뜨린 구슬줄 */
      for (var q = -1; q <= 1; q += 2) {
        ctx.beginPath();
        ctx.moveTo(q * R * 0.9, -R * 0.98);
        ctx.quadraticCurveTo(q * R * 1.12, -R * 0.4, q * R * 0.98, R * 0.3);
        ctx.lineWidth = 1.6; ctx.strokeStyle = sil || '#a8443a'; ctx.stroke();
        for (var b2 = 0; b2 < 3; b2++) {
          ctx.beginPath();
          ctx.arc(q * (R * 1.06 - b2 * 0.04), -R * 0.62 + b2 * R * 0.34, 1.5, 0, TAU);
          ctx.fillStyle = sil || '#f2e2b0'; ctx.fill();
        }
      }
    } else if (st === 'scholar') {
      /* 제갈량 — 윤건 */
      dome(R * 0.98, R * 0.82, -R * 0.3, c1);
      ctx.beginPath();
      ctx.moveTo(-R * 0.98, -R * 0.34);
      ctx.quadraticCurveTo(-R * 0.2, -R * 1.25, R * 0.92, -R * 0.42);
      ctx.lineWidth = ow * 1.0; ctx.strokeStyle = sil || INK; ctx.stroke();
      ctx.lineWidth = ow * 0.9; ctx.strokeStyle = c2; ctx.stroke();
      /* 뒤로 흐르는 두 자락 */
      var wv2 = Math.sin(t * 2.6) * 2.4 * (P_.capeK || 1);
      for (var k2 = 0; k2 < 2; k2++) {
        ctx.beginPath();
        ctx.moveTo(-R * 0.85, -R * 0.42 + k2 * 3);
        ctx.quadraticCurveTo(-R * 1.6 + wv2, -R * 0.2 + k2 * 5, -R * 1.5 + wv2 * 1.4, R * 0.75 + k2 * 5);
        ctx.lineWidth = 3.4; ctx.strokeStyle = sil || INK; ctx.stroke();
        ctx.lineWidth = 2.2; ctx.strokeStyle = c1; ctx.stroke();
      }
    } else if (st === 'chimi') {
      /* 여포 — 치미 관모 */
      ctx.beginPath();
      ctx.moveTo(-R * 0.85, -R * 0.5);
      ctx.quadraticCurveTo(-R * 0.5, -R * 1.5, R * 0.1, -R * 1.62);
      ctx.quadraticCurveTo(R * 0.72, -R * 1.4, R * 0.86, -R * 0.48);
      ctx.quadraticCurveTo(0, -R * 0.9, -R * 0.85, -R * 0.5);
      ctx.closePath();
      ctx.fillStyle = c1; ctx.fill();
      ctx.lineWidth = ow * 1.05; ctx.strokeStyle = sil || INK; ctx.stroke();
      /* 금테 */
      ctx.beginPath();
      ctx.moveTo(-R * 0.82, -R * 0.52);
      ctx.quadraticCurveTo(0, -R * 1.02, R * 0.83, -R * 0.5);
      ctx.lineWidth = 2.4; ctx.strokeStyle = c2; ctx.stroke();
      /* 치미 뿔 */
      for (var s5 = -1; s5 <= 1; s5 += 2) {
        ctx.beginPath();
        ctx.moveTo(s5 * R * 0.5, -R * 1.3);
        ctx.quadraticCurveTo(s5 * R * 1.15, -R * 1.85, s5 * R * 0.52, -R * 2.1);
        ctx.quadraticCurveTo(s5 * R * 0.82, -R * 1.6, s5 * R * 0.3, -R * 1.24);
        ctx.closePath();
        ctx.fillStyle = c2; ctx.fill();
        ctx.lineWidth = ow * 0.9; ctx.strokeStyle = sil || INK; ctx.stroke();
      }
    }
    ctx.restore();
  }

  /* 머리카락(관모 아래) */
  function drawHair(ctx, look, sil, ow) {
    var R = U.headR;
    var c = sil || look.hair;
    ctx.beginPath();
    ctx.moveTo(-R * 0.95, -R * 0.1);
    ctx.quadraticCurveTo(-R * 1.05, -R * 0.9, -R * 0.2, -R * 1.02);
    ctx.quadraticCurveTo(R * 0.7, -R * 1.0, R * 0.9, -R * 0.36);
    ctx.quadraticCurveTo(R * 0.1, -R * 0.62, -R * 0.55, -R * 0.3);
    ctx.closePath();
    ctx.fillStyle = c; ctx.fill();
    ctx.lineWidth = ow * 0.9; ctx.strokeStyle = sil || INK; ctx.stroke();
    /* 옆머리 */
    ctx.beginPath();
    ctx.moveTo(-R * 0.9, -R * 0.3);
    ctx.quadraticCurveTo(-R * 1.05, R * 0.3, -R * 0.86, R * 0.6);
    ctx.quadraticCurveTo(-R * 0.7, R * 0.05, -R * 0.72, -R * 0.3);
    ctx.closePath();
    ctx.fillStyle = c; ctx.fill();
  }

  /* 안대 (하후돈) */
  function drawPatch(ctx, sil, ow) {
    var R = U.headR;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(R * 0.5, -R * 0.24);
    ctx.lineTo(R * 0.1, -R * 0.2);
    ctx.lineWidth = 2.6; ctx.strokeStyle = sil || INK; ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(R * 0.34, -R * 0.04, 4.6, 4.2, 0.1, 0, TAU);
    ctx.fillStyle = sil || '#241c14'; ctx.fill();
    ctx.lineWidth = ow * 0.9; ctx.strokeStyle = sil || INK; ctx.stroke();
    ctx.restore();
  }

  /* ─────────────────────────── 캐릭터 1명 그리기 ─────────────────────────── */
  function poseFor(f, o) {
    var st = o.poseState || f.state;
    var t = o.t || 0;
    if (st === 'attack') {
      if (f.side === -1 || f.cfg) return POSE.enemyAttack(f);
      return POSE.playerAttack(f);
    }
    if (st === 'parry') return POSE.parry(f);
    if (st === 'dodge') return POSE.dodge(f);
    if (st === 'hit') return POSE.hit(f);
    if (st === 'stun') return POSE.stun(f, t);
    if (st === 'dead') return POSE.dead(f);
    if (st === 'special') return sampleKeys(SP_POSES, o.spT || 0);
    if (st === 'walk') return POSE.walk(f, (f.walkT || 0) * 9.5 + (o.walkPhase || 0));
    return POSE.idle(f, t);
  }

  function draw(ctx, f, o) {
    o = o || {};
    var look = lookOf(f);
    var S = (f.h || 150) / 100;
    var t = o.t || 0;
    var pose = poseFor(f, o);
    if (o.expr) pose.expr = o.expr;
    var J = buildJoints(pose, look);
    var sil = o.sil || null;
    var ow = (o.ow || 1.0);                     /* 먹선 굵기(본체 단위) */
    var kind = o.weaponKind || f.weaponKind ||
      (f.weapon && f.weapon.key) || (f.cfg && f.cfg.wepKind) || 'dao';

    var gx = (o.x != null ? o.x : f.x);
    var gy = (o.y != null ? o.y : (o.gy != null ? o.gy : f.y || 0));
    var alpha = o.alpha == null ? 1 : o.alpha;

    ctx.save();
    if (alpha !== 1) ctx.globalAlpha *= alpha;
    ctx.translate(gx, gy);
    if (o.scale) ctx.scale(o.scale * (f.facing || 1), o.scale);
    else ctx.scale(f.facing || 1, 1);

    /* 화면 좌표: y 아래로 +, 로컬 단위 → 픽셀 */
    ctx.translate(0, (J.groundFix || 0) * S - (pose.air || 0) * S);
    if (pose.roll) {
      ctx.translate(0, -pose.rollPivot * S);
      ctx.rotate(pose.roll * (f.facing || 1) * 1);
      ctx.translate(0, pose.rollPivot * S);
    }
    ctx.scale(S, S);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    var lean = pose.lean;
    var Q = { lean: lean };

    /* 망토 (가장 뒤) */
    drawCape(ctx, J, pose, look, S, sil, ow, t);

    /* 뒷다리 */
    drawLeg(ctx, J.legB, pose, look, S, sil, ow, true);

    /* 뒷팔 (두 손 그립이면 몸통 앞에 그린다) */
    if (!(pose.grip > 0.5)) drawArm(ctx, J, pose, look, S, sil, ow, true);

    /* 몸통 (좌표계가 이미 골반 기준) */
    ctx.save();
    ctx.translate(J.hip.x, J.hip.y);
    ctx.rotate(lean);
    drawTorso(ctx, J, pose, look, S, sil, ow);
    ctx.restore();

    /* 앞다리 (도포 자락이 덮는다) */
    drawLeg(ctx, J.legF, pose, look, S, sil, ow, false);

    /* 도포 자락 */
    ctx.save();
    ctx.translate(J.hip.x, J.hip.y);
    ctx.rotate(lean * 0.55);
    drawSkirt(ctx, J, pose, look, S, sil, ow, t);
    ctx.restore();

    /* 두 손 그립 뒷팔 */
    if (pose.grip > 0.5) drawArm(ctx, J, pose, look, S, sil, ow, true);

    /* 머리 */
    ctx.save();
    ctx.translate(J.head.x, J.head.y);
    ctx.rotate(lean * 0.35 + (pose.head || 0) * 0.5 + (pose.headTilt || 0));
    if (look.hat === 'chimi') drawFeathers(ctx, { x: J.head.x - J.head.x, y: J.head.y - J.head.y }, pose, look, S, sil, ow, t);
    drawHair(ctx, look, sil, ow);
    drawFace(ctx, look, pose, sil, ow, t);
    drawBeard(ctx, look, sil, ow);
    if (look.patch) drawPatch(ctx, sil, ow);
    drawHat(ctx, look, pose, sil, ow, t);
    ctx.restore();

    /* 앞팔 + 무기 */
    drawArm(ctx, J, pose, look, S, sil, ow, false);

    /* 무기 — 손 위치, 무기 절대 각도 */
    ctx.save();
    ctx.translate(J.w.x, J.w.y);
    ctx.rotate(J.w.a);
    drawWeapon(ctx, kind, look, sil, ow, { draw: pose.bowDraw });
    ctx.restore();

    /* 쌍검(유비) — 뒷손에도 검 */
    if (kind === 'sword' && pose.wAng2 !== undefined && !sil && (f.weapon && f.weapon.key === 'sword')) {
      ctx.save();
      ctx.translate(J.handB.x, J.handB.y);
      ctx.rotate(pose.wAng2 || (J.aB2 + 0.4));
      ctx.scale(0.82, 0.82);
      drawWeapon(ctx, 'sword', look, sil, ow * 0.9, {});
      ctx.restore();
    }
    ctx.restore();
  }

  /* ─────────────────────────── 초상(선택 카드용) ─────────────────────────── */
  function drawPortrait(cv, lookKey, kind, size) {
    var ctx = cv.getContext('2d');
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = size || 68;
    cv.width = Math.round(w * dpr); cv.height = Math.round(w * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, w);
    var f = {
      x: w * 0.46, y: w * 0.95, h: w * 1.18, facing: 1,
      state: 'idle', st: 0, walkT: 0, lookKey: lookKey, weaponKind: kind, tilt: 0
    };
    draw(ctx, f, { t: 0.7, ow: 1.1, scale: 1, x: f.x, y: f.y });
  }

  /* 테스트/검수용 */
  root.DUEL_RIG = {
    U: U, LOOKS: LOOKS, POSE: POSE, draw: draw, drawPortrait: drawPortrait,
    buildJoints: buildJoints, poseFor: poseFor, sampleKeys: sampleKeys,
    SP_POSES: SP_POSES
  };
})(window);
