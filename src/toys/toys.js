// The ten wind-up toys: how each is made, and how each one moves. A toy is a single mesh on
// a handful of joints. Its movements are written out as functions rather than recorded, so
// that every one of them can follow the speed, the lean and the landing it is in the middle of.

import * as THREE from "three";
import { PAINTS } from "../rules/shared.js";
import { EV, ST } from "../rules/physics.js";
import * as K from "../render/mold.js";
import { PIC } from "../render/paint.js";

const TAU = Math.PI * 2;
const { sin, cos, abs, max, min, PI, exp, floor } = Math;
const clamp = (v, a, b) => max(a, min(b, v));
const ease = (u) => u * u * (3 - 2 * u);
const fract = (v) => v - floor(v);
// Now and then: a bump lasting `len` seconds once every `every`.
const now = (t, every, len, off = 0) => {
  const u = fract(t / every + off) * every / len;
  return u < 1 ? sin(u * PI) : 0;
};

const CREAM = 0xfff0d8, INK = 0x1a1416, SKIN = 0xf7cfa6;
// The second colour that goes with each of the ten paints.
const SECOND = [0xf5c02e, 0x2f7fd0, 0xd8402f, 0xf5c02e, 0xf08a24, 0xf5c02e, 0xf08a24, 0x6fd6b4, 0x2f7fd0, 0xd8402f];

const BLACK = K.plain(INK, 0.1),
  WHITE = K.plain(0xfffaf0, 0.14),
  PINK = K.plain(0xf2919a, 0.4),
  GOLD = K.gold,
  STEEL = K.steel,
  BRASS = K.brass;

// ---- small parts -----------------------------------------------------------------------

// Eyes as they were printed in 1930: tall, black, and with a light in them.
function eye(m, x, y, z, r, { tall = 1.3, turn = x * 0.9, up = 0, white = true } = {}) {
  m.at(x, y, z, () => {
    if (white) m.set(WHITE).at(0, 0, 0, () => m.ball(r, 16), { sy: tall, sz: 0.5 });
    m.set(BLACK).at(
      -Math.sign(x) * r * 0.16, -r * 0.06, r * (white ? 0.3 : 0), () => m.ball(r * (white ? 0.64 : 1), 14),
      { sy: tall, sz: 0.5 },
    );
    m.set(WHITE).at(r * 0.12, r * 0.42, r * (white ? 0.56 : 0.44), () => m.ball(r * 0.2, 8));
  }, { ry: turn, rx: up });
}

const cheek = (m, x, y, z, r, turn = x * 2.4) => m.set(PINK).at(x, y, z, () => m.ball(r, 12), { ry: turn, sz: 0.3 });
function smile(m, y, z, w, deep, r = 0.014, paint = BLACK) {
  const pts = Array.from({ length: 9 }, (_, i) => {
    const u = i / 4 - 1;
    return [u * w, y + u * u * deep, z - u * u * w * 0.5];
  });
  m.set(paint).tube(pts, r, 6);
}

const rod = (m, a, b, r, taper = null) =>
  m.tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], r, 10, { taper });
// A frog's foot: three toes with a round pad on each, and a web between them.
function toes(m, skin, pad, wide, long, r) {
  m.set(skin).ball(r * 1.5, 10);
  for (const j of [-1, 0, 1]) rod(m, [0, 0, 0], [j * wide, -0.01, long * (j ? 0.92 : 1)], r);
  m.at(
    0, -0.008, 0,
    () =>
      m.cut([
        [-r, 0], [r, 0], [wide, long * 0.86], [wide * 0.48, long * 0.7], [0, long * 0.92], [-wide * 0.48, long * 0.7],
        [-wide, long * 0.86],
      ], r * 0.7),
    { rx: PI / 2 },
  );
  m.set(pad);
  for (const j of [-1, 0, 1]) m.at(j * wide, -0.008, long * (j ? 0.95 : 1.04), () => m.ball(r * 1.32, 10));
}

// The key: it points away from the back and turns about its own length.
function key(m, s = 1) {
  m.set(BRASS).at(0, 0, -0.08 * s, () => m.cyl(0.03 * s, 0.2 * s, 10), { rx: PI / 2 });
  m.at(0, 0, -0.17 * s, () => m.ball(0.05 * s, 12));
  for (const k of [1, -1])
    m.at(k * 0.115 * s, 0, -0.2 * s, () => m.torus(0.1 * s, 0.032 * s, 18, 8), { rx: PI / 2, sx: 1.12 });
  m.at(0, 0, 0.005, () => m.cyl(0.075 * s, 0.03, 16), { rx: PI / 2 });
}

const glove = (m, r, k = 1) => {
  m.set(WHITE).ball(r, 12);
  m.at(-k * r * 0.5, r * 0.1, r * 0.75, () => m.ball(r * 0.45, 8));
};

// ---- the ten ---------------------------------------------------------------------------
// `bones`: name, parent, place. `make` casts each part about its own joint. The rest are
// movements: q.r turns a joint, q.p shifts it and q.s stretches it. `a` says what is going on:
// a.t seconds, a.v speed (1 is a full run), a.s and a.c the stride, a.y how fast it is rising,
// a.lx, a.ly, a.lz how far loose things trail behind.

const PIP = {
  stride: 2.1,
  key: 1,
  bones: [
    ["body", "root", 0, 0.4, 0], ["head", "body", 0, 0.44, 0.03], ["eyes", "head", 0, 0.24, 0.22],
    ["earL", "head", 0.2, 0.4, -0.02], ["earR", "head", -0.2, 0.4, -0.02],
    ["armL", "body", 0.21, 0.3, 0.06], ["armR", "body", -0.21, 0.3, 0.06], ["legL", "body", 0.14, -0.1, 0],
    ["legR", "body", -0.14, -0.1, 0],
    ["tail", "body", 0, -0.08, -0.25], ["tail2", "tail", 0, 0, -0.26], ["tail3", "tail2", 0, 0, -0.26],
    ["scarf", "body", 0.07, 0.4, -0.15], ["key", "body", 0, 0.14, -0.28],
  ],
  make(m, on, c, d) {
    const fur = K.tin(c);
    on("body", () => {
      m.set(fur).lathe(
        [[0, -0.21], [0.17, -0.19], [0.28, -0.08], [0.3, 0.06], [0.25, 0.24], [0.16, 0.4], [0.1, 0.46]], 26,
      );
      m.set(K.plain(CREAM, 0.35)).at(0, 0.03, 0.135, () => m.ball(0.2, 20), { sy: 1.18 });
      m.set(K.felt(d)).at(0, 0.4, 0.01, () => m.torus(0.15, 0.062, 22, 10));
    });
    on("scarf", () => m.set(K.felt(d)).at(0, -0.02, -0.15, () => m.box(0.13, 0.035, 0.32, { b: 0.012 })));
    on("head", () => {
      m.set(fur).at(0, 0.2, 0, () => m.ball(0.3, 24), { sy: 0.94 });
      m.set(K.plain(CREAM, 0.35)).at(
        0, 0.12, 0.17, () => m.lathe([[0.2, 0], [0.16, 0.11], [0.08, 0.21], [0, 0.24]], 20), { rx: PI / 2, sz: 0.86 },
      );
      m.set(K.plain(0xe8506a, 0.15)).at(0, 0.15, 0.43, () => m.ball(0.052, 12));
      m.set(WHITE).at(0, 0.005, 0.31, () => m.box(0.085, 0.08, 0.03, { b: 0.01 }));
      m.set(BLACK).at(0, 0.005, 0.312, () => m.box(0.008, 0.08, 0.032, { b: 0.002 }));
      for (const k of [1, -1])
        for (let j = -1; j < 2; j += 1)
          rod(m, [k * 0.09, 0.12 + j * 0.02, 0.34], [k * 0.37, 0.14 + j * 0.075, 0.27], 0.007);
      for (const k of [1, -1]) cheek(m, k * 0.2, 0.12, 0.2, 0.055);
    });
    on("eyes", () => {
      for (const k of [1, -1]) eye(m, k * 0.105, 0, 0.03, 0.075);
    });
    for (const k of ["L", "R"])
      on(`ear${k}`, () => {
        const x = k === "L" ? 0.05 : -0.05;
        m.set(fur).at(x, 0.12, 0, () => m.cyl(0.2, 0.06, 26, { b: 0.025 }), { rx: PI / 2 });
        m.set(PINK).at(x, 0.12, 0.012, () => m.cyl(0.14, 0.06, 22, { b: 0.02 }), { rx: PI / 2 });
      });
    for (const [n, k] of [["armL", 1], ["armR", -1]])
      on(n, () => {
        m.set(fur);
        rod(m, [0, 0, 0], [k * 0.03, -0.2, 0], 0.05);
        m.at(k * 0.035, -0.24, 0, () => glove(m, 0.075, k));
      });
    for (const n of ["legL", "legR"])
      on(n, () => {
        m.set(fur);
        rod(m, [0, 0.03, 0], [0, -0.24, 0], 0.062);
        m.set(PINK).at(0, -0.262, 0.07, () => m.ball(0.1, 14), { sy: 0.42, sz: 1.5 });
      });
    m.set(PINK);
    on("tail", () => m.set(PINK).tube([[0, 0, 0.05], [0, 0, -0.27]], 0.036, 8));
    on("tail2", () => m.set(PINK).tube([[0, 0, 0], [0, 0, -0.27]], 0.03, 8));
    on(
      "tail3",
      () => m.set(PINK).tube([[0, 0, 0], [0, 0, -0.14], [0, 0, -0.3]], 0.024, 8, { taper: (u) => 1 - u * 0.5 }),
    );
    on("key", () => key(m));
  },
  always(q, a) {
    q.r("tail", a.ly * 0.9, a.lx * 1.2, 0);
    q.r("tail2", a.ly * 0.8, a.lx * 1.4, 0);
    q.r("tail3", a.ly * 0.7, a.lx * 1.4, 0);
    q.r("earL", a.lz * 0.8 + a.ly * 0.5, 0, 0);
    q.r("earR", a.lz * 0.8 + a.ly * 0.5, 0, 0);
    q.r(
      "scarf", -0.9 + a.v * 0.85 + sin(a.t * 17) * 0.12 * a.v + a.ly * 0.8, a.lx * 1.4 + sin(a.t * 11) * 0.2 * a.v, 0,
    );
  },
  idle(q, a) {
    const look = sin(a.t * 0.7) * now(a.t, 5, 2.6), sniff = now(a.t, 3.4, 1.1) * sin(a.t * 26);
    q.p("body", 0, sin(a.t * 3) * 0.008, 0);
    q.r("head", -0.06 + sniff * 0.05 - now(a.t, 3.4, 1.1) * 0.16, look * 0.8, sin(a.t * 1.1) * 0.05);
    q.r("armL", -1.1 + sin(a.t * 9) * 0.06, 0, -0.45);
    q.r("armR", -1.1 - sin(a.t * 9) * 0.06, 0, 0.45);
    q.r("earL", 0, 0, -0.12 + now(a.t, 2.7, 0.24) * 0.5);
    q.r("earR", 0, 0, 0.12 - now(a.t, 4.1, 0.24, 0.4) * 0.5);
    q.r("tail", 0.5, sin(a.t * 2.1) * 0.5, 0);
    q.r("tail2", 0.2, sin(a.t * 2.1 - 0.8) * 0.6, 0);
    q.r("tail3", 0.4, sin(a.t * 2.1 - 1.6) * 0.7, 0);
  },
  // Down on all fours, or as good as.
  run(q, a) {
    q.r("body", 0.72, a.s * 0.12, a.c * 0.08);
    q.p("body", 0, -0.04 + abs(a.c) * 0.07, 0);
    q.r("head", -0.62 + sin(a.ph * 2) * 0.06, 0, 0);
    q.r("legL", a.s * 1.3 - 0.75, 0, 0);
    q.r("legR", -a.s * 1.3 - 0.75, 0, 0);
    q.r("armL", -1.3 - a.s * 1.1, 0, 0.12);
    q.r("armR", -1.3 + a.s * 1.1, 0, -0.12);
    q.r("earL", -0.55, 0, 0.16);
    q.r("earR", -0.55, 0, -0.16);
    q.r("tail", -0.5, a.s * 0.3, 0);
    q.r("tail2", 0.1, sin(a.ph - 0.9) * 0.4, 0);
    q.r("tail3", 0.2, sin(a.ph - 1.8) * 0.5, 0);
  },
  air(q, a) {
    const f = clamp(-a.y, 0, 1), w = sin(a.t * 26) * f;
    q.r("body", 0.15 - f * 0.1, 0, 0);
    q.r("head", -0.2 + f * 0.35, 0, 0);
    q.r("armL", -2.5 + f * 0.7, 0, 0.5 + f * 0.9 + w * 0.5);
    q.r("armR", -2.5 + f * 0.7, 0, -0.5 - f * 0.9 + w * 0.5);
    q.r("legL", -0.9 + f * 0.5, 0, 0.15);
    q.r("legR", 0.5 - f * 0.7, 0, -0.15);
    q.r("tail", 0.2 - a.y * 0.6, 0, 0);
  },
  // Rolls itself up.
  flip(q, a, u) {
    q.r("root", ease(u) * TAU, 0, 0);
    const k = sin(u * PI);
    q.r("head", k * 0.7, 0, 0);
    q.r("legL", -k * 1.1, 0, 0);
    q.r("legR", -k * 1.7, 0, 0);
    q.r("armL", k * 1.3, 0, 0);
    q.r("armR", k * 1.3, 0, 0);
    q.r("tail", k * 1.3, 0, 0);
    q.r("tail2", k * 0.9, 0, 0);
  },
  dive(q, a) {
    q.r("body", 1.42, 0, 0);
    q.p("body", 0, -0.08, 0);
    q.r("head", -1.05, 0, 0);
    q.r("armL", -2.95, 0, 0.12);
    q.r("armR", -2.95, 0, -0.12);
    q.r("legL", 0.12 + sin(a.t * 22) * 0.16, 0, 0.1);
    q.r("legR", 0.12 - sin(a.t * 22) * 0.16, 0, -0.1);
    q.r("earL", -0.9, 0, 0);
    q.r("earR", -0.9, 0, 0);
    q.r("tail", -1.3, sin(a.t * 14) * 0.2, 0);
  },
  slide(q, a) {
    PIP.dive(q, a);
    q.p("body", 0, -0.13, 0);
    q.r("armL", 0.1, 0, 0.5);
    q.r("armR", 0.1, 0, -0.5);
  },
  wall(q, a) {
    PIP.run(q, a);
    q.r("body", -0.2, 0, 0);
  },
  cling(q, a) {
    q.r("body", -0.12, 0, 0);
    q.r("armL", -2.7 + sin(a.t * 13) * 0.16, 0, 0.35);
    q.r("armR", -2.7 - sin(a.t * 13) * 0.16, 0, -0.35);
    q.r("legL", -0.8 - sin(a.t * 13) * 0.3, 0, 0.3);
    q.r("legR", -0.8 + sin(a.t * 13) * 0.3, 0, -0.3);
    q.r("head", -0.35, 0.4, 0);
    q.r("tail", 1.1, sin(a.t * 5) * 0.4, 0);
  },
  rail(q, a) {
    q.r("body", 0.28, 0.7, a.w * 0.2);
    q.p("body", 0, -0.1, 0);
    q.r("head", -0.2, -0.6, 0);
    q.r("armL", -0.2, 0, 1.45 + a.w * 0.5);
    q.r("armR", -0.2, 0, -1.45 + a.w * 0.5);
    q.r("legL", -0.75, 0, 0.34);
    q.r("legR", 0.1, 0, -0.42);
    q.r("tail", -0.7, sin(a.t * 9) * 0.5, 0);
  },
  fly(q, a) {
    q.r("root", 0, 0, 0);
    q.r("body", 0.9, 0, 0);
    q.r("head", -0.8, 0, 0);
    q.r("armL", -0.4, 0, 1.9);
    q.r("armR", -0.4, 0, -1.9);
    q.r("legL", 0.3, 0, 0.4);
    q.r("legR", 0.3, 0, -0.4);
    q.r("tail", -0.6, sin(a.t * 18) * 0.6, 0);
    q.r("earL", -0.7, 0, 0);
    q.r("earR", -0.7, 0, 0);
  },
  hit(q, a) {
    q.r("body", -0.55, 0, sin(a.t * 14) * 0.15);
    q.r("head", 0.1, sin(a.t * 16) * 0.5, sin(a.t * 12) * 0.3);
    q.r("armL", -1.2, 0, 1.7 + sin(a.t * 24) * 0.4);
    q.r("armR", -1.2, 0, -1.7 + sin(a.t * 24) * 0.4);
    q.r("legL", -0.8 + sin(a.t * 20) * 0.5, 0, 0.2);
    q.r("legR", -0.8 - sin(a.t * 20) * 0.5, 0, -0.2);
    q.r("tail", -0.7, sin(a.t * 20) * 0.8, 0);
  },
  win(q, a) {
    const j = abs(sin(a.b * PI)), w = sin(a.b * TAU);
    q.p("body", 0, j * 0.24, 0);
    q.r("body", -0.08, sin(a.b * PI / 2) * 0.5, 0);
    q.r("head", -0.2, 0, w * 0.16);
    q.r("armL", -2.8, 0, 0.35 + w * 0.35);
    q.r("armR", -2.8, 0, -0.35 + w * 0.35);
    q.r("legL", -j * 0.7, 0, 0.1);
    q.r("legR", -j * 0.3, 0, -0.1);
    q.r("tail", -0.8, w * 0.9, 0);
    q.r("tail2", -0.7, 0, 0);
    q.r("tail3", -0.8, 0, 0);
  },
};

const BOLT = {
  stride: 2.5,
  key: 1,
  bones: [
    ["body", "root", 0, 0.44, 0], ["head", "body", 0, 0.52, 0], ["eyes", "head", 0, 0.24, 0.2],
    ["antenna", "head", 0, 0.4, 0],
    ["armL", "body", 0.36, 0.38, 0], ["armR", "body", -0.36, 0.38, 0], ["clawL", "armL", 0, -0.3, 0],
    ["clawR", "armR", 0, -0.3, 0],
    ["legL", "body", 0.16, -0.06, 0], ["legR", "body", -0.16, -0.06, 0], ["footL", "legL", 0, -0.31, 0],
    ["footR", "legR", 0, -0.31, 0], ["key", "body", 0, 0.24, -0.31],
  ],
  make(m, on, c, d) {
    const tin = K.tin(c), pale = K.tin(0xe9dcc0);
    const bolts = (w, h, z, r) => {
      m.set(BRASS);
      for (const x of [1, -1]) for (const y of [1, -1]) m.at(x * w, y * h, z, () => m.ball(r, 8), { sz: 0.6 });
    };
    on("body", () => {
      m.set(tin).at(0, 0.22, 0, () => m.box(0.6, 0.54, 0.42, { b: 0.06, ao: 0.8 }));
      m.at(0, 0.22, 0, () => {
        bolts(0.255, 0.225, 0.212, 0.022);
        bolts(0.255, 0.225, -0.212, 0.022);
      });
      m.set(K.inked(0xf3e2c0, 0xd8402f, 0.3)).at(0, 0.26, 0.2, () => {
        m.box(0.44, 0.34, 0.04, { b: 0.012 });
        m.at(0, 0, 0.012, () => m.print(0.42, 0.33, PIC.dials), { rx: PI / 2 });
      });
      m.set(STEEL).at(0, -0.08, 0, () => m.box(0.48, 0.1, 0.34, { b: 0.03 }));
      m.at(0, 0.5, 0, () => m.cyl(0.12, 0.1, 16));
      m.set(pale).at(0, 0.24, -0.25, () => m.box(0.38, 0.36, 0.12, { b: 0.04 }));
      for (const k of [1, -1]) {
        m.set(STEEL).at(k * 0.12, 0.0, -0.25, () => m.lathe([[0.075, -0.1], [0.04, 0], [0.05, 0.08]], 14));
        m.set(BRASS).at(k * 0.36, 0.38, 0, () => m.ball(0.1, 14));
      }
      m.set(K.inked(c, d, 0.3)).at(0, 0.02, 0.212, () => m.box(0.3, 0.05, 0.012, { b: 0.004 }));
    });
    on("head", () => {
      m.set(pale).at(0, 0.21, 0, () => m.box(0.5, 0.36, 0.42, { b: 0.08, ao: 0.85 }));
      m.set(K.plain(0x201c22, 0.15)).at(0, 0.24, 0.2, () => m.box(0.4, 0.17, 0.05, { b: 0.03 }));
      m.set(BRASS);
      for (const k of [1, -1]) {
        m.at(k * 0.26, 0.21, 0, () => m.cyl(0.1, 0.07, 18), { rz: PI / 2 });
        m.at(k * 0.3, 0.21, 0, () => m.cyl(0.05, 0.06, 14), { rz: PI / 2 });
      }
      m.set(K.plain(INK, 0.3));
      for (let i = -2; i < 3; i += 1) m.at(i * 0.05, 0.09, 0.212, () => m.box(0.028, 0.07, 0.01, { b: 0.003 }));
      m.set(tin).at(0, 0.4, 0, () => m.lathe([[0.15, -0.03], [0.12, 0.03], [0.04, 0.06]], 18));
    });
    on("eyes", () => {
      for (const k of [1, -1]) {
        m.set(K.glow(0x9af4ff, 3.2)).at(k * 0.1, 0, 0.022, () => m.ball(0.055, 14), { sz: 0.5 });
        m.set(BRASS).at(k * 0.1, 0, 0.026, () => m.torus(0.062, 0.012, 18, 6), { rx: PI / 2 });
      }
    });
    on("antenna", () => {
      m.set(STEEL).tube([[0, 0.04, 0], [0, 0.17, 0]], 0.014, 6);
      m.set(K.glow(0xff5a3c, 3)).at(0, 0.2, 0, () => m.ball(0.048, 12));
    });
    for (const n of ["L", "R"]) {
      on(`arm${n}`, () => {
        m.set(STEEL);
        rod(m, [0, 0, 0], [0, -0.28, 0], 0.052);
        for (let i = 0; i < 5; i += 1) m.at(0, -0.06 - i * 0.05, 0, () => m.torus(0.052, 0.016, 14, 6));
      });
      on(`claw${n}`, () => {
        m.set(tin).at(0, -0.02, 0, () => m.cyl(0.075, 0.08, 14));
        m.set(BRASS).at(0, -0.12, 0, () => m.torus(0.075, 0.028, 16, 8, { arc: TAU * 0.76 }), {
          rz: PI / 2,
          ry: 0,
          rx: -2.4,
        });
      });
      on(`leg${n}`, () => {
        m.set(STEEL);
        rod(m, [0, 0.03, 0], [0, -0.28, 0], 0.062);
        for (let i = 0; i < 4; i += 1) m.at(0, -0.05 - i * 0.06, 0, () => m.torus(0.062, 0.017, 14, 6));
      });
      on(`foot${n}`, () => {
        m.set(tin).at(0, -0.01, 0.04, () => m.box(0.22, 0.13, 0.34, { b: 0.045 }));
        m.set(BRASS).at(0, 0.05, 0.0, () => m.cyl(0.075, 0.05, 14));
      });
    }
    on("key", () => key(m));
  },
  always(q, a) {
    q.r("antenna", a.lz * 1.5, 0, -a.lx * 1.5 + sin(a.t * 31) * 0.04 * a.v);
  },
  idle(q, a) {
    // Looks about in clicks.
    const n = floor(a.t * 0.9),
      u = ease(min(1, fract(a.t * 0.9) / 0.16)),
      at = (i) => [0, 0.7, 0.7, -0.5, 0, -0.8, 0.35][((i % 7) + 7) % 7];
    q.r("head", 0, at(n) + (at(n + 1) - at(n)) * u, 0);
    q.p("head", 0, now(a.t, 1 / 0.9, 0.12) * 0.012, 0);
    q.r("armL", sin(a.t * 1.6) * 0.1, 0, 0.1);
    q.r("armR", -sin(a.t * 1.6) * 0.1, 0, -0.1);
    q.r("clawL", 0, sin(a.t * 0.8) * 1.4, 0);
    q.r("clawR", 0, -sin(a.t * 0.8) * 1.4, 0);
    q.p("body", 0, sin(a.t * 40) * 0.002, 0);
    q.r("antenna", 0, 0, sin(a.t * 6) * 0.06);
  },
  // Its knees do not bend, so it goes from side to side instead.
  run(q, a) {
    q.r("body", 0.1, a.s * 0.16, -a.c * 0.15);
    q.p("body", a.c * 0.05, abs(a.c) * 0.075, 0);
    q.r("head", -0.06, -a.s * 0.1, a.c * 0.13);
    q.r("legL", -a.s * 0.85, 0, 0);
    q.r("legR", a.s * 0.85, 0, 0);
    q.r("footL", a.s * 0.6 - max(0, a.c) * 0.4, 0, 0);
    q.r("footR", -a.s * 0.6 - max(0, -a.c) * 0.4, 0, 0);
    q.r("armL", a.s * 1.15 - 0.2, 0, 0.14);
    q.r("armR", -a.s * 1.15 - 0.2, 0, -0.14);
    q.r("clawL", -0.5, 0, 0);
    q.r("clawR", -0.5, 0, 0);
  },
  air(q, a) {
    const f = clamp(-a.y, 0, 1);
    q.r("body", 0.06, 0, 0);
    q.r("head", -0.12 + f * 0.3, 0, 0);
    q.r("armL", -0.3, 0, 0.7 + f * 0.9);
    q.r("armR", -0.3, 0, -0.7 - f * 0.9);
    q.r("legL", -0.35, 0, 0.08);
    q.r("legR", 0.3, 0, -0.08);
    q.r("footL", 0.5 - f * 0.4, 0, 0);
    q.r("footR", 0.5 - f * 0.4, 0, 0);
    q.r("clawL", 0, a.t * 9, 0);
    q.r("clawR", 0, -a.t * 9, 0);
  },
  // Rockets, in the pack. The head goes round.
  jets: true,
  flip(q, a, u) {
    const k = sin(min(1, u * 1.2) * PI);
    q.r("head", 0, ease(u) * TAU, 0);
    q.p("head", 0, k * 0.1, 0);
    q.r("armL", 0.2 * k, 0, -0.55 * k);
    q.r("armR", 0.2 * k, 0, 0.55 * k);
    q.r("legL", 0.3 * k, 0, 0);
    q.r("legR", -0.3 * k, 0, 0);
    q.r("body", sin(a.t * 70) * 0.02 * k, 0, 0);
  },
  dive(q, a) {
    q.r("body", 1.45, 0, 0);
    q.p("body", 0, 0, -0.1);
    q.r("head", -0.9, 0, 0);
    q.r("armL", -2.85, 0, 0);
    q.r("armR", -2.85, 0, 0);
    q.r("footL", 0.9, 0, 0);
    q.r("footR", 0.9, 0, 0);
    q.r("clawL", 0, a.t * 14, 0);
    q.r("clawR", 0, a.t * 14, 0);
  },
  slide(q, a) {
    q.r("body", -1.05, 0, 0);
    q.p("body", 0, -0.18, -0.1);
    q.r("head", 0.85, 0, 0);
    q.r("armL", 0.3, 0, 0.8);
    q.r("armR", 0.3, 0, -0.8);
    q.r("legL", -0.55, 0, 0.1);
    q.r("legR", -0.2, 0, -0.1);
    q.r("footL", 0.3, 0, 0);
  },
  wall(q, a) {
    BOLT.run(q, a);
    q.r("armL", -0.4, 0, 0.6);
    q.r("armR", -0.4, 0, -0.6);
  },
  cling(q, a) {
    q.r("armL", -2.9, 0, 0.1);
    q.r("armR", -2.9, 0, -0.1);
    q.r("head", -0.3, sin(a.t * 6) * 0.6, 0);
    q.r("legL", -0.5, 0, 0.1);
    q.r("legR", -0.2, 0, -0.1);
    q.r("body", 0, 0, sin(a.t * 17) * 0.05);
  },
  rail(q, a) {
    q.r("body", 0.05, 1.25, a.w * 0.24);
    q.r("head", 0, -1.2, 0);
    q.r("armL", 0, 0, 1.5 + a.w * 0.6);
    q.r("armR", 0, 0, -1.5 + a.w * 0.6);
    q.r("legL", 0, 0, 0.42);
    q.r("legR", 0, 0, -0.42);
    q.r("footL", 0, 0, -0.42);
    q.r("footR", 0, 0, 0.42);
    q.p("body", 0, -0.03, 0);
  },
  fly(q, a) {
    q.r("body", 1.2, 0, 0);
    q.r("head", -0.9, 0, 0);
    q.r("armL", -2.9, 0, 0.1);
    q.r("armR", 0.1, 0, -0.1);
    q.r("legL", 0.05, 0, 0);
    q.r("legR", 0.05, 0, 0);
    q.r("footL", 0.9, 0, 0);
    q.r("footR", 0.9, 0, 0);
  },
  // The head comes off its spring.
  hit(q, a) {
    q.r("body", -0.4, 0, 0);
    q.p("head", sin(a.t * 27) * 0.07, 0.17 + sin(a.t * 22) * 0.07, 0);
    q.r("head", 0, sin(a.t * 19) * 0.7, sin(a.t * 23) * 0.4);
    q.r("armL", -1.5, 0, 1.2);
    q.r("armR", -1.5, 0, -1.2);
    q.r("legL", -0.6, 0, 0);
    q.r("legR", -0.3, 0, 0);
  },
  // A dance, of a sort: everything at right angles.
  win(q, a) {
    const n = floor(a.b), u = ease(min(1, fract(a.b) / 0.3)), k = n % 2 ? u : 1 - u, h = n % 4 < 2 ? u : 1 - u;
    q.r("armL", -PI * k, 0, 0.12);
    q.r("armR", -PI * (1 - k), 0, -0.12);
    q.r("clawL", -1.2, 0, 0);
    q.r("clawR", -1.2, 0, 0);
    q.r("head", 0, (k - 0.5) * 1.5, 0);
    q.r("body", 0, (h - 0.5) * 0.7, (k - 0.5) * 0.16);
    q.p("body", 0, sin(min(1, fract(a.b) / 0.4) * PI) * 0.06, 0);
    q.r("legL", -0.35 * k, 0, 0);
    q.r("legR", -0.35 * (1 - k), 0, 0);
    q.r("footL", 0.35 * k, 0, 0);
    q.r("footR", 0.35 * (1 - k), 0, 0);
  },
};

const MAJOR = {
  stride: 2.9,
  key: 1,
  bones: [
    ["body", "root", 0, 0.44, 0], ["head", "body", 0, 0.42, 0], ["eyes", "head", 0, 0.195, 0.172],
    ["jaw", "head", 0, 0.1, 0.05], ["hat", "head", 0, 0.3, 0],
    ["armL", "body", 0.25, 0.34, 0], ["armR", "body", -0.25, 0.34, 0], ["foreL", "armL", 0, -0.17, 0],
    ["foreR", "armR", 0, -0.17, 0],
    ["legL", "body", 0.11, 0, 0], ["legR", "body", -0.11, 0, 0], ["key", "body", 0, 0.17, -0.23],
  ],
  make(m, on, c, d) {
    const coat = K.lacquer(c), skin = K.varnish(SKIN, 0xe8b184), hair = K.felt(0xf7f2e6);
    on("body", () => {
      m.set(coat).lathe([
        [0, -0.08], [0.28, -0.1], [0.24, 0.02], [0.195, 0.12], [0.215, 0.24], [0.24, 0.34], [0.16, 0.42], [0, 0.44],
      ], 26);
      m.set(K.plain(0xfffaf0, 0.35)).at(0, -0.095, 0, () => m.torus(0.275, 0.018, 28, 6));
      for (const k of [1, -1])
        for (const z of [1, -1])
          m.at(0, 0.24, z * 0.208, () => m.box(0.055, 0.38, 0.022, { b: 0.006 }), { rz: k * 0.72, rx: z * 0.04 });
      m.set(BLACK).at(0, 0.115, 0, () => m.cyl(0.208, 0.065, 26, { b: 0.01 }));
      m.set(GOLD).at(0, 0.115, 0.205, () => m.box(0.1, 0.085, 0.03, { b: 0.01 }));
      m.at(0, 0.24, 0.222, () => m.ball(0.045, 14), { sz: 0.5 });
      for (const y of [0.03, 0.36]) m.at(0, y, y > 0.2 ? 0.2 : 0.245, () => m.ball(0.024, 10));
      for (const k of [1, -1]) {
        m.at(k * 0.25, 0.395, 0, () => {
          m.set(GOLD).cyl(0.105, 0.035, 18);
          for (let i = 0; i < 12; i += 1) {
            const q = (i / 12) * TAU;
            rod(m, [sin(q) * 0.1, 0, cos(q) * 0.1], [sin(q) * 0.112, -0.075, cos(q) * 0.112], 0.013);
          }
        });
      }
      m.set(coat).at(0, 0.42, 0, () => m.cyl(0.13, 0.05, 18));
      m.set(GOLD).at(0, 0.425, 0, () => m.torus(0.128, 0.015, 20, 6));
    });
    on("head", () => {
      m.set(skin).lathe([[0.12, 0.02], [0.17, 0.07], [0.185, 0.17], [0.18, 0.3]], 24);
      m.at(0, 0.165, 0.2, () => m.ball(0.036, 12), { sy: 1.3 });
      for (const k of [1, -1]) {
        cheek(m, k * 0.115, 0.13, 0.15, 0.04);
        m.set(hair).tube(
          [
            [0, 0.125, 0.205], [k * 0.06, 0.112, 0.215], [k * 0.12, 0.12, 0.19], [k * 0.165, 0.16, 0.15],
            [k * 0.165, 0.185, 0.15],
          ],
          0.03, 8, { taper: (u) => 1.1 - u * 0.85 },
        );
        m.set(K.felt(INK)).at(k * 0.075, 0.262, 0.17, () => m.box(0.08, 0.022, 0.02, { b: 0.006 }), {
          rz: k * 0.22,
          ry: k * 0.4,
        });
        m.set(hair).at(k * 0.17, 0.12, -0.03, () => m.ball(0.075, 12), { sy: 1.5 });
      }
      m.set(hair).at(0, 0.16, -0.1, () => m.ball(0.14, 16), { sy: 1.15, sx: 1.2 });
    });
    on("eyes", () => {
      for (const k of [1, -1]) eye(m, k * 0.075, 0.005, 0, 0.042, { tall: 1.15, turn: k * 0.4 });
    });
    // The lever at the back of the coat works this.
    on("jaw", () => {
      m.set(skin).at(0, -0.045, 0.085, () => m.box(0.15, 0.09, 0.1, { b: 0.025 }));
      m.set(WHITE).at(0, 0.004, 0.11, () => m.box(0.13, 0.03, 0.05, { b: 0.006 }));
      m.set(hair).at(0, -0.12, 0.105, () => m.lathe([[0, -0.1], [0.05, -0.04], [0.078, 0.03], [0.05, 0.06]], 12), {
        sz: 0.6,
      });
    });
    on("hat", () => {
      m.set(K.felt(0x1d1a22)).lathe(
        [[0.19, -0.03], [0.215, 0.02], [0.235, 0.2], [0.2, 0.31], [0.1, 0.36], [0, 0.365]], 24,
      );
      m.set(GOLD).at(0, 0.02, 0, () => m.torus(0.213, 0.016, 26, 6));
      m.at(0, 0.15, 0.222, () => m.cut(K.star(8, 0.075, 0.045), 0.03));
      m.set(K.felt(d)).at(0.2, 0.2, 0, () => m.lathe([[0, 0], [0.05, 0.05], [0.055, 0.16], [0, 0.25]], 12), {
        rz: -0.12,
      });
      m.set(BLACK).at(0, 0.0, 0.14, () => m.cyl(0.13, 0.022, 20, { b: 0.008 }), { rx: 0.18 });
    });
    for (const [n, k] of [["L", 1], ["R", -1]]) {
      on(`arm${n}`, () => {
        m.set(coat).ball(0.075, 14);
        rod(m, [0, 0, 0], [k * 0.012, -0.17, 0], 0.062);
      });
      on(`fore${n}`, () => {
        m.set(coat).ball(0.062, 12);
        rod(m, [0, 0, 0], [0, -0.11, 0], 0.06);
        m.set(GOLD).at(0, -0.11, 0, () => m.cyl(0.07, 0.045, 14));
        m.at(0, -0.175, 0, () => glove(m, 0.062, k));
      });
      on(`leg${n}`, () => {
        m.set(K.plain(0xfffaf0, 0.4));
        rod(m, [0, 0, 0], [0, -0.2, 0], 0.078);
        m.set(BLACK).lathe([[0.085, -0.4], [0.092, -0.3], [0.1, -0.17], [0.085, -0.17]], 16);
        m.at(0, -0.4, 0.035, () => m.box(0.17, 0.08, 0.26, { b: 0.035 }));
        m.set(GOLD).at(0, -0.17, 0, () => m.torus(0.095, 0.012, 16, 6));
      });
    }
    on("key", () => key(m));
  },
  always(q, a) {
    q.p("hat", 0, clamp(a.ly * 0.16, 0, 0.13), 0);
    q.r("hat", a.lz * 0.3, 0, -a.lx * 0.3);
  },
  idle(q, a) {
    const s = ease(clamp(now(a.t, 7, 2.2) * 2.2, 0, 1));
    q.p("body", 0, sin(a.t * 2) * 0.004, 0);
    q.r("body", -0.04, 0, 0);
    q.r("jaw", now(a.t, 3.1, 0.22) * 0.5 + now(a.t, 3.1, 0.22, 0.9) * 0.5, 0, 0);
    q.r("armR", -1.15 * s, 0, -0.1 - 1.15 * s);
    q.r("foreR", -2.0 * s, 0, 0.5 * s);
    q.r("armL", 0, 0, 0.1);
    q.r("head", 0, sin(a.t * 0.5) * 0.3 * (1 - s), 0);
    q.r("legL", 0, 0, 0.02);
    q.r("legR", 0, 0, -0.02);
  },
  // The goose-step, at a speed nobody has ever attempted it.
  run(q, a) {
    const up = (s) => -(max(0, s) ** 0.6) * 1.35 + max(0, -s) * 0.75;
    q.r("body", -0.05, a.s * 0.12, 0);
    q.p("body", 0, abs(a.c) * 0.09, 0);
    q.r("head", -0.05, -a.s * 0.1, 0);
    q.r("legL", up(a.s), 0, 0);
    q.r("legR", up(-a.s), 0, 0);
    q.r("armL", a.s * 1.05, 0, 0.12);
    q.r("armR", -a.s * 1.05, 0, -0.12);
    q.r("foreL", -0.35 - max(0, -a.s) * 0.9, 0, 0);
    q.r("foreR", -0.35 - max(0, a.s) * 0.9, 0, 0);
    q.r("jaw", abs(a.s) * 0.34, 0, 0);
  },
  air(q, a) {
    const f = clamp(-a.y, 0, 1), w = sin(a.t * 24) * f;
    q.r("body", -0.05, 0, 0);
    q.r("armL", -0.1, 0, 0.25 + f * 1.5 + w * 0.3);
    q.r("armR", -0.1, 0, -0.25 - f * 1.5 + w * 0.3);
    q.r("legL", -0.75 * (1 - f) - 0.1, 0, 0.04 + f * 0.2);
    q.r("legR", 0.5 * (1 - f), 0, -0.04 - f * 0.2);
    q.r("jaw", f * 0.55, 0, 0);
  },
  // Heels to the ears.
  flip(q, a, u) {
    const k = sin(u * PI);
    q.r("root", 0, ease(u) * TAU, 0);
    q.r("legL", -0.5 * k, 0, 1.35 * k);
    q.r("legR", -0.5 * k, 0, -1.35 * k);
    q.r("armL", -0.4 * k, 0, 1.5 * k);
    q.r("armR", -0.4 * k, 0, -1.5 * k);
    q.r("jaw", k * 0.5, 0, 0);
    q.p("hat", 0, k * 0.08, 0);
  },
  // Charge.
  dive(q, a) {
    q.r("body", 1.3, 0, 0);
    q.p("body", 0, 0, -0.06);
    q.r("head", -1.05, 0, 0);
    q.r("armR", -2.8, 0, -0.05);
    q.r("armL", 0.35, 0, 0.2);
    q.r("foreL", -0.6, 0, 0);
    q.r("legL", 0.1 + sin(a.t * 16) * 0.12, 0, 0.05);
    q.r("legR", 0.1 - sin(a.t * 16) * 0.12, 0, -0.05);
    q.r("jaw", 0.45, 0, 0);
  },
  slide(q, a) {
    q.r("body", -0.95, 0, 0);
    q.p("body", 0, -0.2, -0.1);
    q.r("head", 0.8, 0, 0);
    q.r("legL", -0.62, 0, 0.03);
    q.r("legR", -0.62, 0, -0.03);
    q.r("armL", -0.2, 0, 0.35);
    q.r("armR", -1.5, 0, -0.9);
    q.r("foreR", -1.9, 0, 0.5);
  },
  wall(q, a) {
    MAJOR.run(q, a);
  },
  cling(q, a) {
    q.r("armL", -2.75, 0, 0.12);
    q.r("armR", -2.75, 0, -0.12);
    q.r("legL", -0.35 - sin(a.t * 14) * 0.35, 0, 0.06);
    q.r("legR", -0.35 + sin(a.t * 14) * 0.35, 0, -0.06);
    q.r("head", -0.2, 0.7, 0);
    q.r("jaw", abs(sin(a.t * 12)) * 0.4, 0, 0);
  },
  rail(q, a) {
    q.r("body", 0, 0.9, a.w * 0.2);
    q.r("head", 0, -0.8, 0);
    q.r("legL", 0, 0, 0.35);
    q.r("legR", 0, 0, -0.35);
    q.p("body", 0, -0.02, 0);
    q.r("armR", -1.15, 0, -1.25);
    q.r("foreR", -2.0, 0, 0.5);
    q.r("armL", 0, 0, 1.2 + a.w * 0.6);
  },
  fly(q, a) {
    q.r("body", 0.1, 0, 0);
    q.r("armL", 0, 0, 0.08);
    q.r("armR", -1.15, 0, -1.25);
    q.r("foreR", -2, 0, 0.5);
    q.r("root", 0, a.tt * 9, 0);
  },
  // Goes over like a board.
  hit(q, a) {
    q.r("body", -0.85, 0, sin(a.t * 9) * 0.1);
    q.r("armL", -0.2, 0, 1.6);
    q.r("armR", -0.2, 0, -1.6);
    q.r("legL", 0.1, 0, 0.12);
    q.r("legR", 0.1, 0, -0.12);
    q.p("hat", 0, 0.2, 0);
    q.r("hat", 0, 0, sin(a.t * 20) * 0.3);
    q.r("jaw", 0.55, 0, 0);
  },
  win(q, a) {
    const s = sin(a.b * PI), up = (k) => -(max(0, k) ** 0.7) * 1.4;
    q.r("armR", -1.15, 0, -1.25);
    q.r("foreR", -2.05, 0, 0.5);
    q.r("armL", s * 0.5, 0, 0.1);
    q.r("legL", up(s), 0, 0);
    q.r("legR", up(-s), 0, 0);
    q.p("body", 0, abs(cos(a.b * PI)) * 0.05, 0);
    q.r("body", -0.08, 0, 0);
    q.r("head", -0.12, 0, 0);
    q.r("jaw", abs(sin(a.b * TAU)) * 0.5, 0, 0);
  },
};

const ODETTE = {
  stride: 3.2,
  key: 0.8,
  bones: [
    ["body", "root", 0, 0.62, 0], ["head", "body", 0, 0.38, 0], ["eyes", "head", 0, 0.19, 0.17],
    ["tutu", "body", 0, 0.03, 0],
    ["armL", "body", 0.14, 0.31, 0], ["armR", "body", -0.14, 0.31, 0], ["foreL", "armL", 0, -0.18, 0],
    ["foreR", "armR", 0, -0.18, 0],
    ["legL", "body", 0.065, -0.01, 0], ["legR", "body", -0.065, -0.01, 0], ["shinL", "legL", 0, -0.28, 0],
    ["shinR", "legR", 0, -0.28, 0], ["key", "body", 0, 0.2, -0.1],
  ],
  make(m, on, c, d) {
    const silk = K.lacquer(c),
      skin = K.porcelain(0xfbe6d6),
      hair = K.plain(0x4a2a22, 0.25),
      net = K.plain(0xfffaf4, 0.7);
    on("body", () => {
      m.set(silk).lathe([[0.1, -0.04], [0.115, 0.03], [0.092, 0.12], [0.12, 0.25], [0.105, 0.3]], 22);
      m.set(skin).lathe([[0.105, 0.29], [0.11, 0.32], [0.05, 0.355], [0.042, 0.42]], 18);
      m.set(GOLD).at(0, 0.3, 0, () => m.torus(0.106, 0.011, 22, 6));
      m.at(0, 0.05, 0, () => m.torus(0.112, 0.014, 22, 6));
      for (const k of [1, -1]) m.set(silk).at(k * 0.14, 0.32, 0, () => m.ball(0.055, 12));
    });
    on("tutu", () => {
      const frill = (r, y, paint, n) => {
        m.set(paint).at(0, y, 0, () => m.cut(K.star(n, r, r * 0.92), 0.018, { b: 0.005 }), { rx: PI / 2 + 0.0 });
      };
      m.set(net).lathe([[0.09, 0.03], [0.3, 0.012], [0.4, -0.02], [0.4, -0.035], [0.3, -0.02], [0.09, -0.05]], 32);
      frill(0.4, -0.005, silk, 20);
      frill(0.45, -0.032, net, 22);
      frill(0.43, -0.06, K.plain(K.lighter(c, 0.45), 0.6), 18);
      frill(0.37, -0.085, net, 16);
      m.set(GOLD);
      for (let i = 0; i < 10; i += 1) {
        const q = (i / 10) * TAU;
        m.at(sin(q) * 0.25, 0.02, cos(q) * 0.25, () => m.ball(0.016, 8));
      }
    });
    on("head", () => {
      m.set(skin).at(0, 0.185, 0.01, () => m.ball(0.195, 22), { sy: 1.05 });
      m.set(hair).at(0, 0.215, -0.025, () => m.ball(0.205, 22), { sy: 1.03 });
      for (const k of [1, -1]) m.at(k * 0.085, 0.31, 0.1, () => m.ball(0.1, 14), { sy: 0.62 });
      m.at(0, 0.43, -0.07, () => m.ball(0.095, 16));
      m.set(silk).at(0, 0.375, -0.06, () => m.torus(0.075, 0.022, 18, 6), { rx: -0.35 });
      m.set(GOLD).at(0, 0.385, 0.075, () => {
        m.torus(0.08, 0.012, 18, 6);
        for (let i = -2; i < 3; i += 1)
          m.at(
            sin(i * 0.5) * 0.08, 0.035, cos(i * 0.5) * 0.08,
            () => m.lathe([[0.016, -0.03], [0, 0.05 - abs(i) * 0.012]], 6),
          );
      }, { rx: 0.35 });
      m.set(K.plain(0xd8374a, 0.2)).at(0, 0.09, 0.19, () => m.ball(0.028, 10), { sy: 0.6, sx: 1.2, sz: 0.5 });
      for (const k of [1, -1]) cheek(m, k * 0.105, 0.115, 0.158, 0.036);
    });
    on("eyes", () => {
      for (const k of [1, -1]) {
        eye(m, k * 0.075, 0, 0.012, 0.032, { white: false, tall: 1.5, turn: k * 0.42 });
        m.set(BLACK).tube([[k * 0.05, 0.05, 0.018], [k * 0.085, 0.062, 0.012], [k * 0.12, 0.045, -0.012]], 0.007, 6);
      }
    });
    for (const n of ["L", "R"]) {
      on(`arm${n}`, () => {
        m.set(skin).ball(0.034, 10);
        rod(m, [0, 0, 0], [0, -0.18, 0], 0.033, (u) => 1 - u * 0.15);
      });
      on(`fore${n}`, () => {
        m.set(skin).ball(0.029, 10);
        rod(m, [0, 0, 0], [0, -0.17, 0], 0.028, (u) => 1 - u * 0.25);
        m.at(0, -0.2, 0, () => m.ball(0.032, 10), { sy: 1.5, sx: 0.6 });
        m.set(GOLD).at(0, -0.15, 0, () => m.torus(0.027, 0.008, 12, 6));
      });
      on(`leg${n}`, () => {
        m.set(K.plain(0xfdeee6, 0.4));
        rod(m, [0, 0.03, 0], [0, -0.28, 0], 0.056, (u) => 1 - u * 0.22);
      });
      on(`shin${n}`, () => {
        m.set(K.plain(0xfdeee6, 0.4)).ball(0.043, 10);
        rod(m, [0, 0, 0], [0, -0.24, 0], 0.043, (u) => 1 - u * 0.3);
        m.set(silk).lathe([[0.012, -0.33], [0.03, -0.32], [0.045, -0.26], [0.036, -0.21]], 14);
        m.at(0, -0.24, 0, () => m.torus(0.034, 0.01, 12, 6));
        m.at(0, -0.17, 0, () => m.torus(0.036, 0.008, 12, 6));
      });
    }
    on("key", () => key(m, 0.86));
  },
  always(q, a) {
    q.r("tutu", a.lz * 0.7, 0, -a.lx * 0.7);
    q.s("tutu", 1, 1 + a.ly * 1.2, 1);
    q.p("tutu", 0, a.ly * 0.06, 0);
  },
  // As in the box: one toe, and slowly round.
  idle(q, a) {
    const v = sin(a.t * 1.3);
    q.r("root", 0, a.slow * 1.1, 0);
    q.p("body", 0, 0.012 * v, 0);
    q.r("head", -0.05, sin(a.t * 0.65) * 0.3, 0.06 * v);
    q.r("armL", -0.25, 0, 2.55 + v * 0.06);
    q.r("foreL", 0, 0, 0.85);
    q.r("armR", -0.25, 0, -2.55 - v * 0.06);
    q.r("foreR", 0, 0, -0.85);
    q.r("legL", -0.9, 0.9, 0.55);
    q.r("shinL", 1.75, 0, 0);
    q.r("tutu", 0.03 * v, 0, 0.03 * cos(a.t * 1.3));
  },
  // One leap after another.
  run(q, a) {
    const l = a.s, h = abs(a.s);
    q.r("body", 0.12, l * 0.16, 0);
    q.p("body", 0, h * 0.15 - 0.02, 0);
    q.r("head", -0.12, -l * 0.1, 0);
    q.r("legL", -l * 1.25 - 0.1, 0, 0);
    q.r("legR", l * 1.25 - 0.1, 0, 0);
    q.r("shinL", max(0, -a.c) * 1.3, 0, 0);
    q.r("shinR", max(0, a.c) * 1.3, 0, 0);
    q.r("armL", l * 0.8 - 0.3, 0, 1.25 + h * 0.2);
    q.r("armR", -l * 0.8 - 0.3, 0, -1.25 - h * 0.2);
    q.r("foreL", -0.3, 0, 0.2);
    q.r("foreR", -0.3, 0, -0.2);
    q.s("tutu", 1, 1 + (h - 0.5) * 0.4, 1);
  },
  air(q, a) {
    const f = clamp(-a.y, 0, 1);
    q.r("body", 0.08, 0, 0);
    q.r("legL", -1.45 + f * 0.7, 0, 0.05);
    q.r("legR", 1.25 - f * 0.6, 0, -0.05);
    q.r("shinR", f * 0.5, 0, 0);
    q.r("armL", -1.6, 0, 0.5 + f * 0.8);
    q.r("armR", -0.3, 0, -1.7 - f * 0.5);
    q.r("foreL", 0, 0, 0.2);
    q.r("head", -0.18, 0.1, 0);
  },
  // A pirouette. Two, if there is time.
  flip(q, a, u) {
    const k = sin(min(1, u * 1.1) * PI) ** 0.5;
    q.r("root", 0, ease(u) * TAU * 2, 0);
    q.r("legL", 0.5 * k, 0.9 * k, 0.55 * k);
    q.r("shinL", 1.7 * k, 0, 0);
    q.r("legR", -1.0 * k, 0, 0);
    q.r("armL", 0.6 * k, 0, 1.6 * k);
    q.r("foreL", 0, 0, 0.8 * k);
    q.r("armR", 0.2 * k, 0, -1.1 * k);
    q.r("foreR", 0, 0, -0.8 * k);
  },
  dive(q, a) {
    q.r("body", 1.15, 0, 0);
    q.p("body", 0, -0.12, 0);
    q.r("head", -0.95, 0, 0);
    q.r("armL", -2.75, 0, 0.2);
    q.r("armR", -0.2, 0, -1.4);
    q.r("legL", 0.3, 0, 0);
    q.r("legR", 0.75, 0, 0);
    q.r("shinL", 0.1, 0, 0);
  },
  slide(q, a) {
    q.r("body", 0.05, 0, 0);
    q.p("body", 0, -0.32, 0);
    q.r("legL", -1.5, 0, 0.1);
    q.r("shinL", 0.1, 0, 0);
    q.r("legR", 0.9, 0, -0.1);
    q.r("shinR", 0.75, 0, 0);
    q.r("armL", -1.4, 0, 0.3);
    q.r("armR", 0.5, 0, -1.3);
    q.r("head", -0.15, 0, 0.1);
  },
  wall(q, a) {
    ODETTE.run(q, a);
    q.r("armL", 0, 0, 0.5);
    q.r("armR", 0, 0, -0.5);
  },
  cling(q, a) {
    q.r("armL", -2.7, 0, 0.3);
    q.r("armR", -2.3, 0, -0.5);
    q.r("legL", -0.9, 0, 0.1);
    q.r("shinL", 1.4, 0, 0);
    q.r("legR", 0.2, 0, -0.1);
    q.r("head", -0.4, 0.5, 0);
    q.p("body", 0, sin(a.t * 8) * 0.01, 0);
  },
  // An arabesque, at forty miles an hour.
  rail(q, a) {
    q.r("body", 0.62, 0.0, a.w * 0.2);
    q.r("head", -0.55, 0, 0);
    q.r("legL", -0.62, 0, 0);
    q.r("legR", 1.0, 0, 0);
    q.r("armL", -1.9, 0, 0.35 + a.w * 0.3);
    q.r("armR", -0.3, 0, -1.5 + a.w * 0.4);
    q.p("body", 0, -0.02, 0);
  },
  fly(q, a) {
    q.r("root", 0, a.tt * 11, 0);
    q.r("armL", -0.2, 0, 2.7);
    q.r("foreL", 0, 0, 0.7);
    q.r("armR", -0.2, 0, -2.7);
    q.r("foreR", 0, 0, -0.7);
    q.r("legL", -0.9, 0.9, 0.5);
    q.r("shinL", 1.75, 0, 0);
  },
  // A swoon.
  hit(q, a) {
    q.r("body", -0.7, 0.3, sin(a.t * 8) * 0.1);
    q.r("head", -0.5, 0, 0.3);
    q.r("armR", -2.0, 0, 0.35);
    q.r("foreR", -1.7, 0, 0.6);
    q.r("armL", 0.2, 0, 1.5);
    q.r("legL", -0.5, 0, 0);
    q.r("shinL", 0.9, 0, 0);
    q.r("legR", 0.35, 0, 0);
    q.p("body", 0, -0.05, 0);
  },
  win(q, a) {
    const u = fract(a.b / 8) * 8, p = clamp(min(u, 5 - u), 0, 1), c = clamp(min(u - 5.2, 8 - u), 0, 1), e = ease(c);
    q.r("root", 0, a.b * PI * (u < 5 ? 1 : 0), 0);
    q.p("body", 0, -0.13 * e + 0.02, 0);
    q.r("body", 0.35 * e, 0, 0);
    q.r("head", 0.35 * e - 0.1, 0, 0);
    q.r("armL", -0.25 * p, 0, 1.3 + 1.3 * p);
    q.r("foreL", 0, 0, 0.85 * p);
    q.r("armR", -0.25 * p, 0, -1.3 - 1.3 * p);
    q.r("foreR", 0, 0, -0.85 * p);
    q.r("legL", -0.9 * p + 0.55 * e, 0.9 * p, 0.55 * p);
    q.r("shinL", 1.75 * p + 0.7 * e, 0, 0);
    q.r("legR", -0.6 * e, 0, 0);
    q.r("shinR", 0.75 * e, 0, 0);
  },
};

const CLANG = {
  stride: 2.6,
  key: 1,
  bones: [
    ["body", "root", 0, 0.34, 0], ["head", "body", 0, 0.43, 0.02], ["eyes", "head", 0, 0.27, 0.22],
    ["jaw", "head", 0, 0.1, 0.14], ["tassel", "head", 0.03, 0.56, 0],
    ["armL", "body", 0.24, 0.32, 0.03], ["armR", "body", -0.24, 0.32, 0.03], ["cymL", "armL", 0, -0.3, 0],
    ["cymR", "armR", 0, -0.3, 0],
    ["legL", "body", 0.13, -0.1, 0], ["legR", "body", -0.13, -0.1, 0], ["tail", "body", 0, -0.08, -0.22],
    ["tail2", "tail", 0, 0.02, -0.24], ["key", "body", 0, 0.16, -0.27],
  ],
  make(m, on, c, d) {
    const fur = K.felt(0x7a4a2c), face = K.plain(0xf5d3a4, 0.45), vest = K.lacquer(c);
    on("body", () => {
      m.set(K.stripesOf(CREAM, d, 0.44)).lathe([[0, -0.2], [0.2, -0.19], [0.275, -0.08], [0.262, 0.03]], 26);
      m.set(vest).lathe([[0.268, 0.02], [0.272, 0.1], [0.235, 0.26], [0.17, 0.38], [0.11, 0.43]], 26);
      m.set(K.plain(CREAM, 0.4)).at(0, 0.16, 0.085, () => m.ball(0.19, 18), { sy: 1.25, sx: 0.72 });
      m.set(GOLD).at(0, 0.02, 0, () => m.torus(0.268, 0.02, 28, 6));
      for (const y of [0.09, 0.19, 0.29]) m.at(0, y, 0.262 - max(0, y - 0.16) * 0.42, () => m.ball(0.022, 10));
      m.set(K.lacquer(d)).at(0, 0.385, 0.13, () => {
        for (const k of [1, -1])
          m.at(k * 0.065, 0, 0, () => m.lathe([[0.012, 0], [0.05, 0.09], [0, 0.1]], 10), { rz: -k * PI / 2 });
        m.ball(0.026, 10);
      });
    });
    on("head", () => {
      m.set(fur).at(0, 0.22, 0, () => m.ball(0.265, 24));
      m.set(face).at(0, 0.13, 0.13, () => m.ball(0.18, 20), { sy: 0.82, sx: 1.12 });
      for (const k of [1, -1]) m.at(k * 0.085, 0.27, 0.155, () => m.ball(0.118, 16), { sz: 0.85 });
      for (const k of [1, -1]) {
        m.set(fur).at(k * 0.29, 0.22, -0.02, () => m.cyl(0.125, 0.06, 20, { b: 0.025 }), { rx: PI / 2, ry: k * 0.35 });
        m.set(face).at(k * 0.292, 0.22, 0, () => m.cyl(0.08, 0.055, 16, { b: 0.02 }), { rx: PI / 2, ry: k * 0.35 });
      }
      m.set(BLACK);
      for (const k of [1, -1]) m.at(k * 0.024, 0.185, 0.305, () => m.ball(0.012, 8));
      m.set(vest).at(0, 0.44, 0, () => m.lathe([[0.165, 0], [0.125, 0.16], [0.118, 0.17], [0, 0.17]], 22), {
        rz: -0.1,
      });
      m.set(GOLD).at(0, 0.455, 0, () => m.torus(0.162, 0.014, 22, 6), { rz: -0.1 });
    });
    on("eyes", () => {
      for (const k of [1, -1]) eye(m, k * 0.085, 0.01, 0.03, 0.058, { turn: k * 0.2 });
    });
    // The grin. There is no putting it away.
    on("jaw", () => {
      m.set(K.plain(0x7a1a1e, 0.4)).at(0, 0.02, 0.115, () => m.ball(0.12, 16), { sy: 0.42, sz: 0.55 });
      m.set(WHITE).at(0, 0.045, 0.128, () => m.ball(0.112, 16), { sy: 0.2, sz: 0.55 });
      m.set(face).at(0, -0.035, 0.09, () => m.ball(0.13, 16), { sy: 0.36, sz: 0.7 });
      m.set(WHITE).at(0, -0.0, 0.133, () => m.ball(0.1, 14), { sy: 0.16, sz: 0.5 });
    });
    on("tassel", () => {
      m.set(GOLD).tube([[0, 0.04, 0], [0.08, 0.05, -0.02], [0.14, 0.0, -0.03]], 0.011, 6);
      m.at(0.145, -0.05, -0.03, () => m.lathe([[0.034, -0.05], [0.022, 0.02], [0, 0.05]], 10));
    });
    for (const [n, k] of [["L", 1], ["R", -1]]) {
      on(`arm${n}`, () => {
        m.set(vest).ball(0.08, 14);
        m.set(fur);
        rod(m, [0, 0, 0], [0, -0.26, 0], 0.056);
        m.set(face).at(0, -0.29, 0, () => m.ball(0.066, 12));
      });
      on(`cym${n}`, () =>
        m.at(-k * 0.05, 0, 0, () => {
          m.set(K.metal(0xffcf5a, 0.16)).lathe([
            [0, 0.062], [0.05, 0.055], [0.075, 0.022], [0.15, 0.012], [0.225, 0], [0.225, -0.012], [0.07, 0.004],
            [0, 0.03],
          ], 30);
          m.set(vest).at(0, 0.07, 0, () => m.torus(0.04, 0.014, 14, 6), { rx: PI / 2 });
        }, { rz: -k * PI / 2 }));
      on(`leg${n}`, () => {
        m.set(K.stripesOf(CREAM, d, 0.3)).lathe([[0.085, -0.1], [0.09, 0.02]], 16);
        m.set(fur);
        rod(m, [0, 0, 0], [0, -0.2, 0], 0.056);
        m.set(face).at(0, -0.21, 0.07, () => m.ball(0.092, 14), { sy: 0.42, sz: 1.6 });
      });
    }
    on("tail", () => m.set(fur).tube([[0, 0, 0.04], [0, -0.02, -0.12], [0, 0.03, -0.25]], 0.034, 8));
    on(
      "tail2",
      () =>
        m.set(fur).tube(
          [[0, 0, 0], [0, 0.12, -0.12], [0, 0.26, -0.1], [0, 0.32, 0], [0, 0.26, 0.07], [0, 0.2, 0.02]], 0.03, 8,
        ),
    );
    on("key", () => key(m));
  },
  // `u` is how far apart the cymbals are.
  hold(q, u, up = 0) {
    q.r("armL", -1.35 - up, 0, -0.42 + u * 0.95);
    q.r("armR", -1.35 - up, 0, 0.42 - u * 0.95);
    q.r("cymL", 0, 0, 0.42 - u * 0.5);
    q.r("cymR", 0, 0, -0.42 + u * 0.5);
  },
  always(q, a) {
    q.r("tassel", a.lz * 1.6 - a.v * 0.3, 0, -a.lx * 2 + a.ly * 1.2);
    q.r("tail", a.ly * 0.6, a.lx, 0);
    q.r("tail2", a.ly * 0.6, a.lx * 1.2, 0);
  },
  idle(q, a) {
    const tap = max(now(a.t, 2.4, 0.22), now(a.t, 2.4, 0.22, 0.88)), w = sin(a.t * 2.6);
    CLANG.hold(q, 0.75 - tap * 0.72);
    q.r("head", tap * 0.1, w * 0.14, w * 0.09);
    q.p("body", 0, abs(w) * 0.012, 0);
    q.r("body", 0, w * 0.06, 0);
    q.r("jaw", now(a.t, 2.4, 0.5) * 0.3, 0, 0);
    q.r("tail", 0, w * 0.4, 0);
    q.r("tail2", 0, w * 0.4, 0);
  },
  // Keeps time with its feet, or the other way about.
  run(q, a) {
    const open = 0.5 - 0.5 * cos(a.ph * 2);
    q.r("body", 0.3, a.s * 0.12, a.c * 0.1);
    q.p("body", 0, abs(a.s) * 0.12, 0);
    q.r("head", -0.26 + open * 0.1, 0, -a.c * 0.1);
    CLANG.hold(q, 0.02 + open * 0.95, 0.25);
    q.r("legL", -a.s * 1.25, 0, 0.12);
    q.r("legR", a.s * 1.25, 0, -0.12);
    q.r("jaw", open * 0.35, 0, 0);
    q.r("tail", -0.5, a.s * 0.3, 0);
    q.r("tail2", -0.3, a.s * 0.3, 0);
  },
  air(q, a) {
    const f = clamp(-a.y, 0, 1), w = sin(a.t * 24) * f;
    q.r("body", -0.06, 0, 0);
    q.r("armL", -0.2, 0, 2.3 - f * 0.8 + w * 0.5);
    q.r("armR", -0.2, 0, -2.3 + f * 0.8 - w * 0.5);
    q.r("legL", -0.8, 0, 0.3);
    q.r("legR", 0.2, 0, -0.3);
    q.r("jaw", 0.3 + f * 0.2, 0, 0);
    q.r("head", -0.2 + f * 0.4, 0, 0);
    q.r("tail", 0.4, 0, 0);
  },
  // Over backwards, with a crash at the top of it.
  clap: 0.5,
  flip(q, a, u) {
    const k = sin(u * PI), c = 1 - min(1, abs(u - 0.5) * 6);
    q.r("root", -ease(u) * TAU, 0, 0);
    q.r("armL", -1.1 * k, 0, (-1.9 - c * 0.5) * k);
    q.r("armR", -1.1 * k, 0, (1.9 + c * 0.5) * k);
    q.r("legL", -0.9 * k, 0, 0);
    q.r("legR", -1.7 * k, 0, 0);
  },
  dive(q, a) {
    q.r("body", 1.35, 0, 0);
    q.p("body", 0, 0, -0.06);
    q.r("head", -1.05, 0, 0);
    q.r("armL", -2.7, 0, 0.02);
    q.r("armR", -2.7, 0, -0.02);
    q.r("cymL", 0, 0, 0.1);
    q.r("cymR", 0, 0, -0.1);
    q.r("legL", 0.2 + sin(a.t * 18) * 0.2, 0, 0.12);
    q.r("legR", 0.2 - sin(a.t * 18) * 0.2, 0, -0.12);
    q.r("tail", -0.9, 0, 0);
  },
  slide(q, a) {
    q.r("body", -0.9, 0, 0);
    q.p("body", 0, -0.14, 0);
    q.r("head", 0.8, 0, 0);
    q.r("armL", -0.4, 0, 1.6);
    q.r("armR", -0.4, 0, -1.6);
    q.r("legL", -0.75, 0, 0.35);
    q.r("legR", -0.75, 0, -0.35);
    q.r("tail", -0.8, 0, 0);
    q.r("jaw", 0.4, 0, 0);
  },
  wall(q, a) {
    CLANG.run(q, a);
  },
  cling(q, a) {
    q.r("armL", -2.5, 0, 0.3);
    q.r("armR", -2.5, 0, -0.3);
    q.r("legL", -1.0, 0, 0.5);
    q.r("legR", -1.0, 0, -0.5);
    q.r("head", -0.4, sin(a.t * 5) * 0.7, 0);
    q.r("body", 0, 0, sin(a.t * 14) * 0.05);
    q.r("tail", 0.8, sin(a.t * 5) * 0.6, 0);
  },
  rail(q, a) {
    q.r("body", 0.2, 0.7, a.w * 0.24);
    q.p("body", 0, -0.06, 0);
    q.r("head", -0.15, -0.6, 0);
    q.r("armL", 0, 0, 1.6 + a.w * 0.6);
    q.r("armR", 0, 0, -1.6 + a.w * 0.6);
    q.r("legL", -0.6, 0, 0.4);
    q.r("legR", 0.2, 0, -0.4);
    q.r("tail", -0.3, sin(a.t * 8) * 0.5, 0);
    q.r("jaw", 0.35, 0, 0);
  },
  fly(q, a) {
    q.r("root", -a.tt * 8, 0, 0);
    q.r("armL", -0.2, 0, 1.9);
    q.r("armR", -0.2, 0, -1.9);
    q.r("legL", -0.9, 0, 0.4);
    q.r("legR", -0.9, 0, -0.4);
    q.r("jaw", 0.5, 0, 0);
  },
  hit(q, a) {
    const w = sin(a.t * 44);
    q.r("body", -0.45, 0, w * 0.06);
    q.r("head", 0, sin(a.t * 15) * 0.5, w * 0.12);
    CLANG.hold(q, 0.12 + abs(w) * 0.12);
    q.r("legL", -0.8, 0, 0.3);
    q.r("legR", -0.5, 0, -0.3);
    q.r("jaw", 0.55, 0, 0);
    q.r("tail", -0.5, w * 0.4, 0);
  },
  win(q, a) {
    const u = abs(sin(a.b * PI)), k = a.b % 4 < 2 ? 0 : 1;
    CLANG.hold(q, u, k * 1.35);
    q.p("body", 0, u * 0.2, 0);
    q.r("body", -0.05, sin(a.b * PI / 2) * 0.4, 0);
    q.r("head", -0.12, 0, sin(a.b * PI) * 0.18);
    q.r("jaw", 0.2 + u * 0.35, 0, 0);
    q.r("legL", -u * 0.8, 0, 0.25);
    q.r("legR", -u * 0.8, 0, -0.25);
    q.r("tail", -0.3, sin(a.b * PI) * 0.6, 0);
  },
};

const JACK = {
  stride: 2.3,
  key: 0,
  crank: true,
  hops: true,
  bones: [
    ["box", "root", 0, 0, 0], ["lid", "box", 0.36, 0.615, 0], ["coil", "box", 0, 0.5, 0], ["torso", "box", 0, 0.78, 0],
    ["head", "torso", 0, 0.13, 0], ["eyes", "head", 0, 0.2, 0.19],
    ["hornL", "head", 0.08, 0.34, 0], ["hornR", "head", -0.08, 0.34, 0], ["armL", "torso", 0.13, 0.04, 0],
    ["armR", "torso", -0.13, 0.04, 0], ["key", "box", -0.38, 0.34, 0],
  ],
  make(m, on, c, d) {
    const side = K.inked(c, d, 0.22);
    on("box", () => {
      m.set(K.lacquer(c)).at(0, 0.33, 0, () => m.box(0.7, 0.54, 0.7, { b: 0.02, ao: 0.8 }));
      for (let i = 0; i < 4; i += 1)
        m.at(0, 0, 0, () => {
          m.set(side).at(0, 0.33, 0.352, () => m.print(0.44, 0.44, [PIC.star, PIC.moon, PIC.star, PIC.sun][i]), {
            rx: PI / 2,
          });
          m.set(K.varnish(0xf3dcae));
          m.at(0.34, 0.33, 0.34, () => m.box(0.08, 0.6, 0.08, { b: 0.02 }));
          for (const y of [0.06, 0.6]) m.at(0, y, 0.34, () => m.box(0.66, 0.07, 0.075, { b: 0.02 }));
          m.set(GOLD).at(0.3, 0.02, 0.3, () => m.ball(0.05, 10));
          m.at(0.345, 0.6, 0.345, () => m.ball(0.03, 8));
        }, { ry: (i / 4) * TAU });
      m.set(K.plain(0x2a1c24, 0.8)).at(0, 0.6, 0, () => m.box(0.62, 0.02, 0.62, { b: 0.004 }));
      m.set(BRASS).at(-0.37, 0.34, 0, () => m.cyl(0.07, 0.04, 16), { rz: PI / 2 });
    });
    on("lid", () => {
      m.set(K.varnish(0xf3dcae)).at(-0.36, 0.03, 0, () => m.box(0.76, 0.055, 0.76, { b: 0.02 }));
      m.set(K.inked(c, d, 0.25)).at(-0.36, 0.062, 0, () => {
        m.box(0.62, 0.012, 0.62, { b: 0.004 });
        m.stamp(0.26, PIC.smile, { lift: 0.012, turn: PI });
      });
      m.set(GOLD).at(0, 0, 0, () => m.cyl(0.03, 0.5, 10), { rx: PI / 2 });
    });
    on("coil", () => {
      for (let i = 0; i < 7; i += 1)
        m.set(K.felt(i % 2 ? CREAM : d)).at(0, 0.02 + i * 0.045, 0, () => m.torus(0.13, 0.034, 20, 8));
    });
    on("torso", () => {
      m.set(K.lacquer(c)).lathe([[0.1, -0.08], [0.15, 0], [0.12, 0.09], [0.06, 0.14]], 20);
      m.set(WHITE).at(0, 0.115, 0, () => m.cut(K.star(12, 0.235, 0.17), 0.025, { b: 0.007 }), { rx: PI / 2 });
      m.set(K.plain(d, 0.4)).at(0, 0.09, 0, () => m.cut(K.star(12, 0.25, 0.19, 0.26), 0.025, { b: 0.007 }), {
        rx: PI / 2,
      });
      m.set(K.felt(d)).at(0, 0.02, 0.145, () => m.ball(0.036, 10));
    });
    on("head", () => {
      m.set(K.porcelain(0xfdf1e4)).at(0, 0.18, 0, () => m.ball(0.215, 22));
      m.set(K.plain(0xe23a34, 0.12)).at(0, 0.165, 0.225, () => m.ball(0.052, 14));
      smile(m, 0.065, 0.2, 0.095, 0.045, 0.015, K.plain(0xb8242c, 0.3));
      for (const k of [1, -1]) cheek(m, k * 0.13, 0.115, 0.155, 0.045);
      // A cap in two halves.
      for (const k of [1, -1])
        m.set(K.lacquer(k > 0 ? c : d)).at(
          0, 0.215, -0.012,
          () =>
            m.lathe(
              Array.from({ length: 7 }, (_, i) => [cos((i / 6) * PI / 2) * 0.228, sin((i / 6) * PI / 2) * 0.2]), 14,
              { arc: PI },
            ),
          { ry: k > 0 ? 0 : PI },
        );
      m.set(GOLD).at(0, 0.215, -0.012, () => m.torus(0.226, 0.018, 24, 6));
    });
    on("eyes", () => {
      for (const k of [1, -1]) {
        eye(m, k * 0.082, 0.02, 0.0, 0.044, { turn: k * 0.42 });
        m.set(K.plain(d, 0.3)).at(k * 0.082, 0.095, -0.012, () => m.lathe([[0.02, 0], [0, 0.05]], 6));
      }
    });
    for (const [n, k, p] of [["L", 1, c], ["R", -1, d]]) {
      on(`horn${n}`, () => {
        m.set(K.lacquer(p)).tube(
          [[-k * 0.04, 0, 0], [k * 0.08, 0.1, 0], [k * 0.19, 0.11, 0], [k * 0.27, 0.03, 0]], 0.085, 10,
          { taper: (u) => 1.05 - u * 0.8 },
        );
        m.set(GOLD).at(k * 0.285, -0.005, 0, () => m.ball(0.04, 12));
      });
      on(`arm${n}`, () => {
        m.set(K.stripesZ(p, CREAM, 0.36));
        rod(m, [0, 0, 0], [0, -0.25, 0], 0.046);
        m.at(0, -0.285, 0, () => glove(m, 0.068, k));
        m.set(GOLD).at(0, -0.235, 0, () => m.torus(0.05, 0.012, 14, 6));
      });
    }
    // Jack has a crank where the others have a key.
    on("key", () => {
      m.set(BRASS).tube([[0.02, 0, 0], [-0.08, 0, 0], [-0.08, 0.15, 0], [-0.17, 0.15, 0]], 0.018, 8);
      m.set(K.lacquer(d)).at(-0.15, 0.15, 0, () => m.ball(0.045, 12));
    });
  },
  // Pushes the coil up by u.
  spring(q, u) {
    q.p("torso", 0, u, 0);
    q.p("coil", 0, 0, 0);
    q.s("coil", 1, 1 + u / 0.27, 1);
  },
  always(q, a) {
    const k = clamp(a.ly * 0.5, -0.16, 0.34);
    JACK.spring(q, k);
    q.r("torso", a.lz * 0.9, 0, -a.lx * 0.9);
    q.r("head", a.lz * 0.5, 0, -a.lx * 0.5);
    q.r("lid", 0, 0, -2.35 - a.ly * 0.4);
    q.r("hornL", 0, 0, -a.ly * 1.4);
    q.r("hornR", 0, 0, a.ly * 1.4);
  },
  // Every so often he goes back in, and thinks better of it.
  idle(q, a) {
    const w = sin(a.t * 1.9), h = ease(clamp(now(a.t, 8, 1.5) * 1.6, 0, 1)), pop = now(a.t, 8, 0.5, -0.19);
    JACK.spring(q, -0.44 * h + pop * 0.3 + w * 0.012);
    q.r("torso", 0.05 * w, 0, w * 0.1 * (1 - h));
    q.r("head", 0, sin(a.t * 0.8) * 0.4, -w * 0.1);
    q.s("head", 1 - h * 0.12, 1 - h * 0.12, 1 - h * 0.12);
    q.r("lid", 0, 0, 2.2 * h);
    q.r("armL", -0.4 - 0.3 * w, 0, (0.6 + w * 0.1) * (1 - h));
    q.r("armR", -0.4 + 0.3 * w, 0, (-0.6 + w * 0.1) * (1 - h));
    q.r("hornL", 0, 0, w * 0.1);
    q.r("hornR", 0, 0, w * 0.1);
  },
  run(q, a) {
    const h = abs(a.s), d = a.c * Math.sign(a.s);
    q.p("box", 0, h * 0.24, 0);
    q.r("box", -d * 0.24 + 0.08, 0, 0);
    q.s("box", 1 + (0.4 - h) * 0.1, 1 - (0.4 - h) * 0.16, 1 + (0.4 - h) * 0.1);
    JACK.spring(q, 0.06 - d * 0.1);
    q.r("torso", 0.3 + d * 0.34, 0, 0);
    q.r("head", -0.2 - d * 0.3, 0, 0);
    q.r("armL", -0.6 - d * 1.1, 0, 0.9 + h * 0.4);
    q.r("armR", -0.6 - d * 1.1, 0, -0.9 - h * 0.4);
    q.r("hornL", 0, 0, d * 0.5);
    q.r("hornR", 0, 0, -d * 0.5);
  },
  air(q, a) {
    const f = clamp(-a.y, 0, 1);
    q.r("box", -a.y * 0.12, 0, 0);
    JACK.spring(q, 0.03 + f * 0.22);
    q.r("armL", -0.4, 0, 1.2 + f * 1.4 + sin(a.t * 22) * 0.2 * f);
    q.r("armR", -0.4, 0, -1.2 - f * 1.4 + sin(a.t * 22) * 0.2 * f);
  },
  // What he is for.
  flip(q, a, u) {
    const k = sin(min(1, u * 1.35) * PI) * (1 - u * 0.4);
    JACK.spring(q, k * 0.55);
    q.s("box", 1 + k * 0.08, 1 - k * 0.14, 1 + k * 0.08);
    q.r("root", 0, ease(u) * TAU, 0);
    q.r("armL", 0, 0, k * 1.3);
    q.r("armR", 0, 0, -k * 1.3);
  },
  dive(q, a) {
    q.r("box", 1.35, 0, 0);
    q.p("box", 0, 0.34, -0.42);
    JACK.spring(q, 0.26);
    q.r("head", -0.9, 0, 0);
    q.r("armL", -2.85, 0, 0.1);
    q.r("armR", -2.85, 0, -0.1);
    q.r("torso", -0.1, 0, 0);
  },
  slide(q, a) {
    JACK.dive(q, a);
    q.p("box", 0, -0.02, 0.04);
    q.r("armL", 1.6, 0, 0.8);
    q.r("armR", 1.6, 0, -0.8);
  },
  wall(q, a) {
    JACK.run(q, a);
  },
  cling(q, a) {
    JACK.spring(q, 0.14 + sin(a.t * 11) * 0.03);
    q.r("armL", -2.8, 0, 0.15);
    q.r("armR", -2.8, 0, -0.15);
    q.r("head", -0.3, sin(a.t * 6) * 0.6, 0);
    q.r("box", 0, 0, sin(a.t * 9) * 0.06);
  },
  rail(q, a) {
    q.r("box", 0.05, 0.78, a.w * 0.2);
    q.r("torso", 0, -0.6, -a.w * 0.8);
    q.r("head", 0, 0, a.w * 0.5);
    q.r("armL", 0, 0, 1.5 + a.w * 0.5);
    q.r("armR", 0, 0, -1.5 + a.w * 0.5);
    JACK.spring(q, 0.05 + abs(a.w) * 0.05);
  },
  fly(q, a) {
    q.r("root", a.tt * 7, 0, 0);
    JACK.spring(q, 0.3);
    q.r("armL", 0, 0, 2.2);
    q.r("armR", 0, 0, -2.2);
  },
  hit(q, a) {
    const w = sin(a.t * 19), v = cos(a.t * 15);
    q.r("box", -0.3, 0, 0);
    q.r("torso", v * 0.7, 0, w * 0.9);
    q.r("head", -v * 0.5, a.t * 9, -w * 0.4);
    JACK.spring(q, 0.22 + w * 0.1);
    q.r("armL", -0.5, 0, 1.6 + w);
    q.r("armR", -0.5, 0, -1.6 + w);
  },
  win(q, a) {
    const u = abs(sin(a.b * PI)), w = sin(a.b * PI);
    JACK.spring(q, u * 0.5 - 0.06);
    q.s("box", 1 - u * 0.05, 1 + (u - 0.5) * 0.12, 1 - u * 0.05);
    q.r("torso", 0, 0, w * 0.22);
    q.r("head", -0.1, w * 0.5, 0);
    q.r("armL", -0.2, 0, 2.5 + w * 0.4);
    q.r("armR", -0.2, 0, -2.5 + w * 0.4);
    q.r("box", 0, sin(a.b * PI / 2) * 0.35, 0);
  },
};

const PUDDLE = {
  stride: 1.9,
  key: 1,
  bones: [
    ["body", "root", 0, 0.32, 0], ["neck", "body", 0, 0.36, 0.13], ["head", "neck", 0, 0.16, 0.02],
    ["eyes", "head", 0, 0.2, 0.14], ["jaw", "head", 0, 0.1, 0.15], ["hat", "head", 0, 0.36, -0.01],
    ["wingL", "body", 0.29, 0.3, 0.02], ["wingR", "body", -0.29, 0.3, 0.02], ["legL", "body", 0.14, -0.02, 0],
    ["legR", "body", -0.14, -0.02, 0], ["footL", "legL", 0, -0.27, 0], ["footR", "legR", 0, -0.27, 0],
    ["rump", "body", 0, 0.24, -0.3], ["key", "body", 0, 0.44, -0.2],
  ],
  make(m, on, c, d) {
    const down = K.tin(c), bill = K.lacquer(0xf28a1e);
    on("body", () => {
      m.set(down).at(0, 0.2, 0, () => m.ball(0.33, 26), { sy: 0.92, sz: 1.14 });
      m.at(0, 0.26, 0.12, () => m.ball(0.27, 22));
      m.set(K.plain(K.lighter(c, 0.55), 0.35)).at(0, 0.14, 0.12, () => m.ball(0.285, 22), { sy: 0.92 });
    });
    on("neck", () => {
      m.set(down).lathe([[0.2, -0.1], [0.15, 0.03], [0.14, 0.16]], 20);
      m.set(K.felt(0x2f5aa8)).at(0, 0.02, 0, () => m.torus(0.15, 0.036, 22, 8));
      m.at(0, -0.06, -0.19, () => m.cut([[-0.16, 0.08], [0, -0.14], [0.16, 0.08]], 0.02), { rx: 0.5 });
      for (const k of [1, -1])
        m.at(k * 0.035, -0.06, 0.17, () => m.box(0.055, 0.14, 0.02, { b: 0.008 }), { rz: k * 0.35, rx: -0.3 });
    });
    on("head", () => {
      m.set(down).at(0, 0.17, 0, () => m.ball(0.225, 24));
      m.set(bill).at(0, 0.125, 0.22, () => m.ball(0.135, 18), { sy: 0.36, sz: 1.25 });
      m.at(0, 0.15, 0.31, () => m.ball(0.1, 14), { sy: 0.3, sz: 0.9 });
      for (const k of [1, -1]) cheek(m, k * 0.155, 0.1, 0.13, 0.045);
    });
    on("jaw", () => {
      m.set(bill).at(0, -0.02, 0.09, () => m.ball(0.115, 16), { sy: 0.24, sz: 1.3 });
      m.set(K.plain(0xc8323c, 0.4)).at(0, 0.004, 0.09, () => m.ball(0.08, 12), { sy: 0.16, sz: 1.3 });
    });
    on("eyes", () => {
      for (const k of [1, -1]) eye(m, k * 0.1, 0.02, 0.055, 0.056, { turn: k * 0.5 });
    });
    // A sailor, on both sides of the family.
    on("hat", () => {
      m.set(K.plain(0xfffaf0, 0.5)).lathe(
        [[0.12, -0.02], [0.17, 0.015], [0.18, 0.06], [0.15, 0.075], [0.115, 0.05]], 24,
      );
      m.lathe([[0.115, 0.03], [0.135, 0.1], [0.1, 0.135], [0, 0.14]], 22);
      m.set(K.felt(0x2f5aa8)).at(0, 0.035, 0, () => m.torus(0.176, 0.014, 26, 6));
      m.set(K.felt(d)).at(0, 0.155, 0, () => m.ball(0.032, 10));
      for (const k of [1, -1])
        m.set(K.felt(0x2f5aa8)).at(k * 0.03, -0.045, -0.165, () => m.box(0.04, 0.15, 0.012, { b: 0.004 }), {
          rz: k * 0.2,
          rx: 0.35,
        });
    }, { rx: -0.1 });
    for (const [n, k] of [["L", 1], ["R", -1]]) {
      on(`wing${n}`, () => {
        m.set(K.tin(K.darker(c, 0.14)));
        for (let i = 0; i < 3; i += 1)
          m.at(k * (0.02 + i * 0.006), -0.13 - i * 0.045, -0.03 - i * 0.055, () => m.ball(0.15 - i * 0.022, 14), {
            sx: 0.26,
            sy: 1.15,
          });
        m.set(down).at(k * 0.01, -0.08, 0.02, () => m.ball(0.14, 14), { sx: 0.4 });
      });
      on(`leg${n}`, () => {
        m.set(bill);
        rod(m, [0, 0.02, 0], [0, -0.26, 0], 0.036);
        m.at(0, -0.12, 0, () => m.ball(0.046, 10));
      });
      on(
        `foot${n}`,
        () =>
          m.set(bill).at(
            0, -0.015, 0.0,
            () =>
              m.cut(
                [[-0.05, 0.07], [0.05, 0.07], [0.155, -0.2], [0.07, -0.17], [0, -0.23], [-0.07, -0.17], [-0.155, -0.2]]
                  .map(([x, y]) => [x, y]).reverse(),
                0.04,
              ),
            { rx: -PI / 2 },
          ),
      );
    }
    on("rump", () => {
      m.set(down).at(0, 0, -0.04, () => m.lathe([[0.17, -0.08], [0.12, 0.08], [0.03, 0.22], [0, 0.23]], 16), {
        rx: -0.95,
      });
      for (const k of [1, -1])
        m.at(k * 0.06, 0.02, -0.06, () => m.lathe([[0.08, -0.05], [0.05, 0.08], [0, 0.19]], 12), {
          rx: -1.05,
          rz: -k * 0.3,
        });
    });
    on("key", () => m.at(0, 0, 0, () => key(m), { rx: 0.75 }));
  },
  always(q, a) {
    q.r("rump", -a.ly * 0.5, a.lx * 0.8, 0);
    q.r("hat", a.lz * 0.3, 0, -a.lx * 0.35);
    q.p("hat", 0, clamp(a.ly * 0.08, 0, 0.07), 0);
    q.r("neck", a.lz * 0.4, 0, 0);
  },
  idle(q, a) {
    const wag = sin(a.t * 21) * now(a.t, 2.9, 0.8),
      look = sin(a.t * 0.8),
      pat = now(a.t, 4.3, 1.1) * abs(sin(a.t * 14));
    q.r("rump", 0, wag * 0.7, 0);
    q.r("body", 0, wag * 0.07, wag * 0.05);
    q.r("head", now(a.t, 5.7, 0.9) * 0.4, look * 0.6, look * 0.14);
    q.r("jaw", now(a.t, 5.7, 0.3) * 0.45, 0, 0);
    q.r("wingL", 0, 0, 0.08 + now(a.t, 6.1, 0.6) * sin(a.t * 30) * 0.5);
    q.r("wingR", 0, 0, -0.08 - now(a.t, 6.1, 0.6) * sin(a.t * 30) * 0.5);
    q.r("footL", -pat * 0.5, 0, 0);
  },
  // A waddle: the whole duck goes, and the head stays where it was.
  run(q, a) {
    q.r("body", 0.16, -a.s * 0.3, a.s * 0.36);
    q.p("body", a.s * 0.06, abs(a.s) * 0.06, 0);
    q.r("neck", -0.1 + sin(a.ph * 2) * 0.26, a.s * 0.2, -a.s * 0.24);
    q.r("head", -sin(a.ph * 2) * 0.22, a.s * 0.1, -a.s * 0.12);
    q.r("legL", -a.c * 1.05, 0, -a.s * 0.2);
    q.r("legR", a.c * 1.05, 0, -a.s * 0.2);
    q.r("footL", a.c * 0.5 - max(0, a.s) * 0.7, 0, 0);
    q.r("footR", -a.c * 0.5 - max(0, -a.s) * 0.7, 0, 0);
    q.r("wingL", 0.4, 0, 0.55 + sin(a.ph * 2) * 0.35);
    q.r("wingR", 0.4, 0, -0.55 - sin(a.ph * 2) * 0.35);
    q.r("rump", 0, a.s * 0.5, 0);
    q.r("jaw", 0.12, 0, 0);
  },
  air(q, a) {
    const f = clamp(-a.y, 0, 1), w = sin(a.t * (24 + f * 14));
    q.r("body", -0.2 + f * 0.35, 0, 0);
    q.r("wingL", 0.1, 0, 1.35 + w * 0.8);
    q.r("wingR", 0.1, 0, -1.35 - w * 0.8);
    q.r("legL", 0.5 - f * 1.1, 0, 0.12);
    q.r("legR", 0.8 - f * 1.4, 0, -0.12);
    q.r("footL", 0.7 - f, 0, 0);
    q.r("footR", 0.7 - f, 0, 0);
    q.r("neck", -0.2, 0, 0);
    q.r("head", 0.1, 0, 0);
    q.r("jaw", f * 0.4, 0, 0);
  },
  // It cannot fly, but it does not know that.
  flip(q, a, u) {
    const k = sin(u * PI);
    q.r("root", 0, 0, ease(u) * TAU);
    q.r("wingL", 0, 0, k * 0.5);
    q.r("wingR", 0, 0, -k * 0.5);
    q.r("neck", 0.3 * k, 0, 0);
    q.r("jaw", 0.5 * k, 0, 0);
  },
  dive(q, a) {
    q.r("body", 0.42, 0, 0);
    q.p("body", 0, 0.05, 0);
    q.r("neck", 0.75, 0, 0);
    q.p("neck", 0, 0.02, 0.06);
    q.r("head", -1.0, 0, 0);
    q.r("wingL", 0.9, 0, 0.7);
    q.r("wingR", 0.9, 0, -0.7);
    q.r("legL", 1.25 + sin(a.t * 20) * 0.2, 0, 0.1);
    q.r("legR", 1.25 - sin(a.t * 20) * 0.2, 0, -0.1);
    q.r("footL", 0.9, 0, 0);
    q.r("footR", 0.9, 0, 0);
  },
  slide(q, a) {
    PUDDLE.dive(q, a);
    q.r("body", -0.36, 0, 0);
    q.p("body", 0, -0.3, 0);
    q.r("jaw", 0.35, 0, 0);
  },
  wall(q, a) {
    PUDDLE.run(q, a);
    q.r("wingL", 0, 0, 0.6);
    q.r("wingR", 0, 0, -0.6);
  },
  cling(q, a) {
    const w = sin(a.t * 26);
    q.r("body", -0.5, 0, 0);
    q.r("wingL", -0.8, 0, 1.5 + w * 0.3);
    q.r("wingR", -0.8, 0, -1.5 - w * 0.3);
    q.r("legL", -0.9 + w * 0.3, 0, 0.2);
    q.r("legR", -0.9 - w * 0.3, 0, -0.2);
    q.r("footL", -0.5, 0, 0);
    q.r("footR", -0.5, 0, 0);
    q.r("jaw", 0.4, 0, 0);
  },
  rail(q, a) {
    q.r("body", 0.05, 0.35, a.w * 0.26);
    q.r("neck", 0, -0.2, -a.w * 0.2);
    q.r("wingL", 0, 0, 1.45 + a.w * 0.6);
    q.r("wingR", 0, 0, -1.45 + a.w * 0.6);
    q.r("legR", -1.1, 0, -0.3);
    q.r("footR", 0.5, 0, 0);
    q.r("jaw", abs(a.w) * 0.4, 0, 0);
  },
  fly(q, a) {
    const w = sin(a.t * 34);
    q.r("body", 0.5, 0, 0);
    q.r("neck", 0.5, 0, 0);
    q.r("head", -0.8, 0, 0);
    q.r("wingL", 0, 0, 1.5 + w * 0.7);
    q.r("wingR", 0, 0, -1.5 - w * 0.7);
    q.r("legL", 1.2, 0, 0);
    q.r("legR", 1.2, 0, 0);
    q.r("footL", 0.9, 0, 0);
    q.r("footR", 0.9, 0, 0);
    q.r("jaw", 0.4, 0, 0);
  },
  hit(q, a) {
    const w = sin(a.t * 26);
    q.r("body", -0.7, 0, w * 0.14);
    q.r("neck", 0.3, 0, w * 0.4);
    q.r("head", 0, a.t * 7, 0);
    q.r("wingL", 0, 0, 1.8 + w * 0.5);
    q.r("wingR", 0, 0, -1.8 + w * 0.5);
    q.r("legL", -0.9 + w * 0.4, 0, 0.3);
    q.r("legR", -0.9 - w * 0.4, 0, -0.3);
    q.r("jaw", 0.6, 0, 0);
  },
  win(q, a) {
    const s = sin(a.b * PI), u = abs(s);
    q.p("body", 0, u * 0.13, 0);
    q.r("body", -0.15, sin(a.b * PI / 2) * 0.5, s * 0.16);
    q.r("neck", -0.1, 0, -s * 0.16);
    q.r("head", -0.25 * u, 0, 0);
    q.r("wingL", 0, 0, 1.2 + s * 1.0);
    q.r("wingR", 0, 0, -1.2 + s * 1.0);
    q.r("jaw", u * 0.6, 0, 0);
    q.r("legL", -max(0, s) * 0.8, 0, 0);
    q.r("legR", -max(0, -s) * 0.8, 0, 0);
    q.r("rump", 0, sin(a.t * 24) * 0.5, 0);
  },
};

const HOPSCOTCH = {
  stride: 3.0,
  key: 0.9,
  hops: true,
  bones: [
    ["body", "root", 0, 0.42, 0], ["eyes", "body", 0, 0.36, 0.1], ["pouch", "body", 0, 0.0, 0.2],
    ["armL", "body", 0.23, 0.0, 0.16], ["armR", "body", -0.23, 0.0, 0.16],
    ["legL", "body", 0.24, -0.06, -0.12], ["legR", "body", -0.24, -0.06, -0.12], ["shinL", "legL", 0, -0.27, 0],
    ["shinR", "legR", 0, -0.27, 0], ["footL", "shinL", 0, -0.29, 0], ["footR", "shinR", 0, -0.29, 0],
    ["key", "body", 0, 0.26, -0.24],
  ],
  make(m, on, c, d) {
    const skin = K.tin(c), pale = K.plain(CREAM, 0.35), spot = K.lacquer(K.darker(c, 0.35));
    on("body", () => {
      m.set(skin).at(0, 0.08, 0.02, () => m.ball(0.34, 26), { sy: 0.86, sz: 1.08, rx: 0 });
      m.at(0, 0.18, 0.1, () => m.ball(0.29, 24), { sy: 0.8, sx: 1.12 });
      m.set(pale).at(0, 0.0, 0.1, () => m.ball(0.31, 24), { sy: 0.82 });
      // One very wide smile.
      m.set(K.plain(0x7a1a22, 0.3)).tube(
        Array.from({ length: 13 }, (_, i) => {
          const q = (i / 12 - 0.5) * 2.2;
          return [sin(q) * 0.318, 0.12 + (1 - cos(q)) * 0.14, 0.1 + cos(q) * 0.285];
        }),
        0.014, 6,
      );
      for (const [x, y, z, r] of [
        [0.13, 0.31, -0.13, 0.055], [-0.1, 0.33, -0.08, 0.045], [-0.2, 0.22, -0.18, 0.06], [0.24, 0.2, -0.15, 0.045],
        [0.02, 0.3, -0.2, 0.036], [0.27, 0.1, -0.16, 0.05], [-0.28, 0.08, -0.13, 0.04],
      ]) m.set(spot).at(x, y, z, () => m.ball(r, 10), { sy: 0.6 });
      m.set(BLACK);
      for (const k of [1, -1]) m.at(k * 0.04, 0.235, 0.36, () => m.ball(0.013, 8));
      for (const k of [1, -1]) cheek(m, k * 0.22, 0.16, 0.3, 0.05, k * 0.7);
      m.set(K.lacquer(d)).at(0, -0.07, 0.36, () => {
        for (const k of [1, -1])
          m.at(k * 0.085, 0, 0, () => m.lathe([[0.014, 0], [0.07, 0.11], [0, 0.12]], 10), { rz: -k * PI / 2 });
        m.ball(0.036, 10);
      });
    });
    on("eyes", () => {
      for (const k of [1, -1]) {
        m.set(skin).at(k * 0.155, -0.02, -0.02, () => m.ball(0.13, 18));
        eye(m, k * 0.155, 0.015, 0.075, 0.094, { tall: 1.08, turn: k * 0.24, up: -0.1 });
      }
    });
    on("pouch", () => m.set(pale).at(0, 0, 0.04, () => m.ball(0.16, 18)));
    for (const [n, k] of [["L", 1], ["R", -1]]) {
      on(`arm${n}`, () => {
        m.set(skin);
        rod(m, [0, 0.03, 0], [k * 0.05, -0.27, 0.03], 0.05);
        m.at(k * 0.055, -0.29, 0.05, () => toes(m, skin, pale, 0.075, 0.1, 0.028));
      });
      on(`leg${n}`, () => {
        m.set(skin).at(0, -0.12, 0, () => m.ball(0.105, 14), { sy: 1.65 });
      });
      on(`shin${n}`, () => {
        m.set(skin).ball(0.062, 12);
        rod(m, [0, 0, 0], [0, -0.29, 0], 0.048);
      });
      on(`foot${n}`, () => m.at(0, 0, 0.03, () => toes(m, skin, pale, 0.125, 0.23, 0.036)));
    }
    on("key", () => m.at(0, 0, 0, () => key(m, 0.95), { rx: 0.45 }));
  },
  // Legs folded by u: 1 is a crouch, 0 is straight.
  fold(q, u, w = 0.42) {
    for (const [n, k] of [["L", 1], ["R", -1]]) {
      q.r(`leg${n}`, -1.95 * u, 0, k * w * u);
      q.r(`shin${n}`, 2.35 * u, 0, 0);
      q.r(`foot${n}`, -0.4 * u + (1 - u) * 0.9, 0, 0);
    }
  },
  always(q, a) {
    q.r("body", a.lz * 0.2, 0, 0);
    q.s("eyes", 1, 1 - clamp(a.ly * 0.2, -0.12, 0.12), 1);
  },
  idle(q, a) {
    const p = now(a.t, 3.2, 1.5), b = sin(a.t * 2.2);
    HOPSCOTCH.fold(q, 1);
    q.p("body", 0, -0.18 + b * 0.008, 0);
    q.r("body", -0.28, 0, 0);
    q.r("armL", 0.2, 0, 0.12);
    q.r("armR", 0.2, 0, -0.12);
    q.s("pouch", 1 + p * 0.75, 1 + p * 0.75, 1 + p * 0.8);
    q.p("pouch", 0, -p * 0.02, p * 0.05);
    q.r("eyes", 0, sin(a.t * 0.9) * 0.25, 0);
  },
  // Not a run at all: leaps, laid end to end.
  run(q, a) {
    const u = fract(a.ph / TAU),
      h = sin(u * PI),
      out = clamp(1 - abs(u - 0.3) / 0.3, 0, 1),
      near = u > 0.72 ? (u - 0.72) / 0.28 : 0;
    HOPSCOTCH.fold(q, 1 - ease(out) * 0.95, 0.3);
    q.p("body", 0, -0.18 + h * 0.46, 0);
    q.r("body", -0.5 + u * 0.95 - near * 0.35, 0, 0);
    q.r("armL", 0.9 - u * 2.3, 0, 0.3);
    q.r("armR", 0.9 - u * 2.3, 0, -0.3);
    q.r("eyes", 0.1, 0, 0);
    q.r("legL", out * 0.85 + near * 0.5, 0, 0);
    q.r("legR", out * 0.85 + near * 0.5, 0, 0);
  },
  air(q, a) {
    const f = clamp(0.5 - a.y * 0.8, 0, 1);
    HOPSCOTCH.fold(q, f * 0.75, 0.7);
    q.r("body", -0.55 + f * 0.75, 0, 0);
    q.r("armL", 1.2 - f * 2.2, 0, 0.3 + f * 0.8);
    q.r("armR", 1.2 - f * 2.2, 0, -0.3 - f * 0.8);
    q.r("legL", 0.35 * (1 - f), 0, 0);
    q.r("legR", 0.35 * (1 - f), 0, 0);
  },
  flip(q, a, u) {
    const k = sin(u * PI);
    q.r("root", ease(u) * TAU, 0, 0);
    q.r("legL", -1.3 * k, 0, 0);
    q.r("legR", -1.3 * k, 0, 0);
    q.r("shinL", 1.6 * k, 0, 0);
    q.r("shinR", 1.6 * k, 0, 0);
    q.r("armL", -0.8 * k, 0, 0);
    q.r("armR", -0.8 * k, 0, 0);
  },
  // Breaststroke, without the water.
  dive(q, a) {
    const s = 0.5 + 0.5 * sin(a.tt * 13);
    HOPSCOTCH.fold(q, 0.08 + s * 0.35, 1.1);
    q.r("body", 0.62, 0, 0);
    q.p("body", 0, -0.02, 0);
    q.r("eyes", -0.4, 0, 0);
    q.r("armL", -2.5, 0, 0.25 + s * 0.8);
    q.r("armR", -2.5, 0, -0.25 - s * 0.8);
    q.r("legL", 0.55, 0, 0);
    q.r("legR", 0.55, 0, 0);
  },
  slide(q, a) {
    HOPSCOTCH.fold(q, 0.25, 1.4);
    q.r("body", 0.1, 0, 0);
    q.p("body", 0, -0.28, 0);
    q.r("armL", -2.0, 0, 0.9);
    q.r("armR", -2.0, 0, -0.9);
    q.r("legL", 1.1, 0, 0.3);
    q.r("legR", 1.1, 0, -0.3);
  },
  wall(q, a) {
    HOPSCOTCH.run(q, a);
    q.p("body", 0, -0.1, 0);
  },
  // The one toy that likes a wall.
  cling(q, a) {
    HOPSCOTCH.fold(q, 0.85, 1.5);
    q.r("body", -1.15, 0, 0);
    q.p("body", 0, 0.08, 0.1);
    q.r("armL", -1.3, 0, 0.9);
    q.r("armR", -1.3, 0, -0.9);
    q.r("eyes", 0.7, sin(a.t * 3) * 0.4, 0);
    q.s("pouch", 1.2 + sin(a.t * 6) * 0.2, 1.2 + sin(a.t * 6) * 0.2, 1.2);
  },
  rail(q, a) {
    HOPSCOTCH.fold(q, 0.8, 0.6);
    q.r("body", -0.15, 0.85, a.w * 0.22);
    q.p("body", 0, -0.08, 0);
    q.r("eyes", 0, -0.4, 0);
    q.r("armL", 0, 0, 1.5 + a.w * 0.6);
    q.r("armR", 0, 0, -1.5 + a.w * 0.6);
  },
  fly(q, a) {
    HOPSCOTCH.fold(q, 0.1, 1.4);
    q.r("root", 0, a.tt * 5, 0);
    q.r("body", 0.1, 0, 0);
    q.r("armL", -0.4, 0, 1.8);
    q.r("armR", -0.4, 0, -1.8);
    q.r("legL", 0, 0, 0.7);
    q.r("legR", 0, 0, -0.7);
  },
  hit(q, a) {
    const w = sin(a.t * 24);
    HOPSCOTCH.fold(q, 0.4 + w * 0.2, 1.3);
    q.r("body", -1.3, 0, w * 0.1);
    q.r("armL", -1.6 + w * 0.5, 0, 0.8);
    q.r("armR", -1.6 - w * 0.5, 0, -0.8);
    q.r("eyes", 0, 0, w * 0.3);
    q.s("pouch", 1.5, 1.5, 1.4);
  },
  win(q, a) {
    const u = fract(a.b / 2), h = u < 0.6 ? sin((u / 0.6) * PI) : 0, p = u > 0.62 ? sin(((u - 0.62) / 0.38) * PI) : 0;
    HOPSCOTCH.fold(q, 1 - h * 0.9, 0.5);
    q.p("body", 0, -0.18 + h * 0.65, 0);
    q.r("body", -0.35, 0, 0);
    q.r("root", 0, floor(a.b / 2) * PI / 2 + ease(min(1, u / 0.6)) * PI / 2, 0);
    q.r("armL", 0.2 - h * 2.6, 0, 0.3);
    q.r("armR", 0.2 - h * 2.6, 0, -0.3);
    q.s("pouch", 1 + p * 1.1, 1 + p * 1.1, 1 + p);
  },
};

const REXLEY = {
  stride: 3.3,
  key: 1,
  heavy: true,
  bones: [
    ["body", "root", 0, 0.5, 0], ["head", "body", 0, 0.42, 0.14], ["eyes", "head", 0, 0.28, 0.1],
    ["jaw", "head", 0, 0.09, 0.02], ["armL", "body", 0.17, 0.2, 0.22], ["armR", "body", -0.17, 0.2, 0.22],
    ["legL", "body", 0.19, -0.02, -0.02], ["legR", "body", -0.19, -0.02, -0.02], ["shinL", "legL", 0, -0.22, 0.04],
    ["shinR", "legR", 0, -0.22, 0.04], ["tail", "body", 0, 0.0, -0.24], ["tail2", "tail", 0, 0, -0.26],
    ["tail3", "tail2", 0, 0, -0.24], ["key", "body", 0.0, 0.3, -0.26],
  ],
  make(m, on, c, d) {
    const hide = K.tin(c), pale = K.plain(0xffe9bd, 0.35), horn = K.lacquer(d);
    const plate = (x, y, z, s, rx) =>
      m.set(horn).at(x, y, z, () => m.cut([[-0.09, 0], [0.09, 0], [0.05, 0.13], [0, 0.19], [-0.05, 0.13]], 0.045), {
        ry: PI / 2,
        s,
        rz: rx,
      });
    on("body", () => {
      m.set(hide).at(0, 0.1, 0, () => m.ball(0.31, 26), { sy: 1.14, sz: 1.04 });
      m.at(0, 0.3, 0.08, () => m.ball(0.22, 20), { sy: 1.2 });
      m.set(pale).at(0, 0.08, 0.085, () => m.ball(0.26, 22), { sy: 1.24 });
      m.set(K.plain(0xe0b878, 0.5));
      for (let i = 0; i < 4; i += 1) {
        const y = -0.08 + i * 0.11, r = Math.sqrt(max(0, 1 - ((y - 0.08) / 0.325) ** 2)) * 0.262;
        m.at(0, y, 0.085, () => m.torus(r, 0.008, 14, 5, { arc: 2 }), { ry: -1 });
      }
      plate(0, 0.43, -0.15, 0.8, -0.35);
      m.set(BRASS);
      for (const k of [1, -1]) for (const y of [0.2, 0.02]) m.at(k * 0.29, y, -0.08, () => m.ball(0.018, 8));
    });
    on("head", () => {
      m.set(hide).at(0, 0.17, 0.0, () => m.ball(0.215, 22), { sy: 0.95 });
      m.at(0, 0.17, 0.19, () => m.box(0.31, 0.19, 0.4, { b: 0.085 }));
      m.at(0, 0.25, 0.3, () => m.ball(0.1, 14), { sy: 0.6 });
      m.set(BLACK);
      for (const k of [1, -1]) m.at(k * 0.06, 0.262, 0.375, () => m.ball(0.018, 8));
      m.set(WHITE);
      for (const k of [1, -1])
        for (let i = 0; i < 5; i += 1)
          m.at(k * 0.128, 0.075, 0.06 + i * 0.068, () => m.lathe([[0.02, 0], [0, -0.05]].reverse(), 6));
      for (const x of [-0.07, 0, 0.07]) m.at(x, 0.075, 0.372, () => m.lathe([[0, -0.05], [0.02, 0]], 6));
      plate(0, 0.33, -0.08, 0.72, -0.25);
      plate(0, 0.35, 0.06, 0.5, 0);
      for (const k of [1, -1]) cheek(m, k * 0.155, 0.15, 0.24, 0.04, k * 1.5);
    });
    on("jaw", () => {
      m.set(hide).at(0, -0.04, 0.17, () => m.box(0.27, 0.085, 0.36, { b: 0.035 }));
      m.set(K.plain(0xd83a4a, 0.3)).at(0, 0.006, 0.16, () => m.ball(0.09, 12), { sy: 0.25, sz: 1.6 });
      m.set(WHITE);
      for (const k of [1, -1])
        for (let i = 0; i < 4; i += 1) m.at(k * 0.11, 0, 0.08 + i * 0.07, () => m.lathe([[0.017, 0], [0, 0.04]], 6));
    });
    on("eyes", () => {
      for (const k of [1, -1]) {
        m.set(hide).at(k * 0.12, 0.02, 0.02, () => m.ball(0.075, 14));
        eye(m, k * 0.135, 0.03, 0.06, 0.056, { turn: k * 0.62, tall: 1.2 });
        m.set(K.tin(K.darker(c, 0.25))).at(k * 0.125, 0.088, 0.075, () => m.box(0.1, 0.022, 0.06, { b: 0.008 }), {
          rz: -k * 0.3,
          ry: k * 0.5,
        });
      }
    });
    for (const [n, k] of [["L", 1], ["R", -1]]) {
      on(`arm${n}`, () => {
        m.set(hide);
        rod(m, [0, 0, 0], [k * 0.02, -0.08, 0.05], 0.036);
        rod(m, [k * 0.02, -0.08, 0.05], [0, -0.09, 0.13], 0.03);
        m.set(WHITE);
        for (const j of [-1, 1]) m.at(j * 0.018, -0.09, 0.145, () => m.ball(0.02, 8), { sz: 1.6 });
      });
      on(`leg${n}`, () => m.set(hide).at(k * 0.01, -0.08, 0, () => m.ball(0.15, 18), { sy: 1.25, sx: 0.8 }));
      on(`shin${n}`, () => {
        m.set(hide);
        rod(m, [0, 0.02, 0], [0, -0.17, -0.02], 0.075, (u) => 1 - u * 0.2);
        m.at(0, -0.215, 0.05, () => m.box(0.2, 0.09, 0.28, { b: 0.04 }));
        m.set(WHITE);
        for (const j of [-1, 0, 1]) m.at(j * 0.062, -0.225, 0.19, () => m.ball(0.032, 8), { sz: 1.4 });
      });
    }
    on("tail", () => {
      m.set(hide).at(0, 0, 0.06, () => m.lathe([[0.2, 0], [0.17, 0.16], [0.135, 0.34]], 18), { rx: -PI / 2 });
      plate(0, 0.15, -0.1, 0.75, -0.2);
    });
    on("tail2", () => {
      m.set(hide).ball(0.135, 16);
      m.lathe([[0.135, 0], [0.088, 0.26]], 16);
      m.at(0, 0, 0, () => m.lathe([[0.135, 0], [0.088, 0.26]], 16), { rx: -PI / 2 });
      plate(0, 0.1, -0.12, 0.62, -0.15);
    });
    on("tail3", () => {
      m.set(hide).ball(0.088, 14);
      m.at(0, 0, 0, () => m.lathe([[0.088, 0], [0.04, 0.2], [0, 0.28]], 14), { rx: -PI / 2 });
      plate(0, 0.055, -0.08, 0.45, -0.15);
    });
    on("key", () => m.at(0, 0, 0, () => key(m, 1.0), { rx: 0.5 }));
  },
  always(q, a) {
    q.r("tail", a.ly * 0.5, a.lx * 0.9, 0);
    q.r("tail2", a.ly * 0.5, a.lx, 0);
    q.r("tail3", a.ly * 0.5, a.lx, 0);
    q.r("jaw", clamp(a.ly * 0.5, 0, 0.3), 0, 0);
  },
  idle(q, a) {
    const w = sin(a.t * 1.5), roar = ease(clamp(now(a.t, 6.5, 1.5) * 1.8, 0, 1));
    q.p("body", 0, w * 0.008, 0);
    q.r("body", 0.05 - roar * 0.2, w * 0.06, 0);
    q.r("head", 0.05 - roar * 0.5, w * 0.36 * (1 - roar) + roar * sin(a.t * 30) * 0.05, 0);
    q.r("jaw", 0.04 + roar * 0.7, 0, 0);
    q.r("tail", -0.12 - roar * 0.2, -w * 0.3, 0);
    q.r("tail2", 0.1, -w * 0.4, 0);
    q.r("tail3", 0.2, -sin(a.t * 1.5 - 0.6) * 0.5, 0);
    q.r("armL", sin(a.t * 7) * 0.15 - roar * 0.7, 0, roar * 0.4);
    q.r("armR", -sin(a.t * 7) * 0.15 - roar * 0.7, 0, -roar * 0.4);
  },
  // Everything on the shelf jumps when he goes by.
  run(q, a) {
    const st = abs(a.c);
    q.r("body", 0.3 + sin(a.ph * 2) * 0.05, a.s * 0.14, a.c * 0.13);
    q.p("body", a.c * 0.04, st * 0.13 - 0.02, 0);
    q.r("head", -0.24 - sin(a.ph * 2 + 0.6) * 0.14, -a.s * 0.14, -a.c * 0.1);
    q.r("jaw", 0.08 + st * 0.18, 0, 0);
    q.r("legL", -a.s * 1.1 - 0.15, 0, 0);
    q.r("legR", a.s * 1.1 - 0.15, 0, 0);
    q.r("shinL", max(0, -a.c) * 1.0 + 0.05, 0, 0);
    q.r("shinR", max(0, a.c) * 1.0 + 0.05, 0, 0);
    q.r("armL", sin(a.ph * 4) * 0.7, 0, 0);
    q.r("armR", -sin(a.ph * 4) * 0.7, 0, 0);
    q.r("tail", -0.2 + st * 0.1, -a.s * 0.38, 0);
    q.r("tail2", 0, -sin(a.ph - 0.7) * 0.42, 0);
    q.r("tail3", 0.1, -sin(a.ph - 1.4) * 0.5, 0);
  },
  air(q, a) {
    const f = clamp(-a.y, 0, 1), w = sin(a.t * 34);
    q.r("body", -0.1 + f * 0.25, 0, 0);
    q.r("head", -0.15 + f * 0.1, 0, 0);
    q.r("jaw", 0.15 + f * 0.5, 0, 0);
    q.r("armL", w * 0.9, 0, 0.6);
    q.r("armR", -w * 0.9, 0, -0.6);
    q.r("legL", -0.85 + f * 0.4, 0, 0.1);
    q.r("legR", 0.35 - f * 0.5, 0, -0.1);
    q.r("shinL", 0.7 - f * 0.5, 0, 0);
    q.r("shinR", 0.6 - f * 0.4, 0, 0);
    q.r("tail", 0.25 - f * 0.6, 0, 0);
  },
  // Follows its tail all the way round.
  flip(q, a, u) {
    const k = sin(u * PI);
    q.r("root", 0, -ease(u) * TAU, 0);
    q.r("tail", -0.35 * k, -0.7 * k, 0);
    q.r("tail2", 0, -0.5 * k, 0);
    q.r("tail3", 0, -0.5 * k, 0);
    q.r("head", 0, 0.6 * k, 0);
    q.r("jaw", 0.45 * k, 0, 0);
    q.r("legL", -0.3 * k, 0, 0.4 * k);
    q.r("legR", -0.3 * k, 0, -0.4 * k);
  },
  // Jaws first.
  dive(q, a) {
    const s = clamp(1 - a.tt * 5, 0, 1);
    q.r("body", 1.0, 0, 0);
    q.p("body", 0, -0.02, 0);
    q.r("head", -0.75, 0, 0);
    q.r("jaw", 0.15 + s * 0.8 + abs(sin(a.t * 14)) * 0.3, 0, 0);
    q.r("armL", -0.6, 0, 0.5);
    q.r("armR", -0.6, 0, -0.5);
    q.r("legL", 0.65, 0, 0.1);
    q.r("legR", 0.65, 0, -0.1);
    q.r("shinL", 0.5, 0, 0);
    q.r("shinR", 0.5, 0, 0);
    q.r("tail", -0.8, sin(a.t * 12) * 0.2, 0);
  },
  slide(q, a) {
    REXLEY.dive(q, a);
    q.p("body", 0, -0.24, 0);
    q.r("body", 0.2, 0, 0);
    q.r("head", -0.2, 0, 0);
  },
  wall(q, a) {
    REXLEY.run(q, a);
  },
  cling(q, a) {
    const w = sin(a.t * 18);
    q.r("body", -0.25, 0, 0);
    q.r("head", -0.5, sin(a.t * 5) * 0.4, 0);
    q.r("armL", -1.6 + w * 0.5, 0, 0.3);
    q.r("armR", -1.6 - w * 0.5, 0, -0.3);
    q.r("legL", -1.0 + w * 0.3, 0, 0.2);
    q.r("legR", -1.0 - w * 0.3, 0, -0.2);
    q.r("shinL", 0.4, 0, 0);
    q.r("shinR", 0.4, 0, 0);
    q.r("tail", 0.8, 0, 0);
    q.r("jaw", 0.3, 0, 0);
  },
  rail(q, a) {
    q.r("body", 0.1, 0.7, a.w * 0.2);
    q.p("body", 0, -0.06, 0);
    q.r("head", 0, -0.55, 0);
    q.r("armL", 0, 0, 1.4 + a.w);
    q.r("armR", 0, 0, -1.4 + a.w);
    q.r("legL", -0.55, 0, 0.3);
    q.r("shinL", 0.4, 0, 0);
    q.r("legR", 0.1, 0, -0.35);
    q.r("shinR", 0.3, 0, 0);
    q.r("tail", 0, -0.5 - a.w * 0.6, 0);
    q.r("tail2", 0, -0.3 - a.w * 0.6, 0);
    q.r("jaw", 0.2 + abs(a.w) * 0.3, 0, 0);
  },
  fly(q, a) {
    q.r("body", 0.75, 0, 0);
    q.r("head", -0.7, 0, 0);
    q.r("jaw", 0.7, 0, 0);
    q.r("armL", sin(a.t * 30) * 0.8, 0, 0.9);
    q.r("armR", -sin(a.t * 30) * 0.8, 0, -0.9);
    q.r("legL", 0.5, 0, 0.2);
    q.r("legR", 0.5, 0, -0.2);
    q.r("tail", -0.5, sin(a.t * 14) * 0.4, 0);
  },
  hit(q, a) {
    const w = sin(a.t * 18);
    q.r("body", -0.65, w * 0.2, 0);
    q.r("head", 0.2, w * 0.6, w * 0.25);
    q.r("jaw", 0.6, 0, 0);
    q.r("armL", w, 0, 0.9);
    q.r("armR", -w, 0, -0.9);
    q.r("legL", -0.6, 0, 0.2);
    q.r("legR", -0.4, 0, -0.2);
    q.r("tail", 0.3, w * 0.6, 0);
  },
  win(q, a) {
    const u = fract(a.b / 4) * 4, r = ease(clamp(min(u, 2 - u) * 2.4, 0, 1)), s = u > 2 ? sin((u - 2) * PI) : 0;
    q.r("body", -0.28 * r, 0, s * 0.12);
    q.r("head", -0.65 * r, r * sin(a.t * 34) * 0.06, 0);
    q.r("jaw", 0.1 + 0.85 * r, 0, 0);
    q.r("armL", -1.3 * r + s * 0.6, 0, 0.6 * r);
    q.r("armR", -1.3 * r - s * 0.6, 0, -0.6 * r);
    q.r("legL", -max(0, s) * 1.0, 0, 0);
    q.r("legR", -max(0, -s) * 1.0, 0, 0);
    q.r("shinL", max(0, s) * 0.7, 0, 0);
    q.r("shinR", max(0, -s) * 0.7, 0, 0);
    q.r("tail", -0.35 * r, s * 0.5, 0);
    q.r("tail2", -0.3 * r, s * 0.4, 0);
    q.p("body", 0, abs(s) * 0.04, 0);
  },
};

const DIZZY = {
  stride: 2.4,
  key: 0,
  spins: true,
  bones: [
    ["lean", "root", 0, 0, 0], ["spin", "lean", 0, 0, 0], ["knob", "spin", 0, 1.14, 0], ["face", "lean", 0, 0.76, 0],
    ["eyes", "face", 0, 0.03, 0.55], ["handL", "lean", 0.66, 0.66, 0.12], ["handR", "lean", -0.66, 0.66, 0.12],
  ],
  make(m, on, c, d) {
    on("spin", () => {
      m.set(STEEL).lathe([[0, 0], [0.028, 0.025], [0.05, 0.13], [0.08, 0.15]], 18);
      // Printed in wedges, so that you can see it go.
      const bands = [
        [[0.075, 0.14], [0.2, 0.27], [0.36, 0.44]], [[0.36, 0.44], [0.48, 0.58], [0.545, 0.7]],
        [[0.555, 0.72], [0.555, 0.8]], [[0.545, 0.82], [0.48, 0.93], [0.36, 1.02]],
        [[0.36, 1.02], [0.22, 1.09], [0.1, 1.13]],
      ];
      const paints = [[c, CREAM], [d, c], [0xffc65c, 0xffc65c], [c, CREAM], [CREAM, d]];
      bands.forEach((b, j) => {
        const n = [6, 12, 1, 12, 6][j];
        for (let i = 0; i < n; i += 1) {
          m.set(j === 2 ? GOLD : K.lacquer(paints[j][i % 2])).at(
            0, 0, 0, () => m.lathe(b, max(3, 36 / n), { arc: TAU / n }), { ry: (i / n) * TAU + j * 0.26 },
          );
        }
      });
      m.set(GOLD);
      for (const [r, y] of [[0.55, 0.71], [0.55, 0.81], [0.362, 1.02], [0.1, 1.135]])
        m.at(0, y, 0, () => m.torus(r, 0.014, 36, 6));
      for (let i = 0; i < 6; i += 1) {
        const q = (i / 6) * TAU + 0.3;
        m.set(GOLD).at(sin(q) * 0.43, 0.985, cos(q) * 0.43, () => m.cut(K.star(5, 0.055), 0.02), { ry: q, rx: -0.95 });
      }
    });
    on("knob", () => {
      m.set(STEEL).tube([[0, -0.02, 0], [0, 0.2, 0]], 0.03, 8);
      for (let i = 0; i < 6; i += 1) m.at(0, 0.01 + i * 0.03, 0, () => m.torus(0.031, 0.008, 12, 5), { rx: 0.25 });
      m.set(K.lacquer(d)).at(
        0, 0.27, 0, () => m.lathe([[0.03, -0.09], [0.085, -0.05], [0.1, 0.01], [0.07, 0.07], [0, 0.09]], 20),
      );
    });
    // The face floats, and lets the rest go round behind it.
    on("face", () => {
      m.set(K.plain(0xfff3dc, 0.25)).at(
        0, 0, 0,
        () => m.lathe([[0.49, -0.2], [0.56, -0.08], [0.585, 0.02], [0.565, 0.12], [0.5, 0.19]], 22, { arc: 1.75 }), {
          ry: -0.875,
        },
      );
      m.set(GOLD);
      for (const [r, y] of [[0.492, -0.2], [0.502, 0.19]])
        m.at(0, y, 0, () => m.torus(r, 0.017, 22, 6, { arc: 1.75 }), { ry: -0.875 });
      for (const k of [1, -1])
        m.tube(
          [[0.492, -0.2], [0.562, -0.08], [0.587, 0.02], [0.567, 0.12], [0.502, 0.19]].map((
            [r, y],
          ) => [sin(k * 0.875) * r, y, cos(0.875) * r]),
          0.017, 6,
        );
      smile(m, -0.115, 0.565, 0.1, 0.04, 0.014);
      for (const k of [1, -1]) cheek(m, k * 0.225, -0.05, 0.525, 0.05, k * 0.45);
    });
    on("eyes", () => {
      for (const k of [1, -1]) eye(m, k * 0.105, 0.02, 0.022, 0.062, { turn: k * 0.2, tall: 1.4 });
    });
    for (const [n, k] of [["L", 1], ["R", -1]])
      on(`hand${n}`, () => {
        m.set(WHITE).ball(0.085, 14);
        for (const j of [-1, 0, 1]) m.at(k * 0.012, -0.075, j * 0.045, () => m.ball(0.036, 10), { sy: 1.4 });
        m.at(-k * 0.05, -0.01, 0.075, () => m.ball(0.034, 10), { sz: 1.3 });
        m.set(K.lacquer(d)).at(0, 0.075, 0, () => m.cyl(0.07, 0.05, 16));
        m.set(GOLD).at(0, 0.055, 0, () => m.torus(0.068, 0.012, 14, 6));
      });
  },
  always(q, a) {
    q.r("spin", 0, a.whirl, 0);
    q.p("handL", -a.lx * 0.5, -a.ly * 0.35, a.lz * 0.4);
    q.p("handR", -a.lx * 0.5, -a.ly * 0.35, a.lz * 0.4);
  },
  // It must keep moving: left alone, it starts to go.
  idle(q, a) {
    const k = 0.07 + clamp(a.still * 0.05, 0, 0.2), w = a.t * 4.2;
    q.r("lean", cos(w) * k, 0, sin(w) * k);
    q.r("face", 0, sin(a.t * 0.8) * 0.35, 0);
    q.p("handL", sin(w) * 0.03, sin(a.t * 3) * 0.03 + k * 0.6, 0);
    q.p("handR", sin(w) * 0.03, -sin(a.t * 3) * 0.03 + k * 0.6, 0);
    q.r("handL", 0, 0, 0.4 + k * 2);
    q.r("handR", 0, 0, -0.4 - k * 2);
  },
  run(q, a) {
    q.r("lean", 0.42 + a.s * 0.05, 0, a.c * 0.1);
    q.p("lean", 0, abs(a.s) * 0.04, 0);
    q.r("face", -0.2, 0, 0);
    q.p("handL", -0.06, 0.04 + a.s * 0.12, a.s * 0.32);
    q.p("handR", 0.06, 0.04 - a.s * 0.12, -a.s * 0.32);
    q.r("handL", -1.3 - a.s * 0.5, 0, 0.2);
    q.r("handR", -1.3 + a.s * 0.5, 0, -0.2);
  },
  air(q, a) {
    const f = clamp(-a.y, 0, 1);
    q.r("lean", 0.12 + sin(a.t * 9) * 0.08, 0, cos(a.t * 9) * 0.08);
    q.p("handL", 0.05, 0.3 + f * 0.2, 0);
    q.p("handR", -0.05, 0.3 + f * 0.2, 0);
    q.r("handL", 0, 0, 2.4 + sin(a.t * 22) * 0.4 * f);
    q.r("handR", 0, 0, -2.4 + sin(a.t * 22) * 0.4 * f);
  },
  // One good push on the plunger.
  flip(q, a, u) {
    const d = u < 0.3 ? ease(u / 0.3) : 1 - ease((u - 0.3) / 0.7);
    q.p("knob", 0, -0.17 * d, 0);
    q.s("spin", 1 + d * 0.12, 1 - d * 0.14, 1 + d * 0.12);
    q.p("handL", -0.62 * d, 0.62 * d, -0.1 * d);
    q.p("handR", 0.62 * d, 0.7 * d, -0.1 * d);
    q.r("handL", 0, 0, -0.8 * d);
    q.r("handR", 0, 0, 0.8 * d);
  },
  // A drill.
  dive(q, a) {
    q.r("lean", 1.38, 0, sin(a.t * 20) * 0.04);
    q.p("lean", 0, 0.42, -0.55);
    q.r("face", -0.55, 0, 0);
    q.p("handL", -0.1, 0.55, 0);
    q.p("handR", 0.1, 0.55, 0);
    q.r("handL", 0, 0, 2.9);
    q.r("handR", 0, 0, -2.9);
  },
  slide(q, a) {
    q.r("lean", 1.2, 0, sin(a.t * 16) * 0.12);
    q.p("lean", 0, 0.12, -0.45);
    q.r("face", -0.4, 0, 0);
    q.p("handL", 0.05, -0.1, 0.1);
    q.p("handR", -0.05, -0.1, 0.1);
    q.r("handL", 0, 0, 1.4);
    q.r("handR", 0, 0, -1.4);
  },
  wall(q, a) {
    DIZZY.run(q, a);
  },
  cling(q, a) {
    q.r("lean", -0.12 + sin(a.t * 13) * 0.04, 0, sin(a.t * 11) * 0.06);
    q.p("handL", -0.18, 0.55, 0.3);
    q.p("handR", 0.18, 0.55, 0.3);
    q.r("handL", -2.8, 0, 0);
    q.r("handR", -2.8, 0, 0);
    q.r("face", 0, sin(a.t * 5) * 0.5, 0);
  },
  rail(q, a) {
    q.r("lean", cos(a.t * 6) * 0.14 + 0.1, 0, sin(a.t * 6) * 0.14 + a.w * 0.22);
    q.p("handL", 0.16, 0.1 + a.w * 0.2, 0);
    q.p("handR", -0.16, 0.1 - a.w * 0.2, 0);
    q.r("handL", 0, 0, 1.6);
    q.r("handR", 0, 0, -1.6);
  },
  fly(q, a) {
    q.r("lean", sin(a.t * 7) * 0.4 + 0.3, 0, cos(a.t * 7) * 0.4);
    q.p("handL", 0.1, 0.4, 0);
    q.p("handR", -0.1, 0.4, 0);
    q.r("handL", 0, 0, 2.6);
    q.r("handR", 0, 0, -2.6);
  },
  hit(q, a) {
    const w = a.t * 11;
    q.r("lean", cos(w) * 0.55, 0, sin(w) * 0.55);
    q.r("face", 0, sin(a.t * 8), 0);
    q.r("eyes", 0, 0, a.t * 12);
    q.p("handL", sin(a.t * 21) * 0.12, 0.35, 0);
    q.p("handR", sin(a.t * 19) * 0.12, 0.35, 0);
    q.r("handL", 0, 0, 2.2);
    q.r("handR", 0, 0, -2.2);
  },
  win(q, a) {
    const w = a.b * PI / 2, s = sin(a.b * PI);
    q.p("lean", sin(w) * 0.16, abs(s) * 0.12, cos(w) * 0.16);
    q.r("lean", cos(w) * 0.12, 0, -sin(w) * 0.12);
    q.p("knob", 0, -max(0, s) * 0.15, 0);
    q.p("handL", 0, 0.45 + s * 0.14, 0);
    q.p("handR", 0, 0.45 - s * 0.14, 0);
    q.r("handL", 0, 0, 2.6 + s * 0.5);
    q.r("handR", 0, 0, -2.6 + s * 0.5);
  },
};

const CAST = [PIP, BOLT, MAJOR, ODETTE, CLANG, JACK, PUDDLE, HOPSCOTCH, REXLEY, DIZZY];
// The paint each one leaves the factory in.
export const FACTORY = [5, 0, 0, 8, 3, 6, 2, 3, 4, 7];

// ---- putting one together --------------------------------------------------------------

const shapes = new Map();
function shapeOf(kind, paint) {
  const at = `${kind}|${paint}`;
  if (!shapes.has(at)) {
    const toy = CAST[kind];
    const ids = {};
    toy.bones.forEach(([name], i) => {
      ids[name] = i + 1;
    });
    const m = new K.Mold(8192);
    m.fine = 5;
    toy.make(
      m, (name, fn) => {
        if (ids[name] === undefined) throw new Error(`no joint ${name}`);
        m.bone = ids[name];
        fn();
      },
      PAINTS[paint], SECOND[paint],
    );
    shapes.set(at, m.build({ bones: true }));
  }
  return shapes.get(at);
}

const NAMES = {
  [ST.AIR]: "air",
  [ST.DIVE]: "dive",
  [ST.SLIDE]: "slide",
  [ST.WALL]: "wall",
  [ST.CLING]: "cling",
  [ST.CLIMB]: "cling",
  [ST.RAIL]: "rail",
  [ST.FLY]: "fly",
  [ST.HIT]: "hit",
  [ST.GONE]: "air",
  [ST.WIN]: "win",
  [ST.FLAT]: "hit",
};

const STATES = ["idle", "run", "air", "dive", "slide", "wall", "cling", "rail", "fly", "hit", "win"];
const Q1 = new THREE.Quaternion(),
  Q2 = new THREE.Quaternion(),
  UP = new THREE.Vector3(0, 1, 0),
  N = new THREE.Vector3(),
  E = new THREE.Euler(0, 0, 0, "YXZ");
// A weight on a spring. Returns where it is now.
const swing = (s, to, k, c, dt) => {
  s.v += ((to - s.x) * k - s.v * c) * dt;
  s.x += s.v * dt;
  return s.x;
};

export class Puppet {
  constructor(kind, paint, material) {
    this.kind = kind;
    this.toy = CAST[kind];
    this.paint = paint;
    const root = new THREE.Bone();
    this.root = root;
    root.rotation.order = "YXZ";
    this.bones = [root];
    this.at = { root: { bone: root, home: [0, 0, 0], r: [0, 0, 0], p: [0, 0, 0], s: [0, 0, 0] } };
    for (const [name, parent, x, y, z] of this.toy.bones) {
      const bone = new THREE.Bone();
      this.at[parent].bone.add(bone);
      this.bones.push(bone);
      this.at[name] = { bone, home: [x, y, z], r: [0, 0, 0], p: [0, 0, 0], s: [0, 0, 0] };
    }
    this.joints = Object.values(this.at);
    this.mesh = new THREE.SkinnedMesh(shapeOf(kind, paint), material);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.add(root);
    this.mesh.bind(new THREE.Skeleton(this.bones, this.bones.map(() => new THREE.Matrix4())), new THREE.Matrix4());
    this.w = Object.fromEntries(STATES.map((s) => [s, s === "idle" ? 1 : 0]));
    this.a = {
      t: Math.random() * 40,
      ph: 0,
      s: 0,
      c: 1,
      v: 0,
      y: 0,
      b: 0,
      w: 0,
      tt: 0,
      lx: 0,
      ly: 0,
      lz: 0,
      whirl: 0,
      slow: 0,
      still: 0,
    };
    this.lag = {
      x: { x: 0, v: 0 },
      y: { x: 0, v: 0 },
      z: { x: 0, v: 0 },
      sq: { x: 0, v: 0 },
      w: { x: 0, v: 0 },
      roll: { x: 0, v: 0 },
    };
    this.flip = 1;
    this.kick = 1;
    this.pop = 0;
    this.turn = 0;
    this.yaw = 0;
    this.key = 0;
    this.blink = 1;
    this.size = 1;
    this.px = this.pz = 0;
    this.up = new THREE.Vector3(0, 1, 0);
  }

  // The three things a movement can do to a joint, by as much as that movement counts for.
  r(name, x, y, z) {
    const j = this.at[name].r, w = this.k;
    j[0] += x * w;
    j[1] += y * w;
    j[2] += z * w;
  }
  p(name, x, y, z) {
    const j = this.at[name].p, w = this.k;
    j[0] += x * w;
    j[1] += y * w;
    j[2] += z * w;
  }
  s(name, x, y, z) {
    const j = this.at[name].s, w = this.k;
    j[0] += (x - 1) * w;
    j[1] += (y - 1) * w;
    j[2] += (z - 1) * w;
  }

  // `o` is where the toy is and what it is doing: x y z, vx vy vz over the ground, yaw, st, tt,
  // ev, and the slope underfoot. `beat` counts the beats of the room.
  update(dt, o, beat = 0) {
    const { a, w, lag, toy } = this;
    dt = min(dt, 0.05);
    const fresh = this.mesh.visible && this.seen;
    this.seen = true;
    a.t += dt;
    a.b = beat;
    a.tt = o.tt;
    const speed = Math.hypot(o.vx, o.vz), v = speed / 9.2;
    a.v += (v - a.v) * (1 - exp(-dt * 14));
    a.y = clamp(o.vy / 11, -1.4, 1.4);
    a.still = v < 0.05 && o.st === ST.RUN ? a.still + dt : 0;

    // What it is doing, blended over about a tenth of a second.
    let state = NAMES[o.st] || (a.v > 0.06 ? "run" : "idle");
    const quick = 1 - exp(-dt * (state === "dive" || state === "hit" ? 26 : 17));
    let sum = 0;
    for (const s of STATES) {
      const goal = state === "run" || state === "idle"
        ? (s === "run" ? clamp(a.v * 2.4 - 0.1, 0, 1) : s === "idle" ? 1 - clamp(a.v * 2.4 - 0.1, 0, 1) : 0)
        : s === state
        ? 1
        : 0;
      w[s] = fresh ? w[s] + (goal - w[s]) * quick : goal;
      if (w[s] < 0.004) w[s] = 0;
      sum += w[s];
    }

    // The stride goes by the ground covered, so that feet do not skate.
    const was = a.ph;
    a.ph += (speed * dt / toy.stride) * TAU * (0.72 + 0.28 * min(1, 1 / (v + 0.2)));
    this.step = floor(a.ph / PI) !== floor(was / PI) && w.run > 0.5;
    a.s = sin(a.ph);
    a.c = cos(a.ph);

    // Things that hang loose follow a little later.
    const sy = sin(o.yaw), cy = cos(o.yaw);
    const side = o.vx * cy - o.vz * sy, ahead = o.vx * sy + o.vz * cy;
    let d = (o.yaw - this.yaw) % TAU;
    if (d > PI) d -= TAU;
    if (d < -PI) d += TAU;
    this.yaw = o.yaw;
    const rate = fresh && dt > 0 ? clamp(d / dt, -9, 9) : 0;
    this.turn += (rate - this.turn) * (1 - exp(-dt * 9));
    if (!fresh) {
      this.px = side;
      this.pz = ahead;
    }
    const push = dt > 0 ? clamp((ahead - this.pz) / dt / 60, -1, 1) : 0;
    this.px = side;
    this.pz = ahead;
    a.lx = clamp(swing(lag.x, clamp(this.turn * 0.09 * min(1, a.v + 0.3), -0.5, 0.5), 150, 13, dt), -0.8, 0.8);
    a.lz = clamp(swing(lag.z, -push * 0.7, 170, 14, dt), -0.7, 0.7);
    a.ly = clamp(swing(lag.y, clamp(-o.vy * 0.045, -0.7, 0.8), 190, 15, dt), -0.8, 1);
    a.w = swing(lag.w, sin(a.t * 3.1) * 0.5 + sin(a.t * 7.3) * 0.25, 60, 9, dt);
    a.whirl += dt * (9 + a.v * 13 + (o.st === ST.WIN ? 14 : 0) + (this.flip < 1 ? 22 : 0) - w.hit * 9);
    a.slow += dt * w.idle;

    const ev = o.ev || 0;
    if (ev & EV.SPRING) {
      this.flip = 0;
      lag.sq.v += 5;
    }
    if (ev & EV.KICK) {
      this.kick = 0;
      lag.sq.v += 3;
    }
    if (ev & EV.JUMP) lag.sq.v += 4.4;
    if (ev & EV.BOUNCE) lag.sq.v += 7;
    if (ev & EV.LAND) lag.sq.v -= clamp((o.hit || 8) * 0.42, 1.5, 8);
    if (ev & EV.HIT) lag.sq.v -= 5;
    if (ev & (EV.LAND | EV.DIVE | EV.HIT | EV.RAIL | EV.FLY)) this.flip = 1;
    if (ev & EV.BACK) this.pop = 0;
    this.flip = min(1, this.flip + dt / 0.46);
    this.kick = min(1, this.kick + dt / 0.34);
    this.pop = min(1, this.pop + dt / 0.34);

    for (const j of this.joints) {
      j.r.fill(0);
      j.p.fill(0);
      j.s.fill(0);
    }
    for (const s of STATES)
      if (w[s]) {
        this.k = w[s] / sum;
        toy[s](this, a);
      }
    this.k = 1;
    toy.always(this, a);
    if (this.flip < 1) toy.flip(this, a, this.flip);

    // Wound up, and running down.
    this.key += dt * (1.2 + a.v * 15 + (o.over > 0 ? 14 : 0));
    if (toy.key || toy.crank) this.r("key", toy.crank ? -this.key * 0.6 : 0, 0, toy.crank ? 0 : -this.key);
    if (this.at.eyes) {
      const b = fract(a.t / 3.7);
      this.s("eyes", 1, b < 0.035 || (b > 0.075 && b < 0.1) || w.hit > 0.7 ? 0.14 : 1, 1);
    }

    const sq = clamp(swing(lag.sq, 0, 420, 21, dt), -0.34, 0.3);
    const flat = o.st === ST.FLAT ? 0.1 : 1;
    let size = this.size * (this.pop < 1 ? 1 + 2.2 * (this.pop - 1) ** 3 + 1.2 * (this.pop - 1) ** 2 : 1);
    if (o.st === ST.GONE) size *= clamp(1 - o.tt * 2, 0.001, 1);
    size = max(0.001, size);
    const { bone, r, p } = this.at.root;
    // Leans into a corner, and to the slope it stands on.
    const roll = clamp(
      swing(lag.roll, clamp(-this.turn * 0.075 * min(1, a.v), -0.42, 0.42) * (1 - w.wall), 130, 17, dt), -0.5, 0.5,
    );
    N.set(o.ux || 0, o.uy ?? 1, o.uz || 0);
    if (o.st !== ST.RUN && o.st !== ST.SLIDE) N.set(0, 1, 0);
    this.up.lerp(N, 1 - exp(-dt * 14)).normalize();
    Q1.setFromUnitVectors(UP, this.up);
    let tilt = 0;
    if (w.wall > 0 && o.wx !== undefined) tilt = (o.wx * cy - o.wz * sy) * -0.42 * w.wall;
    E.set(0, o.yaw, 0);
    bone.quaternion.copy(Q1).multiply(Q2.setFromEuler(E));
    // A half turn off a wall, taken as a spin.
    const spin = this.kick < 1 ? (ease(this.kick) - 1) * PI : 0;
    // Turns are about the middle of the toy rather than its feet.
    const mid = 0.62;
    E.set(r[0], r[1] + spin, r[2] + roll + tilt);
    Q2.setFromEuler(E);
    N.set(0, -mid, 0).applyQuaternion(Q2).add(UP.clone().multiplyScalar(mid));
    if (abs(r[0]) + abs(r[2]) < 0.001) N.set(0, 0, 0);
    N.x += p[0];
    N.y += p[1];
    N.z += p[2];
    N.multiplyScalar(size).applyQuaternion(bone.quaternion);
    bone.position.set(o.x + N.x, o.y + N.y, o.z + N.z);
    bone.quaternion.multiply(Q2);
    bone.scale.set(
      size * (1 - sq * 0.5) * (flat < 1 ? 1.35 : 1), size * (1 + sq) * flat,
      size * (1 - sq * 0.5) * (flat < 1 ? 1.35 : 1),
    );

    for (let i = 1; i < this.joints.length; i += 1) {
      const j = this.joints[i], b = j.bone;
      b.position.set(j.home[0] + j.p[0], j.home[1] + j.p[1], j.home[2] + j.p[2]);
      b.rotation.set(j.r[0], j.r[1], j.r[2]);
      b.scale.set(max(0.02, 1 + j.s[0]), max(0.02, 1 + j.s[1]), max(0.02, 1 + j.s[2]));
    }
  }

  // Where a joint is in the world.
  where(name, out) {
    return this.at[name].bone.getWorldPosition(out);
  }

  dispose() {
    this.mesh.skeleton.dispose();
  }
}
