/* v6.55 — 탈-웹게임(Native Mobile Game Feel) 연출 레이어
   ─────────────────────────────────────────────────────────────
   · 화면 전환·궁극기 컷인·참모 브리핑 등장은 CSS(css/game.css 끝 v6.55 블록)만으로 돈다.
   · 여기에는 '값을 읽어서 채우는' 세 가지 연출만 둔다.
     ① SK.cityEnterSplash(id)  — 성에 들어올 때 성 이름 · 세력 · 대표 시설 한 줄 (0.95s · 터치 통과)
     ② SK.eventBanner(title, sub) — 화면 중앙 사건 배너 (턴 시작·점령·레벨업·캠페인 시작)
     ③ SK.confetti(n)          — 승리 결산 위 리본 파티클
   · 세이브 구조·밸런스·전투 규칙은 한 줄도 건드리지 않는다. 실패해도 조용히 넘어간다.
   · prefers-reduced-motion: reduce 에서는 ①②③ 모두 그리지 않는다(움직임 민감 사용자 배려).
   ───────────────────────────────────────────────────────────── */
(function () {
  var SK = window.SK;
  if (!SK) return;

  function reduced() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
    catch (e) { return false; }
  }

  /* ═════════ ① 성 입장 카드 ═════════ */
  var cityT = 0;

  function ensureCityEnter() {
    var scene = document.getElementById('city-scene');
    if (!scene) return null;
    var el = document.getElementById('city-enter');
    if (!el) {
      el = document.createElement('div');
      el.id = 'city-enter';
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = '<div><b class="ce-name"></b><i class="ce-fac"></i></div>';
      scene.appendChild(el);
    }
    return el;
  }

  /* 대표 시설 3개 — 레벨 높은 순 (관아는 시설 칸을 쓰지 않으므로 이름만 앞에 붙인다) */
  function facilityLine(cityId, cs) {
    var defs = SK.SLOT_DEFS || {};
    var rows = [];
    ((cs && cs.slots) || []).forEach(function (sl) {
      if (!sl || !sl.key) return;
      var d = defs[sl.key] || {};
      rows.push({ name: d.name || sl.key, lv: Number(sl.lv) || 1 });
    });
    rows.sort(function (a, b) { return b.lv - a.lv; });
    var out = [];
    rows.slice(0, 3).forEach(function (r) { out.push(r.lv > 1 ? r.name + ' Lv.' + r.lv : r.name); });
    if (!out.length) out.push('관아 · 시장 · 농원 · 병영');
    return out.join(' · ');
  }

  SK.cityEnterSplash = function (id, opts) {
    if (reduced()) return false;
    var o = opts || {};
    if (o.quiet) return false;               // 같은 성 화면을 다시 그리는 경우(내정 후 재렌더 등)
    var el = ensureCityEnter();
    if (!el) return false;
    var s = SK.state;
    var c = (SK.CITY && SK.CITY[id]) || (SK.CITY_LIST || []).filter(function (x) { return x.id === id; })[0];
    if (!s || !c) return false;
    var cs = (s.cities || {})[id] || {};
    var fac = { name: SK.factionName ? SK.factionName(cs.owner) : '' };
    var nameEl = el.querySelector('.ce-name');
    var facEl = el.querySelector('.ce-fac');
    if (nameEl) nameEl.textContent = String(c.name || '').replace(/\s*(관문|요새)$/, '');
    if (facEl) {
      var line = fac.name ? fac.name + ' · ' : '';
      facEl.textContent = line + facilityLine(id, cs);
    }
    el.classList.remove('on');
    void el.offsetWidth;
    el.classList.add('on');
    clearTimeout(cityT);
    cityT = setTimeout(function () { el.classList.remove('on'); }, 1050);
    return true;
  };

  /* ═════════ ② 중앙 사건 배너 ═════════ */
  var ebT = 0;

  SK.eventBanner = function (title, sub) {
    if (!title) return false;
    var el = document.getElementById('sk-eb');
    if (!el) {
      el = document.createElement('div');
      el.id = 'sk-eb';
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = '<b></b><u></u><em></em>';
      document.body.appendChild(el);
    }
    var b = el.querySelector('b'), em = el.querySelector('em');
    if (b) b.textContent = String(title);
    if (em) { em.textContent = sub ? String(sub) : ''; em.style.display = sub ? '' : 'none'; }
    el.classList.remove('on');
    void el.offsetWidth;
    if (!reduced()) el.classList.add('on');
    clearTimeout(ebT);
    ebT = setTimeout(function () { el.classList.remove('on'); }, reduced() ? 1200 : 1950);
    return true;
  };

  /* ═════════ ③ 승리 confetti ═════════ */
  var confT = 0;
  var COLORS = ['#ffe08a', '#f5b942', '#ff9f6e', '#e05a4a', '#9fd88a', '#8fc7f0', '#fff3d0'];

  SK.confetti = function (n) {
    if (reduced()) return false;
    var host = document.getElementById('sk-confetti');
    if (!host) {
      host = document.createElement('div');
      host.id = 'sk-confetti';
      host.setAttribute('aria-hidden', 'true');
      document.body.appendChild(host);
    }
    var N = Math.max(8, Math.min(24, Number(n) || 16));
    var html = '';
    for (var i = 0; i < N; i++) {
      var left = Math.round(Math.random() * 96) + 2;
      var delay = (Math.random() * 0.45).toFixed(2);
      var dur = (1.35 + Math.random() * 0.7).toFixed(2);
      var w = 4 + Math.round(Math.random() * 4);
      var h = 8 + Math.round(Math.random() * 6);
      var c = COLORS[i % COLORS.length];
      html += '<i style="left:' + left + '%;width:' + w + 'px;height:' + h + 'px;background:' + c +
        ';animation-duration:' + dur + 's;animation-delay:' + delay + 's"></i>';
    }
    host.innerHTML = html;
    clearTimeout(confT);
    confT = setTimeout(function () { host.innerHTML = ''; }, 2600);
    return true;
  };

  SK.nativeFx = { reduced: reduced };
})();
