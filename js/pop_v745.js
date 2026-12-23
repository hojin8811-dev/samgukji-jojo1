/* v7.45 — 전투 팝 글자: 크리!·회피!·계략 명중을 코믹 외곽선으로 (그림만 — 판정·수치 무관) */
(function () {
  var P = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
  if (!P) return;
  var fill = P.fillText, stroke = P.strokeText;
  var FONT = 'Pretendard, "Noto Sans CJK KR", sans-serif';
  var LABEL = { '치명타!!': '크리!', '계략!': '계략!', '화계!': '화계!', '필살기': '필살기', '회피!': '회피!' };
  function mine(ctx) { return ctx.canvas && ctx.canvas.id === 'battle-canvas'; }
  function kindOf(ctx, text) {
    if (LABEL.hasOwnProperty(text)) return text === '회피!' ? 'miss' : 'label';
    var c = String(ctx.fillStyle);
    if ((c === '#ffd166' || c === '#ffb36a') && /^[−-]?\d+!?$/.test(text)) return 'num';
    return '';
  }
  function font(ctx, kind, text) {
    var m = /([\d.]+)px/.exec(ctx.font), s = m ? +m[1] : 15;
    if (kind === 'miss') s = Math.max(s, 19);
    else if (text === '치명타!!') s = 15;
    else if (kind === 'num') s = Math.max(s, 18);
    else s = Math.max(s, 12);
    ctx.font = '900 ' + s + 'px ' + FONT;
  }
  P.strokeText = function (text, x, y) {
    var k = mine(this) ? kindOf(this, String(text)) : '';
    if (!k) return stroke.apply(this, arguments);
    var t = LABEL[text] || text;
    this.save(); font(this, k, text); this.lineJoin = 'round'; this.shadowBlur = 0;
    this.strokeStyle = '#141B2D'; this.lineWidth = 8; stroke.call(this, t, x, y);
    this.strokeStyle = k === 'miss' ? '#1D7CF2' : '#F0442E'; this.lineWidth = 4; stroke.call(this, t, x, y);
    this.restore();
  };
  P.fillText = function (text, x, y) {
    var k = mine(this) ? kindOf(this, String(text)) : '';
    if (!k) return fill.apply(this, arguments);
    var t = LABEL[text] || text;
    this.save(); font(this, k, text); this.shadowBlur = 0;
    this.fillStyle = k === 'miss' ? '#FFFFFF' : k === 'label' ? '#FFAE1A' : '#FFD84D';
    fill.call(this, t, x, y);
    this.restore();
  };
})();
