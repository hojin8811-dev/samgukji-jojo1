/* ══════════════════════════════════════════════════════════════
   경량 효과음 엔진 (v4) — 공용 오디오 허브 위에서 동작
   · 컨텍스트는 하나만, 동시 발음 수 상한, 같은 소리 연타는 솎아낸다
   ══════════════════════════════════════════════════════════════ */
'use strict';
(function () {
  window.SK = window.SK || {};
  const SK = window.SK;
  const KEY = 'samgukji-jojo-sound';

  let muted = false, unlocked = false;
  try { muted = localStorage.getItem(KEY) === 'off'; } catch (e) { /* ignore */ }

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
    const v = vol == null ? 0.15 : vol;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t0 + Math.min(0.02, dur * 0.35));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(H.sfxBus || a.destination);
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
    g.gain.setValueAtTime(Math.max(0.0002, vol || 0.15), t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f);
    f.connect(g);
    g.connect(H.sfxBus || a.destination);
    s.start(t0);
    s.stop(t0 + dur + 0.03);
    done(s);
  }

  const SOUNDS = {
    step: () => noise(0.045, 0.09, 950, { q: 2.2 }),
    ui: () => tone(680, 0.05, 'sine', 0.09),
    deny: () => tone(200, 0.11, 'square', 0.07, { to: 150 }),
    sword: () => {
      noise(0.13, 0.18, 2800, { q: 0.7 });
      tone(2450, 0.045, 'square', 0.035);
    },
    hit: () => {
      noise(0.1, 0.16, 520, { type: 'lowpass' });
      tone(115, 0.12, 'square', 0.075, { to: 58 });
    },
    /* v6.55 — 치명타: 쨍한 금속음 + 낮은 한 방 (맞았다는 느낌을 한 번에) */
    crit: () => {
      noise(0.09, 0.2, 2900, { q: 0.7 });
      tone(1760, 0.06, 'square', 0.045, { to: 880 });
      tone(92, 0.18, 'square', 0.09, { to: 50 });
    },
    /* v6.55 — 큰 피해·필살기 타격: 낮게 깔리는 울림 + 먼지 소리 */
    heavy: () => {
      noise(0.16, 0.2, 360, { type: 'lowpass', to: 84 });
      tone(74, 0.2, 'sine', 0.1, { to: 42 });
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
    month: () => { tone(392, 0.14, 'sine', 0.06); tone(523, 0.2, 'sine', 0.06, { delay: 0.1 }); },
    /* v6.56 (2단계) — 손맛 3종
       uiTap: 단추를 누를 때의 아주 짧은 틱(다른 확인음과 겹쳐도 거슬리지 않게 작게)
       buildDone: 망치 한 방 + 오르는 두 음 (건설 완료)
       statUp: 내정 결과 수치가 오를 때의 밝은 두 음 */
    uiTap: () => { noise(0.022, 0.05, 2600, { q: 2.6 }); tone(1046, 0.026, 'sine', 0.04); },
    buildDone: () => {
      noise(0.085, 0.12, 1700, { q: 1.5 });
      tone(330, 0.05, 'square', 0.06, { to: 264 });
      tone(660, 0.09, 'triangle', 0.055, { delay: 0.075, to: 990 });
      tone(990, 0.13, 'triangle', 0.045, { delay: 0.145 });
    },
    statUp: () => {
      tone(784, 0.065, 'triangle', 0.05);
      tone(1046, 0.1, 'triangle', 0.045, { delay: 0.055, to: 1175 });
    },
    /* v6.21 — 긴급 파발 경보: 낮은 북 + 두 번 오르는 사이렌 */
    alarm: () => {
      noise(0.42, 0.15, 320, { type: 'lowpass', to: 110 });
      tone(150, 0.30, 'square', 0.10, { to: 210 });
      tone(150, 0.30, 'square', 0.10, { delay: 0.22, to: 210 });
      tone(196, 0.44, 'sawtooth', 0.05, { delay: 0.48, to: 262 });
    },
  };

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
      const f = SOUNDS[name];
      if (!f) return;
      const H = hub();
      if (H && H.throttled && H.throttled(name, name === 'step' ? 60 : 32)) return;
      try { f(); } catch (e) { /* audio must never break the game */ }
    },
    unlock() {
      if (unlocked) return;
      unlocked = true;
      const H = hub();
      if (H && H.resume) H.resume();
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
