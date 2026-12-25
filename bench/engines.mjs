/**
 * engines.mjs — the pages in Safari's and Firefox's engines (Playwright's builds): does each get to its menu and into a
 * race without an error, and what did the shakedown make of it? Playwright's WebKit is Safari's engine on Linux, without
 * WebGPU and with other graphics code than Apple's: that it works there is a good sign for Safari, not proof.
 *   node bench/engines.mjs --page before=original.html --page after=out/source.html [--engines webkit,firefox] [--dir results/engines]
 */
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { beside } from './beside.mjs';
import { serve } from './server.mjs';
const all = (k) => process.argv.flatMap((a, i, list) => (a === `--${k}` ? [list[i + 1]] : []));
const kinds = createRequire(import.meta.url)(process.env.PLAYWRIGHT || beside('my-game-audio/node_modules/playwright-core'));
const pages = Object.fromEntries(all('page').map((p) => { const i = p.indexOf('='); return [p.slice(0, i), path.resolve(p.slice(i + 1))]; }));
if (!Object.keys(pages).length) pages.game = path.resolve('out/source.html');
let bad = 0;
const dir = all('dir')[0]; if (dir) mkdirSync(dir, { recursive: true });
const server = await serve({ pages });
for (const engine of (all('engines')[0] ?? 'webkit,firefox').split(',')) for (const phone of [true, false]) for (const name of Object.keys(pages)) {
  const said = new Set(), at = `${engine.padEnd(8)} ${phone ? 'phone  ' : 'desktop'} ${name.padEnd(7)}`;
  let browser;
  try {
    browser = await kinds[engine].launch();
    const context = await browser.newContext(phone ? { ...(engine === 'webkit' ? kinds.devices['iPhone 15'] : { viewport: { width: 915, height: 412 }, hasTouch: true }), viewport: { width: 852, height: 393 } } : { viewport: { width: 1280, height: 720 } });
    const p = await context.newPage();
    p.on('pageerror', (e) => said.add('page error ' + String(e).slice(0, 220))); p.on('console', (m) => { if (m.type() === 'error') said.add('console ' + m.text().slice(0, 200)); });
    const t0 = Date.now();
    await p.goto(`http://localhost:${server.port}/games/${name}.html?inspect&lang=en${all('query')[0] ? '&' + all('query')[0] : ''}`);
    await p.waitForFunction(() => window.boot?.failed || document.body?.dataset.ready === 'true' && window.pitwall && !window.pitwall.rest, null, { timeout: 240000 });
    const menu = ((Date.now() - t0) / 1000).toFixed(1);
    if (dir) await p.screenshot({ path: `${dir}/${engine}-${phone ? 'phone' : 'desktop'}-${name}-menu.png` });
    const state = await p.evaluate(() => { const c = window.pitwall?.view.r.domElement, t = window.__torqueGraphics.tested; return { failed: window.boot.failed, backend: document.body.dataset.renderer, lite: window.__matrixLite, safe: window.__matrixSafe, size: c && `${c.width}x${c.height}`, test: t && `${t.api} shapes ${t.shapes} paint ${t.paint} thread ${t.thread} in ${t.took} ms` }; });
    let race = '';
    if (!state.failed) {
      await p.evaluate(() => { pitwall.drive(); pitwall.world.auto = true; pitwall.count = 0; });
      await p.waitForFunction(() => window.boot.failed || pitwall.world.tick > 240, null, { timeout: 240000 });
      race = await p.evaluate(() => `racing, ${pitwall.player.speed.toFixed(1)} m/s${window.boot.failed ? ' FAILED' : ''}`);
      await p.evaluate(() => { pitwall.view.cameraMode = 'cockpit'; }); await p.waitForTimeout(2500);
      if (dir) await p.screenshot({ path: `${dir}/${engine}-${phone ? 'phone' : 'desktop'}-${name}-race.png` });
    }
    if (state.failed || !race || /FAILED/.test(race)) bad++;
    console.log(at, `menu and race ready ${menu} s`, JSON.stringify(state), race);
  } catch (e) { bad++; console.log(at, 'STOPPED', String(e).split('\n')[0].slice(0, 220)); }
  for (const s of [...said].slice(0, 5)) console.log('      ', s);
  if ([...said].some((s) => s.startsWith('page error'))) bad++;
  await browser?.close();
}
server.close(); process.exit(bad ? 1 : 0);
