/** The browsers the benchmark opens: this computer as itself, and stand-ins for phones and an iPad. */
import { createRequire } from 'node:module';
import { chmodSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import path from 'node:path';
import { beside } from './beside.mjs';

const WORK = process.env.BENCH_TMP || path.join(tmpdir(), 'grand-torque-bench');
mkdirSync(WORK, { recursive: true });
export const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || beside('my-game-audio/node_modules/playwright-core'));
export const GPU = ['--enable-gpu', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--use-angle=vulkan', '--autoplay-policy=no-user-gesture-required', '--disable-background-networking'];
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36';
const IPAD = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15';

/**
 * `cores`: which of this i9-13900K's cores the whole browser may use (16-31 are its slow ones, about 1,570 on Geekbench
 * 6's single-core test), and `slow`: how much slower still its main thread runs (Chrome's own CPU throttling), so that
 * the two together land on the device's Geekbench 6 single-core score:
 *   phone   a mid-range Android phone (Galaxy A54, Snapdragon 695/7s), about 950
 *   budget  a cheap Android phone (Galaxy A14/A15, Helio G85/G99), about 600
 *   ipad    an eighth-generation iPad, 1,168 (52in1's own load test, scripts/load-times.mjs)
 *   laptop, oldlaptop   processors of about 1,250 (an eighth-generation Core i5) and 600
 * The graphics are this computer's RTX 3060 Ti in every profile, so a phone's own limits there are not in these times.
 */
export const PROFILES = {
  desktop: { viewport: [1920, 1080], dpr: 1 },
  hd: { viewport: [1280, 720], dpr: 1 },
  phone: { viewport: [915, 412], dpr: 2.625, touch: true, mobile: true, ua: ANDROID, cores: '16-19', slow: 1.65, platform: 'Linux armv81', hw: 8, memory: 8 },
  budget: { viewport: [915, 412], dpr: 1.75, touch: true, mobile: true, ua: ANDROID, cores: '16-19', slow: 2.6, platform: 'Linux armv81', hw: 8, memory: 4 },
  laptop: { viewport: [1920, 1080], dpr: 1, cores: '16-19', slow: 1.25, hw: 8, memory: 8 },
  oldlaptop: { viewport: [1920, 1080], dpr: 1, cores: '16-19', slow: 2.6, hw: 8, memory: 8 },
  ipad: { viewport: [1080, 810], dpr: 2, touch: true, ua: IPAD, cores: '16-18', slow: 1.35, platform: 'MacIntel', hw: 4, memory: 0 },
};
export const NETS = { none: {}, home: { mbps: 50, rtt: 30 }, '4g': { mbps: 12, rtt: 70 }, weak: { mbps: 4, rtt: 120 }, slow: { mbps: 1.6, rtt: 150 } };

// The cores named above are one computer's slow ones: a smaller computer uses what it has.
const pinned = (cores) => (cores && Number(cores.split('-')[1]) < cpus().length ? cores : `0-${cpus().length - 1}`);

const wrapper = path.join(WORK, 'pinned-chrome.sh');
writeFileSync(wrapper, `#!/bin/sh\nexec taskset -c "\${BENCH_CORES:-0}" "${chromium.executablePath().replace(/chromium-(\d+)\/chrome-linux64\/chrome$/, 'chromium_headless_shell-$1/chrome-headless-shell-linux64/chrome-headless-shell')}" "$@"\n`);
chmodSync(wrapper, 0o755);

let opened = 0;
export async function open(profile, { args = [], cores = profile.cores, gpu = GPU } = {}) {
  const mark = `--bench-mark=${process.pid}-${opened++}`;
  const browser = await chromium.launch({ executablePath: wrapper, args: [...gpu, ...args, mark], env: { ...process.env, BENCH_CORES: pinned(cores) } });
  const context = await newContext(browser, profile);
  return { browser, context, mark };
}
export const newContext = (browser, p) => browser.newContext({
  viewport: { width: p.viewport[0], height: p.viewport[1] }, deviceScaleFactor: p.dpr, hasTouch: !!p.touch, isMobile: !!p.mobile,
  ...(p.ua ? { userAgent: p.ua } : {}), serviceWorkers: 'block',
});

const read = (f) => { try { return readFileSync(f, 'utf8'); } catch { return ''; } };
/**
 * What the page's own thread did, in ms: on a core, and ready to run but waiting for one that other work held.
 * `mark` is the --bench-mark the browser was opened with.
 */
export function pageThread(mark) {
  const all = readdirSync('/proc').filter((n) => /^\d+$/.test(n)).map((pid) => ({ pid, ppid: /\) \S (\d+)/.exec(read(`/proc/${pid}/stat`))?.[1], cmd: read(`/proc/${pid}/cmdline`) }));
  const mine = new Set(all.filter((p) => p.cmd.includes(mark)).map((p) => p.pid));
  for (let grown = true; grown;) { grown = false; for (const p of all) if (!mine.has(p.pid) && mine.has(p.ppid)) { mine.add(p.pid); grown = true; } }
  let best = { ran: 0, waited: 0 };
  for (const p of all) if (mine.has(p.pid) && p.cmd.includes('--type=renderer')) {
    const [ran, waited] = read(`/proc/${p.pid}/task/${p.pid}/schedstat`).split(' ').map((n) => Number(n) / 1e6);
    if (ran > best.ran) best = { ran: Math.round(ran), waited: Math.round(waited) };
  }
  return best;
}
export function machine() {
  const mem = read('/proc/meminfo');
  return { load: Number(read('/proc/loadavg').split(' ')[0]), availableGB: +(Number(/MemAvailable:\s+(\d+)/.exec(mem)?.[1]) / 1048576).toFixed(1) };
}
