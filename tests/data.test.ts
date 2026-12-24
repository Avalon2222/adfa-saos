import assert from "node:assert/strict";
import { test } from "node:test";
import { ports } from "../src/data/ports.ts";
import { dishes, productBySku, productBySlug, products } from "../src/data/products.ts";
import { captions, chapterNames } from "../src/data/story.ts";
import { cameraAt, frameAt, keepInView, shots, stillFor } from "../src/film/shots.ts";
import { chapterAt, chapters, SAIL, voyage } from "../src/film/timeline.ts";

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
  // Pintu peti kemas yang menutup lalu membuka tidak boleh tertutup keterangan.
  const door = shots.find((shot) => shot.id === "pintu")!;
  for (const caption of captions) assert.ok(caption.band[3] <= door.from - door.blend || caption.band[0] >= door.to, `${caption.id} bertabrakan dengan pintu peti kemas`);
  for (const caption of captions) assert.ok(shots.some((shot) => shot.id === stillFor[caption.id]), `${caption.id} tidak punya foto diam`);
});

test("foto adegan menyambung dari 0 sampai 1 dan berada di babaknya", () => {
  assert.equal(shots[0]!.from, 0);
  assert.equal(shots.at(-1)!.to, 1);
  assert.equal(new Set(shots.map((shot) => shot.id)).size, shots.length);
  shots.forEach((shot, index) => {
    assert.ok(shot.to > shot.from, `${shot.id} rentang`);
    if (index > 0) assert.equal(shot.from, shots[index - 1]!.to, `${shot.id} tidak menyambung`);
    // Perpindahan masuk dan keluar tidak boleh saling menimpa.
    const next = shots[index + 1];
    assert.ok(shot.blend + (next?.blend ?? 0) < shot.to - shot.from, `${shot.id} terlalu pendek untuk perpindahannya`);
    assert.ok(Math.min(...shot.zoom) >= 1.03, `${shot.id} zoom terlalu kecil, tepi foto bisa terlihat`);
    const middle = (shot.from + shot.to) / 2;
    assert.equal(chapters[chapterAt(middle)]!.id, shot.chapter, `${shot.id} babak`);
  });
  for (const chapter of chapters) assert.ok(shots.some((shot) => shot.from === chapter.from), `babak ${chapter.id} tidak mulai di pergantian foto`);
});

test("di setiap posisi scroll ada foto yang terlihat, dan perpindahannya mulus", () => {
  let last = frameAt(0);
  assert.deepEqual({ a: last.a, b: last.b, mix: last.mix }, { a: 0, b: 0, mix: 0 });
  for (let step = 1; step <= 5000; step += 1) {
    const p = step / 5000;
    const frame = frameAt(p);
    assert.ok(frame.mix >= 0 && frame.mix <= 1);
    assert.ok(frame.b === frame.a || frame.b === frame.a + 1, `lompat di ${p}`);
    assert.ok(frame.a >= last.a && frame.a <= last.a + 1, `mundur atau melompati foto di ${p}`);
    if (frame.a === last.a && frame.b === last.b) assert.ok(frame.mix >= last.mix - 1e-9 && frame.mix - last.mix < 0.06, `campuran melonjak di ${p}`);
    const camera = cameraAt(frame.a, p);
    assert.ok(camera.t >= 0 && camera.t <= 1 && camera.zoom >= 1.03);
    last = frame;
  }
  const end = frameAt(1);
  assert.equal(end.a, shots.length - 1);
  // Pintu menutup dengan foto pintu sebagai tujuan, lalu membuka dari foto pintu.
  const door = shots.findIndex((shot) => shot.id === "pintu");
  assert.equal(shots[door]!.enter, "tutup");
  assert.equal(shots[door + 1]!.enter, "buka");
  const shut = frameAt((shots[door]!.from + shots[door]!.to) / 2);
  assert.deepEqual({ a: shut.a, b: shut.b, mix: shut.mix }, { a: door, b: door, mix: 0 });
});

test("adegan terakhir: botol dan piring tetap terlihat di layar sempit", () => {
  const pour = shots[shots.length - 1]!;
  assert.equal(pour.id, "meja");
  assert.ok(pour.keep && pour.keep[0] < pour.keep[1] && pour.keep[0] >= 0 && pour.keep[1] <= 1);
  const keep = pour.keep!;
  // Layar lebar: geser dari sutradara dibiarkan apa adanya.
  assert.equal(keepInView(0.03, 0.43, keep), 0.03);
  // Layar 4:3: seluruh rentang masih muat, jadi kedua tepinya harus masuk layar.
  const half = 0.35;
  const x = keepInView(0.03, half, keep);
  assert.ok(0.5 + x - half <= keep[0] + 1e-9 && 0.5 + x + half >= keep[1] - 1e-9);
  // Layar yang lebih sempit dari rentangnya: tengah rentang yang dipakai.
  assert.ok(Math.abs(0.5 + keepInView(0, 0.2, keep) - (keep[0] + keep[1]) / 2) < 1e-9);
  assert.equal(keepInView(0.02, 0.3), 0.02);
  // Foto potret boleh punya geser sendiri.
  assert.deepEqual([cameraAt(shots.length - 1, 0.97, true).x, cameraAt(shots.length - 1, 0.97).x > 0], [pour.panTall![0], true]);
});

test("kapal berangkat dari Priok dan tiba di Jeddah tanpa mundur", () => {
  const sea = shots.find((shot) => shot.id === "kapal")!;
  assert.ok(SAIL[0] >= sea.from && SAIL[1] <= sea.to);
  assert.equal(voyage(SAIL[0]), 0);
  assert.equal(voyage(SAIL[1]), 1);
  assert.equal(voyage(1), 1);
  let last = -1;
  for (let p = 0.7; p <= 0.9; p += 0.004) {
    const value = voyage(p);
    assert.ok(value >= last - 1e-9 && value >= 0 && value <= 1);
    last = value;
  }
});
