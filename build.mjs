#!/usr/bin/env node
/**
 * build.mjs — makes Grand Torque from src/.
 *
 *   out/source.html     the whole game as one readable page, as it always was: open it anywhere
 *   out/<name>.html     the page the site serves: what every visitor needs first, minified
 *   out/<name>/         what the page fetches beside it: game.js, sound.js (the music engine), phone.bin and desk.bin
 *                       (ready-made textures) and lang/<code>.js (one language each). And source.txt, which is
 *                       source.html again: the site shows it to whoever asks to read the game.
 *
 * node build.mjs [--quick]   --quick leaves the code readable in the served page too
 */
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { assemble, game, gameFiles, read } from './assemble.mjs';

export const NAME = 'GrandTourDeTorque-GranTurismo7-gpt-6.3-astra-persistent-20261212-062233';
const quick = process.argv.includes('--quick'), out = 'out', beside = `${out}/${NAME}`;
mkdirSync(out, { recursive: true });
rmSync(beside, { recursive: true, force: true });
mkdirSync(`${beside}/lang`, { recursive: true });
const run = (cmd, args, input) => { const r = spawnSync(cmd, args, { input, encoding: 'utf8', maxBuffer: 1 << 28 }); if (r.error?.code === 'ENOENT') throw new Error(`${cmd} isn't installed: \`npm install -g terser esbuild\`, or build with --quick`); if (r.status !== 0) throw new Error(`${cmd}: ${(r.stderr || '').slice(0, 1500)}`); return r.stdout; };
const stamp = (s) => createHash('sha256').update(s).digest('hex').slice(0, 8);

// All parts share one scope: two parts naming something alike is an error only the whole of them shows.
// Two functions, or a `var` twice, aren't one even then: the later quietly takes the earlier's place.
const code = game('src'), names = new Map();
for (const file of gameFiles('src')) for (const [, name] of read('src', `game/${file}`).matchAll(/^(?:export )?(?:async )?(?:var|let|const|class|function\*?) ([\w$]+)/gm)) {
  if (names.has(name)) throw new Error(`${file}: ${name} is already the name of something in ${names.get(name)}`);
  names.set(name, file);
}
// The rest of them, as in `var a = 0, b = 0`: with `let` a second one is an error.
writeFileSync(`${out}/game.mjs`, code.replace(/^var /gm, 'let '));
run(process.execPath, ['--check', `${out}/game.mjs`]);
writeFileSync(`${out}/game.mjs`, code);
run(process.execPath, ['--check', `${out}/game.mjs`]);
const whole = assemble('src');
writeFileSync(`${out}/source.html`, whole);

// Licences stay with the code they are for.
const small = (js, module) => quick ? js : run('terser', ['--ecma', '2020', '-c', 'passes=2,ecma=2020', '-m', '--comments', '/^\\**!|@license|@preserve/', ...(module ? ['--module'] : [])], js).trim();
const put = (file, data) => { writeFileSync(`${beside}/${file}`, data); return `${NAME}/${file}?v=${stamp(data)}`; };
const gameUrl = put('game.js', small(code, true));
const soundUrl = put('sound.js', read('src', 'page/engine.js'));
for (const f of ['phone.bin', 'desk.bin']) copyFileSync(`src/ready/${f}`, `${beside}/${f}`);
const readyStamp = stamp(Buffer.concat([readFileSync('src/ready/phone.bin'), readFileSync('src/ready/desk.bin')]));
const all = read('src', 'data/translations.json'), languages = JSON.parse(all);
for (const [id, words] of Object.entries(languages)) put(`lang/${id}.js`, `window.__torqueLines=${JSON.stringify({ [id]: words }).replace(/<\//g, '<\\/')};`);

let page = read('src', 'page.html');
const swap = (from, to) => { if (page.split(from).length !== 2) throw new Error('not in the page once: ' + from.slice(0, 80)); page = page.replace(from, () => to); };
// data-have: the languages there's a file for. data-languages: those that say at least nine in ten of its lines, which is
// what the site counts as playing in one.
const lines = Object.keys(JSON.parse(read('src', 'data/lines.json')).lines).filter((id) => !id.startsWith('dev.'));
const most = Object.keys(languages).filter((id) => lines.filter((line) => line in (languages[id].lines ?? {})).length >= lines.length * 0.9);
swap('<script type="application/json" id="game-translations">{{data/translations.json}}</script>', `<script type="application/json" id="game-translations" data-files="${NAME}/lang/" data-stamp="${stamp(all)}" data-have="${Object.keys(languages).join(' ')}" data-languages="${most.join(' ')}"></script>`);
swap('<script>{{page/shakedown.js}}</script>', `<link rel="modulepreload" href="${gameUrl}">\n<script>{{page/shakedown.js}}</script>`);
swap('<script id="ready-made">', `<script id="ready-made" data-files="${NAME}/" data-stamp="${readyStamp}">`);
page = page.replace(/<script id="mga-engine"([^>]*)>\{\{page\/engine\.js\}\}<\/script>/, (_, attrs) => `<script id="mga-engine"${attrs} async src="${soundUrl}"></script>`);
// Async: it starts as soon as it's here. What follows it in the page is a record nobody playing needs.
swap('<script type="module">{{game}}</script>', `<script type="module" async src="${gameUrl}" onerror="boot.fail('','network')"></script>`);
swap('<style>{{page/style.css}}</style>', `<style>${quick ? read('src', 'page/style.css') : run('esbuild', ['--minify', '--loader=css'], read('src', 'page/style.css')).trim()}</style>`);
page = page.replace(/(<script(?: id="ready-made"[^>]*)?>)([\s\S]*?)(<\/script>)/g, (all2, open, js, close) => {
  if (js.includes('{{page/session.js}}')) return all2; // the site's own client, kept as it was given
  const full = js.replace(/\{\{([\w./-]+)\}\}/g, (_, file) => read('src', file));
  return open + small(full, false).replace(/<\/script/gi, '<\\/script') + close;
});
page = page.replace(/\{\{([\w./-]+)\}\}/g, (_, file) => read('src', file));
swap('<meta name="viewport"', `<!-- Packed so that it loads fast. The whole game, readable: ${NAME}/source.txt. Made by build.mjs of github.com/michaelcrosato/grand-torque: change it there. -->\n<meta name="viewport"`);
writeFileSync(`${out}/${NAME}.html`, page);
writeFileSync(`${beside}/source.txt`, whole);

const kb = (b) => (gzipSync(b, { level: 6 }).length / 1024).toFixed(1).padStart(7) + ' KB gzipped';
const run0 = read('src', 'data/run.json');
console.log('source.html ', kb(whole));
console.log('page        ', kb(page), ` of which the build record, last in the page, ${kb(run0).trim()}`);
for (const f of ['game.js', 'sound.js']) console.log(f.padEnd(12), kb(readFileSync(`${beside}/${f}`)));
for (const f of ['phone.bin', 'desk.bin']) console.log(f.padEnd(12), (readFileSync(`${beside}/${f}`).length / 1024).toFixed(1).padStart(7), 'KB');
const each = readdirSync(`${beside}/lang`).map((f) => gzipSync(readFileSync(`${beside}/lang/${f}`)).length).sort((a, b) => a - b);
console.log('a language  ', (each[0] / 1024).toFixed(1), 'to', (each.at(-1) / 1024).toFixed(1), 'KB gzipped;', each.length, 'of them');
