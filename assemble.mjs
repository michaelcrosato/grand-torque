// Joins src/ back into one readable page.
import { readFileSync, readdirSync } from 'node:fs';

export const gameFiles = (dir) => readdirSync(`${dir}/game`).filter((f) => f.endsWith('.js')).sort();
export const game = (dir) => gameFiles(dir).map((f) => readFileSync(`${dir}/game/${f}`, 'utf8')).join('');
export const read = (dir, file) => (file === 'game' ? game(dir) : readFileSync(`${dir}/${file}`, 'utf8'));
export const assemble = (dir) => read(dir, 'page.html').replace(/\{\{([\w./-]+)\}\}/g, (_, file) => read(dir, file));
