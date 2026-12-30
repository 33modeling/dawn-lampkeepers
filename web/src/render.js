// 놀이 화면 그리기. 화면의 한 점이 놀이의 한 점이고, 키우는 일은 CSS가 한다.
// 순서: 땅 → 물빛과 바닥 자국 → 밤과 불빛 → 예고 자리 → 몸(아래에 선 것이 앞) → 탄과 효과 → 안개
import { spr, squash, frames, ring, disc, streak, glow, shade, number, canvas, calm, hasArt, Ground, dither, size } from './art.js';
import { T, N, SIZE, G, hash } from './maps.js';
import { LAMP_R, LAMP_FUEL } from './logic.js';
import { WEAPONS, KINDS } from './data.js';

const TAU = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, k) => a + (b - a) * k, dir16 = (a) => ((Math.round(a / (TAU / 16)) % 16) + 16) % 16;
// 밤빛: 판이 지난 정도에 따라 땅에 곱하는 색
const SKY = [[0, 0.62, 0.53, 0.72], [0.1, 0.42, 0.41, 0.68], [0.26, 0.31, 0.35, 0.62], [0.74, 0.31, 0.35, 0.62], [0.92, 0.46, 0.42, 0.66], [1, 0.95, 0.78, 0.68]];
function sky(k) { let i = 0; while (i < SKY.length - 2 && SKY[i + 1][0] < k) i++; const a = SKY[i], b = SKY[i + 1], t = clamp((k - a[0]) / (b[0] - a[0]), 0, 1); return [1, 2, 3].map((q) => lerp(a[q], b[q], t)); }
const RED = '#ff5a86', PALE = '#ffe6ee', GOLD = '#ffe27a';

export class View {
  constructor(ctx) { this.ctx = ctx; this.w = 0; this.h = 0; this.g = null; this.pool = []; this.n = 0; this.lights = []; }
  resize(w, h) { this.w = w; this.h = h; this.dark = canvas(w, h); this.dk = this.dark.getContext('2d'); this.tall = h > w * 1.25; if (this.g) this.jump(); }
  // 새 판
  open(g) { this.g = g; this.ground = new Ground(g.map); this.ghosts = []; this.shake = 0; this.kick = [0, 0]; this.end = 0; this.t = 0; this.warn = null; this.jump(); this.fog = g.stage.id === 'marsh' ? this.mist() : null; }
  jump() { const c = this.want(); this.cx = c[0]; this.cy = c[1]; }
  want() { const p = this.g.player, w = this.w, h = this.h; return [clamp(p.x - w / 2 + p.facing.x * 8, -56, SIZE + 56 - w), clamp(p.y - 6 - h * (this.tall ? 0.43 : 0.5) + p.facing.y * 6, -56, SIZE + (this.tall ? 120 : 40) - h)]; }
  mist() { const n = (x, y, w, h, q) => { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), at = (i, j) => hash(i % w, j % h, q); return (at(X, Y) * (1 - a) + at(X + 1, Y) * a) * (1 - b) + (at(X, Y + 1) * (1 - a) + at(X + 1, Y + 1) * a) * b; }; return dither(256, 128, '#c4d8ee', 5, 0.3, (x, y) => clamp((n(x / 64, y / 21.4, 4, 6, 3) * 0.65 + n(x / 25.6, y / 10.7, 10, 12, 4) * 0.35 - 0.5) * 2.6, 0, 1)); }
  body(y, f, a, b) { let o = this.pool[this.n]; if (!o) this.pool[this.n] = o = {}; this.n++; o.y = y; o.f = f; o.a = a; o.b = b; }
  // 화면 가까이 있나
  sees(x, y, m = 24) { return x > this.X - m && y > this.Y - m && x < this.X + this.w + m && y < this.Y + this.h + m + 20; }
  lit(x, y) { if (this.day > 0.62) return true; for (const l of this.lights) if (l[5] && (l[0] - x) ** 2 + ((l[1] - y) * 1.1) ** 2 < l[2] * l[2]) return true; return false; }

  draw(g, dt) {
    if (this.g !== g) this.open(g); const ctx = this.ctx, w = this.w, h = this.h, p = g.player; this.t += dt; const t = this.t; if (g.over) this.end += dt; if (this.warn) this.warn.t -= dt;
    const c = this.want(), k = 1 - Math.pow(0.0006, dt); this.cx += (c[0] - this.cx) * k; this.cy += (c[1] - this.cy) * k; let sx = this.kick[0], sy = this.kick[1]; this.kick[0] *= 0.7; this.kick[1] *= 0.7; if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 14); if (!calm) { sx += Math.sin(t * 91) * this.shake; sy += Math.cos(t * 77) * this.shake; } }
    const X = (this.X = Math.round(this.cx + sx)), Y = (this.Y = Math.round(this.cy + sy)); this.n = 0; this.lights.length = 0;
    this.ground.draw(ctx, X, Y, w, h, 2); this.water(g, X, Y, t); this.floor(g, X, Y, t); this.night(g, X, Y, t); this.signs(g, X, Y, t); this.stand(g, X, Y, t);
    const L = this.pool; for (let i = this.n; i < L.length; i++) L[i].y = 1e9; L.sort((a, b) => a.y - b.y); for (let i = 0; i < this.n; i++) { const o = L[i]; o.f.call(this, g, o.a, X, Y, t, o.b); }
    this.shots(g, X, Y, t); this.effects(g, X, Y, t); if (this.fog && !calm) { const s = Math.round(t * 5 + X * 0.6), q = Math.round(Y * 0.6); for (let y = -(((q % 128) + 128) % 128); y < h; y += 128) for (let x = -(((s % 256) + 256) % 256); x < w; x += 256) ctx.drawImage(this.fog, x, y); }
    for (const n of g.texts) number(ctx, n.v, n.x - X, n.y - Y, n.big ? '#ffd24a' : '#fff6e4', false); this.arrows(g, X, Y, t);
    if (p.hurtT > 0 && !g.over) { const a = Math.ceil(p.hurtT * 14); ctx.fillStyle = '#ff3a5a'; ctx.globalAlpha = 0.5; ctx.fillRect(0, 0, w, a); ctx.fillRect(0, h - a, w, a); ctx.fillRect(0, 0, a, h); ctx.fillRect(w - a, 0, a, h); ctx.globalAlpha = 1; }
  }

  // ── 바닥 ──
  water(g, X, Y, t) { const m = g.map, ctx = this.ctx, c1 = Math.floor((X + this.w) / T), r1 = Math.floor((Y + this.h) / T); for (let r = Math.floor(Y / T); r <= r1; r++) for (let c = Math.floor(X / T); c <= c1; c++) { if (c < 0 || r < 0 || c >= N || r >= N || m.ground[r * N + c] !== G.WATER) continue; const q = hash(c, r, 5), s = (t * 0.45 + q * 7) % 3.5; if (q < 0.5 && s < 1) { const L = Math.round(Math.sin(s * Math.PI) * 6); if (L > 0) { ctx.fillStyle = q < 0.2 ? '#e8fbff' : '#9fe0f6'; ctx.fillRect(c * T - X + 3 + Math.round(q * 9) + Math.round(s * 3), r * T - Y + 3 + Math.round(q * 18), L, 1); } } } }
  floor(g, X, Y, t) {
    const ctx = this.ctx; for (const h of g.hazards) if (h.kind === 'puddle' && h.delay <= 0) { const k = Math.min(1, h.t * 5, (h.life - h.t) * 2); this.oval(h.x - X, h.y - Y, h.r * k, '#3a1a55'); this.oval(h.x - X, h.y - Y - 1, h.r * k - 3, '#6a2f8c'); const b = (t * 2 + h.x) % 1; ctx.fillStyle = '#c98be8'; ctx.fillRect(Math.round(h.x - X + Math.sin(h.x) * h.r * 0.4), Math.round(h.y - Y - b * 3), 2, 1); }
    for (const z of g.zones) if (z.kind === 'salt') { const k = Math.min(1, (z.dur - z.t) * 2); if (k > 0.2) for (let i = 0; i < 7; i++) { const a = i * 2.4 + z.x, r = z.r * Math.sqrt((i + 0.5) / 7); ctx.fillStyle = i % 3 ? '#cfe6f6' : '#ffffff'; ctx.fillRect(Math.round(z.x + Math.cos(a) * r - X), Math.round(z.y + Math.sin(a) * r * 0.7 - Y), i % 2 ? 2 : 1, 1); } }
    for (const l of g.lamps) if (l.fuel > 0 && this.sees(l.x, l.y, LAMP_R)) { const low = l.fuel < 9 && Math.floor(t * 5) % 2; ring(ctx, l.x - X, l.y - Y - 2, LAMP_R, low ? '#a8623a' : '#ffcf6a', 1, -Math.PI / 2, -Math.PI / 2 + (TAU * l.fuel) / LAMP_FUEL, 3); }
  }
  oval(x, y, r, color) { if (r < 1) return; const ctx = this.ctx, R = Math.round(r * 0.7); ctx.fillStyle = color; for (let j = -R; j <= R; j++) { const w = Math.round(r * Math.sqrt(Math.max(0, 1 - (j / (R + 0.5)) ** 2))); ctx.fillRect(Math.round(x) - w, Math.round(y) + j, w * 2, 1); } }

  // ── 밤: 어두운 색을 깔고 불빛만큼 밝힌 그림을 땅에 곱한다 ──
  light(x, y, r, color, a = 1, clear = 0) { if (x > this.X - r && y > this.Y - r && x < this.X + this.w + r && y < this.Y + this.h + r) this.lights.push([x, y, clear, r, color, clear, a]); }
  night(g, X, Y, t) {
    const p = g.player, d = this.dk, flick = calm ? 0 : Math.sin(t * 9) * 1.6 + Math.sin(t * 23) * 1.2; let c = sky(clamp(g.t / g.duration, 0, 1)); this.day = c[0]; if (g.late > 0) c = [0.95, 0.8, 0.7];
    if (g.over) { const k = clamp(this.end / 2, 0, 1); c = g.won ? c.map((v) => lerp(v, 1, k)) : c.map((v, i) => lerp(v, [0.2, 0.2, 0.36][i], k)); if (g.won) this.day = 1; }
    const L = (x, y, r, col, a, cl) => this.light(x, y, r, col, a, cl); if (!g.over || g.won) L(p.x, p.y - 6, Math.round(96 + flick), '#ffe0a4', 0.95, 74); else L(p.x + 6, p.y, Math.max(8, 60 - this.end * 26), '#ff9a4a', 0.8);
    for (const l of g.lamps) if (l.fuel > 0) { const low = l.fuel < 9 ? 0.55 + 0.3 * Math.sin(t * 11) : 0.95; L(l.x, l.y - 8, LAMP_R + 26, '#ffd48c', low, LAMP_R + 6); } else L(l.x, l.y - 12, 20, '#6f86d8', 0.55);
    for (const v of g.devices) if (v.cool <= 0) L(v.x, v.y - 14, 44, '#8fd8c8', 0.5); let n = 0; for (const i of g.hot) if (g.reeds[i].st === 2 && n++ < 26) { const q = g.map.reeds[i]; L(q.x, q.y - 8, 30, '#ff9a4a', 0.55, 24); }
    n = 0; for (const z of g.zones) if (z.kind === 'fire' && z.delay <= 0) L(z.x, z.y, z.r + 22, WEAPONS[z.id]?.evolved ? '#8f9aff' : '#ff9a4a', 0.75, z.r + 8); else if (z.kind === 'twister') L(z.x, z.y, 34, '#8fe3a0', 0.5, 20);
    for (const q of g.projectiles) if (q.tag !== 'wind' && n++ < 34) L(q.x, q.y, q.shot === 'sun' ? 20 : 14, q.tag === 'light' ? '#c8ff8a' : '#ffcf7a', 0.55); for (const u of g.pickups) if (u.kind === 'chest') L(u.x, u.y - 4, 32, '#ffe9a8', 0.8); else if (u.kind !== 'coin') L(u.x, u.y - 4, 16, '#ffe9a8', 0.5);
    if (g.boss && !g.boss.under) L(g.boss.x, g.boss.y - 10, 66, g.boss.open > 0 ? '#ffe08a' : '#b07ae0', 0.6, 40); for (const f of g.fx) if (f.type === 'flash') L(f.x, f.y, f.r * 1.5, '#fff0c0', 1 - f.t / f.life); else if (f.type === 'boom') L(f.x, f.y, f.r + 26, '#ffb060', 0.8 * (1 - f.t / f.life)); else if (f.type === 'bolt') L(f.x, f.y, f.r + 30, '#cfe0ff', 0.9);
    d.globalCompositeOperation = 'source-over'; d.globalAlpha = 1; d.fillStyle = `rgb(${c.map((v) => Math.round(v * 255)).join(',')})`; d.fillRect(0, 0, this.w, this.h); for (const l of this.lights) glow(d, l[0] - X, l[1] - Y, l[3], l[4], clamp(l[6], 0, 1));
    const ctx = this.ctx; ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(this.dark, 0, 0); ctx.globalCompositeOperation = 'source-over';
  }

  // ── 예고: 어디가 언제 위험한지. 차오르면 터진다 ──
  signs(g, X, Y, t) {
    const ctx = this.ctx;
    for (const h of g.hazards) {
      if (h.kind === 'puddle') continue; const x = h.x - X, y = h.y - Y, k = h.wait ? 1 - Math.max(0, h.delay) / h.wait : 1, on = Math.floor(t * 10) % 2;
      if (h.kind === 'ring') { if (h.delay > 0) continue; const gap = h.gap; if (gap == null) { ring(ctx, x, y, h.r, RED, 3); ring(ctx, x, y, h.r - 2, PALE, 1); } else { ring(ctx, x, y, h.r, RED, 4, gap + 0.5, gap + TAU - 0.5); ring(ctx, x, y, h.r - 2, PALE, 1, gap + 0.5, gap + TAU - 0.5); for (const s of [-0.5, 0.5]) disc(ctx, x + Math.cos(gap + s) * h.r, y + Math.sin(gap + s) * h.r, 3, GOLD); } continue; }
      if (h.delay <= 0) continue;
      if (h.kind === 'circle') { if (h.soft) { for (let i = 0; i < 7; i++) { const a = t * 3 + i * 0.9; ctx.fillStyle = i % 2 ? '#bfe6ff' : '#7fb4e0'; ctx.fillRect(Math.round(x + Math.cos(a) * h.r * (1.3 - k * 0.5)), Math.round(y + Math.sin(a) * h.r * 0.6 * (1.3 - k * 0.5)), 2, 2); } continue; } ctx.globalAlpha = 0.24; disc(ctx, x, y, h.r, RED); ctx.globalAlpha = 0.42; disc(ctx, x, y, h.r * k, RED); ctx.globalAlpha = 1; ring(ctx, x, y, h.r, k > 0.75 && on ? '#ffffff' : RED, 1); ring(ctx, x, y, h.r + 1, PALE, 1, 0, TAU, 2); }
      else if (h.kind === 'line') { const c = Math.cos(h.a), s = Math.sin(h.a), W = h.w / 2, len = h.len; ctx.globalAlpha = 0.2; this.band(x, y, c, s, len, W, RED); ctx.globalAlpha = 0.4; this.band(x, y, c, s, len * k, W, RED); ctx.globalAlpha = 1; for (const q of [-W, W]) streak(ctx, x - s * q, y + c * q, x + c * len - s * q, y + s * len + c * q, 1, k > 0.75 && on ? '#ffffff' : PALE, 3); }
    }
    for (const v of g.devices) if (v.cool > 0 && this.sees(v.x, v.y)) ring(ctx, v.x - X, v.y - Y + 6, 7, '#5a6a88', 1, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - v.cool / (v.kind === 'belfry' ? 42 : 30)));
  }
  band(x, y, c, s, len, W, color) { const ctx = this.ctx; ctx.fillStyle = color; const n = Math.ceil(len / 2); if (Math.abs(c) > Math.abs(s)) { const H = Math.max(1, Math.round((W * 2) / Math.abs(c))); for (let i = 0; i < Math.abs(len * c); i++) ctx.fillRect(Math.round(x + Math.sign(c) * i), Math.round(y + (i * s) / Math.abs(c) - H / 2), 1, H); } else { const H = Math.max(1, Math.round((W * 2) / Math.abs(s))); for (let i = 0; i < Math.abs(len * s); i++) ctx.fillRect(Math.round(x + (i * c) / Math.abs(s) - H / 2), Math.round(y + Math.sign(s) * i), H, 1); } void n; }

  // ── 서 있는 것 모으기 ──
  stand(g) {
    const p = g.player, R = g.map.reeds; for (let i = 0; i < R.length; i++) { const d = R[i]; if (this.sees(d.x, d.y, 14)) this.body(d.y, this.reed, d, g.reeds[i]); }
    for (const l of g.lamps) if (this.sees(l.x, l.y, 40)) this.body(l.y, this.lamp, l); for (const v of g.devices) if (this.sees(v.x, v.y, 60)) this.body(v.y - 2, this.device, v); for (const q of g.gems) if (this.sees(q.x, q.y, 8)) this.body(q.y, this.gem, q); for (const u of g.pickups) if (this.sees(u.x, u.y)) this.body(u.y, this.pick, u);
    for (const e of g.enemies) if (!e.under && this.sees(e.x, e.y, 60)) this.body(e.owner && e.art === 'segment' ? e.y - 0.01 * e.seg : e.y + (e.go === 'fly' && !e.owner ? 6 : 0), e.boss ? this[e.type] : e.owner ? this.limb : this.foe, e); for (const z of g.zones) if (z.kind !== 'salt' && z.kind !== 'bolt' && this.sees(z.x, z.y, 60)) this.body(z.y + (z.delay > 0 && !z.kiln ? 20 : z.kind === 'fire' && !z.kiln ? -z.r * 0.5 : 0), this.zone, z);
    if (p.dashT > 0 || p.fly > 0) this.ghosts.push({ x: p.x, y: p.y, d: this.face(p), t: 0.22 }); for (const q of this.ghosts) q.t -= 1 / 60; while (this.ghosts.length && this.ghosts[0].t <= 0) this.ghosts.shift(); this.body(p.y + 0.5 + (p.fly > 0 ? 30 : 0), this.hero, p);
  }
  face(p) { return Math.abs(p.facing.x) > Math.abs(p.facing.y) * 0.9 ? (p.facing.x < 0 ? 2 : 3) : p.facing.y < 0 ? 1 : 0; }
  reed(g, d, X, Y, t, q) { const x = d.x - X, y = d.y - Y, ctx = this.ctx, near = Math.abs(g.player.x - d.x) < 11 && Math.abs(g.player.y - d.y + 4) < 11 && g.player.moving; if (q.st === 3) { spr(ctx, 'reed', 4, 0, x, y); return; } const f = Math.floor(t * (near ? 9 : 1.6) + d.s * 0.7 + d.x * 0.02) % 4; if (!spr(ctx, 'reed', calm ? 1 : f, 0, x, y, q.st === 2 ? 0 : this.lit(d.x, d.y) ? 0 : 1)) { ctx.fillStyle = q.st === 3 ? '#4a3a34' : '#c9a94e'; for (let i = -3; i < 4; i++) ctx.fillRect(x + i * 2, y - 14 + Math.abs(i), 1, 14); } if (q.st === 1) spr(ctx, 'lick', Math.floor(t * 12) % 4, 0, x, y - 3); else if (q.st === 2) { spr(ctx, 'fire', Math.floor(t * 12 + d.s) % 6, 0, x - 3, y + 1); spr(ctx, 'fire', Math.floor(t * 12 + d.s + 3) % 6, 0, x + 4, y - 3); } }
  lamp(g, l, X, Y, t) {
    const ctx = this.ctx, x = Math.round(l.x - X), y = Math.round(l.y - Y), on = l.fuel > 0; shade(ctx, x, y - 1, 20); if (!spr(ctx, 'shrine', on ? 1 + (Math.floor(t * 7 + l.i) % 2) : 0, 0, x, y, on || this.lit(l.x, l.y) ? 0 : 1)) { ctx.fillStyle = '#8a90a8'; ctx.fillRect(x - 6, y - 28, 12, 28); ctx.fillStyle = on ? '#ffd24a' : '#2a2438'; ctx.fillRect(x - 3, y - 20, 6, 7); }
    if (on) { glow(ctx, x, y - 9, 16 + (Math.floor(t * 6) % 2) * 2, '#ffb84a', 0.55); if (!calm) for (let i = 0; i < 2; i++) { const q = (t * 0.6 + i * 0.5 + l.i * 0.3) % 1; ctx.fillStyle = '#ffd98a'; ctx.fillRect(x + Math.round(Math.sin(q * 7 + i * 3) * 6), Math.round(y - 14 - q * 22), 1, 1); } }
    else if (l.cool > 0) { const q = (t * 0.7) % 1; ctx.fillStyle = '#8f8aa8'; ctx.fillRect(x + Math.round(Math.sin(q * 6) * 2), Math.round(y - 14 - q * 14), 2, 2); }
    else { const b = Math.round(Math.sin(t * 4) * 1.5); if (l.prog > 0) { ring(ctx, x, y - 40, 6, '#3a2f5a', 2); ring(ctx, x, y - 40, 6, GOLD, 2, -Math.PI / 2, -Math.PI / 2 + TAU * l.prog); } else if (!g.over) spr(ctx, 'lick', Math.floor(t * 8) % 4, 0, x, y - 36 + b); }
  }
  device(g, v, X, Y, t) { const ctx = this.ctx, x = Math.round(v.x - X), y = Math.round(v.y - Y); if (v.kind === 'belfry') { const f = v.t < 2.6 ? Math.floor(v.t * 7) % 4 : 0; if (!spr(ctx, 'belfry', f, 0, x, y + 4, this.lit(v.x, v.y - 10) ? 0 : 1)) { ctx.fillStyle = '#a83a2a'; ctx.fillRect(x - 36, y - 62, 72, 20); ctx.fillStyle = '#3f7a5c'; ctx.fillRect(x - 8, y - 38, 16, 22); } } if (v.cool <= 0) { const q = Math.floor(t * 6) % 4, top = v.kind === 'belfry' ? 70 : 32; if (v.prog > 0) { ring(ctx, x, y - top, 6, '#3a2f5a', 2); ring(ctx, x, y - top, 6, '#8fe8d0', 2, -Math.PI / 2, -Math.PI / 2 + TAU * v.prog); } else spr(ctx, 'spark', q, 0, x, y - top + 6); } }
  gem(g, q, X, Y, t) { const x = q.x - X, y = q.y - Y, n = q.v >= 9 ? 'gem2' : q.v >= 3 ? 'gem1' : 'gem0', up = q.t < 0.25 ? Math.sin((q.t / 0.25) * Math.PI) * 6 : 0; if (!spr(this.ctx, n, Math.floor(t * 5 + q.x) % 4, 0, x, y - up)) { this.ctx.fillStyle = '#8fd0ff'; this.ctx.fillRect(Math.round(x) - 2, Math.round(y) - 5, 4, 4); } }
  pick(g, u, X, Y, t) { const ctx = this.ctx, x = Math.round(u.x - X), y = Math.round(u.y - Y), b = Math.round(Math.sin(t * 4 + u.x) * 1.5), drop = u.t < 0.3 ? Math.sin((u.t / 0.3) * Math.PI) * 10 : 0; shade(ctx, x, y, 12); if (u.kind === 'chest') { glow(ctx, x, y - 8, 20, '#ffd86a', 0.5); for (let i = 0; i < 4; i++) { const a = t * 1.6 + (i * TAU) / 4; ctx.fillStyle = '#fff0b0'; ctx.fillRect(Math.round(x + Math.cos(a) * 13), Math.round(y - 8 + Math.sin(a) * 8), 2, 2); } } const n = { chest: 'bag', coin: 'coin' }[u.kind] || u.kind; if (!spr(ctx, n, Math.floor(t * (u.kind === 'coin' ? 9 : 3)) % (size(n)?.[4] || 1), 0, x, y - 1 - b - drop)) { ctx.fillStyle = u.kind === 'chest' ? '#e0405a' : GOLD; ctx.fillRect(x - 4, y - 9 - b, 8, 8); } }

  // ── 주인공 ──
  hero(g, p, X, Y, t) {
    const ctx = this.ctx, name = `keeper${g.char.art}`, d = this.face(p), x = Math.round(p.x - X), y = Math.round(p.y - Y); let row = 0, up = 0, sx = 1, sy = 1, tone = 0;
    if (g.over && !g.won) { const k = this.end; row = 6; spr(ctx, 'lantern', k < 0.5 ? 2 : 0, 0, x + 9, y - 5 + Math.round(Math.min(5, k * 14))); shade(ctx, x, y, 14); if (k < 0.35) squash(ctx, name, 0, 5, x, y - Math.round(Math.sin((k / 0.35) * Math.PI) * 9), 1, 1, Math.floor(k * 20) % 2 ? 2 : 0); else spr(ctx, name, 0, 6, x, y); return; }
    if (g.won) { shade(ctx, x, y, 14); const j = Math.abs(Math.sin(this.end * 5)) * 5; spr(ctx, name, 1, 6, x, y - Math.round(calm ? 0 : j)); spr(ctx, 'lantern', 1 + (Math.floor(t * 6) % 2), 0, x + 8, y - 16 - Math.round(calm ? 0 : j)); return; }
    for (const q of this.ghosts) { ctx.globalAlpha = clamp(q.t * 2.6, 0, 0.55); spr(ctx, name, q.d, 5, q.x - X, q.y - Y, 1); ctx.globalAlpha = 1; }
    if (p.fly > 0) { up = Math.round(16 * Math.min(1, p.fly * 3, (3.4 - p.fly) * 4)); row = 5; } else if (p.dashT > 0) { row = 5; if (d > 1) { sx = 1.25; sy = 0.85; } else { sx = 0.85; sy = 1.2; } } else if (p.moving) { row = Math.floor(p.stride * 4) % 4; up = row % 2 ? 1 : 0; } else row = p.castT < 0.14 ? 4 : Math.floor(t * 2.1) % 2 ? 7 : 0;
    shade(ctx, x, y, up > 8 ? 10 : 14); if (p.hurtT > 0.18) tone = 2; else if (p.inv > 0 && p.dashT <= 0 && p.fly <= 0 && Math.floor(t * 16) % 2 && p.hurtT > -0.4) tone = 1; const sway = Math.floor(t * (p.moving ? 9 : 3)) % 3, hx = [6, -6, -8, 8][d], hy = d === 1 ? -9 : -8, hand = () => { if (!spr(ctx, 'lantern', 1 + (Math.floor(t * 8) % 2), 0, x + hx + (sway === 2 ? 1 : 0), y - up + hy + (sway === 1 ? 1 : 0))) { ctx.fillStyle = '#ffd24a'; ctx.fillRect(x + hx - 2, y - up + hy, 5, 6); } };
    if (p.fly > 0) { streak(ctx, x, y - up - 14, x + 4, y - up - 30, 1, '#fff3ea'); spr(ctx, 'dragon', Math.floor(t * 8) % 4, 0, x + 4, y - up - 34); } if (d === 1) hand(); if (sx !== 1) squash(ctx, name, d, row, x, y - up, sx, sy, tone) || this.plain(x, y - up, g.char.color); else spr(ctx, name, d, row, x, y - up, tone) || this.plain(x, y - up, g.char.color); if (d !== 1) hand();
    // 발밑: 체력과 내달리기
    const W = 18, k = clamp(p.hp / p.maxHp, 0, 1); ctx.fillStyle = '#140c22'; ctx.fillRect(x - 10, y + 3, W + 2, 4); ctx.fillStyle = k > 0.5 ? '#7be06a' : k > 0.25 ? '#ffc84a' : Math.floor(t * 6) % 2 ? '#ffffff' : '#ff5a5a'; ctx.fillRect(x - 9, y + 4, Math.max(1, Math.round(W * k)), 2); for (let i = 0; i < p.maxDash; i++) { ctx.fillStyle = '#140c22'; ctx.fillRect(x - 10 + i * 6, y + 7, 6, 3); ctx.fillStyle = i < p.dashes ? '#a8e8ff' : '#3a4460'; ctx.fillRect(x - 9 + i * 6, y + 8, 4, 1); }
    if (p.slow > 0) { ctx.fillStyle = '#c98be8'; ctx.fillRect(x - 5 + Math.round(Math.sin(t * 8) * 3), y - 2, 2, 2); } if (p.meter >= 1) for (let i = 0; i < 4; i++) { const a = t * 4 + (i * TAU) / 4; ctx.fillStyle = i % 2 ? '#ffffff' : g.char.color; ctx.fillRect(Math.round(x + Math.cos(a) * 10), Math.round(y - 3 + Math.sin(a) * 4), 2, 2); }
    for (const w of g.weapons) { const W0 = WEAPONS[w.id]; if (W0.fire !== 'orbit' || !(w.active > 0)) continue; for (let i = 0; i < w.orbs; i++) { const a = w.angle + (i / w.orbs) * TAU, qx = p.x + Math.cos(a) * w.R - X, qy = p.y - 4 + Math.sin(a) * w.R - Y; if (!spr(ctx, W0.shot, Math.floor(t * 8 + i) % 4, 0, qx, qy)) { ctx.fillStyle = '#f07a9a'; ctx.fillRect(Math.round(qx) - 4, Math.round(qy) - 4, 8, 8); } } }
  }
  plain(x, y, color, r = 6) { const c = this.ctx; c.fillStyle = '#140c22'; c.fillRect(x - r - 1, y - r * 2 - 1, r * 2 + 2, r * 2 + 2); c.fillStyle = color; c.fillRect(x - r, y - r * 2, r * 2, r * 2); c.fillStyle = '#fff'; c.fillRect(x - 3, y - r - 3, 2, 2); c.fillRect(x + 2, y - r - 3, 2, 2); return true; }

  // ── 적: 예고 때 웅크리고 분홍으로 깜빡이고, 맞으면 하얗게 튄다 ──
  foe(g, e, X, Y, t) {
    const ctx = this.ctx, tell = e.st === 'tell' || e.st === 'fuse', blink = tell && Math.floor(t * 12) % 2; let x = Math.round(e.x - X), y = Math.round(e.y - Y), z = 0, sx = 1, sy = 1, row = Math.floor(e.step) % 4, name = e.type, a = 1; const tone = e.flash > 0 ? 2 : blink ? 3 : this.lit(e.x, e.y) ? 0 : 1;
    if (e.go === 'fly') z = 9 + Math.round(Math.sin(t * 5 + e.ph) * 2); if (e.age < 0.3 && e.go !== 'fly') { sy = 0.3 + e.age * 2.4; sx = 1.3 - e.age; } if (e.stun > 0) { row = 0; x += Math.floor(t * 20) % 2; }
    switch (e.st) {
      case 'hop': z = Math.round(Math.sin((1 - e.k / e.k0) * Math.PI) * 15); sy = 1.15; sx = 0.9; row = 1; break; case 'leap': z = Math.round(Math.sin((1 - e.k / e.k0) * Math.PI) * (e.big ? 34 : 13)); break;
      case 'tell': { const k = 1 - e.k / e.k0; sy = 1 - 0.28 * k; sx = 1 + 0.2 * k; if (e.type === 'moth') { z += Math.round(k * 5); sy = 1; } else if (e.type === 'shaman' || e.type === 'elite2') { sy = 1 + 0.18 * Math.sin(k * 14); sx = 1; } x += Math.floor(t * 24) % 2; break; }
      case 'fuse': { const k = 1 - e.k / e.k0; sx = sy = 1 + 0.55 * k + 0.08 * Math.sin(t * 30); break; } case 'rest': case 'stuck': sy = 0.8 + 0.04 * Math.sin(t * 6); sx = 1.15; row = 0; break;
      case 'fade': a = Math.max(0.05, e.k / e.k0); sx = 2 - a; sy = a; break; case 'appear': a = 1 - (e.k / e.k0) * 0.9; sy = a; break; case 'roll': row = Math.floor(t * 18) % 4; break; case 'swoop': z = Math.max(3, z - 5); break; case 'hide': row = 0; if (e.age % 3 < 0.12) x++; break;
    }
    if (e.type === 'soot' || e.type === 'moss' || e.type === 'bigmoss') { const q = Math.max(0, Math.sin(e.age * (e.type === 'soot' ? 6 : e.type === 'moss' ? 7 : 4) + e.ph)); z += Math.round(q * 2); if (sx === 1) { sy = 0.94 + q * 0.12; sx = 1.06 - q * 0.1; } }
    if (a > 0.3) shade(ctx, x, y, e.r * 2 + 3 - Math.min(6, z >> 2)); if (e.type === 'haetae' && !(e.open > 0) && e.a != null) { const c = Math.cos(e.a), s = Math.sin(e.a); ring(ctx, x + c * 2, y - 7 + s * 2, 11, '#e8ecf6', 1, e.a - 0.8, e.a + 0.8); }
    if (e.type === 'shaman') ring(ctx, x, y - 4, 62, '#b06af0', 1, t * 0.7, t * 0.7 + TAU, 3); ctx.globalAlpha = a; const done = Math.abs(sx - 1) < 0.02 && Math.abs(sy - 1) < 0.02 ? spr(ctx, name, e.dir, row, x, y - z, tone) : squash(ctx, name, e.dir, row, x, y - z, sx, sy, tone); ctx.globalAlpha = 1; if (!done) this.plain(x, y - z, e.flash > 0 ? '#ffffff' : blink ? RED : { soot: '#7257b4', coal: '#e63f74', frog: '#5ac24a' }[e.type] || '#8a7ac8', Math.round(e.r));
    this.marks(e, x, y - z, e.big ? 30 : 15, t); if (e.eat > 0) e.eat -= 1 / 60; if (e.type === 'snuff') spr(ctx, 'lick', Math.floor(t * 10) % 4, 0, x, y - z - 13, e.eat > 0 ? 0 : 1);
    if (e.big || e.type === 'haetae' || e.type === 'shaman') { if (e.hp < e.maxHp) { const w = e.big ? 24 : 14; ctx.fillStyle = '#140c22'; ctx.fillRect(x - w / 2 - 1, y + 2, w + 2, 3); ctx.fillStyle = '#ff7a9a'; ctx.fillRect(x - w / 2, y + 3, Math.max(1, Math.round((w * e.hp) / e.maxHp)), 1); } }
  }
  // 불·멈춤·빈틈·표식
  marks(e, x, y, top, t) {
    const ctx = this.ctx; if (e.burn > 0) spr(ctx, 'lick', Math.floor(t * 12 + e.ph) % 4, 0, x + 2, y - top + 7); if (e.healT > 0) { e.healT -= 1 / 60; ctx.fillStyle = '#c08aff'; ctx.fillRect(x + 5, y - top - Math.round((0.5 - e.healT) * 10), 1, 3); ctx.fillRect(x + 4, y - top + 1 - Math.round((0.5 - e.healT) * 10), 3, 1); }
    if (e.stun > 0 || e.open > 0) for (let i = 0; i < 3; i++) { const a = t * 5 + (i * TAU) / 3; ctx.fillStyle = '#ffe27a'; ctx.fillRect(Math.round(x + Math.cos(a) * (top * 0.36)), Math.round(y - top - 2 + Math.sin(a) * 2), 2, 2); } if (e.mark > 0) { ctx.fillStyle = '#9fc4ff'; ctx.fillRect(x - 1, y - top - 3, 2, 2); }
    if (e.open > 0) { const b = Math.round(Math.abs(Math.sin(t * 6)) * 3), q = y - top - 8 - b; ctx.fillStyle = '#140c22'; ctx.fillRect(x - 5, q - 1, 10, 3); ctx.fillRect(x - 3, q + 2, 6, 2); ctx.fillStyle = '#ffe27a'; ctx.fillRect(x - 4, q, 8, 1); ctx.fillRect(x - 3, q + 1, 6, 1); ctx.fillRect(x - 1, q + 2, 2, 1); }
  }

  // ── 우두머리 ──
  crow(g, b, X, Y, t) {
    const ctx = this.ctx; let x = Math.round(b.x - X), y = Math.round(b.y - Y), z = 20 + Math.round(Math.sin(t * 4) * 3), col = [0, 1, 2, 3][Math.floor(t * 8) % 4], sx = 1, sy = 1; const pink = Math.floor(t * 12) % 2, white = b.flash > 0;
    if (b.st === 'dive' || b.st === 'stuck') { const down = b.st === 'stuck', q = dir16(b.a); if (!down) for (let i = 3; i > 0; i--) { ctx.globalAlpha = 0.42 - i * 0.1; spr(ctx, 'dive', q, 0, x - Math.cos(b.a) * i * 14, y - 10 - Math.sin(b.a) * i * 14, 1); ctx.globalAlpha = 1; } else x += Math.round(Math.sin(t * 26) * (b.k > b.k0 - 0.4 ? 2 : 0.6)); shade(ctx, x, y + 2, 34); spr(ctx, 'dive', q, 0, x, y - (down ? 4 : 10), white ? 2 : 0) || this.plain(x, y, '#4a4390', 16); this.marks(b, x, y, 30, t); return; }
    if (b.st === 'come') z += Math.round(clamp(b.k / b.k0, 0, 1) * 120); else if (b.st === 'dive0') { const k = 1 - b.k / b.k0; z = 20 + Math.round(k * 14); x += Math.floor(t * 30) % 2; col = 0; sy = 1 + k * 0.1; } else if (b.st === 'fan') { col = b.k < b.k0 * 0.35 ? 5 : 4; } else if (b.st === 'call' || b.st === 'rain') col = 4 + (Math.floor(t * 9) % 2);
    const tone = white ? 2 : (b.st === 'dive0' || b.st === 'fan' || b.st === 'rain') && pink ? 3 : 0; shade(ctx, x, y, 34 - (z >> 2)); squash(ctx, 'crow', col, 0, x, y - z, sx, sy, tone) || this.plain(x, y - z, '#4a4390', 16); this.marks(b, x, y - z, 50, t);
  }
  serpent(g, b, X, Y, t) { const ctx = this.ctx, x = b.x - X, y = b.y - Y, open = b.open > 0 || b.st === 'rush' ? 1 : 0; this.oval(x, y + 8, 14, 'rgba(8,5,20,.4)'); const jit = b.st === 'dig' ? Math.floor(t * 30) % 2 : 0; if (!spr(ctx, 'serpent', dir16(b.a), open, x + jit, y - 4, b.flash > 0 ? 2 : 0)) this.plain(Math.round(x), Math.round(y) + 8, '#34a184', 13); this.marks(b, Math.round(x), Math.round(y) + 8, 38, t); }
  gloom(g, b, X, Y, t) {
    const ctx = this.ctx; let x = Math.round(b.x - X), y = Math.round(b.y - Y); const come = b.st === 'come' ? clamp(1 - b.k / b.k0, 0.05, 1) : 1, z = 6 + Math.round(Math.sin(t * 2.4) * 3), cast = b.st === 'spiral' || b.st === 'ring' || b.st === 'sweep', tone = b.flash > 0 ? 2 : cast && Math.floor(t * 10) % 2 && b.st !== 'spiral' ? 3 : 0; shade(ctx, x, y, 38); if (b.st === 'tired') y += 3;
    for (let i = 0; i < 6; i++) { const q = (t * 0.8 + i / 6) % 1; ctx.fillStyle = i % 2 ? '#7a53c8' : '#3a1f6e'; ctx.fillRect(Math.round(x + Math.sin(i * 2.4 + t) * 17), Math.round(y - 4 - q * 40), 3, 3); }
    squash(ctx, 'gloom', g.player.y > b.y - 10 ? 0 : 1, Math.floor(t * 6) % 4, x, y - z, (1 + 0.04 * Math.sin(t * 3)) * (2 - come), come * (1 - 0.04 * Math.sin(t * 3)), tone) || this.plain(x, y - z, '#5a37a0', 18);
    if (b.veil) { for (let i = 0; i < 3; i++) ring(ctx, x, y - 22, 32 + i * 2, i === 1 ? '#e8d8ff' : '#7a53c8', i === 1 ? 1 : 2, t * (i % 2 ? 1.5 : -1.2) + i, t * (i % 2 ? 1.5 : -1.2) + i + 5, 4); } this.marks(b, x, y - z, 48, t);
  }
  limb(g, e, X, Y, t) { const ctx = this.ctx, b = e.owner, x = e.x - X, y = e.y - Y, tone = e.flash > 0 ? 2 : 0; if (e.art === 'segment') { const s = e.seg; if (!spr(ctx, 'segment', s < 5 ? 0 : s < 9 ? 1 : s < 12 ? 2 : s < 14 ? 3 : 4, 0, x, y - 3 - Math.round(Math.sin(t * 5 - s * 0.7) * 1.4), tone)) this.plain(Math.round(x), Math.round(y) + 6, '#2f9a7e', Math.max(4, 11 - (s >> 1))); return; } if (b.st === 'come') return; const z = Math.round(e.z || 0); shade(ctx, x, y, 22 - (z >> 2)); const shut = e.st === 'stuck' || e.st === 'fling' || (e.st === 'over' && e.k < 0.3) ? 1 : 0; if (!spr(ctx, 'hand', shut, 0, x, y + 3 - z - (e.st === 'float' ? 8 : 0), e.st === 'aim' && Math.floor(t * 12) % 2 ? 3 : tone)) this.plain(Math.round(x), Math.round(y) - z, '#7a53c8', 8); if (e.open > 0) this.marks({ open: e.open }, Math.round(x), Math.round(y), 22, t); }
  zone(g, z, X, Y, t) {
    const ctx = this.ctx, x = z.x - X, y = z.y - Y; if (z.kind === 'twister') { for (let i = 0; i < 9; i++) { const r = 5 + i * 1.9, a = t * 13 - i * 0.7, yy = y - i * 3.4; for (let k = 0; k < 3; k++) { const q = a + k * 0.5; ctx.fillStyle = k ? '#7ad8a8' : '#eafff2'; ctx.fillRect(Math.round(x + Math.cos(q) * r), Math.round(yy + Math.sin(q) * r * 0.32), 3, 1); } } for (let i = 0; i < 3; i++) { const a = t * 9 + i * 2; spr(ctx, 'needle', dir16(a + 1.6), 0, x + Math.cos(a) * 17, y - 12 + Math.sin(a) * 6); } return; }
    if (z.delay > 0 && !z.kiln) { const k = 1 - z.delay / 0.45, px = lerp(z.sx - X, x, k), py = lerp(z.sy - Y, y, k) - Math.sin(k * Math.PI) * 34; shade(ctx, lerp(z.sx - X, x, k), lerp(z.sy - Y, y, k), 8); spr(ctx, 'pot', Math.floor(t * 14) % 4, 0, px, py); return; }
    if (z.kiln) { spr(ctx, 'hut', 0, 0, x, y + 6) || this.plain(Math.round(x), Math.round(y), '#a8623a', 14); for (let i = 0; i < 3; i++) spr(ctx, 'fire', Math.floor(t * 12 + i * 2) % 6, 0, x - 9 + i * 9, y + 7); return; }
    const name = WEAPONS[z.id]?.evolved ? 'fire2' : 'fire', k = Math.min(1, z.t * 6, (z.dur - z.t) * 3), n = Math.round(clamp(z.r / 4.6, 4, 7)); ctx.globalAlpha = 0.3 * k; this.oval(x, y, z.r * k, name === 'fire2' ? '#6a5af0' : '#ff8a2e'); ctx.globalAlpha = 1; for (let i = 0; i < n; i++) { const a = i * 2.4 + z.x, r = z.r * 0.84 * Math.sqrt((i + 0.5) / n) * k; if (!spr(ctx, name, Math.floor(t * 11 + i * 1.7) % 6, 0, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.75 + 3)) { ctx.fillStyle = '#ff9a2e'; ctx.fillRect(Math.round(x + Math.cos(a) * r) - 3, Math.round(y + Math.sin(a) * r * 0.75) - 7, 6, 9); } }
  }

  // ── 날아가는 것 ──
  shots(g, X, Y, t) {
    const ctx = this.ctx;
    for (const q of g.projectiles) { if (!this.sees(q.x, q.y, 10)) continue; const x = q.x - X, y = q.y - Y, turn = q.shot === 'needle' || q.shot === 'gust', back = 4; if (!turn && q.shot !== 'salt') { ctx.fillStyle = q.tag === 'light' ? '#a8e04a' : '#ff9a3a'; for (let i = 1; i < 4; i++) ctx.fillRect(Math.round(x - (q.vx / q.sp) * back * i), Math.round(y - (q.vy / q.sp) * back * i), 3 - (i >> 1), 3 - (i >> 1)); } if (!spr(ctx, q.shot, turn ? dir16(Math.atan2(q.vy, q.vx)) : Math.floor(t * 12 + q.x * 0.1) % frames(q.shot), 0, x, y)) { ctx.fillStyle = KINDS[q.tag].color; ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4); } }
    for (const q of g.darts) { if (!this.sees(q.x, q.y, 10)) continue; const x = q.x - X, y = q.y - Y; if (q.kind === 'quill') { spr(ctx, 'quill', dir16(Math.atan2(q.vy, q.vx)), 0, x, y) || disc(ctx, x, y, 3, RED); continue; } const c = q.kind === 'spit' ? ['#1a4a5a', '#5ae0d0', '#e8fff8'] : ['#4a0f42', '#ff4f9a', '#ffe6f2'], r = q.r + (Math.floor(t * 10) % 2 ? 0.6 : 0); disc(ctx, x, y, r + 1.6, c[0]); disc(ctx, x, y, r, c[1]); disc(ctx, x - 1, y - 1, r * 0.45, c[2]); }
  }

  // ── 효과 ──
  effects(g, X, Y, t) {
    const ctx = this.ctx; for (const f of g.fx) {
      if (f.t < 0) continue; const x = Math.round(f.x - X), y = Math.round(f.y - Y), k = f.t / f.life;
      switch (f.type) {
        case 'puff': if (!this.sees(f.x, f.y)) break; if (f.foe && k < 0.3) { const q = 1 - k * 2.4; squash(ctx, f.foe, f.dir || 0, Math.floor(f.row || 0) % 4, x, y + 3 - Math.round(k * 12), 2 - q, q, 2); } else spr(ctx, 'puff', Math.floor(k * 6), 0, x, y - 3, this.lit(f.x, f.y) ? 0 : 1); if (f.r > 8) ring(ctx, x, y - 6, f.r + k * 22, '#e8d8ff', 1); for (let i = 0; i < 4; i++) { const a = i * 1.7 + f.x, r = 4 + k * (10 + f.r); ctx.fillStyle = i % 2 ? '#c9aef8' : '#5a4a8c'; if (k < 0.85) ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y - 4 + Math.sin(a) * r * 0.7), 2, 2); } break;
        case 'hit': { const c = KINDS[f.tag]?.color || '#fff'; for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.6, r = 2 + k * 7; ctx.fillStyle = i % 2 ? '#ffffff' : c; ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 2, 2); } break; }
        case 'clink': ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 3 - Math.round(k * 3), y, 2, 1); ctx.fillRect(x + 2 + Math.round(k * 3), y, 2, 1); ctx.fillRect(x, y - 3 - Math.round(k * 3), 1, 2); break;
        case 'wisp': spr(ctx, 'lick', Math.floor(t * 14) % 4, 0, lerp(f.x, f.tx, k) - X, lerp(f.y, f.ty, k) - Y - Math.sin(k * Math.PI) * 14); break;
        case 'boom': spr(ctx, 'flash', Math.min(5, Math.floor(k * 6)), 0, x, y - 2); ring(ctx, x, y, f.r * (0.4 + k * 0.7), k < 0.4 ? '#fff0b0' : '#ff9a3a', k < 0.5 ? 3 : 1); for (let i = 0; i < 8; i++) { const a = i * 0.785 + f.x, r = f.r * (0.3 + k); ctx.fillStyle = i % 2 ? '#ffd86a' : '#ff7a2e'; ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.8 - Math.sin(k * 3) * 6), 2, 2); } break;
        case 'wave': ring(ctx, x, y, f.r * (1 - (1 - k) ** 2), f.color, k < 0.5 ? 3 : 2); ring(ctx, x, y, f.r * (1 - (1 - k) ** 2) * 0.86, '#ffffff', 1, 0, TAU, 3); break;
        case 'sweep': { const s = f.side || 1, a0 = f.a - (f.arc / 2) * s, a1 = f.a + (f.arc / 2) * s, m = lerp(a0, a1, Math.min(1, k * 1.8)), tail = lerp(a0, a1, clamp(k * 1.8 - 0.55, 0, 1)), lo = Math.min(m, tail), hi = Math.max(m, tail); const mid = (lo + hi) / 2, half = (hi - lo) / 2; for (let i = 0; i < 5; i++) ring(ctx, x, y, f.len - i * 2, ['#ffb84a', '#fffbe0', '#ffd86a', '#ff8a2e', '#c8501e'][i], 2, mid - half * (1 - i * 0.17), mid + half * (1 - i * 0.17)); if (f.hot) for (let i = 0; i < 3; i++) spr(ctx, 'lick', Math.floor(t * 14 + i) % 4, 0, x + Math.cos(lerp(lo, hi, i / 2)) * f.len, y + Math.sin(lerp(lo, hi, i / 2)) * f.len + 4); break; }
        case 'bolt': { if (k < 0.65) { let lx = x + ((hash(x, y, 1) * 24) | 0) - 12, ly = -4; const n = 6; for (let i = 1; i <= n; i++) { const nx = i === n ? x : x + ((hash(x, y, i + 2) - 0.5) * 22) * (1 - i / n), ny = lerp(-4, y, i / n); streak(ctx, lx, ly, nx, ny, 3, '#7a9aff'); streak(ctx, lx, ly, nx, ny, 1, '#ffffff'); lx = nx; ly = ny; } } ring(ctx, x, y, f.r * (0.5 + k * 0.6), '#dfe8ff', 2); spr(ctx, 'spark', Math.min(4, Math.floor(k * 5)), 0, x, y); break; }
        case 'flash': ring(ctx, x, y, f.r * Math.min(1, k * 1.6), '#fff0b0', 4); ring(ctx, x, y, f.r * Math.min(1, k * 1.6) * 0.88, '#ffb84a', 2); if (k < 0.3) { ctx.globalAlpha = 0.5 * (1 - k / 0.3); disc(ctx, x, y, f.r * 0.8, '#fff6d8'); ctx.globalAlpha = 1; } break;
        case 'tide': { const m = g.map, r = k * 240; for (let q = Math.floor(Y / T); q <= Math.floor((Y + this.h) / T); q++) for (let c = Math.floor(X / T); c <= Math.floor((X + this.w) / T); c++) { if (c < 0 || q < 0 || c >= N || q >= N) continue; const s = m.shore[q * N + c]; if (s > 2) continue; const d = Math.hypot(c * T + 8 - f.x, q * T + 8 - f.y); if (Math.abs(d - r) < 34) { const u = (d - r + 34) / 68; ctx.globalAlpha = s ? 0.75 : 0.9; ctx.fillStyle = u > 0.7 ? '#ffffff' : u > 0.4 ? '#8fe0ff' : '#3a9ad0'; ctx.fillRect(c * T - X, q * T - Y - Math.round(u * 5), T, T - 4); ctx.globalAlpha = 1; if (u > 0.6 && hash(c, q, 3) < 0.4) spr(ctx, 'water', Math.floor(k * 9) % frames('water'), 0, c * T - X + 8, q * T - Y); } } break; }
        case 'fireworks': for (let i = 0; i < 7; i++) { const q = clamp((k - i * 0.09) * 2.4, 0, 1); if (q <= 0 || q >= 1) continue; const cx = this.w * (0.12 + hash(i, 1, 4) * 0.76), cy = this.h * (0.12 + hash(i, 2, 4) * 0.66), col = ['#ff6a8a', '#ffd24a', '#8fe3a0', '#9fc4ff'][i % 4]; for (let j = 0; j < 14; j++) { const a = (j / 14) * TAU, r = 34 * (1 - (1 - q) ** 2); ctx.fillStyle = j % 2 ? col : '#ffffff'; ctx.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r + q * q * 8), 2, 2); } } break;
        case 'slam': for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, r = (f.r || 14) * (0.7 + k * 0.7); ctx.fillStyle = i % 2 ? '#e8d8c8' : '#a89080'; if (k < 0.8) ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.7 - Math.sin(k * 3.1) * 7), 3 - (k > 0.5), 3 - (k > 0.5)); } spr(ctx, 'ring', Math.min(3, Math.floor(k * 4)), 0, x, y); break;
        case 'splash': spr(ctx, 'water', Math.min(4, Math.floor(k * 5)), 0, x, y - 6); ring(ctx, x, y, (f.r || 14) * (0.5 + k * 0.6), '#8fe0ff', 2); break;
        case 'feather': spr(ctx, 'quill', 4, 0, x, y - 8 - Math.round((1 - Math.min(1, k * 4)) * 40)); if (k > 0.2) ring(ctx, x, y, f.r * k, '#cfc8f0', 1); break;
        case 'rip': streak(ctx, x, y, x + Math.cos(f.a) * f.len, y + Math.sin(f.a) * f.len, Math.max(1, Math.round((1 - k) * 5)), '#ffffff'); break;
        case 'light': glow(ctx, x, y, f.r * (1 - k), f.color, 0.8); break;
      }
    }
  }

  // 떼가 몰려올 쪽을 화면 가장자리에 붉은 꺾쇠로
  chevron(g, X, Y, a) { const ctx = this.ctx, c = Math.cos(a), s = Math.sin(a), px = clamp(g.player.x - X + c * 400, 16, this.w - 16), py = clamp(g.player.y - Y + s * 400, 48, this.h - (this.tall ? 100 : 20)); for (let k = 0; k < 3; k++) for (let i = -6; i <= 6; i++) { const u = k * 5 + Math.abs(i) * 0.8 - 4, x = px + c * u - s * i, y = py + s * u + c * i; ctx.fillStyle = '#140c22'; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 4, 4); } for (let k = 0; k < 3; k++) for (let i = -6; i <= 6; i++) { const u = k * 5 + Math.abs(i) * 0.8 - 4; ctx.fillStyle = k === 1 ? PALE : RED; ctx.fillRect(Math.round(px + c * u - s * i), Math.round(py + s * u + c * i), 2, 2); } }
  // ── 화면 밖을 가리키는 표시: 우두머리와, 꺼져 있는 가장 가까운 석등 ──
  arrows(g, X, Y, t) {
    if (g.over) return; if (this.warn?.t > 0) { if (Math.floor(t * 8) % 3) for (let i = 0; i < (this.warn.a == null ? 8 : 1); i++) this.chevron(g, X, Y, this.warn.a ?? i * 0.785); } const p = g.player, ctx = this.ctx, w = this.w, h = this.h, point = (o, color, art, dy = 0) => { const x = o.x - X, y = o.y - Y; if (x > 6 && y > 30 && x < w - 6 && y < h - 6) return; const a = Math.atan2(o.y - p.y, o.x - p.x), px = clamp(p.x - X + Math.cos(a) * 400, 13, w - 13), py = clamp(p.y - Y + Math.sin(a) * 400, 44, h - (this.tall ? 96 : 16)), b = Math.round(Math.sin(t * 6) * 1.5); disc(ctx, px, py, 8, '#140c22'); ring(ctx, px, py, 8, color, 1); spr(ctx, art, Math.floor(t * 8) % frames(art), 0, px, py + dy); for (let i = 0; i < 4; i++) { ctx.fillStyle = color; const q = 12 + b - i; ctx.fillRect(Math.round(px + Math.cos(a) * q - Math.sin(a) * 0) - (i >> 1), Math.round(py + Math.sin(a) * q) - (i >> 1), 1 + i, 1 + i); } };
    let best = null, d = 1e9; for (const l of g.lamps) if (l.fuel <= 0 && l.cool <= 0 && (!l.first || g.boss?.veil || g.quest?.kind === 'lamp')) { const q = Math.hypot(l.x - p.x, l.y - p.y); if (q < d) { d = q; best = l; } } if (best && (g.boss?.veil || g.quest?.kind === 'lamp' || !g.boss)) point(best, g.boss?.veil ? '#ffffff' : '#ffcf6a', 'lick', 4); if (g.boss && !g.boss.under) point(g.boss, '#ff7a9a', 'dark'); for (const u of g.pickups) if (u.kind === 'chest') point(u, '#ffe27a', 'bag', 7);
  }
}
export { hasArt };
