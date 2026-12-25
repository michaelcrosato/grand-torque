#!/usr/bin/env node
/**
 * load.mjs — how long Grand Torque takes to open.
 *
 *   node bench/load.mjs --page before=original.html --page after=out/source.html --profile phone --net 4g --runs 3
 *
 * Each reading is a new browser with nothing kept (--repeat adds a second visit with what the first one cached). Pages
 * take turns, so other work on the machine falls on all of them alike. Times are ms from the start of navigation.
 */
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { NETS, PROFILES, machine, open, pageThread } from './browser.mjs';
import { serve } from './server.mjs';

const argv = process.argv.slice(2);
const opt = (name, or) => { const i = argv.lastIndexOf('--' + name); return i < 0 ? or : argv[i + 1]; };
const flag = (name) => argv.includes('--' + name);
const pages = Object.fromEntries(argv.flatMap((a, i) => a === '--page' ? [argv[i + 1].split(/=(.*)/s).slice(0, 2)] : []).map(([k, v]) => [k, path.resolve(v)]));
if (!Object.keys(pages).length) pages.game = path.resolve('out/source.html');
const names = Object.keys(pages);
const profileNames = opt('profile', 'phone').split(',');
const nets = opt('net', '4g').split(',');
const runs = Number(opt('runs', 3));
const query = opt('query', '');
const out = opt('out');
const HERE = path.dirname(new URL(import.meta.url).pathname);
const probe = readFileSync(path.join(HERE, 'probe.js'), 'utf8');
const median = (a) => { const s = [...a].filter((x) => x != null).sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };

async function reading(server, name, profile, { repeat, cpuprofile, shot }) {
  server.fresh();
  const { browser, context, mark } = await open(profile);
  try {
    const visits = [];
    for (let visit = 0; visit < (repeat ? 3 : 1); visit++) {
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 300)));
      await page.addInitScript(`window.__benchConfig=${JSON.stringify({ cores: profile.hw, memory: profile.memory, platform: profile.platform })};${probe}`);
      const cdp = await context.newCDPSession(page);
      if (profile.slow) await cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.slow });
      if (cpuprofile) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 }); await cdp.send('Profiler.start'); }
      const bytes = server.bytes, before = machine();
      await page.goto(`http://localhost:${server.port}/games/${name}.html?inspect${query ? '&' + query : ''}`, { waitUntil: 'commit' });
      await page.waitForFunction(() => window.boot?.failed || window.__bench.shown, null, { timeout: 240_000, polling: 100 });
      // The menu may open before the race behind it is all there: how long until that is too, with nobody touching it.
      const race = await page.evaluate(async () => { const g = window.pitwall; while (g?.rest) { await g.rest.done; await new Promise((r) => setTimeout(r, 0)); } return Math.round(performance.now()); });
      if (cpuprofile) { const { profile: p } = await cdp.send('Profiler.stop'); writeFileSync(cpuprofile, JSON.stringify(p)); }
      const data = await page.evaluate(() => {
        const nav = performance.getEntriesByType('navigation')[0];
        const b = window.__bench;
        return {
          first: b.paints['first-contentful-paint'], html: Math.round(nav.responseEnd), parsed: Math.round(nav.domInteractive),
          drive: Math.round(b.drive) || null, ready: Math.round(b.ready), shown: Math.round(b.shown), boot: b.boot, long: b.long, failed: b.failed, adapters: b.adapters,
          renderer: document.body.dataset.renderer, lite: !!window.__matrixLite, fast: !!window.__matrixFast, safe: !!window.__matrixSafe, graphics: window.__torqueGraphics && { mode: __torqueGraphics.mode, size: __torqueGraphics.size, test: __torqueGraphics.tested },
          canvas: (() => { const c = document.getElementById('game'); return c && [c.width, c.height]; })(),
          resources: performance.getEntriesByType('resource').map((r) => [r.name.split('/').pop().slice(0, 60), Math.round(r.startTime), Math.round(r.responseEnd), r.transferSize]),
          heap: Math.round(performance.memory?.usedJSHeapSize / 1e6),
        };
      });
      if (shot) await page.screenshot({ path: shot, type: 'jpeg', quality: 85 });
      visits.push({ ...data, race: Math.max(data.shown ?? 0, data.shown && race - data.shown < 60 ? data.shown : race), thread: pageThread(mark), visit, bytes: server.bytes - bytes, errors, machine: [before, machine()] });
      await page.close();
    }
    return visits;
  } finally { await browser.close(); }
}

const rows = [];
for (const net of nets) {
  const server = await serve({ pages, ...NETS[net], companion: !flag('no-companion') });
  for (const pname of profileNames) for (let run = 0; run < runs; run++) for (const name of run % 2 ? [...names].reverse() : names) {
    const visits = await reading(server, name, PROFILES[pname], { repeat: flag('repeat'), cpuprofile: opt('cpuprofile') && opt('cpuprofile').replace('%', name), shot: opt('shot') && opt('shot').replace('%', `${name}-${pname}`) });
    for (const v of visits) {
      const row = { page: name, profile: pname, net, run, query, ...v };
      rows.push(row);
      if (out) { mkdirSync(path.dirname(out), { recursive: true }); appendFileSync(out, JSON.stringify(row) + '\n'); }
      console.log(`${name.padEnd(9)} ${pname.padEnd(8)} ${net.padEnd(5)} v${v.visit} html ${String(v.html).padStart(5)}  first ${String(v.first).padStart(5)}  parsed ${String(v.parsed).padStart(5)}  drive ${String(v.drive ?? '-').padStart(6)}  shown ${String(v.shown).padStart(6)}  race ${String(v.race).padStart(6)}  ${(v.bytes / 1024).toFixed(0)} KB  ${v.renderer}${v.lite ? ' lite' : ''} ${v.canvas}  heap ${v.heap} MB  page ran ${v.thread.ran} waited ${v.thread.waited}  load ${v.machine[1].load}${v.failed ? ' FAILED ' + v.failed : ''}${v.errors.length ? ' errors ' + v.errors.slice(0, 2).join(' | ') : ''}`);
    }
  }
  server.close();
}
if (runs > 1) {
  console.log('\nmedians');
  const keys = [...new Set(rows.map((r) => [r.profile, r.net, r.visit, r.page].join('|')))].sort();
  for (const k of keys) {
    const g = rows.filter((r) => [r.profile, r.net, r.visit, r.page].join('|') === k);
    console.log(k.padEnd(28), ['first', 'html', 'parsed', 'drive', 'shown', 'race'].map((f) => `${f} ${median(g.map((r) => r[f])) ?? '-'}`).join('  '), ` shown less waiting ${median(g.map((r) => r.shown - r.thread.waited))}`, ` ${(median(g.map((r) => r.bytes)) / 1024).toFixed(0)} KB`);
  }
}
