/**
 * Memotret gambar diam adegan dan gambar katalog dari halaman /studio.
 * Jalankan `npm run dev`, lalu `node scripts/potret.cjs` (butuh Playwright dan sharp terpasang).
 * Hasilnya masuk ke public/stills dan public/products.
 */
const { chromium } = require("playwright");
const sharp = require("sharp");
const fs = require("node:fs");
const path = require("node:path");

/** POTRET=produk atau POTRET=adegan untuk memotret sebagian saja. ADEGAN=produk,meja membatasi adegan yang dipotret ulang. */
const only = process.env.POTRET || "";
const scenes = (process.env.ADEGAN || "").split(",").filter(Boolean);
const base = process.env.STUDIO_URL || "http://localhost:3000/studio";
const root = path.join(__dirname, "..", "public");
const stills = { pembuka: 0, kebun: 0.105, logistik: 0.24, pabrik: 0.4, produk: 0.524, kemas: 0.615, ekspor: 0.798, jeddah: 0.848, meja: 1 };
const skus = [...Array.from({ length: 10 }, (_, i) => `T${String(i + 1).padStart(2, "0")}`), ...Array.from({ length: 10 }, (_, i) => `S${String(i + 1).padStart(2, "0")}`)];
const flags = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];

async function open(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await page.goto(base, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => document.body.dataset.ready === "1", null, { timeout: 180000 });
  return page;
}

const shot = (page, p) =>
  page.evaluate((value) => {
    window.film.seek(value, 3 + value * 40);
    return document.querySelector("canvas").toDataURL("image/png");
  }, p);

const bytes = (url) => Buffer.from(url.split(",")[1], "base64");

(async () => {
  fs.mkdirSync(path.join(root, "stills"), { recursive: true });
  fs.mkdirSync(path.join(root, "products"), { recursive: true });
  const browser = await chromium.launch({ args: flags });
  for (const [name, width, height] of [["lebar", 1600, 900], ["tegak", 900, 1600]]) {
    const page = await open(browser, width, height);
    for (const [key, p] of only === "produk" ? [] : Object.entries(stills).filter(([key]) => !scenes.length || scenes.includes(key))) {
      await sharp(bytes(await shot(page, p))).webp({ quality: 80 }).toFile(path.join(root, "stills", `${key}-${name}.webp`));
      console.log("adegan", key, name);
    }
    if (name === "lebar" && only !== "produk" && !scenes.length) await sharp(bytes(await shot(page, 0.24))).resize(1200, 630, { fit: "cover" }).jpeg({ quality: 86 }).toFile(path.join(root, "og.jpg"));
    if (name === "lebar" && only !== "adegan") {
      for (const sku of skus) {
        const url = await page.evaluate((code) => window.film.product(code), sku);
        await sharp(bytes(url)).resize(576, 720).webp({ quality: 88 }).toFile(path.join(root, "products", `${sku}.webp`));
        console.log("produk", sku);
      }
    }
    await page.close();
  }
  await browser.close();
})();
