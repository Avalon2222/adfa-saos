import assert from "node:assert/strict";
import { test } from "node:test";
import { ports } from "../src/data/ports.ts";
import { dishes, productBySku, productBySlug, products } from "../src/data/products.ts";
import { captions, chapterNames } from "../src/data/story.ts";
import { beat, cameraKeys, chapterAt, chapters, lightKeys, shipAt, SHIP_FROM, SHIP_TO, voyage } from "../src/film/timeline.ts";

test("katalog berisi 20 produk: 10 saus tomat dan 10 sambal", () => {
  assert.equal(products.length, 20);
  assert.equal(products.filter((item) => item.family === "tomat").length, 10);
  assert.equal(products.filter((item) => item.family === "sambal").length, 10);
});

test("kode dan slug produk unik dan bisa dicari", () => {
  assert.equal(new Set(products.map((item) => item.sku)).size, 20);
  assert.equal(new Set(products.map((item) => item.slug)).size, 20);
  for (const product of products) {
    assert.match(product.sku, product.family === "tomat" ? /^T(0[1-9]|10)$/ : /^S(0[1-9]|10)$/);
    assert.equal(productBySku(product.sku.toLowerCase()), product);
    assert.equal(productBySlug(product.slug), product);
  }
});

test("tiap produk punya data lengkap dan masuk akal", () => {
  for (const product of products) {
    for (const text of [product.name, product.note, product.about, product.ingredients]) {
      assert.ok(text.id.trim().length > 0 && text.en.trim().length > 0, `${product.sku} teks dua bahasa`);
    }
    assert.match(product.arabic, /[\u0600-\u06ff]/, `${product.sku} nama Arab`);
    assert.ok(product.heat >= 0 && product.heat <= 5);
    if (product.family === "tomat") assert.ok(product.heat <= 2, `${product.sku} saus tomat tidak boleh terlalu pedas`);
    assert.ok(product.perCarton > 0 && product.cartonKg > 0 && product.base >= 120);
    assert.ok(product.carton.every((side) => side >= 10 && side <= 60), `${product.sku} ukuran karton`);
    assert.ok(product.shelfMonths >= 12 && product.shelfMonths <= 24);
    assert.ok(product.ph >= 3 && product.ph <= 4.6, `${product.sku} pH saus harus asam`);
    assert.ok(product.pairs.length >= 2 && product.pairs.every((dish) => dish in dishes));
    for (const colour of Object.values(product.tone)) assert.match(colour, /^#[0-9a-f]{6}$/i);
  }
});

test("pelabuhan tujuan: Jeddah ada dan lama pelayaran wajar", () => {
  assert.equal(ports[0]!.id, "jeddah");
  assert.equal(new Set(ports.map((port) => port.id)).size, ports.length);
  for (const port of ports) assert.ok(port.days >= 8 && port.days <= 35 && port.km > 3000);
});

test("babak adegan menyambung dari 0 sampai 1", () => {
  assert.equal(chapters[0]!.from, 0);
  assert.equal(chapters.at(-1)!.to, 1);
  chapters.slice(1).forEach((chapter, index) => assert.equal(chapter.from, chapters[index]!.to));
  for (const chapter of chapters) assert.ok(chapterNames[chapter.id].id && chapterNames[chapter.id].en);
  assert.equal(chapterAt(0), 0);
  assert.equal(chapterAt(0.5), 2);
  assert.equal(chapterAt(1), chapters.length - 1);
});

test("keterangan adegan muncul berurutan, tidak saling menimpa, dan berada di babaknya", () => {
  let previousEnd = 0;
  for (const caption of captions) {
    const [a, b, c, d] = caption.band;
    assert.ok(a < b && b < c && c < d, `${caption.id} urutan angka`);
    assert.ok(a >= previousEnd - 1e-9, `${caption.id} menimpa keterangan sebelumnya`);
    previousEnd = d;
    const middle = (b + c) / 2;
    assert.equal(chapters[chapterAt(middle)]!.id, caption.chapter, `${caption.id} babak`);
    assert.ok(caption.facts.length <= 3);
  }
  // Layar merah saat pergantian adegan tidak boleh bertabrakan dengan keterangan.
  for (const caption of captions) assert.ok(caption.band[2] <= 0.6815 || caption.band[1] >= 0.6995, `${caption.id} bertabrakan dengan peralihan`);
});

test("kunci kamera dan cahaya urut, dan hanya ada satu lompatan", () => {
  cameraKeys.slice(1).forEach((key, index) => assert.ok(key.p > cameraKeys[index]!.p, `kamera ${key.p}`));
  lightKeys.slice(1).forEach((key, index) => assert.ok(key.p > lightKeys[index]!.p, `cahaya ${key.p}`));
  assert.equal(cameraKeys[0]!.p, 0);
  assert.equal(cameraKeys.at(-1)!.p, 1);
  assert.equal(cameraKeys.filter((key) => key.cut).length, 1);
  for (const range of Object.values(beat)) {
    if (typeof range === "number") continue;
    assert.ok(range[0] < range[1] && range[0] >= 0 && range[1] <= 1);
  }
});

test("kapal berangkat dari Priok dan tiba di Jeddah tanpa mundur", () => {
  assert.equal(shipAt(beat.sail[0]), SHIP_FROM);
  assert.equal(shipAt(beat.dock[0] + 0.012), SHIP_TO);
  assert.equal(shipAt(1), SHIP_TO);
  let last = -1;
  for (let p = 0.7; p <= 0.9; p += 0.004) {
    const value = voyage(p);
    assert.ok(value >= last - 1e-9 && value >= 0 && value <= 1);
    last = value;
  }
});
