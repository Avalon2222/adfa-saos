"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { dishes, families, heatLabel, packs, productBySku, products } from "@/data/products";
import type { Dish, Family, Heat, Product } from "@/data/products";
import { emit, goTo, on } from "@/lib/bus";
import { recommend } from "@/lib/finder";
import { dateLabel, num, relativeDay } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { cartonCbm, cartonsThatFit, perPallet } from "@/lib/load";
import { quoteStore } from "@/lib/quote";
import { stockOf } from "@/lib/stock";
import type { StockStatus } from "@/lib/stock";
import { HeatDots, PackShot, useToday } from "./Brand";

type Group = "semua" | Family | "khas-arab" | "horeka";

export const statusText: Record<StockStatus, [string, string]> = {
  tersedia: ["Tersedia", "In stock"],
  menipis: ["Menipis", "Running low"],
  produksi: ["Batch baru diproduksi", "New batch in production"],
};

const tagText: Record<Product["tags"][number], [string, string]> = {
  laris: ["Paling laris", "Best seller"],
  baru: ["Baru", "New"],
  horeka: ["Horeka", "Food service"],
  "khas-arab": ["Khas Arab", "Arab-style"],
};

export function Catalog() {
  const { t, tx, lang } = useLang();
  const today = useToday();
  const [group, setGroup] = useState<Group>("semua");
  const [search, setSearch] = useState("");
  const [dish, setDish] = useState<Dish | "">("");
  const [heat, setHeat] = useState<Heat | -1>(-1);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => on("product", (sku) => setOpen(sku)), []);

  const matches = useMemo(() => (dish || heat >= 0 ? recommend({ dish: dish || undefined, heat: heat >= 0 ? (heat as Heat) : undefined }, 4).map((item) => item.sku) : []), [dish, heat]);
  const shown = useMemo(() => {
    const words = search.trim().toLowerCase();
    const list = products.filter((product) => {
      if (group === "tomat" || group === "sambal") {
        if (product.family !== group) return false;
      } else if (group !== "semua" && !product.tags.includes(group)) return false;
      if (!words) return true;
      return [product.name.id, product.name.en, product.sku, product.arabic, product.note.id, product.note.en].some((text) => text.toLowerCase().includes(words));
    });
    if (!matches.length) return list;
    return [...list].sort((a, b) => (matches.indexOf(a.sku) + 1 || 99) - (matches.indexOf(b.sku) + 1 || 99));
  }, [group, search, matches]);

  const groups: [Group, string, string, number][] = [
    ["semua", "Semua", "All", products.length],
    ["tomat", families.tomat.id, families.tomat.en, products.filter((item) => item.family === "tomat").length],
    ["sambal", families.sambal.id, families.sambal.en, products.filter((item) => item.family === "sambal").length],
    ["khas-arab", "Khas Arab", "Arab-style", products.filter((item) => item.tags.includes("khas-arab")).length],
    ["horeka", "Horeka", "Food service", products.filter((item) => item.tags.includes("horeka")).length],
  ];

  const add = (product: Product, cartons = 50) => {
    quoteStore.add(product.sku, cartons);
    emit("toast", t(`${cartons} karton ${product.name.id} masuk ke penawaran`, `${cartons} cartons of ${product.name.en} added to the quote`));
  };

  return (
    <section id="produk" className="band band--paper">
      <div className="wrap">
        <header className="head">
          <p className="eyebrow">{t("Katalog", "Catalog")}</p>
          <h2>{t("20 produk, satu standar rasa", "20 products, one standard of taste")}</h2>
          <p>{t("Sepuluh saus tomat dan sepuluh sambal. Tiap kartu menampilkan stok hari ini; ketuk untuk melihat spesifikasi ekspornya.", "Ten tomato sauces and ten sambals. Each card shows today's stock; tap it for the export specification.")}</p>
        </header>

        <div className="finder">
          <div className="finder__row">
            <span className="finder__label">{t("Cocokkan dengan hidangan", "Match a dish")}</span>
            <div className="chips" role="group" aria-label={t("Hidangan", "Dish")}>
              {(Object.keys(dishes) as Dish[]).map((key) => (
                <button key={key} type="button" className="chip" aria-pressed={dish === key} onClick={() => setDish(dish === key ? "" : key)}>
                  {tx(dishes[key])}
                </button>
              ))}
            </div>
          </div>
          <div className="finder__row">
            <span className="finder__label">{t("Tingkat pedas", "Heat level")}</span>
            <div className="chips" role="group" aria-label={t("Tingkat pedas", "Heat level")}>
              {([0, 1, 2, 3, 4, 5] as Heat[]).map((level) => (
                <button key={level} type="button" className="chip chip--heat" aria-pressed={heat === level} onClick={() => setHeat(heat === level ? -1 : level)} title={tx(heatLabel[level])}>
                  {level === 0 ? t("Tidak pedas", "Not spicy") : level}
                </button>
              ))}
            </div>
            {(dish || heat >= 0) && (
              <button type="button" className="link" onClick={() => { setDish(""); setHeat(-1); }}>
                {t("Hapus pilihan", "Clear")}
              </button>
            )}
          </div>
        </div>

        <div className="tools">
          <div className="tabs" role="group" aria-label={t("Kelompok produk", "Product group")}>
            {groups.map(([key, label, english, count]) => (
              <button key={key} type="button" aria-pressed={group === key} onClick={() => setGroup(key)}>
                {t(label, english)} <span>{count}</span>
              </button>
            ))}
          </div>
          <label className="search">
            <span className="sr">{t("Cari produk", "Search products")}</span>
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("Cari nama atau kode, misalnya T01", "Search a name or code, e.g. T01")} />
          </label>
        </div>

        {shown.length === 0 ? (
          <p className="empty">{t("Tidak ada produk yang cocok dengan pencarian itu.", "No product matches that search.")}</p>
        ) : (
          <ul className="grid">
            {shown.map((product) => {
              const row = today ? stockOf(product, today) : null;
              const match = matches.includes(product.sku);
              return (
                <li key={product.sku} className="card" data-match={match || undefined}>
                  <button type="button" className="card__open" onClick={() => setOpen(product.sku)} aria-label={t(`Lihat detail ${product.name.id}`, `View details of ${product.name.en}`)}>
                    <PackShot product={product} />
                  </button>
                  <div className="card__tags">
                    {match && <span className="tag tag--match">{t("Cocok", "Match")}</span>}
                    {product.tags.slice(0, 1).map((tag) => (
                      <span key={tag} className="tag">{t(...tagText[tag])}</span>
                    ))}
                  </div>
                  <div className="card__body">
                    <p className="card__sku">{product.sku} · {tx(packs[product.pack])} {product.net}</p>
                    <h3>{tx(product.name)}</h3>
                    <p className="card__arabic" lang="ar" dir="rtl">{product.arabic}</p>
                    <p className="card__note">{tx(product.note)}</p>
                    <div className="card__meta">
                      <HeatDots heat={product.heat} />
                      {row && <span className="pill" data-status={row.status}>{t(...statusText[row.status])}</span>}
                    </div>
                    <div className="card__actions">
                      <button type="button" className="btn btn--line" onClick={() => setOpen(product.sku)}>{t("Detail", "Details")}</button>
                      <button type="button" className="btn btn--red" onClick={() => add(product)}>+ {t("Penawaran", "Quote")}</button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <Drawer sku={open} today={today} onClose={() => setOpen(null)} onAdd={add} lang={lang} />
    </section>
  );
}

function Drawer({ sku, today, onClose, onAdd, lang }: { sku: string | null; today: string | null; onClose(): void; onAdd(product: Product, cartons: number): void; lang: "id" | "en" }) {
  const { t, tx } = useLang();
  const dialog = useRef<HTMLDialogElement>(null);
  const [cartons, setCartons] = useState(50);
  const product = sku ? productBySku(sku) : undefined;

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (product && !node.open) {
      setCartons(50);
      node.showModal();
    } else if (!product && node.open) node.close();
  }, [product]);

  const row = product && today ? stockOf(product, today) : null;
  return (
    <dialog ref={dialog} className="drawer" onClose={onClose} onClick={(event) => event.target === dialog.current && onClose()} aria-label={product ? tx(product.name) : undefined}>
      {product && (
        <div className="drawer__in">
          <button type="button" className="drawer__close" onClick={onClose} aria-label={t("Tutup", "Close")}>×</button>
          <div className="drawer__hero" style={{ ["--tone" as string]: product.tone.label }}>
            <PackShot product={product} eager />
          </div>
          <div className="drawer__text">
            <p className="card__sku">{product.sku} · {tx(families[product.family])}</p>
            <h3>{tx(product.name)}</h3>
            <p className="card__arabic" lang="ar" dir="rtl">{product.arabic}</p>
            <p>{tx(product.about)}</p>
            <div className="card__meta">
              <HeatDots heat={product.heat} />
              <span>{tx(heatLabel[product.heat])}</span>
            </div>
            <h4>{t("Cocok untuk", "Goes with")}</h4>
            <p className="chips chips--static">
              {product.pairs.map((key) => (
                <span key={key} className="chip">{tx(dishes[key])}</span>
              ))}
            </p>
            {row && today && (
              <>
                <h4>{t("Stok hari ini", "Stock today")}</h4>
                <dl className="spec spec--stock">
                  <div><dt>{t("Gudang Cikarang", "Cikarang warehouse")}</dt><dd>{num(row.factory, lang)} {t("karton", "cartons")} · <span className="pill" data-status={row.status}>{t(...statusText[row.status])}</span></dd></div>
                  <div><dt>{t("Gudang Jeddah", "Jeddah warehouse")}</dt><dd>{num(row.jeddah, lang)} {t("karton", "cartons")}</dd></div>
                  <div><dt>{t("Di kapal", "At sea")}</dt><dd>{row.sailing ? `${num(row.sailing, lang)} ${t("karton, tiba", "cartons, arriving")} ${dateLabel(row.sailingEta, lang, false)}` : "–"}</dd></div>
                  <div><dt>{t("Batch berikutnya", "Next batch")}</dt><dd>{dateLabel(row.nextBatch, lang, false)} ({relativeDay(row.nextBatch, today, lang)})</dd></div>
                </dl>
              </>
            )}
            <h4>{t("Spesifikasi ekspor", "Export specification")}</h4>
            <dl className="spec">
              <div><dt>{t("Kemasan", "Pack")}</dt><dd>{tx(packs[product.pack])} {product.net}</dd></div>
              <div><dt>{t("Isi per karton", "Per carton")}</dt><dd>{product.perCarton} × {product.net}</dd></div>
              <div><dt>{t("Karton", "Carton")}</dt><dd>{product.carton.join(" × ")} cm · {num(product.cartonKg, lang, 1)} kg · {num(cartonCbm(product), lang, 3)} CBM</dd></div>
              <div><dt>{t("Per palet", "Per pallet")}</dt><dd>{perPallet(product)} {t("karton", "cartons")}</dd></div>
              <div><dt>{t("Per peti kemas", "Per container")}</dt><dd>20GP {num(cartonsThatFit(product, "20gp"), lang)} · 40HC {num(cartonsThatFit(product, "40hc"), lang)}</dd></div>
              <div><dt>{t("Masa simpan", "Shelf life")}</dt><dd>{product.shelfMonths} {t("bulan", "months")}</dd></div>
              <div><dt>Brix · pH</dt><dd>{num(product.brix, lang)}° · {num(product.ph, lang, 1)}</dd></div>
              <div><dt>{t("Ukuran lain", "Other sizes")}</dt><dd>{product.sizes.join(", ")}</dd></div>
              <div><dt>{t("Bahan", "Ingredients")}</dt><dd>{tx(product.ingredients)}</dd></div>
            </dl>
            <div className="drawer__buy">
              <label className="stepper">
                <span className="sr">{t("Jumlah karton", "Cartons")}</span>
                <button type="button" onClick={() => setCartons((value) => Math.max(10, value - 10))} aria-label={t("Kurangi", "Decrease")}>−</button>
                <input type="number" inputMode="numeric" min={1} max={20000} value={cartons} onChange={(event) => setCartons(Math.max(1, Math.min(20000, Math.floor(Number(event.target.value) || 1))))} />
                <button type="button" onClick={() => setCartons((value) => Math.min(20000, value + 10))} aria-label={t("Tambah", "Increase")}>+</button>
              </label>
              <button type="button" className="btn btn--red" onClick={() => { onAdd(product, cartons); onClose(); }}>
                {t("Tambah ke penawaran", "Add to quote")}
              </button>
              <button type="button" className="link" onClick={() => { onClose(); goTo("#muatan"); }}>
                {t("Buka kalkulator muatan", "Open the load calculator")} →
              </button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
