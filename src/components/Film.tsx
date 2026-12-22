"use client";

import { useRef } from "react";
import { captions, chapterNames } from "@/data/story";
import { chapters } from "@/film/timeline";
import { useFilm } from "@/film/useFilm";
import { goTo } from "@/lib/bus";
import { useLang } from "@/lib/i18n";
import { Logo } from "./Brand";

const stills: Record<string, string> = { kebun: "kebun", logistik: "logistik", pabrik: "pabrik", produk: "produk", kemas: "kemas", ekspor: "ekspor", jeddah: "jeddah", meja: "meja" };
const stops = ["Tanjung Priok", "Selat Sunda", "Samudra Hindia", "Bab el-Mandeb", "Jeddah"];

/** Adegan utama: satu dunia 3D yang bergerak mengikuti scroll, dari kebun sampai meja makan. */
export function Film() {
  const { t, tx } = useLang();
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { mode, chapter, seek } = useFilm(root, canvas);

  return (
    <section id="perjalanan" ref={root} className={`film film--${mode}`} aria-label={t("Perjalanan saus dari kebun sampai meja makan", "The sauce's journey from farm to table")}>
      <div className="film__stage">
        <div className="film__poster" aria-hidden="true" />
        <canvas ref={canvas} className="film__canvas" aria-hidden="true" />
        <div className="film__veil" data-band="-1,-1,0.018,0.042" aria-hidden="true" />

        <div className="film__hero" data-band="-1,-1,0.016,0.038">
          <p className="eyebrow">{t("Saus tomat & sambal · sejak 2009", "Tomato sauce & sambal · since 2009")}</p>
          <h1>
            {t("Dari kebun di Lembang", "From a farm in Lembang")}
            <br />
            <em>{t("ke meja makan di Jeddah.", "to a table in Jeddah.")}</em>
          </h1>
          <p className="film__lede">
            {t(
              "Ikuti satu botol ADFA Saos: dipetik, dimasak, dikemas, berlayar 8.500 km, lalu dituang di rumah makan Arab Saudi.",
              "Follow one bottle of ADFA Saos: picked, cooked, packed, shipped 8,500 km, then poured at a restaurant in Saudi Arabia.",
            )}
          </p>
          <div className="film__cta">
            <button type="button" className="btn btn--red" onClick={() => (mode === "flat" ? goTo("#cerita") : seek(0.064))}>
              {t("Mulai perjalanan", "Start the journey")}
              <span aria-hidden="true"> ↓</span>
            </button>
            <a className="btn btn--ghost" href="#produk" onClick={(event) => { event.preventDefault(); goTo("#produk"); }}>
              {t("Lihat 20 produk", "See 20 products")}
            </a>
          </div>
        </div>

        {captions.map((caption) => (
          <article key={caption.id} className={caption.slim ? "cap cap--slim" : "cap"} data-band={caption.band.join(",")}>
            <p className="cap__kicker">{tx(caption.kicker)}</p>
            <h2>{tx(caption.title)}</h2>
            <p className="cap__body">{tx(caption.body)}</p>
            {caption.facts.length > 0 && (
              <dl className="cap__facts">
                {caption.facts.map((fact) => (
                  <div key={fact.label.id}>
                    <dt>{tx(fact.value)}</dt>
                    <dd>{tx(fact.label)}</dd>
                  </div>
                ))}
              </dl>
            )}
            {caption.link && (
              <a className="cap__link" href={caption.link.href} onClick={(event) => { event.preventDefault(); goTo(caption.link!.href); }}>
                {tx(caption.link.label)} →
              </a>
            )}
          </article>
        ))}

        <aside className="route" data-band="0.744,0.758,0.82,0.832">
          <p className="route__title">
            Tanjung Priok <span aria-hidden="true">→</span> Jeddah
          </p>
          <div className="route__line" aria-hidden="true">
            {stops.map((stop, index) => (
              <i key={stop} style={{ left: `${(index / (stops.length - 1)) * 100}%` }} />
            ))}
            <b />
          </div>
          <p className="route__stops" aria-hidden="true">
            {stops.map((stop) => (
              <span key={stop}>{stop}</span>
            ))}
          </p>
          <p className="route__day">
            {t("Hari ke-", "Day ")}
            <span data-sail-day>1</span>
            {t(" dari 21 · 8.500 km lewat laut", " of 21 · 8,500 km by sea")}
          </p>
        </aside>

        <div className="film__flash" data-band="0.6815,0.6885,0.692,0.6995" aria-hidden="true">
          <Logo size={64} tone="#fff4e2" leaf="#7fd17f" />
        </div>

        <div className="film__end" data-band="0.972,0.988,2,2">
          <p className="eyebrow">{t("Perjalanan selesai", "Journey complete")}</p>
          <h2>{t("Dari kebun sampai suapan terakhir.", "From the field to the last bite.")}</h2>
          <div className="film__cta">
            <a className="btn btn--red" href="#produk" onClick={(event) => { event.preventDefault(); goTo("#produk"); }}>
              {t("Lihat 20 produk & stoknya", "See 20 products & stock")}
            </a>
            <a className="btn btn--line" href="#muatan" onClick={(event) => { event.preventDefault(); goTo("#muatan"); }}>
              {t("Hitung muatan kontainer", "Plan a container load")}
            </a>
          </div>
        </div>

        <nav className="rail" aria-label={t("Babak perjalanan", "Journey chapters")}>
          {chapters.map((item, index) => (
            <button key={item.id} type="button" className="rail__dot" aria-current={chapter === index ? "step" : undefined} data-done={index < chapter || undefined} onClick={() => seek(item.from + (index === 0 ? 0.062 : 0.014))}>
              <span className="rail__num">{String(index + 1).padStart(2, "0")}</span>
              <span className="rail__name">{tx(chapterNames[item.id])}</span>
            </button>
          ))}
        </nav>

        <a className="film__skip" href="#produk" onClick={(event) => { event.preventDefault(); goTo("#produk"); }}>
          {t("Lewati cerita", "Skip the story")} <span aria-hidden="true">↓</span>
        </a>
        <p className="film__hint" data-band="-1,-1,0.008,0.024" aria-hidden="true">
          <span />
          {t("Scroll pelan-pelan", "Scroll slowly")}
        </p>
        <p className="film__wait" aria-hidden="true">
          {t("Menyiapkan adegan…", "Preparing the scene…")}
        </p>
      </div>

      {mode === "flat" && (
        <ol id="cerita" className="flat">
          {captions.map((caption) => (
            <li key={caption.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/stills/${stills[caption.id]}-lebar.webp`} alt="" width={1600} height={900} loading="lazy" decoding="async" />
              <div>
                <p className="cap__kicker">{tx(caption.kicker)}</p>
                <h2>{tx(caption.title)}</h2>
                <p>{tx(caption.body)}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
