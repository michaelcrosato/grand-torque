/**
 * lap.mjs — the first lap of a visit, in real time: Drive as soon as the menu shows, the car driving itself, the camera
 * changed on the way. Lists every frame that came late, and every shader program that wasn't there yet.
 *   node bench/lap.mjs --page before=original.html --page after=out/source.html --profile desktop [--seconds 75] [--wait 0]
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { serve } from './server.mjs';
import { PROFILES, machine, open } from './browser.mjs';
const args = process.argv.slice(2);
const all = (k) => args.flatMap((a, i) => (a === `--${k}` ? [args[i + 1]] : []));
const one = (k, d) => all(k)[0] ?? d;
const pages = Object.fromEntries(all('page').map((p) => { const i = p.indexOf('='); return [p.slice(0, i), path.resolve(p.slice(i + 1))]; }));
const profile = one('profile', 'desktop'), P = PROFILES[profile];
const server = await serve({ pages });
for (const name of Object.keys(pages)) {
  const { browser, context } = await open(P);
  const p = await context.newPage();
  p.on('pageerror', (e) => console.log(name, 'page error', String(e).slice(0, 300)));
  await p.addInitScript(`window.__benchConfig=${JSON.stringify({ cores: P.hw, memory: P.memory, platform: P.platform })};${readFileSync(new URL('probe.js', import.meta.url), 'utf8')}`);
  await p.addInitScript(() => { window.__pipes = 0; for (const k of ['createRenderPipeline', 'createRenderPipelineAsync']) { const was = globalThis.GPUDevice?.prototype[k]; if (was) GPUDevice.prototype[k] = function () { window.__pipes++; return was.apply(this, arguments); }; } });
  if (P.slow > 1) await (await context.newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: P.slow });
  await p.goto(`http://localhost:${server.port}/games/${name}.html?inspect&lang=en`);
  await p.waitForFunction(() => window.boot?.failed || window.__bench.shown && !window.pitwall?.rest, null, { timeout: 280000 });
  await p.waitForTimeout(Number(one('wait', 0)));
  const r = await p.evaluate(async (seconds) => {
    const g = pitwall, late = [], gaps = [], before = window.__pipes; g.drive(); g.world.auto = true;
    const t0 = performance.now(); let last = t0; const views = [[18, 'cockpit'], [32, 'bonnet'], [38, 'bumper'], [44, 'chase'], [58, 'cockpit']];
    await new Promise((done) => { const f = () => { const n = performance.now(), gap = n - last; last = n; gaps.push(gap); if (gap > 27) late.push([((n - t0) / 1000).toFixed(1), Math.round(gap)]); if (views.length && (n - t0) / 1000 > views[0][0]) { const v = views.shift()[1]; g.view.cameraMode = v; g.view.rig.reset(); late.push([((n - t0) / 1000).toFixed(1), v]); } if (n - t0 > seconds * 1000) done(); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
    return { late, frames: gaps.length, s: Math.round(g.player.s), laps: g.player.timing?.lap, pipes: window.__pipes - before, programs: window.__pipes };
  }, Number(one('seconds', 75)));
  const only = r.late.filter((x) => typeof x[1] === 'number');
  console.log(`${name.padEnd(8)} ${profile}  ${(r.frames / Number(one('seconds', 75))).toFixed(1)} fps  ${only.length} late frames, worst ${Math.max(0, ...only.map((x) => x[1]))} ms, over 50 ms: ${only.filter((x) => x[1] > 50).length}  new pipelines ${r.pipes} (${r.programs} in all)  ${r.s} m  load ${machine().load}`);
  console.log('   ', r.late.map((x) => x.join(':')).join(' ').slice(0, 700));
  await browser.close();
}
server.close();
