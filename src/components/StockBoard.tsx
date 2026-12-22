"use client";

import { useMemo, useState } from "react";
import { packs, productBySku } from "@/data/products";
import type { Family } from "@/data/products";
import { emit } from "@/lib/bus";
import { dateLabel, num } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { quoteStore } from "@/lib/quote";
import { stockBoard, stockSummary } from "@/lib/stock";
import type { StockStatus } from "@/lib/stock";
import { useToday } from "./Brand";
import { statusText } from "./Catalog";

type Sort = "kode" | "stok" | "status";

/** Papan stok 20 produk: gudang pabrik, gudang Jeddah, dan yang sedang di kapal. */
export function StockBoard() {
  const { t, tx, lang } = useLang();
  const today = useToday();
  const [family, setFamily] = useState<Family | "semua">("semua");
  const [status, setStatus] = useState<StockStatus | "semua">("semua");
  const [sort, setSort] = useState<Sort>("kode");

  const board = useMemo(() => (today ? stockBoard(today) : []), [today]);
  const total = useMemo(() => stockSummary(board), [board]);
  const rows = useMemo(() => {
    const order: Record<StockStatus, number> = { produksi: 0, menipis: 1, tersedia: 2 };
    return board
      .map((row) => ({ row, product: productBySku(row.sku)! }))
      .filter(({ row, product }) => (family === "semua" || product.family === family) && (status === "semua" || row.status === status))
      .sort((a, b) => (sort === "stok" ? b.row.factory - a.row.factory : sort === "status" ? order[a.row.status] - order[b.row.status] || a.row.level - b.row.level : 0));
  }, [board, family, status, sort]);

  const download = () => {
    const head = ["SKU", "Produk", "Kemasan", "Status", "Gudang Cikarang (karton)", "Gudang Jeddah (karton)", "Di kapal (karton)", "Perkiraan tiba", "Batch berikutnya"];
    const lines = board.map((row) => {
      const product = productBySku(row.sku)!;
      return [row.sku, product.name[lang], `${packs[product.pack][lang]} ${product.net}`, statusText[row.status][lang === "en" ? 1 : 0], row.factory, row.jeddah, row.sailing, row.sailing ? row.sailingEta : "", row.nextBatch];
    });
    const csv = [head, ...lines].map((line) => line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([`\ufeff${csv}`], { type: "text/csv;charset=utf-8" }));
    link.download = `stok-adfa-saos-${today}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <section id="stok" className="band band--cream">
      <div className="wrap">
        <header className="head head--split">
          <div>
            <p className="eyebrow">{t("Papan stok", "Stock board")}</p>
            <h2>{t("Stok 20 produk, hari ini", "Stock of all 20 products, today")}</h2>
            <p>{t("Jumlah karton siap kirim di gudang Cikarang, di gudang distribusi Jeddah, dan yang sedang berlayar.", "Cartons ready to ship at the Cikarang warehouse, at the Jeddah distribution warehouse, and currently at sea.")}</p>
          </div>
          <p className="stamp">
            <b>{today ? dateLabel(today, lang) : "…"}</b>
            {t("Data contoh, berganti tiap hari pukul 00.00 WIB", "Sample data, refreshed daily at 00:00 WIB")}
          </p>
        </header>

        <dl className="tiles">
          <div><dt>{t("Gudang Cikarang", "Cikarang warehouse")}</dt><dd>{today ? num(total.factory, lang) : "–"}<small>{t("karton", "cartons")}</small></dd></div>
          <div><dt>{t("Gudang Jeddah", "Jeddah warehouse")}</dt><dd>{today ? num(total.jeddah, lang) : "–"}<small>{t("karton", "cartons")}</small></dd></div>
          <div><dt>{t("Sedang berlayar", "At sea")}</dt><dd>{today ? num(total.sailing, lang) : "–"}<small>{t("karton", "cartons")}</small></dd></div>
          <div className="tiles__mix">
            <dt>{t("Status produk", "Product status")}</dt>
            <dd>
              <span className="pill" data-status="tersedia">{total.ready} {t("tersedia", "in stock")}</span>
              <span className="pill" data-status="menipis">{total.low} {t("menipis", "low")}</span>
              <span className="pill" data-status="produksi">{total.restock} {t("produksi", "restocking")}</span>
            </dd>
          </div>
        </dl>

        <div className="tools">
          <div className="tabs" role="group" aria-label={t("Kelompok produk", "Product group")}>
            {([["semua", "Semua", "All"], ["tomat", "Saus tomat", "Tomato sauce"], ["sambal", "Sambal", "Sambal"]] as const).map(([key, label, english]) => (
              <button key={key} type="button" aria-pressed={family === key} onClick={() => setFamily(key)}>{t(label, english)}</button>
            ))}
          </div>
          <div className="tools__right">
            <label className="select">
              <span>{t("Status", "Status")}</span>
              <select value={status} onChange={(event) => setStatus(event.target.value as StockStatus | "semua")}>
                <option value="semua">{t("Semua", "All")}</option>
                {(Object.keys(statusText) as StockStatus[]).map((key) => (
                  <option key={key} value={key}>{t(...statusText[key])}</option>
                ))}
              </select>
            </label>
            <label className="select">
              <span>{t("Urutkan", "Sort")}</span>
              <select value={sort} onChange={(event) => setSort(event.target.value as Sort)}>
                <option value="kode">{t("Kode produk", "Product code")}</option>
                <option value="stok">{t("Stok terbanyak", "Most stock")}</option>
                <option value="status">{t("Paling perlu diisi", "Needs restock first")}</option>
              </select>
            </label>
            <button type="button" className="btn btn--line" onClick={download} disabled={!today}>{t("Unduh CSV", "Download CSV")}</button>
          </div>
        </div>

        <div className="board" role="region" aria-label={t("Tabel stok", "Stock table")} tabIndex={0}>
          <table>
            <thead>
              <tr>
                <th scope="col">{t("Produk", "Product")}</th>
                <th scope="col">{t("Status", "Status")}</th>
                <th scope="col" className="num">{t("Cikarang", "Cikarang")}</th>
                <th scope="col" className="num">{t("Jeddah", "Jeddah")}</th>
                <th scope="col">{t("Di kapal", "At sea")}</th>
                <th scope="col">{t("Batch berikutnya", "Next batch")}</th>
                <th scope="col"><span className="sr">{t("Aksi", "Actions")}</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ row, product }) => (
                <tr key={row.sku}>
                  <th scope="row">
                    <button type="button" className="board__name" onClick={() => emit("product", row.sku)}>
                      <span className="board__dot" style={{ background: product.tone.label }} aria-hidden="true" />
                      <span>
                        <b>{tx(product.name)}</b>
                        <small>{row.sku} · {tx(packs[product.pack])} {product.net}</small>
                      </span>
                    </button>
                  </th>
                  <td><span className="pill" data-status={row.status}>{t(...statusText[row.status])}</span></td>
                  <td className="num">
                    <b>{num(row.factory, lang)}</b>
                    <span className="meter" aria-hidden="true"><i data-status={row.status} style={{ width: `${Math.min(100, (row.level / 1.3) * 100)}%` }} /></span>
                  </td>
                  <td className="num">{num(row.jeddah, lang)}</td>
                  <td>{row.sailing ? <>{num(row.sailing, lang)} <small>{t("tiba", "ETA")} {dateLabel(row.sailingEta, lang, false)}</small></> : <span className="mute">–</span>}</td>
                  <td>{dateLabel(row.nextBatch, lang, false)}</td>
                  <td>
                    <button type="button" className="link" onClick={() => { quoteStore.add(row.sku, 50); emit("toast", t(`50 karton ${product.name.id} masuk ke penawaran`, `50 cartons of ${product.name.en} added to the quote`)); }}>
                      + {t("Penawaran", "Quote")}
                    </button>
                  </td>
                </tr>
              ))}
              {today && rows.length === 0 && (
                <tr><td colSpan={7} className="empty">{t("Tidak ada produk dengan status itu hari ini.", "No product has that status today.")}</td></tr>
              )}
              {!today && (
                <tr><td colSpan={7} className="empty">{t("Memuat stok…", "Loading stock…")}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
