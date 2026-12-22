import * as THREE from "three";
import { G, bake, brandTexture, clamp01, dice, ease, group, lerp, outCubic, paint, part, smooth, span } from "../kit.ts";
import type { V3 } from "../kit.ts";
import { CHILI_ROW_Z, LINE_Z, TOMATO_ROW_Z, crateHome, heroChiliPlants, heroTomatoPlants } from "../layout.ts";
import { beat, between } from "../timeline.ts";
import type { Ctx, Zone } from "../world.ts";

const CRATE: V3 = [1.5, 0.72, 1.05];
/** Tempat peti di bak truk, dihitung dari titik tengah truk. */
const bedSlots: V3[] = [
  [-2.55, 1.18, 0],
  [-1.0, 1.18, 0],
  [0.55, 1.18, 0],
];
/** Tempat peti mendarat di meja rol depan pabrik. */
const intake: V3[] = [
  [139.4, 1.32, LINE_Z],
  [137.8, 1.32, LINE_Z],
  [136.2, 1.32, LINE_Z],
];

function crate(parent: THREE.Object3D): THREE.Group {
  const node = group(parent, undefined, true);
  const wood = paint("#c9a06b", { rough: 0.95 });
  const dark = paint("#b08a5a", { rough: 0.95 });
  const [w, h, d] = CRATE;
  part(node, G.rbox(w, 0.06, d, 0.02, 1), dark, [0, 0.05, 0]);
  for (const level of [0.2, 0.44, 0.66]) {
    for (const side of [-1, 1]) {
      part(node, G.rbox(w, 0.15, 0.05, 0.02, 1), wood, [0, level, (side * d) / 2]);
      part(node, G.rbox(0.05, 0.15, d, 0.02, 1), wood, [(side * w) / 2, level, 0]);
    }
  }
  for (const x of [-1, 1]) for (const z of [-1, 1]) part(node, G.rbox(0.09, h, 0.09, 0.02, 1), dark, [(x * (w - 0.07)) / 2, h / 2, (z * (d - 0.07)) / 2]);
  return node;
}

type Flyer = { node: THREE.Object3D; from: THREE.Vector3; to: THREE.Vector3; at: number; spin: number };

function tomato(parent: THREE.Object3D): THREE.Group {
  const node = group(parent);
  part(node, G.ball(0.17, 18, 14), paint("#e2281c", { rough: 0.26 }), undefined, undefined, [1, 0.88, 1]);
  const green = paint("#3f8f3f", { rough: 0.7 });
  for (let index = 0; index < 5; index += 1) {
    const leaf = group(node, [0, 0.142, 0], false, [0, (index / 5) * Math.PI * 2, 0]);
    part(leaf, G.cone(0.028, 0.13, 4), green, [0.055, 0, 0], [0, 0, -1.25]);
  }
  part(node, G.cyl(0.014, 0.018, 0.08, 5), green, [0, 0.18, 0]);
  bake(node);
  return node;
}

function chili(parent: THREE.Object3D, green: boolean): THREE.Group {
  const node = group(parent);
  const body = paint(green ? "#5c9a34" : "#d3140c", { rough: 0.24 });
  const profile: [number, number][] = [[0, -0.23], [0.02, -0.19], [0.04, -0.08], [0.052, 0.06], [0.05, 0.15], [0.03, 0.2], [0, 0.2]];
  part(node, G.lathe("cabai", profile, 10), body);
  part(node, G.cyl(0.03, 0.045, 0.04, 6), paint("#3f8f3f", { rough: 0.7 }), [0, 0.21, 0]);
  part(node, G.cyl(0.01, 0.012, 0.09, 4), paint("#3f8f3f", { rough: 0.7 }), [0, 0.27, 0], [0, 0, 0.3]);
  bake(node);
  return node;
}

/** Truk pengangkut, tiga peti panen, dan buah yang dipetik lalu terbang masuk ke peti. */
export function buildTruck(ctx: Ctx): Zone {
  const root = new THREE.Group();
  const roll = dice(23);

  // ---- Truk ----
  const truck = group(root, undefined, true);
  const body = group(truck);
  const red = paint("#d8281c", { rough: 0.42 });
  const cream = paint("#fff4e2", { rough: 0.55 });
  const dark = paint("#2a2625", { rough: 0.7 });
  const glassy = paint("#1d2a33", { rough: 0.08, metal: 0.3 });
  part(body, G.rbox(7.2, 0.3, 1.8, 0.08, 1), dark, [0.1, 0.78, 0]);
  // Kabin.
  part(body, G.rbox(2.05, 2.0, 2.3, 0.28, 4), red, [2.72, 1.98, 0]);
  part(body, G.rbox(0.1, 0.86, 1.86, 0.04, 1), glassy, [3.74, 2.32, 0]);
  for (const side of [-1, 1]) {
    part(body, G.rbox(0.95, 0.7, 0.06, 0.03, 1), glassy, [2.86, 2.36, side * 1.14]);
    part(body, G.rbox(0.1, 0.34, 0.22, 0.04, 1), dark, [3.55, 2.2, side * 1.36]);
    part(body, G.ball(0.13, 10, 8), paint("#fff1c4", { glow: "#ffe9a8", glowPower: 0.9 }), [3.72, 1.32, side * 0.78]);
  }
  part(body, G.rbox(0.22, 0.34, 2.36, 0.08, 1), cream, [3.72, 1.0, 0]);
  part(body, G.rbox(1.25, 0.5, 2.1, 0.2, 3), red, [2.25, 3.18, 0]);
  // Bak muatan: lantai, dinding depan, belakang, sisi jauh, dan atap. Sisi dekat ditutup tirai.
  part(body, G.rbox(4.9, 0.16, 2.36, 0.05, 1), cream, [-1.0, 1.08, 0]);
  part(body, G.rbox(4.9, 0.14, 2.36, 0.05, 1), cream, [-1.0, 3.66, 0]);
  part(body, G.rbox(0.12, 2.56, 2.36, 0.04, 1), cream, [1.4, 2.37, 0]);
  part(body, G.rbox(0.12, 2.56, 2.36, 0.04, 1), cream, [-3.4, 2.37, 0]);
  part(body, G.rbox(4.9, 2.56, 0.1, 0.04, 1), cream, [-1.0, 2.37, -1.13]);
  for (const x of [-3.36, 1.36]) part(body, G.rbox(0.1, 2.56, 0.1, 0.03, 1), paint("#c9c2b4", { metal: 0.5, rough: 0.4 }), [x, 2.37, 1.13]);
  part(body, G.rbox(4.9, 0.22, 0.14, 0.04, 1), red, [-1.0, 1.2, 1.15]);
  bake(body);

  const curtain = part(truck, G.plane(4.62, 2.36), paint("#ffffff", { map: brandTexture(ctx.fonts, { back: "#fff4e2", ink: "#d8281c", wide: true, sub: "Segar dari kebun" }), rough: 0.6, side: THREE.DoubleSide }), [-1.0, 2.42, 1.17]);
  curtain.castShadow = true;

  const wheels: THREE.Group[] = [];
  const tire = paint("#1f1c1c", { rough: 0.9 });
  for (const x of [2.55, -1.75, -2.85]) {
    for (const side of [-1, 1]) {
      const wheel = group(truck, [x, 0.5, side * 1.02], true);
      part(wheel, G.cyl(0.5, 0.5, 0.38, 20), tire, undefined, [Math.PI / 2, 0, 0]);
      part(wheel, G.cyl(0.24, 0.24, 0.4, 12), cream, undefined, [Math.PI / 2, 0, 0]);
      for (let bolt = 0; bolt < 5; bolt += 1) part(wheel, G.box(0.06, 0.06, 0.42), dark, [Math.cos((bolt / 5) * Math.PI * 2) * 0.15, Math.sin((bolt / 5) * Math.PI * 2) * 0.15, 0]);
      bake(wheel);
      wheels.push(wheel);
    }
  }

  // ---- Peti dan buah ----
  const crates = crateHome.map(() => crate(root));
  const flyers: Flyer[] = [];
  const filler = (owner: THREE.Object3D, kind: "tomat" | "cabai") => {
    for (let index = 0; index < 9; index += 1) {
      if (kind === "tomat") part(owner, G.ball(0.16, 10, 8), paint(index % 4 === 0 ? "#ea5a1e" : "#e2281c", { rough: 0.3 }), [-0.5 + (index % 5) * 0.25, 0.3, -0.28 + Math.floor(index / 5) * 0.4 + roll() * 0.1]);
      else part(owner, G.cyl(0.045, 0.014, 0.34, 6), paint(index % 3 === 0 ? "#5c9a34" : "#d3140c", { rough: 0.28 }), [-0.5 + (index % 5) * 0.25, 0.32, -0.25 + Math.floor(index / 5) * 0.4], [Math.PI / 2, 0, roll() * 3]);
    }
  };
  filler(crates[0]!, "tomat");
  filler(crates[1]!, "cabai");
  // Peti ketiga sudah penuh sejak awal.
  for (let index = 0; index < 15; index += 1) part(crates[2]!, G.ball(0.16, 10, 8), paint(index % 5 === 0 ? "#ea5a1e" : "#e2281c", { rough: 0.3 }), [-0.54 + (index % 5) * 0.27, 0.36 + (index % 2) * 0.2, -0.3 + Math.floor(index / 5) * 0.3]);
  crates.forEach((node, index) => {
    bake(node);
    node.position.set(...crateHome[index]!);
  });
  crates[2]!.rotation.y = 0.22;

  const order: { kind: "tomat" | "cabai"; x: number; from: V3 }[] = [];
  heroTomatoPlants.forEach((x, plant) => {
    for (let index = 0; index < 3; index += 1) order.push({ kind: "tomat", x: x + index * 0.01, from: [x + [-0.3, 0.32, 0.02][index]!, [1.52, 1.18, 0.86][index]! + (plant % 2) * 0.08, TOMATO_ROW_Z + [0.36, 0.4, 0.46][index]!] });
  });
  heroChiliPlants.forEach((x) => {
    for (let index = 0; index < 3; index += 1) order.push({ kind: "cabai", x: x + index * 0.01, from: [x + [-0.26, 0.24, 0][index]!, [0.92, 0.84, 0.66][index]!, CHILI_ROW_Z + [0.3, 0.32, 0.4][index]!] });
  });
  order.sort((a, b) => a.x - b.x);
  let tomatoes = 0;
  let chilies = 0;
  order.forEach((item, index) => {
    const owner = crates[item.kind === "tomat" ? 0 : 1]!;
    const home = crateHome[item.kind === "tomat" ? 0 : 1]!;
    let node: THREE.Object3D;
    let slot: V3;
    if (item.kind === "tomat") {
      node = tomato(owner);
      slot = [-0.54 + (tomatoes % 5) * 0.27, 0.6, -0.3 + Math.floor(tomatoes / 5) * 0.3];
      tomatoes += 1;
    } else {
      node = chili(owner, chilies % 4 === 3);
      slot = [-0.45 + (chilies % 4) * 0.3, 0.52 + (chilies % 2) * 0.05, -0.28 + Math.floor(chilies / 4) * 0.28];
      chilies += 1;
    }
    flyers.push({
      node,
      from: new THREE.Vector3(item.from[0] - home[0], item.from[1] - home[1], item.from[2] - home[2]),
      to: new THREE.Vector3(...slot),
      at: (index / order.length) * 0.8,
      spin: (roll() - 0.5) * 9,
    });
  });

  const farmPos = crateHome.map((at) => new THREE.Vector3(...at));
  const onBed = new THREE.Vector3();
  const onTable = new THREE.Vector3();

  return {
    root,
    update(frame) {
      const { p, time, truck: where } = frame;
      // Truk.
      const moving = smooth(span(p, beat.drive[0], beat.drive[0] + 0.012)) * (1 - smooth(span(p, beat.drive[1] - 0.012, beat.drive[1])));
      truck.position.set(where.x, Math.sin(time * 11) * 0.012 * moving, where.z);
      truck.rotation.y = where.turn;
      const rolled = -(where.x - 9) / 0.5;
      for (const wheel of wheels) wheel.rotation.z = rolled;
      const closed = Math.min(ease(p, beat.curtain[0], beat.curtain[1]), 1 - ease(p, beat.unload[0] - 0.006, beat.unload[0] + 0.004));
      const open = Math.max(0.05, closed);
      curtain.scale.y = open;
      curtain.position.y = 3.6 - (2.36 * open) / 2;

      // Buah yang dipetik.
      const picking = between(p, beat.pick);
      for (const flyer of flyers) {
        const t = clamp01((picking - flyer.at) / 0.2);
        const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        flyer.node.position.lerpVectors(flyer.from, flyer.to, e);
        flyer.node.position.y += Math.sin(Math.PI * e) * 1.5;
        const isChili = flyer.to.y < 0.59;
        flyer.node.rotation.set(isChili ? lerp(0, Math.PI / 2, e) : 0, flyer.spin * e, isChili ? lerp(Math.PI, flyer.spin, e) : 0);
        const pop = t > 0 && t < 0.16 ? 1 + Math.sin((t / 0.16) * Math.PI) * 0.22 : 1;
        flyer.node.scale.setScalar(pop);
      }

      // Peti: dari kebun ke bak truk, ikut truk, lalu turun ke meja rol pabrik.
      const loading = between(p, beat.load);
      const unloading = between(p, beat.unload);
      const cos = Math.cos(where.turn);
      const sin = Math.sin(where.turn);
      crates.forEach((node, index) => {
        const slot = bedSlots[index]!;
        onBed.set(where.x + slot[0] * cos + slot[2] * sin, slot[1], where.z - slot[0] * sin + slot[2] * cos);
        const up = outCubic(clamp01((loading - index * 0.2) / 0.52));
        const upArc = Math.sin(Math.PI * clamp01((loading - index * 0.2) / 0.52));
        node.position.lerpVectors(farmPos[index]!, onBed, up);
        node.position.y += upArc * 2.3;
        node.rotation.y = lerp(index === 2 ? 0.22 : 0, where.turn, up);
        const down = clamp01((unloading - index * 0.22) / 0.5);
        if (down > 0) {
          const target = intake[index]!;
          onTable.set(target[0], target[1], target[2]);
          node.position.lerpVectors(onBed, onTable, outCubic(down));
          node.position.y += Math.sin(Math.PI * down) * 2.2;
          node.rotation.y = lerp(where.turn, 0, down);
        }
        // Di meja rol, peti meluncur masuk lewat pintu lalu hilang di balik dinding.
        const slide = ease(p, beat.unload[1] - 0.004 + index * 0.004, beat.unload[1] + 0.03 + index * 0.004);
        node.position.x += slide * 5.5;
        node.scale.setScalar(1 - ease(node.position.x, 140.4, 141.9));
        node.visible = node.scale.x > 0.02;
      });
    },
  };
}
