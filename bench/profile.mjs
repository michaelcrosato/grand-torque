/**
 * profile.mjs — where a .cpuprofile's main-thread time went, by source module and by function.
 *   node bench/profile.mjs x.cpuprofile page.html [from ms] [to ms] [--in=function name]
 * The page's module keeps esbuild's "// src/…" lines, which say what module a line belongs to.
 */
import { readFileSync } from 'node:fs';
const args = process.argv.slice(2);
const inside = args.find((a) => a.startsWith('--in='))?.slice(5);
const top = Number(args.find((a) => a.startsWith('--top='))?.slice(6) || 45);
const [file, html, from = 0, to = 1e9] = args.filter((a) => !a.startsWith('--'));
const p = JSON.parse(readFileSync(file, 'utf8'));
const lines = readFileSync(html, 'utf8').split('\n');
const mods = []; let cur = '(page)';
for (const l of lines) { const m = /^\s*\/\/ ((?:src|node_modules)\/\S+)/.exec(l); if (m) cur = m[1]; mods.push(cur); }
const nodes = new Map(p.nodes.map((n) => [n.id, n]));
const parent = new Map();
for (const n of p.nodes) for (const c of n.children || []) parent.set(c, n.id);
const self = new Map();
let t = 0; const total = (p.endTime - p.startTime) / 1000;
for (let i = 0; i < p.samples.length; i++) {
  t += p.timeDeltas[i] / 1000;
  const d = (p.timeDeltas[i + 1] ?? 0) / 1000;
  if (t < +from || t > +to) continue;
  self.set(p.samples[i], (self.get(p.samples[i]) || 0) + d);
}
const name = (n) => { const c = n.callFrame; const u = c.url.split('/').pop().split('?')[0]; return { fn: c.functionName || '(anonymous)', where: u ? (/(\.html|game\.js)$/.test(u) || !u ? mods[c.lineNumber] || '(page)' : u) : '(vm)', line: c.lineNumber + 1 }; };
const byMod = new Map(), byFn = new Map(), incl = new Map();
let sum = 0, idle = 0;
for (const [id, ms] of self) {
  const n = nodes.get(id), { fn, where, line } = name(n);
  if (inside) { let q = id, ok = false; while (q) { if (nodes.get(q).callFrame.functionName === inside) { ok = true; break; } q = parent.get(q); } if (!ok) continue; }
  if (fn === '(idle)') { idle += ms; continue; }
  sum += ms;
  const m = where === '(vm)' ? fn : where;
  byMod.set(m, (byMod.get(m) || 0) + ms);
  const k = `${fn}  ${where}:${line}`;
  byFn.set(k, (byFn.get(k) || 0) + ms);
  const seen = new Set();
  for (let q = id; q; q = parent.get(q)) { const x = name(nodes.get(q)); const kk = `${x.fn}  ${x.where}:${x.line}`; if (seen.has(kk)) continue; seen.add(kk); incl.set(kk, (incl.get(kk) || 0) + ms); }
}
const show = (title, map, n) => { console.log('\n' + title); for (const [k, v] of [...map].sort((a, b) => b[1] - a[1]).slice(0, n)) console.log(String(v.toFixed(0)).padStart(7), 'ms ', k); };
console.log(`profile ${total.toFixed(0)} ms; busy ${sum.toFixed(0)} ms, idle ${idle.toFixed(0)} ms`);
show('by module (self)', byMod, top);
show('by function (self)', byFn, top);
show('by function (with what it calls)', incl, top * 1.6);
