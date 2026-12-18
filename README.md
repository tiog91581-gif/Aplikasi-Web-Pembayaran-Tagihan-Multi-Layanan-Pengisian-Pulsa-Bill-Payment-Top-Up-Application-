# BayarKita — Aplikasi Web Pembayaran Tagihan Multi-Layanan & Pengisian Pulsa

**BayarKita** adalah aplikasi web *client-side* (SPA dengan HTML5, CSS3, dan Vanilla JavaScript ES6+) yang mensimulasikan proses pembayaran berbagai tagihan rutin masyarakat Indonesia, cicilan biaya kuliah/SPP mahasiswa, serta pengisian pulsa & paket data dengan penyimpanan lokal berbasis `localStorage`.

---

## Fitur Utama

1. **Dashboard / Beranda**
   - Ringkasan saldo simulasi BayarKita (dilengkapi tombol sembunyikan/tampilkan saldo & fitur *Top-Up* saldo simulasi).
   - Statistik cepat: jumlah transaksi sukses, total pengeluaran, dan status cicilan SPP.
   - Carousel promo interaktif dengan kode promo yang dapat disalin dan langsung dipakai saat *checkout* (`HEMATBAYAR`, `MHSJUARA`, `PULSA3K`).
   - Tombol akses cepat layanan dan panduan 1-klik data uji simulasi.

2. **Bayar Tagihan Rutin (PLN, PDAM, Internet, Seminar/Event)**
   - Validasi input real-time & saat submit (8–15 digit angka untuk PLN/PDAM/Internet, serta alphanumeric 8–15 karakter untuk Seminar/Event).
   - Menampilkan detail lengkap pelanggan, alamat/periode, tarif/daya, tagihan pokok, denda, biaya admin, total bayar, dan tanggal jatuh tempo.
   - Mencegah pembayaran ganda pada tagihan yang sudah dilunasi.

3. **Biaya Kuliah / SPP (Fitur Unggulan)**
   - **Cari Berdasarkan NIM (12 digit angka):** Menampilkan profil mahasiswa serta tabel 6–8 cicilan semester lengkap dengan checkbox multi-pilih, tombol *"Pilih Semua Belum Lunas"*, dan kalkulasi total otomatis.
   - **Cari Berdasarkan Kode Tagihan:** Pencarian langsung kode tagihan akademik (termasuk contoh `986248962486438 | Tagihan UTS - Semester 20252 | Belum Lunas`).
   - Status cicilan otomatis berubah menjadi **Lunas** setelah pembayaran berhasil dan tersimpan di `localStorage`.

4. **Isi Pulsa & Paket Data**
   - Validasi nomor HP (10–13 digit diawali `08`) dengan **deteksi otomatis provider** berdasarkan 4 digit prefix (`Telkomsel`, `XL Axiata`, `Indosat Ooredoo`, `Tri (3)`, `Smartfren`, `Axis`).
   - Pilihan nominal pulsa standar (`Rp10.000` – `Rp200.000`), input nominal *custom* (`Rp5.000` – `Rp1.000.000`), serta paket data populer per provider.
   - Kartu pratinjau ringkasan sebelum melanjutkan ke pembayaran.

5. **3 Metode Pembayaran Wajib + Bukti Struk**
   - **Virtual Account:** Pilihan bank (`BCA`, `BNI`, `Mandiri`, `BRI`), nomor VA unik otomatis, tombol salin, dan panduan transfer.
   - **QRIS:** QR code simulasi (via `qrcode.js` dengan fallback canvas offline) + *countdown timer* 5 menit (`05:00`).
   - **Bayar di Teller / Kasir:** Kode pembayaran unik + daftar lokasi gerai mitra.
   - **Saldo BayarKita:** Pemotongan saldo simulasi instan.
   - **Modal Konfirmasi & Struk:** Dilengkapi tombol **Cetak Struk** (`window.print()` dengan `@media print`) dan **Unduh PDF** (`jsPDF`).

6. **Riwayat Transaksi & Fitur Tambahan**
   - Tabel transaksi responsif (tampilan tabel di Desktop, kartu ringkas di Mobile) tersimpan di `localStorage`.
   - Pencarian, filter kategori & metode pembayaran, ekspor ke CSV, dan grafik statistik pengeluaran per kategori (`Chart.js` dengan fallback grafik batang CSS).
   - **Mode Gelap / Terang (Dark/Light Toggle)**, **Profil Pengguna (Fake Login & Isi Saldo)**, dan **Halaman Bantuan / FAQ**.

---

## Struktur Proyek

```text
├── index.html          # Struktur SPA semantik HTML5 & ARIA + modal & navigasi desktop/mobile
├── css/
│   └── styles.css      # Desain responsif (Grid/Flexbox), tema terang/gelap, & layout cetak struk
├── js/
│   ├── data.js         # Data dummy realistis (PLN, PDAM, Internet, Seminar, SPP/NIM, Provider, Promo, FAQ)
│   ├── storage.js      # Manajemen state & persistensi LocalStorage
│   ├── utils.js        # Validasi form, format Rupiah/tanggal, QRIS canvas/lib, PDF, & toast
│   └── app.js          # Controller SPA, event handling, alur pembayaran, timer QRIS, & chart
└── README.md           # Dokumentasi proyek & panduan data uji
```

---

## Data Uji Simulasi (Dummy Data)

### Tagihan Umum
- **Listrik PLN (5 Pelanggan):** `530012345678`, `530098765432`, `521044556677`, `540011223344`, `510077889900`
- **PDAM (3 Pelanggan):** `1002345678`, `2003456789`, `3004567890`
- **Internet (3 Pelanggan):** `122334455667`, `133445566778`, `144556677889`
- **Seminar / Event (3 Kode Alphanumeric):** `SEM2026TI1`, `EVT2026UX99`, `WKS2026SEC8`

### Biaya Kuliah / SPP
- **NIM Mahasiswa (12 Digit):** `202310001001` (7 cicilan), `202410002045` (6 cicilan), `202510003108` (8 cicilan)
- **Kode Tagihan Langsung:** `986248962486438` (Tagihan UTS - Semester 20252 - Belum Lunas)

### Nomor HP & Kode Promo
- **Contoh Nomor HP:** `081234567890` (Telkomsel), `081876543210` (XL), `085612345678` (Indosat), `089611223344` (Tri), `088123456789` (Smartfren), `083812345678` (Axis)
- **Kode Promo:** `HEMATBAYAR` (diskon Rp10.000 min. Rp100.000), `MHSJUARA` (diskon Rp25.000 min. Rp500.000), `PULSA3K` (diskon Rp3.000 min. Rp25.000)

---

## Cara Menjalankan Aplikasi

Karena aplikasi ini berjalan 100% di sisi klien tanpa backend:
1. Buka langsung file `index.html` di browser modern (Chrome, Edge, Firefox, Safari), **atau**
2. Jalankan *local static server* (misalnya VS Code Live Server atau `npx serve .` / `python -m http.server 8080`).

---
## Dokumentasi Tampilan Aplikasi BayarKita

Berikut merupakan dokumentasi tampilan dan fitur aplikasi BayarKita:

### 1. Halaman Bantuan
![Halaman Bantuan](assets/images/bantuan.png)

### 2. Halaman Pembayaran Tagihan
![Pembayaran Tagihan](assets/images/bayar_tagihan.png)

### 3. Dashboard Aplikasi
![Dashboard](assets/images/dhasboard.png)

### 4. Halaman Profil
![Profil Pengguna](assets/images/profil.png)

### 5. Halaman Pulsa dan Paket Data
![Pulsa dan Paket Data](assets/images/pulsa_data.png)

### 6. Riwayat Transaksi
![Riwayat Transaksi](assets/images/riwayat.png)

### 7. Halaman Pembayaran SPP
![Pembayaran SPP](assets/images/SPP.png)

---

## Video Simulasi Aplikasi

Video berikut menampilkan simulasi penggunaan aplikasi BayarKita.

[Klik di sini untuk melihat Video Simulasi Aplikasi](https://youtu.be/8aE1-XBk-GY)
## Panduan Singkat Video Tutorial (Maks. 5 Menit)

1. **00:00 – 00:45:** Perkenalan BayarKita, tampilan Dashboard responsif (Desktop & Mobile), saldo simulasi, dan toggle Dark/Light mode.
2. **00:45 – 01:45:** Demo Bayar Tagihan Listrik PLN & Seminar (validasi input, cek tagihan, memilih Virtual Account / QRIS dengan timer 5 menit, loading state, hingga struk & PDF).
3. **01:45 – 03:00:** Demo Fitur Unggulan Biaya Kuliah/SPP menggunakan NIM `202310001001` (multi-select cicilan) serta pencarian Kode Tagihan `986248962486438`.
4. **03:00 – 04:00:** Demo Isi Pulsa & Paket Data (auto-detect operator dari nomor `0812...`, nominal custom, dan pembayaran).
5. **04:00 – 05:00:** Demo Riwayat Transaksi (`localStorage`), grafik pengeluaran, filter pencarian, cetak ulang struk, dan ekspor CSV.

