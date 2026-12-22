// People to play with, for testing: each connects like a browser and runs the real physics.
//   node tools/crowd.js 5                      five of them, in the main room
//   node tools/crowd.js 3 --room test --pace 0.8 --clumsy 0.2 --secs 60
import { SEND_MS, VERSION } from "../src/rules/shared.js";
import { DT, makeToy, placeToy, step } from "../src/rules/physics.js";
import { makeCourse } from "../src/rules/course.js";
import { Pilot } from "../src/rules/pilot.js";

const arg = (name, d) => {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? d : process.argv[i + 1];
};

const count = Number(process.argv[2] || 3);
const url = `${arg("server", "ws://127.0.0.1:8791")}/r/${arg("room", "main")}`;
const pace = Number(arg("pace", 0.9)), clumsy = Number(arg("clumsy", 0.05)), secs = Number(arg("secs", 0));
const NAMES = [
  "Ada", "Bram", "Cleo", "Dov", "Edie", "Finn", "Greta", "Hugo", "Iris", "Jules", "Kit", "Lena", "Milo", "Nora", "Otto",
];

const courses = new Map();
const courseOf = (n) => {
  if (!courses.has(n)) courses.set(n, makeCourse(n));
  return courses.get(n);
};

const quiet = process.argv.includes("--quiet");
const say = (...a) => {
  if (!quiet) console.log(((performance.now()) / 1000).toFixed(1).padStart(6), ...a);
};

function join(i) {
  const ws = new WebSocket(url);
  const me = {
    name: NAMES[i % NAMES.length],
    id: 0,
    offset: 0,
    best: 1e9,
    toy: makeToy(),
    sent: 0,
    got: 0,
    ev: 0,
    pilot: null,
    spots: new Map(),
  };
  const now = () => Date.now() + me.offset;
  const begin = (r) => {
    if (r.phase === "results" || me.map === r.map) return;
    me.map = r.map;
    me.startsAt = r.startsAt;
    me.course = courseOf(r.map);
    placeToy(me.toy, me.course, 0, me.spot);
    Object.assign(me.toy, { done: false, keys: 0, cp: 0 });
    me.pilot = new Pilot(me.course, { pace: pace + Math.random() * 0.1, clumsy });
    me.tick = Math.max(-60, Math.floor((now() - me.startsAt) / 1000 / DT));
    me.told = false;
    me.pilot.pause = Math.max(0, me.tick) + 10 + Math.random() * 30;
    if (i === 0)
      say(
        `round: map ${r.map}, limit ${r.limit / 1000}s, starts in ${((r.startsAt - now()) / 1000).toFixed(1)}s, ${
          me.course.pieces.join(" ")
        }`,
      );
  };
  ws.addEventListener("open", () => {
    ws.send(JSON.stringify({ t: "hi", v: VERSION, name: me.name, toy: i % 10, paint: (i * 3) % 10 }));
    const ping = () => ws.readyState === 1 && ws.send(JSON.stringify({ t: "ping", c: Date.now() }));
    ping();
    setInterval(ping, 3000);
  });
  ws.addEventListener("close", (e) => {
    say(me.name, "closed", e.code, e.reason);
    me.gone = true;
  });
  ws.addEventListener("error", () => say(me.name, "error"));
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data);
    me.got += e.data.length;
    if (Array.isArray(m)) {
      me.snaps = (me.snaps || 0) + 1;
      if (i === 0) { for (const p of m.slice(1)) me.spots.set(p[0], p); }
      return;
    }
    if (m.t === "pong") {
      const rtt = Date.now() - m.c;
      if (rtt <= me.best + 2) {
        me.best = rtt;
        me.offset = m.now + rtt / 2 - Date.now();
      }
    }
    if (m.t === "welcome") {
      me.id = m.id;
      me.spot = m.players.find((p) => p.id === m.id).spot;
      if (i === 0) say("in with", m.players.map((p) => p.name).join(", "), "phase", m.phase);
    }
    if (m.t === "join" && i === 0) say("joined:", m.p.name);
    if (m.t === "leave" && i === 0) say("left:", m.id);
    if (m.t === "round" || m.t === "welcome") begin(m);
    if (m.t === "over") {
      me.map = 0;
      if (i === 0)
        say(
          `over by the ${m.why}:`,
          m.table.map((r) =>
            `${r.name} ${r.time ? `${r.time.toFixed(2)}s` : `${Math.round(r.far * 100)}%`}${
              r.wins ? ` (${r.wins} won)` : ""
            }`
          ).join(", "),
        );
    }
  });
  setInterval(() => {
    if (!me.map || me.gone) return;
    const until = Math.floor((now() - me.startsAt) / 1000 / DT);
    for (; me.tick < until; me.tick += 1) {
      step(me.toy, me.pilot.think(me.toy, me.tick), me.course, me.tick);
      me.ev |= me.toy.ev;
    }
    if (me.tick < 0 || me.told || performance.now() - me.sent < SEND_MS - 8) return;
    me.sent = performance.now();
    const t = me.toy, r = (v) => Math.round(v * 100) / 100;
    if (ws.readyState === 1)
      ws.send(
        JSON.stringify([me.tick, r(t.x), r(t.y), r(t.z), r(t.yaw), r(t.vx), r(t.vy), r(t.vz), t.st, t.on, t.cp, me.ev]),
      );
    me.ev = 0;
    if (t.done) me.told = true;
  }, 1000 / 60);
  return me;
}

const crowd = Array.from({ length: count }, (_, i) => join(i));
if (secs)
  setTimeout(() => {
    say("bytes in, first client:", crowd[0].got, "snapshots:", crowd[0].snaps, "ping", crowd[0].best);
    process.exit(0);
  }, secs * 1000);
