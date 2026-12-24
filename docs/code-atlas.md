# dawn-lampkeepers · 코드와 운영 흐름

[README](../README.md) · [SVG](./code-atlas.svg) · [Git `a03b87893a`](https://github.com/33modeling/dawn-lampkeepers/tree/a03b87893a87f37283806faa2f6c0dc79bfb9706)

대상 파일 18개 중 18개를 선택했습니다. 실행 기록은 수집하지 않습니다. 경로와 줄 번호를 누르면 분석한 버전으로 이동합니다.

![dawn-lampkeepers · 유지보수 점검](./code-atlas.svg)

## 01 · 데이터가 드나드는 지점

각 단계에서 찾은 독립적인 코드 위치입니다. 같은 데이터가 모든 지점을 통과하는지는 호출부에서 확인하세요.

- **입력** · `addEventListener` [`web/src/main.js:45`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/main.js#L45) · `addEventListener` [`web/src/input.js:11`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/input.js#L11)
- **처리** · `filter` [`web/src/main.js:187`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/main.js#L187) · `filter` [`web/src/data.js:112`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/data.js#L112)
- **저장** · `localStorage` [`web/src/meta.js:10`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/meta.js#L10)
- **출력** · `render` [`web/src/main.js:4`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/main.js#L4) · `render` [`web/src/render.js:129`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/render.js#L129)

## 02 · 주요 호출 순서

[`web/src/render.js:129`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/render.js#L129) · `render` · 함수 호출식

1. [`random:132`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/render.js#L132)
2. [`save:135`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/render.js#L135)
3. [`groundPattern:136`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/render.js#L136)
4. [`translate:137`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/render.js#L137)
5. [`fillRect:138`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/render.js#L138)
6. [`sin:146`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/render.js#L146)

소스에 나타난 순서입니다. 분기, 중첩 호출, 비동기 처리에 따라 실행 순서는 달라집니다.

## 03 · 변경 영향

파일을 바꾸기 전에 직접 참조하는 코드와 역방향으로 연결된 테스트를 확인하세요. 합계에는 간접 참조도 들어갑니다.

- **[`web/src/data.js`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/data.js)** · 영향 후보 9 · [`scripts/sim.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/scripts/sim.mjs), [`tests/logic.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/tests/logic.test.mjs), [`tests/meta.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/tests/meta.test.mjs), [`web/src/logic.js`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/logic.js) …
  - 관련 테스트 · [`tests/logic.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/tests/logic.test.mjs), [`tests/meta.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/tests/meta.test.mjs)
- **[`web/src/logic.js`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/logic.js)** · 영향 후보 6 · [`scripts/sim.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/scripts/sim.mjs), [`tests/logic.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/tests/logic.test.mjs), [`web/src/main.js`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/main.js), [`web/src/render.js`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/render.js)
  - 관련 테스트 · [`tests/logic.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/tests/logic.test.mjs)
- **[`web/src/input.js`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/input.js)** · 영향 후보 5 · [`scripts/sim.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/scripts/sim.mjs), [`tests/logic.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/tests/logic.test.mjs), [`web/src/main.js`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/main.js)
  - 관련 테스트 · [`tests/logic.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/tests/logic.test.mjs)
- **[`web/src/grid.js`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/grid.js)** · 영향 후보 7 · [`tests/logic.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/tests/logic.test.mjs), [`web/src/logic.js`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/logic.js)
  - 관련 테스트 · [`tests/logic.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/tests/logic.test.mjs)
- **[`web/src/meta.js`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/meta.js)** · 영향 후보 3 · [`tests/meta.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/tests/meta.test.mjs), [`web/src/main.js`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/main.js)
  - 관련 테스트 · [`tests/meta.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/tests/meta.test.mjs)

## 04 · 구성 요소와 경계

[구조도](./code-structure.svg)에서 모듈과 선언 위치를 확인할 수 있습니다.

- **화면** · `body` [`web/index.html:10`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/index.html#L10) · `document.getElementById` [`web/src/main.js:8`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/main.js#L8)
- **데이터 저장** · `localStorage` [`web/src/meta.js:10`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/meta.js#L10)

- [`web/index.html`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/index.html) → 스타일 적용 [`web/style.css`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/style.css) · 불러옴 [`web/src/main.js`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/main.js)
- [`web/src/main.js`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/main.js) → 가져옴 [`web/src/data.js`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/data.js) · 가져옴 [`web/src/logic.js`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/logic.js) · 가져옴 [`web/src/render.js`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/render.js)
- [`web/src/render.js`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/render.js) → 가져옴 [`web/src/data.js`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/data.js) · 가져옴 [`web/src/logic.js`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/logic.js)
- [`render:129`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/render.js#L129) → 호출식 [`groundPattern:70`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/render.js#L70) · 호출식 [`inView:140`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/render.js#L140) · 호출식 [`enemySprite:14`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/render.js#L14)

## 05 · 다른 저장소와의 연결

검사한 코드·설정과 README에서 표시할 직접 참조를 찾지 못했습니다.

## 06 · 저장 구조와 관계

분석 범위에서 CREATE TABLE 선언을 찾지 못했습니다. 외부 DB나 ORM이 있을 수 있습니다.

- **데이터 저장** · `localStorage` [`web/src/meta.js:10`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/meta.js#L10)
- **저장** · `localStorage` [`web/src/meta.js:10`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/meta.js#L10)

## 07 · 빌드와 배포

파일별 선언 순서입니다. 배포 성공 여부는 원격 실행 기록으로 확인하세요.

- [`scripts/build.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/scripts/build.mjs) · [`build.mjs:1`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/scripts/build.mjs#L1)
- [`package.json`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/package.json) · [`npm run test:8`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/package.json#L8) → [`npm run test:e2e:9`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/package.json#L9) → [`npm run build:10`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/package.json#L10)

## 08 · 문서 갱신

소유자 PC의 갱신기가 기본 브랜치의 새 커밋을 확인하고 입력이 달라졌을 때 이 문서와 그림을 다시 만듭니다. 관리 영역을 직접 고치거나 브랜치가 바뀌면 자동 반영을 중단합니다.

## 09 · 테스트 근거

테스트 파일 후보 6개 · 테스트에서 직접 참조한 파일 5개. 이 수치는 실행 통과율이나 코드 커버리지를 나타내지 않습니다.

루트 또는 coverage 폴더에 사용할 수 있는 coverage-summary.json이 없어 줄 커버리지는 미확인입니다.

[`tests/e2e/browser.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/tests/e2e/browser.mjs), [`tests/e2e/levelup-pause.e2e.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/tests/e2e/levelup-pause.e2e.mjs), [`tests/e2e/server.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/tests/e2e/server.mjs), [`tests/e2e/smoke.e2e.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/tests/e2e/smoke.e2e.mjs), [`tests/logic.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/tests/logic.test.mjs), [`tests/meta.test.mjs`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/tests/meta.test.mjs)

- [`tests/meta.test.mjs:3`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/tests/meta.test.mjs#L3) → [`web/src/meta.js`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/meta.js)
- [`tests/meta.test.mjs:4`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/tests/meta.test.mjs#L4) → [`web/src/data.js`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/data.js)
- [`tests/logic.test.mjs:3`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/tests/logic.test.mjs#L3) → [`web/src/grid.js`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/grid.js)
- [`tests/logic.test.mjs:4`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/tests/logic.test.mjs#L4) → [`web/src/logic.js`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/logic.js)
- [`tests/logic.test.mjs:8`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/tests/logic.test.mjs#L8) → [`web/src/data.js`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/data.js)
- [`tests/logic.test.mjs:9`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/tests/logic.test.mjs#L9) → [`web/src/input.js`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/input.js)

## 10 · 유지보수 점검

순환 참조 그룹 0개 · 1 KiB 이상 동일 파일 그룹 0개. 정적 참조와 Git 파일 내용을 기준으로 확인했습니다.

Python과 JS·TS의 이름 있는 함수 100개 중 80줄 초과 3개, 분기 지표 15 초과 7개입니다. 지표는 1에 조건식, 반복, 예외 분기와 논리식 등을 더한 검토용 수치입니다.

- 길이 · [`render:129`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/render.js#L129) (145) · [`update:497`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/logic.js#L497) (107) · [`fireWeapon:354`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/logic.js#L354) (104)
- 분기 지표 · [`render:129`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/render.js#L129) (41) · [`fireWeapon:354`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/logic.js#L354) (32) · [`frame:279`](https://github.com/33modeling/dawn-lampkeepers/blob/a03b87893a87f37283806faa2f6c0dc79bfb9706/web/src/main.js#L279) (32)
