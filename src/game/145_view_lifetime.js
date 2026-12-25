// src/view/lifetime.ts
function ownDraws(renderer) {
  ownSamplers(renderer);
  keepPipelines(renderer);
  if (globalThis.__matrixFast && !globalThis.__torqueVR) oneSky(renderer);
  shareBuilds(renderer);
  recordDraws(renderer);
  leanPasses(renderer);
  renderer.setOpaqueSort(nearFirst);
  const { _objects: cache, _nodes: nodes } = renderer;
  quickWalk(renderer);
  if (!cache?.createRenderObject) return;
  quickDraws(renderer);
  const create = cache.createRenderObject;
  cache.createRenderObject = function(...args) {
    const draw = create.apply(this, args);
    // Materials that outlive what's drawn with them would hold on to every car there ever was.
    const rig = draw.object instanceof Rig;
    if (draw.material.isShadowPassMaterial || rig) {
      const geo = draw.geometry, release = draw.onDispose;
      let active = true;
      const retire = () => {
        queueMicrotask(() => {
          if (active) draw.dispose();
        });
      };
      geo.addEventListener("dispose", retire);
      draw.onDispose = () => {
        active = false;
        geo.removeEventListener("dispose", retire);
        release();
      };
    }
    return draw;
  };
}
/** The next car, or the next course, is mostly drawn with the last one's shaders: they needn't be written and compiled again. */
function keepPipelines(renderer) {
  const pipes = renderer._pipelines;
  for (const release of ["_releasePipeline", "_releaseProgram"]) {
    const drop = pipes[release], shelf = new Shelf(256, (o) => o.usedTimes || drop.call(pipes, o));
    pipes[release] = (o) => shelf.keep(o, o);
  }
}
/**
 * A phone's graphics chip draws a small tile at a time, and pays for all that a pass fetches from memory or leaves there.
 * Three keeps every depth, though nobody looks at it again, and to put the finished picture on the screen it fetches the
 * last one and its depth first, only to paint all over them.
 */
function leanPasses(renderer) {
  const { backend: gpu, _renderOutput: output } = renderer;
  if (!gpu.isWebGPUBackend || !output) return;
  const { beginRender, _getRenderPassDescriptor: describe, _getDefaultRenderPassDescriptor: describeScreen } = gpu;
  // Three sets these on its way to the pass. They're ours.
  const always = (part, k, value) => Object.defineProperty(part, k, { get: () => value, set() {}, enumerable: true });
  let context = null, last = false;
  gpu.beginRender = function(now) {
    context = now;
    try {
      return beginRender.call(this, now);
    } finally {
      context = null;
    }
  };
  gpu._getRenderPassDescriptor = function(...args) {
    const pass = describe.apply(this, args), target = context?.renderTarget;
    // Whoever draws on top of what's there needs all of it.
    if (target && renderer.autoClear) {
      if (pass.depthStencilAttachment && !target.depthTexture) always(pass.depthStencilAttachment, "depthStoreOp", "discard");
      for (const a of pass.colorAttachments) if (a.resolveTarget) always(a, "storeOp", "discard");
    }
    return pass;
  };
  gpu._getDefaultRenderPassDescriptor = function() {
    const pass = describeScreen.call(this);
    if (!last || !context || context.viewport || context.scissor) return pass;
    const colour = { ...pass.colorAttachments[0], clearValue: { r: 0, g: 0, b: 0, a: 1 } };
    always(colour, "loadOp", "clear");
    return { colorAttachments: [colour] };
  };
  /** Puts pictures that are finished but for their colours on the screen. */
  renderer.present = function(scene, camera) {
    const { depth } = this;
    last = true;
    this.depth = false;
    try {
      this._renderScene(scene, camera, false);
    } finally {
      this.depth = depth;
      last = false;
    }
  };
  renderer._renderOutput = function(target) {
    const { depth } = this;
    last = !this.getRenderTarget() && !this.getOutputRenderTarget();
    if (last) this.depth = false;
    try {
      return output.call(this, target);
    } finally {
      this.depth = depth;
      last = false;
    }
  };
}
/**
 * What hides a lot is drawn first, for what's behind it is then never painted: cars, the road, what stands about by how
 * near it is, then the land, the sea and the sky.
 */
function nearFirst(a, b) {
  return a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || layerOf(a.object) - layerOf(b.object) || a.z - b.z || a.id - b.id;
}
function layerOf(o) {
  if (o.layer === void 0) {
    let p = o;
    while (p && !(p.layer < 0)) p = p.parent;
    const ball = o.geometry?.boundingSphere;
    o.layer = p ? p.layer : ball && !o.isInstancedMesh && ball.radius > 300 ? ball.radius : 0;
  }
  return o.layer;
}
function recordDraws(renderer) {
  const nodes = renderer._nodes;
  if (!nodes?.needsRefresh) return;
  const changes = nodes.needsRefresh;
  const environment = /* @__PURE__ */ new WeakMap(), places = /* @__PURE__ */ new WeakMap();
  nodes.needsRefresh = function(draw) {
    // Settled scenery has nodes of its own, but they only read its vertices: it's refreshed like any other material.
    if (draw.material.userData.steady) draw.getMonitor().hasNode = false;
    let updated = changes.call(this, draw);
    if (draw.material.envMap === null && draw.material.envMapIntensity !== void 0 && draw.scene) {
      const fill = draw.scene.environmentIntensity;
      if (environment.get(draw) !== fill) {
        environment.set(draw, fill);
        updated = true;
      }
    }
    const o = draw.object;
    const place = o instanceof Crowd ? o.instanceMatrix.version : o instanceof Rig ? o.frame.version : void 0;
    if (place !== void 0 && place !== places.get(draw)) {
      places.set(draw, place);
      updated = true;
    }
    if (updated) {
      const last = draw.getMonitor().renderObjects?.get(draw);
      if (last) {
        last.worldMatrix.copy(draw.object.matrixWorld);
        const now = draw.material, then = last.material;
        if (now.color) then.color?.copy(now.color);
        if (now.emissive) then.emissive?.copy(now.emissive);
        then.opacity = now.opacity;
      }
    }
    return updated;
  };
}
function ownSamplers(renderer) {
  const { backend: gpu, _nodes: nodes } = renderer;
  if (!gpu.createNodeBuilder || !nodes?._createNodeBuilderState) return;
  const create = gpu.createNodeBuilder, commit = nodes._createNodeBuilderState, release = nodes.delete;
  const staged = /* @__PURE__ */ new WeakMap(), active = /* @__PURE__ */ new WeakMap();
  function detach(key2) {
    const links = active.get(key2);
    if (!links) return;
    for (const [tex, fn] of links) tex.removeEventListener("dispose", fn);
    active.delete(key2);
  }
  gpu.createNodeBuilder = function(...args) {
    const b = create.apply(this, args), bind = b.getUniformFromNode;
    const links = [];
    staged.set(b, links);
    b.getUniformFromNode = function(node, type, ...args2) {
      if (!/texture/i.test(type)) return bind.call(this, node, type, ...args2);
      const src = node.value;
      const before = src?._listeners?.dispose?.length || 0;
      const result = bind.call(this, node, type, ...args2);
      const after = src?._listeners?.dispose;
      if (src && after) for (let i = before; i < after.length; i++) links.push([src, after[i]]);
      return result;
    };
    return b;
  };
  nodes._createNodeBuilderState = function(b) {
    const program = commit.call(this, b), list = staged.get(b);
    if (list?.length) {
      active.set(program, list);
      const clone = program.createBindings;
      program.createBindings = function() {
        const prior = /* @__PURE__ */ new Map();
        for (const group7 of this.bindings) for (const { texture: texture10 } of group7.bindings) {
          if (texture10) prior.set(texture10, texture10._listeners?.dispose?.length || 0);
        }
        const groups2 = clone.call(this), registered = [];
        prior.forEach((length7, tex) => {
          const now = tex._listeners?.dispose;
          if (now) for (let j = length7; j < now.length; j++) registered.push([tex, now[j]]);
        });
        for (let i = 0; i < groups2.length; i++) if (groups2[i] !== this.bindings[i]) {
          for (const slot3 of groups2[i].bindings) if (slot3.texture?.isRenderTargetTexture && slot3.textureNode) {
            let swap;
            const update = slot3.update;
            slot3.update = function() {
              const tex = this.textureNode.value;
              if (!tex || tex === this.texture) return update.call(this);
              const count2 = tex._listeners?.dispose?.length || 0;
              const result = update.call(this);
              const added = tex._listeners?.dispose?.[count2];
              if (added) {
                if (swap) {
                  swap[0].removeEventListener("dispose", swap[1]);
                  swap[0] = tex;
                  swap[1] = added;
                } else registered.push(swap = [tex, added]);
              }
              return result;
            };
          }
        }
        if (registered.length) active.set(groups2, registered);
        return groups2;
      };
    }
    return program;
  };
  const cache = nodes.nodeBuilderCache, shelf = new Shelf(128, (program, key2) => {
    if (--program.usedTimes) return;
    cache.delete(key2);
    detach(program);
  });
  nodes.delete = function(o) {
    const program = o._nodeBuilderState, key2 = program && this.getForRenderCacheKey(o), shelved = +shelf.kept.has(key2);
    if (program?.usedTimes === 1 + shelved && cache.get(key2) === program) {
      // The shelf counts as a user.
      program.usedTimes += 1 - shelved;
      // It would keep the whole car it last drew.
      for (const node of program.updateNodes) if (node.reference) node.reference = null;
      shelf.keep(key2, program);
    }
    const out = release.call(this, o);
    if (o._bindings) detach(o._bindings);
    if (program && program.usedTimes === 0) detach(program);
    return out;
  };
}

