// 움직임: 가만히·걷기·내달리기·맞음·쓰러짐과 적의 예고·뜀이 여러 장으로 이어지는지 찍힌 그림으로 본다
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sheet, shot, log, Fake } from './fake-canvas.mjs';
import { useSheet } from '../web/src/art.js';
import { View } from '../web/src/render.js';
import { createGame, update, spawnEnemy, hurtPlayer } from '../web/src/logic.js';
import { FOES } from '../web/src/data.js';

useSheet(sheet());
const open = (o = {}) => { const g = createGame({ seed: 3, noSpawn: true, ...o }), v = new View(new Fake(240, 200).getContext('2d')); g.weapons.length = 0; g.player.inv = 0; v.resize(240, 200); v.open(g); return [g, v]; };
const film = (g, v, name, sec, cmd = {}) => { const list = []; for (let i = 0; i < sec * 60; i++) { update(g, 1 / 60, cmd); g.events.length = 0; const s = shot(() => v.draw(g, 1 / 60), name); if (s.length) list.push(s[s.length - 1]); } return list; }, kinds = (l, f) => new Set(l.map(f)).size;

test('주인공: 가만히 있어도 두 장면이 번갈아 나오고 등불이 흔들린다', () => { const [g, v] = open(); assert.ok(kinds(film(g, v, 'keeper0', 2), (s) => s[1]) >= 2); assert.ok(kinds(film(g, v, 'lantern', 2), (s) => `${s[0]},${s[2]},${s[3]}`) >= 4); });
test('주인공: 걸음 넷이 이동 거리와 맞물려 돌고, 네 방향이 다르며, 멈추면 걸음도 멈춘다', () => {
  const [g, v] = open(), l = film(g, v, 'keeper0', 1, { x: 1, y: 0 }); assert.equal(kinds(l, (s) => s[1]), 4); assert.ok(l.every((s) => s[0] === 3)); for (const [c, col] of [[{ x: -1, y: 0 }, 2], [{ x: 0, y: 1 }, 0], [{ x: 0, y: -1 }, 1]]) assert.equal(film(g, v, 'keeper0', 0.3, c).pop()[0], col); const at = g.player.stride; film(g, v, 'keeper0', 0.5); assert.equal(g.player.stride, at);
});
test('주인공: 내달리면 몸이 늘어나고 잔상이 남으며, 맞으면 하얗게 튀고, 지면 등불을 떨군다', () => {
  const [g, v] = open(); update(g, 1 / 60, { x: 1, y: 0, dash: 1 }); let s = shot(() => v.draw(g, 1 / 60), 'keeper0'); assert.ok(s.some((q) => q[4] !== s[0][4] || q[5] !== s[0][5]) || s.length > 1); for (let i = 0; i < 4; i++) { update(g, 1 / 60, { x: 1, y: 0 }); s = shot(() => v.draw(g, 1 / 60), 'keeper0'); } assert.ok(s.length >= 3, `잔상 ${s.length}`); assert.ok(s.some((q) => q[6] < 1));
  const [h, w] = open(); hurtPlayer(h, 5, 'soot'); log.length = 0; w.draw(h, 1 / 60); assert.ok(log.some(([k, a, , fill]) => k === 'fill' && fill === '#ff3a5a')); h.player.hp = 1; h.player.inv = 0; hurtPlayer(h, 9, 'soot'); assert.ok(h.over); const end = []; for (let i = 0; i < 40; i++) end.push(shot(() => w.draw(h, 1 / 30), 'keeper0').pop()); assert.ok(kinds(end, (q) => q[1]) >= 2); assert.ok(kinds(end, (q) => q[3]) >= 4);
});
test('적 19종: 다가오는 동안 여러 장면과 높이가 이어진다', () => {
  for (const [id, f] of Object.entries(FOES)) { if (f.boss) continue; const [g, v] = open({ stage: 'marsh' }); g.player.inv = 1e9; const e = spawnEnemy(g, id, g.player.x + 70, g.player.y); e.hp = e.maxHp = 1e9; const l = film(g, v, id, 4), n = kinds(l, (s) => `${s[0]},${s[1]},${s[5]}`); assert.ok(n >= 4, `${f.name} 장면 ${n}`); }
});
test('덮치는 적: 먼저 웅크리고 분홍으로 깜빡인 다음 뛴다', () => { const [g, v] = open(); g.player.inv = 1e9; const e = spawnEnemy(g, 'scare', g.player.x + 50, g.player.y); e.hp = e.maxHp = 1e9; let told = 0, low = 99, high = 0; for (let i = 0; i < 60 * 8; i++) { update(g, 1 / 60, {}); g.events.length = 0; const s = shot(() => v.draw(g, 1 / 60), 'scare').pop(); if (!s) continue; if (e.st === 'tell') { told += 1 / 60; low = Math.min(low, s[5]); } if (e.st === 'leap') high = Math.max(high, 1); } assert.ok(told > 0.35, `예고 ${told}`); assert.ok(low < 16 * 0.85); assert.ok(high); });
test('멈춘 동안에는 그림이 흐르지 않는다', () => { const [g, v] = open({ stage: 'belfry' }); for (const id of ['soot', 'moth', 'haetae']) spawnEnemy(g, id, g.player.x + 40, g.player.y - 30); film(g, v, 'keeper0', 1, { x: 1, y: 0 }); const take = () => { log.length = 0; v.draw(g, 0); return JSON.stringify(log.map(([k, a, , f]) => [k, a, f])); }; for (let i = 0; i < 12; i++) take(); assert.equal(take(), take()); });
