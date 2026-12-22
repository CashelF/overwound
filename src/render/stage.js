// Lights, sky, sea and air: everything about a room that is not a solid thing.

import * as THREE from "three";
import { Lens } from "./lens.js";
import { air, makePaint } from "./paint.js";
import { POOLS, seaOf, skyOf } from "../rooms/skies.js";

// ---- the air ---------------------------------------------------------------------------
// A box of specks that goes wherever the camera does and wraps round at its edges.

const DUST_VERTEX = /* glsl */ `
attribute vec4 seed;
uniform vec3 uSize, uDrift;
uniform float uTime, uGrain, uScale;
uniform int uKind;
varying float vFade;
varying vec4 vSeed;
varying vec3 vWorld;
void main() {
  vec3 p = seed.xyz + uDrift * uTime / uSize * (0.6 + 0.8 * seed.w);
  p += vec3(sin(uTime * 0.5 + seed.w * 40.0), sin(uTime * 0.37 + seed.x * 50.0) * 0.6, cos(uTime * 0.43 + seed.y * 30.0)) * (uKind == 1 ? 1.1 : 0.7) / uSize;
  p = (fract(p - cameraPosition / uSize) - 0.5) * uSize;
  vWorld = p + cameraPosition;
  vec4 v = viewMatrix * vec4(vWorld, 1.0);
  gl_Position = projectionMatrix * v;
  vec3 e = abs(p) / uSize * 2.0;
  vFade = smoothstep(1.0, 0.7, max(e.x, max(e.y, e.z))) * smoothstep(0.8, 3.2, -v.z);
  vSeed = seed;
  gl_PointSize = clamp(uGrain * (0.5 + seed.w) * uScale / max(0.1, -v.z), 1.0, 42.0);
}`;
const DUST_FRAGMENT = /* glsl */ `
uniform vec3 uColour, uColour2;
uniform float uTime;
uniform int uKind;
varying float vFade;
varying vec4 vSeed;
varying vec3 vWorld;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float r = dot(q, q), a = smoothstep(1.0, 0.0, r) * vFade;
  vec3 c = vSeed.y < 0.5 ? uColour : uColour2;
  bool solid = uKind == 1 || uKind == 4;
  if (uKind == 0) a *= 0.32 * (0.5 + 0.5 * sin(uTime * (0.8 + vSeed.w) + vSeed.x * 60.0));
  else if (uKind == 1) a = smoothstep(1.0, 0.35, r) * vFade * 0.85;
  else if (uKind == 2) { a = smoothstep(1.0, 0.1, r) * vFade * (0.5 + 0.5 * sin(uTime * 9.0 + vSeed.x * 60.0)); c *= 3.6; }
  else if (uKind == 3) { float k = max(0.0, 1.0 - abs(q.x * q.y) * 26.0 - r); a = k * vFade * (0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * 1.4 + vSeed.x * 60.0), 4.0)); c *= 1.6; }
  else if (uKind == 4) { // petals and leaves, turning over as they fall
    float t = uTime * (0.7 + vSeed.w) + vSeed.x * 60.0, k = cos(t * 1.7), cs = cos(t * 0.6), sn = sin(t * 0.6);
    vec2 e = mat2(cs, -sn, sn, cs) * q; e.y /= max(0.16, abs(k)) * 0.62;
    a = smoothstep(1.0, 0.86, length(e) + 0.25 * e.x * e.x) * vFade; c *= 0.72 + 0.36 * k;
  } else if (uKind == 5) { a = step(max(abs(q.x), abs(q.y)), 0.62) * vFade * step(0.3, fract(uTime * 0.7 + vSeed.x * 9.0)); c *= 1.7; }
  else if (uKind == 7) a = smoothstep(0.07, 0.0, abs(q.x - q.y * 0.06)) * smoothstep(1.0, 0.1, abs(q.y)) * vFade * 0.5;
  else if (uKind == 6) { a = smoothstep(1.0, 0.0, r) * vFade * pow(0.5 + 0.5 * sin(uTime * (0.8 + vSeed.w) + vSeed.x * 60.0), 3.0); c = mix(c, vec3(1.0), smoothstep(0.35, 0.0, r) * 0.6) * 3.2; }
  if (a < 0.004) discard;
  gl_FragColor = vec4(c * a, solid ? a : 0.0);
}`;

// How thick each kind of air is: number, box, drift, grain, kind.
const AIR = {
  motes: [420, [46, 26, 46], [0.25, 0.08, 0.1], 0.07, 0],
  snow: [2600, [60, 40, 60], [0.9, -2.6, 0.5], 0.13, 1],
  embers: [520, [56, 40, 56], [0.7, 3.4, 0.3], 0.085, 2],
  stars: [260, [70, 44, 70], [0.1, 0.05, 0.08], 0.3, 3],
  bubbles: [160, [50, 30, 50], [0.1, 0.4, 0.1], 0.06, 0],
  petals: [420, [56, 36, 56], [0.8, -1.3, 0.4], 0.17, 4],
  blossom: [1500, [60, 38, 60], [1.6, -1.5, 0.6], 0.16, 4],
  blizzard: [4200, [60, 40, 60], [11, -4.5, 4], 0.12, 1],
  rain: [2400, [48, 40, 48], [2.4, -36, 1.2], 0.8, 7],
  pixels: [300, [60, 36, 60], [0.0, 1.1, 0.0], 0.075, 5],
  fireflies: [240, [60, 26, 60], [0.2, 0.05, 0.15], 0.24, 6],
};

// ---- reflections -----------------------------------------------------------------------
// What the glossy things have to be glossy with: [colour, strength, direction, width, height].

const PANELS = {
  window: [
    [0xffe6b8, 15, [0.5, 0.6, 0.62], 8, 10], [0xffb870, 4, [-0.9, 0.3, 0.25], 4, 12],
    [0xfff2e0, 6, [0, 1, -0.1], 12, 4], [0xa8c8ff, 2.4, [-0.4, 0.3, -1], 6, 7], [0xffa050, 3, [0.9, 0.1, -0.4], 3, 5],
  ],
  gilt: [
    [0xffd9b0, 13, [-0.5, 0.7, 0.5], 7, 7], [0xff9ac0, 4, [0.9, 0.3, 0.1], 4, 12], [0xffe6c0, 7, [0.1, 1, 0], 12, 3],
    [0xffb060, 6, [0.2, 0.15, -1], 2, 3], [0xffb060, 6, [0.6, 0.2, -0.8], 2, 3], [0xffb060, 6, [-0.4, 0.2, -0.9], 2, 3],
  ],
  night: [
    [0xffb860, 13, [-0.6, 0.45, -0.6], 9, 9], [0x9ac0ff, 6, [0.6, 0.7, 0.5], 8, 6], [0xcfe0ff, 5, [0, 1, 0], 9, 4],
    [0xffa040, 5, [0.9, 0, -0.3], 3, 4],
  ],
  day: [
    [0xfff4dc, 13, [0.45, 0.8, 0.4], 9, 7], [0xffffff, 6, [-0.8, 0.5, 0.2], 7, 10], [0xe6f2ff, 5, [0, 1, 0], 14, 5],
    [0xfff0dc, 3, [0.2, 0.3, -1], 9, 6],
  ],
  dusk: [
    [0xffa070, 14, [-0.6, 0.35, -0.55], 12, 5], [0xb48cff, 5, [0.7, 0.6, 0.4], 7, 9], [0xffd6a0, 6, [0, 1, 0.1], 10, 3],
    [0xff7a9a, 5, [0.2, 0.1, 1], 6, 3],
  ],
  space: [
    [0xffffff, 20, [0.7, 0.55, 0.35], 6, 6], [0x8a9cff, 5, [-0.9, 0.3, 0], 5, 13], [0xff9a5a, 5, [0, 0.2, -1], 9, 3],
    [0xcfd8ff, 5, [0, 1, 0], 8, 3],
  ],
  studio: [
    [0xffffff, 11, [0.4, 0.8, 0.45], 11, 9], [0xffffff, 8, [-0.9, 0.4, 0], 9, 12], [0xffffff, 7, [0, 1, 0], 16, 8],
    [0xffe4f0, 5, [0.3, 0.3, -1], 11, 8],
  ],
  fire: [
    [0xff7a2a, 13, [0, -1, 0], 22, 22], [0xffc08a, 10, [0.3, 0.7, -0.6], 7, 6], [0xa0c0ff, 4, [-0.7, 0.6, 0.5], 7, 8],
    [0xffa060, 6, [0.9, 0, 0.3], 4, 7],
  ],
  tiles: [
    [0xffffff, 13, [-0.45, 0.75, 0.5], 9, 8], [0xe0f8ff, 7, [0.9, 0.4, 0.1], 7, 12], [0xffffff, 7, [0, 1, 0], 14, 6],
    [0xa0e8f4, 3, [0, -1, 0], 20, 20],
  ],
  neon: [
    [0xff3fb0, 11, [0.6, 0.25, 0.7], 14, 3], [0x2fd8ff, 11, [-0.8, 0.35, -0.2], 3, 14], [0xffffff, 6, [0, 1, 0], 14, 3],
    [0x8a5cff, 7, [0.2, 0.1, -1], 12, 4],
  ],
  deep: [
    [0xc8fbff, 14, [0.1, 1, 0.15], 16, 9], [0x5fd8ff, 5, [-0.8, 0.4, 0.4], 6, 12], [0xffc890, 3, [0.8, 0, -0.5], 6, 5],
    [0x2a8ab8, 3, [0, -1, 0], 20, 20],
  ],
  moon: [
    [0xcfffc0, 12, [0.5, 0.6, -0.5], 7, 7], [0xb070ff, 6, [-0.8, 0.3, 0.3], 6, 11], [0xff8a30, 7, [0.3, 0, 1], 5, 4],
    [0xb8c8ff, 4, [0, 1, 0], 10, 4],
  ],
  jewels: [
    [0xffffff, 16, [0.3, 0.9, 0.3], 6, 6], [0xff3f7a, 9, [-0.9, 0.3, 0.2], 4, 12],
    [0x3f8aff, 9, [0.9, 0.3, -0.1], 4, 12], [0x5affb0, 8, [0.1, 0.3, -1], 12, 3], [0xffc040, 8, [0, 0.2, 1], 10, 3],
  ],
};

// A colour, or three numbers where it has to be brighter than white.
const tone = (to, v) => (Array.isArray(v) ? to.setRGB(...v) : to.set(v));

export class Stage {
  constructor(canvas, { shadow = 2048 } = {}) {
    const r = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: "high-performance",
      stencil: false,
    });
    r.autoClear = false;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.info.autoReset = false;
    this.renderer = r;
    this.lens = new Lens(r);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(58, 1, 0.2, 1600);
    this.paint = makePaint();
    this.toyPaint = makePaint({ toy: true, rim: 0.55 });

    this.sun = new THREE.DirectionalLight(0xffffff, 3);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(shadow, shadow);
    this.sun.shadow.normalBias = 0.04;
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.radius = 2;
    this.fill = new THREE.HemisphereLight(0xffffff, 0x888888, 1);
    this.scene.add(this.sun, this.sun.target, this.fill);

    const { uHazeLow, uHazeMid, uHazeHigh, uSunDir, uSunGlow, uHaze, uNoise, uTime, uBeat, uWeb } = air;
    const colours = (n) => ({ value: Array.from({ length: n }, () => new THREE.Color()) });
    this.lamp = colours(3);
    this.ink = colours(6);
    this.pool = colours(2);
    this.lit = { value: new THREE.Color() };
    this.shared = {
      uHazeLow,
      uHazeMid,
      uHazeHigh,
      uSunDir,
      uSunGlow,
      uHaze,
      uNoise,
      uTime,
      uBeat,
      uWeb,
      uLamp: this.lamp,
      uInk: this.ink,
      uPool: this.pool,
      uLit: this.lit,
    };
    this.skies = {};
    this.seas = {};
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), this.skyFor("bench"));
    this.sky.frustumCulled = false;
    this.sky.renderOrder = 10; // last of the solid things: only what is left uncovered
    this.sea = new THREE.Mesh(new THREE.CircleGeometry(1400, 64).rotateX(-Math.PI / 2), this.seaFor("water"));
    this.sea.visible = false;
    this.sea.frustumCulled = false;
    this.scene.add(this.sky, this.sea);

    this.dusts = {};
    this.envs = new Map();
    this.pmrem = new THREE.PMREMGenerator(r);
    this.scale = { value: 600 };
  }

  // The programs for what is far away, each made once.
  skyFor(kind) {
    return (this.skies[kind] ||= new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: this.shared,
      vertexShader:
        "varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }",
      fragmentShader: skyOf(kind),
    }));
  }

  seaFor(kind) {
    return (this.seas[kind] ||= new THREE.ShaderMaterial({
      uniforms: this.shared,
      vertexShader:
        "varying vec3 vWorld; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: seaOf(kind),
    }));
  }

  // Gets the graphics card to work on whatever a room needs that it has not had before, while
  // everybody is still looking at the last one.
  prepare(look, sea) {
    const far = new THREE.Group(), { renderer: r } = this;
    far.add(new THREE.Mesh(this.sky.geometry, this.skyFor(look.sky || look.id)));
    if (sea) far.add(new THREE.Mesh(this.sea.geometry, this.seaFor(sea)));
    r.setRenderTarget(this.lens.main);
    r.compile(far, this.camera, this.scene);
    r.setRenderTarget(null);
  }

  dust(name, colours) {
    for (const d of Object.values(this.dusts)) d.visible = false;
    const [count, size, drift, grain, kind] = AIR[name];
    let d = this.dusts[name];
    if (!d) {
      const g = new THREE.BufferGeometry();
      const seed = new Float32Array(count * 4);
      for (let i = 0; i < seed.length; i += 1) seed[i] = Math.random();
      g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
      g.setAttribute("seed", new THREE.BufferAttribute(seed, 4));
      d = this.dusts[name] = new THREE.Points(
        g, new THREE.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          blending: THREE.CustomBlending,
          blendSrc: THREE.OneFactor,
          blendDst: THREE.OneMinusSrcAlphaFactor,
          uniforms: {
            uTime: air.uTime,
            uSize: { value: new THREE.Vector3(...size) },
            uDrift: { value: new THREE.Vector3(...drift) },
            uGrain: { value: grain },
            uScale: this.scale,
            uKind: { value: kind },
            uColour: { value: new THREE.Color() },
            uColour2: { value: new THREE.Color() },
          },
          vertexShader: DUST_VERTEX,
          fragmentShader: DUST_FRAGMENT,
        }),
      );
      d.frustumCulled = false;
      d.renderOrder = 20;
      this.scene.add(d);
    }
    const [one, two = one] = [colours].flat();
    d.material.uniforms.uColour.value.set(one);
    d.material.uniforms.uColour2.value.set(two);
    d.visible = true;
  }

  reflections(look) {
    const { envs } = this;
    if (envs.has(look)) return envs.get(look).texture;
    // They are big, so only the last few are kept, and the shop's, which comes first.
    if (envs.size > 3) {
      const old = [...envs.keys()].slice(1).find((k) => k !== this.look);
      envs.get(old).dispose();
      envs.delete(old);
    }
    const s = new THREE.Scene();
    const [low, mid, high] = look.haze.slice(0, 3).map((h) => new THREE.Color(h));
    const g = new THREE.SphereGeometry(20, 24, 16);
    const c = new Float32Array(g.attributes.position.count * 3), t = new THREE.Color();
    for (let i = 0; i < g.attributes.position.count; i += 1) {
      const y = g.attributes.position.getY(i) / 20;
      if (y < 0) t.copy(mid).lerp(low, Math.min(1, -y * 1.6));
      else t.copy(mid).lerp(high, Math.min(1, y * 1.4));
      t.toArray(c, i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    for (const [hex, k, dir, w, h] of PANELS[look.env]) {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), side: THREE.DoubleSide }),
      );
      m.position.set(...dir).normalize().multiplyScalar(14);
      m.lookAt(0, 0, 0);
      s.add(m);
    }
    envs.set(look, this.pmrem.fromScene(s, 0.02, 0.1, 60));
    s.traverse((o) => {
      if (o.isMesh) {
        o.geometry.dispose();
        o.material.dispose();
      }
    });
    return envs.get(look).texture;
  }

  // Changes the light and the air to those of a room.
  room(look) {
    this.look = look;
    const [low, mid, high, glow, near, reach, mist, deep] = look.haze;
    air.uHazeLow.value.set(low);
    air.uHazeMid.value.set(mid);
    air.uHazeHigh.value.set(high);
    air.uSunGlow.value.set(glow).multiplyScalar(0.55);
    this.mist = [near, reach, mist, deep];
    const [hex, k, x, y, z] = look.sun;
    this.sun.color.set(hex);
    this.sun.intensity = k;
    air.uSunDir.value.set(x, y, z).normalize();
    this.fill.color.set(look.fill[0]);
    this.fill.groundColor.set(look.fill[1]);
    this.fill.intensity = look.fill[2];
    this.scene.environment = this.reflections(look);
    this.scene.environmentIntensity = 0.62;
    this.sky.material = this.skyFor(look.sky || look.id);
    this.lamp.value.forEach((c, i) => tone(c, look.lamps[i] ?? 0));
    air.uWeb.value = look.web || 0;
    // How much light falls on a floor that is painted rather than built.
    this.lit.value.copy(this.sun.color).multiplyScalar((k * air.uSunDir.value.y) / Math.PI).add(
      P0.copy(this.fill.color).multiplyScalar(look.fill[2] / Math.PI + 0.12),
    ).add(P0.copy(air.uHazeHigh.value).multiplyScalar(0.2));
    this.dust(look.dust, look.dustHex);
    const g = this.lens.print.uniforms, e = look.grade;
    g.uGrade.value.set(e[0], e[1], e[2], e[3]);
    g.uShadow.value.set(e[4], e[5], e[6]);
    g.uLight.value.set(e[7], e[8], e[9]);
    look.a.forEach((c, i) => this.ink.value[i].set(c));
  }

  // The mist lies a set way below the course, and the sea at the bottom of it.
  level(base, sea) {
    const [near, reach, mist, deep] = this.mist;
    air.uHaze.value.set(near, reach, base + 30 + mist - 12, deep);
    this.sea.visible = Boolean(sea);
    if (sea) {
      this.sea.material = this.seaFor(sea);
      this.pool.value.forEach((c, i) => tone(c, (this.look.pool || POOLS[sea])[i]));
    }
    this.sea.position.y = base - 0.4;
  }

  // The one light that casts shadows keeps to where the player is.
  follow(x, y, z, wide = 34) {
    const { sun } = this;
    const c = sun.shadow.camera;
    if (c.right !== wide) {
      c.left = c.bottom = -wide;
      c.right = c.top = wide;
      c.near = 1;
      c.far = 190;
      c.updateProjectionMatrix();
    }
    const d = air.uSunDir.value;
    // Moves by whole texels, so that the edges of shadows do not crawl.
    const step = (wide * 2) / sun.shadow.mapSize.x;
    U.set(0, 1, 0).cross(d).normalize();
    W.copy(d).cross(U);
    P.set(x, y, z);
    const a = P.dot(U), b = P.dot(W), e = P.dot(d);
    P.set(0, 0, 0).addScaledVector(U, Math.round(a / step) * step).addScaledVector(W, Math.round(b / step) * step)
      .addScaledVector(d, e);
    sun.target.position.copy(P);
    sun.position.copy(P).addScaledVector(d, 90);
    sun.target.updateMatrixWorld();
  }

  size(w, h, ratio) {
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(Math.round(w * ratio), Math.round(h * ratio), false);
    this.lens.size(Math.round(w * ratio), Math.round(h * ratio));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.scale.value = (h * ratio) / 2 / Math.tan((this.camera.fov * Math.PI) / 360);
  }

  draw(t) {
    this.renderer.info.reset();
    this.lens.render(this.scene, this.camera, t);
  }
}

const U = new THREE.Vector3(), W = new THREE.Vector3(), P = new THREE.Vector3(), P0 = new THREE.Color();
