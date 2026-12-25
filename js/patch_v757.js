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
    for (var j = 0; j < gens.length; j++) more(gens[j]);
  }
  /* v7.58 — 안내는 목록 바깥(아래)에 두어 카드를 가리지 않고, 화면에 다 안 보이는 인원만 센다 */
  function more(g) {
    var tag = g.nextElementSibling;
    if (tag && !tag.classList.contains('gens-more')) tag = null;
    var n = 0;
    if (g.clientWidth) {
      var right = g.getBoundingClientRect().right + 2;
      var cards = g.querySelectorAll('.mini-gen');
      for (var i = 0; i < cards.length; i++) if (cards[i].getBoundingClientRect().right > right) n++;
    }
    if (!n) { if (tag) tag.remove(); return; }
    if (!tag) {
      tag = document.createElement('span');
      tag.className = 'gens-more';
      tag.setAttribute('aria-hidden', 'true');
      g.insertAdjacentElement('afterend', tag);
    }
    var text = n + '명 더 →';
    if (tag.textContent !== text) tag.textContent = text;
    if (!g.__more) { g.__more = 1; g.addEventListener('scroll', function () { more(g); }, { passive: true }); }
  }
  var queued = false;
  new MutationObserver(function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; fix(); });
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
})();
