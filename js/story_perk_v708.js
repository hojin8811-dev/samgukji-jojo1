/* =====================================================================
 * 《삼국지-꼬마영웅 난타전》 v7.08 — 🏆 열전 50화 완주 → 본판 S급 특전
 *   (js/story_perk_v708.js — v6.58 js/yan_perk_v658.js 를 4개 열전 공통으로 넓힌 파일)
 *
 *  사용자 지시 (2026-12-14)
 *    "4개 열전(2막 엄백호·3막 유비·4막 동탁·5막 공손강) 모두 '50화 완주 → 본편 3인 S급 특전'으로 통일"
 *    · 기존 엄백호전 특전은 제1부(1~10화) 완주에서 열렸다 → 이제 **50화 완주**에서 열린다.
 *
 *  ── 열전별 본판 3인방 (data/generals.json · js/data.js EXTRA_GENERALS 실제 명부) ──
 *   2막 🐯 엄백호전 (yan_50)      → 엄백호 · 엄여 · 우번
 *   3막 🌾 유비전→유장전 (yubi_50) → 유장 · 장임 · 엄안
 *   4막 🐗 동탁전 (dz_50)         → 동탁 · 이유 · 화웅
 *   5막 🐎 공손강전 (gongsun_50)   → 공손강 · 공손도 · 전예
 *
 *  ── 무엇을 하나 ────────────────────────────────────────────────────
 *   그 열전의 **제50화를 깼다**는 기록이 있으면, 본편(천하 지도 샌드박스)에서
 *   그 세 사람이 **S급으로 시작**한다.
 *   · 장수 명부(SK.GENERALS)의 tier 를 'S' 로 올리고 SK.TIER_LOCK 에도 넣는다
 *     → SK.rebalanceTiers() 가 다시 돌아도(새 판·관리자 모드) S 로 남는다.
 *   · S급에 걸맞은 최소 능력치까지 올린다(기존 값은 절대 내리지 않음, 최상위 관우·여포·제갈량 아래).
 *   · 이미 그들을 보유한 세이브는 s.heroes 의 tier·능력치도 맞춘다(레벨·장비·경험은 그대로).
 *   · 새 판에서 그 세력으로 시작하면 처음부터 S급으로 출발한다.
 *
 *  ── '50화를 깼다'의 기준 ──────────────────────────────────────────
 *   · 열전 전용 기록(localStorage)의 마지막 화 — yan_50 · yubi_50 · dz_50 · gongsun_50 의 clear
 *   · 또는 한 번 깬 특전 깃발(localStorage['samgukji-jojo-story-perk-v1'])
 *     → 열전 대기실의 [새 캠페인]으로 화 클리어를 지워도 한 번 깬 특전은 사라지지 않는다.
 *
 *  ── 안내 ─────────────────────────────────────────────────────────
 *   본편 지도에 들어올 때 열전마다 한 세이브당 한 번 창을 띄운다(s.storyPerk[열전] 이 지급 표식).
 *   다른 창(월정산·열전 특전·새 게임 개전)이 떠 있으면 닫힌 뒤로 미룬다.
 *   열전 제50화 완결 창은 SK.StoryPerk.noteHtml(열전) 으로 같은 내용을 한 줄 보여 준다.
 * ===================================================================== */
(function (g) {
  'use strict';
  var SK = g.SK || (g.SK = {});

  /* 한 번 깬 특전은 열전 [새 캠페인]으로도 사라지지 않는다 */
  var PERK_KEY = 'samgukji-jojo-story-perk-v1';

  /* S급 최소 능력치 — [통솔, 무력, 지력, 정치, 매력]. 있는 값만 올리고 내리지 않는다. */
  var ARCS = [
    {
      key: 'yan', act: '2막', emoji: '🐯', name: '엄백호전', long: '🐯 엄백호전 · 오군 산채의 산적 왕',
      store: 'samgukji-jojo-story-v1', final: 'yan_50', finalNo: 50,
      lead: '열전 《🐯 엄백호전》 오십 화를 완주한 기록으로, 본판에서 이 세 사람이 <b>S급</b>으로 시작합니다.',
      note: '새 판을 열어도 그대로 적용됩니다. 엄백호군으로 시작하면 처음부터 S급 엄백호·엄여로 출발하고, 다른 세력이면 등용·포로·탐색으로 만났을 때 S급입니다.',
      members: [
        { name: '엄백호', stat: [78, 88, 54, 44, 68] },
        { name: '엄여', stat: [74, 87, 52, 46, 62] },
        { name: '우번', stat: [58, 44, 92, 84, 68] },
      ],
    },
    {
      key: 'yubi', act: '3막', emoji: '🌾', name: '유비전 → 유장전', long: '🌾 유비전 → 유장전 · 천하의 밥상',
      store: 'samgukji-jojo-story-yubi-v1', final: 'yubi_50', finalNo: 50,
      lead: '열전 《🌾 유비전 → 유장전》 오십 화를 완주한 기록으로, 본판에서 서촉의 세 사람이 <b>S급</b>으로 시작합니다.',
      note: '새 판을 열어도 그대로 적용됩니다. 유장군(익주)으로 시작하면 처음부터 S급 유장·장임으로 출발하고, 다른 세력이면 등용·포로·탐색으로 만났을 때 S급입니다.',
      members: [
        { name: '유장', stat: [72, 42, 70, 82, 78] },
        { name: '장임', stat: [88, 90, 74, 62, 72] },
        { name: '엄안', stat: [86, 89, 68, 64, 74] },
      ],
    },
    {
      key: 'dongzhuo', act: '4막', emoji: '🐗', name: '동탁전', long: '🐗 동탁전 · 서량 패왕의 폭풍',
      store: 'samgukji-jojo-story-dongzhuo-v1', final: 'dz_50', finalNo: 50,
      lead: '열전 《🐗 동탁전》 오십 화를 완주한 기록으로, 본판에서 서량의 세 사람이 <b>S급</b>으로 시작합니다.',
      note: '새 판을 열어도 그대로 적용됩니다. 동탁군(서량)으로 시작하면 처음부터 S급 동탁·이유·화웅으로 출발하고, 다른 세력이면 등용·포로·탐색으로 만났을 때 S급입니다.',
      members: [
        { name: '동탁', stat: [92, 94, 70, 44, 22] },
        { name: '이유', stat: [72, 34, 94, 84, 40] },
        { name: '화웅', stat: [80, 93, 44, 34, 52] },
      ],
    },
    {
      key: 'gongsun', act: '5막', emoji: '🐎', name: '공손강전', long: '🐎 공손강전 · 요동 구석에서 하북의 왕까지',
      store: 'samgukji-jojo-story-gongsun-v1', final: 'gongsun_50', finalNo: 50,
      lead: '열전 《🐎 공손강전》 오십 화를 완주한 기록으로, 본판에서 요동의 세 사람이 <b>S급</b>으로 시작합니다.',
      note: '새 판을 열어도 그대로 적용됩니다. 공손강군(요동)으로 시작하면 처음부터 S급 공손강·공손도로 출발하고, 다른 세력이면 등용·포로·탐색으로 만났을 때 S급입니다.',
      members: [
        { name: '공손강', stat: [84, 80, 80, 78, 74] },
        { name: '공손도', stat: [80, 68, 78, 82, 74] },
        { name: '전예', stat: [86, 80, 82, 78, 78] },
      ],
    },
  ];

  function readJSON(key) {
    try {
      var raw = localStorage.getItem(key);
      var o = raw ? JSON.parse(raw) : null;
      return (o && typeof o === 'object') ? o : null;
    } catch (e) { return null; }
  }
  function arcOf(key) {
    for (var i = 0; i < ARCS.length; i++) if (ARCS[i].key === key) return ARCS[i];
    return null;
  }
  function memberOf(a, name) {
    for (var i = 0; i < a.members.length; i++) if (a.members[i].name === name) return a.members[i];
    return null;
  }
  /* 열전 기록에 마지막 화(50화) 클리어가 찍혀 있는가 */
  function recordCleared(a) {
    var st = readJSON(a.store);
    return !!(st && st[a.final] && st[a.final].clear);
  }
  function perkFlags() { return readJSON(PERK_KEY) || {}; }
  function markFlag(key) {
    var o = perkFlags();
    if (o[key]) return false;
    o[key] = { at: Date.now() };
    try { localStorage.setItem(PERK_KEY, JSON.stringify(o)); } catch (e) { /* 저장 불가 브라우저 */ }
    return true;
  }
  /* 그 열전의 50화 특전이 열렸는가 — 키 없이 부르면 2막(옛 SK.YanPerk 호환) */
  function isCleared(key) {
    var a = arcOf(key || 'yan');
    if (!a) return false;
    if (recordCleared(a)) { markFlag(a.key); return true; }
    return !!perkFlags()[a.key];
  }

  /* ── 명부·세이브에 S급 반영 ───────────────────────────────────── */
  function findGen(name) {
    var hit = (SK.GEN_BY_NAME && SK.GEN_BY_NAME[name]) || null;
    if (hit) return hit;
    var list = SK.GENERALS || [];
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].name === name) return list[i];
    return null;
  }
  var STAT_KEYS = ['leadership', 'war', 'intel', 'politics', 'charm'];
  var HERO_KEYS = ['tong', 'wu', 'ji', 'pol', 'cha'];
  function applyArc(a) {
    var changed = false;
    var list = SK.GENERALS || [];
    if (!SK.TIER_LOCK) SK.TIER_LOCK = {};
    a.members.forEach(function (m) {
      SK.TIER_LOCK[m.name] = 'S';
      var hit = findGen(m.name);
      if (hit) {
        if (hit.tier !== 'S') { hit.tier = 'S'; changed = true; }
        /* v7.08 — 이미 S급인 장수(동탁)도 S급에 걸맞은 최소치까지는 올린다 */
        for (var i = 0; i < STAT_KEYS.length; i++) {
          var k = STAT_KEYS[i];
          if ((Number(hit[k]) || 0) < m.stat[i]) { hit[k] = m.stat[i]; changed = true; }
        }
      }
    });
    /* 이미 세이브에 있는 그 장수도 같은 최소치로 (레벨·경험·장비는 그대로) */
    var s = SK.state;
    if (s && Array.isArray(s.heroes)) {
      s.heroes.forEach(function (h) {
        var m = h && memberOf(a, h.name);
        if (!m) return;
        if (h.tier !== 'S') { h.tier = 'S'; changed = true; }
        for (var i = 0; i < HERO_KEYS.length; i++) {
          var k = HERO_KEYS[i];
          if ((Number(h[k]) || 0) < m.stat[i]) { h[k] = m.stat[i]; changed = true; }
        }
      });
    }
    if (changed && Array.isArray(list) && list.length) {
      SK.TIER_COUNT = list.reduce(function (acc, x) { acc[x.tier] = (acc[x.tier] || 0) + 1; return acc; }, {});
    }
    return changed;
  }
  /* 열린 특전 전부 반영 */
  function applyAll() {
    var changed = false;
    ARCS.forEach(function (a) {
      if (!isCleared(a.key)) return;
      if (applyArc(a)) changed = true;
    });
    return changed;
  }

  /* 장수 명부가 새로 세워질 때마다(setGenerals) · 등급이 재산정될 때마다(rebalanceTiers)
     특전을 다시 칠한다. 감싸 두면 로드 순서와 무관하게 늘 S로 남는다. */
  function hook() {
    if (SK.__storyPerkHooked) return;
    SK.__storyPerkHooked = true;
    var origSet = SK.setGenerals;
    if (typeof origSet === 'function') {
      SK.setGenerals = function () {
        var r = origSet.apply(this, arguments);
        try { applyAll(); } catch (e) { /* ignore */ }
        return r;
      };
    }
    var origReb = SK.rebalanceTiers;
    if (typeof origReb === 'function') {
      SK.rebalanceTiers = function () {
        var r = origReb.apply(this, arguments);
        try { applyAll(); } catch (e) { /* ignore */ }
        return r;
      };
    }
  }

  /* ── 안내 창 — 다른 창이 닫힌 뒤에 열전마다 한 번 ── */
  var queue = [];
  var timer = null;
  var tries = 0;
  function classNameOf(name) {
    try {
      var g2 = findGen(name);
      var cls = (SK.genClass && g2) ? SK.genClass(g2) : '';
      return (SK.CLASSES && SK.CLASSES[cls]) ? SK.CLASSES[cls].name : '';
    } catch (e) { return ''; }
  }
  function showArc(a, next) {
    var rows = a.members.map(function (m) {
      var cls = classNameOf(m.name);
      return '<li><b>' + m.name + '</b><em>S급</em>' + (cls ? '<i>' + cls + '</i>' : '') + '</li>';
    }).join('');
    SK.modal({
      kicker: '열전 연계 · ' + a.name + ' 오십 화 완주',
      title: '🏆 S급 특전 — 본판 세 사람',
      body: '<div class="yan-perk">' +
        '<p class="yan-perk-lead">' + a.lead + '</p>' +
        '<ul class="yan-perk-list">' + rows + '</ul>' +
        '<p class="yan-perk-note">' + a.note + '</p>' +
        '</div>',
      actions: [{ label: '받았습니다', primary: true, onClick: next }],
    });
    if (SK.toast) SK.toast('🏆 ' + a.name + ' 오십 화 완주 특전 — 본판 S급 ' + a.members.map(function (m) { return m.name; }).join(' · '));
  }
  function drain() {
    if (!queue.length || !SK.modal) return;
    if (document.querySelector('#modal-root .modal-layer')) {
      if (tries++ > 24) { queue = []; tries = 0; return; }
      if (!timer) timer = setTimeout(function () { timer = null; drain(); }, 700);
      return;
    }
    tries = 0;
    var a = queue.shift();
    showArc(a, function () { setTimeout(drain, 300); });
  }

  /* 본편 지도에 들어올 때 부른다 (app.js SK.showMap → SK.StoryPerk.check) */
  function check() {
    var s = SK.state;
    if (!s) return false;
    var live = ARCS.filter(function (a) { return isCleared(a.key); });
    if (!live.length) return false;
    applyAll();
    s.storyPerk = (s.storyPerk && typeof s.storyPerk === 'object') ? s.storyPerk : {};
    var fresh = live.filter(function (a) { return !s.storyPerk[a.key]; });
    if (!fresh.length) return true;
    fresh.forEach(function (a) { s.storyPerk[a.key] = Date.now(); });
    if (SK.save) { try { SK.save(); } catch (e) { /* ignore */ } }
    queue = queue.concat(fresh);
    setTimeout(drain, 900);
    return true;
  }

  /* ── 열전 제50화 완결 창에서 쓰는 안내 ───────────────────────────
     그 화를 깬 직후에 부르면 특전 깃발을 찍고 명부에 바로 반영한다.
     돌려주는 HTML 은 .sy-fin-gift 상자에 그대로 넣는 <li> 한 벌. */
  function onFinale(key) {
    var a = arcOf(key);
    if (!a) return '';
    markFlag(a.key);
    try { applyArc(a); } catch (e) { /* ignore */ }
    return noteHtml(key);
  }
  function noteHtml(key) {
    var a = arcOf(key);
    if (!a) return '';
    var who = a.members.map(function (m) { return m.name; }).join(' · ');
    return '<li class="on">🏆 <b>오십 화 완주 특전</b> — 본판에서 ' + who + ' 세 사람이 S급으로 시작합니다 ✔</li>';
  }
  /* 시나리오 카드 리본 — { on, label, title } */
  function ribbon(key) {
    var a = arcOf(key);
    if (!a) return { on: false, label: '🏆 50화 완주 → S급 특전', title: '' };
    var on = false;
    try { on = isCleared(a.key); } catch (e) { on = false; }
    var who = a.members.map(function (m) { return m.name; }).join(' · ');
    return {
      on: on,
      label: on ? '🏆 S급 특전 해금' : '🏆 50화 완주 → S급 특전',
      title: on
        ? a.name + ' 오십 화 완주 기록 — 본판에서 ' + who + ' 세 사람이 S급으로 시작합니다'
        : a.name + ' 50화를 완주하면 본판에서 ' + who + ' 세 사람이 S급으로 시작합니다',
    };
  }
  /* 카드 HTML 에 바로 넣는 리본 한 줄 */
  function ribbonHtml(key) {
    var r = ribbon(key);
    return '<span class="scbn-perk' + (r.on ? ' on' : '') + '" title="' + String(r.title).replace(/"/g, '&quot;') + '">' + r.label + '</span>';
  }

  hook();
  try { applyAll(); } catch (e) { /* ignore */ }

  SK.StoryPerk = {
    arcs: ARCS,
    arcOf: arcOf,
    isCleared: isCleared,
    namesOf: function (key) {
      var a = arcOf(key);
      return a ? a.members.map(function (m) { return m.name; }) : [];
    },
    apply: applyAll,
    check: check,
    onFinale: onFinale,
    noteHtml: noteHtml,
    ribbon: ribbon,
    ribbonHtml: ribbonHtml,
    /* 검수용 — 지금 상태 */
    _state: function () {
      var out = { arcs: {} };
      ARCS.forEach(function (a) {
        var tiers = {};
        a.members.forEach(function (m) {
          var hit = findGen(m.name);
          tiers[m.name] = hit ? hit.tier : null;
        });
        out.arcs[a.key] = { cleared: isCleared(a.key), tiers: tiers };
      });
      out.save = !!(SK.state && SK.state.storyPerk && Object.keys(SK.state.storyPerk).length);
      return out;
    },
  };

  /* ── 옛 이름 호환 (v6.58 SK.YanPerk — 2막 엄백호전) ──
     이제 같은 이름으로 부르면 2막의 **50화** 특전을 뜻한다. */
  SK.YanPerk = {
    names: SK.StoryPerk.namesOf('yan'),
    isCleared: function () { return isCleared('yan'); },
    apply: applyAll,
    check: check,
    _state: SK.StoryPerk._state,
  };
})(typeof window !== 'undefined' ? window : this);
