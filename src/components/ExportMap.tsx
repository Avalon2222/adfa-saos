"use client";

import { useState } from "react";
import { landPath, mapBox } from "@/data/land";
import { origin, ports } from "@/data/ports";
import { num } from "@/lib/format";
import { useLang } from "@/lib/i18n";
import { quoteStore } from "@/lib/quote";

type Point = [number, number];

const project = ([lon, lat]: Point): Point => [(lon - mapBox.west) * mapBox.scale, (mapBox.north - lat) * mapBox.scale];

/** Jalur laut dari Tanjung Priok. Titik-titiknya bujur dan lintang. */
const trunk: Point[] = [origin.at, [105.3, -6.5], [102, -7.6], [91, -1], [80.6, 4.8]];
const gulf: Point[] = [[66, 14.5], [60.8, 21.8], [58.9, 24.2]];
const hormuz: Point[] = [...gulf, [56.9, 26], [56.2, 26.5]];
const routes: Record<string, Point[]> = {
  jeddah: [[62, 10.5], [51.5, 12.7], [45.5, 11.9], [43.3, 12.55], [41.3, 16], [38.9, 20.4]],
  sohar: [...gulf, [57.2, 24.4]],
  "jebel-ali": [...hormuz, [55.3, 25.6]],
  hamad: [...hormuz, [53.6, 26], [52, 25.3]],
  khalifa: [...hormuz, [53.4, 26.4], [51.4, 26.6]],
  dammam: [...hormuz, [53.2, 26.7], [50.8, 26.9]],
  shuwaikh: [...hormuz, [52.8, 27], [50.2, 28.4], [48.6, 29.1]],
};

const line = (id: string) => {
  const port = ports.find((item) => item.id === id)!;
  return [...trunk, ...(routes[id] ?? []), port.at].map(project).map((point, index) => `${index ? "L" : "M"}${point[0].toFixed(1)} ${point[1].toFixed(1)}`).join("");
};

const documents: [string, string, string, string][] = [
  ["Halal", "Sertifikat halal", "Halal certificate", "Berlaku untuk semua varian"],
  ["BPOM", "Izin edar BPOM", "BPOM registration", "Nomor izin di tiap label"],
  ["ISO 22000", "Keamanan pangan", "Food safety management", "Diaudit tiap tahun"],
  ["HACCP", "Kendali titik kritis", "Hazard control", "Dari kebun sampai muat"],
  ["COO", "Surat keterangan asal", "Certificate of origin", "Tiap kiriman"],
  ["COA", "Hasil uji lab per batch", "Per-batch lab analysis", "Brix, pH, mikrobiologi"],
];

const english: Record<string, string> = {
  "Berlaku untuk semua varian": "Covers every variant",
  "Nomor izin di tiap label": "Number printed on every label",
  "Diaudit tiap tahun": "Audited every year",
  "Dari kebun sampai muat": "From farm to loading",
  "Tiap kiriman": "Every shipment",
  "Brix, pH, mikrobiologi": "Brix, pH, microbiology",
};

/** Peta rute ekspor dan dokumen yang menyertai tiap kiriman. */
export function ExportMap() {
  const { t, tx, lang } = useLang();
  const [selected, setSelected] = useState("jeddah");
  const port = ports.find((item) => item.id === selected)!;
  const start = project(origin.at);

  return (
    <section id="ekspor" className="band band--green">
      <div className="wrap">
        <header className="head">
          <p className="eyebrow">{t("Ekspor", "Export")}</p>
          <h2>{t("Dari Tanjung Priok ke tujuh pelabuhan Jazirah Arab", "From Tanjung Priok to seven ports on the Arabian Peninsula")}</h2>
          <p>{t("Jeddah adalah pelabuhan utama kami, dengan stok penyangga di gudang distribusi. Pilih pelabuhan untuk melihat rute dan lama pelayarannya.", "Jeddah is our main port, with buffer stock at a distribution warehouse. Pick a port to see its route and sailing time.")}</p>
        </header>

        <div className="sea">
          <figure className="sea__map">
            <svg viewBox="60 44 940 420" role="img" aria-label={t(`Peta rute laut dari Tanjung Priok ke ${port.name}`, `Sea route map from Tanjung Priok to ${port.name}`)}>
              <path className="sea__land" d={landPath} />
              {ports.filter((item) => item.id !== selected).map((item) => (
                <path key={item.id} className="sea__route" d={line(item.id)} />
              ))}
              <path key={selected} className="sea__route sea__route--on" d={line(selected)} pathLength={1} />
              <g transform={`translate(${start[0]} ${start[1]})`}>
                <circle r="7" className="sea__origin" />
                <text x="-12" y="24" textAnchor="end">Tanjung Priok</text>
              </g>
              {ports.map((item) => {
                const [x, y] = project(item.at);
                const on = item.id === selected;
                return (
                  <g key={item.id} transform={`translate(${x} ${y})`} className="sea__port" data-on={on || undefined} onClick={() => setSelected(item.id)}>
                    <circle r={on ? 8 : 5} />
                    {on && <text x="13" y="-13">{item.name.split(",")[0]}</text>}
                  </g>
                );
              })}
            </svg>
            <figcaption>{t("Garis pantai: Natural Earth. Rute digambar sebagai ilustrasi.", "Coastlines: Natural Earth. Routes are drawn as an illustration.")}</figcaption>
          </figure>

          <div className="sea__side">
            <ul className="sea__ports">
              {ports.map((item) => (
                <li key={item.id}>
                  <button type="button" aria-pressed={item.id === selected} onClick={() => setSelected(item.id)}>
                    <span>
                      <b>{item.name}</b>
                      <small>{tx(item.country)}{item.main ? ` · ${t("pelabuhan utama", "main port")}` : ""}</small>
                    </span>
                    <span className="sea__days">{item.days}<small>{t("hari", "days")}</small></span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="sea__pick">
              <b>{port.name}</b> · {num(port.km, lang)} km · {port.days} {t("hari berlayar", "days at sea")}
              <button type="button" className="link" onClick={() => { quoteStore.setPort(port.id); document.getElementById("muatan")?.scrollIntoView({ behavior: "smooth" }); }}>
                {t("Pakai di kalkulator muatan", "Use in the load calculator")} →
              </button>
            </p>
          </div>
        </div>

        <ul className="docs">
          {documents.map(([mark, id, en, note]) => (
            <li key={mark}>
              <b>{mark}</b>
              <span>{t(id, en)}</span>
              <small>{t(note, english[note]!)}</small>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
