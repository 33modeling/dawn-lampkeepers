# dawn-lampkeepers 소프트웨어 설계

새벽 등불지기 — 그을음 무리를 새벽까지 버티는 서바이버류 웹 게임 (Canvas 2D)

브라우저 진입 파일은 `web/index.html`입니다.
HTML에 선언된 로컬 스크립트 순서는 `web/src/main.js`입니다.

### 실행과 구성

`web/index.html`, `web/src/main.js`, `package.json`, `scripts/build.mjs`, `scripts/serve.mjs`, `scripts/sim.mjs`, `web/src/data.js`, `web/src/grid.js`

### 모듈 연결

| 호출 또는 재노출 모듈 | 참조하는 로컬 모듈 |
|---|---|
| `web/src/main.js` | `web/src/data.js`, `web/src/logic.js`, `web/src/render.js`, `web/src/input.js`, `web/src/meta.js` |
| `scripts/serve.mjs` | `tests/e2e/server.mjs` |
| `scripts/sim.mjs` | `web/src/logic.js`, `web/src/input.js`, `web/src/data.js` |

### 코드에서 찾을 수 있는 동작

| 구현 위치 | 함수 또는 타입 |
|---|---|
| `web/src/main.js` | `beep`, `resize`, `show`, `persist`, `fmtTime` |
| `web/src/data.js` | `metaCost`, `xpForLevel` |
| `web/src/grid.js` | `SpatialGrid`, `circleHit`, `rectCircleHit` |
| `web/src/input.js` | `Input`, `autoPilot` |

### 변경 검증

프로젝트가 제공하는 명령은 `npm run build`, `npm test`, `npm run test:e2e`입니다.
관련 검사는 `tests/logic.test.mjs`, `tests/meta.test.mjs`에서 확인할 수 있습니다.

### 요청과 상태 변경

- `web/src/main.js` — 처리하는 이벤트는 `resize`, `keydown`, `visibilitychange`입니다.
- `web/src/input.js` — 처리하는 이벤트는 `keydown`, `keyup`, `blur`, `pointerdown`, `pointermove`, `pointerup`, `pointercancel`입니다.

### 구성요소 간 처리 흐름

- `web/src/main.js:65` · `renderSelect` → {`$`, `persist`, `beep`, `toast`}
- `web/src/main.js:150` · `endRun` → {`persist`, `$`, `fmtTime`, `show`}
- `web/src/logic.js:354` · `fireWeapon` → {`weaponStats`, `shoot`, `nearestEnemies`, `damageEnemy`}
- `web/src/logic.js:497` · `update` → {`updateSpawning`, `spawnRadius`, `hurtPlayer`, `updateWeapons`}

### 테스트로 고정한 동작

- 데이터: 캐릭터 3명 이상, 무기 8종 이상(진화 전), 판 3개 이상, 진화 짝이 모두 있다 (`tests/logic.test.mjs`)
- 공간 격자: 질의 결과가 전수 비교와 같다 (`tests/logic.test.mjs`)
- 저장: 없거나 깨지거나 막혀 있으면 기본값 (`tests/meta.test.mjs`)
- 저장 왕복과 영구 강화 사기·되돌리기 (`tests/meta.test.mjs`)

검토 기준 커밋은 `bddbcf355be83df34b37d4624e0a722cdd5941ee`입니다.
