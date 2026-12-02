# v6.48 검수 증빙 — 버그·밸런스 패치 13건 (2026-12-03 · `?v=204`)

로컬 Chromium(세로 390×844 · 360×640, 가로 844×390은 세로 전용 안내)에서 실측했다.
오류 수집: 콘솔 error·pageerror·HTTP 4xx/5xx → **0건**.

## 스샷
| 파일 | 내용 |
| --- | --- |
| `01-map.png` | 새 게임(유비군) 지도 · v6.48 |
| `02-siege.png` | 3중 성벽(낙양) 공성전 진입 |
| `03-gate-modal.png` | 성문 공략 확인창 — 누른 문의 내구도 표시 |
| `04-battle-end.png` | 전장 검수 후 화면 |
| `05-intercept-win.png` | 요격전 승리 — 보상이 대상 성 곳간으로 |
| `06-after-6-months.png` | 6개월 연속 진행 |
| `07-city.png` / `08-fortress.png` | 성 화면 · 요새/관문 시설 5칸 |
| `10-landscape-guard.png` | 가로 844×390 — 세로 전용 안내(설계) |
| `13~16` | 360×640 표지·지도·성·전장 |

## 결과 JSON
- `app-tests.json` — 경제 미리보기=실정산 헬퍼, 요새 이관, 관직 재수여, 만료 동맹 우호도, 탈옥 복귀 (9/9 PASS)
- `battle-tests.json` — 성문 순서·확인창 HP, 대각선 모서리, 성벽 너머 반격, MP 할인 (10/10 PASS)
- `intercept-tests.json` — 요격 보상 귀속, 자동 턴 종료 재예약 (2/2 PASS)

## 라이브 (`https://hojin8811-dev.github.io/samgukji-jojo1/?v=204`) — 13/13 PASS
- 표지 `v6.48` · JS 요청 54건 전부 200 · 콘솔 error/pageerror/4xx **0**
- 낙양 3중 성벽: 안쪽 문(1,210) 선공격 차단 / 대각선 모서리 차단·개방 대조 / 성벽 너머 반격 false·성 밖 true / MP 5(할인가 6) 차단·MP 6 시전
- 경제 미리보기 = 실정산(441/441 · 66/66 · 16/16) · 요새 이관(고정4+자유1, legacy 3) · 만료 동맹 30 · 관직 재수여 충성 52 고정
- `results-live.json` · 스샷 `20-live-title.png` · `21-live-battle.png`

## v6.48a (`?v=205`) — MP 할인 판정 마무리
- `aiCast`(적 AI 시전) · `openSkillMenu`(책략 목록)에 남아 있던 할인 전 MP 검사를 `canPaySkill`로 통일.
- 라이브 4/4 PASS: 표지 `v6.48a` · `js/battle.js?v=205`에 두 수정 반영 · MP 6(할인가 6)에서 책략 행 `off` 아님 · 콘솔/4xx 0.
- `results-live-648a.json` · 스샷 `23-live-title-648a.png` · 로컬 AI 3턴 `22-ai-turns.png`.
