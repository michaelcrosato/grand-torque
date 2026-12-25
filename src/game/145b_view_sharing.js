// src/view/sharing.ts
// One shader build for everything that is drawn the same way.
//
// three.js r180 writes a new shader for every instanced mesh and, as the game used it, for every map, so
// a boot built the same few dozen shaders hundreds of times on the main thread. Here instances carry their
// matrices and tints as vertex attributes of their own geometry, and a shader is looked up by what its code
// depends on. Objects that share a shader also skip three's per-frame refresh while nothing about them changes.
const T62S = __webgpu;
const N12S = __tsl;
var crowdPlace;
var crowdTint;
/** A geometry that shares the source's buffers and can hold instance attributes of its own. */
function shareBuffers(source2) {
  const g = new T62S.BufferGeometry();
  g.type = source2.type;
  g.name = source2.name;
  if (source2.parameters) g.parameters = source2.parameters;
  g.index = source2.index;
  for (const name2 in source2.attributes) g.setAttribute(name2, source2.attributes[name2]);
  for (const part of source2.groups) g.addGroup(part.start, part.count, part.materialIndex);
  g.drawRange.start = source2.drawRange.start;
  g.drawRange.count = source2.drawRange.count;
  g.boundingBox = source2.boundingBox;
  g.boundingSphere = source2.boundingSphere;
  return g;
}
var Crowd = class extends T62S.InstancedMesh {
  constructor(geometry, material, count2) {
    super(shareBuffers(geometry), material, count2);
    const place = this.instanceMatrix, buffer2 = new T62S.InstancedInterleavedBuffer(place.array, 16, 1);
    // The game marks instanceMatrix as changed. The buffer that draws it follows.
    Object.defineProperty(buffer2, "version", { get: () => place.version, set() {} });
    for (let i = 0; i < 4; i++) this.geometry.setAttribute("place" + i, new T62S.InterleavedBufferAttribute(buffer2, 4, i * 4));
  }
  get instanceColor() {
    return this.tints ?? null;
  }
  set instanceColor(tints) {
    this.tints = tints;
    if (tints) this.geometry.setAttribute("tint", tints);
  }
};
(() => {
  const material = T62S.NodeMaterial.prototype, setup = material.setupPosition;
  material.setupPosition = function(builder) {
    const o = builder.object;
    if (!(o instanceof Crowd)) return setup.call(this, builder);
    // All of three's own set-up except its uniform buffer per object.
    o.isInstancedMesh = false;
    try {
      setup.call(this, builder);
    } finally {
      o.isInstancedMesh = true;
    }
    // r180 places an instance after its material's positionNode has moved the vertex, so this does too.
    const { attribute, mat4, positionLocal, normalLocal, transformNormal, varyingProperty } = N12S;
    crowdPlace ??= mat4(...[0, 1, 2, 3].map((i) => attribute("place" + i, "vec4")));
    positionLocal.assign(crowdPlace.mul(positionLocal).xyz);
    if (builder.hasGeometryAttribute("normal")) normalLocal.assign(transformNormal(normalLocal, crowdPlace));
    if (o.instanceColor) varyingProperty("vec3", "vInstanceColor").assign(crowdTint ??= attribute("tint", "vec3"));
    return positionLocal;
  };
})();
// What only the pipeline or the uniforms read: none of it changes the code of a shader.
const notInCode = /^(is[A-Z]|_)|^(visible|version|uuid|name|opacity|userData|id|depthFunc|depthTest|depthWrite|colorWrite|precision|polygonOffset|polygonOffsetFactor|polygonOffsetUnits|stencil\w*|shadowSide|forceSinglePass|coverage|blendColor|blendAlpha)$/;
const inCode = /* @__PURE__ */ new Map(), getters = /* @__PURE__ */ new Map();
function fieldsOf(m) {
  let own2 = getters.get(m.constructor);
  if (!own2) {
    own2 = [];
    for (let p = Object.getPrototypeOf(m); p && p !== Object.prototype; p = Object.getPrototypeOf(p)) {
      for (const [k, d] of Object.entries(Object.getOwnPropertyDescriptors(p))) if (typeof d.get === "function") own2.push(k);
    }
    getters.set(m.constructor, own2);
  }
  return new Set([...Object.keys(m), ...own2].filter((k) => {
    let reads = inCode.get(k);
    if (reads === void 0) inCode.set(k, reads = !notInCode.test(k));
    return reads;
  }));
}
// Numbers whose being zero or not changes the code, and numbers that choose a branch of it. The rest are uniforms.
const switches = new Set(["clearcoat", "transmission", "sheen", "iridescence", "anisotropy", "dispersion", "alphaTest"]);
const choices = new Set(["side", "blending", "blendSrc", "blendDst", "blendEquation", "normalMapType", "combine", "depthPacking"]);
/** What the code of a material's shader depends on, and the texture coordinates it reads. */
function materialCode(m, channels) {
  const slots = [];
  let key2 = m.type + "|" + m.customProgramCacheKey() + "|";
  for (const k of fieldsOf(m)) {
    const v = m[k];
    if (typeof v === "number") {
      if (switches.has(k)) key2 += k + (v !== 0 ? 1 : 0);
      else if (choices.has(k)) key2 += k + v;
      else continue;
    } else if (v?.isTexture) {
      let i = slots.indexOf(v);
      if (i < 0) i = slots.push(v) - 1;
      channels.add(v.channel);
      // Two slots with one texture share its binding, and the binding's kind and its coordinates are in the code.
      key2 += `${k}${i}:${v.mapping},${v.channel},${v.type},${v.format},${v.colorSpace},${v.type === T62S.UnsignedByteType ? "" : [v.magFilter, v.minFilter, v.wrapS, v.wrapT]},${+!!v.isRenderTargetTexture}${+!!v.isCubeTexture}${+!!v.isDepthTexture}${+!!v.isVideoTexture}${+!!v.isArrayTexture}${+!!v.isCanvasTexture}`;
    } else if (v?.isNode) key2 += k + v.getCacheKey();
    else if (typeof v === "string" || typeof v === "boolean") key2 += k + v;
    else continue;
    key2 += ",";
  }
  return key2;
}
/** The vertex attributes a shader reads. Node materials may ask for any of them. */
function shapeCode(g, m, channels) {
  const all = m.isNodeMaterial && !m.isShadowPassMaterial;
  let key2 = g.index ? "|index," : "|";
  for (const name2 of Object.keys(g.attributes).sort()) {
    if (!all) {
      if (name2 === "color" && !m.vertexColors) continue;
      const uv9 = /^uv(\d?)$/.exec(name2);
      if (uv9 && !channels.has(+uv9[1])) continue;
      if (!uv9 && !/^(position|normal|tangent|color|tint|part|tone|place\d)$/.test(name2)) continue;
    }
    const a = g.attributes[name2];
    key2 += `${name2},${a.itemSize},${a.data ? a.data.stride + "." + a.offset : ""}${a.normalized ? "n" : ""}${a.array.constructor.name};`;
  }
  for (const name2 of Object.keys(g.morphAttributes).sort()) key2 += "morph" + name2 + g.morphAttributes[name2].map((a) => a.id);
  return key2;
}
var codeKeys = /* @__PURE__ */ new Map();
/** A short number for a long description, exact where three's own 32-bit hash could collide. */
function codeId(text) {
  let id = codeKeys.get(text);
  if (id === void 0) codeKeys.set(text, id = codeKeys.size + 1);
  return id;
}
/**
 * three asks the same questions about types and children thousands of times for every shader it writes. The answers
 * about a type never change, and a list of children needn't be made one at a time.
 */
(() => {
  const builder = T62S.NodeBuilder.prototype;
  for (const ask of ["getVectorType", "getTypeLength", "getComponentType", "isMatrix", "isVector"]) {
    const slow = builder[ask], known = /* @__PURE__ */ new Map();
    builder[ask] = function(type) {
      let answer = known.get(type);
      if (answer === void 0 && !known.has(type)) known.set(type, answer = slow.call(this, type));
      return answer;
    };
  }
  // Three looks for a node in these lists from the front, every time.
  for (const [add, list, also] of [["addNode", "nodes", (b, node) => b.setHashNode(node, node.getHash(b))], ["addSequentialNode", "sequentialNodes"]]) {
    const listed = /* @__PURE__ */ new WeakMap();
    builder[add] = function(node) {
      let all = listed.get(this);
      if (!all) listed.set(this, all = new Set(this[list]));
      if (all.has(node)) return;
      all.add(node);
      this[list].push(node);
      also?.(this, node);
    };
  }
  // Most nodes are known by nothing but a name of their own: it takes a counter to make one, and no list to find them by it.
  const { MathUtils, Node, VarNode } = T62S, node = Node.prototype, { getHash, getShared } = node, hashes = /* @__PURE__ */ new WeakMap();
  let made = 0;
  MathUtils.generateUUID = () => "node" + ++made;
  node.getShared = function(b) {
    return this.getHash === getHash ? this : getShared.call(this, b);
  };
  builder.setHashNode = function(node2, hash) {
    let all = hashes.get(this);
    if (!all) hashes.set(this, all = /* @__PURE__ */ new Map());
    all.set(hash, node2);
  };
  builder.getNodeFromHash = function(hash) {
    return hashes.get(this)?.get(hash);
  };
  // A variable's type is asked for by whatever reads it, down through all it's made of. While code is written it's settled.
  const variable = VarNode.prototype, { getNodeType } = variable, types = /* @__PURE__ */ new WeakMap();
  variable.getNodeType = function(b) {
    if (b.buildStage !== "generate") return getNodeType.call(this, b);
    let known = types.get(b);
    if (!known) types.set(b, known = /* @__PURE__ */ new Map());
    let type = known.get(this);
    if (type === void 0) known.set(this, type = getNodeType.call(this, b));
    return type;
  };
  T62S.Node.prototype.getChildren = function() {
    const found = [];
    for (const k of Object.keys(this)) {
      if (k.charCodeAt(0) === 95) continue;
      const v = this[k];
      if (!v || typeof v !== "object" && typeof v !== "function") continue;
      if (Array.isArray(v)) {
        for (const kid of v) if (kid && kid.isNode === true) found.push(kid);
      } else if (v.isNode === true) found.push(v);
      else if (typeof v === "object") {
        for (const j in v) if (j.charCodeAt(0) !== 95 && v[j] && v[j].isNode === true) found.push(v[j]);
      }
    }
    return found;
  };
})();
/**
 * On a phone the garage and the race are lit in the same way: a sun, a sky and a mist, each with its own values. Given
 * to three as two sets, every shader was written once for each. Here there is one set, and it takes on a scene's values
 * as that scene is drawn.
 */
function oneSky(renderer) {
  const nodes = renderer._nodes, { uniform, renderGroup, fog, densityFogFactor, pmremTexture } = N12S;
  const stands = /* @__PURE__ */ new Map();
  const standIn = (light) => {
    if (!(light instanceof Sun) && !(light instanceof Fill)) return light;
    let one = stands.get(light.constructor);
    if (!one) stands.set(light.constructor, one = new light.constructor());
    one.color.copy(light.color);
    one.intensity = light.intensity;
    one.castShadow = light.castShadow;
    one.matrixWorld.copy(light.matrixWorld);
    if (light.groundColor) one.groundColor.copy(light.groundColor);
    if (light.target) one.target.matrixWorld.copy(light.target.matrixWorld);
    return one;
  };
  const OneLights = class extends T62S.LightsNode {
    setLights(lights) {
      return super.setLights(lights.map(standIn));
    }
    // Each has properties of its own, which only names in the shader: what they light with is what counts.
    getCacheKey() {
      return this.customCacheKey();
    }
  };
  renderer.lighting.createNode = (lights = []) => new OneLights().setLights(lights);
  const shine2 = pmremTexture(null), haze = uniform(new T62S.Color()).setGroup(renderGroup), thick2 = uniform(0).setGroup(renderGroup);
  const mist = fog(haze, densityFogFactor(thick2));
  const { getEnvironmentNode, getFogNode, updateScene } = nodes;
  const lit = (scene) => !scene.environmentNode && !!scene.environment, misty = (scene) => !scene.fogNode && !!scene.fog?.isFogExp2;
  const take = (scene) => {
    if (lit(scene) && shine2.value !== scene.environment) shine2.value = scene.environment;
    if (misty(scene)) {
      haze.value.copy(scene.fog.color);
      thick2.value = scene.fog.density;
    }
  };
  nodes.updateScene = function(scene) {
    take(scene);
    return updateScene.call(this, scene);
  };
  nodes.getEnvironmentNode = function(scene) {
    if (!lit(scene)) return getEnvironmentNode.call(this, scene);
    take(scene);
    return shine2;
  };
  nodes.getFogNode = function(scene) {
    return misty(scene) ? mist : getFogNode.call(this, scene);
  };
}
/**
 * Three looks the sky up twice for every pixel: blurred to nothing for the light that falls on it, and as sharp as the
 * surface is smooth for what it mirrors. On a rough surface, which most of the scenery is, the two are as good as the
 * same: there one does for both.
 */
(() => {
  const { EnvironmentNode } = T62S, setup = EnvironmentNode?.prototype.setup;
  if (!setup) return;
  const known = /* @__PURE__ */ new WeakMap();
  EnvironmentNode.prototype.setup = function(builder) {
    const { material, context } = builder;
    let sky = this.envNode;
    if (sky.isTextureNode) {
      if (!known.has(sky.value)) known.set(sky.value, N12S.pmremTexture(sky.value));
      sky = known.get(sky.value);
    }
    if (!sky.isPMREMNode && sky.type !== "PMREMNode" || context.lightingModel.clearcoatRadiance || material.anisotropy > 0) return setup.call(this, builder);
    const { cache, float, normalView, normalWorld, roughness, materialEnvIntensity: strength, positionViewDirection, cameraViewMatrix, smoothstep, mix, If } = N12S;
    const soft = cache(sky.context({ getUV: () => normalWorld, getTextureLevel: () => float(1) })).toVar();
    let ray;
    const sharp = cache(sky.context({
      getUV: () => ray ??= roughness.mul(roughness).mix(positionViewDirection.negate().reflect(normalView), normalView).normalize().transformDirection(cameraViewMatrix),
      getTextureLevel: () => roughness
    }));
    const mirrored = soft.toVar();
    If(roughness.lessThan(0.8), () => {
      mirrored.assign(mix(sharp, soft, smoothstep(0.6, 0.8, roughness)));
    });
    context.radiance.addAssign(mirrored.mul(strength));
    context.iblIrradiance.addAssign(soft.mul(Math.PI).mul(strength));
  };
})();
/**
 * Without a map of where light doesn't reach, all of it does. Three works that out for every pixel, and always comes to
 * the same.
 */
(() => {
  const model = T62S.PhysicalLightingModel?.prototype, shade = model?.ambientOcclusion;
  if (shade) model.ambientOcclusion = function(builder) {
    if (builder.material.aoMap || builder.material.aoNode) shade.call(this, builder);
  };
})();
/** What the graphics card would have to compile for this object: two objects alike in this need one program. */
function programOf(o) {
  const m = o.material, channels = /* @__PURE__ */ new Set();
  return materialCode(m, channels) + shapeCode(o.geometry, m, channels) + [
    o instanceof Rig ? o.table.length : o.isInstancedMesh && !(o instanceof Crowd) ? o.uuid : "", !!o.instanceColor, o.receiveShadow, o.matrixWorld.determinant() < 0,
    m.transparent, m.blending, m.side, m.depthWrite, m.depthTest, m.colorWrite, m.polygonOffset, m.polygonOffsetFactor, m.polygonOffsetUnits, m.alphaToCoverage, m.premultipliedAlpha
  ].join();
}
function shareBuilds(renderer) {
  const cache = renderer._objects, create = cache?.createRenderObject;
  if (!create) return;
  // An object that joins a build copies the texture slots of the one it was made for, whose textures may be gone
  // by now. The nodes already hold this object's own.
  const slots = renderer._bindings, init = slots._init, gpu = renderer.backend, send = gpu.updateBinding;
  slots._init = function(group5) {
    for (const b of group5.bindings) {
      if (b.textureNode) b.update();
      const car = gpu.isWebGPUBackend && b.isUniformBuffer && b.nodeUniform && carTables.get(b.nodeUniform.value);
      if (car) {
        b.car = car;
        gpu.get(b).buffer = car.buffer ??= gpu.device.createBuffer({ label: "car", size: car.table.byteLength, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
      }
    }
    return init.call(this, group5);
  };
  gpu.updateBinding = function(b) {
    if (b.car) {
      if (b.car.sent === b.car.version) return;
      b.car.sent = b.car.version;
    }
    return send.call(this, b);
  };
  // r180 leaves a material's depth offset out of what tells two pipelines apart.
  const nameOf = gpu.getRenderCacheKey;
  if (gpu.isWebGPUBackend) gpu.getRenderCacheKey = function(o) {
    const m = o.material, name2 = nameOf.call(this, o);
    return m.polygonOffset ? name2 + "," + m.polygonOffsetFactor + "," + m.polygonOffsetUnits : name2;
  };
  for (const make of ["createAttribute", "createIndexAttribute"]) {
    const create2 = gpu[make];
    gpu[make] = function(a) {
      // Three makes 32-bit numbers of an index's 16, unless it's told they are as they should be. Told for good, it reads
      // them as fractions wherever a click looks for what it hit.
      const as = a.normalized;
      if (make === "createIndexAttribute" && gpu.isWebGPUBackend && a.usage === T62S.StaticDrawUsage && a.array instanceof Uint16Array) a.normalized = true;
      create2.call(this, a);
      a.normalized = as;
      if (chipOnly.has(a)) a.array = new a.array.constructor(0);
    };
  }
  let patched = false;
  cache.createRenderObject = function(...args) {
    const draw = create.apply(this, args);
    if (!patched) {
      patched = true;
      const proto = Object.getPrototypeOf(draw);
      proto.getMaterialCacheKey = function() {
        const o = this.object, m = this.material, channels = /* @__PURE__ */ new Set();
        let key2 = materialCode(m, channels) + this.clippingContextCacheKey + shapeCode(this.geometry, m, channels);
        if (o.skeleton) key2 += "bones" + o.skeleton.bones.length;
        if ((o.isInstancedMesh || o.count > 1) && !(o instanceof Crowd)) key2 += o.uuid;
        if (o instanceof Rig) key2 += "rig" + o.table.length;
        if (o.isBatchedMesh) key2 += o._matricesTexture.uuid + o._colorsTexture?.uuid;
        return codeId(key2 + (o.isPoints ? "p" : o.isLine ? "l" : o.isSprite ? "s" : ""));
      };
      // With three's own key for the lights, the environment and the fog, unless the shader reads none of them.
      proto.getCacheKey = function() {
        const own3 = this.material.fragmentNode && !this.scene.fog && !this.scene.fogNode;
        const shadows = this.object.receiveShadow && this.renderer.shadowMap.enabled;
        return this.getMaterialCacheKey() + ":" + (own3 ? "" : this._nodes.getCacheKey(this.scene, this.lightsNode)) + (shadows ? "r" : "") + (this.camera.isArrayCamera ? this.camera.cameras.length : "");
      };
      draw.initialCacheKey = draw.getCacheKey();
    }
    return draw;
  };
}
