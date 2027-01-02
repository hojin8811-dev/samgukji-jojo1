/* v7.58 — 데이터(JSON) 기반 연속 모션 재생기
 * 새 시트 추가: REG 에 '장수 이름' 또는 병종 키(u.unit / u.cls)와 시트 경로(확장자 제외)를 한 줄 넣는다.
 * JSON: cellW, cellH, cols, anchorX, anchorY, anims{idle,walk,attack,hit?}, (선택) walkMs, attackAt[], bodyH
 * 등록이 없거나 그림을 못 읽으면 null 을 돌려주어 기존 그림이 그대로 그려진다. */
(function () {
  'use strict';
  var SK = window.SK = window.SK || {};
  var VER = '335';
  var P = 'assets/sprites/';
  var REG = {}, CLS = { geombyung:'swordman', gunwoong:'swordman', mudoga:'swordman', yasubyung:'swordman', changbyung:'spearman', gibi:'cavalry', gunggi:'cavalry', gungsu:'archer', yeonnobyung:'crossbow', chaeksa:'strategist', pungsusa:'strategist', dosa:'strategist', muhui:'strategist', gunakdae:'strategist', pocha:'siege', balseokcha:'siege', sanjeok:'bandit', sujeok:'bandit', deunggabyung:'shieldman' };
  ('서서:xushu 조조:caocao 유비:liubei 손권:sunquan 하후돈:xiahoudun 하후연:xiahouyuan 장료:zhangliao 전위:dianwei 허저:xuchu 서황:xuhuang 장합:zhanghe 순욱:xunyu 순유:xunyou 곽가:guojia 가후:jiaxu 사마의:simayi 조인:caoren 조비:caopi 장비:zhangfei 조운:zhaoyun 마초:machao 황충:huangzhong 제갈량:zhugeliang 방통:pangtong 법정:fazheng 강유:jiangwei 위연:weiyan 손견:sunjian 손책:sunce 주유:zhouyu 노숙:lusu 여몽:lvmeng 육손:luxun 감녕:ganning 태사자:taishici 주태:zhoutai 황개:huanggai 정보:chengpu 서성:xusheng 정봉:dingfeng 엄안:yanyan 여포:lubu 초선:diaochan 동탁:dongzhuo 원소:yuanshao 안량:yanliang 문추:wenchou 장각:zhangjiao 맹획:menghuo 축융:zhurong 화웅:huaxiong 광개토대왕:gwanggaeto 을지문덕:eulji 연개소문:yeongaesomun 양만춘:yangmanchun 온달:ondal 계백:gyebaek 근초고왕:geunchogo 김유신:kimyushin 김춘추:kimchunchu 견희:zhenji 종회:zhonghui 등애:dengai 육항:lukang 손상향:sunshangxiang 원술:yuanshu 공손찬:gongsunzan 맹달:mengda 동명성왕:dongmyeong 장수왕:jangsu 온조왕:onjo 무령왕:muryeong 진흥왕:jinheung 선덕여왕:seondeok 문무왕:munmu 왕건:wanggeon 강감찬:ganggamchan 윤관:yungwan 척준경:cheokjungyeong 최무선:choemuseon 이성계:yiseonggye 정도전:jeongdojeon 이방원:yibangwon 세종대왕:sejong 이순신:yisunsin 정약용:jeongyakyong 최영:choeyeong 장보고:jangbogo 황진이:hwangjini 주창:zhoucang 방덕:pangde 안중근:ahnjunggeun 김좌진:kimjwajin 김구:kimgu 관우:guanyu_v2 손오공:dlc_01 알렉산더:dlc_02 잔다르크:dlc_03 아서왕:dlc_04 미야모토_무사시:dlc_05 칭기즈칸:dlc_06 클레오파트라:dlc_07 레오니다스:dlc_08 홍길동:dlc_09 전우치:dlc_10 아킬레우스:dlc_11 헤라클레스:dlc_12 토르:dlc_13 오딘:dlc_14 로빈_후드:dlc_15 란슬롯:dlc_16 멀린:dlc_17 나폴레옹:dlc_18 카이사르:dlc_19 한니발:dlc_20 삼장법사:dlc_21 저팔계:dlc_22 사오정:dlc_23 나타:dlc_24 항우:dlc_25 오다_노부나가:dlc_26 사나다_유키무라:dlc_27 블라드_체페슈:dlc_28 임꺽정:dlc_29 구미호:dlc_30').split(' ').forEach(function (p) { var a = p.split(':'); REG[a[0].replace(/_/g, ' ')] = P + a[1] + '_8f'; });

  /* ══ v7.60a — A급 장수 전용 8프레임 시트 132종 전수 등록 (js/sprite_anim.js VER 332) ══
     붙이는 규칙: '한글 이름:pinyin' — 이름은 data/generals.json 의 name(게임 표기)과 글자까지 같아야 한다.
     각 시트의 *_8f.json notes 머리에 적힌 한글 이름과 generals.json id·병과를 대조해 등록했다(132종 전부 tier A).
     ※ 이름이 겹치거나 시트를 일부러 붙이지 않은 것 — 파일은 assets/sprites 에 그대로 둔다.
        · '장익'  ← zhangyi2_8f (id 137 창병, 녹회색 투구·장창). zhangyi_8f 는 같은 이름표의 2번째(Part 2b) 시트로
          그림이 털망토·철퇴·올가미(야수병 계열)라서 붙이지 않았다. zhangyi2_8f 의 notes 는 이 그림을 '장억'(id 87
          야수병, 현재 전용 시트 없음)에 붙이길 권하지만, 이번 등록은 brief 대로 '장익' 한 곳만 잇고 장억은 보류한다.
        · '주창'  ← S급 zhoucang_8f 유지. zhoucang_v2_8f 는 A급 리디자인(Part 2b)이라 등록하지 않는다.
        · '관우'  ← guanyu_v2_8f 유지(걷기 4프레임 보폭 개선판). guanyu_8f 는 옛 판(걷기 프레임이 거의 같은 자세)이라
          등록하지 않는다.
        · '장포'←zhangbao_8f(id 123 창병) · '장보'←zhangbao2_8f(id 175 군웅 도사) · '장수'←zhangxiu_8f(id 232 위 궁기).
          '장수' 키는 '장수왕'(jangsu_8f, id 184)과 다른 키라 덮어쓰지 않는다.
        · 병종 공용 시트(cls·이름 규칙으로 이미 쓰임): swordman·spearman·cavalry·archer·crossbow·strategist·siege·
          bandit·shieldman(deunggabyung)·yellowturban(이름 '황건')·imperial(이름 '근위|금군|어림') — REG 에 넣지 않는다.
        · 남은 공용·옛 시트 4종: elite_cav(정예 기병)·naval(수군)·tiger_cav(호기병) 는 이에 해당하는 병과 키(cls)나
          부대 이름이 data/classes.json·battle 코드에 없어 붙이지 않았다(그림만 보관). guanyu_8f 는 위 참고. */
  ('조홍:caohong 우금:yujin 악진:yuejin 이전:lidian 관평:guanping 미방:mifang 손건:sunqian 간옹:jianyong 능통:lingtong 올돌골:wutugu 진궁:chengong 전풍:tianfeng 저수:jushou 유벽:liupi 흑치상지:heukchisangji 성충:seongchung 흥수:heungsu 관창:gwanchang 이사부:isabu 거칠부:geochilbu 김수로:kimsuro 허황옥:heohwangok 유엽:liuye 마균:majun 제갈첨:zhugezhan 진도:chendao 능조:lingcao 반장:panzhang 보연사:bulianshi 채문희:caiwenji 고순:gaoshun 학소:haozhao 조식:caozhi 조진:caozhen 조휴:caoxiu 하후상:xiahoushang 만총:manchong 문빙:wenpin 왕기:wangji 사마사:simashi 사마소:simazhao 양호:yanghu 두예:duyu 진군:chenqun 화흠:huaxin 종요:zhongyao 정욱:chengyu 유선:liushan 관흥:guanxing 장포:zhangbao 마대:madai 요화:liaohua 왕평:wangping 장완:jiangwan 비의:feiyi 동윤:dongyun 마속:masu 마량:maliang 이엄:liyan 오의:wuyi 황권:huangquan 유봉:liufeng 장익:zhangyi2 곽준:huojun 부첨:fuqian 장소:zhangzhao 장굉:zhanghong 제갈근:zhugejin 보즐:buzhi 고옹:guyong 주환:zhuhuan 주연:zhuran 반준:panjun 한당:handang 진무:chenwu 동습:dongxi 송겸:songqian 가화:jiahua 전종:quanzong 대교:daqiao 소교:xiaoqiao 우번:yufan 제갈각:zhugeke 기령:jiling 유표:liubiao 유장:liuzhang 마등:mateng 한수:hansui 장로:zhanglu 도겸:taoqian 공융:kongrong 심배:shenpei 봉기:pangji 곽도:guotu 허유:xuyou 장보:zhangbao2 장량:zhangliang 타사대왕:duosi 목록대왕:muludawang 이유:liru 왕윤:wangyun 유리명왕:yuri 대무신왕:daemusin 명림답부:myeongnimdapbu 을파소:eulpaso 고국천왕:gogukcheon 밀우:miru 유유:yuyu 성왕:seongwang 의자왕:uijawang 복신:boksin 사다함:sadaham 김인문:kiminmun 원효:wonhyo 하후현:xiahouxuan 장패:zangba 주령:zhuling 이통:litong 곽회:guohuai 진태:chentai 서질:xuzhi 손례:sunli 전예:tianyu 문흠:wenqin 관구검:guanqiujian 제갈탄:zhugedan 왕릉:wangling 가충:jiachong 모개:maojie 최염:cuiyan 양수:yangxiu 장수:zhangxiu').split(' ').forEach(function (p) { var a = p.split(':'); REG[a[0].replace(/_/g, ' ')] = P + a[1] + '_8f'; });

  /* ══ v7.61 — A급 장수 전용 시트 Part 8a·8b 20종 + 장억(zhangyi_8f) 1종 추가 (REG 257 → 278 키) ══
     · 8a(10) 진등·관색·관은병·황월영·미축·사마염·왕원희·신헌영·양의·장성채 — 각 *_8f.json 의 한글 이름·id 를 generals.json 과 대조.
     · 8b(10) 등지·하제·장흠·감택·유파·나헌·여대·마충·손등·손환.
     · '장억'(id 87 촉 야수병) ← zhangyi_8f (털망토·철퇴 그림 — v7.60a 주석의 보류 건을 이번에 연결).
       '장익'(id 137 촉 창병)은 zhangyi2_8f 그대로라 이름이 서로 겹치지 않는다(등록 후 278키 중복 0 확인). */
  ('진등:chendeng 관색:guansuo 관은병:guanyinping 황월영:huangyueying 미축:mizhu 사마염:simayan 왕원희:wangyuanji 신헌영:xinxianying 양의:yangyi 장성채:zhangxingcai 등지:dengzhi 하제:heqi 장흠:jiangqin 감택:kanze 유파:liuba 나헌:luoxian 여대:lvdai 마충:mazhong 손등:sundeng 손환:sunhuan 장억:zhangyi').split(' ').forEach(function (p) { var a = p.split(':'); REG[a[0].replace(/_/g, ' ')] = P + a[1] + '_8f'; });

  /* ══ v7.63 — A급 장수 전용 시트 Part 9a·9b 20종 추가 (REG 278 → 298 키) ══
     · 9a(10) 엄준(50·오 풍수사)·장연(288·군웅 산적)·근초고태자(291)·고이왕(292)·동천왕(293)·미천왕(294)·
       법흥왕(296)·지증왕(297)·진덕여왕(298)·월명사(300) — 각 *_8f.json 의 한글 이름·id 를 data/generals.json 과 대조.
     · 9b(10) 고선지(301)·서희(304)·궁예(307)·견훤(308)·신숭겸(309)·복지겸(310)·배현경(311)·홍유(312)·
       최치원(313)·도선국사(314).
     · 기존 278키와 이름 겹침 0 (등록 후 298키). */
  ('엄준:yanjun 장연:zhangyan 근초고태자:geunchogo_prince 고이왕:goiwang 동천왕:dongcheonwang 미천왕:micheonwang 법흥왕:beopheungwang 지증왕:jijeungwang 진덕여왕:jindeok 월명사:wolmyeongsa 고선지:goseonji 서희:seohui 궁예:gungye 견훤:gyeonhwon 신숭겸:sinsunggyeom 복지겸:bokjigyeom 배현경:baehyeongyeong 홍유:hongyu 최치원:choechiwon 도선국사:doseon').split(' ').forEach(function (p) { var a = p.split(':'); REG[a[0].replace(/_/g, ' ')] = P + a[1] + '_8f'; });
  /* ══ v7.65 — A급 장수 전용 시트 Part 10a·10b·11a·11b·12a·12b·13 67종 추가 (REG 298 → 365 키 · 전용 시트 381장 전수 연결) ══
     · 10a(10) 양규(315)·김숙흥(316)·지채문(317)·이자연(318)·김부식(319)·묘청(320)·정중부(321)·경대승(323)·최충헌(324)·김취려(325)
     · 10b(10) 박서(326)·김경손(327)·배중손(329)·김통정(330)·공민왕(332)·정지(335)·정몽주(339)·남은(341)·조준(342)·하륜(343)
     · 11a(10) 황희(344)·장영실(347)·김종서(348)·이징옥(349)·성삼문(350)·신숙주(351)·한명회(352)·세조(353)·권율(355)·곽재우(356)
     · 11b(10) 김시민(357)·조헌(358)·고경명(359)·정발(360)·이억기(362)·김덕령(363)·서산대사(364)·사명대사(365)·유성룡(366)·이황(368)
     · 12a(10) 이이(369)·이규보(371)·설총(373)·임경업(374)·김응하(375)·검모잠(378)·이각(388)·곽사(389)·왕준(416)·문앙(418)
     · 12b(10) 마운록(432)·동화(434)·이밀(449)·유찬(462)·여거(460)·오언(464)·손분(453)·시적(463)·도황(465)·주이(461)
     · 13(7)   공손연(475)·사섭(480)·채모(493)·괴량(495)·괴월(496)·초고왕(586)·홍범도(594)
     각 *_8f.json 의 한글 이름·id·세력·tier(A급)·병과·특기를 data/generals.json 과 대조(67/67 일치), 기존 298키와 이름 겹침 0(등록 후 365키).
     남은 16장은 병종·이름 규칙 공용 시트(swordman·spearman·cavalry·archer·crossbow·strategist·siege·bandit·shieldman·yellowturban·imperial)와
     보류한 옛 시트(elite_cav·naval·tiger_cav·guanyu·zhoucang_v2) — REG 에 넣지 않는다. */
  ('양규:yanggyu 김숙흥:kimsukheung 지채문:jichaemun 이자연:ijayeon 김부식:kimbusik 묘청:myocheong 정중부:jeongjungbu 경대승:gyeongdaeseung 최충헌:choechungheon 김취려:kimchwihyeo').split(' ').forEach(function (p) { var a = p.split(':'); REG[a[0].replace(/_/g, ' ')] = P + a[1] + '_8f'; }); /* Part 10a (10) */
  ('박서:bakseo 김경손:kimgyeongson 배중손:baejungson 김통정:kimtongjeong 공민왕:gongminwang 정지:jeongji 정몽주:jeongmongju 남은:nameun 조준:jojun 하륜:haryun').split(' ').forEach(function (p) { var a = p.split(':'); REG[a[0].replace(/_/g, ' ')] = P + a[1] + '_8f'; }); /* Part 10b (10) */
  ('황희:hwanghui 장영실:jangyeongsil 김종서:kimjongseo 이징옥:yijingok 성삼문:seongsammun 신숙주:shinsukju 한명회:hanmyeonghoe 세조:sejo 권율:kwonyul 곽재우:gwakjaewoo').split(' ').forEach(function (p) { var a = p.split(':'); REG[a[0].replace(/_/g, ' ')] = P + a[1] + '_8f'; }); /* Part 11a (10) */
  ('김시민:kimsimin 조헌:joheon 고경명:gogyeongmyeong 정발:jeongbal 이억기:yieokgi 김덕령:kimdeokryeong 서산대사:seosandaesa 사명대사:samyeongdaesa 유성룡:yuseongryong 이황:yihwang').split(' ').forEach(function (p) { var a = p.split(':'); REG[a[0].replace(/_/g, ' ')] = P + a[1] + '_8f'; }); /* Part 11b (10) */
  ('이이:yiyi 이규보:yigyubo 설총:seolchong 임경업:imgyeongeop 김응하:kimeungha 검모잠:geommojam 이각:lijue 곽사:guosi 왕준:wangjun 문앙:wenyang').split(' ').forEach(function (p) { var a = p.split(':'); REG[a[0].replace(/_/g, ' ')] = P + a[1] + '_8f'; }); /* Part 12a (10) */
  ('마운록:mayunlu 동화:donghe 이밀:limi 유찬:liuzan 여거:luju 오언:wuyan 손분:sunben 시적:shiji 도황:taohuang 주이:zhuyi').split(' ').forEach(function (p) { var a = p.split(':'); REG[a[0].replace(/_/g, ' ')] = P + a[1] + '_8f'; }); /* Part 12b (10) */
  ('공손연:gongsunyuan 사섭:shixie 채모:caimao 괴량:kuailiang 괴월:kuaiyue 초고왕:chogowang 홍범도:hongbeomdo').split(' ').forEach(function (p) { var a = p.split(':'); REG[a[0].replace(/_/g, ' ')] = P + a[1] + '_8f'; }); /* Part 13 (7) */
  var sheets = {}, states = typeof WeakMap === 'function' ? new WeakMap() : null;
  var FADE = 70, IMPACT = 0.40;

  function load(path) {
    if (sheets[path]) return sheets[path];
    var s = sheets[path] = { ready: false, meta: null, img: null, bodyH: 0 };
    fetch(path + '.json?v=' + VER).then(function (r) { if (!r.ok) throw new Error('sheet ' + r.status); return r.json(); }).then(function (m) {
      var img = new Image();
      img.onload = function () { s.meta = m; s.img = img; var bb = measure(img, m); s.bodyH = bb.h; s.footY = bb.footY; s.ready = true; };
      img.src = path + '.webp?v=' + VER;
    }).catch(function () { /* 실패하면 기존 그림 유지 */ });
    return s;
  }
  /* v7.77 — 대기 첫 칸에서 투명 여백을 뺀 실제 그림 영역(bbox)을 잰다. 결과는 시트마다 한 번만 재어 s 에 둔다. */
  function measure(img, m) {
    try {
      var i = (m.anims.idle || m.anims.walk)[0];
      var cv = document.createElement('canvas'); cv.width = m.cellW; cv.height = m.cellH;
      var g = cv.getContext('2d');
      g.drawImage(img, (i % m.cols) * m.cellW, Math.floor(i / m.cols) * m.cellH, m.cellW, m.cellH, 0, 0, m.cellW, m.cellH);
      var d = g.getImageData(0, 0, m.cellW, m.cellH).data, top = -1, bot = -1;
      for (var y = 0; y < m.cellH; y++) {
        var n = 0;
        for (var x = 0; x < m.cellW; x++) if (d[(y * m.cellW + x) * 4 + 3] > 40) n++;
        if (n > 2) { if (top < 0) top = y; bot = y; }
      }
      if (top >= 0) return { h: bot - top + 1, footY: bot + 1 };
    } catch (e) { /* 캔버스를 읽을 수 없음 */ }
    return { h: m.bodyH || m.cellH * 0.8, footY: m.anchorY };
  }
  /* 전용 영웅 → 황건·근위 이름 → 병종 → 검병 (병과가 있는 부대는 예외 없이 시트) */
  function pathFor(u) {
    if (!u) return null;
    if (u.dlcKey && /^dlc_\d\d$/.test(u.dlcKey)) return P + u.dlcKey + '_8f';
    if (REG[u.name]) return REG[u.name];
    if (!u.cls) return null;
    var ride = u.cls === 'gibi' || u.cls === 'gunggi';   /* v7.77 — 기병·궁기는 이름이 황건·근위여도 말 탄 시트 */
    if (!ride && /황건/.test(u.name || '')) return P + 'yellowturban_8f';
    if (!ride && /근위|금군|어림/.test(u.name || '')) return P + 'imperial_8f';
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
      x - m.anchorX * sc, y - s.footY * sc, m.cellW * sc, m.cellH * sc);
  }
  /* (x, y) = 발밑, h = 화면에서의 몸 높이 */
  function draw(ctx, f, x, y, h) {
    var s = f.s, sc = h / Math.max(1, s.bodyH), age = f.now - f.st.at, base = ctx.globalAlpha;
    var k = Math.min(1, age / FADE);
    var ease = k * k * (3 - 2 * k);
    /* v7.61 — 대기 중 1칸 idle 시트도 아주 약하게 숨을 쉰다: ±1.5% 미세 상하 호흡(발밑 고정).
       부대마다 위상을 달리해 여럿이 나란히 서 있어도 한 몸처럼 움직이지 않는다. */
    var idleBreath = f.state === 'idle';
    if (idleBreath) {
      var phb = ((Math.round(x * 0.05) + Math.round(y * 0.07)) % 7) * 0.9;
      var bob = 1 + 0.015 * Math.sin(f.now / 1000 * 2.4 + phb);
      if (Math.abs(bob - 1) > 0.0002) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1 - (bob - 1) * 0.5, bob);
        ctx.translate(-x, -y);
      } else idleBreath = false;
    }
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
    if (idleBreath) ctx.restore();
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

  /* v7.77 — 말·맹수가 아직 그려져 있지 않은 시트: 92% 로 키우지 않는다 (그림이 들어오면 이름을 뺀다) */
  var NO_MOUNT = 'xiahoudun_8f zhangliao_8f caoren_8f guanyu_v2_8f zhaoyun_8f machao_8f jiangwei_8f sunce_8f lubu_8f yanliang_8f huaxiong_8f kimyushin_8f muryeong_8f yibangwon_8f kimjwajin_8f xiahouyuan_8f huangzhong_8f taishici_8f wenchou_8f sunshangxiang_8f gongsunzan_8f dongmyeong_8f yiseonggye_8f menghuo_8f zhurong_8f zhangyi_8f duosi_8f muludawang_8f mazhong_8f lvdai_8f taohuang_8f swordman_8f'.split(' ');
  function noMount(u) { var p = pathFor(u); return !!p && NO_MOUNT.indexOf(p.slice(P.length)) >= 0; }
  SK.SpriteAnim = { noMount: noMount, register: function (key, path) { REG[key] = path; load(path); }, has: function (u) { var p = pathFor(u); return !!(p && !u.aboard && load(p).ready); }, frame: frame, draw: draw, effects: effects };
})();
