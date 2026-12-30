// 땅: 판 셋의 석등·장치·빈칸에 모두 걸어서 닿고, 주인공이 어디에도 끼지 않으며, 적이 길을 찾아온다
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeMap, slide, solidAt, Flow, T, N, FREE, WALL, WET, G } from '../web/src/maps.js';
import { createGame, update, spawnEnemy } from '../web/src/logic.js';
import { STAGES, FOES } from '../web/src/data.js';

for (const s of STAGES) {
  test(`${s.name}: 시작 자리에서 석등과 장치까지 걸어서 닿는다`, () => {
    const m = makeMap(s.id), flow = new Flow(m), out = { x: 0, y: 0 }; assert.equal(solidAt(m, m.start.x, m.start.y), FREE); assert.ok(m.lamps.length >= 5, `석등 ${m.lamps.length}`);
    for (const o of [...m.lamps, ...m.devices]) {
      const p = { x: m.start.x, y: m.start.y, nudge: true }, to = { x: o.x, y: o.y + 12 }; flow.at = -1; flow.aim(to.x, to.y); let t = 0;
      for (; t < 60 && Math.hypot(p.x - to.x, p.y - to.y) > 16; t += 1 / 60) { flow.dir(p.x, p.y, out); slide(m, p, (out.x * 74) / 60, 0, 5); slide(m, p, 0, (out.y * 74) / 60, 5); }
      assert.ok(t < 60, `${o.kind || '석등'} ${o.x},${o.y} 에 못 닿음(${p.x | 0},${p.y | 0})`);
    }
  });
  test(`${s.name}: 걸을 수 있는 칸은 모두 이어지고 가장자리는 막혀 있다`, () => {
    const m = makeMap(s.id), open = m.solid.reduce((n, v) => n + (v === FREE), 0); assert.equal(m.open.length, open); assert.ok(open > N * N * 0.35, `빈칸 ${open}`);
    for (let i = 0; i < N; i++) for (const k of [i, (N - 1) * N + i, i * N, i * N + N - 1]) assert.notEqual(m.solid[k], FREE, `가장자리 ${k}`);
    for (const d of m.reeds) assert.equal(m.solid[d.r * N + d.c], FREE); for (const p of m.props) if (p.r >= 0 && p.c >= 0 && p.r < N && p.c < N) assert.equal(m.solid[p.r * N + p.c], WALL, p.k);
  });
  test(`${s.name}: 사방 여덟 쪽에서 온 적이 25초 안에 주인공에게 온다`, () => {
    const g = createGame({ seed: 2, stage: s.id, noSpawn: true }), p = g.player; g.weapons.length = 0; p.inv = 1e9;
    for (let i = 0; i < 8; i++) { const c = g.map.open.filter((k) => { const x = (k % N) * T + 8 - p.x, y = ((k / N) | 0) * T + 8 - p.y, d = Math.hypot(x, y); return d > 170 && d < 230 && Math.abs(Math.atan2(y, x) - (i - 3.5) * 0.785) < 0.39; }); if (!c.length) continue; const k = c[c.length >> 1], e = spawnEnemy(g, 'mouse', (k % N) * T + 8, ((k / N) | 0) * T + 8); e.hp = e.maxHp = 1e9; }
    const all = [...g.enemies], near = new Set(); assert.ok(all.length >= 5); for (let i = 0; i < 60 * 25; i++) { update(g, 1 / 60, {}); for (const e of all) if (Math.hypot(e.x - p.x, e.y - p.y) < 40) near.add(e); } assert.equal(near.size, all.length);
  });
}
test('물은 걷는 것만 막는다: 다리로 건너고, 나는 것과 헤엄치는 것은 바로 건넌다', () => {
  const m = makeMap('marsh'); assert.ok(m.solid.some((v) => v === WET)); assert.ok(m.ground.some((g, i) => g === G.PLANK && m.solid[i] === FREE)); const i = m.solid.indexOf(WET), o = { x: (i % N) * T - 6, y: ((i / N) | 0) * T + 8 }; if (solidAt(m, o.x, o.y) === FREE) { assert.ok(slide(m, o, 4, 0, 5)); assert.ok(!slide(m, o, 4, 0, 5, WET)); } assert.equal(FOES.frog.go, 'swim'); assert.equal(FOES.leafbat.go, 'fly');
});
test('같은 이름이면 늘 같은 땅이 나온다', () => { const a = makeMap('reeds'); assert.equal(makeMap('reeds'), a); assert.equal(a.solid.length, N * N); });
