// ─── KAS.JS — Double Entry Bookkeeping + Kategori Custom ─────
// Struktur: Chart of Accounts (COA) + Jurnal Umum + Laporan otomatis

// ─── STATE ───────────────────────────────────────────────────
let _kasAkunMap   = {};
let _kasJurnalAll = [];

// ─── HTML PAGE ───────────────────────────────────────────────
document.getElementById('page-kas').innerHTML = `
<style>
  .kas-tabs { display:flex; gap:6px; flex-wrap:wrap; }
  .kas-tab  { padding:6px 14px; border:2px solid var(--ink); background:var(--cream); font-family:var(--f); font-size:13px; font-weight:700; cursor:pointer; border-radius:2px; color:var(--ink); }
  .kas-tab.active { background:var(--ink); color:var(--cream); }

  /* ── Dropdown tab kas — portal ke body ── */
  #kas-tab-trigger, #kas-buku-trigger {
    display:inline-flex; align-items:center; gap:6px;
    min-height:36px; padding:0 12px; border-radius:7px;
    background:var(--ink); color:var(--cream);
    font-family:var(--f); font-size:12px; font-weight:600; white-space:nowrap;
    border:none; cursor:pointer; box-shadow:0 2px 8px rgba(0,0,0,0.3);
  }
  #kas-tab-trigger:hover, #kas-buku-trigger:hover { background:var(--ink2); }
  #kas-tab-trigger i, #kas-buku-trigger i { font-size:13px; color:inherit; }
  #kas-tab-trigger i.arr, #kas-buku-trigger i.arr { font-size:12px; transition:transform .2s; margin-left:2px; }
  #kas-tab-trigger.open i.arr, #kas-buku-trigger.open i.arr { transform:rotate(180deg); }
  #kas-tab-dropdown, #kas-buku-dropdown {
    position:fixed;
    background:var(--cream2); border:1px solid var(--ink3);
    border-radius:14px; min-width:200px; padding:6px;
    z-index:99999; display:none;
    box-shadow:0 8px 28px rgba(0,0,0,.3), 0 2px 6px rgba(0,0,0,.15);
  }
  #kas-tab-dropdown.open, #kas-buku-dropdown.open { display:block; }
  #kas-tab-dropdown .dd-section, #kas-buku-dropdown .dd-section {
    font-size:10px; font-weight:700; color:var(--ink3);
    text-transform:uppercase; letter-spacing:.07em; padding:5px 10px 3px;
  }
  #kas-tab-dropdown .dd-item, #kas-buku-dropdown .dd-item {
    display:flex; align-items:center; gap:10px;
    padding:9px 12px; border-radius:10px;
    min-height:44px;
    font-size:13px; font-weight:500; color:var(--ink2);
    cursor:pointer; border:none; background:none;
    width:100%; text-align:left; font-family:var(--f);
  }
  #kas-tab-dropdown .dd-item:hover, #kas-buku-dropdown .dd-item:hover { background:var(--cream); color:var(--ink); }
  #kas-tab-dropdown .dd-item.active, #kas-buku-dropdown .dd-item.active { background:var(--ink); color:var(--cream); }
  #kas-tab-dropdown .dd-item i, #kas-buku-dropdown .dd-item i { font-size:15px; width:18px; text-align:center; }

  .kas-btn-pill {
    display:flex; align-items:center; gap:6px;
    padding:7px 13px; border-radius:20px;
    font-family:var(--f); font-size:13px; font-weight:600;
    cursor:pointer; border:none; background:var(--cream2);
    color:var(--ink2);
  }
  .kas-btn-pill:hover { background:var(--cream); color:var(--ink); }
  .kas-btn-pill.primary { background:var(--cream); color:var(--ink); }
  /* 11 Nov 2026: tombol filter header (bulan, buku, tab) = kotak hitam tegas, sama dengan "Tambah Transaksi" (bukan kapsul oval) */
  .kas-btn-box {
    display:inline-flex; align-items:center; gap:6px;
    min-height:36px; padding:0 12px; border-radius:7px; border:none;
    background:var(--ink); color:var(--cream);
    font-family:var(--f); font-size:12px; font-weight:600; white-space:nowrap;
    cursor:pointer; box-shadow:0 2px 8px rgba(0,0,0,0.3);
  }
  .kas-btn-box:hover { background:var(--ink2); }
  .kas-btn-box i { font-size:13px; color:inherit; }
  .kas-btn-refresh-icon {
    padding:0; width:38px; height:38px; border-radius:50%;
    display:flex; align-items:center; justify-content:center;
    flex-shrink:0; font-size:18px;
  }
  /* Toolbar header: desktop = 1 baris, baris pembungkus "menghilang" (display:contents) supaya urutan lewat order */
  .kas-toolbar { display:flex; align-items:center; gap:8px; margin-bottom:10px; }
  .kas-tb-row { display:contents; }
  .kas-toolbar .kas-btn-refresh-icon { order:1; }
  #kas-bulan-wrap { order:2; }
  #kas-buku-trigger { order:3; margin-left:auto; }
  #kas-tab-trigger { order:4; }
  @media (max-width: 900px) {
    .kas-toolbar { flex-direction:row; align-items:center; justify-content:space-between; }
    .kas-tb-row { display:contents; }
    #kas-buku-trigger { display:none; }   /* HP: buku selalu Usaha (lihat _kasBuku), jadi pilihan buku disembunyikan: Refresh + Bulan di kiri, tab Jurnal Harian di kanan */
    .kas-toolbar .kas-btn-refresh-icon, #kas-bulan-wrap, #kas-tab-trigger { order:0; margin-left:0; }
    #kas-bulan-wrap { margin-right:auto; }
  }
  .kas-panel { display:none; }
  .kas-panel.active { display:block; }

  /* ── TAB CASHFLOW (12 Sep 2026) — bar mingguan + donut kategori,
     terinspirasi tracker blu, pakai data jurnal yang sudah ada ── */
  .kas-cf-toggle-item {
    display:flex; flex-direction:column; align-items:center; gap:6px;
    font-size:12px; font-weight:600; color:var(--ink3); cursor:pointer; flex:1;
  }
  .kas-cf-toggle-item.active { color:var(--ink); }
  .kas-cf-toggle-icn {
    width:38px; height:38px; border-radius:50%; background:var(--cream2);
    display:flex; align-items:center; justify-content:center;
    font-size:17px; color:var(--ink2);
  }
  .kas-cf-toggle-item.active .kas-cf-toggle-icn { background:var(--ink); color:var(--cream); }
  .kas-cf-donut-row { display:flex; align-items:center; justify-content:space-between; padding:10px 0; border-bottom:1px solid var(--ovl-0_05); gap:10px; }
  .kas-cf-donut-row:last-child { border-bottom:none; }
  .kas-cf-dot { width:10px; height:10px; border-radius:50%; display:inline-block; flex-shrink:0; }
  .akun-badge { display:inline-block; padding:2px 7px; border-radius:2px; font-size:11px; font-weight:700; border:1.5px solid currentColor; }
  /* chip akun di tabel Jurnal (HP & laptop): tanpa kotak, font 16px */
  #kas-jurnal-tbody .akun-badge { border:none; background:none; padding:0 !important; gap:8px !important; font-size:16px; }
  .akun-aset      { color:#2a6e3a; }
  .akun-kewajiban { color:#b03020; }
  .akun-modal     { color:#1a4a8a; }
  .akun-pendapatan{ color:#2a6e3a; }
  .akun-beban     { color:#b03020; }
  .kas-summary { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; margin-bottom:10px; }
  @media(max-width:520px){ .kas-summary{ grid-template-columns:1fr 1fr !important; } }

  /* ── Sticky header "Cash Jurnal" (7 Sep 2026): di HP judul & 2 tombol
     (Anggaran/Tambah Transaksi) sejajar 1 baris jadi kelihatan sesak.
     Pindahin judul ke baris sendiri di atas, 2 tombol turun ke baris
     bawahnya isi penuh kiri-kanan (space-between) — pola SAMA persis
     kayak .ang-title-btns di anggaran.js (RULES.md konsistensi UI).
     Desktop (>900px) SAMA SEKALI gak disentuh — tetap sejajar 1 baris. */
  @media (max-width: 900px) {
    #kas-sticky-header .card-title { flex-wrap: wrap; row-gap: 8px; }
    #kas-sticky-header .card-title > span:first-child { width: 100%; }
    #kas-sticky-header .kas-title-btns { width: 100%; justify-content: space-between !important; }
  }

  /* ── Portrait: sembunyikan kolom verbose, tampilkan kolom ringkas ── */
  @media(max-width:600px) and (orientation:portrait){
    #kas-jurnal-tbl-wrap .kas-col-ref,
    #kas-jurnal-tbl-wrap .kas-col-ket,
    #kas-jurnal-tbl-wrap .kas-col-akund,
    #kas-jurnal-tbl-wrap .kas-col-akunk,
    #kas-jurnal-tbl-wrap .kas-col-debit,
    #kas-jurnal-tbl-wrap .kas-col-kredit { display:none !important; }
    #kas-jurnal-tbl-wrap .kas-col-portrait { display:table-cell !important; }
    #kas-jurnal-tbl-wrap table { min-width:unset; width:100%; }
    /* HP portrait: turun satu tingkat font & rapatkan padding supaya tabel muat tanpa geser kiri-kanan */
    #kas-jurnal-tbody td, #kas-jurnal-tbl-wrap .tbl th { padding-left:6px; padding-right:6px; }
    #kas-jurnal-tbody td { font-size:13px; }
    #kas-jurnal-tbody .akun-badge { font-size:15px; }
  }
  /* Default: kolom portrait tersembunyi di laptop/landscape */
  .kas-col-portrait { display:none; }
  /* Visual feedback saat row di-tekan-tahan */
  #kas-jurnal-tbody tr.kas-row-pressing { background:var(--cream2) !important; opacity:0.7; transition:opacity 0.1s; }
  .lap-head td  { font-weight:700; background:var(--cream2); border-top:2px solid var(--ink); }
  .lap-sub  td  { padding-left:24px !important; color:var(--ink2); }
  .lap-total td { font-weight:700; border-top:2px dashed var(--ink3); }
  .lap-result td{ font-weight:700; font-size:15px; border-top:2px solid var(--ink); border-bottom:2px solid var(--ink); }
</style>

<!-- ═══ KAS TOP BAR ═══ -->
<div id="kas-top-bar">
  <!-- Toolbar: desktop 1 baris (Refresh, Bulan | Buku, Tab). HP (<=900px, 12 Nov 2026) 2 baris, tiap baris space-between (kiri & kanan, tengah kosong): Refresh | Buku / Bulan | Tab -->
  <div class="kas-toolbar">
    <div class="kas-tb-row">
      <button class="kas-btn-pill primary kas-btn-refresh-icon" onclick="loadKasJurnal()" title="Refresh"><i class="ti ti-refresh"></i></button>
      <button id="kas-buku-trigger" onclick="kasToggleBukuDD()" title="Buku yang ditampilkan: usaha, pribadi, atau gabungan">
        <i class="ti ti-book-2"></i>
        <span id="kas-buku-label">Buku: Usaha</span>
        <i class="ti ti-chevron-down arr"></i>
      </button>
    </div>
    <div class="kas-tb-row">
      <div style="position:relative;display:inline-block" id="kas-bulan-wrap">
        <button class="kas-btn-box" id="kas-bulan-trigger" onclick="kasPerOpen(this)">
          <i class="ti ti-calendar"></i>
          <span id="kas-bulan-label">Bulan Ini</span>
          <i class="ti ti-chevron-down" style="font-size:12px;margin-left:2px"></i>
        </button>
      </div>
      <button id="kas-tab-trigger" onclick="kasToggleTabDD()">
        <i class="ti ti-notebook" id="kas-tab-icon"></i>
        <span id="kas-tab-label">Jurnal Harian</span>
        <i class="ti ti-chevron-down arr"></i>
      </button>
    </div>
  </div>
  <!-- 4 minicard summary -->
  <div class="kas-summary" style="grid-template-columns:repeat(4,1fr)">
    <div class="metric"><div class="m-label">Kas Masuk</div><div class="m-value" id="kas-total-masuk">—</div><div class="m-delta" id="kas-total-masuk-label">total debit kas</div></div>
    <div class="metric"><div class="m-label">Kas Keluar</div><div class="m-value" id="kas-total-keluar">—</div><div class="m-delta" id="kas-total-keluar-label">total kredit kas</div></div>
    <div class="metric"><div class="m-label">Saldo Kas</div><div class="m-value" id="kas-saldo">—</div><div class="m-delta">saldo akhir (semua periode)</div></div>
    <div class="metric"><div class="m-label">Cash Flow</div><div class="m-value" id="kas-cashflow">—</div><div class="m-delta" id="kas-cashflow-label">periode ini</div></div>
  </div>
</div>

<!-- PANEL: JURNAL -->
<div id="kas-panel-jurnal" class="kas-panel active">
  <div class="card" id="kas-jurnal-card">
    <!-- Sticky header dalam card: judul + Anggaran + Tambah Transaksi -->
    <div id="kas-sticky-header">
      <div class="card-title" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:0;padding-left:0;padding-right:0;width:100%">
        <span><i class="ti ti-list"></i> ${window.ZENOT_PRIBADI ? 'Jurnal Pribadi' : 'Cash Jurnal'}</span>
        <div class="kas-title-btns" style="display:flex;align-items:center;gap:6px;flex-shrink:0">
          ${window.ZENOT_PRIBADI ? '' : '<button class="btn btn-sm" onclick="gotoPage(\'anggaran\',null)" style="display:inline-flex;align-items:center;gap:5px;font-size:12px;white-space:nowrap"><i class="ti ti-chart-pie"></i> Anggaran</button>'}
          <div style="display:flex;align-items:center;gap:6px;margin-left:auto">
            <button class="btn btn-sm" id="kas-filter-akun-btn" onclick="kasFilterAkunOpen()" title="Filter akun" style="position:relative;display:inline-flex;align-items:center;gap:5px;font-size:12px;white-space:nowrap"><i class="ti ti-filter"></i> Akun</button>
            <button class="btn btn-sm btn-primary" onclick="kasShowForm()" style="display:inline-flex;align-items:center;gap:5px;font-size:12px;white-space:nowrap"><i class="ti ti-plus"></i> Transaksi</button>
          </div>
        </div>
      </div>
      <div id="kas-filter-sum" style="display:none"></div>
    </div>
    <div id="kas-jurnal-tbl-wrap">
      <table class="tbl">
        <thead><tr>
          <th>Tanggal</th>
          <th class="kas-col-ref">Ref</th>
          <th class="kas-col-ket">Keterangan</th>
          <th class="kas-col-akund">Akun Debit</th>
          <th class="kas-col-akunk">Akun Kredit</th>
          <th class="kas-col-debit" style="text-align:right">Debit</th>
          <th class="kas-col-kredit" style="text-align:right">Kredit</th>
          <th class="kas-col-portrait">Akun</th>
          <th class="kas-col-portrait" style="text-align:right">Nominal</th>
        </tr></thead>
        <tbody id="kas-jurnal-tbody"><tr><td colspan="9" style="color:var(--ink3);font-style:italic">Memuat...</td></tr></tbody>
      </table>
      <div id="kas-jurnal-footer" style="font-size:12px;color:var(--ink3);padding:8px 10px;text-align:right"></div>
    </div>
  </div>
</div>

<!-- PANEL: LAPORAN -->
<div id="kas-panel-laporan" class="kas-panel">

  <!-- FREEZE: Tab bar + filter — tidak ikut scroll -->
  <div id="kas-lap-sticky-header">
    <div class="kas-lap-header-desktop" style="display:flex;gap:0;border-bottom:2px solid var(--ink);flex-wrap:wrap">
      <button id="lap-tab-neraca" onclick="kasLapTab('neraca')"
        style="padding:7px 18px;font-family:var(--f);font-size:13px;font-weight:700;border:2px solid var(--ink);border-bottom:none;background:var(--ink);color:var(--cream);cursor:pointer;margin-bottom:-2px">
        <i class="ti ti-scale"></i> Neraca Saldo
      </button>
      <button id="lap-tab-labarugi" onclick="kasLapTab('labarugi')"
        style="padding:7px 18px;font-family:var(--f);font-size:13px;font-weight:700;border:2px solid var(--ink);border-bottom:none;border-left:none;background:var(--cream);color:var(--ink);cursor:pointer;margin-bottom:-2px">
        <i class="ti ti-chart-line"></i> Laba Rugi
      </button>
      <button id="lap-tab-aruskas" onclick="kasLapTab('aruskas')"
        style="padding:7px 18px;font-family:var(--f);font-size:13px;font-weight:700;border:2px solid var(--ink);border-bottom:none;border-left:none;background:var(--cream);color:var(--ink);cursor:pointer;margin-bottom:-2px">
        <i class="ti ti-arrows-exchange"></i> Arus Kas
      </button>
      <div style="margin-left:auto;display:flex;gap:6px;align-items:center;padding-bottom:4px">
        <button class="btn btn-sm btn-primary" onclick="kasRenderLaporan()"><i class="ti ti-refresh"></i> Refresh</button>
        <div id="kas-lap-bulan-picker-d"></div>
      </div>
    </div>
    <!-- Mobile: Refresh (icon) + tipe + bulan, SEJAJAR 1 baris -->
    <div class="kas-lap-header-mobile" style="display:none;align-items:center;gap:6px;padding:8px 0;border-bottom:2px solid var(--ink)">
      <button class="btn btn-sm btn-primary kas-btn-refresh-icon" onclick="kasRenderLaporan()" title="Refresh" style="flex-shrink:0"><i class="ti ti-refresh"></i></button>
      <div class="kas-lap-tipe-picker" style="position:relative;flex:1;min-width:0">
        <button id="lap-tipe-picker-btn" onclick="kasLapTipeToggle()"
          style="display:flex;align-items:center;gap:5px;font-family:var(--f);font-size:12px;font-weight:700;padding:6px 8px;border:2px solid var(--ink);background:var(--cream);color:var(--ink);border-radius:4px;cursor:pointer;width:100%;justify-content:center;white-space:nowrap;overflow:hidden">
          <i class="ti ti-scale" id="lap-tipe-picker-icon" style="flex-shrink:0"></i>
          <span id="lap-tipe-picker-label" style="overflow:hidden;text-overflow:ellipsis">Neraca Saldo</span>
          <i class="ti ti-chevron-down" style="font-size:11px;opacity:.6;flex-shrink:0"></i>
        </button>
        <div id="lap-tipe-picker-list" style="display:none;position:absolute;top:100%;left:0;margin-top:4px;background:var(--cream);border:2px solid var(--ink);border-radius:6px;min-width:180px;z-index:50;overflow:hidden;box-shadow:0 6px 16px rgba(0,0,0,0.35)">
          <div class="lap-tipe-item" data-tab="neraca" onclick="kasLapTab('neraca');kasLapTipeToggle()"
            style="display:flex;align-items:center;gap:8px;padding:10px 14px;cursor:pointer;font-size:13px;font-weight:600;color:var(--ink)">
            <i class="ti ti-scale"></i> Neraca Saldo
            <i class="ti ti-check lap-tipe-check" style="margin-left:auto"></i>
          </div>
          <div class="lap-tipe-item" data-tab="labarugi" onclick="kasLapTab('labarugi');kasLapTipeToggle()"
            style="display:flex;align-items:center;gap:8px;padding:10px 14px;cursor:pointer;font-size:13px;font-weight:600;color:var(--ink);border-top:1px solid rgba(0,0,0,0.08)">
            <i class="ti ti-chart-line"></i> Laba Rugi
            <i class="ti ti-check lap-tipe-check" style="margin-left:auto;visibility:hidden"></i>
          </div>
          <div class="lap-tipe-item" data-tab="aruskas" onclick="kasLapTab('aruskas');kasLapTipeToggle()"
            style="display:flex;align-items:center;gap:8px;padding:10px 14px;cursor:pointer;font-size:13px;font-weight:600;color:var(--ink);border-top:1px solid rgba(0,0,0,0.08)">
            <i class="ti ti-arrows-exchange"></i> Arus Kas
            <i class="ti ti-check lap-tipe-check" style="margin-left:auto;visibility:hidden"></i>
          </div>
        </div>
      </div>
      <div id="kas-lap-bulan-picker-m" style="flex:1;min-width:0"></div>
    </div>
  </div>

  <!-- SCROLL: area konten tabel -->
  <div id="kas-lap-tbl-wrap">

    <!-- Sub-panel: Neraca Saldo -->
    <div id="lap-panel-neraca">
      <table class="tbl kas-lap-tbl">
        <thead><tr><th>Kode</th><th>Nama Akun</th><th style="text-align:right">Saldo</th><th>Kelompok</th><th style="text-align:right">Debit</th><th style="text-align:right">Kredit</th></tr></thead>
        <tbody id="kas-neraca-tbody"></tbody>
      </table>
    </div>

    <!-- Sub-panel: Laba Rugi -->
    <div id="lap-panel-labarugi" style="display:none">
      <div id="kas-lap-note" style="margin-bottom:10px;padding:8px 12px;background:var(--cream2);border:2px dashed var(--ink3);font-size:12.5px;color:var(--ink2);line-height:1.6"></div>
      <table class="tbl kas-lap-tbl">
        <thead><tr><th>Uraian</th><th style="text-align:right">Jumlah</th></tr></thead>
        <tbody id="kas-labarugi-tbody"></tbody>
      </table>
    </div>

    <!-- Sub-panel: Arus Kas -->
    <div id="lap-panel-aruskas" style="display:none">
      <table class="tbl kas-lap-tbl">
        <thead><tr><th>Tanggal</th><th>Keterangan</th><th>Akun</th><th style="text-align:right">Masuk</th><th style="text-align:right">Keluar</th><th style="text-align:right">Saldo</th></tr></thead>
        <tbody id="kas-aruskas-tbody"></tbody>
      </table>
    </div>

  </div><!-- /kas-lap-tbl-wrap -->
</div>

<!-- PANEL: KELOLA AKUN -->
<div id="kas-panel-akun" class="kas-panel">
  <style>
    /* 12 Okt 2026: HP — kolom Sub Kelompok dipindah ke bawah nama akun, kolom dipadatkan: Kode | Nama | Kelompok | Aksi muat 1 layar */
    .akun-sub-m { display: none; }
    @media (max-width: 700px) {
      #kas-panel-akun .kas-akun-tbl th:nth-child(4),
      #kas-panel-akun .kas-akun-tbl td:nth-child(4),
      #kas-panel-akun .kas-akun-tbl th:nth-child(5),
      #kas-panel-akun .kas-akun-tbl td:nth-child(5),
      #kas-panel-akun .kas-akun-tbl th:nth-child(6),
      #kas-panel-akun .kas-akun-tbl td:nth-child(6) { display: none; }
      #kas-panel-akun .kas-akun-tbl th,
      #kas-panel-akun .kas-akun-tbl td { padding-left: 6px; padding-right: 6px; }
      #kas-panel-akun .kas-akun-tbl th { font-size: 11px; letter-spacing: .04em; }
      #kas-panel-akun .kas-akun-tbl td:nth-child(2) { white-space: normal; min-width: 96px; }
      #kas-panel-akun .kas-akun-tbl td:last-child { white-space: nowrap; }
      #kas-panel-akun .kas-akun-tbl td:last-child .btn { padding: 6px 8px; margin-right: 2px !important; }
      .akun-sub-m { display: block; font-size: 11px; color: var(--ink3); margin-top: 2px; }
    }
    .akt-sticky { position: sticky; top: 0; z-index: 5; background: var(--cream); padding: 2px 0 6px; margin: 0 0 6px; }
    .akt-bar { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-bottom: 8px; }
    .akt-seg { display: inline-flex; border: 2px solid var(--ink); }
    .akt-seg button { font-family: var(--f); font-size: 13px; font-weight: 700; padding: 6px 16px; border: none; background: var(--cream); color: var(--ink); cursor: pointer; }
    .akt-seg button.on { background: var(--ink); color: var(--cream); }
    .akt-search { flex: 1 1 160px; min-width: 130px; display: flex; align-items: center; gap: 6px; border: 2px solid var(--ink); background: var(--cream); padding: 0 8px; }
    .akt-search input { border: none !important; outline: none; background: transparent !important; box-shadow: none !important; flex: 1; min-width: 0; padding: 6px 0; font-family: var(--f); }
    .akt-tabs { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 2px; }
    .akt-tab { font-family: var(--f); font-size: 13px; font-weight: 700; padding: 6px 12px; border: 2px solid var(--ink); background: var(--cream); color: var(--ink); cursor: pointer; white-space: nowrap; }
    .akt-tab.on { background: var(--ink); color: var(--cream); }
    .akt-tab-n { font-size: 11px; font-weight: 600; opacity: .7; margin-left: 2px; }
    .akt-bulk { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-top: 8px; padding: 8px 10px; border: 2px dashed var(--ink3); background: var(--cream2); font-size: 13px; font-weight: 600; }
    .akt-bulk #akt-bulk-n { flex: 1 1 140px; }
    #kas-akun-list { display: flex; flex-direction: column; gap: 6px; }
    .akt-kosong { color: var(--ink3); font-style: italic; padding: 16px 4px; }
    .akt-row { display: flex; align-items: center; gap: 10px; padding: 9px 10px; border: 1.5px solid var(--ovl-0_18); background: var(--cream); cursor: pointer; min-height: 52px; }
    .akt-row.akt-root { background: var(--cream2); }
    .akt-row:hover { border-color: var(--ink3); }
    .akt-row.akt-sel { border-color: var(--ink); box-shadow: inset 0 0 0 1px var(--ink); }
    .akt-row.akt-off { opacity: .55; }
    .akt-ico { width: 36px; height: 36px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; color: #fff; font-size: 19px; flex: 0 0 auto; }
    .akt-logo { background: #fff !important; overflow: hidden; border: 1px solid var(--ovl-0_18); padding: 0; }
    .akt-logo img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .akt-pktab { display: flex; border: 2px solid var(--ink); width: fit-content; margin: 8px 0 6px; }
    .akt-pktab button { font-family: var(--f); font-size: 12.5px; font-weight: 700; padding: 5px 16px; border: none; background: var(--cream); color: var(--ink); cursor: pointer; }
    .akt-pktab button.on { background: var(--ink); color: var(--cream); }
    #akun-logo-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(64px, 1fr)); gap: 8px; max-height: 230px; overflow-y: auto; margin-top: 8px; padding: 6px; border: 1.5px solid var(--ovl-0_18); }
    .akt-lgtile { display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 4px 2px; border: 1.5px solid transparent; background: var(--cream); cursor: pointer; font-family: var(--f); }
    .akt-lgtile.on { border-color: var(--ink); background: var(--cream2); }
    .akt-lgtile .akt-ico { width: 44px; height: 44px; }
    .akt-lgtile span.akt-lgnama { font-size: 10px; color: var(--ink2); max-width: 62px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .akt-emoji { font-size: 18px; line-height: 1; }
    /* Ikon mini (29 Nov 2026): ikon/logo akun di pilihan akun, label picker, dan chip akun di jurnal */
    .akt-ico.mini { width: 20px; height: 20px; font-size: 11px; vertical-align: middle; }
    .akt-ico.mini .akt-emoji { font-size: 11px; }
    .akt-ico.md { width: 28px; height: 28px; font-size: 15px; vertical-align: middle; }
    .akt-ico.md .akt-emoji { font-size: 15px; }
    /* Daftar pilihan akun (sheet Debit/Kredit & split): ikon ukuran penuh (36px) seperti di Kelola Akun, baris dirapatkan sedikit supaya tetap ringkas */
    #kas-akun-picker-list .kas-akun-item { gap: 12px; padding-top: 8px; padding-bottom: 8px; }
    .kas-pk-txt { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
    .akt-inisial { font-weight: 800; letter-spacing: -.3px; line-height: 1; }
    .akt-bankchip { font-family: var(--f); font-size: 11px; font-weight: 800; padding: 4px 8px; border: none; border-radius: 4px; color: #fff; cursor: pointer; }
    .akt-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
    .akt-nama { font-size: 15px; font-weight: 700; overflow-wrap: anywhere; }
    .akt-sub { font-size: 12px; color: var(--ink3); overflow-wrap: anywhere; }
    .akt-sub b { font-family: monospace; color: var(--ink2); }
    .akt-jml { font-size: 10.5px; font-weight: 600; color: var(--ink3); margin-left: 4px; }
    .akt-kunci { font-size: 14px; color: var(--ink3); vertical-align: -1px; }
    .akt-go { color: var(--ink3); font-size: 18px; flex: 0 0 auto; }
    .akt-fold { background: none; border: none; cursor: pointer; padding: 6px; color: var(--ink2); font-size: 18px; line-height: 1; flex: 0 0 auto; }
    .akt-gut { align-self: stretch; width: 14px; border-left: 2px solid var(--ovl-0_18); flex: 0 0 auto; margin-left: 8px; position: relative; }
    .akt-gut-last::after { content: ''; position: absolute; left: -2px; top: 50%; width: 16px; border-top: 2px solid var(--ovl-0_18); }
    .akt-cek { width: 22px; height: 22px; border: 2px solid var(--ink); display: inline-flex; align-items: center; justify-content: center; font-size: 15px; flex: 0 0 auto; background: var(--cream); }
    .akt-cek.on { background: var(--ink); color: var(--cream); }
    .akt-arsip-btn { margin-top: 10px; width: 100%; font-family: var(--f); font-size: 14px; font-weight: 700; padding: 12px; border: 2px dashed var(--ink3); background: var(--cream2); color: var(--ok); cursor: pointer; }
    .akt-aksi { display: flex; align-items: center; gap: 10px; width: 100%; text-align: left; font-family: var(--f); font-size: 14px; font-weight: 600; padding: 12px 14px; border: 1.5px solid var(--ovl-0_18); background: var(--cream); color: var(--ink); cursor: pointer; }
    .akt-aksi:disabled { opacity: .35; cursor: default; }
    .akt-aksi i { font-size: 18px; }
    .akt-ikbtn { width: 36px; height: 36px; border: 1.5px solid var(--ovl-0_18); background: var(--cream); cursor: pointer; font-size: 18px; color: var(--ink); }
    .akt-ikbtn.on { border-color: var(--ink); background: var(--cream2); box-shadow: inset 0 0 0 1px var(--ink); }
    .akt-warna { width: 26px; height: 26px; border-radius: 50%; border: 2px solid transparent; cursor: pointer; color: var(--ink3); font-size: 16px; line-height: 1; padding: 0; }
    .akt-warna.on { border-color: var(--ink); box-shadow: 0 0 0 2px var(--cream) inset; }
    .akt-warna-def { background: var(--cream2); border-color: var(--ovl-0_18); }
    #akun-ikon-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(36px, 1fr)); gap: 4px; max-height: 190px; overflow-y: auto; margin-top: 8px; padding: 6px; border: 1.5px solid var(--ovl-0_18); }
    .akun-chip { font-size: 10px; font-weight: 700; padding: 1px 6px; border-radius: 3px; margin-left: 4px; white-space: nowrap; }
    .akun-nol { color: var(--ink3); font-size: 12px; }
    .akun-buku { display: inline-block; font-size: 11px; font-weight: 700; padding: 2px 9px; border-radius: 4px; border: 1px solid; white-space: nowrap; }
    .akun-buku-usaha { color: #2b6cb0; border-color: #2b6cb0; background: rgba(43,108,176,.08); }
    .akun-buku-pribadi { color: #7B61C9; border-color: #7B61C9; background: rgba(123,97,201,.10); }
    .akun-pakai { font-size: 12px; color: var(--ink2); white-space: nowrap; }
    .akun-induk-btn { background: none; border: none; cursor: pointer; padding: 0 2px; color: var(--ink3); line-height: 1; font-size: 14px; }
    .akun-induk-gap { display: inline-block; width: 18px; }
    .kas-pair { display: inline-block; margin-left: 6px; padding: 0 6px; border: 1px solid var(--ink4); border-radius: 3px; font-size: 10px; font-weight: 700; color: var(--ink3); cursor: help; white-space: nowrap; }
    /* Hint (?) — muncul saat diarahkan / diketuk, sejajar dengan teks judul */
    .kas-hint { position: relative; display: inline-flex; align-items: center; justify-content: center; width: 17px; height: 17px; margin-left: 7px; vertical-align: middle;
      border: 1.5px solid var(--ink3); border-radius: 50%; font-size: 11px; font-weight: 700; line-height: 1; color: var(--ink3); cursor: help; outline: none; }
    .kas-hint:hover, .kas-hint:focus { color: var(--ink); border-color: var(--ink); }
    .kas-hint-pop { display: none; position: absolute; top: calc(100% + 8px); left: -4px; z-index: 60; width: 280px; padding: 9px 12px; background: var(--cream); border: 2px solid var(--ink);
      box-shadow: 3px 3px 0 rgba(0,0,0,.15); font-size: 12px; font-weight: 400; line-height: 1.55; color: var(--ink2); text-align: left; white-space: normal; }
    .kas-hint:hover .kas-hint-pop, .kas-hint:focus .kas-hint-pop { display: block; }
  </style>
  <div class="card">
    <div class="card-title" style="display:flex;align-items:center;justify-content:space-between">
      <span><i class="ti ti-list"></i> Daftar Akun (Chart of Accounts)<span class="kas-hint" tabindex="0" aria-label="Penjelasan">?<span class="kas-hint-pop">Daftar akun keuangan bisnis dan pribadi kamu. Kelompok sudah fixed (Aset, Kewajiban, Modal, Pendapatan, Beban). Sifat tiap akun (kas, operasional, HPP, dst) diatur lewat Jenis Akun — bukan lagi dari nama atau teks. Rekening kas / bank / dompet, usaha maupun pribadi, ditambah lewat Tambah Rekening. Ketuk akun untuk edit, tambah sub akun, atur urutan, gabung, atau arsipkan; tombol Pilih untuk memindahkan banyak akun sekaligus jadi sub akun.</span></span></span>
      <span style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">
        <button class="btn btn-sm" onclick="kasBukaJenis()"><i class="ti ti-tags"></i> Jenis Akun</button>
        <button class="btn btn-sm" onclick="kasBukaRekening()"><i class="ti ti-building-bank"></i> Tambah Rekening</button>
        <button class="btn btn-sm btn-primary" onclick="kasShowFormAkun()"><i class="ti ti-plus"></i> Tambah Akun</button>
      </span>
    </div>
    <div class="akt-sticky">
      <div class="akt-bar">
        <div class="akt-seg"><button type="button" id="akt-buku-usaha" onclick="kasAkunSetBuku('usaha')">Usaha</button><button type="button" id="akt-buku-pribadi" onclick="kasAkunSetBuku('pribadi')">Pribadi</button></div>
        <div class="akt-search"><i class="ti ti-search"></i><input type="text" id="akun-cari" placeholder="Cari kode / nama / jenis…" oninput="kasAkunFilter()"></div>
        <button type="button" class="btn btn-sm" id="akt-pilih-btn" onclick="kasAkunTogglePilih()"><i class="ti ti-list-check"></i> Pilih</button>
      </div>
      <div class="akt-tabs" id="akt-tabs"></div>
      <div class="akt-bulk" id="akt-bulk" style="display:none">
        <span id="akt-bulk-n">Ketuk akun untuk memilih</span>
        <button type="button" class="btn btn-sm" id="akt-bulk-pindah" onclick="kasBukaPindah()"><i class="ti ti-corner-down-right"></i> Jadikan sub dari…</button>
        <button type="button" class="btn btn-sm" id="akt-bulk-arsip" onclick="kasAkunBulkArsip()"><i class="ti ti-archive"></i> Arsipkan</button>
        <button type="button" class="btn btn-sm" onclick="kasAkunBatalPilih()">Selesai</button>
      </div>
    </div>
    <div id="kas-akun-tbl-scroll">
      <div id="kas-akun-list"><div class="akt-kosong">Memuat...</div></div>
      <button type="button" class="akt-arsip-btn" id="akt-arsip-btn" onclick="kasAkunToggleArsip()" style="display:none"></button>
    </div>
  </div>
</div>

<!-- PANEL: CASHFLOW -->
<div id="kas-panel-cashflow" class="kas-panel">
  <div class="card">
    <div class="card-title" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
      <span><i class="ti ti-chart-donut-3"></i> Cashflow</span>
      <div style="position:relative;display:inline-block" id="kas-cf-bulan-wrap">
        <button class="kas-btn-box" id="kas-cf-bulan-trigger" onclick="kasCfPerOpen(this)">
          <i class="ti ti-calendar"></i>
          <span id="kas-cf-bulan-label">—</span>
          <i class="ti ti-chevron-down" style="font-size:12px;margin-left:2px"></i>
        </button>
      </div>
    </div>

    <!-- Toggle Cashflow / Pengeluaran / Pemasukan -->
    <div style="display:flex;gap:12px;margin:14px 0" id="kas-cf-toggle">
      <div class="kas-cf-toggle-item active" data-view="cashflow" onclick="kasCfSetView('cashflow')">
        <span class="kas-cf-toggle-icn"><i class="ti ti-report-money"></i></span>Cashflow
      </div>
      <div class="kas-cf-toggle-item" data-view="pengeluaran" onclick="kasCfSetView('pengeluaran')">
        <span class="kas-cf-toggle-icn"><i class="ti ti-arrow-up"></i></span>Pengeluaran
      </div>
      <div class="kas-cf-toggle-item" data-view="pemasukan" onclick="kasCfSetView('pemasukan')">
        <span class="kas-cf-toggle-icn"><i class="ti ti-arrow-down"></i></span>Pemasukan
      </div>
    </div>

    <!-- VIEW: Cashflow (bar mingguan) -->
    <div id="kas-cf-view-cashflow" class="kas-cf-view">
      <div style="position:relative;height:200px">
        <canvas id="kas-cf-bar-canvas" style="width:100%;height:100%;display:block"></canvas>
        <div id="kas-cf-bar-empty" style="display:none;position:absolute;inset:0;align-items:center;justify-content:center;color:var(--ink3);font-style:italic;font-size:13px"></div>
      </div>
      <div id="kas-cf-bar-totals" style="display:flex;justify-content:space-around;margin-top:14px;text-align:center"></div>
    </div>

    <!-- VIEW: Pengeluaran (donut + list kategori, isi diisi JS) -->
    <div id="kas-cf-view-pengeluaran" class="kas-cf-view" style="display:none"></div>

    <!-- VIEW: Pemasukan (donut + list kategori, isi diisi JS) -->
    <div id="kas-cf-view-pemasukan" class="kas-cf-view" style="display:none"></div>
  </div>
</div>
`;

setTimeout(() => {
  if (typeof rerenderUI === 'function') rerenderUI(document.getElementById('page-kas'));
  _kasEnsureFlexLayout();
}, 80);

// ═══════════════════════════════════════════════════════════
// INJECT SHEETS & MODALS — BRImo-style flow (mobile) + modal edit (desktop)
// ═══════════════════════════════════════════════════════════
function _kasInjectSheets() {
  if (document.getElementById('kas-brimo-overlay')) return;
  document.body.insertAdjacentHTML('beforeend', `

<!-- ══════════════════════════════════════════════════════ -->
<!-- BRIMO OVERLAY — backdrop semua sheets                  -->
<!-- ══════════════════════════════════════════════════════ -->
<div id="kas-brimo-overlay" onclick="kasBrimoClose()"></div>

<!-- ══════════════════════════════════════════════════════ -->
<!-- SHEET 1: PILIH TIPE TRANSAKSI                          -->
<!-- ══════════════════════════════════════════════════════ -->
<div id="kas-sheet-tipe" class="kas-brimo-sheet">
  <div class="kas-brimo-handle"></div>
  <div class="kas-brimo-sheet-title">Jenis Transaksi</div>
  <div class="kas-tipe-grid">
    <button class="kas-tipe-cell" onclick="kasBrimoSelectTipe('pinjaman')">
      <div class="kas-tipe-icon"><i class="ti ti-building-bank"></i></div>
      <div class="kas-tipe-label">Pinjaman</div>
    </button>
    <button class="kas-tipe-cell" onclick="kasBrimoSelectTipe('bayar_pinjaman')">
      <div class="kas-tipe-icon"><i class="ti ti-credit-card"></i></div>
      <div class="kas-tipe-label">Bayar Pinjaman</div>
    </button>
    <button class="kas-tipe-cell" onclick="kasBrimoSelectTipe('keluar')">
      <div class="kas-tipe-icon"><i class="ti ti-arrow-up-right"></i></div>
      <div class="kas-tipe-label">Uang Keluar</div>
    </button>
    <button class="kas-tipe-cell" onclick="kasBrimoSelectTipe('masuk')">
      <div class="kas-tipe-icon"><i class="ti ti-arrow-down-left"></i></div>
      <div class="kas-tipe-label">Uang Masuk</div>
    </button>
    ${window.ZENOT_PRIBADI ? '' : `<button class="kas-tipe-cell" onclick="kasBrimoSelectTipe('prive')">
      <div class="kas-tipe-icon"><i class="ti ti-user-dollar"></i></div>
      <div class="kas-tipe-label">Ambil Prive</div>
    </button>`}
    <button class="kas-tipe-cell" onclick="kasTipeSaldoBuka()">
      <div class="kas-tipe-icon"><i class="ti ti-wallet"></i></div>
      <div class="kas-tipe-label">Saldo Kas &amp; Bank</div>
    </button>
    ${window.ZENOT_PRIBADI ? `<button class="kas-tipe-cell" onclick="kasBrimoSelectTipe('modal')">
      <div class="kas-tipe-icon"><i class="ti ti-building-store"></i></div>
      <div class="kas-tipe-label">Setor Modal</div>
    </button>` : ''}
    <button class="kas-tipe-cell" onclick="kasBrimoSelectTipe('jurnal')">
      <div class="kas-tipe-icon"><i class="ti ti-pencil"></i></div>
      <div class="kas-tipe-label">Jurnal Umum</div>
    </button>
    <button class="kas-tipe-cell" onclick="kasBrimoSelectTipe('penarikan')">
      <div class="kas-tipe-icon"><i class="ti ti-cash-banknote"></i></div>
      <div class="kas-tipe-label">Penarikan Tunai</div>
    </button>
  </div>
</div>

<!-- ══════════════════════════════════════════════════════ -->
<!-- SHEET 2: INPUT NOMINAL (BRImo style)                  -->
<!-- ══════════════════════════════════════════════════════ -->
<div id="kas-sheet-nominal" class="kas-brimo-sheet kas-sheet-nominal-full">
  <!-- Header info konteks -->
  <div id="kas-brimo-nominal-header">
    <button onclick="kasBrimoBack()" class="kas-brimo-back"><i class="ti ti-arrow-left"></i></button>
    <div id="kas-brimo-nominal-info">
      <div id="kas-brimo-tipe-badge"></div>
      <div class="kas-brimo-nominal-title">Masukkan Nominal</div>
    </div>
    <button onclick="kasBrimoClose()" class="kas-brimo-close-x">&#10005;</button>
  </div>

  <!-- Display nominal besar BRImo style -->
  <div id="kas-brimo-display-wrap">
    <div id="kas-brimo-display">
      <span class="kas-brimo-rp">Rp</span>
      <span id="kas-brimo-expr">0</span>
    </div>
    <div id="kas-brimo-hint">Minimal Rp0</div>
  </div>

  <!-- Bayar Tagihan (dari halaman Tagihan): rincian yang dibayar + Bayar Penuh / Sebagian -->
  <div id="kas-brimo-rincian"></div>

  <!-- Ambil Prive: saldo akun Kas & Bank Usaha yang bisa ditarik -->
  <div id="kas-brimo-sumber"></div>

  <!-- History chips -->
  <div id="kas-brimo-history"></div>

  <!-- Operator: clear / bagi / kurang / tambah -->
  <div id="kas-brimo-opsrow" class="kas-brimo-numrow" style="padding:0 10px;margin-top:6px">
    <button class="kas-brimo-key kas-brimo-clear" ontouchend="event.preventDefault();kasBrimoKey('C')" onclick="kasBrimoKey('C')">C</button>
    <button class="kas-brimo-key kas-brimo-op" ontouchend="event.preventDefault();kasBrimoKey('÷')" onclick="kasBrimoKey('÷')">&divide;</button>
    <button class="kas-brimo-key kas-brimo-op" ontouchend="event.preventDefault();kasBrimoKey('-')" onclick="kasBrimoKey('-')">&minus;</button>
    <button class="kas-brimo-key kas-brimo-op" ontouchend="event.preventDefault();kasBrimoKey('+')" onclick="kasBrimoKey('+')">+</button>
  </div>

  <!-- Numpad BRImo full width -->
  <div id="kas-brimo-numpad">
    <div class="kas-brimo-numrow">
      <button class="kas-brimo-key kas-brimo-num" ontouchend="event.preventDefault();kasBrimoKey('1')" onclick="kasBrimoKey('1')">1</button>
      <button class="kas-brimo-key kas-brimo-num" ontouchend="event.preventDefault();kasBrimoKey('2')" onclick="kasBrimoKey('2')">2</button>
      <button class="kas-brimo-key kas-brimo-num" ontouchend="event.preventDefault();kasBrimoKey('3')" onclick="kasBrimoKey('3')">3</button>
    </div>
    <div class="kas-brimo-numrow">
      <button class="kas-brimo-key kas-brimo-num" ontouchend="event.preventDefault();kasBrimoKey('4')" onclick="kasBrimoKey('4')">4</button>
      <button class="kas-brimo-key kas-brimo-num" ontouchend="event.preventDefault();kasBrimoKey('5')" onclick="kasBrimoKey('5')">5</button>
      <button class="kas-brimo-key kas-brimo-num" ontouchend="event.preventDefault();kasBrimoKey('6')" onclick="kasBrimoKey('6')">6</button>
    </div>
    <div class="kas-brimo-numrow">
      <button class="kas-brimo-key kas-brimo-num" ontouchend="event.preventDefault();kasBrimoKey('7')" onclick="kasBrimoKey('7')">7</button>
      <button class="kas-brimo-key kas-brimo-num" ontouchend="event.preventDefault();kasBrimoKey('8')" onclick="kasBrimoKey('8')">8</button>
      <button class="kas-brimo-key kas-brimo-num" ontouchend="event.preventDefault();kasBrimoKey('9')" onclick="kasBrimoKey('9')">9</button>
    </div>
    <div class="kas-brimo-numrow">
      <button class="kas-brimo-key kas-brimo-del" ontouchend="event.preventDefault();kasBrimoKey('⌫')" onclick="kasBrimoKey('⌫')">
        <i class="ti ti-backspace" style="font-size:22px"></i>
      </button>
      <button class="kas-brimo-key kas-brimo-num kas-brimo-000" ontouchend="event.preventDefault();kasBrimoKey('000')" onclick="kasBrimoKey('000')">000</button>
      <button class="kas-brimo-key kas-brimo-num" ontouchend="event.preventDefault();kasBrimoKey('0')" onclick="kasBrimoKey('0')">0</button>
    </div>
    <div class="kas-brimo-numrow kas-brimo-action-row">
      <button class="kas-brimo-key kas-brimo-lanjut" ontouchend="event.preventDefault();kasBrimoLanjut()" onclick="kasBrimoLanjut()">Lanjut</button>
    </div>
  </div>
</div>

<!-- ══════════════════════════════════════════════════════ -->
<!-- SHEET 3: DETAIL TRANSAKSI                              -->
<!-- ══════════════════════════════════════════════════════ -->
<div id="kas-sheet-detail" class="kas-brimo-sheet">
  <div class="kas-brimo-handle"></div>
  <!-- Ringkasan nominal + tipe di atas -->
  <div id="kas-brimo-detail-summary">
    <button onclick="kasBrimoBack()" class="kas-brimo-back" style="position:static;margin-right:8px"><i class="ti ti-arrow-left"></i></button>
    <div>
      <div id="kas-brimo-detail-badge"></div>
      <div id="kas-brimo-detail-nominal" style="font-size:22px;font-weight:800;letter-spacing:-0.5px;color:var(--ink)"></div>
    </div>
  </div>
  <!-- Hidden fields state -->
  <input type="hidden" id="kas-jrn-id">
  <input type="hidden" id="kas-jrn-tipe">
  <input type="hidden" id="kas-jrn-nominal">
  <!-- Form detail -->
  <div class="kas-brimo-detail-form">
    <div class="kas-brimo-field" id="kas-jrn-buku-field">
      <label class="kas-brimo-label">Buku</label>
      <input type="hidden" id="kas-jrn-buku" value="${window.ZENOT_PRIBADI ? 'pribadi' : 'usaha'}">
      <div id="kas-jrn-buku-seg" style="display:flex;gap:6px">
        <button type="button" class="kas-btn-pill" data-buku="usaha" onclick="kasSetBukuForm('usaha')">Usaha</button>
        <button type="button" class="kas-btn-pill" data-buku="pribadi" onclick="kasSetBukuForm('pribadi')">Pribadi</button>
      </div>
    </div>
    <div class="kas-brimo-field">
      <label class="kas-brimo-label">Tanggal</label>
      <input type="date" id="kas-jrn-tgl" class="kas-brimo-input" onchange="kasPjmAutoJatuhTempo('kas-pjm')">
    </div>
    <div class="kas-brimo-field">
      <label class="kas-brimo-label" id="kas-lbl-debit">Masuk ke Akun (Debit)</label>
      <select id="kas-jrn-akun-debit" style="display:none;pointer-events:none;position:absolute;width:0;height:0;opacity:0" tabindex="-1" aria-hidden="true" onchange="kasHitungJurnal()"><option value="">— Pilih Akun —</option></select>
      <div class="kas-akun-wrap">
        <div class="kas-akun-picker kas-brimo-picker" id="picker-debit" data-target="kas-jrn-akun-debit" data-picker="picker-debit">
          <span id="picker-debit-label" style="color:var(--ink3)">— Pilih Akun —</span>
          <i class="ti ti-chevron-down" style="font-size:11px;margin-left:auto;flex-shrink:0"></i>
        </div>
        <div class="kas-akun-list" id="picker-debit-list" style="display:none"></div>
      </div>
    </div>
    <div class="kas-brimo-field">
      <label class="kas-brimo-label" id="kas-lbl-kredit">Sumber Dana (Kredit)</label>
      <select id="kas-jrn-akun-kredit" style="display:none;pointer-events:none;position:absolute;width:0;height:0;opacity:0" tabindex="-1" aria-hidden="true" onchange="kasHitungJurnal()"><option value="">— Pilih Akun —</option></select>
      <div class="kas-akun-wrap">
        <div class="kas-akun-picker kas-brimo-picker" id="picker-kredit" data-target="kas-jrn-akun-kredit" data-picker="picker-kredit">
          <span id="picker-kredit-label" style="color:var(--ink3)">— Pilih Akun —</span>
          <i class="ti ti-chevron-down" style="font-size:11px;margin-left:auto;flex-shrink:0"></i>
        </div>
        <div class="kas-akun-list" id="picker-kredit-list" style="display:none"></div>
      </div>
    </div>
    <!-- PATUNGAN — khusus tipe Uang Keluar, muncul kalau saldo akun Kredit
         di atas kurang dari nominal transaksi. Lihat blok JS "PATUNGAN". -->
    <div class="kas-brimo-field" id="kas-split-wrap" style="display:none">
      <div id="kas-split-warn" style="font-size:12px;margin-bottom:4px"></div>
      <div id="kas-split-rows"></div>
      <button type="button" class="btn btn-sm" id="kas-split-add-btn" onclick="kasSplitAddRow()" style="display:none;margin-top:6px">
        <i class="ti ti-plus"></i> Tambah Akun (Patungan)
      </button>
    </div>
    <!-- HUTANG BARANG — muncul kalau tipe Uang Keluar & akun Debit bersaklar "Hutang Barang". Lihat blok JS "HUTANG BARANG". -->
    <div class="kas-brimo-field" id="kas-hutang-wrap" style="display:none">
      <label class="kas-brimo-label">Hutang Barang <span style="color:var(--ink3);font-weight:400">(tautkan ke bon)</span></label>
      <div id="kas-hutang-body"></div>
    </div>
    <!-- TENOR CICILAN — muncul otomatis kalau tipe Uang Keluar & akun Kredit = kewajiban ber-jatuh tempo (mis. S-PAYLATER). -->
    <div class="kas-brimo-field" id="kas-tenor-wrap" style="display:none">
      <label class="kas-brimo-label">Tenor Cicilan <span style="color:var(--ink3);font-weight:400">(berapa kali bayar)</span></label>
      <div id="kas-tenor-chips" style="display:flex;gap:6px;flex-wrap:wrap"></div>
      <div id="kas-tenor-info" style="font-size:12px;color:var(--ink2);margin-top:6px"></div>
    </div>
    <div class="kas-brimo-field">
      <label class="kas-brimo-label">Keterangan</label>
      <input type="text" id="kas-jrn-ket" class="kas-brimo-input" placeholder="mis: bayar iklan Shopee...">
    </div>
    <div class="kas-brimo-field kas-ref-field"
      <label class="kas-brimo-label">No. Referensi <span style="color:var(--ink3);font-weight:400">(opsional)</span></label>
      <input type="text" id="kas-jrn-ref" class="kas-brimo-input" placeholder="mis: INV-001">
    </div>

    <!-- ── Extra fields: hanya muncul saat tipe = pinjaman ── -->
    <div id="kas-pinjaman-extra" style="display:none">
      <div style="margin:8px 0 6px;font-size:11px;font-weight:700;letter-spacing:0.08em;color:var(--ink3);text-transform:uppercase">Detail Pinjaman</div>
      <div class="kas-brimo-field">
        <label class="kas-brimo-label">Nama Kreditur <span style="color:var(--danger)">*</span></label>
        <input type="text" id="kas-pjm-kreditur" class="kas-brimo-input" placeholder="mis: KUR BRI, Pak Hasan...">
      </div>
      <div style="display:flex;gap:10px">
        <div class="kas-brimo-field" style="flex:1">
          <label class="kas-brimo-label">Bunga (%/bln)</label>
          <input type="number" id="kas-pjm-bunga" class="kas-brimo-input" placeholder="0" min="0" step="0.1">
        </div>
        <div class="kas-brimo-field" style="flex:1">
          <label class="kas-brimo-label">Frekuensi</label>
          <select id="kas-pjm-frekuensi" class="kas-brimo-input" onchange="kasPjmFrekuensiChange(this.value,'kas-pjm')">
            <option value="bulanan" selected>Bulanan</option>
            <option value="tahunan">Tahunan</option>
          </select>
        </div>
      </div>
      <div style="display:flex;gap:10px">
        <div class="kas-brimo-field" style="flex:1">
          <label class="kas-brimo-label">Tgl Cicilan</label>
          <input type="number" id="kas-pjm-tgl-cicilan" class="kas-brimo-input" placeholder="mis: 10" min="1" max="31" inputmode="numeric" oninput="kasPjmAutoJatuhTempo('kas-pjm')">
        </div>
        <div class="kas-brimo-field" style="flex:1">
          <label class="kas-brimo-label kas-pjm-cicilan-lbl">Cicilan/Bulan <span style="color:var(--ink3);font-weight:400">(opsional)</span></label>
          <input type="text" id="kas-pjm-cicilan" class="kas-brimo-input kas-idr-input" placeholder="Rp0" inputmode="numeric">
        </div>
      </div>
      <div style="display:flex;gap:10px">
        <div class="kas-brimo-field kas-pjm-bln-wrap" style="flex:1;display:none">
          <label class="kas-brimo-label">Bulan Cicilan</label>
          <select id="kas-pjm-bln-cicilan" class="kas-brimo-input">
            <option value="">— Pilih —</option>
            <option value="1">Januari</option><option value="2">Februari</option><option value="3">Maret</option>
            <option value="4">April</option><option value="5">Mei</option><option value="6">Juni</option>
            <option value="7">Juli</option><option value="8">Agustus</option><option value="9">September</option>
            <option value="10">Oktober</option><option value="11">November</option><option value="12">Desember</option>
          </select>
        </div>
      </div>
      <div style="border-top:1px solid var(--ovl-0_07);margin:8px 0 4px;padding-top:8px;display:flex;gap:10px">
        <div class="kas-brimo-field" style="flex:1">
          <label class="kas-brimo-label" style="color:var(--ink3)">Tenor (bulan) <span style="font-size:10px">↓ auto</span></label>
          <input type="number" id="kas-pjm-tenor" class="kas-brimo-input" placeholder="mis: 12" min="1" oninput="kasPjmAutoJatuhTempo('kas-pjm')">
        </div>
        <div class="kas-brimo-field" style="flex:1">
          <label class="kas-brimo-label" style="color:var(--ink3)">Jatuh Tempo <span style="font-size:10px">↓ auto</span></label>
          <input type="date" id="kas-pjm-jatuh-tempo" class="kas-brimo-input">
        </div>
      </div>
    </div>

    <div id="kas-preview-entry" style="display:none;background:var(--cream2);border:1.5px dashed var(--ink3);padding:8px 12px;border-radius:8px;font-size:12px;margin-bottom:4px;color:var(--ink2)">
      <b>Preview Jurnal:</b><br><span id="kas-preview-text"></span>
    </div>
  </div>
  <!-- Sticky action bar -->
  <div class="kas-brimo-action-bar">
    <button class="kas-brimo-btn-batal" onclick="kasBrimoClose()"><i class="ti ti-x"></i> Batal</button>
    <button class="kas-brimo-btn-simpan" onclick="kasSimpanJurnal()"><i class="ti ti-device-floppy"></i> Simpan</button>
  </div>
</div>

<!-- ══════════════════════════════════════════════════════ -->
<!-- AKUN PICKER — sheet full, muncul dari bawah, dipakai   -->
<!-- SEMUA picker akun (Tambah maupun Edit)                 -->
<!-- ══════════════════════════════════════════════════════ -->
<div id="kas-akun-picker-overlay" onclick="kasAkunPickerClose()"></div>
<div id="kas-sheet-akun-picker">
  <button type="button" id="kas-akun-picker-close" onclick="kasAkunPickerClose()" aria-label="Tutup"><i class="ti ti-x"></i></button>
  <div class="kas-brimo-handle"></div>
  <div id="kas-akun-picker-title" class="kas-brimo-sheet-title">Pilih Akun</div>
  <div id="kas-akun-picker-search-wrap">
    <input type="text" id="kas-akun-picker-search" placeholder="Cari akun..."
      autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false"
      oninput="kasAkunPickerFilter(this.value)">
  </div>
  <div id="kas-akun-picker-list"></div>
</div>

<!-- ══════════════════════════════════════════════════════ -->
<!-- MODAL: EDIT TRANSAKSI (desktop + mobile edit)         -->
<!-- ══════════════════════════════════════════════════════ -->
<div class="modal-overlay" id="modal-kas-transaksi" onclick="if(event.target===this)hideModal('modal-kas-transaksi')">
  <div class="modal" style="max-width:520px;width:100%">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;padding-bottom:10px;border-bottom:2px dashed var(--ink3)">
      <div class="modal-title" id="kas-form-title" style="margin:0;border:none;padding:0;font-size:18px"><i class="ti ti-edit"></i> Edit Transaksi</div>
      <button onclick="hideModal('modal-kas-transaksi')" style="background:none;border:none;font-size:22px;cursor:pointer;color:var(--ink3);line-height:1;padding:4px 8px">&#10005;</button>
    </div>
    <input type="hidden" id="kas-edit-id">
    <div id="kas-edit-rincian" style="display:none"></div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px">
      <div class="form-group" style="flex:1 1 120px;min-width:110px"><label>Tanggal</label><input type="date" id="kas-edit-tgl" onchange="kasPjmAutoJatuhTempo('kas-edit-pjm')"></div>
      <div class="form-group" style="flex:1 1 140px;min-width:130px"><label>Tipe</label>
        <select id="kas-edit-tipe" onchange="kasOnEditTipeChange()" style="display:none">
          <option value="jurnal">Jurnal Umum</option>
          <option value="bayar_pinjaman">Bayar Pinjaman</option>
          <option value="pinjaman">Pinjaman</option>
          <option value="keluar">Uang Keluar</option>
          <option value="masuk">Uang Masuk</option>
          <option value="penarikan">Penarikan Tunai</option>
        </select>
        <div id="kas-edit-tipe-picker" class="kas-tipe-picker" onclick="kasToggleTipePicker(this)" style="position:relative">
          <div class="kas-tipe-picker-val">
            <span class="kas-tipe-picker-icon"></span>
            <span class="kas-tipe-picker-lbl">Pilih Tipe</span>
          </div>
          <i class="ti ti-chevron-down" style="font-size:14px;color:var(--ink3);transition:transform 0.2s"></i>
        </div>
      </div>
      <div class="form-group" style="flex:1 1 130px;min-width:120px"><label>Nominal (Rp)</label><input type="text" inputmode="numeric" id="kas-edit-nominal" placeholder="0" oninput="kasHitungEditJurnal()" style="cursor:pointer"></div>
    </div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px">
      <div class="form-group" style="flex:1 1 160px;min-width:140px">
        <label id="kas-edit-lbl-debit">Masuk ke Akun (Debit)</label>
        <select id="kas-edit-akun-debit" style="display:none;pointer-events:none;position:absolute;width:0;height:0;opacity:0" tabindex="-1" aria-hidden="true" onchange="kasHitungEditJurnal()"><option value="">— Pilih Akun —</option></select>
        <div class="kas-akun-picker kas-brimo-picker" id="picker-edit-debit" data-target="kas-edit-akun-debit" data-picker="picker-edit-debit">
          <span id="picker-edit-debit-label" style="color:var(--ink3)">— Pilih Akun —</span>
          <i class="ti ti-chevron-down" style="font-size:11px;margin-left:auto;flex-shrink:0"></i>
        </div>
      </div>
      <div class="form-group" style="flex:1 1 160px;min-width:140px">
        <label id="kas-edit-lbl-kredit">Sumber Dana (Kredit)</label>
        <select id="kas-edit-akun-kredit" style="display:none;pointer-events:none;position:absolute;width:0;height:0;opacity:0" tabindex="-1" aria-hidden="true" onchange="kasHitungEditJurnal()"><option value="">— Pilih Akun —</option></select>
        <div class="kas-akun-picker kas-brimo-picker" id="picker-edit-kredit" data-target="kas-edit-akun-kredit" data-picker="picker-edit-kredit">
          <span id="picker-edit-kredit-label" style="color:var(--ink3)">— Pilih Akun —</span>
          <i class="ti ti-chevron-down" style="font-size:11px;margin-left:auto;flex-shrink:0"></i>
        </div>
      </div>
    </div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px">
      <div class="form-group" style="flex:2 1 200px"><label>Keterangan</label><input type="text" id="kas-edit-ket" placeholder="mis: bayar iklan Shopee..."></div>
      <div class="form-group" style="flex:1 1 120px"><label>No. Referensi <span style="color:var(--ink3);font-weight:400">(opsional)</span></label><input type="text" id="kas-edit-ref" placeholder="mis: INV-001"></div>
    </div>
    <!-- ── Extra fields: hanya muncul saat tipe = pinjaman (modal Edit) ── -->
    <div id="kas-edit-pinjaman-extra" style="display:none;margin-bottom:10px">
      <div style="margin:8px 0 6px;font-size:11px;font-weight:700;letter-spacing:0.08em;color:var(--ink3);text-transform:uppercase">Detail Pinjaman</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:8px">
        <div class="form-group" style="flex:2 1 160px"><label>Nama Kreditur <span style="color:var(--danger)">*</span></label><input type="text" id="kas-edit-pjm-kreditur" placeholder="mis: KUR BRI, Pak Hasan..."></div>
        <div class="form-group" style="flex:1 1 90px"><label>Bunga (%/bln)</label><input type="number" id="kas-edit-pjm-bunga" placeholder="0" min="0" step="0.1"></div>
        <div class="form-group" style="flex:1 1 100px"><label>Frekuensi</label>
          <select id="kas-edit-pjm-frekuensi" onchange="kasPjmFrekuensiChange(this.value,'kas-edit-pjm')">
            <option value="bulanan" selected>Bulanan</option>
            <option value="tahunan">Tahunan</option>
          </select>
        </div>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:8px">
        <div class="form-group" style="flex:1 1 80px"><label>Tgl Cicilan</label><input type="number" id="kas-edit-pjm-tgl-cicilan" placeholder="mis: 10" min="1" max="31" oninput="kasPjmAutoJatuhTempo('kas-edit-pjm')"></div>
        <div class="form-group" style="flex:1 1 140px"><label class="kas-edit-pjm-cicilan-lbl">Cicilan/Bulan <span style="color:var(--ink3);font-weight:400">(opsional)</span></label><input type="text" id="kas-edit-pjm-cicilan" class="kas-idr-input" placeholder="Rp0" inputmode="numeric"></div>
      </div>
      <div class="form-group kas-edit-pjm-bln-wrap" style="display:none"><label>Bulan Cicilan</label>
        <select id="kas-edit-pjm-bln-cicilan">
          <option value="">— Pilih —</option>
          <option value="1">Januari</option><option value="2">Februari</option><option value="3">Maret</option>
          <option value="4">April</option><option value="5">Mei</option><option value="6">Juni</option>
          <option value="7">Juli</option><option value="8">Agustus</option><option value="9">September</option>
          <option value="10">Oktober</option><option value="11">November</option><option value="12">Desember</option>
        </select>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;border-top:1px solid var(--ovl-0_07);margin-top:8px;padding-top:8px">
        <div class="form-group" style="flex:1 1 80px"><label style="color:var(--ink3)">Tenor (bulan) <span style="font-size:10px">↓ auto</span></label><input type="number" id="kas-edit-pjm-tenor" placeholder="mis: 12" min="1" oninput="kasPjmAutoJatuhTempo('kas-edit-pjm')"></div>
        <div class="form-group" style="flex:1 1 140px"><label style="color:var(--ink3)">Jatuh Tempo <span style="font-size:10px">↓ auto</span></label><input type="date" id="kas-edit-pjm-jatuh-tempo"></div>
      </div>
    </div>

    <div id="kas-edit-preview" style="display:none;background:var(--cream2);border:1.5px dashed var(--ink3);padding:8px 12px;border-radius:2px;font-size:12px;margin-bottom:10px;color:var(--ink2)">
      <b>Preview Jurnal:</b><br><span id="kas-edit-preview-text"></span>
    </div>
    <div class="modal-actions" style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">
      <button class="btn btn-sm" onclick="kasHapusDariModal()" id="kas-edit-btn-hapus" style="display:none;background:var(--danger);color:#fff;border-color:var(--danger)"><i class="ti ti-trash"></i> Hapus</button>
      <button class="btn btn-sm" onclick="hideModal('modal-kas-transaksi')" style="flex:1"><i class="ti ti-x"></i> Batal</button>
      <button class="btn btn-primary btn-sm" onclick="kasUpdateJurnal()" style="flex:1"><i class="ti ti-device-floppy"></i> Simpan</button>
    </div>
  </div>
</div>

<!-- MODAL: TAMBAH/EDIT AKUN -->
<div class="modal-overlay" id="modal-kas-akun" onclick="if(event.target===this)hideModal('modal-kas-akun')">
  <div class="modal" style="max-width:520px;width:100%">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;padding-bottom:10px;border-bottom:2px dashed var(--ink3)">
      <div class="modal-title" id="akun-form-title" style="margin:0;border:none;padding:0;font-size:18px"><i class="ti ti-plus"></i> Tambah Akun Baru</div>
      <button onclick="hideModal('modal-kas-akun')" style="background:none;border:none;font-size:22px;cursor:pointer;color:var(--ink3);line-height:1;padding:4px 8px">&#10005;</button>
    </div>
    <input type="hidden" id="akun-edit-id">
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;margin-bottom:10px">
      <div class="form-group" style="flex:0 1 100px;min-width:90px"><label>Kode Akun</label><input type="text" id="akun-kode" placeholder="otomatis"></div>
      <div class="form-group" style="flex:1 1 160px;min-width:140px"><label>Nama Akun</label><input type="text" id="akun-nama" placeholder="mis: Kas Tunai"></div>
      <div class="form-group" style="flex:1 1 140px;min-width:120px"><label>Kelompok</label>
        <select id="akun-kelompok" style="width:100%" onchange="kasAkunFormRefresh()">
          <option value="aset">Aset</option>
          <option value="kewajiban">Kewajiban</option>
          <option value="modal">Modal</option>
          <option value="pendapatan">Pendapatan</option>
          <option value="beban">Beban</option>
        </select>
      </div>
      <div class="form-group" id="akun-sub-wrap" style="flex:1 1 140px;min-width:120px"><label>Sub Kelompok <span style="color:var(--ink3);font-weight:400">(opsional)</span></label><input type="text" id="akun-sub" placeholder="mis: Kas & Bank"></div>
      <div class="form-group" id="akun-jenis-wrap" style="flex:1 1 140px;min-width:120px"><label>Jenis Akun <span style="color:var(--ink3);font-weight:400">(menentukan sifat akun)</span></label>
        <select id="akun-jenis" style="width:100%" onchange="kasAkunFormRefresh()"><option value="">— tanpa jenis —</option></select>
      </div>
      <div class="form-group" id="akun-jenis-baru-wrap" style="flex:1 1 140px;min-width:120px;display:none"><label>Nama Jenis Baru</label><input type="text" id="akun-jenis-baru" placeholder="mis: Dompet Digital"></div>
      <div class="form-group" style="flex:1 1 140px;min-width:120px"><label>Buku</label>
        <select id="akun-entitas" style="width:100%" onchange="kasAkunFormRefresh()">
          <option value="usaha">Usaha</option>
          <option value="pribadi">Pribadi</option>
        </select>
      </div>
      <div class="form-group" id="akun-limit-wrap" style="flex:1 1 100%;min-width:120px;display:none"><label>Limit Kredit <span style="color:var(--ink3);font-weight:400">(opsional — plafon, mis. SPayLater 300.000)</span></label><input type="text" inputmode="numeric" id="akun-limit" placeholder="kosong = tanpa limit"></div>
      <div class="form-group" id="akun-jt-wrap" style="flex:1 1 100%;min-width:120px;display:none"><label>Jatuh Tempo Tagihan <span style="color:var(--ink3);font-weight:400">(opsional — tanggal tiap bulan, 1-31)</span></label><input type="number" id="akun-jt" min="1" max="31" step="1" placeholder="mis: 5"></div>
      <div class="form-group" id="akun-induk-wrap" style="flex:1 1 100%;min-width:120px"><label>Akun Induk <span style="color:var(--ink3);font-weight:400">(opsional — mengelompokkan di tabel)</span></label>
        <select id="akun-induk" style="width:100%"><option value="">— tanpa induk —</option></select>
      </div>
      <div class="form-group" id="akun-tampil-wrap" style="flex:1 1 100%;display:none"><label>Ikon &amp; Warna <span style="color:var(--ink3);font-weight:400">(tampilan di daftar akun)</span></label>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <span id="akun-ikon-prev"></span>
          <button type="button" class="btn btn-sm" onclick="kasIkonToggle()"><i class="ti ti-icons"></i> Pilih ikon</button>
          <input type="text" id="akun-ikon-emoji" placeholder="emoji / inisial (mis. BCA)" maxlength="5" style="width:170px" oninput="kasIkonEmoji(this.value)">
          <button type="button" class="btn btn-sm" onclick="kasIkonReset()">Bawaan</button>
        </div>
        <div id="akun-ikon-pick" style="display:none;margin-top:8px">
          <div class="akt-pktab"><button type="button" id="akt-pktab-dasar" onclick="kasIkonTab('dasar')">Dasar</button><button type="button" id="akt-pktab-logo" onclick="kasIkonTab('logo')">Logo</button></div>
          <div id="akun-pk-dasar">
            <div style="font-size:11px;font-weight:700;color:var(--ink3);margin-bottom:4px">INISIAL BANK / DOMPET DIGITAL</div><div id="akun-bank-row" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px"></div>
            <input type="text" id="akun-ikon-cari" placeholder="Cari ikon (mis. bank, bensin, makan, listrik)…" oninput="kasIkonRender()" style="width:100%">
            <div id="akun-ikon-grid"></div>
          </div>
          <div id="akun-pk-logo" style="display:none">
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
              <input type="text" id="akun-logo-cari" placeholder="Cari logo…" oninput="kasLogoRender()" style="flex:1 1 140px;min-width:120px">
              <button type="button" class="btn btn-sm" onclick="document.getElementById('akun-logo-file').click()"><i class="ti ti-upload"></i> Unggah logo</button>
              <button type="button" class="btn btn-sm" id="akun-logo-kelola" onclick="kasLogoToggleKelola()"><i class="ti ti-settings"></i> Kelola</button>
              <input type="file" id="akun-logo-file" accept="image/*" multiple style="display:none" onchange="kasLogoUnggah(this.files); this.value=''">
            </div>
            <div id="akun-logo-info" style="font-size:11.5px;color:var(--ink3);margin-top:6px"></div>
            <div id="akun-logo-grid"></div>
          </div>
        </div>
        <div id="akun-warna-row" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"></div>
        <input type="hidden" id="akun-ikon"><input type="hidden" id="akun-warna">
      </div>
      <div class="form-group" id="akun-tunai-wrap" style="flex:1 1 100%;display:none"><label style="display:flex;align-items:center;gap:8px;font-weight:600;cursor:pointer"><input type="checkbox" id="akun-tunai" style="width:22px;height:22px;padding:0;margin:0;flex-shrink:0;accent-color:#2B2B2B;cursor:pointer"> Akun uang tunai <span style="color:var(--ink3);font-weight:400">(dipakai untuk Penarikan Tunai)</span></label></div>
    </div>
    <div class="modal-actions">
      <button class="btn btn-primary btn-sm" onclick="kasSimpanAkun()"><i class="ti ti-device-floppy"></i> Simpan</button>
      <button class="btn btn-sm" onclick="hideModal('modal-kas-akun')"><i class="ti ti-x"></i> Batal</button>
    </div>
  </div>
</div>

<!-- MODAL: JENIS AKUN -->
<div class="modal-overlay" id="modal-kas-jenis" onclick="if(event.target===this)hideModal('modal-kas-jenis')">
  <div class="modal" style="max-width:880px;width:100%">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;padding-bottom:10px;border-bottom:2px dashed var(--ink3)">
      <div class="modal-title" style="margin:0;border:none;padding:0;font-size:18px"><i class="ti ti-tags"></i> Jenis Akun</div>
      <button onclick="hideModal('modal-kas-jenis')" style="background:none;border:none;font-size:22px;cursor:pointer;color:var(--ink3);line-height:1;padding:4px 8px">&#10005;</button>
    </div>
    <p style="font-size:12px;color:var(--ink3);margin:0 0 10px;line-height:1.6">Jenis menentukan sifat akun. Centang saklar sesuai fungsinya — sistem membaca saklar ini, bukan nama. Arahkan kursor ke judul kolom untuk penjelasan. Mengganti nama jenis aman: akun-akunnya ikut.</p>
    <div style="overflow:auto;max-height:52vh;border:1px solid var(--ovl-0_18)">
      <table class="tbl" style="margin:0"><thead id="kas-jenis-thead"></thead><tbody id="kas-jenis-tbody"></tbody></table>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end;margin-top:12px">
      <div class="form-group" style="flex:1 1 200px;margin:0"><label>Jenis baru</label><input type="text" id="kas-jenis-baru-nama" placeholder="mis: Dompet Digital"></div>
      <div class="form-group" style="flex:0 1 160px;margin:0"><label>Kelompok</label>
        <select id="kas-jenis-baru-kel" style="width:100%"><option value="aset">Aset</option><option value="kewajiban">Kewajiban</option><option value="modal">Modal</option><option value="pendapatan">Pendapatan</option><option value="beban">Beban</option></select>
      </div>
      <button class="btn btn-sm btn-primary" onclick="kasJenisTambah()"><i class="ti ti-plus"></i> Tambah Jenis</button>
    </div>
  </div>
</div>

<!-- MODAL: TAMBAH REKENING -->
<div class="modal-overlay" id="modal-kas-rekening" onclick="if(event.target===this)hideModal('modal-kas-rekening')">
  <div class="modal" style="max-width:520px;width:100%">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;padding-bottom:10px;border-bottom:2px dashed var(--ink3)">
      <div class="modal-title" style="margin:0;border:none;padding:0;font-size:18px"><i class="ti ti-building-bank"></i> Tambah Rekening</div>
      <button onclick="hideModal('modal-kas-rekening')" style="background:none;border:none;font-size:22px;cursor:pointer;color:var(--ink3);line-height:1;padding:4px 8px">&#10005;</button>
    </div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;margin-bottom:10px">
      <div class="form-group" style="flex:1 1 100%"><label>Nama Rekening</label><input type="text" id="rek-nama" placeholder="mis: BCA Pribadi / GoPay / Dompet"></div>
      <div class="form-group" style="flex:1 1 140px"><label>Buku</label>
        <select id="rek-buku" style="width:100%" onchange="kasRekeningRefresh()"><option value="usaha">Usaha</option><option value="pribadi">Pribadi</option></select>
      </div>
      <div class="form-group" style="flex:1 1 160px"><label>Jenis</label><select id="rek-jenis" style="width:100%" onchange="kasRekeningRefresh()"></select></div>
      <div class="form-group" style="flex:1 1 100%"><label style="display:flex;align-items:center;gap:8px;font-weight:600;cursor:pointer"><input type="checkbox" id="rek-tunai"> Uang tunai / dompet fisik <span style="color:var(--ink3);font-weight:400">(untuk Penarikan Tunai)</span></label></div>
      <div class="form-group" style="flex:1 1 160px"><label>Saldo Awal (Rp) <span style="color:var(--ink3);font-weight:400">(opsional)</span></label><input type="text" inputmode="numeric" id="rek-saldo" placeholder="0" oninput="idrInput('rek-saldo')"></div>
      <div class="form-group" style="flex:1 1 140px"><label>Tanggal Saldo Awal</label><input type="date" id="rek-tgl"></div>
      <div class="form-group" style="flex:1 1 100%"><label>Saldo awal dicatat terhadap <span style="color:var(--ink3);font-weight:400">(akun Modal)</span></label><select id="rek-lawan" style="width:100%"></select></div>
      <div class="form-group" style="flex:0 1 140px"><label>Kode <span style="color:var(--ink3);font-weight:400">(opsional)</span></label><input type="text" id="rek-kode" placeholder="otomatis"></div>
    </div>
    <div class="modal-actions">
      <button class="btn btn-primary btn-sm" onclick="kasSimpanRekening()"><i class="ti ti-device-floppy"></i> Simpan</button>
      <button class="btn btn-sm" onclick="hideModal('modal-kas-rekening')"><i class="ti ti-x"></i> Batal</button>
    </div>
  </div>
</div>

<!-- MODAL: LEMBAR AKSI AKUN (ketuk baris) -->
<div class="modal-overlay" id="modal-kas-aksi" onclick="if(event.target===this)hideModal('modal-kas-aksi')">
  <div class="modal" style="max-width:440px;width:100%">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;padding-bottom:10px;border-bottom:2px dashed var(--ink3)">
      <div id="aksi-judul" style="display:flex;align-items:center;gap:10px;min-width:0"></div>
      <button onclick="hideModal('modal-kas-aksi')" style="background:none;border:none;font-size:22px;cursor:pointer;color:var(--ink3);line-height:1;padding:4px 8px">&#10005;</button>
    </div>
    <div id="aksi-isi" style="display:flex;flex-direction:column;gap:8px"></div>
  </div>
</div>

<!-- MODAL: JADIKAN SUB DARI -->
<div class="modal-overlay" id="modal-kas-pindah" onclick="if(event.target===this)hideModal('modal-kas-pindah')">
  <div class="modal" style="max-width:480px;width:100%">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;padding-bottom:10px;border-bottom:2px dashed var(--ink3)">
      <div class="modal-title" style="margin:0;border:none;padding:0;font-size:18px"><i class="ti ti-corner-down-right"></i> Jadikan Sub Akun</div>
      <button onclick="hideModal('modal-kas-pindah')" style="background:none;border:none;font-size:22px;cursor:pointer;color:var(--ink3);line-height:1;padding:4px 8px">&#10005;</button>
    </div>
    <p id="pindah-info" style="font-size:13px;color:var(--ink2);margin:0 0 8px"></p>
    <div class="form-group"><select id="pindah-induk" style="width:100%"></select></div>
    <label style="display:flex;align-items:center;gap:8px;font-weight:600;cursor:pointer;margin:6px 0 12px"><input type="checkbox" id="pindah-kode" checked> Ubah kode mengikuti induk <span style="color:var(--ink3);font-weight:400">(mis. 5-100.01)</span></label>
    <div class="modal-actions">
      <button class="btn btn-primary btn-sm" onclick="kasEksekusiPindah()"><i class="ti ti-check"></i> Pindahkan</button>
      <button class="btn btn-sm" onclick="hideModal('modal-kas-pindah')"><i class="ti ti-x"></i> Batal</button>
    </div>
  </div>
</div>

<!-- MODAL: GABUNG AKUN -->
<div class="modal-overlay" id="modal-kas-gabung" onclick="if(event.target===this)hideModal('modal-kas-gabung')">
  <div class="modal" style="max-width:480px;width:100%">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;padding-bottom:10px;border-bottom:2px dashed var(--ink3)">
      <div class="modal-title" style="margin:0;border:none;padding:0;font-size:18px"><i class="ti ti-arrows-join"></i> Gabung Akun</div>
      <button onclick="hideModal('modal-kas-gabung')" style="background:none;border:none;font-size:22px;cursor:pointer;color:var(--ink3);line-height:1;padding:4px 8px">&#10005;</button>
    </div>
    <input type="hidden" id="gab-sumber-id">
    <div class="form-group"><label>Akun yang digabung</label><div id="gab-sumber" style="padding:6px 0"></div></div>
    <div class="form-group"><label>Gabung ke akun</label><select id="gab-tujuan" style="width:100%"></select></div>
    <p id="gab-info" style="font-size:12px;color:var(--ink3);line-height:1.6;margin:0 0 12px"></p>
    <div class="modal-actions">
      <button class="btn btn-primary btn-sm" id="gab-btn" onclick="kasEksekusiGabung()"><i class="ti ti-arrows-join"></i> Gabungkan</button>
      <button class="btn btn-sm" onclick="hideModal('modal-kas-gabung')"><i class="ti ti-x"></i> Batal</button>
    </div>
  </div>
</div>
`);
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', _kasInjectSheets);
} else {
  _kasInjectSheets();
}

// ─── TAB ─────────────────────────────────────────────────────
// ── Kas tab meta ─────────────────────────────────────────────
var _kasTabMeta = {
  jurnal:   { label:'Jurnal Harian', icon:'ti-notebook'      },
  laporan:  { label:'Laporan',       icon:'ti-chart-bar'     },
  akun:     { label:'Kelola Akun',   icon:'ti-settings'      },
  cashflow: { label:'Cashflow',      icon:'ti-chart-donut-3' },
};

// ── Tab dropdown portal ───────────────────────────────────────
function _kasEnsureTabDD() {
  if (document.getElementById('kas-tab-dropdown')) return;
  var dd = document.createElement('div');
  dd.id = 'kas-tab-dropdown';
  dd.innerHTML =
    '<div class="dd-section">Menu</div>' +
    '<button class="dd-item active" data-tab="jurnal" onclick="kasGotoTab(&quot;jurnal&quot;)"><i class="ti ti-notebook"></i> Jurnal Harian</button>' +
    '<button class="dd-item" data-tab="laporan" onclick="kasGotoTab(&quot;laporan&quot;)"><i class="ti ti-chart-bar"></i> Laporan</button>' +
    '<button class="dd-item" data-tab="cashflow" onclick="kasGotoTab(&quot;cashflow&quot;)"><i class="ti ti-chart-donut-3"></i> Cashflow</button>' +
    '<button class="dd-item" data-tab="akun" onclick="kasGotoTab(&quot;akun&quot;)"><i class="ti ti-settings"></i> Kelola Akun</button>';
  document.body.appendChild(dd);
}

function kasToggleTabDD() {
  _kasEnsureTabDD();
  var dd  = document.getElementById('kas-tab-dropdown');
  var btn = document.getElementById('kas-tab-trigger');
  if (!dd || !btn) return;
  var isOpen = dd.classList.contains('open');
  if (!isOpen) {
    var rect = btn.getBoundingClientRect();
    dd.style.top   = (rect.bottom + 6) + 'px';
    if (window.innerWidth > 900) {   // desktop: tetap rata kanan tombol (seperti semula)
      dd.style.left  = 'auto';
      dd.style.right = (window.innerWidth - rect.right) + 'px';
    } else {                         // HP: tombol di kiri → menu rata kiri tombol
      dd.style.left  = Math.max(8, Math.min(rect.left, window.innerWidth - 208)) + 'px';
      dd.style.right = 'auto';
    }
  }
  dd.classList.toggle('open', !isOpen);
  btn.classList.toggle('open', !isOpen);
}

// ── Buku dropdown portal (tema sama dengan dropdown tab) ──────
var _kasBukuMeta = {
  usaha:   { label:'Buku: Usaha',   icon:'ti-building-store' },
  pribadi: { label:'Buku: Pribadi', icon:'ti-user'           },
  semua:   { label:'Buku: Semua',   icon:'ti-books'          }
};

function _kasEnsureBukuDD() {
  if (document.getElementById('kas-buku-dropdown')) return;
  var dd = document.createElement('div');
  dd.id = 'kas-buku-dropdown';
  dd.innerHTML = '<div class="dd-section">Buku</div>' + Object.keys(_kasBukuMeta).map(function(k) {
    return '<button class="dd-item' + (k === _kasBuku ? ' active' : '') + '" data-buku="' + k + '" onclick="kasSetBuku(&quot;' + k + '&quot;)"><i class="ti ' + _kasBukuMeta[k].icon + '"></i> ' + _kasBukuMeta[k].label + '</button>';
  }).join('');
  document.body.appendChild(dd);
}

function kasToggleBukuDD() {
  _kasEnsureBukuDD();
  var dd  = document.getElementById('kas-buku-dropdown');
  var btn = document.getElementById('kas-buku-trigger');
  if (!dd || !btn) return;
  var isOpen = dd.classList.contains('open');
  if (!isOpen) {
    var rect = btn.getBoundingClientRect();
    dd.style.top   = (rect.bottom + 6) + 'px';
    if (window.innerWidth > 900) {
      dd.style.left  = 'auto';
      dd.style.right = (window.innerWidth - rect.right) + 'px';
    } else {
      dd.style.left  = Math.max(8, Math.min(rect.left, window.innerWidth - 208)) + 'px';
      dd.style.right = 'auto';
    }
  }
  dd.classList.toggle('open', !isOpen);
  btn.classList.toggle('open', !isOpen);
}

// ── Filter periode pil atas (13 Nov 2026: dulu dropdown bulan; sekarang picker periode bersama periode-picker.js) ──
// Tiap picker di halaman Kas punya state SENDIRI (pil atas, Laporan, Cashflow) dan terpisah dari halaman lain.
var _kasPer = zpDefault('bulan-ini');   // pil atas: Jurnal, kartu ringkasan, dan Laporan (selama Laporan tidak dipilih manual)
function _kasPerSyncLabel() {
  var lbl = document.getElementById('kas-bulan-label');
  if (lbl) lbl.textContent = zpLabel(_kasPer);
}
function kasPerOpen(btn) {
  zpOpen(btn, {
    get: function() { return _kasPer; },
    set: function(s) { _kasPer = s; },
    onApply: function() {
      _kasLapPerManual = false;   // ganti periode di atas → Laporan ikut lagi
      kasApplyFilter();
      _kasPerSyncLabel();
      var _act = document.querySelector('#page-kas .kas-panel.active');
      if (_act && _act.id === 'kas-panel-laporan') kasRenderLaporan();
    }
  });
}

// Tutup semua dropdown kas kalau klik luar
document.addEventListener('click', function(e) {
  if (!e.target.closest('#kas-tab-trigger') && !e.target.closest('#kas-tab-dropdown')) {
    var dd = document.getElementById('kas-tab-dropdown');
    var btn = document.getElementById('kas-tab-trigger');
    if (dd) dd.classList.remove('open');
    if (btn) btn.classList.remove('open');
  }
  if (!e.target.closest('#kas-buku-trigger') && !e.target.closest('#kas-buku-dropdown')) {
    var ddB = document.getElementById('kas-buku-dropdown');
    var btnB = document.getElementById('kas-buku-trigger');
    if (ddB) ddB.classList.remove('open');
    if (btnB) btnB.classList.remove('open');
  }
});

function kasGotoTab(tab) {
  const tabs = ['jurnal','laporan','akun','cashflow'];
  // Sync dropdown
  var tabDD = document.getElementById('kas-tab-dropdown');
  if (tabDD) tabDD.querySelectorAll('.dd-item').forEach(function(el) {
    el.classList.toggle('active', el.dataset.tab === tab);
  });
  var meta = _kasTabMeta[tab];
  if (meta) {
    var lbl = document.getElementById('kas-tab-label');
    var icn = document.getElementById('kas-tab-icon');
    if (lbl) lbl.textContent = meta.label;
    if (icn) icn.className = 'ti ' + meta.icon;
  }
  var dd = document.getElementById('kas-tab-dropdown');
  var btn = document.getElementById('kas-tab-trigger');
  if (dd) dd.classList.remove('open');
  if (btn) btn.classList.remove('open');
  document.querySelectorAll('#page-kas .kas-tab').forEach((t,i) => t.classList.toggle('active', tabs[i] === tab));
  document.querySelectorAll('#page-kas .kas-panel').forEach(p => {
    p.classList.remove('active');
    p.style.overflowY = '';
    p.style.height    = '';
    p.style.maxHeight = '';
    p.style.padding   = '';
    p.style.flex      = '';
    p.style.minHeight = '';
  });
  var targetPanel = document.getElementById('kas-panel-' + tab);
  if (targetPanel) {
    targetPanel.classList.add('active');
    if (tab === 'akun') {
      // Panel akun: lock height via window.innerHeight agar tidak ikut dvh dinamis
      _kasLockPanelHeight(targetPanel);
      if (!targetPanel._kasResizeHandler) {
        targetPanel._kasResizeHandler = function() {
          var active = document.querySelector('#page-kas .kas-panel.active');
          if (active && active.id === 'kas-panel-akun') _kasLockPanelHeight(active);
        };
        window.addEventListener('resize', targetPanel._kasResizeHandler, { passive: true });
      }
    }
    // Panel laporan: pakai flex column chain — tidak perlu lock height manual
  }
  var toolbar = document.getElementById('kas-jurnal-toolbar');
  if (toolbar) toolbar.style.display = tab === 'jurnal' ? 'flex' : 'none';
  if (tab === 'laporan') kasRenderLaporan();
  // Balik ke Jurnal: gambar ulang dari data yang sudah ada (tanpa fetch) supaya ikon/logo yang baru diganti di Kelola Akun langsung tampil
  if (tab === 'jurnal' && _kasJurnalAll && _kasJurnalAll.length) kasApplyFilter();
  if (tab === 'akun')    kasLoadAkun();
  if (tab === 'cashflow') kasRenderCashflowTab();
}

// 12 Okt 2026: DULU tinggi = window.innerHeight − tinggi top-bar − tinggi tab bar, dihitung SEKALI saat ganti tab. Dua cacat:
//  (1) tidak menghitung header halaman ("Kas & Jurnal") di atas panel → panel kelebihan tinggi, baris paling bawah terpotong di bawah layar (laptop);
//  (2) top-bar bisa collapse/expand (swipe di HP) tapi tinggi tidak dihitung ulang → panel tetap kecil, sisa layar kosong di bawah kartu (HP).
// Sekarang: tinggi = tinggi viewport − posisi atas panel yang SEBENARNYA (pola sama dgn _kasSetCardHeight di tab Jurnal),
// dihitung ulang tiap top-bar selesai collapse/expand, resize, ganti orientasi, dan setelah daftar akun dimuat.
function _kasLockPanelHeight(panel) {
  if (!panel) return;
  panel.style.height    = '';       // reset dulu supaya posisi atas terukur apa adanya
  panel.style.maxHeight = '';
  var top  = panel.getBoundingClientRect().top;
  var winH = (window.visualViewport ? window.visualViewport.height : window.innerHeight);
  var avail = Math.floor(winH - top);
  if (avail > 100) {
    panel.style.height    = avail + 'px';
    panel.style.maxHeight = avail + 'px';
    panel.style.flex      = 'none';
    panel.style.minHeight = '0';
    panel.style.overflowY = 'auto';
  }
}
function _kasRelockAkun() {
  var p = document.getElementById('kas-panel-akun');
  if (p && p.classList.contains('active')) requestAnimationFrame(function() { _kasLockPanelHeight(p); });
}

// ─── BUKU USAHA / PRIBADI (5 Nov 2026) ────────────────────────
// Satu jurnal, dua buku: tiap akun & baris jurnal punya kolom `entitas` ('usaha' | 'pribadi'). Halaman ini menampilkan buku yang dipilih
// (default Usaha); pemilih akun saat mencatat transaksi SELALU memuat semua akun supaya transaksi lintas buku bisa dicatat
// (DB memecahnya otomatis ke Prive / Modal Disetor — lihat zenoot-pisah-pribadi-usaha.sql).
let _kasBuku = 'usaha';
try { _kasBuku = localStorage.getItem('kas_buku') || 'usaha'; } catch(e) {}
if (['usaha','pribadi','semua'].indexOf(_kasBuku) === -1) _kasBuku = 'usaha';
if (window.innerWidth <= 900) _kasBuku = 'usaha';   // HP (app utama): buku selalu Usaha, pilihan buku disembunyikan; keuangan pribadi ada di app zenOt Pribadi
if (window.ZENOT_PRIBADI) _kasBuku = 'pribadi';   // zenOt Pribadi (7 Des 2026): selalu Buku Pribadi, tidak membaca/menulis pilihan buku yang dipakai ikon zenOt biasa
let _kasJurnalRaw = [];   // semua baris jurnal (kedua buku) — dipakai saldo akun di pemilih supaya saldo akun pribadi tidak tampil 0
function _kasBukuOk(entitas) { return _kasBuku === 'semua' || (entitas || 'usaha') === _kasBuku; }
function _kasBukuSync() {
  var meta = _kasBukuMeta[_kasBuku];
  var lbl = document.getElementById('kas-buku-label'); if (lbl) lbl.textContent = meta.label;
  var dd = document.getElementById('kas-buku-dropdown');
  if (dd) { dd.classList.remove('open'); dd.querySelectorAll('.dd-item').forEach(function(el) { el.classList.toggle('active', el.dataset.buku === _kasBuku); }); }
  var btn = document.getElementById('kas-buku-trigger'); if (btn) btn.classList.remove('open');
}

// ── TAMPILAN KAS BUKU PRIBADI (8 Nov 2026) ───────────────────────
// Pengeluaran pribadi yang dibayar LANGSUNG oleh usaha dicatat Dr <akun pribadi> / Cr Ekuitas Pribadi — tidak menyentuh akun Kas & Bank pribadi,
// sehingga Kas Masuk/Keluar, Cash Flow, dan Arus Kas buku Pribadi tampil Rp0 padahal ada pengeluaran. Untuk TAMPILAN arus kas saja (bukan jurnalnya),
// baris seperti itu dipecah jadi dua kaki lewat akun virtual: masuk "Dari Usaha (Prive)" lalu keluar ke akun tujuannya. Saldo kas pribadi tidak berubah
// (masuk = keluar), tapi arus uangnya terlihat. Hanya berlaku di Buku: Pribadi.
var _KAS_VIRT = {
  'v-kas':  { id: 'v-kas',  nama: 'Kas dari Usaha',          kelompok: 'aset',  sub_kelompok: 'Kas & Bank', entitas: 'pribadi', virtual: true },
  'v-dari': { id: 'v-dari', nama: 'Dari Usaha (Prive)',      kelompok: 'modal', entitas: 'pribadi', virtual: true },
  'v-ke':   { id: 'v-ke',   nama: 'Setor ke Usaha (Modal)',  kelompok: 'modal', entitas: 'pribadi', virtual: true }
};
function _kasRegVirt() { Object.keys(_KAS_VIRT).forEach(function(k) { _kasAkunMap[k] = _KAS_VIRT[k]; }); }
function _kasIsKasAkun(a) { return !!(a && akunIsKas(a)); }
function _kasKasView(rows) {
  if (_kasBuku !== 'pribadi' || !rows || !rows.length) return rows;
  var ekp = Object.values(_kasAkunMap).find(function(a) { return a.peran === 'ekuitas_pribadi'; });
  if (!ekp) return rows;
  _kasRegVirt();
  var out = [];
  rows.forEach(function(r) {
    var aD = _kasAkunMap[r.akun_debit_id], aK = _kasAkunMap[r.akun_kredit_id];
    var kreditEkp = String(r.akun_kredit_id) === String(ekp.id), debitEkp = String(r.akun_debit_id) === String(ekp.id);
    var base = function(suf, d, k) { return Object.assign({}, r, { id: r.id + ':' + suf, akun_debit_id: d, akun_kredit_id: k }); };
    if (kreditEkp && !_kasIsKasAkun(aD)) {          // usaha membayar langsung: masuk (Dari Usaha) lalu keluar (akun tujuan)
      out.push(base('a', 'v-kas', 'v-dari'), base('b', r.akun_debit_id, 'v-kas'));
    } else if (debitEkp && !_kasIsKasAkun(aK)) {    // pribadi menyetor ke usaha dari akun non-kas: keluar (Setor ke Usaha) lalu masuk dari akun itu
      out.push(base('a', 'v-ke', 'v-kas'), base('b', 'v-kas', r.akun_kredit_id));
    } else if (kreditEkp) out.push(Object.assign({}, r, { akun_kredit_id: 'v-dari' }));   // Ambil Prive masuk ke kas pribadi: label sama dengan belanja yang dibayar usaha
    else if (debitEkp) out.push(Object.assign({}, r, { akun_debit_id: 'v-ke' }));          // Setor Modal keluar dari kas pribadi
    else out.push(r);
  });
  return out;
}
function kasSetBuku(v) {
  _kasBuku = (v === 'pribadi' || v === 'semua') ? v : 'usaha';
  if (window.ZENOT_PRIBADI) _kasBuku = 'pribadi';
  else { try { localStorage.setItem('kas_buku', _kasBuku); } catch(e) {} }
  _kasBukuSync();
  loadKasJurnal();
  kasLoadAkun();
  if (typeof kasRenderLaporan === 'function') kasRenderLaporan();
}
function _kasAkunLabel(a) { return (a.kode ? a.kode + ' · ' : '') + (typeof kasAkunPath === 'function' ? kasAkunPath(a) : a.nama) + (a.entitas === 'pribadi' ? ' · Pribadi' : ''); }   // 25 Nov 2026: "Induk › Anak"
// Pemilih akun transaksi hanya memuat akun buku yang sedang dipakai (8 Des 2026): akun Usaha tidak tampil di Pribadi dan sebaliknya.
// Lintas buku HANYA lewat Ambil Prive (Kas Usaha → Kas Pribadi) dan Setor Modal (Kas Pribadi → Kas Usaha), lihat _kasAkunBolehTransfer; keduanya
// dipecah otomatis oleh DB ke Prive / Suntik Modal + Ekuitas Pribadi. Akun khusus (Prive / Suntik Modal / Ekuitas Pribadi) tidak dipilih manual.
function _kasAkunBolehBuku(akun, buku) { return !akun || !buku || (akun.entitas || 'usaha') === buku; }
// Buku untuk pemilih: ikon Pribadi = Pribadi; form baru = kolom Buku di form; Edit = buku yang dibuka (Semua = tanpa batas)
function _kasBukuPicker(isEdit) {
  if (window.ZENOT_PRIBADI) return 'pribadi';
  if (!isEdit) return _kasBukuForm();
  return _kasBuku === 'semua' ? null : _kasBuku;
}
function _kasBukuForm() { var el = document.getElementById('kas-jrn-buku'); return (el && el.value) || null; }
function _kasBukuFormPaint() {
  var v = _kasBukuForm();
  Array.from(document.querySelectorAll('#kas-jrn-buku-seg button')).forEach(function(b) {
    var on = b.dataset.buku === v;
    b.style.background = on ? 'var(--ink)' : '';
    b.style.color = on ? 'var(--cream)' : '';
    b.style.fontWeight = on ? '700' : '';
  });
}
// Pilih buku di form transaksi → pemilih akun disaring ulang; pilihan akun yang tidak lagi boleh dikosongkan
function kasSetBukuForm(v) {
  var el = document.getElementById('kas-jrn-buku'); if (!el) return;
  el.value = (v === 'pribadi') ? 'pribadi' : 'usaha';
  _kasBukuFormPaint();
  var tipe = document.getElementById('kas-jrn-tipe').value;
  kasFilterAkunByTipe(tipe, 'kas-jrn-akun-debit', 'kas-jrn-akun-kredit');
  ['debit', 'kredit'].forEach(function(sisi) {
    var sel = document.getElementById('kas-jrn-akun-' + sisi);
    if (!sel || !sel.value) return;
    if (!_kasAkunBolehBuku(_kasAkunMap[sel.value], _kasBukuForm())) {
      sel.value = '';
      kasSyncPickerLabel('picker-' + sisi, 'kas-jrn-akun-' + sisi);
    }
  });
}

// ─── KELOLA AKUN (23 Nov 2026) ───────────────────────────────
// Jenis Akun (saklar sifat, bukan teks) · Tambah Rekening · Pemakaian · Arsip · Gabung · Akun induk · Kode otomatis.
// Semua fitur baru butuh migrasi zenoot-kelola-akun.sql; sebelum dijalankan, halaman ini tetap jalan seperti dulu.
var _kasAkunRows = [];            // akun dari DB (tanpa akun virtual)
var _kasAkunQ = '';
var _kasAkunCollapsed = {};
var _kasPakai = null;             // { [akunId]: { n: jumlah transaksi, last: 'YYYY-MM-DD' } }
var _kasPakaiTs = 0;
var _kasAkunSiap = false;         // kolom baru + tabel akun_jenis sudah ada
var _KAS_URUT_KELOMPOK = ['aset', 'kewajiban', 'modal', 'pendapatan', 'beban'];
var _KAS_FLAG_JENIS = [   // saklar sifat per Jenis Akun: [kunci, judul kolom, kelompok yang boleh, penjelasan]
  ['kas',         'Kas',         ['aset'],  'Dihitung sebagai uang kas / bank (saldo kas, cashflow, pilihan rekening)'],
  ['persediaan',  'Persediaan',  ['aset'],  'Nilainya diambil dari stok produk, bukan dari jurnal'],
  ['operasional', 'Operasional', ['beban'], 'Masuk Beban Operasional (Analisis, Anggaran, Dashboard)'],
  ['produksi',    'Produksi',    ['beban'], 'Beban produksi: dihitung di Cost Produksi, tidak ikut Beban Operasional'],
  ['hpp',         'HPP',         ['beban'], 'Harga pokok: tidak ikut Beban Operasional'],
  ['harian',      'Harian',      ['beban'], 'Biaya sehari-hari: dipisah dari Beban Operasional'],
  ['hutang_barang', 'Hutang Barang', ['beban', 'kewajiban'], 'Bayar supplier: kalau akun ini jadi Debit di Transaksi Uang Keluar, muncul hutang barang aktif supaya pembayarannya ditautkan ke bon (mengurangi sisa bon di Hutang Barang)']
];

function _kasAkEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function _kasPesanMigrasi() { alert('Fitur ini butuh migrasi database dulu.\n\nJalankan zenoot-kelola-akun.sql di Supabase (SQL Editor), lalu muat ulang aplikasi.'); }
function _kasTglPendek(t) {
  if (!t) return '';
  var m = String(t).slice(0, 10).split('-'); if (m.length !== 3) return t;
  var bln = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  return parseInt(m[2], 10) + ' ' + (bln[parseInt(m[1], 10) - 1] || '') + ' ' + m[0].slice(2);
}

// ─── LOAD AKUN ───────────────────────────────────────────────
async function kasLoadAkun(tanpaPakai) {
  try {
    const [data] = await Promise.all([dbGetAkun('&order=kode.asc'), kasLogoMuat()]);
    _kasAkunRows = data || [];
    _kasAkunMap = {};
    _kasAkunRows.forEach(a => { _kasAkunMap[a.id] = a; });
    _kasAkunSiap = !!(_kasAkunRows.length && ('jenis_id' in _kasAkunRows[0]) && ('aktif' in _kasAkunRows[0]) && _AKUN_JENIS.ok);
    _kasAkunSiap2 = !!(_kasAkunRows.length && ('ikon' in _kasAkunRows[0]) && ('urut' in _kasAkunRows[0]));
    _kasAkunSiap3 = !!(_kasAkunRows.length && ('limit_kredit' in _kasAkunRows[0]));
    _kasAkunSiap4 = !!(_kasAkunRows.length && ('jatuh_tempo_tgl' in _kasAkunRows[0]));
    _kasRegVirt();
    _kasBukuSync();
    kasRenderAkunTabel();
    kasPopulateAkunDropdown(_kasAkunRows);   // pemilih transaksi: SEMUA akun (kedua buku), kecuali yang diarsipkan
    _kasRelockAkun();
    if (!tanpaPakai) kasMuatPakaiAkun();
  } catch(e) {
    document.getElementById('kas-akun-list').innerHTML = `<div class="akt-kosong" style="color:var(--danger)">Error: ${e.message}</div>`;
  }
}

// Pemakaian akun: jumlah transaksi & tanggal terakhir per akun (dibaca ringan: 3 kolom saja, per 1000 baris)
async function kasMuatPakaiAkun(paksa) {
  if (!paksa && _kasPakai && (Date.now() - _kasPakaiTs) < 45000) return;
  try {
    var map = {}, off = 0, ukuran = 1000;
    for (var guard = 0; guard < 200; guard++) {
      var res = await fetch(SUPABASE_URL + '/rest/v1/jurnal?select=akun_debit_id,akun_kredit_id,tanggal&order=id.asc&limit=' + ukuran + '&offset=' + off, { headers: _headers() });
      var rows = await res.json();
      if (!res.ok) throw new Error(rows.message || 'pemakaian akun error ' + res.status);
      rows.forEach(function(r) {
        [r.akun_debit_id, r.akun_kredit_id].forEach(function(id) {
          if (id == null) return;
          var o = map[id] || (map[id] = { n: 0, last: '' });
          o.n++; if (r.tanggal && r.tanggal > o.last) o.last = r.tanggal;
        });
      });
      if (rows.length < ukuran) break;
      off += ukuran;
    }
    _kasPakai = map; _kasPakaiTs = Date.now();
    kasRenderAkunTabel();
  } catch(e) { console.warn('Pemakaian akun gagal dimuat:', e.message); }
}

function kasKelompokLabel(k) {
  return { aset:'Aset', kewajiban:'Kewajiban', modal:'Modal', pendapatan:'Pendapatan', beban:'Beban' }[k] || k;
}

function _kasAkunJenisNama(a) { var j = (a.jenis_id != null) ? _AKUN_JENIS.byId[a.jenis_id] : null; return j ? j.nama : (a.sub_kelompok || ''); }

function kasPopulateAkunDropdown(data) {
  const grouped = {}; _KAS_URUT_KELOMPOK.forEach(k => grouped[k] = []);
  data.forEach(a => { if (grouped[a.kelompok]) grouped[a.kelompok].push(a); });
  let html = '<option value="">— Pilih Akun —</option>';
  _KAS_URUT_KELOMPOK.forEach(k => {
    if (!grouped[k].length) return;
    html += `<optgroup label="── ${kasKelompokLabel(k)} ──">`;
    // akun arsip tetap ada di <select> (nilai transaksi lama harus tetap terbaca), tapi tidak muncul di daftar pilihan visual
    grouped[k].forEach(a => { html += `<option value="${a.id}">${_kasAkunLabel(a)}${akunAktif(a) ? '' : ' (arsip)'}</option>`; });
    html += '</optgroup>';
  });
  ['kas-jrn-akun-debit','kas-jrn-akun-kredit','kas-edit-akun-debit','kas-edit-akun-kredit'].forEach(id => { const el = document.getElementById(id); if (el) el.innerHTML = html; });
  const aktifSaja = data.filter(akunAktif);
  kasPopulatePickerList('picker-debit-list', aktifSaja);
  kasPopulatePickerList('picker-kredit-list', aktifSaja);
  kasPopulatePickerList('picker-edit-debit-list', aktifSaja);
  kasPopulatePickerList('picker-edit-kredit-list', aktifSaja);
}

// ─── POHON AKUN (25 Nov 2026) ────────────────────────────────
// Kelola Akun = daftar bertingkat seperti aplikasi kategori: buku Usaha | Pribadi → tab kelompok → akun utama → sub akun (maks 3 tingkat),
// tiap akun punya kode, ikon, warna, dan urutan sendiri. Ketuk baris = lembar aksi (edit, tambah sub, naik/turun, gabung, arsip, hapus).
var _kasAkunBuku = null;          // buku di Kelola Akun (terpisah dari pemilih Buku global di atas)
var _kasAkunTab = 'aset';
var _kasAkunTampilArsip = false;
var _kasAkunModePilih = false;
var _kasAkunPilih = {};
var _kasAkunSiap4 = false;        // kolom jatuh_tempo_tgl ada (zenoot-jatuh-tempo.sql sudah dijalankan)
var _kasAkunSiap3 = false;        // kolom limit_kredit ada (zenoot-limit-kredit.sql sudah dijalankan)
var _kasAkunSiap2 = false;        // kolom ikon, warna, urut ada (zenoot-kelola-akun-2.sql sudah dijalankan)
var _KAS_WARNA = ['#E4572E','#F18F01','#F4C430','#7CB518','#2E933C','#17A398','#2B86C5','#3D5A80','#6A4C93','#C2185B','#8D6E63','#455A64'];
var _KAS_WARNA_DEF = { aset: '#2B86C5', kewajiban: '#E4572E', modal: '#6A4C93', pendapatan: '#2E933C', beban: '#F18F01' };
var _KAS_IKON_DEF  = { aset: 'wallet', kewajiban: 'receipt', modal: 'coins', pendapatan: 'trending-up', beban: 'shopping-cart' };
var _KAS_IKON_LIST = ["building-bank", "wallet", "cash", "cash-banknote", "coins", "coin", "credit-card", "credit-card-pay", "pig-money", "pig", "moneybag", "report-money", "businessplan", "currency-dollar", "receipt", "receipt-2", "file-invoice", "percentage", "arrows-exchange", "qrcode", "cash-register", "building-store", "chart-line", "trending-up", "trending-down", "chart-pie", "ad-2", "baby-carriage", "barbell", "bike", "bolt", "book", "box", "brand-facebook", "brand-google", "brand-instagram", "brand-tiktok", "brand-whatsapp", "brand-youtube", "bread", "briefcase", "building", "bus", "calendar", "camera", "car", "clock", "cloud", "coffee", "cpu", "cup", "cut", "device-laptop", "device-mobile", "device-tv", "discount", "dog", "droplet", "flag", "flame", "folder", "folders", "gas-station", "gift", "hammer", "heart", "heartbeat", "home", "key", "lock", "map-pin", "microphone", "mood-smile", "motorbike", "movie", "music", "package", "paint", "paw", "pencil", "phone", "photo", "pill", "pizza", "plane", "plant", "printer", "run", "school", "scissors", "settings", "shield-check", "shirt", "shopping-bag", "shopping-cart", "smoking", "speakerphone", "star", "stethoscope", "swimming", "tag", "ticket", "tool", "tools", "tools-kitchen-2", "truck", "truck-delivery", "user", "users", "wash-machine", "wifi", "world"];
// Kata kunci Indonesia untuk pencarian ikon (selain nama Inggris ikonnya)
var _KAS_IKON_ALIAS = { 'building-bank':'bank rekening tabungan', 'wallet':'dompet e-wallet', 'cash':'uang tunai kas', 'cash-banknote':'uang tunai', 'coins':'koin uang receh', 'coin':'koin', 'credit-card':'kartu kredit debit', 'credit-card-pay':'bayar kartu', 'pig-money':'tabungan celengan', 'pig':'celengan', 'moneybag':'modal uang', 'report-money':'laporan', 'receipt':'tagihan struk', 'receipt-2':'tagihan struk', 'file-invoice':'invoice faktur', 'percentage':'pajak bunga diskon', 'arrows-exchange':'transfer pindah', 'qrcode':'qris', 'cash-register':'kasir', 'building-store':'toko', 'gas-station':'bensin spbu', 'bolt':'listrik token', 'wifi':'internet', 'tools-kitchen-2':'makan restoran', 'coffee':'kopi', 'cup':'minum', 'car':'mobil', 'motorbike':'motor', 'bike':'sepeda', 'shopping-cart':'belanja', 'shopping-bag':'belanja', 'droplet':'air oli', 'device-mobile':'pulsa hp', 'phone':'telepon', 'home':'rumah kontrakan sewa', 'users':'gaji karyawan tim', 'user':'pribadi', 'truck':'kirim ongkir', 'truck-delivery':'kirim ongkir', 'package':'paket barang', 'box':'barang', 'heart':'donasi sehat', 'pill':'obat', 'stethoscope':'dokter kesehatan', 'school':'sekolah', 'gift':'hadiah', 'smoking':'rokok udud', 'shirt':'baju', 'scissors':'gunting', 'printer':'cetak', 'speakerphone':'iklan promosi', 'ad-2':'iklan', 'tools':'service perbaikan', 'world':'internet web', 'calendar':'tahunan bulanan', 'clock':'waktu' };
var _KAS_BANK = [   // inisial bank / dompet digital: teks + warna (hanya inisial & warna, bukan logo resmi)
  ['BCA','#0066AE'],['BRI','#00529C'],['BNI','#E8541E'],['MDR','#003D79'],['BSI','#00A39D'],['CIMB','#8B1A2B'],['PMT','#00A859'],['JAGO','#F2A900'],
  ['SEA','#FF6A00'],['BLU','#0098DA'],['NEO','#E6A800'],['GOPAY','#00AED6'],['OVO','#4C2A86'],['DANA','#118EEA'],['SPAY','#EE4D2D'],['AJA','#E31E24']
];
var _KAS_IKON_SET = {}; _KAS_IKON_LIST.forEach(function(n) { _KAS_IKON_SET[n] = true; });

// ─── GALERI LOGO (26 Nov 2026) ───────────────────────────────
// Logo bank / e-wallet yang diunggah user (tabel akun_logo, zenoot-kelola-akun-3.sql). Disimpan 1x di galeri, dipakai ulang di banyak akun:
// kas_akun.ikon = 'logo:<id>'. Gambar dikecilkan otomatis di browser (PNG 96x96) supaya ringan.
var _KAS_LOGO = {};               // id → { id, nama, gambar }
var _kasLogoSiap = false;         // tabel akun_logo ada
var _kasLogoMuatP = null;
var _kasLogoTab = 'dasar';        // tab pemilih ikon: dasar | logo
var _kasLogoKelola = false;       // mode hapus / ganti nama
function kasLogoMuat(paksa) {
  if (_kasLogoMuatP && !paksa) return _kasLogoMuatP;
  _kasLogoMuatP = (async function() {
    try {
      var rows = await dbGet('akun_logo', '&order=nama.asc');
      _KAS_LOGO = {}; rows.forEach(function(r) { _KAS_LOGO[r.id] = r; });
      _kasLogoSiap = true;
    } catch(e) {
      _kasLogoSiap = false; _KAS_LOGO = {}; console.warn('akun_logo belum tersedia:', e && e.message);
      // Gagal karena jaringan/sesi (bukan tabel belum ada) → jangan diingat selamanya, panggilan berikutnya coba lagi
      if (!/does not exist|schema cache|relation|404|not found/i.test(String(e && e.message))) _kasLogoMuatP = null;
    }
    return _kasLogoSiap;
  })();
  return _kasLogoMuatP;
}
function _kasPesanMigrasi3() { alert('Galeri logo butuh migrasi database dulu.\n\nJalankan zenoot-kelola-akun-3.sql di Supabase (SQL Editor), lalu muat ulang aplikasi.'); }
function _kasLogoSiapkan(file) {   // gambar apa pun → PNG 96x96 (kotak: isi penuh; memanjang: dimuat di tengah lingkaran putih)
  return new Promise(function(res, rej) {
    var url = URL.createObjectURL(file), im = new Image();
    im.onload = function() {
      var S = 96, c = document.createElement('canvas'); c.width = c.height = S;
      var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, S, S);
      var w = im.naturalWidth || S, h = im.naturalHeight || S, r = w / h;
      if (r > 0.85 && r < 1.18) { var m = Math.min(w, h); g.drawImage(im, (w - m) / 2, (h - m) / 2, m, m, 0, 0, S, S); }
      else { var sc = Math.min(S * 0.78 / w, S * 0.78 / h), dw = w * sc, dh = h * sc; g.drawImage(im, (S - dw) / 2, (S - dh) / 2, dw, dh); }
      URL.revokeObjectURL(url); res(c.toDataURL('image/png'));
    };
    im.onerror = function() { URL.revokeObjectURL(url); rej(new Error('Gambar tidak terbaca')); };
    im.src = url;
  });
}

function _kasPesanMigrasi2() { alert('Fitur ini butuh migrasi database dulu.\n\nJalankan zenoot-kelola-akun-2.sql di Supabase (SQL Editor), lalu muat ulang aplikasi.'); }
function _kasAkunBukuAktif() { if (!_kasAkunBuku) _kasAkunBuku = (_kasBuku === 'pribadi') ? 'pribadi' : 'usaha'; return _kasAkunBuku; }
function _kasUrutCmp(x, y) { return ((Number(x.urut) || 0) - (Number(y.urut) || 0)) || String(x.kode || '').localeCompare(String(y.kode || ''), undefined, { numeric: true }); }
function _kasAkunIkonHtml(a, ukuran) {   // ukuran: kosong = penuh 36px (daftar), 'md' = 28px (label picker), true = mini 20px (chip jurnal)
  var sz = ukuran === 'md' ? 'md' : (ukuran ? 'mini' : '');
  var ik = a.ikon || _KAS_IKON_DEF[a.kelompok] || 'wallet', mc = sz ? ' ' + sz : '';
  if (String(ik).indexOf('logo:') === 0) {
    var lg = _KAS_LOGO[String(ik).slice(5)];
    if (lg && /^data:image\//.test(lg.gambar)) return '<span class="akt-ico akt-logo' + mc + '"><img src="' + lg.gambar + '" alt="' + _kasAkEsc(lg.nama) + '"></span>';
    ik = _KAS_IKON_DEF[a.kelompok] || 'wallet';   // logo sudah dihapus dari galeri → ikon bawaan
  }
  var wr = (a.warna && /^#[0-9a-fA-F]{3,8}$/.test(a.warna)) ? a.warna : (_KAS_WARNA_DEF[a.kelompok] || '#888');
  var teksIk = String(ik), huruf = /^[A-Za-z0-9]{2,5}$/.test(teksIk);   // inisial (mis. BCA) → huruf tebal, ukuran menyesuaikan panjang
  var inner = _KAS_IKON_SET[ik] ? '<i class="ti ti-' + ik + '"></i>'
    : (huruf ? '<span class="akt-inisial" style="font-size:' + (sz === 'mini' ? ({2: 9, 3: 8, 4: 7, 5: 6}[teksIk.length] || 7) : sz === 'md' ? ({2: 12, 3: 10, 4: 9, 5: 8}[teksIk.length] || 9) : ({2: 14, 3: 12, 4: 10, 5: 9}[teksIk.length] || 10)) + 'px">' + _kasAkEsc(teksIk.toUpperCase()) + '</span>' : '<span class="akt-emoji">' + _kasAkEsc(ik) + '</span>');
  return '<span class="akt-ico' + mc + '" style="background:' + wr + '">' + inner + '</span>';
}

// Chip akun di tabel jurnal / arus kas: ikon mini + nama (kelas akun-badge & warna per kelompok tetap)
function _kasAkunBadgeHtml(a, extraStyle) {
  if (!a) return '—';
  return '<span class="akun-badge akun-' + a.kelompok + '" style="display:inline-flex;align-items:center;gap:5px;padding:2px 8px 2px 3px;vertical-align:middle;' + (extraStyle || '') + '">'
    + _kasAkunIkonHtml(a, true) + '<span>' + _kasAkEsc(a.nama) + '</span></span>';
}
// Label tombol pemilih akun (Debit/Kredit): ikon mini + "kode · nama"; tanpa akun → placeholder
function _kasSetPickerLabel(lbl, a) {
  if (!lbl) return;
  if (!a) { lbl.textContent = '\u2014 Pilih Akun \u2014'; lbl.style.color = 'var(--ink3)'; return; }
  lbl.innerHTML = _kasAkunIkonHtml(a, 'md') + '<span class="kas-pk-txt">' + _kasAkEsc((a.kode ? a.kode + ' \u00b7 ' : '') + a.nama) + '</span>';
  lbl.style.color = '';
  lbl.style.display = 'inline-flex'; lbl.style.alignItems = 'center'; lbl.style.gap = '7px'; lbl.style.minWidth = '0';
}
function _kasAkunDepth(a) { var d = 0, p = a, g = 0; while (p && p.parent_id != null && g < 6) { p = _kasAkunMap[p.parent_id]; if (!p) break; d++; g++; } return d; }
function _kasAkunTinggi(a) { var t = 0; _kasAkunRows.forEach(function(x) { if (x.parent_id != null && String(x.parent_id) === String(a.id)) t = Math.max(t, 1 + _kasAkunTinggi(x)); }); return t; }
function kasAkunPath(a) { var parts = [a.nama], p = a, g = 0; while (p && p.parent_id != null && g < 6) { p = _kasAkunMap[p.parent_id]; if (!p) break; parts.unshift(p.nama); g++; } return parts.join(' › '); }

function kasAkunSetBuku(b) { _kasAkunBuku = b; _kasAkunPilih = {}; kasRenderAkunTabel(); }
function kasAkunSetTab(t) { _kasAkunTab = t; kasRenderAkunTabel(); }
function kasAkunToggleArsip() { _kasAkunTampilArsip = !_kasAkunTampilArsip; kasRenderAkunTabel(); }
function kasAkunTogglePilih() { _kasAkunModePilih = !_kasAkunModePilih; if (!_kasAkunModePilih) _kasAkunPilih = {}; kasRenderAkunTabel(); }
function kasAkunBatalPilih() { _kasAkunModePilih = false; _kasAkunPilih = {}; kasRenderAkunTabel(); }
function kasAkunFilter() { var q = document.getElementById('akun-cari'); _kasAkunQ = q ? q.value.trim().toLowerCase() : ''; kasRenderAkunTabel(); }

function kasRenderAkunTabel() {
  var host = document.getElementById('kas-akun-list'); if (!host) return;
  var buku = _kasAkunBukuAktif();
  // Kontrol: buku, tab (dengan jumlah akun aktif), tombol pilih / arsip
  ['usaha', 'pribadi'].forEach(function(b) { var el = document.getElementById('akt-buku-' + b); if (el) el.className = (b === buku) ? 'on' : ''; });
  var rowsBuku = _kasAkunRows.filter(function(a) { return (a.entitas || 'usaha') === buku; });
  var th = '';
  _KAS_URUT_KELOMPOK.forEach(function(k) {
    var n = rowsBuku.filter(function(a) { return a.kelompok === k && akunAktif(a); }).length;
    th += '<button type="button" class="akt-tab' + (k === _kasAkunTab ? ' on' : '') + '" onclick="kasAkunSetTab(\'' + k + '\')">' + kasKelompokLabel(k) + ' <span class="akt-tab-n">' + n + '</span></button>';
  });
  var tabsEl = document.getElementById('akt-tabs'); if (tabsEl) tabsEl.innerHTML = th;
  var pb = document.getElementById('akt-pilih-btn'); if (pb) pb.className = 'btn btn-sm' + (_kasAkunModePilih ? ' btn-primary' : '');

  var semuaTab = rowsBuku.filter(function(a) { return a.kelompok === _kasAkunTab; });
  var nArsip = semuaTab.filter(function(a) { return !akunAktif(a); }).length;
  var ab = document.getElementById('akt-arsip-btn');
  if (ab) { ab.style.display = (nArsip || _kasAkunTampilArsip) ? '' : 'none'; ab.innerHTML = '<i class="ti ti-' + (_kasAkunTampilArsip ? 'eye-off' : 'eye') + '"></i> ' + (_kasAkunTampilArsip ? 'Sembunyikan' : 'Tampilkan') + ' akun yang tidak aktif' + (nArsip ? ' (' + nArsip + ')' : ''); }

  var list = semuaTab.filter(function(a) { return _kasAkunTampilArsip || akunAktif(a); });
  var q = _kasAkunQ;
  var byId = {}; list.forEach(function(a) { byId[a.id] = a; });
  if (q) {   // cari: akun yang cocok + semua induknya supaya posisi di pohon tetap kelihatan
    var cocok = {};
    list.forEach(function(a) {
      var teks = (a.kode + ' ' + kasAkunPath(a) + ' ' + _kasAkunJenisNama(a)).toLowerCase();
      if (teks.indexOf(q) >= 0) { var p = a, g = 0; while (p && g < 6) { cocok[p.id] = true; p = (p.parent_id != null) ? byId[p.parent_id] : null; g++; } }
    });
    list = list.filter(function(a) { return cocok[a.id]; });
    byId = {}; list.forEach(function(a) { byId[a.id] = a; });
  }
  // Pemakaian (roll-up: akun utama = dirinya + semua turunannya)
  var anakSemua = {}; _kasAkunRows.forEach(function(a) { if (a.parent_id != null) (anakSemua[a.parent_id] = anakSemua[a.parent_id] || []).push(a); });
  function agregat(a, dlm) {
    var o = _kasPakai ? (_kasPakai[a.id] || { n: 0, last: '' }) : { n: 0, last: '' }, n = o.n, last = o.last;
    if (dlm > 6) return { n: n, last: last };
    (anakSemua[a.id] || []).forEach(function(c) { var r = agregat(c, dlm + 1); n += r.n; if (r.last > last) last = r.last; });
    return { n: n, last: last };
  }
  if (!list.length) { host.innerHTML = '<div class="akt-kosong">' + (q ? 'Tidak ada akun yang cocok dengan pencarian' : 'Belum ada akun ' + kasKelompokLabel(_kasAkunTab) + ' di buku ' + (buku === 'pribadi' ? 'Pribadi' : 'Usaha') + '. Ketuk "Tambah Akun" untuk membuat.') + '</div>'; _kasAkunBulkSync(); return; }
  var kids = {}, roots = [];
  list.forEach(function(a) { var p = a.parent_id != null ? byId[a.parent_id] : null; if (p) (kids[p.id] = kids[p.id] || []).push(a); else roots.push(a); });
  var html = '';
  function node(a, level) {
    var ks = (kids[a.id] || []).slice().sort(_kasUrutCmp), adaAnak = ks.length > 0, aktif = akunAktif(a);
    var ag = agregat(a, 0), jenis = _kasAkunJenisNama(a);
    var pakai = !_kasPakai ? '' : (ag.n ? ag.n + ' transaksi · ' + _kasTglPendek(ag.last) : 'belum dipakai');
    var gut = ''; for (var i = 0; i < level; i++) gut += '<span class="akt-gut' + (i === level - 1 ? ' akt-gut-last' : '') + '"></span>';
    var tutup = _kasAkunCollapsed[a.id] && !q;
    var chev = adaAnak ? '<button type="button" class="akt-fold" data-action="toggle-induk" data-id="' + a.id + '" title="Lipat / buka sub akun"><i class="ti ti-chevron-' + (tutup ? 'right' : 'down') + '"></i></button>' : '';
    var cek = _kasAkunModePilih ? '<span class="akt-cek' + (_kasAkunPilih[a.id] ? ' on' : '') + '">' + (_kasAkunPilih[a.id] ? '<i class="ti ti-check"></i>' : '') + '</span>' : '';
    var lencana = (a.peran ? ' <i class="ti ti-lock akt-kunci" title="Akun khusus sistem"></i>' : '')
      + (a.is_tunai ? ' <span class="akun-chip" style="background:rgba(46,160,67,.14);color:#2e7d32">Tunai</span>' : '')
      + (!aktif ? ' <span class="akun-chip" style="background:rgba(200,60,60,.12);color:var(--danger)">Tidak aktif</span>' : '')
      + (adaAnak ? ' <span class="akt-jml">' + ks.length + ' sub</span>' : '');
    html += '<div class="akt-row' + (aktif ? '' : ' akt-off') + (_kasAkunPilih[a.id] ? ' akt-sel' : '') + (level === 0 ? ' akt-root' : '') + '" data-action="akun-row" data-id="' + a.id + '">'
      + cek + gut + _kasAkunIkonHtml(a)
      + '<span class="akt-main"><span class="akt-nama">' + _kasAkEsc(a.nama) + lencana + '</span>'
      + '<span class="akt-sub"><b>' + _kasAkEsc(a.kode) + '</b>' + (jenis ? ' · ' + _kasAkEsc(jenis) : '') + (pakai ? ' · ' + pakai : '') + '</span></span>'
      + chev + '<i class="ti ti-chevron-right akt-go"></i></div>';
    if (adaAnak && !tutup) ks.forEach(function(k) { node(k, Math.min(level + 1, 2)); });
  }
  roots.sort(_kasUrutCmp).forEach(function(r) { node(r, 0); });
  host.innerHTML = html;
  _kasAkunBulkSync();
}

function _kasAkunBulkSync() {
  var n = Object.keys(_kasAkunPilih).filter(function(k) { return _kasAkunPilih[k]; }).length;
  var bar = document.getElementById('akt-bulk'); if (!bar) return;
  bar.style.display = (_kasAkunModePilih) ? 'flex' : 'none';
  var t = document.getElementById('akt-bulk-n'); if (t) t.textContent = n ? n + ' akun dipilih' : 'Ketuk akun untuk memilih';
  ['akt-bulk-pindah', 'akt-bulk-arsip'].forEach(function(id) { var b = document.getElementById(id); if (b) b.disabled = !n; });
}

function kasAkunRowKlik(id) {
  if (_kasAkunModePilih) { _kasAkunPilih[id] = !_kasAkunPilih[id]; kasRenderAkunTabel(); return; }
  kasAkunAksiBuka(id);
}

// ─── LEMBAR AKSI (ketuk baris) ───────────────────────────────
function kasAkunAksiBuka(id) {
  var a = _kasAkunMap[id]; if (!a) return;
  var aktif = akunAktif(a), depth = _kasAkunDepth(a);
  var anak = _kasAkunRows.filter(function(x) { return x.parent_id != null && String(x.parent_id) === String(a.id); });
  var n = _kasPakai && _kasPakai[a.id] ? _kasPakai[a.id].n : 0;
  var bisaHapus = !a.peran && !anak.length && (!_kasPakai || n === 0);
  var sib = _kasAkunRows.filter(function(x) { return x.kelompok === a.kelompok && (x.entitas || 'usaha') === (a.entitas || 'usaha') && String(x.parent_id == null ? '' : x.parent_id) === String(a.parent_id == null ? '' : a.parent_id) && akunAktif(x); }).sort(_kasUrutCmp);
  var idx = sib.findIndex(function(x) { return String(x.id) === String(a.id); });
  // Lembar aksi berada di luar #page-kas, jadi penangan klik tabel (event delegation) tidak sampai ke sini → pakai onclick langsung
  var tombol = function(aksi, ikon, teks, ekstra) { return '<button type="button" class="akt-aksi" onclick="kasAkunSheet(\'' + aksi + '\',\'' + String(a.id).replace(/[^A-Za-z0-9_-]/g, '') + '\')"' + (ekstra || '') + '><i class="ti ti-' + ikon + '"></i> ' + teks + '</button>'; };
  var h = tombol('sh-edit', 'edit', 'Edit akun (nama, kode, ikon, warna, induk)');
  if (aktif && depth < 2) h += tombol('sh-sub', 'corner-down-right', 'Tambah sub akun');
  if (aktif && sib.length > 1) { h += tombol('sh-naik', 'arrow-up', 'Naikkan urutan', idx <= 0 ? ' disabled' : ''); h += tombol('sh-turun', 'arrow-down', 'Turunkan urutan', idx >= sib.length - 1 ? ' disabled' : ''); }
  if (aktif && !a.peran && _kasAkunSiap) h += tombol('sh-gabung', 'arrows-join', 'Gabung ke akun lain');
  if (!a.peran && _kasAkunSiap) h += aktif ? tombol('sh-arsip', 'archive', 'Arsipkan (hilang dari pilihan, riwayat tetap)') : tombol('sh-pulih', 'arrow-back-up', 'Pulihkan dari arsip');
  if (bisaHapus) h += tombol('sh-hapus', 'trash', 'Hapus akun', ' style="color:var(--danger)"');
  document.getElementById('aksi-judul').innerHTML = _kasAkunIkonHtml(a) + '<span style="display:flex;flex-direction:column;line-height:1.25;min-width:0"><b style="font-size:16px">' + _kasAkEsc(a.nama) + (a.peran ? ' <i class="ti ti-lock akt-kunci"></i>' : '') + '</b><span style="font-size:12px;color:var(--ink3)">' + _kasAkEsc(a.kode) + ' · ' + _kasAkEsc(kasAkunPath(a)) + (n ? ' · ' + n + ' transaksi' : '') + '</span></span>';
  document.getElementById('aksi-isi').innerHTML = h;
  showModal('modal-kas-aksi');
}

function kasAkunSheet(aksi, id) {
  var a = _kasAkunMap[id]; if (!a) return;
  hideModal('modal-kas-aksi');
  if (aksi === 'sh-edit')   kasEditAkun(id);
  if (aksi === 'sh-sub')    kasTambahSub(id);
  if (aksi === 'sh-naik')   kasAkunGeser(id, -1);
  if (aksi === 'sh-turun')  kasAkunGeser(id, 1);
  if (aksi === 'sh-gabung') kasBukaGabung(id);
  if (aksi === 'sh-arsip')  kasArsipAkun(id, a.nama, true);
  if (aksi === 'sh-pulih')  kasArsipAkun(id, a.nama, false);
  if (aksi === 'sh-hapus')  kasHapusAkun(id, a.nama);
}

async function kasAkunGeser(id, arah) {
  if (!_kasAkunSiap2) return _kasPesanMigrasi2();
  var a = _kasAkunMap[id]; if (!a) return;
  var sib = _kasAkunRows.filter(function(x) { return x.kelompok === a.kelompok && (x.entitas || 'usaha') === (a.entitas || 'usaha') && String(x.parent_id == null ? '' : x.parent_id) === String(a.parent_id == null ? '' : a.parent_id) && akunAktif(x); }).sort(_kasUrutCmp);
  var i = sib.findIndex(function(x) { return String(x.id) === String(a.id); }), j = i + arah;
  if (i < 0 || j < 0 || j >= sib.length) return;
  sib.splice(j, 0, sib.splice(i, 1)[0]);
  try {
    for (var n = 0; n < sib.length; n++) {
      var u = (n + 1) * 10;
      if (Number(sib[n].urut) !== u) { await dbUpdate('kas_akun', sib[n].id, { urut: u }); sib[n].urut = u; }
    }
    kasRenderAkunTabel();
  } catch(e) { alert('Gagal mengubah urutan: ' + e.message); kasLoadAkun(true); }
}

function kasTambahSub(pid) {
  var p = _kasAkunMap[pid]; if (!p) return;
  kasResetFormAkun();
  document.getElementById('akun-kelompok').value = p.kelompok;
  document.getElementById('akun-entitas').value = p.entitas || 'usaha';
  kasAkunFormRefresh();
  if (_kasAkunSiap) {
    document.getElementById('akun-jenis').value = (p.jenis_id != null) ? String(p.jenis_id) : '';
    kasAkunFormRefresh();
    document.getElementById('akun-induk').value = String(p.id);
    kasAkunFormRefresh();
  }
  showModal('modal-kas-akun');
}

// ─── PILIH BANYAK → JADIKAN SUB DARI… / ARSIPKAN ─────────────
function _kasAkunTerpilih() { return Object.keys(_kasAkunPilih).filter(function(k) { return _kasAkunPilih[k]; }).map(function(k) { return _kasAkunMap[k]; }).filter(Boolean); }
function kasBukaPindah() {
  if (!_kasAkunSiap) return _kasPesanMigrasi();
  var sel = _kasAkunTerpilih(); if (!sel.length) return;
  var kel = sel[0].kelompok, ent = sel[0].entitas || 'usaha';
  if (sel.some(function(a) { return a.kelompok !== kel || (a.entitas || 'usaha') !== ent; })) { alert('Akun yang dipilih harus satu kelompok dan satu buku.'); return; }
  if (sel.some(function(a) { return a.peran; })) { alert('Akun khusus (berikon gembok) tidak bisa dipindahkan.'); return; }
  var blok = {}, tinggi = 0;
  sel.forEach(function(a) { blok[a.id] = true; Object.keys(_kasAkunTurunan(a.id)).forEach(function(k) { blok[k] = true; }); tinggi = Math.max(tinggi, _kasAkunTinggi(a)); });
  var opsi = _kasAkunRows.filter(function(x) { return x.kelompok === kel && (x.entitas || 'usaha') === ent && akunAktif(x) && !blok[x.id] && (_kasAkunDepth(x) + 1 + tinggi) <= 2; }).sort(_kasUrutCmp);
  document.getElementById('pindah-info').textContent = sel.length + ' akun ' + kasKelompokLabel(kel) + ' (' + (ent === 'pribadi' ? 'Pribadi' : 'Usaha') + ') dipindahkan menjadi sub dari:';
  document.getElementById('pindah-induk').innerHTML = '<option value="">— jadikan akun utama —</option>' + opsi.map(function(x) { return '<option value="' + x.id + '">' + _kasAkEsc(x.kode) + ' · ' + _kasAkEsc(kasAkunPath(x)) + '</option>'; }).join('');
  document.getElementById('pindah-kode').checked = true;
  showModal('modal-kas-pindah');
}
async function kasEksekusiPindah() {
  var sel = _kasAkunTerpilih().sort(_kasUrutCmp); if (!sel.length) return;
  var tid = _kasAkVal('pindah-induk'), target = tid ? _kasAkunMap[tid] : null, recode = document.getElementById('pindah-kode').checked;
  try {
    for (var i = 0; i < sel.length; i++) {
      var a = sel[i], p = { parent_id: target ? target.id : null };
      if (target && recode) p.kode = kasKodeOtomatis(a.kelompok, a.entitas || 'usaha', a.jenis_id, a.id, target.id);
      await dbUpdate('kas_akun', a.id, p); Object.assign(a, p);
    }
    hideModal('modal-kas-pindah');
    _kasAkunModePilih = false; _kasAkunPilih = {};
    await kasLoadAkun(true); loadKasJurnal();
  } catch(e) { alert('Gagal memindahkan: ' + e.message); }
}
async function kasAkunBulkArsip() {
  var sel = _kasAkunTerpilih().filter(function(a) { return !a.peran && akunAktif(a); });
  if (!_kasAkunSiap) return _kasPesanMigrasi();
  if (!sel.length) { alert('Tidak ada akun yang bisa diarsipkan (akun khusus tidak bisa).'); return; }
  if (!confirm('Arsipkan ' + sel.length + ' akun?\n\nAkun tidak muncul lagi di pilihan transaksi. Riwayat & laporan tetap utuh, bisa dipulihkan lewat "Tampilkan akun yang tidak aktif".')) return;
  try {
    for (var i = 0; i < sel.length; i++) { await dbUpdate('kas_akun', sel[i].id, { aktif: false }); sel[i].aktif = false; }
    _kasAkunModePilih = false; _kasAkunPilih = {};
    await kasLoadAkun(true);
  } catch(e) { alert('Gagal: ' + e.message); }
}

// ─── IKON & WARNA (di form akun) ─────────────────────────────
function kasIkonRender() {
  var kel = _kasAkVal('akun-kelompok'), ik = _kasAkVal('akun-ikon'), wr = _kasAkVal('akun-warna');
  var contoh = { kelompok: kel, ikon: ik || null, warna: wr || null };
  var pv = document.getElementById('akun-ikon-prev'); if (pv) pv.innerHTML = _kasAkunIkonHtml(contoh);
  var gr = document.getElementById('akun-ikon-grid');
  var cari = (document.getElementById('akun-ikon-cari') || {}).value; cari = String(cari || '').trim().toLowerCase();
  var daftar = cari ? _KAS_IKON_LIST.filter(function(n) { return (n + ' ' + (_KAS_IKON_ALIAS[n] || '')).toLowerCase().indexOf(cari) >= 0; }) : _KAS_IKON_LIST;
  var bk = document.getElementById('akun-bank-row');
  if (bk) bk.innerHTML = _KAS_BANK.map(function(b) { return '<button type="button" class="akt-bankchip" style="background:' + b[1] + '" onclick="kasBankPilih(\'' + b[0] + '\',\'' + b[1] + '\')" title="' + b[0] + '">' + b[0] + '</button>'; }).join('');
  if (gr) gr.innerHTML = !daftar.length ? '<span style="grid-column:1/-1;color:var(--ink3);font-size:12px;padding:6px">Tidak ada ikon yang cocok</span>' : daftar.map(function(n) { return '<button type="button" class="akt-ikbtn' + (n === ik ? ' on' : '') + '" onclick="kasIkonPilih(\'' + n + '\')" title="' + n + '"><i class="ti ti-' + n + '"></i></button>'; }).join('');
  var wrow = document.getElementById('akun-warna-row');
  if (wrow) wrow.innerHTML = _KAS_WARNA.map(function(c) { return '<button type="button" class="akt-warna' + (c === wr ? ' on' : '') + '" style="background:' + c + '" onclick="kasWarnaPilih(\'' + c + '\')" title="' + c + '"></button>'; }).join('')
    + '<button type="button" class="akt-warna akt-warna-def' + (!wr ? ' on' : '') + '" onclick="kasWarnaPilih(\'\')" title="Warna bawaan kelompok">·</button>';
}
function kasIkonToggle() { var g = document.getElementById('akun-ikon-pick'); if (g) { g.style.display = (g.style.display === 'none' || !g.style.display) ? 'block' : 'none'; if (g.style.display === 'block') kasIkonTab(_kasLogoTab); } }
function kasIkonTab(t) {
  _kasLogoTab = t;
  var d = document.getElementById('akun-pk-dasar'), l = document.getElementById('akun-pk-logo');
  if (d) d.style.display = (t === 'dasar') ? '' : 'none';
  if (l) l.style.display = (t === 'logo') ? '' : 'none';
  ['dasar', 'logo'].forEach(function(k) { var b = document.getElementById('akt-pktab-' + k); if (b) b.className = (k === t) ? 'on' : ''; });
  if (t === 'logo') kasLogoRender();
}
function kasLogoRender() {
  var gr = document.getElementById('akun-logo-grid'); if (!gr) return;
  var info = document.getElementById('akun-logo-info'), kb = document.getElementById('akun-logo-kelola');
  if (kb) kb.className = 'btn btn-sm' + (_kasLogoKelola ? ' btn-primary' : '');
  if (!_kasLogoSiap) { gr.innerHTML = ''; if (info) info.innerHTML = 'Galeri logo butuh migrasi <b>zenoot-kelola-akun-3.sql</b> (jalankan sekali di Supabase SQL Editor).'; return; }
  var cari = String((document.getElementById('akun-logo-cari') || {}).value || '').trim().toLowerCase();
  var list = Object.keys(_KAS_LOGO).map(function(k) { return _KAS_LOGO[k]; }).filter(function(l) { return !cari || String(l.nama).toLowerCase().indexOf(cari) >= 0; });
  var sekarang = _kasAkVal('akun-ikon');
  if (info) info.textContent = _kasLogoKelola ? 'Mode kelola: ketuk logo untuk ganti nama atau hapus.' : (Object.keys(_KAS_LOGO).length ? 'Ketuk logo untuk memakainya. "Unggah logo" bisa pilih banyak file sekaligus (PNG / JPG / SVG).' : 'Galeri masih kosong. Ketuk "Unggah logo" — pilih beberapa file logo bank sekaligus; nama logo diambil dari nama file.');
  gr.innerHTML = list.map(function(l) {
    return '<button type="button" class="akt-lgtile' + (sekarang === 'logo:' + l.id ? ' on' : '') + '" onclick="kasLogoKlik(\'' + l.id + '\')" title="' + _kasAkEsc(l.nama) + '">'
      + '<span class="akt-ico akt-logo"><img src="' + l.gambar + '" alt=""></span><span class="akt-lgnama">' + _kasAkEsc(l.nama) + '</span></button>';
  }).join('') || '<span style="grid-column:1/-1;color:var(--ink3);font-size:12px;padding:6px">' + (cari ? 'Tidak ada logo yang cocok' : '') + '</span>';
}
function kasLogoToggleKelola() { _kasLogoKelola = !_kasLogoKelola; kasLogoRender(); }
async function kasLogoKlik(id) {
  var l = _KAS_LOGO[id]; if (!l) return;
  if (!_kasLogoKelola) { document.getElementById('akun-ikon').value = 'logo:' + id; var e = document.getElementById('akun-ikon-emoji'); if (e) e.value = ''; kasIkonRender(); kasLogoRender(); return; }
  var nama = prompt('Nama logo (kosongkan untuk menghapus logo ini):', l.nama);
  if (nama === null) return;
  nama = nama.trim();
  try {
    if (!nama) {
      if (!confirm('Hapus logo "' + l.nama + '" dari galeri?\n\nAkun yang memakainya kembali ke ikon bawaan.')) return;
      await dbDelete('akun_logo', id, true); delete _KAS_LOGO[id];
      if (_kasAkVal('akun-ikon') === 'logo:' + id) { document.getElementById('akun-ikon').value = ''; }
    } else { await dbUpdate('akun_logo', id, { nama: nama.slice(0, 40) }); l.nama = nama.slice(0, 40); }
    kasIkonRender(); kasLogoRender(); kasRenderAkunTabel();
  } catch(e) { alert('Gagal: ' + e.message); }
}
async function kasLogoUnggah(files) {
  if (!_kasLogoSiap) return _kasPesanMigrasi3();
  files = Array.prototype.slice.call(files || []); if (!files.length) return;
  var info = document.getElementById('akun-logo-info'), ok = 0, gagal = [], terakhir = null;
  for (var i = 0; i < files.length; i++) {
    if (info) info.textContent = 'Mengunggah ' + (i + 1) + ' / ' + files.length + '…';
    try {
      if (!/^image\//.test(files[i].type || 'image/')) throw new Error('bukan gambar');
      var data = await _kasLogoSiapkan(files[i]);
      var nama = String(files[i].name || 'Logo').replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim().slice(0, 40) || 'Logo';
      var ins = await dbInsert('akun_logo', { nama: nama, gambar: data });
      var row = Array.isArray(ins) ? ins[0] : ins;
      if (row && row.id != null) { _KAS_LOGO[row.id] = row; terakhir = row; ok++; }
    } catch(e) { gagal.push(files[i].name + ' (' + e.message + ')'); }
  }
  if (terakhir && files.length === 1) { document.getElementById('akun-ikon').value = 'logo:' + terakhir.id; kasIkonRender(); }   // satu file → langsung dipakai
  kasLogoRender();
  if (gagal.length) alert(ok + ' logo berhasil, ' + gagal.length + ' gagal:\n' + gagal.slice(0, 5).join('\n'));
}
function kasBankPilih(inisial, warna) { document.getElementById('akun-ikon').value = inisial; document.getElementById('akun-warna').value = warna; var e = document.getElementById('akun-ikon-emoji'); if (e) e.value = inisial; kasIkonRender(); }
function kasIkonPilih(n) { document.getElementById('akun-ikon').value = n; var e = document.getElementById('akun-ikon-emoji'); if (e) e.value = ''; kasIkonRender(); }
function kasIkonEmoji(v) { document.getElementById('akun-ikon').value = String(v || '').trim(); kasIkonRender(); }
function kasIkonReset() { document.getElementById('akun-ikon').value = ''; var e = document.getElementById('akun-ikon-emoji'); if (e) e.value = ''; kasIkonRender(); }
function kasWarnaPilih(c) { document.getElementById('akun-warna').value = c; kasIkonRender(); }

// ─── KODE OTOMATIS ───────────────────────────────────────────
// Meniru kode akun sejenis (jenis yang sama, kalau kosong: kelompok & buku yang sama) lalu +1. Bisa ditimpa user.
function kasKodeOtomatis(kelompok, entitas, jenisId, kecualiId, parentId) {
  var ent = entitas || 'usaha';
  // Sub akun: kode induk + .NN (mis. 5-100 → 5-100.01, 5-100.02) supaya jenjangnya terbaca dari kodenya
  var induk = parentId ? _kasAkunMap[parentId] : null;
  if (induk && induk.kode) {
    var pakaiSub = {}; _kasAkunRows.forEach(function(a) { if (a.kode && String(a.id) !== String(kecualiId)) pakaiSub[String(a.kode).trim().toUpperCase()] = true; });
    var maks = 0, pre = String(induk.kode).trim() + '.';
    _kasAkunRows.forEach(function(a) {
      if (String(a.id) === String(kecualiId) || !a.kode) return;
      var k = String(a.kode).trim();
      if (k.indexOf(pre) === 0) { var n = parseInt(k.slice(pre.length), 10); if (!isNaN(n)) maks = Math.max(maks, n); }
    });
    for (var j = maks + 1; j < maks + 2000; j++) { var kd = pre + String(j).padStart(2, '0'); if (!pakaiSub[kd.toUpperCase()]) return kd; }
  }
  var rows = _kasAkunRows.filter(a => a.kelompok === kelompok && (a.entitas || 'usaha') === ent && a.kode && String(a.id) !== String(kecualiId));
  var pool = jenisId ? rows.filter(a => String(a.jenis_id) === String(jenisId)) : [];
  if (!pool.length) pool = rows;
  var pakai = {}; _kasAkunRows.forEach(a => { if (a.kode) pakai[String(a.kode).trim().toUpperCase()] = true; });
  var pre, n, w;
  var terakhir = pool.slice().sort((a, b) => String(a.kode).localeCompare(String(b.kode), undefined, { numeric: true })).pop();
  var m = terakhir ? /^(.*?)(\d+)$/.exec(String(terakhir.kode).trim()) : null;
  if (m) { pre = m[1]; n = parseInt(m[2], 10) + 1; w = m[2].length; }
  else {
    var d = { aset: 1, kewajiban: 2, modal: 3, pendapatan: 4, beban: 5 }[kelompok] || 9;   // kebiasaan akuntansi, hanya SARAN awal
    if (ent === 'pribadi') { pre = 'P-' + d; n = 1; w = 2; } else { pre = d + '-'; n = 1; w = 3; }
  }
  for (var i = 0; i < 2000; i++) {
    var kode = pre + String(n).padStart(w, '0');
    if (!pakai[kode.toUpperCase()]) return kode;
    n++;
  }
  return pre + String(n);
}

// ─── FORM AKUN ───────────────────────────────────────────────
function _kasAkVal(id) { var el = document.getElementById(id); return el ? el.value : ''; }
function _kasAkunTurunan(id) {   // id semua turunan akun (untuk mencegah induk melingkar)
  var hasil = {}, antri = [String(id)];
  while (antri.length) { var cur = antri.pop(); _kasAkunRows.forEach(a => { if (a.parent_id != null && String(a.parent_id) === cur && !hasil[a.id]) { hasil[a.id] = true; antri.push(String(a.id)); } }); }
  return hasil;
}
function kasAkunFormRefresh() {
  var siap = _kasAkunSiap, kel = _kasAkVal('akun-kelompok'), ent = _kasAkVal('akun-entitas'), editId = _kasAkVal('akun-edit-id');
  var wL = document.getElementById('akun-limit-wrap'); if (wL) wL.style.display = (_kasAkunSiap3 && kel === 'kewajiban') ? '' : 'none';
  var wJT = document.getElementById('akun-jt-wrap'); if (wJT) {
    wJT.style.display = (_kasAkunSiap4 && (kel === 'kewajiban' || kel === 'beban')) ? '' : 'none';
    var sJT = wJT.querySelector('label span');   // Kewajiban = jatuh tempo; Beban = tagihan rutin (Wifi, Kontrakan, dst) yang muncul di halaman Tagihan
    if (sJT) sJT.textContent = kel === 'beban' ? '(opsional · tanggal tagihan rutin tiap bulan, 1-31 · nominal diambil dari Anggaran bulanan akun ini)' : '(opsional · tanggal tiap bulan, 1-31)';
  }
  var wJ = document.getElementById('akun-jenis-wrap'), wS = document.getElementById('akun-sub-wrap'), wI = document.getElementById('akun-induk-wrap'), wT = document.getElementById('akun-tunai-wrap'), wB = document.getElementById('akun-jenis-baru-wrap');
  if (wJ) wJ.style.display = siap ? '' : 'none';
  if (wS) wS.style.display = siap ? 'none' : '';
  if (wI) wI.style.display = siap ? '' : 'none';
  if (!siap) { if (wT) wT.style.display = 'none'; if (wB) wB.style.display = 'none'; return; }
  var sel = document.getElementById('akun-jenis'), cur = sel.value;
  sel.innerHTML = '<option value="">— tanpa jenis —</option>'
    + _AKUN_JENIS.list.filter(j => j.kelompok === kel).map(j => `<option value="${j.id}">${_kasAkEsc(j.nama)}</option>`).join('')
    + '<option value="__baru">＋ Jenis baru…</option>';
  if (cur && Array.prototype.some.call(sel.options, o => o.value === cur)) sel.value = cur;
  var j = _AKUN_JENIS.byId[sel.value];
  if (wB) wB.style.display = (sel.value === '__baru') ? '' : 'none';
  if (wT) wT.style.display = (kel === 'aset' && j && j.is_kas) ? '' : 'none';
  // Induk: akun lain di kelompok & buku yang sama (bukan dirinya / turunannya)
  var tur = editId ? _kasAkunTurunan(editId) : {};
  var ip = document.getElementById('akun-induk'), curI = ip.value;
  ip.innerHTML = '<option value="">— tanpa induk —</option>' + _kasAkunRows
    .filter(a => a.kelompok === kel && (a.entitas || 'usaha') === ent && akunAktif(a) && String(a.id) !== String(editId) && !tur[a.id]
               && (_kasAkunDepth(a) + 1 + (editId && _kasAkunMap[editId] ? _kasAkunTinggi(_kasAkunMap[editId]) : 0)) <= 2)   // maksimal 3 tingkat
    .sort((a, b) => String(a.kode).localeCompare(String(b.kode), undefined, { numeric: true }))
    .map(a => `<option value="${a.id}">${_kasAkEsc(a.kode)} · ${_kasAkEsc(kasAkunPath(a))}</option>`).join('');
  if (curI && Array.prototype.some.call(ip.options, o => o.value === curI)) ip.value = curI;
  var kodeEl = document.getElementById('akun-kode');
  if (kodeEl) kodeEl.placeholder = 'otomatis: ' + kasKodeOtomatis(kel, ent, (j ? j.id : null), editId, ip.value || null);
  var wTp = document.getElementById('akun-tampil-wrap');
  if (wTp) { wTp.style.display = _kasAkunSiap2 ? '' : 'none'; if (_kasAkunSiap2) kasIkonRender(); }
}

async function kasSimpanAkun() {
  const id   = document.getElementById('akun-edit-id').value;
  const kel  = document.getElementById('akun-kelompok').value;
  const ent  = document.getElementById('akun-entitas').value;
  const nama = document.getElementById('akun-nama').value.trim();
  if (!nama) { alert('Nama akun wajib diisi!'); return; }
  const data = { nama: nama, kelompok: kel, entitas: ent };
  try {
    var jenisId = null;
    if (_kasAkunSiap) {
      var js = _kasAkVal('akun-jenis'), j = null;
      if (js === '__baru') {
        var nj = _kasAkVal('akun-jenis-baru').trim();
        if (!nj) { alert('Isi nama jenis baru, atau pilih jenis yang sudah ada.'); return; }
        var ada = _AKUN_JENIS.list.find(x => x.kelompok === kel && String(x.nama).trim().toLowerCase() === nj.toLowerCase());
        if (ada) j = ada;
        else { var ins = await dbInsert('akun_jenis', { nama: nj, kelompok: kel }); j = Array.isArray(ins) ? ins[0] : ins; await akunJenisLoad(true); }
      } else if (js) j = _AKUN_JENIS.byId[js];
      jenisId = j ? j.id : null;
      data.jenis_id = jenisId;
      data.sub_kelompok = j ? j.nama : null;
      var pi = _kasAkVal('akun-induk');
      data.parent_id = pi ? pi : null;
      data.is_tunai = !!(kel === 'aset' && j && j.is_kas && document.getElementById('akun-tunai').checked);
    } else {
      data.sub_kelompok = _kasAkVal('akun-sub').trim() || null;
    }
    if (_kasAkunSiap3) { var lm = idrVal('akun-limit'); data.limit_kredit = (kel === 'kewajiban' && lm > 0) ? lm : null; }
    if (_kasAkunSiap4) { var jt = parseInt(_kasAkVal('akun-jt'), 10); data.jatuh_tempo_tgl = ((kel === 'kewajiban' || kel === 'beban') && jt >= 1 && jt <= 31) ? jt : null; }
    if (_kasAkunSiap2) { data.ikon = _kasAkVal('akun-ikon').trim() || null; data.warna = _kasAkVal('akun-warna').trim() || null; }
    if (id && _kasAkunSiap) {   // akun yang punya sub akun tidak boleh pindah kelompok / buku (sub akun harus sekelompok & sebuku dengan induknya)
      var lama = _kasAkunMap[id];
      if (lama && (lama.kelompok !== kel || (lama.entitas || 'usaha') !== ent) && _kasAkunRows.some(function(x) { return x.parent_id != null && String(x.parent_id) === String(id); })) {
        alert('Akun ini punya sub akun. Pindahkan dulu sub akunnya (Pilih → Jadikan sub dari…), baru ubah kelompok atau buku.'); return;
      }
    }
    var kode = _kasAkVal('akun-kode').trim();
    data.kode = kode || kasKodeOtomatis(kel, ent, jenisId, id, data.parent_id || null);
    if (id) { await dbUpdate('kas_akun', id, data); } else { await dbInsert('kas_akun', data); }
    kasResetFormAkun(); hideModal('modal-kas-akun'); kasLoadAkun(); loadKasJurnal();   // entitas berubah → jurnal lama bisa ikut dipecah di DB, muat ulang
  } catch(e) { alert('Gagal simpan: ' + e.message + (/entitas/i.test(e.message) && /column|kolom/i.test(e.message) ? '\n\nJalankan zenoot-pisah-pribadi-usaha.sql di Supabase dulu.' : '')); }
}

function kasResetFormAkun() {
  ['akun-edit-id','akun-kode','akun-nama','akun-sub','akun-jenis-baru','akun-limit','akun-jt'].forEach(id => { var el = document.getElementById(id); if (el) el.value = ''; });
  document.getElementById('akun-kelompok').value = _kasAkunTab || 'aset';                          // akun baru ikut tab kelompok yang sedang dibuka
  document.getElementById('akun-entitas').value  = _kasAkunBukuAktif();                              // dan buku (Usaha / Pribadi) di Kelola Akun
  ['akun-ikon','akun-warna','akun-ikon-emoji'].forEach(id => { var el = document.getElementById(id); if (el) el.value = ''; });
  var gridIk = document.getElementById('akun-ikon-pick'); if (gridIk) gridIk.style.display = 'none';
  document.getElementById('akun-entitas').disabled = false;
  var jn = document.getElementById('akun-jenis'); if (jn) jn.value = '';
  var ip = document.getElementById('akun-induk'); if (ip) ip.value = '';
  var tn = document.getElementById('akun-tunai'); if (tn) tn.checked = false;
  document.getElementById('akun-form-title').innerHTML = '<i class="ti ti-plus"></i> Tambah Akun Baru';
  kasAkunFormRefresh();
}

function kasShowFormAkun() {
  kasResetFormAkun();
  showModal('modal-kas-akun');
}

async function kasEditAkun(id) {
  const a = _kasAkunMap[id]; if (!a) return;
  document.getElementById('akun-edit-id').value  = a.id;
  document.getElementById('akun-kode').value     = a.kode || '';
  document.getElementById('akun-nama').value     = a.nama || '';
  document.getElementById('akun-kelompok').value = a.kelompok || 'aset';
  document.getElementById('akun-sub').value      = a.sub_kelompok || '';
  document.getElementById('akun-entitas').value  = a.entitas || 'usaha';
  document.getElementById('akun-entitas').disabled = !!a.peran;   // akun khusus (Prive / Modal Disetor / Ekuitas Pribadi): buku tetap
  document.getElementById('akun-form-title').innerHTML = '<i class="ti ti-edit"></i> Edit Akun';
  kasAkunFormRefresh();
  if (_kasAkunSiap) {
    document.getElementById('akun-jenis').value = (a.jenis_id != null) ? String(a.jenis_id) : '';
    kasAkunFormRefresh();
    document.getElementById('akun-induk').value = (a.parent_id != null) ? String(a.parent_id) : '';
    document.getElementById('akun-tunai').checked = !!a.is_tunai;
    kasAkunFormRefresh();
  }
  idrSet('akun-limit', a.limit_kredit);
  var jtEl = document.getElementById('akun-jt'); if (jtEl) jtEl.value = a.jatuh_tempo_tgl != null ? a.jatuh_tempo_tgl : '';
  if (_kasAkunSiap2) {
    var ik = a.ikon || '', ge = document.getElementById('akun-ikon-pick'); if (ge) ge.style.display = 'none';
    document.getElementById('akun-ikon').value = ik; document.getElementById('akun-warna').value = a.warna || '';
    document.getElementById('akun-ikon-emoji').value = (ik && !_KAS_IKON_SET[ik] && String(ik).indexOf('logo:') !== 0) ? ik : '';
    var cr = document.getElementById('akun-ikon-cari'); if (cr) cr.value = '';
    kasIkonRender();
  }
  showModal('modal-kas-akun');
}

async function kasHapusAkun(id, nama) {
  confirmDelete(`Hapus akun "${nama}"?`, async () => {
    try { await dbDelete('kas_akun', id, true); _kasPakaiTs = 0; kasLoadAkun(); } catch(e) { alert('Gagal hapus: ' + e.message + '\n\nKalau akun ini masih dipakai transaksi, arsipkan saja (tombol arsip) — riwayatnya tetap utuh.'); }
  });
}

// ─── ARSIP ───────────────────────────────────────────────────
async function kasArsipAkun(id, nama, arsip) {
  if (!_kasAkunSiap) return _kasPesanMigrasi();
  const jalan = async () => {
    try { await dbUpdate('kas_akun', id, { aktif: !arsip }); kasLoadAkun(true); }
    catch(e) { alert('Gagal: ' + e.message); }
  };
  if (arsip) { if (confirm('Arsipkan akun "' + nama + '"?\n\nAkun tidak muncul lagi di pilihan transaksi. Riwayat & laporan lama tetap utuh, bisa dipulihkan kapan saja.')) jalan(); }
  else jalan();
}

// ─── JENIS AKUN ──────────────────────────────────────────────
function kasBukaJenis() {
  if (!_kasAkunSiap) return _kasPesanMigrasi();
  kasRenderJenis();
  showModal('modal-kas-jenis');
}
function kasRenderJenis() {
  var tb = document.getElementById('kas-jenis-tbody'); if (!tb) return;
  var cnt = {}; _kasAkunRows.forEach(a => { if (a.jenis_id != null) cnt[a.jenis_id] = (cnt[a.jenis_id] || 0) + 1; });
  var head = '<tr><th>Jenis</th><th>Kelompok</th>' + _KAS_FLAG_JENIS.map(f => `<th title="${_kasAkEsc(f[3])}" style="text-align:center;cursor:help">${f[1]}</th>`).join('') + '<th style="text-align:right">Akun</th><th></th></tr>';
  document.getElementById('kas-jenis-thead').innerHTML = head;
  var urut = _AKUN_JENIS.list.slice().sort((a, b) => (_KAS_URUT_KELOMPOK.indexOf(a.kelompok) - _KAS_URUT_KELOMPOK.indexOf(b.kelompok)) || String(a.nama).localeCompare(String(b.nama), 'id'));
  tb.innerHTML = urut.map(j => {
    var flags = _KAS_FLAG_JENIS.map(f => {
      if (f[2].indexOf(j.kelompok) < 0) return '<td style="text-align:center;color:var(--ink4)">·</td>';
      return `<td style="text-align:center"><input type="checkbox" ${j['is_' + f[0]] ? 'checked' : ''} onchange="kasJenisFlag(${j.id},'${f[0]}',this.checked)" title="${_kasAkEsc(f[3])}"></td>`;
    }).join('');
    var n = cnt[j.id] || 0;
    return `<tr>
      <td><input type="text" value="${_kasAkEsc(j.nama)}" style="width:100%;min-width:130px" onchange="kasJenisRename(${j.id},this.value,this)"></td>
      <td><span class="akun-badge akun-${j.kelompok}">${kasKelompokLabel(j.kelompok)}</span></td>
      ${flags}
      <td style="text-align:right;color:var(--ink3)">${n}</td>
      <td style="text-align:right">${n ? '' : `<button class="btn btn-sm btn-danger" onclick="kasJenisHapus(${j.id},'${_kasAkEsc(j.nama).replace(/'/g, '&#39;')}')" title="Hapus jenis"><i class="ti ti-trash"></i></button>`}</td>
    </tr>`;
  }).join('') || `<tr><td colspan="11" style="color:var(--ink3);font-style:italic">Belum ada jenis</td></tr>`;
}
async function kasJenisFlag(id, flag, on) {
  var j = _AKUN_JENIS.byId[id]; if (!j) return;
  if (flag === 'kas' && !on && !confirm('Akun-akun di jenis "' + j.nama + '" tidak lagi dihitung sebagai kas / bank (saldo kas, cashflow, pilihan rekening). Lanjut?')) { kasRenderJenis(); return; }
  try {
    var p = {}; p['is_' + flag] = !!on;
    await dbUpdate('akun_jenis', id, p);
    await akunJenisLoad(true);
    kasRenderJenis(); kasRenderAkunTabel(); kasLoadAkun(true); loadKasJurnal();
  } catch(e) { alert('Gagal: ' + e.message); kasRenderJenis(); }
}
async function kasJenisRename(id, nama, el) {
  var j = _AKUN_JENIS.byId[id]; if (!j) return;
  nama = String(nama || '').trim();
  if (!nama) { if (el) el.value = j.nama; return; }
  if (nama === j.nama) return;
  if (_AKUN_JENIS.list.some(x => x.id !== id && x.kelompok === j.kelompok && String(x.nama).trim().toLowerCase() === nama.toLowerCase())) { alert('Sudah ada jenis dengan nama itu di kelompok ' + kasKelompokLabel(j.kelompok) + '.'); if (el) el.value = j.nama; return; }
  try {
    await dbUpdate('akun_jenis', id, { nama: nama });
    await dbUpdateWhere('kas_akun', 'jenis_id=eq.' + id, { sub_kelompok: nama });   // teks sub kelompok ikut (dipakai tampilan laporan)
    await akunJenisLoad(true);
    kasRenderJenis(); kasLoadAkun(true); loadKasJurnal();
  } catch(e) { alert('Gagal ganti nama: ' + e.message); if (el) el.value = j.nama; }
}
async function kasJenisTambah() {
  var nama = (document.getElementById('kas-jenis-baru-nama').value || '').trim(), kel = document.getElementById('kas-jenis-baru-kel').value;
  if (!nama) { alert('Isi nama jenis.'); return; }
  if (_AKUN_JENIS.list.some(x => x.kelompok === kel && String(x.nama).trim().toLowerCase() === nama.toLowerCase())) { alert('Jenis itu sudah ada di kelompok ' + kasKelompokLabel(kel) + '.'); return; }
  try {
    await dbInsert('akun_jenis', { nama: nama, kelompok: kel });
    document.getElementById('kas-jenis-baru-nama').value = '';
    await akunJenisLoad(true);
    kasRenderJenis(); kasAkunFormRefresh();
  } catch(e) { alert('Gagal: ' + e.message); }
}
async function kasJenisHapus(id, nama) {
  confirmDelete('Hapus jenis "' + nama + '"?', async function() {
    try { await dbDelete('akun_jenis', id, true); await akunJenisLoad(true); kasRenderJenis(); kasAkunFormRefresh(); }
    catch(e) { alert('Gagal hapus: ' + e.message); }
  });
}

// ─── TAMBAH REKENING (kas / bank / dompet, usaha atau pribadi) ───────
function kasBukaRekening() {
  if (!_kasAkunSiap) return _kasPesanMigrasi();
  var jk = _AKUN_JENIS.list.filter(j => j.kelompok === 'aset' && j.is_kas);
  if (!jk.length) { alert('Belum ada Jenis Akun bersaklar "Kas". Buka Jenis Akun, lalu centang Kas pada jenis rekening kamu.'); kasBukaJenis(); return; }
  document.getElementById('rek-nama').value = ''; document.getElementById('rek-kode').value = '';
  document.getElementById('rek-buku').value = _kasAkunBukuAktif();
  document.getElementById('rek-jenis').innerHTML = jk.map(j => `<option value="${j.id}">${_kasAkEsc(j.nama)}</option>`).join('');
  document.getElementById('rek-tunai').checked = false;
  idrSet('rek-saldo', 0);
  var n = new Date(); document.getElementById('rek-tgl').value = n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0');
  kasRekeningRefresh();
  showModal('modal-kas-rekening');
}
function kasRekeningRefresh() {
  var ent = _kasAkVal('rek-buku'), jid = _kasAkVal('rek-jenis');
  document.getElementById('rek-kode').placeholder = 'otomatis: ' + kasKodeOtomatis('aset', ent, jid);
  var modal = _kasAkunRows.filter(a => a.kelompok === 'modal' && (a.entitas || 'usaha') === ent && !a.peran && akunAktif(a)).sort((a, b) => String(a.kode).localeCompare(String(b.kode), undefined, { numeric: true }));
  var sel = document.getElementById('rek-lawan'), cur = sel.value;
  sel.innerHTML = modal.length ? modal.map(a => `<option value="${a.id}">${_kasAkEsc(a.kode)} · ${_kasAkEsc(a.nama)}</option>`).join('') : '<option value="">(belum ada akun Modal di buku ini)</option>';
  if (cur && Array.prototype.some.call(sel.options, o => o.value === cur)) sel.value = cur;
}
async function kasSimpanRekening() {
  var nama = _kasAkVal('rek-nama').trim(), ent = _kasAkVal('rek-buku'), jid = _kasAkVal('rek-jenis');
  var saldo = idrVal('rek-saldo'), tgl = _kasAkVal('rek-tgl'), lawan = _kasAkVal('rek-lawan');
  if (!nama) { alert('Nama rekening wajib diisi!'); return; }
  if (!jid) { alert('Pilih jenis rekening.'); return; }
  if (saldo > 0 && !lawan) { alert('Saldo awal butuh akun Modal sebagai lawan. Buat akun Modal di buku ini dulu (Tambah Akun › Kelompok Modal), atau kosongkan saldo awal.'); return; }
  if (saldo > 0 && !tgl) { alert('Isi tanggal saldo awal.'); return; }
  var j = _AKUN_JENIS.byId[jid];
  try {
    var kode = _kasAkVal('rek-kode').trim() || kasKodeOtomatis('aset', ent, jid);
    var ins = await dbInsert('kas_akun', { kode: kode, nama: nama, kelompok: 'aset', jenis_id: j.id, sub_kelompok: j.nama, entitas: ent, is_tunai: !!document.getElementById('rek-tunai').checked, parent_id: null });
    var baru = Array.isArray(ins) ? ins[0] : ins;
    if (saldo > 0 && baru && baru.id != null) {
      await dbInsert('jurnal', { tanggal: tgl, keterangan: 'Saldo awal ' + nama, referensi: null, tipe: 'jurnal', akun_debit_id: baru.id, akun_kredit_id: lawan, nominal: saldo, debit: saldo, kredit: saldo });
    }
    hideModal('modal-kas-rekening');
    _kasPakaiTs = 0;
    await kasLoadAkun(); loadKasJurnal();
  } catch(e) { alert('Gagal simpan rekening: ' + e.message); }
}

// ─── GABUNG AKUN ─────────────────────────────────────────────
async function kasBukaGabung(id) {
  if (!_kasAkunSiap) return _kasPesanMigrasi();
  var a = _kasAkunMap[id]; if (!a) return;
  await kasMuatPakaiAkun();
  document.getElementById('gab-sumber-id').value = a.id;
  var n = _kasPakai && _kasPakai[a.id] ? _kasPakai[a.id].n : 0;
  document.getElementById('gab-sumber').innerHTML = '<b>' + _kasAkEsc(a.kode) + ' · ' + _kasAkEsc(a.nama) + '</b> <span style="color:var(--ink3)">(' + n + ' transaksi)</span>';
  var tujuan = _kasAkunRows.filter(x => x.kelompok === a.kelompok && (x.entitas || 'usaha') === (a.entitas || 'usaha') && x.id !== a.id && !x.peran && akunAktif(x))
    .sort((p, q) => String(p.kode).localeCompare(String(q.kode), undefined, { numeric: true }));
  var sel = document.getElementById('gab-tujuan');
  sel.innerHTML = tujuan.length ? tujuan.map(x => `<option value="${x.id}">${_kasAkEsc(x.kode)} · ${_kasAkEsc(x.nama)}</option>`).join('') : '<option value="">(tidak ada akun tujuan yang cocok)</option>';
  document.getElementById('gab-info').textContent = 'Seluruh transaksi akun ini dipindahkan ke akun tujuan (kelompok & buku harus sama). Akun ini lalu diarsipkan. Tidak bisa dibatalkan otomatis.';
  showModal('modal-kas-gabung');
}
async function kasEksekusiGabung() {
  var sid = _kasAkVal('gab-sumber-id'), tid = _kasAkVal('gab-tujuan');
  if (!sid || !tid) { alert('Pilih akun tujuan.'); return; }
  var s = _kasAkunMap[sid], t = _kasAkunMap[tid];
  if (!confirm('Gabungkan "' + s.nama + '" ke "' + t.nama + '"?\n\nSemua transaksi "' + s.nama + '" pindah ke "' + t.nama + '", lalu "' + s.nama + '" diarsipkan.')) return;
  var btn = document.getElementById('gab-btn'); if (btn) { btn.disabled = true; btn.textContent = 'Menggabungkan...'; }
  try {
    var r = await dbRpc('akun_gabung', { p_sumber: sid, p_tujuan: tid });
    hideModal('modal-kas-gabung');
    _kasPakaiTs = 0;
    await kasLoadAkun(); loadKasJurnal();
    alert('✓ Digabung. ' + (r && r.jurnal != null ? r.jurnal + ' transaksi dipindahkan.' : ''));
  } catch(e) { alert('Gagal menggabung: ' + e.message); }
  finally { if (btn) { btn.disabled = false; btn.innerHTML = '<i class="ti ti-arrows-join"></i> Gabungkan'; } }
}

// ─── FORM JURNAL ─────────────────────────────────────────────
// Desktop: langsung buka modal edit-style. Mobile: BRImo sheet flow.
function kasShowForm() {
  _kasBayarKonteks = null;   // konteks Bayar Tagihan hanya hidup lewat kasBayarTagihan(); +Transaksi biasa tidak mewarisinya
  if (window.innerWidth >= 768) {
    // Desktop: modal klasik (reuse modal-kas-transaksi sebagai tambah)
    document.getElementById('kas-form-title').innerHTML = '<i class="ti ti-plus"></i> Tambah Transaksi';
    document.getElementById('kas-edit-id').value = '';
    _kasKunciAkunEdit(false);
    var btnHapus = document.getElementById('kas-edit-btn-hapus');
    if (btnHapus) btnHapus.style.display = 'none';
    (function() {
      var now = new Date();
      document.getElementById('kas-edit-tgl').value = now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
    })();
    document.getElementById('kas-edit-tipe').value = 'keluar'; kasSyncTipePicker('keluar');
    idrSet('kas-edit-nominal', 0);
    document.getElementById('kas-edit-ket').value = '';
    document.getElementById('kas-edit-ref').value = '';
    document.getElementById('kas-edit-preview').style.display = 'none';
    // Reset pinjaman extra (modal)
    var exEdit = document.getElementById('kas-edit-pinjaman-extra');
    if (exEdit) {
      exEdit.style.display = 'none';
      ['kas-edit-pjm-kreditur','kas-edit-pjm-bunga','kas-edit-pjm-tenor','kas-edit-pjm-frekuensi','kas-edit-pjm-cicilan','kas-edit-pjm-tgl-cicilan','kas-edit-pjm-bln-cicilan','kas-edit-pjm-jatuh-tempo']
        .forEach(function(eid){ var el=document.getElementById(eid); if(el) el.value=''; });
    }
    kasOnEditTipeChange();
    showModal('modal-kas-transaksi');
    setTimeout(function() { if (typeof idrInput === 'function') idrInput('kas-edit-nominal'); }, 80);
  } else {
    // Mobile: BRImo flow → mulai dari Sheet 1 (pilih tipe)
    kasBrimoShowStep('tipe');
  }
}


// ── Picker delegation: setup SEKALI per modal ─────────────────
// Hindari inline ontouchstart/onmousedown yang tidak reliable di Android
(function() {
  var _bound = false;
  window._kasPickerDelegateInit = function() {
    if (_bound) return;
    _bound = true;

    // Fix Android: listen touchstart + pointerdown keduanya, passive:false agar
    // preventDefault bisa jalan dan native <select> Android tidak ikut terbuka.
    // Flag _pickerHandled cegah double-fire dari kedua event di 1 tap yang sama.
    var _pickerHandled = false;

    function _handlePickerEvent(e) {
      var picker = e.target.closest ? e.target.closest('[data-picker]') : null;
      if (!picker) return;
      // KRITIS: preventDefault/stopPropagation WAJIB jalan di SETIAP event yang match
      // (pointerdown MAUPUN touchstart), bukan cuma yang pertama nembak. Kalau di-skip
      // gara-gara _pickerHandled udah true (dedupe), event yang di-skip itu (biasanya
      // touchstart) nggak pernah ke-preventDefault — akibatnya Android tetep nyusun
      // synthetic click dari touch sequence itu. Pas synthetic click itu nembak
      // (abis sheet kebuka), dia nyasar ke backdrop overlay yang udah nutupin layar di
      // koordinat yang sama → overlay itu langsung nutup sheet yang baru aja kebuka.
      // Dedupe (_pickerHandled) cuma buat nyegah kasAkunPickerOpen() kepanggil 2x —
      // BUKAN buat nyegah preventDefault.
      e.stopPropagation();
      e.preventDefault(); // KRITIS: cegah native <select> Android terbuka + cegah ghost-click
      if (_pickerHandled) return;
      _pickerHandled = true;
      kasAkunPickerOpen(picker.dataset.picker);
    }

    // Reset dedupe flag WAJIB nyakup mouse juga, bukan cuma touch — touchend/
    // touchcancel gak pernah fire di device mouse-only (laptop/desktop), jadi
    // _pickerHandled stuck di `true` abis klik pertama & picker berikutnya
    // freeze permanen (preventDefault jalan tapi kasAkunPickerOpen gak pernah
    // kepanggil lagi). pointerup/pointercancel fire di touch MAUPUN mouse,
    // jadi aman dipasang bareng tanpa ganggu jalur touch yang udah lancar.
    document.addEventListener('touchend',     function() { _pickerHandled = false; }, { passive: true });
    document.addEventListener('touchcancel',  function() { _pickerHandled = false; }, { passive: true });
    document.addEventListener('pointerup',    function() { _pickerHandled = false; }, { passive: true });
    document.addEventListener('pointercancel',function() { _pickerHandled = false; }, { passive: true });
    document.addEventListener('touchstart',  _handlePickerEvent, { passive: false });
    document.addEventListener('pointerdown', _handlePickerEvent, { passive: false });
  };
  window._kasPickerDelegateInit();
})();

// ═══════════════════════════════════════════════════════════
// BRIMO FLOW — sheet-based mobile flow (Tambah Transaksi)
// ═══════════════════════════════════════════════════════════
(function() {
  var _brimoExpr  = '';
  var _brimoTipe  = 'masuk';
  var _brimoStep  = ''; // 'tipe' | 'nominal' | 'detail'

  // ── Buka overlay + sheet tertentu ─────────────────────
  window.kasBrimoShowStep = function(step) {
    _kasInjectSheets();
    _brimoStep = step;
    var overlay = document.getElementById('kas-brimo-overlay');
    ['tipe','nominal','detail'].forEach(function(s) {
      var el = document.getElementById('kas-sheet-' + s);
      if (el) el.classList.remove('open');
    });
    if (overlay) overlay.classList.add('open');
    requestAnimationFrame(function() {
      requestAnimationFrame(function() {
        var el = document.getElementById('kas-sheet-' + step);
        if (el) el.classList.add('open');
        if (step === 'nominal') _brimoPrefillBayar();
        if (step === 'nominal') _brimoUpdateDisplay();
        if (step === 'nominal') _brimoLoadHistory();
        if (step === 'nominal') _brimoLoadSumber();
      });
    });
  };

  // ── Pilih tipe → ke nominal ────────────────────────────
  window.kasBrimoSelectTipe = function(tipe) {
    _brimoTipe = tipe;
    _brimoExpr = '';
    var badge = document.getElementById('kas-brimo-tipe-badge');
    var labels = { masuk:'Uang Masuk', keluar:'Uang Keluar', jurnal:'Jurnal Umum', pinjaman:'Pinjaman', bayar_pinjaman:'Bayar Pinjaman', penarikan:'Penarikan Tunai', prive:'Ambil Prive', modal:'Setor Modal' };
    var colors = { masuk:'#3ecf6e', keluar:'#e05260', jurnal:'#6495ed', pinjaman:'#8a2be2', bayar_pinjaman:'#ffa500', penarikan:'#20b2aa', prive:'#7B61C9', modal:'#7B61C9' };
    if (badge) {
      badge.textContent = labels[tipe] || tipe;
      badge.style.color = colors[tipe] || 'var(--ink2)';
      badge.style.fontWeight = '700';
      badge.style.fontSize = '13px';
    }
    var sTipe = document.getElementById('kas-sheet-tipe');
    if (sTipe) sTipe.classList.remove('open');
    setTimeout(function() { kasBrimoShowStep('nominal'); }, 180);
  };

  // ── Tombol Lanjut dari nominal → detail ───────────────
  window.kasBrimoLanjut = function() {
    var result = _brimoEval();
    if (!result || result <= 0) {
      var expr = document.getElementById('kas-brimo-expr');
      if (expr) { expr.style.color = '#e05260'; setTimeout(function(){ expr.style.color = ''; }, 600); }
      return;
    }
    document.getElementById('kas-jrn-nominal').value = result;
    document.getElementById('kas-jrn-tipe').value = _brimoTipe;
    window._kasTipeAktif = _brimoTipe;
    var tglEl = document.getElementById('kas-jrn-tgl');
    if (tglEl && !tglEl.value) {
      var now = new Date();
      tglEl.value = now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
    }
    var labels = { masuk:'Uang Masuk', keluar:'Uang Keluar', jurnal:'Jurnal Umum', pinjaman:'Pinjaman', bayar_pinjaman:'Bayar Pinjaman', penarikan:'Penarikan Tunai', prive:'Ambil Prive', modal:'Setor Modal' };
    var colors = { masuk:'#3ecf6e', keluar:'#e05260', jurnal:'#6495ed', pinjaman:'#8a2be2', bayar_pinjaman:'#ffa500', penarikan:'#20b2aa', prive:'#7B61C9', modal:'#7B61C9' };
    var db = document.getElementById('kas-brimo-detail-badge');
    if (db) { db.textContent = labels[_brimoTipe]; db.style.color = colors[_brimoTipe]; db.style.fontWeight='700'; db.style.fontSize='12px'; }
    var dn = document.getElementById('kas-brimo-detail-nominal');
    if (dn) dn.textContent = 'Rp' + result.toLocaleString('id-ID');
    var _bk = document.getElementById('kas-jrn-buku');
    if (_bk) _bk.value = (_kasBuku === 'pribadi') ? 'pribadi' : 'usaha';   // default = buku yang sedang dibuka
    kasOnTipeChange();
    ['picker-debit','picker-kredit'].forEach(function(pid) {
      var lbl = document.getElementById(pid+'-label');
      if (lbl) { lbl.textContent = '\u2014 Pilih Akun \u2014'; lbl.style.color = 'var(--ink3)'; }
    });
    var selD = document.getElementById('kas-jrn-akun-debit');
    var selK = document.getElementById('kas-jrn-akun-kredit');
    if (selD) selD.value = '';
    if (selK) selK.value = '';
    var prev = document.getElementById('kas-preview-entry');
    if (prev) prev.style.display = 'none';
    // Reset keterangan & ref
    var ketEl = document.getElementById('kas-jrn-ket');
    var refEl = document.getElementById('kas-jrn-ref');
    if (ketEl) ketEl.value = '';
    if (refEl) refEl.value = '';
    // Bayar Tagihan: akun pinjaman (debit) langsung terisi dari tagihan yang dipilih
    var kb = _kasBayarKonteks;
    if (kb && _brimoTipe === (kb.tipe || 'bayar_pinjaman') && kb.akunId != null && selD) {
      selD.value = String(kb.akunId);
      if (selD.value === String(kb.akunId)) { selD.dispatchEvent(new Event('change')); kasSyncPickerLabel('picker-debit', 'kas-jrn-akun-debit'); }
    }
    var sNom = document.getElementById('kas-sheet-nominal');
    if (sNom) sNom.classList.remove('open');
    setTimeout(function() { kasBrimoShowStep('detail'); }, 200);
  };

  // ── Tombol Back ────────────────────────────────────────
  window.kasBrimoBack = function() {
    if (_brimoStep === 'nominal') {
      var sNom = document.getElementById('kas-sheet-nominal');
      if (sNom) sNom.classList.remove('open');
      setTimeout(function() { kasBrimoShowStep('tipe'); }, 180);
    } else if (_brimoStep === 'detail') {
      var sDet = document.getElementById('kas-sheet-detail');
      if (sDet) sDet.classList.remove('open');
      setTimeout(function() { kasBrimoShowStep('nominal'); }, 180);
    }
  };

  // ── Tutup semua sheets ─────────────────────────────────
  window.kasBrimoClose = function() {
    var overlay = document.getElementById('kas-brimo-overlay');
    ['tipe','nominal','detail'].forEach(function(s) {
      var el = document.getElementById('kas-sheet-' + s);
      if (el) el.classList.remove('open');
    });
    setTimeout(function() {
      if (overlay) overlay.classList.remove('open');
    }, 260);
    _brimoStep = '';
    _brimoExpr = '';
    _kasSplitRows = []; // batal/tutup transaksi → reset patungan juga
    _kasHutang = _kasHutangBaru();   // data hutang barang dimuat ulang tiap transaksi baru (sisa bisa berubah)
    _kasBayarKonteks = null;
    var _rb = document.getElementById('kas-brimo-rincian'); if (_rb) _rb.innerHTML = '';
    // Reset pinjaman extra fields
    var ex = document.getElementById('kas-pinjaman-extra');
    if (ex) {
      ex.style.display = 'none';
      ['kas-pjm-kreditur','kas-pjm-bunga','kas-pjm-tenor','kas-pjm-frekuensi','kas-pjm-cicilan','kas-pjm-tgl-cicilan','kas-pjm-bln-cicilan','kas-pjm-jatuh-tempo']
        .forEach(function(id){ var el=document.getElementById(id); if(el) el.value=''; });
    }
  };

  // Segmen angka terakhir dalam ekspresi (setelah operator terakhir, kalau ada)
  var _brimoOps = '+-\u00F7';
  function _brimoLastSegment() {
    var m = _brimoExpr.match(/[0-9]+$/);
    return m ? m[0] : '';
  }

  // ── Key handler numpad BRImo (dukung + − ÷) ────────────
  window.kasBrimoKey = function(k) {
    if (k === 'C') {
      _brimoExpr = '';
    } else if (k === '\u232B') {
      _brimoExpr = _brimoExpr.slice(0, -1);
    } else if (_brimoOps.indexOf(k) >= 0) {
      // Tombol operator: gak boleh jadi karakter pertama,
      // dan operator beruntun akan saling menggantikan (bukan menumpuk)
      if (!_brimoExpr) return;
      var lastCh = _brimoExpr.charAt(_brimoExpr.length - 1);
      if (_brimoOps.indexOf(lastCh) >= 0) {
        _brimoExpr = _brimoExpr.slice(0, -1) + k;
      } else {
        _brimoExpr += k;
      }
    } else if (k === '000') {
      var seg000 = _brimoLastSegment();
      if (!seg000 || seg000 === '0') return;
      if (seg000.length >= 12) return;
      _brimoExpr += k;
    } else {
      // digit 0-9
      var seg = _brimoLastSegment();
      if (!_brimoExpr && k === '0') { _brimoExpr = '0'; }
      else if (seg === '0') { _brimoExpr = _brimoExpr.slice(0, -1) + k; }
      else {
        if (seg.length >= 13) return;
        _brimoExpr += k;
      }
    }
    _brimoUpdateDisplay();
  };

  function _brimoEval() {
    if (!_brimoExpr) return 0;
    // buang operator nyantol di ujung (belum diisi angka berikutnya)
    var expr = _brimoExpr.replace(/[+\-\u00F7]+$/, '');
    if (!expr) return 0;
    var tokens = expr.match(/[0-9]+|[+\-\u00F7]/g);
    if (!tokens || !tokens.length) return 0;
    var result = parseInt(tokens[0], 10) || 0;
    for (var i = 1; i < tokens.length - 1; i += 2) {
      var op = tokens[i], num = parseInt(tokens[i + 1], 10) || 0;
      if (op === '+') result += num;
      else if (op === '-') result -= num;
      else if (op === '\u00F7') result = num !== 0 ? Math.round(result / num) : result;
    }
    return isFinite(result) && result > 0 ? result : 0;
  }

  function _brimoUpdateDisplay() {
    var el = document.getElementById('kas-brimo-expr');
    if (!el) return;
    if (!_brimoExpr) {
      el.textContent = '0';
      el.style.fontSize = '';
      _brimoRincian();
      return;
    }
    var formatted = _brimoExpr.replace(/[0-9]+/g, function(seg) {
      var n = parseInt(seg, 10);
      return isNaN(n) ? seg : n.toLocaleString('id-ID');
    });
    el.textContent = formatted;
    var len = formatted.length;
    el.style.fontSize = len > 18 ? '24px' : len > 14 ? '28px' : len > 10 ? '36px' : '44px';
    _brimoRincian();
  }

  // ── Bayar Tagihan: nominal awal = tagihan penuh (sekali saja, supaya pilihan user tidak ditimpa saat kembali dari langkah detail) ──
  function _brimoPrefillBayar() {
    var k = _kasBayarKonteks;
    if (k && _brimoTipe === (k.tipe || 'bayar_pinjaman') && !k._dipilih) {
      k._dipilih = true; k._mode = 'penuh';
      if (k.tagihan > 0) _brimoExpr = String(Math.round(k.tagihan));
    }
  }
  // Panel rincian di bawah angka: hanya untuk tipe Bayar Pinjaman yang dibuka dari halaman Tagihan
  function _brimoRincian() {
    var box = document.getElementById('kas-brimo-rincian');
    if (!box) return;
    var k = _kasBayarKonteks;
    var tampil = !!k && _brimoTipe === (k.tipe || 'bayar_pinjaman');
    box.innerHTML = tampil ? _kasBayarRincianHtml(k, _brimoEval(), 'kasBrimoRincian', true) : '';
    var sheet = document.getElementById('kas-sheet-nominal');
    if (sheet) sheet.classList.toggle('ada-rincian', tampil);
    var hint = document.getElementById('kas-brimo-hint');
    if (hint) hint.textContent = tampil ? 'Tagihan ' + fmtRpFull(k.tagihan) : 'Minimal Rp0';   // teks asli di markup; jangan sampai "Tagihan …" nyangkut ke transaksi lain
  }
  window.kasBrimoRincian = function(aksi) {
    var k = _kasBayarKonteks;
    if (!k) return;
    if (aksi === 'penuh')      { k._mode = 'penuh';    _brimoExpr = String(Math.round(k.tagihan)); }
    else if (aksi === 'lunas') { k._mode = 'lunas';    _brimoExpr = String(Math.round(k.saldo)); }
    else                       { k._mode = 'sebagian'; _brimoExpr = ''; }
    _brimoUpdateDisplay();
  };

  function _brimoLoadHistory() {
    var hist = document.getElementById('kas-brimo-history');
    if (!hist) return;
    var seen = [], chips = [];
    var list = (window._kasJurnalAll || []).slice().reverse();
    for (var i = 0; i < list.length && chips.length < 5; i++) {
      var v = list[i].nominal || list[i].debit || 0;
      if (v > 0 && seen.indexOf(v) < 0) { seen.push(v); chips.push(v); }
    }
    hist.innerHTML = chips.length
      ? '<div class="kas-brimo-hist-label">Terakhir</div>' + chips.map(function(v) {
          return '<button class="kas-brimo-hist-chip" ontouchend="event.preventDefault();kasBrimoChipTap('+v+')" onclick="kasBrimoChipTap('+v+')">'
            + 'Rp' + v.toLocaleString('id-ID') + '</button>';
        }).join('')
      : '';
  }

  // Ambil Prive: tampilkan akun Kas & Bank Usaha bersaldo positif (sumber yang sah untuk Prive, aturan _kasAkunBolehTransfer) + total; tipe lain kosong
  function _brimoLoadSumber() {
    var box = document.getElementById('kas-brimo-sumber');
    if (!box) return;
    if (_brimoTipe !== 'prive') { box.innerHTML = ''; return; }
    var saldo = _kasGetSaldoMap(), total = 0;
    var akun = Object.values(_kasAkunMap || {}).filter(function(a) { return !a.virtual && akunAktif(a) && _kasAkunBolehTransfer(a, 'prive', 'kredit'); })
      .map(function(a) { var x = saldo[a.id] || { d: 0, k: 0 }; return { a: a, n: x.d - x.k }; })
      .filter(function(o) { return o.n > 0; })
      .sort(function(x, y) { return y.n - x.n; });
    akun.forEach(function(o) { total += o.n; });
    box.innerHTML = '<div class="kas-brimo-sumber-head"><span>Bisa ditarik dari Kas Usaha</span><b>' + fmtRpFull(total) + '</b></div>' +
      '<div class="kas-brimo-sumber-list">' + (akun.map(function(o) {
        return '<div class="kas-brimo-sumber-chip"><span>' + _kasAkEsc(o.a.nama) + '</span><b>' + fmtRpFull(o.n) + '</b></div>';
      }).join('') || '<div class="kas-brimo-sumber-empty">Tidak ada akun Kas &amp; Bank Usaha yang bersaldo</div>') + '</div>';
  }

  window.kasBrimoChipTap = function(val) {
    _brimoExpr = String(val);
    _brimoUpdateDisplay();
  };

  // Compat shims
  window.kasNumpadOpen  = function() { kasBrimoShowStep('nominal'); };
  window.kasNumpadClose = function() { kasBrimoClose(); };
  window.kasNumpadKey   = function() {};
  window.kasNumpadChipTap = window.kasBrimoChipTap;

})();

// ── BAYAR TAGIHAN dari halaman Tagihan (24 Des 2026) ───────────
// tagihan.js memanggil kasBayarTagihan(konteks) → form Bayar Pinjaman terbuka dengan RINCIAN yang dibayar (nama, tagihan, status, sisa utang) dan
// pilihan Bayar Penuh / Bayar Sebagian / Lunasi Semua, akun (debit) sudah terisi. konteks.tipe: 'bayar_pinjaman' (default, kewajiban) atau 'keluar' (tagihan rutin akun Beban: Wifi, Kontrakan). Nominal awal = tagihan penuh. Jurnal yang tersimpan tetap
// jurnal Bayar Pinjaman biasa (tidak ada tabel baru). Konteks hidup selama satu transaksi: dibuang kasShowForm() & kasBrimoClose().
// HP: layar Masukkan Nominal (#kas-brimo-rincian, aksi kasBrimoRincian di IIFE BRImo); laptop: modal (#kas-edit-rincian, aksi kasEditRincian).
var _kasBayarKonteks = null;   // {akunId, nama, tagihan, saldo, ket, status, warna, _mode, _dipilih}
function _kasBayarRincianHtml(k, nominal, fn, pakaiTouch) {
  var tagihan = Math.round(k.tagihan || 0), saldo = Math.round(k.saldo || 0), nom = Math.round(nominal || 0);
  var penuh  = nom > 0 && nom === tagihan;
  var lunas  = nom > 0 && saldo > 0 && nom === saldo && saldo !== tagihan;
  var sebagian = !penuh && !lunas && ((nom > 0 && nom < tagihan) || (nom === 0 && k._mode === 'sebagian'));
  var teks, kelas;
  if (nom === 0)                                  { teks = k._mode === 'sebagian' ? 'Ketik nominal yang mau dibayar (maksimal ' + fmtRpFull(tagihan) + ')' : 'Pilih Bayar Penuh, atau ketik nominal untuk bayar sebagian'; kelas = 'info'; }
  else if (penuh)                                 { teks = 'Bayar PENUH · tagihan ini lunas'; kelas = 'ok'; }
  else if (lunas)                                 { teks = 'Melunasi SELURUH utang ' + fmtRpFull(saldo); kelas = 'ok'; }
  else if (nom < tagihan)                         { teks = 'Bayar SEBAGIAN · sisa tagihan ' + fmtRpFull(tagihan - nom); kelas = 'warn'; }
  else if (saldo > 0 && nom > saldo)              { teks = 'Melebihi sisa utang ' + fmtRpFull(saldo) + ' (lebih ' + fmtRpFull(nom - saldo) + ')'; kelas = 'warn'; }
  else                                            { teks = 'Lebih ' + fmtRpFull(nom - tagihan) + ' dari tagihan' + (saldo > 0 ? ' · mengurangi pokok utang' : ''); kelas = 'info'; }
  function tombol(aksi, label, aktif, cls) {   // pola yang sama dengan tombol numpad: ontouchend + onclick (iOS menembak dua kali kalau hanya salah satu)
    return '<button class="' + cls + (aktif ? ' aktif' : '') + '"' + (pakaiTouch ? ' ontouchend="event.preventDefault();' + fn + '(\'' + aksi + '\')"' : '') + ' onclick="' + fn + '(\'' + aksi + '\')">' + label + '</button>';
  }
  return '<div class="kas-bri-box">'
    + '<div class="kas-bri-top"><div class="kas-bri-nama">' + _kasAkEsc(k.nama) + '</div><div class="kas-bri-nom">' + fmtRpFull(tagihan) + '</div></div>'
    + '<div class="kas-bri-ket">' + _kasAkEsc(k.ket || '') + (k.status ? ' · <span style="color:' + (k.warna || 'var(--ink3)') + ';font-weight:700">' + _kasAkEsc(k.status) + '</span>' : '') + (saldo > 0 && saldo !== tagihan ? ' · sisa utang ' + fmtRpFull(saldo) : '') + '</div>'
    + '<div class="kas-bri-pilih">' + tombol('penuh', 'Bayar Penuh', penuh, 'kas-bri-btn') + tombol('sebagian', 'Bayar Sebagian', sebagian, 'kas-bri-btn') + '</div>'
    + (saldo > tagihan ? tombol('lunas', 'Lunasi semua utang (' + fmtRpFull(saldo) + ')', lunas, 'kas-bri-lunasi') : '')
    + '<div class="kas-bri-status ' + kelas + '">' + teks + '</div></div>';
}
function kasBayarTagihan(k) {
  kasShowForm();                       // HP: sheet pilih tipe · laptop: modal klasik. (kasShowForm membuang konteks lama, jadi konteks baru di-set SESUDAHNYA)
  _kasBayarKonteks = k || null;
  if (window.innerWidth >= 768) {
    var tp = (k && k.tipe) || 'bayar_pinjaman';
    document.getElementById('kas-edit-tipe').value = tp;
    kasSyncTipePicker(tp);
    kasOnEditTipeChange();
    if (k) {
      k._dipilih = true; k._mode = 'penuh';
      idrSet('kas-edit-nominal', Math.round(k.tagihan));
      var sd = document.getElementById('kas-edit-akun-debit');
      if (k.akunId != null && sd) {
        sd.value = String(k.akunId);
        if (sd.value === String(k.akunId)) { sd.dispatchEvent(new Event('change')); kasSyncPickerLabel('picker-edit-debit', 'kas-edit-akun-debit'); }
      }
    }
    kasHitungEditJurnal();
  } else {
    setTimeout(function() { kasBrimoSelectTipe((k && k.tipe) || 'bayar_pinjaman'); }, 120);
  }
}
function _kasEditRincianRender() {
  var box = document.getElementById('kas-edit-rincian');
  if (!box) return;
  var k = _kasBayarKonteks;
  var tipe = document.getElementById('kas-edit-tipe').value;
  if (!k || tipe !== (k.tipe || 'bayar_pinjaman') || document.getElementById('kas-edit-id').value) { box.style.display = 'none'; box.innerHTML = ''; return; }
  box.style.display = '';
  box.innerHTML = _kasBayarRincianHtml(k, idrVal('kas-edit-nominal') || 0, 'kasEditRincian', false);
}
function kasEditRincian(aksi) {
  var k = _kasBayarKonteks;
  if (!k) return;
  if (aksi === 'penuh')      { k._mode = 'penuh';    idrSet('kas-edit-nominal', Math.round(k.tagihan)); }
  else if (aksi === 'lunas') { k._mode = 'lunas';    idrSet('kas-edit-nominal', Math.round(k.saldo)); }
  else                       { k._mode = 'sebagian'; idrSet('kas-edit-nominal', 0); }
  kasHitungEditJurnal();
}

// ── Aturan kelompok akun per tipe transaksi — SUMBER TUNGGAL ──
// Dipakai baik oleh kasFilterAkunByTipe (select lama) maupun sheet
// picker akun baru (kasAkunPickerOpen dkk) DAN validasi sebelum
// simpan (_kasValidasiKelompokAkun) — biar 3 tempat itu nggak
// bisa saling nggak sinkron kayak yang terjadi sebelumnya.
// Return null artinya semua kelompok boleh (tipe 'jurnal'/unknown).
// Tipe 'penarikan' NGGAK lewat sini — aturannya bukan cuma soal
// kelompok tapi predikat khusus (nama TUNAI + sub_kelompok), lihat
// pemakainya masing-masing.
function _kasAllowedKelompok(tipe) {
  if (tipe === 'pinjaman')       return { debit: ['aset'],              kredit: ['kewajiban'] };
  if (tipe === 'bayar_pinjaman') return { debit: ['kewajiban'],         kredit: ['aset'] };
  if (tipe === 'masuk')          return { debit: ['aset'],              kredit: ['pendapatan','modal','kewajiban'] };
  if (tipe === 'keluar')         return { debit: ['beban','kewajiban'], kredit: ['aset','kewajiban'] };   // kredit kewajiban hanya akun berlimit (SPayLater), disaring di _kasAkunPickerRender
  if (tipe === 'prive' || tipe === 'modal') return { debit: ['aset'],    kredit: ['aset'] };   // transfer Kas Usaha ↔ Kas Pribadi
  return null;
}

// Ambil Prive (Kas Usaha → Kas Pribadi) & Setor Modal (Kas Pribadi → Kas Usaha): kedua sisi hanya akun Kas & Bank, dan buku harus tepat.
// Disimpan sebagai jurnal biasa (tipe 'jurnal'); DB memecahnya jadi Prive / Modal Disetor + Ekuitas Pribadi.
function _kasAkunBolehTransfer(akun, tipe, sisi) {
  if (!akun || akun.peran || !_kasIsKasAkun(akun)) return false;
  var wajib = (tipe === 'prive') ? (sisi === 'debit' ? 'pribadi' : 'usaha') : (sisi === 'debit' ? 'usaha' : 'pribadi');
  return (akun.entitas || 'usaha') === wajib;
}

// ── Filter akun dropdown berdasarkan tipe transaksi ─────────
// Pinjaman     : debit=aset, kredit=kewajiban
// Bayar Pinjaman: debit=kewajiban, kredit=aset
// Masuk        : debit=aset, kredit=pendapatan/modal
// Keluar       : debit=beban, kredit=aset
// Penarikan Tunai: debit=TUNAI (dikunci, auto-select), kredit=Kas&Bank selain Tunai
// Jurnal Umum  : semua akun (tidak difilter)
function kasFilterAkunByTipe(tipe, idDebit, idKredit) {
  var selD = document.getElementById(idDebit);
  var selK = document.getElementById(idKredit);
  if (!selD || !selK) return;
  var allOpts = Array.from(selD.options);
  // Reset dulu — tampilkan semua
  allOpts.forEach(function(o) { o.style.display = ''; });
  Array.from(selK.options).forEach(function(o) { o.style.display = ''; });
  if (tipe === 'jurnal') return; // semua tampil

  var pickerD = idDebit.replace('kas-jrn-akun-','picker-').replace('kas-edit-akun-','picker-edit-') + '-list';
  var pickerK = idKredit.replace('kas-jrn-akun-','picker-').replace('kas-edit-akun-','picker-edit-') + '-list';

  // ── Kasus khusus: Penarikan Tunai — bukan filter by kelompok biasa,
  // tapi predikat khusus (sub_kelompok KAS & BANK, exclude Tunai di kredit,
  // dan Debit dikunci/otomatis ke akun TUNAI). ──
  if (tipe === 'penarikan') {
    function isKasBank(akun) {
      return akun && akunIsKas(akun);
    }
    function isTunai(akun) {
      return akunIsTunai(akun);
    }
    var tunaiId = '';
    Array.from(selD.options).forEach(function(o) {
      if (!o.value) { o.style.display = 'none'; return; } // placeholder disembunyikan — debit selalu Tunai
      var akun = _kasAkunMap[o.value];
      var show = isTunai(akun);
      o.style.display = show ? '' : 'none';
      if (show) tunaiId = o.value;
    });
    if (tunaiId) selD.value = tunaiId; // auto-select TUNAI, debit dikunci
    Array.from(selK.options).forEach(function(o) {
      if (!o.value) { o.style.display = ''; return; }
      var akun = _kasAkunMap[o.value];
      o.style.display = (isKasBank(akun) && !isTunai(akun)) ? '' : 'none';
    });
    if (selK.value) {
      var curK = _kasAkunMap[selK.value];
      if (!isKasBank(curK) || isTunai(curK)) selK.value = '';
    }
    function filterPickerPenarikan(listId, mode) {
      var list = document.getElementById(listId);
      if (!list) return;
      Array.from(list.querySelectorAll('.kas-akun-item')).forEach(function(item) {
        if (!item.dataset.val) { item.style.display = (mode === 'debit') ? 'none' : ''; return; }
        var akun = _kasAkunMap[item.dataset.val];
        var show = mode === 'debit' ? isTunai(akun) : (isKasBank(akun) && !isTunai(akun));
        item.style.display = show ? '' : 'none';
      });
    }
    filterPickerPenarikan(pickerD, 'debit');
    filterPickerPenarikan(pickerK, 'kredit');
    // Sinkron label picker (debit terkunci ke TUNAI, kredit ikut value ter-reset kalau invalid)
    kasSyncPickerLabel(pickerD.replace('-list', ''), idDebit);
    kasSyncPickerLabel(pickerK.replace('-list', ''), idKredit);
    return;
  }

  var rule = _kasAllowedKelompok(tipe);
  if (!rule) return;
  var filterD = rule.debit, filterK = rule.kredit;
  // 5 Nov 2026: form transaksi baru (bukan modal edit) juga disaring per Buku — akun buku lain hanya untuk sisi uang (lintas buku)
  var formBuku = (idDebit === 'kas-jrn-akun-debit') ? _kasBukuForm() : null;
  var bukuPicker = _kasBukuPicker(idDebit !== 'kas-jrn-akun-debit');
  var bukuTerpandu = formBuku && (tipe === 'masuk' || tipe === 'keluar' || tipe === 'pinjaman' || tipe === 'bayar_pinjaman');
  var transfer = idDebit === 'kas-jrn-akun-debit' && (tipe === 'prive' || tipe === 'modal');
  function bolehBuku(akun, sisi) {
    if (transfer) return _kasAkunBolehTransfer(akun, tipe, sisi);
    if (!_kasAkunBolehBuku(akun, bukuPicker)) return false;
    return !bukuTerpandu || !akun.peran;
  }

  function applyFilter(sel, allowed, sisi) {
    var currentVal = sel.value;
    var firstAllowed = '';
    Array.from(sel.options).forEach(function(o) {
      if (!o.value) { o.style.display = ''; return; } // placeholder selalu tampil
      var akun = _kasAkunMap[o.value];
      var show = akun && allowed.indexOf(akun.kelompok) !== -1 && bolehBuku(akun, sisi);
      o.style.display = show ? '' : 'none';
      if (show && !firstAllowed) firstAllowed = o.value;
    });
    // Kalau nilai aktif tidak allowed, reset
    if (currentVal && _kasAkunMap[currentVal] && (allowed.indexOf(_kasAkunMap[currentVal].kelompok) === -1 || !bolehBuku(_kasAkunMap[currentVal], sisi))) {
      sel.value = '';
    }
  }
  applyFilter(selD, filterD, 'debit');
  applyFilter(selK, filterK, 'kredit');

  // Update picker list juga kalau ada
  function filterPickerList(listId, allowed, sisi) {
    var list = document.getElementById(listId);
    if (!list) return;
    Array.from(list.querySelectorAll('.kas-akun-item')).forEach(function(item) {
      var id = item.dataset.id;
      var akun = _kasAkunMap[id];
      var show = !akun || (allowed.indexOf(akun.kelompok) !== -1 && bolehBuku(akun, sisi));
      item.style.display = show ? '' : 'none';
      var nm = item.querySelector('.kas-akun-nama');
      if (nm && akun && bukuTerpandu) nm.textContent = (akun.kode ? akun.kode + ' \u00b7 ' : '') + akun.nama;   // semua akun satu buku: tanpa tanda buku
    });
    // Judul kelompok (ASET, BEBAN, ...) yang seluruh akunnya tersaring ikut disembunyikan
    Array.from(list.querySelectorAll('.kas-akun-group')).forEach(function(g) {
      var n = g.nextElementSibling, ada = false;
      while (n && !n.classList.contains('kas-akun-group')) { if (n.classList.contains('kas-akun-item') && n.style.display !== 'none') ada = true; n = n.nextElementSibling; }
      g.style.display = ada ? '' : 'none';
    });
  }
  filterPickerList(pickerD, filterD, 'debit');
  filterPickerList(pickerK, filterK, 'kredit');
}

// Accent warna Debit dinamis sesuai tipe transaksi:
//   Uang Masuk  → hijau (uang nambah ke akun)
//   Uang Keluar → merah (uang keluar/beban)
//   Tipe lain (Jurnal/Pinjaman/Bayar Pinjaman) → netral, tanpa accent
// Kredit sengaja TIDAK didinamiskan — tetap kuning statis di semua tipe (via CSS).
function _kasSetDebitAccent(lblId, pickerId, tipe) {
  var lbl = document.getElementById(lblId);
  var pk  = document.getElementById(pickerId);
  [lbl, pk].forEach(function(el) {
    if (!el) return;
    el.classList.remove('kas-debit-masuk', 'kas-debit-keluar');
    if (tipe === 'masuk')       el.classList.add('kas-debit-masuk');
    else if (tipe === 'keluar') el.classList.add('kas-debit-keluar');
  });
}

function kasOnTipeChange() {
  const tipe = document.getElementById('kas-jrn-tipe').value;
  _kasSplitRows = []; // ganti tipe → reset patungan, gak relevan lagi
  kasSplitRenderRows();
  var extraEl = document.getElementById('kas-pinjaman-extra');
  if (extraEl) extraEl.style.display = (tipe === 'pinjaman') ? 'block' : 'none';
  if (tipe === 'pinjaman') kasPjmAutoJatuhTempo('kas-pjm');
  const lblD = document.getElementById('kas-lbl-debit');
  const lblK = document.getElementById('kas-lbl-kredit');
  if (tipe === 'masuk')           { lblD.textContent = 'Masuk ke Akun (Debit)';   lblK.textContent = 'Sumber Dana (Kredit)'; }
  else if (tipe === 'keluar')     { lblD.textContent = 'Beban / Tujuan (Debit)';  lblK.textContent = 'Keluar dari Akun (Kredit)'; }
  else if (tipe === 'pinjaman')   { lblD.textContent = 'Kas Tujuan (Debit)';      lblK.textContent = 'Akun Pinjaman (Kredit)'; }
  else if (tipe === 'bayar_pinjaman') { lblD.textContent = 'Akun Pinjaman (Debit)'; lblK.textContent = 'Bayar dari Akun (Kredit)'; }
  else if (tipe === 'penarikan')  { lblD.textContent = 'Ke Tunai (Debit)';        lblK.textContent = 'Sumber Penarikan (Kredit)'; }
  else if (tipe === 'prive')      { lblD.textContent = 'Masuk ke Kas Pribadi';    lblK.textContent = 'Diambil dari Kas Usaha'; }
  else if (tipe === 'modal')      { lblD.textContent = 'Masuk ke Kas Usaha';      lblK.textContent = 'Dari Kas Pribadi'; }
  else { lblD.textContent = 'Akun Debit'; lblK.textContent = 'Akun Kredit'; }
  _kasSetDebitAccent('kas-lbl-debit', 'picker-debit', tipe);
  // Pemilih Buku hanya untuk tipe terpandu (masuk/keluar/pinjaman/bayar pinjaman); Jurnal Umum & Penarikan Tunai tetap bebas
  var _bf = document.getElementById('kas-jrn-buku-field');
  if (_bf) _bf.style.display = (tipe === 'masuk' || tipe === 'keluar' || tipe === 'pinjaman' || tipe === 'bayar_pinjaman') ? '' : 'none';
  _kasBukuFormPaint();
  kasFilterAkunByTipe(tipe, 'kas-jrn-akun-debit', 'kas-jrn-akun-kredit');
  kasHitungJurnal();
}

// ── TENOR CICILAN ─────────────────────────────────────────────────────────────
//   Angsuran ke-i (i=0..N-1) jatuh tanggal yang sama tiap bulan: 25 Des → 25 Jan → 25 Feb.
//   Tiap angsuran = satu pasang jurnal (beban debit, kewajiban kredit) senilai nominal/N; sisa pembagian masuk angsuran terakhir.
var _kasTenor = 1;
function kasTenorAktif() {
  var w = document.getElementById('kas-tenor-wrap');
  return (w && w.style.display !== 'none') ? (_kasTenor || 1) : 1;
}
function kasTenorTgl(tglStr, i) {      // tanggal angsuran ke-i (i mulai 0), hari tetap, dibatasi akhir bulan
  var p = String(tglStr).split('-');
  var y = +p[0], m = +p[1] - 1 + i, d = +p[2];
  var ym = new Date(y, m, 1);
  var dim = new Date(ym.getFullYear(), ym.getMonth() + 1, 0).getDate();
  var dt = new Date(ym.getFullYear(), ym.getMonth(), Math.min(d, dim));
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
}
function kasTenorRefresh() {
  var wrap = document.getElementById('kas-tenor-wrap');
  if (!wrap) return;
  var tipe = (document.getElementById('kas-jrn-tipe') || {}).value || window._kasTipeAktif || '';
  var akunK = _kasAkunMap[(document.getElementById('kas-jrn-akun-kredit') || {}).value];
  var bisa = tipe === 'keluar' && akunK && akunK.kelompok === 'kewajiban' && parseInt(akunK.jatuh_tempo_tgl, 10) > 0;
  wrap.style.display = bisa ? '' : 'none';
  if (!bisa) { _kasTenor = 1; return; }
  var chips = document.getElementById('kas-tenor-chips');
  if (chips && !chips.dataset.ok) {
    chips.dataset.ok = '1';
    chips.innerHTML = [1, 3, 6, 12].map(function(n) {
      return '<button type="button" class="btn btn-sm kas-tenor-chip" data-n="' + n + '" onclick="kasTenorSet(' + n + ')">' + n + 'x</button>';
    }).join('');
  }
  kasTenorSet(_kasTenor);
}
function kasTenorSet(n) {
  _kasTenor = Math.max(1, parseInt(n, 10) || 1);
  document.querySelectorAll('.kas-tenor-chip').forEach(function(b) {
    var on = parseInt(b.dataset.n, 10) === _kasTenor;
    b.classList.toggle('btn-primary', on);
  });
  var nomEl = document.getElementById('kas-jrn-nominal');
  var nominal = nomEl ? parseInt(nomEl.value, 10) || 0 : 0;
  var tgl = (document.getElementById('kas-jrn-tgl') || {}).value;
  var info = document.getElementById('kas-tenor-info');
  if (!info) return;
  if (_kasTenor === 1) { info.textContent = 'Sekali bayar (tanpa cicilan)'; return; }
  if (!nominal || !tgl) { info.textContent = 'Isi nominal dan tanggal dulu'; return; }
  var per = Math.floor(nominal / _kasTenor);
  var daftar = [];
  for (var i = 0; i < _kasTenor; i++) {
    var t = new Date(kasTenorTgl(tgl, i) + 'T00:00:00');
    daftar.push(t.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }));
  }
  info.textContent = _kasTenor + ' cicilan · ' + fmtRpFull(per) + ' per angsuran · tanggal ' + daftar.join(', ');
}

function kasHitungJurnal() {
  // nominal dari hidden field (BRImo flow simpan di sini)
  var nomEl = document.getElementById('kas-jrn-nominal');
  const nominal = nomEl ? parseInt(nomEl.value, 10) || 0 : 0;
  const akunDId = document.getElementById('kas-jrn-akun-debit').value;
  const akunKId = document.getElementById('kas-jrn-akun-kredit').value;
  const akunD   = _kasAkunMap[akunDId];
  const akunK   = _kasAkunMap[akunKId];
  const preview = document.getElementById('kas-preview-entry');
  kasSplitEvaluate();
  kasHutangRefresh();
  kasTenorRefresh();
  if (!preview) return;
  if (!nominal || !akunD || !akunK) { preview.style.display = 'none'; return; }
  const fmtRp = v => fmtRpFull(v);
  document.getElementById('kas-preview-text').innerHTML =
    `<b>Debit</b>  : ${akunD.kode ? akunD.kode+' ' : ''}${akunD.nama} &nbsp; ${fmtRp(nominal)}<br>` +
    `<b>Kredit</b> : ${akunK.kode ? akunK.kode+' ' : ''}${akunK.nama} &nbsp; ${fmtRp(nominal)}`;
  preview.style.display = 'block';
}

// ── HUTANG BARANG di form Transaksi (20 Des 2026) ──────────────
// Akun Debit bersaklar "Hutang Barang" (Kelola Akun → Jenis) + tipe Uang Keluar → panel hutang barang aktif per supplier. Pilih supplier →
// bon belum lunas (tertua dulu); nominal transaksi dialokasikan ke bon yang dicentang, sama persis dengan form Bayar Utang
// (hsAlokasiBayar / hsCatatBayarKas di hutang-supplier.js). Tanpa pilihan supplier = jurnal biasa (sisa bon tidak berkurang).
function _kasHutangBaru() { return { siap: false, memuat: false, galat: '', grup: [], supId: '', pilih: {} }; }
var _kasHutang = _kasHutangBaru();
function kasHutangRefresh() {
  var wrap = document.getElementById('kas-hutang-wrap');
  if (!wrap) return;
  var tipe = (document.getElementById('kas-jrn-tipe') || {}).value || window._kasTipeAktif || '';
  var akunD = _kasAkunMap[document.getElementById('kas-jrn-akun-debit').value];
  var aktif = tipe === 'keluar' && !window.ZENOT_PRIBADI && !!akunD && (akunFlag(akunD, 'hutang_barang') || !!_kasJenisHutangBon(akunD)) && typeof hsMuatHutangAktif === 'function';
  wrap.style.display = aktif ? '' : 'none';
  if (!aktif) return;
  var st = _kasHutang;
  if (st.siap) { kasHutangRender(); return; }
  if (st.memuat) return;
  st.memuat = true;
  document.getElementById('kas-hutang-body').innerHTML = '<div style="font-size:12px;color:var(--ink3)">Memuat hutang barang…</div>';
  hsMuatHutangAktif()
    .then(function(grup) { st.grup = grup; })
    .catch(function(e) { st.grup = []; st.galat = e.message || String(e); })
    .then(function() { st.memuat = false; st.siap = true; if (_kasHutang === st) kasHutangRender(); });
}
// Jenis hutang bon dari akun debit: 'ds' (Hutang Dropship) | 'po' (Hutang P.O) | null.
// Otomatis dari nama akun kewajiban (mis. "Hutang Dropship", "HUTANG PO"). Tidak perlu centang apa pun.
function _kasJenisHutangBon(akun) {
  if (!akun) return null;
  var n = String(akun.nama || '').toLowerCase().replace(/\s+/g, ' ').trim();
  if (!/hutang/.test(n)) return null;
  if (/dropship/.test(n)) return 'ds';
  if (/\bp\.?o\b/.test(n)) return 'po';
  return null;
}
// Hutang Dropship / Hutang P.O: bon disaring sesuai jenis akun debit. Akun Hutang Barang biasa = semua bon.
function _kasHutangGrupAktif() {
  var st = _kasHutang;
  var el = document.getElementById('kas-jrn-akun-debit');
  var akunD = el ? _kasAkunMap[el.value] : null;
  var mode = _kasJenisHutangBon(akunD) || 'semua';
  if (mode === 'semua') return st.grup;
  return st.grup.map(function(g) {
    var bons = g.bons.filter(function(x) { var ds = _hsBonIsOtomatis(x.bon); return mode === 'ds' ? ds : !ds; });
    var totalSisa = bons.reduce(function(t, x) { return t + (x.sisa || 0); }, 0);
    return Object.assign({}, g, { bons: bons, totalSisa: totalSisa });
  }).filter(function(g) { return g.bons.length > 0; });
}
function _kasHutangGrupDipilih() {
  var st = _kasHutang;
  return _kasHutangGrupAktif().find(function(g) { return String(g.supplier.id) === String(st.supId); }) || null;
}
function kasHutangPilihSup(v) {
  var st = _kasHutang;
  st.supId = v;
  st.pilih = {};
  var g = _kasHutangGrupDipilih();
  if (g) g.bons.forEach(function(x) { st.pilih[x.bon.id] = true; });
  kasHutangRender();
}
function kasHutangToggleBon(id, on) {
  _kasHutang.pilih[id] = !!on;
  kasHutangRender();
}
function kasHutangRender() {
  var body = document.getElementById('kas-hutang-body');
  if (!body) return;
  var st = _kasHutang;
  var kecil = 'font-size:12px;color:var(--ink3);margin-top:6px';
  if (st.galat) { body.innerHTML = '<div style="' + kecil + '">Gagal memuat hutang barang: ' + _kasAkEsc(st.galat) + '. Transaksi tetap bisa disimpan sebagai jurnal biasa.</div>'; return; }
  var grupA = _kasHutangGrupAktif();
  if (!grupA.length) { body.innerHTML = '<div style="' + kecil + '">Tidak ada hutang barang aktif. Transaksi ini disimpan sebagai jurnal biasa.</div>'; return; }
  var nominal = parseInt((document.getElementById('kas-jrn-nominal') || {}).value, 10) || 0;
  var g = _kasHutangGrupDipilih();
  var html = '<select class="kas-brimo-input" onchange="kasHutangPilihSup(this.value)"><option value="">— Tidak ditautkan ke bon —</option>' +
    grupA.map(function(x) {
      return '<option value="' + x.supplier.id + '"' + (g && g.supplier.id === x.supplier.id ? ' selected' : '') + '>' + _kasAkEsc(x.supplier.nama) + ' — sisa ' + fmtRpFull(x.totalSisa) + ' (' + x.bons.length + ' bon)</option>';
    }).join('') + '</select>';
  if (!g) {
    html += '<div style="' + kecil + '">Pilih supplier supaya pembayaran ini mengurangi sisa bon. Tanpa pilihan, ini hanya jurnal biasa.</div>';
  } else {
    html += '<div style="margin-top:6px">' + g.bons.map(function(x) {
      var b = x.bon;
      return '<label style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--ink4);font-size:13px;cursor:pointer">' +
        '<input type="checkbox"' + (st.pilih[b.id] ? ' checked' : '') + ' onchange="kasHutangToggleBon(' + b.id + ',this.checked)">' +
        '<span style="flex:1;min-width:0">' + _kasTglPendek(b.tanggal) + ' · ' + _kasAkEsc(b.no_nota || 'tanpa nomor') + (b.dari_po ? ' · PO' : '') +
        (x.bayar > 0 ? '<small style="display:block;color:var(--ink3)">sudah dibayar ' + fmtRpFull(x.bayar) + '</small>' : '') + '</span>' +
        '<b>' + fmtRpFull(x.sisa) + '</b></label>';
    }).join('') + '</div>';
    var terpilih = g.bons.filter(function(x) { return st.pilih[x.bon.id]; });
    if (!terpilih.length) {
      html += '<div style="' + kecil + '">Centang minimal satu bon, atau pilih "Tidak ditautkan".</div>';
    } else if (nominal > 0) {
      var al = hsAlokasiBayar(terpilih.map(function(x) { return { id: x.bon.id, sisa: x.sisa }; }), nominal);
      html += '<div style="' + kecil + '">' + al.bagian.map(function(a) {
        var x = terpilih.find(function(t) { return t.bon.id === a.id; });
        return _kasAkEsc(x.bon.no_nota || _kasTglPendek(x.bon.tanggal)) + ': ' + fmtRpFull(a.bagian) + (a.bagian >= a.sisa ? ' (lunas)' : ' (sisa ' + fmtRpFull(a.sisa - a.bagian) + ')');
      }).join('<br>') + '</div>';
      if (al.sisaNominal > 0) html += '<div style="font-size:12px;color:var(--warn);margin-top:4px">Nominal melebihi sisa bon terpilih: ' + fmtRpFull(al.sisaNominal) + ' tidak ditautkan ke bon.</div>';
    }
  }
  body.innerHTML = html;
}
// Dibaca kasSimpanJurnal. null = panel tidak aktif; {adaHutang, sup:null} = aktif tapi tidak menautkan; {sup, items} = menautkan.
function kasHutangTautan() {
  var wrap = document.getElementById('kas-hutang-wrap');
  var st = _kasHutang;
  if (!wrap || wrap.style.display === 'none' || !st.siap || st.galat) return null;
  var g = _kasHutangGrupDipilih();
  if (!g) return { adaHutang: _kasHutangGrupAktif().length > 0, sup: null, items: [] };
  return { adaHutang: true, sup: g.supplier, items: g.bons.filter(function(x) { return st.pilih[x.bon.id]; }) };
}

// ── DATA HUTANG BARANG di baris jurnal (20 Des 2026) ──────────────
// Jurnal yang membayar bon supplier tertaut lewat hutang_pembayaran.jurnal_id. Muncul sebagai baris kecil di bawah keterangan
// (Jurnal Harian, Arus Kas, rincian saldo akun): supplier · nomor PO/nota · sisa bon sesudah pembayaran itu. Edit nominal/akun kredit/
// tanggal jurnal tertaut dikunci; hapus jurnal tertaut ikut membatalkan pembayaran bonnya (hsBatalkanBayarBon).
let _kasHutangInfo = {};   // jurnal.id → [{supplier, noNota, dariPo, bonTanggal, bagian, sisa}]
async function kasMuatInfoHutang() {
  try { _kasHutangInfo = typeof hsInfoBayarPerJurnal === 'function' ? await hsInfoBayarPerJurnal() : {}; }
  catch (e) { _kasHutangInfo = {}; }   // kolom jurnal_id belum ada / tabel tidak terbaca → tampilan polos seperti biasa
}
function _kasHutangTag(r) {
  const info = _kasHutangInfo[r.id];
  if (!info || !info.length) return '';
  return info.map(x => '<small style="display:block;font-size:11px;font-weight:600;color:var(--ink3);white-space:normal">' +
    _kasAkEsc(x.supplier) + ' · ' + _kasAkEsc(x.noNota || _kasTglPendek(x.bonTanggal)) + (x.dariPo ? ' · PO' : '') +
    (info.length > 1 ? ' · bayar ' + fmtRpFull(x.bagian) : '') + ' · ' +
    (x.sisa > 0 ? '<span style="color:var(--warn)">sisa ' + fmtRpFull(x.sisa) + '</span>' : '<span style="color:var(--ok)">lunas ✓</span>') +
    '</small>').join('');
}

// ── Validasi kelompok akun sesuai tipe transaksi — jaring pengaman ──
// Dipanggil pas SIMPAN (Tambah & Edit), bukan cuma ngandelin filter di
// picker. Kalau ada state ganjil (misal tipe kepencet ulang tapi akun
// lama masih ke-carry), ini yang nolak sebelum data salah masuk DB.
function _kasValidasiKelompokAkun(tipe, akunD, akunK) {
  if (!akunD || !akunK) return null; // biar validasi required-check yg mendahului
  if (tipe === 'penarikan') {
    var isTunaiD  = akunIsTunai(akunD);
    var isKasBankK = akunIsKas(akunK)
      && !akunIsTunai(akunK);
    if (!isTunaiD)   return 'Penarikan Tunai: akun Debit harus akun uang tunai.';
    if (!isKasBankK) return 'Penarikan Tunai: akun Kredit harus Kas & Bank (selain Tunai).';
    return null;
  }
  var rule = _kasAllowedKelompok(tipe);
  if (!rule) return null; // Jurnal Umum — semua kombinasi boleh
  if (rule.debit.indexOf(akunD.kelompok) === -1) return 'Kelompok akun Debit tidak sesuai untuk tipe transaksi ini.';
  if (rule.kredit.indexOf(akunK.kelompok) === -1) return 'Kelompok akun Kredit tidak sesuai untuk tipe transaksi ini.';
  if (tipe === 'prive' || tipe === 'modal') {
    var nm = tipe === 'prive' ? 'Ambil Prive' : 'Setor Modal';
    var ke = tipe === 'prive' ? 'Kas Pribadi' : 'Kas Usaha', dari = tipe === 'prive' ? 'Kas Usaha' : 'Kas Pribadi';
    if (!_kasAkunBolehTransfer(akunD, tipe, 'debit'))  return nm + ': akun Debit harus ' + ke + ' (Kas & Bank).';
    if (!_kasAkunBolehTransfer(akunK, tipe, 'kredit')) return nm + ': akun Kredit harus ' + dari + ' (Kas & Bank).';
  }
  return null;
}

async function kasSimpanJurnal() {
  // Baca dari sheet detail (BRImo) — nominal dari hidden input
  var nomEl = document.getElementById('kas-jrn-nominal');
  const nominal = nomEl ? parseInt(nomEl.value, 10) || 0 : 0;
  const akunDId = document.getElementById('kas-jrn-akun-debit').value;
  const akunKId = document.getElementById('kas-jrn-akun-kredit').value;
  const tgl     = document.getElementById('kas-jrn-tgl').value;
  const tipe    = document.getElementById('kas-jrn-tipe').value;
  if (!tgl)             { alert('Tanggal wajib diisi!'); return; }
  if (!nominal)         { alert('Nominal wajib diisi!'); return; }
  if (!akunDId)         { alert('Akun Debit wajib dipilih!'); return; }
  if (!akunKId)         { alert('Akun Kredit wajib dipilih!'); return; }
  if (akunDId===akunKId){ alert('Akun Debit dan Kredit tidak boleh sama!'); return; }
  const _vErr = _kasValidasiKelompokAkun(tipe, _kasAkunMap[akunDId], _kasAkunMap[akunKId]);
  if (_vErr) { alert(_vErr); return; }

  // ── PATUNGAN: kalau ada split row aktif, pecah jadi beberapa baris kredit ──
  const splitActive = tipe === 'keluar' && _kasSplitRows.length > 0;
  let kreditRows = [{ akun_kredit_id: akunKId, nominal: nominal }];
  if (splitActive) {
    for (const r of _kasSplitRows) {
      if (!r.akunId)        { alert('Pilih akun buat semua baris patungan!'); return; }
      if (!r.nominal || r.nominal <= 0) { alert('Isi nominal buat semua baris patungan!'); return; }
    }
    const splitTotal    = _kasSplitRows.reduce((s,r) => s + r.nominal, 0);
    const primaryPortion = nominal - splitTotal;
    const primaryInfo   = _kasSplitPrimaryInfo();
    if (primaryPortion <= 0) { alert('Total patungan sudah menutupi/melebihi nominal transaksi — cek lagi nominal per akun.'); return; }
    if (primaryPortion > Math.max(0, primaryInfo.primarySaldo) + 1) {
      alert('Alokasi akun utama (' + fmtRpFull(primaryPortion) + ') melebihi saldo akun tersebut (' + fmtRpFull(Math.max(0, primaryInfo.primarySaldo)) + ').');
      return;
    }
    kreditRows = [{ akun_kredit_id: akunKId, nominal: primaryPortion }];
    _kasSplitRows.forEach(r => kreditRows.push({ akun_kredit_id: r.akunId, nominal: r.nominal }));
  }

  // ── CICILAN (tenor): pecah jadi N angsuran, tiap angsuran = satu baris jurnal di tanggal sendiri ──
  const tenorN = tipe === 'keluar' ? kasTenorAktif() : 1;
  if (tenorN > 1) {
    if (splitActive) { alert('Cicilan tidak bisa digabung dengan patungan. Pilih tenor 1x atau hapus patungan.'); return; }
    const _t = kasHutangTautan();
    if (_t && (_t.sup || _t.adaHutang)) { alert('Cicilan tidak bisa ditautkan ke bon hutang barang. Pilih tenor 1x.'); return; }
    kreditRows = [];
    let sisaNom = nominal;
    for (let i = 0; i < tenorN; i++) {
      const per = (i === tenorN - 1) ? sisaNom : Math.floor(nominal / tenorN);
      sisaNom -= per;
      kreditRows.push({ akun_kredit_id: akunKId, nominal: per, tanggal: kasTenorTgl(tgl, i),
        ket: (ket0 => (ket0 ? ket0 + ' · ' : '') + 'cicilan ' + (i + 1) + '/' + tenorN)((document.getElementById('kas-jrn-ket').value || '').trim()) });
    }
  }

  // ── HUTANG BARANG: tautkan pembayaran ke bon supplier (lihat blok "HUTANG BARANG") ──
  const tautan = tipe === 'keluar' ? kasHutangTautan() : null;
  let tautBon = null;   // {sup, bonIds, alokasi, items} kalau pembayaran ini ditautkan ke bon
  if (tautan && tautan.sup) {
    if (!tautan.items.length) { alert('Centang minimal satu bon, atau pilih "Tidak ditautkan ke bon".'); return; }
    const al = hsAlokasiBayar(tautan.items.map(x => ({ id: x.bon.id, sisa: x.sisa })), nominal);
    if (al.sisaNominal > 0 && !(await zConfirm('Nominal (' + fmtRpFull(nominal) + ') lebih besar dari sisa bon terpilih (' + fmtRpFull(nominal - al.sisaNominal) + '). Kelebihan ' + fmtRpFull(al.sisaNominal) + ' tidak ditautkan ke bon. Lanjut simpan?', { title: 'Nominal melebihi hutang', type: 'warn', ok: 'Lanjut simpan' }))) return;
    tautBon = { sup: tautan.sup, bonIds: tautan.items.map(x => x.bon.id), alokasi: al.bagian, items: tautan.items };
  } else if (tautan && tautan.adaHutang) {
    if (!(await zConfirm('Akun ini untuk bayar hutang barang, tapi belum ada bon yang ditautkan. Sisa hutang barang TIDAK akan berkurang. Simpan sebagai jurnal biasa?', { title: 'Tidak ditautkan ke bon', type: 'warn', ok: 'Simpan jurnal biasa' }))) return;
  }
  let refOto = null;   // satu bon saja yang terbayar → nomornya jadi Ref
  if (tautBon && tautBon.alokasi.length === 1) { const x = tautBon.items.find(i => i.bon.id === tautBon.alokasi[0].id); refOto = (x && x.bon.no_nota) || null; }

  const tipeDb = (tipe === 'prive' || tipe === 'modal') ? 'jurnal' : tipe;   // Ambil Prive / Setor Modal = jurnal biasa (tipe baru tidak ditulis ke DB)
  const ket = (document.getElementById('kas-jrn-ket').value||'').trim() || (tipe === 'prive' ? 'Ambil Prive' : tipe === 'modal' ? 'Setor Modal' : tautBon ? 'Bayar hutang barang ' + tautBon.sup.nama : '');
  const ref = (document.getElementById('kas-jrn-ref').value||'').trim() || refOto;

  try {
    // Tiap baris kredit disimpen jadi 1 row `jurnal` sendiri (double-entry
    // balanced per baris) — akun Debit & keterangan/referensi sama persis
    // di semua baris, cuma akun Kredit & nominal yang beda kalau patungan.
    const jurnalBaru = [];   // id jurnal yang baru ditulis, untuk dibatalkan kalau penautan bon gagal
    for (const kr of kreditRows) {
      const hasil = await dbInsert('jurnal', {
        tanggal:        kr.tanggal || tgl,
        keterangan:     kr.ket || ket,
        referensi:      ref,
        tipe:           tipeDb,
        akun_debit_id:  akunDId,
        akun_kredit_id: kr.akun_kredit_id,
        nominal:        kr.nominal,
        debit:          kr.nominal,
        kredit:         kr.nominal,
      });
      kr.jurnal_id = hasil[0].id;   // pasangan baris bon di hutang_pembayaran.jurnal_id
      jurnalBaru.push(hasil[0].id);
    }
    if (tautBon) {
      try { await hsCatatBayarKas(tautBon.bonIds, kreditRows, tgl, ket || null); }
      catch (e2) {
        for (const jid of jurnalBaru) { try { await dbDelete('jurnal', jid); } catch (e3) {} }
        throw new Error('Pembayaran bon gagal, jurnal dibatalkan: ' + e2.message);
      }
    }

    // Jika pinjaman → insert juga ke tabel hutang (nominal penuh, patungan
    // gak berlaku buat tipe ini)
    if (tipe === 'pinjaman') {
      const kreditur = (document.getElementById('kas-pjm-kreditur').value||'').trim();
      if (kreditur) {
        const bunga   = parseFloat(document.getElementById('kas-pjm-bunga').value)  || 0;
        const tenor   = parseInt(document.getElementById('kas-pjm-tenor').value)    || null;
        const cicilan = (function(){
          var el = document.getElementById('kas-pjm-cicilan');
          if (!el) return 0;
          var raw = el.value.replace(/[^0-9]/g,'');
          return parseInt(raw,10) || 0;
        })();
        const jatuhTempo = document.getElementById('kas-pjm-jatuh-tempo').value || null;
        const frekuensiPjm = document.getElementById('kas-pjm-frekuensi').value || 'bulanan';
        // [23 Sep 2026] Fix: cicilan_per_bulan dulu selalu disamain sama cicilan_nominal mentah,
        // gak dibagi 12 kalau frekuensi Tahunan — bikin Fix Cost/Kewajiban kehitung 12x lipat.
        const cicilanPerBulan = frekuensiPjm === 'tahunan' ? Math.round(cicilan / 12) : cicilan;
        const hutangData = {
          kreditur:          kreditur,
          jenis:             'lainnya',
          pokok:             nominal,
          bunga:             bunga,
          tenor:             tenor,
          frekuensi:         frekuensiPjm,
          cicilan_per_bulan: cicilanPerBulan,
          cicilan_nominal:   cicilan,
          tgl_mulai:         tgl,
          jatuh_tempo:       jatuhTempo,
          tgl_cicilan:       parseInt(document.getElementById('kas-pjm-tgl-cicilan').value) || null,
          bln_cicilan:       parseInt(document.getElementById('kas-pjm-bln-cicilan').value) || null,
          keterangan:        ket || null,
          akun_kwj_id:       akunKId || null,
          akun_aset_id:      akunDId || null,
        };
        await dbInsert('hutang', hutangData);
      }
    }

    _kasSplitRows = [];
    kasBrimoClose();
    loadKasJurnal();
    if (tautBon) {   // sisa bon di halaman Hutang Barang ikut segar
      if (typeof loadHutangSupplier === 'function') loadHutangSupplier();
      if (typeof _hsToast === 'function') _hsToast('✓ Tercatat di jurnal & mengurangi hutang barang ' + tautBon.sup.nama);
    }
  } catch(e) { alert('Gagal simpan: ' + e.message); }
}

// ── MODAL EDIT (gunakan field kas-edit-*) ──────────────────
function kasOnEditTipeChange() {
  const tipe = document.getElementById('kas-edit-tipe').value;
  _kasEditRincianRender();
  var extraEl = document.getElementById('kas-edit-pinjaman-extra');
  if (extraEl) extraEl.style.display = (tipe === 'pinjaman') ? 'block' : 'none';
  const lblD = document.getElementById('kas-edit-lbl-debit');
  const lblK = document.getElementById('kas-edit-lbl-kredit');
  if (!lblD || !lblK) return;
  if (tipe === 'masuk')           { lblD.textContent = 'Masuk ke Akun (Debit)';   lblK.textContent = 'Sumber Dana (Kredit)'; }
  else if (tipe === 'keluar')     { lblD.textContent = 'Beban / Tujuan (Debit)';  lblK.textContent = 'Keluar dari Akun (Kredit)'; }
  else if (tipe === 'pinjaman')   { lblD.textContent = 'Kas Tujuan (Debit)';      lblK.textContent = 'Akun Pinjaman (Kredit)'; }
  else if (tipe === 'bayar_pinjaman') { lblD.textContent = 'Akun Pinjaman (Debit)'; lblK.textContent = 'Bayar dari Akun (Kredit)'; }
  else if (tipe === 'penarikan')  { lblD.textContent = 'Ke Tunai (Debit)';        lblK.textContent = 'Sumber Penarikan (Kredit)'; }
  else { lblD.textContent = 'Akun Debit'; lblK.textContent = 'Akun Kredit'; }
  _kasSetDebitAccent('kas-edit-lbl-debit', 'picker-edit-debit', tipe);
  kasFilterAkunByTipe(tipe, 'kas-edit-akun-debit', 'kas-edit-akun-kredit');
  kasHitungEditJurnal();
}

function kasHitungEditJurnal() {
  _kasEditRincianRender();   // rincian Bayar Tagihan (laptop) ikut nominal yang diketik
  const nominal = idrVal('kas-edit-nominal');
  const akunDId = document.getElementById('kas-edit-akun-debit').value;
  const akunKId = document.getElementById('kas-edit-akun-kredit').value;
  const akunD   = _kasAkunMap[akunDId];
  const akunK   = _kasAkunMap[akunKId];
  const preview = document.getElementById('kas-edit-preview');
  if (!preview) return;
  if (!nominal || !akunD || !akunK) { preview.style.display = 'none'; return; }
  const fmtRp = v => fmtRpFull(v);
  document.getElementById('kas-edit-preview-text').innerHTML =
    `<b>Debit</b>  : ${akunD.kode ? akunD.kode+' ' : ''}${akunD.nama} &nbsp; ${fmtRp(nominal)}<br>` +
    `<b>Kredit</b> : ${akunK.kode ? akunK.kode+' ' : ''}${akunK.nama} &nbsp; ${fmtRp(nominal)}`;
  preview.style.display = 'block';
}

async function kasUpdateJurnal() {
  const id      = document.getElementById('kas-edit-id').value;
  const nominal = idrVal('kas-edit-nominal');
  const akunDId = document.getElementById('kas-edit-akun-debit').value;
  const akunKId = document.getElementById('kas-edit-akun-kredit').value;
  const tgl     = document.getElementById('kas-edit-tgl').value;
  if (!tgl)             { alert('Tanggal wajib diisi!'); return; }
  if (!nominal)         { alert('Nominal wajib diisi!'); return; }
  if (!akunDId)         { alert('Akun Debit wajib dipilih!'); return; }
  if (!akunKId)         { alert('Akun Kredit wajib dipilih!'); return; }
  if (akunDId===akunKId){ alert('Akun Debit dan Kredit tidak boleh sama!'); return; }
  const _rSplit = id ? (_kasJurnalRaw || []).find(x => String(x.id) === String(id)) : null;
  const _split  = !!(window.ZENOT_PRIBADI && _rSplit && _rSplit.grup_id);   // akun terkunci → aturan kelompok per tipe tidak berlaku (kredit = Ekuitas Pribadi)
  const _vErr = _split ? null : _kasValidasiKelompokAkun(document.getElementById('kas-edit-tipe').value, _kasAkunMap[akunDId], _kasAkunMap[akunKId]);
  if (_vErr) { alert(_vErr); return; }
  // Jurnal yang membayar bon supplier: nominal, akun kredit, dan tanggal terhubung ke baris pembayaran bon → tidak boleh diubah dari sini
  // (bon & kas jadi tidak sinkron). Keterangan, referensi, dan akun debit tetap bebas diubah.
  const _rTaut = id ? (_kasJurnalRaw || []).find(x => String(x.id) === String(id)) : null;
  if (_rTaut && (_kasHutangInfo[_rTaut.id] || []).length &&
      (Number(_rTaut.nominal) !== Number(nominal) || String(_rTaut.akun_kredit_id) !== String(akunKId) || String(_rTaut.tanggal).split('T')[0] !== tgl)) {
    alert('Jurnal ini membayar hutang barang ' + _kasHutangInfo[_rTaut.id].map(x => x.supplier).join(', ') + '. Nominal, akun kredit, dan tanggal terhubung ke bon, jadi tidak bisa diubah di sini.\n\nKalau salah catat: hapus transaksi ini (pembayaran bonnya ikut dibatalkan), lalu catat ulang.');
    return;
  }
  const data = {
    tanggal:        tgl,
    keterangan:     document.getElementById('kas-edit-ket').value.trim(),
    referensi:      document.getElementById('kas-edit-ref').value.trim() || null,
    tipe:           document.getElementById('kas-edit-tipe').value,
    akun_debit_id:  akunDId,
    akun_kredit_id: akunKId,
    nominal:        nominal,
    debit:          nominal,
    kredit:         nominal,
  };
  try {
    if (_split) {
      // tanpa kolom akun/tipe: trigger DB (jurnal_sinkron_grup) yang menyamakan baris pasangan di buku Usaha
      await dbUpdate('jurnal', id, { tanggal: data.tanggal, keterangan: data.keterangan, referensi: data.referensi, nominal: nominal, debit: nominal, kredit: nominal });
    } else if (id) { await dbUpdate('jurnal', id, data); } else { await dbInsert('jurnal', data); }

    // Jika pinjaman baru (bukan edit) → insert juga ke tabel hutang
    if (!id && data.tipe === 'pinjaman') {
      const kreditur = (document.getElementById('kas-edit-pjm-kreditur').value||'').trim();
      if (kreditur) {
        const bunga   = parseFloat(document.getElementById('kas-edit-pjm-bunga').value)  || 0;
        const tenor   = parseInt(document.getElementById('kas-edit-pjm-tenor').value)    || null;
        const cicilan = (function(){
          var el = document.getElementById('kas-edit-pjm-cicilan');
          if (!el) return 0;
          var raw = (el.value||'').replace(/[^0-9]/g,'');
          return parseInt(raw,10) || 0;
        })();
        const jatuhTempo = document.getElementById('kas-edit-pjm-jatuh-tempo').value || null;
        const frekuensiPjmEdit = document.getElementById('kas-edit-pjm-frekuensi').value || 'bulanan';
        const cicilanPerBulanEdit = frekuensiPjmEdit === 'tahunan' ? Math.round(cicilan / 12) : cicilan;
        await dbInsert('hutang', {
          kreditur:          kreditur,
          jenis:             'lainnya',
          pokok:             nominal,
          bunga:             bunga,
          tenor:             tenor,
          frekuensi:         frekuensiPjmEdit,
          cicilan_per_bulan: cicilanPerBulanEdit,
          cicilan_nominal:   cicilan,
          tgl_mulai:         tgl,
          jatuh_tempo:       jatuhTempo,
          tgl_cicilan:       parseInt(document.getElementById('kas-edit-pjm-tgl-cicilan').value) || null,
          bln_cicilan:       parseInt(document.getElementById('kas-edit-pjm-bln-cicilan').value) || null,
          keterangan:        data.keterangan || null,
          akun_kwj_id:       akunKId || null,
          akun_aset_id:      akunDId || null,
        });
      }
    }

    hideModal('modal-kas-transaksi');
    loadKasJurnal();
  } catch(e) { alert('Gagal simpan: ' + e.message); }
}

// ─── LOAD JURNAL ─────────────────────────────────────────────
async function loadKasJurnal() {
  document.getElementById('kas-jurnal-tbody').innerHTML = `<tr><td colspan="9" style="color:var(--ink3);font-style:italic">Memuat...</td></tr>`;
  try {
    // Galeri logo ikut dimuat di sini (bukan hanya di tab Kelola Akun): chip akun di tabel memakai logo, dan Jurnal adalah tab yang pertama dibuka
    const [jurnal, akun] = await Promise.all([
      dbGet('jurnal', '&order=tanggal.desc,created_at.desc'),
      dbGetAkun('&order=kode.asc'),
      kasLogoMuat(),
      kasMuatInfoHutang(),   // baris kecil data bon di jurnal yang membayar hutang barang
    ]);
    _kasAkunMap = {};
    (akun || []).forEach(a => { _kasAkunMap[a.id] = a; });
    _kasRegVirt();
    _kasJurnalRaw = jurnal || [];
    _kasBukuSync();
    kasPopulateAkunDropdown(akun || []);
    _kasJurnalAll = _kasJurnalRaw.filter(r => _kasBukuOk(r.entitas));   // tabel, ringkasan, cashflow ikut buku yang dipilih
    kasApplyFilter();
    // Re-apply flex layout setelah data selesai — pastikan portrait flat seperti landscape
    _kasEnsureFlexLayout();
  } catch(e) {
    document.getElementById('kas-jurnal-tbody').innerHTML = `<tr><td colspan="9" style="color:var(--danger)">Error: ${e.message}</td></tr>`;
  }
}

// Akun yang ditampilkan di kolom Akun versi HP (sumber dana kalau uang masuk, tujuan kalau uang keluar) + arah uangnya
function _kasAkunTampil(r) {
  const akunD = _kasAkunMap[r.akun_debit_id], akunK = _kasAkunMap[r.akun_kredit_id];
  const kelompokD = akunD ? akunD.kelompok : '', kelompokK = akunK ? akunK.kelompok : '';
  // zenOt Pribadi (hanya ikon Pribadi, app utama tidak berubah): pengeluaran pribadi yang dibayar langsung usaha dicatat Dr <akun tujuan> / Cr Ekuitas Pribadi (kelompok 'modal').
  // Itu uang KELUAR ke akun tujuannya (mis. UDUD, BENSIN), bukan uang masuk dari Ekuitas Pribadi → tampilkan akun tujuan.
  const bayarUsaha = window.ZENOT_PRIBADI && akunK && akunK.peran === 'ekuitas_pribadi' && akunD && !_kasIsKasAkun(akunD);
  const isMasuk = !bayarUsaha && ((kelompokK === 'pendapatan' || kelompokK === 'modal' || kelompokK === 'kewajiban')
               || (kelompokD === 'aset' && kelompokK === 'aset')); // transfer antar akun aset
  return { isMasuk: isMasuk, akun: isMasuk ? akunK : akunD, akunId: isMasuk ? r.akun_kredit_id : r.akun_debit_id };
}

// ── Filter akun (hanya ikon Pribadi): sheet dari bawah berisi akun yang ada di jurnal periode ini; pilih satu → tabel hanya menampilkan akun itu ──
let _kasFilterAkunId = null;
// Mode urutan di sheet: 'semua' → 'income' (hanya akun pemasukan) → 'cost' (hanya akun pengeluaran) → balik 'semua'; selalu urut nominal terbesar → terkecil
let _kasFilterMode = 'kas';
const _KAS_FILTER_MODE = {
  kas:    { label: 'Kas & Bank', ikon: 'ti-wallet',          warna: 'var(--ok)',     next: 'income' },
  income: { label: 'Income',     ikon: 'ti-arrow-down-left', warna: 'var(--ok)',     next: 'cost' },
  cost:   { label: 'Cashout',    ikon: 'ti-arrow-up-right',  warna: 'var(--danger)', next: 'semua' },
  semua:  { label: 'Semua',      ikon: 'ti-list',            warna: 'var(--ink)',    next: 'kas' }
};
function _kasFilterAkunIsi() {
  const rng = zpRange(_kasPer);
  const rows = rng ? _kasJurnalAll.filter(r => zpIn(r.tanggal, rng)) : _kasJurnalAll;
  const per = {};
  rows.forEach(r => {
    const t = _kasAkunTampil(r);
    if (!t.akun) return;
    const x = per[t.akunId] || (per[t.akunId] = { akun: t.akun, nm: 0, nk: 0, masuk: 0, keluar: 0 });
    if (t.isMasuk) { x.nm++; x.masuk += Number(r.debit || 0); } else { x.nk++; x.keluar += Number(r.kredit || 0); }
  });
  const pemasukan = _kasPemasukanPeriode(rows);
  const mode = _kasFilterMode;
  const list = Object.keys(per).map(k => {
    const x = per[k];
    if (mode === 'kas') return akunIsKas(x.akun) ? { id: k, akun: x.akun, n: x.nm + x.nk, nom: x.keluar || x.masuk, keluar: !!x.keluar } : null;
    if (mode === 'income') return x.nm ? { id: k, akun: x.akun, n: x.nm, nom: x.masuk, keluar: false } : null;
    if (mode === 'cost')   return x.nk ? { id: k, akun: x.akun, n: x.nk, nom: x.keluar, keluar: true } : null;
    return { id: k, akun: x.akun, n: x.nm + x.nk, nom: x.keluar || x.masuk, keluar: !!x.keluar };
  }).filter(Boolean).sort((a, b) => b.nom - a.nom || String(a.akun.nama).localeCompare(String(b.akun.nama)));
  const jml = list.reduce((t, x) => t + x.n, 0);
  const idsDipakai = Object.keys(per).filter(i => mode !== 'kas' || akunIsKas(per[i].akun));
  const totMasuk = idsDipakai.reduce((t, i) => t + per[i].masuk, 0), totKeluar = idsDipakai.reduce((t, i) => t + per[i].keluar, 0);
  const m = _KAS_FILTER_MODE[mode];
  const tombol = '<button onclick="kasFilterAkunMode(event)" title="Ganti tampilan: Kas & Bank → Income → Cashout → Semua" style="display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:96px;height:40px;padding:0 14px;border-radius:20px;border:1.5px solid var(--ink4);background:var(--cream2);color:' + m.warna + ';font:inherit;font-size:14px;font-weight:700;cursor:pointer;flex-shrink:0"><i class="ti ' + m.ikon + '" style="font-size:18px"></i>' + m.label + '</button>';
  const item = (id, ikon, nama, sub, kanan) => '<div onclick="kasFilterAkunPilih(\'' + id + '\')" style="display:flex;align-items:center;gap:12px;padding:10px 4px;cursor:pointer' + (String(id) === String(_kasFilterAkunId) ? ';font-weight:700' : '') + '">' + ikon +
    '<div style="flex:1;min-width:0"><div style="font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + nama + '</div><div style="font-size:12px;color:var(--ink3);font-weight:400">' + sub + '</div></div>' + (kanan || '') +
    (String(id) === String(_kasFilterAkunId) ? '<i class="ti ti-check"></i>' : '') + '</div>';
  const kananHtml = x => '<div style="text-align:right;flex-shrink:0"><div style="font-size:14px;font-weight:700;color:' + (x.keluar ? 'var(--danger)' : 'var(--ok)') + '">' + fmtRpFull(x.nom) + '</div>' +
    (pemasukan > 0 ? '<div style="font-size:12px;color:var(--ink3);font-weight:400">' + (x.nom / pemasukan * 100).toFixed(1).replace('.', ',') + '%</div>' : '') + '</div>';
  const lbl = t => '<div style="font-size:12px;color:var(--ink3);font-weight:600;letter-spacing:.3px;text-transform:uppercase">' + t + '</div>';
  const val = (v, w) => '<div style="font-size:20px;font-weight:800;color:' + w + ';line-height:1.25">' + fmtRpFull(v) + '</div>';
  const pct = v => pemasukan > 0 ? ' · ' + (v / pemasukan * 100).toFixed(1).replace('.', ',') + '% dari pemasukan' : '';
  const ringkas = mode === 'income' ? lbl('Total Income') + val(totMasuk, 'var(--ok)') + '<div style="font-size:12px;color:var(--ink3)">' + jml + ' transaksi</div>'
    : mode === 'cost' ? lbl('Total Cost') + val(totKeluar, 'var(--danger)') + '<div style="font-size:12px;color:var(--ink3)">' + jml + ' transaksi' + pct(totKeluar) + '</div>'
    : lbl(mode === 'kas' ? 'Total Kas & Bank' : 'Total Semua') + '<div style="display:flex;gap:14px;flex-wrap:wrap"><div style="font-size:16px;font-weight:800;color:var(--ok)">+' + fmtRpFull(totMasuk) + '</div><div style="font-size:16px;font-weight:800;color:var(--danger)">-' + fmtRpFull(totKeluar) + '</div></div><div style="font-size:12px;color:var(--ink3)">' + jml + ' transaksi</div>';
  if (mode === 'kas') {
    // Saldo saat ini per akun kas/bank (seluruh periode, tidak ikut filter bulan) — hanya saldo, tanpa masuk/keluar
    const saldoMap = {};
    _kasJurnalAll.forEach(r => {
      const nom = Number(r.nominal || r.debit || 0);
      if (r.akun_debit_id != null) saldoMap[r.akun_debit_id] = (saldoMap[r.akun_debit_id] || 0) + nom;
      if (r.akun_kredit_id != null) saldoMap[r.akun_kredit_id] = (saldoMap[r.akun_kredit_id] || 0) - nom;
    });
    const kasList = Object.values(_kasAkunMap)
      .filter(a => a && akunIsKas(a) && (!a.entitas || (a.entitas === 'pribadi') === (_kasBuku === 'pribadi')))
      .map(a => ({ id: String(a.id), akun: a, saldo: saldoMap[a.id] || 0 }))
      .sort((x, y) => y.saldo - x.saldo || String(x.akun.nama).localeCompare(String(y.akun.nama)));
    const totSaldo = kasList.reduce((t, x) => t + x.saldo, 0);
    const ringkasKas = '<div style="font-size:12px;color:var(--ink3);font-weight:600;letter-spacing:.3px;text-transform:uppercase">Total Saldo Kas &amp; Bank</div>' +
      '<div style="font-size:20px;font-weight:800;color:' + (totSaldo < 0 ? 'var(--danger)' : 'var(--ok)') + ';line-height:1.25">' + fmtRpFull(totSaldo) + '</div>' +
      '<div style="font-size:12px;color:var(--ink3)">' + kasList.length + ' akun</div>';
    return '<div style="position:sticky;top:0;z-index:1;background:var(--cream);border-bottom:1px solid var(--ovl-0_06);display:flex;align-items:center;gap:12px;padding:12px 4px"><div style="flex:1;min-width:0">' + ringkasKas + '</div>' + tombol + '</div>' +
      kasList.map(x => item(x.id, _kasAkunIkonHtml(x.akun), x.akun.nama, 'Saldo saat ini',
        '<div style="font-size:14px;font-weight:700;color:' + (x.saldo < 0 ? 'var(--danger)' : 'var(--ink)') + ';flex-shrink:0">' + fmtRpFull(x.saldo) + '</div>')).join('');
  }
  return '<div style="position:sticky;top:0;z-index:1;background:var(--cream);border-bottom:1px solid var(--ovl-0_06);display:flex;align-items:center;gap:12px;padding:12px 4px"><div style="flex:1;min-width:0">' + ringkas + '</div>' + tombol + '</div>' +
    list.map(x => item(x.id, _kasAkunIkonHtml(x.akun), x.akun.nama, x.n + ' transaksi', kananHtml(x))).join('');
}
function kasFilterAkunMode(ev) {
  if (ev) ev.stopPropagation();
  _kasFilterMode = _KAS_FILTER_MODE[_kasFilterMode].next;
  const el = document.getElementById('kas-filter-akun-list');
  if (el) el.innerHTML = _kasFilterAkunIsi();
}
function kasFilterAkunOpen() {
  const isDesk = !!(window.matchMedia && window.matchMedia('(min-width: 768px)').matches);
  _kasFilterMode = 'kas';
  let ov = document.getElementById('kas-filter-akun-ov');
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'kas-filter-akun-ov';
    ov.onclick = e => { if (e.target === ov) kasFilterAkunTutup(); };
    ov.style.cssText = 'position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center';
    document.body.appendChild(ov);
  }
  ov.style.alignItems = isDesk ? 'center' : 'flex-end';
  ov.style.padding = isDesk ? '24px' : '0';
  ov.innerHTML = '<div id="kas-filter-akun-sheet" style="background:var(--cream);width:100%;max-width:520px;height:' + (isDesk ? '80vh' : '67vh') + ';border-radius:' + (isDesk ? '18px' : '18px 18px 0 0') + ';display:flex;flex-direction:column;transform:translateY(100%);transition:transform .22s ease">' +
    '<div style="padding:8px 0 0"><div style="width:40px;height:4px;border-radius:2px;background:var(--ink4);margin:0 auto 10px"></div>' +
    '<div style="text-align:center;font-weight:700;font-size:15px;padding-bottom:10px;border-bottom:1px solid var(--ovl-0_06)">Filter Akun</div></div>' +
    '<div id="kas-filter-akun-list" style="flex:1;min-height:0;overflow-y:auto;padding:0 16px calc(16px + env(safe-area-inset-bottom))">' + _kasFilterAkunIsi() + '</div></div>';
  ov.style.display = 'flex';
  requestAnimationFrame(() => { const sh = document.getElementById('kas-filter-akun-sheet'); if (sh) sh.style.transform = 'translateY(0)'; });
}
function kasFilterAkunTutup() {
  const ov = document.getElementById('kas-filter-akun-ov');
  if (ov) ov.style.display = 'none';
}
function kasFilterAkunPilih(id) {
  _kasFilterAkunId = id;
  kasFilterAkunTutup();
  kasApplyFilter();
}

// Pemasukan (omset) periode = total debit akun kas pada tampilan arus kas; dasar persen di kartu total dan picker filter
function _kasPemasukanPeriode(periodRows) {
  let p = 0;
  _kasKasView(periodRows).forEach(r => { const a = _kasAkunMap[r.akun_debit_id]; if (a && akunIsKas(a)) p += Number(r.nominal || r.debit || 0); });
  return p;
}

// Kartu total di bawah tombol (hanya saat filter akun aktif): ikon + nama akun, jumlah transaksi, total, bar persen terhadap pemasukan periode (angka sama dengan kartu Kas Masuk); ✕ = kembali ke semua akun
function _kasFilterSumRender(rows, periodRows, periode) {
  const el = document.getElementById('kas-filter-sum');
  if (!el) return;
  const akun = _kasFilterAkunId === null ? null : _kasAkunMap[_kasFilterAkunId];
  if (!akun) { el.style.display = 'none'; el.innerHTML = ''; return; }
  let masuk = 0, keluar = 0;
  rows.forEach(r => { if (_kasAkunTampil(r).isMasuk) masuk += Number(r.debit || 0); else keluar += Number(r.kredit || 0); });
  const pemasukan = _kasPemasukanPeriode(periodRows);
  const utama = keluar || masuk, warna = keluar ? 'var(--danger)' : 'var(--ok)';
  const pct = pemasukan > 0 ? utama / pemasukan * 100 : null;
  el.style.cssText = 'display:block;margin:8px 0 2px;padding:12px;border-radius:12px;background:var(--cream2)';
  el.innerHTML = '<div style="display:flex;align-items:center;gap:10px">' + _kasAkunIkonHtml(akun) +
      '<div style="flex:1;min-width:0"><div style="font-size:15px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + akun.nama + '</div>' +
      '<div style="font-size:12px;color:var(--ink3)">' + rows.length + ' transaksi</div></div>' +
      '<div style="text-align:right"><div style="font-size:16px;font-weight:700;color:' + warna + '">' + fmtRpFull(utama) + '</div>' +
      (keluar && masuk ? '<div style="font-size:12px;color:var(--ok);font-weight:600">Masuk ' + fmtRpFull(masuk) + '</div>' : '') + '</div>' +
      '<button onclick="kasFilterAkunPilih(null)" title="Tampilkan semua akun" style="background:none;border:none;font-size:18px;cursor:pointer;color:var(--ink3);padding:0 2px">&#10005;</button></div>' +
    (pct === null ? '' :
      '<div style="margin-top:10px;height:8px;border-radius:4px;background:var(--ovl-0_06);overflow:hidden"><div style="height:100%;width:' + Math.min(100, pct).toFixed(1) + '%;background:' + warna + ';border-radius:4px"></div></div>' +
      '<div style="margin-top:6px;font-size:12px;color:var(--ink3)"><b style="color:' + warna + '">' + pct.toFixed(1).replace('.', ',') + '%</b> dari pemasukan ' + (periode || 'semua periode') + ' (' + fmtRpFull(pemasukan) + ')</div>');
}

function kasApplyFilter() {
  const rng = zpRange(_kasPer);
  const periode = rng ? zpLabel(_kasPer) : '';
  const filtered = rng ? _kasJurnalAll.filter(r => zpIn(r.tanggal, rng)) : _kasJurnalAll;
  _kasCurrentPage = 1;
  const btnF = document.getElementById('kas-filter-akun-btn');
  if (btnF) btnF.classList.toggle('btn-primary', _kasFilterAkunId !== null);
  const tampil = _kasFilterAkunId === null ? filtered : filtered.filter(r => String(_kasAkunTampil(r).akunId) === String(_kasFilterAkunId));
  _kasFilteredData = tampil;
  _kasFilterSumRender(tampil, filtered, periode);
  kasRenderJurnalTabel(tampil);
  // Kas Masuk/Keluar IKUT filter (ini yang bikin totalnya "ngeri" kalau selalu
  // all-time) — Saldo Kas TETEP dari SEMUA data (_kasJurnalAll), soalnya itu
  // saldo kas beneran sekarang (kumulatif), bukan angka yang masuk akal
  // difilter per-bulan.
  kasUpdateSummary(_kasKasView(filtered), _kasKasView(_kasJurnalAll), periode);
  // Cashflow pakai data filtered — menunjukkan arus kas periode yang dipilih
  kasUpdateCashflow(_kasKasView(filtered), periode);
}


// Default filter = Bulan Ini (state _kasPer di atas) — biar Kas Masuk/Keluar gak nunjukin akumulasi total dari awal ("ngeri" puluhan juta).
// Label tombol disinkronkan di sini supaya tidak nyangkut teks lain.
_kasPerSyncLabel();

// ─── PAGINATION STATE ────────────────────────────────────────
const _KAS_PAGE_SIZE = 999999; // load semua, tidak ada pagination
let _kasCurrentPage  = 1;
let _kasFilteredData = [];

function kasRenderJurnalTabel(data) {
  _kasFilteredData = data;
  const tbody   = document.getElementById('kas-jurnal-tbody');
  _kasInitLongPress();
  const totalPg = Math.max(1, Math.ceil(data.length / _KAS_PAGE_SIZE));
  if (_kasCurrentPage > totalPg) _kasCurrentPage = totalPg;
  const start   = (_kasCurrentPage - 1) * _KAS_PAGE_SIZE;
  const slice   = data.slice(start, start + _KAS_PAGE_SIZE);

  if (!data.length) {
    tbody.innerHTML = '<tr><td colspan="9" style="color:var(--ink3);font-style:italic">Belum ada transaksi</td></tr>';
    _kasRenderPagination(0, 0);
    return;
  }
  const fmtRp = v => fmtRpFull(v);
  // Baris hasil pemisahan lintas buku (grup_id sama): tandai dan tunjukkan pasangannya di buku lain
  const _grup = {};
  (_kasJurnalRaw || []).forEach(x => { if (x.grup_id) (_grup[x.grup_id] = _grup[x.grup_id] || []).push(x); });
  const _pairTag = r => {
    if (!r.grup_id) return '';
    const sib = (_grup[r.grup_id] || []).find(x => x.id !== r.id);
    if (!sib) return '';
    const sD = _kasAkunMap[sib.akun_debit_id], sK = _kasAkunMap[sib.akun_kredit_id];
    const bk = (sib.entitas === 'pribadi') ? 'Pribadi' : 'Usaha';
    return '<span class="kas-pair" title="Pasangan di buku ' + bk + ': ' + (sD ? sD.nama : '—') + ' / ' + (sK ? sK.nama : '—') + '">⇄ ' + bk + '</span>';
  };
  tbody.innerHTML = slice.map(r => {
    const _tglParts = (r.tanggal||'').split('-');
    const tgl = _tglParts.length===3 ? _tglParts[2]+'/'+_tglParts[1]+'/'+_tglParts[0].slice(2) : (r.tanggal||'—');
    const akunD = _kasAkunMap[r.akun_debit_id];
    const akunK = _kasAkunMap[r.akun_kredit_id];
    const nmD   = _kasAkunBadgeHtml(akunD);
    const nmK   = _kasAkunBadgeHtml(akunK);
    // Portrait: deteksi masuk/keluar dari kelompok akun
    // Uang MASUK: akun kredit = pendapatan/modal (uang dari luar masuk ke kas)
    // Uang KELUAR: akun debit = beban/kewajiban (uang keluar dari kas)
    // Fallback: akun debit = aset → transfer antar kas (netral, tampil sebagai masuk)
    var isMasuk = _kasAkunTampil(r).isMasuk;

    // Akun yang ditampilkan: sumber dana (kredit) kalau masuk, tujuan (debit) kalau keluar
    var akunPort  = isMasuk ? _kasAkunBadgeHtml(akunK) : _kasAkunBadgeHtml(akunD);
    var nominalPort = isMasuk
      ? '<span style="color:var(--ok);font-weight:700">+'+fmtRp(r.debit)+'</span>'
      : '<span style="color:var(--danger);font-weight:700">'+(window.ZENOT_PRIBADI ? '' : '-')+fmtRp(r.kredit)+'</span>';   // ikon Pribadi: keluar cukup warna merah tanpa tanda minus (hanya teks tampilan; angka hitungan tetap dari r.debit/r.kredit)

    return '<tr data-id="'+r.id+'">' +
      '<td style="white-space:nowrap">'+tgl+'</td>' +
      '<td class="kas-col-ref" style="color:var(--ink3);font-size:11px">'+(r.referensi||'—')+'</td>' +
      '<td class="kas-col-ket">'+(r.keterangan||'—')+_pairTag(r)+_kasHutangTag(r)+'</td>' +
      '<td class="kas-col-akund">'+nmD+'</td>' +
      '<td class="kas-col-akunk">'+nmK+'</td>' +
      '<td class="kas-col-debit" style="text-align:right;color:var(--ok);font-weight:600">'+fmtRp(r.debit)+'</td>' +
      '<td class="kas-col-kredit" style="text-align:right;color:var(--danger);font-weight:600">'+fmtRp(r.kredit)+'</td>' +
      '<td class="kas-col-portrait">'+akunPort+'</td>' +
      '<td class="kas-col-portrait" style="text-align:right">'+nominalPort+'</td>' +
      '</tr>';
  }).join('');
  _kasRenderPagination(totalPg, data.length);
}

function _kasRenderPagination(totalPg, totalData) {
  let el = document.getElementById('kas-jurnal-pagination');
  if (!el) {
    const wrap = document.querySelector('#kas-panel-jurnal .card');
    if (!wrap) return;
    el = document.createElement('div');
    el.id = 'kas-jurnal-pagination';
    wrap.appendChild(el);
  }
  el.style.cssText = 'padding:8px 4px;border-top:1px dashed var(--ink4);margin-top:4px';
  el.innerHTML = '<div style="font-size:12px;color:var(--ink3);text-align:right">Menampilkan <b style="color:var(--ink2)">'+totalData+'</b> transaksi</div>';
}


function kasUpdateCashflow(data, periode) {
  let cfMasuk = 0, cfKeluar = 0;
  data.forEach(r => {
    const aD = _kasAkunMap[r.akun_debit_id];
    const aK = _kasAkunMap[r.akun_kredit_id];
    const isKasD = aD && akunIsKas(aD);
    const isKasK = aK && akunIsKas(aK);
    if (isKasD) cfMasuk  += (r.nominal || r.debit  || 0);
    if (isKasK) cfKeluar += (r.nominal || r.kredit || 0);
  });
  const cf = cfMasuk - cfKeluar;
  const fmtRp = v => fmtRpFull(Math.abs(v));
  const el = document.getElementById('kas-cashflow');
  const lb = document.getElementById('kas-cashflow-label');
  if (el) {
    el.textContent = (cf < 0 ? '-' : (cf > 0 ? '+' : '')) + 'Rp' + fmtRp(cf).replace('Rp','');
    el.style.color = cf > 0 ? 'var(--ok)' : cf < 0 ? 'var(--danger)' : 'var(--ink2)';
  }
  if (lb) lb.textContent = periode || 'semua periode';
}

function kasUpdateSummary(filteredData, allData, periode) {
  // Kas Masuk / Kas Keluar — IKUT filter periode (default bulan berjalan)
  let masuk = 0, keluar = 0;
  filteredData.forEach(r => {
    const aD = _kasAkunMap[r.akun_debit_id];
    const aK = _kasAkunMap[r.akun_kredit_id];
    // Hanya hitung akun KAS & BANK — bukan semua aset
    const isKasD = aD && akunIsKas(aD);
    const isKasK = aK && akunIsKas(aK);
    if (isKasD && isKasK) return;   // pindah antar akun kas (bank ↔ cash/tunai): bukan uang masuk/keluar, jangan dihitung di Kas Masuk/Keluar
    if (isKasD) masuk  += (r.nominal || r.debit  || 0);
    if (isKasK) keluar += (r.nominal || r.kredit || 0);
  });

  // Saldo Kas — SELALU dari SEMUA data (allData), soalnya ini saldo kas
  // beneran yang ada sekarang (kumulatif dari awal), BUKAN net satu bulan aja.
  let saldoMasuk = 0, saldoKeluar = 0;
  (allData || filteredData).forEach(r => {
    const aD = _kasAkunMap[r.akun_debit_id];
    const aK = _kasAkunMap[r.akun_kredit_id];
    const isKasD = aD && akunIsKas(aD);
    const isKasK = aK && akunIsKas(aK);
    if (isKasD) saldoMasuk  += (r.nominal || r.debit  || 0);
    if (isKasK) saldoKeluar += (r.nominal || r.kredit || 0);
  });
  const saldo = saldoMasuk - saldoKeluar;

  const fmtRp = v => fmtRpFull(Math.abs(v));
  document.getElementById('kas-total-masuk').textContent = fmtRp(masuk);
  document.getElementById('kas-total-keluar').textContent = fmtRp(keluar);
  document.getElementById('kas-saldo').textContent = (saldo < 0 ? '-' : '') + fmtRp(saldo);
  document.getElementById('kas-saldo').style.color = saldo >= 0 ? 'var(--ok)' : 'var(--danger)';

  // Sub-label ikut nunjukin periode yang lagi difilter, biar jelas ini angka
  // "bulan ini" bukan "dari awal jualan"
  const lblMasuk  = document.getElementById('kas-total-masuk-label');
  const lblKeluar = document.getElementById('kas-total-keluar-label');
  if (lblMasuk)  lblMasuk.textContent  = periode ? ('total debit kas · ' + periode) : 'total debit kas · semua periode';
  if (lblKeluar) lblKeluar.textContent = periode ? ('total kredit kas · ' + periode) : 'total kredit kas · semua periode';
}

// zenOt Pribadi: baris hasil pemisahan lintas buku (punya grup_id) hanya boleh diubah nominal/tanggal/keterangan/referensi; tipe & akun dikunci
function _kasKunciAkunEdit(on) {
  ['kas-edit-tipe-picker', 'picker-edit-debit', 'picker-edit-kredit'].forEach(function(pid) {
    var el = document.getElementById(pid);
    if (el) { el.style.pointerEvents = on ? 'none' : ''; el.style.opacity = on ? '.6' : ''; }
  });
}
async function kasEditJurnal(id) {
  // Tampilkan tombol Hapus di modal edit
  var btnHapus = document.getElementById('kas-edit-btn-hapus');
  if (btnHapus) btnHapus.style.display = 'inline-flex';
  const r = _kasJurnalAll.find(x => String(x.id) === String(id)); if (!r) return;
  document.getElementById('kas-form-title').innerHTML = '<i class="ti ti-edit"></i> Edit Transaksi';
  _kasKunciAkunEdit(!!(window.ZENOT_PRIBADI && r.grup_id));
  document.getElementById('kas-edit-id').value      = r.id;
  document.getElementById('kas-edit-tgl').value     = r.tanggal ? r.tanggal.split('T')[0] : '';
  document.getElementById('kas-edit-tipe').value    = r.tipe || 'masuk'; kasSyncTipePicker(r.tipe || 'masuk');
  idrSet('kas-edit-nominal', r.nominal || r.debit || 0);
  setTimeout(function() {
    if (typeof idrInput === 'function') idrInput('kas-edit-nominal');
  }, 50);
  document.getElementById('kas-edit-ket').value     = r.keterangan || '';
  document.getElementById('kas-edit-ref').value     = r.referensi || '';
  kasOnEditTipeChange();
  setTimeout(() => {
    document.getElementById('kas-edit-akun-debit').value  = r.akun_debit_id  || '';
    document.getElementById('kas-edit-akun-kredit').value = r.akun_kredit_id || '';
    kasSyncPickerLabel('picker-edit-debit',  'kas-edit-akun-debit');
    kasSyncPickerLabel('picker-edit-kredit', 'kas-edit-akun-kredit');
    kasHitungEditJurnal();
  }, 50);
  showModal('modal-kas-transaksi');
}


// Hapus dari dalam modal edit — konfirmasi "YAKIN HAPUS TRANSAKSI INI?"
async function kasHapusDariModal() {
  var id  = document.getElementById('kas-edit-id').value;   // id jurnal = UUID (string), jangan di-parseInt
  if (!id) return;
  var info = _kasHutangInfo[id] || [];
  var pesan = info.length
    ? 'Jurnal ini membayar hutang barang ' + info.map(function(x) { return x.supplier + ' (' + (x.noNota || _kasTglPendek(x.bonTanggal)) + ')'; }).join(', ') + '. Menghapusnya juga MEMBATALKAN pembayaran bon itu: sisa hutang barang kembali. Yakin hapus?'
    : 'YAKIN HAPUS TRANSAKSI INI?';
  confirmDelete(pesan, async () => {
    try {
      const tertaut = info.length ? await hsAmbilBayarJurnal(id) : [];   // diambil SEBELUM jurnal dihapus (sesudahnya jurnal_id jadi NULL)
      await dbDelete('jurnal', id, true);   // true = error kalau 0 baris terhapus (lihat dbDelete)
      hideModal('modal-kas-transaksi');
      if (tertaut.length) {
        try {
          await hsBatalkanBayarBon(tertaut);
          if (typeof loadHutangSupplier === 'function') loadHutangSupplier();
        } catch (e2) { alert('Jurnal sudah terhapus, tetapi pembayaran bonnya gagal dibatalkan: ' + e2.message + '\nPeriksa Hutang Barang › Riwayat Bayar.'); }
      }
      loadKasJurnal();
    } catch(e) { alert('Gagal hapus: ' + e.message); }
  });
}

// ─── LONG-PRESS baris jurnal → buka modal Edit Transaksi ─────
// Pola PERSIS _jpInitLongPress (jurnal-penjualan.js), yang sudah lancar:
// listener cuma di tbody, init dipanggil tiap tabel dirender (idempotent),
// tahan 500ms → getar + buka modal edit, batal kalau geser (touch) atau lepas.
// Tombol Hapus ada di dalam modal (kasHapusDariModal → confirm → hapus).
function _kasInitLongPress() {
  var tbody = document.getElementById('kas-jurnal-tbody');
  if (!tbody || tbody._kasLongPressInited) return;
  tbody._kasLongPressInited = true;
  var HOLD_MS    = 500;
  var MOVE_LIMIT = 10;
  var _timer = null, _startX = 0, _startY = 0, _row = null;

  function cancel() {
    if (_timer) { clearTimeout(_timer); _timer = null; }
    if (_row) _row.classList.remove('kas-row-pressing');
    _row = null;
  }
  function fire() {
    if (navigator.vibrate) navigator.vibrate(15);
    var r = _row;
    cancel();
    if (r) kasEditJurnal(r.getAttribute('data-id'));
  }

  tbody.addEventListener('touchstart', function(e) {
    var tr = e.target.closest('tr[data-id]');
    if (!tr) return;
    _row    = tr;
    _startX = e.touches[0].clientX;
    _startY = e.touches[0].clientY;
    _row.classList.add('kas-row-pressing');
    _timer  = setTimeout(fire, HOLD_MS);
  }, { passive: true });
  tbody.addEventListener('touchmove', function(e) {
    if (!_timer) return;
    var dx = Math.abs(e.touches[0].clientX - _startX);
    var dy = Math.abs(e.touches[0].clientY - _startY);
    if (dx > MOVE_LIMIT || dy > MOVE_LIMIT) cancel();
  }, { passive: true });
  tbody.addEventListener('touchend',    cancel, { passive: true });
  tbody.addEventListener('touchcancel', cancel, { passive: true });

  // Desktop/laptop: mouse click-and-hold juga didukung (mousedown/mouseup)
  tbody.addEventListener('mousedown', function(e) {
    var tr = e.target.closest('tr[data-id]');
    if (!tr) return;
    _row = tr;
    _row.classList.add('kas-row-pressing');
    _timer = setTimeout(fire, HOLD_MS);
  });
  tbody.addEventListener('mouseup',    cancel);
  tbody.addEventListener('mouseleave', cancel);
}


// ─── LAPORAN ─────────────────────────────────────────────────
var _kasLapTipeCfg = {
  neraca:   { icon: 'ti-scale',          label: 'Neraca Saldo' },
  labarugi: { icon: 'ti-chart-line',     label: 'Laba Rugi' },
  aruskas:  { icon: 'ti-arrows-exchange', label: 'Arus Kas' },
};

function kasLapTipeToggle() {
  var list = document.getElementById('lap-tipe-picker-list');
  if (!list) return;
  var willOpen = list.style.display !== 'block';
  list.style.display = willOpen ? 'block' : 'none';
  if (willOpen) {
    setTimeout(function() {
      document.addEventListener('click', _kasLapTipeOutside);
    }, 0);
  }
}
function _kasLapTipeOutside(e) {
  var wrap = document.querySelector('.kas-lap-tipe-picker');
  if (wrap && !wrap.contains(e.target)) {
    var list = document.getElementById('lap-tipe-picker-list');
    if (list) list.style.display = 'none';
    document.removeEventListener('click', _kasLapTipeOutside);
  }
}

// ─── Picker Bulan (shortcut) — Laporan Kas & Jurnal ───
// '' = Semua. Format lain 'YYYY-MM'. Dipakai baik desktop maupun mobile
// (2 instance DOM: -d dan -m, disinkronkan bareng tiap kali berubah).
var _kasLapPer = zpDefault('bulan-ini');
var _kasLapPerManual = false;   // true = user memilih periode sendiri di picker Laporan; false (default) = ikut periode di pill atas halaman

function kasLapPerInit() {
  var label = zpLabel(_kasLapPer);
  function build(suffix) {
    return '<button id="kas-lap-per-btn-' + suffix + '" onclick="kasLapPerOpen(this)" ' +
      'style="display:flex;align-items:center;gap:6px;font-family:var(--f);font-size:12px;font-weight:700;padding:6px 10px;border:2px solid var(--ink);background:var(--cream);color:var(--ink);border-radius:4px;cursor:pointer;width:100%;justify-content:center">' +
      '<i class="ti ti-calendar"></i> <span>' + label + '</span>' +
      '<i class="ti ti-chevron-down" style="font-size:12px;opacity:.6"></i>' +
    '</button>';
  }
  var elD = document.getElementById('kas-lap-bulan-picker-d');
  var elM = document.getElementById('kas-lap-bulan-picker-m');
  if (elD) elD.innerHTML = build('d');
  if (elM) elM.innerHTML = build('m');
}

function kasLapPerOpen(btn) {
  zpOpen(btn, {
    get: function() { return _kasLapPer; },
    set: function(s) { _kasLapPer = s; _kasLapPerManual = true; },
    onApply: kasRenderLaporan
  });
}

function kasLapTab(tab) {
  ['neraca','labarugi','aruskas'].forEach(function(t) {
    var btn   = document.getElementById('lap-tab-' + t);
    var panel = document.getElementById('lap-panel-' + t);
    var active = t === tab;
    if (btn)   { btn.style.background = active ? 'var(--ink)' : 'var(--cream)'; btn.style.color = active ? 'var(--cream)' : 'var(--ink)'; }
    if (panel) panel.style.display = active ? 'block' : 'none';
  });
  // Sinkron custom dropdown mobile (icon monochrome ti-*, bukan emoji)
  var cfg = _kasLapTipeCfg[tab];
  if (cfg) {
    var icoEl = document.getElementById('lap-tipe-picker-icon');
    var lblEl = document.getElementById('lap-tipe-picker-label');
    if (icoEl) icoEl.className = 'ti ' + cfg.icon;
    if (lblEl) lblEl.textContent = cfg.label;
  }
  document.querySelectorAll('.lap-tipe-item').forEach(function(item) {
    var check = item.querySelector('.lap-tipe-check');
    if (check) check.style.visibility = (item.dataset.tab === tab) ? 'visible' : 'hidden';
  });
}

// ─── kasRenderLaporan — pola clearTimeout/setTimeout persis JP ──
var _kasLaporanTimer = null;
function kasRenderLaporan() {
  clearTimeout(_kasLaporanTimer);
  _kasLaporanTimer = setTimeout(_kasExecLaporan, 250);
}
async function _kasExecLaporan() {
  try {
    const [jurnal, akun] = await Promise.all([
      dbGet('jurnal', '&order=tanggal.desc,created_at.desc'),   // urutan sama dengan tab Jurnal (terbaru di atas): data ini dipakai bersama tabel Jurnal
      dbGetAkun('&order=kode.asc'),
      kasLogoMuat(),   // Arus Kas memakai chip akun berlogo
      kasMuatInfoHutang(),
    ]);
    _kasAkunMap = {};
    (akun || []).forEach(a => { _kasAkunMap[a.id] = a; });
    _kasRegVirt();
    _kasJurnalRaw = jurnal || [];
    _kasJurnalAll = _kasJurnalRaw.filter(r => _kasBukuOk(r.entitas));   // laporan mengikuti buku yang dipilih
  } catch(e) {
    console.error('[kasRenderLaporan] gagal fetch data:', e.message);
    ['kas-neraca-tbody','kas-labarugi-tbody','kas-aruskas-tbody'].forEach(function(id) {
      var el = document.getElementById(id);
      if (el) el.innerHTML = '<tr><td colspan="6" style="color:var(--danger)">Gagal memuat data. Cek koneksi dan refresh.</td></tr>';
    });
    return;
  }
  if (!_kasLapPerManual) _kasLapPer = Object.assign({}, _kasPer);   // 7 Nov 2026: default ikut periode di pill atas (sebelumnya "Semua" → Arus Kas menampilkan seluruh riwayat)
  const rng  = zpRange(_kasLapPer);
  const data = rng ? _kasJurnalAll.filter(r => zpIn(r.tanggal, rng)) : _kasJurnalAll;
  kasLapPerInit();
  kasRenderNeraca(data); kasRenderLabaRugi(data); kasRenderArusKas(_kasKasView(data));
}

// Laporan mengikuti pohon akun (25 Nov 2026): akun utama menampilkan SUBTOTAL (dirinya + semua sub akun), sub akun diberi inden.
// Total laporan tetap dihitung dari tiap akun SATU KALI (tidak dobel).
function _kasLapPohon(list, fn) {
  var ada = {}; list.forEach(function(a) { ada[a.id] = a; });
  var kids = {}, roots = [];
  list.forEach(function(a) { var p = a.parent_id != null ? ada[a.parent_id] : null; if (p) (kids[p.id] = kids[p.id] || []).push(a); else roots.push(a); });
  var out = [], dilihat = {};
  function jalan(a, level) {
    dilihat[a.id] = true;
    var own = fn(a), sum = {}; Object.keys(own).forEach(function(k) { sum[k] = own[k]; });
    var row = { a: a, level: level, own: own, sum: sum, anak: 0 };
    out.push(row);
    (kids[a.id] || []).slice().sort(_kasUrutCmp).forEach(function(c) {
      if (dilihat[c.id]) return;
      row.anak++;
      var r = jalan(c, Math.min(level + 1, 3));
      Object.keys(sum).forEach(function(k) { sum[k] += r.sum[k]; });
    });
    return row;
  }
  roots.sort(_kasUrutCmp).forEach(function(r) { jalan(r, 0); });
  list.forEach(function(a) { if (!dilihat[a.id]) jalan(a, 0); });   // jaga-jaga data induk melingkar: tidak ada akun yang hilang dari laporan
  return out;
}

function kasRenderNeraca(data) {
  const tbody = document.getElementById('kas-neraca-tbody');
  const saldoMap = {};
  data.forEach(r => {
    const n = r.nominal || r.debit || 0;
    if (r.akun_debit_id)  { if (!saldoMap[r.akun_debit_id])  saldoMap[r.akun_debit_id]  = {debit:0,kredit:0}; saldoMap[r.akun_debit_id].debit   += n; }
    if (r.akun_kredit_id) { if (!saldoMap[r.akun_kredit_id]) saldoMap[r.akun_kredit_id] = {debit:0,kredit:0}; saldoMap[r.akun_kredit_id].kredit += n; }
  });
  const order = ['aset','kewajiban','modal','pendapatan','beban'];
  const fmtRp = v => fmtRpFull(v);
  let html = '', totalD = 0, totalK = 0;
  order.forEach(k => {
    const akuns = Object.values(_kasAkunMap).filter(a => !a.virtual && a.kelompok === k && _kasBukuOk(a.entitas));
    if (!akuns.length) return;
    html += `<tr class="lap-head"><td colspan="6">${kasKelompokLabel(k).toUpperCase()}</td></tr>`;
    _kasLapPohon(akuns, a => { const s = saldoMap[a.id] || {debit:0,kredit:0}; return { d: s.debit, k: s.kredit }; }).forEach(it => {
      const a = it.a, D = it.sum.d, K = it.sum.k;
      const saldo = ['aset','beban'].includes(k) ? D - K : K - D;
      totalD += it.own.d; totalK += it.own.k;   // total dari tiap akun sekali (subtotal induk hanya tampilan)
      const tebal = it.anak ? 'font-weight:700;' : '';
      html += `<tr${it.anak ? ' style="background:var(--cream2)"' : ''}>
        <td style="font-family:monospace;font-size:12px">${a.kode||'—'}</td><td style="padding-left:${8 + it.level * 16}px;${tebal}">${it.level ? '<span style="color:var(--ink3)">└ </span>' : ''}${a.nama}</td>
        <td style="text-align:right;font-weight:700;color:${saldo>=0?'var(--ok)':'var(--danger)'}">
          ${saldo<0?'(':''}${fmtRp(Math.abs(saldo))}${saldo<0?')':''}
        </td>
        <td><span class="akun-badge akun-${k}">${kasKelompokLabel(k)}</span></td>
        <td style="text-align:right;color:var(--ok)">${fmtRp(D)}</td>
        <td style="text-align:right;color:var(--danger)">${fmtRp(K)}</td>
      </tr>`;
    });
  });
  html += `<tr class="lap-total"><td colspan="2"><b>TOTAL</b></td><td style="text-align:right;line-height:1.5"><b style="color:var(--ok)">D ${fmtRp(totalD)}</b><br><b style="color:var(--danger)">K ${fmtRp(totalK)}</b></td></tr>`;

  tbody.innerHTML = html || `<tr><td colspan="6" style="color:var(--ink3);font-style:italic">Belum ada data</td></tr>`;
}

function kasRenderLabaRugi(data) {
  const tbody = document.getElementById('kas-labarugi-tbody');
  const saldoMap = {};
  data.forEach(r => {
    const n = r.nominal || r.debit || 0;
    if (r.akun_debit_id)  { if (!saldoMap[r.akun_debit_id])  saldoMap[r.akun_debit_id]  = {debit:0,kredit:0}; saldoMap[r.akun_debit_id].debit   += n; }
    if (r.akun_kredit_id) { if (!saldoMap[r.akun_kredit_id]) saldoMap[r.akun_kredit_id] = {debit:0,kredit:0}; saldoMap[r.akun_kredit_id].kredit += n; }
  });
  const fmtRp = v => fmtRpFull(Math.abs(v));
  const sal = a => saldoMap[a.id] || {debit:0,kredit:0};
  const akunBuku  = Object.values(_kasAkunMap).filter(a => !a.virtual && _kasBukuOk(a.entitas));
  const akunPend  = akunBuku.filter(a => a.kelompok === 'pendapatan' && !a.peran);   // akun jembatan (Prive / Ekuitas Pribadi) dihitung lewat perannya di bawah, bukan lewat kelompok
  const akunBeban = akunBuku.filter(a => a.kelompok === 'beban' && !a.peran);
  const akunPeran = peran => akunBuku.find(a => a.peran === peran);
  const note = document.getElementById('kas-lap-note');
  const baris = (nama, nilai, warna) => `<tr class="lap-sub"><td>${nama}</td><td style="text-align:right${warna ? ';color:' + warna : ''}">${fmtRp(nilai)}</td></tr>`;
  const barisP = (it, warna) => `<tr class="lap-sub"${it.anak ? ' style="background:var(--cream2)"' : ''}><td style="padding-left:${8 + it.level * 16}px;${it.anak ? 'font-weight:700' : ''}">${it.level ? '<span style="color:var(--ink3)">└ </span>' : ''}${it.a.nama}</td><td style="text-align:right${warna ? ';color:' + warna : ''}${it.anak ? ';font-weight:700' : ''}">${fmtRp(it.sum.v)}</td></tr>`;
  const total = (nama, nilai, warna) => `<tr class="lap-total"><td><b>${nama}</b></td><td style="text-align:right;font-weight:700;color:${warna}"><b>${fmtRp(nilai)}</b></td></tr>`;
  const head  = nama => `<tr class="lap-head"><td colspan="2">${nama}</td></tr>`;
  let html = '';

  if (_kasBuku === 'pribadi') {
    // ── Buku PRIBADI: bahasa uang masuk / uang keluar ──
    if (note) note.innerHTML = '<b>Laporan Pribadi.</b> Uang masuk = penghasilan pribadi + uang yang diambil dari usaha (Prive). Uang keluar = pengeluaran pribadi. Sisa = uang masuk dikurangi uang keluar. Menabung atau membayar cicilan pokok hanya memindahkan uang antar akun, bukan pengeluaran.';
    const ekp = akunPeran('ekuitas_pribadi');
    const dariUsaha = ekp ? (sal(ekp).kredit - sal(ekp).debit) : 0;   // > 0: uang dari usaha; < 0: disetor ke usaha
    let totalMasuk = 0, totalKeluar = 0;
    html += head('UANG MASUK');
    _kasLapPohon(akunPend, a => ({ v: sal(a).kredit - sal(a).debit })).forEach(it => { totalMasuk += it.own.v; html += barisP(it); });
    if (dariUsaha > 0) { totalMasuk += dariUsaha; html += baris('Dari Usaha (Prive)', dariUsaha); }
    html += total('Total Uang Masuk', totalMasuk, 'var(--ok)');
    html += head('UANG KELUAR');
    _kasLapPohon(akunBeban, a => ({ v: sal(a).debit - sal(a).kredit })).forEach(it => { totalKeluar += it.own.v; html += barisP(it, 'var(--danger)'); });
    if (dariUsaha < 0) { totalKeluar += -dariUsaha; html += baris('Disetor ke Usaha (Modal Disetor)', -dariUsaha, 'var(--danger)'); }
    html += total('Total Uang Keluar', totalKeluar, 'var(--danger)');
    const sisa = totalMasuk - totalKeluar;
    html += `<tr class="lap-result"><td><b>${sisa >= 0 ? '✅ SISA UANG' : '❌ KEKURANGAN'}</b></td><td style="text-align:right;color:${sisa >= 0 ? 'var(--ok)' : 'var(--danger)'}"><b>${sisa < 0 ? '(' : ''}${fmtRp(sisa)}${sisa < 0 ? ')' : ''}</b></td></tr>`;
  } else {
    // ── Buku USAHA (atau gabungan) ──
    if (note) note.innerHTML = (_kasBuku === 'usaha')
      ? '<b>Laporan Usaha.</b> Laba Bersih = pendapatan dikurangi HPP dan beban usaha. Uang yang kamu ambil untuk keperluan pribadi disebut <b>Prive</b>: itu bukan biaya, jadi ditampilkan terpisah di bawah laba, bukan mengurangi laba usaha.'
      : '<b>Laporan Gabungan (usaha + pribadi).</b> Pengeluaran pribadi ikut dihitung sebagai beban. Pilih <b>Buku: Usaha</b> untuk melihat laba usaha yang sebenarnya, atau <b>Buku: Pribadi</b> untuk uang pribadi.';
    let totalPend = 0, totalBeban = 0;
    html += head('PENDAPATAN');
    _kasLapPohon(akunPend, a => ({ v: sal(a).kredit - sal(a).debit })).forEach(it => { totalPend += it.own.v; html += barisP(it); });
    html += total('Total Pendapatan', totalPend, 'var(--ok)');
    html += head('BEBAN');
    _kasLapPohon(akunBeban, a => ({ v: sal(a).debit - sal(a).kredit })).forEach(it => { totalBeban += it.own.v; html += barisP(it, 'var(--danger)'); });
    html += total('Total Beban', totalBeban, 'var(--danger)');
    const labaRugi = totalPend - totalBeban;
    const isLaba = labaRugi >= 0;
    html += `<tr class="lap-result"><td><b>${isLaba ? '✅ LABA BERSIH' : '❌ RUGI BERSIH'}</b></td><td style="text-align:right;color:${isLaba ? 'var(--ok)' : 'var(--danger)'}"><b>${isLaba ? '' : '('}${fmtRp(labaRugi)}${isLaba ? '' : ')'}</b></td></tr>`;
    if (_kasBuku === 'usaha') {
      const pr = akunPeran('prive'), md = akunPeran('modal_disetor');
      const prive = pr ? (sal(pr).debit - sal(pr).kredit) : 0;
      const modal = md ? (sal(md).kredit - sal(md).debit) : 0;
      html += head('PEMILIK');
      html += baris('Prive (diambil untuk keperluan pribadi)', prive, 'var(--danger)');
      if (modal) html += baris('Modal disetor pemilik (bukan pendapatan)', modal);
      const setelah = labaRugi - prive;
      html += `<tr class="lap-result"><td><b>LABA SETELAH PRIVE</b></td><td style="text-align:right;color:${setelah >= 0 ? 'var(--ok)' : 'var(--danger)'}"><b>${setelah < 0 ? '(' : ''}${fmtRp(setelah)}${setelah < 0 ? ')' : ''}</b></td></tr>`;
    }
  }
  tbody.innerHTML = html || `<tr><td colspan="2" style="color:var(--ink3);font-style:italic">Belum ada data</td></tr>`;
}

// ─── PAGINATION ARUS KAS ─────────────────────────────────────
let _arusCurrentPage  = 1;
let _arusFilteredData = [];
let _arusSaldoMap     = {}; // id -> saldo kumulatif (dihitung dari ascending)

function kasRenderArusKas(data) {
  // Helper: cek apakah akun adalah kas/bank — berdasarkan sub_kelompok "KAS & BANK"
  function isKasBank(akun) {
    if (!akun || akun.kelompok !== 'aset') return false;
    return akunFlag(akun, 'kas');
  }

  // Filter: salah satu sisi (debit atau kredit) harus akun KAS & BANK
  const filtered = data.filter(r => {
    const aD = _kasAkunMap[r.akun_debit_id];
    const aK = _kasAkunMap[r.akun_kredit_id];
    return isKasBank(aD) || isKasBank(aK);
  });

  // Kumpulkan id transaksi yang masuk ke filtered (untuk exclude dari saldo awal)
  const filteredIds = new Set(filtered.map(r => r.id));

  // Hitung saldo awal = semua transaksi KAS & BANK di _kasJurnalAll
  // yang TIDAK masuk ke data yang ditampilkan (transaksi sebelum periode filter)
  // 7 Nov 2026: saldo awal = hanya transaksi SEBELUM periode terpilih (dulu ikut menjumlah bulan sesudahnya → saldo bulan lama salah)
  const _rngLap = zpRange(_kasLapPer);
  const _bulanMulai = _rngLap ? _rngLap.s : '';   // awal periode terpilih
  let saldoAwal = 0;
  _kasKasView(_kasJurnalAll || []).forEach(r => {
    if (filteredIds.has(r.id)) return; // skip transaksi yang tampil
    if (_bulanMulai && String(r.tanggal || '') >= _bulanMulai) return; // transaksi periode itu / sesudahnya bukan saldo awal
    const aD = _kasAkunMap[r.akun_debit_id];
    const aK = _kasAkunMap[r.akun_kredit_id];
    const isKasD = isKasBank(aD);
    const isKasK = isKasBank(aK);
    if (!isKasD && !isKasK) return; // skip yang tidak menyentuh kas
    const n = Number(r.nominal || r.debit || 0);
    // Hitung kedua sisi secara independen (handle transfer antar kas)
    if (isKasD) saldoAwal += n;
    if (isKasK) saldoAwal -= n;
  });

  // Sort ascending (lama ke baru) untuk hitung saldo kumulatif yang benar
  const ascending = filtered.slice().sort((a, b) => {
    const d = (a.tanggal || '').localeCompare(b.tanggal || '');
    return d !== 0 ? d : String(a.id).localeCompare(String(b.id));
  });

  // Hitung saldo kumulatif per-id, mulai dari saldo awal (bukan 0)
  // Hitung kedua sisi independen — handle transfer antar kas (isKasD && isKasK)
  const saldoByIdMap = {};
  let runSaldo = saldoAwal;
  ascending.forEach(r => {
    const n = Number(r.nominal || r.debit || 0);
    const aD = _kasAkunMap[r.akun_debit_id];
    const aK = _kasAkunMap[r.akun_kredit_id];
    const isKasD = isKasBank(aD);
    const isKasK = isKasBank(aK);
    if (isKasD) runSaldo += n;
    if (isKasK) runSaldo -= n;
    saldoByIdMap[r.id] = runSaldo;
  });

  // Balik ke descending (terbaru di atas) untuk tampilan
  const descending = ascending.slice().reverse();

  _arusFilteredData = descending;
  _arusSaldoMap = saldoByIdMap;
  _arusCurrentPage  = 1;
  _kasRenderArusTabel();
}

function _kasRenderArusTabel() {
  const tbody   = document.getElementById('kas-aruskas-tbody');
  const fmtRp   = v => fmtRpFull(v);
  const data    = _arusFilteredData;
  const totalPg = Math.max(1, Math.ceil(data.length / _KAS_PAGE_SIZE));
  if (_arusCurrentPage > totalPg) _arusCurrentPage = totalPg;
  const start   = (_arusCurrentPage - 1) * _KAS_PAGE_SIZE;
  const slice   = data.slice(start, start + _KAS_PAGE_SIZE);

  if (!data.length) {
    tbody.innerHTML = '<tr><td colspan="6" style="color:var(--ink3);font-style:italic">Belum ada arus kas</td></tr>';
    _kasRenderArusPagination(0, 0);
    return;
  }

  tbody.innerHTML = slice.map((r) => {
    const _tp = (r.tanggal||'').split('-');
    const tgl = _tp.length===3 ? _tp[2]+'/'+_tp[1]+'/'+_tp[0].slice(2) : (r.tanggal||'—');
    const n   = r.nominal || r.debit || 0;
    const aD  = _kasAkunMap[r.akun_debit_id];
    const aK  = _kasAkunMap[r.akun_kredit_id];
    const isMasuk = aD && akunIsKas(aD);
    const s   = _arusSaldoMap[r.id] !== undefined ? _arusSaldoMap[r.id] : 0;
    // Kalau masuk: uang datang dari akun kredit (lawan). Kalau keluar: uang pergi ke akun debit (lawan)
    const akunLawan = isMasuk ? aK : aD;
    const akunLawanNama = akunLawan ? akunLawan.nama : '—';
    const akunLawanKelompok = akunLawan ? akunLawan.kelompok : '';
    const akunBadge = _kasAkunBadgeHtml(akunLawan, 'font-size:10px;padding:1px 6px 1px 3px');
    return '<tr>' +
      '<td style="white-space:nowrap">'+tgl+'</td>' +
      '<td>'+(r.keterangan||'—')+_kasHutangTag(r)+'</td>' +
      '<td>'+akunBadge+'</td>' +
      '<td style="text-align:right;color:var(--ok)">'+(isMasuk ? fmtRp(n) : '—')+'</td>' +
      '<td style="text-align:right;color:var(--danger)">'+(!isMasuk ? fmtRp(n) : '—')+'</td>' +
      '<td style="text-align:right;font-weight:700;color:'+(s>=0?'var(--ok)':'var(--danger)')+'">'+(s<0?'-':'')+fmtRp(Math.abs(s))+'</td>' +
      '</tr>';
  }).join('');
  _kasRenderArusPagination(totalPg, data.length);
}

function _kasRenderArusPagination(totalPg, totalData) {
  let el = document.getElementById('kas-arus-pagination');
  if (!el) {
    const wrap = document.querySelector('#lap-panel-aruskas .card');
    if (!wrap) return;
    el = document.createElement('div');
    el.id = 'kas-arus-pagination';
    wrap.appendChild(el);
  }
  if (totalPg <= 1) { el.innerHTML = ''; return; }
  const start = (_arusCurrentPage - 1) * _KAS_PAGE_SIZE + 1;
  const end   = Math.min(_arusCurrentPage * _KAS_PAGE_SIZE, totalData);
  let from = Math.max(1, _arusCurrentPage - 2);
  let to   = Math.min(totalPg, from + 4);
  from     = Math.max(1, to - 4);
  const pages = [];
  for (let i = from; i <= to; i++) pages.push(i);
  const btnBase = 'padding:4px 9px;font-family:var(--f);font-size:12px;font-weight:700;border:2px solid var(--ink);border-radius:2px;cursor:pointer;';
  const btnNorm = btnBase + 'background:var(--cream);color:var(--ink);';
  const btnActv = btnBase + 'background:var(--ink);color:var(--cream);';
  const btnDsbl = btnBase + 'opacity:0.3;cursor:default;background:var(--cream);color:var(--ink);';
  el.style.cssText = 'display:flex;align-items:center;justify-content:space-between;padding:10px 4px;flex-wrap:wrap;gap:8px;border-top:1px dashed var(--ink4);margin-top:4px';
  el.innerHTML =
    '<div style="font-size:12px;color:var(--ink3)">Menampilkan <b style="color:var(--ink2)">'+start+'–'+end+'</b> dari <b style="color:var(--ink2)">'+totalData+'</b> transaksi</div>' +
    '<div style="display:flex;gap:4px;align-items:center">' +
      '<button onclick="arusGoPage(1)" '+(_arusCurrentPage===1?'disabled':'')+' style="'+(_arusCurrentPage===1?btnDsbl:btnNorm)+'"><i class="ti ti-chevrons-left"></i></button>' +
      '<button onclick="arusGoPage('+(_arusCurrentPage-1)+')" '+(_arusCurrentPage===1?'disabled':'')+' style="'+(_arusCurrentPage===1?btnDsbl:btnNorm)+'"><i class="ti ti-chevron-left"></i></button>' +
      pages.map(function(p){ return '<button onclick="arusGoPage('+p+')" style="'+(p===_arusCurrentPage?btnActv:btnNorm)+'">'+p+'</button>'; }).join('') +
      '<button onclick="arusGoPage('+(_arusCurrentPage+1)+')" '+(_arusCurrentPage===totalPg?'disabled':'')+' style="'+(_arusCurrentPage===totalPg?btnDsbl:btnNorm)+'"><i class="ti ti-chevron-right"></i></button>' +
      '<button onclick="arusGoPage('+totalPg+')" '+(_arusCurrentPage===totalPg?'disabled':'')+' style="'+(_arusCurrentPage===totalPg?btnDsbl:btnNorm)+'"><i class="ti ti-chevrons-right"></i></button>' +
    '</div>';
}

function arusGoPage(pg) {
  const totalPg = Math.max(1, Math.ceil(_arusFilteredData.length / _KAS_PAGE_SIZE));
  _arusCurrentPage = Math.max(1, Math.min(pg, totalPg));
  _kasRenderArusTabel();
  const card = document.querySelector('#lap-panel-aruskas .card');
  if (card) card.scrollIntoView({behavior:'smooth', block:'start'});
}

// ─── EVENT DELEGATION ────────────────────────────────────────
document.getElementById('page-kas').addEventListener('click', function(e) {
  const btn = e.target.closest('[data-action]'); if (!btn) return;
  const id = btn.dataset.id, action = btn.dataset.action;
  if (action === 'akun-row')  { kasAkunRowKlik(id); return; }
  if (action === 'edit-akun')  kasEditAkun(id);
  if (action === 'hapus-akun') kasHapusAkun(id, btn.dataset.nama);
  if (action === 'arsip-akun') kasArsipAkun(id, btn.dataset.nama, true);
  if (action === 'pulih-akun') kasArsipAkun(id, '', false);
  if (action === 'gabung-akun') kasBukaGabung(id);
  if (action === 'toggle-induk') { e.stopPropagation(); _kasAkunCollapsed[id] = !_kasAkunCollapsed[id]; kasRenderAkunTabel(); }
});

// ─── INIT ────────────────────────────────────────────────────
loadKasJurnal();


// ─── KAS AKUN CUSTOM PICKER ──────────────────────────────────
// Menggantikan <select> native yang muncul sebagai bottom sheet Android.
// <select> tetap ada (display:none) sebagai source of truth untuk semua logic lama.

// Ambil tinggi safe-area-inset-top (notch/status bar) dengan andal di semua
// platform. app.js (iOS-only) sudah bikin probe '_zenot-safe-probe-top', tapi
// di sini kita pastikan probe selalu ada terlepas dari urutan load script,
// supaya posisi list TIDAK PERNAH kehalangan notch di iPhone.
function _kasGetSafeTop() {
  var probe = document.getElementById('_zenot-safe-probe-top');
  if (!probe) {
    probe = document.createElement('div');
    probe.id = '_zenot-safe-probe-top';
    probe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:0;' +
      'padding-top:env(safe-area-inset-top,0px);pointer-events:none;visibility:hidden;';
    document.body.appendChild(probe);
  }
  return parseInt(getComputedStyle(probe).paddingTop) || 0;
}

// Hitung & terapkan posisi float list berdasarkan rect picker saat ini.
// Dipakai baik untuk initial open maupun untuk reposisi (resize/scroll).
// minTop memastikan list tidak pernah render di bawah notch/status bar.
window._kasPositionPickerList = _kasPositionPickerList;
function _kasPositionPickerList(list, picker, listH) {
  var rect   = picker.getBoundingClientRect();
  var vp     = window.visualViewport;
  var vpH    = vp ? vp.height : window.innerHeight;
  var minTop = _kasGetSafeTop() + 4;

  // Deteksi keyboard aktif: selisih window.innerHeight vs visualViewport.height > 150px
  var kbHeight      = vp ? Math.max(0, window.innerHeight - vpH) : 0;
  var keyboardActive = kbHeight > 150;

  list.style.position = 'fixed';
  list.style.left     = rect.left + 'px';
  list.style.width    = rect.width + 'px';
  list.style.maxWidth = '320px';
  list.style.zIndex   = '99999';

  if (keyboardActive) {
    // Saat keyboard aktif di Android: render list di ATAS picker dengan tinggi
    // maksimal = jarak dari picker ke tepi atas viewport yang terlihat.
    // rect.top sudah relatif terhadap visualViewport (setelah modal naik),
    // jadi spaceAbove = rect.top - minTop adalah ruang yang benar-benar tersedia.
    var spaceAbove = rect.top - minTop;
    // Gunakan SEMUA ruang di atas, sampai 80px cadangan agar tidak menabrak status bar
    var actualH = Math.max(80, spaceAbove - 8);
    list.style.maxHeight = actualH + 'px';
    list.style.top       = Math.max(minTop, rect.top - actualH - 2) + 'px';
    list.style.bottom    = '';
  } else {
    var spaceBelow = vpH - rect.bottom - 4;
    var spaceAbove2 = rect.top - minTop;
    if (spaceBelow < listH && spaceAbove2 > spaceBelow) {
      var actualH2 = Math.min(listH, Math.max(80, spaceAbove2));
      list.style.maxHeight = actualH2 + 'px';
      list.style.top       = Math.max(minTop, rect.top - actualH2 - 2) + 'px';
      list.style.bottom    = '';
    } else {
      list.style.maxHeight = Math.min(listH, Math.max(80, spaceBelow)) + 'px';
      list.style.top       = (rect.bottom + 2) + 'px';
      list.style.bottom    = '';
    }
  }
}

// Hitung saldo akun dari _kasJurnalAll (in-memory, no extra query)
// Tombol "Saldo Kas & Bank" di sheet Jenis Transaksi: sheet berisi SEMUA akun Kas & Bank buku yang sedang dipakai (Usaha di app utama, Pribadi di zenOt Pribadi), yang bersaldo maupun yang nol, plus total
function kasTipeSaldoBuka() {
  var buku = window.ZENOT_PRIBADI ? 'pribadi' : 'usaha', saldo = _kasGetSaldoMap();
  var akun = Object.values(_kasAkunMap || {}).filter(function(a) { return !a.virtual && !a.peran && akunAktif(a) && akunIsKas(a) && (a.entitas || 'usaha') === buku; })
    .sort(function(a, b) { return String(a.kode).localeCompare(String(b.kode), undefined, { numeric: true }); });
  var total = 0;
  var rf = function(n) { return (n < 0 ? '-' : '') + fmtRpFull(Math.abs(n)); };
  var baris = akun.map(function(a) {
    var s = saldo[a.id] || { d: 0, k: 0 }, n = s.d - s.k; total += n;
    return '<div onclick="kasTipeSaldoDetail(\'' + a.id + '\')" style="display:flex;align-items:center;gap:12px;padding:10px 4px;cursor:pointer">' + _kasAkunIkonHtml(a) +
      '<div style="flex:1;min-width:0;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + _kasAkEsc(a.nama) + '</div>' +
      '<div style="font-size:15px;font-weight:700;flex-shrink:0;color:' + (n < 0 ? 'var(--danger)' : n > 0 ? 'var(--ok)' : 'var(--ink3)') + '">' + rf(n) + '</div></div>';
  }).join('') || '<div style="padding:24px 4px;text-align:center;color:var(--ink3)">Belum ada akun Kas &amp; Bank</div>';
  var ov = document.getElementById('kas-saldo-akun-ov');
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'kas-saldo-akun-ov';
    ov.onclick = function(e) { if (e.target === ov) kasTipeSaldoTutup(); };
    ov.style.cssText = 'position:fixed;inset:0;z-index:9100;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center';
    document.body.appendChild(ov);
  }
  ov.innerHTML = '<div id="kas-saldo-akun-sheet" style="background:var(--cream);width:100%;max-width:520px;height:67vh;border-radius:18px 18px 0 0;display:flex;flex-direction:column;transform:translateY(100%);transition:transform .22s ease">' +
    '<div style="padding:8px 0 0"><div style="width:40px;height:4px;border-radius:2px;background:var(--ink4);margin:0 auto 10px"></div>' +
    '<div style="text-align:center;font-weight:700;font-size:15px;padding-bottom:10px;border-bottom:1px solid var(--ovl-0_06)">Saldo Kas &amp; Bank</div></div>' +
    '<div style="padding:12px 20px;border-bottom:1px solid var(--ovl-0_06)"><div style="font-size:12px;color:var(--ink3);font-weight:600;letter-spacing:.3px;text-transform:uppercase">Total Saldo</div>' +
    '<div style="font-size:22px;font-weight:800;color:' + (total < 0 ? 'var(--danger)' : 'var(--ok)') + '">' + rf(total) + '</div></div>' +
    '<div style="flex:1;min-height:0;overflow-y:auto;padding:0 16px calc(16px + env(safe-area-inset-bottom))">' + baris + '</div></div>';
  ov.style.display = 'flex';
  requestAnimationFrame(function() { var sh = document.getElementById('kas-saldo-akun-sheet'); if (sh) sh.style.transform = 'translateY(0)'; });
}
// Telusur saldo satu akun: semua baris jurnal yang menyentuh akun itu (debit = masuk, kredit = keluar) dengan saldo berjalan, terbaru di atas; ketuk panah kembali ke daftar
function kasTipeSaldoDetail(id) {
  var a = _kasAkunMap[id], sh = document.getElementById('kas-saldo-akun-sheet');
  if (!a || !sh) return;
  var rows = (_kasJurnalRaw.length ? _kasJurnalRaw : (_kasJurnalAll || [])).filter(function(r) { return String(r.akun_debit_id) === String(id) || String(r.akun_kredit_id) === String(id); })
    .slice().sort(function(x, y) { return String(x.tanggal || '').localeCompare(String(y.tanggal || '')) || String(x.created_at || x.id).localeCompare(String(y.created_at || y.id)); });
  var run = 0, rf = function(n) { return (n < 0 ? '-' : '') + fmtRpFull(Math.abs(n)); };
  var items = rows.map(function(r) {
    var masuk = String(r.akun_debit_id) === String(id), n = Number(r.nominal || r.debit || r.kredit || 0);
    run += masuk ? n : -n;
    var lawan = _kasAkunMap[masuk ? r.akun_kredit_id : r.akun_debit_id];
    var tg = String(r.tanggal || '').split('-'), tgl = tg.length === 3 ? tg[2] + '/' + tg[1] + '/' + tg[0].slice(2) : '—';
    return { html: '<div style="padding:9px 4px;border-bottom:1px solid var(--ovl-0_06)"><div style="display:flex;justify-content:space-between;gap:10px"><div style="min-width:0;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + _kasAkEsc(lawan ? lawan.nama : '—') + (r.keterangan ? ' <span style="color:var(--ink3)">· ' + _kasAkEsc(r.keterangan) + '</span>' : '') + '</div>' +
      '<div style="flex-shrink:0;font-size:14px;font-weight:700;color:' + (masuk ? 'var(--ok)' : 'var(--danger)') + '">' + (masuk ? '+' : '-') + fmtRpFull(n) + '</div></div>' + _kasHutangTag(r) +
      '<div style="display:flex;justify-content:space-between;font-size:12px;color:var(--ink3)"><span>' + tgl + '</span><span>saldo ' + rf(run) + '</span></div></div>' };
  }).reverse().map(function(x) { return x.html; }).join('') || '<div style="padding:24px 4px;text-align:center;color:var(--ink3)">Belum ada transaksi di akun ini</div>';
  sh.innerHTML = '<div style="padding:8px 0 0"><div style="width:40px;height:4px;border-radius:2px;background:var(--ink4);margin:0 auto 10px"></div>' +
    '<div style="position:relative;text-align:center;font-weight:700;font-size:15px;padding-bottom:10px;border-bottom:1px solid var(--ovl-0_06)"><button onclick="kasTipeSaldoBuka()" title="Kembali" style="position:absolute;left:12px;top:-4px;width:36px;height:36px;border:none;background:none;font-size:20px;cursor:pointer;color:var(--ink)"><i class="ti ti-arrow-left"></i></button>' + _kasAkEsc(a.nama) + '</div></div>' +
    '<div style="padding:12px 20px;border-bottom:1px solid var(--ovl-0_06)"><div style="font-size:12px;color:var(--ink3);font-weight:600;letter-spacing:.3px;text-transform:uppercase">Saldo sekarang · ' + rows.length + ' transaksi</div>' +
    '<div style="font-size:22px;font-weight:800;color:' + (run < 0 ? 'var(--danger)' : 'var(--ok)') + '">' + rf(run) + '</div>' +
    '<div style="font-size:12px;color:var(--ink3)">Dihitung dari 0: tidak ada saldo awal selain yang tercatat di jurnal</div></div>' +
    '<div style="flex:1;min-height:0;overflow-y:auto;padding:0 16px calc(16px + env(safe-area-inset-bottom))">' + items + '</div>';
}
function kasTipeSaldoTutup() {
  var ov = document.getElementById('kas-saldo-akun-ov');
  if (ov) ov.style.display = 'none';
}

function _kasGetSaldoMap() {
  var map = {};
  (_kasJurnalRaw.length ? _kasJurnalRaw : (_kasJurnalAll || [])).forEach(function(r) {
    var n = r.nominal || r.debit || 0;
    if (r.akun_debit_id)  { if (!map[r.akun_debit_id])  map[r.akun_debit_id]  = {d:0,k:0}; map[r.akun_debit_id].d  += n; }
    if (r.akun_kredit_id) { if (!map[r.akun_kredit_id]) map[r.akun_kredit_id] = {d:0,k:0}; map[r.akun_kredit_id].k += n; }
  });
  return map;
}

// ═══════════════════════════════════════════════════════════
// TAB CASHFLOW (12 Sep 2026) — breakdown Pengeluaran/Pemasukan per
// kategori (nama akun individual) + bar mingguan, gaya tracker blu.
// Sumber data: _kasJurnalAll + _kasAkunMap yang UDAH ADA (jurnal
// double-entry) — gak butuh kolom/tabel baru sama sekali. Kategori
// = "akun lawan" dari sisi Kas & Bank di tiap transaksi (misal debit
// Kas & Bank vs kredit "Pendapatan Jualan Shopee" → kategori
// pemasukannya "Pendapatan Jualan Shopee"). Transfer antar-akun
// Kas & Bank (2 sisi sama-sama Kas & Bank, misal tarik tunai bank→kas)
// DIKECUALIKAN dari breakdown ini karena bukan pendapatan/beban
// beneran, cuma perpindahan uang sendiri.
// ═══════════════════════════════════════════════════════════
var _kasCfPer  = zpDefault('bulan-ini');   // periode KHUSUS tab ini, independen dari tab Jurnal/Laporan (pola sama kayak _kasLapPer)
var _kasCfView  = 'cashflow';   // 'cashflow' | 'pengeluaran' | 'pemasukan'
var _KAS_CF_COLORS = ['#e0a730','#4a7fd6','#c0503a','#3a9e6e','#8a5ec8','#4aa8c8','#c85a8a','#7a8a3a','#b0973a','#5a6a9a'];

function _kasCfIsKasBank(akunId) {
  var a = _kasAkunMap[akunId];
  return !!(a && akunIsKas(a));
}

// Ambil transaksi periode terpilih, TANPA transfer internal antar-akun Kas&Bank
function _kasCfGetRows() {
  var rng = zpRange(_kasCfPer);
  var rows = _kasKasView(rng ? _kasJurnalAll.filter(function(r) { return zpIn(r.tanggal, rng); }) : _kasJurnalAll);
  return rows.filter(function(r) {
    var isD = _kasCfIsKasBank(r.akun_debit_id);
    var isK = _kasCfIsKasBank(r.akun_kredit_id);
    return isD !== isK; // persis 1 sisi Kas&Bank — exclude transfer internal (dua-duanya) & transaksi yang gak nyentuh kas sama sekali
  });
}

function kasRenderCashflowTab() {
  _kasCfPerSync();
  _kasCfRenderAll();
}

// ── Picker periode tab Cashflow (komponen periode-picker.js, state sendiri — independen dari tab lain) ──
function _kasCfPerSync() {
  var lbl = document.getElementById('kas-cf-bulan-label');
  if (lbl) lbl.textContent = zpLabel(_kasCfPer);
}
function kasCfPerOpen(btn) {
  zpOpen(btn, {
    get: function() { return _kasCfPer; },
    set: function(s) { _kasCfPer = s; },
    onApply: function() { _kasCfPerSync(); _kasCfRenderAll(); }
  });
}

// ── Toggle Cashflow / Pengeluaran / Pemasukan ──────────────────
function kasCfSetView(view) {
  _kasCfView = view;
  document.querySelectorAll('#kas-cf-toggle .kas-cf-toggle-item').forEach(function(el) {
    el.classList.toggle('active', el.dataset.view === view);
  });
  ['cashflow', 'pengeluaran', 'pemasukan'].forEach(function(v) {
    var el = document.getElementById('kas-cf-view-' + v);
    if (el) el.style.display = (v === view) ? 'block' : 'none';
  });
  if (view !== 'cashflow') _kasCfRenderDonut(view);
}

function _kasCfRenderAll() {
  _kasCfRenderBar();
  if (_kasCfView !== 'cashflow') _kasCfRenderDonut(_kasCfView);
}

// ── VIEW 1: Bar chart mingguan (Pengeluaran vs Pemasukan) ──────
function _kasCfRenderBar() {
  var canvas   = document.getElementById('kas-cf-bar-canvas');
  var emptyEl  = document.getElementById('kas-cf-bar-empty');
  var totalsEl = document.getElementById('kas-cf-bar-totals');
  if (!canvas) return;

  var rows = _kasCfGetRows();
  if (rows.length === 0) {
    canvas.style.display = 'none';
    if (emptyEl) { emptyEl.style.display = 'flex'; emptyEl.textContent = 'Belum ada transaksi di periode ini'; }
    if (totalsEl) totalsEl.innerHTML = '';
    return;
  }
  canvas.style.display = 'block';
  if (emptyEl) emptyEl.style.display = 'none';

  if (!canvas.offsetWidth || canvas.offsetWidth < 10) { setTimeout(_kasCfRenderBar, 80); return; }

  // Bucket sumbu-X mengikuti periode (lihat _kasCfBuckets). Periode "semua" = dari transaksi tertua s/d terbaru.
  var rngCf = zpRange(_kasCfPer);
  if (!rngCf) {
    var tgls = rows.map(function(r) { return String(r.tanggal || '').slice(0, 10); }).filter(Boolean).sort();
    rngCf = { s: tgls[0], e: tgls[tgls.length - 1] };
  }
  var buckets = _kasCfBuckets(rngCf.s, rngCf.e);
  var pengData = buckets.map(function() { return 0; });
  var pemData  = buckets.map(function() { return 0; });
  var totalPeng = 0, totalPem = 0;

  rows.forEach(function(r) {
    var tgl = String(r.tanggal || '').slice(0, 10);
    if (!tgl) return;
    var bIdx = -1;
    for (var i = 0; i < buckets.length; i++) { if (tgl >= buckets[i].from && tgl <= buckets[i].to) { bIdx = i; break; } }
    if (bIdx === -1) return;
    var isD = _kasCfIsKasBank(r.akun_debit_id);
    var n = r.nominal || r.debit || r.kredit || 0;
    if (isD) { pemData[bIdx] += n; totalPem += n; }
    else     { pengData[bIdx] += n; totalPeng += n; }
  });

  var dpr = window.devicePixelRatio || 1;
  var W = canvas.offsetWidth, H = canvas.offsetHeight || 200;
  canvas.width  = W * dpr; canvas.height = H * dpr;
  var ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);

  var padL = 56, padR = 12, padT = 10, padB = 22;
  var cW = W - padL - padR, cH = H - padT - padB;
  var maxRaw = Math.max(0, Math.max.apply(null, pengData.concat(pemData)));
  var niceMax = _kasCfNiceMax(maxRaw);

  // Grid + label sumbu Y (pola warna sama kayak chart di penutupan-periode.js)
  ctx.strokeStyle = 'var(--ovl-0_06)'; ctx.lineWidth = 0.7;
  ctx.fillStyle = '#909090'; ctx.font = '10px sans-serif';
  var gridN = 4;
  for (var g = 0; g <= gridN; g++) {
    var gy = padT + cH - (cH * g / gridN);
    ctx.beginPath(); ctx.moveTo(padL, gy); ctx.lineTo(W - padR, gy); ctx.stroke();
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillText(_kasCfFmtShort(niceMax * g / gridN), padL - 8, gy);
  }

  var groupW = cW / buckets.length;
  var barW = Math.min(18, groupW * 0.22);
  var colorPeng = '#e0a730', colorPem = '#3a9e6e';
  buckets.forEach(function(b, i) {
    var cx = padL + groupW * i + groupW / 2;
    var hPeng = niceMax > 0 ? (pengData[i] / niceMax) * cH : 0;
    var hPem  = niceMax > 0 ? (pemData[i]  / niceMax) * cH : 0;
    ctx.fillStyle = colorPeng;
    ctx.fillRect(cx - barW - 2, padT + cH - hPeng, barW, hPeng);
    ctx.fillStyle = colorPem;
    ctx.fillRect(cx + 2, padT + cH - hPem, barW, hPem);
    ctx.fillStyle = '#909090'; ctx.font = '10px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText(b.label, cx, padT + cH + 6);
  });

  if (totalsEl) {
    totalsEl.innerHTML =
      '<div><div style="font-size:16px;font-weight:700;color:' + colorPeng + '">Rp' + fmtRpFull(totalPeng).replace('Rp', '') + '</div><div style="font-size:11px;color:var(--ink3)">Pengeluaran</div></div>' +
      '<div><div style="font-size:16px;font-weight:700;color:' + colorPem + '">Rp' + fmtRpFull(totalPem).replace('Rp', '') + '</div><div style="font-size:11px;color:var(--ink3)">Pemasukan</div></div>';
  }
}

// Bucket sumbu-X grafik Cashflow: periode <=7 hari = per hari; <=42 hari = per 7 hari dari tanggal awal (1 bulan penuh persis
// 1-7, 8-14, 15-21, 22-28, 29-akhir); lebih panjang = per bulan. Return [{from,to,label}] (tanggal 'YYYY-MM-DD', inklusif).
function _kasCfBuckets(s, e) {
  var a = zpParse(s), b = zpParse(e), days = Math.round((b.getTime() - a.getTime()) / 86400000) + 1, out = [], d, x;
  if (days <= 7) {
    var HR = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    for (var i = 0; i < days; i++) { d = zpAdd(a, i); out.push({ from: zpDate(d), to: zpDate(d), label: HR[d.getDay()] + ' ' + d.getDate() }); }
    return out;
  }
  if (days <= 42) {
    for (d = a; d.getTime() <= b.getTime(); d = zpAdd(d, 7)) {
      x = zpAdd(d, 6);
      if (x.getTime() > b.getTime()) x = b;
      out.push({ from: zpDate(d), to: zpDate(x), label: d.getMonth() === x.getMonth() ? d.getDate() + '-' + x.getDate() : d.getDate() + '/' + (d.getMonth() + 1) + '-' + x.getDate() + '/' + (x.getMonth() + 1) });
    }
    return out;
  }
  var multiYear = a.getFullYear() !== b.getFullYear();
  for (d = new Date(a.getFullYear(), a.getMonth(), 1); d.getTime() <= b.getTime(); d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
    var me = zpDate(new Date(d.getFullYear(), d.getMonth() + 1, 0)), ms = zpDate(d);
    out.push({ from: ms < s ? s : ms, to: me > e ? e : me, label: ZP_BLN[d.getMonth()] + (multiYear ? " '" + String(d.getFullYear()).slice(2) : '') });
  }
  return out;
}

function _kasCfNiceMax(v) {
  if (v <= 0) return 1;
  var mag = Math.pow(10, Math.floor(Math.log10(v)));
  var norm = v / mag;
  var nice = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10;
  return nice * mag;
}
function _kasCfFmtShort(v) {
  if (v >= 1e9) return 'Rp' + (v / 1e9).toFixed(1).replace('.0', '') + 'M';
  if (v >= 1e6) return 'Rp' + (v / 1e6).toFixed(1).replace('.0', '') + 'jt';
  if (v >= 1e3) return 'Rp' + (v / 1e3).toFixed(0) + 'rb';
  return 'Rp' + v.toFixed(0);
}

// ── VIEW 2/3: Donut kategori (per NAMA AKUN individual) ────────
// side: 'pengeluaran' (akun lawan dari sisi debit, dana KELUAR dari Kas&Bank)
//    atau 'pemasukan'  (akun lawan dari sisi kredit, dana MASUK ke Kas&Bank)
function _kasCfRenderDonut(side) {
  var container = document.getElementById('kas-cf-view-' + side);
  if (!container) return;
  var rows = _kasCfGetRows();

  var perAkun = {}; // akunId -> { nama, total, count }
  var grandTotal = 0;
  rows.forEach(function(r) {
    var isMasuk = _kasCfIsKasBank(r.akun_debit_id); // debit = Kas&Bank → uang MASUK
    if ((side === 'pemasukan' && !isMasuk) || (side === 'pengeluaran' && isMasuk)) return;
    var lawanId = isMasuk ? r.akun_kredit_id : r.akun_debit_id;
    var lawan = _kasAkunMap[lawanId];
    var nama = lawan ? lawan.nama : '(akun tak dikenal)';
    var n = r.nominal || r.debit || r.kredit || 0;
    if (!perAkun[lawanId]) perAkun[lawanId] = { nama: nama, total: 0, count: 0 };
    perAkun[lawanId].total += n;
    perAkun[lawanId].count += 1;
    grandTotal += n;
  });

  var list = Object.keys(perAkun).map(function(k) { return perAkun[k]; }).sort(function(a, b) { return b.total - a.total; });

  if (list.length === 0) {
    container.innerHTML = '<div style="text-align:center;color:var(--ink3);font-style:italic;font-size:13px;padding:40px 0">Belum ada data ' + side + ' bulan ini</div>';
    return;
  }

  list.forEach(function(item, i) { item.color = _KAS_CF_COLORS[i % _KAS_CF_COLORS.length]; item.pct = grandTotal ? (item.total / grandTotal * 100) : 0; });
  var terbesar = list[0];

  var canvasId = 'kas-cf-donut-' + side;
  var listHtml = list.map(function(item) {
    return '<div class="kas-cf-donut-row">' +
      '<div style="display:flex;align-items:center;gap:10px;min-width:0"><span class="kas-cf-dot" style="background:' + item.color + '"></span>' +
      '<span style="font-size:13px;color:var(--ink2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + item.nama + '</span></div>' +
      '<div style="text-align:right;flex-shrink:0"><div style="font-size:13px;font-weight:700">' + fmtRpFull(item.total) + '</div>' +
      '<div style="font-size:11px;color:var(--ink3)">' + item.count + 'x · ' + item.pct.toFixed(1) + '%</div></div>' +
    '</div>';
  }).join('');

  container.innerHTML =
    '<div style="text-align:center;margin-bottom:6px">' +
      '<div style="font-size:12px;color:var(--ink3)">Kategori ' + (side === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran') + ' Terbesar</div>' +
      '<div style="font-size:15px;font-weight:700;color:' + terbesar.color + '">' + terbesar.nama + '</div>' +
    '</div>' +
    '<div style="position:relative;height:190px;display:flex;align-items:center;justify-content:center">' +
      '<canvas id="' + canvasId + '" width="190" height="190" style="width:190px;height:190px"></canvas>' +
      '<div style="position:absolute;text-align:center;pointer-events:none">' +
        '<div style="font-size:11px;color:var(--ink3)">Total</div>' +
        '<div style="font-size:15px;font-weight:700">' + fmtRpFull(grandTotal) + '</div>' +
      '</div>' +
    '</div>' +
    '<div style="margin-top:14px">' + listHtml + '</div>';

  _kasCfDrawDonut(canvasId, list);
}

function _kasCfDrawDonut(canvasId, list) {
  var canvas = document.getElementById(canvasId);
  if (!canvas) return;
  var dpr = window.devicePixelRatio || 1;
  var size = 190;
  canvas.width  = size * dpr; canvas.height = size * dpr;
  var ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  var cx = size / 2, cy = size / 2, rOuter = size / 2 - 6, rInner = rOuter - 26;
  var total = list.reduce(function(s, i) { return s + i.total; }, 0);
  var start = -Math.PI / 2;
  list.forEach(function(item) {
    var frac = total ? item.total / total : 0;
    var end = start + frac * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx, cy, rOuter, start, end);
    ctx.arc(cx, cy, rInner, end, start, true);
    ctx.closePath();
    ctx.fillStyle = item.color;
    ctx.fill();
    start = end;
  });
}

function kasPopulatePickerList(listId, akunData) {
  var list = document.getElementById(listId);
  if (!list) return;
  var order = ['aset','kewajiban','modal','pendapatan','beban'];
  var grouped = {}; order.forEach(function(k){ grouped[k] = []; });
  akunData.forEach(function(a){ if (grouped[a.kelompok]) grouped[a.kelompok].push(a); });
  var html = '<div class="kas-akun-item" data-val="" onclick="kasPickerSelect(this)"><span style="color:var(--ink3)">— Pilih Akun —</span></div>';
  order.forEach(function(k) {
    if (!grouped[k].length) return;
    html += '<div class="kas-akun-group">' + kasKelompokLabel(k) + '</div>';
    var saldoMap = (k === 'aset') ? _kasGetSaldoMap() : null;
    grouped[k].forEach(function(a) {
      var label = _kasAkunLabel(a);
      var saldoHtml = '';
      var isKasBankAkun = saldoMap && akunFlag(a, 'kas');
      if (isKasBankAkun) {
        var s = saldoMap[a.id] || {d:0,k:0};
        var saldo = s.d - s.k;
        var saldoColor = saldo > 0 ? 'var(--ok)' : saldo < 0 ? 'var(--danger)' : 'var(--ink3)';
        var saldoFmt = (saldo < 0 ? '(' : '') + 'Rp' + Math.abs(saldo).toLocaleString('id-ID') + (saldo < 0 ? ')' : '');
        saldoHtml = '<span class="kas-akun-saldo" style="color:' + saldoColor + '">' + saldoFmt + '</span>';
      }
      html += '<div class="kas-akun-item" data-val="' + a.id + '" onclick="kasPickerSelect(this)">' + _kasAkunIkonHtml(a, true) + '<span class="kas-akun-nama">' + label + '</span>' + saldoHtml + '</div>';
    });
  });
  list.innerHTML = html;
}


function kasClosePicker(list) {
  if (!list) return;
  // Cleanup visualViewport listener
  if (list._vpHandler && window.visualViewport) {
    window.visualViewport.removeEventListener('resize', list._vpHandler);
    delete list._vpHandler;
  }
  // Cleanup modal scroll listener
  if (list._modalScrollEl && list._modalScrollHandler) {
    list._modalScrollEl.removeEventListener('scroll', list._modalScrollHandler);
    delete list._modalScrollEl;
    delete list._modalScrollHandler;
  }
  // Reset search & tampilkan semua item
  var inp = list.querySelector('.kas-akun-search');
  if (inp) inp.value = '';
  list.querySelectorAll('.kas-akun-item,.kas-akun-group').forEach(function(el) { el.style.display = ''; });
  var emp = list.querySelector('.kas-akun-empty');
  if (emp) emp.style.display = 'none';

  if (list.dataset.floated && list.parentNode === document.body) {
    var pickerId = list.id.replace('-list', '');
    var picker = document.getElementById(pickerId);
    if (picker && picker.parentNode && picker.parentNode.classList.contains('kas-akun-wrap')) {
      picker.parentNode.appendChild(list);
    }
    delete list.dataset.floated;
  }
  list.style.display = 'none';
}

// ─── KAS AKUN PICKER — FULL BOTTOM SHEET (aktif dipakai) ────────────────────
// Sheet naik dari bawah, search auto-fokus (keyboard langsung nongol tanpa
// perlu tap dulu), hasil di-grouping per kelompok — pola sama kayak pilih
// bank di BRImo. Dipakai SEMUA picker (Tambah & Edit) lewat 1 pintu masuk:
// _kasPickerDelegateInit → kasAkunPickerOpen(pickerId).
//
// Kelompok yang boleh muncul difilter dobel:
//  1. Sesuai tipe transaksi + posisi (debit/kredit) — _kasAllowedKelompok(),
//     atau predikat khusus buat tipe 'penarikan' (debit dikunci ke TUNAI).
//  2. Di dalam kelompok yang udah lolos filter #1, search box nyaring lagi
//     live sesuai ketikan.
var _kasAkunPickerCtx      = null; // {pickerId, targetId, isDebit, tipe}
var _kasAkunPickerVpHandler = null;

// ─── Terakhir digunakan — akun per konteks (tipe transaksi + posisi
// debit/kredit), disimpan di localStorage. Discoped per konteks karena
// kelompok yg boleh dipilih beda-beda per tipe (misal akun kredit buat
// "keluar" != akun kredit buat "masuk").
// [22 Sep 2026] UBAH urutan dari MRU (recency, terakhir dipakai duluan) jadi
// FREKUENSI (paling SERING dipakai duluan; kalau count sama, yang lebih baru
// dipakai menang sebagai tie-break). Format lama (array polos id urutan
// recency) otomatis dimigrasi pas kebaca pertama kali (dikasih bobot count
// menurun sesuai posisi lama), biar histori lama gak hilang/error. Interface
// _kasRecentAkunGet(ctx) tetap balikin array id max 4 sama kayak sebelumnya —
// kode render "Terakhir Digunakan" di bawah gak perlu diubah. ──────────
function _kasRecentAkunKey(ctx) {
  return 'kas_recent_akun_' + (ctx.tipe || '') + '_' + (ctx.isDebit ? 'd' : 'k');
}
function _kasRecentAkunMap(ctx) {
  var raw;
  try { raw = JSON.parse(localStorage.getItem(_kasRecentAkunKey(ctx)) || 'null'); }
  catch(e) { raw = null; }
  if (Array.isArray(raw)) {
    // Migrasi format lama (MRU array, index 0 = terbaru) -> map {id:{n,t}}.
    var migrated = {};
    raw.forEach(function(id, i) { migrated[String(id)] = { n: raw.length - i, t: Date.now() - i }; });
    return migrated;
  }
  return (raw && typeof raw === 'object') ? raw : {};
}
function _kasRecentAkunGet(ctx) {
  var map = _kasRecentAkunMap(ctx);
  return Object.keys(map)
    .sort(function(a, b) { return (map[b].n - map[a].n) || (map[b].t - map[a].t); })
    .slice(0, 4);
}
function _kasRecentAkunPush(ctx, id) {
  if (!ctx || !id) return;
  try {
    var key = _kasRecentAkunKey(ctx);
    var map = _kasRecentAkunMap(ctx);
    var k = String(id);
    var cur = map[k] || { n: 0, t: 0 };
    map[k] = { n: cur.n + 1, t: Date.now() };
    // Simpen maksimal 20 akun paling relevan (count tertinggi/terbaru) biar
    // localStorage gak numpuk akun yg cuma kepencet 1x bertahun-tahun lalu —
    // 4 yg ditampilin di UI tetap cukup diambil dari sini.
    var keys = Object.keys(map).sort(function(a, b) { return (map[b].n - map[a].n) || (map[b].t - map[a].t); });
    if (keys.length > 20) {
      var pruned = {};
      keys.slice(0, 20).forEach(function(kk) { pruned[kk] = map[kk]; });
      map = pruned;
    }
    localStorage.setItem(key, JSON.stringify(map));
  } catch(e) {}
}

function kasAkunPickerOpen(pickerId) {
  var picker = document.getElementById(pickerId);
  if (!picker) return;
  var targetId = picker.dataset.target;
  var isDebit  = pickerId.indexOf('debit') !== -1;
  var isEdit   = pickerId.indexOf('picker-edit-') === 0;
  var tipeEl   = document.getElementById(isEdit ? 'kas-edit-tipe' : 'kas-jrn-tipe');
  var tipe     = tipeEl ? tipeEl.value : '';
  _kasAkunPickerCtx = { pickerId: pickerId, targetId: targetId, isDebit: isDebit, tipe: tipe };

  _kasInjectSheets();

  // Judul sheet pinjem teks label form yang udah ada ("Beban / Tujuan
  // (Debit)" dst) biar konsisten sama konteks tipe transaksi aktif.
  var labelSourceId = isEdit
    ? (isDebit ? 'kas-edit-lbl-debit' : 'kas-edit-lbl-kredit')
    : (isDebit ? 'kas-lbl-debit' : 'kas-lbl-kredit');
  var labelSourceEl = document.getElementById(labelSourceId);
  var titleEl = document.getElementById('kas-akun-picker-title');
  if (titleEl) titleEl.textContent = (labelSourceEl && labelSourceEl.textContent.trim())
    ? labelSourceEl.textContent
    : (isDebit ? 'Pilih Akun Debit' : 'Pilih Akun Kredit');

  var sel = document.getElementById(targetId);
  var currentVal = sel ? sel.value : '';
  var searchEl = document.getElementById('kas-akun-picker-search');
  if (searchEl) searchEl.value = '';
  _kasAkunPickerRender('', currentVal);

  var overlay = document.getElementById('kas-akun-picker-overlay');
  var sheet   = document.getElementById('kas-sheet-akun-picker');
  if (overlay) overlay.classList.add('open');
  if (sheet)   sheet.classList.add('open');

  if (window.visualViewport) {
    _kasAkunPickerVpHandler = _kasAkunPickerReposition;
    window.visualViewport.addEventListener('resize', _kasAkunPickerVpHandler);
  }
  _kasAkunPickerReposition();

  // Auto-fokus search SETELAH animasi naik selesai — keyboard langsung
  // nongol, user bisa langsung ngetik tanpa nge-tap search dulu.
  setTimeout(function() {
    if (searchEl) searchEl.focus({ preventScroll: true });
    _kasAkunPickerReposition();
  }, 280);
}

function kasAkunPickerClose() {
  var overlay = document.getElementById('kas-akun-picker-overlay');
  var sheet   = document.getElementById('kas-sheet-akun-picker');
  if (sheet)   sheet.classList.remove('open');
  if (overlay) overlay.classList.remove('open');
  var searchEl = document.getElementById('kas-akun-picker-search');
  if (searchEl) searchEl.blur();
  if (sheet) sheet.style.bottom = '';
  if (_kasAkunPickerVpHandler && window.visualViewport) {
    window.visualViewport.removeEventListener('resize', _kasAkunPickerVpHandler);
    _kasAkunPickerVpHandler = null;
  }
  _kasAkunPickerCtx = null;
}

// Geser sheet naik biar nggak ketutup keyboard iOS — dvh CSS doang nggak
// cukup buat position:fixed (lihat RULES §5.5), jadi WAJIB visualViewport.
function _kasAkunPickerReposition() {
  var sheet = document.getElementById('kas-sheet-akun-picker');
  if (!sheet || !sheet.classList.contains('open') || !window.visualViewport) return;
  if (window.matchMedia && window.matchMedia('(min-width: 768px)').matches) return; // desktop: dialog tengah, ga perlu geser
  var vp   = window.visualViewport;
  var kbH  = Math.max(0, window.innerHeight - vp.height - vp.offsetTop);
  sheet.style.bottom    = kbH + 'px';
  sheet.style.maxHeight = Math.max(240, vp.height - 24) + 'px';
}

function kasAkunPickerFilter(q) {
  var sel = _kasAkunPickerCtx ? document.getElementById(_kasAkunPickerCtx.targetId) : null;
  _kasAkunPickerRender(q, sel ? sel.value : '');
}

// ─── PATUNGAN (SPLIT KREDIT) — khusus tipe "Uang Keluar" ───────────────
// Kalau saldo akun Kredit utama kurang dari nominal transaksi, user bisa
// nambah akun Kas/Bank lain buat nutup sisanya. Tiap split disimpen jadi
// baris `jurnal` terpisah pas Simpan (akun Debit sama, akun Kredit beda²,
// nominal beda² — total = nominal transaksi) — gak ada perubahan skema
// tabel `jurnal` sama sekali, tetep double-entry balanced per baris.
// Cakupan CUMA tipe 'keluar' — gak dipasang di Masuk/Jurnal Umum/dll
// karena gak relevan (gak ada kasus "kurang saldo" buat transaksi masuk).
let _kasSplitRows = []; // [{uid, akunId, nominal}]
let _kasSplitUid  = 0;
let _kasSplitPickCtx = null; // uid row yang lagi milih akun lewat sheet

function _kasSplitPrimaryInfo() {
  var nomEl   = document.getElementById('kas-jrn-nominal');
  var nominal = nomEl ? parseInt(nomEl.value, 10) || 0 : 0;
  var akunKId = document.getElementById('kas-jrn-akun-kredit').value;
  var akunK   = _kasAkunMap[akunKId];
  var primarySaldo = 0;
  if (akunK) {
    var s = _kasGetSaldoMap()[akunKId] || { d: 0, k: 0 };
    primarySaldo = s.d - s.k;
  }
  return { nominal: nominal, primarySaldo: primarySaldo };
}

function kasSplitEvaluate() {
  var wrap   = document.getElementById('kas-split-wrap');
  var warnEl = document.getElementById('kas-split-warn');
  var addBtn = document.getElementById('kas-split-add-btn');
  if (!wrap || !warnEl || !addBtn) return;
  var tipeEl = document.getElementById('kas-jrn-tipe');
  var tipe   = tipeEl ? tipeEl.value : '';

  if (tipe !== 'keluar') { wrap.style.display = 'none'; if (_kasSplitRows.length) _kasSplitRows = []; return; }

  var info = _kasSplitPrimaryInfo();
  if (!info.nominal || info.primarySaldo <= 0) {
    if (!_kasSplitRows.length) { wrap.style.display = 'none'; return; }
  }
  wrap.style.display = 'block';

  var splitTotal = _kasSplitRows.reduce(function(s, r) { return s + (r.nominal || 0); }, 0);
  var terkumpul  = Math.max(0, info.primarySaldo) + splitTotal;
  var sisa       = info.nominal - terkumpul;

  if (sisa > 0) {
    addBtn.style.display = 'inline-flex';
    warnEl.style.color = 'var(--danger)';
    warnEl.innerHTML = 'Saldo akun ini cuma <b>' + fmtRpFull(Math.max(0, info.primarySaldo)) + '</b>, kurang <b>' + fmtRpFull(sisa) + '</b>. Tambah akun lain buat nutup sisanya.';
  } else if (_kasSplitRows.length) {
    addBtn.style.display = 'none';
    warnEl.style.color = 'var(--ok)';
    warnEl.innerHTML = 'Semua nominal udah dialokasikan.';
  } else {
    addBtn.style.display = 'none';
    warnEl.textContent = '';
  }
}

function kasSplitRenderRows() {
  var listEl = document.getElementById('kas-split-rows');
  if (!listEl) return;
  if (!_kasSplitRows.length) { listEl.innerHTML = ''; return; }
  listEl.innerHTML = _kasSplitRows.map(function(r) {
    var akun  = _kasAkunMap[r.akunId];
    var label = akun ? ((akun.kode ? akun.kode + ' \u00b7 ' : '') + akun.nama) : '— Pilih Akun —';
    return '<div style="display:flex;align-items:center;gap:8px;margin-top:8px;padding:8px;border:1px solid var(--line);border-radius:10px">'
      + '<div style="flex:1;min-width:0">'
      + '<div class="kas-akun-picker kas-brimo-picker" style="margin-bottom:6px" onclick="kasSplitPickAkun(' + r.uid + ')">'
      + '<span style="display:inline-flex;align-items:center;gap:7px;min-width:0;' + (akun ? 'color:var(--ink)' : 'color:var(--ink3)') + '">' + (akun ? _kasAkunIkonHtml(akun, 'md') : '') + '<span class="kas-pk-txt">' + _kasAkEsc(label) + '</span></span>'
      + '<i class="ti ti-chevron-down" style="font-size:11px;margin-left:auto;flex-shrink:0"></i></div>'
      + '<input type="text" inputmode="numeric" class="kas-brimo-input" placeholder="Nominal"'
      + ' value="' + (r.nominal ? r.nominal.toLocaleString('id-ID') : '') + '"'
      + ' oninput="kasSplitNominalInput(' + r.uid + ', this)">'
      + '</div>'
      + '<button type="button" class="btn btn-sm" onclick="kasSplitRemoveRow(' + r.uid + ')" style="flex:none"><i class="ti ti-trash"></i></button>'
      + '</div>';
  }).join('');
}

function kasSplitAddRow() {
  _kasSplitRows.push({ uid: ++_kasSplitUid, akunId: '', nominal: 0 });
  kasSplitEvaluate();
  kasSplitRenderRows();
}

function kasSplitRemoveRow(uid) {
  _kasSplitRows = _kasSplitRows.filter(function(r) { return r.uid !== uid; });
  kasSplitEvaluate();
  kasSplitRenderRows();
}

// Sheet picker akun yang di-reuse dari Kas & Jurnal, TAPI list-nya di-override
// manual jadi cuma nampilin akun Kas & Bank yang saldo-nya CUKUP buat nutup
// sisa kekurangan saat itu — rekomendasi langsung, bukan nyuruh user nyari
// sendiri dari semua akun Aset (termasuk Mesin/Inventaris/Bahan Baku dkk).
function kasSplitPickAkun(uid) {
  var row = _kasSplitRows.find(function(r) { return r.uid === uid; });
  if (!row) return;
  _kasInjectSheets();
  _kasSplitPickCtx = uid;

  var info = _kasSplitPrimaryInfo();
  var lainTerpakai = _kasSplitRows.reduce(function(s, r) { return r.uid !== uid ? s + (r.nominal || 0) : s; }, 0);
  var butuh = Math.max(0, info.nominal - Math.max(0, info.primarySaldo) - lainTerpakai);

  var titleEl = document.getElementById('kas-akun-picker-title');
  if (titleEl) titleEl.textContent = 'Akun Kas/Bank (min. ' + fmtRpFull(butuh) + ')';

  var saldoMap  = _kasGetSaldoMap();
  var primaryId = document.getElementById('kas-jrn-akun-kredit').value;
  var kandidat  = Object.values(_kasAkunMap || {}).filter(function(a) {
    if (a.kelompok !== 'aset') return false;
    if (!akunFlag(a, 'kas')) return false;
    if (String(a.id) === String(primaryId)) return false; // udah dipake akun Kredit utama
    if (_kasSplitRows.some(function(r) { return r.uid !== uid && String(r.akunId) === String(a.id); })) return false; // udah dipake split lain
    var s = saldoMap[a.id] || { d: 0, k: 0 };
    return (s.d - s.k) >= butuh;
  }).sort(function(a, b) {
    var sa = saldoMap[a.id] || { d: 0, k: 0 }, sb = saldoMap[b.id] || { d: 0, k: 0 };
    return (sb.d - sb.k) - (sa.d - sa.k); // saldo paling gede direkomendasiin duluan
  });

  var listEl = document.getElementById('kas-akun-picker-list');
  listEl.innerHTML = kandidat.length
    ? kandidat.map(function(a) {
        var s = saldoMap[a.id] || { d: 0, k: 0 };
        var label = (a.kode ? a.kode + ' \u00b7 ' : '') + a.nama;
        return '<div class="kas-akun-item" data-val="' + a.id + '" onclick="kasSplitAkunSelected(\'' + a.id + '\')">'
          + _kasAkunIkonHtml(a) + '<span class="kas-akun-nama">' + label + '</span>'
          + '<span class="kas-akun-saldo" style="color:var(--ok)">' + fmtRpFull(s.d - s.k) + '</span></div>';
      }).join('')
    : '<div class="kas-akun-empty">Gak ada akun Kas/Bank lain yang saldo-nya cukup (min. ' + fmtRpFull(butuh) + ')</div>';

  var overlay  = document.getElementById('kas-akun-picker-overlay');
  var sheet    = document.getElementById('kas-sheet-akun-picker');
  var searchEl = document.getElementById('kas-akun-picker-search');
  if (searchEl) searchEl.style.display = 'none'; // list udah pre-filtered & pendek
  if (overlay) overlay.classList.add('open');
  if (sheet)   sheet.classList.add('open');
  _kasAkunPickerReposition();
}

function kasSplitAkunSelected(akunId) {
  var row = _kasSplitRows.find(function(r) { return r.uid === _kasSplitPickCtx; });
  if (row) row.akunId = akunId;
  var searchEl = document.getElementById('kas-akun-picker-search');
  if (searchEl) searchEl.style.display = ''; // balikin normal buat picker Debit/Kredit biasa
  _kasSplitPickCtx = null;
  kasAkunPickerClose();
  kasSplitEvaluate();
  kasSplitRenderRows();
}

// Dipanggil tiap ketik 1 digit — SENGAJA gak manggil kasSplitRenderRows()
// (yang nge-replace innerHTML seluruh baris, termasuk input yang lagi
// difokus → keyboard ke-drop tiap 1 digit). kasSplitEvaluate() sekarang cuma
// update teks warning/tombol, gak nyentuh DOM baris sama sekali — aman.
function kasSplitNominalInput(uid, el) {
  var row = _kasSplitRows.find(function(r) { return r.uid === uid; });
  if (!row) return;
  var raw = el.value.replace(/[^0-9]/g, '');
  var val = parseInt(raw, 10) || 0;

  // Cap ke saldo akun yang dipilih DAN ke sisa kekurangan yang beneran perlu
  // — gak mungkin ke-input lebih dari saldo (goal: gak ada akun jadi minus).
  var info = _kasSplitPrimaryInfo();
  var akun = _kasAkunMap[row.akunId];
  var saldoAkun = Infinity;
  if (akun) { var s = _kasGetSaldoMap()[row.akunId] || { d: 0, k: 0 }; saldoAkun = s.d - s.k; }
  var lainTerpakai = _kasSplitRows.reduce(function(s, r) { return r.uid !== uid ? s + (r.nominal || 0) : s; }, 0);
  var sisaButuh = Math.max(0, info.nominal - Math.max(0, info.primarySaldo) - lainTerpakai);
  var cap = Math.min(saldoAkun, sisaButuh);
  if (val > cap) val = Math.max(0, cap);

  row.nominal = val;
  el.value = val ? val.toLocaleString('id-ID') : '';
  kasSplitEvaluate();
}

// Kelompok yang diizinkan buat konteks picker yang lagi aktif.
// Return { special:'penarikan' } buat kasus predikat khusus, atau
// { kelompok:[...] } buat kasus biasa, atau null = semua kelompok boleh.
function _kasAkunPickerAllowed() {
  if (!_kasAkunPickerCtx) return null;
  if (_kasAkunPickerCtx.tipe === 'penarikan') return { special: 'penarikan' };
  var rule = _kasAllowedKelompok(_kasAkunPickerCtx.tipe);
  if (!rule) return null;
  return { kelompok: _kasAkunPickerCtx.isDebit ? rule.debit : rule.kredit };
}

function _kasAkunPickerRender(q, currentVal) {
  var listEl = document.getElementById('kas-akun-picker-list');
  if (!listEl) return;
  var allowed  = _kasAkunPickerAllowed();
  var akunList = Object.values(_kasAkunMap || {}).filter(function(a) { return !a.virtual; });   // akun virtual (_KAS_VIRT, hanya untuk tampilan arus kas Buku Pribadi) bukan akun sungguhan: tidak boleh dipilih
  if (allowed && allowed.special === 'penarikan') {
    akunList = akunList.filter(function(a) {
      var isTunai   = akunIsTunai(a);
      var isKasBank = akunIsKas(a);
      return _kasAkunPickerCtx.isDebit ? isTunai : (isKasBank && !isTunai);
    });
  } else if (allowed && allowed.kelompok) {
    akunList = akunList.filter(function(a) { return allowed.kelompok.indexOf(a.kelompok) !== -1; });
  }
  if (_kasAkunPickerCtx) {
    var _isEdit = _kasAkunPickerCtx.pickerId.indexOf('picker-edit-') === 0;
    var _tp = _kasAkunPickerCtx.tipe;
    if (_tp === 'prive' || _tp === 'modal') {   // transfer: hanya Kas & Bank, tepat di bukunya (Prive: debit Pribadi / kredit Usaha; Modal sebaliknya)
      akunList = akunList.filter(function(a) { return _kasAkunBolehTransfer(a, _tp, _kasAkunPickerCtx.isDebit ? 'debit' : 'kredit'); });
    } else {
      var _bk = _kasBukuPicker(_isEdit);
      var _terpandu = !_isEdit && (_tp === 'masuk' || _tp === 'keluar' || _tp === 'pinjaman' || _tp === 'bayar_pinjaman');
      akunList = akunList.filter(function(a) { return _kasAkunBolehBuku(a, _bk) && !(_terpandu && a.peran); });
      if (_tp === 'keluar' && !_kasAkunPickerCtx.isDebit) akunList = akunList.filter(function(a) { return a.kelompok !== 'kewajiban' || Number(a.limit_kredit) > 0; });
    }
  }
  q = (q || '').toLowerCase().trim();
  if (q) {
    akunList = akunList.filter(function(a) {
      return ((a.kode ? a.kode + ' ' : '') + a.nama).toLowerCase().indexOf(q) !== -1;
    });
  }
  var order = ['aset','kewajiban','modal','pendapatan','beban'];
  var grouped = {}; order.forEach(function(k) { grouped[k] = []; });
  akunList.forEach(function(a) { if (grouped[a.kelompok]) grouped[a.kelompok].push(a); });
  order.forEach(function(k) { grouped[k].sort(function(a,b) { return (a.kode||'').localeCompare(b.kode||''); }); });

  var saldoMap = _kasGetSaldoMap();

  // Item builder dipakai bareng buat section "Terakhir Digunakan" & grup biasa,
  // biar tampilan (saldo, active-state) konsisten di kedua tempat.
  function _itemHtml(a) {
    var label    = (a.kode ? a.kode + ' \u00b7 ' : '') + a.nama;
    var isActive = String(a.id) === String(currentVal);
    var saldoHtml = '';
    var isKasBankAkun = akunFlag(a, 'kas');
    if (isKasBankAkun) {
      var s = saldoMap[a.id] || { d: 0, k: 0 };
      var saldo = s.d - s.k;
      var col   = saldo > 0 ? 'var(--ok)' : saldo < 0 ? 'var(--danger)' : 'var(--ink3)';
      var fmt   = (saldo < 0 ? '(' : '') + 'Rp' + Math.abs(saldo).toLocaleString('id-ID') + (saldo < 0 ? ')' : '');
      saldoHtml = '<span class="kas-akun-saldo" style="color:' + col + '">' + fmt + '</span>';
    }
    var lim = (a.kelompok === 'kewajiban') ? Number(a.limit_kredit) || 0 : 0;   // akun berlimit (mis. S-PAYLATER): tampilkan sisa limit = limit − terpakai
    if (lim > 0) {
      var sl = saldoMap[a.id] || { d: 0, k: 0 }, sisa = lim - (sl.k - sl.d);
      saldoHtml = '<span class="kas-akun-saldo" style="color:' + (sisa > 0 ? 'var(--ok)' : 'var(--danger)') + '">Sisa ' + (sisa < 0 ? '(' : '') + 'Rp' + Math.abs(sisa).toLocaleString('id-ID') + (sisa < 0 ? ')' : '') + '</span>';
    }
    return '<div class="kas-akun-item' + (isActive ? ' active' : '') + '" data-val="' + a.id + '" onclick="kasAkunPickerSelectItem(this)">'
      + _kasAkunIkonHtml(a) + '<span class="kas-akun-nama">' + label + '</span>' + saldoHtml + '</div>';
  }

  var html = '';

  // "Terakhir Digunakan" — cuma pas search kosong, ambil dari MRU localStorage,
  // disaring lagi biar cuma akun yg masih valid/boleh muncul di konteks ini.
  if (!q && _kasAkunPickerCtx) {
    var recentIds = _kasRecentAkunGet(_kasAkunPickerCtx);
    var akunById = {}; akunList.forEach(function(a) { akunById[String(a.id)] = a; });
    var recentAkun = recentIds.map(function(id) { return akunById[String(id)]; }).filter(Boolean);
    if (recentAkun.length) {
      html += '<div class="zhist-sec"><div class="kas-akun-group"><i class="ti ti-clock" style="font-size:11px"></i> Terakhir Digunakan</div>';
      recentAkun.forEach(function(a) { html += _itemHtml(a); });
      html += '</div>';
    }
  }

  order.forEach(function(k) {
    if (!grouped[k].length) return;
    html += '<div class="kas-akun-group">' + kasKelompokLabel(k) + '</div>';
    grouped[k].forEach(function(a) { html += _itemHtml(a); });
  });
  var _kosongTransfer = _kasAkunPickerCtx && (_kasAkunPickerCtx.tipe === 'prive' || _kasAkunPickerCtx.tipe === 'modal') && !q;
  listEl.innerHTML = html || (_kosongTransfer
    ? '<div class="kas-akun-empty">Belum ada akun Kas &amp; Bank untuk sisi ini. Tandai jenis akunnya sebagai Kas &amp; Bank di Kelola Akun › Jenis Akun.</div>'
    : '<div class="kas-akun-empty">Tidak ditemukan</div>');
}

function kasAkunPickerSelectItem(item) {
  if (!_kasAkunPickerCtx) return;
  var val = item.dataset.val;
  _kasRecentAkunPush(_kasAkunPickerCtx, val);
  var sel = document.getElementById(_kasAkunPickerCtx.targetId);
  if (sel) { sel.value = val; sel.dispatchEvent(new Event('change')); }
  var lbl = document.getElementById(_kasAkunPickerCtx.pickerId + '-label');
  if (lbl) {
    // ikon + "kode · nama" dari data akun (bukan dari teks item, supaya inisial ikon tidak ikut terbaca); warna ikut parent (.kas-brimo-picker vs .kas-akun-picker)
    _kasSetPickerLabel(lbl, _kasAkunMap[val] || null);
  }
  kasAkunPickerClose();
}

// ─── KAS AKUN PICKER — INLINE FLOATING DROPDOWN (LEGACY, sudah tidak
// dipanggil — lihat _kasPickerDelegateInit yang sekarang nembak
// kasAkunPickerOpen di atas. Dibiarin dulu, bukan dihapus, biar
// perubahan ini minim risiko; bisa dibersihin sesi berikutnya kalau
// sheet baru di atas udah kebukti stabil.) ──────────────────────────
// Ganti pendekatan bottom-sheet penuh (dark overlay, 60vh dari bawah layar)
// ke dropdown kecil yang nempel LANGSUNG DI ATAS trigger picker.
//
// Kenapa SELALU di atas (tidak auto-detect atas/bawah seperti versi lama):
// trigger "Pilih Akun" ada di dalam form yang posisinya tepat di atas keyboard
// begitu keyboard muncul — taruh dropdown di bawah trigger = pasti ketutup
// keyboard. Taruh di atas = posisinya konsisten, tidak pernah loncat.
//
// Select tetap pakai pointerdown (bukan click) — root cause bug "harus tutup
// keyboard dulu baru bisa pilih": search input di atas list masih fokus
// (keyboard aktif) saat item di-tap. Di iOS Safari, tap yang menyebabkan
// input lain blur akan memproses blur (nutup keyboard) LEBIH DULU, dan itu
// membatalkan event 'click' di tap pertama — baru tap ke-2 (setelah keyboard
// beneran nutup) yang click-nya kepicu. pointerdown terjadi sebelum blur
// diproses, jadi selection langsung sukses di 1 tap. Sama pola dengan
// trigger picker (lihat _kasPickerDelegateInit).


// Baris grouped (ASET/KEWAJIBAN/dst) — ditampilkan saat search kosong.


// Attach pointerdown select handler ke setiap item yang lagi tampil di list.
// Dipanggil ulang tiap kali innerHTML list di-render (buka pertama & tiap filter).


// Filter live saat ngetik. Search kosong → grouped view (semua akun).
// Search terisi → flat, MAKSIMAL 5 hasil paling cocok, tanpa header grup.

// Hitung ulang posisi & tinggi panel — SELALU di atas trigger picker, DAN
// SELALU di dalam batas viewport yang benar-benar keliatan (di atas keyboard).
//
// Root cause "masih ketutup keyboard": versi sebelumnya cuma ngitung posisi
// dari rect.top picker, tanpa pernah cek ulang terhadap batas bawah visual
// viewport (window.visualViewport.offsetTop + height = tepi atas keyboard).
// Di iOS, fix keyboard-push di app.js (_applyKeyboardOffset) CUMA jalan buat
// .modal-overlay.open — kas-brimo-sheet (sheet mobile ini) TIDAK ikut
// digeser. Jadi kalau keyboard makan banyak ruang, dropdown yang cuma
// ngukur dari trigger bisa tetap nongol lebih rendah dari tepi keyboard.
//
// Fix: docking bottom-edge panel ke MIN(posisi di atas trigger, batas atas
// keyboard) — jadi dropdown gak akan PERNAH melewati/ketutup keyboard, apa
// pun posisi triggernya.





function kasPickerSelect(item) {
  if (event) { event.stopPropagation(); event.preventDefault(); }
  var list = item.closest('.kas-akun-list');
  if (!list) return;
  var pickerId = list.id.replace('-list', '');
  var picker   = document.getElementById(pickerId);
  if (!picker) return;
  var targetId = picker.dataset.target;
  var val      = item.dataset.val;
  // Update hidden select
  var sel = document.getElementById(targetId);
  if (sel) { sel.value = val; sel.dispatchEvent(new Event('change')); }
  // Update picker label (ikon + kode · nama dari data akun)
  _kasSetPickerLabel(document.getElementById(pickerId + '-label'), val ? _kasAkunMap[val] : null);
  // Tandai aktif
  list.querySelectorAll('.kas-akun-item').forEach(function(el){ el.classList.remove('active'); });
  item.classList.add('active');
  // Tutup list
  list.style.display = 'none';
}

// Label diambil dari _kasAkunMap (format sama dgn sheet picker: "kode · nama"), BUKAN dari elemen
// `<pickerId>-list`: picker di modal Edit tidak punya -list (pakai sheet), jadi dulu labelnya
// nyangkut "— Pilih Akun —" padahal select sudah terisi. -list (kalau ada, mis. picker BRImo)
// cuma dipakai buat menandai item aktif.
function kasSyncPickerLabel(pickerId, selectId) {
  var sel = document.getElementById(selectId);
  var picker = document.getElementById(pickerId);
  if (!sel || !picker) return;
  var val = sel.value;
  var list = document.getElementById(pickerId + '-list');
  var lbl  = document.getElementById(pickerId + '-label');
  if (list) {
    list.querySelectorAll('.kas-akun-item').forEach(function(el){
      el.classList.toggle('active', !!val && el.dataset.val === val);
    });
  }
  if (!lbl) return;
  _kasSetPickerLabel(lbl, val ? _kasAkunMap[val] : null);
}

// ── Frekuensi cicilan show/hide bln_cicilan ──────────────────────────────────
function kasPjmFrekuensiChange(val, prefix) {
  var blnWrap  = document.querySelector('.' + prefix + '-bln-wrap');
  var lblCicil = document.querySelector('.' + prefix + '-cicilan-lbl');
  if (blnWrap)  blnWrap.style.display  = (val === 'tahunan') ? '' : 'none';
  if (lblCicil) lblCicil.textContent   = (val === 'tahunan') ? 'Cicilan/Tahun (opsional)' : 'Cicilan/Bulan (opsional)';
  kasPjmAutoJatuhTempo(prefix);
}

function kasPjmAutoJatuhTempo(prefix) {
  // Ambil nilai dari prefix yang benar (kas-pjm atau kas-edit-pjm)
  var tglMulaiId  = (prefix === 'kas-pjm') ? 'kas-jrn-tgl' : 'kas-edit-tgl';
  var tenorId     = prefix + '-tenor';
  var tglCicilanId= prefix + '-tgl-cicilan';
  var frekuensiId = prefix + '-frekuensi';
  var jatuhTempoId= prefix + '-jatuh-tempo';

  var tglMulai   = document.getElementById(tglMulaiId)   ? document.getElementById(tglMulaiId).value   : '';
  var tenor      = parseInt(document.getElementById(tenorId)     ? document.getElementById(tenorId).value     : '') || 0;
  var tglCicilan = parseInt(document.getElementById(tglCicilanId)? document.getElementById(tglCicilanId).value: '') || 0;
  var frekuensi  = document.getElementById(frekuensiId)  ? document.getElementById(frekuensiId).value   : 'bulanan';
  var jtEl       = document.getElementById(jatuhTempoId);

  if (!tglMulai || !tenor || !tglCicilan || !jtEl) return;

  var d = new Date(tglMulai);
  if (isNaN(d.getTime())) return;

  // Hitung target bulan & tahun tanpa menyentuh tanggal dulu
  // (setMonth pada tanggal 29-31 bisa overflow ke bulan berikutnya di JS)
  var targetYear  = d.getFullYear();
  var targetMonth = d.getMonth(); // 0-indexed

  if (frekuensi === 'tahunan') {
    targetYear += tenor;
  } else {
    targetMonth += tenor;
    // Normalize overflow (mis: bulan 13 → tahun+1 bulan 1)
    while (targetMonth > 11) { targetMonth -= 12; targetYear++; }
  }

  // Clamp tanggal ke max hari di target bulan
  var maxDay = new Date(targetYear, targetMonth + 1, 0).getDate();
  var targetDay = Math.min(tglCicilan, maxDay);

  // Format YYYY-MM-DD untuk input date
  var yyyy = targetYear;
  var mm   = String(targetMonth + 1).padStart(2, '0');
  var dd   = String(targetDay).padStart(2, '0');
  jtEl.value = yyyy + '-' + mm + '-' + dd;
}

// ── Custom Tipe Picker (modal Edit desktop) ──────────────────────────────────
var _KAS_TIPE_META = {
  jurnal:         { label:'Jurnal Umum',     icon:'ti-pencil'          },
  bayar_pinjaman: { label:'Bayar Pinjaman',  icon:'ti-credit-card'     },
  pinjaman:       { label:'Pinjaman',        icon:'ti-building-bank'   },
  keluar:         { label:'Uang Keluar',     icon:'ti-arrow-up-right'  },
  masuk:          { label:'Uang Masuk',      icon:'ti-arrow-down-left' },
  penarikan:      { label:'Penarikan Tunai', icon:'ti-cash-banknote'   }
};

function kasSyncTipePicker(tipe) {
  var picker = document.getElementById('kas-edit-tipe-picker');
  if (!picker) return;
  var meta = _KAS_TIPE_META[tipe];
  if (!meta) return;
  var iconEl = picker.querySelector('.kas-tipe-picker-icon');
  var lblEl  = picker.querySelector('.kas-tipe-picker-lbl');
  if (iconEl) { iconEl.innerHTML = '<i class="ti ' + meta.icon + '"></i>'; }
  if (lblEl)  { lblEl.textContent = meta.label; lblEl.style.color = 'var(--ink)'; }
}

function kasToggleTipePicker(anchor) {
  // Tutup jika sudah ada portal tipe
  var existing = document.getElementById('_kas-tipe-portal');
  if (existing) { existing.remove(); anchor.querySelector('.ti-chevron-down').style.transform = ''; return; }

  var rect = anchor.getBoundingClientRect();
  var portal = document.createElement('div');
  portal.id = '_kas-tipe-portal';
  portal.style.cssText = 'position:fixed;z-index:9999;background:var(--cream2);border:1.5px solid var(--ovl-0_1);border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,0.15);min-width:' + Math.max(rect.width, 190) + 'px;overflow:hidden;';

  // Posisi: muncul ke bawah, atau ke atas kalau dekat bawah layar
  var spaceBelow = window.innerHeight - rect.bottom;
  var menuH = 6 * 40; // estimasi 6 item x 40px
  if (spaceBelow < menuH + 8) {
    portal.style.bottom = (window.innerHeight - rect.top + 4) + 'px';
    portal.style.top = 'auto';
  } else {
    portal.style.top = (rect.bottom + 4) + 'px';
  }
  portal.style.left = rect.left + 'px';

  // "Sering & Terakhir Digunakan" — dropdown ini item-nya cuma 6 & selalu
  // full ditampilin (gak ada search), jadi top dipakai buat NGURUTIN ke atas,
  // bukan disisipin dobel kayak picker lain. (27 Sep 2026)
  var _tipeKeys = Object.keys(_KAS_TIPE_META);
  var _tipeTop = zHistTop('kas_tipe', _tipeKeys.length).filter(function(k) { return _KAS_TIPE_META[k]; });
  var _tipeOrdered = _tipeTop.concat(_tipeKeys.filter(function(k) { return _tipeTop.indexOf(k) === -1; }));

  _tipeOrdered.forEach(function(val) {
    var m = _KAS_TIPE_META[val];
    var item = document.createElement('div');
    item.className = 'kas-tipe-portal-item';
    item.innerHTML = '<i class="ti ' + m.icon + '"></i><span>' + m.label + '</span>';
    item.addEventListener('click', function() {
      zHistPush('kas_tipe', val); // riwayat sering/terakhir dipakai
      document.getElementById('kas-edit-tipe').value = val;
      kasSyncTipePicker(val);
      portal.remove();
      anchor.querySelector('.ti-chevron-down').style.transform = '';
      kasOnEditTipeChange();
    });
    portal.appendChild(item);
  });

  document.body.appendChild(portal);
  anchor.querySelector('.ti-chevron-down').style.transform = 'rotate(180deg)';

  // Tutup saat klik luar
  setTimeout(function() {
    document.addEventListener('click', function _closeTipe(e) {
      if (!portal.contains(e.target) && e.target !== anchor) {
        portal.remove();
        if (anchor.querySelector) anchor.querySelector('.ti-chevron-down').style.transform = '';
      }
      document.removeEventListener('click', _closeTipe);
    });
  }, 10);
}

// Reset picker saat modal dibuka untuk transaksi baru
var _kasOrigShowModal = window.showModal;
if (_kasOrigShowModal) {
  window.showModal = function(id) {
    _kasOrigShowModal(id);
    if (id === 'modal-kas-transaksi') {
      // Cek apakah form baru (bukan edit)
      setTimeout(function() {
        var kasId = document.getElementById('kas-edit-id');
        if (kasId && !kasId.value) {
          ['picker-edit-debit','picker-edit-kredit'].forEach(function(pid) {
            var lbl = document.getElementById(pid + '-label');
            if (lbl) { lbl.textContent = '— Pilih Akun —'; lbl.style.color = 'var(--ink3)'; }
            var list = document.getElementById(pid + '-list');
            if (list) { list.querySelectorAll('.kas-akun-item').forEach(function(el){ el.classList.remove('active'); }); }
          });
        }
      }, 30);
    }
  };
}

// Close listener dipindah ke unified handler di bawah

// scroll listener: handled by unified handler in app.js

// ─── ENSURE FLEX LAYOUT — sama persis pola JP ────────────────
function _kasEnsureFlexLayout() {
  var pg = document.getElementById('page-kas');
  if (!pg || !pg.classList.contains('active')) return;

  document.body.classList.add('kas-active');
  _kasSetCardHeight();
}

function _kasSetCardHeight() {
  var pg = document.getElementById('page-kas');
  if (!pg || !pg.classList.contains('active')) return;

  var card = document.getElementById('kas-jurnal-card');
  if (!card) return;

  requestAnimationFrame(function() {
    var cardTop = card.getBoundingClientRect().top;
    var winH    = (window.visualViewport ? window.visualViewport.height : window.innerHeight);
    var newH    = winH - cardTop;
    if (newH > 100) {
      card.style.height    = newH + 'px';
      card.style.minHeight = newH + 'px';
      card.style.maxHeight = newH + 'px';
      card.style.flex      = 'none';
      card.style.overflow  = 'hidden';
    }
  });
}

// Re-kalkulasi card height setiap kali top-bar collapse/expand selesai (0.25s transition)
(function() {
  var _kasTopBar = document.getElementById('kas-top-bar');
  if (!_kasTopBar) return;
  _kasTopBar.addEventListener('transitionend', function(e) {
    if (e.propertyName === 'max-height') {
      // Tunggu satu frame lagi agar DOM settle
      setTimeout(_kasSetCardHeight, 16);
      setTimeout(_kasRelockAkun, 16);      // 12 Okt 2026: tab Kelola Akun ikut dihitung ulang
    }
  });
})();
window.addEventListener('resize', function() {
  var pg = document.getElementById('page-kas');
  if (pg && pg.classList.contains('active')) _kasEnsureFlexLayout();
});

window.addEventListener('orientationchange', function() {
  var pg = document.getElementById('page-kas');
  if (!pg || !pg.classList.contains('active')) return;
  setTimeout(_kasEnsureFlexLayout, 300);
  setTimeout(_kasRelockAkun, 320);
});

// ─── HOOK zenot:page ─────────────────────────────────────────
document.addEventListener('zenot:page', function(e) {
  // Bersihkan kas-active saat navigasi ke halaman lain
  if (e.detail.page !== 'kas') {
    document.body.classList.remove('kas-active');
    return;
  }
  setTimeout(_kasEnsureFlexLayout, 60);
  setTimeout(function() {
    var tb = document.getElementById('kas-top-bar');
    if (tb) tb.classList.remove('kas-topbar-collapsed');
  }, 60);
  // Reload data otomatis saat navigasi ke halaman ini (debounce 250ms)
  clearTimeout(window._kasReloadTimer);
  window._kasReloadTimer = setTimeout(loadKasJurnal, 250);
});

// ─── SWIPE GESTURE — collapse kas-top-bar di semua touch mobile ──
(function() {
  var _mq = window.matchMedia('(hover: none) and (pointer: coarse)');
  function _kasInitSwipe() {
    if (!_mq.matches) return;
    var topBar      = document.getElementById('kas-top-bar');
    var stickyHdr   = document.getElementById('kas-sticky-header');
    var summary     = document.querySelector('#kas-panel-jurnal .kas-summary');
    if (!topBar) return;
    // Swipe di top-bar sendiri
    initSwipeCollapse(topBar, topBar, 50, 'kas-topbar-collapsed');
    // Swipe di sticky header dalam card juga bisa expand/collapse
    if (stickyHdr) initSwipeCollapse(stickyHdr, topBar, 50, 'kas-topbar-collapsed');
    // Swipe di summary juga
    if (summary) initSwipeCollapse(summary, topBar, 50, 'kas-topbar-collapsed');
    // Ikon Pribadi, tab Cashflow: top-bar yang menciut dibuka lagi dengan 2x usap cepat ke bawah di kotak Cashflow (tab ini tidak punya zona usap lain)
    var cfCard = document.querySelector('#kas-panel-cashflow .card');
    if (cfCard && window.ZENOT_PRIBADI) _kasSwipeBawah2x(cfCard, topBar);
  }
  function _kasSwipeBawah2x(zone, topBar) {
    if (zone._kasSwipe2x) return;
    zone._kasSwipe2x = true;
    var y0 = 0, x0 = 0, lacak = false, terakhir = 0;
    zone.addEventListener('touchstart', function(e) {
      if (e.target.closest('button')) return;
      y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; lacak = true;
    }, { passive: true });
    zone.addEventListener('touchend', function(e) {
      if (!lacak) return;
      lacak = false;
      var dy = e.changedTouches[0].clientY - y0, dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > Math.abs(dy) || dy < 50) return;   // hanya usapan ke bawah yang cukup panjang
      var kini = Date.now();
      if (kini - terakhir < 700) { topBar.classList.remove('kas-topbar-collapsed'); terakhir = 0; }
      else terakhir = kini;
    }, { passive: true });
  }
  setTimeout(_kasInitSwipe, 300);
  document.addEventListener('zenot:page', function(e) {
    if (e.detail.page !== 'kas') return;
    setTimeout(function() {
      var tb = document.getElementById('kas-top-bar');
      if (tb) tb.classList.remove('kas-topbar-collapsed');
      _kasInitSwipe();
    }, 80);
  });
})();

// ─── SCROLL-TO-COLLAPSE di tab Laporan & Akun (semua mode: HP, landscape, laptop) ──
(function() {
  function _kasScrollCollapseInit(panelId) {
    var panel  = document.getElementById(panelId);
    var topBar = document.getElementById('kas-top-bar');
    if (!panel || !topBar || panel._kasCollapseInited) return;
    panel._kasCollapseInited = true;
    var _lastY = 0;
    panel.addEventListener('scroll', function() {
      var y = panel.scrollTop;
      if (y > 40 && y > _lastY) {
        topBar.classList.add('kas-topbar-collapsed');
      } else if (y < _lastY || y <= 40) {
        topBar.classList.remove('kas-topbar-collapsed');
      }
      _lastY = y;
    }, { passive: true });
  }
  function _kasAkunInitScroll() {
    _kasScrollCollapseInit('kas-panel-akun');
    _kasScrollCollapseInit('kas-panel-laporan');
  }
  document.addEventListener('zenot:page', function(e) {
    if (e.detail.page !== 'kas') return;
    setTimeout(function() {
      var tb = document.getElementById('kas-top-bar');
      if (tb) tb.classList.remove('kas-topbar-collapsed');
      _kasAkunInitScroll();
    }, 80);
  });
  setTimeout(_kasAkunInitScroll, 300);
})();
