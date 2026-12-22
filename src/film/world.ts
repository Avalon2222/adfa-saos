import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { clamp01, lerp, puffTexture } from "./kit.ts";
import type { Fonts, V3 } from "./kit.ts";
import { cameraKeys, lightKeys, shipAt, truckAt } from "./timeline.ts";
import type { CameraKey } from "./timeline.ts";
import { buildFarm, buildLand } from "./zones/farm.ts";
import { buildTruck } from "./zones/truck.ts";
import { buildFactory } from "./zones/factory.ts";
import { buildPacking } from "./zones/packing.ts";
import { buildPort, buildSea } from "./zones/port.ts";
import { buildCoast } from "./zones/coast.ts";
import { buildTable } from "./zones/table.ts";

export type Frame = {
  p: number;
  /** Detik sejak adegan dimulai, untuk gerak kecil yang jalan terus (uap, air, roda). */
  time: number;
  truck: { x: number; z: number; turn: number };
  shipX: number;
  lamps: number;
};

export type Zone = { root: THREE.Object3D; update(frame: Frame): void };
export type Ctx = {
  fonts: Fonts;
  puff: THREE.Texture;
  lite: boolean;
  /** Dua lampu ruang yang selalu ada di adegan, supaya jumlah lampu tidak berubah di tengah jalan. */
  lamps: [THREE.PointLight, THREE.PointLight];
};

/** Sesaat sebelum kamera melompat dari pabrik ke pelabuhan. */
const CUT = 0.69049;

type Slot = { range: [number, number]; build: (ctx: Ctx) => Zone; zone: Zone | null };

const skyVertex = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 view = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * view;
  gl_Position.z = gl_Position.w;
}`;

const skyFragment = /* glsl */ `
uniform vec3 top;
uniform vec3 low;
uniform vec3 glowColor;
uniform vec3 glowDir;
uniform float glow;
varying vec3 vDir;
void main() {
  vec3 dir = normalize(vDir);
  float height = smoothstep(-0.06, 0.62, dir.y);
  vec3 color = mix(low, top, pow(height, 0.72));
  float facing = max(dot(dir, normalize(glowDir)), 0.0);
  color += glowColor * glow * (pow(facing, 900.0) * 2.2 + pow(facing, 60.0) * 0.4 + pow(facing, 7.0) * 0.16);
  color = mix(color, low * 0.92, smoothstep(0.0, -0.25, dir.y));
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}`;

const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();
const colorA = new THREE.Color();
const colorB = new THREE.Color();

function hermite(a: number, b: number, ma: number, mb: number, span: number, u: number): number {
  const u2 = u * u;
  const u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * span * ma + (-2 * u3 + 3 * u2) * b + (u3 - u2) * span * mb;
}

/**
 * Dunia tiga dimensi ADFA Saos. Satu posisi scroll p menentukan semuanya: letak kamera,
 * warna langit, truk, kapal, sampai botol yang menuang. Tiap babak dibangun saat dibutuhkan
 * dan hanya babak di sekitar kamera yang digambar.
 */
export class World {
  readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(30, 1, 0.4, 900);
  private readonly sun = new THREE.DirectionalLight("#ffffff", 2.6);
  private readonly hemi = new THREE.HemisphereLight("#ffffff", "#888888", 1);
  private readonly sky: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  private readonly ctx: Ctx;
  private readonly slots: Slot[];
  private readonly canvas: HTMLCanvasElement;
  private tall = 0;
  private queue = 0;
  private disposed = false;
  private last = { p: -1, time: -1 };
  readonly look = new THREE.Vector3();

  constructor(canvas: HTMLCanvasElement, fonts: Fonts, lite: boolean) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.5 : 2));
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    const lamps: Ctx["lamps"] = [new THREE.PointLight("#ffc98a", 0, 16, 1.6), new THREE.PointLight("#ffc98a", 0, 16, 1.6)];
    this.scene.add(...lamps);
    this.ctx = { fonts, puff: puffTexture(), lite, lamps };

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.scene.fog = new THREE.Fog("#ffd6a2", 70, 260);

    this.sky = new THREE.Mesh(
      new THREE.SphereGeometry(1, 32, 16),
      new THREE.ShaderMaterial({
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        side: THREE.BackSide,
        depthWrite: false,
        depthTest: true,
        fog: false,
        toneMapped: false,
        uniforms: {
          top: { value: new THREE.Color() },
          low: { value: new THREE.Color() },
          glowColor: { value: new THREE.Color("#ffe7c2") },
          glowDir: { value: new THREE.Vector3(0, 0.2, -1) },
          glow: { value: 1 },
        },
      }),
    );
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -10;
    this.scene.add(this.sky);

    this.sun.castShadow = true;
    const size = lite ? 1024 : 2048;
    this.sun.shadow.mapSize.set(size, size);
    const view = this.sun.shadow.camera;
    view.left = -36;
    view.right = 36;
    view.top = 36;
    view.bottom = -36;
    view.near = 1;
    view.far = 190;
    view.updateProjectionMatrix();
    this.sun.shadow.radius = 2.2;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.05;
    this.scene.add(this.sun, this.sun.target, this.hemi);

    this.slots = [
      { range: [0, CUT], build: buildLand, zone: null },
      { range: [0, 0.25], build: buildFarm, zone: null },
      { range: [0, 0.385], build: buildTruck, zone: null },
      { range: [0.268, CUT], build: buildFactory, zone: null },
      { range: [0.44, CUT], build: buildPacking, zone: null },
      { range: [CUT + 0.00001, 0.9], build: buildSea, zone: null },
      { range: [CUT + 0.00001, 0.79], build: buildPort, zone: null },
      { range: [0.785, 0.915], build: buildCoast, zone: null },
      { range: [0.81, 1], build: buildTable, zone: null },
    ];
    this.resize();
  }

  /** Membangun babak pembuka, lalu menyiapkan babak lain satu per satu di latar. */
  start(p: number): void {
    this.need(p);
    const more = () => {
      if (this.disposed) return;
      const next = this.slots.find((slot) => !slot.zone);
      if (!next) return;
      this.make(next);
      this.queue = window.setTimeout(more, 90);
    };
    this.queue = window.setTimeout(more, 500);
  }

  private make(slot: Slot): void {
    if (slot.zone) return;
    slot.zone = slot.build(this.ctx);
    slot.zone.root.visible = false;
    this.scene.add(slot.zone.root);
    this.last.p = -1;
  }

  private need(p: number): void {
    for (const slot of this.slots) if (!slot.zone && p >= slot.range[0] - 0.05 && p <= slot.range[1] + 0.03) this.make(slot);
  }

  resize(): void {
    const width = this.canvas.clientWidth || 1;
    const height = this.canvas.clientHeight || 1;
    this.renderer.setSize(width, height, false);
    const aspect = width / height;
    this.camera.aspect = aspect;
    this.tall = clamp01((1.3 - aspect) / 0.62);
    this.camera.fov = lerp(30, 47, clamp01((1.55 - aspect) / 0.95));
    this.camera.updateProjectionMatrix();
    this.last.p = -1;
  }

  private keyValue(key: CameraKey, frame: Frame, out: { pos: V3; look: V3 }): void {
    const wide = key;
    const tall = key.tall ?? key;
    const k = this.tall;
    let ox = 0;
    let oz = 0;
    if (key.ride === "truk") {
      ox = frame.truck.x;
      oz = frame.truck.z;
    } else if (key.ride === "kapal") {
      ox = frame.shipX;
      oz = 4;
    }
    for (let axis = 0; axis < 3; axis += 1) {
      const offset = axis === 0 ? ox : axis === 2 ? oz : 0;
      out.pos[axis] = lerp(wide.pos[axis]!, tall.pos[axis]!, k) + offset;
      out.look[axis] = lerp(wide.look[axis]!, tall.look[axis]!, k) + offset;
    }
  }

  private readonly keyCache = cameraKeys.map(() => ({ pos: [0, 0, 0] as V3, look: [0, 0, 0] as V3 }));

  private aim(frame: Frame, pointer: { x: number; y: number }): void {
    const keys = cameraKeys;
    const p = frame.p;
    let index = 0;
    while (index < keys.length - 2 && p >= keys[index + 1]!.p) index += 1;
    const from = Math.max(0, index - 1);
    const to = Math.min(keys.length - 1, index + 2);
    for (let i = from; i <= to; i += 1) this.keyValue(keys[i]!, frame, this.keyCache[i]!);
    const a = keys[index]!;
    const b = keys[index + 1]!;
    const span = Math.max(1e-6, b.p - a.p);
    const u = a.cut ? (p >= b.p ? 1 : 0) : clamp01((p - a.p) / span);
    // Garis singgung tidak boleh menyeberangi titik potong.
    const before = index > 0 && !keys[index - 1]!.cut ? index - 1 : index;
    const after = index + 2 < keys.length && !b.cut ? index + 2 : index + 1;
    const slope = (which: "pos" | "look", axis: number, lo: number, hi: number) => {
      if (lo === hi) return 0;
      return (this.keyCache[hi]![which][axis]! - this.keyCache[lo]![which][axis]!) / Math.max(1e-6, keys[hi]!.p - keys[lo]!.p);
    };
    const pos = tmpA;
    const look = tmpB;
    for (let axis = 0; axis < 3; axis += 1) {
      for (const which of ["pos", "look"] as const) {
        const va = this.keyCache[index]![which][axis]!;
        const vb = this.keyCache[index + 1]![which][axis]!;
        const value = a.cut ? (u >= 1 ? vb : va) : hermite(va, vb, slope(which, axis, before, index + 1), slope(which, axis, index, after), span, u);
        (which === "pos" ? pos : look).setComponent(axis, value);
      }
    }
    // Kursor menggeser kamera sedikit, supaya dunia terasa berkedalaman.
    const reach = pos.distanceTo(look);
    this.camera.position.copy(pos);
    this.camera.lookAt(look);
    this.camera.translateX(pointer.x * reach * 0.022);
    this.camera.translateY(-pointer.y * reach * 0.014);
    this.camera.lookAt(look);
    this.look.copy(look);
  }

  private light(p: number): number {
    const keys = lightKeys;
    let index = 0;
    while (index < keys.length - 2 && p >= keys[index + 1]!.p) index += 1;
    const a = keys[index]!;
    const b = keys[index + 1]!;
    const u = clamp01((p - a.p) / Math.max(1e-6, b.p - a.p));
    const mix = (from: string, to: string, target: THREE.Color) => target.copy(colorA.set(from)).lerp(colorB.set(to), u);
    const uniforms = this.sky.material.uniforms;
    mix(a.skyTop, b.skyTop, uniforms.top!.value as THREE.Color);
    mix(a.skyLow, b.skyLow, uniforms.low!.value as THREE.Color);
    (uniforms.glowDir!.value as THREE.Vector3).set(lerp(a.glowDir[0], b.glowDir[0], u), lerp(a.glowDir[1], b.glowDir[1], u), lerp(a.glowDir[2], b.glowDir[2], u));
    uniforms.glow!.value = lerp(a.glow, b.glow, u);
    mix(a.sun, b.sun, uniforms.glowColor!.value as THREE.Color);
    const fog = this.scene.fog as THREE.Fog;
    fog.color.copy(uniforms.low!.value as THREE.Color);
    fog.near = lerp(a.fog[0], b.fog[0], u);
    fog.far = lerp(a.fog[1], b.fog[1], u);
    mix(a.sun, b.sun, this.sun.color);
    this.sun.intensity = lerp(a.sunPower, b.sunPower, u);
    mix(a.hemiSky, b.hemiSky, this.hemi.color);
    mix(a.hemiGround, b.hemiGround, this.hemi.groundColor);
    this.hemi.intensity = lerp(a.hemiPower, b.hemiPower, u);
    this.scene.environmentIntensity = lerp(a.env, b.env, u);
    tmpA.set(lerp(a.sunDir[0], b.sunDir[0], u), lerp(a.sunDir[1], b.sunDir[1], u), lerp(a.sunDir[2], b.sunDir[2], u)).normalize();
    // Titik pusat bayangan mengikuti arah pandang, dibulatkan agar tepi bayangan tidak bergetar.
    const fx = Math.round(this.look.x / 2) * 2;
    const fz = Math.round(this.look.z / 2) * 2;
    this.sun.target.position.set(fx, 0, fz);
    this.sun.position.set(fx + tmpA.x * 90, tmpA.y * 90, fz + tmpA.z * 90);
    this.sun.target.updateMatrixWorld();
    return lerp(a.lamps, b.lamps, u);
  }

  /** Menata seluruh dunia untuk posisi scroll p. Mengembalikan true kalau ada yang berubah. */
  set(p: number, time: number, pointer: { x: number; y: number }): void {
    this.need(p);
    const frame: Frame = { p, time, truck: truckAt(p), shipX: shipAt(p), lamps: 0 };
    this.aim(frame, pointer);
    frame.lamps = this.light(p);
    this.sky.position.copy(this.camera.position);
    this.sky.scale.setScalar(600);
    for (const lamp of this.ctx.lamps) lamp.intensity = 0;
    for (const slot of this.slots) {
      if (!slot.zone) continue;
      const on = p >= slot.range[0] && p <= slot.range[1];
      slot.zone.root.visible = on;
      if (on) slot.zone.update(frame);
    }
    this.last.p = p;
    this.last.time = time;
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  /** Mengatur ketajaman gambar. Diturunkan otomatis kalau perangkat kewalahan. */
  setRatio(ratio: number): void {
    this.renderer.setPixelRatio(ratio);
    this.resize();
  }

  setShadows(on: boolean): void {
    this.sun.castShadow = on;
  }

  /** Semua babak sudah dibangun. */
  get complete(): boolean {
    return this.slots.every((slot) => slot.zone);
  }

  /** Membangun semua babak sekarang juga. Dipakai saat mengambil gambar diam. */
  buildAll(): void {
    for (const slot of this.slots) this.make(slot);
  }

  dispose(): void {
    this.disposed = true;
    window.clearTimeout(this.queue);
    this.scene.traverse((node) => {
      const mesh = node as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const materials = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
      for (const material of materials) {
        const map = (material as THREE.MeshStandardMaterial).map;
        if (map) map.dispose();
        material.dispose();
      }
    });
    this.scene.environment?.dispose();
    this.ctx.puff.dispose();
    this.renderer.dispose();
  }
}
