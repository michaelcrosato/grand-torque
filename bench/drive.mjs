#!/usr/bin/env node
/**
 * drive.mjs — how smoothly Grand Torque runs once it is open: the same race, driven by the game's own driver.
 *
 *   node bench/drive.mjs --page before=original.html --page after=… --profile phone,desktop --seconds 20 --runs 3 [--uncapped] [--query graphics=lite]
 *
 * The simulation is the game's own fixed 120 Hz one, so every page drives the same line. For each reading: frames a
 * second, the gaps between frames, the main thread's work per frame (what a slower phone runs out of first), and what
 * each frame asked the graphics card for. --uncapped lets frames come as fast as they can, to compare the most each
 * page can do on this computer.
 */
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { NETS, PROFILES, machine, open } from './browser.mjs';
import { serve } from './server.mjs';

const argv = process.argv.slice(2);
const opt = (name, or) => { const i = argv.lastIndexOf('--' + name); return i < 0 ? or : argv[i + 1]; };
const flag = (name) => argv.includes('--' + name);
const pages = Object.fromEntries(argv.flatMap((a, i) => a === '--page' ? [argv[i + 1].split(/=(.*)/s).slice(0, 2)] : []).map(([k, v]) => [k, path.resolve(v)]));
const names = Object.keys(pages);
const HERE = path.dirname(new URL(import.meta.url).pathname);
const probe = readFileSync(path.join(HERE, 'probe.js'), 'utf8');
const seconds = Number(opt('seconds', 20)), runs = Number(opt('runs', 3)), query = opt('query', ''), out = opt('out');
const cameras = (opt('camera') || 'chase').split(',');
const q = (s, p) => s[Math.min(s.length - 1, Math.ceil(p * s.length) - 1)];
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };

async function reading(server, name, profile, camera) {
  const uncapped = flag('uncapped') ? ['--disable-frame-rate-limit', '--disable-gpu-vsync'] : [];
  const { browser, context } = await open(profile, { args: uncapped });
  try {
    const page = await context.newPage(), errors = [];
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 300)));
    await page.addInitScript(`window.__benchConfig=${JSON.stringify({ cores: profile.hw, memory: profile.memory, platform: profile.platform })};${probe}`);
    const cdp = await context.newCDPSession(page);
    await page.goto(`http://localhost:${server.port}/games/${name}.html?inspect${query ? '&' + query : ''}`, { waitUntil: 'commit' });
    await page.waitForFunction(() => window.boot?.failed || window.__bench.shown && !window.pitwall?.rest, null, { timeout: 240_000, polling: 100 });
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.pitwall?.phase === 'live', null, { timeout: 60_000, polling: 50 });
    await page.evaluate((camera) => { pitwall.world.auto = true; pitwall.view.cameraMode = camera; }, camera);
    if (profile.slow) await cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.slow });
    await page.waitForFunction(() => pitwall.count >= 0.5, null, { timeout: 60_000, polling: 50 });
    const cpuprofile = opt('cpuprofile');
    if (cpuprofile) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 }); await cdp.send('Profiler.start'); }
    await cdp.send('Performance.enable');
    const m0 = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
    await page.evaluate(() => __bench.begin());
    const t0 = await page.evaluate(() => ({ t: performance.now(), s: pitwall.player.s, tick: pitwall.world.tick }));
    const calls = [];
    for (let i = 0; i < seconds; i++) {
      await page.waitForTimeout(1000);
      calls.push(await page.evaluate(() => { const i = pitwall.view.r.info.render; return [i.drawCalls, i.triangles, Math.round(pitwall.player.s), pitwall.view.cameraMode]; }));
    }
    const d = await page.evaluate(() => ({ frames: __bench.end(), t: performance.now(), s: pitwall.player.s, tick: pitwall.world.tick, renderer: document.body.dataset.renderer, lite: !!window.__matrixLite, canvas: [document.getElementById('game').width, document.getElementById('game').height], phase: pitwall.phase, mem: { ...pitwall.view.r.info.memory } }));
    const m1 = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
    if (cpuprofile) { const { profile: p } = await cdp.send('Profiler.stop'); writeFileSync(cpuprofile.replace('%', name), JSON.stringify(p)); }
    if (opt('shot')) await page.screenshot({ path: opt('shot').replace('%', name + '-' + camera), type: 'jpeg', quality: 85 });
    const ts = d.frames.map((f) => f[0]), gaps = ts.slice(1).map((t, i) => t - ts[i]).sort((a, b) => a - b);
    const work = d.frames.map((f) => f[1]).sort((a, b) => a - b);
    return {
      fps: +(gaps.length / (gaps.reduce((a, b) => a + b, 0) / 1000)).toFixed(1), gap95: +q(gaps, 0.95).toFixed(1), gap99: +q(gaps, 0.99).toFixed(1), worst: +gaps.at(-1).toFixed(1), over50: gaps.filter((g) => g > 50).length,
      work: +(work.reduce((a, b) => a + b, 0) / work.length).toFixed(2), work50: +q(work, 0.5).toFixed(2), work95: +q(work, 0.95).toFixed(2), work99: +q(work, 0.99).toFixed(2),
      thread: +((m1.TaskDuration - m0.TaskDuration) / (d.t - t0.t) * 100000).toFixed(1), script: +((m1.ScriptDuration - m0.ScriptDuration) / (d.t - t0.t) * 100000).toFixed(1),
      draws: Math.round(median(calls.map((c) => c[0]))), triangles: Math.round(median(calls.map((c) => c[1]))), metres: Math.round(d.s - t0.s), ticks: d.tick - t0.tick,
      renderer: d.renderer, lite: d.lite, canvas: d.canvas, phase: d.phase, camera: calls.at(-1)[3], calls, errors, machine: machine(), heap: Math.round(m1.JSHeapUsedSize / 1e6), mem: d.mem,
    };
  } finally { await browser.close(); }
}

const rows = [];
const server = await serve({ pages, ...NETS.none });
for (const pname of (opt('profile', 'phone')).split(',')) for (const camera of cameras) for (let run = 0; run < runs; run++) for (const name of run % 2 ? [...names].reverse() : names) {
  const r = { page: name, profile: pname, camera, run, query, uncapped: flag('uncapped'), ...(await reading(server, name, PROFILES[pname], camera)) };
  rows.push(r);
  if (out) { mkdirSync(path.dirname(out), { recursive: true }); appendFileSync(out, JSON.stringify(r) + '\n'); }
  console.log(`${name.padEnd(9)} ${pname.padEnd(8)} ${r.camera.padEnd(8)} ${String(r.fps).padStart(6)} fps  gaps p95 ${r.gap95} p99 ${r.gap99} worst ${r.worst} (${r.over50} over 50)  work ${r.work} ms/frame p95 ${r.work95} p99 ${r.work99}  thread ${r.thread}%  ${r.draws} draws ${(r.triangles / 1000).toFixed(0)}k tris  ${r.metres} m  ${r.renderer}${r.lite ? ' lite' : ''} ${r.canvas}  heap ${r.heap}  load ${r.machine.load}${r.errors.length ? ' errors ' + r.errors.slice(0, 2).join(' | ') : ''}`);
}
server.close();
if (runs > 1) {
  console.log('\nmedians');
  for (const k of [...new Set(rows.map((r) => [r.profile, r.camera, r.page].join('|')))].sort()) {
    const g = rows.filter((r) => [r.profile, r.camera, r.page].join('|') === k);
    console.log(k.padEnd(28), ['fps', 'gap95', 'gap99', 'worst', 'work', 'work95', 'work99', 'draws'].map((f) => `${f} ${median(g.map((r) => r[f]))}`).join('  '));
  }
}
