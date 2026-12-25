// src/vr/scenery.ts
// What of the race a headset draws: the road near the car, simpler cars far off, and a roof over the driver's head.
// Course meshes share a material for kilometres of roadway. Keep small runs of
// their original indices near the seat, in every direction, for both eyes.
// Only refresh a changed list after moving several metres, never on head turns.
class RoadSectors {
  constructor(road) {
    const point = V(), box = new T91.Box3(), seen = new Set();
    for (const o of road.roadMeshes) {
      const g = o.geometry;
      if (!o.isMesh || o.isInstancedMesh || seen.has(g) || o.material.userData.live || o.userData.live ||
          !g.index || g.index.count < 6000 || g.groups.length || g.drawRange.count !== Infinity ||
          g.attributes.position.usage !== T91.StaticDrawUsage || !(g.boundingSphere?.radius > 190)) continue;
      seen.add(g);
      const src = g.index.array.slice(), parts = [];
      for (let start = 0; start < src.length; start += 576) {
        const indices = src.subarray(start, start + 576);
        box.makeEmpty();
        for (let j = 0; j < indices.length; j++) box.expandByPoint(point.fromBufferAttribute(g.attributes.position, indices[j]));
        const b = box.applyMatrix4(o.matrixWorld).getBoundingSphere(new T91.Sphere());
        parts.push({indices, center:b.center, range:sq(268 + b.radius), near:sq(160 + b.radius), visible:true});
      }
      this.meshes.push({g, parts});
    }
  }
  meshes = [];
  last = V(Infinity, Infinity, Infinity);
  select(p, low = false) {
    if (p && this.last.distanceToSquared(p) < 11 ** 2) return;
    if (p) this.last.copy(p);
    else this.last.setScalar(Infinity);
    for (const {g, parts} of this.meshes) {
      let changed = false;
      for (const part of parts) {
        const visible = !p || part.center.distanceToSquared(p) < (low ? part.near : part.range);
        if (visible !== part.visible) changed = true;
        part.visible = visible;
      }
      if (!changed) continue;
      let i = 0;
      for (const part of parts) if (part.visible) {
        g.index.array.set(part.indices, i);
        i += part.indices.length;
      }
      // Only what's drawn has to get to the graphics card.
      g.index.clearUpdateRanges();
      g.index.addUpdateRange(0, i);
      g.index.needsUpdate = true;
      g.setDrawRange(0, p ? i : Infinity);
    }
  }
}


// Use the game's existing reflection meshes for small traffic and a single rear
// view. Their "dye" attributes contain the real paint, windows and live lamps.
class CockpitDetail {
  constructor(view) {
    this.v = view;
    this.light = __tsl.uniform(1);
    const dye = __tsl.attribute("dye", "vec4");
    const shader = this.shader = new T91.MeshBasicNodeMaterial({side:T91.DoubleSide});
    const worldNormal = __tsl.normalFlat.transformDirection(__tsl.cameraViewMatrix);
    const shade = worldNormal.y.mul(.4).add(worldNormal.x.mul(.18)).add(.84);
    const lamp = __tsl.max(__tsl.step(.99, dye.w), __tsl.step(1.99, dye.w.negate()));
    const rgb = dye.xyz.mul(__tsl.mix(this.light.mul(shade), 1, lamp));
    shader.fragmentNode = __tsl.vec4(rgb, 1);
  }
  hidden = [];
  proxies = [];
  landscape() {
    const v = this.v, road = v.road;
    if (this.road !== road) {
      this.road = road;
      if (road.land && !road.horizon) {
        road.horizon = new Horizon(road.root, road.land, road.track, this.shader, road.coast.ferry);
      }
      this.details = [];
      this.crowd = [];
      road.root.updateMatrixWorld(true);
      road.root.traverse(o => {
        if (o.isMesh && ["Trackside", "Work boots"].includes(o.material.name)) this.crowd.push(o);
        if (!o.isMesh || road.terrain?.has(o) || o.material.userData.live || o.userData.live || !o.frustumCulled) return;
        const shape = o.isInstancedMesh ? o : o.geometry;
        if (!shape.boundingSphere) shape.computeBoundingSphere();
        const b = shape.boundingSphere.clone().applyMatrix4(o.matrixWorld);
        if (b.radius < 700) {
          const range = b.radius + (b.radius < 6 ? 100 : b.radius < 28 ? 165 : 212);
          this.details.push({o, center:b.center, range:b.radius >= 190 ? Infinity : range * range, near:sq(b.radius + 103)});
        }
      });
      this.sectors = new RoadSectors(road);
    }
    const {light, hemi} = v.light;
    this.light.value = Math.min(1.04, .16 + .32 * hemi.intensity + .14 * light.intensity);
  }
  hide(o) {
    if (!o?.visible) return;
    o.visible = false;
    this.hidden.push(o);
  }
  distant(home, p) {
    return sq(home.root.position.x - p.x) + sq(home.root.position.z - p.z) > sq(this.lightMode ? 10 : 16);
  }
  cars(rear) {
    const v = this.v, home = v.cars[0];
    for (const [i, car] of v.cars.entries()) {
      if (!car.root.visible || car.e.ghost || !i && rear) continue;
      const d = car.root.position.distanceToSquared(home.root.position);
      if (i && (rear || this.distant(home, car.root.position))) {
        this.hide(car.root);
        if (d > (rear ? 160 : 330) ** 2) continue;
        const proxy = car.reflection ??= new PassingCar(car, this.shader, true);
        proxy.pose(car);
        v.scene.add(proxy.shell);
        this.proxies.push(proxy.shell);
        continue;
      }
      // The enclosed chassis hides the suspension. Leave the steering wheel,
      // hands, gauges, wipers, mirror glass and nearby opponents at full detail.
      for (const wh of car.wheels) {
        this.hide(wh.mount.root);
        if (!i) this.hide(wh.hub);
      }
    }
  }
  clear() {
    for (const o of this.hidden) o.visible = true;
    for (const o of this.proxies) o.removeFromParent();
    this.proxies.length = this.hidden.length = 0;
  }
  draw(camera, mirrorCar, render) {
    // Scene.updateMatrixWorld walks even invisible cars and the full course
    // in the rear pass. The race scene itself is always at the world origin.
    const {scene, r, rig} = this.v;
    const auto = scene.matrixWorldAutoUpdate;
    try {
      scene.matrixWorldAutoUpdate = false;
      for (const o of scene.children) {
        if (o.visible && o !== mirrorCar?.root) o.updateMatrixWorld();
      }
      if (mirrorCar) rig.drawMirror(mirrorCar, r, scene, null, true);
      else if (render) render(camera);
      else r.render(scene, camera);
    } finally {
      scene.matrixWorldAutoUpdate = auto;
    }
  }
  rear(car) {
    const v = this.v, road = v.road, horizon = road.horizon?.root;
    const sky = v.light.sky, scale = sky.scale.x, camera = v.rig.rear, far = camera.far;
    try {
      if (horizon) {
        this.hide(road.root);
        v.scene.add(horizon);
        sky.scale.setScalar(.094);
        camera.far = 220;
        camera.updateProjectionMatrix();
      }
      this.cars(true);
      this.draw(null, car);
    } finally {
      this.clear();
      sky.scale.setScalar(scale);
      camera.far = far;
      camera.updateProjectionMatrix();
      horizon?.removeFromParent();
    }
  }
  main(camera, point, render) {
    const v = this.v, audience = v.road.quay?.audience.choices;
    const fog = v.light.fog, density = fog.density;
    try {
      if (this.lightMode) {
        fog.density = Math.max(density, .006);
        this.hide(audience);
        for (const o of this.crowd) this.hide(o);
      } else if (audience) {
        audience.autoUpdate = false;
        this.hide(audience.levels[0].object);
        audience.levels[1].object.visible = true;
      }
      for (const item of this.details) {
        if (item.center.distanceToSquared(point) > (this.lightMode ? item.near : item.range)) this.hide(item.o);
      }
      this.sectors.select(point, this.lightMode);
      this.cars(false);
      this.draw(camera, null, render);
    } finally {
      this.clear();
      fog.density = density;
      if (audience) audience.autoUpdate = true;
    }
  }
}


// The outside paint faces away from the seat. Build a separate upholstered
// surface on the real roof profile, including pillars and folded sun visors.
function cabinLining(car) {
  const d = cars_default[car.e.model], root = group(car.cabin.root);
  const [front, a, b, back] = d.glass, [eye] = d.cockpit, w = d.width * .5;
  const cloth = mat(car.e.model === "miro" ? 0x4b3930 : 0x30353b);
  const hem = mat(0x15191e), seam = mat(0x656769);
  const roof = (x, u, gap = .012) => car.roof(x, u, -gap);
  const curve = (f, radius, m = hem) => line(root, m, Array.from({length:17}, (_, i) => f(i / 16)), radius, 6);
  grid(root, cloth, 15, 16, (f,u) => roof(lerp(b - .05, a + .03, f), u * 2 - 1));
  for (const x of [a + .03, b - .05]) curve(u => roof(x, u * 2 - 1), .016);
  for (const s of [-1, 1]) {
    const edge = (x, inset = .98) => roof(x, s * inset, .018);
    curve(f => edge(lerp(back, front, f)), .029);
    curve(f => edge(lerp(b, a, f), .91), .003, seam);
    const band = (f,u,h) => roof(a - .118 + f * .128, s * (.194 + .608 * u), h);
    grid(root, hem, 5, 8, (f,u) => band(f, u, .022));
    grid(root, cloth, 5, 8, (f,u) => band(.05 + f * .9, .025 + u * .95, .025));
    for (const u of [.1,.9]) rod(root, seam, band(.85, u, .023), band(.85, u + .068, .023), .005);
    const low = x => [x, smoothLookup(d.body, x, 3) - .054, s * w * .808];
    const pillar = Math.min(eye - .145, lerp(a,b,.67));
    rod(root, hem, edge(pillar), low(pillar), .038, .047);
    rod(root, cloth, edge(pillar, .96), low(pillar), .035, .039);
    grid(root, hem, 9, 1, (f,u) => {
      const x = lerp(back, b, f), p = low(x), q = edge(x);
      return p.map((v,i) => lerp(v, q[i], u));
    });
    grid(root, hem, 14, 1, (f,u) => {
      const p = low(lerp(back, front, f));
      p[1] -= u * .55;
      return p;
    });
    curve(f => low(lerp(back, front, f)), .026);
  }
  const x = lerp(a,b,.41), y = roof(x,0)[1];
  box(root, hem, .119, .025, .19, x, y - .004, 0, .01);
  box(root, seam, .072, .013, .112, x, y - .016, 0, .006);
  const shelf = Math.max(back, eye - .65);
  box(root, hem, shelf - back + .02, .072, w * 1.64, (shelf + back) / 2, smoothLookup(d.body, back, 2) - .083);
  box(root, cloth, .075, .47, w * 1.64, shelf, smoothLookup(d.body, back, 2) - .32);
  const fabricMaterial = mat(0xffffff, .89, .02, {vertexColors:true, side:T91.DoubleSide});
  batch(root, true, () => fabricMaterial);
  return root;
}

