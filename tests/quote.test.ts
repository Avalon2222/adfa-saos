import assert from "node:assert/strict";
import { test } from "node:test";
import { recommend } from "../src/lib/finder.ts";
import { MAX_CARTONS } from "../src/lib/load.ts";
import { emptyQuote, parseShare, shareQuery, tidyQuote } from "../src/lib/quote.ts";

test("penawaran dirapikan dari masukan apa pun", () => {
  assert.deepEqual(tidyQuote(null), emptyQuote);
  assert.deepEqual(tidyQuote({ lines: "x", port: 5, incoterm: "DDP" }), emptyQuote);
  const quote = tidyQuote({ lines: [{ sku: "t01", cartons: "120" }, { sku: "T01", cartons: 5 }, { sku: "ZZ", cartons: 9 }, { sku: "S02", cartons: 1e9 }], port: "dammam", incoterm: "FOB" });
  assert.deepEqual(quote.lines, [{ sku: "T01", cartons: 120 }, { sku: "S02", cartons: MAX_CARTONS }]);
  assert.equal(quote.port, "dammam");
  assert.equal(quote.incoterm, "FOB");
});

test("tautan berbagi bisa dibaca kembali", () => {
  const quote = tidyQuote({ lines: [{ sku: "T01", cartons: 200 }, { sku: "S10", cartons: 150 }], port: "dubai", incoterm: "CFR" });
  assert.deepEqual(parseShare(`?${shareQuery(quote)}`), quote);
});

test("tautan rusak tidak menghasilkan penawaran", () => {
  assert.equal(parseShare(""), null);
  assert.equal(parseShare("?rfq="), null);
  assert.equal(parseShare("?rfq=XX:10,T01:abc"), null);
  assert.deepEqual(parseShare("?rfq=T01:10,<script>:5&port=nowhere&inc=zzz"), { lines: [{ sku: "T01", cartons: 10 }], port: "jeddah", incoterm: "CIF" });
});

test("rekomendasi mengikuti hidangan dan tingkat pedas", () => {
  const forRice = recommend({ dish: "nasi-arab" }, 3);
  assert.equal(forRice.length, 3);
  assert.ok(forRice.every((product) => product.pairs.includes("nasi-arab")));
  const mild = recommend({ heat: 0 }, 3);
  assert.ok(mild.every((product) => product.heat <= 1));
  const hot = recommend({ heat: 5 }, 3);
  assert.equal(hot[0]!.heat, 5);
  assert.ok(hot.every((product) => product.heat >= 3));
  assert.ok(recommend({ dish: "ayam", family: "tomat" }, 5).every((product) => product.family === "tomat"));
  assert.equal(recommend({}, 20).length, 20);
});
