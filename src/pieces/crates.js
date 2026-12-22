// Things to stand on that are square: what a step, a block, a plank or a book turns into in each of
// the rooms. Every one is drawn to the size it is given, round its own middle, and has a lighter
// edge along the top. costumes.js says which room wears which.

import * as K from "../render/mold.js";
import { PIC } from "../render/paint.js";
import { CREAM, DARK, INK, bulbs, rod, slab } from "./pieces.js";

const TAU = Math.PI * 2;
export const hue = (L, i) => L.hex.a[((i % L.hex.a.length) + L.hex.a.length) % L.hex.a.length];
export const wet = (c) => K.paintOf(c, { rough: 0.08 });
export const card = (c) => K.plain(c, 0.95);
// Anything but red, which is kept for what hurts.
export const calm = (L, i) => {
  const c = hue(L, i);
  return ((c >> 16) & 255) > 190 && ((c >> 8) & 255) < 110 && (c & 255) < 110 ? hue(L, i + 1) : c;
};

// Once for each side of a box, which `fn` is told the distance to and half the width of.
export const sides = (m, s, fn) => {
  for (let e = 0; e < 4; e += 1)
    m.at(0, 0, 0, () => fn(e % 2 ? s.hx : s.hz, e % 2 ? s.hz : s.hx, e), { ry: (e * Math.PI) / 2 });
};

export const corners = (x, z, fn) => {
  for (const a of [1, -1]) for (const b of [1, -1]) fn(a * x, b * z, a, b);
};
// So many of something in a ring, each facing outwards.
export const ring = (m, n, r, y, fn, turn = 0) => {
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * TAU + turn;
    m.at(Math.sin(a) * r, y, Math.cos(a) * r, () => fn(i), { ry: a });
  }
};
// Pictures on top are the right way up for whoever is running at them.
export const mark = (m, r, y, cell) => m.at(0, y, 0, () => m.stamp(r, cell, { turn: Math.PI, seg: 22 }));
export const sign = (m, w, y, cell, x = 0, z = 0) => m.at(x, y, z, () => m.print(w, w, cell), { ry: Math.PI });
// The same on the side that faces them.
const poster = (m, s, w, cell, y = 0, x = 0, crop = 1) =>
  m.at(x, y, -s.hz, () => m.at(0, 0.004, 0, () => m.print(w, w, cell, { crop }), { ry: Math.PI }), {
    rx: -Math.PI / 2,
  });
// A word, a letter at a time, starting on their left.
const word = (m, s, w, text, step = w, y = 0) =>
  [...text].forEach((c, i) =>
    poster(m, s, w, PIC.letter(c.charCodeAt(0) - 65), y, ((text.length - 1) / 2 - i) * step, Math.min(1, step / w))
  );

// A box with sloping sides and nothing at either end.
export function taper(m, [a, c], [b, d], y0, y1) {
  for (let e = 0; e < 4; e += 1)
    m.at(0, 0, 0, () => {
      const [w0, d0, w1, d1] = e % 2 ? [c, a, d, b] : [a, c, b, d];
      m.quad(
        ...[[-w0, y0, d0], [w0, y0, d0], [w1, y1, d1], [-w1, y1, d1]].map((p) =>
          m.vert(...p, 0, (d0 - d1) / (y1 - y0), 1)
        ),
      );
    }, { ry: (e * Math.PI) / 2 });
}

// Light strips along the four top edges.
const rim = (m, x, y, z, w, h = w) => {
  for (const k of [1, -1]) {
    m.at(0, y - h / 2, k * (z - w / 2), () => m.box(x * 2, h, w, { b: w * 0.3 }));
    m.at(k * (x - w / 2), y - h / 2, 0, () => m.box(w, h, z * 2 - w * 2 + 0.02, { b: w * 0.3 }));
  }
};
// Little white stitches round the top.
const stitches = (m, x, y, z, long = 0.24) => {
  for (const k of [1, -1]) {
    const n = Math.max(2, Math.round(x / long)), q = Math.max(2, Math.round(z / long));
    for (let i = 0; i < n; i += 1)
      m.at(((i + 0.5) / n * 2 - 1) * x, y, k * z, () => m.box(long, 0.025, 0.055, { b: 0 }));
    for (let i = 0; i < q; i += 1)
      m.at(k * x, y, ((i + 0.5) / q * 2 - 1) * z, () => m.box(0.055, 0.025, long, { b: 0 }));
  }
};

export const CRATES = {
  // ---- the Music Box
  jewelbox(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    m.set(L.wood).at(0, -0.08, 0, () => m.box(x * 2 - 0.14, y * 2 - 0.16, z * 2 - 0.14, { b: 0.06 }));
    m.set(L.trim).at(0, y - 0.12, 0, () => m.box(x * 2, 0.2, z * 2, { b: 0.06 }));
    m.at(0, -y + 0.07, 0, () => m.box(x * 2 + 0.04, 0.16, z * 2 + 0.04, { b: 0.05 }));
    corners(x - 0.1, z - 0.1, (a, b) => m.at(a, -y - 0.06, b, () => m.ball(0.16, 9)));
    m.set(s.tint % 2 ? L.top : L.top2).at(0, y - 0.03, 0, () => m.box(x * 2 - 0.32, 0.12, z * 2 - 0.32, { b: 0.05 }));
    m.set(L.trim);
    corners(x * 0.44, z * 0.42, (a, b) => m.at(a, y + 0.03, b, () => m.ball(0.06, 7, { sy: 0.5 })));
    sides(
      m, s,
      (d, w, e) => m.set(K.glass(hue(L, s.id + e))).at(0, -0.04, d - 0.05, () => m.ball(Math.min(0.17, y * 0.4), 8)),
    );
  },
  inlay(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    m.set(L.wood).box(x * 2 - 0.06, y * 2, z * 2, { b: 0.07, grain: "z" });
    m.set(L.trim);
    for (const k of [1, -1]) {
      m.at(k * (x - 0.07), 0.01, 0, () => m.box(0.16, y * 2, z * 2 + 0.03, { b: 0.05, grain: "z" }));
      m.at(0, 0.01, k * (z - 0.07), () => m.box(x * 2, y * 2, 0.16, { b: 0.05 }));
    }
    m.set(K.inked(0x7a2c38, 0xffd27a, 0.3, 0.2));
    const n = Math.max(2, Math.round(z / Math.max(0.9, x * 0.8)));
    for (let i = 0; i < n; i += 1)
      sign(m, x * 1.25, y, [PIC.note, PIC.heart, PIC.flower][(i + s.id) % 3], 0, ((i + 0.5) / n * 2 - 1) * z);
  },

  // ---- the Clock Tower
  ashlar(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    m.set(L.top2).at(0, -0.06, 0, () => m.box(x * 2 - 0.1, y * 2 - 0.12, z * 2 - 0.1, { b: 0.12 }));
    m.set(L.top).at(0, y - 0.1, 0, () => m.box(x * 2, 0.2, z * 2, { b: 0.07, grain: "z" }));
    m.set(L.gold);
    corners(x - 0.13, z - 0.13, (a, b) => m.at(a, y - 0.15, b, () => m.box(0.32, 0.34, 0.32, { b: 0.06 })));
    m.set(K.inked(L.hex.top, K.darker(L.hex.top, 0.55), 0.8));
    m.at(0, y, 0, () => m.print(z * 1.5, z * 1.5, PIC.number((s.id % 12) + 1)), { ry: Math.PI });
  },
  clockhand(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    m.set(L.gold).box(x * 2, y * 2, z * 2, { b: 0.08, grain: "z" });
    m.set(L.body).at(0, y - 0.02, 0, () => m.box(x * 2 - 0.3, 0.06, z * 2 - 0.3, { b: 0.02, grain: "z" }));
    m.set(L.top);
    const n = Math.round(z / 0.8);
    for (let i = 0; i < n; i += 1)
      m.at(
        0, y + 0.012, ((i + 0.5) / n * 2 - 1) * (z - 0.3),
        () => m.cut([[-x * 0.7, 0], [0, -0.3], [x * 0.7, 0], [0, 0.3]], 0.04, { b: 0.01 }), { rx: Math.PI / 2 },
      );
    m.set(K.steel);
    for (const k of [1, -1]) m.at(0, -y - 0.1, k * z * 0.6, () => m.cyl(x * 0.5, 0.24, 14));
  },

  // ---- the Nursery
  brick(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, c = calm(L, s.tint * 2 + s.id);
    m.set(K.plain(c, 0.26)).box(x * 2, y * 2, z * 2, { b: 0.06 });
    m.set(K.plain(K.lighter(c, 0.55), 0.3)).at(
      0, y - 0.09, 0, () => m.box(x * 2 + 0.03, 0.1, z * 2 + 0.03, { b: 0.03 }),
    );
    m.set(K.plain(K.lighter(c, 0.18), 0.26));
    const n = Math.max(2, Math.round((x * 2) / 0.72)), q = Math.max(2, Math.round((z * 2) / 0.72));
    for (let i = 0; i < n; i += 1)
      for (let j = 0; j < q; j += 1)
        m.at(
          ((i + 0.5) / n * 2 - 1) * x, y + 0.02, ((j + 0.5) / q * 2 - 1) * z, () => m.cyl(0.22, 0.14, 10, { b: 0.035 }),
        );
  },
  crayon(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, c = calm(L, s.tint + s.id);
    m.set(K.plain(c, 0.5)).at(0, 0, 0.2, () => m.box(x * 1.8, y * 1.9, z * 2 - 0.4, { b: 0.16, grain: "z" }));
    m.set(K.plain(K.lighter(c, 0.6), 0.8)).at(
      0, 0, -0.15, () => m.box(x * 2, y * 2, z * 2 - 1.1, { b: 0.15, grain: "z" }),
    );
    m.set(K.plain(INK, 0.7));
    for (const k of [1, -1])
      m.at(0, 0, k * (z - 0.95) - 0.15, () => m.box(x * 2 + 0.02, y * 2 + 0.02, 0.14, { b: 0.05 }));
    m.set(K.inked(K.lighter(c, 0.6), INK, 0.8));
    const d = Math.min(x * 1.4, (z * 2 - 2.4) / 6);
    [2, 17, 0, 24, 14, 13].forEach((c, i) =>
      m.at(0, y, (i - 2.5) * d - 0.15, () => m.print(d * 1.1, d * 1.1, PIC.letter(c), { crop: 0.9 }), {
        ry: -Math.PI / 2,
      })
    );
    m.set(K.plain(c, 0.5)).at(0, 0, z, () => m.lathe([[x * 0.86, 0], [x * 0.4, 0.62], [0, 0.66]], 10), {
      rx: Math.PI / 2,
      sz: (y / x) * 1.05,
    });
  },

  // ---- the Snow Globe
  gift(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, c = calm(L, s.tint + s.id), r = [0xfff4e0, 0xffd27a, 0xd6323a][s.id % 3];
    const wrap = s.id % 2 ? K.dots(c, K.lighter(c, 0.55), 0.8, 0.3) : K.checks(c, K.darker(c, 0.18), 0.55, 0.3);
    m.set(wrap).at(0, -0.12, 0, () => m.box(x * 2 - 0.14, y * 2 - 0.24, z * 2 - 0.14, { b: 0.05 }));
    m.set(K.plain(K.lighter(c, 0.72), 0.35)).at(0, y - 0.16, 0, () => m.box(x * 2, 0.32, z * 2, { b: 0.06 }));
    m.set(wrap).at(0, y - 0.01, 0, () => m.box(x * 2 - 0.4, 0.04, z * 2 - 0.4, { b: 0.015 }));
    m.set(K.lacquer(r));
    m.box(0.36, y * 2 + 0.07, z * 2 + 0.05, { b: 0.03 });
    m.box(x * 2 + 0.05, y * 2 + 0.06, 0.36, { b: 0.03 });
    for (const k of [1, -1])
      m.at(k * 0.24, y - 0.16, -z - 0.1, () => m.torus(0.2, 0.075, 14, 6), { rx: Math.PI / 2, rz: 0 });
    m.at(0, y - 0.16, -z - 0.12, () => m.ball(0.12, 9));
  },
  ski(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, c = calm(L, s.tint * 2 + s.id);
    const n = x > 1 ? 2 : 1, w = (x * 2 - (n - 1) * 0.16) / n;
    for (let i = 0; i < n; i += 1)
      m.at((i - (n - 1) / 2) * (w + 0.16), 0, 0, () => {
        m.set(K.lacquer(c)).box(w, y * 2, z * 2 - 0.3, { b: 0.08, grain: "z" });
        m.set(K.plain(0xffffff, 0.3));
        for (const k of [1, -1])
          m.at(k * (w / 2 - 0.1), y + 0.004, 0, () => m.box(0.13, 0.03, z * 2 - 0.5, { b: 0.01, grain: "z" }));
        m.set(K.inked(c, 0xffffff, 0.2));
        for (const k of [1, -1]) sign(m, w * 0.62, y, PIC.flake, 0, k * z * 0.55);
        m.set(L.gold).at(0, y - 0.02, 0, () => m.box(w * 0.66, 0.09, 1.2, { b: 0.03 }));
        // The tip turns up.
        m.set(K.lacquer(c)).tube(
          [[0, 0, z - 0.3], [0, 0.05, z + 0.15], [0, 0.32, z + 0.6], [0, 0.62, z + 0.74]].map(([a, b, d]) => [a, b, d]),
          0.16, 8, { taper: (u) => 1.25 - u * 0.5 },
        );
      });
  },

  // ---- the Carousel
  podium(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, c = calm(L, s.tint * 3 + 1);
    slab(m, L, x * 2, y * 2, z * 2, { body: K.lacquer(c), trim: L.gold, top: s.tint % 2 ? L.top : L.top2, lip: 0.2 });
    m.set(L.gold);
    sides(m, s, (d, w) => {
      const q = Math.min(0.42, y * 0.55), n = Math.max(1, Math.round(w / 1.1));
      for (let i = 0; i < n; i += 1)
        m.at(((i + 0.5) / n * 2 - 1) * w, -0.12, d - 0.06, () => m.cut(K.star(5, q), 0.06, { b: 0.015 }));
    });
    m.set(K.inked(L.hex.top, c));
    mark(m, z * 0.62, y + 0.012, PIC.star);
    bulbs(m, [-1, -0.5, 0, 0.5, 1].map((u) => [u * (x - 0.2), y - 0.1, -z - 0.02]), 0.08);
  },
  boardwalk(m, s, L) {
    const { hx: x, hy: y, hz: z } = s,
      c = calm(L, s.tint + 1),
      n = Math.max(3, Math.round((x * 2) / 0.5)),
      w = (x * 2 - 0.24) / n;
    m.set(L.gold).at(0, -0.02, 0, () => m.box(x * 2, y * 2 - 0.04, z * 2, { b: 0.06, grain: "z" }));
    for (let i = 0; i < n; i += 1)
      m.set(i % 2 ? K.plain(CREAM, 0.3) : K.lacquer(c)).at(
        -x + 0.12 + w * (i + 0.5), y - 0.02, 0, () => m.box(w, 0.06, z * 2 - 0.26, { b: 0.012, grain: "z" }),
      );
    const q = Math.floor(z);
    bulbs(
      m,
      [1, -1].flatMap((k) => Array.from({ length: q }, (_, i) => [k * (x + 0.02), 0.04, ((i + 0.5) / q * 2 - 1) * z])),
      0.08,
    );
  },

  // ---- the Tin Moon, and the Foundry
  locker(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    slab(m, L, x * 2, y * 2, z * 2, { top: s.tint % 2 ? L.top : L.top2, lip: 0.2 });
    sides(m, s, (d, w, e) => {
      m.set(L.metal).at(0, -0.12, d - 0.07, () => m.box(w * 1.5, y * 2 - 0.5, 0.07, { b: 0.025 }));
      m.set(DARK);
      if (e % 2) {
        for (const k of [-1, 0, 1])
          m.at(0, -0.12 + k * y * 0.3, d - 0.02, () => m.box(w * 1.1, 0.06, 0.04, { b: 0.01 }));
      } else m.at(0, -0.12, d + 0.02, () => m.box(w * 0.5, 0.1, 0.1, { b: 0.03 }));
      m.set(L.gold);
      for (const k of [1, -1]) m.at(k * w * 0.66, -0.12, d - 0.03, () => m.ball(0.06, 6));
    });
    m.set(K.inked(L.hex.top, calm(L, s.id)));
    mark(m, z * 0.5, y + 0.012, [PIC.bolt, PIC.moon, PIC.cog, PIC.star][s.id % 4]);
  },
  girder(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    m.set(L.trim).at(0, y - 0.06, 0, () => m.box(x * 2, 0.12, z * 2, { b: 0.03, grain: "z" }));
    m.set(L.top).at(0, y - 0.002, 0, () => m.box(x * 2 - 0.3, 0.02, z * 2 - 0.2, { b: 0.006, grain: "z" }));
    m.set(L.body).at(0, -0.24, 0, () => m.box(0.18, 0.5, z * 2 - 0.05, { b: 0.03, grain: "z" }));
    m.set(L.trim).at(0, -0.52, 0, () => m.box(x * 1.6, 0.12, z * 2, { b: 0.03, grain: "z" }));
    const n = Math.round(z / 0.85);
    for (let i = 0; i <= n; i += 1) {
      const c = ((i / n) * 2 - 1) * (z - 0.2);
      m.set(L.body).at(0, -0.24, c, () => m.box(x * 1.7, 0.44, 0.08, { b: 0.02 }));
      m.set(L.gold);
      for (const k of [1, -1]) m.at(k * (x - 0.1), y, c, () => m.ball(0.055, 6));
    }
  },
  ingot(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, gilt = s.id % 3 === 0, p = gilt ? K.gold : L.metal2;
    m.set(p);
    taper(m, [x + 0.16, z + 0.16], [x - 0.03, z - 0.03], -y, y - 0.1);
    m.set(L.trim).at(0, y - 0.08, 0, () => m.box(x * 2, 0.16, z * 2, { b: 0.05 }));
    m.set(L.top).at(0, y - 0.003, 0, () => m.box(x * 2 - 0.34, 0.03, z * 2 - 0.34, { b: 0.01, grain: "z" }));
    m.set(K.glow(0xff7a22, 1.7)).at(0, -y + 0.05, 0, () => m.box(x * 2 + 0.36, 0.09, z * 2 + 0.36, { b: 0.03 }));
    m.set(K.inked(L.hex.top, K.darker(L.hex.top, 0.5), 0.4, 0.2));
    sign(m, Math.min(z * 1.1, x * 0.84), y + 0.004, PIC.number((s.id % 9) + 1), -x * 0.36);
    sign(m, Math.min(z * 0.9, x * 0.7), y + 0.004, PIC.bolt, x * 0.42);
  },

  // ---- the Paint Shop
  pan(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, c = hue(L, s.id * 5 + s.tint);
    m.set(K.porcelain(0xf2f2f2)).at(0, -0.02, 0, () => m.box(x * 2, y * 2 - 0.04, z * 2, { b: 0.12 }));
    m.set(wet(c)).at(0, y - 0.015, 0, () => m.box(x * 2 - 0.4, 0.05, z * 2 - 0.4, { b: 0.02 }));
    m.set(wet(K.lighter(c, 0.35)));
    m.tube(
      Array.from({ length: 15 }, (_, i) => {
        const a = i * 0.72 + s.id, q = 0.1 + i * (z - 0.4) * 0.055;
        return [Math.sin(a) * q * 1.3, y + 0.004, Math.cos(a) * q];
      }),
      0.045, 5, { caps: false },
    );
    m.set(wet(c));
    for (let i = 0; i < 5; i += 1) {
      const u = (((s.id * 0.37 + i * 0.618) % 1) * 2 - 1) * (x - 0.25), h = 0.2 + ((i * 7 + s.id * 3) % 5) * 0.13 * y;
      m.at(u, y - h / 2, -z - 0.005, () => m.box(0.24, h, 0.1, { b: 0.045 }));
      m.at(u, y - h, -z - 0.01, () => m.ball(0.12, 8));
    }
  },
  wells(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    m.set(K.porcelain(0xf2f2f2)).box(x * 2, y * 2, z * 2, { b: 0.12 });
    const n = Math.max(2, Math.round(x / 0.6));
    for (let i = 0; i < n; i += 1)
      for (const k of [1, -1]) {
        const c = hue(L, i * 2 + (k > 0 ? 1 : 0) + s.id);
        m.set(wet(c)).at(
          ((i + 0.5) / n * 2 - 1) * (x - 0.12), y - 0.01, k * z * 0.46,
          () => m.box((x * 2 - 0.24) / n - 0.16, 0.05, z * 0.76, { b: 0.02 }),
        );
      }
    m.set(L.metal).at(0, -y * 0.2, -z - 0.03, () => m.box(0.7, 0.3, 0.1, { b: 0.04 }));
  },
  brush(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, c = hue(L, s.id * 3 + s.tint);
    m.set(K.varnish(K.lighter(c, 0.62), K.lighter(c, 0.3))).at(
      0, 0, -0.5, () => m.box(x * 2 - 0.1, y * 2, z * 2 - 1, { b: 0.1, grain: "z" }),
    );
    m.set(K.plain(0xffffff, 0.25));
    for (const k of [1, -1]) m.at(k * (x - 0.13), y, -0.5, () => m.box(0.12, 0.03, z * 2 - 1.2, { b: 0.01 }));
    m.set(L.metal).at(0, 0, z - 1.05, () => m.box(x * 2 + 0.06, y * 2 + 0.05, 0.9, { b: 0.07 }));
    for (const k of [-0.24, 0.24]) m.at(0, 0, z - 1.05 + k, () => m.box(x * 2 + 0.12, y * 2 + 0.1, 0.08, { b: 0.03 }));
    m.set(K.wood(0xd9b98a)).at(0, 0, z - 0.32, () => m.box(x * 2 - 0.04, y * 2 - 0.04, 0.7, { b: 0.05, grain: "z" }));
    m.set(wet(c)).at(0, 0, z + 0.14, () => m.box(x * 1.96, y * 2, 0.62, { b: 0.16 }));
  },

  // ---- the Bathtub
  soap(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, c = K.lighter(calm(L, s.tint * 2 + s.id), 0.22);
    m.set(K.paintOf(c, { rough: 0.22, c2: K.lighter(c, 0.4), pat: K.MARBLE })).box(x * 2, y * 2, z * 2, {
      b: Math.min(0.26, y * 0.5),
    });
    m.set(K.plain(K.lighter(c, 0.4), 0.3)).at(
      0, y - 0.004, 0, () => m.box(x * 2 - 0.62, 0.03, z * 2 - 0.62, { b: 0.01 }),
    );
    m.set(K.inked(K.lighter(c, 0.4), K.darker(c, 0.4), 0.3));
    sign(m, z * 1.05, y + 0.008, [PIC.duck, PIC.anchor, PIC.fish, PIC.shell][s.id % 4]);
    m.set(K.paintOf(0xffffff, { rough: 0.25 }));
    for (let i = 0; i < 9; i += 1) {
      const a = i * 2.4 + s.id, q = 0.16 + ((i * 5 + s.id) % 4) * 0.06;
      m.at(Math.sin(a) * x * 1.02, -y + q * 0.5, Math.cos(a) * z * 1.02, () => m.ball(q, 7));
    }
  },
  towels(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, n = Math.max(2, Math.round(y * 2 / 0.55)), h = (y * 2) / n;
    for (let i = 0; i < n; i += 1) {
      const c = K.lighter(calm(L, i + s.id), 0.08), q = i === n - 1 ? 0 : 0.05 + ((i * 3 + s.id) % 3) * 0.03;
      m.set(K.felt(c)).at(0, -y + h * (i + 0.5), q, () => m.box(x * 2 - q, h - 0.02, z * 2 - q * 2, { b: h * 0.4 }));
      m.set(K.felt(0xffffff));
      for (const k of [1, -1])
        m.at(k * x * 0.66, -y + h * (i + 0.5), q, () => m.box(0.2, h, z * 2 - q * 2 + 0.03, { b: h * 0.4 }));
    }
  },
  toothbrush(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, c = calm(L, s.id + s.tint);
    m.set(K.plain(K.lighter(c, 0.72), 0.2)).box(x * 2, y * 2, z * 2, { b: 0.13, grain: "z" });
    m.set(K.plain(c, 0.25)).at(
      0, y - 0.01, -z * 0.3, () => m.box(x * 2 - 0.5, 0.06, z * 1.1, { b: 0.025, grain: "z" }),
    );
    m.set(K.plain(K.lighter(c, 0.4), 0.4));
    for (let i = 0; i < 5; i += 1)
      m.at(0, y + 0.012, -z * 0.7 + i * z * 0.2, () => m.box(x * 2 - 0.8, 0.05, 0.12, { b: 0.015 }));
    for (let i = 0; i < 5; i += 1)
      for (const k of [-0.6, 0, 0.6])
        m.set(K.plain(i % 2 ? c : 0xf4fbff, 0.6)).at(
          k * x, -y - 0.28, z - 0.3 - i * 0.36, () => m.box(x * 0.46, 0.62, 0.3, { b: 0.06 }),
        );
    m.set(K.inked(K.lighter(c, 0.72), K.darker(c, 0.3), 0.2));
    sign(m, x * 1.3, y + 0.004, PIC.smile, 0, z * 0.66);
  },

  // ---- the Railway
  bale(m, s, L) {
    const { hx: x, hy: y, hz: z } = s,
      hay = K.paintOf(0xe8c258, { c2: 0xa87c26, rough: 0.95, pat: K.WOOD, scale: 1.5 });
    m.set(hay).box(x * 2 - 0.05, y * 2, z * 2 - 0.05, { b: 0.12, grain: "x" });
    m.set(K.paintOf(0xf6da7e, { c2: 0xd4a63e, rough: 0.95, pat: K.WOOD, scale: 1.5 })).at(
      0, y - 0.02, 0, () => m.box(x * 2 - 0.3, 0.07, z * 2 - 0.3, { b: 0.03, grain: "x" }),
    );
    m.set(K.rope(0xb0583a));
    for (const k of [1, -1]) m.at(k * x * 0.5, 0, 0, () => m.box(0.11, y * 2 + 0.07, z * 2 + 0.04, { b: 0.04 }));
    m.set(K.plain(0xf2d070, 0.9));
    for (let i = 0; i < 12; i += 1) {
      const a = i * 2.4 + s.id, u = Math.sin(a) * x, v = Math.cos(a) * z, e = i % 3;
      rod(
        m, [u * 0.9, e ? -y * 0.4 + e * 0.3 : y - 0.04, v * 0.98], [u * 1.13, e ? -y * 0.5 : y + 0.06, v * 1.16], 0.022,
        4,
      );
    }
  },
  crate(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, n = Math.max(2, Math.round((y * 2) / 0.6)), h = (y * 2 - 0.16) / n;
    m.set(K.plain(0x2a1c18, 0.9)).at(0, -0.06, 0, () => m.box(x * 2 - 0.34, y * 2 - 0.16, z * 2 - 0.34, { b: 0.03 }));
    sides(m, s, (d, w) => {
      for (let i = 0; i < n; i += 1) {
        m.off = s.id * 3.1 + i * 7 + d;
        m.set(i % 2 ? L.wood : L.top2).at(
          0, -y + 0.02 + h * (i + 0.5), d - 0.1, () => m.box(w * 2 - 0.12, h - 0.1, 0.1, { b: 0.025 }),
        );
      }
    });
    m.set(L.top2);
    corners(x - 0.1, z - 0.1, (a, b) => m.at(a, -0.05, b, () => m.box(0.2, y * 2 - 0.1, 0.2, { b: 0.03 })));
    const q = Math.max(2, Math.round((x * 2) / 0.55)), w = (x * 2) / q;
    for (let i = 0; i < q; i += 1) {
      m.off = s.id * 5.3 + i * 4.7;
      m.set(i % 2 ? L.top : L.top2).at(
        -x + w * (i + 0.5), y - 0.07, 0, () => m.box(w - 0.03, 0.14, z * 2, { b: 0.035, grain: "z" }),
      );
    }
    m.off = 0;
    m.set(L.trim);
    for (const k of [1, -1]) m.at(0, y - 0.05, k * (z - 0.07), () => m.box(x * 2 + 0.03, 0.14, 0.17, { b: 0.035 }));
    m.set(K.inked(L.hex.top, INK, 0.7));
    poster(m, { hz: z + 0.0 }, Math.min(x, y) * 1.1, [PIC.anchor, PIC.leaf, PIC.star, PIC.cog, PIC.fish][s.id % 5]);
  },
  suitcase(m, s, L) {
    const { hx: x, hy: y, hz: z } = s,
      c = [0x9a5a34, 0x3f6f74, 0xa8433a, 0xc48a3e][(s.id + s.tint) % 4],
      hide = K.paintOf(c, { c2: K.darker(c, 0.25), rough: 0.6, pat: K.STONE });
    m.set(hide).box(x * 2, y * 2, z * 2, { b: 0.14 });
    m.set(K.plain(0xf6e2b8, 0.5));
    rim(m, x + 0.01, y + 0.012, z + 0.01, 0.12, 0.1);
    m.set(K.plain(K.darker(c, 0.45), 0.6));
    for (const k of [1, -1]) m.at(k * x * 0.52, 0, 0, () => m.box(0.2, y * 2 + 0.05, z * 2 + 0.05, { b: 0.05 }));
    m.set(L.gold);
    corners(x - 0.12, z - 0.12, (a, b) => {
      for (const k of [1, -1]) m.at(a, k * (y - 0.13), b, () => m.box(0.3, 0.3, 0.3, { b: 0.07 }));
    });
    for (const k of [1, -1]) m.at(k * x * 0.52, y * 0.3, -z - 0.04, () => m.box(0.26, 0.3, 0.09, { b: 0.03 }));
    m.set(K.plain(K.darker(c, 0.5), 0.5)).tube(
      [[-0.34, y * 0.35, -z], [-0.3, y * 0.35, -z - 0.2], [0.3, y * 0.35, -z - 0.2], [0.34, y * 0.35, -z]], 0.06, 6,
    );
    // Where it has been.
    m.set(K.inked(CREAM, hue(L, s.id + 1)));
    m.at(
      x * 0.05, y, z * 0.1,
      () => m.stamp(z * 0.42, [PIC.sun, PIC.anchor, PIC.flake, PIC.crown][s.id % 4], { turn: Math.PI + 0.3 }),
    );
  },
  rails(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, n = Math.round(z * 2 / 0.72);
    m.set(L.body).at(0, -0.1, 0, () => m.box(x * 2 - 0.16, y * 2 - 0.2, z * 2, { b: 0.05, grain: "z" }));
    for (let i = 0; i < n; i += 1) {
      m.off = i * 3.7 + s.id;
      m.set(L.top).at(0, y - 0.09, ((i + 0.5) / n * 2 - 1) * z, () => m.box(x * 2, 0.18, 0.44, { b: 0.05 }));
    }
    m.off = 0;
    m.set(L.metal2);
    for (const k of [1, -1]) m.at(k * x * 0.62, y + 0.02, 0, () => m.box(0.12, 0.08, z * 2, { b: 0.025, grain: "z" }));
  },

  // ---- the Theatre
  trunk(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, c = calm(L, s.tint * 2 + 1);
    m.set(K.lacquer(K.darker(c, 0.25))).at(
      0, -0.05, 0, () => m.box(x * 2 - 0.08, y * 2 - 0.1, z * 2 - 0.08, { b: 0.05 }),
    );
    m.set(L.wood);
    sides(m, s, (d, w) => {
      for (const k of [-0.5, 0.5]) m.at(k * w, -0.05, d - 0.02, () => m.box(0.18, y * 2 - 0.1, 0.07, { b: 0.02 }));
    });
    m.set(L.top).at(0, y - 0.05, 0, () => m.box(x * 2 - 0.2, 0.1, z * 2 - 0.2, { b: 0.02, grain: "z" }));
    m.set(L.trim);
    rim(m, x, y, z, 0.15, 0.2);
    corners(x - 0.1, z - 0.1, (a, b) => m.at(a, -y + 0.12, b, () => m.box(0.26, 0.26, 0.26, { b: 0.06 })));
    m.at(0, y * 0.3, -z - 0.02, () => m.box(0.3, 0.36, 0.08, { b: 0.03 }));
    m.set(K.inked(L.hex.top, c, 0.6));
    sign(m, z * 1.15, y + 0.004, [PIC.mask, PIC.star, PIC.crown, PIC.moon][s.id % 4]);
  },
  batten(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, n = Math.round(z / 0.45);
    m.set(L.body).at(0, -0.05, 0, () => m.box(x * 2 - 0.1, y * 2 - 0.1, z * 2, { b: 0.05, grain: "z" }));
    m.set(L.top).at(0, y - 0.05, 0, () => m.box(x * 2 - 0.26, 0.1, z * 2 - 0.1, { b: 0.02, grain: "z" }));
    m.set(L.trim);
    for (const k of [1, -1]) m.at(k * (x - 0.07), y - 0.07, 0, () => m.box(0.16, 0.18, z * 2, { b: 0.05, grain: "z" }));
    bulbs(
      m,
      [1, -1].flatMap((k) => Array.from({ length: n }, (_, i) => [k * (x + 0.05), -0.06, ((i + 0.5) / n * 2 - 1) * z])),
      0.1, 0xffe0a0, 2.6,
    );
  },

  // ---- the Sweet Shop
  cake(m, s, L) {
    const { hx: x, hy: y, hz: z } = s,
      c = K.lighter(
        [hue(L, 0), hue(L, 1), 0x7a4028, hue(L, 3), 0xffe08a][(s.tint + s.id) % 5], s.tint % 5 === 2 ? 0 : 0.42,
      );
    const n = Math.max(1, Math.round((y * 2 - 0.3) / 0.55)), h = (y * 2 - 0.26) / n;
    for (let i = 0; i < n; i += 1) {
      m.set(K.stone(0xeec07a, 0xcf9650)).at(
        0, -y + h * (i + 0.42), 0, () => m.box(x * 2 - 0.16, h * 0.84, z * 2 - 0.16, { b: 0.05 }),
      );
      m.set(i % 2 ? K.plain(0xd8365a, 0.2) : K.plain(0xfff8ec, 0.5)).at(
        0, -y + h * (i + 0.92), 0, () => m.box(x * 2 - 0.1, h * 0.22, z * 2 - 0.1, { b: 0.04 }),
      );
    }
    m.set(K.plain(c, 0.2)).at(0, y - 0.13, 0, () => m.box(x * 2, 0.26, z * 2, { b: 0.09 }));
    sides(m, s, (d, w, e) => {
      const q = Math.round(w / 0.32);
      for (let i = 0; i < q; i += 1) {
        const k = 0.16 + ((i * 7 + e * 3 + s.id) % 5) * 0.085;
        m.at(
          ((i + 0.5) / q * 2 - 1) * (w - 0.08), y - 0.2 - k / 2, d - 0.06,
          () => m.box(0.4, k + 0.1, 0.12, { b: 0.055 }),
        );
      }
    });
    m.set(K.plain(0xfffaf4, 0.3));
    rim(m, x - 0.1, y + 0.03, z - 0.1, 0.13, 0.08);
    corners(
      x - 0.2, z - 0.2,
      (a, b) => m.at(a, y + 0.03, b, () => m.lathe([[0.19, -0.04], [0.17, 0.03], [0.08, 0.08], [0, 0.14]], 9)),
    );
  },
  chocolate(m, s, L) {
    const { hx: x, hy: y, hz: z } = s,
      n = x > 0.9 ? 3 : 2,
      q = Math.round((z * 2) / ((x * 2) / n)),
      w = (x * 2 - 0.24) / n,
      d = (z * 2 - 0.1) / q,
      c = [0x7a4028, 0xf6e2be, 0x5a2a1c][s.id % 3],
      e = [0xf6e2be, 0x9a5a34, 0xffa8c0][s.id % 3];
    m.set(K.plain(e, 0.3)).at(0, -0.05, 0, () => m.box(x * 2, y * 2 - 0.1, z * 2, { b: 0.06, grain: "z" }));
    m.set(K.plain(c, 0.2));
    for (let i = 0; i < n; i += 1)
      for (let j = 0; j < q; j += 1)
        m.at(
          -x + 0.12 + w * (i + 0.5), y - 0.07, -z + 0.05 + d * (j + 0.5),
          () => m.box(w - 0.05, 0.16, d - 0.05, { b: 0.07 }),
        );
  },

  // ---- the Arcade
  prize(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, c = hue(L, s.tint * 2 + 2), e = 0.2;
    m.set(K.lacquer(c)).box(x * 2 - 0.08, y * 2 - 0.04, z * 2 - 0.08, { b: 0.03 });
    m.set(L.trim);
    rim(m, x, y, z, 0.12, 0.14);
    rim(m, x, -y + 0.14, z, 0.12, 0.14);
    m.set(K.lacquer(K.lighter(c, 0.55)));
    corners(x - 0.3, z - 0.3, (a, b) => m.at(a, y - 0.01, b, () => m.box(e, 0.06, e, { b: 0.01 })));
    const cell = [PIC.ask, PIC.star, PIC.bolt, PIC.heart][(s.id + s.tint) % 4], w = Math.min(z, y * 1.3) * 1.35;
    m.set(K.inked(c, K.lighter(c, 0.88), 0.2));
    sign(m, z * 1.4, y - 0.016, cell);
    sides(m, s, (d) => m.at(0, 0, d - 0.045, () => m.print(w, w, cell, { lift: 0.012 }), { rx: Math.PI / 2 }));
  },
  cartridge(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, c = hue(L, s.id + 3);
    m.set(K.plain(0xb8b4c8, 0.35)).box(x * 2, y * 2, z * 2, { b: 0.1 });
    m.set(K.plain(0x8e8aa4, 0.4));
    for (let i = 0; i < 6; i += 1)
      for (const k of [1, -1])
        m.at(k * (x - 0.02), 0, -z + 0.3 + i * (z * 0.32), () => m.box(0.1, y * 2 - 0.3, 0.12, { b: 0.03 }));
    m.set(K.plain(0xffffff, 0.3)).at(0, y - 0.008, 0.06, () => m.box(x * 2 - 0.6, 0.04, z * 2 - 0.46, { b: 0.012 }));
    m.set(K.checks(c, K.lighter(c, 0.35), 0.5, 0.25)).at(
      0, y + 0.01, 0.06, () => m.box(x * 2 - 0.78, 0.02, z * 2 - 0.64, { b: 0.006 }),
    );
    m.set(K.inked(c, 0xffffff, 0.25));
    sign(m, z * 1.1, y + 0.018, [PIC.skull, PIC.crown, PIC.sun, PIC.duck, PIC.bolt][s.id % 5]);
    m.set(K.gold);
    for (let i = 0; i < 9; i += 1)
      m.at((i / 8 * 2 - 1) * (x - 0.5), -y * 0.4, -z - 0.01, () => m.box(0.22, y * 0.8, 0.05, { b: 0.015 }));
  },
  neon(m, s, L) {
    const { hx: x, hy: y, hz: z } = s,
      c = hue(L, s.id + s.tint),
      n = Math.max(2, Math.round((x * 2) / 0.6)),
      q = Math.round((z * 2) / 0.6);
    m.set(L.body).at(0, -0.02, 0, () => m.box(x * 2 - 0.16, y * 2 - 0.04, z * 2, { b: 0.04, grain: "z" }));
    m.set(L.top).at(0, y - 0.01, 0, () => m.box(x * 2 - 0.3, 0.03, z * 2 - 0.1, { b: 0.01, grain: "z" }));
    m.set(K.glow(c, 1.6));
    for (const k of [1, -1]) m.tube([[k * (x - 0.05), y - 0.06, -z], [k * (x - 0.05), y - 0.06, z]], 0.085, 7);
    m.set(K.lacquer(c));
    for (let i = 0; i < q; i += 1)
      m.at(
        (((i * 5 + s.id) % n + 0.5) / n * 2 - 1) * (x - 0.2), y + 0.008, ((i + 0.5) / q * 2 - 1) * z,
        () => m.box(0.34, 0.025, 0.34, { b: 0.006 }),
      );
  },

  // ---- Breakfast
  toast(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, n = Math.max(1, Math.round((y * 2) / 0.62)), h = (y * 2) / n;
    for (let i = 0; i < n; i += 1) {
      const q = i === n - 1 ? 0 : 0.1, dx = i === n - 1 ? 0 : (((i * 5 + s.id) % 3) - 1) * 0.07;
      m.set(K.paintOf(0xb8702c, { c2: 0x8a4c1a, rough: 0.8, pat: K.STONE })).at(
        dx, -y + h * (i + 0.5), 0, () => m.box(x * 2 - q, h - 0.03, z * 2 - q, { b: Math.min(0.17, h * 0.3) }),
      );
    }
    m.set(K.stone(0xf8e2ae, 0xe6bd74)).at(
      0, y - 0.002, 0, () => m.box(x * 2 - 0.36, 0.035, z * 2 - 0.36, { b: 0.014, grain: "z" }),
    );
    m.set(K.plain(0xffe07a, 0.12)).at(
      x * 0.12, y + 0.02, z * 0.05, () => m.box(z * 0.8, 0.05, z * 0.62, { b: 0.025 }), { ry: 0.3 + s.id },
    );
    m.set(K.plain(0xfff0a8, 0.2)).at(
      x * 0.12, y + 0.045, z * 0.05, () => m.box(z * 0.44, 0.09, z * 0.36, { b: 0.035 }), { ry: 0.3 + s.id },
    );
  },
  sugar(m, s) {
    const { hx: x, hy: y, hz: z } = s;
    m.set(K.frost(0xf0ece4, 0xffffff)).box(x * 2, y * 2, z * 2, { b: 0.12 });
    m.set(K.frost(0xffffff)).at(0, y - 0.004, 0, () => m.box(x * 2 - 0.34, 0.03, z * 2 - 0.34, { b: 0.01 }));
    m.set(K.plain(0xffffff, 0.15));
    for (let i = 0; i < 16; i += 1) {
      const u = ((i * 0.618 + s.roll) % 1) * 2 - 1, v = ((i * 0.414 + s.roll * 3) % 1) * 2 - 1, e = i % 3;
      m.at(
        e === 0 ? u * x * 0.8 : e === 1 ? (i % 2 ? x : -x) : u * x * 0.8, e === 0 ? y : v * y * 0.8,
        e === 2 ? -z : v * z * 0.8, () => m.box(0.1, 0.1, 0.1, { b: 0.02 }), { ry: i, rx: i * 0.7 },
      );
    }
  },
  cereal(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, c = calm(L, s.id * 2 + 1), e = calm(L, s.id * 2 + 3);
    m.set(card(c)).box(x * 2, y * 2, z * 2, { b: 0.05 });
    m.set(K.plain(0xfff8e4, 0.6));
    rim(m, x + 0.01, y + 0.01, z + 0.01, 0.13, 0.1);
    m.set(K.plain(e, 0.5)).at(-x * 0.28, y + 0.004, 0, () => m.cyl(z * 0.74, 0.02, 26, { b: 0.006 }));
    m.set(K.inked(e, 0xfff2c0, 0.5));
    sign(m, z * 1.2, y + 0.012, [PIC.sun, PIC.star, PIC.crown, PIC.smile][s.id % 4], -x * 0.28);
    m.set(K.plain(0xfff8e4, 0.6));
    for (const [k, w] of [[-0.3, 0.7], [0, 0.5], [0.28, 0.62]])
      m.at(x * 0.55, y + 0.004, k * z * 1.4, () => m.box(x * w, 0.025, z * 0.2, { b: 0.008 }));
    m.set(K.inked(c, 0xfff8e4, 0.7));
    word(m, s, y * 1.5, ["YUM", "POP", "OAT", "NUT", "HUM"][s.id % 5], x * 0.52);
  },
  soldier(m, s) {
    const { hx: x, hy: y, hz: z } = s;
    m.set(K.paintOf(0xb8702c, { c2: 0x8a4c1a, rough: 0.8, pat: K.STONE })).box(x * 2, y * 2, z * 2, {
      b: 0.12,
      grain: "z",
    });
    m.set(K.stone(0xf8e2ae, 0xe6bd74)).at(
      0, y - 0.004, 0, () => m.box(x * 2 - 0.24, 0.05, z * 2 - 0.24, { b: 0.02, grain: "z" }),
    );
    m.set(K.plain(0xffdc6a, 0.12));
    const n = Math.round(z / 0.8);
    m.tube(
      Array.from(
        { length: n * 6 + 1 },
        (_, i) => [Math.sin((i / 6) * Math.PI) * x * 0.5, y + 0.02, ((i / (n * 6)) * 2 - 1) * (z - 0.5)],
      ),
      0.07, 6,
    );
  },

  // ---- the Goldfish Bowl
  reef(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, c = calm(L, s.tint * 2 + s.id), c2 = calm(L, s.id + 3);
    m.set(L.top2).at(0, -0.1, 0, () => m.box(x * 2 - 0.2, y * 2 - 0.2, z * 2 - 0.2, { b: 0.22 }));
    m.set(L.trim).at(0, y - 0.12, 0, () => m.box(x * 2, 0.24, z * 2, { b: 0.1 }));
    m.set(L.top).at(0, y - 0.005, 0, () => m.box(x * 2 - 0.36, 0.04, z * 2 - 0.36, { b: 0.015, grain: "z" }));
    // Coral on the sides, where nobody treads.
    for (let i = 0; i < 9; i += 1) {
      const a = i * 2.4 + s.id * 0.7,
        u = Math.max(-1, Math.min(1, Math.sin(a) * 1.5)) * (x - 0.12),
        v = Math.max(-1, Math.min(1, Math.cos(a) * 1.5)) * (z - 0.12);
      m.set(K.plain(i % 2 ? c : c2, 0.6)).at(
        u, -y * 0.7 + (i % 4) * y * 0.24, v,
        () => (i % 3 ? m.ball(0.2 + (i % 4) * 0.03, 8) : m.lathe([[0.1, 0], [0.12, 0.3], [0.2, 0.42], [0.1, 0.42]], 8)),
        { ry: a, rx: i % 3 ? 0 : 0.8 },
      );
    }
    m.set(K.inked(L.hex.top, K.darker(L.hex.top, 0.4), 0.8));
    sign(m, z * 0.9, y + 0.014, [PIC.shell, PIC.fish, PIC.flower][s.id % 3]);
  },
  driftwood(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, n = Math.max(2, Math.round((x * 2) / 0.6)), w = (x * 2) / n;
    for (let i = 0; i < n; i += 1) {
      m.off = s.id * 3.3 + i * 6;
      const e = ((i * 5 + s.id) % 3) * 0.14;
      m.set(K.wood([0xd8c6a4, 0xc8b490, 0xe4d4b4][i % 3], 0x8e7a5c)).at(
        -x + w * (i + 0.5), 0, e - 0.14,
        () => m.box(w - 0.05, y * 2 - (i % 2) * 0.03, z * 2 - e, { b: 0.08, grain: "z" }),
      );
    }
    m.off = 0;
    m.set(K.rope(0x9fc4a0));
    for (const k of [1, -1])
      for (const q of [-0.1, 0.1])
        m.at(0, 0, k * z * 0.7 + q, () => m.box(x * 2 + 0.08, y * 2 + 0.07, 0.15, { b: 0.06 }));
    for (let i = 0; i < 6; i += 1)
      m.set(K.plain(i % 2 ? 0xfff4e6 : hue(L, i + 1), 0.6)).at(
        (i % 2 ? 1 : -1) * (x - 0.02), -0.05, ((i + 0.5) / 6 * 2 - 1) * z, () => m.ball(0.12, 7, { sy: 0.8 }),
      );
  },

  // ---- the Sewing Box
  cushion(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, c = K.lighter(calm(L, s.tint * 2 + s.id), 0.2);
    m.set(K.felt(c)).box(x * 2 - 0.04, y * 2 - 0.04, z * 2 - 0.04, { b: Math.min(0.28, y * 0.5) });
    m.set(s.id % 2 ? L.top : L.top2).at(
      0, y - 0.03, 0, () => m.box(x * 2 - 0.4, 0.07, z * 2 - 0.4, { b: 0.025, grain: "z" }),
    );
    m.set(L.trim);
    for (const k of [1, -1]) {
      m.tube([[-x + 0.12, y - 0.08, k * (z - 0.12)], [x - 0.12, y - 0.08, k * (z - 0.12)]], 0.09, 6);
      m.tube([[k * (x - 0.12), y - 0.08, -z + 0.12], [k * (x - 0.12), y - 0.08, z - 0.12]], 0.09, 6);
    }
    m.set(K.felt(K.darker(c, 0.1)));
    stitches(m, x - 0.36, y + 0.008, z - 0.36, 0.16);
    m.set(K.lacquer(hue(L, s.id + 2))).at(0, y + 0.02, 0, () => m.cyl(0.24, 0.07, 16, { b: 0.03 }));
    m.set(K.plain(INK, 0.6));
    corners(0.07, 0.07, (a, b) => m.at(a, y + 0.056, b, () => m.box(0.05, 0.01, 0.05, { b: 0.002 })));
  },
  zip(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, c = calm(L, s.id + s.tint), n = Math.round((z * 2) / 0.26);
    m.set(K.felt(c)).at(0, 0, 0, () => m.box(x * 2, y * 2, z * 2, { b: 0.07, grain: "z" }));
    m.set(L.trim);
    for (const k of [1, -1])
      m.at(k * (x - 0.1), y + 0.004, 0, () => m.box(0.1, 0.03, z * 2 - 0.1, { b: 0.01, grain: "z" }));
    m.set(K.felt(K.lighter(c, 0.35))).at(
      0, y + 0.002, 0, () => m.box(x * 0.72, 0.03, z * 2 - 0.1, { b: 0.01, grain: "z" }),
    );
    m.set(L.metal2);
    for (let i = 0; i < n; i += 1)
      m.at(
        (i % 2 ? 1 : -1) * 0.05, y + 0.02, ((i + 0.5) / n * 2 - 1) * (z - 0.1),
        () => m.box(0.26, 0.05, 0.13, { b: 0.015 }),
      );
    m.at(0, y + 0.05, z * 0.72, () => m.box(0.4, 0.1, 0.46, { b: 0.04 }));
    m.at(0, y + 0.06, z * 0.72 - 0.42, () => m.cyl(0.13, 0.05, 12));
  },
  cloths(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, n = Math.max(2, Math.round((y * 2) / 0.4)), h = (y * 2) / n;
    for (let i = 0; i < n; i += 1) {
      const c = calm(L, i * 2 + s.id), q = i === n - 1 ? 0 : ((i * 3 + s.id) % 4) * 0.05;
      m.set(
        [
          K.felt(c), K.checks(K.lighter(c, 0.75), K.lighter(c, 0.15), 0.4, 0.95), K.dots(c, CREAM, 0.5, 0.95),
        ][(i + s.id) % 3],
      ).at(q * 0.5, -y + h * (i + 0.5), q * 0.6, () => m.box(x * 2 - q, h - 0.015, z * 2 - q, { b: h * 0.34 }));
    }
    m.set(L.trim);
    rim(m, x - 0.05, y + 0.012, z - 0.05, 0.09, 0.05);
    m.set(L.gold).at(x * 0.66, y + 0.03, 0, () => m.torus(0.13, 0.035, 14, 6));
    m.tube([[x * 0.66, y + 0.03, -0.12], [x * 0.5, y + 0.03, -0.8]], 0.035, 5);
  },

  // ---- the Games Table
  tile(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, c = calm(L, s.id + 1);
    m.set(K.lacquer(c)).at(0, -y * 0.55, 0, () => m.box(x * 2 - 0.02, y * 0.9, z * 2 - 0.02, { b: 0.12 }));
    m.set(K.porcelain(0xf2e8d0)).at(0, y * 0.42, 0, () => m.box(x * 2, y * 1.16, z * 2, { b: 0.13 }));
    const [cell, ink] =
      [
        [PIC.spade, INK], [PIC.heart, 0xc8283a], [PIC.club, INK], [PIC.diamond, 0xc8283a], [PIC.flower, 0x1f7a58],
        [PIC.number((s.id % 9) + 1), 0x2c4f9a],
      ][(s.id + s.tint) % 6];
    m.set(K.inked(0xf2e8d0, ink, 0.14));
    sign(m, z * 1.5, y - 0.002, cell);
    poster(m, s, y * 0.9, cell, y * 0.4);
  },
  cards(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, c = [0x2c4f9a, 0x1f7a58, 0x7a3f8a][s.id % 3];
    m.set(K.pages).at(0, -0.03, 0, () => m.box(x * 2 - 0.04, y * 2 - 0.06, z * 2 - 0.04, { b: 0.03 }));
    m.set(K.plain(0xfffdf4, 0.3)).at(0, y - 0.03, 0, () => m.box(x * 2, 0.06, z * 2, { b: 0.02 }));
    m.set(K.checks(c, K.lighter(c, 0.25), 0.32, 0.3)).at(
      0, y + 0.004, 0, () => m.box(x * 2 - 0.4, 0.02, z * 2 - 0.4, { b: 0.006 }),
    );
    m.set(K.inked(c, 0xfffdf4, 0.3));
    mark(m, z * 0.5, y + 0.008, [PIC.spade, PIC.club, PIC.crown][s.id % 3]);
    m.set(K.plain(0xc8283a, 0.5)).at(0, 0, 0, () => m.box(0.3, y * 2 + 0.02, z * 2 + 0.03, { b: 0.01 }));
  },
  ladder(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, n = Math.round(z / 0.5), c = calm(L, s.id + 1);
    m.set(L.wood).at(0, -0.05, 0, () => m.box(x * 2, y * 2 - 0.1, z * 2, { b: 0.05, grain: "z" }));
    for (let i = 0; i < n; i += 1)
      m.set(i % 2 ? K.plain(0xf6ead0, 0.35) : K.plain(K.lighter(c, 0.5), 0.35)).at(
        0, y - 0.05, ((i + 0.5) / n * 2 - 1) * z, () => m.box(x * 2 - 0.2, 0.1, (z * 2) / n - 0.03, { b: 0.015 }),
      );
    m.set(L.trim);
    for (const k of [1, -1]) m.at(k * (x - 0.05), y - 0.04, 0, () => m.box(0.11, 0.12, z * 2, { b: 0.03, grain: "z" }));
    m.set(K.varnish(0xb0703a));
    for (const k of [1, -1])
      m.at(k * x * 0.46, y + 0.03, 0, () => m.box(0.13, 0.06, z * 2 - 0.4, { b: 0.02, grain: "z" }));
    for (let i = 0; i < n * 2; i += 1)
      m.at(0, y + 0.025, ((i + 0.5) / (n * 2) * 2 - 1) * (z - 0.3), () => m.box(x * 0.92, 0.05, 0.1, { b: 0.015 }));
  },

  // ---- the Ghost Train
  tomb(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    m.set(K.stone(0x8a849e, 0x5e5874)).at(
      0, -0.08, 0, () => m.box(x * 2 - 0.2, y * 2 - 0.16, z * 2 - 0.2, { b: 0.06 }),
    );
    m.set(K.stone(0xc4bed2, 0x948ea8)).at(0, y - 0.11, 0, () => m.box(x * 2, 0.22, z * 2, { b: 0.07 }));
    m.at(0, -y + 0.09, 0, () => m.box(x * 2 + 0.05, 0.2, z * 2 + 0.05, { b: 0.06 }));
    m.set(K.inked(0x8a849e, 0xe8e2f0, 0.9));
    const w = Math.min(y * 1.15, x * 0.62);
    word(m, { hz: z - 0.09 }, w, "RIP", w * 0.8, -0.02);
    m.set(K.felt(0x6a8a3a));
    for (let i = 0; i < 5; i += 1) {
      const a = i * 2.4 + s.id;
      m.at(Math.sin(a) * (x - 0.16), y - 0.05, Math.cos(a) * (z - 0.12), () => m.ball(0.26, 8, { sy: 0.3 }), {
        sx: 1.4,
      });
    }
    m.set(K.inked(0xc4bed2, 0x5a5470, 0.9));
    sign(m, z * 1.05, y, [PIC.skull, PIC.moon, PIC.web, PIC.skull][s.id % 4]);
  },
  bone(m, s) {
    const { hx: x, hy: y, hz: z } = s, p = K.plain(0xf4e8cc, 0.45);
    m.set(p).box(x * 1.7, y * 2, z * 2 - 0.7, { b: 0.17, grain: "z" });
    for (const k of [1, -1])
      for (const e of [1, -1])
        m.at(
          e * x * 0.52, -0.02, k * (z - 0.32), () => m.ball(x * 0.56, 14, { sy: Math.min(1, (y * 1.12) / (x * 0.56)) }),
        );
    m.set(K.plain(0xfffaea, 0.4)).at(0, y - 0.006, 0, () => m.box(x * 1.1, 0.03, z * 2 - 1.5, { b: 0.01, grain: "z" }));
    m.set(K.plain(0xbfae8a, 0.8));
    for (let i = 0; i < 4; i += 1)
      m.at(
        (((i * 0.618 + s.roll) % 1) - 0.5) * x, y + 0.004, ((i + 0.5) / 4 * 2 - 1) * (z - 1),
        () => m.box(0.03, 0.02, 0.5, { b: 0.004 }), { ry: (i - 1.5) * 0.4 },
      );
  },
  boards(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, n = Math.round(z / 0.42);
    m.set(L.wood);
    for (const k of [1, -1])
      m.at(k * x * 0.6, -0.08, 0, () => m.box(0.24, y * 2 - 0.1, z * 2, { b: 0.05, grain: "z" }));
    for (let i = 0; i < n; i += 1) {
      m.off = i * 4.1 + s.id;
      m.set(i % 3 ? L.top : L.top2).at(
        (((i * 7 + s.id) % 5) - 2) * 0.035, y - 0.08, ((i + 0.5) / n * 2 - 1) * z,
        () => m.box(x * 2 - 0.06, 0.16, (z * 2) / n - 0.05, { b: 0.04, grain: "x" }), {
          ry: (((i * 3 + s.id) % 5) - 2) * 0.022,
        },
      );
    }
    m.off = 0;
    m.set(L.metal2);
    for (let i = 0; i < n; i += 1)
      for (const k of [1, -1])
        m.at(k * x * 0.6, y + 0.005, ((i + 0.5) / n * 2 - 1) * z, () => m.ball(0.05, 6, { sy: 0.5 }));
  },

  // ---- the Pop-Up Book
  carton(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, c = calm(L, s.tint * 2 + s.id), e = K.lighter(c, 0.55);
    m.set(card(c)).box(x * 2 - 0.04, y * 2, z * 2 - 0.04, { b: 0.02 });
    m.set(card(0xfffaf0));
    rim(m, x, y + 0.012, z, 0.13, 0.05);
    m.set(card(e)).at(0, y + 0.002, 0, () => m.box(x * 2 - 0.36, 0.02, z * 2 - 0.36, { b: 0.004 }));
    m.set(card(INK));
    stitches(m, x - 0.34, y + 0.014, z - 0.34, 0.15);
    // Tabs, still to be stuck down.
    m.set(card(0xfffaf0));
    for (const k of [1, -1])
      m.at(
        k * (x + 0.1), y - 0.3, 0,
        () => m.cut([[-z * 0.7, -0.14], [z * 0.7, -0.14], [z * 0.55, 0.14], [-z * 0.55, 0.14]], 0.03), {
          ry: Math.PI / 2,
          rx: 0,
          rz: 0,
        },
      );
    m.set(K.inked(e, K.darker(c, 0.15), 0.95));
    sign(m, z * 1.1, y + 0.008, [PIC.star, PIC.heart, PIC.flower, PIC.fish, PIC.moon][s.id % 5]);
    m.set(K.inked(c, 0xfffaf0, 0.95));
    poster(m, { hz: z - 0.01 }, y * 1.35, PIC.window, 0, x * 0.5);
    poster(m, { hz: z - 0.01 }, y * 1.35, PIC.window, 0, -x * 0.5);
  },
  fold(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, n = Math.round(z / 0.6) * 2;
    for (let i = 0; i < n; i += 1) {
      const c = i % 2 ? L.hex.top : K.lighter(calm(L, s.id + 1), 0.45);
      m.set(card(c)).at(
        0, y - 0.05, ((i + 0.5) / n * 2 - 1) * z, () => m.box(x * 2, 0.1, (z * 2) / n - 0.01, { b: 0.012, grain: "x" }),
      );
      m.set(card(K.darker(c, 0.12))).at(
        0, -0.12, ((i + 0.5) / n * 2 - 1) * z, () => m.box(x * 1.9, 0.05, ((z * 2) / n) * 1.05, { b: 0.01 }),
        { rx: i % 2 ? 0.5 : -0.5 },
      );
    }
    m.set(card(INK));
    const q = Math.round(z * 2 / 0.5);
    for (let i = 0; i < q; i += 1)
      m.at(0, y + 0.006, ((i + 0.5) / q * 2 - 1) * z, () => m.box(0.06, 0.012, 0.26, { b: 0.003 }));
    m.set(card(0xfffaf0));
    for (const k of [1, -1]) m.at(k * (x - 0.05), y + 0.008, 0, () => m.box(0.1, 0.02, z * 2, { b: 0.004 }));
  },

  // ---- the Greenhouse
  planter(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, pot = s.id % 2;
    m.set(pot ? L.body : L.wood);
    taper(m, [x - 0.24, z - 0.2], [x - 0.08, z - 0.08], -y, y - 0.2);
    if (!pot) {
      m.set(L.top);
      sides(m, s, (d, w) => {
        for (const k of [-0.6, 0, 0.6]) m.at(k * w, -0.2, d - 0.14, () => m.box(0.12, y * 2 - 0.4, 0.08, { b: 0.02 }));
      });
    }
    m.set(pot ? K.plain(0xe0855a, 0.8) : L.trim).at(0, y - 0.16, 0, () => m.box(x * 2, 0.3, z * 2, { b: 0.07 }));
    m.set(K.plain(0xfaf4e0, 0.5));
    rim(m, x + 0.006, y + 0.006, z + 0.006, 0.11, 0.07);
    m.set(L.top2).at(0, y - 0.012, 0, () => m.box(x * 2 - 0.26, 0.06, z * 2 - 0.26, { b: 0.02 }));
    corners(x - 0.32, z - 0.3, (a, b, i, j) => {
      if ((s.id + i * 2 + j) % 3) daisy(m, a, y + 0.03, b, 0.19, [0xffffff, hue(L, s.id + i + 1)][j > 0 ? 0 : 1]);
    });
    m.set(K.felt(0x5f9a3e));
    sides(m, s, (d, w, e) => {
      for (const k of [-0.5, 0.35])
        m.at(k * w, y - 0.1, d, () => m.cut([[0, -0.42], [0.13, -0.16], [0, 0.1], [-0.13, -0.16]], 0.04), {
          rx: 0.35,
          rz: k + e * 0.2,
        });
    });
  },
  bamboo(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, n = Math.max(3, Math.round((x * 2) / 0.36)), r = x / n;
    for (let i = 0; i < n; i += 1) {
      const c = [0xd8c86a, 0xc8bc5a, 0xe4d884][i % 3], u = -x + r * (2 * i + 1), e = ((i * 7 + s.id) % 4) * 0.12;
      m.set(K.plain(c, 0.35)).at(u, y - r, 0, () => m.tube([[0, 0, -z + e], [0, 0, z - ((i * 5) % 3) * 0.1]], r, 9));
      m.set(K.plain(K.darker(c, 0.22), 0.5));
      for (let q = -z + 0.6 + ((i * 3) % 4) * 0.3; q < z - 0.2; q += 1.3)
        m.at(u, y - r, q, () => m.lathe([[r * 0.98, -0.06], [r * 1.07, 0], [r * 0.98, 0.06]], 8), { rx: Math.PI / 2 });
    }
    m.set(K.rope(0x9a7a4a));
    for (const k of [0.75, 0, -0.75]) m.at(0, y - r, k * z, () => m.box(x * 2 + 0.06, r * 2 + 0.05, 0.22, { b: 0.05 }));
  },

  // ---- the Sandpit
  castle(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, sand = K.stone(0xeec987, 0xd2a65a);
    m.set(sand);
    taper(m, [x + 0.12, z + 0.12], [x - 0.06, z - 0.06], -y, y - 0.16);
    m.set(K.stone(0xfcebbc, 0xeccd8c)).at(0, y - 0.09, 0, () => m.box(x * 2, 0.18, z * 2, { b: 0.06, grain: "z" }));
    m.set(K.stone(0xf6d89a, 0xdcb468));
    sides(m, s, (d, w, e) => {
      const n = Math.round(w / 0.3);
      for (let i = 0; i < n; i += 2)
        m.at(((i + 0.5) / n * 2 - 1) * w, y - 0.26, d + 0.01, () => m.box(0.3, 0.22, 0.12, { b: 0.03 }));
      if (e === 2 || e === 0) {
        m.set(K.plain(0x8a6432, 0.95)).at(
          0, -y + 0.36, d + 0.03,
          () =>
            m.cut(
              [[-0.22, -0.36], [0.22, -0.36], [0.22, 0.08], [0.12, 0.24], [0, 0.3], [-0.12, 0.24], [-0.22, 0.08]], 0.12,
            ),
        );
        m.set(K.stone(0xf6d89a, 0xdcb468));
      }
    });
    m.set(K.inked(0xfcebbc, calm(L, s.id + 1), 0.85));
    sign(m, z * 1, y + 0.002, [PIC.shell, PIC.fish, PIC.star, PIC.sun][s.id % 4]);
    if (s.id % 4 === 1 && !s.m) {
      m.set(L.wood);
      rod(m, [x - 0.12, y, z - 0.12], [x - 0.12, y + 0.95, z - 0.12], 0.03, 5);
      m.set(card(calm(L, s.id))).at(
        x - 0.4, y + 0.76, z - 0.12, () => m.cut([[-0.26, 0], [0.26, -0.18], [0.26, 0.18]], 0.03),
      );
    }
  },
  lolly(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, c = calm(L, s.id + s.tint);
    const rounded = (w, l) => {
      const out = [];
      for (let i = 0; i <= 8; i += 1) {
        const a = (i / 8) * Math.PI;
        out.push([Math.cos(a) * w, l - w + Math.sin(a) * w]);
      }
      for (let i = 0; i <= 8; i += 1) {
        const a = (i / 8) * Math.PI;
        out.push([-Math.cos(a) * w, -l + w - Math.sin(a) * w]);
      }
      return out;
    };
    m.set(K.wood(0xecd6a6, 0xd2b478)).at(0, 0, 0, () => m.cut(rounded(x, z), y * 2, { b: 0.05 }), { rx: Math.PI / 2 });
    m.set(K.plain(0xfff8e4, 0.5));
    for (const k of [1, -1]) m.at(k * (x - 0.09), y + 0.003, 0, () => m.box(0.09, 0.016, z * 2 - x * 2, { b: 0.004 }));
    // Its own colour, licked clean but for the stain.
    m.set(K.wood(K.mix(0xecd6a6, c, 0.5), K.mix(0xd2b478, c, 0.6))).at(
      0, y - 0.003, z * 0.52, () => m.cut(rounded(x * 0.8, z * 0.4), 0.016, { b: 0.004 }), { rx: Math.PI / 2 },
    );
    m.set(K.inked(0xecd6a6, 0xa87a44, 0.7));
    [PIC.sun, PIC.smile, PIC.shell].forEach((p, i) =>
      sign(m, Math.min(x * 1.1, z * 0.31), y + 0.004, p, 0, -z * 0.7 + i * z * 0.32)
    );
  },

  // ---- the Kaleidoscope
  crystal(m, s, L) {
    const { hx: x, hy: y, hz: z } = s,
      c = hue(L, s.tint * 2 + s.id),
      t = [K.lighter(c, 0.38), K.lighter(c, 0.14), K.lighter(c, 0.5), K.lighter(c, 0.26)];
    m.set(K.glass(c)).at(
      0, -0.03, 0, () => m.box(x * 2 - 0.04, y * 2 - 0.06, z * 2 - 0.04, { b: Math.min(0.24, y * 0.4) }),
    );
    [[1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1], [-1, 1, 1, 1]].forEach(([a, b, d, e], i) => {
      m.set(K.plain(t[i], 0.08));
      const p = [[a * (x - 0.1), y, b * (z - 0.1)], [d * (x - 0.1), y, e * (z - 0.1)], [0, y + 0.004, 0]].map((q) =>
        m.vert(...q, a * 0.05, 1, b * 0.05)
      );
      m.tri(p[0], p[1], p[2]);
    });
    m.set(L.trim);
    rim(m, x, y + 0.01, z, 0.11, 0.1);
  },
  prism(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, n = Math.round(z / 0.5);
    for (let i = 0; i < n; i += 1) {
      const c = hue(L, i + s.id), at = ((i + 0.5) / n * 2 - 1) * z, d = (z * 2) / n;
      m.set(K.glass(c)).at(0, -0.02, at, () => m.box(x * 2 - 0.16, y * 2 - 0.04, d - 0.02, { b: 0.05 }));
      m.set(K.plain(K.lighter(c, 0.26), 0.08)).at(
        0, y - 0.004, at, () => m.box(x * 2 - 0.34, 0.02, d - 0.08, { b: 0.006 }),
      );
    }
    m.set(L.trim);
    for (const k of [1, -1]) m.at(k * (x - 0.05), y - 0.05, 0, () => m.box(0.11, 0.12, z * 2, { b: 0.03, grain: "z" }));
  },

  // ---- the Ship in a Bottle
  chest(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, n = Math.max(2, Math.round((y * 2) / 0.55)), h = (y * 2 - 0.12) / n;
    for (let i = 0; i < n; i += 1) {
      m.off = s.id * 2.7 + i * 5;
      m.set(L.wood).at(
        0, -y + h * (i + 0.5), 0, () => m.box(x * 2 - 0.1, h - 0.03, z * 2 - 0.1, { b: 0.05, grain: "x" }),
      );
    }
    m.off = 0;
    m.set(L.top).at(0, y - 0.07, 0, () => m.box(x * 2 - 0.1, 0.14, z * 2 - 0.1, { b: 0.03, grain: "x" }));
    m.set(L.trim);
    for (const k of [1, -1]) {
      m.tube([[-x + 0.03, y - 0.05, k * (z - 0.05)], [x - 0.03, y - 0.05, k * (z - 0.05)]], 0.085, 7);
      m.tube([[k * (x - 0.05), y - 0.05, -z], [k * (x - 0.05), y - 0.05, z]], 0.085, 7);
    }
    m.set(K.metal(0x4a4e52, 0.45));
    for (const k of [-0.62, 0.62]) m.at(k * x, -0.03, 0, () => m.box(0.2, y * 2 - 0.02, z * 2 + 0.02, { b: 0.03 }));
    m.set(L.gold).at(0, y * 0.2, -z - 0.01, () => m.box(0.4, 0.46, 0.1, { b: 0.04 }));
    m.set(K.plain(INK, 0.8)).at(0, y * 0.2, -z - 0.065, () => m.box(0.08, 0.18, 0.02, { b: 0.004 }));
    m.set(K.inked(L.hex.top, 0x4a3020, 0.8));
    sign(m, z * 1.05, y + 0.002, [PIC.anchor, PIC.skull, PIC.fish, PIC.crown][s.id % 4]);
  },
  gangplank(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, n = Math.max(2, Math.round((x * 2) / 0.6)), w = (x * 2) / n;
    for (let i = 0; i < n; i += 1) {
      m.off = s.id * 3 + i * 5.7;
      m.set(i % 2 ? L.top : L.top2).at(
        -x + w * (i + 0.5), 0, 0, () => m.box(w - 0.03, y * 2, z * 2, { b: 0.05, grain: "z" }),
      );
    }
    m.off = 0;
    m.set(L.wood);
    const q = Math.round(z / 0.7);
    for (let i = 0; i < q; i += 1)
      m.at(0, y + 0.02, ((i + 0.5) / q * 2 - 1) * z, () => m.box(x * 1.5, 0.07, 0.13, { b: 0.025 }));
    m.set(L.trim);
    for (const k of [1, -1]) m.tube([[k * (x + 0.02), y - 0.06, -z], [k * (x + 0.02), y - 0.06, z]], 0.09, 7);
    for (const a of [1, -1]) for (const b of [1, -1]) m.at(a * (x + 0.02), y - 0.06, b * z, () => m.ball(0.15, 9));
  },
};

// A small flower lying open.
export function daisy(m, x, y, z, r, c = 0xffffff) {
  m.at(x, y, z, () => {
    const petals = Array.from({ length: 21 }, (_, i) => {
      const a = ((i + 0.5) / 21) * TAU, q = i % 3 ? r : r * 0.5;
      return [-Math.sin(a) * q, Math.cos(a) * q];
    });
    m.set(K.plain(c, 0.7)).at(0, 0.01, 0, () => m.cut(petals, r * 0.24, { b: r * 0.08 }), { rx: Math.PI / 2 });
    m.set(K.plain(0xffc23a, 0.6)).at(
      0, r * 0.1, 0, () => m.lathe([[r * 0.34, 0], [r * 0.26, r * 0.14], [0, r * 0.2]], 8),
    );
  });
}
