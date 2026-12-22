/**
 * Alur waktu adegan scroll. Semua angka p adalah posisi scroll di dalam adegan, 0 sampai 1.
 * Berkas ini murni hitungan, tanpa pustaka 3D, supaya bisa dipakai antarmuka dan diuji.
 */

export type ChapterId = "kebun" | "logistik" | "pabrik" | "kemas" | "ekspor" | "meja";

export const chapters: { id: ChapterId; from: number; to: number }[] = [
  { id: "kebun", from: 0, to: 0.185 },
  { id: "logistik", from: 0.185, to: 0.315 },
  { id: "pabrik", from: 0.315, to: 0.548 },
  { id: "kemas", from: 0.548, to: 0.69 },
  { id: "ekspor", from: 0.69, to: 0.866 },
  { id: "meja", from: 0.866, to: 1 },
];

export function chapterAt(p: number): number {
  for (let index = chapters.length - 1; index >= 0; index -= 1) if (p >= chapters[index]!.from) return index;
  return 0;
}

/** Rentang tiap kejadian di dalam adegan. */
export const beat = {
  pick: [0.05, 0.158],
  load: [0.158, 0.196],
  curtain: [0.19, 0.206],
  drive: [0.2, 0.318],
  unload: [0.318, 0.345],
  line: [0.33, 0.47],
  show: [0.468, 0.535],
  box: [0.552, 0.598],
  pallet: [0.598, 0.64],
  wrap: [0.638, 0.648],
  stuff: [0.648, 0.668],
  doors: [0.666, 0.679],
  /** Titik potong: logo peti kemas memenuhi layar, lalu adegan pindah ke pelabuhan. */
  cut: 0.69,
  crane: [0.692, 0.735],
  sail: [0.732, 0.825],
  dock: [0.825, 0.866],
  enter: [0.866, 0.902],
  pour: [0.912, 0.968],
} as const;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
export const between = (p: number, range: readonly [number, number]) => clamp01((p - range[0]) / (range[1] - range[0]));

/** Gerak yang berangkat pelan, melaju rata, lalu berhenti pelan. */
export function glide(t: number, soft = 0.18): number {
  const x = clamp01(t);
  const peak = 1 / (1 - soft);
  if (x < soft) return (peak * x * x) / (2 * soft);
  if (x > 1 - soft) return 1 - (peak * (1 - x) * (1 - x)) / (2 * soft);
  return peak * (x - soft / 2);
}

export const TRUCK_FROM = 9;
export const TRUCK_TO = 132.2;
export const ROAD_Z = 8.6;
export const YARD_Z = 2.4;

/** Posisi truk di sepanjang jalan, dari kebun sampai halaman pabrik. */
export function truckAt(p: number): { x: number; z: number; turn: number } {
  const x = TRUCK_FROM + glide(between(p, beat.drive)) * (TRUCK_TO - TRUCK_FROM);
  const bend = (value: number) => {
    const t = clamp01((value - 112) / 16);
    return ROAD_Z + (YARD_Z - ROAD_Z) * t * t * (3 - 2 * t);
  };
  const z = bend(x);
  return { x, z, turn: Math.atan2(-(bend(x + 0.5) - bend(x - 0.5)), 1) };
}

export const SHIP_FROM = 306;
export const SHIP_TO = 840;

export function shipAt(p: number): number {
  return SHIP_FROM + glide(between(p, [beat.sail[0], beat.dock[0] + 0.012]), 0.22) * (SHIP_TO - SHIP_FROM);
}

/** Bagian pelayaran yang sudah ditempuh, untuk peta rute di layar. */
export const voyage = (p: number) => clamp01((shipAt(p) - SHIP_FROM) / (SHIP_TO - SHIP_FROM));

type V3 = [number, number, number];

export type CameraKey = {
  p: number;
  pos: V3;
  look: V3;
  /** Posisi untuk layar tegak (ponsel). Kalau kosong, dihitung dari pos. */
  tall?: { pos: V3; look: V3 };
  /** Kamera menempel pada truk atau kapal: pos dan look dihitung dari posisinya. */
  ride?: "truk" | "kapal";
  /** Kamera melompat dari kunci ini ke kunci berikutnya tanpa gerak peralihan. */
  cut?: boolean;
};

export const cameraKeys: CameraKey[] = [
  // Pembuka: matahari terbit di atas kebun.
  { p: 0, pos: [-9, 6.2, 27], look: [1.5, 2.6, -6], tall: { pos: [-6, 8.5, 33], look: [0.5, 2.4, -6] } },
  { p: 0.05, pos: [-4.2, 3.6, 16.5], look: [0.4, 1.3, -1], tall: { pos: [-2.2, 5.2, 21], look: [0.2, 1.2, -1] } },
  // Petik: dekat dengan tanaman dan peti.
  { p: 0.105, pos: [1.4, 2.7, 11.6], look: [-0.1, 1.15, 0.4], tall: { pos: [0.6, 4.2, 15.8], look: [0, 1.1, 1] } },
  { p: 0.158, pos: [3.6, 3.2, 14.2], look: [1.6, 1.0, 3.6], tall: { pos: [1.6, 4.9, 19.5], look: [0.8, 1.0, 3.6] } },
  // Muat ke truk.
  { p: 0.196, pos: [12.5, 3.6, 21.5], look: [7.2, 1.7, 7.6], tall: { pos: [9.5, 5.6, 29], look: [7.4, 1.8, 7.6] } },
  // Jalan: kamera menempel truk.
  { p: 0.225, ride: "truk", pos: [7.5, 3.0, 13.2], look: [0.4, 1.7, 0], tall: { pos: [5.5, 4.4, 20.5], look: [0, 1.8, 0] } },
  { p: 0.262, ride: "truk", pos: [-1.5, 6.4, 19], look: [2.2, 1.4, -1.5], tall: { pos: [-1, 8.6, 27], look: [1.2, 1.6, -1] } },
  { p: 0.298, ride: "truk", pos: [9, 4.2, 15.5], look: [1.5, 1.8, -0.5], tall: { pos: [6, 6.4, 24], look: [1, 2, -0.5] } },
  // Tiba di pabrik, bongkar, lalu masuk mengikuti lini.
  { p: 0.33, pos: [133.5, 5.2, 20], look: [138.5, 2.4, -2.5], tall: { pos: [134.5, 7.6, 28], look: [137.5, 2.6, -2.5] } },
  { p: 0.365, pos: [147.5, 4.4, 10.5], look: [149.5, 1.9, -4], tall: { pos: [148.5, 6.2, 16.5], look: [149, 2, -4] } },
  { p: 0.4, pos: [160, 5.2, 11.5], look: [163.5, 2.7, -4.6], tall: { pos: [162, 7.2, 19], look: [163, 2.9, -4.6] } },
  { p: 0.43, pos: [172.5, 5.4, 12.5], look: [174, 2.9, -5], tall: { pos: [173, 7.6, 20.5], look: [173.5, 3, -5] } },
  { p: 0.458, pos: [186.5, 3.5, 5.4], look: [189, 1.9, -4], tall: { pos: [188.5, 5, 10.5], look: [189, 2, -4] } },
  // Dua puluh produk.
  { p: 0.488, pos: [203.4, 4.9, 11.4], look: [205, 3.45, -4], tall: { pos: [201.4, 5.2, 13.5], look: [201.7, 3.5, -4] } },
  { p: 0.535, pos: [206.6, 4.6, 11], look: [205, 3.4, -4], tall: { pos: [208.6, 5.2, 13.5], look: [208.3, 3.5, -4] } },
  // Pengemasan.
  { p: 0.568, pos: [213.5, 4.4, 5.6], look: [216.2, 1.9, -4], tall: { pos: [215.4, 5.8, 10.5], look: [216.2, 2, -4] } },
  { p: 0.615, pos: [219.5, 5.2, 7.6], look: [223.4, 2.2, -4], tall: { pos: [222.6, 6.6, 13.5], look: [223.4, 2.3, -4] } },
  { p: 0.655, pos: [220.5, 4.6, 8.4], look: [228.5, 2.3, -4], tall: { pos: [224.5, 6.2, 15], look: [228, 2.4, -4] } },
  { p: 0.679, pos: [229.5, 3.2, 9.5], look: [232.4, 1.9, -2.5], tall: { pos: [232, 3.4, 12.5], look: [232.4, 1.9, -2.5] } },
  { p: 0.6895, pos: [232.4, 1.8, 1.6], look: [232.4, 1.8, -2.5], tall: { pos: [232.4, 1.8, 0.3], look: [232.4, 1.8, -2.5] }, cut: true },
  // Pelabuhan: logo yang sama, kali ini tergantung di derek.
  { p: 0.6905, pos: [308.4, 14, 11.25], look: [308.4, 14, 7.25], tall: { pos: [308.4, 14, 9.95], look: [308.4, 14, 7.25] } },
  { p: 0.713, pos: [316, 11.5, 33], look: [307.5, 8.6, 3], tall: { pos: [312, 13, 50], look: [308, 9.4, 3] } },
  { p: 0.735, pos: [324, 8, 40], look: [308, 5.8, 2], tall: { pos: [315, 11.5, 58], look: [308, 7, 2] } },
  // Berlayar: kamera menempel kapal.
  { p: 0.765, ride: "kapal", pos: [15, 6, 30], look: [1, 3.8, 0], tall: { pos: [8, 9, 46], look: [0, 4.4, 0] } },
  { p: 0.798, ride: "kapal", pos: [-20, 15, 34], look: [3, 2.5, -3], tall: { pos: [-12, 19, 50], look: [2, 3.6, -2] } },
  { p: 0.826, ride: "kapal", pos: [4, 9, 42], look: [12, 4.5, -12], tall: { pos: [6, 12, 58], look: [9, 5.5, -12] } },
  // Jeddah: kota terlihat utuh, lalu kamera mendekati rumah makan di tepi laut dan masuk lewat lengkung pintunya.
  { p: 0.848, pos: [862, 13, 74], look: [874, 7, -10], tall: { pos: [868, 17, 104], look: [872, 8, -10] } },
  { p: 0.866, pos: [870.5, 6.6, 24], look: [870.5, 4.5, -8], tall: { pos: [870.5, 8, 34], look: [870.5, 5, -8] } },
  { p: 0.884, pos: [870.5, 4.5, 1.5], look: [870.5, 3.8, -14], tall: { pos: [870.5, 4.8, 3.5], look: [870.5, 3.8, -14] } },
  { p: 0.897, pos: [871, 4.5, -5.6], look: [870.5, 3.1, -15.2], tall: { pos: [870.8, 4.9, -4.4], look: [870.5, 3.1, -15.2] } },
  { p: 0.912, pos: [873.3, 4.9, -9.8], look: [870.6, 2.2, -14.9], tall: { pos: [872.2, 6.4, -7], look: [870.6, 2.3, -14.9] } },
  { p: 0.94, pos: [872.5, 4.1, -11.3], look: [870.6, 2.2, -14.8], tall: { pos: [871.9, 5.6, -8.6], look: [870.6, 2.3, -14.8] } },
  { p: 0.968, pos: [871.7, 3.6, -11.9], look: [870.6, 2.15, -14.8], tall: { pos: [871.3, 5.1, -9.4], look: [870.6, 2.25, -14.8] } },
  { p: 1, pos: [870.75, 3.1, -12.2], look: [870.3, 2.18, -14.8], tall: { pos: [870.8, 4.4, -9.9], look: [870.6, 2.3, -14.85] } },
];

export type LightKey = {
  p: number;
  skyTop: string;
  skyLow: string;
  fog: [number, number];
  sun: string;
  sunPower: number;
  sunDir: V3;
  /** Arah matahari yang terlihat di langit. */
  glowDir: V3;
  glow: number;
  hemiSky: string;
  hemiGround: string;
  hemiPower: number;
  env: number;
  /** Lampu dalam ruang dan lampu jalan, 0 sampai 1. */
  lamps: number;
};

export const lightKeys: LightKey[] = [
  { p: 0, skyTop: "#7fb6e6", skyLow: "#ffd6a2", fog: [70, 260], sun: "#ffcf9a", sunPower: 2.5, sunDir: [-0.72, 0.4, 0.42], glowDir: [-0.3, 0.13, -1], glow: 1, hemiSky: "#ffe9cf", hemiGround: "#7a8a4f", hemiPower: 1.05, env: 0.35, lamps: 0 },
  { p: 0.17, skyTop: "#6db1ea", skyLow: "#ffe6c2", fog: [80, 300], sun: "#ffe2bd", sunPower: 2.8, sunDir: [-0.6, 0.6, 0.5], glowDir: [-0.3, 0.3, -1], glow: 0.7, hemiSky: "#fff3e0", hemiGround: "#7e9152", hemiPower: 1.15, env: 0.4, lamps: 0 },
  { p: 0.26, skyTop: "#5aa9ea", skyLow: "#dff0fa", fog: [90, 340], sun: "#fff3df", sunPower: 3, sunDir: [-0.45, 0.85, 0.45], glowDir: [-0.2, 0.7, -1], glow: 0.25, hemiSky: "#f4f8ff", hemiGround: "#84955a", hemiPower: 1.2, env: 0.45, lamps: 0 },
  { p: 0.34, skyTop: "#5aa9ea", skyLow: "#e6f1f8", fog: [90, 340], sun: "#fff3df", sunPower: 2.7, sunDir: [-0.4, 0.9, 0.55], glowDir: [-0.2, 0.8, -1], glow: 0.1, hemiSky: "#fbf7ef", hemiGround: "#b9b3a6", hemiPower: 1.35, env: 0.6, lamps: 0.5 },
  { p: 0.68, skyTop: "#5aa9ea", skyLow: "#e6f1f8", fog: [90, 340], sun: "#fff0d8", sunPower: 2.7, sunDir: [-0.4, 0.9, 0.55], glowDir: [-0.2, 0.8, -1], glow: 0.1, hemiSky: "#fbf7ef", hemiGround: "#b9b3a6", hemiPower: 1.35, env: 0.6, lamps: 0.5 },
  { p: 0.692, skyTop: "#559fe0", skyLow: "#f9e4c2", fog: [110, 420], sun: "#ffe4ba", sunPower: 2.9, sunDir: [-0.62, 0.55, 0.52], glowDir: [-0.5, 0.3, -1], glow: 0.6, hemiSky: "#fdf2df", hemiGround: "#5d8794", hemiPower: 1.1, env: 0.5, lamps: 0 },
  { p: 0.76, skyTop: "#4f86cc", skyLow: "#ffcf9c", fog: [70, 250], sun: "#ffc890", sunPower: 2.7, sunDir: [-0.72, 0.36, 0.42], glowDir: [0.25, 0.17, -1], glow: 1, hemiSky: "#ffe3c4", hemiGround: "#4f7d8f", hemiPower: 1, env: 0.5, lamps: 0 },
  { p: 0.8, skyTop: "#3f5fa8", skyLow: "#ff9f6b", fog: [70, 250], sun: "#ff9a60", sunPower: 2.2, sunDir: [0.55, 0.2, -0.3], glowDir: [0.42, 0.07, -1], glow: 1.25, hemiSky: "#ffc7a0", hemiGround: "#46627f", hemiPower: 0.95, env: 0.42, lamps: 0.2 },
  { p: 0.85, skyTop: "#27306b", skyLow: "#e8805f", fog: [90, 360], sun: "#ff8d5e", sunPower: 1.3, sunDir: [0.5, 0.22, 0.4], glowDir: [0.5, 0.02, -1], glow: 1, hemiSky: "#c99fb4", hemiGround: "#4c4a6b", hemiPower: 0.95, env: 0.4, lamps: 1 },
  { p: 0.893, skyTop: "#1b1730", skyLow: "#4a2a2c", fog: [60, 200], sun: "#ffb27a", sunPower: 0.7, sunDir: [0.3, 0.9, 0.5], glowDir: [0.5, -0.1, -1], glow: 0, hemiSky: "#ffd9ae", hemiGround: "#5a3a2a", hemiPower: 0.55, env: 0.45, lamps: 1 },
  { p: 1, skyTop: "#1b1730", skyLow: "#4a2a2c", fog: [60, 200], sun: "#ffb27a", sunPower: 0.7, sunDir: [0.3, 0.9, 0.5], glowDir: [0.5, -0.1, -1], glow: 0, hemiSky: "#ffd9ae", hemiGround: "#5a3a2a", hemiPower: 0.55, env: 0.45, lamps: 1 },
];
