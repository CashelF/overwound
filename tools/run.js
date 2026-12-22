// One robot, one map, start to finish. Used by verify.js and by hand:
//   node tools/run.js 42            map 42
//   node tools/run.js 42 gears      a map made only of gears
import { makeCourse } from "../src/rules/course.js";
import { DT, EV, makeToy, placeToy, step } from "../src/rules/physics.js";
import { Pilot } from "../src/rules/pilot.js";

export function race(course, { limit = 240, options = {}, onStep } = {}) {
  const toy = makeToy();
  placeToy(toy, course, 0, 2);
  const pilot = new Pilot(course, options);
  const falls = [];
  const legs = [];
  for (let n = -30; n < limit / DT; n += 1) {
    const inp = pilot.think(toy, n);
    const { cp } = toy;
    step(toy, inp, course, n);
    if (onStep) onStep(toy, n, inp, pilot);
    if (toy.cp !== cp) legs.push(n * DT);
    if (toy.ev & (EV.GONE | EV.HIT | EV.FLAT))
      falls.push({
        leg: toy.leg,
        node: pilot.i,
        t: n * DT,
        how: toy.ev & EV.HIT ? "hit" : toy.ev & EV.FLAT ? "flat" : "fell",
      });
    if (toy.done) return { ok: true, time: n * DT, falls, legs, sims: pilot.sims };
    const stuck = pilot.waited > 80;
    if (stuck || falls.length > 12)
      return {
        ok: false,
        time: n * DT,
        falls,
        legs,
        node: pilot.i,
        leg: toy.leg,
        why: stuck ? "stuck" : "falls",
        sims: pilot.sims,
      };
  }
  return { ok: false, time: limit, falls, legs, node: pilot.i, leg: toy.leg, why: "slow", sims: pilot.sims };
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const number = Number(process.argv[2] || 1);
  const only = process.argv.slice(3);
  const course = makeCourse(number, only.length ? only : undefined);
  const t = performance.now();
  const r = race(course);
  console.log(course.pieces.map((p, i) => `${p}@${r.legs[i] ? r.legs[i].toFixed(1) : "-"}`).join(" "));
  console.log(
    r.ok ? "finished" : `FAILED ${r.why} at node ${r.node} leg ${r.leg} (${course.pieces[r.leg - 1]})`,
    `${r.time.toFixed(1)}s`, `${r.falls.length} falls`, `${r.sims} looks`, `${(performance.now() - t).toFixed(0)} ms`,
    `length ${course.length.toFixed(0)}`,
  );
  if (r.falls.length)
    console.log(
      r.falls.slice(0, 12).map((f) =>
        `${f.how} leg ${f.leg} (${course.pieces[f.leg - 1]}) node ${f.node} t ${f.t.toFixed(1)}`
      ).join("\n"),
    );
}
