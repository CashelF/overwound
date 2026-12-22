// Somebody in the race. Your own toy is run here, by the same rules the server's robots go
// by; everybody else's is drawn from what the server says, a moment behind.

import { DT, EV, ST, makeToy, placeToy, pose, progressAt, step } from "./rules/physics.js";
import { Puppet } from "./toys/toys.js";

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const around = (d) => {
  d %= TAU;
  return d > Math.PI ? d - TAU : d < -Math.PI ? d + TAU : d;
};

const spot = [0, 0, 0];

export class Racer {
  // `scene` is where its puppet goes, and `happen` is told whatever happens to it.
  constructor(info, scene, paint, happen) {
    const { id, name, toy, paint: colour, spot: place, robot, wins } = info;
    Object.assign(this, { id, name, kind: toy, paint: colour, spot: place, robot, wins, scene, happen });
    this.puppet = new Puppet(toy, colour, paint);
    scene.add(this.puppet.mesh);
    this.o = {
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: 0,
      st: ST.RUN,
      tt: 0,
      ev: 0,
      on: -1,
      hit: 6,
      over: 0,
      ux: 0,
      uy: 1,
      uz: 0,
      wx: 0,
      wz: 0,
    };
    this.samples = [];
    this.far = 0;
    this.squeaked = 0;
  }

  // On the line for a new round.
  line(course) {
    this.course = course;
    this.samples = [];
    this.far = this.time = 0;
    this.toy = makeToy();
    placeToy(this.toy, course, 0, this.spot);
    this.tick = null;
    this.was = { ...this.toy };
    this.told = this.sum = 0;
    this.seen = false;
    Object.assign(this.o, {
      x: this.toy.x,
      y: this.toy.y - 0.05,
      z: this.toy.z,
      yaw: this.toy.yaw,
      vx: 0,
      vy: 0,
      vz: 0,
      st: ST.RUN,
      tt: 0,
      ev: 0,
      on: -1,
      over: 0,
      ux: 0,
      uy: 1,
      uz: 0,
    });
  }

  // ---- your own ---------------------------------------------------------------------------

  // Runs every tick that is due by time t. `ask` gives the input for each.
  run(t, ask) {
    const { toy, course } = this, due = Math.floor(t / DT);
    if (this.tick === null) this.tick = due;
    if (due - this.tick > 40) {
      // The page was asleep. The machines have moved on, so it is put back on firm ground.
      if (toy.st !== ST.RUN || toy.on < 0 || course.solids[toy.on].m) placeToy(toy, course, toy.cp, this.spot);
      this.tick = due - 1;
    }
    this.o.ev = 0;
    while (this.tick < due) {
      const w = this.was;
      w.x = toy.x;
      w.y = toy.y;
      w.z = toy.z;
      w.yaw = toy.yaw;
      const inp = ask(toy, this.tick);
      step(toy, inp, course, this.tick);
      inp.press = inp.dive = false;
      this.tick += 1;
      if (toy.ev & EV.BACK) {
        w.x = toy.x;
        w.y = toy.y;
        w.z = toy.z;
        w.yaw = toy.yaw;
      }
      this.sum |= toy.ev;
      this.o.ev |= toy.ev;
      if (toy.ev) this.happen(this, toy.ev, toy, toy.last);
    }
    this.far = toy.done ? 1 : progressAt(course, toy.x, toy.y, toy.z, toy.cp) / course.length;
  }

  // Between the last two ticks.
  blend(t) {
    const { o, toy, was } = this, u = clamp(t / DT - Math.floor(t / DT), 0, 1);
    o.x = was.x + (toy.x - was.x) * u;
    o.y = was.y + (toy.y - was.y) * u;
    o.z = was.z + (toy.z - was.z) * u;
    o.yaw = was.yaw + around(toy.yaw - was.yaw) * u;
    for (const k of ["vx", "vy", "vz", "st", "tt", "hit", "over", "on", "ux", "uy", "uz", "wx", "wz"]) o[k] = toy[k];
  }

  // What to tell the server: where it is, and what has happened since the last time.
  report() {
    const { toy: t, sum } = this, r = (v) => Math.round(v * 100) / 100;
    this.sum = 0;
    return [this.tick, r(t.x), r(t.y), r(t.z), r(around(t.yaw)), r(t.vx), r(t.vy), r(t.vz), t.st, t.on, t.cp, sum];
  }

  // ---- the others -------------------------------------------------------------------------

  hear([n, x, y, z, yaw, vx, vy, vz, st, on, cp, ev, far]) {
    this.far = far / 1000;
    const last = this.samples[this.samples.length - 1];
    if (last && n <= last.n) {
      last.ev |= ev;
      return;
    }
    const s = { n, x, y, z, yaw, vx, vy, vz, st, on, cp, ev, q: null, told: false };
    const solid = this.course.solids[on];
    if (solid && solid.m) {
      // On something that moves, what counts is where on it.
      pose(solid, n * DT);
      const { P, M } = solid, dx = x - P[0], dy = y - P[1], dz = z - P[2];
      s.q = [dx * M[0] + dy * M[1] + dz * M[2], dx * M[3] + dy * M[4] + dz * M[5], dx * M[6] + dy * M[7] + dz * M[8]];
    }
    this.samples.push(s);
    if (this.samples.length > 40) this.samples.shift();
  }

  // Where the place in a sample has got to by time t.
  now(s, t) {
    if (!s.q) {
      spot[0] = s.x;
      spot[1] = s.y;
      spot[2] = s.z;
      return spot;
    }
    const solid = this.course.solids[s.on];
    pose(solid, t);
    const { P, M } = solid, [a, b, c] = s.q;
    for (let i = 0; i < 3; i += 1) spot[i] = P[i] + M[i] * a + M[3 + i] * b + M[6 + i] * c;
    return spot;
  }

  // Draws it as it was `lag` seconds ago, on machines that are where they are now.
  follow(t, lag, dt) {
    const { samples, o } = this, n = (t - lag) / DT;
    o.ev = 0;
    if (!samples.length) return;
    while (samples.length > 1 && samples[1].n <= n) {
      if (!samples[1].told) o.ev |= samples[1].ev;
      samples.shift();
    }
    const a = samples[0], b = samples[1], st = o.st;
    if (!a.told) {
      a.told = true;
      o.ev |= a.ev;
    }
    let [x, y, z] = this.now(a, t);
    if (b && n > a.n) {
      const u = clamp((n - a.n) / (b.n - a.n), 0, 1);
      if (u > 0.45 && !b.told) {
        b.told = true;
        o.ev |= b.ev;
      }
      const jumped = b.ev & EV.BACK || Math.abs(b.x - a.x) + Math.abs(b.y - a.y) + Math.abs(b.z - a.z) > 14;
      const s = jumped ? (b.told ? b : a) : u < 0.5 ? a : b;
      if (jumped) [x, y, z] = this.now(s, t);
      else {
        const [bx, by, bz] = this.now(b, t);
        const h = (b.n - a.n) * DT;
        if (!a.q && !b.q && a.on < 0 && b.on < 0 && h < 0.25) {
          // Through the air on a curve that leaves and arrives at the right speed.
          const u2 = u * u,
            u3 = u2 * u,
            p = 2 * u3 - 3 * u2 + 1,
            q = (u3 - 2 * u2 + u) * h,
            r = 3 * u2 - 2 * u3,
            w = (u3 - u2) * h;
          x = p * x + q * a.vx + r * bx + w * b.vx;
          y = p * y + q * a.vy + r * by + w * b.vy;
          z = p * z + q * a.vz + r * bz + w * b.vz;
        } else {
          x += (bx - x) * u;
          y += (by - y) * u;
          z += (bz - z) * u;
        }
      }
      o.yaw = a.yaw + around(b.yaw - a.yaw) * (jumped ? (b.told ? 1 : 0) : u);
      o.vx = a.vx + (b.vx - a.vx) * u;
      o.vy = a.vy + (b.vy - a.vy) * u;
      o.vz = a.vz + (b.vz - a.vz) * u;
      o.st = s.st;
      o.on = s.on;
    } else if (n > a.n) {
      // Nothing newer has arrived: carry on the same way for a moment.
      const h = Math.min((n - a.n) * DT, 0.22);
      if (a.st !== ST.GONE && a.st !== ST.WIN) {
        x += a.vx * h;
        z += a.vz * h;
        if (a.on < 0) y += a.vy * h - 16 * h * h;
      }
      o.yaw = a.yaw;
      o.vx = a.vx;
      o.vy = a.vy;
      o.vz = a.vz;
      o.st = a.st;
      o.on = a.on;
    }
    o.x = x;
    o.y = y;
    o.z = z;
    o.tt = o.st === st ? o.tt + dt : 0;
    o.hit = 9;
    if (o.ev) this.happen(this, o.ev, o, o.on);
  }

  // ---- both -------------------------------------------------------------------------------

  // Stands somewhere, for the photographs.
  stand(x, y, z, yaw, st, dt, vy = 0, ev = 0) {
    const { o } = this;
    o.tt = o.st === st ? o.tt + dt : 0;
    Object.assign(o, { x, y, z, yaw, st, vx: 0, vy, vz: 0, ev, over: 0, on: -1, ux: 0, uy: 1, uz: 0 });
  }

  draw(dt, beat) {
    this.puppet.update(dt, this.o, beat);
  }

  gone() {
    this.scene.remove(this.puppet.mesh);
    this.puppet.dispose();
  }
}
