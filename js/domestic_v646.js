/* ═══════════════════════════════════════════════════════════════════════
   js/domestic_v646.js — v6.46
   ① 성안 돌발 사건(딜레마) 17종(v7.19에서 코믹 5종 추가) — 달이 바뀔 때 내 성 1곳에 1건.
      · 내정 탭 맨 위 금테 카드에 뜨고, 누르면 선택 창(옻칠 목판).
      · 선택지마다 예상 비용·위험·보상 힌트를 적고, 고르면 결과가 바로 반영된다.
      · 그 달 안에 고르지 않으면 사건은 흘러간다(다음 달에 새 사건).
   ② 내정 → 전투 직결 지원 — "내가 성을 잘 가꾼 덕에 이번 전투가 쉽다"
      · 훈련도 ≥75 또는 치안 ≥80 → 선봉 사기 +6~8 · 개전 공세 +5%(2턴)
      · 상업·농업 ≥70 → 공성 보정(적 성문 내구 −5~8%)
      · 성벽 ≥85(또는 사건 보상 '성벽 자재') → 수성전 성문 내구 +12~15% · 성문 앞 함정 +1
      · 사건 보상 '화약' → 다음 공성전 기름통 +1 (야전이면 전술 지원 +3%)
      · 같은 효과는 전투 1회당 한 번만, 값은 CAP 안에서 잘린다(중첩 없음).
   밸런스 원칙(사용자 지시 2026-12-01 "밸런스 망치지 않는 선에서"):
      · 사건 보상은 금 ±800 · 군량 ±1,000 · 인구 ±900 · 병력 ±350 · 민심·치안 ±8 ·
        농업·상업·성벽·훈련 ±6 을 넘지 않는다 (CAP).
      · 장수 등용은 B·C급만·30% 확률, 보물은 일반·희귀 등급만·낮은 확률.
      · 전투 지원은 사기 +8 · 공격 +5%(+3%) · 성문 −8% · 성문 +15% · 함정 1 · 기름통 1 이 상한.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var SK = (window.SK = window.SK || {});

  /* ── 밸런스 상한 ─────────────────────────────────────────────── */
  var CAP = {
    gold: 800, food: 1000, pop: 900, troops: 350,
    loyalty: 8, order: 8, agri: 6, comm: 6, def: 6, train: 6,
    morale: 8, atk: 0.05, atkTurns: 2, gateCut: 0.08, gateBoost: 0.15, trap: 1, oil: 1
  };
  var CHANCE = 0.55;          // 달마다 사건이 날 확률
  var FIRST_TURN = 2;         // 1년차 1월(입문)에는 열지 않는다

  function num(v, d) { var n = Number(v); return isFinite(n) ? n : Number(d) || 0; }
  function fmt(n) { return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function r0(n) { return Math.round(Number(n) || 0); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function josa(w, k) { return SK.josa ? SK.josa(w, k) : w; }
  function cityName(id) { return (SK.CITY && SK.CITY[id] && SK.CITY[id].name) || '성'; }
  function sign(n) { return (n > 0 ? '+' : '−') + fmt(Math.abs(n)); }

  /* ═══════════════════════════════════════════════════════════════
     사건 정의 — 12종. 각 선택지는 need(요구 자원) · hint(예상) · run(결과).
     fx 단위: 금·군량·인구·병력은 명, 민심·치안·농업·상업·성벽·훈련은 포인트.
     ═══════════════════════════════════════════════════════════════ */
  var EVENTS = [
    {
      id: 'merchant_west', seal: '商', weight: 10,
      title: '수상한 서역 상인',
      text: '성문 앞에 낙타 두 마리와 향내가 멀리 퍼지는 수레가 섰습니다. 두건을 깊이 눌러쓴 상인이 은밀히 속삭입니다. “대인, 이 상자 안에 뭐가 들었을 것 같소? 값은 후하게 쳐 주겠소만.”',
      opts: [
        { key: 'buy', label: '큰돈을 걸고 상자를 산다', hint: '금 −600 · 35% 희귀 보물 / 45% 금 −300 / 20% 쪽박',
          need: { gold: 600 },
          run: function (cs, s) {
            if (Math.random() < 0.35) {
              var t = grantTreasure(s, ['희귀']);
              if (t) return { text: '상자를 열자 은은한 빛이 새어 나옵니다. ' + t.name + ' — 값은 충분히 했습니다.', fx: { gold: -600 }, item: t.name };
            }
            if (Math.random() < 0.7) return { text: '상자 안은 값싼 향료뿐이었습니다. 상인이 “아이고, 손님 복이… ” 하며 금 300을 돌려줍니다.', fx: { gold: -300 } };
            return { text: '상자는 썩은 가죽 냄새만 풍겼습니다. 돌아보니 상인과 낙타가 이미 사라졌습니다.', fx: { gold: -600 } };
          } },
        { key: 'haggle', label: '값을 깎아 안전하게 산다', hint: '금 −250 · 12% 희귀 보물 / 아니면 금 −130',
          need: { gold: 250 },
          run: function (cs, s) {
            if (Math.random() < 0.12) {
              var t = grantTreasure(s, ['희귀', '일반']);
              if (t) return { text: '흥정 끝에 헐값으로 산 상자에서 ' + (SK.josa ? SK.josa(t.name, 'i') : t.name + '이(가)') + ' 나왔습니다. 상인의 얼굴이 굳었습니다.', fx: { gold: -250 }, item: t.name };
            }
            return { text: '상자를 반쯤 열어 보니 그럭저럭 쓸 만한 물건. 나머지는 돌려주고 금 120을 받았습니다.', fx: { gold: -130 } };
          } },
        { key: 'seize', label: '정체를 캐물어 몰수한다', hint: '금 +400 · 민심 −4 · 치안 −3',
          run: function (cs, s) {
            return { text: '값을 대라 다그치자 상인이 낙타를 끌고 달아났습니다. 수레엔 금화가 남았지만, 백성들이 “군주가 남의 물건을 뺏었다”고 수군거립니다.', fx: { gold: 400, loyalty: -4, order: -3 } };
          } },
      ],
    },
    {
      id: 'wanderer_hero', seal: '俠', weight: 9,
      title: '떠돌이 호걸의 방문',
      text: '낡은 갑옷에 큰 창 하나를 든 사내가 성문을 두드립니다. “한 끼 먹여 주면 이 몸, 힘을 보태겠소. 다만 내 창을 먼저 이겨야 할 거요.”',
      opts: [
        { key: 'feast', label: '군량으로 대접하고 등용을 청한다', hint: '군량 −500 · 30% B·C급 장수 합류 / 아니면 민심 +2',
          need: { food: 500 },
          run: function (cs, s) {
            if (Math.random() < 0.30) {
              var g = pickWanderer(s, ['B', 'C']);
              if (g) {
                var h = SK.makeHero ? SK.makeHero(g.name, cityIdOf(cs), SK.joinLevelOf ? SK.joinLevelOf(g) : 1) : null;
                if (h && SK.addHero && SK.addHero(s, h)) {
                  h.loyal = 62;
                  return { text: '술그릇을 세 번 비우더니 사내가 무릎을 꿇습니다. “이 몸, ' + g.name + (SK.josaPart ? SK.josaPart(g.name, 'i') : '(이)') + '라 하오. 따르겠소.”', fx: { food: -500, loyalty: 2 }, join: g.name };
                }
              }
            }
            return { text: '배를 채운 사내는 고맙다며 떠났습니다. “다음에 또 부르시오.” — 성안에 그럴싸한 이야깃거리가 하나 늘었습니다.', fx: { food: -500, loyalty: 2 } };
          } },
        { key: 'duel', label: '비무로 실력을 본다', hint: '35% 훈련도 +4 · 명성 +3 / 65% 민심 −2',
          run: function (cs, s) {
            if (Math.random() < 0.35) {
              return { text: '창끝이 허공을 갈랐습니다. 성문 앞에 모인 병사들이 함성을 질렀고, 사내는 웃으며 다음을 기약하고 떠났습니다. 병사들의 눈빛이 달라졌습니다.', fx: { train: 4, loyalty: 2 } };
            }
            return { text: '사내의 창이 병졸 하나를 스치듯 넘어뜨렸습니다. 다친 이는 없었지만 “성안 사람이 길거리 싸움에 당했다”는 소문이 남았습니다.', fx: { loyalty: -2 } };
          } },
        { key: 'pass', label: '그냥 보낸다', hint: '민심 +1 · 아무 일 없음',
          run: function () { return { text: '사내는 쓸쓸히 돌아섰습니다. 백성들은 “군주도 사람 볼 줄 안다”며 조용히 고개를 끄덕였습니다.', fx: { loyalty: 1 } }; } },
      ],
    },
    {
      id: 'refugees', seal: '民', weight: 10,
      title: '전쟁 유민 행렬',
      text: '북쪽에서 전화를 피해 온 유민 수백 명이 성 밖에 모였습니다. 아이를 업은 여인과 지팡이를 짚은 노인이 성문을 바라봅니다.',
      opts: [
        { key: 'accept', label: '모두 받아들인다', hint: '인구 +900 · 군량 −800 · 민심 +5',
          need: { food: 800 },
          run: function () { return { text: '성문을 열자 유민들이 눈물을 훔치며 들어왔습니다. 곳간은 얇아졌지만 성안엔 사람 냄새가 가득해졌습니다.', fx: { pop: 900, food: -800, loyalty: 5 } }; } },
        { key: 'settle', label: '정착금을 주고 이웃 고을로 보낸다', hint: '금 −400 · 민심 +3 · 치안 +2',
          need: { gold: 400 },
          run: function (cs, s) {
            return { text: '정착금과 길잡이를 붙여 보냈습니다. 유민들은 몇 번이고 절을 했고, 성안은 어수선해지지 않았습니다.', fx: { gold: -400, loyalty: 3, order: 2 } };
          } },
        { key: 'close', label: '성문을 닫는다', hint: '치안 +4 · 민심 −6',
          run: function () { return { text: '성문이 무겁게 닫혔습니다. 밤새 성 밖에서 아이 우는 소리가 들렸고, 성안 사람들도 창문을 닫았습니다.', fx: { order: 4, loyalty: -6 } }; } },
      ],
    },
    {
      id: 'powder_smuggler', seal: '火', weight: 7,
      title: '밀매 화약 장수',
      text: '밤에 두건을 쓴 사내가 성벽 아래로 다가와 기름 항아리를 내밀었습니다. “관군 몰래 들여온 화약이오. 성문 하나쯤 태우고도 남을 양이지.”',
      opts: [
        { key: 'buy', label: '화약을 통째로 산다', hint: '금 −700 · 다음 공성전 기름통 +1',
          need: { gold: 700 },
          ready: function (s) { return stock(s).powder < 2; },
          readyMsg: '성고에 화약이 이미 2통 — 더 들이면 습기만 찹니다',
          run: function (cs, s) {
            stock(s).powder = Math.min(2, stock(s).powder + 1);
            return { text: '항아리를 성고 깊숙이 들였습니다. 다음 공성전에서 이 화약이 기름통 하나로 터집니다.', fx: { gold: -700 }, item: '화약 비축 +1' };
          } },
        { key: 'half', label: '반값으로 흥정한다', hint: '금 −400 · 50% 화약 비축 / 50% 젖은 화약(민심 −2)',
          need: { gold: 400 },
          ready: function (s) { return stock(s).powder < 2; },
          readyMsg: '성고에 화약이 이미 2통입니다',
          run: function (cs, s) {
            if (Math.random() < 0.5) {
              stock(s).powder = Math.min(2, stock(s).powder + 1);
              return { text: '흥정 끝에 반값에 넘겨받았습니다. 항아리 뚜껑을 열자 자극적인 냄새가 코를 찔렀습니다.', fx: { gold: -400 }, item: '화약 비축 +1' };
            }
            return { text: '항아리 밑바닥이 젖어 있었습니다. 불붙이기 전에 연기만 나는 화약 — 성안에 웃음거리가 됐습니다.', fx: { gold: -400, loyalty: -2 } };
          } },
        { key: 'arrest', label: '밀매상을 붙잡아 관에 넘긴다', hint: '금 +300 · 치안 +5 · 민심 +2',
          run: function () { return { text: '성문지기가 사내를 덮쳤습니다. 몸에서 금화 주머니가 쏟아졌고, 백성들은 “요즘 순찰이 촘촘하다”며 안심했습니다.', fx: { gold: 300, order: 5, loyalty: 2 } }; } },
      ],
    },
    {
      id: 'corrupt_official', seal: '貪', weight: 9,
      title: '부패한 관리 적발',
      text: '성고 장부가 이상합니다. 곡식 1,000섬이 연기처럼 사라졌는데, 담당 관리의 집은 어느새 새 기와집이 올라갔습니다.',
      opts: [
        { key: 'confiscate', label: '재산을 몰수한다', hint: '금 +600 · 민심 +2',
          run: function () { return { text: '기와집과 곳간을 모두 몰수했습니다. “역시 우리 군주님” 소리가 성안에 퍼졌습니다.', fx: { gold: 600, loyalty: 2 } }; } },
        { key: 'punish', label: '공개 처벌로 본보기를 세운다', hint: '치안 +6 · 민심 +4',
          run: function () { return { text: '성문 앞에서 죄를 낭독하고 곤장을 쳤습니다. 관청 사람들의 허리가 그날부터 곧아졌습니다.', fx: { order: 6, loyalty: 4 } }; } },
        { key: 'cover', label: '조용히 덮고 뇌물을 받는다', hint: '금 +200 · 민심 −5 · 치안 −3',
          run: function () { return { text: '돈주머니는 받았습니다. 다만 그날부터 성안 사람들이 관아 앞을 지날 때 고개를 돌립니다.', fx: { gold: 200, loyalty: -5, order: -3 } }; } },
      ],
    },
    {
      id: 'harvest_feast', seal: '農', weight: 10,
      title: '풍년 — 잔치냐 비축이냐',
      text: '올해 곡식이 유난히 잘 익었습니다. 백성들은 성문 앞에서 잔치를 청하고, 참모는 곳간을 채우자고 합니다.',
      opts: [
        { key: 'feast', label: '성안 잔치를 연다', hint: '군량 −600 · 민심 +7',
          need: { food: 600 },
          run: function () { return { text: '성안 광장에 큰 솥이 걸렸습니다. 노래와 북소리가 밤새 이어졌고, 다음 날 아침 순찰대의 발걸음마저 가벼웠습니다.', fx: { food: -600, loyalty: 7 } }; } },
        { key: 'store', label: '전부 곳간에 넣는다', hint: '군량 +1,000 · 민심 −4',
          run: function () { return { text: '수레가 밤새 오갔습니다. 곳간이 가득 찼지만, 아이들은 “이번엔 잔치가 없네”라며 시무룩해졌습니다.', fx: { food: 1000, loyalty: -4 } }; } },
        { key: 'half', label: '반은 나누고 반은 쌓는다', hint: '군량 +400 · 민심 +3',
          run: function () { return { text: '절반은 백성의 몫으로, 절반은 곳간으로. 화려하진 않아도 모두가 고개를 끄덕였습니다.', fx: { food: 400, loyalty: 3 } }; } },
      ],
    },
    {
      id: 'drought', seal: '旱', weight: 8,
      title: '가뭄 구휼',
      text: '석 달째 비가 없습니다. 우물이 마르고 논바닥이 갈라졌습니다. 아이들의 울음이 성문까지 들려옵니다.',
      opts: [
        { key: 'relief', label: '곳간을 열어 구휼한다', hint: '군량 −900 · 민심 +7 · 인구 +300',
          need: { food: 900 },
          run: function () { return { text: '죽을 쑤어 나눠 주자 백성들이 성벽 아래에 무릎을 꿇었습니다. 곳간은 비었지만 성은 사람으로 다시 찼습니다.', fx: { food: -900, loyalty: 7, pop: 300 } }; } },
        { key: 'taxcut', label: '군량은 지키고 세금을 낮춘다', hint: '금 −400 · 민심 −3',
          need: { gold: 400 },
          run: function () { return { text: '세금을 낮추고 곳간은 지켰습니다. 백성들은 고맙다면서도 “군주는 우리를 버리지 않았다” 하는 이와 “결국 우리가 굶는다” 하는 이로 갈렸습니다.', fx: { gold: -400, loyalty: -3 } }; } },
        { key: 'rite', label: '기우제를 올린다', hint: '금 −200 · 민심 +2 · 50% 소나기(군량 +300)',
          need: { gold: 200 },
          run: function (cs, s) {
            if (Math.random() < 0.5) return { text: '제단에 향을 피운 밤, 서쪽 하늘에서 먹구름이 밀려왔습니다. 새벽까지 내린 비에 성안이 들썩였습니다.', fx: { gold: -200, loyalty: 2, food: 300 } };
            return { text: '제단의 향은 하늘로 올라갔지만 비는 오지 않았습니다. 그래도 백성들은 “군주가 우리와 함께 제를 올렸다”며 위로를 받았습니다.', fx: { gold: -200, loyalty: 2 } };
          } },
      ],
    },
    {
      id: 'night_watch', seal: '盜', weight: 9,
      title: '밤마다 오가는 그림자',
      text: '요즘 밤마다 성 밖 창고에서 그림자가 오갑니다. 지킴이는 “쥐일 겁니다”라고 하지만, 쥐치고는 짐이 큽니다.',
      opts: [
        { key: 'patrol', label: '순찰대를 두 배로 늘린다', hint: '금 −300 · 치안 +7',
          need: { gold: 300 },
          run: function () { return { text: '밤마다 횃불이 성벽을 두 줄로 걸었습니다. 사흘 만에 그림자는 자취를 감췄습니다.', fx: { gold: -300, order: 7 } }; } },
        { key: 'militia', label: '민간 자경단을 조직한다', hint: '민심 +4 · 치안 +3 · 병력 −100(훈련 중 부상)',
          run: function () { return { text: '장정들이 스스로 몽둥이를 들었습니다. 밤마다 골목이 시끌벅적했고, 몇몇은 훈련하다 다리를 절었습니다.', fx: { loyalty: 4, order: 3, troops: -100 } }; } },
        { key: 'ignore', label: '그냥 둔다', hint: '50% 금 −500 도난 / 50% 아무 일 없음',
          run: function (cs, s) {
            if (Math.random() < 0.5) return { text: '보름 뒤 창고 문이 열린 채 발견되었습니다. 곡식과 금화가 한 수레 사라졌습니다.', fx: { gold: -500, food: -300 } };
            return { text: '몇 달이 지나도 아무 일이 없었습니다. 그냥 들고양이였나 봅니다.', fx: {} };
          } },
      ],
    },
    {
      id: 'quarry_stone', seal: '石', weight: 8,
      title: '성벽 보수 자재',
      text: '성 밖 채석장에서 좋은 화강암이 쏟아졌습니다. 인부들이 값을 부르며 성벽을 손보자고 합니다.',
      opts: [
        { key: 'buy', label: '자재를 사서 성벽을 보강한다', hint: '금 −600 · 성벽 +5 · 수성전 성문 보강 자재 +1',
          need: { gold: 600 },
          ready: function (s) { return stock(s).wall < 2; },
          readyMsg: '성벽 자재가 이미 2묶음 — 성벽은 그대로 손봤습니다',
          run: function (cs, s) {
            stock(s).wall = Math.min(2, stock(s).wall + 1);
            return { text: '돌을 쌓아 성벽을 두껍게 했습니다. 다음 수성전에서 성문이 버틸 힘이 남았습니다.', fx: { gold: -600, def: 5 }, item: '성벽 자재 +1' };
          } },
        { key: 'levy', label: '인부를 징발한다', hint: '성벽 +4 · 민심 −5 · 금 −100',
          need: { gold: 100 },
          run: function () { return { text: '마을 장정을 끌어다 돌을 날랐습니다. 성벽은 올라갔지만, 저녁 밥상에서 욕이 나왔습니다.', fx: { gold: -100, def: 4, loyalty: -5 } }; } },
        { key: 'skip', label: '이번엔 넘긴다', hint: '치안 +1 · 아무 일 없음',
          run: function () { return { text: '채석장은 그대로 두었습니다. 성안 사람들이 각자 자기 집 담장을 고쳤습니다.', fx: { order: 1 } }; } },
      ],
    },
    {
      id: 'tavern_rumor', seal: '酒', weight: 9,
      title: '주점의 소문',
      text: '주점 주인이 술잔을 밀며 귀띔합니다. “이 근처 어느 산에 큰 도적떼가 모인다던데… 소인은 장사꾼이라 그저 무서울 뿐이옵니다.”',
      opts: [
        { key: 'listen', label: '술값을 두둑이 주고 자세히 듣는다', hint: '금 −200 · 치안 +4 · 민심 +2',
          need: { gold: 200 },
          run: function () { return { text: '주인이 밤새 이야기를 풀었습니다. 순찰대를 그쪽으로 돌리자 성안이 한결 조용해졌습니다.', fx: { gold: -200, order: 4, loyalty: 2 } }; } },
        { key: 'raid', label: '도적 소굴을 급습한다', hint: '병력 −150 · 60% 금 +500 / 40% 병력 −250(총)',
          run: function (cs, s) {
            if (Math.random() < 0.6) return { text: '시킨 길로 올라가니 정말 소굴이었습니다. 노획물이 수레째 들어왔습니다.', fx: { troops: -150, gold: 500 } };
            return { text: '산길이 막혀 한참을 헤맸습니다. 돌아오는 길에 몇몇이 다리를 다쳤습니다.', fx: { troops: -250 } };
          } },
        { key: 'ignore', label: '별일 아니라고 넘긴다', hint: '아무 일 없음',
          run: function () { return { text: '다음 날 주인은 아무것도 없었다는 듯 술만 따릅니다.', fx: {} }; } },
      ],
    },
    {
      id: 'anonymous_letter', seal: '書', weight: 7,
      title: '야밤의 투서',
      text: '문틈으로 낯선 봉서가 밀려 들어왔습니다. “성안 누군가가 성 밖과 내통하고 있습니다. 관아 서고를 살피십시오.”',
      opts: [
        { key: 'probe', label: '철저히 조사한다', hint: '금 −300 · 치안 +6 · 민심 −3',
          need: { gold: 300 },
          run: function () { return { text: '서고와 장부를 뒤졌습니다. 내통자는 없었지만, 그동안 서로를 의심하는 눈빛이 성벽보다 차가웠습니다.', fx: { gold: -300, order: 6, loyalty: -3 } }; } },
        { key: 'bait', label: '소문만 흘려 미끼를 놓는다', hint: '치안 +3 · 35% 금 +200',
          run: function (cs, s) {
            if (Math.random() < 0.35) return { text: '미끼를 문 사내가 밤새 달아났습니다. 자리엔 금화 주머니가 남았습니다.', fx: { order: 3, gold: 200 } };
            return { text: '미끼엔 아무도 물지 않았습니다. 대신 순찰대가 밤마다 서고를 돌았습니다.', fx: { order: 3 } };
          } },
        { key: 'burn', label: '찢어 버린다', hint: '치안 −2',
          run: function () { return { text: '봉서를 화로에 넣었습니다. 종이가 타는 냄새가 서고에 오래 남았습니다.', fx: { order: -2 } }; } },
      ],
    },
    {
      id: 'horse_trader', seal: '馬', weight: 8,
      title: '떠돌이 마구간 주인',
      text: '말이 필요하다는 소문을 듣고 마구간 주인이 찾아왔습니다. “명마 한 필이오. 값은… 금 700이오. 흥정은 안 하오.”',
      opts: [
        { key: 'buy', label: '명마를 산다', hint: '금 −700 · 훈련도 +5 · 치안 +1',
          need: { gold: 700 },
          run: function () { return { text: '갈기 좋은 흑마가 성문을 들어섰습니다. 병사들이 몰려들어 만져 보느라 연병장이 북적였습니다.', fx: { gold: -700, train: 5, order: 1 } }; } },
        { key: 'look', label: '품평만 하고 보낸다', hint: '훈련도 +1',
          run: function () { return { text: '말은 분명 좋았습니다. 다만 지금은 사람 배불리 먹이는 게 먼저입니다.', fx: { train: 1 } }; } },
      ],
    },
    /* ═══════════════════════════════════════════════════════════════
       v7.19 — 😂 어이없는 돌발 사건 5종 (모두 2택 · 보상·손해는 CAP 안쪽의 작은 폭)
       ═══════════════════════════════════════════════════════════════ */
    {
      id: 'carrot_horse', seal: '馬', weight: 9,
      title: '적토마인 줄 알았더니',
      text: '대상인이 품속에서 “적토마 혈통”이라며 붉은 망아지를 끌어냈습니다. 고삐를 당기자 말이 낑낑대며 당근 쪽으로만 발을 동동 굴립니다. 다리도 짧습니다.',
      opts: [
        { key: 'buy', label: '그래도 산다', hint: '금 −500 · 훈련도 +3 · 치안 +1',
          need: { gold: 500 },
          run: function () { return { text: '망아지는 당근을 받고 얌전해졌습니다. 수레라도 끌겠지 싶었는데, 병사들이 이름을 붙이고 먹이느라 연병장이 더 시끄러워졌습니다.', fx: { gold: -500, train: 3, order: 1 } }; } },
        { key: 'pass', label: '당근값만 주고 보낸다', hint: '금 −50 · 민심 +1',
          need: { gold: 50 },
          run: function () { return { text: '당근 한 단만 사서 망아지에게 건넸습니다. 대상인은 “이게 진짜 혈통인데…” 하며 돌아갔고, 성문 안에서는 웃음소리가 한참 남았습니다.', fx: { gold: -50, loyalty: 1 } }; } },
      ],
    },
    {
      id: 'drunk_zhangfei', seal: '酒', weight: 8,
      title: '장비가 과음했다',
      text: '장비가 술김에 군량고 옆에서 불을 피워 놓았습니다. 웃옷이 타고 자루 겉면이 까맣게 그을렸습니다. 본인은 “내가 끄면 되지!” 하며 물동이를 들고 비틀거립니다.',
      opts: [
        { key: 'put_out', label: '병사들과 함께 끈다', hint: '군량 −300 · 민심 +3',
          need: { food: 300 },
          run: function () { return { text: '자루 몇 개가 그을려 못 쓰게 됐습니다. 대신 장비가 병사들 앞에서 고개를 조아렸고, 성안에 “장군도 실수는 한다”는 웃음이 퍼졌습니다.', fx: { food: -300, loyalty: 3 } }; } },
        { key: 'bill', label: '술값을 물린다', hint: '금 +200 · 민심 −2',
          run: function () { return { text: '장비가 품에서 금을 꺼내 탁 내려놓았습니다. “이거면 되나?” 병사들은 웃었지만, 장수 봉급을 뜯어간다는 소문도 같이 돌았습니다.', fx: { gold: 200, loyalty: -2 } }; } },
      ],
    },
    {
      id: 'diet_scroll', seal: '書', weight: 8,
      title: '모사의 비책서',
      text: '참모가 밤새 쓴 ‘비책서’를 펼쳤습니다. 표지에는 ‘다이어트 3개월’이라 적혀 있고, 안에는 아침·점심·저녁 식단이 빼곡합니다. 글씨는 병법서보다 정성스럽습니다.',
      opts: [
        { key: 'use', label: '군량 배급표로 쓴다', hint: '군량 +400 · 훈련도 +2 · 민심 −1',
          run: function () { return { text: '식단대로 배급을 줄이자 병사들이 “밥이 왜 이러냐”며 웅성댔습니다. 대신 군량 창고는 확실히 두터워졌습니다.', fx: { food: 400, train: 2, loyalty: -1 } }; } },
        { key: 'return', label: '모사에게 돌려준다', hint: '민심 +2',
          run: function () { return { text: '참모가 얼굴을 붉히며 책을 되찾아 갔습니다. 병사들은 참모가 지나갈 때마다 “오늘 저녁은 뭐요?” 하고 물었습니다.', fx: { loyalty: 2 } }; } },
      ],
    },
    {
      id: 'tiger_pelt', seal: '虎', weight: 7,
      title: '호랑이 탈인 줄 알았는데',
      text: '시장에 호랑이 탈이 나왔습니다. 사려고 다가가니 탈 안쪽에서 멍멍 소리가 납니다. 누렁이 개 탈이었습니다. 상인은 “그래도 호랑이처럼 보이지 않소?”라고 합니다.',
      opts: [
        { key: 'buy', label: '사서 척후병에게 준다', hint: '금 −300 · 치안 +3 · 민심 +2',
          need: { gold: 300 },
          run: function () { return { text: '탈을 쓴 척후병이 언덕에 서자 산적들이 한 발짝 물러섰습니다. 가까이 가면 멍멍 짖는다는 건 아직 아무도 모릅니다.', fx: { gold: -300, order: 3, loyalty: 2 } }; } },
        { key: 'laugh', label: '웃고 그냥 간다', hint: '민심 +1',
          run: function () { return { text: '상인도 같이 웃었습니다. 성안에 “개 탈 호랑이” 이야기가 하루 종일 돌았습니다.', fx: { loyalty: 1 } }; } },
      ],
    },
    {
      id: 'grass_soup', seal: '草', weight: 7,
      title: '병사들이 풀을 뜯었다',
      text: '군량이 모자라 병사들이 성벽 아래 풀을 뜯어 죽을 쒀습니다. 그런데 맛있다며 두 그릇씩 비웁니다. 부대장이 “이걸 정식으로 올릴까요?” 하고 진지하게 묻습니다.',
      opts: [
        { key: 'menu', label: '정식 식단으로 올린다', hint: '군량 +300 · 훈련도 +2 · 민심 −3',
          run: function () { return { text: '풀죽이 매일 나오자 병사들의 표정이 굳었습니다. 대신 창고는 버텼습니다. 부대장만 여전히 맛있다고 합니다.', fx: { food: 300, train: 2, loyalty: -3 } }; } },
        { key: 'rice', label: '쌀을 풀어 제대로 먹인다', hint: '군량 −400 · 민심 +5',
          need: { food: 400 },
          run: function () { return { text: '하루만큼은 푸짐하게 차려 냈습니다. 병사들이 그날 밤 성벽에서 노래를 불렀고, 풀죽 이야기는 웃음거리로 남았습니다.', fx: { food: -400, loyalty: 5 } }; } },
      ],
    },
  ];
  var EVENT_BY_ID = {};
  EVENTS.forEach(function (e) { EVENT_BY_ID[e.id] = e; });

  /* ═══════════════════════════════════════════════════════════════
     상태 — s.domEvt(대기 1건) · s.domEvtLog(최근 기록) · s.domStock(전투 비축)
     ═══════════════════════════════════════════════════════════════ */
  function stock(s) {
    s = s || SK.state;
    if (!s) return { powder: 0, wall: 0 };
    var st = s.domStock;
    if (!st || typeof st !== 'object') st = s.domStock = {};
    st.powder = clamp(Math.round(num(st.powder, 0)), 0, 2);
    st.wall = clamp(Math.round(num(st.wall, 0)), 0, 2);
    return st;
  }
  SK.domStock = stock;

  function logEvent(s, evt, how) {
    if (!s || !evt) return;
    s.domEvtLog = Array.isArray(s.domEvtLog) ? s.domEvtLog : [];
    s.domEvtLog.push({ id: evt.id, cityId: evt.cityId, turn: evt.turn, how: how || 'done', at: Date.now() });
    if (s.domEvtLog.length > 20) s.domEvtLog = s.domEvtLog.slice(-20);
  }

  function ownedCities(s) {
    return (SK.CITY_LIST || []).filter(function (c) { return s.cities[c.id] && s.cities[c.id].owner === s.playerFaction; });
  }
  function cityIdOf(cs) {
    var s = SK.state;
    if (!s || !s.cities) return null;
    var ids = Object.keys(s.cities);
    for (var i = 0; i < ids.length; i++) if (s.cities[ids[i]] === cs) return ids[i];
    return null;
  }

  /* 재야 인재 — 쓰러진·소속 있는·군주 자리는 뺀다 (app.js choiceTalentPool 과 같은 눈금) */
  function pickWanderer(s, tiers) {
    var pool = SK.choiceTalentPool ? SK.choiceTalentPool(s, false) : [];
    if (!pool.length && SK.choiceTalentPool) pool = SK.choiceTalentPool(s, true);
    pool = (pool || []).filter(function (g) { return tiers.indexOf(g.tier) >= 0; });
    if (!pool.length) return null;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  /* 보물 — 등급을 낮게 고정해 최상급이 무더기로 풀리지 않게 한다 */
  function grantTreasure(s, grades) {
    if (!s || !SK.TREASURES || !SK.TREASURES.length) return null;
    var owned = {};
    (s.treasures || []).forEach(function (id) { owned[id] = 1; });
    (s.heroes || []).forEach(function (h) { Object.keys(h.equip || {}).forEach(function (k) { owned[h.equip[k]] = 1; }); });
    var pool = SK.TREASURES.filter(function (t) {
      if (!t || owned[t.id]) return false;
      if (SK.treasureOpen && !SK.treasureOpen(t)) return false;
      return grades.indexOf(t.grade) >= 0;
    });
    if (!pool.length) return null;
    var t = (SK.rollTreasureFrom && SK.rollTreasureFrom(pool, { source: 'choice', grades: grades })) || pool[Math.floor(Math.random() * pool.length)];
    if (!t) return null;
    s.treasures = s.treasures || [];
    s.treasures.push(t.id);
    if (SK.codexTreasure) { try { SK.codexTreasure(t.id); } catch (e) { /* ignore */ } }
    return t;
  }

  /* ── 효과 적용 — CAP 안에서 자르고, 실제로 반영된 값만 돌려준다 ── */
  var CAP_STAT = { loyalty: 'loyalty', order: 'order', agri: 'agri', comm: 'comm', def: 'def', train: 'train' };
  function applyFx(cs, fx) {
    var out = [];
    if (!cs || !fx) return out;
    ['gold', 'food', 'pop', 'troops'].forEach(function (k) {
      var d = num(fx[k], 0);
      if (!d) return;
      d = clamp(Math.round(d), -CAP[k], CAP[k]);
      var before = Math.round(num(cs[k], 0));
      var after = Math.max(0, before + d);
      var real = after - before;
      if (!real) return;
      cs[k] = after;
      out.push({ k: k, v: real, label: ({ gold: '금', food: '군량', pop: '인구', troops: '병력' })[k] });
    });
    Object.keys(CAP_STAT).forEach(function (k) {
      var d = num(fx[k], 0);
      if (!d) return;
      d = clamp(Math.round(d), -CAP[k], CAP[k]);
      var before = Math.round(num(cs[k], 0));
      var hardCap = 100;
      if ((k === 'order' || k === 'agri' || k === 'comm' || k === 'def') && SK.domCapOf) {
        hardCap = Math.max(before, SK.domCapOf(cs, k));   // 시설 상한을 넘겨 올리지 않는다
      }
      var after = clamp(before + d, 0, d > 0 ? hardCap : 100);
      var real = after - before;
      if (!real) return;
      cs[k] = after;
      out.push({ k: k, v: real, label: ({ loyalty: '민심', order: '치안', agri: '농업', comm: '상업', def: '성벽', train: '훈련도' })[k] });
    });
    return out;
  }
  function fxChips(list) {
    return (list || []).map(function (x) {
      return '<span class="dvl-fx ' + (x.v > 0 ? 'up' : 'down') + '">' + x.label + ' ' + sign(x.v) + '</span>';
    }).join('');
  }

  /* ═══════════════════════════════════════════════════════════════
     ① 굴리기 — 달이 바뀔 때 (advanceMonth 가 부른다)
     ═══════════════════════════════════════════════════════════════ */
  SK.rollDomDilemma = function (s) {
    s = s || SK.state;
    if (!s) return null;
    /* 지난달 사건을 남겨 두고 새 달로 왔다 → 흘려보낸다 */
    if (s.domEvt) { logEvent(s, s.domEvt, 'expired'); s.domEvt = null; }
    if (s.tutorial || s.over) return null;
    if (num(s.turn, 1) < FIRST_TURN) return null;
    var obs = document.getElementById('obs-bar');
    if (obs && obs.dataset && obs.dataset.on === '1') return null;   // AI 관전 중에는 열지 않는다
    var owned = ownedCities(s);
    if (!owned.length) return null;
    if (Math.random() > CHANCE) return null;
    /* 성 고르기 — 지금 보고 있던 성(35%) · 본성(25%) · 나머지 무작위 */
    var pool = owned.slice();
    var pick = null;
    var last = s.lastCity && s.cities[s.lastCity] && s.cities[s.lastCity].owner === s.playerFaction ? s.lastCity : null;
    var cap = s.playerCapital && s.cities[s.playerCapital] && s.cities[s.playerCapital].owner === s.playerFaction ? s.playerCapital : null;
    var roll = Math.random();
    if (last && roll < 0.35) pick = last;
    else if (cap && roll < 0.60) pick = cap;
    if (!pick) pick = pool[Math.floor(Math.random() * pool.length)].id;
    /* 최근 3건은 다시 뽑지 않는다 */
    var recent = {};
    (s.domEvtLog || []).slice(-3).forEach(function (e) { recent[e.id] = 1; });
    var bag = EVENTS.filter(function (e) { return !recent[e.id]; });
    if (!bag.length) bag = EVENTS;
    var tw = bag.reduce(function (a, e) { return a + (e.weight || 5); }, 0);
    var r = Math.random() * tw, ev = bag[0];
    for (var i = 0; i < bag.length; i++) { r -= (bag[i].weight || 5); if (r <= 0) { ev = bag[i]; break; } }
    s.domEvt = { id: ev.id, cityId: pick, turn: num(s.turn, 1), at: Date.now() };
    return s.domEvt;
  };

  /* 이번 달 대기 사건 (없으면 null) */
  function pendingEvent(s) {
    s = s || SK.state;
    if (!s || !s.domEvt) return null;
    var ev = EVENT_BY_ID[s.domEvt.id];
    if (!ev) { s.domEvt = null; return null; }
    return ev;
  }

  /* ═══════════════════════════════════════════════════════════════
     ② 화면 — 내정 탭 맨 위 카드 + 내정 지원 배지
     ═══════════════════════════════════════════════════════════════ */
  function evtCardHtml(evt, ev) {
    var nm = cityName(evt.cityId);
    return '<button type="button" class="dom-evt" id="dom-evt-card">' +
      '<span class="de-seal">' + ev.seal + '</span>' +
      '<span class="de-main"><em>돌발 사건 · ' + nm + '</em>' +
      '<b>' + ev.title + '</b>' +
      '<small>이번 달 안에 고르지 않으면 사건은 흘러갑니다</small></span>' +
      '<span class="de-go">▸</span></button>';
  }

  /* 내정 지원 한 줄 — 모드(공격/수성)별 */
  function supportChips(cityId, mode, siege) {
    var s = SK.state;
    var cs = s && s.cities && s.cities[cityId];
    if (!cs) return '';
    var sup = computeSupport(cs, mode || 'attack', siege !== false);
    if (!sup.list.length) return '';
    return sup.list.map(function (x) {
      return '<span class="ds-chip' + (x.item ? ' item' : '') + '" title="' + (x.sub || '') + '">' + x.label + '</span>';
    }).join('');
  }

  /* 내정 탭 한 줄용 — 같은 규칙에서 나온 칩은 하나로 묶어 좁은 화면에서 줄 수를 줄인다 */
  function stripChips(list) {
    var byKey = {};
    (list || []).forEach(function (x) { byKey[x.key] = x; });
    var out = [], used = {};
    (list || []).forEach(function (x) {
      if (!x || used[x.key]) return;
      if (x.key === 'van') {
        var rush = byKey.rush;
        if (rush) used.rush = 1;
        out.push({
          label: '선봉 사기 +' + (x.label.split('+')[1] || '') + (rush ? ' · 공세 +' + (rush.label.split('+')[1] || '') : ''),
          sub: x.sub, item: false,
        });
        return;
      }
      if (x.key === 'rush') {
        out.push({ label: x.label, sub: x.sub, item: false });
        return;
      }
      if (x.key === 'wall') {
        var trap = byKey.trap;
        if (trap) used.trap = 1;
        out.push({ label: x.label.replace('성문 보강 ', '성문 ') + (trap ? ' · 함정 +1' : ''), sub: x.sub, item: x.item });
        return;
      }
      if (x.key === 'trap') { out.push({ label: x.label, sub: x.sub, item: false }); return; }
      out.push({ label: x.label, sub: x.sub, item: x.item });
    });
    return out;
  }
  /* v6.74 — 이 성에서 **실제로 닿는** 내정 지원 기준만 적는다.
     예전에는 성벽 상한이 80인 성(진류 · 성벽 시설 Lv.1/no 시설)에도
     '성벽 85를 넘기면…'이 떠서 도달할 수 없는 목표를 보여 줬다.
     상한에 막힌 항목은 빼고, 왜 빠졌는지는 title에서 알려 준다. */
  function goalLineOf(cs, mode) {
    var goals = mode === 'defense'
      ? [{ n: '성벽', t: 85, cap: (SK.domCapOf ? SK.domCapOf(cs, 'def') : 100) }]
      : [{ n: '훈련도', t: 75, cap: 100 },
         { n: '치안', t: 80, cap: (SK.domCapOf ? SK.domCapOf(cs, 'order') : 100) },
         { n: '상업·농업', t: 70, cap: (SK.domCapOf ? Math.min(SK.domCapOf(cs, 'comm'), SK.domCapOf(cs, 'agri')) : 100) }];
    var reach = [], blocked = [];
    goals.forEach(function (g) {
      if (g.cap >= g.t) reach.push(g.n + ' ' + g.t);
      else blocked.push(g.n + ' ' + g.t + '(상한 ' + g.cap + ')');
    });
    if (!reach.length) {
      var top = Math.max.apply(null, goals.map(function (g) { return g.cap; }));
      return { text: '내정 시설을 증축해야 전투 지원이 열립니다', why: blocked.join(' · ') + ' — [시설 관리]에서 증축하십시오' };
    }
    return { text: reach.join(' · ') + '를 넘기면 ' + (mode === 'defense' ? '성문 보강과 함정이 붙습니다' : '이 성에서 나간 전투가 쉬워집니다'),
      why: blocked.length ? blocked.join(' · ') + ' — 그 수치는 지금 상한이라 [시설 관리]로 증축해야 열립니다' : '' };
  }

  function supportStripHtml(cityId) {
    var s = SK.state;
    var cs = s && s.cities && s.cities[cityId];
    if (!cs) return '';
    var atk = computeSupport(cs, 'attack', true);
    var def = computeSupport(cs, 'defense', true);
    var head = '<span class="ds-lb"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#ic-lq-sword"></use></svg>내정 지원</span>';
    var chip = function (x) {
      return '<span class="ds-chip' + (x.item ? ' item' : '') + '" title="' + (x.sub || '') + '">' + x.label + '</span>';
    };
    /* 같은 효과가 양쪽에 붙으면 한 번만 — 선봉·개전 공세는 [공통], 공성·화약은 [출진], 성문·함정은 [수성] */
    var COMMON = { van: 1, rush: 1 };
    var common = [], onlyAtk = [], onlyDef = [];
    stripChips(atk.list).forEach(function (x) {
      if (x.label.indexOf('선봉') === 0) common.push(x); else onlyAtk.push(x);
    });
    stripChips(def.list).forEach(function (x) {
      if (x.label.indexOf('선봉') === 0) { if (!common.length) common.push(x); } else onlyDef.push(x);
    });
    var groups = '';
    if (common.length) groups += '<span class="ds-grp">공통</span>' + common.map(chip).join('');
    if (onlyAtk.length) groups += '<span class="ds-grp">출진</span>' + onlyAtk.map(chip).join('');
    if (onlyDef.length) groups += '<span class="ds-grp">수성</span>' + onlyDef.map(chip).join('');
    if (!groups) {
      var gl = goalLineOf(cs, 'attack');
      return '<div class="dom-sup none">' + head +
        '<span class="ds-tip"' + (gl.why ? ' title="' + gl.why + '"' : '') + '>' + gl.text + '</span></div>';
    }
    return '<div class="dom-sup">' + head + groups + '</div>';
  }

  SK.renderDomBanner = function () {
    var s = SK.state;
    var host = document.getElementById('dom-banner');
    if (!s || !host) return;
    var cityId = SK.cityScreenId || s.lastCity;
    if (!cityId || !s.cities[cityId] || s.cities[cityId].owner !== s.playerFaction) { host.innerHTML = ''; return; }
    var html = '';
    var evt = s.domEvt;
    var ev = pendingEvent(s);
    /* 사건이 난 성을 잃었으면 카드를 거둔다 */
    if (evt && (!s.cities[evt.cityId] || s.cities[evt.cityId].owner !== s.playerFaction)) {
      logEvent(s, evt, 'lost');
      s.domEvt = null;
      evt = null; ev = null;
    }
    if (evt && ev) html += evtCardHtml(evt, ev);
    html += supportStripHtml(cityId);
    host.innerHTML = html;
    var card = host.querySelector('#dom-evt-card');
    if (card) card.onclick = function () { SK.domOpenEvent(); };
    host.querySelectorAll('.ds-chip').forEach(function (c) {
      c.onclick = function () { showSupportSheet(null, cityId); };
    });
  };

  /* ═══════════════════════════════════════════════════════════════
     ③ 선택 창 — 옻칠 목판 · 금테
     ═══════════════════════════════════════════════════════════════ */
  function costText(need) {
    var parts = [];
    if (!need) return '비용 없음';
    if (need.gold) parts.push('금 ' + fmt(need.gold));
    if (need.food) parts.push('군량 ' + fmt(need.food));
    return parts.length ? parts.join(' · ') : '비용 없음';
  }
  function canPay(cs, need) {
    if (!need) return true;
    if (need.gold && num(cs.gold, 0) < need.gold) return false;
    if (need.food && num(cs.food, 0) < need.food) return false;
    return true;
  }
  /* 선택지가 지금 열리는가 — 자원(need) + 비축 상한(ready) */
  function optReady(cs, o, s) {
    if (!canPay(cs, o.need)) return false;
    if (o.ready) { try { return !!o.ready(s || SK.state); } catch (e) { return true; } }
    return true;
  }
  function lackText(cs, need, o, s) {
    if (o && o.ready) { try { if (!o.ready(s || SK.state)) return o.readyMsg || '지금은 고를 수 없습니다'; } catch (e) { /* ignore */ } }
    if (!need) return '';
    if (need.gold && num(cs.gold, 0) < need.gold) return '금이 ' + fmt(need.gold - num(cs.gold, 0)) + ' 모자랍니다';
    if (need.food && num(cs.food, 0) < need.food) return '군량이 ' + fmt(need.food - num(cs.food, 0)) + ' 모자랍니다';
    return '';
  }

  SK.domOpenEvent = function () {
    var s = SK.state;
    var evt = s && s.domEvt;
    var ev = pendingEvent(s);
    if (!evt || !ev) { SK.toast('지금은 처리할 돌발 사건이 없습니다.'); SK.renderDomBanner(); return null; }
    var cs = s.cities[evt.cityId];
    if (!cs || cs.owner !== s.playerFaction) { s.domEvt = null; SK.renderDomBanner(); return null; }
    var nm = cityName(evt.cityId);
    var opts = ev.opts.map(function (o, i) {
      var ok = optReady(cs, o, s);
      return '<button type="button" class="dvl-opt' + (ok ? '' : ' off') + '" data-i="' + i + '"' + (ok ? '' : ' disabled') + '>' +
        '<span class="dvl-no">' + (i + 1) + '</span>' +
        '<span class="dvl-main"><b>' + o.label + '</b>' +
        '<small>' + (o.hint || '') + '</small>' +
        (ok ? '' : '<em class="dvl-lack">' + lackText(cs, o.need, o, s) + '</em>') + '</span>' +
        '<span class="dvl-go">›</span></button>';
    }).join('');
    var m = SK.modal({
      kicker: '돌발 사건 · ' + nm,
      title: ev.title,
      cls: 'lq dv-modal',
      dark: true,
      actions: [{ label: '나중에 정한다', ghost: true }],
      body: '<div class="dvl">' +
        '<div class="dvl-head"><span class="dvl-seal">' + ev.seal + '</span>' +
        '<p class="dvl-text">' + ev.text + '</p></div>' +
        '<p class="dvl-cost"><b>이 성의 형편</b><span>금 ' + fmt(cs.gold) + '</span><span>군량 ' + fmt(cs.food) + '</span>' +
        '<span>민심 ' + r0(cs.loyalty) + '</span><span>치안 ' + r0(cs.order) + '</span></p>' +
        '<div class="dvl-opts">' + opts + '</div>' +
        '<p class="dvl-foot">고르는 즉시 결과가 이 성에 반영됩니다. 그 달 안에 고르지 않으면 사건은 흘러갑니다.</p>' +
        '</div>',
    });
    m.el.querySelectorAll('.dvl-opt').forEach(function (b) {
      b.onclick = function () {
        if (b.disabled) return;
        var o = ev.opts[Number(b.dataset.i)];
        if (!o) return;
        if (!optReady(cs, o, s)) { SK.sfx.play('deny'); SK.toast(lackText(cs, o.need, o, s)); return; }
        applyOption(m, evt, ev, o, cs);
      };
    });
    return m;
  };

  function applyOption(m, evt, ev, o, cs) {
    var s = SK.state;
    var res = null;
    try { res = o.run ? o.run(cs, s) : null; } catch (e) { res = { text: '일이 꼬여 아무것도 남지 않았습니다.', fx: {} }; }
    if (!res) res = { text: '아무 일도 일어나지 않았습니다.', fx: {} };
    var applied = applyFx(cs, res.fx || {});
    logEvent(s, evt, 'done');
    s.domEvt = null;
    SK.save();
    if (SK.refreshHud) SK.refreshHud();
    if (window.SKMap && SKMap.refresh) { try { SKMap.refresh(); } catch (e) { /* ignore */ } }
    if (SK.sfx) SK.sfx.play(applied.some(function (x) { return x.v > 0; }) ? 'coin' : 'ui');
    if (m && m.close) m.close();
    setTimeout(function () {
      var items = applied.length ? fxChips(applied) : '<span class="dvl-fx none">변동 없음</span>';
      var extra = res.join ? '<div class="dvl-join"><b>' + res.join + '</b><span>새 장수가 ' + cityName(evt.cityId) + '에 합류했습니다</span></div>' : '';
      var gained = res.item ? '<div class="dvl-join"><b>' + res.item + '</b><span>다음 전투에 쓰입니다</span></div>' : '';
      var mm = SK.modal({
        kicker: ev.title + ' · 결과',
        title: cityName(evt.cityId) + '의 소식',
        cls: 'lq dv-modal',
        dark: true,
        actions: [{ label: '확인', primary: true, onClick: function () { SK.renderDomBanner(); if (SK.openCity) SK.openCity(SK.cityScreenId || evt.cityId); } }],
        body: '<div class="dvl dvl-res">' +
          '<p class="dvl-text">' + res.text + '</p>' + extra + gained +
          '<div class="dvl-fxrow">' + items + '</div>' +
          '</div>',
      });
      return mm;
    }, 240);
  }

  /* ═══════════════════════════════════════════════════════════════
     ④ 내정 → 전투 지원 계산
     · mode 'attack'  : 출진(공성·야전) — 원정 성의 살림이 따라간다
     · mode 'defense' : 수성전 — 지키는 성의 살림이 성문을 받쳐 준다
     ═══════════════════════════════════════════════════════════════ */
  function computeSupport(cs, mode, siege) {
    var out = { morale: 0, atk: 0, gateCut: 0, gateBoost: 0, oil: 0, trap: 0, usePowder: false, useWall: false, list: [] };
    if (!cs) return out;
    var s = SK.state;
    var st = stock(s);
    var train = num(cs.train, 50), order = num(cs.order, 55), wall = num(cs.def, 0);
    var agri = num(cs.agri, 0), comm = num(cs.comm, 0);
    /* ① 훈련도·치안 — 선봉 사기 + 개전 공세 */
    if (train >= 75 || order >= 80) {
      var both = train >= 75 && order >= 80;
      out.morale = both ? CAP.morale : 6;
      out.atk = CAP.atk;
      out.list.push({ key: 'van', label: '선봉 사기 +' + out.morale, sub: '훈련도 ' + r0(train) + ' · 치안 ' + r0(order) });
      out.list.push({ key: 'rush', label: '개전 공세 +' + Math.round(CAP.atk * 100) + '%', sub: '첫 ' + CAP.atkTurns + '턴 아군 공격' });
    }
    if (mode === 'attack') {
      /* ② 상업·농업 — 공성 보정 (적 성문 내구를 조금 깎는다) · 공성전에서만 */
      if (siege !== false && (comm >= 70 || agri >= 70)) {
        out.gateCut = (comm >= 80 || agri >= 80) ? CAP.gateCut : 0.05;
        out.list.push({
          key: 'siege', label: '공성 보정 성문 −' + Math.round(out.gateCut * 100) + '%',
          sub: '상업 ' + r0(comm) + ' · 농업 ' + r0(agri) + ' — 성밖에서 쓰는 병기·자재',
        });
      }
      /* ③ 화약 비축 — 공성전 기름통 +1 (야전이면 전술 지원 +3%) */
      if (st.powder > 0) {
        if (siege) {
          out.oil = CAP.oil;
          out.usePowder = true;
          out.list.push({ key: 'powder', label: '화약 지원 기름통 +1', sub: '사건 보상 · 다음 전투 1회', item: true });
        } else {
          var add = Math.min(CAP.gateCut, 0.03);
          if (out.atk + add <= CAP.gateCut) {
            out.atk = Math.min(CAP.gateCut, out.atk + add);
            out.usePowder = true;
            out.list.push({ key: 'powder2', label: '전술 지원 +' + Math.round(add * 100) + '%', sub: '사건 보상 화약 · 야전 1회', item: true });
          }
        }
      }
    } else {
      /* ④ 성벽 — 수성전 성문 내구 보강 + 성문 앞 함정 1 (규칙과 비축 자재는 한 줄로 합친다) */
      var wallRule = wall >= 85;
      var wallMat = st.wall > 0;
      if (wallRule || wallMat) {
        out.gateBoost = Math.min(CAP.gateBoost, (wallRule ? 0.12 : 0) + (wallMat ? 0.12 : 0));
        out.trap = CAP.trap;
        out.useWall = wallMat;
        out.list.push({
          key: 'wall', label: '성문 보강 +' + Math.round(out.gateBoost * 100) + '%', item: wallMat,
          sub: '성벽 ' + r0(wall) + (wallMat ? ' · 사건 보상 성벽 자재' : '') + ' — 수성전에서만',
        });
        out.list.push({ key: 'trap', label: '수성 함정 +1', sub: '성문 앞 길목' });
      }
    }
    return out;
  }
  SK.domSupportOf = function (cityId, mode) {
    var s = SK.state;
    return computeSupport(s && s.cities && s.cities[cityId], mode || 'attack', true);
  };

  /* 배지 HTML — 출진·수성 배치 창에 끼운다 */
  SK.domSupportHtml = function (cityId, mode, siege) {
    var s = SK.state;
    var cs = s && s.cities && s.cities[cityId];
    if (!cs) return '';
    var sup = computeSupport(cs, mode || 'attack', siege !== false);
    if (!sup.list.length) {
      var gl2 = goalLineOf(cs, mode === 'defense' ? 'defense' : 'attack');
      return '<div class="dp-support none"><b>내정 지원</b><span' + (gl2.why ? ' title="' + gl2.why + '"' : '') + '>' + gl2.text + '</span></div>';
    }
    return '<div class="dp-support"><b>내정 지원</b>' +
      sup.list.map(function (x) {
        return '<span class="dp-sup-chip' + (x.item ? ' item' : '') + '" title="' + (x.sub || '') + '">' + x.label + '</span>';
      }).join('') + '</div>' +
      (sup.oil ? '<p class="dp-sup-note">성문 옆 기름통은 아군 공격이 옆에서 터지면 함께 터집니다 — 아군도 휩쓸리니 각을 보세요.</p>' : '');
  };

  /* ═══════════════════════════════════════════════════════════════
     ⑤ 전투 반영 — battle.js startBattle 이 부른다
     ═══════════════════════════════════════════════════════════════ */
  var WALL_BLOCK = { C: 1, H: 1, G: 1, K: 1, T: 1, W: 1, M: 1, Q: 1, Y: 1, X: 1, I: 1, Z: 1 };
  function tileAtB(B, x, y) { return (B.tiles[y] || [])[x] || ''; }
  function occupiedB(B, x, y) {
    if ((B.objs || []).some(function (o) { return o.x === x && o.y === y; })) return true;
    if ((B.sites || []).some(function (o) { return o.x === x && o.y === y; })) return true;
    if ((B.units || []).some(function (u) { return u.alive && u.x === x && u.y === y; })) return true;
    if ((B.towers || []).some(function (t) { return t.alive && t.x === x && t.y === y; })) return true;
    if ((B.gates || []).some(function (g) { return (g.tiles || []).some(function (t) { return t.x === x && t.y === y; }); })) return true;
    return false;
  }
  /* 성문 옆 빈 칸 후보 — 가장 바깥 성문 기준 */
  function gateSpots(B) {
    var g = (B.gates || [])[0];
    if (!g || !(g.tiles || []).length) return null;
    var xs = g.tiles.map(function (t) { return t.x; });
    var ys = g.tiles.map(function (t) { return t.y; });
    return {
      minX: Math.min.apply(null, xs), maxX: Math.max.apply(null, xs),
      minY: Math.min.apply(null, ys), maxY: Math.max.apply(null, ys),
      xs: xs, ys: ys,
    };
  }
  function placeOil(B) {
    var sp = gateSpots(B);
    if (!sp) return null;
    /* 성문 바로 안쪽(성벽을 뚫고 들어온 아군이 맞붙는 자리) → 성문 옆 바깥길 */
    var inner = sp.minY - 1;
    var outer = sp.maxY + 1;
    var cands = [
      [sp.maxX + 1, inner], [sp.minX - 1, inner],
      [sp.maxX + 1, outer], [sp.minX - 1, outer], [sp.maxX + 2, outer], [sp.minX - 2, outer],
      [sp.maxX + 1, outer + 1], [sp.minX - 1, outer + 1],
    ];
    for (var i = 0; i < cands.length; i++) {
      var x = cands[i][0], y = cands[i][1];
      if (y < 0 || y >= B.rows || x < 0 || x >= B.cols) continue;
      var ch = tileAtB(B, x, y);
      if (!ch || WALL_BLOCK[ch]) continue;
      if (occupiedB(B, x, y)) continue;
      /* v6.94a — 덮기 전 바닥을 기억한다 (발견 전에는 이 지형으로 그린다) */
      B.tiles[y][x] = 'I';
      B.objs.push({ x: x, y: y, kind: 'oil', owner: null, name: '기름통', done: false, known: false, under: ch });
      B._terrain = null; B._detail = null;
      return { x: x, y: y };
    }
    return null;
  }
  function placeTrap(B) {
    var sp = gateSpots(B);
    if (!sp) return null;
    var cands = [];
    for (var d = 1; d <= 3; d++) {
      sp.xs.forEach(function (x) { cands.push([x, sp.maxY + d]); });
    }
    for (var i = 0; i < cands.length; i++) {
      var x = cands[i][0], y = cands[i][1];
      if (y < 0 || y >= B.rows || x < 0 || x >= B.cols) continue;
      var ch = tileAtB(B, x, y);
      if (!ch || WALL_BLOCK[ch]) continue;
      if (occupiedB(B, x, y)) continue;
      B.tiles[y][x] = 'X';
      B.objs.push({ x: x, y: y, kind: 'trap', owner: null, name: '함정', done: false, known: false, under: ch });
      B._terrain = null; B._detail = null;
      return { x: x, y: y };
    }
    return null;
  }

  function supportIntroLine(B, sup, cityId) {
    if (!B.introLines) B.introLines = [];
    var lead = null;
    (B.units || []).forEach(function (u) {
      if (u.side !== 'ally' || !u.uid) return;
      if (!lead || (u.lv || 1) > (lead.lv || 1)) lead = u;
    });
    var nm = cityName(cityId);
    var txt = '내정 지원 — ' + nm + '에서 갈고닦은 살림이 이 전장에 붙었습니다. ' +
      sup.list.map(function (x) { return x.label; }).join(' · ');
    B.introLines.unshift({ side: 'ally', who: lead ? lead.name : '군사', pt: (lead && lead.portrait) || 'gen_bobyung', text: txt });
  }

  function showSupportSheet(sup, cityId) {
    var s = SK.state;
    var list = sup ? sup.list : computeSupport(s && s.cities && s.cities[cityId], 'attack', true).list;
    var modeNote = sup && sup.trap ? '수성전 지원' : '출진 지원';
    var rows = (list || []).map(function (x) {
      return '<div class="ds-row"><b>' + x.label + '</b><span>' + (x.sub || '') + '</span></div>';
    }).join('');
    SK.modal({
      kicker: '내정 지원 · ' + modeNote,
      title: cityName(cityId || (s && s.lastCity)) + '의 살림',
      cls: 'lq dv-modal', dark: true, battleOk: true,
      actions: [{ label: '닫기', primary: true }],
      body: '<div class="dvl dvl-sup">' +
        (rows || '<p class="dvl-text">아직 붙는 지원이 없습니다. 훈련도·치안·성벽을 올리면 전투에 도움이 됩니다.</p>') +
        '<p class="dvl-foot">같은 효과는 전투 1회당 한 번만 붙습니다(중첩 없음).</p></div>',
    });
  }
  SK.domSupportSheet = showSupportSheet;

  function paintBattleChip(sup, cityId) {
    var host = document.getElementById('screen-battle');
    if (!host) return;
    var el = document.getElementById('battle-domsup');
    if (!sup || !sup.list.length) { if (el) el.hidden = true; return; }
    if (!el) {
      el = document.createElement('button');
      el.id = 'battle-domsup';
      el.type = 'button';
      el.className = 'battle-domsup';
      el.setAttribute('aria-label', '내정 지원 효과 보기');
      (host.querySelector('.battle-stage') || host).appendChild(el);
    }
    el.hidden = false;
    el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#ic-lq-sword"></use></svg>' +
      '<b>내정 지원</b><em>' + sup.list.length + '</em>';
    el.onclick = function (e) { e.stopPropagation(); showSupportSheet(sup, cityId); };
  }

  SK.domApplySupport = function (B, opts) {
    try {
      paintBattleChip(null);
      if (!B || !opts) return null;
      if (opts.snap || B.arena || B.story || B.aiWatch) return null;      // 재개·연무장·열전·AI 관전은 제외
      var s = SK.state;
      if (!s || !s.cities) return null;
      var defense = !!opts.defense;
      var cityId = defense ? opts.targetId : (opts.origin || opts.targetId);
      var cs = cityId && s.cities[cityId];
      if (!cs || cs.owner !== s.playerFaction) return null;
      var siege = SK.isSiegeType ? SK.isSiegeType(B.type) : false;
      var sup = computeSupport(cs, defense ? 'defense' : 'attack', siege);
      if (!sup.list.length) return null;

      /* ① 선봉 사기 */
      if (sup.morale > 0) {
        (B.units || []).forEach(function (u) {
          if (u.side !== 'ally' || !u.alive) return;
          var base = u.morale == null ? 80 : u.morale;
          var mx = u.moraleMax || 100;
          u.morale = Math.round(Math.min(mx, base + sup.morale) * 10) / 10;
        });
      }
      /* ② 개전 공세 — 첫 2턴 아군 공격 보정 (이미 더 큰 보정이 있으면 그대로 둔다) */
      if (sup.atk > 0) {
        (B.units || []).forEach(function (u) {
          if (u.side !== 'ally' || !u.alive) return;
          u.buffs = u.buffs || {};
          var cur = (u.buffs.atk && u.buffs.atk.t > 0) ? u.buffs.atk.v : 0;
          if (cur < sup.atk) {
            u.buffs.atk = { v: sup.atk, t: CAP.atkTurns };
            u.whyAtk = '내정 지원 · 개전 공세';
          }
        });
      }
      /* ③ 성문 — 공성은 적 문을 조금 깎고, 수성은 우리 문을 두껍게 */
      if (sup.gateCut > 0 && !defense && siege) {
        (B.gates || []).forEach(function (g) {
          if (!(g.hp > 0)) return;
          g.hp = Math.max(300, Math.round(g.hp * (1 - sup.gateCut)));
          g.maxHp = Math.max(g.maxHp, g.hp);
        });
      }
      if (sup.gateBoost > 0 && defense) {
        (B.gates || []).forEach(function (g) {
          if (!(g.hp > 0)) return;
          g.hp = Math.round(g.hp * (1 + sup.gateBoost));
          g.maxHp = Math.round(g.maxHp * (1 + sup.gateBoost));
        });
      }
      /* ④ 기름통 · 함정 (각 1개, 전투 1회) */
      var oilAt = null, trapAt = null;
      if (sup.oil > 0 && !defense && siege) oilAt = placeOil(B);
      if (sup.trap > 0 && defense) trapAt = placeTrap(B);
      /* ⑤ 비축 소모 */
      if (sup.usePowder) stock(s).powder = Math.max(0, stock(s).powder - 1);
      if (sup.useWall) stock(s).wall = Math.max(0, stock(s).wall - 1);
      if (sup.usePowder || sup.useWall) { try { SK.save(); } catch (e) { /* ignore */ } }

      B.domSupport = { list: sup.list, morale: sup.morale, atk: sup.atk, gateCut: sup.gateCut, gateBoost: sup.gateBoost, oilAt: oilAt, trapAt: trapAt, cityId: cityId };
      supportIntroLine(B, sup, cityId);
      paintBattleChip(sup, cityId);
      setTimeout(function () {
        if (SK.toast) SK.toast('내정 지원 — ' + sup.list.map(function (x) { return x.label; }).slice(0, 2).join(' · '));
      }, 1100);
      return B.domSupport;
    } catch (e) {
      if (window.console) console.warn('[v6.46] 내정 지원 적용 실패', e);
      return null;
    }
  };

  /* ═══════════════════════════════════════════════════════════════
     ⑥ 성 화면 훅 — openCity 뒤에 카드·배지를 다시 그린다
     ═══════════════════════════════════════════════════════════════ */
  if (SK.openCity) {
    var openCityOrig = SK.openCity;
    SK.openCity = function () {
      var r = openCityOrig.apply(SK, arguments);
      try { SK.renderDomBanner(); } catch (e) { /* ignore */ }
      return r;
    };
  }
  /* 출진 창 — 배너 아래에 내정 지원 배지를 끼운다 */
  if (SK.openDeploy) {
    var deployOrig = SK.openDeploy;
    SK.openDeploy = function (origin, targetId) {
      var r = deployOrig.apply(SK, arguments);
      try {
        var bt = SK.battleTypeFor ? SK.battleTypeFor(SK.CITY[targetId]) : 'siege';
        var siege = SK.isSiegeType ? SK.isSiegeType(bt) : true;
        var html = SK.domSupportHtml(origin, 'attack', siege);
        var layers = document.querySelectorAll('#modal-root .modal-layer');
        var layer = layers[layers.length - 1];
        var wrap = layer && layer.querySelector('.deploy-wrap');
        var banner = wrap && wrap.querySelector('.deploy-banner');
        if (banner && html) {
          var box = document.createElement('div');
          box.className = 'dp-support-wrap';
          box.innerHTML = html;
          banner.parentNode.insertBefore(box, banner.nextSibling);
        }
      } catch (e) { /* ignore */ }
      return r;
    };
  }
  /* 수성 배치 창 — 같은 자리에 수성 지원 배지를 */
  if (SK.openDefenseDeploy) {
    var defendOrig = SK.openDefenseDeploy;
    SK.openDefenseDeploy = function (inv) {
      var r = defendOrig.apply(SK, arguments);
      try {
        var cityId = inv && inv.target;
        var html = SK.domSupportHtml(cityId, 'defense', true);
        var layers = document.querySelectorAll('#modal-root .modal-layer');
        var layer = layers[layers.length - 1];
        var prep = layer && layer.querySelector('.def-prep');
        var nums = prep && prep.querySelector('.invasion-nums');
        if (nums && html) {
          var box = document.createElement('div');
          box.className = 'dp-support-wrap';
          box.innerHTML = html;
          nums.parentNode.insertBefore(box, nums.nextSibling);
        }
      } catch (e) { /* ignore */ }
      return r;
    };
  }
  /* 월정산 창의 사건 줄 — 카드가 어느 성에 떴는지 한 줄로 알린다 */
  SK.domMonthLine = function (s) {
    s = s || SK.state;
    var evt = s && s.domEvt;
    var ev = pendingEvent(s);
    if (!evt || !ev) return '';
    return '<div class="mr-event mr-dom-evt"><span class="me-seal">' + ev.seal + '</span>' +
      '<div class="me-main"><b>' + ev.title + ' <em class="me-season">돌발 사건 · ' + cityName(evt.cityId) + '</em></b>' +
      '<span>' + cityName(evt.cityId) + '의 내정 탭에서 결정하십시오 — 이번 달 안에 고르지 않으면 사건은 흘러갑니다.</span></div></div>';
  };

  SK.DOM_EVENTS = EVENTS;
  SK.DOM_CAP = CAP;
})();
