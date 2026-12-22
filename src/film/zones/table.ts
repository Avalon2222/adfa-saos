import * as THREE from "three";
import { productBySku } from "../../data/products.ts";
import { G, bake, canvasTexture, dice, drawMark, ease, group, lerp, outCubic, paint, part, person, smooth, span, steam, tree } from "../kit.ts";
import type { V3 } from "../kit.ts";
import { HOUSE, SHORE_Y, TABLE } from "../layout.ts";
import { buildBlank, buildPack } from "../packs.ts";
import { beat, between } from "../timeline.ts";
import type { Ctx, Zone } from "../world.ts";

/** Ubin lantai: bintang delapan terakota di atas krem. */
function floorTiles(): THREE.CanvasTexture {
  const texture = canvasTexture(256, 256, (c, w) => {
    c.fillStyle = "#ead8b8";
    c.fillRect(0, 0, w, w);
    const tile = w / 2;
    for (let row = 0; row < 2; row += 1) {
      for (let column = 0; column < 2; column += 1) {
        const x = column * tile + tile / 2;
        const y = row * tile + tile / 2;
        c.fillStyle = (row + column) % 2 === 0 ? "#d7a07f" : "#8db3aa";
        for (const turn of [0, Math.PI / 4]) {
          c.save();
          c.translate(x, y);
          c.rotate(turn);
          c.fillRect(-30, -30, 60, 60);
          c.restore();
        }
        c.fillStyle = "#ead8b8";
        c.beginPath();
        c.arc(x, y, 13, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.strokeStyle = "#d9c6a2";
    c.lineWidth = 2;
    for (let line = 0; line <= 2; line += 1) {
      c.beginPath();
      c.moveTo(line * tile, 0);
      c.lineTo(line * tile, w);
      c.moveTo(0, line * tile);
      c.lineTo(w, line * tile);
      c.stroke();
    }
  });
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/** Ubin dinding bawah: jalinan krem di atas hijau toska. */
function wallTiles(): THREE.CanvasTexture {
  const texture = canvasTexture(128, 128, (c, w) => {
    c.fillStyle = "#1f6f6b";
    c.fillRect(0, 0, w, w);
    c.strokeStyle = "#e9dcc0";
    c.lineWidth = 5;
    for (const [x, y] of [[0, 0], [w, 0], [0, w], [w, w], [w / 2, w / 2]] as const) {
      c.beginPath();
      c.moveTo(x - 34, y);
      c.lineTo(x, y - 34);
      c.lineTo(x + 34, y);
      c.lineTo(x, y + 34);
      c.closePath();
      c.stroke();
    }
    c.fillStyle = "#d9a441";
    for (const [x, y] of [[w / 2, 0], [0, w / 2], [w, w / 2], [w / 2, w]] as const) {
      c.beginPath();
      c.arc(x, y, 7, 0, Math.PI * 2);
      c.fill();
    }
  });
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/** Permadani bundar di bawah meja utama. */
function rugTexture(): THREE.CanvasTexture {
  return canvasTexture(512, 512, (c, w) => {
    const mid = w / 2;
    const ring = (radius: number, tone: string) => {
      c.fillStyle = tone;
      c.beginPath();
      c.arc(mid, mid, radius, 0, Math.PI * 2);
      c.fill();
    };
    ring(256, "#7d221c");
    ring(238, "#f0e2c4");
    ring(226, "#8f2a22");
    c.fillStyle = "#f0e2c4";
    for (let index = 0; index < 28; index += 1) {
      const angle = (index / 28) * Math.PI * 2;
      c.save();
      c.translate(mid + Math.cos(angle) * 200, mid + Math.sin(angle) * 200);
      c.rotate(angle + Math.PI / 4);
      c.fillRect(-9, -9, 18, 18);
      c.restore();
    }
    ring(168, "#24405c");
    ring(156, "#8f2a22");
    c.fillStyle = "#d9a441";
    for (const turn of [0, Math.PI / 4]) {
      c.save();
      c.translate(mid, mid);
      c.rotate(turn);
      c.fillRect(-92, -92, 184, 184);
      c.restore();
    }
    ring(84, "#8f2a22");
    ring(40, "#f0e2c4");
  });
}

/** Kisi kayu jendela (masyrabiah) dengan cahaya hangat di baliknya. */
function latticeTexture(): THREE.CanvasTexture {
  return canvasTexture(128, 192, (c, w, h) => {
    c.fillStyle = "#ffc878";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#4a2c18";
    c.lineWidth = 7;
    for (let offset = -h; offset < w + h; offset += 26) {
      c.beginPath();
      c.moveTo(offset, 0);
      c.lineTo(offset + h, h);
      c.moveTo(offset, 0);
      c.lineTo(offset - h, h);
      c.stroke();
    }
  });
}

type Seat = { at: [number, number]; turn: number };

/** Rumah makan di tepi laut Jeddah: bangunan, ruang makan, dan meja tempat saus dituang. */
export function buildTable(ctx: Ctx): Zone {
  const root = new THREE.Group();
  const roll = dice(29);
  const cx = (HOUSE.left + HOUSE.right) / 2;
  const wide = HOUSE.right - HOUSE.left;
  const half = wide / 2;
  const deep = HOUSE.front - HOUSE.back;
  const mid = (HOUSE.front + HOUSE.back) / 2;
  const H = HOUSE.height;
  const { front, back } = HOUSE;
  // Semua letak di bawah ini dihitung dari tengah bangunan dan dari lantai.
  const house = group(root, [cx, SHORE_Y, 0]);
  const shell = group(house);

  const plaster = paint("#f1e4cb", { rough: 0.95 });
  const cream = paint("#fbf6ea", { rough: 0.9 });
  const terracotta = paint("#c8553a", { rough: 0.85 });
  const teal = paint("#1f4f4a", { rough: 0.8 });
  const walnut = paint("#6b4226", { rough: 0.6 });
  const brass = paint("#d9a441", { rough: 0.3, metal: 0.85 });
  const lanternGlow = new THREE.MeshStandardMaterial({ color: "#ffe2b0", emissive: "#ffb65c", emissiveIntensity: 0, roughness: 0.5 });
  const lattice = latticeTexture();
  const latticeGlow = new THREE.MeshStandardMaterial({ color: "#ffffff", map: lattice, emissive: "#ffffff", emissiveMap: lattice, emissiveIntensity: 0, roughness: 0.7 });

  // ---- Bangunan ----
  const tiles = floorTiles();
  tiles.repeat.set(wide / 1.8, deep / 1.8);
  part(shell, G.plane(wide, deep), paint("#ffffff", { map: tiles, rough: 0.55 }), [0, 0.012, mid], [-Math.PI / 2, 0, 0]).castShadow = false;
  part(shell, G.box(wide + 2.4, 0.08, 3.9), paint("#efe3cc", { rough: 0.9 }), [0, 0.04, front + 1.9]).castShadow = false;
  for (const side of [-1, 1]) part(shell, G.box(0.5, H, deep), plaster, [side * (half - 0.25), H / 2, mid]);
  part(shell, G.box(wide, H, 0.5), plaster, [0, H / 2, back + 0.25]);
  const roof = part(shell, G.box(wide + 0.6, 0.4, deep + 0.6), cream, [0, H + 0.2, mid]);
  roof.castShadow = false;
  part(shell, G.dome(3.2, 28, 12), cream, [0, H + 0.4, -17.5]).castShadow = false;
  part(shell, G.ball(0.2, 10, 8), brass, [0, H + 3.75, -17.5]).castShadow = false;

  // Dinding depan dengan lengkung pintu dan dua jendela berkisi.
  const outline = new THREE.Shape();
  outline.moveTo(-half, 0);
  outline.lineTo(-2.6, 0);
  outline.lineTo(-2.6, 2.5);
  outline.absarc(0, 2.5, 2.6, Math.PI, 0, true);
  outline.lineTo(2.6, 0);
  outline.lineTo(half, 0);
  outline.lineTo(half, H);
  outline.lineTo(-half, H);
  outline.closePath();
  for (const x of [-6.2, 6.2]) {
    const hole = new THREE.Path();
    hole.moveTo(x - 1.1, 1.2);
    hole.lineTo(x - 1.1, 3);
    hole.absarc(x, 3, 1.1, Math.PI, 0, true);
    hole.lineTo(x + 1.1, 1.2);
    hole.closePath();
    outline.holes.push(hole);
    part(shell, G.plane(2.4, 3.2), latticeGlow, [x, 2.6, front - 0.34]).castShadow = false;
    part(shell, G.box(2.7, 0.16, 0.5), cream, [x, 1.14, front + 0.06]);
  }
  part(shell, new THREE.ExtrudeGeometry(outline, { depth: 0.6, bevelEnabled: false, curveSegments: 22 }), plaster, [0, 0, front - 0.6]);
  for (let index = 0; index <= 12; index += 1) {
    const angle = Math.PI * (index / 12);
    part(shell, G.box(0.8, 0.72, 0.12), index % 2 ? cream : terracotta, [Math.cos(angle) * 2.96, 2.5 + Math.sin(angle) * 2.96, front + 0.05], [0, 0, angle - Math.PI / 2]);
  }
  for (const side of [-1, 1]) for (let block = 0; block < 3; block += 1) part(shell, G.box(0.72, 0.83, 0.12), block % 2 ? terracotta : cream, [side * 2.96, 0.415 + block * 0.83, front + 0.05]);
  for (let x = -half + 0.35; x < half; x += 1.4) part(shell, G.box(0.7, 0.6, 0.4), cream, [x, H + 0.7, front - 0.2]);
  for (const side of [-1, 1]) part(shell, G.box(half - 3.32, 0.5, 0.1), terracotta, [side * (3.32 + (half - 3.32) / 2), 0.25, front + 0.04]);
  part(shell, G.box(wide, 0.16, 0.12), terracotta, [0, H - 0.3, front + 0.04]);
  for (let x = -half + 0.4; x < half; x += 0.8) part(shell, G.ball(0.07, 8, 6), lanternGlow, [x, H + 0.32, front + 0.12]).castShadow = false;
  const sign = canvasTexture(1024, 240, (c, w, h) => {
    c.fillStyle = "#1f4f4a";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#d9a441";
    c.lineWidth = 6;
    c.strokeRect(12, 12, w - 24, h - 24);
    c.fillStyle = "#fbf1d8";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.direction = "rtl";
    c.font = `700 104px ${ctx.fonts.arabic}`;
    c.fillText("مطعم المرسى", w / 2, 88);
    c.direction = "ltr";
    c.font = `600 40px ${ctx.fonts.display}`;
    c.fillStyle = "#d9a441";
    c.fillText("A L   M A R S A   ·   J E D D A H", w / 2, 186);
  });
  part(shell, G.box(6.9, 1.72, 0.14), brass, [0, 6.6, front + 0.05]);
  part(shell, G.plane(6.6, 1.55), paint("#ffffff", { map: sign, rough: 0.7 }), [0, 6.6, front + 0.13]).castShadow = false;

  // Lentera, pot kurma, dan meja teras di depan pintu.
  const halos: THREE.Sprite[] = [];
  const halo = (at: V3, size: number) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctx.puff, color: "#ffc27a", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    sprite.position.set(at[0], at[1], at[2]);
    sprite.scale.setScalar(size);
    house.add(sprite);
    halos.push(sprite);
  };
  const lantern = (at: V3, drop: number, size = 1) => {
    const node = group(shell, at);
    node.scale.setScalar(size);
    if (drop > 0) part(node, G.cyl(0.012, 0.012, drop, 5), paint("#3b2a1c"), [0, 0.42 + drop / 2, 0]).castShadow = false;
    part(node, G.cone(0.2, 0.2, 8), brass, [0, 0.33, 0]);
    part(node, G.cyl(0.19, 0.14, 0.44, 8), lanternGlow, [0, 0, 0]).castShadow = false;
    for (let rib = 0; rib < 8; rib += 1) {
      const angle = (rib / 8) * Math.PI * 2;
      part(node, G.box(0.02, 0.46, 0.02), brass, [Math.cos(angle) * 0.175, 0, Math.sin(angle) * 0.175]).castShadow = false;
    }
    part(node, G.cone(0.15, 0.16, 8), brass, [0, -0.3, 0], [Math.PI, 0, 0]);
  };
  for (const side of [-1, 1]) {
    part(shell, G.box(0.08, 0.08, 0.7), walnut, [side * 3.9, 4.9, front + 0.35]);
    lantern([side * 3.9, 4.3, front + 0.62], 0.16, 1.5);
    halo([side * 3.9, 4.3, front + 0.7], 3.4);
    part(shell, G.cyl(0.46, 0.32, 0.66, 14), terracotta, [side * 4.6, 0.33, front + 1.2]);
    tree(shell, [side * 4.6, 0.6, front + 1.2], 0.72, "palem", "#3f8f4a");
    const patio = group(shell, [side * 7.2, 0, front + 2]);
    part(patio, G.cyl(0.7, 0.7, 0.06, 20), cream, [0, 0.76, 0]);
    part(patio, G.cyl(0.72, 0.9, 0.5, 20, true), paint("#fbf6ea", { rough: 0.9, side: THREE.DoubleSide }), [0, 0.5, 0]);
    part(patio, G.cyl(0.07, 0.07, 0.74, 8), walnut, [0, 0.37, 0]);
    part(patio, G.cyl(0.07, 0.05, 0.16, 8), lanternGlow, [0, 0.87, 0]).castShadow = false;
    halo([side * 7.2, 0.9, front + 2], 1.4);
  }

  // Dinding dalam: ubin hijau di bawah, ceruk berlengkung di dinding belakang.
  const zellige = wallTiles();
  const tileWall = (length: number) => {
    const map = zellige.clone();
    map.needsUpdate = true;
    map.repeat.set(length / 0.9, 1.5);
    return paint("#ffffff", { map, rough: 0.4 });
  };
  part(shell, G.plane(wide - 1, 1.35), tileWall(wide - 1), [0, 0.675, back + 0.52]).castShadow = false;
  for (const side of [-1, 1]) part(shell, G.plane(deep - 1, 1.35), tileWall(deep - 1), [side * (half - 0.52), 0.675, mid], [0, -side * (Math.PI / 2), 0]).castShadow = false;
  part(shell, G.box(wide - 1, 0.1, 0.12), walnut, [0, 1.4, back + 0.56]);
  for (const side of [-1, 1]) part(shell, G.box(0.12, 0.1, deep - 1), walnut, [side * (half - 0.56), 1.4, mid]);
  const arch = new THREE.Shape();
  arch.moveTo(-1.3, 0);
  arch.lineTo(-1.3, 1.9);
  arch.absarc(0, 1.9, 1.3, Math.PI, 0, true);
  arch.lineTo(1.3, 0);
  arch.closePath();
  const archShape = new THREE.ShapeGeometry(arch, 20);
  const frame = new THREE.Shape();
  frame.moveTo(-1.5, -0.1);
  frame.lineTo(-1.5, 1.9);
  frame.absarc(0, 1.9, 1.5, Math.PI, 0, true);
  frame.lineTo(1.5, -0.1);
  frame.closePath();
  const frameShape = new THREE.ShapeGeometry(frame, 20);
  for (const x of [-5.6, 0, 5.6]) {
    part(shell, frameShape, brass, [x, 1.6, back + 0.515]).castShadow = false;
    part(shell, archShape, teal, [x, 1.6, back + 0.53]).castShadow = false;
    for (const y of [1.62, 2.72]) part(shell, G.box(2.5, 0.07, 0.42), walnut, [x, y, back + 0.74]);
    if (x !== 0) {
      lantern([x, 4.05, back + 0.85], 0, 0.9);
      halo([x, 4.05, back + 0.95], 2.2);
    }
  }

  // Lentera gantung.
  for (const [x, y, z, size] of [[-5, 4.5, -11, 1.3], [5.6, 4.3, -12.4, 1.2], [-2.6, 4.7, -19.6, 1.3], [3.3, 4.5, -20.4, 1.2], [0.3, 5.9, -15, 1.5], [7.2, 4.5, -18.4, 1.1], [-7.4, 4.6, -15.4, 1.1]] as const) {
    lantern([x, y, z], H - y - 0.42 * size, size);
    halo([x, y, z], 2.6 * size);
  }

  // Meja layan dan dapur terbuka di sudut kiri belakang.
  part(shell, G.rbox(5.4, 1.08, 1, 0.06, 1), teal, [-6.4, 0.54, -20.3]);
  part(shell, G.rbox(5.6, 0.08, 1.16, 0.03, 1), paint("#f3ead8", { rough: 0.3 }), [-6.4, 1.12, -20.3]);
  const dallah = (at: V3, size: number) => {
    const node = group(shell, at);
    node.scale.setScalar(size);
    part(node, G.lathe("dallah", [[0, 0], [0.14, 0], [0.16, 0.05], [0.11, 0.2], [0.085, 0.3], [0.12, 0.4], [0.1, 0.44], [0.04, 0.52], [0.012, 0.6], [0, 0.6]], 20), brass);
    part(node, G.cone(0.035, 0.22, 8), brass, [0.17, 0.36, 0], [0, 0, -1.05]);
    part(node, G.torus(0.1, 0.014, 14, Math.PI), brass, [-0.13, 0.3, 0], [0, 0, Math.PI / 2]);
  };
  dallah([-7.6, 1.16, -20.2], 1);
  dallah([-5.6, 1.66, back + 0.74], 0.8);
  dallah([5.2, 1.66, back + 0.74], 0.8);
  for (let stack = 0; stack < 7; stack += 1) part(shell, G.cyl(0.24, 0.2, 0.03, 18), cream, [-5.2, 1.18 + stack * 0.032, -20.3]);
  for (let jar = 0; jar < 4; jar += 1) part(shell, G.cyl(0.13, 0.13, 0.34, 14), paint(["#c8553a", "#d9a441", "#3f8f4a", "#b3261e"][jar]!, { rough: 0.4 }), [-6.5 + jar * 0.36, 2.93, back + 0.74]);
  for (let jar = 0; jar < 4; jar += 1) part(shell, G.cyl(0.13, 0.13, 0.34, 14), paint(["#3f8f4a", "#c8553a", "#f3ead8", "#d9a441"][jar]!, { rough: 0.4 }), [4.9 + jar * 0.36, 2.93, back + 0.74]);
  person(shell, [-6.6, 0, -21.6], { shirt: "#fbf7ee", hat: "koki", pants: "#fbf7ee" });
  person(shell, [3.5, 0, -17.9], { shirt: "#f8f4ea", hat: "ghutra", pants: "#f8f4ea", turn: -0.9 });

  // Kursi, meja lain, dan tamunya.
  const chair = (seat: Seat, origin: [number, number], cushion: string) => {
    const node = group(shell, [origin[0] + seat.at[0], 0, origin[1] + seat.at[1]], false, [0, seat.turn, 0]);
    part(node, G.rbox(0.54, 0.07, 0.5, 0.03, 1), walnut, [0, 0.45, 0]);
    part(node, G.rbox(0.5, 0.08, 0.46, 0.04, 1), paint(cushion, { rough: 0.9 }), [0, 0.51, 0]);
    part(node, G.rbox(0.54, 0.62, 0.06, 0.03, 1), walnut, [0, 0.84, -0.25]);
    for (const x of [-0.23, 0.23]) for (const z of [-0.2, 0.2]) part(node, G.box(0.05, 0.45, 0.05), walnut, [x, 0.225, z]);
  };
  const guest = (seat: Seat, origin: [number, number], look: Parameters<typeof person>[2]) => person(shell, [origin[0] + seat.at[0], -0.34, origin[1] + seat.at[1]], { ...look, turn: seat.turn });
  const around = (count: number, radius: number, start: number): Seat[] =>
    Array.from({ length: count }, (_, index) => {
      const angle = start + (index / count) * Math.PI * 2;
      return { at: [Math.sin(angle) * radius, Math.cos(angle) * radius], turn: angle + Math.PI };
    });
  const others: { origin: [number, number]; guests: number }[] = [
    { origin: [-5.4, -11.6], guests: 2 },
    { origin: [6, -12.6], guests: 1 },
    { origin: [6.3, -19.4], guests: 2 },
  ];
  others.forEach(({ origin, guests }, table) => {
    const node = group(shell, [origin[0], 0, origin[1]]);
    part(node, G.cyl(1.05, 1.05, 0.07, 28), walnut, [0, 0.79, 0]);
    part(node, G.cyl(0.11, 0.14, 0.76, 10), walnut, [0, 0.38, 0]);
    part(node, G.cyl(0.5, 0.56, 0.05, 20), walnut, [0, 0.025, 0]);
    const seats = around(3, 1.55, table * 1.3 + 0.5);
    seats.forEach((seat, index) => {
      chair(seat, origin, "#2f7d7a");
      if (index < guests) guest(seat, origin, index % 2 ? { shirt: "#7d5a8c", hat: "hijab", scarf: ["#d8b4a0", "#8fb0a9", "#c98a8a"][table]!, pants: "#5b4468" } : { shirt: "#f8f4ea", hat: "ghutra", pants: "#f8f4ea" });
      part(node, G.cyl(0.25, 0.2, 0.03, 18), cream, [seat.at[0] * 0.45, 0.84, seat.at[1] * 0.45]);
    });
    const bottle = buildBlank("kaca", "#c42a1b", "#fff4e2");
    bottle.node.userData.live = false;
    bottle.node.scale.setScalar(0.62);
    bottle.node.position.set(0.1, 0.825, -0.05);
    node.add(bottle.node);
    part(node, G.cyl(0.07, 0.05, 0.16, 8), lanternGlow, [-0.2, 0.9, 0.1]).castShadow = false;
  });

  // Permadani dan jalur karpet dari pintu.
  part(shell, G.disc(2.9, 48), paint("#ffffff", { map: rugTexture(), rough: 0.95 }), [0, 0.02, TABLE[2]], [-Math.PI / 2, 0, 0]).castShadow = false;
  part(shell, G.plane(2.2, 9.6), paint("#8f2a22", { rough: 0.95 }), [0, 0.016, front - 1.4], [-Math.PI / 2, 0, 0]).castShadow = false;
  for (const side of [-1, 1]) part(shell, G.plane(0.1, 9.6), paint("#f0e2c4", { rough: 0.95 }), [side * 0.92, 0.018, front - 1.4], [-Math.PI / 2, 0, 0]).castShadow = false;

  // ---- Meja utama ----
  const origin: [number, number] = [0, TABLE[2]];
  const seats: Seat[] = [
    { at: [-0.72, -2.08], turn: 0.33 },
    { at: [1.52, -1.64], turn: -0.75 },
    { at: [-2.12, 0.25], turn: 1.69 },
  ];
  seats.forEach((seat) => chair(seat, origin, "#b3261e"));
  guest(seats[0]!, origin, { shirt: "#f8f4ea", hat: "ghutra", pants: "#f8f4ea" });
  guest(seats[1]!, origin, { shirt: "#3f6f8f", hat: "hijab", scarf: "#b5546a", pants: "#2f4f66" });
  part(shell, G.cyl(1.6, 1.6, 0.09, 48), paint("#7a4a2b", { rough: 0.42 }), [0, 0.78, TABLE[2]]);
  part(shell, G.torus(1.6, 0.03, 48), brass, [0, 0.8, TABLE[2]], [Math.PI / 2, 0, 0]);
  part(shell, G.cyl(0.16, 0.2, 0.74, 12), walnut, [0, 0.37, TABLE[2]]);
  part(shell, G.cyl(0.7, 0.78, 0.06, 24), walnut, [0, 0.03, TABLE[2]]);

  // Benda di atas meja. Titik nol di tengah permukaan meja.
  const TOP = 0.826;
  const desk = group(house, [0, TOP, TABLE[2]]);
  const setting = group(desk);
  const china = paint("#fdfbf5", { rough: 0.22 });
  const plateShape = (radius: number, key: string) => G.lathe(key, [[0, 0], [radius * 0.62, 0], [radius * 0.72, 0.012], [radius, 0.06], [radius, 0.07], [radius * 0.72, 0.03], [radius * 0.6, 0.022], [0, 0.022]], 40);
  const PLATE: [number, number] = [0.08, 0.45];
  const MOUND: [number, number] = [PLATE[0] - 0.14, PLATE[1]];
  part(setting, plateShape(0.56, "plate-hero"), china, [PLATE[0], 0, PLATE[1]]);
  part(setting, G.torus(0.557, 0.006, 48), brass, [PLATE[0], 0.068, PLATE[1]], [Math.PI / 2, 0, 0]).castShadow = false;
  const moundAt = (dx: number, dz: number) => 0.05 + 0.15 * Math.max(0, 1 - (dx * dx + dz * dz) / 0.08);
  // Kentang goreng yang ditumpuk.
  for (let index = 0; index < 46; index += 1) {
    const angle = roll() * Math.PI * 2;
    const radius = Math.sqrt(roll()) * 0.24;
    const dx = Math.cos(angle) * radius;
    const dz = Math.sin(angle) * radius;
    const height = moundAt(dx, dz);
    part(setting, G.rbox(0.036, 0.036, 0.27, 0.008, 1), paint(index % 3 ? "#f2c44e" : "#e7ad36", { rough: 0.6 }), [MOUND[0] + dx, height - 0.02 - roll() * height * 0.55, MOUND[1] + dz], [(roll() - 0.5) * 0.7, roll() * Math.PI, 0]);
  }
  // Ayam goreng renyah.
  const crisp = paint("#c9832e", { rough: 0.9, flat: true });
  for (const [x, y, z, size, turn] of [[0.3, 0.1, -0.16, 1.1, 0.4], [0.36, 0.09, 0.1, 1, 1.9], [0.2, 0.1, 0.3, 0.85, 3.1]] as const) {
    const piece = group(setting, [PLATE[0] + x, y, PLATE[1] + z], false, [0.2, turn, 0.1]);
    part(piece, G.ico(0.1, 1), crisp, undefined, undefined, [1.35 * size, 0.85 * size, size]);
    part(piece, G.ico(0.07, 1), crisp, [0.1 * size, 0.01, 0.02], [0.5, 0.3, 0], [size, 0.8 * size, 0.9 * size]);
    part(piece, G.cyl(0.018, 0.022, 0.09, 8), paint("#f3e6cf", { rough: 0.6 }), [-0.15 * size, 0, 0], [0, 0, Math.PI / 2]);
  }
  for (const [x, z] of [[0.02, -0.33], [0.1, -0.36], [-0.3, 0.3], [0.33, 0.33]] as const) part(setting, G.ico(0.03, 0), paint("#4f9a3f", { rough: 0.9, flat: true }), [PLATE[0] + x, 0.05, PLATE[1] + z], [x * 9, z * 7, 0], [1.4, 0.5, 1]);
  part(setting, G.cyl(0.075, 0.075, 0.03, 14, false), paint("#f2d24a", { rough: 0.5 }), [PLATE[0] + 0.05, 0.06, PLATE[1] - 0.4], [0.5, 0.4, 0]);

  // Piring tamu: nasi mandi dengan ayam.
  for (const [x, z] of [[-0.42, -1.02], [0.76, -0.88]] as const) {
    part(setting, plateShape(0.36, "plate-guest"), china, [x, 0, z]);
    part(setting, G.dome(0.24, 18, 8), paint("#e9b949", { rough: 0.9 }), [x - 0.03, 0.02, z], undefined, [1, 0.5, 1]);
    part(setting, G.ico(0.085, 1), crisp, [x + 0.06, 0.15, z + 0.02], [0.3, x, 0], [1.3, 0.7, 1]);
    for (let dot = 0; dot < 5; dot += 1) part(setting, G.ico(0.016, 0), paint(dot % 2 ? "#4a2c18" : "#f3e6cf", { flat: true }), [x - 0.03 + Math.cos(dot * 1.3) * 0.16, 0.1, z + Math.sin(dot * 1.3) * 0.16]);
  }
  // Mangkuk saus bawang putih, acar, roti pipih, dan minuman.
  const bowlShape = G.lathe("bowl", [[0, 0], [0.07, 0], [0.13, 0.075], [0.136, 0.085], [0.122, 0.08], [0.062, 0.016], [0, 0.016]], 24);
  for (const [x, z, tone] of [[-0.34, 1.17, "#fbf7ea"], [0.5, 1.2, "#e58aa5"]] as const) {
    part(setting, bowlShape, china, [x, 0, z]);
    part(setting, G.cyl(0.112, 0.112, 0.012, 20), paint(tone, { rough: 0.35 }), [x, 0.064, z]);
  }
  for (let chip = 0; chip < 5; chip += 1) part(setting, G.box(0.05, 0.03, 0.03), paint("#e58aa5", { rough: 0.4 }), [0.5 + Math.cos(chip * 1.4) * 0.05, 0.08, 1.2 + Math.sin(chip * 1.4) * 0.05], [0, chip, 0.3]);
  part(setting, G.cyl(0.33, 0.25, 0.14, 20, true), paint("#b98c5a", { rough: 0.95, side: THREE.DoubleSide }), [-1.2, 0.07, -0.45]);
  part(setting, G.cyl(0.25, 0.25, 0.012, 20), paint("#b98c5a", { rough: 0.95 }), [-1.2, 0.006, -0.45]);
  for (let bread = 0; bread < 4; bread += 1) part(setting, G.cyl(0.26, 0.26, 0.018, 20), paint(bread % 2 ? "#ecd2a0" : "#e3c188", { rough: 0.95 }), [-1.2 + bread * 0.012, 0.05 + bread * 0.024, -0.45], [0.05 * bread, bread, 0.04]);
  const glass = paint("#ffffff", { rough: 0.05, opacity: 0.22 });
  for (const [x, z, drink] of [[1.26, -0.08, "#a9d35a"], [-0.98, -0.98, "#a9d35a"]] as const) {
    part(setting, G.cyl(0.085, 0.07, 0.27, 16), paint(drink, { rough: 0.2 }), [x, 0.14, z]);
    part(setting, G.cyl(0.095, 0.078, 0.34, 16, true), glass, [x, 0.17, z]).renderOrder = 2;
    part(setting, G.cyl(0.008, 0.008, 0.42, 6), paint("#d8281c"), [x + 0.02, 0.26, z], [0.22, 0, -0.2]);
    part(setting, G.ico(0.03, 0), paint("#3f8f4a", { flat: true }), [x - 0.03, 0.29, z + 0.02], undefined, [1.3, 0.4, 1]);
  }
  // Kartu meja ADFA Saos.
  const card = canvasTexture(512, 384, (c, w, h) => {
    c.fillStyle = "#fff4e2";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#d8281c";
    c.lineWidth = 8;
    c.strokeRect(14, 14, w - 28, h - 28);
    drawMark(c, w / 2, 92, 96, "#d8281c", "#3f8f4a");
    c.fillStyle = "#d8281c";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `800 74px ${ctx.fonts.display}`;
    c.fillText("ADFA saos", w / 2, 196);
    c.fillStyle = "#1e5b3c";
    c.direction = "rtl";
    c.font = `700 52px ${ctx.fonts.arabic}`;
    c.fillText("صلصة من إندونيسيا", w / 2, 276);
    c.direction = "ltr";
    c.font = `600 26px ${ctx.fonts.body}`;
    c.fillStyle = "#2a1410";
    c.fillText("SAUS & SAMBAL DARI INDONESIA", w / 2, 336);
  });
  const tent = group(setting, [-0.82, 0, 0.84], false, [0, 0.42, 0]);
  part(tent, G.plane(0.5, 0.375), paint("#ffffff", { map: card, rough: 0.6 }), [0, 0.18, 0.075], [-0.38, 0, 0]);
  part(tent, G.plane(0.5, 0.375), paint("#fff4e2", { rough: 0.6, side: THREE.DoubleSide }), [0, 0.18, -0.075], [0.38, 0, 0]);
  bake(setting);
  bake(shell);

  // Produk ADFA di meja dan di rak ceruk.
  const stand = (sku: string, parent: THREE.Object3D, at: V3, size: number, turn = 0, detail = 1) => {
    const pack = buildPack(productBySku(sku)!, ctx.fonts, detail);
    pack.node.position.set(at[0], at[1], at[2]);
    pack.node.rotation.y = turn;
    pack.node.scale.setScalar(size);
    parent.add(pack.node);
    return pack;
  };
  const S = 0.68;
  stand("S10", desk, [-1.02, 0, -0.06], S, 0.3);
  stand("S01", desk, [-0.68, 0, -0.34], S, 0.18);
  stand("T05", desk, [-0.3, 0, -0.5], S, 0.06);
  stand("T10", desk, [0.1, 0, -0.52], S, -0.04);
  stand("S07", desk, [0.46, 0, -0.44], S, -0.16);
  ["T02", "S02", "T09", "S05"].forEach((sku, index) => stand(sku, house, [-0.9 + index * 0.6, 1.655, back + 0.76], 0.6, 0, 0.5));
  ["S03", "T04", "S08", "T03"].forEach((sku, index) => stand(sku, house, [-0.9 + index * 0.6, 2.755, back + 0.76], 0.6, 0, 0.5));

  // Botol yang menuang.
  const product = productBySku("T01")!;
  const REST: V3 = [1.02, 0, 0.42];
  const hero = stand("T01", desk, REST, S, -0.12);
  hero.node.rotation.order = "XYZ";
  const reach = hero.tip.y * S;
  const loose = part(desk, G.cyl(0.118 * S, 0.118 * S, 0.09 * S, 24), paint(product.tone.cap, { rough: 0.38, metal: 0.15 }));
  const CAP_REST: V3 = [0.88, 0.032, 1.02];
  const sauce = paint(product.tone.sauce, { rough: 0.2 });
  const points: THREE.Vector3[] = [];
  for (let index = 0; index <= 72; index += 1) {
    const s = index / 72;
    const dx = 0.18 * Math.sin(s * Math.PI * 2 * 4.25);
    const dz = -0.17 + 0.34 * s;
    points.push(new THREE.Vector3(MOUND[0] + dx, moundAt(dx, dz) + 0.02, MOUND[1] + dz));
  }
  const path = new THREE.CatmullRomCurve3(points);
  const SEGMENTS = 240;
  const RADIAL = 7;
  const drizzle = new THREE.Mesh(new THREE.TubeGeometry(path, SEGMENTS, 0.015, RADIAL, false), sauce);
  drizzle.castShadow = true;
  drizzle.scale.y = 1;
  desk.add(drizzle);
  const blob = (size: number) => {
    const mesh = part(desk, G.ball(1, 12, 8), sauce);
    mesh.scale.set(size, size * 0.62, size);
    mesh.castShadow = false;
    return mesh;
  };
  const head = blob(0.024);
  const tail = blob(0.02);
  tail.position.copy(points[0]!);
  const pool = blob(0.036);
  pool.position.copy(points.at(-1)!).y -= 0.008;
  const stream = part(desk, G.cyl(0.017, 0.013, 1, 10), sauce);
  stream.castShadow = false;
  const vapor = steam(desk, ctx.puff, 5, "#fff4e2");
  vapor.node.position.set(MOUND[0], 0.16, MOUND[1]);
  vapor.node.scale.setScalar(0.2);

  const POUR_TILT = 1.9;
  const POUR_YAW = 0.42;
  const REST_YAW = -0.12;
  /** Tinggi mulut botol di atas makanan saat menuang. */
  const DROP = 0.24;
  /** Arah dari alas botol ke mulutnya saat botol miring penuh. */
  const full = new THREE.Vector3(-Math.sin(POUR_TILT) * Math.cos(POUR_YAW), Math.cos(POUR_TILT), Math.sin(POUR_TILT) * Math.sin(POUR_YAW));
  const at = new THREE.Vector3();
  const [lampA, lampB] = ctx.lamps;

  return {
    root,
    update(frame) {
      const { p, time, lamps } = frame;
      const inside = ease(p, 0.83, 0.875);
      lanternGlow.emissiveIntensity = lamps * 2.3;
      latticeGlow.emissiveIntensity = lamps * 0.9;
      for (const sprite of halos) sprite.material.opacity = lamps * 0.42;
      lampA.position.set(cx + 0.5, SHORE_Y + 3.5, TABLE[2] + 1);
      lampA.intensity = inside * 13;
      lampB.position.set(cx - 2.4, SHORE_Y + 3.8, back + 4.6);
      lampB.intensity = inside * 11;
      vapor.tick(time, 0.5);

      const u = between(p, beat.pour);
      // Tutup botol dibuka dan diletakkan di meja.
      const off = span(u, 0, 0.1);
      hero.cap!.visible = off <= 0;
      loose.visible = off > 0;
      const lift = outCubic(span(off, 0, 0.4));
      const fly = smooth(span(off, 0.3, 1));
      const capTop = 0.945 * S;
      loose.position.set(lerp(REST[0], CAP_REST[0], fly), lerp(capTop + lift * 0.12, CAP_REST[1], fly) + Math.sin(fly * Math.PI) * 0.16, lerp(REST[2], CAP_REST[2], fly));
      loose.rotation.set(Math.sin(fly * Math.PI) * 0.7, lift * 5, 0);

      // Botol diangkat, dimiringkan, lalu bergerak mengikuti ujung saus di atas kentang.
      const hold = smooth(span(u, 0.08, 0.3)) * (1 - smooth(span(u, 0.85, 1)));
      const flow = span(u, 0.36, 0.8);
      const tilt = POUR_TILT * smooth(span(hold, 0.3, 1));
      const yaw = lerp(REST_YAW, POUR_YAW, hold);
      path.getPointAt(flow, at);
      const surface = at.y;
      hero.node.position.set(
        lerp(REST[0], at.x - full.x * reach, hold),
        lerp(0, surface + DROP - full.y * reach, hold) + Math.sin(hold * Math.PI) * 0.1,
        lerp(REST[2], at.z - full.z * reach, hold),
      );
      hero.node.rotation.set(0, yaw, tilt);
      if (hero.fill) hero.fill.scale.y = lerp(0.96, 0.7, flow);

      // Aliran saus dari mulut botol ke kentang.
      const tipX = hero.node.position.x - Math.sin(tilt) * Math.cos(yaw) * reach;
      const tipY = hero.node.position.y + Math.cos(tilt) * reach;
      const tipZ = hero.node.position.z + Math.sin(tilt) * Math.sin(yaw) * reach;
      const grow = span(u, 0.3, 0.36);
      const cutOff = span(u, 0.8, 0.86);
      const from = lerp(tipY, surface, cutOff);
      const length = (from - surface) * grow;
      stream.visible = grow > 0 && cutOff < 1 && length > 0.004;
      stream.position.set(tipX, from - length / 2, tipZ);
      stream.scale.set(1 + Math.sin(time * 9) * 0.07, Math.max(0.001, length), 1 + Math.cos(time * 7) * 0.07);

      // Saus yang sudah jatuh di atas kentang.
      const drawn = Math.floor(flow * SEGMENTS);
      drizzle.visible = drawn > 0;
      drizzle.geometry.setDrawRange(0, drawn * RADIAL * 6);
      tail.visible = drawn > 0;
      head.visible = drawn > 0 && flow < 1;
      head.position.copy(at);
      pool.visible = flow >= 1;
    },
  };
}
