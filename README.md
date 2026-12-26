# ADFA Saos

[![CI](https://github.com/Avalon2222/adfa-saos/actions/workflows/ci.yml/badge.svg)](https://github.com/Avalon2222/adfa-saos/actions/workflows/ci.yml)

**From farm to table, one scroll.** Website produsen saus tomat dan sambal yang menceritakan perjalanan satu botol saus lewat rangkaian foto yang berganti dan bergerak mengikuti scroll: tomat dan cabai dipetik di kebun, diangkut truk ke pabrik, dimasak dan dibotolkan, dikemas ke peti kemas, berlayar ke Jeddah, lalu dituang di meja rumah makan. Di bawahnya ada katalog 20 produk, papan stok harian, kalkulator muatan kontainer, lacak batch, peta rute ekspor, dan asisten tanya jawab.

> **Proyek konsep** rancangan [ADFA STONES](https://adfastones.com/?ref=adfa-saos). ADFA Saos di sini adalah perusahaan rekaan. Alamat, kontak, produk, stok, kode batch, dan seluruh angka di dalamnya adalah data contoh untuk memperlihatkan cara kerja situsnya.

Demo: [saos.adfastones.com](https://saos.adfastones.com)

![Pembuka](docs/screenshots/01-pembuka.jpg)

## 🇬🇧 In English

A concept website for a tomato sauce and sambal maker. "ADFA Saos" is a made-up company, and every address, product, stock figure and batch code is sample data; the page says so itself.

The opening is a scroll-driven photo film: nineteen realistic stills that dissolve, wipe and open into each other as you scroll, each with a depth map so the foreground and background drift apart when the cursor moves. No video, no 3D library, just one small WebGL shader. The story follows a single bottle: sunrise harvest of tomatoes and chilies, a truck ride to the factory, washing, kettles and the bottling line, a family shot of all 20 products, pallets loaded into a container whose doors close on screen, the port of Tanjung Priok, the sail to Jeddah, and finally a restaurant table where the bottle is poured over fries and grilled chicken.

Below the story: a catalog of 20 products with a dish and heat finder, a daily stock board (factory, Jeddah warehouse, at sea), a container load calculator that turns an order into CBM, weight, pallets and the right container, batch tracking from farm block to restaurant, an export route map for seven ports, a partnership form, and an assistant that answers from the same data the page uses.

Indonesian by default, English with one click. No trackers, no third-party requests, self-hosted fonts.

## Adegan scroll

| | |
| --- | --- |
| ![Kebun](docs/screenshots/02-kebun.jpg) | ![Logistik](docs/screenshots/03-logistik.jpg) |
| **01 Kebun.** Matahari terbit di Lembang, lalu kamera mendekat ke tangan petani yang memetik tomat dan cabai. | **02 Logistik.** Truk berlogo ADFA membawa hasil panen lewat jalan tol sampai ke pabrik. |
| ![Pabrik](docs/screenshots/04-pabrik.jpg) | ![Produk](docs/screenshots/05-produk.jpg) |
| **03 Pabrik.** Tomat dicuci di lini sortir, dimasak di ketel beruap, lalu botol berjalan di lini pengisian. | **20 produk.** Sepuluh saus tomat dan sepuluh sambal berjajar di podium, tiap kemasan dengan labelnya sendiri dalam huruf Latin dan Arab. |
| ![Pengemasan](docs/screenshots/06-pengemasan.jpg) | ![Berlayar](docs/screenshots/07-berlayar.jpg) |
| **04 Pengemasan.** Karton disusun di gudang, diangkat forklift ke peti kemas, lalu pintunya menutup di depan mata. | **05 Ekspor.** Pintu terbuka di pelabuhan, lalu kapal berlayar sementara kartu rute menghitung hari pelayaran. |
| ![Jeddah](docs/screenshots/08-jeddah.jpg) | ![Meja makan](docs/screenshots/09-meja-makan.jpg) |
| **Tiba di Jeddah.** Masjid terapung dan tepi laut kota, tempat karton masuk gudang distributor. | **06 Meja makan.** Botol ADFA dibuka dan sausnya dituang ke kentang goreng dan sate ayam panggang. |

Cara kerjanya:

- Adegan bukan video. Tiap babak adalah foto diam ditambah peta kedalaman; satu shader WebGL kecil (tanpa pustaka 3D) mencampur dua foto dan menggeser benda dekat lebih jauh daripada latar saat kursor bergerak atau halaman digulung.
- Satu angka posisi scroll menggerakkan semuanya: foto mana yang terlihat, zoom dan geser kamera, cara berpindah (larut, sapuan, dari depan ke belakang, lingkaran, pintu peti kemas), sampai kartu keterangan.
- Air laut beriak dan uap ketel bergerak pelan, jadi adegan tetap hidup walau halaman diam.
- Foto dimuat saat hampir terlihat dan dilepas lagi setelah lewat, jadi beban perangkat tetap ringan. Kalau perangkat kewalahan, ketajaman gambar diturunkan sedikit demi sedikit.
- Layar tegak (HP) memakai potongan foto potret sendiri supaya objek utamanya tetap di tengah.
- Tanpa WebGL atau saat *reduce motion* aktif, cerita tampil sebagai foto diam bernomor dan seluruh isi tetap terbaca. Ada tautan "Lewati cerita" dan navigasi babak untuk pengguna keyboard.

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
- `src/data/products.ts`: 20 produk dengan kemasan, ukuran karton, warna label, dan pasangan hidangannya. Label pada foto katalog dibuat dari berkas ini.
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
npm test          # 51 tes untuk stok, muatan, lacak batch, penawaran, tanya jawab, urutan adegan, dan konsistensi data
npm run typecheck
npm run build
```

Asisten berjalan tanpa konfigurasi. Untuk kalimat pembuka dari model bahasa, isi `GROQ_API_KEY` (lihat `.env.example`); faktanya tetap dibatasi pada data di `src/data/`. Respons `/api/chat` memuat `mode`: `ai` kalau pembukanya ditulis model, `quick` kalau seluruhnya dari mesin aturan. Setiap permintaan menulis satu baris `[chat]` di log server.

Foto adegan ada di `public/film/` (lanskap `-lebar`, potret `-tegak`, dan peta kedalaman `-d`), foto katalog di `public/products/`. Urutan foto, lama tampil, dan cara berpindahnya diatur di `src/film/shots.ts`. Garis pantai peta dibuat `node scripts/peta.mjs` (butuh `world-atlas` dan `topojson-client`).

## Struktur

```
src/film/        adegan scroll: alur waktu, daftar foto, dan penggambar WebGL
src/components/  tampilan tiap bagian halaman
src/data/        isi: perusahaan, produk, pelabuhan, teks cerita, garis pantai
src/lib/         mesin: stok, muatan, lacak batch, penawaran, tanya jawab
src/app/         halaman, gaya, dan rute /api/chat
public/          foto adegan dan foto katalog
scripts/         pembuat peta
tests/           tes mesin dan konsistensi data
```

Dibangun dengan Next.js 16, React 19, TypeScript, WebGL, dan CSS biasa, tanpa pustaka tambahan.

## Kredit

- Garis pantai pada peta ekspor: [Natural Earth](https://www.naturalearthdata.com) (domain publik), lewat world-atlas.
- Font: Bricolage Grotesque, Instrument Sans, Spline Sans Mono, dan Noto Kufi Arabic (SIL Open Font License).
- Foto kebun, panen, pabrik, dan botol yang dituang di meja makan adalah render ilustrasi. Foto 20 produk adalah foto kemasan polos yang diberi label ADFA Saos; perusahaan dan produknya rekaan.
- Foto lain dari [Unsplash](https://unsplash.com/license) dan sudah disunting (dipotong, merek lain dihapus, logo ADFA ditambahkan di truk dan peti kemas): jalan tol oleh [@liliantruong2603](https://unsplash.com/photos/Na84uBf3UXM), truk oleh [@mavic101](https://unsplash.com/photos/LhgEKILDWTg), gudang oleh [@rebylulu](https://unsplash.com/photos/I-_wYj9yOzw), forklift dan peti kemas oleh [@solomen](https://unsplash.com/photos/tw_2KG48-vg), dalam peti kemas oleh [@elevatebeer](https://unsplash.com/photos/dI-aXC7DWpQ), dinding peti kemas oleh [@cameramandan83](https://unsplash.com/photos/_0McNFIL8h0), pelabuhan oleh [@harisillahi](https://unsplash.com/photos/9VmKFc_c748), kapal oleh [@ventiviews](https://unsplash.com/photos/FPKnAO-CF6M), masjid terapung Jeddah oleh [@i_alorabi](https://unsplash.com/photos/_ABfNIGGsZk), tepi laut Jeddah oleh [@asimalghamdi](https://unsplash.com/photos/635VLTHmmdI), hidangan oleh [@aizerd](https://unsplash.com/photos/2j17J8psiTw), serta dasar kemasan jar, kaleng, dan pouch oleh [@personal_graphic](https://unsplash.com/photos/RUqCyjDQZ-A), [@gabrecameron](https://unsplash.com/photos/xxgQJN6D4iY), dan [@latikasar](https://unsplash.com/photos/RBBvxvE04nM).

## Lisensi

Hak cipta dilindungi, bukan open source. Lihat [LICENSE](LICENSE).
