// 조작: 키보드, 마우스(누른 쪽으로 걷기), 터치(아무 데나 밀기), 게임패드. 끝에 자동 놀이(봇·시험)가 있다.
import { Flow, solidAt, WALL } from './maps.js';

const R = 46, FULL = 24, HOLD = 0.14; // 손잡이 반지름, 끝까지 민 것으로 치는 거리, 누름을 기억하는 시간(초)
const DASH = new Set(['Space', 'ShiftLeft', 'ShiftRight', 'KeyJ']), SKILL = new Set(['KeyE', 'KeyK', 'KeyQ']);

export class Input {
  constructor(surface, base, knob) {
    this.keys = new Set(); this.base = base; this.knob = knob; this.pads = {}; this.onPad = null; this.center = { x: 0, y: 0 }; this.dashT = 0; this.skillT = 0; this.aim = null; this.kind = 'keys'; this.free();
    addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA/.test(e.target?.tagName)) return; if (e.code.startsWith('Arrow') || e.code === 'Space') { if (this.live) e.preventDefault(); } if (e.repeat) return; this.keys.add(e.code); this.kind = 'keys'; if (this.live) { if (DASH.has(e.code)) this.dash(); if (SKILL.has(e.code)) this.skill(); } });
    addEventListener('keyup', (e) => this.keys.delete(e.code)); addEventListener('blur', () => this.reset());
    surface.addEventListener('contextmenu', (e) => e.preventDefault());
    surface.addEventListener('pointerdown', (e) => {
      if (!this.live) return; e.preventDefault(); const now = performance.now();
      if (e.pointerType === 'mouse') { this.kind = 'mouse'; this.mouse.x = e.clientX; this.mouse.y = e.clientY; if (e.button === 2) this.dash(this.toMouse()); else if (e.button === 1) this.skill(); else this.mouse.on = true; surface.setPointerCapture?.(e.pointerId); return; }
      this.kind = 'touch'; if (this.stick.id != null) { this.dash(); return; } // 다른 손가락으로 톡 치면 내달린다
      const again = now - this.stick.up < 260; surface.setPointerCapture?.(e.pointerId); this.stick = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY, up: 0, again }; this.show();
    });
    surface.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') { this.mouse.x = e.clientX; this.mouse.y = e.clientY; return; } const s = this.stick; if (e.pointerId !== s.id) return; s.x = e.clientX; s.y = e.clientY;
      const dx = s.x - s.ox, dy = s.y - s.oy, d = Math.hypot(dx, dy); if (d > R) { s.ox = s.x - (dx / d) * R; s.oy = s.y - (dy / d) * R; } // 손잡이가 엄지를 따라온다
      if (s.again && d > 12) { s.again = false; this.dash({ x: dx / d, y: dy / d }); } this.show(); // 떼었다가 바로 다시 밀면 내달린다
    });
    const end = (e) => { if (e.pointerType === 'mouse') { if (e.button !== 2) this.mouse.on = false; return; } if (e.pointerId === this.stick.id) { this.stick.id = null; this.stick.up = performance.now(); this.show(); } };
    surface.addEventListener('pointerup', end); surface.addEventListener('pointercancel', end);
  }
  free() { this.stick = { id: null, ox: 0, oy: 0, x: 0, y: 0, up: 0, again: false }; this.mouse = { on: false, x: 0, y: 0 }; }
  reset() { this.keys.clear(); this.free(); this.dashT = this.skillT = 0; this.show(); }
  dash(dir) { this.dashT = HOLD; this.aim = dir || null; }
  skill() { this.skillT = HOLD; }
  toMouse() { const x = this.mouse.x - this.center.x, y = this.mouse.y - this.center.y, d = Math.hypot(x, y) || 1; return { x: x / d, y: y / d, d }; }
  show() { const s = this.stick, on = s.id != null; if (!this.base) return; this.base.hidden = !on; if (!on) return; const dx = s.x - s.ox, dy = s.y - s.oy, d = Math.max(1, Math.hypot(dx, dy) / R); this.base.style.transform = `translate(${s.ox - 56}px, ${s.oy - 56}px)`; this.knob.style.transform = `translate(${dx / d}px, ${dy / d}px)`; }
  // 게임패드 단추는 눌리는 순간만 알린다
  pad() { for (const p of navigator.getGamepads?.() || []) { if (!p) continue; p.buttons.forEach((b, i) => { const was = this.pads[i]; this.pads[i] = b.pressed; if (b.pressed && !was) { this.kind = 'pad'; if (this.live && (i === 0 || i === 5)) this.dash(); else if (this.live && (i === 1 || i === 2 || i === 4)) this.skill(); else this.onPad?.(i); } }); return p; } return null; }
  // 지금 방향과 눌린 단추
  read(dt) {
    let x = 0, y = 0; const k = this.keys, s = this.stick; if (k.has('KeyA') || k.has('ArrowLeft')) x--; if (k.has('KeyD') || k.has('ArrowRight')) x++; if (k.has('KeyW') || k.has('ArrowUp')) y--; if (k.has('KeyS') || k.has('ArrowDown')) y++;
    if (s.id != null) { const dx = s.x - s.ox, dy = s.y - s.oy, d = Math.hypot(dx, dy); if (d > 5) { const m = Math.min(1, d / FULL) / d; x += dx * m; y += dy * m; } }
    if (this.mouse.on) { const a = this.toMouse(); if (a.d > 12) { const m = Math.min(1, a.d / 40); x += a.x * m; y += a.y * m; } }
    const p = this.pad(); if (p) { const ax = p.axes[0] || 0, ay = p.axes[1] || 0; if (Math.hypot(ax, ay) > 0.22) { x += ax; y += ay; } if (p.buttons[14]?.pressed) x--; if (p.buttons[15]?.pressed) x++; if (p.buttons[12]?.pressed) y--; if (p.buttons[13]?.pressed) y++; }
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } this.dashT -= dt; this.skillT -= dt; return { x, y, dash: this.dashT > 0 ? 1 : 0, aim: this.aim, skill: this.skillT > 0 ? 1 : 0 };
  }
  // 규칙이 받아 간 누름을 지운다
  took(cmd) { if (!cmd.dash) this.dashT = 0; if (!cmd.skill) this.skillT = 0; }
}

// ── 자동 놀이 ──────────────────────────────────────────
// 0.16초마다 열여섯 쪽을 견주어 덜 위험하고 얻을 것이 있는 쪽으로 간다. slip 은 못 보고 지나치는 정도
const SEE = [0.1, 0.22, 0.38, 0.62], OUT = { x: 0, y: 0 };
function goalOf(g, b) {
  const p = g.player, far = (o) => Math.hypot(o.x - p.x, o.y - p.y); let best = null, v = 0; const put = (o, w) => { const q = w / (far(o) + 40); if (q > v) { v = q; best = { x: o.x, y: o.y }; } };
  for (const u of g.pickups) put(u, u.kind === 'chest' ? 60 : u.kind === 'rice' ? (p.hp < p.maxHp * 0.7 ? 60 : 0) : u.kind === 'coin' ? 5 : 22);
  for (const l of g.lamps) if (l.fuel <= 0 && l.cool <= 0) put({ x: l.x, y: l.y + 12 }, g.boss?.veil ? 400 : l.first ? 12 : 34); if (p.hp < p.maxHp * 0.5) for (const l of g.lamps) if (l.fuel > 6) put({ x: l.x + 14, y: l.y + 12 }, 26);
  for (const d of g.devices) if (d.cool <= 0 && g.enemies.length > 26) put({ x: d.x, y: d.y + 12 }, 20); if (!g.boss?.veil) { let n = 0; for (const q of g.gems) if (!q.pull && n++ < 90) put(q, 5 + q.v * 1.5); }
  const s = g.boss; if (s && !s.veil && !s.under) { const a = Math.atan2(p.y - s.y, p.x - s.x) + 0.35, r = s.open > 0 ? 44 : 84; put({ x: s.x + Math.cos(a) * r, y: s.y + Math.sin(a) * r }, 26); } b.goal = best; if (best) b.flow.aim(best.x, best.y);
}
function risk(g, near, x, y, t) {
  let v = 0; const p = g.player;
  for (const e of near.foes) { const d = Math.hypot(e.x + e.vx * t - x, e.y + e.vy * t - y) - e.r * 0.85 - p.r; v += d < 1.5 ? (30 + e.dmg) * (1.1 - t) : d < 40 ? 13 / (d + 4) : 0; }
  for (const q of near.darts) { const d = Math.hypot(q.x + q.vx * t - x, q.y + q.vy * t - y + 4) - q.r - p.r; v += d < 2 ? 44 : d < 14 ? 5 / (d + 2) : 0; }
  for (const h of near.haz) {
    const w = Math.max(0, h.delay); if (h.kind === 'circle') { if (Math.hypot(x - h.x, y - h.y) < h.r + 4) v += Math.abs(t - w) < 0.2 ? 60 : w < 0.9 ? 7 : 2; } else if (h.kind === 'line') { const c = Math.cos(h.a), s = Math.sin(h.a), dx = x - h.x, dy = y - h.y, u = dx * c + dy * s, k = Math.abs(-dx * s + dy * c); if (u > -10 && u < h.len + 10 && k < h.w / 2 + 8) v += 34 + (h.w / 2 + 8 - k) * 2; } else if (h.kind === 'ring') { const d = Math.hypot(x - h.x, y - h.y), r = h.r + h.sp * t; let safe = false; if (h.gap != null) { const a = Math.atan2(y - h.y, x - h.x) - h.gap; safe = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.4; } if (!safe && Math.abs(d - r) < 9 && r < h.max + 6) v += 46; } else if (Math.hypot(x - h.x, y - h.y) < h.r + 3) v += 6;
  }
  return v;
}
export function autoPilot(g, o = {}) {
  const p = g.player, b = (g.bot ||= { t: 0, gt: 0, flow: new Flow(g.map), goal: null, x: 0, y: 0, R: o.random || Math.random }); b.t -= o.dt ?? 1 / 60; if (b.t > 0) return { x: b.x, y: b.y, dash: b.dash && b.dash--, skill: b.skill };
  b.t = 0.16; if ((b.gt -= 0.16) <= 0 || !b.goal) { b.gt = 0.45; goalOf(g, b); }
  const near = { foes: [], darts: [], haz: g.hazards }, slip = o.slip ?? 0.2, blind = b.R() < slip; for (const e of g.enemies) if (!e.dead && !e.under && !e.quiet && Math.abs(e.x - p.x) < 120 && Math.abs(e.y - p.y) < 120) near.foes.push(e); if (!blind) for (const q of g.darts) if (Math.abs(q.x - p.x) < 120 && Math.abs(q.y - p.y) < 120) near.darts.push(q); if (blind) near.haz = [];
  const v = 74 * g.stats.speed * (p.slow > 0 ? 0.6 : 1), m = g.map, free = (x, y) => !solidAt(m, x - 4, y) && !solidAt(m, x + 4, y); let gx = 0, gy = 0; if (b.goal) { b.flow.dir(p.x, p.y, OUT); gx = OUT.x; gy = OUT.y; }
  let best = 1e9, bx = 0, by = 0, still = 0;
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * Math.PI * 2, dx = i === 16 ? 0 : Math.cos(a), dy = i === 16 ? 0 : Math.sin(a); let x = p.x, y = p.y, t0 = 0, c = 0, stuck = 0;
    for (const t of SEE) { const d = v * (t - t0); t0 = t; if (free(x + dx * d, y + dy * d)) { x += dx * d; y += dy * d; } else if (free(x + dx * d, y)) x += dx * d; else if (free(x, y + dy * d)) y += dy * d; else stuck = 1; c += risk(g, near, x, y, t); }
    c -= (dx * gx + dy * gy) * 2.6; c += stuck * 6; c -= (dx * b.x + dy * b.y) * 0.5; if (i === 16) { still = c; c += 1.2; if (b.goal && Math.hypot(b.goal.x - p.x, b.goal.y - p.y) < 14) c -= 4; } c += b.R() * slip * 4; if (c < best) { best = c; bx = dx; by = dy; }
  }
  b.x = bx; b.y = by; b.dash = 0; void still;
  if (p.dashes > 0 && p.dashT <= 0 && best > 34 && p.inv <= 0.05 && b.R() > slip) { // 어느 쪽으로 걸어도 다치면 내달린다
    let low = best * 0.8, q = null; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, x = p.x + Math.cos(a) * 46, y = p.y + Math.sin(a) * 46; if (!free(x, y) || !free(p.x + Math.cos(a) * 23, p.y + Math.sin(a) * 23)) continue; const c = risk(g, near, x, y, 0.3) * 2 + risk(g, near, x, y, 0.5); if (c < low) { low = c; q = a; } } if (q != null) { b.x = Math.cos(q); b.y = Math.sin(q); b.dash = 2; }
  }
  let n = 0; for (const e of near.foes) if (Math.hypot(e.x - p.x, e.y - p.y) < 95) n++; b.skill = p.meter >= 1 && (n > 9 || p.hp < p.maxHp * 0.45 || (g.boss && !g.boss.veil)) ? 1 : 0;
  return { x: b.x, y: b.y, dash: b.dash && b.dash--, skill: b.skill };
}
export { WALL };
