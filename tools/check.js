// Looks for what a finished run does not show: faults in a layout, places to be stuck in, and
// anything a careless player can do that should never be possible. verify.js shows that a map
// can be finished; this is for after a change to the physics or to a set piece.
//   node tools/check.js 2000            maps 1 to 2000
//   node tools/check.js 2000 40000      two thousand of them, from 40000 on
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { availableParallelism } from "node:os";
import { BLINK, DT, EV, ST, makeToy, placeToy, pose, present, step, topUnder } from "../src/rules/physics.js";
import { makeCourse } from "../src/rules/course.js";
import { Pilot } from "../src/rules/pilot.js";

const still = { mx: 0, mz: 0, jump: false, press: false, dive: false };
const NAMES = Object.fromEntries(Object.entries(ST).map(([k, v]) => [v, k]));

// What is wrong with a layout before anybody has set foot on it.
function layout({ checks, nodes, solids }) {
  const bad = new Set();
  for (let i = 1; i < checks.length; i += 1) {
    if (checks[i].node <= checks[i - 1].node) bad.add("landings repeated or out of order");
    if (checks[i].leg - checks[i - 1].leg > 2) bad.add("landings too far apart to count");
  }
  if (checks[checks.length - 1].node !== nodes.length - 1) bad.add("the last landing is not the end");
  for (const n of nodes) for (const id of n.on) if (!solids[id]) bad.add("a step on nothing");
  solids.forEach((s, i) => {
    if (s.id !== i) bad.add("solids misnumbered");
  });
  return [...bad];
}

// Runs the right way, more or less; jumps at edges, usually; dives when it feels like it.
function careless(course, go) {
  const { checks, nodes, solids, pieces } = course, last = checks.length - 1, toy = makeToy();
  const cp = go % 3 ? Math.floor(Math.random() * last) : 0;
  placeToy(toy, course, cp, go % 16);
  const sloppy = 0.15 + Math.random() * 0.8, inp = { ...still };
  let node = checks[cp].node, wander = 0, idle = false, hold = 0, home = 0, stuck = 0, x0 = 0, y0 = 0, z0 = 0;
  const from = Math.floor(Math.random() * 400);
  for (let n = from; n < from + 3000 && !toy.done; n += 1) {
    if (toy.on >= 0) {
      for (let i = Math.min(nodes.length - 1, node + 4); i > node; i -= 1)
        if (nodes[i].on.includes(toy.on)) {
          node = i;
          break;
        }
    }
    const next = nodes[Math.min(nodes.length - 1, node + 1)],
      p = next.free && next.on.length ? solids[next.on[0]].P : next.p;
    if (n % 20 === 0) {
      wander = Math.random() < sloppy ? (Math.random() - 0.5) * 2.6 : 0;
      idle = Math.random() < 0.06;
    }
    const a = Math.atan2(p[0] - toy.x, p[2] - toy.z) + wander, sn = Math.sin(a), cs = Math.cos(a);
    const edge = toy.on >= 0 && !idle && !(toy.near || []).some((s) => {
      if (s.soft || s.hurt || (s.m && s.m.k === BLINK && !present(s, n * DT))) return false;
      pose(s, n * DT);
      return topUnder(s, toy.x + sn * 1.1, toy.z + cs * 1.1, toy.y + 0.6, toy.y - 1.2) > -Infinity;
    });
    inp.mx = idle ? 0 : sn;
    inp.mz = idle ? 0 : cs;
    inp.press = Math.random() < (edge ? 0.5 : toy.on < 0 && toy.vy < 0 ? 0.12 : 0.03);
    if (inp.press) hold = 4 + Math.random() * 20;
    inp.jump = (hold -= 1) > 0;
    inp.dive = Math.random() < 0.024 * sloppy;

    const { x, y, z, cp: was } = toy;
    step(toy, inp, course, n);
    const tell = (what) => `${what}: ${pieces[toy.leg - 1] ?? "start"}, ${NAMES[toy.st]}`;
    if (![toy.x, toy.y, toy.z, toy.vx, toy.vy, toy.vz, toy.yaw].every(Number.isFinite)) return tell("not a number");
    if (toy.cp < was) return tell("a landing lost");
    if (toy.ev & EV.BACK) {
      node = checks[toy.cp].node;
      const c = { ...toy };
      for (let i = 1; i < 60 && c.on < 0; i += 1) step(c, still, course, n + i);
      if (c.on < 0) return tell("put back over nothing");
    } else if (Math.hypot(toy.x - x, toy.y - y, toy.z - z) > 2.2) return tell("moved too far at once");
    // Off the ground and not getting anywhere. Fans and drums are meant to do that.
    const loose = toy.on < 0 && toy.st !== ST.GONE && toy.st !== ST.FLAT && toy.st !== ST.RAIL;
    const aloft = toy.ev & (EV.BOUNCE | EV.FLY | EV.KICK) || pieces[toy.leg - 1] === "fan" || pieces[toy.leg] === "fan";
    if (!loose || aloft || Math.hypot(toy.x - x0, toy.y - y0, toy.z - z0) > 2) {
      stuck = 0;
      x0 = toy.x;
      y0 = toy.y;
      z0 = toy.z;
    } else if ((stuck += DT) > 3) return tell("left hanging");
    if (toy.on >= 0 && solids[toy.on].skin === "finish" && (home += DT) > 12)
      return tell("home, and it does not count");
  }
  return null;
}

// A robot of the kind the server runs should never stand about for long.
function robot(course, go) {
  const toy = makeToy();
  placeToy(toy, course, 0, (go * 5) % 16);
  const pilot = new Pilot(
    course, [{ pace: 0.8, clumsy: 0.1, tries: 2 }, { pace: 0.94, clumsy: 0.13, tries: 2 }][go % 2],
  );
  pilot.pause = Math.floor(Math.random() * 45);
  let since = 0, at = 0;
  for (let n = -60; n < 130 / DT && !toy.done; n += 1) {
    step(toy, pilot.think(toy, n), course, n);
    if (pilot.i !== at) {
      at = pilot.i;
      since = n;
    }
    if ((n - since) * DT > 25) return `robot stuck: ${course.pieces[toy.leg - 1] ?? "start"}`;
  }
  return null;
}

if (!isMainThread) {
  for (const number of workerData) {
    const course = makeCourse(number), found = layout(course);
    for (let go = 0; go < 9; go += 1) found.push(careless(course, go));
    for (let go = 0; go < 3; go += 1) found.push(robot(course, go));
    parentPort.postMessage({ number, found: found.filter(Boolean) });
  }
} else {
  const count = Number(process.argv[2] || 1000),
    from = Number(process.argv[3] || 1),
    width = Math.min(Math.floor(availableParallelism() * 0.75), 48);
  const by = new Map();
  let maps = 0;
  await Promise.all(Array.from({ length: width }, (_, w) => new Promise((done, fail) => {
    const worker = new Worker(new URL(import.meta.url), {
      workerData: Array.from({ length: count }, (_, i) => from + i).filter((_, i) => i % width === w),
    });
    worker.on("error", fail);
    worker.on("exit", done);
    worker.on("message", ({ number, found }) => {
      maps += 1;
      for (const what of found) by.set(what, [...(by.get(what) || []), number]);
    });
  })));
  console.log(`${maps} maps, ${maps * 9} careless players and ${maps * 3} robots: ${by.size ? "" : "nothing wrong"}`);
  for (const [what, list] of [...by].sort((a, b) => b[1].length - a[1].length))
    console.log(`  ${list.length}  ${what}  (maps ${list.slice(0, 6).join(", ")})`);
  if (by.size) process.exitCode = 1;
}
