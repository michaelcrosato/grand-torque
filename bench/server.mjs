/**
 * server.mjs — serves Grand Torque's pages to the benchmark the way the live site does: text gzipped (the live page's
 * own zstd, brotli and gzip sizes are all within 3% of gzip -6), the hub's companion as the first script, the site's
 * cache rules, and one connection's speed and round trip shared by everything the page asks for.
 *
 * The connection is modelled as one HTTP/2 connection: two round trips to open it (TCP and TLS), one per request after
 * that, and every byte in one queue at the connection's speed, opened up as TCP does (ten packets, doubling each round
 * trip). `mbps: 0` is no limit.
 */
import { createServer } from 'node:http';
import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

export const HUB = process.env.HUB || fileURLToPath(new URL('../../../../52in1', import.meta.url));
const COMPANION = '<script src="/lib/hub/companion.js"></script>';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.bin': 'application/octet-stream', '.wasm': 'application/wasm', '.webp': 'image/webp', '.avif': 'image/avif', '.png': 'image/png', '.jpg': 'image/jpeg', '.ktx2': 'image/ktx2', '.txt': 'text/plain; charset=utf-8' };
const TEXT = /^\.(html?|m?js|css|json|svg|txt|xml|wasm)$/;

/** What is sent down a line arrives at its time and in the order it was sent. */
function line() {
  const queue = [];
  return (at, fn) => {
    queue.push({ at, fn });
    setTimeout(() => { while (queue.length && queue[0].at <= at) queue.shift().fn(); }, Math.max(0, at - performance.now()));
  };
}

/** @param {{ pages: Record<string,string>, mbps?: number, rtt?: number, companion?: boolean, patch?: (path: string, raw: Buffer) => string|Buffer|null }} opts  pages: name → file */
export async function serve({ pages, mbps = 0, rtt = 0, companion = true, patch = null }) {
  const packed = new Map();
  const log = [];
  let free = 0, opened = false, bytesSent = 0;
  const down = line();
  function fileFor(pathname) {
    // /games/<name>/… is a page's own folder: <name>.html is the page, anything under it a file beside the page.
    const m = /^\/games\/([^/]+?)(?:\.html|\/(.*))?$/.exec(pathname);
    let file = null, isPage = false;
    if (m && pages[m[1]]) {
      isPage = !m[2];
      file = isPage ? pages[m[1]] : path.join(path.dirname(pages[m[1]]), m[2]);
    } else if (pathname.startsWith('/games/')) {
      // A sidecar asked for by its real address beside the page.
      for (const p of Object.values(pages)) {
        const f = path.join(path.dirname(p), decodeURIComponent(pathname.slice(7)));
        try { if (statSync(f).isFile()) { file = f; break; } } catch {}
      }
    } else if (pathname.startsWith('/lib/')) file = path.join(HUB, pathname);
    if (!file) return null;
    let stamp;
    try { stamp = statSync(file).mtimeMs; } catch { return null; }
    const key = pathname + ':' + stamp;
    if (!packed.has(key)) {
      let raw = readFileSync(file);
      // For looking inside: another build of a library, or one with counters written into it (bench/shaders.mjs).
      const changed = patch?.(pathname, raw);
      if (changed) raw = Buffer.from(changed);
      const ext = path.extname(file).toLowerCase();
      if (isPage && companion) raw = Buffer.from(raw.toString('utf8').replace(/<head(\s[^>]*)?>/i, (h) => h + COMPANION));
      const text = TEXT.test(ext);
      packed.set(key, { type: MIME[ext] || 'application/octet-stream', text, raw: raw.length, body: text ? gzipSync(raw, { level: 6 }) : raw });
    }
    return packed.get(key);
  }
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/blank') return res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>blank</title>');
    const file = fileFor(url.pathname);
    if (!file) { log.push({ path: url.pathname, status: 404 }); return res.writeHead(404).end(); }
    log.push({ path: url.pathname, status: 200, bytes: file.body.length, raw: file.raw });
    bytesSent += file.body.length;
    const head = {
      'content-type': file.type,
      'cache-control': url.pathname.startsWith('/lib/vendor/') ? 'public, max-age=86400, stale-while-revalidate=604800' : 'public, max-age=600, stale-while-revalidate=604800',
      'content-length': file.body.length, 'timing-allow-origin': '*',
      ...(file.text ? { 'content-encoding': 'gzip' } : {}),
    };
    if (!mbps) return res.writeHead(200, head).end(file.body);
    const wait = rtt / 2 + (opened ? 0 : rtt * 2);
    opened = true;
    setTimeout(() => {
      res.writeHead(200, head);
      const start = performance.now();
      const STEP = 14_600;
      let sent = 0;
      for (let i = 0; i < file.body.length; i += STEP) {
        const n = Math.min(STEP, file.body.length - i);
        // Slow start, for the connection's first megabyte: no byte arrives before its window has opened.
        const round = Math.floor(Math.log2((serve.ramp + i) / STEP + 1));
        free = Math.max(performance.now(), free, serve.ramp + i < 1e6 ? start + round * rtt : 0) + (n * 8) / (mbps * 1000);
        down(free + rtt / 2, () => res.write(file.body.subarray(i, i + n)));
        sent += n;
      }
      serve.ramp += sent;
      down(free + rtt / 2, () => res.end());
    }, wait);
  });
  serve.ramp = 0;
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return {
    port: server.address().port, log,
    get bytes() { return bytesSent; },
    fresh() { log.length = 0; opened = false; bytesSent = 0; free = 0; serve.ramp = 0; },
    close() { server.close(); server.closeAllConnections(); },
  };
}
