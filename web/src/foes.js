// 적과 우두머리의 움직임. 모든 큰 공격은 예고(tell)로 시작하고, 끝나면 빈틈이 있다.
// V 에 이번 걸음의 빠르기를 적으면 logic.js 가 벽·밀림을 더해 옮긴다.
import { FOES } from './data.js';
import { solidAt, SIZE, WALL, FREE, T, N } from './maps.js';
import { emit, spawnEnemy, spawnSpot, hurtPlayer, damageEnemy, around, ignite, heal } from './logic.js';

const TAU = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), D = { x: 0, y: 0 };
const turn = (a, b, k) => a + clamp(Math.atan2(Math.sin(b - a), Math.cos(b - a)), -k, k);
const to = (e, st, k) => { e.st = st; e.k = k; e.k0 = k; };
const fast = (g) => (g.depth >= 3 ? 1.2 : 1);

// 탄. 나무와 바위에 막힌다(ghost 는 안 막힌다)
export function dart(g, x, y, a, sp, dmg, more) { if (g.darts.length < 240) g.darts.push({ x, y, vx: Math.cos(a) * sp * fast(g), vy: Math.sin(a) * sp * fast(g), r: 3, dmg, life: 4.5, t: 0, kind: 'dark', ...more }); }
// 위험한 자리. circle 은 delay 뒤에 한 번 터지고, line 은 줄, ring 은 퍼지는 고리, puddle 은 밟으면 느려진다
export function hazard(g, kind, more) { const h = { kind, t: 0, life: 0.2, delay: 0.8, dmg: 10, ...more }; h.wait = h.delay; g.hazards.push(h); return h; }
export function blast(g, x, y, r, dmg, own) { hazardHit(g, { kind: 'circle', x, y, r, dmg }); around(g, x, y, r, (e) => { if (e !== own) { const a = Math.atan2(e.y - y, e.x - x); damageEnemy(g, e, 42 + g.t * 0.2, Math.cos(a) * 140, Math.sin(a) * 140, { raw: true, src: '숯불 폭발' }); } }); ignite(g, x, y, r * 0.8); g.fx.push({ type: 'boom', x, y, r, t: 0, life: 0.36 }); emit(g, 'pop', { big: true }); }
function hazardHit(g, h) {
  const p = g.player; let hit = false;
  if (h.kind === 'circle') hit = Math.hypot(p.x - h.x, (p.y - h.y) * 1.1) < h.r + p.r * 0.4;
  else if (h.kind === 'line') { const c = Math.cos(h.a), s = Math.sin(h.a), dx = p.x - h.x, dy = p.y - h.y, u = dx * c + dy * s, v = -dx * s + dy * c; hit = u > -4 && u < h.len + 4 && Math.abs(v) < h.w / 2 + p.r * 0.4; }
  if (hit) hurtPlayer(g, h.dmg, h.why || 'blast'); return hit;
}
export function stepHazards(g, dt) {
  const H = g.hazards, p = g.player;
  for (let i = H.length - 1; i >= 0; i--) {
    const h = H[i]; if (h.follow && h.follow.dead) { H.splice(i, 1); continue; } if (h.delay > 0) { h.delay -= dt; if (h.track && h.delay > h.track) { h.x += (p.x - h.x) * Math.min(1, dt * 7); h.y += (p.y - h.y) * Math.min(1, dt * 7); } if (h.delay <= 0) { if (h.kind === 'circle' || h.kind === 'line') { if (!h.mute) hazardHit(g, h); g.fx.push({ type: h.kind === 'line' ? 'rip' : h.fx || 'slam', x: h.x, y: h.y, r: h.r, a: h.a, len: h.len, w: h.w, t: 0, life: 0.34 }); emit(g, 'slam', { x: h.x, y: h.y, r: h.r || 14 }); if (h.puddle) hazard(g, 'puddle', { x: h.x, y: h.y, r: h.puddle, delay: 0, life: 5 }); } } continue; }
    h.t += dt; if (h.kind === 'ring') { const r0 = h.r; h.r += h.sp * dt; const d = Math.hypot(p.x - h.x, p.y - h.y); let gapped = false; if (h.gap != null) { const a = Math.atan2(p.y - h.y, p.x - h.x); gapped = Math.abs(Math.atan2(Math.sin(a - h.gap), Math.cos(a - h.gap))) < 0.5; } if (!gapped && d > r0 - 4 && d < h.r + 4) hurtPlayer(g, h.dmg, h.why); if (h.r > h.max) H.splice(i, 1); continue; }
    if (h.kind === 'puddle' && p.fly <= 0 && Math.hypot(p.x - h.x, (p.y - h.y) * 1.4) < h.r) p.slow = 0.15; if (h.t >= h.life) H.splice(i, 1);
  }
}
export function stepDarts(g, dt) {
  const L = g.darts, p = g.player;
  for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; q.t += dt; q.life -= dt; if (q.curve) { const a = Math.atan2(q.vy, q.vx) + q.curve * dt, s = Math.hypot(q.vx, q.vy); q.vx = Math.cos(a) * s; q.vy = Math.sin(a) * s; } q.x += q.vx * dt; q.y += q.vy * dt; let gone = q.life <= 0; if (!gone && !q.ghost && solidAt(g.map, q.x, q.y + 3) === WALL) { gone = true; g.fx.push({ type: 'clink', x: q.x, y: q.y, t: 0, life: 0.18 }); } if (!gone && p.fly <= 0 && Math.hypot(p.x - q.x, p.y - 4 - q.y) < p.r + q.r - 1.5) { if (p.inv > 0) { if (p.dashT > 0) gone = false; } else { hurtPlayer(g, q.dmg, q.why || 'dart'); gone = true; } } if (gone) { if (q.puddle) hazard(g, 'puddle', { x: q.x, y: q.y + 3, r: q.puddle, delay: 0, life: 4.5 }); L[i] = L[L.length - 1]; L.pop(); } }
}

// 주인공 쪽으로(막힌 곳은 돌아서). sp 배
function chase(g, e, V, k = 1, d, dx, dy) { if (e.go === 'fly') { V.x = (dx / d) * e.sp * k; V.y = (dy / d) * e.sp * k; return; } (e.pass ? g.swim : g.flow).dir(e.x, e.y, D); V.x = D.x * e.sp * k; V.y = D.y * e.sp * k; }
const clear = (g, e) => g.flow.clear(e.x, e.y, g.player.x, g.player.y);
// 숨을 자리: 주인공에게서 r 점 떨어진 걸을 수 있는 곳
function near(g, r0, r1) { const p = g.player; for (let i = 0; i < 14; i++) { const a = g.rng() * TAU, r = r0 + g.rng() * (r1 - r0), x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r; if (solidAt(g.map, x, y) === FREE && solidAt(g.map, x + 5, y) === FREE && solidAt(g.map, x - 5, y) === FREE && g.flow.far(x, y) < 400) return { x, y }; } return null; }

const MOVE = {
  soot(g, e, dt, d, dx, dy, V) { chase(g, e, V, 0.72 + 0.4 * Math.max(0, Math.sin(e.age * 6 + e.ph)), d, dx, dy); },
  moss(g, e, dt, d, dx, dy, V) { chase(g, e, V, 0.6 + 0.6 * Math.max(0, Math.sin(e.age * 7 + e.ph)), d, dx, dy); },
  bigmoss(g, e, dt, d, dx, dy, V) { chase(g, e, V, 0.4 + 0.9 * Math.max(0, Math.sin(e.age * 4 + e.ph)), d, dx, dy); },
  mouse(g, e, dt, d, dx, dy, V) { chase(g, e, V, 1, d, dx, dy); const w = Math.sin(e.age * 7 + e.ph) * 0.55, x = V.x; V.x -= V.y * w; V.y += x * w; },
  leafbat(g, e, dt, d, dx, dy, V) { chase(g, e, V, 1, d, dx, dy); const w = Math.sin(e.age * 4 + e.ph) * 0.9, x = V.x; V.x -= V.y * w; V.y += x * w; },
  scare(g, e, dt, d, dx, dy, V) {
    if (e.st === 'go' && e.age < 0.1 && d > 90) { to(e, 'hide', 0); }
    if (e.st === 'hide') { e.quiet = d > 30; if (d < 66 || e.age > 14) { e.quiet = false; if (d < 90 && clear(g, e)) to(e, 'tell', 0.55); else to(e, 'go', 0); } return; }
    if (e.st === 'tell') { e.a = Math.atan2(dy, dx); if ((e.k -= dt) <= 0) to(e, 'leap', 0.42); return; }
    if (e.st === 'leap') { V.x = Math.cos(e.a) * 165; V.y = Math.sin(e.a) * 165; if ((e.k -= dt) <= 0 || e.wall) { to(e, 'rest', 1.1); e.open = 1.1; } return; }
    if (e.st === 'rest') { if ((e.k -= dt) <= 0) { to(e, 'go', 0); e.cd = 1.6; } return; }
    chase(g, e, V, 1, d, dx, dy); if ((e.cd -= dt) <= 0 && d < 62 && clear(g, e)) to(e, 'tell', 0.55);
  },
  coal(g, e, dt, d, dx, dy, V) { if (e.st === 'fuse') { if (!e.told) { e.told = hazard(g, 'circle', { x: e.x, y: e.y, r: 25, delay: 0.95, mute: 1, follow: e, dmg: 0, fx: 'none' }); } if ((e.k -= dt) <= 0) { const { x, y } = e; e.dead = true; g.kills++; blast(g, x, y, 25, e.dmg, e); } return; } chase(g, e, V, 1, d, dx, dy); if (d < 25) to(e, 'fuse', 0.95); },
  mistgob(g, e, dt, d, dx, dy, V) {
    if (e.st === 'fade') { if ((e.k -= dt) <= 0) { const s = near(g, 38, 62); if (s) { e.x = s.x; e.y = s.y; } to(e, 'appear', 0.6); hazard(g, 'circle', { x: e.x, y: e.y, r: 9, delay: 0.6, mute: 1, dmg: 0, follow: e, fx: 'none', soft: 1 }); } return; }
    if (e.st === 'appear') { if ((e.k -= dt) <= 0) { to(e, 'rush', 0.65); e.a = Math.atan2(dy, dx); } return; }
    if (e.st === 'rush') { chase(g, e, V, 2.6, d, dx, dy); if ((e.k -= dt) <= 0) { to(e, 'go', 0); e.cd = 3.2 + g.rng() * 2; } return; }
    chase(g, e, V, 1, d, dx, dy); if ((e.cd -= dt) <= 0 && d > 46 && d < 200) to(e, 'fade', 0.4);
  },
  frog(g, e, dt, d, dx, dy, V) { if (e.st === 'hop') { V.x = e.hx; V.y = e.hy; e.air = e.k > 0.06; if ((e.k -= dt) <= 0) { e.air = false; to(e, 'go', 0); e.cd = 0.55 + g.rng() * 0.5; } return; } if ((e.cd -= dt) <= 0) { chase(g, e, V, 1, d, dx, dy); const a = Math.atan2(V.y, V.x) + (g.rng() - 0.5) * 0.7; e.hx = Math.cos(a) * e.sp; e.hy = Math.sin(a) * e.sp; to(e, 'hop', 0.4); V.x = V.y = 0; } },
  snake(g, e, dt, d, dx, dy, V) {
    const c = Math.floor(e.x / T), r = Math.floor(e.y / T), wet = g.map.solid[r * N + c] === 2; if (e.st === 'tell') { if ((e.k -= dt) <= 0) { dart(g, e.x, e.y - 5, Math.atan2(dy - 4, dx), 78, e.dmg, { r: 4, puddle: 15, why: 'snake', kind: 'spit' }); emit(g, 'spit'); to(e, 'go', 0); e.cd = 3.4; } return; }
    chase(g, e, V, wet ? 1.7 : 1, d, dx, dy); const w = Math.sin(e.age * 6 + e.ph) * 0.4, x = V.x; V.x -= V.y * w; V.y += x * w; if ((e.cd -= dt) <= 0 && d < 112 && d > 26) to(e, 'tell', 0.6);
  },
  snuff(g, e, dt, d, dx, dy, V) { let best = null, bd = 330; for (const l of g.lamps) if (l.fuel > 0) { const q = Math.hypot(l.x - e.x, l.y - e.y); if (q < bd) { bd = q; best = l; } } if (best && !(d < 30)) { if (bd < 17) { best.fuel = Math.max(0.01, best.fuel - 11 * dt); e.eat = 0.2; if (g.rng() < dt * 6) g.fx.push({ type: 'wisp', x: best.x, y: best.y - 14, tx: e.x, ty: e.y - 6, t: 0, life: 0.4 }); return; } V.x = ((best.x - e.x) / bd) * e.sp * 1.15; V.y = ((best.y - e.y) / bd) * e.sp * 1.15; if (e.wall) { V.x += -V.y * 1.2 * (e.id % 2 ? 1 : -1); } return; } chase(g, e, V, 1, d, dx, dy); },
  eyebud(g, e, dt, d, dx, dy, V) {
    if (e.st === 'tell') { if ((e.k -= dt) <= 0) { const a = Math.atan2(dy - 4, dx), n = g.stage.id === 'reeds' ? 3 : g.depth >= 3 ? 5 : 3; for (let i = 0; i < n; i++) dart(g, e.x, e.y - 5, a + (i - (n - 1) / 2) * 0.24, 66, e.dmg, { why: 'eyebud' }); emit(g, 'spit'); to(e, 'go', 0); e.cd = 3 + g.rng(); } return; }
    if (d > 104 || !clear(g, e)) chase(g, e, V, 1, d, dx, dy); else if (d < 72) { V.x = (-dx / d) * e.sp; V.y = (-dy / d) * e.sp; } else { const s = e.id % 2 ? 1 : -1; V.x = (-dy / d) * e.sp * 0.6 * s; V.y = (dx / d) * e.sp * 0.6 * s; if (e.wall) e.id++; } if ((e.cd -= dt) <= 0 && d < 130 && clear(g, e)) to(e, 'tell', 0.7);
  },
  moth(g, e, dt, d, dx, dy, V) {
    if (e.st === 'tell') { if (!e.told) { e.a = Math.atan2(dy, dx); e.told = 1; hazard(g, 'line', { x: e.x, y: e.y, a: e.a, len: 116, w: 9, delay: 0.55, mute: 1, follow: e, dmg: 0 }); } if ((e.k -= dt) <= 0) { e.told = 0; to(e, 'swoop', 0.62); } return; }
    if (e.st === 'swoop') { V.x = Math.cos(e.a) * 188; V.y = Math.sin(e.a) * 188; if ((e.k -= dt) <= 0) { to(e, 'go', 0); e.cd = 2.2 + g.rng() * 1.6; } return; }
    const s = e.id % 2 ? 1 : -1, k = clamp((d - 74) / 40, -1, 1); V.x = ((dx / d) * k + (-dy / d) * s * 0.8) * e.sp; V.y = ((dy / d) * k + (dx / d) * s * 0.8) * e.sp; V.y += Math.sin(e.age * 5) * 10; if ((e.cd -= dt) <= 0 && d < 104) to(e, 'tell', 0.55);
  },
  haetae(g, e, dt, d, dx, dy, V) {
    if (e.st === 'tell') { if ((e.k -= dt) <= 0) { to(e, 'charge', 1.5); emit(g, 'charge'); } else if (e.k > 0.3) { e.a = Math.atan2(dy, dx); if (e.told) { e.told.a = e.a; e.told.x = e.x; e.told.y = e.y; } } return; }
    if (e.st === 'charge') { V.x = Math.cos(e.a) * 168; V.y = Math.sin(e.a) * 168; if (e.wall) { to(e, 'stuck', 1.9); e.open = 1.9; e.stun = 0; g.fx.push({ type: 'slam', x: e.x + Math.cos(e.a) * 6, y: e.y + Math.sin(e.a) * 6, r: 12, t: 0, life: 0.3 }); emit(g, 'crash', { x: e.x, y: e.y }); V.x = V.y = 0; return; } if ((e.k -= dt) <= 0) { to(e, 'rest', 0.7); } return; }
    if (e.st === 'stuck' || e.st === 'rest') { if ((e.k -= dt) <= 0) { to(e, 'go', 0); e.cd = 1.8; } return; }
    chase(g, e, V, 1, d, dx, dy); if (V.x || V.y) e.a = turn(e.a ?? Math.atan2(dy, dx), Math.atan2(dy, dx), dt * 2.2); if ((e.cd -= dt) <= 0 && d < 125 && clear(g, e)) { to(e, 'tell', 0.8); e.a = Math.atan2(dy, dx); e.told = hazard(g, 'line', { x: e.x, y: e.y, a: e.a, len: 150, w: 13, delay: 0.8, mute: 1, follow: e, dmg: 0 }); }
  },
  shaman(g, e, dt, d, dx, dy, V) {
    if ((e.aura = (e.aura || 0) - dt) <= 0) { e.aura = 0.5; around(g, e.x, e.y, 62, (o) => { if (o !== e && !o.boss && !o.owner && o.hp < o.maxHp) { o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.05); o.healT = 0.5; } }); }
    if (e.st === 'tell') { if ((e.k -= dt) <= 0) { for (let i = 0; i < 4; i++) { const a = e.ph + (i / 4) * TAU, x = e.x + Math.cos(a) * 17, y = e.y + Math.sin(a) * 14; if (solidAt(g.map, x, y) === FREE) { spawnEnemy(g, 'soot', x, y); g.fx.push({ type: 'puff', x, y, r: 5, t: 0, life: 0.3 }); } } to(e, 'go', 0); e.cd = 5.5; } return; }
    if (d > 128 || !clear(g, e)) chase(g, e, V, 1, d, dx, dy); else if (d < 86) { V.x = (-dx / d) * e.sp * 1.1; V.y = (-dy / d) * e.sp * 1.1; } if ((e.cd -= dt) <= 0 && d < 170) { to(e, 'tell', 0.9); emit(g, 'chant'); }
  },
  roller(g, e, dt, d, dx, dy, V) {
    if (e.st === 'roll') { if (e.wall && e.bump <= 0) { const h = solidAt(g.map, e.x + Math.sign(Math.cos(e.a)) * 9, e.y); if (h) e.a = Math.PI - e.a; else e.a = -e.a; e.bump = 0.12; } e.bump -= dt; V.x = Math.cos(e.a) * e.sp; V.y = Math.sin(e.a) * e.sp; if ((e.k -= dt) <= 0) { to(e, 'rest', 0.9); e.open = 0.9; } return; }
    if (e.st === 'rest') { if ((e.k -= dt) <= 0) to(e, 'go', 0); return; } if (e.st === 'tell') { if ((e.k -= dt) <= 0) { e.a = Math.atan2(dy, dx); e.bump = 0; to(e, 'roll', 2.3); } return; }
    if (d > 150 || !clear(g, e)) { chase(g, e, V, 0.45, d, dx, dy); return; } to(e, 'tell', 0.5);
  },
  elite(g, e, dt, d, dx, dy, V) {
    if (e.st === 'tell') { if ((e.k -= dt) <= 0) { to(e, 'leap', 0.5); e.air = true; e.lx = (e.tx - e.x) / 0.5; e.ly = (e.ty - e.y) / 0.5; } return; }
    if (e.st === 'leap') { V.x = e.lx; V.y = e.ly; if ((e.k -= dt) <= 0) { e.air = false; to(e, 'rest', 1); e.open = 1; hazard(g, 'ring', { x: e.x, y: e.y, r: 14, max: 58, sp: 92, delay: 0, dmg: e.dmg * 0.7, why: 'elite' }); } return; }
    if (e.st === 'rest') { if ((e.k -= dt) <= 0) { to(e, 'go', 0); e.cd = 1.9 + g.rng(); } return; }
    chase(g, e, V, 1, d, dx, dy); if ((e.cd -= dt) <= 0 && d < 125) { to(e, 'tell', 0.55); const p = g.player; let tx = p.x + (p.vx || 0) * 0.35, ty = p.y + (p.vy || 0) * 0.35; if (solidAt(g.map, tx, ty)) { tx = p.x; ty = p.y; } e.tx = tx; e.ty = ty; hazard(g, 'circle', { x: tx, y: ty, r: 21, delay: 1.05, dmg: e.dmg, follow: e, why: 'elite' }); }
  },
  elite1(g, e, dt, d, dx, dy, V) {
    if (e.st === 'tell') { if ((e.k -= dt) <= 0) { to(e, 'charge', 0.44); emit(g, 'charge'); } return; }
    if (e.st === 'charge') { V.x = Math.cos(e.a) * 222; V.y = Math.sin(e.a) * 222; if ((e.k -= dt) <= 0 || e.wall) { if (e.wall) { to(e, 'rest', 1.5); e.open = 1.5; e.n = 0; emit(g, 'crash', { x: e.x, y: e.y }); } else if (--e.n > 0) aimRush(g, e, dx, dy, 0.42); else { to(e, 'rest', 1.15); e.open = 1.15; } } return; }
    if (e.st === 'rest') { if ((e.k -= dt) <= 0) { to(e, 'go', 0); e.cd = 1.8 + g.rng(); } return; } chase(g, e, V, 1, d, dx, dy); if ((e.cd -= dt) <= 0 && d < 120) { e.n = 3; aimRush(g, e, dx, dy, 0.65); }
  },
  elite2(g, e, dt, d, dx, dy, V) {
    if (e.st === 'tell') { if ((e.k -= dt) <= 0) { const n = 12 + g.depth, o = g.rng(); for (let i = 0; i < n; i++) dart(g, e.x, e.y - 8, o + (i / n) * TAU, 58, e.dmg * 0.7, { why: 'elite2' }); for (let i = 0; i < 3; i++) { const p = g.player, a = g.rng() * TAU, r = i ? 26 : 0; hazard(g, 'circle', { x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r, r: 13, delay: 0.85 + i * 0.12, dmg: e.dmg * 0.6, puddle: 17, fx: 'splash', why: 'elite2' }); } emit(g, 'spit'); if (--e.n > 0) to(e, 'tell', 0.55); else { to(e, 'rest', 1.2); e.open = 1.2; } } return; }
    if (e.st === 'rest') { if ((e.k -= dt) <= 0) { to(e, 'go', 0); e.cd = 2.2; } return; } if (d > 70) chase(g, e, V, 1, d, dx, dy); if ((e.cd -= dt) <= 0 && d < 140) { e.n = 2; to(e, 'tell', 0.8); }
  },
};
function aimRush(g, e, dx, dy, k) { e.a = Math.atan2(dy, dx); to(e, 'tell', k); hazard(g, 'line', { x: e.x, y: e.y, a: e.a, len: 98, w: 24, delay: k, mute: 1, follow: e, dmg: 0 }); }
export function stepFoe(g, e, dt, d, dx, dy, V) { if (e.st === 'cross') { V.x = Math.cos(e.a) * e.sp * 1.25; V.y = Math.sin(e.a) * e.sp * 1.25; if ((e.k -= dt) <= 0) to(e, 'go', 0); return; } MOVE[e.type](g, e, dt, d, dx, dy, V); }

// ── 우두머리 ──────────────────────────────────────────
// 몸이 여럿인 우두머리는 딸린 몸(owner)도 적 목록에 넣는다. share 는 그 몸이 맞았을 때 주인에게 가는 피해
export function makeBody(g, b) {
  b.st = 'come'; b.k = 1.6; b.k0 = 1.6; b.turnN = 0; b.quiet = true;
  if (b.type === 'serpent') { b.trail = []; b.a = 0; b.segs = []; for (let i = 0; i < 15; i++) b.segs.push(spawnEnemy(g, 'soot', b.x - i * 2, b.y - 4, { owner: b, share: 0.3, r: i < 9 ? 10 : i < 12 ? 8 : 5, seg: i, dmg: Math.round(b.dmg * 0.55), art: 'segment', quiet: true })); }
  if (b.type === 'gloom') { b.hands = [-1, 1].map((s) => spawnEnemy(g, 'soot', b.x + s * 40, b.y, { owner: b, share: 0.45, r: 9, side: s, dmg: Math.round(b.dmg * 0.7), art: 'hand', st: 'float', hx: 0, hy: 0, quiet: true })); b.veils = [0.66, 0.33]; }
}
const NEXT = (b, list) => list[b.turnN++ % list.length];
const rage = (g, b) => (b.hp < b.maxHp * 0.5 ? 1 : 0);
const BOSS = {
  // 밤까마귀 대장: 깃털 부채 → 내리꽂기(땅에 박힘) → 깃털 비 → 떼 부르기
  crow(g, b, dt, d, dx, dy, V) {
    const p = g.player, hot = rage(g, b), rest = g.depth >= 5 ? 0.4 : 1;
    switch (b.st) {
      case 'come': case 'fly': { if (b.st === 'fly') b.quiet = false; const a = b.age * 0.9, tx = p.x + Math.cos(a) * 86, ty = p.y - 34 + Math.sin(a * 1.3) * 34, l = Math.hypot(tx - b.x, ty - b.y) || 1, s = Math.min(1, l / 26) * (72 + hot * 18); V.x = ((tx - b.x) / l) * s; V.y = ((ty - b.y) / l) * s; if ((b.k -= dt) <= 0) { const m = NEXT(b, hot ? ['fan', 'dive', 'rain', 'dive', 'call', 'fan', 'dive'] : ['fan', 'dive', 'rain', 'fan', 'dive', 'call']); if (m === 'dive') { b.n = hot ? 2 : 1; diveTell(g, b, 0.8); } else to(b, m, m === 'fan' ? 0.7 : m === 'rain' ? 0.6 : 0.9); emit(g, 'bosstell', { m }); } return; }
      case 'fan': if ((b.k -= dt) <= 0) { const a = Math.atan2(dy - 4, dx), n = hot ? 9 : 7; for (let i = 0; i < n; i++) dart(g, b.x, b.y - 12, a + (i - (n - 1) / 2) * 0.17 + (b.twice ? 0.085 : 0), 98, b.dmg * 0.6, { kind: 'quill', why: 'crow' }); emit(g, 'quill'); if (hot && !b.twice) { b.twice = 1; b.k = 0.34; } else { b.twice = 0; to(b, 'fly', 1.5 * rest); } } return;
      case 'dive0': if ((b.k -= dt) <= 0) { to(b, 'dive', 0.56); b.air = false; emit(g, 'charge'); } return;
      case 'dive': V.x = Math.cos(b.a) * 330; V.y = Math.sin(b.a) * 330; if ((b.k -= dt) <= 0) { hazard(g, 'ring', { x: b.x, y: b.y, r: 12, max: hot ? 74 : 52, sp: 96, delay: 0, dmg: b.dmg * 0.6, why: 'crow' }); emit(g, 'slam', { x: b.x, y: b.y, r: 24 }); if (--b.n > 0) diveTell(g, b, 0.55); else { to(b, 'stuck', 2.1 * (rest < 1 ? 0.7 : 1)); b.open = b.k; } } return;
      case 'stuck': if ((b.k -= dt) <= 0) to(b, 'fly', 1.3 * rest); return;
      case 'rain': if ((b.k -= dt) <= 0) { const n = hot ? 13 : 9; for (let i = 0; i < n; i++) { const a = g.rng() * TAU, r = i % 3 ? 18 + g.rng() * 62 : 0; hazard(g, 'circle', { x: p.x + (p.vx || 0) * (0.2 + i * 0.05) + Math.cos(a) * r, y: p.y + (p.vy || 0) * (0.2 + i * 0.05) + Math.sin(a) * r, r: 13, delay: 0.85 + i * 0.13, dmg: b.dmg * 0.7, fx: 'feather', why: 'crow' }); } to(b, 'fly', 1.9 * rest); } return;
      case 'call': if ((b.k -= dt) <= 0) { const n = 7 + hot * 3; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; spawnEnemy(g, 'leafbat', b.x + Math.cos(a) * 26, b.y + Math.sin(a) * 22); } emit(g, 'caw'); to(b, 'fly', 1.6 * rest); } return;
    }
  },
  // 늪 이무기: 굽이쳐 헤엄 → 독 뱉기(입 벌림 = 빈틈) → 몸으로 에워싸기 → 땅속으로
  serpent(g, b, dt, d, dx, dy, V) {
    const p = g.player, hot = rage(g, b), rest = g.depth >= 5 ? 0.5 : 1; let sp = b.sp * (1 + hot * 0.15), want = Math.atan2(dy, dx), bend = 1.7;
    switch (b.st) {
      case 'come': case 'swim': want += Math.sin(b.age * 2.2) * 0.9; if (b.st === 'swim') b.quiet = false; if ((b.k -= dt) <= 0) { const m = NEXT(b, hot ? ['spit', 'coil', 'dig', 'spit', 'rush'] : ['spit', 'coil', 'spit', 'dig']); emit(g, 'bosstell', { m }); if (m === 'spit') { to(b, 'spit', 2.3); b.n = 0; b.open = 2.3; } else if (m === 'coil') { to(b, 'coil', 4.6); b.cx = p.x; b.cy = p.y; } else if (m === 'rush') { to(b, 'rush', 2.6); } else to(b, 'dig', 0.7); } break;
      case 'spit': { sp = 6; bend = 1.2; b.k -= dt; const n = Math.floor((2.3 - b.k) / 0.62); if (n > b.n && n <= 3) { b.n = n; const c = 5 + hot * 2; for (let i = 0; i < c; i++) dart(g, b.x + Math.cos(b.a) * 12, b.y + Math.sin(b.a) * 12, b.a + (i - (c - 1) / 2) * 0.25 + (n % 2 ? 0.1 : -0.1), 74 + n * 9, b.dmg * 0.55, { kind: 'spit', r: 3.5, puddle: i % 2 ? 13 : 0, why: 'serpent' }); emit(g, 'spit'); } if (b.k <= 0) to(b, 'swim', 2.6 * rest); break; }
      case 'coil': { b.k -= dt; const q = 4.6 - b.k, R = Math.max(44, 84 - q * 9), a = Math.atan2(b.y - b.cy, b.x - b.cx), gap = Math.hypot(b.x - b.cx, b.y - b.cy) - R; b.cx += (p.x - b.cx) * dt * 0.25; b.cy += (p.y - b.cy) * dt * 0.25; want = a + Math.PI / 2 + clamp(gap / 24, -1.1, 1.1); sp = 128; bend = 5; if (hot && Math.floor(q * 2.2) > (b.n2 || 0)) { b.n2 = Math.floor(q * 2.2); dart(g, b.x, b.y, Math.atan2(dy, dx), 62, b.dmg * 0.5, { kind: 'spit', why: 'serpent' }); } if (b.k <= 0) { b.n2 = 0; to(b, 'swim', 2.2 * rest); } break; }
      case 'rush': sp = 150; bend = 1.5; if ((b.k -= dt) <= 0) to(b, 'swim', 2.2 * rest); break;
      case 'dig': sp = 40; if ((b.k -= dt) <= 0) { b.under = 1; for (const s of b.segs) s.under = 1; b.n = hot ? 3 : 2; to(b, 'under', 0.9); g.fx.push({ type: 'splash', x: b.x, y: b.y, r: 22, t: 0, life: 0.4 }); emit(g, 'splash'); } break;
      case 'under': b.k -= dt; b.x += (p.x - b.x) * Math.min(1, dt * 5); b.y += (p.y - b.y) * Math.min(1, dt * 5); V.x = V.y = 0; if (b.k <= 0) { hazard(g, 'circle', { x: p.x + (p.vx || 0) * 0.25, y: p.y + (p.vy || 0) * 0.25, r: 27, delay: 0.75, dmg: b.dmg, fx: 'splash', why: 'serpent' }); b.x = p.x; b.y = p.y; to(b, 'rise', 0.75); } return trail(b, dt, true);
      case 'rise': b.k -= dt; if (b.k <= 0) { emit(g, 'splash'); for (let i = 0; i < 8 + hot * 4; i++) dart(g, b.x, b.y, (i / (8 + hot * 4)) * TAU, 70, b.dmg * 0.5, { kind: 'spit', why: 'serpent' }); if (--b.n > 0) to(b, 'under', 0.8); else { b.under = 0; for (const s of b.segs) s.under = 0; b.a = g.rng() * TAU; to(b, 'tired', 1.6); b.open = 1.6; } } return trail(b, dt, true);
      case 'tired': sp = 8; if ((b.k -= dt) <= 0) to(b, 'swim', 2.4 * rest); break;
    }
    b.a = turn(b.a, want, bend * dt); V.x = Math.cos(b.a) * sp; V.y = Math.sin(b.a) * sp; b.x = clamp(b.x, 20, SIZE - 20); b.y = clamp(b.y, 20, SIZE - 20); trail(b, dt);
  },
  // 그믐 주인: 손 내려찍기(손이 박힘) → 탄 소용돌이 → 손으로 쓸기. 체력 2/3, 1/3 에서 장막을 두르고 석등을 모두 끈다
  gloom(g, b, dt, d, dx, dy, V) {
    const p = g.player, hot = rage(g, b), rest = g.depth >= 5 ? 0.5 : 1; b.quiet = b.st === 'come';
    if (b.veils.length && b.hp < b.maxHp * b.veils[0] && !b.veil) { b.veils.shift(); b.veil = 1; b.hp = Math.max(b.hp, b.maxHp * (b.veils.length ? 0.6 : 0.28)); for (const l of g.lamps) { l.fuel = 0; l.cool = 0; l.prog = 0; } for (let i = 0; i < 3; i++) { const s = near(g, 60, 110); if (s) spawnEnemy(g, 'snuff', s.x, s.y); } emit(g, 'veil'); to(b, 'drift', 1.4); }
    const l = Math.max(1, d), k = d > 70 ? 1 : d < 46 ? -0.5 : 0.15; if (b.st !== 'spiral' && b.st !== 'tired') { V.x = (dx / l) * b.sp * k + Math.cos(b.age * 1.7) * 9; V.y = (dy / l) * b.sp * k + Math.sin(b.age * 2.3) * 9; }
    switch (b.st) {
      case 'come': case 'drift': if ((b.k -= dt) <= 0) { const m = b.veil ? NEXT(b, ['slam', 'ring', 'slam']) : NEXT(b, hot ? ['slam', 'spiral', 'sweep', 'slam', 'ring', 'sweep'] : ['slam', 'spiral', 'slam', 'ring', 'sweep']); emit(g, 'bosstell', { m }); if (m === 'slam') { b.n = hot ? 3 : 2; to(b, 'slam', 0.1); } else if (m === 'spiral') { to(b, 'spiral', 3.2); b.a = Math.atan2(dy, dx) + 0.7; b.f = 0.5; } else if (m === 'ring') { to(b, 'ring', 1); b.n = hot ? 3 : 2; } else { to(b, 'sweep', 0.95); for (const h of b.hands) { h.st = 'aim'; h.a = Math.atan2(p.y - h.y, p.x - h.x); hazard(g, 'line', { x: h.x, y: h.y, a: h.a, len: 170, w: 18, delay: 0.95, mute: 1, follow: h, dmg: 0 }); } } } return;
      case 'slam': if ((b.k -= dt) <= 0) { const h = b.hands.find((q) => q.st === 'float'); if (b.n > 0 && h) { b.n--; h.st = 'over'; h.k = 0.95; h.mark2 = hazard(g, 'circle', { x: p.x, y: p.y, r: 25, delay: 0.95, track: 0.42, dmg: b.dmg, follow: h, why: 'gloom' }); b.k = 0.75; } else if (b.n <= 0) to(b, 'drift', 1.9 * rest); else b.k = 0.2; } return;
      case 'spiral': b.k -= dt; b.f -= dt; b.a += dt * (1.5 + hot * 0.4); if (b.f <= 0) { b.f = 0.17; for (let i = 0; i < 3 + hot; i++) dart(g, b.x, b.y - 14, b.a + (i / (3 + hot)) * TAU, 62, b.dmg * 0.5, { why: 'gloom' }); if (g.rng() < 0.4) emit(g, 'tick'); } if (b.k <= 0) { to(b, 'tired', 1.5); b.open = 1.5; } return;
      case 'tired': if ((b.k -= dt) <= 0) to(b, 'drift', 1.4 * rest); return;
      case 'ring': if ((b.k -= dt) <= 0) { hazard(g, 'ring', { x: b.x, y: b.y, r: 14, max: 170, sp: 74, delay: 0, dmg: b.dmg * 0.7, gap: g.rng() * TAU, why: 'gloom' }); emit(g, 'toll'); if (--b.n > 0) b.k = 0.95; else to(b, 'drift', 2.1 * rest); } return;
      case 'sweep': if ((b.k -= dt) <= 0) { for (const h of b.hands) if (h.st === 'aim') { h.st = 'fling'; h.k = 0.6; } emit(g, 'charge'); to(b, 'drift', 2.2 * rest); } return;
    }
  },
};
function diveTell(g, b, k) { const p = g.player; b.a = Math.atan2(p.y + (p.vy || 0) * 0.22 - b.y, p.x + (p.vx || 0) * 0.22 - b.x); to(b, 'dive0', k); hazard(g, 'line', { x: b.x, y: b.y, a: b.a, len: 186, w: 24, delay: k, mute: 1, follow: b, dmg: 0 }); }
// 이무기 몸통은 머리가 지나온 길을 따라간다
function trail(b, dt, hide) { const L = b.trail; if (!hide) { const q = L[0]; if (!q || Math.hypot(q.x - b.x, q.y - b.y) > 2) { L.unshift({ x: b.x, y: b.y }); if (L.length > 110) L.pop(); } } else L.length = 0; for (const s of b.segs) { const q = L[Math.min(L.length - 1, 5 + Math.round(s.seg * 5.2))]; if (q) { s.x = q.x; s.y = q.y; } else { s.x = b.x; s.y = b.y; } s.quiet = b.quiet || hide || L.length < 6 + s.seg * 5; } }
function stepHand(g, h, dt) {
  const b = h.owner, p = g.player; h.quiet = true; const go = (x, y, k) => { h.x += (x - h.x) * Math.min(1, dt * k); h.y += (y - h.y) * Math.min(1, dt * k); };
  if (h.st === 'float') { h.z = 0; go(b.x + h.side * 38 + Math.sin(b.age * 2 + h.side) * 4, b.y + 4 + Math.cos(b.age * 2.6 + h.side) * 5, 6); return; }
  if (h.st === 'over') { h.k -= dt; const m = h.mark2; h.z = Math.min(46, (h.z || 0) + dt * 190); if (h.k < 0.12) h.z = Math.max(0, h.k * 380); go(m.x, m.y, 14); if (h.k <= 0) { h.z = 0; h.x = m.x; h.y = m.y; h.st = 'stuck'; h.k = 1.7; h.open = 1.7; hazard(g, 'ring', { x: h.x, y: h.y, r: 16, max: 62, sp: 100, delay: 0, dmg: b.dmg * 0.5, why: 'gloom' }); } return; }
  if (h.st === 'stuck') { if ((h.k -= dt) <= 0) h.st = 'float'; return; } if (h.st === 'aim') return;
  if (h.st === 'fling') { h.quiet = false; h.x += Math.cos(h.a) * 290 * dt; h.y += Math.sin(h.a) * 290 * dt; if ((h.k -= dt) <= 0) { h.st = 'stuck'; h.k = 1; h.open = 1; h.quiet = true; } } void p;
}
export function stepBoss(g, e, dt, d, dx, dy, V) { if (e.owner) { if (e.art === 'hand') { e.open = Math.max(0, e.open); stepHand(g, e, dt); } return; } BOSS[e.type](g, e, dt, d, dx, dy, V); }
export { heal, spawnSpot, FOES };
