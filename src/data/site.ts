import type { Text } from "../lib/types.ts";

/**
 * Identitas perusahaan. ADFA Saos di sini adalah proyek konsep, jadi alamat,
 * nomor, angka produksi, dan data stok di seluruh situs hanyalah contoh.
 */
export const site = {
  name: "ADFA Saos",
  legal: "PT ADFA Saos Nusantara",
  tagline: { id: "Saus tomat & sambal, dari kebun sampai meja makan", en: "Tomato sauce & sambal, from the field to the table" } satisfies Text,
  since: 2009,
  /** false = situs masih berupa demo: muncul keterangan proyek konsep dan mesin pencari tidak mengindeks. */
  official: false,
  studio: { name: "ADFA STONES", url: "https://adfa-stones.vercel.app/?ref=adfa-saos" },
  factory: {
    street: "Jl. Industri Selatan Blok F-12",
    area: "Kawasan Industri Cikarang",
    city: "Bekasi, Jawa Barat",
    postal: "17530",
  },
  farms: {
    tomato: { id: "Kebun mitra Lembang, Bandung Barat", en: "Partner farms in Lembang, West Bandung" } satisfies Text,
    chili: { id: "Kebun mitra Cikajang, Garut", en: "Partner farms in Cikajang, Garut" } satisfies Text,
  },
  hours: { id: "Senin sampai Jumat, 08.00 sampai 17.00 WIB", en: "Monday to Friday, 08:00 to 17:00 WIB" } satisfies Text,
  /** Sengaja kosong. Tanpa nomor, tautan WhatsApp membuka pilihan kontak milik pengunjung. */
  whatsapp: "",
  phoneLabel: "021-5550-0177",
  email: "ekspor@adfasaos.example",
  assistant: "Sari",
} as const;

export const factoryAddress = `${site.factory.street}, ${site.factory.area}, ${site.factory.city} ${site.factory.postal}`;
