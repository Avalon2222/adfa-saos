import { productBySku, products } from "../data/products.ts";
import type { Product } from "../data/products.ts";
import { addDays, dayIndex, isDay, pick, seeded } from "./format.ts";

export type Chapter = "kebun" | "logistik" | "pabrik" | "kemas" | "ekspor" | "meja";

export type BatchStep = {
  id: string;
  chapter: Chapter;
  day: string;
  state: "selesai" | "berjalan" | "menunggu";
};

export type Batch = {
  code: string;
  product: Product;
  /** Tanggal masak, yang tercetak di kode batch. */
  made: string;
  line: string;
  farm: { block: string; grower: string };
  truck: string;
  kettle: number;
  brix: number;
  ph: number;
  cartons: number;
  container: string;
  seal: string;
  vessel: string;
  voyage: string;
  bestBefore: string;
  steps: BatchStep[];
  /** Tahap yang sedang berjalan. */
  now: BatchStep;
  /** Bagian pelayaran yang sudah ditempuh, 0 sampai 1. */
  sea: number;
  done: boolean;
};

/** Hari tiap tahap dihitung dari tanggal masak. */
const plan: { id: string; chapter: Chapter; offset: number }[] = [
  { id: "panen", chapter: "kebun", offset: -1 },
  { id: "angkut", chapter: "logistik", offset: 0 },
  { id: "masak", chapter: "pabrik", offset: 0 },
  { id: "uji", chapter: "pabrik", offset: 1 },
  { id: "kemas", chapter: "kemas", offset: 2 },
  { id: "muat", chapter: "kemas", offset: 4 },
  { id: "berlayar", chapter: "ekspor", offset: 6 },
  { id: "tiba", chapter: "ekspor", offset: 27 },
  { id: "bea", chapter: "ekspor", offset: 29 },
  { id: "gudang", chapter: "meja", offset: 31 },
  { id: "restoran", chapter: "meja", offset: 34 },
];

export const SAIL_START = 6;
export const SAIL_END = 27;
/** Kode yang lebih tua dari ini sudah tidak disimpan di sistem lacak. */
export const KEEP_DAYS = 150;

const growers = ["Pak Dadang", "Bu Euis", "Pak Asep", "Bu Nining", "Pak Ujang", "Bu Imas"];
const vessels = ["MV Samudra Lestari", "MV Nusa Bahari", "MV Selat Jaya", "MV Laut Teduh"];

export const batchPattern = /\bAS[-\s]?([TS]\d{2})[-\s]?(\d{6})[-\s]?([A-D])\b/i;

export function batchCode(sku: string, made: string, line: string): string {
  return `AS-${sku.toUpperCase()}-${made.slice(2, 4)}${made.slice(5, 7)}${made.slice(8, 10)}-${line.toUpperCase()}`;
}

export type BatchLookup = { ok: true; batch: Batch } | { ok: false; reason: "format" | "produk" | "tanggal" | "belum" | "lama" };

/**
 * Membaca kode batch, misalnya AS-T01-261204-B: produk T01, dimasak 4 Desember 2026, lini B.
 * Semua rincian diturunkan dari kode itu sendiri, jadi kode yang sama selalu memberi cerita yang sama.
 */
export function findBatch(text: string, today: string): BatchLookup {
  const match = batchPattern.exec(text.trim());
  if (!match) return { ok: false, reason: "format" };
  const product = productBySku(match[1]!);
  if (!product) return { ok: false, reason: "produk" };
  const digits = match[2]!;
  const made = `20${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4, 6)}`;
  if (!isDay(made)) return { ok: false, reason: "tanggal" };
  const age = dayIndex(today) - dayIndex(made);
  if (age < 0) return { ok: false, reason: "belum" };
  if (age > KEEP_DAYS) return { ok: false, reason: "lama" };
  const line = match[3]!.toUpperCase();
  const code = batchCode(product.sku, made, line);

  const steps: BatchStep[] = plan.map((item) => ({ id: item.id, chapter: item.chapter, day: addDays(made, item.offset), state: "menunggu" }));
  let current = 0;
  steps.forEach((step, index) => {
    if (dayIndex(step.day) <= dayIndex(today)) current = index;
  });
  const done = age >= plan.at(-1)!.offset;
  steps.forEach((step, index) => {
    step.state = index < current || done ? "selesai" : index === current ? "berjalan" : "menunggu";
  });

  const serial = String(100_000 + Math.floor(seeded(`${code}:peti`) * 899_999));
  return {
    ok: true,
    batch: {
      code,
      product,
      made,
      line,
      farm: {
        block: `${product.family === "tomat" ? "Lembang" : "Cikajang"} ${pick(["A", "B", "C", "D"], `${code}:blok`)}-${1 + Math.floor(seeded(`${code}:petak`) * 14)}`,
        grower: pick(growers, `${code}:petani`),
      },
      truck: `D ${8000 + Math.floor(seeded(`${code}:truk`) * 1999)} ${pick(["AF", "SA", "TS", "MK"], `${code}:plat`)}`,
      kettle: 1 + Math.floor(seeded(`${code}:ketel`) * 3),
      brix: Math.round((product.brix + (seeded(`${code}:brix`) - 0.5) * 0.8) * 10) / 10,
      ph: Math.round((product.ph + (seeded(`${code}:ph`) - 0.5) * 0.12) * 100) / 100,
      cartons: 240 + Math.floor(seeded(`${code}:karton`) * 14) * 60,
      container: `ADFU ${serial}-${Math.floor(seeded(`${code}:cek`) * 10)}`,
      seal: `SG${400_000 + Math.floor(seeded(`${code}:segel`) * 99_999)}`,
      vessel: pick(vessels, `${code}:kapal`),
      voyage: `${String(10 + Math.floor(seeded(`${code}:pelayaran`) * 80)).padStart(3, "0")}W`,
      bestBefore: addDays(made, Math.round(product.shelfMonths * 30.4)),
      steps,
      now: steps[done ? steps.length - 1 : current]!,
      sea: Math.min(1, Math.max(0, (age - SAIL_START) / (SAIL_END - SAIL_START))),
      done,
    },
  };
}

/** Tiga kode contoh yang selalu segar: sudah sampai, sedang berlayar, dan baru dikemas. */
export function sampleCodes(today: string): string[] {
  const choose = (seed: string, family: "tomat" | "sambal") => pick(products.filter((item) => item.family === family), seed).sku;
  return [
    batchCode("T01", addDays(today, -38), "B"),
    batchCode(choose("contoh-laut", "sambal"), addDays(today, -15), "A"),
    batchCode("T10", addDays(today, -3), "C"),
  ];
}
