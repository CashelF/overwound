// The line to the room server, and the clock that everybody shares.

import { VERSION } from "./rules/shared.js";

const SERVER = /(^|\.)cashel\.dev$/.test(location.hostname)
  ? "wss://overwound.cashels-account.workers.dev"
  : `${location.protocol === "https:" ? "wss" : "ws"}://${location.hostname}:8791`;

export class Line {
  // `hear` is given every message, `lost` the code the line was closed with.
  constructor(hear, lost) {
    this.hear = hear;
    this.lost = lost;
    this.socket = null;
    this.ahead = null; // how far the server's clock is ahead of this page's
    this.trips = [];
  }

  open(room, me) {
    clearInterval(this.pinging);
    this.trips = [];
    this.ahead = null;
    const socket = new WebSocket(`${SERVER}/r/${room}`);
    this.socket = socket;
    socket.onopen = () => {
      this.send({ t: "hi", v: VERSION, ...me });
      const ping = () => this.send({ t: "ping", c: performance.now() });
      for (const wait of [0, 150, 400, 900]) setTimeout(ping, wait);
      this.pinging = setInterval(ping, 4000);
    };
    socket.onmessage = (event) => {
      if (this.socket !== socket) return;
      const m = JSON.parse(event.data);
      if (m.t === "pong") this.pong(m);
      else {
        // Good enough to be going on with, until the first ping comes back.
        if (m.now && this.ahead === null) this.ahead = this.goal = m.now - performance.now();
        this.hear(m);
      }
    };
    socket.onclose = (event) => {
      if (this.socket !== socket) return;
      this.close();
      this.lost(event.code);
    };
  }

  close() {
    clearInterval(this.pinging);
    const { socket } = this;
    this.socket = null;
    if (socket) socket.close();
  }

  // The quickest of the last few round trips says the most about the server's clock.
  pong(m) {
    const now = performance.now(), trip = now - m.c;
    this.trips = [...this.trips, { trip, ahead: m.now + trip / 2 - now }].slice(-8);
    this.goal = this.trips.reduce((a, b) => (b.trip < a.trip ? b : a)).ahead;
    if (this.ahead === null || Math.abs(this.goal - this.ahead) > 120) this.ahead = this.goal;
  }

  // Small corrections are eased in, so that no machine ever jumps.
  settle(dt) {
    if (this.ahead === null) return;
    const d = this.goal - this.ahead, most = dt * 24;
    this.ahead += Math.max(-most, Math.min(most, d));
  }

  // The time by the server's clock.
  now() {
    return performance.now() + (this.ahead || 0);
  }

  send(message) {
    if (this.socket && this.socket.readyState === 1) this.socket.send(JSON.stringify(message));
  }
}
