// Everything that flies off: puffs, sparks, confetti, notes, rings. A particle is written
// down once, when it starts, and the graphics card works out the rest from the clock.

import * as THREE from "three";
import { HAZE, PIC, air } from "./paint.js";
import { CELLS, ROWS } from "./mold.js";

export const PUFF = 0, SPARK = 1, PAPER = 2, STAR = 3, RING = 4, PRINT = 5, FLAME = 6;
const MOST = 1400;

const VERTEX = /* glsl */ `
attribute vec4 a0, a1, a2, a3;
uniform float uTime;
varying vec2 vUv;
varying vec4 vColour;
varying vec3 vWorld;
varying float vAge, vSeed;
flat varying int vKind;
void main() {
  float age = uTime - a0.w, u = age / a1.w;
  vKind = int(a3.x + 0.5); vAge = u; vSeed = a3.y;
  if (u < 0.0 || u > 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float drag = a3.w, reach = drag > 0.0 ? (1.0 - exp(-drag * age)) / drag : age;
  vec3 p = a0.xyz + a1.xyz * reach; p.y -= 0.5 * a3.z * age * age;
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vec2 q = position.xy;
  float size = a2.w;
  vec3 w;
  if (vKind == 1) { // a streak, along the way it is going
    vec3 v = a1.xyz * exp(-drag * age); v.y -= a3.z * age;
    float s = length(v); vec3 d = v / max(s, 0.01), side = normalize(cross(d, normalize(p - cameraPosition)));
    w = p + side * q.x * size * (1.0 - u * 0.6) - d * (q.y - 1.0) * (size + s * 0.028);
  } else if (vKind == 2) { // paper, turning over as it falls
    p.x += sin(age * (2.0 + a3.y * 3.0) + a3.y * 40.0) * 0.4; p.z += cos(age * (2.4 + a3.y * 2.0) + a3.y * 30.0) * 0.4;
    float t = age * (5.0 + a3.y * 8.0) + a3.y * 50.0, f = a3.y * 6.28 + age * 2.0;
    vec3 e1 = vec3(cos(f), 0.0, sin(f)), e2 = vec3(-sin(f) * cos(t), sin(t), cos(f) * cos(t));
    w = p + (e1 * q.x + e2 * q.y * 0.62) * size;
    vSeed = 0.62 + 0.38 * abs(sin(t));
  } else if (vKind == 4) { // a ring, lying on the ground
    float r = size * (0.25 + 0.75 * (1.0 - (1.0 - u) * (1.0 - u)));
    w = p + vec3(q.x, 0.0, q.y) * r;
  } else {
    float grow = vKind == 0 ? 0.45 + 0.75 * sqrt(u) : vKind == 5 ? min(1.0, u * 6.0) * (1.0 - max(0.0, u - 0.8) * 5.0) : vKind == 6 ? 1.0 - u * 0.75 : 1.0 - u * u;
    float r = (vKind == 5 ? sin(age * 5.0 + a3.y * 9.0) * 0.3 : a3.y * 6.28 + age * (a3.y - 0.5) * 5.0);
    vec2 e = mat2(cos(r), sin(r), -sin(r), cos(r)) * q * size * grow;
    w = p + right * e.x + up * e.y;
  }
  vUv = q; vColour = a2; vWorld = w;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`;

const FRAGMENT = /* glsl */ `
varying vec2 vUv;
varying vec4 vColour;
varying vec3 vWorld;
varying float vAge, vSeed;
flat varying int vKind;
uniform sampler2D uNoise, uPics;
${HAZE}
void main() {
  float r = length(vUv), a = 0.0, shine = 0.0;
  vec3 c = vColour.rgb;
  if (vKind == 0) { // cotton wool
    float n = texture2D(uNoise, vUv * 0.16 + vSeed * 7.0).g;
    a = smoothstep(1.0, 0.55, r + (n - 0.5) * 0.7 + vAge * vAge * 0.9) * 0.82;
    c *= 0.72 + 0.4 * smoothstep(-0.8, 0.9, vUv.y + (n - 0.5));
  } else if (vKind == 1) { a = (1.0 - abs(vUv.x)) * smoothstep(1.0, 0.7, abs(vUv.y)) * (1.0 - vAge); shine = 1.0; }
  else if (vKind == 2) { a = smoothstep(1.0, 0.9, vAge); c *= vSeed * 1.25; }
  else if (vKind == 3) {
    float k = 6.2831853 / 5.0, q = abs(mod(atan(vUv.x, vUv.y) + k * 0.5, k) - k * 0.5);
    a = smoothstep(0.03, -0.03, r * (cos(q) + sin(q) * 1.1) - 0.62); shine = 0.35;
  } else if (vKind == 4) { a = smoothstep(1.0, 0.94, r) * smoothstep(0.72 + vAge * 0.2, 0.82 + vAge * 0.17, r) * (1.0 - vAge); shine = 0.4; }
  else if (vKind == 5) { float n = floor(vSeed * 80.0); vec2 cell = vec2(mod(n, 8.0), 9.0 - floor(n / 8.0)); a = texture2D(uPics, (cell + vUv * 0.49 + 0.5) / vec2(8.0, 10.0)).r; }
  else { a = smoothstep(1.0, 0.0, r) * (1.0 - vAge); shine = 1.0; }
  if (a < 0.01) discard;
  gl_FragColor = vec4(min(haze(c, vWorld), vec3(12.0)) * a, a * (1.0 - shine));
}`;

const C = new THREE.Color();
const seen = new Map();
const rgb = (hex) => {
  if (!seen.has(hex)) {
    C.set(hex);
    seen.set(hex, [C.r, C.g, C.b]);
  }
  return seen.get(hex);
};

const any = (a, b) => a + Math.random() * (b - a);

export class Fx {
  constructor(scene) {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute(
      "position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3),
    );
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = [0, 1, 2, 3].map((i) => {
      const b = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4).fill(i === 1 ? 0.001 : 0), 4);
      b.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(`a${i}`, b);
      return b;
    });
    for (let i = 0; i < MOST; i += 1) this.a[0].array[i * 4 + 3] = -99;
    this.time = { value: 0 };
    const { uNoise, uPics, uHazeLow, uHazeMid, uHazeHigh, uSunDir, uSunGlow, uHaze } = air;
    this.mesh = new THREE.Mesh(
      g, new THREE.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        uniforms: { uTime: this.time, uNoise, uPics, uHazeLow, uHazeMid, uHazeHigh, uSunDir, uSunGlow, uHaze },
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 30;
    scene.add(this.mesh);
    this.next = 0;
    this.last = 0;
  }

  // One particle. `g` pulls it down, `drag` slows it, `k` brightens it.
  one(
    kind,
    x,
    y,
    z,
    vx,
    vy,
    vz,
    hex,
    { size = 0.2, life = 0.6, g = 0, drag = 0, k = 1, seed = Math.random(), wait = 0 } = {},
  ) {
    const i = this.next * 4, [a0, a1, a2, a3] = this.a.map((b) => b.array), c = rgb(hex);
    a0[i] = x;
    a0[i + 1] = y;
    a0[i + 2] = z;
    a0[i + 3] = this.time.value + wait;
    a1[i] = vx;
    a1[i + 1] = vy;
    a1[i + 2] = vz;
    a1[i + 3] = life;
    a2[i] = c[0] * k;
    a2[i + 1] = c[1] * k;
    a2[i + 2] = c[2] * k;
    a2[i + 3] = size;
    a3[i] = kind;
    a3[i + 1] = seed;
    a3[i + 2] = g;
    a3[i + 3] = drag;
    this.next = (this.next + 1) % MOST;
    this.dirty = true;
  }

  // Only what changed is sent, unless the list has wrapped round.
  update(t) {
    this.time.value = t;
    if (!this.dirty) return;
    this.dirty = false;
    for (const b of this.a) {
      b.clearUpdateRanges();
      if (this.next > this.last) b.addUpdateRange(this.last * 4, (this.next - this.last) * 4);
      b.needsUpdate = true;
    }
    this.last = this.next;
  }

  // ---- what they are used for ------------------------------------------------------------

  dust(x, y, z, n, hex, hard = 1) {
    for (let i = 0; i < n; i += 1) {
      const a = any(0, 6.28), s = any(1.2, 2.6) * hard;
      this.one(
        PUFF, x + Math.sin(a) * 0.25, y + 0.1, z + Math.cos(a) * 0.25, Math.sin(a) * s, any(0.3, 1.1), Math.cos(a) * s,
        hex, { size: any(0.16, 0.34) * (0.7 + hard * 0.3), life: any(0.35, 0.6), drag: 5 },
      );
    }
  }

  ring(x, y, z, hex, size = 1.6, life = 0.4, k = 1.4) {
    this.one(RING, x, y + 0.05, z, 0, 0, 0, hex, { size, life, k });
  }

  sparks(x, y, z, n, hex, speed = 6, up = 3, dx = 0, dz = 0) {
    for (let i = 0; i < n; i += 1) {
      const a = any(0, 6.28), s = any(0.3, 1) * speed;
      this.one(SPARK, x, y, z, Math.sin(a) * s + dx, any(0.2, 1) * up, Math.cos(a) * s + dz, hex, {
        size: any(0.025, 0.05),
        life: any(0.25, 0.55),
        g: 14,
        drag: 1.5,
        k: 5,
      });
    }
  }

  stars(x, y, z, n, hex, speed = 4) {
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * 6.28 + any(-0.2, 0.2), s = any(0.6, 1) * speed;
      this.one(STAR, x, y, z, Math.sin(a) * s, any(1, 4), Math.cos(a) * s, hex, {
        size: any(0.12, 0.22),
        life: any(0.45, 0.8),
        g: 9,
        drag: 2,
        k: 1.6,
      });
    }
  }

  paper(x, y, z, n, hexes, { wide = 2, up = 8, life = 3.2 } = {}) {
    for (let i = 0; i < n; i += 1) {
      const a = any(0, 6.28), s = Math.sqrt(Math.random()) * wide;
      this.one(
        PAPER, x, y, z, Math.sin(a) * s * 2.6, up * any(0.5, 1.1), Math.cos(a) * s * 2.6, hexes[i % hexes.length],
        { size: any(0.07, 0.15), life: any(0.7, 1) * life, g: 3.4, drag: 1.7 },
      );
    }
  }

  print(x, y, z, cell, hex, { size = 0.32, life = 0.9, up = 1.8, side = 0.5 } = {}) {
    this.one(PRINT, x, y, z, any(-side, side), up, any(-side, side), hex, {
      size,
      life,
      drag: 1.4,
      seed: (cell + 0.5) / (CELLS * ROWS),
      k: 1.2,
    });
  }

  note(x, y, z, hex) {
    this.print(x, y, z, PIC.note, hex, { size: 0.3, life: 1.1, up: 2.4, side: 0.9 });
  }

  flame(x, y, z, vx, vy, vz) {
    this.one(FLAME, x, y, z, vx + any(-0.5, 0.5), vy, vz + any(-0.5, 0.5), Math.random() < 0.5 ? 0xffc04a : 0xff7a2a, {
      size: any(0.09, 0.17),
      life: any(0.14, 0.3),
      drag: 2,
      k: 3.5,
    });
  }
}
