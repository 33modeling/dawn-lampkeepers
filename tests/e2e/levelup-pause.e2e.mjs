// 카드를 고르는 동안 멈춤 키를 눌러도, 고른 뒤 놀이가 이어지는지 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './server.mjs';
import { launch, watchErrors } from './browser.mjs';

test('카드 화면에서 Esc·P 를 눌러도 고른 뒤 멈추지 않는다', { timeout: 90000 }, async (t) => {
  const browser = await launch(); if (!browser) { t.skip('playwright 없음'); return; }
  const srv = await startServer(0);
  try {
    const page = await browser.newPage(), errors = watchErrors(page); await page.goto(srv.url); await page.waitForFunction(() => window.__lamp); await page.click('#startRun'); await page.waitForFunction(() => window.__lamp.game && window.__lamp.game.t > 0.2);
    for (const key of ['Escape', 'KeyP']) {
      await page.evaluate(() => window.__lamp.giveXp(90)); await page.waitForSelector('#levelup:not([hidden])'); await page.keyboard.press(key); assert.equal(await page.evaluate(() => window.__lamp.mode), 'cards');
      while (await page.evaluate(() => !!window.__lamp.game.choices)) { await page.keyboard.press('Digit1'); await page.waitForTimeout(80); }
      const at = await page.evaluate(() => window.__lamp.game.t); await page.waitForFunction((v) => window.__lamp.game.t > v + 0.2, at, { timeout: 15000 });
    }
    // 카드를 고르는 중이 아닐 때의 멈춤은 그대로 된다
    await page.keyboard.press('Escape'); await page.waitForSelector('#pause:not([hidden])'); const at = await page.evaluate(() => window.__lamp.game.t); await page.waitForTimeout(400); assert.equal(await page.evaluate(() => window.__lamp.game.t), at); await page.keyboard.press('Escape'); await page.waitForFunction((v) => window.__lamp.game.t > v, at); assert.deepEqual(errors, []);
  } finally { await browser.close(); srv.close(); }
});
