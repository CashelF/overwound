// Which room wears what. The course is made of the same few kinds of platform wherever it is, but
// a peg is a poker chip on the Games Table and a jam tart in the Sweet Shop. Only the looks
// change: what is solid is settled in course.js. Anything not listed here keeps its own clothes,
// which are in pieces.js and contraptions.js.

import * as K from "../render/mold.js";
import { PIC } from "../render/paint.js";
import { SKINS2 } from "./contraptions.js";
import { CRATES as C, calm, card, daisy, hue, mark, ring, wet } from "./crates.js";
import { CREAM, INK, disc, slab } from "./pieces.js";
import { ROUNDS as R } from "./discs.js";

// What is on the middle of the resting places, a different one each time.
const EMBLEMS = {
  bench: [PIC.cog, PIC.key, PIC.star],
  musicbox: [PIC.note, PIC.heart, PIC.key],
  clocktower: [PIC.roman, PIC.moon, PIC.cog],
  nursery: [PIC.paw, PIC.duck, PIC.sun],
  snowglobe: [PIC.flake, PIC.star, PIC.heart],
  carousel: [PIC.crown, PIC.star, PIC.heart],
  tinmoon: [PIC.moon, PIC.star, PIC.bolt],
  paintshop: [PIC.flower, PIC.sun, PIC.star],
  foundry: [PIC.bolt, PIC.cog, PIC.gauge],
  bathtub: [PIC.duck, PIC.shell, PIC.anchor],
  railway: [PIC.sun, PIC.cog, PIC.leaf],
  theatre: [PIC.mask, PIC.crown, PIC.moon],
  sweets: [PIC.cake, PIC.heart, PIC.star],
  arcade: [PIC.ask, PIC.skull, PIC.bolt],
  breakfast: [PIC.sun, PIC.crown, PIC.smile],
  goldfish: [PIC.fish, PIC.shell, PIC.flower],
  sewing: [PIC.flower, PIC.heart, PIC.spiral],
  games: [PIC.spade, PIC.club, PIC.diamond, PIC.heart],
  ghosttrain: [PIC.skull, PIC.web, PIC.moon],
  popup: [PIC.star, PIC.sun, PIC.heart],
  greenhouse: [PIC.leaf, PIC.flower, PIC.sun],
  sandpit: [PIC.shell, PIC.sun, PIC.fish],
  kaleido: [PIC.spiral, PIC.diamond, PIC.flower],
  bottle: [PIC.anchor, PIC.fish, PIC.star],
};

// ---- the resting places ------------------------------------------------------------------
// Round or square, with the same medal in the middle. `trimmings` go round the edge.

const round = (s) => s.shape === 1;
// So many places evenly round the edge, `d` further out: `fn` draws one, facing outwards.
function edge(m, s, n, d, y, fn) {
  if (round(s)) {
    ring(m, n, s.hx + d, y, fn);
    return;
  }
  for (let i = 0; i < n; i += 1) {
    const u = ((i + 0.5) / n) * 4, e = Math.floor(u), f = (u - e) * 2 - 1;
    m.at(0, 0, 0, () => m.at(f * ((e % 2 ? s.hz : s.hx) + Math.min(0, d)), y, (e % 2 ? s.hx : s.hz) + d, () => fn(i)), {
      ry: (e * Math.PI) / 2,
    });
  }
}
// A band all the way round.
const band = (m, s, d, y, h) =>
  m.at(0, y, 0, () => (round(s)
    ? m.cyl(s.hx + d, h, 40, { b: Math.min(0.05, h * 0.3) })
    : m.box((s.hx + d) * 2, h, (s.hz + d) * 2, { b: Math.min(0.05, h * 0.3) })));
const deck = (look, trimmings, medal = {}) => (m, s, L) => {
  const o = { edge: 0.26, ...(look ? look(L, s) : {}) };
  if (round(s)) disc(m, L, s.hx, s.hy * 2, o);
  else slab(m, L, s.hx * 2, s.hy * 2, s.hz * 2, o);
  trimmings(m, s, L);
  const r = Math.min(s.hx, s.hz) * 0.56, list = EMBLEMS[L.id], ground = medal.ground || L.hex.a[s.leg % L.hex.a.length];
  // Cream does not show up on yellow.
  const ink = medal.ink || (K.light(ground) > 0.67 ? K.darker(ground, 0.62) : CREAM);
  m.set(L.trim).at(0, s.hy + 0.02, 0, () => m.cyl(r, 0.03, 34, { b: 0.01 }));
  m.set(K.inked(ground, ink));
  mark(m, r - 0.13, s.hy + 0.028, list[s.leg % list.length]);
};

const DECKS = {
  bench: deck(null, (m, s, L) => {
    m.set(L.metal);
    edge(m, s, 8, -0.44, s.hy, () => m.lathe([[0.12, -0.02], [0.12, 0.02], [0.07, 0.06], [0, 0.07]], 8));
  }),
  musicbox: deck(() => ({}), (m, s, L) => {
    m.set(L.gold);
    edge(
      m, s, 14, 0.02, -0.02, () => m.lathe([[0.1, -0.42], [0.08, -0.14], [0.045, -0.02], [0.09, 0.08], [0, 0.17]], 8),
    );
    edge(m, s, 14, -0.52, s.hy + 0.02, () => m.ball(0.07, 7, { sy: 0.6 }));
  }),
  clocktower: deck(null, (m, s, L) => {
    m.set(L.gold);
    edge(m, s, 26, 0.05, -0.1, () => m.box(0.34, 0.42, 0.26, { b: 0.05 }));
    m.set(L.body);
    edge(m, s, 12, -0.58, s.hy + 0.014, () => m.box(0.12, 0.024, 0.46, { b: 0.006 }));
  }),
  nursery: deck(
    (L, s) => ({ body: K.plain(calm(L, s.leg), 0.26), top: K.plain(K.lighter(calm(L, s.leg), 0.55), 0.35) }),
    (m, s, L) => {
      m.set(K.plain(K.lighter(calm(L, s.leg), 0.2), 0.26));
      edge(m, s, 18, -0.55, s.hy + 0.03, () => m.cyl(0.21, 0.13, 12, { b: 0.035 }));
    },
  ),
  snowglobe: deck(null, (m, s, L) => {
    m.set(L.trim);
    edge(m, s, 22, -0.03, s.hy - 0.24, (i) => m.ball(0.3 + (i % 3) * 0.06, 8, { sy: 0.66 }));
    m.set(K.glass(0xc4e4ff));
    edge(m, s, 20, 0.06, s.hy - 0.36, (i) => m.lathe([[0, -0.34 - ((i * 5) % 4) * 0.16], [0.085, 0]], 6));
  }),
  carousel: deck((L, s) => ({ body: K.lacquer(calm(L, s.leg)), trim: L.gold }), (m, s, L) => {
    m.set(L.gold);
    edge(m, s, 14, -0.06, -0.12, () => m.cut(K.star(5, 0.24), 0.07, { b: 0.015 }));
    m.set(K.bulb(0xffd98a, 3.2));
    edge(m, s, 22, 0.03, s.hy - 0.12, (i) => {
      m.off = (i % 8) * 10;
      m.ball(0.1, 8);
    });
    m.off = 0;
  }),
  tinmoon: deck(null, (m, s, L) => {
    edge(
      m, s, 20, -0.5, s.hy + 0.014,
      (i) => m.set(i % 2 ? K.plain(INK, 0.5) : K.plain(0xf2c12e, 0.4)).box(0.62, 0.024, 0.26, { b: 0.006 }),
    );
    m.set(K.glow(0x8af0ff, 2));
    edge(m, s, 8, 0.02, s.hy - 0.13, () => m.ball(0.12, 8));
    m.set(L.metal);
    edge(m, s, 8, -0.12, -0.35, () => m.box(0.24, 0.5, 0.24, { b: 0.05 }));
  }),
  paintshop: deck(() => ({ body: K.porcelain(0xf2f2f2), trim: K.porcelain(0xffffff) }), (m, s, L) => {
    edge(
      m, s, 9, -0.62, s.hy + 0.01, (i) => m.set(wet(hue(L, i + s.leg))).ball(0.34 + (i % 3) * 0.05, 9, { sy: 0.14 }),
    );
    edge(m, s, 16, 0.0, s.hy, (i) => {
      const h = 0.3 + ((i * 7) % 5) * 0.12;
      m.set(wet(hue(L, Math.floor(i / 2) + s.leg))).at(0, -h / 2, 0, () => m.box(0.24, h, 0.1, { b: 0.045 }));
      m.at(0, -h, 0, () => m.ball(0.125, 7));
    });
  }),
  foundry: deck(null, (m, s, L) => {
    m.set(K.glow(0xff7a22, 1.8));
    band(m, s, 0.0, -s.hy + 0.16, 0.12);
    m.set(L.metal2);
    edge(m, s, 16, -0.42, s.hy + 0.01, () => m.ball(0.1, 7, { sy: 0.7 }));
  }),
  bathtub: deck(null, (m, s) => {
    m.set(K.paintOf(0xffffff, { rough: 0.2 }));
    edge(
      m, s, 26, 0.0, -0.22,
      (i) => m.at(0, ((i * 5) % 4) * 0.09 - 0.1, 0, () => m.ball(0.17 + ((i * 7) % 5) * 0.045, 8)),
    );
  }),
  railway: deck((L) => ({ body: L.wood }), (m, s, L) => {
    const q = Math.min(s.hx, s.hz);
    m.set(L.post);
    ring(m, 26, q - 0.62, s.hy + 0.014, () => m.box(0.24, 0.03, 0.72, { b: 0.008 }));
    m.set(L.metal2);
    for (const d of [0.42, 0.82]) m.at(0, s.hy + 0.045, 0, () => m.torus(q - d, 0.04, 44, 5));
  }),
  theatre: deck((L) => ({ body: L.cloth }), (m, s, L) => {
    m.set(L.gold);
    edge(m, s, 44, -0.02, -0.02, () => m.box(0.13, 0.42, 0.06, { b: 0 }));
    band(m, s, 0.0, 0.18, 0.07);
    m.set(K.bulb(0xffe0a0, 2.4));
    edge(m, s, 12, 0.04, s.hy - 0.1, () => m.ball(0.1, 8));
  }),
  sweets: deck(
    (L) => ({ body: L.top, trim: K.plain(K.lighter(0xff5c8a, 0.3), 0.2), top: K.plain(K.lighter(0xff5c8a, 0.4), 0.2) }),
    (m, s, L) => {
      m.set(K.plain(K.lighter(0xff5c8a, 0.3), 0.2));
      edge(m, s, 26, -0.05, s.hy - 0.22, (i) => {
        const h = 0.24 + ((i * 7) % 5) * 0.085;
        m.at(0, -h / 2, 0, () => m.box(0.52, h + 0.2, 0.14, { b: 0.06 }));
      });
      edge(
        m, s, 34, -0.62, s.hy + 0.03,
        (i) =>
          m.set(K.plain(hue(L, i), 0.3)).at(
            0, 0, ((i * 5) % 7 - 3) * 0.09, () => m.box(0.07, 0.06, 0.26, { b: 0.028 }), { ry: i * 1.7 },
          ),
      );
    },
  ),
  arcade: deck(null, (m, s, L) => {
    m.set(K.glow(hue(L, s.leg + 1), 1.5));
    band(m, s, 0.02, -0.05, 0.08);
    edge(
      m, s, 18, -0.52, s.hy + 0.014,
      (i) =>
        m.set(i % 3 ? K.lacquer(hue(L, s.leg + (i % 3))) : K.plain(0xffffff, 0.3)).box(0.42, 0.03, 0.42, { b: 0.008 }),
    );
  }),
  breakfast: deck(
    () => ({ body: K.porcelain(0xf6f1e7), trim: K.porcelain(0xffffff), top: K.porcelain(0xf6f1e7) }), (m, s, L) => {
      const b = 0x3f74c0;
      m.set(K.paintOf(b, { rough: 0.14 }));
      band(m, s, 0.005, s.hy - 0.13, 0.07);
      const q = Math.min(s.hx, s.hz);
      if (round(s)) m.at(0, s.hy + 0.01, 0, () => m.torus(q - 0.32, 0.03, 40, 5));
      m.set(K.inked(0xf6f1e7, [b, L.hex.a[0]][s.leg % 2], 0.14));
      edge(m, s, 12, -0.68, s.hy + 0.002, (i) => m.stamp(0.34, i % 2 ? PIC.leaf : PIC.flower, { seg: 14 }));
    }, { ground: 0xf6f1e7, ink: 0x3f74c0 },
  ),
  goldfish: deck((L) => ({ body: L.top2 }), (m, s, L) => {
    edge(m, s, 16, 0.02, -0.18, (i) => m.set(K.plain(calm(L, i), 0.6)).ball(0.2 + ((i * 5) % 4) * 0.05, 8));
    edge(
      m, s, 10, -0.36, s.hy + 0.01,
      (i) =>
        m.set(K.plain([0xfff4e6, 0xf6c0b0, 0xe8d0f0][i % 3], 0.4)).lathe([
          [0.17, 0], [0.13, 0.06], [0.05, 0.11], [0, 0.12],
        ], 7),
    );
  }),
  sewing: deck((L) => ({ trim: L.wood, body: L.wood }), (m, s, L) => {
    m.set(K.varnish(0xd8a068));
    band(m, s, 0.05, 0.1, 0.3);
    m.set(L.trim);
    edge(m, s, 30, -0.5, s.hy + 0.02, () => m.box(0.36, 0.03, 0.07, { b: 0.012 }));
    m.set(L.metal2).at(s.hx + 0.16, 0.12, 0, () => {
      m.box(0.3, 0.34, 0.5, { b: 0.06 });
      m.at(0.1, 0, 0.4, () => m.cyl(0.13, 0.34, 10), { rx: Math.PI / 2 });
    });
  }),
  games: deck((L, s) => ({
    body: K.lacquer([0x1f7a58, 0x2c4f9a, 0x7a3f8a][s.leg % 3]),
    trim: K.lacquer([0x1f7a58, 0x2c4f9a, 0x7a3f8a][s.leg % 3]),
  }), (m, s) => {
    m.set(K.plain(CREAM, 0.3));
    edge(m, s, 12, -0.03, 0, () => m.box(0.62, s.hy * 2 + 0.01, 0.12, { b: 0.025 }));
    edge(m, s, 12, -0.32, s.hy + 0.004, () => m.box(0.6, 0.03, 0.6, { b: 0.01 }));
  }),
  ghosttrain: deck(null, (m, s, L) => {
    const q = Math.min(s.hx, s.hz);
    m.set(K.inked(L.hex.top, 0x3a2a4a, 0.9));
    mark(m, q - 0.28, s.hy + 0.012, PIC.web);
    m.set(K.metal(0x5a5668, 0.5));
    band(m, s, 0.0, -0.08, 0.2);
    m.set(L.gold);
    edge(m, s, 14, 0.02, -0.08, () => m.ball(0.08, 6));
    m.set(K.felt(0x6a8a3a));
    edge(m, s, 9, -0.06, s.hy - 0.06, (i) => m.ball(0.3 + (i % 3) * 0.08, 7, { sy: 0.3 }));
  }),
  popup: deck(() => ({ edge: 0.5 }), (m, s, L) => {
    const c = calm(L, s.leg);
    edge(
      m, s, 20, -0.12, s.hy - 0.05,
      (i) =>
        m.set(card(i % 2 ? 0xfffaf0 : K.lighter(c, 0.4))).at(
          0, (i % 2) * 0.012, 0, () => m.cyl(0.52, 0.07, 12, { b: 0 }),
        ),
    );
    edge(
      m, s, 20, 0.12, s.hy - 0.2,
      (i) =>
        m.set(card(i % 2 ? c : K.lighter(c, 0.2))).at(0, (i % 2) * 0.012, 0, () => m.cyl(0.52, 0.07, 12, { b: 0 })),
    );
    m.set(card(INK));
    edge(m, s, 26, -0.72, s.hy + 0.014, () => m.box(0.26, 0.014, 0.05, { b: 0 }));
  }),
  greenhouse: deck((L) => ({ top: L.top2 }), (m, s, L) => {
    edge(
      m, s, 34, -0.1, s.hy + 0.05,
      (i) =>
        m.set(K.felt([0x5f9a3e, 0x7cb84a, 0x4f8a44][i % 3])).cut([
          [-0.16, -0.16], [0.16, -0.16], [0.05 * ((i % 3) - 1), 0.2 + (i % 4) * 0.05],
        ], 0.05),
      {},
    );
    edge(m, s, 9, -0.5, s.hy + 0.03, (i) => daisy(m, 0, 0, 0, 0.22, [0xffffff, hue(L, i), 0xffe07a][i % 3]));
  }),
  sandpit: deck(() => ({ body: K.stone(0xeec987, 0xd2a65a) }), (m, s, L) => {
    m.set(K.stone(0xf6d89a, 0xdcb468));
    edge(m, s, 20, 0.02, s.hy - 0.36, () => m.box(0.46, 0.26, 0.2, { b: 0.05 }));
    edge(m, s, 12, -0.4, s.hy + 0.01, (i) => (i % 2
      ? m.set(K.plain([0xfff4e6, 0xf6c0b0][(i >> 1) % 2], 0.4)).lathe([
        [0.18, 0], [0.13, 0.06], [0.05, 0.11], [0, 0.12],
      ], 7)
      : m.set(K.plain(calm(L, i), 0.5)).ball(0.13, 7, { sy: 0.5 })));
  }),
  kaleido: deck(null, (m, s, L) => {
    const q = Math.min(s.hx, s.hz) - 0.28;
    m.at(0, s.hy, 0, () => {
      m.pie(q, 18, [0, 1, 2].map((i) => K.plain(K.lighter(hue(L, s.leg + i), 0.12), 0.06)), {
        r0: q * 0.78,
        lift: 0.014,
        seg: 2,
      });
      m.pie(q * 0.78, 18, [0, 1].map((i) => K.plain(K.lighter(hue(L, s.leg + 3 + i), 0.28), 0.06)), {
        lift: 0.014,
        seg: 2,
      });
    });
    m.set(L.trim).at(0, s.hy + 0.01, 0, () => m.torus(q * 0.78, 0.035, 36, 5));
    edge(m, s, 12, 0.0, -0.15, (i) => m.set(K.glass(hue(L, i))).ball(0.17, 6));
  }),
  bottle: deck(null, (m, s, L) => {
    m.set(L.trim);
    if (round(s)) { for (const h of [s.hy - 0.08, -0.16]) m.at(0, h, 0, () => m.torus(s.hx, 0.11, 40, 7)); }
    else for (const h of [s.hy - 0.08, -0.16]) {
        for (const k of [1, -1]) {
          m.tube([[-s.hx, h, k * s.hz], [s.hx, h, k * s.hz]], 0.11, 7);
          m.tube([[k * s.hx, h, -s.hz], [k * s.hx, h, s.hz]], 0.11, 7);
        }
      }
    m.set(L.wood);
    edge(
      m, s, 12, 0.12, 0.05,
      () => m.lathe([[0, -0.42], [0.07, -0.38], [0.06, 0], [0.1, 0.05], [0.1, 0.2], [0.05, 0.3], [0, 0.32]], 8),
    );
  }),
};

// ---- what holds a dome up ------------------------------------------------------------------

const stem = (paint, profile) => (m, s, L) => {
  const r = s.hx;
  m.set(typeof paint === "function" ? paint(L, s) : paint).at(
    0, -s.hy - 0.1, 0, () => m.lathe(profile.map(([q, y]) => [q > 0.05 ? r * q : q * 2.4, y]), 20),
  );
};

const pole = stem((L) => L.metal2, [[0.045, -16], [0.045, 0.3]]);
const turned = stem((L) => L.wood, [
  [0.3, -15], [0.24, -9], [0.3, -6], [0.14, -5.6], [0.18, -3], [0.12, -1.6], [0.26, -1], [0.16, -0.6], [0.3, 0],
]);

// ---- and who wears what ----------------------------------------------------------------------

const either = (a, b) => (m, s, L) => (s.id % 2 ? a : b)(m, s, L);
const boxes = (step, block = step, book = block) => ({ stair: step, raft: step, block, book });
const planks = (wide, narrow = wide) => ({ ruler: wide, pencil: narrow });

export const COSTUMES = {
  bench: { glider: R.dart, mushroom: R.gong, mushroomBase: pole },
  musicbox: {
    ...boxes(C.jewelbox),
    book: undefined,
    ...planks(C.inlay),
    spool: R.powder,
    peg: R.brooch,
    mushroom: R.puff,
    mushroomBase: stem((L) => L.gold, [[0.2, -14], [0.12, -4], [0.24, -1], [0.1, -0.7], [0.34, 0]]),
    log: R.cylinder,
  },
  clocktower: {
    ...boxes(C.ashlar),
    ...planks(C.clockhand),
    spool: R.weight,
    peg: R.cogpeg,
    mushroom: R.gong,
    mushroomBase: turned,
    log: R.cylinder,
    glider: R.ornithopter,
  },
  nursery: {
    stair: C.brick,
    raft: C.brick,
    pencil: C.crayon,
    spool: R.rings,
    peg: R.hoopla,
    glider: R.biplane,
    log: R.waxcrayon,
  },
  snowglobe: { ...boxes(C.gift), ...planks(C.ski), spool: R.snowstump, peg: R.slice, glider: R.sleigh, log: R.bark },
  carousel: {
    ...boxes(C.podium),
    book: undefined,
    ...planks(C.boardwalk),
    spool: R.tub,
    peg: R.starpeg,
    mushroom: R.parasol,
    mushroomBase: pole,
  },
  tinmoon: {
    ...boxes(C.locker),
    ...planks(C.girder),
    spool: R.fuel,
    peg: R.saucer,
    drum: R.lightdrum,
    mushroom: R.biodome,
    mushroomBase: stem((L) => L.metal, [[0.34, -14], [0.24, -5], [0.4, -0.6], [0.7, 0]]),
    glider: R.ufo,
    log: R.pipe,
    popper: R.thruster,
  },
  paintshop: {
    ...boxes(C.pan, C.pan, C.wells),
    ruler: C.brush,
    spool: R.paintpot,
    peg: R.lid,
    mushroom: R.parasol,
    mushroomBase: pole,
    glider: R.palette,
    log: R.roller,
  },
  foundry: {
    ...boxes(C.ingot),
    ...planks(C.girder),
    spool: R.steeldrum,
    peg: R.flange,
    drum: R.tyre,
    mushroom: R.gong,
    mushroomBase: stem((L) => L.body, [[0.3, -14], [0.22, -6], [0.22, 0]]),
    glider: R.burner,
    log: R.pipe,
    popper: R.thruster,
  },
  bathtub: {
    ...boxes(C.soap, C.soap, C.towels),
    ...planks(C.toothbrush),
    spool: R.rolltowel,
    peg: R.plug,
    drum: R.float,
    mushroom: R.showercap,
    mushroomBase: stem((L) => L.metal, [[0.2, -14], [0.16, -4], [0.24, -0.6], [0.5, 0]]),
    glider: R.lilo,
    log: R.bolster,
  },
  railway: {
    ...boxes(either(C.bale, C.crate), C.crate, C.suitcase),
    ...planks(C.rails),
    spool: R.churn,
    peg: R.hub,
    glider: R.blanket,
    log: R.bark,
    popper: R.spout,
  },
  theatre: {
    ...boxes(C.trunk),
    book: undefined,
    ...planks(C.batten),
    spool: R.tophat,
    peg: R.footlight,
    mushroom: R.parasol,
    mushroomBase: pole,
    glider: R.cloud,
  },
  sweets: {
    ...boxes(C.cake),
    ...planks(C.chocolate),
    spool: R.macarons,
    peg: R.tart,
    drum: R.jelly,
    mushroom: R.cupcake,
    mushroomBase: stem(K.porcelain(0xffffff), [[0.4, -14], [0.14, -5], [0.12, -1.4], [0.7, -0.5], [0.74, -0.42]]),
    glider: R.wafer,
    log: R.swissroll,
  },
  arcade: {
    ...boxes(C.prize, C.prize, C.cartridge),
    ...planks(C.neon),
    spool: R.coins,
    peg: R.coin,
    drum: R.pushbutton,
    mushroom: R.pixelcap,
    mushroomBase: (m, s, L) =>
      m.set(K.plain(0xe8e0ff, 0.4)).at(0, -s.hy - 7, 0, () => m.box(s.hx * 0.62, 14, s.hx * 0.62, { b: 0.04 })),
    glider: R.starship,
    log: R.neonroll,
  },
  breakfast: {
    ...boxes(C.toast, C.sugar, C.cereal),
    ...planks(C.soldier),
    spool: R.pancakes,
    peg: R.friedegg,
    drum: R.muffin,
    mushroom: R.boiledegg,
    mushroomBase: stem(K.stripesOf(0x3f74c0, 0xffffff, 0.5), [
      [0.5, -14], [0.16, -4], [0.2, -1.7], [0.78, -0.7], [0.96, 0.12],
    ]),
    glider: R.flyingtoast,
    log: R.rollingpin,
    popper: R.toaster,
  },
  goldfish: {
    ...boxes(C.reef, C.chest),
    ...planks(C.driftwood),
    spool: R.sponge,
    peg: R.dollar,
    drum: R.jellyfish,
    mushroom: R.medusa,
    glider: R.ray,
    log: R.column,
    mushroomBase: (m, s, L) => {
      m.set(K.plain(K.lighter(calm(L, s.tint * 2), 0.5), 0.3));
      ring(
        m, 9, s.hx * 0.55, -s.hy - 0.05,
        (i) =>
          m.tube(
            Array.from(
              { length: 12 }, (_, k) => [Math.sin(k * 0.9 + i * 2) * 0.2, -k * 0.42, Math.cos(k * 0.7 + i) * 0.18],
            ),
            0.1, 5, { taper: (u) => 1.1 - u * 0.9 },
          ),
      );
    },
  },
  sewing: {
    ...boxes(C.cushion, C.cushion, C.cloths),
    pencil: C.zip,
    peg: R.button,
    drum: R.pincushion,
    mushroom: R.darner,
    mushroomBase: turned,
    glider: R.quilt,
    log: R.cloth,
  },
  games: {
    ...boxes(C.tile, SKINS2.die, C.cards),
    ...planks(C.ladder),
    spool: R.draughts,
    peg: R.chip,
    drum: R.dicecup,
    mushroom: R.pawn,
    mushroomBase: stem((L, s) => (s.tint % 2 ? K.varnish(0xf2dcae, 0xd8b67a) : K.varnish(0x6a3a26, 0x40201a)), [
      [0.6, -14], [0.34, -6], [0.24, -1.4], [0.6, -0.5], [0.6, -0.3], [0.36, 0],
    ]),
    glider: R.ace,
    log: R.chalk,
  },
  ghosttrain: {
    ...boxes(C.tomb),
    book: undefined,
    ...planks(C.boards, C.bone),
    spool: R.cauldron,
    peg: R.web,
    drum: R.pumpkin,
    mushroom: R.toadstool,
    mushroomBase: stem(K.plain(0xc4b8d8, 0.7), [[0.4, -14], [0.24, -6], [0.18, -2], [0.24, 0]]),
    glider: R.bat,
    log: R.bark,
    popper: R.boilpot,
  },
  popup: {
    ...boxes(C.carton),
    book: undefined,
    ...planks(C.fold),
    spool: R.lantern,
    peg: R.rosette,
    drum: R.concertina,
    mushroom: R.papercap,
    mushroomBase: stem(card(0xfff2dc), [[0.5, -14], [0.26, 0]]),
    glider: R.dart,
  },
  greenhouse: {
    ...boxes(C.planter, C.crate, C.planter),
    ...planks(C.bamboo),
    spool: R.flowerpot,
    peg: R.bloom,
    drum: R.blossom,
    glider: R.leaf,
    log: R.bark,
    popper: R.spout,
  },
  sandpit: {
    ...boxes(C.castle),
    raft: R.lilo,
    ...planks(C.lolly),
    spool: R.bucket,
    peg: R.starfish,
    drum: R.float,
    mushroom: R.parasol,
    mushroomBase: pole,
    glider: R.lilo,
    log: R.rock,
  },
  kaleido: {
    ...boxes(C.crystal),
    ...planks(C.prism),
    spool: R.bead,
    peg: R.gem,
    drum: R.lightdrum,
    mushroom: R.kitedome,
    mushroomBase: stem((L) => L.body, [[0.3, -14], [0.16, -4], [0.3, 0]]),
    glider: R.shard,
    log: R.scope,
  },
  bottle: {
    ...boxes(C.chest, C.crate, C.chest),
    raft: R.lograft,
    ...planks(C.gangplank),
    spool: R.churn,
    peg: R.porthole,
    drum: R.coil,
    mushroom: R.buoy,
    mushroomBase: stem(K.metal(0x5a5e62, 0.45), [[0.045, -16], [0.045, 0.2]]),
    glider: R.lograft,
    log: R.cask,
    popper: R.spout,
  },
};
for (const [id, d] of Object.entries(DECKS)) COSTUMES[id].landing = d;
