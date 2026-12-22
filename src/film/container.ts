import * as THREE from "three";
import { G, bake, brandTexture, group, paint, part, signTexture } from "./kit.ts";
import { BOX_SIZE } from "./layout.ts";
import type { Ctx } from "./world.ts";

/**
 * Peti kemas merah ADFA Saos. Titik pangkal di tengah alas, logo besar di sisi yang menghadap
 * sumbu z positif, dan sepasang pintu di ujung x negatif.
 */
export function buildContainer(ctx: Ctx): { node: THREE.Group; setDoors(open: number): void } {
  const node = new THREE.Group();
  node.userData.live = true;
  const shell = group(node);
  const [length, height, width] = BOX_SIZE;
  const red = paint("#cf2419", { rough: 0.5 });
  const edge = paint("#a51a12", { rough: 0.55 });
  const half = length / 2;
  const side = width / 2;
  part(shell, G.box(length, 0.16, width), paint("#8a6a45", { rough: 0.9 }), [0, 0.08, 0]);
  part(shell, G.box(length, 0.1, width), red, [0, height - 0.05, 0]);
  part(shell, G.box(length, height - 0.2, 0.1), red, [0, height / 2, -side + 0.05]);
  part(shell, G.box(length, height - 0.2, 0.1), red, [0, height / 2, side - 0.05]);
  part(shell, G.box(0.1, height - 0.2, width), red, [half - 0.05, height / 2, 0]);
  for (let x = -half + 0.3; x < half; x += 0.42) {
    part(shell, G.box(0.1, height - 0.5, 0.06), edge, [x, height / 2, -side - 0.02]);
    if (Math.abs(x) > 3.72) part(shell, G.box(0.1, height - 0.5, 0.06), edge, [x, height / 2, side + 0.02]);
  }
  for (const x of [-half + 0.09, half - 0.09]) for (const z of [-side + 0.09, side - 0.09]) part(shell, G.box(0.18, height, 0.18), edge, [x, height / 2, z]);
  for (const y of [0.09, height - 0.09]) for (const z of [-side + 0.09, side - 0.09]) part(shell, G.box(length, 0.18, 0.18), edge, [0, y, z]);
  const logo = part(shell, G.plane(7.3, 1.825), paint("#ffffff", { map: brandTexture(ctx.fonts, { back: "#cf2419", ink: "#fff4e2", leaf: "#7fd17f", wide: true }), rough: 0.5 }), [0, height / 2 + 0.05, side + 0.012]);
  logo.castShadow = false;
  bake(shell);

  const doors = [1, -1].map((sign) => {
    const door = group(node, [-half, 0, sign * side], true);
    const panel = group(door);
    part(panel, G.box(0.09, height - 0.24, side - 0.03), red, [0, height / 2, (-sign * side) / 2]);
    for (const z of [0.42, 1.08]) {
      part(panel, G.cyl(0.035, 0.035, height - 0.5, 8), paint("#f3ead8", { rough: 0.5, metal: 0.4 }), [-0.08, height / 2, -sign * z]);
      part(panel, G.box(0.06, 0.08, 0.3), paint("#f3ead8", { rough: 0.5, metal: 0.4 }), [-0.1, 1.3, -sign * z]);
    }
    const plate = part(panel, G.plane(1.3, 0.62), paint("#ffffff", { map: signTexture(ctx.fonts, sign > 0 ? ["ADFU 482913 7", "22G1"] : ["ADFA SAOS", "Jakarta → Jeddah"], { back: "#cf2419", ink: "#fff4e2", width: 512, height: 244 }), rough: 0.5 }), [-0.055, height - 0.75, (-sign * side) / 2], [0, -Math.PI / 2, 0]);
    plate.castShadow = false;
    bake(panel);
    return { door, sign };
  });

  return {
    node,
    setDoors(open) {
      for (const { door, sign } of doors) door.rotation.y = sign * open * 1.95;
    },
  };
}
