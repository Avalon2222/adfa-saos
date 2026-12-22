import type { V3 } from "./kit.ts";

/** Letak benda yang dipakai lebih dari satu babak. */
export const TOMATO_ROW_Z = -2;
export const CHILI_ROW_Z = 1.2;
export const heroTomatoPlants = [-2.9, -1.45, 0, 1.45, 2.9];
export const heroChiliPlants = [-2.2, -0.75, 0.7, 2.15];

export const crateHome: V3[] = [
  [-1.55, 0, 5.3],
  [1.25, 0, 5.3],
  [3.95, 0, 5.75],
];

/** Sumbu lini produksi di dalam pabrik. */
export const LINE_Z = -4;
export const FACTORY_FROM = 140;
export const FACTORY_TO = 238;
/** Peti kemas ADFA: di pabrik dan saat tergantung di derek pelabuhan. */
export const BOX_AT_FACTORY: V3 = [232.4, 0.05, -4];
export const BOX_SIZE: V3 = [8, 3.4, 3.2];
export const SHIP_Z = 4;
/** Tinggi daratan Jeddah di atas permukaan laut. */
export const SHORE_Y = 1.2;
/** Meja utama di rumah makan. */
export const TABLE: V3 = [870.5, SHORE_Y, -15.2];
/** Bangunan rumah makan: batas kiri, kanan, depan, belakang, dan tinggi dindingnya. */
export const HOUSE = { left: 861, right: 880, front: -6, back: -24, height: 7.6 } as const;
