# 🎟️ 손오공 쿠폰 코드 — v6.31 (`?v=184`)

라이브: https://hojin8811-dev.github.io/samgukji-jojo1/?v=184
입력 위치: 표지 **[🎟️ 쿠폰 입력]** 또는 본편 지도 **☰ 군령 → 🎟️ 쿠폰 입력**

## 1. 공통 이벤트 코드 (검은망고 공지·무료 혜택용 · 기기당 1회)

```
MANGO2026
```

## 2. 일회용 개별 코드 20개 (댓글 이벤트 답글/DM · 한 사람에게 하나씩)

```
WUKONG-DE4Q-Q8
WUKONG-ENNF-Q7
WUKONG-FV76-XB
WUKONG-G5RV-72
WUKONG-JDBL-VP
WUKONG-KLVB-CA
WUKONG-LUE2-7N
WUKONG-M3YR-ZD
WUKONG-PBJG-SU
WUKONG-QJ37-MM
WUKONG-RSMW-D7
WUKONG-SZ7M-RD
WUKONG-T9RC-6S
WUKONG-VHA3-NW
WUKONG-WQUS-VR
WUKONG-XYEH-B7
WUKONG-Y7X8-UT
WUKONG-2FHX-UK
WUKONG-3N3N-MF
WUKONG-4WMD-DY
```

## 3. 사용 안내

- 각 코드는 **그 기기에서 한 번**만 쓸 수 있습니다. 이미 손오공을 보유한 사람이 다른 코드를 넣어도 중복 지급되지 않습니다.
- 대소문자·하이픈·공백은 상관없습니다(`wukong de4q q8`도 통과).
- 코드는 **한 사람에게 하나씩** DM으로 보내고, 공개 게시물에는 올리지 마세요. (서버가 없어서 같은 코드를 여러 기기에서 쓰는 것까지는 막지 못합니다.)
- 20개보다 참여자가 많으면 관리자 모드(`?admin=1`)에서 쿠폰 창을 열어 다음 번호 코드를 확인할 수 있습니다. 발급 번호는 1~999까지이고 `SK.Coupon.codes(21, 40)`처럼 이어서 뽑습니다.
- 발급 번호 ↔ 코드는 `js/coupon.js` `codeFor(발급번호)`로 항상 같게 나옵니다(다른 AI가 이어받을 때도 이 함수만 쓰면 됩니다).

## 4. 검수

- 로컬(`127.0.0.1`, 390×844 Playwright): `tools/v631_coupon.py` — **39항목 0 FAIL**
- 라이브(`?v=184`): `tools/v631_live.py` — **13항목 0 FAIL** (콘솔 error·pageerror·HTTP 4xx 0)
- 스크린샷: 같은 폴더 `01~12_*.png`(로컬) · `live_01~05_*.png`(라이브, `?v=184`)
