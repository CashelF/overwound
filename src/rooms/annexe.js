// The annexe: twelve more rooms, built on when the first twelve were full. Each has the same
// parts as those in furniture.js: isles near the course, giants far off, and something that moves.

import * as K from "../render/mold.js";
import { PIC } from "../render/paint.js";
import { CREAM, T, TAU, cone, hill } from "./furniture.js";

const SUGAR = [0xffb3c8, 0xb8ead8, 0xfff0a8, 0xd8c2ff, 0xffd0a8, 0xb8dcff];
const HALF = Math.PI / 2;

// ---- shapes ------------------------------------------------------------------------------

// So many of something in a ring, each facing out.
const around = (m, n, q, fn, { y = 0, turn = 0 } = {}) => {
  for (let i = 0; i < n; i += 1) {
    const a = turn + (i / n) * TAU;
    m.at(Math.sin(a) * q, y, Math.cos(a) * q, () => fn(i, a), { ry: a });
  }
};

// Wedges on a disc like those of a pie, but wound round.
function swirl(m, r, n, paints, { lift = 0.02, twist = 2.4, steps = 5 } = {}) {
  const base = m.p;
  for (let i = 0; i < n; i += 1) {
    m.set(paints[i % paints.length]);
    for (let j = 0; j < steps; j += 1) {
      const at = (q, k) => {
        const a = ((i + k) / n) * TAU + twist * q;
        return m.vert(Math.sin(a) * q * r, lift, Math.cos(a) * q * r, 0, 1, 0);
      };
      m.quad(at((j + 1) / steps, 0), at((j + 1) / steps, 1), at(j / steps, 1), at(j / steps, 0));
    }
  }
  m.set(base);
}

// A sheet that can be seen from both sides: rows of points, all rows as long as each other.
function sheet(m, rows, up = 1) {
  const n = rows[0].length, first = m.count, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  for (const side of [1, -1])
    rows.forEach((row, i) => row.forEach((p, j) => {
      const a = sub(rows[Math.min(rows.length - 1, i + 1)][j], rows[Math.max(0, i - 1)][j]),
        b = sub(row[Math.min(n - 1, j + 1)], row[Math.max(0, j - 1)]);
      const k = side * up;
      m.vert(...p, (a[1] * b[2] - a[2] * b[1]) * k, (a[2] * b[0] - a[0] * b[2]) * k, (a[0] * b[1] - a[1] * b[0]) * k);
    }));
  const w = rows.length * n;
  for (let i = 0; i < rows.length - 1; i += 1)
    for (let j = 0; j < n - 1; j += 1) {
      const a = first + i * n + j;
      if (up > 0) {
        m.quad(a, a + n, a + n + 1, a + 1);
        m.quad(w + a, w + a + 1, w + a + n + 1, w + a + n);
      } else {
        m.quad(a, a + 1, a + n + 1, a + n);
        m.quad(w + a, w + a + n, w + a + n + 1, w + a + 1);
      }
    }
}

// A long leaf growing out along z, up first and then over.
function leaf(m, len, wide, { rise = 0.7, droop = 1.1, n = 6 } = {}) {
  const rows = [];
  for (let i = 0; i <= n; i += 1) {
    const u = i / n,
      w = wide * Math.sin(Math.PI * (0.06 + 0.94 * u ** 0.8)) * 0.5 + 0.02,
      y = len * (rise * u - droop * u * u * 0.8),
      z = len * u * (1 - 0.16 * u);
    rows.push([[-w, y + w * 0.34, z], [0, y, z], [w, y + w * 0.34, z]]);
  }
  sheet(m, rows);
}

function lollipop(m, r, h, c) {
  m.set(K.plain(0xffffff, 0.4)).at(0, h / 2, 0, () => m.cyl(r * 0.08, h, 8));
  m.at(0, h + r * 0.8, 0, () => {
    m.set(K.lacquer(c)).cyl(r, r * 0.32, 28, { b: r * 0.12 });
    for (const rx of [0, Math.PI])
      m.at(0, 0, 0, () => swirl(m, r * 0.86, 12, [K.lacquer(0xfffaf4), K.lacquer(c)], { lift: r * 0.165 }), { rx });
  }, { rx: HALF });
}

function macaroon(m, r, h, c) {
  const cream = K.plain(0xfffaf0, 0.7),
    rows = [
      [0, -h], [r * 0.86, -h], [r, -h * 0.8], [r * 1.03, -h * 0.58], [r * 0.93, -h * 0.56], [r * 0.93, -h * 0.44],
      [r * 1.03, -h * 0.42], [r, -h * 0.2], [r * 0.86, 0], [0, 0],
    ];
  m.set(K.plain(c, 0.55)).lathe(rows, 16, { paints: [null, null, null, null, cream] });
}

function cupcake(m, r, c, L) {
  m.set(K.stripesOf(c, K.lighter(c, 0.6), r * 0.13)).lathe([[r * 0.66, 0], [r, r * 1.1]], 24);
  m.set(K.plain(K.lighter(c, 0.75), 0.4));
  for (let i = 0; i < 4; i += 1)
    m.at(0, r * (1.16 + i * 0.32), 0, () => m.torus(r * (0.78 - i * 0.22), r * (0.3 - i * 0.02), 22, 8));
  m.at(0, r * 2.2, 0, () => m.lathe(cone(r * 0.3, r * 0.5), 14));
  m.set(K.lacquer(0xd8203a)).at(0, r * 2.72, 0, () => m.ball(r * 0.24, 14));
  for (let i = 0; i < 22; i += 1) {
    const a = i * 2.4, u = (i % 7) / 7;
    m.set(K.lacquer(L.a[i % 6])).at(
      Math.sin(a) * r * (1.02 - u * 0.7), r * (1.32 + u * 0.9), Math.cos(a) * r * (1.02 - u * 0.7),
      () => m.box(r * 0.05, r * 0.05, r * 0.18, { b: r * 0.02 }), { ry: i, rx: 0.5 },
    );
  }
}

function doughnut(m, r, c, L) {
  m.set(K.stone(0xe0a55e, 0xc98a42)).torus(r, r * 0.52, 30, 12);
  m.set(K.plain(c, 0.16)).at(0, r * 0.09, 0, () => m.torus(r, r * 0.515, 30, 12));
  for (let i = 0; i < 30; i += 1) {
    const a = i * 2.1, b = ((i * 7) % 10) / 10 - 0.5, q = r * (1 + b * 0.7);
    m.set(K.lacquer(L.a[i % 6])).at(
      Math.sin(a) * q, r * 0.09 + r * 0.515 * Math.cos(b * 1.4), Math.cos(a) * q,
      () => m.box(r * 0.07, r * 0.07, r * 0.24, { b: r * 0.03 }), { ry: i * 1.3 },
    );
  }
}

const caneOf = (h, w) => {
  const pts = [[0, 0, 0], [0, h * 0.5, 0], [0, h, 0]];
  for (let i = 1; i <= 12; i += 1) {
    const a = (i / 12) * Math.PI;
    pts.push([w - Math.cos(a) * w, h + Math.sin(a) * w, 0]);
  }
  pts.push([w * 2, h - w * 0.6, 0]);
  return pts;
};

// A picture built of bricks, like the ones on the machines.
function sprite(m, rows, ink, s, d = s) {
  const w = rows[0].length, h = rows.length;
  rows.forEach((row, y) => {
    for (let x = 0; x < w;) {
      const c = row[x];
      let n = 1;
      while (x + n < w && row[x + n] === c) n += 1;
      if (c !== ".")
        m.set(ink[c]).at((x + n / 2 - w / 2) * s, (h - y - 0.5) * s, 0, () => m.box(n * s, s, d, { b: s * 0.06 }));
      x += n;
    }
  });
}

const SPRITES = {
  crab: [
    "..#.....#..", "...#...#...", "..#######..", ".##.###.##.", "###########", "#.#######.#", "#.#.....#.#",
    "...##.##...",
  ],
  crab2: [
    "..#.....#..", "#..#...#..#", "#.#######.#", "###.###.###", "###########", ".#########.", "..#.....#..",
    ".#.......#.",
  ],
  heart: [".##..##.", "#oo#####", "#o######", "########", ".######.", "..####..", "...##..."],
  gem: ["..####..", ".#oo###.", "#oo#####", "########", ".######.", "..####..", "...##..."],
  cherry: ["....ggg.", "...g.g..", "..g...g.", ".##...##", "#o##.#o#", "####.###", ".##...##"],
  rocket: ["...##...", "..####..", "..#oo#..", "..#oo#..", "..####..", ".######.", "########", "#.y..y.#", "..y..y.."],
};

function cabinet(m, s, c, pic, ink) {
  m.at(0, 0, 0, () => {
    m.at(
      0, 0, 0,
      () =>
        m.set(K.lacquer(c)).cut([
          [-1.8, 0], [1.6, 0], [1.6, 2.6], [2.3, 3.0], [1.4, 3.5], [0.9, 5.6], [1.6, 6.6], [1.4, 7.7], [-1.8, 7.7],
        ], 3.8),
      { ry: -HALF },
    );
    m.set(K.plain(0x140a24, 0.2)).at(0, 4.52, 1.2, () => {
      m.box(3.3, 2.1, 0.1);
      m.set(K.glow(0x1a2a6a, 1.4)).box(2.9, 1.8, 0.2);
      m.at(0, -0.62, 0.12, () => sprite(m, pic, ink, 0.17, 0.08));
    }, { rx: -0.234 });
    m.set(K.glow(K.lighter(c, 0.35), 2.2)).at(0, 7.1, 1.52, () => m.box(3.3, 0.72, 0.16), { rx: 0.18 });
    m.set(K.metal(0xd0d4e8, 0.2)).at(-0.8, 3.15, 1.86, () => {
      m.cyl(0.06, 0.6, 8);
      m.set(K.lacquer(0xff3040)).at(0, 0.36, 0, () => m.ball(0.17, 10));
    });
    for (const k of [0.3, 0.7, 1.1]) m.set(K.glow(0xffe03a, 2)).at(k, 2.98, 1.9, () => m.cyl(0.14, 0.12, 10));
    m.set(K.plain(0x140a24, 0.4)).at(0, 1.3, 1.62, () => m.box(1.5, 1.5, 0.1));
  }, { s });
}

function teapot(m, s, p, band) {
  m.at(0, 0, 0, () => {
    m.set(p).lathe([[1.2, 0], [2.2, 0.5], [2.6, 1.6], [2.2, 2.8], [1.2, 3.4], [1.3, 3.55]], 28);
    m.lathe([[1.28, 3.5], [0.9, 3.95], [0.25, 4.15], [0.2, 4.3]], 22);
    m.at(0, 4.5, 0, () => m.ball(0.32, 12));
    m.tube([[2.1, 1.1, 0], [3.2, 1.6, 0], [3.7, 2.8, 0], [4.5, 3.5, 0]], 0.5, 12, { taper: (u) => 1.1 - u * 0.5 });
    m.tube([[-2, 2.8, 0], [-3.3, 3.1, 0], [-3.9, 2.1, 0], [-3.4, 1, 0], [-2.3, 0.8, 0]], 0.26, 10);
    m.set(band).at(0, 1.6, 0, () => m.torus(2.58, 0.13, 32, 6));
    m.at(0, 2.6, 0, () => m.torus(2.28, 0.1, 32, 6));
  }, { s });
}

const SLICE = [
  [-1.5, -1.6], [1.5, -1.6], [1.55, 0.5], [1.95, 0.9], [1.9, 1.5], [1.3, 1.9], [0, 2.05], [-1.3, 1.9], [-1.9, 1.5],
  [-1.95, 0.9], [-1.55, 0.5],
];

function toast(m, s) {
  m.set(K.plain(0xa8642c, 0.8)).cut(SLICE.map(([x, y]) => [x * s, y * s]), 0.5 * s);
  for (const k of [1, -1])
    m.set(K.stone(0xf0c98a, 0xcf9348)).at(
      0, 0, k * 0.255 * s, () => m.cut(SLICE.map(([x, y]) => [x * s * 0.88, y * s * 0.88]), 0.05 * s),
    );
}

function pancakes(m, r, deep, R) {
  const brown = K.stone(0xcf8a40, 0xb06f2c), pale = K.plain(0xf2d49a, 0.8);
  for (let y = 0; y < deep;) {
    const h = R.r(1.9, 2.7), q = r * R.r(0.94, 1.08);
    m.set(brown).at(
      R.r(-0.06, 0.06) * r, -y, R.r(-0.06, 0.06) * r,
      () =>
        m.lathe([[q * 0.86, -h], [q, -h * 0.72], [q, -h * 0.28], [q * 0.88, 0], [0, 0]], 18, { paints: [null, pale] }),
    );
    y += h * 0.97;
  }
  m.set(K.paintOf(0x9a4a12, { rough: 0.07 })).at(0, 0.03, 0, () => m.cyl(r * 0.78, 0.1, 22));
  for (let i = 0; i < 6; i += 1) {
    const a = i * 1.05 + R.r(0, 0.5), l = R.r(1.4, 4.5);
    m.tube(
      [
        [Math.sin(a) * r * 0.7, 0.05, Math.cos(a) * r * 0.7], [Math.sin(a) * r * 1.02, -0.25, Math.cos(a) * r * 1.02],
        [Math.sin(a) * r * 1.07, -l, Math.cos(a) * r * 1.07],
      ],
      0.26, 7,
    );
  }
}

function coral(m, h, c, R) {
  m.set(K.plain(c, 0.7));
  const grow = (x, y, z, a, tilt, len, w, more) => {
    const ex = x + Math.sin(a) * Math.sin(tilt) * len,
      ey = y + Math.cos(tilt) * len,
      ez = z + Math.cos(a) * Math.sin(tilt) * len;
    m.tube([[x, y, z], [(x + ex) / 2, (y + ey) / 2 + len * 0.06, (z + ez) / 2], [ex, ey, ez]], w, 6, {
      taper: (u) => 1 - u * 0.3,
    });
    m.at(ex, ey, ez, () => m.ball(w * 0.95, 6));
    if (more) {
      for (const k of [1, -1])
        grow(ex, ey, ez, a + k * R.r(0.5, 1.3), tilt * 0.5 + R.r(0.15, 0.55), len * 0.7, w * 0.72, more - 1);
    }
  };
  for (let i = 0; i < 3; i += 1) grow(0, 0, 0, i * 2.1 + R.r(0, 1), R.r(0.2, 0.55), h * 0.42, h * 0.06, 2);
}

function castle(m, s, p, roof, flag) {
  m.at(0, 0, 0, () => {
    m.set(p).at(0, 1.5, 0, () => m.box(5, 3, 3.6, { b: 0.1 }));
    for (const [x, z, h] of [[-2.6, 1.6, 5], [2.6, 1.6, 5.6], [-2.4, -1.6, 6.4], [2.3, -1.6, 4.6], [0, -0.4, 8]])
      m.at(x, 0, z, () => {
        m.set(p).lathe([[1, 0], [0.92, h - 0.6], [1.15, h - 0.4], [1.15, h], [0.9, h]], 14);
        m.set(roof).at(0, h, 0, () => m.lathe(cone(1.25, 2.1), 14));
        m.set(K.plain(0x2a2436, 0.8)).at(0, h * 0.62, 0.93, () => m.box(0.34, 0.8, 0.16));
        m.set(flag).at(0.36, h + 2.2, 0, () => m.cut([[-0.4, -0.3], [0.5, 0], [-0.4, 0.3]], 0.06));
      });
    m.set(K.plain(0x2a2436, 0.8)).at(
      0, 1, 1.82, () => m.cut([[-0.7, -1], [0.7, -1], [0.7, 0.3], [0.35, 0.9], [-0.35, 0.9], [-0.7, 0.3]], 0.06),
    );
  }, { s });
}

// Headed along z. The tail is a part of its own if it is to wag.
function fish(m, c, c2, tail = true) {
  m.set(K.lacquer(c)).at(0, 0, 0, () => m.ball(1, 16, { sy: 0.92 }), { sx: 0.5, sz: 1.5 });
  m.set(K.plain(c2, 0.3)).at(0, -0.12, 0.1, () => m.ball(0.93, 12, { sy: 0.86 }), { sx: 0.49, sz: 1.5 });
  m.set(K.lacquer(c));
  if (tail) m.at(0, 0, -1.3, () => m.cut([[0, -0.2], [1.3, -1], [1, 0], [1.3, 1], [0, 0.2]], 0.1), { ry: HALF });
  m.at(0, 0, 0, () => m.cut([[-0.7, 0.7], [0.9, 0.6], [0.7, 1.3], [-0.1, 1.45]], 0.1), { ry: HALF });
  for (const k of [1, -1]) {
    m.set(K.plain(0xffffff, 0.2)).at(k * 0.36, 0.26, 1.02, () => m.ball(0.23, 10));
    m.set(K.plain(0x101018, 0.1)).at(k * 0.5, 0.27, 1.1, () => m.ball(0.13, 8));
    m.set(K.lacquer(c)).at(k * 0.48, -0.25, 0.3, () => m.cut([[0, 0], [0.8, -0.4], [0.7, 0.1], [0.1, 0.3]], 0.07), {
      ry: HALF,
      rz: k * 0.6,
    });
  }
}

function chest(m, s, L) {
  m.at(0, 0, 0, () => {
    m.set(K.varnish(0x7a4426)).at(0, 0.75, 0, () => m.box(3.4, 1.5, 2));
    m.at(0, 1.9, -0.95, () => m.at(0, 0, 0, () => m.cyl(1, 3.4, 18), { rz: HALF }), { rx: -0.9 });
    m.set(L.metal2);
    for (const k of [-1.2, 0, 1.2]) m.at(k, 0.76, 0, () => m.box(0.26, 1.56, 2.08));
    m.set(K.gold);
    for (let i = 0; i < 20; i += 1)
      m.at(
        Math.sin(i * 2.4) * (0.2 + (i % 5) * 0.28), 1.55 + (i % 3) * 0.16, Math.cos(i * 1.7) * 0.7,
        () => m.cyl(0.3, 0.08, 10), { rx: i * 0.7, rz: i * 1.1 },
      );
    for (const [x, c] of [[-0.9, 0xff3050], [0.7, 0x30d0a0], [0.1, 0x4080ff]])
      m.set(K.glass(c)).at(x, 1.85, 0.2, () => m.lathe([[0, -0.3], [0.3, 0], [0.2, 0.14], [0, 0.14]], 6));
  }, { s });
}

function spool(m, q, h, c, L) {
  m.set(L.wood);
  for (const k of [0, 1]) m.at(0, k * (h - h * 0.1) + h * 0.05, 0, () => m.cyl(q * 1.18, h * 0.1, 24));
  m.at(0, h / 2, 0, () => m.cyl(q * 0.2, h * 1.01, 10));
  m.set(K.stripesZ(c, K.darker(c, 0.3), h * 0.015, 0.8)).at(0, h / 2, 0, () => m.cyl(q, h * 0.8, 24, { cap: false }));
}

function button(m, q, h, c) {
  m.set(K.lacquer(c)).lathe([
    [0, 0], [q * 0.94, 0], [q, h * 0.3], [q, h * 0.8], [q * 0.92, h], [q * 0.82, h * 0.9], [q * 0.76, h * 0.7],
    [0, h * 0.7],
  ], 26);
  m.set(K.plain(K.darker(c, 0.75), 0.9));
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]])
    m.at(a * q * 0.22, h * 0.71, b * q * 0.22, () => m.cyl(q * 0.12, 0.02 * q, 10));
}

function shears(m, s, c) { // open, points down
  m.at(0, 0, 0, () => {
    for (const k of [1, -1])
      m.at(0, 0, k * 0.14, () => {
        m.set(K.steel).cut([[-0.3, 0.6], [-0.06, -4.4], [0.34, 0.2], [0.24, 1.2], [-0.2, 1.2]], 0.24);
        m.set(K.lacquer(c)).tube([[0, 1, 0], [k * 0.35, 2.1, 0]], 0.2, 8);
        m.at(k * 0.95, 3, 0, () => m.torus(0.92, 0.22, 24, 8), { rx: HALF });
      }, { rz: k * 0.3 });
    m.set(K.gold).at(0, 0.6, 0, () => m.cyl(0.2, 0.7, 12), { rx: HALF });
  }, { s });
}

const CHESS = {
  pawn: [[0.34, 1.7], [0.55, 1.85], [0.3, 1.95], [0.3, 2.05]],
  rook: [[0.42, 2.2], [0.64, 2.45], [0.68, 3], [0.5, 3], [0.5, 2.8], [0, 2.8]],
  bishop: [[0.34, 2.4], [0.62, 2.55], [0.3, 2.68], [0.3, 2.8]],
  queen: [[0.33, 3.1], [0.64, 3.25], [0.36, 3.4], [0.66, 4.2], [0.5, 4.2], [0, 4.4]],
  king: [[0.36, 3.3], [0.68, 3.45], [0.4, 3.6], [0.66, 4.4], [0.5, 4.5], [0, 4.7]],
  knight: [[0.5, 1], [0, 1]],
};

function chessman(m, kind, s, p) {
  m.at(0, 0, 0, () => {
    m.set(p).lathe([[0, 0], [1, 0], [1, 0.22], [0.8, 0.32], [0.86, 0.5], [0.5, 0.75], ...CHESS[kind]], 24);
    if (kind === "pawn") m.at(0, 2.35, 0, () => m.ball(0.5, 18));
    if (kind === "rook") around(m, 6, 0.59, () => m.box(0.3, 0.32, 0.18, { b: 0.04 }), { y: 3.1 });
    if (kind === "bishop") {
      m.at(0, 3.3, 0, () => m.ball(0.5, 18, { sy: 1.4 }));
      m.at(0, 4.08, 0, () => m.ball(0.15, 10));
    }
    if (kind === "queen") {
      around(m, 8, 0.58, () => m.ball(0.13, 8), { y: 4.25 });
      m.at(0, 4.5, 0, () => m.ball(0.2, 10));
    }
    if (kind === "king") {
      m.at(0, 5.1, 0, () => m.box(0.2, 0.9, 0.2));
      m.at(0, 5.18, 0, () => m.box(0.6, 0.2, 0.2));
    }
    if (kind === "knight")
      m.at(
        0, 0.9, 0,
        () =>
          m.cut(
            [
              [-0.55, 0], [0.5, 0], [0.42, 0.6], [0.15, 1], [0.75, 0.95], [0.95, 1.25], [0.8, 1.6], [0.35, 2],
              [0.2, 2.35], [0, 2.05], [-0.35, 1.7], [-0.62, 1],
            ],
            0.62, { b: 0.12 },
          ),
      );
  }, { s });
}

function die(m, w, c, ink) {
  m.set(K.plain(c, 0.16)).box(w, w, w, { b: w * 0.1 });
  m.set(K.inked(c, ink, 0.16));
  for (const [n, rx, rz] of [[1, 0, 0], [6, Math.PI, 0], [2, HALF, 0], [5, -HALF, 0], [3, 0, HALF], [4, 0, -HALF]])
    m.at(0, 0, 0, () => m.at(0, w / 2, 0, () => m.print(w * 0.78, w * 0.78, PIC.pips(n))), { rx, rz });
}

function card(m, w, h, c, pic) { // standing, face to z
  m.set(K.plain(0xfffaf0, 0.4)).box(w, h, w * 0.025, { b: w * 0.008 });
  m.set(K.inked(0xfffaf0, c, 0.4)).at(0, 0, w * 0.013, () => m.stamp(w * 0.3, pic), { rx: HALF });
  m.set(K.checks(0xc8283a, 0xfff0e0, w * 0.06, 0.4)).at(
    0, 0, -w * 0.014, () => m.box(w * 0.86, h * 0.9, 0.01 * w, { b: 0.001 }),
  );
}

function pumpkin(m, s, lit) {
  m.at(0, 0, 0, () => {
    m.set(K.plain(0xf07a1c, 0.45));
    around(m, 9, 0.46, () => m.ball(0.62, 10, { sy: 1.18 }), { y: 0.72 });
    m.set(K.plain(0x5f7a34, 0.8)).tube([[0, 1.3, 0], [0.04, 1.6, 0], [0.2, 1.8, 0.05]], 0.11, 7);
    if (!lit) return;
    m.set(K.glow(0xffc03a, 3.4));
    for (const k of [1, -1])
      m.at(k * 0.36, 0.92, 1.0, () => m.cut([[-0.16, -0.1], [0.16, -0.1], [k * -0.06, 0.18]], 0.12), { ry: k * 0.32 });
    m.at(
      0, 0.5, 1.06,
      () =>
        m.cut([
          [-0.55, 0.16], [-0.34, -0.06], [-0.18, 0.04], [0, -0.16], [0.18, 0.04], [0.34, -0.06], [0.55, 0.16],
          [0.26, 0.1], [0.1, 0.18], [-0.1, 0.18], [-0.26, 0.1],
        ], 0.1),
    );
  }, { s });
}

function deadTree(m, h, c, R) {
  m.set(K.varnish(c)).tube(
    [[0, -0.3, 0], [h * 0.03, h * 0.25, 0], [-h * 0.03, h * 0.5, h * 0.02], [h * 0.04, h * 0.78, 0]], h * 0.07, 8,
    { taper: (u) => 1.2 - u * 0.75 },
  );
  for (let i = 0; i < 6; i += 1) {
    const a = i * 2.2 + R.r(0, 0.7),
      y = h * (0.36 + i * 0.08),
      l = h * R.r(0.24, 0.4),
      sx = Math.sin(a),
      sz = Math.cos(a);
    m.tube(
      [
        [0, y, 0], [sx * l * 0.5, y + l * 0.2, sz * l * 0.5], [sx * l * 0.8, y + l * 0.62, sz * l * 0.8],
        [sx * l * 1.05, y + l * 0.72, sz * l * 1.05],
      ],
      h * 0.026, 6, { taper: (u) => 1.1 - u * 0.85 },
    );
    m.tube(
      [
        [sx * l * 0.5, y + l * 0.2, sz * l * 0.5],
        [sx * l * 0.66 + sz * l * 0.2, y + l * 0.14, sz * l * 0.66 - sx * l * 0.2],
        [sx * l * 0.9 + sz * l * 0.3, y + l * 0.34, sz * l * 0.9 - sx * l * 0.3],
      ],
      h * 0.014, 5, { taper: (u) => 1.1 - u * 0.85 },
    );
  }
}

function manor(m, w, wall, roof, lit, R) {
  const win = (x, y, z, ry, s) =>
    m.at(x, y, z, () => {
      m.set(K.glow(lit, 2.4)).cut([[-0.5, -0.9], [0.5, -0.9], [0.5, 0.4], [0, 1], [-0.5, 0.4]], 0.1);
      m.set(K.plain(0x140c1c, 0.8));
      m.box(0.12, 1.8, 0.16);
      m.box(1, 0.12, 0.16);
    }, { ry, s });
  const tower = (x, z, r, h, tilt) =>
    m.at(x, 0, z, () => {
      m.set(K.paintOf(wall, { c2: K.darker(wall, 0.35), rough: 0.8, pat: K.PAGES })).at(
        0, h / 2, 0, () => m.cyl(r, h, 8, { cap: false }),
      );
      m.set(K.paintOf(roof, { c2: K.darker(roof, 0.4), rough: 0.7, pat: K.PAGES })).at(
        0, h, 0, () => m.lathe([[r * 1.35, 0], [r * 0.6, r * 1.6], [0, r * 4]], 8),
      );
      m.set(K.gold).at(0, h + r * 4, 0, () => m.ball(r * 0.14, 8));
      for (let i = 0; i < 4; i += 1)
        if (R.chance(0.7))
          win(Math.sin(i * HALF) * r * 0.95, h * 0.72, Math.cos(i * HALF) * r * 0.95, i * HALF, r * 0.36);
    }, { rz: tilt });
  m.set(K.paintOf(wall, { c2: K.darker(wall, 0.35), rough: 0.8, pat: K.PAGES })).at(
    0, w * 0.4, 0, () => m.box(w, w * 0.8, w * 0.7),
  );
  m.set(K.paintOf(roof, { c2: K.darker(roof, 0.4), rough: 0.7, pat: K.PAGES })).at(
    0, w * 0.8, 0, () => m.cut([[-w * 0.6, 0], [w * 0.6, 0], [w * 0.3, w * 0.5], [-w * 0.3, w * 0.5]], w * 0.8),
  );
  tower(-w * 0.5, w * 0.24, w * 0.17, w * 1.2, 0.05);
  tower(w * 0.46, -w * 0.16, w * 0.2, w * 1.45, -0.05);
  for (const x of [-0.22, 0.22]) for (const y of [0.22, 0.56]) win(x * w, y * w, w * 0.36, 0, w * 0.075);
  m.set(K.plain(0x1a1024, 0.7)).at(0, w * 0.12, w * 0.36, () => m.box(w * 0.14, w * 0.24, 0.1));
}

const bat = (m) => {
  m.set(K.felt(0x2a1c3a)).ball(0.42, 10, { sy: 1.2 });
  m.at(0, 0.55, 0.2, () => m.ball(0.3, 10));
  for (const k of [1, -1]) {
    m.at(k * 0.17, 0.86, 0.2, () => m.lathe(cone(0.12, 0.3), 6));
    m.set(K.glow(0xffd23a, 3)).at(k * 0.12, 0.6, 0.46, () => m.ball(0.06, 6));
    m.set(K.felt(0x2a1c3a));
  }
};

const batWing = (m, k) =>
  m.set(K.felt(0x3a2852)).at(0, 0, 0, () =>
    m.cut(
      k > 0
        ? [[0, -0.2], [0.7, -0.5], [1, -0.1], [1.5, -0.45], [1.8, 0.05], [2.5, 0], [1.5, 0.75], [0, 0.35]]
        : [[0, 0.35], [-1.5, 0.75], [-2.5, 0], [-1.8, 0.05], [-1.5, -0.45], [-1, -0.1], [-0.7, -0.5], [0, -0.2]],
      0.06,
    ), { rx: -HALF });
const plume = (m, k, c, c2) => { // a butterfly's wing, k says which
  m.set(K.plain(c, 0.5));
  const flip = (pts) => (k > 0 ? pts : pts.map(([x, y]) => [-x, y]).reverse());
  m.at(0, 0, 0, () => {
    m.cut(flip([[0, 0], [1.5, 0.2], [2, 1.2], [1.3, 1.7], [0.4, 0.9]]), 0.05);
    m.cut(flip([[0, 0], [0.2, -0.9], [1, -1.3], [1.5, -0.6], [1.2, 0.1]]), 0.05);
    m.set(K.plain(c2, 0.5));
    m.at(k * 1.35, 1.05, 0.04, () => m.cut(K.disc(0.32, 10), 0.05));
    m.at(k * 0.85, -0.65, 0.04, () => m.cut(K.disc(0.24, 10), 0.05));
  }, { rx: -HALF });
};

function daisy(m, h, r, c, eye, R) {
  const x = R.r(-0.1, 0.1) * h, z = R.r(-0.1, 0.1) * h, green = K.felt(0x4f8f3a);
  m.set(green).tube([[0, -0.2, 0], [x * 0.3, h * 0.4, z * 0.2], [x, h, z]], r * 0.075, 7);
  for (const k of [1, 2.6])
    m.at(x * 0.25, h * 0.26 * k * 0.7, z * 0.2, () => leaf(m, r * 1.5, r * 0.6), { ry: k * 2.4 });
  m.at(x, h, z, () => {
    m.set(K.plain(c, 0.6));
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * TAU;
      m.at(Math.sin(a) * r * 0.62, r * 0.06, Math.cos(a) * r * 0.62, () => m.ball(r * 0.4, 8, { sy: 0.2 }), {
        ry: a,
        sx: 0.46,
        rx: -0.16,
      });
    }
    m.set(K.stone(eye, K.darker(eye, 0.4))).ball(r * 0.36, 14, { sy: 0.55 });
  }, { rx: R.r(0.3, 0.8), ry: R.r(0, 6) });
}

function toadstool(m, h, c) {
  m.set(K.plain(0xfbf0dc, 0.7)).lathe([[h * 0.2, 0], [h * 0.13, h * 0.3], [h * 0.12, h * 0.66]], 14);
  m.set(K.plain(c, 0.3)).at(
    0, h * 0.6, 0,
    () => m.lathe([[h * 0.12, 0.03 * h], [h * 0.5, 0], [h * 0.48, h * 0.12], [h * 0.3, h * 0.34], [0, h * 0.42]], 22),
  );
  m.set(K.plain(0xffffff, 0.6));
  for (let i = 0; i < 9; i += 1) {
    const a = i * 2.4, u = 0.25 + (i % 3) * 0.28;
    m.at(
      Math.sin(a) * h * 0.46 * u * 1.15, h * (0.6 + 0.42 * Math.sqrt(Math.max(0, 1 - u * u * 1.12))),
      Math.cos(a) * h * 0.46 * u * 1.15, () => m.ball(h * 0.05, 8, { sy: 0.6 }),
    );
  }
}

function wateringCan(m, s, p, L) {
  m.at(0, 0, 0, () => {
    m.set(p).lathe([[1.7, 0], [1.9, 0.2], [1.7, 3], [1.3, 3.3]], 24);
    m.tube([[1.5, 0.8, 0], [3, 2, 0], [4.2, 3.6, 0]], 0.34, 10, { taper: (u) => 1.2 - u * 0.4 });
    m.at(4.4, 3.8, 0, () => m.lathe([[0.3, -0.3], [0.9, 0.4], [0, 0.5]], 16), { rz: -0.8 });
    m.set(L.metal).tube([[-1.7, 0.8, 0], [-3.1, 1.6, 0], [-2.7, 3.6, 0], [-0.9, 4.6, 0], [0.8, 3.4, 0]], 0.2, 8);
    m.at(0, 1.4, 0, () => m.torus(1.86, 0.1, 28, 6));
  }, { s });
}

function cactus(m, h, c, R) {
  const p = K.stripesOf(c, K.darker(c, 0.25), h * 0.03, 0.7),
    limb = (x, y, z, r, l) =>
      m.at(x, y, z, () => m.set(p).lathe([[r * 0.8, 0], [r, l * 0.2], [r, l * 0.75], [r * 0.6, l * 0.96], [0, l]], 12));
  limb(0, 0, 0, h * 0.17, h);
  for (const k of [1, -1]) {
    const y = h * R.r(0.3, 0.5);
    m.set(p).tube([[0, y, 0], [k * h * 0.26, y, 0], [k * h * 0.33, y + h * 0.08, 0]], h * 0.085, 8);
    limb(k * h * 0.33, y + h * 0.04, 0, h * 0.09, h * R.r(0.26, 0.4));
  }
  m.set(K.plain(0xff6aa0, 0.5));
  around(m, 7, h * 0.05, () => m.ball(h * 0.05, 6, { sy: 0.7 }), { y: h * 1.01 });
}

function palm(m, h, R) {
  const x = h * R.r(0.16, 0.3), pts = [0, 0.25, 0.5, 0.75, 1].map((u) => [x * u * u, h * u, 0]);
  m.set(K.stripesZ(0xa87a4a, 0x86592f, h * 0.02, 0.8)).tube(pts, h * 0.05, 9, { taper: (u) => 1.3 - u * 0.5 });
  m.at(x, h, 0, () => {
    m.set(K.felt(0x3f9a4a));
    for (let i = 0; i < 8; i += 1)
      m.at(0, 0, 0, () => leaf(m, h * 0.56, h * 0.15, { rise: 0.5, droop: 1.15 }), {
        ry: (i / 8) * TAU + R.r(-0.2, 0.2),
      });
    m.set(K.plain(0x6a4428, 0.7));
    for (const a of [0, 2.1, 4.2])
      m.at(Math.sin(a) * h * 0.06, -h * 0.05, Math.cos(a) * h * 0.06, () => m.ball(h * 0.05, 10));
  });
}

function parasol(m, h, r, c, c2) {
  m.set(K.plain(0xffffff, 0.4)).at(0, h / 2, 0, () => m.cyl(h * 0.016 + 0.04, h, 8));
  m.at(0, h, 0, () => {
    const n = 12;
    for (let i = 0; i < n; i += 1) {
      m.set(K.felt(i % 2 ? c2 : c));
      const at = (q, y, k) => {
        const a = ((i + k) / n) * TAU;
        return [Math.sin(a) * q, y, Math.cos(a) * q];
      };
      sheet(m, [
        [at(r, -r * 0.42, 0), at(r, -r * 0.42, 1)], [at(r * 0.62, -r * 0.14, 0), at(r * 0.62, -r * 0.14, 1)],
        [at(0.02, 0, 0), at(0.02, 0, 1)],
      ], 1);
    }
    m.set(K.gold).ball(r * 0.05, 8);
  });
}

function bucket(m, s, c, c2) {
  m.at(0, 0, 0, () => {
    m.set(K.plain(c, 0.28)).lathe([
      [0, 0], [1.3, 0], [1.75, 3], [1.95, 3], [1.95, 3.25], [1.7, 3.25], [1.3, 0.3], [0, 0.3],
    ], 24);
    m.set(K.plain(c2, 0.28)).at(0, 3.1, 0, () => m.torus(1.85, 0.09, 20, 6, { arc: Math.PI }), { rx: -1.1 });
    m.set(K.inked(c, 0xffffff)).at(0, 1.6, 1.55, () => m.stamp(0.8, PIC.star), { rx: HALF - 0.15 });
  }, { s });
}

function spade(m, s, c) {
  m.at(0, 0, 0, () => {
    m.set(K.plain(c, 0.28)).cut([
      [-0.9, 1.6], [-0.95, 0.4], [-0.5, -0.8], [0, -1.3], [0.5, -0.8], [0.95, 0.4], [0.9, 1.6],
    ], 0.2);
    m.at(0, 3.4, 0, () => m.cyl(0.2, 4, 10));
    m.at(0, 5.6, 0, () => m.torus(0.6, 0.2, 18, 8), { rx: HALF });
  }, { s });
}

function turret(m, r, h, p) { // the shape a bucket leaves
  m.set(p).lathe([[r * 1.14, -h], [r, 0], [r * 0.8, 0], [r * 0.78, -r * 0.12], [0, -r * 0.12]], 18);
  around(m, 8, r * 0.89, () => m.box(r * 0.38, r * 0.3, r * 0.2, { b: r * 0.03 }), { y: r * 0.13 });
}

const crystal = (m, r, h, c, seg = 6) =>
  m.set(K.glass(c)).lathe([[r * 0.8, 0], [r, h * 0.2], [r * 0.9, h * 0.72], [0, h]], seg);
const brilliant = (m, r, c) =>
  m.set(K.glass(c)).lathe([[0, -r], [r, 0], [r, r * 0.08], [r * 0.62, r * 0.46], [0, r * 0.46]], 9);
const rosette = (m, r, L, k) => {
  for (const [q0, q1, n, e] of [[0.68, 1, 24, 0], [0.4, 0.66, 12, 2], [0.12, 0.38, 6, 4]])
    for (const rx of [0, Math.PI])
      m.at(
        0, 0, 0,
        () =>
          m.pie(r * q1, n, L.a.map((_, i) => K.glow(L.a[(i + e + k) % 6], 1.15)), { lift: 0.5, r0: r * q0, seg: 3 }),
        { rx },
      );
  m.set(L.metal);
  for (const q of [1, 0.67, 0.39, 0.12]) m.torus(r * q, r * 0.018, 48, 6);
  for (let i = 0; i < 12; i += 1)
    m.at(
      Math.sin((i / 12) * TAU) * r * 0.56, 0, Math.cos((i / 12) * TAU) * r * 0.56,
      () => m.box(r * 0.016, 1.3, r * 0.88), { ry: (i / 12) * TAU },
    );
};

// Paper. A facet of it seen from both sides, and a bellows folded from it.
const flap = (m, ...p) => {
  const [a, b, c] = p, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  for (const k of [1, -1]) {
    const i = p.map((q) => m.vert(...q, n[0] * k, n[1] * k, n[2] * k));
    if (k < 0) i.reverse();
    if (i.length > 3) m.quad(...i);
    else m.tri(...i);
  }
};

function bellows(m, r, deep, paints) {
  const at = (i, y, q) => {
    const a = ((i + 0.5) / 4) * TAU;
    return [Math.sin(a) * q, y, Math.cos(a) * q];
  };
  for (let k = 0, y = 0; y > -deep; k += 1) {
    const h = 1.9, q0 = r * (k % 2 ? 0.9 : 1.24), q1 = r * (k % 2 ? 1.24 : 0.9);
    m.set(paints[(k >> 1) % paints.length]);
    for (let i = 0; i < 4; i += 1) flap(m, at(i, y - h, q1), at(i + 1, y - h, q1), at(i + 1, y, q0), at(i, y, q0));
    y -= h;
  }
  m.set(paints[0]);
  flap(m, at(0, 0, r * 1.24), at(1, 0, r * 1.24), at(2, 0, r * 1.24), at(3, 0, r * 1.24));
}
// Cut-outs slotted together, so that they stand.
const slotted = (m, pts, d, n = 2) => {
  for (let i = 0; i < n; i += 1) m.at(0, 0, 0, () => m.cut(pts, d, { b: d * 0.2 }), { ry: (i / n) * Math.PI });
};

const FIR = [
  [-0.16, 0], [0.16, 0], [0.16, 0.7], [1.5, 0.7], [0.75, 1.7], [1.15, 1.7], [0.52, 2.7], [0.8, 2.7], [0, 4],
  [-0.8, 2.7], [-0.52, 2.7], [-1.15, 1.7], [-0.75, 1.7], [-1.5, 0.7], [-0.16, 0.7],
];

const puffs = (list) => {
  const out = [];
  for (const [x, y, r, from, to] of list)
    for (let i = 0; i <= 7; i += 1) {
      const a = from + (to - from) * (i / 7);
      out.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
    }
  return out;
};

const CLOUD = puffs([
  [2.2, 0, 0.9, -HALF, 1.2], [1, 0.75, 1.15, 0.1, 2], [-0.75, 0.7, 1.3, 0.9, 2.9], [-2.3, 0, 0.9, 1.8, 4.71],
]);

const ROUND = puffs([[0.75, 2.2, 0.85, -1.2, 1.2], [0, 3.1, 0.95, 0, Math.PI], [-0.75, 2.2, 0.85, 1.94, 4.34]]);
function keep(m, w, h, p, roof, dark) { // the front of a castle, cut from card
  const out = [[-w, 0], [w, 0], [w, h]], n = 5;
  for (let i = 0; i < n * 2 - 1; i += 1) {
    const x = w - (i * w * 2) / (n * 2 - 1), x1 = w - ((i + 1) * w * 2) / (n * 2 - 1), y = i % 2 ? h : h * 1.16;
    out.push([x, y], [x1, y]);
  }
  m.set(p).cut(
    [...out, [-w, h]].filter((q, i, l) => !i || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 1e-6), w * 0.05,
  );
  m.set(dark).at(
    0, 0, w * 0.03,
    () =>
      m.cut([
        [-w * 0.26, 0], [w * 0.26, 0], [w * 0.26, h * 0.36], [w * 0.14, h * 0.5], [-w * 0.14, h * 0.5],
        [-w * 0.26, h * 0.36],
      ], w * 0.03),
  );
  for (const k of [1, -1])
    m.at(k * w * 1.08, 0, w * 0.08, () => {
      m.set(p).cut([[-w * 0.26, 0], [w * 0.26, 0], [w * 0.26, h * 1.4], [-w * 0.26, h * 1.4]], w * 0.05);
      m.set(roof).at(0, h * 1.38, w * 0.02, () => m.cut([[-w * 0.36, 0], [w * 0.36, 0], [0, h * 0.72]], w * 0.05));
      m.set(dark).at(
        0, h * 0.98, w * 0.03,
        () =>
          m.cut([[-w * 0.07, 0], [w * 0.07, 0], [w * 0.07, h * 0.2], [0, h * 0.28], [-w * 0.07, h * 0.2]], w * 0.03),
      );
    });
}

function boat(m, s) {
  m.at(0, 0, 0, () => {
    const bow = [0, 1.5, 3.1], stern = [0, 1.5, -3.1], peak = [0, 2.9, 0];
    for (const k of [1, -1]) {
      const rail = [k * 1.25, 1.25, 0], keel = [[0, 0, 1.7], [0, 0, -1.7]];
      flap(m, bow, keel[0], rail);
      flap(m, stern, rail, keel[1]);
      flap(m, keel[0], keel[1], rail);
      flap(m, [k * 0.9, 1, 0.9], [k * 0.9, 1, -0.9], peak);
    }
    for (const k of [1, -1]) flap(m, [0.9, 1, k * 0.9], [-0.9, 1, k * 0.9], peak);
  }, { s });
}

const crane = (m) => {
  m.set(K.plain(0xffffff, 0.95));
  for (const k of [1, -1]) {
    flap(m, [0, -0.5, 0], [k * 0.4, 0.3, 0.7], [k * 0.4, 0.3, -0.7]);
    flap(m, [0, 0.95, 0], [k * 0.4, 0.3, 0.7], [k * 0.4, 0.3, -0.7]);
    flap(m, [0, -0.35, 0.5], [k * 0.3, 0.25, 0.7], [0, 1.7, 2.3]);
    flap(m, [0, -0.35, -0.5], [k * 0.3, 0.25, -0.7], [0, 1.6, -2.5]);
  }
  flap(m, [0, 1.7, 2.3], [0.1, 1.35, 2.2], [0, 1.15, 3.1]);
  flap(m, [0, 1.7, 2.3], [-0.1, 1.35, 2.2], [0, 1.15, 3.1]);
};

const craneWing = (c) => (m, k) => {
  m.set(K.plain(c, 0.95));
  flap(m, [0, 0.3, 0.8], [k * 1.7, 0.42, 0.35], [k * 3.4, 0.3, -0.9], [0, 0.3, -0.8]);
};

const beachball = (m, r, L) => {
  const rows = [];
  for (let i = 0; i <= 10; i += 1) {
    const a = -HALF + (i / 10) * Math.PI;
    rows.push([Math.max(0, Math.cos(a) * r), Math.sin(a) * r]);
  }
  for (let i = 0; i < 6; i += 1)
    m.set(i % 2 ? K.plain(0xffffff, 0.2) : K.plain(L.a[i % 5], 0.2)).at(
      0, 0, 0, () => m.lathe(rows, 4, { arc: TAU / 6 }), { ry: (i / 6) * TAU },
    );
};

function cone99(m, s, c, c2) {
  m.at(0, 0, 0, () => {
    m.set(K.checks(0xe8b066, 0xc98a42, 0.3, 0.8)).lathe([[0.04, 0], [1, 3.4], [1.12, 3.4], [1.12, 3.7]], 20);
    m.set(K.plain(c, 0.5)).at(0, 4.2, 0, () => m.ball(1.2, 20));
    m.set(K.plain(c2, 0.5)).at(0, 5.7, 0, () => m.ball(0.98, 18));
    m.set(K.plain(0x6a3a24, 0.7)).at(0.5, 6.4, 0, () => m.cyl(0.17, 2, 8), { rz: -0.4 });
  }, { s });
}

const gullBody = (m) => {
  m.set(K.plain(0xffffff, 0.6)).at(0, 0, 0, () => m.ball(0.5, 12, { sy: 0.8 }), { sz: 2 });
  m.at(0, 0.22, 0.95, () => m.ball(0.32, 10));
  m.set(K.plain(0xffa62e, 0.4)).at(0, 0.18, 1.24, () => m.lathe(cone(0.1, 0.4), 7), { rx: HALF });
  m.set(K.plain(0x1c1c24, 0.4));
  for (const k of [1, -1]) m.at(k * 0.2, 0.3, 1.14, () => m.ball(0.06, 6));
  m.set(K.plain(0x9aa6b4, 0.6)).at(0, 0, -1.1, () => m.cut([[-0.2, 0], [0.2, 0], [0.42, 0.7], [-0.42, 0.7]], 0.06), {
    rx: -HALF,
  });
};

const gullWing = (m, k) => {
  m.set(K.plain(0xe4eaf0, 0.6));
  flap(m, [0, 0.1, 0.45], [k * 1.4, 0.4, 0.42], [k * 1.4, 0.4, -0.25], [0, 0.1, -0.5]);
  flap(m, [k * 1.4, 0.4, 0.42], [k * 2.6, 0.22, -0.2], [k * 2.5, 0.22, -0.42], [k * 1.4, 0.4, -0.25]);
  m.set(K.plain(0x2a2a34, 0.6));
  flap(m, [k * 2.6, 0.22, -0.2], [k * 3.1, 0.12, -0.5], [k * 2.5, 0.22, -0.42]);
};

// A sail with the wind in it, hung from its top edge.
const sail = (m, w, h, belly, c) => {
  m.set(K.plain(c, 0.9));
  const rows = [];
  for (let i = 0; i <= 4; i += 1) {
    const v = i / 4, row = [];
    for (let j = 0; j <= 6; j += 1) {
      const u = j / 6;
      row.push([
        (u - 0.5) * w * (1 - 0.08 * Math.sin(v * Math.PI)), -v * h,
        belly * Math.sin(u * Math.PI) * Math.sin((0.12 + v * 0.8) * Math.PI),
      ]);
    }
    rows.push(row);
  }
  sheet(m, rows, -1);
};

function ship(m, s, L, c) { // bow along z
  m.at(0, 0, 0, () => {
    const plank = K.paintOf(0x7a4a2c, { c2: 0x55301c, rough: 0.5, pat: K.PAGES });
    m.at(0, 0, 0, () => {
      m.set(plank).cut(
        [[-4.2, 2.7], [-3.9, 0.2], [-3, -0.9], [2.4, -0.9], [3.8, 0.4], [4.9, 2.3], [3, 1.7], [-1.9, 1.5], [-2.1, 2.6]],
        2.6, { b: 0.4 },
      );
      m.set(K.lacquer(c)).cut([[-4, 1.5], [-3.95, 1.1], [4.1, 1.15], [4.35, 1.55]], 2.7, { b: 0.05 });
    }, { ry: -HALF });
    m.set(K.varnish(0x5a3620)).tube([[0, 1.9, 4], [0, 3.4, 7.2]], 0.13, 7);
    for (const [z, h, w] of [[2.3, 7.4, 3.4], [-0.2, 9, 4], [-2.9, 6.6, 3]]) {
      m.set(K.varnish(0x5a3620)).at(0, h / 2 + 1, z, () => m.cyl(0.13, h, 8));
      for (const [y, k] of [[h * 0.52, 1], [h * 0.86, 0.72]]) {
        m.set(K.varnish(0x5a3620)).at(0, y + 1, z + 0.14, () => m.cyl(0.07, w * k * 1.1, 6), { rz: HALF });
        m.at(0, y + 0.96, z + 0.16, () => sail(m, w * k, h * 0.34 * (k + 0.1), 0.8, 0xf6ead0));
      }
      m.set(K.lacquer(c)).at(0, h + 1.05, z, () => m.cut([[0, 0], [0.9, 0.18], [0, 0.42]], 0.05), { ry: HALF });
    }
    m.set(K.gold);
    for (const k of [1, -1])
      for (let i = -2; i <= 2; i += 1) m.at(k * 1.32, 0.7, i * 1.1, () => m.box(0.06, 0.36, 0.42));
    m.at(0, 2.9, -4.1, () => m.ball(0.24, 8));
  }, { s });
}

function lighthouse(m, h, c) {
  m.set(K.stripesZ(c, 0xffffff, h * 0.085)).lathe([[h * 0.13, 0], [h * 0.085, h * 0.76]], 22);
  m.set(K.plain(0x3a3440, 0.5)).at(0, h * 0.77, 0, () => m.cyl(h * 0.115, h * 0.03, 20));
  m.set(K.glow(0xffe08a, 4.5)).at(0, h * 0.84, 0, () => m.cyl(h * 0.055, h * 0.11, 14));
  m.set(K.lacquer(c)).at(0, h * 0.9, 0, () => m.lathe(cone(h * 0.09, h * 0.1), 18));
}

function barrel(m, q, h) {
  const hoop = K.metal(0x8a8070, 0.4);
  m.set(K.varnish(0x9a6234, 0x6a3e1e)).lathe(
    [
      [q * 0.82, -h], [q * 0.96, -h * 0.72], [q * 0.99, -h * 0.72], [q * 1.01, -h * 0.6], [q, -h * 0.6], [q, -h * 0.4],
      [q * 1.01, -h * 0.4], [q * 0.99, -h * 0.28], [q * 0.96, -h * 0.28], [q * 0.82, 0], [0, 0],
    ],
    15, { paints: [null, null, hoop, null, null, null, hoop] },
  );
}

function anchor(m, s, p) {
  m.at(0, 0, 0, () => {
    m.set(p).at(0, 2.2, 0, () => m.cyl(0.24, 5, 10));
    m.at(0, 5.1, 0, () => m.torus(0.5, 0.16, 18, 7), { rx: HALF });
    m.at(0, 4, 0, () => m.cyl(0.16, 2.8, 8), { rz: HALF });
    const pts = [];
    for (let i = -6; i <= 6; i += 1) {
      const a = (i / 6) * 1.25;
      pts.push([Math.sin(a) * 2.6, 2.4 - Math.cos(a) * 2.6, 0]);
    }
    m.tube(pts, 0.26, 8);
    for (const k of [1, -1])
      m.at(k * 2.55, 1.7, 0, () => m.cut([[-0.6, -0.3], [0.6, -0.3], [0, 0.9]], 0.2), { rz: -k * 0.5 });
  }, { s });
}

// ---- things that go about ----------------------------------------------------------------

// Something on wings: where it is and which way it is heading come from `fly`, and each wing is
// a part of its own, beating.
function winged(world, key, { body, wing, beat, lift = 0.7, rest = 0.2, s = 1 }, fly, b) {
  const pose = (M, t) => {
    const [x, y, z, yaw, roll = 0, pitch = 0] = fly(t);
    M.makeRotationY(yaw).multiply(T.makeRotationX(pitch)).multiply(T.makeRotationZ(roll)).multiply(
      T.makeScale(s, s, s),
    );
    M.setPosition(x, y, z);
  };
  world.works.add(key, body, pose, b);
  for (const k of [1, -1])
    world.works.add(`${key}|${k}`, (m) => wing(m, k), (M, t) => {
      pose(M, t);
      M.multiply(T.makeRotationZ(k * (rest + lift * Math.sin(t * beat))));
    }, b);
}
// Round and round over one spot.
const wheeling = (x, y, z, q, v, i) => (t) => {
  const a = t * v + i * 1.9;
  return [
    x + Math.sin(a) * q, y + Math.sin(t * 0.6 + i) * 1.6, z + Math.cos(a) * q, a + (v > 0 ? HALF : -HALF),
    v > 0 ? -0.3 : 0.3,
  ];
};

// A line laid in a ring round the whole course: where it is at an angle, how high, how steep.
const circuit = (world, out, y, waves) => {
  const [cx, , cz] = world.middle, rx = world.reach + out;
  const high = (a) => waves.reduce((s, [n, h, p]) => s + h * Math.sin(a * n + p), y),
    slope = (a) => waves.reduce((s, [n, h, p]) => s + (h * n * Math.cos(a * n + p)) / rx, 0);
  return {
    rx,
    at: (a) => [cx + Math.sin(a) * rx, high(a), cz + Math.cos(a) * rx],
    pose: (M, a, lift = 0) => {
      const [x, h, z] = [cx + Math.sin(a) * rx, high(a), cz + Math.cos(a) * rx];
      M.makeRotationY(a + HALF).multiply(T.makeRotationX(-Math.atan(slope(a))));
      M.setPosition(x, h + lift, z);
    },
  };
};

// ---- the rooms ---------------------------------------------------------------------------

export const ANNEXE = {
  sweets: {
    sea: "chocolate",
    isle(m, r, deep, R, L) {
      for (let y = 0; y < deep;) {
        const h = R.r(3.6, 4.8);
        m.at(R.r(-0.07, 0.07) * r, -y, R.r(-0.07, 0.07) * r, () => macaroon(m, r * R.r(0.88, 1), h, R.pick(SUGAR)));
        y += h;
      }
      const pick = R.int(0, 5);
      if (pick === 0) {
        for (let i = 0; i < 3; i += 1)
          m.at((i - 1) * r * 0.5, -0.1, (i % 2) * r * 0.4, () => lollipop(m, R.r(1.1, 1.7), R.r(3, 6), R.pick(L.a)), {
            ry: R.r(-0.6, 0.6),
            rz: R.r(-0.12, 0.12),
          });
      } else if (pick === 1) cupcake(m, r * 0.42, R.pick(SUGAR), L);
      else if (pick === 2) {
        for (let i = 0; i < 6; i += 1) {
          const q = R.r(0.7, 1.15);
          m.set(K.frost(R.pick(L.a))).at(
            Math.sin(i * 1.05) * r * 0.5 * (i ? 1 : 0), 0, Math.cos(i * 1.05) * r * 0.5 * (i ? 1 : 0),
            () => m.lathe([[q, 0], [q * 0.96, q * 0.3], [q * 0.72, q * 1.1], [q * 0.36, q * 1.36], [0, q * 1.42]], 16),
          );
        }
      } else if (pick === 3) {
        const c = R.pick(SUGAR);
        m.at(0, r * 0.95, 0, () => {
          m.set(K.checks(0xe8b066, 0xc98a42, 0.4, 0.8)).lathe([[r * 0.4, -r * 0.2], [r * 0.03, r]], 16);
          m.set(K.plain(c, 0.5)).at(0, -r * 0.42, 0, () => m.ball(r * 0.44, 18));
          m.at(
            0, -r * 0.85, 0, () => m.lathe([[r * 0.85, 0], [r * 0.7, r * 0.12], [r * 0.3, r * 0.2], [0, r * 0.26]], 18),
          );
        }, { rz: 0.16 });
      } // dropped
      else if (pick === 4) {
        m.at(0, r * 0.3, 0, () => doughnut(m, r * 0.56, R.pick(SUGAR), L));
        if (R.chance(0.6)) m.at(r * 0.1, r * 0.78, 0, () => doughnut(m, r * 0.44, 0x6a3a24, L), { rx: 0.1 });
      } else for (let i = 0; i < 4; i += 1) {
          const c = R.pick(L.a), q = 0.9;
          m.at(
            Math.sin(i * 1.7) * r * 0.45, q * 0.9 + (i === 3 ? 1.3 : 0),
            Math.cos(i * 1.7) * r * 0.45 * (i === 3 ? 0 : 1), () => {
              m.set(K.stripesZ(c, 0xfffaf0, 0.4)).ball(q, 16);
              for (const k of [1, -1])
                m.set(K.glass(c)).at(0, 0, k * q * 0.9, () => m.lathe([[0.1, 0], [q * 0.8, q * 0.8]], 9), {
                  rx: k * HALF,
                });
            },
            { ry: i * 1.3 },
          );
        }
    },
    giants: [
      (m, R, L) => m.at(0, 0, 0, () => lollipop(m, 17, 50, R.pick(L.a)), { rz: R.r(-0.1, 0.1) }),
      (m, R, L) => { // a cake, with candles
        [[27, 0, 16], [20, 16, 14], [13, 30, 13]].forEach(([q, y, h], i) => {
          m.set(K.plain([0xffd9e4, 0xfff4d8, 0xd6f2ea][i], 0.6)).at(0, y + h / 2, 0, () => m.cyl(q, h, 40));
          m.set(K.plain([0xff5c8a, 0x7a4028, 0xffb6cc][i], 0.2)).at(
            0, y + h, 0, () => m.lathe([[q * 1.02, -2.6], [q * 1.04, -0.4], [q * 0.98, 0.5], [0, 0.6]], 40),
          );
          around(m, 14 - i * 3, q * 1.005, (k) => m.cyl(1.3, 4 + (k * 5) % 6, 8), { y: y + h - 3.4 });
          m.set(K.frost(0xffffff));
          around(m, 18 - i * 4, q * 1.03, () => m.ball(1.5, 8), { y: y + 1 });
        });
        around(m, 6, 8, (k) => {
          m.set(K.stripesZ(L.a[k], 0xffffff, 1)).at(0, 4.5, 0, () => m.cyl(0.8, 9, 10));
          m.set(K.glow(0xffc04a, 5)).at(0, 9.6, 0, () => m.lathe([[0, 0], [0.7, 0.8], [0.3, 2], [0, 3]], 8));
        }, { y: 43.4 });
      },
      (m, R, L) => {
        for (const k of [1, -1])
          m.set(K.stripesZ(k > 0 ? 0xf03a5a : 0x3fc9b0, 0xffffff, 3)).at(
            k * 13, 0, k * 3, () => m.tube(caneOf(48, 8), 3, 14), { ry: k > 0 ? 0.3 : Math.PI + 0.2, rz: -k * 0.08 },
          );
      },
      (m, R, L) => { // a knickerbocker glory
        m.set(K.glass(0xffd0e0)).lathe([[13, 0], [13, 1.4], [3, 4], [2.6, 12], [9, 18], [17, 46], [18, 46]], 32);
        [[-7, 48, 4, 0xffb3c8], [7, 48, 4, 0xfff0c0], [0, 49, -7, 0x8a5238], [0, 58, 0, 0xb8ead8]].forEach((
          [x, y, z, c],
        ) => m.set(K.plain(c, 0.5)).at(x, y, z, () => m.ball(9, 20)));
        m.set(K.plain(0x5a2c18, 0.12)).at(0, 62, 0, () => m.ball(8, 18, { sy: 0.6 }));
        m.set(K.lacquer(0xd8203a)).at(0, 70, 0, () => m.ball(4, 18));
        m.set(K.checks(0xe8b066, 0xc98a42, 2, 0.8)).at(9, 62, -3, () => m.cyl(2, 26, 12), { rz: -0.35 });
      },
    ],
    more(world, R, L, put) {
      const { beat } = world.course;
      // Peppermints, rolling to and fro in the chocolate, and marshmallows bobbing about on it.
      put({ count: 4, r: 15, near: 12, far: 46, giant: true }, (x, y, z, i) => {
        const ry = R.r(0, 6), q = 13;
        world.works.add(`mint${i % 2}`, (m) =>
          m.at(0, 0, 0, () => {
            const c = [0xf03a5a, 0x2fb89a][i % 2];
            m.set(K.plain(0xfffaf6, 0.2)).cyl(q, 5, 40, { b: 1.6 });
            for (const rx of [0, Math.PI])
              m.at(
                0, 0, 0, () => swirl(m, q * 0.86, 12, [K.lacquer(0xfffaf6), K.lacquer(c)], { lift: 2.52, twist: 1.8 }),
                { rx },
              );
          }, { rx: HALF }), (M, t) => {
          const u = Math.sin((t / beat / 8 + i * 0.3) * TAU) * 1.1;
          M.makeRotationY(ry).multiply(T.makeRotationZ(-u));
          M.setPosition(x + Math.cos(ry) * u * q, world.base + q - 2, z - Math.sin(ry) * u * q);
        }, { always: true });
      });
      put(
        { count: 18, r: 3, near: 3, far: 50 },
        (x, y, z, i) =>
          world.works.add(
            `mallow${i % 3}`,
            (m) => m.set(K.plain([0xffffff, 0xffc4d6, 0xfff0b8][i % 3], 0.9)).cyl(1.7, 2.4, 14, { b: 0.6 }), (M, t) => {
              M.makeRotationY(i).multiply(T.makeRotationX(0.5 * Math.sin(t * 0.7 + i) + i));
              M.setPosition(x, world.base + 0.4 + Math.sin(t * 0.9 + i) * 0.4, z);
            },
            { b: [x, world.base, z, 6] },
          ),
      );
      put({ count: 5, r: 6, near: 6, far: 40, over: 14 }, (x, y, z, i) =>
        world.works.add(`floss${i % 2}`, (m) => {
          m.set(K.felt([0xffc0d8, 0xd8c8ff][i % 2]));
          for (const [a, b, c, q] of [
            [0, 0, 0, 3.4], [3, -0.4, 0.5, 2.5], [-3.1, -0.3, -0.4, 2.7], [1.2, 1.6, -0.6, 2.4], [-1.4, 1.2, 0.8, 2.3],
          ]) m.at(a, b, c, () => m.ball(q, 14));
        }, (M, t) => {
          M.makeRotationY(t * 0.05 + i);
          M.setPosition(x + Math.sin(t * 0.15 + i) * 5, y + 13 + Math.sin(t * 0.4 + i), z);
        }, { b: [x, y, z, 24] }));
    },
  },

  arcade: {
    sea: "grid",
    isle(m, r, deep, R, L) {
      // Pennies, in a pile.
      const coin = K.paintOf(0xffd24a, { c2: 0xa8741c, metal: 1, rough: 0.24, pat: K.BANDS, scale: 1.1 });
      for (let y = 0; y < deep;) {
        const h = R.r(3, 6), q = r * R.r(0.84, 0.94);
        m.set(coin).at(R.r(-0.06, 0.06) * r, -y - h / 2, R.r(-0.06, 0.06) * r, () => m.cyl(q, h, 24));
        y += h;
      }
      m.set(K.inked(0xffd24a, 0xb07a1c, 0.3, 0.9)).at(0, 0.01, 0, () => m.stamp(r * 0.62, PIC.star));
      const pick = R.int(0, 4),
        ink = {
          "#": K.glow(R.pick(L.a), 1.5),
          o: K.glow(0xffffff, 1.6),
          g: K.glow(0x3dff7a, 1.3),
          y: K.glow(0xffc83a, 2.4),
        };
      if (pick === 0)
        m.at(0, 0, 0, () => cabinet(m, r * 0.18, R.pick(L.a), SPRITES[R.pick(["crab", "heart", "rocket"])], ink), {
          ry: R.r(0, 6),
        });
      else if (pick === 1) {
        const c = R.pick(L.a);
        m.set(K.lacquer(0x241848)).at(0, 0.6, 0, () => m.box(r * 1.3, 1.2, r));
        m.set(L.trim).at(0, 0.1, 0, () => m.box(r * 1.34, 0.2, r * 1.04));
        m.set(L.metal2).at(-r * 0.25, 2.2, 0, () => m.cyl(0.24, 2.6, 12), { rz: 0.14 });
        m.set(K.lacquer(c)).at(-r * 0.29, 3.8, 0, () => m.ball(0.85, 20));
        for (const k of [0, 1])
          m.set(K.glow(L.a[k + 2], 1.6)).at(
            r * (0.18 + k * 0.26), 1.3, r * (0.1 - k * 0.2), () => m.cyl(0.42, 0.36, 16),
          );
      } else if (pick === 2)
        m.at(0, 0.9, 0, () => sprite(m, SPRITES[R.pick(["heart", "gem", "cherry", "rocket"])], ink, r * 0.14), {
          ry: R.r(-0.5, 0.5),
        });
      else if (pick === 3) {
        for (let i = 0; i < 3; i += 1)
          m.at(Math.sin(i * 2.1) * r * 0.48, 0, Math.cos(i * 2.1) * r * 0.48, () => {
            const c = L.a[(i * 2 + 1) % 6];
            m.set(L.metal2).lathe([[0.75, 0], [0.55, 0.3], [0.55, 1.1]], 16);
            m.set(K.glow(c, 2.4)).at(0, 1.2, 0, () => m.torus(0.95, 0.2, 24, 8));
            m.set(K.lacquer(0xfffaf4)).at(0, 1.3, 0, () => m.lathe([[1.15, 0], [1.1, 0.35], [0, 0.6]], 22));
            m.set(K.inked(0xfffaf4, c)).at(0, 1.86, 0, () => m.stamp(0.5, PIC.star, { lift: 0.03 }));
          });
      } else {
        m.set(K.lacquer(R.pick(L.a))).at(0, 1.1, 0, () => m.cyl(r * 0.36, 2.2, 20, { r2: r * 0.3 }));
        m.set(K.glass(0xd8f4ff)).at(0, 3.6, 0, () => m.ball(r * 0.4, 20));
        for (let i = 0; i < 26; i += 1) {
          const u = 1 - (i / 26) * 1.3, a = i * 2.4, s = Math.sqrt(Math.max(0, 1 - u * u));
          if (u > 0.1) continue;
          m.set(K.lacquer(L.a[i % 6])).at(
            Math.sin(a) * s * r * 0.35, 3.6 + u * r * 0.35, Math.cos(a) * s * r * 0.35, () => m.ball(r * 0.09, 8),
          );
        }
        m.set(L.metal).at(0, 1.2, r * 0.32, () => m.cyl(0.3, 0.3, 12), { rx: HALF });
        m.set(K.lacquer(0xff3a5a)).at(0, 3.6 + r * 0.42, 0, () => m.lathe(cone(r * 0.2, r * 0.16), 16));
      }
    },
    giants: [
      (m, R, L) =>
        cabinet(m, 8.6, R.pick(L.a), SPRITES[R.pick(["crab", "crab2", "rocket", "gem"])], {
          "#": K.glow(R.pick(L.a), 2),
          o: K.glow(0xffffff, 2),
          y: K.glow(0xffc83a, 2.4),
        }),
      (m, R, L) => {
        m.set(K.lacquer(0x241848)).at(0, 6, 0, () => m.box(48, 12, 36, { b: 1.4 }));
        m.set(L.trim).at(0, 0.8, 0, () => m.box(49, 1.6, 37));
        m.set(L.metal2).at(-9, 28, 0, () => m.cyl(2.2, 32, 18), { rz: 0.12 });
        m.set(K.lacquer(R.pick(L.a))).at(-11, 48, 0, () => m.ball(9, 28));
        for (const [x, z, k] of [[9, 6, 0], [16, -4, 2]])
          m.set(K.glow(L.a[k], 1.8)).at(x, 13, z, () => m.cyl(4.6, 3.4, 24));
      },
      (m, R, L) => { // a sign
        const c = R.pick(L.a);
        for (const k of [1, -1]) m.set(L.metal2).at(k * 12, 26, -1.4, () => m.cyl(0.9, 52, 10));
        m.at(0, 42, 0, () => {
          m.set(K.lacquer(0x1c1038)).box(46, 25, 1.6, { b: 0.5 });
          m.at(0, 0, 0.8, () => {
            m.set(K.glow(c, 2.6));
            const pts = [[-21, -10.4], [21, -10.4], [21, 10.4], [-21, 10.4], [-21, -10.4]];
            m.tube(pts.map(([x, y]) => [x, y, 0.4]), 0.5, 7);
            m.at(0, -7.6, 0.2, () =>
              sprite(
                m, SPRITES[R.pick(["heart", "rocket", "gem", "cherry"])],
                {
                  "#": K.glow(L.a[1], 2.2),
                  o: K.glow(0xffffff, 2.2),
                  g: K.glow(0x3dff7a, 1.6),
                  y: K.glow(0xffc83a, 2.6),
                },
                1.8, 0.8,
              ));
          });
          for (let i = 0; i < 16; i += 1) {
            m.off = (i % 8) * 10;
            m.set(K.bulb(0xffe08a, 3.4)).at(-22.5 + i * 3, 13.6, 0, () => m.ball(0.7, 8));
          }
          m.off = 0;
        });
      },
    ],
    more(world, R, L, put) {
      const { beat } = world.course;
      // A formation of them, coming down a step at a time. The beat they step to is the music's.
      put({ count: 2, r: 30, near: 18, far: 60, giant: true }, (x, y, z, q) => {
        const mid = world.middle,
          ry = Math.atan2(mid[0] - x, mid[2] - z),
          h = world.base + 34 + world.tall * 0.5,
          right = [Math.cos(ry), -Math.sin(ry)];
        for (let i = 0; i < 12; i += 1)
          for (const step of [0, 1])
            world.works.add(`crab${step}${q}${Math.floor(i / 4)}`, (m) =>
              sprite(m, SPRITES[step ? "crab2" : "crab"], {
                "#": K.glow(
                  [[0x3dff9a, 0x2fd8ff, 0xff5ab8], [0xffe04a, 0xff7a3a, 0xb08aff]][q][Math.floor(i / 4)], 1.6,
                ),
              }, 0.95), (M, t) => {
              const n = Math.floor(t / beat),
                u = ((n % 32) + 32) % 32,
                way = u < 16 ? u : 32 - u,
                on = (((n % 2) + 2) % 2) === step,
                k = on ? 1 : 0.0001,
                a = ((i % 4) - 1.5) * 14 + (way - 8) * 1.5;
              M.makeRotationY(ry).multiply(T.makeScale(k, k, k));
              M.setPosition(x + right[0] * a, h - Math.floor(i / 4) * 11 - Math.floor(way / 4) * 2, z + right[1] * a);
            }, { always: true });
      });
      put(
        { count: 14, r: 2, near: 2, far: 34, over: 12 },
        (x, y, z, i) =>
          world.works.add("penny", (m) =>
            m.at(0, 0, 0, () => {
              m.set(K.metal(0xffd24a, 0.18)).cyl(1.5, 0.34, 20);
              for (const rx of [0, Math.PI])
                m.set(K.inked(0xffd24a, 0xa8741c, 0.2, 0.9)).at(0, 0, 0, () => m.stamp(1.1, PIC.star, { lift: 0.19 }), {
                  rx,
                });
            }, { rx: HALF }), (M, t) => {
            M.makeRotationY(t * 2.6 + i);
            M.setPosition(x, y + 11 + (i % 4) * 2 + Math.abs(Math.sin((t / beat / 2 + i * 0.25) * Math.PI)) * 1.6, z);
          }, { b: [x, y, z, 20] }),
      );
    },
  },

  breakfast: {
    sea: "gingham",
    isle(m, r, deep, R, L) {
      pancakes(m, r * 0.94, deep, R);
      const pick = R.int(0, 5), china = K.porcelain(0xfafaf6), blue = K.paintOf(0x3f74c0, { rough: 0.14 });
      if (pick === 0)
        m.at(
          0, 0, 0, () => teapot(m, r * 0.19, R.chance(0.5) ? china : K.paintOf(R.pick(L.a), { rough: 0.14 }), blue),
          { ry: R.r(0, 6) },
        );
      else if (pick === 1) {
        m.set(K.stripesZ(0x3f74c0, 0xffffff, 0.32)).lathe(
          [[0.8, 0], [0.4, 0.4], [0.4, 0.9], [1.2, 1.6], [1.3, 2.3]], 22,
        );
        m.set(K.plain(0xf0d0a8, 0.5)).at(0, 2.5, 0, () => m.ball(1.16, 20, { sy: 1.3, to: 0.3 }));
        m.set(K.plain(0xffffff, 0.4)).at(0, 3.02, 0, () => m.cyl(1.0, 0.14, 20));
        m.set(K.plain(0xffb01a, 0.2)).at(0, 3.12, 0, () => m.ball(0.6, 14, { sy: 0.4 }));
        for (const k of [1, 2])
          m.set(K.stone(0xf0c98a, 0xc98a42)).at(k * 1.7, 0.4, 0.6 * k, () => m.box(0.7, 0.7, 2.6), { ry: k });
      } else if (pick === 2) {
        m.set(K.stripesZ(R.pick([0x3f74c0, 0xd8362e, 0x6fa544]), 0xffffff, 0.5)).at(
          0, 1.5, 0, () => m.cyl(1.5, 3, 26, { cap: false }),
        );
        m.set(china).at(0, 2.98, 0, () => m.torus(1.46, 0.12, 26, 6));
        m.set(K.plain(0x7a4a24, 0.08)).at(0, 2.7, 0, () => m.cyl(1.4, 0.1, 24));
        m.set(china).at(1.5, 1.6, 0, () => m.torus(0.9, 0.22, 20, 8), { rx: HALF });
      } else if (pick === 3) {
        const c = R.pick([0xb01a30, 0xf0902a, 0x5a2a6a]);
        m.set(K.paintOf(c, { rough: 0.06 })).lathe([[1.6, 0], [1.8, 0.3], [1.8, 2.8], [1.5, 3.2]], 24);
        m.set(K.checks(0xffffff, 0xd8362e, 0.3, 0.9)).at(
          0, 3.5, 0, () => m.lathe([[2, -0.7], [1.6, 0], [1.5, 0.2], [0, 0.4]], 18),
        );
        m.set(K.inked(0xfff6e4, c)).at(0, 1.6, 1.78, () => m.stamp(0.95, PIC.heart, { lift: 0.05 }), { rx: HALF });
      } else if (pick === 4) {
        for (let i = 0; i < 5; i += 1) {
          const orange = i % 2;
          m.set(orange ? K.plain(0xf58a1c, 0.4) : K.lacquer(0xc8281e)).at(
            Math.sin(i * 1.26) * r * 0.42 * (i < 4 ? 1 : 0), i < 4 ? 1 : 2.4,
            Math.cos(i * 1.26) * r * 0.42 * (i < 4 ? 1 : 0), () => {
              m.ball(1.05, 18, { sy: orange ? 1 : 0.92 });
              m.set(K.felt(0x4f7f3a)).at(0.2, 1.05, 0, () => leaf(m, 0.8, 0.4));
              m.set(K.varnish(0x5a3a1e)).at(0, 1.05, 0, () => m.cyl(0.06, 0.4, 6));
            },
          );
        }
      } else {
        m.set(K.paintOf(0xfffdf6, { rough: 0.1 })).lathe([
          [1.3, 0], [1.4, 0.3], [1.4, 3], [0.7, 4.4], [0.75, 5.2], [0.8, 5.2],
        ], 24);
        m.set(K.metal(0xd8362e, 0.2)).at(0, 5.3, 0, () => m.cyl(0.84, 0.3, 18));
      }
    },
    giants: [
      (m, R, L) =>
        teapot(
          m, 9.4, R.chance(0.5) ? K.porcelain(0xfafaf6) : K.paintOf(R.pick(L.a), { rough: 0.14 }),
          K.paintOf(0x3f74c0, { rough: 0.14 }),
        ),
      (m, R, L) => {
        const c = R.pick(L.a);
        m.at(0, 36, 0, () => {
          m.set(K.plain(c, 0.45)).box(36, 72, 13, { b: 0.5 });
          m.set(K.inked(0xfff6e4, c, 0.4));
          m.at(0, 12, 6.52, () => m.stamp(15, PIC.sun), { rx: HALF });
          m.set(K.plain(0xfff6e4, 0.4)).at(0, -20, 6.5, () => m.box(30, 18, 0.3));
          m.set(K.stone(0xe8a850, 0xc88436));
          for (let i = 0; i < 9; i += 1)
            m.at(-12 + (i % 5) * 6, -24 + Math.floor(i / 5) * 6, 7, () => m.torus(2, 0.9, 12, 6), { rx: HALF });
        });
      },
      (m, R) => {
        m.set(K.paintOf(0xfffdf6, { rough: 0.1 })).lathe(
          [[13, 0], [14, 3], [14, 36], [7, 52], [7.5, 62], [8.4, 62]], 32,
        );
        m.set(K.metal(0xd8362e, 0.2)).at(0, 63, 0, () => m.cyl(8.8, 3, 28));
      },
      (m, R) => {
        const steel = K.metal(0xe6e9ee, 0.14);
        m.at(-13, 0, 0, () => {
          m.set(steel).at(
            0, 26, 0, () => m.cut([[-1.6, -26], [1.6, -26], [2.4, 0], [1.4, 16], [-1.4, 16], [-2.4, 0]], 1.6),
          );
          m.at(
            0, 48, 0,
            () =>
              m.cut([
                [-5, -4], [0, -8], [5, -4], [5.4, 16], [4, 16], [3.4, 3], [2.4, 3], [2, 16], [0.7, 16], [0.4, 3],
                [-0.4, 3], [-0.7, 16], [-2, 16], [-2.4, 3], [-3.4, 3], [-4, 16], [-5.4, 16],
              ], 1.4),
          );
        }, { rz: 0.1 });
        m.at(12, 0, 4, () => {
          m.set(steel).at(
            0, 24, 0, () => m.cut([[-1.6, -24], [1.6, -24], [2.4, 0], [1.4, 18], [-1.4, 18], [-2.4, 0]], 1.6),
          );
          m.at(0, 52, 0, () => m.ball(7.4, 24, { sy: 1.4 }), { sz: 0.26 });
        }, { rz: -0.12 });
      },
    ],
    more(world, R, L, put) {
      const { beat } = world.course;
      // Toasters, and toast on its way up out of them every other bar.
      put({ count: 3, r: 22, near: 16, far: 56, giant: true }, (x, y, z, i) => {
        const mid = world.middle, ry = Math.atan2(mid[0] - x, mid[2] - z) + R.r(-0.4, 0.4), s = R.r(0.9, 1.2);
        const at = (M, a, b, c, turn = 0) => {
          M.makeRotationY(ry).multiply(T.makeTranslation(a, b, c)).multiply(T.makeRotationX(turn)).multiply(
            T.makeScale(s, s, s),
          );
          M.elements[12] += x;
          M.elements[13] += world.base;
          M.elements[14] += z;
        };
        world.works.add(
          `toaster${i}`, (m) => {
            m.set(i % 2 ? K.lacquer(L.a[(i * 2) % 6]) : K.metal(0xe4e8ee, 0.1)).at(
              0, 14, 0, () => m.box(36, 25, 20, { b: 5 }),
            );
            m.set(K.plain(0x1c181c, 0.3)).at(0, 1.4, 0, () => m.box(34, 3, 18, { b: 1 }));
            for (const k of [1, -1]) m.at(0, 26.4, k * 4.4, () => m.box(25, 0.5, 4));
            m.set(K.gold).at(0, 13, 10.2, () => m.torus(5, 0.6, 28, 6), { rx: HALF });
            m.set(K.plain(0x1c181c, 0.3)).at(18.6, 17, 0, () => m.box(3.4, 2.6, 5));
            m.set(K.glow(0xff6a2a, 2.4));
            for (const k of [1, -1]) m.at(0, 26.7, k * 4.4, () => m.box(23, 0.1, 1.4));
          },
          (M) => at(M, 0, 0, 0), { always: true },
        );
        for (const k of [1, -1])
          world.works.add("toast", (m) => toast(m, 5.4), (M, t) => {
            const u = ((((t / beat / 8 + i * 0.31 + (k > 0 ? 0 : 0.08)) % 1) + 1) % 1) / 0.34,
              up = u < 1 ? 4 * u * (1 - u) : 0;
            at(M, 0, 17 * s + up * 34, k * 4.4 * s, u < 1 ? u * TAU * k : 0);
          }, { always: true });
      });
    },
  },

  goldfish: {
    sea: "sand",
    isle(m, r, deep, R, L) {
      hill(m, r, deep, R, L.rock, L.cover);
      const pick = R.int(0, 5), bright = [0xff6a5a, 0xff9a3a, 0xf06ab0, 0xb07af0, 0xffd048];
      if (pick === 0) {
        for (const k of [1, -1]) m.at(k * r * 0.34, 0.2, 0, () => coral(m, R.r(4, 6.4), R.pick(bright), R));
      } else if (pick === 1) {
        const c = R.pick(bright);
        for (const [k, rx] of [[0, 0], [1, -0.95]])
          m.at(
            0, 0.7 + k * 0.5, -k * 0.9, () => m.set(K.stripesOf(c, K.lighter(c, 0.5), 0.3)).ball(2.4, 22, { sy: 0.34 }),
            { rx },
          );
        m.set(K.porcelain(0xffffff)).at(0, 1.7, 0.7, () => m.ball(0.75, 18));
      } else if (pick === 2)
        m.at(
          0, 0.2, 0, () => castle(m, r * 0.14, K.stone(0xe8c9a0, 0xc49a70), K.lacquer(R.pick(L.a)), K.plain(0xffffff)),
          { ry: R.r(0, 6) },
        );
      else if (pick === 3) m.at(0, 0.3, 0, () => chest(m, r * 0.26, L), { ry: R.r(0, 6) });
      else if (pick === 4) {
        for (let i = 0; i < 7; i += 1) {
          const h = R.r(4, 10), a = R.r(0, 6), x = Math.sin(i * 0.9) * r * 0.5, z = Math.cos(i * 0.9) * r * 0.5;
          m.set(K.plain(i % 2 ? 0x3f9a5a : 0x7ab04a, 0.6));
          const rows = [];
          for (let k = 0; k <= 7; k += 1) {
            const u = k / 7, w = 0.5 * (1 - u * 0.8), s = Math.sin(u * 6 + a) * 0.6 * u;
            rows.push([
              [x - Math.cos(a) * w + s, u * h, z + Math.sin(a) * w],
              [x + Math.cos(a) * w + s, u * h, z - Math.sin(a) * w],
            ]);
          }
          sheet(m, rows);
        }
      } else {
        const c = R.pick(bright);
        m.set(K.plain(K.darker(c, 0.3), 0.7)).at(0, 0.9, 0, () => m.cyl(r * 0.34, 1.8, 18, { r2: r * 0.42 }));
        around(m, 16, r * 0.3, (i) => {
          m.set(K.plain(c, 0.5)).tube(
            [[0, 1.7, 0], [0, 2.8, 0.3], [Math.sin(i) * 0.3, 3.7 + (i % 3) * 0.3, 0.9]], 0.2, 6,
          );
          m.set(K.glow(K.lighter(c, 0.5), 0.9)).at(Math.sin(i) * 0.3, 3.75 + (i % 3) * 0.3, 0.9, () => m.ball(0.26, 7));
        });
      }
    },
    giants: [
      (m, R, L) => castle(m, 7.6, K.stone(0xd9c0b0, 0xa98a90), K.lacquer(R.pick(L.a)), K.plain(0xffffff)),
      (m, R, L) => {
        m.set(L.rock).lathe([[24, 0], [19, 8], [8, 16], [0, 18]], 11);
        m.at(0, 14, 0, () => coral(m, R.r(44, 60), R.pick([0xff6a5a, 0xf06ab0, 0xb07af0, 0xff9a3a]), R));
      },
      (m, R) => {
        for (let i = 0; i < 7; i += 1) {
          const h = R.r(50, 88),
            a = i * 0.9,
            x = Math.sin(a) * 11,
            z = Math.cos(a) * 11,
            at = (u) => [x + Math.sin(u * 5 + i) * 5 * u, u * h, z + Math.cos(u * 4 + i) * 4 * u];
          m.set(K.plain(0x2f8f5a, 0.6)).tube([0, 0.2, 0.4, 0.6, 0.8, 1].map(at), 0.7, 6);
          m.set(K.plain(i % 2 ? 0x4fa85a : 0x8ab84a, 0.6));
          for (let k = 1; k < 10; k += 1) m.at(...at(k / 10), () => leaf(m, 11, 4.4, { n: 4 }), { ry: k * 2.4 + i });
        }
      },
      (m) => { // a whelk, on its side
        m.at(0, 15, 0, () => {
          for (let i = 0; i < 26; i += 1) {
            const u = i / 25, q = 17 * (1 - u) ** 1.25 + 0.8, a = u * TAU * 3.2;
            m.set(K.stripesOf(0xffd9b8, 0xe8946a, 2)).at(
              -24 + u * 58, Math.sin(a) * q * 0.45, Math.cos(a) * q * 0.45, () => m.ball(q * 0.78, 14),
            );
          }
        }, { rz: 0.28 });
      },
    ],
    more(world, R, L, put) {
      const mid = world.middle;
      // One very large goldfish, on its way round for the thousandth time.
      const way = circuit(world, 34, mid[1] + 4, [[2, 9, 0.4], [3, 5, 2]]);
      world.works.add("koi", (m) => fish(m, 0xff7a1e, 0xffd9a0, false), (M, t) => {
        way.pose(M, t * 0.09);
        M.multiply(T.makeRotationY(Math.sin(t * 1.9) * 0.08)).multiply(T.makeScale(10, 10, 10));
      }, { always: true });
      world.works.add("koitail", (m) => {
        m.set(K.lacquer(0xff7a1e)).at(
          0, 0, 0,
          () =>
            m.cut(
              [[0, -0.26], [1.2, -0.8], [2.6, -1.5], [2.1, -0.3], [2.1, 0.3], [2.6, 1.5], [1.2, 0.8], [0, 0.26]], 0.08,
            ),
          { ry: HALF },
        );
      }, (M, t) => {
        way.pose(M, t * 0.09);
        M.multiply(T.makeRotationY(Math.sin(t * 1.9) * 0.08)).multiply(T.makeTranslation(0, 0, -13)).multiply(
          T.makeRotationY(Math.sin(t * 1.9 - 0.9) * 0.6),
        ).multiply(T.makeScale(10, 10, 10));
      }, { always: true });
      // Shoals of small ones, all turning together.
      put({ count: 6, r: 8, near: 3, far: 30, over: 10 }, (x, y, z, q) => {
        const [c, c2] =
            [
              [0xffc83a, 0xffffff], [0xff5a4a, 0xffd0b0], [0x4ad0f0, 0xe8fbff], [0xf06ab0, 0xffe0f0],
              [0xff8a2a, 0xfff0d0], [0x7ae0a0, 0xf0fff0],
            ][q],
          v = (q % 2 ? 1 : -1) * R.r(0.3, 0.5),
          big = R.r(6, 10),
          h = y + R.r(2, 12);
        for (let i = 0; i < 9; i += 1) {
          const off = (i % 3) * 0.17 + Math.floor(i / 3) * 0.05, out = big + (Math.floor(i / 3) - 1) * 2.1;
          world.works.add(`minnow${q}`, (m) => fish(m, c, c2), (M, t) => {
            const a = t * v - off * Math.sign(v) * 1.6;
            M.makeRotationY(a + (v > 0 ? HALF : -HALF) + Math.sin(t * 9 + i) * 0.16).multiply(
              T.makeScale(0.8, 0.8, 0.8),
            );
            M.setPosition(x + Math.sin(a) * out, h + Math.sin(a * 2 + q) * 2 + (i % 2) * 1.5, z + Math.cos(a) * out);
          }, { b: [x, y, z, 24] });
        }
      });
      put({ count: 26, r: 1, near: 1, far: 30 }, (x, y, z, i) => {
        const q = 0.25 + (i % 5) * 0.18, v = 2.4 + (i % 4) * 0.7;
        world.works.add(
          "bubble", (m) => m.set(K.paintOf(0xaeeeff, { c2: 0xffffff, rough: 0.02, pat: K.GLASS })).ball(1, 14),
          (M, t) => {
            const u = (t * v + i * 7.7) % 44;
            M.makeScale(q, q, q);
            M.setPosition(x + Math.sin(t * 1.6 + i) * 0.6, y - 18 + u, z + Math.cos(t * 1.3 + i * 2) * 0.6);
          },
          { b: [x, y, z, 40] },
        );
      });
    },
  },

  sewing: {
    sea: "quilt",
    isle(m, r, deep, R, L) {
      // Cloth, folded and piled.
      let y = 0, turn = R.r(0, 1);
      while (y < deep) {
        const h = R.r(1.7, 2.9),
          c = R.pick(L.a),
          k = K.lighter(c, 0.62),
          p = [K.felt(c), K.checks(k, c, 0.5, 0.95), K.dots(c, k, 0.8, 0.95), K.felt(k)][R.int(0, 3)];
        turn += R.r(-0.3, 0.3);
        m.set(p).at(
          R.r(-0.08, 0.08) * r, -y - h / 2, R.r(-0.08, 0.08) * r,
          () => m.box(r * R.r(1.6, 1.9), h, r * R.r(1.3, 1.6), { b: h * 0.42 }), { ry: turn },
        );
        y += h * 0.96;
      }
      const pick = R.int(0, 5);
      if (pick === 0) {
        m.set(K.stripesOf(0xe03a3a, 0xb82430, r * 0.2, 0.95)).at(
          0, r * 0.32, 0, () => m.ball(r * 0.52, 22, { sy: 0.7 }),
        );
        m.set(K.felt(0x4f9a4a)).at(0, r * 0.68, 0, () => m.cut(K.star(5, r * 0.36, r * 0.12), 0.12), { rx: HALF });
        for (let i = 0; i < 9; i += 1) {
          const a = i * 0.72, u = 0.3 + (i % 3) * 0.24;
          m.at(Math.sin(a) * r * 0.5 * u, r * 0.6, Math.cos(a) * r * 0.5 * u, () => {
            m.set(K.steel).at(0, r * 0.22, 0, () => m.cyl(0.04, r * 0.5, 5));
            m.set(K.lacquer(L.a[i % 6])).at(0, r * 0.48, 0, () => m.ball(0.22, 10));
          }, { rx: Math.cos(a) * u, rz: -Math.sin(a) * u });
        }
      } else if (pick === 1) {
        let h = 0;
        for (let i = 0; i < 6; i += 1) {
          const q = r * R.r(0.4, 0.62), k = R.r(0.45, 0.75);
          m.at(R.r(-0.1, 0.1) * r, h, R.r(-0.1, 0.1) * r, () => button(m, q, k, R.pick(L.a)), { ry: i });
          h += k;
        }
      } else if (pick === 2) {
        m.set(K.dots(0xe0e4ea, 0x8a909c, 0.36, 0.2)).lathe([
          [r * 0.44, 0], [r * 0.44, 0.2], [r * 0.4, 0.4], [r * 0.3, r * 0.85], [r * 0.16, r * 1.02], [0, r * 1.06],
        ], 26);
        m.set(L.metal2).at(0, 0.24, 0, () => m.torus(r * 0.43, 0.13, 28, 6));
      } else if (pick === 3) {
        for (let i = 0; i < 4; i += 1)
          m.at(
            i < 3 ? Math.sin(i * 2.1) * r * 0.42 : 0, i < 3 ? 0 : 3, i < 3 ? Math.cos(i * 2.1) * r * 0.42 : 0,
            () => spool(m, r * 0.26, 3, L.a[(i * 2 + R.int(0, 5)) % 6], L),
          );
      } else if (pick === 4) m.at(0, 3.6, 0, () => shears(m, 0.95, R.pick(L.a)), { ry: R.r(0, 6), rx: 0.12 });
      else {
        const c = R.pick(L.a);
        m.set(K.paintOf(c, { c2: K.darker(c, 0.35), rough: 0.95, pat: K.ROPE })).at(
          0, r * 0.42, 0, () => m.ball(r * 0.46, 22),
        );
        for (const k of [1, -1])
          m.at(0, r * 0.5, 0, () => {
            m.set(K.wood(0xf0cf9c)).cyl(0.13, r * 2, 8);
            m.set(K.lacquer(L.a[1])).at(0, r, 0, () => m.ball(0.3, 10));
          }, { rz: k * 0.55, rx: 0.3 });
      }
    },
    giants: [
      (m, R, L) => {
        for (let i = 0; i < 3; i += 1) m.at(R.r(-2, 2), i * 24, R.r(-2, 2), () => spool(m, 12, 24, R.pick(L.a), L));
      },
      (m, R, L) => {
        const c = R.pick(L.a);
        m.set(L.wood).lathe([[13, 0], [12, 2], [2, 4], [1.6, 26]], 24);
        m.set(K.checks(K.lighter(c, 0.5), c, 1.6, 0.95)).at(
          0, 26, 0, () => m.lathe([[11, 0], [13, 5], [9, 16], [12.5, 29], [12, 36], [5, 42], [4, 47]], 30),
          { sz: 0.78 },
        );
        m.set(L.metal2).at(0, 74, 0, () => m.lathe([[4, 0], [3, 2], [0, 4]], 20));
        m.set(K.paintOf(0xf4bc4a, { c2: 0x3a2a2a, rough: 0.6, pat: K.BANDS, scale: 1.6 })).at(
          0, 42, 0, () => m.torus(10.4, 0.7, 40, 6), { rx: 0.14, sz: 0.8 },
        );
      },
      (m, R, L) => m.at(0, 46, 0, () => shears(m, 10, R.pick(L.a)), { rx: 0.1, rz: R.r(-0.12, 0.12) }),
      (m, R, L) => {
        for (
          const [x, y, z, q, k] of [[-13, 12, 0, 13, 0], [14, 11, 4, 12, 1], [0, 10, 16, 11, 2], [1, 31, 3, 12, 3]]
        ) {
          const c = L.a[(k + R.int(0, 2)) % 6];
          m.set(K.paintOf(c, { c2: K.darker(c, 0.35), rough: 0.95, pat: K.ROPE })).at(x, y, z, () => m.ball(q, 26));
        }
        for (const k of [1, -1])
          m.at(1, 36, 3, () => {
            m.set(K.wood(0xf0cf9c)).cyl(1.1, 62, 12);
            m.set(K.lacquer(L.a[1])).at(0, 31, 0, () => m.ball(2.4, 14));
          }, { rz: k * 0.5 });
      },
    ],
    more(world, R, L, put) {
      const { beat } = world.course, mid = world.middle;
      // A running stitch, right round the room, and the needle that is making it.
      const way = circuit(world, 24, mid[1] + 8, [[14, 5, 0], [2, 7, 1]]), v = 0.085, n = 560;
      world.works.add(
        "thread", (m) => {
          m.set(K.rope(0xe0567a));
          const pts = [];
          for (let i = 0; i <= n; i += 1) pts.push(way.at((i / n) * TAU));
          m.tube(pts, 0.34, 6, { caps: false });
        },
        (M) => M.identity(), { always: true },
      );
      world.works.add(
        "needle", (m) => {
          m.set(K.metal(0xeef1f6, 0.1));
          m.at(0, 0, 4, () => m.lathe([[0.5, -9], [0.62, 3], [0.02, 13]], 14), { rx: HALF });
          for (const k of [1, -1]) m.at(k * 0.52, 0, -7, () => m.box(0.3, 0.7, 4.4));
          m.at(0, 0, -9.4, () => m.ball(0.75, 12));
          m.at(0, 0, -4.8, () => m.ball(0.75, 12));
        },
        (M, t) => way.pose(M, t * v), { always: true },
      );
      // The machine, running.
      put({ count: 2, r: 30, near: 14, far: 60, giant: true }, (x, y, z, i) => {
        const ry = Math.atan2(mid[0] - x, mid[2] - z) + R.r(-0.4, 0.4),
          black = K.paintOf(i ? 0x2a4a5a : 0x1c1a22, { rough: 0.14 });
        const at = (M, a, b, c) => {
          M.makeRotationY(ry).multiply(T.makeTranslation(a, b, c));
          M.elements[12] += x;
          M.elements[13] += world.base;
          M.elements[14] += z;
        };
        world.works.add(
          `machine${i}`, (m) => {
            m.set(L.wood).at(0, 4, 0, () => m.box(58, 8, 24, { b: 0.8 }));
            m.set(black).at(0, 9.6, 0, () => m.box(54, 3.4, 20, { b: 1 }));
            m.at(18, 25, 0, () => m.box(12, 30, 11, { b: 3.4 }));
            m.at(-2, 41, 0, () => m.box(46, 11, 10, { b: 3.6 }));
            m.at(-20, 32, 0, () => m.box(8, 15, 8, { b: 2.4 }));
            m.set(K.gold).at(0, 41, 5.06, () => m.box(26, 0.5, 0.2));
            m.at(0, 38, 5.06, () => m.box(20, 0.3, 0.2));
            m.set(K.inked(0x1c1a22, 0xffc65c, 0.2)).at(18, 27, 5.6, () => m.stamp(4, PIC.label), { rx: HALF });
            m.set(L.metal).at(-20, 11.6, 0, () => m.box(8, 0.5, 9));
            m.at(4, 47, 0, () => spool(m, 2.6, 8, 0xe0567a, L));
          },
          (M) => at(M, 0, 0, 0), { always: true },
        );
        world.works.add(
          "needlebar", (m) => {
            m.set(L.metal).at(0, 14, 0, () => m.cyl(0.7, 14, 10));
            m.at(0, 5, 0, () => m.lathe([[0.02, -4], [0.35, 0], [0.4, 3]], 8));
          },
          (M, t) => at(M, -20, 10 + Math.abs(Math.sin((t / beat) * Math.PI)) * 7, 0), { always: true },
        );
        world.works.add("handwheel", (m) =>
          m.at(0, 0, 0, () => {
            m.set(L.metal).torus(7, 1, 32, 8);
            m.set(black);
            for (let k = 0; k < 5; k += 1)
              m.at(Math.sin(k * 1.257) * 3.5, 0, Math.cos(k * 1.257) * 3.5, () => m.box(1.2, 1, 7), { ry: k * 1.257 });
            m.set(L.metal).cyl(1.6, 2.4, 16);
          }, { rz: HALF }), (M, t) => {
          at(M, 27, 41, 0);
          M.multiply(T.makeRotationX((t / beat) * Math.PI));
        }, { always: true });
      });
    },
  },

  games: {
    isle(m, r, deep, R, L) {
      // Counters, stacked by somebody who was winning.
      for (let y = 0; y < deep;) {
        const h = R.r(3.4, 6), c = R.pick([0xc8283a, 0x2c4f9a, 0x1f7a58, 0x2a2228, 0xe8b83a]);
        m.set(K.checks(c, K.lighter(c, 0.85), 0.62, 0.3)).at(
          R.r(-0.07, 0.07) * r, -y - h / 2, R.r(-0.07, 0.07) * r, () => m.cyl(r * 0.92, h, 26, { top: K.lacquer(c) }),
        );
        y += h;
      }
      m.set(K.inked(0xc8283a, CREAM, 0.3)).at(0, 0.01, 0, () => m.stamp(r * 0.6, PIC.crown));
      const pick = R.int(0, 4), ivory = K.varnish(0xf4e6c4, 0xd9bd8a, 2), ebony = K.varnish(0x2c2024, 0x141014, 2);
      if (pick === 0) {
        const [a, b, c] = R.shuffle(["king", "queen", "rook", "bishop", "knight", "pawn"]);
        m.at(-r * 0.34, 0, 0, () => chessman(m, a, r * 0.2, ivory), { ry: R.r(0, 6) });
        m.at(r * 0.38, 0, r * 0.2, () => chessman(m, b, r * 0.18, ebony), { ry: R.r(0, 6) });
        m.at(0, 0, -r * 0.5, () => chessman(m, c, r * 0.16, R.chance(0.5) ? ivory : ebony), { ry: R.r(0, 6) });
      } else if (pick === 1) {
        for (const [x, y, z, ry] of [[-r * 0.32, 0.85, 0.2, 0.4], [r * 0.34, 0.85, -0.3, 1.2], [0, 2.55, 0, 0.8]])
          m.at(x, y, z, () => die(m, 1.7, R.pick([0xffffff, 0xc8283a, 0xf4e6c4]), 0x1c1418), { ry });
      } else if (pick === 2) {
        const w = 1.7, h = 2.5;
        for (let row = 0; row < 3; row += 1)
          for (let i = 0; i < 3 - row; i += 1) {
            const x = (i - (2 - row) / 2) * 1.9, y = row * (h * 0.94 + 0.08);
            for (const k of [1, -1])
              m.at(
                x + k * 0.46, y + h * 0.47, 0,
                () =>
                  m.at(
                    0, 0, 0,
                    () => card(m, w, h, k > 0 ? 0xc8283a : 0x1c1418, [PIC.heart, PIC.star, PIC.crown][(i + row) % 3]), {
                      ry: k * HALF,
                    },
                  ),
                { rz: k * 0.36 },
              );
            if (row < 2 && i < 2 - row)
              m.at(x + 0.95, y + h * 0.95, 0, () => card(m, w, h, 0xc8283a, PIC.heart), { rx: HALF, ry: 0 });
          }
      } else if (pick === 3) {
        for (let i = 0; i < 6; i += 1)
          m.at((i - 2.5) * r * 0.26, 1.4, Math.sin(i) * 0.4, () => {
            m.set(K.plain(i % 2 ? 0x1c181c : 0xf4ecd8, 0.16)).box(0.5, 2.8, 1.5, { b: 0.1 });
            m.at(0.26, 0, 0, () => {
              m.set(K.inked(i % 2 ? 0x1c181c : 0xf4ecd8, i % 2 ? 0xffffff : 0x1c181c));
              for (const k of [1, -1])
                m.at(0, 0, k * 0.66, () => m.print(1.1, 1.1, PIC.pips(1 + ((i * 2 + k + 6) % 6))));
            }, { rz: -HALF, ry: 0, rx: HALF });
          }, { rz: -0.3 });
      } else {
        m.set(K.varnish(0x5a2a1a)).lathe([
          [r * 0.34, 0], [r * 0.4, 0.3], [r * 0.36, 0.5], [r * 0.42, 3], [r * 0.46, 3.1], [r * 0.4, 3.1],
          [r * 0.34, 0.6],
        ], 24);
        m.set(K.gold).at(0, 2.6, 0, () => m.torus(r * 0.415, 0.1, 28, 6));
        m.at(r * 0.72, 0.6, 0.6, () => die(m, 1.2, 0xffffff, 0xc8283a), { ry: 0.7 });
      }
    },
    giants: [
      (m, R) =>
        chessman(
          m, R.pick(["king", "queen"]), 13,
          R.chance(0.5) ? K.varnish(0xf4e6c4, 0xd9bd8a, 9) : K.varnish(0x2c2024, 0x141014, 9),
        ),
      (m, R) =>
        chessman(
          m, R.pick(["knight", "bishop", "rook"]), 15,
          R.chance(0.5) ? K.varnish(0xf4e6c4, 0xd9bd8a, 9) : K.varnish(0x2c2024, 0x141014, 9),
        ),
      (m, R) => {
        m.at(-3, 13, 0, () => die(m, 26, 0xfffaf0, 0x1c1418), { ry: 0.4 });
        m.at(4, 37, 2, () => die(m, 22, 0xc8283a, 0xffffff), { ry: 1.1 });
      },
      (m, R, L) => {
        for (const [x, z, n] of [[-15, 2, 5], [16, 6, 3], [1, -22, 7]])
          for (let i = 0; i < n; i += 1) {
            const c = L.a[(i + n) % 5];
            m.set(K.checks(c, K.lighter(c, 0.85), 1.7, 0.3)).at(
              x + R.r(-0.8, 0.8), 4 + i * 8, z + R.r(-0.8, 0.8), () => m.cyl(13, 7.9, 36, { top: K.lacquer(c) }),
            );
          }
      },
    ],
    more(world, R, L, put) {
      const { beat } = world.course;
      // A pack being riffled from one hand to the other, over everybody's heads.
      put({ count: 3, r: 8, near: 2, far: 26, over: 14 }, (x, y, z, q) => {
        const ry = R.r(0, 6), n = 22;
        for (let i = 0; i < n; i += 1)
          world.works.add(
            `card${(i + q) % 4}`,
            (m) =>
              card(
                m, 2.6, 3.7, (i + q) % 2 ? 0xc8283a : 0x1c1418,
                [PIC.heart, PIC.letter(0), PIC.star, PIC.crown][(i + q) % 4],
              ),
            (M, t) => {
              const u = (((t / beat / 8 + i / n) % 1) + 1) % 1, a = u * Math.PI;
              M.makeRotationY(ry).multiply(T.makeTranslation(-Math.cos(a) * 17, Math.sin(a) * 9, 0)).multiply(
                T.makeRotationZ(-a + HALF + Math.sin(u * 9) * 0.1),
              ).multiply(T.makeRotationY(u * TAU * 2));
              M.elements[12] += x;
              M.elements[13] += y + 9;
              M.elements[14] += z;
            },
            { b: [x, y + 9, z, 30] },
          );
      });
      // Dice in the air, coming down on another face with every beat.
      put(
        { count: 8, r: 4, near: 3, far: 34, over: 11 },
        (x, y, z, i) =>
          world.works.add(
            `die${i % 3}`, (m) => die(m, 3.2, [0xfffaf0, 0xc8283a, 0x1c181c][i % 3], i % 3 ? 0xffffff : 0x1c1418),
            (M, t) => {
              const u = t / beat / 2 + i * 0.37,
                n = Math.floor(u),
                k = Math.min(1, (u - n) * 2.4),
                e = k * k * (3 - 2 * k),
                a = (n % 2 ? n : n - 1 + 2 * e) * HALF,
                b = (n % 2 ? n - 1 + 2 * e : n - 1) * HALF;
              M.makeRotationY(i).multiply(T.makeRotationX(a * 0.5)).multiply(T.makeRotationZ(b * 0.5));
              M.setPosition(x, y + 13 + (i % 3) * 3 + Math.sin(k * Math.PI) * 1.8, z);
            },
            { b: [x, y, z, 24] },
          ),
      );
    },
  },

  ghosttrain: {
    isle(m, r, deep, R, L) {
      hill(m, r, deep, R, L.rock, L.cover);
      const pick = R.int(0, 6);
      if (pick === 0) {
        m.at(0, 0.2, 0, () => pumpkin(m, r * 0.42, true), { ry: R.r(0, 6) });
        m.at(r * 0.6, 0.1, r * 0.2, () => pumpkin(m, r * 0.24, R.chance(0.5)), { ry: R.r(0, 6) });
      } else if (pick === 1) {
        for (let i = 0; i < 4; i += 1) {
          const w = R.r(0.7, 1.05), h = R.r(1.8, 3);
          m.at(Math.sin(i * 1.7) * r * 0.5, 0.1, Math.cos(i * 1.7) * r * 0.5, () => {
            const p = [[-w, -0.5], [w, -0.5], [w, h - w]];
            for (let k = 1; k < 8; k += 1) {
              const a = (k / 8) * Math.PI;
              p.push([Math.cos(a) * w, h - w + Math.sin(a) * w]);
            }
            p.push([-w, h - w]);
            m.set(K.stone(0xb0a8c4, 0x7a7290)).cut(p, 0.5);
            m.set(K.plain(0x3a3048, 0.9)).at(0, h * 0.6, 0.26, () => m.box(w * 0.2, h * 0.36, 0.05));
            m.at(0, h * 0.66, 0.26, () => m.box(w * 0.8, w * 0.2, 0.05));
          }, { ry: R.r(-0.6, 0.6), rz: R.r(-0.2, 0.2), rx: R.r(-0.14, 0.1) });
        }
      } else if (pick === 2) {
        deadTree(m, R.r(7, 10), 0x4a3848, R);
        m.at(r * 0.55, 0.1, 0.3, () => pumpkin(m, r * 0.22, true), { ry: R.r(0, 6) });
      } else if (pick === 3)
        m.at(0, 0.1, 0, () => manor(m, r * 0.85, 0x6a5a8a, 0x3a2a4a, R.pick([0xffb03a, 0x9aff5a]), R), {
          ry: R.r(0, 6),
        });
      else if (pick === 4) {
        m.set(K.metal(0x3a3440, 0.45)).at(
          0, 0.4, 0,
          () =>
            m.lathe(
              [[r * 0.2, 0], [r * 0.46, 0.8], [r * 0.5, 1.8], [r * 0.4, 2.6], [r * 0.48, 2.9], [r * 0.4, 2.9]], 24,
            ),
        );
        m.set(K.glow(0x7aff4a, 2.4)).at(0, 3.05, 0, () => m.cyl(r * 0.4, 0.1, 22));
        for (let i = 0; i < 9; i += 1)
          m.at(
            Math.sin(i * 2.4) * r * 0.26, 3.1 + (i % 3) * 0.5, Math.cos(i * 2.4) * r * 0.26,
            () => m.ball(0.2 + (i % 4) * 0.1, 10),
          );
        m.set(K.varnish(0x5a3f34));
        for (let i = 0; i < 6; i += 1) m.at(0, 0.3, 0, () => m.cyl(0.2, r * 1.1, 7), { rx: HALF, ry: i * 0.52 });
      } else if (pick === 5) {
        const bone = K.plain(0xf2e8cc, 0.6);
        m.at(0, 1.5, 0, () => {
          m.set(bone).ball(1.7, 20, { sy: 0.95 });
          m.at(0, -1.2, 0.5, () => m.box(1.8, 0.9, 1.7, { b: 0.3 }));
          m.set(K.plain(0x1a1220, 0.9));
          for (const k of [1, -1]) m.at(k * 0.62, 0.1, 1.42, () => m.ball(0.46, 12), { sz: 0.5 });
          m.at(0, -0.5, 1.6, () => m.cut([[-0.2, -0.2], [0.2, -0.2], [0, 0.25]], 0.1));
          for (let k = -2; k <= 2; k += 1) m.at(k * 0.3, -1.2, 1.36, () => m.box(0.05, 0.6, 0.06));
        }, { ry: R.r(-0.6, 0.6) });
        for (const k of [1, -1])
          m.at(k * r * 0.55, 0, 0.3, () => {
            m.set(bone).at(0, 1, 0, () => m.cyl(0.32, 2, 12));
            m.set(K.glow(0xffb050, 5)).at(0, 2.1, 0, () => m.lathe([[0, 0], [0.2, 0.2], [0.1, 0.55], [0, 0.8]], 8));
          });
      } else {
        m.set(K.iron);
        for (let i = -3; i <= 3; i += 1)
          m.at(i * r * 0.24, 1.3, r * 0.4, () => {
            m.cyl(0.09, 2.8, 6);
            m.at(0, 1.4, 0, () => m.lathe(cone(0.2, 0.5), 6));
          });
        for (const y of [0.7, 2]) m.at(0, y, r * 0.4, () => m.box(r * 1.6, 0.12, 0.1));
        m.at(0, 0, -r * 0.1, () => {
          m.cyl(0.14, 9, 8);
          m.at(0, 4.9, 0, () => {
            m.set(K.glow(0x9aff5a, 3.4)).lathe([[0.4, -0.5], [0.6, 0.4], [0.3, 0.7]], 6);
            m.set(K.iron).at(0, 0.7, 0, () => m.lathe(cone(0.8, 0.8), 6));
          });
        });
      }
    },
    giants: [
      (m, R, L) => {
        m.set(L.cover).lathe([[46, 0], [34, 10], [18, 15], [0, 16]], 18);
        m.at(0, 14, 0, () => manor(m, 32, 0x5a4a7a, 0x2c2040, 0xffb03a, R));
      },
      (m, R) => m.at(0, 0, 0, () => pumpkin(m, 21, true)),
      (m, R) => deadTree(m, R.r(62, 84), 0x3a2c3e, R),
      (m) => { // the way in
        m.at(0, 30, 0, () => {
          m.set(K.plain(0xe8dcc0, 0.7)).ball(24, 30, { sy: 0.96 });
          m.set(K.glow(0x8aff4a, 2.6));
          for (const k of [1, -1]) m.at(k * 8.6, 1.5, 19.6, () => m.ball(4, 18));
          m.set(K.plain(0x140c1c, 0.9));
          for (const k of [1, -1]) m.at(k * 8.6, 1.5, 17.6, () => m.ball(7, 18));
          m.at(0, -7, 22.4, () => m.cut([[-2.6, -2.4], [2.6, -2.4], [0, 3.4]], 2));
        });
        m.set(K.plain(0xe8dcc0, 0.7)).at(0, 8, 9, () => m.box(27, 14, 20, { b: 4 }));
        m.set(K.plain(0x140c1c, 0.9)).at(
          0, 6, 18.6, () => m.cut([[-7, -6], [7, -6], [7, 2], [4, 5.4], [-4, 5.4], [-7, 2]], 1.4),
        );
        for (let i = -3; i <= 3; i += 1) m.at(i * 3.6, 14, 18.8, () => m.box(0.4, 5, 0.8));
      },
    ],
    more(world, R, L, put) {
      const { beat } = world.course, white = K.felt(0xeef4ff);
      // The train itself: up and down and round everything, with nobody in it.
      const way = circuit(world, 32, world.base + 26 + world.tall * 0.2, [[3, 9, 0], [5, 4, 1.4]]), n = 300;
      world.works.add(
        "coaster", (m) => {
          for (const k of [1.3, -1.3]) {
            const pts = [];
            for (let i = 0; i <= n; i += 1) {
              const a = (i / n) * TAU, [x, y, z] = way.at(a);
              pts.push([x + Math.sin(a) * k, y, z + Math.cos(a) * k]);
            }
            m.set(L.metal2).tube(pts, 0.24, 6, { caps: false });
          }
          m.set(L.wood);
          for (let i = 0; i < 180; i += 1) {
            const a = (i / 180) * TAU, [x, y, z] = way.at(a);
            m.at(x, y - 0.35, z, () => m.box(3.6, 0.3, 0.7), { ry: a });
            if (i % 6 === 0) {
              for (const k of [1.6, -1.6])
                m.at(
                  x + Math.sin(a) * k, (y + world.base) / 2 - 0.4, z + Math.cos(a) * k,
                  () => m.box(0.5, y - world.base, 0.5, { b: 0.05 }), { ry: a },
                );
            }
          }
        }, (M) => M.identity(), { always: true },
      );
      for (let i = 0; i < 6; i += 1)
        world.works.add(i ? `ghostcar${i % 2}` : "ghostfront", (m) => {
          const c = i % 2 ? 0x6a2a8a : 0xe8641a;
          m.set(K.lacquer(c)).at(0, 1.6, 0, () => m.box(4, 2.6, 6.4, { b: 0.7 }));
          m.set(K.plain(0x140c1c, 0.8)).at(0, 2.6, 0.2, () => m.box(3.2, 1, 4.4));
          m.set(L.trim).at(0, 2.9, 0, () => m.box(4.2, 0.3, 6.6));
          m.set(K.iron);
          for (const k of [1, -1])
            for (const z of [-2, 2]) m.at(k * 1.7, 0.5, z, () => m.cyl(0.7, 0.4, 14), { rz: HALF });
          if (!i)
            m.at(0, 3, 3.6, () => {
              m.set(K.plain(0xf2e8cc, 0.6)).ball(2, 20);
              m.at(0, -1.4, 0.6, () => m.box(2.2, 1.1, 2, { b: 0.3 }));
              m.set(K.glow(0xff4a2a, 3.6));
              for (const k of [1, -1]) m.at(k * 0.75, 0.2, 1.66, () => m.ball(0.46, 12));
            });
        }, (M, t) => {
          const a = (t * 17 - i * 7.2) / way.rx;
          way.pose(M, a, 0.3);
        }, { always: true });
      put({ count: 11, r: 3, near: 1, far: 26, over: 11 }, (x, y, z, i) => {
        const s = 0.8 + (i % 3) * 0.5;
        world.works.add("ghost", (m) => {
          m.set(white).lathe(
            [[1.7, -2.4], [1.45, -1.6], [1.25, 0], [1.2, 0.9], [0.95, 1.7], [0.5, 2.15], [0, 2.3]], 20,
          );
          around(m, 8, 1.42, () => m.ball(0.42, 8), { y: -2.4 });
          for (const k of [1, -1]) m.at(k * 1.35, 0.2, 0.4, () => m.ball(0.42, 10, { sy: 1.5 }), { rz: k * 0.9 });
          m.set(K.plain(0x120c1a, 0.6));
          for (const k of [1, -1]) m.at(k * 0.42, 1.05, 1.02, () => m.ball(0.22, 10, { sy: 1.5 }));
          m.at(0, 0.3, 1.2, () => m.ball(0.26, 10, { sy: 1.4 }));
        }, (M, t) => {
          const a = t * 0.3 * (i % 2 ? 1 : -1) + i * 2, sway = Math.sin(t * 1.4 + i) * 0.16;
          M.makeRotationY(a + (i % 2 ? HALF : -HALF)).multiply(T.makeRotationZ(sway)).multiply(T.makeRotationX(0.18))
            .multiply(T.makeScale(s, s, s));
          M.setPosition(x + Math.sin(a) * 5, y + 10 + Math.sin(t * 0.9 + i * 1.3) * 1.8, z + Math.cos(a) * 5);
        }, { b: [x, y, z, 24] });
      });
      put(
        { count: 12, r: 3, near: 2, far: 34, over: 12 },
        (x, y, z, i) =>
          winged(
            world, "bat", { body: bat, wing: batWing, beat: 11, lift: 0.8, s: 0.9 },
            wheeling(x, y + 13 + (i % 4) * 2, z, 7 + (i % 3) * 3, (i % 2 ? 1 : -1) * 0.8, i), { b: [x, y, z, 30] },
          ),
      );
      put({ count: 5, r: 3, near: 0, far: 14, over: 18 }, (x, y, z, i) =>
        world.works.add("spider", (m) => {
          m.set(K.plain(0xe8e4f0)).at(0, 40, 0, () => m.cyl(0.035, 80, 4, { cap: false }));
          m.set(K.felt(0x2a1c34)).ball(1.1, 16);
          m.at(0, -0.5, 0.9, () => m.ball(0.6, 12));
          for (const k of [1, -1]) {
            for (let q = 0; q < 4; q += 1) {
              const a = -0.7 + q * 0.5;
              m.tube([[k * 0.8, 0, a * 0.8], [k * 2, 1.1, a * 1.9], [k * 2.6, -0.9, a * 2.6]], 0.1, 5);
            }
          }
          m.set(K.glow(0xff3a4a, 3));
          for (const k of [1, -1]) m.at(k * 0.24, -0.4, 1.42, () => m.ball(0.13, 7));
        }, (M, t) => {
          const u = t / beat / 8 + i * 0.4,
            k = u - Math.floor(u),
            drop = k < 0.1 ? k * 10 : k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1;
          M.makeRotationY(t * 0.3 + i);
          M.setPosition(x, y + 21 - drop * 8, z);
        }, { b: [x, y, z, 40] }));
    },
  },

  popup: {
    sea: "page",
    isle(m, r, deep, R, L) {
      const matt = (c) => K.plain(c, 0.95), c = R.pick(L.a);
      bellows(m, r * 0.86, deep, [matt(K.lighter(c, 0.12)), matt(K.lighter(c, 0.55))]);
      const pick = R.int(0, 6);
      if (pick === 0) {
        for (const [x, z, s] of [[-r * 0.42, 0.2, 1.3], [r * 0.4, -0.3, 1], [0.1, r * 0.4, 0.8]])
          m.set(matt(R.pick([0x5fae7a, 0x3f8f7a, 0x8fc46a]))).at(x, 0, z, () => slotted(m, FIR, 0.08), {
            s,
            ry: R.r(0, 3),
          });
      } else if (pick === 1) keep(m, r * 0.44, r * 0.7, matt(K.lighter(c, 0.4)), matt(c), matt(0x4a4458));
      else if (pick === 2) {
        m.set(matt(R.pick([0xffffff, 0xcfe6f6, 0xffd9c8])));
        boat(m, r * 0.26);
      } else if (pick === 3) {
        for (const [x, z, s, q] of [[-r * 0.3, 0, 1.3, 0xf0705a], [r * 0.36, 0.4, 0.9, 0xf6c250]])
          m.at(x, 0, z, () => {
            m.set(matt(0xfffaf0));
            slotted(m, [[-0.4, 0], [0.4, 0], [0.26, 1.5], [-0.26, 1.5]], 0.08);
            m.set(matt(q)).at(0, 1.4, 0, () => slotted(m, puffs([[0, 0, 1.6, 0, Math.PI]]), 0.08, 3));
          }, { s, ry: R.r(0, 3) });
      } else if (pick === 4) {
        const h = R.r(3, 5);
        m.set(matt(0xd9a878)).at(0, h / 2, 0, () => m.box(0.14, h, 0.14));
        m.set(matt(0xffffff)).at(0, h + 0.8, 0, () => m.cut(CLOUD, 0.1));
        m.set(matt(0xf6c250)).at(0.9, h + 1.9, -0.3, () => m.cut(K.star(12, 1.9, 1.35), 0.1));
      } else if (pick === 5) {
        m.set(matt(K.lighter(c, 0.35))).at(0, 1.3, 0, () => m.box(3.4, 2.6, 2.6, { b: 0.02 }));
        m.set(matt(c));
        for (const k of [1, -1]) flap(m, [-2, 2.3, k * 1.7], [2, 2.3, k * 1.7], [2, 4.1, 0], [-2, 4.1, 0]);
        m.set(matt(0xfffaf0));
        for (const k of [1, -1]) flap(m, [k * 1.7, 2.6, 1.3], [k * 1.7, 2.6, -1.3], [k * 1.7, 4, 0]);
        m.set(matt(0x4a4458)).at(0, 0.8, 1.33, () => m.box(0.8, 1.6, 0.06, { b: 0.01 }));
        m.set(matt(0xf6c250));
        for (const k of [1, -1]) m.at(k * 1.1, 1.5, 1.33, () => m.box(0.6, 0.6, 0.06, { b: 0.01 }));
      } else
        for (const [x, z, s, q] of [[-r * 0.36, 0.1, 1, 0], [r * 0.34, 0.3, 1.2, 1], [0, -r * 0.36, 0.9, 2]])
          m.at(x, 0, z, () => {
            m.set(matt(0x5fae7a));
            slotted(m, [
              [-0.07, 0], [0.07, 0], [0.07, 1], [0.8, 1.5], [0.07, 1.5], [0.07, 2.6], [-0.07, 2.6], [-0.07, 1.8],
              [-0.8, 1.9], [-0.07, 1.3],
            ], 0.05);
            m.set(matt(L.a[(q * 2) % 6])).at(0, 3, 0, () => m.cut(K.star(7, 1, 0.55), 0.07));
            m.set(matt(0xfffaf0)).at(0, 3, 0, () => m.cut(K.disc(0.34, 14), 0.12));
          }, { s, ry: R.r(-0.7, 0.7) });
    },
    giants: [
      (m, R, L) => {
        const c = R.pick(L.a);
        [[26, 34, 0, 0.62], [17, 46, -9, 0.36], [9, 60, -18, 0.12]].forEach(([w, h, z, k]) =>
          m.at(
            0, 0, z,
            () =>
              keep(
                m, w * 0.76, h * 0.62, K.plain(K.lighter(c, k), 0.95), K.plain(K.darker(c, k * 0.4), 0.95),
                K.plain(0x4a4458, 0.95),
              ),
          )
        );
      },
      (m, R) =>
        [[0, 0x6a9ab0, 1], [-10, 0x8fb8c4, 1.3], [-20, 0xb8d4da, 1.62]].forEach(([z, c, k], i) =>
          m.at((i - 1) * 9, 0, z, () => {
            const peaks = [[-22, 24], [-5, 38], [15, 30]];
            for (const [x, h] of peaks) {
              m.set(K.plain(c, 0.95)).at(x, 0, x * 0.03, () => m.cut([[-h * 0.55, 0], [h * 0.55, 0], [0, h]], 0.8));
              m.set(K.plain(0xffffff, 0.95)).at(
                x, 0, x * 0.03 + 0.3,
                () =>
                  m.cut([
                    [-h * 0.182, h * 0.68], [-h * 0.06, h * 0.75], [0, h * 0.66], [h * 0.08, h * 0.75],
                    [h * 0.182, h * 0.68], [0, h * 1.011],
                  ], 0.8),
              );
            }
          }, { s: k })
        ),
      (m, R, L) => {
        for (let i = 0; i < 6; i += 1) {
          const q = 44 - i * 4.4, pts = [];
          for (let k = 0; k <= 18; k += 1) {
            const a = (k / 18) * Math.PI;
            pts.push([Math.cos(a) * q, Math.sin(a) * q]);
          }
          for (let k = 18; k >= 0; k -= 1) {
            const a = (k / 18) * Math.PI;
            pts.push([Math.cos(a) * (q - 4.4), Math.sin(a) * (q - 4.4)]);
          }
          m.set(K.plain([0xf0705a, 0xf49a4a, 0xf6c250, 0x7ac08a, 0x6a8fd0, 0xa58ad0][i], 0.95)).at(
            0, 0, i * 0.7, () => m.cut(pts, 0.7),
          );
        }
        m.set(K.plain(0xffffff, 0.95));
        for (const k of [1, -1]) m.at(k * 33, 6, 5, () => m.cut(CLOUD, 0.12), { s: 6.4 });
      },
      (m, R) => {
        m.set(K.plain(0xc99a6c, 0.95));
        slotted(m, [[-3.4, 0], [3.4, 0], [2, 9], [2, 32], [-2, 32], [-2, 9]], 0.7, 2);
        for (let i = 0; i < 3; i += 1)
          m.set(K.plain([0x4f9f7a, 0x6fb98a, 0x93cf9a][i], 0.95)).at(
            0, 14 + i * 12, 0, () => slotted(m, ROUND.map(([x, y]) => [x * (1.6 - i * 0.24), y - 1.3]), 0.09, 3),
            { s: 10, ry: i * 0.5 },
          );
      },
    ],
    more(world, R, L, put) {
      const { beat } = world.course, mid = world.middle, matt = (c) => K.plain(c, 0.95);
      put({ count: 13, r: 4, near: 1, far: 30, over: 12 }, (x, y, z, i) =>
        winged(
          world, `crane${i % 4}`,
          {
            body: crane,
            wing: craneWing([0xffffff, 0xf49ab0, 0x8fcac2, 0xf6c250][i % 4]),
            beat: 3.4 + (i % 3) * 0.5,
            lift: 0.62,
            rest: 0.25,
            s: 1.1 + (i % 3) * 0.3,
          },
          wheeling(x, y + 12 + (i % 4) * 2.4, z, 9 + (i % 3) * 4, (i % 2 ? 1 : -1) * 0.32, i), { b: [x, y, z, 34] },
        ));
      // A book on the floor, turning over its own pages.
      put({ count: 3, r: 32, near: 12, far: 56, giant: true }, (x, y, z, i) => {
        const ry = Math.atan2(mid[0] - x, mid[2] - z) + Math.PI, c = L.a[(i * 2 + 1) % 6];
        const base = (M) => {
          M.makeRotationY(ry);
          M.setPosition(x, world.base, z);
          return M;
        };
        world.works.add(
          `book${i}`, (m) => {
            m.set(matt(c));
            for (const k of [1, -1]) {
              m.at(k * 15.4, 0.7, 0, () => m.box(30, 1.2, 42, { b: 0.2 }));
              m.set(K.pages).at(k * 14.6, 3, 0, () => m.box(28.4, 3.4, 39, { b: 0.3 }));
              m.set(matt(0xfffaf0)).at(k * 14.6, 4.75, 0, () => m.box(28.4, 0.1, 39));
              m.set(matt(c));
            }
            m.set(matt(0x9a8f86));
            for (let k = 0; k < 9; k += 1)
              m.at(15, 4.85, -14 + k * 3.4, () => m.box(k % 4 === 3 ? 12 : 21, 0.06, 0.8, { b: 0.01 }));
            m.at(-15, 4.8, 10, () => {
              m.set(matt(0x5fae7a)).at(-6, 0, 0, () => slotted(m, FIR, 0.08), { s: 3.6 });
              m.set(matt(0x8fc46a)).at(5, 0, -6, () => slotted(m, FIR, 0.08), { s: 4.4 });
            });
          },
          base, { always: true },
        );
        world.works.add("leaf", (m) => {
          m.set(matt(0xfffaf0)).at(14.2, 0, 0, () => m.box(28.2, 0.12, 38.4, { b: 0.02 }));
          m.set(matt(0x9a8f86));
          for (const s of [0.09, -0.09])
            for (let k = 0; k < 9; k += 1)
              m.at(15, s, -14 + k * 3.4, () => m.box(k % 4 === 1 ? 14 : 21, 0.05, 0.8, { b: 0.01 }));
        }, (M, t) => {
          const u = ((((t / beat / 8 + i * 0.35) % 1) + 1) % 1) / 0.4, e = u < 1 ? u * u * (3 - 2 * u) : 1;
          base(M).multiply(T.makeTranslation(0, 5, 0)).multiply(T.makeRotationZ(e * Math.PI));
        }, { always: true });
      });
      // The sun and its clouds, hung from somewhere above on threads.
      put({ count: 3, r: 12, near: 10, far: 40, over: 16 }, (x, y, z, i) => {
        const ry = Math.atan2(mid[0] - x, mid[2] - z), h = y + 26, b = { b: [x, h, z, 60] };
        const place = (M, d, turn = 0) => {
          M.makeRotationY(ry).multiply(T.makeTranslation(0, 0, d)).multiply(T.makeRotationZ(turn));
          M.elements[12] += x;
          M.elements[13] += h;
          M.elements[14] += z;
        };
        world.works.add(
          "sunrays", (m) => m.set(matt(0xf6a83c)).cut(K.star(16, 9.4, 6.4), 0.3), (M, t) => place(M, 0, t * 0.25), b,
        );
        world.works.add(
          "sunface", (m) => {
            m.set(matt(0xffd45e)).cut(K.disc(6, 30), 1.2);
            m.set(K.inked(0xffd45e, 0xc0562a, 0.95));
            for (const ry of [0, Math.PI])
              m.at(0, 0, 0, () => m.at(0, 0, 0.62, () => m.stamp(4.6, PIC.smile), { rx: HALF }), { ry });
            m.set(matt(0xffffff)).at(0, 40, 0, () => m.cyl(0.06, 72, 4));
          },
          (M, t) => place(M, 0, Math.sin(t * 0.7 + i) * 0.08), b,
        );
      });
      put({ count: 9, r: 5, near: 3, far: 40, over: 14 }, (x, y, z, i) =>
        world.works.add("papercloud", (m) => {
          m.set(matt(0xffffff)).cut(CLOUD, 0.14);
          m.set(matt(0xe4f0f6)).at(0.7, -0.35, -0.5, () => m.cut(CLOUD, 0.14));
          m.at(0, 14, 0, () => m.cyl(0.014, 26, 4));
        }, (M, t) => {
          M.makeRotationY(Math.atan2(mid[0] - x, mid[2] - z) + Math.sin(t * 0.3 + i) * 0.3).multiply(
            T.makeScale(2.3, 2.3, 2.3),
          );
          M.setPosition(x, y + 15 + (i % 3) * 5 + Math.sin(t * 0.5 + i) * 0.6, z);
        }, { b: [x, y + 20, z, 60] }));
    },
  },

  greenhouse: {
    sea: "pond",
    isle(m, r, deep, R, L) {
      const clay = [0xc8703f, 0xb9623a, 0xd58552], soil = K.stone(0x4a3020, 0x2c1a10);
      for (let y = 0, k = 0; y < deep; k += 1) {
        const h = R.r(5, 7), q = r * R.r(0.9, 1);
        m.set(K.plain(R.pick(clay), 0.85)).at(R.r(-0.05, 0.05) * r, -y, R.r(-0.05, 0.05) * r, () => {
          m.lathe([[q * 0.66, -h], [q * 0.86, -h * 0.3], [q, -h * 0.3], [q, 0], [q * 0.86, 0], [q * 0.86, -0.4]], 22);
          if (!k) m.set(soil).at(0, -0.5, 0, () => m.lathe([[q * 0.88, 0], [0, 0.35]], 18));
        }, { rz: k ? R.r(-0.04, 0.04) : 0 });
        y += h * 0.86;
      }
      const pick = R.int(0, 7), green = K.felt(0x4f8f3a);
      if (pick === 0) {
        for (let i = 0; i < 3; i += 1)
          m.at(
            Math.sin(i * 2.1) * r * 0.36, -0.3, Math.cos(i * 2.1) * r * 0.36,
            () => daisy(m, R.r(4, 7), R.r(1.2, 1.8), R.pick([0xffffff, 0xff8ab4, 0xffc23a, 0xe84a5a]), 0xffc23a, R),
          );
      } else if (pick === 1) {
        for (let i = 0; i < 5; i += 1) {
          const h = R.r(3, 5), c = R.pick([0xe84a5a, 0xffc23a, 0xe070b0, 0xff8a3a]);
          m.at(Math.sin(i * 1.26) * r * 0.44, -0.3, Math.cos(i * 1.26) * r * 0.44, () => {
            m.set(green).at(0, h / 2, 0, () => m.cyl(0.13, h, 7));
            m.at(0, 0, 0, () => leaf(m, h * 0.7, 0.7, { rise: 1.3, droop: 0.7 }), { ry: i * 2 });
            m.set(K.plain(c, 0.4)).at(0, h, 0, () => {
              m.lathe([[0.1, -0.2], [0.66, 0.25], [0.66, 0.8]], 12);
              for (let k = 0; k < 3; k += 1)
                m.at(0, 0.7, 0, () => m.cut([[-0.62, -0.1], [0.62, -0.1], [0.4, 0.5], [0, 0.95], [-0.4, 0.5]], 0.3), {
                  ry: k * 1.05,
                });
            });
          }, { rx: R.r(-0.12, 0.12), rz: R.r(-0.12, 0.12) });
        }
      } else if (pick === 2)
        m.at(0, -0.3, 0, () => cactus(m, R.r(4.4, 7), R.pick([0x4f9a5a, 0x3f8a6a, 0x7aa84a]), R), { ry: R.r(0, 6) });
      else if (pick === 3) {
        m.at(-r * 0.2, -0.3, 0, () => toadstool(m, 4.2, 0xe0382f));
        m.at(r * 0.42, -0.3, r * 0.26, () => toadstool(m, 2.4, R.pick([0xe0382f, 0xffb03a])));
        m.at(r * 0.12, -0.3, -r * 0.5, () => toadstool(m, 1.7, 0xe0382f));
      } else if (pick === 4) {
        m.set(K.felt(R.pick([0x4f9a4a, 0x3f8a5a, 0x7ab04a])));
        for (let i = 0; i < 11; i += 1)
          m.at(0, -0.3, 0, () => leaf(m, R.r(4, 6.6), R.r(1.1, 1.9), { rise: R.r(0.7, 1.5), droop: R.r(0.9, 1.5) }), {
            ry: i * 2.4,
          });
      } else if (pick === 5)
        m.at(0, 0, 0, () => wateringCan(m, r * 0.26, K.lacquer(R.pick(L.a)), L), { ry: R.r(0, 6) });
      else if (pick === 6) {
        m.set(K.wood(0xd9b27a));
        for (let i = 0; i < 3; i += 1)
          m.at(Math.sin(i * 2.1) * r * 0.3, 3, Math.cos(i * 2.1) * r * 0.3, () => m.cyl(0.1, 7, 6), {
            rz: Math.sin(i * 2.1) * 0.12,
            rx: -Math.cos(i * 2.1) * 0.12,
          });
        m.set(green).tube([[0, -0.3, 0], [0.7, 1.6, 0.4], [-0.5, 3.2, 0.5], [0.4, 4.8, -0.4], [0, 6, 0]], 0.13, 7);
        for (let i = 0; i < 9; i += 1) {
          const a = i * 2.4, y = 0.9 + i * 0.52;
          m.set(green).at(0, y, 0, () => leaf(m, 1.7, 0.8), { ry: a });
          m.set(K.lacquer(i % 4 === 3 ? 0xf0a03a : 0xe03a2c)).at(
            Math.sin(a + 1) * 1.05, y, Math.cos(a + 1) * 1.05, () => m.ball(0.48, 12, { sy: 0.88 }),
          );
        }
      } else {
        const c = R.pick([0xb088e6, 0xff8ab4, 0xffffff]);
        for (let i = 0; i < 5; i += 1) {
          const a = i * 1.26, h = R.r(3.4, 5.4);
          m.at(Math.sin(a) * r * 0.36, -0.3, Math.cos(a) * r * 0.36, () => {
            m.set(green).at(0, h * 0.4, 0, () => m.cyl(0.1, h * 0.8, 6));
            m.set(K.plain(c, 0.7));
            for (let k = 0; k < 14; k += 1)
              m.at(
                Math.sin(k * 2.4) * (0.5 - k * 0.027), h * 0.5 + k * h * 0.036, Math.cos(k * 2.4) * (0.5 - k * 0.027),
                () => m.ball(0.3 - k * 0.012, 7),
              );
          }, { rx: Math.cos(a) * 0.16, rz: -Math.sin(a) * 0.16 });
        }
      }
    },
    giants: [
      (m, R) => {
        for (const [x, z, h, r, c] of [
          [-9, 0, 66, 17, 0xffffff], [13, 5, 46, 13, R.pick([0xff8ab4, 0xffc23a, 0xe84a5a])],
          [3, -14, 78, 14, R.pick([0xff8a3a, 0xe070b0])],
        ]) m.at(x, 0, z, () => daisy(m, h, r, c, 0xffc23a, R));
      },
      (m, R) => {
        m.set(K.plain(0xc8703f, 0.85)).lathe([[17, 0], [22, 16], [25, 16], [25, 24], [21, 24], [21, 21]], 32);
        m.set(K.stone(0x4a3020, 0x2c1a10)).at(0, 21, 0, () => m.lathe([[22, 0], [0, 1.5]], 24));
        m.at(0, 21, 0, () => cactus(m, 48, 0x4f9a5a, R));
      },
      (m, R, L) => wateringCan(m, 10.5, K.lacquer(R.pick(L.a)), L),
      (m, R) => {
        m.at(-8, 0, 0, () => toadstool(m, 52, 0xe0382f));
        m.at(19, 0, 8, () => toadstool(m, 30, R.pick([0xe0382f, 0xffb03a])));
        m.at(8, 0, -20, () => toadstool(m, 21, 0xe0382f));
      },
      (m, R) => {
        for (let i = 0; i < 13; i += 1) {
          m.set(K.felt([0x3f8a4a, 0x5fa84a, 0x2f7a4a][i % 3])).at(
            Math.sin(i * 2.4) * 5, 0, Math.cos(i * 2.4) * 5,
            () => leaf(m, R.r(40, 66), R.r(11, 18), { rise: R.r(1, 1.9), droop: R.r(0.9, 1.5), n: 8 }), { ry: i * 2.4 },
          );
        }
      },
    ],
    more(world, R, L, put) {
      const { beat } = world.course,
        wings = [[0xff8a2a, 0x2a1a1c], [0x4a9af0, 0xe8f4ff], [0xffd23a, 0xe8503a], [0xe878c0, 0xffffff]];
      put({ count: 18, r: 2, near: 1, far: 22, over: 11 }, (x, y, z, i) => {
        const [c, c2] = wings[i % 4], q = 3 + (i % 4), v = (i % 2 ? 1 : -1) * 0.55;
        winged(world, `fly${i % 4}`, {
          body: (m) => {
            m.set(K.felt(0x2a2024)).at(0, 0, 0, () => m.ball(0.14, 8), { sz: 4.6 });
            for (const k of [1, -1]) m.tube([[0, 0.05, 0.6], [k * 0.2, 0.3, 0.95], [k * 0.34, 0.42, 1.2]], 0.025, 4);
          },
          wing: (m, k) => plume(m, k, c, c2),
          beat: 9 + (i % 3) * 2,
          lift: 0.85,
          rest: 0.5,
          s: 0.9 + (i % 3) * 0.25,
        }, (t) => {
          const a = t * v + i * 2;
          return [
            x + Math.sin(a) * q + Math.sin(t * 1.7 + i) * 0.8, y + 9 + (i % 5) + Math.sin(t * 2.3 + i * 2) * 1.1,
            z + Math.cos(a * 1.3) * q, a + (v > 0 ? HALF : -HALF), 0, -0.2,
          ];
        }, { b: [x, y + 6, z, 18] });
      });
      put({ count: 9, r: 2, near: 1, far: 18, over: 11 }, (x, y, z, i) =>
        winged(world, "bee", {
          body: (m) => {
            m.set(K.stripesZ(0xffc22a, 0x2a1c1c, 0.3, 0.9)).at(0, 0, 0, () => m.ball(0.62, 14, { sy: 1.4 }), {
              rx: HALF,
            });
            m.set(K.felt(0x2a1c1c)).at(0, 0.05, 0.92, () => m.ball(0.4, 10));
            m.set(K.plain(0xffffff, 0.2));
            for (const k of [1, -1]) m.at(k * 0.2, 0.18, 1.2, () => m.ball(0.12, 7));
          },
          wing: (m, k) => {
            m.set(K.plain(0xe8f6ff, 0.2)).at(k * 0.62, 0.42, 0, () => m.ball(0.55, 8, { sy: 0.1 }), { sz: 0.62 });
          },
          beat: 46,
          lift: 0.5,
          rest: 0.5,
          s: 0.85,
        }, (t) => {
          const a = t * 0.8 + i * 2.2;
          return [
            x + Math.sin(a) * 6, y + 9 + Math.sin(a * 3) * 1.4, z + Math.sin(a * 2) * 3.4,
            Math.atan2(Math.cos(a) * 6, Math.cos(a * 2) * 6.8),
          ];
        }, { b: [x, y + 6, z, 18] }));
      // Water lilies that open and close, a bar at a time.
      put({ count: 5, r: 15, near: 5, far: 44, giant: true }, (x, y, z, i) => {
        const c = [0xffb0d0, 0xffffff, 0xffd88a, 0xd0b0ff, 0xff9aa8][i], h = world.base + 0.5;
        world.works.add("lilypad", (m) => {
          m.set(K.stripesOf(0x4f9a4a, 0x3f7f3f, 1.4, 0.6)).at(
            0, 0.4, 0, () => m.lathe([[15, 0], [15.4, 0.9], [14.6, 0.9], [14, 0.4], [0, 0.3]], 34, { arc: TAU * 0.94 }),
          );
          m.set(K.stone(0xffd048, 0xe0982a)).at(0, 2, 0, () => m.ball(3, 16));
        }, (M, t) => {
          M.makeRotationY(i);
          M.setPosition(x, h + Math.sin(t * 0.8 + i) * 0.3, z);
        }, { always: true });
        for (const [n, len, lean, key] of [[8, 1, 0.34, "outer"], [6, 0.76, 0.06, "inner"]])
          for (let k = 0; k < n; k += 1)
            world.works.add(`petal${i}`, (m) => {
              m.set(K.plain(c, 0.55));
              leaf(m, 12.5, 5.6, { rise: 0.5, droop: 0.2, n: 5 });
            }, (M, t) => {
              const u = 0.5 - 0.5 * Math.cos((t / beat / 8 + i * 0.2) * TAU), open = -1.15 + u * (0.8 + lean);
              M.makeRotationY((k / n) * TAU + (key === "inner" ? 0.4 : 0) + i).multiply(T.makeRotationX(open)).multiply(
                T.makeScale(len, len, len),
              );
              M.setPosition(x, h + 1.4 + Math.sin(t * 0.8 + i) * 0.3, z);
            }, { b: [x, h + 6, z, 18] });
      });
    },
  },

  sandpit: {
    sea: "sand",
    isle(m, r, deep, R, L) {
      for (let y = 0; y < deep;) {
        const h = R.r(5, 7.5);
        m.at(0, -y, 0, () => turret(m, r * R.r(0.86, 0.95), h, L.rock), { ry: R.r(0, 1) });
        y += h;
      }
      const pick = R.int(0, 7), low = -r * 0.1;
      if (pick === 0) {
        for (const [x, z, h, q] of [
          [0, 0, 3.6, 0.36], [-0.44, 0.3, 2.2, 0.24], [0.42, 0.34, 1.9, 0.24], [0.05, -0.5, 2.5, 0.24],
        ]) m.at(x * r, low + h, z * r, () => turret(m, q * r, h, L.rock));
        m.set(K.wood(0xe0bd88)).at(0, low + 5.4, 0, () => m.cyl(0.07, 4, 6));
        m.set(K.felt(R.pick(L.a))).at(0, low + 6.6, 0, () => m.cut([[0, -0.6], [1.7, 0], [0, 0.6]], 0.06));
      } else if (pick === 1) {
        m.at(-r * 0.2, low, 0, () => bucket(m, r * 0.24, R.pick(L.a), 0xffffff), { ry: R.r(0, 6) });
        m.at(r * 0.56, low + 1.6, r * 0.2, () => spade(m, 0.85, R.pick(L.a)), { rz: -0.24, ry: 0.5 });
      } else if (pick === 2) {
        m.at(r * 0.36, low + r * 0.32, r * 0.2, () => beachball(m, r * 0.32, L), { rx: 0.5, rz: 0.3 });
        m.at(-r * 0.26, low, -r * 0.1, () => parasol(m, 6.4, r * 0.8, R.pick(L.a), 0xffffff), { rz: 0.16 });
      } else if (pick === 3) m.at(0, low, 0, () => palm(m, R.r(7, 10), R), { ry: R.r(0, 6) });
      else if (pick === 4)
        m.at(
          0, low - 0.6, 0,
          () => cone99(m, r * 0.24, R.pick([0xffb3c8, 0xfff0c0, 0xb8ead8]), R.pick([0x8a5238, 0xffffff, 0xff8ab4])), {
            rz: R.r(-0.2, 0.2),
          },
        );
      else if (pick === 5)
        m.at(0, low + 0.9, 0, () => {
          const c = 0xf0503a;
          m.set(K.plain(c, 0.35)).ball(1.7, 20, { sy: 0.62 });
          for (const k of [1, -1]) {
            for (let i = 0; i < 3; i += 1)
              m.tube(
                [[k * 1.2, 0, i * 0.7 - 0.7], [k * 2.2, 0.3, i * 0.9 - 0.9], [k * 2.7, -0.9, i * 1.1 - 1.1]], 0.16, 6,
              );
            m.tube([[k * 1.1, 0.2, 0.9], [k * 1.9, 0.5, 1.7], [k * 1.6, 0.9, 2.3]], 0.2, 6);
            m.at(
              k * 1.5, 1.05, 2.6,
              () => m.cut([[-0.6, -0.4], [0.5, -0.5], [0.9, 0.3], [0.3, 0.1], [0.2, 0.7], [-0.5, 0.5]], 0.4),
            );
            m.at(k * 0.5, 1.2, 0.9, () => m.cyl(0.07, 0.8, 6));
            m.set(K.plain(0xffffff, 0.2)).at(k * 0.5, 1.7, 0.9, () => m.ball(0.3, 10));
            m.set(K.plain(0x1c1418, 0.2)).at(k * 0.5, 1.72, 1.12, () => m.ball(0.15, 8));
            m.set(K.plain(c, 0.35));
          }
        }, { ry: R.r(0, 6) });
      else if (pick === 6) {
        for (let i = 0; i < 3; i += 1) {
          const c = R.pick(L.a);
          m.at(Math.sin(i * 2.1) * r * 0.4, low, Math.cos(i * 2.1) * r * 0.4, () => {
            m.set(K.stone(c, K.lighter(c, 0.3))).at(0, 1, 0, () => m.cut(K.star(5, 1.5, 0.62), 0.5, { b: 0.2 }), {
              rx: -0.9,
            });
          }, { ry: i * 2 });
        }
      } else {
        const c = R.pick(L.a);
        m.set(K.plain(0xffffff, 0.35)).at(0, low + 2.6, 0, () => m.cyl(0.1, 5.4, 7));
        m.at(0, low + 5.2, 0.2, () => {
          for (let i = 0; i < 4; i += 1)
            m.set(K.plain(i % 2 ? c : 0xffffff, 0.35)).at(0, 0, 0, () => {
              flap(m, [0, 0, 0], [1.9, 0, 0], [1.2, 1.2, 0.55]);
              flap(m, [0, 0, 0], [1.2, 1.2, 0.55], [0, 0.4, 0.5]);
            }, { rz: i * HALF });
          m.set(K.gold).at(0, 0, 0.5, () => m.ball(0.2, 8));
        });
      }
    },
    giants: [
      (m, R, L) => {
        for (
          const [x, z, h, q] of [[0, 0, 52, 9], [-17, 8, 30, 8], [17, 8, 34, 8], [-14, -14, 40, 7], [15, -14, 27, 8]]
        )
          m.at(x, h, z, () => {
            turret(m, q, h, L.rock);
            m.set(K.wood(0xe0bd88)).at(0, 5, 0, () => m.cyl(0.4, 12, 6));
            m.set(K.felt(L.a[Math.abs(x) % 5])).at(0, 8.6, 0, () => m.cut([[0, -2.4], [7, 0], [0, 2.4]], 0.2));
          });
        m.set(L.rock).at(0, 8, 10, () => m.box(36, 16, 7, { b: 0.6 }));
        m.set(K.plain(0x7a5a34, 0.9)).at(
          0, 0, 13.6, () => m.cut([[-4, 0], [4, 0], [4, 7], [2, 10], [-2, 10], [-4, 7]], 0.4),
        );
      },
      (m, R, L) => {
        m.at(0, 0, 0, () => parasol(m, 64, 36, R.pick(L.a), 0xffffff), { rz: 0.1 });
        m.at(17, 11, 10, () => beachball(m, 11, L), { rx: 0.6, rz: 0.4 });
      },
      (m, R, L) => {
        m.at(-10, 0, 0, () => bucket(m, 9.4, R.pick(L.a), 0xffffff));
        m.at(17, 13, 5, () => spade(m, 8, R.pick(L.a)), { rz: -0.16 });
      },
      (m, R, L) => {
        const c = R.pick([0xff5a7a, 0x5fc8e8, 0xff9a3a]);
        m.set(K.wood(0xf0d2a0)).at(0, 9, 0, () => m.box(5, 22, 2.4, { b: 1 }));
        const p = [[-12, 18], [12, 18], [12, 52]];
        for (let i = 1; i < 10; i += 1) {
          const a = (i / 10) * Math.PI;
          p.push([Math.cos(a) * 12, 52 + Math.sin(a) * 12]);
        }
        p.push([-12, 52]);
        m.set(K.frost(c)).cut(p, 8, { b: 1.4 });
        m.set(K.frost(0xfff6e0)).at(0, 0, 0.5, () => m.cut([[-9, 40], [9, 40], [9, 46], [-9, 46]], 8, { b: 0.6 }));
      },
      (m, R) => {
        for (const [x, z, h, ry] of [[-8, 0, 66, 2.6], [10, 5, 50, 0.4]]) m.at(x, 0, z, () => palm(m, h, R), { ry });
      },
    ],
    more(world, R, L, put) {
      const { beat } = world.course, mid = world.middle;
      put({ count: 6, r: 14, near: 6, far: 40, giant: true }, (x, y, z, i) => {
        const h = R.r(34, 58),
          ry = Math.atan2(mid[0] - x, mid[2] - z) + R.r(-0.4, 0.4),
          v = 1.2 + (i % 3) * 0.5,
          fx = Math.sin(ry),
          fz = Math.cos(ry);
        world.works.add(
          "mast",
          (m) => m.set(K.stripesZ(0xffffff, 0xe8402f, 3)).at(0, 0.5, 0, () => m.cyl(0.7, 1, 10, { cap: false })),
          (M) => {
            M.makeScale(1, h, 1);
            M.setPosition(x, world.base, z);
          },
          { always: true },
        );
        world.works.add(`mill${i % 3}`, (m) => {
          for (let k = 0; k < 6; k += 1)
            m.set(K.plain(L.a[(k + i) % 6], 0.35)).at(0, 0, 0, () => {
              flap(m, [0, 0, 0], [12, 0, 0], [8.4, 6.4, 3]);
              flap(m, [0, 0, 0], [8.4, 6.4, 3], [0, 2, 3]);
            }, { rz: (k / 6) * TAU });
          m.set(K.gold).at(0, 0, 3, () => m.ball(1.4, 14));
        }, (M, t) => {
          M.makeRotationY(ry).multiply(T.makeRotationZ(-t * v));
          M.setPosition(x + fx * 1.4, world.base + h, z + fz * 1.4);
        }, { b: [x, world.base + h, z, 15] });
      });
      put({ count: 6, r: 6, near: 2, far: 30, over: 16 }, (x, y, z, i) => {
        const c = L.a[(i * 2 + 1) % 6], c2 = L.a[(i * 2 + 4) % 6];
        world.works.add(`kite${i}`, (m) => {
          m.set(K.plain(c, 0.6)).cut([[0, -5], [3, 1], [0, 3.6], [-3, 1]], 0.12);
          m.set(K.plain(c2, 0.6)).at(0, 0, 0.04, () => {
            m.cut([[0, -5], [3, 1], [0, 1]], 0.12);
            m.cut([[0, 1], [0, 3.6], [-3, 1]], 0.12);
          });
          const tail = [];
          for (let k = 0; k <= 10; k += 1) tail.push([Math.sin(k * 0.9) * 0.9, -5 - k * 1.1, -k * 0.35]);
          m.set(K.plain(0xffffff)).tube(tail, 0.07, 5);
          tail.forEach((p, k) => {
            if (k % 2)
              m.set(K.plain(L.a[k % 5], 0.6)).at(
                ...p, () => m.cut([[-0.9, -0.4], [0, -0.06], [0.9, -0.4], [0.9, 0.4], [0, 0.06], [-0.9, 0.4]], 0.08),
              );
          });
        }, (M, t) => {
          M.makeRotationY(1 + i + Math.sin(t * 0.3 + i) * 0.4).multiply(T.makeRotationZ(Math.sin(t * 0.9 + i) * 0.34))
            .multiply(T.makeRotationX(-0.5));
          M.setPosition(
            x + Math.sin(t * 0.37 + i) * 7, y + 22 + Math.sin(t * 0.61 + i * 2) * 4, z + Math.cos(t * 0.29 + i) * 6,
          );
        }, { b: [x, y + 20, z, 34] });
      });
      put(
        { count: 9, r: 3, near: 2, far: 34, over: 13 },
        (x, y, z, i) =>
          winged(
            world, "gull", { body: gullBody, wing: gullWing, beat: 4, lift: 0.34, rest: 0.1, s: 1.2 },
            wheeling(x, y + 17 + (i % 3) * 4, z, 14 + (i % 3) * 5, (i % 2 ? 1 : -1) * 0.36, i), {
              b: [x, y + 14, z, 40],
            },
          ),
      );
      put(
        { count: 7, r: 5, near: 4, far: 40 },
        (x, y, z, i) =>
          world.works.add("beachball", (m) => beachball(m, 4.4, L), (M, t) => {
            const u = (((t / beat / 2 + i * 0.5) % 1) + 1) % 1, h = 4 * u * (1 - u);
            M.makeRotationY(i).multiply(T.makeRotationX(t * 1.3 + i));
            M.setPosition(x, world.base + 4.2 + h * (15 + (i % 3) * 4), z);
          }, { b: [x, world.base + 10, z, 22] }),
      );
    },
  },

  kaleido: {
    sea: "mosaic",
    isle(m, r, deep, R, L) {
      // A stack of six-sided pieces, no two the same.
      for (let y = 0, k = 0; y < deep; k += 1) {
        const h = R.r(3.4, 8), q = r * R.r(0.84, 1), c = L.a[(k * 5 + R.int(0, 1)) % 6];
        m.at(0, -y - h, 0, () => {
          m.set(k % 3 === 2 ? K.metal(0xfff0c8, 0.1) : K.glass(c)).lathe([
            [q * 0.9, 0], [q, 0.4], [q, h - 0.4], [q * 0.9, h], [0, h],
          ], 6);
          m.set(L.metal).at(0, h, 0, () => m.torus(q * 0.92, 0.12, 6, 5));
        }, { ry: k * 0.26 });
        y += h;
      }
      const pick = R.int(0, 5);
      if (pick === 0) {
        for (let i = 0; i < 7; i += 1) {
          const a = i * 2.4, u = i ? 0.46 : 0;
          m.at(
            Math.sin(a) * r * u, -0.2, Math.cos(a) * r * u,
            () => crystal(m, R.r(0.5, 0.95), i ? R.r(2, 4.4) : R.r(5, 7.5), R.pick(L.a)), {
              rx: Math.cos(a) * u * 0.9,
              rz: -Math.sin(a) * u * 0.9,
            },
          );
        }
      } else if (pick === 1) {
        m.at(0, 2.7, 0, () => brilliant(m, r * 0.5, R.pick(L.a)));
        m.set(L.metal);
        for (let i = 0; i < 6; i += 1) {
          const a = (i / 6) * TAU;
          m.tube(
            [
              [Math.sin(a) * r * 0.2, 0, Math.cos(a) * r * 0.2], [Math.sin(a) * r * 0.42, 1.6, Math.cos(a) * r * 0.42],
              [Math.sin(a) * r * 0.53, 2.9, Math.cos(a) * r * 0.53],
            ],
            0.11, 6,
          );
        }
      } else if (pick === 2) {
        for (const [x, y, z, q] of [
          [-0.32, 0.3, 0.1, 0.3], [0.32, 0.24, 0.24, 0.24], [0.06, 0.2, -0.42, 0.2], [0.02, 0.74, -0.02, 0.23],
        ])
          m.set(K.metal(0xf4f0ff, 0.04)).at(x * r, y * r, z * r, () => m.ball(q * r, 20));
      } else if (pick === 3) {
        m.set(K.glass(0xffffff)).at(0, 1.9, 0, () => m.cyl(1.9, r * 1.1, 3, { b: 0.02 }), { rx: HALF });
        for (let i = 0; i < 6; i += 1)
          m.set(K.glow([0xff3040, 0xff9a20, 0xffe020, 0x30e060, 0x30a0ff, 0xa040ff][i], 1.6)).at(
            1.4 + 1.7, 2.6 - i * 0.24, 0, () => m.box(3.4, 0.17, 0.5, { b: 0.02 }), { rz: 0.1 - i * 0.07 },
          );
      } else if (pick === 4) {
        const h = R.r(5, 7);
        m.set(L.metal).at(0, h / 2, 0, () => m.cyl(0.12, h, 8));
        for (let i = 0; i < 6; i += 1) {
          const q = 0.95 - i * 0.1;
          m.set(i % 2 ? K.glass(L.a[i]) : K.lacquer(L.a[i])).at(
            0, 0.7 + i * h * 0.15, 0, () => m.ball(q, 14, { sy: 0.7 }),
          );
        }
      } else m.at(0, r * 0.66, 0, () => {
          m.set(L.metal).torus(r * 0.6, 0.16, 40, 7);
          for (const rx of [0, Math.PI]) {
            m.at(0, 0, 0, () => m.pie(r * 0.58, 12, L.a.map((c) => K.glow(c, 1.1)), { lift: 0.06, r0: r * 0.26 }), {
              rx,
            });
            m.at(0, 0, 0, () => m.pie(r * 0.25, 6, L.a.map((_, i) => K.glow(L.a[(i + 3) % 6], 1.3)), { lift: 0.06 }), {
              rx,
            });
          }
          m.torus(r * 0.255, 0.1, 24, 6);
        }, { rx: HALF, ry: R.r(-0.5, 0.5) });
    },
    giants: [
      (m, R, L) => {
        for (let i = 0; i < 9; i += 1) {
          const a = i * 2.4, u = i ? 9 + (i % 3) * 3 : 0;
          m.at(
            Math.sin(a) * u, -1, Math.cos(a) * u,
            () => crystal(m, R.r(4, 7), i ? R.r(24, 56) : R.r(66, 90), L.a[(i * 5) % 6]), {
              rx: Math.cos(a) * u * 0.02,
              rz: -Math.sin(a) * u * 0.02,
            },
          );
        }
      },
      (m, R, L) => {
        m.set(L.metal).at(0, 3, 0, () => m.lathe([[16, -3], [16, -1], [6, 1], [4, 6]], 6));
        m.at(0, 33, 0, () => rosette(m, 27, L, R.int(0, 5)), { rx: HALF });
      },
      (m, R, L) => {
        const c = R.pick(L.a);
        m.set(K.metal(0xfff0c8, 0.1)).lathe([[13, 0], [13, 5], [9, 7]], 4);
        m.set(K.glass(c)).lathe([[9, 7], [6, 62], [0, 72]], 4);
        m.set(K.metal(0xfff0c8, 0.1));
        for (const y of [20, 34, 48]) m.at(0, y, 0, () => m.torus(9 - (y - 7) * 0.055, 0.7, 4, 6));
      },
      (m, R, L) => {
        for (
          const [x, y, z, q, k] of [[-12, 13, 0, 13, 0], [14, 11, 4, 11, 2], [1, 10, -17, 10, 4], [1, 31, -1, 11, 1]]
        )
          if (k % 2) m.set(K.metal(0xf4f0ff, 0.04)).at(x, y, z, () => m.ball(q, 30));
          else m.at(x, y, z, () => brilliant(m, q * 1.1, L.a[k]), { rx: 0.4, rz: 0.3 });
      },
    ],
    more(world, R, L, put) {
      const { beat } = world.course, mid = world.middle;
      put({ count: 5, r: 20, near: 10, far: 50, giant: true }, (x, y, z, i) => {
        const ry = Math.atan2(mid[0] - x, mid[2] - z),
          h = world.base + 22 + (i % 3) * 16 + world.tall * 0.25,
          q = 15 + (i % 2) * 5;
        for (const k of [0, 1])
          world.works.add(`rose${k}`, (m) => rosette(m, k ? 8 : 20, L, k * 3), (M, t) => {
            const n = t / beat,
              turn = (Math.floor(n) + Math.min(1, (n - Math.floor(n)) * 3) ** 2) * (TAU / 24) * (k ? -2 : 1),
              s = q / 20;
            M.makeRotationY(ry).multiply(T.makeTranslation(0, 0, k * 1.6 * s)).multiply(T.makeRotationZ(turn)).multiply(
              T.makeRotationX(HALF),
            ).multiply(T.makeScale(s, s, s));
            M.elements[12] += x;
            M.elements[13] += h;
            M.elements[14] += z;
          }, { always: true });
      });
      put({ count: 20, r: 2.4, near: 1, far: 28, over: 11 }, (x, y, z, i) => {
        const c = i % 6, s = 0.8 + (i % 4) * 0.35;
        world.works.add(`gem${c}`, (m) => brilliant(m, 1.5, L.a[c]), (M, t) => {
          M.makeRotationY(t * 0.7 + i).multiply(T.makeRotationX(t * 0.5 + i * 2)).multiply(T.makeScale(s, s, s));
          M.setPosition(x, y + 9 + (i % 5) * 2 + Math.sin(t * 0.8 + i) * 1.4, z);
        }, { b: [x, y + 10, z, 14] });
      });
      put({ count: 7, r: 3, near: 2, far: 26, over: 13 }, (x, y, z, i) =>
        world.works.add("prism", (m) => {
          m.set(K.glass(0xffffff)).cyl(1.8, 9, 3, { b: 0.02 });
          m.set(L.metal);
          for (const k of [1, -1]) m.at(0, k * 4.6, 0, () => m.cyl(1.2, 0.4, 3));
          m.at(0, 24, 0, () => m.cyl(0.04, 38, 4));
        }, (M, t) => {
          M.makeRotationY(t * 0.6 + i);
          M.setPosition(x, y + 15, z);
        }, { b: [x, y + 20, z, 40] }));
    },
  },

  bottle: {
    sea: "ocean",
    isle(m, r, deep, R, L) {
      const pick = R.int(0, 7), rocky = pick === 2 || pick === 5 || pick === 6;
      if (rocky)
        hill(m, r, deep, R, K.stone(0x6a7470, 0x46504e), pick === 5 ? K.stone(0xf0dcaa, 0xd4b878) : K.felt(0x5f8f4e));
      else for (let y = 0; y < deep;) {
          const h = R.r(4.6, 5.6);
          m.at(R.r(-0.06, 0.06) * r, -y, R.r(-0.06, 0.06) * r, () => barrel(m, r * R.r(0.84, 0.94), h));
          y += h;
        }
      if (pick === 0) m.at(0, 0, 0, () => chest(m, r * 0.27, L), { ry: R.r(0, 6) });
      else if (pick === 1) m.at(0, r * 0.2, 0, () => ship(m, r * 0.16, L, R.pick(L.a)), { ry: R.r(0, 6) });
      else if (pick === 2) m.at(0, 0.1, 0, () => lighthouse(m, R.r(8, 11), R.pick([0xc8402e, 0x2a7a86])));
      else if (pick === 3) {
        m.set(L.wood).at(0, 1.6, 0, () => m.cyl(0.24, 3.2, 10));
        m.at(0, 3, 0.3, () => {
          m.set(L.wood).torus(1.5, 0.17, 28, 7);
          for (let i = 0; i < 4; i += 1) { m.at(0, 0, 0, () => m.cyl(0.1, 4.2, 7), { rz: HALF, ry: i * 0.785 }); }
          m.set(L.metal).cyl(0.4, 0.5, 14);
        }, { rx: HALF });
        m.at(r * 0.56, 0.1, -r * 0.3, () => anchor(m, 0.62, K.iron), { rz: 0.4, ry: 0.6 });
      } else if (pick === 4)
        m.at(0, 0, 0, () => {
          m.set(L.wood).at(
            0, 0.7, -0.5,
            () => m.cut([[-1.7, -0.6], [1.7, -0.6], [1.7, 0.1], [0.4, 0.4], [-0.6, 0.8], [-1.7, 0.8]], 1.9), {
              ry: HALF,
            },
          );
          m.set(K.iron);
          m.at(
            0, 1.5, 0.3,
            () => m.lathe([[0.62, -1.9], [0.66, -1.5], [0.5, 1.6], [0.62, 1.7], [0.62, 2], [0.36, 2], [0.34, 1.2]], 18),
            { rx: HALF - 0.12 },
          );
          for (const k of [1, -1])
            for (const z of [-1.2, 0.9]) m.at(k * 1.05, 0.42, z, () => m.cyl(0.44, 0.24, 14), { rz: HALF });
          for (const [x, y, z] of [[1.9, 0.4, 1], [2.3, 0.4, 0.3], [2.7, 0.4, 1], [2.3, 1, 0.8]])
            m.at(x, y, z, () => m.ball(0.4, 12));
        }, { ry: R.r(0, 6), s: r * 0.24 });
      else if (pick === 5) {
        m.at(-r * 0.2, 0.2, 0, () => palm(m, R.r(6, 8.6), R), { ry: R.r(0, 6) });
        if (R.chance(0.6)) m.at(r * 0.4, 0.3, r * 0.3, () => chest(m, r * 0.13, L), { ry: 1 });
      } else if (pick === 6) {
        m.set(L.wood).at(0, 4, 0, () => m.cyl(0.16, 8, 8));
        m.set(K.felt(0x1c1a20));
        const rows = [];
        for (let i = 0; i <= 3; i += 1)
          rows.push(
            Array.from(
              { length: 8 }, (_, j) => [0.1 + j * 0.55, 7.6 - i * 0.85, Math.sin(j * 0.9 + i * 0.2) * 0.12 * j],
            ),
          );
        sheet(m, rows);
        m.set(K.inked(0x1c1a20, 0xf4ecd8, 0.95));
        for (const k of [1, -1]) m.at(2, 6.3, k * 0.34, () => m.stamp(0.95, PIC.smile), { rx: k * HALF });
      } else {
        m.at(0, 1.4, 0, () => {
          m.set(K.glass(0x9fe0c8)).at(
            0, 0, 0, () => m.lathe([[1.4, -2.6], [1.5, -2.3], [1.5, 1], [0.5, 1.9], [0.5, 3]], 20), { rx: HALF },
          );
          m.set(K.wood(0xd0a068)).at(0, 0, 3.2, () => m.cyl(0.46, 0.9, 14), { rx: HALF });
          m.set(L.wood);
          for (const k of [1.6, -1.4]) m.at(0, -1, k, () => m.box(2.8, 1, 0.5));
        }, { ry: R.r(0, 6), s: r * 0.24 });
      }
    },
    giants: [
      (m, R) => {
        m.set(K.stone(0x6a7470, 0x46504e)).lathe([[25, -2], [20, 6], [10, 12], [0, 13]], 11);
        m.at(0, 10, 0, () => lighthouse(m, 66, R.pick([0xc8402e, 0x2a7a86])));
      },
      (m, R) => {
        for (let i = 0; i < 6; i += 1) {
          const a = i * 1.9, u = i ? 13 : 0, h = i ? R.r(16, 38) : R.r(46, 62), q = i ? R.r(6, 10) : 12;
          m.set(K.stone(i % 2 ? 0x5f6a68 : 0x76807a, 0x3f4a48)).at(
            Math.sin(a) * u, 0, Math.cos(a) * u,
            () => m.lathe([[q * 1.3, -2], [q, h * 0.2], [q * 0.66, h * 0.62], [q * 0.4, h * 0.94], [0, h]], 7), {
              ry: i,
              rz: R.r(-0.1, 0.1),
            },
          );
        }
      },
      (m, R, L) => {
        m.set(K.stone(0x6a7470, 0x46504e)).lathe([[24, -2], [18, 5], [0, 9]], 10);
        m.at(0, 6, 0, () => anchor(m, 10, K.metal(0x5a6462, 0.5)), { rz: 0.3, rx: -0.16 });
        m.set(K.rope()).tube([[10, 58, 4], [18, 40, 12], [22, 16, 6], [14, 5, 16], [-6, 5, 18]], 1, 8);
      },
      (m, R) => {
        m.set(K.stone(0xf0dcaa, 0xd4b878)).lathe([[36, -1], [28, 3], [14, 7], [0, 8]], 22);
        for (const [x, z, h, ry] of [[-6, 0, 50, 2.4], [8, 6, 40, 0.3], [4, -10, 58, 4.4]])
          m.at(x, 5, z, () => palm(m, h, R), { ry });
      },
    ],
    more(world, R, L, put) {
      // The serpent. It has been following the ships since the bottle was corked.
      const way = circuit(world, 34, world.base - 3, [[7, 11, 0]]),
        n = 34,
        step = 7.4 / way.rx,
        v = 13 / way.rx,
        green = 0x2f9a7a;
      for (let i = 1; i < n; i += 1) {
        const u = i / n, s = i < 4 ? 0.7 + i * 0.1 : 1 - (u ** 3) * 0.86;
        world.works.add("coil", (m) => {
          m.set(K.stripesZ(green, 0x237a68, 1.6, 0.3)).at(0, 0, 0, () => m.ball(5, 14), { sz: 1.2 });
          m.set(K.plain(0xf0b84a, 0.4)).at(0, 4.4, 0, () => m.cut([[-2, 0], [2, 0], [0, 3.4]], 0.5), { ry: HALF });
        }, (M, t) => {
          way.pose(M, t * v - i * step);
          M.multiply(T.makeScale(s, s, s));
        }, { always: true });
      }
      world.works.add("serpent", (m) => {
        m.set(K.plain(green, 0.3)).at(0, 2, 2, () => m.ball(5.4, 20, { sy: 0.86 }), { sz: 1.5 });
        m.at(0, 0.6, 9, () => m.box(6.4, 3.4, 7, { b: 1.5 }));
        m.set(K.plain(0xf4e6c0, 0.5)).at(0, -1.4, 8.4, () => m.box(5.6, 1.4, 6.6, { b: 0.6 }));
        for (const k of [1, -1]) {
          m.set(K.plain(0xffffff, 0.15)).at(k * 3, 5.6, 5, () => m.ball(1.7, 14));
          m.set(K.plain(0x15141c, 0.1)).at(k * 3.5, 5.8, 6.2, () => m.ball(0.85, 10));
          m.set(K.plain(0xf0b84a, 0.4)).at(k * 2.2, 6.2, 0, () => m.lathe(cone(0.9, 4.4), 10), {
            rx: -0.5,
            rz: -k * 0.4,
          });
          m.at(k * 5, 2, -1, () => m.cut([[-2, -1.6], [2.6, 0], [-2, 3]], 0.4), { ry: k > 0 ? 0.5 : Math.PI - 0.5 });
          m.set(K.plain(0x123c34, 0.6)).at(k * 1.3, 2.3, 12.2, () => m.ball(0.5, 8));
        }
      }, (M, t) => {
        way.pose(M, t * v, 1);
        M.multiply(T.makeRotationX(Math.sin(t * 0.8) * 0.1));
      }, { always: true });
      put({ count: 4, r: 26, near: 12, far: 60, giant: true }, (x, y, z, i) => {
        const ry = R.r(0, 6), s = 5 + (i % 2) * 1.6;
        world.works.add(`galleon${i % 2}`, (m) => ship(m, 1, L, L.a[i % 2 ? 1 : 0]), (M, t) => {
          M.makeRotationY(ry + Math.sin(t * 0.12 + i) * 0.2).multiply(T.makeRotationZ(Math.sin(t * 0.9 + i) * 0.1))
            .multiply(T.makeRotationX(Math.sin(t * 0.7 + i * 2) * 0.07)).multiply(T.makeScale(s, s, s));
          M.setPosition(
            x + Math.sin(t * 0.1 + i) * 8, world.base + 1.4 + Math.sin(t * 0.8 + i) * 1.3,
            z + Math.cos(t * 0.1 + i) * 8,
          );
        }, { always: true });
      });
      put(
        { count: 12, r: 3, near: 1, far: 30, over: 13 },
        (x, y, z, i) =>
          winged(
            world, "gull", { body: gullBody, wing: gullWing, beat: 4, lift: 0.34, rest: 0.1, s: 1.1 },
            wheeling(x, y + 14 + (i % 4) * 3, z, 12 + (i % 3) * 5, (i % 2 ? 1 : -1) * 0.38, i), {
              b: [x, y + 14, z, 40],
            },
          ),
      );
      put({ count: 9, r: 3, near: 3, far: 30 }, (x, y, z, i) =>
        world.works.add(`buoy${i % 2}`, (m) => {
          m.set(K.stripesZ([0xc8402e, 0x2a7a86][i % 2], 0xffffff, 1.4)).lathe([
            [2.2, -1.6], [2.6, 0], [0.6, 4], [0.6, 4.6],
          ], 18);
          m.set(L.metal).at(0, 5.2, 0, () => m.ball(0.8, 12));
        }, (M, t) => {
          M.makeRotationZ(Math.sin(t * 1.1 + i) * 0.22).multiply(T.makeRotationX(Math.sin(t * 0.9 + i * 2) * 0.2));
          M.setPosition(x, world.base + 0.6 + Math.sin(t * 0.9 + i) * 0.7, z);
        }, { b: [x, world.base, z, 9] }));
    },
  },
};
