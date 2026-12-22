// What the later set pieces look like: the ice rink, the cranes, the helter-skelter, the
// pinball table and so on. The same rules hold as in pieces.js: a light edge to stand on, red
// and white stripes on whatever hurts.

import * as K from "../render/mold.js";
import { PIC } from "../render/paint.js";
import { CREAM, DARK, HZ, INK, RED, bulbs, disc, rod, screw, slab } from "./pieces.js";

const TAU = Math.PI * 2;
const YELLOW = 0xf2c12e;

// A sheet bent to a profile, a list of [across, up], and run along a line of points. Seen
// from above it is `inside`, from below `outside`.
function gutter(m, pts, profile, inside, outside) {
  const n = pts.length, w = profile.length;
  const rows = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], flat = Math.hypot(d[0], d[2]) || 1, long = Math.hypot(...d);
    const r = [d[2] / flat, 0, -d[0] / flat]; // to the right
    const u = [-d[0] * d[1] / flat / long, flat / long, -d[2] * d[1] / flat / long];
    return { p, r, u };
  });
  for (const [side, paint] of [[1, inside], [-1, outside]]) {
    m.set(paint);
    const v = rows.map(({ p, r, u }, i) => profile.map(([x, y], j) => {
      const e = profile[Math.max(0, j - 1)], f = profile[Math.min(w - 1, j + 1)];
      const dx = f[0] - e[0], dy = f[1] - e[1], l = Math.hypot(dx, dy);
      const nx = (-dy / l) * side, ny = (dx / l) * side;
      const t = y - (side < 0 ? 0.07 : 0);
      return m.vert(
        p[0] + r[0] * x + u[0] * t, p[1] + u[1] * t, p[2] + r[2] * x + u[2] * t, r[0] * nx + u[0] * ny, u[1] * ny,
        r[2] * nx + u[2] * ny, x, 0, i * 0.5,
      );
    }));
    for (let i = 0; i < n - 1; i += 1)
      for (let j = 0; j < w - 1; j += 1) {
        if (side > 0) m.quad(v[i][j], v[i + 1][j], v[i + 1][j + 1], v[i][j + 1]);
        else m.quad(v[i][j], v[i][j + 1], v[i + 1][j + 1], v[i + 1][j]);
      }
  }
}

// The same line of points, moved sideways and up.
const beside = (pts, x, y) => pts.map((p, i) => {
  const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
  const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1;
  return [p[0] + (dz / l) * x, p[1] + y, p[2] - (dx / l) * x];
});

// Four posts and the braces between them, standing on y = 0.
function lattice(m, w, h, post, brace, step = w * 1.15) {
  m.set(post);
  for (const a of [1, -1])
    for (const b of [1, -1]) m.at(a * w / 2, h / 2, b * w / 2, () => m.box(0.13, h, 0.13, { b: 0.03 }));
  m.set(brace);
  const n = Math.max(1, Math.round(h / step));
  for (let i = 0; i < n; i += 1) {
    const y0 = (i / n) * h, y1 = ((i + 1) / n) * h, k = i % 2 ? 1 : -1;
    for (const e of [1, -1]) {
      rod(m, [k * w / 2, y0, e * w / 2], [-k * w / 2, y1, e * w / 2], 0.045, 5);
      rod(m, [e * w / 2, y0, -k * w / 2], [e * w / 2, y1, k * w / 2], 0.045, 5);
    }
  }
}

export const SKINS2 = {
  // ---- rink
  ice(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    const c = K.mix(L.hex.top, 0x7cc4ee, 0.85);
    slab(m, L, x * 2, y * 2, z * 2, {
      edge: 0.22,
      body: K.frost(0x8ac4e8),
      trim: K.frost(0xffffff),
      top: K.paintOf(c, { c2: K.lighter(c, 0.4), rough: 0.07, metal: 0.12, pat: K.MARBLE }),
    });
    for (const e of [-1, 1]) {
      m.set(K.inked(0xeaf6ff, L.hex.a[e > 0 ? 0 : 1], 0.1)).at(
        0, y + 0.012, e * (z - 3.6), () => m.stamp(2.1, PIC.target, { seg: 40 }),
      );
      m.set(K.plain(L.hex.a[e > 0 ? 0 : 1], 0.12)).at(
        0, y + 0.012, e * (z - 0.9), () => m.box(x * 2 - 0.6, 0.012, 0.12, { b: 0.004 }),
      );
    }
    // Where others have been.
    m.set(K.plain(0xffffff, 0.3));
    for (let i = 0; i < 7; i += 1) {
      const a = ((s.roll * 97 + i * 0.37) % 1 - 0.5) * x * 1.3, b = (((s.roll * 31 + i * 0.61) % 1) - 0.5) * z * 1.5;
      m.tube([0, 1, 2, 3, 4].map((j) => [a + Math.sin(j * 0.8 + i) * 0.5, y + 0.012, b + j * 0.7]), 0.018, 4, {
        caps: false,
      });
    }
  },
  stone(m, s, L) {
    const r = s.hx, y = s.hy;
    m.set(K.stone(0xaeb4c0, 0x7c8494)).lathe([
      [0, -y], [r * 0.72, -y], [r * 0.96, -y + 0.16], [r * 0.99, 0], [r * 0.96, y - 0.16], [r * 0.7, y], [0, y],
    ], 30);
    m.set(HZ).lathe([[r * 0.97, -0.24], [r * 1.02, -0.16], [r * 1.02, 0.16], [r * 0.97, 0.24]], 32);
    m.set(K.lacquer(L.hex.a[s.tint % 4])).at(0, y + 0.02, 0, () => m.cyl(r * 0.5, 0.08, 24));
    m.tube([[-0.3, y, 0], [-0.3, y + 0.34, 0], [-0.1, y + 0.46, 0], [0.56, y + 0.46, 0]], 0.1, 8);
  },

  // ---- escalator
  step(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    m.set(DARK).at(0, -0.05, 0, () => m.box(x * 2 - 0.04, y * 2 - 0.1, z * 2, { b: 0.03 }));
    m.set(K.paintOf(s.tint ? 0xc8ced6 : 0xb4bcc6, { c2: 0x767e8a, metal: 0.7, rough: 0.34, pat: K.PAGES })).at(
      0, y - 0.05, 0, () => m.box(x * 2, 0.1, z * 2, { b: 0.02, grain: "z" }),
    );
    m.set(K.plain(YELLOW, 0.4));
    for (const k of [1, -1]) m.at(0, y - 0.02, k * (z - 0.05), () => m.box(x * 2 - 0.1, 0.07, 0.08, { b: 0.015 }));
    m.set(L.trim).at(0, y - 0.24, -z + 0.01, () => m.box(x * 2 - 0.3, 0.06, 0.04, { b: 0.01 }));
  },
  banister(m, s, L) {
    const { hx: x, hy: y, hz: z, face } = s;
    m.set(L.body).box(x * 2, y * 2 - 0.2, z * 2, { b: 0.08, grain: "z" });
    m.set(L.gold).at(0, -y + 0.12, 0, () => m.box(x * 2 + 0.08, 0.22, z * 2 + 0.05, { b: 0.05 }));
    m.set(K.glow(0xffd9a0, 1.1)).at(0, y - 0.22, 0, () => m.box(x * 2 + 0.03, 0.09, z * 2 - 0.3, { b: 0.02 }));
    // The handrail goes round with the stairs.
    m.set(K.rubber(INK)).at(0, y - 0.03, 0, () => m.box(x * 2 + 0.1, 0.18, z * 2 + 0.1, { b: 0.08, grain: "z" }));
    for (const k of [1, -1]) m.at(0, y - 0.4, k * z, () => m.cyl(0.42, x * 2 + 0.1, 18), { rz: Math.PI / 2 });
    m.set(K.lacquer(L.hex.a[2]));
    for (let i = 0; i * 1.7 < z * 2 - 2; i += 1)
      m.at(face * (x + 0.005), -0.1, -z + 1.3 + i * 1.7, () => m.box(0.04, y * 1.1, 1.3, { b: 0.015 }));
  },

  // ---- cranes
  load(m, s, L) {
    const { hx: x, hy: y, hz: z, arm: R } = s;
    slab(m, L, x * 2, y * 2, z * 2, { body: L.wood });
    const top = 4.5, jib = 5.3;
    m.set(L.gold);
    for (const a of [1, -1])
      for (const b of [1, -1]) m.at(a * (x - 0.18), y + 0.06, b * (z - 0.18), () => m.ball(0.14, 10));
    m.set(L.metal2);
    for (const a of [1, -1])
      for (const b of [1, -1]) rod(m, [a * (x - 0.18), y, b * (z - 0.18)], [0, top, 0], 0.045, 6);
    rod(m, [0, top + 0.2, 0], [0, jib, 0], 0.06, 6);
    m.set(K.tin(YELLOW)).at(0, top + 0.1, 0, () => m.box(0.5, 0.5, 0.26, { b: 0.08 }));
    // The jib runs back over the mast, to a weight on the far side.
    const c = K.tin(L.hex.a[(s.tint * 2) % L.hex.a.length]), far = R + 3.1;
    m.set(c);
    for (const k of [1, -1]) rod(m, [k * 0.38, jib, -0.9], [k * 0.38, jib, far], 0.085, 6);
    rod(m, [0, jib + 0.66, -0.3], [0, jib + 0.66, far], 0.085, 6);
    const n = 11;
    for (let i = 0; i < n; i += 1) {
      const a = -0.9 + (i / n) * (far + 0.9), b = a + (far + 0.9) / n / 2, e = a + (far + 0.9) / n;
      for (const k of [1, -1]) {
        rod(m, [k * 0.38, jib, a], [0, jib + 0.66, b], 0.04, 5);
        rod(m, [0, jib + 0.66, b], [k * 0.38, jib, e], 0.04, 5);
      }
    }
    m.set(K.stone(0x8a8e98)).at(0, jib - 0.45, far - 0.5, () => m.box(1.3, 1.1, 1, { b: 0.1 }));
    m.set(c).at(0, jib - 0.45, R, () => m.box(1.5, 1.1, 1.5, { b: 0.12 }));
    m.set(K.glow(0xffe0a0, 1.3)).at(0, jib - 0.4, R - 0.76, () => m.box(1, 0.6, 0.06, { b: 0.02 }));
    m.set(L.metal2);
    rod(m, [0, jib, R], [0, jib + 2.1, R], 0.1, 6);
    rod(m, [0, jib + 2.1, R], [0, jib + 0.66, 0], 0.04, 5);
    rod(m, [0, jib + 2.1, R], [0, jib + 0.66, far - 0.4], 0.04, 5);
    m.set(K.bulb(0xff3a24, 3)).at(0, jib + 2.2, R, () => m.ball(0.17, 10));
  },
  mast(m, s, L) {
    const h = s.hy * 2;
    m.at(0, -s.hy, 0, () => lattice(m, 0.86, h - 1, K.tin(L.hex.a[(s.tint * 2) % L.hex.a.length]), L.metal2));
    m.set(L.gold).at(0, s.hy - 0.9, 0, () => m.cyl(0.8, 0.3, 20));
    m.at(0, -s.hy, 0, () => m.cyl(0.85, 0.4, 20));
  },

  // ---- helter-skelter
  tower(m, s, L) {
    const r = s.hx, y = s.hy, [a, b] = [L.hex.a[0], L.hex.a[1]];
    m.set(K.stripesOf(a, CREAM, (TAU * r) / 9)).lathe([[r * 1.12, -y], [r, y - 0.6]], 36);
    m.set(L.gold);
    for (const u of [-1, -0.36, 0.28])
      m.at(0, u * y * 0.94, 0, () => m.torus(r * (1.06 - u * 0.06) + 0.04, 0.12, 40, 8));
    m.set(L.trim).at(0, y - 0.45, 0, () => m.cyl(r + 0.35, 0.34, 40));
    // Posts, and a roof with somebody's flag on it.
    m.set(L.gold);
    for (let i = 0; i < 8; i += 1) {
      const t = (i / 8) * TAU;
      rod(m, [Math.sin(t) * r, y - 0.4, Math.cos(t) * r], [Math.sin(t) * r, y + 1.5, Math.cos(t) * r], 0.08, 6);
    }
    m.set(K.stripesOf(b, CREAM, (TAU * r) / 9)).at(
      0, y + 1.5, 0, () => m.lathe([[r + 0.5, -0.12], [r + 0.5, 0], [r * 0.5, 1.5], [0.15, 3.3]], 36),
    );
    m.set(L.gold).at(0, y + 4.9, 0, () => m.ball(0.3, 14));
    rod(m, [0, y + 4.8, 0], [0, y + 6.6, 0], 0.05, 6);
    m.set(K.lacquer(a)).at(0.62, y + 6.2, 0, () => m.cut([[-0.6, -0.36], [0.7, 0], [-0.6, 0.36]], 0.06));
    bulbs(
      m,
      Array.from(
        { length: 24 },
        (_, i) => [Math.sin((i / 24) * TAU) * (r + 0.52), y + 1.42, Math.cos((i / 24) * TAU) * (r + 0.52)],
      ),
      0.12,
    );
    m.set(K.inked(0xffd98a, INK));
    for (let i = 0; i < 6; i += 1) {
      const t = i * 2.1, h = y - 2.2 - i * ((y * 2 - 4) / 6);
      m.at(
        Math.sin(t) * (r + 0.1), h, Math.cos(t) * (r + 0.1),
        () => m.at(0, 0, 0, () => m.print(0.8, 1, PIC.window, { lift: 0.03 }), { rx: Math.PI / 2 }), { ry: t },
      );
    }
  },

  // ---- propellers
  blade(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    const c = L.hex.a[(s.tint * 2 + 1) % L.hex.a.length];
    slab(m, L, x * 2, y * 2, z * 2, { body: K.lacquer(c), top: s.tint % 2 ? L.top : L.top2 });
    m.set(K.stripesOf(YELLOW, INK, 0.4));
    for (const k of [1, -1]) m.at(0, y + 0.012, k * (z - 0.62), () => m.box(x * 2 - 0.42, 0.02, 0.62, { b: 0.008 }));
    m.set(L.gold).at(0, y + 0.012, 0, () => m.torus(x * 0.62, 0.06, 28, 6));
    m.set(K.inked(c, CREAM)).at(0, y + 0.012, 0, () => m.stamp(x * 0.56, PIC.cog));
    m.set(L.metal).at(0, -y - 0.5, 0, () => m.lathe([[0, -0.9], [0.34, -0.75], [0.62, -0.2], [0.62, 0.5]], 20));
  },

  // ---- chaser
  pixel(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    const c = K.darker(L.scale[s.tint % L.scale.length], 0.4);
    m.set(DARK).at(0, -0.06, 0, () => m.box(x * 2 - 0.12, y * 2 - 0.1, z * 2 - 0.12, { b: 0.05 }));
    m.set(L.trim).at(0, y - 0.1, 0, () => m.box(x * 2, 0.2, z * 2, { b: 0.05 }));
    m.set(K.paintOf(c, { c2: K.darker(c, 0.3), rough: 0.3, pat: K.CHECKS, scale: 0.52, glow: 0.12 })).at(
      0, y - 0.005, 0, () => m.box(x * 2 - 0.36, 0.05, z * 2 - 0.36, { b: 0.015 }),
    );
  },

  // ---- pinball
  table(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    const [a, b, c, e] = L.hex.a, bg = K.darker(b, 0.45);
    slab(m, L, x * 2, y * 2, z * 2, {
      edge: 0.1,
      top: K.paintOf(bg, { c2: K.lighter(bg, 0.12), rough: 0.16, pat: K.DOTS, scale: 1.1 }),
    });
    m.at(0, y + 0.012, 0, () => {
      m.at(0, 0, 0.1, () => m.pie(3.1, 20, [K.lacquer(a), K.lacquer(c)], { r0: 1.3, lift: 0.004 }));
      m.set(K.inked(bg, CREAM, 0.2)).at(0, 0, z - 2.2, () => m.stamp(1.25, PIC.star, { turn: Math.PI }));
      m.set(K.lacquer(e));
      for (const k of [1, -1]) for (const u of [-3.1, 3.3]) m.at(k * 3.1, 0, u, () => m.torus(1.5, 0.07, 30, 6));
      m.set(K.plain(CREAM, 0.25));
      for (const k of [1, -1]) {
        m.at(k * 4.75, 0, 0, () => m.box(0.08, 0.02, z * 2 - 2, { b: 0.006 }));
        for (let i = 0; i < 3; i += 1)
          m.at(
            k * 1.5, 0, -z + 1.4 + i * 1.05,
            () => m.cut([[-0.42, -0.3], [0, 0.42], [0.42, -0.3], [0, -0.08]], 0.02, { b: 0.006 }), {
              rx: Math.PI / 2,
              rz: 0,
              ry: 0,
            },
          );
      }
    });
    for (const k of [1, -1])
      bulbs(
        m, Array.from({ length: 13 }, (_, i) => [k * 4.75, y + 0.06, -z + 1.6 + i * ((z * 2 - 3.2) / 12)]), 0.11,
        [0xffd98a, 0x8af0ff][k > 0 ? 0 : 1], 3,
      );
  },
  bumper(m, s, L) {
    const r = s.hx, y = s.hy, c = L.hex.a[Math.abs(s.tint) % 3];
    m.set(L.metal).at(0, -y + 0.1, 0, () => m.cyl(r * 0.96, 0.2, 28));
    m.set(HZ).at(0, -0.1, 0, () => m.cyl(r * 0.84, y * 2 - 0.6, 28, { cap: false }));
    m.set(K.rubber(RED));
    for (const k of [-0.42, 0.12]) m.at(0, k, 0, () => m.torus(r * 0.9, 0.11, 32, 8));
    m.set(K.lacquer(c)).at(
      0, y - 0.32, 0, () => m.lathe([[r * 0.8, -0.14], [r, 0], [r, 0.1], [r * 0.8, 0.3], [0, 0.32]], 30),
    );
    m.set(K.inked(c, CREAM, 0.2)).at(0, y, 0, () => m.stamp(r * 0.62, PIC.star, { lift: 0.012, turn: Math.PI }));
    bulbs(
      m,
      Array.from(
        { length: 10 }, (_, i) => [Math.sin((i / 10) * TAU) * r * 0.99, y - 0.26, Math.cos((i / 10) * TAU) * r * 0.99],
      ),
      0.09, 0xffe6b0, 4,
    );
  },
  steelie(m, s) {
    const r = s.hx;
    m.set(K.paintOf(0xeef3f8, { metal: 1, rough: 0.07 })).ball(r * 0.98, 26);
    m.set(HZ).lathe([[r * 0.99, -0.16], [r * 1.02, -0.1], [r * 1.02, 0.1], [r * 0.99, 0.16]], 26);
  },

  // ---- wave
  ripple(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    const c = L.scale[s.note % L.scale.length];
    slab(m, L, x * 2, y * 2, z * 2, {
      body: K.lacquer(c),
      trim: K.lacquer(0xfffaf0),
      top: K.plain(0xfff6e6, 0.22),
      edge: 0.12,
    });
    if ([0, 1, 3, 4, 5].includes(s.tint % 7))
      m.set(K.lacquer(INK)).at(-x * 0.5, y + 0.012, 0, () => m.box(x * 0.9, 0.05, z * 1.05, { b: 0.02 }));
    m.set(K.lacquer(c)).at(x * 0.55, y + 0.012, 0, () => m.cyl(0.24, 0.03, 18, { b: 0.01 }));
  },

  // ---- drawbridge
  leaf(m, s, L) {
    const { hx: x, hy: y, hz: z, face } = s;
    const n = 6, w = (z * 2 - 0.1) / n;
    m.set(L.body).at(0, -0.08, 0, () => m.box(x * 2 - 0.3, y * 2 - 0.2, z * 2 - 0.1, { b: 0.05 }));
    for (let i = 0; i < n; i += 1) {
      m.off = s.id + i * 5.1;
      m.set(i % 2 ? L.top : L.top2).at(
        0, y - 0.1, -z + 0.05 + w * (i + 0.5), () => m.box(x * 2 - 0.24, 0.2, w - 0.04, { b: 0.03, grain: "x" }),
      );
    }
    m.off = 0;
    m.set(L.trim);
    for (const k of [1, -1]) m.at(k * (x - 0.09), 0.01, 0, () => m.box(0.18, y * 2, z * 2, { b: 0.04 }));
    m.set(K.stripesOf(YELLOW, INK, 0.4)).at(
      0, 0.01, face * (z - 0.16), () => m.box(x * 2 - 0.3, y * 2, 0.3, { b: 0.05 }),
    );
    m.set(L.metal);
    for (const k of [1, -1]) {
      m.at(k * x * 0.5, y + 0.012, 0, () => m.box(0.26, 0.03, z * 2 - 0.9, { b: 0.01 }));
      for (let i = -2; i <= 2; i += 1) screw(m, k * x * 0.5, y + 0.02, i * z * 0.38, 0.09);
    }
    m.at(0, -y + 0.1, -face * z, () => m.cyl(0.24, x * 2 + 0.5, 14), { rz: Math.PI / 2 });
  },

  // ---- logs, lying down: their length is up the page here
  log(m, s, L) {
    const r = s.hx, y = s.hy, c = L.hex.a[(s.tint * 2) % L.hex.a.length];
    m.set(L.wood).cyl(r, y * 2, 34, { cap: false });
    const n = 10;
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * TAU;
      m.set(i % 2 ? K.lacquer(c) : L.trim).at(
        Math.sin(a) * r, 0, Math.cos(a) * r, () => m.box(r * 0.3, y * 2 - 0.7, 0.07, { b: 0.03 }), { ry: a },
      );
    }
    logEnds(m, s, L);
  },
  logBase(m, s, L) {
    for (const k of [1, -1])
      m.at(0, k * (s.hy + 0.62), 0, () => {
        m.set(L.body).at(0, 0, 4.2, () => m.box(0.5, 0.36, 9, { b: 0.07 }));
        m.set(L.gold).box(0.8, 0.44, 0.8, { b: 0.1 });
      });
  },

  // ---- mushrooms
  mushroom(m, s, L) {
    const r = s.hx, y = s.hy, c = L.hex.a[(s.tint * 2) % L.hex.a.length];
    m.set(K.paintOf(CREAM, { c2: 0xd8c4a4, rough: 0.8, pat: K.PAGES })).lathe([
      [r * 0.24, -y - 0.16], [r * 0.94, -y + 0.06],
    ], 34);
    m.set(K.dots(c, CREAM, 1.35, 0.32)).lathe([
      [r * 0.9, -y], [r * 1.02, -y + 0.16], [r * 1.02, -y + 0.38], [r * 0.9, y - 0.02], [r * 0.62, y + 0.14],
      [r * 0.3, y + 0.2], [0, y + 0.21],
    ], 38);
  },
  mushroomBase(m, s) {
    const r = s.hx;
    m.set(K.plain(CREAM, 0.7)).at(
      0, -s.hy - 0.1, 0, () => m.lathe([[r * 0.5, -14], [r * 0.34, -8], [r * 0.24, -3], [r * 0.26, 0]], 20),
    );
    m.at(0, -s.hy - 0.9, 0, () => m.lathe([[r * 0.42, -0.34], [r * 0.4, -0.3], [r * 0.25, 0.1]], 22));
  },

  // ---- popcorn
  popper(m, s, L) {
    const { hx: x, hy: y } = s, w = x * 2, a = L.hex.a[s.tint % 4];
    // A carton: five stripes to a side, narrower at the foot.
    const lo = [x * 0.74, -y - 1.7], hi = [x * 0.97, y - 0.12];
    for (let e = 0; e < 4; e += 1)
      m.at(0, 0, 0, () => {
        for (let i = 0; i < 5; i += 1) {
          const p = i * 0.4 - 1, q = p + 0.4;
          m.set(i % 2 ? K.plain(CREAM, 0.4) : K.plain(a, 0.4));
          m.quad(
            ...[[p, lo], [q, lo], [q, hi], [p, hi]].map(([u, [r, h]]) => m.vert(u * r, h, r, 0, -0.1, 1, u, h, 0)),
          );
        }
      }, { ry: e * Math.PI / 2 });
    m.set(L.gold).at(0, y - 0.1, 0, () => m.box(w + 0.06, 0.2, w + 0.06, { b: 0.06 }));
    // Some of it gets away.
    m.set(K.plain(0xfff4d0, 0.7));
    for (let i = 0; i < 20; i += 1) {
      const e = i % 4, u = ((i * 0.618 + s.roll) % 1 - 0.5) * (w - 0.3), v = x - 0.16;
      m.at(e < 2 ? u : (e - 2.5) * 2 * v, y + 0.08, e < 2 ? (e - 0.5) * 2 * v : u, () => {
        m.ball(0.17, 8);
        m.at(0.13, 0.05, 0.06, () => m.ball(0.12, 7));
      });
    }
    m.set(K.lacquer(0xf5c02e)).at(0, y - 0.02, 0, () => m.cyl(w * 0.38, 0.1, 32, { b: 0.04 }));
    m.set(K.inked(0xf5c02e, RED)).at(
      0, y + 0.03, 0, () => m.stamp(w * 0.34, PIC.arrow, { lift: 0.006, turn: Math.PI }),
    );
  },

  // ---- gliders: a flying carpet, unless the room has something better
  glider(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    const c = L.hex.a[(s.tint * 2) % L.hex.a.length], e = L.hex.a[(s.tint * 2 + 1) % L.hex.a.length];
    m.set(K.felt(CREAM)).box(x * 2, y * 2 - 0.1, z * 2, { b: 0.1 });
    m.set(K.felt(c)).at(0, y - 0.04, 0, () => m.box(x * 2 - 0.36, 0.07, z * 2 - 0.36, { b: 0.02 }));
    m.set(K.felt(e)).at(0, y, 0, () => m.box(x * 2 - 1, 0.03, z * 2 - 1, { b: 0.01 }));
    m.set(K.inked(e, 0xffd98a, 0.8)).at(
      0, y + 0.018, 0, () => m.stamp(0.95, [PIC.sun, PIC.moon, PIC.star, PIC.crown][s.tint % 4], { turn: Math.PI }),
    );
    m.set(K.rope());
    for (const k of [1, -1])
      for (let i = 0; i < 10; i += 1)
        rod(
          m, [-x + 0.16 + i * ((x * 2 - 0.32) / 9), 0, k * z],
          [-x + 0.16 + i * ((x * 2 - 0.32) / 9), -0.12, k * (z + 0.34)], 0.045, 5,
        );
    m.set(L.gold);
    for (const a of [1, -1])
      for (const b of [1, -1])
        m.at(
          a * (x - 0.04), -0.14, b * (z + 0.06),
          () => m.lathe([[0.16, -0.42], [0.12, -0.1], [0.06, 0], [0.12, 0.14], [0, 0.24]], 10),
        );
  },

  // ---- skipping ropes. The axis they turn about is above them here.
  rope(m, s) {
    const h = 2.4 - 0.26, w = 3.3;
    const pts = [];
    for (let i = 0; i <= 28; i += 1) {
      const u = (i / 28) * 2 - 1;
      pts.push([u * w, h * Math.abs(u) ** 5 - 0.03, 0]);
    }
    m.set(K.stripesZ(RED, CREAM, 1.05)).tube(pts, 0.17, 10);
    m.set(K.gold);
    for (const k of [1, -1]) m.at(k * w, h, 0, () => m.cyl(0.24, 0.5, 14), { rz: Math.PI / 2 });
  },

  // ---- dice
  die(m, s, L) {
    const w = s.hx * 2, a = L.hex.a[(s.tint * 2) % L.hex.a.length], c = K.light(a) > 0.6 ? K.darker(a, 0.5) : a;
    m.set(K.lacquer(0xe8dcc4)).box(w, w, w, { b: 0.26 });
    m.set(K.inked(0xe8dcc4, c, 0.18));
    [[0, 0], [Math.PI / 2, 0], [-Math.PI / 2, 0], [0, Math.PI / 2], [0, -Math.PI / 2], [Math.PI, 0]].forEach(
      ([rx, rz], i) => {
        m.at(
          0, 0, 0,
          () => m.at(0, w / 2, 0, () => m.print(w * 0.9, w * 0.9, PIC.pips([1, 2, 5, 3, 4, 6][i]), { lift: 0.006 })), {
            rx,
            rz,
          },
        );
      },
    );
  },

  // ---- orrery
  planet(m, s, L) {
    const r = s.hx, y = s.hy, c = L.hex.a[s.tint % L.hex.a.length];
    const body =
      [
        K.marble(c, K.lighter(c, 0.5)), K.stripesOf(c, K.lighter(c, 0.35), 0.5), K.stone(c, K.darker(c, 0.35)),
      ][s.tint % 3];
    disc(m, { ...L, body }, r, y * 2, { trim: L.gold });
    m.set(body).at(0, -y + 0.2, 0, () => m.ball(r * 0.94, 26, { to: 0 }));
    if (s.tint % 3 === 0)
      m.set(K.paintOf(CREAM, { c2: K.lighter(c, 0.3), rough: 0.4, pat: K.PAGES })).at(
        0, -y - 0.2, 0, () => m.lathe([[r * 1.2, 0.02], [r * 1.62, 0]], 40), { rz: 0.14 },
      );
    if (s.tint % 3 === 0) m.at(0, -y - 0.2, 0, () => m.lathe([[r * 1.62, 0], [r * 1.2, -0.02]], 40), { rz: 0.14 });
    m.set(K.inked(L.hex.top, c)).at(
      0, y + 0.012, 0, () => m.stamp(r * 0.55, [PIC.star, PIC.moon, PIC.heart, PIC.crown, PIC.key][s.tint % 5]),
    );
    m.set(L.metal);
    rod(m, [0, -y - 0.5, r * 0.7], [0, -y - 0.9, s.arm - 0.5], 0.09, 8);
  },
  sun(m, s) {
    const r = s.hx;
    m.set(K.glow(0xffb52e, 1.9)).ball(r, 30);
    m.set(K.gold);
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * TAU, long = i % 2 ? 0.55 : 0.95;
      m.at(
        Math.sin(a) * r * 1.02, 0, Math.cos(a) * r * 1.02,
        () => m.at(0, 0, 0, () => m.lathe([[0.26, 0], [0, long]], 8), { rx: Math.PI / 2 }), { ry: a },
      );
    }
    m.at(0, -r - 0.5, 0, () => m.cyl(0.9, 0.5, 26));
    m.set(K.brass);
    for (const [q, h] of [[3.6, -1.25], [7.2, -1.45]]) m.at(0, h, 0, () => m.torus(q, 0.05, 80, 6));
  },

  // ---- moles
  lawn(m, s, L) {
    const { hx: x, hy: y, hz: z, size: rows } = s;
    slab(m, L, x * 2, y * 2, z * 2, { edge: 0.26, top: K.felt(L.hex.a[3]) });
    for (let i = 0; i < rows; i += 1)
      for (const c of [-1, 0, 1])
        m.at(c * 2.9, y, -z + 2.9 + i * 3.7, () => {
          m.set(K.plain(0x171014, 0.95)).at(0, 0.02, 0, () => m.cyl(1.26, 0.03, 28, { b: 0.008 }));
          m.set(L.gold).at(0, 0.03, 0, () => m.torus(1.3, 0.09, 30, 8));
        });
    m.set(K.plain(CREAM, 0.5));
    for (const k of [1, -1]) m.at(k * 1.45, y + 0.014, 0, () => m.box(0.08, 0.02, z * 2 - 0.8, { b: 0.006 }));
  },
  mole(m, s) {
    const r = s.hx, y = s.hy, c = [0x7a5240, 0x6a5a6a, 0x8a6a48][(s.tint + 3) % 3];
    m.set(K.felt(c)).lathe([[r * 0.86, -y], [r * 0.9, 0], [r * 0.82, y * 0.45]], 24);
    // The helmet is what you will remember.
    m.set(HZ).lathe([
      [r * 1, y * 0.2], [r * 1, y * 0.34], [r * 0.88, y * 0.42], [r * 0.7, y * 0.8], [r * 0.34, y * 0.97], [0, y],
    ], 28);
    m.at(0, -0.05, -r * 0.82, () => {
      m.set(K.felt(K.lighter(c, 0.35))).at(0, -0.12, 0, () => m.ball(0.42, 16, { sy: 0.8 }));
      m.set(K.lacquer(0xf07a90)).at(0, 0, -0.4, () => m.ball(0.17, 12));
      for (const k of [1, -1]) {
        m.set(K.plain(0xffffff, 0.2)).at(k * 0.32, 0.2, -0.04, () => m.ball(0.18, 12));
        m.set(K.plain(INK, 0.1)).at(k * 0.3, 0.21, -0.18, () => m.ball(0.08, 8));
        m.set(K.felt(K.lighter(c, 0.35))).at(k * 0.72, -0.42, 0.06, () => m.ball(0.24, 12, { sy: 0.7 }));
      }
      m.set(K.plain(0xffffff, 0.3)).at(0, -0.3, -0.34, () => m.box(0.22, 0.2, 0.06, { b: 0.02 }));
    });
  },

  // ---- lifts
  lift(m, s, L) {
    const { hx: x, hy: y, hz: z, face } = s;
    slab(m, L, x * 2, y * 2, z * 2, { body: K.tin(L.hex.a[s.tint % L.hex.a.length]) });
    m.set(K.stripesOf(YELLOW, INK, 0.36)).at(0, -0.1, -z - 0.005, () => m.box(x * 2 - 0.3, 0.24, 0.04, { b: 0.01 }));
    m.set(L.metal).at(face * (x + 0.32), 0.1, 0, () => m.box(0.6, 1.1, 1.3, { b: 0.1 }));
    m.set(L.gold);
    for (const k of [1, -1]) m.at(face * (x + 0.46), k * 0.4, 0, () => m.cyl(0.22, 1.5, 12), { rx: Math.PI / 2 });
  },
};

// The spindles that stick out of the ends of a log.
function logEnds(m, s, L, cap = L.gold) {
  const r = s.hx, y = s.hy;
  for (const k of [1, -1]) {
    m.set(L.trim).at(0, k * (y - 0.14), 0, () => m.cyl(r + 0.05, 0.3, 34, { b: 0.07 }));
    m.set(cap).at(0, k * (y + 0.04), 0, () => m.cyl(r * 0.6, 0.12, 26));
    m.at(0, k * (y + 0.4), 0, () => m.cyl(0.26, 0.8, 16));
  }
}

export const PROPS2 = {
  // The slide goes round the tower as a gutter.
  chute(m, p, L) {
    const lip = [];
    for (let i = 0; i <= 8; i += 1) {
      const u = (i / 8) * 2 - 1;
      lip.push([u * 0.95, Math.abs(u) ** 2.4 * 0.62 - 0.12]);
    }
    gutter(m, p.pts, lip, K.lacquer(L.hex.a[2]), K.tin(K.darker(L.hex.a[2], 0.3)));
    m.set(L.trim);
    for (const k of [1, -1]) m.tube(beside(p.pts, k * 0.97, 0.5), 0.1, 7);
  },

  coaster(m, p, L) {
    const { pts } = p;
    m.set(L.gold);
    for (const k of [1, -1]) m.tube(beside(pts, k * 0.62, -0.02), 0.09, 7);
    m.set(K.tin(L.hex.a[0])).tube(beside(pts, 0, -0.55), 0.17, 8);
    let run = 0, next = 0, post = 2;
    for (let i = 1; i < pts.length; i += 1) {
      const a = pts[i - 1], b = pts[i], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], long = Math.hypot(...d);
      run += long;
      if (run < next) continue;
      next = run + 1.25;
      const yaw = Math.atan2(d[0], d[2]), pitch = -Math.atan2(d[1], Math.hypot(d[0], d[2]));
      m.at(b[0], b[1] - 0.14, b[2], () => {
        m.set(L.post).box(1.7, 0.13, 0.3, { b: 0.03 });
        m.set(L.metal2);
        for (const k of [1, -1]) rod(m, [k * 0.55, -0.02, 0], [0, -0.4, 0], 0.05, 5);
      }, { ry: yaw, rx: pitch });
      post += 1;
      if (post % 6 === 0) {
        // Trestles down into the mist.
        m.at(b[0], b[1] - 0.6, b[2], () => {
          m.set(L.body);
          for (const k of [1, -1]) rod(m, [k * 0.2, 0, 0], [k * 2.6, -15, 0], 0.17, 7);
          m.set(L.metal2);
          for (const h of [0.24, 0.5, 0.76])
            rod(m, [-(0.2 + 2.4 * h), -15 * h, 0], [0.2 + 2.4 * h, -15 * h, 0], 0.08, 6);
        }, { ry: yaw });
      }
    }
  },

  // Two towers at the hinge of a bridge. The chains are in world.js.
  gatehouse(m, p, L) {
    const brick = K.stone(0xc8b8a0);
    for (const k of [1, -1])
      m.at(k * 3.05, 0, -p.face * 0.5, () => {
        m.set(brick).at(0, -0.6, 0, () => m.box(1.5, 10, 1.5, { b: 0.08 }));
        m.set(L.trim).at(0, 4.35, 0, () => m.box(1.8, 0.34, 1.8, { b: 0.07 }));
        m.set(brick);
        for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]])
          m.at(a * 0.62, 4.85, b * 0.62, () => m.box(0.5, 0.7, 0.5, { b: 0.05 }));
        m.set(K.lacquer(L.hex.a[k > 0 ? 0 : 1])).at(0, 4.6, 0, () => m.lathe([[0.62, 0], [0, 1.9]], 16));
        m.set(L.gold).at(0, 6.5, 0, () => m.ball(0.14, 10));
        m.set(K.inked(0xffd98a, INK)).at(0, 2.6, -0.76, () => m.print(0.62, 0.9, PIC.window, { lift: 0.02 }), {
          rx: -Math.PI / 2,
        });
        m.set(L.metal).at(-k * 0.8, 3.5, p.face * 0.2, () => m.cyl(0.36, 0.22, 16), { rz: Math.PI / 2 });
      });
  },

  // A pair of hands for the rope.
  turner(m, p, L) {
    for (const k of [1, -1])
      m.at(k * (p.w / 2 + 0.3), 0, 0, () => {
        m.set(L.body).at(0, p.h / 2 - 1.4, 0, () => m.box(0.42, p.h + 2.4, 0.42, { b: 0.08 }));
        m.set(L.gold).at(0, -0.3, 0, () => m.box(0.62, 0.3, 0.62, { b: 0.07 }));
        m.set(K.porcelain(0xffffff)).at(-k * 0.04, p.h, 0, () => m.ball(0.42, 18, { sy: 0.9 }));
        for (const u of [-0.2, 0, 0.2]) m.at(-k * 0.3, p.h - 0.2, u, () => m.ball(0.17, 10));
        m.at(-k * 0.16, p.h + 0.34, 0.1, () => m.ball(0.17, 10));
        m.set(K.stripesZ(L.hex.a[1], CREAM, 0.4)).at(k * 0.36, p.h, 0, () => m.cyl(0.3, 0.3, 16), { rz: Math.PI / 2 });
      });
  },

  shaft(m, p, L) {
    const x = p.side * 2.62;
    m.at(x, -5, 0, () => lattice(m, 1, p.h + 7.4, L.body, L.metal2, 1.5));
    m.set(L.metal).at(x - p.side * 0.52, p.h / 2 - 0.4, 0, () => m.box(0.14, p.h + 5, 0.4, { b: 0.03 }));
    m.set(L.gold).at(x, p.h + 2.5, 0, () => m.box(1.4, 0.3, 1.4, { b: 0.08 }));
    m.set(L.metal2).at(x, p.h + 3, 0, () => m.torus(0.55, 0.14, 24, 8), { rx: Math.PI / 2 });
    bulbs(m, [0, 1, 2, 3, 4, 5].map((i) => [x - p.side * 0.55, 0.6 + i * (p.h / 5), 0.52]), 0.1, 0xffd98a, 3);
  },
};
