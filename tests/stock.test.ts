import assert from "node:assert/strict";
import { test } from "node:test";
import { products } from "../src/data/products.ts";
import { addDays, dayIndex } from "../src/lib/format.ts";
import { stockBoard, stockOf, stockSummary } from "../src/lib/stock.ts";

const today = "2026-12-23";

test("stok untuk tanggal yang sama selalu sama", () => {
  assert.deepEqual(stockBoard(today), stockBoard(today));
});

test("stok berubah dari hari ke hari", () => {
  const changed = products.filter((product) => stockOf(product, today).factory !== stockOf(product, addDays(today, 1)).factory);
  assert.ok(changed.length >= 15);
});

test("papan stok memuat 20 baris dengan angka yang wajar", () => {
  const rows = stockBoard(today);
  assert.equal(rows.length, 20);
  for (const row of rows) {
    assert.ok(Number.isInteger(row.factory) && row.factory >= 12 && row.factory % 12 === 0, `${row.sku} pabrik`);
    assert.ok(Number.isInteger(row.jeddah) && row.jeddah >= 0, `${row.sku} Jeddah`);
    assert.ok(row.sailing >= 0);
    assert.ok(dayIndex(row.nextBatch) > dayIndex(today), `${row.sku} batch berikutnya harus di depan`);
    assert.ok(dayIndex(row.sailingEta) > dayIndex(today));
  }
});

test("status mengikuti isi gudang", () => {
  for (let offset = 0; offset < 30; offset += 1) {
    for (const row of stockBoard(addDays(today, offset))) {
      const expected = row.level >= 0.5 ? "tersedia" : row.level >= 0.2 ? "menipis" : "produksi";
      assert.equal(row.status, expected);
    }
  }
});

test("dalam sebulan tiap produk pernah penuh dan pernah menipis", () => {
  for (const product of products) {
    const seen = new Set<string>();
    for (let offset = 0; offset < 30; offset += 1) seen.add(stockOf(product, addDays(today, offset)).status);
    assert.ok(seen.has("tersedia"), `${product.sku} tidak pernah tersedia`);
    assert.ok(seen.size >= 2, `${product.sku} stoknya tidak pernah berubah status`);
  }
});

test("ringkasan sama dengan jumlah barisnya", () => {
  const rows = stockBoard(today);
  const total = stockSummary(rows);
  assert.equal(total.factory, rows.reduce((sum, row) => sum + row.factory, 0));
  assert.equal(total.ready + total.low + total.restock, 20);
});
