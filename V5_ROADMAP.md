# 《꼬마영웅 대난투》 v5.0 진행표 — 완료 / 남은 일

기준: 2026-12-18 v7.37 · 배포 `https://hojin8811-dev.github.io/samgukji-jojo1/?v=307`

## ✅ v7.37 — 🎨 전장 지도 퀄리티 — 격자선 완화 · 판석·풀 질감 · 입체 그림자 · 성내 민가 마을 · 외곽 비네팅 (2026-12-18 · `?v=307`)

- ① 격자선 완화 — `drawGrid` 평소 0.075×zf(⤢ 0.34배 ≈ 0.025) · `vdPaving` 칸 경계 줄눈 0.5 → 0.10 · 이동/사거리/선택 하이라이트 유지
- ② 바닥 질감 — `vdPaving` 재작성(체커보드 제거, 해시 고정 판석·이음·흠집·자갈·이끼) · `ctGrassBase`/`vdGrassLush` 칸별 옅은 명암+마른 풀·흙 자국 · `ctMacroTint` · `ctYard` 사각 테두리 제거
- ③ AO — 성벽·성문·관아 접지 띠+20px 0.36 그림자 · 성문 밑 그늘 · 망루/본성/마을/군량고·무기고·기름통·함정 `drawSoftShadow` · 유닛 발밑 AO 한 겹
- ④ 성내 민가 40채 → `ctHBlocks`/`ctVillageBlock`: 관아 대청(2줄) + 익랑 + 민가 3채(지붕색·문·굴뚝 변주) + 빈 마당/텃밭/우물 + 뒷골목
- ⑤ 전장 외곽 `drawVignette` — 옻칠 목판·금테 톤
- ⑥ 검수 390×844(공성 커스텀·공성 배경그림·야전 길목) · 콘솔 0 · pageerror 0 · 4xx/5xx 0 (`work/v737/`)

## ✅ v7.36 — 🛒 상점 공개(정식 결제 연동 중 안내) · 가독성 · 전장 ⤢ 여백 · ×배속 배지 (2026-12-18 · `?v=306`)

- ① [P0] `DLC_PUBLIC = true` — 일반 유저에게 지도 ✨ 특전 pill · ☰ 상점 메뉴 · 상품 3탭 노출. 구매 버튼 → `Billing.purchase()` `unavailable` → “스토어 앱 정식 결제 연동 중입니다 (출시 후 결제 가능)” 창을 상점 위에 · 해금·지급 0. 테스트 해금 스위치·세이브 슬롯 테스트 해금은 관리자 모드 전용
- ② [P1-1] 지도 거점 이름 9.7px → **11px** 이상 · 전장 `.uc-stats` 9px → **11px**
- ③ [P1-2] 전장 ⤢ 전체 보기 — 245×245 → **382×382**, 위아래 여백 178/207 → **124/124**
- ④ [P1-3] ×배속 배지 `패스` → **`×3·×4 패스`**
- ⑤ 검수 390×844 · 콘솔 0 · 4xx/5xx 0 (`work/v736/`)

## ✅ v7.35 — 🏹 망루 사거리 5 · 성문 HP 10% 상향 · 수성전 자동 결산 멈춤 · 군주 경험치 (2026-12-18 · `?v=305`)

- ① 망루 사거리 `4 → 5칸` (`TOWER.RNG`, 공성 적 망루·수성전 직접 세운 망루 공통) · 문구 `사거리 5칸`
- ② 성문 HP = v7.34 값 × 1.1 (`×2×0.7×1.1`=×1.54 · 최소 588→**647**) — 강릉 수상 공성 실측 `1,005/704/704/724/588/588` → **`1,106/774/774/796/647/647`**
- ③ P1 수성전 [자동 결산] 멈춤 — `autoStep` 이 `uid: null` 일반 부대를 첫 수비병으로 잘못 찾던 것 → 부대 고유 `id` 로 · [이어하기] 뒤 턴 자동 진행
- ④ 군주 경험치 — `LORD_EXP_CUT` 0.65→**0.85** · 참전 경험치 컷 없이 **1.0** · 부하 5명 분배 30% 유지
- ⑤ 검수 390×844 손클릭 · 콘솔 0 · 404 0 · 가로 넘침 0 (`work/v735/` · `preview/v735/`)

## ✅ v7.34 — 🏰 성문 HP 30% 하향 (2026-12-17 · `?v=304`)

- ① 성문 HP = v7.33 값 × 0.7 (`gateHpBase = clamp(round(병력×0.10)+420, 560, 1800) × 2 × 0.7`, 최소 840 → **588**) — 소도시·중도시·대도시·관문·요새 공통 · 열전은 성문 타일 없음
- ② 강릉 실측: 수비병 1,727 `1,186/840/854/840` → **`830/588/598/588`** · 수비병 2,978 `1,436/1,005/1,034/840` → **`1,005/704/724/588`**
- ③ 검수 390×844 손클릭(성문 감소·파괴·다음 문 전환) · 콘솔 0 · 404 0 · 가로 넘침 0 (`work/v734/` · `preview/v734/`)

## ✅ v7.33 — 🛠 기본 참모 덕순 · 여군사 12인 유료 · 메뉴 · 망루 직접 건설 · 열전 스포일러 (2026-12-17 · `?v=303`)

- ① 기본 무료 참모 = 아줌마 군사 **덕순**(안살림 · 세금·군량·징병 +4% · 3동작 + 256 얼굴 · 안내 캐릭터도 덕순)
- ② 여군사 12인 전원 유료 — 1인 단품 **2,200원** · 『여군사 패스』 **4,900원** · 옛 세이브 하연→덕순 이관
- ③ `☰` 메뉴: 처음부터 시작 1번 · 세이브 슬롯 2번 · 설정/3막 캠페인 중복 줄 제거
- ④ 기본 망루 0대 → **성 안 유효 칸에 개당 금 1,000원 직접 건설**(소도시·관문 2 / 중도시 3 / 대도시 4 · `s.cities[id].towers` · 수성전마다 그 자리) · AI 성 0~2대
- ⑤ **성문 HP 2배**(강릉 실측 1,436/1,005/1,034/840)
- ⑥ 시나리오 ← 뒤로가기 = 표지 · ⑦ 카드 문구 '유비전 1~50화 (완결)'·'공손강전 1~50화 (완결)'
- ⑧ 열전 4종 미클리어 화 `🔒 제N화 · 이전 화 클리어 후 공개` · 미도달 막·핀 `🔒 제N막 · 미개방`(관리자도 미클리어면 가림, [🔓 DEV 전체 열기]로 전체 열람)
- ⑨ 진흥왕 초상 흰 공백 제거(다른 한국 군주 이상 없음)
- 검수 390×844 손클릭 · 콘솔 0 · 404 0 · 가로 넘침 0 (`work/v733/` · `preview/v733/`)

## ✅ v7.32 — 🎨 여군사 화풍 통일 · 오프닝 자리 이동 · 잔다르크 초상 복구 (2026-12-17 · `?v=302`)

- ① 서령·청란·단비를 하연·설화와 같은 화풍(3.5등신·얇은 선화·자수)으로 — 3동작 9장 + 256 얼굴 3장, 외곽 flood-fill + 알파 매팅(내부 흰 구멍 0 · 흰 테 0)
- ② 오프닝 4컷: 표지 자동 재생 제거 → 1막 · 천하제일 대난투를 처음 시작할 때 뜨고, 닫으면 곧바로 군주 선택(한 번 보면 다시 안 뜸)
- ③ 잔다르크 초상(dlc_03) 흰 깃발 복구 + 캔버스 여백(상점 카드 프레임 안)
- 검수 390×844 손클릭 · 콘솔 0 · 404 0 · 가로 넘침 0 (`work/v732/` · `preview/v732/`)

## ✅ v7.31 — 📊 후반 도달 밸런스 패스 6건 (2026-12-17 · `?v=301`)

- ① 병력 유지비 1,000명당 13→60(병 100당 6.0) + 징병 금(150 + 1명당 0.35) + 매달 자동 징집·병영 1명당 0.20금
- ② 성 등급별 AI·재야 수비 상한(소 8,000 · 중 12,000 · 대 16,000 · 관문 8,000 · 요새 10,000) + 세이브당 1회 이관, 플레이어 성·한국 보스는 그대로
- ③ 출진 기본 편성 4부대→6부대(최대 7) ④ 10월 대수확 0.33→0.198(−40%) ⑤ 봉급 레벨 연동 +3%→+8%/Lv ⑥ 군주 경험치 65% + 같은 성 부하 30% 공유
- ⑦ 총도독 새 창설은 내 성 4곳부터(기존 군단 유지) + 출진 전력비 0.8배 하한·수비 우선 판단
- ⑧ 곁들여: AI 성 군량 유지비 절반(30/1000), 위임·태수 자동 내정의 군량 6개월 안전장치
- 검수 390×844 손클릭 · 콘솔 0 · 404 0 · 가로 넘침 0 (`work/v731/` · `preview/v731/`)

## ✅ v7.30 — ⚔️ P0 · 실플레이 수정 10건 + 열전 특전 재지급 차단 (2026-12-17 · `?v=300`)

- P0 ① 시작 도시 보정 성 7·8번 시설이 새로고침 때 사라짐(로드 순서·ensureSlots 보존) ② 미정찰 성 위험도 역전(등급 평균 → 실제 수비 규모, 숫자 비노출) ③ 세이브 슬롯 2~5 출시 전 `🔒 출시 후 열림`
- 지시 ① 3막 유비전 = 🚧·🔒 잠금 카드 ② 여군사 6/7 탐색에서 잠긴 [인사·탐색] 막힘 해소(안내가 가리키는 메뉴는 해금) ③ 풍수사 AI 실제 회복(70% 이하 우선) ④ 승리 카드·지도 복귀 BGM 이어재생 ⑤ 상단 🔊 제거 → ⚙ 한 줄
- 결함 ① [정찰 먼저] 후 편성 창 재개방 ② 열전 2막 3화 18→24턴 ③ '패스' 배지 겹침 ④ 수성전 배치 저장·복원 ⑤ 1화 작전명 '갈대밭 선제 화공' ⑥ 전장 탭 히트박스 9px 여유
- 열전 특전(금·군량 +3,000) 판당 1회 — `s.perkGranted` 선저장 + 대장(ledger) 병행, 옛 `s.storyGift` 이관

## ✅ v7.29 — ⚔️ QA 일괄 수정 P1·P2·P3 + 추가 QA (2026-12-17 · `?v=299`)

- P1 ① 요격 전멸 후 수성전 자동패망(`delegatedDefenseContext` — 요격 [자동 결산]·관전을 위임으로 오인하던 것) ② 패배 결산 `생포`→`퇴각`(`voidCapturesOnDefeat`) ③ 천하소식 월 표기·같은 달 같은 성 '막아냄→함락' 모순 제거
- P2 ① 쌀 팔기 수수료 13% 스프레드+UI 표기 ② 발석차 성문 배율 1.8→1.45 ③ 치료비 0.45→0.70금/명
- P3 ① 목표 카드 3개 빈칸→마지막 카드 전폭 ② 최소 편성 2,000→1,000명(+기본 편성 남김 보장)
- 추가 — [정찰 먼저] 후 편성 창 자동 재개방 · 개전 대사 카드 상단·토스트 지연 · 월정산 4칸 요약+병력 2줄+세부 접기 · 헤더 군량=실제 창고 증감 · 미정찰 카드 위험도 한 줄 · 첫 5분 가이드 모달 중 숨김 · 요격→공성 이어달리기 재검증

## ✅ v7.28 — 🏯 시작 도시 중도시 하한 보정 (2026-12-17 · `?v=298`)

- 호진 확정 **1안** — 소도시·관문·요새로 시작하는 세력의 **수도만** 새 판에서 중도시로 하한 보정(대도시·중도시 시작 세력은 그대로)
- 중도시 규격 — 시설 8칸(기본 6종) · 성벽 2중(28×28) · 세수 ×1.22 · 인구 상한 42만 · Lv.2 · 인구 하한 15만 · 농업 29·상업 26 (병력은 도시 기본값 그대로 → 징병 상한만 열린다)
- 저장은 기존 성 증축 방식을 그대로 — `s.cityUpgrade[id]='mid'` + `s.cityFloor{ver:728, ids, orig}` 표식, 불러올 때 재적용 · 표식 없는 옛 세이브는 원래 등급으로 복구
- 실측(유비·영안): 중도시 · 2중 · 6/8칸 · 인구 150,000 · 최대 병력 16,920→22,440 · 월 금 +247→+323 / 유언(성도)·원소(남피) 등급 그대로, 옛 세이브 무변경, 390×844 손클릭 콘솔 0 · 404 0 · 가로 넘침 0

## ✅ v7.23 — 🛠 마감 버그 6건 (2026-12-16 · `?v=293`)

- ⏩ 자동결산 멈춤(헤드리스 대기 MessageChannel 제로 딜레이 + 돌진·탄착·망루 화살 연출 생략) · [✋ 자동 중지] 버튼(`SK.stopAutoSettle` · 적군 차례면 적군 행동만 마치고 다음 아군 턴부터 수동)
- ⭐ 출진 목표 추천 비율 = `enemyFieldForecast(id).total` ÷ 기본 출진 병력(`deployDefaultTotal`) — 편성 창 전력 비교와 같은 수·같은 방향
- 열전 아군 AI 두목 우선(타격 +34 · 이동 가산 · 팀 점사 −14) · 3막 유비전 관리자 전용 잠금 유지 + HANDOFF §6-62 문구 정정
- 외교 친화도 한 세력·한 달 1회(`s.affGainTurn`) · 승리 컷신·승리 결산 창에 승리 사유 표시

## ✅ v7.22 — 🚀 첫 5분: 단계별 메뉴 해금 + 1분 가이드 (2026-12-16 · `?v=292`)

- 새 파일 `js/onboard_v722.js` — 새 게임에서만 성 화면 인사·탐색(2턴)·외교·계략(3턴/첫 전투)·기술 연구(4턴)를 흐리게 잠그고 단추 아래 줄을 `🔒 N턴` 으로, 누르면 창 없이 한 줄 안내
- 1분 가이드 — 지금 누를 곳 1곳만 금빛 링 + 한 줄 + [건너뛰기] (내 성 → 시설 관리 → 공터 건물 → 군사·출진 → [출진!] → 다음 달 → 즉시 개전), 단계는 세이브 상태로만 판정
- 첫 5분 정보 압축 — 지도 알약(연무장·총도독)·여군사 상품 줄 숨김, 여군사 전신 카드·초보 배너는 가이드가 도는 동안 접힘
- 첫 전투 1줄 팁(병과 상성 ▲)·4개월째 자동 종료·기존 세이브/`?admin=1` 무잠금

## ✅ v7.08 — 🏆 열전 4개 막 '50화 완주 → 본판 3인 S급 특전' 통일 (2026-12-14 · `?v=277`)

- 2막 엄백호전 특전 기준 제1부(10화) → **50화 완주**로 상향, 3막(유장·장임·엄안)·4막(동탁·이유·화웅)·5막(공손강·공손도·전예)에 같은 특전 추가 — 새 모듈 `js/story_perk_v708.js`
- 시나리오 2·3·4·5막 카드 `🏆 50화 완주 → S급 특전` / `🏆 S급 특전 해금` 리본 + 세 사람 툴팁, 각 열전 50화 완결 창에 특전 안내 한 줄
- 특전 깃발(`story-perk-v1`)로 열전 새 캠페인 뒤에도 유지, 관리자 검수 시드를 2·4·5막으로 확대(adminOn 밖 무영향)

## ✅ v7.02 — 🐯 열전 《엄백호전》 21~50화 대서사 완결 (2026-12-14 · `?v=269`)

- 제8막 중원 진공과 동탁군(21~34) · 제9막 하북의 눈보라와 공손강(35~42) · 제10막 천하 패권 최종 결전(43~50) — **30화·무대 30종·보물 30종·두목 30인**
- 47화 도원의 합류(관우·장비·조운) · 50화 대단원 엔딩(3막 유장전 · 4막 동탁전 · 5막 공손강전 예고)
- 열전 레벨 상한 12 → 30 · 난이도 배율 잡졸 ×1.30 → ×2.41 / 두목 ×1.10 → ×1.68 · 공개는 그대로 1~10화(관리자 1~50화)
- 상세: HANDOFF §6-102 · 검수 `work/yan_p3/` · `preview/v702/`

## ✅ v6.96 — 🖼 장수 초상화 단일화 배치 1 — 100장 (2026-12-13 · `?v=262`)

- 옛 R화풍 잔여 **141명**을 코드·git으로 전수 산출하고, 배치 1로 **100명**(S 56 · 한국 A 27 · 주요 중원 A 17)을 v6.90 어제 화풍으로 다시 그림 — 개별 표정·포즈·소품(포즈 중복 0)
- 256×256 투명 WebP · 100장 전수 검사(흰 테두리 0·가장자리 반투명 잔여 0) · 5×5 QC 그리드 7장 + v6.90 비교 시트
- 상세: `downloads/portrait_unify/{unify_roster,batch1_roster}.json` · `batch1/` · HANDOFF §6-96
- **남은 41명**(중원 A 잔여 19 · B 18 · C 4)은 **배치 2** — 사용자 확인 뒤 진행

## ✅ v6.75 — 🛠 중후반·AI QA 5건 + 실플레이 QA 7건 일괄 수정 (2026-12-10 · `?v=238`)

- [자동] 중 [턴 종료] 차단(`endTurn({fromAuto})`·단추 `.off`) · 아군 칸 통과(`reachSet`·`findPath`·`walkField` 적만 벽 + `push-through`) — 외길·성문·수성전·요격전 정체 해소
- [자동 결산] `N / M턴 진행 중… · 아군 X / 적 Y` 진행률 + **88.7초 → 5.7초**(무대 미그리기·걷기 즉시·소리 끔)
- 민심 위험 경고(성 화면 띠·월정산 맨 위) · 외교·계략 `대기 장수 1명 · 3칸 이내` 표기
- 개전 대사 [건너뛰기]/[⏩ 자동 결산] 단추 고정(하단 명령줄 안 덮음) · 전장 변수 토스트는 대사 뒤로
- 요격전·공성전 이어하기 marchId 보존(요격 스킵·1턴 리셋 차단) · 이어하기 사기 복원 · 총도독 후보 군주 제외 · 연무장 진입 본 세이브 보존 · 가로 844×390 안내 정리
- 검수: 실사용자 클릭 390×844 32/32 · 라이브 9/9 · 콘솔 0 · 세이브 구조 그대로(`version: 5`)

## ✅ v6.74 — 🛠 실플레이 QA 8건 일괄 수정 (2026-12-10 · `?v=237`)

- 전투 AI: 문 앞 함정 치우기·대기열 분산·군주 단독 돌입 억제 (`js/battle.js`)
- 전투 이탈/새로고침 복구를 스냅샷 한 갈래로 통일(요격전·성하 야전·공성전 → 그 전투로 재개, 이어하기 뒤 스냅샷 재저장, 병력 회수 시 행군 정리)
- 징병 미리보기=실행(`recruitPlanOf`) · 월 군량 '정산 후 병력' 한 값(`cityUpkeepSettled`) · 성벽 상한 80 성의 목표 분기 · 출진 카드 'N개월 행군' · 시설 카드 효과 % 유지 · 창 열린 동안 토스트 위로 · [자동 결산] 진행 오버레이
- 검수 `tools/_v674_*.py` 55항목(390×844·390×680) 0 FAIL, 세이브 구조 그대로(`version: 5`)

## ✅ v6.73 — 🛠 전수 QA 항목 일괄 수정 (2026-12-10 · `?v=236`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 징병 상한 | 조언·도움말·증축 창을 실제 상한 `fillCap`(인구 17%의 88%)으로 통일, `troopPct`·`troopRoom` 판정도 같은 값 | `js/app.js` `citySituation`·`buildAdvice`·HELP_TIPS |
| 징병 권유 | 조언의 `1,200` → `ECON.recruitBase`(1,000) — 징병 실행과 같은 상수 | `js/app.js` `ECON`·`buildAdvice` |
| 여군사 | 하연 `군량 수확 +5%`를 10월 대수확(`harvestOf`)에도 반영 | `js/app.js` `harvestOf` |
| 장수 상세 | '다음 승급' 직함을 `SK.classTitle(cls, nextPromo(lv))`로(고정 인덱스 4 제거) | `js/app.js` `showHeroInfo` |
| 장수 카드 | [ⓘ] 단추 — 행동 완료 장수도 특기·보물·인연 열람 | `js/app.js` `renderCityGens`·`onGenChipInfo` · `css/game.css` |
| 전투 | [필살기] `aria-disabled` 제거 + `부대를 먼저 선택하세요` 안내 | `js/battle.js` `paintUltButton`·`openUltMenu` |
| 문구 | 1막 카드 `24개 세력(중원 23 + 한국 보스)` · 가이드 유지비 13 · 연병장·관아(+7.2%) · 훈련도 예시 1,000명 80→66 · 시설 경험 안내 | `js/app.js` |

## ✅ v6.72a — 📝 엄백호전 유저·관리자 문구 분리(연표 칩까지) · 🎨 글씨 대비 전수 보정 (2026-12-10 · `?v=235`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 문구 분리 | 머리말·배지·화 목록·예고 카드·줄거리 5~9막·1부 완결 팝업·토스트를 `adminOn()`으로 분기 (총 50화·남은 30관문·제11~50화 계획은 관리자만) | `js/story_yan.js` `render`·`renderChapters`·`renderRoad`·`showFinale` |
| 공개 범위 표기 | 일반 유저 목록은 열린 화(1~10)만, 다음 이야기는 '준비 중' 카드 하나. 2막 카드 `11화(제2부)부터` → `11화부터` | `js/story_yan.js`·`js/app.js` `storyCard` |
| 영구 규칙 | 유저용/관리자용 문구 분리 원칙·글씨 대비 4.5:1 원칙을 §5에 기록 | `HANDOFF.md` §5-6·§5-7 |
| 대비 보정 | 옅은 갈색 보조 글씨 일괄 상향(`#8a7448`→`#6a5230` 196곳 등) + 색 칩·다크 칩·비활성 버튼·탭 배지·도감·저장 슬롯·전투 카드 개별 보정 | `css/game.css` 맨끝 v6.72 블록 |
| 검수 | 390×844 대비 스캐너: 표지·시나리오·세력·지도·성 3탭·월정산·열전 2종·전투·48개 모달 → 3.0 미만 0건 · 콘솔 0 · 넘침 0 | 작업 환경 `tools/_v672_scan.py` |

## ✅ v6.71 — 🎓 입문 튜토리얼 완료 판정(먼저 해 둔 내정 명령 인정) (2026-12-10 · `?v=232`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 완료 판정 | 단계와 분리 — 실제로 한 명령을 `s.tutActs`(키별 실행 달)에 남기고, 3·4단계는 그 기록만 본다 | `js/tutorial.js` `noteAction`·`syncDone` |
| 자동 통과 | 2단계에서 위로·징병·훈련 3종을 다 해 두면 3단계를 건너뛰고 4단계로 | `js/tutorial.js` `tick` |
| 알림 통로 | `tutNote()` 단일화 + 자동 내정·군사 위임·관리자 자동의 징병·훈련도 통지 | `js/app.js` `tutNote`·`domMark`·`runDelegation`·`autoCity`·`devObsDelegate` |
| 안내 중복 | 같은 달 같은 명령 재통지 시 저장·다시그리기 생략 | `js/strat_tour_v653.js` `noteAction` |
| 검수 | 입문 1→6단계 42/42 PASS · 제보 재현 8/8 PASS · 콘솔 0 · 4xx 0 | 작업 환경 `qa_tut_full.py`·`qa_early_guide.py` |

## ✅ v6.70 — ⚡ 전투 배속 ×1↔×2 순환 · ⚔️ 일반 공격 격돌 무대 제거 (2026-12-10 · `?v=231`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 배속 순환 | 패스 미보유(상한 ×2)가 ×2에서 누르면 ×1로 복귀 — `next = autoSpeed >= speedCapNow() ? 1 : autoSpeed + 1` | `js/battle.js` `toggleSpeed()` |
| 격돌 무대 | 기본 끔 — 일반 공격·병과 책략 모두 전장 바로 타격. `clashAllowed`는 `clashPref === true`일 때만 | `js/battle.js` `clashAllowed()`·`clashPref` |
| [1:1] 칩 | 3단(자동/항상/끔) → 2단(끔 ↔ 켬) · 켜면 예전 무대, localStorage `sk_clash_stage` '1'/'0' | `js/battle.js` `clashPaintToggle()` |
| 검수 | 배속 토스트 3회·모달 0 · 평타 ×2/×1 무대 0 · 실제 탭 공격 · 턴 종료 적군→아군 · 일기토 정상 · 콘솔 0 · 4xx 0 | `qa_sg669.py`(작업 환경) |

## ✅ v6.69 — 🛠 출진 편성 '명장 출진' 줄 레이아웃 · 🌙 월정산 소식 가독성 (2026-12-10 · `?v=230`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 명장 출진 줄 | 초상 왼쪽 + 오른쪽 2단 그리드(이름·직함·배지·체크 / 무·지·통·병력 스텝퍼). 이름 칸 19px → 147px, 줄 높이 118~145 → 85px | `css/game.css` v6.69 블록 (`#modal-root .deploy-list .hero-pick`) |
| 월정산 소식 | `.mr-ai-row` `#4a3a1a` → `#ddcba6`, 제목·아이콘 금빛 | `css/game.css` v6.69 블록 |
| 건물 현황 카드 | `<p>` 공통 색에 먹힌 제목 복구 + 종이 카드로 통일 | `css/game.css` v6.69 블록 |
| 검수 | 390×844·390×680·360×800 넘침 0 · 콘솔 0 · 4xx 0 · 실픽셀 대비 3:1 미만 0 | `tools/_qa_v669.py` · `tools/_mr_contrast.py` · `tools/_hp_step.py` |

## ✅ v6.68 — 📝 유저 화면 내부 계획 문구 정리(관리자 분기) · 1막 개전 창 문구·군주 수 (2026-12-10 · `?v=229`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 3막 카드 | 일반 `스토리 모드 · 제1~3부 1~15화` / `클리어 0/15 · 16화부터 준비 중`, 관리자만 `총 60화 → 유장전`·`5화씩 순차 업데이트` | `js/app.js` `storyYubiCard` |
| 유비전 대기실 | 머리말·배지·화 목록·줄거리 머리말을 일반/관리자 분기 | `index.html` `#screen-yubi` · `js/story_yubi.js` `render` |
| 예고·엔딩 | 다음 이야기 카드·줄거리 탭 4부 이후·묶음 완결 엔딩의 화수/다음 열전 문구를 관리자 전용으로 | `js/story_yubi.js` `renderChapters`·`renderRoad`·`showFinale` |
| 1막 개전 창 | `도망치기 없기` → `정면 승부`, `가즈아 — 시작!` → `난투 시작!`, `28명` 하드코딩 제거(24/28 모순 해소) | `js/app.js` · `data/historical_scenarios.json` · `data/scenarios.json` |

## ✅ v6.67 — 🌾 경제 밸런스 · 📣 과금 유도 동선 · ⚡ 『자동 내정·고속 패스』 통합 (2026-12-08 · `?v=228`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 금↓ | 세수 `c.gold/24 + 민심×0.95`, 시장 −12%, 공방 36+36Lv | `js/app.js` `cityTaxOf`·`ECON`·`slotMonthlyYield` |
| 쌀↑ | 유지 19→13 · 농원 30→60 · 대수확 0.33 · 시작 18개월 · 징병 군량 75 | `js/app.js` `ECON`·`CMDS.recruit` |
| 병력↓ | 징병 1,000(+280) · 병영 110+80Lv · 자동 징집 130 · 충원 상한 `fillCap`(17%의 88%) | `js/app.js` `fillCap`·`advanceMonth` |
| 월정산 | 상단 금 순수지 = 실제 금고(보고 창 생성 시점 계산) + '정산 중 지출·거래' 줄 | `js/app.js` `advanceMonth`·`showReport` |
| 열전 배지 | 공개 범위(`released`) 기준 '제1부 0/10' (유비전 포함) | `js/story_yan.js`·`js/story_yubi.js` |
| 입문 배너 | `--tut-h` 여백 + [접기] 토글(390×844 슬롯 가림 0) | `js/tutorial.js`·`css/game.css` |
| 패스 통합 | 『자동 내정·고속 패스』(pass_auto_city, 3,900원) + 배속 ×3·×4 잠금(×1·×2 무료) | `js/dlc.js`·`js/battle.js` |
| 과금 동선 | 광고 제거 1줄 · 자동 내정 배지 · 보스 창 슬롯/한국 카드 · 월정산 저장 줄 | `js/upsell_v667.js` |
| 기술 체크 | 광고 중복 가드·20초 타임아웃·TWA 감지 / TWA 결제 `show()` 실진행·복원 대기 | `js/ads_v655.js`·`js/dlc.js` |

## ✅ v6.66 — 🎓 본편 여군사·초보 안내 내정 풀사이클 5단계 (2026-12-07 · `?v=227`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 5단계 | 기본 건물(공터 0·6종 완료 자동) → 전체 배속(빈 시설 0·대기 0) → 위로·징병·훈련 ✓✓✓ → 탐색 ✓ → [다음 달] 주점 등용 결과 → 마무리 문구 후 종료 | `js/strat_tour_v653.js` `STEPS`·`status`·`paint` |
| 초보 배너 | 단계·문구·판정을 `SK.stratTourStatus()` 한 곳에서 읽는다(옛 '인재 등용' 문구 제거), 보상은 1·3·5단계 자동 지급 | `js/novice_v639.js` |
| 결과 안내 | 실제 `runTavernDuty` 로그(성공·실패·반값 금액)를 카드 안에 인라인으로 | `SK.stratTour.noteTavern` ← `advanceMonth` |
| 훅 | `domMark`(위로·징병·훈련) · `openExplore`(탐색) · `runTavernDuty`(주점) → `SK.stratTour.noteAction/noteTavern` | `js/app.js` |
| 가드 | 입문·열전·원정·관리자 올자동 중 없음 · 모달 열림 시 카드 접힘 | `blockedMode`·`windowOpen` |

## ✅ v6.65 — 🎓 입문 튜토리얼 내정 풀사이클 + 짧은 전장 (2026-12-07 · `?v=226`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 입문 판 | 진류 소도시 6칸 전부 공터 · 금 3,000 · 군량 5,000 · 장수 12명 · 주점 재야 허저 등 3명, 조조군 단일 세력 | `js/tutorial.js` `buildState` |
| 미션 6단계 | 기본 6종 건설(x/6) → 전체 배속(6/6) → 위로·징병·훈련(✓✓✓) → 탐색(✓) → 다음 달 주점 등용 결과 → 출진·전장 | `js/tutorial.js` `STEPS`·`tick`·`showTavernResult` |
| 결과 창 | 실제 `runTavernDuty` 로그(성공·실패·반값 금액) + 그 달 금·군량·병력 증감 | `SKTUT.noteTavern` ← `advanceMonth` |
| 전장 맛보기 | `step ≥ 6`에서 [출진] 가로채기 → `SK.openDeploy` → 허창 1,200·1중 성벽 → 승리 후 마무리 문구 → 퇴장 | `js/tutorial.js` `openSortie`·`onWin` · `js/app.js` `openSortiePrep` |
| 성 헤더 | 날짜 칩을 둘째 줄로, ≤480px 2단 배치(`display:contents`) — 자원 박스 겹침 0 | `index.html` · `css/game.css` |
| 공터 건설 | 기본 6종 `기본 추천` 배지·상단 정렬·건설 뒤 다음 공터 자동 열기 | `js/app.js` `openBuildList`·`openBuildConfirm` |

## ✅ v6.64 — 🎲 세력 위치 랜덤(가상 난전 모드) · 위치 다시 섞기 (2026-12-07 · `?v=225`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 토글 | 군주 선택 화면 난이도 줄 아래 **🎲 세력 위치 랜덤**(기본 OFF) + `가상 난전 모드` | `index.html` `#fx-roll` · `css/game.css` `.fx-roll*` · `js/app.js` `openFactionPicker` |
| 셔플 규칙 | 기본판 = 중원 세력끼리만 / 한국 패키지 = 한반도 5왕조끼리만 · **수도만 1:1 교체**(거점 수 유지) · 한국 세력은 기본판에서 고정 | `js/faction_shuffle_v664.js`(신규) `activeFids`·`permute`·`remap` |
| 미리보기 | 카드 `수도`(🎲) · 미니맵 · 이웃 세력 · `원래 수도 → 이번 판` 칩 | `js/app.js` `openFactionPreview` · `js/faction_shuffle_v664.js` `viewOf` |
| 리롤 | 무료 2회 → 3회차부터 **보상형 광고**(5초 시청) · 패스·관리자는 **무제한** | `js/ads_v655.js` `SK.Ads.showRewarded` · `js/faction_shuffle_v664.js` `adFree` |
| 새 판 | `applyScenario` 직후 옛 수도 `neutral` → 새 수도 `owner`/`capital`/`cities` · `st.shuffled` 기록 | `js/app.js` `newState` |

검수: 390×844·390×680·360×800 Chromium — 토글 OFF/ON · 무료 2회→광고 · 광고 닫기/시청 · 패스 무제한 · 새 게임 시작 성 일치 · 190/200/208/220/한국 거점 수·소유·수도 불일치 0 · 저장/불러오기 유지 · 콘솔 0 · 페이지 에러 0 · HTTP 4xx 0 · 가로 넘침 0. 상세 `HANDOFF.md` §6-69.

## ✅ v6.58 — 🌸 여군사 전신 넘기기 · 전투 스탯 5종 · 초보 3단계 개편 · 🐯 엄백호전 S급 특전 (2026-12-06 · `?v=218`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 여군사 창 | 3열 얼굴 격자 → **한 명씩 전신 슬라이드**(‹ › · 스와이프 · 12점 점프 · 임명/해제 버튼이 현재 인물에) | `js/strategists_v653.js` · `css/game.css` |
| 초보 3단계 | 시장·농원 건설/증축 → **개간·상업·백성 위로·훈련 1회**(`s.domDone`, 기준 `b.d0`) · 안내 링은 [군사 조언·내정 실행] | `js/strat_tour_v653.js` · `js/novice_v639.js` · `js/app.js` |
| 전투 스탯 5종 | 장수 상세 [능력치] 에 **공격·방어·정신·치명%·회피%** — `makeAlly`·`magicDef`·`critChanceOf`·`evadeRateOf` 와 같은 식 | `js/battle.js` `SK.combatStatsOf` · `js/app.js` `.lg-cbt` |
| 엄백호전 특전 | 1부(1~10화) 완주 → 본판 **엄백호·엄여·우번 S급**(tier 잠금 + S급 최소 능력치) · 지도 진입 안내 창 · 2막 카드 리본 | `js/yan_perk_v658.js`(신규) · `js/story_yan.js` |

검수: 390×844·390×680 Chromium 콘솔 0 · 페이지 에러 0 · HTTP 4xx 0 · 가로 넘침 0 · QuickJS 8/8. 상세 `HANDOFF.md` §6-63.

## ✅ v6.41 — 🏯 옻칠 목판(탈-웹게임) UI 전면 개편 · 장수 상세 3탭 (2026-11-30 · `?v=195`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 표지 | 금박 3단 타이틀 + `亂打` 인장 · 양각 베벨 [새로 시작]/[이어하기] · 6칸 아이콘 독 · 어두운 검은망고 배지 · 좌상단 버전·우상단 소리/설정 SVG | `index.html` · `css/game.css` `.tt-*` |
| 공통 창 | 옻칠 목판 + 4모서리 금테 꺾쇠 · 금빛 제목 · 원형 X · 양각 베벨 버튼. 테마 부품이 든 창만 어두운 본문 | `js/app.js` `SK.modal` · `css/game.css` |
| 장수 상세 | 초상+등급 인장 · Lv/이동/사거리/MP 뱃지 · 10칸 분절 금색 게이지 · [능력치/고유책략/필살기] 3탭 | `js/app.js` `showHeroInfo` · `.lg-*` |
| 아이콘 | OS 컬러 이모지 → `ic-lq-*` 단색 SVG 18종 | `index.html` |
| 터치감 | user-select none·touch-callout none·overscroll none(입력 예외) · 버튼 눌림 | `css/game.css` |

검수: `tools/v641_lacquer.py` **47품목 0 FAIL**(390×844 로컬 `?v=195` — 표지·장수 상세 3탭·월정산·상점·열전 브리핑·엄백호전 전장·손오공 상세·이어하기 표지·넘침 0·`__errs` 0·404 0) · 본편 `tools/v635_smoke.py` **12품목 0 FAIL** · 스샷 `preview/v641/`.

남은 것: 지도·성 크림 카드와 등용·탐색·도감·세이브 슬롯 창 본문은 이번 범위 밖(프레임만 옻칠) — 사용자 판단.

## ✅ v6.40 — 🐯 엄백호전 출진 상한 10팀 · 11~20화 6/8/10팀 차등 편성 · 밸런스 재조정 (2026-11-30 · `?v=194`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 출진 상한 | `MAX_DEPLOY = 10` — 어떤 화도 아군이 10팀을 넘지 않는다. `stage.maxDeploy`(6·8·10)가 그 화 상한, 없으면 10 | `js/story_yan.js` |
| 장수 선택 | 엄백호 필수 + 무대 기본 편성 → 나머지 동료 순서로 상한까지. 브리핑 `출진 N/N팀` · 참전/대기 칩(상한이 차면 순번 뒤가 대기, 토스트) | `js/story_yan.js` `partyOf`·`briefHtml`·`bindBench` · `css/game.css` |
| 차등 편성 | 11·14·18화 6팀 / 12·15·17·19화 8팀 / 13·16·20화 10팀 | `data/story_yan.json` |
| 밸런스 | 적 8/9/10/12부대 · 총 HP 1,810~3,800 · 보스 320~700 · 턴 20~30 (÷10 눈금 유지). 17화 산길 시작점 `[2,2]`→`[2,5]` | 같음 |

검수: `tools/v640_verify.py` **41품목 0 FAIL**(390×844 로컬 `?v=194` — 6/8/10팀 브리핑·칩 교체·전장 아군 6/10/10부대·넘침 0·`window.__errs` 0·일반 접속 11~20화 잠금) · 본편 `tools/v635_smoke.py` **12품목 0 FAIL** · 밸런스 `tools/v640_sim.py`(11·12·13·17·18·19·20화 3/3 승, 14·15·16화 2/3 승) · 스크린샷 `preview/v640/`.

## ✅ v6.39 — 🌱 초보 3단계 퀘스트 · 초반 3개월 군량 부족 탈영 유예 (2026-11-30 · `?v=193`)

본편 지도 상단 3단계 배너(등용 → 징병 → 점령, 단계마다 보상) + 턴 3까지 군량 부족 탈영 유예 · `js/novice_v639.js`.

## ✅ v6.35 — 🔥 지도 상단 긴급 목표 배너(보스 침공 · 남만 반란) (2026-11-30 · `?v=188`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 긴급 목표 배너 | 상단 경제 줄 아래 흐름 배치 — `🔥 긴급 목표: 북방 [보스세력] 격퇴 (N성) · 남만 반란 진압 (N성)`. 거점 수는 지도 소유권 실측이라 남만을 먼저 진압하면 자동 축소, 다 잡으면 사라짐. 한국 시작은 `중원 [보스세력] 격퇴` | `index.html` `#boss-quest-banner` · `css/game.css` · `js/app.js` `SK.bossQuestInfo`·`SK.paintBossQuestBanner` |
| 탭 이동 | 배너를 누르면 적 본거지로 카메라 이동 + 토스트, 양면전은 북방↔남만 번갈아 | `js/app.js` `bossQuestGo` · `SKMap.focusCity` |
| 하단 힌트 | 보스전·남만 반란 중 `mapHintText` 를 같은 목표 요약으로 | `js/app.js` `mapHintText` |
| 표시 갱신 | `SK.refreshHud()` + `js/map.js` `refresh()` 두 경로에서 다시 그림(점령·함락 즉시 반영) | `js/app.js`·`js/map.js` |

검수: `tools/v635_banner.py` **46항목 0 FAIL** + `tools/v635_smoke.py` **12항목 0 FAIL**(390×844 로컬 — 양면전 25/9성·자동 축소·한국 시작·천하통일 숨김·탭 이동·캔버스 미가림·결산 배너 미겹침·넘침 0·404 0) · 스크린샷 `preview/v635/`.

## ✅ v6.34 — 관리자 모드 설전(v6.9+v6.9b) 해금 (2026-11-30 · `?v=187`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 전장 설전 | 정론·궤변·숙고·간파·논파 + 대설파(지력 100+, 1회) · 지력 기세 100·5턴 · 승리 시 적 사기 −30·혼란 2턴·방어 −0.2·이긴 장수 지력 +1 | `js/battle.js` `DEBATE_MOVES`·`DEBATE_ULT`·`debateApply` |
| 탐색 인카운터 | 매력 80+ 10% 설전(충성 100·명성 +3·지력 +1) / 무력 80+ 5% 일기토(충성 55·명성 +4·무력 +1) · 주점 자동 탐색 제외 · 카드 배지 | `js/app.js` `encRoll`·`openEncounter` |
| 게이트 | `const DEBATE_PUBLIC = false` + `SK.isAdmin()` + `SK.isDebateUnlocked()` — 전장 발동·탐색 굴림·카드 배지·안내문 4곳 잠금. 출시 후 1차 업데이트는 `true` 한 줄 | `js/app.js`·`js/battle.js` |
| 자동결산 가드 | `debateOffer()` 에 `spectateMode/skipMode/headlessMode` 금지 추가(v6.12 규칙 복원) | `js/battle.js` |

검수: `tools/v634_gate.py` **61항목 0 FAIL**(로컬 390×844 — 비관리자 미노출·관리자 상점 37종·설전 5+1·탐색 10%/5%·404 0·넘침 0) · 스크린샷 `preview/v634/`.

## 🕒 출시 후 1차 업데이트 후보

- **설전 전 유저 공개** — `js/app.js` `DEBATE_PUBLIC = true` 한 줄(v6.34에서 게이트·검수를 끝낸 상태).
- **원정 《꼬마영웅 원정대》 어려움 → 지옥** — `feat/expedition-v70`(v7.3, 보통 100관문) 이어서.


## ✅ v6.32 — 진동 손맛 · 첫 3분 막힘 안내 · 내 전적(명예의 전당) · 평타 −16.7% (2026-11-30 · `?v=185`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 진동 | `SK.vibrate` — 크리티컬 [18] · 필살기 [28,30,42] · 일기토 일격 [22,25,32] · 성 함락 [35,40,60]. 미지원 기기 안전 가드 · 60ms 중복 제거 | `js/patch_v632.js`, `js/battle.js` |
| 설정 | 상단 ⚙ — 소리 · 진동 ON/OFF, 진동은 `localStorage[samgukji-jojo-vibe]`(기본 ON) | `js/patch_v632.js`, `index.html` |
| 막힘 안내 | 출진 2,000명 1줄 + −/+ 막힘 토스트 · 성벽/치안 상한 1줄(누르면 [시설]) · 못 치는 성 이유 1줄 · 봉인 1줄 토스트 | `js/app.js` |
| 내 전적 | 통일 횟수 · 최단 통일(세력) · 승리 전투 · 일기토 승률 · 최애 장수를 `localStorage[samgukji-jojo-hof-v1]` 에 실시간 누적 | `js/patch_v632.js` |
| 평타 | 기본 피해 `*12 → *10`(−16.7%) · 하한 `atk*2.2 → atk*1.83` · AI 추정식 동일 눈금 · 성문(`calcGateDamage`)은 그대로 — 실측 평타 57.2%→47.9%, 턴 공성 8.75→9.75 · 야전 5.25→5.75 · 대도시 6.0→7.0 | `js/battle.js` |

검수: `tools/v632_verify.py` **56항목 0 FAIL**(로컬·라이브) · 측정 `tools/v632_balance.py` · 스크린샷 `preview/v632/`.

## ✅ v6.30 — 전투 기술·책략·필살기 밸런스 조정 (2026-11-30 · `?v=183`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 배율 위치 | 기술·필살기 배율(`opts.mult`)을 방어 감쇄 **뒤**에 곱한다 + 최소 피해 하한도 배율만큼 | `js/battle.js` `calcDamage` |
| 무력 기술 | 128~185%로 한 톤 하향(연속포격 185% · 포격 165% · 천무 155% · 관통사격 145% · 돌파 140% · 집중사격/관통창 128% · 연격 168% · 연노 156% 등) | `js/data.js` `SK.SKILLS` |
| 책략 | `magicDmgOf()` 한 자리로 통합, 전체 스케일 0.8→0.65(−18.75%) — 한 방에 부대가 지워지지 않는다 | `js/battle.js` |
| 필살기 | 타격·연타·화살 1.36~1.45 → 1.24~1.34 (상태이상·버프·범위·연출·A급 상한·DLC 그대로) | `js/data.js` `SK.ULTIMATES`, `js/ult_v582.js` |

검수: `tools/v630_final.py` 0 FAIL · 측정 `tools/v630_balance.py`(배율 정직성·한 방 피해·턴 수) · 스크린샷 `preview/v630/`.

## ✅ v6.29 — 출진 부대 제한 해제·부대당 최소 2,000 · 총도독 공격 = 적 AI · 첩보소 Lv별 운영 · 적 AI 외교 사자 (2026-11-30 · `?v=182`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 출진 편성 | 10부대 상한 삭제(장수 수만큼) · 부대당 최소 2,000 · 성 병력 <2,000이면 한 부대 예외 · 수성전·자동 수성·요격 동일 | `js/app.js` `openDeploy`·`buildDefensePlan`·`defenseUnits`·`openInterceptSortie`, `js/data.js` `SK.MIN_UNIT_TROOPS` |
| 총도독 공격 | 적 AI와 같은 판정(최소 2,000 · 훈련 45 · 전력비 want · send=max(2,000, strength×0.8) ≥ 성 전력 1.15배) — 못 넘으면 내정·징병·수송만 | `js/app.js` `aiAttackVerdict`·`aiAttackNeedRatio`·`runCorpsTurn` |
| 첩보소 | Lv.1~2 월 1건 · Lv.3~4 월 2건 · Lv.5 월 3건 + 지력 높은 대기 장수 자동 배속(전방 장수 1명이면 제외) | `js/app.js` `runSpyOffices`·`autoStaffSpyOffices` |
| 외교 | 적 AI가 플레이어에게 동맹·휴전 사자(AI끼리와 같은 확률·전력비) — 월정산 뒤 [수락]/[거절] | `js/app.js` `offerAiPlayerPacts`·`openAiDiploOffer` |

검수: `tools/v629_verify.py` **53항목 0 FAIL** · 스크린샷 `preview/v629/`.

## ✅ v6.22 — 열전 6~10화 완결 · 본편 연계 특전 · 상점 밸런스 (2026-11-29 · `?v=170`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 6~10화 | 강동의 쌍벽(손책·주유) → 형주 어귀(장비) → 적벽(관우·조운·제갈량) → 합비(하후돈·장료·곽가) → 조조 결전. 무대 `__yan06~10`·작전 3택·복병·봉화대·기름통·함정·샛길 | `data/story_yan.json`·`js/data.js`·`js/story_yan.js` |
| 4~5화 보강 | 4화 정보·한당 / 5화 황개 두목 — 손권군 네임드가 길을 막고 설전 | `stage.yan_04/05`·`rivalEvent` |
| 합류 3인 | 태사자(6화)·조운(8화)·장료(9화) — 산채 10인 | `cast`·`recruits`·`skills` |
| 본편 특전 | 5화 완주 = 「호피망토」, 10화 완주 = 「옥새」+ 금·군량 3,000 | `js/app.js` `grantStoryGift` |
| 상점 | 군자금 220~1,200 리듬 · 상위 장비 4종 · 구매 가능/추천 배지 | `shop.items`·`shopHtml` |
| 전투 UX | 대사 큐 · 인접 설전/미니 일기토 · 두목 격파 조기 승리 · 빨강/파랑 결의 · 두목 진지 고수 밸런스 | `js/story_yan.js`·`js/battle.js` |
| 무대 그림 | 오성 점령 뒤 산적 소굴 → **오성 본진 대청**(`castle_hall.webp`) 자동 전환 | `js/story_yan.js` `denScene` |

검수: `tools/v622_browser.py` **78항목 0 FAIL** · `tools/v619c_tutorial.py` 56항목 0 FAIL · 스크린샷 `preview/v622/`.

## ✅ v6.21 — 봉인 대륙 랜덤 통일 보스 · 평균 Lv.+3 침공 · 긴급 파발 컷씬 (2026-11-29 · `?v=168`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 랜덤 통일 보스 | 새 게임 때 반대편 대륙을 다섯 세력 중 하나가 통일해 둔다 — 중원 시작=한반도 25(한국 5세력) · 한국 시작=봉인된 중원 54~55(중원 5세력). `sealedBossFid`·`sealedBossSide`·`sealedBossLord` | `js/app.js` `seedSealedBoss`·`sealBossRoster`·`beginScenario` |
| 풀업·풀병력 | 그 땅의 시설 전부 Lv.5 · 농업·상업·치안·성벽·훈련·민심 100 · 풀병력 · 성마다 장수 2명 이상(계열 혼합 금지) | `ensureSlots`·`cityCap`·`SK.EARLY_RETAINERS` |
| 봉인 중 AI 가드 | 출진·침공·외교·장수 이동·내정 성장 정지 — 2달이 지나도 불변, 세력일람에도 안 드러남 | `aiAttackPlan`·`runAiDomestic`·`updateAiPacts`·`aiMoveGenerals`·`factionListRows` |
| 평균 Lv.+3 | 봉인 해제 때 시작 때 그 세력이 깨어나고, 보스 장수 전원 `min(30, round(내 장수 평균)+3)`, 성 병력 풀병력 | `SK.triggerBoss`·`playerAvgGenLv`·`bossLevelTarget` |
| 긴급 파발 컷씬 | 붉은 경보 플래시·비네트 + 두루마리 쿵 + 경보음(`sfx 'alarm'`) + `#boss-alert` · 참모 코믹 한 줄 · 2.6초 후 자동 소멸(탭=건너뛰기) | `js/app.js` `bossDispatch`·`css/game.css`·`js/sfx.js` |

검수: `tools/v621_browser.py` 52항목 0 FAIL · 스크린샷 `preview/v620/v621_*`.

## ✅ v6.20 — 열전 1~5화 매복·전략지형·작전분기 리워크 + 🐯 엄백호전 표지 공개 (2026-11-29 · `?v=167`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 전략 지형 4종 | 기름통(`I`)·함정(`X`)·봉화대(`Z`)·비밀 샛길(`p`) — 폭발 연쇄·이동 중단·증원 차단·기동 병과 우회 | `js/data.js` `SK.TERRAIN`·`js/battle.js` |
| 복병·역정찰 | 매복 구역 진입/`triggerTurn` 기습 ↔ 우번·여범 근접·화공으로 간파 | `data/story_yan.json`·`js/story_yan.js` |
| 작전 3택 | 정면/화공/샛길이 시작 위치·지형·적 사기를 실제로 바꾼다 | `chapters[].plans` |
| 표지 공개 | [🐯 엄백호전] 일반 공개, DEV 전체 열기만 관리자 | `index.html`·`js/story_yan.js` |

검수: `tools/v620_browser.py` 87~95항목 OK · `preview/v620/`.

## ✅ v6.19 — 한국 2거점 익산·춘천, 85 → 87거점 (2026-11-29 · `?v=164`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 익산 | 웅진—광주 사이 완산 서쪽 금강 연안(1704,533) · 중도시 · `plain` · 성주 성충 · 육로 `웅진↔익산↔광주` | `data/cities.json`·`js/city_geo.js`·`js/mapgeo.js`·`js/data.js` |
| 춘천 | 철원 요새—원주 사이 동북 산간(1764,349) · 소도시 · `mountain` · 성주 신숭겸 · 육로 `철원 요새↔춘천↔원주` | 같음 |
| 도로 | `웅진↔광주`·`철원 요새↔원주` 직통선 제거 + `ROAD_VIA` 웅진·광주 꺾은점 삭제 · `SK.roadIssues()` 0건 · 새 길 아이콘 여유 ≥34px | `js/data.js` `ROAD_EDGES`·`ROAD_VIA` |
| 캠페인 | 한국 패키지 — 익산은 백제(3→4), 춘천은 고려(2→3, '세 성에서 시작') | `data/korea_campaign.json` |
| 세이브 | 80성·85성 세이브 → 87거점 자동 보정(범용 이관) · 턴·세력·금고 보존 | `js/app.js` `SK.load` |
| 표기 | 기본판 `한반도 25곳 봉인` · 한국 패키지 87/87 · 표지 87개 · 카드 26거점 · 튜토리얼 문구 | `js/app.js`·`js/tutorial.js`·`js/dlc.js`·`index.html` |

검수: `tools/v619_verify.py`(52항목) · `tools/v619_admin.py`(41항목) · 스크린샷 `preview/v618/`.

## ✅ v6.18 — 열전 2~5화 · 주태 합류 · 성장/보물 계승 (2026-11-29 · `?v=163`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 성장 계승 | 세이브 `roster` 에 주인공 4인의 레벨·경험치·보유 보물을 남겨 다음 화로 이어 쓴다(클리어 EXP + 격파×12, 상한 Lv.12) | `js/story_yan.js` `rosterOf`/`awardProgress` |
| 보물 계승 | 열전 전용 보물 5종을 `data/story_yan.json` `treasures` 에만 두고 능력치·전장 효과를 장수 객체에 합산(본편 `SK.TREASURES` 불변) | `data/story_yan.json`·`js/story_yan.js` `mergeFx` |
| 대기실 | 카드에 Lv·EXP 바·보유 보물 칩 · 순차 해금(`🔒 앞 화 클리어`) · 관리자 **[🔓 DEV 전체 열기]** | `js/story_yan.js`·`index.html` `#sy-dev`·`css/game.css` |
| 주태 | 수적 Lv.4 · 「불굴의 상흔」(HP 50% 이하 방어 +20%·반격 +25%) · 「수적의 일섬」(175% · 기절 30%·혼란 25% · 물보라/참격 컷인) | `data/story_yan.json`·`js/battle.js` |
| 2~5화 | `__yan02` 태호 물가 · `__yan03` 마지막 밤(주태 합류) · `__yan04` 빈집 · `__yan05` 오성 공성 — 6화(유요·왕랑) 준비 중 예고 | `js/data.js`·`data/story_yan.json` |
| 다음 | 6화 '유요와 왕랑, 강동의 두 얼굴' — 대기실에 준비 중 슬롯으로 잡아 둠 | `data/story_yan.json` `chapters` |

검수: `bash tools/v618_run.sh tools/v618_browser.py` (101항목 OK) · 회귀 `tools/v615_browser.py` (90항목 OK) · 스크린샷 `preview/v618/`.

## ✅ v6.17 — 열전 《🐯 엄백호전》 1화 (2026-11-29 · `?v=162`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 관리자 입구 | 표지 **[🐯 엄백호전 (열전 · DEV)]** 은 `?admin=1`·**표지 제목 5연타**·`?story=1` 에서만. 5연타는 `SK.adminUnlock()` → 관리자 모드 + 개발 입구 선택창 | `index.html`·`js/expedition.js`·`js/story_yan.js` |
| 3인방 | 엄여 초상·전장 SD 신규(투명 256×256 WebP) · 고유 특기 3종(`u.storyFx`) · 전용 책략 3종(덕왕의 호령·백호 쌍참·역학 화공) + 컷인/임팩트 | `assets/*/story/`·`data/story_yan.json`·`js/battle.js` `storySkillFlair` |
| 1화 전장 | 18×18 `__yan01` — 여울·부교·마을·목책 산채·군량고, 15턴, 두목 격파 | `js/data.js` `yan01Map`·`SK.BATTLE_TYPES.story` |
| 연출·기록 | 개전 5장면 → 2턴째 마을 구원·우번 합류 → 두목 설전 → 승리 엔딩·2화 예고. 클리어는 `samgukji-jojo-story-v1` | `js/battle.js` `storyFinish`/`battleTick`/`addStoryAlly`·`js/story_yan.js` |
| 다음 | 2화 '황건의 잔불' · 3화 '빈집을 노린 칼'(반동탁) 자리를 대기실에 준비 중으로 잡아 둠 | `data/story_yan.json` `chapters` |

검수: `bash tools/v615_run.sh tools/v615_browser.py` (90항목 OK) · 스크린샷 `preview/v615/`.

## ✅ v6.16 — 12명 S급 승격·능력치 상향 · v6.4b 화풍 초상 6장 · 온달 전장 SD·고유 필살기 · 도로 정리 (2026-11-29 · `?v=161`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| S급 승격 | 중원 9명(장료·하후돈·하후연·황충·손견·태사자·여몽·원소·동탁) `TIER_LOCK` S 고정 · 한국 3명(온달·정약용·황진이) `KOREA_S30` 추가 → **한국 S급 33명** | `js/data.js` `TIER_LOCK`·`KOREA_S30`·`KOREA_A20` |
| 능력치 | 기존 S급 평균 이상으로 강점 위주 상향(능력치 점수 88.6~95.0, S 평균 90.3) | `data/generals.json` |
| 필살기 | 12명 모두 `tier/cutinTier 'S'` · 온달 「아차산 철벽」 신규(2칸 광역 90%·사기 -10·자신 방어 +22%·반격 +28% 2턴·처치 시 아군 사기 +8) | `js/data.js` `ULTIMATES`·`js/ult_v582.js` |
| 초상 | 장료·하후돈·태사자·온달·정약용·황진이 6장을 v64b 화풍으로 재제작(나머지 6명은 기존 v6.4b/v579 S급 유지) · `SK.ASSET_V` 141 | `data/v616_art_manifest.json`·`assets/portraits/v616/`·`js/app.js` `loadTopArt` |
| 온달 SD | 젊은 장수·보라 철갑·붉은 장식·창 모습의 전장 치비 신작 | `assets/units/v616/ondal.webp` |
| 도로 정리 | 안시성↔국내성 직통선 제거(살수 경유) · 옥저↔함흥(길주 경유)·부여↔옥저(동모산 경유) — 성 아이콘 위를 지나는 선 0 | `js/data.js` `ROAD_EDGES` |
| 세이브 이관 | 옛 세이브의 12명 내 장수도 등급 S·상향 수치로(내려가지 않음, 레벨·장비 유지) | `js/app.js` `SK.load` |

검수: `tools/v616_verify.py`(123항목) · 스크린샷 `preview/v616/`.

## ✅ v6.15 — 한국 5거점 추가(80→85) · 표지 버전 5연타 관리자 모드 · 유료 상품 전체 해금 (2026-11-29 · `?v=160`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 한국 5거점 | 살수(`안시성↔살수↔평양`)·길주(`옥저↔길주↔함흥`)·동모산(`부여↔동모산↔옥저`) 육로, 대마도(`부산`)·울릉도(`대관령 관문`) 해로 — **80 → 85거점(한국 18 → 23)** | `data/cities.json`·`js/city_geo.js`·`js/mapgeo.js`·`js/data.js`(`ISLAND_GROUP`·`ROAD_EDGES`·`SEALANES`·`ROAD_VIA`)·`data/korea_campaign.json` |
| 섬 도형 | 대마도·울릉도가 물에 뜨 것처럼 보이지 않게 배경 그림 위에 계절별 섬 도형을 덧그린다 | `js/map.js` `drawIslets`·`ISLET_TONE` |
| 표지 5연타 | 표지 오른쪽 아래 `v6.15`를 3초 안에 5번 → 관리자 모드 ON/OFF(`localStorage['samgukji-jojo-admin-flag']`) — `?admin=1` 없이도 열린다 | `index.html` `#title-ver`·`js/admin.js` `setAdminMode`·`css/game.css` `.title-ver` |
| 유료 전체 해금 | 관리자 모드면 `isDlcOpen()` 참 + 한국 패키지·특전 30·자동 내정 패스·응원 팩·세이브 슬롯 2~5가 모두 보유 판정(해금 기록은 안 씀) · 상점 `30/30 · 7/7` | `js/dlc.js` `adminOn`·`isUnlocked`·`ownedHeroN`/`ownedGoodsN`/`epOwned` |
| 세이브·판정 | 80성 세이브는 `SK.load`가 없는 5성을 재야로 더하고, 하드코딩 `80`을 없애 `85/85` 천통·지도 하단 `1/62`·`한반도 23곳 봉인` | `js/app.js` `SK.load`(v6.15 이관)·문구 |

검수: `tools/v615_verify.py`(36항목) · `tools/v615_admin.py`(39항목) · `tools/v615_live.py`(23항목, 라이브 `?v=160`) · 스크린샷 `preview/v615/`.

## ✅ v6.14e — 관전 멈춤→관전 종료 정지 · 자동결산 진행 배너 · 군단 위임 수동창 차단 (2026-11-29 · `?v=159`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 관전 정지 | `wait()`가 `skipMode`면 `holdQ`에 쌓지 않고, `resolveSpectateNow()`가 `holdQ`를 버리지 않고 `drainHoldQ()`로 순서대로 풀어 적군 루프·아군 autoStep 사슬을 잇는다 | `js/battle.js` `wait`·`drainHoldQ`·`resolveSpectateNow`·`setSpecPaused` |
| 결산 배너 | 지도 하단 `#settle-bar`(⚔️ 자동 결산 중...) + `#btn-next-month.settling` + 결산 중 지도 버튼 클릭 토스트 | `index.html`·`js/app.js` `SK.settleBusy`/`SK.settleBar`·`css/game.css` |
| 위임 창 차단 | 군단 위임·관전·자동결산이면 요격 패배 뒤 배치 창 없이 자동 수성, 야전 승리 뒤에도 단일 진행 | `js/battle.js` `delegatedDefenseContext`·`invasionInterceptDefeat`·`interceptVictory`·`js/app.js` `openDefenseDeploy` |
| 군단 정리 | 성을 잃으면 군단 `cityIds`에서 즉시 제거 | `js/app.js` `SK.loseCity` |

검수: `python3 tools/v614e_verify.py 1 2 3 3b 5 6 4` (99항목) · `tools/v614b_regress.py` (17항목) · 스크린샷 `preview/v614e_fix/`.

## ✅ v6.14b — 시설 레벨별 내정 상한: 농원·시장·순찰소·성벽 Lv이 상한을 정한다 (2026-11-28 · `?v=156`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 상한 규칙 | 농업←농원 · 상업←시장 · 치안←순찰소 · 성벽←성벽, **Lv.1 60 · Lv.2 75 · Lv.3 90 · Lv.4~5 100** | `js/app.js` `DOM_CAP_STEPS`·`domCapOf`·`domGrow` |
| 없는 시설 | 시설이 없는 성(소도시의 순찰소·성벽 등)은 Lv.1(60)로 계산 | `domCapLv` |
| 대도시 보호 | 상한보다 높게 시작한 성은 **깎지 않고** 성장만 멈춘다(상한 위 = '상한 도달' 판정) — 새 게임 성벽 초기 60~88, 80곳 모두 Lv.1(60)에 닿음(62곳은 Lv.2 · 18곳은 Lv.3에서 다시 열림) | `domCapped`·`domCapWhy` |
| 명령 가드 | 개간·상업·성벽 보수는 상한에서 **턴·금을 쓰지 않고** 이유를 토스트로 (상한 근처면 상한까지만 상승) | `CMDS.farm`·`CMDS.trade`·`CMDS.repair` |
| 매달 성장 | 시설 담당 장수가 밀어 올리는 농업·상업·치안·성벽, 달마다 성벽 자동 보강도 상한에서 멈춤 | `runSlots`·`advanceMonth` |
| 자동·AI | 태수 자동 내정·군사 위임·자동 내정 패스가 상한에 걸린 일을 고르지 않고 이유를 남김 · AI 성장도 같은 상한(AI 시설 Lv은 세력 규모에 따라 1→5) · 군단 자동 내정도 상한 안 | `chooseAutoAction`·`chooseDelegatedAction`·`domCapIdleNote`·`runAiDomestic`·`runCorpsTurn` |
| 화면 | 내정 카드 값 옆 `/60`(상한 위는 색 강조) · 시설 카드 `상한 60` 배지 · 시설 상세창 '내정 상한' 막대 · 조언 창 '시설 상한' 안내 · 도움말 4종에 상한 표 | `renderCityDev`·`renderCitySlots`·`openSlot`·`buildAdvice`·`HELP_TIPS` |

검수: `python3 tools/v614b_browser.py` (42항목) · `python3 tools/v614b_regress.py` (17항목) · 스크린샷 `preview/v614b/`.

## ✅ v6.14a — 사용자 제보 6건: 군단 장수 칩 대비 · 관전 배속 · 관전 나가기 · 일반병사 퇴각 · 위임 중 장수 확인 · 멸망 속보 (2026-11-28 · `?v=155`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| ① 군단 장수 칩 | 크림 목판 위 밝은 크림 글자 → 진한 먹색 글자 + 뚜렷한 테두리, 성 이름 라벨도 진한 갈색 | `css/game.css` `.cp-gen`·`.cp-gen-city > b` |
| ② 관전 배속 | 관전에서 `#btn-speed`(×1~×4)를 숨기지 않는다 — 감추는 것은 자동 결산(`.spec-skip`)뿐 | `js/battle.js` `startSpectating` |
| ③ 관전 나가기 | '후퇴' 대신 '관전을 마칠까요?' → [관전 종료]는 남은 전투를 AI 자동 결산(공격 취소·패배/사기 패널티 없음) | `js/battle.js` `askLeaveSpectate`·`resolveSpectateNow`, `js/backguard.js` `askBattleExit`, `js/app.js` `SK.confirmRetreat` |
| ④ 일반병사 퇴각 | 이름 없는 부대는 생포 대신 늘 "퇴각했습니다"(말풍선·전장 로그·결산 표) · 포로/생포 후보 제외 | `js/battle.js` `downUnit`·`fateFloatOf`·`fateLabelOf` |
| ⑤ 위임 중 장수 확인 | 위임 성의 [장수] 탭·장수 카드 상세·장수 명부 허용, 직접 명령·[군사 임명]만 잠금 | `js/app.js` `bindCorpsLockCapture`, `css/game.css` `.corps-locked` |
| ⑥ 멸망 속보 | 점령 세력·성을 기록해 "원술군에게 최후의 거점(낙양)을 빼앗겼습니다. 남은 세력 N곳" | `js/app.js` `SK.noteCapture`·`pruneLandlessFactions`·`showFallBanner` |

검수: `python3 tools/v614a_browser.py` (42항목) · 스크린샷 `preview/v614a/`.

## ✅ v6.12 — 대규모 업데이트 14건: 공성 문구·터치 히트박스·말풍선 톤·관전 확대·총도독 20성·세이브 슬롯 유료화·B/C급 200명 (2026-11-28 · `?v=152`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| ① 공성 문구 | "성으로 밀어넣는다" → **"성으로 공격한다"** (파일 내 '밀어넣' 0건) | `js/battle.js` `interceptVictory` |
| ② 터치 히트박스 | 판정 순서 **라벨 → 스프라이트 → 칸**, 그림 위 0.22칸 여유, 겹치면 앞 부대 | `js/battle.js` `unitSpriteAt`·`_hit`·`pointerup` |
| ③ 말풍선 톤 | 내정 6종 개그 대사 84줄 · 등용 거절 개그화 · 인용구 35줄 제거/280줄 추가 · 명령별 개그 풀 | `js/app.js` `CUTIN_LINES`·`REFUSE_LINES`, `js/comedy_v64b.js` `extra.domesticBy`, `data/quotes_and_ranks.json` |
| ④ 관전 확대 | 총도독 출진 **[관전/자동결산]**, 군단 성 **[길목 요격 — 관전/자동결산]** | `js/app.js` `openCorpsBattle`·`startCorpsBattle`·`launchInvasionIntercept` |
| ⑤ 장수 상세 | 위임 성 장수 카드·군단 창 장수 칩 → 《장수 정보》 | `js/app.js` `bindCorpsLockCapture`·`openCorpsPanel` |
| ⑥ 포상 스크롤 | 창 유지 + `scrollTop` 복원 | `js/app.js` `openReward` |
| ⑦ 장수 200명 | 명부 596→**796**(B 80·C 120), 특기 701→**901** | `data/generals.json`·`data/unique_passives.json` |
| ⑧ 인트로 화자 | 아군 대사 = 실제 참전 총대장 | `js/battle.js` `buildIntro`·`allyVoice` |
| ⑨ 관전 멈춤 | [⏸ 멈춤/▶ 재개] + 멈춘 채 장수 정보 | `js/battle.js` `setSpecPaused`·`wait`·`loop` |
| ⑩ 배속 | ×1 2배 느리게(200ms), ×2 100 · ×3 67 · ×4 50ms | `js/battle.js` `paceMs`·`loop` |
| ⑪ 자동결산 | 전장 미진입·결과 창만(같은 엔진, 8초 안팎), 일기토 미개방 | `js/battle.js` `headlessMode`·`duelOffer` |
| ⑫ 총도독 20성 | 군단·합산 모두 20성, `n/20성` 표기 | `js/app.js` `CORPS_CITY_MAX`·`corpsAttachCity` |
| ⑬ 세이브 슬롯 | 1번 무료 · 2~5번 각 **1,900원**(`save_slot_2~5`), 기존 저장 슬롯은 무료로 열림 | `js/dlc.js` `GOODS`, `js/app.js` `slotUnlocked`·`buySaveSlot` |
| ⑭ 총도독·AI | 군단 성 `auto=false` 복구 · 태수 임명 · 후방→전방 장수 이동 · AI 재배치 + 훈련도 45 미만이면 내정 | `js/app.js` `runCorpsTurn`·`aiMoveGenerals`·`aiAttackPlan` |
| ⑮ 검수 | `tools/v612_browser.py` 35 · `browser2` 13 · `browser3` 10 · `browser4` 5 = **63항목 OK** · 스샷 `preview/v612/` | `tools/` |

## ✅ v6.11 — QA 3건: 개별 성 군량 자동 보급·1턴 경고 유예 · 전투 중 팝업 보류 큐 · 거점 8곳 이상 장수 수급 (2026-11-27 · `?v=151`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| ① 군량 정산 3단계 | 성별 순수지 계산 → 모자란 성을 다른 내 성 **잉여**에서 자동 보급(주는 성은 4개월 유지비+1,500 보존, 가까운 성 우선) → 남은 적자만 페널티. **첫 달은 경고만**(`foodWarn`), 둘째 달 실제 민심 −3 · 병력 3% | `js/app.js` `advanceMonth`·`relieveFoodShortage`, 보고 `[군량 긴급 보급]`·`군량 경고` 줄 |
| ② 팝업 보류 큐 | `SK.battleLive()` 중 `SK.modal` 은 창을 열지 않고 `SK.popupQueue`에 보류 → 전투 종료 시 `SK.flushPopups()`가 순서대로 연다(창 닫힘·armPendingWatch·멸망 속보 뒤에도) · 전투 자체 창은 `battleOk` | `js/app.js` `SK.battleLive`·`SK.flushPopups`·`SK.queuePopup`, `js/battle.js` `battleModal`·`closeBattle`, `js/tutorial.js`·`js/backguard.js` `battleOk` |
| ③ 장수 수급 | `SK.landPressure` 8곳 0 → 20곳 1: 주점 간격 6→4개월 · 주점 자리 2→4 · 새 성 주점 3→4명 · 포로 설득 +10%p · 주점 등용 +4%p | `js/app.js` `landPressure`·`wanderInterval`·`runWanderers`·`refillTalents`·`recruitChance`·`prisonHireChance` |
| ④ 검수 | `tools/v611_browser.py` **34항목 OK** · 스샷 `preview/v611/` | `tools/v611_browser.py` |

## ✅ v6.10c — 이세계 특전 영웅 DLC 3탄 21~30번 · **30인 완결** (2026-11-27 · `?v=150`, 상점은 여전히 **출시 전 비공개**)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| ① 데이터 | `data/dlc_heroes.json` — 3탄 10인(삼장법사·저팔계·사오정·나타·항우·오다 노부나가·사나다 유키무라·블라드 체페슈·임꺽정·구미호) 고유 직업·고유 책략 3종·고유 필살기·S급 동급 스탯·`dlc_hero_21~30`·2,900원 + `ep: 3`·`episodes` 3탄 | `data/dlc_heroes.json` |
| ② 상점 3탄 필터 | 특전 탭 `0/30` · 필터 `[전체 0/30][1탄][2탄][3탄]` 4칩 한 줄(390px) · 탄 머리 3개 · kicker `특전 n/30` · 30명 완결 안내문 | `js/dlc.js` `filterHTML`·`heroCardsHTML`·`shopInner`, `css/game.css` `.dlc-filters`·`.dlc-fchip` |
| ③ 전용 초상·SD | 3탄 초상 10장(`assets/portraits/dlc/dlc_21~30.webp`, 01_yeomong 화풍 `--edit`, 256 투명 RGBA) · 전장 전신 SD 10종(`assets/units/dlc/`, 풍화륜·조총·거대 도끼·아홉 꼬리 등) | 그림 파일 |
| ④ 전장 표식 | `dlcAccent()` — 삼장 금빛 서광·저팔계 먼지·사오정 물결·나타 불티·항우 패왕색·노부나가 포연·사나다 깃·블라드 피방울·임꺽정 흙·구미호 여우불 | `js/battle.js` `dlcAccent` |
| ⑤ 엔진 추가 | `push`(칸 단위 넉백 `pushAway`) · `lifesteal`을 책략·병과 패시브까지 확장 · `classDef.tb`→`SK.TB` · `classDef.passive`→`SK.CLASS_PASSIVE` 등록 · 설명 문구 | `js/battle.js` `applyUlt`·`attackUnit`·`ultDesc`, `js/dlc.js` `registerOne` |
| ⑥ 검수 | `tools/v690c_browser.py` 93항목 · `tools/v690c_regress.py` 12항목 OK · 스샷 `preview/v690c/` | `tools/` |

## ✅ v6.10 — 80거점 천하통일 엔딩 (2026-11-27 · `?v=148`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| ① 판정 | 80거점 전부 **또는** 적대 세력 전멸(비-공백 적 성 0) → 발동. 남은 재야 호족 성은 '스스로 문을 연 것'으로 흡수해 80/80(`s.neutralSealed`), `s.unified`로 한 판 1회 | `js/app.js` `SK.checkUnification`·`hostileCities`·`sealNeutralCities` |
| ② 엔딩 창 | 금빛 꽃가루 18 + 폭죽 3(순수 CSS) · 승리 효과음 · 군주 초상·세력 인장 · 금박 타이틀 '천하통일 대업 달성!' | `js/app.js` `showUnification`·`unifyFxHtml`, `css/game.css` `.unify-*` |
| ③ 결산표 | 통일 시점·소요 기간(시작→통일 연월)·전투 N전 N승 N%·거점·장수·보물·명성·천하 등급(S/A/B) + MVP 장수 카드 | `js/app.js` `unifySnapshot` |
| ④ 코믹 축사 | 공훈 상위 3~4명 말풍선 — 고유 코믹 승리 대사 → `SK.quoteOf` → 통일 전용 풀 | `js/app.js` `unifySpeechOf`·`UNIFY_SPEECH` |
| ⑤ 전적 | `s.rec = { battles, wins }` — 승패 함수 8곳이 `SK.recBattle(win)` 호출(중복 집계 없음) | `js/battle.js` 8곳, `js/app.js` `recBattle` |
| ⑥ 명예의 전당 | `localStorage['samgukji-jojo-hall-of-fame']` 최대 20건 · `SK.openHall()` · 표지 [🏆 명예의 전당 (n)] · [🌏 새 천하 시작] | `js/app.js` `hallAdd`·`openHall`·`refreshHallBtn`, `index.html` `#btn-hall` |
| ⑦ 점검·미리보기 | `window.SK_QA.triggerEnding()` · `SK_QA.unifySnapshot()` · `SK_QA.hallList()` · 주소 **`&ending=1`**(판정·저장 없이 한 번 보기) | `js/app.js` 끝·`SK.showMap` |
| ⑧ 검수 | `tools/v610_browser.py` 39항목 OK · 스샷 `preview/v610/` | `tools/v610_browser.py` |

## ✅ v6.10b — 이세계 특전 영웅 DLC 2탄 11~20번 (2026-11-27 · `?v=149`, 상점은 여전히 **출시 전 비공개**)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| ① 데이터 | `data/dlc_heroes.json` — 2탄 10인(아킬레우스·헤라클레스·토르·오딘·로빈 후드·란슬롯·멀린·나폴레옹·카이사르·한니발) 고유 직업·고유 책략 3종·고유 필살기·S급 동급 스탯·`dlc_hero_11~20`·2,900원 + `ep`·`episodes` | `data/dlc_heroes.json` |
| ② 상점 탄 구분 | 특전 탭 `0/20` · 필터 [전체/1탄/2탄] 보유 수 칩(sticky) · 탄 머리 2개 · 상세 창 탄 표기 · kicker `특전 n/20` | `js/dlc.js` `epList`·`filterHTML`·`heroCardsHTML`, `css/game.css` `.dlc-filters` |
| ③ 전용 초상·SD | 2탄 초상 10장(`assets/portraits/dlc/dlc_11~20.webp`, 256 투명 RGBA) · 전장 전신 SD 10종(`assets/units/dlc/`, 한니발 전투 코끼리·나폴레옹 대포 포함) | 그림 파일 |
| ④ 전장 표식 | `dlcAccent()` — 한니발 먼지·나폴레옹 포연·토르 번개·멀린 룬·로빈 화살·오딘 까마귀 | `js/battle.js` `drawDlcChibi`·`dlcAccent` |
| ⑤ 엔진 추가 | `chain` 필살기(연쇄 번개) · `ignoreEvade`(회피 무시) · 6·7칸 사거리(`e.rng`) · 설명 문구 | `js/battle.js` `applyUlt`·`calcDamage`·`ultDesc` |
| ⑥ 검수 | `tools/v690b_browser.py` 92항목 · `tools/v690b_regress.py` 12항목 OK · 스샷 `preview/v690b/` | `tools/` |

## ✅ v6.9a — 상점 편의·후원 상품 2종 (2026-11-27 · `?v=147`, 상점은 여전히 **출시 전 비공개**)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| ① 상점 2탭 | 기존 특전 상점 모달에 [✨ 특전 영웅] \| [🎁 편의·후원] 탭 — 보유 수 배지·kicker 동기화, 목판·비단 톤 유지 | `js/dlc.js` `tabsHTML`·`panesHTML`·`bindShop`, `css/game.css` |
| ② 자동 내정 패스 | 3,900원 영구 · `pass_auto_city`. 지도 [⚡ 전체 자동 내정] 알약 + 성 화면 내정 탭 띠 버튼(미해금은 hidden). `SK.runAutoCityAll`이 모든 성의 남은 장수로 징병→훈련→보수→개간→상업→민심 일괄 실행, 성별 금고 계산·`refreshHud` 반영 | `js/app.js` `autoCityReport`·`openAutoCityAll`, `js/dlc.js` `syncAutoPill`·`runAutoCityAll` |
| ③ 결과 보고 | 『전체 자동 내정 보고』 — 지시한 성/동원 장수/내정 건수 + 금·군량·병력 순변화 + 성별 칩, 8곳 초과는 접기, 못 한 성은 이유와 함께 | `js/app.js` `openAutoCityAll`, `css/game.css` `.acall-*` |
| ④ 응원 팩 | 1,900원 계정당 1회 · `pack_supporter_once`. 👑 후원자 뱃지(지도 군주 초상·성 시트·관아·명부) + 금/군량 +3,000·S/A 보물 1개를 세력당 1회(`s.supGrant` 가드) 지급, 구매 뒤 [감사합니다!] 잠금 | `js/app.js` `grantSupporterSupport`·`supBadge`, `js/dlc.js` `grantGoods`·`ensureSupporter` |
| ⑤ 빌링 확장 | `SK.DlcBilling.products()` 12개 · `kindOf` · `priceLabel` · `purchase`/`onPurchaseSuccess`/`onPurchaseFail`이 특전·패스·응원 팩을 모두 처리 | `js/dlc.js` `Billing` |
| ⑥ 검수 | `tools/v690a_browser.py` 70항목 OK · 기존 `tools/v690_browser.py` 57항목도 ?v=147 재통과 · 스샷 `preview/v690a/` | `tools/v690a_browser.py` |

## ✅ v6.9 — 이세계 특전 영웅 DLC 1탄 (2026-11-27 · `?v=146`, **출시 전 비공개**)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| ① 데이터 | `data/dlc_heroes.json` — 1탄 10인(손오공·알렉산더·잔다르크·아서왕·무사시·칭기즈칸·클레오파트라·레오니다스·홍길동·전우치)의 고유 직업·고유 책략 3종·고유 필살기·S급 동급 스탯·상품 ID(`dlc_hero_01~10`)·가격 2,900원 | `data/dlc_heroes.json` |
| ② 로더·분리 | 특전 영웅을 `SK.CLASSES`·`SK.SKILLS`·`SK.ULTIMATES`·`SK.ART`·`SK.GEN_BY_ID`에 등록하되 **`SK.GENERALS`에는 넣지 않는다**(주점·탐색·도감·AI 세력 완전 분리). `ensureData`에 로딩을 끼워 넣고 `showMap`마다 해금 영웅 로스터 합류 확인 | `js/dlc.js` |
| ③ 해금·빌링 | `localStorage['unlockedDlc']` 개별 해금 · `[테스트 해금]` 토글 · `window.SK.DlcBilling`(`purchase`/`onPurchaseSuccess`/`onPurchaseFail`) + `window.AndroidBilling.purchase(productId)` 브리지 | `js/dlc.js` |
| ④ 상점 UI | 지도 [✨ 특전] 알약 + 메뉴 항목 → 목판·비단 톤 모달. 1인 단품 카드(초상·직업·스탯·필살기·[2,900원 구매]·[테스트 해금]) + 상세 창(고유 책략·필살기 대사) | `js/dlc.js`, `css/game.css`, `index.html` |
| ⑤ 비공개 게이트 | `DLC_PUBLIC = false` · `?dlc=1` 또는 `localStorage['dlcTestMode']='1'` 에서만 버튼·메뉴·상점이 뜬다(일반 유저에게는 완전히 숨김) | `js/dlc.js` `isDlcOpen()` |
| ⑥ 전장 고유 치비 | 영웅별 전용 SD 전신 10종 + 영웅별 오라·발판 문양, 병종 스프라이트 재탕 없음. 병과 배지(`🐒 제천` 등)도 고유 | `js/battle.js` `drawDlcChibi`, `assets/units/dlc/` |
| ⑦ 고유 효과 | 필살기 10종 실제 발동(관통·기절·혼란·반격·재행동·회복) · 율도국 의적 전리품 금 +25%·군량 +10% | `js/battle.js` `applyUlt`(기존 엔진), `startBattle` 전리품 |
| ⑧ 검수 | `tools/v690_browser.py` 57항목 OK(비공개 게이트·상점 10장·초상 10장 로드·해금→로스터→실제 출진→전장 치비 10명→필살기 10종→세이브) · 스샷 `preview/v682/` | `tools/v690_browser.py` |

## ✅ v6.8a — 본편 유저 입장 TOP 5 UX (2026-11-27 · `?v=145`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| ① 출진 경고 | 편성 창 전력 비교(적 성 수비 + 전장 증원 vs 우리 출진) · 2배 이상 [전멸 위험] · 1.5배 이상 확인창 | `js/app.js` `openDeploy`·`refresh`·`launch` |
| ② 야전 회군 | 성하 야전 승리 창에 [성문 앞 전력] 비교 + [이번 달 물러난다(회군)] | `js/battle.js` `interceptVictory`, `js/app.js` `SK.fieldRetreat` |
| ③ 입문 | 성문 앞 1~3칸 근거리 스폰 · 안내 전환을 `allyHits > 0` 으로 | `js/battle.js` `tutorialSpawnSlots`, `js/tutorial.js` |
| ④ 전장 | 이동 칸 밝은 파랑 판 + 바깥 윤곽 · 부대 스프라이트 히트박스 | `js/battle.js` `drawHighlights`·`unitSpriteAt`·`u._hit` |
| ⑤ 기타 | 월정산 실제 병력·스크롤 힌트 · 공·사기 사유 · 일기토 [확인] 버튼 · 건설 기대 효과 · 출진 성 카드 | `js/app.js`·`js/battle.js`·`css/game.css` |
| 검수 | `tools/v681_browser.py` 52항목 OK · 스샷 `preview/v681/` | `tools/v681_browser.py` |

버전별 상세 이력은 `README.md` 맨 위가 정본입니다(이 진행표는 v5.90 이후 갱신이 밀려 있어 최신 이력은 README를 보세요).

## 📋 다음 패치 대기

- ~~이세계 특전 영웅 2탄(11~20)~~ ✅ v6.9b 완료.
- ~~이세계 특전 영웅 3탄(21~30)~~ ✅ v6.10c 완료 — 1·2·3탄 **30명 완결**.
- **DLC 공개 준비** — `js/dlc.js`의 `DLC_PUBLIC = false` → `true`, Google Play Billing 상품 32개(영웅 30 + 편의·후원 2) 등록, 스토어 문구·스크린샷. 공개 시점은 대표님 결정.
- **편의·후원 상품 추가 후보** — 상품 정본은 `js/dlc.js`의 `GOODS` 배열(가격·문구·Billing ID). 같은 틀에 항목만 넣으면 세 번째 탭/카드가 늘어난다. 자동 내정 패스는 게임 안 규칙을 그대로 쓰므로, 새 편의 상품도 `js/app.js`의 실제 함수에 붙일 것.
- 2026-11-24에 킵해 둔 v5.89 후보 6종은 아래 ✅ v5.89에서 모두 반영했다. 다음 후보는 실플레이 제보를 받아 정한다.

## ✅ v5.89 — 배속 출진 핫픽스 · 포상/데려오기 · 보물 합산 · 요격 80% · 총도독 관전 (2026-11-24 · `?v=112`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| ① 배속 출진 | `applyDuty()`가 달마다 배속 장수에게 `actedThisMonth = true`를 찍어 둘째 달부터 출진·탐색·징병 명단에서 빠지던 버그를 고쳤다. 이제 배속은 행동이 아니고, 출진 확정 시 `consumeDispatch`가 배속만 풀면서 행동을 쓴다 | `js/app.js` `applyDuty` |
| ② 포상 확대 | 관아 [포상]이 내 모든 성 장수를 보여 주고 `진류 · 이 성`/`소패` 성 배지를 단다. 이 성 먼저·충성 낮은 순. `SK.rewardTargets` | `js/app.js` `rewardTargets`·`openReward` |
| ③ 데려오기 | 인사·탐색 메뉴 [장수 데려오기] — 다른 내 성 장수를 `SK.transitTurns`(1칸=1개월)만큼 `transitQueue`로 불러온다. 담당·태수·군사 자리는 떠날 때 해제 | `js/app.js` `summonCandidates`·`doSummon`·`openSummon`·`GROUPS.talent` |
| ④ 보물 합산 | `statSum`/`statTag`/`statLineHTML`/`statCellRO` — 성 장수 카드(`무89+17`), 시설 담당·부장 카드(`무 100(+10)`), 장수 명부(총합 + `기본 72 + 보물 17` 툴팁)에 보물 보정을 합쳐 표시. 명부 정렬도 실제 값 | `js/app.js` `statSum`·`renderCityGens`·`openSlot`·`ROSTER_COLS` |
| ⑤ 요격 80% | 공성: 행군 도착 때 길목 요격전 80%(50%→80%, `FIELD_CHANCE`), 이기면 수비병이 준 채 같은 달 공성전. 수성: `openInvasionIntercept`가 80%로 성 밖에서 먼저 맞고(성에 35%·최소 600 잔류), 승리는 침공 격퇴·패배는 줄어든 적과 수성전(기존 `invasionInterceptVictory`/`Defeat` 재사용) | `js/app.js` `FIELD_CHANCE`·`openInvasionIntercept`·`openPendingMarch` |
| ⑤-b 긴급 회군 | 군사 메뉴·침공 창·메뉴에서 삭제. `SK.recallMarch`/`SK.openRecall`은 안내 토스트 스텁 | `js/app.js` `GROUPS.military`·`openPendingInvasion`·`openMenu` |
| ⑥ 총도독 관전 | 군단 위임 성 침공 시 `[관전하기]/[건너뛰기 (자동 결산)]`. 관전은 인트로 뒤 아군 자동 강제 + 공격·책략·필살기·아이템·대기·턴종료·후퇴 차단, 자동토글/후퇴/배속 버튼 숨김(`#screen-battle.spectating`), `👁 관전 중` 배너. 건너뛰기는 인트로 생략·`paceBoost 12`·×4로 결과만 결산(같은 전투 엔진) | `js/battle.js` `startBattle`·`finishIntro`·`startSpectating`·`onTileTap`·`retreat`, `index.html` `#spectate-bar`, `css/game.css` |
| 버전 | `?v=112` / `v5.89` — `index.html`·`manifest.webmanifest`·`sw.js`·`js/admin.js` | 버전 파일 |
| 검수 | `tools/v589_check.py` 20항목(로컬·라이브), `tools/v589_play.py` 12항목(요격 확률 경계·긴급회군·왕조 UI), `tools/v589_spectate.py` 10항목(관전 26턴 자동 종료·수동 차단), `tools/v589_skip.py` 9항목(×10·22초 결산). 콘솔 0. 스샷 `preview/v589/` | `tools/v589_*.py`·`preview/v589/` |

## ✅ v5.88 — 실플레이 7종 개선 통합 (2026-11-24 · `?v=111`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| ① 배속 출진 | 시설 배속(`slots[].uid`) 장수도 이번 달 미행동이면 출진·지원 후보에 포함. 출진 확정 시 `releaseDuty()`로 배속만 해제(+토스트). 지원 후보는 행동 완료자를 제외하고 배속자는 `시장 담당` 표시 | `js/app.js` `openDeploy`·`openReinforcePick`·`dispatchReinforce`·`heroPickRow` |
| ② 안내 삭제 | `#city-guide`(책사 첫걸음) HTML 제거 + `renderCityGuide()` 항상 숨김. 첫 성 진입 시 저절로 뜨던 입문 안내(`maybeAutoIntro`)도 비활성(📖 입문 버튼으로만). 달별 역사 연표 팝업('천하 대난투 소식')·시작 '시공초월 소식' 카드 비활성(사건은 `timelineSeen` 기록만). 개전 데스매치 1회 유지 | `index.html`·`js/app.js` `renderCityGuide`·`maybeAutoIntro`·`beginScenario`·`advanceMonth` |
| ③ 공성 AI | 공격: 바깥 문 집결(문 거리 ×1.6·문 x 정렬)·문 타격 우선(근접 105/투석 130/원거리 55)·문 너머 적 −70점. 수비: `defenseBoundary()`(살아 있는 바깥 문 안쪽 줄) → 바깥 문 파괴 시 다음 안쪽 문·본진으로 후퇴, 성벽·망루·문 앞 병목 가점. 공성전 적 수비대도 문 밖 침범 금지 + 자기 문 통과 허용 | `js/battle.js` `planAuto`·`defenseBoundary`·`defenseAllowed`·`enemySiegeDefense`·`aiGoalOf`·`enemyAct`·`moveCostBase` |
| ④ 군단 잠금 | 군단 위임 성: `⚑ 군단 위임 중 — 총도독 해제 후 직접 명령 가능` 안내줄 + [군단 해제]. 5개 명령 줄 disabled, 시설·장수·마당 클릭 차단(캡처 리스너), `groupAction`·시설·증축·수송·전출·출진 진입점 이중 차단 | `js/app.js` `corpsLockOf`·`corpsLockNotice`·`corpsGuard`·`renderCorpsLock`·`releaseCityFromCorps` |
| ⑤ 월정산 | 방랑 재야 문구 교정(`새로 모습을 드러냈습니다`), `건설·증축 완공`(`진류 시장 Lv.2 완공`)·`건물 현황`(`Lv.1→2 진행 65%`, `완공 가능!`) 표시. `SK.noteBuild()`로 `s.buildLog` 기록 | `js/app.js` `noteBuild`·`runWanderers` 문구·`advanceMonth` 보고 |
| ⑥ 이동 턴 | `s.transitQueue` — `SK.transitTurns`(BFS 1칸=1턴, 최대 6). 수송·전출이 즉시 도착하지 않고 달마다 한 칸, 도착 시 `transitStep()`이 병력·금·군량·장수 풀기(자리 부족분은 출발 성). 성 내정 탭 `이동 중` 줄·월정산 `수송·장수 이동` 보고 | `js/app.js` `transitTurns`·`transitPush`·`transitStep`·`transitStripHtml`·`openTransportAmount`·`openTransfer`·`doTransferMany` |
| ⑦ 군단 침공 | 군단 성 침공 시 지원 요청 없이 `총도독 자체 방어` 창(버튼 [수성전 시작] 하나). 일반 지원군은 `arriveTurn`(1개월) 뒤 합류 — 이동 중이면 [수성전] 불참, [성에서 기다리기]로 미루면 합류. `reinforceStep()`이 도착 원군을 성에 푼다 | `js/app.js` `openPendingInvasion`·`startDefense`·`dispatchReinforce`·`reinforceStep` |
| 버전 | `?v=111` / `v5.88` — `index.html`·`manifest.webmanifest`·`sw.js`·`js/admin.js` | 버전 파일 |
| 검수 | `tools/v588_check.py` 45항목(7종·왕조 UI 회귀·콘솔 0) 로컬·라이브, `tools/v588_battle.py` 7항목(자동 수성 12턴 승리·공성 5턴 승리, 수비선 이탈 0·문 밖 출격 0). 스샷 `preview/v588/` | `tools/v588_*.py`·`preview/v588/` |

## ✅ v5.87b — 밸런스·시스템 9종 통합 (2026-11-24 · `?v=110`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 성 증축 | 아군 성을 `소도시(town) → 중도시(mid) → 대도시(capital)`로 승격. **이 성 금고에서 금 10,000** + 인구(13만/24만) + 평균 발전도(55/70, 농업·상업·성벽·민심 평균)를 채우면 된다. 승격하면 시설 칸 6→8→10, 인구 상한 26만→42만→70만(최대 병력=인구 17%), 성벽 겹수 1→2→3중, 도시 경제 배율 1→1.22→1.5, 명성 +300. 성 화면 **내정 탭 성 요약**에 `[승격 ▸]/[조건 보기]` 버튼, 시설 관리 메뉴에도 항목 | `js/app.js` `CITY_UP_RULES`·`cityDevAvg`·`canUpgradeCity`·`doCityUpgrade`·`openCityUpgrade`·`cityUpgradeRowHtml`·`applyCityUpgrades` |
| 증축 저장 | 성 종류는 정적 데이터 `SK.CITY`에 있어 새로고침하면 되돌아간다 → `s.cityUpgrade = {cityId: 'mid'|'capital'}`로 저장하고 `SK.load`·`SK.openCity`에서 `applyCityUpgrades`가 `SK.CITY`·슬롯을 다시 칠한다(옛 저장은 빈 객체) | `js/app.js` `SK.load`·`SK.openCity`·`newState` |
| 외교 친화도 | 세력별 **친화도 0~100**(기본 30, 동맹 80·휴전 55에서 유추). 외교·계략 → **[친화도 외교]** 창에서 **증정**(금 1,500 +12 · 쌀 3,000 +12)·**교환**(금 1,000→쌀 2,000 +6 · 쌀 2,400→금 1,000 +6). **휴전 40+ · 동맹 65+** 에서만 청할 수 있고, 기존 사자 창(휴전/동맹)은 친화도 게이지와 잠금 사유를 함께 보여 준다. 성사되면 친화도가 조약 수준(휴전 55·동맹 80)까지 오르고 명성 +25 | `js/app.js` `AFF`·`affinityOf`·`setAffinity`·`openAffinity`·`openPeaceTerms` |
| 명성 상향 | 성 함락 **350 + 대도시 150/중도시 75/관문·요새 50**, 세력 멸망 **1,200**, 전투 승리 **120~250**(격파 병력 비례), 수성 승리 **160**, 내정 명령 완료 **45**, 탐색 60, 외교 성사 25, 증축 300. v5.86까지 함락 +12였으므로 80성을 다 먹어도 1,000을 못 넘었다 — 이제 80성(약 3만)+27세력(약 3.2만)+내정·전투로 왕(40,000)·황제(60,000)에 닿는다. 작위가 오르면 그 자리에서 토스트 | `js/app.js` `FAME_GAIN`·`fameGainOf`·`fameAdd`·`finishAction` · `js/battle.js`(함락·수성·야전·세력 멸망) |
| 총도독 1성 | 군단 개방 조건 **내 성 4개 → 수도 밖 성 1곳**. 1~5성 편성, `runCorpsTurn`의 자동 해산 기준도 3성→1성으로 내려 1성 군단이 달마다 스스로 내정·징병하고 이웃을 친다. 수도는 여전히 직할(직할 1곳 보장). 군사 메뉴에도 항목 | `js/app.js` `openCorpsPanel`·`runCorpsTurn`·`GROUPS.military` |
| 오프닝 | 시나리오 카드 `(쫄리면 뒈지시던가~)` · 요약 "총 28명의 군주가 데스매치를 시작한다. 쫄리면 뒈지시던가~" · 개전 창에 동적 문구(`총 N명` = 성을 가진 세력 수) · 1월 연표 카드도 같은 톤. `data/historical_scenarios.json`·`data/scenarios.json`의 '동탁이 우리 왕따…' 문구 삭제 | `data/historical_scenarios.json`·`data/scenarios.json`·`js/app.js` `beginScenario`·`SC_NOTE` |
| 지휘 상한 | `SK.troopCapOf`를 고정 5,000/10,000에서 **기본 2,000 + 레벨(Lv당 +50 · Lv.21에서 +1,000) + 관직(도위 400 → 대장군 2,000) + 군주 명성(명성/12 · 최대 5,000)** 으로 바꿨다. 일반 최대 5,000 · 군주 최대 10,000. `SK.troopCapParts()` 하나를 관직창·장수 상세·안내 창이 함께 읽어 '기본+레벨+관직' 내역을 적는다. 관직 창에 **[지휘 병력 상한 안내]**(무관·문관 24단계 표), 장수 상세에 **[지휘 상한]** 버튼 | `js/data.js` `SK.troopCapOf`·`troopCapParts`·`officeTroopBonusOf` · `js/app.js` `openOfficeGuide`·`openAppoint`·`openAppointPick`·`showHeroInfo` |
| 출진 1칸 | v5.71의 **아군 성 경유 2칸 출진 삭제**. `SK.ROADS`·`SK.SEALANES`로 직접 이어진 인접 1칸만 후보에 오르고(`SK.deployViaCity`는 항상 null), 지도에서 먼 적성을 누르면 그 성에 붙은 아군 성으로 물러나거나 '출진 거리' 안내를 띄운다 | `js/app.js` `SK.openSortiePrep`·`openCitySheet`·`deployViaCity` |
| 관문 4칸 | `SK.SLOT_MAX` 관문 2→4 · 요새 3→4. 기본 건물은 그대로(관문 성벽, 요새 성벽+병영)라 옛 저장에 공짜 건물이 생기지 않고, 남는 칸에 병영·시장·농장을 지을 수 있다 | `js/app.js` `SLOT_MAX` |
| 보물 확률 | 한 테이블(전설 2%·영웅 10%)을 **얻는 자리별**로 나눠 고급을 낮췄다 — 탐색 0.8/5.2 · 공방 1.2/7.0 · 상인 2.0/9.5 · 성 함락 1.4/7.5 · 선택지 1.0/6.0(%). 상인 진열도 무작위 추첨에서 등급 확률 추첨으로 바꿔 전설이 무더기로 깔리지 않는다 | `js/app.js` `T_GRADE_SRC`·`gradeTableOf`·`SK.rollTreasureFrom`·`workshopCraft`·`explore`·`SK.rollTreasure`·`pickChoiceTreasure`·`advanceMonth` |
| 수지 균형 | 10,000금 증축과 커진 편성을 감안해 시장 수입 **+9%**(`marketGold` 110/180/280/400/560 → 120/200/310/440/610), 군량 유지 **1,000당 20→19(−5%)**. 24개월 무명령 정산 실측: 금 +11k~12k(증축 1회 가능), 군량은 10월 대수확으로 유지 | `js/app.js` `ECON` |
| 버전 | `index.html`·`manifest.webmanifest`·`sw.js`·`js/admin.js` `?v=110` / `v5.87b`, `sw.js` 등록 쿼리 주석 | 버전 파일 |
| 검수 | `tools/v587b_smoke.py` 23항목 · `tools/v587b_func.py` 20항목 · `tools/v587b_shots.py` 13항목(390×844) · `tools/v587b_play.py`(내정 3회 명성 +135·출진·6개월 정산, 오류 0) · `tools/v587b_econ.py`(24개월 수지) 전부 통과. v5.87a 왕조 UI 회귀 없음(성 헤더·명령줄 목판 배경 유지, 가로 넘침 0). 스샷 `preview/v587b/` | `tools/v587b_*.py`·`preview/v587b/` |

## ✅ v5.87a — 왕조 목판 & 비단 UI + 장수 Lv 뱃지 이름 옆 이동 (2026-11-24 · `?v=109`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| UI 테마 | AI Studio가 뽑아 준 '왕조 목판 & 비단' 오버라이드(`preview/v587_ai_studio.css`)를 **그대로 붙이지 않고 실제 클래스·화면에 맞게 고쳐** `css/game.css` 끝에 통합했다. 위 성 헤더·아래 명령줄은 주홍 목판(`#5c1a14→#3e100c`) + 금박 테두리(`#d4a64a`), 본문 카드·장수 카드·탭·모달은 비단(`#fff8e8→#f8eed8`) + 금갈색 테두리(`#9c7538`) + 받침 그림자(`#d4be94`) | `css/game.css` v5.87a 블록 |
| 시안 ≠ 실제 (고친 곳) | ① 탭은 `.city-tab`이 아니라 **`.ct-tab`** ② 모달 머리말은 `.modal-head`가 아니라 **`.modal h3`** ③ 아래 명령줄 글자는 `.city-groups .cmd b`(0,3,0)가 더 세서 `.city-commands .cmd`(0,2,0)로는 색이 안 바뀐다 → 두 선택자 모두로 다시 잡음 ④ 성 화면 '다음 달'은 **`#btn-city-next`** 라 시안의 `#btn-next-month` 규칙이 닿지 않아 붉은색으로 남았다 → `.city-groups .cmd.next`까지 함께 잡아 옥색(`#257350→#164731`)으로 | `css/game.css` |
| 대비 보정 | `.city-res .res`(#4a3c1d)가 `.city-res`의 글자색을 이겨 어두운 목판 위에서 묻혔다 → 금빛(#fff3cc, 실측 대비 17.63:1). `.hi-bars span`은 금빛 알약 위 글자를 어두운 갈색(#3a2607)으로 바꿔 읽히게 | `css/game.css` |
| 모달 버튼 범위 | 시안의 `#modal-root .modal button`은 창 **안쪽 목록 버튼**(주점 인재·시설 증축·건물 담당·증축/철거)까지 목판색으로 덮어 목록이 망가진다 → `.modal-actions .btn`(아래 확인·닫기 줄)만 목판색, 주 버튼(.btn-primary)은 옥색으로 한정 | `css/game.css` |
| Lv 뱃지 이동 | 장수 카드(`.gen-card`)의 `Lv.N`을 초상화 왼쪽 아래(`.gc-pt` 안 absolute)에서 빼 **이름 오른쪽**(`.gc-line1`)으로 인라인 배지로 옮겼다. 장수 상세 창은 제목 명패에 `Lv.N`을 붙이고 `hi-cls` 줄의 중복 `Lv.N`은 지웠으며, 다른 세력 장수 창도 `이름 · Lv · 등급` 순서로 맞췄다 | `js/app.js` `renderCityGens`·`showHeroInfo`·`openFactionHero` |
| 버전 | `index.html`·`manifest.webmanifest`·`sw.js`·`js/admin.js` 쿼리·표기를 `?v=109` / `v5.87a` 로 | `index.html`·`manifest.webmanifest`·`sw.js`·`js/admin.js` |
| 검수 | `tools/v587a_shots.py` 로컬 15항목 — 390×844 성 내정·장수 탭·장수 상세 3장: Lv 뱃지가 초상화 밖·이름과 같은 줄·이름 오른쪽(이름 x=64 < 뱃지 x=93)·`.gc-line1` 안, 모달 제목에 Lv, 성 헤더 목판색, 자원 글자 대비 17.63, 가로 넘침 0, 콘솔 0. `tools/v587a_more.py` — 지도·시설 탭·장수 명부·주점(창 안 버튼 12개 그대로)·시설 상세·인사 메뉴 회귀. `tools/v587a_narrow.py` — 390×680(명령줄 65px·글자 한 줄·넘침 0) + 월정산 확인 창. `tools/v587a_faction.py` — 다른 세력 장수 창(마등 Lv.3·B급). 스샷 `preview/v587a/` | `tools/v587a_shots.py`·`preview/v587a/` |

## ✅ v5.86b — 커스텀(에디터) 전장은 칠한 타일을 그대로 직접 렌더링 (2026-11-24 · `?v=108`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 원인 | `battle.js` 의 `draw()` 가 `assets/maps/v2/battle_${B.bgKey}.webp` 통이미지를 먼저 깔아, 에디터에서 `W`(강물)·`B`(다리)를 칠해도 평야 그림의 풀밭·십자길이 덮어 시각적으로 보이지 않았다 | `js/battle.js` `draw` |
| 판단 | `SK.startBattle` 이 `B.customTilesRender` 를 정한다 — `opts.customTiles === true`(에디터 [⚔️ 테스트 전투]) 또는 `mapKey` 가 `__` 로 시작하는 커스텀 전장. **정식 12종 전장은 그대로** 이 값이 `false` 라 `battle_*.webp` 렌더링이 100% 유지된다 | `js/battle.js` `startBattle` |
| 타일 렌더 | `B.customTilesRender` 면 통이미지 대신 `buildCustomTerrain()` 이 `B.tiles` 16지형(P R F M W S B G C D H T K A E V)을 64px 도트 타일로 한 번 그려 `B._terrain` 캔버스에 담고, 매 프레임엔 그 한 장만 얹는다. 잔디·도로(이어진 이웃 쪽으로만 뻗는 갈림길 모서리)·푸른 강물+물결과 모래 둑·나무판 다리(강이 좌우면 세로, 위아래면 가로로 건너고 난간·널빤지 이음)·돌벽돌 성벽(위아래가 벽이 아니면 윗면 밝은 띠·아래 그림자로 두께)·나무 문 두 짝 성문·산지 바위 봉우리·숲 나무 세 그루·기와지붕 관아·마당/본진/마을 바닥 | `js/battle.js` `CT`·`ctGrass`·`ctRoad`·`ctWaterTile`·`ctShallow`·`ctBridge`·`ctForest`·`ctMountain`·`ctWall`·`ctGate`·`ctHall`·`ctYard`·`buildCustomTerrain`·`drawCustomTerrain` |
| 어우러짐 | `drawWaterWaves()` 가 커스텀 전장에서도 물결을 흘리고, `drawTerrainTint`(성벽 덧칠·성문 금테)·`drawKeyProps`(망루·본성 그림)·`drawSites`(본진·마을 그림·점령 깃발)는 그 위에 그대로 얹힌다. 미니맵도 통이미지 대신 칠한 타일을 같은 색 계열로 줄여 그린다 | `js/battle.js` `drawWaterWaves`·`buildMinimap`·`MM_CUSTOM` |
| 에디터 | `runTestBattle` 이 `SK.startBattle({ …, customTiles: true })` 로 연다. 저장·불러오기·JSON 복사·천하맵 동작은 그대로이고 일반 주소(`?v=108`)에서는 여전히 `SK.adminMode !== true` 로 즉시 끝난다 | `js/patch_v585_map_editor.js` `runTestBattle` |
| 검수 | `tools/v586b_local.py` — 로컬 390×844 48항목 전부 통과: 일반 주소 흔적 0, 정식 평야전은 `customTilesRender=false`·타일 캔버스 없음·`bgKey=plain` 유지, 강물 두 줄+다리+성벽/성문을 칠해 테스트 전투 진입(공성 규칙·타일 100% 일치), 화면 캔버스 픽셀 직접 확인(강물 파랑 `#2f6a90`·다리 나무색·도로 흙색·성벽 회색·숲 초록·산지 바위색·마당), 전체 배율 스샷에 파란 강물 4,237px·갈색 7,414px, 미니맵 색 653종, 32×32(2048² 캔버스) 첫 그림 89~113ms, 성벽 없는 커스텀 전장(평야전 규칙)에서도 강물·다리 그대로, 후퇴 뒤 판 원상복구(장수 12·성 80·금 1,498), 콘솔 0. 라이브 `tools/v586b_live.py` 48항목 전부 통과. 스샷 `preview/v586b/`·`preview/v586b_live/` | `tools/v586b_local.py`·`preview/v586b/` |

## ✅ v5.86a — 관리자 전장맵 [💾 내 맵 저장] 슬롯 · 여러 새 맵 보관·불러오기·삭제 (2026-11-24 · `?v=107`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 저장 슬롯 | 전장맵 위 `[💾 내 맵 저장]` — 이름 칸의 이름으로 지금 타일을 `localStorage('samgukji-jojo-admin-maps-v1').savedBattleMaps` 에 `{ name, cols, rows, tiles:[행 문자열], savedAt }` 로 보관한다(이름→맵 객체, 최대 40개). 같은 이름이면 새 내용으로 갱신하고 상태줄이 갱신인지 새 보관인지 알려 준다. 기존 `battle`(작업 중인 편집본)·`world`(천하맵) 키는 그대로 함께 저장돼 어긋나지 않는다 | `js/patch_v585_map_editor.js` `saveCurrentAsSaved`·`saveStore` |
| 불러오기 | 전장 불러오기 드롭다운을 `── 기본 전장 ──` / `── 내 저장 맵 ──` 두 그룹으로 나눈다. 저장 맵은 `saved:<이름>` 값으로 `💾 이름 (24×24)` 처럼 보이고, 골라 `[불러오기]`하면 타일·크기·이름이 그대로 되살아난다. 저장한 것이 없으면 `아직 저장한 맵이 없습니다` 안내 항목 | `fillBattleMapOptions`·`loadSavedMap` |
| 삭제 | `[🗑️ 삭제]` — 고른 저장 맵을 5초 안에 `[🗑️ 정말 삭제?]`로 한 번 더 눌러야 지운다(한 번 누름은 확인 단계). 기본 전장은 지우지 않는다 | `deleteSavedMap`·`resetDeleteArm` |
| 호환·경계 | `새 맵`·`불러오기`·`테스트 전투`·`JSON 복사`·`🌏 천하맵` 모두 그대로. 일반 주소(`?v=107`)에서는 `SK.adminMode !== true`로 파일이 즉시 끝나 DOM·localStorage를 건드리지 않는다 | `js/patch_v585_map_editor.js` |
| 검수 | `tools/v586a_local.py`·`tools/v586a_live.py` — 로컬·라이브 390×844 각 58항목 전부 통과: 일반 주소 흔적 0, `테스트맵1`·`테스트맵2` 연달아 저장(저장소 키 `savedBattleMaps`·tiles 행 문자열·기존 battle/world 유지), 새로고침 뒤 두 맵 유지, 불러오기 타일 100% 일치, 같은 이름 덮어쓰기 안내, 저장 맵으로 테스트 전투 진입(공성 규칙·타일 일치·판 원상복구), 두 번 눌러 삭제·새로고침 뒤에도 유지, 기본 전장 삭제 차단, JSON 복사·천하맵 회귀, 콘솔 0. 스샷 `preview/v586a/`·`preview/v586a_live/` | `tools/v586a_local.py`·`tools/v586a_live.py` |

## ✅ v5.85 — 관리자 전장 타일 맵 에디터 · 천하 전략 지도 편집기 (2026-11-24 · `?v=105`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 진입 | `?admin=1` 패널의 탭 줄에 `[🗺️ 전장맵] [🌏 천하맵]`이 붙고, 누르면 편집기가 그 위에 열린다(닫으면 관리자 패널로). 일반 주소(`?v=105`)에서는 `SK.adminMode !== true`라 파일이 즉시 끝나 DOM·localStorage를 한 번도 건드리지 않는다 | `js/patch_v585_map_editor.js`·`index.html` |
| 전장맵 | 엔진 `SK.MAPS`(12종: 평야·도하·산·밀림·협곡·야영·수전·요새·성 1·2·3중)를 그대로 불러오고, `SK.TERRAIN`의 16지형(P R F M W S B G C D H T K A E V) 브러시로 터치 칠하기, 되돌리기 20단계, ＋/－ 확대(0.6~4배), 이동 모드 끌기, 크기 16/20/24/28/32, 새 맵, 초기화 | `js/patch_v585_map_editor.js` `buildBattleSection`·`renderBattle` |
| 테스트 전투 | `[⚔️ 테스트 전투]` — 편집한 타일을 `SK.MAPS['__map_editor']`·`SK.MAP_META`(A·E·V에서 본진·마을 자리 자동 추출)로 등록해 실제 `SK.startBattle`로 전장에 들어간다. 성벽(C)·성문(G)이 있으면 공성전 규칙(성문 내구도·`SK.siegeMapKey`), 없으면 평야전 규칙. 내 장수 최대 6명(없으면 일반 부대 3기)이 나간다. **판은 모래판** — 시작할 때 `SK.state`·도감(`samgukji-jojo-codex`)을 스냅숏하고 `SK.save`를 잠근 뒤, 전투가 끝나 `SK.showMap`을 거치는 순간(승리·패배·후퇴 모두) 원상복구하고 임시 거점·전장을 지운다. 끝나면 편집기가 다시 열린다 | `js/patch_v585_map_editor.js` `runTestBattle`·`restoreSandbox` |
| 천하맵 | 엔진 `SK.CITY_LIST`(80거점)·`SK.ROADS`(104)·`SK.SEALANES`(7)를 2000×1333 픽셀로 옮겨 `assets/map_bg.webp` 위에 세력색 점·금색 육로·청색 해로로 그린다. 거점 검색·선택, 이름/유형/세력/전장 유형/기본 병력/방어도/좌표 편집, 지도 터치로 위치 이동(`📍 위치 찍기`), 새 거점 추가·삭제, 길 연결/해제, ＋/－·전체 보기 | `js/patch_v585_map_editor.js` `readEngineWorld`·`renderWorld`·`bindWorldPointer` |
| 복사·적용 | `[📋 JSON 복사]` — 전장은 `{cols,rows,rows:[…],meta}`(엔진 투입 형식), 천하는 원본 대비 diff `{worldBounds,cities:{add,update,remove},roads:{add,remove},seaLanes}`. `[🗺️ 지도에 적용]`은 이번 판만 `SK.CITY.u/v`·`SK.ROADS`·`SK.SEALANES`를 고쳐 `SKMap.refresh()`로 미리 보여 준다(저장 안 함 · 새로고침하면 원래대로) | `js/patch_v585_map_editor.js` `battlePayload`·`worldDiff`·`applyWorldPreview` |
| 저장 | `localStorage('samgukji-jojo-admin-maps-v1')` — 전장 타일 줄과 천하 거점·길 편집본이 남아 다음에 열 때 이어진다 | `js/patch_v585_map_editor.js` `saveStore` |
| 검수 | `tools/v585_local.py` — 390×844 로컬 51항목 전부 통과: 일반 주소에 에디터 흔적 0, 관리자 탭 7개, 기존 전장 24×24 로드, 터치 드래그 칠하기→저장→Undo, 확대, 거점 80·길 104 읽기, 위치 찍기, 길 연결/해제, 거점 추가·삭제, diff 복사(클립보드 확인), 지도 적용(SK.CITY 좌표 일치), 테스트 전투 진입(편집 타일 그대로·공성 규칙·본진 5·성문 1), 후퇴 뒤 판 원상복구(장수 12·성 80·금 1,498·턴 1 동일, SK.save·SK.showMap 복구), 승리(`forceVictory`) 뒤에도 판·포로·명성 그대로이고 그 뒤 포로·멸망 창이 뜨지 않음, SK.modal 복구(연속 두 번째 테스트 전투 뒤에도), 콘솔 0. 라이브 `tools/v585_live.py` 25항목 전부 통과. 스샷 `preview/v585/` | `tools/v585_local.py`·`preview/v585/` |

## 📌 다음 패치 대기 (사용자 킵)

- **일기토 미니게임화** (사용자 요청, 2026-11-21): 전투 중 일기토를 별도 미니게임으로
- **v5.87+ 대개편 킵 목록 (사용자 요청, 2026-11-24)**:
  1. ~~**성 증축**: 소도시 → 중도시 → 대도시 승격~~ → **v5.87b 완료(`?v=110`)** — 금 10,000 · 인구·평균 발전도 조건, 시설 6→8→10칸·인구 상한·성벽 겹수·수입 배율 확장
  2. **UI 전면 개편 (시안 먼저)**: 메인 성/내정 화면 및 탭 모달/상세 화면이 너무 밋밋해 보이지 않게 삼국지 고전 전략 감성·입체감 강화 (시안 컨펌 후 구현)
  3. **경제·전투 전체 밸런스 재조정**: → **v5.87b 1차(`?v=110`)** 금 수입(시장 +9%)·군량 유지(−5%) 손봄, 전면 재조정은 남음
  4. ~~**외교 친화도·증정·교환**~~ → **v5.87b 완료(`?v=110`)** — 0~100 친화도, 증정(금 1,500/쌀 3,000 +12)·교환 +6, 휴전 40+·동맹 65+
  5. ~~**명성·관작 밸런스**: 왕(60,000)~~ → **v5.87b 완료(`?v=110`)** — 함락 350~500·세력 멸망 1,200·전투 120~250·내정 45
  6. ~~**총도독(군단) 개방 완화**~~ → **v5.87b 완료(`?v=110`)** — 수도 밖 성 1곳부터 1~5성 위임
  7. ~~**장수 레벨 배지 위치**: 초상화를 가리지 않게 이름 옆으로 이동~~ → **v5.87a 완료(`?v=109`)**
  8. ~~**오프닝 문구 교체**~~ → **v5.87b 완료(`?v=110`)** — "총 N명의 군주가 데스매치를 시작한다. 쫄리면 뒈지시던가~"
  9. ~~**장수 지휘 병력 상한 & 관직 안내 + 출진 거리**~~ → **v5.87b 완료(`?v=110`)** — 기본 2,000 + 레벨(+50/Lv·+1,000) + 관직(+400~2,000) → 일반 5,000·군주 10,000, 관직창·상세·안내창 표기; 경유 2칸 출진 삭제(인접 1칸만); 관문·요새 4칸
  10. ~~**고급 보물 드롭률 하향**~~ → **v5.87b 완료(`?v=110`)** — 자리별 등급표(탐색 전설 0.8%·영웅 5.2%, 공방 1.2/7.0, 상인 2.0/9.5, 성 함락 1.4/7.5)

## ✅ v5.83a — 장수 세부창 중복 '특기 —' 줄 제거 (2026-11-24 · `?v=103`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 중복 줄 제거 | 아군 장수 세부창(`showHeroInfo`)·다른 세력 장수 세부창(`openFactionHero`)에서 병과 줄 바로 아래에 `특기 — 패왕의 호령`처럼 고유 특기 박스와 **다른 이름**이 작게 겹쳐 보이던 줄을 걷어냈다. 이제 ① 병과·역할·Lv 줄 → ② 「고유 특기」 박스 → ③ 「필살기」 박스 순서로만 보인다. 쓰임이 없어진 `.hi-skill` 규칙도 지웠다 | `js/app.js` `showHeroInfo`·`openFactionHero` · `css/game.css` |
| 도움말 정리 | 전투 규칙 도움말의 《장수 정보》의 「특기」 → 「고유 특기」로 표기를 맞췄다 | `js/app.js` `bg-rule` |
| 그대로 둔 곳 | 주점 인재 줄(`병종 · 특기`)·도감 상세(`고유특기 — 이름`)는 고유 특기 박스가 함께 있지 않아 같은 중복이 아니다 — 도감은 그 줄이 유일한 특기 표기라 남겼다 | `openTavern`·`openCodexGen` |
| 검수 | `tools/v583a_clean.py` — 로컬·라이브 14항목 전부 통과(세부창 두 곳 '특기 —' 0, 고유 특기·필살기 박스, 순서, `.hi-skill` 0, 소스 잔재 0, 콘솔 0). 스샷 `preview/v583/clean_detail.png` | `tools/v583a_clean.py` |

## ✅ v5.83 — 관리자 모드(?admin=1) · 전 세력 AI 관전 ×1~×10 · 장수/보물/병과 편집 (2026-11-24 · `?v=102`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 진입 | 주소에 `admin=1` 이 있을 때만 `js/admin.js`가 화면을 만든다. 일반 주소(`?v=102`)에서는 `SK.adminMode=false` 하나 말고 DOM·저장소를 건드리지 않는다. 관리자 모드에서는 오른쪽 위에 `🛠️ 관리자` 플로팅 버튼이 떠 어느 화면에서든 도구 서랍을 연다. 뒤로가기는 패널만 닫는다 | `js/admin.js`·`css/game.css` `.adm*`·`js/backguard.js` |
| AI 관전 | 기존 `?dev=hojin` 관전 엔진을 관리자 모드에도 연결하고 배속을 `일시정지·×1·×2·×5·×10`(1.5초/0.75초/0.3초/0.15초에 한 달)로 넓혔다. 플레이어 세력을 포함한 전 세력이 내정·징병·출진하고, 전장은 자동 ×4 — 관리자 관전에서는 전장 공격력 ×4·행동 간격 6배로 한 판을 몇 초에 결산한다. 관전 바/패널에 연월·남은 세력·1위·총 병력·전장 상태가 보인다 | `js/app.js` `OBS`·`devObsBattle`·`js/battle.js` `paceMs` |
| 장수 편집 | 701명을 이름 검색·세력·등급으로 걸러 능력치(무력·지력·정치·매력)·레벨·충성·등급·병과·고유 특기(40종 중 선택)·소속 성(내 성으로 이동/영입)·소속 성 병력을 실시간 수정. 아군 장수는 `heroes` 인스턴스, 적·재야 장수는 `SK.GENERALS`+성 `genIds`를 함께 고친다 | `js/admin.js` `applyGen`·`moveGeneral` |
| 보물 편집 | 350종을 이름·등급으로 걸러 아군 보물고에 **지급/회수**(장착 중이면 장착 해제)하고, 등급·설명·능력치(무력·통솔·지력·정치·매력·이동·사거리)를 고친다 | `js/admin.js` `applyTree`·`toggleTreeOwned` |
| 병과 편집 | 18병과의 기본 공·방·지력·이동·사거리·MP와 책략 4종의 위력/효과 %·쿨타임·MP를 고친다. 병과 `ji`는 부대 지력에 더해지고(0이면 예전과 같음), 쿨타임은 0이면 예전과 같고 2면 한 턴 쉰다 | `js/battle.js` `makeAlly`·`skCdLeft`·`spendSkill` |
| 저장·복사 | 고친 값은 `localStorage('samgukji-jojo-admin-v1')`에 자동 저장되어 새로고침·재접속에도 남는다. `[📋 변경사항 복사]`는 원본과 다른 값만 `{generals[],treasures[],classes[]}` diff JSON으로 clipboard에 넣고, `[♻️ 기본값 초기화]`는 기억한 원본으로 되돌린다 | `js/admin.js` `buildDiff`·`resetAll` |
| 검수 | `tools/v583_admin.py` — 일반 주소에 관리자 흔적 0, 관리자 진입·탭 5개, 관전 ×5/×10 진행·일시정지, 장수 수정 즉시 반영·새로고침 유지, 보물 지급/등급·능력치, 병과 수정, diff 복사, 초기화, 콘솔 오류 0. `tools/_cls_battle.py` — 병과 지력 +15가 부대 지력에 반영, 쿨타임 2 설정 후 재시전 차단 | `tools/v583_admin.py`·`tools/_cls_battle.py`·`preview/v583/` |

## ✅ v5.82 — 고유 특기 40종 · S급 필살기 개성 · 장수 중복 영입 방지 · 세부창 필살기 설명란 (2026-11-24 · `?v=101`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 고유 특기 40종 | 장수 701명 전원의 특기를 **전투 25 · 하이브리드 5 · 내정 10 = 40종**으로 다시 나눴다. 등급이 아니라 **무력 vs 지력·정치·병과**로 배정한다 — 무력 85의 B급 장수 `장임`도 `복병`(숲·산지 치명 +15%p·회피 +12%p)을 받는다. 무력 78 이상에게 내정 특기가 붙는 경우 0명. 수치는 그 장수 능력치에 따라 0.85~1.2배(무력 90 장수의 선봉돌격은 +21%). 배정 `전투 399 · 하이브리드 205 · 내정 97` | `tools/v582_passives.py` → `data/unique_passives.json` |
| 전투 특기 실제 동작 | 25종이 `battle.js` 계산 자리마다 붙는다 — 선봉돌격(1턴 +20%)·궁수저격(2칸 밖 +18%)·일기토(인접 적 1명 +22%)·복병(숲 치명 +15%p)·철벽수비(피해 -15%·반격 +20%)·공성파괴(성문 +20%·방어 25% 관통)·혈전(HP 절반 이하 공격 +25%·흡혈)·연격(28% 추가타)·기마돌파(2칸 돌격 +20%)·위압(적 사기 -6, 회심 2배)·지휘(인접 아군 공·방 +8%)·책략간파(계략 -25%·상태이상 저항 +20%p)·독공(중독 6%/턴)·화공(화상 8%/턴)·사기진작(턴 MP +6·아군 사기 +4)·창벽(기병 +25%·반격)·쾌검(공격 뒤 회피 +15%)·불굴(1회 사망 무효)·급습(옆·뒤 +20%·치명 +10%p)·신속(이동 +1)·군의술(턴 치유)·책략극대(계략 +20%)·방진(인접 아군 있으면 방어 +12%)·야습(미행동 적 +22%)·추격(처치 시 30% 한 번 더, 실패하면 인접 적 25%) | `js/battle.js` `vpAtkMul`·`vpTakenMul`·`vpOnHit`·`vpTurnStart`·`applyDamage`·`calcGateDamage` |
| 내정 특기 실제 동작 | 10종과 하이브리드 5종의 내정 몫이 성 단위로 돈다 — 재정가(금 +12%)·둔전가(군량 +12%)·개간가(개간 효과 +15%, `CMDS.farm`에 새로 연결)·조련관(훈련 +15%)·건축가(건설비 -10%)·의원(치료비 -15%·회복 +15%)·등용관(등용 +10%p)·첩보관·외교관·징병관. `cityPassivePct`가 `adm`을 먼저 읽어 하이브리드(지장·문무겸전·군략가·의장·모사)의 내정 몫도 함께 반영 | `js/app.js` `cityPassivePct`·`cityAdminPct`·`CMDS.farm` |
| S급 필살기 개성 | 대표 36명은 손 설계(계획안 그대로), 나머지 S급 24명은 병과·능력치로 자동 차별화 → **60명**. 이름·대사·그림은 그대로 두고 효과만 바꿨다. 방어무시(여포 100%·허저 40%·황충 30%)·처치 시 재행동(여포·장료)·HP 비율 추가피해(관우 HP 50% 이하 +70%)·잃은 병력 비례(방덕)·치명 확정(안중근 ×1.8)·MP 회복/흡수(제갈량·사마의)·3~4칸 직선 관통(손권·마초·광개토·육손)·전장 전체 사기/화상(이순신·세종)·가리기(전위, 인접 아군 피해 40% 대신 받음 3턴)·자기 HP 소모(계백)·방어 누적 감소(연개소문). 엔진에 `line`·`allyHit`·`selfBuff`·`adjacentBuff`·`stun`·`burn`·`execute`·`lowHpBonus`·`shred`·`onKill`·`enemyAll`·`cover`를 새로 넣었다 | `tools/v582_ult.py` → `js/ult_v582.js` · `js/battle.js` `applyUlt`/`ultStrike` |
| A급 상한 유지 | 개성 표는 장수 명부가 들어온 뒤(`SK.setGenerals`)에 적용한다. 그래야 실제 등급을 안다. A로 재산정된 장수(하후돈·황충·전위·손책 등)는 `SK.tuneUltToA`를 태워 단일 123%·범위 86%·직선 90%·기절 40%·흡혈 35%로 낮추고, 한 줄 설명도 조정된 수치로 다시 만든다 | `js/data.js` `tuneUltToA`·`setGenerals` · `js/ult_v582.js` `SK.applyUlt582` |
| 장수 중복 영입 방지 | 제보된 유비군 `장임` 2마리 문제. 주점·포로 등용·탐색 이벤트·이간계·항복 합병·지원군·총도독 점령 등 **모든 영입 경로를 `SK.addHero` 하나로 모아**, 이미 내 장수에 같은 `genId`(없으면 같은 이름)가 있으면 넣지 않는다. 저장을 열 때도 `SK.dedupeHeroes`가 `s.heroes`·성 `genIds`의 중복을 1명만 남기고 정리(기존 세이브도 자동 청소) | `js/app.js` `SK.addHero`·`SK.dedupeHeroes`·`SK.load` |
| 세부창 필살기 설명란 | 아군 장수 상세(성·인재·출진)와 다른 세력 장수·주점 상세의 `고유 특기` 박스 아래에 **필살기 이름 · S/A 등급 · 한 줄 효과 · 대사 · 전투당 1회** 박스(`hi-ultimate`)를 넣었다. A급은 보랏빛 테두리로 구분. 특기·필살기 박스의 제목이 두 번 나오지 않게 효과 문구의 제목 머리를 걷어내고, 설명 안의 굵은 수치가 줄바꿈되지 않도록 `> b`로 좁혔다 | `js/app.js` `ultBoxHTML` · `css/game.css` `.hi-ultimate` · `tools/v582_passives.py` |
| 검수 | `tools/qa_v582.py` — **64항목 전부 통과**(특기 701명·40종·장임 전투 특기·무력 78↑ 내정 0명, 내정 반영, addHero 거부·옛 세이브 정리, 세부창 필살기 박스, S 45명 설명, 60명 반영, 개성 11종, A급 상한, 특기 25종 계산·상태이상·치유·오라, 필살기 직선·재행동·회복·전체 사기·HP 소모·MP 흡수·가리기, 자동전투, 콘솔 0건). 스샷 `preview/v582/` | `tools/qa_v582.py` |

## ✅ v5.81 — 대규모 밸런스·스킬·특기·보물 350·AI 강화 (2026-11-24 · `?v=100`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 병과 4스킬 개편 | 13병과의 스킬을 사용자 개편안대로 다시 썼다. **군주** 고무(전 아군 공방+3%·3턴)·제왕의 위엄(주변 2칸 45%+사기-5) · **창병** 창진(전방 2칸 일렬 최대 2명 120%·기병 +60% 추가타)·연격창(주변 2칸 150%+자기 방어+10%)·천장관통(전방 가로 3칸 150%·방어 25% 관통) · **기병** 마상돌격(138%+20% 이동불가)·기마돌격태세(100% 후 공+20%)·철기돌파(세로 2명 150% 후 적 뒤 칸 돌파) · **등갑병** 철벽방어(100% 후 방+20%)·철벽진격(180% 후 방+30%) · **궁수** 조준사격(치명+10)·화시(책략→물리 범위)·백발백중(130%×2) · **풍수사** 3번 산천대진(병력 30% 회복)·4번 산천진법(아군 전체 10% 치유) · **연노병** 천노사격(61%×4) · **검병** 일섬(100% 후 방+10%)·무아지경(100% 후 공+25%·사기+10) · **무도가** 연환권(95%×2·치명+15)·유연신법(회피+25%·이동+1·사기+6)·파천격(175%·관통35%·기절35%)·암살일격(210%·적 HP 50% 이하 +30%) · **야수병** 맹수습격(140%·치명+15)·포효(공-15%·위축·사기-15)·광폭화(공+35%·회피+15%·사기+10)·백수급습(210%·기절30%·이동불가30%·사기-10). 새 실행 형태 `line2`·`range2`·`rowFront`·`colBehind`(+`dash:behind`)·`powerArea`·`healAll`을 전투 엔진에 넣어 실제로 여러 칸을 때리고 돌파한다 | `data/classes.json` · `js/data.js` `applyClassData` · `js/battle.js` `trySkillAt` · `castInstant` |
| 병과 패시브 | 무도가(치명+10%·회피+10%) · 야수병(숲·산지에서 치명+15%) · 무희(생존 시 아군 전체 회피+8%·치명+5%) · 군악대(생존 시 아군 전체 공방+5%·매 턴 사기+3). 오라는 반경이 아니라 진영 전체에 걸린다 | `SK.CLASS_PASSIVE` · `classAuraPhase` · `calcDamage`/`critChanceOf` |
| 내정 시설 철거 | 시설 카드마다 `[철거]` 칩 + 상세창 `철거 — 공터로 되돌리기`. 확인 창(시설명·Lv·담당 해제·건설비 미환급 안내)을 거쳐 슬롯을 공터로. 담당·부장은 해제되고 그 달 행동이 돌아온다 | `demolishSlot` · `.sc-demolish` · `renderCitySlots`/`openSlot` |
| 난이도 3단계 | 게임 시작(시나리오·세력 선택) 화면에 **보통 / 어려움 / 패왕**. 어려움 = 적 스펙 +12%·징병 +25%·공세 +20%·침공 유예 2개월, 패왕 = +25%·+50%·+40%·1개월. 적 부대 atk·def·최대병력·훈련도와 예상 병력 카드까지 배율이 함께 오른다 | `DIFFICULTIES` · `renderDiffRow` · `startBattle` 난이도 보정 · `enemyFieldForecast` |
| 전장 AI | 타깃을 **킬각 > 피 적은 아군 > 풍수사·무희·군악대 > 원거리** 순으로 고른다(일점사). 원거리는 붙으면 한 칸 물러나 쏘는 자리를 고르고(카이팅), 진형은 탱커 전열·원거리·보조 후열로 세운다. 다인 타격 기술·필살기의 가치를 묶어서 계산해 2인 이상이면 적극 사용 | `enemyAct` 타깃 점수 · `DEPLOY_RANK` · `planSupportSkill` · `planUlt` |
| 전략 AI | AI 장수 레벨을 내 주력 상위 5명 평균에 맞춰 달 +2씩 끌어올리고(난이도 배율), 성마다 S·A급 에이스에게 병력을 몰아준다(S ×1.35·A ×1.2·후열 B/C ×0.85). `aiPowerScale`을 6→3개월부터 조기 가동, 수비가 가장 약한 내 성을 문턱 15% 낮춰 기습하고 경고에 (기습)을 적는다 | `runAiDomestic` · `aiLevelGoal` · `aiPowerScale` · `planPlayerInvasion` · `makeNamedEnemy` 병력 배분 |
| A급 필살기 개방 | A급(원본 244명 + 승격 A)에게 병과 묶음별 필살기를 하나씩. 단일 120~128% · 범위 82~90% · 버프/디버프 ±10~14%로 S급보다 한 단계 낮고, 컷인도 `cutinTier:'A'`로 작고 조용하다(진동 3). 등급 재산정으로 A가 된 장수(하후돈 등)의 옛 S급 필살기도 이름·대사·그림은 남기고 수치만 125%·컷인 A로 낮춘다. 필살기 버튼 표기도 S·A급 공용으로 | `SK.makeAUltimate` · `ensureAUltimates` · `ultOf` · `castUlt`/`showUltCutin` |
| 특기 전면 개편 | 642명 전원을 다시 나눴다. **S·A급은 전투 9종**(이동 비례 피해·처치 시 재행동·반격 피해·흡혈·치명·방어 관통·사기 감소 방어·매 턴 MP 회복·성문 추가 피해) — 실제 전투 계산(`calcDamage`·`applyDamage`·`counterMulOf`·`calcGateDamage`·턴 시작 MP)에 연결. **B·C급은 행정 8계열**(금·군량·건설 할인·등용 성공률·외교 성공/비용·첩보·보급 절감·모병/치료) — `cityAdminPct`로 성 단위에 합산해 건설비·등용·항복 권고·치료비·출진 보급·자동 징병에 반영. 옛 '공격 시 아군 공격력 +%' 282건은 0건 | `data/unique_passives.json` · `js/battle.js` `pasFx` · `js/app.js` `cityAdminPct` 등 |
| 보물 350종 · 175:175 | 기존 250종에 100종 추가(일반 +60·희귀 +30·영웅 +10, 전설 64 유지) → **일반 95·희귀 100·영웅 91·전설 64 = 350종**. 전 보물에 `origin`을 달아 **한국 175 : 삼국지 175**. 드롭 편중 원인(일반 35종이 전부 한국 보물인데 일반 가중치가 가장 높았고 진영을 보는 규칙이 없었음)을 고쳐 `rollTreasureFrom`이 등급→진영(최근 10개 번갈아)→같은 진영 안 지역 힌트 순으로 뽑는다. 전투·탐색·공방·상단·몸값·선택지 전 경로에 적용 | `data/treasures.json` · `SK.rollTreasureFrom` · `rollTreasure`/탐색/`workshopCraft`/`pickChoiceTreasure` |
| 도감 표기 | 보물 도감에 `한국 보물 175종 · 삼국지 보물 175종 — 합 350종` 줄, 보물 상세에 진영 표기 | `codexRefresh` · `openCodexTre` |
| 검수 | `tools/qa_v581.py` — 50항목 전부 통과(데이터 350/175:175·등급, 13병과 스킬 데이터, 창진 2명·천장관통 3명·철기돌파 돌파·화시 범위·산천진법 전체 치유·유연신법 회피/이동·백수급습 기절, 무희/군악대 오라, A급 필살기 컷인, 난이도 3단계·적 스펙 1.25배, 철거, 특기 9+8종, 보물 추첨 50:50, 도감 350, 콘솔 0건). 스샷 `preview/v581/` | `tools/qa_v581.py` |

## ✅ v5.78 — 관직 일괄 서임 · 마지막 성 전원 포로 · 세력 멸망 코믹 속보 (2026-11-23 · `?v=96`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 관직 일괄 서임 | `누구에게 관직을 내릴까` 화면에서 지금 명성·공훈으로 오를 수 있는 장수가 2명 이상이면 `[일괄 관직 서임 (N명 · 월 봉급 +G)]` 버튼. 누르면 각자 현재 분과(무관/문관)에서 열리는 가장 높은 자리를 한 번에 받고, 인원·총 증가 봉급을 토스트로 알린 뒤 목록을 다시 그린다. 봉급 증감은 서임 전후 `heroSalary` 실값 차이 | `batchOfficeCandidates` · `openAppoint` · `.ap-batch` |
| 마지막 성 전원 포로 | 세력의 마지막 성을 함락하면 기존 **「최대 2명」·「군주 제외」**를 풀고 그 성에 남아 있던 적 장수 전원(군주 포함, 이미 내 장수인 인물 제외)을 포로 목록으로. 군주도 등용·석방·억류 대상에 그대로 오른다 | `rollPrisoners({all:true})` · `battle.js victory` |
| 거절·석방 → 재야 | 등용 실패·석방·억류 자리 부족으로 풀려난 장수는 어느 성에도 속하지 않은 재야가 되어 그 성 주점 명단에 다시 앉는다. 나라를 잃은 옛 군주는 `s.exLords`로 주점 필터(`isLordOnly`)에서 빼 준다 | `SK.wildRelease` · `SK.isExLord` · `s.exLords` |
| 멸망 코믹 속보 | 화면 중앙 `세력 멸망 속보` 코믹 카드 — 깃발(세력색·표식)·`○○군 멸망!`·멸망 인장 `亡`·군주 초상에 땀방울/눈물 연출·말풍선 마지막 대사·포로 안내. 플레이어 함락은 `[포로 N명 처리하러 가기 →]`, AI끼리 멸망은 `[확인]` | `SK.showFallBanner` · `SK.showFallBanners` · `.fb-*` (`css/game.css`) |
| 군주 마지막 대사 | 190년 28세력 + 200·208·220년 판 세력까지 36개 세력 id 사전(`SK.FALL_LINES`). 세력 이름·군주 이름으로도 찾고, 없으면 범용 대사 | `js/data.js` `SK.FALL_LINES` · `SK.fallLineOf` |
| 표시 순서 | 플레이어 공성: 승전 창 → `[포로를 처리한다]` → 코믹 속보 → 포로 처리 창. AI 점령·총도독·항복 권고로 0성이 된 세력은 `s.fallQueue`에 쌓였다가 **월정산 창보다 먼저** 차례로 뜨고, 배너를 넘기면 월정산이 이어진다 | `s.fallQueue` · `pruneLandlessFactions` · `advanceMonth` |
| 검수 | `tools/qa_v578.py` — 23항목 전부 통과(일괄 서임·봉급 증가·새로고침, AI 멸망 큐→속보→월정산, 공성 승전 뒤 군주 포함 7명 포로, 속보 버튼→포로 창, 석방 뒤 주점 명단, 콘솔 0건). 스샷 `preview/v578/` | `tools/qa_v578.py` |

## ✅ v5.77 — 적 장수 퇴각 (2026-11-23 · `?v=95`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 장수 증발 수정 | 성을 함락당한 세력의 장수 중 포로·등용되지 않은 이들이 같은 세력의 **남은 성(지도상 가장 가까운 곳)으로 퇴각**. 남은 성이 0이면 기존대로 해산(멸망). 사용자 제보: 맹획군 `영창`이 남아 있는데 `운남` 함락 뒤 맹획·축융·올돌골이 사라짐 | `retreatEnemyGens` (`SK.retreatEnemyGens`) |
| 적용 4경로 | ① 플레이어 공성 승전(승전 창에 "장수 N명은 ○○으로 퇴각했습니다") ② 항복 권고 성공(토스트) ③ 총도독 자동 점령(군단 결산 줄) ④ AI끼리 성 점령(옛 점령군 장수 덮어쓰기 방지) | `battle.js victory` · `surrenderStrike` · `runCorpsTurn` · `resolveAiRaid` |

## ✅ v5.76 — A급 17인 초상 교체 (2026-11-23 · `?v=94`)

A급 17인 초상을 5×4 시트에서 투명 WebP 256px로 잘라 교체하고 art manifest만 갱신했다(동작 변화 없음).

## ✅ v5.75 — 총도독(군단) · 병력 비례 AI 스케일링 · 보물 250종 세트 · 버그 5종 (2026-11-23 · `?v=93`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 총도독(군단) | 지도 『총도독』 배지·세력일람에서 3~5성(수도 제외)을 묶어 총도독 1명에게 위임. 달마다 자동 내정·징병 → 후방→전방 병력·금·군량 수송 → 이웃 적성 자동 공략·점령. 3성 미만이면 자동 직할 복귀, 해산/수정 지원 | `openCorpsPanel` · `runCorpsTurn` · `s.corps` |
| AI 스케일링 | `aiPowerScale`(내 평균 병력 ÷ 적 평균, 0.8~2.2)을 적 월 징병·병력 상한과 침공 판단·병력 상한에 반영 | `runAiDomestic` · `planPlayerInvasion` · `aiPowerScale` |
| 버그① 출진 체크 | 선택된 장수만 `✓`·병력칸 활성, 미선택은 `○`·흐림·비활성 | `heroPickRow` · `openDeploy refresh` · `.hero-pick.off` |
| 버그② AI 동맹 | 세력일람에 `🤝 동맹 N` · `🕊 휴전 N` 배지와 조약 줄 | `aiPactCountsOf` · `openFactionList` |
| 버그③ [개간] 안내 | 없는 버튼 문구를 `시설 관리 → 농원 증축`으로 교정, 시작 군량 13개월치 + 성마다 유지비 4개월치 바닥 | `ECON.startFoodMonths` · `newState` |
| 버그④ 2칸 경유 | 아군 거점 경유 출진 시 `(○○ 경유)` 표기 | `deployViaCity` · `openDeploy` |
| 버그⑤ 방어 공백 | 전방 성 장수 1명 이하 — 성 요약·침공 창·수성전 배치 창 경고 | `renderCityDev` · `openPendingInvasion` · `openDefenseDeploy` |
| 보물 세트 | 250종 유지, `type` 6계열 3종 이상 영구 세트(공격·방어·세수·대수확). 도감 『보물』 탭 요약 → [보물 세트 효과] | `TREASURE_SETS` · `treasureSetState` · `openTreasureSets` |

## ✅ v5.74 — 원정 등급 테두리 4색 · 필살기 3×3 · 장비 재정립 · 공훈 보상 · 인연 24종 (2026-11-23 · `?v=92`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 등급 테두리 | 본편 기준 4색(`S #c42828` · `A #7742a3` · `B #2559ab` · `C #33764a`)을 원정의 모든 초상화에. 등급은 `SK.tierOfPerson()`(실제 `tier` 필드) — 내 원정단·대기실 이름배지·대기실 상세·도감·뽑기 결과·전투 카드·필살기 컷인 | `js/expedition.js` `tierOf` · `css/game.css` `#expRoot [data-grade]` |
| 필살기 3×3 | 장수 30명 전용 필살기 + 병과 기본기를 `area`(front·row·col·cross·all·rand3·low·one) · `pow` · `stun` · `slow` · `burn` · `heal` · `atkUp` · `gauge` 한 정의로 묶고, **상세창 설명(`describeSkill`)과 전투 실행(`runSkill`)이 같은 정의를 읽는다** — 범위 판정은 유닛 `gx/gy`(3×3 칸) | `HERO_SKILLS` · `skillTargets` · `runSkill` · `cast` |
| 필살기 상태이상 | 기절(행동 정지) · 감속(이동·공격속도) · 화상(초당 피해) · 아군 치유 · 공격력 버프 · 게이지 충전이 실시간 전투 `tick`에 연결, 컷인(`ex-cutin`)에도 등급 테두리 | `tick` · `SKILL_H` · `showCutin` |
| 장비 재정립 | `data/treasures.json`의 `type`(무기/방어구/그 외)과 `grade`(전설=S·영웅=A·희귀=B·일반=C)로 **무기 공격력%+치명타% · 갑옷 최대HP%+피해감소% · 보물 공격속도%+초기 게이지%**. 전투 유닛의 치명타(1.5배)·피해감소·공격속도·초기 게이지에 반영, 장비 카드·장착 슬롯에 핵심 효과 칩 2개 | `EQUIP_SLOTS` · `normalizeTreasure` · `equipBonus` · `applyEquipToUnit` |
| 장비 보관 | 보물 JSON이 늦게 오면 장착이 지워지던 문제를 막았다 — 데이터가 없을 때는 검증을 건너뛰고, 도착하면 저장소를 다시 읽어 그린다 | `loadStore` · `open` |
| 공훈 보상 | 첫 클리어 `40 + n×15 + (보스 60)` · 재도전 `15~25%`(최소 10·최대 45) — 1막 과다 수급 완화 (1관문 55 · 5관문 175 · 10관문 250) | `rewardOf` · `repeatRewardOf` · `finish` |
| 인연 24종 | 촉·위·오·군웅·남만·고구려·신라·백제·조선 24종. `need`(필요 인원) 방식으로 바꿔 부분 발동을 허용하고, **이름은 본편 명부와 1:1 대조** — 명부에 없는 주몽·소서노 대신 《동명성왕·유리명왕》 | `BONDS` · `synergies` |
| 인연 도감 | 완성 카드 금테 강조 · 보유 ✓ · 효과 칩 · `N명 이상` · `출진 중 발동` 배지 · 완성 수 / 24종 | `bondCodexHTML` · `openBonds` |
| 검수 | `tools/qa_v574_exp.py` — 34항목 전부 통과(등급 4색·범위 4종·효과 4종·장비 3칸·보상표·인연 24·전투 컷인/피해). 스샷 `preview/v574/` | `tools/qa_v574_exp.py` |

## ✅ v5.73 — 내정 시설 카드 폭 원복 (2026-11-23 · `?v=91`)

좁은 화면에서도 시설 카드가 2열 칸 폭을 그대로 채우게 `width: 100%`로 되돌렸다(`css/game.css` `@media (max-width: 430px)`).

## ✅ v5.72 — 세력 색 재배치 · AI 동맹/휴전 · 세력일람 소속 장수 · 성벽 카드 여백 (2026-11-23 · `?v=90`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 세력 색 | 28세력 판도(190년)와 200·208·220년 판의 **실제 소유 성**으로 맞닿은(길·해로, 또는 거리 300px 이내) 세력 쌍을 뽑아, CIELAB 색거리 목표(150px 이내 ΔE 45 · 200px 이내 42 · 260px 이내 36 · 그 밖 30)에 맞게 28색을 다시 배치. 예) **원술 분홍 ↔ 장로 자홍 10→55**, **조조 파랑 ↔ 고구려 인디고 33→98(짙은 청록)**, **조조 파랑 ↔ 엄백호 파랑 30→70(자주)**, 동탁 숯회 ↔ 공융 회청 9→42 | `js/data.js` `SK.FACTION_COLOR` |
| 색 반영 | 색의 정본은 `SK.FACTION_COLOR` 한 곳. 새 판은 `newState`, 옛 저장은 `SK.load`에서 `SK.applyFactionColors()`로 다시 칠하고, `map.js` `territorySignature()`가 세력 색까지 서명에 넣어 `SKMap.refresh()` 때 영토를 다시 칠한다 | `SK.applyFactionColors` · `territorySignature` |
| AI 동맹·휴전 | 저장은 `s.aiPacts`(키는 세력 id 두 개를 정렬해 `세력A\|세력B`, 값은 `{ type: ally/truce, until: 턴 }`). 달마다 `updateAiPacts()`가 만료·소멸·파기(동맹 4%)를 정리하고, 맞닿은 AI끼리 격차 1.6배 초과면 휴전(6~12개월)·비슷하면 동맹(12~24개월)을 맺는다(세력당 최대 2, 소국은 확률 2배). `aiAttackPlan` 후보에서 조약 상대 성을 빼고, 체결·만료·파기는 달말 「천하 소식」에 `⚑`·`⌛`로 남는다 | `updateAiPacts` · `aiAttackPlan` · `runAiCampaigns` |
| 세력일람 소속 장수 | 세력 줄을 펼치면 **보유 성·병력 아래에 소속 장수 이름 배지**(등급 테두리·Lv). 내 세력은 `s.heroes`, 다른 세력은 성의 `genIds`(적장). 이름을 누르면 **장수 보기 창이 세력일람 위로**(z-index) 뜬다 — 내 장수는 기존 상세창, 적장은 초상·등급·통무지정매·충성·특기·고유 특기를 보여 주는 읽기 전용 창 | `factionHeroChips` · `openFactionHero` |
| 성벽 카드 | 시설 카드의 전역 `.sc-top`(시나리오 화면용 grid + `padding 10px 14px`)을 물려받아 제목 칸이 44px로 눌리던 것이 원인. `.slot-card .sc-top`을 `flex-wrap`으로 풀고 `padding:0`, 순서를 **제목 → Lv → 배지**로 바꿔 `성벽`·`계략방어 N%`·`Lv.5`가 카드 안에서 두 줄로 들어간다 | `css/game.css` |
| 검수 | `tools/qa_v572.py` — 세력 색 28색 구분·지도 깃발 색·세력일람 배지·창 겹침(z-index)·조약 체결/소식/공격 제외·성벽 카드 좌표(잘림 0, 겹침 0)·달 넘김 무오류 | `preview/v572/` |

## ✅ v5.71 — 아군 거점 경유 2칸 출진 출발지 수정 (2026-11-23 · `?v=89`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 2칸 출진 | `성도 → 노수 관문(아군) → 건녕`처럼 아군 거점을 한 칸 거쳐 닿는 2칸 적성도 **`from: 성도`** 로 출진(관문 병력 상한에 막히지 않음) — 지도에서 고를 수 있는 적성에 함께 표시 | `SK.openSortiePrep` |
| 출발지 유지 | 지도에서 적성을 직접 눌렀을 때 `fromCityId` 가 없으면 1칸·아군 경유 2칸 안이면 `origin`(마지막 성) 유지, 아니면 목표에 붙은 아군 성으로 | `SK.openSortiePrep` |
| 행군 | 2칸은 `marchTurns` 2개월(1개월째 요격 가능), 1칸 인접은 1개월 — `stepMarches` 그대로 정상 처리 | 기존 로직 확인 |
| 폴백 | `origin` 2칸 안에 적성이 없을 때만 다른 아군 전선 `from: pc.id` 수집(예전과 동일) | `SK.openSortiePrep` |

## ✅ v5.70 — 원정 《삼국이분다》 통합(대기실·레벨·대각선 난투) (2026-11-23 · `?v=88`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 대기실 | `title_bg` 마당 위 출진 치비 최대 5명(`★·Lv.N·이름` 배지, 터치 시 스탯·장비·레벨업) · 좌측 목표 카드 · 우측 4버튼 · 시너지 바 · 출진 버튼 · 하단 4칸 독바 | `renderRoom`·`openUnit`, `.ex-room`·`.ex-yard`·`.ex-dock` |
| 레벨 | Lv.1~99 · 승리 EXP `40+30n`(패배 25%) · 레벨당 +6% · ★1당 +12% · 공훈 레벨업 `+1/+5` | `needExp`·`lvCost`·`addExp`·`buyLv` |
| 전투 | `duel_arena_bg` 위 대각선(좌하 아군 ↔ 우상 적군) 58px 치비 난투 · 60초 · 돌진/참격/투사체/팝업 · 1×/2×/3× · 자동스킬 · 필살 카드 | `startBattle`·`tick`·`cast`, `.bt-*` |
| 결과 | 승패 결과창 — 경험치·레벨업 표, 공훈 보상(첫 클리어 120+60n, 보스 +200, 재도전 25%), 10관 유비 ★1 | `finish`, `.ex-result` |
| 데이터 연결 | 701명 풀 · 250 보물 · 세력 시너지 3/4/5 · 인연 7종 · 뽑기 100/900 · 장비 80/720 · 3칸 장착 · 10관(5/8/10 보스) | `pool`·`BONDS`·`STAGE_DEFS`·`pullHero`·`pullGear` |
| 저장 호환 | `sk_meta_merit` 공유 · `sk_expedition_v1` 옛 구조 마이그레이션(`lv`·`exp` 1·0) + 옛 구조 동시 저장 | `loadStore`·`save` |
| 비밀 입장 | 일반 접속 노출 0 · `?exp=1`·제목 5연타 · `← 본편`/뒤로가기 복귀 | `bindEntry`·`back`, `backguard.js` |
| CSS 격리 | 새 화면 선택자를 전부 `#expRoot` 아래로 묶고 키프레임을 `sx*`로 — 본편 `.ex-*`·`.bt-*`와 충돌 0 | `css/game.css` 끝 블록 |

## ✅ v5.69 — 원정 3×3 전투 치비 전신 난투 리뉴얼 (2026-11-23 · `?v=87`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 카드 박스 제거 | 초상 카드(`.eb-unit` 테두리·배경) 삭제 → `duel_arena_bg` 바닥(`.eb-ground`) + 3×3 **발판**(`.eb-mark`, 빈 칸 점선 타원) | `unitCell`·`renderBattle`, `.eb-field`·`.eb-ground`·`.eb-cell` |
| 치비 전신 | `assets/units/` 256×256 SD를 발판 위에 `object-fit: contain`으로 세움. 장수 고유 SD 우선, 없으면 병과 공용 `job_*.webp`(19종 `JOB_SPRITE`) · 적군 `scaleX(-1)` | `unitSpriteOf`·`JOB_SPRITE`, `.eb-sprite` |
| 머리 위 표시 | 등급 칩(S/A/B/C) + 이름 + ★ + 4px HP + 2.5px 게이지 · 보스 👑·붉은 광휘 | `.eb-tag`·`.eb-tier`·`.eb-hp`·`.eb-gg` |
| 근접 돌진 | 상대 코앞(≈0.6칸)까지 translate(0.16s) → 참격 두 줄 + 섬광 + 넉백/흔들림 + 큰 데미지 숫자 → 복귀(0.47s). 돌진 중 이름표 접힘 | `dashTo`·`slashAt`·`burstAt`·`flashCell`·`knockAt`, `.eb-fig.lunge`·`.eb-slash`·`.eb-hitflash` |
| 원거리 투사체 | 시전 포즈 → 화살·화염·독·번개·돌·바람 투사체가 `--px/--py/--rot`로 날아가 폭발 | `castPose`·`shootAt`·`projKind`, `.eb-proj` |
| 필살 컷인 | 화면 어두워짐(`.eb-dim`) + 컷인 배너(`#eb-cutin` 초상·이름·기술명, 아군 좌·적 우) + 화면 흔들림 | `cutIn`, `.eb-cutin`·`exp-battle.ult` |
| 사망 | `ebFall` — 옆으로 쓰러지며 회색 반투명(0.22) 소멸 | `.eb-cell.dead` |
| 재도전 안전 | 전투를 갈아엎은 뒤 늦게 터지는 연출 차단(`stillSame`) — 유령 데미지 숫자 제거 | `stillSame`, `hitFx`·`shootAt` |
| 검수 | `tools/qa_v569.py a` 로컬 **51/51**, `b` 라이브 · 360×640 포함 | `preview/exp_v3/` |

## ✅ v5.68 — 원정 시나리오 2단계(1막 10관 풀오토 · 뽑기 · 장비 · 시너지) (2026-11-23 · `?v=86`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 세력 시너지 | 같은 세력 3/4/5명 → 공·방·체 +10/18/28%, 4명 치명+5%, 5명 치명+10%+필살 가속. 진형 아래 칩 + 전투 중 배지 | `synergyOf`·`paintSynergy`, `.exp-syn*`·`.eb-badge` |
| 인연 7종 | 초창기 가신단·도원결의·태평도 삼형제·와룡봉추·오호대장군·강동의 호랑이·위의 오자양장. [인연 목록] 창(활성·구성원 ✓) | `BONDS`·`openBondList`, `.exp-bond*` |
| 장수 뽑기 | 1회 100 / 10회 900, S3·A15·B37·C45, 10회 B↑ 보장, 701명 풀, 소환 카드 연출 | `pullHero`·`rollHero`·`summonCard`, `.exp-summon*` |
| ★ 승급 | 중복 → ★+1(최대 5성, 별당 +12%), 5성 중복 공훈+40 환급, 진형·카드 `★2` 표시 | `starOf`·`starMult`·`grantGeneral` |
| 장비 | 1회 80 / 10회 720, 전설6·영웅18·희귀36·일반40, 250종을 무기/방어구/보물 3슬롯, 인스턴스 보관 | `pullGear`·`gearSlotOf`, `.exp-eq*` |
| 장착 | 장수별 3칸 [장착/변경/해제], 능력치·전투력 즉시 합산, 한 벌 한 장수 | `openEquip`·`equipItem`·`unequipItem` |
| 풀오토 전투 | 1막 1~10관(5 장량·8 장보·10 장각), 적/아군 3×3, 전열→후열 타깃팅(원거리 후열·전체), 1×/2×, 필살 배너·데미지 팝업·전투 로그 | `STAGE_DEFS`·`createBattle`·`act`·`renderBattle`, `.exp-battle`·`.eb-*` |
| 보상 | 첫 클리어 120+60×관문(+보스 200), 재도전 25%, 10관 첫 클리어 유비(★1) 영입 축하 모달, 패배 패널티 0 | `showResult`·`grantGeneral('유비')` |
| 검수 | `tools/qa_v568.py a` 로컬 **53/53**, `b` 라이브 | `preview/exp_v2/` |

## ✅ v5.67 — 원정 시나리오 대기실 1단계(비밀 입장 · 3×3 진형) (2026-11-23 · `?v=85`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 비밀 입장 | `?exp=1` 또는 표지 제목 5연타(1.5초) → `⚔️ 원정 시나리오 (DEV)` 버튼. 세션 한정 해금(localStorage 흔적 0). 일반 접속·이전 주소·지도에는 노출 0 | `index.html` `#btn-expedition`, `js/expedition.js` `bindSecretEntry` |
| 시나리오 배너 | 제1막 · 황건적의 난 `유비 주공을 찾아서(1~10관)`, 보스 5 장량·8 장보·10 장각, 진행도 칩 10개(★), 장각 초상 `top100/57.webp` | `paintChips`, `css/game.css` `.exp-banner` |
| 공훈 연동 | 영구 `localStorage['sk_meta_merit']`(시작 1,000). 대기실 진입 시 본편 **명성×2 + 늘어난 성×20 + 천통 500** 자동 적립, DEV `+500` | `syncMerit`·`addMerit`·`readMerit` |
| 3×3 진형 | 미방·미축·간옹 기본 배치, 탭 → 빈 칸 이동·장수끼리 스왑, `localStorage['sk_expedition_v1']` 저장, `ⓘ`·길게 누르기 능력치, 최대 5명 | `paintGrid`·`onCellTap`·`openInfo`, `.exp-grid` |
| 하단 4메뉴 | 장수·장비 뽑기 미리보기, **내 원정단 목록 + [배치]/[해제] 실동작**, 유저 랭킹전 예시 | `openPullHero`·`openPullGear`·`openRoster`·`openRank` |
| 출진·복귀 | `N관문 출진하기` → 스토리 인트로 + 2단계 예고, `← 본편으로`·안드로이드 뒤로가기 → 표지 | `openSortie`·`closeExpedition`, `js/backguard.js` `screen-expedition` |
| 검수 | `tools/qa_v567.py a`(로컬 390×844, 비밀 노출 0·진형 이동/저장·뒤로가기·콘솔/404 0) · `b`(라이브) | `preview/exp_v1/` |

## ✅ v5.66 — 후반 루즈 해소 밸런스 4종 · AI 대국 재편 (2026-11-23 · `?v=83`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 수도 자동 내정 | 관아 `[수도 자동 내정]` 토글(기본 꺼짐). 켜면 달이 바뀔 때 수도도 증축 → 방침별 징병·훈련·개간. 월정산 위임 보고에 `수도` 배지 행 | `js/app.js` `runAutoDomestic`·`openOffice`, `s.capitalAuto`, `css/game.css` `.mgc-cap` |
| 행군 1개월 | 육로 1홉 = **1개월**(80성 확인사살 루즈 완화), 해로 1홉 2개월, 2홉+ 2~3개월. 편성·도착·토스트 문구 일치 | `js/app.js` `marchTurns`·`marchHops` |
| 성하 야전 | 1개월 행군 도착 시 수비병 2,500+ 이면 **50%** 확률로 야전 → 승리 시 수비병 42% 감소 후 **같은 달 공성전** | `js/app.js` `stepMarches`·`openPendingMarch`·`SK.afterFieldBattle`, `js/battle.js` `interceptVictory`/`interceptDefeat` |
| 60성 조기 천통 | 60성(75%) + 병력 1.6배 우세면 「대세는 이미 기울었습니다」 → `[일괄 항복 권유]`/`[끝까지 직접 정복]`. 거절 12개월·+5성 쿨다운. 항복 시 80성 통일 + 장수 일부 합류 | `js/app.js` `surrenderStanding`·`surrenderReady`·`maybeSurrenderOffer`·`acceptMassSurrender`, `css/game.css` `.surrender-offer` |
| AI 성장·교전 | 12~60개월 성장 스케일(징병 상한 ×1.55), 10~40개월 교전 스케일(한 달 2 → 6건), 개전 배율 1.45 → 1.15, 마지막 성 마무리·대국 2방향, 이긴 군세 주둔 | `js/app.js` `aiLateBoost`·`aiAggroPhase`·`aiAttackPlan`·`resolveAiRaid`·`runAiCampaigns` |
| 검수 | `tools/qa_v566.py` a·b·c·d (①~⑦). 40개월 시뮬레이션 `tools/_sim_v566.py` — 최대 세력 2 → 8~14성, AI 병력 30만 → 100만+ | `preview/v566/` |

## ✅ v5.65 — 실플레이 UX 7종 · 필살기 비활성 · 늦은 합류 레벨 AI 맞춤 (2026-11-23 · `?v=82`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 적 병력 일치 | 편성·도착 카드의 적 수비병과 실제 전장 편성이 3배까지 어긋나던 것. 부대당 최소 900 → **300**, 부대 수·부대별 병력은 **`SK.enemyPlan` 하나**가 정하고 **예측(`enemyFieldForecast`)과 실제 소환이 같은 식**. 카드에 `전장 적 총병력 N (부대)`·`원군 최대 +N` | `js/battle.js` `SK.enemyPlan`, `js/app.js` `enemyFieldForecast`·`openDeploy`·`openPendingMarch` |
| 행군 표기 | `행군 2일`·`행군 1/2`·`행군 2/2일` → **`2개월`·`1/2개월`·`도착까지 2개월`**. 편성·도착·요격·야영 카드, 지도 표식, 토스트, 주석까지 | `js/app.js`, `js/map.js` |
| 인트로 건너뛰기 | 전투마다 3~4번 터치하던 대사·사건 카드를 **`[건너뛰기 ⏭]`** 한 번에 | `showIntro`, `css/game.css` `.intro-skip` |
| 미리보기 제목 | `.fprev-title b`가 안쪽 `<b>`(군주·수도)까지 블록으로 쪼개 세로로 깨지던 것을 **`.fprev-title > b`** 로. 안쪽은 `display:inline` | `css/game.css` |
| 시설 직행·확인 | `[시설 관리 → 내성 시설 보기]`가 공터가 있으면 **건설 목록을 바로** 연다. 시설 탭 → **건물·비용· 효과 + `[짓기] [취소]`** 확인. 공터가 없을 때만 증축 안내 | `js/app.js` `openBuildList`·`openBuildConfirm`·`groupAction` |
| 주점 사신 | 기본 사신 = **매력 최고인 대기 장수**(담당 뒤로). 사신 칩 `.envoy-row`를 **`flex-wrap: wrap`** 으로 잘림 제거. 카드에 `합류 Lv.N` | `js/app.js` `pickTavernActor`·`openTavern`, `css/game.css` |
| 군량 경고 | `famine` 줄에 **성 이름**: `호로관 군량 바닥!` (4곳 이상 `외 N곳`) | `js/app.js` `famineNames` |
| 필살기 버튼 | 일반 장수·기술 없는 S급을 고르면 **회색 잠금** + `S급 전용`/`없음` + `aria-disabled`. S급 usable은 금빛 `1/1` | `js/battle.js` `paintUltButton`, `css/game.css` `.act.ult.locked` |
| 늦은 합류 레벨 | 주점·방랑·회유·항복·포로 설득으로 중후반 합류 시 **`max(등급 기본, 반올림(AI 평균) − 1)`**. AI가 없으면 연차 보정. **이미 높은 장수는 깎지 않음** | `js/app.js` `joinLevelOf`·`aiAverageGenLevel`, `js/battle.js` `makeHeroByGen` |
| 검수 | `tools/qa_v565.py` a(390×844)·b(390×680)·c/d(라이브). 9종 실측, 예측↔실제 적 병력 **오차 0**·`일` 잔존 0·인트로 1탭·확인 전 금 불변 | `preview/v565/` |

## ✅ v5.64 — 장수 명부 Lv.N 표시 · 출시 직전 전구간 점검 (2026-11-23 · `?v=81`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 레벨 열 | `장수 명부 → 장수` 이름 옆 **`레벨`** 열. 각 행 **`Lv.12`** 배지 + **다음 책략 해금(Lv.10·20·30)까지 진행 막대**. `Lv.30+`는 모두 해금(금빛 반전), 해금 레벨은 금테, 2레벨 이내는 주황. 툴팁 `Lv.12 · 다음 책략 해금 Lv.20까지 8` | `js/app.js` `ROSTER_COLS`·`rsLvCell`·`lvCellInfo`, `css/game.css` `.rs-lv`·`.rs-lv-bar` |
| 레벨 정렬 | 머리글 `레벨`을 누르면 내림 → 오름. 표 안내 줄·도움말에 해금 규칙 설명 추가 | `renderGen`·`help-item 장수 명부` |
| 390px 맞춤 | 그리드 `2.15fr …` → `1.95fr 0.6fr repeat(6,0.47fr) 0.72fr 0.86fr`. 390×844·390×680 모두 표/행 가로 넘침 0 | `css/game.css` `.rs-head, .rs-row` |
| 출시 직전 점검 | `tools/qa_v564.py` a(390×844)·b(390×680)·c/d(라이브). 타이틀→세력→지도→성 3탭→시설·수송·보물→명부·주점·탐색·징병→외교·계략 7종→3개월 정산→전장(카메라·배속·미니맵·책략 잠금·장수 정보·일기토·필살기·멸망 배너·뒤로가기)→저장/불러오기 **103/103 OK**(라이브 100/100), 콘솔 0·4xx 0·NaN 0 | `preview/v564/` |
| 결함 수정 | ① 전투 결산 `총공격` 막대가 피해 0에도 2px 점으로 보이던 것 제거 ② 명부 안내/도움말에 레벨 설명 추가 | `js/battle.js` `battleReportHTML`, `js/app.js` |

## ✅ v5.63 — 지도 세력일람 · 성 요약 '이 성의 한 달' · 재야 명장 빈 팝업 제거 (2026-11-23 · `?v=80`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 지도 세력일람 | 지도 왼쪽 아래 **`🚩 세력일람 N`** pill → 모달. 깃발·세력명·군주·**성 수**·**장수 수**·**동맹/휴전(남은 개월)/교전** 배지 + 천하 성 중 비중 막대. **내 세력은 맨 위 금테 강조**, 나머지는 성 수 내림차순, **0성(멸망) 세력 제외**. 줄을 누르면 가진 성·합계 병력이 펼쳐진다 | `js/app.js` `openFactionList`·`factionListRows`·`factionRosterCount`, `index.html` `#btn-faction-list`, `css/game.css` `.map-pill`·`.fl-*` |
| 성 요약 월 수입 | `성 → 내정` 성 요약 카드 아래 **월 금 순수입**(세수+시장·공방+녹봉−봉급) · **월 군량 수지**(농원−유지비 · 대수확 환산) · **월 징병량**(자동 징집+병영, 가득이면 `가득 · 인구 ×1.38`) 3줄 | `js/app.js` `cityMonthForecast`·`renderCityDev`, `css/game.css` `.ci-month`·`.cm-*` |
| 결산과 같은 식 | `cityTaxOf`·`citySlotMul`·`slotMonthlyYield` 로 뽑아 **advanceMonth·runSlots 가 같은 헬퍼를 쓰게** 바꿨다. 검수에서 한 달 굴려 금고·창고·병력 증감과 1:1 일치 확인 | `js/app.js` |
| 재야 명장 빈 팝업 | 재야 후보가 없으면 **같은 계열 → 같은 권역(중국↔한국)** 순으로 다시 찾고(주점 방랑과 같은 규칙), 그래도 없으면 **'소문이 없습니다' 팝업 없이 상단·홍수 사건으로 대체**, 불가능하면 조용히 패스 | `js/app.js` `pickChoiceTalent`·`choiceTalentPool`·`rollChoiceEvent` |
| 검수 | `tools/qa_v563.py` — 로컬 390×844 / 390×680 · 라이브(`?v=80`) 실플레이. 모달 28/28·정렬·배지·펼침, 예측↔실결산 1:1(4개 성), 가득 표시, 돌발 사건 대체 | `preview/v563/` |

## ✅ v5.62 — 병종 스킬 4종 미리보기 · 레벨 잠금(`unlockLv`) (2026-11-23 · `?v=79`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 공용 부대 잠금 | 아군 병과부대(`makeRegiment`)·적 장수 부대(`makeBoss`)·적 일반 수비부대(`makeEnemyCls`)가 `C.skills.slice()`(레벨 무시 4종)를 받던 것을 **`SK.skillsFor(cls, lv)`** 로 통일 — 적·아군 일반 부대도 자기 레벨 미만의 책략을 시전하지 못한다 | `js/battle.js` |
| 전투 `[책략]` 창 | 병종 책략 **4종을 모두** 보여 주고, `u.lv < sk.unlockLv` 인 기술은 **흐리게(잠금 스타일)·점선 테두리 + `🔒 Lv.N 해금` 배지 + `disabled`**. 아래에 `🔒 미해금 N종 · 가장 가까운 해금 Lv.N (이 부대 Lv.N)` 안내 | `openSkillMenu` · `.skill-row.lock` |
| 《장수 정보》 특성·기술 | `보유 책략`에 4종 전부. 미해금은 같은 잠금 배지·흐림. MP 부족은 기존대로 `.off` | `giTraitHTML` |
| 성 내정 장수 상세 | `성 → 장수`·`장수 명부`→ 장수 상세(`showHeroInfo`)에도 **보유 책략 4종 + `🔒 Lv.N 해금`** (MP 부족은 `.off`) | `js/app.js`·`css/game.css` |
| 안전장치 | 시전·AI 판단은 그대로 `u.skills`(`SK.skillsFor`)만 사용. `beginSkill` 에도 잠금 레벨 방어 한 줄 | `js/battle.js` |
| 공용 헬퍼 | `SK.allSkillsOf(cls)`(4종 전부) · `SK.skillLockLv(key, lv)`(잠김이면 해금 레벨, 열렸으면 0) | `js/data.js` |
| 검수 | `tools/qa_v562.py` — 로컬 390×844 / 390×680 · 라이브(`?v=79`) 실플레이 (Lv.1~7 아군·적의 `[책략]` 창·《장수 정보》·성 내정 장수 상세에서 4종 표시 + 잠금 배지 + 클릭 불가) | `preview/v562/` |


## ✅ v5.61 — 외교·계략 전후 수치 명확화 · 정찰된 적성 등용 · 세력 멸망 배너 · 주점 방랑 유령 수정 (2026-11-23 · `?v=78`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 확률 한 곳 | `spyChance`·`estrangeChance`·`lureChance`·`surrenderChance`·`peaceChance` — **미리보기와 실제 판정이 같은 식**을 쓴다(표시 % = 실제 %). `previewActor`는 `pickActor`와 같은 규칙으로 이번 달 사자를 미리 고른다 | `js/app.js` |
| 실행 전 표시 | `계략`·`유언비어` 지도 고르기: **사자 이름·지력 + 예상 성사 %**. `이간계`: 장수마다 **이간 성사 %**, `항복 권고`: 배지에 **배수 + 성사 %**, `휴전·동맹`: 청할 때마다 **사자·성사 %·만료 시점** | `openSpy`·`openEstrangeGen`·`openSurrenderAdvice`·`openPeaceTerms` |
| 실행 후 표시 | 결과 창에 `전후 수치` 줄(`성벽 65 → 61 −4` · `수비병 3,200 → 2,816 −384` · `민심 55 → 47 −8` · `충성 82 → 51 −31 / 실패 +4` · `충성 30 → 55(아군)` · `동맹 6개월 · 1년차 7월까지`) — 공통 `deltaRow()`·`.sr-rows` | `js/app.js`·`css/game.css` |
| 회유 | 성공: 충성 `before → 55`·명성 `+6`, 실패: 충성 `before → +12`·명성 `−2`를 수치로. 두 경로(이간계 후 회유 / 정찰 등용)가 `lureGen` 하나를 같이 쓴다 | `lureGen` |
| 정찰된 적성 등용 | **외교·계략 → 정찰된 적성 등용**: 내 성에서 **3칸 이내 + 정찰 유효(`isScouted`)** 적성만 고를 수 있고, 성을 고르면 장수 목록에 **충성 막대 + 등용 성사 %**. **금 100 + 장수 1명의 이번 달 행동**(UI에 명시). 이간계로 충성을 깎으면 같은 장수의 성공률이 크게 오른다 | `openRecruitScouted`·`openRecruitScoutedGen`(`RECRUIT_COST` 100) |
| 세력 멸망 | 전투 승리로 마지막 성을 함락하거나 항복 권고로 접수해 **0성**이 되면 그 자리에서 `pruneLandlessFactions(s)` 실행 → 승전/항복 모달에 **`🏆 ○○군 멸망!`** 금빛 배너 + **남은 세력 N곳** + 해방된 아군 포로 이름 | `js/battle.js` `victory`·`js/app.js` `surrenderStrike`·`.rm-fall-banner` |
| 주점 유령 | `tavernPool`의 `take(g, cityId, true)`(이 성 주점에 앉은 장수)는 계열 검사(`genPoolGroup(g) !== grp`)를 건너뛴다 — 방랑 재야가 다른 계열로 들어와도 주점이 비어 보이지 않는다. 월정산 방랑 소식에 **`○○ 주점`** 표기 | `js/app.js` `tavernPool`·`advanceMonth` |
| 검수 | `tools/qa_v561.py` — 로컬 390×844 / 390×680 · 라이브 실플레이(외교·계략 메뉴 → 계략·이간계·정찰 등용·휴전 실행, 멸망 배너, 방랑 재야, 달 진행) | `preview/v561/` |


## ✅ v5.60 — 18 병종 스킬 역할 2축 개편 · 신규 스킬 전용 이펙트 (2026-11-23 · `?v=77`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 2축 개편 | 18 병종 × 4기술 = **72종**을 역할 축 2가지 이상으로 재구성. 단순 `power` 4개 중복 0. 병과마다 **공격 · 광역 · 관통/회피무시 · 상태이상 · 자버프 · 디버프 · 보조 · 회복** 중 2~6축 | `data/classes.json` |
| 군주 | `고무`(단일 지원) · **`패왕참`**(185% + 적 사기 -12) · `제왕의 위엄`(광역 약화) · **`천하호령`**(전장 아군 전원 공격 +18%·방어 +8%·사기 +18, 3턴) | `buffAllAllies` 신규 |
| 도사 | `낙뢰`(기절 25%) · **`독무술`**(광역 책략 피해 + 중독 3턴) · `안개술`(방어 지원) · `천벌폭풍` | `poison` 신규 |
| 책사 | `화계` · `혼란` · **`팔진화공`**(광역 피해 + 시전자 공격 +15% + 주변 2칸 아군 공격 +12%·사기 +6) · `천지연화` | `selfBuff`·`allyBuff` 신규 |
| 풍수사 | `지맥회복` · **`지진술`**(광역 피해 + 이동력 -1 + 적 방어 -20% 2턴) · `산천진법` · `산천대진` | `defDown` 신규 |
| 나머지 14 병종 | 기병(돌격·태세·관통) · 궁기(연사·관통·**화살비**) · 창병(대기병·창벽진·관통) · 검병(연격·**무아지경**·회피무시) · 산적(약탈·매복·사기↓) · 수적(수전·파도·**물보라**·해일) · 궁수(조준·화시·백발백중·신궁) · 무도가(연환권·금강체·파천격·천왕권) · 야수병(맹수·포효·광폭화·맹수왕) · 무희(춤·매혹·가무·장막) · 포차(투석·작렬석·벽력일격·천둥포차) · 연노병(연발·집중노사·노우폭풍·**천노사격**) · 등갑병(철벽방어·방패돌진·불침진형·**철벽진격**) · 군악대(진군북·사기진작·교향곡·대승리) | `data/classes.json` |
| 실행부 | `buffAllAllies`(전장 전체 아군) · `magicArea` 의 `poison`/`defDown`/`selfBuff`/`allyBuff` · `buffSelf` 공격 버프 · `power` 의 적 사기 저하 | `js/battle.js` `castInstant`·`trySkillAt` |
| 이펙트 | 기술마다 `fx` 태그(29종) — 독안개 · 황토 균열 · 황금 참격 · 황금 파동+빛기둥 · 화염+버프 링 · 화살비 · 수파 · 바람 · 충격파 … | `js/battle.js` `skillFxAt`·`drawSkillFx` |
| AI·안내 | `planSupportSkill` 이 전장 전체 버프(아군 2기 이상 미강화)와 공격+버프 책략을 값으로 매김. 책략 메뉴·《장수 정보》는 `classes.json` 문구를 그대로 읽어 1:1 | `js/battle.js` |
| 검수 | `tools/qa_v560.py` a(로컬 844) **34/34** · c(로컬 680) · b/d 라이브. **72종 전부 실제 시전해 효과(피해·상태이상·버프·회복·이펙트 태그) 확인** | `preview/v560/` |

## ✅ v5.59 — 수송 숫자 직접 입력 · 주둔병 가득 인구 가속 · 문관 MP 상향 · 보물 적용 라벨 구분 (2026-11-23 · `?v=76`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 수송 직접 입력 | `병력·금·군량` 세 줄 모두 **숫자 칸 + 슬라이더 양방향**. `type=number`·`inputmode=numeric`(폰 숫자 키패드) · `0 ~ 최대 가능치` 클램프 · 오른쪽 `최대 N` 버튼 · 병력 상한은 **받는 성 빈자리**까지 | `js/app.js` `openTransportAmount` |
| 스피너 정리 | 병력 옆 `−1 / ＋1` 버튼(`.tp-step`) 삭제. 기본 스피너도 CSS로 감춤(`-webkit-appearance:none`·`-moz-appearance:textfield`) | `css/game.css` `.tp-*` |
| 인구 가속 | `troops >= cityCap`이면 **인구 증가 ×1.35~×1.50**(병영 Lv.0 1.35 · 1 1.38 · 2 1.41 · 3 1.44 · 4 1.47 · 5 1.50). 민심·치안 가속(×1.7)과 **곱해진다** | `js/app.js` `popFullMul`·`popMonthly` |
| 안내 | 성 머리 배지 `주둔병 가득 · 인구 ×1.41` · 성 요약 `가득 ×1.41` · 월정산 `주둔병 가득 N곳 — 징병 대신 인구 ×1.35~1.50` · 도움말 `pop` 4번째 줄 | `renderCityDev`·`advanceMonth`·`HELP_TIPS.pop` |
| 문관 MP | `SK.mpScaleOf(cls)` 한 곳 — 책사·도사·풍수사(상위 전직 포함) **0.65**, 나머지 0.5. 책사 30→**39** · 도사 32→**42** · 풍수사 35→**46** (Lv.30 77·79·83) | `js/data.js`·`js/app.js` `maxMpOf`·`js/battle.js` `maxMpBase` |
| 전장 일관 | 적·일반 부대도 `maxMpBase(base, cls)`로 같은 표를 본다(적 책사 39 · 아군 책사 39) | `js/battle.js` `makeRegiment`·`makeBoss`·`makeNamedEnemy`·`makeEnemyCls` |
| 보물 라벨 | `SK.TREASURE_FX_DOMESTIC`(income·food·loyalty·recruit·train·supply·diplo·spy·detect·techCost·buildCost) → **`내정·외교 적용`**, 나머지는 **`전장 적용`**. `SK.fxScopes`/`SK.treasureFxScopes` | `js/data.js` `fxSumLine(...,scope)` |
| 보물 화면 | 카드·장수 정보·합계가 두 줄. `청동령` = `전장 적용 사기 +4` / `내정·외교 적용 징병량 +10%` (예전 `전장 적용 징병량 +10%` 삭제) | `app.js` `openTreasures`·`equipLines`, `battle.js` `giEquipHTML`, `css/game.css` `.tp-fx-line`·`.gi-sum-dom` |
| 검수 | `tools/qa_v559.py` a **47/47**(로컬 844) · c **47/47**(로컬 680) · b/d 라이브(버전·실제 턴 등 7항목 제외) — 콘솔·4xx 0. 실측: 숫자→슬라이더·슬라이더→숫자·클램프(4808/0)·실제 수송 1234/2100/3300 병력·금·군량 일치, 실제 한 달 진행 가득 성 **+1,565** vs 보통 성 **+1,110**(1.41배, popMonthly 예상과 일치) | `preview/v559/` |

## ✅ v5.58 — 보물 250종·책략 97·고유 특기 642·필살기 104 전수조사 · 공방/주점 6개월 · 계략 3칸 (2026-11-22 · `?v=75`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 보물 절↔훅 | `SK.TREASURE_CLAUSE_RULES` **341줄** — 숫자→`#`·`%`/공백 제거 키. 표에 없는 문구만 옛 정규식 | `js/data.js` |
| 전수 결과 | **미적용 0건 · 없는 병과명 0건 · 죽은 훅 0건(67키 전부 소비) · 문구 재작성 238/250** | `data/treasures.json` |
| 대부도끼 | `검병·등갑병에게 주는 피해 +20%` → `vsGeom`; `calcDamage`가 검병·등갑병만 1.2배 (실측 1.207·1.180 / 창병 0.991·궁수 0.986) | `js/data.js`·`js/battle.js` |
| 청동령 | `통솔 +5, 징병량 +10%, 사기 +4` → `cityTfx('recruit')=10`·부대 사기 +4 | `js/data.js`·`js/app.js` |
| 새 훅 5 | `vsGeom`·`vsHeavy`(검병·등갑병·창병)·`siegeDmg`(성벽·성문)·`techCost`·`buildCost` + `rngPlus`·`immuneDisarm` 실제 연결 | `battle.js`·`app.js` |
| 병과 책략 72 | `classes.json`에 `kind`·수치 명시(추측 제거) → effect 문구 자동 생성. 범위 방어 버프·회복+사기/해제·기절/혼란/위축/둔화 명시·방어 관통·회피 무시 실행 | `data/classes.json`·`battle.js` |
| 책략 중복 이름 | 한 병과 두 번 나오던 6쌍에 30레벨 새 이름(천지연화·산천대진·천벌폭풍·신궁·천왕권·맹수왕·유혹의 장막·노우폭풍·극·철벽진형·대승리의 교향곡) | `data/classes.json` |
| 고유 특기 642 | 문구 1:1 재작성 · **on_kill 3명 신규 구현** · turn_start `mode`/`stat` 명시 · S>A>B>C 값 단조 | `data/unique_passives.json`·`battle.js` |
| 필살기 104 | `e.k` 9종 실행부 처리 · `v` 16종 이펙트 존재 · 이름·대사 104/104 | `js/data.js`·`battle.js` |
| 공방 | **3개월 → 6개월** (`CRAFT_MONTHS=6`), 카드·상세·월정산·도움말 문구 교체 | `js/app.js` |
| 주점 | 방랑 재야 **6개월 고정**(`WANDER_MIN=WANDER_MAX=6`) · 두 명까지 | `js/app.js` |
| 계략 | 이간계·유언비어·첩보소 = **내 성에서 3칸 이내 가까운 순**(`cityHops`/`citiesWithinHops`), 정찰은 **거리 제한 없음** | `js/app.js` |
| 검수 | `tools/qa_v558.py` **a 42/42 · c 42/42**(로컬 844/680), 콘솔·4xx 0 · 자동전투 3턴 무오류 | `preview/v558/` |

## ✅ v5.57 — 초상화 테두리 번짐 전수 재정리(126장) · 병영 징병량 2배 (2026-11-22 · `?v=74`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 번짐 검출 | 테두리에 닿고 본체와 배경으로 분리된 성분(모서리 조각) + 위/아래 띠 + `5×5 opening`으로 **얇은 다리로 붙은 조각**까지 — 411장 전수 | `tools/detect_v557.py`·`tools/fix_v557.py` |
| 번짐 정리 | 자르지 않고 **배경색으로 덮기**(구도·화질·256×256 유지). 1차 101장 135조각 + 격자 잔선 5장 + 다리 붙은 조각 3장 + 1~2px 잔선·잔점 → **126장** | `assets/portraits/**` (원본 `tmp_v557_backup/`) |
| 손견 | `top100/36.webp` 위쪽 24px가 바로 위 칸의 **적/금 옷자락** — v5.55 띠 검출에서 빠져 있었다(사용자 제보) | `top100/36.webp` |
| 그 밖에 크게 보이던 것 | `81` 위쪽 23px 띠 · `3` 아래 초록 투구 · `37`/`v2/sunce` 오른쪽 금 구슬 · `338` 오른쪽 두루마리 · `305`·`301`·`4` 왼쪽 조각 · `191` 아래 띠 · `korea_v523/26·27·30` 아래 · `108`·`158`·`359` 아래 → 전부 제거 | `assets/portraits/**` |
| 병영 2배 | `(70 + lv*50)` → **`(140 + lv*100)`** — Lv.1 **240** · 2 340 · 3 440 · 4 540 · 5 **640**. 담당 없는 병영(0.5배) 실측 **138 → 368**(2.67배, 옛 식이면 69 → 184) | `js/app.js` `runSlots` |
| 안내 문구 | 병영 설명은 `매달 수비병을 모읍니다` 하나뿐 — 옛 숫자(70+lv*50·120)를 적은 곳은 없어 고칠 문구 없음 | `js/app.js` |
| 검수 | `tools/qa_v557.py` a(로컬 844)·b(라이브 844)·c(로컬 680)·d(라이브 680): 초상 **411장 로드 0실패·테두리 잔여 0장**, 세력 선택 손견, 병영 Lv.1/5 비율 2.667, 콘솔·4xx 0 | `preview/v557/` (`fixed_grid.png`·`factions.png`) |

## ✅ v5.56 — 사기 개편(80 시작·20 붕괴) · 훈련도 연속 비례 · 징병 훈련도 비례 감소 · A·B급 고유 특기 (2026-11-22 · `?v=73`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 사기 기준 | 양쪽 모두 **80 시작** · 80↑ = **100% 전투력**(과다 보너스 삭제) · 80↓ 는 공·방 함께 −0.25%/p (60 −5 · 40 −10 · 20 −15) | `js/battle.js` `MORALE_BASE`·`moraleMul` |
| 사기 붕괴 | **20 이하 → 붕괴**: 기절·혼란·중독·**이동불가** 중 하나 + **사기 50 복귀** (예전 하한 25 폐지) | `moraleCollapse`·`COLLAPSE_AIL` |
| 전우 전사 | 3칸 안 **−8** · 그 밖 아군 **−4** · 처치자 **+6** | `applyDamage` |
| 이동불가 | `AIL.root` 신규 — `movOf()=0`, 이동 칸 0 | `AIL`·`movOf`·`ailPhase` |
| 훈련도 | `trainMul`(50 기준 연속 비례, 100=+12%)·`trainCritBonus`(+4%p)를 **effAtk·effDef·치명**에 반영 | `trainMul`·`effAtk`·`effDef`·`critChanceOf` |
| 징병 | 가중 평균(신병 25)으로 훈련도 감소 + 카드·병영 미리보기 + `trainAlert` | `recruitTrainAfter`·`CMDS.recruit`·`openRecruit` |
| 고유 특기 | **642명 전원**(전투형 510·내정형 132) · S>A>B>C(12.3/7.9/4.1/2.4%) · `applied` 실제 수치 · 적 명장에게도 부여 | `data/unique_passives.json`·`tools/gen_passives_v556.py` |
| 내정 특기 | `SK.cityPassivePct` → 세수·대수확·징병·훈련에 실제 반영(상한 15%) | `js/app.js` `cityPassivePct` |
| 내정 AI | 훈련도 72 미만·징병 직후면 **훈련 먼저** (모든 방침) · 적 AI도 훈련도 복구(+3/+1) | `chooseAutoAction`·`chooseDelegatedAction`·`runAiDomestic` |
| 전장 AI | 사기 60 미만 아군에게 사기 책략 우선 · 군악대 +5 / 무희 +4 · 사기 32 이하 적 우선 타격 · 내 사기 34 이하 반격 회피 | `planSupportSkill`·`planAuto`·`classAuraPhase` |
| 도움말 | `HELP_TIPS.train` · 전장 `?` 3항목 · 📖 입문 가이드 **④ 사기·훈련** 탭 | `js/app.js` |
| 검수 | `tools/qa_v556.py` a 57/57(로컬 844) · c 57/57(로컬 680) · b 54/54(라이브 844) · d 54/54(라이브 680) · 자동전투 6턴 무오류 | `preview/v556/` |

## ✅ v5.55 — 모든 초상화 테두리 등급색 통일 + 초상 이웃셀 번짐 제거 (2026-11-22 · `?v=72`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 색 규칙 | S 빨강+금 · A 보라 · B 파랑 · C 초록. `img.tier-*`(링) / `.tf.tier-*`(그라데이션 액자) | `css/game.css` 끝 v5.55 절 |
| 등급 판정 | `SK.tierOfPerson`·`SK.tcls`·`SK.paintTier` / 전장 `ptTier`(병과 공용=C) | `js/data.js`·`js/battle.js` |
| 적용 | app.js 47곳 + battle.js 10곳 — 성·명부·상세·시설·관아·주점·탐색·징병·훈련·첩자·이동·호송·포상·관직·지원군·수성·출진·포로·도감·세력 선택·세이브 + 하단 카드·《장수 정보》·일기토·필살기 컷인·개전 편지·전과 | `js/app.js`·`js/battle.js` |
| 자산 | v2 gen_* 13장 + 전체 411장 중 107장 위·아래 이웃셀 띠 제거 (좌우 균등 크롭) | `assets/portraits/**` |
| 검수 | `tools/qa_v555.py` a/b/c/d — 클래스+실제 색, 콘솔·4xx 0 | `preview/v555/` |

## ✅ v5.54 — S급 고유 필살기·전용 말풍선·장수별 이펙트 + 시작 카메라 + 책략 수치 눈금 (2026-11-22 · `?v=71`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 필살기 표 | `SK.ULTIMATES` 104종(S급 99명 + 재산정 S 5명) — 이름·대사·이펙트·효과. 이름 중복 0 | `js/data.js` |
| 필살기 규칙 | S급만 · 전투당 1회(`u.ultUsed`) · 일반 공격의 127~145% 또는 전술형(범위·상태이상·버프·회복·약화) | `js/battle.js` `ultOf`·`applyUlt` |
| 연출 | 컷인 배너 + 머리 위 말풍선 + 16종 이펙트 + 화면 물들임/진동, 멀리 볼수록 확대 | `showUltCutin`·`drawUltBubble`·`drawUltFx` |
| UI | `[⚡ 필살기]` 7번째 버튼(1/1→0/1) · 장수 정보 특성 탭 고유 필살기 | `paintUltButton`, `giTraitHTML` |
| AI | 적 S급·아군 자동이 걸어가서라도 값진 대상에 필살기 사용 | `planUlt` |
| 카메라 | 시작 화면에 아군 발·적 1선·양 진영을 담는다 (844/680, 32×32 3중성 포함) | `frameStartView` |
| 책략 눈금 | 공·방·책공·책방을 병과 역할 배율로 통일 — 물리는 공>책공, 책략계는 책공>공 | `MAGIC_ATK_MUL`·`magicAtk` |
| 검수 | `tools/qa_v554.py` a 39/39 · b 36/36 · c 41/41 · d 38/38 | `preview/v554/` |

## ✅ v5.39 — 연구소 → 첩보소(매달 자동 첩보·이간·유언비어) + 전투 조작 4건 (2026-11-22 · `?v=55`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 시설 개편 | `lab` → **첩보소**(지력 `ji`), 담당 없으면 `자동 첩보 정지`. 기술 연구는 시설과 무관하게 상단 메뉴 그대로 | `js/app.js` `SLOT_DEFS`·`SLOT_HALF` |
| 자동 첩보 | 달마다 이웃 적성 1곳 금 없이 정찰 3개월(미정찰·만료임박 우선) | `js/app.js` `runSpyOffices` |
| 자동 계략 | 정찰된 적성에 `0.30+0.07·Lv+(지력−60)·0.006` 확률로 이간계(충성 −) / 유언비어(민심 −), 같은 성은 2달 쉼, 월정산 `[첩보소 첩보]` 보고 | `js/app.js` `runSpyOffices`·`advanceMonth` |
| 무한 이동 차단 | `movedThisTurn` — 이미 이동한 부대는 재선택해도 이동 범위 안 열림 | `js/battle.js` `selectUnit`·`moveUnit` |
| 뒤로가기 이동 취소 | 턴 시작 좌표(`turnStartX/Y`)로 복귀, `SK.battleUndoMove()` | `js/battle.js` `undoMove`, `js/backguard.js` |
| 공격 사거리 표시 | [공격] 시 적 유무와 무관하게 사거리 타일 표시(공격 중 파란 이동범위 숨김) | `js/battle.js` `drawHighlights`·`renderTargetBar` |
| 행동 완료 표시 | `acted` 부대 스프라이트 어둡게 + 발치 ✓ 배지 | `js/battle.js` `drawUnit` |

## ✅ v5.33 — 9라운드: 조선·맹획군 주둔 0명, 도감 검색·보물 지역, 전투 중 EXP, 자동 턴 종료 (2026-11-22 · `?v=47`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 190 주둔 0명 | `startGenerals` 명부를 `assignGarrisons`가 등장 연도로 재필터 → 조선·맹획군 0명. 명부는 연도 검사 생략, `SK.rosterAudit()` 28세력 전수(0명 0·빈 성 0) | `js/app.js` `assignGarrisons`·`rosterAudit` |
| 도감 검색 | 인물·보물 검색창(미수집은 이름+`미수집`), 보물은 효과·경로로도 검색 | `js/app.js` `codexRefresh`·`codexSearchBar` |
| 보물 지역 경로 | 151종 '노릴 곳' 표기 + 전투/탐색 지역 가중치(4~8배) 실제 적용 | `js/data.js` `TREASURE_REGIONS`·`treasurePathText` |
| 실시간 EXP | 명중 9·처치 42·치유 8 즉시 반영, 전투 중 레벨업(공·방·MP·기술, `Lv.N!`) | `js/battle.js` `battleExp`·`recalcAlly` |
| 자동 턴 종료 | 아군 전원 행동 시 400ms 뒤 자동 `endTurn()`(모달·연출 중 재예약) | `js/battle.js` `scheduleAutoEndTurn` |
| 공성 수비대 | 바깥 성문 밖 밴드 제거 → 1·2·3중성 수비대 전원 성 안 | `js/data.js` `SK.enemySlots` |
| 장수 복수 전출 | 전체/대기만·복수 선택·목적지 선택, 담당·태수 자동 해제 | `js/app.js` `openTransferPick`·`doTransferMany` |
| 본성=군주 | `syncPlayerCapital` — 점령·전출·월말·불러오기에서 군주가 있는 성이 본성 | `js/app.js` `syncPlayerCapital` |
| 요격 흐름 | 적 세력 이름표 정상화, 패배 후 재요격 창 없이 수성전, 생존 적 편성 유지, 침공 장수 최대 6명 | `js/battle.js` `invasionInterceptDefeat`·`startBattle`, `js/app.js` `startDefense` |
| AI | 보조 병과 후방 지원·군주 적극 전진·문관 엄호·책략 사거리 +1·수성전 교착 시 출격 | `js/battle.js` `planAuto`·`defenseAllowed`·`skRange` |
| 연출 | 미니맵 확대 시 성곽 가림 0, 내정 화면 도트 꼬마 인물, 일기토 같은 편 가드 | `js/battle.js` `mmPx`·`duelCutin`, `js/app.js` `CityLife` |

## 🧩 다음 과제 메모 (2026-11-22 사용자 제보)

- ✔ **v5.63(`?v=80`) 완료·배포 (2026-11-23) — 지도 세력일람 · 성 요약 월 금·군량·병력 수입 · 돌발 사건「재야 명장의 소문」빈 팝업 제거**:
  - **지도 `세력일람` 팝업**: 지도 화면에 버튼 추가 — 현재 살아 있는 각 세력의 깃발/색·세력명·군주·**보유 성 수(땅 몇 개)**·**장수 수(몇 명)**·동맹/휴전 상태를 한눈에 보기 (2026-11-23 사용자 제보).
  - `성 요약` 카드에 해당 성의 매달 예상 **금 순수입**(세수+시장−장수 봉급), **군량 월 수지**(유지비/대수확), **월 징병량**(+N명)을 한눈에 표시 (2026-11-23 사용자 제보).
  - 돌발 사건 `재야 명장의 소문`에서 남은 인재가 없을 때(`!g`) 쓸데없이 `"소문이 없습니다"` 빈 팝업을 띄우지 않고 다른 사건으로 넘어가거나 다른 지역 미등용 재야를 이어 주도록 수정 (2026-11-23 사용자 제보).
  - **구현**: 지도 왼쪽 아래 `🚩 세력일람 N` pill(`#btn-faction-list`, `SK.openFactionList`) · 성 요약 `.ci-month` 3줄(`SK.cityMonthForecast` — `cityTaxOf`·`citySlotMul`·`slotMonthlyYield` 로 advanceMonth·runSlots와 같은 식) · `SK.pickChoiceTalent`(같은 계열 → 같은 권역 → 없으면 상단·홍수 사건으로 대체). 검수 `tools/qa_v563.py`.
- ✔ **v5.62(`?v=79`) 완료·배포 (2026-11-23) — 병종 스킬 4종 미리보기 · 레벨 잠금(`unlockLv`)**: `[책략]` 창·《장수 정보》·성 내정 장수 상세에서 병종 책략 4종을 모두 보여 주고, 이 부대 레벨 미만 기술은 흐림 + `🔒 Lv.N 해금` 배지로 클릭 불가. 아군·적 공용 부대(`makeRegiment`·`makeBoss`·`makeEnemyCls`)도 `SK.skillsFor(cls, lv)` 로 바꿔 미해금 기술을 시전하지 못한다.
- ✔ **v5.61(`?v=78`) 완료·배포 (2026-11-23) — 외교·계략 전후 수치/대상/성공률 명확화 + 정찰된 적성 등용 + 세력 멸망 알림 + 주점 방랑 유령 버그 수정**:
  - **주점 방랑 재야 표시 불일치 수정**: `runWanderers`에서 같은 계열 재야가 고갈돼 다른 계열(예: 위·오 등) 방랑 재야가 들어와 소식까지 떴는데, `tavernPool()`이 `genPoolGroup(g) !== grp`로 걸러 버려 주점이 비어 보이던 버그 수정 + 소식에 **성 이름** 표시 (2026-11-23 사용자 제보).
  - `계략`·`유언비어`·`이간계`·`회유`·`항복 권고`·`휴전/동맹` 전후 파견 장수·예상 성공률(%)·전후 수치 변화(`성벽 65→61`, `수비병 −N`, `민심 −N`, `장수 충성 82→51`, `동맹 만료 시점`)를 명확히 표시 (2026-11-23 사용자 제보).
  - **정찰(첩보)된 주변 적성 적장 등용(회유) 가능**: 3칸 안 + 정찰 유효 상태인 적성의 장수에게 직접 등용/회유 시도 가능(이간계로 충성을 깎을수록 성공률 상승) (2026-11-23 사용자 제보).
  - 플레이어가 전투 또는 항복 권고로 적 세력의 마지막 성을 점령해 세력을 멸망시켰을 때 승전 화면/모달에 **`🏆 ○○군 멸망!`** 배너 및 남은 세력 수·해방 포로 안내 추가 (2026-11-23 사용자 제보).
- ✔ **v5.60(`?v=77`) 완료·배포 (2026-11-23) — 전 병종(18종) 스킬 역할 2축 개편 + 전용 이펙트**: 군주(공격형 1 + 전체 1), 도사(독 공격), 책사(공격+버프), 풍수사(지진/대지 공격) 포함 18개 병종 72스킬 개편 및 이펙트 추가.
- ✔ **v5.59 — 수송 탭 병사·금·군량 숫자 직접 입력**: `수송품을 정하세요` 모달의 세 줄 모두 숫자 직접 입력칸(`type=number`·`inputmode=numeric`, 0~최대 클램프, 슬라이더 양방향). 병력 옆 `−1/＋1` 스피너 버튼은 없애고 `최대 N` 한 칸으로 정리.
- ✔ **v5.59 — 주둔병 가득 시 성 인구 증가 가속**: `troops >= cityCap`이면 인구 증가 **×1.35~1.50**(병영 Lv이 높을수록 위), 민심·치안 가속과 곱해진다. 성 화면 배지·월정산·도움말에 안내.
- ✔ **v5.59 — 책사·도사·풍수사 문관 MP 소폭 상향**: 세 병과만 배율 0.5 → **0.65** (책사 30→39 · 도사 32→42 · 풍수사 35→46). 나머지 병과는 그대로.
- ✔ **v5.59 — 보물 카드 `"전장 적용"` 라벨 구분**: 비전투 효과는 **`내정·외교 적용`** 으로 분리 (`청동령` = 전장 적용 사기 +4 / 내정·외교 적용 징병량 +10%).
- ✔ **v5.53(`?v=70`) 완료·배포 (2026-11-22) — 전투 중 장수 정보 팝업 (아군·적군 공통, 조조전 스타일)**:
  - 전장에서 아군·적군 부대를 누르면 하단 카드에 그 부대가 뜨고, **초상화 / `[정보]`** 로 팝업(`능력 · 장비 · 특성·기술` 탭)이 열린다. 적군은 읽기 전용(턴·이동 불변). `[이전]/[다음]`은 같은 진영 안에서 순환.
  - **능력**: 초상화 · 진영 · 병과(전직명) · 레벨 · S/A/B/C 등급 · HP/MP/EXP · 공/방/책공/책방/이동/사거리 · 사기 · 훈련도 · 상태이상 · 5대 스탯(보물 보정 표시)
  - **장비**: 병과 기본 병장 + 무기/방어구/명마/병법서(등급·보정·특수효과, 없으면 미착용) + 보물 보정·전장 적용 합계
  - **특성·기술**: 고유 특기 · 병종 특성 · 보유 책략(MP·사거리·설명) · 현재 버프 · 인연(참전 여부)
  - 보물고에서 바로 교체하는 기능은 넣지 않았다(전투 중에는 읽기 전용) — 필요하면 후속.
- ✔ **v5.53 — 전장 뒤로가기 = 「게임을 종료하시겠습니까?」**: `계속 싸운다 / 후퇴 / 종료` + 히스토리 가드(`{once:true}` 제거·제스처 가드 재장전)로 앱 이탈 0.
- ✔ **v5.53 — 일기토 발동 확률 무력 가중**: `2.5% + (두 무력 평균 − 50) × 0.08%p`(2~7% 클램프). 고무력 5.8~6.4% · 저무력 1.9~2%.

- ✔ **v5.54 — S급 한정 고유 필살기 (장수 특성·열전 기반)**: S급 99명 + 재산정 S 5명 = **104종**을 `SK.ULTIMATES`에 넣고, 전투당 1회(`u.ultUsed`)로 묶었다. 이름·전용 대사·이펙트(16종)·효과가 장수마다 다르고, 단일 강타는 일반 공격의 127~145%, 나머지는 범위·상태이상·버프·회복·약화(340% 일격·쿨다운 초기화 없음). 적 S급 AI와 아군 `[자동]`도 걸어가서라도 값진 대상에 쓴다. 요청대로 관우 `일기당천`·조운 `칠진칠출`·주유 `적벽화공`·조조 `패왕호령`·손책 `소패왕돌격`·마초 `서량천둥`·여포 `귀신무쌍`·장비 `장판포효`·유비 `인의결집`·제갈량 `팔진천뢰` 등으로 넣었다.

- ~~**v5.36(`?v=50`) 대기 목록**~~ → **2026-11-22 완료·배포**:
  - ✔ **증축 경험치 요구량 상향**: `120 / 200 / 300 / 420` (담당 배속 시 약 3·5·7·9개월) — `SLOT_EXP_NEED`.
  - ✔ **전설 보물 희귀화 + 전용 무기 분리 + 보물창 정리**: 전설 가중치 `0.2`·영웅 `2`·희귀 `5`, 고증 전용 보물(`장팔사모·청룡언월도·적토마` 등)은 주인을 격파해야만, 보물 창 하단 개발자 패치 노트 제거.
  - ✔ **성 대상 선택 → 지도 타겟 선택 통합 (`pickCityOnMap`)**: `[출진]`·`[정찰]`·`[이간계]`·`[계략/유언비어]`·`[항복 권고]`·`[장수 전출]`·`[수송]`·`[수송 중시 목적지]`를 지도에서 고른다. 휴전·동맹(세력 대상)은 목록 유지.
  - ✔ **군량 버튼 남은 횟수**: `군량 (2)` → `군량 (0)` 잠금.
  - ✔ **공성전 마지막 적 우선**: 생존 적 2부대 이하면 성문보다 적 섬멸·접근을 먼저 고른다.
- ✔ **징병 훈련도 병력비례 감소** — 징병 시 `(기존병력×기존훈련도 + 신병×25) / 총병력` 가중 평균으로 훈련도가 내려가고, 카드·병영에 미리 보여 준다. **v5.56 완료** (2026-11-22 사용자 제보).
- ✔ **A·B급 장수 고유 특기 실제 효과 보강** — 특기 이름이 있는 장수 639명 전원(합 642명)에게 등급 차등(**S > A > B > C**) 특기를 붙이고, 내정형은 세수·수확·징병·훈련에 실제로 반영. **v5.56 완료** (2026-11-22 사용자 제보).
- **기술 연구 소요 기간 추가** — 현재는 금만 내면 즉시 완료됨. 단계별 최소 3개월(예: `3·3·4·5개월`) + 연구소/지력 장수 배속 시 1개월 단축, 진행 중 표시(`연구 중`) 도입 검토 (2026-11-22 사용자 제보, 내정 더 둘러본 뒤 묶어서 반영).
- **일기토 미니게임화** — 지금 일기토는 좌우 초상 컷인 + 숙적 표시까지. 사용자: "일기토를 미니게임처럼 키긴 할 건데". 무력 대결 선택(정면 승부·기습·회피 등)과 연출, 승패에 따른 사기·부상 결과를 붙이는 방향. (v5.33에서 같은 편끼리 컷인이 뜨던 버그는 `duelCutin` 가드로 막았다)
- **적 침공 장수 활용** — 침공군이 데려온 장수를 격파했을 때 포로·보물 확률을 조금 더 주는 보상 설계 검토.
- 도감 검색에 초성 검색(ㄱㅇ 등)·병과 필터 추가 검토.


## ✅ v5.31 — 7라운드: 보물 사기·상태이상·내정·외교 연결, 수전 조각배, 원정 3턴·회군 (2026-11-22 · `?v=45`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 보물 사기·상태이상 | **사기**(0~110, 100 기준, 공격 ±16/18%)와 **상태이상 6종**(기절·혼란·위축·중독·화상·둔화)을 새 시스템으로 넣고 보물의 부여·면역·저항·해제 확률을 연결. 병과 책략의 `기절 확률 N%`·`혼란`·`위축`·`사기 +N`도 같은 판정. **253절 적용 199 · 미적용 70→0** | `js/data.js` `TREASURE_FX_*`, `js/battle.js` `AIL`·`initStatus`·`moraleShift`·`ailPhase`·`onHitAil`·`skillAil*` |
| 사기·상태 UI | 병력 바 아래 사기 바(초록/노랑/빨강), 부대 위 상태 배지(기·혼·위·독·화·둔), 카드에 `사기 N`·`혼란 2`·`조각배` 알약 | `js/battle.js` `drawUnit`·`refreshUI` |
| 수전 조각배 | 수전·도하에서 수적이 아닌 부대도 물에 들면 조각배(물 1칸 2). 승선/하선 물보라·글자·소식, 물결 흔들림·V자 물길, 잔물결 애니메이션. 물 위 공 −18%·방 −12%(수적 제외). 해자는 막힘 | `js/battle.js` `syncBoat`·`unitImgFor`·`moveCostBase`·`drawWaterWaves`·`drawUnit` |
| 추격·전장 유틸 | 추격(근접 처치 뒤 65% 추가 타격), 근접 받는 피해, 성문·장애물 피해, 사거리·책략 범위 +1, 고유특기 재발동, 패전 병력 손실 감소, 이동 후 사격 −12%(백발궁 무효) | `js/battle.js` `pursuitStrike`·`calcDamage`·`calcGateDamage`·`triggerPassive`·`maxLossCut` |
| 내정·외교 | 성 단위 `내정 수입`·`군량 유지비`, 장수 단위 `외교·등용 성공률`·`일기토`·`정찰 범위`. 상한 수입 +60%·유지비 −40% | `js/app.js` `heroTfx`·`cityTfx`·`econForecast`·`upkeepOf`·`advanceMonth`·`recruitChance`·`openPeaceTerms`·`explore`·`scoutMonths` |
| 원정·회군 | 기준 거리 2.6배 이상은 3턴 행군. 행군 중 출발 성 함락 시 회군·요격 패배·전투 이탈 병력이 적 성에 합쳐지던 버그 수정 → 최근접 아군 성 복귀, 도착·요격 창에 함락 경고 | `js/app.js` `marchTurns`·`fieldHome`·`recallMarch`·`SK.load`·`openPendingMarch`, `js/battle.js` `homeOf`·`interceptDefeat`·`defeat` |
| 검증 | 사기 323/248/345(100/40/회복), 기절 12%·적 사기 −10, 승선 공 52→37, 3턴·2턴 동시 출정 → 요격 2 → 공성 2승 → 수성전 2곳 연쇄, 12성 24개월 콘솔 0 | `preview/v531/` |

## ✅ v5.30 — 6라운드: 보물 전투 규칙·일기토 컷인·야간 전장·영토 캐시 (2026-11-22 · `?v=44`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 보물 전투 규칙 | 연격 확률·연속 사격·한 턴 2회(3턴 쿨타임)·주변/관통 추가 피해·수전·산악·야간 지형 보정·반사 피해·돌격·측면 추가 피해를 실제 전투 판정에 연결. 전장 적용 97→**107종**, 미적용 81→70절. 숫자 없는 문구는 기본값으로 옮기고 UI에 밝힘 | `js/data.js` `TREASURE_FX_*`·`parseTreasureFx`, `js/battle.js` `extraKindOf`·`extraStrike`·`areaStrike`·`counter`·`doAttack`·`calcDamage` |
| 일기토 | 이름 있는 장수 근접 교전에 좌우 초상 컷인, 숙적 붉은 표시, 한 판 3회·상대별 1회, ×4에서 180ms 안쪽 | `js/battle.js` `duelCutin`, `css/game.css` `.duel-cutin` |
| 타격감 | 불티 이펙트·베기 두 갈래·짧은 진동, 크리티컬 화면 번쩍임, 예고 창에 연격·광역·관통·한 턴 2회 표시 | `js/battle.js` `impactAt`·`critFlash`·`drawFx`·`openAttackPreview` |
| 야간 전장 | 야영 기습전 = 밤 전투. 화면 밤색 multiply + 횃불 빛, 제목 `야간 ·`. 흑갑·해동병법이 실제로 붙음 | `js/battle.js` `drawNight`·`terrFxPct` |
| 영토 캐시 | 칸별 80거점 거리 재계산을 없애고 최근접 2거점·반경·잡음을 1회 캐시(잡음 4칸 보간). 21성 달 넘김 중앙값 112→43.5ms, 영토 다시 칠하기 15.2ms | `js/map.js` `buildTerritoryGeo`·`drawTerritory` |
| 검증 | 8종 전장 배경·배치 정상(통행불가 타일 위 부대 0), ×4 자동 공성전 승리·콘솔 0, 연격 10회 중 5회·연속 사격 8회·반사 315·한 턴 2회 동작 | `preview/v530/` |

## ✅ v5.21 — 징병·요격·수성배치·성문 파괴 연출·점프 침공·탐라·상단바·소세력 부하 (2026-11-21 · `?v=35`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 징병량 | 기본 `2,500` → **`1,200`**, 추가 보너스 `800` → `350`. 금 150 · 군량 120 유지 → 화면 표시 약 `1,4xx~1,5xx명`. 병영 메뉴(`+1,200`)·군사 조언(`1200`)·오류 문구 `미` → `군량` | `app.js` `openRecruit`·`CMDS.recruit.run`·`openBarracksMenu`·`advisor` |
| 요격대 병력 | 부대 수 `5~8 × 최소 900`이라 2,000명 성도 4,500명이 나오던 것을 **목표 성 병력의 25~40% · 2~6부대 · 부대당 최소 200**(규모 비례)으로. 2,000명 성 = `500~800명 · 2~3부대` | `app.js` `stepMarches` |
| 요격전 편성 | 경고창에 적힌 요격대 병력과 **실제 전장 편성이 일치**(700명 요격대가 4,860명으로 불어나던 문제) — 부대 수 2~6 · 부대당 병력 = 요격대/(부대 수+0.5) | `battle.js` `startBattle` |
| 수성전 배치 | 수성전 진입 전 **[누가 어디서 지킬까]** — 출진 장수 **최대 10명 선택** + 장수별 **외성 / 망루 / 내성** 자리 선택, 요약(출진 병력·남는 예비·자리 분포). 고르지 않은 병력은 성에 예비대로 남고 이기면 그대로 유지 | `app.js` `openDefenseDeploy`·`buildDefensePlan`, `battle.js` `defenseZoneSlots`·`placeSide` |
| 성문 통과 | 수성측(성 주인) 부대는 **살아 있는 자기 성문을 자유롭게 통과**(이동·성문 타일 클릭 이동). 적 침공군만 문에 막힌다 → 성 안에 갇히던 문제 해소 | `battle.js` `moveCost`·`onTileTap` |
| 파괴된 성문 | `assets/battle/gate_broken.webp`(256×320 투명 WebP) — 부서진 문짝·문설주·잔해 돌·뚫린 통로. 성문이 무너지면 닫힌 문짝 위에 얹어 실제로 박살 난 모습으로. 겹성벽 그림마다 문 위치 보정표 | `battle.js` `drawBrokenGates`·`GATE_ART_OFF`, `tools/v521_gate_broken.py` |
| 점프 침공 | `planPlayerInvasion`이 2칸 건너(`ring`) 성에서도 침공 → **직접 도로·해로로 이어진 인접 성(`adj`)에서만** | `app.js` `planPlayerInvasion` |
| 탐라 좌표 | 자동 좌표가 제주 동북 바다(0.856, 0.514) → **제주 섬 한가운데(0.845, 0.523)**. `CITY_COORD_FIX` 보정표 신설 | `js/city_geo.js` |
| 상단 자원 바 | 병력 5자리·금고 6자리에서 아이콘·도감 버튼과 겹치던 문제 — 아이콘 버튼 34px·간격 축소 + 자릿수별 밀도(`data-res=short/long/xlong`)로 글씨·아이콘·보조 합계 단계 축소 | `css/game.css`, `app.js` `refreshHud` |
| 소세력 5팀 | 도겸(진규·조표·진등·장개·도상 **6**) · 공융(왕수·무안국·종보·좌승조·손소 **6**) · 한수(염행·양추·이감·성공영·장횡·후선 **7**) · 엄백호(엄여·주혼·추타·황룡·소건 **6**) · 왕랑(주흔·장아·하제·고정·동습 **6**) — 랜덤 재야 보충 없이 고유 부하로 고정 | `data/historical_scenarios.json`, `data.js` `EXTRA_GENERALS`(13인)·`EARLY_RETAINERS` |
| 검증 | 390×800 실플레이: 징병 1,4xx~1,5xx · 요격 2,000/6,000/14,000명 성 → 600/1,650/3,600명(26~30%) 및 전장 편성 일치 · 수성 배치 5명+수비병 2부대·자리대로 배치 · 성문 밖 출격 이동 성공 · 성문 파괴 연출 1·2·3중 확인 · 점프 침공 0건 · 세력 카드 장수 수 일치 · 콘솔·pageerror 0건 | `tools/v521_*.py` (gitignore) |

## ✅ v5.20 — 조선·고려·사섭군·공손강군 28세력 · 신규 아트 6인 · 실플레이 버그 5종 (2026-11-21 · `?v=34`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 세력 수 | 1막 24 → **28세력**. `joseon`(조선, 완산 중도시, mark `조`, `#991B1B`) · `goryeo`(고려, 개성 소도시, mark `려`, `#6B21A8`) · `shi_xie`(사섭군, 남해 소도시, mark `사`, `#A16207`) · `gongsunkang`(공손강군, 요동 중도시, mark `강`, `#78350F`) | `data/historical_scenarios.json`, `data.js` `FACTIONS`·`FACTION_MARK`·`FACTION_COLOR` |
| 조선 | 이성계(군주)·세종대왕·이순신·정도전·정몽주·권율·김시민·정약용·김종서·곽재우 **10명** | `historical_scenarios.json`, `EARLY_RETAINERS` |
| 고려 | 왕건(군주)·강감찬·서희·윤관·양규·최영·척준경·신숭겸·배현경·박서 **10명** | 같음 |
| 사섭군 | 사섭(군주)·사휘·사일·사광·환린·여대 **6명**(+초기 식구 사흠, 인게임 7명) | `EXTRA_GENERALS`(사광·환린) |
| 공손강군 | 공손강(군주)·공손도·공손공·비연·유의·양조 **6명**. 공손찬군의 공손공은 빼고 북평은 공손속으로 | `EXTRA_GENERALS`(유의) |
| 한국 계열 | `KOREAN_FACTIONS`에 `joseon`·`goryeo` 추가, `MAJOR_FACTIONS`에도 등록 — 완산·개성 주점이 한국 인재 풀만 받는다 | `data.js`, `app.js` |
| 소세력 보충 | `padStartRosters` 풀 보충에서 `job === '군주'`·시나리오 군주 제외 | `data.js` |
| 신규 아트 | 서서·사섭·공손강·한현·이각·이유 **초상+SD 12장**, 투명 256×256 WebP | `assets/portraits/v520/`·`assets/units/v520/`, `data/v58_art_manifest.json` |
| 버그 1 | 주점·탐색에 다른 세력 군주·왕 등장 → `SK.lordNameSet`·`SK.isLordOnly`로 주점 시드·해마다 등장·탐색·성 보충에서 제외 | `data.js`, `app.js` `seedTalents`·`refreshDebut`·`tavernPool`·`refillTalents`·`explore` |
| 버그 2 | 월정산 '군량 순'이 농원 비축을 빼고 계산 → `foodNet += farmGain` | `app.js` |
| 버그 3 | 수성전 적장 이벤트를 '아군' 버프로 표시 → `적군` 치환 + `적 장수 효과` 안내 | `battle.js` `showIntro`, `css/game.css` |
| 버그 4 | 승리 결산 《청주을(를)》 조사 오류 → `SK.josa` | `battle.js` |
| 버그 5 | 군량 단위 `미 −193` → `군량 −193` | `app.js` 월정산·출진·대수확 |
| 버그 6 | 마지막 성을 철수로 잃으면 패망 처리 없음 → 남은 원정대 배수진/패망 | `app.js` `surrenderCity` |
| 버그 7 | 패망 뒤에도 다음 달·행군 이벤트 진행 → `SK.lockRun()`·`s.over` 잠금, `[새로 시작]` | `app.js`, `battle.js` |
| 검증 | 28세력 도시·수도·장수 중복 0, 조선 10·고려 10·사섭 7·공손강 6 인게임 명부 일치, 아트 HTTP 200, 콘솔·pageerror 0건(390×800) | `tools/v520_local_check.py`·`v520_ui_check.py`·`v520_play3.py` (gitignore) |

## ✅ v5.19 — 1막 주 세력 드림팀 · 한현군(장사)/맹획군(운남) 24세력 (2026-11-21 · `?v=33`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 세력 수 | 1막 22 → **24세력**. `hanxuan`(한현군, 장사 중도시, mark `현`, `#A21CAF`) · `meng_huo`(남만 맹획군, 운남, mark `맹`, `#C2410C`) | `data/historical_scenarios.json`, `data.js` `FACTIONS`·`FACTION_MARK`·`FACTION_COLOR` |
| 손견군 | 수도 `장사` → 강동 길목 **`시상`**(장사는 한현군에게). 손견·손책·손권·주유·여몽·황개·정보·한당·주태·태사자·감녕·노숙 12명 | `historical_scenarios.json` |
| 유비군 | 유비·관우·장비·조운·제갈량·방통·서서·강유·간옹·손건·미축·미방 **12명**. 공손찬군에서 조운을 뺀다 | `ACT1_ROSTER_TARGET.liubei: 12`, `EXTRA_GENERALS`(서서) |
| 조조군 | 곽가·허저·우금·서황 추가 **14명**, 장료 제외(동탁군 → 여포군) | 같음 |
| 동탁군 | 장수·우보·단외 추가 **12명**. 화웅·곽사·서영·번조·가후 유지 | `EXTRA_GENERALS`(우보) |
| 마등군 | 마등·마초·마대·방덕·마휴·마철·성의 **7명** | — |
| 한현군 | 한현(C급 군주)·황충·위연·양령·형도영·진응·포륭 **7명** | `EXTRA_GENERALS`(한현·양령·형도영·진응·포륭) |
| 맹획군 | 맹획·축융·올돌골·목록대왕·타사대왕·아회남·대래동주·맹우·동도나·금환삼결·망아장 **11명** | `EXTRA_GENERALS`(아회남·대래동주·맹우·동도나·금환삼결·망아장) |
| 4막 정리 | 4막 남중 호족 id `meng_huo` → **`nanjung`**(1막 맹획군과 안 겹치게). 명부·수도·색 그대로 | `historical_scenarios.json`, `data.js` |
| 등장 연도 | `f.generals`에 적힌 장수는 `debutYear` 무관하게 시작 명부에 넣는다(`padStartRosters` · `enrichFactions`) | `data.js`, `app.js` |
| 검증 | 24세력 도시·수도·장수 중복 0, 8개 세력(유비·조조·여포·손견·마등·동탁·한현·맹획) 인게임 `[장수]` 명부 전수 일치, 콘솔·pageerror 0건(390×800) | 로컬 검증 스크립트(`tools/v519_roster_check.js`·`tools/v519_ui_check.py`, gitignore) |

## ✅ v5.18 — 시나리오 1막 개방(2~4막 준비중 카드) · 1막 22세력(여포군·장각군) · 한국 3국 명부 · 성 헤더 정돈 (2026-11-21 · `?v=32`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 시나리오 카드 | 1막만 열고 2·3·4막은 `새 컨텐츠 준비중` 잠금 카드 3장(토스트만) | `app.js` `openScenarioPicker`·`soonCard`, `css` `.scbn.soon` |
| 1막 판도 | 유비군 익주 영안(파군) 이동 · 여포군(복양)·장각군(여남) 신설로 22세력 | `data/historical_scenarios.json`, `data.js` `EARLY_RETAINERS` |
| 중복 정리 | 동탁 여포·고순, 원소 송헌, 마등 한수, 유언 장로 제거 → 도시·장수 중복 0 | 같음 |
| 한국 3국 | 군주 1명 + 명장·책사 10/7/10명, `구수/내해/사반왕` 중복 제거 | `data.js` `KOREAN_EXTRA` |
| 성 헤더 | `대도시 · 3중 성벽` 배지를 둘째 줄로 (우측 자원과 겹침 0) | `index.html`, `css` |

## ✅ v5.17 — 조조전 스케일 대형 전장 · 3중 성곽 내성 · 미니맵 · 전직 3회 · 5,000/10,000 (2026-11-21 · `?v=31`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 맵 11종 | `preview/v517_maps/battle_*.png` → `assets/maps/v2/battle_*.webp`(교체) + `siege2`·`siege3` 신규. `hq_ally`·`hq_enemy`·`village` → `assets/battle/*.webp` | `assets/maps/v2/`, `assets/battle/` |
| 동적 격자 | 요격 8종·소도시 24×24 · 중도시 28×28 · 대도시 32×32. `N`·`WORLD`를 `B.cols`·`B.rows`로 | `js/data.js` `SK.MAPS`·`SK.battleSizeFor`, `js/battle.js` |
| 지도 생성 | 지도마다 `A`(아군 본진)·`E`(적 본진)·`V`(마을) 심기, `SK.MAP_META`에 좌표 기록 | `finishMap`·`placeSite` |
| 1×1 본진·마을 | 본진 병력 +20%·MP+10·방어+25%, 마을 +10%·MP+5·방어+15%. 밟으면 점령(색·라벨) | `siteBonusOf`·`sitePhase`·`drawSites` |
| 총대장 승패 | v5.32 총대장 격파=승 폐지 → v5.38 본진 점령도 폐지. 승패는 전멸만, 본진 점령은 사기 ±25 역전(1회). `♛` 표시 | `finishCheck`·`captureHQ`·`B.winReason` |
| AI 역할 | 수비 `guard`(본진 사수) / 돍격 `assault`(마을→아군 본진), 수성전 전원 돍격 | `aiGoalOf`·`enemyAct` |
| 3중 성곽 | 아래 가로 성벽+정문 → 가운데 성벽+정문 → 맨 위 네모(ㄷ자) 본성 성곽+문 안에 총대장 본진. 성문 2칸 두께 통로 | `siegeMap(3)` |
| 단계 돌파 | 1단 문 파괴 → 외성 마당, 2단 → 중성, 3단 → 본진. **성문이 살아 있으면 성벽 너머 공격 불가** | `wallBlocked`·`canHit`·`planAuto` |
| 망루·성내 마을 | 1중 성벽 뒤 좌우 망루 T, 1·2단 사이 마을 2곳(중도시 포함), 소도시는 천막 옆 2 + 성 앞 1 | `siegeMap` |
| 미니맵 | 우측 상단 104px 축소도 + 총대장 금테 + 화면 흰 사각형 + `◧/◨` 접기 + 터치 이동 | `buildMinimap`·`drawMinimap`·`bindMinimap`, `#battle-minimap` |
| 출진·상한 | 최대 10부대(기존 유지), 일반 5,000 / 군주 10,000 **고정**, 관직은 공·방·봉급·충성 보상으로 | `js/data.js` `SK.troopCapOf`, `js/app.js` `openAppoint` |
| 전직 3회 | `at: [10,20,30]`, 이름 4단계, 병종별 Lv.30 궁극기 18종 추가. SD 동테→은테+깃발→금테+오라, 전직 팝업 | `SK.PROMO`·`SK.tierForLv`·`js/app.js` `queuePromotion`·`flushPromotions`, `drawUnit` |
| 생포/퇴각 | HP 0 → 15% 생포 / 85% 퇴각, 결산 `생포`(금)·`퇴각`. 생포된 적장은 포로 확정 | `downUnit`·`battleReportHTML`·`rollPrisoners` |
| 포로 몸값 | `rec.by`(잡은 세력)로 `"OO군의 포로 몸값 제안"`, 멸망 세력은 제안 중단 안내, `가둔 장수`→`포로` | `js/battle.js` `addPrisoner`, `js/app.js` `prisonTick`·`offerFromOf` |
| 내정 성곽 | 1·2·3중 겹테두리 + `N중 성벽` 배지, 시설 칸 소 6 · 중 8 · 대 10, 대도시 10칸 자리 | `js/app.js` `SLOT_MAX`·`YARD_SPOTS`·`renderSceneLevel`, `css` `.city-scene.ring-*` |
| 밸런스 | 적 6~10부대·900~5,200, 적 명장 공·방을 아군과 같은 식으로(60 기준), 대형 전장 턴 40 | `startBattle`·`makeNamedEnemy` |
| 자동전투 | 책략이 공격을 늘 앞서 성문 앞 교착 → **공격·성문 먼저**, 회복만 책략 우선 | `planAuto` |
| 지형 정합 | 요격전 8종 타일을 배경 그림에 맞춰 다시 그림(십자로·절벽+강+다리·풀밭+덤불·진영 흙바닥·강+두 다리·가로 성벽). `gorge` 지도가 등록 목록에서 빠져 있던 문제 수정 + 지도 누락 자동 점검 | `js/data.js` |
| 검증 | `tools/v517_smoke.py`·`v517_logic.py`·`v517_rules.py`·`v517_auto.py`·`v517_shots.py`·`v517_play.py` — 콘솔 0, 스크린샷 `preview/v517/` |  |

## ✅ v5.16 — 인물·보물 도감 · 천하통일 엔딩 · 공성 전란 피해 (2026-11-21 · `?v=30`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 인물 도감 | 625명 수집 체크(내 장수·포로·전장/주점 조우), 세력·등급 필터, 수집률, 초상 그리드, 5능력치 카드 | `app.js` `openCodex`·`codexMerge`·`codexMeet` |
| 보물 도감 | 151종 보유/획득 체크, 종류·등급 필터, 효과 표시 | `app.js` `codexTreasure`·`codexTreRows` |
| 누적 기록 | `localStorage['samgukji-jojo-codex']` + `state.codex` — 다음 회차 유지 | `app.js` `codexRead/Write` |
| 천하통일 엔딩 | 80/80 달성 시 1회 엔딩(걸린 달·거점·장수·명성·도감 %, 등급 칭호) | `app.js` `checkUnification`·`showUnification` |
| 결산 합계 | 딜/탱/힐/처치 표 아래 `합계` 줄 | `battle.js` `battleReportHTML` |
| 공성 전란 피해 | 7턴~·성문 파괴 수에 비례해 성벽·시설 경험/레벨·농업·상업·치안·인구 손실 | `battle.js` `victory` |
| 문구·수치 | 1막 부제·표지 `19 병과 · 625 장수` | `data/historical_scenarios.json`, `index.html` |
| 병과 핀셋 | 간옹·진림·진군·유엽·왕찬·허유→책사, 완적→군악대 | `data/generals.json` |
| 야영 스폰 | 목책(F)·바위(M) 위 아군 → 진영 안 14~15행, 천막 위 소나무 → 좌우 가장자리 | `js/data.js` `campMap`·`allySlots` |
| 전투 콜백 | `B=null` 뒤 `B.over` 접근 3곳 보호 | `js/battle.js` `counter`·`useItem`·`waitUnit` |
| 검증 | 라이브 47거점 실전 + 엔딩, 콘솔 0 | `tools/v516_*.py`, `preview/v516_live/` |


## ✅ v5.15 — 조조전식 밸런스 대수술 · 8종 요격전 · 1막 판도 정리 (2026-11-21 · `?v=29`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 삼각 상성 | 보병(검병·등갑병·무도가)→궁병 **+20%** · 궁병(궁수·연노·궁기)→기병·야수·책략계 **+18%**, 창병 **+20%** · 기병·야수→보병 **+18%** · 창병→기병·야수 **+35%**. 피해 계산·기술 피해·전투 예고 전부 반영 | `js/data.js` `SK.TRIANGLE`·`SK.triangleMul`, `js/battle.js` `calcDamage`·`estSkillDmg`·`openAttackPreview` |
| 반격 | 최소 사거리(`minRng`) 안쪽이면 반격 불가 · 반격 피해 **75%(검병 90%)** · 예고 창에 배율 표시 | `js/battle.js` `canCounterAt`·`counterMulOf`·`counter`·`openAttackPreview` |
| 등갑병 4딜 벽 | 방어 계수 **0.62 → 0.52** + 최소 피해 하한 `max(4, atk×2.2×sizeScale)` (투석은 0.55배) | `js/battle.js` `calcDamage` |
| 야수병 | 기본 이동 **5**(data.js·classes.json 동시) · 숲·산 진입 1 · 숲·산 위 또는 산전·밀림전이면 **+1(6급)** | `js/data.js` `SK.CLASSES`, `data/classes.json`, `js/battle.js` `movOf`·`reachSet`·`moveCost` |
| 수성전 사거리 | 성벽·망루·본성(C·T·K) 위 궁수·궁기·연노·포차·발석차 **사거리 +1**, 지형 보너스와 합산해 **최대 +1** | `js/battle.js` `effRng`·`wallRngBonus` |
| 군악대·무희 오라 | 턴 시작 마름모 2칸: 군악대 **MP+4·공+8%(1턴)**, 무희 **회피·치명+8%** + 적 **공−8%** | `js/battle.js` `classAuraPhase` (아군·적 페이즈 시작에 호출) |
| 병과 재분배 | 책사 85→40 · 군악대 43→21 · 연노 11→25 · 등갑 14→22 · 무도가 16→25 · 포차 17→23 · 궁기 23→28 · 궁수 29→42 · 검병 36→48 (능력치 기반 배정) · 공융→군주·왕랑/성충→책사 | `data/generals.json` |
| 1막 판도·인원 | 동탁 낙양+호로관 / 유표 양양 / 원소 남피 · 동탁·원소·조조·손견·유표 **12명**, 유비 **7명**, 나머지 **최소 6명** | `data/historical_scenarios.json`, `js/data.js` `SK.ACT1_ROSTER_TARGET`·`padStartRosters` |
| 행군 2일 | `MARCH_MIN = 2` — 모든 공격이 2일 행군, 첫날 요격 기회 | `js/app.js` |
| 요격전 8종 | 평야·도하·산전·**밀림**·**협곡**·**야영**·수전·요새. 지형별 가중치로 고르게 등장 | `js/data.js` `SK.MAPS`·`SK.BATTLE_TYPES`·`SK.enemyClassesFor`·`enemySlots/allySlots`, `js/app.js` `interceptTypeFor` |
| 신규 맵 그림 | `battle_forest.webp`·`battle_gorge.webp`·`battle_camp.webp` (1400×1400 WebP, 358~418KB) | `assets/maps/v2/` |
| 야영 프랍 | camp 맵에 막사·보급·목책 프랍 배치, `drawBattleProps`가 camp도 그림 | `js/battle.js` |
| 도움말 | 전장 `?`에 병과 상성·반격·군악대/무희 오라 항목 추가 | `js/app.js` `SK.showHelp` |
| 검증 | `tools/v515_verify.py`(단위·판도·인원·맵·상성·반격·오라·성벽 사거리), `v515_autobattle.py`(밀림·협곡·야영 자동 결착 5~6턴 승), `v515_def.py`(수성전 성문 파괴) — 콘솔·pageerror **0** | `preview/v515_local/` |

## ✅ v5.14 — 수성전 성문 진영 · ◇ 마름모 사거리 · 태수/군사 추천 · 스킬 밸런스 (2026-11-21 · `?v=28`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 수성전 성문 | `gateAttackerSide()` = `B.defense ? 'enemy' : 'ally'` — 성문 황금 타일·클릭·자동전투 모두 이 진영만. 수성전 아군이 자기 문을 누르면 `수성전 — 우리 성문은 아군이 칠 수 없습니다` | `js/battle.js` `isGateAttacker`·`drawHighlights`·`onTileTap`·`openGateAttack`·`planAuto` |
| 수성전 적 AI | 침공군이 **성문을 실제로 부순다** — `gateStrikePlan`으로 문 앞까지 이동해 `calcGateDamage` 타격, 문이 무너지면 안쪽 문으로 넘어가고 적이 성안으로 들어온다 (전투 피드 `.feed-pill.bad`) | `js/battle.js` `gateStrikePlan`·`enemyGateStrike`·`enemyAct`, `css/game.css` |
| 수비 AI | `planAuto`에서 문을 부수는 진영이 아니면 `kind:'gate'`를 고르지 않고, 적 요격·망루(T)/본성(K) 사수 가중치를 수비측 전체로 확대 | `js/battle.js` `planAuto` |
| 사거리 표시 통일 | `drawHighlights`·`renderTargetBar`가 `u.rng` 대신 **`effRng(u)`**(지형 +1 포함)를 써서 실제 `canHit` 판정과 일치. 책략 대상을 고르는 동안은 이동 범위(파랑)를 깔지 않아 범위가 맑게 보임 | `js/battle.js` |
| ◇ 마름모 사거리 | 공격·책략 거리 계산을 정사각 `cheb`에서 **맨해튼 `manh`(`abs(dx)+abs(dy)`, 대각선 = 2)** 로 변경. 근접 1칸 = 상하좌우 4칸, 궁수 3칸 = 20칸 ◇. 이동 BFS·인연·특기 주변 판정은 그대로 `cheb` | `js/battle.js` `manh`·`canHit`·`trySkillAt`·`planSupportSkill`·`enemyAct` |
| 사거리 경계선 | 책략 범위에 **◇ 윤곽선**(테두리 3.2px)을 그려 지형색에 묻히지 않게. 범위 채움도 진하게 | `js/battle.js` `drawHighlights` |
| 병종 rng 정합 | 궁수·궁기 `3`, 연노병 `4`(이상 2), 창병 `2`(마름모 2칸 = 예전 정사각 1칸과 같은 8칸), 책사·풍수사 `3` — `data.js` 설명과 `data/classes.json` `attackRange`를 **두 곳 모두** 맞춤 (`HANDOFF` 규칙) | `js/data.js` `SK.CLASSES`, `data/classes.json` |
| 관아 추천 | 태수 = 정치 60% + 통솔 40%, 군사 = 지력 60% + 매력 40%로 정렬하고 **상위 2명에 진한 초록 `추천`**(건물 배속과 같은 `.duty-reco`), 각 줄에 `적합도` 표기. 군주가 주둔한 성도 나머지는 적합도 순 | `js/app.js` `openGovernorPick`·`openAdvisorPick`·`govScore`·`advScore` |
| 책략 밸런스 | 2연타 폭딜 하향: `연격` 130%×2 MP10 → **92%×2 MP12**, `연노사격` 115%×2 MP10 사거리5 → **85%×2 MP12 사거리4**. 위력 예산표(MP8~9 ≈140% · MP10 ≈150% · MP12 ≈175~185% · MP14 ≈195% · MP16+ ≈210~230%)에 맞춰 25종 전수 조정 (아래 표) | `js/data.js` `SK.SKILLS` |
| 파생 책략 위력 버그 | `applyClassData`가 효과문의 **첫 %**를 집어 `회피율 +15%`만 있는 기술이 15% 위력이 되던 문제 → `N배` 우선, 없으면 가장 큰 %, 2연타 92%·3연타 72% 상한. 18병과 54종 기술 위력이 제값을 하게 됨 | `js/data.js` `applyClassData` |
| 특기 좀비화 하향 | `turn_start` 회복 특기가 매 턴 무제한 8%로 5×5 아군을 살려 두던 문제 — **마름모 2칸·3%(자신 1.5%)·전투당 4회**. 사기·방어 계열 특기는 1턴 옅은 강화도 함께. 유비 `인의의 군주` 설명·수치 동기화 | `js/battle.js` `triggerPassive`, `data/unique_passives.json` |
| 검증 | 390×680 실측: 수성전 아군 성문 클릭 차단(내구도 1,340 그대로·모달 0) · 아군 자동전투 선택 `skill/move`만 · 적이 1/2 문을 부숴 2/2로 넘어가고 성안 교전 · 공성전 아군 성문 공략 모달 정상 · 궁수 ◇ 20칸(대각선 모서리 0)/근접 4칸 · 태수·군사 `추천` 2명 · 자동전투 결착(공성 39초 승 / 수성 69초 승) · 콘솔 0건 | `tools/v514_verify.py`·`v514_autobattle.py`·`v514_def_auto.py`, `preview/v514_local/` |

### v5.14 책략 조정표 (MP / 위력 / 사거리·범위)

| 책략 | 이전 | 이후 | 비고 |
| --- | --- | --- | --- |
| 지휘 | MP12 · 3칸 버프 +20% | MP12 · **2칸(◇)** +20% | 마름모 3칸은 25칸이라 2칸(13칸)으로 |
| 돌파 | MP10 · 155% | 그대로 | 기준점 |
| 집중사격 | MP8 · 145% · 4칸 | **MP9 · 140% · 3칸** | 궁수 기본 3칸과 일치 |
| 관통창 | MP8 · 140% · 2칸 | **MP9** · 140% · 2칸(◇) | 마름모 2칸 = 8칸 |
| 소보급 | MP10 · 16% · 2칸 | 그대로 | ◇2칸이 상하좌우 2 + 대각선 1 모두 커버 |
| 대보급 | MP20 · 13% · 2칸 | **MP22 · 12%** · 2칸 | 13칸 광역 힐 |
| 고무 | MP12 · +30% · 2칸 | 그대로 | |
| 풍수 | MP16 · -25% · 3칸/2칸 | **MP15** | |
| 화계 | MP12 · 260 | **MP12 · 240** | |
| 산악강타 | MP8 · 150% | **MP9 · 145%** | 지형 무시값 |
| 수류참 | MP8 · 150% | **MP9 · 145%** | |
| 요술 | MP14 · -30% | 그대로 | |
| **연격** | **MP10 · 130%×2 = 260%** | **MP12 · 92%×2 = 184%** | 2회 판정은 유지 |
| 야습 | MP10 · 160% | **150%** | |
| 유혹 | MP12 · -35% | **MP13** | |
| 포격 | MP8 · 200% · 5칸 | **MP10** · 5칸 | 성문·성벽 2배 |
| 투석 | MP8 · 320 · 7칸 | **MP11 · 300 · 6칸** | |
| **연노사격** | **MP10 · 115%×2 = 230% · 5칸** | **MP12 · 85%×2 = 170% · 4칸** | 관통사격(170%)과 같은 예산 |
| 관통사격 | MP12 · 170% · 5칸 | 165% · **4칸** | |
| 해일 | MP18 · 300 · 3칸/2칸 | 그대로 | |
| 천무 | MP14 · 185% | 그대로 | 근접 최고봉 |
| 환무 | MP14 · -40% | **MP15** | |
| 연속포격 | MP14 · 240% · 6칸 | **MP16** · 240% · 6칸 | |
| 화염투석 | MP16 · 380 · 7칸/2칸 | **MP20 · 340 · 6칸/2칸** | |

> 파생 기술(18병과 54종)도 같은 규칙을 따른다 — `N배` 표기가 있으면 그 값, 없으면 가장 큰 %, 둘 다 없으면 MP 비례. 2연타 한 대 92%, 3연타 72% 상한.

### 보류 / 추후 아이디어 (사용자 메모) — 1막 판도·행군 2일·병과 상성/재분배 항목은 **v5.15에서 반영 완료**
- **보물 컬렉션(보물 도감)** & **인물 도감** (일단 킵 — 수집 현황/실루엣·해금)
- ~~1막 시작 영토 & 인원 조정~~ (v5.15 완료):
  - 영토: 동탁(낙양+호로관까지), 유표(양양 1개), 원소(남피 1개) 시작
  - 인원: **동탁·원소·유표·손견·조조 각 12명** / **유비 7명(유비·관우·장비·손건·미축·간옹·미방 현행 유지)** / **나머지 모든 잔존 세력(한국 3국 포함) 최소 6명** 맞춰 주기
- ~~행군 턴 2턴 통일 (`MARCH_MIN = 2`)~~ (v5.15 완료): 모든 성 공격을 무조건 2일(2턴)로 통일해 도중 요격전·지원군 타이밍 확보
- ~~병과 상성·인원 미세 조정~~ (v5.15 완료): 창병은 기병(+35%)에 강하되 **궁병에게 약하게(+20% 피격)** (검병·등갑병만 방패로 궁병에 강함) / 군악대는 **20~25명** 수준 유지(책사 85→~45)
- ~~18병과 스탯·데미지 공식 전수표 정비~~ (v5.15에서 상성·반격·하한까지 반영) (대대로 손보기) + **과다 병종(`책사 85명`·`군악대 43명`) 평균치로 축소 & 부족 병종(`연노병 11·등갑병 14·무도가 16·포차 17·궁기 23·궁수 29·검병 36` 등)으로 재분배**(공융/왕랑 포함)
  - ~~야수병: 기본 이동 **5**~~(v5.15 완료) (산지·숲에서 페널티 완화/기동 **6**급), 평지 1티어 기동은 기병(6) 유지
  - ~~수성전 성벽/진지 위 원거리·공성 병과 **사거리 +1**~~(v5.15 완료) (성벽 위 자리 잡기 전략성)
  - ~~무희·군악대 전장 **출진 오라**~~(v5.15 완료) (군악대: 주변 2칸 매 턴 MP 회복+사기 / 무희: 주변 보조·교란 오라 — 세워만 둬도 밥값)
  - 병과 재분배 시 **일러스트 수정 불필요** (인물 초상화 그대로 유지 + 전장 SD는 바뀐 병종 SD로 자동 매핑)

## ✅ v5.13 — 한국 3국 S급 올스타 · 세로 고정 · 풍수사 자가 치료 · AI 침공 압박 (2026-11-21 · `?v=27`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 한국 3국 | 1막~4막 시작부터 **고구려=광개토대왕(S)**(을지문덕·연개소문·양만춘·을파소) · **백제=근초고왕(S)**(계백·흑치상지·성충·복신) · **신라=진흥왕(S)**(김유신·문무왕·장보고·김춘추). 옛 군주 고국천왕·동천왕·초고왕·구수왕·벌휴이사금·내해이사금·산상왕은 재야 장수로 내림 | `data/historical_scenarios.json`, `data/generals.json` |
| 등급 표시 | 세력 선택 카드 초상에 군주 등급 배지 `S`·`A` — 시공초월 올스타 컨셉을 한눈에 | `app.js` `factionScreenCard`, `css/game.css` `.fx-tier` |
| 세로 고정 | `manifest.webmanifest`(standalone·portrait·아이콘 192/512) + `screen.orientation.lock('portrait')` 첫 터치·전체화면 진입 때 시도 + 일반 탭 가로 회전 시 `📱 세로 화면 전용` 오버레이 | `manifest.webmanifest`, `index.html`, `js/app.js` `lockPortrait`, `css/game.css` `#rotate-guard` |
| 풍수사 | `소보급`·`고무` 선택 시 **자기 발밑 타일도 초록 하이라이트**(`minR 0`) · 대상 칩 `나 (이름)` 표시 · 회복 설명에 "자기 자신 포함" | `js/battle.js` `drawRange`·`renderTargetBar`·`trySkillAt`, `js/data.js` |
| 적 AI | `planPlayerInvasion` 배율 **1.55 → 1.20**, 인접 성 1곳 대신 **같은 세력의 인접+주변(2칸) 성 병력 합산**(최대 3성 연계 출진). `graceOf` 유예는 그대로 | `js/app.js` `planPlayerInvasion`·`runAiCampaigns` |

## ✅ v5.12 — 코믹·올스타 리브랜딩 · 개그 한마디 · 내정 확장 (2026-11-21 · `?v=26`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 이름 | 게임 제목 **《꼬마영웅 대난투》** — 표지 로고·`<title>`·부제(`시공초월 올스타 · 천하제일 난투`) | `index.html`, `README.md`, `HANDOFF.md` |
| 시나리오 | 4종 코믹 개편 — `동탁이 우리 왕따시킨다던데?` · `위에 땅 니 거, 여긴 내 거!` · `배 다 묶어 놓은 거 실화냐?` · `자, 이제 셋이서 끝장 보자!` (판도·세력 구성은 그대로) | `data/historical_scenarios.json` |
| 연도 | 정사 연도 뱃지 → `1막~4막`, 날짜는 **`N년차 M월`**, 연표 팝업은 `시공초월 소식` + 코믹 한 줄, 버튼 `가보자고!`·`천하통일 가즈아!` | `data.js` `dateLabel`, `app.js` `SC_ACT`·`showTimelineCard` |
| 나이 | 장수 카드·상세·명부·주점의 `OO세` 표기 전부 삭제 (내부 계산은 유지) | `app.js` `showHeroInfo`·`renderCityGens`·`openRoster` |
| 개그 | `[꼬마영웅 개그 한마디]` 말풍선 — 이름 전용 160명 + 병종 19종·등급 폴백 | `data/hero_gags.json`, `data.js` `gagOf`, `app.js` `showHeroInfo` |
| 전장 | 3중 성벽에서 `인연` 피드가 `성문 1/3` 알약과 겹치지 않게 아래로 내리고 폭 축소(실측 겹침 0) | `css/game.css` `.battle-feed` |
| 밸런스 | 24개월 무입력 실측: 세력 멸망 0 · 중립 51→18곳 · 기근 0 · 바닷길 수전/산전 진입·딜표 정산 정상. 재야 수비병이 300명까지 깎이던 문제 → 월 10% 회복 + 실패 공격 피해 하한(기지 40%) | `app.js` `advanceMonth`·`resolveAiRaid` |
| 징병·훈련 | `[군사]`에서 **장수를 직접 골라** 실행 — 대기 우선, 통솔·매력(징병)/통솔·무력(훈련) 효율, EXP·공훈치 획득 | `app.js` `openRecruit`·`openTrain` |
| 탐색 | 보상 40~45% 하향(금 70~220·군량 90~220·의용병 소폭) + **능력치 기반 실패**(지력·매력 평균 90 → 5%, 70 → 18%, 45 → 40%) | `app.js` `explore` |
| 대상인 | 시장 큰 성 우선으로 가끔 방문해 **2개월 체류** — 군량 특가 +18%, 희귀 보물 1~2점 판매, 성 상단 칩·월정산·상인 창에 표시 | `app.js` `advanceMonth`·`openRiceTrader`·`openCity` |
| 시설 | 모든 건물 **주담당 + 부장 2명** — 부장 효과 +45%, 월 시설 EXP·공훈치, `[자동 배속]`은 주담당만 | `app.js` `slotMul`·`runSlots`·`openSlot`·`autoAssignDuty` |

## 📝 다음 패치 제보 메모 (`?v=27` 이후) — **아래 4건은 v5.14에서 반영 완료 (스킬·특기·병종 밸런스 포함)**

- **[긴급 버그] 수성전(`B.defense`) 성문 공격 아/적 반전 수정**: 수성전 중 아군(`ally`)이 자기 성문을 때리고 자동전투 AI도 자기 성문을 부수는 문제 — 성문 공격 가능 진영을 `B.defense ? 'enemy' : 'ally'`로 수정 (`js/battle.js` `drawHighlights`·클릭·`aiBestAction`).
- **관아 태수·군사 임명 `추천` 배지**: 태수(정치+통솔)·군사(지력+매력) 고를 때도 건물 배속처럼 상위 적임자에 `추천` 배지 표시 (`js/app.js`).
- **전장 사거리 표시 vs 실제 사거리 불일치 점검**: `drawHighlights`·`renderTargetBar`는 `u.rng`만 쓰고 `canHit`은 `effRng(u)`(지형 보너스 포함)를 쓰는 불일치 통일 + 원거리 `minRng`·성벽 너머 판정 점검 (`js/battle.js`).
- **전장·스킬·특기·병종 전체 밸런스 대수술** — v5.14에서 책략 25종·파생 기술 54종·`turn_start` 특기·병종 사거리는 정리. **남은 것: 18병과 기본 스탯과 공성/수성/산전/수전 데미지 공식 전수표(다음 패치)**.
- **원거리 병종 `rng` 수치 vs 설명 통일 및 마름모 사거리(`|dx|+|dy|`) 적용(확정)**: `궁수·궁기` 설명은 3칸인데 실제 `rng: 4`(+성/산 +1 = 5칸), `연노병` 설명 4칸인데 `rng: 5`인 불일치를 통일하고, 공격·책략 사거리 계산을 정사각형(`cheb`)에서 **조조전식 맨해튼 거리(`|dx| + |dy|`, 대각선 = 거리 2, ◇ 마름모 범위)**로 변경 (`js/data.js`, `js/battle.js`).

## 📝 다음 패치 제보 메모 (`?v=26` 이후) — **아래 4건은 v5.13에서 모두 반영 완료**

- **풍수사 자가 치료 가시화 & 편의**: `소보급`/`heal` 선택 시 자기 발밑 타일도 초록 하이라이트(`minR = 0`) + `[나]` 칩 표시, 턴 시작 자가 회복/자동 치료 보강 검토 (`js/battle.js`).
- **적 AI 침공 기준 완화 & 압박 강화(확정)**: `planPlayerInvasion`의 `1.55배` 컷을 **`1.15~1.25배`**로 낮추고, 적 세력이 인접 성 1곳뿐 아니라 주변 여러 성 병력을 합산·연계해서도 플레이어 성을 노리도록 개선 (`js/app.js`).
- **모바일 세로 화면 고정(확정)**: `manifest.webmanifest` `"orientation": "portrait"` + `screen.orientation.lock('portrait')` 시도 + 일반 브라우저 탭 가로 회전 시 `세로 화면 안내 오버레이` 또는 `9:16 세로 프레임 고정` 적용 (`index.html`, `css/game.css`).
- **한국 3국 시작 군주·에이스 S급 올스타 개편(확정)**: 시공초월 올스타 컨셉에 맞춰 `초고왕·벌휴이사금·내해이사금·고국천왕` 대신 1~4막 시작부터 **고구려=`광개토대왕(S)`(+을지문덕/연개소문)**, **백제=`근초고왕(S)`(+계백)**, **신라=`진흥왕(S)`(+김유신/문무왕/장보고)**으로 전면 승격 (`data/historical_scenarios.json`).
- **관아 태수·군사 임명 `추천` 배지**: 태수(정치+통솔)·군사(지력+매력) 고를 때도 건물 배속처럼 상위 적임자에 `추천` 배지 표시 (`js/app.js`).

## 📝 다음 패치 제보 메모 (`?v=25` 이후) — **아래 항목은 v5.12에서 모두 반영 완료**

- **장수 나이(`OO세`) 표기 제거**: 올스타 장수(삼국지+한국 영웅+후기 명장)를 그대로 자유롭게 등장시키되, 장수 카드·상세창·주점의 `OO세` 나이 숫자만 깔끔하게 삭제.
- **3중 성벽 상단 `인연` 배너 위치 조정**: 공성전 1/3 성문 알약과 왼쪽 `인연` 발동 띠가 겹치지 않게 아래로 살짝 내리기.
- **딱딱한 '열전' 대신 `[꼬마영웅 개그 한마디]`**: 장수 상세창에 위키식 열전 대신 유쾌한 말풍선 대사 탑재(예: 유비 `"우씌.. 누가 넘버 3래ㅡㅡ^ 나 넘버 2야.. 니네 관우랑 장비한테 이른다?"` 등 S·A급 전용 대사 + 전체 재치 한마디).
- **시공초월 올스타 + 코믹 톤 전면 리브랜딩**:
  - 진지한 정사 연도·`난세의 기록(반동탁연합 결성)` 내레이션 제거 → 유쾌한 코믹 시나리오 4종으로 개편:
    1. `동탁이 우리 왕따시킨다던데?` (구 190 군웅할거)
    2. `위에 땅 니 거, 여긴 내 거!` (구 200 패권 다툼)
    3. `배 다 묶어 놓은 거 실화냐?` (구 208 대결전)
    4. `자, 이제 셋이서 끝장 보자!` (구 220 삼국정립)
  - 인트로·돌발 이벤트·승패 대사·버튼(`기억해 두겠다` → `가보자고!` 등)도 코믹 톤으로 통일.

## ✅ v5.11 풀코스 대규모 업데이트 (2026-11-21 · `?v=25`)

사용자 제보 메모(`?v=24` 이후)를 **전부 반영**했습니다.

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 터치 | `[장수]` 카드 div 전환 + `.city-mid *`/`.gen-card *` pan-y — 초상화를 짚고 쓸어도 스크롤 | `css/game.css`, `app.js` `renderCityGens` |
| 등급 | 최고 스탯 62% + 상위 2스탯 가중, 최고 97+ S·93+ A·원본 S A 보호 → S 40 · A 101 · B 281 · C 203 | `data.js` `genScore`·`rebalanceTiers` |
| 나이 | `SK.ageOf` 최소 18세 보정 (마이너스·미성년 표기 제거) | `data.js`, `app.js` `heroAge` |
| 대기 카운트 | 행군·지원군·연병장 수련 제외 | `app.js` `pendingCount` |
| 계절 | 봄 4~5 · 여름 6~9 · 가을 10~11 · 겨울 12~3 + 상단 표기 동기화 | `app.js` `SEASON_KEYS`·`refreshHud` |
| 성별 금고 | `cs.gold`/`cs.food` + `s.purseCity` 가상 속성, 세수·봉급·유지비·건설·징병·수송·출진 보급 모두 성 단위, 옛 저장 비례 이관 | `app.js` `installPurse`·`totalGold`·`advanceMonth` |
| 자동 보급 | 굶주림·금고 빈 성에 이웃 내 성이 자동 수송 | `app.js` `autoSupplyNeighbors` |
| 장수 선택 | 징병·훈련·수송 호송 장수, 대기 우선 정렬, `[장수 전출]` 바로가기 | `app.js` `dispatchPool`·`openTransportAmount`·`openTransferPick` |
| 관직 | 문관 12 + 무관 12 = 24단계, 병력 +500씩·공방/내정 보너스 | `data.js` `OFFICES`, `battle.js` `makeAlly` |
| 포로 | 처형 삭제 → 억류(3개월 탈출 불가·이후 10%→순찰소/치안 2~3%), 충성 하락·매달 설득, 몸값(금·미·보물)·포로 교환 | `battle.js` `addPrisoner`·`openPrisoners`, `app.js` `prisonTick`·`openPrison` |
| 세이브 | 수동 5슬롯 + 자동, 초상·세력·연월·거점·시각 | `app.js` `saveTo`·`openSaveSlots` |
| 지도 | 모든 세력 지붕 색(`.m-roof`), 중립 수비병 1,500~2,500, 표지 첫 터치 BGM 해제 | `map.js`·`css`·`bgm.js` `kick` |
| 공성/수성 | 같은 성 동일 맵, 대도시 3중·중도시 2중·소도시 1중, 바깥 성문부터, `assets/battle/` 18종 격자 렌더 | `data.js` `siegeMap`·`siegeRingsOfCity`, `battle.js` `drawBattleProps`·`B.gates` |
| 전란 피해 | 수성 승리도 성벽·건물 경험치·농업·상업·치안·인구 손실 → `[요격]` 유도 | `battle.js` `defenseVictory` |
| 긴급 회군 | 침공 창·군사 메뉴에서 원정 부대 즉시 복귀 | `app.js` `openRecall`·`recallMarch` |
| 유랑군 배수진 | 성 전부 상실 + 원정 주력 생존 시 1회 점령 도전, 실패 시 패망 | `app.js` `openLastStand`, `battle.js` `lastStand` |
| 결산 딜표 | 장수별 딜·탱·힐·처치·MVP 👑 | `battle.js` `battleReportHTML` |
| 검증 | `tools/v511_smoke.py`·`v511_flow.py`·`v511_battle_ui.py`·`v511_econ.py`·`v511_siege3.py`, `preview/v511/`·`preview/v511_live/` | — |

## ✅ v5.12 — 코믹·올스타 리브랜딩 · 개그 한마디 · 내정 확장 (2026-11-21 · `?v=26`)

| 갈래 | 내용 | 코드 |
| --- | --- | --- |
| 이름 | 게임 제목 **《꼬마영웅 대난투》** — 표지 로고·`<title>`·부제(`시공초월 올스타 · 천하제일 난투`) | `index.html`, `README.md`, `HANDOFF.md` |
| 시나리오 | 4종 코믹 개편 — `동탁이 우리 왕따시킨다던데?` · `위에 땅 니 거, 여긴 내 거!` · `배 다 묶어 놓은 거 실화냐?` · `자, 이제 셋이서 끝장 보자!` (판도·세력 구성은 그대로) | `data/historical_scenarios.json` |
| 연도 | 정사 연도 뱃지 → `1막~4막`, 날짜는 **`N년차 M월`**, 연표 팝업은 `시공초월 소식` + 코믹 한 줄, 버튼 `가보자고!`·`천하통일 가즈아!` | `data.js` `dateLabel`, `app.js` `SC_ACT`·`showTimelineCard` |
| 나이 | 장수 카드·상세·명부·주점의 `OO세` 표기 전부 삭제 (내부 계산은 유지) | `app.js` `showHeroInfo`·`renderCityGens`·`openRoster` |
| 개그 | `[꼬마영웅 개그 한마디]` 말풍선 — 이름 전용 160명 + 병종 19종·등급 폴백 | `data/hero_gags.json`, `data.js` `gagOf`, `app.js` `showHeroInfo` |
| 전장 | 3중 성벽에서 `인연` 피드가 `성문 1/3` 알약과 겹치지 않게 아래로 내리고 폭 축소(실측 겹침 0) | `css/game.css` `.battle-feed` |
| 밸런스 | 24개월 무입력 실측: 세력 멸망 0 · 중립 51→18곳 · 기근 0 · 바닷길 수전/산전 진입·딜표 정산 정상. 재야 수비병이 300명까지 깎이던 문제 → 월 10% 회복 + 실패 공격 피해 하한(기지 40%) | `app.js` `advanceMonth`·`resolveAiRaid` |
| 징병·훈련 | `[군사]`에서 **장수를 직접 골라** 실행 — 대기 우선, 통솔·매력(징병)/통솔·무력(훈련) 효율, EXP·공훈치 획득 | `app.js` `openRecruit`·`openTrain` |
| 탐색 | 보상 40~45% 하향(금 70~220·군량 90~220·의용병 소폭) + **능력치 기반 실패**(지력·매력 평균 90 → 5%, 70 → 18%, 45 → 40%) | `app.js` `explore` |
| 대상인 | 시장 큰 성 우선으로 가끔 방문해 **2개월 체류** — 군량 특가 +18%, 희귀 보물 1~2점 판매, 성 상단 칩·월정산·상인 창에 표시 | `app.js` `advanceMonth`·`openRiceTrader`·`openCity` |
| 시설 | 모든 건물 **주담당 + 부장 2명** — 부장 효과 +45%, 월 시설 EXP·공훈치, `[자동 배속]`은 주담당만 | `app.js` `slotMul`·`runSlots`·`openSlot`·`autoAssignDuty` |

## 📝 다음 패치 제보 메모 (`?v=25` 이후) — **아래 항목은 v5.12에서 모두 반영 완료**

- **공성전 전란 피해 & 요격 유도**: 성 안까지 적이 밀고 들어와 공성전이 벌어지면 수성 승리여도 성벽 방어(`def`) 하락 + 시장·농원·연병장·병영 등 내성 건물 전체(경험치/레벨) + 농업·상업·민심에 전란 피해가 남아 성 밖 `[요격]` 유도.
- **`[다음 달]` 대기 장수 카운트(`pendingCount`) 수정**: 전장 행군 중(`marchId`)·지원군 파견(`rfgTo`)·연병장 수련 중인 장수를 '대기 중인 장수'에서 제외.
- **원정 부대 `[긴급 회군]`**: 본성·아군 성이 적 침공을 받을 때 밖으로 행군/원정 중인 아군 주력 부대를 즉시 회군시켜 수성전/요격전에 합류.
- **공성전·수성전 맵 완전 통일 & `assets/battle/` 격자 일치 (2단계 전장 개편)**: 같은 성이면 공격/방어 동일한 1·2·3중 성벽/성문/망루/본성 맵 사용(진영만 공·수 교대) + `assets/battle/` 에셋 격자 일치.
- **성 전부 상실 시 원정 부대(`marches`) 모순 수정**: 마지막 성 상실 시 원정 중인 주력 부대가 있으면 유랑군 배수진 1회 점령 도전 후 실패 시 패망으로 정리.
- **전투 종료 장수별 딜표·결산 리포트**: 승리/패배 후 아군 장수별 가한 피해(딜)·받은 피해(탱)·회복량(힐)·처치·MVP 👑 요약 표시.
- **포로 처분 `[등용 / 석방 / 포로 억류]` 개편**: 참수/처형 제거 → `포로 억류` 추가(첫 3개월 탈출 불가, 4개월째부터 기본 10% 탈출하되 성의 `순찰소` 레벨·치안 관리 %로 억제, 매달 충성 하락·등용 시도 가능, 상대 세력 등급별 금·쌀·보물 몸값/포로 교환 외교).
- **장수 등급(`rebalanceTiers`) & 마이너스 나이 버그 수정**: 최고 스탯·상위 2스탯(정치/매력 포함) 기준 등급 재산정(여포·서희 등 S/A 보호) + `구수왕 -27세` 등 마이너스 나이 최소 18세 보정.
- **관직 세분화 (문관·무관 20+단계)**: 무관(도위·교위·비장·편장·중랑장·거기·표기·대장군 등 병력 +500씩 + 공방)과 문관(주부·현령·별가·태수·상서령·사도·승상 등 내정·책략 보너스 + 병력)으로 세분화.
- **성마다 금·쌀(`cs.gold`, `cs.food`) 독립 창고 분리**: 세력 공용 금고를 없애고 각 성이 고유 금·군량을 보유(수입·유지비·건설·징병·출진·수송·약탈 모두 성 단위로 동작 + 태수 자동 보급 지원).
- **표지 첫 터치 즉시 `title` BGM 재생 & 중립 성 수비대 / `[인사·탐색]` 전출 바로가기**: ① 표지 아무 데나 터치 시 즉시 `title` BGM 해제(우측 상단 `🔊` 안내), ② 중립 공백지 최소 토호 수비병(1,500~2,500) 배치, ③ `[인사·탐색]` 메뉴에도 `[장수 전출]` 바로가기 추가.
- **세이브 파일 5슬롯 (+ 자동 저장 별도)**: 수동 세이브 슬롯 5개에 군주 초상·세력명·연월·거점 수·저장 시각을 표시해 여러 세력을 동시에 키우거나 분기 저장/불러오기 가능.
- **`[장수]` 탭 카드 내부 터치 스크롤 완전 수정**: `touch-action`이 자식 요소로 상속되지 않아 카드 안의 초상화·텍스트를 잡으면 스크롤이 막히던 문제 해결(`.city-mid *, .gen-card, .gen-card * { touch-action: pan-y; }` + `.gen-card`를 `<div role="button">`으로 변경).
- **`징병`·`훈련`·`수송`도 장수 직접 선택으로 통일**: `[군사]`의 `징병`·`훈련`·`수송(호송 장수 1명)`도 `대기` 장수 우선 선택창을 띄워 담당 장수 능력치에 따른 효율 보너스 및 경험치·공훈치 획득.
- **명령/파견 장수 선택 시 `대기` 장수 최우선 정렬**: 탐색·등용·정찰·외교·계략·연구·출진 등 모든 명령 선택창에서 **아무것도 안 하는 `대기` 장수를 맨 위**에 먼저 추천하고(능력치 순), 건물 `담당` 장수는 그 아래로 내려 실수로 담당 해제를 막음.
- **지도 거점 지붕 모든 세력색 입히기 + 상단 `1월 | 봄` 표기 버그 수정 + 계절 월 조정**: ① 지도 성 마커의 검은 지붕에 내 세력뿐 아니라 **모든 세력 성에 각 소유 세력 색(위 파랑·촉 초록·오 빨강·원소 노랑 등, 중립은 회색)**을 입혀 한눈에 판도 식별, ② 상단 계절 표기 동기화 수정, ③ 계절 구분을 **봄 4~5월 · 여름 6~9월 · 가을 10~11월 · 겨울 12~3월**로 조정.

## ✅ v5.10 사계절·공훈치·주점·터치·AI 동반성장 (2026-11-20 · `?v=24`)

### 1. 사계절 그림 + 계절 파티클 (`assets/`, `js/app.js`, `js/map.js`)
- **계절은 달로 정한다** — `SK.seasonKeyOf(month)` 하나로 `s.month`(0=1월)를 **봄 3~5 · 여름 6~8 · 가을 9~11 · 겨울 12~2** 로 나눈다(`app.js`). 예전 `SEASONS` 배열이 한 달씩 어긋나 있던 것을 바로잡았다.
- **지도** — `images --edit`으로 `assets/map_bg_spring.webp`(벚꽃)·`map_bg_autumn.webp`(단풍)·`map_bg_winter.webp`(설경)을 만들어(WebP q80, 380~490KB) `map.js`의 `BG_SEASON`이 달에 맞춰 갈아입는다(여름은 기존 `map_bg.webp`). 계절 그림을 못 받으면 기본 지도로, 그것도 안 되면 옛 절차 지형으로 물러난다.
- **성 그림** — `assets/scenes/{spring,autumn,winter}/city_lv{1,2,3,5}.webp` 12장(레벨 4는 3을 쓴다). `sceneImageFor`가 `계절 → 기본 레벨 → 지역 기본` 순으로 시도해 하나씩 떨어진다.
- **파티클** — `js/app.js` `SK.seasonFX`(캔버스마다 rAF 1개) — 봄 벚꽃잎 24 · 여름 반딧불 16 · 가을 단풍잎 20 · 겨울 눈송이 34. 지도(`.map-season`, z0)와 성 그림(`#city-season`, z1)에 붙고, 달이 바뀌면 스스로 다시 뿌린다. `prefers-reduced-motion`이면 1/3로 줄인다.

### 2. UI·터치·편의성
- **터치 스크롤** — `.city-mid`·`.city-panes`·`.dev-card`·`.slot-card`·`.gen-card` 등에 `touch-action: pan-y`.
- **지도 거점 드래그** — 마커의 `pointerdown` 차단을 제거하고 `bindGestures`가 **8px 미만=탭(거점 열기) / 8px 이상=지도 이동**으로 판정한다(`lastTapHandled`로 click 중복 차단).
- **`[＋ 자동 배속]`·`[매달 최선]` → `[시설]` 탭** — `renderCitySlots`의 `.slot-tools`로 옮기고, `[장수]` 탭 `renderApBar`는 상태 요약 + `[군사 조언]`만 남겼다.
- **`[군사 조언]` 이름 배지 대비** — `.ap-delegate span`을 `#5a3410` 바탕 + `#fff8e8` 글씨로.
- **건물 창 담당 장수 카드** — `openSlot`이 `.sd-owner`(초상·이름·Lv·관직·5능력치·EXP 바)를 띄우고 누르면 `showHeroInfo`(`SK.openGeneralDetail`)로.
- **장수 상세창 보물 `+N`** — `showHeroInfo`가 `SK.equipBonus`를 더한 **총합 + `(+N)`**과 무기/방어구/명마/병법서 목록, 보물 보정 줄, 공훈치 줄을 보여 준다. `equipLines`는 슬롯 이름까지 표시하도록 고쳤다. 보정치는 `SK.effStat`을 거쳐 **내정 효율(slotMul)·민심/등용/탐색 판정(polMul·conMul·talentMul·recruitChance·explore)·건물 적합도(dutyScore)** 에도 반영된다.

### 3. 내정·주점·공훈·관직
- **농원·시장 배속 → 농업·상업 상승** — `runSlots`의 `statGrowOf`가 매달 **+1~3**(건물 Lv·담당 정치 비례)을 `cs.agri`/`cs.comm`에 실제로 더하고 월정산 `농업·상업 성장`에 보고.
- **주점 배속** — `runTavernDuty`가 달마다 ① 재야 인재가 있으면 **반값(50%) 등용 자동 시도** ② 없으면 **주점 Lv×10% 보너스 탐색**(`explore(city, actor, {boost})`). 월정산 `주점 배속` 줄에 성공·거절·탐색 결과를 적는다.
- **공훈치 `h.merit`** — `SK.gainMerit`·`SK.gainExp(h, exp, merit)`(안 적으면 경험치의 1/12). 건물 담당(월 2+Lv), 탐색·등용·계략·전투 격파/참전/승리에서 쌓인다.
- **관직 연동** — `SK.OFFICES`에 `merit`(교위 80 / 중랑장 220 / 진동 500 / 진서 1,000 / 대장군 1,800)을 넣고 `openAppointPick`이 **명성 + 공훈** 둘 다 확인. 장수 카드·상세창·서임 창에 현재 공훈치 표시.

### 4. 아군·적군 동반 성장
- **레벨 성장** — `battle.js` `LV_GROW = 0.018` — 아군·적군 모두 1레벨마다 공·방 +1.8%, 승급 구간 +6%는 그대로. **적 성 장수는 Lv.1에서 시작**해(`cs.genLv`, 어려움 +1) 달마다 자란다.
- **AI 내정·등용** — `runAiDomestic`이 매달 병력·성벽에 더해 **농업·상업·치안**을 올리고, 재야 인재를 확률로 등용하며, 소속 장수의 경험치·공훈치·레벨을 올린다.
- **적 지원군** — `aiSupportCandidates`(인접 같은 세력 성, 병력 4,000+, 장수 보유) → `rollAiSupport`(70%, 최대 2성, 원 성 병력 45% 차감). 출진 창과 행군 도착 창에 `⚠ 인접 … 원군` 경고, 전투 시작 시 적 부대로 합류(`opts.aiSupport`).

### 5. 전투 자동 배속 (추가 지시)
- `battle.js`에 `autoSpeed`(기본 1)와 `paceMs`/`wait` — **×1이면 자동전투의 대기 간격·이동/타격 연출·적군 페이즈가 모두 2배 느려지고, ×2면 예전 속도 그대로**다(수동 조작에는 영향 없음). 전장 상단 `[×1 배속]` 버튼으로 토글하며 전투마다 ×1로 시작한다. 실측: 적군 페이즈 1.67s → 3.42s(정확히 2.0배), 1 대 1 한 턴 3.59s → 5.84s.

### 6. 검증
- `tools/v510_smoke.py` · `v510_logic.py`(드래그/탭, 사계절 4종, 시설 탭 버튼, 담당 장수 카드, 보물 +N, 농업·상업, 주점, 공훈 관직, AI 성장, 지원군, 배속) · `v510_month.py`(월정산 보고) · `v510_ui_gens.py`(장수 탭 배지) — 콘솔·페이지 오류 0, 스크린샷 `preview/v510/`, 라이브 `preview/v510_live/`.

## ✅ v5.9 성 화면 시안 A 리뉴얼 · 부상병 · 지원군 파견 · BGM 16비트 FM (2026-11-20 · `?v=23`)

### 1. 성 화면 `시안 A` UI 전면 리뉴얼 (`index.html`·`js/app.js`·`css/game.css`)
- **성 일러스트 정리** — 담당 장수 원형 얼굴 스티커·건물 아이콘·이중 `Lv.N` 배지를 제거하고, 건물 위에 **1줄 이름표**(`.hs-pin > .hs-name`)만 남겼다. 우측 하단 `[지도]`(`.btn-city-map`), 우측 상단 날씨·민심 배지 유지. 빈 공터는 점선 `＋공터`로 흐리게.
- **3단 탭 `[내정]·[시설]·[장수]`**(`#city-tabs`, `.city-panes`, `setCityTab`·`renderCityTabs`) — 그림 아래에 붙고 `position: sticky`로 스크롤해도 유지. 탭 배지에 `3/6`(시설)·`9`(장수) 표시.
- `[내정]` — `.dev-grid` 2열 막대 카드 6장(인구·농업·민심·상업·성벽·치안, `?` 아이콘은 라벨 옆 고정) + `.ci-grid` 성 요약 8칸(최대 병력·주둔병·부상병·훈련도·월 군량·대수확·태수·군사).
- `[시설]` — `.slot-head`(칸 수·공터·`[모두 증축]`) + `.slot-grid` 2열 카드(아이콘·이름·Lv·경험 바·담당 장수, 공터 카드).
- `[장수]` — `renderApBar`(담당/대기/완료 · 매달 최선 · 군사 · 자동 배속) + `.gen-list` 카드(이름·나이·**관직 배지**·병종·Lv·통무지정매·충성·대기/담당/수련/완료).
- 390×680·390×800 실측: `city-mid`만 스크롤, 하단 6버튼 `bottom 672 / 792`로 잘림 0.

### 2. 부상병 `cs.wounded` (`js/app.js`·`js/battle.js`)
- `SK.WOUND`·`SK.woundedRatio`·`SK.woundedCap`·`SK.addWounded` — 아군 손실의 **35% + 병영 Lv당 3%p(최대 50%)** 가 부상병으로 남는다. 성 병력 상한의 50%까지.
- 적용 지점: 공격전 승리(함락 성에 잔류)·공격전 패배(본성 귀환)·수성전 승리(지킨 성). 지 원군 손실은 원 소속 성으로.
- 달 바뀜(`advanceMonth`)에 **35%(최소 200명)** 자동 회복(병력 상한·주둔 자리까지), 월정산에 `부상병 회복 병 +N` 줄.
- `SK.tendWounded`·`SK.openHealWounded` — 성 요약 `[치료]`에서 금 0.45/명으로 즉시 치료.

### 3. 인접 아군 성 `[지원군 파견]` (`js/app.js`·`js/battle.js`)
- `SK.reinforceNeighbors` — `SK.neighbors`(육로)+`SK.seaNeighbors`(해로)로 이어진 내 성, 병력 300 이상 또는 장수 보유.
- `SK.openReinforce`(성 선택) → `SK.openReinforcePick`(장수 최대 3명 + 병력 슬라이더) → `SK.dispatchReinforce`(출발 성에서 병력 차감, 장수는 `h.rfgTo`로 명부에서 빠짐, `s.reinforce` 기록).
- 침공 모달(`openPendingInvasion`)에 `[지원군 파견]`/`[지원군 다시]` 버튼과 "원군 대기 병력 N" 표시. `startDefense`가 원군을 수비 부대에 합류(`spec.rfg`).
- 전투 종료 시 `settleReinforce` — 살아남은 원군 병력은 원 성으로 귀환(+EXPG 40), 손실 일부는 원 성 부상병. 성을 내줘도 원군은 귀환. 저장을 다시 열면 `SK.load`가 원군을 자동 귀환시킨다.

### 4. BGM 16비트 FM 편곡 (`js/bgm.js` 전면 교체)
- **4레이어** — ① FM 2-op 리드(모듈레이터 엔벨로프 + 5.3Hz 비브라토 + 살짝 미끄러지는 어택) ② 비파·고쟁 아르페지오(화음 분산, 화면마다 8분/16분) ③ 스트링 패드(디튠 톱니 3성부, 느린 어택) ④ 타고북·스네어·심벌·림·톰.
- **잔향** — `makeFxBus`: 4탭 딜레이(83/149/233/347ms) + 피드백 + 댐핑 lowpass, 리드·아르페지오·패드만 송신.
- **테마 6종** — `title`(72bpm Dm 장엄) · `domestic`(84 G장조 5음계 평온) · `map`(96 Am 행진곡) · `battle_field`(138 Em 질주) · `battle_siege`(148 Am 단조 긴장·저음 드론) · `victory`(120 1회).
- **크로스페이드** — `startTheme`이 새 채널 0→1, 이전 채널 1→0(1.15초). 표지 진입 시 `bgm('title')`, 이후 화면 전환은 기존 `bgm()`이 호출.
- 오프라인 렌더 루프 버퍼(꼬리 앞머리 합성) + 첫 곡 뒤 나머지 테마 `prewarm` 렌더. 레벨 정규화(peak 0.82)와 컴프레서로 찢어짐 방지. 음소거·토글·가시성 처리 그대로.

## ✅ v5.8 외교·포로·관직·돌발이벤트·입문가이드·30인 아트 (2026-11-20 · `?v=22`)

이번에는 **싸움 말고도 성을 얻는 길**(이간계·항복 권고·동맹)과 **이긴 뒤의 처리**(포로),
**장수를 키우는 제도**(관직)와 **달마다 찾아오는 선택지**, 그리고 **처음 하는 사람을 위한 안내 3종**을 붙였습니다.
새로 그린 **A급 18인·한국 12인의 초상/SD 30명**도 인게임 카드·전장에 연결했습니다.

### 1. 신규 아트 30인 연결 (`data/v58_art_manifest.json`)
- **`assets/portraits/a_rank/`·`assets/units/a_rank/` 18명** — 동천왕·지증왕·거칠부·사마소·두예·나헌·근초고태자·미천왕·검모잠·도황·진태·왕기·유리명왕·박서·조진·전예·곽회·진등. 초상화와 전장 SD를 모두 연결.
- **`assets/portraits/korea/`·`assets/units/korea/` 12명** — 김유신·을지문덕·연개소문·계백·광개토대왕·근초고왕·강감찬·장보고·문무왕·동명성왕·양만춘·온달. **전장 SD는 12명 전부** 새 그림으로, 초상화는 상위 100인 전용 그림이 없던 **계백·양만춘·온달**에 연결(나머지는 기존 전용 초상 유지).
- **`assets/battle/` 18종**(성벽·성문·망루·공성탑·충차·투석기·화공·진영·부교·군량·산·숲·본채 등) 저장소 포함.
- `SK.addTopArt()` — `data/top100_art_manifest.json` 위에 v5.8 목록을 얹는다. `SK.genPortrait`·`SK.genUnit`·`SK.ptSrc`·`SK.unitSrc`가 그대로 새 경로를 씁니다.

### 2. 외교·계략 강화 (`외교·계략`)
- **이간계 — 적 장수 지목**: 성 → 장수 순서로 지목합니다. 금 120 + 보낸 장수의 지력 대결로 **그 장수의 충성이 26~42 떨어집니다**(`s.genLoyal`, 등급별 기본 충성 S 92 / A 82 / B 72 / C 62). **50 이하**가 되면 그 자리에서 **회유** 버튼이 열리고, 매력 대결에 이기면 성의 `genIds`에서 빠져 내 장수(충성 55)가 됩니다. 실패하면 충성이 +12 올라 다음이 어려워집니다.
- **항복 권고 — 싸움 없이 흡수**: 이웃 적성 중 **세력 보유 2성 이하이거나 우리 병력 2배 우위**일 때만 사자를 보냅니다. 금 300 + 매력·병력 배율 판정. 성사되면 성·병력(70%)을 그대로 받고 성안 장수 45%가 항복, 세력이 성을 모두 잃으면 지도에서 사라집니다. 명성 +8.
- **동맹·휴전**: 휴전 6개월(금 200) / 동맹 12개월(금 600). `s.truce`+`s.pacts`에 기록되고 **AI는 그 기간 접경 성을 치지 않습니다**(`planPlayerInvasion`). 대신 내가 먼저 치면 계약이 깨지고 **명성 −8**.

### 3. 전투 후 포로 처분 (`js/battle.js`)
- 공격전·수성전 승리 시 적 명장 중 **최대 2명**을 포로로 잡습니다(장수마다 55%, 없으면 35%로 1명). 세력 군주는 잡지 않습니다.
- 결과 창에 `포로 N명` 초상이 뜨고, `[포로를 처리한다]` → 한 명씩 **등용(매력 대결, 성공 시 충성 55) · 석방(금 180~500 + 명성 3) · 처형(명성 −6, 그 장수는 주점·탐색·등장 명부에서 영구 제외)** 을 고릅니다. 이긴 뒤에도 선택이 남아 있는 구조라 `B.prisoners`로 넘깁니다.

### 4. 관직 서임 (관아 → `[관직]`)
- **교위(명성 300) → 중랑장(900) → 진동장군(2,000) → 진서장군(3,500) → 대장군(6,000)**.
- 효과: **출진 병력 상한 5,000 → 6,000~10,000**, 임명 시 충성 +3~6, 봉급 +25~140(달마다 금 지출). `SK.OFFICES`·`SK.troopCapOf`·`heroSalary`. 군주는 10,000 → 최대 20,000까지 열립니다.

### 5. 달 포대 돌발 이벤트 (선택지형)
- 3개월째부터 **45% 확률**로 월정산 뒤에 열립니다: **상단 방문**(희귀/영웅 보물을 금 600/900에 구매) · **홍수·역병 구제**(금 400+군량 300 → 민심 +7·명성 +4 vs 아끼면 민심 −7·인구 −3%) · **재야 명장 소문**(금 450~1,200 예물, 55% 합류).

### 6. 입문 가이드 3종
- **책사 첫걸음 배너** — 1턴 `[시설 관리] 배속` → 2턴 `공터 건설·증축` → 3턴 `정찰·출진` 안내를 성 화면 맨 위에 띄우고 `×`로 닫으면 다시 뜨지 않습니다.
- **`?` 도움말** — 민심·치안·훈련도·10월 대수확·세율 옆 작은 `?` 버튼 → 두 줄짜리 쉬운 설명(`HELP_TIPS`).
- **⭐ 입문 추천 + 난이도** — 세력 화면에 거점이 가장 많은 세력 하나에 `⭐ 입문 추천` 배지, 위에 **쉬움(시작 금 +35%·침공 8개월 유예) / 보통(4개월) / 어려움(금 −20%·2개월)** 선택. `s.difficulty`로 저장.

### 7. 세력명·탐색
- **지역명 제거** — `익주 유장군`→`유장군`, `형주 유종군`→`유종군`, `한중 장로군`→`장로군`, `교주 사섭군`→`사섭군` (200·208·220 시나리오, `data/historical_scenarios.json`).
- **탐색 파견 장수 선택** — `인사·탐색 → 탐색`을 누르면 **누구를 보낼지 직접 고르는 창**이 열립니다(매력+지력 순 추천 표시). 건물 담당·연병장 수련 중인 장수도 `시장 담당 · 파견 시 자동 해제`로 뽑아 쓸 수 있습니다.

### 8. 검증
- `tools/v58_local.py`·`v58_local2.py`·`v58_local3.py`·`v58_local4.py` — 난이도/추천 배지, 30인 아트 경로·HTTP 200·전장 SD, 가이드 1~3턴 문구와 4턴 자동 숨김, `?` 5곳, 탐색 장수 선택, 관직(일반 5,000→10,000), 이간계→회유 성공, 항복 성사, 동맹 중 AI 침공 없음, 포로 등용/석방/처형(처형 장수 주점 제외), 선택지 3종 금·군량·민심 변화, 수성전 포로, 콘솔·pageerror 0.

## ✅ v5.7 내정 편의 · 태수 위임 · 수송 · 충성 · 시세 · 세계제패 AI (2026-11-20 · `?v=21`)

이번에는 **플레이어가 손을 덜 움직이게** 하는 편의(성 전환·모두 증축·연병장 수련·수송/전출)와,
**AI 세력이 실제로 천하를 넓히는 세계제패형 AI**, 그 사이에 **경제(시세·세율)·충성**을 채웠습니다.

### 1. 내정 편의
- **성 화면 `◀ / ▶` 원터치 전환** — 성 이름 좌우 화살표로 내 보유 거점을 넘기고, 성 이름을 누르면 **보유 거점 시트**가 열립니다(병력/상한·민심·장수·시설 수). 순서는 본성 → 나머지(지도 위→아래·왼→오른), `2 / 5` 표시. 거점이 하나면 화살표가 숨습니다. `SK.stepCity`·`SK.openCityPicker`·`SK.renderCityNav`.
- **태수 위임 방침 5종** — 관아에서 `균형 · 상업 중시 · 농업 중시 · 전시 체제 · 수송 중시` 중 하나를 고르면 `chooseAutoAction`의 우선순위가 통째로 바뀝니다(예: 전시 체제 → 징병·훈련·성벽 먼저). `수송 중시`는 **보낼 성을 지정**(`cs.supplyTo`, 기본 본성)하면 달마다 병력을 자동 수송합니다.
- **위임 성 태수 자동 증축** — `runAutoDomestic`이 달마다 **경험이 찬 시설 하나**를 금이 넉넉할 때(잔액 400 이상) 스스로 올리고 월정산에 `시장 Lv.2 증축 (금 −550)`으로 보고합니다.
- **본성 `[모두 증축]`** — 시설 머리에 금테 버튼으로 **가능한 곳 수 · 총 금액**을 보여 주고, 1탭에 일괄 증축(금이 모자라면 앞에서부터 가능한 만큼).
- **`내해 세` 빈칸 수정** — `KOREAN_EXTRA` 인물에 생년을 넣고(`EXTRA_GENERALS.birth` → `birthYear`), 그래도 모르는 인물은 **`세`를 아예 숨깁니다**. 신라 190년 시작에서 벌휴이사금 37세·내해 27세·내해이사금 27세·석우로 26세로 표시.

### 2. 장수 · 경제 · 출진
- **연병장 다수 수련** — 연병장 창의 `[수련 명단]`에서 대기 장수를 **6명까지** 넣습니다. 달이 바뀌면 명단의 장수가 **행동을 쓰고 개인 경험치**(Lv에 따라 61~63)를 받으며, 그달 다른 명령은 못 합니다(`cs.trainCrew`, `runTrainCrew`, 카드에는 `연병장 수련`).
- **성 간 병력 수송 & 장수 전출** — 군사 → 수송 창에서 **병력·금·군량과 장수를 함께** 보냅니다. 보내는 성/받는 성의 **보유·상한·남는 자리**를 보여 주고, 전출한 장수는 그 성의 배속·태수·군사 자리에서 자동으로 빠집니다.
- **충성도 실전 연동 + 포상** — 관아 `[포상]`에서 **금 100 → 충성 +8**(70 이상 +4, 90 이상 +2) 또는 **보물 수여 → +15**(그 자리 장비는 보관함으로). 충성 40 미만은 `충성 낮음 — 이간·회유에 넘어가기 쉽습니다`로 경고하고, 전장에서 **공격·방어 ×(0.86 + 충성×0.0014)** 로 실제로 약해집니다(100 → 1.00, 40 → 0.92).
- **군량 상인 시세** — 달마다 시세가 바뀝니다(`ricePrice`: 월별 85~160 + ±6, 금 100당 쌀 80~160). 관아·시설 관리의 `[군량 상인]`에서 **사기/팔기 × 100·500·1000 단위**. 10월 수확 뒤(11~12월)가 가장 싸고 봄에 비쌉니다.
- **세율 3단계** — `낮음`(세수×0.75·민심+2) / `보통` / `높음`(세수×1.35·민심−3), 관아에서 바꾸는 **전 거점 공통** 정책. 상단 수지 예상과 월정산이 같은 값을 씁니다.
- **출진 모달 개선** — 장수 카드에 **소속 성 · 현재 상태**(대기/시장 담당/연병장 수련) **· 충성 40 미만 경고** 배지, 5글자 이름(`벌휴이사금`)은 `nowrap`으로 한 줄, **행군 1일 구간에는 요격 문구를 숨김**(2일 이상만 표시).

### 3. 세계제패형 AI
- **AI 세력 능동 확장** — 첫 4개월은 플레이어를 치지 않고(적응 보호), 그 뒤 달마다 **병력 1.45배 우위**인 이웃 중립·약소 성을 실제로 공격해 점령합니다(승률 `0.32 + (배율−1.45)×0.5`, 한 달 최대 2건). 12개월 시뮬에서 **중립 51→31**, 동탁 5→7 · 유표 4→7 · 원소 3→5로 판이 움직였습니다.
- **플레이어 침공은 반드시 경고 뒤에** — 접경 성 병력이 **1.55배**를 넘으면 그달은 `첩보 — 원소군이 남피에 병력을 모읍니다`로 끝나고, **다음 달**에 `pendingInvasion`이 되어 수성전이 열립니다. 그래서 한 턴에 억울하게 끝나지 않습니다.
- **수성전** — `SK.BATTLE_TYPES.defense`(지도는 공성전을 뒤집어 성 안이 아군, 성 앞이 적). 주둔 장수 최대 6부대 + 수비병 부대로 싸우고, 이기면 성을 지키며 민심 +6·명성 +10, 지면 성을 잃고 **남은 병력·장수가 가까운 내 성으로 물러납니다**(`SK.loseCity`). `[철수]`를 고르면 싸우지 않고 병력 85%와 장수를 빼고 성을 내줍니다.
- **영토 장부 동기화** — 점령·상실 때마다 `syncFactionCities`로 세력별 `cities`를 다시 맞춥니다.

### 4. v5.7.1 배속 장수 파견 (제보 반영)
- **배속은 행동이 아니다** — 건물 배속(`openSlot`·`openDutyPick`·`autoAssignDuty`)에서 `actedThisMonth`를 더 이상 찍지 않고, **달이 바뀔 때 `applyDuty`가 그 자리에 남아 있던 담당만** 그달 행동 완료로 집계합니다. `[자동 배속]`을 눌러도 같은 달에 등용·정찰·위무·전출로 장수를 뽑아 쓸 수 있습니다.
- **파견 창에 담당 장수 노출** — 주점 사신·정찰·백성 위로·수송/전출 목록에 담당 장수가 **`시장 담당 · 파견 시 자동 해제`** 꼬리표로 나오고, 보내면 **그 자리에서 배속이 풀리고 행동을 씁니다**(`dispatchPool`·`dutyLabelOf`·`releaseDuty`·`consumeDispatch`). 내정 명령(`pickActor`)도 같습니다.
- 검증: `tools/v57_smoke.py`(로드·성·관아), `v57_flow.py`(전환·모두증축·수련·상인·포상·세율·방침·수송·출진배지), `v57_ai.py`(AI 12개월·경고·수성전 진입·철수 → 성 상실), `v57_defwin.py`(수성전 승리·태수 자동 증축·자동 수송), `v57_supply.py`, `v57_crew.py`(수련 보고·신라 나이), `v57_play.py`(12개월 실제 플레이), `v57_duty*.py`(배속 파견). 스크린샷 `preview/v57/`, 콘솔·페이지 오류 **0**.

## 📝 다음 패치 제보 메모 (`?v=22` 이후)

- **AI 세력의 방어·후퇴 판단**: 지금은 공격만 판단한다. 병력이 빠진 성을 스스로 보강하고, 화친·동맹이 깨지면 배신하는 정치 AI.
- **포로를 잡힌 내 장수 되찾기**: 지금은 내 장수가 지면 체력만 잃고 돌아온다. 적이 내 장수를 포로로 잡고 몸값을 요구하는 거래.
- **관직·작위가 성 화면 장수 카드에도 보이게**: 지금은 관아 `[관직]` 창과 명부 상한으로만 확인된다.
- **전장 `assets/battle/` 프랍 활용**: 성벽·망루·공성탑·투석기 등을 지금은 캔버스 도형으로 그린다. 새로 그린 18종 그림을 전장 레이어에 얹기.

## ✅ v5.5 내정 모션·장수 파생·80거점 지도 (2026-11-20 · `?v=19`)

앞의 1번(내정 완성) 숙제 중 이번에 지정된 항목을 모두 반영했습니다.

- **인구 성장 & 내정 연동** — `popMonthly()`가 농업·상업·민심·치안·시설 Lv 합·기술을 함께 본다(월 −1.2~+2.2%). 성 화면 인구 옆 `(+N/월)`, 월정산 `인구 성장 N곳 · 감소 M곳 ±N`. 유비 평원(농업 24·상업 17·민심 66·치안 66) → **+833/월**, 민심·치안·시설을 올리면 **+1,000/월** 이상.
- **성 안 살아 움직이는 백성·병사** — `#city-life` 경량 캔버스. 농부(삿갓)·상인·훈련병(창)·순찰병·아이까지 2등신이 시장·농원·병영·관아 주변을 오가고 멈춰 서고 일한다. 인구·민심·시설 수에 따라 최대 28명, 이미지·GIF 없이 순수 2D 드로잉(모바일 부담 없음).
- **월마다 최선 자동 배속** — `[＋ 자동 배속]`이 빈 곳만 채우지 않고 **건물 전체를 능력치에 맞춰 최선 재배치**(`bestDutyPlan`). `[매달 최선 ON/OFF]` 토글(기본 OFF)을 켜면 달이 바뀔 때 성마다 다시 잡는다.
- **장수 파견 3종** — ① **정찰**: 금 45 + 대기 장수 1명의 이번 달 행동, 지력·매력으로 **3~5개월**. ② **인재 등용**: 주점 위 **사신 줄**에서 대기 장수를 골라 보내고, 그 장수의 **매력**으로 성공률·값이 바뀐다. ③ **백성 위로**: 관아에서 대기 장수를 파견(금 100 + 행동), **매력 60% + 정치 40%** 로 민심 **+2~16**.
- **정찰된 적성 카드** — 상대 장수 **둥근 네모 금테 초상** + **병종/직업 배지**(기병·궁기 · 창·검·등갑 · 궁·연노 · 책사·풍수사·도사 · 군주 색 구분).
- **내정 화면 다듬기** — 헤더에 **`YYYY년 M월`**, 관아·성·모달 내정 수치 전면 **`Math.round` 정수**(월 바뀜에 한 번 더 정규화), 증축 안내 `담당 장수를 배속해 N개월 더 운영하면 증축할 수 있습니다`, **360×740·390×800·390×844 모두 하단 6버튼 잘림 없음**.
- **소·중·대도시 3단계** — 대도시 12 / 중도시 20 / 소도시 37 / 관문 9 / 요새 2 = **80거점**. 중도시는 `econMul 1.22`·인구 15~24만·공터 7·아이콘 26px·시작 Lv.2, 새 아이콘 `assets/icons/mid.webp`.
- **만주·동북 거점 2곳** — `국내성` 북서 **부여**, `함흥` 북동 **옥저** 소도시. `국내성—부여—옥저—함흥` 도로, 전 시나리오 고구려 영지(190은 시작 상한 1로 수도만).
- **좌표·도로 재정비** — 운남(노수 관문 아래 강 건너 북쪽)·자동(검각 아래 남동 강변)·시상(건업–오 호수 남서)·장사(동쪽) 이동 후 `SK.ROAD_EDGES`/`ROAD_VIA` 재정리. **`SK.roadIssues()` `[]`** (80거점·육로 108·해로 9).
- 검증: `tools/v55_probe.py`, `v55_map.py`, `v55_city.py`, `v55_flow.py`, `v55_flow2.py`, `v55_flow3.py` · 스크린샷 `preview/v55/` · 콘솔·페이지 오류 0.

## ✅ v5.6 도안 A 지도 · 80거점 확정 좌표 · 성 화면 하단 보정 (2026-11-20 · `?v=20`)

지도 밑그림을 절차적 지형에서 **사용자가 최종 확정한 도안 A 그림**으로 바꾸고, 7차례 검수한 80거점 좌표·도로·수로를 그 위에 정확히 얹었습니다.

- **도안 A 배경** — `assets/map_bg.webp`(2000×1333 WebP, 592KB)를 `js/map.js` `renderTerrain()`이 `0..1 × 0..1` 맵 공간에 그대로 깐다. 그림이 깔리면 절차적 바다·육지·산·숲·강 레이어는 그리지 않고(모바일 CPU·메모리 절약), 그림을 못 받으면 예전 절차적 지형으로 자동 복귀한다.
- **80거점 확정 좌표** — `preview/v56_final_coords.json`의 `(u, v)`를 `js/mapgeo.js` `cities`와 `js/city_geo.js` `CITY_META`에 1:1 반영(서량·촉·남중·형남·해안·대만·한반도·만주 전원). 사용자 요청 미세 조정 3건도 반영: **영안 `(0.432, 0.629)`**(첨부 스크린샷 붉은 점 실측), **안시성 `v −0.012`**, **철원 요새 `u −0.018`**.
- **도로** — `['jianye','jianan']`·`['wuwei','anding']`·`['wuwei','tianshui']`·`['geumseong','anding']` 제거, `['hanzhong','shangyong']` 추가 → **육로 104개**. `MUST_ROADS` 안전망에서도 같은 길을 빼 두 번 살아나지 않게 했다.
- **수로** — **요동에 붙은 배길(`liaodong—pyongyang`, `beihai—liaodong`) 전부 제거** → **해로 7개**(탐라·대만·황해·남해). `SEA_ONLY_PAIRS`의 `liaodong—pyongyang`도 정리.
- **그림 기준 바다 판정** — `tools/v56_landmask.py`가 도안 A에서 육지 마스크를 뽑아 `js/mapmask.js`(400×267 1비트, `SK.landAt`)와 `assets/map_land.png`로 저장. `SK.roadIssues()`는 이 마스크로 육로의 바다 횡단을 보고(해안 성 18px 예외·같은 섬 육로 예외·무위 종점 예외), 영토 색칠은 `assets/map_land.png`로 오려 바다로 새지 않는다(옛 폴리곤은 그림 해안선과 어긋나 한국·대만 영토가 잘렸다).
- **영토·길 표현** — 세력 틴트 알파 0.30(그림 위에서 탁해지지 않게 종이색과 섞음) + **이웃 세력 경계 테두리**, 흐림 2px. 육로는 파치먼트 테 4.2 → 먹색 2.6 → 금빛 점선 1.5로 가늘게(그림 위에서 무겁지 않게), 해로는 옅은 청록 점선.
- **성 화면 하단 6버튼** — `#app { height: 100dvh }`(안드로이드 크롬 주소창·하단바 제외 높이), 가운데(`#city-mid` = 성 그림·내정 정보·장수 줄·행동 줄)만 스크롤, `.city-commands`는 `flex: 0 0 auto` 고정. **390×680 / 390×720 / 390×844 실측 모두 하단 버튼 아래 여백 8px 확보, 잘림 0**(`tools/v56_city.py`).
- **행군 1~2일** — 기준 거리는 **하비 ↔ 낭야(91px)**. 그 거리의 105% 이하는 **하루(1턴)**, 넘으면 **이틀(2턴, 도중 요격전)**. 문구도 `행군 N일`로 통일.
- 검증: `tools/v56_probe.py`(`SK.roadIssues()` `[]`, 육로+해로 BFS **80/80**, 요동 해로 0) · `v56_map.py`·`v56_city.py`·`v56_smoke.py` · 스크린샷 `preview/v56/` · 콘솔·페이지 오류 0.
- 위 '앞으로의 우선순위'에 있던 **성 화면 세로 높이**, **지도 좌표·도로 재정비**, **한중—상용 연결**, **요동 수로 정리**는 이번에 완료했습니다.

## 🔜 앞으로의 우선순위 (사용자 지정, 2026-11-20)

1. **내정 완성** — 성·건물·경제·인사가 "누르면 눈에 보이는 성장"이 될 때까지. (v5.4에서 경제 유지비·10월 대수확·월정산 결산·자동 배속까지 넣음)
   - 다음 내정 후보: **인구수 증가 가시화 및 내정 연동**(민심·치안·도시 발전도(농업/상업/시설 Lv)가 높을수록 매달 인구가 더 크게 증가 `+`, 성 화면 인구 옆 `(+N/월)` 표시 + 월정산 강조), **내정 화면 상단 `YYYY년 M월` 날짜 표시**, **월마다 최선 자동 배속**(새 장수 영입·달 바뀜 시 매번 최적 능력치 기준으로 재편성/자동 배속 유지 옵션), **내정 성 안 살아 움직이는 백성·병사 모션**(성 배경 위 경량 캔버스 오버레이로 시장 상인·농원 농부·연병장 훈련병·순찰소 순찰병이 실제로 오가고 일하며, 인구가 늘수록 거리 활기도 증가), **정찰 개선**(금만 쓰지 않고 대기 장수 1명의 이번 달 행동 턴 소모 + 정찰된 적 성 카드에 상대 장수 **병종/직업** 및 둥근 네모 초상 표시), **인재 등용 사신 매력 연동**(대기 장수 중 사신을 골라 파견하고 턴 소모, 사신의 `매력` 스탯에 따라 등용 성공률 차등), **관아 `백성 위무(민심)` 장수 파견제**(단순 금 버튼 대신 대기 장수를 골라 턴 소모, `매력+정치` 가중치에 따라 민심 상승량 차등), **고증 보정**: `남피` 대도시 ↔ `평원` 소도시 교체 → **고증·정수·문구·화면 여백 보정**: **모든 내정 수치(민심·성벽·치안·농업·상업·훈련도) 관아/성/모달 전면 정수(`Math.round`) 통일**, **시설 증축 안내 문구 삼국지 어투로 다듬기**(`담당 장수를 앉혀 N개월 더 굴려야` → `담당 장수를 배속해 N개월 더 운영하면 증축할 수 있습니다`), **성 화면 세로 높이(`100dvh`) 보정**(경제 안내 줄 추가 후 아래 6개 버튼이 안드로이드 하단 바에 잘리지 않게 여백/간격 축소 — **실제 크롬 주소창+하단바 제외 높이 `390×680` 기준으로 재검증**, 상단 성 일러스트 높이 축소 + 중간 영역 스크롤·하단 6버튼 `flex-shrink:0` 고정으로 절대 안 잘리게 처리), **소·중·대도시 3단계 개편(12·20·35)**, **지도 좌표·도로 재정비**(표시 위치대로 `운남` 강 건너 북쪽 이동, `자동` 남동쪽 강변 쪽 이동, `시상` 서쪽 남서 이동, **`장사` 동쪽 이동** 후 `SK.ROAD_EDGES`·`SK.ROAD_VIA` 재정렬 및 권역별 스샷으로 도로 교차·엉킴 전수 확인), **만주·동북 거점 2곳 추가(78→80거점)**: `국내성` 북서쪽 **`부여`** + `함흥` 북동쪽 **`옥저`** 소도시 2곳 확정 추가 및 도로 연결: 대도시 12곳(장안·낙양·허창·업·성도·양양·건업·한중·평양·한성·경주·타이베이) / 중도시 20곳(남피·계·진양·북평·복양·진류·완·하비·여남·수춘·강릉·장사·합비·회계·오·시상·요동·국내성·웅진·완산) / 소도시 35곳(평원 등 나머지. `중도시` 전용 공터·세수·아이콘 크기 반영)
2. **전장 · 액션 임팩트** — 조조전식 타격감(공격 모션·피해 숫자·화면 흔들림·책략 연출·합격기 컷인), **소·중·대도시 공성전 3단계 차별화**: **소도시 1중 성벽**(`1000013283` 스타일: 숲·들판 + 3문 + 막사) / **중도시 2중 성벽**(외성·내성) / **대도시 3중 성벽**(외성·중성·본성, 미니맵·넓은 전장 활용), **실시간 전투 경험치·전투 중 레벨업**(현재 공격 시 `expGain`만 쌓고 전투 종료 때 한꺼번에 정산해 전투 중 EXP 바가 멈춰 있는 문제 수정 → 타격·책략·처치 즉시 `u.exp` 상승·바 채움·전투 중 레벨업 연출).
3. **초상화 · 기록물** — **A급까지 SD+초상화**, 그 아래는 초상화만. 이어서 **전원 열전 + 도감**(장수 585명 개인사·일화·보물·기술 해금).

- **지도 비주얼 방향 확정(2026-11-20)**: **도안 A — 따뜻한 고지도 수채화**(`preview/map_style_a.png`, 먹선 산맥 능선 + 바다 물결 질감 + 성/글자 가독성 우선). **도시·도로·관문 개편 시 먼저 배치도/미리보기 스샷으로 사용자 컨펌을 받은 뒤 본 작업 착수**(고른 도시 간격, 엉킴 없는 도로, 산맥·요충지 길목을 지키는 관문 배치). (`v5.5` 잔여 수정: `건업—건안` 중복 직통선 제거해 `건업—시상—건안` 단일 선으로 정리, **`무위—안정` 직통선 제거**로 서량(`무위·금성·천수·안정`) 교차 해소, **`천수` 약간 왼쪽(서쪽) 이동**, **`영릉·무릉` 약간 왼쪽(서쪽) 이동**, **해안가 성(`북해·낭야·해릉 요새·오·회계·건안·남해·부산·광주·개성·안시성·산해관·북평` 등) `도안 A` 실제 해안선·항구 쪽으로 바짝 배치**, **`한중—상용` 도로 연결**(상용이 양양과만 이어진 막다른 길 해소 → 한중—상용—양양 한수 루트 복원), **한반도·대만 거점 좌표 `도안 A` 실제 지형에 개별 정밀 맞춤**)

## ✅ v5.4 내정 경제 밸런스 (2026-11-20 · `?v=18`)

- **매달 금** = 도시 세수 + 시장 Lv.1~5 + 관작 봉급 − 장수 봉급(S 28 · A 19 · B 14 · C 10 · 군주 +4 · Lv +3%/Lv)
- **매달 군량** = **병력 1,000명당 20** 유지비(행군 포함). 도시 기본 쌀 수확 폐지
- **🌾 10월 가을 대수확** = 성별 `기본 곡식 × (농업·민심·농원 Lv·기술)` → 12개월 이상 버티는 양이 한 번에
- **농원** = 매달 소량 비축 + 대수확 배율 담당. **기근** 시 군량 0 · 민심 −3 · 병력 3% 이탈
- **증축** Lv.1→2 550금 → Lv.4→5 5,200금, 시설 경험 `40+35×Lv`(첫 증축 2~3개월)
- **UI**: 지도 상단 월 수지 줄 + **경제 현황** 창, 월정산 금/군량 2단 결산 + **시설별 경험치·증축 가능!**
- **성 화면**: `[＋ 자동 배속]`, 담당 칩 `순찰소 담당` 표기, 훈련도 정수, 관아 처마 간판, 장수 초상 둥근 네모 금테, 명부 병종 배지, `[추천]` 초록 배지
- **24개월 검증**(`tools/v54_sim.py`): 유비 1성 첫 10월 전 최저 3.3개월치 → 대수확 +6,338 → 20.6개월치 · 2년 말 금 3,590/군량 17,553 · 동탁 5성 2.8 → +23,192 → 15.1개월치 · 2년 말 금 17,740/군량 34,018 · **기근 0회**

## ✅ v5.0.3 완료 (2026-11-20)

- 77거점 도로를 손수 지리로 고정(`SK.ROAD_EDGES` 103개) · 해안 우회 `SK.ROAD_VIA` · `SK.roadIssues()` 0건
- 육지 폴리곤 정리(shapely 합집합) · 해안 성 좌표 안쪽 보정 · 영토 경계 잡음+70px 번짐+3px 흐림
- 산군 단위 산맥(길·성 30px 회피) · 길 레이어 대비 강화 · 세력색 전 시나리오 인접 ΔE 45+
- 범례 접이식 패널 · 군주=태수 · 성벽 아이콘 외벽 이동 · 100장 초상 재프레이밍 · 남성 군악대 초상
- 장수 99명 제한 완화 · 다음 달 후 성 화면 갱신 · 병력 1단위 조절 · 사거리 +1
- 책공/책방 스탯 · 강화·약화 실제 적용과 배지 표시(3턴) · 전투 EXP 바

## ✅ v5.0 1단계 완료

### 1. 상위 100명 아트 · 병과 SD
- **100/100 완성** — 96위 김인문(신라 책사)·97위 양호(위 풍수사)·98위 사마사(위 검병)·99위 고국천왕(고구려 군주)·100위 법흥왕(신라 군주) 초상 + 2등신 SD 동시 제작(5×2 시트 → 흰 배경 제거 → 256px webp).
- **최무선 SD 옆에 포차 합성** — `assets/units/top100/334.webp`(322×256)에 `job_catapult` 미니 포차를 나란히 배치.
- **계열 오라** — 초상·카드에 계열색 테두리/글로우(위 파랑 · 촉 옥빛 · 오 크림슨 · 한국 금 · 군웅 보라).
- **병과 공용 SD 18종 연결** — `SK.unitSrc()`가 `assets/units/job_*.webp`를 반환(옛 `v2/` 대체). 옛 전용 키는 병과 그림으로 자동 대체되어 깨진 이미지가 없다.
- **전장 병과 배지** — HP 배지 위에 `기병 · 궁수 · 책사 · 포차 …` 칩을 그려 서 있는 SD만 보고 병과를 안다.

### 2. 190년 군웅할거 고증
- 190 시나리오 **15 → 20세력**: 공융(북해) · 유요(건업·시상) · 엄백호(오) · 왕랑(회계) · 장로(한중·양평관) 추가.
- 도겸은 서주(하비·소패·낭야·광릉·해릉)에만, 유비는 평원 1성(평원상 고증), 원소는 발해·업·남피·상당·진양·호관.
- **세력별 고유색**: 공융 #0EA5E9 · 유요 #7E22CE · 엄백호 #C2410C · 왕랑 #A21CAF — 유비 #15803D와 겹치지 않는다.
- **탐욕적 최근접 배치 폐지** — 아무도 주장하지 않은 변방·남중·대만·한반도 변경 18곳은 재야(공백지)로 남는다.
- **계열 엄수** — `enrichFactions`: 위 세력은 위 인물, 촉은 촉, 오는 오, 군웅(원소·도겸·동탁·공융·유요·엄백호·왕랑·장로…)은 군웅, 한국은 한국 인물만.
- **debutYear** — 등장 연도가 되지 않은 명장은 시나리오 시작·주점·수비 배치에서 제외, 매년 1월에 새로 성년이 된 인물이 주점에 등장(월정산에 보고).
- **나이 표시** — 장수 상세·명부·주점 카드에 `세는나이` 표기.

### 3. 도시·도로·편의·첩보
- **인구 현실화** — 관문·요새 3~6만 · 소도시 8~15만 · 대도시(평원·낙양·장안·업·성도·건업 포함) 30~45만. `cityCap` = 인구의 **17%**.
- **타이베이 대도시 승격**(`capital`, 해상 거점) + 시작은 재야.
- **도로 재구축** — `MUST_ROADS`(한중↔양평관·한중↔장안·장안↔안정·영안↔강릉·강하↔합비·강하↔여남·건업↔건안·시상↔건안 등) 강제 연결, 막다른 거점 0, **바다를 건너는 육로 삭제**(산해관↔북해·산해관↔안시성 → 육로는 산해관→요동→안시성), 섬(탐라·대만)은 배로만, 해로는 `SEALANES`로.
- **장수 이동 버그 수정** — `owner === 'wei'` → `owner === PF()`(플레이 세력 기준).
- **내정 화면 안 `다음 달` 버튼** — 명령줄 6번째 칸, 월정산 뒤에도 그 성에 그대로 머문다.
- **미정찰 적성 첩보** — 아직 정찰하지 않은 적성·공백지는 `? (미정찰)`로 병력·성벽·민심·장수를 가리고, 도시 팝업 [정찰 보내기](금 160, 3~4개월) 또는 외교·계략 [정찰]로 연다.
- **명성과 관작** — 지도 상단 관작 표식을 누르면 승진 진행도·봉급·병력 보너스 목록이 열리고, 도움말에 「명성과 관작」 항목 추가.

### 4. 지도 · v5 내정 1단계
- **지형 업그레이드** — 겹겹 능선·설관·그늘면의 입체 산맥, 겹쳐 그린 숲 덩어리, 해안 잔물결 3겹, **장강·황하 본류 2배 두께 + 기슭 음영**, 77개 좌표는 그대로.
- **설치식 내성** — 공터 슬롯(소도시 5 · 대도시 8 · 관문 2 · 요새 3)에 시장·농원·병영·연병장·순찰소·주점·성벽·연구소·공방을 건설(Lv.1~5 증축). 담당 없으면 50%, 담당 장수 능력치에 따라 100~150%, 매달 자동 결산.
- **장수별 월 1행동** — 공용 행동력 숫자 폐지, 카드에 `건물 담당 / 대기 / 이번 달 완료`만 표시.
- **5묶음 메뉴** — 시설 관리 · 인사·탐색 · 외교·계략 · 기술 연구 · 군사 출진·수송.
- **탐색** — 금 140으로 보물 150종·은거 인재·은닉 재물 발견.
- **기술 24종** — 6계열 트리 연구(선행 조건·금), 공격·방어·세수·군량·징병·성벽 보정이 실제 내정/전투에 적용.
- **고유 특기 100종** — 장수 카드·주점·상세에 표시하고 전장에서 발동(공격 후 주변 아군 강화 / 매 턴 아군 회복 / 상시 보정).
- **수송·계략** — 아군 성 사이 병력·금·군량 수송, 이간계·유언비어·화친(6개월 휴전).

## ✅ v5.0.1 패치 완료 (2026-11-20)

플레이테스트 피드백 14건을 모두 반영했다. (13번 지도 리뉴얼은 v5.0.2에서, 16번 2단계 전장은 다음 단계)

### 내정 · UI · 고증
- **성 마당 건물 배치** — 성 일러스트 안 마당에 지은 건물과 `＋ 공터`를 직접 얹었다. 건물을 누르면 건설/증축/담당 창이 바로 열리고, 아래 `내성 시설` 가로 줄과 같은 창을 쓴다. 관아 핀은 그대로.
- **`지도` 복귀 버튼** — 내정 화면 오른쪽 아래(성 그림 안)에 엄지 닿는 자리로 되돌렸다.
- **상위 100명 초상화 재프레이밍** — YuNet 얼굴 검출로 100장을 다시 쟀다. 얼굴 높이 32%·중심 (50%, 44%)로 통일하고 배경은 모두 투명으로 맞췄다(카드·원형 틀 동일 구도). 유비의 과다 여백과 관우의 과확대/잘림이 사라졌다.
- **군주는 군주로** — `appointDefaults`가 군주를 태수·군사에서 빼고, 인사 목록에도 군주가 뜨지 않는다. 관아 문구는 `대기 장수 9/9` · `대기 장수 일괄 내정`으로 정리.
- **전 세력 장수 고증** — `SK.EARLY_RETAINERS`(30세력·255명)를 새로 두고 `enrichFactions`가 그 목록 밖 인물을 끌어오지 않게 했다. 190 유비 평원은 유비·관우·장비·간옹·손건·미축·미방·유염·진도 9명, 황충은 유표, 이엄·엄안·곽준은 유언으로 돌아갔다. 200·208·220도 시나리오 장수 + 초기 식구만 남는다.
- **5대 능력치 · 숙적 배지** — 장수 상세에 정치·매력을 더해 통솔/무력/지력/정치/매력 다섯 칸, 숙적 배지는 빨간 바탕에 흰 글씨.
- **보물 고증** — `쌍고검(자웅일대검)`을 새로 넣고 장수별 전속 보물을 시작 장비로 준다(유비 쌍고검 · 조조 의천검+절영 · 관우 청룡언월도 · 장비 장팔사모 · 여포 방천화극+적토마 · 손견 고정도 · 조운 청강검 · 원소 사검 …). 슬롯·창고에 등급 색·능력치 보너스·효과 한 줄, 안내는 `전장이나 [탐색]으로 얻을 수 있습니다.`

### 경제 · 편의
- **시작 경제** — 1성 소세력 금 1,200~1,500(유비 1,498) · 대세력 2,500~4,000(조조 2,558), 군량도 함께 올렸다. 월 세수는 성 하나에 금 +700~800 수준으로 올라 첫 달부터 건설·정찰·징병이 실제로 눌린다.
- **비용 인하** — 정찰 45 · 유언비어 80 · 이간계 100 · 화친 200금.
- **탐색 금 0** — 보물 확률을 50%→14%로 낮추고 금·군량·의용병·은거 인재·산적 퇴치·맹수 사냥·일기토 일곱 갈래로 나눴다.
- **다음 달 확인 창 + 월 전환 배너** — 대기 장수 수를 알려 주는 확인 창을 거치고, `190년 2월` 배너 뒤에 월정산이 열린다.
- **`공융군군` 수정** — 세력 이름에 이미 `군`이 있으면 붙이지 않는다.

### 지도 · 전장
- **지도 좌표/도로** — 남해를 오른쪽 해안(0.548, 0.855)으로, 강주를 그 남서(0.47, 0.90)로 옮기고 장사↔남해/강주 직통선을 없앴다(계양↔남해↔강주). 노수 관문은 성도 쪽으로, 운남·영창은 왼쪽 테두리에서 안쪽으로, 무위는 안쪽으로, 양평관은 천수~한중 중간으로 옮겼고 무위↔한중 직통선도 지웠다.
- **도시 공략은 공성전 고정** — 도시는 언제나 공성전, 관문은 산전, 요새는 요새전.
- **전장 편의** — 출진 창에서 장수별 병력 ±500 조절(최소 500), 스프라이트 25% 축소(TILE×1.2→0.9), [공격]/[책략]을 누르면 사거리 안 대상 버튼 줄, 턴마다 현재 부대로 카메라 부드럽게 추적, 상단은 총 병력 수 + 병력 게이지, 궁기·연노 3칸·포차 5칸, 수전 오른쪽 나무다리 통행, 적 수비 편성은 전투 병종 위주(군악·무희·풍수사 최대 1).

### 검증
390×844 headless로 190 유비/조조 새 게임을 돌려 공터 건설(금 1498→1198) · 탐색(금 변화 0) · 정찰(45) · 다음 달 확인창→배너→월정산, 북해 공성전, 수전 오른쪽 다리 이동(16,7), 총 병력 4,800/6,660 게이지, 카메라 추적, 초상화 구도를 눈으로 확인했고 콘솔 오류는 0건이었다.

## ✅ v5.0.2 지도 비주얼 리뉴얼 완료 (2026-11-20)

플레이테스트 13번(지도 입체·영토·성 아이콘)을 끝냈습니다. 배포는 `?v=10`입니다.

### 1. 입체 지형 (지형 레이어 재작성)
- **3중 레이어** — `#map-terrain`(땅·바다·기복) · `#map-territory`(세력 영토) · `#map-features`(숲·산맥·강) · `#map-routes`(길·해로). 숲과 산, 강은 영토 위에 얹어 세력 색에 물들지 않는다.
- **힐셰이드 기복** — 해발 높이장(1,000×667)을 만들어 북서 빛으로 명암을 계산하고 지형에 `overlay`로 얹었다. 산맥은 능선을 따라 높이를 쌓아(스탬프 5.5px) 진짜 산줄기처럼 그늘·양지가 갈린다.
- **산맥** — 산줄기 바탕 띠 + 봉우리 298개(넓적한 삼각 능선), 설관은 아주 높은 봉우리에만. 발치 그늘로 땅에 서 있는 느낌.
- **숲** — 초록 지역에 808그루. 둥근 잎 두 덩이 + 줄기 + 하이라이트로 산과 헷갈리지 않게.
- **평야** — 밭이랑 440조각, 종이 질감 + 고운 모래 알갱이(멀티플라이), 위도에 따라 북쪽은 마르고 남쪽은 푸른 색조.
- **바다** — 수심 그라데이션 + 연안 6겹 수심 띠 + 잔물결 3겹, 육지 그림자를 바다로 드리워 해안이 떠 보인다.
- **강** — 기슭 그늘 → 모래톱 → 물줄기 → 물결빛 4겹. 장강·황하 본류는 2배 두께.
- 77개 좌표·`MUST_ROADS`(21)·`SEALANES`(13)·육로 106개는 그대로. `setCities`/`buildRoads` 손대지 않음.

### 2. 세력 영토 (반투명 색칠)
- 500→800칸 격자에서 **가장 가까운 성의 세력**으로 칸을 나누고(보로노이), 반경 안쪽은 고르게·가장자리만 부드럽게 칠한다. 색이 섞이지 않고 세력 경계가 또렷하다.
- **바다로 새지 않는다** — 영토 캔버스를 육지 모양(`landPath`)으로 `destination-in` 클리핑. 바다·호수 위 알파 0 확인.
- **재야(공백지)는 칠하지 않는다.**
- **동적 갱신** — 성 주인이 바뀌면 `refresh()`가 서명을 비교해 영토를 다시 칠하고, 깃발 색·`내 성/적성` 표시도 함께 바뀐다(검증: 평원 유비→조조 변경 시 영토 픽셀 초록→파랑, 깃발 `#1D4ED8`).
- 길은 영토 위 레이어에 그려 금빛 점선이 항상 선명하다.

### 3. 소형 동양 성 아이콘 (대도시·소도시·관문·요새)
- 기존 큰 성 그림(높이 46/32/30/30)을 **프로그램 드로잉 아이콘**(`tools/gen_map_icons.py`)으로 교체 — 높이 30/22/21/21. 움푹한 기와지붕·처마·성벽 총안·아치 성문·문루 목조 기둥을 갖췄다.
- **네 가지가 한눈에 구분된다** — 대도시=2층 문루+좌우 망루, 소도시=단층 문루, 관문=양쪽 바위 사이의 좁은 문, 요새=돌탑+목책+깃발.
- **레벨·세력 배지** — 아이콘 왼쪽 위 12×13px 깃발에 단계 숫자, 색은 세력색(4단계 이상은 금테).
- **겹침 0** — 이름·배지·아이콘을 모두 사각형으로 놓고 10가지 자리를 점수로 골라 배치, 자리가 없으면 낮은 우선순위 이름을 잠시 감춘다. 멀리서는 대도시·관문·내 성만 보이고(개요 모드) 가까이서는 77개가 다 나온다.
- 탭 영역 42×34px로 넓혀 작은 아이콘도 정확히 눌린다.

### ✅ v5.3에서 완료 (2026-11-20 · ?v=17)
- **16번 2단계 전장·행군** — 2~3개월 행군(지도 ⚔ 마커·`행군 1/2`)과 도중 요격전 5종(평야·도하·산악·수전·매복). 승리 시 잔여 병력으로 행군 계속, 패배 시 본성 회군. `state.marches`·`pendingMarch`.
- **세력 선택 전용 화면** — 모달 제거, `#screen-faction`(먹·나무결·금테, 군주 초상·색 뱃지·수도/거점/장수).
- **성 내성 톤 통일** — 금테 목재 명패·관아 원형 명패·시장 위치 보정, 수치판/장수 카드/6버튼 양피지+금테.
- **지도 78거점** — 금성(서북 황하 굽이) 추가, 190 원소=업·남피·호관, 안시성↔요동 정리, 부산↔완산 연결.
- **등용 확률·거절** — 성공률 % 표시, 실패 시 금 0·행동만 소모.
- **담당 정렬 [추천]** — 9종 건물 능력치 순.
- **출진 밸런스** — 최소 1,000·기본 2,000·일반 부대 2,000 고정, 일반 부대/수비 스탯 하향.
- **전 병종 책략 AI** — 회복>디버프>버프>공격 책략 판단(아군 자동·적 공용).
- **공성전 망루·본성** — 방어 +45%·턴당 15% 회복, 성문 HP 하향. 10,000 vs 4,000 자동전투 8턴·잔여 6,655 승리(수비는 망루·본성 사수).

## 검증 (headless 390×844)
- 콘솔·페이지 오류 0. 지도 77거점·육로 106·해로 13·`MUST_ROADS` 21개 모두 연결·좌표 정상·아이콘 4종 로드.
- 팬(드래그 이동 확인)·줌(+버튼 0.95→1.43)·내 성 탭(평원→내정 화면)·적성 탭(허창→미정찰 시트)·다음 달(190년 1월→2월) 동작.
- 화면별 **이름·아이콘 겹침 0**: 중원 1.55 · 강남 1.55 · 사천 1.55 · 한국 1.55 · 남중 1.55 · 해안 1.55 · 광역 0.62. 전체 보기(0.19)는 개요 모드로 이름 65개를 감추고 겹침 1건(업/평원 4px).
- 캡처: `preview/v502/01_default.png`, `03_central/jiangnan/sichuan/korea/south/coast/fit.png`, `04_city.png`, `05_territory_change.png`, `07_enemy_sheet.png`, `08_next_month.png`.

## 🔍 2026-11-20 새벽 플레이테스트 피드백 (반영 완료 · 기록)

### A. 내정·UI·고증·경제 (즉시 패치 v5.0.1)
1. **성 마당 안 공터·건물 배치** — 위쪽 성 일러스트 안에 실제 지어진 건물 9종/빈 공터(`+`)를 직접 얹어 클릭 시 바로 건설·담당(《삼국지 12》식).
2. **우측 하단 `지도` 복귀 버튼 복구** — 폰 엄지 접근성 개선.
3. **상위 100명 초상화 크롭·비율·배경 통일** — 유비(여백 과다)·관우(과확대/쏠림) 등 얼굴 중심·배율·배경 톤 일괄 정비.
4. **군주(유비 등) `군사` 자동 임명 제외 + 옛 문구 정리** — 군주는 군주로서 분리, 관아 팝업의 옛 `남은 행동 4/12`·`군사 위임` 문구를 `대기 장수` 기준으로 교체.
5. **전 세력(190/200/208/220) 장수 배정 고증 전체 점검** — 유비군뿐만 아니라 조조·원소·손견·동탁 등 전 세력에서 `enrichFactions`가 미래/타지 장수(예: `황충·이엄·엄안·곽준`)를 끌어오지 않도록 초기 식구 위주 배치, 익주/형주 장수는 본래 세력·재야로 유지.
6. **장수 상세 5대 능력치 + `숙적` 뱃지 시인성** — 상세 창에 `정치·매력` 2칸 추가, 빨간 `숙적` 뱃지 글씨 흰색(#fff) 처리.
7. **전 세력 보물 고증·효과·특기 표시** — 유비뿐만 아니라 조조(의천검·절영)·관우(청룡언월도)·장비(장팔사모)·여포(방천화극·적토마)·손견(고정도) 등 전 장수 시작 보물 고증 전체 점검, 안내 문구 `"전장이나 [탐색]으로 획득"`, 장착 슬롯·창고에 등급 색·능력치 보너스·특기 한 줄 표시.
8. **초기 경제 & 비용 현실화** — 시작 금/군량 대폭 상향(1성 1,200~1,500금, 대세력 2,500~4,000금) + 월 세수 상향; 정찰 `40~50`, 유언비어 `80`, 이간계 `100`, 화친 `200`금으로 인하.
9. **`탐색` 금 0 + 이벤트 다양화** — 탐색 비용 무료(월 행동만 소모), 보물 확률은 낮추고 금·군량·의용병(병력)·은거 인재·산적 퇴치·맹수 사냥·일기토 이벤트 추가.
10. **`다음 달` 확인 창 + 월 전환 연출** — 오터치 방지 확인 창(`대기 장수 N명`) + 큼직한 `YYYY년 M월` 전환 배너.
11. **오타·지명 정리** — `공융군군` 중복 오타 수정(`f.name`에 이미 `군` 포함 시 생략).

### B. 지도·전장 (즉시 수정 반영 · 2단계는 다음 작업)
12. **지도 좌표·도로 겹침 수정** — `남해` 오른쪽 해안 이동 및 `장사↔남해/강주` 관통선 제거, `노수 관문` 위로(`성도` 쪽)·`운남·영창` 왼쪽 테두리에서 안쪽으로 이격, `무위` 안쪽으로·`양평관` `천수~한중` 중간 이격 및 `무위↔한중` 관통선 제거.
13. **지도 비주얼 업그레이드(참고: `1000013153`)** — **v5.0.2에서 완료** — 소형 동양 성 아이콘 + 도시 주변 반투명 세력 영토 색칠 + 입체 산맥/수심/질감 지형.
14. **도시 공격 = `공성전` 고정** — `북해` 등 성 공략 시 수전 대신 공성전으로 진입(수전·산전은 해로·행군 요격전).
15. **전장 편의·밸런스(즉시)** — 출진 시 장수별 병력 조절(+/-), 전장 캐릭터 크기 ~25% 축소(칸 내 수납·겹침 해소), `[공격]`/`[책략]` 타겟 선택 보조, 카메라 현재 턴 캐릭터 자동 추적, 상단 `아군/적군 총 병력 수` 표시 + 게이지 연동, `궁기·연노` 사거리 3칸(포차 4~5칸), 수전 맵 오른쪽 나무다리 타일 통행 가능(`다리`) 수정, 적 AI 부대 편성 개선(전투 병종 위주, `군악·무희·풍수사` 최대 1기 제한).
16. **2단계 전장·행군 개편** — 《조조전》 스타일 공성전·수전·산전·요격전 맵 전면 재구축 + **수전 물 칸 이동 시 `조각배` 탑승** + 2~3턴 행군 및 4~5종 요격전.

## ⏳ 남은 일 (v5.0 2단계 이후)
- ~~16번 2단계 전장~~ — v5.3 완료(행군·요격전·수전 조각배·공성전 직교 맵).
- 지도 개요 모드에서 감춘 이름을 길게 눌러 보는 «전체 이름 보기» 토글(선택).
- 《삼국지 12》식 건물 외형 Lv.1→5 변화 일러스트(현재는 같은 아이콘 + 별 표시).
- 행군 턴제(지도 위 점선 이동·요격전), 4~5종 유격전 전장 랜덤 풀, 공성전 맵 재구축.
- 전법·이명 병종(위 호표기 · 촉 백이병 · 오 금범적 등)과 내정 특기(신속 수송·대량 보급).
- 행상인 상점, 신무장 생성, 일기토·설전, 영웅집결 모드, 장수/보물 도감.
- 설정(볼륨·배속·턴 종료 확인)과 업데이트 내역 팝업.
- 중국 B·C급 장수 100명 추가(~600명), 2프레임 공격 모션.

## 검증 (headless 390×844)
- 콘솔/페이지 오류 0 (`window.__errs`), 190 지도 20세력·78거점·육로 105·해로 9, 미정찰→정찰→출진, 전장 병과 배지·고유 특기, 내성 슬롯 건설·담당, 기술 연구, 관작 모달 확인.

## ✅ v5.2에서 완료 (2026-11-20)
- **내성 건물 경험치 바 + 치안 분리 + 자동전투** — 시장·농원·병영·연병장·순찰소 등 내성 건물에도 경험치 바를 두고 일정 기간/횟수를 굴려야 다음 Lv 업그레이드가 열리게 설계; 성내 `치안` 수치 분리(순찰소 연동); 전투 `[자동]` 토글 버튼.
- 출진 모달 병력 숫자(예: `1,720`) 탭 시 직접 숫자 입력(2000·3000 등, 최소 500~잔여 병력 상한 자동 클램프).
- 190년(반동탁연합과 군웅할거) 시나리오 시작 거점 조정: 동탁·유표 등 대지주 세력만 복수 거점(3~5개) 유지, 나머지 대부분 세력은 수도 거점 1개로 시작(빈 땅 확장 재미 강화).
- 세력명·시작 장수 일치 수정: `익주 유언군` → `유언군`으로 명칭 통일, 유비군뿐 아니라 **전체 세력** 모두 초반 내정 가능 인원(5~6명 이상)으로 유지하되 **시나리오 선택 카드의 장수 숫자 표기를 실제 인게임 시작 장수 수와 100% 일치**시키기.
- `top100` 초상화 100장(`assets/portraits/top100/*.webp`) 투명 여백 일괄 크롭: 상·좌·우 투명 여백(관우 25%, 장비 50% 등)을 파이썬으로 잘라 얼굴·상반신이 칸에 꽉 차게 통일.
- 내정시설 9종(시장·농원·병영·연병장·순찰소·주점·성벽·연구소·공방) **Lv.1~5 단계별 건물 외형 변화 일러스트** 적용(챗GPT 시트 분업으로 단계별 소형→초대형/화려함 진화).
- 성 안 `관아(본성)` 아이콘을 현재 동그라미 원 대신 **레벨업 없는 전용 관아/궁궐 건물 일러스트**로 교체.
- 부대 병력 상한 개편(기존 3,440 제한 해제): 기본 **군주 최대 10,000 / 일반 장수 최대 5,000**, 추후 장군 등 직책·관직 승급 시 **일반 장수 최대 10,000 / 군주 최대 20,000**까지 확장.
- 병력 상한 상향(5,000~20,000)에 맞춰 **전투 병력 비례 공격·방어·대미지 공식 리밸런싱**(다병력 일격사·장기전 방지).
- **투석차·발석차 밸런스**: 일반 부대 공격 시 대미지 패널티 적용(성문·성벽 공성 특화).
- **공성전 성문 HP 바·차단 규칙**: 성문 타일 위 내구도(HP 바) 표시, **성문이 부서지기 전까지 근접 부대는 성 안 통과·공격 불가**(단, **궁수·연노·궁기 등 원거리 사격과 투석차·발석차 포격·책략은 성벽 너머로 공격 가능**).
