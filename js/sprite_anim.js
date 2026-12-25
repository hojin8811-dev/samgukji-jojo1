/* v7.58 — 데이터(JSON) 기반 연속 모션 재생기
 * 새 시트 추가: REG 에 '장수 이름' 또는 병종 키(u.unit / u.cls)와 시트 경로(확장자 제외)를 한 줄 넣는다.
 * JSON: cellW, cellH, cols, anchorX, anchorY, anims{idle,walk,attack,hit?}, (선택) walkMs, attackAt[], bodyH
 * 등록이 없거나 그림을 못 읽으면 null 을 돌려주어 기존 그림이 그대로 그려진다. */
(function () {
  'use strict';
  var SK = window.SK = window.SK || {};
  var VER = '331';
  var P = 'assets/sprites/';
  var REG = {}, CLS = { geombyung:'swordman', gunwoong:'swordman', mudoga:'swordman', yasubyung:'swordman', changbyung:'spearman', gibi:'cavalry', gunggi:'cavalry', gungsu:'archer', yeonnobyung:'crossbow', chaeksa:'strategist', pungsusa:'strategist', dosa:'strategist', muhui:'strategist', gunakdae:'strategist', pocha:'siege', balseokcha:'siege', sanjeok:'bandit', sujeok:'bandit', deunggabyung:'shieldman' };
  ('서서:xushu 조조:caocao 유비:liubei 손권:sunquan 하후돈:xiahoudun 하후연:xiahouyuan 장료:zhangliao 전위:dianwei 허저:xuchu 서황:xuhuang 장합:zhanghe 순욱:xunyu 순유:xunyou 곽가:guojia 가후:jiaxu 사마의:simayi 조인:caoren 조비:caopi 장비:zhangfei 조운:zhaoyun 마초:machao 황충:huangzhong 제갈량:zhugeliang 방통:pangtong 법정:fazheng 강유:jiangwei 위연:weiyan 손견:sunjian 손책:sunce 주유:zhouyu 노숙:lusu 여몽:lvmeng 육손:luxun 감녕:ganning 태사자:taishici 주태:zhoutai 황개:huanggai 정보:chengpu 서성:xusheng 정봉:dingfeng 엄준:yanyan 여포:lubu 초선:diaochan 동탁:dongzhuo 원소:yuanshao 안량:yanliang 문추:wenchou 장각:zhangjiao 맹획:menghuo 축융:zhurong 화웅:huaxiong 광개토대왕:gwanggaeto 을지문덕:eulji 연개소문:yeongaesomun 양만춘:yangmanchun 온달:ondal 계백:gyebaek 근초고왕:geunchogo 김유신:kimyushin 김춘추:kimchunchu 견희:zhenji 종회:zhonghui 등애:dengai 육항:lukang 손상향:sunshangxiang 원술:yuanshu 공손찬:gongsunzan 맹달:mengda 동명성왕:dongmyeong 장수왕:jangsu 온조왕:onjo 무령왕:muryeong 진흥왕:jinheung 선덕여왕:seondeok 문무왕:munmu 왕건:wanggeon 강감찬:ganggamchan 윤관:yungwan 척준경:cheokjungyeong 최무선:choemuseon 이성계:yiseonggye 정도전:jeongdojeon 이방원:yibangwon 세종대왕:sejong 이순신:yisunsin 정약용:jeongyakyong 최영:choeyeong 장보고:jangbogo 황진이:hwangjini 주창:zhoucang 방덕:pangde 안중근:ahnjunggeun 김좌진:kimjwajin 김구:kimgu 관우:guanyu_v2 손오공:dlc_01 알렉산더:dlc_02 잔다르크:dlc_03 아서왕:dlc_04 미야모토_무사시:dlc_05 칭기즈칸:dlc_06 클레오파트라:dlc_07 레오니다스:dlc_08 홍길동:dlc_09 전우치:dlc_10 아킬레우스:dlc_11 헤라클레스:dlc_12 토르:dlc_13 오딘:dlc_14 로빈_후드:dlc_15 란슬롯:dlc_16 멀린:dlc_17 나폴레옹:dlc_18 카이사르:dlc_19 한니발:dlc_20 삼장법사:dlc_21 저팔계:dlc_22 사오정:dlc_23 나타:dlc_24 항우:dlc_25 오다_노부나가:dlc_26 사나다_유키무라:dlc_27 블라드_체페슈:dlc_28 임꺽정:dlc_29 구미호:dlc_30').split(' ').forEach(function (p) { var a = p.split(':'); REG[a[0].replace(/_/g, ' ')] = P + a[1] + '_8f'; });
  var sheets = {}, states = typeof WeakMap === 'function' ? new WeakMap() : null;
  var FADE = 70, IMPACT = 0.40;

  function load(path) {
    if (sheets[path]) return sheets[path];
    var s = sheets[path] = { ready: false, meta: null, img: null, bodyH: 0 };
    fetch(path + '.json?v=' + VER).then(function (r) { if (!r.ok) throw new Error('sheet ' + r.status); return r.json(); }).then(function (m) {
      var img = new Image();
      img.onload = function () { s.meta = m; s.img = img; s.bodyH = m.bodyH || measure(img, m); s.ready = true; };
      img.src = path + '.webp?v=' + VER;
    }).catch(function () { /* 실패하면 기존 그림 유지 */ });
    return s;
  }
  /* 대기 동작 첫 칸에서 머리끝~발 기준선 높이를 잰다 (못 재면 셀 높이의 80%) */
  function measure(img, m) {
    try {
      var i = (m.anims.walk || m.anims.idle)[0];
      var cv = document.createElement('canvas'); cv.width = m.cellW; cv.height = m.cellH;
      var g = cv.getContext('2d');
      g.drawImage(img, (i % m.cols) * m.cellW, Math.floor(i / m.cols) * m.cellH, m.cellW, m.cellH, 0, 0, m.cellW, m.cellH);
      var d = g.getImageData(0, 0, m.cellW, m.cellH).data;
      for (var y = 0; y < m.cellH; y++) {
        var n = 0;
        for (var x = Math.round(m.anchorX - m.cellW * 0.12); x < m.anchorX + m.cellW * 0.12; x++) if (d[(y * m.cellW + x) * 4 + 3] > 60) n++;
        if (n > 6) return m.anchorY - y;
      }
    } catch (e) { /* 캔버스를 읽을 수 없음 */ }
    return m.cellH * 0.8;
  }
  /* 전용 영웅 → 황건·근위 이름 → 병종 → 검병 (병과가 있는 부대는 예외 없이 시트) */
  function pathFor(u) {
    if (!u) return null;
    if (u.dlcKey && /^dlc_\d\d$/.test(u.dlcKey)) return P + u.dlcKey + '_8f';
    if (REG[u.name]) return REG[u.name];
    if (!u.cls) return null;
    if (/황건/.test(u.name || '')) return P + 'yellowturban_8f';
    if (/근위|금군|어림/.test(u.name || '')) return P + 'imperial_8f';
    return P + (CLS[u.cls] || 'swordman') + '_8f';
  }

  /* 지금 그려야 할 칸. 상태: hit > attack > walk > idle */
  function frame(u) {
    var p = pathFor(u);
    if (!p || !states || u.aboard) return null;
    var s = load(p);
    if (!s.ready) return null;
    var now = performance.now(), m = s.meta, a = m.anims, pose = u.pose;
    var st = states.get(u);
    if (!st) { st = { i: a.idle[0], prev: a.idle[0], at: 0, walkAt: -1e9, p: 0, hitAt: -1e9 }; states.set(u, st); }
    if (u.hop > 0) st.walkAt = now;
    var state = 'idle', i = a.idle[Math.floor(now / 420) % a.idle.length];
    if (pose && pose.kind === 'stagger') { state = 'hit'; i = (a.hit || a.idle)[0]; }
    else if (pose && (pose.kind === 'lunge' || pose.kind === 'recoil' || pose.kind === 'cast')) {
      state = 'attack';
      var cut = m.attackAt || [0, 0.24, IMPACT, 0.64], k = 0;
      while (k < cut.length - 1 && pose.p >= cut[k + 1]) k++;
      i = a.attack[Math.min(k, a.attack.length - 1)];
      if (pose.kind === 'lunge' && st.p < IMPACT && pose.p >= IMPACT) st.hitAt = now;
      st.p = pose.p;
    } else if (now - st.walkAt < 110) {
      state = 'walk';
      i = a.walk[Math.floor(now / (m.walkMs || 105)) % a.walk.length];
    }
    if (state !== 'attack') st.p = 0;
    var fresh = st.hitAt === now;
    if (i !== st.i) { st.prev = st.i; st.i = i; st.at = now; }
    return { s: s, st: st, i: i, state: state, now: now, fresh: fresh, tgt: pose && pose.tgt };
  }

  function cell(ctx, s, i, x, y, sc) {
    var m = s.meta;
    ctx.drawImage(s.img, (i % m.cols) * m.cellW, Math.floor(i / m.cols) * m.cellH, m.cellW, m.cellH,
      x - m.anchorX * sc, y - m.anchorY * sc, m.cellW * sc, m.cellH * sc);
  }
  /* (x, y) = 발밑, h = 화면에서의 몸 높이 */
  function draw(ctx, f, x, y, h) {
    var s = f.s, sc = h / Math.max(1, s.bodyH), age = f.now - f.st.at, base = ctx.globalAlpha;
    var k = Math.min(1, age / FADE);
    var ease = k * k * (3 - 2 * k);
    /* 타격 칸은 바로 보여 주고, 나머지는 앞 칸을 아래에 남겨 부드럽게 넘긴다 */
    if (ease < 1 && !(f.state === 'attack' && f.st.p >= IMPACT && f.st.p < 0.64)) {
      ctx.globalAlpha = base * (1 - ease);
      cell(ctx, s, f.st.prev, x, y, sc);
      ctx.globalAlpha = base * (0.55 + 0.45 * ease);
    }
    if (f.state === 'attack' && f.st.p >= 0.30 && f.st.p < 0.55) {
      for (var g = 2; g >= 1; g--) { ctx.globalAlpha = base * (0.30 - g * 0.09); cell(ctx, s, f.st.prev, x - g * h * 0.13, y, sc); }
      ctx.globalAlpha = base;
    }
    cell(ctx, s, f.i, x, y, sc);
    ctx.globalAlpha = base;
  }
  /* 흙먼지 · 충격파 · 타격 정지 · 미세 화면 흔들림 */
  function effects(ctx, f, x, y, h) {
    ctx.save();
    if (f.state === 'walk') {
      for (var d = 0; d < 3; d++) {
        var t = ((f.now / 320) + d / 3) % 1;
        ctx.fillStyle = 'rgba(196,170,120,' + (0.45 * (1 - t)).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(x - h * (0.18 + t * 0.34), y - 2 - t * h * 0.14, h * (0.035 + t * 0.06), 0, 6.2832); ctx.fill();
      }
    }
    if (f.fresh) {
      if (f.tgt) f.tgt.flash = 1;
      if (SK.battleHitStop) SK.battleHitStop(70);
      var c = ctx.canvas;
      if (c && c.animate) c.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(3px,-2px)' }, { transform: 'translate(-3px,1px)' }, { transform: 'translate(0,0)' }], { duration: 130, composite: 'add' });
    }
    var w = (f.now - f.st.hitAt) / 220;
    if (w >= 0 && w < 1) {
      var e = 1 - (1 - w) * (1 - w);
      ctx.strokeStyle = 'rgba(214,255,190,' + (0.85 * (1 - w)).toFixed(3) + ')';
      ctx.lineWidth = 4 * (1 - w) + 1;
      ctx.beginPath(); ctx.ellipse(x + h * 0.45, y - 4, h * (0.15 + e * 0.6), h * (0.06 + e * 0.22), 0, 0, 6.2832); ctx.stroke();
    }
    ctx.restore();
  }

  SK.SpriteAnim = { register: function (key, path) { REG[key] = path; load(path); }, has: function (u) { var p = pathFor(u); return !!(p && !u.aboard && load(p).ready); }, frame: frame, draw: draw, effects: effects };
})();
