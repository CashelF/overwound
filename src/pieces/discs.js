// Things to stand on that are round, and things that roll, bounce or fly: what a peg, a drum, a
// mushroom, a log or a flying carpet turns into in each of the rooms. Drawn, like those in
// crates.js, to the size they are given. Whatever bounces has the same skin with a star on it.

import * as K from "../render/mold.js";
import { PIC } from "../render/paint.js";
import { CREAM, DARK, INK, RED, bulbs, disc, rod, slab } from "./pieces.js";
import { calm, card, corners, daisy, hue, mark, ring, wet } from "./crates.js";

const TAU = Math.PI * 2;
const loop = (n, r, y, wobble = () => 0) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * TAU, q = r + wobble(i % n);
    return [Math.sin(a) * q, y, Math.cos(a) * q];
  });

export const ROUNDS = {
  // ---- low ones to hop along
  brooch(m, s, L) {
    const r = s.hx, y = s.hy, c = hue(L, s.id + s.tint);
    m.set(L.gold).lathe([
      [0, -y], [r * 0.5, -y + 0.05], [r * 0.92, y - 0.3], [r, y - 0.12], [r * 0.96, y], [r * 0.8, y],
    ], 26);
    m.at(
      0, y - 0.03, 0,
      () => m.pie(r * 0.82, 10, [K.glass(c), K.glass(K.lighter(c, 0.3))], { r0: r * 0.42, lift: 0, seg: 2 }),
    );
    m.set(K.plain(K.lighter(c, 0.45), 0.08)).at(0, y - 0.03, 0, () => m.cyl(r * 0.44, 0.07, 20, { b: 0.03 }));
    m.set(K.porcelain(0xfff4ea));
    ring(m, 12, r * 0.9, y - 0.02, () => m.ball(0.09, 7));
  },
  cogpeg(m, s, L) {
    const r = s.hx, y = s.hy;
    m.set(s.id % 2 ? L.metal2 : L.gold).at(
      0, y - 0.16, 0, () => m.gear(r + 0.12, 0.3, 16, { spokes: 0, hole: 0.04, deep: 0.17 }),
    );
    m.set(L.body).at(0, -0.12, 0, () => m.cyl(r * 0.6, y * 2 - 0.24, 18));
    m.set(L.trim).at(0, y - 0.005, 0, () => m.cyl(r * 0.8, 0.03, 28, { b: 0.01 }));
    m.set(K.inked(L.hex.top, K.darker(L.hex.a[s.id % 4], 0.2), 0.5));
    mark(m, r * 0.72, y + 0.008, [PIC.roman, PIC.clock][s.id % 2]);
  },
  hoopla(m, s, L) {
    const r = s.hx, y = s.hy, c = calm(L, s.tint + s.id);
    m.set(K.plain(c, 0.24)).cyl(r, y * 2, 28, { b: Math.min(0.2, y * 0.6) });
    m.set(K.plain(0xffffff, 0.3)).at(0, y - 0.005, 0, () => m.cyl(r * 0.78, 0.04, 26, { b: 0.015 }));
    m.set(K.inked(0xffffff, c, 0.3));
    mark(m, r * 0.6, y + 0.016, [PIC.paw, PIC.duck, PIC.star, PIC.heart][s.id % 4]);
  },
  slice(m, s, L) {
    const r = s.hx, y = s.hy;
    m.set(K.wood(0x6e4a34, 0x3e281c)).lathe(
      [[r * 0.86, -y], [r * 0.95, -y + 0.1], [r * 0.98, y - 0.12], [r * 0.94, y]], 20,
    );
    m.set(K.wood(0xe8c896, 0xc09a62)).at(0, y - 0.01, 0, () => m.cyl(r * 0.94, 0.03, 20, { b: 0.01 }));
    m.set(K.plain(0xa87a4a, 0.8));
    for (const q of [0.3, 0.52, 0.74]) m.at(0, y + 0.004, 0, () => m.torus(r * q, 0.018, 22, 4));
    m.set(L.trim);
    for (let i = 0; i < 9; i += 1) {
      const a = i * 0.7 + s.id, q = 0.16 + ((i * 3) % 4) * 0.06;
      m.at(Math.sin(a) * r * 0.93, y, Math.cos(a) * r * 0.93, () => m.ball(q, 8, { sy: 0.45 }));
    }
    m.set(K.glass(0xc4e4ff));
    ring(m, 6, r * 0.96, y - 0.1, (i) => m.lathe([[0, -0.3 - (i % 3) * 0.14], [0.07, 0]], 6), s.id);
  },
  starpeg(m, s, L) {
    const r = s.hx, y = s.hy, c = calm(L, s.id + s.tint);
    disc(m, { ...L, body: K.lacquer(c) }, r, y * 2, { trim: L.gold });
    m.at(0, y, 0, () => m.pie(r * 0.76, 10, [K.lacquer(c), K.plain(CREAM, 0.35)], { lift: 0.018, seg: 2 }));
    m.set(K.inked(L.hex.top, c, 0.3));
    mark(m, r * 0.4, y + 0.022, PIC.star);
    bulbs(
      m,
      Array.from(
        { length: 8 }, (_, i) => [Math.sin((i / 8) * TAU) * r * 1.01, y - 0.14, Math.cos((i / 8) * TAU) * r * 1.01],
      ),
      0.075,
    );
  },
  saucer(m, s, L) {
    const r = s.hx, y = s.hy, c = calm(L, s.id + s.tint);
    m.set(L.metal).lathe([
      [0, -y - 0.34], [r * 0.42, -y - 0.26], [r * 1.12, y - 0.24], [r * 1.12, y - 0.14], [r * 0.95, y],
    ], 28);
    m.set(L.trim).at(0, y - 0.02, 0, () => m.cyl(r * 0.96, 0.05, 28, { b: 0.02 }));
    m.set(L.top).at(0, y - 0.004, 0, () => m.cyl(r * 0.82, 0.03, 26, { b: 0.01 }));
    m.set(K.inked(L.hex.top, c, 0.3));
    mark(m, r * 0.56, y + 0.012, [PIC.moon, PIC.star, PIC.bolt][s.id % 3]);
    m.set(K.glow(K.lighter(c, 0.2), 1.6));
    ring(m, 8, r * 0.98, y - 0.22, () => m.ball(0.1, 7));
  },
  lid(m, s, L) {
    const r = s.hx, y = s.hy, c = hue(L, s.id * 3 + s.tint), blob = (i) => ((i * 7 + s.id) % 5) * 0.045 * r;
    m.set(K.plain(0xf4f4f4, 0.25)).cyl(r, y * 2, 28, { b: 0.07 });
    m.set(K.plain(0xd6d6dc, 0.3));
    ring(m, 20, r, -0.03, () => m.box(0.08, y * 2 - 0.22, 0.06, { b: 0.02 }));
    m.set(wet(c));
    const pts = loop(15, r * 0.6, 0, blob).slice(0, -1).map(([a, , b]) => [a, b]).reverse();
    m.at(0, y + 0.012, 0, () => m.cut(pts, 0.05, { b: 0.02 }), { rx: Math.PI / 2 });
    m.set(wet(K.lighter(c, 0.4))).at(0, y + 0.045, 0, () => m.torus(r * 0.26, 0.04, 16, 5, { arc: 5 }));
    for (const k of [0.6, 2.9])
      m.set(wet(c)).at(Math.sin(k + s.id) * r, y - 0.18, Math.cos(k + s.id) * r, () => m.ball(0.12, 7, { sy: 1.8 }));
  },
  flange(m, s, L) {
    const r = s.hx, y = s.hy;
    m.set(L.metal2).cyl(r, y * 2 - 0.1, 26, { b: 0.05 });
    m.set(L.trim).at(0, y - 0.07, 0, () => m.cyl(r * 1.01, 0.14, 28, { b: 0.05 }));
    m.set(L.top).at(0, y - 0.004, 0, () => m.cyl(r * 0.86, 0.03, 26, { b: 0.01 }));
    m.set(DARK);
    ring(m, 6, r * 0.7, y + 0.02, () => m.cyl(0.11, 0.08, 6, { b: 0.02 }));
    m.set(K.glow(0xff7a22, 1.7)).at(0, -y + 0.06, 0, () => m.cyl(r * 1.02, 0.08, 26, { b: 0.03 }));
    m.set(K.inked(L.hex.top, calm(L, s.id + 1), 0.4));
    mark(m, r * 0.5, y + 0.012, [PIC.cog, PIC.bolt, PIC.gauge][s.id % 3]);
  },
  plug(m, s, L) {
    const r = s.hx, y = s.hy, c = calm(L, s.id + s.tint);
    m.set(K.rubber(c)).lathe([
      [0, -y], [r * 0.7, -y], [r * 0.8, y - 0.24], [r * 0.8, y - 0.24], [r, y - 0.2], [r, y - 0.04], [r * 0.95, y],
      [0, y],
    ], 28);
    m.set(L.metal).at(0, y + 0.004, 0, () => m.torus(r * 0.76, 0.05, 28, 6));
    m.set(K.plain(K.lighter(c, 0.6), 0.3)).at(0, y + 0.004, 0, () => m.cyl(r * 0.7, 0.02, 26, { b: 0.006 }));
    m.set(K.inked(K.lighter(c, 0.6), K.darker(c, 0.2), 0.3));
    mark(m, r * 0.54, y + 0.01, [PIC.duck, PIC.shell, PIC.fish, PIC.anchor][s.id % 4]);
    m.set(L.metal);
    for (let i = 0; i < 5; i += 1) m.at(r * 0.98 + i * 0.05, y - 0.26 - i * 0.2, 0, () => m.ball(0.07, 6));
  },
  hub(m, s, L) {
    const r = s.hx, y = s.hy, c = calm(L, s.id + s.tint);
    m.set(L.wood).cyl(r * 0.92, y * 2 - 0.06, 24, { b: 0.06 });
    m.set(K.tin(c)).at(0, y - 0.16, 0, () => m.cyl(r, 0.3, 28, { b: 0.06 }));
    m.set(L.trim).at(0, y - 0.005, 0, () => m.cyl(r * 0.88, 0.03, 26, { b: 0.01 }));
    m.set(K.inked(0xfff2da, c, 0.4));
    mark(m, r * 0.74, y + 0.012, PIC.number((s.id % 12) + 1));
    m.set(L.gold);
    ring(m, 8, r * 1, y - 0.16, () => m.ball(0.055, 6));
  },
  footlight(m, s, L) {
    const r = s.hx, y = s.hy, c = calm(L, s.id + s.tint);
    m.set(K.metal(0x3a3236, 0.4)).lathe([
      [r * 0.6, -y - 0.1], [r * 0.94, y - 0.3], [r, y - 0.2], [r, y - 0.02], [r * 0.9, y],
    ], 26);
    m.set(L.trim).at(0, y - 0.02, 0, () => m.torus(r * 0.94, 0.07, 30, 7));
    m.set(K.paintOf(K.lighter(c, 0.55), { rough: 0.15, glow: 0.35 })).at(
      0, y - 0.01, 0, () => m.cyl(r * 0.86, 0.04, 26, { b: 0.015 }),
    );
    m.set(K.inked(K.lighter(c, 0.55), c, 0.2));
    mark(m, r * 0.6, y + 0.014, [PIC.star, PIC.mask, PIC.crown][s.id % 3]);
  },
  tart(m, s, L) {
    const r = s.hx, y = s.hy, c = [0xd8365a, 0xf0a02a, 0x7a3fb0, 0x58b848][(s.id + s.tint) % 4];
    m.set(K.stone(0xeec07c, 0xcf9650)).lathe([[r * 0.68, -y], [r * 0.92, y - 0.1], [r * 0.9, y]], 24);
    m.set(K.stone(0xf8d99c, 0xe2b066));
    ring(m, 16, r * 0.9, y - 0.05, () => m.ball(0.17, 7, { sy: 0.72 }));
    m.set(wet(c)).at(0, y - 0.03, 0, () => m.lathe([[r * 0.84, -0.02], [r * 0.7, 0.04], [0, 0.06]], 24));
    m.set(K.plain(0xfffaf0, 0.35)).at(0, y + 0.02, 0, () => m.cut(K.star(5, r * 0.42, r * 0.2), 0.05, { b: 0.015 }), {
      rx: Math.PI / 2,
      rz: Math.PI,
    });
  },
  coin(m, s, L) {
    const r = s.hx, y = s.hy;
    m.set(K.metal(0xffb52a, 0.2)).cyl(r, y * 2, 30, { b: 0.08 });
    m.set(K.metal(0xe08a1a, 0.3));
    ring(m, 22, r, -0.02, () => m.box(0.08, y * 2 - 0.24, 0.05, { b: 0.015 }));
    m.set(K.paintOf(0xffe27a, { metal: 0.3, rough: 0.25 })).at(0, y - 0.004, 0, () => m.torus(r * 0.86, 0.07, 30, 6));
    m.set(K.inked(0xffd24a, 0xc86a10, 0.28, 0.3));
    mark(m, r * 0.76, y + 0.006, [PIC.star, PIC.crown, PIC.ask, PIC.bolt][s.id % 4]);
  },
  friedegg(m, s) {
    const r = s.hx, y = s.hy, blob = (i) => (((i * 7 + s.id * 3) % 5) - 2) * 0.05 * r;
    m.set(K.paintOf(0xb8702c, { c2: 0x8a4c1a, rough: 0.8, pat: K.STONE })).at(
      0, -0.08, 0, () => m.cyl(r * 0.9, y * 2 - 0.16, 24, { b: 0.08 }),
    );
    m.set(K.plain(0xfffcf2, 0.16));
    m.at(
      0, y - 0.06, 0,
      () => m.cut(loop(18, r * 0.98, 0, blob).slice(0, -1).map(([a, , b]) => [a, b]).reverse(), 0.12, { b: 0.05 }), {
        rx: Math.PI / 2,
      },
    );
    m.set(K.plain(0xffb01e, 0.1)).at(
      r * 0.08, y - 0.02, r * 0.06, () => m.lathe([[r * 0.48, 0], [r * 0.42, 0.07], [r * 0.22, 0.12], [0, 0.13]], 20),
    );
  },
  dollar(m, s, L) {
    const r = s.hx, y = s.hy, c = calm(L, s.id + s.tint);
    m.set(K.stone(K.lighter(c, 0.3), c)).lathe(
      [[r * 0.4, -y - 0.1], [r * 0.9, y - 0.3], [r, y - 0.14], [r * 0.9, y]], 24,
    );
    m.set(L.trim).at(0, y - 0.02, 0, () => m.lathe([[r * 0.94, -0.03], [r * 0.8, 0.02], [0, 0.03]], 26));
    m.set(K.inked(0xfff4e6, K.darker(c, 0.05), 0.5));
    mark(m, r * 0.7, y + 0.016, [PIC.shell, PIC.flower, PIC.fish][s.id % 3]);
    m.set(K.stone(K.lighter(c, 0.5), c));
    ring(m, 14, r * 0.95, y - 0.11, () => m.ball(0.12, 6));
  },
  button(m, s, L) {
    const r = s.hx, y = s.hy, c = calm(L, s.id + s.tint);
    m.set(K.lacquer(c)).lathe([
      [0, -y], [r * 0.8, -y], [r, -y + 0.2], [r, y - 0.08], [r * 0.94, y], [r * 0.8, y], [r * 0.74, y - 0.08],
      [r * 0.74, y - 0.08], [0, y - 0.08],
    ], 30);
    m.set(K.plain(K.lighter(c, 0.6), 0.25)).at(0, y - 0.005, 0, () => m.torus(r * 0.88, 0.055, 30, 6));
    m.set(K.plain(INK, 0.8));
    corners(r * 0.24, r * 0.24, (a, b) => m.at(a, y - 0.07, b, () => m.cyl(r * 0.12, 0.03, 10, { b: 0.005 })));
    m.set(K.rope(0xfff2dc));
    for (const k of [1, -1])
      m.tube([[-r * 0.24, y - 0.07, -k * r * 0.24], [0, y + 0.02, 0], [r * 0.24, y - 0.07, k * r * 0.24]], 0.06, 6);
  },
  chip(m, s, L) {
    const r = s.hx, y = s.hy, c = [0x1f7a58, 0x2c4f9a, 0x2a2430, 0x7a3f8a][(s.id + s.tint) % 4];
    m.set(K.lacquer(c)).cyl(r, y * 2, 32, { b: 0.06 });
    m.set(K.plain(CREAM, 0.3));
    ring(m, 8, r - 0.03, 0, () => m.box(r * 0.36, y * 2 + 0.012, 0.09, { b: 0.02 }));
    m.at(
      0, y, 0, () => m.pie(r * 0.97, 16, [K.plain(CREAM, 0.3), K.lacquer(c)], { r0: r * 0.74, lift: 0.008, seg: 2 }),
    );
    m.set(K.plain(CREAM, 0.35)).at(0, y + 0.004, 0, () => m.cyl(r * 0.66, 0.02, 28, { b: 0.006 }));
    m.set(K.inked(CREAM, [c, 0xc8283a, INK, 0xc8283a][s.id % 4], 0.35));
    mark(m, r * 0.56, y + 0.006, [PIC.spade, PIC.heart, PIC.club, PIC.diamond][s.id % 4]);
  },
  web(m, s, L) {
    const r = s.hx, y = s.hy;
    m.set(L.wood).cyl(r * 0.96, y * 2 - 0.04, 24, { b: 0.06 });
    m.set(K.metal(0x5a5668, 0.5)).at(0, 0, 0, () => m.cyl(r, 0.16, 26, { cap: false }));
    m.set(L.trim).at(0, y - 0.05, 0, () => m.torus(r * 0.93, 0.08, 28, 6));
    m.set(K.inked(0x4a3a5e, 0xf2ead0, 0.6));
    mark(m, r * 0.88, y - 0.02, [PIC.web, PIC.web, PIC.skull][s.id % 3]);
  },
  rosette(m, s, L) {
    const r = s.hx, y = s.hy, c = calm(L, s.id + s.tint);
    [[r * 1.06, -0.02, c, 14], [r * 0.96, 0.08, K.lighter(c, 0.45), 14]].forEach(([q, h, p, n]) =>
      m.set(card(p)).at(0, y - 0.12 + h * 0.5, 0, () => m.cut(K.star(n, q, q * 0.86, h * 9), 0.07, { b: 0.01 }), {
        rx: Math.PI / 2,
      })
    );
    m.set(card(0xfffaf0)).at(0, y - 0.03, 0, () => m.cyl(r * 0.76, 0.06, 26, { b: 0.01 }));
    m.set(card(K.darker(c, 0.15))).at(0, -0.2, 0, () => m.cyl(r * 0.5, y * 2 - 0.2, 14));
    m.set(K.inked(0xfffaf0, c, 0.95));
    mark(m, r * 0.62, y + 0.004, [PIC.flower, PIC.star, PIC.heart, PIC.sun][s.id % 4]);
  },
  bloom(m, s, L) {
    const r = s.hx, y = s.hy, c = [0xffffff, 0xffd84a, 0xf08ab8, 0xc8a0f0][(s.id + s.tint) % 4], n = 12;
    m.set(K.plain(0x3f8a4a, 0.6)).at(0, -y * 0.5, 0, () => m.lathe([[0.1, -y - 0.5], [r * 0.7, y * 0.6]], 12));
    m.set(K.plain(c, 0.6));
    ring(
      m, n, r * 0.72, y - 0.08,
      (i) => m.at(0, 0, 0, () => m.ball(r * 0.4, 9, { sy: 0.16 }), { sx: 0.52, rx: 0.1 + (i % 2) * 0.05 }),
    );
    m.set(K.dots(0xffc23a, 0xe89a1a, 0.18, 0.8)).at(
      0, y - 0.03, 0, () => m.lathe([[r * 0.5, -0.08], [r * 0.48, 0.02], [r * 0.3, 0.05], [0, 0.06]], 20),
    );
  },
  starfish(m, s, L) {
    const r = s.hx, y = s.hy, c = [0xff8a3a, 0xf06aa0, 0x5ac0c8, 0xffc62e][(s.id + s.tint) % 4];
    m.set(K.stone(0xeec987, 0xd2a65a)).lathe(
      [[r * 1.1, -y], [r * 0.98, y - 0.12], [r * 0.9, y - 0.03], [0, y - 0.03]], 22,
    );
    m.set(K.dots(c, K.lighter(c, 0.5), 0.2, 0.8));
    const pts = [];
    for (let i = 0; i < 25; i += 1) {
      const a = (i / 25) * TAU, q = r * (0.62 + 0.36 * Math.cos(a * 5));
      pts.push([-Math.sin(a) * q, Math.cos(a) * q]);
    }
    m.at(0, y - 0.03, 0, () => m.cut(pts, 0.12, { b: 0.055 }), { rx: Math.PI / 2, rz: s.id });
    m.set(K.plain(0xfff6e0, 0.6));
    ring(m, 7, r * 0.93, y - 0.03, (i) => (i % 3 ? m.ball(0.08, 6, { sy: 0.6 }) : m.ball(0.12, 7, { sy: 0.5 })), s.id);
  },
  gem(m, s, L) {
    const r = s.hx, y = s.hy, c = hue(L, s.id + s.tint), n = 8;
    m.set(K.glass(c));
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * TAU,
        b = ((i + 1) / n) * TAU,
        h = (a + b) / 2,
        at = (q, v, t) => [Math.sin(t) * q, v, Math.cos(t) * q];
      const f = (pts, ny) => m.quad(...pts.map((p) => m.vert(...p, Math.sin(h), ny, Math.cos(h))));
      f([at(0.02, -y - 0.5, a), at(0.02, -y - 0.5, b), at(r, y - 0.2, b), at(r, y - 0.2, a)], -0.9);
      f([at(r, y - 0.2, a), at(r, y - 0.2, b), at(r * 0.88, y, b), at(r * 0.88, y, a)], 0.8);
    }
    m.at(
      0, y - 0.012, 0,
      () =>
        m.pie(r * 0.88, n, [K.plain(K.lighter(c, 0.35), 0.06), K.plain(K.lighter(c, 0.6), 0.06)], {
          lift: 0.012,
          seg: 1,
        }),
    );
    m.set(L.trim).at(0, y - 0.01, 0, () => m.torus(r * 0.93, 0.04, n, 5));
  },
  porthole(m, s, L) {
    const r = s.hx, y = s.hy;
    m.set(L.gold).cyl(r, y * 2, 30, { b: 0.08 });
    m.set(K.paintOf(0xffe0a0, { metal: 0.5, rough: 0.25 })).at(0, y, 0, () => m.torus(r * 0.86, 0.06, 30, 6));
    m.set(K.paintOf(0x8fd4d0, { c2: 0xcff0ea, rough: 0.06, pat: K.MARBLE })).at(
      0, y - 0.004, 0, () => m.cyl(r * 0.72, 0.04, 28, { b: 0.015 }),
    );
    m.set(K.metal(0x8a5a2a, 0.4));
    ring(m, 8, r * 0.86, y + 0.04, () => m.ball(0.07, 6, { sy: 0.7 }));
    m.set(K.inked(0xa8dcd6, 0x2a5a60, 0.1));
    mark(m, r * 0.5, y + 0.02, [PIC.anchor, PIC.fish, PIC.star][s.id % 3]);
  },

  // ---- taller ones
  powder(m, s, L) {
    const r = s.hx, y = s.hy, c = hue(L, s.id + s.tint);
    m.set(K.porcelain(K.lighter(c, 0.55))).lathe([
      [r * 0.7, -y], [r * 0.98, -y + 0.35], [r * 1.02, 0], [r * 0.95, y - 0.3],
    ], 28);
    m.set(L.gold);
    for (const [q, h] of [[0.74, -y + 0.05], [1.0, y - 0.3], [1.0, y - 0.08]])
      m.at(0, h, 0, () => m.torus(r * q, 0.075, 30, 7));
    m.set(L.gold).at(0, y - 0.18, 0, () => m.cyl(r * 0.98, 0.24, 30, { b: 0.05 }));
    m.set(K.felt(K.lighter(c, 0.25))).at(0, y - 0.02, 0, () => m.cyl(r * 0.86, 0.07, 28, { b: 0.03 }));
    m.set(K.porcelain(0xfff4ea));
    ring(m, 16, r * 0.93, y - 0.01, () => m.ball(0.075, 6));
    m.set(K.inked(K.lighter(c, 0.25), CREAM, 0.7));
    mark(m, r * 0.5, y + 0.016, [PIC.note, PIC.heart, PIC.crown][s.id % 3]);
  },
  weight(m, s, L) {
    const r = s.hx, y = s.hy;
    m.set(s.id % 2 ? L.gold : L.metal2).lathe([
      [r * 0.96, -y], [r, -y + 0.1], [r, -y * 0.2], [r * 0.9, -y * 0.1], [r * 0.9, y * 0.14], [r, y * 0.24],
      [r, y - 0.14], [r * 0.94, y - 0.02],
    ], 30);
    m.set(L.trim).at(0, y - 0.05, 0, () => m.cyl(r * 0.96, 0.1, 30, { b: 0.04 }));
    m.set(L.top).at(0, y - 0.002, 0, () => m.cyl(r * 0.78, 0.024, 28, { b: 0.008 }));
    m.set(K.inked(L.hex.top, K.darker(L.hex.top, 0.55), 0.6));
    mark(m, r * 0.66, y + 0.01, [PIC.roman, PIC.cog, PIC.sun][s.id % 3]);
  },
  rings(m, s, L) {
    const r = s.hx, y = s.hy, n = Math.max(2, Math.round((y * 2) / 0.55)), h = (y * 2) / n;
    for (let i = 0; i < n; i += 1)
      m.set(K.plain(calm(L, i + s.id), 0.22)).at(
        0, -y + h * (i + 0.5), 0,
        () => m.cyl(r * (i === n - 1 ? 1 : 1.05 + (n - i) * 0.03), h - 0.02, 28, { b: h * 0.42 }),
      );
    m.set(K.plain(0xffffff, 0.3)).at(0, y - 0.004, 0, () => m.cyl(r * 0.72, 0.04, 24, { b: 0.015 }));
    m.set(K.inked(0xffffff, calm(L, s.id + 1), 0.3));
    mark(m, r * 0.56, y + 0.018, [PIC.paw, PIC.duck, PIC.number((s.id % 9) + 1)][s.id % 3]);
  },
  snowstump(m, s, L) {
    const r = s.hx, y = s.hy;
    m.set(K.wood(0x7a5238, 0x46301f)).lathe([[r * 1.1, -y], [r * 0.94, -y * 0.3], [r * 0.9, y - 0.2]], 20);
    m.set(L.trim).lathe(
      [[r * 0.8, y - 0.34], [r * 1.04, y - 0.3], [r * 1.08, y - 0.14], [r * 0.98, y - 0.02], [0, y]], 26,
    );
    ring(m, 9, r * 1.0, y - 0.26, (i) => m.ball(0.17 + (i % 3) * 0.05, 8, { sy: 0.9 }), s.id);
    m.set(K.glass(0xc4e4ff));
    ring(m, 8, r * 1.02, y - 0.36, (i) => m.lathe([[0, -0.32 - (i % 3) * 0.16], [0.075, 0]], 6), s.id + 0.3);
    m.set(K.inked(0xf0f7ff, 0x9ac0e8, 0.5));
    mark(m, r * 0.6, y + 0.002, PIC.flake);
  },
  tub(m, s, L) {
    const r = s.hx, y = s.hy, c = calm(L, s.id + s.tint), n = 8;
    m.set(K.lacquer(c)).lathe([[r * 1.16, -y], [r * 0.96, y - 0.2]], 32);
    m.set(L.gold);
    m.at(0, y - 0.12, 0, () => m.cyl(r, 0.24, 32, { b: 0.07 }));
    m.at(0, -y + 0.1, 0, () => m.cyl(r * 1.2, 0.2, 32, { b: 0.06 }));
    m.set(K.plain(CREAM, 0.3));
    ring(m, n, r * 1.06, -0.05, () => m.cut(K.star(5, Math.min(0.42, y * 0.44)), 0.06, { b: 0.015 }));
    m.at(
      0, y, 0, () => m.pie(r * 0.88, 12, [K.lacquer(c), K.plain(CREAM, 0.35)], { r0: r * 0.42, lift: 0.012, seg: 2 }),
    );
    m.set(K.inked(L.hex.top, c, 0.3));
    mark(m, r * 0.44, y + 0.004, PIC.star);
  },
  fuel(m, s, L) {
    const r = s.hx, y = s.hy, c = calm(L, s.id + s.tint);
    m.set(K.tin(c)).lathe([[r * 0.97, -y], [r, -y + 0.06], [r * 0.95, -y + 0.1], [r * 0.95, y - 0.1]], 30);
    for (const k of [-0.36, 0.36]) m.at(0, k * y, 0, () => m.torus(r * 0.95, 0.07, 30, 6));
    m.set(K.stripesOf(0xf2c12e, INK, 0.4)).at(0, 0, 0, () => m.cyl(r * 0.965, y * 0.46, 30, { cap: false }));
    m.set(L.trim).at(0, y - 0.05, 0, () => m.cyl(r, 0.12, 30, { b: 0.045 }));
    m.set(L.top).at(0, y + 0.004, 0, () => m.cyl(r * 0.88, 0.024, 28, { b: 0.008 }));
    m.set(K.inked(L.hex.top, c, 0.35));
    mark(m, r * 0.56, y + 0.012, PIC.bolt);
    m.set(L.metal2).at(r * 0.66, y + 0.02, 0, () => m.cyl(0.14, 0.07, 8));
    m.at(-r * 0.66, y + 0.015, 0.1, () => m.cyl(0.08, 0.05, 8));
  },
  paintpot(m, s, L) {
    const r = s.hx, y = s.hy, c = hue(L, s.id * 3 + s.tint);
    m.set(L.metal).lathe([
      [r * 0.96, -y], [r * 0.98, -y + 0.08], [r * 0.94, -y + 0.12], [r * 0.94, y - 0.16], [r, y - 0.12], [r, y],
      [r * 0.88, y], [r * 0.88, y - 0.06],
    ], 30);
    m.set(K.plain(0xffffff, 0.3)).at(0, -0.05, 0, () => m.cyl(r * 0.955, y * 1.3, 30, { cap: false }));
    m.set(K.plain(c, 0.3)).at(0, -y * 0.42, 0, () => m.cyl(r * 0.965, y * 0.5, 30, { cap: false }));
    m.set(wet(c)).at(0, y - 0.03, 0, () => m.cyl(r * 0.9, 0.05, 28, { b: 0.01 }));
    m.set(wet(K.lighter(c, 0.4))).at(0, y - 0.002, 0, () => m.torus(r * 0.44, 0.05, 20, 5, { arc: 4.6 }));
    m.set(wet(c));
    for (const [a, h] of [[2.6, 0.7], [3.1, 1.1], [3.5, 0.5], [0.4, 0.8]]) {
      m.at(
        Math.sin(a) * r * 0.98, y - h * y * 0.55, Math.cos(a) * r * 0.98,
        () => m.box(0.24, h * y * 1.1, 0.09, { b: 0.04 }), { ry: a },
      );
      m.at(Math.sin(a) * r, y - h * y * 1.1, Math.cos(a) * r, () => m.ball(0.13, 7));
    }
    m.set(L.metal2).at(0, y * 0.3, 0, () => m.torus(r * 1.08, 0.04, 20, 5, { arc: Math.PI }), {
      rx: 1.0,
      ry: Math.PI / 2,
    });
  },
  steeldrum(m, s, L) {
    const r = s.hx, y = s.hy;
    m.set(K.metal(0x6a6460, 0.5)).cyl(r * 0.95, y * 2 - 0.1, 30, { cap: false });
    m.set(L.metal2);
    for (const k of [-0.7, 0, 0.7]) m.at(0, k * y, 0, () => m.torus(r * 0.95, 0.085, 30, 6));
    m.set(K.glow(0xff6a1a, 1.9));
    ring(m, 6, r * 0.945, y * 0.35, () => m.box(0.34, y * 0.32, 0.05, { b: 0.02 }));
    m.set(L.trim).at(0, y - 0.07, 0, () => m.cyl(r, 0.14, 30, { b: 0.05 }));
    m.set(L.top).at(0, y - 0.003, 0, () => m.cyl(r * 0.86, 0.03, 28, { b: 0.01 }));
    m.set(K.inked(L.hex.top, calm(L, s.id + 1), 0.4));
    mark(m, r * 0.58, y + 0.01, [PIC.gauge, PIC.bolt, PIC.cog][s.id % 3]);
  },
  rolltowel(m, s, L) {
    const r = s.hx, y = s.hy, c = K.lighter(calm(L, s.id + s.tint), 0.28);
    m.set(K.felt(c)).cyl(r, y * 2, 28, { b: 0.14 });
    m.set(K.felt(0xffffff));
    for (const k of [0.45, -0.45]) m.at(0, k * y, 0, () => m.cyl(r + 0.02, 0.2, 28, { cap: false }));
    m.set(K.inked(K.lighter(c, 0.55), c, 0.95));
    mark(m, r * 0.9, y + 0.002, PIC.spiral);
    m.set(K.felt(0xffffff)).at(0, y - 0.03, 0, () => m.torus(r * 0.9, 0.08, 28, 6));
  },
  churn(m, s, L) {
    const r = s.hx, y = s.hy;
    m.set(K.stripesOf(0xa8703e, 0x8a562c, 0.3, 0.6)).lathe([[r * 0.86, -y], [r * 1.05, 0], [r * 0.95, y - 0.1]], 26);
    m.set(K.metal(0x5a5a62, 0.45));
    for (const [k, q] of [[-0.72, 0.93], [-0.34, 1.02], [0.34, 1.03], [0.74, 0.97]])
      m.at(0, k * y, 0, () => m.cyl(r * q + 0.02, 0.15, 26, { cap: false }));
    m.set(L.top).at(0, y - 0.05, 0, () => m.cyl(r * 0.9, 0.1, 26, { b: 0.02 }));
    m.set(L.trim).at(0, y - 0.03, 0, () => m.torus(r * 0.94, 0.07, 28, 6));
    m.set(K.inked(L.hex.top, 0x5a3620, 0.7));
    mark(m, r * 0.6, y + 0.006, [PIC.anchor, PIC.star, PIC.leaf, PIC.number((s.id % 9) + 1)][s.id % 4]);
  },
  tophat(m, s, L) {
    const r = s.hx, y = s.hy, c = calm(L, s.id + s.tint);
    m.set(K.felt(0x2c2632)).lathe([[r * 0.88, -y + 0.1], [r * 0.86, 0], [r * 0.97, y - 0.06], [r * 0.9, y]], 30);
    m.set(K.felt(0x3a3242)).at(
      0, -y + 0.06, 0,
      () => m.lathe([[r * 0.8, -0.05], [r * 1.42, 0.0], [r * 1.46, 0.09], [r * 1.38, 0.07], [r * 0.88, 0.02]], 32),
    );
    m.set(K.lacquer(c)).at(0, -y + 0.42, 0, () => m.cyl(r * 0.9, 0.5, 30, { cap: false }));
    m.set(L.trim).at(0, y - 0.03, 0, () => m.torus(r * 0.93, 0.07, 30, 6));
    m.set(K.inked(0x4a4054, 0xf6e2be, 0.9));
    mark(m, r * 0.84, y + 0.002, [PIC.star, PIC.mask, PIC.diamond, PIC.moon][s.id % 4]);
  },
  macarons(m, s, L) {
    const r = s.hx, y = s.hy, n = Math.max(1, Math.round((y * 2) / 0.72)), h = (y * 2) / n;
    for (let i = 0; i < n; i += 1) {
      const c = K.lighter([hue(L, 0), hue(L, 1), hue(L, 2), hue(L, 3), 0xc89a6a][(i * 2 + s.id) % 5], 0.42),
        at = -y + h * i,
        q = r * (i === n - 1 ? 1 : 0.97);
      m.set(K.plain(c, 0.5)).at(
        0, at, 0, () => m.lathe([[q * 0.8, 0.01], [q * 0.98, h * 0.14], [q, h * 0.34], [q * 0.96, h * 0.38]], 28),
      );
      m.at(
        0, at, 0,
        () => m.lathe([[q * 0.96, h * 0.62], [q, h * 0.66], [q * 0.98, h * 0.88], [q * 0.86, h * 0.985], [0, h]], 28),
      );
      m.set(K.plain(0xfff8ec, 0.5)).at(0, at + h * 0.5, 0, () => m.cyl(q * 0.93, h * 0.3, 26, { cap: false }));
    }
    m.set(K.plain(0xffffff, 0.35)).at(0, y - 0.02, 0, () => m.torus(r * 0.82, 0.045, 28, 5));
  },
  coins(m, s, L) {
    const r = s.hx, y = s.hy, n = Math.max(2, Math.round((y * 2) / 0.4)), h = (y * 2) / n;
    for (let i = 0; i < n; i += 1) {
      const e = i === n - 1 ? 0 : 0.09, a = i * 2.2 + s.id;
      m.set(i % 2 ? K.metal(0xffb52a, 0.2) : K.metal(0xe8922a, 0.24)).at(
        Math.sin(a) * e, -y + h * (i + 0.5), Math.cos(a) * e, () => m.cyl(r, h - 0.02, 28, { b: 0.07 }),
      );
    }
    m.set(K.paintOf(0xffe27a, { metal: 0.3, rough: 0.25 })).at(0, y - 0.004, 0, () => m.torus(r * 0.88, 0.065, 28, 6));
    m.set(K.inked(0xffd24a, 0xc86a10, 0.28, 0.3));
    mark(m, r * 0.78, y + 0.006, [PIC.star, PIC.crown, PIC.bolt][s.id % 3]);
  },
  pancakes(m, s, L) {
    const r = s.hx, y = s.hy, n = Math.max(2, Math.round((y * 2) / 0.36)), h = (y * 2) / n;
    for (let i = 0; i < n; i += 1) {
      const e = i === n - 1 ? 0 : 0.08, a = i * 2.6 + s.id;
      m.set(K.stone(0xf0c67a, 0xd89a44)).at(
        Math.sin(a) * e, -y + h * (i + 0.5), Math.cos(a) * e,
        () => m.cyl(r * (1 - (i % 2) * 0.03), h - 0.01, 26, { b: h * 0.4 }),
      );
    }
    m.set(K.paintOf(0xc87e30, { c2: 0xe0a24e, rough: 0.7, pat: K.STONE })).at(
      0, y - 0.004, 0, () => m.cyl(r * 0.84, 0.03, 26, { b: 0.01 }),
    );
    m.set(K.paintOf(0x9a4a12, { rough: 0.05 }));
    ring(m, 6, r * 0.97, y - 0.2, (i) => m.box(0.24 + (i % 2) * 0.1, 0.44 + (i % 3) * 0.2, 0.1, { b: 0.045 }), s.id);
    m.at(
      0, y + 0.012, 0,
      () =>
        m.cut(
          loop(14, r * 0.56, 0, (i) => ((i * 5) % 4) * 0.08).slice(0, -1).map(([a, , b]) => [a, b]).reverse(), 0.03,
          { b: 0.012 },
        ),
      { rx: Math.PI / 2 },
    );
    m.set(K.plain(0xffe88a, 0.15)).at(0.1, y + 0.06, 0, () => m.box(0.62, 0.12, 0.56, { b: 0.045 }), {
      ry: 0.4 + s.id,
    });
  },
  sponge(m, s, L) {
    const r = s.hx, y = s.hy, c = calm(L, s.id + s.tint), n = 10;
    m.set(K.stone(c, K.darker(c, 0.3))).lathe([[r * 0.66, -y], [r * 0.92, 0], [r * 0.9, y - 0.12]], 20);
    m.set(K.stone(K.lighter(c, 0.25), c));
    ring(m, n, r * 0.86, 0, () => m.tube([[0, -y, -r * 0.18], [0, 0, 0.04], [0, y - 0.12, 0]], r * 0.17, 6));
    m.set(L.trim).at(0, y - 0.09, 0, () => m.torus(r * 0.91, 0.11, 26, 6));
    m.set(L.top).at(0, y - 0.03, 0, () => m.cyl(r * 0.9, 0.06, 26, { b: 0.02 }));
    m.set(K.inked(L.hex.top, K.darker(L.hex.top, 0.4), 0.8));
    mark(m, r * 0.56, y + 0.004, [PIC.fish, PIC.shell, PIC.flower][s.id % 3]);
  },
  draughts(m, s, L) {
    const r = s.hx, y = s.hy, n = Math.max(2, Math.round((y * 2) / 0.44)), h = (y * 2) / n;
    for (let i = 0; i < n; i += 1) {
      const p = (n - i) % 2 ? K.varnish(0xf2dcae, 0xd8b67a) : K.varnish(0x3a2620, 0x22140f),
        q = r * (i === n - 1 ? 1 : 0.985);
      m.set(p).at(0, -y + h * (i + 0.5), 0, () => {
        m.lathe([
          [0, -h * 0.48], [q * 0.94, -h * 0.48], [q, -h * 0.3], [q, -h * 0.08], [q * 1.03, 0], [q, h * 0.08],
          [q, h * 0.3], [q * 0.94, h * 0.48], [0, h * 0.48],
        ], 26);
      });
    }
    m.set(K.varnish(0xffeec8, 0xe2c48a));
    for (const q of [0.9, 0.62]) m.at(0, y, 0, () => m.torus(r * q, 0.05, 28, 6));
    m.set(K.inked(0xf2dcae, 0xa86a3a, 0.35));
    mark(m, r * 0.52, y + 0.006, PIC.crown);
  },
  cauldron(m, s, L) {
    const r = s.hx, y = s.hy, c = [0x7cd84a, 0xa45cf0, 0xff8a2a][(s.id + s.tint) % 3];
    m.set(K.metal(0x3a3644, 0.5)).lathe([
      [0, -y], [r * 0.6, -y + 0.06], [r * 0.98, -y * 0.3], [r * 0.94, y * 0.5], [r * 0.84, y - 0.2],
    ], 26);
    ring(m, 3, r * 0.62, -y - 0.1, () => m.ball(0.2, 7, { sy: 1.4 }));
    m.set(L.trim).at(0, y - 0.09, 0, () => m.torus(r * 0.92, 0.12, 28, 7));
    m.set(K.paintOf(c, { c2: K.lighter(c, 0.45), rough: 0.15, pat: K.MARBLE, glow: 0.25 })).at(
      0, y - 0.03, 0, () => m.cyl(r * 0.88, 0.06, 26, { b: 0.02 }),
    );
    m.set(K.paintOf(K.lighter(c, 0.35), { rough: 0.1, glow: 0.4 }));
    for (let i = 0; i < 7; i += 1) {
      const a = i * 2.4 + s.id, q = r * (0.72 - (i % 3) * 0.12);
      m.at(Math.sin(a) * q, y, Math.cos(a) * q, () => m.ball(0.1 + (i % 3) * 0.04, 8, { sy: 0.6 }));
    }
    m.set(K.metal(0x5a5668, 0.45));
    for (const k of [1, -1]) m.at(k * r * 0.98, y * 0.4, 0, () => m.torus(0.24, 0.05, 12, 5), { rz: Math.PI / 2 });
  },
  lantern(m, s, L) {
    const r = s.hx,
      y = s.hy,
      c = calm(L, s.id + s.tint),
      n = Math.max(3, Math.round((y * 2) / 0.32)),
      h = (y * 2 - 0.2) / n;
    for (let i = 0; i < n; i += 1) {
      const at = -y + 0.1 + h * i;
      m.set(card(c)).lathe([[r * 0.82, at], [r * 0.98, at + h / 2]], 18);
      m.set(card(K.lighter(c, 0.4))).lathe([[r * 0.98, at + h / 2], [r * 0.82, at + h]], 18);
    }
    m.set(card(0xfffaf0));
    for (const k of [1, -1]) m.at(0, k * (y - 0.05), 0, () => m.cyl(r, 0.1, 26, { b: 0.012 }));
    m.set(card(K.lighter(c, 0.4))).at(0, y + 0.004, 0, () => m.cyl(r * 0.84, 0.02, 24, { b: 0.004 }));
    m.set(K.inked(K.lighter(c, 0.4), c, 0.95));
    mark(m, r * 0.64, y + 0.012, [PIC.sun, PIC.moon, PIC.star, PIC.flower][s.id % 4]);
  },
  flowerpot(m, s, L) {
    const r = s.hx, y = s.hy, c = [0xd0703f, 0xc05f34, 0xe08a58][s.id % 3];
    m.set(K.stone(c, K.darker(c, 0.18))).lathe([[r * 1.14, -y + 0.42], [r * 0.95, y - 0.12], [r * 0.9, y]], 28);
    m.at(0, -y + 0.2, 0, () => m.cyl(r * 1.24, 0.42, 28, { b: 0.07 }));
    m.set(L.trim).at(0, y - 0.05, 0, () => m.torus(r * 0.92, 0.075, 28, 6));
    m.set(K.stone(K.lighter(c, 0.3), c)).at(0, y - 0.012, 0, () => m.cyl(r * 0.88, 0.03, 26, { b: 0.01 }));
    m.set(K.plain(0x3a1c10, 0.95)).at(0, y + 0.004, 0, () => m.cyl(r * 0.16, 0.02, 14, { b: 0.004 }));
    m.set(K.plain(0x4f9a4a, 0.6));
    for (let i = 0; i < 6; i += 1) {
      const a = i * 0.32 + s.id, h = y - 0.1 - i * 0.24 * y;
      m.at(
        Math.sin(a) * r * 1.03, h, Math.cos(a) * r * 1.03,
        () => m.cut([[0, -0.16], [0.14, 0.02], [0, 0.18], [-0.14, 0.02]], 0.03), { ry: a, rz: i },
      );
    }
  },
  bucket(m, s, L) {
    const r = s.hx, y = s.hy, c = calm(L, s.id + s.tint);
    m.set(K.plain(c, 0.24)).lathe([
      [r * 1.2, -y], [r * 0.95, y - 0.16], [r * 0.95, y - 0.16], [r, y - 0.12], [r, y - 0.02], [r * 0.94, y],
    ], 28);
    m.set(K.plain(K.lighter(c, 0.25), 0.24)).at(0, -y + 0.12, 0, () => m.torus(r * 1.2, 0.11, 30, 7));
    m.set(K.plain(0xffffff, 0.3)).at(0, y - 0.004, 0, () => m.cyl(r * 0.86, 0.03, 28, { b: 0.01 }));
    ring(m, 5, r * 1.06, -0.05, () => m.cut(K.star(5, Math.min(0.34, y * 0.4)), 0.07, { b: 0.02 }));
    m.set(K.inked(0xffffff, c, 0.3));
    mark(m, r * 0.66, y + 0.012, [PIC.shell, PIC.sun, PIC.fish, PIC.star][s.id % 4]);
    m.set(K.plain(0xffffff, 0.3)).at(0, -y + 0.1, 0, () => m.torus(r * 1.3, 0.045, 18, 5, { arc: Math.PI }), {
      rx: 0.35,
      ry: Math.PI / 2,
    });
  },
  bead(m, s, L) {
    const r = s.hx, y = s.hy, c = hue(L, s.id + s.tint), c2 = hue(L, s.id + 2);
    m.set(K.glass(c)).lathe([[r * 0.8, -y], [r * 1.05, -y * 0.45], [r * 1.05, y * 0.35], [r * 0.95, y - 0.1]], 12);
    m.set(K.glow(K.lighter(c2, 0.2), 0.7));
    for (const k of [-0.45, 0.35]) m.at(0, k * y, 0, () => m.torus(r * 1.04, 0.05, 24, 5));
    m.at(
      0, y - 0.012, 0,
      () =>
        m.pie(r * 0.94, 12, [
          K.plain(K.lighter(c, 0.4), 0.06), K.plain(K.lighter(c2, 0.5), 0.06), K.plain(0xffffff, 0.06),
        ], { lift: 0.012, seg: 2 }),
    );
    m.set(L.trim).at(0, y - 0.03, 0, () => m.torus(r * 0.95, 0.06, 26, 6));
  },

  // ---- bouncy ones: the skin on top is the same everywhere
  tyre(m, s, L) {
    const r = s.hx, y = s.hy;
    m.set(K.rubber(0x34303a));
    m.at(0, -y * 0.42, 0, () => m.torus(r * 0.72, r * 0.27, 30, 10), { sy: 0.95 });
    m.at(0, y * 0.42, 0, () => m.torus(r * 0.74, r * 0.26, 30, 10), { sy: 0.95 });
    m.set(L.trim);
    for (const k of [-0.42, 0.42]) m.at(0, k * y, 0, () => m.torus(r * 0.985, 0.05, 32, 5));
    skin(m, s, L, calm(L, s.tint * 2 + 1));
  },
  float(m, s, L) {
    const r = s.hx, y = s.hy, c = calm(L, s.tint * 2 + s.id), n = 8;
    for (let i = 0; i < n; i += 1)
      m.set(K.paintOf(i % 2 ? 0xffffff : c, { rough: 0.14 })).at(
        0, y - 0.42, 0, () => m.torus(r * 0.72, r * 0.3, 5, 12, { arc: TAU / n }), { ry: (i / n) * TAU, sy: 0.9 },
      );
    m.set(K.paintOf(K.lighter(c, 0.3), { rough: 0.14 })).at(r * 0.98, y - 0.3, 0, () => m.cyl(0.09, 0.14, 8), {
      rz: -Math.PI / 2,
    });
    m.set(L.metal2).at(0, -0.1, 0, () => m.cyl(r * 0.5, y * 2 - 0.3, 18));
    skin(m, s, L, c, 0.62);
  },
  jelly(m, s, L) {
    const r = s.hx, y = s.hy, c = [0xff4a7a, 0x4ad08a, 0xffb02a, 0x9a6bff][(s.tint + s.id) % 4], n = 14;
    m.set(K.glass(c)).lathe([[r * 1.06, -y], [r * 1.0, -y * 0.2], [r * 0.9, y - 0.12], [r * 0.8, y - 0.02]], 26);
    ring(
      m, n, r * 0.92, 0,
      () => m.tube([[0, -y, 0.12], [0, -y * 0.2, 0.05], [0, y - 0.2, -0.08], [0, y - 0.04, -0.26]], 0.17, 7),
    );
    m.set(K.porcelain(0xffffff)).at(
      0, -y - 0.02, 0, () => m.lathe([[r * 0.6, -0.12], [r * 1.24, 0.02], [r * 1.26, 0.07], [r * 1.0, 0.04]], 30),
    );
    skin(m, s, L, c, 0.76);
  },
  pushbutton(m, s, L) {
    const r = s.hx, y = s.hy, c = hue(L, s.tint * 2 + s.id);
    m.set(K.lacquer(0x2a2440)).at(0, -y * 0.45, 0, () => m.cyl(r, y * 1.1, 30, { b: 0.14 }));
    m.set(K.glow(c, 1.7)).at(0, y * 0.14, 0, () => m.torus(r * 0.9, 0.08, 32, 6));
    m.set(K.lacquer(c)).at(0, y * 0.5, 0, () => m.cyl(r * 0.86, y * 0.98, 30, { b: 0.14 }));
    skin(m, s, L, c, 0.8);
  },
  muffin(m, s, L) {
    const r = s.hx, y = s.hy, c = calm(L, s.tint * 2 + 1), n = 18;
    m.set(card(c)).lathe([[r * 0.72, -y], [r * 0.96, y * 0.3]], 26);
    m.set(card(K.lighter(c, 0.6)));
    ring(m, n, r * 0.85, -y * 0.34, () => m.box(r * 0.12, y * 1.28, 0.1, { b: 0.03 }), 0, 0);
    m.set(K.paintOf(0xd8964a, { c2: 0xb06c28, rough: 0.8, pat: K.STONE })).lathe([
      [r * 0.9, y * 0.18], [r * 1.05, y * 0.42], [r * 1.02, y * 0.72], [r * 0.84, y - 0.05],
    ], 26);
    skin(m, s, L, c, 0.8);
  },
  jellyfish(m, s, L) {
    const r = s.hx, y = s.hy, c = calm(L, s.tint * 2 + s.id);
    m.set(K.glass(K.lighter(c, 0.2))).lathe([
      [r * 0.7, -y * 0.5], [r * 1.02, -y * 0.42], [r * 1.0, y * 0.2], [r * 0.82, y - 0.04],
    ], 26);
    m.set(K.plain(K.lighter(c, 0.5), 0.3));
    ring(m, 14, r * 0.96, -y * 0.42, () => m.ball(0.19, 7, { sy: 0.8 }));
    ring(
      m, 8, r * 0.6, -y * 0.5,
      (i) =>
        m.tube(
          [0, 1, 2, 3, 4, 5].map((k) => [Math.sin(k * 1.3 + i) * 0.13, -k * 0.34, Math.cos(k + i) * 0.1]), 0.075, 5,
          { taper: (u) => 1 - u * 0.75 },
        ),
    );
    skin(m, s, L, c, 0.78);
  },
  pincushion(m, s, L) {
    const r = s.hx, y = s.hy, c = calm(L, s.tint * 2 + s.id);
    m.set(K.felt(c)).lathe([
      [r * 0.8, -y], [r * 1.0, -y * 0.5], [r * 1.04, 0], [r * 0.98, y * 0.55], [r * 0.8, y - 0.04],
    ], 26);
    m.set(L.trim);
    ring(
      m, 8, 0, 0,
      () =>
        m.tube(
          [
            [0, -y, r * 0.8], [0, -y * 0.5, r * 1.01], [0, 0, r * 1.05], [0, y * 0.55, r * 0.99],
            [0, y - 0.04, r * 0.8],
          ],
          0.04, 5,
        ),
    );
    ring(m, 9, r * 0.98, y * 0.4, (i) => {
      m.set(L.metal2);
      rod(m, [0, 0, -0.2], [0, 0.26, 0.3], 0.022, 5);
      m.set(K.lacquer(hue(L, i))).at(0, 0.28, 0.33, () => m.ball(0.1, 7));
    }, 0.2);
    skin(m, s, L, c, 0.76);
  },
  dicecup(m, s, L) {
    const r = s.hx, y = s.hy, c = calm(L, s.tint + 1);
    m.set(K.paintOf(K.darker(c, 0.1), { c2: K.darker(c, 0.35), rough: 0.55, pat: K.STONE })).lathe([
      [r * 1.08, -y], [r * 0.95, y - 0.12],
    ], 30);
    m.set(L.gold);
    m.at(0, -y + 0.1, 0, () => m.cyl(r * 1.13, 0.2, 30, { b: 0.06 }));
    m.at(0, y - 0.12, 0, () => m.cyl(r, 0.22, 30, { b: 0.06 }));
    [PIC.spade, PIC.heart, PIC.club, PIC.diamond].forEach((p, i) =>
      m.set(K.inked(K.darker(c, 0.1), 0xffe0a0, 0.4)).at(
        0, 0, 0, () => m.at(0, -0.06, r * 1.045, () => m.stamp(y * 0.52, p, { seg: 16 }), { rx: Math.PI / 2 }),
        { ry: (i / 4) * TAU },
      )
    );
    skin(m, s, L, c, 0.84);
  },
  pumpkin(m, s, L) {
    const r = s.hx, y = s.hy, c = [0xff8424, 0xf06a14, 0xffa030][s.id % 3];
    m.set(K.plain(c, 0.45));
    ring(m, 10, r * 0.6, -0.05, () => m.ball(r * 0.44, 10, { sy: (y * 0.98) / (r * 0.44) }));
    // It has a face, for whoever is running at it.
    m.set(K.glow(0xffc23a, 2.2));
    for (const k of [1, -1])
      m.at(k * r * 0.3, y * 0.24, -r * 0.985, () => m.cut([[-0.17, -0.14], [0.17, -0.14], [0, 0.17]], 0.1), {
        ry: k * -0.3,
      });
    m.at(
      0, -y * 0.34, -r * 1.0,
      () =>
        m.cut([
          [-0.5, 0.12], [-0.36, -0.12], [-0.18, -0.02], [0, -0.17], [0.18, -0.02], [0.36, -0.12], [0.5, 0.12],
          [0.26, 0.05], [0, 0.0], [-0.26, 0.05],
        ], 0.12),
    );
    skin(m, s, L, K.darker(c, 0.1), 0.74);
  },
  concertina(m, s, L) {
    const r = s.hx, y = s.hy, c = calm(L, s.tint * 2 + s.id), n = 6, h = (y * 2 - 0.12) / n;
    for (let i = 0; i < n; i += 1)
      m.set(card(i % 2 ? K.lighter(c, 0.5) : c)).at(
        0, -y + h * (i + 0.5), 0, () => m.lathe([[r * 0.76, -h / 2], [r * 0.98, 0], [r * 0.76, h / 2]], 8),
        { ry: i * 0.12 },
      );
    m.set(card(0xfffaf0)).at(0, y - 0.06, 0, () => m.cyl(r, 0.1, 26, { b: 0.015 }));
    skin(m, s, L, c, 0.84);
  },
  blossom(m, s, L) {
    const r = s.hx, y = s.hy, c = [0xf06aa0, 0xff8a3a, 0xa07af0, 0xffd04a][(s.tint + s.id) % 4];
    m.set(K.plain(0x3f8a4a, 0.6)).lathe([[r * 0.2, -y - 0.5], [r * 0.6, -y * 0.2], [r * 0.7, y * 0.3]], 14);
    for (const [n, q, h, k, t] of [[10, 0.82, y * 0.1, 0, 0.34], [10, 0.74, y * 0.55, 0.31, 0.12]]) {
      m.set(K.plain(k ? K.lighter(c, 0.25) : c, 0.55));
      ring(m, n, r * q, h, () => m.at(0, 0, 0, () => m.ball(r * 0.42, 9, { sy: 0.22 }), { rx: t, sx: 0.64 }), k);
    }
    skin(m, s, L, c, 0.62);
  },
  lightdrum(m, s, L) {
    const r = s.hx, y = s.hy, c = hue(L, s.tint * 2 + s.id);
    m.set(K.glass(c)).cyl(r * 0.94, y * 2 - 0.2, 12, { cap: false });
    m.set(L.trim);
    for (const k of [-0.86, 0, 0.86]) m.at(0, k * y, 0, () => m.torus(r * 0.95, 0.06, 28, 6));
    m.set(K.glow(hue(L, s.tint * 2 + 2), 1));
    ring(m, 6, r * 0.95, 0, () => m.box(0.12, y * 1.6, 0.06, { b: 0.02 }));
    skin(m, s, L, c, 0.86);
  },
  coil(m, s, L) {
    const r = s.hx, y = s.hy, n = Math.max(2, Math.round((y * 2) / 0.4)), h = (y * 2 - 0.1) / n;
    m.set(K.rope(0xd8b878));
    for (let i = 0; i < n; i += 1)
      m.at(
        Math.sin(i * 2) * 0.05, -y + h * (i + 0.5), Math.cos(i * 2) * 0.05, () => m.torus(r * 0.82, h * 0.56, 30, 8),
      );
    m.set(K.rope(0xf2dca8)).at(0, y - 0.1, 0, () => m.torus(r * 0.86, 0.13, 30, 7));
    skin(m, s, L, calm(L, s.tint * 2 + 1), 0.8);
  },

  // ---- domes to bounce off. What holds each one up is drawn separately, since it keeps still.
  cupcake(m, s, L) {
    const r = s.hx, y = s.hy, c = K.lighter(hue(L, s.tint * 2), 0.35);
    m.set(card(hue(L, s.tint * 2 + 1))).lathe([[r * 0.72, -y - 0.5], [r * 0.9, -y + 0.06]], 26);
    m.set(card(CREAM));
    ring(m, 20, r * 0.82, -y - 0.22, () => m.box(r * 0.1, 0.52, 0.08, { b: 0.02 }));
    m.set(K.plain(c, 0.3));
    for (const [q, h, w] of [[0.8, -y + 0.16, 0.26], [0.64, y * 0.1, 0.24], [0.42, y * 0.6, 0.22]])
      m.at(0, h, 0, () => m.torus(r * q, r * w * 0.62, 28, 8), { sy: 0.85 });
    m.at(0, y * 0.4, 0, () => m.lathe([[r * 0.5, -0.1], [r * 0.4, y * 0.62], [0, y * 0.78]], 20));
    for (let i = 0; i < 16; i += 1) {
      const a = i * 2.4, q = r * (0.3 + ((i * 5) % 7) * 0.09);
      m.set(K.plain(hue(L, i), 0.3)).at(
        Math.sin(a) * q, y + 0.13 - (q / r) ** 2 * y * 1.1, Math.cos(a) * q, () => m.box(0.07, 0.07, 0.24, { b: 0.03 }),
        { ry: a * 3 },
      );
    }
  },
  parasol(m, s, L) {
    const r = s.hx, y = s.hy, n = 8, c = calm(L, s.tint * 2 + 1), c2 = L.id === "paintshop" ? null : 0xfffaf0;
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * TAU,
        b = ((i + 1) / n) * TAU,
        h = (a + b) / 2,
        at = (q, v, t) => [Math.sin(t) * q * r, v, Math.cos(t) * q * r];
      m.set(K.plain(c2 ? (i % 2 ? c2 : c) : hue(L, i), 0.5));
      for (const [q0, y0, q1, y1, ny] of [
        [1.04, -y + 0.1, 0.72, y * 0.55, 0.9], [0.72, y * 0.55, 0.36, y + 0.12, 2], [0.36, y + 0.12, 0.01, y + 0.22, 4],
      ]) {
        m.quad(
          ...[at(q0, y0, a), at(q0, y0, b), at(q1, y1, b), at(q1, y1, a)].map((p) =>
            m.vert(...p, Math.sin(h), ny, Math.cos(h))
          ),
        );
        m.quad(
          ...[at(q0, y0 - 0.05, a), at(q1, y1 - 0.05, a), at(q1, y1 - 0.05, b), at(q0, y0 - 0.05, b)].map((p) =>
            m.vert(...p, 0, -1, 0)
          ),
        );
      }
      const w = r * Math.tan(Math.PI / n) * 0.94;
      m.at(
        Math.sin(h) * r * 0.985, -y - 0.02, Math.cos(h) * r * 0.985,
        () => m.cut([[-w, 0.16], [-w * 0.8, -0.06], [0, -0.2], [w * 0.8, -0.06], [w, 0.16]], 0.05, { b: 0.01 }), {
          ry: h,
        },
      );
    }
    m.set(L.gold).at(0, y + 0.24, 0, () => m.ball(0.12, 8));
    ring(m, n, r * 1.0, -y + 0.1, () => m.ball(0.07, 6));
  },
  medusa(m, s, L) {
    const r = s.hx, y = s.hy, c = calm(L, s.tint * 2 + s.id);
    m.set(K.glass(c)).lathe([
      [r * 0.8, -y - 0.05], [r * 1.02, -y + 0.1], [r * 0.98, -y + 0.4], [r * 0.74, y], [r * 0.4, y + 0.18],
      [0, y + 0.23],
    ], 30);
    m.set(K.plain(K.lighter(c, 0.55), 0.25));
    ring(m, 18, r * 0.95, -y - 0.02, () => m.ball(0.2, 7, { sy: 0.7 }));
    m.set(K.paintOf(K.lighter(c, 0.45), { rough: 0.1, glow: 0.25 }));
    ring(m, 5, r * 0.36, y + 0.12, () => m.ball(r * 0.17, 9, { sy: 0.4 }));
  },
  biodome(m, s, L) {
    const r = s.hx, y = s.hy, c = calm(L, s.tint * 2);
    m.set(L.trim).at(0, -y + 0.12, 0, () => m.cyl(r * 1.02, 0.3, 32, { b: 0.08 }));
    m.set(K.glass(c)).lathe([
      [r * 0.94, -y + 0.24], [r * 0.86, y * 0.4], [r * 0.58, y + 0.08], [r * 0.3, y + 0.19], [0, y + 0.22],
    ], 28);
    m.set(L.metal);
    ring(
      m, 8, 0, 0,
      () =>
        m.tube(
          [[0, -y + 0.24, r * 0.95], [0, y * 0.4, r * 0.87], [0, y + 0.09, r * 0.58], [0, y + 0.22, r * 0.16]], 0.045,
          5,
        ),
    );
    m.at(0, y + 0.21, 0, () => m.cyl(r * 0.16, 0.06, 14));
    m.set(K.glow(0xffe8a0, 1.4));
    ring(m, 12, r * 1.02, -y + 0.12, () => m.ball(0.07, 6));
  },
  gong(m, s, L) {
    const r = s.hx, y = s.hy, p = s.tint % 2 ? L.metal2 : L.gold;
    m.set(p).lathe([
      [r * 1.04, -y - 0.12], [r * 0.98, -y + 0.1], [r * 0.8, y * 0.5], [r * 0.52, y + 0.12], [r * 0.24, y + 0.2],
      [0, y + 0.21],
    ], 34);
    m.set(L.trim);
    m.at(0, -y + 0.02, 0, () => m.torus(r * 1.0, 0.07, 34, 6));
    m.at(0, y * 0.52, 0, () => m.torus(r * 0.79, 0.04, 30, 5));
    m.set(K.lacquer(calm(L, s.tint + 1))).at(
      0, y + 0.1, 0, () => m.lathe([[r * 0.42, 0], [r * 0.3, 0.09], [0, 0.13]], 22),
    );
    m.set(DARK).at(0, -y - 0.3, 0, () => m.ball(0.22, 9));
  },
  puff(m, s, L) {
    const r = s.hx, y = s.hy, c = K.lighter(hue(L, s.tint * 2), 0.45);
    m.set(K.felt(c)).lathe([
      [r * 0.76, -y - 0.05], [r * 1.0, -y + 0.16], [r * 0.98, y * 0.2], [r * 0.7, y + 0.02], [r * 0.34, y + 0.18],
      [0, y + 0.21],
    ], 30);
    m.set(K.felt(K.lighter(c, 0.5)));
    ring(m, 16, r * 0.92, -y + 0.1, (i) => m.ball(0.24, 7, { sy: 0.8 + (i % 2) * 0.2 }));
    m.set(L.gold).at(0, y + 0.18, 0, () => m.cyl(r * 0.2, 0.09, 18, { b: 0.03 }));
    m.set(K.glass(hue(L, s.tint * 2 + 1))).at(0, y + 0.22, 0, () => m.ball(r * 0.13, 10, { sy: 0.6 }));
  },
  darner(m, s, L) {
    const r = s.hx, y = s.hy, c = calm(L, s.tint * 2 + 1), n = 8;
    m.set(K.felt(c)).lathe([
      [r * 0.86, -y], [r * 1.02, -y + 0.2], [r * 0.94, y * 0.2], [r * 0.66, y + 0.04], [r * 0.32, y + 0.18],
      [0, y + 0.21],
    ], 32);
    m.set(L.trim);
    ring(
      m, n, 0, 0,
      () =>
        m.tube(
          [[0, -y + 0.2, r * 1.03], [0, y * 0.2, r * 0.95], [0, y + 0.05, r * 0.67], [0, y + 0.2, r * 0.3]], 0.035, 5,
        ),
    );
    m.set(K.lacquer(calm(L, s.tint * 2 + 3))).at(0, y + 0.2, 0, () => m.cyl(r * 0.26, 0.1, 18, { b: 0.04 }));
    m.set(K.plain(INK));
    corners(0.1, 0.1, (a, b) => m.at(a, y + 0.255, b, () => m.box(0.07, 0.01, 0.07, { b: 0.002 })));
  },
  toadstool(m, s, L) {
    const r = s.hx,
      y = s.hy,
      c = [0x5a3a8a, 0x3a6a5a, 0x8a3a6a][s.tint % 3],
      g = [0x9aff6a, 0xffb04a, 0x6affd8][s.tint % 3];
    m.set(K.plain(K.darker(g, 0.5), 0.7)).lathe([[r * 0.24, -y - 0.16], [r * 0.94, -y + 0.06]], 28);
    m.set(K.plain(c, 0.3)).lathe([
      [r * 0.9, -y], [r * 1.04, -y + 0.14], [r * 1.0, -y + 0.38], [r * 0.82, y], [r * 0.5, y + 0.16], [0, y + 0.21],
    ], 34);
    m.set(K.glow(g, 1.5));
    for (let i = 0; i < 11; i += 1) {
      const a = i * 2.4, q = i ? 0.3 + ((i * 3) % 5) * 0.13 : 0;
      m.at(
        Math.sin(a) * r * q, y + 0.2 - q ** 2.4 * (y + 0.32), Math.cos(a) * r * q,
        () => m.ball(r * (0.08 + (i % 3) * 0.025), 8, { sy: 0.45 }), { ry: a, rx: q * 0.7 },
      );
    }
  },
  papercap(m, s, L) {
    const r = s.hx, y = s.hy, c = calm(L, s.tint * 2 + 1), n = 10;
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * TAU,
        b = ((i + 1) / n) * TAU,
        h = (a + b) / 2,
        at = (q, v, t) => [Math.sin(t) * q * r, v, Math.cos(t) * q * r];
      m.set(card(i % 2 ? c : K.lighter(c, 0.18)));
      for (const [q0, y0, q1, y1, ny] of [
        [0.8, -y, 1.03, -y + 0.2, -0.5], [1.03, -y + 0.2, 0.7, y * 0.7, 0.8], [0.7, y * 0.7, 0.01, y + 0.21, 3],
      ])
        m.quad(
          ...[at(q0, y0, a), at(q0, y0, b), at(q1, y1, b), at(q1, y1, a)].map((p) =>
            m.vert(...p, Math.sin(h), ny, Math.cos(h))
          ),
        );
      if (i % 2)
        m.set(card(0xfffaf0)).at(
          Math.sin(h) * r * 0.84, y * 0.32, Math.cos(h) * r * 0.84, () => m.cyl(r * 0.13, 0.04, 14, { b: 0.006 }),
          { ry: h, rx: 0.85 },
        );
    }
    m.set(card(0xfffaf0)).at(0, y + 0.2, 0, () => m.cyl(r * 0.2, 0.04, 16, { b: 0.006 }));
  },
  pixelcap(m, s, L) {
    const r = s.hx, y = s.hy, c = hue(L, s.tint * 2);
    const w = (q, h0, h1, p) =>
      m.set(p).at(0, (h0 + h1) / 2, 0, () => {
        m.box(r * q * 1.5, h1 - h0, r * q * 1.5, { b: 0.02 });
        m.box(r * q * 1.94, h1 - h0, r * q * 0.96, { b: 0.02 });
        m.box(r * q * 0.96, h1 - h0, r * q * 1.94, { b: 0.02 });
      });
    w(1, -y, -y + 0.34, K.lacquer(c));
    w(0.88, -y + 0.34, y * 0.55, K.lacquer(K.lighter(c, 0.14)));
    w(0.62, y * 0.55, y + 0.12, K.lacquer(K.lighter(c, 0.28)));
    m.set(K.plain(0xffffff, 0.3));
    m.at(0, y + 0.13, 0, () => m.box(r * 0.44, 0.05, r * 0.44, { b: 0.01 }));
    for (let i = 0; i < 4; i += 1)
      m.at(0, 0, 0, () => m.at(0, y * 0.05, r * 0.84, () => m.box(r * 0.36, y * 0.8, 0.08, { b: 0.01 })), {
        ry: i * Math.PI / 2,
      });
  },
  boiledegg(m, s) {
    const r = s.hx, y = s.hy;
    m.set(K.plain(0xffe9cf, 0.4)).lathe([
      [r * 0.92, -y - 0.2], [r * 1.0, -y + 0.1], [r * 0.92, y * 0.3], [r * 0.62, y + 0.05], [r * 0.3, y + 0.18],
      [0, y + 0.21],
    ], 32);
    m.set(K.plain(0xe0b890, 0.6));
    for (let i = 0; i < 14; i += 1) {
      const a = i * 2.4, q = 0.2 + ((i * 3) % 7) * 0.11;
      m.at(
        Math.sin(a) * r * q, y + 0.195 - q ** 2.6 * (y + 0.2), Math.cos(a) * r * q,
        () => m.ball(0.045 + (i % 3) * 0.02, 5, { sy: 0.5 }),
      );
    }
    m.set(K.plain(0xffb01e, 0.14)).at(
      0, y + 0.17, 0, () => m.lathe([[r * 0.42, -0.06], [r * 0.38, 0.04], [r * 0.2, 0.08], [0, 0.09]], 20),
    );
  },
  showercap(m, s, L) {
    const r = s.hx, y = s.hy, c = calm(L, s.tint * 2 + 1);
    m.set(K.dots(K.lighter(c, 0.25), 0xffffff, 0.8, 0.2)).lathe([
      [r * 0.94, -y + 0.12], [r * 1.0, -y + 0.4], [r * 0.86, y * 0.5], [r * 0.56, y + 0.1], [0, y + 0.21],
    ], 32);
    m.set(K.plain(0xffffff, 0.3));
    ring(m, 22, r * 0.97, -y + 0.06, (i) => m.ball(0.17, 7, { sy: 0.7 + (i % 2) * 0.3 }));
  },
  pawn(m, s, L) {
    const r = s.hx,
      y = s.hy,
      p = s.tint % 2 ? K.varnish(0xf2dcae, 0xd8b67a) : K.varnish(0x6a3a26, 0x40201a),
      q = s.tint % 2 ? K.varnish(0x6a3a26) : K.varnish(0xf2dcae, 0xd8b67a);
    m.set(q).at(0, -y + 0.1, 0, () => m.cyl(r * 1.02, 0.26, 32, { b: 0.1 }));
    m.set(p).lathe(
      [[r * 0.94, -y + 0.2], [r * 0.9, y * 0.3], [r * 0.62, y + 0.05], [r * 0.3, y + 0.18], [0, y + 0.21]], 32,
    );
    m.set(L.gold).at(0, y * 0.35, 0, () => m.torus(r * 0.89, 0.05, 32, 5));
    m.set(K.felt(0x1f7a58)).at(0, y + 0.16, 0, () => m.lathe([[r * 0.34, 0], [r * 0.24, 0.05], [0, 0.07]], 18));
  },
  buoy(m, s, L) {
    const r = s.hx, y = s.hy, c = calm(L, s.tint * 2 + 1);
    m.set(K.plain(c, 0.35)).lathe([[r * 0.8, -y - 0.1], [r * 1.0, -y + 0.16], [r * 0.95, y * 0.2]], 30);
    m.set(K.plain(CREAM, 0.35)).lathe([[r * 0.95, y * 0.2], [r * 0.7, y + 0.02]], 30);
    m.set(K.plain(c, 0.35)).lathe([[r * 0.7, y + 0.02], [r * 0.32, y + 0.17], [0, y + 0.2]], 30);
    m.set(L.trim).at(0, -y + 0.1, 0, () => m.torus(r * 1.0, 0.1, 32, 7));
    m.set(L.gold).at(0, y + 0.24, 0, () => m.torus(0.16, 0.05, 14, 6), { rx: Math.PI / 2 });
  },
  kitedome(m, s, L) {
    const r = s.hx, y = s.hy;
    m.at(0, 0, 0, () => {
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * TAU,
          b = ((i + 1) / 12) * TAU,
          h = (a + b) / 2,
          at = (q, v, t) => [Math.sin(t) * q * r, v, Math.cos(t) * q * r];
        m.set(K.glass(hue(L, i + s.tint)));
        for (const [q0, y0, q1, y1, ny] of [
          [1, -y, 0.94, y * 0.1, 0.2], [0.94, y * 0.1, 0.5, y + 0.12, 1.6], [0.5, y + 0.12, 0.01, y + 0.21, 5],
        ])
          m.quad(
            ...[at(q0, y0, a), at(q0, y0, b), at(q1, y1, b), at(q1, y1, a)].map((p) =>
              m.vert(...p, Math.sin(h), ny, Math.cos(h))
            ),
          );
      }
    });
    m.set(L.trim);
    m.at(0, -y + 0.04, 0, () => m.torus(r, 0.07, 24, 6));
    m.at(0, y + 0.1, 0, () => m.torus(r * 0.5, 0.04, 12, 5));
  },

  // ---- things to run along the top of while they roll. Their length is up the page here.
  bark(m, s, L) {
    const r = s.hx, y = s.hy, c = L.id === "ghosttrain" ? [0x5a4a56, 0x2e2430] : [0x8a5c3c, 0x54361f];
    m.set(K.wood(...c, 0.7)).cyl(r * 0.97, y * 2, 22, { cap: false });
    m.set(K.wood(K.lighter(c[0], 0.15), c[1]));
    for (let i = 0; i < 11; i += 1) {
      const a = i * 0.571 + s.id;
      m.at(
        Math.sin(a) * r * 0.96, ((i * 5) % 7 / 3 - 1) * y * 0.4, Math.cos(a) * r * 0.96,
        () => m.box(0.24, y * 1.1, 0.16, { b: 0.06 }), { ry: a },
      );
    }
    for (let i = 0; i < 7; i += 1) {
      const a = i * 2.1, h = ((i + 0.5) / 7 * 2 - 1) * (y - 0.5);
      m.set(L.id === "ghosttrain" ? K.glow(0x9aff6a, 1.1) : L.id === "snowglobe" ? K.frost(0xffffff) : K.felt(0x7aa83e))
        .at(Math.sin(a) * r * 0.94, h, Math.cos(a) * r * 0.94, () => m.ball(0.42, 8), { ry: a, sz: 0.3 });
    }
    caps(m, s, (k) => {
      m.set(K.wood(0xe8c896, 0xc09a62)).cyl(r * 0.97, 0.12, 24, { b: 0.03 });
      m.set(K.plain(0xa87a4a, 0.8));
      for (const q of [0.3, 0.55, 0.8]) m.at(0, k * 0.06, 0, () => m.torus(r * q, 0.025, 24, 4));
    });
  },
  swissroll(m, s, L) {
    const r = s.hx, y = s.hy, c = K.lighter(hue(L, s.tint * 2), 0.42);
    m.set(K.stone(0xeec07a, 0xcf9650)).cyl(r * 0.96, y * 2, 28, { cap: false });
    m.set(K.plain(c, 0.2));
    ring(m, 5, r * 0.95, 0, (i) => m.box(r * 0.62, y * 2 - 0.5 - (i % 2) * 0.5, 0.09, { b: 0.04 }));
    for (let i = 0; i < 24; i += 1) {
      const a = Math.floor(i / 5) * (TAU / 5) + ((i % 3) - 1) * 0.16;
      m.set(K.plain(hue(L, i), 0.3)).at(
        Math.sin(a) * r * 1.0, ((i * 0.618) % 1 * 2 - 1) * (y - 0.6), Math.cos(a) * r * 1.0,
        () => m.box(0.22, 0.07, 0.05, { b: 0.02 }), { ry: a, rz: i },
      );
    }
    caps(m, s, () => {
      m.set(K.inked(0xf8d99c, K.lighter(hue(L, s.tint * 2), 0.1), 0.6)).cyl(r * 0.95, 0.08, 26, { b: 0.02 });
    }, (k) => m.stamp(r * 0.92, PIC.spiral, { lift: 0.045 }));
  },
  cask(m, s, L) {
    const r = s.hx, y = s.hy, n = 12;
    for (let i = 0; i < n; i += 1) {
      m.off = i * 6.1 + s.id;
      m.set(i % 3 ? K.varnish(0xa8703e, 0x7a4a26) : K.varnish(0xd8b07a, 0xa87e4a)).at(
        0, 0, 0, () => m.at(0, 0, r * 0.955, () => m.box(TAU * r / n * 1.0, y * 2, 0.12, { b: 0.04, grain: "y" })),
        { ry: (i / n) * TAU },
      );
    }
    m.off = 0;
    m.set(K.metal(0x5a5e62, 0.42));
    for (const k of [-0.9, -0.45, 0.45, 0.9]) m.at(0, k * y, 0, () => m.cyl(r * 1.02, 0.2, 30, { cap: false }));
    caps(m, s, () => {
      m.set(L.top).cyl(r * 0.92, 0.12, 26, { b: 0.03 });
    }, () => {
      m.set(K.inked(L.hex.top, 0x5a3620, 0.7)).stamp(r * 0.6, PIC.anchor, { lift: 0.066 });
    });
  },
  pipe(m, s, L) {
    const r = s.hx, y = s.hy, c = calm(L, s.tint * 2 + 1);
    m.set(L.metal2).cyl(r * 0.95, y * 2, 30, { cap: false });
    m.set(K.tin(c));
    ring(m, 4, r * 0.95, 0, () => m.box(r * 0.5, y * 2 - 0.8, 0.07, { b: 0.03 }));
    m.set(L.trim);
    for (const k of [-1, -0.34, 0.34, 1]) m.at(0, k * (y - 0.14), 0, () => m.cyl(r * 1.02, 0.24, 30, { b: 0.05 }));
    m.set(DARK);
    for (const k of [1, -1]) ring(m, 8, r * 1.02, k * (y - 0.14), () => m.ball(0.07, 6));
    caps(m, s, () => {
      m.set(L.body).cyl(r * 0.9, 0.1, 26, { b: 0.03 });
      m.set(L.gold).cyl(r * 0.4, 0.22, 18, { b: 0.05 });
    });
  },
  waxcrayon(m, s, L) {
    const r = s.hx, y = s.hy, c = calm(L, s.tint * 2);
    m.set(K.plain(K.lighter(c, 0.35), 0.75)).cyl(r * 0.98, y * 2 - 0.8, 30, { cap: false });
    m.set(K.plain(c, 0.45));
    ring(m, 6, r * 0.97, 0, () => m.box(r * 0.34, y * 2 - 2.2, 0.07, { b: 0.03 }));
    m.set(K.plain(INK, 0.7));
    for (const k of [-0.72, 0.72])
      for (const e of [-0.12, 0.12]) m.at(0, k * y + e, 0, () => m.cyl(r * 0.995, 0.09, 30, { cap: false }));
    m.set(K.plain(c, 0.45));
    for (const k of [1, -1]) m.at(0, k * (y - 0.2), 0, () => m.cyl(r * 0.92, 0.4, 28, { b: 0.1 }));
    caps(m, s, () => m.set(K.plain(c, 0.45)).cyl(r * 0.5, 0.3, 20, { b: 0.1 }));
  },
  bolster(m, s, L) {
    const r = s.hx, y = s.hy, c = K.lighter(calm(L, s.tint * 2 + 1), 0.25), n = 10;
    m.set(K.felt(c)).cyl(r * 0.96, y * 2, 28, { cap: false });
    m.set(K.felt(0xffffff));
    ring(m, n / 2, r * 0.95, 0, () => m.box(r * 0.3, y * 2 - 0.3, 0.09, { b: 0.04 }));
    m.set(K.rope(0xffffff));
    for (const k of [-0.6, 0.6]) m.at(0, k * y, 0, () => m.torus(r * 0.98, 0.09, 28, 6));
    caps(m, s, () => {
      m.set(K.inked(K.lighter(c, 0.6), c, 0.95)).cyl(r * 0.96, 0.1, 26, { b: 0.05 });
    }, () => m.stamp(r * 0.88, PIC.spiral, { lift: 0.055 }));
  },
  cloth(m, s, L) {
    const r = s.hx, y = s.hy, c = calm(L, s.tint * 2 + 1), c2 = K.lighter(c, 0.7);
    m.set([K.dots(c, c2, 0.8, 0.95), K.checks(c, c2, 0.6, 0.95), K.stripesOf(c, c2, 0.4, 0.95)][s.tint % 3]).cyl(
      r * 0.96, y * 2 - 0.3, 30, { cap: false },
    );
    m.set(L.trim).at(0, 0, r * 0.94, () => m.box(0.14, y * 2 - 0.3, 0.12, { b: 0.05 }));
    m.at(0, 0, -r * 0.94, () => m.box(0.14, y * 2 - 0.3, 0.12, { b: 0.05 }));
    for (const k of [1, -1]) m.at(0, k * (y - 0.14), 0, () => m.set(K.felt(c2)).cyl(r * 0.97, 0.12, 30, { b: 0.04 }));
    caps(m, s, () => {
      m.set(K.inked(0xe8d2a8, 0xb08a5a, 0.9)).cyl(r * 0.55, 0.2, 22, { b: 0.04 });
    }, () => m.stamp(r * 0.5, PIC.spiral, { lift: 0.106 }));
  },
  rollingpin(m, s, L) {
    const r = s.hx, y = s.hy;
    m.set(K.varnish(0xe8bd80, 0xc8945a)).cyl(r * 0.97, y * 2, 28, { b: 0.16 });
    m.set(K.plain(0xfffaf0, 0.7));
    ring(m, 5, r * 0.96, 0, (i) => {
      for (let k = 0; k < 4; k += 1)
        m.at(0, ((k + 0.5) / 4 * 2 - 1) * (y - 0.4) + (i % 2) * 0.3, 0, () => m.box(r * 0.5, 0.14, 0.05, { b: 0.02 }), {
          rz: 0.5,
        });
    });
    caps(m, s, () => {
      m.set(L.body).cyl(r * 0.44, 0.36, 20, { b: 0.1 });
      m.at(0, 0, 0, () => m.ball(r * 0.4, 14, { sy: 1.6 }));
    });
  },
  rock(m, s, L) {
    const r = s.hx, y = s.hy, c = [0xff8ab8, 0x7ad0f0, 0xffd04a, 0x9ae08a][s.tint % 4];
    m.set(K.plain(c, 0.12)).cyl(r * 0.96, y * 2, 28, { cap: false });
    m.set(K.plain(0xffffff, 0.14));
    ring(m, 4, r * 0.95, 0, () => m.box(r * 0.42, y * 2, 0.07, { b: 0.03 }));
    m.set(K.plain(K.darker(c, 0.15), 0.2));
    ring(m, 4, r * 0.955, 0, () => m.box(r * 0.12, y * 2, 0.06, { b: 0.02 }), TAU / 8);
    caps(m, s, () => {
      m.set(K.plain(c, 0.14)).cyl(r * 0.96, 0.08, 28, { b: 0.03 });
      m.set(K.inked(0xffffff, K.darker(c, 0.1), 0.2));
    }, () => {
      m.set(K.inked(0xffffff, 0xe0407a, 0.2)).stamp(r * 0.8, PIC.sun, { lift: 0.045 });
    });
  },
  scope(m, s, L) {
    const r = s.hx, y = s.hy, n = 7;
    for (let i = 0; i < n; i += 1)
      m.set(i % 2 ? L.metal : K.lacquer(0x2a1a4a)).at(
        0, ((i + 0.5) / n * 2 - 1) * y, 0, () => m.cyl(r * (i % 2 ? 1 : 0.95), (y * 2) / n + 0.01, 28, { cap: false }),
      );
    ring(m, 6, r * 0.95, 0, (i) => m.set(K.glass(hue(L, i + s.tint))).box(r * 0.3, y * 2 - 0.5, 0.1, { b: 0.04 }));
    caps(
      m, s, () => m.set(L.metal).cyl(r, 0.14, 30, { b: 0.05 }),
      () => m.pie(r * 0.88, 12, [0, 1, 2, 3].map((i) => K.glow(hue(L, i + s.tint), 0.9)), { lift: 0.08, seg: 2 }),
    );
  },
  column(m, s, L) {
    const r = s.hx, y = s.hy, n = 14;
    m.set(K.stone(0xe8ddc8, 0xc4b498)).cyl(r * 0.86, y * 2, 26, { cap: false });
    m.set(K.stone(0xf6eedc, 0xd6c8ac));
    ring(m, n, r * 0.87, 0, () => m.box(r * 0.24, y * 2 - 0.6, 0.18, { b: 0.07 }));
    for (const k of [1, -1]) {
      m.at(0, k * (y - 0.16), 0, () => m.cyl(r * 1.02, 0.32, 28, { b: 0.1 }));
      m.at(0, k * (y - 0.42), 0, () => m.torus(r * 0.92, 0.1, 28, 6));
    }
    for (let i = 0; i < 8; i += 1) {
      const a = i * 2.4;
      m.set(K.plain(i % 2 ? 0x4ab88a : hue(L, i), 0.5)).at(
        Math.sin(a) * r * 0.95, ((i + 0.5) / 8 * 2 - 1) * (y - 0.7), Math.cos(a) * r * 0.95, () => m.ball(0.17, 7),
        { ry: a, sz: 0.5 },
      );
    }
    caps(m, s, () => m.set(K.stone(0xf6eedc, 0xd6c8ac)).cyl(r * 0.8, 0.14, 26, { b: 0.05 }));
  },
  roller(m, s, L) {
    const r = s.hx, y = s.hy, c = hue(L, s.tint * 2);
    m.set(K.felt(c)).cyl(r * 0.96, y * 2 - 0.3, 28, { b: 0.2 });
    m.set(wet(K.lighter(c, 0.25)));
    ring(m, 5, r * 0.94, 0, (i) => m.box(r * 0.36, y * 2 - 1.2 - (i % 2), 0.12, { b: 0.05 }));
    caps(m, s, () => {
      m.set(L.metal).cyl(r * 0.62, 0.2, 22, { b: 0.06 });
      ring(m, 6, r * 0.3, 0, () => m.box(0.1, 0.24, r * 0.6, { b: 0.03 }));
    });
  },
  cylinder(m, s, L) {
    const r = s.hx, y = s.hy;
    m.set(L.gold).cyl(r * 0.96, y * 2, 30, { cap: false });
    m.set(L.metal2);
    for (let i = 0; i < 44; i += 1) {
      const a = i * 2.399 + s.id, h = ((i * 0.618) % 1 * 2 - 1) * (y - 0.4);
      m.at(Math.sin(a) * r * 0.97, h, Math.cos(a) * r * 0.97, () => m.box(0.11, 0.11, 0.12, { b: 0.03 }), { ry: a });
    }
    m.set(K.lacquer(calm(L, s.tint * 2 + 1)));
    ring(m, 4, r * 0.955, 0, () => m.box(0.24, y * 2 - 0.4, 0.05, { b: 0.02 }));
    m.set(L.trim);
    for (const k of [1, -1]) m.at(0, k * (y - 0.1), 0, () => m.cyl(r * 1.01, 0.2, 30, { b: 0.05 }));
    caps(m, s, () => m.set(L.gold).gear(r * 0.9, 0.16, 22, { spokes: 0 }));
  },
  neonroll(m, s, L) {
    const r = s.hx, y = s.hy, n = 8;
    m.set(K.lacquer(0x241a44)).cyl(r * 0.94, y * 2, 30, { cap: false });
    ring(
      m, n, r * 0.94, 0,
      (i) =>
        m.set(i % 2 ? K.glow(hue(L, s.tint * 2), 1.5) : K.lacquer(K.lighter(hue(L, s.tint * 2 + 1), 0.3))).box(
          i % 2 ? 0.12 : r * 0.4, y * 2 - 0.4, 0.09, { b: 0.03 },
        ),
    );
    m.set(L.trim);
    for (const k of [1, -1]) m.at(0, k * (y - 0.1), 0, () => m.torus(r * 0.97, 0.08, 30, 6));
    caps(m, s, () => m.set(K.lacquer(0x3a2a6a)).cyl(r * 0.9, 0.1, 28, { b: 0.03 }), () => {
      m.set(K.inked(0x3a2a6a, hue(L, s.tint * 2 + 2), 0.3)).stamp(r * 0.7, PIC.bolt, { lift: 0.056 });
    });
  },
  chalk(m, s, L) {
    const r = s.hx, y = s.hy, c = calm(L, s.tint * 2 + 1), n = 8;
    ring(m, n, 0, 0, (i) => {
      for (let k = 0; k < 6; k += 1)
        m.set((i + k) % 2 ? K.varnish(0xf2dcae, 0xd8b67a) : K.varnish(K.darker(c, 0.1))).at(
          0, ((k + 0.5) / 6 * 2 - 1) * y, r * 0.91, () => m.box((TAU * r) / n, (y * 2) / 6 - 0.02, 0.16, { b: 0.04 }),
        );
    });
    m.set(L.gold);
    for (const k of [1, -1]) m.at(0, k * (y - 0.06), 0, () => m.cyl(r * 1.01, 0.16, 30, { b: 0.05 }));
    caps(m, s, () => m.set(K.lacquer(c)).cyl(r * 0.94, 0.12, 28, { b: 0.04 }), () => {
      m.set(K.inked(K.lacquer(c).c, CREAM, 0.3)).stamp(r * 0.6, PIC.spade, { lift: 0.066 });
    });
  },

  // ---- things that fly
  biplane(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, c = calm(L, s.tint * 2 + 1), e = hue(L, s.tint * 2 + 2);
    m.set(K.lacquer(c)).at(0, 0, 0, () => m.box(x * 2, y * 2 - 0.04, z * 2, { b: 0.12 }));
    m.set(K.plain(0xfff6e0, 0.35)).at(0, y - 0.02, 0, () => m.box(x * 2 - 0.44, 0.05, z * 2 - 0.44, { b: 0.02 }));
    m.set(K.inked(0xfff6e0, c, 0.3));
    for (const k of [1, -1]) m.at(k * x * 0.52, y + 0.006, 0, () => m.stamp(0.52, PIC.star, { turn: Math.PI }));
    m.set(K.lacquer(e)).at(
      0, -y - 0.32, 0.1,
      () => m.lathe([[0.1, -z - 1.1], [0.34, -z], [0.5, z * 0.4], [0.42, z + 0.4], [0, z + 0.55]], 16), {
        rx: Math.PI / 2,
      },
    );
    m.set(K.lacquer(c));
    m.at(0, -y - 0.1, -z - 0.8, () => m.box(1.5, 0.1, 0.5, { b: 0.04 }));
    m.at(0, 0.12, -z - 0.85, () => m.box(0.1, 0.7, 0.5, { b: 0.04 }));
    m.set(L.wood).at(0, -y - 0.32, z + 0.62, () => {
      m.box(1.7, 0.2, 0.08, { b: 0.03 });
      m.box(0.2, 1.7, 0.08, { b: 0.03 });
    });
    m.set(L.gold).at(0, -y - 0.32, z + 0.66, () => m.ball(0.17, 9));
  },
  sleigh(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, c = calm(L, s.tint * 2 + 1);
    slab(m, L, x * 2, y * 2, z * 2, { body: K.lacquer(c), trim: L.gold, top: K.felt(K.lighter(c, 0.3)) });
    m.set(K.inked(K.lighter(c, 0.3), 0xffffff, 0.8));
    mark(m, 0.8, y + 0.012, PIC.flake);
    for (const k of [1, -1]) {
      m.set(L.gold).tube(
        [
          [k * (x - 0.2), -0.62, -z - 0.2], [k * (x - 0.2), -0.64, z - 0.2], [k * (x - 0.2), -0.5, z + 0.35],
          [k * (x - 0.2), -0.05, z + 0.6], [k * (x - 0.2), 0.22, z + 0.42], [k * (x - 0.2), 0.14, z + 0.2],
        ],
        0.075, 7,
      );
      m.set(K.lacquer(c));
      for (const e of [-0.6, 0.6]) m.at(k * (x - 0.2), -0.4, e * z, () => m.box(0.12, 0.46, 0.2, { b: 0.04 }));
      m.set(L.gold);
      m.at(k * (x - 0.02), -0.02, z + 0.02, () => m.ball(0.12, 8));
    }
  },
  ufo(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, c = hue(L, s.tint * 2 + 1);
    slab(m, L, x * 2, y * 2, z * 2, { trim: L.trim, body: L.metal });
    m.set(K.inked(L.hex.top, c, 0.3));
    mark(m, 0.85, y + 0.012, [PIC.star, PIC.moon, PIC.bolt][s.tint % 3]);
    m.set(L.metal).at(0, -y - 0.1, 0, () => m.lathe([[0, -0.62], [0.7, -0.5], [2.2, -0.1], [2.25, 0], [1.6, 0.1]], 28));
    m.set(K.glow(K.lighter(c, 0.2), 1.8));
    ring(m, 10, 2.15, -y - 0.14, () => m.ball(0.12, 7));
    m.at(0, -y - 0.7, 0, () => m.cyl(0.5, 0.14, 18));
  },
  palette(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    m.set(K.varnish(0xecc690, 0xd0a060)).at(0, 0, 0, () =>
      m.cut(
        Array.from({ length: 28 }, (_, i) => {
          const a = (i / 28) * TAU, q = 1.14 - 0.12 * Math.max(0, Math.cos(a - 0.7)) ** 6;
          return [Math.cos(a) * x * 1.22 * q, Math.sin(a) * z * 1.18 * q];
        }),
        y * 2, { b: 0.07 },
      ), { rx: Math.PI / 2 });
    for (let i = 0; i < 6; i += 1) {
      const a = -0.6 + i * 0.86;
      m.set(wet(hue(L, i + s.tint))).at(
        Math.sin(a) * x * 0.94, y + 0.01, Math.cos(a) * z * 0.92, () => m.ball(0.34, 9, { sy: 0.24 }),
        { ry: a, sx: 1.25 },
      );
    }
    m.set(K.plain(INK, 0.9)).at(-x * 0.62, y + 0.006, -z * 0.8, () => m.cyl(0.26, 0.02, 16, { b: 0.004 }), {
      sz: 0.75,
    });
    m.set(wet(hue(L, s.tint + 3))).at(0.1, y + 0.012, 0, () => m.cyl(0.62, 0.03, 18, { b: 0.012 }));
  },
  burner(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    slab(m, L, x * 2, y * 2, z * 2);
    m.set(K.inked(L.hex.top, calm(L, s.tint + 1), 0.35));
    mark(m, 0.8, y + 0.012, PIC.bolt);
    corners(x - 0.35, z - 0.35, (a, b) => {
      m.set(L.metal2).at(a, -y - 0.22, b, () => m.lathe([[0.32, -0.26], [0.2, 0.1], [0.24, 0.26]], 12));
      m.set(K.glow(0xffa030, 3)).at(a, -y - 0.5, b, () => m.lathe([[0, -0.7], [0.18, -0.16], [0.25, 0]], 9));
    });
    m.set(DARK).at(0, -y - 0.14, 0, () => m.box(x * 1.2, 0.26, z * 1.2, { b: 0.08 }));
  },
  lilo(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, c = calm(L, s.tint * 2 + 1), n = 5, w = (x * 2) / n;
    for (let i = 0; i < n; i += 1)
      m.set(K.paintOf(i % 2 ? 0xffffff : K.lighter(c, 0.15), { rough: 0.16 })).at(
        -x + w * (i + 0.5), 0, 0, () => m.box(w + 0.03, y * 2, z * 2, { b: y * 0.8, grain: "z" }),
      );
    m.set(K.paintOf(c, { rough: 0.16 })).at(
      0, y + 0.02, z - 0.34, () => m.box(x * 2 + 0.05, y * 1.4, 0.6, { b: 0.15 }),
    );
    m.set(K.plain(0xffffff, 0.3)).at(x - 0.3, 0.02, -z - 0.05, () => m.cyl(0.07, 0.12, 8), { rx: Math.PI / 2 });
  },
  blanket(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, c = calm(L, s.tint * 2 + 1);
    m.set(K.felt(CREAM)).box(x * 2, y * 2 - 0.1, z * 2, { b: 0.1 });
    m.set(K.checks(K.lighter(c, 0.1), K.lighter(c, 0.75), 0.5, 0.95)).at(
      0, y - 0.04, 0, () => m.box(x * 2 - 0.26, 0.08, z * 2 - 0.26, { b: 0.03 }),
    );
    m.set(K.felt(c));
    for (const k of [1, -1])
      for (let i = 0; i < 12; i += 1) {
        const u = (i + 0.5) / 12 * 2 - 1;
        rod(m, [u * x, 0, k * z], [u * x, -0.14, k * (z + 0.3)], 0.05, 4);
      }
  },
  wafer(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, c = K.lighter(hue(L, s.tint * 2), 0.4);
    m.set(K.checks(0xf4c98a, 0xe0ac66, 0.42, 0.7));
    for (const k of [1, -1]) m.at(0, k * (y - 0.07), 0, () => m.box(x * 2, 0.14, z * 2, { b: 0.03 }));
    m.set(K.plain(c, 0.3)).box(x * 2 - 0.1, y * 2 - 0.2, z * 2 - 0.1, { b: 0.05 });
    m.set(K.plain(0xfffaf4, 0.35));
    for (const k of [1, -1]) {
      m.at(0, y + 0.004, k * (z - 0.1), () => m.box(x * 2 - 0.1, 0.03, 0.12, { b: 0.01 }));
      m.at(k * (x - 0.1), y + 0.004, 0, () => m.box(0.12, 0.03, z * 2 - 0.1, { b: 0.01 }));
    }
    // Held up by sugared-almond balloons.
    corners(x + 0.1, z + 0.1, (a, b, i, j) => {
      m.set(L.cord);
      rod(m, [a, 0, b], [a * 1.12, 1.5, b * 1.12], 0.018, 4);
      m.set(K.lacquer(hue(L, i + j * 2 + 3 + s.tint))).at(
        a * 1.12, 1.86, b * 1.12, () => m.ball(0.34, 11, { sy: 1.16 }),
      );
    });
  },
  starship(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, c = hue(L, s.tint * 2 + 1), w = 0.5;
    const px = (a, h, b, p, u = 1, v = 1, hh = y * 2) =>
      m.set(p).at(a * w, h, b * w, () => m.box(w * u, hh, w * v, { b: 0.03 }));
    px(0, -0.02, 0, K.lacquer(0xe8e4ff), x * 4, z * 4, y * 2 - 0.04);
    m.set(L.trim);
    for (const k of [1, -1]) m.at(k * (x - 0.05), y - 0.04, 0, () => m.box(0.12, 0.1, z * 2, { b: 0.03 }));
    for (const [a, b, u] of [[0, 3.8, 3], [0, 4.7, 1]]) px(a, -0.04, b, K.lacquer(c), u, 1);
    for (const k of [1, -1]) {
      px(k * 3.8, -0.04, -0.5, K.lacquer(c), 1, 3);
      px(k * 4.7, -0.04, -1.5, K.lacquer(c), 1, 3);
      px(k * 1.5, -0.04, -3.8, K.glow(0xff8a2a, 2.2), 1, 1);
    }
    m.set(K.inked(0xe8e4ff, c, 0.3));
    mark(m, 0.9, y - 0.03, [PIC.bolt, PIC.star, PIC.skull][s.tint % 3]);
  },
  flyingtoast(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    m.set(K.paintOf(0xb8702c, { c2: 0x8a4c1a, rough: 0.8, pat: K.STONE })).box(x * 2, y * 2, z * 2, { b: 0.13 });
    m.set(K.stone(0xf8e2ae, 0xe6bd74)).at(0, y - 0.004, 0, () => m.box(x * 2 - 0.36, 0.04, z * 2 - 0.36, { b: 0.014 }));
    m.set(K.plain(0xffe07a, 0.12)).at(0, y + 0.02, 0, () => m.box(0.9, 0.06, 0.8, { b: 0.025 }), { ry: 0.4 });
    m.set(K.plain(0xffffff, 0.5));
    for (const k of [1, -1])
      for (let i = 0; i < 4; i += 1)
        m.at(
          k * (x + 0.26 + i * 0.2), 0.12 + i * 0.13, -0.3 - i * 0.14, () => m.ball(0.42 - i * 0.05, 9, { sy: 0.26 }),
          { sz: 1.5, rz: k * 0.5 },
        );
  },
  ray(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, c = calm(L, s.tint * 2 + 1);
    m.set(K.plain(K.darker(c, 0.1), 0.35)).at(
      0, -0.08, 0,
      () =>
        m.cut(
          [
            [0, z + 0.5], [-0.6, z + 0.35], [-x - 0.2, z * 0.5], [-x - 1.3, -0.3], [-x - 0.1, -z * 0.8],
            [-0.4, -z - 0.4], [0.4, -z - 0.4], [x + 0.1, -z * 0.8], [x + 1.3, -0.3], [x + 0.2, z * 0.5],
            [0.6, z + 0.35],
          ],
          y * 1.5, { b: 0.09 },
        ),
      { rx: Math.PI / 2, sy: 1, sz: 1, rz: Math.PI },
    );
    m.set(K.dots(K.lighter(c, 0.3), K.lighter(c, 0.7), 0.7, 0.4)).at(
      0, y - 0.06, 0, () => m.box(x * 2 - 0.1, 0.12, z * 2 - 0.1, { b: 0.05 }),
    );
    m.set(L.trim);
    for (const k of [1, -1]) {
      m.at(0, y - 0.03, k * (z - 0.08), () => m.box(x * 2, 0.09, 0.12, { b: 0.03 }));
      m.at(k * (x - 0.06), y - 0.03, 0, () => m.box(0.12, 0.09, z * 2, { b: 0.03 }));
    }
    for (const k of [1, -1]) {
      m.set(K.plain(0xffffff, 0.2)).at(k * 0.62, 0.1, z + 0.3, () => m.ball(0.17, 9));
      m.set(K.plain(INK, 0.1)).at(k * 0.66, 0.15, z + 0.42, () => m.ball(0.08, 7));
    }
    m.set(K.plain(K.darker(c, 0.1), 0.35)).tube(
      [[0, -0.08, -z - 0.3], [0.1, -0.05, -z - 1.1], [-0.12, 0.05, -z - 1.9]], 0.09, 6, { taper: (u) => 1.1 - u * 0.8 },
    );
  },
  quilt(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, n = 3;
    m.set(L.trim).box(x * 2, y * 2 - 0.02, z * 2, { b: 0.11 });
    for (let i = 0; i < n; i += 1)
      for (let j = 0; j < n; j += 1) {
        const c = calm(L, i * 2 + j * 3 + s.tint), w = (x * 2 - 0.3) / n, d = (z * 2 - 0.3) / n;
        m.set((i + j) % 2 ? K.felt(K.lighter(c, 0.2)) : K.dots(c, CREAM, 0.4, 0.95)).at(
          -x + 0.15 + w * (i + 0.5), y - 0.02, -z + 0.15 + d * (j + 0.5),
          () => m.box(w - 0.05, 0.09, d - 0.05, { b: 0.04 }),
        );
      }
    m.set(K.inked(0xfff8ec, hue(L, s.tint), 0.9));
    mark(m, 0.42, y + 0.03, PIC.heart);
    m.set(L.gold);
    corners(x, z, (a, b) => m.at(a, -0.1, b, () => m.ball(0.12, 7)));
  },
  ace(m, s, L) {
    const { hx: x, hy: y, hz: z } = s,
      k0 = s.tint % 4,
      ink = k0 % 2 ? 0xc8283a : INK,
      cell = [PIC.spade, PIC.heart, PIC.club, PIC.diamond][k0],
      p = K.inked(0xf6efdc, ink, 0.3);
    m.set(K.plain(0xf6efdc, 0.3)).box(x * 2, y * 2, z * 2, { b: 0.05 });
    m.set(K.lacquer([0x2c4f9a, 0x1f7a58][s.tint % 2])).at(
      0, -y + 0.03, 0, () => m.box(x * 2 - 0.3, 0.09, z * 2 - 0.3, { b: 0.02 }),
    );
    m.set(p);
    mark(m, 0.72, y - 0.002, cell);
    for (const k of [1, -1]) {
      m.at(k * (x - 0.36), y - 0.002, k * (z - 0.4), () => m.stamp(0.24, cell, { turn: k > 0 ? Math.PI : 0, seg: 14 }));
      m.at(
        k * (x - 0.36), y - 0.002, k * (z - 0.9), () => m.print(0.44, 0.44, PIC.letter([0, 10, 16, 9][s.tint % 4])),
        { ry: k > 0 ? Math.PI : 0 },
      );
    }
    m.set(K.plain(ink, 0.4));
    for (const k of [1, -1]) {
      m.at(0, y + 0.002, k * (z - 0.12), () => m.box(x * 2 - 0.24, 0.012, 0.035, { b: 0.002 }));
      m.at(k * (x - 0.12), y + 0.002, 0, () => m.box(0.035, 0.012, z * 2 - 0.24, { b: 0.002 }));
    }
  },
  bat(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, c = [0x4a2e6e, 0x5a2a4e, 0x2e4a5a][s.tint % 3];
    slab(m, L, x * 2, y * 2, z * 2, { body: K.felt(c), top: K.felt(K.lighter(c, 0.22)) });
    m.set(K.inked(K.lighter(c, 0.22), 0xf2ead0, 0.9));
    mark(m, 0.78, y + 0.012, [PIC.moon, PIC.skull][s.tint % 2]);
    for (const k of [1, -1]) {
      m.set(K.felt(c)).at(
        k * x, 0.02, 0,
        () =>
          m.cut(
            [
              [0, 1.2], [0.6, 1.0], [1.7, 1.3], [1.5, 0.5], [1.65, -0.2], [1.15, 0.05], [0.85, -0.6], [0.5, -0.2],
              [0, -0.9],
            ].map(([a, b]) => [k * a, b])[k > 0 ? "reverse" : "slice"](),
            0.09,
          ),
        { rx: Math.PI / 2, rz: 0, ry: 0 },
      );
      m.set(K.glow(0xffc23a, 2)).at(k * 0.4, 0, z + 0.03, () => m.ball(0.13, 8));
      m.set(K.felt(c)).at(k * 0.8, 0.2, z - 0.12, () => m.lathe([[0.2, 0], [0, 0.42]], 7));
    }
  },
  dart(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, c = calm(L, s.tint * 2 + 1), w = card(0xfffaf0), e = card(K.lighter(c, 0.6));
    const flat = (pts, h, p) => m.set(p).at(0, h, 0, () => m.cut(pts, 0.07, { b: 0.01 }), { rx: Math.PI / 2, rz: 0 });
    flat(
      [[-x - 0.25, -z - 0.2], [x + 0.25, -z - 0.2], [x, z], [0, z + 1.5], [-x, z]].map(([a, b]) => [a, b]), y - 0.035,
      w,
    );
    for (const k of [1, -1])
      flat(
        [[k * 0.12, -z - 0.1], [k * (x + 0.1), -z - 0.1], [k * (x - 0.1), z * 0.9], [k * 0.12, z + 1.1]].map((
          [a, b],
        ) => [a, b])[k > 0 ? "slice" : "reverse"](),
        y - 0.0, e,
      );
    m.set(w).at(0, -0.36, 0, () => m.cut([[-z - 0.1, 0.45], [-z + 0.2, -0.3], [z + 1.3, 0.45]], 0.06, { b: 0.01 }), {
      ry: -Math.PI / 2,
    });
    m.set(card(c));
    for (let i = 0; i < 9; i += 1)
      m.at(0, y + 0.036, ((i + 0.5) / 9 * 2 - 1) * z + 0.2, () => m.box(0.06, 0.012, 0.22, { b: 0.002 }));
    m.set(K.inked(K.lighter(c, 0.6), c, 0.95));
    m.at(x * 0.5, y + 0.036, -z * 0.4, () => m.stamp(0.4, PIC.star, { turn: Math.PI }));
  },
  leaf(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, c = [0x5fae4a, 0x7cc04a, 0x4f9a5a][s.tint % 3], pts = [];
    for (let i = 0; i < 30; i += 1) {
      const a = (i / 30) * TAU, q = 1.16 + 0.14 * Math.cos(a * 2 + Math.PI) + (i % 2) * 0.035;
      pts.push([Math.cos(a) * x * q, Math.sin(a) * z * (Math.sin(a) > 0 ? 1.5 : 1.12) * (q - 0.02)]);
    }
    m.set(K.plain(K.darker(c, 0.15), 0.6)).at(0, -0.05, 0, () => m.cut(pts, y * 1.6, { b: 0.07 }), {
      rx: Math.PI / 2,
      rz: Math.PI,
    });
    m.set(K.plain(c, 0.45)).at(
      0, y - 0.07, 0, () => m.cut(pts.map(([a, b]) => [a * 0.95, b * 0.95]), 0.14, { b: 0.04 }),
      { rx: Math.PI / 2, rz: Math.PI },
    );
    m.set(K.plain(K.lighter(c, 0.5), 0.5)).tube([[0, y, -z * 1.3], [0, y + 0.01, 0], [0, y - 0.01, z * 1.1]], 0.06, 5);
    for (const k of [1, -1])
      for (const e of [-0.7, -0.2, 0.3]) m.tube([[0, y, e * z], [k * x * 0.92, y - 0.01, (e + 0.42) * z]], 0.035, 4);
    m.set(K.plain(K.darker(c, 0.2), 0.6)).tube(
      [[0, 0, -z * 1.3], [0, -0.1, -z * 1.6], [0.1, -0.4, -z * 1.75]], 0.09, 6,
    );
    m.set(K.dots(0xff8a2a, INK, 0.3, 0.2)).at(x * 0.95, y + 0.05, -z * 0.55, () => m.ball(0.2, 9, { sy: 0.7 }));
  },
  shard(m, s, L) {
    const { hx: x, hy: y, hz: z } = s,
      c = hue(L, s.tint * 2 + 1),
      hex = [[1.12, 0], [0.72, 1.12], [-0.72, 1.12], [-1.12, 0], [-0.72, -1.12], [0.72, -1.12]].map((
        [a, b],
      ) => [a * x * 1.12, b * z * 1.0]);
    m.set(K.glass(c)).at(0, -0.02, 0, () => m.cut(hex, y * 2 - 0.04, { b: 0.08 }), { rx: Math.PI / 2 });
    hex.forEach(([a, b], i) => {
      const [d, e] = hex[(i + 1) % 6];
      m.set(K.plain(K.lighter(hue(L, s.tint * 2 + i), 0.4), 0.06));
      m.tri(
        m.vert(a * 0.93, y, -b * 0.93, 0, 1, 0), m.vert(d * 0.93, y, -e * 0.93, 0, 1, 0),
        m.vert(0, y + 0.004, 0, 0, 1, 0),
      );
    });
    m.set(L.trim);
    hex.forEach(([a, b], i) => {
      const [d, e] = hex[(i + 1) % 6];
      rod(m, [a * 0.96, y - 0.02, -b * 0.96], [d * 0.96, y - 0.02, -e * 0.96], 0.055, 5);
    });
  },
  lograft(m, s, L) {
    const { hx: x, hy: y, hz: z } = s, n = 6, r = x / n;
    for (let i = 0; i < n; i += 1) {
      m.off = i * 4 + s.id;
      const e = ((i * 5 + s.tint) % 3) * 0.12;
      m.set(i % 2 ? L.top : L.top2).at(
        -x + r * (2 * i + 1), y - r, 0, () => m.tube([[0, 0, -z - e], [0, 0, z + 0.2 - e]], r, 9),
      );
    }
    m.off = 0;
    m.set(L.trim);
    for (const k of [0.7, -0.7]) m.at(0, y - r, k * z, () => m.box(x * 2 + 0.08, r * 2 + 0.08, 0.2, { b: 0.06 }));
    m.set(K.inked(L.hex.top, 0x5a3620, 0.8));
    mark(m, 0.5, y + 0.03, PIC.anchor);
  },
  cloud(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    m.set(K.plain(0xf4f0ea, 0.8)).box(x * 2, y * 2, z * 2, { b: 0.15 });
    m.set(K.plain(0xe2e4f0, 0.85));
    for (let i = 0; i < 14; i += 1) {
      const a = (i / 14) * TAU, q = 0.5 + ((i * 5) % 4) * 0.08;
      m.at(Math.sin(a) * x * 1.05, -0.24, Math.cos(a) * z * 1.05, () => m.ball(q, 9, { sy: 0.74 }));
    }
    m.set(K.inked(0xf4f0ea, 0xa8b0d0, 0.9));
    mark(m, 0.7, y + 0.004, PIC.moon);
    m.set(L.trim);
    m.at(0, y - 0.02, 0, () => {
      for (const k of [1, -1]) {
        m.at(0, 0, k * (z - 0.06), () => m.box(x * 2, 0.06, 0.08, { b: 0.02 }));
        m.at(k * (x - 0.06), 0, 0, () => m.box(0.08, 0.06, z * 2, { b: 0.02 }));
      }
    });
    m.set(L.cord);
    for (const k of [1, -1]) rod(m, [k * x * 1.08, 0, 0], [k * x * 1.3, 26, 0], 0.03, 4);
  },
  ornithopter(m, s, L) {
    const { hx: x, hy: y, hz: z } = s;
    slab(m, L, x * 2, y * 2, z * 2, { trim: L.gold, body: L.body });
    m.set(K.inked(L.hex.top, K.darker(L.hex.a[s.tint % 4], 0.1), 0.6));
    mark(m, 0.9, y + 0.012, PIC.roman);
    for (const k of [1, -1]) {
      m.set(L.gold).at(k * (x + 0.5), 0, 0, () => m.gear(0.62, 0.16, 12, { spokes: 4 }));
      m.set(L.metal2).at(k * (x + 0.5), 0.3, 0, () => m.cyl(0.07, 0.7, 8));
      m.set(K.plain(0xf2e2c0, 0.6)).at(k * (x + 0.5), 0.62, 0, () => {
        m.box(0.24, 0.05, 2.5, { b: 0.02 });
        m.box(2.5, 0.05, 0.24, { b: 0.02 });
      }, { ry: 0.5 * k + s.tint });
      m.set(L.gold).at(k * (x + 0.5), 0.66, 0, () => m.ball(0.12, 8));
    }
  },

  // ---- things that throw you
  toaster(m, s, L) {
    const { hx: x, hy: y } = s;
    m.set(L.metal).at(0, -0.5, 0, () => m.box(x * 2 + 0.05, y * 2 + 0.7, x * 2 + 0.05, { b: 0.3 }));
    m.set(K.plain(calm(L, s.tint + 1), 0.25)).at(
      0, -y - 0.72, 0, () => m.box(x * 2 + 0.14, 0.3, x * 2 + 0.14, { b: 0.1 }),
    );
    m.set(K.plain(INK, 0.6)).at(0, -0.4, -x - 0.03, () => m.box(0.18, 1, 0.04, { b: 0.015 }));
    m.set(K.plain(INK, 0.3)).at(0, -0.1, -x - 0.14, () => m.box(0.5, 0.16, 0.24, { b: 0.06 }));
    m.set(K.glow(0xff8a2a, 1.6));
    for (const k of [1, -1]) m.at(k * x * 0.72, y - 0.13, 0, () => m.box(0.16, 0.06, x * 1.7, { b: 0.02 }));
    pad(m, s);
  },
  boilpot(m, s, L) {
    const { hx: x, hy: y } = s;
    m.set(K.metal(0x3a3644, 0.5)).at(
      0, -0.4, 0, () => m.lathe([[0, -y - 0.9], [x * 0.7, -y - 0.7], [x * 1.12, -0.3], [x * 1.0, y + 0.1]], 24),
    );
    m.set(L.trim).at(0, y - 0.14, 0, () => m.cyl(x * 1.08, 0.2, 28, { b: 0.08 }));
    m.set(K.glow(0x9aff6a, 1.3));
    ring(m, 9, x * 0.98, y + 0.0, (i) => m.ball(0.12 + (i % 3) * 0.05, 7));
    m.set(K.glow(0xff7a1a, 2.4));
    ring(m, 6, x * 0.5, -y - 1.5, () => m.lathe([[0.2, 0], [0.12, 0.3], [0, 0.6]], 7));
    pad(m, s);
  },
  thruster(m, s, L) {
    const { hx: x, hy: y } = s;
    m.set(L.body).at(0, -0.3, 0, () => m.lathe([[x * 1.02, -y - 0.2], [x * 0.82, -0.1], [x * 1.02, y + 0.12]], 26));
    m.set(L.metal).at(0, -y - 0.8, 0, () => m.lathe([[x * 0.96, -0.5], [x * 0.6, 0.35]], 24));
    m.set(K.glow(0x6ad8ff, 2.2)).at(0, -y - 1.3, 0, () => m.cyl(x * 0.86, 0.1, 24));
    m.set(L.trim).at(0, y - 0.12, 0, () => m.cyl(x * 1.04, 0.2, 28, { b: 0.07 }));
    corners(x * 0.74, x * 0.74, (a, b) => m.at(a * 1.1, -0.7, b * 1.1, () => m.box(0.14, 1.4, 0.14, { b: 0.04 })));
    pad(m, s);
  },
  spout(m, s, L) {
    const { hx: x, hy: y } = s, terra = L.id === "greenhouse";
    m.set(terra ? L.body : K.varnish(0x9a6236)).at(
      0, -0.35, 0,
      () => m.lathe([[x * (terra ? 0.78 : 0.9), -y - 1], [x * (terra ? 0.96 : 1.08), -0.3], [x * 1.0, y + 0.1]], 26),
    );
    m.set(terra ? K.plain(0xe0855a, 0.8) : K.metal(0x5a5e62, 0.4)).at(
      0, y - 0.2, 0, () => m.cyl(x * 1.08, 0.36, 28, { b: 0.08 }),
    );
    if (!terra) m.at(0, -y - 0.6, 0, () => m.cyl(x * 1.0, 0.2, 28, { cap: false }));
    if (terra) ring(m, 7, x * 0.96, y, (i) => daisy(m, 0, 0.04, 0, 0.2, [0xffffff, hue(L, i)][i % 2]));
    m.set(L.trim).at(0, y - 0.03, 0, () => m.torus(x * 0.98, 0.07, 28, 6));
    pad(m, s);
  },
};

// The skin of a drum: all of them have it, so that you know what will happen.
function skin(m, s, L, c, k = 0.9) {
  const r = s.hx * k, y = s.hy;
  m.set(L.gold).at(0, y - 0.03, 0, () => m.torus(r, 0.07, 30, 6));
  m.set(K.felt(0xfff3dc)).at(0, y - 0.01, 0, () => m.cyl(r * 0.98, 0.05, 28, { b: 0.02 }));
  m.set(K.inked(0xfff3dc, c, 0.8));
  mark(m, r * 0.6, y + 0.018, PIC.star);
}

// And the arrow on whatever throws you.
function pad(m, s) {
  const w = s.hx * 2, y = s.hy;
  m.set(K.lacquer(0xf5c02e)).at(0, y - 0.02, 0, () => m.cyl(w * 0.38, 0.1, 28, { b: 0.04 }));
  m.set(K.inked(0xf5c02e, RED));
  mark(m, w * 0.34, y + 0.03, PIC.arrow);
}

// Both ends of something that rolls: `fn` draws one, `print` what is on its face.
function caps(m, s, fn, print) {
  for (const k of [1, -1])
    m.at(0, k * (s.hy + 0.02), 0, () => {
      fn(k);
      if (print) m.at(0, 0, 0, () => print(k), { rx: k > 0 ? 0 : Math.PI });
    });
  m.set(K.brass);
  for (const k of [1, -1]) m.at(0, k * (s.hy + 0.4), 0, () => m.cyl(0.24, 0.8, 14));
}
