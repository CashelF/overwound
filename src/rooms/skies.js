// What is painted on the far wall of each room, and what lies at the bottom of it. Every one is
// a small program of its own, made when it is first wanted; stage.js puts them up.

import { HAZE } from "../render/paint.js";

const SHARED = /* glsl */ `
uniform sampler2D uNoise;
uniform float uTime, uBeat;
vec3 hash3(vec2 p) { vec3 q = vec3(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)), dot(p, vec2(419.2, 371.9))); return fract(sin(q) * 43758.5453); }
`;

// ---- skies -----------------------------------------------------------------------------
// Painted by the pixel, and never in focus. `d` is the way we are looking, `az` and `up` the same
// as an angle and a height, `c` the colour of the haze that way. LA, LB and LC are the colours of
// a room's own lights, which change with its mood.

const LOOKING = /* glsl */ `
varying vec3 vDir;
uniform vec3 uLamp[3], uInk[6];
#define LA uLamp[0]
#define LB uLamp[1]
#define LC uLamp[2]
${HAZE}
${SHARED}
// Lights a long way out of focus: soft discs with a brighter edge.
vec3 discs(vec2 p, float n, float size, float some, vec3 a, vec3 b) {
  vec2 g = p * n, i = floor(g), f = fract(g);
  vec3 r = hash3(i);
  float q = size * (0.45 + 0.55 * r.z), d = length(f - 0.5 - (r.xy - 0.5) * (1.0 - size * 1.9));
  float disc = smoothstep(q, q * 0.88, d) * (0.6 + 0.4 * smoothstep(q * 0.4, q, d));
  float twinkle = 0.75 + 0.25 * sin(uTime * (0.6 + r.x) + r.y * 40.0);
  return mix(a, b, r.x) * disc * step(1.0 - some, r.y) * twinkle;
}
float star5(vec2 p, float r) {
  float a = atan(p.x, p.y), k = 6.2831853 / 5.0;
  a = abs(mod(a + k * 0.5, k) - k * 0.5);
  return smoothstep(0.02, -0.02, length(p) * (cos(a) + sin(a) * 1.1) - r);
}
float folds(float az, float n) { return 0.5 + 0.5 * sin(az * n + sin(az * 5.0) * 2.2); }
void main() {
  vec3 d = normalize(vDir);
  vec3 c = hazeColour(d);
  float az = atan(d.x, d.z), up = d.y;
  vec2 p = vec2(az * 0.954929658551372, up * 3.2); // three across to a third of the way round
  float mid = smoothstep(-0.25, 0.05, up) * smoothstep(1.0, 0.55, up);
  vec3 sunFlat = normalize(vec3(uSunDir.x, 0.0, uSunDir.z)), side = vec3(sunFlat.z, 0.0, -sunFlat.x);
`;

const PAINTED = {
  // a tall window at the end of the shop, and lamps
  bench: /* glsl */ `
  vec2 w = vec2(dot(d, side), d.y - 0.3) / max(0.05, dot(d, sunFlat));
  float pane = smoothstep(0.52, 0.47, abs(w.x)) * smoothstep(0.44, 0.39, abs(w.y));
  float bars = smoothstep(0.012, 0.03, abs(fract(w.x * 2.9 + 0.5) - 0.5) / 2.9) * smoothstep(0.012, 0.03, abs(fract(w.y * 2.3 + 0.5) - 0.5) / 2.3);
  c += LA * pane * (0.25 + 0.75 * bars) * step(0.0, dot(d, sunFlat));
  float shelf = smoothstep(0.03, 0.0, abs(fract(up * 6.0) - 0.5) - 0.42);
  c *= 1.0 - 0.16 * shelf * mid;
  c += discs(p + 4.0, 5.0, 0.3, 0.3, LB, LB * 0.75) * mid * 0.75;
`,

  // velvet and candlelight
  musicbox: /* glsl */ `
  c *= 0.55 + 0.75 * folds(az, 34.0) * (1.0 - 0.5 * smoothstep(0.2, 0.9, up));
  c += discs(p + 9.0, 6.0, 0.3, 0.42, LA, LB) * mid * 0.8;
  c += discs(p * 1.7 + 2.0, 6.0, 0.26, 0.3, LA * 0.62, LB * 0.8) * mid * 0.4;
`,

  // the night, through the open sides of a tower
  clocktower: /* glsl */ `
  vec2 g = vec2(az * 12.0, up * 14.0); vec3 r = hash3(floor(g));
  c += vec3(0.8, 0.9, 1.2) * smoothstep(1.2, 0.3, dot(c, vec3(1.0))) * smoothstep(0.07, 0.0, length(fract(g) - 0.2 - r.xy * 0.6)) * step(0.62, r.z) * smoothstep(0.05, 0.4, up) * (0.6 + 0.4 * sin(uTime * 2.0 + r.x * 60.0));
  vec3 m = normalize(vec3(-uSunDir.x, 0.42, -uSunDir.z + 0.3));
  float moon = dot(d, m);
  c += LA * smoothstep(0.9945, 0.9952, moon) * (0.75 + 0.25 * texture2D(uNoise, d.xy * 1.7).r) + LC * pow(max(moon, 0.0), 14.0);
  float post = smoothstep(0.93, 0.95, abs(fract(az * 1.2732395447) - 0.5) * 2.0);
  c *= 1.0 - 0.6 * post * smoothstep(0.85, 0.7, up);
  c += discs(p + 3.0, 6.0, 0.24, 0.3, LB, LB * 0.75) * smoothstep(0.1, -0.06, up) * smoothstep(-0.4, -0.1, up);
`,

  // wallpaper: stripes, clouds and a string of stars
  nursery: /* glsl */ `
  float s = smoothstep(0.42, 0.46, abs(fract(az * 6.3661977) - 0.5));
  c = mix(c, c * vec3(1.05, 1.07, 1.08) + 0.04, s * mid);
  vec2 g = vec2(az * 3.1830988 + 0.5 * floor(up * 5.0), up * 5.0); vec2 f = (fract(g) - 0.5) * vec2(1.5, 1.0);
  float cloud = min(min(length(f * vec2(1.0, 1.25)) - 0.17, length((f - vec2(0.2, -0.04)) * vec2(1.0, 1.25)) - 0.12), length((f + vec2(0.21, 0.05)) * vec2(1.0, 1.25)) - 0.11);
  c = mix(c, LB, smoothstep(0.03, -0.03, cloud) * mid * 0.85);
  c = mix(c, LA, star5(fract(g + 0.5) - 0.5, 0.07) * mid * 0.8);
`,

  // the inside of the glass, with light sliding over it
  snowglobe: /* glsl */ `
  float n = texture2D(uNoise, vec2(az * 0.32, up * 0.35 + uTime * 0.004)).r;
  c += LA * smoothstep(0.45, 0.9, n) * smoothstep(0.1, 0.4, up) * 0.8;
  float ring = abs(length(vec2(dot(d, side) - 0.35, up - 0.5)) - 0.44), ring2 = abs(length(vec2(dot(d, side) + 0.4, up - 0.44)) - 0.5);
  c += vec3(0.9, 0.95, 1.0) * (smoothstep(0.03, 0.0, ring) * smoothstep(0.25, 0.8, up) * 0.5 + smoothstep(0.016, 0.0, ring2) * smoothstep(0.35, 0.8, up) * 0.3);
  c += discs(p + 5.0, 6.0, 0.28, 0.36, LB, LC) * mid * 0.32;
`,

  // a fairground at dusk
  carousel: /* glsl */ `
  float n = texture2D(uNoise, vec2(az * 0.3183, up * 0.7)).r;
  c = mix(c, c * 1.35 + vec3(0.16, 0.05, 0.02), smoothstep(0.5, 0.8, n) * smoothstep(0.0, 0.25, up) * smoothstep(0.7, 0.2, up));
  for (int i = 0; i < 3; i += 1) {
    float k = float(i), u = az * (2.5464791 + k * 0.6366198) + k * 0.4, line = 0.12 + k * 0.1 + 0.05 * pow(abs(fract(u) - 0.5) * 2.0, 2.0);
    float bead = fract(u * 9.0), on = 0.5 + 0.5 * step(0.5, fract((floor(u * 9.0) * 0.25) - uBeat * 0.5));
    c += mix(LA, LB, step(0.5, fract(floor(u * 9.0) * 0.5))) * on * smoothstep(0.017, 0.006, length(vec2((bead - 0.5) * 0.055, up - line)));
  }
  c += discs(p + 6.0, 5.0, 0.3, 0.42, LA * 0.88, LC) * smoothstep(0.24, 0.02, up) * smoothstep(-0.3, -0.05, up) * 0.8;
`,

  // tin stars, and a painted milky way
  tinmoon: /* glsl */ `
  float band = smoothstep(0.34, 0.0, abs(dot(d, normalize(vec3(0.4, 0.75, -0.3))) - 0.12));
  float n = texture2D(uNoise, vec2(az * 0.35, up * 0.6)).r;
  c += mix(LA, LB, n) * band * smoothstep(0.25, 0.8, n) * 0.9;
  for (int i = 0; i < 2; i += 1) {
    float s = 9.0 + float(i) * 11.0; vec2 g = vec2(az * s * 0.6366198, up * s); vec3 r = hash3(floor(g) + float(i) * 17.0);
    vec2 f = fract(g) - 0.5 - (r.xy - 0.5) * 0.5; float t = r.z * 6.0, cs = cos(t), sn = sin(t);
    c += mix(vec3(1.3, 1.1, 0.65), vec3(0.8, 0.95, 1.4), r.x) * star5(mat2(cs, -sn, sn, cs) * f, 0.05 + r.y * 0.06) * step(0.66, r.z) * (0.55 + 0.45 * sin(uTime * 1.6 + r.y * 50.0)) * smoothstep(-0.35, 0.05, up);
  }
`,

  // a white studio that has been worked in
  paintshop: /* glsl */ `
  vec2 g = vec2(az * 1.9098593, up * 2.4); vec2 i = floor(g); vec3 r = hash3(i + 3.0);
  vec2 f = fract(g) - 0.5 - (r.xy - 0.5) * 0.4; float n = texture2D(uNoise, fract(g) * 0.35 + r.xy).r;
  float blot = smoothstep(0.03, -0.02, length(f) - 0.12 - r.z * 0.1 - (n - 0.5) * 0.3);
  c = mix(c, mix(uInk[int(floor(r.x * 5.99))], vec3(1.0), 0.2), blot * step(0.4, r.y) * 0.62 * mid);
`,

  // smoke lit from below
  foundry: /* glsl */ `
  float n = texture2D(uNoise, vec2(az * 0.477, up * 0.5 - uTime * 0.012)).r, m = texture2D(uNoise, vec2(az * 1.114, up * 0.9 - uTime * 0.02)).g;
  c += LA * smoothstep(0.35, 0.9, n * 0.7 + m * 0.4) * smoothstep(0.55, -0.3, up) * 0.7;
  c *= 0.6 + 0.6 * n;
  c += discs(p + 7.0, 5.0, 0.26, 0.32, LB, LB * vec3(0.8, 0.5, 0.5)) * smoothstep(0.4, 0.0, up) * smoothstep(-0.4, -0.1, up);
`,

  // a tiled wall in a warm fog
  bathtub: /* glsl */ `
  vec2 g = vec2(az * 12.7323954, up / max(0.2, sqrt(1.0 - up * up)) * 10.0), f = abs(fract(g) - 0.5);
  float line = smoothstep(0.44, 0.48, max(f.x, f.y)); vec3 r = hash3(floor(g));
  vec3 tile = c * (0.97 + 0.08 * r.x) + vec3(0.1) * smoothstep(0.2, 0.5, dot(fract(g) - 0.5, vec2(-0.6, 0.7)));
  float stripe = step(2.0, floor(g.y)) * step(floor(g.y), 2.5);
  tile = mix(tile, LA, stripe * 0.75);
  c = mix(c, mix(tile, c * 0.8, line), mid * 0.8);
`,

  // a painted backcloth
  railway: /* glsl */ `
  float n = texture2D(uNoise, vec2(az * 0.3183 + uTime * 0.0006, up * 1.1)).r, m = texture2D(uNoise, vec2(az * 0.955 + uTime * 0.0009, up * 2.1)).r;
  float puff = smoothstep(0.52, 0.56, n * 0.75 + m * 0.3) * smoothstep(0.02, 0.16, up) * smoothstep(0.8, 0.4, up);
  c = mix(c, mix(LA * vec3(0.82, 0.88, 1.0), LA, smoothstep(0.55, 0.7, n * 0.75 + m * 0.3)), puff);
  float hills = 0.035 + 0.05 * texture2D(uNoise, vec2(az * 0.3183, 0.37)).r + 0.02 * sin(az * 5.0), more = 0.0 + 0.05 * texture2D(uNoise, vec2(az * 0.6366, 0.71)).r;
  c = mix(c, LB, smoothstep(0.004, -0.004, up - hills));
  c = mix(c, LC, smoothstep(0.004, -0.004, up - more));
`,

  // the house curtain, and the lamps along the front
  theatre: /* glsl */ `
  float f = folds(az, 46.0);
  c *= 0.35 + 1.1 * f * f * (1.0 - 0.6 * smoothstep(0.1, 0.9, up));
  float swag = up - 0.62 - 0.07 * abs(sin(az * 4.0));
  c = mix(c, LA * (0.5 + folds(az, 90.0) * 0.6), smoothstep(-0.01, 0.01, swag));
  c += LB * smoothstep(0.016, 0.004, abs(swag + 0.012));
  vec3 beam = vec3(0.0);
  for (int i = 0; i < 3; i += 1) { float a = az - float(i) * 2.0944 + sin(uTime * 0.15 + float(i)) * 0.3; a = abs(mod(a + 3.14159, 6.2831853) - 3.14159); beam += LC * smoothstep(0.1 + (1.0 - up) * 0.14, 0.0, a) * smoothstep(-0.1, 0.9, up) * 0.3; }
  c += beam;
  c += discs(p + 1.0, 6.0, 0.26, 0.5, LB * 1.35, LB * 1.1) * smoothstep(0.1, -0.05, up) * smoothstep(-0.35, -0.1, up);
`,

  // candyfloss over a striped wall, and hundreds and thousands
  sweets: /* glsl */ `
  float s = smoothstep(0.4, 0.5, abs(fract(az * 3.8197186 + up * 1.6) - 0.5) * 2.0 - 0.02);
  c = mix(c, c * LC, s * mid * 0.8);
  float n = texture2D(uNoise, vec2(az * 0.3183099 + uTime * 0.0008, up * 0.9)).r, m = texture2D(uNoise, vec2(az * 0.9549297 - uTime * 0.0006, up * 2.0 + 0.3)).r;
  float floss = smoothstep(0.5, 0.72, n * 0.72 + m * 0.36) * smoothstep(-0.05, 0.12, up) * smoothstep(0.95, 0.45, up);
  c = mix(c, mix(LA, LB, smoothstep(0.35, 0.75, m)) * (0.82 + 0.3 * n), floss * 0.9);
  vec2 g = vec2(az * 6.3661977, up * 7.0); vec3 r = hash3(floor(g) + 5.0);
  vec2 f = fract(g) - 0.5 - (r.xy - 0.5) * 0.4; float t = r.z * 6.2831, cs = cos(t), sn = sin(t);
  f = mat2(cs, -sn, sn, cs) * f;
  float bar = length(vec2(max(abs(f.x) - 0.12, 0.0), f.y)) - 0.045;
  c = mix(c, 0.55 + 0.5 * cos(6.2831 * (r.x * 2.0 + vec3(0.0, 0.33, 0.67))), smoothstep(0.03, -0.01, bar) * step(0.45, r.y) * mid * 0.75 * (1.0 - floss));
`,

  // a sun of scan lines going down behind wire hills, and the levels of the band
  arcade: /* glsl */ `
  float ahead = dot(d, sunFlat);
  vec2 w = vec2(dot(d, side), up - 0.24) / max(0.05, ahead);
  float gap = step(fract(w.y * 13.0 - uTime * 0.12), clamp((0.16 - w.y) * 1.25, 0.0, 0.72));
  c = mix(c, mix(LB, LA, smoothstep(-0.42, 0.42, w.y)), smoothstep(0.445, 0.435, length(w)) * step(0.0, ahead) * (1.0 - gap));
  c += LB * 0.22 * smoothstep(1.1, 0.3, length(w)) * step(0.0, ahead);
  vec2 g = vec2(az * 19.0985932, up * 38.0); vec3 r = hash3(floor(g)); vec2 f = abs(fract(g) - 0.5);
  c += mix(LC, vec3(1.4), r.x) * step(max(f.x, f.y), 0.16) * step(0.955, r.z) * step(0.35, fract(uTime * 0.4 + r.y)) * smoothstep(0.12, 0.3, up);
  float k = floor(az * 14.3239449), v = hash3(vec2(k, 3.0)).x, h = 0.05 + (0.1 + 0.16 * v) * (0.45 + 0.55 * abs(sin(uBeat * 1.5707963 + k * 1.9)));
  float rung = smoothstep(0.32, 0.2, abs(fract(up * 46.0) - 0.5)) * smoothstep(0.4, 0.3, abs(fract(az * 14.3239449) - 0.5));
  c += mix(LC, LB, clamp(up * 3.6, 0.0, 1.0)) * rung * step(up, floor(h * 46.0) / 46.0) * smoothstep(-0.12, 0.0, up) * smoothstep(0.25, -0.2, ahead) * 0.8;
  float ridge = 0.02 + 0.2 * texture2D(uNoise, vec2(az * 0.4774648, 0.3)).r * smoothstep(-0.1, 0.5, ahead);
  c = mix(c, vec3(0.012, 0.004, 0.03), smoothstep(0.003, -0.003, up - ridge) * step(-0.05, ahead));
  c += LC * smoothstep(0.007, 0.001, abs(up - ridge)) * step(-0.05, ahead);
`,

  // the kitchen window with its curtains, and a dresser full of plates
  breakfast: /* glsl */ `
  float ahead = dot(d, sunFlat);
  vec2 w = vec2(dot(d, side), up - 0.3) / max(0.05, ahead);
  float in1 = step(0.0, ahead), pane = smoothstep(0.62, 0.58, abs(w.x)) * smoothstep(0.42, 0.38, abs(w.y));
  float bars = smoothstep(0.012, 0.03, abs(w.x)) * smoothstep(0.012, 0.03, abs(w.y - 0.02));
  vec2 g = vec2(az * 7.6394373, up * 5.2 + 0.2); vec3 r = hash3(floor(g)); vec2 f = (fract(g) - vec2(0.5, 0.42)) * vec2(1.0, 1.02);
  float away = smoothstep(0.5, 0.35, ahead) * mid, l = length(f);
  c = mix(c, LB * 0.55, smoothstep(0.07, 0.03, fract(g.y)) * away * 0.8);
  vec3 plate = mix(vec3(0.95), LC, smoothstep(0.03, 0.0, abs(l - 0.24)) + smoothstep(0.1, 0.06, l) * step(0.5, r.x));
  c = mix(c, plate * (0.62 + 0.3 * smoothstep(0.38, 0.0, l)), smoothstep(0.36, 0.32, l) * step(0.22, r.z) * away * 0.85);
  float cloth = step(0.5, fract(w.x * 7.0)) * 0.5 + step(0.5, fract(w.y * 7.0)) * 0.5, drape = 0.3 + 0.24 * pow(clamp(w.y + 0.42, 0.0, 1.0), 1.5);
  c = mix(c, LA * (0.3 + 0.7 * bars), pane * in1);
  float curtain = smoothstep(0.0, 0.03, abs(w.x) - drape) * smoothstep(0.78, 0.74, abs(w.x)) * smoothstep(0.5, 0.46, abs(w.y));
  c = mix(c, mix(vec3(1.05), LB, cloth) * (0.7 + 0.3 * sin(w.x * 60.0)), curtain * in1 * 0.92);
`,

  // deep water: shafts of light, the skin of it overhead, and somebody going by
  goldfish: /* glsl */ `
  float ray = texture2D(uNoise, vec2(az * 0.6366198 + uTime * 0.003, 0.2)).r * texture2D(uNoise, vec2(az * 1.2732395 - uTime * 0.004, 0.6)).g;
  c += LA * smoothstep(0.16, 0.5, ray) * smoothstep(-0.35, 0.7, up) * 0.75;
  vec2 q = d.xz / max(0.18, up);
  float web = smoothstep(0.35, 0.95, texture2D(uNoise, q * 0.16 + uTime * 0.006).a) + smoothstep(0.4, 0.95, texture2D(uNoise, q * 0.23 - uTime * 0.007).a);
  c += LA * web * smoothstep(0.32, 0.8, up) * 0.7;
  for (int i = 0; i < 2; i += 1) {
    float k = float(i), way = k * 2.0 - 1.0; vec2 g = vec2(az * (3.1830989 + k * 1.5915494) + uTime * (0.03 + k * 0.02) * way, up * (5.0 + k * 3.0) + k * 0.3);
    vec3 r = hash3(floor(g) + k * 31.0); vec2 f = fract(g) - 0.5 - (r.xy - 0.5) * vec2(0.3, 0.5); f.x *= -way; f *= 1.0 + k * 0.4;
    f.y += sin(f.x * 14.0 + uTime * 5.0 + r.x * 9.0) * 0.012;
    float body = length(f * vec2(1.0, 2.1)) - 0.15, tail = max(abs(f.y) - (-f.x - 0.1) * 0.75, -f.x - 0.25);
    float fish = smoothstep(0.012, -0.012, min(body, max(tail, f.x + 0.1)));
    c = mix(c, mix(LB, LC, r.x), fish * step(0.62, r.z) * smoothstep(-0.3, -0.05, up) * smoothstep(0.75, 0.4, up) * (0.5 - k * 0.2));
  }
`,

  // a quilt, hung on the wall
  sewing: /* glsl */ `
  vec2 g = vec2(az * 4.4563384, up * 4.4), i = floor(g), f = fract(g); vec3 r = hash3(i);
  vec3 cloth = mix(mix(LA, LB, step(0.33, r.x)), LC, step(0.67, r.x));
  float print1 = r.y < 0.3 ? smoothstep(0.24, 0.2, length(fract(f * 5.0) - 0.5)) : r.y < 0.55 ? smoothstep(0.4, 0.5, abs(fract(f.x * 5.0) - 0.5) * 2.0) : r.y < 0.75 ? step(0.5, fract(f.x * 3.0)) * 0.5 + step(0.5, fract(f.y * 3.0)) * 0.5 : 0.0;
  cloth = mix(cloth, vec3(1.0, 0.98, 0.94), print1 * 0.55);
  vec2 e = min(f, 1.0 - f); float edge = min(e.x, e.y);
  cloth *= 0.72 + 0.32 * smoothstep(0.0, 0.16, edge);
  float along = e.x < e.y ? f.y : f.x;
  cloth = mix(cloth, vec3(1.0), smoothstep(0.012, 0.006, abs(edge - 0.07)) * step(0.45, fract(along * 11.0)) * 0.9);
  c = mix(c, cloth * (0.55 + 0.45 * smoothstep(-0.2, 0.5, up)) * (uHazeMid * 0.6 + 0.4), mid * 0.62);
`,

  // papered with hearts and spades, under lamps
  games: /* glsl */ `
  vec2 g = vec2(az * 5.0929582, up * 5.4), i = floor(g + 0.5), f = fract(g + 0.5) - 0.5;
  float lozenge = abs(f.x) + abs(f.y), odd = mod(i.x + i.y, 2.0);
  c *= mix(0.86, 1.2, smoothstep(0.36, 0.42, lozenge));
  c += LA * 0.16 * smoothstep(0.022, 0.008, abs(lozenge - 0.43)) * mid;
  vec2 q = f * 3.6; q.y = odd > 0.5 ? -q.y - 0.12 : q.y + 0.16; q.x = abs(q.x);
  float a = abs(atan(q.x, q.y + 0.0001) / 3.14159265), h = (13.0 * a - 22.0 * a * a + 10.0 * a * a * a) / (6.0 - 5.0 * a);
  float suit = smoothstep(0.03, -0.03, length(q) - h * 0.72);
  if (odd > 0.5) suit = max(suit, smoothstep(0.02, -0.01, max(q.x - 0.05 - max(0.0, q.y - 0.3) * 0.5, abs(q.y - 0.34) - 0.2)));
  c = mix(c, odd > 0.5 ? LC : LB, suit * mid * 0.6);
  vec3 pool = vec3(0.0);
  for (int k = 0; k < 4; k += 1) { float b = az - float(k) * 1.5707963 - 0.5; b = abs(mod(b + 3.14159265, 6.2831853) - 3.14159265); pool += LA * smoothstep(0.62, 0.0, b * 1.1 + max(0.0, up - 0.35) * 2.6) * smoothstep(-0.35, 0.4, up) * 0.3; pool += LA * 2.2 * smoothstep(0.012, 0.0, abs(up - 0.62) - 0.006) * smoothstep(0.1, 0.08, b); }
  c += pool;
`,

  // a moon too big for comfort, and a crooked town
  ghosttrain: /* glsl */ `
  vec3 md = normalize(vec3(uSunDir.x, 0.62 * length(uSunDir.xz), uSunDir.z)); float moon = acos(clamp(dot(d, md), -1.0, 1.0));
  float face = texture2D(uNoise, vec2(dot(d, side), up) * 0.7).r, pits = smoothstep(0.55, 0.75, texture2D(uNoise, vec2(dot(d, side), up) * 1.3 + 0.4).r);
  float n = texture2D(uNoise, vec2(az * 0.3183099 + uTime * 0.0016, up * 1.7)).r, rag = smoothstep(0.48, 0.72, n) * smoothstep(-0.05, 0.1, up);
  c += LA * 0.36 * exp(-moon * 3.2);
  c = mix(c, LA * (0.72 + 0.4 * face - 0.25 * pits), smoothstep(0.262, 0.254, moon) * (1.0 - rag * 0.75));
  c = mix(c, c * 0.5 + LB * 0.12, rag * 0.7);
  vec2 g = vec2(az * 3.8197186 - uTime * 0.05, up * 6.0 + sin(uTime * 0.3 + az * 2.0) * 0.15); vec3 r = hash3(floor(g)); vec2 f = fract(g) - 0.5 - (r.xy - 0.5) * 0.4;
  float wing = abs(f.x), beat = 0.6 + 0.6 * sin(uTime * (9.0 + r.x * 4.0) + r.y * 30.0), y = f.y + (wing * wing * 5.0 - wing * 1.5) * beat;
  c = mix(c, vec3(0.01, 0.0, 0.02), smoothstep(0.008, -0.004, abs(y) - 0.045 * (1.0 - wing / 0.19)) * step(wing, 0.19) * step(0.66, r.z) * smoothstep(0.08, 0.2, up));
  float k = az * 7.6394373, col = floor(k), fx = fract(k); r = hash3(vec2(col, 7.0));
  float top1 = 0.03 + 0.1 * r.x + (r.y > 0.3 ? max(0.0, 0.5 - abs(fx - 0.5 - (r.z - 0.5) * 0.3) * 1.15) * (0.1 + 0.12 * r.z) : -0.02);
  c = mix(c, vec3(0.022, 0.008, 0.045), smoothstep(0.004, -0.004, up - top1));
  vec2 win = abs(vec2(fx - 0.5, up - 0.02 - 0.05 * r.x)) - vec2(0.09, 0.014);
  c += LC * smoothstep(0.012, 0.0, max(win.x, win.y * 6.0)) * step(0.5, r.y) * (0.8 + 0.2 * sin(uTime * 7.0 + col * 5.0));
`,

  // cut paper: rays, clouds, and hills one behind another, each with its shadow
  popup: /* glsl */ `
  float a = atan(up - 0.16, dot(d, side));
  c = mix(c, c * LC, smoothstep(-0.02, 0.02, sin(a * 18.0 + uTime * 0.03)) * smoothstep(0.02, 0.3, length(vec2(dot(d, side), up - 0.16))) * 0.9);
  float sunny = length(vec2(dot(d, side), up - 0.3) / max(0.05, dot(d, sunFlat)));
  c = mix(c, c * 0.8, smoothstep(0.23, 0.16, length(vec2(dot(d, side) - 0.02, up - 0.28) / max(0.05, dot(d, sunFlat)))) * step(0.0, dot(d, sunFlat)));
  c = mix(c, LA, smoothstep(0.186, 0.18, sunny) * step(0.0, dot(d, sunFlat)));
  vec2 g = vec2(az * 2.5464791 + 0.5 * floor(up * 3.6), up * 3.6);
  for (int i = 0; i < 2; i += 1) {
    float s = 1.0 - float(i); vec3 r = hash3(floor(g) + 2.0); vec2 f = (fract(g) - 0.5) * vec2(1.4, 1.0) - (r.xy - 0.5) * 0.24 - s * vec2(0.012, -0.022);
    float cloud = min(min(length(f) - 0.13, length(f - vec2(0.17, -0.035)) - 0.092), min(length(f + vec2(0.17, 0.04)) - 0.085, max(abs(f.x) - 0.24, abs(f.y + 0.085) - 0.045)));
    c = mix(c, s > 0.5 ? c * 0.8 : vec3(1.02, 1.0, 0.96), smoothstep(0.006 + s * 0.035, -0.004, cloud) * step(0.3, r.z) * smoothstep(0.1, 0.2, up) * smoothstep(0.95, 0.7, up));
  }
  for (int i = 0; i < 4; i += 1) {
    float k = float(i), h = 0.2 - k * 0.062 + (0.05 - k * 0.006) * sin(az * (3.0 + k * 2.0) + k * 2.1) + 0.02 * sin(az * (9.0 - k) + k);
    c *= 1.0 - 0.3 * smoothstep(0.045, 0.0, up - h) * step(h, up);
    c = mix(c, mix(LB, mix(LB, uHazeMid, 0.72), 1.0 - k / 3.0), smoothstep(0.002, -0.002, up - h));
  }
`,

  // glass in a painted frame, with everything green pressing up against it
  greenhouse: /* glsl */ `
  float n = texture2D(uNoise, vec2(az * 0.6366198, up * 0.9)).r, m = texture2D(uNoise, vec2(az * 1.9098593, up * 2.6)).g;
  vec3 green = mix(LB, LC, smoothstep(0.3, 0.75, n * 0.6 + m * 0.4));
  float leafy = smoothstep(0.62, -0.1, up + (n - 0.5) * 0.7);
  c = mix(c, green, leafy * 0.85);
  c = mix(c, LC * 1.25, clamp(discs(p + 2.0, 4.0, 0.42, 0.55, vec3(0.8), vec3(0.4)).x, 0.0, 1.0) * leafy * 0.5);
  c = mix(c, LB * 0.7, clamp(discs(p * 1.5 + 7.0, 4.0, 0.4, 0.5, vec3(0.9), vec3(0.5)).x, 0.0, 1.0) * leafy * 0.5);
  c += discs(p + 11.0, 6.0, 0.24, 0.24, LA, LA * vec3(0.9, 0.5, 0.6)) * leafy * 0.5;
  vec2 g = vec2(az * 3.1830989, up * 3.0 + 0.15); vec3 r = hash3(floor(g)); vec2 f = abs(fract(g) - 0.5);
  c *= 0.93 + 0.14 * r.x; c += LA * 0.12 * smoothstep(0.1, 0.0, abs(fract(g.x + g.y * 0.7) - 0.3 - r.y * 0.4)) * smoothstep(0.0, 0.5, up);
  float frame = max(smoothstep(0.478, 0.486, f.x), smoothstep(0.482, 0.49, f.y));
  c = mix(c, (uHazeHigh * 0.5 + 0.4) * (0.75 + 0.25 * up), frame * smoothstep(-0.3, -0.1, up));
`,

  // the seaside, painted: a sun with a face like a daisy, sails, and gulls
  sandpit: /* glsl */ `
  float ahead = dot(d, sunFlat); vec2 w = vec2(dot(d, side), up - 0.36) / max(0.05, ahead);
  float l = length(w), a = atan(w.y, w.x) + uTime * 0.04, front = step(0.0, ahead);
  c = mix(c, LA, smoothstep(0.01, -0.01, l - 0.24 - 0.07 * smoothstep(0.2, 0.9, abs(sin(a * 6.0)))) * front * 0.75);
  c = mix(c, LA * vec3(1.05, 1.1, 1.35), smoothstep(0.165, 0.155, l) * front);
  float n = texture2D(uNoise, vec2(az * 0.3183099 + uTime * 0.0008, up * 1.2)).r, m = texture2D(uNoise, vec2(az * 0.9549297 + uTime * 0.0012, up * 2.6)).r;
  float puff = smoothstep(0.56, 0.6, n * 0.75 + m * 0.3) * smoothstep(0.06, 0.18, up) * smoothstep(0.7, 0.4, up);
  c = mix(c, mix(uHazeMid, vec3(1.05), smoothstep(0.58, 0.72, n * 0.75 + m * 0.3)), puff * 0.9);
  float wave = 0.02 + 0.0025 * sin(az * 90.0 + uTime);
  c = mix(c, mix(LB, LC, smoothstep(0.02, -0.07, up)) + 0.35 * smoothstep(0.3, 0.0, abs(fract(up * 90.0 + 0.6 * sin(az * 30.0 + up * 60.0) - uTime * 0.12) - 0.5)) * smoothstep(-0.08, 0.02, up) * 0.4, smoothstep(0.002, -0.002, up - wave));
  vec2 g = vec2(az * 2.8647890 + uTime * 0.006, up - 0.018); vec3 r = hash3(vec2(floor(g.x), 2.0)); vec2 f = vec2(fract(g.x) - 0.5 - (r.x - 0.5) * 0.5, g.y) * vec2(1.0, 2.8);
  float sail = max(max(-f.x - 0.002, f.x - 0.09 * (1.0 - f.y / 0.26)), max(-f.y + 0.03, f.y - 0.26)), jib = max(max(f.x + 0.012, -f.x - 0.07 * (1.0 - f.y / 0.22)), max(-f.y + 0.03, f.y - 0.22)), hull = max(abs(f.x + 0.0) - 0.085 - f.y * 0.8, abs(f.y - 0.008) - 0.016);
  c = mix(c, r.y > 0.5 ? vec3(1.0, 0.97, 0.9) : vec3(0.92, 0.3, 0.2), smoothstep(0.006, -0.002, min(sail, jib)) * step(0.35, r.z));
  c = mix(c, vec3(0.35, 0.16, 0.1), smoothstep(0.006, -0.002, hull) * step(0.35, r.z));
`,

  // the far end of the tube: a handful of coloured glass, twelve times over
  kaleido: /* glsl */ `
  vec2 w = vec2(dot(d, side), up - 0.12) / max(0.16, abs(dot(d, sunFlat)));
  float l = length(w), turn = atan(w.y, w.x) + uTime * 0.02, k = 3.14159265 / 6.0; turn = abs(mod(turn, 2.0 * k) - k);
  vec2 q = vec2(cos(turn), sin(turn)) * log(1.0 + l * 2.4) * 1.5;
  vec3 glass = vec3(1.0); float lead = 0.0;
  for (int i = 0; i < 2; i += 1) {
    float s = 2.3 + float(i) * 1.6; vec2 e = q * s + vec2(uTime * 0.021, -uTime * 0.016) * (1.0 - 2.4 * float(i));
    e = vec2(e.x + e.y * 0.57735, e.y * 1.1547005); vec2 cell = floor(e), f = fract(e); float half1 = step(1.0, f.x + f.y);
    vec3 r = hash3(cell + half1 * 0.37 + float(i) * 11.0);
    vec3 hue = r.x < 0.34 ? LA : r.x < 0.67 ? LB : LC;
    glass *= mix(hue, vec3(1.0), i == 0 ? 0.12 : 0.45) * (0.45 + 0.75 * r.y);
    float edge = min(min(f.x, f.y), abs(f.x + f.y - 1.0) * 0.7071); edge = min(edge, min(1.0 - f.x, 1.0 - f.y));
    lead = max(lead, smoothstep(0.035, 0.0, edge));
  }
  float shine = 0.75 + 0.25 * sin(uTime * 0.7 + l * 3.0);
  c = mix(c, glass * 1.7 * shine + lead * 0.4 * uHazeHigh, smoothstep(-0.4, -0.08, up) * 0.88);
`,

  // green glass, and weather on the other side of it
  bottle: /* glsl */ `
  float n = texture2D(uNoise, vec2(az * 0.3183099 + uTime * 0.0014, up * 1.3)).r, m = texture2D(uNoise, vec2(az * 0.9549297 + uTime * 0.002, up * 2.4)).r;
  float bank = smoothstep(0.42, 0.7, n * 0.7 + m * 0.36) * smoothstep(-0.02, 0.1, up) * smoothstep(0.9, 0.4, up);
  c = mix(c, mix(LB, LA, smoothstep(0.5, 0.78, n * 0.7 + m * 0.36)), bank * 0.75);
  float swell = 0.012 + 0.008 * sin(az * 26.0 + uTime * 0.6) + 0.005 * sin(az * 61.0 - uTime * 0.8);
  c = mix(c, LC, smoothstep(0.003, -0.003, up - swell) * 0.85);
  // The neck of the bottle at one end, stopped with a cork.
  vec2 w = vec2(dot(d, sunFlat), up - 0.3) / max(0.05, dot(d, side)); float l = length(w), end = step(0.0, dot(d, side));
  c = mix(c, mix(vec3(0.62, 0.4, 0.22), vec3(0.4, 0.23, 0.11), texture2D(uNoise, w * 1.3).b), smoothstep(0.232, 0.225, l) * end);
  c += LA * end * (smoothstep(0.018, 0.0, abs(l - 0.27)) * 0.8 + smoothstep(0.012, 0.0, abs(l - 0.36)) * 0.45 + smoothstep(0.02, 0.0, abs(l - 0.56)) * 0.22);
  // Light, sliding along the glass overhead.
  float bow = up - 0.56 - 0.1 * cos(az * 2.0), slim = up - 0.7 - 0.08 * cos(az * 2.0 + 0.4);
  c += LA * (smoothstep(0.045, 0.0, abs(bow)) * 0.5 + smoothstep(0.012, 0.0, abs(slim)) * 0.6) * smoothstep(0.1, 0.5, texture2D(uNoise, vec2(az * 0.1591549, 0.4)).r);
`,
};

export const skyOf = (kind) => `${LOOKING}${PAINTED[kind]}  gl_FragColor = vec4(min(c, vec3(8.0)), 1.0);\n}`;

// ---- seas and floors ---------------------------------------------------------------------
// What a room stands over, where that is not simply a floor. SA and SB are its two colours, and
// uLit how much light falls on it. uInk is the room's own six bright colours.

const POURING = /* glsl */ `
varying vec3 vWorld;
uniform vec3 uInk[6], uPool[2], uLit;
uniform float uWeb;
#define SA uPool[0]
#define SB uPool[1]
${HAZE}
${SHARED}
float n1(vec2 p) { return texture2D(uNoise, p).r; }
#define SWELL(q) (n1((q) * 0.012 + vec2(t * 0.006, t * 0.004)) + 0.5 * n1((q) * 0.031 - vec2(t * 0.011, t * 0.007)))
void main() {
  vec2 p = vWorld.xz;
  vec3 eye = normalize(cameraPosition - vWorld), c, n = vec3(0.0, 1.0, 0.0);
  float t = uTime, shine = 60.0, gloss = 1.0, far = distance(cameraPosition, vWorld);
`;

const POURED = {
  // bathwater
  water: /* glsl */ `
  vec2 e = vec2(0.6, 0.0);
  float h = SWELL(p); n = normalize(vec3((h - SWELL(p + e.xy)) * 2.4, 1.0, (h - SWELL(p + e.yx)) * 2.4));
  float cells = texture2D(uNoise, p * 0.02 + n.xz * 0.1 + t * 0.003).a, web = smoothstep(0.55, 0.95, cells);
  c = mix(SA, SB, h * 0.6) + SB * web * 0.25;
  float foam = smoothstep(0.62, 0.72, n1(p * 0.006 + vec2(t * 0.002, 0.0)) * 0.8 + n1(p * 0.04) * 0.3);
  float suds = texture2D(uNoise, p * 0.06).a;
  c = mix(c, (uHazeHigh * 0.3 + 0.7) * (0.72 + 0.4 * (1.0 - suds)) * min(vec3(1.0), uLit + 0.12), foam);
  gloss = 1.0 - foam * 0.7;
`,

  // paint, being stirred
  paint: /* glsl */ `
  vec2 q = p * 0.0042; q += 0.16 * vec2(n1(q * 1.3 + t * 0.002), n1(q * 1.3 + 0.5 - t * 0.002));
  q += 0.12 * vec2(n1(q * 2.1 + 0.3), n1(q * 2.1 + 0.8 + t * 0.001));
  float h = n1(q) * 9.0 + n1(q * 2.7) * 1.4; float k = fract(h), i = floor(h);
  vec3 a = uInk[int(mod(i, 6.0))], b = uInk[int(mod(i + 1.0, 6.0))];
  c = mix(a, b, smoothstep(0.9, 1.0, k));
  c = mix(c, SA, smoothstep(0.08, 0.0, abs(k - 0.5)) * step(0.5, fract(i * 0.5)) * 0.9);
  float g = smoothstep(0.0, 0.12, k) * smoothstep(1.0, 0.88, k);
  n = normalize(vec3(n1(q * 1.0 + vec2(0.004, 0.0)) - n1(q), 0.06 + 0.02 * g, n1(q + vec2(0.0, 0.004)) - n1(q)));
  c *= SB; shine = 120.0;
`,

  // iron, on the boil
  lava: /* glsl */ `
  vec2 q = p * 0.0075 + 0.05 * vec2(n1(p * 0.004 + t * 0.006), n1(p * 0.004 + 0.4 - t * 0.005));
  float cells = texture2D(uNoise, q + vec2(t * 0.0012, 0.0)).a, m = n1(q * 1.9 - t * 0.004);
  float heat = smoothstep(0.28, 0.86, cells + (m - 0.5) * 0.7), crust = n1(q * 6.0);
  c = mix(vec3(0.035, 0.012, 0.012) * (0.6 + crust), SA, smoothstep(0.1, 0.5, heat));
  c += SB * pow(heat, 2.6) * (0.85 + 0.15 * sin(uBeat * 3.14159));
  gloss = 0.12;
`,

  // chocolate, with cream going round in it
  chocolate: /* glsl */ `
  vec2 q = p * 0.0055; q += 0.14 * vec2(n1(q * 1.1 + t * 0.0016), n1(q * 1.1 + 0.5 - t * 0.0016)); q += 0.07 * vec2(n1(q * 2.3 + 0.2), n1(q * 2.3 + 0.7));
  float h = n1(q * 1.3), k = fract(h * 7.0 + n1(q * 3.1) * 0.8);
  c = mix(SA, SA * 2.4, smoothstep(0.2, 0.8, h));
  c = mix(c, SB, smoothstep(0.13, 0.02, abs(k - 0.5)) * smoothstep(0.4, 0.62, n1(q * 0.6 + 0.3)) * 0.85);
  n = normalize(vec3(n1(q + vec2(0.004, 0.0)) - n1(q), 0.05, n1(q + vec2(0.0, 0.004)) - n1(q)));
  gloss = 0.7; shine = 90.0;
`,

  // a floor of lights, with the beat going out across it in rings
  grid: /* glsl */ `
  vec2 g = p / 12.0, e = (0.5 - abs(fract(g) - 0.5)) * 12.0, w = fwidth(p) + 0.02; vec3 r = hash3(floor(g));
  float thin = clamp(5.0 / (w.x + w.y), 0.0, 1.0), line = max(smoothstep(w.x * 1.4 + 0.14, w.x * 0.4, e.x), smoothstep(w.y * 1.4 + 0.14, w.y * 0.4, e.y)) * thin;
  float haze1 = max(exp(-e.x * 0.9), exp(-e.y * 0.9)), ring = smoothstep(0.72, 1.0, fract(uBeat * 0.25 - length(p) / 130.0));
  float lit = step(0.9, fract(r.x + floor(uBeat) * 0.381966)) * exp(-fract(uBeat) * 1.6);
  c = vec3(0.012, 0.004, 0.03) + mix(SA, SB, clamp(ring + r.z * 0.35, 0.0, 1.0)) * (line * 1.5 + haze1 * 0.2) * (0.5 + ring * 2.4) + mix(SA, SB, r.y) * lit * 0.5;
  gloss = 0.5;
`,

  // a tablecloth
  gingham: /* glsl */ `
  vec2 g = p / 17.0, w = fwidth(g) + 0.004, s = smoothstep(0.25 - w, 0.25 + w, abs(fract(g) - 0.5));
  c = mix(SB, SA, (s.x + s.y) * 0.5) * (0.88 + 0.24 * n1(p * 0.0045));
  c *= 0.94 + 0.12 * mix(texture2D(uNoise, p * 0.4).b, 0.5, smoothstep(20.0, 70.0, far));
  c *= uLit; gloss = 0.0;
`,

  // sand, in ripples, with the light through the water on it if there is any
  sand: /* glsl */ `
  float h = n1(p * 0.0035), ripple = sin(p.x * 0.34 + p.y * 0.13 + n1(p * 0.011) * 15.0) * smoothstep(300.0, 60.0, far);
  c = mix(SA, SB, clamp(smoothstep(0.3, 0.75, h) * 0.55 + (0.5 + 0.5 * ripple) * 0.34, 0.0, 1.0)) * (0.9 + 0.2 * texture2D(uNoise, p * 0.21).b) * uLit;
  float web = smoothstep(0.5, 1.0, texture2D(uNoise, p * 0.017 + t * 0.006).a) + smoothstep(0.5, 1.0, texture2D(uNoise, p * 0.023 - t * 0.007).a);
  c += SA * web * uWeb * 0.8; gloss = 0.0;
`,

  // a patchwork quilt
  quilt: /* glsl */ `
  vec2 g = p / 21.0, f = fract(g); vec3 r = hash3(floor(g)); float w = max(fwidth(g).x, fwidth(g).y);
  c = uInk[int(floor(r.x * 5.99))];
  float print1 = r.y < 0.3 ? smoothstep(0.27 + w * 4.0, 0.23, length(fract(f * 4.0) - 0.5)) : r.y < 0.55 ? smoothstep(-0.1 - w * 9.0, 0.1 + w * 9.0, abs(fract(f.x * 4.0) - 0.5) * 2.0 - 0.5) : r.y < 0.78 ? step(0.5, fract(f.x * 2.0)) * 0.5 + step(0.5, fract(f.y * 2.0)) * 0.5 : 0.0;
  c = mix(mix(c, SA, 0.18), SA, mix(print1, 0.35, clamp(w * 9.0, 0.0, 1.0)) * 0.7);
  vec2 e = min(f, 1.0 - f); float edge = min(e.x, e.y), along = e.x < e.y ? f.y : f.x;
  c *= 0.66 + 0.4 * smoothstep(0.0, 0.2, edge) - 0.1 * texture2D(uNoise, p * 0.3).b;
  c = mix(c, SB, smoothstep(0.008 + w, 0.004, abs(edge - 0.07)) * step(0.42, fract(along * 9.0)) * clamp(0.02 / w, 0.0, 1.0));
  c *= uLit; gloss = 0.0;
`,

  // a pond, and what floats on it
  pond: /* glsl */ `
  vec2 e = vec2(0.6, 0.0); float h = SWELL(p); n = normalize(vec3((h - SWELL(p + e.xy)) * 1.1, 1.0, (h - SWELL(p + e.yx)) * 1.1));
  c = mix(SA, SA * 2.6, h * 0.6);
  for (int i = 0; i < 2; i += 1) {
    vec2 g = p / (15.0 + float(i) * 8.0) + float(i) * 0.37; vec3 r = hash3(floor(g) + float(i) * 13.0); vec2 f = fract(g) - 0.5 - (r.xy - 0.5) * 0.36 + 0.012 * vec2(sin(t * 0.5 + r.x * 30.0), cos(t * 0.4 + r.y * 30.0));
    float l = length(f), a = atan(f.x, f.y) + r.z * 20.0, slit = abs(mod(a + 3.14159, 6.28318) - 3.14159), size = 0.2 + 0.11 * r.y, edge = fwidth(l) + 0.006;
    float pad = smoothstep(size, size - edge, l) * step(0.24, slit) * step(0.34, r.z);
    vec3 leaf = SB * (0.72 + 0.4 * smoothstep(0.0, size, l) - 0.16 * smoothstep(0.12, 0.0, abs(fract(a * 1.9099) - 0.5))) * uLit;
    c = mix(c, leaf, pad); n = normalize(mix(n, vec3(0.0, 1.0, 0.0), pad)); gloss *= 1.0 - pad * 0.85;
    float bloom = length(f - vec2(0.05)) * (1.0 + 0.32 * cos(atan(f.x - 0.05, f.y - 0.05) * 8.0));
    c = mix(c, mix(vec3(1.0, 0.8, 0.25), uInk[int(floor(r.x * 5.99))] * 0.6 + 0.4, smoothstep(0.02, 0.03, bloom)) * uLit, smoothstep(0.085, 0.07, bloom) * pad * step(0.72, r.y));
  }
`,

  // the page underneath, too far down to read
  page: /* glsl */ `
  float row = floor(p.y / 8.0), fine = smoothstep(420.0, 90.0, far); vec3 r = hash3(vec2(row, 4.0)); vec2 g = vec2(p.x / 15.0 + r.x * 7.0, fract(p.y / 8.0)); vec3 q = hash3(vec2(floor(g.x), row));
  float word = step(0.1, fract(g.x)) * step(fract(g.x), 0.52 + 0.44 * q.x) * smoothstep(0.2, 0.17, abs(g.y - 0.5)) * step(0.5, mod(row, 11.0));
  word *= 0.62 + 0.38 * mix(step(0.34, fract(p.x * 0.55 + sin(p.y * 1.4) * 0.12)), 0.6, smoothstep(40.0, 140.0, far));
  c = mix(SA, SB, word * 0.62 * fine) * (0.93 + 0.1 * n1(p * 0.01)) * uLit; gloss = 0.0;
`,

  // coloured glass, lit from below
  mosaic: /* glsl */ `
  vec2 e = p / 16.0; e = vec2(e.x + e.y * 0.57735, e.y * 1.1547005); vec2 f = fract(e); float half1 = step(1.0, f.x + f.y);
  vec3 r = hash3(floor(e) + half1 * 0.37), hue = uInk[int(floor(r.x * 5.99))];
  float edge = min(min(min(f.x, f.y), abs(f.x + f.y - 1.0) * 0.7071), min(1.0 - f.x, 1.0 - f.y)), w = fwidth(e.x) + fwidth(e.y);
  float on = 0.16 + 0.95 * pow(0.5 + 0.5 * sin(t * 0.45 + r.y * 40.0), 4.0) + 0.5 * step(0.93, fract(r.z + floor(uBeat) * 0.381966)) * exp(-fract(uBeat) * 1.5);
  c = hue * hue * on * SA; c = mix(c, SB, smoothstep(0.03 + w * 0.6, 0.012, edge) * clamp(0.16 / w, 0.0, 1.0));
  gloss = 0.8; shine = 160.0;
`,

  // the sea, as it is painted on plates
  ocean: /* glsl */ `
  vec2 e = vec2(0.9, 0.0), q = p * 0.55; float h = SWELL(q); n = normalize(vec3((h - SWELL(q + e.xy)) * 3.4, 1.0, (h - SWELL(q + e.yx)) * 3.4));
  c = mix(SA, SA * 2.8 + SB * 0.08, smoothstep(0.35, 1.1, h));
  float roll = fract(h * 5.0 + p.y * 0.012 - t * 0.06), broken = smoothstep(0.3, 0.62, n1(p * 0.013 + t * 0.002)), curl = texture2D(uNoise, p * 0.05 + n.xz * 0.2).a;
  float foam = smoothstep(0.1, 0.02, abs(roll - 0.5)) * broken * (0.4 + 0.6 * smoothstep(0.7, 0.3, curl));
  c = mix(c, SB * min(vec3(1.0), uLit + 0.1), foam * 0.85); gloss = 1.0 - foam * 0.8;
`,
};

// The colours each is, unless a room says otherwise.
export const POOLS = {
  water: [0x2795aa, 0x59ced4],
  paint: [0xf9f9f9, 0xcfcfcf],
  lava: [[1.0, 0.12, 0.01], [3.4, 1.1, 0.12]],
  chocolate: [0x4a2214, 0xf0cfa4],
  grid: [[1.6, 0.12, 0.9], [0.1, 1.2, 1.7]],
  gingham: [0xd8362e, 0xfff6ea],
  sand: [0xf6dda4, 0xd9b06a],
  quilt: [0xfff4e4, 0xffffff],
  pond: [0x0f3a34, 0x6fae4a],
  page: [0xfff8e8, 0x4a4238],
  mosaic: [[1.3, 1.3, 1.3], [0.25, 0.25, 0.32]],
  ocean: [0x12525c, 0xeefaf4],
};

export const seaOf = (kind) => `${POURING}${POURED[kind]}
  if (gloss > 0.0) {
    vec3 r = reflect(-eye, n); r.y = abs(r.y);
    float f = 0.03 + 0.97 * pow(1.0 - max(0.0, dot(n, eye)), 5.0);
    c = mix(c, hazeColour(r), f * gloss);
    c += (uSunGlow + 0.6) * pow(max(0.0, dot(r, uSunDir)), shine) * gloss * 1.6;
  }
  gl_FragColor = vec4(min(haze(c, vWorld), vec3(12.0)), 1.0);
}`;
