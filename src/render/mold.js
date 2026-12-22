// The modelling kit. Everything in the workshop is cast here from a few simple forms: there
// are no model files. A Mold collects bevelled boxes, turned shapes, gears and so on into one
// mesh, each part with its own paint, so that a whole stretch of course is a single draw.

import * as THREE from "three";

// ---- paint ---------------------------------------------------------------------------

// What a surface is made of; the numbers are read by the shader in paint.js.
export const PLAIN = 0;
export const WOOD = 1;
export const BRUSHED = 2;
export const TIN = 3;
export const FELT = 4;
export const STRIPES = 5;
export const CHECKS = 6;
export const PAGES = 7;
export const HAZARD = 8;
export const STONE = 9;
export const ROPE = 10;
export const MARBLE = 11;
export const CHEVRON = 12;
export const FROST = 13;
export const SEAM = 14;
export const BULB = 15;
export const DOTS = 16;
export const GLASS = 17;
export const BANDS = 18;

const bytes = (hex) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
export const mix = (a, b, t) => {
  const p = bytes(a), q = bytes(b);
  return (Math.round(p[0] + (q[0] - p[0]) * t) << 16) | (Math.round(p[1] + (q[1] - p[1]) * t) << 8) |
    Math.round(p[2] + (q[2] - p[2]) * t);
};

export const darker = (c, t = 0.25) => mix(c, 0x120c10, t);
export const lighter = (c, t = 0.25) => mix(c, 0xffffff, t);
// How light a colour is to look at, from 0 to 1.
export const light = (c) => (((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11) / 255;

function paint(c, { c2 = c, metal = 0, rough = 0.5, pat = PLAIN, glow = 0, scale = 1 } = {}) {
  return {
    c,
    a: bytes(c),
    b: bytes(c2),
    s: [
      Math.round(metal * 255), Math.round(rough * 255), pat * 8, Math.max(1, Math.round(Math.min(1, scale / 8) * 255)),
    ],
    glow: Math.round(Math.min(1, glow / 8) * 255),
  };
}

export const paintOf = paint;
export const plain = (c, rough = 0.55) => paint(c, { rough });
export const inked = (c, ink, rough = 0.35, metal = 0) => paint(c, { c2: ink, rough, metal }); // to print pictures on
export const tin = (c, c2 = darker(c, 0.2)) => paint(c, { c2, metal: 0.25, rough: 0.3, pat: TIN });
export const lacquer = (c) => paint(c, { rough: 0.18, metal: 0.05, pat: TIN, c2: darker(c, 0.12) });
export const wood = (c, c2 = darker(c, 0.42), scale = 1) => paint(c, { c2, rough: 0.68, pat: WOOD, scale });
export const varnish = (c, c2 = darker(c, 0.42), scale = 1) => paint(c, { c2, rough: 0.27, pat: WOOD, scale });
export const metal = (c, rough = 0.32) => paint(c, { c2: darker(c, 0.35), metal: 1, rough, pat: BRUSHED });
export const brass = metal(0xe2a94a, 0.27);
export const gold = metal(0xffc65c, 0.2);
export const steel = metal(0xb9c0c8, 0.3);
export const iron = metal(0x4b4a50, 0.5);
export const felt = (c) => paint(c, { c2: lighter(c, 0.3), rough: 0.98, pat: FELT });
export const stripesOf = (c, c2, scale = 1, rough = 0.35) => paint(c, { c2, rough, pat: STRIPES, scale: scale * 2 }); // up a turned piece
export const stripesZ = (c, c2, scale = 1, rough = 0.3) => paint(c, { c2, rough, pat: BANDS, scale: scale * 2 }); // round a bar
export const plates = (c, c2 = darker(c, 0.4), scale = 2, metal = 0.7, rough = 0.42) =>
  paint(c, { c2, metal, rough, pat: SEAM, scale });
export const checks = (c, c2, scale = 1, rough = 0.35) => paint(c, { c2, rough, pat: CHECKS, scale });
export const dots = (c, c2, scale = 1, rough = 0.35) => paint(c, { c2, rough, pat: DOTS, scale });
export const pages = paint(0xf3e8cf, { c2: 0xcdbb95, rough: 0.8, pat: PAGES });
export const hazard = (c = 0xd9342b, c2 = 0xfff3dc, scale = 1) =>
  paint(c, { c2, rough: 0.3, metal: 0.1, pat: HAZARD, scale });
export const stone = (c, c2 = darker(c, 0.3)) => paint(c, { c2, rough: 0.85, pat: STONE });
export const rope = (c = 0xd8bd84) => paint(c, { c2: darker(c, 0.45), rough: 0.9, pat: ROPE });
export const marble = (c, c2) => paint(c, { c2, rough: 0.1, pat: MARBLE });
export const chevron = (c, c2, scale = 1) => paint(c, { c2, rough: 0.6, pat: CHEVRON, scale });
export const frost = (c, c2 = lighter(c, 0.5)) => paint(c, { c2, rough: 0.35, pat: FROST });
export const glow = (c, k = 2) => paint(c, { rough: 0.4, glow: k });
export const bulb = (c, k = 4) => paint(c, { rough: 0.3, glow: k, pat: BULB });
export const rubber = (c) => paint(c, { rough: 0.42 });
export const porcelain = (c = 0xf6f1e7) => paint(c, { rough: 0.12 });
export const glass = (c) => paint(c, { rough: 0.05, metal: 0.1, pat: GLASS, c2: lighter(c, 0.6) });

// ---- casting -------------------------------------------------------------------------

const TAU = Math.PI * 2;
const M4 = THREE.Matrix4;
const tmpM = new M4();
const tmpE = new THREE.Euler();
const tmpQ = new THREE.Quaternion();
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();

// The sheet of printed pictures: eight across and ten down. paint.js draws it.
export const CELLS = 8;
export const ROWS = 10;

export class Mold {
  constructor(room = 2048) {
    this.count = 0;
    this.icount = 0;
    this.room(room);
    this.idx = new Uint32Array(room * 3);
    this.m = new M4();
    this.stack = [];
    this.bone = 0;
    this.shade = 1; // darkens whatever is cast next
    this.off = 0; // shifts the grain, so that no two planks match
    this.flow = 0; // how fast arrows run along the surface
    this.fine = 1; // packs the grain closer, for small things
    this.set(plain(0xffffff));
  }

  room(n) {
    const grow = (old, Type, size) => {
      const next = new Type(n * size);
      if (old) next.set(old.subarray(0, this.count * size));
      return next;
    };
    this.pos = grow(this.pos, Float32Array, 3);
    this.nor = grow(this.nor, Int16Array, 4);
    this.tone = grow(this.tone, Uint8Array, 4);
    this.tone2 = grow(this.tone2, Uint8Array, 4);
    this.stuff = grow(this.stuff, Uint8Array, 4);
    this.lp = grow(this.lp, Float32Array, 3);
    this.uv = grow(this.uv, Float32Array, 2);
    this.bones = grow(this.bones, Uint8Array, 4);
    this.max = n;
  }

  set(p) {
    this.p = p;
    return this;
  }

  // Everything cast inside fn is moved by this much.
  at(x, y, z, fn, { rx = 0, ry = 0, rz = 0, s = 1, sx = s, sy = s, sz = s } = {}) {
    this.stack.push(this.m.clone());
    tmpM.compose(tmpP.set(x, y, z), tmpQ.setFromEuler(tmpE.set(rx, ry, rz, "YXZ")), tmpS.set(sx, sy, sz));
    this.m.multiply(tmpM);
    fn(this);
    this.m = this.stack.pop();
    return this;
  }

  within(matrix, fn) {
    this.stack.push(this.m.clone());
    this.m.multiply(matrix);
    fn(this);
    this.m = this.stack.pop();
    return this;
  }

  vert(x, y, z, nx, ny, nz, lx = x, ly = y, lz = z, u = this.flow, v = 0, ao = 1) {
    if (this.count >= this.max) this.room(this.max * 2);
    const i = this.count;
    this.count += 1;
    const e = this.m.elements;
    const { pos, nor, tone, tone2, stuff, lp, uv, p } = this;
    pos[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12];
    pos[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
    pos[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    // Good enough for the mild squashing used here.
    const sx = e[0] * e[0] + e[1] * e[1] + e[2] * e[2],
      sy = e[4] * e[4] + e[5] * e[5] + e[6] * e[6],
      sz = e[8] * e[8] + e[9] * e[9] + e[10] * e[10];
    const ax = nx / sx, ay = ny / sy, az = nz / sz;
    let a = e[0] * ax + e[4] * ay + e[8] * az,
      b = e[1] * ax + e[5] * ay + e[9] * az,
      c = e[2] * ax + e[6] * ay + e[10] * az;
    const k = 32767 / (Math.hypot(a, b, c) || 1);
    a *= k;
    b *= k;
    c *= k;
    nor[i * 4] = a;
    nor[i * 4 + 1] = b;
    nor[i * 4 + 2] = c;
    tone.set(p.a, i * 4);
    tone[i * 4 + 3] = Math.max(0, Math.min(255, ao * this.shade * 255));
    tone2.set(p.b, i * 4);
    tone2[i * 4 + 3] = p.glow;
    stuff.set(p.s, i * 4);
    lp[i * 3] = lx * this.fine + this.off;
    lp[i * 3 + 1] = ly * this.fine + this.off * 0.7;
    lp[i * 3 + 2] = lz * this.fine;
    uv[i * 2] = u;
    uv[i * 2 + 1] = v;
    this.bones[i * 4] = this.bone;
    return i;
  }

  tri(a, b, c) {
    if (this.icount + 3 > this.idx.length) {
      const next = new Uint32Array(this.idx.length * 2);
      next.set(this.idx);
      this.idx = next;
    }
    this.idx[this.icount] = a;
    this.idx[this.icount + 1] = b;
    this.idx[this.icount + 2] = c;
    this.icount += 3;
  }

  quad(a, b, c, d) {
    this.tri(a, b, c);
    this.tri(a, c, d);
  }

  // A box centred on the origin, its edges rounded off by the way its normals bend.
  // `top` paints the upper face differently.
  box(w, h, d, { b = Math.min(w, h, d) * 0.12, top = null, ao = 0.55, grain = null, foot = ao } = {}) {
    const x = w / 2, y = h / 2, z = d / 2;
    b = Math.min(b, x * 0.98, y * 0.98, z * 0.98);
    // The grain runs along the longest side.
    const g = grain || (w >= h && w >= d ? "x" : d >= h ? "z" : "y");
    const L = (a, c, e) => (g === "x" ? [e, c, a] : g === "y" ? [a, e, c] : [a, c, e]);
    const v = [];
    const base = this.p;
    const face = (n, pts) => {
      if (top && n[1] === 1) this.p = top;
      const out = pts.map(([a, c, e]) =>
        this.vert(a, c, e, n[0], n[1], n[2], ...L(a, c, e), this.flow, 0, c < 0 ? foot : 1)
      );
      this.p = base;
      v.push(out);
      this.quad(...out);
    };
    face([1, 0, 0], [[x, -y + b, z - b], [x, -y + b, -z + b], [x, y - b, -z + b], [x, y - b, z - b]]);
    face([-1, 0, 0], [[-x, -y + b, -z + b], [-x, -y + b, z - b], [-x, y - b, z - b], [-x, y - b, -z + b]]);
    face([0, 1, 0], [[-x + b, y, z - b], [x - b, y, z - b], [x - b, y, -z + b], [-x + b, y, -z + b]]);
    face([0, -1, 0], [[-x + b, -y, -z + b], [x - b, -y, -z + b], [x - b, -y, z - b], [-x + b, -y, z - b]]);
    face([0, 0, 1], [[-x + b, -y + b, z], [x - b, -y + b, z], [x - b, y - b, z], [-x + b, y - b, z]]);
    face([0, 0, -1], [[x - b, -y + b, -z], [-x + b, -y + b, -z], [-x + b, y - b, -z], [x - b, y - b, -z]]);
    if (!b) return this; // sharp-edged, for what is too small for anyone to see the difference
    const [px, nx, py, ny, pz, nz] = v;
    this.quad(px[3], px[2], py[2], py[1]);
    this.quad(nx[3], nx[2], py[0], py[3]);
    this.quad(px[1], px[0], ny[2], ny[1]);
    this.quad(nx[1], nx[0], ny[0], ny[3]);
    this.quad(pz[3], pz[2], py[1], py[0]);
    this.quad(nz[3], nz[2], py[3], py[2]);
    this.quad(pz[1], pz[0], ny[3], ny[2]);
    this.quad(nz[1], nz[0], ny[1], ny[0]);
    this.quad(px[0], px[3], pz[2], pz[1]);
    this.quad(nx[1], pz[0], pz[3], nx[2]);
    this.quad(px[2], px[1], nz[0], nz[3]);
    this.quad(nx[0], nx[3], nz[2], nz[1]);
    this.tri(px[3], py[1], pz[2]);
    this.tri(px[2], nz[3], py[2]);
    this.tri(nx[2], pz[3], py[0]);
    this.tri(nx[3], py[3], nz[2]);
    this.tri(px[0], pz[1], ny[2]);
    this.tri(px[1], ny[1], nz[0]);
    this.tri(nx[1], ny[3], pz[0]);
    this.tri(nx[0], nz[1], ny[0]);
    return this;
  }

  // Turned on a lathe: a list of [radius, height] from bottom to top. A repeated point makes
  // a hard edge. `paints` may give each band its own paint.
  lathe(points, seg = 24, { paints = null, arc = TAU, ao = null } = {}) {
    const n = points.length;
    const base = this.p;
    const slopes = [];
    for (let i = 0; i < n - 1; i += 1) {
      const dr = points[i + 1][0] - points[i][0], dy = points[i + 1][1] - points[i][1];
      const L = Math.hypot(dr, dy);
      slopes.push(L < 1e-6 ? null : [dy / L, -dr / L]);
    }
    let run = 0;
    for (let i = 0; i < n - 1; i += 1) {
      const here = slopes[i];
      if (!here) continue;
      const prev = i > 0 ? slopes[i - 1] : null, next = i < n - 2 ? slopes[i + 1] : null;
      const soft = (o) => o && o[0] * here[0] + o[1] * here[1] > 0.35;
      const na = soft(prev) ? [here[0] + prev[0], here[1] + prev[1]] : here;
      const nb = soft(next) ? [here[0] + next[0], here[1] + next[1]] : here;
      if (paints && paints[i]) this.p = paints[i];
      const [r0, y0] = points[i], [r1, y1] = points[i + 1];
      const len = Math.hypot(r1 - r0, y1 - y0);
      const flat = Math.abs(here[1]) > 0.8;
      const a = [], c = [];
      for (let j = 0; j <= seg; j += 1) {
        const t = (j / seg) * arc, s = Math.sin(t), k = Math.cos(t);
        const at = (r, y, l) => (flat ? [s * r, y, k * r] : [t * Math.max(r0, r1), 0, l]);
        a.push(this.vert(s * r0, y0, k * r0, s * na[0], na[1], k * na[0], ...at(r0, y0, run), 0, 0, ao ? ao[i] : 1));
        c.push(
          this.vert(
            s * r1, y1, k * r1, s * nb[0], nb[1], k * nb[0], ...at(r1, y1, run + len), 0, 0, ao ? ao[i + 1] : 1,
          ),
        );
      }
      for (let j = 0; j < seg; j += 1) {
        if (r0 > 1e-5) this.tri(a[j], a[j + 1], c[j + 1]);
        if (r1 > 1e-5) this.tri(a[j], c[j + 1], c[j]);
      }
      run += len;
      this.p = base;
    }
    return this;
  }

  // A cylinder standing on the origin's plane, centred on it, with eased edges.
  cyl(r, h, seg = 24, { r2 = r, b = Math.min(r, h) * 0.1, top = null, cap = true, ao = 0.6 } = {}) {
    const y = h / 2;
    const pts = cap ? [[0, -y], [r - b, -y], [r, -y + b], [r2, y - b], [r2 - b, y], [0, y]] : [[r, -y], [r2, y]];
    return this.lathe(pts, seg, {
      paints: top ? [null, null, null, null, top] : null,
      ao: cap ? [ao, ao, ao, 1, 1, 1] : [ao, 1],
    });
  }

  ball(r, seg = 18, { sy = 1, from = -1, to = 1 } = {}) {
    const rings = Math.max(6, Math.round(seg * 0.6));
    const pts = [];
    for (let i = 0; i <= rings; i += 1) {
      const a = -Math.PI / 2 + ((from + 1) / 2 + ((to - from) / 2) * (i / rings)) * Math.PI;
      pts.push([Math.max(0, Math.cos(a) * r), Math.sin(a) * r * sy]);
    }
    return this.lathe(pts, seg);
  }

  torus(R, r, seg = 28, around = 10, { arc = TAU } = {}) {
    const start = this.count;
    for (let i = 0; i <= seg; i += 1) {
      const a = (i / seg) * arc;
      for (let j = 0; j <= around; j += 1) {
        const b = (j / around) * TAU;
        const q = R + Math.cos(b) * r;
        this.vert(
          Math.sin(a) * q, Math.sin(b) * r, Math.cos(a) * q, Math.sin(a) * Math.cos(b), Math.sin(b),
          Math.cos(a) * Math.cos(b), b * r, 0, a * R,
        );
      }
    }
    const w = around + 1;
    for (let i = 0; i < seg; i += 1) {
      for (let j = 0; j < around; j += 1) {
        const p = start + i * w + j;
        this.quad(p, p + w, p + w + 1, p + 1);
      }
    }
    return this;
  }

  // A round bar along a line of points.
  tube(points, r, around = 8, { taper = null, caps = true } = {}) {
    const start = this.count;
    const n = points.length;
    const P = points.map((p) => new THREE.Vector3(...p));
    const T = P.map((p, i) => P[Math.min(n - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize());
    const N = new THREE.Vector3(0, 1, 0);
    if (Math.abs(T[0].dot(N)) > 0.9) N.set(1, 0, 0);
    const B = new THREE.Vector3();
    let run = 0;
    for (let i = 0; i < n; i += 1) {
      N.addScaledVector(T[i], -N.dot(T[i])).normalize();
      B.crossVectors(T[i], N);
      const q = taper ? r * taper(i / (n - 1)) : r;
      if (i) run += P[i].distanceTo(P[i - 1]);
      for (let j = 0; j <= around; j += 1) {
        const a = (j / around) * TAU, c = Math.cos(a), s = Math.sin(a);
        const nx = N.x * c + B.x * s, ny = N.y * c + B.y * s, nz = N.z * c + B.z * s;
        this.vert(P[i].x + nx * q, P[i].y + ny * q, P[i].z + nz * q, nx, ny, nz, a * q, 0, run);
      }
    }
    const w = around + 1;
    for (let i = 0; i < n - 1; i += 1) {
      for (let j = 0; j < around; j += 1) {
        const p = start + i * w + j;
        this.quad(p, p + 1, p + w + 1, p + w);
      }
    }
    if (caps) {
      for (const end of [0, n - 1]) {
        const s = end ? 1 : -1;
        const c = this.vert(P[end].x, P[end].y, P[end].z, T[end].x * s, T[end].y * s, T[end].z * s);
        const o = start + end * w;
        for (let j = 0; j < around; j += 1) {
          if (end) this.tri(c, o + j, o + j + 1);
          else this.tri(c, o + j + 1, o + j);
        }
      }
    }
    return this;
  }

  // Wedges on a disc facing up, painted in turn.
  pie(r, n, paints, { lift = 0.02, r0 = 0, seg = 4 } = {}) {
    const base = this.p;
    for (let i = 0; i < n; i += 1) {
      this.p = paints[i % paints.length];
      for (let j = 0; j < seg; j += 1) {
        const a = ((i + j / seg) / n) * TAU, b = ((i + (j + 1) / seg) / n) * TAU;
        const at = (q, t) => this.vert(Math.sin(t) * q, lift, Math.cos(t) * q, 0, 1, 0);
        if (r0 > 0) this.quad(at(r, a), at(r, b), at(r0, b), at(r0, a));
        else this.tri(at(r, a), at(r, b), at(0, a));
      }
    }
    this.p = base;
    return this;
  }

  // A flat shape, given as points going anticlockwise, cut from board of a thickness.
  // It stands up in x and y, facing z.
  cut(points, depth, { b = Math.min(0.06, depth * 0.3), front = null, back = null } = {}) {
    const flat = points.map(([x, y]) => new THREE.Vector2(x, y));
    const faces = THREE.ShapeUtils.triangulateShape(flat, []);
    const base = this.p;
    const n = points.length;
    const z = depth / 2;
    // Pull the face in a little so that the edge can round off.
    const inner = points.map((p, i) => {
      const a = points[(i + n - 1) % n], c = points[(i + 1) % n];
      let nx = c[1] - a[1], ny = a[0] - c[0];
      const L = Math.hypot(nx, ny) || 1;
      nx /= L;
      ny /= L;
      return [p[0] - nx * b, p[1] - ny * b, nx, ny];
    });
    if (front) this.p = front;
    const f = inner.map(([x, y]) => this.vert(x, y, z, 0, 0, 1));
    for (const [a, c, d] of faces) this.tri(f[a], f[c], f[d]);
    this.p = back || base;
    const k = inner.map(([x, y]) => this.vert(x, y, -z, 0, 0, -1));
    for (const [a, c, d] of faces) this.tri(k[a], k[d], k[c]);
    this.p = base;
    let run = 0;
    for (let i = 0; i < n; i += 1) {
      const j = (i + 1) % n;
      const p = points[i], q = points[j];
      let nx = q[1] - p[1], ny = p[0] - q[0];
      const L = Math.hypot(nx, ny) || 1;
      nx /= L;
      ny /= L;
      const v = [
        this.vert(p[0], p[1], z - b, nx, ny, 0, 0, 0, run), this.vert(p[0], p[1], -z + b, nx, ny, 0, depth, 0, run),
        this.vert(q[0], q[1], -z + b, nx, ny, 0, depth, 0, run + L),
        this.vert(q[0], q[1], z - b, nx, ny, 0, 0, 0, run + L),
      ];
      run += L;
      this.quad(v[0], v[1], v[2], v[3]);
      this.quad(f[i], v[0], v[3], f[j]);
      this.quad(v[1], k[i], k[j], v[2]);
    }
    return this;
  }

  // A gear lying flat, `h` thick, with spokes if it is big enough.
  gear(
    r,
    h,
    teeth,
    {
      deep = r * 0.11,
      hole = 0.16,
      spokes = r > 1.2 ? 5 : 0,
      rim = 0.74,
      hub = 0.3,
      face = null,
      b = Math.min(0.08, h * 0.2),
    } = {},
  ) {
    const y = h / 2;
    const base = this.p;
    const outline = [];
    for (let i = 0; i < teeth; i += 1) {
      for (const [f, q] of [[-0.29, r - deep], [-0.17, r], [0.17, r], [0.29, r - deep]]) {
        const a = ((i + f) / teeth) * TAU;
        outline.push([Math.sin(a) * q, Math.cos(a) * q]);
      }
    }
    const n = outline.length;
    const inner = spokes ? rim * r : hole * r;
    const ring = (list, radius) =>
      list.map(([x, z]) => {
        const L = Math.hypot(x, z);
        return [(x / L) * radius, (z / L) * radius];
      });
    const shrink = outline.map(([x, z]) => {
      const L = Math.hypot(x, z);
      const k = (L - b) / L;
      return [x * k, z * k];
    });
    const inside = ring(outline, inner);
    for (const s of [1, -1]) {
      if (face) this.p = face;
      const o = shrink.map(([x, z]) => this.vert(x, y * s, z, 0, s, 0));
      const c = inside.map(([x, z]) => this.vert(x, y * s, z, 0, s, 0, x, y, z, 0, 0, spokes ? 0.85 : 1));
      for (let i = 0; i < n; i += 1) {
        const j = (i + 1) % n;
        if (s > 0) this.quad(o[i], o[j], c[j], c[i]);
        else this.quad(o[j], o[i], c[i], c[j]);
      }
      this.p = base;
      const e = shrink.map(([x, z], i) => {
        const q = outline[i];
        const L = Math.hypot(q[0], q[1]);
        return [
          this.vert(x, y * s, z, (q[0] / L) * 0.7, s * 0.7, (q[1] / L) * 0.7),
          this.vert(q[0], (y - b) * s, q[1], q[0] / L, 0.1 * s, q[1] / L),
        ];
      });
      for (let i = 0; i < n; i += 1) {
        const j = (i + 1) % n;
        if (s > 0) this.quad(e[i][0], e[i][1], e[j][1], e[j][0]);
        else this.quad(e[i][1], e[i][0], e[j][0], e[j][1]);
      }
    }
    for (let i = 0; i < n; i += 1) {
      const p = outline[i], q = outline[(i + 1) % n];
      const L = Math.hypot(p[1] - q[1], q[0] - p[0]);
      const nx = (p[1] - q[1]) / L, nz = (q[0] - p[0]) / L;
      const v = [
        this.vert(p[0], y - b, p[1], nx, 0, nz), this.vert(p[0], -y + b, p[1], nx, 0, nz, 0, 0, 0, 0, 0, 0.6),
        this.vert(q[0], -y + b, q[1], nx, 0, nz, 0, 0, 0, 0, 0, 0.6), this.vert(q[0], y - b, q[1], nx, 0, nz),
      ];
      this.quad(v[0], v[1], v[2], v[3]);
      const g = inside[i], k = inside[(i + 1) % n];
      const gl = Math.hypot(g[0], g[1]);
      const w = [
        this.vert(g[0], y, g[1], -g[0] / gl, 0, -g[1] / gl, 0, 0, 0, 0, 0, 0.7),
        this.vert(g[0], -y, g[1], -g[0] / gl, 0, -g[1] / gl, 0, 0, 0, 0, 0, 0.5),
        this.vert(k[0], -y, k[1], -k[0] / gl, 0, -k[1] / gl, 0, 0, 0, 0, 0, 0.5),
        this.vert(k[0], y, k[1], -k[0] / gl, 0, -k[1] / gl, 0, 0, 0, 0, 0, 0.7),
      ];
      this.quad(w[3], w[2], w[1], w[0]);
    }
    if (spokes) {
      for (let i = 0; i < spokes; i += 1) {
        const a = (i / spokes) * TAU;
        const mid = (hub * r + rim * r) / 2;
        this.at(
          Math.sin(a) * mid, 0, Math.cos(a) * mid,
          (m) => m.box(r * 0.15, h * 0.72, (rim - hub) * r + 0.12, { b: 0.04 }), { ry: a },
        );
      }
      this.lathe([
        [hole * r, -y * 1.15], [hub * r, -y * 1.15], [hub * r, y * 1.15], [hole * r, y * 1.15], [hole * r, -y * 1.15],
      ], 20);
    }
    return this;
  }

  // A printed picture on a flat patch facing up (or wherever it is turned), from the sheet.
  // `crop` keeps only the middle of it, so that letters can stand close together.
  print(w, d, cell, { lift = 0.012, crop = 1 } = {}) {
    const at = (a, b) => [((cell % CELLS) + a) / CELLS, 1 - (Math.floor(cell / CELLS) + 1 - b) / ROWS];
    const v = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => {
      const x = (a * w * crop) / 2, z = (b * d) / 2;
      return this.vert(x, lift, z, 0, 1, 0, x, 0, z, ...at(0.5 + a * 0.485 * crop, 0.5 - b * 0.485));
    });
    this.quad(...v);
    return this;
  }

  // The same, on a disc.
  stamp(r, cell, { lift = 0.012, seg = 28, turn = 0 } = {}) {
    const u0 = ((cell % CELLS) + 0.5) / CELLS,
      v0 = 1 - (Math.floor(cell / CELLS) + 0.5) / ROWS,
      su = 0.49 / CELLS,
      sv = 0.49 / ROWS;
    const mid = this.vert(0, lift, 0, 0, 1, 0, 0, 0, 0, u0, v0);
    const rim = [];
    for (let i = 0; i < seg; i += 1) {
      const a = (i / seg) * TAU, x = Math.sin(a), z = Math.cos(a);
      rim.push(
        this.vert(
          x * r, lift, z * r, 0, 1, 0, x * r, 0, z * r, u0 + Math.sin(a + turn) * su, v0 - Math.cos(a + turn) * sv,
        ),
      );
    }
    for (let i = 0; i < seg; i += 1) this.tri(mid, rim[i], rim[(i + 1) % seg]);
    return this;
  }

  // The finished mesh.
  build({ bones = false } = {}) {
    const g = new THREE.BufferGeometry();
    const n = this.count;
    g.setAttribute("position", new THREE.BufferAttribute(this.pos.slice(0, n * 3), 3));
    g.setAttribute("normal", new THREE.BufferAttribute(this.nor.slice(0, n * 4), 4, true));
    g.setAttribute("tone", new THREE.BufferAttribute(this.tone.slice(0, n * 4), 4, true));
    g.setAttribute("tone2", new THREE.BufferAttribute(this.tone2.slice(0, n * 4), 4, true));
    g.setAttribute("stuff", new THREE.BufferAttribute(this.stuff.slice(0, n * 4), 4, true));
    g.setAttribute("lp", new THREE.BufferAttribute(this.lp.slice(0, n * 3), 3));
    g.setAttribute("pic", new THREE.BufferAttribute(this.uv.slice(0, n * 2), 2));
    if (bones) {
      g.setAttribute("skinIndex", new THREE.BufferAttribute(this.bones.slice(0, n * 4), 4));
      const w = new Uint8Array(n * 4);
      for (let i = 0; i < n; i += 1) w[i * 4] = 255;
      g.setAttribute("skinWeight", new THREE.BufferAttribute(w, 4, true));
    }
    g.setIndex(new THREE.BufferAttribute(this.idx.slice(0, this.icount), 1));
    return g;
  }
}

export const star = (n, r, r2 = r * 0.45, turn = 0) => {
  const out = [];
  for (let i = 0; i < n * 2; i += 1) {
    const a = turn + (i / (n * 2)) * TAU, q = i % 2 ? r2 : r;
    out.push([-Math.sin(a) * q, Math.cos(a) * q]);
  }
  return out;
};

export const disc = (r, n = 24, squash = 1) =>
  Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU) * r, Math.sin((i / n) * TAU) * r * squash]);
