/* ══════════════════════════════════════════════════════════════
   오디오 허브 + 배경음 (v5.9 — 16비트 FM · 고전 SRPG 편곡)
   · AudioContext는 앱 전체에 하나만 (효과음·배경음이 같은 컨텍스트를 쓴다)
   · 배경음은 네 겹으로 편곡한다
       ① 리드   — 비브라토가 걸린 FM 피리/얼후 (2-op FM + LFO)
       ② 아르페지오 — 비파·고쟁 느낌의 뜯는 소리 (16분 화음 분산)
       ③ 패드   — 따뜻한 스트링 화음 (디튠 톱니 + 로우패스, 느린 어택)
       ④ 리듬   — 타고 북·스네어·심벌 노이즈
   · 짧은 잔향(4탭 딜레이 + 피드백) 버스를 따로 두어 깡통 소리를 없앤다
   · 테마(표지·내정·지도·야전·공성)마다 조성·템포·화음·북 강약이 다르고,
     화면이 바뀌면 크로스페이드로 갈아탄다
   · 미리 오프라인 렌더링한 루프 버퍼를 재생 → 스케줄 지터 없음
   ══════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';

  /* ───────────── 테마 악보 ─────────────
     s = 16분음표 칸(0..bars*16-1), m = MIDI 음, d = 길이(칸), v = 세기(0~1) */

  const THEMES = {
    /* 표지 — 장엄하고 느린 개막. 낮은 현과 북, 높은 피리 */
    title: {
      loop: true, tempo: 72, bars: 4, arpRate: 2, arpGain: 0.09, padGain: 0.15,
      chords: [
        { notes: [50, 57, 62], bass: 38 },   // Dm
        { notes: [46, 53, 58], bass: 34 },   // Bb
        { notes: [41, 48, 53], bass: 29 },   // F
        { notes: [45, 52, 57], bass: 33 },   // A
      ],
      lead: [
        { s: 0, m: 69, d: 3, v: 0.95 }, { s: 3, m: 74, d: 1, v: 0.85 },
        { s: 4, m: 72, d: 3, v: 0.9 }, { s: 7, m: 69, d: 1, v: 0.8 },
        { s: 8, m: 67, d: 4, v: 0.9 },
        { s: 12, m: 65, d: 2, v: 0.85 }, { s: 14, m: 62, d: 2, v: 0.8 },
        { s: 16, m: 65, d: 3, v: 0.9 }, { s: 19, m: 67, d: 1, v: 0.8 },
        { s: 20, m: 69, d: 6, v: 0.95 },
        { s: 26, m: 74, d: 2, v: 0.85 },
        { s: 28, m: 72, d: 4, v: 0.9 },
        { s: 32, m: 69, d: 3, v: 0.95 }, { s: 35, m: 72, d: 1, v: 0.85 },
        { s: 36, m: 74, d: 4, v: 0.95 }, { s: 40, m: 72, d: 2, v: 0.85 },
        { s: 42, m: 69, d: 2, v: 0.8 }, { s: 44, m: 65, d: 4, v: 0.85 },
        { s: 48, m: 67, d: 2, v: 0.85 }, { s: 50, m: 65, d: 2, v: 0.8 },
        { s: 52, m: 62, d: 4, v: 0.9 },
        { s: 56, m: 62, d: 3, v: 0.8 }, { s: 59, m: 69, d: 1, v: 0.75 },
        { s: 60, m: 74, d: 4, v: 0.9 },
      ],
      bass: [
        { s: 0, m: 38, d: 6, v: 0.9 }, { s: 6, m: 38, d: 2, v: 0.7 },
        { s: 8, m: 45, d: 4, v: 0.8 }, { s: 12, m: 43, d: 4, v: 0.8 },
        { s: 16, m: 34, d: 6, v: 0.9 }, { s: 22, m: 34, d: 2, v: 0.7 },
        { s: 24, m: 41, d: 4, v: 0.8 }, { s: 28, m: 38, d: 4, v: 0.8 },
        { s: 32, m: 29, d: 6, v: 0.9 }, { s: 38, m: 29, d: 2, v: 0.7 },
        { s: 40, m: 36, d: 4, v: 0.8 }, { s: 44, m: 33, d: 4, v: 0.8 },
        { s: 48, m: 33, d: 6, v: 0.9 }, { s: 54, m: 33, d: 2, v: 0.7 },
        { s: 56, m: 40, d: 4, v: 0.8 }, { s: 60, m: 38, d: 4, v: 0.85 },
      ],
      perc: [
        { s: 0, t: 'taiko', v: 0.95 }, { s: 0, t: 'cym', v: 0.55 },
        { s: 6, t: 'rim', v: 0.3 }, { s: 8, t: 'taiko', v: 0.7 },
        { s: 12, t: 'rim', v: 0.32 }, { s: 14, t: 'snare', v: 0.4 },
        { s: 16, t: 'taiko', v: 0.85 }, { s: 22, t: 'rim', v: 0.3 },
        { s: 24, t: 'taiko', v: 0.65 }, { s: 28, t: 'rim', v: 0.32 },
        { s: 30, t: 'snare', v: 0.42 },
        { s: 32, t: 'taiko', v: 0.95 }, { s: 32, t: 'cym', v: 0.5 },
        { s: 38, t: 'rim', v: 0.3 }, { s: 40, t: 'taiko', v: 0.7 },
        { s: 44, t: 'rim', v: 0.32 }, { s: 46, t: 'snare', v: 0.4 },
        { s: 48, t: 'taiko', v: 0.85 }, { s: 54, t: 'rim', v: 0.3 },
        { s: 56, t: 'taiko', v: 0.75 }, { s: 58, t: 'snare', v: 0.45 },
        { s: 60, t: 'taiko', v: 0.8 }, { s: 62, t: 'snare', v: 0.5 },
      ],
    },

    /* 내정 — 평온한 5음계. 고쟁 아르페지오와 부드러운 패드, 가벼운 북 */
    domestic: {
      loop: true, tempo: 84, bars: 4, arpRate: 2, arpGain: 0.13, padGain: 0.13,
      chords: [
        { notes: [55, 59, 62], bass: 43 },   // G
        { notes: [52, 59, 64], bass: 40 },   // Em
        { notes: [48, 55, 60], bass: 36 },   // C
        { notes: [50, 57, 62], bass: 38 },   // D
      ],
      lead: [
        { s: 0, m: 59, d: 2, v: 0.75 }, { s: 2, m: 62, d: 2, v: 0.7 },
        { s: 4, m: 64, d: 4, v: 0.8 }, { s: 8, m: 62, d: 2, v: 0.7 },
        { s: 10, m: 59, d: 2, v: 0.68 }, { s: 12, m: 57, d: 4, v: 0.72 },
        { s: 16, m: 55, d: 2, v: 0.72 }, { s: 18, m: 57, d: 2, v: 0.7 },
        { s: 20, m: 59, d: 4, v: 0.78 }, { s: 24, m: 62, d: 2, v: 0.7 },
        { s: 26, m: 64, d: 2, v: 0.72 }, { s: 28, m: 62, d: 4, v: 0.76 },
        { s: 32, m: 64, d: 2, v: 0.76 }, { s: 34, m: 67, d: 2, v: 0.74 },
        { s: 36, m: 69, d: 4, v: 0.8 }, { s: 40, m: 67, d: 2, v: 0.72 },
        { s: 42, m: 64, d: 2, v: 0.7 }, { s: 44, m: 62, d: 4, v: 0.74 },
        { s: 48, m: 59, d: 2, v: 0.72 }, { s: 50, m: 62, d: 2, v: 0.7 },
        { s: 52, m: 64, d: 2, v: 0.72 }, { s: 54, m: 62, d: 2, v: 0.68 },
        { s: 56, m: 59, d: 6, v: 0.7 },
      ],
      bass: [
        { s: 0, m: 43, d: 4, v: 0.72 }, { s: 4, m: 50, d: 4, v: 0.6 },
        { s: 8, m: 43, d: 4, v: 0.68 }, { s: 12, m: 55, d: 4, v: 0.6 },
        { s: 16, m: 40, d: 4, v: 0.72 }, { s: 20, m: 47, d: 4, v: 0.6 },
        { s: 24, m: 40, d: 4, v: 0.68 }, { s: 28, m: 52, d: 4, v: 0.6 },
        { s: 32, m: 36, d: 4, v: 0.72 }, { s: 36, m: 43, d: 4, v: 0.6 },
        { s: 40, m: 36, d: 4, v: 0.68 }, { s: 44, m: 48, d: 4, v: 0.6 },
        { s: 48, m: 38, d: 4, v: 0.72 }, { s: 52, m: 45, d: 4, v: 0.6 },
        { s: 56, m: 38, d: 4, v: 0.68 }, { s: 60, m: 50, d: 4, v: 0.62 },
      ],
      perc: [
        { s: 0, t: 'rim', v: 0.24 }, { s: 4, t: 'rim', v: 0.18 },
        { s: 8, t: 'rim', v: 0.26 }, { s: 12, t: 'rim', v: 0.18 },
        { s: 16, t: 'taiko', v: 0.32 }, { s: 20, t: 'rim', v: 0.18 },
        { s: 24, t: 'rim', v: 0.24 }, { s: 28, t: 'rim', v: 0.18 },
        { s: 32, t: 'rim', v: 0.26 }, { s: 36, t: 'rim', v: 0.18 },
        { s: 40, t: 'rim', v: 0.24 }, { s: 44, t: 'rim', v: 0.18 },
        { s: 48, t: 'taiko', v: 0.3 }, { s: 52, t: 'rim', v: 0.18 },
        { s: 56, t: 'rim', v: 0.24 }, { s: 60, t: 'rim', v: 0.2 },
      ],
    },

    /* 지도 — 천하를 내려다보는 행진곡. 낮은 현, 또렷한 북, 넓은 선율 */
    map: {
      loop: true, tempo: 96, bars: 4, arpRate: 4, arpGain: 0.07, padGain: 0.16,
      chords: [
        { notes: [45, 52, 57, 60], bass: 33 },   // Am
        { notes: [41, 48, 53, 57], bass: 29 },   // F
        { notes: [43, 50, 55, 59], bass: 31 },   // G
        { notes: [40, 47, 52, 56], bass: 28 },   // E
      ],
      lead: [
        { s: 0, m: 57, d: 4, v: 0.9 }, { s: 4, m: 60, d: 2, v: 0.82 },
        { s: 6, m: 62, d: 2, v: 0.84 }, { s: 8, m: 64, d: 5, v: 0.95 },
        { s: 13, m: 62, d: 3, v: 0.8 },
        { s: 16, m: 60, d: 4, v: 0.88 }, { s: 20, m: 57, d: 4, v: 0.82 },
        { s: 24, m: 55, d: 4, v: 0.84 }, { s: 28, m: 57, d: 4, v: 0.86 },
        { s: 32, m: 64, d: 4, v: 0.95 }, { s: 36, m: 67, d: 2, v: 0.86 },
        { s: 38, m: 69, d: 2, v: 0.88 }, { s: 40, m: 67, d: 6, v: 0.9 },
        { s: 46, m: 64, d: 2, v: 0.82 },
        { s: 48, m: 62, d: 4, v: 0.88 }, { s: 52, m: 60, d: 4, v: 0.84 },
        { s: 56, m: 57, d: 6, v: 0.9 }, { s: 62, m: 55, d: 2, v: 0.78 },
      ],
      bass: [
        { s: 0, m: 33, d: 2, v: 0.82 }, { s: 2, m: 45, d: 2, v: 0.62 },
        { s: 4, m: 33, d: 2, v: 0.78 }, { s: 6, m: 45, d: 2, v: 0.6 },
        { s: 8, m: 33, d: 2, v: 0.8 }, { s: 10, m: 45, d: 2, v: 0.6 },
        { s: 12, m: 31, d: 2, v: 0.72 }, { s: 14, m: 43, d: 2, v: 0.58 },
        { s: 16, m: 29, d: 2, v: 0.82 }, { s: 18, m: 41, d: 2, v: 0.6 },
        { s: 20, m: 29, d: 2, v: 0.78 }, { s: 22, m: 41, d: 2, v: 0.6 },
        { s: 24, m: 29, d: 2, v: 0.8 }, { s: 26, m: 41, d: 2, v: 0.6 },
        { s: 28, m: 28, d: 2, v: 0.72 }, { s: 30, m: 40, d: 2, v: 0.58 },
        { s: 32, m: 31, d: 2, v: 0.82 }, { s: 34, m: 43, d: 2, v: 0.62 },
        { s: 36, m: 31, d: 2, v: 0.78 }, { s: 38, m: 43, d: 2, v: 0.6 },
        { s: 40, m: 31, d: 2, v: 0.8 }, { s: 42, m: 43, d: 2, v: 0.6 },
        { s: 44, m: 36, d: 2, v: 0.72 }, { s: 46, m: 48, d: 2, v: 0.58 },
        { s: 48, m: 28, d: 2, v: 0.82 }, { s: 50, m: 40, d: 2, v: 0.6 },
        { s: 52, m: 28, d: 2, v: 0.78 }, { s: 54, m: 40, d: 2, v: 0.6 },
        { s: 56, m: 33, d: 2, v: 0.8 }, { s: 58, m: 45, d: 2, v: 0.6 },
        { s: 60, m: 31, d: 4, v: 0.78 },
      ],
      perc: [
        { s: 0, t: 'taiko', v: 0.95 }, { s: 0, t: 'cym', v: 0.5 },
        { s: 2, t: 'taiko', v: 0.5 }, { s: 4, t: 'snare', v: 0.42 },
        { s: 6, t: 'taiko', v: 0.62 }, { s: 8, t: 'snare', v: 0.5 },
        { s: 10, t: 'rim', v: 0.3 }, { s: 12, t: 'snare', v: 0.55 },
        { s: 14, t: 'snare', v: 0.6 },
        { s: 16, t: 'taiko', v: 0.9 }, { s: 18, t: 'taiko', v: 0.5 },
        { s: 20, t: 'snare', v: 0.42 }, { s: 22, t: 'taiko', v: 0.6 },
        { s: 24, t: 'snare', v: 0.5 }, { s: 26, t: 'rim', v: 0.3 },
        { s: 28, t: 'snare', v: 0.55 }, { s: 30, t: 'snare', v: 0.6 },
        { s: 32, t: 'taiko', v: 0.95 }, { s: 32, t: 'cym', v: 0.45 },
        { s: 34, t: 'taiko', v: 0.5 }, { s: 36, t: 'snare', v: 0.42 },
        { s: 38, t: 'taiko', v: 0.62 }, { s: 40, t: 'snare', v: 0.5 },
        { s: 42, t: 'rim', v: 0.3 }, { s: 44, t: 'snare', v: 0.55 },
        { s: 46, t: 'snare', v: 0.6 },
        { s: 48, t: 'taiko', v: 0.9 }, { s: 50, t: 'taiko', v: 0.5 },
        { s: 52, t: 'snare', v: 0.45 }, { s: 54, t: 'taiko', v: 0.62 },
        { s: 56, t: 'snare', v: 0.5 }, { s: 58, t: 'tom', v: 0.55 },
        { s: 60, t: 'snare', v: 0.6 }, { s: 62, t: 'snare', v: 0.68 },
      ],
    },

    /* 야전 — 빠른 박자, 질주하는 8분음표 선율과 몰아치는 북 */
    battle_field: {
      loop: true, tempo: 138, bars: 4, arpRate: 1, arpGain: 0.06, padGain: 0.1,
      chords: [
        { notes: [52, 59, 64], bass: 40 },   // Em
        { notes: [48, 55, 60], bass: 36 },   // C
        { notes: [50, 57, 62], bass: 38 },   // D
        { notes: [47, 54, 59], bass: 35 },   // B
      ],
      lead: [
        { s: 0, m: 64, d: 1, v: 0.9 }, { s: 1, m: 67, d: 1, v: 0.8 },
        { s: 2, m: 69, d: 1, v: 0.85 }, { s: 3, m: 71, d: 1, v: 0.9 },
        { s: 4, m: 69, d: 2, v: 0.88 }, { s: 6, m: 67, d: 2, v: 0.82 },
        { s: 8, m: 64, d: 1, v: 0.85 }, { s: 9, m: 62, d: 1, v: 0.78 },
        { s: 10, m: 64, d: 1, v: 0.82 }, { s: 11, m: 67, d: 1, v: 0.86 },
        { s: 12, m: 69, d: 4, v: 0.95 },
        { s: 16, m: 71, d: 2, v: 0.95 }, { s: 18, m: 69, d: 2, v: 0.88 },
        { s: 20, m: 67, d: 2, v: 0.85 }, { s: 22, m: 64, d: 2, v: 0.82 },
        { s: 24, m: 62, d: 1, v: 0.8 }, { s: 25, m: 64, d: 1, v: 0.82 },
        { s: 26, m: 67, d: 2, v: 0.86 }, { s: 28, m: 69, d: 4, v: 0.92 },
        { s: 32, m: 67, d: 1, v: 0.85 }, { s: 33, m: 69, d: 1, v: 0.88 },
        { s: 34, m: 71, d: 2, v: 0.95 }, { s: 36, m: 74, d: 2, v: 0.98 },
        { s: 38, m: 71, d: 2, v: 0.9 }, { s: 40, m: 69, d: 4, v: 0.92 },
        { s: 44, m: 67, d: 4, v: 0.88 },
        { s: 48, m: 64, d: 2, v: 0.9 }, { s: 50, m: 62, d: 2, v: 0.85 },
        { s: 52, m: 59, d: 4, v: 0.9 }, { s: 56, m: 64, d: 6, v: 0.95 },
        { s: 62, m: 67, d: 2, v: 0.85 },
      ],
      bass: [
        { s: 0, m: 40, d: 1, v: 0.8 }, { s: 2, m: 40, d: 1, v: 0.65 },
        { s: 4, m: 47, d: 1, v: 0.7 }, { s: 6, m: 40, d: 1, v: 0.65 },
        { s: 8, m: 40, d: 1, v: 0.8 }, { s: 10, m: 40, d: 1, v: 0.65 },
        { s: 12, m: 47, d: 1, v: 0.7 }, { s: 14, m: 45, d: 1, v: 0.62 },
        { s: 16, m: 36, d: 1, v: 0.8 }, { s: 18, m: 36, d: 1, v: 0.65 },
        { s: 20, m: 43, d: 1, v: 0.7 }, { s: 22, m: 36, d: 1, v: 0.65 },
        { s: 24, m: 36, d: 1, v: 0.8 }, { s: 26, m: 36, d: 1, v: 0.65 },
        { s: 28, m: 43, d: 1, v: 0.7 }, { s: 30, m: 41, d: 1, v: 0.62 },
        { s: 32, m: 38, d: 1, v: 0.8 }, { s: 34, m: 38, d: 1, v: 0.65 },
        { s: 36, m: 45, d: 1, v: 0.7 }, { s: 38, m: 38, d: 1, v: 0.65 },
        { s: 40, m: 38, d: 1, v: 0.8 }, { s: 42, m: 38, d: 1, v: 0.65 },
        { s: 44, m: 45, d: 1, v: 0.7 }, { s: 46, m: 43, d: 1, v: 0.62 },
        { s: 48, m: 35, d: 1, v: 0.82 }, { s: 50, m: 35, d: 1, v: 0.66 },
        { s: 52, m: 42, d: 1, v: 0.72 }, { s: 54, m: 35, d: 1, v: 0.66 },
        { s: 56, m: 35, d: 1, v: 0.82 }, { s: 58, m: 35, d: 1, v: 0.66 },
        { s: 60, m: 42, d: 1, v: 0.72 }, { s: 62, m: 40, d: 1, v: 0.7 },
      ],
      perc: [
        { s: 0, t: 'taiko', v: 0.95 }, { s: 0, t: 'cym', v: 0.5 },
        { s: 2, t: 'snare', v: 0.55 }, { s: 3, t: 'rim', v: 0.28 },
        { s: 4, t: 'taiko', v: 0.72 }, { s: 6, t: 'snare', v: 0.55 },
        { s: 8, t: 'taiko', v: 0.9 }, { s: 10, t: 'snare', v: 0.5 },
        { s: 11, t: 'rim', v: 0.28 }, { s: 12, t: 'taiko', v: 0.68 },
        { s: 14, t: 'snare', v: 0.6 }, { s: 15, t: 'snare', v: 0.5 },
        { s: 16, t: 'taiko', v: 0.95 }, { s: 18, t: 'snare', v: 0.55 },
        { s: 19, t: 'rim', v: 0.28 }, { s: 20, t: 'taiko', v: 0.72 },
        { s: 22, t: 'snare', v: 0.55 }, { s: 24, t: 'taiko', v: 0.9 },
        { s: 26, t: 'snare', v: 0.5 }, { s: 27, t: 'rim', v: 0.28 },
        { s: 28, t: 'taiko', v: 0.68 }, { s: 30, t: 'snare', v: 0.62 },
        { s: 31, t: 'snare', v: 0.52 },
        { s: 32, t: 'taiko', v: 0.95 }, { s: 32, t: 'cym', v: 0.45 },
        { s: 34, t: 'snare', v: 0.55 }, { s: 35, t: 'rim', v: 0.28 },
        { s: 36, t: 'taiko', v: 0.72 }, { s: 38, t: 'snare', v: 0.55 },
        { s: 40, t: 'taiko', v: 0.9 }, { s: 42, t: 'snare', v: 0.5 },
        { s: 43, t: 'rim', v: 0.28 }, { s: 44, t: 'tom', v: 0.6 },
        { s: 46, t: 'snare', v: 0.62 }, { s: 47, t: 'snare', v: 0.52 },
        { s: 48, t: 'taiko', v: 0.95 }, { s: 50, t: 'snare', v: 0.55 },
        { s: 51, t: 'rim', v: 0.28 }, { s: 52, t: 'taiko', v: 0.72 },
        { s: 54, t: 'snare', v: 0.55 }, { s: 56, t: 'taiko', v: 0.92 },
        { s: 58, t: 'tom', v: 0.6 }, { s: 59, t: 'tom', v: 0.55 },
        { s: 60, t: 'snare', v: 0.62 }, { s: 62, t: 'snare', v: 0.7 },
      ],
    },

    /* 공성전 — 더 빠르고 긴장된 단조. 낮은 드론과 쉬지 않는 북 */
    battle_siege: {
      loop: true, tempo: 148, bars: 4, arpRate: 1, arpGain: 0.055, padGain: 0.13,
      drone: 33,
      chords: [
        { notes: [45, 52, 57], bass: 33 },   // Am
        { notes: [41, 48, 53], bass: 29 },   // F
        { notes: [40, 47, 52], bass: 28 },   // E
        { notes: [45, 52, 57], bass: 33 },   // Am
      ],
      lead: [
        { s: 0, m: 69, d: 1, v: 0.95 }, { s: 1, m: 72, d: 1, v: 0.85 },
        { s: 2, m: 71, d: 1, v: 0.88 }, { s: 3, m: 69, d: 1, v: 0.82 },
        { s: 4, m: 64, d: 2, v: 0.9 }, { s: 6, m: 65, d: 2, v: 0.88 },
        { s: 8, m: 64, d: 1, v: 0.86 }, { s: 9, m: 62, d: 1, v: 0.8 },
        { s: 10, m: 64, d: 1, v: 0.84 }, { s: 11, m: 65, d: 1, v: 0.88 },
        { s: 12, m: 69, d: 4, v: 0.96 },
        { s: 16, m: 69, d: 1, v: 0.95 }, { s: 17, m: 72, d: 1, v: 0.85 },
        { s: 18, m: 74, d: 2, v: 0.95 }, { s: 20, m: 72, d: 2, v: 0.9 },
        { s: 22, m: 71, d: 2, v: 0.86 }, { s: 24, m: 69, d: 2, v: 0.88 },
        { s: 26, m: 71, d: 2, v: 0.85 }, { s: 28, m: 72, d: 4, v: 0.95 },
        { s: 32, m: 65, d: 2, v: 0.9 }, { s: 34, m: 64, d: 2, v: 0.86 },
        { s: 36, m: 62, d: 2, v: 0.88 }, { s: 38, m: 64, d: 2, v: 0.9 },
        { s: 40, m: 69, d: 4, v: 0.96 }, { s: 44, m: 68, d: 4, v: 0.94 },
        { s: 48, m: 69, d: 2, v: 0.95 }, { s: 50, m: 71, d: 2, v: 0.9 },
        { s: 52, m: 72, d: 2, v: 0.92 }, { s: 54, m: 71, d: 2, v: 0.88 },
        { s: 56, m: 69, d: 6, v: 0.96 }, { s: 62, m: 64, d: 2, v: 0.85 },
      ],
      bass: [
        { s: 0, m: 33, d: 1, v: 0.9 }, { s: 1, m: 33, d: 1, v: 0.6 },
        { s: 2, m: 45, d: 1, v: 0.72 }, { s: 3, m: 33, d: 1, v: 0.6 },
        { s: 4, m: 33, d: 1, v: 0.86 }, { s: 5, m: 33, d: 1, v: 0.6 },
        { s: 6, m: 45, d: 1, v: 0.72 }, { s: 7, m: 40, d: 1, v: 0.62 },
        { s: 8, m: 33, d: 1, v: 0.9 }, { s: 9, m: 33, d: 1, v: 0.6 },
        { s: 10, m: 45, d: 1, v: 0.72 }, { s: 11, m: 33, d: 1, v: 0.6 },
        { s: 12, m: 40, d: 1, v: 0.82 }, { s: 13, m: 40, d: 1, v: 0.6 },
        { s: 14, m: 47, d: 2, v: 0.72 },
        { s: 16, m: 29, d: 1, v: 0.9 }, { s: 17, m: 29, d: 1, v: 0.6 },
        { s: 18, m: 41, d: 1, v: 0.72 }, { s: 19, m: 29, d: 1, v: 0.6 },
        { s: 20, m: 29, d: 1, v: 0.86 }, { s: 21, m: 29, d: 1, v: 0.6 },
        { s: 22, m: 41, d: 1, v: 0.72 }, { s: 23, m: 36, d: 1, v: 0.62 },
        { s: 24, m: 29, d: 1, v: 0.9 }, { s: 25, m: 29, d: 1, v: 0.6 },
        { s: 26, m: 41, d: 1, v: 0.72 }, { s: 27, m: 29, d: 1, v: 0.6 },
        { s: 28, m: 36, d: 1, v: 0.82 }, { s: 29, m: 36, d: 1, v: 0.6 },
        { s: 30, m: 43, d: 2, v: 0.72 },
        { s: 32, m: 28, d: 1, v: 0.9 }, { s: 33, m: 28, d: 1, v: 0.6 },
        { s: 34, m: 40, d: 1, v: 0.72 }, { s: 35, m: 28, d: 1, v: 0.6 },
        { s: 36, m: 28, d: 1, v: 0.86 }, { s: 37, m: 28, d: 1, v: 0.6 },
        { s: 38, m: 40, d: 1, v: 0.72 }, { s: 39, m: 35, d: 1, v: 0.62 },
        { s: 40, m: 28, d: 1, v: 0.9 }, { s: 41, m: 28, d: 1, v: 0.6 },
        { s: 42, m: 40, d: 1, v: 0.72 }, { s: 43, m: 28, d: 1, v: 0.6 },
        { s: 44, m: 35, d: 1, v: 0.82 }, { s: 45, m: 35, d: 1, v: 0.6 },
        { s: 46, m: 47, d: 2, v: 0.72 },
        { s: 48, m: 33, d: 1, v: 0.92 }, { s: 49, m: 33, d: 1, v: 0.62 },
        { s: 50, m: 45, d: 1, v: 0.74 }, { s: 51, m: 33, d: 1, v: 0.62 },
        { s: 52, m: 33, d: 1, v: 0.88 }, { s: 53, m: 33, d: 1, v: 0.62 },
        { s: 54, m: 45, d: 1, v: 0.74 }, { s: 55, m: 40, d: 1, v: 0.64 },
        { s: 56, m: 33, d: 1, v: 0.92 }, { s: 57, m: 33, d: 1, v: 0.62 },
        { s: 58, m: 45, d: 1, v: 0.74 }, { s: 59, m: 33, d: 1, v: 0.62 },
        { s: 60, m: 40, d: 4, v: 0.84 },
      ],
      perc: [
        { s: 0, t: 'taiko', v: 1 }, { s: 0, t: 'cym', v: 0.6 },
        { s: 1, t: 'snare', v: 0.4 }, { s: 2, t: 'snare', v: 0.55 },
        { s: 3, t: 'rim', v: 0.3 }, { s: 4, t: 'taiko', v: 0.8 },
        { s: 5, t: 'snare', v: 0.4 }, { s: 6, t: 'snare', v: 0.6 },
        { s: 7, t: 'tom', v: 0.5 }, { s: 8, t: 'taiko', v: 0.95 },
        { s: 9, t: 'snare', v: 0.4 }, { s: 10, t: 'snare', v: 0.55 },
        { s: 11, t: 'rim', v: 0.3 }, { s: 12, t: 'taiko', v: 0.75 },
        { s: 13, t: 'snare', v: 0.45 }, { s: 14, t: 'snare', v: 0.65 },
        { s: 15, t: 'snare', v: 0.55 },
        { s: 16, t: 'taiko', v: 1 }, { s: 16, t: 'cym', v: 0.55 },
        { s: 17, t: 'snare', v: 0.4 }, { s: 18, t: 'snare', v: 0.55 },
        { s: 19, t: 'rim', v: 0.3 }, { s: 20, t: 'taiko', v: 0.8 },
        { s: 21, t: 'snare', v: 0.4 }, { s: 22, t: 'snare', v: 0.6 },
        { s: 23, t: 'tom', v: 0.5 }, { s: 24, t: 'taiko', v: 0.95 },
        { s: 25, t: 'snare', v: 0.4 }, { s: 26, t: 'snare', v: 0.55 },
        { s: 27, t: 'rim', v: 0.3 }, { s: 28, t: 'taiko', v: 0.75 },
        { s: 29, t: 'snare', v: 0.45 }, { s: 30, t: 'snare', v: 0.68 },
        { s: 31, t: 'snare', v: 0.6 },
        { s: 32, t: 'taiko', v: 1 }, { s: 32, t: 'cym', v: 0.5 },
        { s: 33, t: 'snare', v: 0.4 }, { s: 34, t: 'snare', v: 0.55 },
        { s: 35, t: 'rim', v: 0.3 }, { s: 36, t: 'taiko', v: 0.8 },
        { s: 37, t: 'snare', v: 0.4 }, { s: 38, t: 'snare', v: 0.6 },
        { s: 39, t: 'tom', v: 0.5 }, { s: 40, t: 'taiko', v: 0.95 },
        { s: 41, t: 'snare', v: 0.4 }, { s: 42, t: 'snare', v: 0.55 },
        { s: 43, t: 'rim', v: 0.3 }, { s: 44, t: 'tom', v: 0.62 },
        { s: 45, t: 'tom', v: 0.58 }, { s: 46, t: 'snare', v: 0.68 },
        { s: 47, t: 'snare', v: 0.62 },
        { s: 48, t: 'taiko', v: 1 }, { s: 48, t: 'cym', v: 0.6 },
        { s: 49, t: 'snare', v: 0.42 }, { s: 50, t: 'snare', v: 0.58 },
        { s: 51, t: 'rim', v: 0.3 }, { s: 52, t: 'taiko', v: 0.85 },
        { s: 53, t: 'snare', v: 0.42 }, { s: 54, t: 'snare', v: 0.6 },
        { s: 55, t: 'tom', v: 0.52 }, { s: 56, t: 'taiko', v: 0.98 },
        { s: 57, t: 'snare', v: 0.45 }, { s: 58, t: 'snare', v: 0.6 },
        { s: 59, t: 'tom', v: 0.55 }, { s: 60, t: 'taiko', v: 0.9 },
        { s: 61, t: 'snare', v: 0.55 }, { s: 62, t: 'snare', v: 0.7 },
        { s: 63, t: 'cym', v: 0.5 },
      ],
    },

    /* 패배 — 짧게 가라앉는 곡 (한 번만) */
    defeat: {
      loop: false, tempo: 88, bars: 2, arpRate: 4, arpGain: 0.07, padGain: 0.15,
      chords: [
        { notes: [45, 52, 57], bass: 33 },   // Am
        { notes: [41, 48, 53], bass: 29 },   // F
      ],
      lead: [
        { s: 0, m: 69, d: 2, v: 0.85 }, { s: 2, m: 67, d: 2, v: 0.78 },
        { s: 4, m: 65, d: 2, v: 0.76 }, { s: 6, m: 64, d: 2, v: 0.74 },
        { s: 8, m: 62, d: 4, v: 0.78 }, { s: 12, m: 60, d: 4, v: 0.72 },
        { s: 16, m: 57, d: 3, v: 0.7 }, { s: 19, m: 55, d: 1, v: 0.62 },
        { s: 20, m: 57, d: 8, v: 0.7 },
      ],
      bass: [
        { s: 0, m: 33, d: 4, v: 0.8 }, { s: 4, m: 45, d: 4, v: 0.66 },
        { s: 8, m: 41, d: 4, v: 0.76 }, { s: 12, m: 40, d: 4, v: 0.66 },
        { s: 16, m: 29, d: 6, v: 0.78 }, { s: 22, m: 36, d: 4, v: 0.62 },
        { s: 26, m: 33, d: 6, v: 0.7 },
      ],
      perc: [
        { s: 0, t: 'taiko', v: 0.8 }, { s: 0, t: 'cym', v: 0.4 },
        { s: 8, t: 'taiko', v: 0.6 }, { s: 16, t: 'tom', v: 0.55 },
        { s: 20, t: 'tom', v: 0.5 }, { s: 24, t: 'taiko', v: 0.7 },
        { s: 24, t: 'cym', v: 0.45 },
      ],
    },

    /* 승리 — 한 번만 울리는 개선가 */
    victory: {
      loop: false, tempo: 120, bars: 2, arpRate: 2, arpGain: 0.1, padGain: 0.16,
      chords: [
        { notes: [48, 55, 60], bass: 36 },   // C
        { notes: [41, 48, 53], bass: 29 },   // F
      ],
      lead: [
        { s: 0, m: 60, d: 1, v: 0.95 }, { s: 1, m: 64, d: 1, v: 0.9 },
        { s: 2, m: 67, d: 1, v: 0.95 }, { s: 3, m: 72, d: 1, v: 1 },
        { s: 4, m: 67, d: 2, v: 0.9 }, { s: 6, m: 69, d: 2, v: 0.9 },
        { s: 8, m: 67, d: 2, v: 0.88 }, { s: 10, m: 64, d: 2, v: 0.86 },
        { s: 12, m: 62, d: 4, v: 0.9 },
        { s: 16, m: 60, d: 1, v: 0.95 }, { s: 17, m: 64, d: 1, v: 0.92 },
        { s: 18, m: 67, d: 1, v: 0.95 }, { s: 19, m: 72, d: 1, v: 1 },
        { s: 20, m: 76, d: 4, v: 1 }, { s: 24, m: 72, d: 2, v: 0.9 },
        { s: 26, m: 67, d: 6, v: 0.95 },
      ],
      bass: [
        { s: 0, m: 36, d: 4, v: 0.85 }, { s: 4, m: 43, d: 4, v: 0.7 },
        { s: 8, m: 36, d: 4, v: 0.8 }, { s: 12, m: 43, d: 4, v: 0.7 },
        { s: 16, m: 29, d: 4, v: 0.85 }, { s: 20, m: 36, d: 4, v: 0.7 },
        { s: 24, m: 48, d: 8, v: 0.8 },
      ],
      perc: [
        { s: 0, t: 'taiko', v: 1 }, { s: 0, t: 'cym', v: 0.65 },
        { s: 4, t: 'snare', v: 0.5 }, { s: 8, t: 'taiko', v: 0.8 },
        { s: 12, t: 'snare', v: 0.55 },
        { s: 16, t: 'taiko', v: 1 }, { s: 16, t: 'cym', v: 0.6 },
        { s: 20, t: 'snare', v: 0.5 }, { s: 24, t: 'taiko', v: 0.95 },
        { s: 24, t: 'cym', v: 0.55 },
      ],
    },
  };

  const STEPS_PER_BAR = 16;
  const MASTER_VOLUME = 0.75;
  /* v6.93 — 배경음이 폰 스피커에서 묻히지 않게 올린다 (0.4 → 0.55 · mp3 0.42 → 0.60).
     효과음(1.6)이 우선이고, 배경음은 공용 컴프레서를 지나 겹쳐도 찌그러지지 않는다 */
  const MUSIC_VOLUME = 0.55;
  /* v6.83 — 폰 스피커에서도 눌리는 느낌이 나도록 효과음 버스 게인을 올리고,
     버스 끝에 빠른 리미터를 두어 겹쳐도 찢어지지 않게 받쳐 준다 */
  const SFX_VOLUME = 1.6;
  const FADE_SEC = 1.15;      /* 화면 전환 크로스페이드 */

  /* ══════════════════════════════════════════════════════════════
     v7.24 — 🔊 볼륨 설정 (효과음 · 터치음 · 배경음)
     · 제보: 기계음(합성음)·터치음이 기본으로 너무 크다 → 기본값을 낮추고 설정에서 직접 조절.
     · 값은 0~100(%), localStorage 'samgukji-jojo-vol' 에 저장·복원한다.
       기존 음소거('samgukji-jojo-sound' = 'off')와는 따로 동작한다(음소거면 master 0).
     · 기본값: 효과음 60 · 터치음 35 · 배경음 100(= v6.93 값 그대로).
     · 배율 기준: 효과음/터치음 100 = SFX_VOLUME(1.6) · 배경음 100 = MUSIC_VOLUME/MP3_VOLUME.
     ══════════════════════════════════════════════════════════════ */
  const VOL_KEY = 'samgukji-jojo-vol';
  const VOL_DEFAULT = { sfx: 60, touch: 35, bgm: 100 };
  function volNum(v, d) {
    const n = Number(v);
    if (!isFinite(n)) return d;
    return Math.max(0, Math.min(100, Math.round(n)));
  }
  const vol = (function () {
    const out = { sfx: VOL_DEFAULT.sfx, touch: VOL_DEFAULT.touch, bgm: VOL_DEFAULT.bgm };
    try {
      const raw = JSON.parse(global.localStorage.getItem(VOL_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        out.sfx = volNum(raw.sfx, out.sfx);
        out.touch = volNum(raw.touch, out.touch);
        out.bgm = volNum(raw.bgm, out.bgm);
      }
    } catch (e) { /* 막힌 브라우저·옛 저장값은 기본값 */ }
    return out;
  })();
  function saveVolumes() { try { global.localStorage.setItem(VOL_KEY, JSON.stringify(vol)); } catch (e) { /* ignore */ } }
  function getVolumes() { return { sfx: vol.sfx, touch: vol.touch, bgm: vol.bgm }; }
  function applyVolumes() {
    const ctx = hub.ctx;
    if (ctx && hub.sfxBus) hub.sfxBus.gain.value = SFX_VOLUME * (vol.sfx / 100);
    if (ctx && hub.touchBus) hub.touchBus.gain.value = SFX_VOLUME * (vol.touch / 100);
    if (ctx && hub.musicBus) hub.musicBus.gain.value = MUSIC_VOLUME * (vol.bgm / 100);
    if (ctx && mp3st.bus) mp3st.bus.gain.value = MP3_VOLUME * (vol.bgm / 100);
  }
  function setVolume(kind, v) {
    if (!(kind in VOL_DEFAULT)) return getVolumes();
    vol[kind] = volNum(v, vol[kind]);
    saveVolumes();
    applyVolumes();
    return getVolumes();
  }

  const hub = {
    ctx: null, comp: null, master: null, musicBus: null, sfxBus: null, touchBus: null, sfxLimit: null, noise: null,
    muted: false, voices: 0, maxVoices: 40, hidden: false, lastPlay: {},
  };

  function ensure() {
    if (hub.ctx) return hub.ctx;
    const AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    try {
      const ctx = new AC();
      hub.ctx = ctx;
      const comp = ctx.createDynamicsCompressor();
      /* v6.83 — 임계 −18/비 5로 눌려 효과음이 작아지던 것을 풀었다(−10/3).
         배경음·효과음 모두 이 컴프레서를 지나므로 함께 겹쳐도 찢어지지 않는다 */
      comp.threshold.value = -10; comp.knee.value = 10; comp.ratio.value = 3;
      comp.attack.value = 0.008; comp.release.value = 0.24;
      hub.comp = comp;

      const master = ctx.createGain();
      master.gain.value = hub.muted ? 0 : MASTER_VOLUME;
      hub.master = master;

      const musicBus = ctx.createGain();
      musicBus.gain.value = MUSIC_VOLUME * (vol.bgm / 100);
      hub.musicBus = musicBus;

      const sfxBus = ctx.createGain();
      sfxBus.gain.value = SFX_VOLUME * (vol.sfx / 100);
      hub.sfxBus = sfxBus;

      /* v7.24 — 터치음(단추 틱·확인음) 전용 버스: 효과음과 따로 조절한다 */
      const touchBus = ctx.createGain();
      touchBus.gain.value = SFX_VOLUME * (vol.touch / 100);
      hub.touchBus = touchBus;

      /* v6.83 — 효과음 전용 리미터: 큰 타격음이 겹쳐도 −2dB 위로는 올라가지 않는다 */
      const sfxLimit = ctx.createDynamicsCompressor();
      sfxLimit.threshold.value = -2; sfxLimit.knee.value = 0; sfxLimit.ratio.value = 20;
      sfxLimit.attack.value = 0.002; sfxLimit.release.value = 0.12;
      hub.sfxLimit = sfxLimit;

      comp.connect(master);
      master.connect(ctx.destination);
      musicBus.connect(comp);
      sfxBus.connect(sfxLimit);
      touchBus.connect(sfxLimit);
      sfxLimit.connect(comp);

      const len = Math.floor(ctx.sampleRate * 0.5);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      hub.noise = buf;

      bindVisibility();
      return ctx;
    } catch (e) {
      hub.ctx = null;
      return null;
    }
  }

  function resume() {
    const ctx = ensure();
    if (!ctx) return Promise.resolve();
    if (ctx.state === 'suspended') return ctx.resume().catch(() => {});
    return Promise.resolve();
  }

  function bindVisibility() {
    if (typeof document === 'undefined') return;
    document.addEventListener('visibilitychange', () => {
      const ctx = hub.ctx;
      if (!ctx) return;
      if (document.hidden) {
        hub.hidden = true;
        stopAllSources();
        mp3PauseAll();
        if (ctx.state === 'running') { try { ctx.suspend(); } catch (e) { /* ignore */ } }
      } else {
        hub.hidden = false;
        resume().then(() => {
          mp3Resume(0.45);
          if (playing && currentTheme && !chans.length && !mp3Live(currentTheme)
            && !(TRACK_OF[currentTheme] && !mp3st.failed[TRACK_OF[currentTheme]])) {
            startTheme(currentTheme, 0.45);
          }
        });
      }
    });
  }

  /* ══════════════════════════════════════════════════════════════
     v6.83 — 실제 음원(MP3) BGM
     · assets/bgm/title.mp3  → 표지 · 내정 · 천하 지도 (한 곡이 끊기지 않고 이어진다)
     · assets/bgm/battle.mp3 → 전장 · 공성전 (일기토도 전장 위에서 열린다)
     · HTMLAudioElement(loop) → MediaElementSource → 트랙 게인으로 크로스페이드.
       효과음과 같은 컴프레서를 지나므로 둘이 겹쳐도 찢어지지 않는다.
     · 음원을 못 받았을 때(404·디코드 실패·8초 안에 준비 안 됨)에만 합성 BGM 으로 폴백한다.
     ══════════════════════════════════════════════════════════════ */
  const MP3_VOLUME = 0.60;      /* v6.93 — 음원 BGM 볼륨 상향(0.42 → 0.60). 효과음(1.6)보다 낮게 두어 대사·타격음을 가리지 않는다 */
  /* v7.17 — al-office 동양풍 BGM(OGG, 자체 생성·CC0 · 80kbps 30초 루프)으로 교체.
     · 표지·내정·지도 = assets/bgm/bgm_oriental_strategy.ogg
     · 전장·공성 = assets/bgm/bgm_battle_tense.ogg
     · 승리 징글 = assets/bgm/bgm_victory_fanfare.ogg (한 번만 재생, 실패하면 예전 합성 징글) */
  const MP3_SRC = {
    title: 'assets/bgm/bgm_oriental_strategy.ogg',
    battle: 'assets/bgm/bgm_battle_tense.ogg',
    cover: 'assets/bgm/title_pop_v744.mp3',   /* v7.44 — 표지 전용 */
    fanfare: 'assets/bgm/bgm_victory_fanfare.ogg',
  };
  const TRACK_OF = {
    title: 'cover', domestic: 'title', map: 'title',
    battle_field: 'battle', battle_siege: 'battle',
  };
  const mp3s = { title: null, cover: null, battle: null, fanfare: null };
  const mp3st = { bus: null, cur: null, failed: {} };

  function mp3Bus() {
    const ctx = hub.ctx;
    if (!ctx) return null;
    if (mp3st.bus) return mp3st.bus;
    const g = ctx.createGain();
    g.gain.value = MP3_VOLUME * (vol.bgm / 100);
    g.connect(hub.comp || hub.master || ctx.destination);
    mp3st.bus = g;
    return g;
  }

  function fadeGain(t, target, sec) {
    const ctx = hub.ctx;
    if (!t || !t.gain || !ctx) return;
    const g = t.gain.gain;
    const now = ctx.currentTime;
    try {
      g.cancelScheduledValues(now);
      g.setValueAtTime(Math.max(0.0001, g.value), now);
      g.linearRampToValueAtTime(Math.max(0.0001, target), now + Math.max(0.05, sec));
    } catch (e) { try { g.value = target; } catch (e2) { /* ignore */ } }
  }

  function mp3Track(name) {
    if (mp3s[name]) return mp3s[name];
    const ctx = hub.ctx, bus = mp3Bus();
    if (!ctx || !bus || !MP3_SRC[name] || mp3st.failed[name]) return null;
    const t = { name, el: null, gain: null, node: null, ready: false, failed: false, want: false, fade: 0.9 };
    let el;
    try { el = new Audio(); } catch (e) { mp3st.failed[name] = 'audio'; return null; }
    el.src = MP3_SRC[name];
    el.loop = true;
    el.preload = 'auto';
    try { el.setAttribute('playsinline', ''); } catch (e) { /* ignore */ }
    el.addEventListener('canplay', () => { t.ready = true; onTrackReady(t); });
    el.addEventListener('error', () => { mp3Fail(t, 'load'); });
    const gain = ctx.createGain();
    gain.gain.value = 0.0001;
    gain.connect(bus);
    try {
      const node = ctx.createMediaElementSource(el);
      node.connect(gain);
      t.node = node;
    } catch (e) {
      mp3st.failed[name] = 'media';
      return null;
    }
    t.el = el; t.gain = gain;
    mp3s[name] = t;
    try { el.load(); } catch (e) { /* ignore */ }
    /* 8초 안에 준비되지 않으면(느린 망·말없는 실패) 합성 BGM 으로 넘긴다 */
    t.timer = setTimeout(() => { if (!t.ready && !t.failed) mp3Fail(t, 'timeout'); }, 8000);
    return t;
  }

  function mp3Want(name, fade) {
    const t = mp3Track(name);
    if (!t) return false;
    t.want = true;
    t.fade = fade == null ? 0.9 : fade;
    if (t.ready) mp3Start(name, t.fade);
    return true;
  }

  function onTrackReady(t) {
    if (!t) return;
    clearTimeout(t.timer);
    if (t.failed) return;
    if (t.want && playing && currentTheme && TRACK_OF[currentTheme] === t.name) mp3Start(t.name, t.fade);
  }

  function mp3Start(name, fadeSec) {
    const t = mp3s[name];
    const ctx = hub.ctx;
    if (!t || !t.el || !ctx || t.failed || hub.hidden) return false;
    const fade = Math.max(0.12, fadeSec == null ? FADE_SEC : fadeSec);
    /* 다른 트랙은 같은 시간 동안 빠지고, 끝나면 멈춘다 */
    Object.keys(mp3s).forEach((k) => {
      if (k === name) return;
      const o = mp3s[k];
      if (!o || !o.gain) return;
      fadeGain(o, 0.0001, fade);
      clearTimeout(o.pauseT);
      o.pauseT = setTimeout(() => {
        if (mp3st.cur !== k && o.el) { try { o.el.pause(); } catch (e) { /* ignore */ } }
      }, (fade + 0.25) * 1000);
    });
    t.want = true;
    if (t.el.paused) {
      const p = t.el.play();
      if (p && p.catch) p.catch(() => {
        /* 자동재생 차단 — 첫 터치·클릭에서 다시 시작하며 그때 페이드인한다 */
        if (mp3st.cur === name) fadeGain(t, 0.0001, 0.08);
      });
    }
    fadeGain(t, 1, mp3st.cur === name ? 0.25 : fade);
    mp3st.cur = name;
    prewarm(true);
    return true;
  }

  function mp3Fail(t, why) {
    if (!t || t.failed) return;
    t.failed = true;
    t.want = false;
    clearTimeout(t.timer);
    mp3st.failed[t.name] = why || 'error';
    try { if (t.el) { t.el.pause(); t.el.removeAttribute('src'); t.el.load(); } } catch (e) { /* ignore */ }
    fadeGain(t, 0.0001, 0.2);
    const wasCur = mp3st.cur === t.name;
    if (wasCur) mp3st.cur = null;
    /* 그 화면을 지금 원하고 있었다면 이때부터 합성 BGM 이 맡는다 */
    if (wasCur && playing && currentTheme && TRACK_OF[currentTheme] === t.name) {
      playSynth(currentTheme, 0.4);
    }
  }

  /* v7.17 — 승리 팡파르 한 번 재생 (경량 음원). 준비된 음원이 없으면 false → 합성 징글로 넘어간다 */
  function mp3Fanfare() {
    if (mp3st.failed.fanfare) return false;
    const t = mp3Track('fanfare');
    if (!t || t.failed || !t.ready || !t.el) return false;
    /* v7.30 — ④ 이미 흐르는 팡파르는 **처음부터 다시 틀지 않는다**.
       예전에는 결과 창에서 같은 요청이 한 번 더 들어오면 `currentTime = 0` 으로 되감아
       승리 카드의 BGM 이 매번 처음부터 다시 났다. 이제 흐르는 중이면 그대로 이어 간다
       (끝났거나 멈춘 상태에서 새 승리가 났을 때만 처음부터). */
    if (mp3st.cur === 'fanfare' && !t.el.paused && !t.el.ended) return true;
    if (mp3st.cur && mp3st.cur !== 'fanfare') mp3Duck(0.35);
    if (t.el.ended || t.el.paused) { try { t.el.currentTime = 0; } catch (e) { /* ignore */ } }
    t.el.loop = false;
    return mp3Start('fanfare', 0.18);
  }

  function mp3Live(themeName) {
    const tr = TRACK_OF[themeName];
    if (!tr) return false;
    const t = mp3s[tr];
    return !!(mp3st.cur === tr && t && t.el && !t.failed && !t.el.paused && !t.el.ended);
  }

  function mp3PauseAll() {
    Object.keys(mp3s).forEach((k) => {
      const o = mp3s[k];
      if (o && o.el && !o.el.paused) { try { o.el.pause(); } catch (e) { /* ignore */ } }
    });
  }

  function mp3Resume(fadeSec) {
    const cur = mp3st.cur;
    if (!cur) return;
    const t = mp3s[cur];
    if (!t || !t.el || t.failed || hub.hidden) return;
    if (t.el.paused) {
      const p = t.el.play();
      if (p && p.catch) p.catch(() => { /* ignore */ });
    }
    fadeGain(t, 1, fadeSec == null ? 0.4 : fadeSec);
  }

  /* 승리·패배 징글처럼 합성 BGM 이 맡는 순간 — 음원은 잠깐 빠지고 멈춘다 */
  function mp3Duck(fadeSec) {
    const cur = mp3st.cur;
    if (!cur) return;
    const t = mp3s[cur];
    mp3st.cur = null;
    if (!t || !t.gain || !t.el) return;
    const fade = fadeSec == null ? 0.45 : fadeSec;
    fadeGain(t, 0.0001, fade);
    clearTimeout(t.pauseT);
    t.pauseT = setTimeout(() => { try { t.el.pause(); } catch (e) { /* ignore */ } }, (fade + 0.2) * 1000);
  }

  function mp3Stop(fadeSec) {
    const fade = fadeSec == null ? 0.25 : fadeSec;
    Object.keys(mp3s).forEach((k) => {
      const o = mp3s[k];
      if (!o) return;
      o.want = false;
      if (o.gain) fadeGain(o, 0.0001, fade);
      clearTimeout(o.pauseT);
      o.pauseT = setTimeout(() => { try { o.el.pause(); } catch (e) { /* ignore */ } }, (fade + 0.2) * 1000);
    });
    mp3st.cur = null;
  }

  /* ───────────── 악기 ─────────────
     모두 오프라인 렌더에서도 같은 코드를 쓴다 (ctx만 갈아 끼운다) */

  function midiHz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  /* ① 리드 — 2-op FM. 반짝이는 배음 + 비브라토로 피리·얼후 느낌 */
  function playLead(ctx, out, freq, t, dur, vel) {
    const v = Math.max(0.05, Math.min(1, vel == null ? 0.9 : vel));
    const car = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    const vib = ctx.createOscillator();
    const vibGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    car.type = 'sine';
    mod.type = 'sine';
    car.frequency.setValueAtTime(freq * 0.985, t);
    car.frequency.exponentialRampToValueAtTime(freq, t + 0.045);   // 살짝 미끄러져 들어온다
    mod.frequency.setValueAtTime(freq * 2.005, t);
    modGain.gain.setValueAtTime(freq * (0.9 + v * 0.7), t);
    modGain.gain.exponentialRampToValueAtTime(Math.max(1, freq * 0.14), t + Math.min(0.3, dur * 0.7));

    vib.type = 'sine';
    vib.frequency.setValueAtTime(5.3, t);
    vibGain.gain.setValueAtTime(0.0001, t);
    vibGain.gain.linearRampToValueAtTime(freq * 0.0058, t + 0.18);   // 비브라토는 조금 늦게
    vib.connect(vibGain);
    vibGain.connect(car.frequency);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(6000, freq * 6), t);
    filter.Q.value = 0.9;

    const peak = 0.34 * v;
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(peak, t + 0.028);
    env.gain.linearRampToValueAtTime(peak * 0.8, t + Math.min(0.16, dur * 0.4));
    env.gain.setTargetAtTime(peak * 0.55, t + Math.min(0.2, dur * 0.5), 0.08);
    env.gain.setTargetAtTime(0.0001, t + Math.max(0.05, dur - 0.06), 0.05);

    mod.connect(modGain);
    modGain.connect(car.frequency);
    car.connect(filter);
    filter.connect(env);
    env.connect(out);

    car.start(t); mod.start(t); vib.start(t);
    const end = t + dur + 0.28;
    car.stop(end); mod.stop(end); vib.stop(end);
  }

  /* ② 아르페지오 — 비파·고쟁. 짧게 튕기고 배음이 빠르게 잦아든다 */
  function playPluck(ctx, out, freq, t, dur, vel) {
    const v = Math.max(0.05, Math.min(1, vel == null ? 0.6 : vel));
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();
    const bright = ctx.createGain();

    o1.type = 'triangle';
    o2.type = 'sawtooth';
    o1.frequency.setValueAtTime(freq, t);
    o2.frequency.setValueAtTime(freq * 2.006, t);
    o2.detune.setValueAtTime(4, t);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(5200, freq * 9), t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.5), t + Math.max(0.12, dur));
    filter.Q.value = 1.6;

    bright.gain.setValueAtTime(0.32, t);
    bright.gain.exponentialRampToValueAtTime(0.02, t + Math.min(0.22, dur));

    const peak = 0.26 * v;
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(peak, t + 0.005);
    env.gain.exponentialRampToValueAtTime(peak * 0.42, t + 0.09);
    env.gain.exponentialRampToValueAtTime(0.0006, t + Math.max(0.16, dur));

    o1.connect(filter);
    o2.connect(bright);
    bright.connect(filter);
    filter.connect(env);
    env.connect(out);
    o1.start(t); o2.start(t);
    const end = t + Math.max(0.16, dur) + 0.06;
    o1.stop(end); o2.stop(end);
  }

  /* ③ 패드 — 따뜻한 스트링. 느린 어택, 살짝 디튠 */
  function playString(ctx, out, freq, t, dur, vel) {
    const v = Math.max(0.05, Math.min(1, vel == null ? 0.8 : vel));
    const a = ctx.createOscillator();
    const b = ctx.createOscillator();
    const c = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    a.type = 'sawtooth'; b.type = 'sawtooth'; c.type = 'triangle';
    a.frequency.setValueAtTime(freq, t);
    b.frequency.setValueAtTime(freq, t);
    c.frequency.setValueAtTime(freq * 2, t);
    a.detune.setValueAtTime(-7, t);
    b.detune.setValueAtTime(7, t);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1050, t);
    filter.frequency.linearRampToValueAtTime(1500, t + Math.min(0.5, dur * 0.4));
    filter.frequency.linearRampToValueAtTime(820, t + dur);
    filter.Q.value = 0.6;

    const attack = Math.min(0.3, dur * 0.35);
    const peak = 0.115 * v;
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(peak, t + attack);
    env.gain.linearRampToValueAtTime(peak * 0.88, t + dur * 0.7);
    env.gain.setTargetAtTime(0.0001, t + dur * 0.85, 0.14);

    a.connect(filter); b.connect(filter); c.connect(filter);
    filter.connect(env); env.connect(out);
    a.start(t); b.start(t); c.start(t);
    const end = t + dur + 0.5;
    a.stop(end); b.stop(end); c.stop(end);
  }

  /* 저음 — FM 베이스. 단단하지만 먹먹하지 않게 */
  function playBass(ctx, out, freq, t, dur, vel) {
    const v = Math.max(0.05, Math.min(1, vel == null ? 0.8 : vel));
    const car = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    car.type = 'sine';
    mod.type = 'sine';
    sub.type = 'sine';
    car.frequency.setValueAtTime(freq, t);
    mod.frequency.setValueAtTime(freq * 1.005, t);
    modGain.gain.setValueAtTime(freq * 0.75, t);
    modGain.gain.exponentialRampToValueAtTime(freq * 0.12, t + 0.18);
    sub.frequency.setValueAtTime(freq * 0.5, t);
    subGain.gain.setValueAtTime(0.22 * v, t);
    subGain.gain.exponentialRampToValueAtTime(0.02, t + Math.min(0.4, dur));

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(900, freq * 5), t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(160, freq * 1.8), t + dur);
    filter.Q.value = 0.8;

    const peak = 0.3 * v;
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(peak, t + 0.012);
    env.gain.setTargetAtTime(peak * 0.62, t + 0.05, 0.07);
    env.gain.setTargetAtTime(0.0001, t + Math.max(0.06, dur - 0.03), 0.05);

    mod.connect(modGain); modGain.connect(car.frequency);
    car.connect(filter); sub.connect(subGain); subGain.connect(filter);
    filter.connect(env); env.connect(out);
    car.start(t); mod.start(t); sub.start(t);
    const end = t + dur + 0.22;
    car.stop(end); mod.stop(end); sub.stop(end);
  }

  /* ④ 리듬 — 타고북 · 스네어 · 심벌 · 테두리 · 톰 */
  function playDrum(ctx, out, noiseBuf, type, t, vel) {
    const v = Math.max(0.05, Math.min(1, vel == null ? 0.7 : vel));
    if (type === 'taiko') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const body = ctx.createBiquadFilter();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(148, t);
      osc.frequency.exponentialRampToValueAtTime(52, t + 0.22);
      body.type = 'lowpass'; body.frequency.value = 420;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.5 * v, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.42);
      osc.connect(body); body.connect(gain); gain.connect(out);
      osc.start(t); osc.stop(t + 0.46);
      if (noiseBuf) {
        const n = ctx.createBufferSource(); n.buffer = noiseBuf;
        const nf = ctx.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = 340;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, t);
        ng.gain.linearRampToValueAtTime(0.16 * v, t + 0.006);
        ng.gain.exponentialRampToValueAtTime(0.0008, t + 0.13);
        n.connect(nf); nf.connect(ng); ng.connect(out);
        n.start(t); n.stop(t + 0.16);
      }
    } else if (type === 'tom') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(260, t);
      osc.frequency.exponentialRampToValueAtTime(120, t + 0.2);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.32 * v, t + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.26);
      osc.connect(gain); gain.connect(out);
      osc.start(t); osc.stop(t + 0.3);
    } else if (!noiseBuf) {
      return;
    } else if (type === 'snare') {
      const n = ctx.createBufferSource(); n.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1900, t); bp.Q.value = 0.9;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.26 * v, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.13);
      n.connect(bp); bp.connect(g); g.connect(out);
      n.start(t); n.stop(t + 0.16);
      const tone = ctx.createOscillator();
      const tg = ctx.createGain();
      tone.type = 'triangle';
      tone.frequency.setValueAtTime(196, t);
      tone.frequency.exponentialRampToValueAtTime(150, t + 0.08);
      tg.gain.setValueAtTime(0.0001, t);
      tg.gain.linearRampToValueAtTime(0.12 * v, t + 0.004);
      tg.gain.exponentialRampToValueAtTime(0.0008, t + 0.1);
      tone.connect(tg); tg.connect(out);
      tone.start(t); tone.stop(t + 0.12);
    } else if (type === 'cym') {
      const n = ctx.createBufferSource(); n.buffer = noiseBuf;
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 5200;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.14 * v, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0006, t + 0.62);
      n.connect(hp); hp.connect(g); g.connect(out);
      n.start(t); n.stop(t + 0.66);
    } else if (type === 'rim') {
      const n = ctx.createBufferSource(); n.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
      bp.frequency.value = 2600; bp.Q.value = 4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.13 * v, t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0006, t + 0.055);
      n.connect(bp); bp.connect(g); g.connect(out);
      n.start(t); n.stop(t + 0.07);
    }
  }

  /* ───────────── 잔향 버스 (짧은 4탭 딜레이 · 리버브 대용) ───────────── */
  function makeFxBus(ctx, dest, wet) {
    const input = ctx.createGain();
    input.gain.value = wet == null ? 0.32 : wet;
    const damp = ctx.createBiquadFilter();
    damp.type = 'highpass'; damp.frequency.value = 320;
    input.connect(damp);
    const taps = [0.083, 0.149, 0.233, 0.347];
    taps.forEach((dt, i) => {
      const d = ctx.createDelay(1.0);
      d.delayTime.value = dt;
      const fb = ctx.createGain();
      fb.gain.value = 0.44 - i * 0.07;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2900 - i * 380;
      damp.connect(d);
      d.connect(lp);
      lp.connect(fb);
      fb.connect(d);
      lp.connect(dest);
    });
    return input;
  }

  function stepDur(theme) { return 60 / theme.tempo / 4; }

  /* ───────────── 테마를 오프라인 렌더 → 매끄러운 루프 버퍼 ───────────── */
  const buffers = {};
  const rendering = {};

  /* 화음에서 아르페지오 음을 만든다 (위·아래를 오가는 고쟁 주법) */
  function arpNotes(chord, rate, bar) {
    const tones = chord.notes.slice();
    const up = tones.concat(tones.map((n) => n + 12));
    const seq = [];
    for (let i = 0; i < up.length; i++) seq.push(up[i]);
    for (let i = up.length - 2; i > 0; i--) seq.push(up[i]);
    const out = [];
    const n = Math.floor(STEPS_PER_BAR / rate);
    for (let i = 0; i < n; i++) {
      const idx = (i + bar) % seq.length;
      out.push({ s: i * rate, m: seq[idx], d: rate });
    }
    return out;
  }

  function renderTheme(name) {
    if (buffers[name]) return Promise.resolve(buffers[name]);
    if (rendering[name]) return rendering[name];
    const theme = THEMES[name];
    const ctx = hub.ctx;
    if (!theme || !ctx) return Promise.resolve(null);
    const Offline = global.OfflineAudioContext || global.webkitOfflineAudioContext;
    if (!Offline) return Promise.resolve(null);

    const dt = stepDur(theme);
    const barLen = STEPS_PER_BAR * dt;
    const tail = 1.7;
    const sr = ctx.sampleRate;
    const total = theme.bars * barLen + tail;
    const off = new Offline(2, Math.ceil(sr * total), sr);

    const noise = off.createBuffer(1, Math.floor(sr * 0.5), sr);
    const nd = noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

    const master = off.createGain();
    master.gain.value = 0.9;
    const comp = off.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 22; comp.ratio.value = 3.4;
    comp.attack.value = 0.008; comp.release.value = 0.25;
    master.connect(comp);
    comp.connect(off.destination);

    /* 레이어별 버스 — 겹겹이 쌓여도 서로를 먹지 않게 */
    const busLead = off.createGain(); busLead.gain.value = 0.95;
    const busArp = off.createGain(); busArp.gain.value = theme.arpGain || 0.1;
    const busPad = off.createGain(); busPad.gain.value = theme.padGain || 0.13;
    const busBass = off.createGain(); busBass.gain.value = 0.9;
    const busPerc = off.createGain(); busPerc.gain.value = 0.85;
    [busLead, busArp, busPad, busBass, busPerc].forEach((b) => b.connect(master));

    /* 짧은 잔향 — 리드·아르페지오·패드만 조금 보낸다 */
    const fx = makeFxBus(off, master, 0.3);
    busLead.connect(fx);
    busArp.connect(fx);
    busPad.connect(fx);

    const totalSteps = theme.bars * STEPS_PER_BAR;

    /* ① 리드 */
    (theme.lead || []).forEach((ev) => {
      const t = ev.s * dt;
      const freq = midiHz(ev.m);
      playLead(off, busLead, freq, t, Math.max(0.1, ev.d * dt * 0.95), ev.v);
      /* 한 옥타브 위에 살짝 겹쳐 16비트 FM 특유의 반짝임 */
      if (ev.d >= 3) playLead(off, busLead, freq * 2, t, Math.max(0.08, ev.d * dt * 0.8), (ev.v || 0.8) * 0.16);
    });

    /* ② 패드 + 아르페지오 */
    theme.chords.forEach((chord, bar) => {
      const t = bar * barLen;
      const padLen = barLen * 0.98;
      chord.notes.forEach((m, i) => {
        playString(off, busPad, midiHz(m), t + i * 0.012, padLen, 0.85);
        playString(off, busPad, midiHz(m + 12), t + 0.02 + i * 0.012, padLen * 0.9, 0.32);
      });
      arpNotes(chord, theme.arpRate || 2, bar).forEach((n) => {
        playPluck(off, busArp, midiHz(n.m + 12), t + n.s * dt, Math.max(0.08, n.d * dt), 0.55 + (n.s % 4 === 0 ? 0.25 : 0));
      });
    });

    /* ③ 저음 */
    (theme.bass || []).forEach((ev) => {
      playBass(off, busBass, midiHz(ev.m), ev.s * dt, Math.max(0.08, ev.d * dt * 0.95), ev.v);
    });
    /* 공성전 — 낮은 드론으로 긴장을 깔아 준다 */
    if (theme.drone) {
      playString(off, busBass, midiHz(theme.drone), 0, totalSteps * dt * 0.99, 0.5);
      playString(off, busBass, midiHz(theme.drone + 7), 0, totalSteps * dt * 0.99, 0.22);
    }

    /* ④ 리듬 */
    (theme.perc || []).forEach((ev) => {
      playDrum(off, busPerc, noise, ev.t, ev.s * dt, ev.v);
    });

    rendering[name] = off.startRendering().then((rendered) => {
      const ch0 = rendered.getChannelData(0);
      const ch1 = rendered.numberOfChannels > 1 ? rendered.getChannelData(1) : ch0;
      let buf;
      if (theme.loop) {
        /* 꼬리를 앞머리에 겹쳐 넣어 이음매 없는 루프를 만든다 */
        const loopLen = Math.floor(sr * theme.bars * barLen);
        buf = ctx.createBuffer(2, loopLen, sr);
        const d0 = buf.getChannelData(0);
        const d1 = buf.getChannelData(1);
        for (let i = 0; i < loopLen; i++) { d0[i] = ch0[i] || 0; d1[i] = ch1[i] || 0; }
        for (let i = loopLen; i < ch0.length; i++) {
          const j = i - loopLen;
          d0[j] = Math.max(-1, Math.min(1, d0[j] + (ch0[i] || 0)));
          d1[j] = Math.max(-1, Math.min(1, d1[j] + (ch1[i] || 0)));
        }
      } else {
        buf = ctx.createBuffer(2, ch0.length, sr);
        buf.getChannelData(0).set(ch0);
        buf.getChannelData(1).set(ch1);
      }
      /* 너무 크면 살짝 눌러 준다 (레이어가 겹칠 때 찢어지지 않게) */
      let peak = 0;
      const a = buf.getChannelData(0);
      for (let i = 0; i < a.length; i += 7) peak = Math.max(peak, Math.abs(a[i]));
      if (peak > 0.82) {
        const k = 0.82 / peak;
        const b0 = buf.getChannelData(0);
        const b1 = buf.getChannelData(1);
        for (let i = 0; i < b0.length; i++) { b0[i] *= k; b1[i] *= k; }
      }
      buffers[name] = buf;
      delete rendering[name];
      return buf;
    }).catch(() => { delete rendering[name]; return null; });
    return rendering[name];
  }

  /* ───────────── 재생 상태 (두 채널 크로스페이드) ───────────── */
  let currentTheme = null;
  let playing = false;
  let chans = [];

  function stopAllSources() {
    chans.forEach((c) => {
      try { c.src.stop(); } catch (e) { /* ignore */ }
      try { c.src.disconnect(); c.gain.disconnect(); } catch (e) { /* ignore */ }
    });
    chans = [];
  }

  function stopChans(fadeSec) {
    const ctx = hub.ctx;
    const fade = Math.max(0.05, fadeSec == null ? FADE_SEC : fadeSec);
    const old = chans;
    chans = [];
    if (!ctx) { stopAllSources(); return; }
    const now = ctx.currentTime;
    old.forEach((c) => {
      try {
        c.gain.gain.cancelScheduledValues(now);
        c.gain.gain.setValueAtTime(Math.max(0.0001, c.gain.gain.value || 0.6), now);
        c.gain.gain.linearRampToValueAtTime(0.0001, now + fade);
      } catch (e) { /* ignore */ }
      const s = c.src;
      setTimeout(() => {
        try { s.stop(); } catch (e) { /* ignore */ }
        try { s.disconnect(); c.gain.disconnect(); } catch (e) { /* ignore */ }
      }, (fade + 0.2) * 1000);
    });
  }

  function startTheme(themeName, fadeSec) {
    const ctx = hub.ctx;
    const buf = buffers[themeName];
    if (!ctx || !buf) return;
    const theme = THEMES[themeName];
    const fade = fadeSec == null ? FADE_SEC : fadeSec;
    const now = ctx.currentTime;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = !!theme.loop;
    src.connect(gain);
    gain.connect(hub.musicBus);
    try { src.start(now + 0.02); } catch (e) { return; }
    gain.gain.linearRampToValueAtTime(1, now + Math.max(0.05, fade));

    /* 이전 테마는 같은 시간 동안 빠진다 */
    const old = chans;
    chans = [{ src, gain }];
    old.forEach((c) => {
      try {
        c.gain.gain.cancelScheduledValues(now);
        c.gain.gain.setValueAtTime(c.gain.gain.value || 0.6, now);
        c.gain.gain.linearRampToValueAtTime(0.0001, now + Math.max(0.05, fade));
      } catch (e) { /* ignore */ }
      const s = c.src;
      setTimeout(() => {
        try { s.stop(); } catch (e) { /* ignore */ }
        try { s.disconnect(); c.gain.disconnect(); } catch (e) { /* ignore */ }
      }, (fade + 0.2) * 1000);
    });
  }

  function play(themeName) {
    if (!THEMES[themeName]) return;
    ensure();
    if (!hub.ctx) return;
    if (currentTheme === themeName && (chans.length || rendering[themeName] || mp3Live(themeName))) return;
    /* v7.30 — ④ 같은 화면·같은 트랙을 다시 요청받았을 때(승리 결과 창을 닫고 지도로 등)
       음원이 일시정지 상태로 남아 있으면 **처음부터 다시 틀지 않고 그 자리에서 이어 튼다**.
       (startTheme/playSynth 로 내려가면 합성 BGM 이 처음부터 다시 났다) */
    const trSame = TRACK_OF[themeName];
    if (currentTheme === themeName && trSame) {
      const t0 = mp3s[trSame];
      if (t0 && t0.el && !t0.failed && t0.ready) {
        playing = true;
        mp3Start(trSame, 0.25);
        return;
      }
    }
    const prev = currentTheme;
    currentTheme = themeName;
    playing = true;
    const track = TRACK_OF[themeName];
    /* v7.17 — 승리 팡파르: 짧은 음원을 한 번 재생하고, 없으면 예전 합성 징글 */
    if (themeName === 'victory' && !hub.hidden && mp3Fanfare()) {
      playToken += 1;
      if (chans.length) stopChans(0.3);
      return;
    }
    /* v6.83 — 실제 음원이 이 화면을 맡는다. 이미 흐르는 곡이면 끊지 않고 그대로 이어 간다 */
    if (track && !mp3st.failed[track] && mp3Want(track, prev ? FADE_SEC : 0.9)) {
      playToken += 1;
      if (chans.length) stopChans(FADE_SEC);
      return;
    }
    /* 승리·패배 징글, 또는 음원 폴백 — 합성 BGM */
    if (mp3st.cur) mp3Duck(0.5);
    playSynth(themeName, prev ? FADE_SEC : 0.5);
  }

  function playSynth(themeName, fadeIn) {
    const token = ++playToken;
    resume().then(() => renderTheme(themeName)).then((buf) => {
      if (!buf || token !== playToken || currentTheme !== themeName) return;
      if (hub.hidden) return;
      startTheme(themeName, fadeIn == null ? FADE_SEC : fadeIn);
      prewarm(false);
    }).catch(() => {});
  }

  let playToken = 0;

  /* 첫 곡이 끝나면 나머지 테마를 미리 렌더해 둔다 (화면 전환 때 끊기지 않게)
     v6.83 — 음원이 놀 때는 징글 둘만 미리 만들어 둔다(배터리·CPU 아껴 쓰기) */
  let prewarmed = false;
  function prewarm(fallbackOnly) {
    if (prewarmed) return;
    prewarmed = true;
    /* v7.17 — 승리 팡파르는 첫 전장에서 미리 받아 둔다(결과 창 순간에 받느라 늦지 않게) */
    try { mp3Track('fanfare'); } catch (e) { /* ignore */ }
    const pool = fallbackOnly ? ['victory', 'defeat'] : Object.keys(THEMES);
    const rest = pool.filter((k) => k !== currentTheme);
    let i = 0;
    const step = () => {
      if (i >= rest.length) return;
      const name = rest[i++];
      renderTheme(name).then(() => setTimeout(step, 60)).catch(() => setTimeout(step, 60));
    };
    setTimeout(step, 900);
  }

  function stop() {
    playing = false;
    currentTheme = null;
    stopAllSources();
    mp3Stop(0.25);
  }

  function setMuted(bool) {
    hub.muted = Boolean(bool);
    const ctx = ensure();
    if (!ctx || !hub.master) return;
    try {
      hub.master.gain.cancelScheduledValues(ctx.currentTime);
      hub.master.gain.setTargetAtTime(hub.muted ? 0 : MASTER_VOLUME, ctx.currentTime, 0.04);
    } catch (e) { hub.master.gain.value = hub.muted ? 0 : MASTER_VOLUME; }
  }

  function isMuted() { return hub.muted; }

  /* ───────────── 효과음도 같은 허브를 쓴다 ───────────── */
  function acquire() {
    if (hub.voices >= hub.maxVoices) return false;
    hub.voices += 1;
    return true;
  }
  function release() { hub.voices = Math.max(0, hub.voices - 1); }

  function throttled(name, ms) {
    const now = (global.performance && performance.now()) || Date.now();
    const last = hub.lastPlay[name] || 0;
    if (now - last < (ms || 35)) return true;
    hub.lastPlay[name] = now;
    return false;
  }

  global.SKAudio = {
    ensure, resume,
    get ctx() { return hub.ctx; },
    get musicBus() { return hub.musicBus; },
    get sfxBus() { return hub.sfxBus; },
    get touchBus() { return hub.touchBus; },
    get noise() { return hub.noise; },
    acquire, release, throttled,
    get muted() { return hub.muted; },
    /* v7.24 — 볼륨 설정 읽기·저장 */
    volumes: getVolumes, setVolume,
  };

  global.JojoBGM = {
    play, stop, setMuted, isMuted,
    /* v7.24 — 배경음 볼륨(0~100) */
    getVolume() { return vol.bgm; },
    setVolume(v) { return setVolume('bgm', v).bgm; },
    /* v5.11 — 표지 첫 터치·스크롤에서 오디오 잠금을 바로 풀고 지금 테마를 즉시 다시 튼다 */
    kick(themeName) {
      return resume().then(() => {
        const name = themeName || currentTheme || 'title';
        if (themeName && themeName !== currentTheme) { play(themeName); return; }
        const tr = TRACK_OF[name];
        if (tr && !mp3st.failed[tr]) {
          /* v6.83 — 자동재생으로 막혔던 음원은 첫 터치에서 다시 튼다 */
          const t = mp3s[tr];
          if (!t) { mp3Want(tr, 0.5); return; }
          t.want = true;
          if (!t.failed) mp3Start(tr, 0.3);
          return;
        }
        if (playing && currentTheme) { stopAllSources(); startTheme(currentTheme, 0.25); }
        else play(name);
      }).catch(() => {});
    },
    /* 점검용 — 테마 목록·렌더 상태 */
    debug: {
      themes: () => Object.keys(THEMES),
      rendered: () => Object.keys(buffers),
      get current() { return currentTheme; },
      get channels() { return chans.length; },
      /* v6.83 — 실제 음원 상태(검수용): 어떤 곡이 흐르는지·준비/실패·재생 위치 */
      get track() { return mp3st.cur; },
      mp3() {
        const o = { cur: mp3st.cur, failed: Object.assign({}, mp3st.failed) };
        Object.keys(mp3s).forEach((k) => {
          const t = mp3s[k];
          if (!t) { o[k] = null; return; }
          o[k] = { ready: !!t.ready, failed: !!t.failed, paused: t.el ? t.el.paused : null,
            at: t.el ? +t.el.currentTime.toFixed(1) : 0, gain: t.gain ? +t.gain.gain.value.toFixed(2) : null };
        });
        return o;
      },
      spec(name) { const t = THEMES[name]; return t ? { tempo: t.tempo, bars: t.bars, lead: (t.lead || []).length, bass: (t.bass || []).length, perc: (t.perc || []).length, chords: t.chords.length, loop: !!t.loop } : null; },
      levels(name) {
        const b = buffers[name];
        if (!b) return null;
        const d = b.getChannelData(0);
        let peak = 0, sum = 0, n = 0;
        for (let i = 0; i < d.length; i += 3) { const v = Math.abs(d[i]); peak = Math.max(peak, v); sum += v * v; n++; }
        return { sec: +(b.duration).toFixed(2), peak: +peak.toFixed(3), rms: +Math.sqrt(sum / Math.max(1, n)).toFixed(4), ch: b.numberOfChannels };
      },
      render: (n) => renderTheme(n).then((b) => !!b),
    },
  };

  /* 첫 사용자 제스처에서 컨텍스트를 깨운다 */
  if (typeof document !== 'undefined') {
    const unlock = () => {
      resume().then(() => {
        if (hub.hidden) return;
        /* v6.83 — 첫 터치에서 막혀 있던 실제 음원을 다시 튼다 */
        if (mp3st.cur) {
          const t = mp3s[mp3st.cur];
          if (t && !t.failed && t.el && t.el.paused) mp3Start(mp3st.cur, 0.3);
        } else if (playing && currentTheme && !chans.length) {
          const tr = TRACK_OF[currentTheme];
          if (tr && !mp3st.failed[tr]) { const t = mp3s[tr]; if (t && t.el && t.el.paused && t.ready) mp3Start(tr, 0.3); }
        }
        if (playing && currentTheme && !chans.length && !mp3Live(currentTheme)
          && !(TRACK_OF[currentTheme] && !mp3st.failed[TRACK_OF[currentTheme]])) play(currentTheme);
      });
    };
    ['pointerdown', 'touchstart', 'keydown'].forEach((ev) => {
      document.addEventListener(ev, unlock, { passive: true });
    });
  }
})(typeof window !== 'undefined' ? window : this);
