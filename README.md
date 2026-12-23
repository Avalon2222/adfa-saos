# ADFA Saos

[![CI](https://github.com/Avalon2222/adfa-saos/actions/workflows/ci.yml/badge.svg)](https://github.com/Avalon2222/adfa-saos/actions/workflows/ci.yml)

**From farm to table, one scroll.** Website produsen saus tomat dan sambal yang menceritakan perjalanan satu botol saus lewat dunia 3D yang bergerak mengikuti scroll: tomat dan cabai dipetik di kebun, diangkut truk ke pabrik, dimasak dan dibotolkan, dikemas ke peti kemas, berlayar ke Jeddah, lalu dituang di meja rumah makan. Di bawahnya ada katalog 20 produk, papan stok harian, kalkulator muatan kontainer, lacak batch, peta rute ekspor, dan asisten tanya jawab.

> **Proyek konsep** rancangan [ADFA STONES](https://adfa-stones.vercel.app/?ref=adfa-saos). ADFA Saos di sini adalah perusahaan rekaan. Alamat, kontak, produk, stok, kode batch, dan seluruh angka di dalamnya adalah data contoh untuk memperlihatkan cara kerja situsnya.

Demo: [adfa-saos.vercel.app](https://adfa-saos.vercel.app)

![Pembuka](docs/screenshots/01-pembuka.jpg)

## 🇬🇧 In English

A concept website for a tomato sauce and sambal maker. "ADFA Saos" is a made-up company, and every address, product, stock figure and batch code is sample data; the page says so itself.

The opening is a scroll-driven 3D world rendered live in the browser, with no video and no downloaded models. One continuous day follows a single bottle: sunrise harvest of tomatoes and chilies, a truck ride to the factory, sorting, washing and kettles, a showcase of all 20 products, cartons stacked and stuffed into a container, a crane loading it onto a ship in Tanjung Priok, the sail to Jeddah at sunset, and finally a restaurant table at night where the sauce is poured over fries and fried chicken.

Below the story: a catalog of 20 products with a dish and heat finder, a daily stock board (factory, Jeddah warehouse, at sea), a container load calculator that turns an order into CBM, weight, pallets and the right container, batch tracking from farm block to restaurant, an export route map for seven ports, a partnership form, and an assistant that answers from the same data the page uses.

Indonesian by default, English with one click. No trackers, no third-party requests, self-hosted fonts.

## Adegan scroll

| | |
| --- | --- |
| ![Kebun](docs/screenshots/02-kebun.jpg) | ![Logistik](docs/screenshots/03-logistik.jpg) |
| **01 Kebun.** Matahari terbit di Lembang. Petani memetik tomat dan cabai, peti terisi satu per satu. | **02 Logistik.** Peti naik ke truk berpendingin, kamera ikut menempel sepanjang jalan sampai gerbang pabrik. |
| ![Pabrik](docs/screenshots/04-pabrik.jpg) | ![Produk](docs/screenshots/05-produk.jpg) |
| **03 Pabrik.** Sortir, cuci, giling, lalu tiga ketel masak. Botol berjalan di lini pengisian, ditutup, dan diberi label. | **20 produk.** Sepuluh saus tomat dan sepuluh sambal muncul di rak, tiap kemasan dengan labelnya sendiri dalam huruf Latin dan Arab. |
| ![Pengemasan](docs/screenshots/06-pengemasan.jpg) | ![Berlayar](docs/screenshots/07-berlayar.jpg) |
| **04 Pengemasan.** Karton disusun di palet, dibungkus, lalu masuk peti kemas sampai pintunya ditutup. | **05 Ekspor.** Derek menurunkan peti kemas ke kapal, lalu kapal berlayar sementara kartu rute menghitung hari pelayaran. |
| ![Jeddah](docs/screenshots/08-jeddah.jpg) | ![Meja makan](docs/screenshots/09-meja-makan.jpg) |
| **Tiba di Jeddah.** Senja di tepi laut: pelabuhan, rumah-rumah Al-Balad, dan rumah makan dengan lampu yang baru menyala. | **06 Meja makan.** Kamera masuk lewat pintu lengkung, botol dibuka, dan saus dituang ke kentang dan ayam goreng. |

Cara kerjanya:

- Seluruh dunia dibangun dari kode dengan three.js: tanah, pohon, truk, mesin pabrik, kapal, kota, sampai 20 kemasan beserta labelnya. Tidak ada video dan tidak ada berkas model yang diunduh.
- Satu angka posisi scroll menggerakkan semuanya: lintasan kamera, cahaya dari pagi sampai malam, dan tiap kejadian kecil seperti peti yang terisi atau saus yang mengalir.
- Tiap bagian dunia baru dibangun saat hampir terlihat dan disembunyikan lagi setelah lewat, jadi beban perangkat tetap ringan.
- Kalau perangkat kewalahan, ketajaman gambar diturunkan sedikit demi sedikit, lalu bayangan dimatikan.
- Di layar tegak (HP) kamera memakai lintasan sendiri supaya objek utamanya tetap di tengah.
- Tanpa WebGL atau saat *reduce motion* aktif, cerita tampil sebagai gambar diam bernomor dan seluruh isi tetap terbaca. Ada tautan "Lewati cerita" dan navigasi babak untuk pengguna keyboard.

## Fitur

- **Katalog 20 produk.** Sepuluh saus tomat dan sepuluh sambal, lengkap dengan nama Arab, tingkat pedas, kemasan, dan status stok hari itu. Pencocok hidangan menyorot saus yang pas untuk ayam goreng, nasi mandi, shawarma, dan lainnya. Rincian tiap produk memuat spesifikasi ekspor: isi karton, ukuran dan berat, jumlah per palet, dan muatan per peti kemas.
- **Papan stok.** Jumlah karton di gudang Cikarang, di gudang Jeddah, dan yang sedang berlayar, beserta tanggal batch berikutnya. Bisa disaring, diurutkan, dan diunduh sebagai CSV. Angkanya contoh, berganti tiap hari, dan selalu sama untuk tanggal yang sama.
- **Kalkulator muatan.** Susun pesanan campuran dan lihat volume, berat, jumlah palet, serta peti kemas yang cocok (LCL, 20 feet, 40 feet, 40 HC) lengkap dengan seberapa penuh isinya. Pilih pelabuhan dan incoterm, lalu kirim sebagai permintaan penawaran lewat WhatsApp, salin tautannya, atau cetak.
- **Lacak batch.** Masukkan kode seperti `AS-T01-261204-B` untuk melihat 11 tahap dari panen sampai rumah makan, posisi kapal, kebun asal, hasil uji Brix dan pH, nomor peti kemas, dan tanggal terbaiknya.
- **Peta ekspor.** Rute laut dari Tanjung Priok ke tujuh pelabuhan di Jazirah Arab, dengan lama pelayaran dan dokumen yang menyertai kiriman.
- **Asisten "Sari".** Tulis "stok shatta ada berapa?", "600 karton T01 dan 400 karton S10", atau tempel kode batch, dan jawabannya datang bersama kartu yang bisa langsung dipakai: tambah ke penawaran, isi kalkulator, atau buka hasil lacak.
- **Angka tidak pernah dari model.** Stok, muatan, dan status batch selalu dihitung mesin dari berkas data. Model bahasa, kalau diaktifkan, hanya merapikan kalimat pembuka; jawaban yang menyebut uang atau angka di luar data ditolak otomatis. Situs ini memang tidak memasang harga.
- **Dua bahasa**, Indonesia dan Inggris. Tanpa pelacak, tanpa cookie pihak ketiga, font di-host sendiri.

| Katalog | Papan stok |
| --- | --- |
| ![Katalog](docs/screenshots/11-katalog.jpg) | ![Papan stok](docs/screenshots/12-papan-stok.jpg) |

| Kalkulator muatan | Lacak batch |
| --- | --- |
| ![Kalkulator muatan](docs/screenshots/13-kalkulator-muatan.jpg) | ![Lacak batch](docs/screenshots/14-lacak-batch.jpg) |

| Peta ekspor | Asisten Sari |
| --- | --- |
| ![Peta ekspor](docs/screenshots/15-peta-ekspor.jpg) | ![Asisten Sari](docs/screenshots/17-chatbot-sari.jpg) |

Tampilan HP:

<img src="docs/screenshots/20-hp-pembuka.jpg" width="210" alt="Pembuka di HP"> <img src="docs/screenshots/21-hp-kebun.jpg" width="210" alt="Kebun di HP"> <img src="docs/screenshots/22-hp-berlayar.jpg" width="210" alt="Berlayar di HP"> <img src="docs/screenshots/23-hp-meja-makan.jpg" width="210" alt="Meja makan di HP">

## Mode demo dan mode resmi

Satu sakelar di `src/data/site.ts` menentukan perilaku situs:

```ts
official: false,
```

| | `official: false` (sekarang) | `official: true` |
| --- | --- | --- |
| Keterangan "Proyek konsep" | Tampil di header dan footer | Hilang |
| Tombol WhatsApp | Membuka WhatsApp tanpa nomor tujuan | Langsung ke nomor tim ekspor |
| Mesin pencari | Diminta tidak mengindeks | Boleh mengindeks |

Untuk memakainya di perusahaan sungguhan, isi nama, alamat, dan nomor di `site.ts`, ganti data di `src/data/`, sambungkan papan stok dan lacak batch ke sistem gudang, lalu ubah satu baris itu.

## Data

Semua isi halaman tinggal di berkas data dan mudah diganti:

- `src/data/site.ts`: nama, alamat, kontak.
- `src/data/products.ts`: 20 produk dengan kemasan, ukuran karton, warna label, dan pasangan hidangannya. Label di adegan 3D dan foto katalog dibuat dari berkas ini.
- `src/data/ports.ts`: pelabuhan tujuan dan lama pelayaran.
- `src/data/story.ts`: teks keterangan tiap babak adegan.
- `src/lib/stock.ts` dan `src/lib/batch.ts`: stok dan riwayat batch contoh. Di sinilah sambungan ke sistem gudang yang sebenarnya dipasang.
- `src/lib/load.ts`: ukuran peti kemas, palet, dan pesanan minimal.

## Menjalankan

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`. Beberapa parameter berguna untuk demo:

- `?lang=en` membuka versi bahasa Inggris.
- `?rfq=T01:600,S10:400&port=jeddah&inc=CIF#muatan` langsung mengisi kalkulator muatan.
- `?kode=AS-T01-261204-B#lacak` langsung membuka hasil lacak kode tersebut. Kode batch memuat tanggal masak dan hanya bisa dilacak selama 150 hari, jadi pakai contoh kode yang selalu tampil di bawah kolom lacak bila kode ini sudah kedaluwarsa.

```bash
npm test          # 50 tes untuk stok, muatan, lacak batch, penawaran, tanya jawab, dan konsistensi data
npm run typecheck
npm run build
```

Asisten berjalan tanpa konfigurasi. Untuk kalimat pembuka dari model bahasa, isi `GROQ_API_KEY` (lihat `.env.example`); faktanya tetap dibatasi pada data di `src/data/`. Respons `/api/chat` memuat `mode`: `ai` kalau pembukanya ditulis model, `quick` kalau seluruhnya dari mesin aturan. Setiap permintaan menulis satu baris `[chat]` di log server.

Gambar katalog dan gambar diam adegan dipotret dari dunia 3D yang sama. Kalau data produk atau adegannya berubah, potret ulang dengan `node scripts/potret.cjs` saat server pengembangan berjalan (butuh Playwright dan sharp). Garis pantai peta dibuat `node scripts/peta.mjs` (butuh `world-atlas` dan `topojson-client`).

## Struktur

```
src/film/        dunia 3D: alur waktu, kamera, cahaya, dan tiap babak (kebun, truk, pabrik, kemas, pelabuhan, pesisir, meja)
src/components/  tampilan tiap bagian halaman
src/data/        isi: perusahaan, produk, pelabuhan, teks cerita, garis pantai
src/lib/         mesin: stok, muatan, lacak batch, penawaran, tanya jawab
src/app/         halaman, gaya, dan rute /api/chat
public/          gambar katalog dan gambar diam adegan
scripts/         pemotret gambar dan pembuat peta
tests/           tes mesin dan konsistensi data
```

Dibangun dengan Next.js 16, React 19, TypeScript, three.js, dan CSS biasa.

## Kredit

- Garis pantai pada peta ekspor: [Natural Earth](https://www.naturalearthdata.com) (domain publik), lewat world-atlas.
- Font: Bricolage Grotesque, Instrument Sans, Spline Sans Mono, dan Noto Kufi Arabic (SIL Open Font License).
- Seluruh gambar di situs ini dirender dari adegan 3D proyek ini sendiri, bukan foto produk atau tempat nyata.

## Lisensi

[MIT](LICENSE)
