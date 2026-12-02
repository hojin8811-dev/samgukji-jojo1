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
