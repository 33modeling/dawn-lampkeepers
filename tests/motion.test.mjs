import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keeperPose, edgePoint } from '../web/src/render.js';
import { createGame, update, spawnEnemy } from '../web/src/logic.js';

test('걸음은 이동 거리와 연결되고 정지·일시정지 중 흘러가지 않는다', () => {
  const g = createGame(), p = g.player;
  update(g, 0.05, { x: 1, y: 1 });
  assert.ok(Math.abs(Math.hypot(p.x, p.y) / 60 - p.stride) < 1e-9);
  const stride = p.stride;
  update(g, 0.05);
  assert.equal(p.stride, stride);
  assert.equal(keeperPose(p, g.t).step, 0);
  g.choices = [{}];
  const before = keeperPose(p, g.t);
  update(g, 0.05, { x: -1 });
  assert.deepEqual(keeperPose(p, g.t), before);
});
test('표적 없는 자동 발사는 손을 들지 않고 발사와 피격에 따로 반응한다', () => {
  const g = createGame(); g.weapons[0].timer = 0;
  update(g, 1 / 60);
  assert.equal(keeperPose(g.player, g.t).cast, 0);
  spawnEnemy(g, 'soot', 10, 0);
  g.weapons[0].timer = 0; update(g, 1 / 60);
  const pose = keeperPose(g.player, g.t);
  assert.equal(pose.cast, 1); assert.ok(pose.hurt > 0.9);
});
test('세로 화면과 비스듬한 방향에서도 가장자리를 정확히 가리킨다', () => {
  assert.deepEqual(edgePoint(0, 1400, 320, 900), [160, 876]);
  assert.deepEqual(edgePoint(-120, -600, 320, 900), [86, 80]);
});
