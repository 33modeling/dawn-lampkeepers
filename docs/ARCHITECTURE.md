# dawn-lampkeepers 소프트웨어 설계

새벽 등불지기 — 그을음 무리를 새벽까지 버티는 서바이버류 웹 게임(Canvas 2D, 판 3·등불지기 5·무기 18·적 19·우두머리 3)

`web/index.html`이 `web/src/main.js` 하나를 불러온다. 번들러가 없고 `web/`를 그대로 올린다.

## 한 장면의 흐름

1. `input.js`의 `Input`이 키보드·마우스·손가락·게임패드를 모아 `read()`로 방향, 내달리기, 재주를 낸다. 누름은 0.14초 기억하고 규칙이 받아 가면 지운다.
2. `main.js`의 `play()`가 `logic.js`의 `update(g, dt, cmd)`를 부른다. 맞는 순간의 짧은 멈춤(`freeze`)과 느린 화면(`slow`)은 `main.js`에만 있다.
3. `logic.js`와 `foes.js`는 화면·소리·저장을 모른다. 일어난 일을 `g.events`에 쌓는다.
4. `main.js`의 `HEAR`(소리)와 `TELL`(글자·흔들림·멈춤) 표가 사건을 옮긴다.
5. `render.js`의 `View`가 땅 → 밤과 불빛 → 예고 자리 → 몸 → 탄과 효과 순서로 그린다. 놀이의 한 점이 캔버스의 한 점이고, 키우는 일은 CSS가 한다.

## 모듈

| 모듈 | 맡은 일 |
|---|---|
| `data.js` | 등불지기, 무기, 장신구, 적, 판, 깊은 밤, 오늘의 밤, 부탁, 강화의 값 |
| `maps.js` | 72×72칸 땅 셋(길·물·다리·갈대·나무·석등·장치), 부딪힘(`slide`), 길 찾기(`Flow`) |
| `logic.js` | 판 만들기, 무기 18종, 카드와 진화, 갈래, 내달리기, 재주, 석등·장치·갈대 불, 떼와 부탁, 하던 판 담기(`snapshot`·`restore`) |
| `foes.js` | 적 19종의 움직임, 바닥 예고(`hazard`)와 탄(`dart`), 우두머리 셋의 차례 |
| `grid.js` | 가까운 적을 찾는 공간 격자 |
| `render.js`, `art.js` | 장면 고르기와 그리기. 땅은 128점 조각으로 한 번만 굽는다. 그림이 없으면 도형으로 그린다 |
| `ui.js` | 첫 화면, 강화, 도감, 카드, 멈춤, 결과, 놀이 위의 글자를 DOM으로 만든다 |
| `audio.js` | 효과음과 가락 넷(첫 화면·초저녁·깊은 밤·우두머리)을 WebAudio로 만든다 |
| `meta.js` | 남는 기록. 옛 기록을 읽어 새 칸을 채운다 |
| `artwork-source/build.py` → `web/art/lamp.webp`, `art-map.js` | 원본 점그림 → 묶음 한 장과 자리표 |

## 남는 기록

localStorage의 `dawn-lampkeepers-v1` 한 칸이다. 2026-11 첫 판의 `coins upgrades chars cleared best runs kills settings lastChar lastStage`를 그대로 쓰고 `stars depth lastDepth lost met evolved taught daily run`을 더했다. 깬 판은 별 하나와 깊은 밤 1이 열린 것으로 옮긴다. 하던 판(`run`)은 4초마다, 멈출 때, 화면을 가릴 때 남기고 다시 열면 적과 탄 없이 이어진다.

## 균형

BALANCE

거듭 지면 한 번에 체력 12%씩 네 번까지 늘고 받는 피해가 6%씩 준다. 적의 체력은 1분마다 45%(`GROW`), 피해는 판의 `rage`초마다 두 배로 는다.

## 검사

`npm test`가 규칙, 땅(모든 석등에 닿는지), 조작, 그림, 움직임, 기록, 짧은 균형을 돌린다. `npm run test:e2e`는 브라우저로 휴대폰 조작·이어 하기·지기·새벽 맞이·자동 놀이를 본다.
