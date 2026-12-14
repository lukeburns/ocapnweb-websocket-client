// The netlayer in headless Chromium, dialing Endo's WebSocket netlayer in
// this process. Skipped when no browser is installed
// (npx playwright-core install chromium).
import { makePeer } from './_endo.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { E } from '@endo/eventual-send';
import { Far } from '@endo/pass-style';

const here = new URL('.', import.meta.url).pathname;

const launch = async () => {
  for (const options of [{}, { channel: 'chrome' }]) {
    try {
      // eslint-disable-next-line no-await-in-loop
      return await chromium.launch({ ...options, headless: true });
    } catch {
      // try the next way of finding a browser
    }
  }
  return undefined;
};

const browser = await launch();
test.after(() => browser?.close());

test('dials an Endo peer from a web page', { skip: browser ? false : 'no Chromium available' }, async t => {
  const bundle = await build({
    entryPoints: [`${here}fixtures/page.js`],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'browser',
    alias: { 'node:crypto': `${here}fixtures/node-crypto.js` },
    logLevel: 'silent',
  });
  const http = createServer((request, response) => {
    if (request.url.startsWith('/page.js')) {
      response.setHeader('content-type', 'text/javascript').end(bundle.outputFiles[0].text);
    } else {
      response.setHeader('content-type', 'text/html').end('<!doctype html><script type="module" src="/page.js"></script>');
    }
  }).listen(0, '127.0.0.1');
  await once(http, 'listening');
  const server = await makePeer();
  t.after(() => { http.close(); server.close(); });
  server.publish('service', Far('service', {
    open: () => Far('reader', { read: () => 42 }),
    each: async (items, fn) => { for (const item of items) await E(fn)(item); },
  }));

  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${http.address().port}/?location=${encodeURIComponent(JSON.stringify(server.location))}`);
  await page.waitForFunction(() => window.report, undefined, { timeout: 15000 });
  assert.deepEqual(await page.evaluate(() => window.report), { pipelined: 42, callbacks: [2, 4, 6] });
  assert.deepEqual(errors, []);
});
