import { ports } from "../data/ports.ts";
import { productBySku } from "../data/products.ts";
import { MAX_CARTONS } from "./load.ts";
import type { Line } from "./load.ts";

export type Incoterm = "FOB" | "CFR" | "CIF";
export type Quote = { lines: Line[]; port: string; incoterm: Incoterm };

export const incoterms: Incoterm[] = ["FOB", "CFR", "CIF"];
export const emptyQuote: Quote = { lines: [], port: "jeddah", incoterm: "CIF" };
const KEY = "adfa-saos-quote:v1";

/** Merapikan isi penawaran: produk harus ada, jumlah karton bilangan bulat yang wajar. */
export function tidyQuote(input: unknown): Quote {
  const raw = (input ?? {}) as Partial<Quote>;
  const seen = new Set<string>();
  const lines: Line[] = [];
  for (const line of Array.isArray(raw.lines) ? raw.lines : []) {
    const product = productBySku(String(line?.sku ?? ""));
    const cartons = Math.floor(Number(line?.cartons));
    if (!product || seen.has(product.sku) || !Number.isFinite(cartons) || cartons <= 0) continue;
    seen.add(product.sku);
    lines.push({ sku: product.sku, cartons: Math.min(MAX_CARTONS, cartons) });
  }
  return {
    lines,
    port: ports.some((port) => port.id === raw.port) ? raw.port! : emptyQuote.port,
    incoterm: incoterms.includes(raw.incoterm as Incoterm) ? (raw.incoterm as Incoterm) : emptyQuote.incoterm,
  };
}

/** Isi penawaran dalam bentuk tautan: ?rfq=T01:200,S01:150&port=jeddah&inc=CIF */
export function shareQuery(quote: Quote): string {
  const params = new URLSearchParams();
  params.set("rfq", quote.lines.map((line) => `${line.sku}:${line.cartons}`).join(","));
  params.set("port", quote.port);
  params.set("inc", quote.incoterm);
  return params.toString();
}

export function parseShare(search: string): Quote | null {
  const params = new URLSearchParams(search);
  const rfq = params.get("rfq");
  if (!rfq) return null;
  const lines = rfq.split(",").map((part) => {
    const [sku, cartons] = part.split(":");
    return { sku: sku ?? "", cartons: Number(cartons) };
  });
  const quote = tidyQuote({ lines, port: params.get("port") ?? undefined, incoterm: (params.get("inc") ?? undefined) as Incoterm | undefined });
  return quote.lines.length ? quote : null;
}

let state: Quote = emptyQuote;
const listeners = new Set<() => void>();

function commit(next: Quote): void {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Tanpa penyimpanan, penawaran tetap hidup selama halaman terbuka.
  }
  for (const listener of listeners) listener();
}

/** Penawaran yang sedang disusun pengunjung. Dipakai katalog, kalkulator muatan, dan chatbot. */
export const quoteStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  get: () => state,
  getServer: () => emptyQuote,
  /** Memuat penawaran dari tautan berbagi, atau dari kunjungan sebelumnya. */
  restore(search: string): "tautan" | "simpanan" | null {
    const shared = parseShare(search);
    if (shared) {
      commit(shared);
      return "tautan";
    }
    try {
      const saved = window.localStorage.getItem(KEY);
      if (saved) {
        const quote = tidyQuote(JSON.parse(saved));
        state = quote;
        for (const listener of listeners) listener();
        return quote.lines.length ? "simpanan" : null;
      }
    } catch {
      // Simpanan rusak diabaikan.
    }
    return null;
  },
  add(sku: string, cartons: number) {
    const current = state.lines.find((line) => line.sku === sku);
    const lines = current ? state.lines.map((line) => (line.sku === sku ? { ...line, cartons: line.cartons + cartons } : line)) : [...state.lines, { sku, cartons }];
    commit(tidyQuote({ ...state, lines }));
  },
  set(sku: string, cartons: number) {
    commit(tidyQuote({ ...state, lines: state.lines.map((line) => (line.sku === sku ? { ...line, cartons: Math.max(1, cartons) } : line)) }));
  },
  remove(sku: string) {
    commit({ ...state, lines: state.lines.filter((line) => line.sku !== sku) });
  },
  replace(lines: Line[]) {
    commit(tidyQuote({ ...state, lines }));
  },
  clear() {
    commit({ ...state, lines: [] });
  },
  setPort(port: string) {
    commit(tidyQuote({ ...state, port }));
  },
  setIncoterm(incoterm: Incoterm) {
    commit(tidyQuote({ ...state, incoterm }));
  },
};
