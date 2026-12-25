// src/view/drawing.ts
// What three.js works out for every draw of every picture, worked out once.
//
// Before it draws an object, r180 looks up what it's made of in a chain of maps, compares some hundred values of its
// material, finds its vertex buffers anew, and sends each shader's own copy of the camera and the lights. Of a race's
// hundred and more draws most are scenery where none of it can have changed. Here a draw remembers what it was last made
// from. While that's the same, only what differs is sent: a place that moved, a car's table, and the camera once for all.
// Whatever is new, or in any way unusual, goes three's own way.
const T62D = __webgpu;
const drawShapes = [
  "transparent", "blending", "premultipliedAlpha", "blendSrc", "blendDst", "blendEquation", "blendSrcAlpha", "blendDstAlpha", "blendEquationAlpha",
  "colorWrite", "depthWrite", "depthTest", "depthFunc", "stencilWrite", "alphaToCoverage", "wireframe", "polygonOffset", "polygonOffsetFactor", "polygonOffsetUnits"
];
/** A material as it was when it was last looked at, but for its side, which each draw minds itself. `stamp` goes up with every change. */
var Look = class {
  stamp = 0;
  seen = -1;
  constructor(m, uniforms) {
    this.material = m;
    // A physical material keeps some of them behind getters: what those read is quicker to get at.
    this.names = [...drawShapes, ...uniforms].filter((k) => m[k] !== void 0).map((k) => m["_" + k] === m[k] ? "_" + k : k);
    this.values = [];
    this.parts = [];
    this.keep();
  }
  keep() {
    const m = this.material;
    this.values = this.names.map((k) => m[k]);
    this.parts = this.values.filter((v) => v !== null && typeof v === "object").map((v) => ({ v, is: Look.inside(v) }));
  }
  static inside(v) {
    if (v.isTexture) return [v.version, v.offset.x, v.offset.y, v.repeat.x, v.repeat.y, v.rotation, v.center.x, v.center.y];
    return v.isColor ? [v.r, v.g, v.b] : v.toArray ? v.toArray() : [];
  }
  check(id) {
    this.seen = id;
    const { material: m, names, values, parts: parts3 } = this;
    let same = true;
    for (let i = 0; same && i < names.length; i++) same = m[names[i]] === values[i];
    for (let i = 0; same && i < parts3.length; i++) {
      const { v, is } = parts3[i];
      if (v.isColor) same = v.r === is[0] && v.g === is[1] && v.b === is[2];
      else if (v.isTexture) same = v.version === is[0] && v.offset.x === is[1] && v.offset.y === is[2] && v.repeat.x === is[3] && v.repeat.y === is[4] && v.rotation === is[5] && v.center.x === is[6] && v.center.y === is[7];
      else same = Look.inside(v).every((n, j) => n === is[j]);
    }
    if (same) return;
    this.keep();
    this.stamp++;
  }
};
/** What an object was last drawn from, for one kind of picture. */
var Drawn = class {
  draw = null;
  usual = false;
  /** Its material may change just before it's drawn. */
  changing = false;
  /** Scenery of the course: nothing changes its material or its geometry, but a picture on it may be drawn anew. */
  settled = false;
  prints = null;
  printed = 0;
  look = null;
  stamp = 0;
  version = 0;
  side = 0;
  shaded = false;
  geometry = null;
  index = null;
  attributes = null;
  names = null;
  buffers = null;
  versions = 0;
  sky = 0;
  air = 0;
  fill = 0;
  clip = "";
  table = void 0;
  place = new Float64Array(16);
  monitor = null;
  state = null;
  once = null;
  each = null;
  loose = null;
  constructor(material, context, lights2, pass) {
    this.material = material;
    this.context = context;
    this.lights = lights2;
    this.pass = pass;
  }
};
/** Where a draw's commands get their pipeline, bindings and buffers from. */
var Plan = class {
  constructor(gpu, draw, epoch) {
    this.epoch = epoch;
    this.pipeline = draw.pipeline;
    this.groups = draw.getBindings();
    this.buffers = draw.getVertexBuffers();
    this.index = draw.geometry.index;
    this.line = gpu.get(draw.pipeline);
    this.slots = this.groups.map((g) => gpu.get(g));
    this.vertices = this.buffers.map((b) => gpu.get(b));
    this.corners = gpu.get(this.index);
    this.format = this.index.array instanceof Uint16Array ? "uint16" : "uint32";
  }
};
function quickDraws(renderer) {
  const { backend: gpu, info, _objects: objects, _nodes: nodes, _geometries: shapes, _bindings: slots, _pipelines: lines } = renderer;
  const frame2 = nodes?.nodeFrame, { utils, pipelineUtils } = gpu;
  if (T62D.REVISION !== "180" || !gpu.isWebGPUBackend || !frame2 || renderer._handleObjectFunction !== renderer._renderObjectDirect) return;
  const { onBeforeRender: noBefore, onAfterRender: noAfter } = T62D.Object3D.prototype, selfReference = T62D.Node.prototype.updateReference;
  shareCamera(renderer);

  // ---- The commands ----
  let epoch = 0;
  const destroy = gpu.destroyAttribute, paint = gpu.draw;
  gpu.destroyAttribute = function(a) {
    epoch++;
    return destroy.call(this, a);
  };
  const send = (draw, object, { currentPass: pass, currentSets: sets }) => {
    const p = draw.getDrawParameters();
    if (p === null || !p.vertexCount) return;
    let plan = draw.plan;
    if (plan === void 0 || plan.epoch !== epoch || plan.pipeline !== draw.pipeline || plan.groups !== draw._bindings || plan.buffers !== draw.vertexBuffers || plan.index !== draw.geometry.index) plan = draw.plan = new Plan(gpu, draw, epoch);
    const { line: { pipeline }, groups: groups2, slots: slots2, buffers, vertices, index: index2 } = plan, bound = sets.bound ??= [], { attributes: held } = sets;
    if (sets.pipeline !== pipeline) {
      pipelineUtils.setPipeline(pass, pipeline);
      sets.pipeline = pipeline;
    }
    for (let i = 0; i < groups2.length; i++) {
      const at3 = groups2[i].index, group5 = slots2[i].group;
      if (bound[at3] !== group5) {
        pass.setBindGroup(at3, group5);
        bound[at3] = group5;
      }
      sets.bindingGroups[at3] = groups2[i].id;
    }
    if (sets.index !== index2) {
      pass.setIndexBuffer(plan.corners.buffer, plan.format);
      sets.index = index2;
    }
    for (let i = 0; i < buffers.length; i++) if (held[i] !== buffers[i]) {
      pass.setVertexBuffer(i, vertices[i].buffer);
      held[i] = buffers[i];
    }
    pass.drawIndexed(p.vertexCount, p.instanceCount, p.firstVertex, 0, 0);
    info.update(object, p.vertexCount, p.instanceCount);
  };
  gpu.draw = function(draw, count2) {
    const { object, material, context, geometry } = draw, data = this.get(context);
    if (data.currentPass && geometry.index && data.occlusionQuerySet === void 0 && !draw.camera.isArrayCamera && !object.isBatchedMesh && !material.wireframe && !(context.stencil && material.stencilWrite) && !geometry.indirect && !renderer._currentRenderBundle) return send(draw, object, data);
    if (data.currentSets) data.currentSets.bound = null;
    return paint.call(this, draw, count2);
  };

  // ---- What each draw was last made from ----
  // Three compares with what it saw last itself, and it doesn't see the quick ones: a car back where it was then would
  // stay where a quick draw had put it.
  const asks = nodes.needsRefresh;
  nodes.needsRefresh = function(draw) {
    const changed = asks.call(this, draw), { quick } = draw;
    draw.quick = false;
    return changed || quick === true;
  };
  const known = /* @__PURE__ */ new WeakMap(), looks = /* @__PURE__ */ new WeakMap(), programs = /* @__PURE__ */ new WeakMap(), airs = /* @__PURE__ */ new WeakMap();
  const picture = { id: -1, lights: null, sky: 0, air: 0, fill: 0, usual: false, data: null };
  /** What's the same for all that's drawn into one picture. */
  const setOut = (scene, camera, lightsNode, context) => {
    picture.id = frame2.renderId;
    picture.lights = lightsNode;
    const data = picture.data = gpu.get(context);
    // A lamp with a picture in it: three looks at that itself.
    picture.usual = !!data.currentPass && data.occlusionQuerySet === void 0 && !camera.isArrayCamera && !renderer._currentRenderBundle && !renderer.getMRT() && !scene.overrideMaterial && !lightsNode.getLights().some((l) => l.isSpotLight && l.map);
    if (!picture.usual) return;
    picture.sky = nodes.getCacheKey(scene, lightsNode);
    // How bright the sky's light is: with showers about, that goes up and down all the time.
    picture.fill = scene.environmentIntensity;
    const turn = scene.environmentRotation;
    const now2 = [scene.environment, turn?.x, turn?.y, turn?.z, scene.background, scene.backgroundIntensity, utils.getSampleCountRenderContext(context), utils.getCurrentColorSpace(context), utils.getCurrentColorFormat(context), utils.getCurrentDepthStencilFormat(context)];
    let air = airs.get(context);
    if (!air) airs.set(context, air = { stamp: 0, now: now2 });
    if (now2.some((v, i) => v !== air.now[i])) {
      air.now = now2;
      air.stamp++;
    }
    picture.air = air.stamp;
  };
  /** Which of a shader's values are asked for once in a picture, and which for every draw. */
  const programOfDraw = (state2) => {
    let program = programs.get(state2);
    if (!program) {
      const once2 = [], each = [];
      for (const n of state2.updateNodes) (n.getUpdateType() !== "object" && n.updateReference === selfReference ? once2 : each).push(n);
      programs.set(state2, program = { once: once2, each });
    }
    return program;
  };
  const versionsOf = (buffers, index2) => {
    let n = index2.version;
    for (let i = 0; i < buffers.length; i++) n += buffers[i].version;
    return n;
  };
  const printsOf = (textures) => {
    let n = 0;
    for (let i = 0; i < textures.length; i++) n += textures[i].version;
    return n;
  };
  const note = (one, draw) => {
    const { object, material, geometry, context } = draw;
    one.usual = !!object.isMesh && !object.isSkinnedMesh && !object.isBatchedMesh && !object.morphTargetInfluences && !!geometry.index && !geometry.indirect && !material.isShadowPassMaterial && !material.wireframe && !(context.stencil && material.stencilWrite);
    if (!one.usual) return;
    if (one.draw !== draw) {
      one.draw = draw;
      one.state = draw.getNodeBuilderState();
      one.monitor = draw.getMonitor();
      ({ once: one.once, each: one.each } = programOfDraw(one.state));
      one.changing = object.onBeforeRender !== noBefore && !(object instanceof Neighbourhood) && !(object instanceof Rig);
      // A texture that's no material's own: the sky's, or a picture of the scene.
      const own2 = new Set(one.state.updateNodes.map((n) => n.node).filter(Boolean));
      one.loose = draw.getBindings().flatMap((g) => g.bindings).filter((b) => b.textureNode && !own2.has(b.textureNode));
      const release = draw.onDispose;
      draw.onDispose = () => {
        if (one.draw === draw) one.draw = null;
        release();
      };
    }
    let look = looks.get(material);
    if (!look) looks.set(material, look = new Look(material, one.monitor.refreshUniforms));
    look.check(picture.id);
    one.settled = object.fixed === true;
    one.look = look;
    one.stamp = look.stamp;
    one.prints = look.parts.map(({ v }) => v).filter((v) => v.isTexture);
    one.printed = printsOf(one.prints);
    one.side = material.side;
    one.version = material.version;
    one.geometry = geometry;
    one.index = geometry.index;
    one.attributes = draw.getAttributes();
    one.buffers = draw.getVertexBuffers();
    one.names = one.attributes.map((a) => Object.keys(geometry.attributes).find((k) => geometry.attributes[k] === a));
    one.versions = versionsOf(one.buffers, one.index);
    one.shaded = object.receiveShadow;
    one.sky = picture.sky;
    one.air = picture.air;
    one.fill = picture.fill;
    one.clip = draw.clippingContextCacheKey;
    one.table = object.frame?.version;
    one.place.set(object.matrixWorld.elements);
  };
  const unchanged = (one, object, material, clippingContext) => {
    const { draw, look, geometry, attributes: attributes2, names } = one;
    if (!one.usual || draw === null || draw.attributes !== attributes2 || one.version !== material.version || one.side !== material.side || one.sky !== picture.sky || one.air !== picture.air || one.geometry !== object.geometry || one.index !== geometry.index || one.shaded !== object.receiveShadow || clippingContext && clippingContext.cacheKey !== one.clip) return false;
    if (one.settled) return printsOf(one.prints) === one.printed;
    if (look.seen !== picture.id || one.changing) look.check(picture.id);
    if (look.stamp !== one.stamp) return false;
    const now2 = geometry.attributes;
    for (let i = 0; i < names.length; i++) if (names[i] !== void 0 && now2[names[i]] !== attributes2[i]) return false;
    return true;
  };
  const stirred = (loose) => {
    for (let i = 0; i < loose.length; i++) if (loose[i].textureNode.value !== loose[i].texture || loose[i].version !== loose[i].texture.version) return true;
    return false;
  };
  const whole = renderer._renderObjectDirect;
  const drawOne = function(object, material, scene, camera, lightsNode, group5, clippingContext, passId) {
    const context = renderer._currentRenderContext;
    if (picture.id !== frame2.renderId || picture.lights !== lightsNode) setOut(scene, camera, lightsNode, context);
    if (!picture.usual) return whole.call(renderer, object, material, scene, camera, lightsNode, group5, clippingContext, passId);
    let all = known.get(object), one;
    if (all === void 0) known.set(object, all = []);
    for (let i = 0; i < all.length; i++) if (all[i].material === material && all[i].context === context && all[i].lights === lightsNode && all[i].pass === passId) {
      one = all[i];
      break;
    }
    if (one === void 0 || !unchanged(one, object, material, clippingContext)) {
      const draw2 = objects.get(object, material, scene, camera, lightsNode, context, clippingContext, passId);
      draw2.drawRange = object.geometry.drawRange;
      draw2.group = group5;
      const fresh2 = nodes.needsRefresh(draw2);
      if (fresh2) {
        nodes.updateBefore(draw2);
        // That may have drawn a picture of its own, like the sun's shadows. This one goes on.
        if (picture.id !== frame2.renderId) setOut(scene, camera, lightsNode, context);
        shapes.updateForRender(draw2);
        nodes.updateForRender(draw2);
        slots.updateForRender(draw2);
      }
      lines.updateForRender(draw2);
      gpu.draw(draw2, info);
      if (fresh2) nodes.updateAfter(draw2);
      if (!one) {
        one = new Drawn(material, context, lightsNode, passId);
        if (all.push(one) > 6) all.shift();
      }
      note(one, draw2);
      return;
    }
    const { draw, monitor, state: state2, place, buffers } = one, { id } = picture, first = monitor.renderId !== id, at3 = object.matrixWorld.elements;
    draw.drawRange = object.geometry.drawRange;
    draw.group = group5;
    let fresh = monitor.hasNode || one.fill !== picture.fill;
    one.fill = picture.fill;
    for (let i = 0; i < 16; i++) if (at3[i] !== place[i]) {
      place[i] = at3[i];
      fresh = true;
    }
    if (one.table !== void 0 && one.table !== object.frame.version) {
      one.table = object.frame.version;
      fresh = true;
    }
    if (first || fresh) {
      if (state2.updateBeforeNodes.length) {
        nodes.updateBefore(draw);
        if (picture.id !== id) setOut(scene, camera, lightsNode, context);
      }
      if (!fresh) fresh = stirred(one.loose);
    }
    const versions = one.settled ? one.versions : versionsOf(buffers, one.index);
    if (versions !== one.versions) {
      one.versions = versions;
      shapes.updateForRender(draw);
    }
    if (first || fresh) {
      draw.quick = true;
      nodes.getNodeFrameForRender(draw);
      if (first) {
        monitor.renderId = id;
        for (let i = 0; i < one.once.length; i++) frame2.updateNode(one.once[i]);
      }
      if (fresh) for (let i = 0; i < one.each.length; i++) frame2.updateNode(one.each[i]);
      const groups2 = draw._bindings;
      for (let i = 0; i < groups2.length; i++) if (groups2[i].bindings[0].groupNode?.shared ? first : fresh) slots._update(groups2[i], groups2);
    }
    send(draw, object, picture.data);
    if ((first || fresh) && state2.updateAfterNodes.length) nodes.updateAfter(draw);
  };
  renderer._handleObjectFunction = renderer._renderObjectDirect = drawOne;
  const each2 = renderer._renderObjects;
  renderer._renderObjects = function(list, camera, scene, lightsNode, passId = null) {
    if (this._currentRenderObjectFunction !== this.renderObject || this._handleObjectFunction !== drawOne || scene.overrideMaterial || passId) return each2.call(this, list, camera, scene, lightsNode, passId);
    for (let i = 0; i < list.length; i++) {
      const { object, geometry, material, group: group5, clippingContext } = list[i];
      // Both sides of something see-through, one after the other.
      if (material.transparent === true && material.side === T62D.DoubleSide && material.forceSinglePass === false) {
        this.renderObject(object, scene, camera, geometry, material, group5, lightsNode, clippingContext, passId);
        continue;
      }
      if (object.onBeforeRender !== noBefore) object.onBeforeRender(this, scene, camera, geometry, material, group5);
      drawOne(object, material, scene, camera, lightsNode, group5, clippingContext, passId);
      if (object.onAfterRender !== noAfter) object.onAfterRender(this, scene, camera, geometry, material, group5);
    }
  };
}
/** Finds what a camera sees, as three.js does, but passes over the groups of a car that hold nothing to draw. */
function quickWalk(renderer) {
  const walk = renderer._projectObject, seen = new T62D.Frustum(), lens = new T62D.Matrix4();
  if (T62D.REVISION !== "180" || !walk) return;
  // Three's kinds of things: a group, a mesh, a light, one of several levels of detail, or what it had better see to itself.
  const kindOf = (o) => o.isSprite || o.isLineLoop || o.isBundleGroup || o.isClippingGroup || o.isBatchedMesh || o.isSkinnedMesh ? 5 : o.isLOD ? 4 : o.isLight ? 3 : o.isMesh || o.isLine || o.isPoints ? 2 : o.isGroup ? 1 : 0;
  const visit = (object, camera, order, list, clip) => {
    if (object.visible === false || object.bare === true) return;
    const kind = object.kindDrawn ??= kindOf(object), { children } = object;
    if (kind === 5) return walk.call(renderer, object, camera, order, list, clip);
    if ((object.layers.mask & camera.layers.mask) !== 0) {
      if (kind === 2) {
        const { geometry, material } = object, m = object.matrixWorld.elements;
        if (Array.isArray(material)) return walk.call(renderer, object, camera, order, list, clip);
        if (material.visible && (!object.frustumCulled || seen.intersectsObject(object, camera))) {
          if (geometry.boundingSphere === null) geometry.computeBoundingSphere();
          const { x, y, z } = geometry.boundingSphere.center, e2 = lens.elements;
          const X3 = m[0] * x + m[4] * y + m[8] * z + m[12], Y3 = m[1] * x + m[5] * y + m[9] * z + m[13], Z3 = m[2] * x + m[6] * y + m[10] * z + m[14];
          list.push(object, geometry, material, order, e2[2] * X3 + e2[6] * Y3 + e2[10] * Z3 + e2[14], null, clip);
        }
      } else if (kind === 1) order = object.renderOrder;
      else if (kind === 4) {
        if (object.autoUpdate === true) object.update(camera);
      } else if (kind === 3) list.pushLight(object);
    }
    for (let i = 0; i < children.length; i++) visit(children[i], camera, order, list, clip);
  };
  renderer._projectObject = function(object, camera, order, list, clip) {
    // Getting shaders ready goes by what the last picture saw, and both of a headset's eyes by more than one camera.
    if (camera.isArrayCamera || renderer._compilationPromises) return walk.call(this, object, camera, order, list, clip);
    lens.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    seen.setFromProjectionMatrix(lens, camera.coordinateSystem, camera.reversedDepth);
    visit(object, camera, order, list, clip);
  };
}
/**
 * Every shader has a buffer of its own for the camera, the lights and the mist, and three fills each of them for every
 * picture: a hundred of them, five of which differ. Those that say the same are one here, sent once for a picture.
 */
function shareCamera(renderer) {
  const { backend: gpu, _bindings: slots, _nodes: nodes } = renderer, frame2 = nodes.nodeFrame, { device } = gpu;
  const commons = /* @__PURE__ */ new Map(), groups2 = /* @__PURE__ */ new Map(), pictures2 = [];
  const init = slots._init, ask = nodes.updateGroup, make2 = gpu.createBindings, begin = gpu.beginRender, finish = gpu.finishRender;
  const ofCamera = /^camera(Near|Far|Position|(Projection|View|World|Normal)Matrix|ProjectionMatrixInverse)$/;
  slots._init = function(group5) {
    for (const b of group5.bindings) {
      if (!b.isNodeUniformsGroup || b.groupNode.name !== "render" || !b.groupNode.shared || b.common) continue;
      const size4 = b.byteLength;
      const key2 = [b.getVisibility?.() ?? b.visibility, size4, ...b.uniforms.map((u) => {
        const { node } = u.nodeUniform;
        return `${u.getType()}@${u.offset}:${ofCamera.test(node.name) ? node.name : node.id}`;
      })].join();
      let common = commons.get(key2);
      if (!common) commons.set(key2, common = { key: key2, at: -1, words: new Uint32Array(size4 / 4).fill(4294967295), buffer: device.createBuffer({ label: "picture", size: size4, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }) });
      b.common = common;
      gpu.get(b).buffer = common.buffer;
    }
    return init.call(this, group5);
  };
  gpu.createBindings = function(group5, ...more) {
    const made = make2.call(this, group5, ...more);
    if (group5.bindings.every((b) => b.common)) {
      const key2 = group5.bindings.map((b) => b.common.key).join("|"), data = this.get(group5), first = groups2.get(key2);
      if (first) data.group = first;
      else groups2.set(key2, data.group);
    }
    return made;
  };
  const send = (common, words) => {
    common.words.set(words);
    device.queue.writeBuffer(common.buffer, 0, common.words, 0);
  };
  nodes.updateGroup = function(b) {
    const { common } = b, id = frame2.renderId;
    if (!common) return ask.call(this, b);
    // Nothing is drawn while shaders are being got ready.
    if (common.at === id || renderer._compilationPromises) return false;
    b.update();
    const words = b.words ??= new Uint32Array(b.buffer.buffer);
    let i = 0;
    while (i < words.length && words[i] === common.words[i]) i++;
    if (i < words.length) {
      // A picture within a picture, like a shadow: the outer one gets its own back.
      const inner = pictures2.length > 1 && pictures2.at(-1);
      if (inner && !inner.undo.has(common) && pictures2.some((p) => p.id === common.at)) inner.undo.set(common, common.words.slice());
      send(common, words);
    }
    common.at = id;
    return false;
  };
  gpu.beginRender = function(context) {
    pictures2.push({ id: frame2.renderId, undo: /* @__PURE__ */ new Map() });
    return begin.call(this, context);
  };
  gpu.finishRender = function(context) {
    const out2 = finish.call(this, context), { undo } = pictures2.pop();
    for (const [common, words] of undo) send(common, words);
    return out2;
  };
}
