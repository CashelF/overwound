// Keys, thumbs and game pads, all turned into the same few numbers.

const KEYS = {
  KeyW: "up",
  ArrowUp: "up",
  KeyS: "down",
  ArrowDown: "down",
  KeyA: "left",
  ArrowLeft: "left",
  KeyD: "right",
  ArrowRight: "right",
  Space: "jump",
  ShiftLeft: "dive",
  ShiftRight: "dive",
  KeyE: "dive",
  KeyQ: "squeak",
};

const REACH = 52; // how far a thumb moves for full speed

export class Controls {
  constructor(canvas, pads) {
    this.on = false;
    this.down = new Set();
    this.x = this.y = 0; // which way, right and forward, no longer than 1
    this.press = this.dive = this.squeak = false; // since they were last used up
    this.lookX = this.lookY = 0; // how far the view has been dragged
    this.stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 };
    this.drag = { id: null, x: 0, y: 0 };
    this.pad = {};
    this.pads = pads;
    this.held = new Set();

    addEventListener("keydown", (e) => {
      const key = KEYS[e.code];
      if (!this.on || !key || e.metaKey || e.ctrlKey || e.altKey || e.target.tagName === "INPUT") return;
      e.preventDefault();
      if (!e.repeat) {
        this.down.add(key);
        this.touch(key);
      }
    });
    addEventListener("keyup", (e) => {
      if (KEYS[e.code]) this.down.delete(KEYS[e.code]);
    });
    addEventListener("blur", () => this.clear());

    canvas.addEventListener("pointerdown", (e) => {
      if (!this.on) return;
      const thumb = e.pointerType === "touch" && e.clientX < innerWidth * 0.5;
      if (thumb && this.stick.id === null) {
        Object.assign(this.stick, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 });
        this.draw();
      } else if (this.drag.id === null) Object.assign(this.drag, { id: e.pointerId, x: e.clientX, y: e.clientY });
    });
    addEventListener("pointermove", (e) => {
      if (e.pointerId === this.stick.id) {
        let x = e.clientX - this.stick.ox, y = e.clientY - this.stick.oy;
        const far = Math.hypot(x, y);
        if (far > REACH) {
          x *= REACH / far;
          y *= REACH / far;
        }
        this.stick.x = x / REACH;
        this.stick.y = y / REACH;
        this.draw();
      } else if (e.pointerId === this.drag.id) {
        const k = e.pointerType === "touch" ? 0.007 : 0.005;
        this.lookX += (e.clientX - this.drag.x) * k;
        this.lookY += (e.clientY - this.drag.y) * k;
        this.drag.x = e.clientX;
        this.drag.y = e.clientY;
      }
    });
    for (const type of ["pointerup", "pointercancel"])
      addEventListener(type, (e) => {
        if (e.pointerId === this.stick.id) {
          Object.assign(this.stick, { id: null, x: 0, y: 0 });
          this.draw();
        }
        if (e.pointerId === this.drag.id) this.drag.id = null;
      });
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());

    // The buttons on a phone. A thumb can slide from one to the other.
    for (const [name, button] of Object.entries(pads.buttons)) {
      button.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        button.releasePointerCapture?.(e.pointerId);
        this.down.add(name);
        this.touch(name);
        button.classList.add("down");
      });
      for (const type of ["pointerup", "pointercancel", "pointerleave"])
        button.addEventListener(type, () => {
          this.down.delete(name);
          button.classList.remove("down");
        });
    }
  }

  touch(key) {
    if (key === "jump") this.press = true;
    if (key === "dive") this.dive = true;
    if (key === "squeak") this.squeak = true;
  }

  clear() {
    this.down.clear();
    this.press = this.dive = this.squeak = false;
    this.lookX = this.lookY = 0;
  }

  draw() {
    const { stick, pads } = this;
    pads.stick.hidden = stick.id === null;
    pads.stick.style.transform = `translate(${stick.ox}px, ${stick.oy}px)`;
    pads.knob.style.transform = `translate(${stick.x * REACH}px, ${stick.y * REACH}px)`;
  }

  read() {
    const { down, stick } = this;
    let x = (down.has("right") ? 1 : 0) - (down.has("left") ? 1 : 0) + stick.x;
    let y = (down.has("up") ? 1 : 0) - (down.has("down") ? 1 : 0) - stick.y;
    const pad = navigator.getGamepads &&
      [...navigator.getGamepads()].find((p) => p && p.connected && p.mapping === "standard");
    if (pad) {
      const [ax, ay, bx, by] = pad.axes;
      if (Math.hypot(ax, ay) > 0.18) {
        x += ax;
        y -= ay;
      }
      if (Math.hypot(bx, by) > 0.18) {
        this.lookX += bx * 0.045;
        this.lookY += by * 0.03;
      }
      for (const [i, key] of [[0, "jump"], [2, "dive"], [1, "dive"], [5, "dive"], [3, "squeak"]]) {
        const now = pad.buttons[i]?.pressed;
        if (now && !this.pad[i]) {
          this.touch(key);
          down.add(key);
        }
        if (!now && this.pad[i]) down.delete(key);
        this.pad[i] = now;
      }
    }
    const far = Math.hypot(x, y);
    if (far > 1) {
      x /= far;
      y /= far;
    }
    // A thumb that is nearly all the way out means to go flat out.
    if (stick.id !== null && far < 1) {
      const k = far < 0.12 ? 0 : Math.min(1, far * 1.35) / Math.max(far, 0.01);
      x *= k;
      y *= k;
    }
    this.x = x;
    this.y = y;
    this.jump = down.has("jump");
  }
}
