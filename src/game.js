// The game: the starting page, the rounds, and the loop that draws them.

import * as THREE from "three";
import { PAINTS, SEND_MS, TOYS, TOY_KINDS, WINGS, nameOf, tidyName } from "./rules/shared.js";
import { DT, EV, ST, pose, present, BLINK, topUnder } from "./rules/physics.js";
import { makeCourse } from "./rules/course.js";
import { Stage } from "./render/stage.js";
import { World } from "./world.js";
import { PIC, air } from "./render/paint.js";
import { FACTORY } from "./toys/toys.js";
import { MAP_COUNT } from "./rules/maps.js";
import { Booth } from "./toys/booth.js";
import { Controls } from "./controls.js";
import { Eye } from "./eye.js";
import { Fx } from "./render/fx.js";
import { Hud } from "./hud.js";
import { Line } from "./net.js";
import { Racer } from "./racer.js";
import { STEPS, Shop, podium } from "./toys/shop.js";
import { Sound } from "./sound.js";

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const PUBLIC = "main";
const CHEER = 1700; // how long the end of a race is watched before the podium
const TOUCH = matchMedia("(pointer: coarse)").matches;

// ---- who is playing -----------------------------------------------------------------------

const profile = { name: "", toy: Math.floor(Math.random() * TOYS.length), paint: null, muted: false, rounds: 0 };
try {
  Object.assign(profile, JSON.parse(localStorage.getItem("overwound")) || {});
} catch { /* starts afresh */ }
profile.toy = clamp(Math.round(profile.toy) || 0, 0, TOYS.length - 1);
if (!Number.isInteger(profile.paint) || !(profile.paint in PAINTS)) profile.paint = FACTORY[profile.toy];
const save = () => {
  try {
    localStorage.setItem("overwound", JSON.stringify(profile));
  } catch { /* private window */ }
};

// ---- the workshop -------------------------------------------------------------------------

// The letters on the toys and blocks are painted from the page's own font, so it comes first.
await Promise.race([document.fonts.load("40px Caprasimo").catch(() => {}), new Promise((r) => setTimeout(r, 3500))]);
const canvas = $("c");
const stage = new Stage(canvas, { shadow: TOUCH ? 1536 : 2048 });
const sound = new Sound();
sound.muted = profile.muted;
const booth = new Booth(stage);
const hud = new Hud((kind, paint) => booth.of(kind, paint));
const fx = new Fx(stage.scene);
const eye = new Eye(stage.camera);
const shop = new Shop(stage);
const controls = new Controls(canvas, {
  stick: $("stick"),
  knob: $("stick").firstElementChild,
  buttons: { jump: $("pad-jump"), dive: $("pad-dive"), squeak: $("pad-squeak") },
});

const racers = new Map();
let mine = 0; // which of them is this player
let round = null; // the one going on
let next = null; // the map being built
let shown = ""; // what the camera is looking at
let steps = null; // the winners' blocks
const iris = { open: 0, goal: 0, x: 0.5, y: 0.5 };
const inp = { mx: 0, mz: 0, jump: false, press: false, dive: false };
let ask = () => inp; // what the player wants to do, asked once a tick
const READY = -2.4; // seconds before the start from which a toy can be moved

// A ring on whatever is under a toy in the air, to see where it will come down.
const ring = new THREE.Mesh(
  new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -8,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uK: { value: 0 } },
    vertexShader:
      "varying vec2 v; void main() { v = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader:
      "varying vec2 v; uniform float uK; void main() { float r = length(v), w = fwidth(r) + 0.02, a = smoothstep(1.0, 1.0 - w, r) * smoothstep(0.74 - w, 0.74, r), d = smoothstep(0.78, 0.1, r) * 0.42; gl_FragColor = vec4(vec3(1.5, 1.25, 0.8) * a, max(a, d)) * uK; }",
  }),
);
ring.renderOrder = 15;
ring.visible = false;
stage.scene.add(ring);

// ---- how much the machine can take ----------------------------------------------------------
// Starts sharp, and gives up resolution when frames come late.

const LEVELS = [2, 1.6, 1.3, 1.15, 1, 0.85, 0.7, 0.56];
const quality = { at: 0, best: 0, times: [], slow: LEVELS.map(() => 0), good: 0, vain: 0, before: 0 };
{
  const dpr = Math.min(devicePixelRatio || 1, TOUCH ? 1.6 : 2);
  quality.at = quality.best = Math.max(0, LEVELS.findIndex((l) => l <= dpr + 0.01));
}

function resize() {
  const w = innerWidth, h = innerHeight, ratio = Math.min(LEVELS[quality.at], Math.sqrt(3.4e6 / (w * h)));
  stage.size(w, h, ratio);
  stage.lens.bokeh.uniforms.uDisc.value = (8.5 * h * ratio) / 720;
  hud.measure();
  boxes = null;
}

function judge(ms) {
  const q = quality;
  if (ms > 200 || iris.open < 1) {
    q.times.length = 0;
    return;
  }
  q.times.push(ms);
  const n = q.times.length;
  if (n < 50 && (n < 12 || q.times.reduce((a, b) => a + b) < 900)) return;
  const mid = [...q.times].sort((a, b) => a - b)[Math.floor(n * 0.6)];
  q.times.length = 0;
  if (mid > 21 && !q.fixed) {
    // Some screens are only ever drawn thirty times a second. Giving things up does not help
    // there, so they are given back.
    q.vain = q.before && mid > q.before * 0.93 ? q.vain + 1 : 0;
    if (q.vain === 0) q.from = q.at;
    q.before = mid;
    q.good = 0;
    if (q.vain > 2) {
      q.at = q.from;
      q.fixed = true;
    } else for (let k = mid > 40 ? 2 : 1; k && q.at < LEVELS.length - 1; k -= 1) {
        q.slow[q.at] += 1;
        q.at += 1;
      }
    resize();
  } else if (mid < 17.5 && q.at > q.best && q.slow[q.at - 1] < 2 && (q.good += 1) > 9) {
    // It may only have been busy with something else: whatever was too much gets one more try.
    q.at -= 1;
    q.good = q.before = 0;
    resize();
  }
}

let boxes = null;
addEventListener("resize", resize);

// ---- building maps ------------------------------------------------------------------------

function plan(number) {
  if (next && next.number === number) return next;
  if (next && !next.used) next.world.dispose();
  const course = makeCourse(number), world = new World(course, stage.paint);
  return (next = { number, course, world, steps: world.build(), done: false, lit: false, used: false });
}

// Gets on with it for so many milliseconds. The light and the sky come last, in a frame of their own.
function work(ms) {
  if (!next || next.lit) return;
  const end = performance.now() + ms, { look } = next.world;
  if (next.done) {
    stage.prepare(look, next.world.sea);
    stage.reflections(look);
    next.lit = true;
  }
  while (!next.done && performance.now() < end) next.done = next.steps.next().done;
}

// ---- rounds -------------------------------------------------------------------------------

const seconds = () => (line.now() - round.startsAt) / 1000;
const beatOf = () => round.course.beat;

function begin(m) {
  const { course, world } = plan(m.map);
  round = {
    number: m.map,
    n: m.round,
    startsAt: m.startsAt,
    limit: m.limit / 1000,
    course,
    world,
    over: null,
    sent: 0,
    late: 0.1,
    lag: 0.2,
    count: 99,
    ready: false,
    went: false,
    last: 99,
    looked: 0,
    used: 0,
  };
  for (const p of racers.values()) p.line(course);
  if (m.table) finish(m, true);
}

function join(p) {
  const r = new Racer(p, stage.scene, stage.toyPaint, happen);
  if (round) r.line(round.course);
  r.puppet.mesh.visible = false;
  racers.set(p.id, r);
}

function leave(id) {
  racers.get(id)?.gone();
  racers.delete(id);
  hud.forget(id);
}

function hear(m) {
  if (Array.isArray(m)) {
    if (!round || round.over) return;
    const t = seconds();
    for (const [id, ...at] of m.slice(1)) {
      if (id === mine || !racers.has(id)) continue;
      // How old news is by the time it gets here says how far behind to draw everyone.
      round.late = Math.max(round.late, t - at[0] * DT);
      racers.get(id).hear(at);
    }
  } else if (m.t === "welcome") {
    tries = 0;
    clearTimeout(slow);
    for (const id of [...racers.keys()]) leave(id);
    mine = m.id;
    m.players.forEach(join);
    begin(m);
    for (const p of m.players) if (p.at && p.id !== mine) racers.get(p.id).hear([...p.at, 0]);
  } else if (m.t === "round") {
    iris.open = iris.goal = 0;
    begin(m);
  } else if (m.t === "over") finish(m);
  else if (m.t === "join") {
    if (m.p.id === mine || racers.has(m.p.id)) return;
    join(m.p);
    if (!m.p.robot) {
      hud.toast(`${m.p.name} has joined`);
      sound.play("join");
    }
  } else if (m.t === "leave") {
    const p = racers.get(m.id);
    if (p && !p.robot) {
      hud.toast(`${p.name} has left`);
      sound.play("leave");
    }
    leave(m.id);
  } else if (m.t === "e" && m.id !== mine && racers.has(m.id)) squeak(racers.get(m.id));
}

// Somebody has rung the bell, or nobody has and the time is up.
function finish(m, late = false) {
  if (!round) return;
  const now = line.now(), [first] = m.table, me = racers.get(mine);
  round.over = { ...m, cut: late ? 0 : now + CHEER, at: now };
  if (m.next) round.next = m.next;
  for (const p of m.table) {
    const r = racers.get(p.id);
    if (r) {
      r.wins = p.wins;
      r.time = p.time;
      r.far = p.time ? 1 : p.far;
    }
  }
  controls.on = false;
  controls.clear();
  if (late) return;
  profile.rounds += 1;
  save();
  sound.stop(0.2);
  const c = round.course.checks[round.course.checks.length - 1];
  if (m.why === "bell") {
    if (first.id !== mine) {
      sound.play("bell");
      fx.paper(c.x, c.y + 3, c.z, 90, hues(), { wide: 4, up: 9 });
    }
    if (round.world.bell) round.world.bell.rung = seconds();
    setTimeout(() => sound.fanfare(first.id === mine), 380);
    hud.card(
      `${first.time.toFixed(2)} seconds`, first.id === mine ? "You rang the bell!" : `${first.name} rang the bell!`,
    );
  } else {
    sound.runDown();
    hud.card(
      "Nobody reached the bell", "Time!",
      me && first.id === mine ? "But you got the furthest." : `${first.name} got the furthest.`,
    );
  }
}

const hues = () => round.world.look.a;

// ---- cuts ---------------------------------------------------------------------------------

function cut(view) {
  const before = shown;
  shown = view;
  hud.count("");
  $("wait").classList.add("done");
  const [kind] = view.split(" ");
  shop.show(kind === "shop");
  if (steps) {
    stage.scene.remove(steps);
    steps.geometry.dispose();
    steps = null;
  }
  $("results").hidden = true;
  $("hud").hidden = kind !== "race";
  $("pads").hidden = true;
  $("leave").hidden = $("invite").hidden = kind === "shop";
  $("tags").hidden = kind !== "race";
  ring.visible = false;
  for (const p of racers.values()) p.puppet.mesh.visible = kind !== "shop";
  if (kind === "shop") {
    clear();
    label($("status").hidden);
    hud.card();
    sound.learn(7, 1, 60 / 96);
    return;
  }
  const { course, world } = round;
  if (current !== world) {
    clear();
    current = world;
    if (next && next.world === world) next.used = true;
    stage.room(world.look);
    stage.scene.add(world.group);
    stage.level(world.base, world.sea);
    sound.learn(round.number, course.wing, course.beat);
  }
  if (kind === "race") {
    const t = seconds();
    hud.begin(course);
    const { when } = world.look; // what this room is like today
    if (t < READY)
      hud.card(
        `${WINGS[course.wing].name}${when ? `, ${when}` : ""}`, nameOf(round.number),
        `Map ${round.number.toLocaleString("en")} of ${MAP_COUNT.toLocaleString("en")}. First to ring the bell.`,
      );
    else hud.card();
    hints();
    const me = racers.get(mine);
    if (me) eye.begin(me.toy, me.toy);
    if (before.startsWith("shop") || before === "") sound.play("go");
  } else celebrate();
}

// Takes down whatever map is up.
let current = null;
function clear() {
  if (!current) return;
  stage.scene.remove(current.group);
  current.dispose();
  if (next && next.world === current) next = null;
  current = null;
}

// ---- the podium ---------------------------------------------------------------------------

let party = null;
const CROWD = [[3.5, 1.1], [4.5, 0.2], [2.9, 2.5], [4.6, 1.8], [3.9, 3.3], [2.0, 3.7], [5.3, 0.9]];
function celebrate() {
  const { course, over, world: { look } } = round, c = course.checks[course.checks.length - 1];
  // Whichever side has the fewest things in the way, and the way they came in if it can be.
  const blocked = (a) => {
    const x = c.x + Math.sin(a) * 11, y = c.y + 3.2, z = c.z + Math.cos(a) * 11;
    let sum = 0;
    for (const s of course.solids) {
      if (s.skin === "finish") continue;
      const [bx, by, bz, r] = s.b, dx = c.x - x, dy = c.y + 1.4 - y, dz = c.z - z;
      const u = clamp(((bx - x) * dx + (by - y) * dy + (bz - z) * dz) / (dx * dx + dy * dy + dz * dz), 0, 0.72);
      const d = Math.hypot(bx - x - dx * u, by - y - dy * u, bz - z - dz * u) - Math.min(r, 5);
      if (d < 1.6) sum += 1.6 - d;
    }
    return sum;
  };
  const turns = [0, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95, 1.3, -1.3].map((d) => {
    const a = c.yaw + Math.PI + d;
    return [blocked(a) + Math.abs(d) * 0.8, a];
  });
  const a = turns.sort((p, q) => p[0] - q[0])[0][1];
  steps = podium({ ...look, hex: { a: look.a }, gold: look.metal }, stage.paint);
  steps.position.set(c.x, c.y, c.z);
  steps.rotation.y = a + Math.PI;
  stage.scene.add(steps);
  const sn = Math.sin(a), cs = Math.cos(a);
  // x to the right as the camera sees it, z toward the camera.
  const at = (x, z) => [c.x + cs * x + sn * z, c.z - sn * x + cs * z];
  const places = new Map();
  over.table.forEach((p, i) => {
    if (i < 3) {
      const [x, h] = STEPS[i];
      places.set(p.id, { at: at(-x, 0), y: c.y + h, i });
      return;
    }
    // Everybody else stands to either side, where the blocks can still be seen between them.
    const [x, z] = CROWD[(i - 3) >> 1];
    places.set(p.id, { at: at(i % 2 ? -x : x, z), y: c.y, i });
  });
  party = { a, c, places, t: 0, burst: 0 };
  const [first] = over.table;
  hud.card();
  hud.results(
    over.table, mine, `${nameOf(round.number)}`, over.why === "clock"
      ? `${first.id === mine ? "You" : first.name} got the furthest`
      : first.id === mine
      ? "You win the round"
      : `${first.name} wins the round`,
  );
  if (round.next) plan(round.next);
}

function dance(dt, beat) {
  const { camera } = stage, { a, c, places } = party, tall = camera.aspect < 0.8;
  party.t += dt;
  const t = party.t;
  for (const p of racers.values()) {
    const spot = places.get(p.id);
    p.puppet.mesh.visible = Boolean(spot);
    if (!spot) continue;
    const [x, z] = spot.at;
    // Down on to the blocks one after another, the winner last.
    const land = spot.i < 3 ? 0.75 - spot.i * 0.22 : 0.05, u = clamp((t - land + 0.5) / 0.5, 0, 1);
    const high = (1 - u * u) * 5, hop = spot.i >= 3 ? Math.max(0, Math.sin((beat + spot.i * 0.5) * Math.PI)) * 0.34 : 0;
    const touched = !spot.down && u >= 1;
    if (touched) {
      spot.down = true;
      fx.dust(x, spot.y, z, 7, 0xfff0d8);
      sound.play("land", { x, y: spot.y, z }, 0.8);
    }
    p.stand(
      x, spot.y + high + hop, z, a, u < 1 ? ST.AIR : spot.i < 3 ? ST.WIN : ST.RUN, dt, u < 1 ? -9 : hop ? 2 : 0,
      touched ? EV.LAND : 0,
    );
    p.draw(dt, beat);
  }
  party.burst -= dt;
  if (party.burst < 0 && t > 0.7) {
    const s = party.side = -(party.side || 1), sn = Math.sin(a), cs = Math.cos(a);
    if (t < 1.2) {
      for (const k of [1, -1])
        fx.paper(c.x + cs * k * 3.8, c.y + 0.4, c.z - sn * k * 3.8, 60, hues(), { wide: 1.2, up: 13, life: 4 });
    } else fx.paper(c.x + cs * s * 3, c.y + 8, c.z - sn * s * 3, 12, hues(), { wide: 3, up: 1.5, life: 4.5 });
    party.burst = 0.55;
  }
  // The label takes up part of the page, so the winners stand to one side of it.
  const swing = a + Math.sin(t * 0.32) * 0.2,
    far = (tall ? 15.5 : innerHeight < 561 ? 11.5 : 12.4) + clamp(round.over.table.length - 7, 0, 7) * 0.22;
  const sn = Math.sin(swing), cs = Math.cos(swing), low = tall ? 3.4 : 0;
  const side = tall ? 0 : (1 - $("results").offsetLeft / innerWidth) * far * Math.tan(Math.PI / 10) * camera.aspect;
  camera.position.set(c.x + sn * far + cs * side, c.y + 3.3 - low * 0.55, c.z + cs * far - sn * side);
  eye.aim(c.x + cs * side, c.y + 1.75 - low, c.z - sn * side, tall ? 44 : 36, dt);
  stage.lens.focus.value.set(far - 5, far + 2.5, 6, 26);
  air.uLook.value.set(-sn, (low * 0.55 - 1.9) / (far - 3.2), -cs, far - 3.2);
  stage.follow(c.x, c.y, c.z, 14);
}

// ---- what happens to people ------------------------------------------------------------------

const GOLD = 0xffd779, PUFF = 0xfff0dc;
function happen(p, ev, at, on) {
  if (!round) return;
  const own = p.id === mine, { x, y, z } = at, where = own ? null : { x, y, z };
  const { course, world } = round, solid = course.solids[on];
  if (!own && Math.hypot(x - stage.camera.position.x, z - stage.camera.position.z) > 90) return;
  const vx = at.vx, vz = at.vz;
  if (ev & EV.JUMP) {
    fx.dust(x, y, z, 4, PUFF, 0.8);
    sound.play("jump", where);
  }
  if (ev & EV.SPRING) {
    fx.ring(x, y, z, GOLD, 1.25, 0.34);
    fx.stars(x, y + 0.2, z, 5, GOLD, 2.6);
    sound.play("spring", where);
  }
  if (ev & EV.KICK) {
    fx.dust(x, y + 0.5, z, 6, PUFF, 1.1);
    sound.play("kick", where);
  }
  if (ev & EV.DIVE) {
    fx.dust(x, y + 0.5, z, 5, PUFF, 1);
    sound.play("dive", where);
  }
  if (ev & EV.SLIDE) sound.play("slide", where);
  if (ev & EV.LAND) {
    const k = clamp((at.hit - 5) / 20, 0.1, 1);
    fx.dust(x, y, z, 3 + Math.round(k * 7), PUFF, 0.7 + k * 0.7);
    sound.play("land", where, k);
    if (own && k > 0.75) eye.shake = Math.max(eye.shake, k * 0.45);
  }
  if (ev & EV.CLIMB) sound.play("climb", where);
  if (ev & EV.HIT) {
    fx.stars(x, y + 1, z, 9, 0xffe28a, 5);
    fx.ring(x, y + 0.7, z, 0xffffff, 1.4, 0.25);
    sound.play("hit", where);
    if (own) eye.shake = 0.75;
  }
  if (ev & EV.FLAT) {
    fx.dust(x, y, z, 14, PUFF, 1.8);
    sound.play("flat", where);
    if (own) eye.shake = 0.8;
  }
  if (ev & EV.GONE) {
    fx.one(3, x, y - 7.2, z, 0, 0, 0, GOLD, { size: 1.1, life: 0.45, wait: 0.34, k: 2.4, seed: 0 });
    sound.play("gone", where);
  }
  if (ev & EV.BACK) {
    fx.dust(x, y, z, 8, PUFF, 1.1);
    fx.ring(x, y, z, GOLD, 1.8, 0.4);
    sound.play("back", where);
  }
  if (ev & EV.RAIL) {
    fx.sparks(x, y, z, 10, 0xffc860);
    sound.play("rail", where);
  }
  if (ev & EV.LIFT) sound.play("lift", where);
  if (ev & EV.BOOST) {
    fx.ring(x, y, z, 0x8ff4ff, 1.8, 0.35, 2);
    for (let i = 0; i < 8; i += 1) fx.flame(x, y + 0.3, z, -vx * 0.2, 1.5, -vz * 0.2);
    sound.play("boost", where);
  }
  if (ev & (EV.BOUNCE | EV.FLY)) {
    const from = own ? solid : near(x, y, z);
    if (from) world.land(from.id);
    if (ev & EV.FLY) {
      for (let i = 0; i < 16; i += 1)
        fx.one(
          0, x, y + 1, z, vx * 0.2 * Math.random() + (Math.random() - 0.5) * 5, 2 + Math.random() * 6,
          vz * 0.2 * Math.random() + (Math.random() - 0.5) * 5, 0xe8dccb, {
            size: 0.5 + Math.random() * 0.5,
            life: 0.9,
            drag: 3,
          },
        );
      fx.sparks(x, y + 1, z, 16, 0xffb040, 9, 9, vx * 0.3, vz * 0.3);
      sound.play("fly", where);
      if (own) eye.shake = 0.7;
    } else {
      fx.ring(x, y, z, 0xffffff, 1.9, 0.35);
      sound.play("bounce", where);
    }
  }
  if (ev & EV.STEP_ON && solid && solid.note) {
    sound.bar(solid.note, where);
    fx.note(x, y + 0.6, z, look().scale[solid.note % 11]);
  }
  if (ev & EV.CHECK) {
    fx.stars(x, y + 0.3, z, 10, 0x9dffb0, 4.4);
    fx.ring(x, y, z, 0x9dffb0, 2.6, 0.5);
    if (own) sound.play("check");
  }
  if (ev & EV.KEY) {
    fx.stars(x, y + 1, z, 12, GOLD, 5);
    fx.sparks(x, y + 0.9, z, 16, 0xffd060, 7, 6);
    sound.play("key", where);
  }
  if (ev & EV.FINISH) {
    fx.paper(x, y + 2, z, 130, hues(), { wide: 3, up: 11, life: 4 });
    fx.ring(x, y, z, GOLD, 5, 0.7, 2);
    if (own) {
      world.bell.rung = seconds();
      sound.play("bell");
      eye.shake = 0.4;
    }
  }
  if (own) round.used |= ev;
}

let looks = null;
const look = () => (looks && looks.wing === round.course.wing
  ? looks
  : (looks = {
    wing: round.course.wing,
    scale: [
      0xe23c36, 0xf07a26, 0xf5b82a, 0xd6cf2e, 0x6dbb45, 0x2fae8a, 0x2f97d0, 0x3f66d0, 0x7c4fd0, 0xc24bb4, 0xe85a8c,
    ],
  }));

// The drum or cannon that must have thrown somebody up from here.
function near(x, y, z) {
  let best = 9, found = null;
  for (const s of round.course.solids) {
    if (!s.bounce && !s.launch) continue;
    const d = Math.hypot(x - s.P[0], y - s.P[1], z - s.P[2]);
    if (d < best) {
      best = d;
      found = s;
    }
  }
  return found;
}

function squeak(p) {
  const { x, y, z } = p.o;
  sound.squeak(p.kind, p.id === mine ? null : { x, y, z });
  fx.print(
    x, y + 2.3, z,
    [PIC.heart, PIC.bolt, PIC.crown, PIC.star, PIC.cog, PIC.smile, PIC.duck, PIC.moon, PIC.sun, PIC.note][p.kind],
    [0xff7a9a, 0x8fd8ff, 0xffd060, 0xffb8d8, 0xffc860, 0xffe060, 0xffd040, 0xa0f090, 0x90f0c0, 0xd0a0ff][p.kind], {
      size: 0.52,
      life: 1.2,
      up: 1.5,
      side: 0.1,
    },
  );
  p.puppet.lag.sq.v += 6; // a little squash
}

// What follows somebody about: sparks on a rail, a trail when overwound, footsteps.
function trail(p, dt) {
  const { o } = p,
    own = p.id === mine,
    far = own
      ? 0
      : Math.hypot(o.x - stage.camera.position.x, o.y - stage.camera.position.y, o.z - stage.camera.position.z);
  if (far > 60) return;
  if (p.puppet.step && o.st === ST.RUN && far < 22) sound.step(p.kind, own ? null : o, own ? 1 : 0.7);
  p.due = (p.due || 0) + dt;
  if (p.due < 0.03) return;
  p.due = 0;
  const back = (k) => [o.x - Math.sin(o.yaw) * k, o.z - Math.cos(o.yaw) * k];
  if (o.st === ST.RAIL) fx.sparks(o.x, o.y + 0.05, o.z, 3, 0xffc860, 3.4, 3, -o.vx * 0.3, -o.vz * 0.3);
  if (o.over > 0) {
    const [x, z] = back(0.45);
    fx.flame(x, o.y + 0.75, z, -o.vx * 0.12, 0.6, -o.vz * 0.12);
    if (Math.random() < 0.4)
      fx.one(3, x, o.y + 0.7, z, (Math.random() - 0.5) * 2, 1.5, (Math.random() - 0.5) * 2, GOLD, {
        size: 0.12,
        life: 0.5,
        g: 5,
      });
  }
  if (o.st === ST.SLIDE && o.on >= 0) {
    const [x, z] = back(0.5);
    fx.one(0, x, o.y + 0.1, z, -o.vx * 0.05, 0.8, -o.vz * 0.05, PUFF, { size: 0.24, life: 0.4, drag: 4 });
  }
  if (o.st === ST.WALL)
    fx.one(0, o.x - (o.wx || 0) * 0.4, o.y + 0.1, o.z - (o.wz || 0) * 0.4, 0, -0.5, 0, PUFF, {
      size: 0.17,
      life: 0.35,
    });
  if (o.st === ST.FLY || o.st === ST.DIVE) fx.one(0, o.x, o.y + 0.6, o.z, 0, 0, 0, 0xffffff, { size: 0.2, life: 0.34 });
}

// ---- a race ---------------------------------------------------------------------------------

function race(dt, ms) {
  const { course, world, over } = round,
    t = seconds(),
    me = racers.get(mine),
    beat = t / course.beat,
    { camera } = stage;
  controls.on = t > READY && !over;
  controls.read();
  const { x, y } = controls, sn = Math.sin(eye.steer), cs = Math.cos(eye.steer);
  inp.mx = controls.on ? y * sn - x * cs : 0;
  inp.mz = controls.on ? y * cs + x * sn : 0;
  inp.jump = controls.jump && controls.on;
  inp.press ||= controls.press && controls.on;
  inp.dive ||= controls.dive && controls.on;
  controls.press = controls.dive = false;
  if (controls.squeak) {
    controls.squeak = false;
    if (me && ms - me.squeaked > 350) {
      me.squeaked = ms;
      line.send({ t: "e" });
      squeak(me);
    }
  }

  const drawn = t - DT;
  $("hud").classList.toggle("flying", t < -2.4);
  world.now = t;
  if (me) {
    me.run(t, ask);
    me.blend(t);
    world.mine(me.toy);
  }
  round.late -= round.late * dt * 0.05;
  round.lag += (clamp(round.late + 0.06, 0.12, 0.45) - round.lag) * Math.min(1, dt * 1.5);
  for (const p of racers.values()) {
    if (p !== me) p.follow(drawn, round.lag, dt);
    p.draw(dt, beat);
    trail(p, dt);
    p.o.ev = 0;
  }
  if (!me) return;

  // The camera: along the course, then behind the toy, then round whoever has won.
  const p = me.o;
  if (t < -2.3) eye.fly((t + 6.7) / 4.4, me.toy, p, course);
  else if (me.toy.done) eye.circle(ms / 1000, p);
  else eye.chase(dt, me.toy, p, course, controls);
  const c = camera.position, dx = p.x - c.x, dy = p.y + 0.8 - c.y, dz = p.z - c.z, far = Math.hypot(dx, dy, dz);
  if (t < -2.3) air.uLook.value.set(0, 0, 1, -1e4);
  else air.uLook.value.set(dx / far, dy / far, dz / far, far);
  const flying = clamp((-2.3 - t) / 0.7, 0, 1);
  stage.lens.focus.value.set(0, far + 34 + flying * 26, 1, 95);
  stage.follow(p.x + Math.sin(eye.yaw) * 13 * (1 - flying), p.y, p.z + Math.cos(eye.yaw) * 13 * (1 - flying), 34);
  if (flying) {
    const f = new THREE.Vector3();
    camera.getWorldDirection(f);
    stage.follow(c.x + f.x * 26, c.y - 6, c.z + f.z * 26, 44);
  }
  sound.hear(c.x, c.y, c.z, -Math.cos(eye.yaw), Math.sin(eye.yaw));
  shade(me.toy, p, drawn);
  world.update(drawn, camera);
  sound.loop("rail", p.st === ST.RAIL, clamp(Math.hypot(p.vx, p.vy, p.vz) / 18, 0.3, 1));

  // The title has had its time, and the toy can be moved.
  if (t > READY && !round.ready) {
    round.ready = true;
    hud.cardAway();
    $("pads").hidden = !TOUCH;
  }

  // Three, two, one.
  const k = Math.ceil(-t / course.beat);
  if (k <= 3 && k >= 1 && k !== round.count) {
    round.count = k;
    hud.count(String(k));
    sound.play("count", null, 4 - k);
  }
  if (t >= 0 && !round.went) {
    round.went = true;
    if (t < 1) {
      hud.count("Go!");
      sound.play("go");
      eye.shake = 0.25;
    }
  }

  // Telling the server where we are.
  if (!over && t > -1.4 && !round.told && ms - round.sent > SEND_MS - 6) {
    round.sent = ms;
    line.send(me.report());
    if (me.toy.done) round.told = true;
  }

  const left = round.limit - t;
  hud.clock(over ? round.limit - (over.at - round.startsAt) / 1000 : Math.min(round.limit, left), round.limit);
  hud.over(over ? 0 : me.toy.over);
  hud.names(racers.values(), me, camera, innerWidth, innerHeight);
  if (!over && left <= 10 && left > 0 && Math.ceil(left) !== round.last) {
    round.last = Math.ceil(left);
    sound.play("last");
  }
  if (ms - round.looked > 120) {
    round.looked = ms;
    const order = [...racers.values()].sort((a, b) => (b.time ? 1 : 0) - (a.time ? 1 : 0) || b.far - a.far);
    if (hud.standings(order, me) && t > 3 && !over) sound.play("pass");
    if (!over && t > 5 && (left < 22 || order[0].far > 0.8)) sound.hurry = true;
    if (
      !$("keys").hidden &&
      (t > 32 || (round.used & EV.JUMP && round.used & EV.SPRING && round.used & (EV.DIVE | EV.SLIDE) && t > 6))
    ) $("keys").hidden = true;
  }
}

// Finds what is under a toy, and marks the place.
function shade(toy, p, t) {
  const air = toy.on < 0 && toy.st !== ST.RAIL && toy.st !== ST.CLIMB && toy.st !== ST.GONE;
  const k = ring.material.uniforms.uK;
  k.value += ((air ? 1 : 0) - k.value) * 0.3;
  ring.visible = k.value > 0.03;
  if (!ring.visible || !air) return;
  let best = -Infinity;
  for (const s of round.course.solids) {
    const b = s.b;
    if (
      s.soft || s.hurt || Math.abs(b[0] - p.x) > b[3] || Math.abs(b[2] - p.z) > b[3] || b[1] - b[3] > p.y + 0.5 ||
      b[1] + b[3] < best
    ) continue;
    if (s.m && s.m.k === BLINK && !present(s, t)) continue;
    pose(s, t);
    best = Math.max(best, topUnder(s, p.x, p.z, p.y + 0.4, p.y - 45));
  }
  if (best === -Infinity) {
    ring.visible = false;
    return;
  }
  const high = clamp(p.y - best, 0, 12);
  ring.position.set(p.x, best + 0.045, p.z);
  ring.scale.setScalar(0.52 + high * 0.035);
}

// The keys, for anybody who has not used them all yet.
function hints() {
  const box = $("keys");
  box.hidden = profile.rounds > 2;
  if (box.hidden) return;
  const row = (keys, text) => {
    const e = document.createElement("span");
    for (const k of keys) {
      const b = document.createElement("kbd");
      b.textContent = k;
      e.append(b, " ");
    }
    e.append(text);
    return e;
  };
  if (TOUCH) box.hidden = true;
  else
    box.replaceChildren(
      row(["W", "A", "S", "D"], "run"), row(["Space"], "jump, and again in the air"), row(["E"], "dive, or slide"),
      row(["Q"], "squeak"),
    );
}

// ---- the loop -------------------------------------------------------------------------------

let last = performance.now();
function frame(ms) {
  requestAnimationFrame(frame);
  const gap = ms - last, dt = clamp(gap / 1000, 0, 0.05);
  last = ms;
  line.settle(dt);
  judge(gap);

  const now = line.now(), over = round && round.over;
  const want = !round ? "shop" : `${over && now > over.cut ? "podium" : "race"} ${round.n}`;
  if (want !== shown) {
    iris.goal = 0;
    if (iris.open <= 0) {
      const ready = want === "shop" || (next && next.world === round.world ? next.done : true);
      if (!ready) {
        $("wait").classList.remove("done");
        work(30);
        return;
      }
      cut(want);
    }
  } else iris.goal = over && now > over.endsAt - 380 ? 0 : 1;
  if (over && shown === want && party && party.t > 1.6) work(4);
  iris.open = iris.goal > iris.open
    ? Math.min(iris.goal, iris.open + dt / 0.55)
    : Math.max(iris.goal, iris.open - dt / 0.34);

  const [kind] = shown.split(" ");
  if (kind === "shop") browse(dt, ms);
  else if (!round || current !== round.world) { /* the last thing seen stays up while the iris closes */ }
  else if (kind === "race") race(dt, ms);
  else if (kind === "podium" && over) {
    const t = seconds();
    dance(dt, t / beatOf());
    round.world.update(t, stage.camera);
    hud.waiting(round.next ? nameOf(round.next) : "", (over.endsAt - now) / 1000);
  }
  if (kind === "shop") sound.update(ms / 1000, "rest");
  else if (round) sound.update(seconds(), kind === "race" ? (over ? null : "race") : party.t < 1.4 ? null : "rest");
  if (iris.open > 0.98 || !iris.goal) booth.work();
  stage.lens.print.uniforms.uIris.value.set(iris.x, iris.y, iris.open, 1);
  fx.update(ms / 1000);
  stage.draw(ms / 1000);
}

// ---- the starting page ------------------------------------------------------------------------

function browse(dt, ms) {
  const W = innerWidth, H = innerHeight;
  if (!boxes) {
    const r = $("start").getBoundingClientRect();
    boxes = W < 761 && H > 560
      ? { x0: 0, x1: 1, y0: 56 / H, y1: Math.max(0.3, (r.top - 6) / H) }
      : { x0: Math.min(0.62, (r.right + 26) / W), x1: 1 - 14 / W, y0: Math.max(0.05, 42 / H), y1: 0.99 };
  }
  shop.update(dt, (ms / 1000) * 1.6);
  shop.frame(boxes, Math.sin(ms / 2600) * 0.12);
  air.uTime.value = ms / 1000;
  air.uBeat.value = (ms / 1000) * 1.6;
}

function choose(toy, paint, quiet) {
  profile.toy = (toy + TOYS.length) % TOYS.length;
  profile.paint = paint;
  save();
  $("toy-name").textContent = TOYS[profile.toy];
  $("toy-kind").textContent = TOY_KINDS[profile.toy];
  $("name").placeholder = TOYS[profile.toy];
  for (const [i, b] of [...$("paints").children].entries()) {
    b.setAttribute("aria-checked", String(i === paint));
    b.tabIndex = i === paint ? 0 : -1;
  }
  shop.pick(profile.toy, paint);
  if (!quiet) {
    sound.wake();
    sound.play("pick");
    clearTimeout(choose.timer);
    choose.timer = setTimeout(() => shown === "shop" && sound.squeak(profile.toy), 560);
  }
}

const PAINT_NAMES = ["Red", "Orange", "Yellow", "Green", "Teal", "Blue", "Violet", "Plum", "Pink", "Cream"];
$("paints").append(...PAINTS.map((c, i) => {
  const b = document.createElement("button");
  b.type = "button";
  b.setAttribute("role", "radio");
  b.setAttribute("aria-label", PAINT_NAMES[i]);
  b.style.setProperty("--c", `#${c.toString(16).padStart(6, "0")}`);
  b.addEventListener("click", () => choose(profile.toy, i));
  return b;
}));
$("paints").addEventListener("keydown", (e) => {
  const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!d) return;
  e.preventDefault();
  e.stopPropagation();
  choose(profile.toy, (profile.paint + d + PAINTS.length) % PAINTS.length);
  $("paints").children[profile.paint].focus();
});

const turn = (d) => {
  const toy = (profile.toy + d + TOYS.length) % TOYS.length;
  choose(toy, FACTORY[toy]);
};
$("toy-prev").addEventListener("click", () => turn(-1));
$("toy-next").addEventListener("click", () => turn(1));
$("name").value = profile.name;
$("name").addEventListener("input", () => {
  profile.name = tidyName($("name").value);
  save();
});
canvas.addEventListener("click", (e) => {
  if (shown !== "shop" || $("start").inert) return;
  const ray = new THREE.Raycaster();
  ray.setFromCamera(
    new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), stage.camera,
  );
  const i = shop.under(ray);
  if (i >= 0) choose(i, i === profile.toy ? profile.paint : FACTORY[i]);
});
addEventListener("keydown", (e) => {
  if (shown !== "shop" || $("start").inert || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === "Enter" && (e.target === document.body || e.target === $("name"))) play(room);
  if (e.target === $("name")) return;
  if (e.key === "ArrowLeft") turn(-1);
  if (e.key === "ArrowRight") turn(1);
});

// ---- coming and going -------------------------------------------------------------------------

const LETTERS = "abcdefghjkmnpqrstuvwxyz23456789";
const invited = (new URLSearchParams(location.search).get("room") || "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(
  0, 24,
);

let room = invited || PUBLIC, tries = 0, retry = 0, slow = 0;

const line = new Line(hear, lost);

function play(name) {
  sound.wake();
  sound.play("wind");
  room = name;
  tries = 0;
  const url = new URL(location.href);
  if (room.startsWith(PUBLIC)) url.searchParams.delete("room");
  else url.searchParams.set("room", room);
  history.replaceState(null, "", url);
  label(false);
  document.activeElement?.blur();
  shop.pick(profile.toy, profile.paint);
  enter();
}

function enter() {
  clearTimeout(retry);
  clearTimeout(slow);
  slow = setTimeout(() => hud.toast("Finding the others"), 900);
  line.open(room, { name: profile.name || TOYS[profile.toy], toy: profile.toy, paint: profile.paint });
}

function home() {
  clearTimeout(retry);
  clearTimeout(slow);
  line.close();
  controls.on = false;
  controls.clear();
  for (const id of [...racers.keys()]) leave(id);
  round = null;
  $("status").hidden = true;
  if (shown === "shop") label(true);
}

function label(on) {
  $("start").classList.toggle("away", !on);
  $("start").inert = !on;
}

function lost(code) {
  if (code === 4001)
    return tell(
      "Still there?", "You had not moved for a while, so your toy was put back on the shelf.", "Play again", enter,
    );
  if (code === 4004)
    return tell(
      "There is a newer version", "The workshop has been rebuilt since you opened this page.", "Reload",
      () => location.reload(),
    );
  if (code === 4002) {
    if (!room.startsWith(PUBLIC))
      return tell(
        "That room is full", "Sixteen toys is all that fit on the starting line.", "Join the main race",
        () => play(PUBLIC),
      );
    room = `${PUBLIC}-${(Number(room.split("-")[1]) || 1) + 1}`;
    return enter();
  }
  tries += 1;
  if (tries > 4)
    return tell(
      "The workshop is not answering", "Your connection may have dropped, or the server may be resting.", "Try again",
      () => {
        tries = 0;
        enter();
      },
    );
  hud.toast(round ? "Reconnecting" : "Finding the others");
  retry = setTimeout(enter, 500 * 2 ** (tries - 1));
  return undefined;
}

function tell(title, text, action, fn) {
  const box = $("status"), [h, p, b] = box.children;
  home();
  label(false);
  h.textContent = title;
  p.textContent = text;
  b.textContent = action;
  b.onclick = () => {
    box.hidden = true;
    fn();
  };
  box.hidden = false;
  b.focus();
}

// Phones take the graphics back from a page that has been left for long enough.
$("c").addEventListener(
  "webglcontextlost",
  () =>
    tell(
      "The lights went out", "Your device needed its graphics for something else.", "Turn them back on",
      () => location.reload(),
    ),
);

$("play").addEventListener("click", () => play(room));
$("private").addEventListener(
  "click", () => play(Array.from({ length: 5 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join("")),
);
if (invited) {
  $("play").textContent = "Join them";
  $("private").hidden = true;
  $("hint").textContent = "You have been invited to a private room.";
  $("hint").hidden = false;
}
$("leave").addEventListener("click", () => {
  sound.play("iris");
  home();
});
$("invite").addEventListener("click", async (e) => {
  e.currentTarget.blur();
  const url = new URL(location.href);
  url.searchParams.set("room", room);
  const share = { title: "Overwound", text: "Race me: first to ring the bell.", url: url.href };
  try {
    if (TOUCH && navigator.share) await navigator.share(share);
    else {
      await navigator.clipboard.writeText(url.href);
      hud.toast("Link copied: anyone who opens it joins this room");
    }
  } catch (error) {
    if (error.name !== "AbortError") hud.toast(url.href);
  }
});

const showSound = () => {
  $("sound").setAttribute("aria-pressed", String(profile.muted));
  $("sound").setAttribute("aria-label", profile.muted ? "Turn sound on" : "Turn sound off");
};
$("sound").addEventListener("click", (e) => {
  e.currentTarget.blur();
  profile.muted = !profile.muted;
  save();
  showSound();
  sound.wake();
  sound.mute(profile.muted);
});
showSound();
addEventListener("pointerdown", () => sound.wake());
document.addEventListener("visibilitychange", () => {
  if (document.hidden) sound.sleep();
  else if (sound.ctx) sound.wake();
});
document.addEventListener("touchmove", (e) => {
  if (e.target === canvas) e.preventDefault();
}, { passive: false });

choose(profile.toy, profile.paint, true);
resize();
document.fonts.ready.then(() => {
  boxes = null;
});
requestAnimationFrame(frame);
