/* ══════════════════════════════════════════════════════════════════════
   duel_frames.js — 삼국지 : 꼬마 일기토 대난투  v5 프레임 애니메이션 렌더러
   ─ 동작별 프레임 도트 스프라이트(assets/duel_frames/**)를 재생한다.
   ─ v5 대상: 관우(guanyu)·화웅(huaxiong)·여포(lvbu)·조운(zhaoyun).
     이 넷은 idle·walk·attack·parry·hit·stun·dodge·dead 전부 프레임으로 재생하고,
     나머지 장수(유비·제갈량·황충·안량·문추·하후돈)는 false 를 돌려주고
     duel_rig.js 의 파츠 리깅이 그대로 그린다.
   ─ 데이터(프레임 크기·발밑 기준점)는 tools/duel_frames_build.py 가 만든
     js/duel_frames_data.js. 이 파일은 손으로 고쳐도 된다(렌더러).
   ─ 좌표계: duel_rig.js 와 같다 — 발밑 원점, 위가 −y, fighter.h px = 키.
     프레임 아트는 +x(오른쪽)를 보고 그려져 있으므로 ctx.scale(facing,1).
   ══════════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  var DATA = root.DUEL_FRAMES_DATA || {};
  var BASE = root.DUEL_ASSET_BASE || '';
  var IMG = Object.create(null);
  var SIL = Object.create(null);
  var TAU = Math.PI * 2;

  /* ── 이미지 프리로드 ─────────────────────────────────────────────── */
  (function preload() {
    for (var k in DATA) {
      var a = DATA[k].anims || {};
      for (var n in a) {
        var fr = a[n].frames || [];
        for (var i = 0; i < fr.length; i++) {
          var im = new Image();
          im.src = BASE + fr[i].src;
          IMG[fr[i].src] = im;
        }
      }
    }
  })();

  function imgOf(src) {
    var im = IMG[src];
    return (im && im.complete && im.naturalWidth) ? im : null;
  }

  function silOf(src, color) {
    var id = src + '|' + color;
    if (SIL[id]) return SIL[id];
    var im = imgOf(src);
    if (!im) return null;
    var cv = document.createElement('canvas');
    cv.width = im.naturalWidth; cv.height = im.naturalHeight;
    var g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(im, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = color;
    g.fillRect(0, 0, cv.width, cv.height);
    SIL[id] = cv;
    return cv;
  }

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  /* ── 어느 프레임을 그릴지 ─────────────────────────────────────────── */
  /* 되돌려주는 값: {anim, i} 또는 null(리깅에 넘긴다) */
  function pickFrame(key, st, f, o) {
    var d = DATA[key];
    if (!d) return null;
    var A = d.anims || {};
    var t = o.t || 0;

    if (st === 'idle') {
      if (!A.idle) return null;
      var n = A.idle.frames.length;
      return { anim: 'idle', i: Math.floor(t * 2.0) % n };
    }

    if (st === 'walk') {
      if (!A.walk) return null;
      var nw = A.walk.frames.length;
      var ph = ((f.walkT || 0) * 9.5) / TAU;      /* 0~1 = 한 걸음 주기 */
      return { anim: 'walk', i: Math.floor((ph - Math.floor(ph)) * nw) % nw };
    }

    if (st === 'attack') {
      if (!A.attack) return null;
      var na = A.attack.frames.length;            /* 보통 4 (예비 → 휘두름 → 임팩트 → 회복) */
      var env = attackEnvelope(f, o, na);
      return { anim: 'attack', i: env.i, dx: env.dx };
    }

    if (st === 'parry') {
      if (!A.parry) return null;
      var u = (f.st || 0) / (((f.parryWin || 0.36)) + 0.20);
      return { anim: 'parry', i: u < 0.34 ? 0 : Math.min(1, A.parry.frames.length - 1) };
    }

    if (st === 'hit') {
      if (!A.hit) return null;
      var uh = clamp((f.st || 0) / 0.30, 0, 1);
      return { anim: 'hit', i: uh < 0.38 ? 0 : Math.min(1, A.hit.frames.length - 1) };
    }

    if (st === 'stun') {
      if (!A.hit) return null;
      return { anim: 'hit', i: Math.min(1, A.hit.frames.length - 1), stars: 1 };
    }

    /* v5 — 회피(백스텝·구르기) 2컷: 몸을 낮추는 앞 절반 → 착지 컷 */
    if (st === 'dodge') {
      if (!A.dodge) return null;
      var nd = A.dodge.frames.length;
      var ud = clamp((f.st || 0) / 0.36, 0, 1);
      return { anim: 'dodge', i: ud < 0.52 ? 0 : Math.min(nd - 1, 1) };
    }

    /* v5 — 쓰러짐 2컷: 넘어지는 컷 → 바닥에 누운 컷(바닥 앵커로 그린다) */
    if (st === 'dead') {
      if (!A.dead) return null;
      var nD = A.dead.frames.length;
      return { anim: 'dead', i: (f.deadT || 0) < 0.20 ? 0 : Math.min(nD - 1, 1) };
    }

    /* special(필살기 컷인) 은 리깅이 더 잘한다 */
    return null;
  }

  /* 공격 프레임 진행 — 때리는 순간(act)에 임팩트 프레임이 오도록 맞춘다 */
  function attackEnvelope(f, o, na) {
    var u, hitU;
    if (f.side === -1 || f.cfg) {
      var c = f.cfg || {};
      var wu = c.windup || 0.55, rc = c.recover || 0.45, s = f.st || 0;
      if (s < wu) return { i: 0, dx: 0 };                    /* 치켜들기 */
      u = clamp((s - wu) / Math.max(0.08, rc), 0, 1);
      /* 내려치기: 1(휘두름) → 2(임팩트) → 3(회복) */
      var seq = [1, 1, 2, 2, 3];
      return { i: seq[Math.min(seq.length - 1, Math.floor(u * seq.length))], dx: 0 };
    }
    var w = f.weapon || (f.cfg && f.cfg.weapon) || {};
    var i = f.atkIdx || 1;
    var dur = (w.dur && w.dur[i - 1]) ? w.dur[i - 1] : 0.45;
    var act = (w.act && w.act[i - 1] != null) ? w.act[i - 1] : dur * 0.55;
    hitU = clamp(act / Math.max(0.12, dur), 0.18, 0.9);
    u = (f.st || 0) / Math.max(0.12, dur);
    if (u < hitU * 0.55) return { i: 0, dx: -1.5 };
    if (u < hitU) return { i: 1, dx: 0.5 };
    if (u < hitU + (1 - hitU) * 0.42) return { i: 2, dx: 2.2 };
    return { i: Math.min(na - 1, 3), dx: 1.0 };
  }

  /* ── 그리기 ──────────────────────────────────────────────────────── */
  function draw(ctx, f, o) {
    if (!f) return false;
    o = o || {};
    var key = f.lookKey || '';
    var d = DATA[key];
    if (!d) return false;

    var st = o.poseState || f.state || 'idle';
    var pick = pickFrame(key, st, f, o);
    if (!pick) return false;
    var anim = d.anims[pick.anim];
    if (!anim) return false;
    var fr = anim.frames[pick.i];
    if (!fr) return false;
    var im = o.sil ? (silOf(fr.src, o.sil) || imgOf(fr.src)) : imgOf(fr.src);
    if (!im) return false;

    var S = ((f.h || 168) / (d.h || 219)) * (o.scale || 1);
    var x = (o.x != null ? o.x : (f.x || 0));
    var y = (o.gy != null ? o.gy : (o.y != null ? o.y : (f.y || 0)));
    var facing = f.facing || 1;

    ctx.save();
    if (o.alpha != null && o.alpha !== 1) ctx.globalAlpha *= o.alpha;
    ctx.imageSmoothingEnabled = false;
    ctx.translate(x, y);
    ctx.scale(facing, 1);
    ctx.scale(S, S);
    ctx.drawImage(im, -fr.fx + (pick.dx || 0), -fr.fy, fr.w, fr.h);
    ctx.restore();

    if (pick.stars) drawStunStars(ctx, f, o, x, y, facing);
    return true;
  }

  /* 기절 별 — 리깅의 어지러움 표정을 프레임 위에 얹는다 */
  function drawStunStars(ctx, f, o, x, y, facing) {
    var t = o.t || 0;
    var h = f.h || 168;
    var cx = x, cy = y - h * 0.98;
    ctx.save();
    ctx.globalAlpha *= 0.9;
    for (var i = 0; i < 3; i++) {
      var a = t * 3.4 + i * TAU / 3;
      var sx = cx + Math.cos(a) * h * 0.17;
      var sy = cy + Math.sin(a) * h * 0.055 - h * 0.03;
      var r = h * 0.042;
      ctx.fillStyle = i === 1 ? '#fff6cf' : '#ffd45a';
      ctx.beginPath();
      for (var k = 0; k < 8; k++) {
        var ang = -Math.PI / 2 + k * Math.PI / 4;
        var rr = (k % 2 === 0) ? r : r * 0.42;
        ctx[k ? 'lineTo' : 'moveTo'](sx + Math.cos(ang) * rr, sy + Math.sin(ang) * rr);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  /* 검수/디버그 */
  root.DUEL_FRAMES = {
    draw: draw,
    data: DATA,
    has: function (key) { return !!DATA[key]; },
    ready: function (key) {
      var d = DATA[key];
      if (!d) return false;
      for (var n in d.anims) {
        var fr = d.anims[n].frames;
        for (var i = 0; i < fr.length; i++) if (!imgOf(fr[i].src)) return false;
      }
      return true;
    },
    pick: pickFrame
  };
})(window);
