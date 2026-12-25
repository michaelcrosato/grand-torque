// src/view/lifetime.ts
function ownDraws(renderer) {
  ownSamplers(renderer);
  if (globalThis.__matrixFast && !globalThis.__torqueVR) oneSky(renderer);
  shareBuilds(renderer);
  recordDraws(renderer);
  const { _objects: cache, _nodes: nodes } = renderer;
  if (!cache?.createRenderObject) return;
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
          // The last one with its shader stays: the next car would have to have it written again.
          if (active && (!rig || nodes.get(draw).nodeBuilderState?.usedTimes > 1)) draw.dispose();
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
  nodes.delete = function(o) {
    const program = o._nodeBuilderState;
    const out = release.call(this, o);
    if (o._bindings) detach(o._bindings);
    if (program && program.usedTimes === 0) detach(program);
    return out;
  };
}

