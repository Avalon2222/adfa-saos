import * as THREE from "three";
import { buildContainer } from "../container.ts";
import { G, bake, canvasTexture, clamp01, drawMark, ease, group, herd, lerp, outBounce, outCubic, paint, part, person, setAt, smooth, span } from "../kit.ts";
import { BOX_AT_FACTORY, LINE_Z } from "../layout.ts";
import { bottleShapes } from "../packs.ts";
import { beat, between } from "../timeline.ts";
import type { Ctx, Zone } from "../world.ts";

const CARTON = [1.56, 1.05, 1.2] as const;
const PALLET_X = 224.4;
const PACK_X = 216.2;
const ROLLER_Y = 1.06;

function cartonArt(ctx: Ctx): THREE.CanvasTexture {
  return canvasTexture(640, 400, (c, w, h) => {
    c.fillStyle = "#c9a06b";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#b3261e";
    drawMark(c, w * 0.16, h * 0.3, h * 0.36, "#b3261e", "#3f8f4a");
    c.textBaseline = "middle";
    c.textAlign = "left";
    c.font = `800 ${h * 0.24}px ${ctx.fonts.display}`;
    c.fillText("ADFA", w * 0.28, h * 0.3);
    const offset = c.measureText("ADFA ").width;
    c.font = `500 ${h * 0.24}px ${ctx.fonts.display}`;
    c.fillText("saos", w * 0.28 + offset, h * 0.3);
    c.fillRect(w * 0.06, h * 0.52, w * 0.88, h * 0.012);
    c.font = `700 ${h * 0.085}px ${ctx.fonts.body}`;
    c.fillText("SAUS TOMAT KLASIK  ·  24 × 340 g", w * 0.06, h * 0.63);
    c.font = `600 ${h * 0.075}px ${ctx.fonts.body}`;
    c.fillText("HALAL  ·  MADE IN INDONESIA", w * 0.06, h * 0.76);
    c.font = `700 ${h * 0.095}px ${ctx.fonts.arabic}`;
    c.direction = "rtl";
    c.textAlign = "right";
    c.fillText("صنع في إندونيسيا", w * 0.94, h * 0.88);
    c.direction = "ltr";
    // Panah "sisi ini di atas".
    c.textAlign = "left";
    for (const x of [0.82, 0.9]) {
      c.beginPath();
      c.moveTo(w * x, h * 0.1);
      c.lineTo(w * (x + 0.03), h * 0.2);
      c.lineTo(w * (x - 0.03), h * 0.2);
      c.fill();
      c.fillRect(w * (x - 0.008), h * 0.2, w * 0.016, h * 0.14);
    }
  });
}

/** Pengemasan: botol masuk karton, karton ditumpuk di palet, palet masuk peti kemas. */
export function buildPacking(ctx: Ctx): Zone {
  const root = new THREE.Group();
  const still = group(root);
  const [W, H, D] = CARTON;
  const kraft = paint("#c9a06b", { rough: 0.95 });
  const kraftDark = paint("#b98f5c", { rough: 0.95 });
  const metal = paint("#c9ced2", { rough: 0.3, metal: 0.85 });
  const dark = paint("#57504d", { rough: 0.6, metal: 0.4 });
  const red = paint("#d8281c", { rough: 0.45 });
  const art = paint("#ffffff", { map: cartonArt(ctx), rough: 0.95 });

  // Meja rol dan mesin kemas.
  for (let x = 213.1; x < 221.3; x += 0.42) part(still, G.cyl(0.09, 0.09, 1.5, 10), metal, [x, 0.96, LINE_Z], [Math.PI / 2, 0, 0]);
  for (const side of [-0.82, 0.82]) part(still, G.rbox(8.6, 0.16, 0.1, 0.03, 1), red, [217.2, 0.96, LINE_Z + side]);
  for (let x = 213.4; x < 221.4; x += 2.5) for (const side of [-0.78, 0.78]) part(still, G.cyl(0.07, 0.07, 0.9, 8), dark, [x, 0.48, LINE_Z + side]);
  for (const x of [PACK_X - 1.5, PACK_X + 1.5]) part(still, G.rbox(0.3, 5.1, 0.3, 0.06, 1), paint("#f6f1e6", { rough: 0.5 }), [x, 2.6, LINE_Z - 1.6]);
  part(still, G.rbox(3.5, 0.5, 2.3, 0.12, 2), red, [PACK_X, 5.1, LINE_Z - 0.7]);
  part(still, G.cyl(0.07, 0.07, 1.1, 8), metal, [PACK_X, 4.4, LINE_Z]);
  // Rangka penyusun palet.
  const yellow = paint("#f2c230", { rough: 0.55 });
  for (const x of [PALLET_X - 3, PALLET_X + 3]) {
    for (const z of [LINE_Z - 1.75, LINE_Z + 1.75]) part(still, G.rbox(0.16, 4.5, 0.16, 0.04, 1), yellow, [x, 2.3, z]);
    part(still, G.rbox(0.16, 0.16, 3.66, 0.04, 1), yellow, [x, 4.5, LINE_Z]);
  }
  for (const z of [LINE_Z - 1.75, LINE_Z + 1.75]) part(still, G.rbox(6.16, 0.16, 0.16, 0.04, 1), yellow, [PALLET_X, 4.5, z]);
  person(still, [219.6, 0.15, LINE_Z - 1.75], { shirt: "#f6f1e6", hat: "pabrik", pants: "#d8281c" });
  // Tumpukan palet siap kirim di belakang.
  for (const [x, z, tall] of [[226.5, -9.6, 2], [221.3, -9.8, 1], [230.6, -9.4, 2]] as const) {
    part(still, G.rbox(3.3, 0.24, 2.5, 0.03, 1), paint("#b08a5a", { rough: 0.95 }), [x, 0.27, z]);
    for (let level = 0; level < tall; level += 1) part(still, G.rbox(3.2, 1.05, 2.42, 0.04, 1), level % 2 ? kraftDark : kraft, [x, 0.92 + level * 1.07, z]);
  }
  bake(still);

  // Palet di atas kereta otomatis. Karton menjadi anaknya supaya ikut bergerak ke peti kemas.
  const pallet = group(root, [PALLET_X, 0, LINE_Z], true);
  const base = group(pallet);
  part(base, G.rbox(5.3, 0.3, 2.75, 0.12, 2), yellow, [0, 0.2, 0]);
  part(base, G.rbox(5.34, 0.1, 2.79, 0.04, 1), paint("#2a2625"), [0, 0.1, 0]);
  part(base, G.ball(0.1, 8, 6), paint("#ffb32b", { glow: "#ffb32b", glowPower: 1.6 }), [2.5, 0.4, 1.2]);
  part(base, G.rbox(5.0, 0.1, 2.6, 0.02, 1), paint("#b08a5a", { rough: 0.95 }), [0, 0.45, 0]);
  for (const z of [-1.1, 0, 1.1]) part(base, G.rbox(5.0, 0.08, 0.3, 0.02, 1), paint("#9a774b", { rough: 0.95 }), [0, 0.37, z]);
  bake(base);
  const wrapPaint = new THREE.MeshStandardMaterial({ color: "#eaf4fb", roughness: 0.08, transparent: true, opacity: 0, depthWrite: false });
  const wrap = part(pallet, G.rbox(4.92, 2.2, 2.56, 0.06, 1), wrapPaint, [0, 1.62, 0]);
  wrap.castShadow = false;
  wrap.renderOrder = 3;

  const slots: THREE.Vector3[] = [];
  for (let layer = 0; layer < 2; layer += 1) for (const x of [1.6, 0, -1.6]) for (const z of [-0.62, 0.62]) slots.push(new THREE.Vector3(x, 0.5 + layer * 1.07, z));

  // Karton pertama: terbuka, dengan empat tutup yang melipat.
  const first = group(pallet, undefined, true);
  const walls = group(first);
  part(walls, G.box(W, 0.04, D), kraftDark, [0, 0.02, 0]);
  for (const side of [-1, 1]) {
    part(walls, G.box(W, H, 0.04), kraft, [0, H / 2, (side * (D - 0.04)) / 2]);
    part(walls, G.box(0.04, H, D), kraft, [(side * (W - 0.04)) / 2, H / 2, 0]);
  }
  bake(walls);
  const face = part(first, G.plane(W - 0.12, H - 0.14), art, [0, H / 2, D / 2 + 0.006]);
  face.castShadow = false;
  const flap = (pos: [number, number, number], size: [number, number, number], shift: [number, number, number]) => {
    const hinge = group(first, pos, true);
    part(hinge, G.box(...size), kraft, shift);
    return hinge;
  };
  const shortA = flap([W / 2, H, 0], [0.5, 0.03, D - 0.06], [-0.25, 0, 0]);
  const shortB = flap([-W / 2, H, 0], [0.5, 0.03, D - 0.06], [0.25, 0, 0]);
  const longA = flap([0, H + 0.02, D / 2], [W, 0.03, D / 2], [0, 0, -D / 4]);
  const longB = flap([0, H + 0.02, -D / 2], [W, 0.03, D / 2], [0, 0, D / 4]);
  const tape = part(first, G.box(W + 0.02, 0.012, 0.17), paint("#f3ead8", { rough: 0.4 }), [0, H + 0.045, 0]);
  tape.castShadow = false;

  // Sebelas karton lain yang sudah tertutup.
  const cartons: THREE.Group[] = [first];
  for (let index = 1; index < 12; index += 1) {
    const node = group(pallet, undefined, true);
    const body = group(node);
    part(body, G.rbox(W, H + 0.04, D, 0.025, 1), index % 3 === 0 ? kraftDark : kraft, [0, (H + 0.04) / 2, 0]);
    part(body, G.box(W + 0.02, 0.012, 0.17), paint("#f3ead8", { rough: 0.4 }), [0, H + 0.045, 0]).castShadow = false;
    bake(body);
    part(node, G.plane(W - 0.12, H - 0.14), art, [0, H / 2, D / 2 + 0.006]).castShadow = false;
    cartons.push(node);
  }

  // Dua belas botol yang turun ke karton pertama, dan penjepitnya.
  const { outer, inner } = bottleShapes();
  const fills = herd(root, inner, paint("#b81d12", { rough: 0.32 }), 12, false);
  const shells = herd(root, outer, paint("#ffffff", { rough: 0.04, opacity: 0.2 }), 12);
  shells.renderOrder = 2;
  const caps = herd(root, G.cyl(0.118, 0.118, 0.09, 20), paint("#f4ede0", { rough: 0.4, metal: 0.15 }), 12, false);
  const bands = herd(root, new THREE.CylinderGeometry(0.2185, 0.2185, 0.29, 24, 1, true), paint("#d8281c", { rough: 0.55 }), 12, false);
  const grip = group(root, undefined, true);
  part(grip, G.rbox(1.6, 0.12, 1.24, 0.04, 1), metal, [0, 0, 0]);
  part(grip, G.cyl(0.09, 0.09, 2.4, 10), metal, [0, 1.25, 0]);

  const box = buildContainer(ctx);
  box.node.position.set(...BOX_AT_FACTORY);
  root.add(box.node);

  const hop = new THREE.Vector3();
  const packLocal = PACK_X - PALLET_X;
  const endLocal = 220.9 - PALLET_X;

  return {
    root,
    update(frame) {
      const { p } = frame;
      const b = between(p, beat.box);
      const stack = between(p, beat.pallet);

      // Botol dan penjepit.
      const scale = 0.8;
      const released = smooth(span(b, 0.5, 0.56));
      const sealed = b > 0.8;
      let lowest = 4;
      for (let index = 0; index < 12; index += 1) {
        const column = index % 4;
        const row = Math.floor(index / 4);
        const drop = outCubic(clamp01((b - 0.1 - column * 0.035) / 0.34));
        const y = lerp(3.5, ROLLER_Y + 0.06, drop);
        lowest = Math.min(lowest, y);
        const x = PACK_X - 0.555 + column * 0.37;
        const z = LINE_Z - 0.37 + row * 0.37;
        const s = sealed ? 0 : scale * smooth(span(b, 0.02, 0.1));
        setAt(shells, index, x, y, z, s);
        setAt(fills, index, x, y, z, s);
        setAt(caps, index, x, y + 0.945 * s, z, s);
        setAt(bands, index, x, y + 0.275 * s, z, s);
      }
      for (const mesh of [shells, fills, caps, bands]) mesh.instanceMatrix.needsUpdate = true;
      grip.position.set(PACK_X, lerp(lowest + 0.86, 4.1, released), LINE_Z);

      // Tutup karton, lalu lakban.
      const shortFold = 1 - ease(b, 0.56, 0.72);
      const longFold = 1 - ease(b, 0.68, 0.86);
      shortA.rotation.z = -2.2 * shortFold;
      shortB.rotation.z = 2.2 * shortFold;
      longA.rotation.x = 2.3 * longFold;
      longB.rotation.x = -2.3 * longFold;
      const taped = ease(b, 0.86, 0.98);
      tape.scale.x = Math.max(0.001, taped);
      tape.position.x = -(W / 2) * (1 - taped);
      tape.visible = taped > 0.01;

      // Karton berjalan di meja rol lalu melompat ke tempatnya di palet.
      cartons.forEach((node, index) => {
        const slot = slots[index]!;
        const t = clamp01((stack - index * 0.068) / 0.25);
        const startX = index === 0 ? lerp(213.7 - PALLET_X, packLocal, ease(b, 0, 0.1)) : packLocal + 0.6;
        const ride = smooth(span(t, 0, 0.4));
        const jump = clamp01((t - 0.4) / 0.6);
        hop.set(lerp(startX, endLocal, ride), ROLLER_Y, 0);
        if (jump > 0) {
          const e = outCubic(jump);
          hop.set(lerp(endLocal, slot.x, e), lerp(ROLLER_Y, slot.y, outBounce(jump)) + Math.sin(Math.PI * jump) * 1.5, lerp(0, slot.z, e));
        }
        node.position.copy(hop);
        node.visible = index === 0 || t > 0;
        if (index > 0) node.scale.setScalar(smooth(span(t, 0, 0.08)) || 0.001);
      });

      // Bungkus plastik, kereta masuk peti kemas, pintu ditutup.
      wrapPaint.opacity = ease(p, beat.wrap[0], beat.wrap[1]) * 0.3;
      wrap.visible = wrapPaint.opacity > 0.01;
      pallet.position.x = lerp(PALLET_X, BOX_AT_FACTORY[0] + 0.3, ease(p, beat.stuff[0], beat.stuff[1]));
      box.setDoors(1 - ease(p, beat.doors[0], beat.doors[1]));
    },
  };
}
