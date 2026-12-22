import * as THREE from "three";
import { products } from "../../data/products.ts";
import { G, bake, brandTexture, canvasTexture, clamp01, dice, ease, group, herd, outBack, outCubic, paint, part, person, setAt, signTexture, smooth, span, steam } from "../kit.ts";
import { FACTORY_FROM, FACTORY_TO, LINE_Z } from "../layout.ts";
import { bottleShapes, buildPack } from "../packs.ts";
import { beat, between } from "../timeline.ts";
import type { Ctx, Zone } from "../world.ts";

const steel = () => paint("#c9ced2", { rough: 0.3, metal: 0.85 });
const steelDark = () => paint("#8f979d", { rough: 0.4, metal: 0.8 });

/** Pabrik: sortir, cuci, giling, masak, isi botol, lalu rak dua puluh produk. */
export function buildFactory(ctx: Ctx): Zone {
  const root = new THREE.Group();
  const still = group(root);
  const roll = dice(31);
  const mid = (FACTORY_FROM + FACTORY_TO) / 2;
  const len = FACTORY_TO - FACTORY_FROM;
  const cream = paint("#f6eedd", { rough: 0.85 });
  const red = paint("#d8281c", { rough: 0.45 });
  const belt = paint("#33302f", { rough: 0.85 });
  const metal = steel();
  const dark = paint("#57504d", { rough: 0.6, metal: 0.4 });

  // ---- Bangunan ----
  part(still, G.box(136, 0.12, 46), paint("#cfc8ba", { rough: 0.95 }), [195, 0.04, -7]).castShadow = false;
  part(still, G.box(len, 0.1, 19.6), paint("#e6e0d3", { rough: 0.5 }), [mid, 0.11, -3.3]).castShadow = false;
  for (const z of [-1.7, -6.9]) part(still, G.box(len - 2, 0.02, 0.14), paint("#f2c230", { rough: 0.7 }), [mid, 0.17, z]).castShadow = false;
  part(still, G.box(len + 0.6, 10.4, 0.5), cream, [mid, 5.2, -13.3]);
  part(still, G.box(len + 0.6, 1.3, 0.06), red, [mid, 0.8, -13.02]).castShadow = false;
  for (let x = FACTORY_FROM + 6; x < FACTORY_TO - 3; x += 9) {
    if (Math.abs(x - 173) < 11 || x > 212) continue;
    part(still, G.box(3.4, 2.6, 0.08), paint("#bfe0f0", { rough: 0.2, glow: "#dff2fb", glowPower: 0.3 }), [x, 7.3, -13.02]).castShadow = false;
    part(still, G.box(0.1, 2.6, 0.1), cream, [x, 7.3, -13.0]).castShadow = false;
    part(still, G.box(3.4, 0.1, 0.1), cream, [x, 7.3, -13.0]).castShadow = false;
  }
  // Dinding ujung kiri dengan bukaan untuk meja rol.
  part(still, G.box(0.5, 10.4, 7.2), cream, [FACTORY_FROM, 5.2, -9.7]);
  part(still, G.box(0.5, 10.4, 8.6), cream, [FACTORY_FROM, 5.2, 2.25]);
  part(still, G.box(0.5, 6.9, 4.1), cream, [FACTORY_FROM, 6.95, LINE_Z]);
  part(still, G.box(0.62, 0.3, 4.5), red, [FACTORY_FROM, 3.5, LINE_Z]);
  for (const z of [LINE_Z - 2.1, LINE_Z + 2.1]) part(still, G.box(0.62, 3.5, 0.24), red, [FACTORY_FROM, 1.75, z]);
  part(still, G.box(0.5, 10.4, 19.9), cream, [FACTORY_TO, 5.2, -3.4]);
  part(still, G.box(0.06, 1.3, 8.6), red, [FACTORY_FROM - 0.28, 0.8, 2.25]).castShadow = false;
  // Atap setengah, rangka, dan tiang.
  part(still, G.box(len + 1.4, 0.3, 8.2), paint("#f3ead8"), [mid, 10.55, -9.5]);
  part(still, G.box(len + 1.4, 0.5, 0.2), red, [mid, 10.45, -5.4]);
  for (let x = FACTORY_FROM + 6.2; x < FACTORY_TO; x += 12.2) {
    part(still, G.rbox(0.3, 0.4, 19.8, 0.06, 1), dark, [x, 10.2, -3.4]);
    part(still, G.cyl(0.02, 0.02, 1.8, 5), dark, [x, 9.2, LINE_Z]);
    part(still, G.cone(0.6, 0.42, 14), dark, [x, 8.3, LINE_Z]);
    part(still, G.disc(0.5, 14), paint("#fff1c4", { glow: "#ffe9a8", glowPower: 1.4 }), [x, 8.1, LINE_Z], [Math.PI / 2, 0, 0]).castShadow = false;
  }
  part(still, G.rbox(len, 0.45, 0.35, 0.08, 1), dark, [mid, 10.2, 6.45]);
  for (const x of [FACTORY_FROM + 0.2, mid, FACTORY_TO - 0.2]) part(still, G.rbox(0.5, 10.2, 0.5, 0.1, 1), dark, [x, 5.1, 6.45]);
  part(still, G.plane(15, 3.75), paint("#ffffff", { map: brandTexture(ctx.fonts, { back: "#f6eedd", ink: "#d8281c", wide: true, sub: "Pabrik Cikarang · sejak 2009" }), rough: 0.8 }), [173, 7.2, -13.0]).castShadow = false;
  // Papan nama di dinding luar.
  part(still, G.plane(6.4, 1.6), paint("#ffffff", { map: brandTexture(ctx.fonts, { back: "#f6eedd", ink: "#d8281c", wide: true }), rough: 0.8 }), [FACTORY_FROM - 0.27, 7.2, 2.25], [0, -Math.PI / 2, 0]).castShadow = false;

  // Rak gudang di dinding belakang.
  for (let bay = 0; bay < 8; bay += 1) {
    const x = 213.2 + bay * 2.95;
    part(still, G.box(0.14, 7.4, 0.14), paint("#2f5f8a", { rough: 0.5 }), [x - 1.42, 3.8, -11.4]);
    part(still, G.box(0.14, 7.4, 0.14), paint("#2f5f8a", { rough: 0.5 }), [x - 1.42, 3.8, -12.6]);
    for (let level = 0; level < 3; level += 1) {
      part(still, G.box(2.95, 0.14, 0.1), paint("#e8792b", { rough: 0.5 }), [x, 0.3 + level * 2.4, -11.4]);
      part(still, G.box(2.9, 0.06, 1.2), dark, [x, 0.36 + level * 2.4, -12]);
      if (roll() > 0.14) part(still, G.rbox(2.3, 1.5 + roll() * 0.4, 1.05, 0.04, 1), paint(roll() > 0.3 ? "#c9a06b" : "#bf9560", { rough: 0.95 }), [x, 1.2 + level * 2.4, -12]);
    }
  }
  // Karung bahan dan drum di sudut.
  for (let index = 0; index < 5; index += 1) part(still, G.rbox(1.3, 0.42, 0.85, 0.18, 2), paint(index % 2 ? "#efe6d2" : "#e2d7bf", { rough: 1 }), [143.4 + (index % 2) * 0.2, 0.4 + index * 0.4, -11], [0, (index % 2) * 0.3, 0]);
  for (const [x, z] of [[146.2, -11.4], [147.5, -11.6], [146.9, -10.4]] as const) part(still, G.cyl(0.45, 0.45, 1.3, 16), paint("#2f5f8a", { rough: 0.45 }), [x, 0.8, z]);

  // ---- A. Meja rol penerimaan di luar ----
  for (let x = 135.5; x < 140.1; x += 0.46) part(still, G.cyl(0.1, 0.1, 1.76, 10), metal, [x, 1.2, LINE_Z], [Math.PI / 2, 0, 0]);
  for (const side of [-0.94, 0.94]) part(still, G.rbox(4.9, 0.16, 0.1, 0.03, 1), red, [137.75, 1.2, LINE_Z + side]);
  for (const x of [135.7, 139.8]) for (const side of [-0.9, 0.9]) part(still, G.cyl(0.07, 0.07, 1.1, 8), dark, [x, 0.6, LINE_Z + side]);

  // ---- B. Ban sortir ----
  part(still, G.rbox(9.8, 0.14, 1.9, 0.04, 1), metal, [145.8, 1.06, LINE_Z]);
  part(still, G.rbox(9.6, 0.2, 1.62, 0.08, 1), belt, [145.8, 1.2, LINE_Z]);
  part(still, G.rbox(9.8, 0.24, 0.08, 0.03, 1), metal, [145.8, 1.38, LINE_Z - 0.9]);
  for (let x = 141.6; x < 150.6; x += 2.8) for (const side of [-0.8, 0.8]) part(still, G.cyl(0.07, 0.07, 1, 8), dark, [x, 0.55, LINE_Z + side]);
  const coat = "#f6f1e6";
  person(still, [143.6, 0.15, LINE_Z - 1.75], { shirt: coat, hat: "pabrik", pants: "#d8281c" });
  person(still, [146.3, 0.15, LINE_Z - 1.75], { shirt: coat, hat: "pabrik", pants: "#d8281c", skin: "#b57a4f" });
  person(still, [149, 0.15, LINE_Z - 1.75], { shirt: coat, hat: "pabrik", pants: "#d8281c" });
  for (const x of [144.9, 147.6]) part(still, G.rbox(0.9, 0.7, 0.7, 0.06, 1), paint("#3f8f4a", { rough: 0.7 }), [x, 0.5, LINE_Z - 2.4]);

  // ---- C. Bak cuci ----
  part(still, G.rbox(6.2, 1.5, 2.8, 0.16, 2), metal, [154.3, 0.9, LINE_Z]);
  part(still, G.box(5.7, 0.06, 2.3), paint("#7cc8e6", { rough: 0.08, opacity: 0.86, depthWrite: true }), [154.3, 1.67, LINE_Z]).castShadow = false;
  part(still, G.cyl(0.07, 0.07, 6, 8), metal, [154.3, 3.1, LINE_Z - 0.2], [0, 0, Math.PI / 2]);
  for (const x of [151.5, 157.1]) part(still, G.cyl(0.07, 0.07, 1.5, 8), metal, [x, 2.4, LINE_Z - 0.2]);
  for (let x = 152.2; x < 156.6; x += 1.05) {
    part(still, G.cyl(0.05, 0.09, 0.2, 8), steelDark(), [x, 2.95, LINE_Z - 0.2]);
    const spray = part(still, G.cone(0.42, 1.2, 10), paint("#cfeaf7", { rough: 0.2, opacity: 0.3 }), [x, 2.25, LINE_Z - 0.2]);
    spray.castShadow = false;
  }

  // ---- D. Ban miring dan mesin giling ----
  part(still, G.rbox(5, 0.18, 1.3, 0.06, 1), belt, [159.7, 2.85, LINE_Z], [0, 0, 0.6]);
  for (const side of [-0.7, 0.7]) part(still, G.rbox(5, 0.36, 0.08, 0.03, 1), metal, [159.7, 2.9, LINE_Z + side], [0, 0, 0.6]);
  for (const [x, h] of [[158.2, 1.8], [161, 3.7]] as const) for (const side of [-0.6, 0.6]) part(still, G.cyl(0.07, 0.07, h, 8), dark, [x, h / 2 + 0.1, LINE_Z + side]);
  part(still, G.cyl(1.55, 0.6, 1.5, 22, true), paint("#c9ced2", { rough: 0.3, metal: 0.85, side: THREE.DoubleSide }), [163.2, 4.45, LINE_Z]);
  part(still, G.rbox(2.7, 2.7, 2.7, 0.22, 2), red, [163.2, 2.35, LINE_Z]);
  part(still, G.rbox(1.5, 1.1, 0.08, 0.04, 1), metal, [163.2, 2.5, LINE_Z + 1.37]);
  part(still, G.cyl(0.55, 0.55, 1.1, 18), dark, [163.2, 2.3, LINE_Z - 1.9], [Math.PI / 2, 0, 0]);
  for (const x of [-1, 1]) for (const z of [-1, 1]) part(still, G.cyl(0.1, 0.1, 1, 8), dark, [163.2 + x * 1.1, 0.55, LINE_Z + z * 1.1]);

  // ---- Pipa induk ----
  const pipe = paint("#b9c0c5", { rough: 0.28, metal: 0.9 });
  part(still, G.cyl(0.2, 0.2, 17.4, 12), pipe, [173, 6.5, -5.7], [0, 0, Math.PI / 2]);
  part(still, G.cyl(0.2, 0.2, 3.5, 12), pipe, [164.4, 4.8, -5.7]);
  part(still, G.ball(0.26, 10, 8), pipe, [164.4, 6.5, -5.7]);
  part(still, G.cyl(0.2, 0.2, 1.3, 12), pipe, [164.4, 3.1, -5.1], [Math.PI / 2, 0, 0]);

  // ---- E. Ketel masak ----
  const vents: { tick(time: number, strength?: number): void }[] = [];
  for (const [index, x] of [167.7, 172.1, 176.5].entries()) {
    const z = -5.7;
    part(still, G.cyl(1.75, 1.75, 3, 30), metal, [x, 2.7, z]);
    part(still, G.cyl(1.75, 0.5, 0.8, 30), metal, [x, 0.8, z]);
    part(still, G.dome(1.75, 30, 10), metal, [x, 4.2, z], undefined, [1, 0.55, 1]);
    part(still, G.cyl(0.42, 0.42, 0.3, 16), steelDark(), [x - 0.6, 5.1, z]);
    part(still, G.rbox(0.6, 0.7, 0.6, 0.08, 1), red, [x + 0.5, 5.35, z]);
    part(still, G.cyl(0.1, 0.1, 1.15, 8), pipe, [x + 0.5, 6, z]);
    for (const y of [1.75, 3.65]) part(still, G.torus(1.76, 0.055, 32), steelDark(), [x, y, z], [Math.PI / 2, 0, 0]);
    for (let leg = 0; leg < 3; leg += 1) part(still, G.cyl(0.1, 0.1, 1.2, 8), dark, [x + Math.cos(leg * 2.1 + 0.5) * 1.3, 0.65, z + Math.sin(leg * 2.1 + 0.5) * 1.3]);
    // Jendela intip berisi saus dan alat ukur.
    part(still, G.cyl(0.5, 0.5, 0.1, 20), steelDark(), [x - 0.25, 2.7, z + 1.72], [Math.PI / 2, 0, 0]);
    part(still, G.cyl(0.4, 0.4, 0.12, 20), paint(index === 1 ? "#c2260e" : "#b81d12", { rough: 0.12, glow: "#5a0d07", glowPower: 0.5 }), [x - 0.25, 2.7, z + 1.73], [Math.PI / 2, 0, 0]);
    part(still, G.cyl(0.2, 0.2, 0.08, 16), paint("#fbf7ee"), [x + 0.7, 3.25, z + 1.6], [Math.PI / 2, 0, 0.4]);
    // Kotak kendali.
    part(still, G.rbox(0.8, 1.2, 0.34, 0.06, 1), paint("#f6f1e6"), [x + 1.25, 1.5, -3.55]);
    part(still, G.cyl(0.05, 0.05, 0.9, 6), dark, [x + 1.25, 0.5, -3.55]);
    for (const [light, tint] of ["#58c46a", "#f2c230", "#d8281c"].entries()) part(still, G.ball(0.07, 8, 6), paint(tint, { glow: tint, glowPower: light === index ? 1.6 : 0.15 }), [x + 1.0 + light * 0.25, 1.85, -3.36]);
    const vent = steam(root, ctx.puff, 6);
    vent.node.position.set(x - 0.6, 5.3, z);
    vents.push(vent);
  }
  person(still, [170, 0.15, -3.1], { shirt: coat, hat: "pabrik", pants: "#d8281c", turn: Math.PI });

  // ---- F. Tangki penampung ----
  part(still, G.cyl(1.15, 1.15, 5, 24), metal, [180.9, 3.3, -5.9]);
  part(still, G.dome(1.15, 24, 8), metal, [180.9, 5.8, -5.9], undefined, [1, 0.5, 1]);
  for (let leg = 0; leg < 3; leg += 1) part(still, G.cyl(0.09, 0.09, 0.9, 8), dark, [180.9 + Math.cos(leg * 2.1) * 0.85, 0.55, -5.9 + Math.sin(leg * 2.1) * 0.85]);
  part(still, G.cyl(0.15, 0.15, 5.4, 10), pipe, [184, 4.9, -5], [0, 0, Math.PI / 2]);
  part(still, G.cyl(0.15, 0.15, 1.1, 10), pipe, [181.5, 4.9, -5.4], [Math.PI / 2, 0, 0]);

  // ---- G. Lini pengisian ----
  part(still, G.rbox(14.7, 0.14, 1.3, 0.04, 1), metal, [190.25, 1.08, LINE_Z]);
  part(still, G.rbox(14.5, 0.16, 1, 0.06, 1), belt, [190.25, 1.2, LINE_Z]);
  part(still, G.rbox(14.7, 0.07, 0.07, 0.02, 1), metal, [190.25, 1.75, LINE_Z - 0.5]);
  for (let x = 183.6; x < 197.6; x += 2.7) {
    for (const side of [-0.55, 0.55]) part(still, G.cyl(0.07, 0.07, 1, 8), dark, [x, 0.55, LINE_Z + side]);
    part(still, G.cyl(0.03, 0.03, 0.6, 6), metal, [x, 1.5, LINE_Z - 0.5]);
  }
  // Mesin isi.
  part(still, G.rbox(1.6, 3.9, 0.9, 0.12, 1), paint("#f6f1e6", { rough: 0.5 }), [187, 2.1, -5.5]);
  part(still, G.rbox(3.6, 1.15, 2.1, 0.22, 2), red, [187, 3.45, -4.35]);
  part(still, G.plane(2.4, 0.6), paint("#ffffff", { map: brandTexture(ctx.fonts, { back: "#d8281c", ink: "#fff4e2", wide: true }), rough: 0.5 }), [187, 3.45, -3.29]).castShadow = false;
  const nozzles = [185.9, 186.63, 187.37, 188.1];
  for (const x of nozzles) {
    part(still, G.cyl(0.1, 0.1, 0.3, 10), metal, [x, 2.75, LINE_Z]);
    part(still, G.cyl(0.05, 0.07, 0.34, 10), steelDark(), [x, 2.44, LINE_Z]);
  }
  // Mesin tutup.
  part(still, G.rbox(1.1, 3.6, 0.8, 0.1, 1), paint("#f6f1e6", { rough: 0.5 }), [190.7, 1.95, -5.4]);
  part(still, G.rbox(1.2, 0.8, 1.9, 0.16, 2), red, [190.7, 3.4, -4.45]);
  // Mesin label.
  part(still, G.rbox(1.6, 1.5, 0.9, 0.1, 1), paint("#f6f1e6", { rough: 0.5 }), [193.9, 0.95, -5.2]);
  part(still, G.cyl(0.36, 0.36, 0.9, 18), red, [194.75, 2.25, -5.25]);
  part(still, G.cyl(0.06, 0.06, 1.2, 8), dark, [194.75, 2.2, -5.25]);
  person(still, [196.2, 0.15, LINE_Z - 1.75], { shirt: coat, hat: "pabrik", pants: "#d8281c", skin: "#b57a4f" });

  // ---- H. Rak dua puluh produk ----
  const SHOW = 205;
  const green = paint("#1e5b3c", { rough: 0.7 });
  part(still, G.rbox(13.6, 8.4, 0.4, 0.16, 2), green, [SHOW, 4.5, -6.1]);
  part(still, G.rbox(14.1, 0.32, 0.6, 0.1, 1), paint("#fff4e2"), [SHOW, 8.85, -6.1]);
  part(still, G.rbox(12.9, 1.3, 1.5, 0.1, 2), paint("#fff4e2", { rough: 0.6 }), [SHOW, 0.8, -3.2]);
  part(still, G.rbox(12.9, 3.3, 1.5, 0.1, 2), paint("#fff4e2", { rough: 0.6 }), [SHOW, 1.8, -4.8]);
  for (const [y, z] of [[1.3, -2.44], [3.3, -4.04]] as const) part(still, G.rbox(12.92, 0.16, 0.05, 0.02, 1), red, [SHOW, y, z]);
  part(still, G.plane(7.4, 1.48), paint("#ffffff", { map: signTexture(ctx.fonts, ["20 PRODUK", "10 saus tomat · 10 sambal"], { back: "#1e5b3c", ink: "#fff4e2", width: 1024, height: 205 }), rough: 0.8 }), [SHOW, 7.55, -5.88]).castShadow = false;

  bake(still);

  // ---- Bagian yang bergerak ----
  // Pintu gulung.
  const door = part(root, G.box(0.14, 3.4, 4), paint("#b9bcbf", { rough: 0.4, metal: 0.6 }), [FACTORY_FROM - 0.1, 1.7, LINE_Z]);

  // Tomat dan cabai di ban sortir, bak cuci, dan ban miring.
  const tomato = paint("#e2281c", { rough: 0.28 });
  const chili = paint("#d3140c", { rough: 0.28 });
  const sortTomato = herd(root, G.ball(0.17, 12, 9), tomato, 24);
  const sortChili = herd(root, G.cyl(0.05, 0.016, 0.36, 6), chili, 16);
  const washTomato = herd(root, G.ball(0.17, 12, 9), tomato, 14);
  const bubbles = herd(root, G.ball(0.06, 6, 5), paint("#ffffff", { rough: 0.2, opacity: 0.8 }), 18, false);
  const liftTomato = herd(root, G.ball(0.17, 12, 9), tomato, 7);
  const spots = Array.from({ length: 24 }, () => [roll(), roll(), roll()] as const);

  // Botol di lini pengisian.
  const COUNT = 13;
  const { outer: shellGeo, inner: fillGeo } = bottleShapes();
  const fills = herd(root, fillGeo, paint("#b81d12", { rough: 0.32 }), COUNT, false);
  const shells = herd(root, shellGeo, paint("#ffffff", { rough: 0.04, opacity: 0.2 }), COUNT);
  shells.renderOrder = 2;
  const caps = herd(root, G.cyl(0.118, 0.118, 0.09, 20), paint("#f4ede0", { rough: 0.4, metal: 0.15 }), COUNT, false);
  const bandTexture = canvasTexture(256, 64, (ctx2d, w, h) => {
    ctx2d.fillStyle = "#d8281c";
    ctx2d.fillRect(0, 0, w, h);
    ctx2d.fillStyle = "#fff4e2";
    ctx2d.fillRect(0, 3, w, 2);
    ctx2d.fillRect(0, h - 5, w, 2);
    ctx2d.font = `800 26px ${ctx.fonts.display}`;
    ctx2d.textAlign = "center";
    ctx2d.textBaseline = "middle";
    ctx2d.fillText("ADFA", w * 0.5, h * 0.52);
  });
  const bands = herd(root, new THREE.CylinderGeometry(0.2185, 0.2185, 0.29, 28, 1, true), paint("#ffffff", { map: bandTexture, rough: 0.55 }), COUNT, false);
  const drips = nozzles.map((x) => {
    const drip = part(root, G.cyl(0.028, 0.028, 0.62, 6), paint("#b81d12", { rough: 0.2 }), [x, 2.0, LINE_Z]);
    drip.castShadow = false;
    return drip;
  });
  const press = part(root, G.cyl(0.17, 0.17, 0.7, 14), steel(), [190.7, 2.8, LINE_Z]);
  const drum = part(root, G.cyl(0.5, 0.5, 1.0, 20), paint("#fff4e2", { rough: 0.5 }), [193.9, 2.25, -4.74]);
  part(drum, G.cyl(0.505, 0.505, 0.3, 20, true), paint("#d8281c", { rough: 0.5 }));

  // Dua puluh kemasan di rak.
  const tomat = products.filter((item) => item.family === "tomat");
  const sambal = products.filter((item) => item.family === "sambal");
  const stars = [...tomat, ...sambal].map((product, index) => {
    const column = index % 10;
    const back = index < 10;
    const model = buildPack(product, ctx.fonts);
    const base = new THREE.Vector3(SHOW - 5.3 + column * 1.178, back ? 3.45 : 1.45, back ? -4.8 : -3.2);
    model.node.position.copy(base);
    root.add(model.node);
    return { model, base, at: column * 0.078 + (back ? 0 : 0.035), seed: roll() * 6 };
  });

  return {
    root,
    update(frame) {
      const { p, time } = frame;
      // Pintu gulung naik saat peti datang.
      const opened = ease(p, beat.unload[0] - 0.012, beat.unload[0] + 0.004);
      const tall = Math.max(0.06, 1 - opened);
      door.scale.y = tall;
      door.position.y = 3.4 - (3.4 * tall) / 2;

      const flow = time * 0.5 + p * 230;
      // Ban sortir.
      for (let index = 0; index < 24; index += 1) {
        const x = 141.3 + ((index * 0.4 + spots[index]![0] * 0.2 + flow * 0.9) % 9.2);
        setAt(sortTomato, index, x, 1.47, LINE_Z - 0.6 + spots[index]![1] * 1.2, index % 6 === 0 ? 0.86 : 1, 0, 0, -x * 2);
      }
      for (let index = 0; index < 16; index += 1) {
        const x = 141.3 + ((index * 0.575 + 0.2 + flow * 0.9) % 9.2);
        setAt(sortChili, index, x, 1.36, LINE_Z - 0.6 + spots[index]![2] * 1.2, 1, Math.PI / 2, 0, spots[index]![0] * 6);
      }
      sortTomato.instanceMatrix.needsUpdate = true;
      sortChili.instanceMatrix.needsUpdate = true;
      // Bak cuci.
      for (let index = 0; index < 14; index += 1) {
        const x = 151.8 + ((index * 0.4 + flow * 0.5) % 5.2);
        setAt(washTomato, index, x, 1.68 + Math.sin(time * 3 + index * 1.7) * 0.05, LINE_Z - 0.8 + spots[index]![1] * 1.6, 1, time + index, 0, index);
      }
      for (let index = 0; index < 18; index += 1) {
        const life = (time * 0.9 + spots[index]![0]) % 1;
        setAt(bubbles, index, 151.9 + spots[index]![1] * 4.9, 1.72 + life * 0.25, LINE_Z - 0.95 + spots[index]![2] * 1.9, (1 - life) * (0.6 + spots[index]![0]));
      }
      washTomato.instanceMatrix.needsUpdate = true;
      bubbles.instanceMatrix.needsUpdate = true;
      // Ban miring menuju mesin giling.
      for (let index = 0; index < 7; index += 1) {
        const t = ((index / 7 + flow * 0.12) % 1);
        setAt(liftTomato, index, 157.8 + t * 4.1, 1.72 + t * 2.75, LINE_Z - 0.3 + spots[index]![1] * 0.6, 1, 0, 0, -t * 20);
      }
      liftTomato.instanceMatrix.needsUpdate = true;
      for (const [index, vent] of vents.entries()) vent.tick(time + index * 0.37);

      // Botol: masuk kosong, diisi, ditutup, diberi label.
      const move = flow * 1.05;
      let pressed = 0;
      const filling = [0, 0, 0, 0];
      for (let index = 0; index < COUNT; index += 1) {
        const along = (index * 1.115 + move) % 14.5;
        const x = 183 + along;
        const edge = Math.min(smooth(span(along, 0, 0.5)), 1 - smooth(span(along, 14, 14.5)));
        const level = smooth(span(x, 185.7, 188.5));
        const y = 1.28;
        const s = 0.95 * edge;
        setAt(shells, index, x, y, LINE_Z, s);
        setAt(fills, index, x, y, LINE_Z, [s, Math.max(0.001, s * level), s]);
        const capped = x > 190.7 ? 1 : 0;
        setAt(caps, index, x, y + 0.945 * s, LINE_Z, s * capped);
        const labelled = smooth(span(x, 193.5, 194.1));
        setAt(bands, index, x, y + 0.275 * s, LINE_Z, [s * labelled, s, s * labelled], 0, -x * 3, 0);
        pressed = Math.max(pressed, 1 - clamp01(Math.abs(x - 190.7) / 0.4));
        nozzles.forEach((nozzle, slot) => {
          if (Math.abs(x - nozzle) < 0.36 && level < 0.98) filling[slot] = 1;
        });
      }
      for (const mesh of [shells, fills, caps, bands]) mesh.instanceMatrix.needsUpdate = true;
      drips.forEach((drip, slot) => {
        drip.visible = filling[slot]! > 0;
      });
      press.position.y = 2.95 - pressed * 0.32;
      drum.rotation.y = -move * 2;

      // Dua puluh produk muncul satu per satu.
      const show = between(p, beat.show);
      for (const star of stars) {
        const t = clamp01((show - star.at) / 0.17);
        const node = star.model.node;
        node.visible = t > 0;
        const grow = t <= 0 ? 0 : outBack(t);
        node.scale.setScalar(1.85 * Math.max(0.001, grow));
        node.position.set(star.base.x, star.base.y + (1 - outCubic(t)) * 1.6, star.base.z);
        node.rotation.y = (1 - outCubic(t)) * -5 + Math.sin(time * 0.9 + star.seed) * 0.1 * (t >= 1 ? 1 : 0);
      }
    },
  };
}
