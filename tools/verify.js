// Drives a robot over every map and keeps the ones it can finish, with how long it took.
//   node tools/verify.js 20000            write maps.js for maps 1 to 20000
//   node tools/verify.js 2000 --dry       only report
import { Worker, isMainThread, parentPort } from "node:worker_threads";
import { availableParallelism } from "node:os";
import { writeFileSync } from "node:fs";

if (!isMainThread) {
  const { makeCourse } = await import("../src/rules/course.js");
  const { race } = await import("./run.js");
  const drive = (n) => {
    try {
      const course = makeCourse(n);
      const r = race(course, { limit: 150 });
      return ({
        n,
        ok: r.ok && r.falls.length < 3,
        time: r.time,
        why: r.ok ? "falls" : r.why,
        at: r.ok ? course.pieces[r.falls[0]?.leg - 1] : course.pieces[r.leg - 1],
        length: course.length,
        pieces: course.pieces.length,
        falls: r.falls.map((f) => course.pieces[f.leg - 1]),
      });
    } catch (e) {
      return ({
        n,
        ok: false,
        time: 0,
        why: String(e.message).slice(0, 60),
        at: "layout",
        length: 0,
        pieces: 0,
        falls: [],
      });
    }
  };
  parentPort.on("message", (batch) => (batch ? parentPort.postMessage(batch.map(drive)) : process.exit(0)));
  parentPort.postMessage([]);
} else {
  const count = Number(process.argv[2] || 1000);
  const dry = process.argv.includes("--dry");
  const width = Math.min(Math.floor(availableParallelism() * 0.75), 48);
  const started = performance.now();
  let next = 1;
  const all = [];
  await Promise.all(Array.from({ length: width }, () => new Promise((done, fail) => {
    const w = new Worker(new URL(import.meta.url));
    w.on("error", fail);
    w.on("message", (out) => {
      all.push(...out);
      if (next > count) {
        w.postMessage(null);
        done();
        return;
      }
      const batch = [];
      while (batch.length < 8 && next <= count) batch.push(next++);
      w.postMessage(batch);
    });
  })));
  all.sort((a, b) => a.n - b.n);
  const good = all.filter((r) => r.ok);
  const times = good.map((r) => r.time).sort((a, b) => a - b);
  const at = (q) => times[Math.floor(q * (times.length - 1))]?.toFixed(1);
  console.log(
    `${good.length} of ${count} finished (${((good.length / count) * 100).toFixed(1)}%) in ${
      ((performance.now() - started) / 1000).toFixed(1)
    }s on ${width} threads`,
  );
  console.log(
    `robot times: fastest ${at(0)}  quarter ${at(0.25)}  middle ${at(0.5)}  three quarters ${at(0.75)}  slowest ${
      at(1)
    }`,
  );
  const why = {};
  for (const r of all) if (!r.ok) why[`${r.why} in ${r.at}`] = (why[`${r.why} in ${r.at}`] || 0) + 1;
  console.log(Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 24).map(([k, v]) => `  ${v}  ${k}`).join("\n"));
  const falls = {};
  for (const r of all) for (const f of r.falls) falls[f] = (falls[f] || 0) + 1;
  console.log(
    "falls:", Object.entries(falls).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `${k} ${v}`).join(", "),
  );
  if (process.argv.includes("--list"))
    console.log(all.filter((r) => !r.ok).slice(0, 30).map((r) => `${r.n}:${r.why}@${r.at}`).join(" "));
  if (!dry) {
    // One character a map: how long the robot took, in steps of two seconds, or "." if it failed.
    const code = all.map((r) => (r.ok ? String.fromCharCode(48 + Math.min(74, Math.round(r.time / 2))) : ".")).join("")
      .replaceAll("\\", "[");
    writeFileSync(
      new URL("../src/rules/maps.js", import.meta.url),
      `// Written by tools/verify.js: every map a robot has finished with the real physics, and how
// long it took. One character for each map, in steps of two seconds; "." is a map left out.
const PARS = "${code}";

export const MAP_COUNT = PARS.length;
export const parOf = (number) => {
  const c = PARS.charCodeAt(number - 1);
  return c === 46 || Number.isNaN(c) ? 0 : (c - 48) * 2;
};
`,
    );
    console.log("wrote maps.js");
  }
}
