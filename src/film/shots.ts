/**
 * Daftar foto adegan dan cara berpindah di antaranya. Murni data dan hitungan,
 * tanpa WebGL, supaya urutannya bisa diuji.
 */
import type { ChapterId } from "./timeline.ts";
import { clamp01 } from "./timeline.ts";

/** Cara sebuah foto masuk menggantikan foto sebelumnya. */
export type Cut = "larut" | "sapu" | "dalam" | "iris" | "tutup" | "buka";
export type Effect = "air" | "uap";

export type Shot = {
  id: string;
  chapter: ChapterId;
  from: number;
  to: number;
  enter: Cut;
  /** Setengah lebar perpindahan masuk, dalam satuan p. */
  blend: number;
  /** Kamera bergerak pelan selama foto terlihat: zoom awal dan akhir. */
  zoom: [number, number];
  /** Geser awal dan akhir, dalam pecahan lebar dan tinggi foto: [x0, y0, x1, y1]. */
  pan: [number, number, number, number];
  /** Geser khusus foto potret, bila komposisinya berbeda dari foto lanskap. */
  panTall?: [number, number, number, number];
  /** Rentang mendatar foto lanskap (pecahan lebar) yang dijaga tetap terlihat di layar yang lebih sempit dari fotonya. */
  keep?: [number, number];
  /** Kekuatan kesan kedalaman saat kursor bergerak. */
  depth: number;
  /** Benda dekat membesar lebih cepat daripada latar selama foto terlihat. */
  dolly: number;
  /** Arah sapuan dalam derajat (untuk "sapu") atau titik pusat (untuk "iris"). */
  angle?: number;
  centre?: [number, number];
  effect?: Effect;
};

const BLEND = 0.011;

type Draft = Omit<Shot, "blend" | "depth" | "dolly" | "pan"> & Partial<Pick<Shot, "blend" | "depth" | "dolly" | "pan">>;

const drafts: Draft[] = [
  { id: "kebun", chapter: "kebun", from: 0, to: 0.07, enter: "larut", zoom: [1.06, 1.2], pan: [0, 0.01, 0, -0.012] },
  { id: "petik", chapter: "kebun", from: 0.07, to: 0.128, enter: "dalam", zoom: [1.16, 1.07], pan: [-0.012, 0, 0.012, 0], depth: 1.25 },
  { id: "cabai", chapter: "kebun", from: 0.128, to: 0.188, enter: "sapu", angle: 12, zoom: [1.07, 1.16], pan: [0.012, 0.006, -0.01, -0.006], depth: 1.25 },
  { id: "jalan", chapter: "logistik", from: 0.188, to: 0.252, enter: "larut", zoom: [1.07, 1.22], pan: [0.012, -0.008, -0.022, 0.012] },
  { id: "truk", chapter: "logistik", from: 0.252, to: 0.316, enter: "sapu", angle: 165, zoom: [1.24, 1.08], pan: [-0.03, 0.02, 0.022, -0.012], depth: 0.7 },
  { id: "cuci", chapter: "pabrik", from: 0.316, to: 0.372, enter: "dalam", zoom: [1.06, 1.18], pan: [0, -0.012, 0, 0.014], depth: 1.2 },
  { id: "ketel", chapter: "pabrik", from: 0.372, to: 0.42, enter: "sapu", angle: 0, zoom: [1.15, 1.06], pan: [-0.014, 0.006, 0.012, 0], effect: "uap" },
  { id: "lini", chapter: "pabrik", from: 0.42, to: 0.47, enter: "sapu", angle: 180, zoom: [1.06, 1.17], pan: [0.02, 0, -0.022, 0], depth: 1.2 },
  { id: "produk", chapter: "pabrik", from: 0.47, to: 0.548, enter: "iris", centre: [0.5, 0.5], zoom: [1.1, 1.045], pan: [0, 0.008, 0, 0], depth: 0.5, dolly: 0 },
  { id: "gudang", chapter: "kemas", from: 0.548, to: 0.598, enter: "larut", zoom: [1.06, 1.18], pan: [-0.012, 0, 0.014, -0.006] },
  { id: "muat", chapter: "kemas", from: 0.598, to: 0.645, enter: "sapu", angle: 8, zoom: [1.07, 1.17], pan: [0.02, 0, -0.02, 0.004] },
  { id: "peti", chapter: "kemas", from: 0.645, to: 0.683, enter: "dalam", zoom: [1.2, 1.06], pan: [0, 0, 0, 0], depth: 1.2 },
  { id: "pintu", chapter: "kemas", from: 0.683, to: 0.697, enter: "tutup", blend: 0.0055, zoom: [1.03, 1.03], pan: [0, 0, 0, 0], depth: 0, dolly: 0 },
  { id: "pelabuhan", chapter: "ekspor", from: 0.697, to: 0.745, enter: "buka", blend: 0.0055, zoom: [1.2, 1.07], pan: [0.012, 0.012, -0.012, -0.008] },
  { id: "kapal", chapter: "ekspor", from: 0.745, to: 0.834, enter: "larut", zoom: [1.08, 1.2], pan: [0.03, 0, -0.03, 0], depth: 0.8, effect: "air" },
  { id: "masjid", chapter: "ekspor", from: 0.834, to: 0.866, enter: "larut", zoom: [1.07, 1.15], pan: [-0.012, 0.008, 0.01, 0], effect: "air" },
  { id: "korniche", chapter: "meja", from: 0.866, to: 0.896, enter: "sapu", angle: 180, zoom: [1.14, 1.06], pan: [0.014, 0, -0.012, 0], effect: "air" },
  { id: "hidangan", chapter: "meja", from: 0.896, to: 0.94, enter: "dalam", zoom: [1.07, 1.18], pan: [-0.014, -0.006, 0.014, 0.008], depth: 1.25 },
  { id: "meja", chapter: "meja", from: 0.94, to: 1, enter: "larut", zoom: [1.13, 1.05], pan: [0.04, 0.02, 0.022, 0.004], panTall: [0.1, 0.08, 0.1, 0.08], keep: [0.3, 0.915], depth: 1.25 },
];

export const shots: Shot[] = drafts.map((draft) => ({ blend: BLEND, depth: 1, dolly: 0.05, pan: [0, 0, 0, 0], ...draft }));

export type Frame = {
  /** Foto yang sedang terlihat, dan foto yang sedang masuk (sama dengan a saat tidak berpindah). */
  a: number;
  b: number;
  /** 0 saat hanya a, 1 saat b sudah menggantikan sepenuhnya. */
  mix: number;
  cut: Cut;
};

/** Foto mana yang terlihat di posisi p, dan seberapa jauh perpindahannya. */
export function frameAt(p: number): Frame {
  const x = clamp01(p);
  let index = shots.length - 1;
  for (let i = 0; i < shots.length; i += 1) {
    if (x < shots[i]!.to) {
      index = i;
      break;
    }
  }
  const shot = shots[index]!;
  if (index > 0 && x < shot.from + shot.blend) {
    return { a: index - 1, b: index, mix: clamp01((x - (shot.from - shot.blend)) / (2 * shot.blend)), cut: shot.enter };
  }
  const next = shots[index + 1];
  if (next && x > shot.to - next.blend) {
    return { a: index, b: index + 1, mix: clamp01((x - (shot.to - next.blend)) / (2 * next.blend)), cut: next.enter };
  }
  return { a: index, b: index, mix: 0, cut: shot.enter };
}

/** Posisi kamera sebuah foto di p: zoom dan geser, sudah termasuk masa perpindahan masuk dan keluar. */
export function cameraAt(index: number, p: number, tall = false): { zoom: number; x: number; y: number; t: number } {
  const shot = shots[index]!;
  const pan = (tall && shot.panTall) || shot.pan;
  const next = shots[index + 1];
  const start = shot.from - (index > 0 ? shot.blend : 0);
  const end = shot.to + (next ? next.blend : 0);
  const t = clamp01((p - start) / (end - start));
  return {
    t,
    zoom: shot.zoom[0] + (shot.zoom[1] - shot.zoom[0]) * t,
    x: pan[0] + (pan[2] - pan[0]) * t,
    y: pan[1] + (pan[3] - pan[1]) * t,
  };
}

/**
 * Geser mendatar yang menjaga rentang `keep` tetap di dalam layar. `half` adalah setengah lebar foto
 * yang terlihat. Bila rentangnya lebih lebar dari layar, tengah rentang yang dipakai.
 */
export function keepInView(x: number, half: number, keep?: [number, number]): number {
  if (!keep) return x;
  const least = keep[1] - half - 0.5;
  const most = keep[0] + half - 0.5;
  if (least > most) return (least + most) / 2;
  return Math.max(least, Math.min(most, x));
}

/** Foto yang dipakai untuk keterangan pada mode tanpa gerak. */
export const stillFor: Record<string, string> = {
  kebun: "petik",
  logistik: "truk",
  pabrik: "lini",
  produk: "produk",
  kemas: "muat",
  ekspor: "kapal",
  jeddah: "masjid",
  meja: "meja",
};
