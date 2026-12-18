/**
 * js/app.js
 * Controller utama SPA BayarKita: navigasi view, validasi real-time,
 * simulasi cek tagihan, cicilan SPP, isi pulsa & paket data,
 * metode pembayaran (VA, QRIS + countdown 5 menit, Teller, Saldo),
 * struk/PDF, riwayat transaksi + grafik pengeluaran, dan profil pengguna.
 */

(() => {
  const {
    formatRupiah,
    formatDateTime,
    escapeHTML,
    validateBillId,
    validateNim,
    validatePhone,
    detectProviderByPhone,
    generateTransactionId,
    generateVaNumber,
    generateTellerCode,
    renderQRCode,
    showToast,
    copyToClipboard,
    downloadReceiptPdf
  } = BayarKitaUtils;

  // State aplikasi utama (dimuat dari LocalStorage)
  let appState = BayarKitaStorage.loadState();

  // State UI sementara (tidak perlu disimpan di LocalStorage)
  const uiState = {
    currentView: "dashboard",
    balanceVisible: true,
    promoIndex: 0,
    billCategory: "pln",
    currentBillResult: null,
    sppMode: "nim",
    currentSppStudent: null,
    selectedSppIds: new Set(),
    currentSppCodeItem: null,
    topup: {
      phone: "",
      providerId: "telkomsel",
      type: "pulsa",
      nominal: 50000,
      price: 51000,
      customNominal: "",
      packageId: null
    },
    checkout: null,
    qrisTimerId: null,
    qrisSecondsLeft: 300,
    selectedReceiptTx: null,
    expenseChartInstance: null,
    confirmCallback: null
  };

  // ==================== INISIALISASI ====================
  document.addEventListener("DOMContentLoaded", () => {
    applyTheme(appState.theme);
    bindGlobalEvents();
    renderHeaderProfile();
    renderDashboard();
    setupBillsView();
    setupSppView();
    setupTopupView();
    renderHistoryView();
    renderHelpView();
  });

  // ==================== THEME & MODALS ====================
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme === "dark" ? "dark" : "light");
    appState.theme = theme === "dark" ? "dark" : "light";
    BayarKitaStorage.saveState(appState);
    if (uiState.currentView === "history") {
      renderHistoryChart();
    }
  }

  function openModal(modalId) {
    const el = document.getElementById(modalId);
    if (!el) return;
    el.hidden = false;
    document.body.style.overflow = "hidden";
    const closeBtn = el.querySelector("[data-close-modal]");
    if (closeBtn) closeBtn.focus();
  }

  function closeModal(modalId) {
    const el = document.getElementById(modalId);
    if (!el) return;
    el.hidden = true;
    if (modalId === "payment-modal") {
      stopQrisTimer();
    }
    const anyOpen = document.querySelectorAll(".modal-backdrop:not([hidden])").length > 0;
    if (!anyOpen) {
      document.body.style.overflow = "";
    }
  }

  function showLoading(text = "Memproses pembayaran...") {
    const overlay = document.getElementById("loading-overlay");
    const label = document.getElementById("loading-text");
    if (label) label.textContent = text;
    if (overlay) overlay.hidden = false;
  }

  function hideLoading() {
    const overlay = document.getElementById("loading-overlay");
    if (overlay) overlay.hidden = true;
  }

  function showConfirm(message, onConfirm) {
    const msgEl = document.getElementById("confirm-modal-message");
    if (msgEl) msgEl.textContent = message;
    uiState.confirmCallback = onConfirm;
    openModal("confirm-modal");
  }

  // ==================== NAVIGASI SPA ====================
  function navigateTo(viewName, options = {}) {
    const views = document.querySelectorAll(".spa-view");
    const targetView = document.getElementById(`view-${viewName}`);
    if (!targetView) return;

    views.forEach((v) => {
      v.hidden = v.id !== `view-${viewName}`;
      v.classList.toggle("active", v.id === `view-${viewName}`);
    });

    document.querySelectorAll("[data-view]").forEach((btn) => {
      const isMatch = btn.getAttribute("data-view") === viewName;
      btn.classList.toggle("active", isMatch);
      if (isMatch) {
        btn.setAttribute("aria-current", "page");
      } else {
        btn.removeAttribute("aria-current");
      }
    });

    uiState.currentView = viewName;

    if (viewName === "dashboard") renderDashboard();
    if (viewName === "bills" && options.billCat) {
      switchBillCategory(options.billCat);
    }
    if (viewName === "history") renderHistoryView();

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function bindGlobalEvents() {
    // Navigasi desktop & mobile
    document.querySelectorAll("[data-view]").forEach((btn) => {
      btn.addEventListener("click", () => navigateTo(btn.getAttribute("data-view")));
    });

    // Tombol brand -> Beranda
    document.getElementById("brand-home-btn")?.addEventListener("click", () => navigateTo("dashboard"));

    // Shortcut navigasi (`data-goto`)
    document.body.addEventListener("click", (e) => {
      const gotoBtn = e.target.closest("[data-goto]");
      if (gotoBtn) {
        const dest = gotoBtn.getAttribute("data-goto");
        const billCat = gotoBtn.getAttribute("data-bill-cat");
        navigateTo(dest, { billCat });
      }
      const closeTarget = e.target.closest("[data-close-modal]");
      if (closeTarget) {
        closeModal(closeTarget.getAttribute("data-close-modal"));
      }
    });

    // Klik backdrop untuk tutup modal
    document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) {
          closeModal(backdrop.id);
        }
      });
    });

    // Keyboard Escape menutup modal aktif
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        document.querySelectorAll(".modal-backdrop:not([hidden])").forEach((m) => closeModal(m.id));
      }
    });

    // Toggle Dark/Light mode
    document.getElementById("theme-toggle-btn")?.addEventListener("click", () => {
      const next = appState.theme === "dark" ? "light" : "dark";
      applyTheme(next);
      showToast(`Mode ${next === "dark" ? "Gelap" : "Terang"} diaktifkan`, "info", 2000);
    });

    // Tombol Profil & Isi Saldo
    document.getElementById("profile-btn")?.addEventListener("click", openProfileModal);
    document.getElementById("open-topup-saldo-btn")?.addEventListener("click", () => openProfileModal("topup"));

    // Toggle tampil/sembunyikan saldo
    document.getElementById("toggle-balance-btn")?.addEventListener("click", () => {
      uiState.balanceVisible = !uiState.balanceVisible;
      renderBalanceText();
    });

    // Confirm modal OK
    document.getElementById("confirm-modal-ok")?.addEventListener("click", () => {
      closeModal("confirm-modal");
      if (typeof uiState.confirmCallback === "function") {
        uiState.confirmCallback();
        uiState.confirmCallback = null;
      }
    });

    // Receipt print & PDF buttons
    document.getElementById("print-receipt-btn")?.addEventListener("click", () => {
      window.print();
    });
    document.getElementById("download-pdf-btn")?.addEventListener("click", () => {
      if (uiState.selectedReceiptTx) {
        downloadReceiptPdf(uiState.selectedReceiptTx);
      }
    });
  }

  // ==================== HEADER & PROFIL PENGGUNA ====================
  function renderHeaderProfile() {
    const { user } = appState;
    const avatarEl = document.getElementById("header-avatar");
    const nameEl = document.getElementById("header-user-name");
    const statusEl = document.getElementById("header-user-status");

    if (!user.isLoggedIn) {
      if (avatarEl) avatarEl.textContent = "?";
      if (nameEl) nameEl.textContent = "Masuk / Akun";
      if (statusEl) {
        statusEl.textContent = "Mode Tamu";
        statusEl.style.color = "var(--warning)";
      }
    } else {
      const initials = user.name
        .split(" ")
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() || "")
        .join("");
      if (avatarEl) avatarEl.textContent = initials || "BK";
      if (nameEl) nameEl.textContent = user.name;
      if (statusEl) {
        statusEl.textContent = "Terverifikasi";
        statusEl.style.color = "var(--success)";
      }
    }
  }

  function openProfileModal(focusSection = "profile") {
    const body = document.getElementById("profile-modal-body");
    if (!body) return;

    const { user, balance } = appState;
    body.innerHTML = `
      <div class="bill-summary-box">
        <div class="detail-row">
          <span class="detail-label">Status Akun</span>
          <span class="detail-val">
            <span class="badge ${user.isLoggedIn ? "badge-emerald" : "badge-accent"}">
              ${user.isLoggedIn ? "Masuk (Simulasi)" : "Tamu / Logged Out"}
            </span>
          </span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Saldo BayarKita</span>
          <span class="detail-val mono-input">${formatRupiah(balance)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">ID Akun</span>
          <span class="detail-val mono-input">${escapeHTML(user.accountId)}</span>
        </div>
      </div>

      <h3 style="font-size:0.96rem;margin-bottom:8px;">Isi Ulang Saldo Simulasi</h3>
      <div class="chips-wrap mb-3">
        <button type="button" class="btn btn-outline btn-sm" data-add-saldo="100000">+ Rp 100.000</button>
        <button type="button" class="btn btn-outline btn-sm" data-add-saldo="500000">+ Rp 500.000</button>
        <button type="button" class="btn btn-outline btn-sm" data-add-saldo="1000000">+ Rp 1.000.000</button>
      </div>
      <div class="promo-apply-row">
        <input type="number" id="custom-saldo-input" class="form-input mono-input" min="10000" step="10000" placeholder="Nominal isi saldo (min Rp 10.000)" />
        <button type="button" id="custom-saldo-btn" class="btn btn-primary">Tambah</button>
      </div>

      <hr class="divider" />

      <form id="profile-edit-form">
        <h3 style="font-size:0.96rem;margin-bottom:10px;">Pengaturan Profil Demo</h3>
        <div class="form-group">
          <label for="prof-name" class="form-label">Nama Lengkap</label>
          <input type="text" id="prof-name" class="form-input" value="${escapeHTML(user.name)}" required />
        </div>
        <div class="form-group">
          <label for="prof-email" class="form-label">Email</label>
          <input type="email" id="prof-email" class="form-input" value="${escapeHTML(user.email)}" required />
        </div>
        <div class="form-group">
          <label for="prof-nim" class="form-label">NIM Default (12 Digit)</label>
          <input type="text" id="prof-nim" class="form-input mono-input" maxlength="12" value="${escapeHTML(user.nim)}" />
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:space-between;">
          <button type="submit" class="btn btn-primary">Simpan Profil</button>
          <button type="button" id="toggle-fake-auth-btn" class="btn btn-outline">
            ${user.isLoggedIn ? "Keluar (Fake Logout)" : "Masuk Kembali (Fake Login)"}
          </button>
        </div>
      </form>
    `;

    body.querySelectorAll("[data-add-saldo]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const amt = Number(btn.getAttribute("data-add-saldo"));
        topUpSimulatedSaldo(amt);
      });
    });

    body.querySelector("#custom-saldo-btn")?.addEventListener("click", () => {
      const val = Number(document.getElementById("custom-saldo-input")?.value || 0);
      if (val < 10000) {
        showToast("Minimal isi saldo simulasi adalah Rp 10.000", "error");
        return;
      }
      topUpSimulatedSaldo(val);
    });

    body.querySelector("#profile-edit-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("prof-name").value.trim();
      const email = document.getElementById("prof-email").value.trim();
      const nim = document.getElementById("prof-nim").value.trim();
      if (!name || !email) {
        showToast("Nama dan email wajib diisi.", "error");
        return;
      }
      appState.user.name = name;
      appState.user.email = email;
      appState.user.nim = nim;
      appState.user.isLoggedIn = true;
      BayarKitaStorage.saveState(appState);
      renderHeaderProfile();
      renderDashboard();
      showToast("Profil pengguna berhasil diperbarui.", "success");
      closeModal("profile-modal");
    });

    body.querySelector("#toggle-fake-auth-btn")?.addEventListener("click", () => {
      appState.user.isLoggedIn = !appState.user.isLoggedIn;
      BayarKitaStorage.saveState(appState);
      renderHeaderProfile();
      renderDashboard();
      showToast(
        appState.user.isLoggedIn ? "Berhasil masuk sebagai pengguna simulasi." : "Anda beralih ke mode tamu.",
        "info"
      );
      closeModal("profile-modal");
    });

    openModal("profile-modal");
    if (focusSection === "topup") {
      document.getElementById("custom-saldo-input")?.focus();
    }
  }

  function topUpSimulatedSaldo(amount) {
    appState.balance += amount;
    const tx = {
      id: generateTransactionId(),
      timestamp: new Date().toISOString(),
      category: "topup_saldo",
      categoryLabel: "Isi Saldo",
      title: "Isi Saldo BayarKita (Simulasi)",
      customerName: appState.user.name,
      targetNumber: appState.user.accountId,
      method: "va",
      methodLabel: "Top-Up Simulasi",
      subtotal: amount,
      adminFee: 0,
      discount: 0,
      total: amount,
      status: "Sukses",
      meta: { keterangan: "Penambahan saldo simulasi" }
    };
    appState.transactions.unshift(tx);
    BayarKitaStorage.saveState(appState);
    renderDashboard();
    if (uiState.currentView === "history") renderHistoryView();
    showToast(`Saldo bertambah ${formatRupiah(amount)}!`, "success");
    openProfileModal();
  }

  // ==================== DASHBOARD / BERANDA ====================
  function renderBalanceText() {
    const el = document.getElementById("dash-heading");
    if (!el) return;
    el.textContent = uiState.balanceVisible ? formatRupiah(appState.balance) : "Rp ••••••••";
  }

  function renderDashboard() {
    renderBalanceText();

    const sub = document.getElementById("wallet-account-subtitle");
    if (sub) {
      sub.textContent = `${appState.user.isLoggedIn ? appState.user.name : "Mode Tamu"} • ID: ${appState.user.accountId}`;
    }

    const spentTotal = appState.transactions
      .filter((t) => t.category !== "topup_saldo")
      .reduce((acc, t) => acc + t.total, 0);

    document.getElementById("dash-tx-count").textContent = String(appState.transactions.length);
    document.getElementById("dash-total-spent").textContent = formatRupiah(spentTotal);

    // Hitung sisa tagihan SPP dari NIM default user
    const student = BAYARKITA_DATA.sppStudents[appState.user.nim];
    const sppStatEl = document.getElementById("dash-spp-pending");
    if (sppStatEl) {
      if (student) {
        const unpaidCount = student.installments.filter(
          (item) => item.status !== "paid" && !appState.paidSppIds.includes(item.id)
        ).length;
        sppStatEl.textContent = unpaidCount > 0 ? `${unpaidCount} Cicilan` : "Lunas Semua";
      } else {
        sppStatEl.textContent = "Cek NIM";
      }
    }

    renderPromoBanner();
    renderRecentTransactions();
    renderDemoSamplesGuide();
  }

  function renderPromoBanner() {
    const dotsEl = document.getElementById("promo-dots");
    const contentEl = document.getElementById("promo-banner-content");
    if (!dotsEl || !contentEl) return;

    const promos = BAYARKITA_DATA.promos;
    const current = promos[uiState.promoIndex] || promos[0];

    dotsEl.innerHTML = promos
      .map(
        (p, idx) =>
          `<button type="button" class="promo-dot ${idx === uiState.promoIndex ? "active" : ""}" data-promo-idx="${idx}" aria-label="Promo ${idx + 1}"></button>`
      )
      .join("");

    dotsEl.querySelectorAll("[data-promo-idx]").forEach((dot) => {
      dot.addEventListener("click", () => {
        uiState.promoIndex = Number(dot.getAttribute("data-promo-idx"));
        renderPromoBanner();
      });
    });

    contentEl.innerHTML = `
      <h3>${escapeHTML(current.title)}</h3>
      <p>${escapeHTML(current.desc)}</p>
      <div class="promo-code-box">
        <span class="promo-code-text">${escapeHTML(current.code)}</span>
        <button type="button" class="btn btn-primary btn-sm" id="copy-promo-btn">Salin Kode</button>
      </div>
    `;

    contentEl.querySelector("#copy-promo-btn")?.addEventListener("click", () => {
      copyToClipboard(current.code, "Kode promo");
    });
  }

  function renderRecentTransactions() {
    const listEl = document.getElementById("dash-recent-list");
    if (!listEl) return;

    const latest = appState.transactions.slice(0, 4);
    if (!latest.length) {
      listEl.innerHTML = `<p class="card-subtitle">Belum ada transaksi tercatat.</p>`;
      return;
    }

    const icons = {
      pln: "⚡",
      pdam: "💧",
      internet: "🌐",
      seminar: "🎟️",
      spp: "🎓",
      pulsa: "📱",
      topup_saldo: "💰"
    };

    listEl.innerHTML = latest
      .map(
        (tx) => `
        <div class="recent-tx-item">
          <div class="recent-tx-left">
            <span class="recent-tx-icon" aria-hidden="true">${icons[tx.category] || "🧾"}</span>
            <div style="min-width:0;">
              <div class="recent-tx-title">${escapeHTML(tx.title)}</div>
              <div class="recent-tx-meta">${escapeHTML(tx.targetNumber)} • ${escapeHTML(tx.methodLabel)}</div>
            </div>
          </div>
          <div class="recent-tx-amount">
            <div>${formatRupiah(tx.total)}</div>
            <button type="button" class="btn btn-text btn-sm" data-open-receipt="${escapeHTML(tx.id)}" style="padding:0;font-size:0.74rem;">Struk</button>
          </div>
        </div>
      `
      )
      .join("");

    listEl.querySelectorAll("[data-open-receipt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tx = appState.transactions.find((t) => t.id === btn.getAttribute("data-open-receipt"));
        if (tx) openReceiptModal(tx);
      });
    });
  }

  function renderDemoSamplesGuide() {
    const container = document.getElementById("demo-samples-list");
    if (!container) return;

    const samples = [
      { label: "PLN Pascabayar", value: "530012345678", action: () => { navigateTo("bills", { billCat: "pln" }); triggerBillSample("530012345678"); } },
      { label: "Air PDAM", value: "1002345678", action: () => { navigateTo("bills", { billCat: "pdam" }); triggerBillSample("1002345678"); } },
      { label: "NIM Kuliah / SPP", value: "202310001001", action: () => { navigateTo("spp"); triggerSppNimSample("202310001001"); } },
      { label: "Kode Tagihan UTS", value: "986248962486438", action: () => { navigateTo("spp"); switchSppMode("code"); triggerSppCodeSample("986248962486438"); } },
      { label: "No. HP Telkomsel", value: "081234567890", action: () => { navigateTo("topup"); triggerTopupPhoneSample("081234567890"); } }
    ];

    container.innerHTML = samples
      .map(
        (s, idx) => `
        <div class="demo-sample-row">
          <div>
            <strong>${escapeHTML(s.label)}</strong>
            <div class="mono-input" style="font-size:0.78rem;color:var(--text-light);">${escapeHTML(s.value)}</div>
          </div>
          <button type="button" class="btn btn-outline btn-sm" data-demo-idx="${idx}">Coba</button>
        </div>
      `
      )
      .join("");

    container.querySelectorAll("[data-demo-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-demo-idx"));
        samples[idx]?.action();
      });
    });
  }

  // ==================== VIEW 2: BAYAR TAGIHAN ====================
  function setupBillsView() {
    document.querySelectorAll("[data-bill-tab]").forEach((tab) => {
      tab.addEventListener("click", () => {
        switchBillCategory(tab.getAttribute("data-bill-tab"));
      });
    });

    const input = document.getElementById("bill-customer-id");
    const clearBtn = document.getElementById("bill-clear-btn");

    input?.addEventListener("input", () => {
      const val = input.value;
      clearBtn.hidden = !val;
      validateBillInputField();
    });

    clearBtn?.addEventListener("click", () => {
      input.value = "";
      clearBtn.hidden = true;
      input.classList.remove("is-valid", "is-invalid");
      document.getElementById("bill-id-error").textContent = "";
      input.focus();
    });

    document.getElementById("bill-lookup-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      handleBillLookup();
    });

    switchBillCategory("pln");
  }

  function switchBillCategory(cat) {
    uiState.billCategory = cat;
    uiState.currentBillResult = null;

    document.querySelectorAll("[data-bill-tab]").forEach((tab) => {
      const active = tab.getAttribute("data-bill-tab") === cat;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
    });

    const meta = BAYARKITA_DATA.billMeta[cat];
    document.getElementById("bill-form-title").textContent = meta.title;
    document.getElementById("bill-form-subtitle").textContent = meta.subtitle;
    document.getElementById("bill-id-label").textContent = meta.label;
    document.getElementById("bill-id-hint").textContent = meta.hint;

    const input = document.getElementById("bill-customer-id");
    input.value = "";
    input.placeholder = meta.placeholder;
    input.classList.remove("is-valid", "is-invalid");
    document.getElementById("bill-id-error").textContent = "";
    document.getElementById("bill-clear-btn").hidden = true;

    // Render contoh ID pelanggan
    const chipsWrap = document.getElementById("bill-sample-chips");
    const ids = Object.keys(BAYARKITA_DATA.bills[cat] || {});
    chipsWrap.innerHTML = ids
      .map((id) => `<button type="button" class="sample-chip" data-sample-bill="${escapeHTML(id)}">${escapeHTML(id)}</button>`)
      .join("");

    chipsWrap.querySelectorAll("[data-sample-bill]").forEach((chip) => {
      chip.addEventListener("click", () => {
        triggerBillSample(chip.getAttribute("data-sample-bill"));
      });
    });

    // Reset panel hasil
    document.getElementById("bill-empty-state").hidden = false;
    document.getElementById("bill-detail-content").hidden = true;
  }

  function triggerBillSample(id) {
    const input = document.getElementById("bill-customer-id");
    if (!input) return;
    input.value = id;
    document.getElementById("bill-clear-btn").hidden = false;
    validateBillInputField();
    handleBillLookup();
  }

  function validateBillInputField() {
    const input = document.getElementById("bill-customer-id");
    const errEl = document.getElementById("bill-id-error");
    const meta = BAYARKITA_DATA.billMeta[uiState.billCategory];
    const check = validateBillId(input.value, meta.alphanumeric);

    if (!input.value.trim()) {
      input.classList.remove("is-valid", "is-invalid");
      errEl.textContent = "";
      return check;
    }

    input.classList.toggle("is-valid", check.valid);
    input.classList.toggle("is-invalid", !check.valid);
    errEl.textContent = check.valid ? "" : check.message;
    return check;
  }

  function handleBillLookup() {
    const input = document.getElementById("bill-customer-id");
    const errEl = document.getElementById("bill-id-error");
    const meta = BAYARKITA_DATA.billMeta[uiState.billCategory];
    const check = validateBillId(input.value, meta.alphanumeric);

    if (!check.valid) {
      input.classList.add("is-invalid");
      errEl.textContent = check.message;
      showToast(check.message, "error");
      return;
    }

    const cat = uiState.billCategory;
    const customerId = check.value.toUpperCase();
    const lookupKey = cat === "seminar" ? customerId : check.value;
    const billRecord = BAYARKITA_DATA.bills[cat]?.[lookupKey];

    showLoading("Mengecek tagihan ke server mitra...");
    setTimeout(() => {
      hideLoading();
      if (!billRecord) {
        document.getElementById("bill-empty-state").hidden = false;
        document.getElementById("bill-detail-content").hidden = true;
        errEl.textContent = `Nomor "${lookupKey}" tidak ditemukan pada data simulasi ${cat.toUpperCase()}. Gunakan contoh ID di atas.`;
        input.classList.add("is-invalid");
        showToast("Nomor pelanggan tidak ditemukan.", "error");
        return;
      }

      uiState.currentBillResult = {
        category: cat,
        customerId: lookupKey,
        record: billRecord,
        adminFee: meta.adminFee
      };
      renderBillDetailResult();
    }, 450);
  }

  function renderBillDetailResult() {
    const res = uiState.currentBillResult;
    if (!res) return;

    const emptyEl = document.getElementById("bill-empty-state");
    const detailEl = document.getElementById("bill-detail-content");
    emptyEl.hidden = true;
    detailEl.hidden = false;

    const billKey = `${res.category}:${res.customerId}`;
    const isAlreadyPaid = Boolean(appState.paidBills[billKey]);
    const r = res.record;
    const total = r.amount + r.penalty + res.adminFee;

    const categoryLabels = {
      pln: "Listrik PLN",
      pdam: "Air PDAM",
      internet: "Internet & TV Kabel",
      seminar: "Seminar / Event"
    };

    detailEl.innerHTML = `
      <div class="card-header-row">
        <div>
          <h3 class="card-title">Rincian Tagihan ${escapeHTML(categoryLabels[res.category])}</h3>
          <p class="card-subtitle">ID: <span class="mono-input">${escapeHTML(res.customerId)}</span></p>
        </div>
        <span class="badge ${isAlreadyPaid ? "badge-emerald" : "badge-accent"}">
          ${isAlreadyPaid ? "SUDAH LUNAS" : "BELUM LUNAS"}
        </span>
      </div>

      <div class="bill-summary-box">
        <div class="detail-row">
          <span class="detail-label">Nama Pelanggan</span>
          <span class="detail-val">${escapeHTML(r.name)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Alamat / Keterangan</span>
          <span class="detail-val" style="max-width:60%;">${escapeHTML(r.address)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Periode / Jadwal</span>
          <span class="detail-val">${escapeHTML(r.period)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Tarif / Paket</span>
          <span class="detail-val">${escapeHTML(r.tariff)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Jatuh Tempo</span>
          <span class="detail-val">${escapeHTML(r.dueDate)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Tagihan Pokok</span>
          <span class="detail-val mono-input">${formatRupiah(r.amount)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Denda Keterlambatan</span>
          <span class="detail-val mono-input">${formatRupiah(r.penalty)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Biaya Admin</span>
          <span class="detail-val mono-input">${formatRupiah(res.adminFee)}</span>
        </div>
        <div class="total-highlight-row">
          <span>Total Pembayaran</span>
          <span class="total-highlight-val">${formatRupiah(total)}</span>
        </div>
      </div>

      ${
        isAlreadyPaid
          ? `<div class="pay-instruction-box" style="text-align:center;">
               <p style="margin-bottom:8px;font-weight:700;color:var(--success);">Tagihan ini sudah dibayar lunas.</p>
               <button type="button" class="btn btn-outline btn-sm" id="bill-view-paid-receipt">Lihat Struk Pembayaran</button>
             </div>`
          : `<button type="button" id="bill-proceed-pay-btn" class="btn btn-primary btn-block btn-lg">
               Pilih Metode Pembayaran →
             </button>`
      }
    `;

    if (isAlreadyPaid) {
      detailEl.querySelector("#bill-view-paid-receipt")?.addEventListener("click", () => {
        const txId = appState.paidBills[billKey];
        const tx = appState.transactions.find((t) => t.id === txId);
        if (tx) openReceiptModal(tx);
      });
    } else {
      detailEl.querySelector("#bill-proceed-pay-btn")?.addEventListener("click", () => {
        openPaymentModal({
          category: res.category,
          categoryLabel: categoryLabels[res.category],
          title: `Tagihan ${categoryLabels[res.category]} — ${r.period}`,
          customerName: r.name,
          targetNumber: res.customerId,
          subtotal: r.amount + r.penalty,
          adminFee: res.adminFee,
          meta: {
            periode: r.period,
            tarif: r.tariff,
            denda: r.penalty
          },
          onSuccess: (txId) => {
            appState.paidBills[billKey] = txId;
            BayarKitaStorage.saveState(appState);
            renderBillDetailResult();
          }
        });
      });
    }
  }

  // ==================== VIEW 3: BIAYA KULIAH / SPP ====================
  function setupSppView() {
    document.querySelectorAll("[data-spp-mode]").forEach((tab) => {
      tab.addEventListener("click", () => {
        switchSppMode(tab.getAttribute("data-spp-mode"));
      });
    });

    // NIM sample chips
    const nimChips = document.getElementById("spp-nim-chips");
    nimChips.innerHTML = Object.keys(BAYARKITA_DATA.sppStudents)
      .map((nim) => `<button type="button" class="sample-chip" data-sample-nim="${nim}">${nim}</button>`)
      .join("");
    nimChips.querySelectorAll("[data-sample-nim]").forEach((c) => {
      c.addEventListener("click", () => triggerSppNimSample(c.getAttribute("data-sample-nim")));
    });

    // Kode tagihan sample chips
    const codeChips = document.getElementById("spp-code-chips");
    const sampleCodes = ["986248962486438", "986248962486404", "77412000100104", "55198000310804"];
    codeChips.innerHTML = sampleCodes
      .map((code) => `<button type="button" class="sample-chip" data-sample-code="${code}">${code}</button>`)
      .join("");
    codeChips.querySelectorAll("[data-sample-code]").forEach((c) => {
      c.addEventListener("click", () => triggerSppCodeSample(c.getAttribute("data-sample-code")));
    });

    // Real-time validation NIM
    const nimInput = document.getElementById("spp-nim-input");
    nimInput?.addEventListener("input", () => {
      const check = validateNim(nimInput.value);
      const err = document.getElementById("spp-nim-error");
      if (!nimInput.value.trim()) {
        nimInput.classList.remove("is-valid", "is-invalid");
        err.textContent = "";
        return;
      }
      nimInput.classList.toggle("is-valid", check.valid);
      nimInput.classList.toggle("is-invalid", !check.valid);
      err.textContent = check.valid ? "" : check.message;
    });

    document.getElementById("spp-nim-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      handleSppNimLookup();
    });

    document.getElementById("spp-code-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      handleSppCodeLookup();
    });
  }

  function switchSppMode(mode) {
    uiState.sppMode = mode;
    document.querySelectorAll("[data-spp-mode]").forEach((tab) => {
      const active = tab.getAttribute("data-spp-mode") === mode;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
    });
    document.getElementById("spp-mode-nim").hidden = mode !== "nim";
    document.getElementById("spp-mode-code").hidden = mode !== "code";
  }

  function triggerSppNimSample(nim) {
    const input = document.getElementById("spp-nim-input");
    input.value = nim;
    input.dispatchEvent(new Event("input"));
    handleSppNimLookup();
  }

  function triggerSppCodeSample(code) {
    const input = document.getElementById("spp-code-input");
    input.value = code;
    handleSppCodeLookup();
  }

  function isSppInstallmentPaid(item) {
    return item.status === "paid" || appState.paidSppIds.includes(item.id);
  }

  function handleSppNimLookup() {
    const input = document.getElementById("spp-nim-input");
    const errEl = document.getElementById("spp-nim-error");
    const check = validateNim(input.value);

    if (!check.valid) {
      input.classList.add("is-invalid");
      errEl.textContent = check.message;
      showToast(check.message, "error");
      return;
    }

    const student = BAYARKITA_DATA.sppStudents[check.value];
    showLoading("Mengambil data tagihan akademik mahasiswa...");
    setTimeout(() => {
      hideLoading();
      if (!student) {
        document.getElementById("spp-nim-result").hidden = true;
        errEl.textContent = `NIM ${check.value} tidak ditemukan di database simulasi. Gunakan salah satu contoh NIM di atas.`;
        input.classList.add("is-invalid");
        showToast("NIM tidak ditemukan.", "error");
        return;
      }

      uiState.currentSppStudent = student;
      uiState.selectedSppIds.clear();
      renderSppStudentResult();
    }, 450);
  }

  function renderSppStudentResult() {
    const student = uiState.currentSppStudent;
    const container = document.getElementById("spp-nim-result");
    if (!student || !container) return;

    container.hidden = false;

    const unpaidItems = student.installments.filter((it) => !isSppInstallmentPaid(it));
    const allUnpaidSelected =
      unpaidItems.length > 0 && unpaidItems.every((it) => uiState.selectedSppIds.has(it.id));

    const selectedItems = student.installments.filter((it) => uiState.selectedSppIds.has(it.id));
    const selectedTotal = selectedItems.reduce((sum, it) => sum + it.amount, 0);

    container.innerHTML = `
      <div class="student-banner">
        <div>
          <span class="badge badge-info mb-3" style="margin-bottom:6px;">${escapeHTML(student.faculty)}</span>
          <h2 style="font-size:1.15rem;margin-bottom:2px;">${escapeHTML(student.name)}</h2>
          <p class="card-subtitle">
            NIM: <strong class="mono-input">${escapeHTML(student.nim)}</strong> • ${escapeHTML(student.major)} • ${escapeHTML(student.semester)}
          </p>
        </div>
        <div style="text-align:right;">
          <div style="font-size:0.8rem;color:var(--text-light);">Sisa Tagihan Belum Lunas</div>
          <strong style="font-size:1.15rem;color:var(--primary);" class="mono-input">
            ${formatRupiah(unpaidItems.reduce((s, i) => s + i.amount, 0))}
          </strong>
        </div>
      </div>

      <div class="card">
        <div class="card-header-row">
          <div>
            <h3 class="card-title">Daftar Cicilan Semester (${student.installments.length} Item)</h3>
            <p class="card-subtitle">Centang satu atau beberapa cicilan yang ingin Anda bayar sekaligus</p>
          </div>
          ${
            unpaidItems.length > 0
              ? `<label style="display:inline-flex;align-items:center;gap:8px;cursor:pointer;font-size:0.86rem;font-weight:700;">
                   <input type="checkbox" id="spp-select-all" ${allUnpaidSelected ? "checked" : ""} />
                   Pilih Semua Belum Lunas (${unpaidItems.length})
                 </label>`
              : `<span class="badge badge-emerald">Seluruh Tagihan Lunas 🎉</span>`
          }
        </div>

        <div class="spp-table-wrap">
          <table class="spp-table">
            <thead>
              <tr>
                <th style="width:44px;">Pilih</th>
                <th>No</th>
                <th>Kode Tagihan</th>
                <th>Deskripsi Tagihan</th>
                <th>Jatuh Tempo</th>
                <th>Jumlah</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${student.installments
                .map((item, idx) => {
                  const paid = isSppInstallmentPaid(item);
                  const checked = uiState.selectedSppIds.has(item.id);
                  return `
                    <tr class="${paid ? "spp-row-paid" : ""}">
                      <td>
                        <input
                          type="checkbox"
                          class="spp-item-checkbox"
                          data-spp-id="${escapeHTML(item.id)}"
                          aria-label="Pilih ${escapeHTML(item.desc)}"
                          ${paid ? "disabled" : ""}
                          ${checked ? "checked" : ""}
                        />
                      </td>
                      <td>${idx + 1}</td>
                      <td class="mono-input" style="font-size:0.8rem;">${escapeHTML(item.code)}</td>
                      <td><strong>${escapeHTML(item.desc)}</strong></td>
                      <td>${escapeHTML(item.dueDate)}</td>
                      <td class="mono-input"><strong>${formatRupiah(item.amount)}</strong></td>
                      <td>
                        <span class="badge ${paid ? "badge-emerald" : "badge-danger"}">
                          ${paid ? "Lunas" : "Belum Lunas"}
                        </span>
                      </td>
                    </tr>
                  `;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </div>

      <div class="spp-checkout-bar">
        <div>
          <span style="font-size:0.82rem;color:var(--text-light);display:block;">
            Dipilih: <strong>${selectedItems.length} item</strong> (+ Biaya Admin Rp 2.500)
          </span>
          <strong class="total-highlight-val">
            ${selectedItems.length > 0 ? formatRupiah(selectedTotal + 2500) : "Rp 0"}
          </strong>
        </div>
        <button
          type="button"
          id="spp-pay-selected-btn"
          class="btn btn-primary btn-lg"
          ${selectedItems.length === 0 ? "disabled" : ""}
        >
          Bayar Cicilan Terpilih (${selectedItems.length})
        </button>
      </div>
    `;

    container.querySelector("#spp-select-all")?.addEventListener("change", (e) => {
      if (e.target.checked) {
        unpaidItems.forEach((it) => uiState.selectedSppIds.add(it.id));
      } else {
        uiState.selectedSppIds.clear();
      }
      renderSppStudentResult();
    });

    container.querySelectorAll(".spp-item-checkbox").forEach((cb) => {
      cb.addEventListener("change", () => {
        const id = cb.getAttribute("data-spp-id");
        if (cb.checked) uiState.selectedSppIds.add(id);
        else uiState.selectedSppIds.delete(id);
        renderSppStudentResult();
      });
    });

    container.querySelector("#spp-pay-selected-btn")?.addEventListener("click", () => {
      if (selectedItems.length === 0) return;
      openPaymentModal({
        category: "spp",
        categoryLabel: "Biaya Kuliah / SPP",
        title: `Pembayaran SPP (${selectedItems.length} Cicilan) — ${student.nim}`,
        customerName: `${student.name} (${student.nim})`,
        targetNumber: selectedItems.map((i) => i.code).join(", "),
        subtotal: selectedTotal,
        adminFee: 2500,
        meta: {
          nim: student.nim,
          prodi: student.major,
          items: selectedItems.map((i) => i.desc)
        },
        onSuccess: () => {
          selectedItems.forEach((i) => {
            if (!appState.paidSppIds.includes(i.id)) {
              appState.paidSppIds.push(i.id);
            }
          });
          uiState.selectedSppIds.clear();
          BayarKitaStorage.saveState(appState);
          renderSppStudentResult();
        }
      });
    });
  }

  function handleSppCodeLookup() {
    const input = document.getElementById("spp-code-input");
    const errEl = document.getElementById("spp-code-error");
    const code = (input.value || "").trim();

    if (!/^\d{10,20}$/.test(code)) {
      input.classList.add("is-invalid");
      errEl.textContent = "Masukkan Kode Tagihan berupa 10–20 digit angka (contoh: 986248962486438).";
      return;
    }

    input.classList.remove("is-invalid");
    errEl.textContent = "";

    let found = null;
    for (const student of Object.values(BAYARKITA_DATA.sppStudents)) {
      const match = student.installments.find((it) => it.code === code);
      if (match) {
        found = { student, item: match };
        break;
      }
    }

    showLoading("Mencari detail kode tagihan...");
    setTimeout(() => {
      hideLoading();
      const resultEl = document.getElementById("spp-code-result");
      if (!found) {
        resultEl.hidden = true;
        errEl.textContent = `Kode Tagihan ${code} tidak ditemukan. Coba gunakan 986248962486438.`;
        showToast("Kode tagihan tidak ditemukan.", "error");
        return;
      }

      uiState.currentSppCodeItem = found;
      renderSppCodeResult();
    }, 400);
  }

  function renderSppCodeResult() {
    const found = uiState.currentSppCodeItem;
    const resultEl = document.getElementById("spp-code-result");
    if (!found || !resultEl) return;

    const { student, item } = found;
    const paid = isSppInstallmentPaid(item);
    resultEl.hidden = false;

    resultEl.innerHTML = `
      <div class="card">
        <div class="card-header-row">
          <div>
            <h3 class="card-title">Detail Kode Tagihan Ditemukan</h3>
            <p class="mono-input" style="font-size:0.86rem;color:var(--primary);margin:4px 0 0;">
              ${escapeHTML(item.code)} | ${escapeHTML(item.desc)} | Semester ${escapeHTML(item.semesterCode)} | ${paid ? "Lunas" : "Belum Lunas"}
            </p>
          </div>
          <span class="badge ${paid ? "badge-emerald" : "badge-danger"}">
            ${paid ? "Lunas" : "Belum Lunas"}
          </span>
        </div>

        <div class="bill-summary-box">
          <div class="detail-row">
            <span class="detail-label">Nomor / Kode Tagihan</span>
            <span class="detail-val mono-input">${escapeHTML(item.code)}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Mahasiswa</span>
            <span class="detail-val">${escapeHTML(student.name)} (${escapeHTML(student.nim)})</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Deskripsi Tagihan</span>
            <span class="detail-val">${escapeHTML(item.desc)}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Kode Semester</span>
            <span class="detail-val">${escapeHTML(item.semesterCode)}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Jatuh Tempo</span>
            <span class="detail-val">${escapeHTML(item.dueDate)}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Nominal Tagihan</span>
            <span class="detail-val mono-input">${formatRupiah(item.amount)}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Biaya Admin</span>
            <span class="detail-val mono-input">${formatRupiah(2500)}</span>
          </div>
          <div class="total-highlight-row">
            <span>Total Bayar</span>
            <span class="total-highlight-val">${formatRupiah(item.amount + 2500)}</span>
          </div>
        </div>

        ${
          paid
            ? `<p style="text-align:center;color:var(--success);font-weight:700;margin:0;">Tagihan dengan kode ini sudah berstatus Lunas.</p>`
            : `<button type="button" id="spp-pay-single-code-btn" class="btn btn-primary btn-block btn-lg">
                 Bayar Tagihan Ini →
               </button>`
        }
      </div>
    `;

    resultEl.querySelector("#spp-pay-single-code-btn")?.addEventListener("click", () => {
      openPaymentModal({
        category: "spp",
        categoryLabel: "Biaya Kuliah / SPP",
        title: `${item.desc} (${item.code})`,
        customerName: `${student.name} (${student.nim})`,
        targetNumber: item.code,
        subtotal: item.amount,
        adminFee: 2500,
        meta: {
          nim: student.nim,
          semester: item.semesterCode
        },
        onSuccess: () => {
          if (!appState.paidSppIds.includes(item.id)) {
            appState.paidSppIds.push(item.id);
          }
          BayarKitaStorage.saveState(appState);
          renderSppCodeResult();
          if (uiState.currentSppStudent?.nim === student.nim) {
            renderSppStudentResult();
          }
        }
      });
    });
  }

  // ==================== VIEW 4: ISI PULSA & PAKET DATA ====================
  function setupTopupView() {
    const phoneInput = document.getElementById("topup-phone");
    const customInput = document.getElementById("pulsa-custom-input");

    // Sample phone chips
    const phoneChips = document.getElementById("topup-phone-chips");
    phoneChips.innerHTML = BAYARKITA_DATA.providers
      .map(
        (p) =>
          `<button type="button" class="sample-chip" data-sample-phone="${p.samplePhone}">${p.short}: ${p.samplePhone}</button>`
      )
      .join("");
    phoneChips.querySelectorAll("[data-sample-phone]").forEach((c) => {
      c.addEventListener("click", () => triggerTopupPhoneSample(c.getAttribute("data-sample-phone")));
    });

    phoneInput?.addEventListener("input", () => {
      const val = phoneInput.value.replace(/\D/g, "");
      if (phoneInput.value !== val) phoneInput.value = val;
      uiState.topup.phone = val;

      const detected = detectProviderByPhone(val);
      const pill = document.getElementById("detected-provider-pill");
      if (detected) {
        uiState.topup.providerId = detected.id;
        pill.hidden = false;
        pill.textContent = detected.name;
        pill.style.backgroundColor = detected.color;
        renderProviderGrid();
        if (uiState.topup.type === "data") renderDataPackages();
      } else {
        pill.hidden = true;
      }

      validateTopupPhoneField();
      renderTopupPreview();
    });

    // Switch Pulsa vs Paket Data
    document.querySelectorAll("[data-topup-type]").forEach((tab) => {
      tab.addEventListener("click", () => {
        const type = tab.getAttribute("data-topup-type");
        uiState.topup.type = type;
        document.querySelectorAll("[data-topup-type]").forEach((t) => {
          const active = t.getAttribute("data-topup-type") === type;
          t.classList.toggle("active", active);
          t.setAttribute("aria-selected", active ? "true" : "false");
        });
        document.getElementById("topup-pulsa-panel").hidden = type !== "pulsa";
        document.getElementById("topup-data-panel").hidden = type !== "data";

        if (type === "data") {
          renderDataPackages();
        }
        renderTopupPreview();
      });
    });

    // Custom nominal input
    customInput?.addEventListener("input", () => {
      const raw = customInput.value.trim();
      const errEl = document.getElementById("pulsa-custom-error");
      if (!raw) {
        errEl.textContent = "";
        uiState.topup.customNominal = "";
        renderTopupPreview();
        return;
      }
      const num = Number(raw);
      if (num < 5000 || num > 1000000) {
        errEl.textContent = "Nominal custom harus antara Rp 5.000 hingga Rp 1.000.000.";
      } else {
        errEl.textContent = "";
        uiState.topup.customNominal = num;
        uiState.topup.nominal = num;
        uiState.topup.price = num + 1500;
        renderPulsaNominalGrid();
        renderTopupPreview();
      }
    });

    renderProviderGrid();
    renderPulsaNominalGrid();
    renderDataPackages();
    renderTopupPreview();
  }

  function triggerTopupPhoneSample(phone) {
    const input = document.getElementById("topup-phone");
    input.value = phone;
    input.dispatchEvent(new Event("input"));
  }

  function validateTopupPhoneField() {
    const input = document.getElementById("topup-phone");
    const errEl = document.getElementById("topup-phone-error");
    const check = validatePhone(input.value);

    if (!input.value) {
      input.classList.remove("is-valid", "is-invalid");
      errEl.textContent = "";
      return check;
    }

    input.classList.toggle("is-valid", check.valid);
    input.classList.toggle("is-invalid", !check.valid);
    errEl.textContent = check.valid ? "" : check.message;
    return check;
  }

  function renderProviderGrid() {
    const grid = document.getElementById("provider-grid");
    if (!grid) return;

    grid.innerHTML = BAYARKITA_DATA.providers
      .map((p) => {
        const selected = uiState.topup.providerId === p.id;
        return `
          <button
            type="button"
            class="provider-card ${selected ? "selected" : ""}"
            role="radio"
            aria-checked="${selected ? "true" : "false"}"
            data-provider-id="${p.id}"
          >
            <span class="provider-badge" style="background:${p.color};">${escapeHTML(p.short)}</span>
            <span class="provider-name">${escapeHTML(p.name)}</span>
          </button>
        `;
      })
      .join("");

    grid.querySelectorAll("[data-provider-id]").forEach((card) => {
      card.addEventListener("click", () => {
        uiState.topup.providerId = card.getAttribute("data-provider-id");
        uiState.topup.packageId = null;
        renderProviderGrid();
        if (uiState.topup.type === "data") renderDataPackages();
        renderTopupPreview();
      });
    });
  }

  function renderPulsaNominalGrid() {
    const grid = document.getElementById("pulsa-nominal-grid");
    if (!grid) return;

    grid.innerHTML = BAYARKITA_DATA.pulsaNominals
      .map((n) => {
        const selected = !uiState.topup.customNominal && uiState.topup.nominal === n.nominal;
        return `
          <button type="button" class="nominal-btn ${selected ? "selected" : ""}" data-nominal="${n.nominal}" data-price="${n.price}">
            <span class="nominal-amount">${formatRupiah(n.nominal)}</span>
            <span class="nominal-price">Harga ${formatRupiah(n.price)}</span>
          </button>
        `;
      })
      .join("");

    grid.querySelectorAll("[data-nominal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        uiState.topup.customNominal = "";
        document.getElementById("pulsa-custom-input").value = "";
        document.getElementById("pulsa-custom-error").textContent = "";
        uiState.topup.nominal = Number(btn.getAttribute("data-nominal"));
        uiState.topup.price = Number(btn.getAttribute("data-price"));
        renderPulsaNominalGrid();
        renderTopupPreview();
      });
    });
  }

  function renderDataPackages() {
    const listEl = document.getElementById("data-package-list");
    if (!listEl) return;

    const provider = BAYARKITA_DATA.providers.find((p) => p.id === uiState.topup.providerId) || BAYARKITA_DATA.providers[0];
    if (!uiState.topup.packageId || !provider.dataPackages.some((pkg) => pkg.id === uiState.topup.packageId)) {
      uiState.topup.packageId = provider.dataPackages[0].id;
    }

    listEl.innerHTML = provider.dataPackages
      .map((pkg) => {
        const selected = uiState.topup.packageId === pkg.id;
        return `
          <button type="button" class="package-item ${selected ? "selected" : ""}" data-pkg-id="${pkg.id}">
            <div>
              <div class="package-title">${escapeHTML(pkg.name)}</div>
              <div class="package-desc">${escapeHTML(pkg.desc)}</div>
            </div>
            <div class="package-price">${formatRupiah(pkg.price)}</div>
          </button>
        `;
      })
      .join("");

    listEl.querySelectorAll("[data-pkg-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        uiState.topup.packageId = btn.getAttribute("data-pkg-id");
        renderDataPackages();
        renderTopupPreview();
      });
    });
  }

  function renderTopupPreview() {
    const panel = document.getElementById("topup-preview-panel");
    if (!panel) return;

    const provider = BAYARKITA_DATA.providers.find((p) => p.id === uiState.topup.providerId) || BAYARKITA_DATA.providers[0];
    const phoneCheck = validatePhone(uiState.topup.phone);

    let productTitle = "";
    let productPrice = 0;

    if (uiState.topup.type === "pulsa") {
      productTitle = `Pulsa ${provider.name} ${formatRupiah(uiState.topup.nominal)}`;
      productPrice = uiState.topup.price;
    } else {
      const pkg = provider.dataPackages.find((p) => p.id === uiState.topup.packageId) || provider.dataPackages[0];
      productTitle = `${pkg.name} (${provider.name})`;
      productPrice = pkg.price;
    }

    panel.innerHTML = `
      <div class="card-header-row">
        <div>
          <h2 class="card-title">Ringkasan Pembelian</h2>
          <p class="card-subtitle">Periksa nomor tujuan dan nominal sebelum melanjutkan</p>
        </div>
        <span class="badge" style="background:${provider.color};color:#fff;">${escapeHTML(provider.name)}</span>
      </div>

      <div class="bill-summary-box">
        <div class="detail-row">
          <span class="detail-label">Nomor Tujuan</span>
          <span class="detail-val mono-input">${uiState.topup.phone ? escapeHTML(uiState.topup.phone) : "Belum diisi"}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Provider</span>
          <span class="detail-val">${escapeHTML(provider.name)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Produk</span>
          <span class="detail-val">${escapeHTML(productTitle)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Harga</span>
          <span class="detail-val mono-input">${formatRupiah(productPrice)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Biaya Layanan</span>
          <span class="detail-val mono-input">Rp 0 (Gratis)</span>
        </div>
        <div class="total-highlight-row">
          <span>Total Bayar</span>
          <span class="total-highlight-val">${formatRupiah(productPrice)}</span>
        </div>
      </div>

      <button type="button" id="topup-proceed-btn" class="btn btn-primary btn-block btn-lg">
        Lanjut ke Pembayaran →
      </button>
      ${
        !phoneCheck.valid
          ? `<p class="form-hint" style="text-align:center;margin-top:8px;">Masukkan nomor HP yang valid (10–13 digit diawali 08) untuk membayar.</p>`
          : ""
      }
    `;

    panel.querySelector("#topup-proceed-btn")?.addEventListener("click", () => {
      const check = validateTopupPhoneField();
      if (!check.valid) {
        document.getElementById("topup-phone").focus();
        showToast(check.message, "error");
        return;
      }

      if (uiState.topup.type === "pulsa" && document.getElementById("pulsa-custom-error").textContent) {
        showToast("Periksa kembali nominal pulsa custom Anda.", "error");
        return;
      }

      openPaymentModal({
        category: "pulsa",
        categoryLabel: "Pulsa & Paket Data",
        title: productTitle,
        customerName: provider.name,
        targetNumber: check.value,
        subtotal: productPrice,
        adminFee: 0,
        meta: {
          provider: provider.name,
          produk: productTitle
        }
      });
    });
  }

  // ==================== CHECKOUT & METODE PEMBAYARAN ====================
  function openPaymentModal(order) {
    uiState.checkout = {
      ...order,
      method: "va",
      vaBank: "BCA",
      vaNumber: generateVaNumber("3901", order.targetNumber),
      tellerCode: generateTellerCode(),
      promoCode: "",
      discount: 0
    };
    uiState.qrisSecondsLeft = 300;
    renderPaymentModalBody();
    openModal("payment-modal");
  }

  function stopQrisTimer() {
    if (uiState.qrisTimerId) {
      clearInterval(uiState.qrisTimerId);
      uiState.qrisTimerId = null;
    }
  }

  function startQrisTimer() {
    stopQrisTimer();
    uiState.qrisTimerId = setInterval(() => {
      if (uiState.qrisSecondsLeft > 0) {
        uiState.qrisSecondsLeft -= 1;
      }
      const timerEl = document.getElementById("qris-countdown-text");
      if (timerEl) {
        const m = String(Math.floor(uiState.qrisSecondsLeft / 60)).padStart(2, "0");
        const s = String(uiState.qrisSecondsLeft % 60).padStart(2, "0");
        timerEl.textContent = `${m}:${s}`;
      }
      if (uiState.qrisSecondsLeft <= 0) {
        stopQrisTimer();
      }
    }, 1000);
  }

  function renderPaymentModalBody() {
    const body = document.getElementById("pay-modal-body");
    const c = uiState.checkout;
    if (!body || !c) return;

    const grossTotal = c.subtotal + c.adminFee;
    const netTotal = Math.max(0, grossTotal - c.discount);

    let methodDetailHtml = "";
    if (c.method === "va") {
      methodDetailHtml = `
        <div class="pay-instruction-box">
          <div class="form-group" style="margin-bottom:10px;">
            <label for="va-bank-select" class="form-label">Pilih Bank Virtual Account</label>
            <select id="va-bank-select" class="form-select">
              ${BAYARKITA_DATA.vaBanks
                .map(
                  (b) =>
                    `<option value="${b.code}" ${c.vaBank === b.code ? "selected" : ""}>${escapeHTML(b.name)}</option>`
                )
                .join("")}
            </select>
          </div>
          <span style="font-size:0.82rem;color:var(--text-light);">Nomor Virtual Account Anda:</span>
          <div class="va-code-box">
            <span class="va-number">${escapeHTML(c.vaNumber)}</span>
            <button type="button" id="copy-va-btn" class="btn btn-outline btn-sm">Salin</button>
          </div>
          <ol class="teller-locations">
            <li>Buka aplikasi Mobile Banking / Internet Banking / ATM ${escapeHTML(c.vaBank)}.</li>
            <li>Pilih menu <strong>Transfer &gt; Virtual Account Billing</strong>.</li>
            <li>Masukkan nomor VA di atas dan pastikan nominal sesuai <strong>${formatRupiah(netTotal)}</strong>.</li>
            <li>Klik <strong>Bayar Sekarang</strong> di bawah untuk mensimulasikan konfirmasi pembayaran.</li>
          </ol>
        </div>
      `;
    } else if (c.method === "qris") {
      const m = String(Math.floor(uiState.qrisSecondsLeft / 60)).padStart(2, "0");
      const s = String(uiState.qrisSecondsLeft % 60).padStart(2, "0");
      methodDetailHtml = `
        <div class="pay-instruction-box qris-container">
          <div class="countdown-pill">⏱ Berlaku dalam <span id="qris-countdown-text">${m}:${s}</span></div>
          <div id="qris-code-box" class="qris-frame"></div>
          <p style="font-size:0.84rem;color:var(--text-muted);margin:0;">
            Pindai kode QRIS di atas menggunakan GoPay, OVO, DANA, ShopeePay, atau Mobile Banking.
            Setelah selesai memindai, tekan <strong>Bayar Sekarang</strong> untuk verifikasi simulasi.
          </p>
        </div>
      `;
    } else if (c.method === "teller") {
      methodDetailHtml = `
        <div class="pay-instruction-box">
          <span style="font-size:0.82rem;color:var(--text-light);">Kode Pembayaran Kasir / Teller:</span>
          <div class="va-code-box">
            <span class="va-number">${escapeHTML(c.tellerCode)}</span>
            <button type="button" id="copy-teller-btn" class="btn btn-outline btn-sm">Salin</button>
          </div>
          <strong style="font-size:0.86rem;">Lokasi Gerai / Kantor Mitra Pembayaran:</strong>
          <ul class="teller-locations">
            ${BAYARKITA_DATA.tellerLocations.map((loc) => `<li>${escapeHTML(loc)}</li>`).join("")}
          </ul>
        </div>
      `;
    } else if (c.method === "saldo") {
      const sufficient = appState.balance >= netTotal;
      methodDetailHtml = `
        <div class="pay-instruction-box">
          <div class="detail-row">
            <span class="detail-label">Saldo BayarKita Saat Ini</span>
            <span class="detail-val mono-input">${formatRupiah(appState.balance)}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">Sisa Saldo Setelah Bayar</span>
            <span class="detail-val mono-input" style="color:${sufficient ? "var(--success)" : "var(--danger)"};">
              ${sufficient ? formatRupiah(appState.balance - netTotal) : "Saldo Tidak Mencukupi"}
            </span>
          </div>
        </div>
      `;
    }

    body.innerHTML = `
      <div class="bill-summary-box">
        <div class="detail-row">
          <span class="detail-label">Tagihan / Produk</span>
          <span class="detail-val">${escapeHTML(c.title)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Nomor / ID Tujuan</span>
          <span class="detail-val mono-input">${escapeHTML(c.targetNumber)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Subtotal + Admin</span>
          <span class="detail-val mono-input">${formatRupiah(grossTotal)}</span>
        </div>
        ${
          c.discount > 0
            ? `<div class="detail-row">
                 <span class="detail-label">Diskon Promo (${escapeHTML(c.promoCode)})</span>
                 <span class="detail-val mono-input" style="color:var(--success);">- ${formatRupiah(c.discount)}</span>
               </div>`
            : ""
        }
        <div class="total-highlight-row">
          <span>Total Pembayaran</span>
          <span class="total-highlight-val">${formatRupiah(netTotal)}</span>
        </div>
      </div>

      <!-- Promo Code -->
      <div class="promo-apply-row">
        <input type="text" id="checkout-promo-input" class="form-input mono-input" placeholder="Punya kode promo? (HEMATBAYAR / MHSJUARA / PULSA3K)" value="${escapeHTML(c.promoCode)}" />
        <button type="button" id="apply-promo-btn" class="btn btn-outline">Pakai</button>
      </div>

      <!-- 3 Metode Wajib + Saldo -->
      <span class="form-label">Pilih Metode Pembayaran</span>
      <div class="payment-methods-grid">
        <button type="button" class="pay-method-card ${c.method === "va" ? "selected" : ""}" data-pay-method="va">
          <span class="pay-method-icon" aria-hidden="true">🏦</span>
          <span>
            <span class="pay-method-title">Virtual Account</span>
            <span class="pay-method-desc">BCA, BNI, Mandiri, BRI</span>
          </span>
        </button>
        <button type="button" class="pay-method-card ${c.method === "qris" ? "selected" : ""}" data-pay-method="qris">
          <span class="pay-method-icon" aria-hidden="true">📱</span>
          <span>
            <span class="pay-method-title">QRIS Instan</span>
            <span class="pay-method-desc">Timer 5 menit • Semua E-Wallet</span>
          </span>
        </button>
        <button type="button" class="pay-method-card ${c.method === "teller" ? "selected" : ""}" data-pay-method="teller">
          <span class="pay-method-icon" aria-hidden="true">🏪</span>
          <span>
            <span class="pay-method-title">Bayar di Teller / Kasir</span>
            <span class="pay-method-desc">Gerai Retail &amp; Loket Mitra</span>
          </span>
        </button>
        <button type="button" class="pay-method-card ${c.method === "saldo" ? "selected" : ""}" data-pay-method="saldo">
          <span class="pay-method-icon" aria-hidden="true">💳</span>
          <span>
            <span class="pay-method-title">Saldo BayarKita</span>
            <span class="pay-method-desc">${formatRupiah(appState.balance)}</span>
          </span>
        </button>
      </div>

      ${methodDetailHtml}

      <button type="button" id="confirm-pay-now-btn" class="btn btn-primary btn-block btn-lg">
        Bayar Sekarang (${formatRupiah(netTotal)})
      </button>
    `;

    // Bind method switches
    body.querySelectorAll("[data-pay-method]").forEach((btn) => {
      btn.addEventListener("click", () => {
        c.method = btn.getAttribute("data-pay-method");
        stopQrisTimer();
        renderPaymentModalBody();
      });
    });

    // Bind VA Bank select & Copy
    body.querySelector("#va-bank-select")?.addEventListener("change", (e) => {
      c.vaBank = e.target.value;
      const bankObj = BAYARKITA_DATA.vaBanks.find((b) => b.code === c.vaBank);
      c.vaNumber = generateVaNumber(bankObj?.prefix || "8800", c.targetNumber);
      renderPaymentModalBody();
    });

    body.querySelector("#copy-va-btn")?.addEventListener("click", () => {
      copyToClipboard(c.vaNumber, "Nomor Virtual Account");
    });

    body.querySelector("#copy-teller-btn")?.addEventListener("click", () => {
      copyToClipboard(c.tellerCode, "Kode Pembayaran");
    });

    // Render QRIS & Start 5-min timer
    if (c.method === "qris") {
      const qrisBox = body.querySelector("#qris-code-box");
      renderQRCode(qrisBox, `BAYARKITA|QRIS|${c.targetNumber}|${netTotal}|${Date.now()}`);
      startQrisTimer();
    }

    // Apply Promo
    body.querySelector("#apply-promo-btn")?.addEventListener("click", () => {
      const code = document.getElementById("checkout-promo-input").value.trim().toUpperCase();
      if (!code) {
        c.promoCode = "";
        c.discount = 0;
        renderPaymentModalBody();
        return;
      }
      const promo = BAYARKITA_DATA.promos.find((p) => p.code === code);
      if (!promo) {
        showToast(`Kode promo "${code}" tidak valid.`, "error");
        return;
      }
      if (grossTotal < promo.minAmount) {
        showToast(`Minimal transaksi untuk kode ${code} adalah ${formatRupiah(promo.minAmount)}.`, "error");
        return;
      }
      c.promoCode = promo.code;
      c.discount = promo.discount;
      showToast(`Kode promo ${promo.code} berhasil diterapkan (-${formatRupiah(promo.discount)})!`, "success");
      renderPaymentModalBody();
    });

    // Execute Payment
    body.querySelector("#confirm-pay-now-btn")?.addEventListener("click", () => {
      if (c.method === "saldo" && appState.balance < netTotal) {
        showToast("Saldo BayarKita tidak mencukupi. Silakan isi saldo atau pilih metode lain.", "error");
        return;
      }
      if (c.method === "qris" && uiState.qrisSecondsLeft <= 0) {
        showToast("Waktu QRIS habis. Silakan pilih ulang QRIS untuk memperbarui kode.", "error");
        return;
      }
      processPaymentSubmission(netTotal);
    });
  }

  function processPaymentSubmission(netTotal) {
    const c = uiState.checkout;
    if (!c) return;

    stopQrisTimer();
    closeModal("payment-modal");
    showLoading("Memproses pembayaran...");

    setTimeout(() => {
      hideLoading();

      const methodLabels = {
        va: `Virtual Account (${c.vaBank})`,
        qris: "QRIS",
        teller: `Teller / Kasir (${c.tellerCode})`,
        saldo: "Saldo BayarKita"
      };

      if (c.method === "saldo") {
        appState.balance -= netTotal;
      }

      const tx = {
        id: generateTransactionId(),
        timestamp: new Date().toISOString(),
        category: c.category,
        categoryLabel: c.categoryLabel,
        title: c.title,
        customerName: c.customerName,
        targetNumber: c.targetNumber,
        method: c.method,
        methodLabel: methodLabels[c.method],
        subtotal: c.subtotal,
        adminFee: c.adminFee,
        discount: c.discount,
        total: netTotal,
        status: "Sukses",
        meta: {
          ...(c.meta || {}),
          promoCode: c.promoCode || undefined,
          vaNumber: c.method === "va" ? c.vaNumber : undefined,
          tellerCode: c.method === "teller" ? c.tellerCode : undefined
        }
      };

      appState.transactions.unshift(tx);
      BayarKitaStorage.saveState(appState);

      if (typeof c.onSuccess === "function") {
        c.onSuccess(tx.id);
      }

      renderDashboard();
      if (uiState.currentView === "history") renderHistoryView();

      showToast(`Pembayaran sukses! (${tx.id})`, "success");
      openReceiptModal(tx);
      uiState.checkout = null;
    }, 1150);
  }

  // ==================== MODAL STRUK / BUKTI PEMBAYARAN ====================
  function openReceiptModal(tx) {
    uiState.selectedReceiptTx = tx;
    const body = document.getElementById("receipt-modal-body");
    if (!body) return;

    body.innerHTML = `
      <div class="receipt-paper">
        <div class="receipt-status-head">
          <div class="receipt-check" aria-hidden="true">✓</div>
          <h3 style="margin:0;font-size:1.08rem;">Pembayaran Berhasil</h3>
          <div class="receipt-total-big">${formatRupiah(tx.total)}</div>
          <span class="badge badge-emerald">${escapeHTML(tx.status)}</span>
        </div>

        <div class="detail-row">
          <span class="detail-label">ID Transaksi</span>
          <span class="detail-val mono-input">${escapeHTML(tx.id)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Waktu Transaksi</span>
          <span class="detail-val">${escapeHTML(formatDateTime(tx.timestamp))}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Kategori Layanan</span>
          <span class="detail-val">${escapeHTML(tx.categoryLabel)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Keterangan</span>
          <span class="detail-val" style="max-width:60%;">${escapeHTML(tx.title)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Pelanggan / Nama</span>
          <span class="detail-val">${escapeHTML(tx.customerName)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Nomor / Referensi</span>
          <span class="detail-val mono-input" style="max-width:60%;word-break:break-all;">${escapeHTML(tx.targetNumber)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Metode Pembayaran</span>
          <span class="detail-val">${escapeHTML(tx.methodLabel)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Subtotal</span>
          <span class="detail-val mono-input">${formatRupiah(tx.subtotal)}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">Biaya Admin</span>
          <span class="detail-val mono-input">${formatRupiah(tx.adminFee)}</span>
        </div>
        ${
          tx.discount > 0
            ? `<div class="detail-row">
                 <span class="detail-label">Diskon Promo</span>
                 <span class="detail-val mono-input" style="color:var(--success);">- ${formatRupiah(tx.discount)}</span>
               </div>`
            : ""
        }
        <div class="total-highlight-row">
          <span>TOTAL DIBAYAR</span>
          <span class="total-highlight-val">${formatRupiah(tx.total)}</span>
        </div>
      </div>
    `;

    openModal("receipt-modal");
  }

  // ==================== VIEW 5: RIWAYAT TRANSAKSI ====================
  function renderHistoryView() {
    const searchEl = document.getElementById("history-search");
    const catEl = document.getElementById("history-cat-filter");
    const methodEl = document.getElementById("history-method-filter");

    // Bind filter listeners sekali saja
    if (!searchEl.dataset.bound) {
      searchEl.dataset.bound = "true";
      searchEl.addEventListener("input", updateHistoryTableAndSummary);
      catEl.addEventListener("change", updateHistoryTableAndSummary);
      methodEl.addEventListener("change", updateHistoryTableAndSummary);

      document.getElementById("export-csv-btn")?.addEventListener("click", exportTransactionsCsv);
      document.getElementById("clear-history-btn")?.addEventListener("click", () => {
        showConfirm("Hapus seluruh riwayat transaksi yang tersimpan di browser ini?", () => {
          appState.transactions = [];
          BayarKitaStorage.saveState(appState);
          updateHistoryTableAndSummary();
          renderDashboard();
          showToast("Riwayat transaksi berhasil dibersihkan.", "info");
        });
      });
    }

    updateHistoryTableAndSummary();
  }

  function updateHistoryTableAndSummary() {
    const q = (document.getElementById("history-search")?.value || "").trim().toLowerCase();
    const cat = document.getElementById("history-cat-filter")?.value || "all";
    const method = document.getElementById("history-method-filter")?.value || "all";

    const filtered = appState.transactions.filter((tx) => {
      const matchCat = cat === "all" || tx.category === cat;
      const matchMethod = method === "all" || tx.method === method;
      const matchQuery =
        !q ||
        tx.id.toLowerCase().includes(q) ||
        tx.title.toLowerCase().includes(q) ||
        tx.customerName.toLowerCase().includes(q) ||
        tx.targetNumber.toLowerCase().includes(q);
      return matchCat && matchMethod && matchQuery;
    });

    // Ringkasan statistik (berdasarkan transaksi pengeluaran)
    const spendList = appState.transactions.filter((t) => t.category !== "topup_saldo");
    const totalSpent = spendList.reduce((acc, t) => acc + t.total, 0);
    document.getElementById("hist-total-count").textContent = String(appState.transactions.length);
    document.getElementById("hist-total-amount").textContent = formatRupiah(totalSpent);

    const catSums = {};
    spendList.forEach((t) => {
      catSums[t.categoryLabel] = (catSums[t.categoryLabel] || 0) + t.total;
    });
    const topCat = Object.entries(catSums).sort((a, b) => b[1] - a[1])[0];
    document.getElementById("hist-top-cat").textContent = topCat ? topCat[0] : "-";

    renderHistoryChart(catSums);

    const tbody = document.getElementById("history-tbody");
    const mobileList = document.getElementById("history-mobile-cards");
    const emptyEl = document.getElementById("history-empty-state");

    if (!filtered.length) {
      tbody.innerHTML = "";
      mobileList.innerHTML = "";
      emptyEl.hidden = false;
      return;
    }

    emptyEl.hidden = true;

    tbody.innerHTML = filtered
      .map(
        (tx) => `
        <tr>
          <td>
            <div class="mono-input" style="font-weight:700;font-size:0.8rem;">${escapeHTML(tx.id)}</div>
            <div style="font-size:0.75rem;color:var(--text-light);">${escapeHTML(formatDateTime(tx.timestamp))}</div>
          </td>
          <td><span class="badge badge-info">${escapeHTML(tx.categoryLabel)}</span></td>
          <td>
            <strong>${escapeHTML(tx.title)}</strong>
            <div style="font-size:0.78rem;color:var(--text-light);">${escapeHTML(tx.customerName)} • <span class="mono-input">${escapeHTML(tx.targetNumber)}</span></div>
          </td>
          <td>${escapeHTML(tx.methodLabel)}</td>
          <td class="mono-input"><strong>${formatRupiah(tx.total)}</strong></td>
          <td><span class="badge badge-emerald">${escapeHTML(tx.status)}</span></td>
          <td>
            <button type="button" class="btn btn-outline btn-sm" data-view-tx="${escapeHTML(tx.id)}">Struk</button>
          </td>
        </tr>
      `
      )
      .join("");

    mobileList.innerHTML = filtered
      .map(
        (tx) => `
        <div class="mobile-tx-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <span class="badge badge-info">${escapeHTML(tx.categoryLabel)}</span>
            <span class="badge badge-emerald">${escapeHTML(tx.status)}</span>
          </div>
          <div style="font-weight:700;font-size:0.92rem;">${escapeHTML(tx.title)}</div>
          <div style="font-size:0.78rem;color:var(--text-light);margin-bottom:8px;">
            ${escapeHTML(tx.targetNumber)} • ${escapeHTML(tx.methodLabel)}<br/>
            ${escapeHTML(formatDateTime(tx.timestamp))}
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong class="mono-input" style="color:var(--primary);">${formatRupiah(tx.total)}</strong>
            <button type="button" class="btn btn-outline btn-sm" data-view-tx="${escapeHTML(tx.id)}">Lihat Struk</button>
          </div>
        </div>
      `
      )
      .join("");

    document.querySelectorAll("[data-view-tx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tx = appState.transactions.find((t) => t.id === btn.getAttribute("data-view-tx"));
        if (tx) openReceiptModal(tx);
      });
    });
  }

  function renderHistoryChart(catSumsInput) {
    const catSums = catSumsInput || (() => {
      const m = {};
      appState.transactions
        .filter((t) => t.category !== "topup_saldo")
        .forEach((t) => {
          m[t.categoryLabel] = (m[t.categoryLabel] || 0) + t.total;
        });
      return m;
    })();

    const canvas = document.getElementById("expense-chart");
    const fallbackEl = document.getElementById("chart-fallback");
    const labels = Object.keys(catSums);
    const values = Object.values(catSums);

    if (typeof window.Chart === "function" && canvas) {
      canvas.hidden = false;
      fallbackEl.hidden = true;

      if (uiState.expenseChartInstance) {
        uiState.expenseChartInstance.destroy();
      }

      const textColor = appState.theme === "dark" ? "#cbd5e1" : "#334155";
      uiState.expenseChartInstance = new window.Chart(canvas, {
        type: "bar",
        data: {
          labels: labels.length ? labels : ["Belum Ada Data"],
          datasets: [
            {
              label: "Pengeluaran (Rp)",
              data: values.length ? values : [0],
              backgroundColor: ["#0f766e", "#0284c7", "#6366f1", "#f59e0b", "#10b981", "#ec4899"],
              borderRadius: 6
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false }
          },
          scales: {
            x: { ticks: { color: textColor } },
            y: { ticks: { color: textColor } }
          }
        }
      });
      return;
    }

    // Fallback grafik bar CSS jika CDN Chart.js tidak tersedia
    if (canvas) canvas.hidden = true;
    if (fallbackEl) {
      fallbackEl.hidden = false;
      if (!labels.length) {
        fallbackEl.innerHTML = `<p class="card-subtitle">Belum ada data pengeluaran untuk ditampilkan.</p>`;
        return;
      }
      const maxVal = Math.max(...values, 1);
      fallbackEl.innerHTML = labels
        .map((lbl, idx) => {
          const pct = Math.round((values[idx] / maxVal) * 100);
          return `
            <div class="fallback-bar-row">
              <span>${escapeHTML(lbl)}</span>
              <div class="fallback-bar-track"><div class="fallback-bar-fill" style="width:${pct}%"></div></div>
              <strong class="mono-input">${formatRupiah(values[idx])}</strong>
            </div>
          `;
        })
        .join("");
    }
  }

  function exportTransactionsCsv() {
    if (!appState.transactions.length) {
      showToast("Tidak ada data transaksi untuk diekspor.", "info");
      return;
    }

    const header = ["ID", "Waktu", "Kategori", "Judul", "Pelanggan", "Nomor Tujuan", "Metode", "Total", "Status"];
    const rows = appState.transactions.map((t) => [
      t.id,
      t.timestamp,
      t.categoryLabel,
      t.title,
      t.customerName,
      t.targetNumber,
      t.methodLabel,
      t.total,
      t.status
    ]);

    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `BayarKita-Riwayat-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Riwayat transaksi berhasil diekspor ke CSV.", "success");
  }

  // ==================== VIEW 6: BANTUAN / FAQ ====================
  function renderHelpView() {
    const searchInput = document.getElementById("faq-search");
    const renderList = (query = "") => {
      const q = query.trim().toLowerCase();
      const filtered = BAYARKITA_DATA.faqs.filter(
        (f) => !q || f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q)
      );
      const container = document.getElementById("faq-accordion");
      if (!filtered.length) {
        container.innerHTML = `<p class="card-subtitle">Tidak ada topik FAQ yang cocok dengan kata kunci tersebut.</p>`;
        return;
      }
      container.innerHTML = filtered
        .map(
          (f, idx) => `
          <div class="faq-item">
            <button type="button" class="faq-question" aria-expanded="${idx === 0 ? "true" : "false"}" data-faq-idx="${idx}">
              <span>${escapeHTML(f.q)}</span>
              <span>${idx === 0 ? "−" : "+"}</span>
            </button>
            <div class="faq-answer" ${idx === 0 ? "" : "hidden"}>${escapeHTML(f.a)}</div>
          </div>
        `
        )
        .join("");

      container.querySelectorAll(".faq-question").forEach((btn) => {
        btn.addEventListener("click", () => {
          const ans = btn.nextElementSibling;
          const isOpen = !ans.hidden;
          ans.hidden = isOpen;
          btn.setAttribute("aria-expanded", isOpen ? "false" : "true");
          btn.lastElementChild.textContent = isOpen ? "+" : "−";
        });
      });
    };

    searchInput?.addEventListener("input", () => renderList(searchInput.value));
    renderList();

    document.getElementById("reset-all-demo-btn")?.addEventListener("click", () => {
      showConfirm("Reset seluruh saldo, status tagihan lunas, dan riwayat transaksi ke kondisi awal?", () => {
        appState = BayarKitaStorage.resetAll();
        applyTheme(appState.theme);
        renderHeaderProfile();
        renderDashboard();
        switchBillCategory("pln");
        document.getElementById("spp-nim-result").hidden = true;
        document.getElementById("spp-code-result").hidden = true;
        renderHistoryView();
        showToast("Seluruh data simulasi telah direset ke kondisi awal.", "success");
      });
    });
  }
})();
