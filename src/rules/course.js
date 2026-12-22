// Builds a map from its number. The browser, the room server and the map tools all run this
// and get the same course, so a map is never sent anywhere: only its number is.
//
// A course is a chain of set pieces (one function each, below) joined by landings. A set
// piece is laid out in its own frame: it starts at the edge of the landing before it, with
// z running forward and y = 0 at floor level. Every time is in beats, so that all the
// machinery keeps time with the music.

import { FORMS, WINGS, dice, hash, planOf } from "./shared.js";
import {
  BALL,
  BLINK,
  BOX,
  CYL,
  FLIGHT_G,
  PISTON,
  SAW,
  SINE,
  SLIDE,
  STEADY,
  TICK,
  TRACK,
  TURN,
  pose,
} from "./physics.js";

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Sines can differ in their last digit from one browser to another. Rounding keeps that out.
const q = (v) => Math.round(v * 1000) / 1000;

// The three axes of a box turned by yaw, then pitch, then roll.
function axes(yaw, rx = 0, rz = 0) {
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    cx = Math.cos(rx),
    sx = Math.sin(rx),
    cz = Math.cos(rz),
    sz = Math.sin(rz);
  const turn = (x, y, z) => {
    const x1 = cz * x - sz * y, y1 = sz * x + cz * y;
    const y2 = cx * y1 - sx * z, z2 = sx * y1 + cx * z;
    return [cy * x1 + sy * z2, y2, -sy * x1 + cy * z2];
  };
  return [...turn(1, 0, 0), ...turn(0, 1, 0), ...turn(0, 0, 1)];
}

class Kit {
  constructor(rand, beat) {
    this.rand = rand;
    this.beat = beat;
    this.solids = [];
    this.nodes = [];
    this.rails = [];
    this.zones = [];
    this.keys = [];
    this.marks = []; // loose points a set piece needs kept clear, such as the arc of a throw
    this.props = []; // things only the browser draws: gantries, walls, cranks
    this.o = [0, 0, 0];
    this.yaw = 0;
    this.leg = 0;
  }

  r(a, b) {
    return this.rand.r(a, b);
  }
  int(a, b) {
    return this.rand.int(a, b);
  }
  pick(list) {
    return this.rand.pick(list);
  }
  chance(p) {
    return this.rand.chance(p);
  }
  sign() {
    return this.rand.sign();
  }

  at(x, y, z) {
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw);
    return [q(this.o[0] + x * c + z * s), q(this.o[1] + y), q(this.o[2] - x * s + z * c)];
  }

  dir(x, y, z) {
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw);
    return [x * c + z * s, y, -x * s + z * c];
  }

  // Moves the frame to where the next piece begins.
  end(x, y, z, turn = 0) {
    this.o = this.at(x, y, z);
    this.yaw += turn;
  }

  solid(shape, x, y, z, hx, hy, hz, o = {}) {
    const p = this.at(x, y, z);
    const M0 = axes(this.yaw + (o.ry || 0), o.rx || 0, o.rz || 0);
    const s = {
      id: this.solids.length,
      shape,
      hx: q(hx),
      hy: q(hy),
      hz: q(hz),
      p,
      P: p.slice(),
      M0,
      M: M0.slice(),
      m: null,
      t: NaN,
      upright: M0[4] > 0.99999,
      leg: this.leg,
      skin: o.skin || "deck",
      tint: o.tint || 0,
      roll: this.rand(),
      hurt: 0,
      bounce: 0,
      note: 0,
      soft: false,
    };
    for (
      const key of ["hurt", "bounce", "note", "soft", "ice", "crush", "until", "belt", "deck", "arm", "size", "face"]
    ) {
      if (o[key] !== undefined) s[key] = o[key];
    }
    if (o.boost) {
      const d = this.dir(0, 0, o.boost);
      s.boost = [d[0], d[2]];
    }
    if (o.m) {
      s.m = o.m;
      if (s.m.k === TURN && !s.m.level && Math.abs(s.m.a3[1]) < 0.99) s.upright = false;
    }
    this.solids.push(s);
    return s.id;
  }

  // Boxes and drums are placed by the middle of their top, which is what gets stood on.
  box(x, y, z, w, h, d, o) {
    return this.solid(BOX, x, y - h / 2, z, w / 2, h / 2, d / 2, o);
  }
  drum(x, y, z, r, h, o) {
    return this.solid(CYL, x, y - h / 2, z, r, h / 2, r, o);
  }
  ball(x, y, z, r, o) {
    return this.solid(BALL, x, y, z, r, r, r, o);
  }

  // A plank from one point to another, its top running through both.
  ramp(x, z0, y0, z1, y1, w, h, o = {}) {
    const len = Math.hypot(z1 - z0, y1 - y0);
    const rx = -Math.atan2(y1 - y0, z1 - z0);
    return this.solid(
      BOX, x, (y0 + y1) / 2 - (h / 2) * Math.cos(rx), (z0 + z1) / 2 - (h / 2) * Math.sin(rx), w / 2, h / 2, len / 2,
      { ...o, rx },
    );
  }

  // ---- motions, in beats ----
  slide(dx, dy, dz, beats, ph, o = {}) {
    return { k: SLIDE, d: this.dir(dx, dy, dz), T: beats * this.beat, ph, w: o.w ?? SINE, a: o.a, b: o.b, c: o.c };
  }

  pivot(c, axis, o) {
    return { k: TURN, c3: this.at(...c), a3: this.dir(...axis), ...o };
  }

  // One full turn every `beats` beats.
  spin(c, axis, beats, ph = 0, o = {}) {
    return this.pivot(c, axis, { w: STEADY, s: TAU / (beats * this.beat), ph, ...o });
  }

  // `step` radians on every `beats`th beat.
  tick(c, axis, step, beats, ph = 0, o = {}) {
    return this.pivot(c, axis, { w: TICK, s: step, T: beats * this.beat, ph, ...o });
  }

  swing(c, axis, A, beats, ph = 0, o = {}) {
    return this.pivot(c, axis, { w: SINE, A, T: beats * this.beat, ph, ...o });
  }

  hinge(c, axis, A, beats, ph, a, b, cc) {
    return this.pivot(c, axis, { w: PISTON, A, T: beats * this.beat, ph, a, b, c: cc });
  }

  track(u, v, L, r, beats, ph, o = {}) {
    return { k: TRACK, u: this.dir(...u), v: this.dir(...v), L, r, T: beats * this.beat, ph, hand: 1, ...o };
  }

  blink(beats, ph, on) {
    return { k: BLINK, T: beats * this.beat, ph, on };
  }

  // ---- the way through ----
  // Somewhere a robot can aim for: on any of the solids given, at a point in this frame, or
  // in the middle of the solid when none is given.
  node(on, at, o = {}) {
    const ids = Array.isArray(on) ? on : [on];
    const first = this.solids[ids[0]];
    const p = at ? this.at(...at) : [first.p[0], first.p[1] + first.hy, first.p[2]];
    this.nodes.push({
      on: ids,
      p,
      free: !at,
      r: o.r || 0.9,
      how: o.how || "hop",
      dash: Boolean(o.dash),
      leg: this.leg,
      line: o.line ? this.at(...o.line) : p,
      ...(o.walls ? { walls: o.walls, dir: this.dir(0, 0, 1) } : {}),
    });
  }

  // A smooth line through the points given, in this frame.
  curve(points) {
    const pts = [];
    const n = 10;
    const get = (i) => points[clamp(i, 0, points.length - 1)];
    for (let i = 0; i < points.length - 1; i += 1) {
      const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)];
      for (let j = 0; j < n; j += 1) {
        const u = j / n;
        pts.push([0, 1, 2].map((e) =>
          0.5 *
          (2 * b[e] + (c[e] - a[e]) * u + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * u * u +
            (3 * b[e] - a[e] - 3 * c[e] + d[e]) * u * u * u)
        ));
      }
    }
    pts.push(points[points.length - 1]);
    return pts;
  }

  // `bare` is for a rail that something else draws.
  rail(line, bare) {
    const pts = line.map((p) => this.at(...p));
    const len = [0];
    for (let i = 1; i < pts.length; i += 1) {
      len.push(len[i - 1] + Math.hypot(...[0, 1, 2].map((e) => pts[i][e] - pts[i - 1][e])));
    }
    const mid = [0, 1, 2].map((e) => (Math.min(...pts.map((p) => p[e])) + Math.max(...pts.map((p) => p[e]))) / 2);
    const reach = Math.max(...pts.map((p) => Math.hypot(...[0, 1, 2].map((e) => p[e] - mid[e]))));
    this.rails.push({ pts, len, b: [...mid, reach], leg: this.leg, bare });
    return this.rails.length - 1;
  }

  // Throws whoever lands on a pad to a point, taking T seconds.
  throwTo(id, to, T) {
    const s = this.solids[id];
    const a = [s.p[0], s.p[1] + s.hy, s.p[2]];
    const b = this.at(...to);
    s.launch = { v: [(b[0] - a[0]) / T, (b[1] - a[1]) / T + 0.5 * FLIGHT_G * T, (b[2] - a[2]) / T], T: T * 1.2 };
    for (let i = 1; i < 12; i += 1) {
      const t = (T * i) / 12;
      this.marks.push([
        a[0] + s.launch.v[0] * t, a[1] + s.launch.v[1] * t - 0.5 * FLIGHT_G * t * t, a[2] + s.launch.v[2] * t,
      ]);
    }
  }

  key(x, y, z) {
    this.keys.push(this.at(x, y, z));
  }
  prop(kind, x, y, z, o = {}) {
    this.props.push({ kind, p: this.at(x, y, z), yaw: this.yaw, leg: this.leg, roll: this.rand(), ...o });
  }
}

// ---- set pieces ----------------------------------------------------------------------
// Each takes the kit and how hard to be, from 0 to 1.

const PIECES = {
  // Toy blocks of all heights, hopped one by one.
  blocks(k, d) {
    let x = 0, y = 0, z = 0;
    const n = k.int(5, 8);
    for (let i = 0; i < n; i += 1) {
      const w = k.r(2.3, 3) - d * 0.5;
      z += k.r(1.3, 2.2) + d * 0.8 + w / 2;
      x = clamp(x + k.r(-2.6, 2.6), -3.4, 3.4);
      y += k.r(-0.7, 1.2);
      k.node(k.box(x, y, z, w, w, w, { skin: "block", ry: k.r(-0.22, 0.22), tint: i }));
      if (i % 3 === 1) k.key(x, y + 2.4, z);
      z += w / 2;
    }
    k.end(x * 0.6, y, z + 1.7);
  },

  // A staircase of books, each a jump up from the last.
  books(k, d) {
    const n = k.int(4, 6);
    let y = 0, z = 0.1, x = 0;
    for (let i = 0; i < n; i += 1) {
      const rise = k.r(1.1, 1.6) + d * 0.5;
      const deep = k.r(2.8, 3.6) - d * 0.5;
      y += rise;
      x = clamp(x + k.r(-1, 1), -1.6, 1.6);
      k.node(
        k.box(x, y, z + deep / 2, k.r(4.2, 5.4), rise + 0.7, deep, { skin: "book", tint: i, ry: k.r(-0.07, 0.07) }),
      );
      z += deep + k.r(0, 0.6 + d * 0.8);
    }
    k.end(x * 0.5, y, z + 1);
  },

  // Narrow rulers and pencils.
  beams(k, d) {
    const n = k.int(2, 3);
    let x = 0, y = 0, z = 0;
    for (let i = 0; i < n; i += 1) {
      const len = k.r(7, 10.5);
      const w = k.r(1.15, 1.5) - d * 0.35;
      z += k.r(1.2, 2.2) + d * 0.6;
      const drop = k.r(-0.8, 0.8);
      const id = k.ramp(x, z, y, z + len, y + drop, w, 0.4, { skin: k.pick(["ruler", "pencil"]), tint: i });
      k.node(id, [x, y + drop * 0.1, z + len * 0.12]);
      k.node(id, [x, y + drop * 0.92, z + len * 0.92], { how: "walk", r: 0.6 });
      y += drop;
      z += len;
      x = clamp(x + k.sign() * k.r(0.6, 1.7), -2.4, 2.4);
    }
    k.end(x * 0.5, y, z + 1.6);
  },

  // A xylophone. Run flat out and it plays a scale.
  bars(k, d) {
    const n = k.int(9, 14);
    const gap = 0.75 + d * 0.9;
    const arc = k.r(-1.6, 2.2);
    const start = k.int(0, 4);
    let z = 0.8;
    for (let i = 0; i < n; i += 1) {
      const u = i / (n - 1);
      const id = k.box(0, Math.sin(u * Math.PI) * arc, z + 0.65, 5.8 - u * 2.4, 0.4, 1.3, {
        skin: "bar",
        tint: i,
        note: 1 + start + i,
      });
      if (i % 3 === 1 || i === n - 1) k.node(id);
      z += 1.3 + gap;
    }
    k.end(0, 0, z + 0.2);
  },

  // Reels of thread, left and right.
  spools(k, d) {
    const n = k.int(5, 7);
    let y = 0, z = 0.4, side = k.sign();
    for (let i = 0; i < n; i += 1) {
      const r = k.r(1.25, 1.6) - d * 0.3;
      z += r + k.r(0.5, 1.1);
      y += k.r(-0.6, 1.1);
      const x = side * k.r(1.3, 2.1);
      k.node(k.drum(x, y, z, r, k.r(1.6, 2.4), { skin: "spool", tint: i }));
      z += r;
      side = -side;
    }
    k.end(0, y, z + 1.4);
  },

  // Boards to run along the side of, with a slow way round underneath on the easier maps.
  walls(k, d) {
    const n = k.int(2, 3 + (d > 0.5 ? 1 : 0));
    let side = k.sign(), z = 1.6;
    const pegs = d < 0.55;
    const list = [];
    for (let i = 0; i < n; i += 1) {
      const len = k.r(8.5, 10);
      const id = k.box(side * 2.25, 6.6, z + len / 2, 0.6, 9.4, len, { skin: "board", tint: i, face: -side });
      list.push({ id, side, a: k.at(side * 1.95, 0, z), b: k.at(side * 1.95, 0, z + len), n: k.dir(-side, 0, 0) });
      z += len + 0.6;
      side = -side;
    }
    if (pegs) {
      let step = 2.6, flip = k.sign();
      while (step < z - 1.2) {
        k.node(k.drum(flip * 0.7, -0.5 + k.r(-0.3, 0.3), step, 0.95, 1.2, { skin: "peg", tint: 1 }));
        step += 3.5;
        flip = -flip;
      }
      k.end(0, 0, z + 1);
    } else {
      k.end(0, -0.4, z + 1.2);
    }
    if (!pegs) k.pending = { how: "wall", walls: list };
  },

  // Steps winding up round a pole, half a turn or a turn and a half.
  spiral(k, d) {
    const hand = k.sign();
    const R = k.r(3.8, 4.5);
    const step = k.r(0.62, 0.74);
    const n = Math.round(((k.chance(0.6) ? TAU : 0) + k.r(1.6, 2.6)) / step) + 1;
    const cz = 1.5 + R;
    k.solid(CYL, 0, n * 0.6, cz, 1.1, n * 0.8 + 3, 1.1, { skin: "pole" });
    let y = 0, x = 0, z = 0, turn = 0;
    for (let i = 0; i < n; i += 1) {
      const a = i * step;
      y += k.r(0.9, 1.25) + d * 0.35;
      x = hand * Math.sin(a) * R;
      z = cz - Math.cos(a) * R;
      turn = hand * (Math.PI / 2 - a);
      k.node(k.box(x, y, z, 2.5 - d * 0.3, 0.5, 2.3 - d * 0.3, { skin: "tread", tint: i, ry: turn }));
    }
    k.end(x + Math.sin(turn) * 1.3, y, z + Math.cos(turn) * 1.3, turn);
    k.node(k.box(0, 0, 1.9, 2.4, 0.5, 3.6, { skin: "tread", tint: n }), [0, 0, 1.9]);
    k.end(0, 0, 5);
  },

  // Up a ruler, off the end and down another.
  hill(k, d) {
    const up = k.r(2.6, 4.2), run = k.r(8, 10);
    const w = 3.4 - d * 0.8;
    const a = k.ramp(0, 0.05, 0, run, up, w, 0.4, { skin: "ruler", tint: 0 });
    k.node(a, [0, up * 0.93, run * 0.93], { how: "walk" });
    k.key(0, up + 2, run + 1.8);
    const gap = k.r(2.6, 3.6) + d * 1.4;
    const down = k.r(1.5, 4);
    const x = k.r(-1.5, 1.5);
    const b = k.ramp(x, run + gap, up - 0.3, run + gap + run, up - 0.3 - down, w, 0.4, { skin: "ruler", tint: 1 });
    k.node(b, [x, up - 0.3 - down * 0.15, run + gap + run * 0.15]);
    k.node(b, [x, up - 0.3 - down * 0.93, run + gap + run * 0.93], { how: "walk" });
    k.end(x, up - 0.3 - down, run * 2 + gap + 0.1);
  },

  // Flat gears in mesh, each turning the other way from the last.
  gears(k, d) {
    const n = k.int(3, 5);
    let x = 0, y = 0, z = 0, r0 = 0, hand = k.sign(), side = k.sign();
    for (let i = 0; i < n; i += 1) {
      const r = k.r(2.7, 3.6) - d * 0.4;
      const a = i === 0 ? 0 : side * k.r(0.35, 0.85);
      const reach = i === 0 ? r + 0.5 : r0 + r + 0.35;
      x += Math.sin(a) * reach;
      z += Math.cos(a) * reach;
      y += i ? k.r(-0.25, 0.7) : 0;
      const teeth = Math.round(r * 5);
      const id = k.drum(x, y, z, r, 0.7, {
        skin: "gear",
        tint: i,
        size: teeth,
        m: k.tick([x, 0, z], [0, 1, 0], (hand * (0.5 + d * 0.4)) / r, 1, 0),
      });
      k.drum(x, y + 1.1, z, 0.55, 1.4, { skin: "axle", tint: i });
      k.node(id, [x - side * 1.6, y, z], { r: 1 });
      if (d > 0.45 && i % 2 === 1) {
        k.box(x, y + 0.85, z, r * 2 - 0.5, 0.35, 0.35, {
          skin: "arm",
          hurt: 1,
          m: k.spin([x, 0, z], [0, 1, 0], 8 * hand),
        });
      }
      r0 = r;
      hand = -hand;
      side = -side;
    }
    k.end(x * 0.8, y, z + r0 + 0.5);
  },

  // A water wheel: hop on at the bottom, off near the top.
  wheel(k, d) {
    const R = k.r(4.4, 5.4);
    const n = 6;
    const cy = R * 0.45, cz = R + 1.4;
    const beats = d > 0.5 ? 12 : 16;
    const ids = [];
    for (let i = 0; i < n; i += 1) {
      ids.push(k.box(0, cy, cz - R, 3, 0.4, 2.1, {
        skin: "tray",
        tint: i,
        m: k.spin([0, cy, cz], [1, 0, 0], beats, i / n, { level: true }),
      }));
    }
    k.prop("wheel", 0, cy, cz, { r: R, w: 3.2, T: beats * k.beat, n });
    k.node(ids, null, { line: [0, 0, 1.2] });
    k.end(0, cy + R * 0.62, cz + R * 0.8 + 1.4);
  },

  // Pistons, up and down on the beat.
  pistons(k, d) {
    const n = k.int(4, 6);
    const rise = k.r(1.6, 2.6);
    let x = 0, y = 0, z = 0;
    const shift = k.pick([0.5, 0.25]);
    for (let i = 0; i < n; i += 1) {
      const r = 1.45 - d * 0.25;
      z += k.r(1.1, 1.8) + d * 0.5 + r;
      x = clamp(x + k.r(-1.7, 1.7), -2.2, 2.2);
      const base = y + k.r(-0.9, -0.3);
      const id = k.drum(x, base, z, r, 5, {
        skin: "piston",
        tint: i,
        m: k.slide(0, rise, 0, 4, i * shift, { w: PISTON, a: 0.3, b: 0.5, c: 0.8 }),
      });
      k.node(id);
      y = base + rise * 0.5 + 0.2;
      z += r;
    }
    k.end(x * 0.5, y, z + 1.5);
  },

  // Side rams that shove across a shelf.
  rams(k, d) {
    const n = k.int(3, 5);
    const gap = 4.3 - d * 0.5;
    const len = n * gap + 2.4;
    const w = 3.6;
    const deck = k.box(0, 0, len / 2, w, 0.7, len, { skin: "shelf" });
    let side = k.sign();
    const shift = k.pick([0.5, 0.25, 0.75]);
    k.node(deck, [0, 0, 0.9], { how: "walk" });
    for (let i = 0; i < n; i += 1) {
      const z = 2.7 + i * gap;
      k.box(side * (w / 2 + 1.75), 1.9, z, 3.2, 1.75, 1.8, {
        skin: "ram",
        tint: i,
        face: -side,
        m: k.slide(-side * (w - 0.35), 0, 0, 4, i * shift, { w: PISTON, a: 0.5, b: 0.6, c: 0.72 }),
      });
      k.node(deck, [0, 0, z + gap / 2 + 0.05], { how: "walk", r: 0.5 });
      if (d > 0.35) side = -side;
    }
    k.end(0, 0, len + 1.2);
  },

  // Stamping presses. Under one at the wrong moment and you are a coin.
  stampers(k, d) {
    const n = k.int(3, 4);
    const gap = 4.6 - d * 0.5;
    const len = n * gap + 1.6;
    const deck = k.box(0, 0, len / 2, 4, 0.7, len, { skin: "shelf" });
    k.node(deck, [0, 0, 0.8], { how: "walk", r: 0.6 });
    const shift = k.pick([0.5, 0.25]);
    for (let i = 0; i < n; i += 1) {
      const z = 2.9 + i * gap;
      k.box(0, 6.3, z, 3.7, 2.8, 2.1, {
        skin: "stamper",
        tint: i,
        crush: true,
        m: k.slide(0, -3.45, 0, 4, i * shift, { w: PISTON, a: 0.55, b: 0.62, c: 0.75 }),
      });
      k.prop("gantry", 0, 0, z, { w: 4.8, h: 7.2 });
      k.node(deck, [0, 0, z + gap / 2 + 0.02], { how: "walk", r: 0.5 });
    }
    k.end(0, 0, len + 1.1);
  },

  // Clock weights swinging across a plank.
  pendulums(k, d) {
    const n = k.int(3, 4);
    const gap = 4.7;
    const len = n * gap + 1.8;
    const w = 2.6 - d * 0.6;
    const deck = k.box(0, 0, len / 2, w, 0.6, len, { skin: "plank" });
    k.node(deck, [0, 0, 0.8], { how: "walk", r: 0.6 });
    const shift = k.pick([0.25, 0.5, 0.125]);
    const L = 6.4;
    for (let i = 0; i < n; i += 1) {
      const z = 3 + i * gap;
      k.ball(0, 1.25, z, 0.95, {
        skin: "bob",
        tint: i,
        hurt: 1,
        arm: L,
        m: k.swing([0, 1.25 + L, z], [0, 0, 1], 1.02, 4, i * shift),
      });
      k.prop("gantry", 0, 0, z, { w: 7, h: 1.25 + L, thin: true });
      k.node(deck, [0, 0, z + gap / 2], { how: "walk", r: 0.5 });
    }
    k.end(0, 0, len + 1.2);
  },

  // Metronome arms lying down, wiping the floor. Jump them.
  wipers(k, d) {
    const n = k.int(3, 4);
    const gap = 5.6;
    const len = n * gap + 1.8;
    const w = 4.6;
    const deck = k.box(0, 0, len / 2, w, 0.7, len, { skin: "shelf" });
    let side = k.sign();
    k.node(deck, [0, 0, 0.8], { how: "walk", r: 0.7 });
    for (let i = 0; i < n; i += 1) {
      const z = 3.6 + i * gap;
      const px = side * (w / 2 + 0.2);
      k.box(px - side * 2.3, 0.75, z, 4.6, 0.36, 0.36, {
        skin: "arm",
        tint: i,
        hurt: 1,
        m: k.swing([px, 0, z], [0, 1, 0], 0.5, d > 0.5 ? 3 : 4, i * 0.25),
      });
      k.prop("pin", px, 0, z, {});
      k.node(deck, [0, 0, z + gap / 2], { how: "hop", r: 0.8 });
      side = -side;
    }
    k.end(0, 0, len + 1.1);
  },

  // A round stage with an arm going round it.
  sweeper(k, d) {
    const r = k.r(6, 7.2);
    const z = r + 0.4;
    const hand = k.sign();
    const deck = k.drum(0, 0, z, r, 0.9, { skin: "stage" });
    k.drum(0, 2, z, 0.95, 2, { skin: "hub" });
    const beats = d > 0.5 ? 8 : 12;
    k.box(0, 0.82, z, r * 2 - 0.5, 0.4, 0.4, { skin: "arm", hurt: 1, m: k.spin([0, 0, z], [0, 1, 0], beats * hand) });
    if (d > 0.62) {
      k.box(0, 0.82, z, 0.4, 0.4, r * 2 - 0.5, {
        skin: "arm",
        tint: 1,
        hurt: 1,
        m: k.spin([0, 0, z], [0, 1, 0], beats * hand),
      });
    }
    const side = k.sign();
    k.node(deck, [0, 0, 1.6], { how: "walk" });
    k.node(deck, [side * 3.4, 0, z], { r: 1.2 });
    k.key(-side * 4, 1.6, z);
    k.node(deck, [0, 0, r * 2 - 0.8], { r: 1 });
    k.end(0, 0, r * 2 + 0.9);
  },

  // Conveyor belts, some helping and some not.
  belts(k, d) {
    const n = k.int(3, 4);
    let z = 0.6, x = 0, y = 0;
    for (let i = 0; i < n; i += 1) {
      const len = k.r(6.5, 9);
      const kind = k.pick(d > 0.3 ? ["with", "against", "left", "right"] : ["with", "with", "against", "left"]);
      const v = 3.4 + d * 1.6;
      const belt = kind === "with"
        ? [0, v]
        : kind === "against"
        ? [0, -v * 0.8]
        : [kind === "left" ? v * 0.7 : -v * 0.7, 0];
      const id = k.box(x, y, z + len / 2, 4.2, 0.8, len, { skin: "belt", tint: i, belt });
      k.node(id, [x, y, z + 1.1]);
      const bar = k.sign();
      if (k.chance(0.7)) {
        k.box(x + bar * 0.95, y + 0.95, z + len * 0.55, 2.3, 0.95, 0.7, { skin: "parcel", tint: i });
        k.node(id, [x - bar * 1.15, y, z + len * 0.55], { how: "walk", r: 0.7 });
      }
      k.node(id, [x, y, z + len - 0.9], { how: "walk", r: 0.8 });
      z += len + k.r(1.3, 2) + d * 0.8;
      if (i < n - 1) {
        x = clamp(x + k.r(-1.6, 1.6), -2, 2);
        y += k.r(-0.5, 0.8);
      }
    }
    k.end(x * 0.6, y, z);
  },

  // Tiles that turn over in twos: half are there on one bar, half on the next.
  flips(k, d) {
    const rows = k.int(5, 8);
    const t = 2.5, s = 2.85;
    const beats = d > 0.5 ? 4 : 6;
    let z = 0.5;
    for (let i = 0; i < rows; i += 1) {
      const ids = [];
      for (const c of [0, -1, 1]) {
        ids.push(k.box(c * s, 0, z + t / 2, t, 0.35, t, {
          skin: "flip",
          tint: Math.abs(i + c) % 2,
          m: k.blink(beats, (Math.abs(i + c) % 2) * 0.5, 0.6),
        }));
      }
      k.node(ids, null, { line: [0, 0, z + t / 2] });
      z += s;
    }
    k.end(0, 0, z + 0.5);
  },

  // Cuckoos bursting out of a wall of clocks.
  cuckoos(k, d) {
    const n = k.int(4, 5);
    const gap = 3.9;
    const len = n * gap + 1.4;
    const side = k.sign();
    const deck = k.box(0, 0, len / 2, 3, 0.7, len, { skin: "shelf" });
    k.box(side * 2.6, 5.2, len / 2, 1.4, 6.6, len, { skin: "clockwall", face: -side });
    k.node(deck, [0, 0, 0.7], { how: "walk", r: 0.6 });
    const shift = k.pick([0.25, 0.5]);
    for (let i = 0; i < n; i += 1) {
      const z = 2.4 + i * gap;
      k.box(side * 2.5, 1.65, z, 1.4, 1, 1.05, {
        skin: "cuckoo",
        tint: i,
        hurt: 1,
        face: -side,
        m: k.slide(-side * 2.9, 0, 0, 4, i * shift, { w: PISTON, a: 0.62, b: 0.68, c: 0.82 }),
      });
      k.prop("door", side * 1.88, 0, z, { side, T: 4 * k.beat, ph: i * shift });
      k.node(deck, [0, 0, z + gap / 2], { how: "walk", r: 0.45 });
    }
    k.end(0, 0, len + 1.1);
  },

  // Jack-in-the-box: up and over.
  jack(k) {
    const T = k.r(1.25, 1.6);
    const far = k.r(13, 20), up = k.r(3, 7);
    const x = k.r(-3, 3);
    const box = k.box(0, 0.5, 2.3, 2.8, 1.2, 2.8, { skin: "jack" });
    k.node(box, null, { how: "launch" });
    const land = k.drum(x, up, far + 3, 3.3, 1, { skin: "target" });
    k.throwTo(box, [x, up, far + 3], T);
    k.key(x * 0.5, up + 3.4 + T, far * 0.5 + 2.6);
    k.node(land, null, { how: "fly", r: 2 });
    k.end(x, up, far + 7.6);
  },

  // A cannon, for the view.
  cannon(k) {
    const T = k.r(1.9, 2.3);
    const far = k.r(27, 36), up = k.r(-3, 4);
    const x = k.r(-6, 6);
    const box = k.drum(0, 0.4, 2.5, 1.5, 1.2, { skin: "cannon" });
    k.node(box, null, { how: "launch" });
    const land = k.drum(x, up, far + 3, 3.8, 1, { skin: "target" });
    k.throwTo(box, [x, up, far + 3], T);
    k.node(land, null, { how: "fly", r: 2 });
    k.end(x, up, far + 8.2);
  },

  // Toy drums. Everything bounces.
  drums(k, d) {
    const n = k.int(3, 5);
    let y = 0, z = 0.6, x = 0;
    for (let i = 0; i < n; i += 1) {
      const r = 1.85 - d * 0.3;
      z += r + k.r(1.6, 2.6);
      x = clamp(x + k.r(-2.2, 2.2), -3, 3);
      const rise = i === 0 ? -0.6 : k.r(0.4, 1.9);
      y += rise;
      k.node(k.drum(x, y, z, r, 1.6, { skin: "drum", tint: i, bounce: 16.5 }), null, {
        how: i ? "bounce" : "hop",
        r: 1,
      });
      if (i === 1) k.key(x, y + 3.6, z);
      z += r;
    }
    k.pending = { how: "bounce" };
    k.end(x * 0.6, y + 1.2, z + 2.2);
  },

  // Flat cars going round a loop. Ride the straight.
  train(k, d) {
    const L = k.r(9, 12), r = 3.2;
    const hand = k.sign();
    const cars = 8;
    const loop = 4 * L + TAU * r;
    const beats = Math.round(loop / (6.2 + d * 1.6) / k.beat / 4) * 4;
    const z0 = r + 1.9;
    const ids = [];
    for (let i = 0; i < cars; i += 1) {
      ids.push(k.box(hand * r, 0.1, z0 + L, 2.6, 0.8, 3.4, {
        skin: "car",
        tint: i,
        m: k.track([0, 0, 1], [hand, 0, 0], L, r, beats, i / cars, { hand }),
      }));
    }
    k.prop("track", hand * r, -0.72, z0 + L, { L, r });
    k.node(ids, null, { line: [0, 0, z0 + L] });
    k.end(0, 0, z0 + L * 2 + r + 1.9);
  },

  // Level crossings with something coming.
  crossing(k, d) {
    const n = k.int(2, 3);
    let z = 0;
    const span = 17;
    for (let i = 0; i < n; i += 1) {
      const deck = k.box(0, 0, z + 3.9, 4.4, 0.7, 7.8, { skin: "crossing" });
      k.node(deck, [0, 0, z + 0.9], { how: "walk", r: 0.6 });
      const dir = k.sign();
      const long = k.r(6, 8);
      const beats = d > 0.5 ? 6 : 8;
      k.box(-dir * span, 2.5, z + 4.1, long, 2.4, 2, {
        skin: "engine",
        tint: i,
        hurt: 1,
        face: dir,
        m: k.slide(dir * span * 2, 0, 0, beats, i * 0.37, { w: SAW }),
      });
      k.prop("crossing", 0, 0, z + 4.1, { span });
      k.node(deck, [0, 0, z + 6.9], { how: "walk", r: 0.6 });
      z += 7.8;
    }
    k.end(0, 0, z + 1);
  },

  // Spinning tops at large on a tray.
  tops(k, d) {
    const len = k.r(13, 15), w = 9.5;
    const deck = k.box(0, 0, len / 2 + 0.6, w, 0.8, len, { skin: "tray2" });
    const n = 3 + Math.round(d);
    k.node(deck, [0, 0, 1.6], { how: "walk" });
    for (let i = 0; i < n; i += 1) {
      const z = 3.8 + (i * (len - 5.2)) / (n - 1);
      const side = i % 2 ? 1 : -1;
      const r = k.r(1.9, 2.6);
      k.drum(side * 1.1 + r, 1.75, z, 0.95, 1.6, {
        skin: "top",
        tint: i,
        hurt: 1,
        m: k.spin([side * 1.1, 0, z], [0, 1, 0], (d > 0.5 ? 4 : 6) * side, k.rand()),
      });
      if (i < n - 1) k.node(deck, [-side * 3.6, 0, z + (len - 5.2) / (n - 1) / 2], { how: "walk", r: 0.8 });
    }
    k.node(deck, [0, 0, len - 0.4], { how: "walk", r: 0.9 });
    k.end(0, 0, len + 1.6);
  },

  // A long wire to grind down.
  wire(k, d) {
    const far = k.r(28, 42), drop = k.r(3, 8), sway = k.r(-7, 7);
    const pts = [
      [0, 0.9, 2.4], [sway * 0.2, 0.3, far * 0.2], [sway * 0.75, -drop * 0.45, far * 0.45],
      [sway * 1.05, -drop * 0.9, far * 0.72], [sway * 0.9, -drop + 0.3, far * 0.9], [sway * 0.8, -drop + 0.8, far],
    ];
    const rail = k.rail(k.curve(pts));
    k.prop("post", 0, 0.9, 2.4, {});
    k.prop("post", sway * 0.8, -drop + 0.8, far, {});
    k.nodes.push({
      on: [],
      p: k.at(0, 0.9, 3),
      free: false,
      r: 1,
      how: "rail",
      rail,
      leg: k.leg,
      line: k.at(0, 0, 2.4),
    });
    const beads = d > 0.3 ? k.int(1, 2) : 0;
    const { len } = k.rails[rail];
    const total = len[len.length - 1];
    for (let i = 0; i < beads; i += 1) {
      const at = total * (0.42 + i * 0.28);
      let j = 0;
      while (len[j + 1] < at) j += 1;
      const p = k.rails[rail].pts[j];
      const id = k.ball(0, 0, 0, 0.62, { skin: "bead", tint: i, hurt: 1 });
      const s = k.solids[id];
      s.p = [p[0], p[1] + 0.35, p[2]];
      s.P = s.p.slice();
    }
    for (const u of [0.45, 0.75])
      k.nodes.push({
        on: [],
        p: k.at(sway, -drop * u, far * u),
        free: false,
        r: 1,
        how: "pass",
        leg: k.leg,
        line: k.at(sway * Math.min(1, u * 1.6), -drop * u, far * u),
      });
    k.pending = { how: "offrail" };
    k.end(sway * 0.8, -drop, far + 2.4);
  },

  // A turning floor with horses on it.
  carousel(k, d) {
    const r = k.r(6.8, 7.6);
    const z = r + 0.5;
    const hand = k.sign();
    const beats = (d > 0.5 ? 14 : 18) * hand;
    const deck = k.drum(0, 0, z, r, 0.8, { skin: "merry", m: k.spin([0, 0, z], [0, 1, 0], beats) });
    k.drum(0, 5.4, z, 2.1, 5.4, { skin: "merrypole" });
    const n = 6;
    for (let i = 0; i < n; i += 1) {
      k.box(0, 2.3, z - 4.9, 2.1, 1.5, 0.8, {
        skin: "horse",
        tint: i,
        face: hand,
        m: k.spin([0, 0, z], [0, 1, 0], beats, i / n, { bob: 0.35, bobT: 4 * k.beat, bobPh: i / 3 }),
      });
    }
    k.prop("canopy", 0, 5.6, z, { r: r + 0.5, T: beats * k.beat });
    k.node(deck, [0, 0, 1.4], { how: "hop", r: 0.8 });
    k.node(deck, [-hand * 6, 0, z], { how: "walk", r: 1 });
    k.node(deck, [0, 0, r * 2 - 0.5], { how: "walk", r: 1 });
    k.end(0, 0, r * 2 + 1);
  },

  // Planks rocking on their middles.
  seesaws(k, d) {
    const n = k.int(3, 4);
    let z = 0.4, x = 0;
    for (let i = 0; i < n; i += 1) {
      const len = k.r(6.4, 7.6);
      z += k.r(0.9, 1.5) + d * 0.5;
      x = clamp(x + k.r(-1.2, 1.2), -1.8, 1.8);
      const c = z + len / 2;
      const id = k.box(x, 0, c, 2.9 - d * 0.6, 0.35, len, {
        skin: "seesaw",
        tint: i,
        m: k.swing([x, -0.3, c], [1, 0, 0], 0.2 + d * 0.08, 8, i * 0.5),
      });
      k.prop("fulcrum", x, -0.4, c, {});
      k.node(id);
      z += len;
    }
    k.end(x * 0.5, 0, z + 1.3);
  },

  // Rolling drums, like the inside of a musical box.
  barrels(k, d) {
    const n = k.int(3, 5);
    let z = 0.4;
    let y = 0;
    for (let i = 0; i < n; i += 1) {
      const r = k.r(1.7, 2.3);
      z += r * 0.8 + 0.5 + d * 0.4;
      const way = k.chance(0.45 + d * 0.3) ? -1 : 1;
      const s = k.solid(CYL, 0, y - r, z, r, 2.6, r, {
        skin: "barrel",
        tint: i,
        rz: Math.PI / 2,
        m: k.spin([0, y - r, z], [1, 0, 0], way * (10 - d * 3), k.rand()),
      });
      k.node(s, [0, y, z], { r: 0.9 });
      z += r * 0.8 + 0.5;
      y += k.r(-0.4, 0.5);
    }
    k.end(0, y, z + 0.4);
  },

  // A bridge of dominoes that lays itself down and stands up again, over and over.
  dominoes(k, d) {
    const n = k.int(5, 7);
    const len = 3;
    const beats = 8;
    let z = 0.5;
    for (let i = 0; i < n; i += 1) {
      const id = k.box(0, 0, z + len / 2, 3.6, 0.5, len - 0.15, {
        skin: "domino",
        tint: i,
        m: k.hinge([0, -0.25, z], [1, 0, 0], -1.45, beats, -i * 0.09, 0.52 - d * 0.08, 0.6, 0.86),
      });
      k.node(id, [0, 0, z + len * 0.55], { r: 0.9 });
      z += len;
    }
    k.end(0, 0, z + 0.6);
  },

  // Stand over the fan and go up.
  fan(k) {
    const h = k.r(7, 10);
    k.box(0, 0, 2.9, 4.6, 0.7, 5, { skin: "shelf" });
    const id = k.drum(0, 0.16, 2.9, 1.9, 0.3, { skin: "fan" });
    const p = k.at(0, 0, 2.9);
    k.zones.push({ x: p[0], y: p[1], z: p[2], r: 1.8, h: h + 2.4, v: 10, leg: k.leg });
    k.marks.push([p[0], p[1] + h + 2, p[2]]);
    k.node(id, null, { how: "lift", r: 0.8 });
    k.nodes[k.nodes.length - 1].top = p[1] + h + 0.6;
    k.key(0, h + 1.8, 2.9);
    k.end(0, h, 6.4);
  },

  // A clock face on its back. Go round by the numbers and mind the hands.
  dial(k, d) {
    const R = 7.4;
    const z = R + 1.6;
    const side = k.sign();
    const ids = [];
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * TAU;
      ids.push(k.drum(side * Math.sin(a) * R, 0, z - Math.cos(a) * R, 1.25, 1, {
        skin: "numeral",
        tint: i,
        size: ((6 + (side > 0 ? -i : i)) % 12 + 12) % 12 || 12,
      }));
    }
    k.drum(0, 0, z, 1.7, 1, { skin: "dialhub" });
    k.box(0, 0.85, z + R * 0.45, 0.42, 0.42, R * 1.35, {
      skin: "hand",
      hurt: 1,
      m: k.tick([0, 0, z], [0, 1, 0], -TAU / 12, d > 0.5 ? 1 : 2, 0),
    });
    k.prop("dial", 0, -1.4, z, { r: R + 1.8 });
    for (const i of [0, 1, 2, 3, 4, 5, 6]) k.node(ids[i], null, { r: 0.8 });
    k.key(0, 1.8, z);
    k.end(0, 0, z + R + 2.6);
  },

  // Six seats on a turntable, one notch at a time.
  revolver(k, d) {
    const R = 4.7, z = R + 1.7;
    const hand = k.sign();
    const ids = [];
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * TAU;
      ids.push(k.drum(Math.sin(a) * R, 0, z - Math.cos(a) * R, 1.45, 0.8, {
        skin: "seat",
        tint: i,
        m: k.tick([0, 0, z], [0, 1, 0], (hand * TAU) / 6, d > 0.5 ? 2 : 3, 0),
      }));
    }
    k.drum(0, 0.9, z, 1.1, 2.4, { skin: "hub" });
    k.prop("spokes", 0, -0.6, z, { r: R, n: 6, tick: [hand / 6, (d > 0.5 ? 2 : 3) * k.beat] });
    k.node(ids, null, { line: [0, 0, 1.7] });
    k.end(0, 0, z + R + 1.8);
  },

  // Buckets on a chain, always going up.
  buckets(k, d) {
    const L = k.r(3.4, 5), r = 1.7;
    const n = 6;
    const z = r + 1.6;
    const loop = 4 * L + TAU * r;
    const beats = Math.round(loop / (2.6 + d * 0.8) / k.beat / 2) * 2;
    const ids = [];
    for (let i = 0; i < n; i += 1) {
      ids.push(k.box(0, L + 0.2, z, 3, 0.4, 2, {
        skin: "tray",
        tint: i,
        m: k.track([0, 1, 0], [0, 0, 1], L, r, beats, i / n, { level: true }),
      }));
    }
    k.prop("chain", 0, L, z, { L, r, w: 3.4, T: beats * k.beat });
    k.node(ids, null, { line: [0, 0, 1.6] });
    k.end(0, L * 2 + 0.7, z + r + 2.1);
  },

  // Two trays that trade places.
  ferries(k, d) {
    const go = k.r(12, 16);
    const beats = d > 0.5 ? 10 : 12;
    const ids = [0, 1].map((i) => k.box(i ? 1.9 : -1.9, 0, 2.4, 3, 0.45, 3.2, {
      skin: "tray",
      tint: i,
      m: k.slide(0, 0, go, beats, i * 0.5, { w: PISTON, a: 0.16, b: 0.5, c: 0.66 }),
    }));
    k.prop("cable", 0, 6, 2.4 + go / 2, { len: go + 4 });
    k.key(0, 1.6, 2.4 + go / 2);
    k.node(ids, null, { line: [0, 0, 2.4] });
    k.end(0, 0, go + 5.2);
  },

  // Up a chute with marbles coming down it, and pockets at the sides to let them by.
  marbles(k, d) {
    const len = k.r(19, 23), rise = len * k.r(0.2, 0.28);
    const w = 6.6;
    const deck = k.ramp(0, 0.05, 0, len, rise, w, 0.6, { skin: "chute" });
    const at = (z) => (z / len) * rise;
    const beats = d > 0.5 ? 6 : 8;
    [-2.1, 0, 2.1].forEach((x, i) => {
      for (let j = 0; j < 2; j += 1) {
        k.ball(x, at(len - 0.5) + 1, len - 0.5, 0.95, {
          skin: "marble",
          tint: i * 2 + j,
          hurt: 1,
          m: k.slide(0, at(0.8) - at(len - 0.5), 1.3 - len, beats, (i * 0.37 + j * 0.5) % 1, { w: SAW }),
        });
      }
    });
    const rows = 3;
    k.node(deck, [0, at(0.4), 0.4], { how: "walk", r: 0.8 });
    let side = k.sign();
    const cuts = { 1: [0.9], "-1": [0.9] };
    for (let i = 1; i <= rows; i += 1) {
      const z = (len * i) / (rows + 1);
      const id = k.ramp(side * 4.5, z - 1.4, at(z - 1.4), z + 1.4, at(z + 1.4), 2.6, 0.6, { skin: "pocket", tint: i });
      k.node(id, [side * 4.5, at(z), z], { r: 0.7 });
      cuts[side].push(z - 1.4, z + 1.4);
      side = -side;
    }
    for (const s of [1, -1]) {
      cuts[s].push(len);
      for (let i = 0; i < cuts[s].length; i += 2) {
        const [a, b] = [cuts[s][i], cuts[s][i + 1]];
        if (b - a > 0.8) k.ramp(s * (w / 2 + 0.2), a, at(a) + 0.55, b, at(b) + 0.55, 0.4, 1.2, { skin: "curb" });
      }
    }
    k.node(deck, [0, at(len - 0.8), len - 0.8], { how: "walk", r: 0.9 });
    k.end(0, rise, len + 0.1);
  },

  // Flat out: hurdles to jump, bars to slide under, arrows to hit.
  hurdles(k, d) {
    const n = k.int(4, 6);
    const gap = 6;
    const len = n * gap + 7;
    const w = 5;
    const deck = k.box(0, 0, len / 2, w, 0.7, len, { skin: "lane" });
    const first = k.box(0, 0.06, 2, 2.4, 0.12, 2.4, { skin: "boost", boost: 16.5 });
    k.node([deck, first], [0, 0, 1], { how: "walk", r: 1.2, dash: true });
    let side = k.sign();
    for (let i = 0; i < n; i += 1) {
      const z = 6.5 + i * gap;
      if (i % 2 === 0) {
        k.box(0, 0.95, z, w - 0.4, 0.95, 0.4, { skin: "hurdle", tint: i });
        k.node(deck, [0, 0, z + 2], { r: 1.1 });
      } else {
        // Room to go round one end, for those who don't know they can slide.
        k.box(side * 0.9, 3.4, z, w - 1.6, 2.35, 0.5, { skin: "bar2", tint: i });
        k.node(deck, [-side * 1.75, 0, z], { how: "walk", r: 0.5 });
        side = -side;
      }
    }
    if (d > 0.4) k.box(0, 0.06, len - 2, 2.4, 0.12, 2.4, { skin: "boost", boost: 16.5 });
    k.end(0, 0, len + (d > 0.4 ? 3.2 : 1.4));
  },

  // Pegs up a board.
  pegs(k, d) {
    const n = k.int(6, 8);
    let y = 0, z = 1.6, side = k.sign();
    for (let i = 0; i < n; i += 1) {
      y += k.r(1.1, 1.5) + d * 0.35;
      const x = side * k.r(1.6, 2.3);
      k.node(k.drum(x, y, z, 1.15 - d * 0.15, 0.7, { skin: "peg", tint: i }));
      z += k.r(0.7, 1.2);
      side = -side;
    }
    k.prop("pegboard", 0, y / 2 - 1.4, z + 0.9, { w: 8, h: y + 3 });
    k.end(0, y + 0.8, z + 1.5);
  },

  // Arrows, a ramp and a long way down.
  leap(k, d) {
    const run = 9;
    const deck = k.box(0, 0, run / 2, 4, 0.7, run, { skin: "lane" });
    const first = k.box(0, 0.06, 2, 2.6, 0.12, 2.6, { skin: "boost", boost: 17 });
    k.box(0, 0.06, 6, 2.6, 0.12, 2.6, { skin: "boost", boost: 17 });
    k.node([deck, first], [0, 0, 1], { how: "walk", r: 1.2, dash: true });
    const ramp = k.ramp(0, run, 0, run + 4.5, 1.5, 4, 0.5, { skin: "lane" });
    k.node(ramp, [0, 1.35, run + 3.4], { how: "walk", r: 1.6, dash: true });
    k.key(0, 4, run + 9);
    const gap = 6.2 + d * 2;
    k.end(0, k.r(-1.5, 0.3), run + 4.5 + gap);
  },

  // Pairs of scale pans.
  scales(k, d) {
    const n = k.int(3, 4);
    let z = 0.4;
    const y = k.r(0.2, 0.7);
    for (let i = 0; i < n; i += 1) {
      z += 1.2 + d * 0.6 + 1.4;
      const ids = [-1, 1].map((s) => k.drum(s * 1.9, i * y - 1.3, z, 1.5 - d * 0.15, 0.5, {
        skin: "pan",
        tint: i,
        m: k.slide(0, 2.6, 0, 6, (s > 0 ? 0.5 : 0) + i * 0.25),
      }));
      k.prop("beam", 0, i * y + 4, z, { T: 6 * k.beat, ph: i * 0.25 });
      k.node(ids, null, { line: [0, i * y, z] });
      z += 1.4;
    }
    k.end(0, n * y, z + 1.4);
  },

  // Trays on long strings.
  swings(k, d) {
    const n = k.int(3, 4);
    let z = 0.4;
    const L = 7.5;
    let y = 0;
    for (let i = 0; i < n; i += 1) {
      z += 1.3 + d * 0.7 + 1.35;
      y += k.r(-0.3, 0.6);
      const id = k.box(0, y, z, 2.8, 0.4, 2.7, {
        skin: "swing",
        tint: i,
        arm: L,
        m: k.swing([0, y + L, z], [0, 0, 1], 0.36 + d * 0.12, 8, i * 0.5, { level: true }),
      });
      k.prop("gantry", 0, y, z, { w: 9, h: L, thin: true });
      k.node(id);
      z += 1.35;
    }
    k.end(0, y, z + 1.4);
  },

  // Parcels going by on crossways belts.
  river(k, d) {
    const n = k.int(3, 5);
    const span = 11;
    let z = 0.9, dir = k.sign();
    for (let i = 0; i < n; i += 1) {
      const beats = Math.round(k.r(12, 16) - d * 4);
      const deep = 2.7;
      const ids = [];
      for (let j = 0; j < 3; j += 1) {
        ids.push(k.box(-dir * span, 0, z + deep / 2, 4 - d * 0.6, 0.9, deep - 0.2, {
          skin: "raft",
          tint: i * 3 + j,
          m: k.slide(dir * span * 2, 0, 0, beats, j / 3 + i * 0.17, { w: SAW }),
        }));
      }
      k.prop("sluice", 0, -0.9, z + deep / 2, { span, dir });
      k.node(ids, null, { line: [0, 0, z + deep / 2] });
      z += deep + 0.3 + d * 0.4;
      dir = -dir;
    }
    k.end(0, 0, z + 0.7);
  },

  // Through the sails.
  windmill(k, d) {
    const n = k.int(1, 2) + (d > 0.4 ? 1 : 0);
    const gap = 6.4;
    const len = n * gap + 1.6;
    const deck = k.box(0, 0, len / 2, 3.4, 0.7, len, { skin: "plank" });
    k.node(deck, [0, 0, 1], { how: "walk", r: 0.7 });
    for (let i = 0; i < n; i += 1) {
      const z = 3.8 + i * gap;
      const hand = k.sign();
      const beats = (d > 0.5 ? 12 : 16) * hand;
      for (let j = 0; j < 4; j += 1) {
        const a = (j / 4) * TAU;
        k.box(0, 5.3 + 2.95 + 2.05, z, 1.3, 4.1, 0.35, {
          skin: "sail",
          tint: j,
          hurt: 1,
          m: k.spin([0, 5.3, z], [0, 0, 1], beats, a / TAU),
        });
      }
      k.prop("mill", 0, 5.3, z, { side: k.sign() });
      k.node(deck, [0, 0, z + gap / 2 - 0.2], { how: "walk", r: 0.7 });
    }
    k.end(0, 0, len + 1.1);
  },

  // A sheet of ice with stones gliding over it. Nobody stops quickly here.
  rink(k, d) {
    const n = k.int(2, 3) + (d > 0.5 ? 1 : 0);
    const gap = 5.4, len = n * gap + 2.6;
    const deck = k.box(0, 0, len / 2 + 0.2, 8.4 - d, 0.8, len, { skin: "ice", ice: true });
    k.node(deck, [0, 0, 1.2], { how: "walk", r: 1 });
    const side = k.sign();
    for (let i = 0; i < n; i += 1) {
      const z = 3.8 + i * gap;
      k.drum(-side * 3, 0.95, z, 1.05, 0.9, {
        skin: "stone",
        tint: i,
        hurt: 1,
        m: k.slide(side * 6, 0, 0, d > 0.5 ? 4 : 6, i * 0.25),
      });
      k.node(deck, [0, 0, z + gap / 2], { how: "walk", r: 1 });
    }
    k.end(0, 0, len + 1.4);
  },

  // A moving staircase, more often than not going the other way.
  escalator(k, d) {
    const n = k.int(14, 18), up = k.chance(0.35) ? 1 : -1;
    const H = n * 0.38, L = n * 0.95;
    const beats = Math.round(Math.hypot(H, L) / (2.2 + d * 1.6) / k.beat);
    const y = up > 0 ? 0 : H, z = 0.6 + (up > 0 ? 0 : L);
    const go = (i) => k.slide(0, up * H, up * L, beats, i / n, { w: SAW });
    const ids = [];
    for (let i = 0; i < n; i += 1) ids.push(k.box(0, y, z, 4, 0.9, 0.95, { skin: "step", tint: i % 2, m: go(i) }));
    // Somebody's luggage.
    if (d > 0.35) {
      for (const i of [2, 7, 12])
        k.box(i % 2 ? 1.15 : -1.15, y + 0.95, z, 1.5, 0.95, 0.8, { skin: "parcel", tint: i, m: go(i) });
    }
    for (const s of [1, -1]) k.ramp(s * 2.25, 0.1, 0.8, L + 1.1, H + 0.95, 0.36, 2, { skin: "banister", face: s });
    k.node(ids, null, { line: [0, 0, 1] });
    for (const u of [0.35, 0.68, 0.96]) k.node(ids, [0, H * u, 0.6 + L * u], { how: "walk", r: 1.3 });
    k.end(0, H, L + 1.7);
  },

  // Two cranes, each handing you on to the next.
  cranes(k, d) {
    const R = 5.2, hand = k.sign();
    let z = 2.2;
    for (let i = 0; i < 2; i += 1) {
      const id = k.box(0, 0, z, 3, 0.45, 3, {
        skin: "load",
        tint: i,
        arm: R,
        m: k.hinge([0, 0, z + R], [0, 1, 0], (i ? -hand : hand) * Math.PI, d > 0.5 ? 10 : 12, i * 0.5, 0.16, 0.5, 0.66),
      });
      k.solid(CYL, 0, -0.6, z + R, 0.5, 6.4, 0.5, { skin: "mast", tint: i });
      k.node(id, null, { line: [0, 0, z + R] });
      z += R * 2 + 3.7 + d * 0.5;
    }
    k.end(0, 0, z - 1.2 - d * 0.5);
  },

  // A helter-skelter: round and round the tower and off at the bottom.
  helter(k, d) {
    const side = k.sign(), R = k.r(4.4, 5.2);
    const turns = d > 0.45 ? 2.25 : 1.25;
    const fall = k.r(4.4, 5) * turns, z0 = R + 2.4, n = Math.round(turns * 8);
    const pts = [[0, 0.9, 2], [0, 0.88, 3.6]];
    for (let i = 0; i <= n; i += 1) {
      const a = (i / n) * turns * TAU;
      pts.push([side * (R - Math.cos(a) * R), 0.8 - fall * (i / n), z0 + Math.sin(a) * R]);
    }
    const [x, y, z] = pts[pts.length - 1];
    pts.push([x + side * 3.2, y, z]);
    const line = k.curve(pts), rail = k.rail(line, true);
    k.solid(CYL, x, -fall / 2, z0, R - 1.15, fall / 2 + 3, R - 1.15, { skin: "tower" });
    k.prop("chute", 0, 0, 0, { pts: line });
    k.nodes.push({
      on: [],
      p: k.at(0, 0.9, 2.6),
      free: false,
      r: 1,
      how: "rail",
      rail,
      leg: k.leg,
      line: k.at(0, 0, 2),
    });
    for (let i = 3; i < pts.length; i += 2)
      k.nodes.push({ on: [], p: k.at(...pts[i]), free: false, r: 1, how: "pass", leg: k.leg, line: k.at(...pts[i]) });
    k.pending = { how: "offrail" };
    k.end(x + side * 5.5, y - 0.8, z, side * Math.PI / 2);
  },

  // Up hill and down dale on one rail.
  coaster(k, d) {
    const n = k.int(2, 3), far = k.r(15, 18) * n, drop = k.r(0, 5), sway = k.sign() * k.r(4, 9);
    const deep = Math.min(5.5, far / n / 3.4);
    const pts = [[0, 0.9, 2.2], [0, 0.9, 4]];
    const m = n * 6;
    const at = (
      u,
    ) => [
      sway * Math.sin(u * Math.PI * 1.5), 0.9 - drop * u - deep * Math.sin(Math.PI * n * u) ** 2, 4 + (far - 6) * u,
    ];
    for (let i = 1; i <= m; i += 1) pts.push(at(i / m));
    const [x, y, z] = pts[pts.length - 1];
    pts.push([x, y - 0.1, z + 2]);
    const line = k.curve(pts), rail = k.rail(line);
    k.prop("coaster", 0, 0, 0, { pts: line });
    k.nodes.push({
      on: [],
      p: k.at(0, 0.9, 2.8),
      free: false,
      r: 1,
      how: "rail",
      rail,
      leg: k.leg,
      line: k.at(0, 0, 2.2),
    });
    if (d > 0.3) {
      const { len, pts: way } = k.rails[rail];
      for (let i = 1; i < n; i += 1) {
        // Something sitting in the bottom of the dip.
        let j = 0;
        while (j < len.length - 2 && len[j] < (len[len.length - 1] * (i + 0.5)) / n) j += 1;
        const s = k.solids[k.ball(0, 0, 0, 0.62, { skin: "bead", tint: i, hurt: 1 })];
        s.p = [way[j][0], way[j][1] + 0.35, way[j][2]];
        s.P = s.p.slice();
      }
    }
    for (let i = 4; i < pts.length; i += 3)
      k.nodes.push({ on: [], p: k.at(...pts[i]), free: false, r: 1, how: "pass", leg: k.leg, line: k.at(...pts[i]) });
    k.pending = { how: "offrail" };
    k.end(x, y - 0.9, z + 4.4);
  },

  // Long blades turning flat, end to end: a bridge that is only sometimes one.
  propellers(k, d) {
    const n = k.int(3, 4);
    let y = 0, z = 0.8, hand = k.sign();
    for (let i = 0; i < n; i += 1) {
      const long = k.r(6.8, 8);
      z += long / 2;
      k.node(k.box(0, y, z, 2.2 - d * 0.5, 0.45, long, {
        skin: "blade",
        tint: i,
        m: k.spin([0, y, z], [0, 1, 0], (d > 0.5 ? 10 : 14) * hand, k.rand()),
      }));
      if (i === 1) k.key(0, y + 2.6, z);
      z += long / 2 + 0.5;
      y += i < n - 1 ? k.r(-0.4, 0.7) : 0;
      hand = -hand;
    }
    k.end(0, y, z + 0.3);
  },

  // Swings that go the way you are going, and hand you from one to the next.
  trapeze(k, d) {
    const n = k.int(2, 3), L = 7.4, A = 0.55 + d * 0.1;
    const reach = L * Math.sin(A);
    let z = reach + 2, y = 0;
    for (let i = 0; i < n; i += 1) {
      k.node(k.box(0, y, z, 2.8, 0.4, 2.4, {
        skin: "swing",
        tint: i,
        arm: L,
        m: k.swing([0, y + L, z], [1, 0, 0], A, 8, i * 0.5, { level: true }),
      }));
      k.prop("gantry", 0, y, z, { w: 6.6, h: L, thin: true });
      if (i < n - 1) {
        z += reach * 2 + 3.2 + d * 0.6;
        y += k.r(-0.4, 0.5);
      }
    }
    k.end(0, y, z + reach + 2.2);
  },

  // Tiles that light up one after another. Keep up.
  chaser(k, d) {
    const n = k.int(10, 13), s = 2.5 - d * 0.2;
    let x = 0, y = 0, z = 0.6, side = k.sign();
    for (let i = 0; i < n; i += 1) {
      z += s / 2;
      const rest = i % 6 === 5;
      k.node(
        rest
          ? k.box(x, y, z, 2.6, 0.9, s, { skin: "stair", tint: i })
          : k.box(x, y, z, s, 0.5, s, { skin: "pixel", tint: i, m: k.blink(8, -i * 0.095, 0.42 - d * 0.06) }),
      );
      if (i === 3) k.key(x, y + 1.6, z);
      z += s / 2 + 0.3;
      if (Math.abs(x) > 3 || k.chance(0.25)) side = -side;
      x = clamp(x + side * k.r(0.6, 2), -4, 4);
      y += k.r(-0.2, 0.55);
    }
    k.end(x * 0.7, y, z + 0.6);
  },

  // A pinball table, from the wrong end.
  pinball(k, d) {
    const len = 17, rise = k.r(2.2, 3), w = 11;
    const at = (z) => (z / len) * rise;
    const deck = k.ramp(0, 0.05, 0, len, rise, w, 0.7, { skin: "table" });
    for (const s of [1, -1]) k.ramp(s * (w / 2 + 0.2), 0.05, 0.6, len, rise + 0.6, 0.45, 1.5, { skin: "curb" });
    for (const [x, z] of [[-3.1, 5.4], [3.1, 5.4], [0, 8.6], [-3.1, 11.8], [3.1, 11.8]])
      k.drum(x, at(z) + 1.2, z, 1, 1.6, { skin: "bumper", tint: Math.round(z + x), hurt: 1 });
    // The ball comes down between them.
    const beats = d > 0.5 ? 5 : 7;
    [1.5, -1.5].forEach((x, i) =>
      k.ball(x, at(len - 0.6) + 0.52, len - 0.6, 0.5, {
        skin: "steelie",
        tint: i,
        hurt: 1,
        m: k.slide(0, at(0.8) - at(len - 0.6), 1.4 - len, beats, i * 0.5, { w: SAW }),
      })
    );
    if (d > 0.3) {
      for (const s of [1, -1]) {
        k.box(s * 3, at(2.6) + 0.95, 2.6, 3.4, 0.5, 0.5, {
          skin: "arm",
          tint: s,
          hurt: 1,
          m: k.hinge([s * 4.7, at(2.6), 2.6], [0, 1, 0], s * 0.8, 4, s > 0 ? 0 : 0.5, 0.6, 0.66, 0.78),
        });
      }
    }
    k.key(0, at(8.6) + 3, 8.6);
    const side = k.sign();
    k.node(deck, [0, at(1), 1], { how: "walk", r: 0.8 });
    k.node(deck, [0, at(5.4), 5.4], { how: "walk", r: 0.8 });
    k.node(deck, [side * 3, at(8.6), 8.6], { how: "walk", r: 0.8 });
    k.node(deck, [0, at(11.8), 11.8], { how: "walk", r: 0.8 });
    k.node(deck, [0, at(len - 0.9), len - 0.9], { how: "walk", r: 1 });
    k.end(0, rise, len + 0.2);
  },

  // A row of keys with a ripple running through it.
  wave(k, d) {
    const n = k.int(13, 17), deep = 1.35, H = 1 + d;
    let z = 0.6;
    for (let i = 0; i < n; i += 1) {
      const gap = d > 0.45 && i % 6 === 4;
      if (!gap) {
        const id = k.box(0, -H / 2, z + deep / 2, 3.8 - d * 0.6, 0.9, deep - 0.07, {
          skin: "ripple",
          tint: i,
          note: 1 + (i % 15),
          m: k.slide(0, H, 0, 4, -i * 0.09),
        });
        if (i % 6 === 2 || i % 6 === 5 || i === n - 1) k.node(id);
      }
      z += deep;
    }
    k.end(0, 0, z + 0.8);
  },

  // Bridges that open in the middle for nobody in particular.
  drawbridge(k, d) {
    const leaf = 5.3, A = 1.05, beats = 8;
    let z = 0.4;
    const ph = k.rand();
    for (let i = 0; i < 2; i += 1) {
      const go = [beats, ph + i * 0.5, 0.52 - d * 0.1, 0.64 - d * 0.08, 0.86];
      const a = k.box(0, 0, z + leaf / 2, 4, 0.5, leaf - 0.08, {
        skin: "leaf",
        face: 1,
        tint: i,
        m: k.hinge([0, -0.25, z], [1, 0, 0], -A, ...go),
      });
      const b = k.box(0, 0, z + leaf * 1.5, 4, 0.5, leaf - 0.08, {
        skin: "leaf",
        face: -1,
        tint: i,
        m: k.hinge([0, -0.25, z + leaf * 2], [1, 0, 0], A, ...go),
      });
      k.node(a, [0, 0, z + leaf * 0.55], { r: 1.2 });
      k.node(b, [0, 0, z + leaf * 1.6], { r: 1.2 });
      for (const [e, face] of [[0, 1], [leaf * 2, -1]])
        k.prop("gatehouse", 0, 0, z + e, { face, leaf, A, T: beats * k.beat, ph: go[1], a: go[2], b: go[3], c: go[4] });
      z += leaf * 2;
      if (i === 0) {
        k.node(k.box(0, 0, z + 2, 4.6, 0.7, 3.8, { skin: "shelf" }), [0, 0, z + 2], { r: 1 });
        z += 4;
      }
    }
    k.end(0, 0, z + 0.7);
  },

  // Along the tops of rolling logs.
  logs(k, d) {
    const n = k.int(2, 3), r = 1.6 - d * 0.25;
    let x = 0, y = 0, z = 0.7, hand = k.sign();
    for (let i = 0; i < n; i += 1) {
      const len = k.r(8, 10.5);
      const id = k.solid(CYL, x, y - r, z + len / 2, r, len / 2, r, {
        skin: "log",
        tint: i,
        rx: Math.PI / 2,
        m: k.spin([x, y - r, 0], [0, 0, 1], hand * (12 - d * 4), k.rand()),
      });
      k.node(id, [x, y, z + 1.1], { r: 0.8 });
      k.node(id, [x, y, z + len - 1], { how: "walk", r: 0.8 });
      z += len + k.r(1.2, 2) + d * 0.7;
      if (i < n - 1) {
        x = clamp(x + k.r(-1.2, 1.2), -1.8, 1.8);
        y += k.r(-0.7, 0.7);
      }
      hand = -hand;
    }
    k.end(x * 0.5, y, z + 0.1);
  },

  // Great soft caps, each a long bounce above the last.
  mushrooms(k, d) {
    const n = k.int(3, 4);
    let x = 0, y = -0.7, z = 0.4;
    for (let i = 0; i < n; i += 1) {
      const r = k.r(1.8, 2.5) - d * 0.35;
      z += r + (i ? k.r(1.4, 2.6) : 0.7);
      if (i) {
        x = clamp(x + k.sign() * k.r(1, 3), -4, 4);
        y += k.r(1.7, 3);
      }
      k.node(k.drum(x, y, z, r, 0.9, { skin: "mushroom", tint: i, bounce: 19.5 }), null, {
        how: i ? "bounce" : "hop",
        r: 1,
      });
      if (i === 1) k.key(x, y + 5, z);
      z += r;
    }
    k.pending = { how: "bounce" };
    k.end(x * 0.6, y + 1.6, z + 2);
  },

  // Tossed from one to the next.
  popcorn(k) {
    const n = k.int(3, 4);
    let x = 0, y = 0.5, z = 2.3, side = k.sign();
    let pad = k.box(x, y, z, 2.7, 1.2, 2.7, { skin: "popper", tint: 0 });
    k.node(pad, null, { how: "launch" });
    for (let i = 1; i < n; i += 1) {
      const last = i === n - 1;
      x = side * k.r(1.6, 4);
      y += k.r(1.2, 2.8);
      z += k.r(7, 9.5);
      const next = last
        ? k.drum(x, y, z, 2.9, 1, { skin: "target" })
        : k.box(x, y, z, 2.9, 1.2, 2.9, { skin: "popper", tint: i });
      k.throwTo(pad, [x, y, z], k.r(1, 1.25));
      k.node(next, null, last ? { how: "fly", r: 2 } : { how: "launch" });
      pad = next;
      side = -side;
    }
    k.end(x, y, z + 4);
  },

  // One after another they set off across the gap. Catch one.
  gliders(k, d) {
    const go = k.r(23, 31), rise = k.r(-2.5, 3), n = 4;
    const beats = Math.round(go / (5.2 + d * 1.6) / k.beat);
    const ids = [];
    for (let i = 0; i < n; i += 1) {
      ids.push(k.box(i % 2 ? 1.75 : -1.75, 0, 1.9, 3, 0.35, 3.4 - d * 0.5, {
        skin: "glider",
        tint: i,
        m: k.slide(0, rise, go, beats, i / n, { w: SAW }),
      }));
    }
    k.key(0, rise / 2 + 1.7, go / 2 + 1.9);
    k.node(ids, null, { line: [0, rise / 2, go / 2 + 1.9] });
    k.end(0, rise, go + 4.6);
  },

  // Skipping ropes, being turned by nobody you can see.
  ropes(k, d) {
    const n = k.int(2, 3) + (d > 0.6 ? 1 : 0), gap = 6;
    const len = n * gap + 1.4;
    const deck = k.box(0, 0, len / 2, 4.6 - d * 0.6, 0.7, len, { skin: "shelf" });
    k.node(deck, [0, 0, 0.7], { how: "walk", r: 0.6 });
    const way = k.sign();
    for (let i = 0; i < n; i += 1) {
      const z = 3.6 + i * gap;
      k.box(0, 0.42, z, 4, 0.32, 0.32, {
        skin: "rope",
        tint: i,
        hurt: 1,
        m: k.spin([0, 2.4, z], [1, 0, 0], (d > 0.5 ? 3 : 4) * way, i * 0.25),
      });
      k.prop("turner", 0, 0, z, { w: 6.6, h: 2.4 });
      k.node(deck, [0, 0, z + gap / 2 - 0.1], { how: "walk", r: 0.55 });
    }
    k.end(0, 0, len + 1.1);
  },

  // Dice that turn over on the beat, whoever is standing on them.
  tumblers(k, d) {
    const n = k.int(4, 5), w = 3.1, half = k.chance(0.5 + d * 0.3) ? -1 : 1;
    let x = 0, y = 0, z = 0.3;
    for (let i = 0; i < n; i += 1) {
      z += k.r(0.85, 1.3) + d * 0.5 + w / 2;
      k.node(k.box(x, y, z, w, w, w, {
        skin: "die",
        tint: i,
        m: k.tick([x, y - w / 2, z], [1, 0, 0], (i % 2 ? half : 1) * TAU / 4, d > 0.5 ? 3 : 4, i * 0.5),
      }));
      z += w / 2;
      if (i < n - 1) {
        x = clamp(x + k.r(-1.2, 1.2), -2, 2);
        y += k.r(-0.3, 0.8);
      }
    }
    k.end(x * 0.6, y, z + 1.6);
  },

  // The planets, going about their business.
  orrery(k, d) {
    const R = 7.2, z = R + 1.9, hand = k.sign();
    const ring = (r, n, size, beats, o) => Array.from({ length: n }, (_, i) => k.drum(0, 0, z - r, size, 0.8, {
      skin: "planet",
      tint: i + o,
      arm: r,
      m: k.spin([0, 0, z], [0, 1, 0], beats, i / n, { bob: 0.25, bobT: 8 * k.beat, bobPh: i / n + o }),
    }));
    const out = ring(R, 5, 1.5, (d > 0.5 ? 16 : 20) * hand, 0);
    const inner = ring(3.6, 3, 1.25, (d > 0.5 ? -10 : -13) * hand, 5);
    k.solid(BALL, 0, 0.2, z, 1.3, 1.3, 1.3, { skin: "sun" });
    k.node(out, null, { line: [0, 0, 1.9] });
    k.node([...out, ...inner], null, { line: [0, 0, z] });
    k.key(0, 3, z);
    k.end(0, 0, z + R + 2.4);
  },

  // Whack-a-mole, seen from among the moles.
  moles(k, d) {
    const rows = k.int(3, 4), gap = 3.7;
    const len = rows * gap + 2.4;
    const deck = k.box(0, 0, len / 2, 9.2, 0.8, len, { skin: "lawn", size: rows });
    k.node(deck, [0, 0, 0.9], { how: "walk", r: 0.7 });
    const shift = k.pick([0.5, 0.25]);
    for (let i = 0; i < rows; i += 1) {
      const z = 2.9 + i * gap;
      for (const c of [-1, 0, 1]) {
        k.drum(c * 2.9, -0.12, z, 1.15, 1.7, {
          skin: "mole",
          tint: i * 3 + c,
          hurt: 1,
          m: k.slide(0, 1.75, 0, 4, (((i + c + 3) % 2) * 0.5 + i * shift) % 1, {
            w: PISTON,
            a: 0.52 - d * 0.08,
            b: 0.58 - d * 0.08,
            c: 0.86,
          }),
        });
      }
      k.node(deck, [0, 0, z + gap / 2], { how: "walk", r: 0.5 });
    }
    k.end(0, 0, len + 1.1);
  },

  // Up by floors: each lift meets the next at its top.
  lifts(k, d) {
    const n = 3, H = k.r(3.2, 4), side = k.sign();
    let y = -0.3, z = 0.4;
    for (let i = 0; i < n; i += 1) {
      const x = side * (i % 2 ? -1.1 : 1.1);
      z += 1.5 + 0.5 + d * 0.4;
      k.node(k.box(x, y, z, 3, 0.5, 3, {
        skin: "lift",
        tint: i,
        face: Math.sign(x),
        m: k.slide(0, H, 0, d > 0.5 ? 6 : 8, i * 0.5, { w: PISTON, a: 0.14, b: 0.46, c: 0.64 }),
      }));
      k.prop("shaft", x, y, z, { h: H, side: Math.sign(x) });
      y += H - 0.5;
      z += 1.5;
    }
    k.end(0, y + 0.5, z + 1.2);
  },
};

const PIECE_NAMES = Object.keys(PIECES);

// What each asks of you, so that two of a kind don't come together.
const FAMILY = {
  blocks: "hop",
  books: "climb",
  beams: "hop",
  bars: "run",
  spools: "hop",
  walls: "wall",
  spiral: "climb",
  hill: "run",
  gears: "turn",
  wheel: "ride",
  pistons: "time",
  rams: "dodge",
  stampers: "dodge",
  pendulums: "dodge",
  wipers: "dodge",
  sweeper: "turn",
  belts: "run",
  flips: "time",
  cuckoos: "dodge",
  jack: "fly",
  cannon: "fly",
  drums: "bounce",
  train: "ride",
  crossing: "dodge",
  tops: "dodge",
  wire: "slide",
  carousel: "turn",
  seesaws: "time",
  barrels: "turn",
  dominoes: "time",
  fan: "fly",
  dial: "turn",
  revolver: "ride",
  buckets: "ride",
  ferries: "ride",
  marbles: "climb",
  hurdles: "run",
  pegs: "climb",
  leap: "run",
  scales: "time",
  swings: "time",
  river: "ride",
  windmill: "dodge",
  rink: "dodge",
  escalator: "climb",
  cranes: "ride",
  helter: "slide",
  coaster: "slide",
  propellers: "turn",
  trapeze: "time",
  chaser: "time",
  pinball: "dodge",
  wave: "run",
  drawbridge: "time",
  logs: "turn",
  mushrooms: "bounce",
  popcorn: "fly",
  gliders: "ride",
  ropes: "dodge",
  tumblers: "time",
  orrery: "ride",
  moles: "dodge",
  lifts: "climb",
};

// The pieces a room of the workshop is fond of.
const FAVOURITES = {
  bench: ["beams", "hill", "books", "spools", "rams", "marbles", "pegs", "leap", "cranes", "logs", "wave"],
  musicbox: [
    "bars", "barrels", "carousel", "revolver", "bars", "sweeper", "gears", "wire", "wave", "orrery", "propellers",
  ],
  clocktower: [
    "gears", "pendulums", "dial", "cuckoos", "revolver", "wheel", "wipers", "buckets", "lifts", "orrery", "escalator",
  ],
  nursery: ["blocks", "drums", "seesaws", "tops", "jack", "dominoes", "books", "bars", "ropes", "popcorn", "tumblers"],
  snowglobe: ["marbles", "wire", "hill", "spiral", "swings", "blocks", "fan", "spools", "rink", "gliders", "helter"],
  carousel: [
    "carousel", "drums", "cannon", "swings", "tops", "sweeper", "wheel", "jack", "helter", "trapeze", "coaster",
    "moles",
  ],
  tinmoon: ["cannon", "fan", "leap", "jack", "wire", "flips", "ferries", "hurdles", "orrery", "gliders", "lifts"],
  paintshop: [
    "belts", "river", "ferries", "stampers", "rams", "drums", "buckets", "swings", "logs", "chaser", "escalator",
  ],
  foundry: [
    "stampers", "pistons", "belts", "gears", "rams", "buckets", "crossing", "barrels", "cranes", "escalator", "lifts",
  ],
  bathtub: ["river", "fan", "wheel", "scales", "barrels", "jack", "spools", "ferries", "rink", "gliders", "mushrooms"],
  railway: [
    "train", "crossing", "wire", "hill", "windmill", "leap", "beams", "train", "drawbridge", "cranes", "coaster",
  ],
  theatre: [
    "flips", "swings", "walls", "windmill", "sweeper", "dominoes", "hurdles", "cannon", "trapeze", "gliders",
    "drawbridge",
  ],
  sweets: ["drums", "marbles", "spools", "barrels", "river", "bars", "tops", "popcorn", "rink", "logs", "mushrooms"],
  arcade: [
    "blocks", "flips", "crossing", "bars", "cannon", "hurdles", "pistons", "pinball", "chaser", "moles", "ferries",
  ],
  breakfast: [
    "books", "scales", "seesaws", "belts", "jack", "stampers", "carousel", "popcorn", "gliders", "tumblers", "logs",
  ],
  goldfish: ["fan", "river", "swings", "scales", "wheel", "wire", "spiral", "gliders", "mushrooms", "wave", "chaser"],
  sewing: ["spools", "pegs", "beams", "wire", "stampers", "bars", "pistons", "wipers", "ropes", "logs", "propellers"],
  games: [
    "dominoes", "blocks", "flips", "tops", "revolver", "books", "marbles", "tumblers", "pinball", "moles", "ropes",
  ],
  ghosttrain: [
    "train", "cuckoos", "pendulums", "crossing", "wire", "flips", "jack", "coaster", "moles", "chaser", "drawbridge",
  ],
  popup: ["books", "flips", "jack", "walls", "hill", "seesaws", "dominoes", "drawbridge", "gliders", "helter", "wave"],
  greenhouse: [
    "spools", "pegs", "fan", "spiral", "drums", "wheel", "swings", "mushrooms", "wave", "propellers", "moles",
  ],
  sandpit: [
    "windmill", "buckets", "hill", "drums", "leap", "belts", "seesaws", "helter", "cranes", "gliders", "popcorn",
  ],
  kaleido: [
    "revolver", "dial", "sweeper", "flips", "gears", "carousel", "spiral", "orrery", "propellers", "chaser", "rink",
  ],
  bottle: [
    "swings", "cannon", "barrels", "beams", "wire", "wheel", "ferries", "walls", "trapeze", "drawbridge", "logs",
  ],
};

// ---- laying it out -------------------------------------------------------------------

// The space a stretch of course takes up over a whole turn of its machinery, as a box in
// its own frame.
function hull(kit, from, marks, o, yaw, to = kit.solids.length) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  const add = (x, y, z, wide, high) => {
    const dx = x - o[0], dz = z - o[2];
    const v = [dx * c - dz * s, y, dx * s + dz * c];
    for (let i = 0; i < 3; i += 1) {
      const pad = i === 1 ? high : wide;
      lo[i] = Math.min(lo[i], v[i] - pad);
      hi[i] = Math.max(hi[i], v[i] + pad);
    }
  };
  for (let i = from; i < to; i += 1) {
    const e = kit.solids[i];
    const T = !e.m
      ? 0
      : e.m.k === TURN && e.m.w === STEADY
      ? TAU / Math.abs(e.m.s)
      : e.m.k === TURN && e.m.w === TICK
      ? (TAU / Math.abs(e.m.s)) * e.m.T
      : e.m.T;
    for (let j = 0; j < (e.m ? 12 : 1); j += 1) {
      pose(e, (T * j) / 12);
      const { P, M } = e;
      // Round things are as wide whichever way they have turned.
      if (e.shape !== BOX && e.upright) {
        add(P[0], P[1], P[2], e.hx, e.hy);
        continue;
      }
      for (let n = 0; n < 8; n += 1) {
        const a = n & 1 ? e.hx : -e.hx, b = n & 2 ? e.hy : -e.hy, g = n & 4 ? e.hz : -e.hz;
        add(
          P[0] + M[0] * a + M[3] * b + M[6] * g, P[1] + M[1] * a + M[4] * b + M[7] * g,
          P[2] + M[2] * a + M[5] * b + M[8] * g, 0, 0,
        );
      }
    }
  }
  for (const m of marks) add(m[0], m[1], m[2], 1.5, 1.5);
  for (const rail of kit.rails) if (rail.leg === kit.leg) { for (const p of rail.pts) add(p[0], p[1], p[2], 1.2, 1.2); }
  return { o: [o[0], o[2]], c, s, lo, hi };
}

// Do two hulls come within `gap` of each other, side to side and with headroom?
function clash(a, b, gap, head) {
  if (a.lo[1] - head > b.hi[1] || b.lo[1] - head > a.hi[1]) return false;
  const corners = (h, pad) => [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => {
    const x = i ? h.hi[0] + pad : h.lo[0] - pad, z = j ? h.hi[2] + pad : h.lo[2] - pad;
    return [h.o[0] + x * h.c + z * h.s, h.o[1] - x * h.s + z * h.c];
  });
  const A = corners(a, gap), B = corners(b, 0);
  for (const h of [a, b]) {
    for (const [x, z] of [[h.c, -h.s], [h.s, h.c]]) {
      let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
      for (const p of A) {
        const v = p[0] * x + p[1] * z;
        a0 = Math.min(a0, v);
        a1 = Math.max(a1, v);
      }
      for (const p of B) {
        const v = p[0] * x + p[1] * z;
        b0 = Math.min(b0, v);
        b1 = Math.max(b1, v);
      }
      if (a1 < b0 || b1 < a0) return false;
    }
  }
  return true;
}

// Which way to turn at landing i, and how much to climb there. `far` is how much of the
// course has been laid, from 0 to 1.
function bend(form, i, rand, state, far) {
  if (form === "tower") return { turn: state.hand * rand.r(1.25, 1.6), climb: rand.r(1.6, 3) };
  if (form === "switchback")
    return { turn: (Math.floor(i / 2) % 2 ? -1 : 1) * state.hand * 1.57, climb: rand.r(1.2, 2.6) };
  if (form === "descent") return { turn: rand.r(-0.9, 0.9), climb: rand.r(-3.4, -1.6) };
  if (form === "zigzag") return { turn: (i % 2 ? 1 : -1) * state.hand * rand.r(0.8, 1.25), climb: rand.r(-0.6, 1.4) };
  if (form === "loop") return { turn: state.hand * rand.r(0.45, 0.75), climb: rand.r(0.4, 1.8) };
  if (form === "dash") return { turn: rand.r(-0.22, 0.22), climb: rand.r(-0.8, 0.8) };
  if (form === "hill") return { turn: rand.r(-0.8, 0.8), climb: far < 0.5 ? rand.r(1.6, 3.2) : rand.r(-3.4, -1.6) };
  if (form === "valley") return { turn: rand.r(-0.8, 0.8), climb: far < 0.5 ? rand.r(-3.4, -1.6) : rand.r(1.6, 3.2) };
  if (form === "whirl") return { turn: state.hand * rand.r(1.2, 1.57), climb: rand.r(-3.6, -2) };
  if (form === "snake")
    return { turn: (Math.floor((i + 1) / 3) % 2 ? -1 : 1) * state.hand * rand.r(0.55, 0.85), climb: rand.r(-0.8, 1.2) };
  if (form === "knot") return { turn: (far < 0.52 ? 1 : -1) * state.hand * rand.r(0.75, 1.1), climb: rand.r(0.8, 2.2) };
  return { turn: rand.r(-1.05, 1.05), climb: rand.r(-1, 1.6) };
}

const LENGTH = 300;

function attempt(number, salt, only, force) {
  const { wing, form, mood } = planOf(number);
  const rand = dice(hash(number * 31 + salt * 7919 + 5));
  const kit = new Kit(rand, 60 / WINGS[wing].bpm);
  const roll = rand.r(0.08, 0.8);
  const hard = force ?? roll;
  const state = { hand: rand.sign() };
  const hulls = [];
  const checks = [];
  const pieces = [];

  const mark = (r) => {
    const n = kit.nodes[kit.nodes.length - 1];
    checks.push({ x: n.p[0], y: n.p[1], z: n.p[2], yaw: kit.yaw, leg: kit.leg, r, node: kit.nodes.length - 1, d: 0 });
  };

  // The starting line.
  const start = kit.box(0, 0, -5.2, 12, 1.2, 10.4, { skin: "start" });
  kit.node(start, [0, 0, -2.6], { how: "walk" });
  mark(3);
  kit.box(0, 2.2, 0.15, 12, 2.2, 0.3, { skin: "gate", until: 0 });
  hulls.push(hull(kit, 0, [], kit.o, kit.yaw));
  kit.leg = 1;

  const wants = [...FAVOURITES[WINGS[wing].id], ...PIECE_NAMES];
  const used = new Map();
  let length = 0;
  let family = "";

  for (let i = 0;; i += 1) {
    const last = only ? i >= only.length : length > LENGTH || i > 14;
    const before = {
      solids: kit.solids.length,
      nodes: kit.nodes.length,
      rails: kit.rails.length,
      zones: kit.zones.length,
      keys: kit.keys.length,
      marks: kit.marks.length,
      props: kit.props.length,
    };
    const passed = checks.length;
    const home = { o: kit.o.slice(), yaw: kit.yaw, pending: kit.pending };
    let placed = false;
    for (let tries = 0; tries < 26 && !placed; tries += 1) {
      for (const key of ["solids", "nodes", "rails", "zones", "keys", "marks", "props"]) kit[key].length = before[key];
      checks.length = passed;
      kit.o = home.o.slice();
      kit.yaw = home.yaw;
      kit.pending = home.pending;

      // A landing: the way in, a place to come back to, and the way out.
      let { turn, climb } = i === 0 ? { turn: 0, climb: 0 } : bend(FORMS[form], i, rand, state, length / LENGTH);
      if (tries > 8) turn = rand.r(-1.5, 1.5);
      if (tries > 16) climb += rand.pick([-3, 3]);
      if (i > 0 || last) {
        const r = last ? 5.4 : 3.1;
        const way = kit.pending || { how: "hop" };
        kit.pending = null;
        const id = Math.abs(turn) > 0.35 || last
          ? kit.drum(0, 0, r - 0.05, r, 0.9, { skin: last ? "finish" : "landing" })
          : kit.box(0, 0, r - 0.05, 5.6, 0.9, r * 2, { skin: "landing" });
        kit.node(id, [0, 0, r - (last ? 0.6 : 0.2)], { ...way, r: 1.1 });
        kit.end(0, 0, r - 0.05);
        kit.yaw += turn;
        mark(last ? 1.9 : 3.3);
        if (last) {
          kit.prop("bell", 0, 0, 0, {});
        } else {
          kit.end(0, 0, r);
          if (Math.abs(climb) > 1.5) {
            // Stairs, up or down, between landings that are far apart.
            const steps = Math.ceil(Math.abs(climb) / 1.15);
            for (let j = 0; j < steps; j += 1) {
              const y = (climb / steps) * (j + 1);
              kit.node(
                kit.box(0, y, 1.35 + j * 2.5, 3.8, 0.8 + Math.abs(climb / steps), 2.3, { skin: "stair", tint: j }),
              );
            }
            kit.end(0, climb, steps * 2.5 + 0.1);
          }
        }
      }
      const at = { o: home.o, yaw: home.yaw };
      const landing = hull(kit, before.solids, [], at.o, at.yaw);
      if (hulls.some((h, j) => clash(landing, h, j >= hulls.length - 1 ? -1.4 : 1.6, 4.6))) continue;
      if (last) {
        hulls.push(landing);
        placed = true;
        break;
      }

      const from = kit.solids.length;
      const frame = { o: kit.o.slice(), yaw: kit.yaw };
      let name;
      if (only) name = only[i];
      else {
        for (let t = 0; t < 12; t += 1) {
          name = rand.chance(0.45) ? rand.pick(FAVOURITES[WINGS[wing].id]) : rand.pick(wants);
          if ((used.get(name) || 0) === 0 && FAMILY[name] !== family) break;
        }
      }
      PIECES[name](kit, clamp(hard * (0.6 + length / 400) + rand.r(-0.1, 0.1), 0, 1));
      // A spiral is round and leaves by a plank: neither its corners nor the plank count.
      const round = name === "spiral";
      const body = hull(
        kit, from, kit.marks.slice(before.marks), frame.o, frame.yaw, kit.solids.length - (round ? 1 : 0),
      );
      if (round) {
        for (const e of [0, 2]) {
          body.lo[e] += 1.6;
          body.hi[e] -= 1.6;
        }
      }
      if (hulls.some((h, j) => clash(body, h, j >= hulls.length - 1 ? -0.4 : 1.6, 4.6))) continue;
      hulls.push(landing, body);
      used.set(name, (used.get(name) || 0) + 1);
      family = FAMILY[name];
      pieces.push(name);
      length += Math.hypot(kit.o[0] - home.o[0], kit.o[1] - home.o[1], kit.o[2] - home.o[2]);
      placed = true;
    }
    if (!placed) return null;
    if (last) break;
    kit.leg += 1;
  }

  // The line through it, for telling who is ahead.
  const spine = [];
  let d = 0;
  kit.nodes.forEach((n, i) => {
    const p = n.line;
    if (i) d += Math.max(0.01, Math.hypot(p[0] - spine[i - 1][0], p[1] - spine[i - 1][1], p[2] - spine[i - 1][2]));
    spine.push([p[0], p[1], p[2], d]);
  });
  for (const c of checks) c.d = spine[c.node][3];

  // Below here there is nothing left to land on.
  const legs = kit.leg + 1;
  const low = new Array(legs).fill(Infinity);
  const see = (leg, y) => {
    low[leg] = Math.min(low[leg], y);
  };
  for (const s of kit.solids) {
    if (s.hurt || s.soft) continue;
    let y = s.p[1] + s.hy;
    if (s.m) {
      for (let i = 0; i < 12; i += 1) {
        pose(s, (s.m.T || 4) * (i / 12));
        y = Math.min(y, s.P[1] + s.hy);
      }
    }
    see(s.leg, y);
  }
  for (const rail of kit.rails) for (const p of rail.pts) see(rail.leg, p[1]);
  const floors = low.map((_, i) => Math.min(low[Math.max(0, i - 1)], low[i], low[Math.min(legs - 1, i + 1)]) - 7);

  // A ball round everything each solid ever touches, for finding what is near.
  for (const s of kit.solids) {
    const seen = [];
    const T = !s.m
      ? 0
      : s.m.k === TURN && s.m.w === STEADY
      ? TAU / Math.abs(s.m.s)
      : s.m.k === TURN && s.m.w === TICK
      ? (TAU / Math.abs(s.m.s)) * s.m.T
      : s.m.T;
    for (let i = 0; i < (s.m ? 16 : 1); i += 1) {
      pose(s, (T * i) / 16);
      seen.push(s.P.slice());
    }
    const mid = [0, 1, 2].map((e) => (Math.min(...seen.map((p) => p[e])) + Math.max(...seen.map((p) => p[e]))) / 2);
    const size = s.shape === BALL ? s.hx : s.shape === CYL ? Math.hypot(s.hx, s.hy) : Math.hypot(s.hx, s.hy, s.hz);
    s.b = [
      ...mid,
      size + (s.m && s.m.bob ? s.m.bob : 0) +
      Math.max(...seen.map((p) => Math.hypot(p[0] - mid[0], p[1] - mid[1], p[2] - mid[2]))) * (s.m ? 1.06 : 1),
    ];
    s.t = NaN;
  }

  return {
    number,
    wing,
    form,
    mood,
    hard,
    beat: kit.beat,
    pieces,
    solids: kit.solids,
    nodes: kit.nodes,
    rails: kit.rails,
    zones: kit.zones,
    props: kit.props,
    keys: kit.keys.slice(0, 30),
    checks,
    spine,
    floors,
    hulls,
    length: d,
  };
}

// `only` and `force` are for the tools: a list of set pieces to use, and how hard to be.
export function makeCourse(number, only, force) {
  for (let salt = 0; salt < 40; salt += 1) {
    const course = attempt(number, salt, only, force);
    if (course) return course;
  }
  throw new Error(`map ${number} cannot be laid out`);
}
