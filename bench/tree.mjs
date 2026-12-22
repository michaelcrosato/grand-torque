// A call tree from a .cpuprofile, merged by function.   node bench/tree.mjs x.cpuprofile page.html rootFunction [min ms] [max depth]
import { readFileSync } from 'node:fs';
const [file, html, root = '(root)', min = 20, depth = 9] = process.argv.slice(2);
const p = JSON.parse(readFileSync(file, 'utf8'));
const lines = readFileSync(html, 'utf8').split('\n');
const mods = []; let cur = '(page)';
for (const l of lines) { const m = /^\s*\/\/ ((?:src|node_modules)\/\S+)/.exec(l); if (m) cur = m[1]; mods.push(cur); }
const nodes = new Map(p.nodes.map((n) => [n.id, n]));
const self = new Map();
for (let i = 0; i < p.samples.length; i++) self.set(p.samples[i], (self.get(p.samples[i]) || 0) + (p.timeDeltas[i + 1] ?? 0) / 1000);
const label = (n) => { const c = n.callFrame, u = c.url.split('/').pop().split('?')[0]; const w = /\.html$/.test(u) ? (mods[c.lineNumber] || '').replace('src/', '') : u.replace('three.', '3.').replace('.min.js', ''); return `${c.functionName || '(anon)'}  ${w}${/html/.test(u) ? ':' + (c.lineNumber + 1) : ''}`; };
const total = new Map();
const sumOf = (id) => { if (total.has(id)) return total.get(id); let s = self.get(id) || 0; for (const c of nodes.get(id).children || []) s += sumOf(c); total.set(id, s); return s; };
const starts = p.nodes.filter((n) => n.callFrame.functionName === root).filter((n, i, all) => true).map((n) => n.id);
// Only outermost ones.
const parent = new Map(); for (const n of p.nodes) for (const c of n.children || []) parent.set(c, n.id);
const outer = starts.filter((id) => { for (let q = parent.get(id); q; q = parent.get(q)) if (nodes.get(q).callFrame.functionName === root) return false; return true; });
function show(ids, d) {
  const groups = new Map();
  for (const id of ids) for (const c of nodes.get(id).children || []) { const k = label(nodes.get(c)); (groups.get(k) || groups.set(k, []).get(k)).push(c); }
  const rows = [...groups].map(([k, l]) => [k, l, l.reduce((s, i) => s + sumOf(i), 0)]).filter((r) => r[2] >= +min).sort((a, b) => b[2] - a[2]);
  for (const [k, l, ms] of rows) {
    if (/3\.webgpu|3\.core/.test(k) && d > 3 && ms < min * 4) continue;
    console.log(`${String(ms.toFixed(0)).padStart(6)} ${'  '.repeat(d)}${k}  [self ${l.reduce((s, i) => s + (self.get(i) || 0), 0).toFixed(0)}]`);
    if (d < +depth) show(l, d + 1);
  }
}
console.log(`${root}: ${outer.reduce((s, i) => s + sumOf(i), 0).toFixed(0)} ms in ${outer.length} places`);
show(outer, 0);
