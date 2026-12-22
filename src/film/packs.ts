import * as THREE from "three";
import type { Product } from "../data/products.ts";
import { G, canvasTexture, drawMark, group, paint, part } from "./kit.ts";
import type { Fonts } from "./kit.ts";

type Profile = [number, number][];

const shapes: Record<"kaca" | "pencet" | "jar", { outer: Profile; inner: Profile; label: Profile; height: number }> = {
  kaca: {
    outer: [[0, 0], [0.19, 0], [0.21, 0.025], [0.215, 0.08], [0.215, 0.44], [0.205, 0.5], [0.17, 0.58], [0.125, 0.67], [0.1, 0.76], [0.095, 0.86], [0.108, 0.875], [0.108, 0.9]],
    inner: [[0, 0.02], [0.192, 0.03], [0.2, 0.08], [0.2, 0.44], [0.19, 0.5], [0.156, 0.58], [0.112, 0.67], [0.088, 0.76], [0.085, 0.8], [0, 0.8]],
    label: [[0.2185, 0.13], [0.2185, 0.42]],
    height: 0.99,
  },
  pencet: {
    outer: [[0, 0], [0.165, 0], [0.19, 0.03], [0.2, 0.1], [0.2, 0.36], [0.19, 0.5], [0.165, 0.6], [0.13, 0.68], [0.115, 0.72], [0.115, 0.745]],
    inner: [],
    label: [[0.2035, 0.11], [0.2035, 0.36], [0.196, 0.44]],
    height: 0.975,
  },
  jar: {
    outer: [[0, 0], [0.23, 0], [0.25, 0.025], [0.255, 0.08], [0.255, 0.36], [0.24, 0.42], [0.215, 0.45], [0.215, 0.475]],
    inner: [[0, 0.02], [0.232, 0.03], [0.24, 0.08], [0.24, 0.36], [0.226, 0.415], [0, 0.415]],
    label: [[0.2585, 0.1], [0.2585, 0.34]],
    height: 0.55,
  },
};

function fitLines(ctx: CanvasRenderingContext2D, words: string[], maxWidth: number): string[] {
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (current && ctx.measureText(next).width > maxWidth) {
      lines.push(current);
      current = word;
    } else current = next;
  }
  if (current) lines.push(current);
  return lines;
}

/** Isi label: lambang, nama produk, nama Arab, titik pedas, dan berat bersih. Digambar di kotak (x, y, w, h). */
function drawFace(ctx: CanvasRenderingContext2D, product: Product, fonts: Fonts, x: number, y: number, w: number, h: number): void {
  const { ink } = product.tone;
  const cx = x + w / 2;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const brand = h * 0.115;
  ctx.font = `800 ${brand}px ${fonts.display}`;
  const brandWidth = ctx.measureText("ADFA").width;
  drawMark(ctx, cx - brandWidth / 2 - brand * 0.42, y + h * 0.12, brand * 1.15, ink, "#58b45c");
  ctx.fillStyle = ink;
  ctx.fillText("ADFA", cx + brand * 0.3, y + h * 0.125);

  const words = product.name.id.toUpperCase().split(" ");
  let size = h * 0.24;
  let lines: string[] = [];
  for (; size > h * 0.09; size *= 0.93) {
    ctx.font = `800 ${size}px ${fonts.display}`;
    lines = fitLines(ctx, words, w * 0.94);
    if (lines.length * size * 0.98 <= h * 0.44 && lines.every((line) => ctx.measureText(line).width <= w * 0.96)) break;
  }
  const top = y + h * 0.235;
  const block = lines.length * size * 0.98;
  lines.forEach((line, index) => ctx.fillText(line, cx, top + (h * 0.44 - block) / 2 + size * 0.5 + index * size * 0.98));

  ctx.font = `700 ${h * 0.095}px ${fonts.arabic}`;
  ctx.direction = "rtl";
  let arabicSize = h * 0.095;
  while (ctx.measureText(product.arabic).width > w * 0.94 && arabicSize > h * 0.05) {
    arabicSize *= 0.92;
    ctx.font = `700 ${arabicSize}px ${fonts.arabic}`;
  }
  ctx.fillText(product.arabic, cx, y + h * 0.755);
  ctx.direction = "ltr";

  const dot = h * 0.026;
  const row = y + h * 0.905;
  ctx.font = `600 ${h * 0.066}px ${fonts.body}`;
  const net = product.net.toUpperCase();
  const netWidth = ctx.measureText(net).width;
  const dotsWidth = product.heat > 0 ? 5 * dot * 2.7 + dot * 2 : 0;
  let cursor = cx - (dotsWidth + netWidth) / 2;
  if (product.heat > 0) {
    for (let index = 0; index < 5; index += 1) {
      ctx.globalAlpha = index < product.heat ? 1 : 0.28;
      ctx.beginPath();
      ctx.arc(cursor + dot, row, dot, 0, Math.PI * 2);
      ctx.fill();
      cursor += dot * 2.7;
    }
    ctx.globalAlpha = 1;
    cursor += dot * 2;
  }
  ctx.textAlign = "left";
  ctx.fillText(net, cursor, row + h * 0.004);
  ctx.textAlign = "center";
}

/** Label yang melingkari badan kemasan. Bagian depannya ada di tengah gambar. */
function wrapLabel(product: Product, fonts: Fonts, aspect: number, detail: number): THREE.CanvasTexture {
  const width = 1024 * detail;
  const height = Math.round(width / aspect);
  return canvasTexture(width, height, (ctx) => {
    const { label, ink } = product.tone;
    ctx.fillStyle = label;
    ctx.fillRect(0, 0, width, height);
    // Garis halus di kiri kanan dan tulisan kecil di sisi belakang.
    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.9;
    ctx.fillRect(0, height * 0.045, width, height * 0.012);
    ctx.fillRect(0, height * 0.943, width, height * 0.012);
    ctx.globalAlpha = 0.7;
    ctx.font = `600 ${height * 0.07}px ${fonts.body}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const side of [0.12, 0.88]) {
      ctx.save();
      ctx.translate(width * side, height / 2);
      ctx.fillText("HALAL  ·  PRODUK INDONESIA", 0, -height * 0.16);
      ctx.fillText(`${product.sku}  ·  ${product.net}`, 0, 0);
      ctx.fillText("adfa saos", 0, height * 0.16);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    const face = width * 0.3;
    drawFace(ctx, product, fonts, (width - face) / 2, height * 0.06, face, height * 0.88);
  });
}

function flatLabel(product: Product, fonts: Fonts, detail: number): THREE.CanvasTexture {
  const width = 512 * detail;
  const height = 768 * detail;
  return canvasTexture(width, height, (ctx) => {
    ctx.fillStyle = product.tone.label;
    ctx.fillRect(0, 0, width, height);
    const shine = ctx.createLinearGradient(0, 0, width, 0);
    shine.addColorStop(0, "rgba(255,255,255,0)");
    shine.addColorStop(0.3, "rgba(255,255,255,0.13)");
    shine.addColorStop(0.5, "rgba(255,255,255,0)");
    ctx.fillStyle = shine;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = product.tone.ink;
    ctx.globalAlpha = 0.9;
    ctx.fillRect(width * 0.08, height * 0.2, width * 0.84, height * 0.006);
    ctx.fillRect(width * 0.08, height * 0.9, width * 0.84, height * 0.006);
    ctx.globalAlpha = 1;
    drawFace(ctx, product, fonts, width * 0.1, height * 0.22, width * 0.8, height * 0.68);
  });
}

function pouchGeometry(): THREE.BufferGeometry {
  const w = 0.56;
  const h = 0.84;
  const geometry = new THREE.BoxGeometry(w, h, 0.24, 10, 14, 2);
  const position = geometry.attributes.position!;
  for (let index = 0; index < position.count; index += 1) {
    const t = position.getY(index) / h + 0.5;
    const taper = t < 0.1 ? 0.8 + t * 2 : 0.05 + 0.95 * Math.pow(1 - (t - 0.1) / 0.9, 0.85);
    const narrow = t < 0.12 ? 0.93 + t * 0.58 : 1;
    position.setZ(index, position.getZ(index) * taper);
    position.setX(index, position.getX(index) * narrow);
    position.setY(index, position.getY(index) + h / 2);
  }
  geometry.computeVertexNormals();
  return geometry;
}

let pouchShape: THREE.BufferGeometry | null = null;

export type PackModel = {
  node: THREE.Group;
  /** Tinggi kemasan dalam satuan model. */
  height: number;
  /** Ujung corong tempat saus keluar. */
  tip: THREE.Vector3;
  /** Isi botol, bisa dinaikkan dari 0 sampai 1 untuk adegan pengisian. */
  fill?: THREE.Mesh;
  cap?: THREE.Object3D;
  label?: THREE.Mesh;
};

const size: Record<string, number> = { "135 ml": 0.78, "350 g": 1.12, "250 g": 1.04 };

/**
 * Membuat model kemasan sebuah produk lengkap dengan labelnya. Titik pangkal ada di tengah alas,
 * label menghadap sumbu z positif.
 */
export function buildPack(product: Product, fonts: Fonts, detail = 1): PackModel {
  const node = new THREE.Group();
  node.userData.live = true;
  const inner = group(node);
  const scale = size[product.net] ?? 1;
  inner.scale.setScalar(scale);
  const sauce = paint(product.tone.sauce, { rough: 0.32 });
  const capPaint = paint(product.tone.cap, { rough: 0.38, metal: product.tone.cap === "#d9a441" ? 0.75 : 0.15 });
  const glass = paint("#ffffff", { rough: 0.04, opacity: 0.2 });
  let tip = new THREE.Vector3(0, 1, 0);
  let fill: THREE.Mesh | undefined;
  let cap: THREE.Object3D | undefined;
  let label: THREE.Mesh | undefined;
  let height = 1;

  const wrap = (profile: Profile, key: string) => {
    const tall = profile.at(-1)![1] - profile[0]![1];
    const around = Math.PI * 2 * profile[0]![0];
    const texture = wrapLabel(product, fonts, around / tall, detail);
    const mesh = part(inner, G.lathe(`${key}-label`, profile, 40), paint("#ffffff", { map: texture, rough: 0.55 }), undefined, [0, Math.PI, 0]);
    mesh.castShadow = false;
    return mesh;
  };

  if (product.pack === "kaca" || product.pack === "jar") {
    const form = shapes[product.pack];
    fill = part(inner, G.lathe(`${product.pack}-inner`, form.inner, 28), sauce);
    fill.castShadow = false;
    const shell = part(inner, G.lathe(`${product.pack}-outer`, form.outer, 32), glass);
    shell.renderOrder = 2;
    label = wrap(form.label, product.pack);
    if (product.pack === "kaca") {
      cap = part(inner, G.cyl(0.118, 0.118, 0.09, 24), capPaint, [0, 0.945, 0]);
      tip = new THREE.Vector3(0, 0.99, 0);
    } else {
      cap = part(inner, G.cyl(0.228, 0.228, 0.075, 28), capPaint, [0, 0.5125, 0]);
      tip = new THREE.Vector3(0, 0.55, 0);
    }
    height = form.height * scale;
  } else if (product.pack === "pencet") {
    const form = shapes.pencet;
    part(inner, G.lathe("pencet-outer", form.outer, 32), paint(product.tone.sauce, { rough: 0.2 }));
    label = wrap(form.label, "pencet");
    const top = group(inner);
    part(top, G.cyl(0.128, 0.128, 0.075, 24), capPaint, [0, 0.782, 0]);
    part(top, G.cyl(0.03, 0.07, 0.13, 16), capPaint, [0, 0.884, 0]);
    part(top, G.cyl(0.022, 0.028, 0.03, 12), capPaint, [0, 0.96, 0]);
    cap = top;
    tip = new THREE.Vector3(0, 0.975, 0);
    height = form.height * scale;
  } else if (product.pack === "kaleng") {
    const steel = paint("#d7d9da", { rough: 0.28, metal: 0.9 });
    part(inner, G.cyl(0.2, 0.2, 0.52, 32), steel, [0, 0.26, 0]);
    part(inner, G.torus(0.2, 0.012, 32), steel, [0, 0.515, 0], [Math.PI / 2, 0, 0]);
    part(inner, G.torus(0.2, 0.012, 32), steel, [0, 0.008, 0], [Math.PI / 2, 0, 0]);
    part(inner, G.torus(0.045, 0.008, 16), steel, [0.07, 0.527, 0], [Math.PI / 2, 0, 0]);
    const texture = wrapLabel(product, fonts, (Math.PI * 2 * 0.2) / 0.44, detail);
    label = part(inner, G.cyl(0.2035, 0.2035, 0.44, 40, true), paint("#ffffff", { map: texture, rough: 0.5 }), [0, 0.26, 0], [0, Math.PI, 0]);
    label.castShadow = false;
    tip = new THREE.Vector3(0, 0.53, 0);
    height = 0.53;
  } else {
    pouchShape ??= pouchGeometry();
    const foil = paint(product.tone.label, { rough: 0.36, metal: 0.25 });
    const front = paint("#ffffff", { map: flatLabel(product, fonts, detail), rough: 0.36, metal: 0.2 });
    const body = new THREE.Mesh(pouchShape, [foil, foil, foil, foil, front, foil]);
    body.castShadow = true;
    inner.add(body);
    label = body;
    part(inner, G.rbox(0.56, 0.05, 0.016, 0.006, 1), foil, [0, 0.855, 0]);
    part(inner, G.cyl(0.04, 0.04, 0.08, 14), paint("#f4ede0", { rough: 0.5 }), [0.13, 0.9, 0]);
    cap = part(inner, G.cyl(0.055, 0.055, 0.055, 16), capPaint, [0.13, 0.955, 0]);
    tip = new THREE.Vector3(0.13 * scale, 0.98, 0);
    height = 0.98;
  }
  tip.multiplyScalar(scale);
  return { node, height, tip, fill, cap, label };
}

/** Botol polos tanpa label untuk lini pengisian. */
export function buildBlank(kind: "kaca" | "pencet", sauceColor: string, capColor: string): PackModel {
  const node = new THREE.Group();
  node.userData.live = true;
  const form = shapes[kind];
  const sauce = paint(sauceColor, { rough: 0.32 });
  let fill: THREE.Mesh | undefined;
  if (kind === "kaca") {
    fill = part(node, G.lathe("kaca-inner", form.inner, 28), sauce);
    fill.castShadow = false;
    part(node, G.lathe("kaca-outer", form.outer, 32), paint("#ffffff", { rough: 0.04, opacity: 0.2 })).renderOrder = 2;
  } else {
    fill = part(node, G.lathe("pencet-outer", form.outer, 32), paint(sauceColor, { rough: 0.2 }));
  }
  const cap = part(node, G.cyl(0.118, 0.118, 0.09, 24), paint(capColor, { rough: 0.4, metal: 0.15 }), [0, kind === "kaca" ? 0.945 : 0.79, 0]);
  return { node, height: form.height, tip: new THREE.Vector3(0, form.height, 0), fill, cap };
}

/** Bentuk botol kaca: kulit luar dan isinya. Dipakai untuk botol yang digambar beramai-ramai. */
export const bottleShapes = () => ({ outer: G.lathe("kaca-outer", shapes.kaca.outer, 32), inner: G.lathe("kaca-inner", shapes.kaca.inner, 28) });
