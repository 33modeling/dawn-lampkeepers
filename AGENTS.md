> **작업 순서** · 이 문서와 [프로젝트 안내](./README.md)를 먼저 읽는다. 수정할 파일까지 경로를 따라 하위 지침을 확인하고, 기존 변경 사항과 이번 작업의 검증 범위를 구분한다.

<!-- repo-navigation:begin -->
# 에이전트 작업 가이드 · dawn-lampkeepers

새벽 등불지기 (Dawn Lampkeepers) — 해가 뜨지 않는 긴 밤, 그을음 무리가 마을로 몰려옵니다. 등불지기가 되어 새벽 종이 울릴 때까지 버티는 서바이버류 웹 게임입니다.

- 작업 전 읽을 문서 · `README.md`, `docs/ARCHITECTURE.md`.

## 변경 지점 찾기

- 환경·빌드 설정 · `package.json`. 버전과 작업 디렉터리를 확인하고 기존 잠금 파일을 유지한다.
- 산출물 생성 — `scripts/build.mjs`
- 진입 후보 — `web/src/main.js` · `renderSlots`, `renderTitle`, `renderSelect`, `renderShop` · `requestAnimationFrame`, `AudioContext`
- 화면 구성 — `web/index.html` · `game`, `startRun`, `stick`, `knob`
- `scripts/serve.mjs`
- 데이터 — `web/src/data.js` · `metaCost`, `xpForLevel`
- `web/src/input.js` · `autoPilot`, `Input`, `end`
- 화면 구성 — `web/src/render.js` · `render`, `rnd`, `inView`, `makeCanvas`
- `scripts/sim.mjs`

## 함께 추적할 참조

- `web/src/main.js`에서 참조하는 경로 · `web/src/data.js`, `web/src/logic.js`, `web/src/render.js`, `web/src/input.js`.
- `web/index.html`에서 참조하는 경로 · `web/style.css`, `web/src/main.js`.
- `scripts/serve.mjs`에서 참조하는 경로 · `tests/e2e/server.mjs`.
- `web/src/render.js`에서 참조하는 경로 · `web/src/data.js`, `web/src/logic.js`.
- 이름이나 형식을 바꾸기 전에 참조 측의 기본값과 경로 해석을 확인한다. 직접 적힌 참조만으로 동적 로딩이나 모든 호출 관계가 드러나지는 않는다.
- 작성 당시 변경 이력에서 함께 살펴볼 파일 · `package.json`, `scripts/build.mjs`. 작업 시점에는 `git log -5 --oneline -- .`에서 범위를 다시 확인한다.

## 작업 순서와 회귀 기준

- `web/src/main.js` · `frame` 정의 부근의 `handleEvents`, `endRun`, `renderSlots`, `openLevelUp` 호출을 대조한다. 입력 가공과 결과 반영 중 어느 단계에서 값이 달라지는지 나눠 본다.
- `web/src/render.js` · `render` 정의 부근의 `groundPattern`, `enemySprite`, `drawPlayer`, `drawOffscreenArrow` 호출을 대조한다. 입력 가공과 결과 반영 중 어느 단계에서 값이 달라지는지 나눠 본다.
- `web/src/logic.js` · `update` 정의 부근의 `updateSpawning`, `spawnRadius`, `hurtPlayer`, `updateWeapons` 호출을 대조한다. 입력 가공과 결과 반영 중 어느 단계에서 값이 달라지는지 나눠 본다.
- `web/src/input.js` · `keydown`, `keyup`, `blur`, `pointerdown`, `pointermove`, `pointerup` 이벤트 등록 지점을 찾는다. 동일 동작에서 핸들러가 두 번 불리거나 화면 전환 후 남는지 확인한다.
- 같은 시작 상태로 입력 한 번, 연속 입력, 일시정지 후 재개, 종료 후 재시작을 비교한다. 화면 갱신과 규칙 갱신을 분리하고 프레임 간격이 길어져도 한 사건이 중복 계산되지 않는지 확인한다.
- 판정 오류는 입력 직전과 직후 상태를 먼저 비교한다. 판정은 맞는데 표시만 다르면 화면 좌표 변환, 크기 조정, 이전 장면의 이벤트 구독을 역순으로 점검한다.
- `web/src/main.js` · 중지와 재진입에서 예약된 콜백이 누적되지 않는지 확인한다. 탭 복귀 직후의 시간 차도 검사한다.
- `web/src/main.js` · 권한 거절 또는 오디오 초기화 실패 후 재시도와 종료 시 리소스 해제를 확인한다.

## 검증과 인계

- `tests/meta.test.mjs`에서 `web/src/data.js` 참조를 확인한다. 검토할 사례 · `저장 왕복과 영구 강화 사기·되돌리기`, `캐릭터 데려오기와 판 열림`.
- `tests/logic.test.mjs`에서 `web/src/logic.js`, `web/src/data.js` 참조를 확인한다. 검토할 사례 · `투사체가 적을 맞혀 쓰러뜨리면 별가루가 떨어지고 처치 수가 오른다`, `적과 닿으면 체력이 줄고, 무적 시간 동안 또 깎이지 않으며, 방어가 피해를 줄인다`.
- `tests/e2e/smoke.e2e.mjs` 검토할 사례 · `첫 화면이 뜨고 메뉴 단추가 44px 이상, 가로 넘침 없음(휴대폰)`, `적 500마리 프레임 시간 측정`.
- 기존 의존성 환경에서 `package.json`의 실행 내용을 확인한다. 변경 범위에 맞춰 `npm test` → `npm run build` 순으로 선택한다.
- 검사 후보 · `tests/e2e/server.mjs` — `startServer`.
- 검사 후보 · `tests/meta.test.mjs` — `memStore`.
- 검사 후보 · `tests/logic.test.mjs` — `quiet`.
- 검사 후보 · `tests/e2e/browser.mjs` — `launch`, `watchErrors`.
- 좁은 범위로 재현할 때는 테스트의 사전 조건과 외부 의존성을 먼저 읽고 `node --test tests/meta.test.mjs`, `node --test tests/logic.test.mjs` 중 해당하는 명령을 선택한다.
- 작업 전후 `git status --short`로 기존 변경을 구분한다. `git diff --cached --check`와 `git diff --cached --stat`으로 커밋 범위를 확인한다. 실행한 검사와 미실행 사유를 구분하고 인증값과 개인 자료는 제외한다.
<!-- repo-navigation:end -->
