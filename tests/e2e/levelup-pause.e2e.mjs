// 레벨업을 고르는 동안 멈춤 키를 눌러도, 고른 뒤 게임이 이어지는지 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from './server.mjs';
import { launch, watchErrors } from './browser.mjs';

test('레벨업 화면에서 Esc·P 를 눌러도 고른 뒤 멈추지 않는다', { timeout: 60000 }, async (t) => {
  const browser = await launch(); if (!browser) { t.skip('playwright 없음'); return; }
  const srv = await startServer(0);
  try {
    const page = await browser.newPage(), errors = watchErrors(page);
    await page.goto(srv.url); await page.click('#toSelect'); await page.click('#startRun');
    await page.waitForFunction(() => window.__lamp.game && window.__lamp.game.t > 0.2);
    for (const key of ['Escape', 'KeyP']) {
      await page.evaluate(() => window.__lamp.giveXp(500));
      await page.waitForSelector('#levelup:not([hidden])');
      await page.keyboard.press(key);
      while (await page.evaluate(() => !!window.__lamp.game.choices)) { await page.keyboard.press('Digit1'); await page.waitForTimeout(50); }
      const at = await page.evaluate(() => window.__lamp.game.t);
      await page.waitForFunction((v) => window.__lamp.game.t > v + 0.2, at, { timeout: 5000 });
    }
    // 레벨업이 아닐 때의 멈춤은 그대로 된다
    await page.keyboard.press('Escape'); await page.waitForSelector('#pause:not([hidden])');
    assert.deepEqual(errors.filter((e) => !e.includes('404')), []);
  } finally { await browser.close(); await srv.close(); }
});
