/* ═══════════════════════════════════════════════════════════════════════
   js/patch_v644.js — v6.44 표지 일러스트·패널 정합
   · v6.41 옻칠 목판 개편 뒤 표지 하단 패널이 올라오면서 일러스트 속 네 영웅이
     패널에 가려지는 문제(특히 세로가 짧은 폰 360×640 · 360×800)를 고친다.
   · 그림은 화면 폭에 맞춰 그대로 그리고, 패널 높이를 재서 '영웅의 가슴~허리선'
     (일러스트 높이의 78.2%)이 패널 위 12px 에 오도록 위로 민다.
     위로 밀린 만큼 위쪽 하늘(로고 뒤)만 잘리고, 영웅의 얼굴·상반신은 늘 보인다.
   · 넓은 화면(≥720px)은 지금의 contain 배치를 그대로 쓴다(손대지 않는다).
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var SK = (window.SK = window.SK || {});
  var TORSO = 0.782;     // 일러스트 안에서 네 영웅의 가슴~허리선 (0=위, 1=아래)
  var GAP = 12;          // 그 선과 패널 위 사이 여백(px)

  function fit() {
    var sec = document.getElementById('screen-title');
    if (!sec) return;
    var art = sec.querySelector('.title-art');
    var img = art && art.querySelector('img');
    var panel = sec.querySelector('.title-bottom');
    if (!art || !img || !panel) return;
    if (window.innerWidth >= 720) { art.style.removeProperty('--tt-art-shift'); return; }
    var vh = sec.clientHeight || window.innerHeight || 0;
    var w = art.clientWidth || window.innerWidth || 0;
    var ph = panel.getBoundingClientRect().height || 0;
    var natW = img.naturalWidth || 900;
    var natH = img.naturalHeight || 1599;
    if (!vh || !w || !ph || !natW) return;
    var drawH = w * natH / natW;             // 폭에 맞춰 그렸을 때 그림 높이
    var panelTop = vh - ph;                  // 패널 위 끝
    var shift = panelTop - TORSO * drawH - GAP;
    shift = Math.min(0, Math.round(shift));  // 내릴 일은 없다 — 0 이하면 위로 민다
    art.style.setProperty('--tt-art-shift', shift + 'px');
  }

  function watch() {
    fit();
    /* 이어하기 버튼이 나타나는 등 패널 높이가 바뀌면 다시 맞춘다 */
    var panel = document.querySelector('#screen-title .title-bottom');
    if (panel && window.ResizeObserver) {
      try { new ResizeObserver(function () { fit(); }).observe(panel); } catch (e) { /* 구형 웹뷰 */ }
    }
    var img = document.querySelector('#screen-title .title-art img');
    if (img && !img.complete) img.addEventListener('load', fit, { once: true });
    window.addEventListener('resize', fit);
    window.addEventListener('orientationchange', function () { setTimeout(fit, 260); });
    /* 표지 화면으로 돌아올 때마다 (SK.show 패치) + 첫 진입 */
    if (SK.show) {
      var orig = SK.show;
      SK.show = function (id) {
        var r = orig.apply(SK, arguments);
        if (id === 'screen-title') setTimeout(fit, 30);
        return r;
      };
    }
    setTimeout(fit, 400);
    setTimeout(fit, 1400);
  }

  SK.fitTitleArt = fit;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch);
  else watch();
})();
