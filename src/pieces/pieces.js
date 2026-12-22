// What the machinery looks like. course.js says where the solid parts are and how they move;
// here each of them is given its shape, in the paints of whichever room it stands in.
//
// The rules a player can rely on: what you can stand on has a light edge, what hurts is
// striped red and white, drums bounce, and arrows push you the way they point.

import * as K from "../render/mold.js";
import { PIC } from "../render/paint.js";

const TAU = Math.PI * 2;
export const RED = 0xd9342b;
export const CREAM = 0xfff0d8;
export const INK = 0x2a1c22;
export const HZ = K.hazard(RED, CREAM, 1.1);
export const DARK = K.metal(0x55505a, 0.45);

// ---- parts used all over ---------------------------------------------------------------

// Something to stand on: a body, a light lip round the top, and a panel let into it.
export function slab(
  m,
  L,
  w,
  h,
  d,
  { top = L.top, body = L.body, trim = L.trim, lip = Math.min(0.24, h * 0.5), edge = 0.2 } = {},
) {
  if (h - lip > 0.05) m.set(body).at(0, -lip / 2, 0, () => m.box(w - 0.16, h - lip, d - 0.16, { b: 0.06 }));
  m.set(trim).at(0, h / 2 - lip / 2, 0, () => m.box(w, lip, d, { b: 0.055 }));
  m.set(top).at(0, h / 2 - 0.005, 0, () => m.box(w - edge * 2, 0.03, d - edge * 2, { b: 0.012, grain: "z" }));
}

export function disc(
  m,
  L,
  r,
  h,
  {
    top = L.top,
    body = L.body,
    trim = L.trim,
    lip = Math.min(0.24, h * 0.5),
    edge = 0.2,
    seg = Math.max(18, Math.round(r * 10)),
  } = {},
) {
  if (h - lip > 0.05) m.set(body).at(0, -lip / 2, 0, () => m.cyl(r - 0.08, h - lip, seg));
  m.set(trim).at(0, h / 2 - lip / 2, 0, () => m.cyl(r, lip, seg, { b: 0.055 }));
  m.set(top).at(0, h / 2 - 0.005, 0, () => m.cyl(r - edge, 0.03, seg, { b: 0.012 }));
}

export const rod = (m, a, b, r, seg = 8) => m.tube([a, b], r, seg);
const wheelOf = (m, x, y, z, r, w, p, hub) =>
  m.at(x, y, z, () => {
    m.set(p).cyl(r, w, 18);
    m.set(hub).at(0, w / 2, 0, () => m.cyl(r * 0.4, 0.08, 12));
    m.at(0, -w / 2, 0, () => m.cyl(r * 0.4, 0.08, 12));
  }, { rz: Math.PI / 2 });
export const screw = (m, x, y, z, r = 0.12) =>
  m.at(x, y, z, () => m.lathe([[r, -0.02], [r, 0.02], [r * 0.6, 0.06], [0, 0.07]], 8));

// A row of bulbs that chase one another.
export function bulbs(m, points, r = 0.1, colour = 0xffd98a, k = 3.2) {
  const { off } = m;
  m.set(K.bulb(colour, k));
  points.forEach(([x, y, z], i) => {
    m.off = (i % 8) * 10;
    m.at(x, y, z, () => m.ball(r, 8));
  });
  m.off = off;
}

// ---- solids ----------------------------------------------------------------------------
// Each is drawn about its own middle, with half-sizes x, y, z.

export const SKINS = {
  start(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    slab(m, L, x * 2, y * 2, z * 2, { edge: 0.3 });
    m.set(K.checks(INK, CREAM, 0.6)).at(
      0, y + 0.012, z - 0.75, () => m.box(x * 2 - 0.7, 0.02, 1.2, { b: 0.008, grain: "z" }),
    );
    m.set(K.inked(L.hex.top, L.hex.a[0])).at(0, y + 0.02, -0.6, () => m.stamp(2.5, PIC.label, { turn: Math.PI }));
    for (let i = -2; i <= 2; i += 1)
      m.set(L.accent(i + 5)).at(i * 1.7, y + 0.015, z - 2.3, () => m.box(1.1, 0.02, 0.7, { b: 0.008 }));
  },

  landing(m, s, L) {
    const round = s.shape === 1;
    if (round) disc(m, L, s.hx, s.hy * 2, { edge: 0.26 });
    else slab(m, L, s.hx * 2, s.hy * 2, s.hz * 2, { edge: 0.26 });
    const r = Math.min(s.hx, s.hz) * 0.62;
    m.set(L.trim).at(0, s.hy + 0.01, 0, () => m.cyl(r, 0.02, 36, { b: 0.008 }));
    m.set(K.inked(L.hex.a[s.leg % L.hex.a.length], CREAM)).at(
      0, s.hy + 0.016, 0,
      () =>
        m.stamp(r - 0.14, [PIC.cog, PIC.star, PIC.key, PIC.moon, PIC.heart, PIC.crown][s.leg % 6], { turn: Math.PI }),
    );
    m.set(L.metal);
    if (round) {
      for (let i = 0; i < 8; i += 1)
        screw(m, Math.sin((i / 8) * TAU) * (s.hx - 0.42), s.hy, Math.cos((i / 8) * TAU) * (s.hx - 0.42));
    } else
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) screw(m, a * (s.hx - 0.45), s.hy, b * (s.hz - 0.45));
    if (L.bulbs) {
      const n = 22, pts = [];
      for (let i = 0; i < n; i += 1) {
        const a = (i / n) * TAU;
        if (round) pts.push([Math.sin(a) * (s.hx + 0.04), s.hy - 0.12, Math.cos(a) * (s.hx + 0.04)]);
        else {
          const u = (i / n) * 4, e = Math.floor(u), f = (u - e) * 2 - 1;
          pts.push([
            [s.hx + 0.04, f * s.hx, -s.hx - 0.04, -f * s.hx][e], s.hy - 0.12,
            [f * -s.hz, s.hz + 0.04, f * s.hz, -s.hz - 0.04][e],
          ]);
        }
      }
      bulbs(m, pts);
    }
  },

  finish(m, s, L) {
    const r = s.hx;
    disc(m, L, r, s.hy * 2, { edge: 0.3, trim: L.gold });
    m.at(0, s.hy, 0, () => {
      m.pie(r - 0.6, 24, [K.lacquer(L.hex.a[0]), K.plain(CREAM, 0.35)], { r0: r * 0.62, lift: 0.024 });
      m.set(K.checks(INK, CREAM, 0.45)).at(0, 0.02, 0, () => m.cyl(r * 0.6, 0.02, 48, { b: 0.008 }));
      m.set(L.gold).at(0, 0.035, 0, () => m.cyl(r * 0.44, 0.03, 40, { b: 0.01 }));
      m.set(K.inked(L.hex.a[0], 0xffd45e)).at(0, 0.05, 0, () => m.stamp(r * 0.41, PIC.star, { turn: Math.PI }));
    });
    bulbs(
      m,
      Array.from(
        { length: 36 },
        (_, i) => [Math.sin((i / 36) * TAU) * (r + 0.04), s.hy - 0.14, Math.cos((i / 36) * TAU) * (r + 0.04)],
      ),
      0.12,
    );
  },

  stair(m, s, L) {
    slab(m, L, s.hx * 2, s.hy * 2, s.hz * 2, { top: s.tint % 2 ? L.top : L.top2 });
  },

  block(m, s, L) {
    const w = s.hx * 2;
    const c = L.hex.a[s.tint % L.hex.a.length];
    const e = w * 0.1;
    m.set(K.wood(L.hex.block)).box(w - 0.06, w - 0.06, w - 0.06, { b: 0.1 });
    // A raised frame round every face.
    m.set(K.lacquer(c));
    // Each picture stands the right way up for whoever is running at it.
    for (const [rx, rz, ry] of [
      [0, 0, Math.PI], [Math.PI / 2, 0, 0], [-Math.PI / 2, 0, Math.PI], [0, Math.PI / 2, -Math.PI / 2],
      [0, -Math.PI / 2, Math.PI / 2],
    ]) {
      m.at(0, 0, 0, () => {
        m.set(K.lacquer(c)).at(0, w / 2 - 0.05, 0, () => {
          for (const k of [1, -1]) {
            m.at(0, 0, k * (w / 2 - e / 2), () => m.box(w, 0.1, e, { b: 0.035 }));
            m.at(k * (w / 2 - e / 2), 0, 0, () => m.box(e, 0.1, w - e * 2, { b: 0.035 }));
          }
        });
        const pic = rx || rz
          ? PIC.letter(Math.floor(s.roll * 97) + Math.round(rx * 3 + rz * 5 + 20))
          : [PIC.star, PIC.heart, PIC.moon, PIC.duck, PIC.crown, PIC.note, PIC.letter(s.id)][(s.id + s.tint) % 7];
        m.set(K.inked(L.hex.block, c, 0.5)).at(0, w / 2 - 0.03, 0, () => m.print(w - e * 1.9, w - e * 1.9, pic), {
          ry,
        });
      }, { rx, rz });
    }
  },

  book(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    const c = L.hex.a[(s.tint * 2 + 1) % L.hex.a.length];
    const cover = K.paintOf(c, { rough: 0.55, c2: K.darker(c, 0.3), pat: K.STONE });
    m.set(K.pages).at(0, 0, 0.06, () => m.box(x * 2 - 0.3, y * 2 - 0.26, z * 2 - 0.16, { b: 0.02 }));
    m.set(cover).at(0, y - 0.075, 0, () => m.box(x * 2, 0.15, z * 2, { b: 0.05 }));
    m.at(0, -y + 0.075, 0, () => m.box(x * 2, 0.15, z * 2, { b: 0.05 }));
    m.at(0, 0, -z + 0.09, () => m.box(x * 2, y * 2 - 0.1, 0.18, { b: 0.06 }));
    m.set(L.gold);
    for (const k of [-0.62, 0.62]) m.at(k * x, 0, -z - 0.005, () => m.box(0.1, y * 2 - 0.02, 0.05, { b: 0.01 }));
    // A gilt border to land in.
    for (const k of [1, -1]) {
      m.at(0, y + 0.004, k * (z - 0.3), () => m.box(x * 2 - 0.5, 0.02, 0.07, { b: 0.006 }));
      m.at(k * (x - 0.3), y + 0.004, 0, () => m.box(0.07, 0.02, z * 2 - 0.55, { b: 0.006 }));
    }
    m.set(K.inked(c, 0xffd98a, 0.55)).at(
      0, y, 0, () => m.print(z * 1.05, z * 1.05, [PIC.cog, PIC.sun, PIC.moon, PIC.key, PIC.star][s.id % 5]),
      { ry: Math.PI },
    );
  },

  ruler(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    m.set(K.varnish(L.hex.ruler, K.darker(L.hex.ruler, 0.25))).box(x * 2, y * 2, z * 2, { b: 0.07, grain: "z" });
    const n = Math.floor(z * 2 / 0.32);
    m.set(K.plain(INK, 0.5));
    for (let i = 1; i < n; i += 1) {
      const long = i % 5 === 0 ? 0.46 : 0.24;
      m.at(x - 0.06 - long * x * 0.5, y + 0.004, -z + i * 0.32, () => m.box(long * x, 0.012, 0.04, { b: 0.004 }));
    }
    for (let i = 1; i * 1.6 < z * 2 - 0.6; i += 1)
      m.set(K.inked(L.hex.ruler, INK)).at(
        -x * 0.42, y, -z + i * 1.6, () => m.print(0.56, 0.56, PIC.number(((i - 1) % 12) + 1), { lift: 0.006 }),
        { ry: Math.PI },
      );
    m.set(L.metal).at(0, 0, -z + 0.06, () => m.box(x * 2 + 0.05, y * 2 + 0.05, 0.16, { b: 0.03 }));
    m.at(0, 0, z - 0.06, () => m.box(x * 2 + 0.05, y * 2 + 0.05, 0.16, { b: 0.03 }));
  },

  pencil(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    const c = L.hex.a[(s.tint + s.id) % L.hex.a.length];
    m.set(K.lacquer(c)).at(0, 0, 0.35, () => m.box(x * 2, y * 2, z * 2 - 0.7, { b: 0.1, grain: "z" }));
    m.set(K.lacquer(CREAM));
    for (const k of [1, -1]) m.at(k * (x - 0.07), y + 0.002, 0.35, () => m.box(0.1, 0.02, z * 2 - 1, { b: 0.008 }));
    m.set(L.gold).at(0, 0, -z + 0.62, () => m.box(x * 2 + 0.04, y * 2 + 0.04, 0.34, { b: 0.05 }));
    m.set(K.rubber(0xf08a9a)).at(0, 0, -z + 0.24, () => m.box(x * 1.96, y * 1.96, 0.46, { b: 0.12 }));
    m.set(K.wood(0xf0cf9c)).at(0, -0.02, z, () => m.lathe([[x * 0.98, 0], [x * 0.98, 0.02], [0.1, 1.05]], 6), {
      rx: Math.PI / 2,
      sy: 1,
      sx: 1,
      sz: y / x * 1.05,
    });
    m.set(K.plain(INK, 0.4)).at(0, -0.02, z + 0.85, () => m.lathe([[0.2, 0], [0, 0.34]], 6), {
      rx: Math.PI / 2,
      sz: 0.5,
    });
  },

  bar(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    const hue = L.scale[s.note % L.scale.length];
    m.set(K.paintOf(hue, { metal: 0.55, rough: 0.24, pat: K.BRUSHED, c2: K.darker(hue, 0.2) })).box(
      x * 2, y * 2, z * 2, { b: 0.09 },
    );
    m.set(L.gold);
    for (const k of [1, -1]) screw(m, k * (x - 0.5), y, 0, 0.17);
    m.set(L.post);
    for (const k of [1, -1]) m.at(k * (x - 0.5), -y - 0.55, 0, () => m.box(0.34, 1.1, 0.5));
  },

  spool(m, s, L) {
    const r = s.hx, y = s.hy;
    const c = L.hex.a[(s.tint * 3 + s.id) % L.hex.a.length];
    m.set(L.wood).at(0, y - 0.16, 0, () => m.cyl(r, 0.32, 32, { b: 0.08 }));
    m.at(0, -y + 0.16, 0, () => m.cyl(r, 0.32, 32, { b: 0.08 }));
    m.set(K.paintOf(c, { c2: K.darker(c, 0.35), rough: 0.8, pat: K.PAGES })).lathe([
      [r * 0.8, -y + 0.3], [r * 0.88, 0], [r * 0.8, y - 0.3],
    ], 30);
    m.set(K.stripesOf(c, K.darker(c, 0.4), 0.09)).lathe([[r * 0.81, -y + 0.3], [r * 0.89, 0], [r * 0.81, y - 0.3]], 30);
    m.set(K.inked(CREAM, c, 0.6)).at(0, y, 0, () => m.stamp(r * 0.66, PIC.label, { lift: 0.01, turn: Math.PI }));
    m.set(K.plain(INK)).at(0, y + 0.006, 0, () => m.cyl(r * 0.15, 0.03, 16, { b: 0.005 }));
  },

  board(m, s, L) {
    const { hx: x, hy: y, hz: z, face } = s;
    const c = L.hex.a[(s.tint * 2) % L.hex.a.length];
    m.set(L.wood).box(x * 2 - 0.1, y * 2 - 0.05, z * 2 - 0.05, { b: 0.08, grain: "z" });
    m.set(L.trim);
    for (const k of [1, -1]) {
      m.at(0, k * (y - 0.16), 0, () => m.box(x * 2 + 0.04, 0.32, z * 2 + 0.04, { b: 0.06 }));
      m.at(0, 0, k * (z - 0.16), () => m.box(x * 2 + 0.04, y * 2, 0.32, { b: 0.06 }));
    }
    // Arrows along the side to run on.
    m.set(K.lacquer(c)).at(face * (x - 0.04), 0, 0, () => m.box(0.06, y * 2 - 0.7, z * 2 - 0.7, { b: 0.02 }));
    const n = Math.floor((z * 2 - 1.2) / 1.5);
    m.set(K.plain(CREAM, 0.35));
    for (let i = 0; i < n; i += 1) {
      m.at(
        face * (x + 0.002), -y * 0.42, -z + 1.3 + i * 1.5,
        () =>
          m.cut([[-0.55, -0.75], [-0.1, -0.75], [0.5, 0], [-0.1, 0.75], [-0.55, 0.75], [0.05, 0]], 0.04, { b: 0.01 }),
        { ry: -Math.PI / 2 },
      );
    }
  },

  peg(m, s, L) {
    const r = s.hx, y = s.hy;
    const c = L.hex.a[(s.tint + s.id) % L.hex.a.length];
    m.set(L.wood).at(0, -0.1, 0, () => m.cyl(r * 0.86, y * 2 - 0.2, 26));
    m.set(K.lacquer(c)).at(0, y - 0.15, 0, () => m.cyl(r, 0.3, 30, { b: 0.1 }));
    m.set(L.trim).at(0, y + 0.004, 0, () => m.cyl(r * 0.72, 0.02, 26, { b: 0.008 }));
    m.set(K.lacquer(c)).at(0, y + 0.012, 0, () => m.cyl(r * 0.5, 0.02, 22, { b: 0.008 }));
  },

  pole(m, s, L) {
    const r = s.hx, y = s.hy;
    m.set(K.stripesOf(L.hex.a[0], CREAM, TAU * r / 6, 0.3)).cyl(r, y * 2, 28, { cap: false });
    m.set(L.gold).at(
      0, y + 0.1, 0,
      () =>
        m.lathe([
          [r * 1.15, -0.3], [r * 1.25, -0.1], [r * 1.15, 0.12], [r * 0.6, 0.3], [r * 0.7, 0.9], [r * 0.4, 1.5],
          [0, 1.65],
        ], 24),
    );
    m.at(0, -y, 0, () => m.cyl(r * 1.3, 0.5, 24));
  },

  tread(m, s, L) {
    slab(m, L, s.hx * 2, s.hy * 2, s.hz * 2, { top: s.tint % 2 ? L.top : L.top2 });
  },

  gear(m, s, L) {
    const r = s.hx, h = s.hy * 2;
    const c = L.hex.a[(s.tint + 1) % L.hex.a.length];
    m.set(s.tint % 2 ? L.metal2 : L.metal).gear(r + 0.24, h - 0.06, s.size, {
      deep: 0.44,
      spokes: 0,
      hole: 0.04,
      b: 0.06,
    });
    m.at(0, s.hy - 0.03, 0, () => {
      m.set(L.trim).cyl(r - 0.18, 0.06, 40, { b: 0.02 });
      m.pie(r - 0.36, 8, [K.lacquer(c), K.lacquer(K.lighter(c, 0.35))], { lift: 0.04, r0: 0.7, seg: 5 });
      m.set(L.metal);
      for (let i = 0; i < 8; i += 1)
        screw(m, Math.sin((i / 8) * TAU) * (r - 0.62), 0.04, Math.cos((i / 8) * TAU) * (r - 0.62), 0.13);
    });
    m.set(DARK).at(0, -s.hy - 0.5, 0, () => m.cyl(0.4, 1.1, 14));
  },
  axle(m, s, L) {
    m.set(L.metal2).lathe([
      [s.hx, -s.hy], [s.hx, s.hy - 0.35], [s.hx, s.hy - 0.35], [s.hx * 0.8, s.hy - 0.12], [0, s.hy],
    ], 20);
    m.set(K.lacquer(RED)).at(0, 0.2, 0, () => m.cyl(s.hx + 0.03, 0.2, 20, { cap: false }));
  },

  // Anything that sweeps: stripes and a rubber tip at each end.
  arm(m, s, L) {
    const w = s.hx * 2, d = s.hz * 2;
    const along = w > d;
    const n = along ? w : d, r = Math.min(s.hy, along ? s.hz : s.hx) * 1.1;
    m.at(0, 0, 0, () => {
      m.set(K.stripesZ(RED, CREAM, 1.1)).at(
        0, -n / 2 + r, 0, () => m.tube([[0, 0, 0], [0, n - r * 2, 0]], r, 14, { caps: false }),
      );
      m.set(K.rubber(INK));
      for (const k of [1, -1]) m.at(0, k * (n / 2 - r), 0, () => m.ball(r * 1.18, 14));
    }, along ? { rz: Math.PI / 2 } : { rx: Math.PI / 2 });
  },

  tray(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    slab(m, L, x * 2, y * 2, z * 2, { body: L.metal, trim: L.metal, lip: y * 2 - 0.02 });
    m.set(L.metal2);
    for (const k of [1, -1]) {
      m.at(
        k * (x + 0.06), 0.35, 0, () => m.cut([[-z * 0.8, -0.5], [z * 0.8, -0.5], [0.22, 0.75], [-0.22, 0.75]], 0.1),
        { ry: Math.PI / 2 },
      );
      m.at(k * (x + 0.12), 0.95, 0, () => m.cyl(0.16, 0.3, 12), { rz: Math.PI / 2 });
    }
  },

  piston(m, s, L) {
    const r = s.hx, y = s.hy;
    const c = L.hex.a[(s.tint * 2) % L.hex.a.length];
    m.set(L.metal2).at(0, -0.3, 0, () => m.cyl(r * 0.8, y * 2 - 0.6, 28, { cap: false }));
    m.set(L.metal);
    for (const k of [0.2, 0.45, 0.7]) m.at(0, y - 0.6 - k * 3, 0, () => m.cyl(r * 0.86, 0.16, 28));
    m.set(K.lacquer(c)).at(0, y - 0.34, 0, () => m.cyl(r, 0.62, 32, { b: 0.1 }));
    m.set(L.trim).at(0, y - 0.05, 0, () => m.cyl(r, 0.12, 32, { b: 0.04 }));
    m.set(L.top).at(0, y + 0.004, 0, () => m.cyl(r - 0.2, 0.024, 30, { b: 0.008 }));
    m.set(K.inked(c, CREAM)).at(0, y + 0.01, 0, () => m.stamp(r * 0.55, PIC.cog));
  },
  // The sleeve a piston slides in, which stays put.
  pistonBase(m, s, L) {
    const r = s.hx;
    m.set(L.body).at(0, s.hy - 1.6 - 1.5, 0, () => m.cyl(r * 1.08, 3, 30, { b: 0.1 }));
    m.set(L.gold).at(0, s.hy - 1.55, 0, () => m.cyl(r * 1.2, 0.34, 30, { b: 0.08 }));
    m.set(K.stripesOf(0xf2c12e, INK, 0.4)).at(0, s.hy - 1.95, 0, () => m.cyl(r * 1.1, 0.42, 30, { cap: false }));
  },

  shelf(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    slab(m, L, x * 2, y * 2, z * 2);
    if (z > 3) {
      m.set(L.post);
      for (const k of [1, -1]) m.at(k * x * 0.55, -y - 0.12, 0, () => m.box(0.3, 0.3, z * 2 - 0.5, { b: 0.05 }));
    }
  },

  // A boxing glove on a spring.
  ram(m, s, L) {
    const { hx: x, hy: y, hz: z, face } = s;
    m.at(0, 0, 0, () => {
      m.set(HZ).at(x - 0.5, 0, 0, () => m.box(1, y * 2, z * 2, { b: 0.32 }));
      m.set(K.rubber(RED)).at(x - 0.12, 0, 0, () => m.box(0.3, y * 1.7, z * 1.7, { b: 0.14 }));
      m.set(L.metal).at(x - 1.12, 0, 0, () => m.box(0.24, y * 1.7, z * 1.7, { b: 0.06 }));
      const coil = [];
      for (let i = 0; i <= 60; i += 1) {
        const u = i / 60;
        coil.push([x - 1.2 - u * (x * 2 + 2.2), Math.sin(u * TAU * 7) * 0.5, Math.cos(u * TAU * 7) * 0.5]);
      }
      m.set(L.metal2).tube(coil, 0.09, 6);
      m.set(DARK).at(-0.6 - 1.6, 0, 0, () => m.cyl(0.2, x * 2 + 2.6, 12), { rz: Math.PI / 2 });
    }, { ry: face > 0 ? 0 : Math.PI });
  },
  ramBase(m, s, L) {
    const { hx: x, hy: y, hz: z, face } = s;
    m.at(-face * (x + 1.7), 0, 0, () => {
      m.set(L.body).box(1.6, y * 2 + 0.7, z * 2 + 0.5, { b: 0.12 });
      m.set(L.gold).at(face * 0.82, 0, 0, () => m.torus(0.62, 0.13, 22, 8), { rz: Math.PI / 2 });
    });
  },

  stamper(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    m.set(L.metal2).at(0, 0.35, 0, () => m.box(x * 2 - 0.3, y * 2 - 0.7, z * 2 - 0.3, { b: 0.16 }));
    m.set(HZ).at(0, -y + 0.38, 0, () => m.box(x * 2, 0.76, z * 2, { b: 0.1 }));
    m.set(K.inked(0xcfd4da, RED, 0.35, 0.6));
    for (const k of [0, Math.PI])
      m.at(0, 0, 0, () => m.at(0, 0.35, z - 0.15, () => m.stamp(0.72, PIC.gauge), { rx: Math.PI / 2 }), { ry: k });
    m.set(L.metal).at(0, y + 1.9, 0, () => m.cyl(0.42, 3.9, 18));
    m.at(0, y + 0.1, 0, () => m.cyl(0.75, 0.3, 20));
    m.set(DARK);
    for (const k of [1, -1]) m.at(k * (x - 0.5), y + 1.6, 0, () => m.cyl(0.14, 3.2, 10));
  },

  plank(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    const n = Math.max(3, Math.round((x * 2) / 0.75));
    const w = (x * 2 - 0.2) / n;
    for (let i = 0; i < n; i += 1) {
      m.off = s.id * 1.7 + i * 5.3;
      m.set(i % 2 ? L.top : L.top2).at(
        -x + 0.1 + w * (i + 0.5), 0.06, 0, () => m.box(w - 0.03, y * 2 - 0.12, z * 2, { b: 0.04, grain: "z" }),
      );
    }
    m.off = 0;
    m.set(L.trim);
    for (const k of [1, -1]) m.at(k * (x - 0.05), 0, 0, () => m.box(0.14, y * 2, z * 2 + 0.02, { b: 0.04 }));
    m.set(L.metal);
    for (let i = 0; i * 3 < z * 2 - 1; i += 1)
      m.at(0, -y + 0.06, -z + 0.7 + i * 3, () => m.box(x * 2 + 0.1, 0.16, 0.4, { b: 0.04 }));
  },

  bob(m, s, L) {
    const r = s.hx;
    m.set(L.metal).ball(r * 0.94, 26);
    m.set(HZ).lathe([[r * 0.96, -0.26], [r * 1.03, -0.1], [r * 1.03, 0.1], [r * 0.96, 0.26]], 30);
    m.set(K.inked(CREAM, RED));
    for (const k of [0, Math.PI])
      m.at(0, 0, 0, () => m.at(0, 0, r * 0.9, () => m.stamp(0.46, PIC.sun, { lift: 0.06 }), { rx: Math.PI / 2 }), {
        ry: k,
      });
    m.set(L.metal2).at(0, r + (s.arm - r) / 2, 0, () => m.cyl(0.1, s.arm - r, 10));
    m.set(L.metal).at(0, r * 0.98, 0, () => m.cyl(0.24, 0.36, 14));
    m.at(0, s.arm, 0, () => m.cyl(0.28, 0.5, 16), { rx: Math.PI / 2 });
  },

  stage(m, s, L) {
    const r = s.hx;
    disc(m, L, r, s.hy * 2, { edge: 0.3 });
    m.at(0, s.hy, 0, () => m.pie(r - 0.5, 16, [L.top, L.top2], { r0: 1.2, lift: 0.022, seg: 4 }));
    m.set(L.gold).at(0, s.hy + 0.012, 0, () => m.torus(r * 0.62, 0.05, 48, 6));
  },
  hub(m, s, L) {
    const r = s.hx, y = s.hy;
    m.set(L.wood).lathe([
      [r * 1.1, -y], [r * 1.1, -y + 0.3], [r * 0.8, -y + 0.5], [r * 0.72, y - 0.6], [r, y - 0.35], [r, y - 0.12],
      [r * 0.6, y], [0, y + 0.05],
    ], 26);
    m.set(L.gold).at(0, y + 0.3, 0, () => m.ball(r * 0.42, 18));
    m.at(0, y - 0.26, 0, () => m.torus(r * 0.98, 0.07, 28, 8));
  },

  belt(m, s, L) {
    const { hx: x, hy: y, hz: z, belt } = s;
    const along = Math.abs(belt[1]) > Math.abs(belt[0]);
    const v = along ? belt[1] : belt[0];
    const yaw = along ? (v > 0 ? 0 : Math.PI) : (v > 0 ? Math.PI / 2 : -Math.PI / 2);
    const good = along && v > 0;
    const w = along ? x : z, len = along ? z : x;
    m.at(0, 0, 0, () => {
      m.set(K.chevron(0x3a3338, good ? 0x6fd06a : 0xf0a63a, 1.5));
      m.off = 0; // the arrows fold down the middle
      m.flow = Math.abs(v);
      m.at(0, y - 0.03, 0, () => m.box(w * 2 - 0.44, 0.06, len * 2 - 0.1, { b: 0.02, grain: "z" }));
      m.flow = 0;
    }, { ry: yaw });
    m.set(K.rubber(0x2c262b)).at(0, -0.06, 0, () => m.box(x * 2 - 0.3, y * 2 - 0.2, z * 2 - 0.3, { b: 0.16 }));
    m.set(L.trim);
    for (const k of [1, -1]) {
      m.at(k * (x - 0.1), 0.034, 0, () => m.box(0.2, y * 2 - 0.04, z * 2, { b: 0.05 }));
      m.at(0, 0.02, k * (z - 0.05), () => m.box(x * 2, y * 2 - 0.08, 0.12, { b: 0.04 }));
    }
    m.set(L.metal);
    for (let i = 0; i < Math.floor(z); i += 1)
      for (const k of [1, -1])
        m.at(k * (x + 0.02), -0.05, -z + 1 + i * 2, () => m.cyl(0.2, 0.12, 12), { rz: Math.PI / 2 });
  },

  parcel(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    const c = L.hex.a[(s.tint + s.id) % L.hex.a.length];
    m.set(K.paintOf(0xcaa06a, { c2: 0xb08850, rough: 0.8, pat: K.STONE })).box(x * 2, y * 2, z * 2, { b: 0.05 });
    m.set(K.lacquer(c)).box(0.24, y * 2 + 0.05, z * 2 + 0.05, { b: 0.02 });
    m.box(x * 2 + 0.05, y * 2 + 0.05, 0.2, { b: 0.02 });
    for (const k of [1, -1])
      m.at(k * 0.2, y + 0.14, 0, () => m.torus(0.17, 0.07, 14, 8), { rx: Math.PI / 2, rz: k * 0.5 });
  },

  flip(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    const c = L.hex.a[s.tint ? 1 : 0];
    m.set(L.metal).box(x * 2, y * 2 - 0.04, z * 2, { b: 0.06 });
    m.set(K.lacquer(c)).at(0, y - 0.03, 0, () => m.box(x * 2 - 0.2, 0.06, z * 2 - 0.2, { b: 0.025 }));
    m.set(K.inked(c, CREAM, 0.25)).at(0, y, 0, () => m.print(x * 1.3, z * 1.3, s.tint ? PIC.moon : PIC.sun), {
      ry: Math.PI,
    });
    m.set(DARK).at(0, 0, 0, () => m.cyl(0.1, x * 2 + 0.36, 10), { rz: Math.PI / 2 });
  },

  clockwall(m, s, L) {
    const { hx: x, hy: y, hz: z, face } = s;
    m.set(L.body).box(x * 2, y * 2, z * 2, { b: 0.12, grain: "z" });
    m.set(L.trim);
    for (const k of [1, -1]) m.at(0, k * (y - 0.12), 0, () => m.box(x * 2 + 0.24, 0.34, z * 2 + 0.2, { b: 0.08 }));
    const n = Math.floor(z * 2 / 3.9);
    for (let i = 0; i < n; i += 1) {
      const c = -z + 2.4 + i * 3.9;
      m.at(face * x, 0, c, () => {
        m.set(L.wood).at(0, -y + 1.45, 0, () => m.box(0.3, 1.7, 1.75, { b: 0.08 }));
        m.set(K.plain(0x171014, 0.9)).at(face * 0.1, -y + 1.45, 0, () => m.box(0.16, 1.2, 1.25, { b: 0.02 }));
        m.set(K.lacquer(L.hex.a[i % L.hex.a.length])).at(
          0, -y + 2.55, 0, () => m.cut([[-1.2, 0], [1.2, 0], [0, 0.9]], 0.44), { ry: Math.PI / 2 },
        );
        m.set(L.gold).at(face * 0.02, 1.4, 0, () => m.torus(1.12, 0.12, 32, 8), { rz: Math.PI / 2 });
        m.set(K.inked(CREAM, RED)).at(
          0, 1.4, 0, () => m.stamp(1.1, i % 2 ? PIC.clock : PIC.roman, { lift: 0.06, turn: 0 }),
          { rz: -face * Math.PI / 2, ry: 0 },
        );
        m.set(K.plain(INK));
        m.at(face * 0.1, 1.4, 0, () => {
          m.at(0, 0.32, 0, () => m.box(0.05, 0.7, 0.08, { b: 0.01 }));
          m.at(0, 0, face * 0.2, () => m.box(0.05, 0.08, 0.5, { b: 0.01 }));
        }, { rx: s.roll * 6 + i });
      });
    }
  },

  cuckoo(m, s, L) {
    const { hx: x, hy: y, hz: z, face } = s;
    m.at(0, 0, 0, () => {
      const c = L.hex.a[(s.tint * 2 + 1) % L.hex.a.length];
      m.set(HZ).at(-0.55, -0.02, 0, () => m.box(x * 2 - 0.7, y * 1.5, z * 1.5, { b: 0.12 }));
      m.set(K.lacquer(c)).at(0.12, 0.08, 0, () => m.ball(0.5, 18, { sy: 0.95 }));
      m.set(K.lacquer(RED)).at(
        0.1, 0.62, 0,
        () => m.cut([[-0.24, 0], [0.24, 0], [0.1, 0.28], [0.02, 0.12], [-0.08, 0.3], [-0.14, 0.12], [-0.3, 0.2]], 0.1),
      );
      m.set(K.lacquer(0xf5b02e)).at(0.52, 0.06, 0, () => m.lathe([[0.2, 0], [0, 0.42]], 10), { rz: -Math.PI / 2 });
      for (const k of [1, -1]) {
        m.set(K.plain(0xffffff, 0.2)).at(0.42, 0.26, k * 0.26, () => m.ball(0.14, 12));
        m.set(K.plain(INK, 0.1)).at(0.53, 0.28, k * 0.29, () => m.ball(0.07, 8));
        m.set(K.lacquer(K.lighter(c, 0.3))).at(-0.02, 0, k * 0.48, () => m.cut(K.disc(0.34, 12, 0.7), 0.08), {
          ry: k * 0.2,
        });
      }
      m.set(L.metal2).at(-1.8, -0.05, 0, () => m.cyl(0.13, 2.8, 10), { rz: Math.PI / 2 });
    }, { ry: face > 0 ? 0 : Math.PI });
  },

  jack(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    const w = x * 2;
    m.set(K.stripesOf(L.hex.a[2], L.hex.a[0], 0.55)).at(
      0, -0.1, 0, () => m.box(w - 0.2, y * 2 - 0.2, z * 2 - 0.2, { b: 0.06 }),
    );
    m.set(L.trim).at(0, -y + 0.1, 0, () => m.box(w, 0.24, z * 2, { b: 0.06 }));
    m.set(L.gold).at(0, y - 0.18, 0, () => m.box(w, 0.2, z * 2, { b: 0.06 }));
    m.set(K.lacquer(0xf5c02e)).at(0, y - 0.05, 0, () => m.cyl(w * 0.42, 0.1, 32, { b: 0.04 }));
    m.set(K.inked(0xf5c02e, RED)).at(0, y, 0, () => m.stamp(w * 0.38, PIC.arrow, { lift: 0.006, turn: Math.PI }));
    m.set(L.metal).at(x + 0.16, 0, 0, () => m.cyl(0.1, 0.4, 10), { rz: Math.PI / 2 });
    m.at(x + 0.34, 0.24, 0, () => m.box(0.1, 0.62, 0.12, { b: 0.03 }));
    m.set(K.lacquer(RED)).at(x + 0.5, 0.52, 0, () => m.ball(0.14, 10));
  },

  target(m, s, L) {
    const r = s.hx;
    disc(m, L, r, s.hy * 2, { trim: L.gold });
    m.set(K.inked(CREAM, RED)).at(0, s.hy + 0.004, 0, () => m.stamp(r - 0.24, PIC.target, { seg: 44, lift: 0.016 }));
  },

  cannon(m, s, L) {
    const r = s.hx, y = s.hy;
    // A squat mortar, its mouth the pad you stand on.
    const c = L.hex.a[4 % L.hex.a.length];
    m.set(K.tin(c)).lathe([
      [0, -y - 1.3], [r * 0.7, -y - 1.2], [r * 1.05, -y - 0.5], [r * 0.98, y - 0.5], [r * 1.16, y - 0.36],
      [r * 1.16, y - 0.05], [r * 1.02, y - 0.05], [r * 1.02, y - 0.14], [0, y - 0.14],
    ], 34);
    m.set(L.gold).at(0, y - 0.7, 0, () => m.torus(r * 1.03, 0.08, 36, 8));
    m.at(0, -y - 0.2, 0, () => m.torus(r * 1.06, 0.08, 36, 8));
    m.set(K.inked(0x3a3036, 0xf5c02e)).at(
      0, y - 0.13, 0, () => m.stamp(r * 0.98, PIC.arrow, { lift: 0.02, turn: Math.PI }),
    );
    for (const k of [1, -1]) {
      m.set(K.stripesOf(RED, CREAM, 0.5)).at(k * (r + 0.42), -y - 0.4, 0, () => m.cyl(1.15, 0.3, 28), {
        rz: Math.PI / 2,
      });
      m.set(L.gold).at(k * (r + 0.6), -y - 0.4, 0, () => m.cyl(0.3, 0.2, 16), { rz: Math.PI / 2 });
    }
  },

  drum(m, s, L) {
    const r = s.hx, y = s.hy;
    const c = L.hex.a[(s.tint * 2) % L.hex.a.length];
    m.set(K.lacquer(c)).cyl(r * 0.96, y * 2 - 0.2, 32, { cap: false });
    m.set(L.gold);
    for (const k of [1, -1]) m.at(0, k * (y - 0.14), 0, () => m.cyl(r, 0.26, 34, { b: 0.07 }));
    m.set(K.felt(0xfff3dc)).at(0, y - 0.01, 0, () => m.cyl(r * 0.9, 0.05, 32, { b: 0.02 }));
    m.set(K.inked(0xfff3dc, c, 0.8)).at(
      0, y + 0.015, 0, () => m.stamp(r * 0.5, PIC.star, { lift: 0.006, turn: Math.PI }),
    );
    // Cords laced up the side.
    const n = 10, line = [];
    for (let i = 0; i <= n * 2; i += 1) {
      const a = (i / (n * 2)) * TAU;
      line.push([Math.sin(a) * (r * 0.99), (i % 2 ? 1 : -1) * (y - 0.3), Math.cos(a) * (r * 0.99)]);
    }
    m.set(K.plain(CREAM, 0.7)).tube(line, 0.05, 6);
  },

  car(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    const c = L.hex.a[s.tint % L.hex.a.length];
    m.at(0, y * 0.35, 0, () => slab(m, { ...L, body: K.tin(c) }, x * 2, y * 1.3, z * 2, { lip: 0.2 }));
    m.set(L.gold).at(0, 0.02, 0, () => m.box(x * 2 + 0.02, 0.08, z * 2 + 0.02, { b: 0.02 }));
    for (const a of [1, -1])
      for (const b of [1, -1])
        wheelOf(m, a * (x - 0.22), -y - 0.06, b * (z - 0.75), 0.46, 0.24, K.tin(0x3a3438), L.gold);
    m.set(DARK);
    for (const b of [1, -1]) m.at(0, -0.1, b * (z + 0.12), () => m.cyl(0.1, 0.4, 8), { rx: Math.PI / 2 });
  },

  crossing(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    slab(m, L, x * 2, y * 2, z * 2);
    const c = 0.2; // where the rails run across
    m.set(K.stripesOf(0xf2c12e, INK, 0.5)).at(0, y + 0.01, c - 1.55, () => m.box(x * 2 - 0.4, 0.03, 0.26, { b: 0.01 }));
    m.at(0, y + 0.01, c + 1.55, () => m.box(x * 2 - 0.4, 0.03, 0.26, { b: 0.01 }));
    m.set(K.wood(0x7a5236)).at(0, y + 0.004, c, () => m.box(x * 2 - 0.4, 0.03, 2.6, { b: 0.01 }));
  },

  engine(m, s, L) {
    const { hx: x, hy: y, hz: z, face } = s;
    const c = L.hex.a[(s.tint * 2) % L.hex.a.length];
    m.at(0, 0, 0, () => {
      const len = x * 2;
      m.set(K.tin(c)).at(-0.1, 0, 0, () => m.cyl(z * 0.72, len - 2.6, 26), { rz: Math.PI / 2 });
      m.set(K.tin(0x2f2a30)).at(x - 0.9, 0, 0, () => m.cyl(z * 0.78, 1, 26), { rz: Math.PI / 2 });
      m.set(K.inked(CREAM, RED)).at(
        x - 0.38, 0, 0, () => m.stamp(z * 0.62, PIC.smile, { lift: 0.02, turn: -Math.PI / 2 }), { rz: -Math.PI / 2 },
      );
      m.set(L.gold);
      for (const u of [-0.55, 0, 0.55])
        m.at(u * (len / 2 - 1.6), 0, 0, () => m.torus(z * 0.74, 0.06, 28, 6), { rz: Math.PI / 2 });
      m.set(K.tin(c)).at(-x + 0.95, 0.15, 0, () => m.box(1.7, y * 2 + 0.1, z * 1.9, { b: 0.12 }));
      m.set(K.tin(0x2f2a30)).at(-x + 0.95, y + 0.28, 0, () => m.box(2.1, 0.2, z * 2.1, { b: 0.08 }));
      m.set(K.glow(0xffd07a, 1.6));
      for (const k of [1, -1]) m.at(-x + 0.95, 0.5, k * z * 0.96, () => m.box(0.9, 0.75, 0.05, { b: 0.02 }));
      m.set(L.gold).at(
        x - 1.5, y * 0.75, 0, () => m.lathe([[0.26, 0], [0.24, 0.7], [0.42, 1], [0.42, 1.1], [0.3, 1.1]], 18),
      );
      m.at(0.1, y * 0.7, 0, () => m.ball(0.42, 16));
      m.set(HZ).at(x - 0.2, -y + 0.35, 0, () => m.box(0.5, 0.7, z * 2, { b: 0.08 }));
      for (let i = 0; i < 4; i += 1)
        for (const k of [1, -1])
          m.at(-x + 0.8 + i * ((len - 1.6) / 3), -y + 0.3, k * (z - 0.1), () => {
            m.set(K.tin(RED)).cyl(0.52, 0.2, 20);
            m.set(L.gold).at(0, k * 0.1, 0, () => m.cyl(0.16, 0.1, 10));
          }, { rx: Math.PI / 2 });
      m.set(L.metal2);
      for (const k of [1, -1]) m.at(-0.1, -y + 0.35, k * (z + 0.08), () => m.box(len - 1.8, 0.14, 0.1, { b: 0.03 }));
    }, { ry: face > 0 ? 0 : Math.PI });
  },

  tray2(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    slab(m, L, x * 2, y * 2, z * 2, { edge: 0.34, trim: L.metal });
    m.set(K.dots(L.hex.top, L.hex.a[3], 1.5, 0.45)).at(
      0, y + 0.008, 0, () => m.box(x * 2 - 1.3, 0.02, z * 2 - 1.3, { b: 0.008, grain: "z" }),
    );
    m.set(L.metal);
    for (const k of [1, -1])
      m.at(
        0, -0.1, k * (z + 0.35),
        () => m.tube([[-1.4, 0, -k * 0.4], [-1.2, 0, 0], [1.2, 0, 0], [1.4, 0, -k * 0.4]], 0.14, 8),
      );
  },

  top(m, s) {
    const r = s.hx, y = s.hy;
    m.set(K.stripesOf(RED, CREAM, (TAU * r) / 8)).lathe([
      [0.1, -y + 0.1], [r * 0.95, -0.1], [r, 0.08], [r * 0.95, 0.24], [0.3, y - 0.42],
    ], 32);
    m.set(K.gold).at(0, 0.08, 0, () => m.torus(r, 0.07, 32, 8));
    m.set(K.steel).at(0, -y + 0.06, 0, () => m.lathe([[0, -0.06], [0.12, 0.1], [0.12, 0.24]], 10));
    m.set(K.lacquer(0x2f7fd0)).at(0, y - 0.24, 0, () => m.cyl(0.14, 0.5, 12));
    m.set(K.gold).at(0, y, 0, () => m.ball(0.2, 12));
  },

  bead(m, s) {
    const r = s.hx;
    m.set(HZ).ball(r, 22);
    m.set(K.gold);
    for (const k of [1, -1]) m.at(0, 0, k * r * 0.9, () => m.torus(0.22, 0.06, 16, 6), { rx: Math.PI / 2 });
  },

  merry(m, s, L) {
    const r = s.hx;
    disc(m, L, r, s.hy * 2, { trim: L.gold, edge: 0.3 });
    m.at(0, s.hy, 0, () =>
      m.pie(r - 0.36, 24, [K.lacquer(L.hex.a[4 % L.hex.a.length]), K.plain(CREAM, 0.4)], {
        r0: 2.1,
        lift: 0.02,
        seg: 3,
      }));
    m.set(K.stripesOf(L.hex.a[0], CREAM, 0.6)).at(
      0, -0.12, 0, () => m.cyl(r - 0.02, s.hy * 2 - 0.3, 60, { cap: false }),
    );
    bulbs(
      m,
      Array.from(
        { length: 40 },
        (_, i) => [Math.sin((i / 40) * TAU) * (r + 0.02), s.hy - 0.12, Math.cos((i / 40) * TAU) * (r + 0.02)],
      ),
      0.09,
    );
  },
  merrypole(m, s, L) {
    const r = s.hx, y = s.hy;
    m.set(L.gold).lathe([
      [r, -y], [r, -y + 0.4], [r * 0.86, -y + 0.6], [r * 0.86, -y + 0.6], [r * 0.86, y - 0.6], [r * 0.86, y - 0.6],
      [r, y - 0.4], [r, y],
    ], 24);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * TAU;
      m.set(K.paintOf(0xdfe8f2, { metal: 1, rough: 0.06 })).at(
        Math.sin(a) * r * 0.86, 0, Math.cos(a) * r * 0.86, () => m.box(r * 0.5, y * 2 - 1.8, 0.08, { b: 0.03 }),
        { ry: a },
      );
      m.set(K.lacquer(L.hex.a[i % 2 ? 0 : 1])).at(
        Math.sin(a) * r * 0.9, y - 0.95, Math.cos(a) * r * 0.9, () => m.cut(K.disc(0.3, 16), 0.1), { ry: a },
      );
    }
    bulbs(
      m,
      Array.from(
        { length: 16 }, (_, i) => [Math.sin((i / 16) * TAU) * r * 1.02, -y + 0.5, Math.cos((i / 16) * TAU) * r * 1.02],
      ),
      0.09,
    );
  },

  horse(m, s, L) {
    const { hx: x, face } = s;
    const c = L.hex.a[s.tint % L.hex.a.length];
    const coat = K.porcelain(s.tint % 2 ? 0xfbf4e6 : 0xe8d3b8);
    m.at(0, 0, 0, () => {
      m.set(coat).at(0, -0.02, 0, () => m.ball(0.44, 20, { sy: 0.9 }), { sx: 1.75, sy: 1, sz: 0.86 });
      m.tube([[0.52, 0.12, 0], [0.76, 0.4, 0], [0.82, 0.66, 0]], 0.24, 12, { taper: (u) => 1.05 - u * 0.35 });
      m.at(0.98, 0.72, 0, () => m.box(0.62, 0.3, 0.27, { b: 0.12 }), { rz: -0.45 });
      for (const k of [1, -1]) {
        m.at(0.78, 0.96, k * 0.09, () => m.lathe([[0.07, 0], [0, 0.2]], 8));
        m.set(K.plain(INK, 0.1)).at(0.92, 0.8, k * 0.14, () => m.ball(0.045, 8));
        m.set(coat);
      }
      const legs = [[0.5, 0.2, 0.5, 0.2], [0.42, -0.2, 0.9, -0.5], [-0.5, 0.2, -0.95, 0.3], [-0.45, -0.2, -0.6, -0.35]];
      for (const [a, b, e, f] of legs)
        m.tube([[a, -0.2, b], [e, -0.5, b], [e + f, -0.72, b]], 0.11, 8, { taper: (u) => 1.1 - u * 0.4 });
      m.set(K.lacquer(c)).at(-0.02, 0.32, 0, () => m.box(0.62, 0.22, 0.66, { b: 0.1 }));
      m.set(L.gold).at(-0.02, 0.22, 0, () => m.box(0.72, 0.1, 0.76, { b: 0.04 }));
      m.set(K.lacquer(K.darker(c, 0.2))).tube([[0.62, 0.42, 0], [0.66, 0.78, 0], [0.76, 0.98, 0]], 0.13, 8, {
        taper: (u) => 1 - u * 0.4,
      });
      m.tube([[-0.74, 0.08, 0], [-1, 0.02, 0], [-1.02, -0.42, 0]], 0.12, 8, { taper: (u) => 1.1 - u * 0.8 });
      m.set(K.stripesZ(0xffc65c, CREAM, 0.5)).tube([[0, -1.9, 0], [0, 3.1, 0]], 0.075, 10);
    }, { ry: face > 0 ? 0 : Math.PI, s: x / 1.05 });
  },

  seesaw(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    const c = L.hex.a[(s.tint * 2 + 1) % L.hex.a.length];
    m.set(K.lacquer(c)).box(x * 2, y * 2, z * 2, { b: 0.1, grain: "z" });
    m.set(L.trim);
    for (const k of [1, -1]) m.at(k * (x - 0.13), y, 0, () => m.box(0.18, 0.03, z * 2 - 0.2, { b: 0.012 }));
    for (const k of [1, -1]) {
      m.set(K.plain(CREAM, 0.35)).at(0, y, k * (z - 0.9), () => m.box(x * 2 - 0.5, 0.03, 0.9, { b: 0.012 }));
      m.set(K.lacquer(RED)).at(0, y + 0.005, k * (z - 0.9), () => m.cyl(0.36, 0.05, 20, { b: 0.015 }));
    }
  },

  barrel(m, s, L) {
    const r = s.hx, y = s.hy;
    const c = L.hex.a[(s.tint * 2) % L.hex.a.length];
    m.set(L.metal).cyl(r, y * 2, 36, { cap: false });
    // Pins round it, as in a musical box, though not so high that they catch.
    const n = 12;
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * TAU;
      m.set(i % 2 ? K.lacquer(c) : K.plain(CREAM, 0.35)).at(
        Math.sin(a) * r, 0, Math.cos(a) * r, () => m.box(r * 0.36, y * 2 - 0.5, 0.07, { b: 0.03 }), { ry: a },
      );
    }
    for (const k of [1, -1]) {
      m.set(L.trim).at(0, k * (y - 0.09), 0, () => m.cyl(r + 0.04, 0.2, 36, { b: 0.05 }));
      m.set(L.gold).at(0, k * (y + 0.12), 0, () => m.cyl(0.4, 0.4, 18));
    }
  },

  domino(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    m.set(K.lacquer(0x2b2530)).box(x * 2, y * 2, z * 2, { b: 0.12 });
    m.set(L.trim).at(0, -0.02, 0, () => m.box(x * 2 + 0.03, 0.1, z * 2 + 0.03, { b: 0.03 }));
    const a = 1 + ((s.id * 5 + 1) % 6), b = 1 + ((s.id * 3 + 4) % 6);
    for (const k of [1, -1]) {
      m.at(0, 0, 0, () => {
        m.set(K.plain(CREAM, 0.3)).at(0, y + 0.004, 0, () => m.box(0.09, 0.02, z * 1.6, { b: 0.006 }));
        m.set(K.inked(0x2b2530, CREAM, 0.2));
        m.at(-x / 2, y, 0, () => m.print(1.5, 1.5, PIC.pips(a), { lift: 0.008 }));
        m.at(x / 2, y, 0, () => m.print(1.5, 1.5, PIC.pips(b), { lift: 0.008 }));
      }, { rz: k > 0 ? 0 : Math.PI });
    }
  },

  fan(m, s, L) {
    const r = s.hx;
    m.set(L.gold).torus(r, 0.16, 40, 10);
    m.set(L.metal2);
    for (const q of [0.33, 0.66]) m.at(0, 0.1, 0, () => m.torus(r * q, 0.04, 32, 6));
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * TAU;
      m.at(Math.sin(a) * r * 0.5, 0.1, Math.cos(a) * r * 0.5, () => m.box(0.07, 0.07, r, { b: 0.02 }), { ry: a });
    }
    m.set(K.plain(0x171014, 0.9)).at(0, -0.12, 0, () => m.cyl(r, 0.04, 32, { b: 0.01 }));
  },

  numeral(m, s, L) {
    const r = s.hx, c = L.hex.a[s.tint % 2 ? 0 : 1];
    disc(m, { ...L, body: K.lacquer(c) }, r, s.hy * 2, { trim: L.gold, lip: 0.2 });
    m.set(K.inked(CREAM, c)).at(
      0, s.hy + 0.004, 0, () => m.stamp(r - 0.18, PIC.number(s.size), { lift: 0.014, turn: Math.PI }),
    );
  },
  dialhub(m, s, L) {
    disc(m, L, s.hx, s.hy * 2, { trim: L.gold });
    m.set(L.gold).at(0, s.hy + 0.2, 0, () => m.lathe([[0.7, -0.2], [0.6, 0.1], [0.3, 0.3], [0, 0.34]], 20));
  },
  hand(m, s) {
    const { hx: x, hz: z } = s;
    // Points toward the numbers; the short end balances it.
    m.set(K.stripesZ(RED, CREAM, 0.9)).at(0, 0, -0.5, () => m.box(x * 2, s.hy * 2, z * 2 - 1, { b: 0.1, grain: "z" }));
    m.set(K.lacquer(RED)).at(0, 0, z - 0.75, () => m.cut([[-0.62, -0.5], [0.62, -0.5], [0, 0.85]], s.hy * 2 + 0.03), {
      rx: Math.PI / 2,
    });
    m.set(K.gold).at(0, 0, -z + 0.35, () => m.cyl(0.55, s.hy * 2 + 0.06, 20));
  },

  seat(m, s, L) {
    const r = s.hx, c = L.hex.a[s.tint % L.hex.a.length];
    disc(m, { ...L, body: K.lacquer(c) }, r, s.hy * 2, { trim: L.gold, top: K.felt(c) });
    m.set(L.trim).at(0, s.hy + 0.02, 0, () => m.torus(r * 0.62, 0.05, 28, 6));
    const a = (s.tint / 6) * TAU;
    m.set(L.metal).at(-Math.sin(a) * 2.35, -0.23, Math.cos(a) * 2.35, () => m.box(0.34, 0.3, 3.4, { b: 0.06 }), {
      ry: -a,
    });
  },

  chute(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    slab(m, L, x * 2, y * 2, z * 2, { edge: 0.12 });
    m.set(L.top2);
    for (const k of [-1, 0, 1])
      m.at(k * 2.1, y + 0.012, 0, () => m.box(1.3, 0.02, z * 2 - 0.4, { b: 0.008, grain: "z" }));
  },
  marble(m, s) {
    m.set(K.marble([0xffffff, 0xfff0d0, 0xffffff][s.tint % 3], [RED, 0xc02040, 0xe04a1c][s.tint % 3])).ball(s.hx, 30);
  },
  curb(m, s, L) {
    m.set(L.trim).box(s.hx * 2, s.hy * 2, s.hz * 2, { b: 0.1, grain: "z" });
  },
  pocket(m, s, L) {
    slab(m, L, s.hx * 2, s.hy * 2, s.hz * 2, { top: K.felt(L.hex.a[3]) });
    m.set(L.gold).at(0, s.hy + 0.02, 0, () => m.torus(0.7, 0.05, 28, 6));
  },

  lane(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    slab(m, L, x * 2, y * 2, z * 2, {
      top: K.paintOf(L.hex.a[0], { rough: 0.6, c2: K.darker(L.hex.a[0], 0.16), pat: K.STONE }),
    });
    m.set(K.plain(CREAM, 0.45));
    for (const k of [-0.5, 0.5]) m.at(k * x * 1.25, y + 0.014, 0, () => m.box(0.09, 0.02, z * 2 - 0.5, { b: 0.006 }));
  },
  boost(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    m.set(L.gold).box(x * 2, y * 2, z * 2, { b: 0.05 });
    m.set(K.paintOf(0x1d5f7a, { c2: 0x7ff0ff, rough: 0.3, pat: K.CHEVRON, scale: 0.8, glow: 0.35 }));
    m.off = 0;
    m.flow = 4;
    m.at(0, y, 0, () => m.box(x * 2 - 0.24, 0.03, z * 2 - 0.24, { b: 0.01, grain: "z" }));
    m.flow = 0;
  },
  hurdle(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    m.set(HZ).at(0, y - 0.2, 0, () => m.box(x * 2, 0.4, z * 2, { b: 0.1 }));
    m.set(L.wood);
    for (const k of [-1, 0, 1]) m.at(k * (x - 0.2), -0.1, 0, () => m.box(0.24, y * 2 - 0.2, 0.26, { b: 0.05 }));
    for (const k of [-1, 1]) m.at(k * (x - 0.2), -y + 0.06, 0, () => m.box(0.3, 0.12, 1.3, { b: 0.04 }));
  },
  bar2(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    m.set(HZ).at(0, -y + 0.35, 0, () => m.box(x * 2, 0.7, z * 2, { b: 0.1 }));
    m.set(L.body).at(0, 0.35, 0, () => m.box(x * 2 - 0.2, y * 2 - 0.7, z * 1.4, { b: 0.06 }));
    m.set(K.inked(CREAM, L.hex.a[1]));
    m.at(0, 0.5, -z * 0.7 - 0.01, () => m.stamp(0.72, PIC.arrow, { lift: 0.02 }), { rx: -Math.PI / 2 });
    m.set(L.metal);
    for (const k of [1, -1]) m.at(k * (x - 0.3), y + 1, 0, () => m.cyl(0.1, 2, 10));
  },

  pan(m, s, L) {
    const r = s.hx, y = s.hy;
    m.set(L.metal).lathe([
      [0, -y - 0.35], [r * 0.6, -y - 0.2], [r * 0.98, y - 0.1], [r, y], [r * 0.9, y], [r * 0.9, y - 0.02],
      [0, y - 0.02],
    ], 34);
    m.set(L.trim).at(0, y - 0.01, 0, () => m.torus(r * 0.95, 0.06, 36, 8));
    m.set(K.felt(L.hex.a[(s.tint * 2) % L.hex.a.length])).at(
      0, y - 0.005, 0, () => m.cyl(r * 0.88, 0.02, 30, { b: 0.008 }),
    );
    m.set(L.metal2);
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * TAU + 0.5;
      rod(m, [Math.sin(a) * r * 0.95, y, Math.cos(a) * r * 0.95], [0, 4 + 1.3 - 1.3 + y, 0], 0.045, 6);
    }
  },

  swing(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    slab(m, L, x * 2, y * 2, z * 2, { body: L.wood });
    m.set(L.gold);
    for (const a of [1, -1])
      for (const b of [1, -1]) m.at(a * (x - 0.16), y + 0.05, b * (z - 0.16), () => m.ball(0.13, 10));
  },

  raft(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    const c = L.hex.a[(s.tint * 2 + (s.tint > 5 ? 1 : 0)) % L.hex.a.length];
    slab(m, { ...L, body: K.tin(c) }, x * 2, y * 2, z * 2, { lip: 0.2 });
    m.set(K.plain(CREAM, 0.4)).at(0, -0.12, 0, () => m.box(x * 2 - 0.1, 0.24, z * 2 - 0.1, { b: 0.03 }));
  },

  sail(m, s, L) {
    const { hx: x, hy: y } = s;
    m.set(L.wood).at(-x + 0.16, -0.45, 0, () => m.box(0.22, y * 2 + 0.9, 0.24, { b: 0.05 }));
    for (let i = 0; i <= 6; i += 1)
      m.at(0, -y + 0.1 + (i * (y * 2 - 0.2)) / 6, 0, () => m.box(x * 2, 0.1, 0.14, { b: 0.03 }));
    m.set(K.stripesZ(RED, CREAM, 1.37)).at(
      0.12, 0, 0.02, () => m.box(x * 2 - 0.3, y * 2 - 0.1, 0.06, { b: 0.02, grain: "y" }),
    );
  },
};

// ---- things that are only there to be looked at ------------------------------------------
// Drawn into the leg they belong to. `moving` ones are in world.js.

export const PROPS = {
  gantry(m, p, L) {
    const { w, h, thin } = p;
    const t = thin ? 0.32 : 0.56;
    for (const k of [1, -1]) {
      m.set(L.body).at(k * w / 2, h / 2 - 0.7, 0, () => m.box(t, h + 1.4, t, { b: 0.07 }));
      m.set(L.gold).at(k * w / 2, -0.2, 0, () => m.box(t + 0.2, 0.3, t + 0.2, { b: 0.06 }));
      m.set(L.trim).at(k * w / 2, h + 0.2, 0, () => m.ball(t * 0.62, 14));
    }
    m.set(L.body).at(0, h, 0, () => m.box(w + 0.5, thin ? 0.34 : 0.8, thin ? 0.34 : 1.2, { b: 0.08 }));
    if (!thin) {
      m.set(L.metal).at(0, h - 0.4, 0, () => m.cyl(0.8, 0.3, 20));
      bulbs(m, [-1.6, -0.8, 0, 0.8, 1.6].map((x) => [x, h, -0.66]), 0.13, 0xffb870, 2.4);
    }
  },
  pin(m, p, L) {
    m.set(L.body).at(0, 0.1, 0, () => m.cyl(0.46, 1, 20));
    m.set(L.gold).at(0, 1.05, 0, () => m.cyl(0.34, 0.5, 18));
    m.at(0, 1.4, 0, () => m.ball(0.24, 14));
  },
  track(m, p, L) {
    const { L: half, r } = p;
    const loop = (q) => {
      const pts = [];
      for (let i = 0; i <= 12; i += 1) {
        const a = (i / 12) * Math.PI;
        pts.push([Math.cos(a) * -q, 0, half + Math.sin(a) * q]);
      }
      for (let i = 0; i <= 12; i += 1) {
        const a = (i / 12) * Math.PI;
        pts.push([Math.cos(a) * q, 0, -half - Math.sin(a) * q]);
      }
      pts.push(pts[0]);
      return pts;
    };
    m.set(L.metal2);
    for (const q of [r - 1.05, r + 1.05]) m.tube(loop(q), 0.1, 6, { caps: false });
    m.set(L.post);
    const n = Math.round(half);
    for (let i = 0; i <= n; i += 1)
      for (const k of [1, -1]) m.at(k * r, -0.2, -half + (i * half * 2) / n, () => m.box(3, 0.2, 0.46, { b: 0.04 }));
    for (let i = 1; i < 8; i += 1)
      for (const e of [1, -1]) {
        const a = (i / 8) * Math.PI;
        m.at(-Math.cos(a) * r * e, -0.2, e * (half + Math.sin(a) * r), () => m.box(3, 0.2, 0.46, { b: 0.04 }), {
          ry: a,
        });
      }
  },
  crossing(m, p, L) {
    const { span } = p;
    m.set(L.metal2);
    for (const z of [-0.78, 0.78]) m.at(0, 0.09, z, () => m.box(span * 2 + 4, 0.14, 0.16, { b: 0.04 }));
    m.set(L.post);
    for (let x = -span; x <= span; x += 1.3)
      if (Math.abs(x) > 2.3) m.at(x, -0.12, 0, () => m.box(0.5, 0.2, 2.5, { b: 0.04 }));
    for (const k of [1, -1]) {
      // Tunnel mouths, for the engines to come out of and go into.
      m.at(k * (span + 1.4), 1.5, 0, () => {
        m.set(L.body).at(0, 2.1, 0, () => m.box(8.4, 1.1, 5, { b: 0.2 }));
        for (const e of [1, -1]) m.at(0, -0.4, e * 2, () => m.box(8.4, 5, 1, { b: 0.15 }));
        m.set(K.plain(0x100b10, 1)).at(k * 1.4, 0.2, 0, () => m.box(5, 3.4, 3.1, { b: 0.05 }));
        m.set(L.trim).at(
          -k * 4.15, 0, 0,
          () =>
            m.cut([
              [-2.7, -1.6], [-1.55, -1.6], [-1.55, 0.6], [-1.1, 1.35], [0, 1.65], [1.1, 1.35], [1.55, 0.6],
              [1.55, -1.6], [2.7, -1.6], [2.7, 1.4], [1.6, 2.7], [0, 3.1], [-1.6, 2.7], [-2.7, 1.4],
            ], 0.4),
          { ry: Math.PI / 2 },
        );
      });
      m.set(K.stripesZ(RED, CREAM, 0.7)).at(k * 2.7, 1, -2.2, () => m.tube([[0, -1.2, 0], [0, 1.6, 0]], 0.11, 10));
      m.set(K.bulb(0xff3a24, 3));
      m.off = k > 0 ? 0 : 20;
      m.at(k * 2.7, 2.75, -2.2, () => m.ball(0.24, 12));
      m.off = 0;
    }
  },
  post(m, p, L) {
    m.set(L.wood).at(0, -2.6, 0, () => m.cyl(0.26, 6.6, 16));
    m.set(L.gold).at(0, 0.75, 0, () => m.ball(0.34, 16));
    m.at(0, 0.3, 0, () => m.cyl(0.4, 0.24, 18));
  },
  fulcrum(m, p, L) {
    m.set(L.metal).at(0, -0.62, 0, () => m.cut([[-1.1, -0.75], [1.1, -0.75], [0.16, 0.7], [-0.16, 0.7]], 2.3), {
      ry: Math.PI / 2,
    });
    m.set(L.gold).at(0, 0.08, 0, () => m.cyl(0.18, 2.7, 12), { rz: Math.PI / 2 });
  },
  dial(m, p, L) {
    m.set(L.gold);
    for (const q of [p.r - 0.4, p.r - 3.2]) m.torus(q, 0.14, 72, 8);
    m.set(L.metal2);
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * TAU;
      m.at(Math.sin(a) * (p.r - 5), 0, Math.cos(a) * (p.r - 5), () => m.box(0.16, 0.16, 7.6, { b: 0.04 }), { ry: a });
    }
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * TAU, q = p.r - 1.8;
      m.at(Math.sin(a) * q, 0.4, Math.cos(a) * q, () => m.cyl(0.18, 0.9, 10));
    }
    m.set(L.metal).at(0, 0.2, 0, () => m.cyl(1.2, 1.2, 24));
  },
  chain(m, p, L) {
    const { L: half, r, w } = p;
    const pts = [];
    for (let i = 0; i <= 12; i += 1) {
      const a = (i / 12) * Math.PI;
      pts.push([0, half + Math.sin(a) * r, -Math.cos(a) * r]);
    }
    for (let i = 0; i <= 12; i += 1) {
      const a = (i / 12) * Math.PI;
      pts.push([0, -half - Math.sin(a) * r, Math.cos(a) * r]);
    }
    pts.push(pts[0]);
    m.set(L.metal2);
    for (const k of [1, -1]) m.tube(pts.map(([, y, z]) => [k * w / 2 + k * 0.14, y, z]), 0.1, 6, { caps: false });
    m.set(L.body);
    for (const k of [1, -1]) m.at(k * (w / 2 + 0.5), 0, 0, () => m.box(0.36, half * 2 + r * 2 + 2, 0.5, { b: 0.08 }));
  },
  cable(m, p, L) {
    m.set(L.metal2);
    for (const x of [1.9, -1.9]) rod(m, [x, 0, -p.len / 2 - 2], [x, 0, p.len / 2 + 2], 0.08, 8);
    m.set(L.body);
    for (const k of [1, -1]) {
      for (const x of [3.9, -3.9]) m.at(x, -4.4, k * (p.len / 2 + 0.6), () => m.box(0.42, 10.4, 0.42, { b: 0.08 }));
      m.at(0, 0.4, k * (p.len / 2 + 0.6), () => m.box(8.6, 0.42, 0.5, { b: 0.08 }));
    }
  },
  pegboard(m, p, L) {
    m.set(L.top).box(p.w, p.h, 0.3, { b: 0.06, grain: "y" });
    m.set(L.trim);
    for (const k of [1, -1]) {
      m.at(k * p.w / 2, 0, 0, () => m.box(0.4, p.h + 0.4, 0.5));
      m.at(0, k * p.h / 2, 0, () => m.box(p.w + 0.4, 0.4, 0.5));
    }
    m.set(K.plain(INK, 0.9));
    for (let x = -3; x <= 3; x += 1)
      for (let y = 0; y < Math.floor(p.h) - 1; y += 1)
        m.at(x, -p.h / 2 + 1 + y, -0.155, () => m.box(0.18, 0.18, 0.02, { b: 0.005 }));
  },
  beam(m, p, L) {
    // The stand; the beam itself rocks.
    m.set(L.body).at(0, -2.6, 0, () => m.cyl(0.2, 6.6, 14));
    m.set(L.gold).at(0, 0.62, 0, () => m.ball(0.3, 14));
  },
  sluice(m, p, L) {
    m.set(L.metal2);
    for (const z of [-0.8, 0.8]) rod(m, [-p.span - 2, -0.1, z], [p.span + 2, -0.1, z], 0.13, 8);
    m.set(L.post);
    for (let x = -p.span; x <= p.span; x += 2.2) m.at(x, -0.34, 0, () => m.box(0.3, 0.24, 2.2, { b: 0.04 }));
    for (const k of [1, -1])
      m.at(k * (p.span + 1.6), 1, 0, () => {
        m.set(L.body).box(3.6, 3.4, 3, { b: 0.14 });
        m.set(L.gold).at(-k * 1.8, 0, 0, () => m.box(0.14, 2.2, 2.7, { b: 0.05 }));
        m.set(K.stripesZ(0xf2c12e, INK, 0.5)).at(
          -k * 1.86, 0.1, 0, () => m.box(0.08, 1.8, 2.3, { b: 0.03, grain: "z" }),
        );
      });
  },
  mill(m, p, L) {
    const k = p.side;
    m.set(L.gold).at(0, 0, 0.1, () => m.cyl(0.52, 0.8, 20), { rx: Math.PI / 2 });
    m.at(0, 0, -0.4, () => m.ball(0.42, 16));
    m.set(L.metal2).at(0, 0, 0.9, () => m.cyl(0.24, 1.4, 14), { rx: Math.PI / 2 });
    m.set(L.wood).at(k * 3.4, 0, 1.2, () => m.box(6.8, 0.5, 0.5, { b: 0.1 }));
    m.at(k * 6.8, -4.2, 1.2, () => {
      m.set(L.body).lathe([[2.3, -5], [2.2, -4.6], [1.6, 3.4], [1.75, 3.6]], 10);
      m.set(K.lacquer(L.hex.a[0])).at(0, 3.6, 0, () => m.lathe([[1.95, 0], [1.6, 0.9], [0.5, 2], [0, 2.1]], 20));
      m.set(K.inked(0xffd98a, INK)).at(0, 0.8, -1.86, () => m.print(0.9, 1.1, PIC.window, { lift: 0.02 }), {
        rx: -Math.PI / 2 - 0.08,
      });
    });
  },
  // The way out: an arch to run under, with the bell to ring.
  bell(m, p, L) {
    const r = 4.4;
    for (const k of [1, -1]) {
      m.set(L.wood).at(
        k * r, 2.4, 1.6,
        () => m.lathe([[0.6, -2.4], [0.6, -2], [0.34, -1.8], [0.3, 1.6], [0.5, 1.9], [0.5, 2.2], [0.3, 2.4]], 18),
      );
      m.set(L.gold).at(k * r, 5, 1.6, () => m.ball(0.42, 18));
    }
    const arch = [];
    for (let i = 0; i <= 24; i += 1) {
      const a = (i / 24) * Math.PI;
      arch.push([Math.cos(a) * r, 4.6 + Math.sin(a) * 3.2, 1.6]);
    }
    m.set(K.stripesZ(L.hex.a[0], CREAM, 1)).tube(arch, 0.3, 12);
    bulbs(m, arch.filter((_, i) => i % 2 === 1).map(([x, y, z]) => [x * 1.06, y + 0.3, z]), 0.15, 0xffd98a, 3.4);
    m.set(L.gold).at(0, 8.5, 1.6, () => m.cut(K.star(5, 0.9), 0.3));
  },
};

// The stone, timber or pipe that holds a platform up, down into the mist.
export function support(m, L, x, y, z, down, wide, cos, sin) {
  const h = Math.max(2, y - down);
  const r = Math.min(0.62, 0.2 + wide * 0.09);
  m.at(x, y, z, () => {
    if (L.hang) { // hung on cords from somewhere above
      m.set(L.cord);
      for (const k of [1, -1])
        rod(
          m, [k * wide * 0.97 * cos, 0.3, -k * wide * 0.97 * sin], [k * wide * 1.25 * cos, 70, -k * wide * 1.25 * sin],
          0.04, 5,
        );
      return;
    }
    m.set(L.gold).at(0, -0.3, 0, () => m.lathe([[r, -0.5], [r * 1.7, -0.1], [r * 2.4, 0.1], [r * 2.4, 0.3]], 16));
    m.set(L.post).at(0, -h / 2 - 0.4, 0, () => m.cyl(r, h, 14, { cap: false }));
    for (let i = 1; i * 7 < h; i += 1)
      m.set(L.gold).at(0, -i * 7, 0, () => m.lathe([[r, -0.35], [r * 1.45, -0.15], [r * 1.45, 0.15], [r, 0.35]], 14));
  });
}
