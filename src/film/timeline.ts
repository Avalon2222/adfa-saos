/**
 * Alur waktu adegan scroll. Semua angka p adalah posisi scroll di dalam adegan, 0 sampai 1.
 * Berkas ini murni hitungan supaya bisa dipakai antarmuka dan diuji.
 */

export type ChapterId = "kebun" | "logistik" | "pabrik" | "kemas" | "ekspor" | "meja";

export const chapters: { id: ChapterId; from: number; to: number }[] = [
  { id: "kebun", from: 0, to: 0.188 },
  { id: "logistik", from: 0.188, to: 0.316 },
  { id: "pabrik", from: 0.316, to: 0.548 },
  { id: "kemas", from: 0.548, to: 0.697 },
  { id: "ekspor", from: 0.697, to: 0.866 },
  { id: "meja", from: 0.866, to: 1 },
];

export function chapterAt(p: number): number {
  for (let index = chapters.length - 1; index >= 0; index -= 1) if (p >= chapters[index]!.from) return index;
  return 0;
}

export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

/** Rentang pelayaran Tanjung Priok ke Jeddah, selama foto kapal di tengah laut terlihat. */
export const SAIL: readonly [number, number] = [0.752, 0.828];

/** Seberapa jauh kapal sudah berlayar, 0 di Tanjung Priok sampai 1 di Jeddah. */
export const voyage = (p: number) => clamp01((p - SAIL[0]) / (SAIL[1] - SAIL[0]));
