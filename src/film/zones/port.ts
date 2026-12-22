import * as THREE from "three";
import { buildContainer } from "../container.ts";
import { G, bake, canvasTexture, dice, ease, group, lerp, paint, part, signTexture } from "../kit.ts";
import type { V3 } from "../kit.ts";
import { BOX_SIZE, SHIP_Z } from "../layout.ts";
import { SHIP_FROM, beat, shipAt } from "../timeline.ts";
import type { Ctx, Zone } from "../world.ts";

const boxTones = ["#1f7f95", "#e8dcc0", "#e8792b", "#2f4f7a", "#3f8f4a", "#8f979d", "#d9a441", "#b3261e"];
const DECK = 3.2;
/** Tempat peti ADFA di kapal: baris dekat, tingkat kedua. */
const SLOT: V3 = [2.4, DECK + BOX_SIZE[1], 1.64];
const HANG_Y = 12.25;

/** Peta gelombang yang bisa disambung ke segala arah, untuk permukaan laut. */
function waveTexture(): THREE.DataTexture {
  const size = 128;
  const data = new Uint8Array(size * size * 4);
  const waves = [
    [1, 2, 0.3],
    [3, 1, 1.7],
    [2, 5, 4.1],
    [6, 3, 2.2],
    [5, 8, 0.9],
  ] as const;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let dx = 0;
      let dy = 0;
      for (const [kx, ky, phase] of waves) {
        const slope = Math.cos(((x * kx + y * ky) / size) * Math.PI * 2 + phase) / Math.hypot(kx, ky);
        dx += slope * kx;
        dy += slope * ky;
      }
      const normal = new THREE.Vector3(-dx * 0.42, -dy * 0.42, 1).normalize();
      const at = (y * size + x) * 4;
      data[at] = (normal.x * 0.5 + 0.5) * 255;
      data[at + 1] = (normal.y * 0.5 + 0.5) * 255;
      data[at + 2] = (normal.z * 0.5 + 0.5) * 255;
      data[at + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/** Derek dermaga. Titik pangkal di tengah kaki, lengan menjorok ke laut (z positif). */
export function crane(parent: THREE.Object3D, at: V3, tone: string): THREE.Group {
  const node = group(parent, at);
  const body = paint(tone, { rough: 0.55 });
  const trim = paint("#f2c230", { rough: 0.55 });
  for (const x of [-5.5, 5.5]) {
    for (const z of [-2.6, -11.6]) {
      part(node, G.rbox(0.7, 17, 0.7, 0.12, 1), body, [x, 8.5, z]);
      part(node, G.rbox(1.5, 0.7, 2, 0.15, 1), paint("#2a2625"), [x, 0.35, z]);
    }
    part(node, G.rbox(0.5, 0.6, 9.6, 0.1, 1), body, [x, 3.2, -7.1]);
    part(node, G.rbox(0.5, 0.6, 9.6, 0.1, 1), body, [x, 16.8, -7.1]);
    part(node, G.rbox(0.3, 0.3, 14.6, 0.06, 1), body, [x, 10, -7.1], [0.95, 0, 0]);
  }
  for (const z of [-2.6, -11.6]) part(node, G.rbox(11.7, 0.7, 0.6, 0.1, 1), body, [0, 16.8, z]);
  for (const x of [-1.7, 1.7]) part(node, G.rbox(0.6, 0.8, 30, 0.1, 1), body, [x, 18, -3.5]);
  for (let z = -17; z < 11.5; z += 3.4) part(node, G.rbox(4, 0.3, 0.3, 0.06, 1), body, [0, 18, z]);
  part(node, G.rbox(4.4, 2.8, 5.2, 0.2, 2), paint("#f6eedd", { rough: 0.6 }), [0, 20, -13]);
  part(node, G.rbox(4.5, 0.4, 5.3, 0.1, 1), trim, [0, 18.9, -13]);
  for (const x of [-1.7, 1.7]) {
    part(node, G.rbox(0.4, 8, 0.4, 0.08, 1), body, [x, 22.4, -7]);
    part(node, G.cyl(0.07, 0.07, 19.6, 6), body, [x, 22.3, 2.1], [1.19, 0, 0]);
    part(node, G.cyl(0.07, 0.07, 13.8, 6), body, [x, 22.3, -12.4], [-0.97, 0, 0]);
  }
  part(node, G.rbox(3.9, 0.4, 0.4, 0.08, 1), body, [0, 26.3, -7]);
  part(node, G.ball(0.16, 8, 6), paint("#ff5a36", { glow: "#ff5a36", glowPower: 1.8 }), [0, 26.7, -7]);
  return node;
}

/** Laut dan kapal peti kemas yang membawa muatan dari Jakarta ke Jeddah. */
export function buildSea(ctx: Ctx): Zone {
  const root = new THREE.Group();
  const roll = dice(53);
  const waves = waveTexture();
  waves.repeat.set(230, 108);
  const water = new THREE.MeshStandardMaterial({ color: "#1d7d96", roughness: 0.2, metalness: 0.2, normalMap: waves, normalScale: new THREE.Vector2(0.4, 0.4) });
  const sea = part(root, G.plane(1900, 880), water, [640, 0, -40], [-Math.PI / 2, 0, 0]);
  sea.castShadow = false;
  const deep = new THREE.Color("#1d7d96");
  const dusk = new THREE.Color("#2a4d78");

  // Pulau kecil di tengah pelayaran.
  const isles = group(root);
  for (const [x, z, size] of [[430, -120, 1.3], [486, -92, 0.9], [548, -128, 0.7], [612, -100, 1.2], [668, -140, 0.9], [590, 96, 1]] as const) {
    part(isles, G.ball(1, 16, 10), paint("#6f9f5a", { rough: 1 }), [x, -2 * size, z], undefined, [16 * size, 7 * size, 11 * size]).castShadow = false;
    part(isles, G.ball(1, 16, 10), paint("#e6d2a8", { rough: 1 }), [x, -3.4 * size, z + 1], undefined, [19 * size, 4.4 * size, 13 * size]).castShadow = false;
  }
  bake(isles);

  // ---- Kapal ----
  const ship = group(root, [SHIP_FROM, 0, SHIP_Z], true);
  const hull = group(ship);
  const outline = new THREE.Shape();
  const beam = 3.5;
  outline.moveTo(-17, -beam + 0.7);
  outline.quadraticCurveTo(-17, -beam, -16.2, -beam);
  outline.lineTo(8, -beam);
  outline.bezierCurveTo(12.5, -beam, 15.5, -1.6, 17.6, 0);
  outline.bezierCurveTo(15.5, 1.6, 12.5, beam, 8, beam);
  outline.lineTo(-16.2, beam);
  outline.quadraticCurveTo(-17, beam, -17, beam - 0.7);
  outline.closePath();
  const lower = new THREE.ExtrudeGeometry(outline, { depth: 1.7, bevelEnabled: false, curveSegments: 14 });
  lower.rotateX(-Math.PI / 2);
  part(hull, lower, paint("#9a2a1e", { rough: 0.6 }), [0, -1.1, 0]);
  const upper = new THREE.ExtrudeGeometry(outline, { depth: DECK - 0.6, bevelEnabled: false, curveSegments: 14 });
  upper.rotateX(-Math.PI / 2);
  part(hull, upper, paint("#1f3350", { rough: 0.55 }), [0, 0.6, 0]);
  part(hull, G.box(33.2, 0.14, 0.05), paint("#f6eedd"), [-0.6, DECK - 0.22, beam + 0.01]).castShadow = false;
  part(hull, G.plane(5.2, 0.62), paint("#ffffff", { map: signTexture(ctx.fonts, ["SAMUDRA LESTARI"], { back: "#1f3350", ink: "#f6eedd", width: 768, height: 92 }), rough: 0.6 }), [-9.5, 2.1, beam + 0.012]).castShadow = false;
  // Anjungan.
  const white = paint("#f6f1e6", { rough: 0.6 });
  part(hull, G.rbox(4.4, 6.2, 6, 0.2, 2), white, [-13.6, DECK + 3.1, 0]);
  part(hull, G.rbox(5, 0.3, 7.6, 0.1, 1), white, [-13.4, DECK + 6.3, 0]);
  part(hull, G.rbox(3.2, 1.6, 5, 0.2, 2), white, [-13.5, DECK + 7.2, 0]);
  part(hull, G.box(0.06, 0.7, 4.5), paint("#1d2a33", { rough: 0.1, metal: 0.3 }), [-11.87, DECK + 7.3, 0]).castShadow = false;
  for (const y of [1.4, 3.1, 4.8]) part(hull, G.box(3.6, 0.5, 0.06), paint("#1d2a33", { rough: 0.1, metal: 0.3 }), [-13.6, DECK + y, 3.02]).castShadow = false;
  part(hull, G.rbox(1.8, 2.8, 1.8, 0.4, 3), paint("#d8281c", { rough: 0.5 }), [-15, DECK + 9.3, 0]);
  part(hull, G.rbox(1.86, 0.5, 1.86, 0.2, 2), paint("#fff4e2"), [-15, DECK + 9.9, 0]);
  part(hull, G.cyl(0.07, 0.09, 3.6, 6), white, [-12.6, DECK + 9.8, 0]);
  part(hull, G.box(0.1, 0.12, 2), white, [-12.6, DECK + 11, 0]);
  part(hull, G.capsule(0.5, 1.5), paint("#e8792b", { rough: 0.5 }), [-12.6, DECK + 1.3, 3.4], [0, 0, Math.PI / 2]);
  part(hull, G.cyl(0.07, 0.09, 4, 6), white, [15.4, DECK + 2, 0]);
  // Peti kemas di geladak. Satu tempat di baris dekat dikosongkan untuk peti ADFA.
  const [length, height, width] = BOX_SIZE;
  const stack = (x: number, z: number, tiers: number) => {
    for (let tier = 0; tier < tiers; tier += 1) {
      const tone = boxTones[Math.floor(roll() * boxTones.length)]!;
      part(hull, G.rbox(length, height - 0.06, width - 0.06, 0.05, 1), paint(tone, { rough: 0.6 }), [x, DECK + height / 2 + tier * height, z]);
      for (let rib = -3.4; rib < 3.6; rib += 0.85) part(hull, G.box(0.1, height - 0.5, 0.05), paint(tone, { rough: 0.8 }), [x + rib, DECK + height / 2 + tier * height, z + width / 2]).castShadow = false;
    }
  };
  stack(-6.3, -1.64, 2);
  stack(-6.3, 1.64, 2);
  stack(SLOT[0], -1.64, 2);
  stack(SLOT[0], 1.64, 1);
  stack(11.2, 0, 1);
  bake(hull);

  const cargo = buildContainer(ctx);
  cargo.setDoors(0);
  ship.add(cargo.node);

  // Buih di belakang dan di haluan kapal.
  const foam = canvasTexture(256, 64, (c, w, h) => {
    const fade = c.createLinearGradient(0, 0, w, 0);
    fade.addColorStop(0, "rgba(255,255,255,0)");
    fade.addColorStop(0.75, "rgba(255,255,255,0.55)");
    fade.addColorStop(1, "rgba(255,255,255,0.95)");
    c.fillStyle = fade;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(w, h * 0.3);
    c.lineTo(w, h * 0.7);
    c.lineTo(0, h);
    c.closePath();
    c.fill();
  });
  const wakePaint = new THREE.MeshBasicMaterial({ map: foam, transparent: true, depthWrite: false, opacity: 0 });
  const wake = new THREE.Mesh(G.plane(40, 13), wakePaint);
  wake.rotation.x = -Math.PI / 2;
  wake.position.set(-36, 0.06, 0);
  ship.add(wake);
  const bow = new THREE.Mesh(G.plane(9, 9), wakePaint);
  bow.rotation.set(-Math.PI / 2, 0, Math.PI);
  bow.position.set(15.5, 0.07, 0);
  bow.scale.set(1, 1.3, 1);
  ship.add(bow);

  return {
    root,
    update(frame) {
      const { p, time, shipX } = frame;
      waves.offset.set(time * 0.03, time * 0.05);
      water.color.copy(deep).lerp(dusk, ease(p, 0.78, 0.86));
      const speed = Math.min(1, Math.abs(shipAt(p + 0.002) - shipAt(p - 0.002)) / 4);
      ship.position.set(shipX, Math.sin(time * 0.9) * 0.08, SHIP_Z);
      ship.rotation.z = Math.sin(time * 0.7) * 0.006;
      wakePaint.opacity = speed * 0.8;
      wake.scale.x = 0.5 + speed * 0.6;
      // Peti ADFA turun dari derek ke tempatnya, lalu ikut berlayar.
      const lowered = ease(p, beat.crane[0] + 0.006, beat.crane[0] + 0.03);
      cargo.node.position.set(SLOT[0], lerp(HANG_Y, SLOT[1], lowered), SLOT[2]);
    },
  };
}

/** Pelabuhan Tanjung Priok: dermaga, derek, dan tumpukan peti kemas. */
export function buildPort(ctx: Ctx): Zone {
  const root = new THREE.Group();
  const still = group(root);
  const roll = dice(41);
  part(still, G.box(110, 3.4, 60), paint("#bdb7aa", { rough: 0.95 }), [312, -0.3, -32]);
  part(still, G.box(110, 0.04, 0.3), paint("#f2c230"), [312, 1.42, -2.6]).castShadow = false;
  for (let x = 262; x < 364; x += 5.5) {
    part(still, G.cyl(0.55, 0.55, 0.5, 14), paint("#1f1c1c", { rough: 0.9 }), [x, 0.75, -1.95], [Math.PI / 2, 0, 0]);
    if (x % 11 < 5.5) part(still, G.cyl(0.22, 0.3, 0.55, 10), paint("#f2c230"), [x + 2.4, 1.68, -3.3]);
  }
  for (const shift of [-34, 0, 34]) crane(still, [SHIP_FROM + SLOT[0] + shift, 1.4, -2], "#24405c");
  // Tumpukan peti kemas di lapangan.
  const [length, height, width] = BOX_SIZE;
  for (let row = 0; row < 3; row += 1) {
    for (let column = 0; column < 10; column += 1) {
      const tiers = 1 + Math.floor(roll() * 3);
      for (let tier = 0; tier < tiers; tier += 1) {
        part(still, G.rbox(length, height - 0.06, width - 0.06, 0.05, 1), paint(boxTones[Math.floor(roll() * boxTones.length)]!, { rough: 0.6 }), [266 + column * 9.4, 1.4 + height / 2 + tier * height, -21 - row * 4.2]);
      }
    }
  }
  // Gudang pelabuhan dengan papan nama.
  part(still, G.rbox(30, 8, 12, 0.2, 1), paint("#f6eedd", { rough: 0.8 }), [286, 5.4, -44]);
  part(still, G.rbox(31, 0.6, 13, 0.1, 1), paint("#d8281c"), [286, 9.6, -44]);
  part(still, G.plane(15, 2.6), paint("#ffffff", { map: signTexture(ctx.fonts, ["TANJUNG PRIOK", "Jakarta · Indonesia"], { back: "#f6eedd", ink: "#24405c", width: 1024, height: 178 }), rough: 0.8 }), [286, 6.6, -37.9]).castShadow = false;
  // Tiang lampu.
  for (const x of [274, 296, 318, 340]) {
    part(still, G.cyl(0.14, 0.2, 15, 8), paint("#8f979d", { metal: 0.6, rough: 0.4 }), [x, 8.9, -16]);
    part(still, G.rbox(2.4, 0.3, 0.7, 0.08, 1), paint("#57504d"), [x, 16.4, -16]);
  }
  // Gedung kota di kejauhan.
  for (let index = 0; index < 26; index += 1) {
    const tall = 14 + roll() * 34;
    part(still, G.box(6 + roll() * 6, tall, 6 + roll() * 5), paint(["#9fb0c2", "#b3c0cf", "#8fa3b8"][index % 3]!, { rough: 0.9 }), [246 + index * 5.2 + roll() * 3, tall / 2 + 1, -78 - roll() * 40]).castShadow = false;
  }
  bake(still);

  // Alat angkat derek: kereta, kabel, dan penjepit peti.
  const rig = group(root, [SHIP_FROM + SLOT[0], 0, SHIP_Z + SLOT[2]], true);
  const trolley = group(rig, [0, 19.0, 0]);
  part(trolley, G.rbox(3.8, 0.7, 2.6, 0.12, 1), paint("#f2c230", { rough: 0.55 }));
  part(trolley, G.rbox(1.3, 1.3, 1.3, 0.15, 1), paint("#1d2a33", { rough: 0.15, metal: 0.3 }), [2.1, -1, 0]);
  const spreader = group(rig, undefined, true);
  part(spreader, G.rbox(length + 0.1, 0.26, width + 0.1, 0.06, 1), paint("#f2c230", { rough: 0.55 }));
  part(spreader, G.rbox(2.2, 0.5, 1.4, 0.1, 1), paint("#57504d"), [0, 0.3, 0]);
  const cables = [-3.2, 3.2].flatMap((x) => [-1.1, 1.1].map((z) => part(rig, G.cyl(0.035, 0.035, 1, 5), paint("#2a2625"), [x, 0, z])));

  return {
    root,
    update(frame) {
      const { p } = frame;
      const lowered = ease(p, beat.crane[0] + 0.006, beat.crane[0] + 0.03);
      const lifted = ease(p, beat.crane[0] + 0.03, beat.crane[1] - 0.004);
      const boxTop = lerp(HANG_Y, SLOT[1], lowered) + height;
      const y = lerp(boxTop + 0.14, 16.5, lifted);
      spreader.position.y = y;
      for (const cable of cables) {
        cable.scale.y = 18.7 - y;
        cable.position.y = (18.7 + y) / 2;
      }
    },
  };
}
