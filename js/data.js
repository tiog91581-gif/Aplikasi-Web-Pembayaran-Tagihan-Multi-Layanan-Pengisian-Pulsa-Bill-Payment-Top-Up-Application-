/**
 * js/data.js
 * Data simulasi realistis untuk aplikasi BayarKita (client-side).
 * Mencakup: Tagihan PLN (5+), PDAM (3+), Internet (3+), Seminar (3+),
 * Biaya Kuliah / SPP (3+ NIM dengan 6–8 cicilan & Kode Tagihan),
 * Mapping prefix operator seluler, nominal pulsa, paket data, promo, bank VA, dan FAQ.
 */

const BAYARKITA_DATA = {
  // Informasi meta per kategori tagihan umum
  billMeta: {
    pln: {
      title: "Cek Tagihan Listrik PLN",
      subtitle: "Masukkan 8–12 digit ID Pelanggan PLN Pascabayar",
      label: "ID Pelanggan PLN",
      placeholder: "Contoh: 530012345678",
      hint: "Hanya angka, minimal 8–12 digit (contoh tersedia di bawah)",
      alphanumeric: false,
      adminFee: 2500
    },
    pdam: {
      title: "Cek Tagihan Air PDAM",
      subtitle: "Masukkan 8–12 digit Nomor Sambungan PDAM",
      label: "Nomor Pelanggan PDAM",
      placeholder: "Contoh: 1002345678",
      hint: "Hanya angka, minimal 8–12 digit",
      alphanumeric: false,
      adminFee: 2500
    },
    internet: {
      title: "Cek Tagihan Internet & TV Kabel",
      subtitle: "IndiHome, Biznet, MyRepublic, FirstMedia",
      label: "Nomor Pelanggan Internet",
      placeholder: "Contoh: 122334455667",
      hint: "Hanya angka, minimal 8–12 digit",
      alphanumeric: false,
      adminFee: 3000
    },
    seminar: {
      title: "Pembayaran Tiket Seminar / Event",
      subtitle: "Masukkan Kode Referensi / Registrasi Event",
      label: "Kode Referensi / Registrasi",
      placeholder: "Contoh: SEM2026TI1",
      hint: "Huruf dan/atau angka (alphanumeric), minimal 8–12 karakter",
      alphanumeric: true,
      adminFee: 2000
    }
  },

  // Data Tagihan Simulasi: PLN (5 pelanggan), PDAM (3), Internet (3), Seminar (3)
  bills: {
    pln: {
      "530012345678": {
        name: "Budi Santoso",
        address: "Jl. Merdeka No. 14, Bandung",
        period: "Desember 2026",
        tariff: "R1M / 900 VA",
        amount: 245000,
        penalty: 0,
        dueDate: "20 Desember 2026"
      },
      "530098765432": {
        name: "Siti Rahmawati",
        address: "Perum Griya Asri Blok C4, Surabaya",
        period: "Desember 2026",
        tariff: "R1 / 1300 VA",
        amount: 412500,
        penalty: 15000,
        dueDate: "20 Desember 2026"
      },
      "521044556677": {
        name: "Ahmad Fauzi",
        address: "Jl. Diponegoro No. 88, Semarang",
        period: "Desember 2026",
        tariff: "R2 / 2200 VA",
        amount: 689000,
        penalty: 0,
        dueDate: "20 Desember 2026"
      },
      "540011223344": {
        name: "Dewi Lestari",
        address: "Jl. Sudirman Kav. 21, Jakarta Selatan",
        period: "Desember 2026",
        tariff: "R3 / 3500 VA",
        amount: 1125000,
        penalty: 25000,
        dueDate: "20 Desember 2026"
      },
      "510077889900": {
        name: "Rizky Pratama",
        address: "Jl. Kaliurang KM 7, Sleman, Yogyakarta",
        period: "Desember 2026",
        tariff: "R1 / 450 VA",
        amount: 98500,
        penalty: 0,
        dueDate: "20 Desember 2026"
      }
    },
    pdam: {
      "1002345678": {
        name: "Hendra Wijaya",
        address: "PDAM Tirtawening — Jl. Siliwangi No. 9, Bandung",
        period: "Desember 2026 (24 m³)",
        tariff: "Golongan 2A Rumah Tangga",
        amount: 118000,
        penalty: 0,
        dueDate: "25 Desember 2026"
      },
      "2003456789": {
        name: "Nadia Putri Kusuma",
        address: "PAM Jaya — Kelapa Gading Barat, Jakarta Utara",
        period: "Desember 2026 (32 m³)",
        tariff: "Golongan 3A Rumah Menengah",
        amount: 184500,
        penalty: 10000,
        dueDate: "25 Desember 2026"
      },
      "3004567890": {
        name: "Agus Setiawan",
        address: "PDAM Surya Sembada — Gubeng, Surabaya",
        period: "Desember 2026 (18 m³)",
        tariff: "Golongan 2B Rumah Tangga",
        amount: 87000,
        penalty: 0,
        dueDate: "25 Desember 2026"
      }
    },
    internet: {
      "122334455667": {
        name: "Fajar Nugroho",
        address: "IndiHome Fiber 50 Mbps — Depok",
        period: "Desember 2026",
        tariff: "Paket JITU 1P Internet 50 Mbps",
        amount: 345000,
        penalty: 0,
        dueDate: "20 Desember 2026"
      },
      "133445566778": {
        name: "Clara Sinta",
        address: "Biznet Home Internet 100 Mbps — Denpasar",
        period: "Desember 2026",
        tariff: "Biznet Home Gamers 1D",
        amount: 425000,
        penalty: 15000,
        dueDate: "22 Desember 2026"
      },
      "144556677889": {
        name: "Bagus Permana",
        address: "MyRepublic Value 30 Mbps — Tangerang",
        period: "Desember 2026",
        tariff: "Jet 30 Mbps + Router WiFi",
        amount: 279000,
        penalty: 0,
        dueDate: "24 Desember 2026"
      }
    },
    seminar: {
      "SEM2026TI1": {
        name: "Andi Saputra (Peserta Umum)",
        address: "Seminar Nasional AI & Cloud Architecture 2026 • Auditorium Kampus",
        period: "27 Desember 2026, 09:00 WIB",
        tariff: "Tiket Reguler + E-Sertifikat",
        amount: 125000,
        penalty: 0,
        dueDate: "26 Desember 2026"
      },
      "EVT2026UX99": {
        name: "Melati Anggraini",
        address: "Workshop UI/UX Product Design Bootcamp • Live Hybrid",
        period: "30 Desember 2026, 13:00 WIB",
        tariff: "Early Bird Pass + Modul PDF",
        amount: 85000,
        penalty: 0,
        dueDate: "28 Desember 2026"
      },
      "WKS2026SEC8": {
        name: "Dimas Kurniawan",
        address: "Cybersecurity & Ethical Hacking Summit 2026 • Jakarta",
        period: "10 Januari 2027, 08:30 WIB",
        tariff: "VIP Access + Lab Voucher",
        amount: 250000,
        penalty: 0,
        dueDate: "05 Januari 2027"
      }
    }
  },

  // Data Biaya Kuliah / SPP (3 NIM x 6–8 cicilan semester)
  sppStudents: {
    "202310001001": {
      nim: "202310001001",
      name: "Hefri Tio Olivian",
      major: "S1 Teknik Informatika",
      semester: "Semester Ganjil 2025/2026 (20252)",
      faculty: "Fakultas Ilmu Komputer",
      installments: [
        { id: "SPP-2301-01", code: "986248962486401", desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-1 (Registrasi)", semesterCode: "20252", amount: 1500000, status: "paid", dueDate: "10 Agt 2025" },
        { id: "SPP-2301-02", code: "986248962486402", desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-2", semesterCode: "20252", amount: 1250000, status: "paid", dueDate: "10 Sep 2025" },
        { id: "SPP-2301-03", code: "986248962486438", desc: "Tagihan UTS - Semester 20252", semesterCode: "20252", amount: 950000, status: "unpaid", dueDate: "20 Okt 2025" },
        { id: "SPP-2301-04", code: "986248962486404", desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-4 (Praktikum Lab)", semesterCode: "20252", amount: 750000, status: "unpaid", dueDate: "15 Nov 2025" },
        { id: "SPP-2301-05", code: "986248962486405", desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-5", semesterCode: "20252", amount: 1250000, status: "unpaid", dueDate: "10 Des 2025" },
        { id: "SPP-2301-06", code: "986248962486406", desc: "Tagihan UAS & Evaluasi Akhir - Semester 20252", semesterCode: "20252", amount: 850000, status: "unpaid", dueDate: "05 Jan 2026" },
        { id: "SPP-2301-07", code: "986248962486407", desc: "Iuran Kemahasiswaan & Perpustakaan", semesterCode: "20252", amount: 300000, status: "unpaid", dueDate: "15 Jan 2026" }
      ]
    },
    "202410002045": {
      nim: "202410002045",
      name: "Aulia Rahma Putri",
      major: "S1 Sistem Informasi",
      semester: "Semester Ganjil 2025/2026 (20252)",
      faculty: "Fakultas Ilmu Komputer",
      installments: [
        { id: "SPP-2402-01", code: "77412000100101", desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-1", semesterCode: "20252", amount: 1600000, status: "paid", dueDate: "10 Agt 2025" },
        { id: "SPP-2402-02", code: "77412000100102", desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-2", semesterCode: "20252", amount: 1400000, status: "paid", dueDate: "10 Sep 2025" },
        { id: "SPP-2402-03", code: "77412000100103", desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-3", semesterCode: "20252", amount: 1400000, status: "paid", dueDate: "10 Okt 2025" },
        { id: "SPP-2402-04", code: "77412000100104", desc: "Biaya Modul & Sertifikasi Database", semesterCode: "20252", amount: 650000, status: "unpaid", dueDate: "20 Nov 2025" },
        { id: "SPP-2402-05", code: "77412000100105", desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-5", semesterCode: "20252", amount: 1400000, status: "unpaid", dueDate: "10 Des 2025" },
        { id: "SPP-2402-06", code: "77412000100106", desc: "Tagihan UAS Semester 20252", semesterCode: "20252", amount: 900000, status: "unpaid", dueDate: "05 Jan 2026" }
      ]
    },
    "202510003108": {
      nim: "202510003108",
      name: "Muhammad Zaki Alfarizi",
      major: "S1 Manajemen Bisnis",
      semester: "Semester Ganjil 2025/2026 (20252)",
      faculty: "Fakultas Ekonomi & Bisnis",
      installments: [
        { id: "SPP-2503-01", code: "55198000310801", desc: "Uang Pangkal & Orientasi Mahasiswa Baru", semesterCode: "20252", amount: 2500000, status: "paid", dueDate: "05 Agt 2025" },
        { id: "SPP-2503-02", code: "55198000310802", desc: "SPP Semester 1 - Cicilan ke-1", semesterCode: "20252", amount: 1100000, status: "paid", dueDate: "10 Sep 2025" },
        { id: "SPP-2503-03", code: "55198000310803", desc: "SPP Semester 1 - Cicilan ke-2", semesterCode: "20252", amount: 1100000, status: "unpaid", dueDate: "10 Okt 2025" },
        { id: "SPP-2503-04", code: "55198000310804", desc: "Tagihan UTS - Semester 20252", semesterCode: "20252", amount: 750000, status: "unpaid", dueDate: "25 Okt 2025" },
        { id: "SPP-2503-05", code: "55198000310805", desc: "SPP Semester 1 - Cicilan ke-4", semesterCode: "20252", amount: 1100000, status: "unpaid", dueDate: "10 Nov 2025" },
        { id: "SPP-2503-06", code: "55198000310806", desc: "SPP Semester 1 - Cicilan ke-5", semesterCode: "20252", amount: 1100000, status: "unpaid", dueDate: "10 Des 2025" },
        { id: "SPP-2503-07", code: "55198000310807", desc: "Tagihan UAS - Semester 20252", semesterCode: "20252", amount: 750000, status: "unpaid", dueDate: "05 Jan 2026" },
        { id: "SPP-2503-08", code: "55198000310808", desc: "Biaya Asuransi & Jaket Almamater", semesterCode: "20252", amount: 400000, status: "unpaid", dueDate: "15 Jan 2026" }
      ]
    }
  },

  // Provider Seluler & Prefix Mapping
  providers: [
    {
      id: "telkomsel",
      name: "Telkomsel",
      short: "TSEL",
      color: "#dc2626",
      prefixes: ["0811", "0812", "0813", "0821", "0822", "0823", "0851", "0852", "0853"],
      samplePhone: "081234567890",
      dataPackages: [
        { id: "tsel-1", name: "Combo Sakti 15 GB", desc: "15 GB All Network + 150 Menit Nelpon (30 Hari)", price: 58000 },
        { id: "tsel-2", name: "InternetMAX 25 GB", desc: "25 GB Kuota Utama 24 Jam (30 Hari)", price: 82000 },
        { id: "tsel-3", name: "Super Seru 50 GB", desc: "50 GB Full Kuota Utama + Prime Video (30 Hari)", price: 115000 }
      ]
    },
    {
      id: "xl",
      name: "XL Axiata",
      short: "XL",
      color: "#1d4ed8",
      prefixes: ["0817", "0818", "0819", "0859", "0877", "0878"],
      samplePhone: "081876543210",
      dataPackages: [
        { id: "xl-1", name: "Xtra Combo Flex S+", desc: "12 GB Kuota Utama + Bonus Aplikasi (30 Hari)", price: 47000 },
        { id: "xl-2", name: "Xtra Combo Plus 30 GB", desc: "30 GB + Unlimited WhatsApp & Grab (30 Hari)", price: 89000 },
        { id: "xl-3", name: "Akrab Keluarga 65 GB", desc: "65 GB Kuota Bersama hingga 3 Anggota (30 Hari)", price: 135000 }
      ]
    },
    {
      id: "indosat",
      name: "Indosat Ooredoo",
      short: "IM3",
      color: "#ca8a04",
      prefixes: ["0814", "0815", "0816", "0855", "0856", "0857", "0858"],
      samplePhone: "085612345678",
      dataPackages: [
        { id: "im3-1", name: "Freedom Internet 14 GB", desc: "14 GB Kuota Utama Tanpa Pembagian (30 Hari)", price: 45000 },
        { id: "im3-2", name: "Freedom Internet 28 GB", desc: "28 GB Kuota Utama + Pulsa Safe (30 Hari)", price: 78000 },
        { id: "im3-3", name: "Freedom U 50 GB", desc: "50 GB + Unlimited Sosmed & Streaming (30 Hari)", price: 112000 }
      ]
    },
    {
      id: "tri",
      name: "Tri (3)",
      short: "3",
      color: "#111827",
      prefixes: ["0895", "0896", "0897", "0898", "0899"],
      samplePhone: "089611223344",
      dataPackages: [
        { id: "tri-1", name: "Happy 12 GB", desc: "12 GB 24 Jam All Jaringan (30 Hari)", price: 39000 },
        { id: "tri-2", name: "AlwaysOn 24 GB", desc: "24 GB Masa Aktif Mengikuti Kartu", price: 69000 },
        { id: "tri-3", name: "Happy 55 GB", desc: "55 GB Full Kuota Utama (30 Hari)", price: 105000 }
      ]
    },
    {
      id: "smartfren",
      name: "Smartfren",
      short: "SF",
      color: "#be185d",
      prefixes: ["0881", "0882", "0883", "0884", "0885", "0886", "0887", "0888", "0889"],
      samplePhone: "088123456789",
      dataPackages: [
        { id: "sf-1", name: "Unlimited Nonstop 12 GB", desc: "12 GB + Akses Nonstop Setelah Habis (30 Hari)", price: 45000 },
        { id: "sf-2", name: "Kuota M 21 GB", desc: "21 GB Kuota 24 Jam + Nelpon Sepuasnya (30 Hari)", price: 60000 },
        { id: "sf-3", name: "Kuota L 45 GB", desc: "45 GB Kuota 24 Jam (30 Hari)", price: 95000 }
      ]
    },
    {
      id: "axis",
      name: "Axis",
      short: "AXIS",
      color: "#7e22ce",
      prefixes: ["0831", "0832", "0833", "0838"],
      samplePhone: "083812345678",
      dataPackages: [
        { id: "ax-1", name: "Bronet 24 Jam 10 GB", desc: "10 GB Kuota Utama + Bonus Game (30 Hari)", price: 37000 },
        { id: "ax-2", name: "OWSEM 24 GB", desc: "24 GB + Unlimited Game & Musik (30 Hari)", price: 64000 },
        { id: "ax-3", name: "Bronet Kuota Jumbo 40 GB", desc: "40 GB 24 Jam All Jaringan (30 Hari)", price: 96000 }
      ]
    }
  ],

  // Pilihan nominal pulsa standar
  pulsaNominals: [
    { nominal: 10000, price: 11500 },
    { nominal: 25000, price: 26500 },
    { nominal: 50000, price: 51000 },
    { nominal: 100000, price: 100500 },
    { nominal: 200000, price: 199500 }
  ],

  // Promo Banner & Kode Promo yang benar-benar bisa dipakai saat checkout
  promos: [
    {
      id: "promo-1",
      title: "Cashback / Potongan Tagihan Rp 10.000",
      desc: "Berlaku untuk pembayaran Listrik PLN, PDAM, Internet & SPP minimal Rp 100.000.",
      code: "HEMATBAYAR",
      discount: 10000,
      minAmount: 100000
    },
    {
      id: "promo-2",
      title: "Diskon Mahasiswa Bayar SPP Rp 25.000",
      desc: "Khusus pelunasan cicilan biaya kuliah atau UTS/UAS minimal Rp 500.000.",
      code: "MHSJUARA",
      discount: 25000,
      minAmount: 500000
    },
    {
      id: "promo-3",
      title: "Potongan Isi Pulsa & Data Rp 3.000",
      desc: "Nikmati potongan langsung untuk pembelian pulsa & paket data minimal Rp 25.000.",
      code: "PULSA3K",
      discount: 3000,
      minAmount: 25000
    }
  ],

  // Daftar Bank untuk Virtual Account
  vaBanks: [
    { code: "BCA", name: "BCA Virtual Account", prefix: "3901" },
    { code: "BNI", name: "BNI Virtual Account", prefix: "8808" },
    { code: "MANDIRI", name: "Mandiri Virtual Account", prefix: "8950" },
    { code: "BRI", name: "BRI Virtual Account (BRIVA)", prefix: "7788" }
  ],

  // Daftar Lokasi Gerai / Teller untuk Pembayaran Tunai
  tellerLocations: [
    "Indomaret & Alfamart Terdekat (Sebutkan kode pembayaran BayarKita)",
    "Kantor Pos Indonesia (Semua Cabang Nasional)",
    "Loket Kasir Kampus / Teller Bank Mitra (BCA, BNI, Mandiri)",
    "Gerai Mitra BayarKita Center — Jl. Asia Afrika No. 45, Bandung"
  ],

  // Daftar FAQ
  faqs: [
    {
      q: "Apakah aplikasi BayarKita terhubung ke sistem perbankan nyata?",
      a: "Tidak. BayarKita adalah aplikasi simulasi frontend (client-side) yang dirancang untuk mendemonstrasikan alur pembayaran tagihan multi-layanan, cicilan SPP, dan top-up pulsa. Semua transaksi disimpan secara lokal di LocalStorage browser Anda."
    },
    {
      q: "Bagaimana cara menguji fitur Cicilan Biaya Kuliah / SPP?",
      a: "Masuk ke menu 'Biaya Kuliah / SPP', lalu masukkan salah satu NIM contoh seperti 202310001001 (12 digit angka) dan klik 'Lihat Tagihan Semester'. Anda bisa mencentang beberapa cicilan sekaligus. Untuk uji Kode Tagihan langsung, gunakan tab 'Cari Berdasarkan Kode Tagihan' dengan kode 986248962486438."
    },
    {
      q: "Bagaimana cara kerja deteksi otomatis provider pada menu Pulsa?",
      a: "Saat Anda mengetik nomor HP (diawali 08, panjang 10–13 digit), sistem mencocokkan 4 digit awal (prefix) seperti 0812 (Telkomsel), 0818 (XL), 0856 (Indosat), 0896 (Tri), 0881 (Smartfren), atau 0838 (Axis) dan langsung memilihkan provider yang sesuai."
    },
    {
      q: "Metode pembayaran apa saja yang didukung?",
      a: "BayarKita menyediakan 3 metode pembayaran utama yang diwajibkan: Virtual Account (BCA, BNI, Mandiri, BRI), QRIS (dengan kode QR & timer hitung mundur 5 menit), dan Bayar di Teller/Kasir (dengan kode bayar & daftar lokasi gerai), plus opsi bayar instan via Saldo BayarKita."
    },
    {
      q: "Bisakah saya mencetak atau menyimpan struk pembayaran?",
      a: "Ya! Setiap transaksi sukses akan menampilkan modal Bukti Pembayaran (Struk). Anda dapat mengklik tombol 'Cetak Struk' (memakai dialog cetak browser dengan tata letak khusus kertas struk) atau 'Unduh PDF'. Anda juga bisa membuka ulang struk dari halaman Riwayat Transaksi."
    }
  ]
};
