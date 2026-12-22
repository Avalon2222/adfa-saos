"use client";

import { useEffect, useMemo, useState } from "react";
import { chapterNames } from "@/data/story";
import { findBatch, sampleCodes } from "@/lib/batch";
import type { BatchLookup } from "@/lib/batch";
import { goTo, on } from "@/lib/bus";
import { dateLabel, num } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { PackShot, useToday } from "./Brand";

export const stepText: Record<string, [string, string]> = {
  panen: ["Dipanen di kebun", "Harvested at the farm"],
  angkut: ["Diangkut ke pabrik", "Trucked to the factory"],
  masak: ["Dimasak dan dibotolkan", "Cooked and bottled"],
  uji: ["Lolos uji laboratorium", "Passed lab testing"],
  kemas: ["Dikemas dalam karton", "Packed into cartons"],
  muat: ["Dimuat ke peti kemas", "Loaded into the container"],
  berlayar: ["Berangkat dari Tanjung Priok", "Departed Tanjung Priok"],
  tiba: ["Tiba di pelabuhan Jeddah", "Arrived at Jeddah port"],
  bea: ["Selesai bea cukai", "Cleared customs"],
  gudang: ["Masuk gudang distributor", "Into the distributor's warehouse"],
  restoran: ["Dikirim ke rumah makan dan toko", "Delivered to restaurants and shops"],
};

const failText: Record<string, [string, string]> = {
  format: ["Format kode belum pas. Contoh yang benar: AS-T01-261204-B.", "That code format is not valid. A correct example: AS-T01-261204-B."],
  produk: ["Kode produk di batch itu tidak ada di daftar kami.", "The product code in that batch is not in our list."],
  tanggal: ["Tanggal di kode itu tidak valid.", "The date in that code is not valid."],
  belum: ["Tanggal di kode itu masih di masa depan, jadi batch tersebut belum diproduksi.", "The date in that code is in the future, so that batch has not been produced yet."],
  lama: ["Batch itu sudah lebih dari 150 hari dan tidak lagi disimpan di sistem lacak.", "That batch is more than 150 days old and no longer kept in the tracking system."],
};

/** Lacak batch: dari kode di karton, tampilkan perjalanannya dari kebun sampai tujuan. */
export function Tracker() {
  const { t, tx, lang } = useLang();
  const today = useToday();
  const [code, setCode] = useState("");
  const [asked, setAsked] = useState("");
  const samples = useMemo(() => (today ? sampleCodes(today) : []), [today]);

  useEffect(() => {
    const fromLink = new URLSearchParams(window.location.search).get("kode");
    if (fromLink) {
      setCode(fromLink);
      setAsked(fromLink);
    }
    return on("track", (value) => {
      setCode(value);
      setAsked(value);
      goTo("#lacak");
    });
  }, []);

  const result: BatchLookup | null = today && asked ? findBatch(asked, today) : null;
  const batch = result?.ok ? result.batch : null;
  const reached = batch ? batch.steps.filter((step) => step.state !== "menunggu").length : 0;

  return (
    <section id="lacak" className="band band--cream">
      <div className="wrap">
        <header className="head">
          <p className="eyebrow">{t("Lacak batch", "Batch tracking")}</p>
          <h2>{t("Satu kode, seluruh perjalanannya", "One code, the whole journey")}</h2>
          <p>{t("Kode batch tercetak di tiap karton dan di leher botol. Masukkan kodenya untuk melihat kebun asal, hasil uji, peti kemas, sampai posisinya sekarang.", "The batch code is printed on every carton and on the bottle neck. Enter it to see the farm of origin, lab results, container and where it is now.")}</p>
        </header>

        <form className="track" onSubmit={(event) => { event.preventDefault(); setAsked(code.trim()); }}>
          <label>
            <span className="sr">{t("Kode batch", "Batch code")}</span>
            <input value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} placeholder="AS-T01-261204-B" autoComplete="off" spellCheck={false} maxLength={24} />
          </label>
          <button type="submit" className="btn btn--red" disabled={!code.trim()}>{t("Lacak", "Track")}</button>
        </form>
        <p className="track__samples">
          {t("Coba kode contoh:", "Try a sample code:")}
          {samples.map((sample) => (
            <button key={sample} type="button" className="chip chip--mono" onClick={() => { setCode(sample); setAsked(sample); }}>{sample}</button>
          ))}
        </p>

        <div aria-live="polite">
          {result && !result.ok && <p className="track__fail">{t(...failText[result.reason]!)}</p>}
          {batch && today && (
            <article className="ticket">
              <header className="ticket__head">
                <PackShot product={batch.product} />
                <div>
                  <p className="ticket__code">{batch.code}</p>
                  <h3>{tx(batch.product.name)}</h3>
                  <p className="ticket__now" data-done={batch.done || undefined}>
                    <i aria-hidden="true" />
                    {t(...stepText[batch.now.id]!)} · {dateLabel(batch.now.day, lang, false)}
                  </p>
                </div>
              </header>

              <div className="ticket__bar" aria-hidden="true"><i style={{ width: `${(reached / batch.steps.length) * 100}%` }} /></div>

              <ol className="steps">
                {batch.steps.map((step, index) => (
                  <li key={step.id} data-state={step.state}>
                    <span className="steps__dot" aria-hidden="true">{step.state === "selesai" ? "✓" : index + 1}</span>
                    <span className="steps__chapter">{tx(chapterNames[step.chapter])}</span>
                    <b>{t(...stepText[step.id]!)}</b>
                    <time dateTime={step.day}>{step.state === "menunggu" ? t("perkiraan ", "est. ") : ""}{dateLabel(step.day, lang, false)}</time>
                    {step.id === "berlayar" && step.state === "berjalan" && (
                      <span className="steps__sea"><i style={{ width: `${Math.round(batch.sea * 100)}%` }} />{Math.round(batch.sea * 100)}% {t("pelayaran", "of the voyage")}</span>
                    )}
                  </li>
                ))}
              </ol>

              <dl className="spec ticket__spec">
                <div><dt>{t("Kebun asal", "Farm of origin")}</dt><dd>{batch.farm.block} · {batch.farm.grower}</dd></div>
                <div><dt>{t("Truk", "Truck")}</dt><dd>{batch.truck}</dd></div>
                <div><dt>{t("Dimasak", "Cooked")}</dt><dd>{dateLabel(batch.made, lang)} · {t("ketel", "kettle")} {batch.kettle} · {t("lini", "line")} {batch.line}</dd></div>
                <div><dt>{t("Hasil uji", "Lab result")}</dt><dd>Brix {num(batch.brix, lang, 1)}° · pH {num(batch.ph, lang, 2)}</dd></div>
                <div><dt>{t("Jumlah", "Quantity")}</dt><dd>{num(batch.cartons, lang)} {t("karton", "cartons")}</dd></div>
                <div><dt>{t("Peti kemas", "Container")}</dt><dd>{batch.container} · {t("segel", "seal")} {batch.seal}</dd></div>
                <div><dt>{t("Kapal", "Vessel")}</dt><dd>{batch.vessel} · {batch.voyage}</dd></div>
                <div><dt>{t("Baik digunakan sebelum", "Best before")}</dt><dd>{dateLabel(batch.bestBefore, lang)}</dd></div>
              </dl>
              <p className="fine">{t("Data lacak pada situs ini adalah contoh yang diturunkan dari kodenya.", "Tracking data on this site is sample data derived from the code.")}</p>
            </article>
          )}
        </div>
      </div>
    </section>
  );
}
