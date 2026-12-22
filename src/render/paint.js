// One material for the whole workshop. Each corner of a mesh says what it is made of (see
// mold.js) and the shader draws it: turned wood, brushed brass, printed tin, felt, paper. So
// a course with a hundred surfaces in it is still drawn in a handful of calls.

import * as THREE from "three";
import { CELLS, ROWS } from "./mold.js";

const TAU = Math.PI * 2;

// ---- textures ------------------------------------------------------------------------

// Tiling noise: broad clouds, fine clouds, grain, and cells.
function noiseTexture(size = 256) {
  let s = 1234567;
  const rand = () => {
    s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d);
    s = Math.imul(s ^ (s >>> 12), 0x297a2d39);
    s ^= s >>> 15;
    return (s >>> 0) / 4294967296;
  };
  const lattice = (n) => {
    const a = new Float32Array(n * n);
    for (let i = 0; i < a.length; i += 1) a[i] = rand();
    return a;
  };
  const smooth = (t) => t * t * (3 - 2 * t);
  const cloud = (first, octaves) => {
    const out = new Float32Array(size * size);
    let amp = 0.5;
    for (let o = 0, n = first; o < octaves; o += 1, n *= 2, amp *= 0.55) {
      const g = lattice(n);
      for (let y = 0; y < size; y += 1) {
        const fy = (y / size) * n, y0 = Math.floor(fy), ty = smooth(fy - y0), a = (y0 % n) * n, b = ((y0 + 1) % n) * n;
        for (let x = 0; x < size; x += 1) {
          const fx = (x / size) * n, x0 = Math.floor(fx), tx = smooth(fx - x0), c = x0 % n, d = (x0 + 1) % n;
          const top = g[a + c] + (g[a + d] - g[a + c]) * tx, low = g[b + c] + (g[b + d] - g[b + c]) * tx;
          out[y * size + x] += (top + (low - top) * ty) * amp;
        }
      }
    }
    let lo = Infinity, hi = -Infinity;
    for (const v of out) {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
    for (let i = 0; i < out.length; i += 1) out[i] = (out[i] - lo) / (hi - lo);
    return out;
  };
  const broad = cloud(4, 5), fine = cloud(16, 4);
  const cells = new Float32Array(size * size).fill(1);
  const n = 8;
  const px = lattice(n), py = lattice(n);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const fx = (x / size) * n, fy = (y / size) * n, cx = Math.floor(fx), cy = Math.floor(fy);
      let best = 9;
      for (let j = -1; j <= 1; j += 1) {
        for (let i = -1; i <= 1; i += 1) {
          const k = ((cy + j + n) % n) * n + ((cx + i + n) % n);
          best = Math.min(best, Math.hypot(cx + i + px[k] - fx, cy + j + py[k] - fy));
        }
      }
      cells[y * size + x] = Math.min(1, best);
    }
  }
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i += 1) {
    data[i * 4] = broad[i] * 255;
    data[i * 4 + 1] = fine[i] * 255;
    data[i * 4 + 2] = rand() * 255;
    data[i * 4 + 3] = cells[i] * 255;
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

// Where each printed picture is on the sheet.
export const PIC = {
  letter: (i) => ((i % 26) + 26) % 26,
  number: (n) => 25 + n, // 1 to 12
  clock: 38,
  star: 39,
  heart: 40,
  cog: 41,
  arrow: 42,
  moon: 43,
  sun: 44,
  key: 45,
  note: 46,
  smile: 47,
  pips: (n) => 47 + n, // 1 to 6
  roman: 54,
  gauge: 55,
  label: 56,
  window: 57,
  dials: 58,
  target: 59,
  duck: 60,
  crown: 61,
  bolt: 62,
  grid: 63,
  ask: 64,
  skull: 65,
  flake: 66,
  anchor: 67,
  fish: 68,
  leaf: 69,
  spade: 70,
  club: 71,
  diamond: 72,
  flower: 73,
  shell: 74,
  paw: 75,
  cake: 76,
  mask: 77,
  spiral: 78,
  web: 79,
};

// The sheet itself. Red is printed in the paint's second colour, green in near-black and
// blue in white; black is left as it was.
function pictureSheet() {
  const cell = 256;
  const c = document.createElement("canvas");
  c.width = cell * CELLS;
  c.height = cell * ROWS;
  const g = c.getContext("2d");
  g.fillStyle = "#000";
  g.fillRect(0, 0, c.width, c.height);
  const RED = "#f00", GREEN = "#0f0", BLUE = "#00f";
  const draw = (i, fn) => {
    g.save();
    g.translate((i % CELLS) * cell + cell / 2, Math.floor(i / CELLS) * cell + cell / 2);
    g.beginPath();
    g.rect(-cell / 2, -cell / 2, cell, cell);
    g.clip();
    g.beginPath();
    g.lineJoin = g.lineCap = "round";
    fn(g);
    g.restore();
  };
  const word = (s, size, y = 0, colour = RED, font = "Caprasimo, 'Cooper Black', Georgia, serif") => {
    g.fillStyle = colour;
    g.font = `${size}px ${font}`;
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    const m = g.measureText(s);
    g.fillText(s, 0, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  };
  const shape = (pts, colour) => {
    g.fillStyle = colour;
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fill();
  };
  const round = (x, y, r, colour) => {
    g.fillStyle = colour;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  };
  const ring = (r, w, colour) => {
    g.strokeStyle = colour;
    g.lineWidth = w;
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.stroke();
  };
  const spikes = (n, r, r2, turn = 0) =>
    Array.from({ length: n * 2 }, (_, i) => {
      const a = turn + (i / (n * 2)) * TAU, q = i % 2 ? r2 : r;
      return [Math.sin(a) * q, -Math.cos(a) * q];
    });

  for (let i = 0; i < 26; i += 1) draw(i, () => word(String.fromCharCode(65 + i), 214));
  for (let i = 1; i <= 12; i += 1) draw(PIC.number(i), () => word(String(i), i > 9 ? 168 : 208, 0, GREEN));
  const face = (marks) => () => {
    ring(118, 7, GREEN);
    ring(103, 3, RED);
    for (let i = 0; i < 60; i += 1) {
      const a = (i / 60) * TAU, big = i % 5 === 0;
      g.strokeStyle = GREEN;
      g.lineWidth = big ? 5 : 2;
      g.beginPath();
      g.moveTo(Math.sin(a) * 114, -Math.cos(a) * 114);
      g.lineTo(Math.sin(a) * (big ? 100 : 107), -Math.cos(a) * (big ? 100 : 107));
      g.stroke();
    }
    marks.forEach((s, i) => {
      const a = ((i + 1) / 12) * TAU;
      g.save();
      g.translate(Math.sin(a) * 80, -Math.cos(a) * 80);
      if (marks[0] === "I") g.rotate(a);
      word(s, marks[0] === "I" ? 27 : 32, 0, GREEN, marks[0] === "I" ? "Georgia, serif" : undefined);
      g.restore();
    });
  };
  draw(PIC.clock, face(["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]));
  draw(PIC.roman, face(["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"]));
  draw(PIC.star, () => shape(spikes(5, 112, 46), RED));
  draw(PIC.heart, () => {
    g.fillStyle = RED;
    g.moveTo(0, 92);
    g.bezierCurveTo(-150, -10, -80, -120, 0, -48);
    g.bezierCurveTo(80, -120, 150, -10, 0, 92);
    g.fill();
  });
  draw(PIC.cog, () => {
    const pts = [];
    for (let i = 0; i < 10; i += 1)
      for (const [f, q] of [[-0.28, 84], [-0.17, 112], [0.17, 112], [0.28, 84]]) {
        const a = ((i + f) / 10) * TAU;
        pts.push([Math.sin(a) * q, -Math.cos(a) * q]);
      }
    shape(pts, RED);
    round(0, 0, 40, "#000");
  });
  draw(PIC.arrow, () => shape([[0, -108], [96, -4], [42, -4], [42, 104], [-42, 104], [-42, -4], [-96, -4]], RED));
  draw(PIC.moon, () => {
    round(0, 0, 104, RED);
    round(48, -26, 88, "#000");
  });
  draw(PIC.sun, () => {
    shape(spikes(12, 122, 76), RED);
    round(0, 0, 70, BLUE);
    round(-24, -14, 9, GREEN);
    round(24, -14, 9, GREEN);
    g.strokeStyle = GREEN;
    g.lineWidth = 7;
    g.beginPath();
    g.arc(0, 2, 34, 0.35, Math.PI - 0.35);
    g.stroke();
  });
  draw(PIC.key, () => {
    ring(0, 0, RED);
    g.strokeStyle = RED;
    g.lineWidth = 26;
    g.beginPath();
    g.arc(0, -56, 40, 0, TAU);
    g.stroke();
    shape([[-13, -16], [13, -16], [13, 108], [-13, 108]], RED);
    shape([[13, 50], [58, 50], [58, 74], [13, 74]], RED);
    shape([[13, 84], [46, 84], [46, 108], [13, 108]], RED);
  });
  draw(PIC.note, () => {
    g.fillStyle = RED;
    g.beginPath();
    g.ellipse(-46, 74, 38, 28, -0.4, 0, TAU);
    g.fill();
    g.beginPath();
    g.ellipse(62, 52, 38, 28, -0.4, 0, TAU);
    g.fill();
    shape([[-24, 70], [-10, 70], [-10, -70], [84, -92], [84, 48], [98, 48], [98, -116], [-24, -86]], RED);
  });
  draw(PIC.smile, () => {
    round(-40, -30, 16, GREEN);
    round(40, -30, 16, GREEN);
    g.strokeStyle = GREEN;
    g.lineWidth = 13;
    g.beginPath();
    g.arc(0, -4, 62, 0.35, Math.PI - 0.35);
    g.stroke();
    round(-80, 22, 20, RED);
    round(80, 22, 20, RED);
  });
  const spots = {
    1: [[0, 0]],
    2: [[-1, -1], [1, 1]],
    3: [[-1, -1], [0, 0], [1, 1]],
    4: [[-1, -1], [1, 1], [-1, 1], [1, -1]],
    5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]],
    6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]],
  };
  for (let i = 1; i <= 6; i += 1)
    draw(PIC.pips(i), () => {
      for (const [x, y] of spots[i]) round(x * 58, y * 58, 25, RED);
    });
  draw(PIC.gauge, () => {
    ring(112, 10, GREEN);
    for (let i = 0; i <= 10; i += 1) {
      const a = -2.2 + (i / 10) * 4.4;
      g.strokeStyle = i > 7 ? RED : GREEN;
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(Math.sin(a) * 100, -Math.cos(a) * 100);
      g.lineTo(Math.sin(a) * 78, -Math.cos(a) * 78);
      g.stroke();
    }
    shape([[-7, 12], [7, 12], [54, -58], [50, -62]], RED);
    round(0, 0, 13, GREEN);
  });
  draw(PIC.label, () => {
    ring(120, 5, RED);
    ring(108, 2, RED);
    word("Overwound", 40, -8);
    word("WIND WITH CARE", 15, 34, GREEN, "Georgia, serif");
    shape(spikes(5, 16, 7).map(([x, y]) => [x, y - 62]), RED);
  });
  draw(PIC.window, () => {
    g.fillStyle = RED;
    g.fillRect(-92, -108, 184, 216);
    g.fillStyle = GREEN;
    g.fillRect(-7, -108, 14, 216);
    g.fillRect(-92, -8, 184, 14);
    g.strokeStyle = GREEN;
    g.lineWidth = 14;
    g.strokeRect(-92, -108, 184, 216);
  });
  draw(PIC.dials, () => {
    g.strokeStyle = GREEN;
    g.lineWidth = 8;
    for (const [x, y, a] of [[-58, -52, 0.6], [58, -52, -0.8]]) {
      round(x, y, 42, BLUE);
      g.beginPath();
      g.arc(x, y, 42, 0, TAU);
      g.stroke();
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.sin(a) * 32, y - Math.cos(a) * 32);
      g.stroke();
    }
    [-72, -36, 0, 36, 72].forEach((x, i) => {
      round(x, 30, 12, i % 2 ? RED : GREEN);
    });
    for (let i = 0; i < 7; i += 1) {
      g.fillStyle = GREEN;
      g.fillRect(-84 + i * 25, 66, 14, 38);
    }
  });
  draw(PIC.target, () => {
    round(0, 0, 122, BLUE);
    round(0, 0, 96, RED);
    round(0, 0, 68, BLUE);
    round(0, 0, 42, RED);
  });
  draw(PIC.duck, () => {
    g.fillStyle = RED;
    g.beginPath();
    g.ellipse(-6, 40, 88, 52, 0, 0, TAU);
    g.fill();
    round(44, -36, 42, RED);
    shape([[80, -44], [122, -28], [80, -16]], GREEN);
    round(54, -46, 7, GREEN);
    shape([[-90, 30], [-118, -12], [-60, 6]], RED);
  });
  draw(PIC.crown, () => shape([[-96, 74], [-108, -56], [-52, 4], [0, -92], [52, 4], [108, -56], [96, 74]], RED));
  draw(PIC.bolt, () => shape([[22, -116], [-74, 18], [-8, 18], [-26, 116], [76, -28], [6, -28]], RED));
  draw(PIC.grid, () => {
    g.strokeStyle = RED;
    g.lineWidth = 6;
    for (let i = -2; i <= 2; i += 1) {
      g.beginPath();
      g.moveTo(i * 60, -128);
      g.lineTo(i * 60, 128);
      g.moveTo(-128, i * 60);
      g.lineTo(128, i * 60);
      g.stroke();
    }
  });
  const GONE = "#000";
  const line = (pts, w, colour = RED) => {
    g.strokeStyle = colour;
    g.lineWidth = w;
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  };
  const oval = (x, y, a, b, turn, colour) => {
    g.fillStyle = colour;
    g.beginPath();
    g.ellipse(x, y, a, b, turn, 0, TAU);
    g.fill();
  };
  const spun = (n, fn) => {
    for (let i = 0; i < n; i += 1) {
      g.save();
      g.rotate((i / n) * TAU);
      fn(i);
      g.restore();
    }
  };
  draw(PIC.ask, () => word("?", 224));
  draw(PIC.skull, () => {
    round(0, -22, 86, RED);
    shape([[-50, 40], [50, 40], [44, 104], [-44, 104]], RED);
    round(-34, -14, 25, GONE);
    round(34, -14, 25, GONE);
    shape([[0, 14], [13, 40], [-13, 40]], GONE);
    for (const x of [-16, 16]) line([[x, 70], [x, 108]], 7, GONE);
  });
  draw(PIC.flake, () =>
    spun(6, () => {
      line([[0, 0], [0, -110]], 15);
      line([[-32, -98], [0, -66], [32, -98]], 13);
      line([[-24, -58], [0, -36], [24, -58]], 11);
    }));
  draw(PIC.anchor, () => {
    g.strokeStyle = RED;
    g.lineWidth = 19;
    g.beginPath();
    g.arc(0, -84, 22, 0, TAU);
    g.stroke();
    line([[0, -62], [0, 92]], 21);
    line([[-46, -34], [46, -34]], 19);
    g.lineWidth = 21;
    g.beginPath();
    g.arc(0, 8, 86, 0.25, Math.PI - 0.25);
    g.stroke();
    for (const k of [1, -1]) shape([[k * 104, -14], [k * 108, 52], [k * 50, 34]], RED);
  });
  draw(PIC.fish, () => {
    oval(-16, 0, 86, 54, 0, RED);
    shape([[52, 0], [112, -56], [98, 0], [112, 56]], RED);
    shape([[-30, -48], [26, -84], [30, -40]], RED);
    round(-62, -12, 12, GREEN);
    line([[-30, -34], [-18, 0], [-30, 34]], 8, GONE);
  });
  draw(PIC.leaf, () => {
    g.fillStyle = RED;
    g.beginPath();
    g.moveTo(-84, 92);
    g.bezierCurveTo(-130, -40, -10, -130, 104, -104);
    g.bezierCurveTo(124, 10, 40, 124, -84, 92);
    g.fill();
    line([[-104, 112], [70, -70]], 11, GONE);
    for (const t of [0.3, 0.55]) {
      const x = -104 + 174 * t, y = 112 - 182 * t;
      line([[x, y], [x - 8, y - 56]], 8, GONE);
      line([[x, y], [x + 56, y + 6]], 8, GONE);
    }
  });
  draw(PIC.spade, () => {
    g.fillStyle = RED;
    g.beginPath();
    g.moveTo(0, -112);
    g.bezierCurveTo(30, -50, 112, -20, 100, 34);
    g.bezierCurveTo(88, 78, 28, 72, 12, 40);
    g.lineTo(34, 108);
    g.lineTo(-34, 108);
    g.lineTo(-12, 40);
    g.bezierCurveTo(-28, 72, -88, 78, -100, 34);
    g.bezierCurveTo(-112, -20, -30, -50, 0, -112);
    g.fill();
  });
  draw(PIC.club, () => {
    round(0, -54, 48, RED);
    round(-54, 22, 48, RED);
    round(54, 22, 48, RED);
    shape([[-12, -10], [12, -10], [36, 108], [-36, 108]], RED);
  });
  draw(PIC.diamond, () => shape([[0, -114], [80, 0], [0, 114], [-80, 0]], RED));
  draw(PIC.flower, () => {
    spun(8, () => oval(0, -76, 27, 42, 0, RED));
    round(0, 0, 38, BLUE);
    round(0, 0, 25, GREEN);
  });
  draw(PIC.shell, () => {
    const fan = [[-24, 96], [24, 96]];
    for (let i = 0; i <= 28; i += 1) {
      const a = 1.25 - (i / 28) * 2.5, q = 164 + Math.cos(i * TAU / 4) * 9;
      fan.push([Math.sin(a) * q * 0.72, 74 - Math.cos(a) * q]);
    }
    shape(fan, RED);
    for (const a of [-0.78, -0.4, 0, 0.4, 0.78])
      line([[Math.sin(a) * 22, 74 - Math.cos(a) * 22], [Math.sin(a) * 104, 74 - Math.cos(a) * 138]], 8, GONE);
  });
  draw(PIC.paw, () => {
    oval(0, 46, 60, 48, 0, RED);
    oval(-78, -8, 25, 34, -0.4, RED);
    oval(78, -8, 25, 34, 0.4, RED);
    oval(-31, -62, 26, 37, -0.1, RED);
    oval(31, -62, 26, 37, 0.1, RED);
  });
  draw(PIC.cake, () => {
    shape([[-64, 14], [64, 14], [44, 108], [-44, 108]], RED);
    for (const x of [-26, 0, 26]) line([[x * 1.2, 24], [x * 0.9, 108]], 7, GONE);
    round(-46, -14, 36, RED);
    round(46, -14, 36, RED);
    round(0, -32, 52, RED);
    line([[-78, 12], [78, 12]], 9, GONE);
    round(0, -92, 20, GREEN);
  });
  draw(PIC.mask, () => {
    g.fillStyle = RED;
    g.beginPath();
    g.moveTo(-88, -92);
    g.quadraticCurveTo(0, -62, 88, -92);
    g.bezierCurveTo(104, 30, 52, 108, 0, 112);
    g.bezierCurveTo(-52, 108, -104, 30, -88, -92);
    g.fill();
    g.strokeStyle = GONE;
    g.lineWidth = 19;
    for (const k of [1, -1]) {
      g.beginPath();
      g.arc(k * 38, -14, 21, Math.PI * 1.1, Math.PI * 1.9);
      g.stroke();
    }
    g.lineWidth = 21;
    g.beginPath();
    g.arc(0, 20, 42, 0.3, Math.PI - 0.3);
    g.stroke();
  });
  draw(PIC.spiral, () =>
    line(
      Array.from({ length: 90 }, (_, i) => {
        const a = i * 0.225, q = 5 + i * 1.17;
        return [Math.sin(a) * q, -Math.cos(a) * q];
      }),
      14,
    ));
  draw(PIC.web, () => {
    spun(8, () => line([[0, 0], [0, -118]], 5));
    for (const q of [30, 58, 86, 112])
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * TAU, b = ((i + 1) / 8) * TAU, h = (a + b) / 2;
        g.strokeStyle = RED;
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(Math.sin(a) * q, -Math.cos(a) * q);
        g.quadraticCurveTo(Math.sin(h) * q * 0.78, -Math.cos(h) * q * 0.78, Math.sin(b) * q, -Math.cos(b) * q);
        g.stroke();
      }
  });

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

// ---- the air -------------------------------------------------------------------------

// Everything the surfaces, the sky and the sparks need to agree on. rooms.js sets it.
export const air = {
  uNoise: { value: null },
  uPics: { value: null },
  uTime: { value: 0 },
  uBeat: { value: 0 }, // beats since GO, for whatever keeps time
  uLook: { value: new THREE.Vector4(0, 0, 1, 0) }, // which way the player's toy is, and how far
  uHazeLow: { value: new THREE.Color(0x222222) },
  uHazeMid: { value: new THREE.Color(0x888888) },
  uHazeHigh: { value: new THREE.Color(0xaaaaaa) },
  uSunDir: { value: new THREE.Vector3(0, 1, 0) },
  uSunGlow: { value: new THREE.Color(0) },
  uHaze: { value: new THREE.Vector4(60, 200, -20, 30) }, // where it starts, how thick, and the mist below
  uWeb: { value: 0 }, // light that has come down through moving water
};

export const HAZE = /* glsl */ `
uniform vec3 uHazeLow, uHazeMid, uHazeHigh, uSunDir, uSunGlow;
uniform vec4 uHaze;
vec3 hazeColour(vec3 d) {
  vec3 c = mix(uHazeMid, uHazeHigh, smoothstep(0.02, 0.75, d.y));
  c = mix(uHazeLow, c, smoothstep(-0.45, 0.04, d.y));
  float s = max(0.0, dot(d, uSunDir));
  return c + uSunGlow * (pow(s, 5.0) * 0.3 + pow(s, 40.0) * 0.5);
}
vec3 haze(vec3 colour, vec3 world) {
  vec3 v = world - cameraPosition;
  float far = length(v);
  float f = exp(-max(0.0, far - uHaze.x) / uHaze.y);
  float low = clamp((uHaze.z - world.y) / uHaze.w, 0.0, 1.0);
  f *= 1.0 - low * low;
  return mix(hazeColour(v / far), colour, f);
}`;

function preparePaint() {
  if (!air.uNoise.value) air.uNoise.value = noiseTexture();
  if (!air.uPics.value) air.uPics.value = pictureSheet();
}

// ---- the shader ----------------------------------------------------------------------

const VERTEX_PARS = /* glsl */ `
attribute vec4 tone;
attribute vec4 tone2;
attribute vec4 stuff;
attribute vec3 lp;
attribute vec2 pic;
varying vec4 vTone;
varying vec4 vTone2;
flat varying vec4 vStuff;
varying vec3 vLp;
varying vec2 vPic;
varying vec3 vWorld;
`;

const VERTEX = /* glsl */ `
vTone = vec4(pow(tone.rgb, vec3(2.2)), tone.a);
vTone2 = vec4(pow(tone2.rgb, vec3(2.2)), tone2.a * 8.0);
vStuff = vec4(stuff.xy, floor(stuff.z * 31.875 + 0.5), stuff.w * 8.0);
vLp = lp;
vPic = pic;
vec4 here = vec4(transformed, 1.0);
#ifdef USE_BATCHING
  here = batchingMatrix * here;
#endif
vWorld = (modelMatrix * here).xyz;
`;

const FRAGMENT_PARS = /* glsl */ `
varying vec4 vTone;
varying vec4 vTone2;
flat varying vec4 vStuff;
varying vec3 vLp;
varying vec2 vPic;
varying vec3 vWorld;
uniform sampler2D uNoise, uPics;
uniform float uTime, uBeat, uRim, uWeb;
uniform vec4 uLook;
${HAZE}
// A square wave, blurred by exactly as much as a pixel covers.
float pulseSum(float x, float duty) { return floor(x) * duty + min(fract(x), duty); }
float pulse(float x, float duty, float w) { w = max(w, 1e-4); return (pulseSum(x + w * 0.5, duty) - pulseSum(x - w * 0.5, duty)) / w; }
vec3 bumped(vec3 pos, vec3 n, float h) {
  vec3 sx = dFdx(pos), sy = dFdy(pos);
  vec3 r1 = cross(sy, n), r2 = cross(n, sx);
  float det = dot(sx, r1);
  vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
  return normalize(abs(det) * n - g);
}
`;

const SURFACE = /* glsl */ `
vec3 p = vLp, fw = fwidth(vLp);
// The two directions along whichever flat face this is.
bool lies = fw.y <= min(fw.x, fw.z) * 1.05 + 1e-6, faces = fw.x <= fw.z * 1.05 + 1e-6;
vec2 f2 = lies ? p.xz : faces ? p.zy : p.xy;
vec2 fw2 = lies ? fw.xz : faces ? fw.zy : fw.xy;
vec3 c1 = vTone.rgb, c2 = vTone2.rgb;
float pMetal = vStuff.x, pRough = vStuff.y, height = 0.0, size = vStuff.w;
int kind = int(vStuff.z);
vec3 pGlow = vec3(vTone2.a);
vec3 toEye = normalize(vViewPosition);
float ndv = clamp(dot(normalize(vNormal), toEye), 0.0, 1.0);
vec4 cloud = texture2D(uNoise, f2 * 0.083 + p.y * 0.031);
vec3 col = c1;
if (kind == 1) { // wood: rings round an axis, seen wherever the piece was cut
  vec3 q = p / size;
  vec4 n = texture2D(uNoise, vec2(q.z * 0.028, (q.x + q.y) * 0.09));
  float r = length(q.xy + vec2(1.9, -2.6) + (n.rg - 0.5) * 1.5) * 4.6;
  float late = smoothstep(0.2, 0.88, fract(r)) * (1.0 - smoothstep(0.92, 1.0, fract(r)));
  late = mix(late, 0.42, clamp((fw.x + fw.y) / size * 5.0, 0.0, 1.0));
  float fibre = texture2D(uNoise, vec2(q.z * 0.05, dot(q.xy, vec2(1.7, 1.3)))).b;
  float pores = smoothstep(0.74, 0.95, texture2D(uNoise, vec2(q.z * 0.13, dot(q.xy, vec2(2.6, -2.1)))).b);
  col = mix(c1, c2, clamp(late * 0.5 + (fibre - 0.5) * 0.3 + (n.r - 0.45) * 0.55 + pores * 0.2, 0.0, 1.0));
  pRough += pores * 0.14 - late * 0.05;
  height = -late * 0.006 - pores * 0.008;
} else if (kind == 2) { // brushed metal, a little tarnished
  float streak = texture2D(uNoise, vec2(p.z * 0.045, (p.x + p.y) * 1.6)).b;
  float tarnish = smoothstep(0.5, 0.85, cloud.r * 0.7 + cloud.g * 0.35);
  col = mix(c1, c2, tarnish * 0.5) * (0.92 + streak * 0.16);
  pRough = pRough * (0.78 + streak * 0.44) + tarnish * 0.14;
} else if (kind == 3) { // printed tin, scratched here and there
  float streak = texture2D(uNoise, vec2(p.z * 0.09 + p.x * 0.05, (p.x - p.z * 0.4 + p.y) * 0.8)).b;
  float worn = smoothstep(0.55, 0.8, cloud.r);
  float scratch = smoothstep(0.86, 0.97, streak) * worn;
  col = mix(mix(c1, c2, worn * 0.4), vec3(0.55, 0.53, 0.5), scratch * 0.55);
  pMetal = mix(pMetal, 0.9, scratch * 0.7);
  pRough += (cloud.g - 0.5) * 0.12 + worn * 0.06;
} else if (kind == 4) { // felt
  float f = texture2D(uNoise, f2 * 0.55).b * 0.6 + texture2D(uNoise, f2 * 0.23 + 0.3).b * 0.4;
  f = mix(f, 0.5, clamp((fw2.x + fw2.y) * 1.6, 0.0, 1.0));
  col = c1 * (0.72 + f * 0.5) + c2 * pow(1.0 - ndv, 2.6) * 0.45;
  height = f * 0.02;
} else if (kind == 5) {
  col = mix(c1, c2, pulse(p.x / size, 0.5, fw.x / size));
} else if (kind == 6) {
  float a = pulse(f2.x / size * 0.5, 0.5, fw2.x / size * 0.5), b = pulse(f2.y / size * 0.5, 0.5, fw2.y / size * 0.5);
  col = mix(c1, c2, a * (1.0 - b) + b * (1.0 - a));
} else if (kind == 7) { // the edges of pages
  float l = texture2D(uNoise, vec2((p.x + p.z) * 0.006, p.y * 0.62)).b;
  col = mix(c1, c2, mix(l, 0.5, clamp(fw.y * 2.0, 0.0, 1.0)) * 0.75);
  height = l * 0.006;
} else if (kind == 8) {
  float d = (p.x + p.y + p.z) / size;
  col = mix(c1, c2, pulse(d, 0.5, (fw.x + fw.y + fw.z) / size));
  pRough += (cloud.g - 0.5) * 0.14;
} else if (kind == 9) {
  vec4 n = texture2D(uNoise, f2 * 0.21);
  col = mix(c1, c2, smoothstep(0.25, 0.8, cloud.r)) * (0.86 + n.g * 0.28);
  height = n.g * 0.05;
} else if (kind == 10) { // two strands, twisted
  float tw = abs(fract(p.x * 3.0 + p.z * 3.4) * 2.0 - 1.0);
  tw = mix(tw, 0.5, clamp((fw.x + fw.z) * 3.5, 0.0, 1.0));
  col = mix(c2, c1, tw);
  height = tw * 0.02;
} else if (kind == 11) { // a glass marble with a twist of colour in it
  float s = sin((p.x + p.y) * 2.4 + p.z * 1.1 + (cloud.r - 0.5) * 11.0);
  col = mix(c1, c2, smoothstep(0.05, 0.3, s)) * (0.8 + 0.5 * ndv);
  pGlow += col * 0.12;
} else if (kind == 12) { // arrows, which run along if the surface does
  float u = (p.z + abs(p.x) * 0.9 - uTime * vPic.x) / size;
  col = mix(c1, c2, pulse(u, 0.42, (fw.z + fw.x) / size));
  height = -pulse(u, 0.42, 0.1) * 0.02;
} else if (kind == 13) { // snow and sugar
  float g = texture2D(uNoise, f2 * 0.9).b, soft = cloud.r;
  col = mix(c1, c2, soft);
  float glint = pow(fract(g * 5.0 + dot(toEye, vec3(2.1, 3.3, 1.7)) * 1.5), 22.0) * step(0.55, g);
  pGlow += vec3(glint * 1.4) * (1.0 - clamp((fw2.x + fw2.y) * 3.0, 0.0, 1.0));
  height = (texture2D(uNoise, f2 * 0.3).g - 0.5) * 0.05;
} else if (kind == 14) { // riveted plate
  vec2 g = abs(fract(f2 / size + 0.5) - 0.5) * size;
  float w = max(fw2.x, fw2.y);
  float line = 1.0 - smoothstep(0.03, 0.05 + w, min(g.x, g.y));
  float rivet = 1.0 - smoothstep(0.075, 0.095 + w, length(vec2(min(g.x, g.y), abs(fract(max(f2.x * step(g.y, g.x), f2.y * step(g.x, g.y)) * 2.0 / size) - 0.5) * size * 0.5) - vec2(0.2, 0.0)));
  col = mix(c1, c2, max(line * 0.8, smoothstep(0.45, 0.85, cloud.r) * 0.5));
  col = mix(col, c1 * 1.25, rivet * 0.6);
  height = rivet * 0.035 - line * 0.03;
  pRough += (cloud.g - 0.5) * 0.2;
} else if (kind == 15) { // bulbs that chase one another round on the beat
  float order = floor(p.x / 10.0 + 0.5);
  float on = 1.0 - smoothstep(0.25, 0.45, abs(fract(order * 0.25 - uBeat * 0.5) - 0.3));
  pGlow *= 0.3 + on * 0.9;
} else if (kind == 16) {
  vec2 g = f2 / size;
  g.x += 0.5 * mod(floor(g.y), 2.0);
  float w = max(fw2.x, fw2.y) / size;
  col = mix(c1, c2, 1.0 - smoothstep(0.27 - w, 0.27 + w, length(fract(g) - 0.5)));
} else if (kind == 18) {
  col = mix(c1, c2, pulse(p.z / size, 0.5, fw.z / size));
} else if (kind == 17) {
  float f = pow(1.0 - ndv, 2.5);
  col = mix(c1 * 0.5, c2, f);
  pGlow += mix(c1 * 0.18, c2 * 0.35, f);
}
if (kind != 12 && vPic.x + vPic.y > 0.0) {
  vec3 ink = texture2D(uPics, vPic).rgb;
  col = mix(mix(mix(col, c2, ink.r), vec3(0.022, 0.018, 0.022), ink.g), vec3(0.88, 0.85, 0.78), ink.b);
}
pRough = clamp(pRough * (0.9 + cloud.r * 0.2), 0.04, 1.0);
#ifdef USE_COLOR_ALPHA
  // A tint for one moving part. Above 1 it lights up.
  col *= min(vColor.rgb, vec3(1.0));
  pGlow += max(vColor.rgb - 1.0, vec3(0.0)) * (col + 0.04);
#endif
diffuseColor.rgb = col;
`;

const BUMP = /* glsl */ `
normal = bumped(-vViewPosition, normal, height * (1.0 - smoothstep(12.0, 34.0, vViewPosition.z)));
`;

const LIGHT = /* glsl */ `
totalEmissiveRadiance += pGlow * (kind == 0 || kind == 12 || kind == 15 ? col : vec3(1.0));
if (uWeb > 0.0) {
  vec2 q = vWorld.xz + vWorld.y * vec2(0.4, 0.3);
  float web = smoothstep(0.5, 1.0, texture2D(uNoise, q * 0.043 + uTime * 0.012).a) + smoothstep(0.5, 1.0, texture2D(uNoise, q * 0.057 - uTime * 0.014).a);
  totalEmissiveRadiance += col * uHazeHigh * web * uWeb * vTone.a * smoothstep(-0.2, 0.9, dot(normal, viewMatrix[1].xyz));
}
`;

const OCCLUDE = /* glsl */ `
float open = vTone.a;
reflectedLight.indirectDiffuse *= open;
reflectedLight.directDiffuse *= 0.6 + 0.4 * open;
reflectedLight.indirectSpecular *= clamp(pow(ndv + open, exp2(-16.0 * material.roughness - 1.0)) - 1.0 + open, 0.0, 1.0);
// The sun shining back off a floor may not hide what is on it.
vec3 glare = reflectedLight.directSpecular;
reflectedLight.directSpecular /= 1.0 + max(glare.r, max(glare.g, glare.b)) * 2.2 * smoothstep(0.8, 0.98, dot(normal, viewMatrix[1].xyz));
`;

const OUT = /* glsl */ `
#ifdef TOY
  // A light from behind, so that the toys stand out from the machinery.
  vec3 worldNormal = transformNormalByInverseViewMatrix(normal, viewMatrix);
  gl_FragColor.rgb += (uHazeHigh * 0.6 + 0.35) * uRim * pow(1.0 - ndv, 3.0) * smoothstep(-0.3, 0.7, worldNormal.y);
  // Nobody else gets to stand in front of the camera.
  gl_FragColor.a = 1.0 - (1.0 - smoothstep(3.4, 5.4, distance(vWorld, cameraPosition))) * step(0.0, uLook.w) * 0.88;
#else
  // Whatever comes between the camera and the player's toy turns to gauze.
  vec3 off = vWorld - cameraPosition;
  float along = dot(off, uLook.xyz);
  float hide = (1.0 - smoothstep(0.7, 1.7, length(off - uLook.xyz * along))) * (1.0 - smoothstep(uLook.w - 2.6, uLook.w - 1.4, along));
  // What lies no higher than its feet can't hide it, unless the camera is lower still.
  float feet = cameraPosition.y + uLook.y * uLook.w - 0.8;
  hide *= max(smoothstep(feet + 0.1, feet + 0.5, vWorld.y), step(cameraPosition.y, vWorld.y));
  hide = max(hide, 1.0 - smoothstep(0.6, 1.8, length(off)));
  gl_FragColor.a = 1.0 - hide * 0.86;
#endif
gl_FragColor.rgb = min(haze(gl_FragColor.rgb, vWorld), vec3(24.0));
`;

export function makePaint({ toy = false, rim = 0 } = {}) {
  preparePaint();
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 1 });
  m.alphaToCoverage = true;
  if (toy) m.defines.TOY = "";
  m.userData.uRim = { value: rim };
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, air, { uRim: m.userData.uRim });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${VERTEX_PARS}`)
      .replace("#include <fog_vertex>", VERTEX);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${FRAGMENT_PARS}`)
      .replace("#include <color_fragment>", SURFACE)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = pRough;")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = pMetal;")
      .replace("#include <normal_fragment_maps>", BUMP)
      .replace("#include <emissivemap_fragment>", LIGHT)
      .replace("#include <aomap_fragment>", OCCLUDE)
      .replace("#include <tonemapping_fragment>", "")
      .replace("#include <colorspace_fragment>", "")
      .replace("#include <fog_fragment>", OUT);
  };
  m.customProgramCacheKey = () => (toy ? "toy" : "paint");
  return m;
}
