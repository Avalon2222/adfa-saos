import { ports } from "../../data/ports.ts";
import { dishes, families, heatLabel, packs, productBySku, products } from "../../data/products.ts";
import type { Dish, Family, Heat, Product } from "../../data/products.ts";
import { site } from "../../data/site.ts";
import { batchPattern, findBatch, sampleCodes } from "../batch.ts";
import { recommend } from "../finder.ts";
import { dateLabel, num, relativeDay } from "../format.ts";
import { MIN_CARTONS, cartonsThatFit, perPallet, planLoad } from "../load.ts";
import type { Line } from "../load.ts";
import { stockBoard, stockOf, stockSummary } from "../stock.ts";
import type { Lang } from "../types.ts";

export type Turn = { role: "user" | "bot"; text: string };

export type Card =
  | { kind: "products"; skus: string[] }
  | { kind: "stock"; skus: string[] }
  | { kind: "batch"; code: string }
  | { kind: "load"; lines: Line[] }
  | { kind: "link"; href: string; label: string };

export type Answer = {
  text: string;
  cards: Card[];
  chips: string[];
  /** Topik jawaban, dipakai untuk memutuskan apakah model bahasa boleh menulis ulang pembukanya. */
  topic: string;
  /** Jawaban yang harus keluar persis seperti ini, tanpa ditulis ulang model. */
  fixed?: boolean;
};

const clean = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9°%.,\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const has = (text: string, pattern: RegExp) => pattern.test(text);

/** Menebak bahasa pesan. Kalau tidak jelas, ikut bahasa halaman. */
export function guessLang(text: string, fallback: Lang): Lang {
  const words = clean(text).split(" ");
  const english = words.filter((word) => /^(the|what|which|how|do|does|is|are|can|you|your|price|much|many|ship|shipping|stock|available|track|please|hello|hi|thanks|thank|with|for|and|spicy|sauce|order|want|need|have|any|where|when|long)$/.test(word)).length;
  const indonesian = words.filter((word) => /^(apa|yang|berapa|bagaimana|gimana|bisa|ada|saya|aku|kami|mau|ingin|harga|stok|kirim|lacak|tolong|halo|hai|terima|kasih|dengan|untuk|dan|pedas|saus|pesan|butuh|punya|dimana|kapan|lama|nggak|tidak|dong|ya)$/.test(word)).length;
  if (english > indonesian) return "en";
  if (indonesian > english) return "id";
  return fallback;
}

const generic = new Set(["saus", "tomat", "sambal", "sauce", "tomato", "ketchup", "dan", "and", "the", "kg", "g", "ml", "1", "5"]);

/** Kata pembeda tiap produk, misalnya "klasik", "bawang putih", "shatta". */
const escape = (word: string) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const filler = [...generic].map(escape).join("|");

/** Kata pembeda boleh diselingi kata umum: "premium tomato ketchup 77%" tetap cocok dengan "premium 77%". */
const aliases: { product: Product; keys: { words: string[]; pattern: RegExp }[] }[] = products.map((product) => {
  const keys = [product.name.id, product.name.en]
    .map((name) => clean(name).split(" ").filter((word) => !generic.has(word) && word.length > 1))
    .filter((words) => words.length > 0)
    .map((words) => ({ words, pattern: new RegExp(` ${words.map(escape).join(`(?: (?:${filler}))* `)} `) }));
  return { product, keys };
});

const extra: Record<string, string[]> = {
  T01: ["klasik", "classic", "original"],
  T08: ["pasta tomat", "tomato paste", "paste"],
  T10: ["daqqus", "dakus", "daqoos", "dakkous"],
  S10: ["shatta", "shata", "shattah"],
  S07: ["rawit", "level 5", "bird s eye", "birds eye"],
  S04: ["terasi", "shrimp paste", "belacan"],
  S05: ["ijo", "hijau", "green"],
};

/** Produk yang disebut dalam pesan, berurutan seperti penyebutannya. */
export function mentioned(raw: string): Product[] {
  const text = ` ${clean(raw)} `;
  const found: { product: Product; at: number; weight: number }[] = [];
  for (const match of text.matchAll(/\b([ts])[\s-]?(\d{2})\b/g)) {
    const product = productBySku(`${match[1]}${match[2]}`);
    if (product) found.push({ product, at: match.index ?? 0, weight: 9 });
  }
  for (const { product, keys } of aliases) {
    for (const { words, pattern } of keys) {
      const at = text.search(pattern);
      if (at >= 0) found.push({ product, at, weight: words.length + (words.join("").length > 8 ? 1 : 0) });
    }
    for (const word of extra[product.sku] ?? []) {
      const at = text.indexOf(` ${word}`);
      if (at >= 0) found.push({ product, at, weight: 2.5 });
    }
  }
  // Nama yang lebih panjang menang kalau dua produk cocok di tempat yang sama ("pedas" dan "ekstra pedas").
  found.sort((a, b) => b.weight - a.weight);
  const kept: typeof found = [];
  for (const item of found) {
    if (kept.some((other) => other.product.sku === item.product.sku)) continue;
    if (kept.some((other) => Math.abs(other.at - item.at) < 3 && other.weight > item.weight && other.product.family === item.product.family)) continue;
    kept.push(item);
  }
  // Kata umum seperti "pedas" atau "bawang" hanya dihitung kalau keluarganya juga disebut.
  const strict = kept.filter((item) => {
    if (item.weight >= 2) return true;
    const family = item.product.family === "tomat" ? /tomat|tomato|ketchup/ : /sambal/;
    return family.test(text);
  });
  return strict.sort((a, b) => a.at - b.at).map((item) => item.product);
}

const dishWords: [Dish, RegExp][] = [
  ["gorengan", /kentang|fries|gorengan|tahu|tempe|bakwan|risol|nugget|snack/],
  ["ayam", /ayam|chicken|broast|albaik|al baik|fried chicken|geprek/],
  ["nasi-arab", /mandi|kabsa|biryani|briyani|nasi arab|bukhari|mandhi|rice/],
  ["shawarma", /shawarma|kebab|kebap|falafel|wrap/],
  ["pasta", /pasta|pizza|spaghetti|spageti|lasagna|makaroni|macaroni/],
  ["mie", /\bmi\b|\bmie\b|bakso|noodle|kuah|soto|ramen|meatball/],
  ["seafood", /seafood|udang|ikan|cumi|kepiting|shrimp|fish|squid|crab|prawn/],
  ["burger", /burger|sandwich|roti isi|hotdog|hot dog/],
];

function wantedHeat(text: string): Heat | undefined {
  if (has(text, /tidak pedas|ga pedas|gak pedas|nggak pedas|tanpa pedas|not spicy|no spice|non spicy|anak|kids|child/)) return 0;
  if (has(text, /level 5|paling pedas|lebih pedas|super pedas|pedas banget|pedas sekali|extra hot|very hot|extreme|hottest|hotter|spicier|spiciest|more heat/)) return 5;
  if (has(text, /sedikit pedas|pedas tipis|agak pedas|mild|a little spicy|slightly/)) return 1;
  if (has(text, /pedas sedang|sedang|medium/)) return 2;
  if (has(text, /pedas|spicy|hot\b/)) return 3;
  return undefined;
}

function wantedFamily(text: string): Family | undefined {
  const tomato = has(text, /saus tomat|tomato|ketchup|kecap tomat/);
  const sambal = has(text, /sambal|chili sauce|chilli sauce|saus cabai|saus cabe/);
  if (tomato && !sambal) return "tomat";
  if (sambal && !tomato) return "sambal";
  return undefined;
}

const numberOf = (text: string) => Number(text.replace(/[.,](?=\d{3}\b)/g, "").replace(",", "."));

/** Membaca pesanan seperti "200 karton T01 dan 150 karton sambal bawang". */
export function readLines(raw: string): Line[] {
  // Pemisah ribuan dibuang dulu ("1,200" atau "1.200"), supaya koma di dalamnya tidak dianggap pemisah baris.
  const text = clean(raw).replace(/(^|[^a-z0-9.,])(\d{1,3})((?:[.,]\d{3})+)(?![\d.,]*\d)/g, (_, before: string, head: string, rest: string) => `${before}${head}${rest.replace(/[.,]/g, "")}`);
  const parts = text.split(/\s*(?:,|;|\+|\bdan\b|\band\b|\bserta\b|\bplus\b)\s*/).filter(Boolean);
  const lines: Line[] = [];
  let carry: number | null = null;
  for (const part of parts) {
    const product = mentioned(part)[0];
    const cartons = /(\d[\d.,]*)\s*(?:karton|carton|cartons|ctn|ctns|dus|kardus|box|boxes)/.exec(part);
    const pallets = /(\d[\d.,]*)\s*(?:palet|pallet|pallets)/.exec(part);
    let amount = cartons ? numberOf(cartons[1]!) : null;
    if (amount === null && pallets && product) amount = numberOf(pallets[1]!) * perPallet(product);
    if (product && amount === null && carry !== null) amount = carry;
    if (product && amount !== null && Number.isFinite(amount) && amount > 0) {
      lines.push({ sku: product.sku, cartons: Math.round(amount) });
      carry = amount;
    } else if (!product && amount !== null) carry = amount;
  }
  return lines;
}

const yes = (lang: Lang, id: string, en: string) => (lang === "en" ? en : id);

/** Produk yang terakhir dibicarakan sebelum pesan ini, baik oleh pengunjung maupun asisten. */
function recalled(turns: Turn[]): Product[] {
  const lastUser = turns.map((turn) => turn.role).lastIndexOf("user");
  for (let index = lastUser - 1; index >= 0; index -= 1) {
    const found = mentioned(turns[index]!.text);
    if (found.length > 0) return found.slice(0, 1);
  }
  return [];
}

/** Contoh pesanan campuran yang bisa langsung dikirim sebagai pertanyaan berikutnya. */
function mixExample(product: Product, lang: Lang): string {
  const other = product.sku === "S10" ? "T10" : "S10";
  return yes(lang, `600 karton ${product.sku} dan 400 karton ${other}`, `600 cartons ${product.sku} and 400 cartons ${other}`);
}

function productLine(product: Product, lang: Lang): string {
  return `${product.name[lang]} (${product.sku}) · ${packs[product.pack][lang].toLowerCase()} ${product.net} · ${heatLabel[product.heat][lang].toLowerCase()}`;
}

/**
 * Mesin jawab tanpa model bahasa. Semua hitungan (stok, muatan, lacak batch, rekomendasi)
 * berasal dari sini, jadi angka yang keluar selalu sama dengan yang tampil di halaman.
 */
export function answer(turns: Turn[], pageLang: Lang, today: string): Answer {
  const last = [...turns].reverse().find((turn) => turn.role === "user")?.text ?? "";
  const lang = guessLang(last, pageLang);
  const text = clean(last);
  const named = mentioned(last);
  const t = (id: string, en: string) => yes(lang, id, en);
  const baseChips = [t("Saus untuk ayam goreng", "Sauce for fried chicken"), t("Cek stok hari ini", "Check today's stock"), t("Hitung muatan kontainer", "Plan a container load")];

  if (!text) return { text: t("Tulis pertanyaan Anda, misalnya tentang produk, stok, atau pengiriman.", "Type a question, for example about products, stock or shipping."), cards: [], chips: baseChips, topic: "kosong", fixed: true };

  // Lacak batch.
  if (batchPattern.test(last)) {
    const result = findBatch(last, today);
    if (result.ok) {
      const { batch } = result;
      const stepNames: Record<string, [string, string]> = {
        panen: ["dipanen di kebun", "harvested at the farm"],
        angkut: ["dalam perjalanan ke pabrik", "on the way to the factory"],
        masak: ["dimasak di pabrik", "being cooked at the factory"],
        uji: ["diuji di laboratorium", "in lab testing"],
        kemas: ["dikemas", "being packed"],
        muat: ["dimuat ke peti kemas", "loaded into the container"],
        berlayar: ["berlayar menuju Jeddah", "sailing to Jeddah"],
        tiba: ["tiba di pelabuhan Jeddah", "arrived at Jeddah port"],
        bea: ["di bea cukai Jeddah", "in customs clearance at Jeddah"],
        gudang: ["di gudang distributor Jeddah", "at the distributor's warehouse in Jeddah"],
        restoran: ["sudah sampai di rumah makan dan toko", "delivered to restaurants and shops"],
      };
      const [id, en] = stepNames[batch.now.id] ?? ["diproses", "in process"];
      return {
        text: t(
          `Batch ${batch.code} adalah ${batch.product.name.id}, dimasak ${dateLabel(batch.made, "id")} di lini ${batch.line}. Statusnya sekarang: ${id}.`,
          `Batch ${batch.code} is ${batch.product.name.en}, cooked on ${dateLabel(batch.made, "en")} on line ${batch.line}. Current status: ${en}.`,
        ),
        cards: [{ kind: "batch", code: batch.code }],
        chips: [t(`Stok ${batch.product.sku}`, `Stock of ${batch.product.sku}`), baseChips[2]!],
        topic: "lacak",
        fixed: true,
      };
    }
    const reasons: Record<string, [string, string]> = {
      format: ["Format kodenya belum pas.", "That code format is not valid."],
      produk: ["Kode produknya tidak ada di daftar kami.", "That product code is not in our list."],
      tanggal: ["Tanggal di kode itu tidak valid.", "The date in that code is not valid."],
      belum: ["Tanggal di kode itu masih di masa depan, jadi batch tersebut belum diproduksi.", "The date in that code is in the future, so that batch has not been produced yet."],
      lama: ["Batch itu sudah terlalu lama dan tidak lagi disimpan di sistem lacak.", "That batch is too old and no longer kept in the tracking system."],
    };
    const [id, en] = reasons[result.reason]!;
    const samples = sampleCodes(today);
    return { text: t(`${id} Contoh kode yang bisa dicoba: ${samples[0]}.`, `${en} A sample code to try: ${samples[0]}.`), cards: [], chips: samples.slice(0, 2), topic: "lacak-gagal", fixed: true };
  }
  if (has(text, /lacak|track|tracing|trace|batch|kode produksi|asal usul|ketertelusuran/)) {
    const samples = sampleCodes(today);
    return {
      text: t(
        "Kode batch tercetak di tiap karton dan di leher botol, bentuknya seperti AS-T01-261204-B. Kirim kodenya ke sini, nanti saya tunjukkan perjalanannya dari kebun sampai tujuan.",
        "The batch code is printed on every carton and on the bottle neck, in the form AS-T01-261204-B. Send it here and I will show its journey from the farm to its destination.",
      ),
      cards: [{ kind: "link", href: "#lacak", label: t("Buka lacak batch", "Open batch tracking") }],
      chips: samples.slice(0, 2),
      topic: "lacak-tanya",
    };
  }

  // Apakah perusahaan ini nyata.
  if (has(text, /asli|nyata|beneran|bener an|sungguhan|fiktif|palsu|penipu|real company|is this real|fake|scam|legit|konsep|concept|demo/)) {
    return {
      text: t(
        `Terus terang: ${site.name} adalah proyek konsep buatan ${site.studio.name}, bukan perusahaan yang benar-benar beroperasi. Produk, stok, alamat, dan angka di situs ini adalah contoh untuk menunjukkan seperti apa situs sebuah produsen saus.`,
        `To be upfront: ${site.name} is a concept project by ${site.studio.name}, not an operating company. The products, stock, address and figures on this site are samples that show what a sauce maker's website could look like.`,
      ),
      cards: [{ kind: "link", href: site.studio.url, label: site.studio.name }],
      chips: baseChips,
      topic: "konsep",
      fixed: true,
    };
  }

  // Hitung muatan.
  const lines = readLines(last);
  const aboutBox = has(text, /kontainer|container|peti kemas|20 ?ft|40 ?ft|20 ?feet|40 ?feet|20gp|40gp|40hc|muat|muatan|fcl|lcl|cbm|kubik/);
  if (lines.length > 0) {
    const plan = planLoad(lines);
    const box = plan.kind === "lcl" ? t("kiriman LCL (berbagi peti kemas)", "an LCL shipment (shared container)") : `${plan.count} × ${plan.kind.toUpperCase()}`;
    return {
      text: t(
        `Pesanan itu ${num(plan.cartons, "id")} karton, sekitar ${num(plan.cbm, "id", 1)} CBM dan ${num(plan.kg, "id")} kg. Cocoknya ${box}${plan.kind === "lcl" ? "" : `, terisi ${Math.round(plan.fill * 100)}%`}.${plan.meetsMinimum ? "" : ` Minimal pesanan ekspor ${MIN_CARTONS} karton, jadi masih perlu ditambah.`}`,
        `That order is ${num(plan.cartons, "en")} cartons, about ${num(plan.cbm, "en", 1)} CBM and ${num(plan.kg, "en")} kg. It fits ${box}${plan.kind === "lcl" ? "" : `, ${Math.round(plan.fill * 100)}% full`}.${plan.meetsMinimum ? "" : ` The export minimum is ${MIN_CARTONS} cartons, so it needs a little more.`}`,
      ),
      cards: [{ kind: "load", lines: plan.lines.map((line) => ({ sku: line.product.sku, cartons: line.cartons })) }],
      chips: [t("Berapa lama ke Jeddah?", "How long to Jeddah?"), t("Minta penawaran", "Request a quote")],
      topic: "muatan",
    };
  }
  if (aboutBox && named.length > 0) {
    const product = named[0]!;
    const fit = (["20gp", "40gp", "40hc"] as const).map((kind) => `${kind.toUpperCase()} ${num(cartonsThatFit(product, kind), lang)}`).join(", ");
    return {
      text: t(
        `Untuk ${product.name.id} (${product.perCarton} × ${product.net} per karton), satu peti kemas penuh memuat kira-kira: ${fit} karton. Satu palet berisi ${perPallet(product)} karton.`,
        `For ${product.name.en} (${product.perCarton} × ${product.net} per carton), a full container holds roughly: ${fit} cartons. One pallet holds ${perPallet(product)} cartons.`,
      ),
      cards: [{ kind: "load", lines: [{ sku: product.sku, cartons: cartonsThatFit(product, "20gp") }] }],
      chips: [mixExample(product, lang), t("Berapa lama ke Jeddah?", "How long to Jeddah?")],
      topic: "muatan",
    };
  }
  if (aboutBox) {
    // Pertanyaan gabungan, misalnya "saus untuk nasi mandi, muat berapa di 20 feet?": jawab dua-duanya.
    const forDish = dishWords.find(([, pattern]) => pattern.test(text))?.[0];
    if (forDish) {
      const picks = recommend({ dish: forDish, heat: wantedHeat(text), family: wantedFamily(text) }, 3);
      const top = picks[0]!;
      const kind = has(text, /40 ?hc/) ? "40hc" : has(text, /40 ?(ft|feet|gp|kaki)/) ? "40gp" : "20gp";
      const fit = cartonsThatFit(top, kind);
      const names = picks.map((product) => product.name[lang]).join(", ");
      return {
        text: t(
          `Untuk ${dishes[forDish].id.toLowerCase()}, yang paling cocok: ${names}. Satu peti kemas ${kind.toUpperCase()} memuat kira-kira ${num(fit, "id")} karton ${top.name.id}.`,
          `For ${dishes[forDish].en.toLowerCase()}, the best matches are: ${names}. One ${kind.toUpperCase()} container holds roughly ${num(fit, "en")} cartons of ${top.name.en}.`,
        ),
        cards: [
          { kind: "products", skus: picks.map((product) => product.sku) },
          { kind: "load", lines: [{ sku: top.sku, cartons: fit }] },
        ],
        chips: [mixExample(top, lang), t(`Stok ${top.sku}`, `Stock of ${top.sku}`)],
        topic: "rekomendasi",
      };
    }
    return {
      text: t(
        "Sebutkan produk dan jumlah kartonnya, misalnya “300 karton T01 dan 200 karton sambal bawang”, nanti saya hitung volume, berat, dan peti kemas yang cocok. Bisa juga langsung lewat kalkulator muatan.",
        "Tell me the products and carton counts, for example “300 cartons T01 and 200 cartons garlic sambal”, and I will work out volume, weight and the right container. You can also use the load calculator directly.",
      ),
      cards: [{ kind: "link", href: "#muatan", label: t("Buka kalkulator muatan", "Open the load calculator") }],
      chips: [t("300 karton T01 dan 200 karton S01", "300 cartons T01 and 200 cartons S01")],
      topic: "muatan-tanya",
    };
  }

  // Pertanyaan lanjutan seperti "stoknya berapa?" merujuk ke produk yang terakhir dibicarakan.
  const pointsBack = has(text.replace(/(hari|saat|kali|minggu|bulan) ini/g, ""), /[a-z]nya\b|\b(itu|ini|tadi|it|its|that|this)\b/);
  const subject = named.length > 0 ? named : pointsBack ? recalled(turns) : [];

  // Stok.
  if (has(text, /stok|stock|tersedia|ready|available|availability|sisa|persediaan|inventory|habis/)) {
    if (subject.length > 0) {
      const rows = subject.slice(0, 4).map((product) => ({ product, row: stockOf(product, today) }));
      const first = rows[0]!;
      const status: Record<string, [string, string]> = { tersedia: ["tersedia", "in stock"], menipis: ["menipis", "running low"], produksi: ["hampir habis, batch baru sedang diproduksi", "nearly out, a new batch is in production"] };
      const [id, en] = status[first.row.status]!;
      return {
        text: t(
          `${first.product.name.id}: ${num(first.row.factory, "id")} karton siap kirim di gudang Cikarang (${id}) dan ${num(first.row.jeddah, "id")} karton di gudang Jeddah. Batch berikutnya masuk ${relativeDay(first.row.nextBatch, today, "id")}.`,
          `${first.product.name.en}: ${num(first.row.factory, "en")} cartons ready to ship at the Cikarang warehouse (${en}) and ${num(first.row.jeddah, "en")} cartons in the Jeddah warehouse. The next batch lands ${relativeDay(first.row.nextBatch, today, "en")}.`,
        ),
        cards: [{ kind: "stock", skus: rows.map((item) => item.product.sku) }],
        chips: [t(`Muat berapa ${first.product.sku} di 20 feet?`, `How many ${first.product.sku} fit a 20 ft?`), t("Minta penawaran", "Request a quote")],
        topic: "stok",
      };
    }
    const board = stockBoard(today);
    const total = stockSummary(board);
    const low = board.filter((row) => row.status !== "tersedia").slice(0, 4);
    return {
      text: t(
        `Hari ini ${total.ready} dari 20 produk tersedia penuh, ${total.low} menipis, dan ${total.restock} menunggu batch baru. Total ${num(total.factory, "id")} karton di gudang Cikarang dan ${num(total.jeddah, "id")} karton di Jeddah.`,
        `Today ${total.ready} of 20 products are fully stocked, ${total.low} are running low and ${total.restock} are waiting for a new batch. In total ${num(total.factory, "en")} cartons at Cikarang and ${num(total.jeddah, "en")} cartons in Jeddah.`,
      ),
      cards: [...(low.length ? [{ kind: "stock" as const, skus: low.map((row) => row.sku) }] : []), { kind: "link", href: "#stok", label: t("Lihat papan stok", "Open the stock board") }],
      chips: [t("Stok saus tomat klasik", "Stock of classic ketchup"), t("Stok shatta", "Stock of shatta")],
      topic: "stok",
    };
  }

  // Harga.
  if (has(text, /harga|price|pricing|biaya|cost|tarif|berapa duit|murah|diskon|discount|quotation|penawaran|quote|rfq/)) {
    return {
      text: t(
        `Kami tidak memasang daftar harga, karena harga bergantung pada volume, pelabuhan tujuan, dan incoterm. Susun pesanan di kalkulator muatan, lalu kirim sebagai permintaan penawaran; tim ekspor membalas dengan harga resmi. Minimal pesanan ${MIN_CARTONS} karton, boleh campur produk.`,
        `We do not publish a price list, because pricing depends on volume, destination port and incoterm. Build your order in the load calculator and send it as a quote request; the export team replies with official pricing. The minimum order is ${MIN_CARTONS} cartons, and products can be mixed.`,
      ),
      cards: [{ kind: "link", href: "#muatan", label: t("Susun penawaran", "Build a quote") }],
      chips: [t("300 karton T01 dan 200 karton S01", "300 cartons T01 and 200 cartons S01"), t("Berapa minimal pesanan?", "What is the minimum order?")],
      topic: "harga",
      fixed: true,
    };
  }

  // Cocok untuk makanan apa.
  if (has(text, /makanan apa|masakan apa|hidangan apa|menu apa|untuk apa|buat apa|dengan apa|sama apa|what food|what dish|which food|which dish|with what|use it for|does it suit|pair it/)) {
    const product = named[0] ?? recalled(turns)[0];
    if (product) {
      const list = (which: Lang) => product.pairs.map((item) => dishes[item][which].toLowerCase()).join(", ");
      return {
        text: t(`${product.name.id} paling cocok untuk ${list("id")}. ${product.about.id}`, `${product.name.en} goes best with ${list("en")}. ${product.about.en}`),
        cards: [{ kind: "products", skus: [product.sku] }],
        chips: [t(`Stok ${product.sku}`, `Stock of ${product.sku}`), t(`Muat berapa ${product.sku} di 20 feet?`, `How many ${product.sku} fit a 20 ft?`)],
        topic: "pasangan",
      };
    }
  }

  // Produk khas Arab.
  if (named.length === 0 && has(text, /khas arab|ala arab|arab.style|arabic|arabian|timur tengah|middle east|saudi style|selera arab/)) {
    const picks = products.filter((product) => product.tags.includes("khas-arab"));
    return {
      text: t(
        `Dua produk dibuat khusus untuk selera Arab: ${picks.map((product) => `${product.name.id} (${product.note.id.toLowerCase()})`).join(" dan ")}. Keduanya biasa disajikan dengan nasi mandi, kabsa, dan shawarma.`,
        `Two products are made for Arab tastes: ${picks.map((product) => `${product.name.en} (${product.note.en.toLowerCase()})`).join(" and ")}. Both are usually served with mandi rice, kabsa and shawarma.`,
      ),
      cards: [{ kind: "products", skus: picks.map((product) => product.sku) }],
      chips: [t("Stok shatta", "Stock of shatta"), t("Saus untuk nasi mandi", "Sauce for mandi rice")],
      topic: "khas-arab",
    };
  }

  // Rekomendasi.
  const dish = dishWords.find(([, pattern]) => pattern.test(text))?.[0];
  const heat = wantedHeat(text);
  const family = wantedFamily(text);
  const asksAdvice = has(text, /cocok|rekomendasi|rekomen|saran|sarankan|enak|pilih|recommend|suggest|which|pair|goes with|best for|untuk apa|buat apa/);
  if (dish || (heat !== undefined && named.length === 0) || (asksAdvice && named.length === 0)) {
    const picks = recommend({ dish, heat, family }, 3);
    const names = picks.map((product) => product.name[lang]).join(", ");
    const intro = dish
      ? t(`Untuk ${dishes[dish].id.toLowerCase()}, yang paling cocok: ${names}.`, `For ${dishes[dish].en.toLowerCase()}, the best matches are: ${names}.`)
      : t(`Pilihan yang pas: ${names}.`, `Good picks: ${names}.`);
    return {
      text: `${intro} ${t(`${picks[0]!.name.id}: ${picks[0]!.note.id.toLowerCase()}.`, `${picks[0]!.name.en}: ${picks[0]!.note.en.toLowerCase()}.`)}`,
      cards: [{ kind: "products", skus: picks.map((product) => product.sku) }],
      chips: [t("Yang lebih pedas", "Something hotter"), t("Yang tidak pedas", "Something not spicy"), t(`Stok ${picks[0]!.sku}`, `Stock of ${picks[0]!.sku}`)],
      topic: "rekomendasi",
    };
  }

  // Satu produk tertentu.
  if (named.length > 0) {
    const product = named[0]!;
    const row = stockOf(product, today);
    return {
      text: t(
        `${productLine(product, "id")}. ${product.about.id} Isi ${product.perCarton} per karton, masa simpan ${product.shelfMonths} bulan. Stok gudang hari ini ${num(row.factory, "id")} karton.`,
        `${productLine(product, "en")}. ${product.about.en} ${product.perCarton} per carton, shelf life ${product.shelfMonths} months. Warehouse stock today: ${num(row.factory, "en")} cartons.`,
      ),
      cards: [{ kind: "products", skus: named.slice(0, 3).map((item) => item.sku) }],
      chips: [t(`Muat berapa ${product.sku} di 20 feet?`, `How many ${product.sku} fit a 20 ft?`), t("Cocok untuk makanan apa?", "What food does it suit?")],
      topic: "produk",
    };
  }

  // Daftar produk.
  if (has(text, /produk|product|katalog|catalog|varian|variant|daftar|jenis|apa saja|apa aja|range|lineup|menu/)) {
    const list = (which: Family) => products.filter((product) => product.family === which).map((product) => product.name[lang].replace(/^(Saus Tomat|Sambal) /, "")).join(", ");
    return {
      text: t(
        `Ada 20 produk. ${families.tomat.id} (10): ${list("tomat")}. ${families.sambal.id} (10): ${list("sambal")}.`,
        `There are 20 products. ${families.tomat.en} (10): ${list("tomat")}. ${families.sambal.en} (10): ${list("sambal")}.`,
      ),
      cards: [{ kind: "products", skus: ["T01", "S01", "S10"] }, { kind: "link", href: "#produk", label: t("Buka katalog", "Open the catalog") }],
      chips: [t("Produk khas Arab", "Arab-style products"), baseChips[0]!],
      topic: "katalog",
    };
  }

  const topics: { pattern: RegExp; topic: string; id: string; en: string; link?: [string, string, string]; fixed?: boolean }[] = [
    {
      pattern: /minimal|minimum|moq|paling sedikit|eceran|satuan|retail/,
      topic: "moq",
      id: `Minimal pesanan ekspor ${MIN_CARTONS} karton dan boleh campur produk. Pesanan kecil berangkat sebagai LCL (berbagi peti kemas); mulai sekitar 10 CBM lebih hemat memakai peti kemas 20 feet sendiri.`,
      en: `The export minimum is ${MIN_CARTONS} cartons and products can be mixed. Small orders ship as LCL (shared container); from about 10 CBM a dedicated 20 ft container is more economical.`,
      link: ["#muatan", "Buka kalkulator muatan", "Open the load calculator"],
    },
    {
      pattern: /halal|sertifikat|certificate|certification|sfda|bpom|\biso\b|haccp|\bgmp\b|izin|dokumen|document|\bcoo\b|\bcoa\b/,
      topic: "sertifikat",
      id: "Semua produk bersertifikat halal dan terdaftar BPOM. Pabrik menerapkan ISO 22000, HACCP, dan GMP. Tiap kiriman ekspor disertai sertifikat halal, COO, COA hasil uji lab per batch, health certificate, dan packing list. Label tersedia dalam bahasa Arab dan Inggris.",
      en: "All products are halal-certified and registered with BPOM. The factory runs ISO 22000, HACCP and GMP. Every export shipment carries the halal certificate, COO, a per-batch lab COA, health certificate and packing list. Labels are available in Arabic and English.",
      link: ["#ekspor", "Lihat dokumen ekspor", "See export documents"],
    },
    {
      pattern: /berapa lama|lead time|leadtime|durasi|sampai kapan|estimasi|kirim|pengiriman|shipping|delivery|transit|jeddah|dammam|dubai|jebel|doha|qatar|kuwait|oman|bahrain|riyadh|saudi|arab|pelabuhan|port\b/,
      topic: "pengiriman",
      id: `Dari Tanjung Priok: ${ports.map((port) => `${port.name.split(",")[0]} ${port.days} hari`).join(", ")}. Tambahkan sekitar 7 hari untuk produksi dan muat. Pelabuhan utama kami Jeddah, dengan gudang distribusi di sana.`,
      en: `From Tanjung Priok: ${ports.map((port) => `${port.name.split(",")[0]} ${port.days} days`).join(", ")}. Add about 7 days for production and loading. Our main port is Jeddah, where we keep a distribution warehouse.`,
      link: ["#ekspor", "Lihat peta rute", "See the route map"],
    },
    {
      pattern: /private label|\boem\b|maklon|merek sendiri|own brand|white label|custom label|label sendiri/,
      topic: "maklon",
      id: "Bisa. Kami menerima private label untuk saus tomat dan sambal: resep dari daftar kami atau disesuaikan, dengan label merek Anda dalam bahasa Arab dan Inggris. Minimal 1.000 karton per varian, contoh rasa dikirim dulu sebelum produksi.",
      en: "Yes. We take private label orders for tomato sauce and sambal: a recipe from our range or an adjusted one, with your brand's label in Arabic and English. Minimum 1,000 cartons per variant, with taste samples sent before production.",
      link: ["#kontak", "Ajukan kemitraan", "Apply for partnership"],
    },
    {
      pattern: /kadaluarsa|kedaluwarsa|expired|expiry|shelf life|tahan berapa|masa simpan|awet|best before/,
      topic: "simpan",
      id: "Masa simpan 12 sampai 24 bulan tergantung produk, dihitung dari tanggal masak. Simpan di tempat sejuk dan kering; setelah dibuka, simpan di kulkas dan habiskan dalam 4 minggu. Tanggal terbaik tercetak di tiap botol dan bisa dicek lewat kode batch.",
      en: "Shelf life is 12 to 24 months depending on the product, counted from the cooking date. Store cool and dry; once opened, refrigerate and use within 4 weeks. The best-before date is printed on every bottle and can be checked with the batch code.",
    },
    {
      pattern: /bahan|ingredient|pengawet|preservative|\bmsg\b|gluten|vegan|vegetarian|alergi|allergen|pewarna|coloring|gula|sugar/,
      topic: "bahan",
      id: "Bahan utama kami tomat dan cabai segar dari kebun mitra. Tanpa pewarna buatan. Hampir semua varian cocok untuk vegan; pengecualiannya Sambal Terasi yang memakai udang. Rincian bahan tiap produk ada di katalog.",
      en: "Our main ingredients are fresh tomatoes and chilies from partner farms. No artificial coloring. Nearly every variant is vegan-friendly; the exception is Sambal Terasi, which contains shrimp. Full ingredients for each product are in the catalog.",
      link: ["#produk", "Buka katalog", "Open the catalog"],
    },
    {
      pattern: /sampel|sample|contoh produk|tester|coba dulu/,
      topic: "sampel",
      id: "Sampel tersedia untuk calon distributor dan pelaku horeka: satu kotak berisi enam varian pilihan. Isi formulir kemitraan dan sebutkan varian yang ingin dicoba.",
      en: "Samples are available for prospective distributors and food-service buyers: one box with six variants of your choice. Fill in the partnership form and name the variants you want to try.",
      link: ["#kontak", "Minta sampel", "Request samples"],
    },
    {
      pattern: /bayar|pembayaran|payment|\blc\b|l c|\btt\b|transfer|termin|dp\b|deposit/,
      topic: "bayar",
      id: "Untuk ekspor kami menerima T/T (30% di muka, 70% sebelum dokumen dilepas) atau L/C at sight. Incoterm yang tersedia FOB, CFR, dan CIF.",
      en: "For export we accept T/T (30% in advance, 70% before documents are released) or L/C at sight. Available incoterms are FOB, CFR and CIF.",
    },
    {
      pattern: /kontak|contact|alamat|address|telepon|phone|email|whatsapp|\bwa\b|kunjung|visit|lokasi|location|pabrik|factory|jam buka|jam kerja|office hours/,
      topic: "kontak",
      id: `Pabrik kami di ${site.factory.area}, ${site.factory.city}. Tim ekspor melayani ${site.hours.id}. Cara tercepat: isi formulir kemitraan, pesannya langsung tersusun untuk dikirim.`,
      en: `Our factory is in ${site.factory.area}, ${site.factory.city}. The export team is available ${site.hours.en}. The fastest way: fill in the partnership form and the message is drafted for you.`,
      link: ["#kontak", "Buka formulir", "Open the form"],
    },
    {
      pattern: /distributor|\bagen\b|reseller|kemitraan|partner|kerja sama|kerjasama|horeka|horeca|restoran|restaurant|supplier|pemasok/,
      topic: "mitra",
      id: "Kami mencari distributor dan pemasok horeka di Arab Saudi dan negara Teluk. Mitra mendapat dukungan label Arab, dokumen ekspor lengkap, dan stok penyangga di gudang Jeddah.",
      en: "We are looking for distributors and food-service suppliers in Saudi Arabia and the Gulf. Partners get Arabic labelling, full export documents and buffer stock at the Jeddah warehouse.",
      link: ["#kontak", "Ajukan kemitraan", "Apply for partnership"],
    },
    {
      pattern: /cerita|proses|process|bagaimana dibuat|how is it made|kebun|farm|petani|panen|harvest/,
      topic: "proses",
      id: "Tomat dari Lembang dan cabai dari Cikajang dipanen pagi, tiba di pabrik Cikarang di hari yang sama, lalu disortir, dicuci, digiling, dan dimasak pelan di ketel. Setelah diuji lab, saus dikemas dan berlayar sekitar 21 hari ke Jeddah. Seluruh perjalanannya bisa dilihat di bagian atas halaman.",
      en: "Tomatoes from Lembang and chilies from Cikajang are harvested in the morning, reach the Cikarang factory the same day, then get sorted, washed, crushed and slow-cooked in kettles. After lab tests the sauce is packed and sails about 21 days to Jeddah. The whole journey plays at the top of the page.",
      link: ["#perjalanan", "Lihat perjalanannya", "Watch the journey"],
    },
  ];
  for (const item of topics) {
    if (!item.pattern.test(text)) continue;
    return {
      text: t(item.id, item.en),
      cards: item.link ? [{ kind: "link", href: item.link[0], label: t(item.link[1], item.link[2]) }] : [],
      chips: baseChips,
      topic: item.topic,
      fixed: item.fixed,
    };
  }

  if (has(text, /^(hai|halo|hallo|helo|hello|hi|hey|pagi|siang|sore|malam|assalamualaikum|salam|permisi|test|tes)\b/)) {
    return {
      text: t(
        `Halo, saya ${site.assistant}, asisten ${site.name}. Saya bisa bantu pilih saus yang cocok, cek stok hari ini, hitung muatan kontainer, atau lacak batch.`,
        `Hello, I am ${site.assistant}, the ${site.name} assistant. I can help pick the right sauce, check today's stock, plan a container load or track a batch.`,
      ),
      cards: [],
      chips: baseChips,
      topic: "sapa",
    };
  }
  if (has(text, /\b(terima kasih|makasih|trims|thanks|thank you|thx|oke|okay|ok|sip|mantap)\b/)) {
    return { text: t("Sama-sama. Kalau ada yang lain, tulis saja.", "You are welcome. If there is anything else, just ask."), cards: [], chips: baseChips, topic: "terima-kasih" };
  }
  if (has(text, /siapa kamu|siapa anda|kamu siapa|who are you|are you a bot|robot|\bai\b|manusia|human/)) {
    return {
      text: t(
        `Saya ${site.assistant}, asisten otomatis ${site.name}. Angka stok, muatan, dan status batch yang saya berikan dihitung dari data yang sama dengan halaman ini.`,
        `I am ${site.assistant}, the automated assistant for ${site.name}. The stock, load and batch figures I give are computed from the same data as this page.`,
      ),
      cards: [],
      chips: baseChips,
      topic: "siapa",
    };
  }

  return {
    text: t(
      "Saya belum menangkap maksudnya. Saya bisa bantu soal produk dan rekomendasi saus, stok hari ini, muatan kontainer, lama pengiriman, sertifikat, dan lacak batch.",
      "I did not quite catch that. I can help with products and sauce recommendations, today's stock, container loads, shipping times, certificates and batch tracking.",
    ),
    cards: [],
    chips: baseChips,
    topic: "lain",
  };
}
