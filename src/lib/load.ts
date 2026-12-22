import { productBySku } from "../data/products.ts";
import type { Product } from "../data/products.ts";

export type Line = { sku: string; cartons: number };

export type ContainerKind = "lcl" | "20gp" | "40gp" | "40hc";

/** Ruang yang benar-benar terpakai (sekitar 85% volume dalam) dan batas muatan tiap peti kemas. */
export const containers: Record<Exclude<ContainerKind, "lcl">, { cbm: number; kg: number }> = {
  "20gp": { cbm: 28, kg: 21_700 },
  "40gp": { cbm: 57, kg: 26_500 },
  "40hc": { cbm: 65, kg: 26_500 },
};

/** Pesanan ekspor paling sedikit, campur produk boleh. */
export const MIN_CARTONS = 100;
export const MAX_CARTONS = 20_000;

export const cartonCbm = (product: Product): number => (product.carton[0] * product.carton[1] * product.carton[2]) / 1_000_000;

/** Jumlah karton per palet 100 x 120 cm, tinggi muatan sampai 135 cm, berat sampai 900 kg. */
export function perPallet(product: Product): number {
  const [length, width, height] = product.carton;
  const along = Math.floor(120 / length) * Math.floor(100 / width);
  const across = Math.floor(120 / width) * Math.floor(100 / length);
  const stacked = Math.max(along, across) * Math.floor(135 / height);
  return Math.max(1, Math.min(stacked, Math.floor(900 / product.cartonKg)));
}

export type LoadPlan = {
  lines: { product: Product; cartons: number }[];
  cartons: number;
  units: number;
  kg: number;
  cbm: number;
  pallets: number;
  kind: ContainerKind;
  /** Jumlah peti kemas. Nol untuk kiriman LCL. */
  count: number;
  /** Seberapa penuh peti kemas terakhir, 0 sampai 1. */
  fill: number;
  /** Yang lebih dulu habis: ruang atau batas berat. */
  limit: "ruang" | "berat";
  meetsMinimum: boolean;
};

export function cleanLines(lines: Line[]): { product: Product; cartons: number }[] {
  const merged = new Map<string, number>();
  for (const line of lines) {
    const product = productBySku(line.sku);
    const cartons = Math.floor(Number(line.cartons));
    if (!product || !Number.isFinite(cartons) || cartons <= 0) continue;
    merged.set(product.sku, Math.min(MAX_CARTONS, (merged.get(product.sku) ?? 0) + cartons));
  }
  return [...merged].map(([sku, cartons]) => ({ product: productBySku(sku)!, cartons }));
}

/**
 * Menghitung muatan sebuah pesanan: berat, volume, palet, dan peti kemas yang cocok.
 * Kiriman kecil berangkat sebagai LCL (berbagi peti kemas), sisanya memakai peti kemas
 * terkecil yang masih muat baik dari sisi ruang maupun berat.
 */
export function planLoad(input: Line[]): LoadPlan {
  const lines = cleanLines(input);
  const cartons = lines.reduce((sum, line) => sum + line.cartons, 0);
  const units = lines.reduce((sum, line) => sum + line.cartons * line.product.perCarton, 0);
  const kg = lines.reduce((sum, line) => sum + line.cartons * line.product.cartonKg, 0);
  const cbm = lines.reduce((sum, line) => sum + line.cartons * cartonCbm(line.product), 0);
  const pallets = Math.max(0, Math.ceil(lines.reduce((sum, line) => sum + line.cartons / perPallet(line.product), 0) - 1e-9));

  let kind: ContainerKind = "lcl";
  let count = 0;
  let fill = Math.max(cbm / 10, kg / 6_000);
  let limit: LoadPlan["limit"] = cbm / 10 >= kg / 6_000 ? "ruang" : "berat";
  if (cbm > 10 || kg > 6_000) {
    const fits = (Object.keys(containers) as (keyof typeof containers)[]).find((key) => cbm <= containers[key].cbm && kg <= containers[key].kg);
    kind = fits ?? "40hc";
    const box = containers[kind];
    const need = Math.max(cbm / box.cbm, kg / box.kg);
    count = Math.max(1, Math.ceil(need - 1e-9));
    fill = need - (count - 1);
    limit = cbm / box.cbm >= kg / box.kg ? "ruang" : "berat";
  }
  return { lines, cartons, units, kg, cbm, pallets, kind, count, fill: Math.min(1, Math.max(0, fill)), limit, meetsMinimum: cartons >= MIN_CARTONS };
}

/** Karton satu produk yang muat dalam sebuah peti kemas, dibatasi ruang maupun berat. */
export function cartonsThatFit(product: Product, kind: Exclude<ContainerKind, "lcl">): number {
  const box = containers[kind];
  return Math.floor(Math.min(box.cbm / cartonCbm(product), box.kg / product.cartonKg));
}
