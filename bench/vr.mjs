/**
 * vr.mjs — the headset version of two pages, with Meta's WebXR emulator (iwer, bundled as an init script, followed by
 * review-layer.js from game-performance-log, which gives its layer the framebuffer that three asks for).
 * Loads ?vr=1, enters the headset from the grid, drives, looks at both eyes, pauses, leaves, and goes back to flat play.
 *   node bench/vr.mjs --iwer iwer.iife.js --page before=original.html --page after=out/source.html --dir results/vr
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { serve } from './server.mjs';
import { PROFILES, open } from './browser.mjs';
const args = process.argv.slice(2);
const all = (k) => args.flatMap((a, i) => (a === `--${k}` ? [args[i + 1]] : []));
const pages = Object.fromEntries(all('page').map((p) => { const i = p.indexOf('='); return [p.slice(0, i), path.resolve(p.slice(i + 1))]; }));
const dir = all('dir')[0] ?? 'results/vr'; mkdirSync(dir, { recursive: true });
const profile = PROFILES[all('profile')[0] ?? 'desktop'];
const server = await serve({ pages });
for (const name of Object.keys(pages)) {
  const { browser, context } = await open({ ...profile, slow: 1 }, { cores: all('cores')[0] ?? '0-31' });
  const p = await context.newPage(), said = [];
  p.on('pageerror', (e) => said.push('page error ' + String(e).slice(0, 300))); p.on('console', (m) => { if (m.type() === 'error') said.push('console ' + m.text().slice(0, 200)); });
  await p.addInitScript(readFileSync(path.resolve(all('iwer')[0]), 'utf8'));
  await p.addInitScript(`window.__benchConfig=${JSON.stringify({ cores: profile.hw, memory: profile.memory, platform: profile.platform })};${readFileSync(new URL('probe.js', import.meta.url), 'utf8')}`);
  const t0 = Date.now(), steps = [];
  const mark = (s) => steps.push(`${s} ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  try {
    await p.goto(`http://localhost:${server.port}/games/${name}.html?inspect&lang=en&vr=1`);
    await p.waitForFunction(() => window.boot?.failed || (window.pitwall?.menu.name === 'vrgrid' && !pitwall.vr.busy), null, { timeout: 90000 }); mark('grid');
    await p.waitForTimeout(800);
    await p.click('#menu [data-key=enterVR]', { timeout: 5000 });
    await p.waitForFunction(() => pitwall.vr.active && !pitwall.vr.busy, null, { timeout: 30000 }); mark('in the headset');
    await p.waitForTimeout(1200);
    await p.keyboard.press('Enter');
    await p.waitForFunction(() => pitwall.playing, null, { timeout: 15000 });
    await p.keyboard.down('w');
    await p.waitForFunction(() => pitwall.world.time > 3, null, { timeout: 60000 }); mark('driving');
    const speed = await p.evaluate(async () => {
      const g = pitwall, s = g.vr.session, gaps = [], work = []; let last;
      const tick = g.vr.frame.bind(g.vr); g.vr.frame = (...a) => { const t = performance.now(); const r = tick(...a); work.push(performance.now() - t); return r; };
      await new Promise((done) => { let n = 0; const f = (t) => { const x = performance.now(); if (last) gaps.push(x - last); last = x; if (++n > 240) done(); else s.requestAnimationFrame(f); }; s.requestAnimationFrame(f); });
      const mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1], r = g.view.r, i = r.info.render;
      return { gap: mid(gaps), work: mid(work), p95: [...work].sort((x, y) => x - y)[Math.floor(work.length * 0.95)], draws: i.drawCalls, triangles: i.triangles, size: [r.domElement.width, r.domElement.height], backend: document.body.dataset.renderer, speed: g.player.speed.toFixed(1) };
    });
    const eyes = await p.evaluate(async () => {
      const g = pitwall, s = g.vr.session, layer = s.renderState.baseLayer, gl = g.view.r.getContext(), w = layer.framebufferWidth, h = layer.framebufferHeight;
      const px = await new Promise((done) => s.requestAnimationFrame(() => s.requestAnimationFrame(() => { const b = new Uint8Array(w * h * 4), old = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, layer.framebuffer); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, old); done(b); })));
      const c = new OffscreenCanvas(w, h), x = c.getContext('2d'), d = x.createImageData(w, h);
      for (let y = 0; y < h; y++) d.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
      for (let i = 3; i < d.data.length; i += 4) d.data[i] = 255;
      x.putImageData(d, 0, 0); const b = new Uint8Array(await (await c.convertToBlob({ type: 'image/jpeg', quality: 0.9 })).arrayBuffer()); let t = ''; for (let i = 0; i < b.length; i += 32768) t += String.fromCharCode(...b.subarray(i, i + 32768)); return { jpg: btoa(t), w, h };
    });
    writeFileSync(path.join(dir, `${name}-eyes.jpg`), Buffer.from(eyes.jpg, 'base64'));
    await p.keyboard.up('w'); await p.keyboard.press('m');
    await p.waitForFunction(() => pitwall.vr.page === 'pause', null, { timeout: 8000 }); mark('paused'); await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(dir, `${name}-pause.png`) });
    await p.evaluate(() => pitwall.vr.session.end());
    await p.waitForFunction(() => !pitwall.vr.active, null, { timeout: 15000 }); mark('out');
    await p.waitForTimeout(700);
    await p.screenshot({ path: path.join(dir, `${name}-flat.png`) });
    console.log(name, steps.join(', '), '\n  ', `gap ${speed.gap.toFixed(1)} ms, work ${speed.work.toFixed(2)} ms (p95 ${speed.p95.toFixed(2)}), ${speed.draws} draws, ${(speed.triangles / 1e3).toFixed(0)}k triangles, both eyes ${eyes.w}x${eyes.h} ${speed.backend}, ${speed.speed} m/s`);
  } catch (e) { console.log(name, steps.join(', '), 'STOPPED', String(e).split('\n')[0].slice(0, 200), JSON.stringify(await p.evaluate(() => ({ failed: window.boot?.failed, menu: window.pitwall?.menu.name, vr: window.pitwall && { active: pitwall.vr.active, busy: pitwall.vr.busy, page: pitwall.vr.page }, xr: window.__torqueXR, isVR: window.__torqueVR })).catch(() => null))); await p.screenshot({ path: path.join(dir, `${name}-stopped.png`) }).catch(() => {}); }
  for (const s of new Set(said)) console.log('   ', s);
  await browser.close();
}
server.close();
