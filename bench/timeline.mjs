// The loader's steps in one reading, each with the ms it took.   node bench/timeline.mjs results/x.jsonl [page] [profile]
import { readFileSync } from 'node:fs';
const [file, page, profile] = process.argv.slice(2);
for (const line of readFileSync(file, 'utf8').trim().split('\n')) {
  const r = JSON.parse(line);
  if ((page && r.page !== page) || (profile && r.profile !== profile)) continue;
  console.log(`\n== ${r.page} ${r.profile} ${r.net} run ${r.run} visit ${r.visit}: html ${r.html} first ${r.first} parsed ${r.parsed} drive ${r.drive} shown ${r.shown}`);
  const b = [...r.boot, [r.shown, 'shown']];
  // Steps with the same words (a batch count) are added together.
  const out = [];
  b.forEach(([t, what], i) => {
    const ms = (b[i + 1]?.[0] ?? t) - t, key = what.replace(/[\d.]+/g, '#');
    const last = out.at(-1);
    if (last && last.key === key) { last.ms += ms; last.n++; last.what = what; } else out.push({ t, what, ms, n: 1, key });
  });
  for (const o of out) if (o.ms > 15 || o.n > 1 || /ready|Drive|shown/.test(o.what)) console.log(String(o.t).padStart(7), String(o.ms).padStart(6), 'ms', o.n > 1 ? `x${o.n}` : '   ', o.what);
}
