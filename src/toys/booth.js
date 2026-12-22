// A photograph of each toy, for the lists and the ruler. One is taken the first time that
// somebody in that paint turns up.

import * as THREE from "three";
import { FILM, pass } from "../render/lens.js";
import { air } from "../render/paint.js";
import { ST } from "../rules/physics.js";
import { LOOKS } from "../rooms/rooms.js";
import { Puppet } from "./toys.js";

const SIZE = 104;
const FACES = [0.92, 0.94, 0.9, 0.93, 0.83, 0.91, 0.86, 0.47, 0.84, 0.7]; // how high up they are

export class Booth {
  constructor(stage) {
    this.stage = stage;
    this.done = new Map();
    this.queue = [];
    this.scene = new THREE.Scene();
    const sun = new THREE.DirectionalLight(0xfff0dc, 3.4);
    sun.position.set(2.4, 4, -4);
    this.scene.add(sun, new THREE.HemisphereLight(0xffffff, 0xb08870, 1.7));
    this.camera = new THREE.PerspectiveCamera(10.4, 1, 0.5, 40);
    const target = (type, samples) =>
      new THREE.WebGLRenderTarget(SIZE, SIZE, { type, samples, depthBuffer: samples > 0 });
    this.raw = target(THREE.HalfFloatType, 4);
    this.out = target(THREE.UnsignedByteType, 0);
    this.print = pass(
      { uTexel: { value: new THREE.Vector2() }, uFrom: { value: null } }, `
uniform sampler2D uFrom;
${FILM}
void main() {
  vec4 c = texture(uFrom, uv);
  frag = vec4(pow(clamp(film(c.rgb / max(c.a, 0.01)), 0.0, 1.0), vec3(1.0 / 2.2)), c.a);
}`,
    );
    this.pixels = new Uint8Array(SIZE * SIZE * 4);
    this.canvas = document.createElement("canvas");
    this.canvas.width = this.canvas.height = SIZE;
  }

  // The address of a picture, or nothing if it has yet to be taken.
  of(kind, paint) {
    const key = kind * 100 + paint;
    if (!this.done.has(key) && !this.queue.includes(key)) this.queue.push(key);
    return this.done.get(key);
  }

  // Takes the next one that is wanted. Says whether there was one.
  work() {
    const key = this.queue.shift();
    if (key === undefined) return false;
    const { stage, scene, camera } = this, r = stage.renderer;
    const puppet = new Puppet(Math.floor(key / 100), key % 100, stage.toyPaint);
    puppet.a.t = 5.2; // a moment when everybody looks this way, and Jack is out of his box
    for (let i = 0; i < 3; i += 1)
      puppet.update(0.03, {
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        yaw: Math.PI + 0.42,
        st: ST.RUN,
        tt: 0,
        ev: 0,
        ux: 0,
        uy: 1,
        uz: 0,
      }, 0);
    scene.add(puppet.mesh);
    scene.environment = stage.reflections(LOOKS.bench);
    scene.environmentIntensity = 0.8;
    const y = FACES[puppet.kind];
    camera.position.set(-0.09, y + 0.5, -5.6);
    camera.lookAt(-0.09, y, 0);
    const look = air.uLook.value.w, haze = air.uHaze.value.z, was = r.getClearAlpha();
    air.uLook.value.w = -1e4;
    air.uHaze.value.z = -99;
    r.setClearAlpha(0);
    r.setRenderTarget(this.raw);
    r.clear();
    r.render(scene, camera);
    this.print.uniforms.uFrom.value = this.raw.texture;
    stage.lens.draw(this.print, this.out, this.raw);
    r.readRenderTargetPixels(this.out, 0, 0, SIZE, SIZE, this.pixels);
    r.setRenderTarget(null);
    r.setClearAlpha(was);
    air.uLook.value.w = look;
    air.uHaze.value.z = haze;
    scene.remove(puppet.mesh);
    puppet.dispose();
    const g = this.canvas.getContext("2d"), image = g.createImageData(SIZE, SIZE), row = SIZE * 4;
    for (let y = 0; y < SIZE; y += 1)
      image.data.set(this.pixels.subarray(y * row, y * row + row), (SIZE - 1 - y) * row);
    g.putImageData(image, 0, 0);
    this.done.set(key, this.canvas.toDataURL());
    return true;
  }
}
