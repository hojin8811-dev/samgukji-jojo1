/* ══════════════════════════════════════════════════════════════
   v6.42c — 초상·전장 SD 엑박(깨진 이미지) 안전망
   · 매니페스트에 적힌 경로가 비어 있거나, 옛 저장이 사라진 그림 경로를 들고 있거나,
     폰 브라우저에 예전 실패 응답이 남아 있어도 — <img> 가 실패하면 병과 공용 그림으로
     한 번 갈아 끼워 깨진 이미지 아이콘이 화면에 뜨지 않게 한다.
   · 자체 대체 사슬(onerror)을 가진 그림(건물 아이콘·성 장면)은 건드리지 않는다.
   · 파일을 새로 올리지 않고 경로만 바꾼 경우를 위해 SK.ASSET_V 도 함께 올렸다(data.js).
   ══════════════════════════════════════════════════════════════ */
(function () {
  var FB_PORTRAIT = 'assets/portraits/v2/gen_bobyung.webp';
  var FB_UNIT = 'assets/units/job_sword.webp';

  function fallbackFor(img) {
    var s = img.getAttribute('src') || '';
    if (s.indexOf('assets/portraits/') >= 0) return FB_PORTRAIT;
    if (s.indexOf('assets/units/') >= 0) return FB_UNIT;
    return '';
  }

  function fix(img) {
    if (!img || img.tagName !== 'IMG') return;
    if (img.onerror) return;                 /* 자체 대체 사슬이 있는 그림은 그쪽에 맡긴다 */
    var alt = fallbackFor(img);
    if (!alt) return;
    if (img.getAttribute('data-pt-fb') === '2') {
      /* 공용 그림마저 실패하면 엑박 대신 자리만 비운다 */
      img.style.visibility = 'hidden';
      return;
    }
    if (img.getAttribute('src') === alt) { img.setAttribute('data-pt-fb', '2'); return; }
    if (img.getAttribute('data-pt-fb') === '1') { img.setAttribute('data-pt-fb', '2'); }
    else { img.setAttribute('data-pt-fb', '1'); }
    img.removeAttribute('srcset');
    img.src = alt;
  }

  /* capture 단계 — 나중에 그려지는 <img> 까지 모두 잡는다 */
  document.addEventListener('error', function (e) { fix(e.target); }, true);
  /* 이미 실패해 있던 그림(스크립트보다 먼저 그려진 경우) 한 번 훑는다 */
  window.addEventListener('load', function () {
    var imgs = document.getElementsByTagName('img');
    for (var i = 0; i < imgs.length; i += 1) {
      var im = imgs[i];
      if (im.complete && im.naturalWidth === 0 && im.getAttribute('src')) fix(im);
    }
  });
})();
