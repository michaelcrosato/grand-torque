/**
 * shaders.mjs — counts what three.js does to get the game's shaders ready: how many times it writes a shader out of a
 * material (a "build", all of it on the main thread), what for, how long each took, and how many different shaders and
 * pipelines come out.
 *   node bench/shaders.mjs page.html [profile] [query] [--out=file.json] [--audit] [--race]
 * --audit writes the shader again each time one is taken from the cache, and says when the two differ.
 * --race goes on after the menu: what's put together behind it, then three races (dry, wet at night, the second course),
 * each from all four views. Only for the tuned page.
 * Fails when a shared shader isn't the one its material would get by itself.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { HUB, serve } from './server.mjs';
import { PROFILES, open } from './browser.mjs';
const args = process.argv.slice(2);
const outFile = args.find((a) => a.startsWith('--out='))?.slice(6);
const [page, profile = 'desktop', query = ''] = args.filter((a) => !a.startsWith('--'));
const build = path.join(HUB, 'lib/vendor/three/0.180.0/build/');
export function counted(pathname) {
  const m = /three\/0\.180\.0\/build\/(three\.(?:webgpu|core|tsl))\.min\.js$/.exec(pathname);
  if (!m) return null;
  let s = readFileSync(build + m[1] + '.js', 'utf8').replaceAll("./three.core.js", './three.core.min.js').replaceAll("'three/webgpu'", "'./three.webgpu.min.js'");
  if (m[1] === 'three.webgpu') {
    s = s.replace("				nodeBuilder.build();\n\n				nodeBuilderState = this._createNodeBuilderState( nodeBuilder );\n\n				nodeBuilderCache.set( cacheKey, nodeBuilderState );", `				const __t = performance.now();
				nodeBuilder.build();
				nodeBuilderState = this._createNodeBuilderState( nodeBuilder );
				( globalThis.__builds ||= [] ).push( { at: __t, ms: performance.now() - __t, type: renderObject.material.type, name: renderObject.material.name, mat: renderObject.material.id, custom: renderObject.material.isNodeMaterial === true, object: renderObject.object.type, oname: renderObject.object.name, instanced: !! renderObject.object.isInstancedMesh, pass: renderObject.passId, ctx: renderObject.context.id, lights: renderObject.lightsNode.getCacheKey(), attrs: Object.keys( renderObject.geometry.attributes ).sort().join(), vs: nodeBuilder.vertexShader, fs: nodeBuilder.fragmentShader, matKey: renderObject.getMaterialCacheKey(), dynKey: renderObject.getDynamicCacheKey(), receive: renderObject.object.receiveShadow } );
				nodeBuilderCache.set( cacheKey, nodeBuilderState );`);
    if (!s.includes('__builds')) throw new Error('three.js changed: nothing to count');
    s = s.replace('nodeBuilderState = nodeBuilderCache.get( cacheKey );\n\n			if ( nodeBuilderState === undefined ) {\n\n				const nodeBuilder = this.backend.createNodeBuilder( renderObject.object', `nodeBuilderState = nodeBuilderCache.get( cacheKey );
			if ( nodeBuilderState !== undefined && globalThis.__audit ) {
				const b = this.backend.createNodeBuilder( renderObject.object, this.renderer );
				b.scene = renderObject.scene; b.material = renderObject.material; b.camera = renderObject.camera; b.context.material = renderObject.material;
				b.lightsNode = renderObject.lightsNode; b.environmentNode = this.getEnvironmentNode( renderObject.scene ); b.fogNode = this.getFogNode( renderObject.scene ); b.clippingContext = renderObject.clippingContext;
				if ( this.renderer.getRenderTarget() ? this.renderer.getRenderTarget().multiview : false ) b.enableMultiview();
				b.build();
				const plain = ( s ) => s.replace( /(NodeBuffer|nodeBuffer|bufferUniform|render|object|frame)_?\\d+(Struct)?/g, '$1$2' ).replace( /nodeUniform\\d+/g, 'u' ).replace( /\\/\\/.*/g, '' );
				const same = plain( b.vertexShader ) === plain( nodeBuilderState.vertexShader ) && plain( b.fragmentShader ) === plain( nodeBuilderState.fragmentShader );
				( globalThis.__audits ||= [] ).push( { same, type: renderObject.material.type, name: renderObject.material.name, object: renderObject.object.type, oname: renderObject.object.name, parent: renderObject.object.parent?.name, a: same ? '' : plain( nodeBuilderState.vertexShader + nodeBuilderState.fragmentShader ), b: same ? '' : plain( b.vertexShader + b.fragmentShader ) } );
			}
			if ( nodeBuilderState === undefined ) {

				const nodeBuilder = this.backend.createNodeBuilder( renderObject.object`);
    if (!s.includes('__audits')) throw new Error('three.js changed: nothing to audit');
  }
  return s;
}
if (process.argv[1].endsWith('shaders.mjs')) {
  const server = await serve({ pages: { game: path.resolve(page) }, patch: counted });
  const { browser, context } = await open(PROFILES[profile]);
  const p = await context.newPage();
  const probe = readFileSync(new URL('probe.js', import.meta.url), 'utf8');
  const P = PROFILES[profile];
  await p.addInitScript(`window.__audit=${args.includes('--audit')};window.__benchConfig=${JSON.stringify({ cores: P.hw, memory: P.memory, platform: P.platform })};${probe}
    (() => { if (!window.GPUDevice) return; const D = GPUDevice.prototype; window.__pipes = []; window.__mods = 0;
      const m = D.createShaderModule; D.createShaderModule = function (...a) { window.__mods++; return m.apply(this, a); };
      const s = D.createRenderPipeline; D.createRenderPipeline = function (...a) { const t = performance.now(); const r = s.apply(this, a); window.__pipes.push([t, performance.now() - t, 'sync']); return r; };
      const y = D.createRenderPipelineAsync; D.createRenderPipelineAsync = function (...a) { const t = performance.now(); const r = y.apply(this, a); r.then(() => window.__pipes.push([t, performance.now() - t, 'async'])); return r; };
    })();`);
  p.on('pageerror', (e) => console.log('error', String(e).slice(0, 300)));
  await p.goto(`http://localhost:${server.port}/games/game.html?inspect${query ? '&' + query : ''}`);
  await p.waitForFunction(() => window.boot?.failed || window.__bench.shown, null, { timeout: 240000 });
  if (args.includes('--race')) {
    await p.waitForFunction(() => !window.pitwall.rest, null, { timeout: 120000 });
    for (const e of [{ id: 'drive' }, { id: 'drive', model: 'vela', weather: 'wet', light: 'night', service: true }, { id: 'custom', route: 'ridge', grid: 12, laps: 2, model: 'leto', light: 'sunset', weather: 'damp' }]) {
      const at = await p.evaluate(async (e) => {
        const g = pitwall;
        g.enter((g.makeEvent ?? g.event)(e), g.title);
        while (g.rest || g.input.disabled) await new Promise((r) => setTimeout(r, 20));
        g.world.auto = true; g.count = 0;
        const seen = [];
        for (const view of ['chase', 'cockpit', 'bonnet', 'bumper']) { g.view.cameraMode = view; await new Promise((r) => setTimeout(r, 1200)); seen.push(g.view.cameraMode); }
        return `${g.phase}, ${seen.join(' ')}, ${Math.round(g.player.s)} m, ${window.__audits?.length ?? 0} audited so far`;
      }, e);
      console.log(`raced ${JSON.stringify(e)}: ${at}`);
    }
  }
  const d = await p.evaluate(() => ({ builds: window.__builds, pipes: window.__pipes, mods: window.__mods, audits: window.__audits, ready: __bench.ready, drive: __bench.drive }));
  if (outFile) writeFileSync(outFile, JSON.stringify(d));
  const b = d.builds, sum = (a) => a.reduce((x, y) => x + y, 0);
  const uniq = (f) => new Set(b.map(f)).size;
  console.log(`ready ${d.ready.toFixed(0)}; ${b.length} builds, ${sum(b.map((x) => x.ms)).toFixed(0)} ms; ${uniq((x) => x.vs)} vertex and ${uniq((x) => x.fs)} fragment shaders, ${uniq((x) => x.vs + x.fs)} pairs; ${d.mods} modules; ${d.pipes?.length} pipelines (${d.pipes?.filter((x) => x[2] === 'sync').length} sync)`);
  console.log(`node materials ${b.filter((x) => x.custom).length} builds / ${sum(b.filter((x) => x.custom).map((x) => x.ms)).toFixed(0)} ms; instanced ${b.filter((x) => x.instanced).length} / ${sum(b.filter((x) => x.instanced).map((x) => x.ms)).toFixed(0)} ms`);
  if (d.audits) {
    const bad = d.audits.filter((x) => !x.same);
    console.log(`audit: ${d.audits.length} shared, ${bad.length} not the same as a shader of their own`);
    for (const x of bad.slice(0, 6)) {
      const a = x.a.split('\n'), b2 = x.b.split('\n'), i = a.findIndex((l, j) => l !== b2[j]);
      console.log(`  ${x.type} "${x.name}" on ${x.object} "${x.oname}" in "${x.parent}"\n    shared: ${a[i]?.trim().slice(0, 160)}\n    own:    ${b2[i]?.trim().slice(0, 160)}`);
    }
  }
  await browser.close(); server.close();
  process.exit(d.audits?.some((x) => !x.same) || args.includes('--audit') && !d.audits?.length ? 1 : 0);
}
