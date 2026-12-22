// The rooms of the workshop: what they are painted with, how they are lit, and where the outsized
// things in them stand. A course is laid out first; the room is then arranged round it,
// differently for every map.

import * as K from "../render/mold.js";
import { ANNEXE } from "./annexe.js";
import { FURNITURE } from "./furniture.js";
import { MOODS } from "./moods.js";
import { WINGS } from "../rules/shared.js";

const TAU = Math.PI * 2;

// ---- paints and light ------------------------------------------------------------------
// `a` is the room's set of bright colours, used for blocks, drums, gears and trim. `lamps` are the
// lights painted on its far wall (skies.js), `rock` and `cover` what its hills are made of.
// haze: colours below, level and above, then [start, thickness, mist below the course, depth].

export const LOOKS = {
  bench: {
    id: "bench",
    lamps: [[1.7, 1.15, 0.6], [1.5, 0.8, 0.28]],
    a: [0xd8402f, 0x1f8a8f, 0xf2b02e, 0x4b8f45, 0x2f62ad, 0xea7a2c],
    top: K.wood(0xe3b87a, 0xc08a4c),
    top2: K.wood(0xd6a262, 0xaf773e),
    topHex: 0xe3b87a,
    body: K.varnish(0x8a4f2a),
    trim: K.varnish(0xf9e0b0, 0xe6bf82),
    wood: K.varnish(0xb5713a),
    post: K.varnish(0x6b3a1e),
    metal: K.brass,
    metal2: K.steel,
    block: 0xf3dcb0,
    ruler: 0xf2c65a,
    floor: K.varnish(0xa86a38, 0x7c4822, 8),
    sun: [0xffd49a, 2.9, 0.5, 0.66, 0.6],
    fill: [0xffe9cf, 0x7a4c2c, 0.95],
    env: "window",
    haze: [0x24130b, 0xd99650, 0x6e4128, 0xff9d45, 80, 250, 6, 34],
    grade: [0.9, 0.22, 1.08, 0.1, 0.012, 0.0, 0.02, 0.02, 0.008, -0.012],
    dust: "motes",
    dustHex: 0xffd9a0,
  },
  musicbox: {
    id: "musicbox",
    lamps: [[1.7, 0.9, 0.35], [1.4, 0.45, 0.5]],
    a: [0xc8385c, 0x2f8f8a, 0xf0c860, 0x7d52a8, 0xf0a3b0, 0x33489a],
    top: K.felt(0xd95a7c),
    top2: K.felt(0xc8486c),
    topHex: 0xd95a7c,
    body: K.varnish(0x5a1c2c),
    trim: K.metal(0xffd27a, 0.24),
    wood: K.varnish(0x7a2c38),
    post: K.metal(0xd9a04c, 0.3),
    metal: K.metal(0xf0bf6a, 0.24),
    metal2: K.metal(0xe6b7a8, 0.26),
    block: 0xf6e2cf,
    ruler: 0xf0c890,
    floor: K.felt(0x6a1c44),
    sun: [0xffd8c0, 3.6, -0.5, 0.7, 0.45],
    fill: [0xf3c6e0, 0x4a1c3a, 0.75],
    env: "gilt",
    haze: [0x16060f, 0x7c2f5a, 0x3a1436, 0xff9f7a, 70, 210, 5, 30],
    grade: [1.08, 0.22, 1.1, 0.16, 0.018, 0.0, 0.02, 0.02, 0.01, 0.0],
    dust: "motes",
    dustHex: 0xffcf9a,
  },
  clocktower: {
    id: "clocktower",
    lamps: [[1.5, 1.6, 1.9], [1.6, 0.85, 0.25], [0.16, 0.24, 0.42]],
    a: [0xc9542f, 0x2f7f92, 0xe0a83c, 0x5a9078, 0x7a5a9c, 0xa83a3a],
    top: K.stone(0xe6d6b4, 0xc9b38a),
    top2: K.stone(0xd6c29a, 0xb9a076),
    topHex: 0xe6d6b4,
    body: K.metal(0x8a6238, 0.42),
    trim: K.metal(0xffcf7a, 0.26),
    wood: K.varnish(0x5a3a24),
    post: K.metal(0x7a5630, 0.45),
    metal: K.metal(0xe0a650, 0.28),
    metal2: K.metal(0xa9764a, 0.34),
    block: 0xead9b8,
    ruler: 0xd9b26a,
    floor: K.metal(0x2a2430, 0.6),
    sun: [0xffc888, 3.4, -0.62, 0.5, -0.55],
    fill: [0x9cbcf0, 0x3a3048, 1.15],
    env: "night",
    haze: [0x05070f, 0x27406a, 0x0e1a38, 0xffb050, 60, 200, 4, 32],
    grade: [1.12, 0.2, 1.05, 0.18, 0.0, 0.006, 0.03, 0.03, 0.014, -0.01],
    dust: "motes",
    dustHex: 0xffd090,
  },
  nursery: {
    id: "nursery",
    lamps: [[1.0, 0.72, 0.24], [1.0, 1.0, 0.98]],
    a: [0xf2604f, 0x3fb3d9, 0xffc83d, 0x7cc566, 0xb088e6, 0xff9a52],
    top: K.plain(0xf6e6c8, 0.5),
    top2: K.plain(0xf7d6a4, 0.5),
    topHex: 0xf6e6c8,
    body: K.plain(0x7fcbe0, 0.4),
    trim: K.plain(0xffffff, 0.3),
    wood: K.wood(0xf0cf9c, 0xdcb27a),
    post: K.stripesOf(0xffffff, 0xf79a8c, 0.5),
    metal: K.lacquer(0xffc83d),
    metal2: K.lacquer(0x9fb7d9),
    block: 0xfff3dc,
    ruler: 0xffd75e,
    floor: K.dots(0xf7d9a8, 0xfff3dc, 8, 0.9),
    sun: [0xfff0d6, 3.6, 0.45, 0.78, 0.4],
    fill: [0xdff1ff, 0xd9b48e, 1.05],
    env: "day",
    haze: [0x5fa3b8, 0xc8e6f0, 0x8fc4e6, 0xfff0c0, 90, 300, 2, 30],
    grade: [0.8, 0.16, 1.1, 0.08, 0.012, 0.006, 0.014, 0.0, 0.0, -0.006],
    dust: "motes",
    dustHex: 0xffffff,
  },
  snowglobe: {
    id: "snowglobe",
    lamps: [[0.16, 0.3, 0.34], [1.0, 0.85, 0.7], [0.8, 0.9, 1.2]],
    a: [0xd6323a, 0x2f8f6b, 0xf5cf6a, 0x3f86c9, 0xe06a94, 0x8a5fc0],
    top: K.frost(0xf0f7ff),
    top2: K.frost(0xdcebfb),
    topHex: 0xf0f7ff,
    body: K.varnish(0x9a5f3c, 0x74432a),
    trim: K.frost(0xffffff),
    wood: K.varnish(0xb0703f),
    post: K.stripesZ(0xd6323a, 0xffffff, 0.8),
    metal: K.metal(0xf2cf86, 0.28),
    metal2: K.metal(0xc8d4e2, 0.26),
    block: 0xf6ead6,
    ruler: 0xf0cb80,
    floor: K.frost(0xdfeaff),
    rock: K.stone(0x9fb2d6, 0x7488b4),
    cover: K.frost(0xf4f9ff),
    sun: [0xffe0c4, 3.4, 0.6, 0.55, -0.4],
    fill: [0xbcd8ff, 0x7a8fc0, 1.0],
    env: "day",
    haze: [0x4a6ca6, 0xb9cbee, 0x5a7fc4, 0xffc9a8, 60, 220, 4, 26],
    grade: [0.96, 0.16, 1.08, 0.12, 0.0, 0.006, 0.03, 0.02, 0.004, 0.0],
    dust: "snow",
    dustHex: 0xffffff,
  },
  carousel: {
    id: "carousel",
    lamps: [[1.8, 1.0, 0.35], [1.7, 0.35, 0.5], [1.0, 0.35, 0.8]],
    bulbs: true,
    a: [0xd0304e, 0x25a5a5, 0xf7c545, 0x6d52bd, 0xff8aa6, 0x3070d6],
    top: K.plain(0xfff0d8, 0.4),
    top2: K.plain(0xffdcb4, 0.4),
    topHex: 0xfff0d8,
    body: K.lacquer(0xc22c4a),
    trim: K.metal(0xffd27a, 0.24),
    wood: K.varnish(0xa8542c),
    post: K.stripesZ(0xd0304e, 0xfff0d8, 1),
    metal: K.metal(0xffcb6a, 0.24),
    metal2: K.metal(0xd8c4e6, 0.24),
    block: 0xfff0d8,
    ruler: 0xf7c545,
    floor: K.checks(0x4a2358, 0x5a2c66, 7, 0.6),
    sun: [0xffc09a, 3.3, -0.6, 0.45, -0.5],
    fill: [0xc7a2f2, 0x4a2450, 0.95],
    env: "dusk",
    haze: [0x1c0c28, 0xe0708a, 0x3d2470, 0xffb06a, 70, 230, 4, 30],
    grade: [1.06, 0.2, 1.12, 0.18, 0.014, 0.0, 0.03, 0.02, 0.006, -0.008],
    dust: "motes",
    dustHex: 0xffd0a0,
  },
  tinmoon: {
    id: "tinmoon",
    lamps: [[0.22, 0.12, 0.5], [0.6, 0.24, 0.5]],
    a: [0xf2742a, 0x2fb5a3, 0xf4c63e, 0xdc4450, 0x5b7be0, 0xb7c0cc],
    top: K.plates(0xe3e8ee, 0xaab4c2, 1.6, 0.35, 0.36),
    top2: K.plates(0xcfd8e2, 0x98a4b4, 1.6, 0.35, 0.36),
    topHex: 0xe3e8ee,
    body: K.tin(0x2f5a8c),
    trim: K.tin(0xf58436),
    wood: K.tin(0xc9d0d8),
    post: K.metal(0x9aa6b6, 0.35),
    metal: K.metal(0xd8dee6, 0.24),
    metal2: K.metal(0xe6a45a, 0.28),
    block: 0xf0ead8,
    ruler: 0xf4c63e,
    floor: K.stone(0xb6b2cc, 0x7f7a9e),
    rock: K.stone(0xc6c2da, 0x8a86a8),
    sun: [0xfff2dc, 4.2, 0.7, 0.5, 0.35],
    fill: [0xaebcff, 0x4a4088, 1.35],
    env: "space",
    haze: [0x0a0820, 0x2b2a6a, 0x0c0c2c, 0x9f8cff, 80, 330, -4, 40],
    grade: [1.06, 0.2, 1.1, 0.16, 0.004, 0.0, 0.03, 0.02, 0.01, 0.0],
    dust: "stars",
    dustHex: 0xffe9b8,
  },
  paintshop: {
    id: "paintshop",
    lamps: [],
    a: [0xff3d3d, 0x1c96ff, 0xffd21a, 0x28bd62, 0x9c46ff, 0xff8a14],
    top: K.plain(0xd2c6b6, 0.42),
    top2: K.plain(0xdba6b4, 0.42),
    topHex: 0xd2c6b6,
    body: K.lacquer(0xff5a7a),
    trim: K.plain(0xffffff, 0.2),
    wood: K.wood(0xf3d6a6),
    post: K.plain(0xf3f3f3, 0.25),
    metal: K.metal(0xdfe4ea, 0.2),
    metal2: K.metal(0xc4ccd6, 0.26),
    block: 0xffffff,
    ruler: 0xffd21a,
    sun: [0xfff4e4, 2.6, 0.5, 0.7, 0.5],
    fill: [0xf4f0ff, 0xd9a8c4, 0.8],
    env: "studio",
    haze: [0xd97fae, 0xf6ecf0, 0xdfe9f7, 0xffffff, 90, 330, -4, 26],
    grade: [0.8, 0.2, 1.14, 0.06, 0.012, 0.0, 0.016, 0.0, 0.0, 0.0],
    dust: "motes",
    dustHex: 0xffffff,
  },
  foundry: {
    id: "foundry",
    lamps: [[1.0, 0.26, 0.05], [2.0, 0.7, 0.16]],
    a: [0xe8622a, 0x4f8a9c, 0xe8b02c, 0xb0402c, 0x7f8fa0, 0xd98a3a],
    top: K.plates(0xe6ddcf, 0xa89d90, 1.7, 0.15, 0.42),
    top2: K.plates(0xcfc5b7, 0x94897c, 1.7, 0.15, 0.42),
    topHex: 0xe6ddcf,
    body: K.metal(0x5c5450, 0.5),
    trim: K.paintOf(0xf2b62e, { c2: 0xc98a1c, rough: 0.4, metal: 0.2, pat: K.TIN }),
    wood: K.metal(0x7a5a48, 0.45),
    post: K.metal(0x4a4446, 0.5),
    metal: K.metal(0xd98a52, 0.3),
    metal2: K.metal(0xa8a4a4, 0.34),
    block: 0xe6d6c0,
    ruler: 0xe8b02c,
    sun: [0xffb98a, 3.2, 0.3, 0.72, -0.6],
    fill: [0xc4cce8, 0xff6a24, 1.35],
    env: "fire",
    haze: [0xff5a14, 0x5c2618, 0x180c10, 0xff7a30, 60, 190, 0, 40],
    grade: [1.1, 0.24, 1.06, 0.2, 0.014, 0.002, 0.0, 0.03, 0.012, -0.012],
    dust: "embers",
    dustHex: 0xff8a3a,
  },
  bathtub: {
    id: "bathtub",
    lamps: [[0.1, 0.5, 0.62]],
    a: [0xffcb2e, 0x2f9fc4, 0xff7a68, 0x63c79a, 0x6a86e0, 0xf79ac0],
    top: K.checks(0xd8e4e6, 0x8fc6d4, 0.95, 0.3),
    top2: K.checks(0xd8e4e6, 0xe0a4b6, 0.95, 0.3),
    topHex: 0xd8e4e6,
    body: K.lacquer(0x2f9db4),
    trim: K.metal(0xe3ebf0, 0.16),
    wood: K.wood(0xf2cf9c),
    post: K.metal(0xcfd9e0, 0.18),
    metal: K.metal(0xe6ecf0, 0.14),
    metal2: K.metal(0xf0c88a, 0.22),
    block: 0xffffff,
    ruler: 0xffcb2e,
    sun: [0xfff4e0, 2.8, -0.45, 0.75, 0.5],
    fill: [0xe2f6ff, 0x8fd0dc, 0.95],
    env: "tiles",
    haze: [0x3aa7bd, 0xd3eff2, 0xb7dce6, 0xffffff, 70, 260, -6, 16],
    grade: [0.9, 0.16, 1.1, 0.09, 0.0, 0.008, 0.016, 0.006, 0.0, 0.0],
    dust: "bubbles",
    dustHex: 0xffffff,
  },
  railway: {
    id: "railway",
    lamps: [[1.05, 1.02, 0.96], [0.42, 0.6, 0.56], [0.34, 0.52, 0.3]],
    a: [0xc23a2e, 0x2f7f5a, 0xeab036, 0x2f5c96, 0x9a5f92, 0xe07a34],
    top: K.wood(0xecc894, 0xcfa062),
    top2: K.wood(0xdcb27a, 0xb9874e),
    topHex: 0xecc894,
    body: K.felt(0x4f7a44),
    trim: K.plain(0xfff2da, 0.45),
    wood: K.varnish(0x9a5f34),
    post: K.wood(0x8a5a38),
    metal: K.brass,
    metal2: K.steel,
    block: 0xf6e4c0,
    ruler: 0xeab036,
    floor: K.checks(0x6f8f52, 0x7f9c5c, 8, 0.95),
    rock: K.stone(0xb99a74, 0x94754f),
    cover: K.felt(0x6c8f46),
    leaf: [0x47743c, 0x6a8a3e, 0xcf8f3a, 0x3d6f4a],
    lit: 0.6,
    sun: [0xfff0cc, 3.9, 0.55, 0.66, 0.45],
    fill: [0xcfe8ff, 0x7a8f4a, 0.95],
    env: "day",
    haze: [0x7f9a78, 0xc6dfe6, 0x6fb0e0, 0xfff0c0, 80, 260, 0, 24],
    grade: [0.94, 0.18, 1.1, 0.08, 0.008, 0.004, 0.01, 0.01, 0.004, -0.008],
    dust: "motes",
    dustHex: 0xfff6d0,
  },
  theatre: {
    id: "theatre",
    lamps: [[0.5, 0.05, 0.08], [1.3, 0.8, 0.25], [1.0, 0.8, 0.5]],
    hang: true,
    a: [0xc42a3c, 0x2f5cac, 0xf0bc3e, 0x2f8a6c, 0x8a48a0, 0xef8a4a],
    top: K.wood(0xe6b070, 0xc4884c),
    top2: K.wood(0xd69c5c, 0xb0763e),
    topHex: 0xe6b070,
    body: K.felt(0xa81f34),
    trim: K.metal(0xffcf78, 0.26),
    wood: K.varnish(0x94542c),
    post: K.metal(0xcf9a48, 0.3),
    metal: K.metal(0xf0be62, 0.26),
    metal2: K.metal(0xb99a86, 0.32),
    block: 0xf6e2be,
    ruler: 0xf0bc3e,
    floor: K.wood(0x6a3a24, 0x4a2616, 6),
    cloth: K.felt(0xa01a30),
    sun: [0xffe6be, 4.4, 0.25, 0.8, 0.55],
    fill: [0xd8a8c0, 0x4a1420, 0.65],
    env: "gilt",
    haze: [0x12050a, 0x6e1f30, 0x260a14, 0xffc27a, 70, 210, 2, 32],
    grade: [1.08, 0.24, 1.08, 0.15, 0.016, 0.0, 0.012, 0.02, 0.01, -0.006],
    dust: "motes",
    dustHex: 0xffdca8,
  },
  sweets: {
    id: "sweets",
    lamps: [[1.05, 0.62, 0.78], [0.72, 0.62, 1.0], [1.1, 0.78, 0.88]],
    a: [0xff5c8a, 0x3fc9b0, 0xffcf3f, 0x9a6bff, 0xff8a3c, 0x5fb8ff],
    top: K.stone(0xf0c48a, 0xdba262),
    top2: K.plain(0xffb6cc, 0.25),
    topHex: 0xf0c48a,
    body: K.plain(0x7a4028, 0.28),
    trim: K.frost(0xfffafc),
    wood: K.varnish(0xc8843f),
    post: K.stripesZ(0xff4f7a, 0xffffff, 0.8),
    metal: K.metal(0xffd27a, 0.24),
    metal2: K.metal(0xf4c6d6, 0.26),
    block: 0xfff0e6,
    ruler: 0xffcf3f,
    sun: [0xfff0e4, 2.9, 0.45, 0.72, 0.5],
    fill: [0xffe6f4, 0xc9708c, 0.86],
    env: "studio",
    haze: [0xc9688c, 0xffcfe2, 0xf8a8ca, 0xfff0d0, 100, 320, -2, 28],
    grade: [0.78, 0.2, 1.16, 0.09, 0.012, 0.0, 0.012, 0.004, 0.0, 0.0],
    dust: "motes",
    dustHex: 0xffffff,
  },
  arcade: {
    id: "arcade",
    lamps: [[2.2, 1.3, 0.3], [1.9, 0.15, 0.9], [0.15, 1.1, 1.6]],
    a: [0xff2f8e, 0x1fd0ff, 0xffe03a, 0x7a4cff, 0x2fe88a, 0xff7a24],
    top: K.checks(0xcfc6f6, 0x9d8ee6, 1, 0.3),
    top2: K.checks(0xaef0f6, 0x7fd0e6, 1, 0.3),
    topHex: 0xcfc6f6,
    body: K.lacquer(0x2a1a6a),
    trim: K.glow(0xff58b8, 1.1),
    wood: K.lacquer(0x4a2fa8),
    post: K.metal(0x5a4a9a, 0.3),
    metal: K.metal(0xffd24a, 0.2),
    metal2: K.metal(0xb8c6ff, 0.22),
    block: 0xf0eaff,
    ruler: 0xffe03a,
    sun: [0xd9c4ff, 3.0, 0.5, 0.7, 0.5],
    fill: [0x8a7aff, 0xff3fa0, 1.2],
    env: "neon",
    haze: [0x12021f, 0x4a1478, 0x0c0626, 0xff5ab0, 70, 240, 0, 34],
    grade: [1.06, 0.22, 1.15, 0.22, 0.01, 0.0, 0.03, 0.02, 0.0, 0.02],
    dust: "pixels",
    dustHex: [0x5ff0ff, 0xff6ac0],
  },
  breakfast: {
    id: "breakfast",
    lamps: [[2.4, 2.3, 2.0], [0.85, 0.12, 0.09], [0.08, 0.2, 0.6]],
    a: [0xd8362e, 0x3f74c0, 0xf7b92e, 0x6fa544, 0xf08a3a, 0x8a4fa0],
    top: K.stone(0xf2cd8e, 0xe0ac62),
    top2: K.paintOf(0xe9b35a, { c2: 0xb9752c, rough: 0.7, pat: K.SEAM, scale: 1.1 }),
    topHex: 0xf2cd8e,
    body: K.paintOf(0x3f74c0, { rough: 0.14 }),
    trim: K.plain(0xfff0b8, 0.3),
    wood: K.wood(0xd9a066),
    post: K.stripesZ(0xffffff, 0x3f74c0, 0.7),
    metal: K.metal(0xe6e9ee, 0.16),
    metal2: K.metal(0xd9825a, 0.28),
    block: 0xfff3dc,
    ruler: 0xf7b92e,
    sun: [0xffe6b4, 4.0, 0.62, 0.52, 0.5],
    fill: [0xfff2dc, 0xd99a7a, 0.95],
    env: "window",
    haze: [0xc88a6a, 0xffe9c4, 0xfff4dc, 0xffd890, 90, 300, -2, 26],
    grade: [0.82, 0.18, 1.1, 0.1, 0.012, 0.002, 0.0, 0.02, 0.012, -0.01],
    dust: "motes",
    dustHex: 0xfff0c8,
  },
  goldfish: {
    id: "goldfish",
    web: 0.34,
    lamps: [[0.5, 1.3, 1.4], [1.0, 0.35, 0.06], [0.02, 0.2, 0.34]],
    a: [0xff7a2e, 0x18a8c0, 0xffd048, 0xe0507a, 0x7a5ad0, 0x58c98a],
    top: K.stone(0xd8b070, 0xb4884a),
    top2: K.stone(0xe08468, 0xc2624e),
    topHex: 0xd8b070,
    body: K.stone(0x2f7f8f, 0x1f5f74),
    trim: K.porcelain(0xf2dcc0),
    wood: K.varnish(0x9a6a44),
    post: K.stone(0x6f93a8, 0x4a6f88),
    metal: K.metal(0xf2c25a, 0.26),
    metal2: K.metal(0x8fd0c8, 0.3),
    block: 0xfff0d0,
    ruler: 0xffd048,
    rock: K.stone(0x4a8296, 0x2c5f76),
    cover: K.stone(0xf2dfae, 0xd9bf84),
    sun: [0xe4fbff, 2.6, 0.12, 0.95, 0.2],
    fill: [0x8fe4f4, 0x1f6a8a, 1.15],
    env: "deep",
    haze: [0x03324a, 0x1583aa, 0x66d6e6, 0xc8ffff, 36, 130, -4, 40],
    grade: [1.0, 0.2, 1.12, 0.14, 0.0, 0.012, 0.03, 0.0, 0.012, 0.012],
    dust: "bubbles",
    dustHex: 0xe0ffff,
  },
  sewing: {
    id: "sewing",
    lamps: [[0.62, 0.45, 0.75], [0.95, 0.55, 0.42], [0.4, 0.62, 0.8]],
    a: [0xe0567a, 0x5a8fd0, 0xf4bc4a, 0x6fb58a, 0x9a74cc, 0xf08a5a],
    top: K.checks(0xeed3da, 0xdf9fb2, 0.8, 0.95),
    top2: K.checks(0xcfdef0, 0x92b4de, 0.8, 0.95),
    topHex: 0xeed0d8,
    body: K.felt(0x6a5aa8),
    trim: K.felt(0xfff8ec),
    wood: K.varnish(0xb87a48),
    post: K.stripesZ(0xe0567a, 0xf7d0da, 0.18),
    metal: K.metal(0xe9ecf2, 0.16),
    metal2: K.metal(0xf0bf6a, 0.24),
    block: 0xfff0e0,
    ruler: 0xf4bc4a,
    sun: [0xfff0dc, 2.9, -0.45, 0.74, 0.45],
    fill: [0xf6ecff, 0xc8a0b8, 1.0],
    env: "day",
    haze: [0x9a7ab0, 0xeadcf2, 0xd6c4ea, 0xffe8d0, 90, 290, -2, 26],
    grade: [0.84, 0.17, 1.08, 0.08, 0.008, 0.0, 0.014, 0.012, 0.004, 0.0],
    dust: "motes",
    dustHex: 0xffffff,
  },
  games: {
    id: "games",
    lamps: [[1.6, 1.0, 0.4], [0.55, 0.03, 0.03], [0.01, 0.012, 0.015]],
    a: [0xc8283a, 0x1f7a58, 0xe8b83a, 0x2c4f9a, 0xf1e6cf, 0x7a3f8a],
    top: K.checks(0xf2e4c6, 0xcfa56c, 1.2, 0.22),
    top2: K.felt(0x2f9468),
    topHex: 0xf2e4c6,
    body: K.varnish(0x5a2a1a),
    trim: K.metal(0xffcf7a, 0.24),
    wood: K.varnish(0x8a4a2a),
    post: K.varnish(0x3a1c14),
    metal: K.metal(0xf0bd62, 0.24),
    metal2: K.metal(0xb9a08a, 0.3),
    block: 0xf6ead0,
    ruler: 0xe8b83a,
    floor: K.checks(0x1d6a4a, 0x175a3e, 9, 0.95),
    sun: [0xffdca0, 4.0, 0.18, 0.92, 0.3],
    fill: [0xb8e4cc, 0x4a2e20, 1.15],
    env: "gilt",
    haze: [0x05180f, 0x2f7f5c, 0x12402c, 0xffb860, 80, 250, 2, 30],
    grade: [1.08, 0.22, 1.08, 0.16, 0.004, 0.01, 0.006, 0.024, 0.012, -0.012],
    dust: "motes",
    dustHex: 0xffe0a0,
  },
  ghosttrain: {
    id: "ghosttrain",
    lamps: [[1.5, 1.75, 0.9], [0.9, 0.35, 1.6], [2.4, 1.1, 0.2]],
    a: [0xff7a1a, 0x7cd84a, 0xa45cf0, 0xf0e2b8, 0xd02f4a, 0x2fb5a8],
    top: K.wood(0xc2b2a0, 0x84746c),
    top2: K.stone(0xa9a2bc, 0x7a7392),
    topHex: 0xc2b2a0,
    body: K.varnish(0x3a1f52, 0x241238),
    trim: K.plain(0xf2e6c4, 0.5),
    wood: K.varnish(0x5a3f5c),
    post: K.metal(0x4a4260, 0.45),
    metal: K.metal(0xc9b45a, 0.34),
    metal2: K.metal(0x7f8a9a, 0.34),
    block: 0xf0e2c4,
    ruler: 0xff9a2a,
    floor: K.felt(0x2a3230),
    rock: K.stone(0x5a4a70, 0x3a2e4e),
    cover: K.felt(0x4a5a3e),
    sun: [0xcfffb8, 3.0, 0.55, 0.5, -0.6],
    fill: [0x9a7ae0, 0xff7a2a, 1.05],
    env: "moon",
    haze: [0x0c0518, 0x4a2672, 0x160c34, 0x9affa0, 50, 180, 6, 34],
    grade: [1.14, 0.22, 1.1, 0.2, 0.012, 0.0, 0.03, 0.008, 0.014, 0.0],
    dust: "fireflies",
    dustHex: [0x9aff6a, 0xffa03a],
  },
  popup: {
    id: "popup",
    lamps: [[1.1, 0.72, 0.2], [0.12, 0.42, 0.42], [1.07, 1.02, 0.88]],
    a: [0xf0705a, 0x4aa8a0, 0xf6c250, 0x6a8fd0, 0xa58ad0, 0xf49ab0],
    top: K.plain(0xf2dcb8, 0.95),
    top2: K.plain(0xa9d8cc, 0.95),
    topHex: 0xf2dcb8,
    body: K.plain(0xf6c9a8, 0.95),
    trim: K.plain(0x4aa8a0, 0.95),
    wood: K.plain(0xd9a878, 0.95),
    post: K.stripesZ(0xffffff, 0x8fcac2, 1, 0.95),
    metal: K.plain(0xf2bf4c, 0.8),
    metal2: K.plain(0x9fb2c8, 0.85),
    block: 0xfffaf0,
    ruler: 0xf6c250,
    sun: [0xfff2dc, 2.7, 0.62, 0.62, 0.42],
    fill: [0xdcecff, 0xd8a888, 0.86],
    env: "studio",
    haze: [0xd8b88e, 0xf6e2c0, 0x9fd2dc, 0xffe9b8, 110, 350, -4, 24],
    grade: [0.76, 0.18, 1.2, 0.04, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
    dust: "petals",
    dustHex: [0xffffff, 0xf49ab0],
  },
  greenhouse: {
    id: "greenhouse",
    lamps: [[1.7, 1.3, 0.7], [0.035, 0.14, 0.05], [0.3, 0.58, 0.14]],
    a: [0xe84a5a, 0x3f9a5a, 0xffc23a, 0xe070b0, 0xff8a3a, 0x7a6ad8],
    top: K.checks(0xe9a878, 0xd88f5e, 1.1, 0.8),
    top2: K.felt(0x9fca5e),
    topHex: 0xe9a878,
    body: K.plain(0xbf6238, 0.8),
    trim: K.plain(0xfaf4e0, 0.4),
    wood: K.wood(0xc99a62),
    post: K.lacquer(0x2f7a54),
    metal: K.metal(0xd98f5a, 0.28),
    metal2: K.metal(0x8fc4a8, 0.35),
    block: 0xfaf0d8,
    ruler: 0xffc23a,
    sun: [0xfff2c8, 4.1, -0.5, 0.72, 0.42],
    fill: [0xdcf6d0, 0x5f8a3a, 1.0],
    env: "day",
    haze: [0x1c4a26, 0xc4e2a4, 0xe4f4d4, 0xfff4b0, 60, 210, 2, 28],
    grade: [0.86, 0.18, 1.1, 0.1, 0.004, 0.01, 0.0, 0.014, 0.01, -0.008],
    dust: "petals",
    dustHex: [0xfff0a0, 0xf4a0c8],
  },
  sandpit: {
    id: "sandpit",
    lamps: [[1.5, 1.0, 0.2], [0.05, 0.35, 0.5], [0.1, 0.6, 0.62]],
    a: [0xe8402f, 0x2f8fe0, 0xffc62e, 0x3fb56a, 0xff8a2e, 0xf06aa0],
    top: K.stone(0xf8e0a4, 0xe4bf74),
    top2: K.wood(0xe6d2b0, 0xc2a67c),
    topHex: 0xf8e0a4,
    body: K.plain(0x2f8fe0, 0.3),
    trim: K.plain(0xffffff, 0.35),
    wood: K.wood(0xe0bd88),
    post: K.stripesZ(0xe8402f, 0xffffff, 0.9),
    metal: K.lacquer(0xffc62e),
    metal2: K.metal(0xd6dde4, 0.24),
    block: 0xfff3d4,
    ruler: 0xffc62e,
    rock: K.stone(0xf0d08c, 0xd9b062),
    sun: [0xfff2d0, 4.4, 0.5, 0.74, -0.45],
    fill: [0xcdeaff, 0xe6c07a, 1.05],
    env: "day",
    haze: [0xe2bd78, 0xcfeaf2, 0x58b4ec, 0xfff2c0, 100, 330, -4, 24],
    grade: [0.84, 0.18, 1.12, 0.09, 0.006, 0.002, 0.0, 0.014, 0.01, -0.01],
    dust: "motes",
    dustHex: 0xffffff,
  },
  kaleido: {
    id: "kaleido",
    lamps: [[1.3, 0.08, 0.3], [0.08, 0.35, 1.5], [0.1, 1.0, 0.6]],
    a: [0xff2f5a, 0x2f7aff, 0xffc21a, 0x16c98a, 0xa044ff, 0xff7a1a],
    top: K.checks(0xcfc6f0, 0x9d90dc, 1.4, 0.12),
    top2: K.checks(0xbfe4ee, 0x84c4dc, 1.4, 0.12),
    topHex: 0xcfc6f0,
    body: K.glass(0x7a3aff),
    trim: K.glow(0xffffff, 0.55),
    wood: K.glass(0x2f7aff),
    post: K.metal(0xc8d0ff, 0.12),
    metal: K.metal(0xfff0c8, 0.1),
    metal2: K.metal(0xc4d8ff, 0.1),
    block: 0xf2eeff,
    ruler: 0xffc21a,
    sun: [0xffffff, 2.9, 0.3, 0.85, 0.35],
    fill: [0xb0a8ff, 0x7a2a8a, 1.0],
    env: "jewels",
    haze: [0x0b0418, 0x4a1f7a, 0x14205a, 0xffb0f0, 70, 240, 0, 34],
    grade: [1.04, 0.2, 1.16, 0.2, 0.006, 0.0, 0.024, 0.01, 0.004, 0.014],
    dust: "stars",
    dustHex: 0xffffff,
  },
  bottle: {
    id: "bottle",
    lamps: [[0.85, 1.1, 1.0], [0.2, 0.38, 0.38], [0.03, 0.16, 0.18]],
    a: [0xc8402e, 0x2a7a86, 0xe8b440, 0xf0e2c0, 0x3f6f4a, 0x8a4a6a],
    top: K.wood(0xe0bd88, 0xb48a54),
    top2: K.wood(0xc99f6a, 0x9a7040),
    topHex: 0xe0bd88,
    body: K.varnish(0x6b3f24),
    trim: K.rope(0xf2dca8),
    wood: K.varnish(0x8a5430),
    post: K.varnish(0x5a3620),
    metal: K.brass,
    metal2: K.metal(0x9fb0ac, 0.34),
    block: 0xf4e6c4,
    ruler: 0xe8b440,
    sun: [0xffe6b8, 3.6, -0.6, 0.52, 0.4],
    fill: [0xbfe8dc, 0x2f5a52, 1.1],
    env: "tiles",
    haze: [0x0e3a3c, 0x8fd0c0, 0x3f9496, 0xffe8b0, 95, 300, 0, 22],
    grade: [0.98, 0.22, 1.12, 0.1, 0.0, 0.01, 0.008, 0.016, 0.012, -0.004],
    dust: "motes",
    dustHex: 0xe0fff4,
  },
};

// The room a course is in, in the mood that goes with it. Each is made only once, so that one look
// can be told from another by asking whether they are the same thing.
const made = new Map();
export function lookFor({ wing, mood }) {
  const { id } = WINGS[wing], key = `${id}${mood}`;
  if (!made.has(key)) made.set(key, mood ? { ...LOOKS[id], ...MOODS[id][mood - 1] } : LOOKS[id]);
  return made.get(key);
}

// The paints of a room, with the handful of things every room has.
export function lookOf(look) {
  return {
    ...look,
    hex: { top: look.topHex, a: look.a, block: look.block, ruler: look.ruler },
    gold: look.metal,
    cord: K.rope(look.id === "tinmoon" ? 0xcfd6e2 : 0xe6c890),
    accent: (i) => K.lacquer(look.a[((i % look.a.length) + look.a.length) % look.a.length]),
    scale: [
      0xe23c36, 0xf07a26, 0xf5b82a, 0xd6cf2e, 0x6dbb45, 0x2fae8a, 0x2f97d0, 0x3f66d0, 0x7c4fd0, 0xc24bb4, 0xe85a8c,
    ],
  };
}

// ---- arranging it ----------------------------------------------------------------------

export function* dress(world, R) {
  const { course, L } = world;
  const room = FURNITURE[world.look.id] || ANNEXE[world.look.id];
  const { hulls, spine } = course;
  const away = (x, z) => {
    let best = Infinity;
    for (const h of hulls) {
      const dx = x - h.o[0], dz = z - h.o[1], a = dx * h.c - dz * h.s, b = dx * h.s + dz * h.c;
      best = Math.min(best, Math.hypot(Math.max(h.lo[0] - a, 0, a - h.hi[0]), Math.max(h.lo[2] - b, 0, b - h.hi[2])));
    }
    return best;
  };
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, top = -Infinity;
  for (const p of spine) {
    x0 = Math.min(x0, p[0]);
    x1 = Math.max(x1, p[0]);
    z0 = Math.min(z0, p[2]);
    z1 = Math.max(z1, p[2]);
    top = Math.max(top, p[1]);
  }
  world.middle = [(x0 + x1) / 2, (world.base + top) / 2, (z0 + z1) / 2];
  world.reach = Math.hypot(x1 - x0, z1 - z0) / 2;
  world.tall = top - world.base;

  const taken = [], jobs = [];
  // Finds places for things r across that are clear of the course and of each other.
  const put = ({ count, r, near, far, giant = false, over = 0 }, fn) => {
    let done = 0;
    for (let tries = 0; tries < count * 30 && done < count; tries += 1) {
      const p = spine[R.int(0, spine.length - 1)];
      const a = R.r(0, TAU), d = r + R.r(near, far) + (giant ? 6 : 0);
      const x = p[0] + Math.sin(a) * d, z = p[2] + Math.cos(a) * d;
      const y = p[1];
      if (over < 10 && away(x, z) < r + near * 0.8 + 1.5) continue;
      if (over >= 10 && away(x, z) < 1.5) continue;
      if (taken.some((o) => Math.hypot(o[0] - x, o[1] - z) < (o[2] + r) * 0.94 && Math.abs(o[3] - y) < o[4] + 14))
        continue;
      taken.push([x, z, r, y, giant ? 999 : 12]);
      const n = done;
      jobs.push(() => fn(x, y, z, n, a));
      done += 1;
    }
  };

  const still = [];
  const mold = (x, z) => {
    // One mesh for each patch of floor, so that what is behind you is not drawn.
    const key = `${Math.floor(x / 90)},${Math.floor(z / 90)}`;
    return (still[key] ||= new K.Mold(8192));
  };
  if (room.more) room.more(world, R, L, put);
  if (room.giants)
    put({ count: 9, r: 26, near: 18, far: 90, giant: true }, (x, y, z, i) => {
      const m = mold(x, z);
      const s = R.r(0.8, 1.15) * Math.max(1, Math.min(1.7, world.tall / 75));
      m.off = R.r(0, 30);
      m.at(x, world.base, z, () => room.giants[(i + course.number) % room.giants.length](m, R, L), {
        ry: Math.atan2(world.middle[0] - x, world.middle[2] - z) + R.r(-0.5, 0.5),
        s,
      });
      m.off = 0;
    });
  put({ count: 24, r: 5.4, near: 3.4, far: 20 }, (x, y, z) => {
    const m = mold(x, z), r = R.r(3.4, 5.4), h = y - R.r(0.5, 7);
    m.off = R.r(0, 30);
    m.at(x, h, z, () => room.isle(m, r, h - world.base, R, L));
    m.off = 0;
  });
  if (L.floor) {
    const m = new K.Mold(512), [x, , z] = world.middle;
    m.set(L.floor);
    m.at(x, world.base - 0.5, z, () => m.lathe([[1100, 0], [0, 0]], 48));
    world.cast(m, world.paint);
  }
  world.sea = L.sea || room.sea || null;
  for (const job of jobs) {
    job();
    yield;
  }
  for (const m of Object.values(still))
    if (m.count) {
      world.cast(m, world.paint);
      yield;
    }
}
