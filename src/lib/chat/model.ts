import { ports } from "../../data/ports.ts";
import { dishes, heatLabel, packs, productBySku, products } from "../../data/products.ts";
import { site } from "../../data/site.ts";
import { findBatch } from "../batch.ts";
import { MIN_CARTONS, planLoad } from "../load.ts";
import { stockOf } from "../stock.ts";
import type { Lang } from "../types.ts";
import { answer, guessLang } from "./engine.ts";
import type { Answer, Card, Turn } from "./engine.ts";

const API_URL = process.env.CHAT_API_URL || "https://api.groq.com/openai/v1/chat/completions";

/** Dicoba berurutan. Kuota dihitung per model, jadi tiap model menambah kapasitas. */
const MODELS: { id: string; extra: Record<string, unknown> }[] = [
  { id: "openai/gpt-oss-120b", extra: { reasoning_effort: "low" } },
  { id: "openai/gpt-oss-20b", extra: { reasoning_effort: "low" } },
  { id: "qwen/qwen3.8-27b", extra: { reasoning_effort: "none" } },
];

const DEADLINE_MS = 18_000;
const PER_CALL_MS = 10_000;

/** Pengetahuan tetap tentang perusahaan dan produk, dalam bentuk ringkas untuk model bahasa. */
export function knowledge(): string {
  const list = products
    .map((product) => `${product.sku} ${product.name.id} / ${product.name.en} | ${packs[product.pack].id} ${product.net}, ${product.perCarton} per karton | ${heatLabel[product.heat].id} (${product.heat}/5) | cocok: ${product.pairs.map((dish) => dishes[dish].id).join("; ")}`)
    .join("\n");
  return [
    `${site.name} (${site.legal}) adalah PROYEK KONSEP buatan ${site.studio.name}, bukan perusahaan yang beroperasi. Kalau ditanya apakah perusahaan ini nyata, katakan terus terang bahwa ini proyek konsep dan semua data adalah contoh.`,
    `Produsen saus tomat dan sambal sejak ${site.since}. Pabrik: ${site.factory.area}, ${site.factory.city}. Tomat dari Lembang, cabai dari Cikajang (Garut).`,
    `20 produk:\n${list}`,
    `Ekspor: minimal ${MIN_CARTONS} karton, boleh campur. Kiriman kecil LCL, mulai sekitar 10 CBM pakai peti kemas 20 feet. Incoterm FOB, CFR, CIF. Bayar T/T 30/70 atau L/C at sight.`,
    `Lama pelayaran dari Tanjung Priok: ${ports.map((port) => `${port.name} ${port.days} hari`).join("; ")}. Tambah sekitar 7 hari produksi dan muat.`,
    "Sertifikat: halal, BPOM, ISO 22000, HACCP, GMP. Dokumen kiriman: sertifikat halal, COO, COA per batch, health certificate, packing list. Label Arab dan Inggris.",
    "Private label: minimal 1.000 karton per varian. Sampel: satu kotak enam varian untuk calon mitra. Masa simpan 12 sampai 24 bulan.",
    "TIDAK ADA daftar harga. Harga hanya lewat permintaan penawaran di kalkulator muatan.",
    "Bagian halaman: #perjalanan (cerita kebun sampai meja), #produk (katalog), #stok (papan stok), #muatan (kalkulator muatan dan penawaran), #lacak (lacak batch), #ekspor (rute dan dokumen), #kontak (formulir kemitraan).",
  ].join("\n\n");
}

/** Isi kartu dalam bentuk teks, supaya model tahu angka apa yang sedang ditampilkan. */
export function cardFacts(cards: Card[], today: string): string {
  return cards
    .map((card) => {
      if (card.kind === "products") return `Kartu produk: ${card.skus.map((sku) => productBySku(sku)?.name.id).join(", ")}`;
      if (card.kind === "stock") return card.skus.map((sku) => { const row = stockOf(productBySku(sku)!, today); return `Stok ${sku}: pabrik ${row.factory} karton, Jeddah ${row.jeddah} karton, di kapal ${row.sailing} karton, status ${row.status}`; }).join("\n");
      if (card.kind === "load") { const plan = planLoad(card.lines); return `Kartu muatan: ${plan.cartons} karton, ${plan.cbm.toFixed(1)} CBM, ${Math.round(plan.kg)} kg, ${plan.pallets} palet, peti kemas ${plan.kind} x ${plan.count}, terisi ${Math.round(plan.fill * 100)}%`; }
      if (card.kind === "batch") { const found = findBatch(card.code, today); return found.ok ? `Kartu batch ${card.code}: ${found.batch.product.name.id}, tahap ${found.batch.now.id}` : ""; }
      return `Tombol: ${card.label}`;
    })
    .filter(Boolean)
    .join("\n");
}

export function systemPrompt(lang: Lang, engine: Answer, today: string): string {
  return [
    `Kamu ${site.assistant}, asisten situs ${site.name}. Balas dalam ${lang === "en" ? "bahasa Inggris" : "bahasa Indonesia yang santai tetapi sopan (pakai Anda, bukan kamu)"}.`,
    "Aturan: teks polos tanpa markdown, paling banyak 70 kata, langsung ke jawabannya. Jangan pernah menyebut harga atau nominal uang. Jangan mengarang angka: pakai hanya angka yang ada di bawah. Kalau tidak tahu, bilang tidak tahu dan arahkan ke formulir kemitraan.",
    engine.cards.length ? "Di bawah balasanmu akan tampil kartu berisi rinciannya, jadi cukup tulis pengantar singkat dan jangan mengulang semua angkanya." : "Tidak ada kartu yang tampil, jadi jangan menyebut kartu.",
    `PENGETAHUAN:\n${knowledge()}`,
    `JAWABAN DASAR UNTUK PESAN TERAKHIR (boleh dirapikan kalimatnya, isinya jangan diubah):\n${engine.text}\n${cardFacts(engine.cards, today)}`,
  ].join("\n\n");
}

function tidy(raw: string): string {
  return raw
    .replace(/<think>[\s\S]*?<\/think>/g, "")
    .replace(/\*\*|^#+\s*|^[-*]\s+/gm, "")
    .replace(/[\u2010\u2011\u2013\u2014]/g, "-")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

const money = /(?:\brp\.?\s*\d|\busd\b|\bsar\b|\$\s*\d|\briyal\b|\brupiah\b|\bdollars?\b)/i;

/** Memeriksa tulisan model. Null berarti tidak layak tampil dan jawaban mesin yang dipakai. */
export function readModelText(content: string, engine: Answer, today: string, lang: Lang = "id"): string | null {
  const known = `${knowledge()}\n${engine.text}\n${cardFacts(engine.cards, today)}`.replace(/(\d)[.,](?=\d{3}\b)/g, "$1");
  // Model kadang menulis ribuan dengan spasi ("2 009"); samakan dengan penulisan di situs.
  const text = tidy(content).replace(/\b(\d{1,3})[ \u00a0\u2009\u202f](\d{3})\b/g, (whole, head: string, tail: string) => (known.includes(`${head}${tail}`) ? `${head}${lang === "en" ? "," : "."}${tail}` : whole));
  if (text.length < 8 || text.length > 900) return null;
  if (money.test(text)) return null;
  if (!engine.cards.length && /kartu|card below|di bawah ini/i.test(text)) return null;
  // Setiap angka dua digit atau lebih harus berasal dari pengetahuan atau jawaban mesin.
  const numbers = text.replace(/(\d)[.,](?=\d{3}\b)/g, "$1").match(/\d{2,}/g) ?? [];
  if (numbers.some((value) => !known.includes(value))) return null;
  return text;
}

/** Model yang kena batas kuota diistirahatkan sampai batasnya pulih. */
const restingUntil = new Map<string, number>();

export type Reply = Answer & { mode: "ai" | "quick" };

/**
 * Menjawab satu pesan. Hitungan dan kartu selalu dari mesin; kalau kunci model tersedia,
 * model bahasa hanya merapikan kalimat pengantarnya.
 */
export async function reply(turns: Turn[], pageLang: Lang, today: string, key: string | undefined): Promise<Reply> {
  const engine = answer(turns, pageLang, today);
  if (!key || engine.fixed) return { mode: "quick", ...engine };
  const last = [...turns].reverse().find((turn) => turn.role === "user")?.text ?? "";
  const lang = guessLang(last, pageLang);
  const log: string[] = [];
  const deadline = Date.now() + DEADLINE_MS;
  const messages = [
    { role: "system", content: systemPrompt(lang, engine, today) },
    ...turns.slice(-6).map((turn) => ({ role: turn.role === "bot" ? "assistant" : "user", content: turn.text })),
  ];
  for (const model of MODELS) {
    const remaining = deadline - Date.now();
    if (remaining < 1500) break;
    if ((restingUntil.get(model.id) ?? 0) > Date.now()) {
      log.push(`${model.id}=resting`);
      continue;
    }
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
        body: JSON.stringify({ model: model.id, temperature: 0.4, max_completion_tokens: 500, messages, ...model.extra }),
        signal: AbortSignal.timeout(Math.min(PER_CALL_MS, remaining)),
      });
      if (!response.ok) {
        log.push(`${model.id}=${response.status}`);
        if (response.status === 429) restingUntil.set(model.id, Date.now() + Math.min(60, Math.max(5, Number(response.headers.get("retry-after")) || 20)) * 1000);
        if (response.status === 401 || response.status === 403) break;
        continue;
      }
      const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
      const text = readModelText(data.choices?.[0]?.message?.content ?? "", engine, today, lang);
      log.push(`${model.id}=${text ? "ok" : "rejected"}`);
      if (text) {
        console.log(`[chat] ai ${log.join(" ")}`);
        return { mode: "ai", ...engine, text };
      }
    } catch (error) {
      log.push(`${model.id}=${error instanceof Error ? error.name : "error"}`);
    }
  }
  console.log(`[chat] quick ${log.join(" ")}`);
  return { mode: "quick", ...engine };
}
