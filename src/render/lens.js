// The camera's glass. The scene is drawn in high range, then given what makes a photograph
// of something small look small: soft shade in the corners, a background that melts into
// discs of light, a bloom round the bulbs, and the colours of a print.

import * as THREE from "three";

const VERTEX = /* glsl */ `
in vec3 position;
out vec2 uv;
void main() { uv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const HEAD = /* glsl */ `
precision highp float;
precision highp sampler2D;
in vec2 uv;
out vec4 frag;
uniform vec2 uTexel;
uniform vec4 uProj; // tan of the half angles, then two terms of the projection
float metres(float depth) { return uProj.w / (depth * 2.0 - 1.0 + uProj.z); }
float hash(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
`;

export const pass = (uniforms, fragmentShader) => new THREE.RawShaderMaterial({
  glslVersion: THREE.GLSL3,
  vertexShader: VERTEX,
  fragmentShader: HEAD + fragmentShader,
  uniforms,
  depthTest: false,
  depthWrite: false,
});

const SHADE = /* glsl */ `
uniform sampler2D uDepth;
uniform float uReach;
const float ORDER[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
// Reads the depth in the middle of a pixel. On the line between two it is anybody's guess
// which one comes back, and that shows as stripes.
vec3 place(vec2 q) { q = (floor(clamp(q, vec2(0.001), vec2(0.999)) / uTexel + 0.25) + 0.5) * uTexel; float m = metres(texture(uDepth, q).r); return vec3((q * 2.0 - 1.0) * uProj.xy * m, -m); }
void main() {
  vec3 c = place(uv);
  float m = -c.z;
  if (m > 130.0) { frag = vec4(1.0, m, 0.0, 1.0); return; }
  vec3 l = place(uv - vec2(uTexel.x, 0.0)), r = place(uv + vec2(uTexel.x, 0.0));
  vec3 d = place(uv - vec2(0.0, uTexel.y)), t = place(uv + vec2(0.0, uTexel.y));
  vec3 dx = abs(l.z - c.z) < abs(r.z - c.z) ? c - l : r - c;
  vec3 dy = abs(d.z - c.z) < abs(t.z - c.z) ? c - d : t - c;
  // Things turned to gauze are full of holes, and nothing can be told from a pixel on its own.
  if (max(min(abs(l.z - c.z), abs(r.z - c.z)), min(abs(d.z - c.z), abs(t.z - c.z))) > 0.08 * m + 0.1) { frag = vec4(1.0, m, 0.0, 1.0); return; }
  vec3 n = normalize(cross(dx, dy));
  float reach = uReach, wide = min(reach / (uProj.y * 2.0 * m), 0.12);
  // Sixteen ways to turn the spiral, laid out so that any four by four of them has each once.
  ivec2 cell = ivec2(gl_FragCoord.xy) & 3;
  float turn = ORDER[cell.y * 4 + cell.x] / 16.0 * 6.2831853;
  float sum = 0.0;
  const int N = 10;
  for (int i = 0; i < N; i += 1) {
    float a = (float(i) + 0.5) / float(N);
    float g = a * 6.2831853 * 3.0 + turn;
    vec3 v = place(uv + vec2(cos(g) * uProj.y / uProj.x, sin(g)) * a * wide) - c;
    float vv = dot(v, v), f = max(reach * reach - vv, 0.0);
    sum += f * f * f * max((dot(v, n) - 0.012 * m * 0.1 - 0.015) / (vv + 0.01), 0.0);
  }
  float open = max(0.0, 1.0 - sum * 4.2 / (pow(reach, 6.0) * float(N)) * reach);
  frag = vec4(mix(open, 1.0, smoothstep(70.0, 130.0, m)), m, 0.0, 1.0);
}`;

const SMOOTH = /* glsl */ `
uniform sampler2D uShade;
void main() {
  vec2 c = texture(uShade, uv).rg;
  float sum = 0.0, w = 0.0;
  for (int y = -2; y < 2; y += 1) for (int x = -2; x < 2; x += 1) {
    vec2 s = texture(uShade, uv + vec2(x, y) * uTexel).rg;
    float k = 1.0 / (0.02 + abs(s.g - c.g) / (0.04 * c.g + 0.05));
    sum += s.r * k; w += k;
  }
  frag = vec4(sum / w, c.g, 0.0, 1.0);
}`;

// Half size, shaded, with how blurred each point should be kept in alpha.
const HALF = /* glsl */ `
uniform sampler2D uScene, uDepth, uShade;
uniform vec4 uFocus; // sharp from, sharp to, how fast it goes before and after
float blur(float m) { return max(clamp((m - uFocus.y) / uFocus.w, 0.0, 1.0), clamp((uFocus.x - m) / uFocus.z, 0.0, 1.0)); }
void main() {
  vec3 sum = vec3(0.0); float w = 0.0, b = 1.0;
  for (int i = 0; i < 4; i += 1) {
    vec2 q = uv + (vec2(i & 1, i >> 1) - 0.5) * uTexel;
    vec3 s = texture(uScene, q).rgb;
    float k = 1.0 / (1.0 + max(s.r, max(s.g, s.b)) * 0.4);
    sum += s * k; w += k;
    b = min(b, blur(metres(texture(uDepth, q).r)));
  }
  frag = vec4(sum / w * mix(1.0, texture(uShade, uv).r, 0.85), b);
}`;

// Every point spreads into a disc; a point is lit by the discs that reach it. Things in
// focus never spread, so they keep a clean edge against the blur.
const BOKEH = /* glsl */ `
uniform sampler2D uHalf;
uniform float uDisc;
void main() {
  vec4 c = texture(uHalf, uv);
  if (c.a < 0.03) { frag = c; return; }
  vec3 sum = c.rgb; float w = 1.0;
  float turn = hash(gl_FragCoord.xy) * 0.6;
  const int N = 30;
  for (int i = 1; i <= N; i += 1) {
    float a = float(i) * 2.39996323 + turn, r = sqrt(float(i) / float(N));
    vec4 s = texture(uHalf, uv + vec2(cos(a), sin(a)) * r * uDisc * c.a * uTexel);
    float k = smoothstep(r - 0.35, r + 0.05, s.a / max(c.a, 0.001));
    sum += s.rgb * k; w += k;
  }
  frag = vec4(sum / w, c.a);
}`;

const BRIGHT = /* glsl */ `
uniform sampler2D uFrom;
uniform float uFirst;
void main() {
  vec3 c = texture(uFrom, uv).rgb * 4.0;
  for (int i = 0; i < 4; i += 1) {
    vec2 k = vec2(i & 1, i >> 1) * 2.0 - 1.0;
    c += texture(uFrom, uv + k * uTexel).rgb * 2.0;
    c += texture(uFrom, uv + vec2(k.x, 0.0) * uTexel * 2.0).rgb * 0.5 + texture(uFrom, uv + vec2(0.0, k.y) * uTexel * 2.0).rgb * 0.5;
    c += texture(uFrom, uv + k * uTexel * 2.0).rgb;
  }
  c /= 20.0;
  if (uFirst > 0.5) {
    float l = max(c.r, max(c.g, c.b));
    c *= smoothstep(0.75, 2.2, l);
    c = min(c, vec3(9.0));
  }
  frag = vec4(c, 1.0);
}`;

const SPREAD = /* glsl */ `
uniform sampler2D uFrom, uAdd;
uniform float uGain;
void main() {
  vec3 c = texture(uFrom, uv).rgb * 4.0;
  c += (texture(uFrom, uv + vec2(uTexel.x, 0.0)).rgb + texture(uFrom, uv - vec2(uTexel.x, 0.0)).rgb + texture(uFrom, uv + vec2(0.0, uTexel.y)).rgb + texture(uFrom, uv - vec2(0.0, uTexel.y)).rgb) * 2.0;
  c += texture(uFrom, uv + uTexel).rgb + texture(uFrom, uv - uTexel).rgb + texture(uFrom, uv + vec2(uTexel.x, -uTexel.y)).rgb + texture(uFrom, uv + vec2(-uTexel.x, uTexel.y)).rgb;
  frag = vec4(c / 16.0 * uGain + texture(uAdd, uv).rgb, 1.0);
}`;

export const FILM = /* glsl */ `
// A film curve with a straight middle, after Uchimura.
vec3 film(vec3 x) {
  const float P = 1.0, a = 1.0, m = 0.24, l = 0.42, c = 1.28;
  float l0 = ((P - m) * l) / a, S0 = m + l0, S1 = m + a * l0, C2 = (a * P) / (P - S1), CP = -C2 / P;
  vec3 w0 = 1.0 - smoothstep(0.0, m, x), w2 = step(m + l0, x), w1 = 1.0 - w0 - w2;
  return m * pow(x / m, vec3(c)) * w0 + (m + a * (x - m)) * w1 + (P - (P - S1) * exp(CP * (x - S0))) * w2;
}
`;

const PRINT = /* glsl */ `
uniform sampler2D uScene, uDepth, uShade, uBokeh, uBloom;
uniform vec4 uFocus, uGrade; // exposure, contrast, saturation, bloom
uniform vec3 uShadow, uLight;
uniform vec4 uIris; // centre, how open, aspect
uniform float uTime, uVignette;
float blur(float m) { return max(clamp((m - uFocus.y) / uFocus.w, 0.0, 1.0), clamp((uFocus.x - m) / uFocus.z, 0.0, 1.0)); }
// A new throw of the dice for every pixel of every frame. (hash above is woven, not random: it
// suits the blur, but would show here as cloth.)
float grain(uvec2 p, uint n) {
  uint h = p.x * 1597334677u ^ p.y * 3812015801u ^ n * 2798796415u;
  h = (h ^ (h >> 15)) * 2246822519u;
  h = (h ^ (h >> 13)) * 3266489917u;
  return float((h ^ (h >> 16)) & 65535u) / 65535.0;
}
${FILM}
void main() {
  float m = metres(texture(uDepth, uv).r);
  float b = blur(m);
  vec3 c = texture(uScene, uv).rgb;
  // The shade is half size: take it from the neighbours that are as far away as this.
  float shade = 0.0, w = 0.0;
  for (int i = 0; i < 4; i += 1) {
    vec2 s = texture(uShade, uv + (vec2(i & 1, i >> 1) - 0.5) * uTexel * 2.0).rg;
    float k = 1.0 / (0.02 + abs(s.g - m) / (0.03 * m + 0.05));
    shade += s.r * k; w += k;
  }
  float lit = smoothstep(0.8, 2.4, max(c.r, max(c.g, c.b)));
  c *= mix(1.0, mix(shade / w, 1.0, lit), 0.85);
  // The blur is half size and a little grainy. Four samples even it out, and each counts for as
  // much as it is blurred, so that nothing sharp leaks into it.
  vec4 soft = vec4(0.0);
  for (int i = 0; i < 4; i += 1) {
    vec4 s = texture(uBokeh, uv + (vec2(i & 1, i >> 1) * 2.0 - 1.0) * uTexel);
    soft += vec4(s.rgb, 1.0) * (s.a + 0.01);
  }
  c = mix(c, soft.rgb / soft.w, smoothstep(0.02, 0.3, b));
  c += texture(uBloom, uv).rgb * uGrade.w;

  vec2 q = uv - 0.5;
  c *= 1.0 - uVignette * smoothstep(0.12, 0.62, dot(q, q) * 1.6);
  c *= uGrade.x;
  // Very bright colours burn toward white, as they do on film.
  float top = max(c.r, max(c.g, c.b));
  c = mix(c, vec3(top), smoothstep(1.5, 12.0, top) * 0.4);
  c = film(max(c, 0.0));
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, uGrade.z);
  c += uShadow * (1.0 - l) * (1.0 - l) + uLight * l * l;
  c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
  c = mix(c, c * c * (3.0 - 2.0 * c), uGrade.y);
  // The shutter: an iris that opens and closes on the player.
  if (uIris.z < 1.0) {
    float r = length((uv - uIris.xy) * vec2(uIris.w, 1.0)), open = uIris.z * uIris.z * 1.6;
    c = mix(c, vec3(0.055, 0.035, 0.05), smoothstep(open - 0.004, open + 0.004, r));
  }
  c += (grain(uvec2(gl_FragCoord.xy), uint(uTime * 60.0)) - 0.5) * 0.014;
  frag = vec4(c, 1.0);
}`;

export class Lens {
  constructor(renderer) {
    this.renderer = renderer;
    this.scene = new THREE.Scene();
    this.camera = new THREE.Camera();
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.quad = new THREE.Mesh(g);
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
    this.samples = 4;

    const u = (v) => ({ value: v });
    this.proj = u(new THREE.Vector4());
    this.focus = u(new THREE.Vector4(0, 60, 1, 120));
    const base = () => ({ uTexel: u(new THREE.Vector2()), uProj: this.proj });
    this.shade = pass({ ...base(), uDepth: u(null), uReach: u(1.5) }, SHADE);
    this.smooth = pass({ ...base(), uShade: u(null) }, SMOOTH);
    this.half = pass({ ...base(), uScene: u(null), uDepth: u(null), uShade: u(null), uFocus: this.focus }, HALF);
    this.bokeh = pass({ ...base(), uHalf: u(null), uDisc: u(9) }, BOKEH);
    this.bright = pass({ ...base(), uFrom: u(null), uFirst: u(0) }, BRIGHT);
    this.spread = pass({ ...base(), uFrom: u(null), uAdd: u(null), uGain: u(0.9) }, SPREAD);
    this.print = pass({
      ...base(),
      uScene: u(null),
      uDepth: u(null),
      uShade: u(null),
      uBokeh: u(null),
      uBloom: u(null),
      uFocus: this.focus,
      uGrade: u(new THREE.Vector4(1, 0.2, 1.08, 0.12)),
      uShadow: u(new THREE.Vector3()),
      uLight: u(new THREE.Vector3()),
      uIris: u(new THREE.Vector4(0.5, 0.5, 1, 1)),
      uTime: u(0),
      uVignette: u(0.5),
    }, PRINT);
    this.targets = [];
  }

  // Width and height in real pixels.
  size(w, h) {
    if (this.w === w && this.h === h) return;
    this.w = w;
    this.h = h;
    for (const t of this.targets) t.dispose();
    const target = (a, b, type = THREE.HalfFloatType, format = THREE.RGBAFormat) => {
      const t = new THREE.WebGLRenderTarget(Math.max(1, Math.round(a)), Math.max(1, Math.round(b)), {
        type,
        format,
        depthBuffer: false,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
      });
      this.targets.push(t);
      return t;
    };
    this.targets = [];
    this.main = new THREE.WebGLRenderTarget(w, h, {
      type: THREE.HalfFloatType,
      samples: this.samples,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
    });
    this.main.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    this.targets.push(this.main);
    this.ao1 = target(w / 2, h / 2, THREE.HalfFloatType, THREE.RGFormat);
    this.ao2 = target(w / 2, h / 2, THREE.HalfFloatType, THREE.RGFormat);
    this.ao1.texture.minFilter =
      this.ao1.texture.magFilter =
      this.ao2.texture.minFilter =
      this.ao2.texture.magFilter =
        THREE.NearestFilter;
    this.h1 = target(w / 2, h / 2);
    this.h2 = target(w / 2, h / 2);
    this.down = [];
    this.up = [];
    for (let i = 0; i < 6; i += 1) {
      const k = 2 ** (i + 2);
      if (h / k < 6) break;
      this.down.push(target(w / k, h / k));
      this.up.push(target(w / k, h / k));
    }
  }

  draw(material, target, from) {
    this.quad.material = material;
    if (from) material.uniforms.uTexel.value.set(1 / from.width, 1 / from.height);
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.scene, this.camera);
  }

  render(scene, camera, time = 0) {
    const { renderer: r, main, ao1, ao2, h1, h2, down, up } = this;
    const e = camera.projectionMatrix.elements;
    this.proj.value.set(1 / e[0], 1 / e[5], e[10], e[14]);
    r.setRenderTarget(main);
    r.clear();
    r.render(scene, camera);

    this.shade.uniforms.uDepth.value = main.depthTexture;
    this.draw(this.shade, ao1, main);
    this.smooth.uniforms.uShade.value = ao1.texture;
    this.draw(this.smooth, ao2, ao1);
    const { half, bokeh, bright, spread, print } = this;
    half.uniforms.uScene.value = main.texture;
    half.uniforms.uDepth.value = main.depthTexture;
    half.uniforms.uShade.value = ao2.texture;
    this.draw(half, h1, main);
    bokeh.uniforms.uHalf.value = h1.texture;
    this.draw(bokeh, h2, h1);

    let from = h2;
    down.forEach((t, i) => {
      bright.uniforms.uFrom.value = from.texture;
      bright.uniforms.uFirst.value = i ? 0 : 1;
      this.draw(bright, t, from);
      from = t;
    });
    for (let i = down.length - 2; i >= 0; i -= 1) {
      spread.uniforms.uFrom.value = from.texture;
      spread.uniforms.uAdd.value = down[i].texture;
      this.draw(spread, up[i], from);
      from = up[i];
    }

    const p = print.uniforms;
    p.uScene.value = main.texture;
    p.uDepth.value = main.depthTexture;
    p.uShade.value = ao2.texture;
    p.uBokeh.value = h2.texture;
    p.uBloom.value = from.texture;
    p.uTime.value = time;
    p.uIris.value.w = this.w / this.h;
    this.draw(print, null, main);
  }
}
