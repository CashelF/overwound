// Every sound in the game, made from oscillators and noise as it is needed. The band plays to
// the same clock as the machines, so the music and the pistons land together, and each map has
// a tune of its own, worked out from its number.

import { WINGS, dice, hash } from "./rules/shared.js";

const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const MAJOR = [0, 2, 4, 5, 7, 9, 11],
  MINOR = [0, 2, 3, 5, 7, 8, 10],
  DORIAN = [0, 2, 3, 5, 7, 9, 10],
  MIXO = [0, 2, 4, 5, 7, 9, 10];
const AHEAD = 0.32; // seconds of music written down in advance

// ---- the bands ----------------------------------------------------------------------------
// Who plays in each room. `wet` is how long the room rings, and how much; `loud` evens them out.

const BANDS = {
  bench: {
    key: 60,
    scale: MAJOR,
    lead: "xylo",
    other: "whistle",
    bass: ["two", "tuba"],
    comp: ["oompah", "pizz"],
    kit: "workshop",
    swing: 0.1,
    wet: [0.9, 0.14],
    loud: 1.2,
    second: 0.53,
  },
  musicbox: {
    key: 57,
    scale: MINOR,
    lead: "box",
    other: "celesta",
    bass: ["long", "cello"],
    comp: ["arp", "harp"],
    kit: "clockwork",
    swing: 0,
    wet: [2.4, 0.3],
    loud: 0.89,
    second: 1.8,
  },
  clocktower: {
    key: 62,
    scale: MINOR,
    lead: "reed",
    other: "chime",
    bass: ["drive", "tuba"],
    comp: ["stab", "pizz"],
    kit: "tower",
    swing: 0,
    wet: [2.8, 0.26],
    loud: 0.75,
    second: 1,
  },
  nursery: {
    key: 65,
    scale: MAJOR,
    lead: "piano",
    other: "whistle",
    bass: ["two", "tuba"],
    comp: ["offbeat", "pizz"],
    kit: "claps",
    swing: 0.14,
    wet: [0.8, 0.12],
    loud: 1.19,
    second: 0.62,
  },
  snowglobe: {
    key: 63,
    scale: MAJOR,
    lead: "celesta",
    other: "box",
    bass: ["long", "cello"],
    comp: ["arp", "harp"],
    kit: "sleigh",
    swing: 0.08,
    wet: [2.4, 0.28],
    loud: 1.13,
    second: 0.8,
  },
  carousel: {
    key: 55,
    scale: MAJOR,
    lead: "calliope",
    other: "whistle",
    bass: ["two", "tuba"],
    comp: ["oompah", "calliope"],
    kit: "waltz",
    three: true,
    swing: 0,
    wet: [1.6, 0.2],
    loud: 1.05,
    second: 0.89,
  },
  tinmoon: {
    key: 58,
    scale: DORIAN,
    lead: "theremin",
    other: "blip",
    bass: ["octaves", "synth"],
    comp: ["arp", "blip"],
    kit: "rocket",
    swing: 0,
    wet: [2.2, 0.26],
    loud: 0.94,
    second: 4.2,
  },
  paintshop: {
    key: 56,
    scale: MIXO,
    lead: "reed",
    other: "brass",
    bass: ["funk", "synth"],
    comp: ["offbeat", "banjo"],
    kit: "funk",
    swing: 0.1,
    wet: [0.9, 0.12],
    loud: 0.86,
    second: 1.45,
  },
  foundry: {
    key: 60,
    scale: MINOR,
    lead: "brass",
    other: "reed",
    bass: ["drive", "synth"],
    comp: ["stab", "brass"],
    kit: "anvils",
    swing: 0,
    wet: [1.7, 0.2],
    loud: 0.95,
    second: 0.78,
  },
  bathtub: {
    key: 62,
    scale: MAJOR,
    lead: "marimba",
    other: "whistle",
    bass: ["funk", "upright"],
    comp: ["offbeat", "marimba"],
    kit: "bubbles",
    swing: 0.08,
    wet: [1.9, 0.26],
    loud: 1.32,
    second: 0.5,
  },
  railway: {
    key: 55,
    scale: MAJOR,
    lead: "banjo",
    other: "reed",
    bass: ["two", "upright"],
    comp: ["chop", "banjo"],
    kit: "train",
    swing: 0.06,
    wet: [0.9, 0.12],
    loud: 1.9,
    second: 0.47,
  },
  theatre: {
    key: 58,
    scale: MAJOR,
    lead: "reed",
    other: "brass",
    bass: ["walk", "tuba"],
    comp: ["oompah", "piano"],
    kit: "pit",
    swing: 0.16,
    wet: [1.4, 0.18],
    loud: 0.76,
    second: 1.6,
  },
  sweets: {
    key: 64,
    scale: MAJOR,
    lead: "vibes",
    other: "celesta",
    bass: ["funk", "upright"],
    comp: ["offbeat", "piano"],
    kit: "pop",
    swing: 0.12,
    wet: [1.1, 0.16],
    loud: 0.884,
    second: 1.15,
  },
  arcade: {
    key: 57,
    scale: MINOR,
    lead: "chip",
    other: "blip",
    bass: ["octaves", "synth"],
    comp: ["run", "blip"],
    kit: "chips",
    swing: 0,
    wet: [0.5, 0.07],
    loud: 1.05,
    second: 4.4,
  },
  breakfast: {
    key: 60,
    scale: MAJOR,
    lead: "accordion",
    other: "reed",
    bass: ["two", "tuba"],
    comp: ["oompah", "accordion"],
    kit: "spoons",
    three: true,
    swing: 0,
    wet: [1, 0.14],
    loud: 1.34,
    second: 0.539,
  },
  goldfish: {
    key: 61,
    scale: MAJOR,
    lead: "flute",
    other: "vibes",
    bass: ["long", "upright"],
    comp: ["arp", "vibes"],
    kit: "reef",
    swing: 0.06,
    wet: [2.6, 0.32],
    loud: 0.75,
    second: 1.83,
  },
  sewing: {
    key: 62,
    scale: MIXO,
    lead: "fiddle",
    other: "whistle",
    bass: ["two", "upright"],
    comp: ["chop", "pizz"],
    kit: "stitch",
    swing: 0.05,
    wet: [0.8, 0.12],
    loud: 1.74,
    second: 0.45,
  },
  games: {
    key: 58,
    scale: DORIAN,
    lead: "reed",
    other: "vibes",
    bass: ["walk", "upright"],
    comp: ["stab", "piano"],
    kit: "cards",
    swing: 0.24,
    wet: [1.1, 0.14],
    loud: 0.851,
    second: 1.49,
  },
  ghosttrain: {
    key: 57,
    scale: MINOR,
    lead: "organ",
    other: "theremin",
    bass: ["drive", "tuba"],
    comp: ["stab", "organ"],
    kit: "bones",
    swing: 0,
    wet: [2.7, 0.3],
    loud: 1.06,
    second: 0.634,
  },
  popup: {
    key: 65,
    scale: MAJOR,
    lead: "flute",
    other: "box",
    bass: ["long", "cello"],
    comp: ["arp", "guitar"],
    kit: "paper",
    swing: 0.1,
    wet: [1.2, 0.18],
    loud: 0.747,
    second: 1.45,
  },
  greenhouse: {
    key: 60,
    scale: MAJOR,
    lead: "marimba",
    other: "flute",
    bass: ["bossa", "upright"],
    comp: ["bossa", "guitar"],
    kit: "bossa",
    swing: 0,
    wet: [1.2, 0.18],
    loud: 1.15,
    second: 0.727,
  },
  sandpit: {
    key: 62,
    scale: MAJOR,
    lead: "steelpan",
    other: "brass",
    bass: ["calypso", "upright"],
    comp: ["strum", "guitar"],
    kit: "calypso",
    swing: 0.04,
    wet: [0.9, 0.14],
    loud: 1.38,
    second: 0.64,
  },
  kaleido: {
    key: 59,
    scale: DORIAN,
    lead: "glass",
    other: "chime",
    bass: ["octaves", "synth"],
    comp: ["run", "glass"],
    kit: "mirrors",
    swing: 0,
    wet: [2.4, 0.28],
    loud: 1.02,
    second: 0.652,
  },
  bottle: {
    key: 57,
    scale: DORIAN,
    lead: "fiddle",
    other: "accordion",
    bass: ["two", "tuba"],
    comp: ["oompah", "guitar"],
    kit: "deck",
    three: true,
    swing: 0,
    wet: [1.3, 0.18],
    loud: 1.31,
    second: 0.951,
  },
};

// x is a hit, o a soft one; the number is how far into the race it joins in.
const KITS = {
  workshop: [
    ["kick", "x.......x.......", 0], ["tock", "x...o...x...o...", 0], ["tick", "..o...o...o...o.", 0],
    ["brush", "....x.......x...", 1], ["clink", "......x..x....x.", 2], ["hat", "x.o.x.o.x.o.x.o.", 3],
  ],
  clockwork: [
    ["tock", "x.......x.......", 0], ["tick", "....x.......x...", 0], ["kick", "o.......o.......", 1],
    ["brush", "....o..o....o..o", 2], ["hat", "..o...o...o...o.", 2],
  ],
  tower: [
    ["kick", "x.......x.x.....", 0], ["tock", "x...x...x...x...", 0], ["tick", "..x...x...x...x.", 0],
    ["snare", "....x..o....x.oo", 1], ["hat", "x.x.x.x.x.x.x.x.", 2], ["clink", "..........x...x.", 3],
  ],
  claps: [
    ["kick", "x.....x.x.......", 0], ["clap", "....x.......x...", 0], ["tick", "..o...o...o...o.", 0],
    ["tock", "x..x..x...x.x...", 1], ["hat", "x.o.x.o.x.o.x.oo", 2], ["clink", "x.......x.......", 3],
  ],
  sleigh: [
    ["bells", "x.o.x.o.x.o.x.o.", 0], ["kick", "x.......x.......", 1], ["tock", "....o.......o...", 0],
    ["brush", "....x.......x...", 2], ["tick", "..o..o..o..o..o.", 3],
  ],
  waltz: [
    ["kick", "x...........", 0], ["bells", "....x...x...", 0], ["snare", "....o...o...", 1],
    ["tick", "..o...o...o.", 2], ["crash", "x...........", 9], ["hat", "x.x.x.x.x.x.", 3],
  ],
  rocket: [
    ["kick", "x...x...x...x...", 0], ["hat", "..x...x...x...x.", 0], ["clap", "....x.......x...", 1],
    ["tick", "x..x..x...x..x..", 2], ["clink", "...x......x.....", 3],
  ],
  funk: [
    ["kick", "x..o..x...x.....", 0], ["snare", "....x..o.o..x...", 0], ["hat", "x.xxx.x.x.xxx.x.", 0],
    ["clap", "....x.......x...", 2], ["tock", "..x..x....x..x..", 2], ["bells", "x.x.x.x.x.x.x.x.", 3],
  ],
  anvils: [
    ["kick", "x.....x.x.....x.", 0], ["anvil", "....x.......x...", 0], ["hiss", "........x.......", 1],
    ["snare", "....x..o....x..o", 1], ["hat", "xoxoxoxoxoxoxoxo", 2], ["clink", "x..x..x..x..x.x.", 3],
  ],
  bubbles: [
    ["kick", "x.....x...x.....", 0], ["tock", "..x..x..x..x..x.", 0], ["bubble", "......x.......x.", 0],
    ["brush", "....x.......x...", 1], ["hat", "x.o.x.o.x.o.x.o.", 2], ["clap", "....x.......x..o", 3],
  ],
  train: [
    ["brush", "xooxoooxxooxooox", 0], ["kick", "x.......x.......", 0], ["snare", "....o.......o...", 1],
    ["tick", "..o...o...o...o.", 2], ["hiss", "x...............", 2], ["clap", "....x.......x...", 3],
  ],
  pit: [
    ["kick", "x.......x.......", 0], ["snare", "....x..o....x.o.", 0], ["hat", "x...x.x.x...x.x.", 0],
    ["tock", "..o.....o.o.....", 1], ["clink", "............x...", 2], ["bells", "x.x.x.x.x.x.x.x.", 3],
  ],
  pop: [
    ["kick", "x...x...x...x...", 0], ["clap", "....x.......x...", 0], ["pop", "..x..x....x..x..", 0],
    ["hat", "x.o.x.o.x.o.x.o.", 1], ["shaker", "xoxoxoxoxoxoxoxo", 2], ["clink", "x.......x.....x.", 3],
  ],
  chips: [
    ["kick", "x..x..x.x..x..x.", 0], ["noise", "....x.......x...", 0], ["hat", "x.x.x.x.x.x.x.x.", 0],
    ["pop", "..............xx", 1], ["noise", "..o....o..o....o", 2], ["clink", "x...x...x...x...", 3],
  ],
  spoons: [
    ["kick", "x...........", 0], ["clink", "....x...x...", 0], ["brush", "....o...o...", 1],
    ["tock", "x.....x.....", 1], ["tick", "..o...o...o.", 2], ["hat", "x.x.x.x.x.x.", 3],
  ],
  reef: [
    ["bubble", "......x.......x.", 0], ["shaker", "x.o.x.o.x.o.x.o.", 0], ["kick", "x.......x.......", 1],
    ["conga", "..x..x....x..x..", 1], ["wash", "x...............", 0], ["brush", "....x.......x...", 2],
    ["bells", "x...x...x...x...", 3],
  ],
  stitch: [
    ["tick", "xxoxxxoxxxoxxxox", 0], ["kick", "x.......x.......", 0], ["snip", "....x.......x...", 0],
    ["tock", "..o..o....o..o..", 1], ["brush", "....x.......x..o", 2], ["clap", "....x.......x...", 3],
  ],
  cards: [
    ["hat", "x...x.o.x...x.o.", 0], ["brush", "....x.......x...", 0], ["kick", "o...o...o...o...", 0],
    ["rim", "......x.......x.", 1], ["snare", "..........o.....", 2], ["crash", "x...............", 3],
  ],
  bones: [
    ["bone", "x.x..x.xx.x..x.x", 0], ["kick", "x.......x.x.....", 0], ["rim", "....x.......x...", 0],
    ["snare", "....x..o....x.oo", 1], ["hiss", "x...............", 2], ["clink", "..x...x...x...x.", 3],
  ],
  paper: [
    ["brush", "x.o.x.o.x.o.x.o.", 0], ["tick", "....x.......x...", 0], ["kick", "x.......x.......", 1],
    ["snip", "......x.......x.", 1], ["clap", "....x.......x...", 2], ["shaker", "xoxoxoxoxoxoxoxo", 3],
  ],
  bossa: [
    ["rim", "x..x..x...x..x..", 0], ["shaker", "xoxoxoxoxoxoxoxo", 0], ["kick", "x.....x.x.....x.", 0],
    ["conga", "....o.......o.xx", 1], ["brush", "....x.......x...", 2], ["clink", "x.........x.....", 3],
  ],
  calypso: [
    ["kick", "x.....x.x.....x.", 0], ["conga", "..x.x..x..x.x..x", 0], ["shaker", "x.xxx.xxx.xxx.xx", 0],
    ["clink", "x..x..x..x..x...", 1], ["snare", "....x.......x..o", 2], ["clap", "....x.......x...", 3],
  ],
  mirrors: [
    ["kick", "x...x...x...x...", 0], ["hat", "..x...x...x...x.", 0], ["clink", "x..x..x..x..x.x.", 1],
    ["clap", "....x.......x...", 1], ["shaker", "xoxoxoxoxoxoxoxo", 2], ["bells", "x.x.x.x.x.x.x.x.", 3],
  ],
  deck: [
    ["kick", "x.....o.....", 0], ["tock", "....x...x...", 0], ["wash", "x...........", 0], ["clap", "....x...x...", 1],
    ["shaker", "x.x.x.x.x.x.", 2], ["snare", "....x...x.oo", 3],
  ],
};

const STYLE = {
  bass: {
    two: [[0, 0, 4], [8, 4, 4]],
    long: [[0, 0, 14]],
    drive: [[0, 0, 2], [4, 0, 2], [6, 0, 2], [8, 0, 2], [12, 4, 2], [14, 0, 2]],
    octaves: [[0, 0, 2], [2, 7, 1], [4, 0, 2], [6, 7, 1], [8, 0, 2], [10, 7, 1], [12, 4, 2], [14, 7, 1]],
    funk: [[0, 0, 3], [3, 0, 1], [6, 7, 1], [8, 0, 2], [11, 4, 1], [14, 6, 1]],
    walk: [[0, 0, 3], [4, 2, 3], [8, 4, 3], [12, 5, 3]],
    bossa: [[0, 0, 5], [6, 4, 2], [8, 4, 5], [14, 0, 2]],
    calypso: [[0, 0, 4], [6, 2, 2], [8, 4, 3], [12, 2, 2], [14, 1, 2]],
  },
  comp: {
    oompah: "....x.......x...",
    offbeat: "..x...x...x...x.",
    stab: "x..x..x...x.x...",
    chop: "....x..o....x.oo",
    arp: "x.x.x.x.x.x.x.x.",
    bossa: "x..x..x...x..x..",
    strum: "..xo..x...xo..x.",
    run: "xxxxxxxxxxxxxxxx",
  },
};

const WALTZ = { bass: [[0, 0, 4], [8, 4, 2]], comp: "....x...x..." };

const CHANGES = {
  bright: [[0, 5, 3, 4], [0, 3, 0, 4], [0, 4, 5, 3], [0, 5, 1, 4], [0, 2, 3, 4], [0, 3, 1, 4], [0, 0, 3, 4]],
  dark: [[0, 5, 2, 6], [0, 3, 4, 0], [0, 6, 5, 4], [0, 3, 6, 2], [0, 5, 3, 4], [0, 2, 5, 4]],
  bridge: [[3, 3, 0, 0], [5, 3, 1, 4], [3, 4, 2, 5], [1, 4, 0, 5], [5, 2, 3, 4]],
};

const RHYTHM = [
  "x..x..x.x...x...", "x.x.x...x.x.x...", "x...x.x.x..x..x.", "x..x..x...x.x...", "x.xxx.x.x.x.x...",
  "x...x...x.x.x.x.", "x.x...x.x.x...x.", "xxx.x.x.x..x.x..",
];

const RHYTHM3 = ["x...x...x...", "x.....x.x...", "x.x.x.x.x...", "x...x.x.x.x.", "x..x..x...x."];
const LAST = "x...x...x.......", LAST3 = "x...........";
const MOVES = [
  [1, 1, 1, -1, -1, 1, 1], [-1, -1, 1, 1, -1, -1, 1], [2, -1, -1, 2, -1, -1, 1], [1, -1, 2, -1, 1, -1, -1],
  [-1, 1, 1, -2, 1, 1, -1], [3, -1, -1, -1, 1, 1, -2],
];

// Eight bars of tune over eight chords: two little figures, taken for a walk.
function tune(rand, chords, three) {
  const cells = rand.shuffle(three ? RHYTHM3 : RHYTHM), moves = rand.shuffle(MOVES);
  const plan = [0, 1, 0, 2, 0, 1, 0, 9];
  const inChord = (p, d) => [0, 2, 4].includes((((p - d) % 7) + 7) % 7);
  const near = (p, d, lean) => {
    for (let k = 0; k < 7; k += 1) {
      const a = p + (lean >= 0 ? k : -k), b = p - (lean >= 0 ? k : -k);
      if (inChord(a, d)) return a;
      if (inChord(b, d)) return b;
    }
    return p;
  };
  let p = rand.pick([7, 9, 11]);
  return chords.map((d, bar) => {
    const kind = plan[bar], cell = kind === 9 ? (three ? LAST3 : LAST) : cells[kind], move = moves[kind % 3];
    const at = [...cell].map((c, i) => (c === "x" ? i : -1)).filter((i) => i >= 0);
    return at.map((s, j) => {
      const m = move[j % move.length] * (p > 12 ? -Math.abs(1) * Math.sign(move[j % move.length] || 1) : 1);
      if (j === 0) p = near(p, d, m);
      else if (s % 4 === 0) p = near(p + m, d, m);
      else p += Math.sign(m);
      if (p > 14) p -= 3;
      if (p < 4) p += 3;
      if (kind === 9 && j === at.length - 1) p = p > 10 ? 14 : 7;
      return [s, p, (at[j + 1] ?? cell.length) - s];
    });
  });
}

// ---- instruments ----------------------------------------------------------------------------
// (sound, where to, when, pitch, how long, how loud)

const VOICES = {
  box(s, o, t, m, d, v) {
    const f = hz(m + 12);
    s.osc(o, "sine", f, t, 0.002, 1.3, v * 0.42);
    s.osc(o, "sine", f * 2.01, t, 0.002, 0.5, v * 0.13);
    s.osc(o, "sine", f * 5.43, t, 0.001, 0.06, v * 0.12);
  },
  celesta(s, o, t, m, d, v) {
    const f = hz(m + 12);
    s.osc(o, "sine", f, t, 0.003, 0.9, v * 0.4);
    s.osc(o, "triangle", f * 2, t, 0.003, 0.35, v * 0.12);
    s.osc(o, "sine", f * 4, t, 0.002, 0.18, v * 0.1);
  },
  xylo(s, o, t, m, d, v) {
    const f = hz(m + 12);
    s.osc(o, "sine", f, t, 0.001, 0.26, v * 0.55);
    s.osc(o, "sine", f * 3, t, 0.001, 0.07, v * 0.22);
    s.hiss(o, t, 0.018, v * 0.22, "bandpass", 2600, 1.2);
  },
  marimba(s, o, t, m, d, v) {
    const f = hz(m);
    s.osc(o, "sine", f, t, 0.002, 0.42, v * 0.7);
    s.osc(o, "sine", f * 4, t, 0.001, 0.09, v * 0.2);
    s.osc(o, "sine", f * 9.9, t, 0.001, 0.03, v * 0.06);
  },
  piano(s, o, t, m, d, v) {
    const f = hz(m + 12);
    s.osc(o, "triangle", f, t, 0.002, 0.5, v * 0.34);
    s.osc(o, "sine", f * 2.76, t, 0.001, 0.22, v * 0.13);
    s.osc(o, "sine", f * 5.4, t, 0.001, 0.08, v * 0.08);
    s.hiss(o, t, 0.012, v * 0.16, "highpass", 3200, 0.5);
  },
  chime(s, o, t, m, d, v) {
    const f = hz(m);
    for (const [k, a, e] of [[1, 0.3, 2.2], [2, 0.26, 1.7], [2.76, 0.16, 1.1], [4.07, 0.12, 0.8], [5.4, 0.06, 0.4]])
      s.osc(o, "sine", f * k, t, 0.003, e, v * a);
  },
  whistle(s, o, t, m, d, v) {
    const g = s.held(o, t, 0.035, d, 0.09, v * 0.26);
    const q = s.wave(g, "sine", hz(m + 12), t, d + 0.15);
    s.wobble(q, t, d + 0.15, 5.6, hz(m + 12) * 0.008, 0.12);
    s.hiss(o, t, d, v * 0.025, "bandpass", hz(m + 12), 3);
  },
  reed(s, o, t, m, d, v) {
    const f = hz(m + 12), g = s.held(s.low(o, f * 3.2 + 500, 1.2), t, 0.018, d * 0.92, 0.05, v * 0.2);
    const q = s.wave(g, "square", f, t, d + 0.1);
    s.wobble(q, t, d + 0.1, 5.2, f * 0.007, 0.16);
    s.wave(g, "triangle", f * 2, t, d + 0.1, 0.3);
  },
  calliope(s, o, t, m, d, v) {
    const f = hz(m + 12), g = s.held(s.low(o, 4200, 0.4), t, 0.02, d * 0.85, 0.07, v * 0.2);
    const q = s.wave(g, "triangle", f, t, d + 0.12);
    s.wobble(q, t, d + 0.12, 6.4, f * 0.01, 0);
    s.wave(g, "square", f, t, d + 0.12, 0.16);
    s.wave(g, "sine", f * 2.003, t, d + 0.12, 0.42);
    s.hiss(o, t, 0.05, v * 0.05, "bandpass", f * 2, 2);
  },
  brass(s, o, t, m, d, v) {
    const f = hz(m), l = s.low(o, 500, 1.6);
    l.frequency.setValueAtTime(420, t);
    l.frequency.linearRampToValueAtTime(f * 4 + 900, t + 0.05);
    l.frequency.exponentialRampToValueAtTime(f * 2 + 500, t + d + 0.08);
    const g = s.held(l, t, 0.022, d * 0.9, 0.06, v * 0.24);
    s.wave(g, "sawtooth", f, t, d + 0.12);
    s.wave(g, "sawtooth", f * 1.005, t, d + 0.12, 0.6);
  },
  theremin(s, o, t, m, d, v) {
    const f = hz(m + 12), g = s.held(o, t, 0.05, d, 0.12, v * 0.24);
    const q = s.wave(g, "sine", s.slide || f, t, d + 0.2);
    q.frequency.exponentialRampToValueAtTime(f, t + 0.075);
    s.wobble(q, t, d + 0.2, 6.1, f * 0.014, 0.08);
    s.wave(g, "triangle", f * 2, t + 0.07, d + 0.1, 0.08);
    s.slide = f;
  },
  blip(s, o, t, m, d, v) {
    s.osc(s.low(o, 2600, 2), "square", hz(m + 12), t, 0.002, 0.13, v * 0.15);
  },
  pizz(s, o, t, m, d, v) {
    s.pluck(o, t, m, v * 0.75, 0.35, 0.5);
  },
  harp(s, o, t, m, d, v) {
    s.pluck(o, t, m, v * 0.7, 0.42, 1.6);
  },
  banjo(s, o, t, m, d, v) {
    s.pluck(o, t, m + 12, v * 0.6, 0.95, 0.7);
  },
  vibes(s, o, t, m, d, v) {
    const f = hz(m + 12);
    s.osc(o, "sine", f, t, 0.003, 1.3, v * 0.3);
    s.osc(o, "sine", f + 5.2, t, 0.003, 1.3, v * 0.2);
    s.osc(o, "sine", f * 4, t, 0.002, 0.2, v * 0.09);
  },
  glass(s, o, t, m, d, v) {
    const f = hz(m + 12);
    s.osc(o, "sine", f, t, 0.014, 1.1, v * 0.32);
    s.osc(o, "triangle", f * 1.004, t, 0.03, 0.7, v * 0.12);
    s.osc(o, "sine", f * 2.76, t, 0.004, 0.3, v * 0.08);
  },
  steelpan(s, o, t, m, d, v) {
    const f = hz(m + 12);
    s.osc(o, "sine", f * 1.012, t, 0.002, 0.6, v * 0.36, f, 0.05);
    s.osc(o, "sine", f * 2.01, t, 0.014, 0.42, v * 0.24);
    s.osc(o, "sine", f * 3.02, t, 0.004, 0.18, v * 0.1);
    s.osc(o, "triangle", f * 4.2, t, 0.001, 0.04, v * 0.1);
  },
  chip(s, o, t, m, d, v) {
    const f = hz(m + 12), g = s.held(s.low(o, 5200, 0.5), t, 0.003, d * 0.82, 0.03, v * 0.13);
    const q = s.wave(g, "square", f, t, d + 0.05);
    s.wobble(q, t, d + 0.05, 7, f * 0.01, 0.1);
    s.wave(g, "square", f * 1.007, t, d + 0.05, 0.45);
    s.osc(o, "square", f * 2, t, 0.001, 0.04, v * 0.06);
  },
  accordion(s, o, t, m, d, v) {
    const f = hz(m + 12), g = s.held(s.low(o, 3600, 0.5), t, 0.03, d * 0.88, 0.07, v * 0.12);
    s.wave(g, "sawtooth", f, t, d + 0.1);
    s.wave(g, "square", f * 1.008, t, d + 0.1, 0.5);
    s.wave(g, "sawtooth", f * 0.5, t, d + 0.1, 0.4);
  },
  fiddle(s, o, t, m, d, v) {
    const f = hz(m + 12), g = s.held(s.low(o, 4200, 0.9), t, 0.04, d * 0.94, 0.07, v * 0.15);
    const q = s.wave(g, "sawtooth", f * 0.985, t, d + 0.1);
    q.frequency.linearRampToValueAtTime(f, t + 0.05);
    s.wobble(q, t, d + 0.1, 5.9, f * 0.009, 0.12);
    s.wave(g, "triangle", f, t, d + 0.1, 0.5);
    s.hiss(o, t, 0.05, v * 0.05, "bandpass", 3000, 1.2);
  },
  flute(s, o, t, m, d, v) {
    const f = hz(m + 12), g = s.held(s.low(o, 2600, 0.5), t, 0.05, d * 0.95, 0.09, v * 0.3);
    const q = s.wave(g, "triangle", f, t, d + 0.14);
    s.wobble(q, t, d + 0.14, 5.1, f * 0.006, 0.18);
    s.wave(g, "sine", f * 2, t, d + 0.14, 0.2);
    s.hiss(o, t, Math.min(d, 0.14), v * 0.07, "bandpass", f * 2, 2.5);
  },
  organ(s, o, t, m, d, v) {
    const f = hz(m), g = s.held(o, t, 0.008, d * 0.92, 0.05, v * 0.13);
    for (const [k, a] of [[1, 0.8], [2.004, 0.7], [3, 0.42], [4.01, 0.36], [8, 0.16]])
      s.wave(g, "sine", f * k, t, d + 0.08, a);
    s.hiss(o, t, 0.01, v * 0.08, "highpass", 2600, 0.5);
  },
  guitar(s, o, t, m, d, v) {
    s.pluck(o, t, m, v * 0.72, 0.7, 1.1);
  },
  tuba(s, o, t, m, d, v) {
    const f = hz(m - 24), g = s.held(s.low(o, 420, 0.8), t, 0.016, d * 0.7, 0.08, v * 0.32);
    s.wave(g, "triangle", f, t, d + 0.1);
    s.wave(g, "sawtooth", f, t, d + 0.1, 0.34);
  },
  upright(s, o, t, m, d, v) {
    const f = hz(m - 24);
    s.osc(o, "triangle", f, t, 0.004, 0.42, v * 0.62);
    s.osc(o, "sine", f * 2, t, 0.003, 0.2, v * 0.2);
    s.hiss(o, t, 0.02, v * 0.12, "lowpass", 900, 0.6);
  },
  cello(s, o, t, m, d, v) {
    const f = hz(m - 24), g = s.held(s.low(o, 620, 0.6), t, 0.12, d * 0.9, 0.3, v * 0.15);
    s.wave(g, "sawtooth", f, t, d + 0.4);
    s.wave(g, "sawtooth", f * 1.004, t, d + 0.4, 0.7);
    s.wave(g, "sine", f, t, d + 0.4, 0.8);
  },
  synth(s, o, t, m, d, v) {
    const f = hz(m - 24), l = s.low(o, 300, 5);
    l.frequency.setValueAtTime(1500, t);
    l.frequency.exponentialRampToValueAtTime(190, t + 0.18);
    const g = s.held(l, t, 0.004, Math.min(d * 0.8, 0.24), 0.05, v * 0.27);
    s.wave(g, "sawtooth", f, t, d + 0.1);
    s.wave(g, "square", f * 0.5, t, d + 0.1, 0.4);
  },
};

const DRUMS = {
  kick(s, o, t, v) {
    s.osc(o, "sine", 150, t, 0.002, 0.2, v * 0.9, 46, 0.09);
    s.hiss(o, t, 0.008, v * 0.2, "lowpass", 2400, 0.5);
  },
  snare(s, o, t, v) {
    s.osc(o, "triangle", 210, t, 0.001, 0.09, v * 0.32, 150, 0.06);
    s.hiss(o, t, 0.13, v * 0.4, "highpass", 1500, 0.6);
  },
  brush(s, o, t, v) {
    s.hiss(o, t, 0.075, v * 0.2, "bandpass", 4200, 0.6);
  },
  hat(s, o, t, v) {
    s.hiss(o, t, 0.035, v * 0.13, "highpass", 8200, 0.7);
  },
  tick(s, o, t, v) {
    s.osc(o, "sine", 2350, t, 0.0008, 0.028, v * 0.22);
    s.hiss(o, t, 0.008, v * 0.14, "bandpass", 5200, 2);
  },
  tock(s, o, t, v) {
    s.osc(o, "sine", 1180, t, 0.0008, 0.05, v * 0.3);
    s.osc(o, "sine", 1790, t, 0.0008, 0.025, v * 0.12);
  },
  clap(s, o, t, v) {
    for (const [k, a] of [[0, 0.5], [0.011, 0.6], [0.023, 1]])
      s.hiss(o, t + k, k > 0.02 ? 0.1 : 0.012, v * 0.3 * a, "bandpass", 1500, 1.1);
  },
  clink(s, o, t, v) {
    for (const [f, a] of [[2093, 0.12], [3520, 0.09], [5274, 0.05]]) s.osc(o, "sine", f, t, 0.001, 0.16, v * a);
  },
  bells(s, o, t, v) {
    s.hiss(o, t, 0.07, v * 0.1, "bandpass", 7600, 3);
    s.osc(o, "sine", 6400, t, 0.001, 0.05, v * 0.03);
    s.osc(o, "sine", 5480, t, 0.001, 0.06, v * 0.03);
  },
  anvil(s, o, t, v) {
    for (const [f, a, d] of [[1240, 0.16, 0.5], [2010, 0.12, 0.36], [3170, 0.1, 0.24], [4630, 0.06, 0.14]])
      s.osc(o, "sine", f, t, 0.001, d, v * a);
    s.hiss(o, t, 0.02, v * 0.3, "highpass", 3000, 0.6);
  },
  hiss(s, o, t, v) {
    s.hiss(o, t, 0.4, v * 0.12, "bandpass", 3600, 0.5, 6200);
  },
  bubble(s, o, t, v) {
    const f = 380 + Math.random() * 260;
    s.osc(o, "sine", f, t, 0.004, 0.09, v * 0.3, f * 2.3, 0.08);
  },
  conga(s, o, t, v) {
    s.osc(o, "sine", 330, t, 0.001, 0.15, v * 0.42, 235, 0.05);
    s.hiss(o, t, 0.01, v * 0.14, "bandpass", 1800, 1);
  },
  shaker(s, o, t, v) {
    s.hiss(o, t, 0.045, v * 0.13, "bandpass", 6400, 1.1);
  },
  rim(s, o, t, v) {
    s.osc(o, "triangle", 1680, t, 0.0008, 0.03, v * 0.26);
    s.osc(o, "sine", 470, t, 0.0008, 0.04, v * 0.2);
  },
  noise(s, o, t, v) {
    s.hiss(o, t, 0.09, v * 0.26, "highpass", 900, 0.4);
    s.osc(s.low(o, 3000, 1), "square", 190, t, 0.001, 0.06, v * 0.14, 90, 0.05);
  },
  pop(s, o, t, v) {
    s.osc(o, "sine", 480, t, 0.001, 0.05, v * 0.26, 1250, 0.045);
  },
  snip(s, o, t, v) {
    for (const [k, f] of [[0, 5200], [0.05, 6800]]) {
      s.hiss(o, t + k, 0.022, v * 0.26, "highpass", f, 0.8);
      s.osc(o, "sine", 2700 + k * 9000, t + k, 0.0008, 0.03, v * 0.06);
    }
  },
  bone(s, o, t, v) {
    const f = 880 + Math.floor(Math.random() * 3) * 170;
    s.osc(o, "triangle", f, t, 0.0008, 0.045, v * 0.28);
    s.osc(o, "sine", f * 1.62, t, 0.0008, 0.025, v * 0.16);
  },
  wash(s, o, t, v) {
    s.hiss(o, t, 1.3, v * 0.1, "bandpass", 700, 0.4, 2600);
  },
  crash(s, o, t, v) {
    s.hiss(o, t, 1.1, v * 0.22, "highpass", 5200, 0.5);
    s.hiss(o, t, 0.4, v * 0.1, "bandpass", 3100, 1.4);
  },
};

// ---- the sound ------------------------------------------------------------------------------

// Everything is set by measuring it: the band at about -19 LUFS in every room, and what matters
// most to a player a little over it.
const LOUD = 0.7;
const LEVEL = {
  check: 0.68,
  key: 0.68,
  bell: 0.86,
  gone: 0.85,
  hit: 1.2,
  last: 1.25,
  tap: 1.3,
  pass: 1.5,
  iris: 1.6,
  wind: 1.6,
  dive: 1.65,
  slide: 1.9,
  climb: 1.9,
  boost: 2.1,
  lift: 2.2,
};

export class Sound {
  constructor() {
    this.muted = false;
    this.pans = { x: 0, y: 0, z: 0, rx: 1, rz: 0 };
    this.plucks = new Map();
    this.loops = new Map();
    this.free = 0;
  }

  // Browsers only let a page make a sound once somebody has touched it.
  wake() {
    if (!this.ctx) this.build(new AudioContext({ latencyHint: "interactive" }));
    if (this.ctx.state !== "running" && !document.hidden) this.ctx.resume();
  }

  sleep() {
    if (this.ctx) this.ctx.suspend();
  }

  build(ctx) {
    this.ctx = ctx;
    this.master = this.gain(this.muted ? 0 : LOUD, ctx.destination);
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -12;
    limit.knee.value = 9;
    limit.ratio.value = 8;
    limit.attack.value = 0.003;
    limit.release.value = 0.14;
    limit.connect(this.master);
    this.echo = ctx.createConvolver();
    this.echo.connect(limit);
    this.fx = this.gain(1.7, limit);
    this.fx.connect(this.gain(0.08, this.echo));
    this.music = this.gain(0.4, limit);
    this.wet = this.gain(0.15, this.echo);
    this.music.connect(this.wet);
    this.static = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = this.static.getChannelData(0);
    for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
    this.ring(1);
  }

  // How long the room rings for.
  ring(secs) {
    const { ctx } = this;
    if (this.rung === secs) return;
    this.rung = secs;
    const n = Math.floor(ctx.sampleRate * secs), b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c += 1) {
      const d = b.getChannelData(c);
      let l = 0;
      for (let i = 0; i < n; i += 1) {
        const u = i / n;
        l += (Math.random() * 2 - 1 - l) * (0.75 - u * 0.55);
        d[i] = l * (1 - u) ** 2.6 * Math.min(1, i / 120);
      }
    }
    this.echo.buffer = b;
  }

  mute(on) {
    this.muted = on;
    if (this.ctx) this.master.gain.setTargetAtTime(on ? 0 : LOUD, this.ctx.currentTime, 0.02);
  }

  // ---- parts ----

  gain(v, to) {
    const g = this.ctx.createGain();
    g.gain.value = v;
    if (to) g.connect(to);
    return g;
  }

  low(to, f, q) {
    const l = this.ctx.createBiquadFilter();
    l.type = "lowpass";
    l.frequency.value = Math.min(f, 15000);
    l.Q.value = q;
    l.connect(to);
    return l;
  }

  // Struck: a quick start, then dying away for d seconds, perhaps sliding to another pitch.
  osc(to, type, f, t, a, d, v, f2, slide) {
    if (f > 15000 || v < 0.0008) return;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + slide);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(v * 0.001, t + a + d);
    o.connect(g).connect(to);
    o.start(t);
    o.stop(t + a + d);
  }

  hiss(to, t, d, v, type, f, q, f2) {
    const s = this.ctx.createBufferSource(), l = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = this.static;
    l.type = type;
    l.Q.value = q;
    l.frequency.setValueAtTime(f, t);
    if (f2) l.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(v * 0.002, t + d);
    s.connect(l).connect(g).connect(to);
    s.start(t, Math.random() * 1.2, d + 0.02);
  }

  // Blown or bowed: up in a seconds, held, let go over r.
  held(to, t, a, d, r, v) {
    const g = this.ctx.createGain(), end = t + Math.max(a, d);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + a);
    g.gain.setValueAtTime(v, end);
    g.gain.linearRampToValueAtTime(0, end + r);
    g.connect(to);
    return g;
  }

  wave(to, type, f, t, d, k = 1) {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (k === 1) o.connect(to);
    else o.connect(this.gain(k, to));
    o.start(t);
    o.stop(t + d);
    return o;
  }

  wobble(o, t, d, rate, depth, after) {
    const l = this.ctx.createOscillator(), g = this.ctx.createGain();
    l.frequency.value = rate;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(depth, t + after + 0.05);
    l.connect(g).connect(o.frequency);
    l.start(t);
    l.stop(t + d);
  }

  // A plucked string, worked out once for every third of an octave and bent to fit.
  pluck(to, t, m, v, bright, secs) {
    const base = Math.round(m / 4) * 4, key = `${base}|${bright}`;
    let b = this.plucks.get(key);
    if (!b) {
      const rate = this.ctx.sampleRate, n = Math.floor(rate * secs), wide = rate / hz(base), size = Math.floor(wide);
      b = this.ctx.createBuffer(1, n, rate);
      const d = b.getChannelData(0), line = new Float32Array(size + 1);
      let l = 0;
      for (let i = 0; i <= size; i += 1) {
        l += (Math.random() * 2 - 1 - l) * (0.25 + bright * 0.75);
        line[i] = l;
      }
      const lose = Math.exp((-6.9 * size) / (rate * secs));
      let at = 0, was = 0;
      for (let i = 0; i < n; i += 1) {
        const y = line[at];
        d[i] = y * Math.min(1, (n - i) / 400);
        line[at] = lose * (y * (0.5 + bright * 0.42) + was * (0.5 - bright * 0.42));
        was = y;
        at = (at + 1) % size;
      }
      b.pitch = hz(base) * (wide / (size + (0.5 - bright * 0.42)));
      this.plucks.set(key, b);
    }
    const s = this.ctx.createBufferSource();
    s.buffer = b;
    s.playbackRate.value = hz(m) / b.pitch;
    s.connect(this.gain(v, to));
    s.start(t);
  }

  // A spring let go: up to a pitch, shivering.
  boing(to, t, a, b, d, v, rate = 24, deep = 0.18, type = "triangle") {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(), n = 48, c = new Float32Array(n);
    for (let i = 0; i < n; i += 1) {
      const u = i / (n - 1);
      c[i] = (a + (b - a) * u ** 0.55) * (1 + Math.sin(u * d * rate * 6.283) * deep * (1 - u * 0.6));
    }
    o.type = type;
    o.frequency.setValueCurveAtTime(c, t, d);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.006);
    g.gain.exponentialRampToValueAtTime(v * 0.002, t + d);
    o.connect(g).connect(to);
    o.start(t);
    o.stop(t + d);
  }

  // ---- the band -----------------------------------------------------------------------------

  // Learns the tune of a map. `beat` is how long a beat lasts.
  learn(number, wing, beat) {
    const band = BANDS[WINGS[wing].id], rand = dice(hash(number * 7 + 3));
    const dark = band.scale === MINOR || band.scale === DORIAN;
    const some = rand.shuffle(CHANGES[dark ? "dark" : "bright"]), over = rand.shuffle(CHANGES.bridge);
    const chords = {
      A: [...some[0], ...some[0].slice(0, 2), 4, 0],
      B: [...over[0], ...over[1].slice(0, 3), 4],
      C: [...some[1], ...some[1].slice(0, 3), 0],
    };
    this.song = {
      band,
      beat,
      chords,
      bar: band.three ? 12 : 16,
      key: band.key + rand.int(-2, 3),
      tunes: Object.fromEntries(Object.entries(chords).map(([k, c]) => [k, tune(rand, c, band.three)])),
      form: rand.pick(["AABA", "ABAC", "AABC", "ABAB"]),
      fill: rand.int(0, 3),
      flip: rand.chance(0.4), // now and then the second player leads
    };
    this.next = null;
    this.hurry = false;
    if (!this.ctx) return;
    this.ring(band.wet[0]);
    this.wet.gain.value = band.wet[1];
  }

  // The notes on a fresh sheet: whatever was still to come from the last one is dropped.
  stop(fade = 0.12) {
    if (!this.ctx || !this.bus) return;
    const { bus, ctx } = this;
    bus.gain.cancelScheduledValues(ctx.currentTime);
    bus.gain.setTargetAtTime(0, ctx.currentTime, fade / 3);
    setTimeout(() => bus.disconnect(), fade * 1000 + 900);
    this.bus = null;
  }

  // Keeps the band going. t is the room's clock in seconds since GO; `mode` is "race" or
  // "rest", which is the tune alone, on a music box.
  update(t, mode) {
    if (!this.ctx || !this.song || this.ctx.state !== "running") return;
    const { ctx, song } = this;
    // The room's clock and the sound card's, kept together. What is heard is late by however
    // long the card takes.
    const late = Math.min(0.12, ctx.outputLatency || ctx.baseLatency || 0);
    const zero = ctx.currentTime - t - Math.max(0, late - 0.02);
    this.zero = this.zero === undefined || Math.abs(zero - this.zero) > 0.04
      ? zero
      : this.zero + (zero - this.zero) * 0.02;
    if (mode !== this.mode) {
      this.stop();
      this.mode = mode;
      this.next = null;
    }
    if (!mode) return;
    if (!this.bus) this.bus = this.gain(mode === "rest" ? 1.1 : song.band.loud, this.music);
    const step = song.beat / 4;
    const first = Math.ceil((t - 0.02) / step);
    if (this.next === null || this.next < first - 2) this.next = first;
    while (this.next * step < t + AHEAD) {
      const i = this.next, odd = ((i % 4) + 4) % 4;
      const swing = (odd === 2 ? song.band.swing : odd === 3 ? song.band.swing * 0.5 : 0) * song.beat;
      const at = Math.max(ctx.currentTime, this.zero + i * step + swing);
      if (mode === "rest") this.softly(i, at, step);
      else this.bars(i, at, step);
      this.next += 1;
    }
  }

  pitch(degree, up = 0) {
    const { band, key } = this.song, n = Math.floor(degree / 7);
    return key + band.scale[degree - n * 7] + n * 12 + up;
  }

  part(bar) {
    const { song } = this, name = song.form[((Math.floor(bar / 8) % 4) + 4) % 4];
    return {
      name,
      at: ((bar % 8) + 8) % 8,
      chord: song.chords[name][((bar % 8) + 8) % 8],
      notes: song.tunes[name][((bar % 8) + 8) % 8],
    };
  }

  bars(i, t, step) {
    const { song, bus: o } = this, { band } = song;
    if (i < 0) return this.windUp(i, t, step);
    const bar = Math.floor(i / song.bar), s = i - bar * song.bar, block = Math.floor(bar / 8);
    const { chord, notes, at } = this.part(bar);
    if (s === 0) this.lift = this.hurry ? 2 : 0; // the last stretch goes up a tone
    const up = this.lift || 0, level = this.hurry ? 3 : [0, 1, 2, 1, 2, 2][block % 6] + (block > 0 && at > 5 ? 1 : 0);
    const rand = (k) => (hash(i * 31 + k) % 1000) / 1000;

    for (const [name, pattern, from] of KITS[band.kit]) {
      if (from > level) continue;
      const c = pattern[s];
      if (c !== ".") DRUMS[name](this, o, t, (c === "x" ? 0.8 : 0.4) * (0.9 + rand(1) * 0.2));
    }
    if (at === 7 && s >= song.bar - 4 && level > 0)
      DRUMS[["snare", "tock", "clink", "clap"][song.fill]](this, o, t, 0.25 + (s - song.bar + 4) * 0.12);
    if (s === 0 && at === 0 && block > 0) DRUMS.crash(this, o, t, 0.5);

    const bass = band.three ? WALTZ.bass : STYLE.bass[band.bass[0]];
    for (const [when, d, long] of bass)
      if (when === s)
        VOICES[band.bass[1]](
          this, o, t, this.pitch(chord + d, up) + (band.key + (chord > 4 ? 12 : 0) > 66 ? -12 : 0), long * step, 0.72,
        );

    const style = band.comp[0], beat = band.three ? WALTZ.comp : STYLE.comp[style];
    if (beat[s] !== ".") {
      const v = beat[s] === "o" ? 0.2 : 0.34;
      if (style === "arp" && !band.three)
        VOICES[band.comp[1]](this, o, t, this.pitch(chord + [0, 2, 4, 7, 9, 7, 4, 2][(s / 2) % 8], up), step * 2, v);
      else if (style === "run")
        VOICES[band.comp[1]](this, o, t, this.pitch(chord + [0, 4, 2, 7][s % 4], up), step, v * (s % 4 ? 0.7 : 1));
      else
        for (const [k, d] of [0, 2, 4].entries())
          VOICES[band.comp[1]](
            this, o, t + k * 0.004, this.pitch(chord + d - (chord > 3 ? 7 : 0), up), step * 1.6, v * 0.8,
          );
    }

    // The tune sits out the first two bars, then the other player has a turn at it.
    if (block === 0 && at < 2) return undefined;
    const swap = (block % 4 === 2) !== song.flip;
    for (const [when, d, long] of notes) {
      if (when !== s) continue;
      const v = when % 4 === 0 ? 0.95 : 0.78;
      VOICES[swap ? band.other : band.lead](this, o, t, this.pitch(d, up), long * step, swap ? v * band.second : v);
      if (level >= 2 && !swap) VOICES[band.other](this, o, t, this.pitch(d - 2, up), long * step, v * 0.4);
    }
    return undefined;
  }

  // Before GO: the escapement alone, then everything being wound.
  windUp(i, t, step) {
    const o = this.bus, beat = Math.round(i / 4);
    if (i % 4 === 0) DRUMS[beat % 2 ? "tick" : "tock"](this, o, t, 0.8);
    if (i % 4 === 0 && i < -12) VOICES[this.song.band.bass[1]](this, o, t, this.pitch(0), step * 3, 0.4);
    if (i % 2 === 0)
      VOICES[this.song.band.comp[1]](
        this, o, t, this.pitch([0, 2, 4, 7, 9, 11, 9, 7][((i / 2) % 8 + 8) % 8]), step * 2,
        0.22 + Math.max(0, i + 48) * 0.006,
      );
    if (i >= -8) { for (const k of [0, 0.5]) DRUMS.tick(this, o, t + k * step, 0.3 + (i + 8) * 0.08); }
  }

  softly(i, t, step) {
    const { song, bus: o } = this, bar = Math.floor(i / song.bar), s = i - bar * song.bar;
    const { chord, notes } = this.part(bar);
    if (s === 0) VOICES.cello(this, o, t, this.pitch(chord), song.bar * step, 0.36);
    if (s % 4 === 0) VOICES.harp(this, o, t, this.pitch(chord + [0, 4, 2, 4][(s / 4) % 4]), step * 4, 0.34);
    if (s % 8 === 0) DRUMS.tick(this, o, t, 0.24);
    for (const [when, d, long] of notes) if (when === s) VOICES.box(this, o, t, this.pitch(d), long * step, 0.62);
  }

  // ---- everything else ------------------------------------------------------------------------

  // Where the camera is, and which way is right.
  hear(x, y, z, rx, rz) {
    Object.assign(this.pans, { x, y, z, rx, rz });
  }

  // An output for something happening at a place, or nothing if it is too far off to hear.
  from(p, reach = 34) {
    if (!p) return this.fx;
    const { x, y, z, rx, rz } = this.pans, dx = p.x - x, dy = p.y - y, dz = p.z - z, d = Math.hypot(dx, dy, dz);
    const near = clamp(1 - (d - 9) / reach, 0, 1);
    if (near <= 0.02) return null;
    const pan = this.ctx.createStereoPanner();
    pan.pan.value = clamp((dx * rx + dz * rz) / (d + 6), -0.8, 0.8);
    pan.connect(this.gain(near * near * 0.5, this.fx));
    return pan;
  }

  // Plays an effect, at a place if it is somebody else's.
  play(name, where, k = 1) {
    if (!this.ctx || this.ctx.state !== "running" || this.muted) return;
    const o = this.from(where);
    if (o) EFFECTS[name](this, this.gain(LEVEL[name] ?? 1, o), this.ctx.currentTime + 0.002, k);
  }

  // A sound that goes on for as long as it is asked for.
  loop(name, on, k = 1) {
    if (!this.ctx) return;
    let l = this.loops.get(name);
    if (!l) {
      if (!on) return;
      const s = this.ctx.createBufferSource(), b = this.ctx.createBiquadFilter(), g = this.gain(0, this.fx);
      s.buffer = this.static;
      s.loop = true;
      b.type = "bandpass";
      b.Q.value = name === "rail" ? 9 : 0.8;
      b.frequency.value = name === "rail" ? 2600 : 700;
      s.connect(b).connect(g);
      s.start();
      this.loops.set(name, l = { b, g });
    }
    const t = this.ctx.currentTime;
    l.g.gain.setTargetAtTime(on ? (name === "rail" ? 0.34 : 0.16) * k : 0, t, 0.05);
    if (on) l.b.frequency.setTargetAtTime((name === "rail" ? 1900 : 420) + k * 900, t, 0.08);
  }

  // The bars of the xylophone, in the key of the tune. A whole field running up it would drown
  // everything else, so the others only get a note in now and then.
  bar(n, where) {
    if (!this.ctx || !this.song || this.ctx.state !== "running") return;
    const o = this.from(where), t = this.ctx.currentTime;
    if (!o || (where && t < this.free)) return;
    if (where) this.free = t + 0.12;
    VOICES.marimba(this, o, t, this.pitch(n + 6, this.lift || 0), 0.4, where ? 0.22 : 0.32);
  }

  step(kind, where, k = 1) {
    if (!this.ctx || this.ctx.state !== "running" || this.muted) return;
    const o = this.from(where, 14);
    if (!o) return;
    const t = this.ctx.currentTime, j = 0.92 + Math.random() * 0.16;
    const [type, f, d, v, f2] =
      [
        ["sine", 2100, 0.02, 0.05, 1500], ["square", 640, 0.03, 0.05, 520], ["sine", 820, 0.035, 0.12, 600],
        ["sine", 1700, 0.018, 0.05, 1300], ["triangle", 300, 0.04, 0.1, 190], ["triangle", 420, 0.06, 0.06, 760],
        ["triangle", 260, 0.045, 0.12, 150], ["sine", 240, 0.07, 0.12, 460], ["sine", 120, 0.09, 0.2, 55],
        ["sine", 900, 0.02, 0.0, 800],
      ][kind];
    if (v) this.osc(o, type, f * j, t, 0.001, d, v * k, f2 * j, d);
    this.hiss(o, t, 0.022, 0.05 * k, "bandpass", 1700 * j, 0.8);
  }

  // The sound that each toy makes, and nobody else.
  squeak(kind, where) {
    if (!this.ctx || this.ctx.state !== "running" || this.muted) return;
    const o = this.from(where);
    if (o) SQUEAKS[kind][1](this, this.gain(SQUEAKS[kind][0], o), this.ctx.currentTime);
  }

  // Three notes and a flourish for whoever won; for anybody else, a kinder two.
  fanfare(won) {
    if (!this.ctx || !this.song || this.ctx.state !== "running") return;
    const t = this.ctx.currentTime + 0.05,
      b = Math.min(0.17, this.song.beat / 3),
      o = this.gain(won ? 0.73 : 0.95, this.fx);
    const notes = won
      ? [[0, 4, 1], [1, 4, 1], [2, 4, 1], [3, 7, 3], [6, 6, 1.5], [7.5, 7, 1.5], [9, 9, 6], [9, 11, 6], [9, 14, 6]]
      : [[0, 4, 2], [2, 7, 2], [4, 9, 5], [4, 7, 5]];
    for (const [when, d, long] of notes) {
      VOICES.brass(this, o, t + when * b, this.pitch(d), long * b, won ? 0.3 : 0.22);
      VOICES.box(this, o, t + when * b, this.pitch(d), long * b, 0.2);
    }
    if (won) {
      DRUMS.crash(this, o, t + 9 * b, 0.45);
      for (let i = 0; i < 6; i += 1) DRUMS.snare(this, o, t + (7.5 + i * 0.25) * b, 0.2 + i * 0.07);
    }
  }

  // The clock has beaten everyone: the spring lets go and the tune runs down.
  runDown() {
    if (!this.ctx || !this.song || this.ctx.state !== "running") return;
    const o = this.gain(0.75, this.fx);
    let t = this.ctx.currentTime + 0.05, gap = 0.09;
    for (let i = 0; i < 11; i += 1) {
      VOICES.box(this, o, t, this.pitch(11 - i) - i * 0.25, 0.4, 0.26);
      DRUMS.tick(this, o, t, 0.6);
      t += gap;
      gap *= 1.2;
    }
    this.boing(o, t, 220, 70, 0.9, 0.3, 9, 0.3);
  }
}

const EFFECTS = {
  jump(s, o, t) {
    s.boing(o, t, 250, 560, 0.2, 0.2, 26, 0.1);
    s.osc(o, "sine", 1400, t, 0.001, 0.02, 0.05);
  },
  spring(s, o, t) {
    s.boing(o, t, 330, 900, 0.36, 0.24, 25, 0.2);
    s.osc(o, "sine", 1760, t + 0.01, 0.002, 0.18, 0.06);
  },
  kick(s, o, t) {
    DRUMS.tock(s, o, t, 1.3);
    s.boing(o, t + 0.01, 300, 760, 0.24, 0.18, 22, 0.14);
  },
  dive(s, o, t) {
    s.hiss(o, t, 0.3, 0.3, "bandpass", 500, 1.1, 2400);
    s.boing(o, t, 620, 260, 0.22, 0.12, 14, 0.08);
  },
  slide(s, o, t) {
    s.hiss(o, t, 0.34, 0.26, "bandpass", 1500, 1.4, 520);
  },
  land(s, o, t, k) {
    s.osc(o, "sine", 165, t, 0.001, 0.07 + k * 0.05, 0.16 + k * 0.4, 62, 0.07);
    s.hiss(o, t, 0.03 + k * 0.03, 0.08 + k * 0.16, "lowpass", 1500, 0.5);
    if (k > 0.5) s.osc(o, "sine", 2700, t, 0.001, 0.09, 0.03 * k);
  },
  climb(s, o, t) {
    for (const k of [0, 0.06]) {
      s.osc(o, "sine", 900 + k * 3000, t + k, 0.001, 0.03, 0.14);
      s.hiss(o, t + k, 0.02, 0.1, "bandpass", 2200, 1);
    }
  },
  bounce(s, o, t) {
    s.osc(o, "sine", 210, t, 0.002, 0.4, 0.36, 74, 0.16);
    s.hiss(o, t, 0.05, 0.2, "lowpass", 1200, 0.5);
    s.boing(o, t + 0.02, 190, 640, 0.42, 0.2, 17, 0.16);
  },
  hit(s, o, t) {
    s.osc(o, "triangle", 430, t, 0.001, 0.12, 0.42, 250, 0.1);
    s.osc(o, "sine", 1130, t, 0.001, 0.2, 0.14);
    s.osc(o, "sine", 1720, t, 0.001, 0.15, 0.1);
    s.hiss(o, t, 0.06, 0.3, "bandpass", 1900, 0.7);
    s.boing(o, t + 0.05, 520, 210, 0.4, 0.13, 13, 0.3);
  },
  gone(s, o, t) {
    s.boing(o, t, 1250, 260, 0.62, 0.17, 7, 0.05, "sine");
  },
  back(s, o, t) {
    s.osc(o, "sine", 320, t, 0.002, 0.07, 0.3, 980, 0.06);
    s.osc(o, "sine", 1568, t + 0.05, 0.002, 0.3, 0.09);
  },
  flat(s, o, t) {
    s.osc(o, "sine", 120, t, 0.001, 0.2, 0.6, 45, 0.12);
    s.hiss(o, t, 0.12, 0.35, "lowpass", 900, 0.5);
    for (const k of [0, 4, 7]) s.osc(o, "sawtooth", hz(62 + k), t + 0.04, 0.02, 0.5, 0.05, hz(50 + k), 0.5);
  },
  check(s, o, t) {
    if (!s.song) return;
    for (const [k, d] of [[0, 7], [0.09, 9], [0.18, 11]]) {
      VOICES.box(s, o, t + k, s.pitch(d, s.lift || 0), 0.4, 0.22);
      VOICES.chime(s, o, t + k, s.pitch(d, s.lift || 0), 0.4, 0.08);
    }
  },
  key(s, o, t) {
    for (let i = 0; i < 9; i += 1) {
      const at = t + 0.34 * (1 - (1 - i / 9) ** 1.7);
      s.osc(o, "square", 1500 + i * 130, at, 0.0008, 0.014, 0.09);
      s.hiss(o, at, 0.012, 0.16, "bandpass", 3600, 1.5);
    }
    if (s.song)
      [7, 9, 11, 14, 16].forEach((d, i) => VOICES.box(s, o, t + 0.3 + i * 0.055, s.pitch(d, s.lift || 0), 0.4, 0.2));
  },
  boost(s, o, t) {
    s.hiss(o, t, 0.42, 0.34, "bandpass", 420, 0.9, 3200);
    s.osc(o, "sawtooth", 180, t, 0.01, 0.34, 0.09, 720, 0.3);
  },
  lift(s, o, t) {
    s.hiss(o, t, 0.6, 0.26, "bandpass", 380, 0.8, 1500);
  },
  rail(s, o, t) {
    s.osc(o, "sine", 2300, t, 0.001, 0.25, 0.13);
    s.osc(o, "sine", 3410, t, 0.001, 0.18, 0.08);
    s.hiss(o, t, 0.05, 0.2, "highpass", 4000, 0.6);
  },
  fly(s, o, t) {
    s.hiss(o, t, 0.7, 0.5, "lowpass", 900, 0.6, 90);
    s.osc(o, "sine", 118, t, 0.002, 0.5, 0.45, 34, 0.3);
    s.boing(o, t + 0.04, 260, 1100, 0.7, 0.12, 9, 0.06, "sine");
  },
  bell(s, o, t) {
    for (let i = 0; i < 4; i += 1)
      for (const [f, a, d] of [
        [523, 0.3, 2.6], [1047, 0.2, 2], [1256, 0.16, 1.6], [1568, 0.13, 1.4], [2093, 0.1, 1], [2790, 0.07, 0.6],
      ]) s.osc(o, "sine", f, t + i * 0.34, 0.002, d, a * (0.42 - i * 0.07));
  },
  count(s, o, t, k) {
    if (!s.song) return;
    VOICES.xylo(s, o, t, s.pitch(4), 0.3, 0.5);
    VOICES.chime(s, o, t, s.pitch(4), 0.3, 0.14);
    DRUMS.kick(s, o, t, 0.5 * k);
  },
  go(s, o, t) {
    if (!s.song) return;
    for (const d of [7, 9, 11, 14]) {
      VOICES.xylo(s, o, t, s.pitch(d), 0.5, 0.26);
      VOICES.chime(s, o, t, s.pitch(d), 0.5, 0.08);
    }
    DRUMS.crash(s, o, t, 0.4);
    s.boing(o, t, 300, 1500, 0.4, 0.14, 16, 0.1);
  },
  last(s, o, t) {
    DRUMS.tock(s, o, t, 1.2);
    s.osc(o, "sine", 1760, t, 0.001, 0.08, 0.1);
  },
  tap(s, o, t) {
    DRUMS.tock(s, o, t, 0.5);
  },
  pick(s, o, t) {
    s.boing(o, t, 420, 860, 0.16, 0.16, 28, 0.12);
    DRUMS.tick(s, o, t, 0.8);
  },
  wind(s, o, t) {
    for (let i = 0; i < 12; i += 1) {
      const at = t + i * 0.045;
      s.osc(o, "square", 900 + i * 95, at, 0.0008, 0.016, 0.08);
      s.hiss(o, at, 0.012, 0.18, "bandpass", 2800 + i * 120, 1.4);
    }
  },
  join(s, o, t) {
    if (!s.song) return;
    VOICES.piano(s, o, t, s.pitch(4), 0.2, 0.32);
    VOICES.piano(s, o, t + 0.09, s.pitch(7), 0.3, 0.32);
  },
  leave(s, o, t) {
    if (!s.song) return;
    VOICES.piano(s, o, t, s.pitch(7), 0.2, 0.24);
    VOICES.piano(s, o, t + 0.09, s.pitch(4), 0.3, 0.24);
  },
  pass(s, o, t) {
    s.boing(o, t, 700, 1300, 0.13, 0.1, 30, 0.06, "sine");
  },
  iris(s, o, t) {
    s.hiss(o, t, 0.34, 0.12, "bandpass", 2600, 1, 700);
  },
};

const SQUEAKS = [
  [1, (s, o, t) => {
    for (const k of [0, 0.13]) s.boing(o, t + k, 1900, 2700, 0.11, 0.17, 10, 0.12, "sine");
  }],
  [1.25, (s, o, t) => {
    [880, 660, 1320, 990].forEach((f, i) => s.osc(s.low(o, 3000, 1), "square", f, t + i * 0.075, 0.003, 0.07, 0.13));
  }],
  [1.6, (s, o, t) => {
    [0, 0.1, 0.2].forEach((k) => {
      s.osc(o, "sine", 760, t + k, 0.001, 0.05, 0.2, 520, 0.04);
      s.hiss(o, t + k, 0.02, 0.15, "bandpass", 1500, 1);
    });
  }],
  [0.42, (s, o, t) => {
    [76, 79, 84, 88].forEach((m, i) => VOICES.box(s, o, t + i * 0.08, m, 0.4, 0.26));
  }],
  [0.68, (s, o, t) => {
    for (const k of [0, 0.16]) {
      s.hiss(o, t + k, 0.34, 0.17, "highpass", 4600, 0.6);
      s.osc(o, "square", 840, t + k, 0.001, 0.1, 0.03);
      s.osc(o, "square", 1270, t + k, 0.001, 0.14, 0.03);
    }
  }],
  [0.85, (s, o, t) => {
    s.boing(o, t, 240, 720, 0.6, 0.26, 12, 0.32);
    s.osc(o, "sine", 500, t, 0.001, 0.05, 0.3, 1300, 0.04);
  }],
  [3.3, (s, o, t) => {
    for (const k of [0, 0.17]) {
      const f = s.ctx.createBiquadFilter();
      f.type = "bandpass";
      f.Q.value = 3.2;
      f.frequency.setValueAtTime(900, t + k);
      f.frequency.linearRampToValueAtTime(1500, t + k + 0.05);
      f.frequency.linearRampToValueAtTime(800, t + k + 0.14);
      f.connect(s.gain(0.9, o));
      s.osc(f, "sawtooth", 235, t + k, 0.01, 0.2, 0.34, 170, 0.14);
    }
  }],
  [2.5, (s, o, t) => {
    [[0, 620, 0.09], [0.12, 980, 0.13]].forEach(([k, c, d]) => {
      const f = s.ctx.createBiquadFilter();
      f.type = "bandpass";
      f.Q.value = 4;
      f.frequency.value = c;
      f.connect(s.gain(1, o));
      for (let i = 0; i < d / 0.017; i += 1) s.osc(f, "sawtooth", 150 + i * 4, t + k + i * 0.017, 0.001, 0.02, 0.4);
    });
  }],
  [0.6, (s, o, t) => {
    const g = s.held(s.low(o, 900, 2), t, 0.04, 0.3, 0.25, 0.16);
    const w = s.wave(g, "sawtooth", 165, t, 0.6);
    w.frequency.exponentialRampToValueAtTime(82, t + 0.55);
    s.wobble(w, t, 0.6, 27, 26, 0);
    s.hiss(o, t, 0.5, 0.3, "bandpass", 700, 0.7, 300);
  }],
  [0.65, (s, o, t) => {
    for (const [k, v] of [[1, 0.08], [1.5, 0.04], [2.02, 0.03]]) {
      const g = s.held(o, t, 0.12, 0.32, 0.3, v);
      const w = s.wave(g, "sine", 420 * k, t, 0.8);
      w.frequency.linearRampToValueAtTime(760 * k, t + 0.3);
      w.frequency.linearRampToValueAtTime(380 * k, t + 0.78);
      s.wobble(w, t, 0.8, 9, 14 * k, 0);
    }
  }],
];
