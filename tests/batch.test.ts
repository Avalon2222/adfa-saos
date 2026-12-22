import assert from "node:assert/strict";
import { test } from "node:test";
import { KEEP_DAYS, batchCode, findBatch, sampleCodes } from "../src/lib/batch.ts";
import { addDays, dayIndex } from "../src/lib/format.ts";

const today = "2026-12-23";

test("kode batch dibentuk dari produk, tanggal masak, dan lini", () => {
  assert.equal(batchCode("t01", "2026-12-04", "b"), "AS-T01-261204-B");
});

test("kode terbaca walau ditulis longgar", () => {
  for (const text of ["AS-T01-261204-B", "as t01 261204 b", "tolong lacak AST01261204B ya"]) {
    const result = findBatch(text, today);
    assert.ok(result.ok, text);
    assert.equal(result.batch.code, "AS-T01-261204-B");
    assert.equal(result.batch.made, "2026-12-04");
  }
});

test("kode yang sama selalu memberi cerita yang sama", () => {
  assert.deepEqual(findBatch("AS-S07-261201-A", today), findBatch("AS-S07-261201-A", today));
});

test("alasan gagal dibedakan", () => {
  const reason = (text: string) => {
    const result = findBatch(text, today);
    return result.ok ? "ok" : result.reason;
  };
  assert.equal(reason("halo"), "format");
  assert.equal(reason("AS-T11-261204-B"), "produk");
  assert.equal(reason("AS-T01-261340-B"), "tanggal");
  assert.equal(reason("AS-T01-270115-B"), "belum");
  assert.equal(reason(batchCode("T01", addDays(today, -KEEP_DAYS - 1), "A")), "lama");
  assert.equal(reason(batchCode("T01", addDays(today, -KEEP_DAYS), "A")), "ok");
});

test("tahap berjalan mengikuti umur batch", () => {
  const at = (age: number) => {
    const result = findBatch(batchCode("T01", addDays(today, -age), "A"), today);
    assert.ok(result.ok);
    return result.batch;
  };
  assert.equal(at(0).now.id, "masak");
  assert.equal(at(2).now.id, "kemas");
  assert.equal(at(10).now.id, "berlayar");
  assert.equal(at(28).now.id, "tiba");
  assert.equal(at(40).now.id, "restoran");
  assert.equal(at(40).done, true);
  assert.equal(at(5).sea, 0);
  assert.ok(at(16).sea > 0.4 && at(16).sea < 0.6);
  assert.equal(at(30).sea, 1);
});

test("urutan tahap rapi: selesai, satu berjalan, lalu menunggu", () => {
  for (let age = 0; age <= 45; age += 1) {
    const result = findBatch(batchCode("S03", addDays(today, -age), "C"), today);
    assert.ok(result.ok);
    const { steps, done } = result.batch;
    assert.equal(steps.length, 11);
    steps.slice(1).forEach((step, index) => assert.ok(dayIndex(step.day) >= dayIndex(steps[index]!.day)));
    const states = steps.map((step) => step.state).join(",");
    assert.match(states, done ? /^(selesai,?)+$/ : /^(selesai,)*berjalan(,menunggu)*$/);
  }
});

test("kode contoh selalu valid: sudah tiba, sedang berlayar, baru dikemas", () => {
  const [arrived, sailing, fresh] = sampleCodes(today).map((code) => {
    const result = findBatch(code, today);
    assert.ok(result.ok, code);
    return result.batch;
  });
  assert.equal(arrived!.done, true);
  assert.equal(sailing!.now.id, "berlayar");
  assert.equal(fresh!.now.id, "kemas");
});
