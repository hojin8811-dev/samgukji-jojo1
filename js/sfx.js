/* ══════════════════════════════════════════════════════════════
   경량 효과음 엔진 (v4) — 공용 오디오 허브 위에서 동작
   · 컨텍스트는 하나만, 동시 발음 수 상한, 같은 소리 연타는 솎아낸다
   · v6.83 — 폰 스피커 손맛: 목탁 단추음 · 금속/북 타격음 보강 · 내정·증축·등용 전용음
   ══════════════════════════════════════════════════════════════ */
'use strict';
(function () {
  window.SK = window.SK || {};
  const SK = window.SK;
  const KEY = 'samgukji-jojo-sound';

  let muted = false, unlocked = false;
  try { muted = localStorage.getItem(KEY) === 'off'; } catch (e) { /* ignore */ }

  /* v7.24 — 기계음(합성음) 기본 음량을 낮춘다(제보: 합성음·터치음이 너무 크다).
     실제 음원(.ogg)은 효과음 버스(기본 60%)로, 합성음은 여기에 0.72 를 한 번 더 곱해
     "삑" 소리처럼 도드라지지 않게 맞춘다. 터치음(uiTap·ui)은 터치 버스(기본 35%)로 따로 나간다. */
  const SYNTH_TRIM = 0.72;
  const TOUCH_NAMES = { uiTap: 1, ui: 1, pop: 1 };
  let playBus = null;      // 지금 재생 중인 소리가 들어갈 GainNode(효과음 버스 or 터치 버스)

  function outBus(H, a) {
    return playBus || (H && H.sfxBus) || (a && a.destination);
  }

  function hub() { return window.SKAudio || null; }

  function ready() {
    if (muted) return null;
    /* v6.75 — 자동 결산(화면 없이 도는 전투)은 소리를 만들지 않는다 */
    if (SK.__sfxQuiet) return null;
    const H = hub();
    if (!H) return null;
    const a = H.ensure ? H.ensure() : H.ctx;
    if (!a) return null;
    if (a.state === 'suspended') { try { a.resume(); } catch (e) { /* ignore */ } }
    return a;
  }

  /* 동시 발음 상한 안에서만 소리를 낸다 */
  function guard() {
    const H = hub();
    if (H && H.acquire && !H.acquire()) return false;
    return true;
  }
  function done(node) {
    const H = hub();
    if (!H || !H.release) return;
    if (node && node.onended !== undefined) {
      node.onended = () => { node.onended = null; H.release(); };
    } else {
      setTimeout(() => H.release(), 420);
    }
  }

  function tone(freq, dur, type, vol, opts) {
    const a = ready();
    if (!a || !guard()) return;
    const H = hub();
    opts = opts || {};
    const t0 = a.currentTime + (opts.delay || 0);
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (opts.to) o.frequency.exponentialRampToValueAtTime(Math.max(24, opts.to), t0 + dur);
    const v = (vol == null ? 0.15 : vol) * SYNTH_TRIM;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t0 + Math.min(0.02, dur * 0.35));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(outBus(H, a));
    o.start(t0);
    o.stop(t0 + dur + 0.03);
    done(o);
  }

  function noise(dur, vol, freq, opts) {
    const a = ready();
    if (!a || !guard()) return;
    const H = hub();
    opts = opts || {};
    const t0 = a.currentTime + (opts.delay || 0);
    const s = a.createBufferSource();
    s.buffer = H.noise || null;
    if (!s.buffer) { done(); return; }
    const f = a.createBiquadFilter();
    f.type = opts.type || 'bandpass';
    f.frequency.setValueAtTime(freq || 1200, t0);
    if (opts.to) f.frequency.exponentialRampToValueAtTime(Math.max(40, opts.to), t0 + dur);
    f.Q.value = opts.q == null ? 1 : opts.q;
    const g = a.createGain();
    g.gain.setValueAtTime(Math.max(0.0002, (vol || 0.15) * SYNTH_TRIM), t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f);
    f.connect(g);
    g.connect(outBus(H, a));
    s.start(t0);
    s.stop(t0 + dur + 0.03);
    done(s);
  }

  const SOUNDS = {
    /* v7.44 — 표지 팝 효과음 */
    pop: () => { const f = 620 + Math.random() * 180; tone(f, 0.07, 'sine', 0.20, { to: f * 2.1 }); noise(0.012, 0.07, 2600, { q: 1.5 }); },
    sortie: () => { tone(330, 0.12, 'triangle', 0.16, { to: 880 }); [784, 988, 1319].forEach((f, i) => tone(f, 0.2, 'triangle', 0.11, { delay: 0.1 + i * 0.07 })); },
    toggle: () => { tone(520, 0.06, 'sine', 0.16, { to: 760 }); tone(900, 0.05, 'sine', 0.10, { delay: 0.05, to: 700 }); },
    step: () => noise(0.045, 0.12, 950, { q: 2.2 }),
    /* v6.83 — 단순 삐- 대신 목탁·나무패를 가볍게 두드리는 단추음
       (딱 부딪히는 고음 + 빈 속이 울리는 낮은 몸통을 짧게 겹친다) */
    ui: () => {
      noise(0.014, 0.14, 3400, { q: 1.7 });
      tone(1180, 0.05, 'triangle', 0.17, { to: 780 });
      tone(1720, 0.03, 'sine', 0.07);
      tone(560, 0.042, 'sine', 0.09, { to: 505 });
    },
    deny: () => { tone(200, 0.11, 'square', 0.10, { to: 150 }); noise(0.05, 0.07, 900, { q: 1.4 }); },
    /* v6.83 — 칼 부딪히는 금속성 고음(2.5~4.7kHz) + 짧은 칼날 몸통 */
    sword: () => {
      noise(0.16, 0.26, 4200, { q: 0.8, type: 'highpass' });
      tone(3120, 0.085, 'square', 0.075, { to: 2480 });
      tone(4680, 0.055, 'triangle', 0.055);
      tone(1560, 0.022, 'square', 0.06);
      tone(250, 0.09, 'sine', 0.08, { to: 150 });
    },
    /* v6.83 — 묵직한 한 방: 폰 스피커가 내는 300~700Hz 대역을 두껍게 */
    hit: () => {
      noise(0.11, 0.26, 700, { type: 'lowpass', to: 240 });
      tone(320, 0.13, 'sine', 0.20, { to: 120 });
      tone(150, 0.16, 'triangle', 0.11, { to: 70 });
      noise(0.022, 0.14, 2400, { q: 1.2 });
    },
    /* v6.55 — 치명타: 쨍한 금속음 + 낮은 한 방 (v6.83 — 더 또렷하게)
       v6.83 — 금속 고음 · 북 저음 · 중역 타격을 한 번에 */
    crit: () => {
      noise(0.2, 0.30, 3600, { q: 0.7, type: 'highpass' });
      tone(2880, 0.075, 'square', 0.08, { to: 1980 });
      tone(420, 0.2, 'sine', 0.22, { to: 130 });
      tone(88, 0.26, 'triangle', 0.13, { to: 46 });
      noise(0.02, 0.12, 5200, { q: 1.1 });
    },
    /* v6.55 — 큰 피해·필살기 타격: 낮게 깔리는 울림 + 먼지 소리 (v6.83 보강) */
    heavy: () => {
      noise(0.22, 0.28, 480, { type: 'lowpass', to: 120 });
      tone(280, 0.24, 'sine', 0.20, { to: 96 });
      tone(70, 0.3, 'sine', 0.16, { to: 40 });
      noise(0.03, 0.1, 3000, { q: 1 });
    },
    /* v6.55 — 특기·책략 배너가 지나갈 때의 짧은 반짝임 */
    skill: () => {
      tone(494, 0.12, 'triangle', 0.05, { to: 740 });
      tone(988, 0.14, 'sine', 0.035, { delay: 0.06, to: 1318 });
    },
    bow: () => { tone(920, 0.09, 'triangle', 0.09, { to: 300 }); noise(0.035, 0.06, 3200); },
    bolt: () => { noise(0.3, 0.22, 2400, { q: 0.6 }); tone(1400, 0.12, 'sawtooth', 0.05, { to: 260 }); },
    rock: () => { noise(0.24, 0.18, 340, { type: 'lowpass', to: 90 }); },
    spell: () => {
      tone(523, 0.16, 'sine', 0.075);
      tone(659, 0.16, 'sine', 0.06, { delay: 0.06 });
      tone(784, 0.2, 'sine', 0.06, { delay: 0.12 });
    },
    heal: () => { tone(494, 0.18, 'sine', 0.07); tone(740, 0.24, 'sine', 0.07, { delay: 0.08, to: 900 }); },
    coin: () => { tone(1320, 0.06, 'square', 0.05); tone(1760, 0.08, 'square', 0.04, { delay: 0.05 }); },
    drum: () => { tone(120, 0.16, 'sine', 0.13, { to: 68 }); noise(0.12, 0.1, 420, { type: 'lowpass' }); },
    chop: () => { noise(0.08, 0.12, 720, { type: 'lowpass', to: 320 }); },
    hammer: () => { tone(330, 0.05, 'square', 0.08); noise(0.09, 0.13, 1800); },
    levelup: () => { [784, 988, 1175].forEach((f, i) => tone(f, 0.15, 'triangle', 0.07, { delay: i * 0.07 })); },
    victory: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, i === 3 ? 0.55 : 0.16, 'triangle', 0.09, { delay: i * 0.13 })); },
    defeat: () => { [392, 330, 262].forEach((f, i) => tone(f, 0.32, 'sine', 0.08, { delay: i * 0.17 })); },
    turn: () => { tone(330, 0.12, 'triangle', 0.06); tone(440, 0.16, 'triangle', 0.06, { delay: 0.1 }); },
    month: () => { tone(392, 0.14, 'sine', 0.09); tone(523, 0.2, 'sine', 0.09, { delay: 0.1 }); },
    /* v6.56 (2단계) — 손맛 3종
       uiTap: 단추를 누를 때의 아주 짧은 틱(다른 확인음과 겹쳐도 거슬리지 않게 작게)
       buildDone: 망치 한 방 + 오르는 두 음 (건설 완료)
       statUp: 내정 결과 수치가 오를 때의 밝은 두 음 */
    uiTap: () => { noise(0.016, 0.08, 3100, { q: 1.9 }); tone(1240, 0.036, 'triangle', 0.13, { to: 900 }); tone(620, 0.03, 'sine', 0.055); },
    buildDone: () => {
      noise(0.085, 0.2, 1700, { q: 1.5 });
      tone(330, 0.05, 'square', 0.1, { to: 264 });
      tone(660, 0.09, 'triangle', 0.09, { delay: 0.075, to: 990 });
      tone(990, 0.13, 'triangle', 0.075, { delay: 0.145 });
    },
    statUp: () => {
      tone(784, 0.065, 'triangle', 0.11);
      tone(1046, 0.1, 'triangle', 0.09, { delay: 0.055, to: 1175 });
    },
    /* ═══ v6.83 — 내정 · 증축 · 등용 전용음 ═══
       내정 완료: 기분 좋은 세 음 화음 (종소리 톤)
       증축: 망치 한 방 + 네 음 상승 + 반짝임
       등용 성공: 밝은 팡파르 (세 음 → 마침 화음) */
    domesticDone: () => {
      /* v6.93 — 폰 스피커에서도 팡파르가 들리게 게인을 올렸다 (0.10/0.085/0.09 → 0.15/0.13/0.14) */
      tone(784, 0.2, 'triangle', 0.15);
      tone(988, 0.22, 'triangle', 0.13, { delay: 0.075 });
      tone(1319, 0.3, 'sine', 0.14, { delay: 0.15 });
      noise(0.05, 0.075, 5200, { q: 1.2 });
    },
    upgrade: () => {
      noise(0.09, 0.16, 1500, { q: 1.4 });
      tone(392, 0.1, 'triangle', 0.12);
      [523, 659, 784, 1047].forEach((f, i) => tone(f, i === 3 ? 0.34 : 0.14, 'triangle', 0.10, { delay: 0.08 + i * 0.08 }));
      tone(1568, 0.26, 'sine', 0.055, { delay: 0.33 });
    },
    hire: () => {
      [587, 740, 880].forEach((f, i) => tone(f, 0.16, 'triangle', 0.10, { delay: i * 0.07 }));
      [587, 740, 880, 1175].forEach((f) => tone(f, 0.4, 'triangle', 0.075, { delay: 0.24 }));
      noise(0.028, 0.06, 6200, { q: 1 });
    },
    /* v6.21 — 긴급 파발 경보: 낮은 북 + 두 번 오르는 사이렌 */
    alarm: () => {
      noise(0.42, 0.15, 320, { type: 'lowpass', to: 110 });
      tone(150, 0.30, 'square', 0.10, { to: 210 });
      tone(150, 0.30, 'square', 0.10, { delay: 0.22, to: 210 });
      tone(196, 0.44, 'sawtooth', 0.05, { delay: 0.48, to: 262 });
    },
  };

  /* ══════════════════════════════════════════════════════════════
     v7.17 — al-office 실제 효과음(.ogg) 레이어
     · assets/sfx/ 의 CC0·자체 제작 음원을 먼저 재생하고, 그 소리가 아직 안 받아졌거나
       재생에 실패하면 지금까지의 합성음(SOUNDS)으로 그대로 돌아간다 — 게임이 조용해지지 않는다.
     · 음소거(samgukji-jojo-sound) · SK.__sfxQuiet(자동 결산) · 동시 발음 상한은 예전과 똑같이 지킨다.
     ══════════════════════════════════════════════════════════════ */
  const SAMPLE = {
    ui: 'ui/ui_click', uiTap: 'ui/ui_hover', deny: 'ui/ui_blocked',
    sword: 'combat/blade_slash', hit: 'combat/hit_hard', crit: 'combat/critical_hit',
    heavy: 'impact/punch_heavy', skill: 'growth/powerup',
    bow: 'combat/bow_shoot', bolt: 'combat/explosion', rock: 'impact/punch_heavy',
    spell: 'growth/unlock', heal: 'growth/stat_up', coin: 'economy/coin_burst',
    drum: 'combat/war_drum', chop: 'combat/impact_wood', hammer: 'combat/impact_wood',
    levelup: 'growth/levelup', victory: 'sports/victory', defeat: 'sports/defeat',
    turn: 'ui/turn_tick', month: 'ui/ui_confirm',
    buildDone: 'growth/upgrade_success', statUp: 'growth/stat_up',
    domesticDone: 'growth/quest_clear', upgrade: 'growth/upgrade_success',
    hire: 'growth/unlock', alarm: 'alert/alarm', step: 'impact/step_grass',
  };
  const SMP_VOL = 0.85;
  const smp = {};          // 파일 경로 → { buf, state: 'load'|'ok'|'fail' }
  const SMP_ROOT = 'assets/sfx/';

  function smpLoad(path) {
    let rec = smp[path];
    if (rec) return rec;
    rec = smp[path] = { buf: null, state: 'load' };
    try {
      const H = hub();
      const a = H && H.ensure ? H.ensure() : (H && H.ctx);
      if (!a || typeof fetch !== 'function') { rec.state = 'fail'; return rec; }
      fetch(SMP_ROOT + path + '.ogg')
        .then((r) => { if (!r.ok) throw new Error('http ' + r.status); return r.arrayBuffer(); })
        .then((ab) => new Promise((res, rej) => { try { a.decodeAudioData(ab, res, rej); } catch (e) { rej(e); } }))
        .then((buf) => { if (buf && buf.duration > 0.01) { rec.buf = buf; rec.state = 'ok'; } else rec.state = 'fail'; })
        .catch(() => { rec.state = 'fail'; });
    } catch (e) { rec.state = 'fail'; }
    return rec;
  }

  function smpPreload() { Object.keys(SAMPLE).forEach((k) => { try { smpLoad(SAMPLE[k]); } catch (e) { /* ignore */ } }); }

  function smpPlay(path) {
    const rec = smp[path];
    if (!rec || rec.state !== 'ok' || !rec.buf) return false;
    const a = ready();
    if (!a || !guard()) return false;
    try {
      const H = hub();
      const s = a.createBufferSource();
      s.buffer = rec.buf;
      const g = a.createGain();
      g.gain.value = SMP_VOL;
      s.connect(g);
      g.connect(outBus(H, a));
      s.start(0);
      done(s);
      return true;
    } catch (e) { return false; }
  }

  function savePref() { try { localStorage.setItem(KEY, muted ? 'off' : 'on'); } catch (e) { /* ignore */ } }

  function syncBgm() {
    const B = window.JojoBGM;
    if (!B || typeof B.setMuted !== 'function') return;
    try { B.setMuted(muted); } catch (e) { /* ignore */ }
  }

  function syncButtons() {
    document.querySelectorAll('.js-sound').forEach((b) => {
      b.classList.toggle('muted', muted);
      b.setAttribute('aria-label', muted ? '소리 켜기' : '소리 끄기');
      b.setAttribute('aria-pressed', muted ? 'true' : 'false');
      b.setAttribute('title', muted ? '소리 켜기' : '소리 끄기');
    });
  }

  const SKSfx = {
    play(name) {
      if (muted) return;
      /* v7.44 — 표지에서 누르는 소리는 팝 */
      if (name === 'uiTap' && document.querySelector('#screen-title.active')) name = 'pop';
      const f = SOUNDS[name];
      const p = SAMPLE[name];
      if (!f && !p) return;
      const H = hub();
      if (H && H.throttled && H.throttled(name, name === 'step' ? 60 : 32)) return;
      /* v7.24 — 터치음은 터치 버스, 나머지는 효과음 버스로 (볼륨을 따로 조절) */
      playBus = (H && TOUCH_NAMES[name] && H.touchBus) ? H.touchBus : null;
      try {
        /* v7.17 — 실제 음원 먼저, 안 되면 합성음 (게임이 조용해지지 않게) */
        if (p && smpPlay(p)) return;
        if (!f) return;
        try { f(); } catch (e) { /* audio must never break the game */ }
      } finally { playBus = null; }
    },
    unlock() {
      if (unlocked) return;
      unlocked = true;
      const H = hub();
      if (H && H.resume) H.resume();
      /* v7.17 — 첫 터치에서 실제 효과음 파일을 미리 받아 둔다 */
      setTimeout(smpPreload, 60);
    },
    toggle() {
      muted = !muted;
      savePref();
      if (!muted) { SKSfx.unlock(); SKSfx.play('ui'); }
      syncBgm();
      syncButtons();
      return muted;
    },
    get muted() { return muted; },
    /* v7.24 — 볼륨(0~100) 읽기·조절: kind = 'sfx' | 'touch' | 'bgm' */
    volumes() {
      const H = hub();
      if (H && H.volumes) return H.volumes();
      return { sfx: 60, touch: 35, bgm: 100 };
    },
    setVolume(kind, v) {
      const H = hub();
      if (H && H.setVolume) return H.setVolume(kind, v);
      return null;
    },
    /* v7.17 — 검수용: 실제 효과음 파일 몇 개가 받아졌는지 */
    get samples() {
      const all = Object.keys(SAMPLE).length, ok = Object.keys(smp).filter((k) => smp[k].state === 'ok').length;
      const fail = Object.keys(smp).filter((k) => smp[k].state === 'fail');
      return { names: all, ok, fail };
    },
  };

  SK.sfx = SKSfx;

  /* 저장된 설정을 배경음에도 반영 */
  try {
    if (muted && window.JojoBGM) window.JojoBGM.setMuted(true);
  } catch (e) { /* ignore */ }

  document.addEventListener('DOMContentLoaded', () => {
    syncButtons();
    syncBgm();
    document.querySelectorAll('.js-sound').forEach((b) => {
      b.onclick = (e) => { e.stopPropagation(); SKSfx.toggle(); };
    });
    const unlock = () => SKSfx.unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
  });
})();
