// 브라우저 확인: 휴대폰 첫 화면과 손가락 조작, 이어 하기, 지기와 다시 하기, 새벽과 다음 판, 30초 자동 놀이, 적이 가득할 때
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { startServer } from './server.mjs';
import { launch, watchErrors } from './browser.mjs';

let srv, browser;
const SHOTS = process.env.SHOTS_DIR || 'shots', KEY = 'dawn-lampkeepers-v1';
before(async () => { srv = await startServer(0); browser = await launch(); mkdirSync(SHOTS, { recursive: true }); });
after(async () => { await browser?.close(); srv?.close(); });

const phone = async () => { const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), page = await ctx.newPage(); page.setDefaultTimeout(60000); return [page, watchErrors(page), await ctx.newCDPSession(page), ctx]; };
const ready = (page) => page.waitForFunction(() => window.__lamp), mode = (page) => page.evaluate(() => window.__lamp.mode);
const fits = (page) => page.evaluate(() => ({ wide: document.documentElement.scrollWidth <= innerWidth, small: [...document.querySelectorAll('section:not([hidden]) button, #hud:not([hidden]) button, #acts:not([hidden]) button')].filter((b) => { const r = b.getBoundingClientRect(); return r.width && (r.height < 44 || r.width < 44); }).map((b) => b.textContent) }));

test('휴대폰: 한 번 눌러 시작하고 손가락으로 걷고 내달리고 카드를 고른다', async (t) => {
  if (!browser) return t.skip('playwright 없음'); const [page, errors, cdp, ctx] = await phone(), finger = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  await page.goto(srv.url); await ready(page); assert.deepEqual(await fits(page), { wide: true, small: [] }); await page.waitForTimeout(500); await page.screenshot({ path: `${SHOTS}/title-mobile.png` });
  await page.tap('#startRun'); assert.equal(await mode(page), 'play'); await page.waitForTimeout(300); const at = () => page.evaluate(() => { const p = window.__lamp.game.player; return [p.x, p.y, p.dashes, window.__lamp.game.dashed]; }), a = await at();
  await finger('touchStart', [{ x: 150, y: 650, id: 1 }]); await finger('touchMove', [{ x: 186, y: 650, id: 1 }]); await page.waitForTimeout(900); const b = await at(); assert.ok(b[0] > a[0] + 20, `걷기 ${a[0]} → ${b[0]}`);
  const btn = await page.evaluate(() => { const r = document.getElementById('dashBtn').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }); await finger('touchStart', [{ x: 186, y: 650, id: 1 }, { ...btn, id: 2 }]); await page.waitForTimeout(250); assert.equal((await at())[2], 0, '내달리기를 썼다'); await finger('touchEnd', [{ x: 186, y: 650, id: 1 }]); await page.waitForTimeout(200); await finger('touchEnd', []);
  await page.screenshot({ path: `${SHOTS}/play-mobile.png` }); await page.evaluate(() => window.__lamp.giveXp(6)); await page.waitForSelector('#levelup:not([hidden])'); assert.equal(await page.locator('#choices button').count(), 3); assert.deepEqual(await fits(page), { wide: true, small: [] }); await page.screenshot({ path: `${SHOTS}/levelup-mobile.png` });
  const sum = () => page.evaluate(() => { const g = window.__lamp.game; return [...g.weapons, ...g.passives].reduce((n, w) => n + w.level, 0); }), n = await sum(); await page.waitForTimeout(300); await page.locator('#choices button').first().tap(); await page.waitForSelector('#levelup', { state: 'hidden' }); assert.equal(await sum(), n + 1); assert.deepEqual(errors, []); await ctx.close();
});

test('휴대폰: 옛 기록을 읽고, 새로 고친 뒤 하던 판을 잇고, 지면 바로 다시 한다', async (t) => {
  if (!browser) return t.skip('playwright 없음'); const [page, errors, , ctx] = await phone(); await page.goto(srv.url); await page.evaluate((k) => localStorage.setItem(k, JSON.stringify({ coins: 77, upgrades: { might: 1 }, chars: ['sodam', 'haesol', 'mir'], cleared: ['reeds'], best: { reeds: { time: 300, kills: 800, level: 28 } }, runs: 5, kills: 2400, settings: { sound: false, shake: true } })), KEY);
  await page.reload(); await ready(page); assert.deepEqual(await page.evaluate(() => { const s = window.__lamp.save; return [s.coins, s.runs, s.depth.reeds, s.settings.sound]; }), [77, 5, 1, false]); assert.equal(await page.locator('.night-card:not([disabled])').count(), 2, '저수지가 열려 있다');
  await page.tap('.night-card.marsh'); await page.tap('#startRun'); await page.waitForFunction(() => window.__lamp.game?.t > 3); await page.tap('#pauseBtn'); await page.waitForSelector('#pause:not([hidden])'); assert.deepEqual(await fits(page), { wide: true, small: [] }); const was = await page.evaluate(() => [window.__lamp.game.stage.id, Math.round(window.__lamp.game.t)]);
  await page.reload(); await ready(page); await page.tap('#resumeRun'); const now = await page.evaluate(() => [window.__lamp.game.stage.id, Math.round(window.__lamp.game.t)]); assert.equal(now[0], was[0]); assert.ok(Math.abs(now[1] - was[1]) <= 1);
  await page.evaluate(async () => { const { hurtPlayer } = await import('./src/logic.js'), g = window.__lamp.game; g.player.hp = 1; g.player.inv = 0; hurtPlayer(g, 50, 'frog'); }); await page.waitForSelector('#result:not([hidden])'); assert.match(await page.textContent('#resTitle'), /꺼졌다/); assert.deepEqual(await fits(page), { wide: true, small: [] }); assert.ok((await page.evaluate(() => window.__lamp.save.runs)) === 6); await page.waitForTimeout(400); await page.tap('#again'); await page.waitForFunction(() => window.__lamp.mode === 'play' && window.__lamp.game.t < 5); assert.deepEqual(errors, []); await ctx.close();
});

test('키보드만으로: 시작, 새벽 맞이, 별과 다음 판', async (t) => {
  if (!browser) return t.skip('playwright 없음'); const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }); page.setDefaultTimeout(60000); const errors = watchErrors(page); await page.goto(srv.url); await ready(page); await page.waitForTimeout(400); await page.screenshot({ path: `${SHOTS}/title-desktop.png` }); await page.keyboard.press('Enter'); await page.waitForFunction(() => window.__lamp.mode === 'play'); assert.deepEqual(await fits(page), { wide: true, small: [] });
  await page.evaluate(() => { const g = window.__lamp.game; for (const l of g.lamps) l.first = true; g.bossKilled = g.bossSpawned = true; g.player.inv = 1e9; g.t = g.duration - 0.4; }); await page.waitForSelector('#result:not([hidden])'); assert.match(await page.textContent('#resTitle'), /새벽/); assert.equal(await page.locator('.goals .on').count(), 3); assert.deepEqual(await fits(page), { wide: true, small: [] }); await page.waitForTimeout(700); await page.screenshot({ path: `${SHOTS}/dawn-desktop.png` });
  await page.keyboard.press('Enter'); await page.waitForFunction(() => window.__lamp.mode === 'play' && window.__lamp.game.stage.id === 'marsh'); assert.deepEqual(errors, []); await page.close();
});

test('30초 자동 놀이: 오류 없이 시간이 흐르고 적을 물리치며 레벨이 오른다', async (t) => {
  if (!browser) return t.skip('playwright 없음'); const page = await browser.newPage({ viewport: { width: 960, height: 600 } }), errors = watchErrors(page); await page.goto(`${srv.url}?auto=1&seed=5&char=mir`); await page.waitForFunction(() => window.__lamp?.game); await page.waitForTimeout(30000);
  const s = await page.evaluate(() => { const g = window.__lamp.game; return { t: g.t, kills: g.kills, level: g.player.level, enemies: g.enemies.length, fps: window.__lamp.frameStats() }; }); await page.screenshot({ path: `${SHOTS}/autoplay-30s.png` }); console.log('  자동 놀이', JSON.stringify(s)); assert.ok(s.t > 15, `놀이 시간 ${s.t}`); assert.ok(s.kills > 6, `물리침 ${s.kills}`); assert.ok(s.level >= 2, `레벨 ${s.level}`); assert.deepEqual(errors, []); await page.close();
});

test('적이 가득해도 한 장면 계산이 8ms 안이다', async (t) => {
  if (!browser) return t.skip('playwright 없음'); const page = await browser.newPage({ viewport: { width: 960, height: 600 } }), errors = watchErrors(page); await page.goto(`${srv.url}?bench=230&seed=3`); await page.waitForFunction(() => window.__lamp?.game); await page.waitForTimeout(6000); const s = await page.evaluate(() => ({ enemies: window.__lamp.game.enemies.length, ...window.__lamp.frameStats() })); await page.screenshot({ path: `${SHOTS}/bench-230.png` }); console.log('  230마리', JSON.stringify(s)); assert.ok(s.enemies >= 200); assert.ok(s.n > 30, '장면이 돈다'); assert.ok(s.workAvgMs < 8 * (process.env.SLOW || 1), `한 장면 ${s.workAvgMs}ms`); assert.deepEqual(errors, []); await page.close();
});
