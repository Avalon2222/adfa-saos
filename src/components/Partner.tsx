"use client";

import { useState } from "react";
import { factoryAddress, site } from "@/data/site";
import { emit } from "@/lib/bus";
import { useLang } from "@/lib/i18n";
import { Logo } from "./Brand";

const roles: [string, string, string][] = [
  ["distributor", "Distributor / importir", "Distributor / importer"],
  ["horeka", "Rumah makan, hotel, katering", "Restaurant, hotel, catering"],
  ["ritel", "Toko dan supermarket", "Shops and supermarkets"],
  ["maklon", "Private label", "Private label"],
];

const faq: [string, string, string, string][] = [
  ["Berapa minimal pesanan ekspor?", "What is the minimum export order?", "Minimal 100 karton dan boleh campur produk. Pesanan kecil berangkat sebagai LCL, sedangkan mulai sekitar 10 CBM lebih hemat memakai peti kemas 20 feet sendiri.", "The minimum is 100 cartons and products can be mixed. Small orders ship as LCL, while from about 10 CBM a dedicated 20 ft container is more economical."],
  ["Kenapa harga tidak ditampilkan?", "Why are prices not shown?", "Harga bergantung pada volume, pelabuhan tujuan, dan incoterm. Susun pesanan di kalkulator muatan, lalu kirim sebagai permintaan penawaran. Tim ekspor membalas dengan penawaran resmi.", "Pricing depends on volume, destination port and incoterm. Build your order in the load calculator and send it as a quote request. The export team answers with a formal quote."],
  ["Berapa lama sampai di Jeddah?", "How long does it take to reach Jeddah?", "Sekitar 7 hari produksi dan muat, lalu 21 hari berlayar dari Tanjung Priok. Stok penyangga di gudang Jeddah bisa dikirim lebih cepat.", "About 7 days for production and loading, then 21 days at sea from Tanjung Priok. Buffer stock at the Jeddah warehouse can ship sooner."],
  ["Apakah labelnya berbahasa Arab?", "Are the labels in Arabic?", "Ya. Label ekspor memuat nama produk, bahan, dan tanggal dalam bahasa Arab dan Inggris, mengikuti aturan negara tujuan.", "Yes. Export labels carry the product name, ingredients and dates in Arabic and English, following destination rules."],
  ["Dokumen apa saja yang ikut kiriman?", "Which documents come with a shipment?", "Sertifikat halal, COO, COA hasil uji lab per batch, health certificate, packing list, dan bill of lading.", "Halal certificate, COO, a per-batch lab COA, health certificate, packing list and bill of lading."],
  ["Bisakah memakai merek sendiri?", "Can we use our own brand?", "Bisa. Private label mulai 1.000 karton per varian, dengan resep dari daftar kami atau yang disesuaikan. Contoh rasa dikirim sebelum produksi.", "Yes. Private label starts at 1,000 cartons per variant, using a recipe from our range or an adjusted one. Taste samples are sent before production."],
  ["Bagaimana cara menyimpan produknya?", "How should the products be stored?", "Simpan di tempat sejuk dan kering. Setelah dibuka, simpan di kulkas dan habiskan dalam 4 minggu. Masa simpan 12 sampai 24 bulan tergantung produk.", "Store cool and dry. Once opened, refrigerate and use within 4 weeks. Shelf life is 12 to 24 months depending on the product."],
  ["Apakah ADFA Saos perusahaan sungguhan?", "Is ADFA Saos a real company?", "Belum. Ini proyek konsep buatan ADFA STONES untuk menunjukkan seperti apa situs sebuah produsen saus. Produk, stok, alamat, dan angka di sini adalah contoh.", "Not yet. This is a concept project by ADFA STONES showing what a sauce maker's website could look like. The products, stock, address and figures here are samples."],
];

/** Formulir kemitraan dan pertanyaan yang sering muncul. */
export function Partner() {
  const { t, lang } = useLang();
  const [form, setForm] = useState({ name: "", company: "", country: "", role: "distributor", note: "" });
  const [tried, setTried] = useState(false);
  const missing = { name: form.name.trim().length < 2, company: form.company.trim().length < 2, country: form.country.trim().length < 2 };
  const valid = !missing.name && !missing.company && !missing.country;
  const role = roles.find(([id]) => id === form.role)!;
  const message =
    lang === "en"
      ? [`Hello ${site.name}, I would like to discuss a partnership.`, `Name: ${form.name.trim()}`, `Company: ${form.company.trim()}`, `Country / city: ${form.country.trim()}`, `Business type: ${role[2]}`, form.note.trim() ? `Notes: ${form.note.trim()}` : ""].filter(Boolean).join("\n")
      : [`Halo ${site.name}, saya ingin membicarakan kemitraan.`, `Nama: ${form.name.trim()}`, `Perusahaan: ${form.company.trim()}`, `Negara / kota: ${form.country.trim()}`, `Jenis usaha: ${role[1]}`, form.note.trim() ? `Catatan: ${form.note.trim()}` : ""].filter(Boolean).join("\n");
  const set = (key: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm((value) => ({ ...value, [key]: event.target.value }));

  const send = (event: React.FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (!valid) return;
    window.open(`https://wa.me/${site.whatsapp}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  };
  const copy = async () => {
    setTried(true);
    if (!valid) return;
    try {
      await navigator.clipboard.writeText(message);
      emit("toast", t("Pesan disalin", "Message copied"));
    } catch {
      emit("toast", t("Peramban menolak menyalin", "The browser refused to copy"));
    }
  };

  return (
    <>
      <section id="kontak" className="band band--red">
        <div className="wrap partner">
          <div className="partner__text">
            <p className="eyebrow">{t("Kemitraan", "Partnership")}</p>
            <h2>{t("Bawa ADFA Saos ke rak dan dapur Anda", "Bring ADFA Saos to your shelves and kitchens")}</h2>
            <p>{t("Kami mencari distributor, pemasok horeka, dan pemilik merek di Arab Saudi dan negara Teluk. Isi formulirnya, pesan langsung tersusun dan siap dikirim.", "We are looking for distributors, food-service suppliers and brand owners in Saudi Arabia and the Gulf. Fill in the form and the message is drafted, ready to send.")}</p>
            <ul className="partner__list">
              <li>{t("Label Arab dan Inggris sesuai aturan negara tujuan", "Arabic and English labels that follow destination rules")}</li>
              <li>{t("Stok penyangga di gudang distribusi Jeddah", "Buffer stock at the Jeddah distribution warehouse")}</li>
              <li>{t("Kode batch di tiap karton, bisa dilacak sampai kebun", "A batch code on every carton, traceable to the farm")}</li>
              <li>{t("Kotak sampel enam varian untuk calon mitra", "A six-variant sample box for prospective partners")}</li>
            </ul>
            <address>
              <b>{site.legal}</b>
              {factoryAddress}
              <span>{t(site.hours.id, site.hours.en)}</span>
            </address>
          </div>

          <form className="form" onSubmit={send} noValidate>
            <label data-bad={(tried && missing.name) || undefined}>
              <span>{t("Nama", "Name")}</span>
              <input value={form.name} onChange={set("name")} autoComplete="name" maxLength={80} />
            </label>
            <label data-bad={(tried && missing.company) || undefined}>
              <span>{t("Perusahaan", "Company")}</span>
              <input value={form.company} onChange={set("company")} autoComplete="organization" maxLength={100} />
            </label>
            <label data-bad={(tried && missing.country) || undefined}>
              <span>{t("Negara / kota", "Country / city")}</span>
              <input value={form.country} onChange={set("country")} placeholder={t("Misalnya Jeddah, Arab Saudi", "For example Jeddah, Saudi Arabia")} maxLength={80} />
            </label>
            <label>
              <span>{t("Jenis usaha", "Business type")}</span>
              <select value={form.role} onChange={set("role")}>
                {roles.map(([id, label, english]) => (
                  <option key={id} value={id}>{t(label, english)}</option>
                ))}
              </select>
            </label>
            <label className="form__wide">
              <span>{t("Catatan (boleh kosong)", "Notes (optional)")}</span>
              <textarea value={form.note} onChange={set("note")} rows={3} maxLength={500} placeholder={t("Varian yang diminati, perkiraan volume per bulan, atau permintaan sampel", "Variants of interest, expected monthly volume, or a sample request")} />
            </label>
            {tried && !valid && <p className="form__error form__wide" role="alert">{t("Lengkapi nama, perusahaan, dan negara dulu.", "Please fill in name, company and country first.")}</p>}
            <div className="form__send form__wide">
              <button type="submit" className="btn btn--red">{t("Kirim lewat WhatsApp", "Send via WhatsApp")}</button>
              <button type="button" className="btn btn--line" onClick={copy}>{t("Salin pesan", "Copy message")}</button>
            </div>
            <p className="fine form__wide">{t("Formulir ini tidak menyimpan data. Pesan dikirim dari WhatsApp Anda sendiri.", "This form stores nothing. The message is sent from your own WhatsApp.")}</p>
          </form>
        </div>
      </section>

      <section className="band band--paper" aria-labelledby="tanya">
        <div className="wrap wrap--narrow">
          <header className="head">
            <p className="eyebrow">FAQ</p>
            <h2 id="tanya">{t("Yang sering ditanyakan", "Frequently asked")}</h2>
          </header>
          <div className="faq">
            {faq.map(([question, questionEn, reply, replyEn]) => (
              <details key={question}>
                <summary>{t(question, questionEn)}</summary>
                <p>{t(reply, replyEn)}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

export function Stats() {
  const { t } = useLang();
  const items: [string, string, string][] = [
    ["20", "produk saus tomat dan sambal", "tomato sauce and sambal products"],
    ["214", "petani mitra di Lembang dan Garut", "partner growers in Lembang and Garut"],
    ["38.000", "botol per hari dari tiga ketel", "bottles a day from three kettles"],
    ["7", "pelabuhan tujuan di Arab Saudi dan Teluk", "destination ports in Saudi Arabia and the Gulf"],
  ];
  return (
    <section className="band band--ink stats" aria-label={t("Angka singkat", "Quick figures")}>
      <div className="wrap">
        <p className="stats__lede">
          {t("Satu rantai yang kami pegang sendiri, ", "One chain we hold ourselves, ")}
          <em>{t("dari bibit sampai botol dibuka.", "from seedling to the opened bottle.")}</em>
        </p>
        <dl>
          {items.map(([value, label, english]) => (
            <div key={label}>
              <dt>{value}</dt>
              <dd>{t(label, english)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function Footer() {
  const { t } = useLang();
  return (
    <footer className="foot">
      <div className="wrap foot__in">
        <div>
          <Logo size={26} tone="#fff4e2" leaf="#7fd17f" />
          <p>{t(site.tagline.id, site.tagline.en)}</p>
        </div>
        <nav aria-label={t("Tautan", "Links")}>
          {([["perjalanan", "Perjalanan", "Journey"], ["produk", "Produk", "Products"], ["stok", "Stok", "Stock"], ["muatan", "Kalkulator muatan", "Load calculator"], ["lacak", "Lacak batch", "Batch tracking"], ["ekspor", "Ekspor", "Export"], ["kontak", "Kemitraan", "Partnership"]] as const).map(([id, label, english]) => (
            <a key={id} href={`#${id}`}>{t(label, english)}</a>
          ))}
        </nav>
        <address>
          <b>{site.legal}</b>
          {factoryAddress}
          <span>{site.phoneLabel} · {site.email}</span>
        </address>
      </div>
      {!site.official && (
        <p className="foot__note wrap">
          {t("Ini proyek konsep. Perusahaan, produk, stok, alamat, nomor, dan angka di situs ini adalah contoh. Dibuat oleh ", "This is a concept project. The company, products, stock, address, numbers and figures on this site are samples. Made by ")}
          <a href={site.studio.url} target="_blank" rel="noopener noreferrer">{site.studio.name}</a>.{" "}
          {t("Foto adegan berupa render ilustrasi dan foto Unsplash yang sudah disunting.", "Scene photos are illustrative renders and edited Unsplash photos.")}
        </p>
      )}
    </footer>
  );
}
