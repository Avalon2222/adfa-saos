import * as THREE from "three";
import { G, bake, canvasTexture, dice, group, paint, part, tree } from "../kit.ts";
import type { V3 } from "../kit.ts";
import { BOX_SIZE, HOUSE, SHORE_Y } from "../layout.ts";
import { SHIP_TO } from "../timeline.ts";
import type { Ctx, Zone } from "../world.ts";
import { crane } from "./port.ts";

const stone = ["#f6efe0", "#efe3cb", "#f9f4ea", "#ead9bb"];
const wood = ["#7a4a2b", "#5e3a22", "#2f7d7a", "#8a5a34"];
const boxTones = ["#1f7f95", "#e8dcc0", "#e8792b", "#2f4f7a", "#3f8f4a", "#8f979d"];
/** Tinggi semburan air mancur. */
const JET = 24;

/** Jendela gedung tinggi: sebagian menyala, sebagian gelap. */
function towerTextures(): { wall: THREE.CanvasTexture; light: THREE.CanvasTexture } {
  const roll = dice(97);
  const cells: boolean[] = Array.from({ length: 8 * 20 }, () => roll() < 0.26);
  const draw = (lit: boolean) =>
    canvasTexture(64, 160, (c, w, h) => {
      c.fillStyle = lit ? "#000000" : "#56658a";
      c.fillRect(0, 0, w, h);
      for (let row = 0; row < 20; row += 1) {
        for (let column = 0; column < 8; column += 1) {
          const on = cells[row * 8 + column]!;
          c.fillStyle = lit ? (on ? "#ffd89a" : "#000000") : on ? "#d9c7a4" : "#46557a";
          c.fillRect(column * 8 + 3, row * 8 + 2, 3, 4);
        }
      }
    });
  return { wall: draw(false), light: draw(true) };
}

/** Kota pelabuhan Jeddah saat senja: dermaga, corniche, rumah Al-Balad, masjid, dan air mancur. */
export function buildCoast(ctx: Ctx): Zone {
  const root = new THREE.Group();
  // Angka letak di bawah ini dihitung dari titik acuan kota, supaya kota bisa digeser utuh.
  const shift = HOUSE.left - 461;
  const city = group(root, [shift, 0, 0]);
  const still = group(city);
  const berth = SHIP_TO - shift;
  const roll = dice(67);
  const top = SHORE_Y;

  // Bahan yang menyala saat lampu kota hidup.
  const windowGlow = new THREE.MeshStandardMaterial({ color: "#3a3f4c", emissive: "#ffc26b", emissiveIntensity: 0, roughness: 0.6 });
  const lampGlow = new THREE.MeshStandardMaterial({ color: "#fff1d0", emissive: "#ffd08a", emissiveIntensity: 0, roughness: 0.5 });
  const greenGlow = new THREE.MeshStandardMaterial({ color: "#d9f2e6", emissive: "#6dffc4", emissiveIntensity: 0, roughness: 0.5 });
  const towers = towerTextures();
  const towerPaint = new THREE.MeshStandardMaterial({ color: "#ffffff", map: towers.wall, emissive: "#ffffff", emissiveMap: towers.light, emissiveIntensity: 0, roughness: 0.7 });
  const dark = paint("#2c3440", { rough: 0.5 });

  // Daratan dan tepi laut.
  part(still, G.box(300, 3.4, 220), paint("#e2cfa6", { rough: 1 }), [498, top - 1.7, -112]).castShadow = false;
  part(still, G.box(300, 1.5, 0.4), paint("#c9b48a", { rough: 0.95 }), [498, top - 0.75, -1.9]).castShadow = false;
  part(still, G.box(112, 0.06, 5.4), paint("#f3ead6", { rough: 0.9 }), [515, top + 0.03, -4.7]).castShadow = false;
  part(still, G.box(298, 0.05, 3.2), paint("#4b4a52", { rough: 0.95 }), [498, top + 0.025, -28.6]).castShadow = false;
  for (let x = 352; x < 646; x += 4.2) part(still, G.box(1.8, 0.06, 0.14), paint("#f3ead6"), [x, top + 0.03, -28.6]).castShadow = false;

  // Pagar corniche di kanan rumah makan.
  const white = paint("#fbf8f0", { rough: 0.8 });
  for (let x = 482; x < 566; x += 1.6) part(still, G.box(0.16, 0.8, 0.16), white, [x, top + 0.4, -2.25]);
  part(still, G.box(85, 0.12, 0.24), white, [524, top + 0.84, -2.25]);

  // Dermaga peti kemas di kiri, tempat kapal bersandar.
  part(still, G.box(108, 0.08, 24), paint("#bdb7aa", { rough: 0.95 }), [404, top + 0.04, -14]).castShadow = false;
  part(still, G.box(108, 0.04, 0.3), paint("#f2c230"), [404, top + 0.09, -2.6]).castShadow = false;
  for (let x = 352; x < 458; x += 5.5) part(still, G.cyl(0.5, 0.5, 0.5, 14), paint("#1f1c1c", { rough: 0.9 }), [x, 0.6, -1.9], [Math.PI / 2, 0, 0]);
  for (const offset of [-36, 2.4]) crane(still, [berth + offset, top, -2], "#b3261e");
  const [length, height, width] = BOX_SIZE;
  for (let row = 0; row < 2; row += 1) {
    for (let column = 0; column < 9; column += 1) {
      const tiers = 1 + Math.floor(roll() * 3);
      for (let tier = 0; tier < tiers; tier += 1) {
        part(still, G.rbox(length, height - 0.06, width - 0.06, 0.05, 1), paint(boxTones[Math.floor(roll() * boxTones.length)]!, { rough: 0.6 }), [372 + column * 9.4, top + height / 2 + tier * height, -17 - row * 4.2]);
      }
    }
  }
  // Gudang pelabuhan dengan papan nama dua bahasa.
  part(still, G.rbox(34, 8, 12, 0.2, 1), paint("#f6eedd", { rough: 0.8 }), [428, top + 4, -40]);
  part(still, G.rbox(35, 0.6, 13, 0.1, 1), paint("#1e5b3c"), [428, top + 8.2, -40]);
  const portSign = canvasTexture(1024, 220, (c, w, h) => {
    c.fillStyle = "#f6eedd";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#1e5b3c";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.direction = "rtl";
    c.font = `700 92px ${ctx.fonts.arabic}`;
    c.fillText("ميناء جدة الإسلامي", w / 2, 74);
    c.direction = "ltr";
    c.font = `700 50px ${ctx.fonts.display}`;
    c.fillText("JEDDAH ISLAMIC PORT", w / 2, 166);
  });
  part(still, G.plane(18, 3.87), paint("#ffffff", { map: portSign, rough: 0.8 }), [428, top + 5, -33.9]).castShadow = false;

  // Rumah-rumah bergaya Al-Balad: dinding batu karang putih dan jendela kayu menonjol (rawasyin).
  const house = (at: V3, w: number, d: number, h: number) => {
    const node = group(still, at);
    part(node, G.box(w, h, d), paint(stone[Math.floor(roll() * stone.length)]!, { rough: 0.92 }), [0, h / 2, 0]);
    part(node, G.box(w + 0.3, 0.4, d + 0.3), white, [0, h + 0.2, 0]);
    const tone = paint(wood[Math.floor(roll() * wood.length)]!, { rough: 0.8 });
    const floors = Math.max(1, Math.floor((h - 0.6) / 3.1));
    const bays = Math.max(1, Math.floor(w / 2.7));
    for (let floor = 0; floor < floors; floor += 1) {
      for (let bay = 0; bay < bays; bay += 1) {
        const x = (bay - (bays - 1) / 2) * (w / bays);
        const y = 1.95 + floor * 3.1;
        const face = d / 2;
        if (floor === 0 && bay === Math.floor(bays / 2)) {
          part(node, G.box(1.2, 2.2, 0.12), tone, [x, 1.1, face + 0.03]);
          part(node, G.cyl(0.6, 0.6, 0.12, 16), tone, [x, 2.2, face + 0.03], [Math.PI / 2, 0, 0]);
          continue;
        }
        const glass = roll() < 0.6 ? windowGlow : dark;
        if (floor > 0 && roll() < 0.7) {
          part(node, G.box(1.5, 2, 0.5), tone, [x, y, face + 0.25]);
          part(node, G.box(1.72, 0.12, 0.64), tone, [x, y + 1.06, face + 0.3]);
          part(node, G.box(1.6, 0.18, 0.56), tone, [x, y - 1.08, face + 0.27]);
          part(node, G.plane(1.1, 1.3), glass, [x, y + 0.05, face + 0.506]).castShadow = false;
          for (const bar of [-0.28, 0, 0.28]) part(node, G.box(0.05, 1.3, 0.02), tone, [x + bar, y + 0.05, face + 0.512]).castShadow = false;
        } else {
          part(node, G.plane(0.9, 1.5), glass, [x, y, face + 0.012]).castShadow = false;
          for (const sign of [-1, 1]) part(node, G.box(0.42, 1.5, 0.06), paint("#2f7d7a", { rough: 0.8 }), [x + sign * 0.68, y, face + 0.03]);
        }
      }
    }
  };
  let cursor = 483.5;
  while (cursor < 560) {
    const w = 5.5 + roll() * 4.5;
    house([cursor + w / 2, top, -12 - roll() * 2.5], w, 7 + roll() * 3, 7 + Math.floor(roll() * 3) * 3.1);
    cursor += w + 0.8 + roll() * 1.6;
  }
  cursor = 462;
  while (cursor < 580) {
    const w = 6 + roll() * 5;
    house([cursor + w / 2, top, -36 - roll() * 4], w, 8, 10 + Math.floor(roll() * 3) * 3.1);
    cursor += w + 1 + roll() * 2;
  }

  // Masjid dengan kubah dan menara.
  const mosque = group(still, [506, top, -24]);
  part(mosque, G.box(11, 6.4, 9), paint("#fbf8f0", { rough: 0.9 }), [0, 3.2, 0]);
  part(mosque, G.box(11.4, 0.4, 9.4), white, [0, 6.6, 0]);
  part(mosque, G.cyl(3.5, 3.5, 1.2, 24), white, [0, 7.3, 0]);
  part(mosque, G.dome(3.4, 28, 12), paint("#3aa6a0", { rough: 0.45, metal: 0.2 }), [0, 7.9, 0], undefined, [1, 1.12, 1]);
  part(mosque, G.cyl(0.05, 0.05, 1.2, 6), paint("#d9a441", { metal: 0.8, rough: 0.3 }), [0, 12.2, 0]);
  for (const x of [-3.6, 0, 3.6]) {
    part(mosque, G.box(1.5, 2.6, 0.1), dark, [x, 2.2, 4.52]).castShadow = false;
    part(mosque, G.cyl(0.75, 0.75, 0.1, 18), dark, [x, 3.5, 4.52], [Math.PI / 2, 0, 0]).castShadow = false;
    part(mosque, G.box(1.1, 2.2, 0.1), windowGlow, [x, 2.2, 4.54]).castShadow = false;
  }
  const minaret = group(mosque, [7.4, 0, 2.5]);
  part(minaret, G.box(2.2, 5, 2.2), paint("#fbf8f0", { rough: 0.9 }), [0, 2.5, 0]);
  part(minaret, G.cyl(0.78, 0.9, 12, 14), paint("#fbf8f0", { rough: 0.9 }), [0, 11, 0]);
  part(minaret, G.cyl(1.25, 1.05, 0.4, 16), white, [0, 14.4, 0]);
  part(minaret, G.cyl(1.2, 1.2, 0.12, 16), greenGlow, [0, 14.1, 0]).castShadow = false;
  part(minaret, G.cyl(0.55, 0.62, 3.4, 12), paint("#fbf8f0", { rough: 0.9 }), [0, 18.6, 0]);
  part(minaret, G.cyl(0.9, 0.75, 0.3, 14), white, [0, 17.1, 0]);
  part(minaret, G.cone(0.66, 2.2, 12), paint("#3aa6a0", { rough: 0.45, metal: 0.2 }), [0, 21.4, 0]);
  part(minaret, G.ball(0.14, 8, 6), paint("#d9a441", { metal: 0.8, rough: 0.3 }), [0, 22.6, 0]);

  // Pohon kurma, lampu jalan, dan bangku di sepanjang corniche.
  const halos: THREE.Sprite[] = [];
  const halo = (at: V3, size: number, tint = "#ffcf8a") => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctx.puff, color: tint, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    sprite.position.set(at[0], at[1], at[2]);
    sprite.scale.setScalar(size);
    sprite.userData.live = true;
    city.add(sprite);
    halos.push(sprite);
  };
  for (let x = 484; x < 566; x += 7) {
    tree(still, [x + 2.2, top, -6.6], 1.25 + roll() * 0.4, "palem", "#3f8f4a");
    if (Math.round(x / 7) % 2 === 0) {
      part(still, G.cyl(0.06, 0.09, 4.2, 8), paint("#3b3a45", { metal: 0.4, rough: 0.5 }), [x, top + 2.1, -3.1]);
      part(still, G.rbox(0.5, 0.1, 0.5, 0.04, 1), paint("#3b3a45"), [x, top + 4.25, -3.1]);
      part(still, G.ball(0.2, 10, 8), lampGlow, [x, top + 4, -3.1]).castShadow = false;
      if (x < 530) halo([x, top + 4, -3.1], 3.4);
    } else {
      part(still, G.rbox(1.7, 0.1, 0.5, 0.04, 1), paint("#8a5a34"), [x, top + 0.48, -3]);
      for (const side of [-0.7, 0.7]) part(still, G.box(0.1, 0.48, 0.44), white, [x + side, top + 0.24, -3]);
    }
  }
  for (let x = 340; x < 460; x += 22) {
    part(still, G.cyl(0.14, 0.2, 15, 8), paint("#8f979d", { metal: 0.6, rough: 0.4 }), [x, top + 7.5, -27]);
    part(still, G.rbox(2.4, 0.3, 0.7, 0.08, 1), lampGlow, [x, top + 15, -27]).castShadow = false;
    if (x > 400) halo([x, top + 15, -27], 9);
  }
  for (const x of [470, 492, 520, 548]) tree(still, [x, top, -30.8], 1.7, "palem", "#3f8f4a");

  // Gedung tinggi kota di kejauhan.
  for (let index = 0; index < 30; index += 1) {
    const tall = 18 + roll() * 38;
    const mesh = part(still, G.box(7 + roll() * 6, tall, 7 + roll() * 5), towerPaint, [356 + index * 9.4 + roll() * 4, top + tall / 2, -84 - roll() * 56]);
    mesh.castShadow = false;
  }

  // Mobil yang parkir di tepi jalan.
  for (const [x, tone] of [[486, "#f6f1e6"], [497, "#b3261e"], [514, "#f6f1e6"], [455, "#2f4f7a"]] as const) {
    const car = group(still, [x, top, -27.3]);
    part(car, G.rbox(3, 0.7, 1.4, 0.2, 2), paint(tone, { rough: 0.35, metal: 0.3 }), [0, 0.62, 0]);
    part(car, G.rbox(1.7, 0.6, 1.26, 0.2, 2), paint("#1d2a33", { rough: 0.15, metal: 0.3 }), [-0.15, 1.2, 0]);
    for (const wx of [-0.95, 0.95]) for (const wz of [-0.68, 0.68]) part(car, G.cyl(0.3, 0.3, 0.2, 14), paint("#1f1c1c", { rough: 0.9 }), [wx, 0.3, wz], [Math.PI / 2, 0, 0]);
  }

  // Perahu layar tradisional yang berlabuh.
  for (const [x, z, turn] of [[497, 9, 0.2], [517, 15, -0.5]] as const) {
    const boat = group(still, [x, 0, z], false, [0, turn, 0]);
    part(boat, G.ball(1, 16, 10), paint("#6b4226", { rough: 0.8 }), [0, 0.3, 0], undefined, [3.6, 0.95, 1.05]);
    part(boat, G.box(4.6, 0.08, 1.5), paint("#b98c5a", { rough: 0.9 }), [0, 0.98, 0]);
    part(boat, G.cyl(0.07, 0.09, 5.4, 8), paint("#5e3a22"), [0.3, 3.6, 0], [0, 0, -0.08]);
    const sail = new THREE.Shape();
    sail.moveTo(-2.4, 0);
    sail.lineTo(2.2, 0.5);
    sail.lineTo(0.6, 4.3);
    sail.closePath();
    part(boat, new THREE.ShapeGeometry(sail), paint("#f6eedd", { rough: 0.9, side: THREE.DoubleSide }), [0.1, 1.9, 0.08]);
  }
  bake(still);

  // Air Mancur Raja Fahd di lepas pantai.
  const jet = group(city, [487, 0, 9], true);
  const spray = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#fff1d6", emissiveIntensity: 0.2, transparent: true, opacity: 0.6, roughness: 0.6, depthWrite: false });
  const column = new THREE.Mesh(G.cyl(0.22, 0.8, JET, 12, true), spray);
  column.position.y = JET / 2;
  jet.add(column);
  const plumes = Array.from({ length: 9 }, () => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctx.puff, color: "#ffffff", transparent: true, depthWrite: false, opacity: 0.5 }));
    jet.add(sprite);
    return sprite;
  });

  return {
    root,
    update(frame) {
      const { time, lamps } = frame;
      windowGlow.emissiveIntensity = lamps * 1.5;
      lampGlow.emissiveIntensity = lamps * 2.4;
      greenGlow.emissiveIntensity = lamps * 2;
      towerPaint.emissiveIntensity = lamps * 1.3;
      spray.emissiveIntensity = 0.15 + lamps * 0.5;
      for (const sprite of halos) sprite.material.opacity = lamps * 0.5;
      plumes.forEach((sprite, index) => {
        const life = (time * 0.16 + index / plumes.length) % 1;
        if (index < 3) {
          sprite.position.set(Math.sin(index * 2.1) * 1.2, 0.8 + life * 1.5, Math.cos(index * 1.3) * 1.2);
          sprite.scale.setScalar(5 + life * 4);
          sprite.material.opacity = Math.sin(life * Math.PI) * 0.4;
        } else {
          // Pucuk semburan melebar lalu jatuh tertiup angin.
          sprite.position.set(life * life * 6, JET - life * life * 14 + Math.sin(index) * 0.8, Math.sin(index * 1.7) * 1.2 * life);
          sprite.scale.setScalar(2.4 + life * 6);
          sprite.material.opacity = Math.sin(life * Math.PI) * 0.5;
        }
      });
    },
  };
}
