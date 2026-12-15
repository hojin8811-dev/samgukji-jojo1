/* ══════════════════════════════════════════════════════════════
   v7.17 — al-office 전장 VFX 스프라이트 레이어 (그림만, 전투 수치 무관)
   · assets/vfx/ 의 CC0 스프라이트시트를 전장 캔버스(월드 좌표) 위에 프레임 애니메이션으로 얹는다.
   · battle.js 는 세 곳만 부른다 — addFx(효과가 생길 때) · update(시간) · draw(그리기).
   · [자동 결산]·총도독(headless)·SK.__sfxQuiet 에서는 아무것도 만들지 않는다(결산 속도·소리 무관).
   · 시트 규격은 al-office manifest.json 의 layout(cols·rows·cell) 그대로다.
   ══════════════════════════════════════════════════════════════ */
'use strict';
(function () {
  const SK = window.SK || (window.SK = {});
  if (SK.AloFx) return;

  /* 시트 목록 — row: 시트 안에서 쓸 줄(0부터), frames: 그 줄의 프레임 수 */
  const SHEETS = {
    slash: { src: 'assets/vfx/slash_classic.png', cw: 126, ch: 150, cols: 6, row: 0, frames: 6, fps: 24, scale: 1.05, py: 0.46 },
    thrust: { src: 'assets/vfx/slash_classic.png', cw: 126, ch: 150, cols: 6, row: 3, frames: 6, fps: 24, scale: 1.0, py: 0.46 },
    spark: { src: 'assets/vfx/hit_spark.png', cw: 32, ch: 32, cols: 7, row: 0, frames: 7, fps: 30, scale: 1.5, py: 0.44 },
    crit: { src: 'assets/vfx/crit_flash.png', cw: 96, ch: 96, cols: 8, row: 0, frames: 8, fps: 22, scale: 1.25, py: 0.44 },
    boom: { src: 'assets/vfx/explosion_big.png', cw: 128, ch: 128, cols: 12, row: 0, frames: 12, fps: 24, scale: 1.5, py: 0.5 },
    fire: { src: 'assets/vfx/fireball.png', cw: 64, ch: 64, cols: 7, row: 0, frames: 7, fps: 20, scale: 1.35, py: 0.46 },
    heal: { src: 'assets/vfx/heal_bubbles.png', cw: 100, ch: 100, cols: 8, row: 0, frames: 8, fps: 13, scale: 1.35, py: 0.55 },
    ring: { src: 'assets/vfx/levelup_ring.png', cw: 100, ch: 100, cols: 8, row: 0, frames: 8, fps: 15, scale: 1.35, py: 0.62 },
  };

  const imgs = {};
  const live = [];
  const MAX = 24;            // 한 화면에 동시에 사는 스프라이트 상한(프레임 드랍 방지)
  let count = 0;

  function image(sheet) {
    let im = imgs[sheet.src];
    if (im) return im;
    try {
      im = new Image();
      im.decoding = 'async';
      im.src = sheet.src;
      imgs[sheet.src] = im;
    } catch (e) { im = null; }
    return im;
  }

  function preload() { Object.keys(SHEETS).forEach((k) => image(SHEETS[k])); }

  function off() {
    /* 결산·관전 스킵 — 화면이 없으므로 만들지 않는다 */
    if (SK.__sfxQuiet) return true;
    if (SK.battleSkipping && SK.battleSkipping()) return true;
    return false;
  }

  /* key: SHEETS 키, x·y: 월드 좌표(px), opt: {flip, scale, py, alpha, speed, dy} */
  function spawn(key, x, y, opt) {
    const sh = SHEETS[key];
    if (!sh || off()) return null;
    if (count >= MAX) live.shift();
    const o = opt || {};
    const e = {
      key, sh, x: x, y: y, t: 0, frame: 0,
      scale: o.scale || sh.scale,
      flip: !!o.flip,
      alpha: o.alpha == null ? 1 : o.alpha,
      dy: o.dy || 0,
      speed: o.speed || 1,
      life: (sh.frames / sh.fps) * 1000,
    };
    image(sh);
    live.push(e);
    count = live.length;
    return e;
  }

  /* battle.js 의 addFx 가 만드는 효과에서 스프라이트를 고른다 */
  function fromFx(f) {
    if (!f) return;
    switch (f.kind) {
      case 'sweep': spawn('slash', f.x, f.y, { flip: (f.dir || 1) < 0 }); break;
      case 'thrust': spawn('thrust', f.x, f.y, { flip: (f.dir || 1) < 0 }); break;
      case 'spark': spawn('spark', f.x, f.y); break;
      case 'heal': spawn('heal', f.x, f.y - 6); break;
      case 'fire': spawn('fire', f.x, f.y); break;
      default: break;
    }
  }

  function update(dt) {
    if (!live.length) return;
    const ms = Math.max(0, Number(dt) || 0);
    for (let i = live.length - 1; i >= 0; i--) {
      const e = live[i];
      e.t += ms * e.speed;
      const per = 1000 / e.sh.fps;
      e.frame = Math.floor(e.t / per);
      if (e.frame >= e.sh.frames) live.splice(i, 1);
    }
    count = live.length;
  }

  function draw(ctx) {
    if (!ctx || !live.length) return;
    const smoothing = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;   // 도트 스프라이트를 또렷하게
    for (let i = 0; i < live.length; i++) {
      const e = live[i];
      const sh = e.sh;
      const im = imgs[sh.src];
      if (!im || !im.complete || !im.naturalWidth) continue;
      const fr = Math.min(sh.frames - 1, Math.max(0, e.frame));
      const sx = (fr % sh.cols) * sh.cw;
      const sy = (sh.row + Math.floor(fr / sh.cols)) * sh.ch;
      const w = sh.cw * e.scale, h = sh.ch * e.scale;
      ctx.save();
      ctx.globalAlpha = e.alpha;
      ctx.translate(e.x, e.y + e.dy);
      if (e.flip) ctx.scale(-1, 1);
      try {
        ctx.drawImage(im, sx, sy, sh.cw, sh.ch, -w / 2, -h / 2, w, h);
      } catch (err) { /* 한 프레임 실패는 넘긴다 */ }
      ctx.restore();
    }
    ctx.imageSmoothingEnabled = smoothing;
  }

  function clear() { live.length = 0; count = 0; }

  const API = { preload, spawn, fromFx, update, draw, clear,
    get size() { return live.length; },
    keys: () => live.map((e) => e.key),
    sheets: () => Object.keys(SHEETS),
    debug: () => ({ live: live.length, max: MAX, loaded: Object.keys(imgs).filter((k) => imgs[k] && imgs[k].complete && imgs[k].naturalWidth) }) };
  SK.AloFx = API;
  /* battle.js 는 window.SKAloFx 로 부른다(같은 객체를 두 이름으로 노출) */
  window.SKAloFx = API;
})();
