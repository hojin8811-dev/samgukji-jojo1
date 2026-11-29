# 인수인계 — 《삼국지-꼬마영웅 난타전》 (`samgukji-jojo1`)

> 기준 **v6.14e · 2026-11-29 · 라이브 `?v=159`** (최신 커밋 해시는 `git log -1 --oneline`)
> 이 문서는 "바로 이어서 개발"용 요약본입니다. 버전별 상세 이력은 `README.md`, 예전(v5.75) 상세 인수인계서는 `HANDOFF_ARCHIVE_v575.md`, 복붙용 지시서는 `HANDOFF_PROMPT.md`에 있습니다.
> **수익화 정책(광고 노출 규칙·무뽑기)과 유료 상품 5대 축은 §1-1에 사용자가 확정한 그대로 적혀 있다(2026-11-28 갱신: 전투 3판마다 5초 스킵 전면 광고 1회 + 광고 제거 패스). 협업 AI는 임의로 바꾸지 않는다.**

---

## 1. 한눈에

| 항목 | 내용 |
| --- | --- |
| 무엇 | 후한 말~삼국 시대에 한국 영웅까지 섞인 **턴제 전략 웹게임**. 천하 지도에서 내정하고, 싸움은 18×18 격자 전장(《삼국지 조조전》식)으로 벌인다. 별도 모드로 원정 《삼국이분다》가 있다. |
| 화면 | 표지 → 천하 지도 → 성 내정 → 격자 전장 (모바일 **세로 390×844** 우선) |
| 기술 | **정적 HTML/CSS/JS만.** 빌드 도구·프레임워크·번들러 없음. 데이터는 `fetch()`로 `data/*.json` 로드 |
| 저장소·배포 | `https://github.com/hojin8811-dev/samgukji-jojo1` · 브랜치 `main` = GitHub Pages 루트. push하면 몇 초~수십 초 뒤 반영. CI·워크플로 없음 |
| 라이브 | `https://hojin8811-dev.github.io/samgukji-jojo1/` (캐시 버스터 `?v=159`) |
| 규모(실측) | 거점 80(`data/cities.json`) · 장수 **901**(명부 `data/generals.json` **796** + 시나리오·재야 인물 105) · 병과 18(`data/classes.json`, 군주 포함 19) · 보물 350(`data/treasures.json`) · 고유 특기 **901**(`data/unique_passives.json`) · 시나리오 4 · 18×18 격자 전장 · **특전 영웅 30(1·2·3탄) + 편의·후원·세이브 슬롯 상품 6(출시 전 비공개)** |

---

## 1-1. 수익화·상품 정책 — **확정 (사용자 확정 2026-11-28 · 모든 협업 AI 필수 준수)**

이 절은 기획 취향이 아니라 **확정 사항**이다. 상품을 더하거나 가격·구성을 바꾸려면 사용자 확인을 받는다. 특히 아래 두 기본 원칙(광고를 어디에 두는가, 무엇을 팔지 않는가)은 앱 평점과 스토어·홍보 문구에 바로 걸리는 선이라서, 어떤 기능을 넣어도 깨지 않는다.

### 기본 원칙

1. **광고 정책 — 전면 1종만, 판마다 강제 없음** (2026-11-28 사용자 확정: "전투 3판마다 광고보기 괜찮은거 같아")
   - **허용되는 광고는 딱 하나** — 전투를 **3판 마칠 때마다 1회**, **5초 뒤 스킵할 수 있는 전면(인터스티셜) 광고**. 이 1회 말고 전투·내정·메뉴 흐름에 광고를 끼워 넣지 않는다.
   - **금지**: 하단 고정 배너 광고(좁은 모바일 화면에서 오터치로 평점이 깎인다), 매달·매 턴 내정 턴을 끊는 광고, 판마다 뜨는 강제 전면 광고, 앱 시작 시 광고. 광고 때문에 진행이 막히거나 보상이 깎이는 구조도 금지.
   - **광고 제거 패스(유료, 축 ①)** 를 사면 그 전면 광고가 **영구히 사라진다**. 광고는 패스 판매의 입구이고, 패스를 산 유저에게는 다시 보이지 않는다.
   - **선택형 보상 광고**(주점 특급 천거, 패배 직전 재도전, 보스 전리품 2배처럼 유저가 직접 눌러 보는 것)는 **지금은 넣지 않고 추후 선택 여지로만 남긴다.** 넣기로 하면 사용자 확인을 받고, 광고 전에 받을 것을 확정해 표기한다(확률 보상은 금지 — 아래 무뽑기 원칙).
   - 광고 SDK는 AdMob 기준. `privacy.html`에는 이미 「Google AdMob(도입 시)」·광고 식별자·「광고 제거」 상품 문구가 있어 **정책과 충돌하지 않는다(그대로 유지).** 다만 05절이 광고 예시로 "보상형·배너 광고"를 들어 두었으므로, 스토어 제출 전에 실제 노출 형태(전면 3판 1회 + 광고 제거 패스)에 맞춰 문구만 다듬으면 된다 — 공개된 개인정보 처리방침이라 사용자 확인 없이 손대지 않는다.
2. **무뽑기(확률형 유료 가챠 없음) — 그대로 유지** — 현금으로 확률을 사는 상품을 만들지 않는다. 유료로 파는 것은 **무엇을 받는지 확정된 것**뿐이다: 배속·편의 기능·확장 콘텐츠(한국 패키지)·특전 영웅 단품. "N회 뽑기"·"확률 상자"·"랜덤 팩"을 결제 상품으로 올리지 않는다.
   - 원정 《삼국이분다》의 공훈 뽑기·장비 뽑기는 **플레이로 얻는 재화**만 쓰는 장치이고 현금 결제와 무관하다. 이 성질을 깨는 유료 재화·확률 상품을 추가하지 않는다(재화를 현금으로 팔기 시작하면 무뽑기 원칙 위반).

### 유료 수익화 5대 축

| 축 | 상품 | 가격 | 현재 구현 상태 |
| --- | --- | --- | --- |
| ① 광고 제거 패스 | 전투 3판마다 1회 뜨는 5초 스킵 전면 광고를 영구 제거 | **미정** — 대화에서 3,900원안이 제안됐을 뿐 사용자가 가격을 확정한 적은 없다 | **미구현** — 광고 SDK·판 카운터·상품 코드 없음 |
| ② 배속 패스 | 전투 배속 영구 해금(편의) | 미정 | **미구현** — 지금은 ×1~×4가 전부 무료(`js/battle.js` `speedPref`) |
| ③ 편의성 패스 | 전체 성 일괄 내정·징병·보급 원터치 자동 내정 `pass_auto_city` | 3,900원 영구 | **구현 완료**(v6.9a) — `js/dlc.js` `GOODS` |
| ④ 한국 패키지 | 한반도 전용 지도 + 한국 세력 스타팅 캠페인 DLC | 4,900원 | **구현 완료**(v6.14) — `pack_korea` · `data/korea_campaign.json` · 시나리오 화면 [한반도 대난투] · 출시 전 비공개 |
| ⑥ 세이브 슬롯 확장 | 2~5번 슬롯을 슬롯당 1,900원에 영구 개방(1번은 무료) | **1,900원** | **구현 완료**(v6.12) — `js/dlc.js` `GOODS`·`js/app.js` `openSaveSlots` |
| ⑤ S급 특전 장수 단품 | 고유 일러스트·고유 치비·고유 직업/필살기 30인, **1인 단품만(묶음 판매 없음)** | 각 2,800원대(현재 정본 `price` **2,900원**) | **구현 완료**(v6.9~v6.10c) — `data/dlc_heroes.json`, 출시 전 비공개 |

수익화 축은 이 5개 + **⑥ 세이브 슬롯 확장(v6.12 사용자 확정)** 이다. 여기에 구독·확률 상품·시즌 패스·새 광고 상품 같은 축을 새로 만들지 않는다. 2026-11-28 v6.14에서 ④ 한국 패키지가 구현 완료됐다(§6-7).

> 구현 메모: `js/dlc.js` `GOODS`에는 위 5축 밖에 **`pack_supporter_once`(1,900원 개발자 응원 팩 — 👑 뱃지 + 초기 지원)** 이 이미 구현돼 있다. 5축에 넣을지 말지를 사용자가 아직 정하지 않았으므로 코드는 그대로 두고, 여기에 새 상품을 더할 때는 이 항목과 함께 정리한다.

#### ① 광고 제거 패스 — 미구현

- 전투 **3판마다 1회** 뜨는 5초 스킵 전면 광고를 **영구히 없애는** 상품. 가격 **미정**(대화에서 3,900원안이 제안됐지만 확정된 값이 아니다. 편의성 패스와 같은 3,900원으로 둘지도 함께 정해야 한다).
- 구현 메모: 지금 코드에는 **광고 SDK도, 광고 판 수를 세는 카운터도, 이 상품도 없다.** 넣을 때 필요한 것 — ① AdMob 인터스티셜 연결 ② **전투 종료(결과 처리)에서 판 수를 세는 카운터**(본편·원정·관리자 모드 중 어디서 세고 어디서 빼는지 먼저 정한다) ③ `js/dlc.js` `GOODS`에 상품 추가 + `SK.DlcBilling.products()`·`kindOf()`에 반영 + `SK.DLC.hasPass()` 계열 해금 판정 연결 ④ Google Play 상품 ID 등록.
- 광고는 유저가 고르는 것이 아니라 결과 화면 뒤에 따라오는 것이므로, **패스 미구매자도 5초 뒤에는 반드시 스킵**되고 광고 때문에 진행이 막히면 안 된다.
- 나중에 선택형 보상 광고를 넣기로 하면, 광고 제거 패스가 그것까지 없애는지(보통은 '보상형은 남긴다')는 그때 함께 정한다.

#### ⑥ 세이브 슬롯 확장 — `save_slot_2`~`save_slot_5` (구현 완료, v6.12 · **사용자 확정**)

- 세이브 슬롯 5개 중 **1번만 무료**, **2~5번은 슬롯당 1,900원** 영구 해금. 2026-11-28 사용자 확정 사항이다.
- 상품 정본은 `js/dlc.js` `GOODS`(`kind: 'save_slot'`), 해금 판정은 `SK.DLC.hasPass('save_slot_N')`. UI는 `SK.openSaveSlots`가 그리고, 잠긴 슬롯은 `[1,900원 해금]` → `SK.DlcBilling.purchase('save_slot_N')`, 웹에서는 구매 안내 창의 **[테스트 해금]**(`?dlc=1` 또는 `dlcTestMode`).
- **기존 유저 보호** — 이미 저장이 들어 있는 슬롯은 결제 여부와 상관없이 표시·불러오기·덮어쓰기가 된다(`SK.slotUnlocked`). 3번 슬롯만 비어 있고 결제를 안 했다면 잠금으로 보인다.
- 이 축은 §1-1의 "유료는 확정된 것만" 원칙 안에 있다(확률 없음). **가격을 바꾸거나 무료 슬롯을 회수하지 않는다**(사용자 확인 필요).

#### ② 배속 패스 — 미구현

- 전투 배속을 영구 해금하는 편의 상품. 가격 미정.
- **지금 코드는 ×1·×2·×3·×4가 모두 무료다**(`js/battle.js`의 `speedPref`, 한 판에서 고른 배속이 세션 동안 이어진다). 상품화하려면 **"어디까지 무료, 어디부터 패스"의 경계를 먼저 정하고 그 위 배속만 잠근다.** 이미 무료로 주던 배속을 회수하는 방식(기존 유저 체감 하락)으로 만들지 않는다.
- 배속은 전투 결과·보상에 영향을 주지 않는 순수 편의여야 한다(전투력·드롭·확률을 팔지 않는다 — ③과 같은 원칙).

#### ③ 편의성 패스 — `pass_auto_city` (구현 완료)

- 3,900원 영구. 내 모든 성의 남은 장수로 **징병·훈련·보수·개간·상업·민심**을 한 번에 돌리고 결과를 한 창으로 보고한다(군량·보급 문제도 여기 포함). 지도·성 화면 [⚡ 전체 자동 내정] 버튼이 열린다.
- 정본은 `js/dlc.js`의 `GOODS` 배열, 실행 엔진은 `js/app.js`의 `SK.runAutoCityAll`, 해금 판정은 `SK.DLC.hasPass('pass_auto_city')`(미해금이면 함수 자체가 `null`). 세부는 §6-2.
- 편의 상품은 **게임을 이기게 만들지 않는다.** 전투력·승률·보상 배율·확률을 파는 새 상품은 이 축에 넣지 않는다.

#### ④ 한국 패키지 — 4,900원 (구현 완료, v6.14 · 2026-11-28)

- **내용**: 한반도 전용 지도 + 한국 세력으로 시작하는 스타팅 캠페인 DLC. 기본판(중원)과 별개의 지도·캠페인이다.
- **대칭 엔드 콘텐츠 규칙(핵심 균형 — 어기면 환불·반발 사유)**
  - 기본판(중원) 무료 유저: 중원을 통일하면 **한국 보스 세력의 침공**을 **무료 엔드 콘텐츠**로 맛본다. 엔드 콘텐츠를 패키지 구매자 전용으로 잠그지 않는다.
  - 한국 패키지 구매자: 한반도를 통일하면 **중국 세력이 최종 보스**로 등장한다.
  - 즉 어느 쪽이든 "내 대륙을 통일하면 반대편 대륙의 보스가 온다"는 **같은 문법의 대칭 구조**다. 한쪽만 최종 보스를 갖는 구조로 만들지 않는다.
- **기존 한국 콘텐츠는 기본판에 그대로 무료 유지** — 한국 영웅 30명(`SK.KOREA_S30`)·한반도 15거점·한국 세력 시너지·한국 보물은 이미 홍보된 맛보기다. 패키지는 이것을 빼앗거나 잠그지 않고 **별도 지도·캠페인으로 더한다.**(기존 무료 콘텐츠를 유료로 돌리는 변경 금지)
- **구현 완료(v6.14 `?v=154`)** — 상품 ID `pack_korea`(`js/dlc.js` `GOODS`, `kind: 'pack'`) · 캠페인 데이터 `data/korea_campaign.json`(id 914, 5개 한국 세력 + 중원 세력 + 두 보스) · 판정 `SK.bossGate`/`SK.triggerBoss` · 봉인 `SK.sealedSet`/`SK.isSealed`/`SK.sealedNote` · 지도에 안개+자물쇠 마커 · 세이브 필드 `campaignMode`·`koreaBoss`·`chinaBoss`. 상세는 §6-7.
- 상품 ID는 **`pack_korea`로 확정**(2026-11-28 구현). 가격 4,900원 — 바꾸려면 사용자 확인.

#### ⑤ S급 특전 장수 단품 30인 (구현 완료 · 출시 전 비공개)

- **1인 단품만 판매하고 묶음(탄별·전체) 상품은 만들지 않는다.** 가격은 각 2,800원대 — 현재 구현 정본은 `data/dlc_heroes.json`의 `price: 2900`(상품 ID `dlc_hero_01`~`dlc_hero_30`, 1·2·3탄 각 10명).
- 30인 모두 **고유 일러스트·고유 치비·고유 직업·고유 필살기**를 갖고, 능력치는 기존 S급 최상위권과 동급이다(고유함으로 차별화하고 스탯으로 게임을 깨지 않는다).
- 본편 주점·탐색·도감·AI 세력에는 **절대 나오지 않는다**(`SK.GENERALS`와 분리). 특전 영웅을 본편 명부·뽑기 풀에 섞는 변경 금지.
- 출시 전에는 `js/dlc.js`의 `DLC_PUBLIC = false`로 상점이 닫혀 있다. 테스트는 `?dlc=1` 또는 `localStorage['dlcTestMode']='1'`. 세부는 §6-1.

### 가격·상품을 바꿀 때

- **정본 3곳을 함께 맞춘다** — ① `data/dlc_heroes.json`(영웅 `productId`·`price`) ② `js/dlc.js` `GOODS`(편의·후원 상품) ③ `SK.DlcBilling.products()`/`kindOf()`(현재 **37개** = 영웅 30 + 편의·후원 2 + 세이브 슬롯 4 + 한국 패키지 1). 상품을 더하면 ③도 함께 늘린다(배속 패스를 넣을 때 여기부터).
- **공개한 상품 ID는 바꾸지 않는다** — 결제 영수증·복원과 연결되고 Google Play는 같은 ID를 다시 등록할 수 없다.
- **사용자 확인 없이 금지**: 가격 인상, 묶음 판매, 확률 상품, 구독 도입, **광고 노출 규칙 변경**(판마다 광고·배너 광고·내정 턴 광고 추가, 5초 스킵 제거), 기존 무료 콘텐츠의 유료화.
- 스토어 설명·홍보글에서는 **"뽑기 없음"**을 전면에 내세우고, 광고는 **"전투 3판마다 5초, 바로 스킵, 하단 배너 없음, 패스로 영구 제거"**처럼 사실대로 적는다. **"완전 무광고"·"광고 없음" 문구는 쓰지 않는다**(확정된 정책과 어긋난다). 유료 요소는 "편의·확장 콘텐츠 단품"으로 적는다.

---

## 2. 지금 상태 — 실제로 확인한 값 (2026-11-29 v6.14e 기준)

- **최신 커밋**: `v6.14e — 관전 멈춤→관전 종료 영구 정지 · 자동결산 진행 배너 · 군단 위임 수동창 차단 (?v=159)` — 2026-11-29 `main` HEAD
- **`index.html`**: `css/game.css?v=159`, `js/*.js?v=159`(19개 — `js/arena.js` 포함, 새 JS 파일은 추가하지 않았다), `manifest start_url "./index.html?v=159"`, 서비스워커 등록도 `sw.js?v=159`
- **초상 캐시는 따로 관리**: `js/data.js`의 `SK.ASSET_V = '140'`. 캐시 버스터 `?v=`와 별개이므로, **초상 파일을 실제로 덮어썼을 때만** `ASSET_V`를 올린다(그림을 안 바꿨으면 `?v=`만 올린다 — v6.8·v6.13·v6.14가 그 예).
- **`sw.js`**: 캐시를 쌓지 않는 **통과형(network)** 서비스워커. `CACHE` 상수 없음, 파일 주석에 배포별 이력만 남는다.
- **세이브**: `localStorage` 키 `samgukji-jojo-v4-save`, 저장 데이터는 `version: 5` 검사(`SK.load`). v6.14b는 **새 세이브 필드가 없다** — 내정 상한은 `cs.slots`의 시설 Lv에서 매번 계산한다. 화면상 슬롯 5칸 + 자동 저장 1 — **1번 무료, 2~5번은 각 1,900원 해금**(v6.12, 이미 저장이 있으면 무료로 열림). v6.13 새 필드는 **`round`(회차, 기본 1)·`carryInfo`(계승 요약)**, v6.14 새 필드는 **`campaignMode`(`jungwon`/`korea`, 옛 세이브는 `jungwon`으로 읽힘)·`koreaBoss`·`chinaBoss`**, v6.14a 새 필드는 **`lastCaptureBy`**(성을 빼앗긴 세력별 `{ by, cityId, turn }` — 멸망 속보의 '누구에게 빼앗겼는지', 옛 세이브는 `{}`)다. 2회차 계승 데이터는 새 판을 시작할 때만 쓰는 별도 키 `samgukji-jojo-carry-v1`.
- **오류 수집**: `index.html`이 `window.__errs`에 `error`·`unhandledrejection`을 모은다. 점검은 이 배열 길이 0으로 판정.

---

## 3. 파일 지도

### 루트

| 파일 | 역할 |
| --- | --- |
| `index.html` | 화면 껍데기 · 스크립트 로드 순서(이 순서가 곧 의존성) · `window.__errs` 수집 · SW 등록 |
| `manifest.webmanifest` | PWA(standalone, portrait). `start_url`에 `?v=` 포함 |
| `sw.js` | 통과형 서비스워커(오프라인 캐시 없음) |
| `README.md` | **버전별 변경 이력의 정본** — 배포마다 맨 위에 새 섹션을 쓴다 |
| `HANDOFF_PROMPT.md` · `V5_ROADMAP.md` · `DESIGN.md` | 복붙 지시서 · 완료/남은 일 상세 · 초기 설계 |
| `HANDOFF_ARCHIVE_v575.md` | v5.75 시점의 옛 상세 인수인계서(내용 보존용) |
| `game.js`(112KB) · `style.css`(34KB) | **현재 `index.html`이 로드하지 않는 구버전 잔여 파일.** 참조 확인 전에 지우거나 고치지 말 것 |

### `css/`

| 파일 | 역할 |
| --- | --- |
| `game.css` (572KB) | 전체 UI. 최근 디자인 변경은 관례상 **파일 끝에 추가형 오버라이드**로 덧붙인다(DOM·ID·이벤트·키프레임을 건드리지 않음) |

### `js/` (로드 순서대로)

| 파일 | 역할 |
| --- | --- |
| `mapgeo.js` (34KB) | Natural Earth 50m 기반 지도 좌표 — **자동 생성, 손으로 고치지 않는다** |
| `mapmask.js` (19KB) | 육지 마스크(자동 생성). `SK.roadIssues()`가 육로가 바다를 건너는지 볼 때 쓴다 |
| `city_geo.js` (6KB) | 80거점 이름·한자·지역(수기) + 좌표 |
| `data.js` (240KB) | 데이터 본체 — 지형·병과(`SK.CLASSES`)·장수·80거점·전장·세력색(`SK.FACTION_COLOR`)·초상 경로·`SK.ASSET_V` |
| `comedy_v64b.js` (32KB) | 코믹 개그 대사 풀(자료만 담고, 엔진이 각 풀에 병합) |
| `ult_v582.js` (13KB) | S급 필살기 효과·설명 오버라이드 (`data.js` 뒤에 읽어 `SK.ULTIMATES`를 덮어씀) |
| `patch_v584.js` (55KB) | v5.84 연출·대사 패치 |
| `bgm.js`(49KB) · `sfx.js`(7KB) | 16비트 FM 배경음 · 효과음(오디오 컨텍스트는 앱 전체 하나) |
| `app.js` (1.0MB) | **본체** — 상태·화면·내정·월 정산·외교·저장/불러오기 |
| `dlc.js` (24KB) | **이세계 특전 영웅 DLC + 편의·후원 상품** — `data/dlc_heroes.json`을 읽어 고유 직업·책략·필살기·초상·SD를 `SK`에 등록, 해금(`unlockedDlc`)·상점 UI(2탭)·`SK.DlcBilling` 연결. 편의·후원 상품 정본은 이 파일의 `GOODS` 배열(`pass_auto_city` 3,900원 · `pack_supporter_once` 1,900원). 출시 전에는 `DLC_PUBLIC=false`로 상점이 닫혀 있다(아래 §6-1·§6-2) |
| `map.js` (76KB) | 천하 지도 렌더(지형/세력 영토/길 3레이어) |
| `battle.js` (820KB) | 대형 격자 전장(24/28/32 팬·줌·미니맵) — 이동·공격·책략·AI·**일기토** |
| `tutorial.js` (21KB) | 3분 입문 튜토리얼(1:1 모드) |
| `expedition.js` (148KB) | 원정 《삼국이분다》 — 1~3막 30관문·랭킹전·장비·보스 토벌 |
| `arena.js` (18KB) | **v6.13 천하 연무장** — 덱 코드 인코딩/디코딩(`SJG1-`, base64url+체크섬)·내 덱 선택 창·`?vs=` 링크 도착 처리·지도 pill. 전투는 `battle.js`의 `type:'arena'` 경로를 그대로 쓴다 |
| `backguard.js` (16KB) | 안드로이드 뒤로가기(popstate) 이탈 방지 |
| `admin.js` (75KB) | 관리자 모드 `?admin=1` |
| `patch_v585_map_editor.js` (78KB) | 관리자 전장 타일 맵 에디터 + 천하 전략 지도 편집기 |

### | `data/` (런타임에 실제로 읽는 것)

`dlc_heroes.json`(특전 영웅 1·2·3탄 30인) · `korea_campaign.json`(**v6.14 한국 패키지 캠페인**) · `generals.json`(**796**) · `cities.json`(80) · `classes.json`(18, **런타임에 `SK.CLASSES`를 덮어씀**) · `treasures.json`(350) · `unique_passives.json`(**901**) · `scenarios.json`(4) · `historical_scenarios.json` · `bonds.json` · `tech_tree.json` · `events.json` · `domestic_events.json` · `quotes_and_ranks.json` · `hero_gags.json` · `korea_v523_art.json` · `*_art_manifest.json`(초상 매니페스트)

### `assets/`

`portraits/`(v2·v579·v589a·v594·v64b·v64c·v650·v660·top100·a_rank·**dlc**) · `units/`(…·**dlc**) · `battle/` · `buildings/` · `townsfolk/` · `maps/` · `scenes/` · `scenarios/` · `icons/` · 지도 배경 4계절(`map_bg*.webp`)

---

## 4. 최근 주요 변경 (최근 8개 커밋)

| 커밋 | 날짜 | 내용 |
| --- | --- | --- |
| **v6.14e** | 11-29 | **관전·자동결산·군단위임 버그 수정 (?v=159)** — ① **관전 [⏸ 멈춤] → [관전 나가기] → [관전 종료] 영구 정지 수정**: `wait()`가 `skipMode`면 `holdQ`에 쌓지 않고, `resolveSpectateNow()`가 `holdQ`를 버리지 않고 `drainHoldQ()`로 순서대로 풀어 적군 루프·아군 autoStep 사슬을 잇는다(적군 턴 3회·아군 턴 2회 반복 모두 정상 결과 창) ② **헤드리스 [자동결산] 진행 배너**: 지도 하단 `#settle-bar`(`⚔️ 자동 결산 중... 잠시 뒤 결과가 뜹니다`) + `#btn-next-month.settling` 잠금 표시 + 결산 중 지도 버튼 클릭 시 토스트 `⚔️ 자동 결산 중입니다 — 잠시만 기다려 주세요`(`SK.settleBusy`/`SK.settleBar`) ③ **군단 위임 성 수동 창 차단**: `invasionInterceptDefeat`이 `corpsId`/`spectate`/`skip`/`corpsOfCity` 맥락이면 배치 창 없이 `SK.startDefense`로 자동 진행, `openDefenseDeploy`도 위임 성이면 자동 수성으로 빠지고, 야전 승리 선택창도 위임·관전·자동결산이면 단일 진행 버튼 ④ **`SK.loseCity`가 잃은 성을 군단 `cityIds`에서 즉시 제거** · 검수 `tools/v614e_verify.py` **99항목 OK**(관전 멈춤→종료 5회·재개·배너·요격 패배 2종·함락·회귀) + `tools/v614b_regress.py` 17항목 OK + `tools/v614d_browser.py` 57항목 OK(캐시버스터 4건만 구번호 기대) |
| **v6.14d** | 11-29 | **QA 1·2·3·6번 (?v=158)** — ① **치안 상한 분리 `DOM_CAP_STEPS_ORDER = [65,78,90,100,100]`**: `domCapStep`이 `DOM_CAP_TABLE`에서 stat별 표를 고르고 도움말·시설 상세·내정 카드·명령 가드·매달 성장·AI(`aiOrdCap`)가 모두 이 값 ② **시설이 없는 성은 '건설' 안내**: `SK.domCapWhy`/`SK.domCapActionLine`이 슬롯 유무로 분기(영안 성벽 76·개성, 순찰소 없는 소도시 치안) ③ **조언 징병 무한 고리 탈출**: 병력이 상한의 78% 이상이면 징병 급함을 띄우지 않고, 민심 55·훈련도 45 미만이면 민심·훈련 우선, 조언 4줄은 `급한 일 2 → 출진 → 나머지` 순 ④ **내정 탭 [군사 조언 · 내정 실행] 진입 버튼**(`#btn-dom-advice`, 목판 톤) · 검수 `tools/v614d_browser.py` 45항목 OK + `tools/v614b_regress.py` 17항목 OK |
| **v6.14c** | 11-28 | **성벽 상한만 완화 (?v=157)** — ① 시설 레벨별 내정 상한 중 **성벽(def)**만 **75 / 85 / 92 / 100 / 100**으로 (농원·시장·순찰소는 60/75/90/100/100 그대로) ② 정본은 `DOM_CAP_STEPS_DEF` 한 줄 + `domCapStep(stat, lv)` — 토스트·조언·시설 상세·내정 카드·도움말·AI(`aiDefCap`)가 모두 이 값을 읽는다 ③ 새 게임 성벽 60~88 중 **62곳이 Lv.1 상한 75 안**이 되어 증축 없이 바로 보수 가능(나머지 14곳 Lv.2·4곳 Lv.3) · 검수 `tools/v614c_browser.py` 31항목 OK + `tools/v614b_regress.py` 17항목 OK |
| **v6.14b** | 11-28 | **시설 레벨별 내정 상한 (?v=156)** — ① **농원 Lv↔농업 · 시장 Lv↔상업 · 순찰소 Lv↔치안 · 성벽 Lv↔성벽**의 상한을 **Lv.1 60 · Lv.2 75 · Lv.3 90 · Lv.4~5 100**으로. 시설이 없는 성은 Lv.1(60)로 본다 ② 상한에 닿으면 개간·상업·성벽 보수를 **턴·금 없이 거절하고 이유를 알린다**(토스트·조언·시설 상세·내정 카드 `/60`·시설 카드 `상한` 배지) ③ 시설 담당·달마다 성벽 보강·태수 자동 내정·위임·자동 내정 패스도 같은 상한 ④ **AI 세력도 같은 상한**(AI 시설 Lv은 세력 규모로 1→5) ⑤ **이미 상한보다 높게 시작한 성은 수치를 깎지 않는다**(장안 84·낙양 88·성도 85 — 성장만 멈춤) · 검수 42+17항목 |
| **v6.14a** | 11-28 | **사용자 제보 6건 (?v=155)** — ① **군단 위임 창 장수 칩 대비**: 크림 목판 위 밝은 크림 글자(#fff2d8)를 진한 먹색(#2c1810)+뚜렷한 테두리로, 성 이름 라벨도 진한 갈색 ② **관전 배속 버튼**: v5.89가 관전에서 `#btn-speed`까지 숨겼다 → 관전에서는 ×1~×4가 보이고 눌린다(자동 결산 `.spec-skip`에서만 숨김) ③ **관전 나가기**: 관전 중 나가기는 '후퇴'가 아니라 **'관전을 마칠까요?'** → [관전 종료]는 남은 전투를 **AI 자동 결산**해 결과만 받는다(공격 취소·패배·사기 패널티 없음). 진입점은 관전 바 [관전 나가기]·뒤로가기·상단 ‹ 모두 ④ **일반병사는 생포 없이 '퇴각했습니다'**: `downUnit`이 이름 없는 부대를 늘 퇴각 처리, 말풍선·전장 로그·결산 표기가 "퇴각했습니다", 포로·생포 후보 제외(네임드 15% 생포는 유지) ⑤ **군단 위임 중에도 장수 확인**: 위임 성의 [장수] 탭 전환·장수 카드 상세·장수 명부 허용, 직접 명령과 [군사 임명]만 잠금 유지 ⑥ **멸망 속보에 점령 세력 표시**: `SK.noteCapture`(공성·AI 습격·야전 함락·항복·보스·군단 경로) → 세력 멸망 속보가 "○○군에게 최후의 거점(성)을 빼앗겼습니다. 남은 세력 N곳" · 검수 `tools/v614a_browser.py` **42항목 OK** |
| **v6.14** | 11-28 | **한국·중원 분리 출시 (?v=154)** — ① **기본판(중원)**: 요동까지 62거점만 열고 한반도 18거점은 **봉인**(안개·🔒·출진·AI 잠금) → 중원 통일 시 **한국 보스 세력 침공**(한반도 18거점이 고구려 보스 땅으로 열리고 을지문덕·광개토대왕·척준경·이순신 등 정예 배치·병력 11,000~17,000) → 격파해야 최종 천통 ② **한국 패키지 `pack_korea` 4,900원**: 한반도(+요동) 19거점·한국 5세력 스타팅, 회랑(산해관·북평·계·남피·업·평원·진양)만 열림 → 한반도 통일 + **업·진양·평원** → **중국 보스전**(중원 54거점이 조조군 땅으로, 조조·사마의·여포·제갈량 정예) → 격파 시 최종 천통 ③ 봉인 마커·봉인 안내·지도 안내 줄·영토 미칠하기 · Billing **37종** · 세이브 필드 `campaignMode`·`koreaBoss`·`chinaBoss` · 검수 2묶음 **82항목 OK** |
| **v6.13** | 11-28 | **천통 엔드게임 3종 (?v=153)** — ① **장수 후일담 크레딧**: 통일 엔딩 아래 조조·유비·제갈량·여포·이순신 등 최대 12줄의 코믹 후일담(90ms 시차 등장, 한자 0) + **다음 도전 배지**(다른 세력·한국 영웅) + [N회차 천하 대란 시작]·[내 통일 덱 코드 공유] ② **2회차 천하 대란(New Game+)**: 내 장수 최대 12명(레벨·능력치·특기·장비) + 보물 전부 계승, 적은 **전원 S급 특기·레벨 +2·공방 +8%·병력 +14%**(회차당), 지도 띠·표지·세이브 슬롯에 `N회차` 표기 ③ **비동기 연무장**: `SJG1-…` 덱 코드(장수 id·레벨·보물) + `?vs=` 링크로 **18×18 연무장 1:1 대전**(서버 0원, 성·영토·전적 무변화) · **전투 중 [후퇴] 확인창이 큐에 밀려 안 뜨던 버그 수정** · 검수 3묶음 66항목 OK |
| **v6.12** | 11-28 | **대규모 업데이트 14건 (?v=152)** — ① 공성 문구 "성으로 공격한다" ② 캐릭터 머리 터치 히트박스(라벨→스프라이트→칸, 머리 위 0.22칸 여유, 겹치면 앞 부대) ③ 내정 말풍선 6종 개그톤(84줄) + 등용 거절·인용구 개그화(딱딱한 35줄 제거) ④ **총도독 출진·길목 요격도 [관전하기]/[자동결산]** ⑤ 위임 성·군단 창에서 [장수 자세히 보기] ⑥ 포상 후 스크롤 고정 ⑦ **B/C급 장수 200명 + 고유 특기 200종**(명부 596→796, 특기 701→901) ⑧ 인트로 아군 대사를 실제 참전 총대장이 ⑨ 관전 중 [⏸ 멈춤/▶ 재개] + 장수 정보 ⑩ **×1 배속 2배 느리게**(×2 100ms·×3 67ms·×4 50ms) ⑪ **[자동결산]은 전장 미진입·결과 창만** ⑫ 총도독 **최대 20성** ⑬ **세이브 슬롯 1번 무료·2~5번 각 1,900원** ⑭ 군단 성 장수 정지(auto=false) 수정 + 군단/AI 장수 전방 재배치·내정 균형 · 검수 4묶음 63항목 OK |
| **v6.10** | 11-27 | **80거점 천하통일 엔딩** — 판정을 '80거점 또는 적대 세력 전멸'로 넓히고(남은 재야 호족 성은 스스로 문을 연 것으로 흡수) **금빛 꽃가루·폭죽 + 금박 타이틀 + 결산표 8칸(통일 시점·소요 기간·전투 승률·거점·장수·보물·명성·등급 S/A/B) + MVP 장수 카드 + 장수 코믹 축사 3~4명**을 단 엔딩 창으로 갈아엎었다. **`s.rec`(전투/승)** 를 승패 함수 8곳이 세고, **[🏆 명예의 전당 기록 & 새 천하]**는 `localStorage['samgukji-jojo-hall-of-fame']`에 최대 20건을 쌓아 표지 **[🏆 명예의 전당 (n)]**에서 다시 본다. `window.SK_QA.triggerEnding()` 점검 문과 주소 `&ending=1` 미리보기. 세이브 새 필드는 `startedAt`·`rec`·`neutralSealed`(옛 세이브는 `SK.load`가 보정) |
| **v6.10b** | 11-27 | **이세계 특전 영웅 DLC 2탄**(11~20번, 출시 전 비공개) — `data/dlc_heroes.json`에 10인 추가(`dlc_hero_11~20`·2,900원·`ep:2`·`episodes`) · 고유 직업·고유 책략 3종·고유 필살기(아킬레우스 관통·헤라클레스 광역 강타·토르 연쇄 번개·오딘 회피 무시·로빈 7칸 화살비·란슬롯 3연격·멀린 화염/빙결·나폴레옹 6칸 포격·카이사르 전장 방패진·한니발 코끼리 공포 돌진) · 상점 특전 탭 **0/20** + [전체/1탄/2탄] 필터·탄 머리 · 초상 10장(`assets/portraits/dlc/dlc_11~20.webp`)·전장 SD 10종(`assets/units/dlc/`)·`dlcAccent()` 표식 · 엔진에 `chain` 필살기·`ignoreEvade`·`e.rng`(6·7칸) 추가 · `?v=149`
| **v6.11** | 11-27 | **QA 3건** — ① 월정산 군량을 3단계로(성별 순수지 → 모자란 성을 다른 내 성 **잉여**에서 자동 보급 → 남은 적자만 페널티). 처음 바닥난 성은 그 달 **경고만**(`cs.foodWarn`) 하고 다음 달에 민심 −3 · 병력 3% — 보고에 `[군량 긴급 보급]`·`군량 경고` 줄 ② **전투 중 팝업 보류**: `SK.battleLive()`면 `SK.modal` 이 `SK.popupQueue`에 쌓고 전투 종료 시 `SK.flushPopups()`가 순서대로 연다(전투 자체 창은 `battleOk: true` — `js/battle.js` `battleModal`) ③ `SK.landPressure`(8곳 0 → 20곳 1)로 주점 간격 6→4개월·자리 2→4·새 성 주점 3→4명·포로 설득 +10%p·주점 등용 +4%p · `?v=151` · 검수 `tools/v611_browser.py` 34항목 |
| **v6.10c** | 11-27 | **이세계 특전 영웅 DLC 3탄**(21~30번, 출시 전 비공개) — `data/dlc_heroes.json`에 동양 전설·이색 10인(`dlc_hero_21~30`·2,900원·`ep:3`·`episodes` 3탄) · 고유 직업·고유 책략 3종·고유 필살기(삼장 전체 치유·저팔계 광역 넉백·사오정 수전 기습·나타 풍화륜 돌격·항우 패왕색·노부나가 조총 3연사·사나다 결사 돌격·블라드 흡혈·임꺽정 분쇄·구미호 여우불 매혹) · 상점 특전 탭 **0/30** + [전체/1탄/2탄/3탄] 4칩 한 줄 · 초상 10장·전장 SD 10종·`dlcAccent()` 10종 · 엔진에 **`push`(칸 단위 넉백)**·**흡혈을 책략·병과 패시브까지** · `classDef.tb`(수전)·`classDef.passive`(흡혈·회피) 등록 · `?v=150` |
| **v6.9a** | 11-27 | **상점 편의·후원 상품 2종**(출시 전 비공개) — 상점 모달에 [✨ 특전 영웅] · [🎁 편의·후원] 탭 · **자동 내정 패스**(3,900원 영구 `pass_auto_city`) — 지도·성 화면 [⚡ 전체 자동 내정] 원터치로 내 모든 성의 남은 장수로 징병·훈련·보수·개간·상업·민심 일괄 실행 후『전체 자동 내정 보고』(성/장수/건수 + 금·군량·병력 순변화), 성별 금고·`refreshHud` 반영 · **개발자 응원 팩**(1,900원 계정당 1회 `pack_supporter_once`) — 👑 후원자 뱃지(지도 군주 초상·성 시트·관아·명부) + 금·군량 +3,000·S/A 보물 1개를 세력당 1회(`s.supGrant` 가드), 구매 뒤 [감사합니다!] · `SK.DlcBilling`이 상품 12개(`products()`·`kindOf`) 처리 |
| **v6.9** | 11-27 | **이세계 특전 영웅 DLC 1탄**(출시 전 비공개) — `data/dlc_heroes.json` 10인(고유 직업·고유 책략 3종·고유 필살기·S급 동급 스탯·`dlc_hero_01~10`·2,900원) · `js/dlc.js` 로더/해금(`unlockedDlc`)/`SK.DlcBilling`(AndroidBilling 브리지)/상점 모달(목판·비단) · `?dlc=1` 또는 `dlcTestMode`에서만 보이는 게이트 · 전용 초상 `assets/portraits/dlc/`·전용 전장 SD `assets/units/dlc/` 10종 + 영웅별 오라(`drawDlcChibi`) · 율도국 의적 전리품 금 +25% |
| **v6.8a** | 11-27 | 본편 유저 입장 TOP 5 UX — ① 출진 편성 전력 비교(적 성 수비+전장 증원 vs 우리 출진)·2배 이상 [전멸 위험] 배지·1.5배 이상 확인창 ② 성하 야전 승리 뒤 [성문 앞 전력] 비교 + [이번 달 물러난다(회군)] ③ 생포 처리(등용·석방·억류) 한 줄 설명 ④ 3분 입문 성문 앞 1~3칸 근거리 스폰 + 안내 전환을 `allyHits > 0`(실제 타격)으로 수정 ⑤ 이동 가능 칸 밝은 파랑 판·바깥 윤곽, 부대 스프라이트 히트박스 ⑥ 월정산 '이 달 실제 병력' 줄·스크롤 힌트 ⑦ 공·사기 변동 사유(지형·진형·사기·책략) 표기 ⑧ 일기토 결과 [확인 — 전장으로] 버튼(수동은 자동 닫힘 없음) ⑨ 공터 건설 Lv.1 기대 효과 수치 ⑩ 출진 대상 성 카드 목록 |
| `d225c2a` **v6.8** | 11-26 | S/A급 네임드 일기토는 자동 행군 중에도 플레이어가 직접 지휘(등급 태그 + [⏭ 자동 진행]) · 거점 점령 특전 배지(성 함락·수성·지도 시트·성 요약) · 결산창 명성 표기 실제 가산(함락 350~500·수성 160)로 정정 |
| `02bffcc8`·`5a622cf7`·`cba3fb61` **v6.7 docs** | 11-26 | `SK.ASSET_V` 표기 140 정정 · sw 주석 캐시 번호 정리 · 초상 정리 설명 정정(v594 26장은 투명화 재작업본·미연결) |
| `dd232db6`·`c14b11db` **v6.7a** | 11-26 | 원정 대기실 등급 테두리의 네온 글로우 제거 → 그림자(등급색 값은 본편 그대로) |
| `6cf17ce7` **v6.7** | 11-26 | 원정 《삼국이분다》 UI를 본편 결(목판·금테·비단)로 통일 · 안 쓰는 구버전 초상 436장(9.51MB) 정리(20.57MB→11.06MB) · 도감 '한국' 필터를 세력이 아닌 지역(`SK.generalGroup`) 기준으로 · 390×844 터치 영역 확대 |
| `77891b91` **v6.6c** | 11-26 | 성내 내정 UI 왕조 목판·비단 적용 |
| `51703f57` **v6.6a** | 11-26 | 초상 17장 화풍 통일 재제작 |
| `dba10c8d` **v6.6b** | 11-26 | 필살기·화계 피격도를 시전자 방향으로 넉백 |

---

## 5. 절대 지켜야 할 개발 규칙

1. **모바일 390×844 기준 가로 넘침 0 · 콘솔 오류 0건.** `window.__errs`가 빈 배열이어야 한다.
2. **배포할 때 캐시 버스터를 함께 올린다.**
   - `index.html`의 `?v=` (css·js·`manifest start_url`), 그리고 **서비스워커 등록 쿼리 `sw.js?v=`**
   - 초상 그림을 실제로 덮어썼으면 `js/data.js`의 `SK.ASSET_V`도 +1
   - push 후 GitHub Pages 반영(수십 초)까지 기다렸다가 라이브 URL에서 확인한다.
3. **기존 `localStorage` 세이브 호환 유지.** 키 `samgukji-jojo-v4-save`, `version: 5` 검사를 깨지 않는다. 저장 구조를 바꾸면 `SK.load`에 옛 세이브 보정을 넣고, 옛 세이브로 새 게임을 열어 확인한다.
4. **확정 명부·기존 기능 훼손 금지.** `SK.KOREA_S30`(스탯 조정에도 S로 남는 한국 30명) 등 확정 명부, 일기토·격자 전투·원정·도감의 기존 동작을 깨지 않는다. 병과 수치는 **`js/data.js`의 `SK.CLASSES`와 `data/classes.json` 두 곳 모두** 고친다(런타임에 후자가 덮어쓴다).
5. **작업을 마치면 이 `HANDOFF.md`의 버전·최근 변경 내역을 함께 갱신한다.** `README.md` 맨 위 변경 이력과 `V5_ROADMAP.md`도 같은 커밋에서 맞춘다.

---

## 6-1. 이세계 특전 영웅 DLC — **출시 전 비공개 대기 상태 (2026-11-27 지시: "작업 후 일단 닫아놔, 출시 이후에 열 거니까")**

- **일반 유저에게는 전혀 보이지 않는다.** 지도 [✨ 특전] 버튼·메뉴 항목·상점 모두 `js/dlc.js`의 `DLC_PUBLIC = false` + `isDlcOpen()` 게이트로 닫혀 있고, `SK.DLC.open()`을 직접 불러도 열리지 않는다(테스트에서 확인).
- **테스트 입장 두 가지**
  1. 주소에 **`?dlc=1`** — 예: `https://hojin8811-dev.github.io/samgukji-jojo1/?v=150&dlc=1` (지도에 들어가면 상점이 한 번 자동으로 열린다)
  2. `localStorage['dlcTestMode'] = '1'` — 기기 브라우저 콘솔에서 한 번 실행하면 그 기기에서 계속 보인다. (상점에서 [테스트 해금]을 한 번 쓰면 자동으로 켜진다)
- **해금 상태**는 `localStorage['unlockedDlc'] = ["dlc_hero_01", ...]` 배열. 해금하면 그 영웅이 본성 로스터에 합류하고, 지도에 들어올 때마다 빠진 영웅을 다시 합류시킨다(새 게임도 마찬가지).
- **상품·가격 정본은 `data/dlc_heroes.json`** — `productId`(`dlc_hero_01`~`dlc_hero_30`), `price`(2900), 이름·직업·필살기·`ep`(1·2·3). **1·2·3탄 30명이 모두 들어가 완결됐고**, `episodes`도 1·2·3탄 세 항목이다. 상점 특전 탭은 `0/30`이며 [전체/1탄/2탄/3탄] 필터로 10명씩 본다(`js/dlc.js` `epList`·`filterHTML`). 4탄을 더한다면 같은 파일에 `ep: 4` 항목과 `episodes` 한 줄, 그림 두 벌(초상·SD)을 이어 붙이면 된다.
- **Google Play Billing 연결점**(네이티브 담당자용): `window.SK.DlcBilling`
  - `products()` → **37개**(영웅 30 + 편의·후원 2 + 세이브 슬롯 4 + 한국 패키지 1) · `kindOf(id)` → `'hero' | 'pass' | 'supporter' | 'save_slot' | 'pack'`
  - `purchase(productId)` → `window.AndroidBilling.purchase(productId)` 호출(없으면 `'unavailable'`을 돌려주고 웹 안내창)
  - 결제 완료 시 앱이 **`SK.DlcBilling.onPurchaseSuccess(productId)`**, 취소·실패 시 **`SK.DlcBilling.onPurchaseFail(productId, reason)`** 를 부르면 해금·로스터 합류·토스트까지 끝난다.
- **출시할 때**: `js/dlc.js`의 `DLC_PUBLIC = false` → `true` 로 바꾸고 `?v=`를 올려 배포하면 전체 공개된다. **30명 목록은 이번 v6.10c로 다 채워 두었으니, 공개 시점만 정하면 된다.**
- **검수**: `python3 tools/v690c_browser.py`(93항목, 30명·4칩 필터·3탄 필살기 10종·넉백/흡혈/전체 치유/매혹 실측까지) · `python3 tools/v690c_regress.py`(12항목, 일반 주소 회귀) · 스크린샷 `preview/v690c/`. (`v690b`·`v690a`·`v690` 스크립트는 20명·10명 시점의 낡은 단언이라 지금은 실패한다 — 최신은 v690c 두 스크립트.)
- **전장 연출**: 각 탄 영웅은 `drawDlcChibi` 아래 `dlcAccent()`가 영웅별 표식(2탄 한니발 발굽 먼지·나폴레옹 포연·토르 번개 / **3탄 삼장 금빛 서광·저팔계 쇠스랑 먼지·사오정 물결·나타 불바퀴 불티·항우 패왕색·노부나가 포연·사나다 깃·블라드 피방울·임꺽정 흙·구미호 여우불**)을 2~3획 더한다.
- **3탄이 엔진에 더한 것** — `push`(칸 단위 넉백, `applyUlt` aoe의 `e.push` → `pushAway`) · `lifesteal`을 책략(`sk.lifesteal`)과 병과 패시브(`SK.CLASS_PASSIVE[cls].lifesteal`)까지 확장(`attackUnit`) · `classDef.tb`→`SK.TB`(사오정 수전 +25%) · `classDef.passive`→`SK.CLASS_PASSIVE`(블라드 흡혈 0.08·구미호 회피 0.12). 기존 `chain`·`ignoreEvade`는 그대로다.

## 6-2. 편의·후원 상품 2종 — **상점 2번째 탭 [🎁 편의·후원]** (v6.9a · `?v=147`)

- **상품 정본은 `js/dlc.js`의 `GOODS` 배열** — 같은 `unlockedDlc` 배열에 상품 ID로 쌓는다. 항목을 추가하면 탭 배지(`n/2`)와 카드가 함께 늘어난다.

| 상품 | 가격 | Billing ID | 해금 즉시 |
| --- | --- | --- | --- |
| 편의성 **자동 내정 패스**(영구) | 3,900원 | `pass_auto_city` | 지도 [⚡ 전체 자동 내정] 알약 + 성 화면 내정 탭 띠 버튼 표시 |
| **개발자 응원 팩**(계정당 1회) | 1,900원 | `pack_supporter_once` | 👑 후원자 뱃지 + 금·군량 +3,000 · S/A 보물 1개(세력당 1회) |

- **자동 내정** — 실행 엔진은 `js/app.js`의 `SK.runAutoCityAll`(내부 `autoCityReport`). 성마다 `SK.setPurse(성)` 후 `chooseDelegatedAction`·`CMDS[key].run`·`comfortCity`를 그대로 써서 징병→훈련→보수→개간→상업→민심을 돌리고, 끝나면 원래 보던 성 금고로 되돌린 뒤 `SK.save()`·`SK.refreshHud()`. 결과 창은 `SK.openAutoCityAll()`. **미해금이면 이 함수도 `null`로 막힌다**(`SK.DLC.hasPass('pass_auto_city')`).
- **응원 팩 초기 지원** — `SK.grantSupporterSupport()`가 본성 금고에 금/군량 +3,000과 전설·영웅 등급 보물 1개를 주고 `s.supGrant = true`를 찍는다. **세력당 1회**라 새 게임에서만 다시 지급되고, 같은 세이브에서는 두 번 지급되지 않는다. 지도 진입마다 `SK.DLC.ensureSupporter()`가 확인한다.
- **뱃지** — `SK.supBadge(name[, 'crown'])`. 지도 군주 초상 위 왕관(`#flag-sup`), 성 정보 시트·관아 태수 카드의 `👑 후원자`, 장수 명부는 칸이 좁아 초상 위 왕관만.
- **Billing**(네이티브 담당자용): `SK.DlcBilling.products()` 12개 · `kindOf(id)`(`hero`/`pass`/`supporter`) · `purchase`·`onPurchaseSuccess`·`onPurchaseFail` 그대로. 성공 콜백 하나로 패스는 버튼, 응원 팩은 뱃지·지원까지 끝난다.
- **검수**: `python3 tools/v690a_browser.py`(70항목) · 스크린샷 `preview/v690a/`. 일반 주소 버튼 비공개·상점 2탭·패스 원터치(성 12곳 포함)·응원 팩 지급/중복 방지/새 게임 1회·Billing 12상품·세이브 version 5까지 자동 확인.

## 6-3. 천하통일 엔딩 (v6.10 · `?v=148`)

- **판정은 `SK.checkUnification()` 한 곳** — 80거점 전부 또는 **적대 세력 전멸**(비-공백 적 성 0). 후자는 남은 재야 호족 성을 `sealNeutralCities`가 넘겨받아 80/80으로 맞춘다(`s.neutralSealed`). `s.unified`로 한 판 한 번만 뜬다.
- **문구·수치의 정본은 `SK.unifySnapshot()`** — 엔딩 창과 명예의 전당이 같은 값을 쓴다. 등급 기준(36개월 & 승률 70% → S · 72개월 → A · 그 밖 B)을 바꾸려면 이 함수의 `grade` 한 줄만 고친다.
- **축사 순서**은 `SK_COMEDY.quotes[이름].victory` → `SK.quoteOf(이름,'victory')` → `UNIFY_SPEECH`(통일 전용 풀). 새 코믹 대사는 `UNIFY_SPEECH`에 한 줄씩 더한다.
- **전적은 `s.rec = { battles, wins }` 하나**. 새 승패 경로를 만들면 `SK.recBattle(true|false)`를 그 경로에 **한 번만** 넣어야 결산 승률이 맞는다(현재 `js/battle.js` 8곳).
- **명예의 전당은 `localStorage['samgukji-jojo-hall-of-fame']` 별도 키**라 세이브 슬롯과 무관하게 남는다(최대 20건). 표지 버튼은 `SK.refreshHallBtn()`이 기록 유무로 숨김/표시.
- 점검·미리보기 문: `window.SK_QA.triggerEnding()` · `SK_QA.unifySnapshot()` · `SK_QA.hallList()` · `SK_QA.hallClear()`, 그리고 **주소 `?ending=1` + [이어하기]**(판정·저장 없이 엔딩 한 번, 사용자가 폰에서 바로 보는 길). 검수 `tools/v610_browser.py`(39항목), 스샷 `preview/v610/`.

## 6-4. v6.11 — 군량 정산 규칙·팝업 큐·장수 수급 손잡이 (2026-11-27 · `?v=151`)

- **군량 정산은 `advanceMonth` 안의 3단계 한 덩어리** — ① `foodRows`에 성별 `after = 창고 + 수확 − 유지비`만 계산 ② `relieveFoodShortage(foodRows)`가 적자 성을 다른 내 성 잉여로 메움(주는 성은 `max(1,500, 유지비×4)` 보존, 길로 이어진 성 먼저) ③ `cs.foodWarn` 이 없으면 그 달은 경고만, 있으면 민심 −3 · 병력 3%.
  - 유예를 없애려면 ③의 `if (cs.foodWarn)` 분기만 지우면 예전과 같이 바로 페널티다. 보급 예비분은 `relieveFoodShortage`의 `reserveOf` 한 줄에서 조절한다.
  - 보급은 성 사이 이동이라 `SK.totalFood`(전체 창고)가 변하지 않고, 보고의 '군량 수지'도 그대로다. 새 세이브 필드는 `cs.foodWarn` 하나뿐(옛 세이브는 없으면 자동으로 '경고부터').
- **팝업은 `SK.modal` 한 곳에서 걸린다** — `SK.battleLive()`면 `SK.popupQueue`에 보류, `SK.flushPopups()`가 하나씩 연다. 호출 경로는 모달이 닫힐 때 → `armPendingWatch` → `closeBattle`. 200ms 지연 사이 중복 방지는 `SK._flushBusy`.
  - **전투 중에도 바로 떠야 하는 새 창**은 반드시 `SK.modal({ battleOk: true, ... })`로 연다(전장 UI는 `js/battle.js`의 `battleModal()`을 쓰면 된다). 지금 `battleOk`가 붙은 곳: battle.js 전부 · tutorial.js 3곳 · backguard.js 2곳.
  - 멸망 속보 배너처럼 창이 아닌 연출은 `SK.queuePopup(fn)`으로 미룬다.
- **장수 수급 손잡이는 `SK.landPressure(s)` 하나** — 보유 거점 `n`에 대해 `n≤8: 0`, `(n−8)/12` 상한 1. 쓰는 곳: `wanderInterval`(6→4개월) · `runWanderers`의 `tavernCap`(2→4) · `refillTalents`의 `take`(3→4) · `recruitChance`(+4%p) · `prisonHireChance`(+10%p, 상한 85%). 초중반(8곳 이하)은 0이라 기존 밸런스 그대로다.
- **검수**: `python3 tools/v611_browser.py`(34항목 — 보급 단위·월정산 3회·가짜/실제 전투 팝업·밸런스 4구간·세이브 재로드) · 스샷 `preview/v611/`.

## 6-5. v6.12 — 대규모 업데이트 14건 (2026-11-28 · `?v=152`)

- **배속은 `paceMs` 한 곳** — 기본(×1) 템포를 절반으로 내렸다(대기 시간 ×2). ×2·×3·×4는 `n*2/sp`로 정확히 1/2·1/3·1/4, 하한 16/12/8ms. 애니메이션 시계는 `loop()`의 `spd = autoSpeed/2`로 같은 비율. **더 느리게/빠르게 하려면 `paceMs`의 `*2`와 `loop`의 `/2` 두 곳만** 고친다.
- **[자동결산]은 `headlessMode`** — `SK.startBattle({skip:true})`면 `SK.show('screen-battle')`을 부르지 않고(`opts.skip`), `paceMs`가 0, 연출 대기 하한(`Math.max(1200,…)` 등 4곳)이 0, 루프 `sdt`가 16배가 된다. 결과는 **같은 전투 엔진의 승리/패배 함수**가 그대로 처리하므로 포로·점령·부상병·전적이 관전과 똑같다. 관전·자동결산에서는 **일기토를 열지 않는다**(`duelOffer` 가드) — 입력 대기 창이 뜨면 결산이 멈춘다.
- **관전 멈춤은 `setSpecPaused`** — `wait()`가 `specPaused`면 콜백을 `holdQ`에 붙잡고, 루프는 `sdt=0`으로 선다. 재개하면 `holdQ`를 예약 순서대로 푼다. 버튼은 `startSpectating()`이 `#spectate-bar`에 넣는다(`pointer-events`는 `.spec-pause`만 auto — 부모가 none).
- **터치 판정 순서는 라벨 → 스프라이트 → 칸** (`pointerup` 처리). `_hit`는 그릴 때 남기는 월드 좌표 상자(그림 위 0.22칸 여유), 겹치면 y가 큰(앞에 그려진) 부대가 이긴다.
- **총도독 20성** — `CORPS_CITY_MAX`(군단 하나) = `CORPS_TOTAL_MAX`(합산) = 20. `SK.corpsAttachCity(s, corpsId, cityId)`가 유일한 편입 경로(전투 승리도 이 함수를 부른다, `B.corpsId`).
- **총도독 출진은 큐** — 달 바꿈 중에는 창을 못 띄우므로 `runCorpsTurn`이 `s.corpsBattleQueue`에 `{corpsId, from, target, troops}`를 넣고, `SK.chainPendingEvents()`가 월정산 뒤 `SK.openCorpsBattle()`로 **[자동결산]/[관전하기]** 를 묻는다. 고르면 `SK.startCorpsBattle(item, {skip|spectate})`.
- **군단 성 장수가 멈추던 원인은 `cs.auto === false`** — 자동 내정이 그 성을 건너뛰어 장수 전원이 놀았다. `runCorpsTurn`이 매달 `cs.auto = true`로 되돌리고, 태수·군사를 앉히고, 후방(장수 4명↑)에서 전방(장수 3명 미만)으로 **달 최대 2명** 옮긴다. 적 AI는 `SK.aiMoveGenerals(s, news)`가 세력당 달 3명까지 옮긴다.
- **세이브 슬롯 상품** — `save_slot_2`~`save_slot_5`(각 1,900원, `kind:'save_slot'`). `SK.slotUnlocked(i)` = `i<=1 || 구매 || 이미 저장 있음`. 구매는 `SK.buySaveSlot(i)` → `SK.DlcBilling.purchase`, 웹은 창의 **[테스트 해금]**. Billing 상품은 **37개**(영웅 30 + 편의·후원·슬롯 6 + 한국 패키지 1, v6.14).
- **B/C급 200명** — `data/generals.json` id 597~796(위·촉·오·군웅, B 80·C 120) + `data/unique_passives.json`에 같은 이름 200종. `SK.rebalanceTiers`가 다시 등급을 매기므로 **새 장수의 능력치를 바꾸면 B/C 분포가 흔들린다** — 넣은 뒤 `SK.TIER_COUNT`로 확인한다. 초상은 없으면 병과 초상으로 떨어져 404가 없다.
- **검수** — `tools/v612_browser.py`(35) · `v612_browser2.py`(13) · `v612_browser3.py`(10) · `v612_browser4.py`(5) = **63항목**, 실행은 `bash tools/v612_run.sh tools/v612_browser.py`(로컬 서버 + playwright). 스샷 `preview/v612/`.

## 6-6. v6.13 — 천통 엔드게임 3종 (2026-11-28 · `?v=153`)

**① 장수 후일담 크레딧**
- 정본은 `js/app.js`의 `AFTERSTORY`(이름별 한 줄) · `AFTERSTORY_POOL`(휘하 일반 장수용 16줄). `afterstoryList()`가 **시대 주역 9인 → 내 휘하 공훈 상위** 순으로 최대 12명을 고르고, `afterstoryOf(이름)`이 문구를 고른다(이름이 표에 없으면 해시로 풀에서 고른다). 문구를 고치려면 그 두 표만 본다.
- 엔딩 창(`SK.showUnification`) 본문 끝에 `.unify-credits`(크레딧) + `.unify-next`(다음 도전 배지·버튼)가 들어간다. 두 인라인 버튼은 `#unify-next-round` · `#unify-share-deck`이며 `showUnification`이 모달을 받은 뒤 직접 연결한다.

**② 2회차 천하 대란 (New Game+)**
- 회차는 `s.round` 하나. `SK.roundOf(s)`가 읽고 `SK.roundTag(s)`가 `N회차 천하 대란` 문구를 만든다. `SK.load`가 옛 세이브를 1로 보정한다.
- 계승: `SK.makeCarry(s)`가 등급×1000+레벨×10 순으로 **최대 12명**(`CARRY_MAX_HERO`)의 `{genId, lv, exp, tierLv, wu/ji/tong/pol/cha, equip}`와 보유 보물 id 전부를 담아 `localStorage['samgukji-jojo-carry-v1']`에 넣는다. `beginScenario` → `applyCarry(newState, carry)`가 수도에 합류시키고 장비를 다시 걸고 `h.carry = true`를 찍은 뒤 그 키를 지운다. 세력 화면의 `계승 취소`는 이 키를 지우기만 한다.
- 표기: 지도 날짜 띠 `#map-round`(`refreshHud`가 그림) · 표지 `#btn-continue` 라벨(`bind`) · 세이브 슬롯 `metaOf`/`autoSlotInfo`의 `round` → `.ss-round` · 시나리오·세력 화면 `.carry-banner`(`paintCarryBanner`).
- 적 보정은 두 곳: ① `js/battle.js`의 round 블록(적 전원 `u.atk/def ×(1+0.08(n−1))` · `maxHp ×(1+0.14(n−1))` · 훈련도 +4(n−1) · `SK.roundPassiveOf`로 **S급 특기 교체**) ② `SK.enemyGenLevel`의 `+(n−1)*2`(성 주둔 장수 레벨). **연무장(?vs=)은 이 보정을 받지 않는다** — 양쪽이 같은 조건으로 겨루는 자리다.
- `SK.roundPassiveOf`의 풀은 `SK.PASSIVES` 중 `tier === 'S' && trigger === 'passive'`이고 내정 전용(`d_…`)을 뺀 30여 종이다(코드에서 매번 다시 모은다).

**③ 비동기 천하 연무장 (`?vs=` 덱 코드)**
- 코드는 `js/arena.js` 한 파일. 형식은 헤더 주석에 그대로 적어 두었다(버전 1 · 회차 · 이름(UTF-8≤18B) · 인원 · 장수별 id(2B)/레벨(1B)/보물 수(1B)+id(2B)×n · 체크섬 1B → base64url → `SJG1-…`). **이름은 UTF-8 글자 경계에서 자르고, 디코딩은 base64url·표준 base64 둘 다 받는다.**
- 전투는 `SK.startBattle({ type:'arena', arena:{ deck, label, round } })`. `js/battle.js`에서 `arena` 표식이 있으면 ① 성 수비병 대신 `makeArenaEnemy`가 덱 장수를 세우고(보물은 `SK.equipBonus`·`SK.heroTreasureFx`로 환산) ② 도감 조우·난이도·회차 보정을 건너뛰고 ③ `victory`/`defeat`/`retreat`이 맨 먼저 `arenaFinish(win|false)`로 빠져 **성·금·군량·보물·전적·부상병·포로를 건드리지 않는다** ④ `battleInProgress`·이탈 복구 스냅샷을 만들지 않는다.
- 새 무대는 `js/data.js`의 `arenaMap()`이 만드는 **18×18 `__arena`**(가운데 마당·네 귀 고지대·마을 2). `SK.BATTLE_TYPES.arena`. 배경 그림은 `plain`을 재사용한다.
- 진입: 지도 `#btn-arena-pill`(높이는 dlc·자동 내정 pill 유무에 따라 CSS `:has()`로 밀린다) · 지도 ☰ 메뉴 · 통일 엔딩 버튼. `?vs=코드` 링크로 오면 저장을 자동으로 이어받아 연무장을 바로 연다(저장이 없으면 안내 창 → [천하 시작] 후 지도에서 그 덱과 겨룬다 — `PEND_KEY`). 지도에 처리할 사건(행군 도착·침공)이 떠 있으면 한 번 묻고 연다.
- **전투 중 [후퇴] 버그**: v6.11 팝업 보류 큐가 `SK.confirmRetreat` 창까지 잡아 두어 후퇴가 먹지 않았다 → 그 창만 `battleOk: true`로 열도록 고쳤다(arena와 무관하게 본편에도 적용).
- 검수: `tools/v613_smoke.py`(33) · `tools/v613_browser.py`(19) · `tools/v613_browser3.py`(14) = **66항목**, 스샷 `preview/v613/`. 로컬 서버·playwright 실행 시 `LD_LIBRARY_PATH=/workspace/tmp/libs/usr/lib/x86_64-linux-gnu:/workspace/tmp/libs/lib/x86_64-linux-gnu`가 필요하다(브라우저 의존 라이브러리).

## 6-7. v6.14 — 한국 · 중원 분리 출시 (2026-11-28 · `?v=154`)

두 캠페인은 **같은 문법의 대칭 구조**다 — "내 대륙을 통일하면 반대편 대륙의 보스가 온다".

| 캠페인 | 시작 | 내 대륙(열린 땅) | 통일하면 |
| --- | --- | --- | --- |
| 기본판 `jungwon` (무료) | 중원 23세력(한국 세력은 목록에서 빠짐) | **요동 포함 비(非)한국 62거점** · 한반도 18거점 봉인 | **한국 보스 세력 침공**(`koreaBoss`) |
| 한국 패키지 `korea` (4,900원) | 한반도+요동 19거점 · 한국 5세력 | **한반도 + 회랑 7곳**(산해관·북평·계·남피·업·평원·진양) · 중원 54거점 봉인 | 한반도 통일 + **업·진양·평원** → **중국 보스전**(`chinaBoss`) |

- **모드**: `s.campaignMode`(`'jungwon'|'korea'`). `SK.campaignModeOf(s)`로 읽고, 옛 세이브는 자동으로 `jungwon`이다. `newState`가 `sc.mode === 'korea'`일 때만 `korea`로 시작한다.
- **봉인 판정은 `SK.sealedSet(s)` 한 곳** — 반환은 `Set`(거점 id). 기본판은 `SK.CITY[].region === '한국'`인 18거점, 한국 패키지는 비한국 거점 중 회랑 7곳을 뺀 54거점. **플레이어가 이미 가진 성은 봉인하지 않는다**(옛 세이브 보호). 성을 하나 차지할 때마다 다시 계산하며 `SK.sealClear()`로 캐시를 비운다.
- **막는 곳**: 지도 마커(`onMarker` → `SK.sealedNote`) · 영토 칠하기(`drawTerritory`가 봉인 거점을 neutral로) · `SK.openCitySheet` · `SK.openSortiePrep`의 `isEnemy` · `SK.openDeploy` · `AI aiAttackPlan`(출발·목표 둘다) · `SK.planPlayerInvasion` · `SK.enemyNeighborsOf`(총도독 목표) · `SK.surrenderReady`(봉인이 남아 있으면 일괄 항복 금지).
- **보스 판정은 `SK.bossGate(s)`** — 기본판: 비한국 거점 전부 차지 → `'korea'`. 한국 패키지: 한반도 전부 + `KOREA_GATEWAYS`(업 `ye`·진양 `jinyang`·평원 `pingyuan`) → `'china'`. 전 거점을 이미 가졌으면(일괄 항복) `null`.
- **소환은 `SK.triggerBoss(side)`** — ⑴ `s.koreaBoss`/`s.chinaBoss = { at, fid }` ⑵ 봉인 해제 ⑶ 그 대륙의 남은 거점을 보스 세력(기본판 `goguryeo`, 한국 패키지 `caocao`)으로 넘김 ⑷ 성벽 +14 · 훈련도 78 · 병력 `perCity`(수도 17,000 / 중도시 13,500 / 소도시 11,500 / 관문·요새 12,500) ⑸ 정예 장수를 **성마다 최소 1명**(큰 성부터 2·3명) ⑹ 멸망한 세력 정리(`pruneLandlessFactions`) ⑺ 침공 창(`SK.showBossEvent`).
- **정본 데이터는 `data/korea_campaign.json`** — `mode`·`factions`(시나리오 형식)·`bosses.korea`/`bosses.china`(faction·lord·intro·elites·perCity·defAdd·train). 정예 명단이나 보스 병력을 바꾸려면 이 파일만 고친다. `SK.loadKoreaCampaign()`이 `SK.HIST`에 id 914로 붙인다(연표·`histById` 호환).
- **상품**: `js/dlc.js` `GOODS`의 `pack_korea`(`kind: 'pack'`, 4,900원). `SK.DLC.hasKorea()` / `SK.DLC.hasPack('pack_korea')`. 해금은 `grantGoods`·`revokeGoods`·`SK.DlcBilling.onPurchaseSuccess('pack_korea')`. **Billing 상품은 37종**(영웅 30 + 편의·후원 2 + 세이브 슬롯 4 + 한국 패키지 1).
- **세력 선택**: `openFactionPicker(sc, {korea:true})`면 한국 5세력만, 아니면 **한국 세력을 뺀 중원 23세력**만 뜬다. 옛 세이브가 한국 세력이면 `SK.legacyKoreaPlayer`로 봉인·보스를 걷어 예전 80거점 천통을 그대로 둔다.
- **UI**: 시나리오 화면의 **[한반도 대난투] 카드**(`#sc-pack-korea`, 미해금이면 `locked` + 4,900원 + 안내 창), 세력 화면은 `openFactionPicker(sc, {korea:true})`로 **한국 5세력만**(입문 추천 고구려). 지도 범례에 **봉인(안개)** 한 줄, 지도 안내 줄은 `SK.mapHintText`. 엔딩에는 `sn.boss`로 "한국(중국) 보스 세력까지 꺾은 끝에 얻은 천하" 한 줄.
- **검수**: `python3 tools/v614_browser.py`(68항목) · `python3 tools/v614_browser2.py`(14항목, 실제 출진→다음 달 도착→전장→후퇴 포함) = **82항목**, 스샷 `preview/v614/`. 로컬 서버·playwright 실행 시 `LD_LIBRARY_PATH=/workspace/tmp/libs/usr/lib/x86_64-linux-gnu:/workspace/tmp/libs/lib/x86_64-linux-gnu`가 필요하다.
- **남은 일(후보)**: 보스 세력의 첫 침공을 이벤트 창에서 바로 예약하기(지금은 다음 달 AI 판단에 맡김) · 한국 패키지 전용 배경 그림/지도 연출 · 봉인 구역 전용 BGM.

## 6-8. v6.14b — 시설 레벨별 내정 상한 (2026-11-28 · `?v=156`) · **v6.14c 성벽 완화 (`?v=157`) · v6.14d 치안 완화·건설 안내 (`?v=158`)**

**상한의 정본은 `SK.domCapStep(stat, lv)` 한 함수와 그 표 세 개다.** `DOM_CAP_STEPS = [60, 75, 90, 100, 100]`(농원·시장) · **`DOM_CAP_STEPS_ORDER = [65, 78, 90, 100, 100]`(치안, v6.14d)** · **`DOM_CAP_STEPS_DEF = [75, 85, 92, 100, 100]`(성벽, v6.14c)**. `DOM_CAP_TABLE`이 stat → 표를 잇고, 대응은 `DOM_CAP_FAC = { agri:'farm', comm:'market', order:'patrol', def:'wall' }` 이며 `domCapOf(cs, stat)`가 이 표를 읽는다. 값을 바꾸려면 이 표 줄만 고친다(화면 문구·토스트·도움말이 모두 이 값을 읽는다).

- **시설이 없으면 '증축'이 아니라 '건설'로 안내한다 (v6.14d)** — `SK.domCapSlot(cs, stat)`이 없을 때 `domCapWhy`·`domCapActionLine`은 `[시설 관리]에서 성벽을 건설하고 Lv.2 상한(85)까지 올려야 더 오릅니다`로 말한다. 조언 본문(`buildAdvice`의 징병 줄)과 `domCapIdleNote`도 같은 분기를 쓴다. 대상: 영안(성벽 76/75)·개성·순찰소 없는 소도시의 치안.

- **없는 시설은 Lv.1** — `domCapLv`가 `slots`에 그 시설이 없으면 1을 돌려준다. 소도시는 순찰소·성벽이 기본으로 없어 치안이 65·성벽이 75에서 멈춘다(공터에 지으면 Lv.1부터, 부족하면 Lv.2까지). **치안 초기값 56~69 중 65를 넘는 성은 순찰소 Lv.2(78)가 필요하다.**
- **상한보다 높게 시작한 성은 깎지 않는다** — `domCapped`는 `현재값 >= 상한`을 '닿음'으로 본다. 장안 84 · 낙양 88 · 성도 85 같은 성벽은 그대로 두고 더 오르지 않게만 막는다. 화면에는 `/60`(값이 상한보다 크면 색 강조), 시설 상세창에는 '지금 성벽 84, 상한 위'로 적는다.
- **성장을 멈추는 함수는 `domGrow(cur, add, cap)`** — 내려가지는 않고 상한에서만 잘린다. 이 함수를 쓰는 곳: `runSlots`(시설 담당의 농업·상업·치안·성벽), `advanceMonth`(달마다 성벽 +1 자동 보강), `runCorpsTurn`(군단 자동 내정), `runAiDomestic`(AI).
- **명령 가드는 `CMDS.farm`·`CMDS.trade`·`CMDS.repair` 맨 앞의 `domCapped` 검사** — 상한이면 `fail(domCapWhy(...))`로 끝내 턴·금을 쓰지 않는다. 상한 근처면 증가분을 `domRoomOf`로 잘라 상한까지만 오른다(대풍년·대상인·좋은 석재 보너스 포함).
- **자동 내정은 상한에 걸린 일을 아예 고르지 않는다** — `domActBlocked(cs, key)`를 `chooseAutoAction`(태수)·`chooseDelegatedAction`(군사 위임·자동 내정 패스·관전 모드)에 걸었다. 할 일이 없어진 이유는 `domCapIdleNote(cs)`가 월정산에 `농원 Lv.1 상한 60 · 성벽 Lv.1 상한 60에 닿아 증축이 필요합니다`로 남긴다.
- **AI는 시설 Lv을 따로 올리지 않으므로** `runAiDomestic`이 `aiFacLv = clamp(1 + round(boost*4), 1, 5)`로 잡는다(boost = `aiLateBoost`). 성벽은 `aiDefCap = domCapStep('def', aiFacLv)`, 농업·상업은 `domCapStep('agri', aiFacLv)`(=같은 기본표), **치안은 `aiOrdCap = domCapStep('order', aiFacLv)`(v6.14d)** 를 쓴다. 초반 Lv.1 → 후반 Lv.4~5(100)이라 후반 AI의 성장 곡선은 예전과 같다. AI 성의 초기 치안(56~69) 중 상한(65)보다 높은 25곳은 깎지 않고 성장만 멈춘다.
- **처음 상태의 성벽·치안 (v6.14d 기준)**: 새 게임 성벽은 60~88이고 80거점 분포는 **60~74가 62곳 · 75~84가 14곳 · 85~88이 4곳**이다. Lv.1 상한이 75라 **62곳은 증축 없이 바로 보수**되고, 75~84는 성벽 Lv.2(85), 85~88은 Lv.3(92)로 증축해야 열린다. 치안은 초기 56~69라 **65 위인 성(약 25곳)은 순찰소 Lv.2(78)**, 순찰소가 아예 없는 성은 먼저 건설해야 하고, 농업·상업은 초기 13~40이라 60까지는 그대로 오른다.
- **도시 등급·성 증축과의 관계**: `cityLevel`·`cityDevAvg`가 농업·상업·성벽을 읽으므로, 시설을 올리지 않으면 도시 Lv과 **성 증축 조건(중도시 minDev 70)** 이 늦어진다. `doCityUpgrade`의 성벽 +3은 시설 상한과 무관한 구조 보너스로 그대로 둔다.
- **검수**: `python3 tools/v614d_browser.py`(45항목 — 캐시버스터·상한표 3종·건설 안내·치안 상한·조언 9종·내정 탭 진입 버튼·AI 치안·월정산) · `python3 tools/v614c_browser.py`(31항목) · `python3 tools/v614b_regress.py`(17항목 — 새 게임→내정→다음 달×3→출진→전장→승리) · 스크린샷 `preview/v614d/`·`preview/v614c/`. playwright 실행 시 `LD_LIBRARY_PATH=/workspace/tmp/libs/usr/lib/x86_64-linux-gnu:/workspace/tmp/libs/lib/x86_64-linux-gnu`.
- **v6.14d가 손댄 조언 규칙 (`buildAdvice`)** — 위협(`threat`)이 있어도 ① `cs.troops >= cap*0.78`이면 징병 대신 훈련을 권하고 ② `cs.loyalty < 55` 또는 `cs.train < 45`면 민심 위로·훈련을 먼저 권한다 ③ 조언 4줄은 `급한 일 2 → 출진(sortieReady) → 나머지 → 밀린 급한 일` 순으로 정렬한다. 병력 상한은 인구의 17%라 징병이 인구를 깎으면 상한이 내려가, 이 가드가 없으면 "급함: 징병"이 영원히 1순위로 남았다.
- (참고) `tools/v614b_browser.py`는 v6.14b 시점의 단언이라 이제 6항목이 실패한다 — `?v=156` 4건과 성벽 상한 60/90을 기대하는 B5·C8 2건. 그 외 36항목은 통과한다.

## 6-9. v6.14e — 관전 멈춤→관전 종료 정지 · 자동결산 배너 · 군단 위임 수동창 차단 (2026-11-29 · `?v=159`)

### ① 관전 [⏸ 멈춤] → [관전 나오기] → [관전 종료] 영구 정지 수정 (`js/battle.js`)
- **원인** — `wait()`가 `specPaused && B.spectate`이면 콜백을 `holdQ`에 쌓아 두는데, `resolveSpectateNow()`가 `holdQ.length = 0`으로 폐기해 `enemyActLoop`의 `step`·`autoStep` 사슬이 끊겼다. 바깥 루프(`autoStep`)는 `B.phase !== 'ally'`라 계속 기다리기만 해 전투가 `phase='enemy'`로 영구 정지했다.
- **수정 1** — `wait()`의 보류 조건에 `&& !skipMode` 를 넣어 관전 종료 뒤에는 쌓지 않는다.
- **수정 2** — `drainHoldQ(restartAuto)` 함수를 두고 `resolveSpectateNow()`·`setSpecPaused(false)`가 같이 쓴다. `holdQ`를 **버리지 않고** 예약 순서대로 풀어 사슬을 잇고, 풀다가 다시 멈추면 남은 콜백을 `holdQ` 맨 앞으로 되돌리고, 끝에서 `autoTimer`가 비어 있으면 아군 자동 루프를 **한 번만** 다시 건다(중복 루프 없음).

### ② 헤드리스 [자동결산] 진행 배너 (`js/app.js`·`index.html`·`css/game.css`)
- `#settle-bar`(지도 하단, `[다음 달]` 위) — `⚔️ 자동 결산 중... 잠시 뒤 결과가 뜨입니다`. 표시 판정은 `SK.settleBusy()` 하나: `battle`가 살아 있고 **끝나지 않았고**, `#screen-map.active`이며 `#screen-battle.active` 가 아닐 때(=화면 없는 결산). `SK.settleBar(true/false)`를 `js/battle.js`가 부르고, 350ms 감시로 끝나면 스스로 내려간다(결과 창이 뜨면 `b.over` 로 즉시 사라진다).
- 결산 중 지도 위 버튼은 `#btn-next-month.settling`(흐림)으로 보이고, 클릭하면 보류 대신 즉시 토스트 `⚔️ 자동 결산 중입니다 — 잠시만 기다려 주세요`(capture 단계 가로채기). 확대·축소·전체보기·수도·범례·취소 버튼은 결산 중에도 그대로 동작한다.

### ③ 군단 위임(`corpsId`/`spectate`/`skip`) 시 수동 선택·배치 창 차단 (`js/battle.js`·`js/app.js`)
- `delegatedDefenseContext(inv)` = `B.corpsId || B.spectate || B.skip || headlessMode || SK.corpsOfCity(inv.target)`.
- `invasionInterceptDefeat` — 위 맥락이면 `[수성전으로]`가 `SK.openDefenseDeploy` 대신 **`SK.startDefense(inv, null, {skip, spectate})`** 로 바로 잇는다(자동결산이었으면 자동결산으로, 관전이었으면 관전으로).
- `openDefenseDeploy` — 어떤 경로로 불려도 `SK.corpsOfCity(inv.target)`면 배치 창 없이 자동 수성(`{skip:true}`)으로 넘긴다(안전망).
- `interceptVictory`의 성하 야전(`field`) 분기에도 `B.corpsId || B.spectate || B.skip`이면 **[이번 달 물러난다(회군)] 선택 없이 "성으로 공격한다" 한 버튼**만 남긴다(맞공격 `headOn` 분기는 원래 단일 진행).
- **`SK.loseCity`** — 성을 잃으면 모든 군단의 `cityIds`에서 **그 자리에서** 뺀다(다음 달 `runCorpsTurn` 정리까지 남아 지도 표시·잠금·내정 판정이 꼬이던 문제).

### 검수
- `python3 tools/v614e_verify.py 1 2 3 3b 5 6 4` — **99항목 OK**. ① 적군 턴 멈춤→관전종료 3회 + 아군 턴 2회 모두 결과 창·지도 복귀·다음 달 진행 ② 결산 중 배너·`settling` 잠금·토스트, 결산 뒤 해제 및 다음 달 정상 ③ 요격 패배(자동결산·관전 각 1회) 뒤 "누가 어디서 지킬까" 창 없이 수성전이 자동으로 이어져 결과까지 ④ 함락 시 `corps.cityIds` 즉시 제거 ⑤ 멈춤→재개 정상 ⑥ 수동 전투·자동결산 2연속 회귀.
- `python3 tools/v614b_regress.py` 17항목 OK · `python3 tools/v614d_browser.py` 57항목 OK(구번호 `?v=158`을 기대하는 캐시버스터 4건만 FAIL). 390×844 `window.__errs` 0·가로 넘침 0. 스크린샷 `preview/v614e_fix/`.

## 6. 작업 마칠 때 체크리스트

- 390×844 headless로 **새 게임 → 내정 → 다음 달 → 출진 → 전투 승리**를 끝까지 돌린다.
- `window.__errs.length === 0`, 가로 스크롤 없음, 옛 세이브로 불러오기 1회.
- 바꾼 화면은 실제 플레이어 눈높이에서(버튼 잘림·글자 겹침·터치 크기) 확인한다.
- 커밋 메시지는 `v6.x — 핵심 한 줄 (?v=NNN)` 형식(한국어).
- 배포 후 라이브 URL(`?v=새 번호`)에서 한 번 더 열어 확인한다.
