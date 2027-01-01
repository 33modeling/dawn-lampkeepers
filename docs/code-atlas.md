# dawn-lampkeepers · 코드와 운영 흐름

[README](../README.md) · [SVG](./code-atlas.svg) · [Git `e459e9862e`](https://github.com/33modeling/dawn-lampkeepers/tree/e459e9862e6389bca1e93089e685fc55beaebf54)

대상 파일 31개 중 31개를 선택했습니다. 실행 기록은 수집하지 않습니다. 경로와 줄 번호를 누르면 분석한 버전으로 이동합니다.

![dawn-lampkeepers · 소스에서 확인한 구조](./code-atlas.svg)

## 01 · 데이터가 드나드는 지점

각 단계에서 찾은 독립적인 코드 위치입니다. 같은 데이터가 모든 지점을 통과하는지는 호출부에서 확인하세요.

- **입력** · `addEventListener` [`web/src/main.js:23`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/main.js#L23) · `addEventListener` [`web/src/ui.js:29`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/ui.js#L29)
- **처리** · `filter` [`web/src/main.js:82`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/main.js#L82) · `filter` [`web/src/ui.js:10`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/ui.js#L10)
- **저장** · `localStorage` [`web/src/meta.js:26`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/meta.js#L26) · `write_text` [`artwork-source/build.py:300`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/artwork-source/build.py#L300)
- **출력** · `render` [`web/src/main.js:4`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/main.js#L4) · `drawImage` [`web/src/render.js:33`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/render.js#L33)

## 02 · 주요 호출 순서

[`web/src/main.js:54`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/main.js#L54) · `begin` · 함수 호출식

1. [`settle:55`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/main.js#L55)
2. [`stageOpen:55`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/main.js#L55)
3. [`stageOf:55`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/main.js#L55)
4. [`has:55`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/main.js#L55)
5. [`createGame:56`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/main.js#L56)
6. [`cheerOf:56`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/main.js#L56)

소스에 나타난 순서입니다. 분기, 중첩 호출, 비동기 처리에 따라 실행 순서는 달라집니다.

## 03 · 변경 영향

파일을 바꾸기 전에 직접 참조하는 코드와 역방향으로 연결된 테스트를 확인하세요. 합계에는 간접 참조도 들어갑니다.

- **[`web/src/data.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/data.js)** · 영향 후보 15 · [`scripts/sim.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/scripts/sim.mjs), [`tests/art.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/art.test.mjs), [`tests/balance.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/balance.test.mjs), [`tests/logic.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/logic.test.mjs) …
  - 관련 테스트 · [`tests/art.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/art.test.mjs), [`tests/balance.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/balance.test.mjs), [`tests/logic.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/logic.test.mjs) …
- **[`web/src/logic.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/logic.js)** · 영향 후보 12 · [`scripts/sim.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/scripts/sim.mjs), [`tests/art.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/art.test.mjs), [`tests/logic.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/logic.test.mjs), [`tests/maps.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/maps.test.mjs) …
  - 관련 테스트 · [`tests/art.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/art.test.mjs), [`tests/balance.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/balance.test.mjs), [`tests/logic.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/logic.test.mjs) …
- **[`web/src/maps.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/maps.js)** · 영향 후보 16 · [`tests/art.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/art.test.mjs), [`tests/maps.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/maps.test.mjs), [`web/src/art.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/art.js), [`web/src/foes.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/foes.js) …
  - 관련 테스트 · [`tests/art.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/art.test.mjs), [`tests/balance.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/balance.test.mjs), [`tests/input.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/input.test.mjs) …
- **[`web/src/art.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/art.js)** · 영향 후보 6 · [`tests/art.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/art.test.mjs), [`tests/motion.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/motion.test.mjs), [`web/src/main.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/main.js), [`web/src/render.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/render.js) …
  - 관련 테스트 · [`tests/art.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/art.test.mjs), [`tests/motion.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/motion.test.mjs)
- **[`web/src/input.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/input.js)** · 영향 후보 8 · [`scripts/sim.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/scripts/sim.mjs), [`tests/art.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/art.test.mjs), [`tests/input.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/input.test.mjs), [`tests/logic.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/logic.test.mjs) …
  - 관련 테스트 · [`tests/art.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/art.test.mjs), [`tests/balance.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/balance.test.mjs), [`tests/input.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/input.test.mjs) …

## 04 · 구성 요소와 경계

[구조도](./code-structure.svg)에서 모듈과 선언 위치를 확인할 수 있습니다.

- **화면** · `body` [`web/index.html:11`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/index.html#L11) · `document.getElementById` [`web/src/main.js:11`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/main.js#L11)
- **데이터 저장** · `localStorage` [`web/src/meta.js:26`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/meta.js#L26)

- [`web/index.html`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/index.html) → 스타일 적용 [`web/style.css`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/style.css) · 불러옴 [`web/src/main.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/main.js)
- [`web/src/main.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/main.js) → 가져옴 [`web/src/data.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/data.js) · 가져옴 [`web/src/logic.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/logic.js) · 가져옴 [`web/src/render.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/render.js)
- [`web/src/render.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/render.js) → 가져옴 [`web/src/art.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/art.js) · 가져옴 [`web/src/maps.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/maps.js) · 가져옴 [`web/src/logic.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/logic.js)
- [`play:94`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/main.js#L94) → 호출식 [`tell:84`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/main.js#L84) · 호출식 [`teach:91`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/main.js#L91) · 호출식 [`keep:16`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/main.js#L16)

## 05 · 다른 저장소와의 연결

검사한 코드·설정과 README에서 표시할 직접 참조를 찾지 못했습니다.

## 06 · 저장 구조와 관계

분석 범위에서 CREATE TABLE 선언을 찾지 못했습니다. 외부 DB나 ORM이 있을 수 있습니다.

- **데이터 저장** · `localStorage` [`web/src/meta.js:26`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/meta.js#L26)
- **저장** · `localStorage` [`web/src/meta.js:26`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/meta.js#L26) · `write_text` [`artwork-source/build.py:300`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/artwork-source/build.py#L300)

## 07 · 빌드와 배포

파일별 선언 순서입니다. 배포 성공 여부는 원격 실행 기록으로 확인하세요.

- [`scripts/build.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/scripts/build.mjs) · [`build.mjs:1`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/scripts/build.mjs#L1)
- [`package.json`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/package.json) · [`npm run test:8`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/package.json#L8) → [`npm run test:e2e:9`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/package.json#L9) → [`npm run build:10`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/package.json#L10)
- [`artwork-source/build.py`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/artwork-source/build.py) · [`build.py:1`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/artwork-source/build.py#L1)

## 08 · 문서 갱신

소유자 PC의 갱신기가 기본 브랜치의 새 커밋을 확인하고 입력이 달라졌을 때 이 문서와 그림을 다시 만듭니다. 관리 영역을 직접 고치거나 브랜치가 바뀌면 자동 반영을 중단합니다.

## 09 · 테스트 근거

테스트 파일 후보 12개 · 테스트에서 직접 참조한 파일 10개. 이 수치는 실행 통과율이나 코드 커버리지를 나타내지 않습니다.

루트 또는 coverage 폴더에 사용할 수 있는 coverage-summary.json이 없어 줄 커버리지는 미확인입니다.

[`tests/art.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/art.test.mjs), [`tests/balance.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/balance.test.mjs), [`tests/e2e/browser.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/e2e/browser.mjs), [`tests/e2e/levelup-pause.e2e.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/e2e/levelup-pause.e2e.mjs), [`tests/e2e/server.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/e2e/server.mjs), [`tests/e2e/smoke.e2e.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/e2e/smoke.e2e.mjs), [`tests/fake-canvas.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/fake-canvas.mjs), [`tests/input.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/input.test.mjs) …

- [`tests/maps.test.mjs:4`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/maps.test.mjs#L4) → [`web/src/maps.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/maps.js)
- [`tests/maps.test.mjs:5`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/maps.test.mjs#L5) → [`web/src/logic.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/logic.js)
- [`tests/maps.test.mjs:6`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/maps.test.mjs#L6) → [`web/src/data.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/data.js)
- [`tests/meta.test.mjs:4`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/meta.test.mjs#L4) → [`web/src/meta.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/meta.js)
- [`tests/meta.test.mjs:5`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/meta.test.mjs#L5) → [`web/src/data.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/data.js)
- [`tests/logic.test.mjs:4`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/tests/logic.test.mjs#L4) → [`web/src/grid.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/grid.js)

## 10 · 유지보수 점검

순환 참조 그룹 1개 · 1 KiB 이상 동일 파일 그룹 0개. 정적 참조와 Git 파일 내용을 기준으로 확인했습니다.

- 순환 · [`web/src/foes.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/foes.js), [`web/src/logic.js`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/logic.js)

Python과 JS·TS의 이름 있는 함수 537개 중 80줄 초과 0개, 분기 지표 15 초과 43개입니다. 지표는 1에 조건식, 반복, 예외 분기와 논리식 등을 더한 검토용 수치입니다.

- 길이 · [`createUI:20`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/ui.js#L20) (80) · [`update:264`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/logic.js#L264) (41) · [`builder:26`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/maps.js#L26) (40)
- 분기 지표 · [`update:264`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/logic.js#L264) (94) · [`damageEnemy:117`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/logic.js#L117) (71) · [`effects:164`](https://github.com/33modeling/dawn-lampkeepers/blob/e459e9862e6389bca1e93089e685fc55beaebf54/web/src/render.js#L164) (69)
