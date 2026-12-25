import { chromium, firefox, webkit } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { resolve, sep } from 'node:path';
import assert from 'node:assert/strict';

const engine = process.argv[2] || 'chrome';
const browser = await (engine === 'chrome' ? chromium.launch({ channel: 'chrome' }) : { firefox, webkit }[engine].launch());
const server = createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, 'http://localhost');
    const file = resolve('dist', pathname === '/' ? 'index.html' : '.' + pathname);
    assert.ok(file.startsWith(resolve('dist') + sep));
    res.setHeader('Content-Type', file.endsWith('.js') ? 'text/javascript' : 'text/html');
    res.end(await readFile(file));
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const results = {};
try {
  console.log(engine, browser.version());
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const steps = 36;
  const delta = 120;
  page.setDefaultTimeout(5000);
  for (const mode of ['default', 'explicit', 'custom', 'plain', 'patched', 'throttled']) {
    await page.goto('http://127.0.0.1:' + server.address().port + '/?mode=' + mode);
    await page.getByText('Row 1', { exact: true }).waitFor();
    await page.waitForTimeout(300);
    await page.evaluate(() => { window.events.browser.length = window.events.list.length = 0; });
    await page.mouse.move(190, 410);
    for (let i = 0; i < steps; i++) {
      await page.mouse.wheel(0, delta);
      await page.waitForTimeout(12);
    }
    await page.waitForTimeout(400);
    const { browser: dom, list } = await page.evaluate(() => window.events);
    assert.deepEqual(errors, [], mode + ' raised an uncaught browser error');
    assert.ok(Math.abs(dom.at(-1) - steps * delta) <= 1, mode + ' lost wheel distance');
    assert.ok(Math.abs(list.at(-1) - dom.at(-1)) <= 1, mode + ' missed the final offset');
    const mid = list.filter(y => y > 300 && y < dom.at(-1) - 300).length;
    results[mode] = { dom: dom.length, list: list.length, mid, end: dom.at(-1), reported: list.at(-1) };
    console.log(mode, results[mode]);
  }
  for (const [mode, r] of Object.entries(results)) {
    assert.ok(r.dom > 10, mode + ' invalid scroll');
    if (['default','explicit'].includes(mode)) assert.ok(r.mid < 3, mode + ' no longer reproduces');
    else assert.ok(r.mid >= 3, mode + ' missing callbacks');
  }
  assert.ok(results.throttled.list < results.patched.list, 'public throttle ignored');
} finally {
  await browser.close();
  server.close();
}
