# VFX 스프라이트시트 크레딧 (전부 CC0 1.0)

`assets/vfx/` 의 컬러 픽셀 VFX 10종은 모두 **CC0 1.0 (퍼블릭 도메인)** 입니다.
상업 이용·수정·재배포 모두 허용되고 **크레딧 표기는 필요 없습니다**(권장).

원본은 [OpenGameArt.org](https://opengameart.org) 에서 받았고, 파일명을 게임에서 쓰기 쉽게 바꾸고
여러 낱장 프레임을 한 장의 스프라이트시트로 묶었습니다(그림 자체는 손대지 않음).

| 파일 | 효과 | 프레임 | 셀 | 출처(제작자) | 원본 라이선스 |
| --- | --- | --- | --- | --- | --- |
| `slash_classic.png` | 참격 (5방향 × 6) | 30 | 126×150 | Cethiel — [Weapon Slash - Effect](https://opengameart.org/content/weapon-slash-effect) | CC0 1.0 |
| `hit_spark.png` | 타격 스파크 | 7 | 32×32 | ansimuz — [Gothicvania Magic Pack 9](https://opengameart.org/content/gothicvania-magic-pack-9) | CC0 1.0 |
| `explosion_small.png` | 폭발 소형 | 16 | 80×80 | ansimuz — [Animated Explosions](https://opengameart.org/content/animated-explosions) | CC0 1.0 |
| `explosion_big.png` | 폭발 대형 | 12 | 128×128 | ansimuz — [Animated Explosions](https://opengameart.org/content/animated-explosions) | CC0 1.0 |
| `lightning.png` | 번개 | 5 | 128×128 | ansimuz — [Gothicvania Magic Pack 9](https://opengameart.org/content/gothicvania-magic-pack-9) | CC0 1.0 |
| `fireball.png` | 화염구 | 7 | 64×64 | ansimuz — [Gothicvania Magic Pack 9](https://opengameart.org/content/gothicvania-magic-pack-9) | CC0 1.0 |
| `arcane_burst.png` | 각성·마법 폭발 (5변이 × 7) | 35 | 126×108 | Cethiel — [Arcane Magic Effect](https://opengameart.org/content/arcane-magic-effect) | CC0 1.0 |
| `water_swirl.png` | 물결·치유 (5변이 × 5) | 25 | 150×150 | Cethiel — [Water Magic Effect](https://opengameart.org/content/water-magic-effect) | CC0 1.0 |
| `levelup_ring.png` | 레벨업 링 | 64 (8×8) | 100×100 | CodeManu — [Free Pixel Effects Pack](https://opengameart.org/content/free-pixel-effects-pack) | CC0 1.0 |
| `heal_bubbles.png` | 치유 버블 | 64 (8×8) | 100×100 | CodeManu — [Free Pixel Effects Pack](https://opengameart.org/content/free-pixel-effects-pack) | CC0 1.0 |

## 원본 저작자 안내문

- **ansimuz (Luis Zuno)** — `hit_spark`, `explosion_small`, `explosion_big`, `lightning`, `fireball`
  > "You may use these assets in personal or commercial projects. You can modify these assets to suit your needs. You can re-distribute the file. Credit not required but appreciated."
  > <https://ansimuz.itch.io/>, <https://creativecommons.org/publicdomain/zero/1.0/>
- **Cethiel** — `slash_classic`, `arcane_burst`, `water_swirl` — OpenGameArt 페이지 라이선스 표기 **CC0**.
- **CodeManu** — `levelup_ring`, `heal_bubbles`
  > "This is a public domain asset, you can use it for both personal and comercial purposes. No credit required."

## 쓰는 법

시트는 `manifest.json` 의 `layout`(`cols`·`rows`·`cell`)에 적힌 그리드입니다.
셀 크기로 잘라 왼쪽 위 → 오른쪽으로 순서대로 재생하면 됩니다(픽셀아트이므로 `image-rendering: pixelated` 권장).

```js
// 예: 참격 1행(방향 1)을 12fps로 재생
const cell = { w: 126, h: 150 };
function drawFrame(ctx, img, index, cols, x, y) {
  const sx = (index % cols) * cell.w, sy = Math.floor(index / cols) * cell.h;
  ctx.drawImage(img, sx, sy, cell.w, cell.h, x, y, cell.w, cell.h);
}
```

가공 내역: 낱장 프레임(Cethiel 3종)을 셀 정렬해 한 장으로 합쳤고, `fireball.png` 는 원본 시트에서
화염구 구간 7프레임만 잘라냈습니다. 나머지는 원본 시트 그대로입니다.

## 2026-12-15 추가분 (CodeManu 팩 18종 + 자체 제작 2종 + 연기 궤적 1종)

원본: [CodeManu & DavitMasia — Free Pixel Effects Pack](https://opengameart.org/content/free-pixel-effects-pack) **CC0 1.0**,
[DkuCook — FX Smoke Trail Pixel](https://opengameart.org/content/fx-smoke-trail-pixel) **CC0 1.0**.
파일명을 게임에서 쓰기 쉽게 바꿨고 그림 자체는 손대지 않았습니다.

| 파일 | 효과 | 프레임 | 셀 | 출처(제작자) | 라이선스 |
| --- | --- | --- | --- | --- | --- |
| `heal_bubbles.png` | 초록 기포가 떠오르는 회복 연출. 8×8 그리드 | 64 | 100×100 | CodeManu — Free Pixel Effects Pack (CC0) | CC0 1.0 |
| `levelup_ring.png` | 발밑에서 퍼지는 빛의 링. 레벨업·보호막·버프. 8×8 그리드 | 64 | 100×100 | CodeManu — Free Pixel Effects Pack (CC0) | CC0 1.0 |
| `magic_hit.png` | 마법 피격 스파크. 적중 순간 타격 연출 | 49 | 100×100 | CodeManu & DavitMasia — Free Pixel Effects Pack (CC0) | CC0 1.0 |
| `weapon_hit.png` | 무기 타격 섬광. 근접 공격 적중 | 36 | 100×100 | CodeManu & DavitMasia — Free Pixel Effects Pack (CC0) | CC0 1.0 |
| `freeze_burst.png` | 빙결 마법. 얼음 속성 스킬·상태이상 연출 | 100 | 100×100 | CodeManu & DavitMasia — Free Pixel Effects Pack (CC0) | CC0 1.0 |
| `blue_fire.png` | 푸른 불꽃. 영혼·마력 계열 연출 | 64 | 100×100 | CodeManu & DavitMasia — Free Pixel Effects Pack (CC0) | CC0 1.0 |
| `fire_spin.png` | 회오리 불꽃. 범위 공격·회전 참격 | 64 | 100×100 | CodeManu & DavitMasia — Free Pixel Effects Pack (CC0) | CC0 1.0 |
| `flame_lash.png` | 화염 채찍 궤적. 종방향 공격 연출 | 49 | 100×100 | CodeManu & DavitMasia — Free Pixel Effects Pack (CC0) | CC0 1.0 |
| `fire_burst.png` | 불기둥 폭발. 화염 스킬 착탄 | 64 | 100×100 | CodeManu & DavitMasia — Free Pixel Effects Pack (CC0) | CC0 1.0 |
| `bright_fire.png` | 밝은 불빛 폭발. 신성·강화 연출 | 64 | 100×100 | CodeManu & DavitMasia — Free Pixel Effects Pack (CC0) | CC0 1.0 |
| `sun_burn.png` | 작열 연출. 화상 상태이상·태양 스킬 | 64 | 100×100 | CodeManu & DavitMasia — Free Pixel Effects Pack (CC0) | CC0 1.0 |
| `magic_spell.png` | 마법 시전진. 스킬 발동 순간 | 81 | 100×100 | CodeManu & DavitMasia — Free Pixel Effects Pack (CC0) | CC0 1.0 |
| `magic_seal.png` | 마법진 회전. 소환·봉인 연출 | 64 | 100×100 | CodeManu & DavitMasia — Free Pixel Effects Pack (CC0) | CC0 1.0 |
| `cast_charge.png` | 시전 차징. 스킬 모으기·캐스팅 중 | 81 | 100×100 | CodeManu & DavitMasia — Free Pixel Effects Pack (CC0) | CC0 1.0 |
| `dark_spell.png` | 흑마법 연출. 저주·암흑 속성 | 100 | 100×100 | CodeManu & DavitMasia — Free Pixel Effects Pack (CC0) | CC0 1.0 |
| `vortex.png` | 소용돌이. 바람·흡입·순간이동 연출 | 64 | 100×100 | CodeManu & DavitMasia — Free Pixel Effects Pack (CC0) | CC0 1.0 |
| `nebula.png` | 성운 확산. 마력 방출·궁극기 배경 | 64 | 100×100 | CodeManu & DavitMasia — Free Pixel Effects Pack (CC0) | CC0 1.0 |
| `phantom.png` | 유령 소환. 소환수 등장·망령 연출 | 64 | 100×100 | CodeManu & DavitMasia — Free Pixel Effects Pack (CC0) | CC0 1.0 |
| `loading_ring.png` | 회전 링. 로딩·포탈·대기 연출 | 121 | 100×100 | CodeManu & DavitMasia — Free Pixel Effects Pack (CC0) | CC0 1.0 |
| `midnight.png` | 어둠 확산. 암흑 장판·디버프 연출 | 64 | 100×100 | CodeManu & DavitMasia — Free Pixel Effects Pack (CC0) | CC0 1.0 |
| `crit_flash.png` | 치명타·강타 섬광. 8갈래 별 폭발 (자체 제작 8프레임 96×96) | 8 | 96×96 | al-office AI 스튜디오 생성 — 표기 불필요 | 자체 제작(사내 생성) |
| `smoke_trail.png` | 연기 궤적. 발사체·폭발 뒤에 남는 연기 (10프레임 64×128) | 10 | 64×128 | DkuCook — FX Smoke Trail Pixel (CC0) | CC0 1.0 |

---

## 파티클 (`vfx/particles/`, 사탕 2.4.0 추가)

- 출처: **Kenney — Particle Pack** <https://kenney.nl/assets/particle-pack>
- 라이선스: **CC0 1.0** (크레딧 불필요, 표기 권장: `Particles: Kenney (CC0)`)
- 원본 512×512 PNG("PNG (Transparent)")를 256×256 WebP(q85, 알파 유지)로 줄여 담았습니다. 그림은 손대지 않았습니다.
- 23종: 연기 4 · 불꽃 4 · 화염 1 · 스파크 3 · 빛 2 · 마법 3 · 참격 2 · 그을음 1 · 원형 2 · 총구 1.
- 흰색 그레이스케일 텍스처입니다. `globalCompositeOperation = 'lighter'` 로 겹쳐 그리고 색은 틴트/필터로 입히면
  불꽃·마법·신성 등 어떤 색으로도 재사용됩니다.
