# 새벽 등불지기 (Dawn Lampkeepers)

> **에이전트 작업 안내** · 수정 전 [AGENTS.md](./AGENTS.md)를 먼저 읽고 작업할 하위 폴더의 지침도 확인하세요. 자동으로 읽지 않는 도구에서는 첫 요청에 `저장소 루트의 AGENTS.md와 작업 경로의 하위 지침을 먼저 읽고 진행해.`를 덧붙이세요.

해가 뜨지 않는 긴 밤, 그을음 무리가 마을로 몰려옵니다. 등불지기가 되어 새벽까지 버티는 서바이버류 웹 게임입니다.
공격은 저절로 나갑니다. 플레이어는 걸을 길, 내달릴 때, 재주를 쓸 때, 켜 둘 석등, 고를 카드를 정합니다.

- Canvas 2D, 빌드 의존성 없음(`web/` 폴더만 정적으로 올리면 됨), 한국어 UI, 휴대폰 세로·눕힌 화면 지원
- 휴대폰: 아무 데나 누르고 밀면 걷고, 떼었다가 바로 다시 밀거나 오른쪽 아래 단추를 누르면 내달린다. 별 단추는 재주
- 컴퓨터: WASD·방향키나 마우스를 누른 쪽으로 걷고, Space(마우스 오른쪽 단추)로 내달리고, E로 재주. 카드는 1·2·3, 다시 뽑기는 R, 멈춤은 Esc. 게임패드도 된다
- 등불지기 5명(소담·해솔·미르·다래·돌쇠)은 시작 무기와 재주가 다르다. 무기 9종과 진화 무기 9종, 장신구 10종
- 무기는 불·바람·빛 갈래로 나뉜다. 같은 갈래를 둘, 셋 모으면 힘이 붙는다. 6단계 무기와 짝 장신구를 갖고 복주머니를 열면 진화한다
- 판 3개: 갈대 들판(5분, 불이 옮겨붙는 갈대)·안개 저수지(6분, 다리와 두꺼비 석상)·잠든 종탑(7분, 모두 멈추는 큰 종)
- 적 19종은 다가오는 법이 저마다 다르고, 판마다 우두머리가 있다(밤까마귀 대장·늪 이무기·그믐 주인)
- 꺼진 석등 곁에 서면 켜진다. 불빛 안에서는 적이 느려지고 체력이 찬다. 판 중간에 부탁이 여섯 가지 온다
- 판마다 별 셋, 깨고 나면 깊은 밤 5단계, 날마다 바뀌는 오늘의 밤, 엽전으로 사는 강화 10종, 적과 진화 도감
- 하던 판은 저절로 남아 다시 열면 이어 한다. 기록은 이 기기(localStorage)에만 남는다

<!-- code-structure:begin -->
## 아키텍처

[**데이터 흐름 · 변경 영향 · 테스트 · 유지보수 보기 →**](./docs/code-atlas.md)

![dawn-lampkeepers · 아키텍처](./docs/code-structure.svg)

[원본 SVG](./docs/code-structure.svg) · [분석 기준 `e459e9862e`](https://github.com/33modeling/dawn-lampkeepers/tree/e459e9862e6389bca1e93089e685fc55beaebf54)

<details>
<summary>그림에 표시한 경로와 근거</summary>

- [`web/index.html`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/index.html)
  - [L9](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/index.html#L9) 스타일 적용 → [`web/style.css`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/style.css)
  - [L25](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/index.html#L25) 불러옴 → [`web/src/main.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/main.js)
- [`web/src/main.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/main.js)
  - [L2](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/main.js#L2) 가져옴 → [`web/src/data.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/data.js)
  - [L3](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/main.js#L3) 가져옴 → [`web/src/logic.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/logic.js)
  - [L4](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/main.js#L4) 가져옴 → [`web/src/render.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/render.js)
- [`web/src/render.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/render.js)
  - [L3](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/render.js#L3) 가져옴 → [`web/src/art.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/art.js)
  - [L4](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/render.js#L4) 가져옴 → [`web/src/maps.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/maps.js)
  - [L5](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/render.js#L5) 가져옴 → [`web/src/logic.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/logic.js)
- [`web/src/main.js:94`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/main.js#L94) · [`play`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/main.js#L94)
  - [L98](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/main.js#L98) 호출식 → [`tell`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/main.js#L84)
  - [L98](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/main.js#L98) 호출식 → [`teach`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/main.js#L91)
  - [L98](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/main.js#L98) 호출식 → [`keep`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/main.js#L16)

같이 읽을 테스트

- [`tests/art.test.mjs:31`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/art.test.mjs#L31) → [`web/src/render.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/render.js)
- [`tests/motion.test.mjs:6`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/motion.test.mjs#L6) → [`web/src/render.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/render.js)

[docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) · [AGENTS.md](./AGENTS.md)

표시한 버전에서 확인한 경로만 발췌했습니다. 실행 순서와 조건별 분기는 해당 줄에서 확인하세요.

</details>
<!-- code-structure:end -->

## 실행

```sh
npm run serve     # http://127.0.0.1:8650/
npm test          # 규칙·땅·조작·그림·움직임·기록·균형 시험
npm run build     # 모듈 검사 후 dist/ 로 복사
npm run sim       # 봇으로 균형 재기: node scripts/sim.mjs reeds 20 all
```

브라우저 시험(휴대폰 조작·이어 하기·새벽 맞이·30초 자동 놀이)은 Playwright 가 필요합니다. 설치하지 않고 다른 곳의 것을 쓸 수 있습니다.

```sh
PLAYWRIGHT_MODULE=/경로/node_modules/playwright/index.mjs [BROWSER_EXECUTABLE=/경로/chrome-headless-shell] npm run test:e2e
```

주소 뒤에 `?auto=1` 을 붙이면 자동으로 놀고, `?bench=230` 은 적이 가득할 때의 빠르기를 잽니다.

## 참고

같은 장르의 MIT 게임 [VOID-SURVIVORS](https://github.com/Amrendra-gupta/VOID-SURVIVORS)를 REA 로 정적 분석해 구조만 참고했습니다(코드 복사 없음). 기록은 [`docs/rea/void-survivors-analysis.md`](docs/rea/void-survivors-analysis.md).
이름·세계관·규칙은 이 게임을 위해 만들었습니다.

그림은 Pixel-boy(Sparklin Labs)의 [Ninja Adventure](https://github.com/sparklinlabs/superpowers-asset-packs)(CC0)를 자르고 밤 색으로 다시 칠해 썼습니다. 밤까마귀 대장, 늪 이무기, 석등, 종각, 갈대, 무기 탄과 아이콘은 새로 찍었습니다. 자세한 것은 [`web/art/LICENSE.txt`](web/art/LICENSE.txt), 만드는 코드는 [`artwork-source/build.py`](artwork-source/build.py)에 있습니다.

라이선스: MIT
