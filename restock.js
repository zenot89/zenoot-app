// ─── RESTOCK.JS — tab per supplier ──────────────────────────
// Logic: SKU aktif yang terjual 14 hari terakhir
// Tab: Summary (ringkasan eksekutif) | per Supplier (1 tabel penuh)
// Layout: Full-Height Flex Table Layout (same pattern as jurnal-penjualan)

document.getElementById('page-restock').innerHTML = `
  <!-- TOP BAR: judul + 3 tombol sejajar (laptop) -->
  <div id="restock-top-bar">
    <div style="display:flex;align-items:center;gap:8px">
      <span style="font-weight:700;font-size:15px"><i class="ti ti-refresh"></i> Re-Stock</span>
      <span style="font-size:11px;color:var(--ink3)">daftar reorder per boss</span>
      <div style="margin-left:auto;display:flex;gap:6px;align-items:center">
        <button class="btn btn-sm" onclick="loadRestock()" title="Refresh" style="padding:4px 8px">
          <i class="ti ti-refresh"></i>
        </button>
        <div id="restock-summary-btn-wrap"></div>
      </div>
    </div>
  </div>

  <!-- CARD tabel: flex:1, mengisi sisa ruang -->
  <div class="card" id="restock-wrap">

    <!-- STICKY HEADER dalam card: tombol mobile + tab bar + info bar -->
    <div id="restock-sticky-header">

      <!-- Tombol aksi mobile only (portrait HP) -->
      <div id="restock-aksi-mobile" style="display:flex;gap:6px;align-items:center;padding:8px 14px 6px;flex-wrap:wrap">
        <button class="btn btn-sm" onclick="loadRestock()" title="Refresh" style="padding:4px 8px">
          <i class="ti ti-refresh"></i>
        </button>
        <div id="restock-tab-bar-wrap-mobile" style="margin-left:auto"></div>
      </div>

      <!-- Tab bar + info bar: diisi oleh renderRestockTabs() -->
      <div id="restock-tab-bar-wrap"></div>
      <div id="restock-info-bar-wrap"></div>

    </div><!-- /restock-sticky-header -->

    <!-- TABLE SCROLL ZONE: flex:1, scroll internal -->
    <div id="restock-tbl-scroll">
      <div id="restock-body" style="color:var(--ink3);font-style:italic;padding:12px 14px">
        <i class="ti ti-loader"></i> Memuat data...
      </div>
    </div>

  </div><!-- /restock-wrap -->
`;

setTimeout(() => {
  if (typeof rerenderUI === 'function')
    rerenderUI(document.getElementById('page-restock'));
  _restockEnsureFlexLayout();
  loadRestock();
}, 80);

// ─── FLEX LAYOUT CHAIN (same as jurnal-penjualan) ────────────
function _restockEnsureFlexLayout() {
  var pg = document.getElementById('page-restock');
  if (!pg || !pg.classList.contains('active')) return;

  var htmlEl = document.documentElement;
  if (htmlEl) { htmlEl.style.height = '100%'; }

  var bodyEl = document.body;
  if (bodyEl) { bodyEl.style.height = '100%'; bodyEl.style.minHeight = '0'; }

  var mainEl = document.querySelector('.main');
  if (mainEl) {
    mainEl.style.height        = '100%';
    mainEl.style.minHeight     = '0';
    mainEl.style.overflow      = 'hidden';
    mainEl.style.display       = '-webkit-flex';
    mainEl.style.webkitFlex    = '1 1 0';
    mainEl.style.flex          = '1 1 0';
    mainEl.style.flexDirection = 'column';
    mainEl.style.webkitFlexDirection = 'column';
  }

  var contentEl = document.querySelector('.content');
  if (contentEl) {
    contentEl.style.overflowY     = 'hidden';
    contentEl.style.overflow      = 'hidden';
    contentEl.style.padding       = '0';
    contentEl.style.display       = '-webkit-flex';
    contentEl.style.display       = 'flex';
    contentEl.style.flexDirection = 'column';
    contentEl.style.webkitFlexDirection = 'column';
    contentEl.style.height        = '100%';
    contentEl.style.webkitFlex    = '1 1 0';
    contentEl.style.flex          = '1 1 0';
    contentEl.style.minHeight     = '0';
  }
}

window.addEventListener('resize', function() {
  var pg = document.getElementById('page-restock');
  if (pg && pg.classList.contains('active')) _restockEnsureFlexLayout();
});

document.addEventListener('zenot:page', function(e) {
  if (e.detail.page !== 'restock') return;
  var raf = window.requestAnimationFrame || function(fn) { setTimeout(fn, 16); };
  raf(function() {
    _restockEnsureFlexLayout();
    // Reset collapse saat halaman dibuka
    var tb = document.getElementById('restock-top-bar');
    if (tb) tb.classList.remove('landscape-collapsed');
    // Re-scroll ke atas
    var sc = document.getElementById('restock-tbl-scroll');
    if (sc) sc.scrollTop = 0;
  });
  // Reload data otomatis saat navigasi ke halaman ini (debounce 250ms)
  clearTimeout(window._restockReloadTimer);
  window._restockReloadTimer = setTimeout(loadRestock, 250);
});

// ─── SWIPE GESTURE — collapse restock-top-bar di landscape touch ──
(function() {
  var _mq = window.matchMedia('(hover: none) and (pointer: coarse) and (orientation: landscape)');
  function _restockInitSwipe() {
    if (!_mq.matches) return;
    var stickyHeader = document.getElementById('restock-sticky-header');
    var topBar       = document.getElementById('restock-top-bar');
    if (!stickyHeader || !topBar) return;
    initSwipeCollapse(stickyHeader, topBar, 50);
    initSwipeCollapse(topBar,       topBar, 50);
  }
  setTimeout(_restockInitSwipe, 300);
  document.addEventListener('zenot:page', function(e) {
    if (e.detail.page !== 'restock') return;
    setTimeout(function() {
      var tb = document.getElementById('restock-top-bar');
      if (tb) tb.classList.remove('landscape-collapsed');
      _restockInitSwipe();
    }, 80);
  });
})();

// Tab aktif saat ini
let _restockActiveTab = 'SUMMARY';

async function loadRestock() {
  const body = document.getElementById('restock-body');
  const tabWrap  = document.getElementById('restock-tab-bar-wrap');
  const infoWrap = document.getElementById('restock-info-bar-wrap');
  if (!body) return;
  body.innerHTML = '<div style="color:var(--ink3);font-style:italic;padding:12px 0"><i class="ti ti-loader"></i> Memuat data...</div>';
  if (tabWrap)  tabWrap.innerHTML  = '';
  if (infoWrap) infoWrap.innerHTML = '';

  try {
    const today = new Date();
    const d14   = new Date(today);
    d14.setDate(d14.getDate() - 13);
    const dari  = tglLokal(d14);

    const d7 = new Date(today);
    d7.setDate(d7.getDate() - 6);
    const dari7 = tglLokal(d7);

    const isKritisMode = window._restockFilterKritis === true;
    window._restockFilterKritis = false;

    const tgl30 = new Date(today); tgl30.setDate(tgl30.getDate() - 30);
    const tgl90 = new Date(today); tgl90.setDate(tgl90.getDate() - 90);
    const dari30 = tglLokal(tgl30);
    const dari90 = tglLokal(tgl90);

    const [penjualan, produkSemua, supplierAll, stokData, jurnalAllData, jurnal30Data, jurnal90Data] = await Promise.all([
      dbGet('jurnal_penjualan', '&or=(order_status.neq.CANCELLED,order_status.is.null)&tanggal=gte.' + dari + '&order=tanggal.desc'),
      dbGet('produk', '&order=katalog.asc'),
      dbGet('restock_supplier', '&order=boss.asc').catch(() => []),
      dbGet('stok'),
      dbGet('jurnal_penjualan', '&select=sku,qty&kirim_dropship=eq.false&or=(order_status.neq.CANCELLED,order_status.is.null)'),   // stok keluar all-time: penjualan via dropship (kirim_dropship) tidak mengurangi stok
      dbGet('jurnal_penjualan', '&select=sku,qty&or=(order_status.neq.CANCELLED,order_status.is.null)&tanggal=gte.' + dari30),
      dbGet('jurnal_penjualan', '&select=sku,qty&or=(order_status.neq.CANCELLED,order_status.is.null)&tanggal=gte.' + dari90),
    ]);

    const produkAll = (produkSemua || []).filter(p => !p.arsip);   // 21 Nov 2026: SKU arsip tidak ikut saran restock

    // ── Hitung sisa stok per SKU — logika IDENTIK dengan stok.js ──
    // stok.js: _stokMasukMap[key] = { id, qty } → overwrite, 1 record per SKU
    const _masukMap = {};
    (stokData || []).forEach(s => {
      const key = (s.sku_variasi || '').trim().toUpperCase();
      if (key) _masukMap[key] = s.stok_masuk || 0;
    });
    // stok.js: keluarMap[key] += qty → akumulasi semua penjualan
    const _keluarMap = {};
    (jurnalAllData || []).forEach(r => {
      const key = (r.sku || '').trim().toUpperCase();
      if (key) _keluarMap[key] = (_keluarMap[key] || 0) + (r.qty || 0);
    });
    // sisa = masuk - keluar, identik stok.js line 294-296
    const sisaMap = {};
    Object.keys(_masukMap).forEach(k => {
      sisaMap[k] = _masukMap[k] - (_keluarMap[k] || 0);
    });

    // ── Tren: qty 7 hari pertama vs 7 hari terakhir ──
    const qty7AkhirMap = {};
    const qty7AwalMap  = {};
    penjualan.forEach(row => {
      const sku = (row.sku || '').trim().toUpperCase();
      if (!sku) return;
      if (row.tanggal >= dari7) {
        qty7AkhirMap[sku] = (qty7AkhirMap[sku] || 0) + (row.qty || 0);
      } else {
        qty7AwalMap[sku]  = (qty7AwalMap[sku]  || 0) + (row.qty || 0);
      }
    });

    const supplierMap = {};
    (supplierAll || []).forEach(s => {
      const key = (s.boss || '').trim().toUpperCase();
      supplierMap[key] = {
        lead_time   : s.lead_time   || 7,
        min_order   : s.min_order   || 6,
        kelipatan   : s.kelipatan   || s.min_order || 6,
        budget      : s.budget      || 0,
        catatan     : s.catatan     || '',
        buffer_hari : s.buffer_hari || 3
      };
    });
    const DEFAULT_SUPPLIER = { lead_time: 7, min_order: 6, kelipatan: 6, budget: 0, catatan: '', buffer_hari: 3 };

    const produkMap = {};
    produkAll.forEach(p => {
      const key = (p.sku_variasi || p.sku || '').trim().toUpperCase();
      if (key) produkMap[key] = p;
    });

    const qtyMap = {};
    penjualan.forEach(row => {
      const sku = (row.sku || '').trim().toUpperCase();
      if (!sku) return;
      qtyMap[sku] = (qtyMap[sku] || 0) + (row.qty || 0);
    });

    // ── Hitung sales 30hr dan 90hr per SKU (untuk velocity Dead/Zombie) ──
    const sales30Map = {}, sales90Map = {};
    (jurnal30Data || []).forEach(r => {
      const k = (r.sku || '').trim().toUpperCase();
      if (k) sales30Map[k] = (sales30Map[k] || 0) + (r.qty || 0);
    });
    (jurnal90Data || []).forEach(r => {
      const k = (r.sku || '').trim().toUpperCase();
      if (k) sales90Map[k] = (sales90Map[k] || 0) + (r.qty || 0);
    });

    // ── Velocity helper (identik stok.js) ──
    const _velocity = (s7, s30, s90) => {
      if (zIsFast(s7, s30)) return 'fast';   // aturan Fast dari stok.js (zIsFast)
      if ((s30 || 0) > 0) return 'slow';
      if ((s90 || 0) > 0) return 'dead';
      return 'zombie';
    };

    const zombieList = []; // SKU zombie — diblok dari restock

    // Mode kritis: basis dari semua produk aktif (bukan hanya yg ada di qtyMap/14hr)
    // agar identik dengan dashboard.js yg pakai sales30 sebagai basis
    const _loopEntries = isKritisMode
      ? produkAll
          .filter(p => (p.kategori_produk || 'aktif') === 'aktif')
          .map(p => {
            const k = (p.sku_variasi || p.sku || '').trim().toUpperCase();
            return [k, qtyMap[k] || 0];
          })
          .filter(([k]) => k)
      : Object.entries(qtyMap);

    const bossList = {};
    const dsSupMap = await zDsLoadSuppliers();   // status dropship per produk (supabase.js)
    _loopEntries.forEach(([sku, qty14]) => {
      const p = produkMap[sku];
      if (!p) return;
      // Dropship = barang tidak disetok (dikirim supplier saat ada order) → tidak pernah masuk daftar Re-Stock
      if (zIsDropship(p, dsSupMap, _masukMap[sku])) return;
      // 27 Nov 2026: SKU Discontinue tidak pernah disarankan di-restock (mode Kritis sudah menyaring semua non-aktif; ini menutup mode biasa).
      // Hanya 'discontinued' yang disaring di sini — kategori lain (mis. clearance) perilakunya tidak diubah.
      if (zIsDiscontinue(p)) return;
      // ── Filter Mode Kritis: fast + hari_sisa ≤ lead_time (identik dashboard.js) ──
      if (isKritisMode) {
        const bossK2   = (p.boss || '').trim().toUpperCase();
        const sup2     = supplierMap[bossK2] || DEFAULT_SUPPLIER;
        const isFast2  = zIsFast(qty7AkhirMap[sku], sales30Map[sku]);
        if (!isFast2) return; // Slow/Dead/Zombie tidak masuk kritis
        const sisa2    = sisaMap[sku] !== undefined ? sisaMap[sku] : 0;
        if (sisa2 <= 0) { /* habis = selalu kritis, lolos */ }
        else {
          const avg2      = (sales30Map[sku] || 0) / 30;
          const hariSisa2 = avg2 > 0 ? sisa2 / avg2 : Infinity;
          if (hariSisa2 > sup2.lead_time) return; // masih aman, skip
        }
      }

      // ── Velocity check: hanya SKU FAST yang disarankan restock (Slow/Dead/Zombie tidak masuk daftar belanja & budget) ──
      const vel = _velocity(qty7AkhirMap[sku], sales30Map[sku], sales90Map[sku]);
      if (vel !== 'fast') {
        if (vel === 'zombie') {
          // Kumpulkan untuk ditampilkan di Summary sebagai "SKU Diabaikan"
          zombieList.push({ sku, katalog: p.katalog || '—', boss: (p.boss || '—').trim().toUpperCase() });
        }
        return; // skip dari bossList
      }

      const bossKey    = (p.boss || '—').trim().toUpperCase();
      const sup        = supplierMap[bossKey] || DEFAULT_SUPPLIER;
      const avg_harian = qty14 / 14;
      const safety_stock = avg_harian * sup.buffer_hari;
      const rop_raw    = (avg_harian * sup.lead_time) + safety_stock;
      const qty_order  = bulatkanKelipatan(rop_raw, sup.kelipatan, sup.min_order);
      const nilai      = (p.hpp || 0) * qty_order;
      const cover_hari = avg_harian > 0 ? Math.round(qty_order / avg_harian) : null;

      const q_awal  = qty7AwalMap[sku]  || 0;
      const q_akhir = qty7AkhirMap[sku] || 0;
      let tren = 'flat';
      if (q_awal === 0 && q_akhir > 0)  tren = 'baru';
      else if (q_akhir > q_awal * 1.3)  tren = 'naik';
      else if (q_akhir < q_awal * 0.7)  tren = 'turun';

      const sisa_stok = sisaMap[sku] !== undefined ? sisaMap[sku] : null;

      if (!bossList[bossKey]) bossList[bossKey] = { items: [], sup };
      // Days of Stock: berapa hari stok sisa cukup
      const dos = (sisa_stok !== null && avg_harian > 0)
        ? Math.round(sisa_stok / avg_harian)
        : null;

      // Prioritas: SEGERA / PERLU / TUNDA
      let prioritas = 'PERLU';
      if (dos !== null && dos <= sup.lead_time) {
        prioritas = 'SEGERA'; // stok habis sebelum barang datang
      } else if (sisa_stok !== null && sisa_stok <= 3) {
        prioritas = 'SEGERA';
      } else if (tren === 'turun' && (dos === null || dos > 21)) {
        prioritas = 'TUNDA';
      } else if (tren === 'naik' || (dos !== null && dos <= 14)) {
        prioritas = 'PERLU';
      }

      bossList[bossKey].items.push({
        katalog      : p.katalog || '—',
        sku,
        qty14,
        avg_harian   : avg_harian.toFixed(2),
        safety_stock : safety_stock.toFixed(1),
        rop          : rop_raw.toFixed(1),
        qty_order,
        hpp          : p.hpp || 0,
        nilai,
        cover_hari,
        tren,
        sisa_stok,
        dos,
        prioritas,
        vel,          // 'fast'|'slow'|'dead'
        isDead       : vel === 'dead',
      });
    });

    Object.values(bossList).forEach(b => {
      const _p = { SEGERA: 0, PERLU: 1, TUNDA: 2 };
      b.items.sort((a, z) => {
        // Primary: Prioritas (SEGERA → PERLU → TUNDA)
        const pd = (_p[a.prioritas] ?? 1) - (_p[z.prioritas] ?? 1);
        if (pd !== 0) return pd;
        // Secondary: DoS ascending (makin cepat habis, makin atas)
        const aDos = a.dos !== null ? a.dos : 9999;
        const zDos = z.dos !== null ? z.dos : 9999;
        return aDos - zDos;
      });
    });

    const bossSorted = Object.keys(bossList).sort();

    if (!bossSorted.length) {
      body.innerHTML = '<div style="color:var(--ink3);padding:16px 14px">Tidak ada SKU aktif yang terjual dalam 14 hari terakhir.</div>';
      return;
    }

    const fmtRp = v => v ? 'Rp' + Number(v).toLocaleString('id-ID') : '—';
    const totalSKU    = Object.values(bossList).reduce((s,b) => s + b.items.length, 0);
    const grandBudget = Object.values(bossList).reduce((s,b) => s + b.items.reduce((ss,r) => ss + r.nilai, 0), 0);

    const kritisCount = Object.values(bossList).reduce((s,b) => s + b.items.length, 0);
    const bannerKritis = isKritisMode ? `
      <div style="display:flex;align-items:center;gap:10px;background:rgba(224,82,82,0.1);border:1px solid var(--danger);border-radius:6px;padding:10px 14px;margin-bottom:14px">
        <i class="ti ti-alert-triangle" style="color:var(--danger);font-size:16px"></i>
        <span style="color:var(--danger);font-weight:700;font-size:13px">Mode SKU Kritis — ${kritisCount} SKU perlu restock segera</span>
        <button onclick="loadRestock()" style="margin-left:auto;font-size:12px;padding:4px 10px;border-radius:4px;border:1px solid var(--ink3);background:transparent;color:var(--ink2);cursor:pointer">
          Tampilkan Semua
        </button>
      </div>` : '';

    const clearanceList = [];
    produkAll.forEach(p => {
      const kat = (p.kategori_produk || 'aktif').toLowerCase();
      if (kat === 'aktif') return;
      const skuKey = (p.sku_variasi || p.sku || '').trim().toUpperCase();
      if (!skuKey) return;
      const sisa = sisaMap[skuKey];
      if (sisa === undefined || sisa <= 0) return;
      const qty14 = qtyMap[skuKey] || 0;
      clearanceList.push({
        sku    : skuKey,
        katalog: p.katalog || '—',
        boss   : p.boss    || '—',
        kat,
        sisa,
        qty14,
        hpp    : p.hpp || 0,
        nilai  : sisa * (p.hpp || 0)
      });
    });
    clearanceList.sort((a, z) => z.nilai - a.nilai);

    // ── Modal per Supplier — nilai stok yang SUDAH ADA sekarang di gudang,
    //    dipecah SEHAT (fast+slow) vs MANDEG (dead+zombie) per supplier.
    //    Basisnya semua produk (bukan cuma yg lolos filter kritis/14hr),
    //    biar Dead/Zombie yg gak nongol di bossList tetep kehitung.
    //    Velocity pakai konvensi yg sama kayak logic reorder di atas
    //    (qtyMap = window 14hr sbg proxi 'fast', bukan sales7 murni).
    const modalPerSupplierMap = {};
    produkAll.forEach(p => {
      const skuKey = (p.sku_variasi || p.sku || '').trim().toUpperCase();
      if (!skuKey) return;
      const sisa = sisaMap[skuKey];
      if (!sisa || sisa <= 0) return;
      const bossKey = (p.boss || '—').trim().toUpperCase();
      const nilaiSku = sisa * (p.hpp || 0);
      const velSku   = _velocity(qty7AkhirMap[skuKey], sales30Map[skuKey], sales90Map[skuKey]);
      const isMandeg = (velSku === 'dead' || velSku === 'zombie');
      if (!modalPerSupplierMap[bossKey]) {
        modalPerSupplierMap[bossKey] = { boss: bossKey, nilai: 0, nilaiMandeg: 0, sku: 0, pcs: 0 };
      }
      modalPerSupplierMap[bossKey].nilai += nilaiSku;
      if (isMandeg) modalPerSupplierMap[bossKey].nilaiMandeg += nilaiSku;
      modalPerSupplierMap[bossKey].sku += 1;
      modalPerSupplierMap[bossKey].pcs += sisa;
    });
    const modalPerSupplier = Object.values(modalPerSupplierMap).sort((a, z) => z.nilai - a.nilai);

    window._restockData = { bossList, bossSorted, fmtRp, d14, today, totalSKU, grandBudget, bannerKritis, clearanceList, zombieList, modalPerSupplier };

    if (_restockActiveTab !== 'SUMMARY' && !bossSorted.includes(_restockActiveTab)) {
      _restockActiveTab = 'SUMMARY';
    }

    renderRestockTabs();

  } catch(err) {
    const body2 = document.getElementById('restock-body');
    if (body2) body2.innerHTML = `<div style="color:var(--danger);padding:12px 14px">⚠️ Error: ${err.message}</div>`;
    console.error('[restock]', err);
  }
}

function renderRestockTabs() {
  const body     = document.getElementById('restock-body');
  const tabWrap  = document.getElementById('restock-tab-bar-wrap');
  const infoWrap = document.getElementById('restock-info-bar-wrap');
  if (!body || !window._restockData) return;

  const { bossList, bossSorted, fmtRp, d14, today, totalSKU, grandBudget, bannerKritis, clearanceList, zombieList, modalPerSupplier } = window._restockData;

  // ── Tab bar — dirender ke sticky header ──
  if (tabWrap) {
    const isSummary = _restockActiveTab === 'SUMMARY';
    const activeLabel = isSummary
      ? '<i class="ti ti-clipboard-list"></i> Summary'
      : '<i class="ti ti-user"></i> ' + _restockActiveTab;
    const activeMeta = isSummary
      ? bossSorted.length + ' supplier'
      : (() => {
          const d = bossList[_restockActiveTab];
          return d ? d.items.reduce((s,r) => s + r.qty_order, 0) + ' pcs' : '';
        })();

    const dropItems = [
      { key: 'SUMMARY', icon: 'ti-clipboard-list', label: 'Summary', meta: bossSorted.length + ' supplier' },
      ...bossSorted.map(boss => {
        const totalQty = bossList[boss].items.reduce((s,r) => s + r.qty_order, 0);
        return { key: boss, icon: 'ti-user', label: boss, meta: totalQty + ' pcs' };
      })
    ];

    tabWrap.innerHTML = `
      <div id="restock-tab-bar">
        <div id="restock-tab-dropdown-wrap">
          <button id="restock-tab-dropdown-btn" onclick="restockDropdownToggle(event)">
            <span id="restock-tab-dropdown-label">${activeLabel}</span>
            <span class="restock-tab-meta" id="restock-tab-dropdown-meta">${activeMeta}</span>
            <i class="ti ti-chevron-down" id="restock-tab-dropdown-chevron"></i>
          </button>
        </div>
      </div>`;

    // Inject Summary button ke top bar laptop (sejajar dengan Refresh + Clearance)
    var summarySlot = document.getElementById('restock-summary-btn-wrap');
    if (summarySlot) {
      summarySlot.innerHTML = `
        <button class="btn btn-sm" onclick="restockDropdownToggle(event)" style="display:inline-flex;align-items:center;gap:5px;font-size:12px">
          <i class="ti ti-clipboard-list"></i> ${activeLabel.replace(/<[^>]+>/g,'')} <span style="font-size:10px;color:var(--ink3)">${activeMeta}</span>
          <i class="ti ti-chevron-down" style="font-size:10px"></i>
        </button>`;
    }
    // Inject Summary button ke mobile slot (portrait HP) — sejajar dengan Refresh + Clearance
    var summarySlotMobile = document.getElementById('restock-tab-bar-wrap-mobile');
    if (summarySlotMobile) {
      summarySlotMobile.innerHTML = `
        <button class="btn btn-sm" onclick="restockDropdownToggle(event)" style="display:inline-flex;align-items:center;gap:5px;font-size:12px">
          <i class="ti ti-clipboard-list"></i> ${activeLabel.replace(/<[^>]+>/g,'')} <span style="font-size:10px;color:var(--ink3)">${activeMeta}</span>
          <i class="ti ti-chevron-down" style="font-size:10px"></i>
        </button>`;
    }

    // Render dropdown menu langsung ke body (keluar dari overflow container)
    var oldMenu = document.getElementById('restock-tab-dropdown-menu');
    if (oldMenu) oldMenu.remove();
    var menuEl = document.createElement('div');
    menuEl.id = 'restock-tab-dropdown-menu';
    menuEl.className = 'restock-dropdown-menu';
    menuEl.style.display = 'none';
    menuEl.innerHTML = dropItems.map(function(item) {
      var activeClass = _restockActiveTab === item.key ? ' restock-dropdown-active' : '';
      return '<div class="restock-dropdown-item' + activeClass + '"' +
        ' onclick="restockSwitchTab(\'' + item.key + '\');restockDropdownClose()">' +
        '<i class="ti ' + item.icon + '"></i>' +
        '<span class="restock-dropdown-item-label">' + item.label + '</span>' +
        '<span class="restock-dropdown-item-meta">' + item.meta + '</span>' +
        '</div>';
    }).join('');
    document.body.appendChild(menuEl);
  }

  // ── Info bar — periode + budget ──
  if (infoWrap) {
    infoWrap.innerHTML = `
      <div id="restock-info-bar">
        <div style="font-size:11px;color:var(--ink3)">
          Periode: <b style="color:var(--ink2)">${fmtTgl(d14)} – ${fmtTgl(today)}</b>
          &nbsp;·&nbsp; ${bossSorted.length} supplier
          &nbsp;·&nbsp; ${totalSKU} SKU aktif
        </div>
      </div>`;
  }

  // ── Content berdasarkan tab aktif ──
  // Summary: restock-tbl-scroll harus overflow:visible supaya sum-list-zone
  // jadi satu-satunya scroll boundary (iOS Safari nested flex scroll fix)
  const scrollEl = document.getElementById('restock-tbl-scroll');
  if (_restockActiveTab === 'SUMMARY') {
    if (scrollEl) {
      scrollEl.style.overflowY = 'visible';
      scrollEl.style.overflowX = 'visible';
      scrollEl.style.overflow  = 'visible';
    }
    body.style.height   = '100%';
    body.style.overflow = 'hidden';
    body.innerHTML = renderSummary(bossList, bossSorted, fmtRp, clearanceList, bannerKritis, zombieList, modalPerSupplier);
    _sumDualMode = 'segera';
    // Init swipe-to-collapse minicard — identik dengan kas.js (3 zona swipe)
    (function() {
      var cardsEl  = document.getElementById('sum-cards-wrap');
      var listZone = document.getElementById('sum-list-zone');
      var header   = document.getElementById('sum-dual-header');
      if (!cardsEl) return;
      // Swipe di minicard sendiri
      initSwipeCollapse(cardsEl, cardsEl, 40, 'sum-cards-collapsed');
      // Swipe di header "Order Sekarang" juga
      if (header) initSwipeCollapse(header, cardsEl, 40, 'sum-cards-collapsed');
      // CATATAN: list zone TIDAK pakai initSwipeCollapse lagi —
      // diganti initSumCardsScrollCollapse (scroll-based collapse + double-swipe expand)
    })();
    // Poin 1+2: scroll collapse + double-swipe expand
    initSumCardsScrollCollapse();
    // Swipe horizontal ganti slide (Supplier/Order/Naik) — portrait only
    if (window.innerWidth < 768) _initRestockSummarySwipe();
  } else {
    // Supplier tab: restock-tbl-scroll harus overflow:visible
    // supaya sup-tbl-wrap jadi scroll container sendiri
    // dan thead sticky bisa referensi ke sup-tbl-wrap (iOS Safari fix)
    if (scrollEl) {
      scrollEl.style.overflowY = 'visible';
      scrollEl.style.overflowX = 'visible';
      scrollEl.style.overflow  = 'visible';
    }
    body.style.height   = '100%';
    body.style.overflow = 'hidden';
    const bossData = bossList[_restockActiveTab];
    if (!bossData) return;
    body.innerHTML = renderSupplierFull(_restockActiveTab, bossData, fmtRp);
  }

  if (typeof rerenderUI === 'function') rerenderUI(document.getElementById('page-restock'));
}

function restockSwitchTab(boss) {
  _restockActiveTab = boss;
  renderRestockTabs();
  var sc = document.getElementById('restock-tbl-scroll');
  if (sc) sc.scrollTop = 0;
}

// ── Dropdown toggle ──
function restockDropdownToggle(e) {
  e.stopPropagation();
  var btn  = document.getElementById('restock-tab-dropdown-btn');
  var menu = document.getElementById('restock-tab-dropdown-menu');
  var chevron = document.getElementById('restock-tab-dropdown-chevron');
  if (!menu) return;
  var isOpen = menu.style.display !== 'none';
  if (isOpen) {
    menu.style.display = 'none';
    if (chevron) chevron.style.transform = '';
  } else {
    // Posisi fixed: pakai btn jika visible, fallback ke tombol yang diklik (laptop mode)
    var anchorBtn = (btn && btn.getBoundingClientRect().width > 0) ? btn : e.currentTarget;
    var rect = anchorBtn.getBoundingClientRect();
    menu.style.display = 'block';
    // Hitung max-height agar tidak keluar bawah viewport
    var spaceBelow = window.innerHeight - rect.bottom - 10;
    menu.style.maxHeight = Math.min(spaceBelow, window.innerHeight * 0.6) + 'px';
    menu.style.top  = (rect.bottom + 6) + 'px';
    menu.style.right = (window.innerWidth - rect.right) + 'px';
    menu.style.left = 'auto';
    if (chevron) chevron.style.transform = 'rotate(180deg)';
    // Close saat touch di luar
    setTimeout(function() {
      document.addEventListener('touchstart', restockDropdownOutside, { once: true, passive: true });
      document.addEventListener('mousedown', restockDropdownOutside, { once: true });
    }, 10);
  }
}
function restockDropdownOutside(e) {
  var wrap = document.getElementById('restock-tab-dropdown-wrap');
  var menu = document.getElementById('restock-tab-dropdown-menu');
  // Jangan close jika touch di tombol atau di menu (menu sekarang di body, bukan di dalam wrap)
  if (wrap && wrap.contains(e.target)) return;
  if (menu && menu.contains(e.target)) return;
  restockDropdownClose();
}
function restockDropdownClose() {
  var menu = document.getElementById('restock-tab-dropdown-menu');
  var chevron = document.getElementById('restock-tab-dropdown-chevron');
  if (menu) menu.style.display = 'none';
  if (chevron) chevron.style.transform = '';
}

// ── Poin 1: Scroll list ke atas → collapse cards + banner ──
// ── Poin 2: USAP CEPAT 2X KE BAWAH di AREA DAFTAR (kolom data) → expand ──
// 8 Okt 2026: area usap dipindah dari sticky header (atas, susah dijangkau jempol) ke #sum-list-zone
// (daftar data, di bawah). Tiap usapan harus cepat (<250ms) & >=35px, jeda antar usapan <500ms —
// pola SAMA dengan Anggaran & Hutang. Usapan pelan / 1x tidak ngapa-ngapain, jadi scroll biasa aman.
// Listener di #sum-list-zone (elemen baru tiap renderSummary), bukan di header yang persisten →
// listener juga tidak numpuk tiap render.
function initSumCardsScrollCollapse() {
  var listZone = document.getElementById('sum-list-zone');
  var cardsWrap = document.getElementById('sum-cards-wrap');
  if (!listZone || !cardsWrap) return;

  // Poin 1: scroll list ke atas → collapse
  listZone.addEventListener('scroll', function() {
    if (listZone.scrollTop > 40) {
      if (!cardsWrap.classList.contains('sum-cards-collapsed')) {
        cardsWrap.classList.add('sum-cards-collapsed');
      }
    }
  }, { passive: true });

  // Poin 2: usap cepat 2x ke bawah di daftar → expand
  var _startY = 0, _startX = 0, _startT = 0, _lastQuick = 0, _trk = false;

  listZone.addEventListener('touchstart', function(e) {
    if (e.target.closest('button') || e.target.closest('input') || e.target.closest('select')) return;
    if (!cardsWrap.classList.contains('sum-cards-collapsed')) return; // minicard sudah terbuka, tidak perlu
    _startY = e.touches[0].clientY;
    _startX = e.touches[0].clientX;
    _startT = Date.now();
    _trk = true;
  }, { passive: true });

  listZone.addEventListener('touchend', function(e) {
    if (!_trk) return;
    _trk = false;
    if (!cardsWrap.classList.contains('sum-cards-collapsed')) return;
    var dy = e.changedTouches[0].clientY - _startY;
    var dx = e.changedTouches[0].clientX - _startX;
    var dt = Date.now() - _startT;
    if (Math.abs(dx) > Math.abs(dy)) return;      // geser horizontal = ganti slide Supplier/Order/Naik
    if (dy > 35 && dt < 250) {                    // usap bawah & cepat
      var now = Date.now();
      if (now - _lastQuick < 500) {
        cardsWrap.classList.remove('sum-cards-collapsed');
        listZone.scrollTop = 0;
        _lastQuick = 0;
      } else {
        _lastQuick = now;
      }
    }
  }, { passive: true });
}

// ── Helper: ikon tren ──
function trenIcon(tren) {
  if (tren === 'naik')  return '<span title="Tren naik 7 hari terakhir" style="color:var(--ok);font-size:13px">↑</span>';
  if (tren === 'turun') return '<span title="Tren turun 7 hari terakhir" style="color:var(--danger);font-size:13px">↓</span>';
  if (tren === 'baru')  return '<span title="Mulai terjual 7 hari terakhir" style="color:var(--warn);font-size:11px">★</span>';
  return '<span style="color:var(--ink3);font-size:11px">→</span>';
}


function sisaBadge(sisa) {
  if (sisa === null)  return '<span style="color:var(--ink3);font-size:10px">—</span>';
  if (sisa <= 0)      return `<span style="color:var(--danger);font-weight:700">${sisa} ⚠️</span>`;
  if (sisa <= 3)      return `<span style="color:var(--danger)">${sisa}</span>`;
  if (sisa <= 8)      return `<span style="color:var(--warn)">${sisa}</span>`;
  return `<span style="color:var(--ink2)">${sisa}</span>`;
}

// ── Summary dual toggle: Order Sekarang ↔ Naik Daun ──
// ── Minicard collapse toggle ──

var _sumDualMode = 'segera'; // 'segera' | 'naik' | 'supplier'
var _sumSwipeOrder = ['supplier', 'segera', 'naik']; // urutan slide: 1.Supplier 2.Order 3.Naik
var _sumSwipeHints = [
  'geser → Order',
  '← Supplier &nbsp;&middot;&nbsp; geser → Naik',
  '← Order'
];

function sumTabSwitch(mode) {
  _sumDualMode = mode;
  const idx  = _sumSwipeOrder.indexOf(mode);
  const list = document.getElementById('sum-dual-list');
  const zone = document.getElementById('sum-list-zone');
  if (!list) return;

  const cfg = {
    segera:   window._sumSegeraHtml       || '<div style="color:var(--ink3);padding:10px 0">Semua stok aman 👌</div>',
    naik:     window._sumNaikHtml         || '<div style="color:var(--ink3);padding:10px 0">Belum ada tren naik</div>',
    supplier: window._sumSupplierListHtml || '<div style="color:var(--ink3);padding:10px 0">Belum ada data supplier</div>',
  };

  // Dot indikator (bold point) — aktifkan sesuai posisi slide
  document.querySelectorAll('.rs-dot').forEach(function(d) {
    d.classList.toggle('active', d.dataset.mode === mode);
  });
  const hintEl = document.getElementById('rs-swipe-hint');
  if (hintEl) hintEl.innerHTML = _sumSwipeHints[idx] || '';

  // 8 Okt 2026: panel berwarna memanjang sampai bawah — merah (Order), hijau (Naik), tanpa panel (Supplier)
  list.className = mode === 'segera' ? 'rs-col-fill rs-col-red' : mode === 'naik' ? 'rs-col-fill rs-col-green' : '';
  list.innerHTML = cfg[mode];
  if (zone) zone.scrollTop = 0; // reset scroll biar slide baru mulai dari atas
}

// Swipe horizontal di area list Summary (portrait) untuk ganti slide —
// pakai gesture di elemen scroll YANG SAMA (#sum-list-zone), bukan translateX
// track terpisah, supaya fitur scroll-to-collapse header (initSumCardsScrollCollapse,
// listen scrollTop #sum-list-zone) tetap jalan normal & tidak kesenggol.
function _initRestockSummarySwipe() {
  var zone = document.getElementById('sum-list-zone');
  if (!zone || zone._rsSwipeInited) return;
  zone._rsSwipeInited = true;
  var startX = 0, startY = 0, startT = 0, isDragging = false, isHoriz = null;

  zone.addEventListener('touchstart', function(e) {
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    startT = Date.now();
    isDragging = true;
    isHoriz = null;
  }, { passive: true });

  zone.addEventListener('touchmove', function(e) {
    if (!isDragging) return;
    var dx = e.touches[0].clientX - startX;
    var dy = e.touches[0].clientY - startY;
    if (isHoriz === null && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
      isHoriz = Math.abs(dx) > Math.abs(dy);
    }
    if (isHoriz) e.preventDefault(); // cuma cegah scroll vertikal saat geser horizontal
  }, { passive: false });

  zone.addEventListener('touchend', function(e) {
    if (!isDragging) return;
    isDragging = false;
    if (!isHoriz) return;
    var dx = e.changedTouches[0].clientX - startX;
    var dt = Date.now() - startT;
    var isFlick = Math.abs(dx) / Math.max(dt, 1) > 0.3;
    var idx = _sumSwipeOrder.indexOf(_sumDualMode);
    if ((dx < -40 || (isFlick && dx < 0)) && idx < _sumSwipeOrder.length - 1) sumTabSwitch(_sumSwipeOrder[idx + 1]);
    else if ((dx > 40 || (isFlick && dx > 0)) && idx > 0) sumTabSwitch(_sumSwipeOrder[idx - 1]);
  }, { passive: true });

  zone.addEventListener('touchcancel', function() { isDragging = false; isHoriz = null; }, { passive: true });
}

function prioritasBadge(p) {
  if (p === 'SEGERA') return '<span style="font-size:10px;font-weight:700;padding:2px 7px;border-radius:3px;background:rgba(224,82,82,0.15);color:var(--danger);border:1px solid var(--danger)">SEGERA</span>';
  if (p === 'TUNDA')  return '<span style="font-size:10px;font-weight:700;padding:2px 7px;border-radius:3px;background:rgba(80,80,96,0.3);color:var(--ink3);border:1px solid var(--ink3)">TUNDA</span>';
  return '<span style="font-size:10px;font-weight:700;padding:2px 7px;border-radius:3px;background:rgba(230,168,23,0.12);color:var(--warn);border:1px solid var(--warn)">PERLU</span>';
}

function dosBadge(dos, lead_time) {
  if (dos === null) return '<span style="color:var(--ink3)">—</span>';
  if (dos <= lead_time) return '<b style="color:var(--danger)">' + dos + ' hr</b>';
  if (dos <= 14)        return '<b style="color:var(--warn)">'   + dos + ' hr</b>';
  return '<span style="color:var(--ink2)">' + dos + ' hr</span>';
}

// ── Tab Summary ──
// ─── RE-STOCK LAPTOP: master-detail (pola Clearance Monitor) ──────────────
// 10 Okt 2026: Order Sekarang & Lagi Naik di laptop pakai pola yang SAMA dengan
// Clearance Monitor: kiri = daftar SKU induk (katalog), klik → kanan = SKU variasi
// (SISA · HABIS · ORDER). Bukan bottom-sheet/picker lagi. Mobile tetap list & sheet lama.
var _rsMdSel = { segera: 0, naik: 0 };   // index induk yang sedang dibuka per kolom

(function() {
  if (document.getElementById('rsm-style')) return;
  var st = document.createElement('style');
  st.id = 'rsm-style';
  st.textContent = [
    '#sum-split-zone{gap:14px;padding:0 14px 14px}',
    '#sum-top-zone .sum-header-laptop{display:none !important}',
    '.rsm-col{-webkit-flex:1 1 0;flex:1 1 0;min-width:0;min-height:0;display:flex;flex-direction:column;border:1.5px solid var(--ovl-0_06);border-radius:8px;background:var(--cream2);overflow:hidden}',
    '.rsm-title{-webkit-flex-shrink:0;flex-shrink:0;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;border-bottom:1px solid var(--ovl-0_06)}',
    '.rsm-title i{margin-right:6px}',
    '.rsm-sub{font-weight:400;text-transform:none;letter-spacing:0;font-size:12px;color:var(--ink3);white-space:nowrap}',
    '.rsm-wrap{-webkit-flex:1 1 0;flex:1 1 0;min-height:0;display:flex;flex-direction:row}',
    '.rsm-induk{-webkit-flex:0 0 46%;flex:0 0 46%;min-width:0;min-height:0;overflow-y:auto;border-right:1px solid var(--ovl-0_06);scrollbar-width:thin}',
    '.rsm-detail{-webkit-flex:1 1 0;flex:1 1 0;min-width:0;min-height:0;display:flex;flex-direction:column}',
    '.rsm-dhead{-webkit-flex-shrink:0;flex-shrink:0;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;border-bottom:1px solid var(--ovl-0_06);background:var(--ovl-0_04)}',
    '.rsm-dtitle{font-weight:700;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}',
    '.rsm-dmetric{font-size:12px;color:var(--ink3);white-space:nowrap}',
    '.rsm-dmetric b{font-size:18px;font-weight:800;color:var(--ink);margin:0 3px 0 6px;font-variant-numeric:tabular-nums}',
    '.rsm-dbody{-webkit-flex:1 1 0;flex:1 1 0;min-height:0;overflow-y:auto}',
    '.rsm-tbl{width:100%;border-collapse:collapse;font-size:13px}',
    '.rsm-tbl th{position:sticky;top:0;z-index:1;background:var(--cream2);font-size:10.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--ink3);text-align:left;padding:7px 10px;border-bottom:1px solid var(--ovl-0_06)}',
    '.rsm-tbl td{padding:8px 10px;border-bottom:1px solid var(--ovl-0_04);vertical-align:top}',
    '.rsm-tbl .c-n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}',
    '.rsm-induk-row{cursor:pointer}',
    '.rsm-induk-row:hover td{background:var(--ovl-0_04)}',
    '.rsm-induk-row.rsm-sel td{background:var(--ovl-0_06)}',
    '.rsm-induk-row.rsm-sel td:first-child{box-shadow:inset 3px 0 0 var(--accent)}',
    '.rsm-induk-name{display:block;font-weight:700;color:var(--ink)}',
    '.rsm-induk-sub{display:block;margin-top:2px;font-size:11px;color:var(--ink3)}',
    '.rsm-empty{padding:18px 14px;font-size:13px;color:var(--ink3);font-style:italic}',
    '.rsm-foot{-webkit-flex-shrink:0;flex-shrink:0;padding:7px 14px;font-size:12px;color:var(--ink3);text-align:right;border-top:1px solid var(--ovl-0_06)}'
  ].join('\n');
  document.head.appendChild(st);
})();

function _rsMdIsHabis(r) { return r.sisa_stok !== null && r.sisa_stok <= 0; }

// Satu kolom (Order Sekarang / Lagi Naik) = master (kiri) + detail (kanan)
function _rsMdColHtml(side, groups) {
  var isSegera = side === 'segera';
  var accent   = isSegera ? 'var(--danger)' : 'var(--ok)';
  var titleTxt = isSegera
    ? '<span style="color:' + accent + '"><i class="ti ti-urgent"></i>Order Sekarang</span>'
    : '<span style="color:' + accent + '"><i class="ti ti-trending-up"></i>Lagi Naik</span>';
  var totalSku = groups.reduce(function(s, g) { return s + g.items.length; }, 0);
  var head = '<div class="rsm-title">' + titleTxt
    + '<span class="rsm-sub">' + totalSku + ' SKU</span></div>';
  var idAttr = ' id="rsm-col-' + side + '"';

  if (!groups.length) {
    return '<div class="rsm-col"' + idAttr + '>' + head
      + '<div class="rsm-empty">' + (isSegera ? 'Semua stok aman 👌' : 'Belum ada tren naik') + '</div></div>';
  }

  var sel = Math.min(Math.max(0, _rsMdSel[side] || 0), groups.length - 1);
  _rsMdSel[side] = sel;
  var g = groups[sel];

  // ── Master: SKU induk ──
  var indukHead = isSegera
    ? '<tr><th>Katalog</th><th class="c-n">SKU</th><th class="c-n">Habis</th><th class="c-n">Order</th></tr>'
    : '<tr><th>Katalog</th><th class="c-n">SKU</th><th class="c-n">Order</th></tr>';
  var indukRows = groups.map(function(gr, i) {
    var qty = gr.items.reduce(function(sm, r) { return sm + (r.qty_order || 0); }, 0);
    var habisN = gr.items.filter(_rsMdIsHabis).length;
    var cells = isSegera
      ? '<td class="c-n">' + gr.items.length + '</td>'
        + '<td class="c-n" style="color:' + (habisN > 0 ? 'var(--danger)' : 'var(--ink3)') + '">' + habisN + '</td>'
        + '<td class="c-n" style="color:var(--warn);font-weight:700">' + qty + ' pcs</td>'
      : '<td class="c-n">' + gr.items.length + '</td>'
        + '<td class="c-n" style="color:var(--warn);font-weight:700">' + qty + ' pcs</td>';
    return '<tr class="rsm-induk-row' + (i === sel ? ' rsm-sel' : '') + '" onclick="rsMdPick(\'' + side + '\',' + i + ')">'
      + '<td><span class="rsm-induk-name">' + _rsEsc(gr.katalog) + '</span>'
      + '<span class="rsm-induk-sub">' + _rsEsc(gr.boss) + '</span></td>'
      + cells + '</tr>';
  }).join('');

  // ── Detail: SKU variasi dari induk terpilih ──
  var qtySel = g.items.reduce(function(sm, r) { return sm + (r.qty_order || 0); }, 0);
  var habisSel = g.items.filter(_rsMdIsHabis).length;
  var varHead = '<tr><th>SKU variasi</th><th class="c-n">Sisa</th><th class="c-n">Habis</th><th class="c-n">Order</th></tr>';
  var varRows = g.items.map(function(r) {
    var habisTxt = r.dos !== null && r.dos !== undefined ? r.dos + ' hr' : '—';
    var habisCol = (r.dos !== null && r.dos !== undefined && r.dos <= 7) ? 'var(--danger)' : 'var(--ink3)';
    return '<tr>'
      + '<td>' + _rsEsc(r.sku) + '</td>'
      + '<td class="c-n" style="color:' + (_rsMdIsHabis(r) ? 'var(--danger)' : 'var(--ink)') + ';font-weight:700">' + (r.sisa_stok === null ? '—' : r.sisa_stok) + '</td>'
      + '<td class="c-n" style="color:' + habisCol + '">' + habisTxt + '</td>'
      + '<td class="c-n" style="color:var(--warn);font-weight:700">' + (r.qty_order || 0) + ' pcs</td>'
      + '</tr>';
  }).join('');

  var detailHead = '<div class="rsm-dhead">'
    + '<div class="rsm-dtitle">' + _rsEsc(g.katalog) + '</div>'
    + '<div class="rsm-dmetric"><b>' + g.items.length + '</b>varian'
    + '<b>' + qtySel + '</b>pcs order'
    + (isSegera ? '<b style="color:var(--danger)">' + habisSel + '</b>habis' : '') + '</div>'
    + '</div>';

  return '<div class="rsm-col"' + idAttr + '>' + head
    + '<div class="rsm-wrap">'
    +   '<div class="rsm-induk"><table class="rsm-tbl"><thead>' + indukHead + '</thead><tbody>' + indukRows + '</tbody></table></div>'
    +   '<div class="rsm-detail">' + detailHead
    +     '<div class="rsm-dbody"><table class="rsm-tbl"><thead>' + varHead + '</thead><tbody>' + varRows + '</tbody></table></div>'
    +   '</div>'
    + '</div>'
    + '<div class="rsm-foot">' + groups.length + ' SKU induk · ' + totalSku + ' varian SKU</div>'
    + '</div>';
}

// Klik induk di kiri → ganti isi panel kanan kolom itu saja
function rsMdPick(side, i) {
  _rsMdSel[side] = i;
  var groups = (window._rsGroups && window._rsGroups[side]) || [];
  var col = document.getElementById('rsm-col-' + side);
  if (col && groups.length) col.outerHTML = _rsMdColHtml(side, groups);
}

function renderSummary(bossList, bossSorted, fmtRp, clearanceList, bannerKritis, zombieList, modalPerSupplier) {
  const grandBudget = bossSorted.reduce((s,b) => s + bossList[b].items.reduce((ss,r) => ss + r.nilai, 0), 0);
  const grandQty    = bossSorted.reduce((s,b) => s + bossList[b].items.reduce((ss,r) => ss + r.qty_order, 0), 0);
  const grandSKU    = bossSorted.reduce((s,b) => s + bossList[b].items.length, 0);
  const allItems    = bossSorted.flatMap(b => bossList[b].items.map(r => ({ ...r, _boss: b, _sup: bossList[b].sup })));

  // ── Klasifikasi + sort global per DoS (lintas semua boss) ──
  // Primary: sisa_stok ≤ 0 (habis) dulu, lalu DoS ascending
  const _sortByUrgency = (a, z) => {
    const aHabis = (a.sisa_stok !== null && a.sisa_stok <= 0) ? 0 : 1;
    const zHabis = (z.sisa_stok !== null && z.sisa_stok <= 0) ? 0 : 1;
    if (aHabis !== zHabis) return aHabis - zHabis;
    const aDos = a.dos !== null ? a.dos : 9999;
    const zDos = z.dos !== null ? z.dos : 9999;
    return aDos - zDos;
  };
  const segera  = allItems.filter(r => r.prioritas === 'SEGERA').sort(_sortByUrgency);
  const perlu   = allItems.filter(r => r.prioritas === 'PERLU').sort(_sortByUrgency);
  const tunda   = allItems.filter(r => r.prioritas === 'TUNDA');
  const skuNaik = allItems.filter(r => r.tren === 'naik' || r.tren === 'baru');

  // ── Deadline order: SKU dengan DoS paling pendek ──
  const dosSorted = allItems.filter(r => r.dos !== null).sort((a,z) => a.dos - z.dos);
  const deadlineSku = dosSorted[0] || null;

  // ── Deadline warning — dideklarasi dulu sebelum cards ──
  const deadlineBar = deadlineSku ? (() => {
    const dos = deadlineSku.dos;
    const color = dos <= 3 ? 'var(--danger)' : dos <= 7 ? 'var(--warn)' : 'var(--ok)';
    const msg = dos <= 0
      ? `<b style="color:var(--danger)">${deadlineSku.sku}</b> sudah HABIS — order sekarang juga!`
      : dos <= deadlineSku._sup.lead_time
      ? `<b style="color:var(--danger)">${deadlineSku.sku}</b> habis dalam <b>${dos} hari</b> — lebih cepat dari lead time supplier!`
      : `SKU paling kritis: <b style="color:${color}">${deadlineSku.sku}</b> — sisa stok cukup <b>${dos} hari</b>`;
    return `
      <div style="display:flex;align-items:center;gap:10px;padding:10px 14px;margin-bottom:8px;
                  background:rgba(224,82,82,0.06);border-radius:6px;border-left:3px solid ${color}">
        <i class="ti ti-alarm" style="color:${color};font-size:16px;flex-shrink:0"></i>
        <span style="font-size:13px;color:var(--ink2)">${msg}</span>
      </div>`;
  })() : '';

  // ── Minicard — bannerKritis + deadlineBar ikut collapse bersama cards ──
  const cards = `
    <div id="sum-cards-wrap" style="margin-bottom:4px;padding-bottom:8px;border-bottom:1px solid var(--ovl-0_06)">
      <div id="sum-cards-inner" style="overflow:hidden;transition:max-height .3s ease,opacity .3s ease;max-height:600px;opacity:1">
        ${bannerKritis ? '<div style="margin-bottom:8px">' + bannerKritis + '</div>' : ''}
        ${deadlineBar}
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:4px 0 2px" class="sum-cards-grid">
          <div style="background:rgba(224,82,82,0.08);border:1.5px solid var(--danger);border-radius:8px;padding:12px 10px;min-width:0">
            <div style="font-size:9px;font-weight:700;color:var(--danger);text-transform:uppercase;letter-spacing:.06em;margin-bottom:4px;white-space:nowrap">⚡ Order Kini</div>
            <div style="font-size:28px;font-weight:700;color:var(--danger);line-height:1">${segera.length}</div>
            <div style="font-size:10px;color:var(--ink3);margin-top:4px">SKU kritis</div>
          </div>
          <div style="background:rgba(230,168,23,0.08);border:1.5px solid var(--warn);border-radius:8px;padding:12px 10px;min-width:0">
            <div style="font-size:9px;font-weight:700;color:var(--warn);text-transform:uppercase;letter-spacing:.06em;margin-bottom:4px;white-space:nowrap">📋 Perlu Order</div>
            <div style="font-size:28px;font-weight:700;color:var(--warn);line-height:1">${perlu.length}</div>
            <div style="font-size:10px;color:var(--ink3);margin-top:4px">SKU segera</div>
          </div>
          <div style="background:rgba(46,204,122,0.08);border:1.5px solid var(--ok);border-radius:8px;padding:12px 10px;min-width:0">
            <div style="font-size:9px;font-weight:700;color:var(--ok);text-transform:uppercase;letter-spacing:.06em;margin-bottom:4px;white-space:nowrap">💰 Total Order</div>
            <div style="font-size:28px;font-weight:700;color:var(--ok);line-height:1">${grandQty}</div>
            <div style="font-size:10px;color:var(--ink3);margin-top:4px">pcs · ${grandSKU} SKU</div>
          </div>
          <div style="background:rgba(24,95,165,0.08);border:1.5px solid rgba(24,95,165,0.4);border-radius:8px;padding:12px 10px;min-width:0">
            <div style="font-size:9px;font-weight:700;color:#5ba3e0;text-transform:uppercase;letter-spacing:.06em;margin-bottom:4px;white-space:nowrap">💳 Total Budget</div>
            <div style="font-size:16px;font-weight:700;color:#5ba3e0;line-height:1.2;word-break:break-all">${fmtRp(grandBudget)}</div>
            <div style="font-size:10px;color:var(--ink3);margin-top:4px">${grandQty}pcs · ${grandSKU} SKU</div>
          </div>
        </div>
      </div>
    </div>`;

  // ── SKU SEGERA + Naik Daun — toggle, default Order Sekarang ──

  // ── 8 Okt 2026: daftar Order Sekarang & Lagi Naik ditampilkan per SKU INDUK (katalog) ──
  // Satu baris = satu SKU Induk (+ supplier-nya). Klik → bottom-sheet ala komen Instagram
  // berisi SKU variasi yang harus di-restock (rsSheetOpen). Urutan group = kemunculan pertama
  // di list yang sudah diurut urgensi, jadi induk paling mendesak tetap di atas.
  const _rsGroupBy = (list) => {
    const map = new Map();
    list.forEach(r => {
      const k = (r.katalog || '—') + '|' + r._boss;
      if (!map.has(k)) map.set(k, { katalog: r.katalog || '—', boss: r._boss, items: [] });
      map.get(k).items.push(r);
    });
    return Array.from(map.values());
  };
  const _isHabis = r => r.sisa_stok !== null && r.sisa_stok <= 0;
  const segeraGroups = _rsGroupBy(segera);
  const naikGroups   = _rsGroupBy(skuNaik);
  window._rsGroups = { segera: segeraGroups, naik: naikGroups };

  const _renderSegeraList = () => segeraGroups.length ? `
    <div style="display:flex;flex-direction:column;gap:5px">
      ${segeraGroups.map((g, i) => {
        const habisN = g.items.filter(_isHabis).length;
        const qty    = g.items.reduce((sm, r) => sm + (r.qty_order || 0), 0);
        return `
        <div style="display:flex;align-items:center;gap:8px;padding:8px 10px;background:rgba(224,82,82,0.06);border:1px solid rgba(224,82,82,0.2);border-radius:6px;cursor:pointer" onclick="rsSheetOpen('segera', ${i})">
          <div style="flex:1;min-width:0">
            <div style="font-size:13px;font-weight:700;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${_rsEsc(g.katalog)}</div>
            <div style="font-size:11px;color:var(--ink3)"><b>${_rsEsc(g.boss)}</b></div>
          </div>
          <div style="text-align:right;flex-shrink:0;line-height:1.4">
            <div style="font-size:10px;color:var(--ink3)">sku · habis · order</div>
            <div style="font-size:12px;font-weight:700">
              <span style="color:var(--ink)">${g.items.length}</span>
              <span style="color:var(--ink3)"> · </span>
              <span style="color:${habisN > 0 ? 'var(--danger)' : 'var(--ink3)'}">${habisN}</span>
              <span style="color:var(--ink3)"> · </span>
              <span style="color:var(--warn)">${qty}pcs</span>
            </div>
          </div>
          <i class="ti ti-chevron-right" style="color:var(--ink3);flex-shrink:0;font-size:13px"></i>
        </div>`;
      }).join('')}
    </div>` : '<div style="color:var(--ink3);font-size:13px;padding:10px 0">Semua stok aman 👌</div>';

  const _renderNaikList = () => naikGroups.length ? `
    <div style="display:flex;flex-direction:column;gap:5px">
      ${naikGroups.map((g, i) => {
        const qty = g.items.reduce((sm, r) => sm + (r.qty_order || 0), 0);
        return `
        <div style="display:flex;align-items:center;gap:8px;padding:8px 10px;background:rgba(46,204,122,0.06);border:1px solid rgba(46,204,122,0.2);border-radius:6px;cursor:pointer" onclick="rsSheetOpen('naik', ${i})">
          <div style="flex:1;min-width:0">
            <div style="font-size:13px;font-weight:700;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${_rsEsc(g.katalog)}</div>
            <div style="font-size:11px;color:var(--ink3)"><b>${_rsEsc(g.boss)}</b></div>
          </div>
          <div style="text-align:right;flex-shrink:0;line-height:1.4">
            <div style="font-size:10px;color:var(--ink3)">sku · order</div>
            <div style="font-size:12px;font-weight:700">
              <span style="color:var(--ok)">${g.items.length}</span>
              <span style="color:var(--ink3)"> · </span>
              <span style="color:var(--warn)">${qty}pcs</span>
            </div>
          </div>
          <i class="ti ti-chevron-right" style="color:var(--ink3);flex-shrink:0;font-size:13px"></i>
        </div>`;
      }).join('')}
    </div>` : '<div style="color:var(--ink3);font-size:13px;padding:10px 0">Belum ada tren naik</div>';

  // Pre-render list HTML — harus sebelum template string return
  const _segeraHtml = _renderSegeraList();
  const _naikHtml   = _renderNaikList();
  window._sumSegeraHtml = _segeraHtml;
  window._sumNaikHtml   = _naikHtml;


  // ── Tabel per supplier (ringkas) ──
  const rows = bossSorted.map(boss => {
    const { items, sup } = bossList[boss];
    const totalQty    = items.reduce((s,r) => s + r.qty_order, 0);
    const totalNilai  = items.reduce((s,r) => s + r.nilai, 0);
    const budgetSisa  = sup.budget ? sup.budget - totalNilai : null;
    const segeraN     = items.filter(r => r.prioritas === 'SEGERA').length;
    const perluN      = items.filter(r => r.prioritas === 'PERLU').length;
    const tundaN      = items.filter(r => r.prioritas === 'TUNDA').length;

    const prioritasCell = [
      segeraN ? `<span style="color:var(--danger);font-weight:700">${segeraN} segera</span>` : '',
      perluN  ? `<span style="color:var(--warn)">${perluN} perlu</span>` : '',
      tundaN  ? `<span style="color:var(--ink3)">${tundaN} tunda</span>` : '',
    ].filter(Boolean).join(' · ');

    const budgetCell = sup.budget
      ? `${fmtRp(sup.budget)} <span style="font-size:11px;color:${budgetSisa >= 0 ? 'var(--ok)' : 'var(--danger)'}">(${budgetSisa >= 0 ? 'sisa ' + fmtRp(budgetSisa) : 'over ' + fmtRp(Math.abs(budgetSisa))})</span>`
      : `<span style="color:var(--ink3)">—</span>`;

    return `
      <tr>
        <td>
          <b style="cursor:pointer;color:var(--ink)" onclick="restockSwitchTab('${boss}')">${boss}</b>
          <div style="font-size:11px;color:var(--ink3)">LT ${sup.lead_time}h · min ${sup.min_order}pcs${sup.catatan ? ' · ' + sup.catatan : ''}</div>
        </td>
        <td style="text-align:center;font-size:13px">${prioritasCell || '—'}</td>
        <td style="text-align:center;font-weight:700;color:var(--warn)">${totalQty} pcs</td>
        <td style="text-align:right;font-weight:700;color:var(--ok)">${fmtRp(totalNilai)}</td>
        <td style="text-align:right;font-size:12px">${budgetCell}</td>
        <td style="text-align:center">
          <button class="btn btn-sm" onclick="restockSwitchTab('${boss}')" style="font-size:11px">Detail →</button>
        </td>
      </tr>`;
  }).join('');


  // ── Nilai Stok per Supplier — total + breakdown berapa % yang mandeg ──
  const grandNilaiSemuaSupplier = (modalPerSupplier || []).reduce((s, m) => s + m.nilai, 0);
  const modalSupplierBlock = (modalPerSupplier && modalPerSupplier.length) ? `
    <div style="margin-top:16px;padding:12px 16px;background:var(--cream2);border-radius:6px;border-left:3px solid #5ba3e0">
      <div style="font-size:13px;font-weight:700;color:var(--ink2);margin-bottom:8px;display:flex;align-items:center;gap:6px">
        <i class="ti ti-building-warehouse"></i> Nilai Stok per Supplier
        <span style="font-size:11px;font-weight:400;color:var(--ink3);margin-left:auto">Total: ${fmtRp(grandNilaiSemuaSupplier)}</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:18px">
        ${modalPerSupplier.slice(0, 8).map((m, i) => {
          const pctOfGrand = grandNilaiSemuaSupplier > 0 ? Math.round((m.nilai / grandNilaiSemuaSupplier) * 100) : 0;
          const pctMandeg  = m.nilai > 0 ? Math.round((m.nilaiMandeg / m.nilai) * 100) : 0;
          return `
          <div style="cursor:pointer;padding-bottom:14px;${i < modalPerSupplier.slice(0, 8).length - 1 ? 'border-bottom:1px solid var(--ovl-0_06)' : ''}" onclick="restockSwitchTab('${m.boss}')">
            <div style="display:flex;align-items:center;gap:8px">
              <div style="font-size:12px;font-weight:700;color:var(--ink3);width:16px;flex-shrink:0">${i + 1}</div>
              <div style="flex:1;min-width:0;font-size:14px;font-weight:700;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${m.boss}</div>
              <div style="font-size:13px;font-weight:700;color:#5ba3e0;text-align:right;flex-shrink:0">${fmtRp(m.nilai)}</div>
            </div>
            <div style="font-size:11px;color:var(--ink3);margin:2px 0 0 24px">${m.sku} SKU · ${m.pcs} pcs · ${pctOfGrand}% dari total</div>
            <div style="display:flex;height:5px;border-radius:2px;overflow:hidden;background:rgba(46,204,122,0.15);margin:8px 0 5px 24px">
              <div style="width:${100 - pctMandeg}%;background:var(--ok)"></div>
              <div style="width:${pctMandeg}%;background:var(--warn)"></div>
            </div>
            ${pctMandeg > 0 ? `<div style="font-size:10px;color:var(--warn);margin-left:24px">⚠️ ${pctMandeg}% (${fmtRp(m.nilaiMandeg)}) mandeg — dead/zombie</div>` : ''}
          </div>`;
        }).join('')}
      </div>
    </div>` : '';
  window._sumSupplierListHtml = modalSupplierBlock;

  // ── Clearance ──
  const clearanceBlock = (clearanceList && clearanceList.length) ? `
    <div style="margin-top:16px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;padding:12px 16px;background:var(--cream2);border-radius:6px;border-left:3px solid var(--ink3)">
      <div>
        <div style="font-size:13px;font-weight:700;color:var(--ink2);margin-bottom:3px"><i class="ti ti-tag"></i> Clearance Monitor</div>
        <div style="font-size:12px;color:var(--ink3)">${clearanceList.length} SKU non-aktif · Modal tertahan: <b style="color:var(--warn)">${fmtRp(clearanceList.reduce((s,r) => s + r.nilai, 0))}</b></div>
      </div>
      <button class="btn btn-sm" onclick="gotoPage('clearance',null)" style="font-size:12px"><i class="ti ti-tag"></i> Lihat Clearance</button>
    </div>` : '';

  // ── Zombie section ──
  const zombieBlock = (zombieList && zombieList.length) ? `
    <div style="margin-top:12px;padding:10px 14px;background:rgba(80,80,96,0.1);border:1.5px solid var(--ink3);border-radius:6px">
      <div style="font-size:12px;font-weight:700;color:var(--ink3);margin-bottom:6px">
        ⛔ SKU Zombie Diabaikan (${zombieList.length} SKU) — tidak pernah laku >90hr
        <span style="font-size:11px;font-weight:400;margin-left:8px">Pertimbangkan discontinue</span>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:6px">
        ${zombieList.map(z => `<span style="font-size:11px;padding:2px 8px;border:1px solid var(--ink3);color:var(--ink3);border-radius:3px">${z.sku}</span>`).join('')}
      </div>
    </div>` : '';

  return `
    <!-- ZONA ATAS: fixed, tidak scroll -->
    <div id="sum-top-zone" style="-webkit-flex-shrink:0;flex-shrink:0;padding:10px 14px 0;background:var(--cream2)">
      ${cards}
      ${(segera.length || skuNaik.length || (modalPerSupplier && modalPerSupplier.length)) ? `
      <div style="padding:8px 0 8px;border-top:1px solid var(--ovl-0_06)">
        <!-- Portrait: dot indicator + swipe hint (geser, bukan tombol) -->
        <div class="sum-header-portrait" style="display:flex;align-items:center;gap:6px;padding:2px 2px 0">
          <span class="rs-dot" data-mode="supplier" onclick="sumTabSwitch('supplier')"></span>
          <span class="rs-dot active" data-mode="segera" onclick="sumTabSwitch('segera')"></span>
          <span class="rs-dot" data-mode="naik" onclick="sumTabSwitch('naik')"></span>
          <span class="rs-swipe-hint" id="rs-swipe-hint">← Supplier &nbsp;&middot;&nbsp; geser → Naik</span>
        </div>
        <!-- Laptop: judul tiga kolom -->
        <div class="sum-header-laptop" style="display:none;width:100%;align-items:center;gap:0">
          <div style="flex:1;font-size:12px;font-weight:700;color:var(--danger);text-transform:uppercase;letter-spacing:.08em;display:flex;align-items:center;gap:6px">
            <i class="ti ti-urgent"></i> Order Sekarang — ${segera.length} SKU
          </div>
          <div style="flex:1;font-size:12px;font-weight:700;color:var(--ok);text-transform:uppercase;letter-spacing:.08em;display:flex;align-items:center;gap:6px;padding-left:12px;border-left:1px solid var(--ovl-0_06)">
            <i class="ti ti-trending-up"></i> Lagi Naik — ${skuNaik.length} SKU
          </div>
        </div>
      </div>` : ''}
    </div>
    <!-- Portrait: single list dengan 3-tab switcher -->
    <div id="sum-list-zone" class="sum-list-portrait" style="-webkit-flex:1 1 0;flex:1 1 0;min-height:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:none;-webkit-overflow-scrolling:touch;padding:0 14px 16px">
      <div id="sum-dual-list" class="rs-col-fill rs-col-red">${_segeraHtml}</div>
    </div>
    <!-- Laptop: dua kolom side-by-side (Order Sekarang · Lagi Naik). Nilai Stok per Supplier pindah ke Stok Produk (10 Okt 2026). -->
    <div id="sum-split-zone" class="sum-list-laptop" style="display:none;-webkit-flex:1 1 0;flex:1 1 0;min-height:0;">
      ${_rsMdColHtml('segera', segeraGroups)}
      ${_rsMdColHtml('naik', naikGroups)}
    </div>
    <!-- Clearance + Zombie monitor — di luar scroll zone, padding bawah -->
    <div style="padding:0 14px 16px;flex-shrink:0">
      ${clearanceBlock}
      ${zombieBlock}
    </div>`;
}

// ── BOTTOM-SHEET VARIASI (ala komen Instagram) — 8 Okt 2026 ──
// Pola dari mi-sheet di clearance-induk.js (salinan sendiri, id/class sendiri: rs-*). Elemen dibuat lewat JS
// & ditempel ke <body> (position:fixed, jadi gak ketiban overflow/transform halaman). HP: penuh di bawah;
// laptop: selebar maks 480px di tengah bawah. Ketuk variasi → tutup sheet & buka tab supplier-nya.
function _rsEsc(v) {
  return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _rsEnsureSheet() {
  if (document.getElementById('rs-sheet')) return;
  const st = document.createElement('style');
  st.id = 'rs-sheet-style';
  st.textContent = `
    #rs-sheet-overlay { display:none; position:fixed; inset:0; z-index:700; touch-action:none; background:rgba(0,0,0,.55); backdrop-filter:blur(2px); -webkit-backdrop-filter:blur(2px); }
    #rs-sheet-overlay.open { display:block; }
    #rs-sheet { position:fixed; left:0; right:0; bottom:0; margin:0 auto; max-width:480px; z-index:701; background:var(--cream2); border-radius:20px 20px 0 0;
      transform:translateY(100%); transition:transform .28s cubic-bezier(.4,0,.2,1); padding-bottom:env(safe-area-inset-bottom,16px);
      height:min(86vh,760px); max-height:86vh; display:none; flex-direction:column; overflow:hidden; }
    #rs-sheet.open { display:flex; transform:translateY(0); }
    #rs-sheet-close { position:absolute; top:10px; right:10px; width:32px; height:32px; border:none; background:var(--ovl-0_06); border-radius:50%;
      display:flex; align-items:center; justify-content:center; cursor:pointer; color:var(--ink3); font-size:16px; z-index:2; padding:0; }
    .rs-sh-handle { width:40px; height:4px; background:var(--ovl-0_18); border-radius:2px; margin:12px auto 4px; flex:none; }
    .rs-sh-title { text-align:center; font-size:16px; font-weight:700; color:var(--ink); padding:8px 52px 2px; letter-spacing:-.2px; flex:none; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .rs-sh-stats { text-align:center; font-size:12px; color:var(--ink3); padding:0 16px 10px; flex:none; border-bottom:1px solid var(--ovl-0_06); }
    .rs-sh-stats b { font-size:15px; font-weight:800; color:var(--ink); font-variant-numeric:tabular-nums; margin:0 2px 0 6px; }
    .rs-sh-stats b:first-child { margin-left:0; }
    .rs-sh-stats b.rs-sh-pcs { color:var(--warn); }
    #rs-sh-list { flex:1 1 0; min-height:0; overflow-y:auto; overflow-x:hidden; -webkit-overflow-scrolling:touch; overscroll-behavior:contain; padding:0 12px 12px; }
    .rs-sh-head, .rs-sh-row { display:grid; column-gap:8px; align-items:center; padding:10px 4px; }
    .rs-sh-seg  { grid-template-columns:minmax(0,1fr) 40px 44px 62px; }
    .rs-sh-naik { grid-template-columns:minmax(0,1fr) 64px 62px; }
    .rs-sh-head { position:sticky; top:0; z-index:1; background:var(--cream2); font-size:11px; font-weight:700; letter-spacing:.08em; color:var(--ink3); border-bottom:1px solid var(--ovl-0_06); }
    .rs-sh-head span:not(:first-child), .rs-sh-row > div:not(:first-child) { text-align:center; }
    .rs-sh-head span:last-child, .rs-sh-row > div:last-child { text-align:right; }
    .rs-sh-row { border-bottom:1px solid var(--ovl-0_04); font-size:14px; font-variant-numeric:tabular-nums; cursor:pointer; }
    .rs-sh-row:active { background:var(--ovl-0_08); }
    .rs-sh-sku { font-weight:600; word-break:break-word; }
    .rs-sh-n { font-weight:700; }
    .rs-sh-empty { padding:22px 8px; text-align:center; color:var(--ink3); font-style:italic; font-size:13px; }
  `;
  document.head.appendChild(st);
  const ov = document.createElement('div');
  ov.id = 'rs-sheet-overlay';
  ov.onclick = rsSheetClose;
  const sh = document.createElement('div');
  sh.id = 'rs-sheet';
  sh.innerHTML = '<button type="button" id="rs-sheet-close" aria-label="Tutup"><i class="ti ti-x"></i></button>' +
    '<div class="rs-sh-handle"></div><div class="rs-sh-title" id="rs-sh-title"></div>' +
    '<div class="rs-sh-stats" id="rs-sh-stats"></div><div id="rs-sh-list"></div>';
  document.body.appendChild(ov);
  document.body.appendChild(sh);
  document.getElementById('rs-sheet-close').onclick = rsSheetClose;
  document.addEventListener('keydown', function(e) { if (e.key === 'Escape') rsSheetClose(); });
}
function rsSheetOpen(mode, idx) {
  const g = window._rsGroups && window._rsGroups[mode] && window._rsGroups[mode][idx];
  if (!g) return;
  _rsEnsureSheet();
  const isSeg = mode === 'segera';
  const qty = g.items.reduce((sm, r) => sm + (r.qty_order || 0), 0);
  document.getElementById('rs-sh-title').textContent = g.katalog;
  document.getElementById('rs-sh-stats').innerHTML =
    '<b>' + g.items.length + '</b>varian · <b class="rs-sh-pcs">' + qty + '</b>pcs order · <b>' + _rsEsc(g.boss) + '</b>';
  const bossAttr = _rsEsc(g.boss);
  const rows = g.items.map(r => {
    if (isSeg) {
      const sisaCol = (r.sisa_stok !== null && r.sisa_stok <= 3) ? 'var(--danger)' : 'var(--warn)';
      return '<div class="rs-sh-row rs-sh-seg" data-boss="' + bossAttr + '" onclick="rsSheetGo(this.dataset.boss)">' +
        '<div class="rs-sh-sku">' + _rsEsc(r.sku) + '</div>' +
        '<div class="rs-sh-n" style="color:' + sisaCol + '">' + (r.sisa_stok !== null ? r.sisa_stok : '—') + '</div>' +
        '<div class="rs-sh-n" style="color:var(--danger)">' + (r.dos !== null ? r.dos + 'hr' : '—') + '</div>' +
        '<div class="rs-sh-n" style="color:var(--warn)">' + r.qty_order + 'pcs</div></div>';
    }
    return '<div class="rs-sh-row rs-sh-naik" data-boss="' + bossAttr + '" onclick="rsSheetGo(this.dataset.boss)">' +
      '<div class="rs-sh-sku">' + _rsEsc(r.sku) + '</div>' +
      '<div class="rs-sh-n" style="color:var(--ok)">' + (r.tren === 'baru' ? '★ baru' : '↑ naik') + '</div>' +
      '<div class="rs-sh-n" style="color:var(--warn)">' + r.qty_order + 'pcs</div></div>';
  }).join('');
  const head = isSeg
    ? '<div class="rs-sh-head rs-sh-seg"><span>SKU VARIASI</span><span>SISA</span><span>HABIS</span><span>ORDER</span></div>'
    : '<div class="rs-sh-head rs-sh-naik"><span>SKU VARIASI</span><span>TREN</span><span>ORDER</span></div>';
  const list = document.getElementById('rs-sh-list');
  list.innerHTML = rows ? head + rows : '<div class="rs-sh-empty">Tidak ada variasi.</div>';
  list.scrollTop = 0;
  document.getElementById('rs-sheet-overlay').classList.add('open');
  document.getElementById('rs-sheet').classList.add('open');
}
function rsSheetClose() {
  const ov = document.getElementById('rs-sheet-overlay'), sh = document.getElementById('rs-sheet');
  if (ov) ov.classList.remove('open');
  if (sh) sh.classList.remove('open');
}
function rsSheetGo(boss) {
  rsSheetClose();
  restockSwitchTab(boss);
}

// ── Tampilan full 1 supplier (tab individual) ──
// ── Kelompokkan item per SKU INDUK (katalog). Prioritas grup = prioritas paling mendesak di dalamnya.
//    Urutan: WAJIB RESTOCK (SEGERA) dulu → PERLU → TUNDA; lalu DoS terkecil.
function _rsGroupByKatalog(items) {
  const rank = { SEGERA: 0, PERLU: 1, TUNDA: 2 };
  const map = {};
  items.forEach(r => {
    const k = r.katalog || '—';
    if (!map[k]) map[k] = { katalog: k, vars: [], qty_order: 0, nilai: 0, sisa: 0, hasSisa: false, qty14: 0, avg: 0, minDos: null, prioritas: 'TUNDA', tren: 'flat' };
    const g = map[k];
    g.vars.push(r);
    g.qty_order += r.qty_order || 0;
    g.nilai     += r.nilai || 0;
    g.qty14     += r.qty14 || 0;
    g.avg       += r.avg_harian || 0;
    if (r.sisa_stok !== null && r.sisa_stok !== undefined) { g.sisa += r.sisa_stok; g.hasSisa = true; }
    if (r.dos !== null && (g.minDos === null || r.dos < g.minDos)) g.minDos = r.dos;
    if ((rank[r.prioritas] ?? 1) < (rank[g.prioritas] ?? 1)) g.prioritas = r.prioritas;
    if (r.tren === 'naik' || (r.tren === 'baru' && g.tren !== 'naik') || (r.tren === 'turun' && g.tren === 'flat')) g.tren = r.tren;
  });
  return Object.values(map).sort((a, z) => {
    const pd = (rank[a.prioritas] ?? 1) - (rank[z.prioritas] ?? 1);
    if (pd !== 0) return pd;
    return (a.minDos ?? 9999) - (z.minDos ?? 9999);
  });
}

function renderSupplierFull(boss, { items, sup }, fmtRp) {
  const groups = _rsGroupByKatalog(items);
  const totalQty   = items.reduce((s,r) => s + r.qty_order, 0);
  const totalNilai = items.reduce((s,r) => s + r.nilai, 0);
  const budgetSisa = sup.budget ? sup.budget - totalNilai : null;

  const trenNaik  = items.filter(r => r.tren === 'naik').length;
  const trenTurun = items.filter(r => r.tren === 'turun').length;
  const trenBaru  = items.filter(r => r.tren === 'baru').length;

  const trenSummary = (trenNaik || trenTurun || trenBaru) ? `
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:8px;font-size:12px">
      ${trenNaik  ? `<span style="color:var(--ok)">↑ ${trenNaik} SKU tren naik</span>` : ''}
      ${trenTurun ? `<span style="color:var(--danger)">↓ ${trenTurun} SKU tren turun</span>` : ''}
      ${trenBaru  ? `<span style="color:var(--warn)">★ ${trenBaru} SKU mulai laku</span>` : ''}
    </div>` : '';

  // ── Portrait mobile: info box collapsible, tabel 4 kolom ──
  return `
    <!-- INFO BOX — collapsible di portrait -->
    <div id="sup-info-box" class="sup-info-box">
      <div class="sup-info-inner">
        <div style="display:flex;flex-wrap:wrap;gap:10px;padding:10px 14px;
                    background:var(--cream2);border:1px dashed var(--ovl-0_15);border-radius:6px;margin:10px 14px 0">
          <div style="font-size:13px"><span style="color:var(--ink3)">Lead Time:</span> <b>${sup.lead_time} hari</b></div>
          <div style="font-size:13px"><span style="color:var(--ink3)">Safety Stock:</span> <b style="color:var(--ink2)">${sup.buffer_hari} hari buffer</b></div>
          <div style="font-size:13px"><span style="color:var(--ink3)">Min Order:</span> <b>${sup.min_order} pcs</b></div>
          <div style="font-size:13px"><span style="color:var(--ink3)">Kelipatan:</span> <b>× ${sup.kelipatan}</b></div>
          ${sup.budget ? `
            <div style="font-size:13px;margin-left:auto">
              <span style="color:var(--ink3)">Budget:</span>
              <b style="color:var(--warn);margin-left:4px">${fmtRp(sup.budget)}</b>
              <span style="margin-left:6px;color:${budgetSisa >= 0 ? 'var(--ok)' : 'var(--danger)'}">
                ${budgetSisa >= 0 ? '(Sisa '+fmtRp(budgetSisa)+')' : '(Over '+fmtRp(Math.abs(budgetSisa))+')'}
              </span>
            </div>` : ''}
          ${sup.catatan ? `<div style="width:100%;font-size:11px;color:var(--ink3)"><i class="ti ti-note"></i> ${sup.catatan}</div>` : ''}
          ${trenSummary}
        </div>
        <div style="padding:6px 14px 8px;font-size:11px;color:var(--ink3)">
          Cover: <span style="color:var(--danger)">merah</span> = pendek · <span style="color:var(--warn)">kuning</span> = cukup · <span style="color:var(--ok)">hijau</span> = aman
          &nbsp;·&nbsp; Tren: ↑ naik · ↓ turun · → stabil · ★ baru
        </div>
      </div>
      <!-- Toggle hint — hanya portrait -->
      <div class="sup-info-toggle" onclick="supInfoToggle()">
        <span class="sup-info-toggle-label">Detail Supplier</span>
        <i class="ti ti-chevron-down sup-info-chevron"></i>
      </div>
    </div>

    <!-- TABEL -->
    <div class="tbl-wrap" id="sup-tbl-wrap" onscroll="supInfoAutoCollapse(this)">
      <table class="tbl">
        <thead>
          <tr>
            <!-- Desktop: semua kolom -->
            <th class="col-desktop">#</th>
            <th>Katalog (SKU Induk)</th>
            <th>Varian · Order</th>
            <th style="text-align:center">Prioritas</th>
            <th class="col-desktop" style="text-align:center">DoS</th>
            <th style="text-align:center">Tren</th>
            <th style="text-align:center">Sisa</th>
            <th class="col-desktop" style="text-align:center">Qty 14hr</th>
            <th class="col-desktop" style="text-align:center">Avg/hari</th>
            <th style="text-align:center;color:var(--warn)">Order</th>
            <th class="col-desktop" style="text-align:right;color:var(--ok)">Nilai HPP</th>
          </tr>
        </thead>
        <tbody>
          ${groups.map((g, i) => {
            const pr = g.prioritas;
            const badge = pr === 'SEGERA'
              ? '<span style="font-size:10px;font-weight:800;padding:3px 8px;border-radius:3px;background:rgba(224,82,82,0.14);color:var(--danger);border:1px solid var(--danger);white-space:nowrap">🔥 WAJIB RESTOCK</span>'
              : pr === 'PERLU'
                ? '<span style="font-size:10px;font-weight:700;padding:2px 7px;border-radius:3px;color:var(--warn);border:1px solid var(--warn);white-space:nowrap">PERLU</span>'
                : '<span style="font-size:10px;font-weight:700;padding:2px 7px;border-radius:3px;color:var(--ink3);border:1px solid var(--ink3);white-space:nowrap">TUNDA</span>';
            const bg = pr === 'SEGERA' ? 'background:rgba(224,82,82,0.05)' : pr === 'TUNDA' ? 'opacity:0.6' : '';
            const chips = g.vars.map(v => `<span style="display:inline-block;font-size:11px;padding:1px 6px;margin:2px 4px 2px 0;border:1px solid var(--ovl-0_15);border-radius:3px;white-space:nowrap">${v.sku} <b style="color:var(--warn)">${v.qty_order}</b></span>`).join('');
            const trenCell = trenIcon(g.tren);
            return `
            <tr style="${bg}">
              <td class="col-desktop" style="color:var(--ink3);font-size:11px">${i + 1}</td>
              <td>
                <b style="color:var(--ink)">${g.katalog}</b>
                <div class="col-portrait-sub" style="font-size:10px;color:var(--ink3);margin-top:2px">${g.vars.length} varian</div>
              </td>
              <td style="line-height:1.2">${chips}</td>
              <td style="text-align:center">${badge}</td>
              <td class="col-desktop" style="text-align:center">${dosBadge(g.minDos, sup.lead_time)}</td>
              <td style="text-align:center">${trenCell}</td>
              <td style="text-align:center">${sisaBadge(g.hasSisa ? g.sisa : null)}</td>
              <td class="col-desktop" style="text-align:center">${g.qty14}</td>
              <td class="col-desktop" style="text-align:center;color:var(--ink3)">${Math.round(g.avg * 10) / 10}</td>
              <td style="text-align:center;font-weight:700;font-size:16px;color:var(--warn)">${g.qty_order}</td>
              <td class="col-desktop" style="text-align:right;font-weight:600;color:${g.nilai ? 'var(--ok)' : 'var(--ink3)'}">${fmtRp(g.nilai)}</td>
            </tr>`;
          }).join('')}
          <tr style="font-weight:700;border-top:2px solid var(--ink3)">
            <td class="col-desktop"></td>
            <td class="col-desktop" style="color:var(--ink2)">Total</td>
            <td style="color:var(--ink2)">Total</td>
            <td colspan="2" class="col-desktop"></td>
            <td class="col-desktop"></td>
            <td class="col-desktop"></td>
            <td class="col-desktop"></td>
            <td class="col-desktop"></td>
            <td style="text-align:center;font-size:18px;color:var(--warn)">${totalQty}</td>
            <td class="col-desktop" style="text-align:right;color:var(--ok);font-size:15px">${fmtRp(totalNilai)}</td>
          </tr>
        </tbody>
      </table>
    </div>`;
}

// ── Info box collapse (portrait) ──
function supInfoToggle() {
  const box = document.getElementById('sup-info-box');
  if (!box) return;
  box.classList.toggle('sup-info-collapsed');
}

function supInfoAutoCollapse(el) {
  const box = document.getElementById('sup-info-box');
  if (!box) return;
  // Hanya aktif di portrait
  if (window.innerWidth > 900 || window.innerHeight < window.innerWidth) return;
  if (el.scrollTop > 30) {
    box.classList.add('sup-info-collapsed');
  } else if (el.scrollTop < 5) {
    box.classList.remove('sup-info-collapsed');
  }
}

function bulatkanKelipatan(nilai, kelipatan, min_order) {
  if (nilai <= 0) nilai = 0.01;
  const k   = kelipatan || 1;
  const raw = Math.ceil(nilai / k) * k;
  return Math.max(raw, min_order || k);
}

function fmtTgl(d) {
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}
