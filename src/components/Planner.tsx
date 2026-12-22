"use client";

import { useMemo, useState } from "react";
import { ports, portById } from "@/data/ports";
import { packs, productBySku, products } from "@/data/products";
import { site } from "@/data/site";
import { emit } from "@/lib/bus";
import { addDays, dateLabel, num } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { MIN_CARTONS, cartonsThatFit, containers, planLoad } from "@/lib/load";
import type { ContainerKind, Line, LoadPlan } from "@/lib/load";
import { incoterms, quoteStore, shareQuery } from "@/lib/quote";
import type { Quote } from "@/lib/quote";
import type { Lang } from "@/lib/types";
import { useQuote, useToday } from "./Brand";

const PRODUCTION_DAYS = 7;

const mix = (kind: Exclude<ContainerKind, "lcl">, parts: [string, number][]): Line[] =>
  parts.map(([sku, share]) => ({ sku, cartons: Math.max(10, Math.floor((cartonsThatFit(productBySku(sku)!, kind) * share) / 10) * 10) }));

const presets: { id: string; name: [string, string]; lines: () => Line[] }[] = [
  { id: "kenal", name: ["Paket perkenalan (LCL)", "Starter mix (LCL)"], lines: () => [{ sku: "T01", cartons: 40 }, { sku: "S01", cartons: 30 }, { sku: "S10", cartons: 30 }, { sku: "T10", cartons: 20 }] },
  { id: "20", name: ["Satu 20 feet campur", "One mixed 20 ft"], lines: () => mix("20gp", [["T01", 0.4], ["T03", 0.2], ["S01", 0.2], ["S10", 0.18]]) },
  { id: "40", name: ["Satu 40HC horeka", "One 40HC food service"], lines: () => mix("40hc", [["T07", 0.4], ["S09", 0.3], ["T08", 0.15], ["T01", 0.13]]) },
];

const boxName = (plan: LoadPlan, lang: Lang) =>
  plan.kind === "lcl" ? (lang === "en" ? "LCL, shared container" : "LCL, berbagi peti kemas") : `${plan.count} × ${plan.kind === "20gp" ? "20 ft GP" : plan.kind === "40gp" ? "40 ft GP" : "40 ft HC"}`;

/** Ringkasan pesanan dalam bentuk pesan siap kirim. */
export function quoteMessage(quote: Quote, lang: Lang, today: string): string {
  const plan = planLoad(quote.lines);
  const port = portById(quote.port);
  const eta = addDays(today, PRODUCTION_DAYS + port.days);
  const rows = plan.lines.map((line) => `• ${line.product.sku} ${line.product.name[lang]} (${line.product.perCarton} × ${line.product.net}): ${num(line.cartons, lang)} ${lang === "en" ? "cartons" : "karton"}`);
  return lang === "en"
    ? [`Hello ${site.name}, I would like a quote for this order:`, ...rows, "", `Total: ${num(plan.cartons, lang)} cartons, ${num(plan.cbm, lang, 1)} CBM, ${num(plan.kg, lang)} kg gross`, `Load: ${boxName(plan, lang)}`, `Terms: ${quote.incoterm} ${port.name}`, `Target arrival: around ${dateLabel(eta, lang)}`, "", "Company:", "Contact:"].join("\n")
    : [`Halo ${site.name}, saya ingin meminta penawaran untuk pesanan ini:`, ...rows, "", `Total: ${num(plan.cartons, lang)} karton, ${num(plan.cbm, lang, 1)} CBM, ${num(plan.kg, lang)} kg kotor`, `Muatan: ${boxName(plan, lang)}`, `Syarat: ${quote.incoterm} ${port.name}`, `Target tiba: sekitar ${dateLabel(eta, lang)}`, "", "Perusahaan:", "Kontak:"].join("\n");
}

/** Kalkulator muatan sekaligus penyusun permintaan penawaran. */
export function Planner() {
  const { t, tx, lang } = useLang();
  const quote = useQuote();
  const today = useToday();
  const [pick, setPick] = useState("T01");
  const plan = useMemo(() => planLoad(quote.lines), [quote.lines]);
  const port = portById(quote.port);
  const box = plan.kind === "lcl" ? null : containers[plan.kind];
  const volume = box ? plan.cbm / (box.cbm * plan.count) : plan.cbm / 10;
  const weight = box ? plan.kg / (box.kg * plan.count) : plan.kg / 6000;
  const unused = products.filter((product) => !quote.lines.some((line) => line.sku === product.sku));
  const choice = unused.some((product) => product.sku === pick) ? pick : (unused[0]?.sku ?? "");
  const eta = today ? addDays(today, PRODUCTION_DAYS + port.days) : null;
  const message = today && plan.cartons ? quoteMessage(quote, lang, today) : "";

  const copy = async (text: string, done: string) => {
    try {
      await navigator.clipboard.writeText(text);
      emit("toast", done);
    } catch {
      emit("toast", t("Peramban menolak menyalin. Salin manual dari kotak pesan.", "The browser refused to copy. Please copy it manually."));
    }
  };

  return (
    <section id="muatan" className="band band--paper">
      <div className="wrap">
        <header className="head">
          <p className="eyebrow">{t("Kalkulator muatan", "Load calculator")}</p>
          <h2>{t("Susun pesanan, lihat muat di peti kemas apa", "Build an order, see which container it fills")}</h2>
          <p>{t(`Pilih produk dan jumlah karton. Volume, berat, palet, dan peti kemas dihitung langsung. Minimal pesanan ekspor ${MIN_CARTONS} karton, boleh campur.`, `Pick products and carton counts. Volume, weight, pallets and container are worked out instantly. The export minimum is ${MIN_CARTONS} cartons, mixed products allowed.`)}</p>
        </header>

        <div className="plan">
          <div className="plan__lines">
            <div className="plan__presets">
              <span>{t("Mulai cepat:", "Quick start:")}</span>
              {presets.map((preset) => (
                <button key={preset.id} type="button" className="chip" onClick={() => quoteStore.replace(preset.lines())}>{t(...preset.name)}</button>
              ))}
            </div>
            {plan.lines.length === 0 ? (
              <p className="empty">{t("Belum ada produk. Tambahkan dari katalog, dari daftar di bawah, atau pakai salah satu paket di atas.", "No products yet. Add from the catalog, from the list below, or use one of the presets above.")}</p>
            ) : (
              <ul className="lines">
                {plan.lines.map(({ product, cartons }) => (
                  <li key={product.sku}>
                    <span className="board__dot" style={{ background: product.tone.label }} aria-hidden="true" />
                    <span className="lines__name">
                      <b>{tx(product.name)}</b>
                      <small>{product.sku} · {product.perCarton} × {product.net} · {num(cartons * product.perCarton, lang)} {t("kemasan", "units")}</small>
                    </span>
                    <label className="stepper">
                      <span className="sr">{t(`Karton ${product.name.id}`, `Cartons of ${product.name.en}`)}</span>
                      <button type="button" onClick={() => (cartons <= 10 ? quoteStore.remove(product.sku) : quoteStore.set(product.sku, cartons - 10))} aria-label={t("Kurangi 10", "Minus 10")}>−</button>
                      <input type="number" inputMode="numeric" min={1} max={20000} value={cartons} onChange={(event) => quoteStore.set(product.sku, Math.floor(Number(event.target.value) || 1))} />
                      <button type="button" onClick={() => quoteStore.set(product.sku, cartons + 10)} aria-label={t("Tambah 10", "Plus 10")}>+</button>
                    </label>
                    <button type="button" className="lines__drop" onClick={() => quoteStore.remove(product.sku)} aria-label={t(`Hapus ${product.name.id}`, `Remove ${product.name.en}`)}>×</button>
                  </li>
                ))}
              </ul>
            )}
            {unused.length > 0 && (
              <div className="plan__add">
                <label className="select select--wide">
                  <span>{t("Tambah produk", "Add a product")}</span>
                  <select value={choice} onChange={(event) => setPick(event.target.value)}>
                    {unused.map((product) => (
                      <option key={product.sku} value={product.sku}>{product.sku} · {tx(product.name)} ({tx(packs[product.pack])} {product.net})</option>
                    ))}
                  </select>
                </label>
                <button type="button" className="btn btn--line" onClick={() => choice && quoteStore.add(choice, 50)}>+ 50 {t("karton", "cartons")}</button>
                {plan.lines.length > 0 && <button type="button" className="link" onClick={() => quoteStore.clear()}>{t("Kosongkan", "Clear all")}</button>}
              </div>
            )}
          </div>

          <aside className="plan__result" aria-live="polite">
            <p className="plan__kind">{plan.cartons ? boxName(plan, lang) : t("Belum ada muatan", "Nothing loaded yet")}</p>
            <div className="box" data-kind={plan.kind} aria-hidden="true">
              <div className="box__body">
                <i style={{ width: `${Math.round(Math.min(1, plan.cartons ? plan.fill : 0) * 100)}%` }} />
                <span>ADFA saos</span>
              </div>
              <div className="box__wheels"><b /><b /><b /></div>
            </div>
            <div className="gauge">
              <span>{t("Ruang", "Space")}</span>
              <span className="meter"><i style={{ width: `${Math.min(100, volume * 100)}%` }} /></span>
              <b>{num(plan.cbm, lang, 1)} CBM</b>
            </div>
            <div className="gauge">
              <span>{t("Berat", "Weight")}</span>
              <span className="meter"><i style={{ width: `${Math.min(100, weight * 100)}%` }} /></span>
              <b>{num(plan.kg, lang)} kg</b>
            </div>
            <dl className="plan__stats">
              <div><dt>{t("Karton", "Cartons")}</dt><dd>{num(plan.cartons, lang)}</dd></div>
              <div><dt>{t("Kemasan", "Units")}</dt><dd>{num(plan.units, lang)}</dd></div>
              <div><dt>{t("Palet", "Pallets")}</dt><dd>{num(plan.pallets, lang)}</dd></div>
              <div><dt>{t("Terisi", "Filled")}</dt><dd>{plan.cartons ? `${Math.round(plan.fill * 100)}%` : "–"}</dd></div>
            </dl>
            {plan.cartons > 0 && (
              <p className="plan__note" data-warn={!plan.meetsMinimum || undefined}>
                {!plan.meetsMinimum
                  ? t(`Kurang ${num(MIN_CARTONS - plan.cartons, lang)} karton lagi untuk mencapai minimal pesanan.`, `${num(MIN_CARTONS - plan.cartons, lang)} more cartons needed to reach the minimum order.`)
                  : plan.kind === "lcl"
                    ? t("Muatan kecil berangkat bersama kiriman lain. Mulai sekitar 10 CBM, peti kemas 20 feet sendiri lebih hemat.", "Small loads travel with other shipments. From about 10 CBM a dedicated 20 ft container is more economical.")
                    : plan.limit === "berat"
                      ? t("Batas berat tercapai lebih dulu daripada ruang. Produk yang lebih ringan masih bisa ditambah.", "The weight limit is reached before the space runs out. Lighter products can still be added.")
                      : t(`Masih ada ruang sekitar ${num(Math.max(0, (box ? box.cbm * plan.count : 10) - plan.cbm), lang, 1)} CBM di peti kemas ini.`, `About ${num(Math.max(0, (box ? box.cbm * plan.count : 10) - plan.cbm), lang, 1)} CBM of space is still free in this container.`)}
              </p>
            )}

            <div className="plan__terms">
              <label className="select select--wide">
                <span>{t("Pelabuhan tujuan", "Destination port")}</span>
                <select value={quote.port} onChange={(event) => quoteStore.setPort(event.target.value)}>
                  {ports.map((item) => (
                    <option key={item.id} value={item.id}>{item.name} · {item.days} {t("hari", "days")}</option>
                  ))}
                </select>
              </label>
              <div className="lang lang--wide" role="group" aria-label="Incoterm">
                {incoterms.map((term) => (
                  <button key={term} type="button" aria-pressed={quote.incoterm === term} onClick={() => quoteStore.setIncoterm(term)}>{term}</button>
                ))}
              </div>
            </div>
            <p className="plan__eta">
              {t("Perkiraan tiba", "Estimated arrival")}: <b>{eta ? dateLabel(eta, lang) : "…"}</b>
              <small>{t(`${PRODUCTION_DAYS} hari produksi dan muat, ${port.days} hari berlayar ke ${tx(port.country)}`, `${PRODUCTION_DAYS} days production and loading, ${port.days} days at sea to ${tx(port.country)}`)}</small>
            </p>

            <div className="plan__send">
              <a className="btn btn--red" aria-disabled={!message || undefined} href={message ? `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(message)}` : undefined} target="_blank" rel="noopener noreferrer">
                {t("Kirim lewat WhatsApp", "Send via WhatsApp")}
              </a>
              <button type="button" className="btn btn--line" disabled={!message} onClick={() => copy(message, t("Ringkasan pesanan disalin", "Order summary copied"))}>{t("Salin ringkasan", "Copy summary")}</button>
              <button type="button" className="btn btn--line" disabled={!message} onClick={() => copy(`${window.location.origin}/?${shareQuery(quote)}${lang === "en" ? "&lang=en" : ""}#muatan`, t("Tautan pesanan disalin", "Order link copied"))}>{t("Salin tautan", "Copy link")}</button>
              <button type="button" className="btn btn--line" disabled={!message} onClick={() => window.print()}>{t("Cetak", "Print")}</button>
            </div>
            <p className="fine">{t("Harga tidak ditampilkan di situs. Tim ekspor membalas permintaan dengan penawaran resmi.", "Prices are not shown on the site. The export team answers each request with a formal quote.")}</p>
          </aside>
        </div>
      </div>
    </section>
  );
}
