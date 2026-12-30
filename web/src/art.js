// 그림: 묶음 한 장(art/lamp.webp) 읽기, 점그림·숫자·고리 찍기, 땅 굽기, 불빛.
// 한 점은 놀이 화면의 한 점이다. 그림이 늦게 오거나 못 와도 도형으로 놀 수 있다.
import { MAP } from './art-map.js';
import { T, N, G, PROP, noise, hash } from './maps.js';

export const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const canvas = (w, h) => (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h }));

// ── 묶음 ──────────────────────────────────────────
// 0 그대로, 1 어둠 속(푸르게 어둡다), 2 하얗게(맞는 순간), 3 분홍(예고)
const sheets = [null, null, null, null];
export const hasArt = () => !!sheets[0];
export function useSheet(im) {
  const w = im.width, h = im.height, copy = (tint, op) => { const c = canvas(w, h), x = c.getContext('2d'); x.drawImage(im, 0, 0); if (tint) { x.globalCompositeOperation = op; x.fillStyle = tint; x.fillRect(0, 0, w, h); if (op === 'multiply') { x.globalCompositeOperation = 'destination-in'; x.drawImage(im, 0, 0); } } return c; };
  sheets[0] = copy(); sheets[1] = copy('#8f97d8', 'multiply'); sheets[2] = copy('#ffffff', 'source-in'); sheets[3] = copy('#ff5a86', 'source-in'); texels = null;
}
export function loadArt(done) {
  if (typeof Image === 'undefined') return;
  const url = new URL('../art/lamp.webp', import.meta.url).href, im = new Image(); let again = 1;
  im.onload = () => { useSheet(im); done?.(); }; im.onerror = () => { if (again-- > 0) setTimeout(() => { im.src = `${url}?1`; }, 1500); }; im.src = url;
}
export const size = (name) => MAP[name];
export const frames = (name) => MAP[name][4];
// 발 자리(x, y)에 맞춰 찍는다
export function spr(ctx, name, col, row, x, y, tone = 0) {
  const m = MAP[name]; if (!sheets[0] || !m) return false; const w = m[2], h = m[3];
  ctx.drawImage(sheets[tone], m[0] + (col % m[4]) * w, m[1] + (row % m[5]) * h, w, h, Math.round(x) - m[6], Math.round(y) - m[7], w, h); return true;
}
// 납작하게·길쭉하게: 뛰기 앞뒤의 웅크림과 늘어남
export function squash(ctx, name, col, row, x, y, sx, sy, tone = 0) {
  const m = MAP[name]; if (!sheets[0] || !m) return false; const w = Math.max(2, Math.round(m[2] * sx)), h = Math.max(2, Math.round(m[3] * sy));
  ctx.drawImage(sheets[tone], m[0] + (col % m[4]) * m[2], m[1] + (row % m[5]) * m[3], m[2], m[3], Math.round(x - m[6] * sx), Math.round(y - m[7] * sy), w, h); return true;
}
export function icon(name, z = 2) { const m = MAP[name], cv = document.createElement('canvas'); if (!m) return cv; cv.width = m[2] * z; cv.height = m[3] * z; cv.className = 'ico'; const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; if (sheets[0]) c.drawImage(sheets[0], m[0], m[1], m[2], m[3], 0, 0, cv.width, cv.height); else { c.fillStyle = '#f6c453'; c.fillRect(z * 5, z * 5, z * 8, z * 8); } return cv; }

// ── 숫자(5×7점) ───────────────────────────────────────
const GLYPH = { 0: '0e11131519110e', 1: '040c040404040e', 2: '0e11010204081f', 3: '1f02040201110e', 4: '02060a121f0202', 5: '1f101e0101110e', 6: '0608101e11110e', 7: '1f010204080808', 8: '0e11110e11110e', 9: '0e11110f01020c', '!': '04040404040004', '+': '0004041f040400', '-': '0000001f000000', '.': '00000000000606' };
const digits = {};
export function number(ctx, text, x, y, color, big) {
  const s = String(text), k = `${s}${color}`; let cv = digits[k];
  if (!cv) { if (Object.keys(digits).length > 500) for (const q in digits) delete digits[q]; cv = canvas(s.length * 6 + 2, 9); const c = cv.getContext('2d'); for (const [ox, oy, col] of [[0, 1, '#140c22'], [2, 1, '#140c22'], [1, 0, '#140c22'], [1, 2, '#140c22'], [1, 1, color]]) { c.fillStyle = col; for (let i = 0; i < s.length; i++) { const g = GLYPH[s[i]]; if (g) for (let r = 0; r < 7; r++) { const b = parseInt(g.slice(r * 2, r * 2 + 2), 16); for (let q = 0; q < 5; q++) if (b & (16 >> q)) c.fillRect(i * 6 + q + ox, r + oy, 1, 1); } } } digits[k] = cv; }
  const w = cv.width, z = big ? 2 : 1; ctx.drawImage(cv, 0, 0, w, 9, Math.round(x - (w * z) / 2), Math.round(y - 9 * z), w * z, 9 * z);
}

// ── 점으로 찍은 고리와 판 ─────────────────────────────────
export function ring(ctx, x, y, r, color, w = 1, a0 = 0, a1 = Math.PI * 2, gap = 0) {
  if (r < 1) return; ctx.fillStyle = color; const n = Math.max(8, Math.ceil(r * (a1 - a0) * 1.05)); let lx = 1e9, ly = 1e9;
  for (let i = 0; i <= n; i++) { if (gap && Math.floor(i / gap) % 2) continue; const a = a0 + ((a1 - a0) * i) / n, px = Math.round(x + Math.cos(a) * r - w / 2), py = Math.round(y + Math.sin(a) * r - w / 2); if (px === lx && py === ly) continue; lx = px; ly = py; ctx.fillRect(px, py, w, w); }
}
export function disc(ctx, x, y, r, color) { ctx.fillStyle = color; const R = Math.round(r); for (let j = -R; j <= R; j++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - j * j))); if (w) ctx.fillRect(Math.round(x) - w, Math.round(y) + j, w * 2, 1); } }
export function streak(ctx, x0, y0, x1, y1, w, color, step = 1) { ctx.fillStyle = color; const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / step)), h = w / 2; for (let i = 0; i <= n; i++) ctx.fillRect(Math.round(x0 + ((x1 - x0) * i) / n - h), Math.round(y0 + ((y1 - y0) * i) / n - h), w, w); }

// ── 불빛: 단계로 끊고 점으로 섞은 둥근 빛 ────────────────────────
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16), glows = new Map();
export const rgbOf = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export function dither(w, h, color, n, top, power) {
  const cv = canvas(w, h), c = cv.getContext('2d'), im = c.createImageData(w, h), d = im.data, [r, g, b] = rgbOf(color);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = Math.max(0, Math.min(1, power(x, y))) * n, k = Math.min(n, Math.floor(v) + (v % 1 > B4[(y & 3) * 4 + (x & 3)] ? 1 : 0)); if (k) { const o = (y * w + x) * 4; d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = (255 * top * k) / n; } }
  c.putImageData(im, 0, 0); return cv;
}
export function glow(ctx, x, y, r, color, a = 1) {
  r = Math.max(4, Math.round(r / 4) * 4); const key = color + r; let cv = glows.get(key); if (!cv) glows.set(key, cv = dither(r * 2, r * 2, color, 7, 1, (i, j) => Math.max(0, 1 - Math.hypot(i - r + 0.5, j - r + 0.5) / r) ** 1.35));
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.drawImage(cv, Math.round(x) - r, Math.round(y) - r); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
const shades = {};
export function shade(ctx, x, y, w) { w = Math.max(4, Math.round(w)); const h = Math.max(2, Math.min(13, Math.round(w * 0.42))); let cv = shades[w]; if (!cv) { cv = shades[w] = canvas(w, h); const c = cv.getContext('2d'); c.fillStyle = 'rgba(8,5,20,.42)'; for (let j = 0; j < h; j++) { const q = Math.sqrt(Math.max(0, 1 - ((j + 0.5 - h / 2) / (h / 2)) ** 2)), k = Math.round((w * q) / 2); c.fillRect(Math.round(w / 2 - k), j, k * 2, 1); } } ctx.drawImage(cv, Math.round(x - w / 2), Math.round(y - h / 2)); }

// ── 땅 굽기 ───────────────────────────────────────────
// 128점 조각을 필요할 때 한 번만 만든다. 재료가 만나는 곳은 잡음으로 구불구불하게 잇는다.
const TEX = ['t_grass', 't_grass', 't_field', 't_soil', 't_sand', 't_stone', 't_moss', 't_water', 't_plankV'];
const PLAIN = ['#74b322', '#4a952d', '#98933a', '#b5501f', '#ffb060', '#ffdc9a', '#8fae70', '#6ec4ea', '#f8a23a'];
const RIM = [null, null, '#5f7d28', '#8f3a1c', '#e8743a', '#c79a72', '#5c6b48', '#2f6f96', null], FRINGE = [null, null, '#4a8a28', '#4a8a28', '#4a8a28', '#6a8a4a', '#3a6a2c', '#5a3a34', null];
let texels = null;
const px = (h) => { const [r, g, b] = rgbOf(h); return (255 << 24 | b << 16 | g << 8 | r) >>> 0; };
function readTexels() {
  if (texels) return texels; texels = {};
  if (sheets[0]) { const c = sheets[0].getContext('2d'); for (const k of [...new Set(TEX), 't_plankH']) { const m = MAP[k]; texels[k] = []; for (let i = 0; i < m[4]; i++) texels[k].push(new Uint32Array(c.getImageData(m[0] + i * 16, m[1], 16, 16).data.slice().buffer)); } } else TEX.forEach((k, i) => { const a = new Uint32Array(256).fill(px(PLAIN[i])), b = px(PLAIN[Math.max(0, i - 1)]); for (let q = 0; q < 14; q++) a[Math.floor(hash(q, i, 3) * 256)] = b; texels[k] = [a]; });
  texels.t_plankH ||= texels.t_plankV; return texels;
}
export const CHUNK = 128;
export class Ground {
  constructor(map) { this.m = map; this.tiles = new Map(); this.art = hasArt(); this.lying = new Map(); for (const p of map.props) { const k = p.k, m = MAP[k], w = m ? m[2] : p.w * T, h = m ? m[3] : p.h * T, x = p.c * T + p.w * 8 - (w >> 1), y = (p.r + p.h) * T - h; for (let j = Math.floor(y / CHUNK); j <= Math.floor((y + h + 4) / CHUNK); j++) for (let i = Math.floor((x - 3) / CHUNK); i <= Math.floor((x + w + 3) / CHUNK); i++) { const q = `${i},${j}`; if (!this.lying.has(q)) this.lying.set(q, []); this.lying.get(q).push([p, x, y, w, h]); } } for (const l of this.lying.values()) l.sort((a, b) => a[2] + a[4] - b[2] - b[4]); }
  // (x, y)에서 가로 w, 세로 h 만큼 보이는 땅을 그린다. budget 은 이번 장면에 새로 구울 조각 수
  draw(ctx, x, y, w, h, budget = 99) {
    if (this.art !== hasArt()) { this.tiles.clear(); this.art = hasArt(); }
    for (let j = Math.floor(y / CHUNK); j * CHUNK < y + h; j++) for (let i = Math.floor(x / CHUNK); i * CHUNK < x + w; i++) { const k = `${i},${j}`; let cv = this.tiles.get(k); if (!cv) { this.tiles.set(k, cv = this.bake(i, j)); budget--; } ctx.drawImage(cv, i * CHUNK - x, j * CHUNK - y); }
    // 걸어갈 쪽 바깥 조각을 한 장면에 하나씩 미리 굽는다
    for (let j = Math.floor(y / CHUNK) - 1; budget > 0 && j * CHUNK < y + h + CHUNK; j++) for (let i = Math.floor(x / CHUNK) - 1; i * CHUNK < x + w + CHUNK; i++) { const k = `${i},${j}`; if (!this.tiles.has(k)) { this.tiles.set(k, this.bake(i, j)); return; } }
  }
  mat(c, r) { return this.m.ground[Math.max(0, Math.min(N - 1, r)) * N + Math.max(0, Math.min(N - 1, c))]; }
  bake(ci, cj) {
    const cv = canvas(CHUNK, CHUNK), ctx = cv.getContext('2d'), im = ctx.createImageData(CHUNK, CHUNK), out = new Uint32Array(im.data.buffer), tx = readTexels(), seed = this.m.seed, near = new Uint8Array(9);
    const tile = (c, r, g) => { if (g === G.PLANK) { let a = 0, b = 0; for (let i = 1; i < 4; i++) { a += (this.mat(c - i, r) === g) + (this.mat(c + i, r) === g); b += (this.mat(c, r - i) === g) + (this.mat(c, r + i) === g); } const k = a >= b ? 't_plankV' : 't_plankH'; return tx[k][hash(c, r, 8) < 0.25 ? 1 % tx[k].length : 0]; } const set = tx[TEX[g]]; if (g <= G.DEEP) return set[Math.min(set.length - 1, g)]; const h = hash(c, r, seed + 2); return set[h < 0.72 ? 0 : 1 + Math.floor(((h - 0.72) / 0.28) * (set.length - 1)) % Math.max(1, set.length - 1)] || set[0]; };
    for (let tr = 0; tr < 8; tr++) for (let tc = 0; tc < 8; tc++) {
      const c = ci * 8 + tc, r = cj * 8 + tr; let same = true; const own = this.mat(c, r); for (let k = 0; k < 9; k++) { near[k] = this.mat(c - 1 + (k % 3), r - 1 + ((k / 3) | 0)); if (near[k] !== own) same = false; }
      const base = tile(c, r, own), ox = tc * 16, oy = tr * 16;
      if (same || own === G.PLANK) { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) out[(oy + y) * CHUNK + ox + x] = base[y * 16 + x]; if (own === G.PLANK) for (let q = 0; q < 16; q++) { if (near[1] === G.WATER) out[oy * CHUNK + ox + q] = px('#7a3a1c'); if (near[3] === G.WATER) out[(oy + q) * CHUNK + ox] = px('#7a3a1c'); if (near[5] === G.WATER) out[(oy + q) * CHUNK + ox + 15] = px('#7a3a1c'); if (near[7] === G.WATER) { out[(oy + 14) * CHUNK + ox + q] = px('#b5501f'); out[(oy + 15) * CHUNK + ox + q] = px('#5a2a1c'); } } continue; }
      const mats = [...new Set(near)].filter((g) => g !== G.PLANK).sort((a, b) => b - a), low = mats[mats.length - 1], tex = mats.map((g) => tile(c, r, g)), wet = near.includes(G.PLANK);
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        const gx = c * 16 + x, gy = r * 16 + y, u = (x + 0.5) / 16 - 0.5, v = (y + 0.5) / 16 - 0.5, i0 = u < 0 ? 0 : 1, j0 = v < 0 ? 0 : 1, fu = u < 0 ? u + 1 : u, fv = v < 0 ? v + 1 : v, wob = (noise(gx / 8, gy / 8, seed) - 0.5) * 0.42 + (noise(gx / 3, gy / 3, seed + 1) - 0.5) * 0.2; let col = 0;
        for (let q = 0; q < mats.length; q++) {
          const g = mats[q]; if (g === low) { col ||= tex[q][y * 16 + x]; break; }
          // 이 재료(와 그 위 재료)가 차지하는 정도. 다리는 물로 친다
          const is = (k) => { const n = near[k] === G.PLANK ? (wet && g === G.WATER ? G.WATER : near[k]) : near[k]; return n === g ? 1 : 0; };
          const a = is(j0 * 3 + i0) * (1 - fu) + is(j0 * 3 + i0 + 1) * fu, b = is(j0 * 3 + 3 + i0) * (1 - fu) + is(j0 * 3 + 4 + i0) * fu, k = a * (1 - fv) + b * fv + wob;
          if (k > 0.5) { if (g === G.WATER) col = k < 0.58 ? px('#2f6f96') : k < 0.7 ? px('#46a8d4') : tex[q][y * 16 + x]; else col = RIM[g] && k < 0.565 ? px(RIM[g]) : tex[q][y * 16 + x]; break; }
          if (k > 0.44 && FRINGE[g] && !col) { col = px(FRINGE[g]); break; }
          if (g === G.WATER && k > 0.33) { col = px(k > 0.4 ? '#a8623a' : '#d0894e'); break; }
        }
        out[(oy + y) * CHUNK + ox + x] = col;
      }
    }
    ctx.putImageData(im, 0, 0); const X = ci * CHUNK, Y = cj * CHUNK;
    if (hasArt()) for (const d of this.m.decals) if (d.x > X - 20 && d.x < X + CHUNK + 20 && d.y > Y - 4 && d.y < Y + CHUNK + 20) spr(ctx, d.k, 0, 0, d.x - X, d.y - Y);
    const list = this.lying.get(`${ci},${cj}`) || [];
    for (const [p, x, y, w, h] of list) if (!/^(sign|flag|fence)/.test(p.k)) shade(ctx, x + w / 2 - X, y + h - 1 - Y, w + 5);
    for (const [p, x, y, w, h] of list) { if (p.k === 'belfry') continue; const m = MAP[p.k]; if (hasArt() && m) ctx.drawImage(sheets[0], m[0], m[1], m[2], m[3], x - X, y - Y, m[2], m[3]); else plainProp(ctx, p, p.c * T - X, p.r * T - Y); }
    return cv;
  }
}
function plainProp(ctx, p, x, y) {
  const w = p.w * T, h = p.h * T, leaf = /tree|pine|bush|fern|bloom/.test(p.k), wood = /house|hall|hut|cart|gate|barrel|boxes|stump|belfry|boat/.test(p.k);
  ctx.fillStyle = '#140c22'; ctx.fillRect(x, y + 2, w, h - 2); ctx.fillStyle = leaf ? '#3f8a2e' : wood ? '#b5622e' : '#8a6a5c'; ctx.fillRect(x + 1, y + 3, w - 2, h - 6); ctx.fillStyle = leaf ? '#74b322' : wood ? '#e08a42' : '#b08a78'; ctx.fillRect(x + 3, y + 4, w - 8, Math.max(2, (h >> 1) - 4));
}
export { PROP };
