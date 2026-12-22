import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type V3 = [number, number, number];

export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
/** Posisi p di antara a dan b, dijepit 0 sampai 1. */
export const span = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const ease = (p: number, a: number, b: number) => smooth(span(p, a, b));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const outBack = (t: number) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
export const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);
export const outBounce = (t: number) => {
  const n = 7.5625;
  const d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
  return n * (t -= 2.625 / d) * t + 0.984375;
};

/** Angka acak berurutan yang selalu sama, supaya dunia terbentuk persis sama di tiap kunjungan. */
export function dice(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type PaintOptions = {
  rough?: number;
  metal?: number;
  glow?: string | number;
  glowPower?: number;
  opacity?: number;
  side?: THREE.Side;
  map?: THREE.Texture;
  flat?: boolean;
  depthWrite?: boolean;
};

const paints = new Map<string, THREE.MeshStandardMaterial>();

/** Bahan permukaan. Warna dan sifat yang sama memakai bahan yang sama agar bisa digabung. */
export function paint(color: string | number, options: PaintOptions = {}): THREE.MeshStandardMaterial {
  const key = options.map ? "" : `${color}|${options.rough ?? ""}|${options.metal ?? ""}|${options.glow ?? ""}|${options.glowPower ?? ""}|${options.opacity ?? ""}|${options.side ?? ""}|${options.flat ?? ""}`;
  const known = key ? paints.get(key) : undefined;
  if (known) return known;
  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: options.rough ?? 0.78,
    metalness: options.metal ?? 0,
    side: options.side ?? THREE.FrontSide,
    flatShading: options.flat ?? false,
  });
  if (options.map) material.map = options.map;
  if (options.glow !== undefined) {
    material.emissive = new THREE.Color(options.glow);
    material.emissiveIntensity = options.glowPower ?? 1;
  }
  if (options.opacity !== undefined && options.opacity < 1) {
    material.transparent = true;
    material.opacity = options.opacity;
    material.depthWrite = options.depthWrite ?? false;
  }
  if (key) paints.set(key, material);
  return material;
}

const shapes = new Map<string, THREE.BufferGeometry>();
const shape = <T extends THREE.BufferGeometry>(key: string, make: () => T): T => {
  const known = shapes.get(key);
  if (known) return known as T;
  const made = make();
  shapes.set(key, made);
  return made;
};

export const G = {
  box: (w: number, h: number, d: number) => shape(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)),
  rbox: (w: number, h: number, d: number, r = 0.08, seg = 2) => shape(`r${w},${h},${d},${r},${seg}`, () => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2))),
  cyl: (top: number, bottom: number, h: number, seg = 16, open = false) => shape(`c${top},${bottom},${h},${seg},${open}`, () => new THREE.CylinderGeometry(top, bottom, h, seg, 1, open)),
  cone: (r: number, h: number, seg = 12) => shape(`k${r},${h},${seg}`, () => new THREE.ConeGeometry(r, h, seg)),
  ball: (r: number, w = 14, h = 10) => shape(`s${r},${w},${h}`, () => new THREE.SphereGeometry(r, w, h)),
  dome: (r: number, w = 16, h = 8) => shape(`d${r},${w},${h}`, () => new THREE.SphereGeometry(r, w, h, 0, Math.PI * 2, 0, Math.PI / 2)),
  ico: (r: number, detail = 1) => shape(`i${r},${detail}`, () => new THREE.IcosahedronGeometry(r, detail)),
  capsule: (r: number, len: number) => shape(`p${r},${len}`, () => new THREE.CapsuleGeometry(r, len, 4, 12)),
  torus: (r: number, tube: number, seg = 24, arc = Math.PI * 2) => shape(`t${r},${tube},${seg},${arc}`, () => new THREE.TorusGeometry(r, tube, 8, seg, arc)),
  plane: (w: number, h: number) => shape(`f${w},${h}`, () => new THREE.PlaneGeometry(w, h)),
  disc: (r: number, seg = 24) => shape(`o${r},${seg}`, () => new THREE.CircleGeometry(r, seg)),
  lathe: (key: string, points: [number, number][], seg = 28) => shape(`l${key},${seg}`, () => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), seg)),
};

type Scale = number | V3;

export function place<T extends THREE.Object3D>(node: T, pos?: V3, rot?: V3, scale?: Scale): T {
  if (pos) node.position.set(pos[0], pos[1], pos[2]);
  if (rot) node.rotation.set(rot[0], rot[1], rot[2]);
  if (scale !== undefined) {
    if (typeof scale === "number") node.scale.setScalar(scale);
    else node.scale.set(scale[0], scale[1], scale[2]);
  }
  return node;
}

/** Menambahkan satu bentuk ke induknya. */
export function part(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, pos?: V3, rot?: V3, scale?: Scale): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  place(mesh, pos, rot, scale);
  parent.add(mesh);
  return mesh;
}

/** Kelompok kosong. Dengan live = true, isinya bergerak sendiri dan tidak ikut digabung. */
export function group(parent: THREE.Object3D, pos?: V3, live = false, rot?: V3): THREE.Group {
  const node = new THREE.Group();
  place(node, pos, rot);
  if (live) node.userData.live = true;
  parent.add(node);
  return node;
}

/**
 * Menggabungkan semua bentuk diam di bawah sebuah kelompok menjadi satu bentuk per bahan.
 * Ratusan benda kecil lalu digambar dengan beberapa perintah saja, penting untuk ponsel.
 */
export function bake(root: THREE.Object3D): void {
  root.updateMatrixWorld(true);
  const inverse = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map<string, { material: THREE.Material; cast: boolean; receive: boolean; parts: THREE.BufferGeometry[] }>();
  const used: THREE.Mesh[] = [];
  root.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh || (mesh as unknown as THREE.InstancedMesh).isInstancedMesh || Array.isArray(mesh.material)) return;
    for (let up: THREE.Object3D | null = mesh; up && up !== root; up = up.parent) if (up.userData.live) return;
    const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    for (const name of Object.keys(geometry.attributes)) if (name !== "position" && name !== "normal" && name !== "uv") geometry.deleteAttribute(name);
    if (!geometry.attributes.uv) geometry.setAttribute("uv", new THREE.BufferAttribute(new Float32Array((geometry.attributes.position!.count) * 2), 2));
    geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld));
    const key = `${mesh.material.uuid}|${mesh.castShadow}|${mesh.receiveShadow}|${mesh.renderOrder}`;
    const bucket = buckets.get(key) ?? { material: mesh.material, cast: mesh.castShadow, receive: mesh.receiveShadow, parts: [] };
    bucket.parts.push(geometry);
    buckets.set(key, bucket);
    used.push(mesh);
  });
  for (const mesh of used) mesh.removeFromParent();
  for (const bucket of buckets.values()) {
    const merged = mergeGeometries(bucket.parts, false);
    for (const item of bucket.parts) item.dispose();
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, bucket.material);
    mesh.castShadow = bucket.cast;
    mesh.receiveShadow = bucket.receive;
    mesh.userData.baked = true;
    root.add(mesh);
  }
}

export type Fonts = { display: string; body: string; arabic: string };

export function canvasTexture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  draw(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Tetes saus berdaun: lambang ADFA Saos. Digambar di tengah (cx, cy) dengan tinggi size. */
export function drawMark(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, body: string, leaf: string): void {
  const s = size / 100;
  ctx.save();
  ctx.translate(cx, cy - size * 0.02);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -44 * s);
  ctx.bezierCurveTo(10 * s, -24 * s, 34 * s, -6 * s, 34 * s, 18 * s);
  ctx.bezierCurveTo(34 * s, 38 * s, 18 * s, 50 * s, 0, 50 * s);
  ctx.bezierCurveTo(-18 * s, 50 * s, -34 * s, 38 * s, -34 * s, 18 * s);
  ctx.bezierCurveTo(-34 * s, -6 * s, -10 * s, -24 * s, 0, -44 * s);
  ctx.fill();
  ctx.fillStyle = leaf;
  ctx.beginPath();
  ctx.moveTo(2 * s, -40 * s);
  ctx.bezierCurveTo(14 * s, -56 * s, 30 * s, -54 * s, 36 * s, -46 * s);
  ctx.bezierCurveTo(26 * s, -36 * s, 12 * s, -34 * s, 2 * s, -40 * s);
  ctx.fill();
  ctx.restore();
}

/** Papan nama ADFA Saos: lambang, nama, dan satu baris keterangan. */
export function brandTexture(fonts: Fonts, options: { back: string; ink: string; leaf?: string; sub?: string; wide?: boolean } = { back: "#d8281c", ink: "#fff4e2" }): THREE.CanvasTexture {
  const width = options.wide ? 1024 : 768;
  const height = options.wide ? 256 : 384;
  return canvasTexture(width, height, (ctx) => {
    ctx.fillStyle = options.back;
    ctx.fillRect(0, 0, width, height);
    const mid = options.sub ? height * 0.44 : height * 0.5;
    const size = options.wide ? height * 0.5 : height * 0.36;
    ctx.font = `800 ${size}px ${fonts.display}`;
    ctx.textBaseline = "middle";
    const first = "ADFA";
    const second = "saos";
    const gap = size * 0.16;
    const markSize = size * 1.05;
    const firstWidth = ctx.measureText(first).width;
    ctx.font = `500 ${size}px ${fonts.display}`;
    const secondWidth = ctx.measureText(second).width;
    const total = markSize * 0.75 + gap + firstWidth + gap + secondWidth;
    let x = (width - total) / 2;
    drawMark(ctx, x + markSize * 0.34, mid, markSize, options.ink, options.leaf ?? "#4faa52");
    x += markSize * 0.75 + gap;
    ctx.fillStyle = options.ink;
    ctx.textAlign = "left";
    ctx.font = `800 ${size}px ${fonts.display}`;
    ctx.fillText(first, x, mid);
    x += firstWidth + gap;
    ctx.font = `500 ${size}px ${fonts.display}`;
    ctx.globalAlpha = 0.92;
    ctx.fillText(second, x, mid);
    ctx.globalAlpha = 1;
    if (options.sub) {
      ctx.font = `600 ${height * 0.085}px ${fonts.body}`;
      ctx.textAlign = "center";
      ctx.globalAlpha = 0.85;
      ctx.fillText(options.sub.toUpperCase().split("").join("\u200a"), width / 2, height * 0.8);
      ctx.globalAlpha = 1;
    }
  });
}

/** Papan teks sederhana. */
export function signTexture(fonts: Fonts, lines: string[], options: { back: string; ink: string; width?: number; height?: number; weight?: number } = { back: "#fff4e2", ink: "#2a1410" }): THREE.CanvasTexture {
  const width = options.width ?? 512;
  const height = options.height ?? 256;
  return canvasTexture(width, height, (ctx) => {
    ctx.fillStyle = options.back;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = options.ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const size = Math.min((height * 0.72) / lines.length, (width * 1.7) / Math.max(...lines.map((line) => line.length)));
    lines.forEach((line, index) => {
      ctx.font = `${index === 0 ? (options.weight ?? 800) : 500} ${index === 0 ? size : size * 0.7}px ${index === 0 ? fonts.display : fonts.body}`;
      ctx.fillText(line, width / 2, height / 2 + (index - (lines.length - 1) / 2) * size * 1.05);
    });
  });
}

/** Cahaya bulat lembut untuk uap, kabut air, dan pendar lampu. */
export function puffTexture(): THREE.CanvasTexture {
  return canvasTexture(128, 128, (ctx) => {
    const fill = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    fill.addColorStop(0, "rgba(255,255,255,1)");
    fill.addColorStop(0.45, "rgba(255,255,255,0.42)");
    fill.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, 128, 128);
  });
}

/** Orang-orangan sederhana: badan kapsul, kepala bulat, dan penutup kepala sesuai perannya. */
export function person(parent: THREE.Object3D, pos: V3, options: { shirt: string; hat: "caping" | "pabrik" | "koki" | "ghutra" | "hijab" | "none"; skin?: string; turn?: number; scale?: number; pants?: string; scarf?: string }): THREE.Group {
  const body = group(parent, pos, false, [0, options.turn ?? 0, 0]);
  if (options.scale) body.scale.setScalar(options.scale);
  const skin = paint(options.skin ?? "#c98f62", { rough: 0.8 });
  part(body, G.capsule(0.27, 0.5), paint(options.pants ?? "#3b3a45"), [0, 0.52, 0]);
  part(body, G.capsule(0.3, 0.42), paint(options.shirt), [0, 1.02, 0]);
  part(body, G.ball(0.23), skin, [0, 1.62, 0]);
  if (options.hat === "caping") part(body, G.cone(0.52, 0.3, 14), paint("#d9b56a", { rough: 0.9 }), [0, 1.9, 0]);
  if (options.hat === "pabrik") {
    part(body, G.dome(0.245), paint("#f6f1e6"), [0, 1.66, 0]);
    part(body, G.rbox(0.3, 0.14, 0.08, 0.03), paint("#f6f1e6"), [0, 1.52, 0.2]);
  }
  if (options.hat === "koki") part(body, G.cyl(0.24, 0.2, 0.34, 12), paint("#fbf7ee"), [0, 1.98, 0]);
  if (options.hat === "ghutra") {
    part(body, G.dome(0.26), paint("#f8f4ea"), [0, 1.64, 0]);
    part(body, G.rbox(0.5, 0.42, 0.1, 0.04), paint("#f8f4ea"), [0, 1.46, -0.2]);
    part(body, G.torus(0.2, 0.03, 16), paint("#1d1a1a"), [0, 1.82, 0], [Math.PI / 2, 0, 0]);
  }
  if (options.hat === "hijab") {
    const scarf = paint(options.scarf ?? "#c98a8a", { rough: 0.85 });
    part(body, G.ball(0.25, 20, 14), scarf, [0, 1.635, -0.06]);
    part(body, G.capsule(0.28, 0.14), scarf, [0, 1.29, -0.03]);
  }
  return body;
}

/** Pohon bulat atau pohon kerucut. */
export function tree(parent: THREE.Object3D, pos: V3, size = 1, kind: "bulat" | "cemara" | "palem" = "bulat", tint = "#3f8f4a"): void {
  const node = group(parent, pos);
  node.scale.setScalar(size);
  const trunk = paint("#7a5236", { rough: 0.9 });
  if (kind === "palem") {
    part(node, G.cyl(0.11, 0.17, 3.4, 8), paint("#8c6a48", { rough: 0.9 }), [0, 1.7, 0], [0, 0, 0.05]);
    for (let index = 0; index < 7; index += 1) {
      const angle = (index / 7) * Math.PI * 2;
      const leaf = group(node, [0, 3.4, 0], false, [0, angle, 0]);
      part(leaf, G.rbox(1.5, 0.05, 0.34, 0.02, 1), paint(tint), [0.72, -0.14, 0], [0, 0, -0.38]);
    }
    return;
  }
  part(node, G.cyl(0.12, 0.17, 1.1, 8), trunk, [0, 0.55, 0]);
  if (kind === "cemara") {
    part(node, G.cone(0.85, 1.5, 9), paint(tint), [0, 1.6, 0]);
    part(node, G.cone(0.62, 1.2, 9), paint(tint), [0, 2.4, 0]);
  } else {
    part(node, G.ico(0.95, 1), paint(tint, { flat: true }), [0, 1.8, 0], [0.3, pos[0], 0.2]);
    part(node, G.ico(0.62, 1), paint(tint, { flat: true }), [0.42, 2.45, 0.1], [0.1, pos[2], 0.5]);
  }
}

/** Banyak benda serupa yang digambar sekaligus, misalnya tomat di atas ban berjalan. */
export function herd(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, count: number, shadow = true): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.castShadow = shadow;
  mesh.receiveShadow = false;
  mesh.frustumCulled = false;
  mesh.userData.live = true;
  parent.add(mesh);
  return mesh;
}

const dummy = new THREE.Object3D();

/** Mengatur posisi satu anggota kawanan. */
export function setAt(mesh: THREE.InstancedMesh, index: number, x: number, y: number, z: number, scale: number | V3 = 1, rx = 0, ry = 0, rz = 0): void {
  dummy.position.set(x, y, z);
  dummy.rotation.set(rx, ry, rz);
  if (typeof scale === "number") dummy.scale.setScalar(scale);
  else dummy.scale.set(scale[0], scale[1], scale[2]);
  dummy.updateMatrix();
  mesh.setMatrixAt(index, dummy.matrix);
}

/** Kepulan uap: beberapa gambar bulat lembut yang naik berulang-ulang. */
export function steam(parent: THREE.Object3D, texture: THREE.Texture, count: number, tint = "#ffffff"): { tick(time: number, strength?: number): void; node: THREE.Group } {
  const node = new THREE.Group();
  node.userData.live = true;
  parent.add(node);
  const sprites = Array.from({ length: count }, () => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, color: tint, transparent: true, depthWrite: false, opacity: 0.5 }));
    node.add(sprite);
    return sprite;
  });
  return {
    node,
    tick(time, strength = 1) {
      sprites.forEach((sprite, index) => {
        const life = (time * 0.32 + index / count) % 1;
        sprite.position.set(Math.sin(index * 2.4 + life * 3) * 0.3 * life, life * 2.6, Math.cos(index * 1.7) * 0.2 * life);
        sprite.scale.setScalar(0.5 + life * 1.5);
        sprite.material.opacity = Math.sin(life * Math.PI) * 0.42 * strength;
      });
    },
  };
}
