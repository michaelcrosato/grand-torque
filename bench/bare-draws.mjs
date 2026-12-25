/**
 * bare-draws.mjs — does every draw get what it needs? 145c_view_drawing.js skips what three.js would work out again for
 * things that haven't changed. Here three's own whole refresh follows each draw, and must find nothing left to send.
 *   node bench/bare-draws.mjs [out/source.html] [--scenes chase,cockpit] [--query graphics=lite]
 * One picture has a clock of its own (the sky's), so it is always a moment behind: a few of those a frame are right.
 */
import { SCENES, hush, stage } from './scenes.mjs';
import { openPage } from './bare.mjs';

const args = process.argv.slice(2), one = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; };
const page = await openPage(args[0] && !args[0].startsWith('--') ? args[0] : 'out/source.html', { query: 'inspect&lang=en&' + one('query', 'graphics=lite'), before(w) { w.__reseed = () => {}; } });
await page.until(() => boot.failed || document.body.dataset.ready === 'true' && window.pitwall && !pitwall.rest);
await hush();
const r = pitwall.view.r, gpu = r.backend, { _nodes: nodes, _geometries: shapes, _bindings: slots, _attributes: attributes } = r;
const render = r.render; r.render = function (...a) { if (window.__quiet) return; return render.apply(this, a); };
// Commands are made, not carried out: nobody looks at the picture.
const queue = Object.getPrototypeOf(gpu.device.queue), submit = queue.submit; queue.submit = function () { return submit.call(this, []); };
let watch = null, inside = false, draws = 0;
const late = new Map(), note = (k) => { if (watch) late.set(watch + ': ' + k, (late.get(watch + ': ' + k) || 0) + 1); };
// Some buffers are sent with every refresh, changed or not.
const send = gpu.updateAttribute; gpu.updateAttribute = function (a) { if (watch && attributes.get(a).version >= (a.data ?? a).version) return; return send.call(this, a); };
for (const k of ['createAttribute', 'createBindings', 'updateBindings', 'createTexture', 'updateTexture']) { const f = gpu[k]; gpu[k] = function (...a) { note(k); return f.apply(this, a); }; }
const write = queue.writeBuffer; queue.writeBuffer = function (...a) { note('write ' + a[0].label); return write.apply(this, a); };
const look = (d) => {
  if (inside || window.__quiet) return;
  inside = true; draws++;
  if (!d.material.isShadowPassMaterial) {
    watch = `${d.object.constructor.name} ${d.material.type} ${d.material.name || d.object.name || d.object.parent?.name || ''}`;
    try { nodes.updateBefore(d); shapes.updateForRender(d); nodes.updateForRender(d); slots.updateForRender(d); if (gpu.needsRenderUpdate(d) && d.looked) note('pipeline'); d.looked = true; } finally { watch = null; }
  }
  inside = false;
};
// Whichever way it's drawn, a draw is asked for its corners just before.
const frameFor = nodes.getNodeFrameForRender;
nodes.getNodeFrameForRender = function (d) {
  nodes.getNodeFrameForRender = frameFor;
  const p = Object.getPrototypeOf(d), corners = p.getDrawParameters;
  p.getDrawParameters = function () { look(this); return corners.call(this); };
  return frameFor.call(this, d);
};
// Clouds that come and go change the light of everything.
SCENES.shower = { event: { id: 'drive', weather: 'shower' }, seconds: 50, camera: 'chase' };
// A photo with a long exposure moves the cars about for a while, and then they're back where they were.
SCENES.exposure = { ...SCENES.photorace, exposure: true };
const expose = async () => {
  const { photo } = pitwall, tick = async (n) => { for (let i = 0; i < n; i++) { window.__clock += 1000 / 60; pitwall.tick(window.__clock); await new Promise((f) => setTimeout(f, 0)); } };
  Object.assign(photo.lens, { shutter: 60, range: 5, azimuth: 40, height: 0.8 }); photo.changed();
  // Nothing may be put right on the way.
  inside = true;
  await tick(3); photo.shoot();
  for (let i = 0; i < 400 && photo.group; i++) await tick(1);
  if (photo.group || pitwall.menu.name !== 'lightbox') throw new Error('the photo was never finished');
  await tick(2); photo.edit();
  inside = false;
};
let bad = 0;
for (const id of one('scenes', 'chase,cockpit,wet,shower,night,split2,boxstop,club,film-return-5.2,exposure').split(',')) {
  late.clear(); window.__quiet = true;
  await stage(SCENES[id]);
  window.__quiet = false; if (SCENES[id].exposure) await expose();
  draws = 0; if (pitwall.world) pitwall.world.auto = true;
  for (let i = 0; i < 6; i++) { for (let j = 0; j < 5; j++) { window.__clock += 1000 / 60; pitwall.tick(window.__clock); } await new Promise((f) => setTimeout(f, 20)); }
  // The sky's clock: materials with nodes of their own may be late by one number, never anybody else.
  const wrong = [...late].filter(([k]) => !/^Mesh Mesh\w+NodeMaterial .*write bindingBuffer_object$/.test(k)), said = page.said.splice(0);
  bad += wrong.length + said.length;
  console.log(`${id}: ${draws} draws, ${wrong.length || said.length ? 'BAD' : 'nothing left to send'}`, ...wrong.map(([k, n]) => `\n  ${n} ${k}`), ...said.slice(0, 3).map((s) => '\n  ' + s.slice(0, 400)));
}
process.exit(bad ? 1 : 0);
