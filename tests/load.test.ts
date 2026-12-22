import assert from "node:assert/strict";
import { test } from "node:test";
import { productBySku, products } from "../src/data/products.ts";
import { MAX_CARTONS, MIN_CARTONS, cartonCbm, cartonsThatFit, cleanLines, containers, perPallet, planLoad } from "../src/lib/load.ts";

test("baris pesanan dirapikan: produk asing dibuang, baris kembar digabung", () => {
  const lines = cleanLines([
    { sku: "T01", cartons: 100 },
    { sku: "t01", cartons: 50.9 },
    { sku: "X99", cartons: 10 },
    { sku: "S01", cartons: -4 },
    { sku: "S02", cartons: Number.NaN },
  ]);
  assert.deepEqual(lines.map((line) => [line.product.sku, line.cartons]), [["T01", 150]]);
  assert.equal(cleanLines([{ sku: "T01", cartons: 9_999_999 }])[0]!.cartons, MAX_CARTONS);
});

test("pesanan kosong", () => {
  const plan = planLoad([]);
  assert.equal(plan.cartons, 0);
  assert.equal(plan.kind, "lcl");
  assert.equal(plan.count, 0);
  assert.equal(plan.fill, 0);
  assert.equal(plan.meetsMinimum, false);
});

test("pesanan kecil berangkat sebagai LCL", () => {
  const plan = planLoad([{ sku: "T01", cartons: MIN_CARTONS }]);
  assert.equal(plan.kind, "lcl");
  assert.equal(plan.meetsMinimum, true);
  assert.ok(plan.cbm <= 10 && plan.kg <= 6_000);
  assert.equal(plan.units, MIN_CARTONS * productBySku("T01")!.perCarton);
});

test("jumlah, berat, dan volume dijumlahkan per baris", () => {
  const a = productBySku("T01")!;
  const b = productBySku("S01")!;
  const plan = planLoad([{ sku: "T01", cartons: 300 }, { sku: "S01", cartons: 200 }]);
  assert.equal(plan.cartons, 500);
  assert.equal(plan.kg, 300 * a.cartonKg + 200 * b.cartonKg);
  assert.ok(Math.abs(plan.cbm - (300 * cartonCbm(a) + 200 * cartonCbm(b))) < 1e-9);
  assert.ok(plan.pallets >= Math.ceil(300 / perPallet(a)));
});

test("peti kemas yang dipilih selalu cukup untuk ruang dan beratnya", () => {
  for (const product of products) {
    for (const cartons of [150, 600, 1500, 2600, 5200, 12_000]) {
      const plan = planLoad([{ sku: product.sku, cartons }]);
      if (plan.kind === "lcl") {
        assert.ok(plan.cbm <= 10 && plan.kg <= 6_000);
        continue;
      }
      const box = containers[plan.kind];
      assert.ok(plan.count >= 1);
      assert.ok(plan.cbm <= box.cbm * plan.count + 1e-6, `${product.sku} ${cartons} ruang`);
      assert.ok(plan.kg <= box.kg * plan.count + 1e-6, `${product.sku} ${cartons} berat`);
      assert.ok(plan.fill > 0 && plan.fill <= 1);
      if (plan.count > 1) assert.equal(plan.kind, "40hc");
    }
  }
});

test("satu peti kemas penuh tidak perlu peti kedua", () => {
  for (const product of products) {
    for (const kind of ["20gp", "40gp", "40hc"] as const) {
      const fit = cartonsThatFit(product, kind);
      assert.ok(fit > 0);
      const plan = planLoad([{ sku: product.sku, cartons: fit }]);
      assert.ok(plan.count <= 1, `${product.sku} ${kind}`);
      assert.ok(planLoad([{ sku: product.sku, cartons: cartonsThatFit(product, "40hc") + 1 }]).count === 2);
    }
  }
});

test("isi palet masuk akal dan tidak melebihi batas berat", () => {
  for (const product of products) {
    const count = perPallet(product);
    assert.ok(count >= 10 && count <= 200, `${product.sku} ${count}`);
    assert.ok(count * product.cartonKg <= 900);
  }
});
