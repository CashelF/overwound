// What stands about in the rooms, all of it far too big: the shapes that several rooms share,
// and then the first twelve rooms, one after another. The other twelve are in annexe.js.

import { Matrix4 } from "three";
import * as K from "../render/mold.js";
import { PIC } from "../render/paint.js";

export const TAU = Math.PI * 2;
export const CREAM = 0xfff0d8;
export const INK = 0x2a1c22;
export const T = new Matrix4();

// ---- things to furnish with ------------------------------------------------------------

export const lathe = (m, p, pts, seg = 20) => m.set(p).lathe(pts, seg);
export const cone = (r, h) => [[r, 0], [r * 0.96, 0.04 * h], [0.02, h], [0, h]];

export function pencil(m, len, r, c) {
  m.set(K.lacquer(c)).at(0, len / 2, 0, () => m.cyl(r, len, 6, { b: 0.02, cap: false }));
  m.set(K.wood(0xf0cf9c)).at(0, len, 0, () => m.lathe([[r, 0], [r * 0.24, r * 2.4]], 6));
  m.set(K.plain(c, 0.4)).at(0, len + r * 2.3, 0, () => m.lathe([[r * 0.27, 0], [0, r * 0.8]], 6));
  m.set(K.gold).at(0, -r * 0.5, 0, () => m.cyl(r * 1.06, r * 1.2, 12));
  m.set(K.rubber(0xf08a9a)).at(0, -r * 1.7, 0, () => m.cyl(r, r * 1.4, 12));
}

export function brush(m, len, r, c) {
  lathe(m, K.lacquer(c), [[r * 0.4, 0], [r, len * 0.2], [r * 0.8, len * 0.6], [r * 1.1, len * 0.7]], 14);
  m.set(K.gold).at(0, len * 0.76, 0, () => m.cyl(r * 1.25, len * 0.12, 16));
  lathe(m, K.wood(0x3a2a24), [[r * 1.2, len * 0.82], [r * 1.7, len * 0.95], [r * 1.2, len * 1.08], [0, len * 1.2]], 14);
}

export function book(m, w, h, d, c) {
  m.set(K.pages).box(w - 0.3, h - 0.3, d - 0.2, { b: 0.03 });
  m.set(K.paintOf(c, { rough: 0.55, c2: K.darker(c, 0.3), pat: K.STONE }));
  for (const k of [1, -1]) m.at(0, k * (h / 2 - 0.1), 0, () => m.box(w, 0.2, d, { b: 0.06 }));
  m.at(0, 0, d / 2 - 0.08, () => m.box(w, h - 0.1, 0.2, { b: 0.07 }));
  m.set(K.gold);
  for (const k of [-0.3, 0.3]) m.at(k * w, 0, d / 2 + 0.03, () => m.box(0.18, h * 0.8, 0.03, { b: 0.01 }));
}

export function block(m, w, c, pic, base = CREAM) {
  m.set(K.wood(base)).box(w * 0.98, w * 0.98, w * 0.98, { b: w * 0.05 });
  for (const [rx, ry] of [
    [0, 0], [Math.PI / 2, 0], [Math.PI / 2, Math.PI / 2], [Math.PI / 2, Math.PI], [Math.PI / 2, -Math.PI / 2],
  ])
    m.at(0, 0, 0, () =>
      m.at(0, 0, 0, () => {
        m.set(K.lacquer(c));
        for (const k of [1, -1]) {
          m.at(0, w * 0.48, k * w * 0.44, () => m.box(w, w * 0.06, w * 0.12, { b: w * 0.02 }));
          m.at(k * w * 0.44, w * 0.48, 0, () => m.box(w * 0.12, w * 0.06, w * 0.76, { b: w * 0.02 }));
        }
        m.set(K.inked(base, c, 0.5)).at(
          0, w * 0.49, 0, () => m.print(w * 0.77, w * 0.77, rx ? PIC.letter(pic + Math.round(ry * 3)) : PIC.star),
        );
      }, { rx }), { ry });
}

function pine(m, h, snow = true, c = 0x2f7a55) {
  m.set(K.varnish(0x6b4228)).at(0, h * 0.08, 0, () => m.cyl(h * 0.05, h * 0.18, 8));
  for (let i = 0; i < 4; i += 1) {
    const y = h * (0.14 + i * 0.2), r = h * (0.3 - i * 0.062);
    m.set(K.felt(c)).at(0, y, 0, () => m.lathe([[0, 0.02 * h], [r, 0], [r * 0.4, h * 0.22], [0, h * 0.32]], 12));
    if (snow)
      m.set(K.frost(0xf4f9ff)).at(
        0, y + h * 0.045, 0, () => m.lathe([[r * 0.86, 0], [r * 0.45, h * 0.17], [0, h * 0.29]], 12),
      );
  }
}

function tree(m, h, c) {
  m.set(K.varnish(0x7a4c2c)).at(0, h * 0.22, 0, () => m.cyl(h * 0.05, h * 0.46, 8));
  m.set(K.felt(c)).at(0, h * 0.66, 0, () => m.ball(h * 0.3, 12, { sy: 1.1 }));
  m.at(h * 0.16, h * 0.5, h * 0.06, () => m.ball(h * 0.19, 10));
  m.at(-h * 0.14, h * 0.54, -h * 0.08, () => m.ball(h * 0.17, 10));
}

export function house(m, w, h, d, wall, roof, { snow = false, lit = 0xffc766, glow = 1.3 } = {}) {
  m.set(K.plain(wall, 0.7)).at(0, h / 2, 0, () => m.box(w, h, d, { b: 0.06 }));
  m.set(K.paintOf(roof, { c2: K.darker(roof, 0.3), rough: 0.7, pat: K.PAGES })).at(
    0, h, 0, () => m.cut([[-w * 0.62, -0.05], [w * 0.62, -0.05], [0, w * 0.62]], d * 1.16),
  );
  if (snow) {
    for (const k of [1, -1])
      m.set(K.frost(0xf7fbff)).at(k * w * 0.31, h + w * 0.34, 0, () => m.box(w * 0.86, 0.22, d * 1.2, { b: 0.09 }), {
        rz: -k * 0.785,
      });
  }
  m.set(K.plain(K.darker(roof, 0.2))).at(w * 0.26, h + w * 0.5, d * 0.2, () => m.box(w * 0.14, w * 0.5, w * 0.14));
  const win = (x, y, z, ry) =>
    m.at(x, y, z, () => {
      m.set(K.glow(lit, glow)).box(w * 0.2, h * 0.28, 0.04, { b: 0.01 });
      m.set(K.plain(0xffffff, 0.5));
      m.box(w * 0.03, h * 0.3, 0.07, { b: 0.01 });
      m.box(w * 0.22, h * 0.03, 0.07, { b: 0.01 });
      m.at(0, -h * 0.17, 0.05, () => m.box(w * 0.28, h * 0.05, 0.14, { b: 0.02 }));
    }, { ry });
  for (const k of [1, -1]) {
    win(k * w * 0.27, h * 0.56, d / 2, 0);
    win(k * w * 0.27, h * 0.56, -d / 2, Math.PI);
    win(k * w / 2, h * 0.56, d * 0.2, k * Math.PI / 2);
  }
  m.set(K.lacquer(K.darker(roof, 0.35))).at(0, h * 0.27, d / 2, () => m.box(w * 0.2, h * 0.54, 0.1, { b: 0.03 }));
}

function balloon(m, r, c, len) {
  m.set(K.lacquer(c)).lathe([
    [0, -r * 1.12], [r * 0.12, -r * 1.08], [r * 0.5, -r * 0.75], [r * 0.94, -r * 0.1], [r * 0.86, r * 0.5],
    [r * 0.5, r * 0.88], [0, r],
  ], 20);
  m.set(K.plain(CREAM)).tube([[0, -r * 1.1, 0], [r * 0.1, -r * 1.1 - len * 0.5, 0], [0, -r * 1.1 - len, 0]], 0.04, 5);
}

const teddy = (m, s, c) =>
  m.at(0, 0, 0, () => {
    const fur = K.felt(c), pad = K.felt(K.lighter(c, 0.5));
    m.set(fur).at(0, 3.2, 0, () => m.ball(3, 24, { sy: 1.1 }));
    m.at(0, 7.4, 0.3, () => m.ball(2.3, 24));
    for (const k of [1, -1]) {
      m.set(fur).at(k * 1.8, 9.2, 0, () => m.ball(0.9, 16));
      m.set(pad).at(k * 1.8, 9.2, 0.55, () => m.ball(0.55, 12));
      m.set(fur).at(k * 2.9, 4.4, 1, () => m.ball(1.1, 16, { sy: 1.9 }), { rz: k * 0.7, rx: -0.5 });
      m.at(k * 2, 1.2, 3, () => m.ball(1.25, 16, { sy: 1.5 }), { rx: 1.4, ry: k * 0.3 });
      m.set(pad).at(k * 2.4, 1.2, 4.8, () => m.ball(0.85, 14), { sz: 0.4 });
      m.set(K.plain(0x20161a, 0.1)).at(k * 0.85, 7.8, 2.3, () => m.ball(0.26, 12));
    }
    m.set(pad).at(0, 3.2, 1.7, () => m.ball(1.8, 20));
    m.at(0, 6.8, 2.1, () => m.ball(1, 16, { sy: 0.8 }));
    m.set(K.plain(0x20161a, 0.2)).at(0, 7.1, 3, () => m.ball(0.34, 12, { sy: 0.7 }));
    m.set(K.lacquer(0xd8402f));
    for (const k of [1, -1]) m.at(k * 0.7, 5.5, 2.1, () => m.ball(0.75, 12, { sy: 0.7 }), { rz: k * 0.4 });
    m.at(0, 5.5, 2.4, () => m.ball(0.4, 10));
  }, { s });

export const duck = (m, s, c = 0xffc927) =>
  m.at(0, 0, 0, () => {
    const p = K.plain(c, 0.24);
    m.set(p).at(0, 1.5, 0, () => m.ball(2.4, 26, { sy: 0.72 }), { sz: 1.3 });
    m.at(0, 3.9, 1.5, () => m.ball(1.5, 24));
    m.at(0, 2.6, -2.9, () => m.ball(0.8, 14, { sy: 1.3 }), { rx: -0.7 });
    for (const k of [1, -1]) {
      m.at(k * 2.1, 1.9, -0.3, () => m.ball(1.2, 16, { sy: 0.6 }), { sx: 0.4, sz: 1.4, rz: k * 0.3 });
      m.set(K.plain(0x1c1418, 0.08)).at(k * 0.75, 4.4, 2.65, () => m.ball(0.26, 12));
      m.set(p);
    }
    m.set(K.plain(0xf0762a, 0.3)).at(0, 3.7, 3.1, () => m.ball(0.72, 16, { sy: 0.42 }), { sz: 1.2 });
  }, { s });

const sheetWave = (w, n, amp, len, phase = 0) => {
  const top = [], low = [];
  for (let i = 0; i <= n; i += 1) {
    const x = -w / 2 + (w * i) / n;
    top.push([x, Math.abs(Math.sin((x / len + phase) * Math.PI)) * amp]);
  }
  low.push([-w / 2, -amp * 3], [w / 2, -amp * 3]);
  return [...low, ...top.reverse()];
};

// ---- the rooms' furniture --------------------------------------------------------------
// isle: something standing near the course, about r across, with its top at y = 0 and `deep`
// to the floor. giants: things far off, standing on the floor. `works` adds a moving part.

export const crates = (m, r, deep, R, colours) => {
  let y = 0, turn = R.r(0, 1);
  while (y < deep) {
    const h = R.r(1.6, 3.2), w = r * R.r(1.5, 1.9), d = r * R.r(1.2, 1.7);
    turn += R.r(-0.5, 0.5);
    m.at(R.r(-0.1, 0.1) * r, -y - h / 2, R.r(-0.1, 0.1) * r, () => book(m, w, h, d, R.pick(colours)), { ry: turn });
    y += h;
  }
};

export const column = (m, L, r, deep, p = L.body) => {
  m.set(p).at(0, -deep / 2, 0, () => m.cyl(r, deep, 24, { cap: false }));
  m.set(L.gold);
  for (let y = 0; y < deep; y += 9)
    m.at(0, -y - 0.5, 0, () => m.lathe([[r, -0.6], [r * 1.12, -0.3], [r * 1.12, 0.3], [r, 0.6]], 24));
};

export const FURNITURE = {
  bench: {
    isle(m, r, deep, R, L) {
      crates(m, r, deep, R, [0x7a2f2a, 0x2f4f6a, 0x3f5a3a, 0x8a6a2c, 0x5a3458]);
      const pick = R.int(0, 4);
      if (pick === 0) {
        m.set(K.glass(0xbfe0dc)).at(0, 1.7, 0, () => m.lathe([[r * 0.5, -1.7], [r * 0.52, 1.7], [r * 0.56, 1.8]], 26));
        for (let i = 0; i < 6; i += 1)
          m.at(R.r(-0.25, 0.25) * r, 0.6, R.r(-0.25, 0.25) * r, () => pencil(m, R.r(4, 7), r * 0.07, R.pick(L.a)), {
            rx: R.r(-0.25, 0.25),
            rz: R.r(-0.25, 0.25),
          });
      } else if (pick === 1) {
        for (let i = 0; i < 3; i += 1) {
          const c = R.pick(L.a), q = r * (0.42 - i * 0.05);
          m.at(0, 0.9 + i * 1.8, 0, () => {
            m.set(L.wood);
            for (const k of [1, -1]) m.at(0, k * 0.72, 0, () => m.cyl(q * 1.15, 0.3, 24));
            m.set(K.stripesOf(c, K.darker(c, 0.35), 0.08)).cyl(q, 1.3, 24, { cap: false });
          });
        }
      } else if (pick === 2) { // a tin of brushes
        m.set(K.tin(R.pick(L.a))).at(0, 1.5, 0, () => m.cyl(r * 0.5, 3, 28, { cap: false }));
        m.set(L.gold).at(0, 2.9, 0, () => m.torus(r * 0.5, 0.12, 28, 6));
        m.set(K.inked(CREAM, L.a[0])).at(0, 1.5, r * 0.5, () => m.stamp(r * 0.3, PIC.label), { rx: Math.PI / 2 });
        for (let i = 0; i < 4; i += 1)
          m.at(R.r(-0.2, 0.2) * r, 1, R.r(-0.2, 0.2) * r, () => brush(m, R.r(4, 6), r * 0.07, R.pick(L.a)), {
            rx: R.r(-0.2, 0.2),
            rz: R.r(-0.2, 0.2),
          });
      } else if (pick === 3) { // an oil can
        lathe(m, K.metal(0xd98a5a, 0.24), [
          [r * 0.5, 0], [r * 0.5, 0.3], [r * 0.46, 1.4], [r * 0.12, 2.4], [r * 0.1, 2.9],
        ], 26);
        m.tube([[0, 2.8, 0], [r * 0.3, 4.4, 0], [r * 0.75, 5.4, 0]], 0.13, 8, { taper: (u) => 1.1 - u * 0.7 });
      } else {
        m.at(0, 1.6, 0, () => m.set(K.steel).gear(r * 0.6, 0.5, 16), { rx: 1.3, ry: R.r(0, 6) });
        m.set(L.gold).at(r * 0.3, 0.3, r * 0.3, () => m.gear(r * 0.3, 0.4, 11));
      }
    },
    giants: [
      (m, R) => {
        m.at(0, 0, 0, () => {
          m.set(K.varnish(0xc98a4c, 0x9a5f2c, 5)).at(
            0, 34, 0, () => m.lathe([[3.4, -34], [3.6, -10], [2.6, 18], [2.9, 30]], 20),
          );
          m.set(K.steel).at(0, 68, 0, () => m.box(26, 9, 9, { b: 1.2 }));
          m.at(-16, 68, 0, () => m.cyl(5.4, 6, 28), { rz: Math.PI / 2 });
          m.at(16, 69, 0, () => m.cut([[-5, -4], [9, 2], [9, 3.4], [-5, 4.4]], 6));
        }, { rz: R.r(-0.12, 0.12) });
      },
      (m, R, L) => {
        m.set(K.glass(0xcfe6e0)).at(0, 22, 0, () => m.lathe([[15, -22], [15.4, 20], [16, 22]], 36));
        for (let i = 0; i < 9; i += 1)
          m.at(
            R.r(-7, 7), 6, R.r(-7, 7),
            () => (i % 2 ? pencil(m, R.r(46, 66), 1.7, R.pick(L.a)) : brush(m, R.r(44, 58), 1.6, R.pick(L.a))), {
              rx: R.r(-0.18, 0.18),
              rz: R.r(-0.18, 0.18),
            },
          );
      },
      (m, R, L) => {
        for (let i = 0; i < 5; i += 1)
          m.at(R.r(-2, 2), 6 + i * 13, R.r(-2, 2), () => {
            const c = R.pick(L.a);
            m.set(L.wood);
            for (const k of [1, -1]) m.at(0, k * 5.6, 0, () => m.cyl(13, 1.8, 36));
            m.set(K.stripesOf(c, K.darker(c, 0.4), 0.3)).cyl(10.5, 10, 36, { cap: false });
          });
      },
      (m) => {
        m.set(K.lacquer(0xd8402f)).at(0, 60, 0, () => m.lathe([[4.6, -22], [5, -18], [4, 0], [5, 18], [3.4, 24]], 8));
        m.set(K.steel).at(0, 20, 0, () => m.cyl(1.7, 38, 16));
        m.at(0, 2, 0, () => m.box(5, 5, 1.1));
      },
      (m, R) => {
        m.at(0, 0, 0, () => {
          m.set(K.steel).at(0, 40, 0, () => {
            const pts = [[-9, -38], [9, -38], [16, 34], [-16, 34]];
            m.cut(pts, 0.8);
          });
          m.set(K.varnish(0xb06a34, 0x7c4420, 5)).at(
            0, 82, 0, () => m.cut([[-16, -10], [16, -10], [18, 10], [6, 16], [-14, 12]], 4),
          );
        }, { rz: 0.14, ry: R.r(0, 6) });
      },
    ],
    more(world, R, L, put) {
      // Filament lamps let down on long cords.
      put({ count: 7, r: 2, near: 5, far: 24 }, (x, y, z, i) =>
        world.works.add("lamp", (m) => {
          m.set(K.plain(0x2a2024)).at(0, 60, 0, () => m.cyl(0.09, 110, 6, { cap: false }));
          m.set(L.gold).at(0, 4.4, 0, () => m.lathe([[0.9, -1], [0.7, 0.6], [0.3, 1.2]], 18));
          m.set(K.paintOf(0xffc070, { glow: 2.6, rough: 0.2 })).lathe([
            [0, -2.4], [1.4, -1.7], [2, -0.2], [1.5, 1.6], [0.8, 3], [0.75, 3.6],
          ], 22);
        }, (M, t) => {
          M.makeRotationZ(Math.sin(t * 0.7 + i) * 0.02);
          M.setPosition(x, y + 17, z);
        }, { b: [x, y, z, 60] }));
    },
  },

  musicbox: {
    isle(m, r, deep, R, L) {
      column(m, L, r * 0.72, deep, K.varnish(0x6a2030, 0x45101c, 4));
      m.set(K.felt(0xb03a5e)).at(0, -0.3, 0, () => m.cyl(r, 0.7, 32, { b: 0.2 }));
      m.set(L.gold).at(0, -0.75, 0, () => m.torus(r, 0.22, 36, 8));
      const pick = R.int(0, 3);
      if (pick === 0) {
        for (let i = 0; i < 3; i += 1)
          m.at(Math.sin(i * 2.1) * r * 0.5, 0, Math.cos(i * 2.1) * r * 0.5, () => {
            const h = 2 + i * 1.3;
            lathe(m, L.gold, [[0.8, 0], [0.3, 0.4], [0.26, h - 0.6], [0.6, h]], 18);
            m.set(K.porcelain(0xfdf3e2)).at(0, h + 1.1, 0, () => m.cyl(0.36, 2.2, 16));
            m.set(K.glow(0xffb050, 5)).at(
              0, h + 2.4, 0, () => m.lathe([[0, 0], [0.2, 0.2], [0.1, 0.55], [0, 0.8]], 10),
            );
          });
      } else if (pick === 1) { // scent
        const c = R.pick(L.a);
        lathe(m, K.glass(c), [[r * 0.42, 0], [r * 0.5, 0.6], [r * 0.46, 2.4], [r * 0.14, 3], [r * 0.14, 3.5]], 8);
        m.set(L.gold).at(0, 3.7, 0, () => m.cyl(r * 0.2, 0.5, 18));
        m.set(K.glass(0xffe0f0)).at(0, 4.6, 0, () => m.ball(r * 0.22, 8));
      } else if (pick === 2) { // roses in a vase
        lathe(
          m, K.porcelain(0xf6e2d8), [[r * 0.26, 0], [r * 0.42, 1], [r * 0.3, 2.4], [r * 0.18, 3], [r * 0.28, 3.4]], 26,
        );
        for (let i = 0; i < 6; i += 1) {
          const a = i * 1.05, q = r * 0.34;
          m.set(K.felt(0x3f7a4a)).tube(
            [[0, 3, 0], [Math.sin(a) * q * 0.6, 4.2, Math.cos(a) * q * 0.6], [Math.sin(a) * q, 5, Math.cos(a) * q]],
            0.07, 6,
          );
          m.set(K.felt(R.pick([0xe0486a, 0xf28aa0, 0xfff0e6]))).at(
            Math.sin(a) * q, 5.3, Math.cos(a) * q, () => m.ball(0.62, 10, { sy: 0.8 }),
          );
        }
      } else {
        m.at(0, 1.7, 0, () => {
          m.set(L.gold).torus(1.7, 0.2, 36, 8);
          m.set(K.inked(CREAM, L.a[0]));
          m.stamp(1.6, PIC.roman);
        }, { rx: Math.PI / 2 - 0.2 });
      }
    },
    giants: [
      (m, R) => {
        for (let i = 0; i < 26; i += 1)
          m.set(K.steel).at(-39 + i * 3, 26 + i * 0.9, 0, () => m.box(2.4, 52 + i * 1.8, 1.6, { b: 0.3 }));
        m.set(K.metal(0xd9a04c, 0.3)).at(0, 3, 0, () => m.box(84, 7, 9, { b: 0.8 }));
      },
      (m, R, L) => {
        m.at(0, 46, 0, () => {
          m.set(K.paintOf(0xc9b6d6, { metal: 1, rough: 0.05 })).cut(K.disc(22, 48, 1.4), 1.4);
          m.set(L.gold);
          for (let i = 0; i < 40; i += 1) {
            const a = (i / 40) * TAU;
            m.at(Math.cos(a) * 23, Math.sin(a) * 32, 0, () => m.ball(i % 5 ? 1.7 : 3, 12));
          }
        });
        m.set(L.gold).at(0, 6, 0, () => m.lathe([[14, -6], [10, -3], [3, 4], [2.6, 10]], 24));
      },
      (m, R, L) => {
        lathe(m, K.porcelain(0xf6e6da), [[12, 0], [20, 14], [16, 36], [8, 46], [12, 54]], 40);
        m.set(L.gold).at(0, 36, 0, () => m.torus(16.4, 0.9, 48, 8));
        m.at(0, 14, 0, () => m.torus(20.4, 0.9, 48, 8));
        for (let i = 0; i < 9; i += 1) {
          const a = i * 0.7, q = 6 + (i % 3) * 5;
          m.set(K.felt(R.pick([0xe0486a, 0xf28aa0, 0xfff0e6, 0xb03a7a]))).at(
            Math.sin(a) * q, 62 + (i % 4) * 4, Math.cos(a) * q, () => m.ball(7, 14, { sy: 0.8 }),
          );
        }
      },
    ],
    more(world, R, L, put) {
      // The pinned cylinder, as big as a house, turning over at the tempo.
      put({ count: 2, r: 34, near: 22, far: 70, giant: true }, (x, y, z, i) => {
        const ry = R.r(0, 3);
        world.works.add("cylinder", (m) =>
          m.at(0, 0, 0, () => {
            m.set(K.metal(0xe6b45a, 0.26)).cyl(17, 74, 60);
            m.set(K.metal(0xffe0a0, 0.2));
            for (let k = 0; k < 220; k += 1) {
              const a = (Math.floor(k * 7.77) % 32) / 32 * TAU, h = -34 + ((k * 13) % 23) * 3;
              m.at(Math.sin(a) * 17.4, h, Math.cos(a) * 17.4, () => m.box(0.7, 0.7, 1.3, { b: 0.1 }), { ry: a });
            }
            m.set(K.steel);
            for (const k of [1, -1]) m.at(0, k * 41, 0, () => m.gear(13, 3, 28, { spokes: 5 }));
          }, { rz: Math.PI / 2 }), (M, t) => {
          M.makeRotationY(ry).multiply(T.makeRotationX((t / world.course.beat) * 0.1 * (i ? 1 : -1)));
          M.setPosition(x, world.base + 30, z);
        }, { always: true });
      });
    },
  },

  clocktower: {
    isle(m, r, deep, R, L) {
      column(m, L, r * 0.6, deep, K.stone(0x6a6478, 0x4a4458));
      m.set(K.stone(0x8a8496, 0x5a5468)).at(0, -0.6, 0, () => m.cyl(r, 1.2, 8));
      const pick = R.int(0, 3);
      if (pick === 0) {
        lathe(m, K.iron, [[0.9, 0], [0.4, 0.4], [0.16, 0.6], [0.16, 3.6], [0.7, 3.9]], 12);
        m.set(K.paintOf(0xffb84a, { glow: 3.4, rough: 0.2 })).at(
          0, 4.8, 0, () => m.lathe([[0.62, -0.9], [0.8, 0.4], [0.5, 0.8]], 6),
        );
        m.set(K.iron).at(0, 5.6, 0, () => m.lathe([[1, 0], [0.3, 0.7], [0, 1.1]], 6));
      } else if (pick === 1) {
        m.at(0, r * 0.62, 0, () => {
          m.set(L.gold).gear(r * 0.66, 0.5, 18, { spokes: 5 });
        }, { rx: Math.PI / 2 - 0.1, ry: R.r(0, 6) });
        m.at(r * 0.5, r * 0.34, r * 0.3, () => m.set(L.metal2).gear(r * 0.36, 0.5, 11), { rx: Math.PI / 2, ry: 0.6 });
      } else if (pick === 2) {
        for (const k of [1, -1]) m.set(K.varnish(0x5a3a24)).at(k * r * 0.5, 2.4, 0, () => m.box(0.5, 4.8, 0.5));
        m.at(0, 4.9, 0, () => m.box(r * 1.3, 0.5, 0.6));
        m.at(0, 4.5, 0, () => lathe(m, L.gold, [[r * 0.4, -3], [r * 0.32, -2.4], [r * 0.2, -0.8], [0, -0.2]], 26));
      } else m.at(0, 2.2, 0, () => {
          m.set(L.gold).torus(2.2, 0.3, 40, 8);
          m.set(K.paintOf(0xffe2a0, { c2: 0x8a2a1c, glow: 0.9 })).stamp(2.1, PIC.roman);
          m.at(0, -0.1, 0, () => m.set(L.metal2).cyl(2.1, 0.4, 30));
        }, { rx: Math.PI / 2 - 0.25, ry: R.r(0, 6) });
    },
    giants: [
      (m, R, L) => {
        m.set(K.stone(0x5a5468, 0x3a3448)).at(0, 50, 0, () => m.box(24, 100, 24, { b: 1 }));
        m.set(L.metal2);
        for (let i = 0; i < 6; i += 1) m.at(0, 8 + i * 18, 0, () => m.box(26, 2, 26, { b: 0.4 }));
      },
    ],
    more(world, R, L, put) {
      const beat = world.course.beat;
      // Wheels the size of houses, turning over in the dark.
      put({ count: 9, r: 26, near: 14, far: 90, giant: true, over: 12 }, (x, y, z, i) => {
        const big = 16 + (i % 3) * 9, ry = R.r(0, TAU), h = world.base + R.r(12, world.tall + 30), way = i % 2 ? 1 : -1;
        world.works.add(
          `great${i % 3}`,
          (m) =>
            m.at(
              0, 0, 0,
              () =>
                m.set([L.gold, L.metal2, K.metal(0x6a5a70, 0.4)][i % 3]).gear(big, 3.4, 24 + (i % 3) * 8, {
                  spokes: 6,
                  deep: 2.6,
                }),
              { rx: Math.PI / 2 },
            ),
          (M, t) => {
            const u = t / beat / 2,
              n = Math.floor(u),
              a = (n + Math.min(1, (u - n) * 4) ** 2) * (TAU / (24 + (i % 3) * 8)) * way;
            M.makeRotationY(ry).multiply(T.makeRotationZ(a));
            M.setPosition(x, h, z);
          }, { always: true },
        );
      });
      // The dial, lit from behind, showing the real time to whoever is inside it.
      put({ count: 1, r: 50, near: 60, far: 120, giant: true, over: 0 }, (x, y, z) => {
        const mid = world.middle, ry = Math.atan2(mid[0] - x, mid[2] - z), h = world.base + 58 + world.tall * 0.3;
        const turn = (M, a, out) => {
          M.makeRotationY(ry).multiply(T.makeRotationZ(a)).multiply(T.makeTranslation(0, 0, out));
          M.setPosition(x + Math.sin(ry) * out, h, z + Math.cos(ry) * out);
        };
        world.works.add(
          "greatdial", (m) =>
            m.at(0, 0, 0, () => {
              m.set(K.paintOf(0xffc266, { c2: 0xb0581c, glow: 1.5 })).stamp(46, PIC.roman, { seg: 72 });
              m.set(K.iron).torus(47, 3, 72, 10);
              m.at(0, -2, 0, () => m.cyl(46, 2, 60));
            }, { rx: Math.PI / 2 }),
          (M) => turn(M, 0, 0), { always: true },
        );
        const now = () => {
          const d = new Date();
          return (d.getHours() % 12) * 3600 + d.getMinutes() * 60 + d.getSeconds();
        };
        world.works.add(
          "hourhand", (m) => {
            m.set(K.iron).at(0, 11, 0, () => m.cut([[-1.6, -16], [1.6, -16], [2.4, 8], [0, 16], [-2.4, 8]], 1));
          },
          (M) => turn(M, (-now() / 43200) * TAU, 2), { always: true },
        );
        world.works.add(
          "minutehand", (m) => {
            m.set(K.iron).at(0, 17, 0, () => m.cut([[-1.1, -24], [1.1, -24], [1.5, 16], [0, 24], [-1.5, 16]], 1));
          },
          (M) => turn(M, (-(now() % 3600) / 3600) * TAU, 4), { always: true },
        );
      });
      put({ count: 2, r: 12, near: 18, far: 50, giant: true, over: 0 }, (x, y, z, i) => {
        const ry = R.r(0, 3), h = world.base + world.tall + 60;
        world.works.add("greatbob", (m) => {
          m.set(L.metal2).at(0, -40, 0, () => m.cyl(0.8, 80, 12));
          m.at(0, -80, 0, () => {
            m.set(L.gold).cyl(10, 3, 48);
            m.set(K.inked(0xffd98a, 0x8a2a1c)).at(0, 1.6, 0, () => m.stamp(8.6, PIC.sun));
          }, { rx: Math.PI / 2 });
        }, (M, t) => {
          M.makeRotationY(ry).multiply(T.makeRotationZ(Math.sin((t / beat / 4 + i * 0.5) * TAU) * 0.32));
          M.setPosition(x, h, z);
        }, { always: true });
      });
    },
  },

  nursery: {
    isle(m, r, deep, R, L) {
      let y = 0;
      const w = r * 1.35;
      for (let i = 0; y < deep; i += 1) {
        m.at(R.r(-0.05, 0.05) * r, -y - w / 2, R.r(-0.05, 0.05) * r, () => block(m, w, R.pick(L.a), R.int(0, 25)), {
          ry: R.r(-0.35, 0.35),
        });
        y += w;
      }
      const pick = R.int(0, 4);
      if (pick === 0)
        m.at(0, 0, 0, () => teddy(m, r * 0.13, R.pick([0xb97a45, 0xd9a066, 0xc7a7d9])), { ry: R.r(0, 6) });
      else if (pick === 1) {
        for (let i = 0; i < 5; i += 1)
          m.set(K.lacquer(L.a[i])).at(0, 0.45 + i * 0.85, 0, () => m.torus(r * (0.42 - i * 0.055), 0.45, 28, 10));
      } else if (pick === 2) {
        m.set(K.stripesOf(L.a[0], 0xffffff, r * 0.3)).at(0, r * 0.45, 0, () => m.ball(r * 0.45, 28));
      } else if (pick === 3) {
        for (const k of [1, -1]) m.at(k * r * 0.3, 1, 0, () => block(m, 2, R.pick(L.a), R.int(0, 25)));
        m.at(0, 3, 0, () => block(m, 2, R.pick(L.a), R.int(0, 25)));
        m.set(K.lacquer(L.a[0])).at(0, 4, 0, () => m.lathe(cone(1.2, 2), 24));
      } else {
        m.set(K.lacquer(L.a[1])).at(0, 0.8, 0, () => m.cut([[-2.2, 0.5], [-1.5, -0.8], [1.5, -0.8], [2.4, 0.5]], 1.6));
        m.set(K.wood(0xf0cf9c)).at(0, 2.8, 0, () => m.cyl(0.1, 3.4, 8));
        m.set(K.stripesZ(L.a[0], 0xffffff, 0.5)).at(
          0.9, 3, 0, () => m.cut([[-0.8, -1.2], [1.1, -1.2], [-0.8, 1.6]], 0.1),
        );
      }
    },
    giants: [
      (m, R) => teddy(m, 5.6, R.pick([0xb97a45, 0xe0ac72])),
      (m, R, L) => {
        for (let i = 0; i < 6; i += 1)
          m.set(K.lacquer(L.a[i])).at(0, 5 + i * 9, 0, () => m.torus(20 - i * 2.4, 4.8, 48, 14));
        m.set(K.lacquer(0xffffff)).at(0, 30, 0, () => m.cyl(4, 62, 20));
        m.set(K.lacquer(L.a[0])).at(0, 64, 0, () => m.ball(7, 24));
      },
      (m, R, L) => {
        const w = 17;
        for (const [x, y, i] of [
          [-w * 0.6, 0, 0], [w * 0.6, 0, 1], [-w * 0.55, 1, 2], [w * 0.62, 1, 3], [0, 2, 4], [0, 3, 5],
        ]) m.at(x, w * (y + 0.5), 0, () => block(m, w, L.a[i], R.int(0, 25)), { ry: R.r(-0.2, 0.2) });
        m.set(K.lacquer(L.a[1])).at(0, w * 4, 0, () => m.lathe(cone(10, 16), 32));
      },
      (m, R, L) => {
        const c = R.pick(L.a);
        m.at(0, 0, 0, () => {
          m.set(K.paintOf(c, { rough: 0.7 })).at(0, 34, 0, () => m.cyl(6.4, 68, 32));
          m.set(K.stripesZ(K.darker(c, 0.35), c, 1.4)).at(0, 34, 0, () => m.cyl(6.55, 44, 32, { cap: false }));
          m.set(K.paintOf(c, { rough: 0.7 })).at(0, 68, 0, () => m.lathe([[6, 0], [2, 13], [1.6, 14], [0, 14.2]], 28));
        }, { rz: R.r(-0.12, 0.12) });
      },
    ],
    more(world, R, L, put) {
      // A mobile turning slowly overhead.
      put({ count: 6, r: 6, near: 0, far: 20, over: 24 }, (x, y, z, i) =>
        world.works.add(`mobile${i % 3}`, (m) => {
          m.set(K.plain(0xffffff)).at(0, 40, 0, () => m.cyl(0.08, 74, 5, { cap: false }));
          if (i % 3 === 0) m.set(K.lacquer(0xffc83d)).cut(K.star(5, 3.4), 1, { b: 0.3 });
          else if (i % 3 === 1) {
            const p = [];
            for (let k = 0; k <= 16; k += 1) {
              const a = -1.9 + (k / 16) * 3.8;
              p.push([Math.cos(a + Math.PI) * 3.2, Math.sin(a + Math.PI) * 3.2]);
            }
            for (let k = 0; k <= 12; k += 1) {
              const a = 1.5 - (k / 12) * 3;
              p.push([Math.cos(a + Math.PI) * 2.4 + 1.5, Math.sin(a + Math.PI) * 2.7]);
            }
            m.set(K.lacquer(0xfff3c4)).cut(p, 1, { b: 0.25 });
          } else {
            m.set(K.felt(0xffffff));
            for (const [a, b, q] of [[-2, 0, 1.5], [0, 0.6, 2.1], [2.1, 0, 1.6]])
              m.at(a, b, 0, () => m.ball(q, 14), { sz: 0.6 });
          }
        }, (M, t) => {
          M.makeRotationY(t * 0.4 + i * 2);
          M.setPosition(x, y + 17 + Math.sin(t * 0.6 + i) * 0.7, z);
        }, { b: [x, y, z, 60] }));
    },
  },

  snowglobe: {
    isle(m, r, deep, R, L) {
      hill(m, r, deep, R, L.rock, L.cover, true);
      const pick = R.int(0, 3);
      if (pick === 0) {
        for (let i = 0; i < 4; i += 1)
          m.at(Math.sin(i * 1.9 + 1) * r * 0.55, -0.2, Math.cos(i * 1.9 + 1) * r * 0.55, () => pine(m, R.r(3.4, 6.4)));
      } else if (pick === 1) {
        m.at(
          0, 0, 0,
          () =>
            house(
              m, r * 0.72, r * 0.5, r * 0.66, R.pick([0xf2dcc0, 0xe6b89a, 0xcfe0d6]),
              R.pick([0xa83a34, 0x3a5f86, 0x5a7a4a]), { snow: true, glow: 2.4 },
            ),
          { ry: R.r(0, 6) },
        );
        m.at(r * 0.72, -0.4, 0.4, () => pine(m, 4.2));
        m.at(-r * 0.6, -0.3, -r * 0.4, () => pine(m, 5));
      } else if (pick === 2) {
        m.set(K.frost(0xffffff));
        for (const [y, q] of [[0.9, 1.15], [2.5, 0.85], [3.75, 0.62]]) m.at(0, y, 0, () => m.ball(q, 20));
        m.set(K.lacquer(0xf08a24)).at(0, 3.8, 0.55, () => m.lathe(cone(0.14, 0.8), 8), { rx: Math.PI / 2 });
        m.set(K.plain(INK));
        for (const k of [1, -1]) m.at(k * 0.22, 4, 0.54, () => m.ball(0.08, 8));
        for (const y of [2.2, 2.6, 3]) m.at(0, y, 0.84, () => m.ball(0.08, 8));
        m.at(0, 4.3, 0, () => m.cyl(0.85, 0.12, 18));
        m.at(0, 4.8, 0, () => m.cyl(0.5, 0.9, 18));
        m.set(K.lacquer(L.a[0])).at(0, 3.24, 0, () => m.torus(0.62, 0.16, 20, 8));
        m.at(r * 0.6, -0.2, 0, () => pine(m, 4.4));
      } else {
        const cane = [];
        for (let i = 0; i <= 14; i += 1) {
          const a = (i / 14) * Math.PI;
          cane.push([1 - Math.cos(a), 4.6 + Math.sin(a), 0]);
        }
        m.set(K.stripesZ(0xd6323a, 0xffffff, 0.4));
        m.at(-0.6, 0, 0, () => m.tube([[0, -0.5, 0], [0, 2.2, 0], ...cane, [2, 4.1, 0]], 0.36, 12));
        m.at(0.4, 0, 1.2, () => m.tube([[0, -0.5, 0], [0, 2.2, 0], ...cane, [2, 4.1, 0]], 0.36, 12), { ry: 2, s: 0.8 });
        for (let i = 0; i < 2; i += 1) {
          const c = R.pick(L.a);
          m.at((i ? 1 : -1) * r * 0.5, 0.8, -1, () => {
            m.set(K.lacquer(c)).box(1.8, 1.5, 1.8, { b: 0.08 });
            m.set(L.gold).box(0.3, 1.54, 1.84);
            m.box(1.84, 1.54, 0.3);
          });
        }
      }
    },
    giants: [
      (m, R, L) => {
        const h = R.r(50, 90);
        m.set(L.rock).lathe([[h * 0.7, 0], [h * 0.4, h * 0.4], [h * 0.2, h * 0.74]], 9);
        m.set(L.cover).lathe([[h * 0.42, h * 0.38], [h * 0.27, h * 0.62], [h * 0.12, h * 0.86], [0, h]], 9);
      },
      (m, R) => {
        const h = R.r(44, 66);
        pine(m, h);
        m.set(K.glow(0xffd27a, 4)).at(0, h * 1.06, 0, () => m.cut(K.star(5, h * 0.08), 1.6));
        for (let i = 0; i < 40; i += 1) {
          const u = i / 40, a = i * 1.35, q = h * (0.3 - u * 0.25);
          m.set(K.paintOf([0xff5a4a, 0xffc84a, 0x5ad0ff, 0x8aff8a][i % 4], { glow: 2.6 })).at(
            Math.sin(a) * q, h * (0.16 + u * 0.72), Math.cos(a) * q, () => m.ball(h * 0.013, 8),
          );
        }
      },
      (m, R, L) => {
        const c = R.pick(L.a);
        m.set(K.lacquer(c)).at(0, 14, 0, () => m.box(30, 28, 30, { b: 0.8 }));
        m.at(0, 29, 0, () => m.box(33, 5, 33, { b: 0.8 }));
        m.set(K.lacquer(0xfff3dc)).at(0, 15.6, 0, () => m.box(4.4, 32.4, 33.6));
        m.box(1, 1, 1);
        m.at(0, 15.6, 0, () => m.box(33.6, 32.4, 4.4));
        for (const k of [1, -1]) m.at(k * 5, 36, 0, () => m.torus(5, 1.5, 28, 10), { rx: Math.PI / 2, rz: k * 0.5 });
      },
      (m, R, L) => {
        m.set(L.cover).lathe([[42, 0], [34, 8], [18, 14], [0, 16]], 24);
        for (let i = 0; i < 3; i += 1)
          m.at(
            Math.sin(i * 2.1) * 15, 11, Math.cos(i * 2.1) * 15,
            () =>
              house(m, 12, 9, 11, [0xf2dcc0, 0xe6b89a, 0xcfe0d6][i], [0xa83a34, 0x3a5f86, 0x5a7a4a][i], {
                snow: true,
                glow: 2.6,
              }),
            { ry: R.r(0, 6) },
          );
        for (let i = 0; i < 5; i += 1)
          m.at(Math.sin(i * 1.3 + 0.6) * 27, 8, Math.cos(i * 1.3 + 0.6) * 27, () => pine(m, 16));
      },
    ],
  },

  carousel: {
    isle(m, r, deep, R, L) {
      column(m, L, r * 0.6, deep, K.stripesOf(L.a[0], CREAM, 1.2));
      m.set(K.plain(CREAM)).at(0, -0.4, 0, () => m.cyl(r, 0.8, 32));
      for (let i = 0; i < 16; i += 1) {
        m.off = (i % 8) * 10;
        const a = (i / 16) * TAU;
        m.set(K.bulb(0xffd98a, 3)).at(Math.sin(a) * r, -0.4, Math.cos(a) * r, () => m.ball(0.2, 8));
      }
      m.off = 0;
      const pick = R.int(0, 3);
      if (pick === 0) {
        const c = R.pick(L.a);
        tent(m, r * 0.8, r * 0.6, c);
      } else if (pick === 1) {
        for (let i = 0; i < 6; i += 1)
          m.at(
            Math.sin(i * 1.05) * 1.2, 7 + (i % 3) * 1.4, Math.cos(i * 1.05) * 1.2,
            () => balloon(m, 1.15, L.a[i], 6 + (i % 3) * 1.2),
          );
      } else if (pick === 2) {
        m.set(K.stripesOf(L.a[0], CREAM, 0.6)).at(
          0, 1.6, 0, () => m.cyl(r * 0.4, 3.2, 20, { r2: r * 0.52, cap: false }),
        );
        m.set(K.plain(0xffe9a8, 0.8));
        for (let i = 0; i < 26; i += 1)
          m.at(R.r(-0.42, 0.42) * r, 3.3 + R.r(0, 1), R.r(-0.42, 0.42) * r, () => m.ball(R.r(0.35, 0.6), 8));
      } else {
        m.set(K.lacquer(L.a[1])).at(0, 1.4, 0, () => m.box(r * 0.8, 2.8, r * 0.8));
        m.set(K.felt(L.a[0])).at(0, 4.4, 0, () => m.lathe([[r * 0.7, -0.6], [r * 0.4, 0.7], [0, 2.2]], 8));
        m.set(K.inked(CREAM, L.a[0])).at(0, 1.6, r * 0.4, () => m.stamp(1, PIC.star, { lift: 0.03 }), {
          rx: Math.PI / 2,
        });
        for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]])
          m.set(L.gold).at(a * r * 0.36, 3.2, b * r * 0.36, () => m.cyl(0.1, 1.4, 8));
      }
    },
    giants: [
      (m, R, L) => tent(m, 34, 22, R.pick(L.a), true),
      (m, R, L) => {
        m.set(K.stripesOf(R.pick(L.a), CREAM, 5)).lathe([[11, 0], [9, 50], [11, 54]], 28);
        m.set(K.felt(R.pick(L.a))).at(0, 54, 0, () => m.lathe([[15, 0], [9, 8], [0, 24]], 24));
        m.set(L.gold).at(0, 80, 0, () => m.ball(2.4, 16));
        for (let i = 0; i < 70; i += 1) {
          m.off = (i % 8) * 10;
          const a = i * 0.55, u = i / 70;
          m.set(K.bulb([0xffd98a, 0xff7a8a, 0x8ae0ff][i % 3], 3.4)).at(
            Math.sin(a) * (11.3 - u * 2), 2 + u * 50, Math.cos(a) * (11.3 - u * 2), () => m.ball(0.7, 8),
          );
        }
        m.off = 0;
      },
    ],
    more(world, R, L, put) {
      put({ count: 2, r: 34, near: 22, far: 70, giant: true, over: 0 }, (x, y, z, i) => {
        const mid = world.middle, ry = Math.atan2(mid[0] - x, mid[2] - z) + R.r(-0.5, 0.5), h = world.base + 40;
        world.works.add("bigwheel", (m) => {
          for (const k of [2.6, -2.6])
            m.at(0, 0, k, () => {
              m.set(K.lacquer(0xfff0d8)).torus(33, 0.7, 72, 8);
              m.torus(20, 0.5, 60, 6);
              m.set(K.lacquer(L.a[0]));
              for (let q = 0; q < 12; q += 1)
                m.at(Math.sin(q / 12 * TAU) * 16.5, 0, Math.cos(q / 12 * TAU) * 16.5, () => m.box(0.7, 0.7, 33), {
                  ry: q / 12 * TAU,
                });
              for (let q = 0; q < 48; q += 1) {
                m.off = (q % 8) * 10;
                m.set(K.bulb([0xffe08a, 0xff6a7a, 0x7ae0ff][q % 3], 4)).at(
                  Math.sin(q / 48 * TAU) * 33, 0.9 * Math.sign(k), Math.cos(q / 48 * TAU) * 33, () => m.ball(0.75, 8),
                );
              }
              m.off = 0;
            }, { rx: Math.PI / 2 });
        }, (M, t) => {
          M.makeRotationY(ry).multiply(T.makeRotationZ(t * 0.12));
          M.setPosition(x, h, z);
        }, { always: true });
        for (let q = 0; q < 12; q += 1)
          world.works.add(`cabin${q % 6}`, (m) => {
            m.set(K.lacquer(L.a[q % 6])).at(0, -3, 0, () => m.lathe([[1.2, -2], [2.6, -1.4], [2.8, 0]], 14));
            m.set(L.gold).at(0, -1.4, 0, () => m.cyl(0.14, 3.2, 6));
            m.set(K.felt(L.a[(q + 2) % 6])).at(0, 0, 0, () => m.lathe([[3, -0.2], [1.4, 0.8], [0, 1.6]], 14));
          }, (M, t) => {
            const a = q / 12 * TAU + t * 0.12, w = Math.cos(a) * 33;
            M.makeTranslation(x + Math.cos(ry) * w, h + Math.sin(a) * 33, z - Math.sin(ry) * w);
          }, { always: true });
      });
      put({ count: 5, r: 7, near: 8, far: 50, over: 12 }, (x, y, z, i) =>
        world.works.add(`balloon${i % 3}`, (m) => {
          const c = L.a[i % 6];
          for (let q = 0; q < 12; q += 1) {
            m.set(q % 2 ? K.lacquer(CREAM) : K.lacquer(c));
            const a = q / 12 * TAU, b = (q + 1) / 12 * TAU;
            const ring = [[0.8, -7], [3.6, -4], [5.6, 0], [4.8, 3.6], [2.6, 5.6], [0, 6.2]];
            for (let e = 0; e < 5; e += 1) {
              const at = (p, t) => [Math.sin(t) * p[0], p[1], Math.cos(t) * p[0]],
                n = (p, t) => {
                  const L2 = Math.hypot(p[0], p[1] * 0.9) || 1;
                  return [Math.sin(t) * p[0] / L2, p[1] * 0.9 / L2, Math.cos(t) * p[0] / L2];
                };
              m.quad(
                ...[[ring[e], a], [ring[e], b], [ring[e + 1], b], [ring[e + 1], a]].map(([p, t]) =>
                  m.vert(...at(p, t), ...n(p, t))
                ),
              );
            }
          }
          m.set(K.varnish(0xa8642c)).at(0, -10.4, 0, () => m.box(2, 1.6, 2, { b: 0.2 }));
          m.set(K.plain(CREAM));
          for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]])
            m.tube([[a * 0.9, -9.6, b * 0.9], [a * 0.7, -7, b * 0.7]], 0.05, 4);
        }, (M, t) => {
          M.makeRotationY(t * 0.1 + i);
          M.setPosition(x, y + 10 + Math.sin(t * 0.4 + i * 2) * 1.6, z);
        }, { b: [x, y, z, 30] }));
    },
  },

  tinmoon: {
    isle(m, r, deep, R, L) {
      // A rock adrift, flat side up.
      m.set(L.rock).lathe([
        [0, -r * 1.9], [r * 0.5, -r * 1.2], [r * 0.95, -r * 0.45], [r * 1.05, -0.2], [r * 0.9, 0], [0, 0.1],
      ], 11);
      for (let i = 0; i < 3; i += 1) {
        const a = R.r(0, 6), q = R.r(0.2, 0.7) * r, w = R.r(0.5, 1.1);
        m.set(L.floor).at(Math.sin(a) * q, 0.06, Math.cos(a) * q, () => m.torus(w, 0.18, 18, 6));
      }
      const pick = R.int(0, 3);
      if (pick === 0) rocket(m, r * 0.16, R.pick(L.a), L);
      else if (pick === 1) {
        m.set(L.metal).at(0, 2.4, 0, () => m.cyl(0.08, 4.8, 8));
        m.set(K.checks(R.pick(L.a), CREAM, 0.6)).at(1.15, 4, 0, () => m.box(2.2, 1.5, 0.08));
      } else if (pick === 2) {
        m.set(L.metal2).at(0, 1, 0, () => m.lathe([[1, -1], [0.3, 0], [0.2, 1]], 12));
        m.at(0, 2.8, 0, () => {
          m.set(K.tin(0xe6ebf2)).lathe([
            [0.1, -0.5], [1.2, -0.1], [2, 0.8], [2.05, 0.9], [1.9, 0.8], [1.1, 0.06], [0, -0.3],
          ], 26);
          m.set(L.gold).at(0, 0.7, 0, () => m.cyl(0.05, 1.8, 6));
          m.set(K.glow(0xff5a3a, 3)).at(0, 1.7, 0, () => m.ball(0.18, 8));
        }, { rz: 0.7, ry: R.r(0, 6) });
      } else
        for (let i = 0; i < 5; i += 1)
          m.set(K.glass(R.pick([0x5adfd0, 0xb58aff, 0xff8ac0]))).at(
            R.r(-0.4, 0.4) * r, 0, R.r(-0.4, 0.4) * r, () => m.lathe([[0.4, -0.3], [0.5, 1], [0, R.r(1.8, 3.4)]], 6),
            { rx: R.r(-0.4, 0.4), rz: R.r(-0.4, 0.4) },
          );
    },
    giants: [
      (m, R, L) => {
        rocket(m, 6.4, R.pick(L.a), L);
      },
      (m, R, L) => {
        const h = R.r(40, 80);
        m.set(L.rock).lathe([
          [h * 0.8, 0], [h * 0.5, h * 0.36], [h * 0.3, h * 0.6], [h * 0.26, h * 0.58], [0, h * 0.42],
        ], 13);
      },
    ],
    more(world, R, L, put) {
      // Tin planets, turning on their wires.
      put({ count: 5, r: 24, near: 26, far: 110, giant: true, over: 10 }, (x, y, z, i) => {
        const q = [17, 11, 8, 13, 6][i], h = y + R.r(-8, 34);
        world.works.add(`planet${i}`, (m) => {
          const [c, d] =
            [
              [0x2f7fd0, 0x4fae5a], [0xe0843a, 0xf7d9a0], [0xd9576a, 0xffc0a0], [0xd9b45a, 0xf6e6b0],
              [0x8a7ae0, 0xd9d0ff],
            ][i];
          m.set(
            i
              ? K.paintOf(c, { c2: d, rough: 0.3, metal: 0.2, pat: K.BANDS, scale: q * 0.36 })
              : K.paintOf(c, { c2: d, rough: 0.28, metal: 0.15, pat: K.MARBLE }),
          ).ball(q, 48);
          m.set(L.metal2).at(0, 0, 0, () => m.torus(q * 1.01, q * 0.015, 64, 6));
          if (i === 1 || i === 3) {
            for (const [a, w] of [[1.5, 0.12], [1.8, 0.09], [2.06, 0.06]])
              m.set(K.tin(i === 1 ? 0xf7e0b0 : 0xc9d6f0)).at(0, 0, 0, () => m.torus(q * a, q * w, 72, 6), { sy: 0.1 });
          }
          m.set(K.plain(0xdfe6f2)).at(0, q + 60, 0, () => m.cyl(0.16, 120, 5, { cap: false }));
          if (!i) { m.set(L.gold).at(0, 0, 0, () => m.torus(q * 1.16, q * 0.04, 60, 8), { rx: Math.PI / 2 }); }
        }, (M, t) => {
          M.makeRotationZ(0.3).multiply(T.makeRotationY(t * 0.08 * (i % 2 ? 1 : -1)));
          M.setPosition(x, h + Math.sin(t * 0.3 + i) * 1.4, z);
        }, { always: true });
      });
      put({ count: 16, r: 2, near: 2, far: 40, over: 14 }, (x, y, z, i) =>
        world.works.add(`tinstar${i % 3}`, (m) => {
          m.set(K.tin([0xffd65a, 0xffe9a8, 0xf5a04a][i % 3])).cut(K.star(5, 1.7, 0.75), 0.24, { b: 0.1 });
          m.set(K.plain(0xdfe6f2)).at(0, 50, 0, () => m.cyl(0.035, 97, 4, { cap: false }));
        }, (M, t) => {
          M.makeRotationY(t * 0.5 + i * 1.7);
          M.setPosition(x, y + 12 + (i % 5) * 2, z);
        }, { b: [x, y, z, 60] }));
    },
  },

  paintshop: {
    sea: "paint",
    isle(m, r, deep, R, L) {
      let y = 0;
      while (y < deep) {
        const h = R.r(4.4, 6), q = r * R.r(0.66, 0.8), c = R.pick(L.a);
        m.at(R.r(-0.08, 0.08) * r, -y - h / 2, 0, () => can(m, q, h, c, R));
        y += h;
      }
      const pick = R.int(0, 2);
      if (pick === 0)
        m.at(-r * 0.3, 0.5, 0, () => brush(m, r * 1.5, r * 0.12, R.pick(L.a)), { rz: -1.35, ry: R.r(0, 6) });
      else if (pick === 1) {
        const c = R.pick(L.a);
        m.at(0, 1.5, 0, () => {
          m.set(K.paintOf(c, { rough: 0.18 })).cyl(r * 0.24, r * 0.9, 22);
          m.set(L.metal).tube(
            [[0, r * 0.5, 0], [0, r * 0.6, 0], [r * 0.4, r * 0.6, 0], [r * 0.4, 0, 0], [r * 0.9, 0, 0]], 0.1, 8,
          );
          m.set(K.lacquer(L.a[1])).at(r * 1.1, 0, 0, () => m.cyl(0.3, r * 0.5, 12), { rz: Math.PI / 2 });
        }, { rx: Math.PI / 2, ry: R.r(0, 6) });
      } else for (let i = 0; i < 4; i += 1)
          m.at(Math.sin(i * 1.6) * r * 0.36, 0, Math.cos(i * 1.6) * r * 0.36, () => {
            const c = L.a[i];
            m.set(K.glass(0xf0f6ff)).at(0, 0.9, 0, () => m.cyl(0.75, 1.8, 18, { cap: false }));
            m.set(K.paintOf(c, { rough: 0.15 })).at(0, 0.7, 0, () => m.cyl(0.68, 1.3, 18));
          });
    },
    giants: [
      (m, R, L) => {
        for (let i = 0; i < 3; i += 1)
          m.at(R.r(-2, 2), 13 + i * 26, R.r(-2, 2), () => can(m, 17, 25, L.a[(i * 2 + R.int(0, 1)) % 6], R));
      },
      (m, R, L) => {
        m.at(0, 0, 0, () => {
          brush(m, 84, 5, R.pick(L.a));
          m.set(K.paintOf(R.pick(L.a), { rough: 0.12 })).at(
            0, 80, 0, () => m.lathe([[7.8, 0], [8.8, 6], [6.4, 14], [0, 22]], 20),
          );
        }, { rz: R.r(-0.2, 0.2) });
      },
      (m, R, L) => {
        const c = R.pick(L.a);
        m.at(0, 0, 0, () => {
          m.set(K.metal(0xe6eaf0, 0.24)).at(
            0, 30, 0, () => m.lathe([[0.5, 26], [9, 22], [11, -10], [12.4, -26], [12.6, -28]].reverse(), 26),
            { sz: 0.6 },
          );
          m.set(K.lacquer(c)).at(0, 26, 0, () => m.lathe([[12, -12], [11.6, 6]], 26), { sz: 0.62, s: 1.02 });
          m.set(K.lacquer(0xffffff)).at(0, 59, 0, () => m.cyl(3.2, 7, 16));
        });
      },
    ],
    more(world, R, L, put) {
      put({ count: 3, r: 14, near: 14, far: 50, giant: true, over: 0 }, (x, y, z, i) => {
        const h = world.base + 34 + R.r(0, world.tall), ry = R.r(0, 6);
        world.works.add("colourwheel", (m) =>
          m.at(0, 0, 0, () => {
            m.set(K.plain(0xffffff, 0.2)).cyl(13.4, 1.6, 48);
            m.pie(
              12.6, 12,
              [
                0xff3d3d, 0xff8a14, 0xffd21a, 0xa8d62a, 0x28bd62, 0x1cc0b0, 0x1c96ff, 0x4a5cff, 0x9c46ff, 0xe046d0,
                0xff4f9a, 0xff5a5a,
              ].map((c) => K.lacquer(c)),
              { lift: 0.84, r0: 3 },
            );
            m.set(L.metal).at(0, 1, 0, () => m.ball(2, 18));
          }, { rx: Math.PI / 2 }), (M, t) => {
          M.makeRotationY(ry).multiply(T.makeRotationZ(t * 0.25 * (i % 2 ? 1 : -1)));
          M.setPosition(x, h, z);
        }, { always: true });
      });
    },
  },

  foundry: {
    sea: "lava",
    isle(m, r, deep, R, L) {
      column(m, L, r * 0.56, deep, K.plates(0x5a5250, 0x3a3432, 2.4, 0.6, 0.5));
      m.set(K.plates(0x7a706a, 0x4a4440, 1.8, 0.5, 0.45)).at(0, -0.5, 0, () => m.cyl(r, 1, 10));
      const pick = R.int(0, 3);
      if (pick === 0) {
        lathe(m, K.metal(0x6a5a52, 0.5), [
          [r * 0.4, 0], [r * 0.6, 1], [r * 0.62, 2.6], [r * 0.68, 2.8], [r * 0.56, 2.8], [r * 0.54, 2.3],
        ], 26);
        m.set(K.paintOf(0xffb040, { glow: 4.2 })).at(0, 2.3, 0, () => m.cyl(r * 0.55, 0.1, 24));
      } else if (pick === 1) {
        m.set(K.metal(0x6a6468, 0.4)).at(0, 0.8, 0, () => m.box(1.6, 1.6, 1.2));
        m.at(0, 2, 0, () => m.cut([[-2.6, 0.2], [-1, -0.4], [1.4, -0.4], [1.4, 0.7], [-1.6, 0.7]], 1.3));
        m.set(K.paintOf(0xff7a2a, { glow: 2.6 })).at(0.3, 2.8, 0, () => m.box(1.6, 0.2, 0.3));
      } else if (pick === 2) {
        m.set(K.plates(0x7a4a3a, 0x4a2a22, 1.2, 0.4, 0.5)).at(0, 4, 0, () => m.cyl(r * 0.36, 8, 16, { r2: r * 0.28 }));
        m.set(K.paintOf(0xff7a2a, { glow: 3 })).at(0, 8, 0, () => m.cyl(r * 0.24, 0.1, 16));
        m.set(L.trim).at(0, 7.6, 0, () => m.torus(r * 0.3, 0.16, 20, 6));
      } else {
        m.set(L.metal).tube(
          [[-r * 0.6, -0.4, 0], [-r * 0.6, 2, 0], [0, 2.6, 0], [r * 0.6, 2, 0], [r * 0.6, -0.4, 0]], 0.42, 12,
        );
        m.set(K.lacquer(0xd9342b)).at(0, 3.5, 0, () => m.torus(0.9, 0.14, 24, 8));
        m.set(L.metal2).at(0, 3, 0, () => m.cyl(0.12, 1, 8));
      }
    },
    giants: [
      (m, R) => {
        const h = R.r(60, 96);
        m.set(K.plates(0x5c4640, 0x35282a, 6, 0.5, 0.55)).lathe([[17, 0], [15, h * 0.4], [10, h]], 20);
        m.set(K.paintOf(0xff8a30, { glow: 3.4 })).at(
          0, 9, 14, () => m.cut([[-6, -8], [6, -8], [6, 2], [3, 6], [-3, 6], [-6, 2]], 6),
        );
        m.at(0, h, 0, () => m.cyl(8.4, 0.6, 20));
        m.set(K.metal(0x8a6a50, 0.45));
        for (const u of [0.25, 0.5, 0.75, 1]) m.at(0, h * u, 0, () => m.torus(17.4 - u * 6.6, 0.9, 36, 8));
      },
      (m, R, L) => {
        for (const k of [1, -1]) m.set(K.metal(0x4a4246, 0.5)).at(k * 20, 40, 0, () => m.box(4, 80, 4));
        m.at(0, 80, 0, () => m.box(52, 5, 6));
        m.set(K.hazard(0xf2b62e, INK, 3)).at(0, 77, 0, () => m.box(52, 1.4, 6.4));
        m.set(K.metal(0x7a6258, 0.45)).at(
          0, 54, 0, () => m.lathe([[5, -9], [9, -6], [10, 6], [11, 7], [9.4, 7], [9, 4]], 28), { rz: 0.5 },
        );
        m.set(L.metal2).tube([[0, 78, 0], [0, 62, 0]], 0.8, 8);
        m.set(K.paintOf(0xffa030, { glow: 4 })).tube([[9, 57, 0], [12, 53, 0], [13, 40, 0], [13.2, 0, 0]], 1.1, 10);
      },
    ],
    more(world, R, L, put) {
      const beat = world.course.beat;
      put({ count: 5, r: 20, near: 16, far: 60, giant: true, over: 8 }, (x, y, z, i) => {
        const ry = R.r(0, 6), h = world.base + R.r(8, world.tall + 22);
        world.works.add(
          `cog${i % 2}`,
          (m) =>
            m.at(
              0, 0, 0,
              () =>
                m.set(K.metal(i % 2 ? 0x6a5650 : 0x8a5a3c, 0.45)).gear(i % 2 ? 19 : 12, 3, i % 2 ? 26 : 18, {
                  spokes: 5,
                  deep: 2.2,
                }),
              { rx: Math.PI / 2 },
            ),
          (M, t) => {
            M.makeRotationY(ry).multiply(T.makeRotationZ((t / beat) * 0.12 * (i % 2 ? 1 : -1.6)));
            M.setPosition(x, h, z);
          },
          { always: true },
        );
      });
    },
  },

  bathtub: {
    sea: "water",
    isle(m, r, deep, R, L) {
      const pick = R.int(0, 4);
      const c = R.pick([0xffb3c4, 0xa8e0d0, 0xffe08a, 0xc4c0ff]);
      // Cakes of soap, one on another, standing in the water.
      let y = 0;
      while (y < deep) {
        const h = R.r(3, 4.4), k = K.mix(c, 0xffffff, R.r(0, 0.4));
        m.set(K.plain(k, 0.32)).at(
          R.r(-0.07, 0.07) * r, -y - h / 2, R.r(-0.07, 0.07) * r, () => m.box(r * 1.9, h, r * 1.35, { b: h * 0.36 }),
          { ry: R.r(-0.4, 0.4) },
        );
        y += h * 0.97;
      }
      if (pick === 0) m.at(0, -0.1, 0, () => duck(m, r * 0.19), { ry: R.r(0, 6) });
      else if (pick === 1) {
        for (let i = 0; i < 12; i += 1)
          m.set(K.paintOf(0xffffff, { rough: 0.25 })).at(
            R.r(-0.6, 0.6) * r, R.r(0, 1.2), R.r(-0.4, 0.4) * r, () => m.ball(R.r(0.5, 1.3), 14),
          );
      } else if (pick === 2) {
        const b = R.pick(L.a);
        lathe(m, K.lacquer(b), [[r * 0.36, 0], [r * 0.4, 0.4], [r * 0.38, 3.4], [r * 0.16, 4.2]], 24);
        m.set(K.plain(0xffffff, 0.2)).at(0, 4.8, 0, () => m.cyl(r * 0.17, 1.2, 18));
        m.set(K.inked(0xffffff, b)).at(0, 2, r * 0.4, () => m.stamp(r * 0.26, PIC.duck, { lift: 0.02 }), {
          rx: Math.PI / 2,
        });
      } else if (pick === 3) {
        m.set(K.glass(0xc8ecf4)).at(0, 1.4, 0, () => m.cyl(r * 0.34, 2.8, 24, { r2: r * 0.4, cap: false }));
        for (const [k, q] of [[1, 1], [-1, 3]])
          m.at(k * 0.4, 1, 0, () => {
            m.set(K.lacquer(L.a[q])).at(0, 1.8, 0, () => m.box(0.36, 5.2, 0.24, { b: 0.1 }));
            m.set(K.plain(0xffffff, 0.8)).at(0.24, 3.9, 0, () => m.box(0.5, 1.2, 0.3, { b: 0.06 }));
          }, { rz: -k * 0.24 });
      } else {
        m.set(K.lacquer(L.a[2])).at(0, 0.9, 0, () => m.cut([[-2.6, 0.7], [-1.9, -0.8], [1.8, -0.8], [2.9, 0.7]], 2));
        m.set(K.lacquer(0xffffff)).at(-0.2, 2.2, 0, () => m.box(2.2, 1.3, 1.4));
        m.set(K.lacquer(L.a[1])).at(-0.5, 3.6, 0, () => m.cyl(0.4, 1.6, 16));
      }
    },
    giants: [
      (m, R) => m.at(0, 2, 0, () => duck(m, 7.4), { ry: R.r(0, 6) }),
      (m, R, L) => {
        for (const k of [1, -1]) {
          m.set(L.metal).at(k * 15, 60, 0, () => m.lathe([[5, -8], [4, 0], [4, 10], [6, 12]], 24));
          m.at(k * 15, 74, 0, () => {
            m.set(L.metal).ball(3.4, 18);
            for (let i = 0; i < 4; i += 1)
              m.at(0, 0, 0, () => m.at(5, 0, 0, () => m.box(8, 2.4, 2.4, { b: 1 })), { ry: (i / 4) * TAU });
            m.set(K.inked(0xffffff, k > 0 ? 0x2f7fd0 : 0xe0483a)).at(
              0, 3.3, 0, () => m.stamp(2, PIC.star, { lift: 0.2 }),
            );
          });
        }
        m.set(L.metal).tube([[0, 48, -4], [0, 64, -4], [0, 72, 4], [0, 72, 14], [0, 66, 20], [0, 58, 21]], 4.6, 20);
        m.box(1, 1, 1);
        m.at(0, 52, -4, () => m.box(46, 7, 9, { b: 2 }));
        m.at(0, 25, -4, () => m.cyl(4, 50, 18));
        m.set(K.paintOf(0xd8f6ff, { c2: 0xffffff, rough: 0.05, pat: K.GLASS })).tube(
          [[0, 58, 21], [0, 30, 21.6], [0, 0, 21.6]], 3.6, 16,
        );
      },
      (m, R, L) => {
        const b = R.pick(L.a);
        lathe(m, K.lacquer(b), [[14, 0], [16, 4], [15, 48], [6, 58]], 32);
        m.set(K.plain(0xffffff, 0.2)).at(0, 64, 0, () => m.cyl(6.6, 13, 24));
        m.set(K.inked(0xffffff, b)).at(0, 26, 15.8, () => m.stamp(11, PIC.duck), { rx: Math.PI / 2 });
      },
    ],
    more(world, R, L, put) {
      // Bubbles going up, and small ducks going about.
      put({ count: 22, r: 1, near: 2, far: 30, over: 0 }, (x, y, z, i) => {
        const q = 0.5 + (i % 5) * 0.42, v = 1.6 + (i % 4) * 0.5, span = 40;
        world.works.add(
          "bubble", (m) => m.set(K.paintOf(0x9fe4f4, { c2: 0xffffff, rough: 0.02, pat: K.GLASS })).ball(1, 18),
          (M, t) => {
            const u = (t * v + i * 7.7) % span;
            M.makeScale(q, q, q);
            M.setPosition(x + Math.sin(t * 0.8 + i) * 0.8, y - 14 + u, z + Math.cos(t * 0.7 + i * 2) * 0.8);
          },
          { b: [x, y, z, 40] },
        );
      });
      put(
        { count: 9, r: 5, near: 4, far: 60, over: 0 },
        (x, y, z, i) =>
          world.works.add("duckling", (m) => duck(m, 1), (M, t) => {
            const s = 1 + (i % 3) * 0.7;
            M.makeRotationY(i * 2.2 + Math.sin(t * 0.2 + i) * 0.6).multiply(
              T.makeRotationZ(Math.sin(t * 1.3 + i) * 0.07),
            ).multiply(T.makeScale(s, s, s));
            M.setPosition(x, world.base + Math.sin(t * 1.1 + i) * 0.4 - 0.3, z);
          }, { b: [x, world.base, z, 14] }),
      );
    },
  },

  railway: {
    isle(m, r, deep, R, L) {
      hill(m, r, deep, R, L.rock, L.cover);
      const pick = R.int(0, 4);
      if (pick === 0) {
        for (let i = 0; i < 5; i += 1)
          m.at(
            Math.sin(i * 1.3 + 0.4) * r * 0.56, 0, Math.cos(i * 1.3 + 0.4) * r * 0.56,
            () => tree(m, R.r(3.2, 5.6), R.pick(L.leaf)),
          );
      } else if (pick === 1) {
        m.at(
          0, 0.2, 0,
          () =>
            house(
              m, r * 0.7, r * 0.52, r * 0.62, R.pick([0xf6e6c8, 0xf0c9a0, 0xdfe6ea]),
              R.pick([0xb8442f, 0x3f6a8a, 0x7a4a2c]), { glow: L.lit },
            ),
          { ry: R.r(0, 6) },
        );
        m.at(r * 0.72, 0, 0.6, () => tree(m, 3.6, L.leaf[0]));
        m.at(-r * 0.66, 0, -0.8, () => tree(m, 4.4, L.leaf[1]));
      } else if (pick === 2) {
        for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]])
          m.set(K.varnish(0x8a5630)).at(a * 1.2, 2, b * 1.2, () => m.box(0.3, 4, 0.3));
        m.set(K.paintOf(0xb8442f, { rough: 0.6, c2: 0x8a2f20, pat: K.STRIPES, scale: 0.9 })).at(
          0, 5.4, 0, () => m.cyl(2.1, 2.8, 22),
        );
        m.set(K.plain(0x5a4a44)).at(0, 6.8, 0, () => m.lathe(cone(2.4, 1.6), 22));
      } else if (pick === 3) {
        for (let i = 0; i < 5; i += 1)
          m.at(Math.sin(i * 1.7) * r * 0.5, 0.35, Math.cos(i * 1.7) * r * 0.5, () => {
            m.set(K.felt(0xfffaf0)).at(0, 0.7, 0, () => m.ball(0.68, 12, { sy: 0.8 }), { sz: 1.3 });
            m.set(K.plain(0x2c2428)).at(0, 0.95, 0.95, () => m.ball(0.32, 10));
            for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]])
              m.at(a * 0.3, 0.1, b * 0.5, () => m.cyl(0.08, 0.6, 6));
          }, { ry: R.r(0, 6) });
      } else {
        m.set(K.plain(0xf0f0f0, 0.5)).at(0, 2.6, 0, () => m.cyl(0.13, 5.2, 8));
        m.set(K.stripesZ(0xc23a2e, 0xffffff, 0.5)).at(0.9, 4.7, 0, () => m.box(1.9, 0.42, 0.12, { grain: "z" }), {
          rz: 0.5,
        });
        m.set(K.glow(0x5aff7a, 2)).at(-0.2, 4.6, 0.16, () => m.ball(0.17, 8));
        m.at(r * 0.5, 0, 0, () => tree(m, 3.4, L.leaf[0]));
      }
    },
    giants: [
      (m, R, L) => {
        const h = R.r(30, 62);
        m.set(L.cover).lathe(
          [[h * 1.3, 0], [h * 1.05, h * 0.3], [h * 0.6, h * 0.72], [h * 0.25, h * 0.95], [0, h]], 22,
        );
        for (let i = 0; i < 12; i += 1) {
          const a = R.r(0, 6), u = R.r(0.25, 0.85), q = h * (1.24 - u * 1.05);
          m.at(Math.sin(a) * q, h * u * 0.86, Math.cos(a) * q, () => tree(m, R.r(7, 13), R.pick(L.leaf)));
        }
      },
      (m, R, L) => {
        m.set(L.cover).lathe([[46, 0], [36, 9], [20, 13], [0, 14]], 22);
        m.at(0, 13, 0, () => {
          house(m, 13, 13, 20, 0xf3ead6, 0x7a4a3a, { glow: L.lit });
          m.set(K.plain(0xf3ead6, 0.7)).at(0, 13, 13, () => m.box(8, 26, 8));
          m.set(K.plain(0x4a5a72, 0.5)).at(0, 26, 13, () => m.lathe([[6, 0], [2, 9], [0, 22]], 4), { ry: Math.PI / 4 });
          m.set(K.inked(0xfff6e0, INK)).at(0, 22, 17.1, () => m.stamp(2.8, PIC.roman), { rx: Math.PI / 2 });
        });
        for (let i = 0; i < 6; i += 1)
          m.at(
            Math.sin(i * 1.05) * 28, 8, Math.cos(i * 1.05) * 28,
            () =>
              house(m, 9, 7, 9, R.pick([0xf6e6c8, 0xf0c9a0, 0xdfe6ea]), R.pick([0xb8442f, 0x3f6a8a, 0x7a4a2c]), {
                glow: L.lit,
              }),
            { ry: R.r(0, 6) },
          );
      },
      (m) => {
        for (let i = -3; i <= 3; i += 1)
          m.set(K.paintOf(0xc4775a, { c2: 0x9a5440, rough: 0.8, pat: K.PAGES })).at(
            i * 16, 20, 0, () => m.box(4.6, 40, 7),
          );
        m.at(0, 41, 0, () => m.box(116, 5, 9));
        for (let i = -3; i < 3; i += 1)
          m.at(i * 16 + 8, 35, 0, () => m.torus(6, 1.6, 16, 6, { arc: Math.PI }), {
            rx: Math.PI / 2,
            ry: 0,
            rz: Math.PI / 2,
          });
      },
    ],
    more(world, R, L) {
      // A train of its own, going round everything.
      const [cx, , cz] = world.middle, rx = world.reach + 34, y = world.base + 9;
      const v = 15;
      world.works.add(
        "bigrails", (m) => {
          m.set(K.steel);
          for (const k of [1.6, -1.6]) m.torus(rx + k, 0.28, 160, 6);
          m.set(K.varnish(0x6a4028));
          for (let i = 0; i < 200; i += 1) {
            const a = (i / 200) * TAU;
            m.at(Math.sin(a) * rx, -0.6, Math.cos(a) * rx, () => m.box(6, 0.6, 1.2), { ry: a });
          }
          m.set(L.cover).lathe([[rx - 14, -9], [rx - 5, -0.8], [rx + 5, -0.8], [rx + 14, -9]], 160);
        },
        (M) => M.makeTranslation(cx, y, cz), { always: true },
      );
      for (let i = 0; i < 7; i += 1)
        world.works.add(i ? `coach${i % 3}` : "loco", (m) => {
          if (!i) {
            m.set(K.tin(0xc23a2e)).at(0, 3.4, 1.4, () => m.cyl(1.9, 9, 26), { rx: Math.PI / 2 });
            m.set(K.tin(0x2c2830)).at(0, 3.4, 6, () => m.cyl(2.05, 1.4, 26), { rx: Math.PI / 2 });
            m.set(K.gold).at(0, 5, 4.6, () => m.lathe([[0.6, 0], [0.55, 1.8], [1, 2.6], [1, 2.9]], 18));
            m.at(0, 5.1, 1, () => m.ball(0.9, 16));
            m.set(K.tin(0xc23a2e)).at(0, 4.4, -4, () => m.box(4.4, 5, 3.6));
            m.set(K.tin(0x2c2830)).at(0, 7.2, -4, () => m.box(5, 0.5, 4.6));
          } else {
            const c = L.a[i % 6];
            m.set(K.tin(c)).at(0, 3.6, 0, () => m.box(4.2, 4.2, 11, { b: 0.4 }));
            m.set(K.plain(CREAM)).at(0, 4.3, 0, () => m.box(4.3, 1.5, 9.6));
            m.set(K.glow(0xffe2a0, 0.8));
            for (let q = -2; q <= 2; q += 1) m.at(0, 4.3, q * 2, () => m.box(4.36, 1.2, 1.3));
            m.set(K.tin(0x4a4048)).at(0, 5.9, 0, () => m.box(4.6, 0.6, 11.4, { b: 0.25 }));
          }
          m.set(K.tin(0x2c2830));
          for (const k of [1, -1])
            for (const q of [-3.4, 0, 3.4]) m.at(k * 1.9, 1.1, q, () => m.cyl(1.15, 0.5, 18), { rz: Math.PI / 2 });
        }, (M, t) => {
          const a = (t * v - i * 12.6) / rx;
          M.makeRotationY(a + Math.PI / 2);
          M.setPosition(cx + Math.sin(a) * rx, y, cz + Math.cos(a) * rx);
        }, { always: true });

      world.steam = (t) => {
        const a = (t * v + 4.6) / rx;
        return [cx + Math.sin(a) * rx, y + 8, cz + Math.cos(a) * rx];
      };
    },
  },

  theatre: {
    isle(m, r, deep, R, L) {
      // Painted scenery on a flat, hung in the air like everything here.

      m.set(K.wood(0xc98f54)).at(0, -0.3, 0, () => m.box(r * 1.9, 0.6, r * 1.1));
      m.set(L.gold).at(0, -0.3, r * 0.56, () => m.box(r * 1.95, 0.7, 0.14));
      m.set(L.cord);
      for (const k of [1, -1]) m.tube([[k * r * 0.9, 0, 0], [k * r * 0.9, 70, 0]], 0.05, 5);
      const pick = R.int(0, 4);
      if (pick === 0) {
        for (let i = 0; i < 3; i += 1) {
          const h = r * R.r(0.8, 1.2), c = R.pick([0x3f8a5a, 0x5aa05a, 0x2f7a6a]);
          m.at((i - 1) * r * 0.55, 0, (i - 1) * 0.6, () => {
            m.set(K.plain(0x8a5630, 0.8)).at(0, h * 0.15, 0, () => m.box(h * 0.12, h * 0.3, 0.2));
            m.set(K.plain(c, 0.85)).at(
              0, h * 0.2, 0,
              () =>
                m.cut([
                  [-h * 0.38, 0], [h * 0.38, 0], [h * 0.16, h * 0.3], [h * 0.28, h * 0.3], [h * 0.1, h * 0.58],
                  [h * 0.2, h * 0.58], [0, h * 0.95], [-h * 0.2, h * 0.58], [-h * 0.1, h * 0.58], [-h * 0.28, h * 0.3],
                  [-h * 0.16, h * 0.3],
                ], 0.22),
            );
          });
        }
      } else if (pick === 1)
        m.at(0, 0, 0, () => {
          const w = r * 0.8;
          m.set(K.plain(0x9a8fb8, 0.85)).at(
            0, w * 0.5, 0,
            () =>
              m.cut([
                [-w, -w * 0.5], [w, -w * 0.5], [w, w * 0.8], [w * 0.8, w * 0.8], [w * 0.8, w * 0.6], [w * 0.6, w * 0.6],
                [w * 0.6, w * 0.8], [w * 0.4, w * 0.8], [w * 0.4, w * 0.2], [-w * 0.4, w * 0.2], [-w * 0.4, w * 0.8],
                [-w * 0.6, w * 0.8], [-w * 0.6, w * 0.6], [-w * 0.8, w * 0.6], [-w * 0.8, w * 0.8], [-w, w * 0.8],
              ], 0.3),
          );
          m.set(K.plain(INK, 0.9)).at(
            0, w * 0.3, 0.16,
            () => m.cut([[-w * 0.2, -w * 0.3], [w * 0.2, -w * 0.3], [w * 0.2, 0], [0, w * 0.2], [-w * 0.2, 0]], 0.04),
          );
          for (const k of [1, -1])
            m.set(K.lacquer(L.a[0])).at(
              k * w * 0.7, w * 1.6, 0,
              () => m.cut([[-0.05, -0.3], [0.05, -0.3], [0.05, 0.4], [1, 0.7], [0.05, 1], [-0.05, 1]], 0.1),
            );
        });
      else if (pick === 2)
        m.at(0, r * 0.5, 0, () => {
          m.set(K.lacquer(0xffd25a)).cut(K.star(12, r * 0.52, r * 0.36), 0.24);
          m.set(K.inked(0xffc23a, 0xe0562a)).at(0, 0, 0.14, () => m.stamp(r * 0.34, PIC.smile), { rx: Math.PI / 2 });
        });
      else if (pick === 3) {
        m.set(K.varnish(0x7a4426)).at(0, 0.9, 0, () => m.box(3.4, 1.8, 2));
        m.at(0, 1.9, 0, () => m.cyl(1, 3.4, 20), { rz: Math.PI / 2 });
        m.set(L.gold);
        for (const k of [-1.1, 0, 1.1]) m.at(k, 1.1, 0, () => m.box(0.26, 2.2, 2.1));
      } else for (const k of [1, -1])
          m.at(k * 1.5, 2.4, 0, () => {
            m.set(K.plain(k > 0 ? 0xfff3dc : 0xe6c46a, 0.3)).cut(
              [[-1.2, 1.3], [1.2, 1.3], [1.1, 0], [0.6, -1.1], [0, -1.5], [-0.6, -1.1], [-1.1, 0]], 0.5, { b: 0.15 },
            );
            m.set(K.plain(INK, 0.9));
            for (const e of [1, -1]) m.at(e * 0.5, 0.45, 0.26, () => m.cut(K.disc(0.26, 12, 0.6), 0.03));
            m.at(0, -0.5, 0.26, () =>
              m.cut(
                Array.from({ length: 13 }, (_, i) => {
                  const a = (i / 12) * Math.PI;
                  return [Math.cos(a) * 0.55, k * (-Math.sin(a) * 0.4 + 0.1)];
                }),
                0.03,
              ));
          }, { rz: k * -0.2 });
    },
    giants: [
      (m, R, L) => { // a drape, hung in folds
        const w = 46, h = 130, n = 60, start = m.count;
        m.set(L.cloth);
        for (let i = 0; i <= n; i += 1) {
          const u = i / n, x = -w / 2 + u * w, f = Math.sin(u * 44) * 2.4, dx = Math.cos(u * 44) * 44 * 2.4 / w;
          const L2 = Math.hypot(1, dx);
          m.vert(x, 0, f, -dx / L2, 0, 1 / L2, x, 0, 0, 0, 0, 0.55 + 0.45 * Math.max(0, Math.sin(u * 44)));
          m.vert(x, h, f, -dx / L2, 0, 1 / L2, x, h, 0, 0, 0, 0.55 + 0.45 * Math.max(0, Math.sin(u * 44)));
        }
        for (let i = 0; i < n; i += 1) {
          const a = start + i * 2;
          m.quad(a, a + 2, a + 3, a + 1);
          m.quad(a, a + 1, a + 3, a + 2);
        }
        m.set(L.gold).at(0, 2, 0, () => m.box(w, 1.4, 6));
      },
      (m, R, L) => {
        m.set(K.lacquer(0xfff0b8)).at(0, 60, 0, () => {
          const p = [];
          for (let k = 0; k <= 24; k += 1) {
            const a = -1.9 + (k / 24) * 3.8;
            p.push([-Math.cos(a) * 24, -Math.sin(a) * 24]);
          }
          for (let k = 0; k <= 18; k += 1) {
            const a = 1.5 - (k / 18) * 3;
            p.push([-Math.cos(a) * 18 + 11, -Math.sin(a) * 20]);
          }
          m.cut(p, 2);
        });
        m.set(L.cord).tube([[-4, 84, 0], [-4, 190, 0]], 0.4, 6);
      },
      (m, R, L) => {
        const c = R.pick([0x3f5a9a, 0x5a4a8a, 0x3f7a8a]);
        m.set(K.plain(c, 0.85));
        const pts = [[-44, 0], [44, 0]];
        for (let i = 8; i >= 0; i -= 1) pts.push([-44 + i * 11, i % 2 ? 58 + R.r(-6, 12) : 26 + R.r(-4, 6)]);
        m.cut(pts, 1.4);
        m.set(L.gold).at(0, 2, 1, () => m.box(90, 3, 1));
      },
    ],
    more(world, R, L, put) {
      const beat = world.course.beat, [cx, , cz] = world.middle;
      // Rows of cardboard sea, cranked from side to side.
      for (let i = 0; i < 9; i += 1)
        world.works.add(`wave${i % 3}`, (m) => {
          const c = [0x2f6fb0, 0x2f8fb8, 0x4aa6c4][i % 3];
          m.set(K.plain(c, 0.8)).cut(sheetWave(world.reach * 2.6 + 80, 220, 4.4, 13), 0.7, { b: 0.1 });
          m.set(K.plain(0xe6f4f6, 0.8)).at(0, 0.1, 0.36, () => {
            for (let x = -world.reach * 1.3 - 40; x < world.reach * 1.3 + 40; x += 13)
              m.at(x, 3.1, 0, () => m.cut([[-3.4, -0.6], [0, 1], [3.4, -0.6], [0, 0.1]], 0.1));
          });
        }, (M, t) => {
          M.makeTranslation(
            cx + Math.sin((t / beat / 4 + i * 0.27) * TAU) * 5,
            world.base + 7 + Math.cos((t / beat / 4 + i * 0.27) * TAU) * 1.2,
            cz + (i - 4) * (world.reach * 2.2 + 60) / 9,
          );
        }, { always: true });
      put({ count: 5, r: 5, near: 6, far: 34, over: 16 }, (x, y, z, i) =>
        world.works.add(`cloud${i % 2}`, (m) => {
          m.set(K.plain(0xfff3e2, 0.85));
          const p = [];
          for (let k = 0; k < 40; k += 1) {
            const a = (k / 40) * TAU, b = 1 + 0.2 * Math.abs(Math.sin(a * 3.5));
            p.push([Math.cos(a) * 5.6 * b, Math.sin(a) * (Math.sin(a) > 0 ? 2.7 : 1.1) * b]);
          }
          m.cut(p, 0.4);
          m.set(L.cord);
          for (const k of [1, -1]) m.tube([[k * 3, 1.6, 0], [k * 3, 80, 0]], 0.05, 5);
        }, (M, t) => {
          M.makeRotationY(i * 1.1);
          M.setPosition(x + Math.sin(t * 0.25 + i) * 3, y + 13, z);
        }, { b: [x, y, z, 60] }));
    },
  },
};

// A stump of land: strata down the sides, grass or snow on the top and hanging over.
export function hill(m, r, deep, R, rock, cover, ice = false) {
  const pts = [[r * 1.5, -deep]];
  for (let y = -deep + R.r(5, 9), q = 1.42; y < -4; y += R.r(4, 7), q = Math.max(1.02, q - 0.05)) {
    const a = q * r * R.r(0.92, 1.06);
    pts.push([a, y - 0.9], [a * 0.93, y], [a * 0.93, y]);
  }
  pts.push([r * 0.98, -1.2], [r * 0.9, -0.6]);
  m.set(rock).lathe(pts, 11);
  m.set(cover).lathe(
    [[r * 0.9, -1.5], [r * 1.1, -1.25], [r * 1.12, -0.7], [r * 0.92, -0.1], [r * 0.5, 0.3], [0, 0.42]], 22,
  );
  if (ice) {
    for (let i = 0; i < 14; i += 1) {
      const a = (i / 14) * TAU, h = R.r(0.8, 3);
      m.set(K.glass(0xbfe0ff)).at(
        Math.sin(a) * r * 1.03, -1.3 - h, Math.cos(a) * r * 1.03, () => m.lathe([[0, 0], [0.24, h]], 7),
      );
    }
  }
}

function tent(m, r, h, c, big = false) {
  const n = 16;
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, mid = (a + b) / 2, s = Math.sin(mid), k = Math.cos(mid);
    m.set(K.felt(i % 2 ? CREAM : c));
    const at = (q, y, t) => [Math.sin(t) * q, y, Math.cos(t) * q];
    m.quad(...[at(r, 0, a), at(r, 0, b), at(r, h * 0.6, b), at(r, h * 0.6, a)].map((p) => m.vert(...p, s, 0, k)));
    for (const [r0, y0, r1, y1, ny] of [
      [r * 1.12, h * 0.58, r * 0.5, h * 1.05, 0.7], [r * 0.5, h * 1.05, r * 0.05, h * 1.8, 0.45],
    ])
      m.quad(
        ...[at(r0, y0, a), at(r0, y0, b), at(r1, y1, b), at(r1, y1, a)].map((p) =>
          m.vert(...p, s * (1 - ny), ny, k * (1 - ny))
        ),
      );
  }
  m.set(K.gold).at(0, h * 1.84, 0, () => m.ball(r * 0.07, 12));
  m.set(K.lacquer(c)).at(
    0, h * 1.84, 0,
    () =>
      m.cut(
        [[0, 0], [0.04 * r, 0], [0.04 * r, 0.2 * r], [0.4 * r, 0.3 * r], [0.04 * r, 0.42 * r], [0, 0.42 * r]], r * 0.03,
      ),
  );
  for (let i = 0; i < (big ? 48 : 16); i += 1) {
    const a = (i / (big ? 48 : 16)) * TAU;
    m.off = (i % 8) * 10;
    m.set(K.bulb(0xffd98a, 3)).at(
      Math.sin(a) * r * 1.13, h * 0.56, Math.cos(a) * r * 1.13, () => m.ball(r * 0.024 + 0.05, 8),
    );
  }
  m.off = 0;
}

export function rocket(m, s, c, L) {
  m.at(0, 0, 0, () => {
    m.set(K.tin(0xe9edf2)).lathe([[1.1, 1.4], [1.7, 3], [1.8, 6], [1.45, 8.6]], 28);
    m.set(K.tin(c)).lathe([[1.46, 8.6], [0.9, 10.6], [0.2, 12.2], [0, 12.4]], 28);
    m.set(K.checks(c, CREAM, 0.6)).at(0, 3.4, 0, () => m.cyl(1.76, 0.8, 28, { cap: false }));
    m.set(L.gold).at(0, 1.2, 0, () => m.lathe([[1.2, -0.9], [0.8, -0.2], [1.1, 0.3]], 20));
    m.at(0, 8.6, 0, () => m.torus(1.46, 0.1, 28, 6));
    for (const k of [0, Math.PI / 2, Math.PI, -Math.PI / 2])
      m.at(
        0, 0, 0,
        () =>
          m.set(K.tin(c)).at(
            2.3, 1.6, 0, () => m.cut([[-1, 0], [-0.9, 2.8], [0.6, 0.6], [0.9, -1.6], [0.5, -1.6]], 0.24),
          ),
        { ry: k + 0.4 },
      );
    m.at(0, 6.6, 0, () => {
      m.set(L.gold).at(0, 0, 1.66, () => m.torus(0.66, 0.14, 24, 8), { rx: Math.PI / 2 });
      m.set(K.glow(0x8ae6ff, 1.2)).at(0, 0, 1.6, () => m.ball(0.6, 16), { sz: 0.3 });
    });
  }, { s });
}

export function can(m, r, h, c, R) {
  const big = r > 10, n = big ? 36 : 20;
  m.set(K.metal(0xdde2e8, 0.24)).cyl(r, h, n, { b: r * 0.03 });
  for (const k of [1, -1]) m.at(0, k * h * 0.47, 0, () => m.torus(r, r * 0.045, n, big ? 8 : 4));
  m.set(K.lacquer(c)).at(0, -h * 0.04, 0, () => m.cyl(r * 1.012, h * 0.62, n, { cap: false }));
  m.set(K.inked(0xffffff, c)).at(0, -h * 0.04, r * 1.02, () => m.stamp(h * 0.24, PIC.star, { seg: 16 }), {
    rx: Math.PI / 2,
  });
  // It has been opened, and not by anybody careful.
  m.set(K.paintOf(c, { rough: 0.13 })).at(0, h * 0.5, 0, () => m.cyl(r * 0.93, 0.1, n));
  for (let i = 0; i < 5; i += 1) {
    const a = R.r(0, TAU), l = h * R.r(0.2, 0.7), w = r * R.r(0.07, 0.14);
    m.at(Math.sin(a) * r * 1.01, h * 0.5 - l / 2, Math.cos(a) * r * 1.01, () => {
      m.cyl(w, l, big ? 12 : 6, { cap: false });
      m.at(0, -l / 2, 0, () => m.ball(w * 1.35, big ? 12 : 7));
    });
  }
}
