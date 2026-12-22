// The front window: ten toys on a shelf under the name of the game, and the one you have
// picked on the turntable. Also the three blocks that the winners stand on.

import * as THREE from "three";
import { ST } from "../rules/physics.js";
import * as K from "../render/mold.js";
import { PIC, air } from "../render/paint.js";
import { LOOKS, lookOf } from "../rooms/rooms.js";
import { FACTORY, Puppet } from "./toys.js";

const CREAM = 0xfff0d8, RED = 0xd8402f, TEAL = 0x1f8a8f;
const GAP = 1.5;

// Where each toy lives when nobody has picked it: six along the top, and two either side of
// the place where the chosen one stands.
const home = (i) => (i < 6 ? [(i - 2.5) * 1.3, 2.32, -2.35] : [[-3.3, -2.1, 2.1, 3.3][i - 6], 0.12, -2.35]);
const FRONT = [0, 0.2, 1.1], BIG = 1.42;

export class Shop {
  constructor(stage) {
    this.stage = stage;
    this.group = new THREE.Group();
    this.look = LOOKS.bench;
    const L = lookOf(this.look);
    const m = new K.Mold(16384);
    const wide = GAP * 5 + 0.5;
    // The counter, and a cabinet standing on it.
    m.set(K.varnish(0xb87840, 0x8a5228)).at(0, -0.3, 0.6, () => m.box(34, 0.6, 9, { b: 0.08 }));
    m.set(K.varnish(0x7a4424)).at(0, -0.42, 5.2, () => m.box(34, 0.5, 0.3, { b: 0.1 }));
    const wall = K.paintOf(TEAL, { c2: 0x23989c, rough: 0.7, pat: K.STRIPES, scale: 0.62 });
    m.set(wall).at(0, 2.3, -3.35, () => m.box(wide, 4.9, 0.12, { b: 0.02 }));
    m.set(K.varnish(0x8a4f2a));
    for (const k of [1, -1]) m.at(k * (wide / 2 + 0.1), 2.35, -2.55, () => m.box(0.24, 5.1, 1.9, { b: 0.06 }));
    m.at(0, 1.12, -3.28, () => {
      m.set(K.inked(0xf2b02e, CREAM, 0.5)).at(0, 0, 0, () => m.stamp(1.02, PIC.sun, { lift: 0.01, seg: 48 }), {
        rx: Math.PI / 2,
      });
      m.set(K.gold).at(0, 0, 0, () => m.torus(1.05, 0.06, 48, 8), { rx: Math.PI / 2 });
    });
    for (const x of [-1.42, 1.42])
      m.set(K.varnish(0x9a5c32)).at(x, 1.15, -2.5, () => m.box(0.14, 2.2, 1.7, { b: 0.04 }));
    for (const y of [0, 2.2, 4.75]) {
      m.set(K.varnish(0x9a5c32)).at(0, y, -2.5, () => m.box(wide + 0.1, 0.22, 1.8, { b: 0.05 }));
      m.set(K.gold).at(0, y, -1.58, () => m.box(wide, 0.06, 0.05, { b: 0.02 }));
    }
    m.set(K.varnish(0x7a4424)).at(0, 5.0, -2.45, () => m.box(wide + 0.7, 0.34, 2.1, { b: 0.1 }));
    for (let i = 0; i < 10; i += 1) {
      // The upper cards hang from their shelf, and the lower ones lean against theirs.
      const [x, y] = home(i), lean = i > 5;
      m.set(K.inked(CREAM, RED, 0.6)).at(x, lean ? 0.14 : y - 0.12, lean ? -1.44 : -1.55, () => {
        m.box(0.44, 0.3, 0.03, { b: 0.01 });
        m.at(0, 0, 0.012, () => m.print(0.27, 0.27, PIC.number(i + 1)), { rx: Math.PI / 2 });
      }, { rx: lean ? -0.4 : 0 });
    }
    for (let i = 0; i < 17; i += 1) {
      m.off = (i % 8) * 10;
      m.set(K.bulb(0xffd98a, 3.4)).at(((i - 8) / 8) * (wide / 2 + 0.1), 4.98, -1.36, () => m.ball(0.075, 10));
    }
    m.off = 0;
    // Odds and ends along the counter.
    m.at(4.9, 0, 0.4, () => {
      for (let i = 0; i < 3; i += 1)
        m.at(i * 0.06, 0.34 + i * 0.68, 0, () => {
          m.set(K.lacquer([RED, 0xf2b02e, 0x2f62ad][i])).box(0.94, 0.66, 0.94, { b: 0.03 });
          m.set(K.inked([RED, 0xf2b02e, 0x2f62ad][i], CREAM)).at(
            0, 0, 0.475, () => m.stamp(0.26, [PIC.star, PIC.key, PIC.moon][i]), { rx: Math.PI / 2 },
          );
          m.set(K.felt(CREAM)).at(0, 0, 0, () => m.box(0.12, 0.68, 0.96, { b: 0.01 }));
        }, { ry: i * 0.35 - 0.3 });
    });
    m.at(-5.2, 0, 0.2, () => {
      m.set(L.gold).at(0, 0.1, 0, () => m.cyl(0.7, 0.2, 28));
      m.at(0, 0.95, 0, () => m.lathe([[0.62, -0.7], [0.6, -0.3], [0.4, 0.2], [0.14, 0.42], [0.1, 0.6], [0, 0.62]], 28));
    });
    this.group.add(this.cast(m));

    // The turntable.
    const t = new K.Mold(4096);
    t.set(K.brass).at(0, 0.05, 0, () => t.gear(1.16, 0.12, 30, { deep: 0.07, hole: 0.1 }));
    t.set(K.lacquer(RED)).at(0, 0.13, 0, () => t.cyl(1.02, 0.08, 40));
    t.set(K.inked(CREAM, TEAL, 0.4)).at(0, 0.172, 0, () => t.stamp(0.95, PIC.roman, { lift: 0.004, seg: 40 }));
    this.table = this.cast(t);
    this.table.matrixAutoUpdate = true;
    this.table.position.set(FRONT[0], 0, FRONT[2]);
    this.table.scale.setScalar(1.25);
    this.group.add(this.table);

    // The name, in alphabet blocks along the top. One of them jumps on every beat.
    this.blocks = [..."OVERWOUND"].map((c, i) => {
      const b = new K.Mold(1024), w = 0.8, hue = L.a[[0, 4, 2, 3, 0, 5, 1, 2, 0][i]];
      b.set(K.wood(0xf6dfb4)).box(w - 0.05, w - 0.05, w - 0.05, { b: 0.08 });
      for (const [rx, rz] of [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2], [0, -Math.PI / 2]])
        b.at(0, 0, 0, () => {
          b.set(K.lacquer(hue)).at(0, w / 2 - 0.04, 0, () => {
            for (const k of [1, -1]) {
              b.at(0, 0, k * (w / 2 - 0.045), () => b.box(w, 0.09, 0.09, { b: 0.03 }));
              b.at(k * (w / 2 - 0.045), 0, 0, () => b.box(0.09, 0.09, w - 0.18, { b: 0.03 }));
            }
          });
          b.set(K.inked(0xf6dfb4, hue, 0.5)).at(
            0, w / 2 - 0.025, 0,
            () =>
              b.print(
                w - 0.2, w - 0.2,
                rx ? PIC.letter(c.charCodeAt(0) - 65) : [PIC.star, PIC.key, PIC.heart, PIC.moon][i % 4],
              ),
          );
        }, { rx, rz });
      const mesh = this.cast(b);
      mesh.matrixAutoUpdate = true;
      mesh.position.set((i - 4) * 0.86, 5.57, -2.3);
      this.group.add(mesh);
      return { mesh, tilt: [0.05, -0.04, 0.03, -0.06, 0.04, -0.03, 0.06, -0.05, 0.03][i] };
    });

    this.toys = FACTORY.map((paint, i) => this.puppet(i, paint));
    this.chosen = -1;
    this.turn = 0;
    this.t = 0;
    stage.scene.add(this.group);
  }

  cast(m) {
    const mesh = new THREE.Mesh(m.build(), this.stage.paint);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    return mesh;
  }

  puppet(kind, paint) {
    const p = new Puppet(kind, paint, this.stage.toyPaint);
    this.group.add(p.mesh);
    const [x, y, z] = home(kind);
    return { p, kind, x, y, z, yaw: 0, go: 1, from: [x, y, z], to: [x, y, z], show: 0, big: 1 };
  }

  move(toy, to) {
    toy.from = [toy.x, toy.y, toy.z];
    toy.to = to;
    toy.go = 0;
  }

  // Puts one on the turntable, and the last one back.
  pick(kind, paint) {
    const last = this.toys[this.chosen];
    if (last && this.chosen !== kind) {
      this.move(last, home(this.chosen));
      last.show = 0;
    }
    let toy = this.toys[kind];
    if (toy.p.paint !== paint) {
      this.group.remove(toy.p.mesh);
      toy.p.dispose();
      const next = new Puppet(kind, paint, this.stage.toyPaint);
      next.a = toy.p.a;
      next.seen = true;
      next.lag = toy.p.lag;
      next.w = toy.p.w;
      next.yaw = toy.p.yaw;
      toy.p = next;
      this.group.add(next.mesh);
    }
    if (this.chosen !== kind) {
      this.move(toy, [...FRONT]);
      this.chosen = kind;
      this.turn = 0.35;
    } else toy.show = Math.max(toy.show, 1.4);
  }

  show(on) {
    this.group.visible = on;
    if (!on) return;
    this.stage.room(this.look);
    this.stage.level(-40, null);
    this.stage.follow(0, 0, -1, 9);
    air.uLook.value.w = -1e4;
  }

  // Fits the cabinet into whatever part of the page the label leaves free: `box` is that part,
  // in fractions of the window.
  frame(box, sway) {
    const { camera } = this.stage, up = Math.tan((15 * Math.PI) / 180), wide = up * camera.aspect;
    if (camera.fov !== 30) {
      camera.fov = 30;
      camera.updateProjectionMatrix();
    }
    const far = Math.max(6.9 / (2 * up * (box.y1 - box.y0)), 8.9 / (2 * wide * (box.x1 - box.x0)));
    const x = -(box.x0 + box.x1 - 1) * far * wide, y = 2.75 + (box.y0 + box.y1 - 1) * far * up;
    camera.position.set(x + sway, y + 0.9, far - 1.9);
    camera.lookAt(x, y, -1.9);
    camera.updateMatrixWorld();
    this.stage.lens.focus.value.set(far * 0.5, far + 3, 3, 24);
    // Seen from the side, the turntable still has to stand in front of its alcove.
    const front = (x * (FRONT[2] + 3.3)) / (far + 1.4), toy = this.toys[this.chosen];
    this.table.position.x = FRONT[0] = front;
    if (toy) {
      toy.to[0] = front;
      if (toy.go >= 1) toy.x = front;
    }
  }

  // Which toy is under a ray from the camera?
  under(ray) {
    let best = Infinity, found = -1;
    this.toys.forEach((t, i) => {
      const c = new THREE.Vector3(t.x, t.y + 0.7, t.z);
      const d = ray.ray.distanceToPoint(c);
      const far = c.distanceTo(ray.ray.origin);
      if (d < 0.7 && far < best) {
        best = far;
        found = i;
      }
    });
    return found;
  }

  update(dt, beat) {
    this.t += dt;
    this.turn += dt * 0.32;
    this.table.rotation.y = this.turn;
    this.blocks.forEach(({ mesh, tilt }, i) => {
      const n = Math.floor(beat),
        u = beat - n,
        up = ((n % 12) + 12) % 12 === i ? Math.sin(Math.min(1, u * 1.6) * Math.PI) : 0;
      mesh.position.y = 5.57 + up * 0.34;
      mesh.rotation.set(-up * 0.12, tilt, up * tilt * 3);
    });
    this.toys.forEach((toy, i) => {
      const mine = i === this.chosen;
      let ev = 0, vy = 0, st = ST.RUN;
      if (toy.go < 1) {
        const was = toy.y;
        if (toy.go === 0) ev = 1; // off it jumps
        toy.go = Math.min(1, toy.go + dt / 0.52);
        const u = toy.go;
        for (const [k, j] of [["x", 0], ["z", 2]]) toy[k] = toy.from[j] + (toy.to[j] - toy.from[j]) * u;
        toy.y = toy.from[1] + (toy.to[1] - toy.from[1]) * u + Math.sin(u * Math.PI) * 1.3;
        vy = (toy.y - was) / Math.max(dt, 0.001);
        st = ST.AIR;
        if (u >= 1) {
          ev = 8;
          st = ST.RUN;
          if (mine) toy.show = 2.1;
        }
      } else if (toy.show > 0) {
        toy.show -= dt;
        st = ST.WIN;
      }
      toy.big += ((mine ? BIG : 1) - toy.big) * Math.min(1, dt * 7);
      toy.p.size = toy.big;
      const face = mine ? 0.28 + Math.sin(this.turn) * 0.55 : Math.atan2(-toy.x * 0.1, 1) * 0.6;
      const d = Math.atan2(Math.sin(face - toy.yaw), Math.cos(face - toy.yaw));
      toy.yaw += d * Math.min(1, dt * 5);
      toy.p.update(dt, {
        x: toy.x,
        y: toy.y,
        z: toy.z,
        vx: 0,
        vy,
        vz: 0,
        yaw: toy.yaw,
        st,
        tt: 1,
        ev,
        ux: 0,
        uy: 1,
        uz: 0,
        hit: 8,
      }, beat);
    });
  }
}

// ---- the winners' blocks ----------------------------------------------------------------

export const STEPS = [[0, 1.5], [-1.95, 1.0], [1.95, 0.66]];

export function podium(L, paint) {
  const m = new K.Mold(4096);
  STEPS.forEach(([x, h], i) => {
    const c = L.hex.a[[0, 1, 4][i]];
    m.set(K.lacquer(c)).at(x, h / 2, 0, () => m.box(1.84, h, 1.7, { b: 0.06 }));
    m.set(L.trim).at(x, h - 0.05, 0, () => m.box(1.94, 0.12, 1.8, { b: 0.04 }));
    m.set(L.gold).at(x, 0.08, 0, () => m.box(1.92, 0.1, 1.78, { b: 0.03 }));
    // The number faces whoever is looking.
    m.set(K.inked(CREAM, c)).at(
      x, h * 0.5, -0.86,
      () => m.stamp(Math.min(0.42, h * 0.36), PIC.number(i + 1), { lift: 0.012, seg: 36, turn: Math.PI }), {
        rx: -Math.PI / 2,
      },
    );
  });
  const mesh = new THREE.Mesh(m.build(), paint);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
