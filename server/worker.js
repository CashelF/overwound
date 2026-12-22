// The room server. It keeps the clock, deals the maps, passes everyone's position to
// everyone else and says who won. Each browser runs its own toy; the robots are run here.

import { DurableObject } from "cloudflare:workers";
import {
  INTRO_MS,
  MAX_PLAYERS,
  PAINTS,
  RESULTS_MS,
  ROBOT_NAMES,
  TICK_MS,
  TOYS,
  VERSION,
  planOf,
  tidyName,
} from "../src/rules/shared.js";
import { DT, EV, makeToy, placeToy, progressAt, step } from "../src/rules/physics.js";
import { makeCourse } from "../src/rules/course.js";
import { Pilot } from "../src/rules/pilot.js";
import { MAP_COUNT, parOf } from "../src/rules/maps.js";

// Rooms are billed while a socket is open, so quiet players are let go.
const IDLE_MS = 100000;
const HELLO_MS = 5000;
const MAX_MESSAGES_PER_SECOND = 40;
const FEWEST = 3; // racers; robots make up the number
// Two toys can reach the bell at once, and one may be further from here than the other.
const PHOTO_MS = 350;
// Every robot can do any map. How well they choose to is another matter. `lead` is how far ahead of the
// people they go, as a share of the course.
const ROBOTS = [
  { pace: 0.8, clumsy: 0.1, lead: 0.05 },
  { pace: 0.88, clumsy: 0.06, lead: 0.1 },
  { pace: 0.94, clumsy: 0.13, lead: 0.07 },
];
const AFTER_YOU = -0.005;

// Everyone has a place of their own on a landing, or two who wait there would stand inside each other.
const mark = makeToy();
const ownPlace = (course, { cp, spot, on }) => {
  placeToy(mark, course, cp, spot);
  return { on: [on], p: [mark.x, mark.y, mark.z] };
};

const ORIGIN = /^https:\/\/(www\.)?cashel\.dev$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const ROOM_PATH = /^\/r\/([a-z0-9-]{1,24})$/;

const rand = (min, max) => min + Math.random() * (max - min);
const any = (n) => Math.floor(Math.random() * n);
const whole = (v, n) => Math.abs(Math.round(Number(v) || 0)) % n;
const short = (v, k = 100) => Math.round(v * k) / k;
// What the others need to know about: the rest they can see for themselves.
const TOLD = EV.JUMP | EV.SPRING | EV.DIVE | EV.LAND | EV.BOUNCE | EV.HIT | EV.GONE | EV.BACK | EV.CHECK | EV.KEY |
  EV.KICK | EV.FLY | EV.BOOST | EV.FINISH;

export default {
  async fetch(request, env) {
    const match = new URL(request.url).pathname.match(ROOM_PATH);
    if (!match) return new Response("overwound\n");
    const origin = request.headers.get("Origin") || "";
    // DEV_ANY_ORIGIN is only ever set by `wrangler dev --var`, to play from another device.
    if (!env.DEV_ANY_ORIGIN && !ORIGIN.test(origin)) return new Response("Forbidden.\n", { status: 403 });
    if (request.headers.get("Upgrade") !== "websocket") return new Response("Expected a WebSocket.\n", { status: 426 });
    return env.ROOMS.get(env.ROOMS.idFromName(match[1])).fetch(request);
  },
};

export class Room extends DurableObject {
  players = new Map();
  sockets = new Map();
  nextId = 1;
  timer = null;
  phase = "idle";
  round = 0;
  next = 0;
  wings = [];

  constructor(ctx, env) {
    super(ctx, env);
    // The only thing a room remembers is which map it is up to, so that none comes round
    // again until every one of them has been played.
    ctx.blockConcurrencyWhile(async () => {
      this.map = (await ctx.storage.get("map")) ?? any(MAP_COUNT);
    });
  }

  async fetch() {
    const [client, server] = Object.values(new WebSocketPair());
    server.accept();
    const reply = new Response(null, { status: 101, webSocket: client });
    if (this.humans() >= MAX_PLAYERS) {
      server.close(4002, "full");
      return reply;
    }
    const session = { player: null, windowStart: 0, messages: 0 };
    this.sockets.set(server, session);
    setTimeout(() => {
      if (!session.player) this.drop(server, 4001, "idle");
    }, HELLO_MS);
    server.addEventListener("message", (event) => this.receive(server, session, event.data));
    server.addEventListener("close", () => this.drop(server));
    server.addEventListener("error", () => this.drop(server));
    return reply;
  }

  // ---- people ---------------------------------------------------------------------------

  humans() {
    let count = 0;
    for (const p of this.players.values()) if (!p.robot) count += 1;
    return count;
  }

  send(socket, message) {
    try {
      socket.send(JSON.stringify(message));
    } catch {
      this.drop(socket);
    }
  }

  broadcast(message) {
    const text = JSON.stringify(message);
    for (const [socket, session] of this.sockets) {
      if (!session.player) continue;
      try {
        socket.send(text);
      } catch {
        this.drop(socket);
      }
    }
  }

  describe(p) {
    return {
      id: p.id,
      name: p.name,
      toy: p.toy,
      paint: p.paint,
      spot: p.spot,
      robot: Boolean(p.robot),
      wins: p.wins,
      at: p.at,
    };
  }

  add(name, toy, paint, robot = null) {
    // Two of the same toy are told apart by their paint.
    const worn = (c) => [...this.players.values()].some((p) => p.toy === toy && p.paint === c);
    for (let i = 0; i < PAINTS.length && worn(paint); i += 1) paint = (paint + 1) % PAINTS.length;
    const spots = new Set([...this.players.values()].map((p) => p.spot));
    let spot = 0;
    while (spots.has(spot)) spot += 1;
    const player = {
      id: this.nextId++,
      name,
      toy,
      paint,
      spot,
      robot,
      wins: 0,
      seen: Date.now(),
      squeaked: 0,
      at: null,
      ev: 0,
      fresh: false,
      ...this.line(),
    };
    this.players.set(player.id, player);
    if (robot) this.board(player);
    this.broadcast({ t: "join", p: this.describe(player) });
    return player;
  }

  // How everybody stands before they have gone anywhere.
  line() {
    return { cp: 0, far: 0, done: 0, moved: 0 };
  }

  remove(player) {
    if (this.players.delete(player.id)) this.broadcast({ t: "leave", id: player.id });
  }

  // Robots make up the numbers in a quiet room, and step aside as people arrive. Once a round
  // is decided they stay for the podium, and the next one starts with the right number.
  crew() {
    if (this.photo || this.phase === "results") return;
    const humans = this.humans();
    const wanted = humans === 0 ? 0 : Math.max(0, FEWEST - humans);
    const robots = [...this.players.values()].filter((p) => p.robot);
    while (robots.length > wanted) this.remove(robots.pop());
    ROBOTS.forEach((robot, i) => {
      if (robots.length >= wanted || robots.some((p) => p.name === ROBOT_NAMES[i])) return;
      const free = TOYS.map((_, k) => k).filter((k) => ![...this.players.values()].some((p) => p.toy === k));
      robots.push(
        this.add(ROBOT_NAMES[i], free.length ? free[any(free.length)] : any(TOYS.length), any(PAINTS.length), robot),
      );
    });
  }

  drop(socket, code, reason) {
    const session = this.sockets.get(socket);
    if (!session) return;
    this.sockets.delete(socket);
    try {
      socket.close(code || 1000, reason || "bye");
    } catch {
      // The socket was already closed.
    }
    if (session.player) this.remove(session.player);
    if (this.humans() === 0) this.stop();
    else if (session.player) this.crew();
  }

  stop() {
    clearInterval(this.timer);
    this.timer = null;
    this.phase = "idle";
    this.players.clear();
    this.course = null;
  }

  receive(socket, session, data) {
    const now = Date.now();
    if (now - session.windowStart > 1000) {
      session.windowStart = now;
      session.messages = 0;
    }
    session.messages += 1;
    if (session.messages > MAX_MESSAGES_PER_SECOND) return this.drop(socket, 4003, "slow down");
    if (typeof data !== "string" || data.length > 300) return;
    let message;
    try {
      message = JSON.parse(data);
    } catch {
      return;
    }
    if (!message || typeof message !== "object") return;
    const { player } = session;
    if (Array.isArray(message)) {
      if (player) this.moved(player, message, now);
    } else if (message.t === "ping") {
      this.send(socket, { t: "pong", c: Number(message.c) || 0, now });
    } else if (message.t === "hi" && !player) {
      this.welcome(socket, session, message, now);
    } else if (message.t === "e" && player && now - player.squeaked > 300) {
      player.squeaked = player.seen = now;
      this.broadcast({ t: "e", id: player.id });
    }
  }

  welcome(socket, session, message, now) {
    if (message.v !== VERSION) return this.drop(socket, 4004, "out of date");
    if (this.humans() >= MAX_PLAYERS) return this.drop(socket, 4002, "full");
    const player = this.add(
      tidyName(message.name) || "Nobody", whole(message.toy, TOYS.length), whole(message.paint, PAINTS.length),
    );
    if (this.timer) this.crew();
    else {
      this.start(now);
      this.timer = setInterval(() => this.tick(), TICK_MS);
    }
    session.player = player;
    this.send(socket, {
      t: "welcome",
      id: player.id,
      now,
      players: [...this.players.values()].map((p) => this.describe(p)),
      ...this.state(),
    });
  }

  state() {
    const { map, startsAt, limit, phase, round, table, endsAt, why, next } = this;
    return { phase, map, startsAt, limit, round, ...(phase === "results" ? { table, endsAt, why, next } : {}) };
  }

  // ---- racing ---------------------------------------------------------------------------

  // [tick, x, y, z, yaw, vx, vy, vz, state, solid underfoot, checkpoint, what happened]
  moved(player, m, now) {
    if (this.phase !== "race" || player.done || m.length !== 12 || !m.every(Number.isFinite)) return;
    const { course } = this;
    const [n, x, y, z, , , , , st, on, cp, ev] = m;
    // A sample from the round before, or from a clock that is wrong.
    if (Math.abs(n * DT * 1000 - (now - this.startsAt)) > 1500) return;
    const was = player.at;
    if (!was || Math.hypot(x - was[1], y - was[2], z - was[3]) > 0.05) player.seen = now;
    if (was && !(ev & EV.BACK)) {
      // Nothing in the workshop goes faster than this, a cannon included.
      const reach = 45 * Math.max(0.1, (n - was[0]) * DT) + 4;
      if (n < was[0] || Math.hypot(x - was[1], y - was[2], z - was[3]) > reach) return;
    }
    // One landing after another, and you have to have been there.
    const next = course.checks[Math.round(cp)];
    if (cp > player.cp && cp <= player.cp + 3 && next && Math.hypot(x - next.x, y - next.y, z - next.z) < 12)
      player.cp = cp;
    player.at = [
      Math.round(n), short(x), short(y), short(z), ...m.slice(4, 8).map((v) => short(v)), whole(st, 16),
      on < 0 ? -1 : whole(on, course.solids.length), player.cp, 0,
    ];
    player.ev |= ev & TOLD;
    player.fresh = true;
    this.measure(player, x, y, z);
    if (player.cp === course.checks.length - 1) this.finish(player, n);
  }

  measure(player, x, y, z) {
    player.far = Math.max(
      player.done ? 1 : 0, Math.min(1, progressAt(this.course, x, y, z, player.cp) / this.course.length),
    );
  }

  finish(player, n) {
    if (player.done) return;
    player.done = Math.max(1, n);
    player.far = 1;
    this.photo ||= Date.now() + PHOTO_MS;
  }

  // Puts a robot on the line.
  board(p) {
    if (!this.course) return;
    p.body = makeToy();
    placeToy(p.body, this.course, 0, p.spot);
    p.pilot = new Pilot(this.course, { ...p.robot, tries: 2 });
    p.ticks = Math.max(-60, Math.floor((Date.now() - this.startsAt) / 1000 / DT));
    p.pilot.pause = Math.max(0, p.ticks) + Math.floor(rand(4, 40));
  }

  run(p, until, front) {
    const { course } = this;
    const { body, pilot } = p;
    for (; p.ticks < until; p.ticks += 1) {
      const n = p.ticks;
      // It is too polite to get far ahead: it waits on a landing for the best of the people, and on the
      // last one until they have gone by.
      const lead = body.cp === course.checks.length - 2 ? AFTER_YOU : p.robot.lead;
      const here = body.on >= 0 && !body.done && pilot.i === course.checks[body.cp].node;
      const waits = here && p.far > front + lead;
      if (waits) {
        pilot.plan = null;
        pilot.pause = n + 20;
      }
      step(body, waits ? pilot.hold(body, n, ownPlace(course, body)) : pilot.think(body, n), course, n);
      p.ev |= body.ev & TOLD;
      if (body.done && !p.done) {
        p.cp = body.cp;
        this.finish(p, n);
      }
    }
    p.cp = body.cp;
    this.measure(p, body.x, body.y, body.z);
    p.at = [
      p.ticks, short(body.x), short(body.y), short(body.z), short(body.yaw), short(body.vx), short(body.vy),
      short(body.vz), body.st, body.on, body.cp, 0,
    ];
    p.fresh = true;
  }

  tick() {
    const now = Date.now();
    if (this.phase === "results") {
      if (now >= this.endsAt) this.start(now);
    } else {
      const until = Math.floor((now - this.startsAt) / 1000 / DT);
      if (this.phase === "intro" && until >= -90) this.phase = "race";
      if (this.phase === "race") {
        let front = 0;
        for (const p of this.players.values()) if (!p.robot) front = Math.max(front, p.far);
        for (const p of this.players.values()) if (p.robot) this.run(p, until, front);
        this.report();
        if (this.photo ? now >= this.photo : now >= this.startsAt + this.limit) this.end(now);
      }
    }
    for (const [socket, session] of [...this.sockets])
      if (session.player && now - session.player.seen > IDLE_MS) this.drop(socket, 4001, "idle");
  }

  // Everyone who has moved since the last time.
  report() {
    const list = [];
    for (const p of this.players.values()) {
      if (!p.fresh || !p.at) continue;
      p.fresh = false;
      p.at[11] = p.ev;
      p.ev = 0;
      list.push([p.id, ...p.at, Math.round(p.far * 1000)]);
    }
    if (list.length) this.broadcast(["s", ...list]);
  }

  // Picks the next map, from a room of the workshop nobody has just been in.
  deal() {
    let map = this.map;
    for (let tries = 0; tries < 400; tries += 1) {
      map = (map % MAP_COUNT) + 1;
      const { wing } = planOf(map);
      if (!parOf(map) || this.wings.includes(wing)) continue;
      this.wings = [...this.wings, wing].slice(-11);
      break;
    }
    this.ctx.storage.put("map", map);
    return map;
  }

  start(now) {
    this.map = this.next || this.deal();
    this.next = 0;
    this.course = makeCourse(this.map);
    this.phase = "intro";
    this.round += 1;
    this.startsAt = now + INTRO_MS;
    // Time enough for anybody who keeps going. A robot in a hurry needs about half of it.
    this.limit = Math.round(Math.min(130, Math.max(70, parOf(this.map) * 1.85 + 12))) * 1000;
    this.photo = 0;
    for (const p of this.players.values()) {
      Object.assign(p, this.line(), { at: null, ev: 0, fresh: false });
      if (p.robot) this.board(p);
    }
    this.crew();
    this.broadcast({ t: "round", now, ...this.state() });
  }

  end(now) {
    this.report();
    const order = [...this.players.values()].sort((a, b) => (a.done && b.done ? a.done - b.done : b.far - a.far));
    this.why = order[0]?.done ? "bell" : "clock";
    if (order.length && order[0].far > 0) order[0].wins += 1;
    this.table = order.map((p) => ({
      id: p.id,
      name: p.name,
      toy: p.toy,
      paint: p.paint,
      robot: Boolean(p.robot),
      time: p.done ? p.done * DT : 0,
      far: Math.round(p.far * 1000) / 1000,
      wins: p.wins,
    }));
    this.phase = "results";
    this.endsAt = now + RESULTS_MS;
    this.next = this.deal(); // said early, so that every browser can start building it
    this.broadcast({ t: "over", now, ...this.state() });
  }
}
