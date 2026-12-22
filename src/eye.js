// Where the camera is. It keeps behind the toy and looks the way the course goes, so that a
// player who only ever holds "forward" still sees where to jump next.

import { ST, progressAt } from "./rules/physics.js";

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (u) => u * u * (3 - 2 * u);
const around = (d) => {
  d %= TAU;
  return d > Math.PI ? d - TAU : d < -Math.PI ? d + TAU : d;
};

const toward = (rate, dt) => 1 - Math.exp(-rate * dt);

// A point on the line through the course, d along it.
const S = [0, 0, 0];
export function along(course, d) {
  const { spine } = course;
  let lo = 0, hi = spine.length - 2;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (spine[mid][3] <= d) lo = mid;
    else hi = mid - 1;
  }
  const a = spine[lo], b = spine[lo + 1], u = clamp((d - a[3]) / (b[3] - a[3] || 1), 0, 1);
  for (let i = 0; i < 3; i += 1) S[i] = a[i] + (b[i] - a[i]) * u;
  return S;
}

export class Eye {
  constructor(camera) {
    this.camera = camera;
    this.shake = 0;
    this.begin({ yaw: 0 }, { x: 0, y: 0, z: 0 });
  }

  // Behind a toy that has just been put down somewhere.
  begin(toy, p) {
    this.yaw = this.want = this.steer = toy.yaw;
    this.spin = 0;
    this.lookX = this.lookY = 0;
    this.x = p.x;
    this.y = p.y;
    this.z = p.z;
    this.pitch = 0.44;
    this.wide = 0;
    this.stick = 0;
    this.idle = 0;
    this.line = p.y;
    this.down = 0;
    this.low = [p.x, p.y, p.z];
  }

  // The way on from here.
  way(course, toy, p, dt) {
    const d = progressAt(course, p.x, p.y, p.z, toy.cp), next = course.checks[toy.cp + 1];
    // It does not look round a corner until the toy is nearly there.
    const most = next ? next.d + Math.max(0, 9 - (next.d - d) * 1.25) : Infinity;
    let sx = 0, sz = 0;
    // From between the toy and the middle of the course, so that running down one side of it
    // does not turn the view.
    const here = along(course, d), x = here[0] * 0.65 + p.x * 0.35, z = here[2] * 0.65 + p.z * 0.35;
    const set = toy.cp ? 1 : clamp(d / 8, 0.1, 1); // straight ahead on the starting line
    for (const [far, k] of [[5, 0.5 * set], [9, set], [14, 0.8 * set]]) {
      const q = along(course, Math.min(d + far, most, course.length));
      const dx = q[0] - x, dz = q[2] - z, l = Math.hypot(dx, dz);
      if (l > 1) {
        sx += (dx / l) * k;
        sz += (dz / l) * k;
      }
    }
    // Where the whole stretch to the next landing is going counts for more, if it is a
    // straight one, so that a path which wanders from side to side does not wag the view.
    if (next) {
      const from = course.checks[toy.cp], cx = next.x - from.x, cz = next.z - from.z, l = Math.hypot(cx, cz) || 1;
      const keeps = (cx * Math.sin(next.yaw) + cz * Math.cos(next.yaw)) / l,
        short = Math.hypot(l, next.y - from.y) / (next.d - from.d);
      const k = 4 * clamp((keeps - 0.75) / 0.2, 0, 1) * clamp((short - 0.4) / 0.15, 0, 1) *
        clamp((next.d - d) / 9, 0, 1);
      sx += (cx / l) * k;
      sz += (cz / l) * k;
    }
    if (Math.hypot(sx, sz) > 0.6) this.want = Math.atan2(sx, sz);
    const y0 = this.line = along(course, d)[1], y1 = along(course, Math.min(d + 15, course.length))[1];
    this.slope = (this.slope || 0) + (clamp((y1 - y0) / 15, -0.7, 0.7) - (this.slope || 0)) * toward(1.6, dt);
  }

  chase(dt, toy, p, course, controls) {
    const { camera } = this;
    const tall = camera.aspect < 0.8;
    if (dt > 0 && toy.st !== ST.GONE) this.way(course, toy, p, dt);
    // Looking round by hand, which wears off once the toy gets going again.
    this.lookX -= controls.lookX;
    this.lookY = clamp(this.lookY + controls.lookY, -0.42, 0.75);
    if (controls.lookX || controls.lookY || controls.drag.id !== null) this.idle = 0;
    else this.idle += dt;
    controls.lookX = controls.lookY = 0;
    const moving = Math.hypot(controls.x, controls.y) > 0.3;
    if (this.idle > 0.5 && moving) {
      const k = 1 - toward(2.4, dt);
      this.lookX = around(this.lookX) * k;
      this.lookY *= k;
    }

    // A spring with no bounce in it, slower off the ground so that a jump goes where it was aimed.
    const air = toy.on < 0 && toy.st !== ST.RAIL;
    const w = air ? 4.6 : 6.2, off = around(this.want - this.yaw);
    this.spin += (off * w * w - this.spin * 2 * w) * dt;
    this.spin = clamp(this.spin, -4.2, 4.2);
    this.yaw = around(this.yaw + this.spin * dt);
    // Which way "forward" is. It holds still in the air unless the stick is moved.
    const push = Math.atan2(controls.x, controls.y), real = this.yaw + this.lookX;
    if (!air || !moving || Math.abs(around(push - this.stick)) > 0.5) {
      this.steer += around(real - this.steer) * toward(air ? 7 : 13, dt);
      this.stick = push;
    } else this.steer += around(real - this.steer) * toward(0.9, dt);

    // Height follows the ground more than the jump. Nobody lands again from this far below the
    // course, so whoever is there is watched from above, all the way down.
    const drop = p.y - this.y, lost = toy.st === ST.GONE || (toy.on < 0 && p.y < this.line - 2.8);
    this.down += ((lost ? 1 : 0) - this.down) * toward(lost ? 5 : 7, dt);
    if (lost) this.low = [p.x, p.y, p.z];
    else {
      this.y += drop * toward(!air ? 7 : drop < -1.2 ? 9 : drop > 2.6 ? 6 : 1.6, dt);
      this.x += (p.x - this.x) * toward(16, dt);
      this.z += (p.z - this.z) * toward(16, dt);
    }
    if (Math.hypot(p.x - this.x, p.z - this.z) > 14) {
      this.x += (p.x - this.x) * toward(9, dt);
      this.z += (p.z - this.z) * toward(9, dt);
    }

    const quick = toy.over > 0 ? 1 : toy.st === ST.FLY || toy.st === ST.RAIL ? 0.8 : toy.fast > 0.1 ? 0.55 : 0;
    this.wide += (quick - this.wide) * toward(quick > this.wide ? 6 : 2.4, dt);
    const pitch = clamp(0.4 - this.slope * 0.5 + (tall ? 0.05 : 0), 0.1, 0.72) + this.lookY;
    this.pitch += (pitch - this.pitch) * toward(this.lookY ? 14 : 2.2, dt);
    const far = (tall ? 11.6 : 8.5) + this.wide * 0.9, yaw = this.yaw + this.lookX;
    const c = Math.cos(this.pitch), sn = Math.sin(yaw), cs = Math.cos(yaw);
    camera.position.set(this.x - sn * c * far, this.y + 1.5 + Math.sin(this.pitch) * far, this.z - cs * c * far);
    const [x, y, z] = this.low, k = this.down, X = this.x + sn * 2.6, Y = this.y + 1.55, Z = this.z + cs * 2.6;
    this.aim(X + (x - X) * k, Y + (y - Y) * k, Z + (z - Z) * k, (tall ? 70 : 57) + this.wide * 9, dt);
    this.dist = far;
  }

  // Backwards along the whole course, from the bell to the starting line, as u goes from 0 to 1.
  fly(u, toy, p, course) {
    const { camera } = this, n = 22, k = ease(clamp(u, 0, 1));
    const L = course.length;
    const at = (d) => {
      // The course with its corners cut, so that the camera glides.
      let x = 0, y = 0, z = 0;
      for (let i = -3; i <= 3; i += 1) {
        const q = along(course, clamp(d + i * n * 0.5, 0, L));
        x += q[0];
        y += q[1];
        z += q[2];
      }
      return [x / 7, y / 7, z / 7];
    };
    const d = L * (1 - k), a = at(d - 13), b = at(Math.min(L, d + 17));
    const up = 7 + 6 * Math.sin(Math.min(1, k * 1.05) * Math.PI);
    // The last of it turns into the view from behind the toy.
    const m = ease(clamp((u - 0.72) / 0.28, 0, 1)), tall = camera.aspect < 0.8;
    this.begin(toy, p);
    const far = tall ? 11.6 : 8.5, sn = Math.sin(toy.yaw), cs = Math.cos(toy.yaw), c = Math.cos(this.pitch);
    const X = [p.x - sn * c * far, p.y + 1.5 + Math.sin(this.pitch) * far, p.z - cs * c * far],
      Y = [p.x + sn * 2.6, p.y + 1.55, p.z + cs * 2.6];
    camera.position.set(a[0] + (X[0] - a[0]) * m, a[1] + up + (X[1] - a[1] - up) * m, a[2] + (X[2] - a[2]) * m);
    this.aim(
      b[0] + (Y[0] - b[0]) * m, b[1] + 1 + (Y[1] - b[1] - 1) * m, b[2] + (Y[2] - b[2]) * m,
      (tall ? 70 : 57) + 6 * (1 - m), 0,
    );
    this.dist = Math.hypot(b[0] - a[0], b[1] - a[1] - up, b[2] - a[2]) * (1 - m) + far * m;
  }

  // Round somebody who has won.
  circle(t, p, far = 6.4, up = 2.2) {
    const { camera } = this, a = this.yaw + Math.PI + Math.sin(t * 0.5) * 0.9 + t * 0.25;
    camera.position.set(p.x + Math.sin(a) * far, p.y + up, p.z + Math.cos(a) * far);
    this.aim(p.x, p.y + 0.95, p.z, 46, 0);
    this.dist = far;
  }

  aim(x, y, z, fov, dt) {
    const { camera } = this;
    if (this.shake > 0.001) {
      const s = this.shake * this.shake * 0.5, t = performance.now() / 1000;
      camera.position.x += Math.sin(t * 71) * s;
      camera.position.y += Math.sin(t * 83 + 1) * s;
      camera.position.z += Math.sin(t * 67 + 2) * s;
      this.shake = Math.max(0, this.shake - dt * 2.4);
    }
    camera.lookAt(x, y, z);
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
  }
}
