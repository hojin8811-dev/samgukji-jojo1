/* ══════════════════════════════════════════════════════════════════════
   삼국지 : 꼬마 일기토 대난투 — 실시간 액션 독립 프로토타입
   duel.html 전용 스크립트. 본편(index.html / js/app.js / js/battle.js)과
   완전히 분리되어 있으며 어떤 본편 전역 변수도 쓰지 않는다.
   ─ 390×844 세로 고정 · Canvas 60Hz · 터치/키보드 조작
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ─────────────────────────── 기본 상수 ─────────────────────────── */
  var W = 390, H = 844, GY = 606;          // 무대 좌표 · 장수 발밑 y
  var ARENA_L = 48, ARENA_R = 342;
  var TAU = Math.PI * 2;
  var $ = function (id) { return document.getElementById(id); };
  var clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var easeOut = function (t) { return 1 - Math.pow(1 - t, 3); };
  var easeIn = function (t) { return t * t * t; };

  function hexA(h, a) {
    if (h.charAt(0) === '#') {
      var n = parseInt(h.slice(1), 16);
      return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
    }
    return h;
  }
  function vibrate(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { } }

  /* ─────────────────────────── 사운드 (Web Audio) ─────────────────────────── */
  var SFX = (function () {
    var ac = null, master = null, muted = false;

    function ensure() {
      if (!ac) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try {
          ac = new AC();
          master = ac.createGain();
          master.gain.value = 0.5;
          master.connect(ac.destination);
        } catch (e) { ac = null; }
      }
      if (ac && ac.state === 'suspended') { try { ac.resume(); } catch (e) { } }
      return ac;
    }
    function nbuf(d) {
      var sr = ac.sampleRate, n = Math.max(1, Math.floor(sr * d));
      var b = ac.createBuffer(1, n, sr), ch = b.getChannelData(0);
      for (var i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - (i / n) * 0.15);
      return b;
    }
    function tone(f0, f1, dur, type, peak, t0, dest) {
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(f0, t0);
      if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.001, peak), t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(dest || master);
      o.start(t0); o.stop(t0 + dur + 0.03);
    }
    function nz(dur, f0, f1, q, peak, t0, type) {
      var s = ac.createBufferSource(); s.buffer = nbuf(dur);
      var f = ac.createBiquadFilter();
      f.type = type || 'bandpass'; f.Q.value = q || 1;
      f.frequency.setValueAtTime(f0, t0);
      if (f1) f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + dur);
      var g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.001, peak), t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      s.connect(f); f.connect(g); g.connect(master);
      s.start(t0); s.stop(t0 + dur + 0.03);
    }
    function ready() { return ensure() && !muted; }

    return {
      unlock: function () { ensure(); },
      isMuted: function () { return muted; },
      toggle: function () {
        muted = !muted;
        if (master) master.gain.value = muted ? 0 : 0.5;
        return muted;
      },
      swing: function (w) {
        if (!ready()) return; var t = ac.currentTime;
        nz(0.15, 620, 2500, 1.2, 0.2, t);
        if (w === 'dao') tone(180, 90, 0.12, 'triangle', 0.05, t);
      },
      hit: function (k) {
        if (!ready()) return; var t = ac.currentTime; k = k || 1;
        tone(160 * k, 52 * k, 0.17, 'sine', 0.42, t);
        tone(340 * k, 130 * k, 0.09, 'triangle', 0.14, t);
        nz(0.12, 2200, 500, 0.8, 0.24 * k, t);
      },
      parry: function () {
        if (!ready()) return; var t = ac.currentTime;
        tone(2093, 2093, 0.55, 'triangle', 0.2, t);
        tone(3136, 3136, 0.42, 'square', 0.07, t);
        tone(1046, 966, 0.8, 'sine', 0.12, t);
        nz(0.1, 5600, 3000, 2.2, 0.18, t);
        nz(0.35, 3600, 5200, 3, 0.06, t + 0.02);
      },
      dodge: function () {
        if (!ready()) return; var t = ac.currentTime;
        nz(0.26, 380, 1600, 0.7, 0.15, t, 'bandpass');
      },
      ping: function () {
        if (!ready()) return; var t = ac.currentTime;
        tone(1480, 2200, 0.07, 'sine', 0.07, t);
        tone(2960, 2960, 0.05, 'sine', 0.03, t);
      },
      gong: function () {
        if (!ready()) return; var t = ac.currentTime;
        tone(196, 186, 1.2, 'sine', 0.26, t);
        tone(294, 280, 1.0, 'triangle', 0.13, t);
        tone(392, 380, 0.9, 'sine', 0.07, t);
        nz(0.5, 900, 180, 0.6, 0.18, t);
      },
      spstart: function () {
        if (!ready()) return; var t = ac.currentTime;
        var o = ac.createOscillator(), g = ac.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(80, t);
        o.frequency.exponentialRampToValueAtTime(560, t + 1.35);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.1, t + 0.5);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
        o.connect(g); g.connect(master); o.start(t); o.stop(t + 1.6);
        nz(1.25, 300, 2600, 0.5, 0.09, t);
      },
      slash: function () {
        if (!ready()) return; var t = ac.currentTime;
        nz(0.13, 1300, 6200, 1.6, 0.26, t);
        tone(2600, 900, 0.11, 'triangle', 0.09, t);
      },
      spHit: function () {
        if (!ready()) return; var t = ac.currentTime;
        tone(120, 34, 0.65, 'sine', 0.55, t);
        nz(0.5, 900, 120, 0.6, 0.42, t, 'lowpass');
        tone(523, 500, 1.1, 'triangle', 0.16, t);
        tone(784, 760, 0.9, 'sine', 0.09, t);
      },
      ui: function () {
        if (!ready()) return; var t = ac.currentTime;
        tone(760, 940, 0.06, 'sine', 0.1, t);
      }
    };
  })();

  /* ─────────────────────────── 이미지 로딩 ─────────────────────────── */
  var IMG = Object.create(null);
  var SIL = Object.create(null);

  function loadImg(src) {
    return new Promise(function (res) {
      if (src in IMG) return res(IMG[src]);
      var im = new Image();
      im.onload = function () { IMG[src] = im; res(im); };
      im.onerror = function () { IMG[src] = null; res(null); };
      im.src = src;
    });
  }
  function silhouette(im, color) {
    if (!im) return null;
    var key = im.src + '|' + color;
    if (SIL[key]) return SIL[key];
    var c = document.createElement('canvas');
    c.width = im.width; c.height = im.height;
    var x = c.getContext('2d');
    x.drawImage(im, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = color;
    x.fillRect(0, 0, c.width, c.height);
    SIL[key] = c;
    return c;
  }

  /* 스프라이트의 실제 그림 영역(투명 여백 제외) — 발밑·중심 정렬용 */
  var BB = Object.create(null);
  function spriteBox(im) {
    if (!im) return null;
    var k = im.src;
    if (BB[k]) return BB[k];
    var c = document.createElement('canvas');
    c.width = im.width; c.height = im.height;
    var x = c.getContext('2d');
    x.drawImage(im, 0, 0);
    var d = null;
    try { d = x.getImageData(0, 0, c.width, c.height).data; } catch (e) { }
    if (!d) { BB[k] = { x: 0, y: 0, w: im.width, h: im.height }; return BB[k]; }
    var minX = c.width, minY = c.height, maxX = 0, maxY = 0;
    for (var yy = 0; yy < c.height; yy += 2) {
      for (var xx = 0; xx < c.width; xx += 2) {
        if (d[(yy * c.width + xx) * 4 + 3] > 14) {
          if (xx < minX) minX = xx;
          if (xx > maxX) maxX = xx;
          if (yy < minY) minY = yy;
          if (yy > maxY) maxY = yy;
        }
      }
    }
    if (maxX <= minX || maxY <= minY) { minX = 0; minY = 0; maxX = c.width; maxY = c.height; }
    BB[k] = { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
    return BB[k];
  }

  /* ─────────────────────────── 장수 · 관문 데이터 ─────────────────────────── */
  var WEAPONS = [
    {
      key: 'dao', label: '대도류', char: '관우', wname: '청룡언월도',
      look: 'guanyu',
      sprite: 'assets/units/top100/21.webp',
      reach: 1.40, dmg: [10, 12, 20],
      act: [0.17, 0.16, 0.24], dur: [0.44, 0.42, 0.60],
      color: '#5ad2ff', color2: '#d9f8ff', trail: 'arc',
      speed: 150, parryWin: 0.38, dodgeCd: 2.2,
      tag: '리치 1.4배 · 묵직한 한 방 · 푸른 용 검기',
      spName: '청룡언월참', spDmg: 52
    },
    {
      key: 'spear', label: '창극류', char: '조운', wname: '용담창',
      look: 'zhaoyun',
      sprite: 'assets/units/top100/23.webp',
      reach: 1.20, dmg: [7, 8, 15],
      act: [0.12, 0.12, 0.18], dur: [0.30, 0.30, 0.44],
      color: '#ff7a7a', color2: '#ffe2e2', trail: 'thrust',
      speed: 178, parryWin: 0.36, dodgeCd: 2.2,
      tag: '리치 1.2배 · 빠른 연타 · 붉은 번개 궤적',
      spName: '용담천뢰창', spDmg: 46
    },
    {
      key: 'sword', label: '검류', char: '유비', wname: '자웅일대검',
      look: 'liubei',
      sprite: 'assets/units/top100/2.webp',
      reach: 1.06, dmg: [8, 10, 17],
      act: [0.14, 0.14, 0.21], dur: [0.36, 0.34, 0.50],
      color: '#ffd36b', color2: '#fff6d6', trail: 'arc',
      speed: 166, parryWin: 0.50, dodgeCd: 1.9,
      tag: '표준 밸런스 · 패링 판정 여유 · 회피 빠름',
      spName: '자웅일대검', spDmg: 50
    },
    {
      key: 'fan', label: '부채·책략류', char: '제갈량', wname: '백우선',
      look: 'zhugeliang',
      sprite: 'assets/units/top100/26.webp',
      reach: 1.00, dmg: [6, 7, 13],
      act: [0.18, 0.18, 0.24], dur: [0.42, 0.42, 0.58],
      color: '#7bf0a8', color2: '#e5fff1', trail: 'wind', ranged: 'wind',
      speed: 158, parryWin: 0.38, dodgeCd: 2.1,
      tag: '원거리 바람 장풍 견제 · 안전한 간격',
      spName: '팔진도 풍룡', spDmg: 48
    },
    {
      key: 'bow', label: '활류', char: '황충', wname: '낙일궁',
      look: 'huangzhong',
      sprite: 'assets/units/top100/25.webp',
      reach: 1.00, dmg: [7, 9, 16],
      act: [0.20, 0.20, 0.28], dur: [0.48, 0.46, 0.62],
      color: '#ffb347', color2: '#fff1d6', trail: 'bow', ranged: 'arrow',
      speed: 152, parryWin: 0.38, dodgeCd: 2.12,
      tag: '원거리 투사체 저격 · 긴 사거리',
      spName: '낙일 관통궁', spDmg: 54
    }
  ];

  var STAGES = [
    {
      name: '화웅', kicker: '제1관문', wep: '대도', look: 'huaxiong', wepKind: 'dao', sprite: 'assets/units/unified/61.webp',
      /* v5 — 42/0.95~1.55 는 걸음이 느려 사거리에 붙기 전에 플레이어에게 계속 밀렸다.
         68/0.65~1.05 로 올려 '치고 들어오는' 템포를 만든다(예비동작 0.62 는 그대로 → 패링 연습 유지). */
      hp: 120, h: 160, speed: 68, windup: 0.62, recover: 0.55,
      dmg: 11, reach: 104, knock: 150, gap: [0.65, 1.05], superArmor: false,
      tip: '느린 공격 — 패링 연습', tint: 'rgba(255,196,120,0.10)'
    },
    {
      name: '안량', kicker: '제2관문', wep: '대도', look: 'yanliang', wepKind: 'dao', sprite: 'assets/units/unified/55.webp',
      hp: 150, h: 180, speed: 46, windup: 0.74, recover: 0.72,
      dmg: 19, reach: 112, knock: 250, gap: [1.05, 1.65], superArmor: false,
      tip: '묵직한 파워 강타 — 한 방이 아프다', tint: 'rgba(255,150,90,0.11)'
    },
    {
      name: '문추', kicker: '제3관문', wep: '장창', look: 'wenchou', wepKind: 'spear', sprite: 'assets/units/unified/56.webp',
      hp: 168, h: 180, speed: 64, windup: 0.46, recover: 0.44,
      dmg: 10, reach: 106, knock: 130, gap: [0.70, 1.15],
      combo: 2, comboGap: 0.30, superArmor: false,
      tip: '빠른 2연타 — 두 번째도 막아라', tint: 'rgba(150,220,150,0.10)'
    },
    {
      name: '하후돈', kicker: '제4관문', wep: '대도', look: 'xiahoudun', wepKind: 'dao', sprite: 'assets/units/top100/4.webp',
      hp: 190, h: 164, speed: 58, windup: 0.50, recover: 0.62,
      dmg: 15, reach: 96, knock: 210, gap: [0.85, 1.30],
      charge: true, chargeSpeed: 430, superArmor: true,
      tip: '돌진 카운터 — 회피로 흘려라', tint: 'rgba(120,170,255,0.12)'
    },
    {
      name: '여포', kicker: '제5관문 · 보스', wep: '방천화극', look: 'lvbu', wepKind: 'halberd', sprite: 'assets/units/top100/51.webp',
      hp: 260, h: 174, speed: 78, windup: 0.38, recover: 0.34,
      dmg: 12, reach: 118, knock: 170, gap: [0.50, 0.90],
      combo: 3, comboGap: 0.26, rage: true, superArmor: true,
      tip: '초고속 난타 · 분노의 필살기', tint: 'rgba(220,60,50,0.14)'
    }
  ];

  /* ─────────────────────────── DOM · 캔버스 ─────────────────────────── */
  var stageEl = $('stage'), cv = $('cv'), ctx = cv.getContext('2d');
  var hud = $('hud'), pad = $('pad'), comboEl = $('combo');
  var bannerEl = $('banner'), toastEl = $('toast');
  var scrSel = $('screenSelect'), scrRes = $('screenResult');
  var pHp = $('pHp'), pHpTxt = $('pHpTxt'), pSp = $('pSp');
  var eHp = $('eHp'), eHpTxt = $('eHpTxt');
  var pName = $('pName'), pWep = $('pWep'), eName = $('eName'), eWep = $('eWep');
  var stageChip = $('stageChip');
  var dodgeCdEl = $('dodgeCd'), spFillEl = $('spFill'), spBtn = $('btnSp');
  var DPR = 1;

  function fit() {
    var s = Math.min(window.innerWidth / W, window.innerHeight / H);
    stageEl.style.transform = 'translate(-50%,-50%) scale(' + s + ')';
    DPR = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * DPR);
    cv.height = Math.round(H * DPR);
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', function () { setTimeout(fit, 120); });

  /* ─────────────────────────── 게임 상태 ─────────────────────────── */
  var G = {
    mode: 'select',          // select | intro | fight | special | result
    t: 0,
    stageIdx: 0,
    weaponIdx: 0,
    player: null,
    enemy: null,
    parts: [], projs: [], popups: [], ghosts: [],
    hitstop: 0, flash: 0, white: 0,
    introT: 0, endT: -1, endWin: false, resultShown: false,
    sp: { t: 0, dur: 2.35, hit: false, next: 0 },
    combo: 0, comboT: 0,
    toastT: 0,
    bgOk: false,
    paused: false          // 검수용 정지(?debug=1에서만 사용)
  };

  var cam = { zoom: 1, tx: 1, sx: 0, sy: 0, shake: 0 };

  function addShake(n) { cam.shake = Math.min(22, cam.shake + n); }

  /* ─────────────────────────── 입력 ─────────────────────────── */
  var IN = { left: false, right: false, atkHold: 0 };

  function bindHold(el, on, off) {
    var active = false;
    function down(ev) {
      ev.preventDefault();
      active = true;
      el.classList.add('down');
      try { if (el.setPointerCapture && ev.pointerId != null) el.setPointerCapture(ev.pointerId); } catch (e) { }
      on();
    }
    function up(ev) {
      if (!active) return;
      active = false;
      el.classList.remove('down');
      off();
    }
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  function bindTap(el, fn) {
    el.addEventListener('pointerdown', function (ev) { ev.preventDefault(); fn(); });
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  function bindPad() {
    bindHold($('btnLeft'), function () { IN.left = true; }, function () { IN.left = false; });
    bindHold($('btnRight'), function () { IN.right = true; }, function () { IN.right = false; });
    bindTap($('btnDodge'), function () { playerDodge(); });
    bindTap($('btnParry'), function () { playerParry(); });
    bindTap($('btnSp'), function () { startSpecial(); });
    var atk = $('btnAtk');
    var held = 0, timer = null;
    atk.addEventListener('pointerdown', function (ev) {
      ev.preventDefault(); atk.classList.add('down');
      playerAttack();
      held = performance.now();
      if (timer) clearInterval(timer);
      timer = setInterval(function () {
        if (performance.now() - held > 420) playerAttack();
      }, 260);
    });
    function stop() { atk.classList.remove('down'); if (timer) { clearInterval(timer); timer = null; } }
    atk.addEventListener('pointerup', stop);
    atk.addEventListener('pointercancel', stop);
    atk.addEventListener('lostpointercapture', stop);
    atk.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  var KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    Space: 'dodge', KeyJ: 'atk', KeyZ: 'atk', KeyK: 'parry', KeyX: 'parry',
    KeyL: 'sp', KeyC: 'sp'
  };

  function onKey(ev, down) {
    var act = KEYMAP[ev.code];
    if (!act) {
      if (ev.code === 'KeyM' && down) toggleMute();
      return;
    }
    if (ev.repeat && down) { ev.preventDefault(); return; }
    ev.preventDefault();
    SFX.unlock();
    if (act === 'left') IN.left = down;
    else if (act === 'right') IN.right = down;
    else if (down) {
      if (act === 'dodge') playerDodge();
      else if (act === 'atk') playerAttack();
      else if (act === 'parry') playerParry();
      else if (act === 'sp') startSpecial();
    }
  }
  window.addEventListener('keydown', function (e) { onKey(e, true); });
  window.addEventListener('keyup', function (e) { onKey(e, false); });

  document.addEventListener('pointerdown', function () { SFX.unlock(); }, { passive: true });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  document.addEventListener('touchmove', function (e) { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });

  function toggleMute() {
    var m = SFX.toggle();
    $('muteBtn').textContent = m ? '🔇' : '🔊';
    SFX.ui();
  }

  /* ─────────────────────────── 화면 · HUD 유틸 ─────────────────────────── */
  function toast(txt, ms) {
    toastEl.textContent = txt;
    toastEl.classList.add('on');
    G.toastT = (ms || 900) / 1000;
  }
  function showBanner(st) {
    $('bnKicker').textContent = st.kicker;
    $('bnName').textContent = st.name;
    $('bnTip').textContent = st.tip;
    bannerEl.classList.add('on');
  }
  function hideBanner() { bannerEl.classList.remove('on'); }

  function updateHud() {
    var p = G.player, e = G.enemy;
    if (!p || !e) return;
    var php = clamp(p.hp / p.maxHp, 0, 1), ehp = clamp(e.hp / e.maxHp, 0, 1);
    pHp.style.width = (php * 100) + '%';
    eHp.style.width = (ehp * 100) + '%';
    pHp.classList.toggle('low', php < 0.3);
    eHp.classList.toggle('low', ehp < 0.3);
    pHpTxt.textContent = Math.max(0, Math.round(p.hp));
    eHpTxt.textContent = Math.max(0, Math.round(e.hp));
    pSp.style.width = clamp(p.sp, 0, 100) + '%';
    spFillEl.style.height = clamp(p.sp, 0, 100) + '%';
    var w = p.weapon;
    spBtn.classList.toggle('ready', p.sp >= 100 && (G.mode === 'fight'));
    dodgeCdEl.style.transform = 'scaleY(' + clamp(p.dodgeCd / w.dodgeCd, 0, 1) + ')';
    comboEl.classList.toggle('on', G.combo > 1 && G.comboT > 0);
    if (G.combo > 1) comboEl.querySelector('b').textContent = G.combo;
  }

  function showSelect() {
    G.mode = 'select';
    scrSel.classList.add('show');
    scrRes.classList.remove('show');
    hud.classList.remove('on');
    pad.classList.remove('on');
    hideBanner();
    refreshSelect();
  }
  function hideSelect() { scrSel.classList.remove('show'); }

  function refreshSelect() {
    var list = $('selList');
    var cards = list.querySelectorAll('.wcard');
    for (var i = 0; i < cards.length; i++) {
      cards[i].classList.toggle('picked', i === G.weaponIdx);
    }
    var prog = $('selProg');
    prog.innerHTML = '';
    for (var k = 0; k < 5; k++) {
      var d = document.createElement('i');
      if (k < G.stageIdx) d.className = 'done';
      prog.appendChild(d);
    }
    var sp = document.createElement('span');
    sp.textContent = '도장깨기 ' + (G.stageIdx + 1) + '관문부터';
    prog.appendChild(sp);
    var next = STAGES[G.stageIdx];
    $('btnStart').innerHTML = '출진! <span>⚔️</span>';
    $('selHint').textContent = '다음 상대: ' + next.kicker + ' ' + next.name + ' — ' + next.tip;
  }

  function buildSelect() {
    var list = $('selList');
    list.innerHTML = '';
    WEAPONS.forEach(function (w, i) {
      var b = document.createElement('button');
      b.className = 'wcard';
      b.type = 'button';
      b.innerHTML =
        (window.DUEL_RIG
          ? '<canvas class="wc-img" width="68" height="68"></canvas>'
          : '<img class="wc-img" alt="' + w.char + '" src="' + w.sprite + '">') +
        '<div class="wc-main">' +
        '<div class="wc-top"><b>' + w.char + '</b><span>' + w.label + '</span></div>' +
        '<div class="wc-w">' + w.wname + '</div>' +
        '<div class="wc-tag">' + w.tag + '</div>' +
        '</div>' +
        '<div class="wc-pick">선택</div>';
      if (window.DUEL_RIG) {
        try { window.DUEL_RIG.drawPortrait(b.querySelector('.wc-img'), w.look, w.key, 68); } catch (e) { }
      }
      b.addEventListener('pointerdown', function (ev) {
        ev.preventDefault();
        SFX.unlock();
        SFX.ui();
        G.weaponIdx = i;
        refreshSelect();
      });
      list.appendChild(b);
    });
  }

  /* ─────────────────────────── 전투 개시 ─────────────────────────── */
  function makePlayer(wi) {
    var w = WEAPONS[wi];
    return {
      side: 1, name: w.char, weapon: w, src: w.sprite, img: IMG[w.sprite] || null,
      lookKey: w.look, weaponKind: w.key,
      x: 96, facing: 1, hp: 100, maxHp: 100, sp: 0,
      h: 168, state: 'idle', st: 0, atkIdx: 0, hitDone: false, comboQueued: false,
      invuln: 0, dodgeCd: 0, dodgeDir: 1, knock: 0, parryWin: w.parryWin,
      flash: 0, tilt: 0, walkT: 0, deadT: 0, swingFade: 0
    };
  }
  function makeEnemy(idx) {
    var c = STAGES[idx];
    return {
      side: -1, name: c.name, cfg: c, src: c.sprite, img: IMG[c.sprite] || null,
      lookKey: c.look, weaponKind: c.wepKind,
      x: 296, facing: -1, hp: c.hp, maxHp: c.hp, h: Math.round(c.h * 1.12),
      state: 'idle', st: 0, hits: [], atkEnd: 0, aiTimer: 0.7,
      flash: 0, telegraph: 0, comic: 0, knock: 0, deadT: 0,
      enraged: false, wall: 0, tilt: 0, walkT: 0, attackCount: 0,
      swingFade: 0, lastUnblock: false,
      /* v5 — 연속 피격 카운트(히트 스턴 무한 루프 방지용 반격 보정) */
      hitCombo: 0, hitTakeT: 0, revenge: false, armorWindup: false
    };
  }

  function startStage(idx) {
    G.stageIdx = idx;
    G.player = makePlayer(G.weaponIdx);
    G.enemy = makeEnemy(idx);
    G.parts = []; G.projs = []; G.popups = []; G.ghosts = [];
    G.hitstop = 0; G.flash = 0; G.white = 0;
    G.endT = -1; G.endWin = false; G.resultShown = false;
    G.combo = 0; G.comboT = 0; G.introT = 0;
    G.mode = 'intro';
    G.player.x = -80;
    G.enemy.x = 470;
    hideSelect(); scrRes.classList.remove('show');
    hud.classList.add('on');
    pad.classList.remove('on');
    var p = G.player, e = G.enemy, st = STAGES[idx];
    pName.textContent = p.name;
    pWep.textContent = p.weapon.wname;
    eName.textContent = e.name;
    eWep.textContent = st.wep || '';
    stageChip.textContent = (idx + 1) + ' / 5 관문';
    showBanner(st);
    updateHud();
    loadImg(p.src).then(function () { if (G.player) G.player.img = IMG[p.src]; });
    loadImg(e.src).then(function () { if (G.enemy) G.enemy.img = IMG[e.src]; });
  }

  function updateIntro(dt) {
    G.introT += dt;
    var p = G.player, e = G.enemy;
    var t1 = clamp(G.introT / 0.9, 0, 1);
    p.x = lerp(-90, 96, easeOut(t1));
    e.x = lerp(480, 296, easeOut(clamp((G.introT - 0.15) / 0.9, 0, 1)));
    p.tilt = Math.sin(G.introT * 18) * 0.02 * (1 - t1);
    if (G.introT > 1.15 && G.introT < 1.3 && !G._clash) {
      G._clash = true;
      SFX.gong();
      addShake(6);
      G.flash = 0.4;
      toast('싸움!', 850);
    }
    if (G.introT > 1.85) {
      G.mode = 'fight';
      hideBanner();
      pad.classList.add('on');
      G._clash = false;
    }
  }

  function endBattle(win) {
    if (G.endT >= 0) return;
    G.endT = 1.15;
    G.endWin = win;
  }

  function showResult(win) {
    if (G.resultShown) return;
    G.resultShown = true;
    G.mode = 'result';
    stageEl.classList.remove('cine');
    pad.classList.remove('on');
    hud.classList.remove('on');
    var st = STAGES[G.stageIdx];
    var stamp = $('resStamp'), title = $('resTitle'), desc = $('resDesc');
    var bNext = $('btnNext'), bRetry = $('btnRetry'), bChange = $('btnChange');
    if (win) {
      stamp.textContent = '勝'; stamp.classList.remove('lose');
      if (G.stageIdx >= STAGES.length - 1) {
        title.textContent = '천하무적!';
        desc.textContent = '도장깨기 5관문 전부 돌파! 여포마저 쓰러졌다.';
        bNext.style.display = 'block'; bNext.textContent = '처음부터 다시 ▶';
        bRetry.style.display = 'none';
      } else {
        title.textContent = '승리!';
        var nx = STAGES[G.stageIdx + 1];
        desc.textContent = st.name + ' 격파! 다음은 ' + nx.kicker + ' · ' + nx.name;
        bNext.style.display = 'block'; bNext.textContent = '다음 관문 도전 ▶';
        bRetry.style.display = 'none';
      }
    } else {
      stamp.textContent = '敗'; stamp.classList.add('lose');
      title.textContent = '패배…';
      desc.textContent = st.name + '에게 쓰러졌다. 다시 도전하자!';
      bNext.style.display = 'none';
      bRetry.style.display = 'block';
    }
    bChange.style.display = 'block';
    scrRes.classList.add('show');
    SFX.gong();
  }

  /* ─────────────────────────── 플레이어 조작 ─────────────────────────── */
  function playerAttack() {
    var p = G.player;
    if (!p || G.mode !== 'fight') return;
    if (p.state === 'attack') {
      if (p.st > p.weapon.act[p.atkIdx - 1] * 0.55 && p.atkIdx < 3) p.comboQueued = true;
      return;
    }
    if (p.state === 'dodge' || p.state === 'hit' || p.state === 'dead') return;
    startPlayerAtk(1);
  }

  function startPlayerAtk(i) {
    var p = G.player;
    p.state = 'attack';
    p.st = 0; p.atkIdx = i; p.hitDone = false; p.comboQueued = false;
    p.swingFade = 0;
    SFX.swing(p.weapon.key);
    // 살짝 파고들기
    p.x += p.facing * (i === 3 ? 16 : 9);
  }

  function playerStrike(i) {
    var p = G.player, e = G.enemy, w = p.weapon;
    if (w.ranged) { spawnProj(i); return; }
    /* v5 — resolveOverlap 이 두 장수를 104px 보다 가까이 못 붙게 막는다.
       그런데 창(1.20)·검(1.06)은 사거리가 104px 미만이라 코앞에서 휘두르면 **항상 허공**을 쳤다.
       최소 간격(104) + 2px 바닥을 깔아 모든 무기가 붙어서도 맞게 한다. */
    var reach = Math.max(78 * w.reach + (i === 3 ? 30 : 10), 106);
    var d = Math.abs(e.x - p.x);
    var front = (e.x - p.x) * p.facing > -24;
    if (e.state !== 'dead' && front && d <= reach) applyEnemyHit(w.dmg[i - 1], i);
  }

  function spawnProj(i) {
    var p = G.player, w = p.weapon;
    var y = GY - p.h * 0.56;
    if (w.ranged === 'wind') {
      G.projs.push({
        kind: 'wind', x: p.x + p.facing * 42, y: y, vx: p.facing * 520, w: 54, h: 34,
        dmg: w.dmg[i - 1], i: i, life: 1.6, color: w.color, t: 0
      });
    } else {
      G.projs.push({
        kind: 'arrow', x: p.x + p.facing * 40, y: y, vx: p.facing * 760, w: 46, h: 10,
        dmg: w.dmg[i - 1], i: i, life: 1.3, color: w.color, t: 0
      });
    }
    SFX.swing(w.key);
  }

  function playerDodge() {
    var p = G.player;
    if (!p || G.mode !== 'fight') return;
    if (p.dodgeCd > 0 || p.state === 'dead' || p.state === 'hit') return;
    var dir = IN.left && !IN.right ? -1 : (IN.right && !IN.left ? 1 : p.facing);
    p.state = 'dodge'; p.st = 0; p.dodgeDir = dir; p.facing = dir;
    p.dodgeCd = p.weapon.dodgeCd;
    p.invuln = 0.36;
    SFX.dodge();
    addGhost(p);
  }

  function playerParry() {
    var p = G.player;
    if (!p || G.mode !== 'fight') return;
    if (p.state === 'dead' || p.state === 'hit' || p.state === 'dodge') return;
    if (p.state === 'parry' && p.st < p.parryWin) return;
    p.state = 'parry'; p.st = 0;
    p.comboQueued = false;
    $('btnParry').classList.add('flash');
    setTimeout(function () { $('btnParry').classList.remove('flash'); }, 200);
    SFX.ui();
  }

  function startSpecial() {
    var p = G.player;
    if (!p || G.mode !== 'fight' || p.sp < 100) return;
    p.sp = 0;
    p.state = 'idle';
    G.sp = { t: 0, dur: 2.4, hit: false, next: 0.55 };
    G.mode = 'special';
    stageEl.classList.add('cine');
    SFX.spstart();
    addShake(4);
    vibrate(20);
  }

  /* ─────────────────────────── 플레이어 업데이트 ─────────────────────────── */
  function updatePlayer(dt) {
    var p = G.player;
    if (!p) return;
    p.flash = Math.max(0, p.flash - dt);
    p.invuln = Math.max(0, p.invuln - dt);
    p.dodgeCd = Math.max(0, p.dodgeCd - dt);
    p.swingFade = Math.max(0, p.swingFade - dt);
    if (!p.img && IMG[p.src]) p.img = IMG[p.src];

    if (p.state === 'dead') {
      p.deadT += dt;
      p.tilt = lerp(p.tilt, 1.35, 1 - Math.pow(0.001, dt));
      p.x += p.knock * dt;
      p.knock *= Math.pow(0.02, dt);
      p.x = clamp(p.x, ARENA_L, ARENA_R);
      return;
    }

    if (p.state === 'attack') {
      var w = p.weapon, i = p.atkIdx, dur = w.dur[i - 1];
      p.st += dt;
      if (!p.hitDone && p.st >= w.act[i - 1]) { p.hitDone = true; playerStrike(i); }
      if (p.st < 0.14) p.x += p.facing * (i === 3 ? 130 : 95) * dt;
      if (p.st >= dur) {
        if (p.comboQueued && i < 3) startPlayerAtk(i + 1);
        else { p.state = 'idle'; p.atkIdx = 0; }
      }
    } else if (p.state === 'dodge') {
      p.st += dt;
      var sp = p.st < 0.22 ? 360 : 150;
      p.x += p.dodgeDir * sp * dt;
      if (p.st < 0.3 && Math.floor(p.st * 60) % 4 === 0) addGhost(p);
      if (p.st >= 0.36) p.state = 'idle';
    } else if (p.state === 'parry') {
      p.st += dt;
      if (p.st >= p.parryWin + 0.20) p.state = 'idle';
    } else if (p.state === 'hit') {
      p.st += dt;
      p.x += p.knock * dt;
      p.knock *= Math.pow(0.015, dt);
      p.tilt = lerp(p.tilt, 0, 1 - Math.pow(0.02, dt));
      if (p.st >= 0.30) { p.state = 'idle'; p.tilt = 0; }
    } else {
      var mv = 0;
      if (IN.left) mv -= 1;
      if (IN.right) mv += 1;
      if (mv !== 0) {
        p.x += mv * p.weapon.speed * dt;
        p.facing = mv;
        p.state = 'walk';
        p.walkT += dt;
      } else {
        p.state = 'idle';
        p.walkT = 0;
        p.tilt = lerp(p.tilt, 0, 1 - Math.pow(0.02, dt));
      }
    }
    p.x = clamp(p.x, ARENA_L, ARENA_R);
  }

  /* ─────────────────────────── 적 AI ─────────────────────────── */
  function beginEnemyAttack() {
    var e = G.enemy, c = e.cfg, p = G.player;
    /* v5 — 2연속 피격 직후의 '반격'은 예비동작 동안 밀리지 않는다(applyEnemyHit 참고).
       예고(ping·섬광)는 그대로 나가므로 플레이어는 패링으로 받아칠 수 있다. */
    e.armorWindup = !!e.revenge;
    if (e.revenge) {
      e.revenge = false;
      popup(e.x, GY - e.h - 26, '반격!', '#ffb070', 16);
    }
    var n = c.combo ? c.combo : 1;
    if (e.enraged) n += 1;
    e.hits = [];
    var t = c.windup;
    for (var k = 0; k < n; k++) {
      var big = (n > 1 && k === n - 1);
      e.hits.push({ t: t, fired: false, tele: false, big: big, unblockable: false });
      t += (c.comboGap || 0.3);
    }
    // 여포 분노 — 마지막 타격은 막을 수 없다(회피만 가능)
    if (c.rage && e.enraged && Math.random() < 0.55) {
      e.hits[e.hits.length - 1].unblockable = true;
      e.lastUnblock = true;
    } else e.lastUnblock = false;
    var last = e.hits[e.hits.length - 1].t;
    e.atkEnd = last + c.recover;
    e.state = 'attack'; e.st = 0;
    e.attackCount++;
  }

  function updateEnemy(dt) {
    var e = G.enemy, p = G.player;
    if (!e || !p) return;
    e.flash = Math.max(0, e.flash - dt);
    e.telegraph = Math.max(0, e.telegraph - dt);
    e.comic = Math.max(0, e.comic - dt);
    e.swingFade = Math.max(0, e.swingFade - dt);
    e.wall = Math.max(0, e.wall - dt);
    if (!e.img && IMG[e.src]) e.img = IMG[e.src];

    if (e.state === 'dead') {
      e.deadT += dt;
      e.x += e.knock * dt;
      e.knock *= Math.pow(0.02, dt);
      e.tilt = lerp(e.tilt, -1.40, 1 - Math.pow(0.004, dt));
      e.x = clamp(e.x, ARENA_L - 10, ARENA_R + 10);
      return;
    }
    if (e.state === 'stun') {
      e.st += dt;
      e.tilt = Math.sin(e.st * 9) * 0.06;
      if (e.st >= 1.5) { e.state = 'idle'; e.aiTimer = 0.28; e.tilt = 0; }
      return;
    }
    if (e.state === 'hit') {
      e.st += dt;
      e.x += e.knock * dt;
      e.knock *= Math.pow(0.015, dt);
      e.x = clamp(e.x, ARENA_L, ARENA_R);
      e.tilt = lerp(e.tilt, 0, 1 - Math.pow(0.02, dt));
      if (e.st >= 0.30) {
        e.state = 'idle'; e.tilt = 0;
        /* v5 — 2연속 얻어맞고 경직이 풀렸다면 대기 없이 바로 반격한다.
           예전에는 0.30 + aiTimer 0.16 뒤에도 사거리 밖 판정으로 계속 뒷걸음만 쳐서
           '히트 스턴 무한 루프'(때리기만 하고 한 대도 못 때림)에 갇혔다. */
        var dd = Math.abs(p.x - e.x);
        if ((e.hitCombo || 0) >= 2 && p.state !== 'dead' && dd <= e.cfg.reach * 1.12) {
          e.hitCombo = 0; e.hitTakeT = 0;
          e.aiTimer = 0; e.revenge = true;
        } else {
          e.aiTimer = 0.16;
        }
      }
      return;
    }
    if (e.state === 'attack') { updateEnemyAttack(dt); return; }

    // idle / approach
    e.hitTakeT = Math.max(0, e.hitTakeT - dt);
    if (e.hitTakeT <= 0) e.hitCombo = 0;
    var dx = p.x - e.x, dist = Math.abs(dx);
    if (Math.abs(dx) > 6) e.facing = dx > 0 ? 1 : -1;
    e.aiTimer -= dt;
    var c = e.cfg, reach = c.reach;
    /* v5 ★적 AI 공격 버그 수정★
       예전 순서는 ①전진 ②후진 ③공격 이었고, 두 판정이 겹치는 구간에서 늘 ①·②가 먼저 걸렸다
       (특히 resolveOverlap 이 최소 간격 104px 를 유지해서 dist 가 항상 reach*0.92=95.7 보다 컸다
        → 적이 영영 '전진'만 하고 공격 분기에 닿지 못함).
       이제 사거리(dist <= reach*1.12) 안에서 쿨이 끝났으면 거리와 무관하게 즉시 공격한다.
       뒷걸음은 '코앞(reach*0.42)까지 붙었는데 아직 쿨이 남았을 때'만. */
    var inReach = dist <= reach * 1.12;
    if (inReach && e.aiTimer <= 0 && p.state !== 'dead') {
      beginEnemyAttack();
    } else if (dist > reach * 0.92) {
      e.x += e.facing * c.speed * (e.enraged ? 1.25 : 1) * dt;
      e.state = 'walk';
    } else if (dist < reach * 0.42) {
      e.x -= e.facing * c.speed * 0.45 * dt;
      e.state = 'walk';
    } else {
      e.state = 'idle';
    }
    e.x = clamp(e.x, ARENA_L, ARENA_R);

    // 분노 조건
    if (c.rage && !e.enraged && e.hp < e.maxHp * 0.45) {
      e.enraged = true;
      e.comic = 0.9;
      popup(e.x, GY - 200, '분노!', '#ff5a3c', 24);
      addShake(10);
      G.flash = 0.35;
      SFX.gong();
    }
  }

  function updateEnemyAttack(dt) {
    var e = G.enemy, c = e.cfg, p = G.player;
    e.st += dt;
    /* v5 — 사거리 끝(1.12reach)에서 시작한 공격이 허공을 치지 않게 예비동작 동안 반 걸음 파고든다.
       돌진형(charge)은 기존 돌진 로직이 있으므로 건드리지 않는다. */
    if (!c.charge && e.st <= c.windup) {
      var dd = Math.abs(p.x - e.x);
      if (p.state !== 'dead' && dd > c.reach * 0.86) {
        e.x += e.facing * Math.min(c.speed, 96) * 0.8 * dt;
        e.x = clamp(e.x, ARENA_L, ARENA_R);
      }
    }
    for (var i = 0; i < e.hits.length; i++) {
      var h = e.hits[i];
      if (!h.tele && e.st >= h.t - 0.15) {
        h.tele = true;
        if (p.state !== 'dead') { e.telegraph = 0.15; SFX.ping(); }
      }
      if (!h.fired && e.st >= h.t) { h.fired = true; enemyStrike(h); }
    }
    if (c.charge && e.st > c.windup - 0.06 && e.st < c.windup + 0.22) {
      /* v5 — 돌진이 플레이어를 그냥 통과해 버리면 정작 타격은 '뒤통수'가 되어 허공을 친다.
         사거리의 0.62배보다 멀 때만 달려들어, 붙으면 그 자리에서 친다. */
      if (Math.abs(p.x - e.x) > c.reach * 0.62) e.x += e.facing * c.chargeSpeed * dt;
    }
    e.x = clamp(e.x, ARENA_L, ARENA_R);
    if (e.st >= e.atkEnd) {
      e.state = 'idle';
      e.aiTimer = rnd(c.gap[0], c.gap[1]);
      e.hits = [];
      e.armorWindup = false;
    }
  }

  function enemyStrike(h) {
    var e = G.enemy, p = G.player, c = e.cfg;
    if (!p || p.state === 'dead') return;
    e.swingFade = 0.30;
    SFX.swing();
    // 돌진 벽 충돌 먼지
    if (c.charge && (e.x <= ARENA_L + 2 || e.x >= ARENA_R - 2)) {
      spawnDust(e.x, GY - 10, 8);
      addShake(5);
    }
    var dist = Math.abs(p.x - e.x);
    var front = (p.x - e.x) * e.facing > -16;
    /* v5 — 하후돈(reach 96)처럼 최소 간격 104px 보다 사거리가 짧은 적은
       붙어 있어도 타격 판정이 나지 않았다(돌진이 끝나도 허공). 같은 바닥을 깔아 준다. */
    var reach = Math.max(c.reach, 106) * (h.big ? 1.14 : 1);
    if (!front || dist > reach) { return; }

    if (p.invuln > 0 || p.state === 'dodge') {
      popup(p.x, GY - 168, '회피!', '#9fe9ff', 15);
      return;
    }
    var dmg = Math.round(c.dmg * (h.big ? 1.35 : 1));
    if (h.unblockable) {
      if (p.state === 'parry') popup(p.x, GY - 190, '못 막는다!', '#ff6a4a', 14);
      damagePlayer(dmg, false);
      return;
    }
    if (p.state === 'parry' && p.st <= p.parryWin) { parrySuccess(); return; }
    if (p.state === 'parry') {
      damagePlayer(Math.round(dmg * 0.35), true);
      popup(p.x, GY - 186, '막음!', '#cfe0ff', 14);
      return;
    }
    damagePlayer(dmg, false);
  }

  /* ─────────────────────────── 전투 판정 ─────────────────────────── */
  function applyEnemyHit(base, i, opt) {
    var e = G.enemy, p = G.player;
    if (!e || e.state === 'dead' || e.hp <= 0) return;
    var dmg = base;
    var counter = (e.state === 'stun');
    if (counter) dmg = Math.round(dmg * 1.45);
    var fin = (i === 3);
    e.hp = Math.max(0, e.hp - dmg);
    e.flash = 0.13;
    G.hitstop = Math.max(G.hitstop, fin ? 0.09 : 0.045);
    cam.tx = fin ? 1.22 : 1.10;
    addShake(fin ? 9 : 4);
    p.sp = Math.min(100, p.sp + (fin ? 14 : 8));
    G.combo++; G.comboT = 1.5;
    var hy = GY - e.h * 0.48;
    spawnHitFx(e.x + p.facing * -10, hy, fin ? 22 : 12, p.weapon.color);
    popup(e.x + rnd(-8, 8), hy - 26, String(dmg), counter ? '#9dff9d' : '#ffe28a', fin ? 24 : 18);
    if (counter) popup(e.x, hy - 58, '카운터!', '#9dff9d', 15);
    // 넉백
    if (opt && opt.proj) e.x += p.facing * 10;
    else e.x += p.facing * (fin ? 44 : 14);
    var pushedOut = (e.x < ARENA_L || e.x > ARENA_R);
    e.x = clamp(e.x, ARENA_L, ARENA_R);
    if (pushedOut && fin) {
      e.wall = 0.5;
      spawnDust(e.x + (p.facing * 18), GY - 40, 16);
      popup(e.x, GY - 210, '쾅!', '#ffd36b', 22);
      addShake(12);
      e.comic = 0.9;
    }
    if (fin) e.comic = Math.max(e.comic, 0.8);

    // 경직(슈퍼아머 고려)
    if (!e.cfg.superArmor || fin || counter) {
      /* v5 — 2연속 피격 뒤 반격의 예비동작은 밀리지 않는다(공격이 끊겨 무한 루프에 갇히던 것 방지). */
      var windupArmor = e.armorWindup && e.state === 'attack' && e.st <= e.cfg.windup;
      if (windupArmor) {
        e.comic = Math.max(e.comic, 0.5);
      } else {
        e.state = 'hit'; e.st = 0; e.knock = p.facing * (fin ? 200 : 90);
        e.hits = [];
        /* 연속 피격 카운트 — 2.2초 안에 또 맞으면 누적 */
        e.hitCombo = (e.hitTakeT > 0 ? (e.hitCombo || 0) + 1 : 1);
        e.hitTakeT = 2.2;
      }
    } else if (e.state === 'stun') {
      e.st = Math.min(e.st, 0.2);
    }
    SFX.hit(fin ? 1.15 : 0.7);
    vibrate(fin ? 28 : 12);
    if (e.hp <= 0) killEnemy();
    updateHud();
  }

  function parrySuccess() {
    var p = G.player, e = G.enemy;
    G.hitstop = Math.max(G.hitstop, 0.15);
    cam.tx = 1.30; addShake(15); G.white = 0.22;
    p.sp = Math.min(100, p.sp + 26);
    p.state = 'parry'; p.st = 0;
    e.state = 'stun'; e.st = 0; e.hits = []; e.comic = 1.1;
    e.tilt = 0;
    spawnSparks(e.x, GY - e.h * 0.55, 30);
    popup(e.x, GY - 200, '패링!', '#fff6c8', 28);
    SFX.parry();
    vibrate(45);
    updateHud();
  }

  function damagePlayer(dmg, guarded) {
    var p = G.player, e = G.enemy;
    if (!p || p.state === 'dead') return;
    p.hp = Math.max(0, p.hp - dmg);
    p.flash = 0.18;
    p.state = 'hit'; p.st = 0;
    p.knock = e.facing * (guarded ? 120 : 300);
    p.invuln = 0.12;
    p.tilt = 0;
    G.combo = 0; G.comboT = 0;
    G.hitstop = Math.max(G.hitstop, guarded ? 0.03 : 0.07);
    cam.tx = guarded ? 1.05 : 1.15;
    addShake(guarded ? 5 : 11);
    popup(p.x, GY - 158, '-' + dmg, guarded ? '#b9cdf0' : '#ff7b6b', 22);
    spawnHitFx(p.x, GY - p.h * 0.52, guarded ? 7 : 14, guarded ? '#9fc0ff' : '#ff8a6a');
    SFX.hit(1);
    vibrate(guarded ? 15 : 32);
    if (p.hp <= 0) {
      p.state = 'dead'; p.deadT = 0; p.knock = e.facing * 220;
      G.hitstop = 0.12; cam.tx = 1.2; addShake(14);
      endBattle(false);
    }
    updateHud();
  }

  function killEnemy() {
    var e = G.enemy, p = G.player;
    e.state = 'dead'; e.deadT = 0;
    e.knock = p.facing * 260;
    e.tilt = 0; e.comic = 1.2;
    G.hitstop = 0.16; cam.tx = 1.3; addShake(18); G.white = 0.35;
    spawnSparks(e.x, GY - e.h * 0.5, 40);
    spawnDust(e.x, GY - 8, 14);
    SFX.gong();
    vibrate([20, 40, 60]);
    endBattle(true);
  }

  /* ─────────────────────────── 투사체 ─────────────────────────── */
  function updateProjs(dt) {
    var e = G.enemy;
    for (var i = G.projs.length - 1; i >= 0; i--) {
      var pr = G.projs[i];
      pr.x += pr.vx * dt;
      pr.t += dt;
      pr.life -= dt;
      var hit = false;
      if (e && e.state !== 'dead') {
        if (Math.abs(pr.x - e.x) < 40 && pr.x > ARENA_L - 20 && pr.x < ARENA_R + 20) hit = true;
      }
      if (hit) {
        applyEnemyHit(pr.dmg, pr.i, { proj: true });
        spawnHitFx(pr.x, pr.y, 10, pr.color);
        G.projs.splice(i, 1);
        continue;
      }
      if (pr.life <= 0 || pr.x < -40 || pr.x > W + 40) G.projs.splice(i, 1);
    }
  }

  /* ─────────────────────────── 이펙트 ─────────────────────────── */
  function popup(x, y, text, color, size) {
    G.popups.push({ x: x, y: y, txt: text, c: color, s: size || 18, life: 0.85, max: 0.85, vy: -62 });
    if (G.popups.length > 26) G.popups.shift();
  }

  function spawnHitFx(x, y, n, color) {
    for (var i = 0; i < n; i++) {
      var a = rnd(-Math.PI, Math.PI), sp = rnd(70, 430);
      G.parts.push({
        x: x + rnd(-8, 8), y: y + rnd(-14, 14),
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
        life: rnd(0.22, 0.55), max: 0.55, r: rnd(1.4, 4.4),
        c: i % 3 === 0 ? '#fff4cf' : color, g: 780, kind: 'spark'
      });
    }
    G.parts.push({ x: x, y: y, r: 6, life: 0.22, max: 0.22, kind: 'ring', c: 'rgba(255,243,196,0.75)' });
  }

  function spawnSparks(x, y, n) {
    for (var i = 0; i < n; i++) {
      var a = rnd(-Math.PI, Math.PI), sp = rnd(160, 620);
      G.parts.push({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 90,
        life: rnd(0.3, 0.75), max: 0.75, r: rnd(1.6, 4.6),
        c: ['#ffe066', '#fff6cf', '#ffb02e'][i % 3], g: 620, kind: 'spark'
      });
    }
    G.parts.push({ x: x, y: y, r: 8, life: 0.3, max: 0.3, kind: 'ring', c: 'rgba(255,233,160,0.8)' });
  }

  function spawnDust(x, y, n) {
    for (var i = 0; i < n; i++) {
      var a = rnd(-Math.PI * 0.85, -Math.PI * 0.15), sp = rnd(40, 190);
      G.parts.push({
        x: x + rnd(-12, 12), y: y + rnd(-4, 6),
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: rnd(0.5, 1.1), max: 1.1, r: rnd(4, 11),
        c: 'rgba(214,186,132,0.55)', g: 30, kind: 'dust'
      });
    }
  }

  function addGhost(p) {
    G.ghosts.push({
      x: p.x, y: GY, h: p.h, facing: p.facing, tilt: p.tilt, life: 0.26, max: 0.26,
      img: p.img, c: p.weapon ? p.weapon.color : '#ffffff', t: G.t,
      f: {
        x: p.x, y: GY, h: p.h, facing: p.facing, tilt: p.tilt, lookKey: p.lookKey,
        weaponKind: p.weaponKind, state: p.state, st: p.st, walkT: p.walkT,
        atkIdx: p.atkIdx, deadT: p.deadT, side: p.side, weapon: p.weapon
      }
    });
    if (G.ghosts.length > 14) G.ghosts.shift();
  }

  function updateEffects(dt) {
    var i;
    for (i = G.parts.length - 1; i >= 0; i--) {
      var q = G.parts[i];
      q.life -= dt;
      if (q.kind === 'spark') {
        q.x += q.vx * dt; q.y += q.vy * dt;
        q.vy += q.g * dt;
        q.vx *= Math.pow(0.1, dt);
      } else if (q.kind === 'dust') {
        q.x += q.vx * dt; q.y += q.vy * dt;
        q.vx *= Math.pow(0.25, dt);
        q.vy += q.g * dt;
        q.r += dt * 14;
      } else if (q.kind === 'ring') {
        q.r += dt * 165;
      }
      if (q.life <= 0) G.parts.splice(i, 1);
    }
    for (i = G.popups.length - 1; i >= 0; i--) {
      var pu = G.popups[i];
      pu.life -= dt;
      pu.y += pu.vy * dt;
      pu.vy *= Math.pow(0.06, dt);
      if (pu.life <= 0) G.popups.splice(i, 1);
    }
    for (i = G.ghosts.length - 1; i >= 0; i--) {
      G.ghosts[i].life -= dt;
      if (G.ghosts[i].life <= 0) G.ghosts.splice(i, 1);
    }
    if (G.comboT > 0) {
      G.comboT -= dt;
      if (G.comboT <= 0) G.combo = 0;
    }
    if (G.toastT > 0) {
      G.toastT -= dt;
      if (G.toastT <= 0) toastEl.classList.remove('on');
    }
    if (G.flash > 0) G.flash = Math.max(0, G.flash - dt * 3.2);
    if (G.white > 0) G.white = Math.max(0, G.white - dt * 2.6);
    if (G.endT >= 0) {
      G.endT -= dt;
      if (G.endT <= 0) { G.endT = -1; showResult(G.endWin); }
    }
  }

  function updateCam(dt) {
    cam.zoom = lerp(cam.zoom, cam.tx, 1 - Math.pow(0.0015, dt));
    cam.tx = 1;
    cam.shake *= Math.pow(0.015, dt);
    if (cam.shake < 0.15) cam.shake = 0;
    cam.sx = (Math.random() * 2 - 1) * cam.shake;
    cam.sy = (Math.random() * 2 - 1) * cam.shake;
  }

  /* ─────────────────────────── 특수기 연출 ─────────────────────────── */
  var SP_SLASHES = [
    { t: 0.55, x1: 40, y1: 300, x2: 350, y2: 470, w: 9 },
    { t: 0.66, x1: 352, y1: 280, x2: 44, y2: 420, w: 7 },
    { t: 0.77, x1: 70, y1: 600, x2: 330, y2: 330, w: 6 },
    { t: 0.88, x1: 30, y1: 430, x2: 360, y2: 400, w: 10 },
    { t: 0.99, x1: 150, y1: 250, x2: 250, y2: 640, w: 6 },
    { t: 1.10, x1: 330, y1: 620, x2: 60, y2: 290, w: 8 }
  ];

  function updateSpecial(dt) {
    var S = G.sp;
    S.t += dt;
    if (S.t >= S.next && S.t < 1.5) {
      SFX.slash();
      addShake(4);
      S.next += 0.11;
    }
    if (!S.hit && S.t >= 1.55) {
      S.hit = true;
      var e = G.enemy, p = G.player;
      if (e && e.state !== 'dead') {
        var dmg = p.weapon.spDmg;
        if (e.state === 'stun') dmg = Math.round(dmg * 1.3);
        G.white = 0.7;
        addShake(18);
        SFX.spHit();
        applyEnemyHit(dmg, 3);
        spawnSparks(e.x, GY - e.h * 0.5, 46);
        popup(e.x, GY - e.h * 0.6, '일섬!', '#fff3c0', 26);
      }
    }
    if (S.t >= S.dur) {
      G.mode = 'fight';
      stageEl.classList.remove('cine');
    }
  }

  /* ─────────────────────────── 렌더 ─────────────────────────── */
  function applyCam() {
    ctx.translate(W / 2 + cam.sx, H * 0.55 + cam.sy);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-W / 2, -H * 0.55);
  }

  function drawBg() {
    var im = IMG['assets/bg_duel.webp'];
    if (im) {
      var s = Math.max(W / im.width, H / im.height);
      var dw = im.width * s, dh = im.height * s;
      ctx.drawImage(im, (W - dw) / 2, (H - dh) / 2 - 18, dw, dh);
    } else {
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#f6e2b0');
      g.addColorStop(0.45, '#e9c98c');
      g.addColorStop(1, '#c99b5c');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
  }

  function drawShadow(f) {
    if (f.state === 'dead' && f.deadT > 0.4) return;
    var r = f.h * 0.30;
    var g = ctx.createRadialGradient(f.x, GY + 4, 2, f.x, GY + 4, r);
    g.addColorStop(0, 'rgba(60,36,10,0.42)');
    g.addColorStop(1, 'rgba(60,36,10,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(f.x, GY + 4, r, r * 0.32, 0, 0, TAU);
    ctx.fill();
  }

  function drawGhost(g) {
    if (window.DUEL_RIG && g.f) {
      var a0 = (g.life / g.max) * 0.40;
      window.DUEL_RIG.draw(ctx, g.f, { x: g.x, gy: g.y, t: g.t, sil: g.c, alpha: a0 });
      return;
    }
    if (!g.img) return;
    var a = (g.life / g.max) * 0.35;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(g.x, g.y);
    ctx.rotate(g.tilt * g.facing);
    ctx.scale(g.facing, 1);
    var s = silhouette(g.img, g.c);
    if (s) {
      var bb = spriteBox(g.img) || { x: 0, y: 0, w: g.img.width, h: g.img.height };
      var sc = g.h / bb.h;
      ctx.drawImage(s, -(bb.x + bb.w / 2) * sc, -(bb.y + bb.h) * sc, g.img.width * sc, g.img.height * sc);
    }
    ctx.restore();
  }

  function bodyLean(f) {
    var lean = 0;
    if (f.state === 'walk') lean = 0.045;
    if (f.side === 1 && f.state === 'attack') {
      var w = f.weapon, i = f.atkIdx || 1;
      var a = w.act[i - 1];
      lean = -0.14 + 0.30 * clamp((f.st - a + 0.07) / 0.18, 0, 1);
      if (f.st > w.dur[i - 1] - 0.06) lean *= 0.5;
    } else if (f.side === -1 && f.state === 'attack') {
      var c = f.cfg;
      lean = -0.18 + 0.32 * clamp((f.st - c.windup + 0.06) / 0.16, 0, 1);
    }
    if (f.state === 'stun') lean = -0.05;
    return lean;
  }

  function drawFighter(f) {
    if (window.DUEL_RIG) {
      var fade = 1;
      if (f.state === 'dead') fade = clamp(1 - Math.max(0, f.deadT - 0.7) * 0.55, 0.35, 1);
      var opt = { gy: GY, t: G.t, alpha: fade };
      if (f.comic > 0.25 && f.state !== 'dead') opt.expr = 'comic';
      window.DUEL_RIG.draw(ctx, f, opt);
      if (f.flash > 0.02) {
        window.DUEL_RIG.draw(ctx, f, { gy: GY, t: G.t, sil: '#ffffff', alpha: Math.min(0.5, f.flash * 4.0) });
      }
      return;
    }
    var img = f.img;
    var bob = 0;
    if (f.state === 'idle') bob = Math.sin(G.t * 5.2 + (f.side > 0 ? 0 : 1.7)) * 2.4;
    else if (f.state === 'walk') bob = Math.abs(Math.sin(G.t * 13)) * 3.4;
    else if (f.state === 'attack' && f.side === -1) bob = -Math.abs(Math.sin(f.st * 20)) * 2;

    var lean = bodyLean(f);
    var sq = 1, sqx = 1;
    if (f.state === 'hit') { sq = 1 + Math.sin(Math.min(1, f.st / 0.3) * Math.PI) * 0.06; }

    ctx.save();
    ctx.translate(f.x, GY + bob);
    if (f.state === 'dead') {
      ctx.globalAlpha = clamp(1 - Math.max(0, f.deadT - 0.7) * 0.55, 0.35, 1);
      ctx.translate(0, Math.min(14, f.deadT * 26));
    }
    ctx.rotate((lean + f.tilt) * f.facing);
    ctx.scale(f.facing * sqx, sq);
    if (img) {
      var bb = spriteBox(img) || { x: 0, y: 0, w: img.width, h: img.height };
      var sc = f.h / bb.h;
      var dw = img.width * sc, dh = img.height * sc;
      var dx = -(bb.x + bb.w / 2) * sc;
      var dy = -(bb.y + bb.h) * sc;
      ctx.drawImage(img, dx, dy, dw, dh);
      if (f.flash > 0) {
        var s = silhouette(img, '#ffffff');
        if (s) {
          ctx.globalAlpha = Math.min(0.55, f.flash * 4.2);
          ctx.drawImage(s, dx, dy, dw, dh);
          ctx.globalAlpha = 1;
        }
      }
    } else {
      // 폴백 도형 (이미지 로드 실패 대비)
      ctx.fillStyle = f.side > 0 ? '#3f6fb5' : '#a8443a';
      ctx.strokeStyle = '#2b2416'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(-f.h * 0.22, -f.h * 0.8, f.h * 0.44, f.h * 0.8, 10)
        : ctx.rect(-f.h * 0.22, -f.h * 0.8, f.h * 0.44, f.h * 0.8);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -f.h * 0.88, f.h * 0.16, 0, TAU);
      ctx.fillStyle = '#f6ead0'; ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  function drawTelegraph(e) {
    if (e.telegraph <= 0) return;
    var k = clamp(e.telegraph / 0.15, 0, 1);
    var hx = e.x + e.facing * e.h * 0.16;
    var hy = GY - e.h * 0.82;
    var wx = e.x + e.facing * e.h * 0.34;
    var wy = GY - e.h * 0.52;
    var unblock = e.lastUnblock;
    var col = unblock ? '255,70,40' : '255,214,90';
    ctx.save();
    // 적 몸테두리 금빛 예열 — 리깅 실루엣 글로우
    if (window.DUEL_RIG) {
      ctx.globalCompositeOperation = 'lighter';
      window.DUEL_RIG.draw(ctx, e, { gy: GY, t: G.t, sil: unblock ? '#ff5a30' : '#ffd45a', alpha: 0.16 * k });
      ctx.globalCompositeOperation = 'source-over';
    } else if (e.img) {
      var s = silhouette(e.img, unblock ? '#ff5a30' : '#ffd45a');
      if (s) {
        var bb = spriteBox(e.img) || { x: 0, y: 0, w: e.img.width, h: e.img.height };
        var sc = e.h / bb.h;
        ctx.globalAlpha = 0.22 * k;
        ctx.drawImage(s, e.x - (bb.x + bb.w / 2) * sc, GY - (bb.y + bb.h) * sc, e.img.width * sc, e.img.height * sc);
        ctx.globalAlpha = 1;
      }
    }
    ctx.globalCompositeOperation = 'lighter';
    // 눈 섬광
    var g = ctx.createRadialGradient(hx, hy, 1, hx, hy, 54 * (0.7 + k * 0.6));
    g.addColorStop(0, 'rgba(255,255,240,' + (0.95 * k) + ')');
    g.addColorStop(0.22, 'rgba(' + col + ',' + (0.7 * k) + ')');
    g.addColorStop(1, 'rgba(' + col + ',0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(hx, hy, 54 * (0.7 + k * 0.6), 0, TAU); ctx.fill();
    // 무기 섬광
    var g2 = ctx.createRadialGradient(wx, wy, 1, wx, wy, 62 * (0.6 + k));
    g2.addColorStop(0, 'rgba(255,255,245,' + (0.95 * k) + ')');
    g2.addColorStop(0.5, 'rgba(' + col + ',' + (0.45 * k) + ')');
    g2.addColorStop(1, 'rgba(' + col + ',0)');
    ctx.fillStyle = g2;
    ctx.beginPath(); ctx.arc(wx, wy, 62 * (0.6 + k), 0, TAU); ctx.fill();
    // 번쩍 별
    ctx.translate(hx, hy);
    ctx.rotate(G.t * 10);
    ctx.strokeStyle = 'rgba(255,250,225,' + (0.95 * k) + ')';
    ctx.lineWidth = 3.5;
    for (var i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(8, 0); ctx.lineTo(24 + 14 * k, 0); ctx.stroke();
    }
    ctx.restore();
    // 느낌표 표시
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.45 * k;
    ctx.font = '900 34px "Noto Serif CJK KR",serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(60,26,4,0.85)';
    ctx.strokeText('!', hx, hy - 52);
    ctx.fillStyle = unblock ? '#ff6a44' : '#ffdc63';
    ctx.fillText('!', hx, hy - 52);
    ctx.restore();
  }

  function drawEnemySwing(e) {
    if (e.swingFade <= 0) return;
    var k = clamp(e.swingFade / 0.30, 0, 1);
    var cy = GY - e.h * 0.52;
    var r1 = e.cfg.reach * 1.02;
    ctx.save();
    ctx.translate(e.x + e.facing * 8, cy);
    ctx.scale(e.facing, 1);
    var ang = lerp(-2.0, 0.55, 1 - k);
    drawSwoosh(r1 + 4, ang, 0.95, 24, '#ff6a3c', '#ffd0a0', k * 0.95);
    ctx.restore();
  }

  function drawPlayerSlash(f) {
    if (f.state !== 'attack') return;
    var w = f.weapon, i = f.atkIdx || 1;
    var a = w.act[i - 1], d = w.dur[i - 1];
    var p = (f.st - a + 0.10) / 0.20;
    if (p <= 0) return;
    var sw = clamp(p, 0, 1);
    var fade = 1 - clamp((p - 1) / 0.6, 0, 1);
    if (fade <= 0) return;
    var reach = 78 * w.reach + (i === 3 ? 34 : 10);
    var cy = GY - f.h * 0.58;

    if (w.trail === 'arc') {
      ctx.save();
      ctx.translate(f.x + f.facing * 16, cy);
      ctx.scale(f.facing, 1);
      var a0 = (i === 3 ? -2.45 : -2.15), a1 = 0.55;
      var ang = lerp(a0, a1, easeOut(sw));
      var r1 = reach;
      drawSwoosh(r1 + 4, ang, i === 3 ? 1.05 : 0.70, i === 3 ? 26 : 15, w.color, w.color2, fade);
      ctx.restore();
    } else if (w.trail === 'thrust') {
      ctx.save();
      ctx.translate(f.x + f.facing * 10, cy);
      ctx.scale(f.facing, 1);
      var len = reach * sw;
      var gg = ctx.createLinearGradient(0, 0, len, 0);
      gg.addColorStop(0, hexA(w.color, 0));
      gg.addColorStop(0.55, hexA(w.color, 0.45 * fade));
      gg.addColorStop(1, hexA(w.color2, 0.95 * fade));
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.moveTo(0, -7); ctx.lineTo(len, 0); ctx.lineTo(0, 7);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(len * 0.35, 0); ctx.lineTo(len, 0);
      ctx.strokeStyle = hexA('#ffffff', 0.85 * fade);
      ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
    } else {
      // wind / bow — 손끝 발광
      ctx.save();
      ctx.translate(f.x + f.facing * 38, cy);
      var r = 26 * sw;
      var g3 = ctx.createRadialGradient(0, 0, 1, 0, 0, r);
      g3.addColorStop(0, hexA(w.color2, 0.9 * fade));
      g3.addColorStop(0.5, hexA(w.color, 0.5 * fade));
      g3.addColorStop(1, hexA(w.color, 0));
      ctx.fillStyle = g3;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }

  function drawParryShield(p) {
    if (!p || p.state !== 'parry') return;
    var rem = 1 - clamp(p.st / (p.parryWin + 0.20), 0, 1);
    var inWin = p.st <= p.parryWin;
    var cx = p.x + p.facing * 30, cy = GY - p.h * 0.55;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(p.facing, 1);
    var a = inWin ? Math.min(1, rem * 3.2) : 0.35;
    if (inWin) {
      ctx.beginPath();
      ctx.arc(0, 0, 44, -1.35, 1.35);
      ctx.lineWidth = 22;
      ctx.strokeStyle = 'rgba(255,206,86,' + (0.20 * a) + ')';
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 44, -1.35, 1.35);
    ctx.lineCap = 'round';
    ctx.lineWidth = inWin ? 8.5 : 4;
    ctx.strokeStyle = inWin ? 'rgba(255,240,168,' + (0.92 * a) + ')' : 'rgba(186,206,255,0.30)';
    ctx.stroke();
    ctx.restore();
  }

  function drawComic(e) {
    if (e.comic <= 0) return;
    var k = clamp(e.comic / 1.0, 0, 1);
    var hx = e.x, hy = GY - e.h * 0.95;
    ctx.save();
    // 눈알 튀어나옴 (리깅 미사용 시에만 — 리깅은 얼굴 표정으로 처리)
    if (!window.DUEL_RIG) {
      var pop = Math.sin(clamp(1 - k, 0, 1) * Math.PI);
      for (var s = -1; s <= 1; s += 2) {
        var ex = hx + s * (12 + pop * 11), ey = hy + 4 - pop * 8;
        ctx.fillStyle = '#fffdf2';
        ctx.strokeStyle = '#2b2416';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(ex, ey, 8.5, 10, s * 0.3, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#211a0e';
        ctx.beginPath(); ctx.arc(ex + s * 1.6, ey + 1, 3.6, 0, TAU); ctx.fill();
      }
    }
    // 빙글별
    ctx.translate(hx, hy - 34);
    ctx.rotate(G.t * 6);
    for (var i = 0; i < 3; i++) {
      var ang = (i / 3) * TAU;
      var sx = Math.cos(ang) * 22, sy = Math.sin(ang) * 10;
      drawStar(sx, sy, 6, 'rgba(255,232,120,' + (0.9 * k) + ')');
    }
    ctx.restore();
  }

  /* 무기 끝을 따라 그리는 반투명 호 — 검기 궤적 */
  function drawSwoosh(r, ang, span, thick, col, col2, alpha) {
    var N = 16, i, pass, t0, t1, a0, a1, p0, p1, aa, w, rr;
    ctx.save();
    ctx.lineCap = 'round';
    for (pass = 0; pass < 2; pass++) {
      for (i = 0; i < N; i++) {
        t0 = i / N; t1 = (i + 1) / N;
        a0 = ang - span * (1 - t0); a1 = ang - span * (1 - t1);
        p0 = Math.pow(Math.sin(Math.PI * t0), 0.7);
        p1 = Math.pow(Math.sin(Math.PI * t1), 0.7);
        aa = clamp(alpha * (0.25 + 0.75 * t1), 0, 1);
        w = pass ? thick * 0.34 : thick * 1.45;
        rr = pass ? r : r - 3;
        ctx.beginPath();
        ctx.arc(0, 0, rr, a0, a1);
        ctx.lineWidth = Math.max(1.2, w * ((p0 + p1) / 2));
        ctx.strokeStyle = hexA(pass ? col2 : col, pass ? aa * 0.95 : aa * 0.3);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawStar(x, y, r, color) {    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var rr = i % 2 === 0 ? r : r * 0.45;
      var a = (i / 10) * TAU - Math.PI / 2;
      ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawProjs() {
    for (var i = 0; i < G.projs.length; i++) {
      var p = G.projs[i];
      if (p.kind === 'wind') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.scale(Math.sign(p.vx), 1);
        ctx.strokeStyle = hexA(p.color, 0.85);
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        for (var k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.arc(-k * 12, 0, 18 + k * 4, -1.1, 1.1);
          ctx.stroke();
        }
        ctx.globalCompositeOperation = 'lighter';
        var g = ctx.createRadialGradient(-6, 0, 1, -6, 0, 34);
        g.addColorStop(0, hexA(p.color, 0.55));
        g.addColorStop(1, hexA(p.color, 0));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(-6, 0, 34, 0, TAU); ctx.fill();
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.scale(Math.sign(p.vx), 1);
        var gg = ctx.createLinearGradient(-46, 0, 8, 0);
        gg.addColorStop(0, hexA(p.color, 0));
        gg.addColorStop(1, hexA('#fff6d8', 0.95));
        ctx.strokeStyle = gg;
        ctx.lineWidth = 3.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-46, 0); ctx.lineTo(6, 0); ctx.stroke();
        ctx.fillStyle = '#fff6d8';
        ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(2, -5); ctx.lineTo(2, 5); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }
  }

  function drawParts() {
    for (var i = 0; i < G.parts.length; i++) {
      var q = G.parts[i];
      var a = clamp(q.life / q.max, 0, 1);
      if (q.kind === 'ring') {
        ctx.strokeStyle = q.c;
        ctx.globalAlpha = a * 0.8;
        ctx.lineWidth = 3 * a + 1;
        ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, TAU); ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (q.kind === 'dust') {
        ctx.globalAlpha = a * 0.5;
        ctx.fillStyle = q.c;
        ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, TAU); ctx.fill();
        ctx.globalAlpha = 1;
      } else {
        ctx.globalAlpha = a;
        ctx.fillStyle = q.c;
        ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (0.4 + a * 0.6), 0, TAU); ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }

  function drawPopups() {
    for (var i = 0; i < G.popups.length; i++) {
      var p = G.popups[i];
      var a = clamp(p.life / p.max, 0, 1);
      var sc = 1 + (1 - a) * 0.25;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(p.x, p.y);
      ctx.scale(sc, sc);
      ctx.font = '900 ' + p.s + 'px "Noto Serif CJK KR","Nanum Myeongjo",serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(40,22,6,0.85)';
      ctx.strokeText(p.txt, 0, 0);
      ctx.fillStyle = p.c;
      ctx.fillText(p.txt, 0, 0);
      ctx.restore();
    }
  }

  function drawSpecial() {
    var t = G.sp.t, S = G.sp;
    var p = G.player;
    // 암전 + 수묵 번짐
    var k = clamp(t / 0.32, 0, 1);
    ctx.save();
    ctx.globalAlpha = k;
    ctx.fillStyle = '#0c0a07';
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = k * 0.9;
    ctx.fillStyle = '#171310';
    for (var i = 0; i < 7; i++) {
      var ang = i * 1.1 + 0.4;
      var rr = 120 + i * 26 + Math.sin(ang * 2) * 40;
      ctx.beginPath();
      ctx.ellipse(W / 2 + Math.cos(ang) * 70, H * 0.5 + Math.sin(ang) * 90, rr * 0.55, rr * 0.36, ang, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    // 먹비산 + 종이 두루마리 + 실루엣
    if (t > 0.22) {
      var r = clamp((t - 0.22) / 0.3, 0, 1);
      var px0 = W / 2 - 122, py0 = H * 0.5 - 285, pw = 244, ph = 570;
      ctx.save();
      ctx.globalAlpha = r * 0.97;
      ctx.fillStyle = '#f2e8d2';
      ctx.beginPath();
      ctx.moveTo(px0, py0);
      ctx.lineTo(px0 + pw, py0 + 8);
      ctx.lineTo(px0 + pw - 3, py0 + ph);
      ctx.lineTo(px0 + 4, py0 + ph - 10);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = r * 0.55;
      ctx.strokeStyle = '#241d12';
      ctx.lineWidth = 4;
      ctx.stroke();
      // 먹 자국
      ctx.globalAlpha = r * 0.10;
      ctx.fillStyle = '#241d12';
      for (var bi = 0; bi < 9; bi++) {
        var bang = bi * 0.9 + 0.3;
        ctx.beginPath();
        ctx.ellipse(px0 + pw * (0.15 + 0.7 * ((bi * 37) % 100) / 100),
          py0 + ph * (0.1 + 0.8 * ((bi * 61) % 100) / 100),
          30 + (bi % 3) * 26, 14 + (bi % 4) * 12, bang, 0, TAU);
        ctx.fill();
      }
      // 실루엣
      if (p && window.DUEL_RIG) {
        ctx.globalAlpha = r * 0.96;
        window.DUEL_RIG.draw(ctx, p, {
          x: W / 2, y: H * 0.5 + 214, t: G.t, sil: '#14100b',
          poseState: 'special', spT: G.sp.t, scale: 2.05, alpha: r * 0.96
        });
      } else if (p && p.img) {
        var sil = silhouette(p.img, '#14100b');
        if (sil) {
          ctx.globalAlpha = r * 0.96;
          var sh = 320, sw = 320;
          ctx.drawImage(sil, W / 2 - sw / 2, H * 0.5 - sh * 0.70, sw, sh);
        }
      }
      ctx.restore();
    }

    // 일섬 난무
    for (var s = 0; s < SP_SLASHES.length; s++) {
      var sl = SP_SLASHES[s];
      var st = (t - sl.t) / 0.16;
      if (st <= 0) continue;
      var aa = clamp(st, 0, 1);
      var fade = 1 - clamp((st - 1) / 0.6, 0, 1);
      if (fade <= 0) continue;
      var x2 = lerp(sl.x1, sl.x2, aa), y2 = lerp(sl.y1, sl.y2, aa);
      ctx.save();
      ctx.globalAlpha = fade;
      // 부드러운 금빛 글로우
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = 'rgba(255,206,120,0.30)';
      ctx.lineWidth = sl.w * 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(sl.x1, sl.y1); ctx.lineTo(x2, y2); ctx.stroke();
      // 흰 심
      ctx.strokeStyle = 'rgba(255,255,246,0.96)';
      ctx.lineWidth = sl.w * 0.85;
      ctx.beginPath(); ctx.moveTo(sl.x1, sl.y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.restore();
    }

    // 글씨
    if (t > 0.45) {
      var ta = clamp((t - 0.45) / 0.25, 0, 1);
      ctx.save();
      ctx.globalAlpha = ta;
      ctx.textBaseline = 'top';
      ctx.font = '900 46px "Noto Serif CJK KR","Nanum Myeongjo",serif';
      ctx.textAlign = 'left';
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#2a1206';
      ctx.strokeText('必殺', 18, 112);
      ctx.fillStyle = '#f8ecc8';
      ctx.fillText('必殺', 18, 112);
      ctx.font = '900 14px "Noto Serif CJK KR",serif';
      ctx.lineWidth = 5;
      ctx.strokeText('필살', 24, 168);
      ctx.fillStyle = '#ffd76a';
      ctx.fillText('필살', 24, 168);
      // 기술명 세로쓰기
      var nm = p ? p.weapon.spName : '필살';
      ctx.font = '900 28px "Noto Serif CJK KR","Nanum Myeongjo",serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#2a1206';
      ctx.fillStyle = '#f8ecc8';
      ctx.lineWidth = 7;
      for (var ci = 0; ci < nm.length; ci++) {
        var ch = nm.charAt(ci);
        var cyy = 210 + ci * 36;
        ctx.strokeText(ch, W - 40, cyy);
        ctx.fillText(ch, W - 40, cyy);
      }
      // 붉은 낙관
      ctx.fillStyle = 'rgba(178,58,44,0.95)';
      ctx.fillRect(W - 62, 210 + nm.length * 36 + 6, 44, 44);
      ctx.fillStyle = '#fff2d8';
      ctx.font = '900 26px "Noto Serif CJK KR",serif';
      ctx.fillText('極', W - 40, 210 + nm.length * 36 + 32);
      ctx.restore();
    }

    // 마지막 섬광
    if (S.hit) {
      var fk = clamp((t - 1.55) / 0.25, 0, 1);
      ctx.save();
      ctx.globalAlpha = (1 - fk) * 0.95;
      ctx.fillStyle = '#fffdf4';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  function drawScreenFx() {
    // 관문 색조
    var st = STAGES[G.stageIdx];
    if (st && G.mode !== 'select') {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = st.tint;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
    // 비네트
    var g = ctx.createRadialGradient(W / 2, H * 0.46, H * 0.28, W / 2, H * 0.5, H * 0.82);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(28,14,4,0.45)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // 붉은 플래시 / 흰 플래시
    if (G.flash > 0) {
      ctx.fillStyle = 'rgba(255,236,190,' + (G.flash * 0.55) + ')';
      ctx.fillRect(0, 0, W, H);
    }
    if (G.white > 0) {
      ctx.fillStyle = 'rgba(255,255,255,' + (G.white * 0.85) + ')';
      ctx.fillRect(0, 0, W, H);
    }
  }

  function render() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    drawBg();

    ctx.save();
    applyCam();

    var p = G.player, e = G.enemy;

    if (p) drawShadow(p);
    if (e) drawShadow(e);

    // 잔상
    for (var gi = 0; gi < G.ghosts.length; gi++) drawGhost(G.ghosts[gi]);

    // 검기는 몸 뒤로 — 몸에 가려지는 궤적이 더 자연스럽다
    if (p && p.state === 'attack') drawPlayerSlash(p);
    if (e && e.state !== 'dead') drawEnemySwing(e);

    if (e) {
      drawFighter(e);
      if (e.state !== 'dead') drawTelegraph(e);
      drawComic(e);
    }
    if (p) {
      drawFighter(p);
      drawParryShield(p);
    }

    drawProjs();
    drawParts();
    drawPopups();

    ctx.restore();

    if (G.mode === 'special') drawSpecial();
    drawScreenFx();
  }

  /* ─────────────────────────── 메인 루프 ─────────────────────────── */
  var last = 0;
  var fpsAcc = 0, fpsN = 0;

  function step(raw) {
    var dt = raw;
    if (G.hitstop > 0) {
      G.hitstop = Math.max(0, G.hitstop - raw);
      dt = raw * 0.08;
    }
    updateEffects(raw);
    updateCam(raw);

    if (G.mode === 'fight') {
      updatePlayer(dt);
      updateEnemy(dt);
      updateProjs(dt);
      resolveOverlap();
      // 여포 분노 시전 연출
      if (G.enemy && G.enemy.enraged && !G.enemy.rageShown) {
        G.enemy.rageShown = true;
        toast('분노!', 700);
      }
    } else if (G.mode === 'intro') {
      updateIntro(raw);
    } else if (G.mode === 'special') {
      updateSpecial(raw);
    }
    updateHud();
  }

  function resolveOverlap() {
    var p = G.player, e = G.enemy;
    if (!p || !e || e.state === 'dead' || p.state === 'dead') return;
    var dx = e.x - p.x, min = 104;
    if (Math.abs(dx) < min) {
      var push = (min - Math.abs(dx)) / 2 * (dx >= 0 ? 1 : -1);
      p.x -= push; e.x += push;
      p.x = clamp(p.x, ARENA_L, ARENA_R);
      e.x = clamp(e.x, ARENA_L, ARENA_R);
    }
  }

  function loop(now) {
    requestAnimationFrame(loop);
    if (!last) last = now;
    var dt = (now - last) / 1000;
    last = now;
    if (!isFinite(dt) || dt < 0) dt = 0;
    dt = Math.min(dt, 0.05);
    if (dt > 0) { fpsAcc += dt; fpsN++; if (fpsAcc >= 0.5) { window.__FPS = Math.round(fpsN / fpsAcc); fpsAcc = 0; fpsN = 0; } }
    if (G.paused) { render(); return; }
    G.t += dt;
    step(dt);
    render();
  }

  /* ─────────────────────────── 초기화 ─────────────────────────── */
  function init() {
    fit();
    buildSelect();
    bindPad();
    $('muteBtn').addEventListener('click', function (ev) { ev.preventDefault(); toggleMute(); });

    $('btnStart').addEventListener('pointerdown', function (ev) {
      ev.preventDefault();
      SFX.unlock();
      SFX.ui();
      startStage(G.stageIdx);
    });
    $('btnNext').addEventListener('pointerdown', function (ev) {
      ev.preventDefault();
      SFX.ui();
      if (G.stageIdx >= STAGES.length - 1) startStage(0);
      else startStage(G.stageIdx + 1);
    });
    $('btnRetry').addEventListener('pointerdown', function (ev) {
      ev.preventDefault();
      SFX.ui();
      startStage(G.stageIdx);
    });
    $('btnChange').addEventListener('pointerdown', function (ev) {
      ev.preventDefault();
      SFX.ui();
      scrRes.classList.remove('show');
      showSelect();
    });

    refreshSelect();

    // 애셋 로드
    loadImg('assets/bg_duel.webp').then(function () { G.bgOk = true; });
    WEAPONS.forEach(function (w) { loadImg(w.sprite); });
    STAGES.forEach(function (s) { loadImg(s.sprite); });

    // 카드 이미지 로드 실패 시 자리 표시
    setTimeout(function () {
      var imgs = document.querySelectorAll('img.wc-img');
      for (var i = 0; i < imgs.length; i++) {
        if (imgs[i].naturalWidth === 0) imgs[i].classList.add('ph');
      }
    }, 2500);

    requestAnimationFrame(loop);
  }

  init();

  /* 테스트·검수용 디버그 핸들 (?debug=1 일 때만) */
  if (location.search.indexOf('debug') >= 0) {
    window.__DUEL = {
      G: G, cam: cam, WEAPONS: WEAPONS, STAGES: STAGES,
      startStage: startStage, startSpecial: startSpecial, playerParry: playerParry,
      playerAttack: playerAttack, playerDodge: playerDodge,
      setWeapon: function (i) { G.weaponIdx = i; },
      pose: function (f, st, t, extra) {          // 원하는 자세를 그 순간에 고정
        G.paused = true;
        if (!G.player || !G.enemy) return false;
        var w = extra || {};
        for (var k in w) f[k] = w[k];
        f.state = st; f.st = t || 0; f.deadT = (t || 0);
        return true;
      },
      resume: function () { G.paused = false; },
      fps: function () { return window.__FPS || 0; }
    };
  }
})();
