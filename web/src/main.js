// 새벽 등불지기: 화면 흐름과 놀이 고리. 규칙은 logic.js, 그리기는 render.js, 글자와 창은 ui.js, 소리는 audio.js 가 맡는다.
import { CHARACTERS, STAGES, WEAPONS, FOES, DEPTHS, TWISTS } from './data.js';
import { createGame, update, chooseOption, rerollChoices, runReward, scoreOf, spawnEnemy, addXp, snapshot, restore, lightLamp, STEP } from './logic.js';
import { View } from './render.js';
import { Input, autoPilot } from './input.js';
import { loadArt, calm } from './art.js';
import { createUI, josa, toward } from './ui.js';
import * as sound from './audio.js';
import { loadSave, writeSave, buyUpgrade, refundAll, unlockChar, stageOpen, applyRun, cheerOf, dailyOf } from './meta.js';

const $ = (id) => document.getElementById(id), Q = new URLSearchParams(location.search), AUTO = Q.has('auto'), BENCH = +Q.get('bench') || 0, MANUAL = Q.has('manual');
const cv = $('game'), ctx = cv.getContext('2d', { alpha: false }), view = new View(ctx), input = new Input(cv, $('stick'), $('knob')), save = loadSave();
const sel = { stage: STAGES.some((s) => s.id === Q.get('stage')) ? Q.get('stage') : save.lastStage, char: CHARACTERS.some((c) => c.id === Q.get('char')) ? Q.get('char') : save.lastChar, depth: 0 };
sel.depth = save.lastDepth[sel.stage] || 0;
let g = null, mode = 'menu', last = 0, z = 2, freeze = 0, slow = 0, endT = 0, saveT = 0, guard = 0, shown = null, demo = null, seen = { kills: 0, hits: 0 }, learn = { walk: 0, gem: 0, dash: 0, skill: 0 };
const perf = { frames: 0, fps: 0, samples: [], work: [] }, now = () => performance.now(), keep = () => writeSave(save), stageOf = (id) => STAGES.find((s) => s.id === id);

// ── 화면 크기: 놀이의 한 점을 화면의 몇 점으로 키울지 정한다 ─────────────
function resize() {
  const W = innerWidth, H = innerHeight, d = devicePixelRatio || 1; z = Math.max(1, Math.round(Math.max(2, Math.round(Math.sqrt((W * H) / 105000))) * d)) / d;
  const w = Math.ceil(W / z), h = Math.ceil(H / z); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; ctx.imageSmoothingEnabled = false; view.resize(w, h); } cv.style.width = `${w * z}px`; cv.style.height = `${h * z}px`; for (const q of [g, demo]) if (q) q.view = { w, h };
}
addEventListener('resize', resize); resize();

// ── 첫 화면 ───────────────────────────────────────────
// 뒤에서는 고른 등불지기가 고른 판에서 스스로 논다
function showcase() {
  demo = createGame({ stage: sel.stage, character: sel.char, seed: 11 + (save.runs % 7), viewW: cv.width, viewH: cv.height, meta: { might: 4, maxHp: 5, armor: 3 } }); demo.t = 46; demo.rushIdx = 1; for (const l of demo.lamps.slice(0, 3)) lightLamp(demo, l); demo.pending = 0; demo.choices = null; demo.gems.length = 0;
}
function home() { mode = 'menu'; g = null; input.live = false; input.reset(); if (!demo || demo.over || demo.stage.id !== sel.stage || demo.char.id !== sel.char) showcase(); view.open(demo); ui.title(save, sel, dailyOf(save)); ui.show('title'); sound.music('title'); }
function retitle() { const at = buttons().indexOf(document.activeElement); ui.title(save, sel, dailyOf(save)); if (at >= 0) buttons()[at]?.focus({ preventScroll: true }); if (demo.stage.id !== sel.stage || demo.char.id !== sel.char) { showcase(); view.open(demo); } }

const ui = createUI({
  stage(id) { sel.stage = id; sel.depth = save.lastDepth[id] || 0; sound.play('menu'); retitle(); },
  char(id) {
    if (!save.chars.includes(id)) { const c = CHARACTERS.find((x) => x.id === id); if (!unlockChar(save, id)) { sound.play('no'); ui.toast(`엽전이 ${c.cost - save.coins}개 모자란다`); return; } keep(); sound.play('buy'); ui.toast(`${josa(c.name, '이', '가')} 등불을 들었다`); } else sound.play('menu'); sel.char = id; retitle();
  },
  depth(d) { sel.depth = Math.max(0, Math.min(save.depth[sel.stage] || 0, sel.depth + d)); save.lastDepth[sel.stage] = sel.depth; keep(); sound.play('menu'); retitle(); },
  start: () => begin({ stage: sel.stage, char: sel.char, depth: sel.depth }), daily: () => { const d = dailyOf(save); begin({ stage: d.stage, char: sel.char, depth: 0, twist: d.twist, seed: d.seed, day: d.key }); },
  resume() { const s = save.run; if (!s) return; enter(restore(s, { meta: save.upgrades, viewW: cv.width, viewH: cv.height })); },
  shop() { sound.play('menu'); ui.shop(save); ui.show('shop'); }, help() { sound.play('menu'); ui.help(save); ui.show('help'); }, home() { if (now() < guard) return; sound.play('menu'); home(); },
  buy(id) { if (!buyUpgrade(save, id)) { sound.play('no'); return; } keep(); sound.play('buy'); ui.shop(save); $('shop').querySelector(`[data-up="${id}"]:not([disabled])`)?.focus({ preventScroll: true }); }, refund() { const n = refundAll(save); keep(); sound.play('coin'); ui.shop(save); ui.toast(n ? `엽전 ${n}개를 돌려받았다` : '되돌릴 강화가 없다'); },
  sound() { const s = save.settings; if (s.sound && s.music) s.music = false; else if (s.sound) s.sound = false; else s.sound = s.music = true; volume(); retitle(); },
  toggle(k) { save.settings[k] = !save.settings[k]; volume(); ui.pause(g, save); $(`set-${k}`)?.focus({ preventScroll: true }); },
  pause: () => halt(), resumePlay: () => carry(), leave() { save.run = snapshot(g); keep(); sound.play('menu'); home(); }, again() { if (now() < guard) return; const o = shown || optionsOf(g); begin(o); }, next(n) { if (now() < guard) return; sel.stage = n.stage; sel.depth = n.depth; begin({ stage: n.stage, char: sel.char, depth: n.depth }); },
  pick: (i) => { if (now() >= guard) pick(i); }, reroll() { if (rerollChoices(g)) { sound.play('reroll'); ui.levelup(g); } }, dashBtn: () => { input.kind = 'touch'; input.dash(); }, skillBtn: () => { input.kind = 'touch'; input.skill(); },
});
function volume() { sound.setSound(save.settings.sound && !AUTO); sound.setMusic(save.settings.music); keep(); }
const optionsOf = (q) => ({ stage: q.stage.id, char: q.char.id, depth: q.depth, twist: q.twist, day: q.day, seed: q.day ? dailyOf(save, q.day).seed : undefined });

// ── 판의 시작과 끝 ────────────────────────────────────────
// 하던 판을 두고 새로 나가면 그때까지 번 엽전은 받는다
function settle() { if (g && !g.over && !g.noSpawn) save.run = snapshot(g); if (!save.run) return 0; const q = restore(save.run, { meta: save.upgrades }), n = runReward(q); save.coins += n; save.kills += q.kills; save.runs++; save.run = null; return n; }
function begin(o) {
  const back = settle(), st = stageOpen(save, stageOf(o.stage)) || AUTO || Q.has('stage') ? o.stage : 'reeds', ch = o.char; if (!o.day) { sel.stage = st; sel.depth = o.depth || 0; save.lastStage = st; save.lastDepth[st] = sel.depth; } save.lastChar = sel.char = ch;
  const q = createGame({ stage: st, character: ch, meta: save.upgrades, depth: o.depth || 0, twist: o.twist, cheer: o.day ? 0 : cheerOf(save, st, o.depth), seed: o.seed ?? (+Q.get('seed') || (Date.now() ^ (Math.random() * 1e9)) >>> 0), duration: +Q.get('dur') || undefined, viewW: cv.width, viewH: cv.height, noSpawn: BENCH > 0 }); q.day = o.day || null; keep();
  if (BENCH) { const kinds = ['soot', 'leafbat', 'mistgob', 'frog', 'moth', 'mouse', 'eyebud']; for (let i = 0; i < BENCH; i++) { const a = i * 2.4, r = 46 + Math.sqrt(i) * 9, e = spawnEnemy(q, kinds[i % kinds.length], q.player.x + Math.cos(a) * r, q.player.y + Math.sin(a) * r); if (e) e.hp = e.maxHp = 1e9; } q.player.inv = 1e9; }
  enter(q); if (!BENCH) ui.toast(o.day ? `오늘의 밤 · ${TWISTS[q.twist].name}` : `${q.stage.name}${q.depth ? ` · ${DEPTHS[q.depth].name}` : ''}`, 2.2); if (q.twist) ui.say(TWISTS[q.twist].desc, null, 5); else if (q.cheer) ui.say(`마을 사람들의 응원으로 체력이 ${q.cheer * 12}% 늘었다`, null, 5); else if (back > 0) ui.say(`하던 밤을 접고 엽전 ${back}개를 받았다`, null, 3.5);
}
function enter(q) { g = q; shown = null; mode = 'play'; freeze = 0; slow = 0; saveT = 4; seen = { kills: g.kills, hits: 0 }; learn = { walk: 0, gem: 0, dash: 0, skill: 0 }; g.view = { w: cv.width, h: cv.height }; view.open(g); ui.fresh(); ui.slots(g); ui.show(null); ui.hud(g, input.kind); input.reset(); input.live = true; tune(); perf.samples.length = perf.work.length = 0; last = now(); if (g.choices) cards(); }
const tune = () => sound.music(!g ? 'title' : g.boss ? 'boss' : g.t / g.duration < 0.45 ? 'early' : 'deep');
function halt() { if (mode !== 'play') return; mode = 'pause'; input.live = false; input.reset(); save.run = snapshot(g); keep(); sound.play('menu'); ui.pause(g, save); ui.show('pause'); }
function carry() { if (mode !== 'pause') return; mode = 'play'; input.live = true; slow = 0.3; sound.play('menu'); ui.show(null); last = now(); }
function cards() { mode = 'cards'; input.live = false; input.reset(); guard = now() + 220; sound.play('level'); ui.levelup(g); ui.show('levelup'); }
function pick(i) { if (mode !== 'cards' || !chooseOption(g, i)) return; sound.play('pick'); ui.slots(g); if (g.choices) { guard = now() + 120; ui.levelup(g); return; } mode = 'play'; input.live = true; slow = 0.35; ui.show(null); last = now(); }
function finish() {
  mode = 'end'; endT = 0; input.live = false; input.reset(); sound.music(null); const won = g.won, score = scoreOf(g), reward = runReward(g), day = g.day, stars = [won, won && g.bossKilled, won && g.lamps.every((l) => l.first)].map(Number), best = day ? save.daily[day]?.score || 0 : save.best[g.stage.id]?.score || 0;
  if (!g.noSpawn) { const got = applyRun(save, { stageId: g.stage.id, won, time: g.t, kills: g.kills, reward, level: g.player.level, score, stars, depth: g.depth, daily: day, met: [...g.met], evolved: g.weapons.map((w) => w.id) }); keep(); const next = !won || day ? null : got.stage ? { text: `다음 판: ${stageOf(got.stage).name}`, stage: got.stage, depth: 0 } : got.depth ? { text: `${DEPTHS[got.depth].name}에 나가기`, stage: g.stage.id, depth: got.depth } : null; endT = 0; shown = optionsOf(g); ui.result({ g, stars, got, reward, score, best, daily: day, next, coins: save.coins, cheer: won || day ? 0 : cheerOf(save, g.stage.id, g.depth) }); } else shown = optionsOf(g);
}
function reveal() { mode = 'result'; guard = now() + 300; ui.show('result'); if (g.won) sound.play('star'); }

// ── 규칙이 알려 준 일을 소리·글자·흔들림으로 ─────────────────────────
const bump = (n) => { if (save.settings.shake) view.shake = Math.max(view.shake, n); }, buzz = (n) => { if (save.settings.shake && input.kind === 'touch') navigator.vibrate?.(n); };
const HEAR = { dash: 'dash', ready: 'ready', gem: 'gem', coin: 'coin', heal: 'heal', magnet: 'magnet', cracker: 'cracker', oil: 'oil', spit: 'spit', quill: 'quill', charge: 'charge', crash: 'crash', chant: 'chant', slam: 'slam', toll: 'toll', caw: 'caw', splash: 'splash', bolt: 'bolt', tick: 'tell', bosstell: 'tell', out: 'out', levelup: 'level' };
const RUSH = { pack: (f) => `${f} 떼가 몰려온다`, ring: (f) => `${josa(f, '이', '가')} 사방에서 조여 온다`, line: (f) => `${f} 떼가 한쪽에서 밀려온다` };
const TELL = {
  fire: (e) => sound.play(e.id), pop: (e) => sound.play(e.big ? 'boom' : 'pop'), dash: () => { learn.dash = 1; }, skill: () => { learn.skill = 1; sound.play('skill'); freeze = 0.07; bump(5); buzz(25); }, slam: () => bump(3.5), crash: () => bump(4), cracker: () => bump(5), toll: () => bump(1.5), splash: () => bump(2),
  hurt: (e) => { sound.play('hurt'); freeze = Math.max(freeze, 0.06); bump(4 + Math.min(4, e.amount / 6)); buzz(35); }, revive: () => { sound.play('revive'); freeze = 0.2; ui.toast('수호 부적이 등불을 다시 밝혔다', 2.2, 'good'); }, dead: () => { sound.play('dead'); bump(7); buzz(90); }, dawn: () => sound.play('dawn'),
  meet: (e) => { if (save.met.includes(e.foe)) return; save.met.push(e.foe); if (!FOES[e.foe].boss) ui.say(FOES[e.foe].tip, e.foe); }, elite: (e) => { sound.play('elite'); ui.toast(e.n > 1 ? `큰 그을음 ${e.n}마리가 온다` : '큰 그을음이 온다', 2); }, elitedown: () => { sound.play('eliteDown'); freeze = 0.08; bump(5); }, rush: (e) => { sound.play('rush'); ui.toast(RUSH[e.shape](FOES[e.foe].name), 1.8); view.warn = { a: e.shape === 'ring' ? null : e.ang, t: 1.8 }; },
  boss: (e) => { sound.play('bossIn'); tune(); bump(6); ui.toast(FOES[e.id].name, 2.6, 'boss'); ui.say(FOES[e.id].tip, e.id, 6); }, bossdown: () => { sound.play('bossDown'); slow = 1.1; bump(9); buzz(60); tune(); ui.toast('우두머리를 물리쳤다', 2.6, 'good'); }, veil: () => { sound.play('veil'); bump(5); ui.toast('그믐 주인이 장막을 둘렀다', 2.2); ui.say('석등을 하나 켜면 장막이 걷힌다', null, 6); }, unveil: () => { sound.play('unveil'); freeze = 0.1; bump(5); ui.toast('장막이 걷혔다', 1.8, 'good'); },
  chest: (e) => { const r = e.result; ui.slots(g); if (r.type === 'evolve') { sound.play('evolve'); freeze = 0.16; bump(5); ui.toast(`${josa(WEAPONS[r.from].name, '이', '가')} ${toward(WEAPONS[r.to].name)} 진화했다`, 3, 'good'); } else { sound.play('chest'); ui.toast(r.type === 'upgrade' ? `${WEAPONS[r.id].name} ${r.level}단계` : `엽전 ${r.amount}개`, 2, 'good'); } },
  lamp: (e) => { sound.play('light'); if (e.first) { const n = g.lamps.filter((l) => l.first).length; ui.toast(n === g.lamps.length ? '석등을 모두 한 번씩 켰다' : `석등 ${n}/${g.lamps.length}`, 1.4, 'good'); } }, feast: () => { sound.play('feast'); freeze = 0.1; ui.toast('모든 석등이 켜졌다. 복주머니가 나왔다', 2.8, 'good'); }, device: (e) => { sound.play(e.kind === 'belfry' ? 'belfry' : 'toad'); freeze = 0.08; bump(6); buzz(30); }, daybreak: () => { sound.play('light'); ui.toast('해가 뜬다. 우두머리가 약해졌다', 2.4, 'good'); }, quest: (e) => { sound.play(e.done ? 'questDone' : e.fail ? 'questFail' : 'quest'); if (e.done) ui.toast(`부탁을 들어주었다. 엽전 +${e.coins}`, 1.8, 'good'); },
};
function tell() { for (const e of g.events) { if (HEAR[e.type]) sound.play(HEAR[e.type]); TELL[e.type]?.(e); } g.events.length = 0; if (g.kills !== seen.kills) sound.play('kill'); else if (g.hitN !== seen.hits) sound.play('hit'); seen.kills = g.kills; seen.hits = g.hitN; }

// 처음 하는 사람에게 할 일을 하나씩. 해내면 다시 나오지 않는다
const LESSONS = [
  ['walk', (t) => (t ? '아무 데나 누르고 밀면 걷는다' : 'WASD나 방향키로 걷는다'), () => g.t > 0.2, () => learn.walk > 0.6], ['gem', () => '반짝이는 별가루를 주우면 레벨이 오른다', () => g.gems.length > 0, () => g.player.xp > 0 || g.player.level > 1], ['lamp', () => '화살표를 따라가 꺼진 석등 곁에 선다', () => g.t > 9, () => g.lit > 0],
  ['dash', (t) => (t ? '위험하면 오른쪽 아래 단추로 내달린다' : '위험하면 Space로 내달린다'), () => g.t > 20 || g.hurts > 0, () => learn.dash > 0], ['skill', (t) => (t ? '재주가 찼다. 별 단추를 누른다' : '재주가 찼다. E를 누른다'), () => g.player.meter >= 1, () => learn.skill > 0],
];
function teach(dt) { if (AUTO || BENCH) return; if (g.player.moving) learn.walk += dt; for (const [id, text, due, done] of LESSONS) { if (save.taught.includes(id)) continue; if (done()) { save.taught.push(id); keep(); continue; } if (due()) { ui.guide(text(input.kind === 'touch' || (input.kind === 'keys' && matchMedia('(pointer: coarse)').matches))); return; } } ui.guide(''); }

// ── 고리 ─────────────────────────────────────────────
function play(dt) {
  let k = 1; if (freeze > 0) { freeze -= dt; k = 0; } else if (slow > 0) { slow -= dt; k = g.bossKilled && slow > 0.35 ? 0.35 : 0.6; }
  const hero = g.player; input.center.x = (hero.x - view.X) * z; input.center.y = (hero.y - 6 - view.Y) * z; let cmd = AUTO ? null : input.read(dt), left = Math.min(dt, 0.1) * k;
  while (left > 0.0005 && !g.over && !g.choices) { const s = left > 0.022 ? STEP : left; left -= s; if (AUTO) cmd = autoPilot(g, { dt: s }); update(g, s, cmd); } if (!AUTO && k > 0) input.took(cmd);
  tell(); teach(dt); if ((saveT -= dt) <= 0) { saveT = 4; save.run = snapshot(g); keep(); tune(); } if (g.over) finish(); else if (g.choices) { if (AUTO) { while (g.choices) chooseOption(g, 0); ui.slots(g); } else cards(); }
}
function step(dt) {
  const t0 = now(); if (mode === 'play') play(dt); else { input.pad(); if (mode === 'end' && (endT += dt) > (g.won ? 3 : 1.7)) reveal(); }
  if (mode === 'menu') { if (!calm && demo) { for (let left = Math.min(dt, 0.05); left > 0.0005 && !demo.over; left -= STEP) { update(demo, Math.min(STEP, left), autoPilot(demo, { dt: STEP })); while (demo.choices) chooseOption(demo, 0); } demo.events.length = 0; if (demo.over || demo.t > 200) { showcase(); view.open(demo); } } if (demo && (!calm || perf.frames % 30 < 2)) view.draw(demo, dt); } else view.draw(g, mode === 'pause' || mode === 'cards' ? 0 : freeze > 0 ? dt * 0.2 : dt);
  if (g) { ui.hud(g, input.kind); ui.tick(mode === 'pause' ? 0 : dt); } else ui.tick(dt); if (mode === 'play') { perf.work.push(now() - t0); if (perf.work.length > 600) perf.work.shift(); }
}
function frame(t) { requestAnimationFrame(frame); const dt = Math.min(0.25, Math.max(0, (t - last) / 1000)); last = t; if (MANUAL || !dt) return; perf.frames++; perf.fps = perf.fps ? perf.fps * 0.95 + 0.05 / dt : 1 / dt; if (mode === 'play') { perf.samples.push(dt * 1000); if (perf.samples.length > 600) perf.samples.shift(); } step(dt); }

// ── 키보드·게임패드로 창 다루기 ─────────────────────────────────
const buttons = () => [...document.querySelectorAll('section:not([hidden]) button:not([disabled])')].filter((b) => b.offsetParent);
function move(dx, dy) { const L = buttons(), at = L.includes(document.activeElement) ? document.activeElement : null; if (!at) { (L.find((b) => b.classList.contains('first')) || L[0])?.focus(); return; } const c = (b) => { const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, [x, y] = c(at); let best = null, v = 1e9; for (const b of L) { if (b === at) continue; const [u, w] = c(b), along = (u - x) * dx + (w - y) * dy, off = Math.abs((u - x) * dy) + Math.abs((w - y) * dx); if (along > 4 && along + off * 2.2 < v) { v = along + off * 2.2; best = b; } } best?.focus(); best?.scrollIntoView({ block: 'nearest' }); }
const back = () => { if (mode === 'pause') carry(); else if (mode === 'menu' && ui.at !== 'title') { sound.play('menu'); home(); } };
addEventListener('keydown', (e) => {
  if (mode === 'end') { if (endT > 0.7 && /Enter|Space|Escape/.test(e.code) && !e.repeat) reveal(); return; } if (mode === 'play') { if (/^(Escape|KeyP)$/.test(e.code) && !e.repeat) halt(); return; } if (e.code === 'Escape' || (e.code === 'KeyP' && mode === 'pause')) { back(); return; }
  if (mode === 'cards') { const n = /^(?:Digit|Numpad)([1-4])$/.exec(e.code); if (n && !e.repeat) { pick(n[1] - 1); return; } if (e.code === 'KeyR' && !e.repeat) { $('reroll')?.click(); return; } } if (mode === 'result' && e.code === 'KeyR' && !e.repeat) { $('again')?.click(); return; }
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code]; if (d) { e.preventDefault(); move(...d); }
});
input.onPad = (i) => { if (mode === 'play') { if (i === 9) halt(); return; } if (mode === 'end') { if (endT > 0.7) reveal(); return; } if (i >= 12 && i <= 15) move(...[[0, -1], [0, 1], [-1, 0], [1, 0]][i - 12]); else if (i === 0) document.activeElement?.matches?.('button') ? document.activeElement.click() : move(0, 1); else if (i === 1 || i === 9) back(); };
cv.addEventListener('pointerdown', () => { if (mode === 'end' && endT > 0.7) reveal(); });
for (const k of ['pointerdown', 'keydown', 'touchend']) addEventListener(k, () => { if (!AUTO) { sound.unlock(); if (!sound.playing()) (mode === 'play' || mode === 'cards' || mode === 'pause' ? tune() : mode === 'menu' && sound.music('title')); } }, { capture: true, passive: true });
function hide() { if (g && !g.over && !g.noSpawn && !AUTO) { save.run = snapshot(g); keep(); } } addEventListener('pagehide', hide);
document.addEventListener('visibilitychange', () => { sound.hush(document.hidden); if (document.hidden) { hide(); if (!AUTO) halt(); } });

// 시험과 측정에 쓰는 창구
window.__lamp = {
  get game() { return g; }, get mode() { return mode; }, get zoom() { return z; }, save, sel, perf, view, ui, input, start(o = {}) { begin({ stage: sel.stage, char: sel.char, depth: 0, ...o, char: o.char || o.character || sel.char }); }, giveXp(n) { if (g) addXp(g, n); }, step(n = 1, dt = STEP) { for (let i = 0; i < n; i++) step(dt); },
  frameStats() { const s = [...perf.samples].sort((a, b) => a - b), w = [...perf.work].sort((a, b) => a - b), avg = (l) => l.reduce((a, b) => a + b, 0) / (l.length || 1), p95 = (l) => l[Math.floor(l.length * 0.95)] || 0; return { n: s.length, avgMs: avg(s), p95Ms: p95(s), fps: 1000 / (avg(s) || 1), workAvgMs: avg(w), workP95Ms: p95(w) }; },
};
volume(); home(); loadArt(() => { if (mode === 'menu') { if (ui.at === 'title') retitle(); else if (ui.at === 'shop') ui.shop(save); else ui.help(save); } else if (g) { ui.slots(g); if (mode === 'cards') ui.levelup(g); if (mode === 'pause') ui.pause(g, save); } }); if (AUTO || BENCH) begin({ stage: sel.stage, char: sel.char, depth: 0 }); requestAnimationFrame(frame);
