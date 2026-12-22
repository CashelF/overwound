// A driver for the robots. It looks before it leaps: every move is first tried in its head
// with the real physics, and only made if it comes off. tools/verify.js uses the same driver
// to prove that a map can be finished, and the room server uses it to race.

import { DT, EV, ST, step, pose, present, BLINK } from "./physics.js";

const DELAYS = [0, 5, 10, 16, 22, 29, 37, 47];
const LOOK = 130;

const copy = (toy) => ({ ...toy, near: toy.near });
const still = { mx: 0, mz: 0, jump: false, press: false, dive: false };

// Where a node is at time t, on one of the solids it allows.
const spot = [0, 0, 0];
function place(course, node, id, t) {
  if (node.free && id >= 0) {
    const s = course.solids[id];
    pose(s, t);
    spot[0] = s.P[0];
    spot[1] = s.P[1] + s.hy;
    spot[2] = s.P[2];
  } else {
    spot[0] = node.p[0];
    spot[1] = node.p[1];
    spot[2] = node.p[2];
  }
  return spot;
}

export class Pilot {
  // `pace` is how fast it runs when it has the choice, `clumsy` how often it does not look.
  constructor(course, { pace = 1, tries = DELAYS.length, clumsy = 0, rand = Math.random } = {}) {
    this.course = course;
    this.pace = pace;
    this.tries = tries;
    this.clumsy = clumsy;
    this.rand = rand;
    this.i = 0;
    this.plan = null;
    this.next = 0;
    this.waited = 0;
    this.turn = 0;
    this.sims = 0;
    this.pause = 0; // stays where it is until this tick
  }

  // The input for tick n.
  think(toy, n) {
    const { course } = this;
    const { nodes, checks } = course;
    if (toy.st === ST.GONE || toy.st === ST.FLAT) {
      this.plan = null;
      this.i = checks[toy.cp].node;
      this.next = n + 20;
      return still;
    }
    if (toy.done || toy.st === ST.WIN) return still;
    if (n < 0) return still;
    this.arrive(toy);
    const node = nodes[this.i + 1];
    if (!node) return still;
    if (toy.st === ST.RAIL) return this.ride(toy, n);
    if (toy.st === ST.FLY || toy.st === ST.HIT || toy.st === ST.CLIMB) return still;
    if (!this.plan && n >= this.next && n >= this.pause) {
      this.plan = this.guess(toy, n, node) || this.search(toy, n, node);
      if (!this.plan) {
        this.next = n + (toy.on >= 0 ? 6 : 3);
        this.waited += 1;
        if (this.waited % 8 === 0) this.look(toy);
      } else this.waited = 0;
    }
    if (!this.plan && node.how === "offrail" && toy.on < 0) {
      return this.along(toy, course.rails.find((r) => r.leg === node.leg - 1) || course.rails[0], true);
    }
    if (this.plan) {
      const inp = this.drive(this.plan, toy, n, node);
      if (this.plan.k > (this.plan.kind === "wall" ? 360 : LOOK + 20)) this.plan = null;
      return inp;
    }
    return this.hold(toy, n);
  }

  // Have we got to the next node?
  arrive(toy) {
    const { nodes } = this.course;
    for (;;) {
      const node = nodes[this.i + 1];
      if (!node || !this.reached(toy, node)) return;
      this.i += 1;
      this.plan = null;
      this.next = 0;
      this.waited = 0;
      this.bold = this.clumsy > 0 && this.rand() < this.clumsy;
    }
  }

  // Nothing works from here. Perhaps it has been knocked back to somewhere it had left.
  look(toy) {
    const { nodes } = this.course;
    if (toy.on < 0 || nodes[this.i].on.includes(toy.on)) return;
    for (let j = this.i - 1; j >= 0; j -= 1)
      if (nodes[j].on.includes(toy.on)) {
        this.i = j;
        return;
      }
  }

  // Now and then it just goes for it, like anybody.
  guess(toy, n, node) {
    if (!this.bold || toy.on < 0 || node.how !== "hop") return null;
    this.bold = false;
    const ids = node.free ? node.on : [node.on.length ? node.on[0] : -1];
    let id = ids[0], best = Infinity;
    for (const each of ids) {
      const p = place(this.course, node, each, (n + 30) * DT);
      const far = Math.hypot(p[0] - toy.x, p[1] - toy.y, p[2] - toy.z);
      if (far < best) {
        best = far;
        id = each;
      }
    }
    return { kind: "go", id, k: 0, delay: DELAYS[Math.floor(this.rand() * 5)], second: 999, dive: 999, pace: 1 };
  }

  reached(toy, node) {
    if (node.how === "rail") return toy.st === ST.RAIL && toy.rail === node.rail;
    if (node.how === "pass") return toy.st === ST.RAIL;
    if (node.how === "launch") return toy.st === ST.FLY && node.on.includes(toy.last);
    if (node.how === "lift") return toy.y > node.top && toy.on < 0;
    if (toy.on < 0) {
      // A drum throws you off again in the same tick.
      return Boolean(toy.ev & EV.BOUNCE) && node.on.includes(toy.last);
    }
    if (!node.on.includes(toy.on)) return false;
    if (node.free && this.course.solids[toy.on].m) return true;
    const x = toy.x - node.p[0], z = toy.z - node.p[2];
    const r = node.how === "walk" || !node.free ? node.r : 9;
    return x * x + z * z < r * r;
  }

  // Tries moves until one works.
  search(toy, n, node) {
    const { course } = this;
    const t = n * DT;
    const ids = node.free ? node.on : [node.on.length ? node.on[0] : -1];
    if (node.how === "wall") {
      for (const leave of [0.62, 0.78, 0.5, 0.9]) {
        for (const delay of DELAYS) {
          for (const second of [0, 12, 22]) {
            const plan = { kind: "wall", id: ids[0], k: 0, delay, second, leave, w: 0, off: 0 };
            if (this.works(plan, toy, n, node)) return { ...plan, k: 0, w: 0, off: 0 };
          }
        }
      }
      return null;
    }
    const near = [];
    for (const id of ids) {
      const p = place(course, node, id, t + 0.5);
      const far = Math.hypot(p[0] - toy.x, p[2] - toy.z);
      if (node.how === "walk" || (far < 15 && p[1] - toy.y < 3.6 && p[1] - toy.y > -9)) near.push([far, id]);
    }
    near.sort((a, b) => a[0] - b[0]);
    const count = this.tries;
    this.turn += 1;
    // If strolling will not get it there, it runs.
    const pace = this.waited > 2 ? 1 : this.pace;
    for (const [, id] of near.slice(0, 3)) {
      const go = { kind: "go", id, k: 0, delay: 999, second: 999, dive: 999, pace };
      if (this.works({ ...go }, toy, n, node)) return go;
      if (node.how === "launch" && toy.on < 0) continue;
      for (let j = 0; j < count; j += 1) {
        const delay = DELAYS[count < DELAYS.length ? (this.turn * count + j) % DELAYS.length : j];
        for (const [second, dive] of [[999, 999], [20, 999], [26, 999], [24, 44]]) {
          if (toy.on < 0 && second === 999) continue;
          const plan = toy.on < 0
            ? { kind: "go", id, k: 0, delay: 999, second: delay, dive: dive === 999 ? 999 : delay + 18, pace }
            : {
              kind: "go",
              id,
              k: 0,
              delay,
              second: second === 999 ? 999 : delay + second,
              dive: dive === 999 ? 999 : delay + dive,
              pace,
            };
          if (this.works({ ...plan }, toy, n, node)) return plan;
        }
      }
    }
    return null;
  }

  // Runs a plan in a copy of the world.
  works(plan, from, n, node) {
    const { course } = this;
    const toy = copy(from);
    this.sims += 1;
    let landed = 0;
    const look = node.how === "wall" ? 340 : LOOK;
    for (let k = 0; k < look; k += 1) {
      const inp = landed ? this.hold(toy, n + k, node) : this.drive(plan, toy, n + k, node);
      step(toy, inp, course, n + k);
      if (toy.ev & (EV.HIT | EV.GONE | EV.FLAT)) return false;
      if (landed) {
        if (toy.on < 0 && node.how !== "bounce") return false;
        // A dive ends in a slide, which has to end before the edge does.
        if (k - landed > 9 && toy.st !== ST.SLIDE) return true;
        continue;
      }
      if (this.reached(toy, node)) {
        if (toy.on < 0 || node.on.length === 0 || node.dash) return true;
        const s = course.solids[toy.on];
        if (s.bounce || s.launch) return true;
        landed = k;
      }
      // Fallen too far to still make it.
      const p = place(course, node, plan.id, (n + k) * DT);
      if (
        toy.on < 0 && toy.y < p[1] - 2.4 && toy.vy < 0 && node.how !== "bounce" && node.how !== "offrail" &&
        toy.springs === 0
      ) return false;
      if (toy.done) return true;
    }
    return false;
  }

  // Carries out a plan for one tick.
  drive(plan, toy, n, node) {
    const { course } = this;
    const k = plan.k;
    plan.k += 1;
    const t = n * DT;
    if (plan.kind === "wall") return this.runWall(plan, toy, k, node);
    let p = place(course, node, plan.id, t);
    let dx = p[0] - toy.x, dz = p[2] - toy.z;
    const eta = Math.min(1.1, Math.hypot(dx, dz) / 9);
    p = place(course, node, plan.id, t + eta);
    dx = p[0] - toy.x;
    dz = p[2] - toy.z;
    const far = Math.hypot(dx, dz) || 1e-6;
    let fast = Math.min(1, Math.sqrt(2 * 26 * far) / 9.2) * plan.pace;
    if (node.how === "walk" && node.r > 0.8) fast = plan.pace;
    const jumping = k >= plan.delay && k < plan.delay + 22;
    const again = k >= plan.second && k < plan.second + 22;
    return {
      mx: (dx / far) * fast,
      mz: (dz / far) * fast,
      jump: jumping || again,
      press: k === plan.delay || k === plan.second,
      dive: k === plan.dive,
    };
  }

  // Along the boards: jump at one, run it, kick off to the next.
  runWall(plan, toy, k, node) {
    const { dir, walls } = node;
    const w = walls[plan.w];
    let mx, mz, press = false;
    if (w) {
      const len = Math.hypot(w.b[0] - w.a[0], w.b[2] - w.a[2]);
      const along = (toy.x - w.a[0]) * dir[0] + (toy.z - w.a[2]) * dir[2];
      if (toy.st === ST.WALL && toy.wall === w.id) {
        mx = dir[0] - w.n[0] * 0.15;
        mz = dir[2] - w.n[2] * 0.15;
        if (along > len * plan.leave) {
          press = true;
          plan.w += 1;
          plan.off = k;
          mx = dir[0];
          mz = dir[2];
        }
      } else {
        const to = Math.max(along + 2.4, 2);
        mx = w.a[0] + dir[0] * to - toy.x;
        mz = w.a[2] + dir[2] * to - toy.z;
        if (plan.w === 0 && k === plan.delay) press = true;
      }
    } else {
      mx = node.p[0] - toy.x;
      mz = node.p[2] - toy.z;
      if (plan.second && k === plan.off + plan.second) press = true;
    }
    const m = Math.hypot(mx, mz) || 1;
    const slow = w ? 1 : Math.min(1, Math.sqrt(2 * 26 * m) / 9.2);
    return { mx: (mx / m) * slow, mz: (mz / m) * slow, jump: true, press, dive: false };
  }

  // On a wire: watch for beads, and hop them when they are close.
  ride(toy, n) {
    this.plan = null;
    if (toy.safe > 0 || n % 2) return still;
    const { rails } = this.course;
    const look = (press) => {
      const c = copy(toy);
      let back = -1;
      for (let k = 0; k < 80; k += 1) {
        const inp = c.st === ST.RAIL
          ? { ...still, press: press && k === 0, jump: press }
          : this.along(c, rails[toy.rail], press && k < 20);
        step(c, inp, this.course, n + k);
        if (c.ev & (EV.HIT | EV.GONE)) return k;
        if (c.on >= 0) return 999;
        if (k > 6 && press && c.st === ST.RAIL && back < 0) back = k;
        if (back >= 0 && k > back + 8) return 999;
      }
      return c.st === ST.RAIL ? 999 : 0;
    };
    if (look(false) > 30) return still;
    return look(true) === 999 ? { ...still, press: true, jump: true } : still;
  }

  // Off the wire for a moment: back over it, a little way on.
  along(toy, rail, jump) {
    const { pts } = rail;
    let best = Infinity, at = 0;
    for (let i = 0; i < pts.length; i += 1) {
      const d = (pts[i][0] - toy.x) ** 2 + (pts[i][2] - toy.z) ** 2;
      if (d < best) {
        best = d;
        at = i;
      }
    }
    const p = pts[Math.min(pts.length - 1, at + 3)];
    const dx = p[0] - toy.x, dz = p[2] - toy.z;
    const m = Math.hypot(dx, dz) || 1;
    return { mx: dx / m, mz: dz / m, jump, press: false, dive: false };
  }

  // Stay put, wherever put is.
  hold(toy, n, at) {
    const { course } = this;
    const node = at || course.nodes[this.i];
    const id = toy.on >= 0 ? toy.on : node.on.length ? node.on[0] : -1;
    const t = n * DT;
    let p;
    if (toy.on >= 0 && (node.free || !node.on.includes(toy.on))) {
      const s = course.solids[id];
      pose(s, t);
      if (s.m && s.m.k === BLINK && !present(s, t + 0.15)) {
        // It is about to turn over: anything is better than here.
        p = course.nodes[Math.min(course.nodes.length - 1, this.i + 1)].p;
      } else p = s.P;
    } else if (toy.on >= 0) p = node.p;
    else {
      const next = course.nodes[Math.min(course.nodes.length - 1, this.i + 1)];
      p = place(course, next, next.free && next.on.length ? next.on[0] : -1, t);
    }
    const dx = p[0] - toy.x, dz = p[2] - toy.z;
    const far = Math.hypot(dx, dz);
    if (far < 0.25) return still;
    const m = Math.min(1, far * 0.6);
    return { mx: (dx / far) * m, mz: (dz / far) * m, jump: false, press: false, dive: false };
  }
}
