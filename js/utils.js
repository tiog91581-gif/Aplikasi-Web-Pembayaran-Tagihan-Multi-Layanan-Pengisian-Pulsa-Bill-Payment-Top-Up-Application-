/**
 * js/utils.js
 * Fungsi utilitas: formatting Rupiah/tanggal, sanitasi HTML, validasi form,
 * generator QRIS (dengan fallback canvas offline), PDF struk, dan toast notifikasi.
 */

const BayarKitaUtils = (() => {
  function formatRupiah(num) {
    const value = Number(num) || 0;
    return "Rp " + value.toLocaleString("id-ID");
  }

  function formatDateTime(isoStr) {
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return isoStr;
    return d.toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }) + " WIB";
  }

  function escapeHTML(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function validateBillId(rawValue, isAlphanumeric = false) {
    const val = (rawValue || "").trim();
    if (!val) {
      return { valid: false, message: "Nomor pelanggan / referensi wajib diisi." };
    }
    if (isAlphanumeric) {
      if (!/^[A-Za-z0-9]{8,15}$/.test(val)) {
        return {
          valid: false,
          message: "Kode referensi harus 8–15 karakter huruf/angka tanpa spasi."
        };
      }
    } else {
      if (!/^\d{8,15}$/.test(val)) {
        return {
          valid: false,
          message: "Nomor pelanggan harus berupa angka sepanjang 8–15 digit (minimal 8–12 karakter)."
        };
      }
    }
    return { valid: true, value: val };
  }

  function validateNim(rawValue) {
    const val = (rawValue || "").trim();
    if (!val) {
      return { valid: false, message: "NIM wajib diisi." };
    }
    if (!/^\d{12}$/.test(val)) {
      return { valid: false, message: "Format NIM tidak valid. Masukkan tepat 12 digit angka." };
    }
    return { valid: true, value: val };
  }

  function validatePhone(rawValue) {
    const val = (rawValue || "").trim();
    if (!val) {
      return { valid: false, message: "Nomor handphone wajib diisi." };
    }
    if (!/^08\d{8,11}$/.test(val)) {
      return {
        valid: false,
        message: "Nomor HP harus diawali '08' dan terdiri dari 10–13 digit angka."
      };
    }
    return { valid: true, value: val };
  }

  function detectProviderByPhone(phone) {
    if (!phone || phone.length < 4) return null;
    const prefix4 = phone.slice(0, 4);
    return BAYARKITA_DATA.providers.find((p) => p.prefixes.includes(prefix4)) || null;
  }

  function generateTransactionId() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `TRX-${y}${m}${d}-${rand}`;
  }

  function generateVaNumber(bankPrefix, target) {
    const cleanDigits = String(target || "000000").replace(/\D/g, "");
    const suffix = (cleanDigits + "88991234").slice(0, 10);
    return `${bankPrefix}${suffix}`;
  }

  function generateTellerCode() {
    const rand = Math.floor(10000000 + Math.random() * 90000000);
    return `BK-${rand}`;
  }

  /**
   * Render QRIS code ke dalam container.
   * Menggunakan library qrcode.js jika tersedia, dan fallback canvas deterministik jika offline.
   */
  function renderQRCode(containerEl, payloadText) {
    if (!containerEl) return;
    containerEl.innerHTML = "";

    if (typeof window.QRCode === "function") {
      try {
        new window.QRCode(containerEl, {
          text: payloadText,
          width: 176,
          height: 176,
          colorDark: "#0f172a",
          colorLight: "#ffffff",
          correctLevel: window.QRCode.CorrectLevel.M
        });
        return;
      } catch (e) {
        console.warn("QRCode lib gagal, beralih ke fallback canvas:", e);
      }
    }

    // Fallback deterministik matrix QR pada Canvas
    const size = 176;
    const modules = 25;
    const cell = Math.floor(size / modules);
    const canvas = document.createElement("canvas");
    canvas.width = modules * cell;
    canvas.height = modules * cell;
    canvas.setAttribute("aria-label", "QR Code Pembayaran QRIS");
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Hash sederhana dari payloadText
    let seed = 2166136261;
    for (let i = 0; i < payloadText.length; i++) {
      seed ^= payloadText.charCodeAt(i);
      seed = Math.imul(seed, 16777619);
    }

    const drawFinder = (startR, startC) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          ctx.fillStyle = isBorder || isCenter ? "#0f172a" : "#ffffff";
          ctx.fillRect((startC + c) * cell, (startR + r) * cell, cell, cell);
        }
      }
    };

    const inFinder = (r, c) =>
      (r < 8 && c < 8) ||
      (r < 8 && c >= modules - 8) ||
      (r >= modules - 8 && c < 8);

    ctx.fillStyle = "#0f172a";
    for (let r = 0; r < modules; r++) {
      for (let c = 0; c < modules; c++) {
        if (inFinder(r, c)) continue;
        seed ^= (r * 31 + c * 17);
        seed = Math.imul(seed, 16777619);
        if ((seed >>> 0) % 2 === 0) {
          ctx.fillRect(c * cell, r * cell, cell, cell);
        }
      }
    }

    drawFinder(0, 0);
    drawFinder(0, modules - 7);
    drawFinder(modules - 7, 0);

    containerEl.appendChild(canvas);
  }

  function showToast(message, type = "info", duration = 3500) {
    const container = document.getElementById("toast-container");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.setAttribute("role", "status");

    const icons = { success: "✅", error: "⚠️", info: "ℹ️" };
    toast.innerHTML = `
      <span><strong>${icons[type] || "ℹ️"}</strong> ${escapeHTML(message)}</span>
      <button type="button" class="modal-close" style="width:24px;height:24px;font-size:0.7rem" aria-label="Tutup notifikasi">✕</button>
    `;

    const closeBtn = toast.querySelector("button");
    closeBtn.addEventListener("click", () => toast.remove());
    container.appendChild(toast);

    setTimeout(() => {
      if (toast.parentNode) toast.remove();
    }, duration);
  }

  async function copyToClipboard(text, label = "Teks") {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`${label} berhasil disalin: ${text}`, "success");
    } catch {
      showToast(`Silakan salin manual: ${text}`, "info");
    }
  }

  function downloadReceiptPdf(tx) {
    if (window.jspdf && typeof window.jspdf.jsPDF === "function") {
      try {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF({ unit: "mm", format: "a5" });

        doc.setFont("helvetica", "bold");
        doc.setFontSize(16);
        doc.text("BAYARKITA", 14, 18);
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.text("Bukti Pembayaran Resmi (Simulasi)", 14, 24);
        doc.line(14, 28, 134, 28);

        let y = 36;
        const addRow = (k, v) => {
          doc.setFont("helvetica", "normal");
          doc.text(k, 14, y);
          doc.setFont("helvetica", "bold");
          doc.text(String(v), 134, y, { align: "right" });
          y += 8;
        };

        addRow("ID Transaksi", tx.id);
        addRow("Waktu", formatDateTime(tx.timestamp));
        addRow("Status", tx.status);
        addRow("Layanan", tx.categoryLabel);
        addRow("Nama / Pelanggan", tx.customerName);
        addRow("Nomor / Referensi", tx.targetNumber);
        addRow("Metode Bayar", tx.methodLabel);
        addRow("Subtotal", formatRupiah(tx.subtotal));
        addRow("Biaya Admin", formatRupiah(tx.adminFee));
        if (tx.discount > 0) {
          addRow("Diskon Promo", "- " + formatRupiah(tx.discount));
        }

        doc.line(14, y, 134, y);
        y += 8;
        doc.setFontSize(12);
        addRow("TOTAL BAYAR", formatRupiah(tx.total));

        y += 6;
        doc.setFontSize(9);
        doc.setFont("helvetica", "italic");
        doc.text("Terima kasih telah bertransaksi menggunakan BayarKita.", 14, y);

        doc.save(`Struk-${tx.id}.pdf`);
        showToast("Struk PDF berhasil diunduh.", "success");
        return;
      } catch (err) {
        console.warn("jsPDF gagal, fallback ke window.print():", err);
      }
    }

    showToast("Membuka dialog cetak untuk menyimpan PDF...", "info");
    window.print();
  }

  return {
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
  };
})();
