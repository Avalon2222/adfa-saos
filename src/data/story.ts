import type { Text } from "../lib/types.ts";
import type { ChapterId } from "../film/timeline.ts";

export type Fact = { value: Text; label: Text };

export type Caption = {
  id: string;
  chapter: ChapterId;
  /** Muncul pelan di antara dua angka pertama, hilang pelan di antara dua angka terakhir. */
  band: [number, number, number, number];
  kicker: Text;
  title: Text;
  body: Text;
  facts: Fact[];
  link?: { href: string; label: Text };
  /** Keterangan ringkas satu baris, dipakai saat adegannya sendiri yang perlu terlihat utuh. */
  slim?: boolean;
  /** Kartu lebih ramping di layar lebar, supaya isi adegan di sebelahnya tidak tertutup. */
  narrow?: boolean;
};

const same = (text: string): Text => ({ id: text, en: text });

export const chapterNames: Record<ChapterId, Text> = {
  kebun: { id: "Kebun", en: "Farm" },
  logistik: { id: "Logistik", en: "Logistics" },
  pabrik: { id: "Pabrik", en: "Factory" },
  kemas: { id: "Pengemasan", en: "Packing" },
  ekspor: { id: "Ekspor", en: "Export" },
  meja: { id: "Meja makan", en: "The table" },
};

/** Keterangan yang muncul di atas adegan. Angka produksi di sini adalah contoh. */
export const captions: Caption[] = [
  {
    id: "kebun",
    chapter: "kebun",
    band: [0.045, 0.062, 0.165, 0.182],
    kicker: { id: "01 · Kebun", en: "01 · Farm" },
    title: { id: "Dipetik saat merah penuh", en: "Picked when fully red" },
    body: {
      id: "Tomat dari Lembang dan cabai dari Cikajang dipanen pagi hari. Hanya buah yang matang di pohon yang masuk peti.",
      en: "Tomatoes from Lembang and chilies from Cikajang are harvested in the morning. Only fruit ripened on the plant goes into the crate.",
    },
    facts: [
      { value: same("214"), label: { id: "petani mitra", en: "partner growers" } },
      { value: same("1.200 mdpl"), label: { id: "ketinggian kebun", en: "farm altitude" } },
      { value: same("06.00"), label: { id: "mulai panen", en: "harvest starts" } },
    ],
  },
  {
    id: "logistik",
    chapter: "logistik",
    band: [0.198, 0.214, 0.298, 0.314],
    kicker: { id: "02 · Logistik", en: "02 · Logistics" },
    title: { id: "Sampai pabrik di hari yang sama", en: "At the factory the same day" },
    body: {
      id: "Peti dimuat ke truk berpendingin dan langsung berangkat ke Cikarang, supaya tomat diolah selagi segar.",
      en: "Crates are loaded onto a chilled truck and leave for Cikarang right away, so the tomatoes are processed while fresh.",
    },
    facts: [
      { value: { id: "≤ 6 jam", en: "≤ 6 hours" }, label: { id: "dari petik ke pabrik", en: "from picking to factory" } },
      { value: same("12–15 °C"), label: { id: "suhu bak truk", en: "cargo temperature" } },
      { value: same("142 km"), label: { id: "jarak tempuh", en: "distance" } },
    ],
  },
  {
    id: "pabrik",
    chapter: "pabrik",
    band: [0.332, 0.348, 0.448, 0.464],
    kicker: { id: "03 · Pabrik", en: "03 · Factory" },
    title: { id: "Disortir, dicuci, dimasak pelan", en: "Sorted, washed, slow-cooked" },
    body: {
      id: "Buah disortir tangan, dicuci, digiling, lalu dimasak di ketel sampai kental. Dari ketel, saus mengalir ke lini pengisian botol.",
      en: "The fruit is sorted by hand, washed, crushed, then cooked in kettles until thick. From the kettles the sauce flows to the bottling line.",
    },
    facts: [
      { value: { id: "3 ketel", en: "3 kettles" }, label: { id: "masing-masing 2.000 L", en: "2,000 L each" } },
      { value: same("92 °C"), label: { id: "suhu masak, 45 menit", en: "cooking temp, 45 min" } },
      { value: same("38.000"), label: { id: "botol per hari", en: "bottles per day" } },
    ],
  },
  {
    id: "produk",
    chapter: "pabrik",
    band: [0.474, 0.488, 0.528, 0.542],
    kicker: { id: "Dari satu dapur", en: "From one kitchen" },
    title: { id: "20 produk: 10 saus tomat, 10 sambal", en: "20 products: 10 tomato sauces, 10 sambals" },
    body: {
      id: "Dari saus tomat klasik sampai shatta dan daqqus untuk selera Timur Tengah. Semua stoknya bisa dicek di bawah.",
      en: "From classic ketchup to shatta and daqqus for Middle Eastern tastes. Stock for every one of them is listed below.",
    },
    facts: [],
    link: { href: "#produk", label: { id: "Lihat semua produk", en: "See all products" } },
    slim: true,
  },
  {
    id: "kemas",
    chapter: "kemas",
    band: [0.553, 0.568, 0.66, 0.676],
    kicker: { id: "04 · Pengemasan", en: "04 · Packing" },
    title: { id: "Dikemas, ditumpuk, disegel", en: "Packed, stacked, sealed" },
    body: {
      id: "Botol masuk karton berlabel Indonesia, Inggris, dan Arab. Karton disusun di palet, dibungkus, lalu dimuat ke peti kemas.",
      en: "Bottles go into cartons labelled in Indonesian, English and Arabic. Cartons are palletised, wrapped, then loaded into the container.",
    },
    facts: [
      { value: { id: "24 botol", en: "24 bottles" }, label: { id: "per karton", en: "per carton" } },
      { value: { id: "Tiap batch", en: "Every batch" }, label: { id: "diuji lab sebelum kirim", en: "lab-tested before shipping" } },
      { value: same("AS-T01-…"), label: { id: "kode lacak di tiap karton", en: "tracking code on every carton" } },
    ],
  },
  {
    id: "ekspor",
    chapter: "ekspor",
    band: [0.703, 0.713, 0.732, 0.743],
    kicker: { id: "05 · Ekspor", en: "05 · Export" },
    title: { id: "Berangkat dari Tanjung Priok", en: "Departing Tanjung Priok" },
    body: {
      id: "Peti kemas diangkat ke kapal dengan dokumen ekspor lengkap: sertifikat halal, COO, dan hasil uji lab.",
      en: "The container is lifted onto the vessel with full export documents: halal certificate, COO and lab results.",
    },
    facts: [],
  },
  {
    id: "jeddah",
    chapter: "ekspor",
    band: [0.84, 0.85, 0.872, 0.882],
    kicker: { id: "Arab Saudi", en: "Saudi Arabia" },
    title: { id: "Tiba di Jeddah", en: "Arriving in Jeddah" },
    body: {
      id: "Setelah bea cukai, karton masuk gudang distributor, lalu dikirim ke rumah makan dan toko di seluruh kota.",
      en: "After customs, cartons move to the distributor's warehouse, then on to restaurants and shops across the city.",
    },
    facts: [],
  },
  {
    id: "meja",
    chapter: "meja",
    band: [0.9, 0.912, 0.958, 0.968],
    kicker: { id: "06 · Meja makan", en: "06 · The table" },
    title: { id: "Dituang di meja pelanggan", en: "Poured at the customer's table" },
    body: {
      id: "Di rumah makan tepi laut Jeddah, botol yang sama dibuka dan sausnya dituang ke kentang goreng dan sate ayam panggang.",
      en: "At a seaside restaurant in Jeddah, that same bottle is opened and poured over fries and grilled chicken skewers.",
    },
    facts: [],
    narrow: true,
  },
];
