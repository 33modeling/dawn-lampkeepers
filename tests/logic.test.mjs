// 규칙 시험: 무기·카드·진화·갈래·내달리기·석등·장치·적·우두머리·새벽·이어 하기
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SpatialGrid } from '../web/src/grid.js';
import { createGame, update, addXp, chooseOption, candidateOptions, rollChoices, openChest, evolvable, spawnEnemy, weaponStats, addPassive, addWeapon, damageEnemy, hurtPlayer, mulberry32, runReward, scoreOf, starsOf, rerollChoices, computeStats, lightLamp, useDevice, useSkill, ignite, snapshot, restore, foeScale, ENEMY_CAP, LAMP_FUEL, DASH_CD } from '../web/src/logic.js';
import { WEAPONS, PASSIVES, CHARACTERS, STAGES, FOES, KINDS, QUESTS, DEPTHS, BASE_WEAPON_IDS, MAX_WEAPONS, WEAPON_MAX_LEVEL, xpForLevel } from '../web/src/data.js';
import { autoPilot } from '../web/src/input.js';

const quiet = (o = {}) => createGame({ seed: 7, noSpawn: true, ...o });
const run = (g, sec, cmd = {}) => { for (let i = 0; i < Math.round(sec * 60) && !g.over; i++) { update(g, 1 / 60, typeof cmd === 'function' ? cmd(g) : cmd); while (g.choices) chooseOption(g, 0); } return g; };
const near = (g, type, dx = 40, dy = 0, hp = 1e6) => { const e = spawnEnemy(g, type, g.player.x + dx, g.player.y + dy); e.hp = e.maxHp = hp; return e; };
const only = (g, id, level = 1) => { g.weapons.length = 0; addWeapon(g, id); g.weapons[0].level = level; g.weapons[0].timer = 0; return g; };

test('자료: 무기 짝, 등불지기의 재주, 판의 적과 떼가 모두 있는 이름이다', () => {
  assert.equal(CHARACTERS.length, 5); assert.equal(STAGES.length, 3); assert.equal(BASE_WEAPON_IDS.length, 9);
  for (const [id, w] of Object.entries(WEAPONS)) { assert.ok(KINDS[w.tag], id); if (w.evolved) continue; assert.ok(PASSIVES[w.evo.passive], id); assert.ok(WEAPONS[w.evo.into].evolved, id); assert.equal(w.up.length, WEAPON_MAX_LEVEL - 1, id); }
  assert.equal(new Set(CHARACTERS.map((c) => c.skill.id)).size, 5); for (const c of CHARACTERS) assert.ok(WEAPONS[c.weapon]);
  for (const s of STAGES) { assert.equal(s.waves[0][0], 0); for (const [, m] of s.waves) for (const k in m) assert.ok(FOES[k], k); for (const [, shape, k] of s.rush) { assert.ok(['pack', 'ring', 'line', 'big'].includes(shape)); assert.ok(FOES[k], k); } assert.ok(FOES[s.boss].boss); assert.ok(s.bossAt < s.duration - 40); }
});

test('공간 격자: 찾은 결과가 하나씩 견준 것과 같다', () => {
  const rnd = mulberry32(3), pts = Array.from({ length: 1500 }, () => ({ x: (rnd() - 0.5) * 3000, y: (rnd() - 0.5) * 3000 })), grid = new SpatialGrid(64, 56, 56, 16); grid.build(pts, pts.length, 0, 0);
  for (let q = 0; q < 50; q++) { const x = (rnd() - 0.5) * 2000, y = (rnd() - 0.5) * 2000, r = 20 + rnd() * 150, got = new Set(); grid.query(x, y, r, (i) => { if (Math.hypot(pts[i].x - x, pts[i].y - y) <= r) got.add(i); return false; }); assert.deepEqual([...got].sort(), pts.map((p, i) => i).filter((i) => Math.hypot(pts[i].x - x, pts[i].y - y) <= r && Math.abs(pts[i].x) < 1792 && Math.abs(pts[i].y) < 1792).sort()); }
});

test('저절로 쏜 구슬이 적을 물리치고, 떨어진 별가루를 주우면 경험치가 오른다', () => {
  const g = quiet(); near(g, 'soot', 60, 0, 5); run(g, 2); assert.equal(g.kills, 1); assert.equal(g.enemies.length, 0); const q = g.gems[0]; if (q) { g.player.x = q.x; g.player.y = q.y; } run(g, 0.5); assert.ok(g.player.xp > 0);
});

test('무기 18종이 모두 적을 다치게 한다', () => {
  for (const id of Object.keys(WEAPONS)) { const g = only(quiet(), id, WEAPONS[id].evolved ? 1 : 3); for (let i = 0; i < 18; i++) near(g, 'soot', Math.cos(i) * (22 + i * 4), Math.sin(i) * (22 + i * 4)); g.player.inv = 1e9; run(g, 5, (q) => ({ x: Math.cos(q.t), y: Math.sin(q.t) })); assert.ok(g.damageDone > 30, `${id} ${g.damageDone}`); }
});

test('무기 단계: 단계마다 값이 쌓이고, 놋쇠 테·먹붓이 범위와 수를 늘린다', () => {
  const a = weaponStats('lamp', 1), b = weaponStats('lamp', 6); assert.deepEqual([a.amount, b.amount], [1, 3]); assert.ok(b.dmg > a.dmg && b.cd < a.cd && b.pierce > a.pierce);
  const g = quiet(); addPassive(g, 'brass'); addPassive(g, 'brush'); assert.ok(g.stats.area > 1.09); assert.equal(g.stats.amount, 1); assert.ok(addPassive(g, 'brush')); assert.ok(!addPassive(g, 'brush'), '먹붓은 두 단계까지');
});

test('같은 갈래 둘·셋: 타기, 느려짐, 표시, 내달리기 두 번, 재주 빨리 차기', () => {
  const kit = (ids) => { const g = quiet(); g.weapons.length = 0; ids.forEach((id) => addWeapon(g, id)); g.weapons.forEach((w) => { w.timer = 99; }); return g; }; let g = kit(['lamp', 'ember']), e = near(g, 'elite', 90);
  damageEnemy(g, e, 10, 0, 0, { tag: 'fire' }); assert.ok(e.burn > 0); const h = e.hp; run(g, 1.2); assert.ok(e.hp < h, '타는 동안 다친다');
  g = kit(['pine', 'salt']); e = near(g, 'elite', 90); damageEnemy(g, e, 10, 0, 0, { tag: 'wind' }); assert.ok(e.slow > 0); g = kit(['bell', 'charm']); e = near(g, 'elite', 90); damageEnemy(g, e, 10, 0, 0, { tag: 'light' }); const h1 = e.hp; damageEnemy(g, e, 10, 0, 0, { tag: 'light' }); assert.ok(Math.abs(h1 - e.hp - 12) < 1e-9, '표시된 적은 20% 더');
  assert.equal(kit(['pine', 'salt', 'kite']).player.maxDash, 2); assert.equal(kit(['pine', 'salt']).player.maxDash, 1);
  const m = (ids) => { const q = kit(ids); damageEnemy(q, near(q, 'soot', 90, 0, 1), 9); return q.player.meter; }; assert.ok(m(['bell', 'charm', 'firefly']) > m(['bell', 'charm']) * 1.3);
});

test('카드: 서로 다른 셋, 고르는 동안 시간이 멈추고, 밀린 레벨은 이어서 고른다', () => {
  const g = quiet({ meta: { reroll: 1 } }); addXp(g, xpForLevel(1)); assert.equal(g.player.level, 2); assert.equal(new Set(g.choices.map((o) => o.type + o.id)).size, 3); const t = g.t; update(g, 0.05); assert.equal(g.t, t); assert.ok(rerollChoices(g)); assert.ok(!rerollChoices(g));
  const o = g.choices[0]; chooseOption(g, 0); assert.equal(g.choices, null); assert.equal((o.type === 'weapon' ? g.weapons : g.passives).find((w) => w.id === o.id).level, o.level); addXp(g, xpForLevel(2) + xpForLevel(3) + 1); assert.equal(g.pending, 2); chooseOption(g, 0); assert.ok(g.choices); chooseOption(g, 1); assert.equal(g.choices, null);
});
test('카드: 칸이 차면 새것이 안 나오고, 모두 올리면 주먹밥과 엽전이 나온다', () => {
  const g = quiet(); for (const id of BASE_WEAPON_IDS.slice(1, MAX_WEAPONS)) addWeapon(g, id); assert.ok(!addWeapon(g, 'salt')); assert.ok(candidateOptions(g).every((o) => o.type !== 'weapon' || o.level > 1)); for (const w of g.weapons) w.level = WEAPON_MAX_LEVEL; for (const id of Object.keys(PASSIVES).slice(0, 6)) while (addPassive(g, id)); assert.deepEqual(rollChoices(g).map((o) => o.type), ['heal', 'coins']);
});
test('진화: 6단계 무기와 짝 장신구를 갖고 복주머니를 줍는다', () => {
  const g = quiet(); assert.deepEqual(openChest(g), { type: 'upgrade', id: 'lamp', level: 2 }); const w = g.weapons[0]; w.level = WEAPON_MAX_LEVEL; assert.equal(evolvable(g).length, 0); assert.equal(openChest(g).type, 'coins'); addPassive(g, 'wick'); g.pickups.push({ kind: 'chest', x: g.player.x + 4, y: g.player.y, t: 0 }); run(g, 0.5); assert.equal(w.id, 'halo'); assert.ok(!candidateOptions(g).some((o) => o.id === 'lamp' || o.id === 'halo'));
});

test('내달리기: 그동안 다치지 않고, 지나친 적을 비틀거리게 하며, 쉬었다가 다시 된다', () => {
  const g = quiet(); g.weapons.length = 0; computeStats(g); g.player.inv = 0; const e = near(g, 'soot', 14), cmd = { x: 1, y: 0, dash: 1 }, x0 = g.player.x; update(g, 1 / 60, cmd); assert.equal(cmd.dash, 0, '누름을 받아 갔다'); assert.equal(g.player.dashes, 0); run(g, 0.12, { x: 1, y: 0 }); assert.equal(g.hurts, 0); assert.ok(e.stun > 0); assert.ok(e.hp < 1e6); assert.ok(g.player.x - x0 > 30);
  const again = { x: 1, y: 0, dash: 1 }; update(g, 1 / 60, again); assert.equal(again.dash, 1, '쉬는 동안에는 안 나간다'); run(g, DASH_CD + 0.1); assert.equal(g.player.dashes, 1); const back = { x: 0, y: 0, dash: 1, aim: { x: -1, y: 0 } }, x1 = g.player.x; update(g, 1 / 60, back); run(g, 0.12); assert.ok(g.player.x < x1 - 20, '밀어 준 쪽으로 내달린다');
});

test('다치기: 잠깐 무적, 누빈 옷, 수호 부적, 응원', () => {
  const g = quiet(); g.player.inv = 0; const h = g.player.hp; assert.ok(hurtPlayer(g, 10, 'soot')); assert.ok(!hurtPlayer(g, 10, 'soot')); assert.equal(h - g.player.hp, 10); const a = quiet({ meta: { armor: 3 } }); a.player.inv = 0; const h2 = a.player.hp; hurtPlayer(a, 10, 'soot'); assert.equal(h2 - a.player.hp, 7);
  const r = quiet({ meta: { revive: 1 } }); r.player.inv = 0; r.player.hp = 1; hurtPlayer(r, 9, 'soot'); assert.ok(!r.over); assert.equal(r.player.hp, r.player.maxHp / 2); r.player.inv = 0; r.player.hp = 1; hurtPlayer(r, 9, 'mouse'); assert.ok(r.over && !r.won); assert.equal(r.why, 'mouse'); assert.ok(quiet({ cheer: 2 }).player.maxHp > quiet().player.maxHp);
});

test('석등: 곁에 서면 켜지고, 둘레의 적이 느려지며 다치고, 시간이 지나면 꺼진다', () => {
  const g = quiet(); g.weapons.length = 0; const l = g.lamps[0]; g.player.x = l.x; g.player.y = l.y + 14; g.player.hp = 40; run(g, 1.1); assert.ok(l.fuel > 0 && l.first); assert.equal(g.lit, 1); assert.ok(g.player.hp > 45); const e = spawnEnemy(g, 'soot', l.x + 30, l.y); e.hp = e.maxHp = 1e6; g.player.inv = 1e9; run(g, 1); assert.ok(e.lamp > 0); assert.ok(e.hp < 1e6); run(g, LAMP_FUEL); assert.equal(l.fuel, 0); assert.ok(!lightLamp(g, l), '꺼진 뒤 잠깐은 못 켠다');
});
test('석등을 모두 켜 두면 복주머니가 한 번 나온다', () => { const g = quiet(); for (const l of g.lamps) lightLamp(g, l); assert.ok(g.feast); assert.equal(g.pickups.filter((u) => u.kind === 'chest').length, 1); });
test('두꺼비 석상은 물가의 적을 밀어내고, 종각은 둘레의 적을 멈추고 탄을 지운다', () => {
  let g = quiet({ stage: 'marsh' }), v = g.devices.find((d) => d.kind === 'toad'); g.player.x = v.x; g.player.y = v.y + 10; const i = g.map.shore.findIndex((d, k) => d === 1 && Math.hypot((k % 72) * 16 - v.x, ((k / 72) | 0) * 16 - v.y) < 120), e = spawnEnemy(g, 'soot', (i % 72) * 16 + 8, ((i / 72) | 0) * 16 + 8); e.hp = e.maxHp = 1e6; useDevice(g, v); assert.ok(e.hp < 1e6); assert.ok(v.cool > 0);
  g = quiet({ stage: 'belfry' }); v = g.devices.find((d) => d.kind === 'belfry'); g.player.x = v.x; g.player.y = v.y + 12; const q = near(g, 'haetae', 60); g.darts.push({ x: 0, y: 0 }); useDevice(g, v); assert.ok(q.stun > 2); assert.equal(g.darts.length, 0);
});
test('갈대에 불이 붙어 옆으로 번지고 적을 태운다', () => { const g = quiet(), d = g.map.reeds.find((r) => g.map.reeds.filter((q) => Math.hypot(q.x - r.x, q.y - r.y) < 34).length > 5); g.player.x = d.x - 120; g.player.y = d.y; ignite(g, d.x, d.y, 4); const e = spawnEnemy(g, 'elite', d.x, d.y); e.hp = e.maxHp = 1e6; e.stun = 9; g.weapons.length = 0; g.player.inv = 1e9; run(g, 3); assert.ok(g.reeds.filter((r) => r.st > 1).length > 3, '번졌다'); assert.ok(e.hp < 1e6); });

test('재주 다섯: 물리친 만큼 차고, 쓰면 효과가 난다', () => {
  for (const c of CHARACTERS) { const g = quiet({ character: c.id }); g.weapons.length = 0; for (let i = 0; i < 10; i++) near(g, 'soot', Math.cos(i) * 40, Math.sin(i) * 40); update(g, 1 / 60); assert.ok(!useSkill(g), '차기 전에는 안 나간다'); g.player.meter = 1; assert.ok(useSkill(g)); assert.equal(g.player.meter, 0); run(g, 3.6, { x: 1, y: 0 }); assert.ok(g.damageDone > 100 || g.enemies.some((e) => e.stun > 0), `${c.name} ${g.damageDone}`); }
});

test('적 19종: 제 방식으로 다가와 해를 끼친다', () => {
  for (const [id, f] of Object.entries(FOES)) {
    if (f.boss) continue; const g = quiet({ stage: id === 'frog' || id === 'snake' ? 'marsh' : 'belfry' }); g.weapons.length = 0; g.player.hp = g.player.maxHp = 1e6; if (id === 'snuff') lightLamp(g, g.lamps[0]);
    for (let i = 0; i < 4; i++) { const a = i * 1.57, e = spawnEnemy(g, id, g.player.x + Math.cos(a) * 62, g.player.y + Math.sin(a) * 62); if (e) e.hp = e.maxHp = 1e6; } const had = g.lamps[0].fuel; run(g, 26); assert.ok(g.enemies.every((e) => Number.isFinite(e.x + e.y + e.hp)), id); assert.ok(id === 'snuff' ? g.lamps[0].fuel < had - 27 || g.hurts > 0 : g.hurts > 0, `${f.name} 다치게 한 수 ${g.hurts}`);
  }
});
test('돌 해태는 앞에서 덜 다치고, 이끼 방울은 셋으로 갈라지며, 꺼진 초롱을 물리치면 석등이 밝아진다', () => {
  const g = quiet(), h = near(g, 'haetae', 80); h.a = Math.PI; damageEnemy(g, h, 100, 10, 0); assert.equal(Math.round(1e6 - h.hp), 25); damageEnemy(g, h, 100, -10, 0); assert.equal(Math.round(1e6 - h.hp), 125); const b = near(g, 'bigmoss', 60, 0, 1); damageEnemy(g, b, 5); assert.equal(g.enemies.filter((e) => e.type === 'moss').length, 3);
  lightLamp(g, g.lamps[0]); g.lamps[0].fuel = 10; const s = spawnEnemy(g, 'snuff', g.lamps[0].x + 40, g.lamps[0].y); damageEnemy(g, s, 1e4); assert.equal(g.lamps[0].fuel, 26);
});

test('우두머리 셋: 여러 공격을 번갈아 쓰고, 쓰러뜨릴 수 있다', () => {
  for (const st of STAGES) {
    const g = createGame({ seed: 5, stage: st.id, noSpawn: true, meta: { might: 5, maxHp: 5, armor: 3 } }), R = mulberry32(4), seen = new Set(); for (const id of ['bell', 'firefly', 'charm', 'kite', 'pine']) addWeapon(g, id); for (const w of g.weapons) w.level = WEAPON_MAX_LEVEL; g.t = st.bossAt; g.boss = spawnEnemy(g, st.boss, g.player.x, g.player.y - 100); g.bossSpawned = true; g.boss.hp = g.boss.maxHp = 60000; g.duration = 9e9; let veiled = 0;
    for (let i = 0; i < 60 * 200 && g.boss; i++) { seen.add(g.boss.st); if (i > 60 * 70 && seen.size >= 5 && (veiled || st.boss !== 'gloom')) g.boss.hp = Math.min(g.boss.hp, 300); if (g.boss.veil) veiled = 1; g.player.hp = g.player.maxHp; update(g, 1 / 60, autoPilot(g, { random: R })); while (g.choices) chooseOption(g, 0); g.events.length = 0; }
    assert.ok(g.bossKilled, `${st.boss} ${Math.round(g.boss?.hp)}`); assert.ok(seen.size >= 5, `${st.boss} ${[...seen]}`); if (st.boss === 'gloom') assert.ok(veiled, '장막'); assert.ok(g.pickups.some((u) => u.kind === 'chest') || g.weapons.some((w) => WEAPONS[w.id].evolved) || g.coins > 0);
  }
});
test('그믐 주인의 장막: 다치지 않다가 석등을 켜면 걷히고 빈틈이 생긴다', () => { const g = quiet({ stage: 'belfry' }), b = spawnEnemy(g, 'gloom', g.player.x, g.player.y - 90); g.boss = b; g.bossSpawned = true; b.veil = 1; const h = b.hp; damageEnemy(g, b, 500); assert.equal(b.hp, h); lightLamp(g, g.lamps[2]); assert.ok(!b.veil && b.open > 0); damageEnemy(g, b, 500); assert.equal(Math.round(h - b.hp), 1000, '빈틈에는 두 배'); });

test('새벽: 시간이 차면 이기고, 우두머리가 남으면 20초 더 버틴다', () => {
  let g = quiet({ duration: 3 }); run(g, 4); assert.ok(g.over && g.won); assert.equal(starsOf(g), 1); g = quiet({ duration: 3 }); g.boss = spawnEnemy(g, 'crow', g.player.x, g.player.y - 100); g.bossSpawned = true; g.boss.hp = g.boss.maxHp = 1e9; g.player.hp = g.player.maxHp = 1e9; run(g, 10); assert.ok(!g.over); assert.ok(g.late > 6); run(g, 15); assert.ok(g.won); assert.equal(starsOf(g), 1);
  const w = quiet({ duration: 2 }); for (const l of w.lamps) l.first = true; w.bossKilled = true; run(w, 3); assert.equal(starsOf(w), 3); assert.ok(scoreOf(w) > 5000); assert.ok(runReward(w) >= 100);
});
test('새벽과 마지막 상처가 겹치면 먼저 일어난 쪽으로 끝난다', () => { const g = quiet({ duration: 1 }); g.t = 1 - 1 / 120; g.player.inv = 0; g.player.hp = 1; hurtPlayer(g, 5, 'soot'); assert.ok(g.over && !g.won); update(g, 1 / 60); assert.ok(!g.won); });

test('부탁: 여섯 가지가 돌아가며 나오고 이루면 엽전과 별가루를 준다', () => {
  const g = createGame({ seed: 3 }); g.player.inv = 1e9; const kinds = new Set(); let done = 0; for (let i = 0; i < 60 * 240; i++) { update(g, 1 / 60, autoPilot(g)); while (g.choices) chooseOption(g, 0); for (const e of g.events) if (e.type === 'quest') { if (e.kind) kinds.add(e.kind); if (e.done) done++; } g.events.length = 0; if (g.boss) g.boss.dead = true; } assert.ok(kinds.size >= 3, [...kinds].join()); assert.ok(done >= 3); for (const k of kinds) assert.ok(QUESTS[k]);
});

test('이어 하기: 남긴 판을 되살리면 시간·무기·석등·레벨이 그대로다', () => {
  const g = run(createGame({ seed: 4, stage: 'marsh', character: 'haesol', meta: { maxHp: 2 } }), 45, (q) => autoPilot(q)), s = JSON.parse(JSON.stringify(snapshot(g))), h = restore(s, { meta: { maxHp: 2 } });
  assert.ok(JSON.stringify(s).length < 2000); assert.ok(Math.abs(h.t - g.t) < 0.02); assert.deepEqual(h.weapons.map((w) => [w.id, w.level]), g.weapons.map((w) => [w.id, w.level])); assert.deepEqual(h.passives, g.passives); assert.equal(h.player.level, g.player.level); assert.equal(h.kills, g.kills); assert.equal(h.lamps.filter((l) => l.first).length, g.lamps.filter((l) => l.first).length); assert.equal(h.rushIdx, g.rushIdx); assert.ok(h.player.inv > 1); run(h, 5, (q) => autoPilot(q)); assert.ok(h.enemies.length > 0);
  const b = createGame({ seed: 4 }); b.t = 240; b.boss = spawnEnemy(b, 'crow', b.player.x, b.player.y - 90); b.bossSpawned = true; b.boss.hp *= 0.4; const c = restore(JSON.parse(JSON.stringify(snapshot(b)))); assert.ok(Math.abs(c.boss.hp / c.boss.maxHp - 0.4) < 0.01); g.over = true; assert.equal(snapshot(g), null);
});
test('같은 씨앗과 같은 조작이면 결과가 같다', () => { const go = () => { const g = createGame({ seed: 9, stage: 'belfry' }), R = mulberry32(2); run(g, 30, (q) => autoPilot(q, { random: R })); return [g.kills, g.player.x.toFixed(3), g.player.hp, g.enemies.length]; }; assert.deepEqual(go(), go()); });
test('깊은 밤은 단계마다 세지고, 응원은 덜 다치게 한다', () => { let last = 0; DEPTHS.forEach((_, depth) => { const k = foeScale(quiet({ depth })); assert.ok(k.hp >= last); last = k.hp; }); assert.ok(foeScale(quiet({ cheer: 3 })).dmg < foeScale(quiet()).dmg); });

test('적이 가득해도 한 걸음 계산이 8ms 안이고 수가 끝없이 늘지 않는다', () => {
  const g = quiet(); g.player.inv = 1e9; for (const id of ['pine', 'bell', 'kite', 'firefly', 'charm']) addWeapon(g, id); for (let i = 0; i < 400; i++) spawnEnemy(g, 'soot', g.player.x + Math.cos(i * 2.4) * (30 + i * 0.8), g.player.y + Math.sin(i * 2.4) * (30 + i * 0.8)); assert.equal(g.enemies.length, ENEMY_CAP); for (const e of g.enemies) e.hp = e.maxHp = 1e9; run(g, 0.5); const t = process.cpuUsage().user; for (let i = 0; i < 120; i++) update(g, 1 / 60); const ms = (process.cpuUsage().user - t) / 120000; console.log(`  적 ${ENEMY_CAP}마리 한 걸음 ${ms.toFixed(2)}ms`); assert.ok(ms < 8);
});
