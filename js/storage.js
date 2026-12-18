/**
 * js/storage.js
 * Pengelolaan state aplikasi & persistensi LocalStorage untuk BayarKita.
 */

const BayarKitaStorage = (() => {
  const STORAGE_KEY = "bayarkita_app_state_v1";

  function getDefaultState() {
    return {
      theme: "light",
      balance: 5000000,
      user: {
        name: "Hefri Tio Olivian",
        email: "hefri.mahasiswa@kampus.ac.id",
        nim: "202310001001",
        accountId: "BK-2026-0891",
        isLoggedIn: true
      },
      paidBills: {},
      paidSppIds: [],
      transactions: [
        {
          id: "TRX-20261217-8412",
          timestamp: "2026-12-17T10:15:00+07:00",
          category: "pln",
          categoryLabel: "Listrik PLN",
          title: "Tagihan Listrik PLN — Des 2026",
          customerName: "Budi Santoso (Contoh Riwayat)",
          targetNumber: "530012345600",
          method: "qris",
          methodLabel: "QRIS",
          subtotal: 185000,
          adminFee: 2500,
          discount: 0,
          total: 187500,
          status: "Sukses",
          meta: {
            periode: "Desember 2026",
            daya: "R1M / 900 VA"
          }
        },
        {
          id: "TRX-20261218-1029",
          timestamp: "2026-12-18T08:40:00+07:00",
          category: "pulsa",
          categoryLabel: "Pulsa & Data",
          title: "Pulsa Telkomsel Rp 50.000",
          customerName: "Telkomsel",
          targetNumber: "081234567890",
          method: "va",
          methodLabel: "Virtual Account (BCA)",
          subtotal: 51000,
          adminFee: 0,
          discount: 3000,
          total: 48000,
          status: "Sukses",
          meta: {
            provider: "Telkomsel",
            produk: "Pulsa Rp 50.000",
            promoCode: "PULSA3K"
          }
        }
      ]
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const initial = getDefaultState();
        saveState(initial);
        return initial;
      }
      const parsed = JSON.parse(raw);
      return {
        ...getDefaultState(),
        ...parsed,
        user: { ...getDefaultState().user, ...(parsed.user || {}) },
        paidBills: parsed.paidBills || {},
        paidSppIds: Array.isArray(parsed.paidSppIds) ? parsed.paidSppIds : [],
        transactions: Array.isArray(parsed.transactions) ? parsed.transactions : []
      };
    } catch (err) {
      console.warn("Gagal membaca LocalStorage, menggunakan state default:", err);
      return getDefaultState();
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error("Gagal menyimpan ke LocalStorage:", err);
    }
  }

  function resetAll() {
    const fresh = getDefaultState();
    saveState(fresh);
    return fresh;
  }

  return {
    loadState,
    saveState,
    resetAll,
    getDefaultState
  };
})();
