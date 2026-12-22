// Everything on the screen that is not in the room: the clock, the ruler, the lists.

import * as THREE from "three";
import { PAINTS } from "./rules/shared.js";

const $ = (id) => document.getElementById(id);
const make = (tag, className, text) => {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
};

const set = (e, text) => {
  if (e.textContent !== text) e.textContent = text;
};
// Keeps "Merry-Go-Round" in one piece.
const words = (text) => text.split(" ").flatMap((w, i) => (i ? [" ", make("span", "", w)] : [make("span", "", w)]));
const ending = (n) => (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");
const colour = (p) => `#${PAINTS[p.paint].toString(16).padStart(6, "0")}`;
const V = new THREE.Vector3();

export class Hud {
  // `face` gives the address of a toy's picture.
  constructor(face) {
    this.face = face;
    this.tags = new Map();
    this.marks = new Map();
    this.rank = 0;
    let d = "";
    for (let i = 0; i <= 90; i += 1) {
      const u = i / 90, a = u * 3.4 * Math.PI * 2 - Math.PI / 2, r = 2.5 + u * 19;
      d += `${i ? "L" : "M"}${(24 + Math.cos(a) * r).toFixed(2)} ${(24 + Math.sin(a) * r).toFixed(2)}`;
    }
    for (const p of document.querySelectorAll("#clock path")) p.setAttribute("d", d);
    this.wound = document.querySelector("#clock .wound");
    this.left = document.querySelector("#clock b");
    this.place = {
      box: $("place"),
      n: document.querySelector("#place b"),
      th: document.querySelector("#place i"),
      of: document.querySelector("#place span"),
    };
  }

  portrait(p, className = "face") {
    const e = make("span", className);
    e.style.setProperty("--c", colour(p));
    this.paint(e, p);
    return e;
  }

  paint(e, p) {
    if (e.dataset.done) return;
    const url = this.face(p.kind ?? p.toy, p.paint);
    if (url) {
      e.style.backgroundImage = `url(${url})`;
      e.dataset.done = "1";
    }
  }

  // ---- a new round ----

  begin(course) {
    const wood = document.querySelector("#ruler .wood");
    wood.replaceChildren(
      ...course.checks.slice(1, -1).map((c) => {
        const i = make("i");
        i.style.left = `calc(8px + ${(c.d / course.length) * 100}% - ${((c.d / course.length) * 16).toFixed(1)}px)`;
        return i;
      }),
    );
    this.rank = 0;
    set(this.place.n, "");
    set(this.place.th, "");
    set(this.place.of, "");
    this.measure();
  }

  // Where the ruler is, now that the page is this big.
  measure() {
    const { left, right, bottom, width } = $("ruler").getBoundingClientRect();
    this.wide = width;
    this.under = { left: left - 30, right: right + 30, y: bottom + 28 };
  }

  card(eyebrow, title, text = "") {
    const box = $("card");
    box.hidden = !title;
    box.classList.remove("away");
    if (!title) return;
    box.children[0].textContent = eyebrow;
    box.children[1].replaceChildren(...words(title));
    box.children[2].textContent = text;
    // Starts its entrance over again.
    box.style.animation = "none";
    void box.offsetWidth;
    box.style.animation = "";
  }

  cardAway() {
    $("card").classList.add("away");
  }

  count(text) {
    $("count").replaceChildren(...(text ? [make("b", "", text)] : []));
  }

  toast(text) {
    clearTimeout(this.timer);
    $("toast").textContent = text;
    $("toast").classList.add("show");
    this.timer = setTimeout(() => $("toast").classList.remove("show"), 2200);
  }

  // ---- every frame ----

  clock(left, limit) {
    const s = Math.max(0, Math.ceil(left));
    set(this.left, String(s));
    this.wound.style.strokeDashoffset = (1 - Math.max(0, Math.min(1, left / limit))).toFixed(4);
    $("clock").classList.toggle("late", s <= 10 && left < limit);
  }

  over(left) {
    const box = $("wound");
    if (box.hidden !== left <= 0) box.hidden = left <= 0;
    if (left > 0) box.lastChild.style.setProperty("--left", Math.min(1, left / 3.2).toFixed(3));
  }

  names(racers, me, camera, w, h) {
    for (const p of racers) {
      let tag = this.tags.get(p.id);
      if (!tag) {
        if (p === me) continue;
        tag = make("b", "", p.name);
        tag.style.setProperty("--c", colour(p));
        $("tags").append(tag);
        this.tags.set(p.id, tag);
      }
      const { x, y, z } = p.o;
      V.set(x, y + 2.05, z);
      const far = V.distanceTo(camera.position);
      V.project(camera);
      const show = p.puppet.mesh.visible && V.z < 1 && Math.abs(V.x) < 1.1 && Math.abs(V.y) < 1.1 && far < 120;
      tag.hidden = !show;
      if (!show) continue;
      const k = Math.max(0.68, Math.min(1, 24 / far)),
        px = (V.x * 0.5 + 0.5) * w,
        py = (0.5 - V.y * 0.5) * h,
        { left, right, y: under } = this.under;
      tag.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(-50%, -100%) scale(${
        k.toFixed(3)
      })`;
      // Fades a long way off, and behind the ruler.
      const clear = px > left && px < right ? (py - under) / 14 : 1;
      tag.style.opacity = Math.max(0, Math.min(1, (120 - far) / 50, clear)).toFixed(2);
    }
  }

  // ---- a few times a second ----

  // `order` is everybody, first place first.
  standings(order, me) {
    const box = document.querySelector("#ruler .racers");
    for (const p of order) {
      let e = this.marks.get(p.id);
      if (!e) {
        e = this.portrait(p, p === me ? "face me" : "face");
        e.style.transition = "transform 0.12s linear";
        box.append(e);
        this.marks.set(p.id, e);
      }
      this.paint(e, p);
      e.style.transform = `translateX(${(p.far * this.wide).toFixed(1)}px)`;
    }
    const rank = order.indexOf(me) + 1;
    const up = this.rank && rank < this.rank;
    if (rank !== this.rank) {
      set(this.place.n, String(rank));
      set(this.place.th, ending(rank));
      this.place.box.classList.remove("up");
      void this.place.box.offsetWidth;
      if (up) this.place.box.classList.add("up");
      this.rank = rank;
    }
    set(this.place.of, `of ${order.length}`);

    // The first five, or the first four and you.
    const rows = rank > 5 ? [...order.slice(0, 4), me] : order.slice(0, 5), board = $("board");
    while (board.children.length > rows.length) board.lastChild.remove();
    rows.forEach((p, i) => {
      let li = board.children[i];
      if (!li || li.dataset.id !== String(p.id)) {
        const fresh = make("li", p === me ? "me" : "");
        fresh.dataset.id = p.id;
        fresh.append(make("span"), this.portrait(p), make("span", "", p.name), make("span"));
        if (li) li.replaceWith(fresh);
        else board.append(fresh);
        li = fresh;
      }
      this.paint(li.children[1], p);
      set(li.children[0], String(order.indexOf(p) + 1));
      set(li.children[3], `${Math.floor(p.far * 100)}%`);
    });
    return up;
  }

  forget(id) {
    this.tags.get(id)?.remove();
    this.tags.delete(id);
    this.marks.get(id)?.remove();
    this.marks.delete(id);
  }

  // ---- the end of a round ----

  results(table, mine, eyebrow, title) {
    const box = $("results"), list = box.querySelector("ol");
    box.children[0].textContent = eyebrow;
    box.children[1].textContent = title;
    list.replaceChildren(...table.map((p, i) => {
      const li = make("li", p.id === mine ? "me" : "");
      const who = make("span", "who", p.name);
      if (p.robot) who.append(make("small", "", "  robot"));
      li.append(
        make("b", "", String(i + 1)), this.portrait(p), who,
        make("span", "", p.time ? `${p.time.toFixed(2)} s` : `${Math.floor(p.far * 100)}%`),
        make("span", p.wins ? "won" : "", p.wins ? String(p.wins) : ""),
      );
      return li;
    }));
    this.sheet = table;
    box.classList.toggle("many", table.length > 9);
    box.hidden = false;
    list.querySelector(".me")?.scrollIntoView({ block: "nearest" });
  }

  // Pictures that were still being taken, and how long until the next map.
  waiting(name, secs) {
    const box = $("results");
    [...box.querySelectorAll(".face")].forEach((e, i) => this.paint(e, this.sheet[i]));
    const next = box.querySelector(".next"), s = Math.max(0, Math.ceil(secs));
    if (next.dataset.at === `${name}${s}`) return;
    next.dataset.at = `${name}${s}`;
    const title = make("b");
    title.append(...words(name));
    next.replaceChildren(`Next in ${s}`, title);
  }
}
