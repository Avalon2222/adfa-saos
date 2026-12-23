import assert from "node:assert/strict";
import { test } from "node:test";
import { products } from "../src/data/products.ts";
import { batchCode } from "../src/lib/batch.ts";
import { answer, guessLang, mentioned, readLines } from "../src/lib/chat/engine.ts";
import type { Answer, Turn } from "../src/lib/chat/engine.ts";
import { knowledge, readModelText, reply, systemPrompt } from "../src/lib/chat/model.ts";
import { addDays } from "../src/lib/format.ts";
import { planLoad } from "../src/lib/load.ts";
import { stockOf } from "../src/lib/stock.ts";

const today = "2026-12-23";
const ask = (text: string, lang: "id" | "en" = "id"): Answer => answer([{ role: "user", text }], lang, today);
const money = /\brp\b|rupiah|usd|\$|riyal|\bsar\b/i;

test("bahasa pesan dikenali", () => {
  assert.equal(guessLang("berapa stok saus tomat klasik?", "en"), "id");
  assert.equal(guessLang("how much stock do you have?", "id"), "en");
  assert.equal(guessLang("T01", "en"), "en");
});

test("produk dikenali dari kode maupun namanya", () => {
  assert.deepEqual(mentioned("stok T01 dan s10").map((product) => product.sku), ["T01", "S10"]);
  for (const product of products) {
    assert.ok(mentioned(`ada ${product.name.id}?`).some((item) => item.sku === product.sku), product.name.id);
    assert.ok(mentioned(`do you have ${product.name.en}?`).some((item) => item.sku === product.sku), product.name.en);
  }
});

test("jumlah karton terbaca dari kalimat", () => {
  assert.deepEqual(readLines("300 karton T01 dan 200 karton S01"), [{ sku: "T01", cartons: 300 }, { sku: "S01", cartons: 200 }]);
  assert.deepEqual(readLines("I need 1,200 cartons of T05"), [{ sku: "T05", cartons: 1200 }]);
  assert.deepEqual(readLines("stok T01"), []);
});

test("pertanyaan stok dijawab dengan angka papan stok", () => {
  const reply = ask("stok T01 ada berapa?");
  const row = stockOf(products[0]!, today);
  assert.equal(reply.topic, "stok");
  assert.ok(reply.text.replace(/\./g, "").includes(String(row.factory)));
  assert.deepEqual(reply.cards[0], { kind: "stock", skus: ["T01"] });
  assert.equal(ask("cek stok hari ini").topic, "stok");
});

test("hitung muatan memakai kalkulator yang sama dengan halaman", () => {
  const reply = ask("300 karton T01 dan 200 karton S01 muat di kontainer apa?");
  const plan = planLoad([{ sku: "T01", cartons: 300 }, { sku: "S01", cartons: 200 }]);
  assert.equal(reply.topic, "muatan");
  assert.deepEqual(reply.cards[0], { kind: "load", lines: [{ sku: "T01", cartons: 300 }, { sku: "S01", cartons: 200 }] });
  assert.ok(reply.text.includes("500 karton"));
  if (plan.kind !== "lcl") assert.ok(reply.text.includes(plan.kind.toUpperCase()));
  assert.match(ask("50 karton T01").text, /Minimal pesanan ekspor 100 karton/);
});

test("kode batch dilacak, kode salah diberi contoh", () => {
  const code = batchCode("T01", addDays(today, -15), "B");
  const found = ask(`lacak ${code}`);
  assert.equal(found.topic, "lacak");
  assert.equal(found.fixed, true);
  assert.deepEqual(found.cards, [{ kind: "batch", code }]);
  assert.match(found.text, /berlayar menuju Jeddah/);
  const missing = ask("AS-T01-290101-A");
  assert.equal(missing.topic, "lacak-gagal");
  assert.match(missing.text, /AS-T01-\d{6}-B/);
});

test("tidak pernah menyebut harga", () => {
  const price = ask("harga saus tomat klasik berapa?");
  assert.equal(price.topic, "harga");
  assert.equal(price.fixed, true);
  for (const text of ["harga T01", "how much is the shatta?", "berapa biaya kirim ke Jeddah", "diskon kalau beli banyak?", "price list please"]) {
    for (const lang of ["id", "en"] as const) assert.doesNotMatch(ask(text, lang).text, money, text);
  }
});

test("terus terang bahwa ini proyek konsep", () => {
  for (const text of ["ini perusahaan asli?", "is this a real company?", "ini penipuan bukan"]) {
    const reply = ask(text);
    assert.equal(reply.topic, "konsep");
    assert.equal(reply.fixed, true);
    assert.match(reply.text, /proyek konsep|concept project/);
  }
});

test("rekomendasi sesuai hidangan dan bahasa", () => {
  const reply = ask("saus apa yang cocok untuk ayam goreng?");
  assert.equal(reply.topic, "rekomendasi");
  const card = reply.cards[0]!;
  assert.ok(card.kind === "products" && card.skus.length === 3);
  const english = ask("which sauce goes with shawarma?", "id");
  assert.equal(english.topic, "rekomendasi");
  assert.match(english.text, /^For shawarma/);
});

test("pertanyaan gabungan hidangan dan muatan dijawab dua-duanya", () => {
  const both = ask("saus apa yang cocok buat nasi mandi, terus muat berapa karton di 20 feet?");
  assert.equal(both.topic, "rekomendasi");
  assert.deepEqual(both.cards.map((card) => card.kind), ["products", "load"]);
  assert.match(both.text, /20GP/);
  const load = both.cards[1]!;
  assert.ok(load.kind === "load" && load.lines[0]!.cartons > 0);
  const english = ask("which sauce for shawarma, and how many cartons fit a 40 feet container?", "en");
  assert.match(english.text, /40GP/);
  assert.equal(ask("muat berapa karton di 20 feet?").topic, "muatan-tanya");
});

test("permintaan lanjutan dari tombol saran tetap nyambung", () => {
  assert.deepEqual(ask("Yang lebih pedas").cards[0], { kind: "products", skus: ["S07", "S02", "S03"] });
  assert.equal(ask("Something hotter", "en").topic, "rekomendasi");
  const arab = ask("Produk khas Arab");
  assert.equal(arab.topic, "khas-arab");
  assert.deepEqual(arab.cards[0], { kind: "products", skus: ["T10", "S10"] });
  assert.equal(ask("Arab-style products", "en").topic, "khas-arab");
  const fit = ask("Muat berapa T01 di 20 feet?");
  assert.equal(ask(fit.chips[0]!).topic, "muatan");
});

test("setiap tombol saran menghasilkan jawaban yang dikenali", () => {
  for (const lang of ["id", "en"] as const) {
    const seen = new Set<string>();
    const queue: Turn[][] = ["halo", "produknya apa saja?", "lacak batch", "harga", "stok T05", "S07"].map((text) => [{ role: "user", text }]);
    while (queue.length) {
      const turns = queue.shift()!;
      const question = turns.at(-1)!.text;
      if (seen.has(question)) continue;
      seen.add(question);
      const reply = answer(turns, lang, today);
      assert.notEqual(reply.topic, "lain", `${lang}: ${question}`);
      for (const chip of reply.chips) queue.push([...turns, { role: "bot", text: reply.text }, { role: "user", text: chip }]);
    }
    assert.ok(seen.size > 15);
  }
});

test("pertanyaan lanjutan merujuk ke produk yang sedang dibicarakan", () => {
  const first: Turn[] = [{ role: "user", text: "ceritakan sambal terasi" }];
  const intro = answer(first, "id", today);
  assert.equal(intro.topic, "produk");
  const history: Turn[] = [...first, { role: "bot", text: intro.text }];
  const pairing = answer([...history, { role: "user", text: "Cocok untuk makanan apa?" }], "id", today);
  assert.equal(pairing.topic, "pasangan");
  assert.deepEqual(pairing.cards[0], { kind: "products", skus: ["S04"] });
  const stock = answer([...history, { role: "user", text: "stoknya berapa?" }], "id", today);
  assert.deepEqual(stock.cards[0], { kind: "stock", skus: ["S04"] });
  assert.equal(ask("stok hari ini gimana").cards[0]!.kind === "stock" && ask("stok hari ini gimana").text.startsWith("Hari ini"), true);
});

test("topik umum terjawab dan selalu ada jawaban", () => {
  const topics: [string, string][] = [
    ["berapa minimal pesanan?", "moq"],
    ["sudah halal?", "sertifikat"],
    ["berapa lama kirim ke Jeddah?", "pengiriman"],
    ["bisa private label?", "maklon"],
    ["bisa minta sampel?", "sampel"],
    ["produknya apa saja?", "katalog"],
    ["halo", "sapa"],
  ];
  for (const [text, topic] of topics) assert.equal(ask(text).topic, topic, text);
  const other = ask("cuaca besok gimana");
  assert.equal(other.topic, "lain");
  assert.ok(other.text.length > 20 && other.chips.length > 0);
  assert.equal(ask("   ").topic, "kosong");
});

test("semua jawaban mesin rapi: tidak kosong, tidak menyebut uang, kartu mengarah ke tempat yang ada", () => {
  const questions = ["halo", "stok sambal bawang", "T03", "muat berapa T01 di 20 feet?", "kontainer", "lacak batch", "yang pedas banget", "terima kasih", "kamu siapa?", "cara bayar", "alamat pabrik", "bahan pengawet?", "cara simpan", "prosesnya gimana", "mau jadi distributor"];
  for (const question of questions) {
    for (const lang of ["id", "en"] as const) {
      const reply = ask(question, lang);
      assert.ok(reply.text.length > 10, question);
      assert.doesNotMatch(reply.text, money, question);
      assert.doesNotMatch(reply.text, /undefined|NaN|\[object/, question);
      for (const card of reply.cards) {
        if (card.kind === "link") assert.match(card.href, /^(#(perjalanan|produk|stok|muatan|lacak|ekspor|kontak)|https:\/\/adfa-stones\.vercel\.app\/)/, question);
        if (card.kind === "products" || card.kind === "stock") assert.ok(card.skus.every((sku) => products.some((product) => product.sku === sku)));
      }
    }
  }
});

test("pengetahuan model memuat 20 produk dan tetap ringkas", () => {
  const text = knowledge();
  for (const product of products) assert.ok(text.includes(product.sku) && text.includes(product.name.id));
  assert.match(text, /PROYEK KONSEP/);
  assert.match(text, /TIDAK ADA daftar harga/);
  assert.ok(systemPrompt("id", ask("stok T01"), today).length < 9_000);
});

test("tulisan model ditolak kalau menyebut uang atau mengarang angka", () => {
  const engine = ask("stok T01 ada berapa?");
  const row = stockOf(products[0]!, today);
  assert.equal(readModelText(`Stok Saus Tomat Klasik di Cikarang ${row.factory} karton, siap kirim.`, engine, today), `Stok Saus Tomat Klasik di Cikarang ${row.factory} karton, siap kirim.`);
  assert.equal(readModelText("Stoknya 98765 karton, aman.", engine, today), null);
  assert.equal(readModelText("Harganya Rp 25.000 per botol.", engine, today), null);
  assert.equal(readModelText("It costs 12 USD per carton.", engine, today), null);
  assert.equal(readModelText("ok", engine, today), null);
  assert.equal(readModelText("**Stok aman**, silakan lihat rinciannya.", engine, today), "Stok aman, silakan lihat rinciannya.");
  const fits = ask("saus apa yang cocok buat nasi mandi, terus muat berapa karton di 20 feet?");
  assert.equal(readModelText("Satu peti 20 feet memuat sekitar 2\u202f009 karton.", fits, today), "Satu peti 20 feet memuat sekitar 2.009 karton.");
  assert.equal(readModelText("A 20 foot box holds about 2 009 cartons.", fits, today, "en"), "A 20 foot box holds about 2,009 cartons.");
  assert.notEqual(readModelText("Isinya 600 400 karton campur.", fits, today), "Isinya 600.400 karton campur.");
  const plain = ask("halo");
  assert.equal(readModelText("Halo, silakan lihat kartu di bawah ini.", plain, today), null);
});

test("tanpa kunci model, jawaban datang dari mesin", async () => {
  const result = await reply([{ role: "user", text: "stok T01" }], "id", today, undefined);
  assert.equal(result.mode, "quick");
  assert.equal(result.topic, "stok");
});
