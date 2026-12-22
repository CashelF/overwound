// How a toy moves. The browser runs this for the player, the room server runs it for the
// robots, and tools/verify.js runs it to prove that a map can be finished. No rendering and
// no randomness: the same inputs on the same ticks always give the same run.
//
// Every machine in the workshop is a function of time alone, so nobody has to be told where
// a gear is: anyone who knows the clock knows the whole course.

export const DT = 1 / 60;
const RADIUS = 0.42;

const RUN = 9.2;
const OVERWOUND = 12.4;
const JUMP = 12.4;
const SPRING = 11.6;
const RISE = 32;
const CUT = 74;
const FALL = 42;
export const FLIGHT_G = 30;
const DIVE = 14.5;
const STEP = 0.4;
const RING = 0.3;
const TAU = Math.PI * 2;

export const ST = {
  RUN: 0,
  AIR: 1,
  DIVE: 2,
  SLIDE: 3,
  WALL: 4,
  CLING: 5,
  CLIMB: 6,
  RAIL: 7,
  FLY: 8,
  HIT: 9,
  GONE: 10,
  WIN: 11,
  FLAT: 12,
};

// What happened during a step, for sound, sparks and animation.
export const EV = {
  JUMP: 1,
  SPRING: 2,
  DIVE: 4,
  LAND: 8,
  BOUNCE: 16,
  HIT: 32,
  GONE: 64,
  BACK: 128,
  CHECK: 256,
  STEP_ON: 512,
  KEY: 1024,
  KICK: 2048,
  CLIMB: 4096,
  RAIL: 8192,
  FLY: 16384,
  WALL: 32768,
  BOOST: 65536,
  FINISH: 131072,
  SLIDE: 262144,
  LIFT: 524288,
  FLAT: 1048576,
};

// ---- machines ------------------------------------------------------------------------

// Kinds of motion.
export const SLIDE = 1; // back and forth along a vector
export const TURN = 2; // round an axis
export const TRACK = 3; // round a loop with two straight sides
export const BLINK = 4; // there for part of the time

// Ways of getting from 0 to 1 and back.
export const SINE = 0;
export const PISTON = 1;
export const SAW = 2;
export const STEADY = 3;
export const TICK = 4;

const ease = (u) => u * u * (3 - 2 * u);
const fract = (u) => u - Math.floor(u);

export function wave(m, t) {
  const u = fract(t / m.T + m.ph);
  if (m.w === SINE) return 0.5 - 0.5 * Math.cos(TAU * u);
  if (m.w === SAW) return u;
  // Rests until a, goes out by b, stays until c, comes back by the end.
  if (u < m.a) return 0;
  if (u < m.b) return ease((u - m.a) / (m.b - m.a));
  if (u < m.c) return 1;
  return 1 - ease((u - m.c) / (1 - m.c));
}

function angleOf(m, t) {
  if (m.w === STEADY) return m.ph * TAU + m.s * t;
  if (m.w === TICK) {
    // Like a clock: a quick turn at the start of each beat, then a rest.
    const u = t / m.T + m.ph;
    const n = Math.floor(u);
    return m.s * (n + ease(Math.min(1, (u - n) / 0.4)));
  }
  if (m.w === SINE) return m.A * Math.sin(TAU * (t / m.T + m.ph));
  return m.A * wave(m, t);
}

// Is a blinking tile there at time t? The client also asks how close it is to going.
export const present = (s, t) => fract(t / s.m.T + s.m.ph) < s.m.on;

// Puts a solid where it is at time t: s.P is its centre, s.M its three axes.
export function pose(s, t) {
  const m = s.m;
  if (!m || s.t === t) return;
  s.t = t;
  const { P, M, p, M0 } = s;
  if (m.k === SLIDE) {
    const w = wave(m, t);
    P[0] = p[0] + m.d[0] * w;
    P[1] = p[1] + m.d[1] * w;
    P[2] = p[2] + m.d[2] * w;
  } else if (m.k === TURN) {
    const a = angleOf(m, t);
    const c = Math.cos(a);
    const sn = Math.sin(a);
    const k = 1 - c;
    const [x, y, z] = m.a3;
    const r00 = c + x * x * k, r01 = x * y * k - z * sn, r02 = x * z * k + y * sn;
    const r10 = y * x * k + z * sn, r11 = c + y * y * k, r12 = y * z * k - x * sn;
    const r20 = z * x * k - y * sn, r21 = z * y * k + x * sn, r22 = c + z * z * k;
    const dx = p[0] - m.c3[0], dy = p[1] - m.c3[1], dz = p[2] - m.c3[2];
    P[0] = m.c3[0] + r00 * dx + r01 * dy + r02 * dz;
    P[1] = m.c3[1] + r10 * dx + r11 * dy + r12 * dz;
    P[2] = m.c3[2] + r20 * dx + r21 * dy + r22 * dz;
    if (m.bob) P[1] += m.bob * Math.sin(TAU * (t / m.bobT + m.bobPh));
    if (!m.level) {
      for (let i = 0; i < 9; i += 3) {
        const ax = M0[i], ay = M0[i + 1], az = M0[i + 2];
        M[i] = r00 * ax + r01 * ay + r02 * az;
        M[i + 1] = r10 * ax + r11 * ay + r12 * az;
        M[i + 2] = r20 * ax + r21 * ay + r22 * az;
      }
    }
  } else if (m.k === TRACK) {
    // A stadium: half-length L along u, turning with radius r toward v.
    const loop = 4 * m.L + TAU * m.r;
    let s1 = fract(t / m.T + m.ph) * loop;
    let along, side, turn;
    if (s1 < 2 * m.L) {
      along = -m.L + s1;
      side = -m.r;
      turn = 0;
    } else if ((s1 -= 2 * m.L) < Math.PI * m.r) {
      turn = s1 / m.r;
      along = m.L + Math.sin(turn) * m.r;
      side = -Math.cos(turn) * m.r;
    } else if ((s1 -= Math.PI * m.r) < 2 * m.L) {
      along = m.L - s1;
      side = m.r;
      turn = Math.PI;
    } else {
      s1 -= 2 * m.L;
      turn = Math.PI + s1 / m.r;
      along = -m.L + Math.sin(turn) * m.r;
      side = -Math.cos(turn) * m.r;
    }
    for (let i = 0; i < 3; i += 1) P[i] = p[i] + m.u[i] * along + m.v[i] * side;
    if (!m.level) {
      // Flat loops only: the car turns about the vertical with the track.
      const spin = m.hand * turn;
      const c = Math.cos(spin), sn = Math.sin(spin);
      for (let i = 0; i < 9; i += 3) {
        M[i] = c * M0[i] + sn * M0[i + 2];
        M[i + 1] = M0[i + 1];
        M[i + 2] = -sn * M0[i] + c * M0[i + 2];
      }
    }
  }
}

// Velocity of the material at a world point on a solid, by looking a tick back.
const V = [0, 0, 0];
function velocityAt(s, x, y, z, t) {
  V[0] = V[1] = V[2] = 0;
  if (!s.m || s.m.k === BLINK) return V;
  pose(s, t);
  const { P, M } = s;
  const dx = x - P[0], dy = y - P[1], dz = z - P[2];
  const a = dx * M[0] + dy * M[1] + dz * M[2];
  const b = dx * M[3] + dy * M[4] + dz * M[5];
  const c = dx * M[6] + dy * M[7] + dz * M[8];
  pose(s, t - DT);
  V[0] = (x - (P[0] + M[0] * a + M[3] * b + M[6] * c)) / DT;
  V[1] = (y - (P[1] + M[1] * a + M[4] * b + M[7] * c)) / DT;
  V[2] = (z - (P[2] + M[2] * a + M[5] * b + M[8] * c)) / DT;
  pose(s, t);
  // Wrapping round to its start is not a speed.
  if (Math.abs(V[0]) + Math.abs(V[1]) + Math.abs(V[2]) > 60) V[0] = V[1] = V[2] = 0;
  return V;
}

// ---- touching ------------------------------------------------------------------------

export const BOX = 0;
export const CYL = 1; // hx is the radius, hy half the height
export const BALL = 2; // hx is the radius

// Nearest point of a solid to a ball. Fills N with the way out and returns the overlap.
const N = [0, 0, 0];
function overlap(s, x, y, z, r) {
  const { P, M } = s;
  const dx = x - P[0], dy = y - P[1], dz = z - P[2];
  if (s.shape === BALL) {
    const d = Math.hypot(dx, dy, dz) || 1e-6;
    if (d >= r + s.hx) return 0;
    N[0] = dx / d;
    N[1] = dy / d;
    N[2] = dz / d;
    return r + s.hx - d;
  }
  const a = dx * M[0] + dy * M[1] + dz * M[2];
  const b = dx * M[3] + dy * M[4] + dz * M[5];
  const c = dx * M[6] + dy * M[7] + dz * M[8];
  let ea, eb, ec, depth;
  if (s.shape === BOX) {
    ea = a - Math.max(-s.hx, Math.min(s.hx, a));
    eb = b - Math.max(-s.hy, Math.min(s.hy, b));
    ec = c - Math.max(-s.hz, Math.min(s.hz, c));
    const d2 = ea * ea + eb * eb + ec * ec;
    if (d2 >= r * r) return 0;
    if (d2 > 1e-10) {
      const d = Math.sqrt(d2);
      ea /= d;
      eb /= d;
      ec /= d;
      depth = r - d;
    } else {
      // The centre is inside: leave by the nearest face.
      const fa = s.hx - Math.abs(a), fb = s.hy - Math.abs(b), fc = s.hz - Math.abs(c);
      ea = eb = ec = 0;
      if (fa <= fb && fa <= fc) {
        ea = a < 0 ? -1 : 1;
        depth = fa + r;
      } else if (fb <= fc) {
        eb = b < 0 ? -1 : 1;
        depth = fb + r;
      } else {
        ec = c < 0 ? -1 : 1;
        depth = fc + r;
      }
    }
  } else {
    const q = Math.hypot(a, c) || 1e-6;
    const er = Math.max(0, q - s.hx);
    eb = b - Math.max(-s.hy, Math.min(s.hy, b));
    const d2 = er * er + eb * eb;
    if (d2 >= r * r) return 0;
    if (d2 > 1e-10) {
      const d = Math.sqrt(d2);
      ea = (a / q) * (er / d);
      ec = (c / q) * (er / d);
      eb /= d;
      depth = r - d;
    } else {
      const fr = s.hx - q, fb = s.hy - Math.abs(b);
      if (fr < fb) {
        ea = a / q;
        ec = c / q;
        eb = 0;
        depth = fr + r;
      } else {
        ea = ec = 0;
        eb = b < 0 ? -1 : 1;
        depth = fb + r;
      }
    }
  }
  N[0] = M[0] * ea + M[3] * eb + M[6] * ec;
  N[1] = M[1] * ea + M[4] * eb + M[7] * ec;
  N[2] = M[2] * ea + M[5] * eb + M[8] * ec;
  return depth;
}

// Height of a solid's top under (x, z), looking down from y0 to y1, or -Infinity.
// U is the slope of what was found.
const U = [0, 1, 0];
export function topUnder(s, x, z, y0, y1) {
  const { P, M } = s;
  const dx = x - P[0], dz = z - P[2];
  if (s.shape === BALL) return -Infinity;
  if (s.upright) {
    const top = P[1] + s.hy;
    if (top > y0 || top < y1) return -Infinity;
    if (s.shape === BOX) {
      if (Math.abs(dx * M[0] + dz * M[2]) > s.hx) return -Infinity;
      if (Math.abs(dx * M[6] + dz * M[8]) > s.hz) return -Infinity;
    } else if (dx * dx + dz * dz > s.hx * s.hx) return -Infinity;
    U[0] = 0;
    U[1] = 1;
    U[2] = 0;
    return top;
  }
  const dy = y0 - P[1];
  const oa = dx * M[0] + dy * M[1] + dz * M[2];
  const ob = dx * M[3] + dy * M[4] + dz * M[5];
  const oc = dx * M[6] + dy * M[7] + dz * M[8];
  const da = -M[1], db = -M[4], dc = -M[7];
  let near = -Infinity, far = Infinity, face = 0, sign = 1;
  const slab = (o, d, h, i) => {
    if (Math.abs(d) < 1e-9) return Math.abs(o) <= h;
    let a = (-h - o) / d, b = (h - o) / d, g = -1;
    if (a > b) {
      const c = a;
      a = b;
      b = c;
      g = 1;
    }
    if (a > near) {
      near = a;
      face = i;
      sign = g;
    }
    if (b < far) far = b;
    return near <= far;
  };
  if (s.shape === BOX) {
    if (!slab(oa, da, s.hx, 0) || !slab(ob, db, s.hy, 1) || !slab(oc, dc, s.hz, 2)) return -Infinity;
    if (near < 0) return -Infinity;
    U[0] = M[face * 3] * sign;
    U[1] = M[face * 3 + 1] * sign;
    U[2] = M[face * 3 + 2] * sign;
  } else {
    if (!slab(ob, db, s.hy, 1)) return -Infinity;
    const A = da * da + dc * dc;
    const C = oa * oa + oc * oc - s.hx * s.hx;
    if (A < 1e-9) {
      if (C > 0) return -Infinity;
    } else {
      const B = oa * da + oc * dc;
      const D = B * B - A * C;
      if (D < 0) return -Infinity;
      const root = Math.sqrt(D);
      const a = (-B - root) / A, b = (-B + root) / A;
      if (a > near) {
        near = a;
        face = 0;
      }
      if (b < far) far = b;
      if (near > far) return -Infinity;
    }
    if (near < 0) return -Infinity;
    if (face === 1) {
      U[0] = M[3] * sign;
      U[1] = M[4] * sign;
      U[2] = M[5] * sign;
    } else {
      const ha = (oa + da * near) / s.hx, hc = (oc + dc * near) / s.hx;
      U[0] = M[0] * ha + M[6] * hc;
      U[1] = M[1] * ha + M[7] * hc;
      U[2] = M[2] * ha + M[8] * hc;
    }
  }
  const y = y0 - near;
  return y < y1 || U[1] < 0.6 ? -Infinity : y;
}

// ---- rails ---------------------------------------------------------------------------

// A point on a rail, `at` along it: fills Q with the place and D with the way it runs.
export const Q = [0, 0, 0];
export const D = [0, 0, 1];
function railAt(rail, at) {
  const { pts, len } = rail;
  let lo = 0, hi = len.length - 2;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (len[mid] <= at) lo = mid;
    else hi = mid - 1;
  }
  const a = pts[lo], b = pts[lo + 1];
  const span = len[lo + 1] - len[lo];
  const u = Math.max(0, Math.min(1, (at - len[lo]) / span));
  for (let i = 0; i < 3; i += 1) {
    Q[i] = a[i] + (b[i] - a[i]) * u;
    D[i] = (b[i] - a[i]) / span;
  }
}

function railNear(rail, x, y, z) {
  if (Math.hypot(x - rail.b[0], y - rail.b[1], z - rail.b[2]) > rail.b[3] + 1) return -1;
  const { pts, len } = rail;
  let best = 1.05 * 1.05, at = -1;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const a = pts[i], b = pts[i + 1];
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const L2 = ux * ux + uy * uy + uz * uz;
    const u = Math.max(0, Math.min(1, ((x - a[0]) * ux + (y - a[1]) * uy + (z - a[2]) * uz) / L2));
    const ex = x - a[0] - ux * u, ey = y - a[1] - uy * u, ez = z - a[2] - uz * u;
    const d2 = ex * ex + ey * ey + ez * ez;
    if (d2 < best) {
      best = d2;
      at = len[i] + Math.sqrt(L2) * u;
    }
  }
  return at;
}

// ---- the toy -------------------------------------------------------------------------

export function makeToy() {
  return {
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    st: ST.AIR,
    tt: 0, // seconds in this state
    ev: 0,
    on: -1, // the solid underfoot
    ux: 0,
    uy: 1,
    uz: 0, // its slope
    air: 0, // seconds since the ground
    springs: 1,
    dives: 1,
    buf: 0,
    cool: 0,
    safe: 0,
    over: 0,
    fast: 0,
    held: false,
    wall: -1,
    wx: 0,
    wz: 0,
    lost: 0,
    tired: -1,
    fx: 0,
    fy: 0,
    fz: 0,
    tx: 0,
    ty: 0,
    tz: 0, // climbing from, to
    rail: -1,
    at: 0,
    rv: 0,
    offRail: 0,
    cp: 0,
    leg: 0,
    spot: 0, // the last landing reached, and its place on the line
    hit: 0, // how hard the last landing was
    keys: 0, // bit set of the keys taken
    near: null,
    nx: 0,
    ny: 0,
    nz: 0,
    nt: 0,
    done: false,
  };
}

export function placeToy(toy, course, cp, spot = 0) {
  const c = course.checks[cp];
  const side = cp === 0 ? ((spot % 5) - 2) * 1.7 : ((spot % 3) - 1) * 0.9;
  const back = cp === 0 ? Math.floor(spot / 5) * 1.6 : 0;
  toy.x = c.x + Math.cos(c.yaw) * side - Math.sin(c.yaw) * back;
  toy.y = c.y + (cp === 0 ? 0.05 : 2.2);
  toy.z = c.z - Math.sin(c.yaw) * side - Math.cos(c.yaw) * back;
  toy.vx = toy.vy = toy.vz = 0;
  toy.yaw = c.yaw;
  toy.st = ST.AIR;
  toy.tt = 0;
  toy.on =
    toy.wall =
    toy.tired =
    toy.rail =
      -1;
  toy.air = 1;
  toy.springs = toy.dives = 1;
  toy.cp = cp;
  toy.spot = spot;
  toy.leg = c.leg;
  toy.near = null;
  toy.over = toy.fast = 0;
}

const turnTo = (a, b, most) => {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return a + Math.max(-most, Math.min(most, d));
};

const enter = (toy, st) => {
  toy.st = st;
  toy.tt = 0;
};

function leaveGround(toy, gx, gy, gz) {
  toy.on = -1;
  toy.vx += gx;
  toy.vz += gz;
  toy.vy += Math.max(0, gy) * 0.8;
}

function gone(toy) {
  enter(toy, ST.GONE);
  toy.ev |= EV.GONE;
  toy.on = -1;
  toy.vx = toy.vz = 0;
}

function knock(toy, nx, nz, s, x, y, z, t) {
  const v = velocityAt(s, x, y, z, t);
  let kx = nx * 8 + v[0] * 0.55, kz = nz * 8 + v[2] * 0.55;
  const k = Math.hypot(kx, kz) || 1;
  const hard = Math.min(13, Math.max(8, k));
  toy.vx = (kx / k) * hard;
  toy.vz = (kz / k) * hard;
  toy.vy = 7.5;
  toy.on = -1;
  toy.rail = -1;
  toy.safe = 1.1;
  toy.springs = toy.dives = 1;
  enter(toy, ST.HIT);
  toy.ev |= EV.HIT;
}

// Up on to an edge within reach, keeping most of the speed.
function climb(toy, wall, wx, wz, top, dx, dz, speed) {
  toy.fx = toy.x;
  toy.fy = toy.y;
  toy.fz = toy.z;
  toy.tx = toy.x - wx * (RADIUS + 0.35);
  toy.ty = top + 0.03;
  toy.tz = toy.z - wz * (RADIUS + 0.35);
  toy.wall = wall;
  toy.on = -1;
  const v = Math.max(6.5, Math.min(speed, 11));
  toy.vx = (-wx * 0.6 + dx * 0.4) * v;
  toy.vz = (-wz * 0.6 + dz * 0.4) * v;
  toy.yaw = Math.atan2(-wx, -wz);
  enter(toy, ST.CLIMB);
  toy.ev |= EV.CLIMB;
}

const TALL = [0.74, 1.08];
const LOW = [0.6];

// Moves a toy through tick n. `inp` is where it wants to go (mx, mz, no longer than 1), and
// whether jump is held, was just pressed, and dive was just pressed.
export function step(toy, inp, course, n) {
  const t0 = n * DT;
  const t1 = (n + 1) * DT;
  const solids = course.solids;
  toy.ev = 0;
  toy.tt += DT;
  toy.buf = inp.press ? 0.13 : toy.buf - DT;
  toy.cool -= DT;
  toy.safe -= DT;
  toy.over -= DT;
  toy.fast -= DT;
  toy.offRail -= DT;

  if (toy.st === ST.GONE || toy.st === ST.FLAT) {
    if (toy.st === ST.GONE) {
      toy.vy -= FALL * DT;
      toy.y += Math.max(-20, toy.vy) * DT;
    }
    if (toy.tt > (toy.st === ST.FLAT ? 0.9 : 0.55)) {
      const { cp } = toy;
      placeToy(toy, course, cp, toy.spot);
      toy.safe = 1.2;
      toy.ev |= EV.BACK;
    }
    return;
  }

  // Only what could be touched soon.
  if (
    !toy.near || (toy.nt += 1) > 12 ||
    Math.abs(toy.x - toy.nx) + Math.abs(toy.y - toy.ny) + Math.abs(toy.z - toy.nz) > 2.5
  ) {
    toy.near = [];
    toy.nx = toy.x;
    toy.ny = toy.y;
    toy.nz = toy.z;
    toy.nt = 0;
    for (const s of solids) {
      const dx = toy.x - s.b[0], dy = toy.y - s.b[1], dz = toy.z - s.b[2], r = s.b[3] + 6;
      if (dx * dx + dy * dy + dz * dz < r * r) toy.near.push(s);
    }
  }

  if (toy.st === ST.CLIMB) {
    const s = solids[toy.wall];
    const v = velocityAt(s, toy.tx, toy.ty, toy.tz, t1);
    for (const k of ["fx", "tx"]) toy[k] += v[0] * DT;
    for (const k of ["fy", "ty"]) toy[k] += v[1] * DT;
    for (const k of ["fz", "tz"]) toy[k] += v[2] * DT;
    const u = Math.min(1, toy.tt / 0.17);
    const up = Math.min(1, u * 1.5);
    const over = Math.max(0, (u - 0.35) / 0.65);
    toy.x = toy.fx + (toy.tx - toy.fx) * over;
    toy.y = toy.fy + (toy.ty - toy.fy) * up;
    toy.z = toy.fz + (toy.tz - toy.fz) * over;
    if (u >= 1) {
      enter(toy, ST.AIR);
      toy.wall = -1;
      toy.air = 0;
      toy.vy = -1;
      toy.springs = toy.dives = 1;
    }
    return;
  }

  let { mx, mz } = inp;
  const push = Math.hypot(mx, mz);
  const top = toy.over > 0 ? OVERWOUND : RUN;

  if (toy.st === ST.RAIL) {
    const rail = course.rails[toy.rail];
    railAt(rail, toy.at);
    toy.rv += (-D[1] * 16 + (15 - toy.rv) * 0.8) * DT;
    toy.rv = Math.max(9, Math.min(22, toy.rv));
    toy.at += toy.rv * DT;
    const end = toy.at >= rail.len[rail.len.length - 1];
    railAt(rail, toy.at);
    toy.x = Q[0];
    toy.y = Q[1];
    toy.z = Q[2];
    toy.vx = D[0] * toy.rv;
    toy.vz = D[2] * toy.rv;
    toy.vy = D[1] * toy.rv;
    toy.yaw = turnTo(toy.yaw, Math.atan2(D[0], D[2]), 12 * DT);
    toy.springs = toy.dives = 1;
    if (toy.buf > 0 || end) {
      if (toy.buf > 0) {
        toy.vy = Math.max(0, toy.vy) + JUMP;
        toy.vx += mx * 2.5;
        toy.vz += mz * 2.5;
        toy.ev |= EV.JUMP;
        toy.held = true;
      } else {
        toy.vy = Math.max(toy.vy, 2) + 3;
        const slow = Math.min(1, 12.5 / Math.hypot(toy.vx, toy.vz));
        toy.vx *= slow;
        toy.vz *= slow;
      }
      toy.buf = 0;
      toy.offRail = 0.35;
      toy.rail = -1;
      toy.air = 1;
      toy.fast = 0.7;
      enter(toy, ST.AIR);
    }
    // Beads on the wire still have to be jumped.
    for (const s of toy.near) {
      if (!s.hurt || toy.safe > 0) continue;
      pose(s, t1);
      if (overlap(s, toy.x, toy.y + 0.7, toy.z, RADIUS) > 0) {
        knock(toy, N[0], N[2], s, toy.x, toy.y, toy.z, t1);
        break;
      }
    }
    return;
  }

  // Ride whatever is underfoot, and remember how fast it was going.
  let gx = 0, gy = 0, gz = 0;
  const from = toy.y;
  if (toy.on >= 0) {
    const s = solids[toy.on];
    if (s.m) {
      const v = velocityAt(s, toy.x, toy.y, toy.z, t0);
      // Where that same spot will be, not where it was heading, so nothing slips on a wheel.
      pose(s, t0);
      const { P, M } = s;
      const dx = toy.x - P[0], dy = toy.y - P[1], dz = toy.z - P[2];
      const a = dx * M[0] + dy * M[1] + dz * M[2];
      const b = dx * M[3] + dy * M[4] + dz * M[5];
      const c = dx * M[6] + dy * M[7] + dz * M[8];
      const h0 = Math.atan2(M[0], M[2]);
      const flat = Math.hypot(M[0], M[2]) > 0.5;
      pose(s, t1);
      gx = (P[0] + M[0] * a + M[3] * b + M[6] * c - toy.x) / DT;
      gy = (P[1] + M[1] * a + M[4] * b + M[7] * c - toy.y) / DT;
      gz = (P[2] + M[2] * a + M[5] * b + M[8] * c - toy.z) / DT;
      if (Math.abs(gx) + Math.abs(gy) + Math.abs(gz) > 60) {
        // It wrapped round to its start: let go of it.
        gx = v[0];
        gy = 0;
        gz = v[2];
        toy.on = -1;
        enter(toy, ST.AIR);
      } else {
        toy.x += gx * DT;
        toy.y += gy * DT;
        toy.z += gz * DT;
        if (flat && s.upright) {
          const spin = Math.atan2(M[0], M[2]) - h0;
          toy.yaw += Math.atan2(Math.sin(spin), Math.cos(spin));
        }
      }
    }
    if (s.belt) {
      const { M } = s;
      const bx = M[0] * s.belt[0] + M[6] * s.belt[1], bz = M[2] * s.belt[0] + M[8] * s.belt[1];
      gx += bx;
      gz += bz;
      toy.x += bx * DT;
      toy.z += bz * DT;
    }
    const g = Math.hypot(gx, gz);
    if (g > 7) {
      gx *= 7 / g;
      gz *= 7 / g;
    }
  }

  const grounded = toy.on >= 0;
  const speed = Math.hypot(toy.vx, toy.vz);
  if (toy.st === ST.HIT && toy.tt > (grounded ? 0.3 : 0.7)) enter(toy, grounded ? ST.RUN : ST.AIR);
  if (toy.st === ST.WIN) mx = mz = 0;

  const accelerate = (ax, az, most) => {
    const dx = ax - toy.vx, dz = az - toy.vz;
    const d = Math.hypot(dx, dz);
    if (d <= most) {
      toy.vx = ax;
      toy.vz = az;
    } else {
      toy.vx += (dx / d) * most;
      toy.vz += (dz / d) * most;
    }
  };

  const jump = () => {
    if (toy.buf <= 0 || toy.st === ST.HIT || toy.st === ST.WIN || toy.st === ST.FLY) return;
    if (toy.st === ST.WALL || toy.st === ST.CLING) {
      const along = toy.st === ST.WALL;
      const vn = toy.vx * toy.wx + toy.vz * toy.wz;
      const out = along ? 6.4 : 8.2;
      toy.vx += toy.wx * (out - vn);
      toy.vz += toy.wz * (out - vn);
      toy.vy = along ? 10.6 : 12.2;
      toy.tired = toy.wall;
      toy.wall = -1;
      toy.springs = toy.dives = 1;
      toy.yaw = Math.atan2(toy.vx, toy.vz);
      toy.ev |= EV.KICK;
    } else if (toy.on >= 0 || (toy.air < 0.11 && toy.st !== ST.DIVE)) {
      if (toy.on >= 0) leaveGround(toy, gx, gy, gz);
      toy.vy = JUMP + Math.max(0, gy) * 0.5;
      toy.ev |= EV.JUMP;
      toy.fast = Math.max(toy.fast, toy.st === ST.SLIDE ? 0.6 : 0);
    } else if (toy.springs > 0) {
      toy.springs -= 1;
      toy.vy = SPRING;
      if (push > 0.2) {
        // A spring also turns you: whatever speed there is goes the way you point.
        const keep = Math.max(speed * 0.85, Math.min(speed, top));
        const k = Math.min(1, 0.65);
        toy.vx = toy.vx * (1 - k) + (mx / push) * keep * k;
        toy.vz = toy.vz * (1 - k) + (mz / push) * keep * k;
      }
      toy.ev |= EV.SPRING;
    } else return;
    toy.buf = 0;
    toy.held = true;
    toy.air = 1;
    enter(toy, ST.AIR);
  };
  jump();

  if (inp.dive && toy.st !== ST.HIT && toy.st !== ST.WIN && toy.st !== ST.FLY && toy.st !== ST.DIVE && toy.cool <= 0) {
    const dx = push > 0.2 ? mx / push : Math.sin(toy.yaw);
    const dz = push > 0.2 ? mz / push : Math.cos(toy.yaw);
    if (toy.on >= 0) {
      const v = Math.max(12.5, Math.min(15, speed + 2));
      toy.vx = dx * v;
      toy.vz = dz * v;
      toy.yaw = Math.atan2(dx, dz);
      toy.cool = 0.75;
      enter(toy, ST.SLIDE);
      toy.ev |= EV.SLIDE;
    } else if (toy.dives > 0) {
      toy.dives -= 1;
      const v = Math.max(DIVE, Math.min(17, speed + 1.5));
      toy.vx = dx * v;
      toy.vz = dz * v;
      toy.vy = 5;
      toy.yaw = Math.atan2(dx, dz);
      toy.wall = -1;
      enter(toy, ST.DIVE);
      toy.ev |= EV.DIVE;
    }
  }

  if (toy.st === ST.FLY) {
    // Thrown by a spring or a cannon: nothing to do but enjoy it.
    toy.vy -= FLIGHT_G * DT;
    if (toy.vy < 0 && toy.tt > toy.fast) {
      enter(toy, ST.AIR);
      toy.air = 1;
    }
  } else if (toy.on >= 0) {
    const s = solids[toy.on];
    const grip = s.ice ? 0.2 : 1;
    if (toy.st === ST.SLIDE) {
      const v = Math.hypot(toy.vx, toy.vz) || 1;
      const slow = Math.max(8, v - 9 * DT);
      toy.vx *= slow / v;
      toy.vz *= slow / v;
      if (toy.tt > 0.42) enter(toy, ST.RUN);
    } else if (toy.st === ST.HIT || toy.st === ST.WIN) {
      accelerate(0, 0, 26 * grip * DT);
    } else {
      const v = Math.hypot(toy.vx, toy.vz);
      if (toy.fast > 0 || v > top + 0.5) {
        // Speed from a boost or a dive fades, it is not taken away.
        const keep = Math.max(top, v - (toy.fast > 0 ? 2 : 12) * DT);
        accelerate(push > 0.2 ? (mx / push) * keep : 0, push > 0.2 ? (mz / push) * keep : 0, 60 * grip * DT);
      } else accelerate(mx * top, mz * top, (push > 0.1 ? 78 : 62) * grip * DT);
      if (push > 0.1) toy.yaw = turnTo(toy.yaw, Math.atan2(mx, mz), 14 * DT);
    }
    toy.vy = 0;
  } else if (toy.st === ST.WALL) {
    // Along the wall for a moment, on speed alone.
    const vn = toy.vx * toy.wx + toy.vz * toy.wz;
    let ax = toy.vx - toy.wx * vn, az = toy.vz - toy.wz * vn;
    const v = Math.hypot(ax, az) || 1;
    const w = Math.max(v, Math.min(10, v + 14 * DT));
    ax *= w / v;
    az *= w / v;
    toy.vx = ax - toy.wx * 2.5;
    toy.vz = az - toy.wz * 2.5;
    toy.vy -= (toy.tt < 0.55 ? 7 : 20) * DT;
    toy.yaw = turnTo(toy.yaw, Math.atan2(ax, az), 16 * DT);
    if (toy.tt > 1.35 || mx * toy.wx + mz * toy.wz > 0.75 || push < 0.2) {
      toy.tired = toy.wall;
      toy.wall = -1;
      enter(toy, ST.AIR);
    }
  } else if (toy.st === ST.CLING) {
    toy.vy = Math.max(toy.vy - 16 * DT, -3.6);
    toy.vx = -toy.wx * 2;
    toy.vz = -toy.wz * 2;
    if (mx * toy.wx + mz * toy.wz > -0.2) {
      toy.wall = -1;
      enter(toy, ST.AIR);
    }
  } else {
    if (toy.st === ST.DIVE) {
      if (push > 0.2) {
        const v = Math.hypot(toy.vx, toy.vz);
        const h = turnTo(Math.atan2(toy.vx, toy.vz), Math.atan2(mx, mz), 2.2 * DT);
        toy.vx = Math.sin(h) * v;
        toy.vz = Math.cos(h) * v;
        toy.yaw = h;
      }
      toy.vy -= 33 * DT;
    } else {
      const v = Math.hypot(toy.vx, toy.vz);
      if (toy.st !== ST.HIT) {
        if (push > 0.1) {
          const most = Math.max(top, Math.min(v, 17));
          const aim = v > top ? Math.max(top, v - (toy.fast > 0 ? 1 : 6) * DT) : most;
          accelerate((mx / push) * aim * push, (mz / push) * aim * push, 38 * DT);
          toy.yaw = turnTo(toy.yaw, Math.atan2(mx, mz), 11 * DT);
        } else accelerate(0, 0, 9 * DT);
      }
      if (!inp.jump) toy.held = false;
      // Heavy on the way down, light at the very top while the button is held.
      let g = toy.vy > 0 ? (toy.held || toy.st === ST.HIT || toy.air > 5 ? RISE : CUT) : FALL;
      if (toy.held && Math.abs(toy.vy) < 2.2) g *= 0.62;
      toy.vy -= g * DT;
    }
    toy.vy = Math.max(-32, toy.vy);
  }

  toy.x += toy.vx * DT;
  toy.y += toy.vy * DT;
  toy.z += toy.vz * DT;

  if (course.zones.length) {
    for (const z of course.zones) {
      if (Math.hypot(toy.x - z.x, toy.z - z.z) < z.r && toy.y > z.y - 0.5 && toy.y < z.y + z.h) {
        if (toy.on >= 0 || toy.vy < z.v * 0.5) toy.ev |= EV.LIFT;
        if (toy.on >= 0) { toy.on = -1; }
        if (toy.st === ST.RUN || toy.st === ST.SLIDE || toy.st === ST.DIVE) enter(toy, ST.AIR);
        const room = Math.min(1, (z.y + z.h - toy.y) / 2.5);
        toy.vy += (z.v * room - toy.vy) * 9 * DT + RISE * room * DT;
        toy.held = true;
        toy.air = 9;
        toy.springs = toy.dives = 1;
      }
    }
  }

  // The body against everything near it.
  let wall = -1, wx = 0, wz = 0, held = false;
  const low = toy.st === ST.DIVE || toy.st === ST.SLIDE;
  const balls = low ? LOW : TALL;
  for (const s of toy.near) {
    if (s.soft || (s.until !== undefined && t1 >= s.until)) continue;
    if (s.m) {
      if (s.m.k === BLINK && !present(s, t1)) continue;
      pose(s, t1);
    }
    for (let i = 0; i < balls.length; i += 1) {
      const depth = overlap(s, toy.x, toy.y + balls[i], toy.z, RADIUS);
      if (depth <= 0) continue;
      const ny = N[1];
      if (s.hurt && toy.safe <= 0 && toy.st !== ST.WIN) {
        const h = Math.hypot(N[0], N[2]);
        if (h > 0.05) knock(toy, N[0] / h, N[2] / h, s, toy.x, toy.y + balls[i], toy.z, t1);
        else knock(toy, -Math.sin(toy.yaw), -Math.cos(toy.yaw), s, toy.x, toy.y + balls[i], toy.z, t1);
      }
      if (ny > 0.75) {
        toy.y += depth * ny;
        held = true;
      } else if (ny < -0.75) {
        if (toy.on < 0) {
          toy.y -= depth;
          if (toy.vy > 0) toy.vy = 0;
        } else if (s.crush) {
          toy.vx = toy.vz = 0;
          enter(toy, ST.FLAT);
          toy.ev |= EV.FLAT;
          return;
        } else {
          // Pressed from above with nowhere to go: out by the nearest side.
          const a = toy.x - s.P[0], c = toy.z - s.P[2];
          const h = Math.hypot(a, c) || 1;
          toy.x += (a / h) * 0.12;
          toy.z += (c / h) * 0.12;
        }
      } else {
        const h = Math.hypot(N[0], N[2]) || 1;
        const nx = N[0] / h, nz = N[2] / h;
        const out = Math.min(depth / h, 0.5);
        toy.x += nx * out;
        toy.z += nz * out;
        const vn = toy.vx * nx + toy.vz * nz;
        if (vn < 0) {
          toy.vx -= nx * vn;
          toy.vz -= nz * vn;
        }
        if (s.hurt) continue;
        wall = s.id;
        wx = nx;
        wz = nz;
      }
    }
  }

  // Running into something knee-high goes up it without a jump.
  if (toy.on >= 0 && wall >= 0 && push > 0.5 && toy.st === ST.RUN && -(mx * wx + mz * wz) / push > 0.6) {
    const s = solids[wall];
    const reach = topUnder(s, toy.x - wx * (RADIUS + 0.2), toy.z - wz * (RADIUS + 0.2), toy.y + 1.6, toy.y + 0.3);
    if (reach > -Infinity && reach < toy.y + 1.3 && !s.bounce)
      return climb(toy, wall, wx, wz, reach, mx / push, mz / push, speed);
  }

  // Walls, while off the ground.
  if (toy.on < 0 && toy.st !== ST.HIT && toy.st !== ST.FLY && toy.st !== ST.WIN) {
    if (wall >= 0 && push > 0.2) {
      const s = solids[wall];
      const into = -(mx * wx + mz * wz) / push;
      // Close enough to the top to pull up.
      const reach = topUnder(s, toy.x - wx * (RADIUS + 0.25), toy.z - wz * (RADIUS + 0.25), toy.y + 1.9, toy.y + 0.1);
      const slow = toy.vy < 5;
      if (into > 0.3 && reach > -Infinity && reach < toy.y + 1.35 && slow && !s.bounce) {
        return climb(toy, wall, wx, wz, reach, mx / push, mz / push, speed);
      }
      // Enough of it beside both the feet and the head to run along.
      const tall = overlap(s, toy.x, toy.y + 0.35, toy.z, RADIUS + 0.08) > 0 &&
        overlap(s, toy.x, toy.y + 1.3, toy.z, RADIUS + 0.08) > 0;
      if (tall && reach === -Infinity && toy.st !== ST.WALL) {
        const vt = Math.hypot(toy.vx, toy.vz);
        const along = (mx * toy.vx + mz * toy.vz) / (push * (vt || 1));
        if (vt > 5 && along > 0.35 && into < 0.93 && wall !== toy.tired && !s.m) {
          toy.wall = wall;
          toy.wx = wx;
          toy.wz = wz;
          toy.lost = 0;
          toy.vy = Math.max(3.4, Math.min(toy.vy, 7));
          enter(toy, ST.WALL);
          toy.ev |= EV.WALL;
        } else if (into > 0.45 && toy.vy < 1 && toy.st !== ST.CLING) {
          toy.wall = wall;
          toy.wx = wx;
          toy.wz = wz;
          toy.lost = 0;
          enter(toy, ST.CLING);
        }
      }
    }
    if (toy.st === ST.WALL || toy.st === ST.CLING) {
      if (wall === toy.wall) {
        toy.lost = 0;
        toy.wx = wx;
        toy.wz = wz;
      } else if ((toy.lost += DT) > 0.07) {
        toy.tired = toy.wall;
        toy.wall = -1;
        toy.air = 0; // a moment to still jump off the end of it
        enter(toy, ST.AIR);
      }
    }
  }

  // The ground.
  const was = toy.on;
  if (toy.vy <= 0.01 || was >= 0) {
    // With its body caught on an edge its feet hang lower than that, and it should stand up.
    const y0 = Math.max(from, toy.y) + (was >= 0 ? STEP : held ? 0.45 : 0.28);
    const y1 = toy.y - (was >= 0 ? 0.34 : 0.02);
    let best = -Infinity, found = -1, ux = 0, uy = 1, uz = 0;
    for (const s of toy.near) {
      if (s.soft || (s.hurt && !s.deck)) continue;
      if (s.m && s.m.k === BLINK && !present(s, t1)) continue;
      let h = topUnder(s, toy.x, toy.z, y0, y1);
      let a = U[0], b = U[1], c = U[2];
      if (h === -Infinity) {
        for (let i = 0; i < 4; i += 1) {
          const e = topUnder(
            s, toy.x + (i === 0 ? RING : i === 1 ? -RING : 0), toy.z + (i === 2 ? RING : i === 3 ? -RING : 0), y0, y1,
          );
          if (e > h) {
            h = e;
            a = U[0];
            b = U[1];
            c = U[2];
          }
        }
      }
      if (h > best) {
        best = h;
        found = s.id;
        ux = a;
        uy = b;
        uz = c;
      }
    }
    if (found >= 0) {
      const s = solids[found];
      const impact = -toy.vy;
      if (Math.abs(s.leg - toy.leg) > 2 && toy.leg >= 0) return gone(toy);
      toy.leg = s.leg;
      toy.y = best;
      toy.ux = ux;
      toy.uy = uy;
      toy.uz = uz;
      toy.air = 0;
      toy.springs = toy.dives = 1;
      toy.tired = -1;
      if (was !== found) toy.ev |= EV.STEP_ON;
      if (s.bounce) {
        toy.on = -1;
        toy.vy = s.bounce;
        toy.held = true;
        toy.air = 9;
        enter(toy, ST.AIR);
        toy.last = found;
        toy.ev |= EV.BOUNCE;
      } else if (s.launch) {
        toy.on = -1;
        toy.x += (s.P[0] - toy.x) * 0.6;
        toy.z += (s.P[2] - toy.z) * 0.6;
        [toy.vx, toy.vy, toy.vz] = s.launch.v;
        toy.fast = s.launch.T;
        toy.yaw = Math.atan2(toy.vx, toy.vz);
        toy.last = found;
        enter(toy, ST.FLY);
        toy.ev |= EV.FLY;
      } else {
        if (was < 0) {
          const v = velocityAt(s, toy.x, toy.y, toy.z, t1);
          toy.vx -= v[0];
          toy.vz -= v[2];
          toy.hit = impact;
          toy.ev |= EV.LAND;
          if (toy.st === ST.DIVE) {
            enter(toy, ST.SLIDE);
            toy.cool = 0.35;
          } else if (toy.st !== ST.HIT && toy.st !== ST.WIN) enter(toy, ST.RUN);
        }
        toy.vy = 0;
        toy.on = found;
        toy.last = found;
        if (s.boost && toy.st !== ST.HIT) {
          if (toy.fast < 0.3) toy.ev |= EV.BOOST;
          toy.vx = s.boost[0];
          toy.vz = s.boost[1];
          toy.fast = 0.75;
        }
      }
    } else if (was >= 0) {
      leaveGround(toy, gx, gy, gz);
      toy.vy = Math.min(toy.vy, 4);
      if (toy.st !== ST.HIT && toy.st !== ST.SLIDE && toy.st !== ST.WIN) enter(toy, ST.AIR);
      if (toy.st === ST.SLIDE) enter(toy, ST.AIR);
      toy.air = 0;
    }
  }
  if (toy.on < 0) toy.air += DT;

  if (toy.on < 0 && toy.offRail <= 0 && toy.vy < 3 && toy.st !== ST.HIT && toy.st !== ST.FLY) {
    for (let i = 0; i < course.rails.length; i += 1) {
      const at = railNear(course.rails[i], toy.x, toy.y, toy.z);
      if (at < 0 || at > course.rails[i].len[course.rails[i].len.length - 1] - 1) continue;
      railAt(course.rails[i], at);
      toy.rail = i;
      toy.at = at;
      toy.rv = Math.max(11, Math.min(18, toy.vx * D[0] + toy.vz * D[2]));
      toy.wall = -1;
      toy.leg = course.rails[i].leg;
      enter(toy, ST.RAIL);
      toy.ev |= EV.RAIL;
      break;
    }
  }

  for (let i = 0; i < course.keys.length; i += 1) {
    const k = course.keys[i];
    if (toy.keys & (1 << i)) continue;
    if (Math.abs(toy.x - k[0]) < 1.3 && Math.abs(toy.z - k[2]) < 1.3 && Math.abs(toy.y + 0.7 - k[1]) < 1.6) {
      toy.keys |= 1 << i;
      toy.over = 3.2;
      toy.ev |= EV.KEY;
    }
  }

  // The next landing, or one a little further on for whoever flew over it.
  if (toy.on >= 0) {
    const last = course.checks.length - 1;
    for (let i = Math.min(last, toy.cp + 3); i > toy.cp; i -= 1) {
      const c = course.checks[i];
      const dx = toy.x - c.x, dz = toy.z - c.z;
      if (dx * dx + dz * dz > c.r * c.r || Math.abs(toy.y - c.y) > 2.5) continue;
      toy.cp = i;
      if (i === last) {
        toy.done = true;
        toy.ev |= EV.FINISH;
        enter(toy, ST.WIN);
      } else toy.ev |= EV.CHECK;
      break;
    }
  }

  if (toy.y < floorAt(course, toy.leg)) gone(toy);
}

// Below this there is nothing left to land on in this part of the course.
const floorAt = (course, leg) => course.floors[Math.max(0, Math.min(course.floors.length - 1, leg))];

// How far along the course a place is, in units of its length, looking only between the
// last checkpoint reached and the next one.
export function progressAt(course, x, y, z, cp) {
  const { spine, checks } = course;
  const a = checks[cp].node;
  const b = cp + 1 < checks.length ? checks[cp + 1].node : a;
  if (a === b) return checks[cp].d;
  let best = Infinity, at = checks[cp].d;
  for (let i = a; i < b; i += 1) {
    const p = spine[i], q = spine[i + 1];
    const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2];
    const L2 = ux * ux + uy * uy + uz * uz || 1e-6;
    const u = Math.max(0, Math.min(1, ((x - p[0]) * ux + (y - p[1]) * uy + (z - p[2]) * uz) / L2));
    const ex = x - p[0] - ux * u, ey = y - p[1] - uy * u, ez = z - p[2] - uz * u;
    const d2 = ex * ex + ey * ey * 0.5 + ez * ez;
    if (d2 < best) {
      best = d2;
      at = p[3] + (q[3] - p[3]) * u;
    }
  }
  return at;
}
