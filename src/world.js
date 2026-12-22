// Puts a course on the screen: the platforms and their supports, every moving part, and the
// room it all stands in. What never moves is cast into one mesh per stretch of course; what
// does move goes into a single batch, posed each frame from the clock.

import * as THREE from "three";
import { dice, hash } from "./rules/shared.js";
import { BLINK, CYL, PISTON, SAW, TURN, pose, wave } from "./rules/physics.js";
import * as K from "./render/mold.js";
import { air, PIC } from "./render/paint.js";
import { PROPS, SKINS, support } from "./pieces/pieces.js";
import { PROPS2, SKINS2 } from "./pieces/contraptions.js";
import { COSTUMES } from "./pieces/costumes.js";
import { dress, lookFor, lookOf } from "./rooms/rooms.js";

const TAU = Math.PI * 2;
const M4 = THREE.Matrix4;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fract = (v) => v - Math.floor(v);

const setPose = (m, P, M, s = 1) =>
  m.set(
    M[0] * s, M[3] * s, M[6] * s, P[0],
    M[1] * s, M[4] * s, M[7] * s, P[1],
    M[2] * s, M[5] * s, M[8] * s, P[2],
    0, 0, 0, 1,
  );
const Y = new THREE.Vector3(0, 1, 0);
const A = new M4(), B = new M4();
const white = new THREE.Color(1, 1, 1);

// Skins that never move but are still drawn on their own, because something happens to them.
const LIVELY = new Set(["drum", "jack", "cannon", "gate", "fan", "mushroom", "popper"]);
// What stands on a post that goes all the way down, and what only has a knob underneath.
const POST = new Set([
  "landing", "finish", "start", "peg", "shelf", "plank", "stage", "lane", "tray2", "crossing", "target", "board", "ice",
  "table", "lawn", "mast", "tower", "sun",
]);

const KNOB = new Set(["stair", "block", "book", "spool", "tread", "numeral", "dialhub", "jack", "drum"]);
// What turns where it stands, and so has a post for all that it moves.
const PIVOT = new Set(["blade"]);
const SHAPES = { ...SKINS, ...SKINS2 };
const DRAWN = { ...PROPS, ...PROPS2 };

// Every moving part, in one mesh.
class Works {
  constructor() {
    this.shapes = new Map();
    this.parts = [];
  }

  // `move(matrix, t, part)` says where it is at time t.
  add(key, build, move, extra) {
    let shape = this.shapes.get(key);
    if (!shape) {
      const m = new K.Mold(512);
      build(m);
      shape = m.build();
      shape.computeBoundingSphere();
      this.shapes.set(key, shape);
    }
    const part = {
      shape,
      move,
      id: -1,
      shown: true,
      x: 0,
      y: 0,
      z: 0,
      wide: shape.boundingSphere.radius,
      always: false,
      ...extra,
    };
    this.parts.push(part);
    return part;
  }

  seal(material) {
    let v = 0, i = 0;
    for (const g of this.shapes.values()) {
      v += g.attributes.position.count;
      i += g.index.count;
    }
    this.mesh = new THREE.BatchedMesh(this.parts.length, v, i, material);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    const ids = new Map();
    for (const g of this.shapes.values()) ids.set(g, this.mesh.addGeometry(g));
    for (const p of this.parts) {
      p.id = this.mesh.addInstance(ids.get(p.shape));
      this.mesh.setColorAt(p.id, white);
      this.mesh.setMatrixAt(p.id, A.identity());
    }
    for (const g of this.shapes.values()) g.dispose();
    this.verts = v;
    return this.mesh;
  }

  show(p, on) {
    if (p.shown === on) return;
    p.shown = on;
    this.mesh.setVisibleAt(p.id, on);
  }

  tint(p, c) {
    this.mesh.setColorAt(p.id, c);
  }

  update(t, eye) {
    for (const p of this.parts) {
      if (!p.shown) continue;
      // Far-off machinery can wait: it is a blur anyway.
      if (!p.always && p.b && Math.abs(p.b[0] - eye.x) + Math.abs(p.b[2] - eye.z) > 190 + p.b[3]) continue;
      p.move(A, t, p);
      this.mesh.setMatrixAt(p.id, A);
    }
  }
}

// Stretches something one long, standing up, from one point to another.
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), Q1 = new THREE.Quaternion(), S1 = new THREE.Vector3();
function reach(M, a, b) {
  V1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const long = V1.length() || 1;
  Q1.setFromUnitVectors(Y, V1.divideScalar(long));
  return M.compose(V2.set(...a), Q1, S1.set(1, long, 1));
}

// Which way a mechanism that belongs to a prop faces.
const frame = (p) => new M4().makeRotationY(p.yaw).setPosition(p.p[0], p.p[1], p.p[2]);

export class World {
  constructor(course, paint) {
    this.course = course;
    this.paint = paint;
    this.look = lookFor(course);
    const L = lookOf(this.look);
    this.L = L;
    this.group = new THREE.Group();
    this.works = new Works();
    this.geometry = [];
    this.squash = new Map(); // solids that have just been landed on
    this.now = 0;
  }

  // Building one takes a few tenths of a second, so it stops for breath as often as it can:
  // the next map is put together a little at a time while the winners are dancing.
  *build() {
    const { course, paint, L } = this;
    const rand = dice(hash(course.number * 13 + 9));
    const legs = [];
    const mold = (leg) => (legs[leg] ||= new K.Mold(8192));
    let base = Infinity;
    for (const h of course.hulls) base = Math.min(base, h.lo[1]);
    this.base = base - 30;

    const worn = COSTUMES[L.id];
    for (const s of course.solids) {
      const m = mold(s.leg);
      m.off = (s.id * 7.31) % 40;
      if (s.skin === "gate") {
        this.gate(s, L);
        continue;
      }
      const draw = worn[s.skin] || SHAPES[s.skin];
      if (!draw) throw new Error(`no shape for ${s.skin}`);
      if (s.m || LIVELY.has(s.skin)) this.moving(s, draw, L);
      // A hair's breadth of difference, so that two tops at one height don't flicker where they meet.
      else m.within(setPose(B, [s.p[0], s.p[1] + (s.id % 5) * 0.003, s.p[2]], s.M0).clone(), () => draw(m, s, L));
      const rest = worn[`${s.skin}Base`] || SHAPES[`${s.skin}Base`];
      if (rest) m.within(setPose(B, s.p, s.M0).clone(), () => rest(m, s, L));
      m.off = 0;
      if (PIVOT.has(s.skin) || (!s.m && (POST.has(s.skin) || KNOB.has(s.skin)))) this.prop(m, s, L);
      yield;
    }
    for (const p of course.props) {
      const m = mold(p.leg);
      if (DRAWN[p.kind]) m.within(frame(p), () => DRAWN[p.kind](m, p, L));
      this.device(p, L);
      yield;
    }
    for (const rail of course.rails) {
      if (rail.bare) continue;
      const m = mold(rail.leg);
      m.set(L.gold).tube(rail.pts, 0.13, 10);
    }
    this.lamps = course.checks.map((c, i) => (i ? this.lamp(c, i, L) : null));
    this.keys = course.keys.map((k, i) => this.key(k, i));
    yield* dress(this, rand);
    for (const m of legs)
      if (m && m.count) {
        this.cast(m, paint, true);
        yield;
      }
    this.group.add(this.works.seal(paint));
  }

  // Turns a mold into a mesh in the scene.
  cast(m, paint, shadow = false) {
    const g = m.build();
    g.computeBoundingSphere();
    this.geometry.push(g);
    const mesh = new THREE.Mesh(g, paint);
    mesh.castShadow = shadow;
    mesh.receiveShadow = shadow;
    mesh.matrixAutoUpdate = false;
    this.group.add(mesh);
    return mesh;
  }

  // Posts under a platform.
  prop(m, s, L) {
    const y = s.p[1] - s.hy;
    const c = Math.hypot(s.M0[0], s.M0[2]);
    const cos = s.M0[0] / c, sin = -s.M0[2] / c;
    const at = (x, z) => [s.p[0] + x * cos + z * sin, s.p[2] - x * sin + z * cos];
    // Nothing may come down through a platform further below.
    const clear = (x, z) =>
      !this.course.solids.some((o) => {
        if (o === s || o.p[1] > y - 0.5) return false;
        const r = o.b[3] + 0.8;
        return (o.b[0] - x) ** 2 + (o.b[2] - z) ** 2 < r * r && o.b[1] - o.b[3] < y;
      });
    const wide = s.shape === CYL ? s.hx * 0.7 : Math.min(s.hx, s.hz);
    const spots = s.hz > 9
      ? [[0, -s.hz * 0.7], [0, 0], [0, s.hz * 0.7]]
      : s.hz > 5
      ? [[0, -s.hz * 0.55], [0, s.hz * 0.55]]
      : [[0, 0]];
    for (const [a, b] of spots) {
      const [x, z] = at(a, b);
      if (KNOB.has(s.skin) || (!L.hang && !clear(x, z))) {
        m.set(L.gold).at(
          x, y - 0.3, z,
          () =>
            m.lathe([
              [0, -1.1], [0.18, -0.9], [0.1, -0.6], [Math.min(0.9, wide * 0.5), 0], [Math.min(1.1, wide * 0.6), 0.3],
            ], 14),
        );
        continue;
      }
      support(m, L, x, y, z, this.base, wide, cos, sin);
    }
  }

  moving(s, draw, L) {
    const key = [
      s.skin, s.hx, s.hy, s.hz, s.tint, s.size, s.face, s.arm, s.note,
      s.skin === "sail" || s.skin === "domino" || s.skin === "flip" ? s.id : "",
    ].join("|");
    const build = (m) => {
      m.off = (s.id * 7.31) % 40;
      draw(m, s, L);
    };
    const extra = { b: s.b, s };
    let move = (M, t) => {
      pose(s, t);
      setPose(M, s.P, s.M);
    };
    const m = s.m;
    if (m && m.w === SAW && m.k !== TURN) {
      // Grows out of one end and shrinks into the other.
      const roll = s.skin === "marble" ? Math.hypot(...m.d) / s.hx : 0;
      const ahead = new THREE.Vector3(m.d?.[0] || 0, 0, m.d?.[2] || 0).normalize().cross(Y).negate();
      move = (M, t) => {
        pose(s, t);
        const u = wave(m, t);
        setPose(M, s.P, s.M, clamp(Math.min(u, 1 - u) * 22, 0.001, 1));
        if (roll) M.multiply(B.makeRotationAxis(ahead, u * roll));
      };
    } else if (m && m.k === BLINK) {
      const tint = new THREE.Color();
      move = (M, t, p) => {
        const u = fract(t / m.T + m.ph);
        const left = (m.on - u) * m.T, since = u * m.T, soon = (1 - u) * m.T;
        // Up and steady while it can be stood on, then it turns over.
        let turn = 0;
        if (u >= m.on) turn = clamp((u - m.on) * m.T / 0.16, 0, 1);
        else if (since < 0.14) turn = 1 - since / 0.14;
        if (soon < 0.1) turn = 1;
        const shake = left > 0 && left < 0.45 ? Math.sin(t * 60) * 0.05 * (1 - left / 0.45) : 0;
        pose(s, t);
        if (s.skin === "pixel") setPose(M, s.P, s.M, Math.max(0.001, 1 - turn) * (1 + shake * 2));
        else {
          setPose(M, s.P, s.M, 1 - turn * 0.42);
          M.multiply(B.makeRotationX(turn * Math.PI * 0.5 + shake));
        }
        const k = left > 0 && left < 0.5 ? 1 + (0.5 + 0.5 * Math.sin(t * 34)) * 0.7 : u < m.on ? 1 : 0.45;
        if (p.k !== k) {
          p.k = k;
          this.works.tint(p, tint.setRGB(k, k, k));
        }
      };
    } else if (s.skin === "top") {
      move = (M, t) => {
        pose(s, t);
        setPose(M, s.P, s.M);
        M.multiply(B.makeRotationX(Math.sin(t * 5 + s.id) * 0.13)).multiply(B.makeRotationY(t * 21));
      };
    } else if (s.bounce || s.launch) {
      move = (M, t) => {
        setPose(M, s.P, s.M);
        const at = this.squash.get(s.id);
        const u = at === undefined ? 9 : t - at;
        if (u < 0.6 && u >= 0) {
          const k = s.launch ? Math.exp(-u * 7) * Math.cos(u * 26) : -Math.exp(-u * 8) * Math.cos(u * 30);
          M.multiply(B.makeScale(1 - k * 0.12, 1 + k * (s.launch ? 0.5 : 0.28), 1 - k * 0.12));
        }
      };
    } else if (s.skin === "fan") {
      move = (M) => setPose(M, s.P, s.M);
      this.works.add(`blades|${s.hx}`, (q) => {
        q.set(K.metal(0xe8dcc0, 0.3));
        for (let i = 0; i < 5; i += 1)
          q.at(
            0, 0, 0, () => q.at(0, -0.05, s.hx * 0.5, () => q.box(0.62, 0.06, s.hx * 0.86, { b: 0.02 }), { rz: 0.5 }),
            { ry: (i / 5) * TAU },
          );
        q.set(K.brass).cyl(0.34, 0.26, 16);
      }, (M, t) => {
        M.makeRotationY(t * 17);
        M.setPosition(s.P[0], s.P[1] + 0.05, s.P[2]);
      }, { b: s.b });
    }
    this.works.add(key, build, move, extra);
    if (s.skin === "swing") this.cords(s, L);
  }

  // The two halves of the starting gate, which swing up at GO.
  gate(s, L) {
    const w = s.hx;
    for (const k of [1, -1]) {
      this.works.add(`gate${k}`, (m) => {
        m.at(0, 0.62, 0, () => {
          m.set(K.stripesZ(0xd9342b, 0xfff0d8, 0.9)).tube([[0.7 * k, 0, 0], [-k * (w - 0.3), 0, 0]], 0.17, 12);
          m.set(K.lacquer(0xd9342b)).at(-k * (w - 0.35), 0, 0, () => m.ball(0.26, 14));
          m.set(K.lacquer(L.hex.a[1])).at(k * 0.95, 0, 0, () => m.box(0.7, 0.8, 0.5));
          m.set(K.inked(0xfff0d8, 0xd9342b)).at(
            -k * w * 0.45, 0, -0.18, () => m.stamp(0.62, PIC.label, { lift: 0.02, turn: Math.PI }),
            { rx: -Math.PI / 2 },
          );
        });
      }, (M, t) => {
        const u = clamp((t + 0.06) / 0.34, 0, 1);
        const a = u * u * (3 - 2 * u) * 1.42 +
          (u >= 1 ? Math.exp(-(t - 0.3) * 6) * Math.sin((t - 0.3) * 24) * 0.06 : 0);
        setPose(M, s.P, s.M0);
        M.multiply(B.makeTranslation(k * (w + 0.1), -0.3, 0)).multiply(B.makeRotationZ(-k * a));
      }, { b: s.b });
    }
    this.works.add(
      "gatepost", (m) => {
        for (const k of [1, -1]) {
          m.set(L.body).at(k * (w + 0.1), 0.1, -0.44, () => m.box(0.6, 2.4, 0.4, { b: 0.08 }));
          m.set(L.gold).at(k * (w + 0.1), 1.45, -0.44, () => m.ball(0.34, 14));
          for (let i = 0; i < 3; i += 1) {
            m.off = (2 - i) * 10;
            m.set(K.bulb([0xff3a24, 0xffb020, 0x4fe060][i], 2.4));
            m.at(k * (w + 0.1), 0.95 - i * 0.44, -0.66, () => m.ball(0.17, 12));
          }
        }
      }, (M) => setPose(M, s.P, s.M0), { b: s.b },
    );
  }

  // Four cords from a swinging tray to the bar above it.
  cords(s, L) {
    const { m } = s;
    const c = Math.cos(Math.atan2(-s.M0[2], s.M0[0])), n = Math.sin(Math.atan2(-s.M0[2], s.M0[0]));
    const ax = new THREE.Vector3(...m.a3);
    for (const a of [1, -1])
      for (const b of [1, -1]) {
        const lx = a * (s.hx - 0.16), lz = b * (s.hz - 0.16);
        const top = [m.c3[0] + lx * c + lz * n, m.c3[1], m.c3[2] - lx * n + lz * c];
        this.works.add(`cord|${s.arm}`, (q) => q.set(L.cord).tube([[0, 0, 0], [0, -s.arm, 0]], 0.05, 6), (M, t) => {
          M.makeRotationAxis(ax, m.A * Math.sin(TAU * (t / m.T + m.ph)));
          M.setPosition(top[0], top[1], top[2]);
        }, { b: s.b });
      }
  }

  // The working parts of props.
  device(p, L) {
    const F = frame(p);
    const b = [p.p[0], p.p[1], p.p[2], 12];
    const add = (key, build, move) =>
      this.works.add(key, build, (M, t) => {
        move(B, t);
        M.multiplyMatrices(F, B);
      }, { b });
    if (p.kind === "wheel") {
      add(`wheel|${p.r}|${p.n}`, (m) => {
        for (const k of [1, -1])
          m.at(k * (p.w / 2 + 0.22), 0, 0, () => {
            m.set(L.metal).torus(p.r, 0.16, 56, 8);
            m.set(L.gold).torus(p.r * 0.42, 0.1, 36, 6);
            m.set(L.body);
            for (let i = 0; i < p.n; i += 1) {
              const a = (i / p.n) * TAU;
              m.at(Math.sin(a) * p.r / 2, 0, Math.cos(a) * p.r / 2, () => m.box(0.24, 0.2, p.r, { b: 0.05 }), {
                ry: a,
              });
            }
            m.set(L.gold).cyl(0.6, 0.44, 20);
          }, { rz: Math.PI / 2 });
        m.set(L.metal2).cyl(0.26, p.w + 1.6, 16);
      }, (M, t) => {
        M.makeRotationX(TAU * (t / p.T) + Math.PI);
      });
      add(`stand|${p.r}`, (m) => {
        m.set(L.body);
        for (const k of [1, -1])
          for (const e of [1, -1])
            m.tube([[k * (p.w / 2 + 0.75), 0.2, 0], [k * (p.w / 2 + 0.9), -p.r - 1.6, e * 2.2]], 0.24, 8);
        m.set(L.gold);
        for (const k of [1, -1]) m.at(k * (p.w / 2 + 0.8), 0, 0, () => m.cyl(0.5, 0.4, 18), { rz: Math.PI / 2 });
      }, (M) => M.identity());
    } else if (p.kind === "door") {
      const k = p.side;
      const m0 = { w: PISTON, T: p.T, ph: p.ph, a: 0.57, b: 0.62, c: 0.84 };
      for (const e of [1, -1])
        add(`door|${k}|${e}`, (m) => {
          m.set(K.lacquer(L.hex.a[2])).at(0, 0, -e * 0.32, () => m.box(0.08, 1.2, 0.62, { b: 0.03 }));
          m.set(L.gold).at(-k * 0.08, 0, -e * 0.5, () => m.ball(0.06, 8));
        }, (M, t) => {
          M.makeRotationY(e * k * wave(m0, t) * 2);
          M.setPosition(0, 1.65, e * 0.64);
        });
    } else if (p.kind === "chain") {
      for (const e of [1, -1])
        for (const k of [1, -1])
          add(
            `sprocket|${p.r}`,
            (m) => m.at(0, 0, 0, () => m.set(L.metal).gear(p.r + 0.12, 0.2, 14), { rz: Math.PI / 2 }), (M, t) => {
              M.makeRotationX((t / p.T) * ((4 * p.L + TAU * p.r) / p.r));
              M.setPosition(k * (p.w / 2 + 0.14), e * p.L, 0);
            },
          );
    } else if (p.kind === "gatehouse") {
      // Chains from the towers to the far end of the leaf, however high it is.
      const m0 = { w: PISTON, T: p.T, ph: p.ph, a: p.a, b: p.b, c: p.c };
      const out = p.leaf * 0.86;
      for (const k of [1, -1])
        add("chain1", (m) => m.set(L.metal2).tube([[0, 0, 0], [0, 1, 0]], 0.075, 6), (M, t) => {
          const a = wave(m0, t) * p.A;
          const to = [
            k * 1.82, -0.25 + Math.sin(a) * out + Math.cos(a) * 0.3, p.face * (Math.cos(a) * out - Math.sin(a) * 0.3),
          ];
          reach(M, [k * 2.2, 3.5, -p.face * 0.3], to);
        });
    } else if (p.kind === "canopy") {
      add(`canopy|${p.r}`, (m) => {
        const n = 16;
        for (let i = 0; i < n; i += 1) {
          const a = (i / n) * TAU, c = ((i + 1) / n) * TAU, h = a + TAU / n / 2;
          const at = (q, y, t) => [Math.sin(t) * q, y, Math.cos(t) * q];
          m.set(i % 2 ? K.felt(0xfff0d8) : K.felt(L.hex.a[0]));
          for (const [r0, y0, r1, y1] of [[p.r, 0, p.r * 0.45, 1.5], [p.r * 0.45, 1.5, 0.3, 3.4]]) {
            const v = [at(r0, y0, a), at(r0, y0, c), at(r1, y1, c), at(r1, y1, a)].map(([x, y, z]) =>
              m.vert(x, y, z, Math.sin(h) * 0.35, 0.93, Math.cos(h) * 0.35)
            );
            m.quad(...v);
            const u = [at(r0, y0, a), at(r1, y1, a), at(r1, y1, c), at(r0, y0, c)].map(([x, y, z]) =>
              m.vert(x, y - 0.04, z, 0, -1, 0)
            );
            m.quad(...u);
          }
          m.at(
            Math.sin(h) * p.r, -0.36, Math.cos(h) * p.r,
            () =>
              m.cut([[-p.r * 0.19, 0.4], [-p.r * 0.17, -0.1], [0, -0.45], [p.r * 0.17, -0.1], [p.r * 0.19, 0.4]], 0.08),
            { ry: h },
          );
        }
        m.set(L.gold).torus(p.r + 0.03, 0.13, 48, 8);
        m.at(0, 3.5, 0, () => m.ball(0.5, 16));
        for (let i = 0; i < 24; i += 1) {
          const a = (i / 24) * TAU;
          m.off = (i % 8) * 10;
          m.set(K.bulb(0xffd98a, 3)).at(
            Math.sin(a) * (p.r + 0.14), 0, Math.cos(a) * (p.r + 0.14), () => m.ball(0.12, 8),
          );
        }
      }, (M, t) => {
        M.makeRotationY(TAU * (t / p.T));
      });
    } else if (p.kind === "beam") {
      add("beam", (m) => {
        m.set(L.metal).box(4.2, 0.3, 0.34, { b: 0.08 });
        m.set(L.gold);
        for (const k of [1, -1]) m.at(k * 1.9, 0, 0, () => m.ball(0.24, 12));
        m.cyl(0.4, 0.5, 18);
      }, (M, t) => {
        const y = 2.6 * (0.5 - 0.5 * Math.cos(TAU * (t / p.T + p.ph))) - 1.3; // how far the left pan is up
        const a = Math.atan2(-y, 1.9);
        M.makeRotationZ(a).multiply(A2.makeScale(1 / Math.cos(a), 1, 1));
      });
    } else if (p.kind === "bell") {
      this.bell = { rung: -99 };
      add("bell", (m) => {
        m.set(L.gold).lathe([
          [1.15, -1.9], [1.02, -1.6], [0.72, -0.9], [0.6, -0.4], [0.34, -0.12], [0.16, 0], [0.16, 0.2], [0, 0.2],
        ], 30);
        m.lathe([[0, -0.3], [0.5, -0.5], [0.66, -0.95], [0.94, -1.6], [1.1, -1.9]], 30);
        m.set(K.lacquer(L.hex.a[0])).at(0, -1.45, 0, () => m.torus(0.99, 0.07, 30, 6));
        m.set(L.metal2).at(0, -1.9, 0, () => m.ball(0.24, 12));
      }, (M, t) => {
        const u = t - this.bell.rung;
        M.makeRotationX(u > 0 && u < 9 ? Math.sin(u * 9) * Math.exp(-u * 0.5) * 0.8 : Math.sin(t * 1.3) * 0.04);
        M.setPosition(0, 7.5, 1.6);
      });
    }
  }

  // The lamp on a checkpoint: red until you have been there, then green.
  lamp(c, i, L) {
    const s = this.course.solids[this.course.nodes[c.node].on[0]];
    const x = Math.cos(c.yaw) * 1, z = -Math.sin(c.yaw) * 1;
    const r = Math.min(s.hx, 3) - 0.35;
    if (i === this.course.checks.length - 1) return null;
    const parts = [1, -1].map((k) => {
      const p = [c.x + x * k * r, c.y, c.z + z * k * r];
      this.works.add(
        "lamppost", (m) => {
          m.set(L.gold).lathe([[0.2, 0], [0.2, 0.08], [0.08, 0.2], [0.07, 1.3], [0.2, 1.42], [0.2, 1.5]], 12);
          m.set(L.metal2).at(0, 1.98, 0, () => m.lathe([[0.26, 0], [0.1, 0.16], [0, 0.26]], 12));
        }, (M) => M.makeTranslation(p[0], p[1], p[2]), { b: [...p, 2] },
      );
      return this.works.add(
        "lampglass", (m) => m.set(K.plain(0xffffff, 0.15)).at(0, 1.74, 0, () => m.ball(0.23, 14)),
        (M) => M.makeTranslation(p[0], p[1], p[2]), { b: [...p, 2] },
      );
    });
    return { parts, lit: null };
  }

  // A winding key, turning in the air.
  key(k, i) {
    return this.works.add("key", (m) => {
      m.set(K.gold);
      for (const e of [1, -1]) m.at(e * 0.32, 0.42, 0, () => m.torus(0.27, 0.1, 22, 8), { rx: Math.PI / 2 });
      m.at(0, 0.3, 0, () => m.ball(0.19, 14));
      m.at(0, -0.16, 0, () => m.cyl(0.1, 0.86, 12));
      m.at(0, -0.62, 0, () => m.cyl(0.17, 0.2, 14));
      m.set(K.lacquer(0xd9342b)).at(0, 0.02, 0, () => m.cyl(0.16, 0.12, 14));
    }, (M, t, p) => {
      const s = p.taken ? Math.max(0.001, 1 - (t - p.taken) * 5) : 1.15;
      M.makeRotationY(t * 2.4 + i).multiply(A2.makeScale(s, s, s));
      M.setPosition(k[0], k[1] + Math.sin(t * 2.6 + i * 1.7) * 0.16 + (p.taken ? (t - p.taken) * 4 : 0), k[2]);
    }, { b: [...k, 2] });
  }

  // What the player has done so far, for the lamps and the keys.
  mine(toy) {
    this.lamps.forEach((l, i) => {
      if (!l) return;
      const lit = i <= toy.cp;
      if (l.lit === lit) return;
      l.lit = lit;
      for (const p of l.parts) this.works.tint(p, lit ? GREEN : AMBER);
    });
    this.keys.forEach((p, i) => {
      const got = Boolean(toy.keys & (1 << i));
      if (got && !p.taken) p.taken = this.now;
      if (!got && p.taken) p.taken = 0;
      this.works.show(p, !got || this.now - p.taken < 0.3);
    });
  }

  land(id) {
    this.squash.set(id, this.now);
  }

  update(t, camera) {
    this.now = t;
    air.uTime.value = t;
    air.uBeat.value = t / this.course.beat;
    this.works.update(t, camera.position);
  }

  dispose() {
    for (const g of this.geometry) g.dispose();
    this.works.mesh?.dispose();
  }
}

const A2 = new M4();
const GREEN = new THREE.Color(1.2, 5, 1.6);
const AMBER = new THREE.Color(5, 1.7, 0.7);
