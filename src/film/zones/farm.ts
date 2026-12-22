import * as THREE from "three";
import { G, bake, brandTexture, dice, group, paint, part, person, place, signTexture, tree } from "../kit.ts";
import { CHILI_ROW_Z, TOMATO_ROW_Z, heroChiliPlants, heroTomatoPlants } from "../layout.ts";
import { ROAD_Z } from "../timeline.ts";
import type { Ctx, Zone } from "../world.ts";

const leafTones = ["#3d8a45", "#4c9c4f", "#2f7a3e", "#57a653"];

/** Tanah, jalan, bukit, dan pemandangan dari kebun sampai gerbang pabrik. */
export function buildLand(ctx: Ctx): Zone {
  const root = new THREE.Group();
  const still = group(root);
  const roll = dice(11);
  const grass = paint("#8fbd5f", { rough: 0.96 });
  part(still, G.box(440, 1, 280), grass, [70, -0.5, -72]).castShadow = false;

  // Jalan dari kebun ke pabrik.
  const asphalt = paint("#4b4644", { rough: 0.9 });
  const line = paint("#f3ead8", { rough: 0.8 });
  part(still, G.box(182, 0.08, 5.2), asphalt, [29, 0.04, ROAD_Z]).castShadow = false;
  part(still, G.box(26, 0.08, 14), asphalt, [121, 0.04, 5.2]).castShadow = false;
  for (const side of [-2.35, 2.35]) part(still, G.box(170, 0.02, 0.13), line, [25, 0.09, ROAD_Z + side]).castShadow = false;
  for (let x = -58; x < 108; x += 4) part(still, G.box(1.7, 0.02, 0.14), line, [x, 0.09, ROAD_Z]).castShadow = false;

  // Bukit dan gunung di kejauhan.
  const hillTones = ["#7fb257", "#74a850", "#8cbc62", "#6a9f4c"];
  for (let index = 0; index < 20; index += 1) {
    const radius = 20 + roll() * 26;
    part(still, G.ball(1, 22, 12), paint(hillTones[index % 4]!, { rough: 1 }), [-90 + index * 19 + roll() * 12, -radius * 0.34, -62 - roll() * 56], undefined, [radius, radius * 0.55, radius]).castShadow = false;
  }
  for (const [x, z, size] of [[-46, -215, 1], [58, -235, 1.3], [160, -220, 0.95], [236, -228, 1.1]] as const) {
    part(still, G.cyl(7, 62, 40, 28), paint("#9db3cf", { rough: 1 }), [x, 19 * size, z], undefined, size).castShadow = false;
    part(still, G.cyl(7.2, 17, 8, 28), paint("#c9d6e6", { rough: 1 }), [x, 35.2 * size, z], undefined, size).castShadow = false;
  }

  // Pepohonan.
  for (let index = 0; index < 96; index += 1) {
    const x = -52 + roll() * 180;
    const z = -6 - roll() * 44;
    const nearFarm = x > -24 && x < 20 && z > -20;
    const onPaddy = x > 32 && x < 60 && z > -29;
    if (nearFarm || onPaddy || Math.abs(x - 84) < 5) continue;
    tree(still, [x, 0, z], 0.9 + roll() * 0.9, roll() > 0.6 ? "cemara" : "bulat", leafTones[index % 4]);
  }
  for (const [x, z] of [[-27, 3], [-30, -5], [-25, -12], [-29, -18], [-24, 6.5], [22, -13], [25, -19], [19, -22], [-8, -24], [4, -25]] as const) tree(still, [x, 0, z], 1.2 + roll() * 0.6, roll() > 0.5 ? "cemara" : "bulat", leafTones[Math.floor(roll() * 4)]);
  for (const x of [34, 49, 63, 77, 93, 104]) tree(still, [x + roll() * 3, 0, 13.4 + roll() * 2.2], 0.75 + roll() * 0.3, "bulat", leafTones[Math.floor(roll() * 4)]);

  // Petak sawah.
  const paddy = ["#b5d05e", "#9cc455", "#c8d66c"];
  for (let column = 0; column < 4; column += 1) {
    for (let row = 0; row < 3; row += 1) {
      part(still, G.box(6.3, 0.12, 6.6), paint(paddy[(column + row) % 3]!, { rough: 0.9 }), [36 + column * 6.9, 0.06, -6.5 - row * 7.2]).castShadow = false;
    }
  }

  // Sungai dan jembatan.
  part(still, G.box(6.4, 0.06, 150), paint("#62b6d8", { rough: 0.18 }), [84, 0.03, -42]).castShadow = false;
  for (const side of [-2.8, 2.8]) {
    part(still, G.rbox(9.6, 0.16, 0.16, 0.05, 1), paint("#d8281c"), [84, 0.95, ROAD_Z + side]);
    for (let post = 0; post < 5; post += 1) part(still, G.rbox(0.18, 0.95, 0.18, 0.04, 1), paint("#f3ead8"), [79.6 + post * 2.2, 0.5, ROAD_Z + side]);
  }

  // Rumah warga.
  const roofs = ["#d9662b", "#c9552a", "#b9482a"];
  for (const [x, z, turn] of [[62, -3.5, 0.3], [67.5, -9, -0.2], [99, -5.5, 0.15], [104.5, -12, -0.3], [72, -16, 0.5]] as const) {
    const house = group(still, [x, 0, z], false, [0, turn, 0]);
    part(house, G.rbox(3.4, 2.3, 2.9, 0.1, 1), paint("#f6eedd"), [0, 1.15, 0]);
    part(house, G.cone(2.9, 1.5, 4), paint(roofs[Math.floor(roll() * 3)]!, { flat: true }), [0, 3.05, 0], [0, Math.PI / 4, 0]);
    part(house, G.box(0.7, 1.3, 0.06), paint("#7a5236"), [-0.6, 0.65, 1.46]);
    part(house, G.box(0.8, 0.7, 0.06), paint("#35505f", { rough: 0.3 }), [0.75, 1.3, 1.46]);
  }

  // Tiang listrik.
  for (let x = 24; x < 112; x += 15) {
    part(still, G.cyl(0.07, 0.1, 6.2, 8), paint("#6b5647"), [x, 3.1, 5.3]);
    part(still, G.box(0.1, 0.1, 1.5), paint("#6b5647"), [x, 5.7, 5.3]);
  }

  // Papan iklan menjelang pabrik.
  const board = group(still, [106.5, 0, 3.4], false, [0, 0.18, 0]);
  for (const x of [-2.6, 2.6]) part(board, G.cyl(0.13, 0.13, 4.2, 10), paint("#57504d"), [x, 2.1, -0.15]);
  part(board, G.rbox(7.8, 3.6, 0.18, 0.06, 1), paint("#f3ead8"), [0, 5.3, -0.06]);
  part(board, G.plane(7.5, 3.3), paint("#ffffff", { map: brandTexture(ctx.fonts, { back: "#d8281c", ink: "#fff4e2", sub: "Dari kebun ke meja makan" }), rough: 0.6 }), [0, 5.3, 0.04]).castShadow = false;

  bake(still);

  // Awan yang bergeser pelan.
  const clouds = group(root, undefined, true);
  const cloud = paint("#ffffff", { rough: 1, glow: "#ffffff", glowPower: 0.32 });
  for (let index = 0; index < 9; index += 1) {
    const puff = group(clouds, [-90 + index * 44 + roll() * 20, 34 + roll() * 16, -110 - roll() * 60]);
    for (let blob = 0; blob < 4; blob += 1) {
      const mesh = part(puff, G.ball(1, 12, 8), cloud, [blob * 3.4 - 5, roll() * 1.2, roll() * 2], undefined, [4.2 + roll() * 2, 2.1 + roll(), 3]);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
    }
  }
  bake(clouds);

  return {
    root,
    update(frame) {
      clouds.position.x = (frame.time * 0.5) % 44;
    },
  };
}

/** Kebun tomat dan cabai: bedengan, tanaman, petani, dan saung. */
export function buildFarm(ctx: Ctx): Zone {
  const root = new THREE.Group();
  const still = group(root);
  const roll = dice(7);
  const soil = paint("#7b4a2c", { rough: 1 });
  const stake = paint("#b08a5a", { rough: 0.9 });
  const fruit = ["#e2281c", "#e2281c", "#d92418", "#ea5a1e", "#a8c545"];

  const tomatoRows = [TOMATO_ROW_Z, -5, -8, -11, -14];
  for (const z of tomatoRows) part(still, G.rbox(35, 0.5, 1.35, 0.22, 2), soil, [-2, 0.1, z]);
  for (const z of [CHILI_ROW_Z, 3.5]) part(still, G.rbox(27, 0.44, 1.25, 0.2, 2), soil, [-4, 0.1, z]);

  // Tanaman tomat. Buah di tanaman barisan depan dipasang oleh babak petik, jadi di sini dikosongkan.
  tomatoRows.forEach((z, row) => {
    for (let x = -18.4; x < 14.8; x += 1.45) {
      const hero = row === 0 && heroTomatoPlants.some((at) => Math.abs(at - x) < 0.6);
      const px = hero ? heroTomatoPlants.reduce((best, at) => (Math.abs(at - x) < Math.abs(best - x) ? at : best)) : x + (roll() - 0.5) * 0.2;
      part(still, G.cyl(0.035, 0.04, 2, 6), stake, [px, 1.3, z]);
      const heights = [0.72, 1.12, 1.55, 1.9];
      heights.forEach((height, index) => {
        const size = 0.44 - index * 0.05 + roll() * 0.06;
        part(still, G.ico(1, 1), paint(leafTones[Math.floor(roll() * 4)]!, { rough: 0.9, flat: true }), [px + (roll() - 0.5) * 0.3, height, z + (roll() - 0.5) * 0.24], [roll() * 3, roll() * 3, roll() * 3], [size, size * 0.82, size]);
      });
      if (hero) continue;
      const count = 3 + Math.floor(roll() * 3);
      for (let index = 0; index < count; index += 1) {
        const angle = roll() * Math.PI * 2;
        const far = row > 1;
        part(still, G.ball(0.14, far ? 6 : 10, far ? 5 : 8), paint(fruit[Math.floor(roll() * fruit.length)]!, { rough: 0.35 }), [px + Math.cos(angle) * 0.34, 0.75 + roll() * 0.95, z + Math.abs(Math.sin(angle)) * 0.34 + 0.05], undefined, [1, 0.88, 1]);
      }
    }
  });

  // Tanaman cabai.
  for (const [row, z] of [CHILI_ROW_Z, 3.5].entries()) {
    for (let x = -16.6; x < 8.8; x += 1.15) {
      const hero = row === 0 && heroChiliPlants.some((at) => Math.abs(at - x) < 0.5);
      const px = hero ? heroChiliPlants.reduce((best, at) => (Math.abs(at - x) < Math.abs(best - x) ? at : best)) : x + (roll() - 0.5) * 0.2;
      part(still, G.cyl(0.03, 0.035, 0.7, 5), paint("#5d7a3a"), [px, 0.6, z]);
      for (const height of [0.7, 0.98]) {
        const size = 0.36 - (height - 0.7) * 0.3 + roll() * 0.05;
        part(still, G.ico(1, 1), paint(["#2f7a3e", "#3b8f47", "#347f3f"][Math.floor(roll() * 3)]!, { rough: 0.9, flat: true }), [px + (roll() - 0.5) * 0.2, height, z + (roll() - 0.5) * 0.2], [roll() * 3, roll() * 3, roll() * 3], [size, size * 0.8, size]);
      }
      if (hero) continue;
      for (let index = 0; index < 5; index += 1) {
        const angle = roll() * Math.PI * 2;
        part(still, G.cyl(0.045, 0.012, 0.32, 6), paint(roll() > 0.25 ? "#d3140c" : "#5c9a34", { rough: 0.3 }), [px + Math.cos(angle) * 0.3, 0.62 + roll() * 0.3, z + Math.sin(angle) * 0.3], [0.3 * Math.cos(angle), 0, 0.3 * Math.sin(angle)]);
      }
    }
  }

  // Petani.
  const farmers = group(root, undefined, true);
  const people: THREE.Group[] = [
    person(farmers, [-4.3, 0.1, -0.5], { shirt: "#2f6fa3", hat: "caping", turn: 1.2 }),
    person(farmers, [4.5, 0.1, -3.4], { shirt: "#c9552a", hat: "caping", turn: -1.9 }),
    person(farmers, [-3.4, 0.1, 2.4], { shirt: "#e9c46a", hat: "caping", turn: 0.9 }),
    person(farmers, [9.2, 0.1, -6.6], { shirt: "#6a8f4f", hat: "caping", turn: -1.2 }),
    person(farmers, [-10.5, 0.1, -9.4], { shirt: "#2f6fa3", hat: "caping", turn: 0.5 }),
  ];
  for (const [x, z] of [[-3.7, -0.1], [4, -2.9], [9.6, -6]] as const) {
    part(still, G.cyl(0.38, 0.3, 0.42, 12), paint("#c79a57", { rough: 1 }), [x, 0.31, z]);
    for (let index = 0; index < 5; index += 1) part(still, G.ball(0.13, 8, 6), paint("#e2281c", { rough: 0.35 }), [x + (roll() - 0.5) * 0.4, 0.55, z + (roll() - 0.5) * 0.4]);
  }

  // Saung.
  const hut = group(still, [-13.5, 0, -18.5], false, [0, 0.4, 0]);
  part(hut, G.rbox(4.2, 0.2, 3.2, 0.05, 1), paint("#b08a5a"), [0, 0.8, 0]);
  for (const [x, z] of [[-1.9, -1.4], [1.9, -1.4], [-1.9, 1.4], [1.9, 1.4]] as const) part(hut, G.cyl(0.08, 0.08, 3, 6), paint("#8a6a45"), [x, 1.5, z]);
  part(hut, G.cone(3.6, 1.7, 4), paint("#c9a45f", { rough: 1, flat: true }), [0, 3.75, 0], [0, Math.PI / 4, 0]);

  // Papan nama kebun.
  const sign = group(still, [-7.4, 0, 6.2], false, [0, 0.32, 0]);
  for (const x of [-1.5, 1.5]) part(sign, G.cyl(0.06, 0.06, 1.7, 6), paint("#8a6a45"), [x, 0.85, 0]);
  part(sign, G.rbox(3.7, 1.25, 0.1, 0.04, 1), paint("#f3ead8"), [0, 1.75, 0]);
  part(sign, G.plane(3.5, 1.08), paint("#ffffff", { map: signTexture(ctx.fonts, ["KEBUN MITRA ADFA", "Lembang · 1.200 mdpl"], { back: "#f3ead8", ink: "#7a0f14", width: 768, height: 240 }), rough: 0.8 }), [0, 1.75, 0.06]).castShadow = false;

  // Orang-orangan sawah.
  const scare = group(still, [10.8, 0, -9.5], false, [0, -0.4, 0]);
  part(scare, G.cyl(0.05, 0.05, 2.4, 6), paint("#8a6a45"), [0, 1.2, 0]);
  part(scare, G.cyl(0.04, 0.04, 1.7, 6), paint("#8a6a45"), [0, 1.75, 0], [0, 0, Math.PI / 2]);
  part(scare, G.rbox(0.8, 0.75, 0.3, 0.1, 1), paint("#d8281c"), [0, 1.6, 0]);
  part(scare, G.ball(0.24, 10, 8), paint("#e8d3a2"), [0, 2.25, 0]);
  part(scare, G.cone(0.5, 0.28, 12), paint("#d9b56a"), [0, 2.52, 0]);

  bake(still);
  bake(farmers);
  // Setelah digabung, kelompok petani bergerak sebagai satu kesatuan: cukup mengangguk pelan.
  void people;
  place(farmers, [0, 0, 0]);

  return {
    root,
    update(frame) {
      farmers.position.y = Math.sin(frame.time * 2.2) * 0.035;
    },
  };
}
