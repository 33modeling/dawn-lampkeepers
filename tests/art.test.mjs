// 그림: 이름과 네모가 묶음에 맞고 용량이 정한 만큼이며, 그림을 못 읽어도 모든 것을 그린다
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { sheet, log, Fake } from './fake-canvas.mjs';
import { MAP, SIZE } from '../web/src/art-map.js';
import { FOES, WEAPONS, PASSIVES, CHARACTERS, STAGES, META_UPGRADES } from '../web/src/data.js';
import { makeMap, PROP } from '../web/src/maps.js';
import { createGame, update, chooseOption, spawnEnemy, addWeapon, mulberry32 } from '../web/src/logic.js';
import { autoPilot } from '../web/src/input.js';

const web = new URL('../web/', import.meta.url).pathname, files = (d) => readdirSync(d).flatMap((f) => (statSync(d + f).isDirectory() ? files(`${d}${f}/`) : [d + f])), read = (f) => readFileSync(web + f, 'utf8');
function dims(file) { const b = readFileSync(web + file), k = b.toString('latin1', 12, 16); if (k === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)]; if (k === 'VP8L') { const n = b.readUInt32LE(21); return [1 + (n & 0x3fff), 1 + ((n >> 14) & 0x3fff)]; } return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; }

test('묶음의 크기가 자리표와 같고 네모가 모두 그 안에 있다', () => {
  assert.deepEqual(dims('art/lamp.webp'), SIZE); for (const [k, [x, y, w, h, c, r]] of Object.entries(MAP)) assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && c > 0 && r > 0 && x + w * c <= SIZE[0] && y + h * r <= SIZE[1], k);
});
test('등불지기·적·무기·장신구·강화·땅 물건이 모두 그림을 갖고 있다', () => {
  const need = new Set(); for (const c of CHARACTERS) need.add(`keeper${c.art}`); for (const [k, f] of Object.entries(FOES)) if (!f.boss) need.add(k); for (const k of ['crow', 'dive', 'serpent', 'segment', 'gloom', 'hand']) need.add(k); for (const w of Object.values(WEAPONS)) if (w.shot) need.add(w.shot);
  const ui = read('src/ui.js') + read('src/render.js'); for (const m of ui.matchAll(/(?:spr|squash)\(ctx, '([a-z0-9A-Z]+)'/g)) need.add(m[1]); for (const s of STAGES) { const m = makeMap(s.id); for (const p of m.props) need.add(p.k); for (const d of m.decals) need.add(d.k); }
  for (const k of [...Object.keys(WEAPONS), ...Object.keys(PASSIVES), ...META_UPGRADES.map((u) => u.icon)]) need.add(MAP[`i_${k}`] ? `i_${k}` : k); assert.deepEqual([...need].filter((k) => !MAP[k] && !(k === 'coins' && MAP.coin)), []); assert.ok(Object.keys(PROP).length > 30);
});
test('움직이는 것은 네 방향·네 걸음 이상의 장면을 갖는다', () => { for (const c of CHARACTERS) { const m = MAP[`keeper${c.art}`]; assert.ok(m[4] >= 4 && m[5] >= 7, c.name); } for (const [k, f] of Object.entries(FOES)) if (!f.boss) assert.ok(MAP[k][4] * MAP[k][5] >= 8, `${f.name} ${MAP[k][4]}×${MAP[k][5]}`); });

test('웹 폴더: 그림 한 장, 모두 0.4MB 안, 바깥 주소를 부르지 않고 출처를 적었다', () => {
  const list = files(web), art = list.filter((f) => /\.(webp|png|jpe?g|gif)$/.test(f)); assert.equal(art.length, 1); assert.ok(statSync(art[0]).size < 120 * 1024); assert.ok(list.reduce((n, f) => n + statSync(f).size, 0) < 400 * 1024); for (const f of list.filter((q) => /\.(js|css|html)$/.test(q))) assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(readFileSync(f, 'utf8')), f);
  const lic = read('art/LICENSE.txt'); for (const w of ['CC0', 'Ninja Adventure', 'Pixel-boy', 'sparklinlabs/superpowers-asset-packs']) assert.ok(lic.includes(w), w);
});

const tour = async (art) => {
  const A = await import('../web/src/art.js'), { View } = await import('../web/src/render.js'); if (art) A.useSheet(sheet()); assert.equal(A.hasArt(), art);
  for (const s of STAGES) {
    const g = createGame({ seed: 6, stage: s.id, character: CHARACTERS[STAGES.indexOf(s) + 1].id, meta: { might: 5, maxHp: 5 } }), cv = new Fake(240, 160), v = new View(cv.getContext('2d')), R = mulberry32(3); v.resize(240, 160); v.open(g); for (const id of ['ember', 'firefly', 'charm', 'salt', 'poker']) addWeapon(g, id); let i = 0; g.player.hp = g.player.maxHp = 1e6;
    const show = () => { log.length = 0; v.draw(g, 1 / 60); assert.ok(log.length > 60, `${s.name} ${g.t}`); };
    for (const type of Object.keys(FOES)) if (!FOES[type].boss) spawnEnemy(g, type, g.player.x + ((i++ % 7) - 3) * 28, g.player.y - 44 + ((i / 7) | 0) * 22); const beat = (n) => { for (let q = 0; q < n * 60 && !g.over; q++) { g.player.hp = g.player.maxHp; update(g, 1 / 60, autoPilot(g, { random: R })); while (g.choices) chooseOption(g, 0); g.events.length = 0; if (q % 11 === 0) show(); } };
    beat(12); for (const w of g.weapons) if (WEAPONS[w.id].evo) { w.id = WEAPONS[w.id].evo.into; w.level = 1; } g.player.meter = 1; beat(4); g.boss = spawnEnemy(g, s.boss, g.player.x, g.player.y - 90); g.bossSpawned = true; g.boss.hp = g.boss.maxHp = 1e8; beat(30); v.warn = { a: 1, t: 1 }; show(); v.warn = { a: null, t: 1 }; show(); g.boss.hp = 1; beat(3); g.over = true; for (const won of [true, false]) { g.won = won; v.end = 0; for (let q = 0; q < 30; q++) v.draw(g, 0.08); }
  }
};
test('그림을 못 읽어도 세 판의 땅·적·무기·우두머리·끝 장면을 모두 그린다', () => tour(false));
test('그림이 오면 같은 장면에서 그림 밖을 읽거나 없는 이름을 부르지 않는다', () => tour(true));
