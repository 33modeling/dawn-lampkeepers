<!-- repo-navigation:begin -->
# dawn-lampkeepers 작업 지침

새벽 등불지기 (Dawn Lampkeepers) — 해가 뜨지 않는 긴 밤, 그을음 무리가 마을로 몰려옵니다. 등불지기가 되어 새벽 종이 울릴 때까지 버티는 서바이버류 웹 게임입니다.

먼저 `README.md`를 읽는다. 더 필요하면 `docs/ARCHITECTURE.md`(설계와 모듈 연결), `docs/code-atlas.md`(데이터 흐름과 바꿀 때 영향받는 곳)를 본다. 고칠 파일이 있는 폴더에 `AGENTS.md`가 따로 있으면 그 규칙을 먼저 따른다.

## 명령

저장소 맨 위 폴더에서 실행한다.

```bash
npm test          # node --test --test-concurrency=2 tests/*.test.mjs
npm run build     # node scripts/build.mjs
npm run test:e2e  # node --test --test-concurrency=1 tests/e2e/*.e2e.mjs
npm run sim       # node scripts/sim.mjs
```

서버를 띄우는 명령(`npm run serve`)은 사용자가 시켰을 때만 쓴다.

## 고치는 곳

- `scripts/build.mjs`: 결과 파일을 만드는 스크립트
- `web/src/main.js`: 시작 파일
- `web/index.html`: 화면과 스타일
- `web/src/data.js`: 데이터
- `web/src/render.js`: 화면과 스타일
- `scripts/serve.mjs`
- `web/src/input.js`: 주요 함수 `keydown`, `keyup`, `blur`
- `scripts/sim.mjs`
- `tests/`: 검사. 동작을 바꾸면 그 동작을 확인하는 검사도 함께 고친다.
- `dist/`는 `npm run build`가 만들며 저장소에 넣지 않는다.

## 일하는 규칙

- 질문에는 답만 한다. 고치라는 말이 있을 때 고치고, 시킨 범위만 바꾼다.
- 시작할 때 `git status --short`를 본다. 내가 바꾸지 않은 변경은 그대로 두고, 내 파일만 골라 커밋한다.
- 파일 이름, 명령, 숫자는 기억이 아니라 파일을 열어 확인하고 쓴다. 확인하지 못한 것은 확인하지 못했다고 적는다.
- 비밀번호, 토큰, 개인 자료는 커밋과 출력에 넣지 않는다. 커밋 문구와 파일에 AI 도구 이름이나 서명을 넣지 않는다.

## 끝내는 기준

1. 바꾼 뒤 `npm test`, `npm run build` 중 바꾼 부분에 해당하는 것을 실행했고 모두 통과했다. 실패하면 출력 그대로 보고하고 원인을 고친다.
2. 화면을 바꿨으면 폭 390px과 1280px에서 글자 넘침, 가로 스크롤, 콘솔 오류가 없는지 봤다.
3. 커밋하고 push한 뒤 `git ls-remote origin HEAD`가 내 커밋과 같은지 확인했다.
4. 보고에 바뀐 점, 실행한 명령과 결과, 하지 못한 확인을 적었다.
<!-- repo-navigation:end -->

<!-- guide-maintenance:begin -->
## 작업 지침을 갱신할 때

- 화면과 동작을 연결하는 지점을 확인한다. 대표 항목을 열고 원래 목록으로 돌아왔을 때 선택 상태와 뒤로 가기가 의도한 대로 동작하는지 검사한다. (`web/index.html`, `web/src/main.js`, `tests/meta.test.mjs`)
- `package.json`을 바꾸면 `npm test`의 실행 조건과 통과 기준을 확인한다. 원본과 생성물의 위치, 검증 명령, 배포 절차가 달라지면 이 문서도 고친다.
- 디자인 시안을 적용할 때는 해당 `DESIGN.md`를 참고하고 시안 이름, 적용 화면, 휴대폰과 태블릿에서 확인할 동작을 여기에 적는다.
- 새 저장소를 만들면 그 코드와 설정을 조사해 첫 커밋에 루트 `AGENTS.md`를 포함한다. 목적, 편집 원본과 생성물, 검증한 명령과 통과 기준, 해당하는 배포 절차를 적고 첫 푸시 후 원격 파일을 확인한다.
<!-- guide-maintenance:end -->

<!-- local-model:begin -->
## 로컬 모델에 맡겨 볼 일

새 PC에서 Muse Glimmer 30B나 Qwen4-35B-A3B 같은 로컬 모델로 작업할 때 이 목록에서 고른다. 두 모델은 글과 이미지를 읽고 글만 쓴다. 이 저장소에서 돌려 본 기록은 아직 없으니(2026-12-29) 한 번에 한 가지만 맡기고, 위 규칙과 검사로 결과를 확인한다.

- `web/src/logic.js`의 `update`에서 새벽 도달과 마지막 피격이 같은 프레임에 겹칠 때의 승패 시험을 `tests/logic.test.mjs`에 추가
- `evolvable`·`openChest`에서 진화 조건을 둘 이상 갖춘 경우의 선택 순서 점검
- `rollChoices`가 무기·장신구가 모두 찬 뒤에도 고를 것을 주는지 시험 추가
- `scripts/sim.mjs` 출력 로그를 읽고 캐릭터·판별 생존 시간을 표로 정리
- `web/src/meta.js`의 `refundAll`이 강화에 쓴 엽전을 정확히 돌려주는지 단계별 시험 추가
- `web/src/data.js`의 무기 17종·장신구 10종 설명 문구를 실제 수치와 대조
- 레벨업 화면 캡처를 읽고 휴대폰 세로 화면에서 잘린 글자 찾기

로컬 모델만으로 안 되는 일:

- 실제 휴대폰에서 가상 조이스틱과 프레임 속도 확인
- 무기 균형이 재미있는지 직접 해 보고 결정
- 캐릭터·적 그림의 최종 모양 결정
<!-- local-model:end -->

## 규칙과 그림의 자리

- 규칙은 `web/src/logic.js`와 `web/src/foes.js`에만 둔다. 화면·소리·저장을 부르지 않고 `g.events`에 알리면 `main.js`의 `HEAR`·`TELL` 표가 옮긴다. 봇과 시험이 같은 코드를 돌리기 때문이다.
- 땅은 `web/src/maps.js`가 숫자로 만든다. 물건이나 물을 옮기면 `tests/maps.test.mjs`가 석등·장치에 모두 걸어서 닿는지 본다.
- `web/art/lamp.webp`와 `web/src/art-map.js`는 `python3 -I artwork-source/build.py`(Pillow·numpy)가 만든다. 원본은 `artwork-source/ninja-adventure/`이고, 새로 넣은 그림의 출처를 `web/art/LICENSE.txt`에 적는다.
- 그림은 점 하나가 놀이 화면의 점 하나다. `render.js`는 정수 자리에 `fillRect`와 `drawImage`만 쓴다. `tests/fake-canvas.mjs`가 이 둘만 흉내 낸다. 그림이 없을 때의 도형도 함께 고친다.
- 새 창과 글자는 `web/src/ui.js`가 DOM으로 만든다. `web/index.html`은 허브가 배포할 때 뒤에 코드를 덧붙이므로 적게 고친다.
- 무기·적·판의 값을 바꾸면 `npm run sim -- all 100`으로 다시 재고 `docs/ARCHITECTURE.md`의 균형 표를 고친다.
