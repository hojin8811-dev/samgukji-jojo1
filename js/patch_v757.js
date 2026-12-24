/* v7.57 — 성 팝업 '외 N' 줄바꿈 방지 + 장수 가로 스크롤 힌트 */
(function () {
  'use strict';
  function fix() {
    var list = document.querySelectorAll('.city-trait .ct-fac-list');
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (el.querySelector('.ct-nw') || !/ 외 \d+$/.test(el.textContent)) continue;
      el.innerHTML = el.innerHTML.replace(/ (외 \d+)$/, ' <span class="ct-nw">$1</span>');
    }
    var gens = document.querySelectorAll('.sheet-gens');
    for (var j = 0; j < gens.length; j++) {
      var g = gens[j];
      if (g.querySelector('.gens-more') || !g.clientWidth || g.scrollWidth <= g.clientWidth + 4) continue;
      var tag = document.createElement('span');
      tag.className = 'gens-more';
      tag.setAttribute('aria-hidden', 'true');
      tag.textContent = g.querySelectorAll('.mini-gen').length + '명 →';
      g.appendChild(tag);
    }
  }
  var queued = false;
  new MutationObserver(function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; fix(); });
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
})();
