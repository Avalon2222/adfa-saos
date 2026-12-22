import { products } from "../data/products.ts";
import type { Product } from "../data/products.ts";
import { addDays, dayIndex, seeded } from "./format.ts";

export type StockStatus = "tersedia" | "menipis" | "produksi";

export type StockRow = {
  sku: string;
  /** Karton siap kirim di gudang pabrik Cikarang. */
  factory: number;
  /** Karton di gudang distribusi Jeddah. */
  jeddah: number;
  /** Karton yang sedang di kapal menuju Jeddah, dan perkiraan tibanya. */
  sailing: number;
  sailingEta: string;
  status: StockStatus;
  /** Tanggal batch produksi berikutnya masuk gudang. */
  nextBatch: string;
  /** Isi gudang dibanding rata-ratanya, 0 sampai sekitar 1,3. */
  level: number;
};

const TRANSIT_DAYS = 21;

/**
 * Stok contoh yang berubah tiap hari tetapi selalu sama untuk tanggal yang sama.
 * Tiap produk punya siklus produksi sendiri: gudang penuh setelah batch baru masuk,
 * lalu turun pelan sampai batch berikutnya. Gudang Jeddah mengikuti siklus kapal.
 */
export function stockOf(product: Product, day: string): StockRow {
  const index = dayIndex(day);
  const cycle = 5 + Math.floor(seeded(`${product.sku}:siklus`) * 5);
  const phase = Math.floor(seeded(`${product.sku}:fase`) * cycle);
  const step = (((index + phase) % cycle) + cycle) % cycle;
  const level = (1.3 - (step / cycle) * 1.3) * (0.93 + seeded(`${product.sku}:${day}`) * 0.14);
  const factory = Math.max(12, Math.round((product.base * level) / 12) * 12);

  const voyage = 22 + Math.floor(seeded(`${product.sku}:kapal`) * 7);
  const voyagePhase = Math.floor(seeded(`${product.sku}:labuh`) * voyage);
  const voyageStep = (((index + voyagePhase) % voyage) + voyage) % voyage;
  const share = 0.18 + seeded(`${product.sku}:porsi`) * 0.1;
  const jeddah = Math.max(0, Math.round((product.base * share * (1.08 - voyageStep / voyage)) / 6) * 6);
  const onWater = voyageStep >= voyage - TRANSIT_DAYS;
  const sailing = onWater ? Math.round((product.base * share * 0.95) / 12) * 12 : 0;

  const ratio = factory / product.base;
  const status: StockStatus = ratio >= 0.5 ? "tersedia" : ratio >= 0.2 ? "menipis" : "produksi";
  return {
    sku: product.sku,
    factory,
    jeddah,
    sailing,
    sailingEta: addDays(day, voyage - voyageStep),
    status,
    nextBatch: addDays(day, cycle - step),
    level: ratio,
  };
}

export const stockBoard = (day: string): StockRow[] => products.map((product) => stockOf(product, day));

export function stockSummary(rows: StockRow[]) {
  return {
    factory: rows.reduce((sum, row) => sum + row.factory, 0),
    jeddah: rows.reduce((sum, row) => sum + row.jeddah, 0),
    sailing: rows.reduce((sum, row) => sum + row.sailing, 0),
    ready: rows.filter((row) => row.status === "tersedia").length,
    low: rows.filter((row) => row.status === "menipis").length,
    restock: rows.filter((row) => row.status === "produksi").length,
  };
}
