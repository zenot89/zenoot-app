

// ─── HUTANG-SUPPLIER.JS — Bon barang ke supplier + Master Barang ───
// Modul BERDIRI SENDIRI (tidak share fungsi/CSS dengan kas.js atau gadag.js —
// pelajaran dari insiden kas/gadag: modul terpisah = fix satu modul gak bisa
// ngerusak modul lain). Satu-satunya titik singgung ke luar:
//   1. Pas user bayar → insert 1 baris ke tabel `jurnal` (tipe 'keluar'),
//      kolom PERSIS sama kayak yang dipakai kas.js, tapi logic/validasi
//      ditulis ulang sendiri (bukan manggil fungsi internal kas.js).
//   2. Master Barang → katalog_produk diambil dari tabel `produk` (dropdown,
//      read-only, gak nulis balik ke situ).
//
// Konsep 2 tab:
//   - "Bon"           : transaksi ambil barang (utang), item-nya WAJIB pilih
//                       dari Master Barang milik supplier yang sama.
//   - "Master Barang" : katalog SKU Induk (gua) × Varian Warna × Nama versi
//                       Supplier × Harga per Lusin — harga beda per supplier,
//                       jadi 1 baris master = 1 kombinasi supplier+barang.
//
// Tabel: hutang_supplier, hutang_barang, hutang_bon, hutang_bon_item,
// hutang_pembayaran (lihat migration SQL terpisah).
// hutang_bon_item.qty_diterima (numeric, nullable, ditambah manual 6 Sep
// 2026 — ALTER TABLE hutang_bon_item ADD COLUMN qty_diterima numeric;):
// qty yang BENERAN diterima per item pas "Barang Diterima" (lihat
// hsOpenTerimaBarang/hsSimpanTerimaBarang). null = belum pernah dicek;
// beda dari `qty` (qty dipesan) = supplier kirim kurang dari pesanan.

// ─── LOGO ZENOOT (bulat) buat header PDF — di-preload sekali jadi dataURL
// pas modul ke-load, biar pas tombol "Export PDF" dipencet gak nunggu
// fetch dulu (biasanya udah keburu selesai). File sama persis kayak yang
// dipakai di sidebar (assets/img/logo.png, transparan, bentuk bulat).
var _hsLogoDataUrl = null;
var _hsLogoReady = fetch('assets/img/logo.png').then(function(r){ return r.blob(); }).then(function(blob){
  return new Promise(function(resolve) {
    var reader = new FileReader();
    reader.onload = function(){ _hsLogoDataUrl = reader.result; resolve(_hsLogoDataUrl); };
    reader.onerror = function(){ resolve(null); };
    reader.readAsDataURL(blob);
  });
}).catch(function(){ return null; });

document.getElementById('page-hutang-supplier').innerHTML = `
  <style>
    /* Modul ini dulu punya tema "notebook" sendiri (cream/Comic Neue, samain
       kayak Gadag) — udah dicabut 3 Sep 2026, sekarang murni ikut variabel
       GLOBAL (--ink/--cream/--f dkk dari style.css / tema default app),
       gak di-override lagi di scope ini. */
    #page-hutang-supplier {
      background: var(--cream); color: var(--ink);
    }

    /* Full-height chain, pola sama persis kayak #page-gadag — biar panel
       (Bon/Master Barang) scroll internal sendiri2, bukan ngedorong tinggi
       seluruh layar. 'hutang-supplier' udah terdaftar di fullHeightPages
       (app.js) jadi .content udah flex-column duluan; tinggal sambungin. */
    #page-hutang-supplier.active { display:flex !important; flex-direction:column !important; }
    #page-hutang-supplier { flex:1 1 0; min-height:0; height:100%; padding:10px; box-sizing:border-box; overflow:hidden; }
    #hs-hdr-row, #hs-supplier-row, .hs-toolbar { flex-shrink:0; }
    #hs-panels-wrap { flex:1 1 0; min-height:0; display:flex; flex-direction:column; }
    .hs-panel { display:none; min-height:0; }
    /* overflow-x:hidden WAJIB eksplisit di sini — kalau cuma overflow-y:auto
       yang di-set, browser otomatis ngitung overflow-x jadi 'auto' juga
       (CSS spec), jadi begitu ada child (tabel) sedikit aja lebih lebar dari
       panel, SELURUH panel (termasuk switcher supplier di atas tabel) ikut
       jadi scrollable ke samping — itu penyebab "geser-geser" yang dikeluhin
       di Master Barang HP, 25 Agu 2026. */
    .hs-panel.active { display:flex; flex-direction:column; flex:1 1 0; min-height:0; overflow-y:auto; overflow-x:hidden; }

    /* ── Header: judul panel + dropdown menu (desktop) / dot notch (mobile) ── */
    #hs-hdr-row { display:flex; align-items:center; justify-content:space-between; margin-bottom:10px; flex-wrap:nowrap; gap:8px; }
    #hs-hdr-left { display:flex; align-items:center; gap:6px; min-width:0; flex:1 1 auto; overflow:hidden; }
    #hs-hdr-refresh { flex:none; background:none; border:none; padding:2px; cursor:pointer; font-size:20px; line-height:1; color:var(--ink); }
    #hs-hdr-icon { font-size:20px; flex:none; }
    #hs-hdr-heading { font-size:20px; font-weight:800; letter-spacing:.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-width:0; }
    /* ── Menu navigasi desktop: tab bar mendatar (ganti dropdown lama, pola
       sama persis kayak Gadag Overview) — cuma dipake di layar lebar; mobile
       tetep pake hs-page-dots (lihat media query max-width:900px di bawah,
       .hs-menu-wrap di-hide di sana). ── */
    .hs-menu-wrap { display:flex; align-items:center; gap:18px; flex:none; }
    .hs-tab-btn {
      background:none; border:none; border-bottom:2px solid transparent;
      padding:4px 1px 8px; font-family:var(--f); font-size:13px; font-weight:800;
      color:var(--ink2); opacity:.65; cursor:pointer; white-space:nowrap;
      transition:opacity .15s ease, border-color .15s ease, color .15s ease;
    }
    .hs-tab-btn:hover { opacity:.9; }
    .hs-tab-btn.active { opacity:1; color:var(--ink); border-bottom-color:var(--ink); }

    /* ── Re Stock (PO) ── */
    .hs-restock-cash-bar { display:flex; gap:10px; flex-wrap:wrap; padding:12px 2px; position:sticky; top:0; background:var(--cream); z-index:5; }
    .hs-restock-cash-item { flex:1 1 140px; background:var(--cream3); border:1px solid var(--ink4); border-radius:12px; padding:10px 14px; }
    .hs-restock-cash-lbl { font-size:10.5px; font-weight:800; text-transform:uppercase; letter-spacing:.03em; color:var(--ink3); margin-bottom:4px; }
    .hs-restock-cash-val { font-size:16px; font-weight:800; color:var(--ink); }
    .hs-restock-table tbody tr.hs-restock-checked-row td { background:rgba(62,207,106,.08); }
    .hs-restock-table td.hs-restock-chk { padding:9px 6px; cursor:default; }
    .hs-restock-table input[type="checkbox"] { width:18px; height:18px; cursor:pointer; }
    .hs-page-dots { display:none; }
    @media (max-width:900px) {
      .hs-page-dots { display:flex; align-items:center; gap:6px; flex:none; }
      .hs-page-dot { width:6px; height:6px; border-radius:50%; background:var(--ink); opacity:.35; transition:all .18s ease; cursor:pointer; }
      .hs-page-dot.active { width:16px; border-radius:3px; opacity:1; }
      .hs-menu-wrap { display:none; }
      /* Paste Massal cuma proper dikerjain di laptop (paste dari Excel) —
         di HP disembunyikan aja, versi desktop TETAP full (di atas 900px). */
      #hs-paste-massal-btn { display:none !important; }
      /* Master Barang di HP: cuma buat LIAT, semua CRUD (tambah/hapus/edit)
         dihandle di versi laptop. Toolbar disembunyikan, tabel dipotong jadi
         4 kolom — No, SKU Induk, Variant, HPP/Lusin (SKU Supplier & Supplier
         disembunyikan) biar gak perlu geser kanan-kiri, dan interaksi
         tap/long-press-edit dimatiin di JS (lihat hsRenderMasterList). */
      .hs-master-toolbar-desktop { display:none !important; }
      /* table-layout:fixed WAJIB di sini (bukan cuma width:100%) — auto-layout
         bisa tetep bikin tabel lebih lebar dari container kalau ada kata yang
         susah dipenggal (mis. "TURTLENECK"), meskipun white-space:normal.
         Fixed layout maksa kolom nurut lebar % yg didefinisiin, sisanya
         kata yang wrap ke bawah — tabel dijamin gak pernah lebih lebar dari
         layar, "flat" beneran, bukan cuma keliatan flat. 25 Agu 2026. */
      /* overflow-x TETEP auto (bukan hidden) di sini — swipe-handoff antar-tab
         (lihat _hsInitSwitcherSwipe / listener di bawah dekat hsSwitchView)
         ngukur t.scrollLeft buat tau tabel udah "mentok" apa belum sebelum
         estafet ke pindah-tab. Kalau overflow-x:hidden, scrollLeft kekunci 0
         selamanya → syarat "mentok" gak pernah kepenuhi → swipe maju gak
         pernah jalan. Table udah gak overflow lagi (width kolom dikunci %),
         jadi auto di sini praktis gak pernah kepake, cuma jaring pengaman.
         25 Agu 2026. */
      .hs-table-wrap:has(.hs-master-table),
      .hs-table-wrap:has(.hs-supplier-table) { overflow-x:auto; }
      /* #page-hutang-supplier di depan WAJIB (2 selector, bukan 1) — .hs-table
         base rule (min-width:540px) posisinya lebih belakang di file dan
         sama-sama 1-class specificity, jadi tanpa penguat ini dia yang
         menang meski kalah spesifik secara media query. Naikin specificity
         di sini biar menang PASTI, gak gantung urutan source. 25 Agu 2026. */
      #page-hutang-supplier .hs-master-table { min-width:0; width:100%; table-layout:fixed; }
      .hs-master-table th, .hs-master-table td { white-space:normal; word-break:break-word; padding:6px 4px; font-size:10.5px; }
      .hs-master-table th:nth-child(1), .hs-master-table td:nth-child(1) { width:8%; text-align:center; }
      .hs-master-table th:nth-child(2), .hs-master-table td:nth-child(2) { width:26%; }
      .hs-master-table th:nth-child(3), .hs-master-table td:nth-child(3) { width:40%; }
      .hs-master-table th:nth-child(4), .hs-master-table td:nth-child(4) { width:26%; }
      .hs-master-table tbody tr { cursor:default; }
      #page-hutang-supplier .hs-supplier-table { min-width:0; width:100%; table-layout:fixed; }
      .hs-supplier-table th, .hs-supplier-table td { white-space:normal; word-break:break-word; padding:7px 5px; font-size:11px; }
      .hs-supplier-table th:nth-child(1), .hs-supplier-table td:nth-child(1) { width:38%; text-align:left; }
      .hs-supplier-table th:nth-child(2), .hs-supplier-table td:nth-child(2) { width:32%; }
      .hs-supplier-table th:nth-child(3), .hs-supplier-table td:nth-child(3) { width:30%; }
      .hs-jenis-badge { font-size:10px; padding:2px 6px; gap:3px; }
    }

    .hs-toolbar { display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin-bottom:12px; }
    .hs-btn-pill    { display:flex; align-items:center; gap:6px; padding:7px 14px; border-radius:8px; font-family:var(--f); font-size:13px; font-weight:600; cursor:pointer; border:none; }
    .hs-btn-primary { background:var(--ink); color:var(--cream); }
    .hs-btn-ghost   { background:none; color:var(--ink2); border:1px solid var(--ink3); }
    .hs-btn-danger  { background:none; color:var(--danger); border:1px solid var(--danger); }

    /* ── Pemisah tebal antara minicard/toolbar & data table/list di bawahnya
       — konsep sama kayak Gadag, biar ada jeda visual yang jelas sebelum
       data mulai. Dipakai di semua panel Hutang Barang yang punya toolbar/
       minicard di atas tabelnya (Bon, Master Barang, Overview). ── */
    .hs-divider { height:3px; background:var(--ink); border-radius:2px; margin:2px 0 14px; flex:none; opacity:.9; }

    /* ── Kartu ringkasan per supplier — scroll horizontal, tap buat filter ── */
    #hs-supplier-row { display:flex; gap:10px; overflow-x:auto; padding-bottom:6px; margin-bottom:14px; -webkit-overflow-scrolling:touch; }
    .hs-sup-card {
      flex:none; min-width:150px; background:var(--cream2); border:1.5px solid var(--ink4);
      border-radius:12px; padding:12px 14px; cursor:pointer; transition:border-color .15s ease;
    }
    .hs-sup-card.active { border-color:var(--ink); }
    .hs-sup-card-nama { font-size:13px; font-weight:700; color:var(--ink); margin-bottom:4px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .hs-sup-card-total { font-size:15px; font-weight:800; color:var(--danger); }
    .hs-sup-card-sub  { font-size:10.5px; color:var(--ink3); margin-top:2px; }

    /* ── Donut chart (conic-gradient), dark theme ── */
    .hs-donut {
      --pct: 0; --donut-color: var(--ok);
      width: 40px; height: 40px; flex:none; border-radius:50%;
      background: conic-gradient(var(--donut-color) calc(var(--pct) * 1%), var(--ink4) 0);
      display:flex; align-items:center; justify-content:center; position:relative;
      transition: background .25s ease;
    }
    .hs-donut::before { content:''; position:absolute; inset:5px; border-radius:50%; background:var(--cream2); }
    .hs-donut span { position:relative; z-index:1; font-size:9px; font-weight:800; color:var(--ink); }

    /* ── List bon ── */
    #hs-bon-list, #hs-po-list { display:flex; flex-direction:column; gap:8px; }
    /* 4 Okt 2026: scrollbar HANYA di area data (daftar kartu bon). Dulu seluruh panel Bon (#hs-panel-bon)
       yang scroll (overflow-y:auto dari .hs-panel.active), jadi garis scrollbar ikut membentang di
       bagian atas (switcher supplier, tombol, Cek Sinkron, pemisah). Sekarang bagian atas diam di
       tempat & cuma #hs-bon-list yang punya scroll sendiri. */
    #hs-panel-bon.active { overflow-y:hidden; }
    #hs-panel-bon > *:not(#hs-bon-list) { flex:none; }
    #hs-panel-bon > #hs-bon-list { flex:1 1 0; min-height:0; overflow-y:auto; overflow-x:hidden; overscroll-behavior:contain; -webkit-overflow-scrolling:touch; padding-right:2px; }
    #hs-panel-po.active { overflow-y:hidden; }
    #hs-panel-po > *:not(#hs-po-list) { flex:none; }
    #hs-panel-po > #hs-po-list { flex:1 1 0; min-height:0; overflow-y:auto; overflow-x:hidden; overscroll-behavior:contain; -webkit-overflow-scrolling:touch; padding-right:2px; }
    /* Stepper tahap PO: Dipesan → Dikerjakan → Selesai → Diterima (kartu tab PO + progres di rincian bon) */
    .hs-po-steps { display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-top:6px; font-size:11.5px; color:var(--ink3); }
    .hs-po-step { display:inline-flex; align-items:center; gap:5px; white-space:nowrap; }
    .hs-po-step i { width:10px; height:10px; border-radius:50%; border:2px solid var(--ink4); box-sizing:border-box; display:inline-block; flex:none; }
    .hs-po-step small { font-size:10.5px; font-weight:600; color:var(--ink3); }
    .hs-po-step.done { color:var(--ink); font-weight:700; }
    .hs-po-step.done i { background:var(--ok); border-color:var(--ok); }
    .hs-po-step.now { color:var(--ink); font-weight:800; }
    .hs-po-step.now i { background:var(--info); border-color:var(--info); }
    .hs-po-sep { width:16px; height:2px; border-radius:1px; background:var(--ink4); flex:none; }
    .hs-po-sep.done { background:var(--ok); }
    /* 4 Okt 2026: nama hari setelah nama supplier di kartu bon (sebelum ikon ?) */
    .hs-bon-hari { flex:none; font-size:12px; font-weight:600; color:var(--ink3); white-space:nowrap; }
    .hs-bon-card { display:flex; align-items:center; gap:12px; background:var(--cream2); border:1px solid var(--ink4); border-radius:12px; padding:12px 14px; cursor:pointer; }
    .hs-bon-main { flex:1; min-width:0; }
    .hs-bon-top  { display:flex; align-items:baseline; justify-content:space-between; gap:8px; }
    .hs-bon-nama { font-weight:700; font-size:14px; color:var(--ink); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    /* 3 Okt 2026: ikon (?) kecil di sebelah nama supplier pada bon otomatis (gantikan teks "Otomatis dari penjualan") */
    .hs-bon-nama-wrap { display:flex; align-items:center; gap:6px; min-width:0; }
    .hs-bon-info { flex:none; display:inline-flex; align-items:center; justify-content:center; width:15px; height:15px; border-radius:50%; border:1.5px solid var(--ink3); color:var(--ink3); font-size:9.5px; font-weight:800; line-height:1; cursor:pointer; user-select:none; }
    .hs-bon-info:hover { border-color:var(--ink); color:var(--ink); }
    .hs-info-bubble { position:fixed; z-index:99999; background:var(--ink); color:var(--cream); font-size:12px; font-weight:600; padding:7px 11px; border-radius:8px; box-shadow:0 4px 14px rgba(0,0,0,.25); pointer-events:none; max-width:240px; }
    /* 3 Okt 2026: hari + tanggal tebal di rincian bon */
    /* 3 Okt 2026: ukuran picker rincian bon TETAP (sheet sudah 85vh) — daftar Barang / Rincian / Riwayat
       punya area scroll sendiri, jadi berapa pun jumlah barisnya (1 s/d 20+ pcs per hari) layout sheet
       tidak melar & bagian lain (Total, Rincian, Riwayat) tidak terdorong keluar layar. scrollbar-gutter:stable
       menjaga lebar kolom angka tetap sejajar baik scrollbar muncul maupun tidak. */
    #hs-detail-items    { max-height:clamp(150px, 34vh, 300px); overflow-y:auto; overscroll-behavior:contain; scrollbar-gutter:stable; padding-right:2px; }
    #hs-detail-rincian-list { max-height:clamp(90px, 20vh, 170px); overflow-y:auto; overscroll-behavior:contain; scrollbar-gutter:stable; padding-right:2px; }
    #hs-detail-rincian.hs-rincian-penuh #hs-detail-rincian-list { max-height:none; overflow:visible; }   /* mode Per Varian: daftar Barang disembunyikan, Rincian jadi satu-satunya daftar → tanpa scroll sendiri */
    #hs-detail-riwayat  { max-height:clamp(90px, 20vh, 180px); overflow-y:auto; overscroll-behavior:contain; scrollbar-gutter:stable; padding-right:2px; }
    /* 3 Okt 2026: Rincian per ukuran/harga di atas daftar Barang */
    .hs-rincian-row { display:flex; justify-content:space-between; align-items:baseline; gap:10px; padding:7px 0; border-bottom:1px solid var(--ink4); font-size:13px; }
    .hs-rincian-lbl { color:var(--ink); font-weight:800; min-width:0; }
    .hs-rincian-lbl small { display:block; color:var(--ink3); font-size:11px; font-weight:600; }
    .hs-rincian-rumus { text-align:right; white-space:nowrap; color:var(--ink3); }
    .hs-rincian-rumus b { color:var(--ink); font-weight:800; margin-left:4px; }
    .hs-detail-summary-tgl { font-size:17px; font-weight:800; color:var(--ink); margin-bottom:4px; letter-spacing:.1px; }
    .hs-bon-badge { font-size:10.5px; font-weight:800; padding:2px 8px; border-radius:10px; white-space:nowrap; }
    .hs-badge-belum { background:rgba(230,168,23,.15); color:var(--warn); }
    .hs-badge-cicil { background:rgba(62,207,106,.12); color:var(--ok); }
    .hs-badge-lunas { background:rgba(62,207,106,.22); color:var(--ok); }
    .hs-badge-po    { background:rgba(47,111,176,.15); color:var(--info); }

    /* ── Kelola Supplier: badge jenis + radio pilih jenis ── */
    .hs-jenis-badge {
      display:inline-flex; align-items:center; gap:5px; font-size:11px; font-weight:800;
      padding:3px 9px; border-radius:10px; white-space:nowrap;
    }
    .hs-jenis-dropship { background:rgba(47,111,176,.15); color:var(--info); }
    .hs-jenis-reseller { background:rgba(181,69,61,.12); color:var(--danger); }
    /* width kolom Sistem/Lead Time DIKUNCI ke desktop (min-width:901px) —
       sebelumnya gak ada media guard, jadi px width ini nabrak & menang atas
       aturan persen mobile (sama-sama nth-child, yg belakangan di source
       menang), bikin tabel Kelola Supplier meleber di HP. 25 Agu 2026. */
    @media (min-width:901px) {
      .hs-supplier-table th:nth-child(2), .hs-supplier-table td:nth-child(2) { width:120px; text-align:center; }
      .hs-supplier-table th:nth-child(3), .hs-supplier-table td:nth-child(3) { width:110px; text-align:center; }
    }
    .hs-leadtime { font-weight:700; }
    .hs-leadtime-empty { color:var(--ink3); font-weight:400; font-size:11.5px; }
    .hs-jenis-radio {
      flex:1; display:flex; align-items:center; justify-content:center; gap:6px;
      padding:9px 10px; border-radius:8px; border:1.5px solid var(--ink4); cursor:pointer;
      font-size:13px; font-weight:700; color:var(--ink2); background:var(--cream2);
      transition:background .15s ease, color .15s ease, border-color .15s ease;
    }
    .hs-jenis-radio input { accent-color:var(--ink); }
    .hs-jenis-radio:has(input:checked) { border-color:var(--ink); color:var(--cream); background:var(--ink); }
    .hs-jenis-radio:has(input:checked) input { accent-color:var(--cream); }
    .hs-bon-sub  { font-size:11.5px; color:var(--ink3); margin-top:3px; }
    .hs-bon-sisa { font-size:13px; font-weight:700; color:var(--danger); margin-top:2px; }
    /* 3 Okt 2026: baris bawah kartu bon — Sisa di kiri, "N TRX · QTY M PCS" di kanan (bon otomatis dari penjualan) */
    .hs-bon-bottom { display:flex; align-items:baseline; justify-content:space-between; gap:10px; margin-top:2px; }
    .hs-bon-bottom .hs-bon-sisa { margin-top:0; }
    .hs-bon-trx { margin-left:auto; flex:none; font-size:12px; font-weight:800; color:var(--ink2); white-space:nowrap; letter-spacing:.02em; }
    .hs-empty { text-align:center; padding:40px 12px; color:var(--ink3); font-size:13px; }

    /* ── List Master Barang ── */
    .hs-table-wrap { overflow-x:auto; border:1px solid var(--ink4); border-radius:12px; -webkit-overflow-scrolling:touch; }
    .hs-table { width:100%; min-width:540px; border-collapse:collapse; font-size:13px; }
    .hs-table thead th { background:var(--cream3); color:var(--ink3); font-weight:800; font-size:10.5px; text-transform:uppercase; letter-spacing:.03em; padding:10px 12px; border-bottom:2px solid var(--ink4); border-right:1px solid var(--ink4); text-align:left; white-space:nowrap; position:sticky; top:0; }
    .hs-table thead th:last-child { border-right:none; }
    .hs-table tbody td { padding:9px 12px; border-bottom:1px solid var(--ink4); border-right:1px solid var(--ink4); color:var(--ink); white-space:nowrap; }
    .hs-table tbody td:last-child { border-right:none; }
    .hs-table tbody tr { cursor:pointer; }
    .hs-table tbody tr:last-child td { border-bottom:none; }
    .hs-table tbody tr:hover td { background:var(--cream2); }
    .hs-table-num { text-align:right; font-weight:700; }
    .hs-table td.hs-empty { white-space:normal; }

    /* ── Switcher supplier (Jurnal Re-Stock) — ganti mini-card row: total +
       kotak nama supplier yg bisa di-swipe/tap buat pindah "halaman" supplier ── */
    .hs-bon-switcher { display:flex; gap:10px; margin-bottom:12px; position:relative; flex-shrink:0; }
    .hs-bon-switcher-total, .hs-bon-switcher-sup {
      flex:1; min-width:0; background:var(--cream2); border:1.5px solid var(--ink4);
      border-radius:12px; padding:11px 14px; font-family:var(--f); box-sizing:border-box;
    }
    .hs-bon-switcher-total { font-size:15px; font-weight:800; color:var(--danger); display:flex; align-items:center; }
    .hs-bon-switcher-sup {
      display:flex; align-items:center; justify-content:space-between; gap:6px; cursor:pointer;
      font-size:14px; font-weight:700; color:var(--ink);
      -webkit-user-select:none; user-select:none;
    }
    .hs-bon-switcher-sup span { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .hs-bon-switcher-sup i { flex:none; color:var(--ink3); font-size:13px; transition:transform .15s ease; }
    .hs-bon-switcher-sup.open i { transform:rotate(180deg); }
    .hs-bon-switcher-dropdown {
      display:none; position:absolute; top:calc(100% + 6px); right:0; min-width:170px;
      background:var(--cream); border:2px solid var(--ink); border-radius:12px;
      box-shadow:2px 3px 0 rgba(38,34,32,0.15); overflow:hidden; overflow-y:auto; max-height:260px; z-index:60;
    }
    .hs-bon-switcher-dropdown.open { display:block; }
    .hs-bon-switcher-dropdown button {
      display:block; width:100%; text-align:left; padding:10px 14px; background:none; border:none;
      border-bottom:1px solid var(--ink4); font-family:var(--f); font-size:13.5px; font-weight:700;
      color:var(--ink); cursor:pointer;
    }
    .hs-bon-switcher-dropdown button:last-child { border-bottom:none; }
    .hs-bon-switcher-dropdown button:hover { background:rgba(38,34,32,.06); }
    .hs-bon-switcher-dropdown button.active { background:var(--ink); color:var(--cream) !important; }

    /* ── Toolbar tab Bon: "Export PDF" (ujung kiri) & "Tambah Bon" (ujung
       kanan) — ukuran & proporsi disamain kayak box Nominal/Supplier di
       switcher atasnya (flex:1, padding & radius sama), biar proper & gak
       nempel/dempet kayak tombol pill kecil di panel lain ── */
    /* 3 Okt 2026: baris kedua tab Bon — tombol "Tarik dari Penjualan" (ukuran disamain toolbar atasnya) */
    #hs-tarik-btn-simpan:disabled { opacity:.45; cursor:not-allowed; }
    #hs-bon-toolbar2 { display:flex; gap:10px; margin-top:8px; }
    #hs-bon-toolbar2 .hs-btn-pill {
      flex:1; min-width:0; justify-content:center; box-sizing:border-box;
      padding:11px 14px; border-radius:12px; font-size:14px; font-weight:700;
      background:var(--cream2); border:1.5px solid var(--ink4); color:var(--ink);
    }
    #hs-bon-toolbar { display:flex; gap:8px; flex-wrap:nowrap; justify-content:flex-end; align-items:center; }
    #hs-bon-toolbar .btn-sm { display:inline-flex; align-items:center; gap:5px; font-size:12px; white-space:nowrap; flex-shrink:0; }
    #hs-bon-toolbar .hs-btn-icon-only { height:30px; width:34px; padding:0; border-radius:8px; }
    #hs-bon-toolbar .hs-btn-pill {
      flex:1; min-width:0; justify-content:center; box-sizing:border-box;
      padding:11px 14px; border-radius:12px; font-size:14px; font-weight:700;
    }
    #hs-bon-toolbar .hs-btn-ghost   { background:var(--cream2); border:1.5px solid var(--ink4); color:var(--ink); }
    #hs-bon-toolbar .hs-btn-primary { background:var(--ink); border:1.5px solid var(--ink); color:var(--cream); }
    /* Export PDF diciutin jadi kotak ikon doang (bukan flex:1 kayak 2 tombol
       teks di sebelahnya) — biar muat 3 tombol sejajar pas lagi difilter 1
       supplier, sesuai mockup: [Bayar Utang] [ikon PDF] [+ Bon]. */
    #hs-bon-toolbar .hs-btn-icon-only { flex:none; width:44px; padding:11px 0; }

    /* ── OVERVIEW: grid minicard + ranking supplier + aging list ── */
    .hs-ov-grid { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:18px; }
    .hs-ov-card { display:flex; align-items:center; gap:8px; background:var(--cream2); border:1px solid var(--ink4); border-radius:8px; padding:10px; min-width:0; }
    .hs-ov-donut { --pct:0; --donut-color:var(--danger); width:42px; height:42px; flex:none; border-radius:50%;
      background:conic-gradient(var(--donut-color) calc(var(--pct)*1%), var(--ink4) 0);
      display:flex; align-items:center; justify-content:center; position:relative; }
    .hs-ov-donut::before { content:''; position:absolute; inset:5px; border-radius:50%; background:var(--cream2); }
    .hs-ov-donut span { position:relative; z-index:1; font-size:9.5px; font-weight:800; color:var(--ink); }
    .hs-ov-card-txt { min-width:0; flex:1; }
    .hs-ov-card-label { font-size:10.5px; color:var(--ink3); font-weight:700; text-transform:uppercase; letter-spacing:.03em; }
    .hs-ov-card-value { font-size:13.5px; font-weight:800; color:var(--ink); margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .hs-ov-card-value.hs-ov-danger { color:var(--danger); }
    .hs-ov-card-value.hs-ov-ok { color:var(--ok); }
    .hs-ov-section-title { font-size:12px; font-weight:800; color:var(--ink3); text-transform:uppercase; letter-spacing:.04em; margin:4px 0 8px; }
    .hs-ov-list-wrap {}
    .hs-ov-rank-row { display:flex; align-items:center; gap:10px; padding:9px 0; }
    .hs-ov-aging-row { display:flex; justify-content:space-between; align-items:baseline; gap:8px; padding:8px 0; font-size:12.5px; }
    .hs-ov-rank-nama { flex:1; min-width:0; font-size:13px; font-weight:700; color:var(--ink); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .hs-ov-rank-bar-wrap { flex:none; width:70px; height:5px; border-radius:0; background:var(--ink4); overflow:hidden; }
    .hs-ov-rank-bar { height:100%; background:var(--danger); border-radius:0; }
    .hs-ov-rank-val { flex:none; font-size:12.5px; font-weight:800; color:var(--danger); white-space:nowrap; min-width:78px; text-align:right; }
    .hs-ov-aging-row { display:flex; justify-content:space-between; align-items:baseline; gap:8px; padding:8px 0; font-size:12.5px; }
    .hs-ov-aging-left { color:var(--ink2); min-width:0; }
    .hs-ov-aging-nama { font-weight:700; color:var(--ink); }
    .hs-ov-aging-hari { font-weight:800; white-space:nowrap; }
    .hs-ov-aging-merah { color:var(--danger); }
    .hs-ov-aging-kuning { color:var(--warn); }

    /* ── RIWAYAT BAYAR (jurnal pembayaran) ── */
    #hs-pembayaran-list { display:flex; flex-direction:column; gap:8px; }
    .hs-pay-row-card { display:flex; align-items:center; gap:12px; background:var(--cream2); border:1px solid var(--ink4); border-radius:12px; padding:12px 14px; }
    .hs-pay-row-icon { flex:none; width:36px; height:36px; border-radius:50%; background:rgba(62,207,106,.15); color:var(--ok); display:flex; align-items:center; justify-content:center; font-size:16px; }
    .hs-pay-row-main { flex:1; min-width:0; }
    .hs-pay-row-sup { font-weight:700; font-size:13.5px; color:var(--ink); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .hs-pay-row-sub { font-size:11px; color:var(--ink3); margin-top:2px; }
    .hs-pay-row-nom { flex:none; font-size:14px; font-weight:800; color:var(--ok); white-space:nowrap; text-align:right; }

    /* ── Bottom sheet (form) — pola sama Gadag ── */
    .hs-sheet-overlay { display:none; position:fixed; inset:0; z-index:820; background:rgba(0,0,0,.55); align-items:flex-end; justify-content:center; }
    .hs-sheet-overlay.open { display:flex; }
    /* Modifier buat sheet yg bisa numpuk DI ATAS sheet lain (mis. picker
       supplier yg dibuka dari dalam sheet Tambah/Edit Bon) — z-index lebih
       tinggi dari .hs-sheet-overlay biasa (820) tapi tetep bottom-sheet. */
    .hs-sheet-overlay-top { z-index:825; }
    .hs-sheet-page {
      width:100%; max-width:480px; height:85vh; max-height:85vh;
      background:var(--cream); border-radius:20px 20px 0 0;
      display:flex; flex-direction:column; transform:translateY(100%);
      transition:transform .28s cubic-bezier(.32,.72,0,1);
      box-shadow:0 -4px 20px rgba(0,0,0,.4);
    }
    .hs-sheet-overlay.hs-sheet-in .hs-sheet-page { transform:translateY(0); }
    .hs-sheet-handle { display:flex; justify-content:center; padding:10px 0 2px; flex:none; }
    .hs-sheet-handle span { width:40px; height:5px; border-radius:3px; background:var(--ink); opacity:.3; }
    .hs-sheet-header { display:flex; align-items:center; gap:10px; flex:none; padding:6px 16px 12px; border-bottom:1px solid var(--ink4); }
    .hs-sheet-title { font-size:16px; font-weight:800; color:var(--ink); }
    .hs-sheet-close { margin-left:auto; background:none; border:none; color:var(--ink2); font-size:20px; cursor:pointer; padding:4px; }
    .hs-sheet-body { flex:1 1 0; overflow-y:auto; padding:14px 16px 24px; }
    /* Pratinjau PDF (#hs-sheet-pdf): lebih lebar & tinggi dari bottom-sheet biasa; hanya #hs-pdf-pages yang scroll, tombol aksi tetap di bawah */
    #hs-sheet-pdf .hs-sheet-page { max-width:min(860px,100%); height:92vh; max-height:92vh; }
    #hs-pdf-pages { display:flex; flex-direction:column; gap:10px; }
    #hs-pdf-pages canvas { width:100%; height:auto; background:#fff; border-radius:4px; box-shadow:0 1px 4px rgba(0,0,0,.18); }
    .hs-sheet-footer { flex:none; padding:12px 16px; border-top:1px solid var(--ink4); }

    .hs-form-group { margin-bottom:12px; }
    .hs-form-group label { display:block; font-size:11.5px; font-weight:700; color:var(--ink3); text-transform:uppercase; letter-spacing:.03em; margin-bottom:5px; }
    .hs-form-group input, .hs-form-group select, .hs-form-group textarea {
      width:100%; padding:9px 11px; border-radius:8px; border:1px solid var(--ink4);
      background:var(--cream2); color:var(--ink); font-family:var(--f); font-size:14px;
    }
    .hs-row-2 { display:flex; gap:10px; }
    .hs-row-2 > div { flex:1; min-width:0; }

    /* ── Baris item bon (dinamis) ── */
    #hs-item-rows { display:flex; flex-direction:column; gap:8px; margin-bottom:8px; }
    .hs-item-row { display:flex; align-items:center; gap:8px; background:var(--cream2); border:1px solid var(--ink4); border-radius:10px; padding:8px 10px; }
    .hs-item-row .hs-picker-trigger { flex:1; min-width:0; }
    .hs-item-row .hs-item-qty, .hs-detail-item-row .hs-item-qty {
      width:56px; flex:none; text-align:center; color-scheme:light;
      border:2px solid var(--ink); border-radius:8px; background:var(--cream);
      color:var(--ink); font-family:var(--f); font-size:14px; font-weight:700;
      padding:8px 4px; box-sizing:border-box;
    }
    .hs-item-remove { background:none; border:none; color:var(--danger); font-size:16px; cursor:pointer; padding:4px; flex:none; }
    .hs-item-hint { font-size:10.5px; color:var(--ink3); margin-top:6px; }
    .hs-total-line { display:flex; justify-content:space-between; align-items:center; padding:10px 2px; font-size:15px; font-weight:800; color:var(--ink); border-top:2px solid var(--ink4); margin-top:4px; }

    /* ── Detail bon: item table + riwayat bayar ── */
    .hs-detail-section-title { font-size:12px; font-weight:800; color:var(--ink3); text-transform:uppercase; letter-spacing:.04em; margin:16px 0 8px; }
    .hs-detail-section-title:first-child { margin-top:0; }
    .hs-detail-item-row { display:flex; justify-content:space-between; gap:8px; padding:7px 0; border-bottom:1px solid var(--ink4); font-size:13px; }
    .hs-detail-item-nama { color:var(--ink); font-weight:600; }
    .hs-detail-item-nama-sup { color:var(--ink3); font-size:11px; }
    .hs-detail-item-qty { color:var(--ink3); white-space:nowrap; }
    .hs-detail-item-sub { color:var(--ink); font-weight:700; white-space:nowrap; }
    .hs-pay-item { display:flex; justify-content:space-between; padding:7px 0; border-bottom:1px solid var(--ink4); font-size:12.5px; }
    .hs-pay-item-left { color:var(--ink2); }
    .hs-pay-item-nom { color:var(--ok); font-weight:700; }
    .hs-detail-summary { display:flex; gap:10px; align-items:center; background:var(--cream2); border-radius:10px; padding:12px 14px; margin-bottom:4px; }
    .hs-detail-summary-txt { flex:1; min-width:0; }
    .hs-detail-summary-total { font-size:16px; font-weight:800; color:var(--ink); }
    .hs-detail-summary-sisa { font-size:12px; color:var(--danger); font-weight:700; margin-top:2px; }

    @media(max-width:600px){
      .hs-sheet-page { max-width:100%; }
    }

    /* ── Picker terpusat (dipakai buat pilih Supplier di Paste Massal) ──
       Beda dari .hs-sheet-overlay (bottom sheet): ini SELALU nongol di
       tengah layar, di semua ukuran, jadi ga ada dropdown native yang
       kepotong/ketutup sheet lain. z-index di atas .hs-sheet-overlay
       (820) biar bisa dibuka numpuk di atas sheet Paste Massal. */
    .hs-picker-overlay {
      display:none; position:fixed; inset:0; z-index:830;
      background:rgba(38,34,32,.55); align-items:center; justify-content:center;
      padding:16px; box-sizing:border-box;
    }
    .hs-picker-overlay.open { display:flex; }
    .hs-picker-box {
      width:100%; max-width:340px; max-height:70vh; background:var(--cream);
      border-radius:16px; box-shadow:0 8px 28px rgba(38,34,32,.35);
      display:flex; flex-direction:column; overflow:hidden; position:relative;
    }
    .hs-picker-title { font-size:15px; font-weight:800; color:var(--ink); padding:14px 16px 8px; flex:none; }
    .hs-picker-close {
      position:absolute; top:8px; right:8px; width:30px; height:30px;
      border:none; background:var(--ink4); border-radius:50%;
      display:flex; align-items:center; justify-content:center; cursor:pointer;
      color:var(--ink3); font-size:15px; z-index:2; padding:0;
    }
    .hs-picker-search {
      margin:0 16px 10px; padding:9px 11px; border-radius:8px; border:1px solid var(--ink4);
      background:var(--cream2); color:var(--ink); font-family:var(--f); font-size:14px; outline:none; flex:none;
    }
    .hs-picker-search:focus { border-color:var(--ink); }
    .hs-picker-list { flex:1 1 auto; min-height:0; overflow-y:auto; padding:2px 8px 10px; }
    .hs-picker-item {
      padding:11px 10px; border-radius:8px; font-size:14px; color:var(--ink); cursor:pointer;
    }
    .hs-picker-item:active, .hs-picker-item.active { background:var(--cream3); font-weight:700; }
    .hs-picker-item-new { color:var(--info); font-weight:700; display:flex; align-items:center; gap:6px; border-top:1px solid var(--ink4); margin-top:4px; padding-top:12px; }
    .hs-picker-empty { padding:16px 10px; color:var(--ink3); font-size:12.5px; text-align:center; }
    /* Header grup kelompok akun (Kewajiban/Beban/Aset dst) — dipakai picker Akun Debit/Kredit (pola BRImo, lihat hsAkunPickerOpen). */
    .hs-picker-group { font-size:10.5px; font-weight:800; color:var(--ink3); text-transform:uppercase; letter-spacing:.04em; padding:10px 10px 4px; }
    .hs-picker-trigger {
      display:flex; align-items:center; justify-content:space-between; gap:8px; cursor:pointer;
      width:100%; padding:9px 11px; border-radius:8px; border:1px solid var(--ink4);
      background:var(--cream2); color:var(--ink); font-family:var(--f); font-size:14px; box-sizing:border-box;
    }
    .hs-picker-trigger i { color:var(--ink3); flex:none; }
  </style>

  <!-- HEADER: judul panel aktif + dropdown menu (desktop) / dot notch (mobile) -->
  <div id="hs-hdr-row">
    <div id="hs-hdr-left">
      <button id="hs-hdr-refresh" onclick="loadHutangSupplier()" title="Refresh"><i class="ti ti-refresh"></i></button>
      <i id="hs-hdr-icon" class="ti ti-chart-donut"></i>
      <div id="hs-hdr-heading">Overview</div>
    </div>
    <div class="hs-menu-wrap">
      <button id="hs-menu-item-overview" class="hs-tab-btn active" onclick="hsSwitchView('overview')">Overview</button>
      <button id="hs-menu-item-restock" class="hs-tab-btn" onclick="hsSwitchView('restock')">Re Stock</button>
      <button id="hs-menu-item-bon" class="hs-tab-btn" onclick="hsSwitchView('bon')">Bon</button>
      <button id="hs-menu-item-po" class="hs-tab-btn" onclick="hsSwitchView('po')">PO</button>
      <button id="hs-menu-item-pembayaran" class="hs-tab-btn" onclick="hsSwitchView('pembayaran')">Riwayat Bayar</button>
      <button id="hs-menu-item-master" class="hs-tab-btn" onclick="hsSwitchView('master')">Master Barang</button>
      <!-- 15 Sep 2026: tab "Kelola Supplier" DIHAPUS dari sini — pindah total
           ke Channel > Supplier & ROP (channel-master.js), biar cuma 1 tempat
           kelola data supplier (masih 1 tabel hutang_supplier di belakangnya). -->
    </div>
    <div id="hs-page-dots" class="hs-page-dots">
      <span class="hs-page-dot active" onclick="hsSwitchView('overview')"></span>
      <span class="hs-page-dot" onclick="hsSwitchView('restock')"></span>
      <span class="hs-page-dot" onclick="hsSwitchView('bon')"></span>
      <span class="hs-page-dot" onclick="hsSwitchView('po')"></span>
      <span class="hs-page-dot" onclick="hsSwitchView('pembayaran')"></span>
      <span class="hs-page-dot" onclick="hsSwitchView('master')"></span>
    </div>
  </div>

  <div id="hs-supplier-row" style="display:none"></div>

  <div id="hs-panels-wrap">
    <div id="hs-panel-overview" class="hs-panel active">
      <div id="hs-overview-content"></div>
    </div>

    <!-- ── RE STOCK: rekomendasi order khusus supplier Reseller (PO) ──
         dibanding sama saldo Kas & Bank gabungan, biar keputusan order
         gak lepas dari kondisi duit beneran. Modul ini standalone (gak
         manggil fungsi restock.js/kas.js), ngulang query+hitung sendiri
         sesuai konvensi §1 RULES.md. ── -->
    <div id="hs-panel-restock" class="hs-panel">
      <div id="hs-restock-cash-bar" class="hs-restock-cash-bar">
        <div class="hs-restock-cash-item">
          <div class="hs-restock-cash-lbl">Kas &amp; Bank (semua akun)</div>
          <div class="hs-restock-cash-val" id="hs-restock-cash-total">—</div>
        </div>
        <div class="hs-restock-cash-item">
          <div class="hs-restock-cash-lbl">Total PO</div>
          <div class="hs-restock-cash-val" id="hs-restock-checked-total" style="color:var(--warn)">Rp 0</div>
        </div>
        <div class="hs-restock-cash-item">
          <div class="hs-restock-cash-lbl">Sisa Setelah Order</div>
          <div class="hs-restock-cash-val" id="hs-restock-remaining-total">—</div>
        </div>
      </div>
      <div class="hs-divider"></div>
      <div class="hs-toolbar" style="margin-bottom:8px;justify-content:space-between">
        <div style="display:flex;gap:6px">
          <button id="hs-rs-tab-saran" class="btn btn-sm btn-primary" onclick="hsRestockTab('saran')">Saran</button>
          <button id="hs-rs-tab-po" class="btn btn-sm" onclick="hsRestockTab('po')">Daftar PO (0)</button>
        </div>
        <button class="btn btn-sm btn-primary" onclick="hsRestockTambahOpen()"><i class="ti ti-plus"></i> PO</button>
      </div>
      <div id="hs-rs-saran">
      <div class="hs-table-wrap">
        <table class="hs-table hs-restock-table">
          <thead>
            <tr>
              <th style="width:32px"></th><th>No</th><th>Supplier</th><th>SKU Induk</th><th>Varian</th><th>SKU Variasi Supplier</th><th class="hs-table-num">Sisa</th><th class="hs-table-num">Qty</th><th class="hs-table-num">Nilai</th>
            </tr>
          </thead>
          <tbody id="hs-restock-list">
            <tr><td colspan="9" class="hs-empty">Memuat...</td></tr>
          </tbody>
        </table>
      </div>
      <div style="font-size:11px;color:var(--ink3);margin-top:6px">* Nilai dari HPP internal — SKU ini belum di-link ke Master Barang, jadi belum pakai harga PO/Dropship asli dari supplier. Link dulu lewat Master Barang biar akurat.</div>
      </div><!-- /hs-rs-saran -->
      <div id="hs-rs-po" style="display:none"></div>
    </div>

    <div id="hs-panel-bon" class="hs-panel">
      <div id="hs-bon-topbar">
      <div id="hs-kpi-track">
      <div id="hs-bon-switcher" class="hs-bon-switcher"></div>
      <div id="hs-bon-kas-cards"></div>
      </div>
      <div id="hs-kpi-dots"><span class="active" onclick="hsKpiGo(0)"></span><span onclick="hsKpiGo(1)"></span><span onclick="hsKpiGo(2)"></span></div>
      <div id="hs-bon-supgrp-host"></div>
      <div class="hs-toolbar" id="hs-bon-toolbar">
        <button class="btn btn-sm" onclick="hsOpenBayarUtang()"><i class="ti ti-cash"></i> Bayar Utang</button>
        <button class="btn btn-sm btn-primary" onclick="hsOpenTambahBon()"><i class="ti ti-plus"></i> Tambah Bon</button>
      </div>
      </div><!-- /hs-bon-topbar. Cek Sinkron Penjualan dihapus (10 Okt 2026): sinkron bon dropship sudah otomatis (_hsDsAfterLoad + hsDropshipSyncSoon) -->
      <div id="hs-ds-banner"></div>
      <div class="hs-divider"></div>
      <div id="hs-bon-list"></div>
    </div>

    <div id="hs-panel-po" class="hs-panel">
      <div class="hs-toolbar" id="hs-po-filter" style="margin-bottom:8px;justify-content:flex-start"></div>
      <div class="hs-divider"></div>
      <div id="hs-po-list"></div>
    </div>

    <div id="hs-panel-pembayaran" class="hs-panel">
      <div id="hs-pembayaran-list"></div>
    </div>

    <div id="hs-panel-master" class="hs-panel">
      <div id="hs-master-switcher" class="hs-bon-switcher"></div>
      <div class="hs-toolbar hs-master-toolbar-desktop">
        <button class="hs-btn-pill hs-btn-primary" onclick="hsOpenTambahBarang()"><i class="ti ti-plus"></i> Tambah Barang</button>
        <button id="hs-paste-massal-btn" class="hs-btn-pill hs-btn-ghost" onclick="hsShowPasteBarang()"><i class="ti ti-clipboard"></i> Paste Massal</button>
      </div>
      <div class="hs-divider"></div>
      <div class="hs-table-wrap">
        <table class="hs-table hs-master-table">
          <thead>
            <tr id="hs-master-thead-row">
              <th>No</th><th>SKU Induk</th><th>Variant</th><th>SKU Supplier</th><th>Supplier</th><th class="hs-table-num">HPP/Lusin</th>
            </tr>
          </thead>
          <tbody id="hs-master-list"></tbody>
        </table>
      </div>
    </div>

  </div>

  <!-- 15 Sep 2026: panel "Kelola Supplier" + modal Tambah/Edit Supplier
       DIHAPUS dari sini — pindah ke Channel > Supplier & ROP. -->

  <!-- ── MODAL: TAMBAH / EDIT SUPPLIER ── -->
  <!-- 15 Sep 2026: modal Tambah/Edit Supplier DIHAPUS dari sini — pindah ke
       Channel > Supplier & ROP (channel-master.js). -->

  <!-- ── SHEET: TAMBAH / EDIT BON ── -->
  <div class="hs-sheet-overlay" id="hs-sheet-bon" onclick="if(event.target===this) hsCloseSheet('hs-sheet-bon')">
    <div class="hs-sheet-page">
      <div class="hs-sheet-handle"><span></span></div>
      <div class="hs-sheet-header">
        <div class="hs-sheet-title" id="hs-bon-form-title">Tambah Bon</div>
        <button class="hs-sheet-close" onclick="hsCloseSheet('hs-sheet-bon')"><i class="ti ti-x"></i></button>
      </div>
      <div class="hs-sheet-body">
        <input type="hidden" id="hs-bon-id">
        <div class="hs-form-group">
          <label>Supplier</label>
          <div class="hs-picker-trigger" id="hs-bon-supplier-trigger" onclick="hsBonSupPickerOpen()">
            <span id="hs-bon-supplier-trigger-label" style="color:var(--ink3)">— Pilih Supplier —</span>
            <i class="ti ti-chevron-down"></i>
          </div>
          <select id="hs-bon-supplier-select" onchange="hsOnBonSupplierChange()" style="display:none"></select>
          <input type="text" id="hs-bon-supplier-baru" placeholder="Nama supplier baru..." style="display:none;margin-top:8px" oninput="hsOnBonSupplierBaruInput()">
          <div id="hs-bon-jenis-hint" class="hs-item-hint" style="margin-top:8px"></div>
        </div>
        <div class="hs-form-group" id="hs-bon-mode-wrap" style="display:none">
          <label>Mode Beli</label>
          <div style="display:flex;gap:8px">
            <label class="hs-jenis-radio" id="hs-bon-mode-dropship-wrap">
              <input type="radio" name="hs-bon-mode" value="dropship" checked onchange="hsOnBonModeChange()">
              <i class="ti ti-truck-delivery"></i> Dropship
            </label>
            <label class="hs-jenis-radio" id="hs-bon-mode-po-wrap">
              <input type="radio" name="hs-bon-mode" value="po" onchange="hsOnBonModeChange()">
              <i class="ti ti-file-invoice"></i> P.O
            </label>
          </div>
        </div>
        <div class="hs-row-2">
          <div class="hs-form-group">
            <label>Tanggal Bon</label>
            <input type="date" id="hs-bon-tanggal">
          </div>
          <div class="hs-form-group">
            <label>No. Nota (opsional)</label>
            <input type="text" id="hs-bon-no-nota" placeholder="mis: INV-0021 (PO kosong = otomatis PO-…)">
          </div>
        </div>

        <label style="display:block;font-size:11.5px;font-weight:700;color:var(--ink3);text-transform:uppercase;letter-spacing:.03em;margin-bottom:6px">Barang</label>
        <div id="hs-item-rows"></div>
        <div id="hs-item-empty-hint" class="hs-item-hint" style="display:none">Belum ada Master Barang buat supplier ini — bikin dulu di tab Master Barang.</div>
        <button class="hs-btn-pill hs-btn-ghost" onclick="hsAddItemRow()" style="margin:10px 0"><i class="ti ti-plus"></i> Tambah Barang</button>

        <div class="hs-total-line"><span>Total Bon</span><span id="hs-bon-total-display">Rp0</span></div>
      </div>
      <div class="hs-sheet-footer" style="display:flex;gap:8px">
        <button class="hs-btn-pill hs-btn-danger" id="hs-bon-btn-hapus" style="display:none" onclick="hsHapusBon()"><i class="ti ti-trash"></i> Hapus</button>
        <button class="hs-btn-pill hs-btn-primary" id="hs-bon-btn-simpan" style="flex:1;justify-content:center" onclick="hsSimpanBon()">Simpan</button>
      </div>
    </div>
  </div>

  <!-- ── SHEET: TARIK BON DROPSHIP DARI PENJUALAN (3 Okt 2026) ── -->
  <div class="hs-sheet-overlay" id="hs-sheet-tarik" onclick="if(event.target===this) hsCloseSheet('hs-sheet-tarik')">
    <div class="hs-sheet-page">
      <div class="hs-sheet-handle"><span></span></div>
      <div class="hs-sheet-header">
        <div class="hs-sheet-title">Cek Sinkron Penjualan</div>
        <button class="hs-sheet-close" onclick="hsCloseSheet('hs-sheet-tarik')"><i class="ti ti-x"></i></button>
      </div>
      <div class="hs-sheet-body">
        <div class="hs-item-hint" style="margin-bottom:12px">Bon dropship <b>sudah otomatis</b> mengikuti penjualan (1 bon per tanggal, tiap ada penjualan baru/edit/hapus). Sheet ini untuk <b>mengecek</b> hasilnya dan memaksa sinkron ulang kalau perlu. Penjualan sebelum 27 Sep 2026 tidak ikut.</div>
        <div class="hs-form-group">
          <label>Supplier</label>
          <select id="hs-tarik-supplier" onchange="hsTarikInvalidate()"></select>
        </div>
        <div class="hs-row-2">
          <div class="hs-form-group">
            <label>Dari tanggal</label>
            <input type="date" id="hs-tarik-dari" onchange="hsTarikInvalidate()">
          </div>
          <div class="hs-form-group">
            <label>Sampai tanggal</label>
            <input type="date" id="hs-tarik-sampai" onchange="hsTarikInvalidate()">
          </div>
        </div>
        <button class="hs-btn-pill hs-btn-ghost" style="width:100%;justify-content:center;margin-bottom:12px" onclick="hsTarikHitung()"><i class="ti ti-calculator"></i> Lihat Hasil</button>
        <div id="hs-tarik-hasil"></div>
      </div>
      <div class="hs-sheet-footer">
        <button class="hs-btn-pill hs-btn-primary" id="hs-tarik-btn-simpan" style="width:100%;justify-content:center" disabled onclick="hsTarikTerapkan()">Sinkron ke Bon</button>
      </div>
    </div>
  </div>

  <!-- ── SHEET: DETAIL BON (item + bayar + riwayat) ── -->
  <div class="hs-sheet-overlay" id="hs-sheet-detail" onclick="if(event.target===this) hsCloseSheet('hs-sheet-detail')">
    <div class="hs-sheet-page">
      <div class="hs-sheet-handle"><span></span></div>
      <div class="hs-sheet-header">
        <div class="hs-sheet-title" id="hs-detail-title">Detail Bon</div>
        <!-- Root cause posisi tombol pensil "ketarik ke tengah" (7 Sep 2026):
             class .hs-sheet-close punya margin-left:auto bawaan (didesain
             buat kasus SATU tombol X doang). Sheet ini punya DUA tombol
             ber-class sama (pensil + X) — dua-duanya sama-sama auto-margin
             bikin browser bagi rata sisa ruang ke keduanya, jadi pensil
             nyangkut di tengah, bukan nempel ke X. Fix: cuma tombol PERTAMA
             (pensil) yang pegang margin-left:auto (buat dorong grupnya ke
             kanan); tombol kedua (X) di-override margin-left:0 biar nempel
             ke pensil (jarak natural dari gap:10px punya .hs-sheet-header). -->
        <button class="hs-sheet-close" id="hs-detail-edit-btn" title="Edit Bon" onclick="hsOpenEditBon(_hsCurrentBonId)" style="margin-left:auto"><i class="ti ti-pencil"></i></button>
        <button class="hs-sheet-close" onclick="hsCloseSheet('hs-sheet-detail')" style="margin-left:0"><i class="ti ti-x"></i></button>
      </div>
      <div class="hs-sheet-body">
        <div class="hs-detail-summary">
          <div class="hs-detail-summary-txt">
            <div class="hs-detail-summary-tgl" id="hs-detail-tgl"></div>
            <div class="hs-detail-summary-total" id="hs-detail-total">Rp0</div>
            <div class="hs-detail-summary-sisa" id="hs-detail-sisa">Sisa Rp0</div>
          </div>
          <div class="hs-donut" id="hs-detail-donut" style="--pct:0"><span id="hs-detail-donut-txt">0%</span></div>
        </div>

        <div id="hs-detail-po-prog" style="display:none;margin-bottom:14px;padding:12px;border:1px solid var(--ink4);border-radius:10px;background:var(--cream2)">
          <div class="hs-detail-section-title" style="margin:0 0 4px">Progres PO</div>
          <div id="hs-po-prog-steps"></div>
          <div id="hs-po-prog-info" style="font-size:12px;color:var(--ink2);margin:8px 0 10px"></div>
          <div id="hs-po-prog-aksi"></div>
        </div>

        <div id="hs-detail-po-banner" style="display:none;margin-bottom:14px;padding:10px 12px;border:1.5px solid var(--info);border-radius:10px;background:rgba(47,111,176,.08);position:relative">
          <div class="hs-row-2" style="gap:8px;align-items:stretch">
            <div class="hs-form-group" style="margin-bottom:0">
              <input type="date" id="hs-detail-tgl-diterima">
            </div>
            <button class="hs-btn-pill hs-btn-primary" style="justify-content:center" onclick="hsOpenTerimaBarang()"><i class="ti ti-truck-delivery"></i> Barang Diterima</button>
          </div>
        </div>

        <div id="hs-detail-view-toggle" style="display:none;gap:6px;margin-bottom:10px"></div>
        <div id="hs-detail-rincian"></div>

        <div id="hs-detail-items-title" class="hs-detail-section-title">Barang</div>
        <div id="hs-detail-items"></div>

        <div id="hs-detail-po-payinfo" style="font-size:12px;color:var(--ink2);background:var(--cream2);border:1px solid var(--ink4);border-radius:8px;padding:10px 12px;margin:14px 0"><i class="ti ti-info-circle"></i> Buat catat pembayaran/cicilan bon ini, pakai tombol <b>Bayar Utang</b> di toolbar Bon.</div>

        <div class="hs-detail-section-title">Riwayat Pembayaran</div>
        <div id="hs-detail-riwayat"></div>
      </div>
    </div>
  </div>

  <!-- ── SHEET: PICKER BARANG DITERIMA (rincian per-item, dukung kirim sebagian) ── -->
  <div class="hs-sheet-overlay" id="hs-sheet-terima" onclick="if(event.target===this) hsCloseSheet('hs-sheet-terima')">
    <div class="hs-sheet-page">
      <div class="hs-sheet-handle"><span></span></div>
      <div class="hs-sheet-header">
        <div class="hs-sheet-title">Barang Diterima</div>
        <button class="hs-sheet-close" onclick="hsCloseSheet('hs-sheet-terima')"><i class="ti ti-x"></i></button>
      </div>
      <div class="hs-sheet-body">
        <div style="font-size:12px;color:var(--ink2);margin-bottom:10px">Cocokin qty yang BENERAN diterima per SKU. Kalau supplier cuma kirim sebagian, ganti angkanya di sini.</div>
        <div id="hs-terima-list"></div>
        <button class="hs-btn-pill hs-btn-primary" style="width:100%;justify-content:center;margin-top:12px" onclick="hsSimpanTerimaBarang()"><i class="ti ti-check"></i> Konfirmasi Diterima</button>
      </div>
    </div>
  </div>

  <!-- ── SHEET: QTY SUDAH JADI (progres pembuatan per SKU, dibuka dari rincian PO) ── -->
  <div class="hs-sheet-overlay" id="hs-sheet-jadi" onclick="if(event.target===this) hsCloseSheet('hs-sheet-jadi')">
    <div class="hs-sheet-page">
      <div class="hs-sheet-handle"><span></span></div>
      <div class="hs-sheet-header">
        <div class="hs-sheet-title">Qty Sudah Jadi</div>
        <button class="hs-sheet-close" onclick="hsCloseSheet('hs-sheet-jadi')"><i class="ti ti-x"></i></button>
      </div>
      <div class="hs-sheet-body">
        <div style="font-size:12px;color:var(--ink2);margin-bottom:10px">Isi jumlah yang sudah selesai dikerjakan per SKU. Kosong = belum dicatat.</div>
        <div id="hs-jadi-list"></div>
        <button class="hs-btn-pill hs-btn-primary" style="width:100%;justify-content:center;margin-top:12px" onclick="hsSimpanQtyJadi()"><i class="ti ti-check"></i> Simpan</button>
      </div>
    </div>
  </div>

  <!-- ── SHEET: PRATINJAU PDF (ikon PDF di toolbar Bon → pratinjau → Buka / Simpan / Bagikan) ── -->
  <div class="hs-sheet-overlay" id="hs-sheet-pdf" onclick="if(event.target===this) hsPdfTutup()">
    <div class="hs-sheet-page">
      <div class="hs-sheet-handle"><span></span></div>
      <div class="hs-sheet-header">
        <div style="flex:1;min-width:0">
          <div class="hs-sheet-title" id="hs-pdf-judul"></div>
          <div id="hs-pdf-nama" style="font-size:11px;color:var(--ink3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap"></div>
        </div>
        <button id="hs-pdf-hentikan" class="hs-btn-pill hs-btn-ghost" style="display:none;flex:none" onclick="hsPdfTutup('stop')">Hentikan sisanya</button>
        <button class="hs-sheet-close" onclick="hsPdfTutup()"><i class="ti ti-x"></i></button>
      </div>
      <div class="hs-sheet-body" style="background:var(--cream2);padding:10px 12px">
        <div id="hs-pdf-pages"></div>
      </div>
      <div style="flex:none;display:flex;gap:8px;padding:12px 16px calc(12px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--ink4)">
        <button class="hs-btn-pill hs-btn-ghost" style="flex:1;justify-content:center;height:42px" onclick="hsPdfBuka()"><i class="ti ti-external-link"></i> Buka</button>
        <button class="hs-btn-pill hs-btn-ghost" style="flex:1;justify-content:center;height:42px" onclick="hsPdfSimpan()"><i class="ti ti-download"></i> Simpan</button>
        <button class="hs-btn-pill hs-btn-primary" style="flex:1;justify-content:center;height:42px" onclick="hsPdfBagikan()"><i class="ti ti-share-3"></i> Bagikan</button>
      </div>
    </div>
  </div>

  <!-- ── SHEET: BAYAR UTANG GABUNGAN (dibuka dari toolbar Bon, khusus pas
       lagi difilter 1 supplier) — bayar 1 nominal, dialokasiin otomatis ke
       bon-bon supplier itu dari yang PALING LAMA dulu (FIFO) sampe abis. ── -->
  <div class="hs-sheet-overlay" id="hs-sheet-bayar-gab" onclick="if(event.target===this) hsCloseSheet('hs-sheet-bayar-gab')">
    <div class="hs-sheet-page">
      <div class="hs-sheet-handle"><span></span></div>
      <div class="hs-sheet-header">
        <div class="hs-sheet-title" id="hs-bayar-gab-title">Bayar Utang</div>
        <button class="hs-sheet-close" onclick="hsCloseSheet('hs-sheet-bayar-gab')"><i class="ti ti-x"></i></button>
      </div>
      <div class="hs-sheet-body" style="padding-bottom:12px">
        <div class="hs-detail-summary">
          <div class="hs-detail-summary-txt">
            <div class="hs-detail-summary-total" id="hs-bayar-gab-total">Sisa Rp0</div>
            <div class="hs-detail-summary-sisa" id="hs-bayar-gab-sub">0 bon belum lunas</div>
          </div>
        </div>

        <div class="hs-detail-section-title">Bon Belum Lunas (dari paling lama)</div>
        <div id="hs-bayar-gab-list"></div>

        <div class="hs-detail-section-title">Bayar</div>
        <div class="hs-row-2">
          <div class="hs-form-group">
            <label>Nominal</label>
            <input type="text" id="hs-bayar-gab-nominal" inputmode="numeric" placeholder="0">
          </div>
          <div class="hs-form-group">
            <label>Tanggal</label>
            <input type="date" id="hs-bayar-gab-tanggal">
          </div>
        </div>
        <div class="hs-row-2">
          <div class="hs-form-group">
            <label>Debit (Hutang/Beban)</label>
            <select id="hs-bayar-gab-akun-debit" style="display:none;pointer-events:none;position:absolute;width:0;height:0;opacity:0" tabindex="-1" aria-hidden="true"></select>
            <div class="hs-picker-trigger" onclick="hsAkunPickerOpen('hs-bayar-gab-akun-debit','hs-bayar-gab-akun-debit-label','debit')">
              <span id="hs-bayar-gab-akun-debit-label" style="color:var(--ink3)">Pilih akun...</span>
              <i class="ti ti-chevron-down"></i>
            </div>
          </div>
          <div class="hs-form-group">
            <label>Bayar dari (Kas/Bank)</label>
            <select id="hs-bayar-gab-akun-kredit" style="display:none;pointer-events:none;position:absolute;width:0;height:0;opacity:0" tabindex="-1" aria-hidden="true"></select>
            <div class="hs-picker-trigger" onclick="hsAkunPickerOpen('hs-bayar-gab-akun-kredit','hs-bayar-gab-akun-kredit-label','kredit')">
              <span id="hs-bayar-gab-akun-kredit-label" style="color:var(--ink3)">Pilih akun...</span>
              <i class="ti ti-chevron-down"></i>
            </div>
          </div>
        </div>
        <div class="hs-item-hint" style="margin-bottom:10px">Nominal dialokasikan otomatis ke bon paling lama dulu — kalau lebih dari 1 bon, sisanya lanjut ke bon berikutnya sampai nominal habis.</div>
        <div style="display:flex;gap:8px;align-items:flex-end">
          <div class="hs-form-group" style="flex:1;margin:0;min-width:0">
            <label>Catatan (opsional)</label>
            <input type="text" id="hs-bayar-gab-catatan" style="height:42px;box-sizing:border-box;width:100%">
          </div>
          <button onclick="hsSimpanBayarGabungan()" style="height:42px;box-sizing:border-box;padding:0 16px;border:none;border-radius:10px;background:#1f9d55;color:#fff;font-weight:700;white-space:nowrap;display:inline-flex;align-items:center;gap:6px;cursor:pointer"><i class="ti ti-cash"></i> Catat Pembayaran</button>
        </div>
      </div>
    </div>
  </div>

  <!-- ── PICKER TERPUSAT: PILIH BON (dipakai dari tombol "Bayar Utang" pas
       lagi "Semua Supplier" — pilih 1 bon dulu, baru lanjut ke sheet Detail
       Bon yang udah ada buat catat pembayarannya). ──
       2 level: (1) grup per supplier + sistem (P.O/Dropship, cuma dipisah
       kalau supplier itu dual-mode & emang punya bon belum lunas di
       dua-duanya — H SOLAH-case cuma 1 baris karena selalu P.O),
       (2) drill-in ke grup → list bon dengan kotak centang, pilih mana
       aja yang mau dibayar bareng. ── -->
  <div class="hs-picker-overlay" id="hs-bon-bayar-picker-overlay" onclick="if(event.target===this) hsBonBayarPickerClose()">
    <div class="hs-picker-box">
      <div class="hs-picker-title" style="display:flex;align-items:center;gap:8px">
        <button id="hs-bon-bayar-picker-back" onclick="hsBonBayarPickerBack()" style="display:none;background:none;border:none;padding:0;color:var(--ink);font-size:17px;cursor:pointer;flex:none"><i class="ti ti-arrow-left"></i></button>
        <span id="hs-bon-bayar-picker-title-text">Pilih Bon yang Mau Dibayar</span>
        <button type="button" onclick="hsBonBayarPickerClose()" aria-label="Tutup" style="margin-left:auto;background:none;border:none;padding:4px;color:var(--ink3);font-size:17px;cursor:pointer;flex:none"><i class="ti ti-x"></i></button>
      </div>
      <input type="text" id="hs-bon-bayar-picker-search" class="hs-picker-search" placeholder="Cari supplier / no nota..." oninput="hsBonBayarPickerFilter(this.value)">
      <div class="hs-picker-list" id="hs-bon-bayar-picker-list"></div>
      <div id="hs-bon-bayar-picker-footer" style="display:none;flex:none;padding:10px 16px;border-top:1px solid var(--ink4)">
        <button id="hs-bon-bayar-picker-confirm-btn" class="hs-btn-pill hs-btn-primary" style="width:100%;justify-content:center" onclick="hsBonBayarPickerConfirm()">Bayar</button>
      </div>
    </div>
  </div>

  <!-- ── PICKER: PILIH SKU VARIASI (7 Sep 2026) ──
       Base data-nya Kelola Produk (produk.sku_variasi), BUKAN ketik/pilih
       katalog+varian bebas lagi. Mode 'multi' (dari Tambah Barang) pakai
       checkbox + tombol konfirmasi di footer — 1 aksi bisa nge-link
       beberapa SKU size sekaligus ke 1 harga/supplier yang sama (kasus RH:
       flat 1 harga buat semua size Turtleneck). Mode 'single' (dari Edit
       Barang, karena 1 baris hutang_barang cuma nunjuk ke 1 produk) tinggal
       tap 1x langsung kepilih, gak pake checkbox. -->
  <div class="hs-picker-overlay" id="hs-sku-picker-overlay" onclick="if(event.target===this) hsBrgSkuPickerClose()">
    <div class="hs-picker-box">
      <button type="button" class="hs-picker-close" onclick="hsBrgSkuPickerClose()" aria-label="Tutup"><i class="ti ti-x"></i></button>
      <div class="hs-picker-title">Pilih SKU Variasi</div>
      <input type="text" id="hs-sku-picker-search" class="hs-picker-search" placeholder="Cari katalog / SKU..." oninput="hsBrgSkuPickerFilter(this.value)">
      <div class="hs-picker-list" id="hs-sku-picker-list"></div>
      <div id="hs-sku-picker-footer" style="display:none;flex:none;padding:10px 16px;border-top:1px solid var(--ink4)">
        <button id="hs-sku-picker-confirm-btn" class="hs-btn-pill hs-btn-primary" style="width:100%;justify-content:center" onclick="hsBrgSkuPickerConfirm()">Pilih</button>
      </div>
    </div>
  </div>

  <!-- ── MODAL: TAMBAH / EDIT MASTER BARANG ──
       Pakai .modal-overlay/.modal GLOBAL (sama kayak modal Paste Massal SKU
       di Kelola Produk) — proper, selalu di tengah, ga kepotong kayak
       bottom sheet. Kolom/field TETAP sama, cuma bungkusnya yang diganti. -->
  <div class="modal-overlay" id="hs-sheet-barang">
    <div class="modal" style="max-width:420px">
      <div class="modal-title" id="hs-barang-form-title"><i class="ti ti-package"></i> Tambah Barang</div>
      <input type="hidden" id="hs-brg-id">
      <div class="hs-form-group">
        <label>Supplier</label>
        <select id="hs-brg-supplier-select"></select>
        <input type="text" id="hs-brg-supplier-baru" placeholder="Nama supplier baru..." style="display:none;margin-top:8px">
      </div>
      <div class="hs-form-group">
        <label>SKU Variasi <span style="font-weight:400;text-transform:none;color:var(--ink3)">(dari Kelola Produk — boleh pilih lebih dari satu kalau harganya sama, mis. semua size)</span></label>
        <div class="hs-picker-trigger" id="hs-brg-sku-trigger" onclick="hsBrgSkuPickerOpen()">
          <span id="hs-brg-sku-trigger-label">Pilih SKU Variasi...</span>
          <i class="ti ti-chevron-down"></i>
        </div>
      </div>
      <div class="hs-form-group" id="hs-brg-variasi-rows-wrap" style="display:none">
        <label>SKU Variasi Supplier <span style="font-weight:400;text-transform:none;color:var(--ink3)">(buat bikin PO — bahasa supplier, per varian)</span></label>
        <div id="hs-brg-variasi-rows" style="display:flex;flex-direction:column;gap:6px"></div>
      </div>
      <div class="hs-form-group">
        <label>SKU Supplier <span style="font-weight:400;text-transform:none;color:var(--ink3)">(nama/kode versi supplier, bebas)</span></label>
        <input type="text" id="hs-brg-nama-supplier" placeholder="mis: RH_Turtleneck">
      </div>
      <div class="hs-row-2">
        <div class="hs-form-group" id="hs-brg-harga-dropship-wrap">
          <label>Harga Dropship /Lusin</label>
          <input type="text" id="hs-brg-harga" inputmode="numeric" placeholder="0">
        </div>
        <div class="hs-form-group" id="hs-brg-harga-po-wrap" style="display:none">
          <label>Harga P.O /Lusin</label>
          <input type="text" id="hs-brg-harga-po" inputmode="numeric" placeholder="0">
        </div>
      </div>
      <div class="modal-actions">
        <button class="btn btn-primary btn-sm" style="flex:1;justify-content:center" onclick="hsSimpanBarang()"><i class="ti ti-check"></i> Simpan</button>
        <button class="btn btn-danger btn-sm" id="hs-brg-btn-hapus" style="display:none" onclick="hsHapusBarang()"><i class="ti ti-trash"></i> Hapus</button>
        <button class="btn btn-sm" onclick="closeModal('hs-sheet-barang')">Batal</button>
      </div>
    </div>
  </div>

  <!-- ── MODAL: PASTE MASSAL MASTER BARANG ──
       Sama kayak di atas: .modal-overlay/.modal GLOBAL, biar tampilannya
       konsisten & proper kayak Paste Massal SKU di Kelola Produk. Kolom
       data & instruksinya TETAP beda (khusus Hutang Barang), cuma
       bungkus/tampilannya yang disamain. -->
  <div class="modal-overlay" id="hs-sheet-paste-barang">
    <div class="modal" style="max-width:560px">
      <div class="modal-title"><i class="ti ti-clipboard"></i> Paste Massal Barang</div>
      <div class="hs-form-group">
        <label>Supplier default (dipakai kalau baris data ga punya kolom Suplier)</label>
        <div class="hs-picker-trigger" id="hs-paste-supplier-trigger" onclick="hsSupPickerOpen('hs-paste-supplier-select','hs-paste-supplier-trigger-label')">
          <span id="hs-paste-supplier-trigger-label" style="color:var(--ink3)">— Pilih Supplier —</span>
          <i class="ti ti-chevron-down"></i>
        </div>
        <select id="hs-paste-supplier-select" style="display:none" onchange="hsOnPasteSupplierSelectChange()"></select>
        <input type="text" id="hs-paste-supplier-baru" placeholder="Nama supplier baru..." style="display:none;margin-top:8px">
      </div>
      <div style="font-size:12px;color:var(--ink3);margin:2px 0 10px;line-height:1.6">
        Copy dari Excel lalu paste di bawah.<br>
        <span style="display:flex;align-items:center;gap:8px"><span style="flex:1;min-width:0">Urutan kolom: <b>SKU Variasi → SKU Supplier → SKU Variasi Supplier → Supplier → Harga per Lusin → Harga PO per Lusin</b></span>
        <button type="button" class="btn btn-sm" id="hs-btn-salin-header-paste" onclick="hsSalinHeaderPaste()"><i class="ti ti-copy"></i> Salin</button></span>
        <b>SKU Variasi</b> (kolom ke-1) harus PERSIS sama kayak SKU di Kelola Produk (mis. <code>Turtleneck_HITAM-M</code>) — dari situ SKU Induk/katalog otomatis kebaca, gak perlu diketik terpisah lagi. Baris yang gak ketemu matchnya bakal ditandai ⚠ dan DILEWATIN pas disimpan (gak ke-import ngasal).<br>
        <b>SKU Supplier</b> = nama model di sisi supplier (mis. "TALI TENGAH"), <b>SKU Variasi Supplier</b> = versi spesifik per varian (mis. "Tali Tengah_Hitam") — dua-duanya bebas ketik, boleh dikosongin.<br>
        Kolom Supplier per baris opsional — kalau kosong, pakai Supplier default di atas. Nama Supplier yang belum ada otomatis dibikin baru.<br>
        Kolom <b>Harga PO per Lusin</b> (ke-6) opsional — cuma perlu diisi kalau suplier-nya P.O/dual-mode (RH-case).
      </div>
      <textarea id="hs-paste-area"
        style="width:100%;height:160px;font-family:var(--f);font-size:13px;padding:8px;border:2px solid var(--ink);background:var(--cream);color:var(--ink);resize:vertical;outline:none;border-radius:6px;box-sizing:border-box"
        placeholder="Paste di sini..."></textarea>
      <div id="hs-paste-preview" style="margin-top:10px;display:none">
        <div style="font-size:12px;font-weight:700;color:var(--ink3);margin-bottom:6px" id="hs-paste-count"></div>
        <div class="tbl-wrap" style="max-height:180px;overflow-y:auto">
          <table class="tbl"><thead><tr><th>SKU Variasi</th><th>SKU Supplier</th><th>SKU Variasi Supplier</th><th>Suplier</th><th>HPP/Lsn</th><th>HPP PO/Lsn</th></tr></thead>
          <tbody id="hs-paste-tbody"></tbody></table>
        </div>
      </div>
      <div class="modal-actions">
        <button class="btn btn-sm" onclick="hsParsePasteBarang()"><i class="ti ti-eye"></i> Preview</button>
        <button class="btn btn-primary btn-sm" id="hs-btn-simpan-paste-barang" style="display:none" onclick="hsSimpanPasteBarang()"><i class="ti ti-check"></i> Simpan Semua</button>
        <button class="btn btn-sm" onclick="closeModal('hs-sheet-paste-barang')">Batal</button>
      </div>
    </div>
  </div>

  <!-- ── PICKER TERPUSAT: PILIH SUPPLIER (dipakai di Paste Massal Barang) ──
       Selalu muncul di TENGAH layar (bukan bottom sheet, ga kepotong),
       terlepas dari modal Paste Massal di baliknya. ── -->
  <div class="hs-picker-overlay" id="hs-sup-picker-overlay" onclick="if(event.target===this) hsSupPickerClose()">
    <div class="hs-picker-box">
      <button type="button" class="hs-picker-close" onclick="hsSupPickerClose()" aria-label="Tutup"><i class="ti ti-x"></i></button>
      <div class="hs-picker-title">Pilih Supplier</div>
      <input type="text" id="hs-sup-picker-search" class="hs-picker-search" placeholder="Cari supplier..." oninput="hsSupPickerFilter(this.value)">
      <div class="hs-picker-list" id="hs-sup-picker-list"></div>
    </div>
  </div>

  <!-- ── PICKER BOTTOM SHEET: PILIH SUPPLIER buat Tambah/Edit Bon ──
       Beda dari .hs-sup-picker-overlay di atas (yg tengah layar): ini
       naik dari bawah kayak picker akun di Kas & Jurnal (pola BRImo).
       Numpuk di atas sheet Tambah/Edit Bon (hs-sheet-overlay-top). ── -->
  <div class="hs-sheet-overlay hs-sheet-overlay-top" id="hs-bon-sup-picker-overlay" onclick="if(event.target===this) hsBonSupPickerClose()">
    <div class="hs-sheet-page" style="max-height:80vh">
      <div class="hs-sheet-handle"><span></span></div>
      <div class="hs-sheet-header">
        <div class="hs-sheet-title">Pilih Supplier</div>
        <button class="hs-sheet-close" onclick="hsBonSupPickerClose()"><i class="ti ti-x"></i></button>
      </div>
      <input type="text" id="hs-bon-sup-picker-search" class="hs-picker-search" style="margin:0 16px 10px" placeholder="Cari supplier..." oninput="hsBonSupPickerFilter(this.value)">
      <div class="hs-picker-list" id="hs-bon-sup-picker-list" style="padding:2px 16px 16px"></div>
    </div>
  </div>

  <!-- ── PICKER BOTTOM SHEET: PILIH AKUN (dipakai form Bayar & Bayar Gabungan) ──
       Pola BRImo sama kayak hs-bon-sup-picker-overlay & picker akun Kas &
       Jurnal — naik dari bawah, numpuk di atas sheet Detail Bon / Bayar
       Gabungan (hs-sheet-overlay-top). Grouped per kelompok akun, filter
       debit/kredit ditentuin dari argumen 'posisi' pas dibuka (lihat
       hsAkunPickerOpen). Ganti native <select> yg dulu dipakai di sini —
       25 Sep 2026, biar konsisten sama picker lain di modul ini &
       stabil di Android (gak pakai native select menu). ── -->
  <div class="hs-sheet-overlay hs-sheet-overlay-top" id="hs-akun-picker-overlay" onclick="if(event.target===this) hsAkunPickerClose()">
    <div class="hs-sheet-page" style="max-height:80vh">
      <div class="hs-sheet-handle"><span></span></div>
      <div class="hs-sheet-header">
        <div class="hs-sheet-title" id="hs-akun-picker-title">Pilih Akun</div>
        <button class="hs-sheet-close" onclick="hsAkunPickerClose()"><i class="ti ti-x"></i></button>
      </div>
      <input type="text" id="hs-akun-picker-search" class="hs-picker-search" style="margin:0 16px 10px" placeholder="Cari akun..." oninput="hsAkunPickerFilter(this.value)">
      <div class="hs-picker-list" id="hs-akun-picker-list" style="padding:2px 16px 16px"></div>
    </div>
  </div>

  <!-- ── PICKER TERPUSAT: PILIH BARANG (dipakai di baris item Tambah Bon) ──
       Ganti native <select> yg dropdown-nya item hitam kontras & masih ada
       opsi "Manual" — sekarang HARUS dari Master Barang, gak ada jalan lain. ── -->
  <div class="hs-picker-overlay" id="hs-brg-picker-overlay" onclick="if(event.target===this) hsBrgPickerClose()">
    <div class="hs-picker-box">
      <button type="button" class="hs-picker-close" onclick="hsBrgPickerClose()" aria-label="Tutup"><i class="ti ti-x"></i></button>
      <div class="hs-picker-title">Pilih Barang</div>
      <input type="text" id="hs-brg-picker-search" class="hs-picker-search" placeholder="Cari barang..." oninput="hsBrgPickerFilter(this.value)">
      <div class="hs-picker-list" id="hs-brg-picker-list"></div>
    </div>
  </div>

  <!-- ── RINCIAN GRUP SUPPLIER di Jurnal Re-Stock: daftar bon per tanggal milik satu supplier ── -->
  <div class="hs-picker-overlay" id="hs-bongrp-overlay" onclick="if(event.target===this) hsBonGrupClose()">
    <div class="hs-picker-box" style="max-width:520px;height:78vh;max-height:640px">
      <button type="button" class="hs-picker-close" onclick="hsBonGrupClose()" aria-label="Tutup"><i class="ti ti-x"></i></button>
      <div class="hs-picker-title" id="hs-bongrp-title"></div>
      <div class="hs-picker-list" id="hs-bongrp-list" style="flex:1 1 0;padding:2px 12px 14px"></div>
    </div>
  </div>

  <!-- ── PICKER: TAMBAH PO DI RE STOCK — semua SKU produk (bukan cuma rekomendasi) ── -->
  <div class="hs-picker-overlay" id="hs-rs-picker-overlay" onclick="if(event.target===this) hsRestockTambahClose()">
    <div class="hs-picker-box" style="max-width:400px;height:78vh;max-height:640px">
      <button type="button" class="hs-picker-close" onclick="hsRestockTambahClose()" aria-label="Tutup"><i class="ti ti-x"></i></button>
      <div class="hs-picker-title">Tambah PO — Pilih SKU</div>
      <div style="position:relative;flex:none;display:flex;flex-direction:column">
        <input type="text" id="hs-rs-picker-search" class="hs-picker-search" autocomplete="off" style="padding-right:34px" placeholder="Cari di semua SKU..." oninput="hsRestockTambahRender(this.value)">
        <button type="button" id="hs-rs-picker-clear" onclick="hsRestockTambahCari('')" aria-label="Hapus pencarian" style="display:none;position:absolute;right:22px;top:9px;width:22px;height:22px;border:none;border-radius:50%;background:var(--ink4);color:var(--ink3);font-size:13px;cursor:pointer;padding:0;align-items:center;justify-content:center"><i class="ti ti-x"></i></button>
      </div>
      <div class="hs-picker-list" id="hs-rs-picker-list" style="flex:1 1 0"></div>
      <div id="hs-rs-picker-pesan" style="flex:none;max-height:36%;overflow-y:auto;border-top:1px solid var(--ink4);padding:8px 16px"></div>
      <div style="flex:none;padding:8px 16px 14px"><button type="button" class="btn btn-primary btn-sm" style="width:100%" onclick="hsRestockTambahClose()">Selesai</button></div>
    </div>
  </div>
`;

// ─── STATE ──────────────────────────────────────────────────────
var _hsView            = 'overview';   // 'overview' | 'restock' | 'bon' | 'po' | 'pembayaran' | 'master'
var _hsSupplierList     = [];     // [{id, nama, kontak, jenis: 'dropship'|'reseller'}]
var _hsBonList          = [];     // [{id, supplier_id, tanggal, no_nota, total, status, catatan, ...}]
var _hsPembayaranAll    = [];     // semua hutang_pembayaran
var _hsBarangMaster     = [];     // semua hutang_barang (master katalog per supplier)
var _hsKatalogList      = [];     // distinct produk.katalog, dipakai Paste Massal Master Barang (belum diubah)
var _hsProdukAll        = [];     // SEMUA baris produk {id, katalog, sku_variasi} (7 Sep 2026) — base data buat picker "Pilih SKU Variasi" di Tambah/Edit Barang manual, gantiin dropdown SKU Induk + ketik Varian Warna
var _hsAkunKas          = [];     // kas_akun, buat select debit/kredit pembayaran
var _hsAkunSaldo        = {};     // { akun_id: saldo (debit - kredit, semua periode) } — tampil di picker "Bayar dari"
var _hsFilterSupplier   = null;   // null = semua (dipakai bareng di tab Bon & Master)
var _hsItemRows         = [];     // baris item form Tambah/Edit Bon
var _hsCurrentBonId     = null;   // bon yg lagi dibuka di sheet detail
var _hsCurrentBonItems  = [];     // item hutang_bon_item milik bon yg lagi dibuka di sheet detail — dipakai ulang buat render picker Terima Barang (hindari fetch 2x)
var _hsCurrentBonSupplierId = null; // supplier_id yg lagi aktif di form Tambah/Edit Bon
var _hsCurrentBonMode = 'dropship'; // 'dropship'|'po' — mode harga aktif di form Tambah/Edit Bon (cuma relevan buat supplier dual-mode: is_dropship & is_reseller dua-duanya true; reseller-murni selalu 'po')
var _hsBayarGabSupplierId = null; // supplier_id yg lagi aktif di sheet Bayar Utang (gabungan)
var _hsBayarGabBonIds = null; // array bon id spesifik (dari drill-in checkbox picker) — null = semua bon belum lunas milik supplier (perilaku lama)

// ─── LOAD ───────────────────────────────────────────────────────
async function loadHutangSupplier() {
  try {
    const [supplier, bon, pembayaran, barang, akun, produk, jurnal] = await Promise.all([
      dbGet('hutang_supplier', '&order=nama.asc'),
      dbGet('hutang_bon',      '&order=tanggal.desc,created_at.desc'),
      dbGet('hutang_pembayaran', '&order=tanggal.desc'),
      dbGet('hutang_barang',   '&order=katalog_produk.asc'),
      dbGetAkun(       '&order=kode.asc'),
      // 26 Sep 2026: select diperlebar (+boss,hpp) buat kebutuhan auto
      // stock-in dari "Barang Diterima" — lihat _hsAutoStockInFromBon().
      dbGet('produk',          '&order=katalog.asc,sku_variasi.asc'),   // 21 Nov 2026: tanpa &select= supaya kolom arsip ikut terbaca
      dbGet('jurnal',          '&entitas=eq.usaha&select=akun_debit_id,akun_kredit_id,nominal,debit'),
    ]);
    _hsSupplierList  = supplier || [];
    _hsBonList       = bon || [];
    _hsPembayaranAll = pembayaran || [];
    _hsBarangMaster  = barang || [];
    _hsAkunKas       = akun || [];
    _hsAkunSaldo     = {};
    (jurnal || []).forEach(function(r) {
      var n = r.nominal || r.debit || 0;
      if (r.akun_debit_id)  _hsAkunSaldo[r.akun_debit_id]  = (_hsAkunSaldo[r.akun_debit_id]  || 0) + n;
      if (r.akun_kredit_id) _hsAkunSaldo[r.akun_kredit_id] = (_hsAkunSaldo[r.akun_kredit_id] || 0) - n;
    });
    _hsProdukAll     = produk || [];

    var katSet = {};
    (produk || []).forEach(function(p) { if (p.katalog) katSet[p.katalog] = true; });
    _hsKatalogList = Object.keys(katSet).sort(function(a,b){ return a.localeCompare(b,'id'); });

    hsRenderSupplierCards();
    hsRenderOverview();
    hsRenderBonList();
    hsRenderPembayaranList();
    hsRenderMasterList();
    _hsDsAfterLoad();   // 3 Okt 2026: penanda 'harga belum ada' + catch-up bon dropship otomatis (tidak di-await)
  } catch(e) {
    console.error('loadHutangSupplier error', e);
    var list = document.getElementById('hs-bon-list');
    if (list) list.innerHTML = '<div class="hs-empty">Gagal memuat data: ' + (e.message||e) + '</div>';
  }
}

// Sisa hutang 1 bon = total - sum(pembayaran)
function _hsSisaDari(bon, pembayaran) {
  var bayar = pembayaran.filter(function(p){ return p.bon_id === bon.id; })
    .reduce(function(s,p){ return s + (p.nominal||0); }, 0);
  return { bayar: bayar, sisa: Math.max(0, (bon.total||0) - bayar) };
}
function _hsSisaBon(bon) { return _hsSisaDari(bon, _hsPembayaranAll); }

// ─── PEMBAYARAN BON: satu aturan untuk Bayar Utang (halaman ini) DAN form Transaksi Kas & Jurnal (kas.js) ───
// Dua pintu bayar supplier: (1) form Bayar Utang, (2) Kas & Jurnal → + Transaksi → Uang Keluar dengan akun debit bersaklar
// "Hutang Barang". Dua-duanya memakai fungsi di bawah, jadi alokasi (bon tertua dulu), penulisan hutang_pembayaran, dan penandaan
// lunas tidak bisa beda hasil. Jurnal kas ditulis pemanggilnya; yang gagal di tengah dibatalkan (tidak ada yang setengah tersimpan).

// Hutang barang aktif per supplier (bon belum lunas dengan sisa > 0), bon tertua dulu. Tidak menyentuh state halaman ini.
async function hsMuatHutangAktif() {
  var data = await Promise.all([
    dbGet('hutang_supplier', '&order=nama.asc'),
    dbGet('hutang_bon', '&status=neq.lunas&order=tanggal.asc,created_at.asc'),
  ]);
  var supplier = data[0] || [], bon = data[1] || [];
  var bayar = bon.length ? await dbGet('hutang_pembayaran', '&bon_id=in.(' + bon.map(function(b) { return b.id; }).join(',') + ')') : [];
  var grup = [];
  supplier.forEach(function(sup) {
    var bons = bon.filter(function(b) { return b.supplier_id === sup.id; }).map(function(b) {
      var st = _hsSisaDari(b, bayar || []);
      return { bon: b, bayar: st.bayar, sisa: st.sisa };
    }).filter(function(x) { return x.sisa > 0; });
    if (bons.length) grup.push({ supplier: sup, bons: bons, totalSisa: bons.reduce(function(t, x) { return t + x.sisa; }, 0) });
  });
  return grup;
}
// Alokasi murni: items [{id, sisa}] sudah berurutan (tertua dulu) → {bagian: [{id, bagian, sisa}], sisaNominal}. sisaNominal > 0 = kelebihan.
function hsAlokasiBayar(items, nominal) {
  var sisaNominal = nominal, bagian = [];
  for (var i = 0; i < items.length && sisaNominal > 0; i++) {
    if (!(items[i].sisa > 0)) continue;
    var b = Math.min(sisaNominal, items[i].sisa);
    bagian.push({ id: items[i].id, bagian: b, sisa: items[i].sisa });
    sisaNominal -= b;
  }
  return { bagian: bagian, sisaNominal: sisaNominal };
}
// Tulis 1 pembayaran bon + tandai lunas kalau sisanya habis. Kalau penandaan lunas gagal, baris pembayarannya dibatalkan.
// jurnalId = baris jurnal kas yang jadi pasangan pembayaran ini (hutang_pembayaran.jurnal_id) → Kas & Jurnal bisa menampilkan data bon-nya,
// dan menghapus jurnal itu membatalkan pembayarannya. Kolom belum ada (migrasi belum dijalankan) → tetap tersimpan, tanpa tautan.
async function hsCatatBayarBon(bonId, bagian, sisaSebelum, tanggal, kasAkunId, catatan, jurnalId) {
  var baris = { bon_id: bonId, tanggal: tanggal, nominal: bagian, kas_akun_id: kasAkunId, catatan: catatan, jurnal_id: jurnalId || null };
  var r;
  try { r = await dbInsert('hutang_pembayaran', baris); }
  catch (e) {
    if (!/jurnal_id/i.test((e && e.message) || '')) throw e;
    delete baris.jurnal_id;
    r = await dbInsert('hutang_pembayaran', baris);
  }
  var lunas = bagian >= sisaSebelum;
  if (lunas) {
    try { await dbUpdate('hutang_bon', bonId, { status: 'lunas' }); }
    catch (e) { try { await dbDelete('hutang_pembayaran', r[0].id); } catch (e2) {} throw e; }
  }
  return { id: r[0].id, lunas: lunas };
}
// Pintu Kas & Jurnal: jurnalnya sudah ditulis kas.js (1 baris per akun kredit; patungan = beberapa; id-nya di kreditRows[i].jurnal_id). Di sini hanya sisi bon:
// tiap baris kredit dialokasikan ke bon terpilih (tertua dulu) memakai sisa TERBARU dari database. Gagal di tengah → semua yang sudah
// tertulis dibatalkan lalu error dilempar (kas.js lalu membatalkan jurnalnya).
async function hsCatatBayarKas(bonIds, kreditRows, tanggal, catatan) {
  var grup = await hsMuatHutangAktif();
  var sisaMap = {}, statusLama = {}, urut = [];
  grup.forEach(function(g) {
    g.bons.forEach(function(x) {
      if (bonIds.map(String).indexOf(String(x.bon.id)) !== -1) { sisaMap[x.bon.id] = x.sisa; statusLama[x.bon.id] = x.bon.status; urut.push(x.bon); }
    });
  });
  urut.sort(function(a, b) { return new Date(a.tanggal) - new Date(b.tanggal); });
  var dibuat = [];
  try {
    for (var k = 0; k < kreditRows.length; k++) {
      var al = hsAlokasiBayar(urut.map(function(b) { return { id: b.id, sisa: sisaMap[b.id] }; }), kreditRows[k].nominal);
      for (var i = 0; i < al.bagian.length; i++) {
        var p = al.bagian[i];
        var r = await hsCatatBayarBon(p.id, p.bagian, p.sisa, tanggal, kreditRows[k].akun_kredit_id, catatan, kreditRows[k].jurnal_id);
        dibuat.push({ id: r.id, bonId: p.id, lunas: r.lunas });
        sisaMap[p.id] -= p.bagian;
      }
    }
  } catch (e) {
    for (var d = dibuat.length - 1; d >= 0; d--) {
      try { await dbDelete('hutang_pembayaran', dibuat[d].id); } catch (e2) {}
      if (dibuat[d].lunas) { try { await dbUpdate('hutang_bon', dibuat[d].bonId, { status: statusLama[dibuat[d].bonId] || 'belum_lunas' }); } catch (e3) {} }
    }
    throw e;
  }
  return dibuat.length;
}

// ─── Kas & Jurnal membaca / membalik pembayaran bon lewat hutang_pembayaran.jurnal_id ───
// Peta jurnal.id → [{supplier, noNota, dariPo, bonTanggal, bagian, sisa}] untuk semua jurnal yang membayar bon (satu jurnal bisa
// membayar beberapa bon). sisa = sisa bon SESUDAH pembayaran itu (pembayaran urut tanggal lalu id). Melempar error kalau kolom jurnal_id belum ada.
async function hsInfoBayarPerJurnal() {
  var bayar = await dbGet('hutang_pembayaran', '&jurnal_id=not.is.null');
  if (!bayar || !bayar.length) return {};
  var ids = bayar.map(function(p) { return p.bon_id; }).filter(function(v, i, a) { return a.indexOf(v) === i; }).join(',');
  var d = await Promise.all([
    dbGet('hutang_bon', '&id=in.(' + ids + ')'),
    dbGet('hutang_pembayaran', '&bon_id=in.(' + ids + ')'),
    dbGet('hutang_supplier', '&order=nama.asc'),
  ]);
  var bons = d[0] || [], semua = d[1] || [], supplier = d[2] || [];
  var peta = {};
  bayar.forEach(function(p) {
    var bon = bons.find(function(b) { return b.id === p.bon_id; });
    if (!bon) return;
    var sup = supplier.find(function(x) { return x.id === bon.supplier_id; });
    var terbayar = semua.filter(function(x) { return x.bon_id === bon.id && (x.tanggal < p.tanggal || (x.tanggal === p.tanggal && x.id <= p.id)); })
      .reduce(function(t, x) { return t + (x.nominal || 0); }, 0);
    (peta[p.jurnal_id] = peta[p.jurnal_id] || []).push({
      supplier: sup ? sup.nama : '—', noNota: bon.no_nota || null, dariPo: !!bon.dari_po, bonTanggal: bon.tanggal,
      bagian: p.nominal || 0, sisa: Math.max(0, (bon.total || 0) - terbayar),
    });
  });
  return peta;
}
// Pembayaran bon yang tertaut ke sebuah jurnal. Diambil kas.js SEBELUM jurnal dihapus (sesudahnya jurnal_id jadi NULL).
async function hsAmbilBayarJurnal(jurnalId) {
  return await dbGet('hutang_pembayaran', '&jurnal_id=eq.' + jurnalId);
}
// Batalkan pembayaran bon itu: hapus barisnya; bon yang tadinya lunas kembali 'belum_lunas' kalau sisanya jadi > 0 lagi.
async function hsBatalkanBayarBon(daftar) {
  var bonIds = [];
  for (var i = 0; i < daftar.length; i++) {
    await dbDelete('hutang_pembayaran', daftar[i].id);
    if (bonIds.indexOf(daftar[i].bon_id) === -1) bonIds.push(daftar[i].bon_id);
  }
  for (var j = 0; j < bonIds.length; j++) {
    var rows = await dbGet('hutang_bon', '&id=eq.' + bonIds[j]);
    var bon = rows && rows[0];
    if (!bon || bon.status !== 'lunas') continue;
    var bayar = await dbGet('hutang_pembayaran', '&bon_id=eq.' + bonIds[j]);
    if (_hsSisaDari(bon, bayar || []).sisa > 0) await dbUpdate('hutang_bon', bon.id, { status: 'belum_lunas' });
  }
}

// ─── RE STOCK (PO) — rekomendasi order khusus supplier Reseller,
// dibanding sama saldo Kas & Bank gabungan. Standalone (query+hitung
// sendiri, gak manggil fungsi restock.js/kas.js), formula ROP identik
// restock.js: Avg Harian = qty14/14, Safety = AvgHarian×buffer_hari,
// ROP = (AvgHarian×lead_time)+Safety, QtyOrder = ROP dibulatkan ke atas
// ke kelipatan terdekat (BUKAN dikurangin sisa stok — skema ROP klasik:
// begitu sisa stok nembus/di bawah titik ROP → trigger reorder qty baku).
// Trigger reorder: sisa_stok <= rop_raw (kalau sisa gak diketahui, tetap
// dimasukin biar keliatan/gak silently hilang). Filter fast-move: SKU
// wajib ada penjualan dalam 7 hari terakhir buat direkomendasikan — biar
// minimum-order floor supplier gak "maksa" restock barang yg udah gak
// gerak. 30 Agu 2026. ──────────────────────────────────────────────
var _hsRestockItems     = [];
var _hsPoList = [];   // Daftar PO: pesanan yang sedang disusun {sku,katalog,varian,boss,qty,harga_pcs,harga_sumber} — tersimpan di Supabase (hutang_po_draft), sama di semua perangkat
var _hsPoDb      = {};    // sku → {id, qty}: salinan baris database, untuk menghitung selisih saat sinkron
var _hsPoDirty   = false;
var _hsPoTimer   = null;
var _hsPoQueue   = Promise.resolve();
async function _hsPoMuat() {
  await _hsPoFlush();
  try {
    var rows = await dbGet('hutang_po_draft', '&order=id.asc');
    _hsPoDb = {};
    _hsPoList = rows.map(function(r) {
      _hsPoDb[r.sku] = { id: r.id, qty: r.qty };
      return { sku: r.sku, katalog: r.katalog, varian: r.varian, boss: r.boss, qty: r.qty, harga_pcs: parseFloat(r.harga_pcs) || 0, harga_sumber: r.harga_sumber };
    });
  } catch (e) { alert('Daftar PO gagal dibaca dari database: ' + (e.message || e)); }
}
function _hsPoSave() {
  _hsPoDirty = true;
  clearTimeout(_hsPoTimer);
  _hsPoTimer = setTimeout(_hsPoFlush, 500);
}
function _hsPoFlush() {
  clearTimeout(_hsPoTimer);
  if (_hsPoDirty) { _hsPoDirty = false; _hsPoQueue = _hsPoQueue.then(_hsPoSync); }
  return _hsPoQueue;
}
async function _hsPoSync() {
  try {
    var ada = {};
    for (var i = 0; i < _hsPoList.length; i++) {
      var x = _hsPoList[i], d = _hsPoDb[x.sku];
      ada[x.sku] = true;
      if (!d) {
        var r = await dbInsert('hutang_po_draft', { sku: x.sku, katalog: x.katalog, varian: x.varian, boss: x.boss, qty: x.qty, harga_pcs: x.harga_pcs, harga_sumber: x.harga_sumber });
        _hsPoDb[x.sku] = { id: r[0].id, qty: x.qty };
      } else if (d.qty !== x.qty) {
        await dbUpdate('hutang_po_draft', d.id, { qty: x.qty });
        d.qty = x.qty;
      }
    }
    for (var sku in _hsPoDb) {
      if (!ada[sku]) { await dbDelete('hutang_po_draft', _hsPoDb[sku].id); delete _hsPoDb[sku]; }
    }
  } catch (e) { alert('Gagal menyimpan Daftar PO: ' + (e.message || e)); }
}
function _hsPoCari(sku) { return _hsPoList.find(function(x) { return x.sku === sku; }); }
var _hsRestockCashTotal = 0;
var _hsRestockProduk    = [];   // semua produk non-arsip (bahan picker + PO)
var _hsRestockHbByProduk = {};  // produk_id → baris hutang_barang
var _hsRestockSisaMap   = {};   // SKU → sisa stok

function _hsBulatkanKelipatan(nilai, kelipatan, min_order) {
  if (nilai <= 0) nilai = 0.01;
  var k   = kelipatan || 1;
  var raw = Math.ceil(nilai / k) * k;
  return Math.max(raw, min_order || k);
}

async function hsLoadRestockPO() {
  var listEl = document.getElementById('hs-restock-list');
  if (listEl) listEl.innerHTML = '<tr><td colspan="9" class="hs-empty">Memuat...</td></tr>';
  try {
    var today  = new Date();
    var d14    = new Date(today); d14.setDate(d14.getDate() - 13);
    var dari14 = tglLokal(d14);
    var d7     = new Date(today); d7.setDate(d7.getDate() - 6);
    var dari7  = tglLokal(d7);

    await _hsPoMuat();   // Daftar PO (database) ikut dimuat supaya centang di tab Saran benar
    var [penjualan14, produkAll, stokData, jurnalAll, kasAkun, jurnalKas, barangAll] = await Promise.all([
      dbGet('jurnal_penjualan', '&select=sku,qty,tanggal&or=(order_status.neq.CANCELLED,order_status.is.null)&tanggal=gte.' + dari14),
      dbGet('produk',           '&order=katalog.asc'),
      dbGet('stok'),
      dbGet('jurnal_penjualan', '&select=sku,qty&kirim_dropship=eq.false&or=(order_status.neq.CANCELLED,order_status.is.null)'),   // stok keluar all-time: penjualan via dropship tidak mengurangi stok
      dbGetAkun(),
      dbGet('jurnal', '&entitas=eq.usaha&select=akun_debit_id,akun_kredit_id,nominal'),
      dbGet('hutang_barang'),
    ]);
    // 15 Sep 2026: ROP config (lead_time/min_order/kelipatan/budget/catatan)
    // udah dipindah dari tabel restock_supplier ke hutang_supplier langsung
    // (1 sumber, dicocokin by ID lewat _hsSupplierList yang udah ke-load).
    // Tabel restock_supplier gak dipake lagi di sini.

    // ── Cash Kas & Bank, semua akun digabung ──
    var kasBankIds = {};
    (kasAkun || []).forEach(function(a) {
      if (akunIsKas(a)) {
        kasBankIds[a.id] = true;
      }
    });
    var cashTotal = 0;
    (jurnalKas || []).forEach(function(r) {
      var n = r.nominal || 0;
      if (kasBankIds[r.akun_debit_id])  cashTotal += n;
      if (kasBankIds[r.akun_kredit_id]) cashTotal -= n;
    });
    _hsRestockCashTotal = cashTotal;

    // ── Supplier PO = hutang_supplier.is_reseller ──
    var poSupplierSet = {};
    (_hsSupplierList || []).forEach(function(s) {
      if (s.is_reseller) poSupplierSet[(s.nama || '').trim().toUpperCase()] = true;
    });

    // ── Sisa stok per SKU — identik stok.js/restock.js ──
    var masukMap = {};
    (stokData || []).forEach(function(s) {
      var key = (s.sku_variasi || '').trim().toUpperCase();
      if (key) masukMap[key] = s.stok_masuk || 0;
    });
    var keluarMap = {};
    (jurnalAll || []).forEach(function(r) {
      var key = (r.sku || '').trim().toUpperCase();
      if (key) keluarMap[key] = (keluarMap[key] || 0) + (r.qty || 0);
    });
    var sisaMap = {};
    Object.keys(masukMap).forEach(function(k) { sisaMap[k] = masukMap[k] - (keluarMap[k] || 0); });

    var produkMap = {};
    (produkAll || []).filter(function(p) { return !p.arsip && !zIsDiscontinue(p); }).forEach(function(p) {   // 21 Nov 2026: SKU arsip tidak ikut; 27 Nov 2026: SKU discontinue juga tidak disarankan Re Stock
      var key = (p.sku_variasi || p.sku || '').trim().toUpperCase();
      if (key) produkMap[key] = p;
    });

    // ── Link ke Master Barang (7 Sep 2026) — kalau SKU udah di-link lewat
    // produk_id (fitur baru), pakai harga & nama dari situ (lebih akurat,
    // per-SKU-spesifik) buat itung "Nilai" & nampilin nama yg operator
    // ngerti pas bikin PO. SKU yang BELUM di-link tetap fallback ke
    // produk.hpp (perilaku lama, gak putus). ──
    var hbByProdukId = {};
    (barangAll || []).forEach(function(b) {
      if (b.produk_id) hbByProdukId[b.produk_id] = b;
    });

    _hsRestockProduk     = (produkAll || []).filter(function(p) { return !p.arsip; });
    _hsRestockHbByProduk = hbByProdukId;
    _hsRestockSisaMap    = sisaMap;

    var qtyMap = {};
    var sales7Map = {};
    (penjualan14 || []).forEach(function(row) {
      var sku = (row.sku || '').trim().toUpperCase();
      if (!sku) return;
      qtyMap[sku] = (qtyMap[sku] || 0) + (row.qty || 0);
      if (row.tanggal >= dari7) sales7Map[sku] = (sales7Map[sku] || 0) + (row.qty || 0);
    });

    var supplierMap = {};
    (_hsSupplierList || []).forEach(function(s) {
      var key = (s.nama || '').trim().toUpperCase();
      supplierMap[key] = {
        lead_time:   s.lead_time   || 7,
        min_order:   s.min_order   || 6,
        kelipatan:   s.kelipatan   || s.min_order || 6,
        buffer_hari: 3,
      };
    });
    var DEFAULT_SUP = { lead_time: 7, min_order: 6, kelipatan: 6, buffer_hari: 3 };

    var dsSupMap = await zDsLoadSuppliers();   // status dropship per produk (supabase.js)
    var items = [];
    Object.keys(qtyMap).forEach(function(sku) {
      var p = produkMap[sku];
      if (!p) return;

      // 9 Sep 2026: kalau SKU ini udah di-link RESMI ke Master Barang, link
      // itu (hutang_barang.supplier_id) yang jadi sumber kebenaran "siapa
      // supplier-nya" — BUKAN lagi field Boss (text bebas, ketik manual) di
      // Kelola Produk, yang bisa aja udah basi/gak sinkron. Kasus nyata yang
      // ketemu: Turtleneck_Coksu-XL Boss-nya masih "DIMI" (DIMI belum
      // ditambah ke Kelola Supplier sama sekali), padahal SKU itu udah
      // resmi di-link ke RH (yang notabene udah Reseller/PO) di Master
      // Barang. Fallback ke Boss text CUMA kalau SKU itu belum pernah
      // di-link ke Master Barang sama sekali.
      var hb = hbByProdukId[p.id];
      var resolvedSupplier = null;
      var bossKey;
      if (hb && hb.supplier_id) {
        resolvedSupplier = _hsSupplierList.find(function(s) { return s.id === hb.supplier_id; });
      }
      if (resolvedSupplier) {
        bossKey = resolvedSupplier.nama.toUpperCase();
      } else {
        bossKey = (p.boss || '').trim().toUpperCase();
      }

      var isReseller = resolvedSupplier ? !!resolvedSupplier.is_reseller : !!poSupplierSet[bossKey];
      if (!isReseller) return; // cuma supplier Reseller/PO yang masuk
      // 30 Sep 2026: produk dropship (mis. ZS_ dari RH yang Dropship + Reseller) tidak disetok → tidak pernah di-PO.
      // Pakai supplier hasil link Master Barang (bossKey) supaya konsisten dengan penentuan PO di atas.
      if (zIsDropship({ boss: bossKey, dropship: p.dropship === true, sistem_override: p.sistem_override }, dsSupMap, masukMap[sku])) return;

      // ── Filter fast-move: harus ada penjualan dalam 7 hari terakhir.
      // SKU yg cuma kejual di hari ke-8..14 (gak gerak minggu ini) TIDAK
      // direkomendasikan restock di sini walau ROP-nya kebulet ke floor
      // kelipatan supplier — biar modal gak numpuk di barang yg gak laku. ──
      if (!sales7Map[sku] || sales7Map[sku] <= 0) return;

      var qty14       = qtyMap[sku];
      var sup         = supplierMap[bossKey] || DEFAULT_SUP;
      var avg_harian  = qty14 / 14;
      var safety      = avg_harian * sup.buffer_hari;
      var rop_raw     = (avg_harian * sup.lead_time) + safety;
      var sisa        = sisaMap[sku] !== undefined ? sisaMap[sku] : null;

      // ── Trigger reorder klasik: cuma muncul kalau sisa stok SEKARANG
      // udah nyampe/nembus titik ROP. Kalau sisa masih di atas ROP,
      // belum waktunya reorder — walau SKU-nya fast-move & rop_raw kecil
      // kebulet ke floor kelipatan, jangan dimasukin dulu. Qty Order tetap
      // dihitung penuh dari ROP (BUKAN dikurangin sisa) begitu trigger nyala. ──
      if (sisa !== null && sisa > rop_raw) return;

      var qty_order   = _hsBulatkanKelipatan(rop_raw, sup.kelipatan, sup.min_order);

      // Harga per pcs: prioritas dari Master Barang (kalau udah di-link) —
      // harga_po_per_lusin didahuluin (relevan buat SKU yg emang mode P.O),
      // fallback ke harga_per_lusin (dropship), baru fallback terakhir ke
      // produk.hpp (HPP internal, dipakai kalau belum pernah di-link sama sekali).
      var hargaPerPcs = p.hpp || 0;
      var sumberHarga = 'hpp';
      if (hb) {
        var hargaLusin = hb.harga_po_per_lusin || hb.harga_per_lusin;
        if (hargaLusin) { hargaPerPcs = hargaLusin / 12; sumberHarga = 'hutang_barang'; }
      }
      var nilai       = hargaPerPcs * qty_order;
      var dos         = (sisa !== null && avg_harian > 0) ? Math.round(sisa / avg_harian) : null;

      if (qty_order <= 0) return;

      var prioritas = 'PERLU';
      if (dos !== null && dos <= sup.lead_time) prioritas = 'SEGERA';
      else if (sisa !== null && sisa <= 3)       prioritas = 'SEGERA';
      else if (dos !== null && dos <= 14)        prioritas = 'PERLU';
      else                                        prioritas = 'TUNDA';

      // ── Varian: bagian setelah underscore terakhir di SKU Variasi
      // (mis. "CALYRA_HITAM" → "HITAM"). Fallback ke SKU penuh kalau
      // gak ada underscore. ──
      var uIdx  = sku.lastIndexOf('_');
      var varian = uIdx >= 0 ? sku.slice(uIdx + 1) : sku;

      items.push({
        sku: sku, katalog: p.katalog || '—', varian: varian, boss: bossKey,
        sisa: sisa, qty_order: qty_order, nilai: nilai, harga_pcs: hargaPerPcs, prioritas: prioritas, dos: dos,
        sku_variasi_supplier: hb ? (hb.sku_variasi_supplier || '') : '',
        harga_sumber: sumberHarga,
      });
    });

    var prioRank = { SEGERA: 0, PERLU: 1, TUNDA: 2 };
    items.sort(function(a, b) {
      var pa = prioRank[a.prioritas], pb = prioRank[b.prioritas];
      if (pa !== pb) return pa - pb;
      return (a.dos === null ? 999 : a.dos) - (b.dos === null ? 999 : b.dos);
    });

    _hsRestockItems   = items;
    hsRenderRestockList();
  } catch(e) {
    console.error('hsLoadRestockPO error', e);
    var el = document.getElementById('hs-restock-list');
    if (el) el.innerHTML = '<tr><td colspan="8" class="hs-empty">Gagal memuat: ' + (e.message || e) + '</td></tr>';
  }
}

function hsRenderRestockList() {
  var cashEl = document.getElementById('hs-restock-cash-total');
  if (cashEl) cashEl.textContent = fmtRpFull(_hsRestockCashTotal);

  var listEl = document.getElementById('hs-restock-list');
  if (!listEl) return;

  if (!_hsRestockItems.length) {
    listEl.innerHTML = '<tr><td colspan="9" class="hs-empty">Gak ada rekomendasi restock buat supplier PO saat ini.</td></tr>';
    hsRestockUpdateRunningTotal();
    return;
  }

  listEl.innerHTML = _hsRestockItems.map(function(it, i) {
    var checked = _hsPoCari(it.sku) ? 'checked' : '';
    var skuAttr = it.sku.replace(/'/g, "\\'");
    var sisaTxt = it.sisa !== null ? it.sisa : '—';
    var skuVarSupCell = it.sku_variasi_supplier
      ? _hsEsc(it.sku_variasi_supplier)
      : '<span style="color:var(--ink3);font-style:italic;font-size:11px">belum di-link</span>';
    var nilaiTitle = it.harga_sumber === 'hutang_barang' ? 'Harga dari Master Barang' : 'Harga dari HPP internal (belum di-link ke Master Barang)';
    return '<tr data-sku="' + _hsEsc(it.sku) + '"' + (_hsPoCari(it.sku) ? ' class="hs-restock-checked-row"' : '') + '>' +
      '<td class="hs-restock-chk"><input type="checkbox" ' + checked + ' onchange="hsRestockToggle(\'' + skuAttr + '\', this.checked)"></td>' +
      '<td>' + (i + 1) + '</td>' +
      '<td>' + _hsEsc(it.boss) + '</td>' +
      '<td>' + _hsEsc(it.katalog) + '</td>' +
      '<td>' + _hsEsc(it.varian) + '</td>' +
      '<td>' + skuVarSupCell + '</td>' +
      '<td class="hs-table-num">' + sisaTxt + '</td>' +
      '<td class="hs-table-num">' + it.qty_order + '</td>' +
      '<td class="hs-table-num" title="' + nilaiTitle + '">' + fmtRpFull(it.nilai) + (it.harga_sumber !== 'hutang_barang' ? ' *' : '') + '</td>' +
    '</tr>';
  }).join('');

  hsRestockUpdateRunningTotal();
}

// ── DAFTAR PO: pesanan yang sedang disusun, per supplier (17 Des 2026) ──
async function hsRestockTab(t) {
  var po = t === 'po';
  if (po) { await _hsPoMuat(); hsRenderRestockList(); }   // ambil versi terbaru dari database (perubahan dari perangkat lain)
  document.getElementById('hs-rs-saran').style.display = po ? 'none' : '';
  document.getElementById('hs-rs-po').style.display = po ? '' : 'none';
  document.getElementById('hs-rs-tab-saran').className = 'btn btn-sm' + (po ? '' : ' btn-primary');
  document.getElementById('hs-rs-tab-po').className = 'btn btn-sm' + (po ? ' btn-primary' : '');
  if (po) hsRenderPoList();
}

// ── TAB PO (18 Des 2026): semua bon yang berasal dari PO (hutang_bon.dari_po = true) + tracking tahap. ──
// Tahap: Dipesan → Dikerjakan → Selesai → Diterima. `is_po` = barang BELUM diterima; selama is_po true tahapnya di `po_tahap`
// (dipesan|dikerjakan|selesai, tanggal di tgl_dikerjakan / tgl_selesai); Diterima = is_po false (tgl_diterima). Estimasi diterima dihitung otomatis dari lead time supplier.
// Qty jadi per SKU = hutang_bon_item.qty_jadi. DP = pembayaran yang masuk ke bon sebelum barang diterima (dibaca dari hutang_pembayaran).
// Tuntas = diterima DAN lunas (bon lunas disembunyikan di tab Bon, riwayat PO tetap di sini).
var _hsPoQtyCache = {};   // bon_id → {pesan, jadi, terima} dalam pcs; dibuang saat bon / tahap / qty jadi berubah atau barang diterima
var _hsPoFilter = 'jalan';   // 'jalan' | 'tuntas' | 'semua'
var _HS_PO_TAHAP = ['dipesan', 'dikerjakan', 'selesai', 'diterima'];
var _HS_PO_TAHAP_LBL = { dipesan: 'Dipesan', dikerjakan: 'Dikerjakan', selesai: 'Selesai', diterima: 'Diterima' };
function hsPoFilterSet(f) { _hsPoFilter = f; hsRenderPoTab(); }
function _hsPoLunas(b) { return b.status === 'lunas' || _hsSisaBon(b).sisa <= 0; }
function _hsPoTuntas(b) { return !b.is_po && _hsPoLunas(b); }
function _hsPoTahapOf(b) { return b.is_po ? (b.po_tahap || 'dipesan') : 'diterima'; }
function _hsTglPendek(iso) {
  if (!iso) return '';
  var d = new Date(iso + 'T00:00:00');
  if (isNaN(d.getTime())) return iso;
  return d.getDate() + ' ' + ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'][d.getMonth()];
}
// Estimasi diterima OTOMATIS = tanggal PO + lead time supplier (hutang_supplier.lead_time, default 7 hari; diatur di Channel › Supplier & ROP). Tidak disimpan.
function _hsPoEstTxt(b, panjang) {
  if (!b.is_po) return '';
  var sup = _hsSupplierList.find(function(x) { return x.id === b.supplier_id; });
  var lt = Number(sup && sup.lead_time) || 7;
  var d = new Date(b.tanggal + 'T00:00:00');
  d.setDate(d.getDate() + lt);
  var iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  var telat = Math.round((new Date(tglLokal() + 'T00:00:00') - d) / 86400000);
  return 'Est. diterima ' + _hsTglPendek(iso) + (panjang ? ' (lead time ' + lt + ' hari)' : '') + (telat > 0 ? ' · lewat ' + telat + ' hari' : '');
}
function _hsPoQtyAdd(c, it) {
  var k = it.satuan === 'lusin' ? 12 : 1;
  c.pesan += (it.qty || 0) * k;
  c.jadi += (it.qty_jadi || 0) * k;
  c.terima += (it.qty_diterima != null ? it.qty_diterima : (it.qty || 0)) * k;
  return c;
}
function _hsPoStepsHtml(b) {
  var cur = _HS_PO_TAHAP.indexOf(_hsPoTahapOf(b));
  var tgl = { dipesan: b.tanggal, dikerjakan: b.tgl_dikerjakan, selesai: b.tgl_selesai, diterima: b.tgl_diterima };
  return '<div class="hs-po-steps">' + _HS_PO_TAHAP.map(function(t, i) {
    var cls = (i < cur || (i === cur && t === 'diterima')) ? 'done' : (i === cur ? 'now' : '');
    return (i ? '<span class="hs-po-sep' + (i <= cur ? ' done' : '') + '"></span>' : '') +
      '<span class="hs-po-step ' + cls + '"><i></i>' + _HS_PO_TAHAP_LBL[t] + (i <= cur && tgl[t] ? ' <small>' + _hsTglPendek(tgl[t]) + '</small>' : '') + '</span>';
  }).join('') + '</div>';
}
function _hsPoBayarTxt(b) {
  var st = _hsSisaBon(b);
  var pct = b.total > 0 ? Math.max(0, Math.min(100, Math.round(st.bayar / b.total * 100))) : 0;
  if (b.is_po) return (st.bayar > 0 ? 'DP ' + fmtRpFull(st.bayar) + ' (' + pct + '%)' : 'Belum ada DP') + ' · Sisa ' + fmtRpFull(Math.max(0, st.sisa));
  return _hsPoLunas(b) ? 'Lunas ✓' : 'Terbayar ' + fmtRpFull(st.bayar) + ' · Sisa ' + fmtRpFull(Math.max(0, st.sisa));
}
async function hsRenderPoTab() {
  var host = document.getElementById('hs-po-list');
  if (!host) return;
  var semua = _hsBonList.filter(function(b) { return b.dari_po; })
    .sort(function(a, b) { return String(b.tanggal).localeCompare(String(a.tanggal)); });
  var nTuntas = semua.filter(_hsPoTuntas).length;
  var nJalan = semua.length - nTuntas;
  var bar = document.getElementById('hs-po-filter');
  if (bar) bar.innerHTML = [['jalan', 'Berjalan', nJalan], ['tuntas', 'Tuntas', nTuntas], ['semua', 'Semua', semua.length]].map(function(f) {
    return '<button class="btn btn-sm' + (_hsPoFilter === f[0] ? ' btn-primary' : '') + '" onclick="hsPoFilterSet(\'' + f[0] + '\')">' + f[1] + ' (' + f[2] + ')</button>';
  }).join('');
  var list = _hsPoFilter === 'semua' ? semua : semua.filter(function(b) { return (_hsPoFilter === 'tuntas') === _hsPoTuntas(b); });
  if (!list.length) {
    host.innerHTML = '<div class="hs-empty" style="padding:24px 0">' + (semua.length ? 'Tidak ada PO di filter ini.' : 'Belum ada PO. PO yang dibuat dari tab Re Stock (Buat PO) akan tampil di sini beserta tracking-nya.') + '</div>';
    return;
  }
  var perlu = list.filter(function(b) { return _hsPoQtyCache[b.id] === undefined; }).map(function(b) { return b.id; });
  host.innerHTML = list.map(function(b) {
    var sup = _hsSupplierList.find(function(x) { return x.id === b.supplier_id; });
    var st = _hsSisaBon(b);
    var pct = b.total > 0 ? Math.max(0, Math.min(100, Math.round(st.bayar / b.total * 100))) : 0;
    var tahap = _hsPoTahapOf(b);
    var lunas = _hsPoLunas(b);
    var q = _hsPoQtyCache[b.id];
    var badgeCls = 'hs-badge-po', badgeTxt = 'Dipesan';
    if (tahap === 'diterima') { badgeCls = 'hs-badge-lunas'; badgeTxt = lunas ? 'Tuntas' : ((q && q.terima < q.pesan) ? 'Diterima sebagian' : 'Diterima'); }
    else if (tahap === 'selesai') { badgeCls = 'hs-badge-cicil'; badgeTxt = 'Selesai'; }
    else if (tahap === 'dikerjakan') { badgeCls = 'hs-badge-belum'; badgeTxt = 'Dikerjakan'; }
    var warna = st.sisa <= 0 ? 'var(--ok)' : (st.bayar > 0 ? 'var(--warn)' : 'var(--info)');
    var qtyTxt = '… pcs';
    if (q) qtyTxt = tahap === 'diterima' ? q.terima + '/' + q.pesan + ' pcs' : ((tahap === 'dipesan' && !q.jadi) ? q.pesan + ' pcs' : q.jadi + '/' + q.pesan + ' pcs jadi');
    var extra = '';
    if (b.is_po) extra = ' · ' + _hsPoEstTxt(b, false);
    if (!b.is_po && b.tgl_diterima) {
      var hari = Math.round((new Date(b.tgl_diterima) - new Date(b.tanggal)) / 86400000);
      if (hari >= 0) extra = ' · ' + hari + ' hari sejak dipesan';
    }
    return '<div class="hs-bon-card" onclick="hsOpenDetailBon(' + b.id + ')">' +
      '<div class="hs-donut" style="--pct:' + pct + ';--donut-color:' + warna + '"><span>' + pct + '%</span></div>' +
      '<div class="hs-bon-main">' +
        '<div class="hs-bon-top"><div class="hs-bon-nama-wrap"><div class="hs-bon-nama">' + _hsEsc(sup ? sup.nama : '—') + '</div>' + (_hsNamaHari(b.tanggal) ? '<span class="hs-bon-hari">' + _hsNamaHari(b.tanggal) + '</span>' : '') + '</div><div class="hs-bon-badge ' + badgeCls + '">' + badgeTxt + '</div></div>' +
        '<div class="hs-bon-sub">' + _hsFmtTgl(b.tanggal) + _hsBonNotaLabel(b) + ' · ' + qtyTxt + ' · Total ' + fmtRpFull(b.total) + '</div>' +
        _hsPoStepsHtml(b) +
        '<div class="hs-bon-sub" style="margin-top:6px">' + _hsPoBayarTxt(b) + extra + '</div>' +
      '</div></div>';
  }).join('');
  if (perlu.length) {
    try {
      var items = await dbGet('hutang_bon_item', '&bon_id=in.(' + perlu.join(',') + ')&select=bon_id,qty,qty_jadi,qty_diterima,satuan');
      perlu.forEach(function(id) { _hsPoQtyCache[id] = { pesan: 0, jadi: 0, terima: 0 }; });
      (items || []).forEach(function(it) {
        var c = _hsPoQtyCache[it.bon_id];
        if (c) _hsPoQtyAdd(c, it);
      });
      hsRenderPoTab();
    } catch (e) { console.warn('[hutang] qty tab PO:', e); }
  }
}

// Progres PO di rincian bon (sheet detail): stepper + info + tombol sesuai tahap. Dipanggil dari hsOpenDetailBon setelah item termuat.
function _hsRenderPoProgres(b) {
  var box = document.getElementById('hs-detail-po-prog');
  if (!box) return;
  if (!b.dari_po) { box.style.display = 'none'; return; }
  box.style.display = 'block';
  var tahap = _hsPoTahapOf(b);
  var q = { pesan: 0, jadi: 0, terima: 0 };
  (_hsCurrentBonItems || []).forEach(function(it) { _hsPoQtyAdd(q, it); });
  document.getElementById('hs-po-prog-steps').innerHTML = _hsPoStepsHtml(b);
  var info = [];
  if (b.is_po && (tahap !== 'dipesan' || q.jadi > 0)) info.push('Jadi ' + q.jadi + '/' + q.pesan + ' pcs');
  if (!b.is_po) info.push('Diterima ' + q.terima + '/' + q.pesan + ' pcs');
  info.push(_hsPoBayarTxt(b));
  if (b.is_po) info.push(_hsPoEstTxt(b, true));
  document.getElementById('hs-po-prog-info').textContent = info.join(' · ');
  var aksi = '';
  if (b.is_po) {
    var maju = tahap === 'dipesan' ? ['dikerjakan', 'Mulai Dikerjakan', 'ti-tool'] : (tahap === 'dikerjakan' ? ['selesai', 'Tandai Selesai', 'ti-circle-check'] : null);
    if (maju) {
      aksi += '<div class="hs-row-2" style="gap:8px;align-items:stretch;margin-bottom:8px"><div class="hs-form-group" style="margin-bottom:0"><input type="date" id="hs-po-prog-tgl" value="' + tglLokal() + '"></div>' +
        '<button class="hs-btn-pill hs-btn-primary" style="justify-content:center" onclick="hsPoMajuTahap(\'' + maju[0] + '\')"><i class="ti ' + maju[2] + '"></i> ' + maju[1] + '</button></div>';
    } else {
      aksi += '<div style="font-size:12px;color:var(--ink3);margin-bottom:8px">Barang sudah selesai dikerjakan. Catat penerimaannya lewat "Barang Diterima" di bawah.</div>';
    }
    aksi += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px">' +
      '<button class="hs-btn-pill hs-btn-ghost" onclick="hsOpenQtyJadi()"><i class="ti ti-list-check"></i> Qty Jadi</button>' +
      '<button class="hs-btn-pill hs-btn-ghost" onclick="hsPoCatatDp()"><i class="ti ti-cash"></i> Catat DP</button>' +
      (tahap !== 'dipesan' ? '<button class="hs-btn-pill hs-btn-ghost" onclick="hsPoMundurTahap()"><i class="ti ti-arrow-back-up"></i> Mundur Tahap</button>' : '') +
      '</div>';
  }
  document.getElementById('hs-po-prog-aksi').innerHTML = aksi;
}

// Satu pintu untuk semua perubahan data PO dari rincian: simpan ke bon, buang cache qty, segarkan tab PO + rincian.
async function _hsPoSegarkan(b) {
  delete _hsPoQtyCache[b.id];
  hsRenderBonList();
  await hsOpenDetailBon(b.id);
}
async function hsPoMajuTahap(baru) {
  var b = _hsBonList.find(function(x) { return x.id === _hsCurrentBonId; });
  if (!b || !b.is_po) return;
  var tglEl = document.getElementById('hs-po-prog-tgl');
  var tgl = (tglEl && tglEl.value) ? tglEl.value : tglLokal();
  if (tgl < b.tanggal && !(await zConfirm('Tanggal (' + tgl + ') lebih awal dari tanggal PO (' + b.tanggal + '). Yakin lanjut?', { title: 'Tanggal janggal', type: 'warn', ok: 'Yakin, lanjut' }))) return;
  var payload = { po_tahap: baru };
  payload[baru === 'dikerjakan' ? 'tgl_dikerjakan' : 'tgl_selesai'] = tgl;
  try {
    if (baru === 'selesai') {
      // Qty jadi yang belum dicatat dianggap jadi semua; angkanya bisa dikoreksi lewat tombol Qty Jadi.
      for (var i = 0; i < _hsCurrentBonItems.length; i++) {
        var it = _hsCurrentBonItems[i];
        if (it.qty_jadi == null) { await dbUpdate('hutang_bon_item', it.id, { qty_jadi: it.qty }); it.qty_jadi = it.qty; }
      }
    }
    await dbUpdate('hutang_bon', b.id, payload);
    Object.assign(b, payload);
    await _hsPoSegarkan(b);
  } catch (e) { alert('Gagal update tahap PO: ' + (e.message || e)); }
}
async function hsPoMundurTahap() {
  var b = _hsBonList.find(function(x) { return x.id === _hsCurrentBonId; });
  if (!b || !b.is_po) return;
  var tahap = _hsPoTahapOf(b);
  var payload = tahap === 'selesai' ? { po_tahap: 'dikerjakan', tgl_selesai: null } : (tahap === 'dikerjakan' ? { po_tahap: 'dipesan', tgl_dikerjakan: null } : null);
  if (!payload) return;
  if (!(await zConfirm('Kembalikan PO ke tahap ' + _HS_PO_TAHAP_LBL[payload.po_tahap] + '? Tanggal tahap ' + _HS_PO_TAHAP_LBL[tahap] + ' dihapus.', { title: 'Mundur tahap', ok: 'Mundur' }))) return;
  try {
    await dbUpdate('hutang_bon', b.id, payload);
    Object.assign(b, payload);
    await _hsPoSegarkan(b);
  } catch (e) { alert('Gagal mundur tahap: ' + (e.message || e)); }
}
function hsPoCatatDp() {
  var b = _hsBonList.find(function(x) { return x.id === _hsCurrentBonId; });
  if (!b) return;
  hsOpenBayarGabungan(b.supplier_id, [b.id]);
  document.getElementById('hs-bayar-gab-nominal').value = '';   // DP = nominal yang diketik sendiri, bukan otomatis seluruh sisa
}
function hsOpenQtyJadi() {
  var listEl = document.getElementById('hs-jadi-list');
  if (!_hsCurrentBonId || !listEl) return;
  listEl.innerHTML = (_hsCurrentBonItems && _hsCurrentBonItems.length) ? _hsCurrentBonItems.map(function(it) {
    var subNama = [];
    if (it.varian_warna) subNama.push('varian: ' + it.varian_warna);
    if (it.nama_supplier) subNama.push('supplier: ' + it.nama_supplier);
    return '<div class="hs-detail-item-row" style="align-items:center" data-item-id="' + it.id + '" data-qty-pesan="' + it.qty + '">' +
      '<div><div class="hs-detail-item-nama">' + _hsEsc(it.nama_internal || '—') + '</div>' +
      (subNama.length ? '<div class="hs-detail-item-nama-sup">' + _hsEsc(subNama.join(' · ')) + '</div>' : '') +
      '<div class="hs-detail-item-nama-sup">Dipesan ' + it.qty + ' ' + (it.satuan || '') + '</div></div>' +
      '<input type="text" inputmode="numeric" class="hs-terima-qty-input hs-item-qty" placeholder="belum" value="' + (it.qty_jadi != null ? it.qty_jadi : '') + '">' +
    '</div>';
  }).join('') : '<div class="hs-empty" style="padding:10px 0">Tidak ada data barang.</div>';
  hsOpenSheet('hs-sheet-jadi');
}
async function hsSimpanQtyJadi() {
  var bonId = _hsCurrentBonId;
  if (!bonId) return;
  var rows = document.querySelectorAll('#hs-jadi-list [data-item-id]');
  var updates = [];
  for (var i = 0; i < rows.length; i++) {
    var row = rows[i];
    var qtyPesan = Number(row.getAttribute('data-qty-pesan'));
    var raw = String(row.querySelector('.hs-terima-qty-input').value).replace(/[^0-9.]/g, '');
    var jadi = raw === '' ? null : Number(raw);
    if (jadi !== null && jadi > qtyPesan) { alert('Qty jadi tidak boleh lebih dari qty dipesan (' + qtyPesan + ').'); return; }
    updates.push({ id: parseInt(row.getAttribute('data-item-id'), 10), qty_jadi: jadi });
  }
  try {
    for (var j = 0; j < updates.length; j++) {
      await dbUpdate('hutang_bon_item', updates[j].id, { qty_jadi: updates[j].qty_jadi });
      var local = _hsCurrentBonItems.find(function(x) { return x.id === updates[j].id; });
      if (local) local.qty_jadi = updates[j].qty_jadi;
    }
    hsCloseSheet('hs-sheet-jadi');
    await _hsPoSegarkan(_hsBonList.find(function(x) { return x.id === bonId; }));
  } catch (e) { alert('Gagal simpan qty jadi: ' + (e.message || e)); }
}

function hsRestockQty(sku, val) {
  var it = _hsPoCari(sku);
  if (!it) return;
  it.qty = parseInt(String(val).replace(/[^0-9]/g, ''), 10) || 0;
  _hsPoSave();
  hsRestockUpdateRunningTotal();
  _hsPoTotals();
}

function hsRestockHapus(sku) {
  _hsPoList = _hsPoList.filter(function(x) { return x.sku !== sku; });
  _hsPoSave();
  hsRenderRestockList();
  hsRenderPoList();
}

// Isi ulang angka subtotal & total tanpa render ulang (supaya kolom qty yang sedang diketik tidak kehilangan fokus).
function _hsPoTotals() {
  var perSup = {}, perQty = {}, all = 0, allQty = 0;
  _hsPoList.forEach(function(x) {
    var sub = Math.round(x.harga_pcs * x.qty);
    var el = document.querySelector('#hs-rs-po [data-sub="' + x.sku.replace(/"/g, '\\"') + '"]');
    if (el) el.textContent = fmtRpFull(sub);
    perSup[x.boss] = (perSup[x.boss] || 0) + sub;
    perQty[x.boss] = (perQty[x.boss] || 0) + x.qty;
    all += sub; allQty += x.qty;
  });
  document.querySelectorAll('#hs-rs-po [data-sup-total]').forEach(function(el) { el.textContent = fmtRpFull(perSup[el.getAttribute('data-sup-total')] || 0); });
  document.querySelectorAll('#hs-rs-po [data-sup-qty]').forEach(function(el) { el.textContent = (perQty[el.getAttribute('data-sup-qty')] || 0) + ' pcs'; });
  var g = document.getElementById('hs-po-grand');
  if (g) g.textContent = fmtRpFull(all);
  var gq = document.getElementById('hs-po-grand-qty');
  if (gq) gq.textContent = allQty + ' pcs';
}

function hsRenderPoList() {
  var host = document.getElementById('hs-rs-po');
  if (!host) return;
  if (!_hsPoList.length) {
    host.innerHTML = '<div class="hs-empty" style="padding:24px 0">Belum ada PO. Centang barang di tab Saran, atau tekan + PO untuk memilih SKU sendiri. PO yang sudah dijadikan bon dilacak di tab PO.</div>';
    return;
  }
  var grup = {}, urut = [];
  _hsPoList.forEach(function(x) { if (!grup[x.boss]) { grup[x.boss] = []; urut.push(x.boss); } grup[x.boss].push(x); });
  urut.sort();
  var h = '<div class="hs-table-wrap"><table class="hs-table"><thead><tr><th>Barang</th><th class="hs-table-num">Harga/pcs</th><th class="hs-table-num">Qty</th><th class="hs-table-num">Subtotal</th><th style="width:32px"></th></tr></thead><tbody>';
  urut.forEach(function(sup) {
    var supAttr = sup.replace(/'/g, "\\'");
    h += '<tr><td colspan="2" style="font-weight:700">' + _hsEsc(sup) +
      ' <button class="btn btn-sm btn-primary" style="margin-left:8px" onclick="hsPoBuatBon(\'' + supAttr + '\')">' + 'Buat PO' + '</button></td><td class="hs-table-num" style="font-weight:700" data-sup-qty="' + _hsEsc(sup) + '"></td><td class="hs-table-num" style="font-weight:700" data-sup-total="' + _hsEsc(sup) + '"></td><td></td></tr>';
    grup[sup].forEach(function(x) {
      var skuAttr = x.sku.replace(/'/g, "\\'");
      h += '<tr><td>' + _hsEsc(x.katalog) + ' — ' + _hsEsc(x.varian) + '</td>' +
        '<td class="hs-table-num">' + fmtRpFull(Math.round(x.harga_pcs)) + (x.harga_sumber !== 'hutang_barang' ? ' *' : '') + '</td>' +
        '<td class="hs-table-num"><input type="text" inputmode="numeric" value="' + x.qty + '" style="width:56px;text-align:right" oninput="hsRestockQty(\'' + skuAttr + '\', this.value)"></td>' +
        '<td class="hs-table-num" data-sub="' + _hsEsc(x.sku) + '"></td>' +
        '<td><i class="ti ti-x" style="cursor:pointer;color:var(--danger)" title="Hapus dari PO" onclick="hsRestockHapus(\'' + skuAttr + '\')"></i></td></tr>';
    });
  });
  h += '<tr><td colspan="2" style="font-weight:700">Total semua PO</td><td class="hs-table-num" style="font-weight:700" id="hs-po-grand-qty"></td><td class="hs-table-num" style="font-weight:700" id="hs-po-grand"></td><td></td></tr></tbody></table></div>' +
    '<div style="font-size:11px;color:var(--ink3);margin-top:6px">* Harga dari HPP internal — belum di-link ke Master Barang.</div>';
  host.innerHTML = h;
  _hsPoTotals();
}

// + PO: tambah SKU apa pun dari produk ke daftar Re Stock (di luar rekomendasi), qty awal 1 dan bebas diubah.
var _hsRsPick = { sup: null, induk: null };   // langkah picker: Supplier → SKU Induk → SKU Variasi
function hsRestockTambahOpen() {
  var overlay = document.getElementById('hs-rs-picker-overlay');
  var searchEl = document.getElementById('hs-rs-picker-search');
  if (searchEl) searchEl.value = '';
  _hsRsPick = { sup: null, induk: null };
  hsRestockTambahRender('');
  hsRestockTambahPesan();
  if (overlay) overlay.classList.add('open');
  setTimeout(function() { if (searchEl) searchEl.focus({ preventScroll: true }); }, 60);
}
// Picker tidak menutup setiap pilih — pilihan langsung masuk Daftar PO; ditutup lewat Selesai / X / klik luar.
function hsRestockTambahClose() {
  var overlay = document.getElementById('hs-rs-picker-overlay');
  if (overlay) overlay.classList.remove('open');
  hsRenderRestockList();
  hsRestockTab('po');
}
function _hsRestockSupplierNama(p) {
  var hb = _hsRestockHbByProduk[p.id];
  var sup = hb && hb.supplier_id ? _hsSupplierList.find(function(x) { return x.id === hb.supplier_id; }) : null;
  return (sup ? sup.nama : (p.boss || '')) || '—';
}
function hsRestockTambahNav(sup, induk) {
  _hsRsPick = { sup: sup, induk: induk };
  var searchEl = document.getElementById('hs-rs-picker-search');
  if (searchEl) searchEl.value = '';
  hsRestockTambahRender('');
}
function hsRestockTambahCari(q) {
  var searchEl = document.getElementById('hs-rs-picker-search');
  if (searchEl) { searchEl.value = q; searchEl.focus({ preventScroll: true }); }
  hsRestockTambahRender(q);
}
function hsRestockTambahRender(q) {
  var clr = document.getElementById('hs-rs-picker-clear');
  if (clr) clr.style.display = q ? 'flex' : 'none';
  var listEl = document.getElementById('hs-rs-picker-list');
  if (!listEl) return;
  q = (q || '').toLowerCase().trim();
  var semua = _hsRestockProduk.filter(function(p) { return (p.sku_variasi || p.sku || '').trim(); });
  // Pencarian hanya di dalam tingkat yang sedang dibuka (supplier / SKU induk terpilih), bukan semua SKU.
  var lingkup = semua;
  if (_hsRsPick.sup)   lingkup = lingkup.filter(function(p) { return _hsRestockSupplierNama(p) === _hsRsPick.sup; });
  if (_hsRsPick.induk) lingkup = lingkup.filter(function(p) { return (p.katalog || '—') === _hsRsPick.induk; });
  var searchEl = document.getElementById('hs-rs-picker-search');
  if (searchEl) searchEl.placeholder = 'Cari di ' + (_hsRsPick.induk || _hsRsPick.sup || 'semua SKU') + '...';
  listEl.innerHTML = '';
  function addRow(txt, onclick, active, back) {
    var el = document.createElement('div');
    el.className = 'hs-picker-item' + (active ? ' active' : '');
    if (back) el.style.fontWeight = '700';
    el.textContent = txt;
    el.onclick = onclick;
    listEl.appendChild(el);
  }
  function addVariasi(p) {
    var sku = (p.sku_variasi || p.sku).trim().toUpperCase();
    var po = _hsPoCari(sku);
    var el = document.createElement('div');
    el.className = 'hs-picker-item' + (po ? ' active' : '');
    el.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px';
    var lbl = document.createElement('span');
    lbl.textContent = sku + (_hsRsPick.sup ? '' : ' · ' + _hsRestockSupplierNama(p));
    var inp = document.createElement('input');
    inp.type = 'text'; inp.inputMode = 'numeric'; inp.placeholder = 'qty'; inp.autocomplete = 'off';
    inp.value = po ? po.qty : '';
    inp.style.cssText = 'width:64px;text-align:right;flex:none';
    inp.oninput = function() { el.classList.toggle('active', hsRestockTambahQty(p.id, inp.value)); };
    el.onclick = function(e) { if (e.target !== inp) inp.focus(); };
    el.appendChild(lbl); el.appendChild(inp);
    listEl.appendChild(el);
  }
  // Mengetik = cari langsung di semua SKU (jalan pintas, tidak perlu 3 langkah)
  if (q) {
    var hit = lingkup.filter(function(p) {
      return ((p.sku_variasi || p.sku) + ' ' + (p.katalog || '') + ' ' + _hsRestockSupplierNama(p)).toLowerCase().indexOf(q) !== -1;
    });
    if (!hit.length) listEl.innerHTML = '<div class="hs-picker-empty">Tidak ada SKU yang cocok</div>';
    hit.forEach(function(p) { addVariasi(p); });
    return;
  }
  var perSup = {};
  semua.forEach(function(p) { var k = _hsRestockSupplierNama(p); (perSup[k] = perSup[k] || []).push(p); });
  if (!_hsRsPick.sup) {
    Object.keys(perSup).sort().forEach(function(k) {
      addRow(k + ' (' + perSup[k].length + ' SKU)', function() { hsRestockTambahNav(k, null); });
    });
    return;
  }
  var dalamSup = perSup[_hsRsPick.sup] || [];
  if (!_hsRsPick.induk) {
    addRow('‹ ' + _hsRsPick.sup, function() { hsRestockTambahNav(null, null); }, false, true);
    var perInduk = {};
    dalamSup.forEach(function(p) { var k = p.katalog || '—'; (perInduk[k] = perInduk[k] || []).push(p); });
    Object.keys(perInduk).sort().forEach(function(k) {
      addRow(k + ' (' + perInduk[k].length + ' varian)', function() { hsRestockTambahNav(_hsRsPick.sup, k); });
    });
    return;
  }
  addRow('‹ ' + _hsRsPick.sup + ' › ' + _hsRsPick.induk, function() { hsRestockTambahNav(_hsRsPick.sup, null); }, false, true);
  dalamSup.filter(function(p) { return (p.katalog || '—') === _hsRsPick.induk; }).forEach(addVariasi);
}
// Isi qty = SKU masuk/diperbarui di Daftar PO; kosong/0 = keluar. Return true kalau SKU ada di Daftar PO.
function hsRestockTambahQty(produkId, val) {
  var p = _hsRestockProduk.find(function(x) { return x.id === produkId; });
  if (!p) return false;
  var sku = (p.sku_variasi || p.sku).trim().toUpperCase();
  var qty = parseInt(String(val).replace(/[^0-9]/g, ''), 10) || 0;
  var ada = _hsPoCari(sku);
  if (qty <= 0) {
    _hsPoList = _hsPoList.filter(function(x) { return x.sku !== sku; });
  } else if (ada) {
    ada.qty = qty;
  } else {
    var hb = _hsRestockHbByProduk[p.id];
    var harga = p.hpp || 0, sumber = 'hpp';
    if (hb) {
      var lusin = hb.harga_po_per_lusin || hb.harga_per_lusin;
      if (lusin) { harga = lusin / 12; sumber = 'hutang_barang'; }
    }
    var uIdx = sku.lastIndexOf('_');
    _hsPoList.push({ sku: sku, katalog: p.katalog || '—', varian: uIdx >= 0 ? sku.slice(uIdx + 1) : sku,
      boss: _hsRestockSupplierNama(p).toUpperCase(), qty: qty, harga_pcs: harga, harga_sumber: sumber });
  }
  _hsPoSave();
  hsRestockUpdateRunningTotal();
  hsRestockTambahPesan();
  return qty > 0;
}

// Bagian "Sudah dipesan" di bawah picker: seluruh Daftar PO saat ini.
function hsRestockTambahPesan() {
  var el = document.getElementById('hs-rs-picker-pesan');
  if (!el) return;
  if (!_hsPoList.length) { el.innerHTML = '<div style="font-size:12px;color:var(--ink3)">Belum ada yang dipesan.</div>'; return; }
  var total = 0, totalPcs = 0;
  var h = '<div style="font-size:12px;font-weight:700;color:var(--ink3);margin-bottom:4px">Sudah dipesan (' + _hsPoList.length + ')</div>';
  _hsPoList.forEach(function(x) {
    total += Math.round(x.harga_pcs * x.qty);
    totalPcs += x.qty;
    var skuAttr = x.sku.replace(/'/g, "\\'");
    h += '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:13px;padding:3px 0">' +
      '<span>' + _hsEsc(x.sku) + ' · ' + _hsEsc(x.boss) + '</span>' +
      '<span style="white-space:nowrap">' + x.qty + ' pcs <i class="ti ti-x" style="cursor:pointer;color:var(--danger);margin-left:6px" onclick="hsRestockTambahHapus(\'' + skuAttr + '\')"></i></span></div>';
  });
  h += '<div style="font-size:13px;font-weight:700;padding-top:4px;border-top:1px dashed var(--ink4);margin-top:4px;display:flex;justify-content:space-between"><span>Total</span><span>' + fmtRpFull(total) + ' · ' + totalPcs + ' pcs</span></div>';
  el.innerHTML = h;
}
function hsRestockTambahHapus(sku) {
  _hsPoList = _hsPoList.filter(function(x) { return x.sku !== sku; });
  _hsPoSave();
  hsRestockUpdateRunningTotal();
  hsRestockTambahPesan();
  hsRestockTambahRender((document.getElementById('hs-rs-picker-search') || {}).value || '');
}

// ── Daftar PO → Bon (tahap 2, 18 Des 2026): buka form Tambah Bon terisi dari Daftar PO satu supplier. ──
var _hsPoBonSkus = null;   // SKU Daftar PO yang ikut ke bon yang sedang dibuat; dibuang dari Daftar PO setelah bon tersimpan
async function hsPoBuatBon(supNama) {
  var sup = _hsSupplierList.find(function(x) { return (x.nama || '').toUpperCase() === supNama; });
  if (!sup) { alert('Supplier ' + supNama + ' belum ada di Kelola Supplier.'); return; }
  var rows = [], skus = [], gagal = [];
  _hsPoList.filter(function(x) { return x.boss === supNama; }).forEach(function(x) {
    var p = _hsRestockProduk.find(function(q) { return (q.sku_variasi || q.sku || '').trim().toUpperCase() === x.sku; });
    var m = p ? _hsBarangMaster.find(function(b) { return String(b.supplier_id) === String(sup.id) && b.produk_id === p.id; }) : null;
    var harga = m ? (m.harga_po_per_lusin || m.harga_per_lusin) : 0;   // harga P.O kalau ada, kalau tidak harga dropship
    if (!m || !harga || x.qty <= 0) { gagal.push(x.sku); return; }
    rows.push({ barang_id: m.id, katalog_produk: m.katalog_produk, varian_warna: m.varian_warna || '', nama_supplier: m.nama_supplier || '',
      nama_internal: m.katalog_produk, qty: x.qty, harga_per_lusin: harga });
    skus.push(x.sku);
  });
  if (!rows.length) { alert('Tidak ada barang yang bisa dimasukkan ke bon: belum ada di Master Barang ' + supNama + ', harga (P.O/Dropship) kosong, atau qty 0.\n' + gagal.join(', ')); return; }
  if (gagal.length && !(await zConfirm('Tidak ikut ke bon (belum ada di Master Barang ' + supNama + ', harga kosong, atau qty 0): ' + gagal.join(', ') + '. Lanjut dengan sisanya?', {title: 'Sebagian belum bisa', type: 'warn', ok: 'Lanjut'}))) return;
  hsOpenTambahBon();
  document.getElementById('hs-bon-supplier-select').value = sup.id;
  document.getElementById('hs-bon-supplier-baru').style.display = 'none';
  _hsCurrentBonSupplierId = sup.id;
  _hsCurrentBonMode = 'po';   // semua bon dari Daftar PO = PO sungguhan (hsSimpanBon memaksa mode 'po' lewat _hsPoBonSkus)
  var modeEl = document.querySelector('input[name="hs-bon-mode"][value="po"]');
  if (modeEl) modeEl.checked = true;
  _hsItemRows = rows;
  _hsRenderItemRows();
  _hsUpdateBonFormBySupplier();
  document.getElementById('hs-bon-form-title').textContent = 'Tambah PO';
  document.getElementById('hs-bon-btn-simpan').textContent = 'Simpan PO';
  _hsPoBonSkus = skus;
}

function hsRestockToggle(sku, checked) {
  if (checked) {
    var it = _hsRestockItems.find(function(x) { return x.sku === sku; });
    if (it && !_hsPoCari(sku)) _hsPoList.push({ sku: sku, katalog: it.katalog, varian: it.varian, boss: it.boss, qty: it.qty_order, harga_pcs: it.harga_pcs, harga_sumber: it.harga_sumber });
  } else {
    _hsPoList = _hsPoList.filter(function(x) { return x.sku !== sku; });
  }
  _hsPoSave();
  hsRenderRestockList();
}

function hsRestockUpdateRunningTotal() {
  var checkedTotal = 0;
  _hsPoList.forEach(function(x) { checkedTotal += Math.round(x.harga_pcs * x.qty); });
  var tabPo = document.getElementById('hs-rs-tab-po');
  if (tabPo) tabPo.textContent = 'Daftar PO (' + _hsPoList.length + ')';
  var remaining  = _hsRestockCashTotal - checkedTotal;
  var checkedEl  = document.getElementById('hs-restock-checked-total');
  var remainEl   = document.getElementById('hs-restock-remaining-total');
  if (checkedEl) checkedEl.textContent = fmtRpFull(checkedTotal);
  if (remainEl) {
    remainEl.textContent  = fmtRpFull(remaining);
    remainEl.style.color  = remaining < 0 ? 'var(--danger)' : 'var(--ok)';
  }
}

// ─── TAB SWITCHER ─────────────────────────────────────────────
var _HS_VIEW_LABEL = {
  overview:   { label: 'Overview',        icon: 'ti-chart-donut' },
  restock:    { label: 'Re Stock',        icon: 'ti-shopping-cart-plus' },
  bon:        { label: 'Jurnal Re-Stock', icon: 'ti-receipt' },
  po:         { label: 'Tracking PO',     icon: 'ti-truck-delivery' },
  pembayaran: { label: 'Riwayat Bayar',   icon: 'ti-cash' },
  master:     { label: 'Master Barang',   icon: 'ti-list-details' },
  // 15 Sep 2026: 'supplier' dihapus dari sini, pindah ke Channel > Supplier & ROP
};
var _HS_VIEW_ORDER = ['overview', 'restock', 'bon', 'po', 'pembayaran', 'master'];

// Jenis supplier: 'dropship' = suplier yang kirim langsung hari itu juga
// (gak perlu PO). 'reseller' = harus PO dulu + (opsional) uang muka, baru
// jalan setelah barang jadi (lead time bisa berminggu-minggu).

function hsSwitchView(view) {
  _hsView = view;
  _hsFilterSupplier = null; // selalu landing di "Semua Supplier" dulu tiap ganti tab
  _HS_VIEW_ORDER.forEach(function(v) {
    var panel = document.getElementById('hs-panel-' + v);
    if (panel) panel.classList.toggle('active', v === view);
  });
  var supRow = document.getElementById('hs-supplier-row');
  if (supRow) supRow.style.display = (view === 'overview' || view === 'restock' || view === 'bon' || view === 'po' || view === 'master' || view === 'supplier') ? 'none' : '';

  document.getElementById('hs-hdr-heading').textContent  = _HS_VIEW_LABEL[view].label;
  document.getElementById('hs-hdr-icon').className       = 'ti ' + _HS_VIEW_LABEL[view].icon;
  _HS_VIEW_ORDER.forEach(function(v) {
    document.getElementById('hs-menu-item-' + v).classList.toggle('active', v === view);
  });
  var dotsEl = document.getElementById('hs-page-dots');
  Array.prototype.forEach.call(dotsEl.children, function(dot, i) {
    dot.classList.toggle('active', _HS_VIEW_ORDER[i] === view);
  });
  hsRenderSupplierCards();
  hsRenderBonList();
  hsRenderMasterList();
  if (view === 'restock') hsLoadRestockPO(); // lazy-load, query lumayan berat, gak usah jalan tiap ganti tab lain
}

// ─── Swipe antar panel (mobile only) — pola sama persis kayak Gadag ──
// (edge-guard 24px biar gak rebutan sama swipe-back OS, threshold 40px/flick
// biar aman coexist sama long-press-edit yang ada di list Bon & Master Barang)
//
// Edge-aware handoff (fix "goyang" pas swipe di tabel Master Barang, 23 Agu
// 2026): kalau sentuhan MULAI di dalam container yang scroll-horizontal
// sendiri (.hs-table-wrap), scroll native tabelnya WAJIB menang duluan —
// JS ini cuma "nyambung" jadi swipe-pindah-tab begitu tabel udah kedorong
// sampe mentok salah satu ujung DAN user masih terus narik ke arah yang
// sama (persis pola carousel/App native: geser di dalam list dulu, baru
// nge-bubble ke gesture level atas pas abis mentok). Kalau nggak pernah
// mentok, touchend nggak pernah nge-trigger pindah tab sama sekali —
// jadi tabel jadi murni area scroll, nggak ada lagi "rem blong".
(function() {
  var wrap = document.getElementById('hs-panels-wrap');
  if (!wrap) return;
  var EDGE = 24;
  var startX = 0, startY = 0, startT = 0, tracking = false, isHoriz = null;
  var innerEl = null, handoff = false, handoffStartX = 0, handoffStartT = 0;

  function goRelative(dir) {
    var idx = _HS_VIEW_ORDER.indexOf(_hsView);
    if (idx === -1) return;
    var next = (idx + dir + _HS_VIEW_ORDER.length) % _HS_VIEW_ORDER.length;
    hsSwitchView(_HS_VIEW_ORDER[next]);
  }

  wrap.addEventListener('touchstart', function(e) {
    var x = e.touches[0].clientX;
    if (x < EDGE || x > window.innerWidth - EDGE) { tracking = false; return; }
    startX = x; startY = e.touches[0].clientY; startT = Date.now();
    tracking = true; isHoriz = null;
    handoff = false; handoffStartX = 0; handoffStartT = 0;
    var t = e.target.closest ? e.target.closest('.hs-table-wrap') : null;
    innerEl = (t && t.scrollWidth > t.clientWidth) ? t : null;
  }, { passive: true });

  wrap.addEventListener('touchmove', function(e) {
    if (!tracking) return;
    var x = e.touches[0].clientX;
    var dx = x - startX;
    var dy = e.touches[0].clientY - startY;
    if (isHoriz === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
      isHoriz = Math.abs(dx) > Math.abs(dy);
    }
    if (!isHoriz || !innerEl || handoff) return;
    var atLeft  = innerEl.scrollLeft <= 0;
    var atRight = innerEl.scrollLeft >= innerEl.scrollWidth - innerEl.clientWidth - 1;
    if ((dx < 0 && atRight) || (dx > 0 && atLeft)) {
      // Tabel udah mentok ke arah yang sama kayak dorongan jari — mulai
      // "nyambung" jadi swipe-pindah-tab, threshold diukur ULANG dari titik
      // mentok ini (bukan dari touchstart awal), biar gak kepicu instan.
      handoff = true; handoffStartX = x; handoffStartT = Date.now();
    }
  }, { passive: true });

  wrap.addEventListener('touchend', function(e) {
    if (!tracking) return;
    tracking = false;
    if (!isHoriz) return;
    if (innerEl && !handoff) return; // murni scroll tabel, gak pernah mentok — jangan pindah tab
    var refX = handoff ? handoffStartX : startX;
    var refT = handoff ? handoffStartT : startT;
    var dx = e.changedTouches[0].clientX - refX;
    var dt = Date.now() - refT;
    var isFlick = Math.abs(dx) / Math.max(dt, 1) > 0.3;
    if (dx < -40 || (isFlick && dx < -20)) goRelative(1);
    else if (dx > 40 || (isFlick && dx > 20)) goRelative(-1);
  }, { passive: true });

  wrap.addEventListener('touchcancel', function() { tracking = false; isHoriz = null; innerEl = null; handoff = false; }, { passive: true });
})();

// ─── SUPPLIER CARDS (dipakai bareng tab Bon & Master) ─────────
function hsRenderSupplierCards() {
  var el = document.getElementById('hs-supplier-row');
  if (!el) return;

  // Overview = ringkasan lintas-supplier, gak butuh filter per-supplier di sini
  if (_hsView === 'overview') { el.innerHTML = ''; return; }
  // Tab Bon (Jurnal Re-Stock) & Master Barang pake hs-bon-switcher/hs-master-switcher
  // (total + kotak nama supplier swipeable), bukan row mini-card ini lagi — biar
  // gak numpuk 1 kartu per supplier tiap supplier baru ditambah. Kelola Supplier
  // punya list sendiri (hs-supplier-master-list), gak butuh filter row ini juga.
  if (_hsView === 'bon' || _hsView === 'master' || _hsView === 'supplier') { el.innerHTML = ''; return; }

  // Titik ini cuma kesisa tab Riwayat Bayar (overview/bon/master udah return
  // duluan di atas) — biarpun gitu tetep pake nama var payTotals dkk biar jelas.
  var payTotals = {};
  _hsPembayaranAll.forEach(function(p) {
    var bon = _hsBonList.find(function(b){ return b.id===p.bon_id; });
    if (!bon) return;
    payTotals[bon.supplier_id] = (payTotals[bon.supplier_id] || 0) + (p.nominal||0);
  });
  var payTotalSemua = Object.values(payTotals).reduce(function(s,v){ return s+v; }, 0);

  var html = '<div class="hs-sup-card' + (_hsFilterSupplier===null?' active':'') + '" onclick="hsSelectSupplierFilter(null)">' +
    '<div class="hs-sup-card-nama">Semua Supplier</div>' +
    '<div class="hs-sup-card-total" style="color:var(--ok)">' + fmtRpFull(payTotalSemua) + '</div>' +
    '<div class="hs-sup-card-sub">' + _hsPembayaranAll.length + ' total dibayar</div>' +
  '</div>';

  html += _hsSupplierList.map(function(s) {
    var jmlBayar = _hsPembayaranAll.filter(function(p){
      var bon = _hsBonList.find(function(b){ return b.id===p.bon_id; });
      return bon && bon.supplier_id===s.id;
    }).length;
    return '<div class="hs-sup-card' + (_hsFilterSupplier===s.id?' active':'') + '" onclick="hsSelectSupplierFilter(' + s.id + ')">' +
      '<div class="hs-sup-card-nama">' + _hsEsc(s.nama) + '</div>' +
      '<div class="hs-sup-card-total" style="color:var(--ok)">' + fmtRpFull(payTotals[s.id]||0) + '</div>' +
      '<div class="hs-sup-card-sub">' + jmlBayar + ' kali bayar</div>' +
    '</div>';
  }).join('');

  el.innerHTML = html;
}

// ─── SWITCHER SUPPLIER (tab Bon / Jurnal Re-Stock) ─────────────
// Ganti hs-supplier-row (mini-card) khusus buat tab ini: 1 kotak total +
// 1 kotak nama supplier yg bisa di-swipe (kiri/kanan) atau di-tap (buka
// dropdown list semua supplier). Urutan cycle: [Semua Supplier, ...supplier].
// ─── BARIS ATAS TAB BON (10 Okt 2026) ────────────────────────────────────
// Satu baris: [Total utang] [Selisih] [Cash Aktual] ........ [Pilih Supplier] [Bayar Utang] [Tambah Bon]
// Cash Aktual = saldo akun aset sub_kelompok 'KAS & BANK' (sama dgn Dashboard → Kecepatan Kas), tanpa escrow Shopee.
// Selisih = Cash Aktual − total utang aktif (semua supplier, tidak ikut filter).
(function() {
  if (document.getElementById('hs-kc-style')) return;
  var st = document.createElement('style');
  st.id = 'hs-kc-style';
  st.textContent = [
    /* Baris 1 = 3 minicard sama ukuran (Total · Selisih · Cash). Baris 2 = Pilih Supplier (kiri) · Bayar & Tambah (kanan). */
    '#hs-bon-topbar{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-template-areas:"tot sel cash" "sup act act";gap:12px;margin:0 0 12px}',
    '#hs-bon-topbar #hs-bon-switcher,#hs-bon-topbar #hs-bon-kas-cards{display:contents}',
    '#hs-bon-topbar #hs-kpi-track,#hs-bon-topbar #hs-bon-supgrp-host{display:contents}',
    '#hs-bon-topbar #hs-kpi-dots{display:none}',
    /* semua minicard: tinggi & gaya sama */
    '#hs-bon-topbar .hs-bon-switcher-total,#hs-bon-topbar .hs-kc{height:66px;box-sizing:border-box;min-width:0;padding:8px 12px;border:1.5px solid;border-radius:10px;display:flex;flex-direction:column;justify-content:center;background:var(--cream2)}',
    '#hs-bon-topbar .hs-bon-switcher-total{grid-area:tot;border-color:var(--ink4)}',
    '#hs-bon-topbar .hs-kc-sel{grid-area:sel}',
    '#hs-bon-topbar .hs-kc-cash{grid-area:cash}',
    '#hs-bon-topbar .hs-kc-t{font-size:9.5px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-style:italic;display:flex;align-items:center;gap:4px;white-space:nowrap;color:var(--ink3)}',
    '#hs-bon-topbar .hs-bon-switcher-total .hs-kc-v{font-size:18px;font-weight:700;font-style:italic;line-height:1.15;margin-top:3px;color:var(--danger);font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#hs-bon-topbar .hs-kc-v{font-size:18px;font-weight:700;font-style:italic;line-height:1.15;margin-top:3px;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    /* baris 2 */
    /* position:relative WAJIB — dropdown (.hs-bon-switcher-dropdown) position:absolute, induknya dulu .hs-bon-switcher yang sekarang display:contents */
    '#hs-bon-topbar .hs-bon-switcher-sup{grid-area:sup;position:relative;justify-self:start;align-self:center;flex:none;width:auto;min-width:200px;max-width:240px;height:40px;box-sizing:border-box;padding:0 14px;font-size:13px;border-radius:10px}',
    '#hs-bon-topbar .hs-bon-supgrp{grid-area:sup;justify-self:start;align-self:center;display:flex;align-items:center;gap:10px;min-width:0}',
    '#hs-bon-topbar .hs-bon-supgrp .hs-btn-icon-only{flex:none;width:40px;height:40px;padding:0;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;background:var(--cream2);border:1.5px solid var(--ink4);color:var(--ink);font-size:17px}',
    '#hs-bon-topbar .hs-bon-supgrp .hs-btn-icon-only:active{background:var(--ink4)}',
    '#hs-bon-topbar #hs-bon-toolbar{grid-area:act;justify-self:end;align-self:center;display:flex;align-items:center;gap:10px;flex-wrap:nowrap}',
    '#hs-bon-topbar #hs-bon-toolbar .btn-sm{height:40px;padding:0 16px;font-size:13px;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}',
    '#hs-bon-topbar #hs-bon-toolbar .hs-btn-icon-only{height:40px;width:40px;padding:0;border-radius:10px}',
    '@media (max-width:640px){',
    '  #hs-bon-topbar{grid-template-areas:\"kpi kpi kpi\" \"dots dots dots\" \"sup sup sup\" \"act act act\";gap:8px}',
    '  #hs-bon-topbar #hs-kpi-track{grid-area:kpi;display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain}',
    '  #hs-bon-topbar #hs-kpi-track::-webkit-scrollbar{display:none}',
    '  #hs-bon-topbar #hs-kpi-track .hs-bon-switcher-total,#hs-bon-topbar #hs-kpi-track .hs-kc{flex:0 0 100%;width:100%;scroll-snap-align:start;height:60px}',
    '  #hs-bon-topbar #hs-kpi-track .hs-bon-switcher-total,#hs-bon-topbar #hs-kpi-track .hs-kc{flex-direction:row;align-items:center;justify-content:space-between;gap:10px;padding:8px 16px}',
    '  #hs-bon-topbar #hs-kpi-track .hs-kc-t{font-size:11px;flex:none}',
    '  #hs-bon-topbar #hs-kpi-track .hs-kc-v{flex:1;min-width:0;text-align:right;margin-top:0;font-size:16px}',
    '  #hs-bon-topbar #hs-kpi-track .hs-bon-switcher-total .hs-kc-v{margin-top:0;font-size:16px}',
    '  #hs-bon-topbar #hs-kpi-track .hs-kc-sel{order:1}',
    '  #hs-bon-topbar #hs-kpi-track .hs-bon-switcher-total{order:2}',
    '  #hs-bon-topbar #hs-kpi-track .hs-kc-cash{order:3}',
    '  #hs-bon-topbar #hs-kpi-dots{grid-area:dots;display:flex;justify-content:center;align-items:center;gap:6px;margin-top:-2px}',
    '  #hs-bon-topbar #hs-kpi-dots span{width:6px;height:6px;border-radius:3px;background:var(--ink4);cursor:pointer;transition:width .2s,background .2s}',
    '  #hs-bon-topbar #hs-kpi-dots span.active{width:18px;background:var(--ink3)}',
    '  #hs-bon-topbar .hs-bon-switcher-total,#hs-bon-topbar .hs-kc{height:60px;padding:6px 8px}',
    '  #hs-bon-topbar .hs-bon-supgrp{justify-self:stretch;width:100%;display:grid;grid-template-columns:20% minmax(0,1fr) 65%;gap:0;align-items:stretch}',
    '  #hs-bon-topbar .hs-bon-supgrp #hs-bon-export-btn{grid-row:1;grid-column:1;width:100%;height:40px;min-width:0}',
    '  #hs-bon-topbar .hs-bon-supgrp .hs-bon-switcher-sup{grid-row:1;grid-column:3;width:100%;min-width:0;max-width:none}',
    '  #hs-bon-topbar .hs-bon-supgrp .hs-bon-switcher-sup{justify-self:stretch;max-width:none;min-width:0;width:auto;flex:1}',
    '  #hs-bon-topbar .hs-bon-switcher-total .hs-kc-v,#hs-bon-topbar .hs-kc-v{font-size:14px}',
    '  #hs-bon-topbar #hs-bon-toolbar{justify-self:stretch;justify-content:space-between;width:100%}',   /* 13 Okt 2026: Bayar Utang rata kiri, Tambah Bon tetap di kanan */
    '}'
  ].join('\n');
  document.head.appendChild(st);
})();

function _hsKcCard(cls, color, bg, icon, title, value, tip) {
  return '<div class="hs-kc ' + cls + '" title="' + tip + '" style="border-color:' + color + ';background:' + bg + '">'
    + '<div class="hs-kc-t" style="color:' + color + '"><i class="ti ' + icon + '"></i>' + title + '</div>'
    + '<div class="hs-kc-v" style="color:' + color + '">' + value + '</div>'
    + '</div>';
}

function hsRenderBonKasCards() {
  var el = document.getElementById('hs-bon-kas-cards');
  if (!el) return;
  var akunKas = (_hsAkunKas || []).filter(function(a) {
    return akunIsKas(a);
  });
  var cash = Math.max(0, akunKas.reduce(function(s, a) { return s + (_hsAkunSaldo[a.id] || 0); }, 0));
  var totalUtang = (_hsBonList || []).filter(function(b) { return b.status !== 'lunas'; })
    .reduce(function(s, b) { return s + _hsSisaBon(b).sisa; }, 0);
  var selisih = cash - totalUtang;
  var kurang  = selisih < 0;
  var okC = 'var(--ok)', badC = 'var(--danger)';
  var selC  = kurang ? badC : okC;
  var selBg = kurang ? 'rgba(224,82,82,0.08)' : 'rgba(46,204,122,0.08)';
  el.innerHTML =
    _hsKcCard('hs-kc-sel', selC, selBg, kurang ? 'ti-alert-triangle' : 'ti-circle-check',
      kurang ? 'Selisih · Kurang' : 'Selisih · Lebih',
      (kurang ? '-' : '+') + fmtRpFull(Math.abs(selisih)),
      kurang ? 'Belum cukup untuk bayar semua utang aktif' : 'Cukup untuk bayar semua utang aktif')
    + _hsKcCard('hs-kc-cash', okC, 'rgba(46,204,122,0.08)', 'ti-wallet', 'Cash Aktual', fmtRpFull(cash),
      'Saldo Kas & Bank · tanpa escrow Shopee');
}

function hsRenderBonSwitcher() {
  var el = document.getElementById('hs-bon-switcher');
  if (!el) return;

  var sup = _hsFilterSupplier === null ? null : _hsSupplierList.find(function(s){ return s.id === _hsFilterSupplier; });
  var label = sup ? sup.nama : 'Semua Supplier';

  var relevantBons = sup
    ? _hsBonList.filter(function(b){ return b.supplier_id === sup.id; })
    : _hsBonList;
  var totalAktif = relevantBons
    .filter(function(b){ return b.status !== 'lunas'; })
    .reduce(function(s,b){ return s + _hsSisaBon(b).sisa; }, 0);

  el.innerHTML =
    '<div class="hs-bon-switcher-total"><span class="hs-kc-t"><i class="ti ti-file-invoice"></i>Total Utang</span>' +
      '<span class="hs-kc-v">' + fmtRpFull(totalAktif) + '</span></div>' +
    // 13 Okt 2026: tombol Export PDF dipindah ke SEBELAH KANAN dropdown supplier (dulu di toolbar kanan, di antara Bayar Utang & Tambah Bon).
    '<div class="hs-bon-supgrp">' +
      '<div class="hs-bon-switcher-sup" id="hs-bon-switcher-sup" onclick="hsToggleSupplierDropdown(event)">' +
        '<span>' + _hsEsc(label) + '</span><i class="ti ti-chevron-down"></i>' +
        '<div class="hs-bon-switcher-dropdown" id="hs-bon-switcher-dropdown">' +
          '<button class="' + (_hsFilterSupplier===null?'active':'') + '" onclick="event.stopPropagation();hsSelectSupplierFilter(null);hsCloseSupplierDropdown()">Semua Supplier</button>' +
          _hsSupplierList.map(function(s) {
            return '<button class="' + (_hsFilterSupplier===s.id?'active':'') + '" onclick="event.stopPropagation();hsSelectSupplierFilter(' + s.id + ');hsCloseSupplierDropdown()">' + _hsEsc(s.nama) + '</button>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<button id="hs-bon-export-btn" class="hs-btn-pill hs-btn-ghost hs-btn-icon-only" style="display:' + '' + '" onclick="hsExportSupplierBonPDF(_hsFilterSupplier)" title="Export PDF"><i class="ti ti-file-download"></i></button>' +
    '</div>';

  // 14 Okt 2026: dropdown supplier + Export PDF dipindah ke #hs-bon-supgrp-host (di luar track swipe KPI)
  var _sgHost = document.getElementById('hs-bon-supgrp-host');
  var _sgEl = el.querySelector('.hs-bon-supgrp');
  if (_sgHost && _sgEl) { _sgHost.innerHTML = ''; _sgHost.appendChild(_sgEl); }
  var exportBtn = document.getElementById('hs-bon-export-btn');
  if (exportBtn) exportBtn.style.display = '';
  hsRenderBonKasCards();
}

// ─── SWITCHER SUPPLIER (tab Master Barang) ─────────────────────
// Sama persis konsepnya kayak hsRenderBonSwitcher di atas (2 kotak tetap:
// [kotak Supplier switcher] + [kotak Total Barang]), GANTI dari hs-supplier-row
// (1 kartu per supplier) — kalau supplier terus nambah, row lama itu bakal
// numpuk kartu terus, gak scalable. 23 Agu 2026, poin 2.
function hsRenderMasterSwitcher() {
  var el = document.getElementById('hs-master-switcher');
  if (!el) return;

  var sup = _hsFilterSupplier === null ? null : _hsSupplierList.find(function(s){ return s.id === _hsFilterSupplier; });
  var label = sup ? sup.nama : 'Semua Supplier';
  var jmlBarang = sup
    ? _hsBarangMaster.filter(function(b){ return b.supplier_id === sup.id; }).length
    : _hsBarangMaster.length;

  el.innerHTML =
    '<div class="hs-bon-switcher-sup" id="hs-master-switcher-sup" onclick="hsToggleSupplierDropdown(event,\'master\')">' +
      '<span>' + _hsEsc(label) + '</span><i class="ti ti-chevron-down"></i>' +
      '<div class="hs-bon-switcher-dropdown" id="hs-master-switcher-dropdown">' +
        '<button class="' + (_hsFilterSupplier===null?'active':'') + '" onclick="event.stopPropagation();hsSelectSupplierFilter(null);hsCloseSupplierDropdown(\'master\')">Semua Supplier</button>' +
        _hsSupplierList.map(function(s) {
          return '<button class="' + (_hsFilterSupplier===s.id?'active':'') + '" onclick="event.stopPropagation();hsSelectSupplierFilter(' + s.id + ');hsCloseSupplierDropdown(\'master\')">' + _hsEsc(s.nama) + '</button>';
        }).join('') +
      '</div>' +
    '</div>' +
    '<div class="hs-bon-switcher-total" style="color:var(--ink)">' + jmlBarang + ' <span style="font-size:12px;font-weight:600;opacity:.7">barang</span></div>';
}

// prefix: 'bon' (default, switcher Jurnal Re-Stock) atau 'master' (switcher
// Master Barang) — dua-duanya reuse CSS/markup .hs-bon-switcher* yang sama,
// cuma beda id container aja.
function hsToggleSupplierDropdown(e, prefix) {
  prefix = prefix || 'bon';
  if (e) e.stopPropagation();
  var box = document.getElementById('hs-' + prefix + '-switcher-sup');
  var dd  = document.getElementById('hs-' + prefix + '-switcher-dropdown');
  if (!box || !dd) return;
  var open = dd.classList.toggle('open');
  box.classList.toggle('open', open);
}
function hsCloseSupplierDropdown(prefix) {
  prefix = prefix || 'bon';
  var box = document.getElementById('hs-' + prefix + '-switcher-sup');
  var dd  = document.getElementById('hs-' + prefix + '-switcher-dropdown');
  if (dd) dd.classList.remove('open');
  if (box) box.classList.remove('open');
}
document.addEventListener('click', function(e) {
  ['bon', 'master'].forEach(function(prefix) {
    var dd  = document.getElementById('hs-' + prefix + '-switcher-dropdown');
    var box = document.getElementById('hs-' + prefix + '-switcher-sup');
    if (!dd || !box) return;
    if (dd.classList.contains('open') && !box.contains(e.target)) hsCloseSupplierDropdown(prefix);
  });
});

// Cycle order: [null (Semua Supplier), ...supplier sesuai _hsSupplierList].
// Otomatis nyesuain kalau supplier nambah/berkurang, gak perlu ubah logic ini.
function hsCycleSupplierFilter(dir) {
  var order = [null].concat(_hsSupplierList.map(function(s){ return s.id; }));
  var idx = order.indexOf(_hsFilterSupplier);
  if (idx === -1) idx = 0;
  var next = (idx + dir + order.length) % order.length;
  hsSelectSupplierFilter(order[next]);
}

// Swipe di kotak nama supplier — event delegation di parent statis
// (#hs-bon-switcher / #hs-master-switcher, dua-duanya pake fungsi generik ini)
// karena innerHTML kotak ini di-render ulang tiap ganti filter. stopPropagation() di
// touchstart WAJIB biar gak bentrok/dobel-kepencet sama swipe global antar-panel
// (#hs-panels-wrap di bawah, yg pindah Overview/Bon/Riwayat Bayar/Master Barang) —
// begitu propagation diputus di titik ini, listener swipe global gak akan pernah
// tau ada sentuhan sama sekali (dia baru mulai "tracking" dari touchstart-nya sendiri).
function _hsInitSwitcherSwipe(prefix) {
  var parent = document.getElementById(prefix === 'bon' ? 'hs-bon-supgrp-host' : 'hs-' + prefix + '-switcher');
  if (!parent) return;
  var boxSel = '#hs-' + prefix + '-switcher-sup';
  var startX = 0, startY = 0, startT = 0, tracking = false, isHoriz = null, swiped = false;

  parent.addEventListener('touchstart', function(e) {
    var box = e.target.closest(boxSel);
    if (!box) return;
    e.stopPropagation();
    startX = e.touches[0].clientX; startY = e.touches[0].clientY; startT = Date.now();
    tracking = true; isHoriz = null; swiped = false;
  }, { passive: true });

  parent.addEventListener('touchmove', function(e) {
    if (!tracking) return;
    e.stopPropagation();
    var dx = e.touches[0].clientX - startX;
    var dy = e.touches[0].clientY - startY;
    if (isHoriz === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
      isHoriz = Math.abs(dx) > Math.abs(dy);
    }
  }, { passive: true });

  parent.addEventListener('touchend', function(e) {
    if (!tracking) return;
    tracking = false;
    e.stopPropagation();
    if (!isHoriz) return;
    var dx = e.changedTouches[0].clientX - startX;
    var dt = Date.now() - startT;
    var isFlick = Math.abs(dx) / Math.max(dt, 1) > 0.3;
    if (dx < -30 || (isFlick && dx < -15)) { swiped = true; hsCycleSupplierFilter(1); }
    else if (dx > 30 || (isFlick && dx > 15)) { swiped = true; hsCycleSupplierFilter(-1); }
  }, { passive: true });

  parent.addEventListener('touchcancel', function() { tracking = false; isHoriz = null; }, { passive: true });

  // Tap buat buka dropdown — di-skip kalau sentuhan barusan adalah swipe (nge-geser
  // beneran), biar swipe gak ke-double sebagai "tap" juga.
  parent.addEventListener('click', function(e) {
    var box = e.target.closest(boxSel);
    if (!box) return;
    if (swiped) { swiped = false; e.stopPropagation(); e.preventDefault(); }
  }, true);
}
_hsInitSwitcherSwipe('bon');
_hsInitSwitcherSwipe('master');

// 14 Okt 2026: swipe 1x1 minicard KPI (HP). Scroll native + scroll-snap; dots ikut posisi.
function hsKpiGo(i) {
  var t = document.getElementById('hs-kpi-track');
  if (!t) return;
  t.scrollTo({ left: i * t.clientWidth, behavior: 'smooth' });
}
document.addEventListener('scroll', function(e) {
  var t = e.target;
  if (!t || t.id !== 'hs-kpi-track') return;
  var i = Math.round(t.scrollLeft / Math.max(t.clientWidth, 1));
  document.querySelectorAll('#hs-kpi-dots span').forEach(function(d, k) { d.classList.toggle('active', k === i); });
}, true);
(function() {
  var t = document.getElementById('hs-kpi-track');
  if (!t) return;
  // swipe horizontal di track ini jangan ikut dianggap swipe pindah-panel/tab global
  ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(function(ev) {
    t.addEventListener(ev, function(e) { e.stopPropagation(); }, { passive: true });
  });
})();

function hsSelectSupplierFilter(id) {
  _hsFilterSupplier = id;
  hsRenderSupplierCards();
  hsRenderBonList();
  hsRenderMasterList();
  hsRenderPembayaranList();
}

// ─── EXPORT PDF: Jurnal Re-Stock per supplier ──────────────────
// GANTI TOTAL dari pola window.open(blob)+window.print() ke generate PDF
// asli pake jsPDF + autoTable. Root cause versi lama: window.open() dengan
// URL blob: + target _blank, di dalam PWA "display":"standalone" (lihat
// manifest.json), adalah known crash trigger di Android WebView — blob:
// URL cuma valid di proses yang bikin dia, sementara window.open coba
// lempar ke browsing context/proses lain → force close. Sejak 20 Des 2026 PDF
// tampil dulu di pratinjau dalam app (_hsPdfTampilkan); window.open(blob) cuma
// dipakai tombol Buka di LUAR Android-PWA-standalone (di sana jatuh ke Simpan),
// Simpan = doc.save() (download Blob di halaman yang sama), Bagikan = navigator.share.
function hsExportSupplierBonPDF(supplierId) {
  if (supplierId == null) return hsExportAllSupplierBonPDF();
  if (!window.jspdf || !window.jspdf.jsPDF) {
    alert('Modul PDF belum siap (mungkin lagi offline pertama kali). Coba lagi sebentar.');
    return;
  }
  // Tunggu logo (dataURL) siap dulu — kalau fetch-nya udah kelar duluan
  // (biasanya gitu), .then() ini langsung jalan tanpa delay kerasa.
  // hsBuildAndDeliverBonPDF sekarang async (fetch rincian barang per bon
  // dulu ke Supabase), jadi .catch() dipasang biar error kepantau di
  // console alih-alih ilang diem-diem sebagai unhandled rejection.
  _hsLogoReady.then(function(logoDataUrl) {
    return hsBuildAndDeliverBonPDF(supplierId, logoDataUrl);
  }).catch(function(err) {
    console.error('Export PDF gagal:', err);
    alert('Gagal export PDF: ' + (err && err.message ? err.message : 'coba lagi.'));
  });
}

// 14 Okt 2026: EXPORT SEMUA SUPPLIER — satu PDF per supplier yang punya bon belum lunas, diproses berurutan (tiap PDF = pratinjau sendiri; ditutup = lanjut ke berikutnya, "Hentikan sisanya" = berhenti).
function hsExportAllSupplierBonPDF() {
  if (!window.jspdf || !window.jspdf.jsPDF) {
    alert('Modul PDF belum siap (mungkin lagi offline pertama kali). Coba lagi sebentar.');
    return;
  }
  var ids = [];
  (_hsBonList || []).forEach(function(b) {
    if (b.status !== 'lunas' && ids.indexOf(b.supplier_id) < 0) ids.push(b.supplier_id);
  });
  if (!ids.length) { alert('Tidak ada bon yang belum lunas.'); return; }
  _hsLogoReady.then(async function(logoDataUrl) {
    for (var i = 0; i < ids.length; i++) {
      var hasil = await hsBuildAndDeliverBonPDF(ids[i], logoDataUrl, { ke: i + 1, dari: ids.length });
      if (hasil === 'stop') break;
    }
  }).catch(function(err) {
    console.error('Export PDF semua supplier gagal:', err);
    alert('Gagal export PDF: ' + (err && err.message ? err.message : 'coba lagi.'));
  });
}

// Abu tua (bukan hitam pekat) buat header tabel — sesuai tema cream/ink
// notebook, tapi tetep kebaca kontras di atas putih.
var HS_PDF_ABU_TUA = [92, 88, 82];

async function hsBuildAndDeliverBonPDF(supplierId, logoDataUrl, urutan) {
  var sup = _hsSupplierList.find(function(s){ return s.id === supplierId; });
  // 13 Okt 2026: PDF HANYA memuat bon yang TAMPIL di layar Jurnal Re-Stock (supplier terpilih & belum lunas) — filter sama persis dgn
  // hsRenderBonList. Dulu semua bon supplier itu ikut (termasuk yang sudah lunas) sehingga tidak relevan dgn yang sedang dilihat.
  var list = _hsBonList.filter(function(b){ return b.supplier_id === supplierId && b.status !== 'lunas'; })
    .slice().sort(function(a,b){ return new Date(a.tanggal) - new Date(b.tanggal); });

  // ── Ambil rincian barang (hutang_bon_item) tiap bon ──
  // Laporan sekarang per-BARANG (biar supplier ngerti persis apa yg
  // dikirim), bukan cuma per-transaksi kayak sebelumnya. Dikelompokin
  // per bon: 1 baris header abu-abu muda (tanggal · status · sisa),
  // di bawahnya baris tiap barang (No jalan terus/global, SKU Supplier,
  // Varian warna, Qty pcs, Harga/Lsn, Total per barang).
  var itemsByBon = {};
  for (var bi = 0; bi < list.length; bi++) {
    try {
      itemsByBon[list[bi].id] = await dbGet('hutang_bon_item', '&bon_id=eq.' + list[bi].id + '&order=id.asc');
    } catch (e) {
      itemsByBon[list[bi].id] = [];
    }
  }

  // ── Helper format tanggal untuk header grup di PDF ──
  // Contoh output: "Sabtu, 17 Agu 2026  ·  INV-0021"
  var bln = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  var hariNm = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
  function _fmtTglHeader(iso) {
    if (!iso) return '—';
    var d = new Date(iso + 'T00:00:00');
    if (isNaN(d.getTime())) return iso;
    return hariNm[d.getDay()] + ', ' +
      String(d.getDate()).padStart(2,'0') + ' ' + bln[d.getMonth()] + ' ' + d.getFullYear();
  }

  // 13 Okt 2026 — KHUSUS supplier RH (supplier lain TIDAK berubah): format PDF meniru buku catatan user — tanpa kolom Harga/Lsn,
  // kolom kanan = TOTAL HUTANG BERJALAN (kumulatif, ditulis minus seperti di buku), kolom Harga = harga barang itu (qty × harga/pcs).
  var modeBuku = !!(sup && String(sup.nama || '').trim().toUpperCase() === 'RH');
  var running = 0;
  var totalSemua = 0, totalBayar = 0, totalSisa = 0, rowNo = 1;   // 13 Okt 2026: + dibayar & sisa (pakai _hsSisaBon, sama dgn kartu di layar)
  var body = [];
  // ── Tag setiap baris sebagai 'header_tgl' atau 'data' untuk willDrawCell ──
  // jsPDF autoTable tidak punya built-in "group header" row,
  // jadi kita tandai via meta array paralel: _bodyMeta[i] = tipe baris.
  var _bodyMeta = [];

  list.forEach(function(b) {
    totalSemua += b.total || 0;
    var stBon = _hsSisaBon(b);
    totalBayar += stBon.bayar; totalSisa += stBon.sisa;

    // ── Baris header tanggal per bon ──
    // Format: "Senin, 22 Agu 2026  ·  INV-0021" (no_nota opsional)
    var tglLabel = _fmtTglHeader(b.tanggal);
    if (b.no_nota) tglLabel += '  \u00b7  ' + b.no_nota;
    body.push([{ content: tglLabel, colSpan: 6,
      styles: { fontStyle: 'bold', fontSize: 10, textColor: [60, 56, 50] }
    }]);
    _bodyMeta.push('header_tgl');

    var items = itemsByBon[b.id] || [];
    if (!items.length && modeBuku) {
      running += (b.total || 0);
      body.push([{
        content: '\u2014 belum ada rincian barang \u2014', colSpan: 4,
        styles: { textColor: [150, 146, 140], fontStyle: 'italic', fontSize: 10 }
      }, fmtRpFull(b.total || 0), '-' + fmtRpFull(running)]);
      _bodyMeta.push('data');
    } else if (!items.length) {
      body.push([{
        content: '\u2014 belum ada rincian barang \u2014', colSpan: 6,
        styles: { textColor: [150, 146, 140], fontStyle: 'italic', fontSize: 10 }
      }]);
      _bodyMeta.push('data');
    } else {
      items.forEach(function(it) {
        var qtyPcs = it.qty || 0;
        var hargaLsn = it.harga_satuan || 0;
        var subtotal = (it.subtotal != null) ? it.subtotal : Math.round(qtyPcs * (hargaLsn / 12));
        var skuSup = it.nama_supplier || it.nama_internal || '\u2014';
        var varian = it.varian_warna || '\u2014';
        // 14 Okt 2026: ambil WARNA-nya saja (buang awalan SKU induk toko sebelum "_", mis. "MAYRA_ COFFEE" → "COFFEE") supaya kolom Varian
        // ramping & ada ruang utk rincian pembayaran. RH (format buku) tidak berubah; varian tanpa "_" juga tidak berubah.
        if (!modeBuku && varian.indexOf('_') > 0) {
          var _warna = varian.slice(varian.indexOf('_') + 1).trim();
          if (_warna) varian = _warna;
        }
        if (modeBuku) {
          running += subtotal;
          body.push([String(rowNo++), skuSup, varian, String(qtyPcs), fmtRpFull(subtotal), '-' + fmtRpFull(running)]);
        } else {
          body.push([String(rowNo++), skuSup, varian, String(qtyPcs), fmtRpFull(hargaLsn), fmtRpFull(subtotal)]);
        }
        _bodyMeta.push('data');
      });
    }
  });
  if (!body.length) {
    body = [['\u2014', 'Tidak ada bon yang belum lunas.', '', '', '', '']];
    _bodyMeta.push('data');
  }

  var today = new Date();
  var hariNames = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
  var hariExport = hariNames[today.getDay()];
  var tglExportStr = String(today.getDate()).padStart(2,'0') + '-' + String(today.getMonth()+1).padStart(2,'0') + '-' + today.getFullYear();
  var namaSup = sup ? sup.nama : '\u2014';

  var doc = new window.jspdf.jsPDF({ unit: 'pt', format: 'a4' });
  var pageW = doc.internal.pageSize.getWidth();
  var marginL = 40, marginR = 40;

  // ── Header: logo bulat ZENOOT di kiri, judul+tanggal di sebelahnya,
  // nama supplier gede di ujung kanan ──
  if (logoDataUrl) {
    try { doc.addImage(logoDataUrl, 'PNG', marginL, 24, 32, 32); } catch(e) {}
  }
  var textX = logoDataUrl ? (marginL + 42) : marginL;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(HS_PDF_ABU_TUA[0], HS_PDF_ABU_TUA[1], HS_PDF_ABU_TUA[2]);
  // Judul ikut sumber bon: semua dropship otomatis (DS-…) → JURNAL DROP SHIP; semua bon PO → DATA P.O; campuran/manual → JURNAL RE-STOCK
  var _adaDS = list.some(function(b) { return _hsBonIsOtomatis(b); });
  var _adaPO = list.some(function(b) { return !!b.is_po; });
  var _adaLain = list.some(function(b) { return !_hsBonIsOtomatis(b) && !b.is_po; });
  var judulPdf = (_adaDS && !_adaPO && !_adaLain) ? 'JURNAL DROP SHIP'
               : (_adaPO && !_adaDS && !_adaLain) ? 'DATA P.O'
               : 'JURNAL RE-STOCK';
  doc.text(judulPdf, textX, 38);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(130, 126, 120);
  doc.text(hariExport + ', ' + tglExportStr + '  \u00b7  ' + list.length + ' bon belum lunas', textX, 51);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(30, 28, 26);
  doc.text(namaSup.toUpperCase(), pageW - marginR, 42, { align: 'right' });

  doc.setTextColor(0, 0, 0);

  // 14 Okt 2026: footer tabel pesanan HANYA total pesanan. Dibayar & sisa utang tidak diulang di sini — dibaca berurutan di tabel
  // "RINCIAN PEMBAYARAN" di bawahnya (pesanan → pembayaran → sisa) supaya alurnya satu arah, tidak loncat-loncat.
  var footRows = modeBuku
    ? [[ { content: 'TOTAL HUTANG', colSpan: 5, styles: { halign: 'right' } }, '-' + fmtRpFull(running) ]]
    : [[ { content: (totalBayar > 0 ? 'TOTAL PESANAN' : 'TOTAL'), colSpan: 5, styles: { halign: 'right' } }, fmtRpFull(totalSemua) ]];
  doc.autoTable({
    startY: 76,
    head: [modeBuku ? ['No', 'SKU', 'Varian', 'Qty', 'Harga', 'Total Hutang'] : ['No', 'SKU', 'Varian', 'Qty', 'Harga/Lsn', 'Total']],
    body: body,
    styles: { font: 'helvetica', fontSize: 11, cellPadding: 8, textColor: [20,20,20] },
    headStyles: { fillColor: HS_PDF_ABU_TUA, textColor: 255, fontStyle: 'bold', fontSize: 11 },
    columnStyles: {
      0: { cellWidth: modeBuku ? 36 : 28 },   // RH: lebar kolom No dilebarkan supaya header "No" tidak patah jadi N/o
      3: { halign: 'right', cellWidth: 44 },
      4: { halign: 'right' },
      5: { halign: 'right' }
    },
    foot: footRows,
    footStyles: { fillColor: [244, 238, 227], textColor: [20,20,20], fontStyle: 'bold', fontSize: 11 },
    // ── Beri background abu muda pada baris header tanggal ──
    // _bodyMeta[row.index] = 'header_tgl' → fillColor abu sangat muda
    // agar setiap kelompok tanggal terlihat jelas sebagai divider.
    willDrawCell: function(data) {
      if (data.section === 'body' && _bodyMeta[data.row.index] === 'header_tgl') {
        data.doc.setFillColor(232, 228, 220); // krem abu muda, selaras tema notebook
      }
    },
  });

  // ── 14 Okt 2026: RINCIAN PEMBAYARAN = KARTU HUTANG kronologis ──
  // Dibaca dari atas ke bawah seperti cerita: Pesanan (utang naik) → Pembayaran (utang turun) → … → SISA UTANG.
  // Satu kolom "Sisa Utang" berjalan; angka akhir = SISA UTANG (sama dgn "Sisa" di kartu layar). Hanya muncul kalau ada pembayaran.
  var ev = [], adaBayar = false;
  list.forEach(function(b) {
    ev.push({ tgl: String(b.tanggal || '').slice(0, 10), ord: 0, id: b.id || 0, ket: 'Pesanan' + (b.no_nota ? '  \u00b7  ' + b.no_nota : ''), amt: (b.total || 0) });
    (_hsPembayaranAll || []).filter(function(p) { return p.bon_id === b.id; }).forEach(function(p) {
      adaBayar = true;
      ev.push({ tgl: String(p.tanggal || '').slice(0, 10), ord: 1, id: p.id || 0, ket: 'Pembayaran', amt: -(Number(p.nominal) || 0) });
    });
  });
  if (adaBayar) {
    ev.sort(function(a, c) { return a.tgl.localeCompare(c.tgl) || (a.ord - c.ord) || (a.id - c.id); });
    // Tanda: supplier biasa → pembayaran "-", sisa positif. RH (format buku) → pesanan "-", pembayaran "+", sisa "-".
    var fmtJml = function(amt) { return (modeBuku ? (amt > 0 ? '-' : '+') : (amt < 0 ? '-' : '')) + fmtRpFull(Math.abs(amt)); };
    var fmtSisa = function(v) { return (modeBuku && v > 0 ? '-' : '') + fmtRpFull(Math.max(0, v)); };
    var runSisa = 0, nomorBayar = 0;
    var payRows = ev.map(function(e) {
      runSisa += e.amt;
      return [ e.ord === 1 ? String(++nomorBayar) : '', _fmtTglHeader(e.tgl), e.ket, fmtJml(e.amt), fmtSisa(runSisa) ];
    });
    var yPay = (doc.lastAutoTable && doc.lastAutoTable.finalY) ? doc.lastAutoTable.finalY : 76;
    var pageH = doc.internal.pageSize.getHeight ? doc.internal.pageSize.getHeight() : 842;
    if (yPay > pageH - 150) { doc.addPage(); yPay = 20; }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(60, 56, 50);
    doc.text('RINCIAN PEMBAYARAN', 40, yPay + 28);
    doc.autoTable({
      startY: yPay + 36,
      head: [['No', 'Tanggal', 'Keterangan', 'Jumlah', 'Sisa Utang']],
      body: payRows,
      styles: { font: 'helvetica', fontSize: 11, cellPadding: 8, textColor: [20, 20, 20] },
      headStyles: { fillColor: HS_PDF_ABU_TUA, textColor: 255, fontStyle: 'bold', fontSize: 11 },
      columnStyles: { 0: { cellWidth: 36 }, 3: { halign: 'right' }, 4: { halign: 'right' } },
      foot: [[ { content: 'SISA UTANG', colSpan: 4, styles: { halign: 'right' } }, fmtSisa(totalSisa) ]],
      footStyles: { fillColor: [244, 238, 227], textColor: [20, 20, 20], fontStyle: 'bold', fontSize: 11 }
    });
  }

  // Nama file: BON <SUPPLIER> <Senin minggu ini dd-mm> - <Sabtu minggu ini dd-mm-yyyy>.pdf  (contoh: BON MAGRA 28-12 - 02-01-2027.pdf)
  var _now = new Date();
  var _sen = new Date(_now.getFullYear(), _now.getMonth(), _now.getDate() - ((_now.getDay() + 6) % 7));
  var _sab = new Date(_sen.getFullYear(), _sen.getMonth(), _sen.getDate() + 5);
  var _p2 = function(n) { return String(n).padStart(2, '0'); };
  var rentangNama = _p2(_sen.getDate()) + '-' + _p2(_sen.getMonth() + 1) + ' - ' + _p2(_sab.getDate()) + '-' + _p2(_sab.getMonth() + 1) + '-' + _sab.getFullYear();
  var fileName = 'BON ' + String(namaSup).toUpperCase().replace(/[\\\/:*?"<>|]+/g, '').trim() + ' ' + rentangNama + '.pdf';

  // Delivery: pratinjau dulu (Buka / Simpan / Bagikan). Promise selesai saat pratinjau ditutup → export semua supplier jalan satu per satu.
  return _hsPdfTampilkan(doc, fileName, judulPdf + ' · ' + namaSup, urutan);
}

// ─── PRATINJAU PDF (20 Des 2026) ──────────────────────────────
// Klik ikon PDF → PDF dibuat → tampil dulu di sheet pratinjau dengan 3 pilihan: Buka (tab baru), Simpan (unduh), Bagikan (share sheet
// sistem → di sana ada WhatsApp beserta kontak yang terakhir dihubungi; daftar kontak itu milik sistem, web tidak bisa membacanya).
// Gambar halaman dari pdf.js (dimuat saat pertama dibutuhkan, lalu di-cache service worker). Promise _hsPdfTampilkan selesai saat
// pratinjau ditutup ('lanjut' | 'stop').
var _hsPdfCtx = null;       // {doc, buf, fileName, url, pdf, resolve} — satu pratinjau aktif
var _hsPdfJsMuat = null;
var HS_PDFJS_BASE = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/';
function _hsMuatPdfJs() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if (_hsPdfJsMuat) return _hsPdfJsMuat;
  _hsPdfJsMuat = new Promise(function(resolve, reject) {
    var sc = document.createElement('script');
    sc.src = HS_PDFJS_BASE + 'pdf.min.js';
    sc.onload = function() {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = HS_PDFJS_BASE + 'pdf.worker.min.js';
      resolve(window.pdfjsLib);
    };
    sc.onerror = function() { _hsPdfJsMuat = null; reject(new Error('butuh koneksi internet untuk pertama kali')); };
    document.head.appendChild(sc);
  });
  return _hsPdfJsMuat;
}
async function _hsPdfRender(ctx) {
  var host = document.getElementById('hs-pdf-pages');
  host.innerHTML = '<div class="hs-empty" style="padding:24px 0">Menyiapkan pratinjau…</div>';
  try {
    var lib = await _hsMuatPdfJs();
    // Salinan buffer: pdf.js memakai buffer yang dikirim, sedangkan yang asli harus tetap utuh buat Simpan/Bagikan.
    var pdf = await lib.getDocument({ data: new Uint8Array(ctx.buf.slice(0)) }).promise;
    if (_hsPdfCtx !== ctx) { pdf.destroy(); return; }
    ctx.pdf = pdf;
    host.innerHTML = '';
    var lebar = Math.min((host.clientWidth || 320) * Math.min(window.devicePixelRatio || 1, 2), 1400);
    for (var n = 1; n <= pdf.numPages; n++) {
      var page = await pdf.getPage(n);
      if (_hsPdfCtx !== ctx) return;
      var vp = page.getViewport({ scale: lebar / page.getViewport({ scale: 1 }).width });
      var cv = document.createElement('canvas');
      cv.width = Math.floor(vp.width);
      cv.height = Math.floor(vp.height);
      host.appendChild(cv);
      await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
    }
  } catch (e) {
    if (_hsPdfCtx !== ctx) return;
    host.innerHTML = '<div class="hs-empty" style="padding:24px 12px">Pratinjau belum bisa ditampilkan (' + _hsEsc(e && e.message ? e.message : 'coba lagi') + '). PDF tetap bisa dibuka, disimpan atau dibagikan.</div>';
  }
}
function _hsPdfTampilkan(doc, fileName, judul, urutan) {
  return new Promise(function(resolve) {
    var ctx = { doc: doc, buf: doc.output('arraybuffer'), fileName: fileName, url: null, pdf: null, resolve: resolve };
    _hsPdfCtx = ctx;
    document.getElementById('hs-pdf-judul').textContent = judul + (urutan ? ' (' + urutan.ke + '/' + urutan.dari + ')' : '');
    document.getElementById('hs-pdf-nama').textContent = fileName;
    document.getElementById('hs-pdf-hentikan').style.display = (urutan && urutan.ke < urutan.dari) ? '' : 'none';
    hsOpenSheet('hs-sheet-pdf');
    requestAnimationFrame(function() { _hsPdfRender(ctx); });
  });
}
function hsPdfTutup(hasil) {
  var ctx = _hsPdfCtx;
  if (!ctx) return;
  _hsPdfCtx = null;
  hsCloseSheet('hs-sheet-pdf');
  if (ctx.pdf) ctx.pdf.destroy();
  if (ctx.url) setTimeout(function() { URL.revokeObjectURL(ctx.url); }, 60000);   // tab hasil "Buka" masih butuh blob-nya sebentar
  setTimeout(function() { if (!_hsPdfCtx) document.getElementById('hs-pdf-pages').innerHTML = ''; }, 300);
  ctx.resolve(hasil === 'stop' ? 'stop' : 'lanjut');
}
function hsPdfBuka() {
  var ctx = _hsPdfCtx;
  if (!ctx) return;
  // window.open(blob:) di PWA standalone Android = known crash (lihat komentar EXPORT PDF) → di sana Buka = Simpan.
  var androidPwa = /Android/i.test(navigator.userAgent) && window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
  if (androidPwa) { ctx.doc.save(ctx.fileName); return; }
  if (!ctx.url) ctx.url = URL.createObjectURL(new Blob([ctx.buf], { type: 'application/pdf' }));
  if (!window.open(ctx.url, '_blank')) ctx.doc.save(ctx.fileName);   // pop-up diblokir → unduh saja
}
function hsPdfSimpan() {
  if (_hsPdfCtx) _hsPdfCtx.doc.save(_hsPdfCtx.fileName);
}
async function hsPdfBagikan() {
  var ctx = _hsPdfCtx;
  if (!ctx) return;
  try {
    var file = new File([ctx.buf], ctx.fileName, { type: 'application/pdf' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      // title SENGAJA dibuang: title bikin sebagian target app (Samsung Notes dkk) munculin dialog format tambahan (lihat cost-produksi.js).
      await navigator.share({ files: [file] });
      return;
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;   // user menutup share sheet
  }
  _hsToast('Perangkat ini belum bisa membagikan file langsung. PDF disimpan, kirim lewat WhatsApp secara manual.');
  ctx.doc.save(ctx.fileName);
}

// ─── BON LIST ─────────────────────────────────────────────────
// ── Modal "Supplier · N bon": tiap bon tampil seperti nota
//    (header supplier · hari · tanggal, daftar SKU variasi + harga supplier per pcs, total di bawah).
var _hsNotaCssOk = false;
function _hsNotaCss() {
  if (_hsNotaCssOk) return;
  _hsNotaCssOk = true;
  var st = document.createElement('style');
  st.textContent =
    '.hs-nota{background:var(--cream2);border:1px solid var(--ink3);border-radius:10px;padding:10px 12px;margin-bottom:10px}' +
    '.hs-nota-head{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;cursor:pointer;padding-bottom:8px;border-bottom:1px dashed var(--ink3)}' +
    '.hs-nota-hari{font-weight:800;font-size:17px;line-height:1.2;color:var(--ink)}' +
    '.hs-nota-tgl{font-size:13px;color:var(--ink3);margin-top:3px}' +
    '#hs-bongrp-list{max-height:min(56vh,520px);overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding-right:4px;padding-bottom:6px}' +
    '.hs-nota-tbl{width:100%;border-collapse:collapse;margin:8px 0;font-size:12px}' +
    '.hs-nota-tbl th{text-align:left;font-size:10px;color:var(--ink3);font-weight:600;padding:3px 4px;border-bottom:1px solid var(--ink3)}' +
    '.hs-nota-tbl td{padding:5px 4px;border-bottom:1px solid rgba(0,0,0,0.06);color:var(--ink)}' +
    '.hs-nota-tbl .r{text-align:right;white-space:nowrap}' +
    '.hs-nota-var{font-size:10px;color:var(--ink3)}' +
    '.hs-nota-tbl tfoot td{font-weight:800;font-size:13px;color:var(--ink);border-top:2px solid var(--ink);border-bottom:none;padding-top:7px}' +
    '.hs-rinc{display:flex;gap:8px;margin-bottom:8px}' +
    '.hs-rinc-box{flex:1;background:var(--cream2);border:1px solid var(--ink3);border-radius:10px;padding:8px 10px}' +
    '.hs-rinc-lbl{font-size:11px;color:var(--ink3)}' +
    '.hs-rinc-val{font-weight:800;font-size:16px;color:var(--ink)}' +
    '.hs-nota-sisa{display:flex;justify-content:space-between;font-size:12px;margin-top:4px}';
  document.head.appendChild(st);
}
// Toko per baris item bon: dibaca dari penjualan dropship (jurnal_penjualan.channel_id) pada tanggal bon yang sama.
// Hasil: { "bonId|itemId": [{toko, qty}, ...] } — qty yang berasal dari beberapa toko dipecah jadi baris sendiri.
async function _hsNotaLoadToko(bons, itemsByBon) {
  var out = {};
  var tgls = Array.from(new Set(bons.map(function(b) { return b.tanggal; }).filter(Boolean)));
  if (!tgls.length) return out;
  var jp = [], chMap = {};
  try {
    // Semua penjualan pada tanggal bon (tidak hanya flag kirim_dropship), supaya channel Dropship ikut terbaca
    jp = await dbGet('jurnal_penjualan', '&select=sku,qty,tanggal,channel_id,kirim_dropship&tanggal=in.(' + tgls.join(',') + ')') || [];
  } catch (e) { jp = []; }
  try { (await dbGet('channels', '&select=id,nama') || []).forEach(function(c) { chMap[c.id] = c.nama; }); } catch (e) {}
  bons.forEach(function(b) {
    var jpB = jp.filter(function(r) { return String(r.tanggal) === String(b.tanggal); });
    (itemsByBon[b.id] || []).forEach(function(it) {
      var nk = function(x) { return String(x || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); };
      var keys = [it.varian_warna, it.nama_internal, it.nama_supplier].map(nk).filter(Boolean);
      var per = {};
      var cocok = jpB.filter(function(r) { return keys.indexOf(nk(r.sku)) !== -1; });
      // Prioritas: penjualan bertanda dropship; kalau tidak ada, pakai penjualan cocok lainnya
      var dsOnly = cocok.filter(function(r) { return r.kirim_dropship === true; });
      (dsOnly.length ? dsOnly : cocok)
         .forEach(function(r) {
           // Nama toko: dari tabel channels; kalau tidak ketemu, tampilkan id-nya supaya kelihatan sumbernya
           var t = chMap[r.channel_id] || (r.channel_id != null ? 'Channel #' + r.channel_id : '—');
           per[t] = (per[t] || 0) + (r.qty || 0);
         });
      var list = Object.keys(per).map(function(t) { return { toko: t, qty: per[t] }; });
      var sisaQ = (it.qty || 0) - list.reduce(function(x, y) { return x + y.qty; }, 0);
      if (sisaQ > 0 || !list.length) list.push({ toko: '—', qty: list.length ? sisaQ : (it.qty || 0) });
      out[b.id + '|' + it.id] = list;
    });
  });
  return out;
}

// Nota satu bon: header hari + tanggal, tabel [Toko | SKU Variasi | Qty | Harga/pc | Subtotal], footer total qty & total IDR.
function _hsNotaHtml(b, items, tokoMap) {
  var st = _hsSisaBon(b);
  var hari = _hsNamaHari(b.tanggal);
  var tq = 0;
  var rows = '';
  items.forEach(function(it) {
    var hLsn = it.harga_satuan || 0, hPcs = hLsn / 12;
    var sku = it.nama_supplier || it.nama_internal || '—';
    var varian = it.varian_warna || '';
    var parts = (tokoMap && tokoMap[b.id + '|' + it.id]) || [{ toko: '—', qty: it.qty || 0 }];
    parts.forEach(function(t) {
      tq += t.qty || 0;
      var sub = (t.qty === it.qty && it.subtotal != null) ? it.subtotal : Math.round((t.qty || 0) * hPcs);
      rows += '<tr><td>' + _hsEsc(t.toko) + '</td>' +
        '<td>' + _hsEsc(sku) + (varian ? '<div class="hs-nota-var">' + _hsEsc(varian) + '</div>' : '') + '</td>' +
        '<td class="r">' + (t.qty || 0) + '</td>' +
        '<td class="r">' + (hLsn ? fmtRpFull(Math.round(hPcs)) : '<span style="color:var(--warn)">belum ada</span>') + '</td>' +
        '<td class="r">' + (hLsn ? fmtRpFull(sub) : '—') + '</td></tr>';
    });
  });
  if (!rows) rows = '<tr><td colspan="5" style="color:var(--ink3);font-style:italic">belum ada rincian barang</td></tr>';
  return '<div class="hs-nota">' +
    '<div class="hs-nota-head" onclick="hsBonGrupBuka(' + b.id + ')">' +
      '<div><div class="hs-nota-hari">' + _hsEsc(hari || '—') + '</div>' +
      '<div class="hs-nota-tgl">' + _hsFmtTgl(b.tanggal) + _hsBonNotaLabel(b) + '</div></div>' +
      '<div class="hs-bon-badge ' + (st.sisa <= 0 ? 'hs-badge-lunas' : 'hs-badge-belum') + '">' + (st.sisa <= 0 ? 'Lunas' : 'Belum Lunas') + '</div>' +
    '</div>' +
    '<table class="hs-nota-tbl"><thead><tr><th>Toko</th><th>SKU Variasi</th><th class="r">Qty</th><th class="r">Harga/pc</th><th class="r">Subtotal</th></tr></thead>' +
    '<tbody>' + rows + '</tbody>' +
    '<tfoot><tr><td colspan="2">Total</td><td class="r">' + tq + '</td><td></td><td class="r">' + fmtRpFull(b.total || 0) + '</td></tr></tfoot></table>' +
    (st.sisa > 0 ? '<div class="hs-nota-sisa"><span style="color:var(--ink3)">Sisa</span><b style="color:var(--danger)">' + fmtRpFull(st.sisa) + '</b></div>' : '') +
  '</div>';
}
async function hsOpenBonGrup(supplierId) {
  var sup = _hsSupplierList.find(function(x) { return x.id === supplierId; });
  var bons = _hsBonList.filter(function(b) { return b.supplier_id === supplierId && b.status !== 'lunas'; })
    .sort(function(a, b) { return String(b.tanggal).localeCompare(String(a.tanggal)); });
  _hsNotaCss();
  _hsBongrpFooter();
  _hsBongrpSetup();
  document.getElementById('hs-bongrp-title').textContent = (sup ? sup.nama : '—') + ' · ' + bons.length + ' bon';
  var host = document.getElementById('hs-bongrp-list');
  host.innerHTML = '<div style="color:var(--ink3);font-size:12px;padding:12px">Memuat rincian…</div>';
  document.getElementById('hs-bongrp-overlay').classList.add('open');
  var itemsByBon = {};
  if (bons.length) {
    try {
      var rows = await dbGet('hutang_bon_item', '&bon_id=in.(' + bons.map(function(b) { return b.id; }).join(',') + ')&order=id.asc');
      rows.forEach(function(it) { (itemsByBon[it.bon_id] = itemsByBon[it.bon_id] || []).push(it); });
    } catch (e) { /* tampilkan bon tanpa rincian */ }
  }
  var tokoMap = await _hsNotaLoadToko(bons, itemsByBon);
  _hsBongrpState = { bons: bons, itemsByBon: itemsByBon, tokoMap: tokoMap };
  _hsBongrpMode = 'hari';
  _hsBongrpRender();
}
// Footer di bawah area scroll modal (tetap terlihat di bawah, isi daftar yang di-scroll)
function _hsBongrpFooter() {
  var host = document.getElementById('hs-bongrp-list');
  if (!host || document.getElementById('hs-bongrp-foot')) return;
  var f = document.createElement('div');
  f.id = 'hs-bongrp-foot';
  f.textContent = '\u00a9 2027 ZENOOT';
  f.style.cssText = 'text-align:center;font-size:11px;color:var(--ink3);padding:10px 0 2px;letter-spacing:.5px';
  host.insertAdjacentElement('afterend', f);
}
// Susunan modal: judul + tombol (sejajar) · ringkasan (diam) · daftar bon (area scroll) · footer
function _hsBongrpSetup() {
  var host = document.getElementById('hs-bongrp-list');
  var title = document.getElementById('hs-bongrp-title');
  if (!host || !title) return;
  // Tinggi sheet mengikuti isi (tidak ada ruang kosong di bawah); hanya daftar yang di-scroll
  host.style.flex = '0 1 auto';
  host.style.height = 'auto';
  host.style.minHeight = '0';
  host.style.scrollbarGutter = 'stable';
  if (host.parentNode) { host.parentNode.style.minHeight = '0'; host.parentNode.style.height = 'auto'; }
  if (!document.getElementById('hs-bongrp-rinc')) {
    var r = document.createElement('div');
    r.id = 'hs-bongrp-rinc';
    r.style.padding = '0 12px 0 0';   // lebar ringkasan sejajar kartu bon (ruang untuk gutter scroll)
    host.parentNode.insertBefore(r, host);
  }
  if (!document.getElementById('hs-bongrp-toggle')) {
    // Bungkus judul + tombol dalam satu baris sendiri (induk sheet tidak diubah)
    var wrap = document.createElement('div');
    wrap.id = 'hs-bongrp-head';
    wrap.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;padding-right:48px;box-sizing:border-box';
    title.parentNode.insertBefore(wrap, title);
    wrap.appendChild(title);
    title.style.margin = '0';
    title.style.textAlign = 'left';
    var btn = document.createElement('button');
    btn.id = 'hs-bongrp-toggle';
    btn.type = 'button';
    btn.className = 'btn btn-sm';
    btn.style.whiteSpace = 'nowrap';
    btn.onclick = function() { hsBongrpToggle(); };
    wrap.appendChild(btn);
  }
}
var _hsBongrpState = null, _hsBongrpMode = 'hari';   // mode: 'hari' (per bon) | 'sku' (per SKU)
function hsBongrpToggle() {
  _hsBongrpMode = _hsBongrpMode === 'hari' ? 'sku' : 'hari';
  _hsBongrpRender();
}
function _hsBongrpRender() {
  var host = document.getElementById('hs-bongrp-list');
  var rinc = document.getElementById('hs-bongrp-rinc');
  var btn = document.getElementById('hs-bongrp-toggle');
  var st = _hsBongrpState;
  if (!host || !st) return;
  var totQty = 0, totIdr = 0;
  st.bons.forEach(function(b) {
    totIdr += b.total || 0;
    (st.itemsByBon[b.id] || []).forEach(function(it) { totQty += it.qty || 0; });
  });
  if (rinc) rinc.innerHTML = '<div class="hs-rinc">' +
      '<div class="hs-rinc-box"><div class="hs-rinc-lbl">Total Qty</div><div class="hs-rinc-val">' + totQty + ' pcs</div></div>' +
      '<div class="hs-rinc-box"><div class="hs-rinc-lbl">Total IDR</div><div class="hs-rinc-val">' + fmtRpFull(totIdr) + '</div></div>' +
    '</div>';
  if (btn) btn.textContent = _hsBongrpMode === 'hari' ? 'Lihat per SKU' : 'Lihat per hari';
  var body;
  if (!st.bons.length) body = '<div style="color:var(--ink3);font-size:12px;padding:12px">Tidak ada bon belum lunas.</div>';
  else if (_hsBongrpMode === 'sku') body = _hsNotaPerSkuHtml(st.bons, st.itemsByBon);
  else body = st.bons.map(function(b) { return _hsNotaHtml(b, st.itemsByBon[b.id] || [], st.tokoMap); }).join('');
  host.innerHTML = body;
}
// Tampilan per SKU: header = nama katalog (mis. DIANDRA), baris = varian (mis. Diandra_Mahogany), total qty & IDR di bawah tiap katalog.
function _hsNotaPerSkuHtml(bons, itemsByBon) {
  var grp = {};
  bons.forEach(function(b) {
    (itemsByBon[b.id] || []).forEach(function(it) {
      var kat = String(it.nama_supplier || it.nama_internal || '—').trim().toUpperCase();
      var varian = String(it.varian_warna || it.nama_internal || it.nama_supplier || '—').trim();
      var sub = (it.subtotal != null) ? it.subtotal : Math.round((it.qty || 0) * (it.harga_satuan || 0) / 12);
      if (!grp[kat]) grp[kat] = { nama: kat, vars: {}, qty: 0, sub: 0 };
      var g = grp[kat];
      g.qty += it.qty || 0; g.sub += sub;
      var vk = varian.toUpperCase();
      if (!g.vars[vk]) g.vars[vk] = { nama: varian, qty: 0, sub: 0 };
      g.vars[vk].qty += it.qty || 0; g.vars[vk].sub += sub;
    });
  });
  var keys = Object.keys(grp).sort();
  if (!keys.length) return '<div style="color:var(--ink3);font-size:12px;padding:12px">belum ada rincian barang</div>';
  return keys.map(function(k) {
    var g = grp[k];
    var rows = Object.keys(g.vars).sort().map(function(vk) {
      var v = g.vars[vk];
      var hp = v.qty ? Math.round(v.sub / v.qty) : 0;
      return '<tr><td>' + _hsEsc(v.nama) + '</td><td class="r">' + v.qty + '</td>' +
        '<td class="r">' + fmtRpFull(hp) + '</td><td class="r">' + fmtRpFull(v.sub) + '</td></tr>';
    }).join('');
    return '<div class="hs-nota">' +
      '<div class="hs-nota-head" style="cursor:default"><div><div class="hs-nota-hari">' + _hsEsc(g.nama) + '</div></div></div>' +
      '<table class="hs-nota-tbl"><thead><tr><th>SKU Variasi</th><th class="r">Qty</th><th class="r">Harga/pc</th><th class="r">Subtotal</th></tr></thead>' +
      '<tbody>' + rows + '</tbody>' +
      '<tfoot><tr><td>Total</td><td class="r">' + g.qty + '</td><td></td><td class="r">' + fmtRpFull(g.sub) + '</td></tr></tfoot></table>' +
    '</div>';
  }).join('');
}
function hsBonGrupClose() {
  var ov = document.getElementById('hs-bongrp-overlay');
  if (ov) ov.classList.remove('open');
}
function hsBonGrupBuka(bonId) {
  hsBonGrupClose();
  hsOpenDetailBon(bonId);
}

// Kartu satu bon (dipakai di rincian grup supplier). klik = JS yang dijalankan saat kartu ditekan.
function _hsBonCardHtml(b, klik) {
    var supplier = _hsSupplierList.find(function(s){ return s.id===b.supplier_id; });
    var namaSup  = supplier ? supplier.nama : '—';
    var st = _hsSisaBon(b);
    var pct = b.total > 0 ? Math.round((st.bayar / b.total) * 100) : 0;
    pct = Math.max(0, Math.min(100, pct));

    var badgeCls = 'hs-badge-belum', badgeTxt = 'Belum Lunas';
    if (b.status === 'lunas' || st.sisa <= 0) { badgeCls = 'hs-badge-lunas'; badgeTxt = 'Lunas'; }
    else if (b.is_po) { badgeCls = 'hs-badge-po'; badgeTxt = st.bayar > 0 ? 'PO · DP' : 'PO'; }
    else if (st.bayar > 0) { badgeCls = 'hs-badge-cicil'; badgeTxt = 'Dicicil'; }

    var warnN = _hsBonTanpaHarga[b.id] || 0;   // 3 Okt 2026: jumlah barang berharga Rp0 di bon ini
    if (warnN && st.sisa <= 0 && b.status !== 'lunas') { badgeCls = 'hs-badge-belum'; badgeTxt = 'Harga belum ada'; }

    var donutColor = (badgeCls === 'hs-badge-lunas') ? 'var(--ok)' : (badgeCls === 'hs-badge-cicil' ? 'var(--warn)' : (badgeCls === 'hs-badge-po' ? 'var(--info)' : 'var(--danger)'));

    return '<div class="hs-bon-card" data-id="' + b.id + '" onclick="' + klik + '">' +
      '<div class="hs-donut" style="--pct:' + pct + ';--donut-color:' + donutColor + '"><span>' + pct + '%</span></div>' +
      '<div class="hs-bon-main">' +
        '<div class="hs-bon-top"><div class="hs-bon-nama-wrap"><div class="hs-bon-nama">' + _hsEsc(namaSup) + '</div>' + (_hsNamaHari(b.tanggal) ? '<span class="hs-bon-hari">' + _hsNamaHari(b.tanggal) + '</span>' : '') + (_hsBonIsOtomatis(b) ? '<span class="hs-bon-info" title="Otomatis dari penjualan" onclick="event.stopPropagation();hsBonInfoOtomatis(this)">?</span>' : '') + '</div><div class="hs-bon-badge ' + badgeCls + '">' + badgeTxt + '</div></div>' +
        '<div class="hs-bon-sub">' + _hsFmtTgl(b.tanggal) + _hsBonNotaLabel(b) + ' · Total ' + fmtRpFull(b.total) + '</div>' +
        (function() {
          var ti = _hsBonIsOtomatis(b) ? _hsBonTrxInfo[b.no_nota] : null;
          var sisaH = st.sisa > 0 ? '<div class="hs-bon-sisa">Sisa ' + fmtRpFull(st.sisa) + '</div>' : '';
          if (!ti) return sisaH;
          return '<div class="hs-bon-bottom">' + sisaH + '<div class="hs-bon-trx">' + ti.trx + ' TRX · QTY ' + ti.qty + ' PCS</div></div>';
        })() +
        (warnN ? '<div class="hs-bon-sisa" style="color:var(--warn)">⚠ ' + warnN + ' barang belum ada harga — total belum lengkap</div>' : '') +
      '</div>' +
    '</div>';
}

function hsRenderBonList() {
  var el = document.getElementById('hs-bon-list');
  if (!el) return;

  hsRenderBonSwitcher();
  hsRenderPoTab();   // tab PO ikut segar tiap data bon dimuat ulang

  // Poin 4 (23 Agu 2026): Jurnal Re-Stock cuma nampilin bon yang BELUM lunas —
  // bon yang udah lunas tetep kesimpen di DB & keitung di Riwayat Bayar,
  // cuma gak numpuk di list ini lagi.
  var list = _hsBonList.filter(function(b) {
    return (_hsFilterSupplier === null || b.supplier_id === _hsFilterSupplier) && b.status !== 'lunas';
  });

  if (!list.length) {
    el.innerHTML = '<div class="hs-empty">' + (_hsFilterSupplier ? 'Semua bon dari supplier ini udah lunas.' : 'Semua bon udah lunas.') + '</div>';
    return;
  }

  // Jurnal Re-Stock dikelompokkan PER SUPPLIER: satu kartu per supplier; tanggal-tanggal bon ada di rincian saat diklik (hsOpenBonGrup).
  var grup = {}, urut = [];
  list.forEach(function(b) {
    var g = grup[b.supplier_id];
    if (!g) { g = grup[b.supplier_id] = { id: b.supplier_id, n: 0, total: 0, bayar: 0, sisa: 0, poBelum: 0, terbaru: '' }; urut.push(g); }
    var st = _hsSisaBon(b);
    g.n++; g.total += b.total || 0; g.bayar += st.bayar; g.sisa += Math.max(0, st.sisa);
    if (b.is_po) g.poBelum++;
    if (String(b.tanggal) > g.terbaru) g.terbaru = String(b.tanggal);
  });
  urut.sort(function(x, y) { return y.terbaru.localeCompare(x.terbaru); });
  el.innerHTML = urut.map(function(g) {
    var sup = _hsSupplierList.find(function(x) { return x.id === g.id; });
    var pct = g.total > 0 ? Math.max(0, Math.min(100, Math.round(g.bayar / g.total * 100))) : 0;
    var cicil = g.bayar > 0;
    return '<div class="hs-bon-card" onclick="hsOpenBonGrup(' + (g.id === null || g.id === undefined ? 'null' : g.id) + ')">' +
      '<div class="hs-donut" style="--pct:' + pct + ';--donut-color:' + (cicil ? 'var(--warn)' : 'var(--danger)') + '"><span>' + pct + '%</span></div>' +
      '<div class="hs-bon-main">' +
        '<div class="hs-bon-top"><div class="hs-bon-nama-wrap"><div class="hs-bon-nama">' + _hsEsc(sup ? sup.nama : '—') + '</div></div><div class="hs-bon-badge ' + (cicil ? 'hs-badge-cicil' : 'hs-badge-belum') + '">' + g.n + ' bon</div></div>' +
        '<div class="hs-bon-sub">Terakhir ' + _hsFmtTgl(g.terbaru) + ' · Total ' + fmtRpFull(g.total) + (g.poBelum ? ' · ' + g.poBelum + ' PO belum diterima' : '') + '</div>' +
        '<div class="hs-bon-sisa">Sisa ' + fmtRpFull(g.sisa) + '</div>' +
      '</div>' +
    '</div>';
  }).join('');

  // Long-press/right-click edit sengaja DIMATIIN (2 Sep 2026, permintaan
  // user) — dulu klik singkat = rincian, long-press/klik-kanan = Edit Bon,
  // dianggap bikin bingung ada 2 dialog beda buat 1 card. Sekarang SEMUA
  // interaksi klik ke card = langsung ke rincian (hsOpenDetailBon). Akses
  // Edit dipindah ke tombol pensil PERMANEN di header sheet rincian
  // (#hs-detail-edit-btn) — awalnya sempet cuma ditaro di banner PO (jadi
  // CUMA nongol buat bon is_po true), ternyata itu bikin bon dropship/non-PO
  // JADI GAK BISA DIEDIT SAMA SEKALI (gak ada long-press lagi, gak ada
  // banner). Ketauan dari laporan user 6 Sep 2026 (list Bon di-klik gak ada
  // tombol edit/pensil buat SEMUA jenis bon). Sekarang tombol edit di
  // header berlaku buat SEMUA bon, PO maupun dropship, gak ada pengecualian
  // lagi.
}

// ─── MASTER BARANG LIST (tabel spreadsheet) ────────────────────
function hsRenderMasterList() {
  var el = document.getElementById('hs-master-list');
  if (!el) return;

  hsRenderMasterSwitcher();

  var list = _hsBarangMaster.filter(function(b) {
    return _hsFilterSupplier === null || b.supplier_id === _hsFilterSupplier;
  });

  // Master Barang di HP cuma buat LIAT — semua tambah/edit/hapus dihandle
  // di versi laptop, jadi tap-to-edit & long-press-edit dimatiin di sini.
  // Kolom yg dirender juga BEDA (bukan disembunyiin CSS): di HP thead+tbody
  // emang cuma dibikin 3 <td> (SKU Induk, Variant, HPP/Lusin) biar lebar
  // kebagi natural tanpa geser — di laptop tetep full 6 kolom.
  var isMobile = window.innerWidth <= 900;
  var theadRow = document.getElementById('hs-master-thead-row');
  if (theadRow) {
    theadRow.innerHTML = isMobile
      ? '<th>No</th><th>SKU Induk</th><th>Variant</th><th class="hs-table-num">HPP/Lusin</th>'
      : '<th>No</th><th>SKU Induk</th><th>Variant</th><th>SKU Supplier</th><th>SKU Variasi Supplier</th><th>Supplier</th><th class="hs-table-num">HPP/Lusin</th><th class="hs-table-num">HPP P.O/Lusin</th>';
  }

  if (!list.length) {
    var colspan = isMobile ? 4 : 8;
    el.innerHTML = '<tr><td colspan="' + colspan + '" class="hs-empty">Belum ada Master Barang' + (_hsFilterSupplier?' buat supplier ini':'') + '. Tap "+ Tambah Barang" buat mulai.</td></tr>';
    return;
  }

  el.innerHTML = list.map(function(b, i) {
    var supplier = _hsSupplierList.find(function(s){ return s.id===b.supplier_id; });
    var rowAttr = isMobile ? '' : ' onclick="hsOpenEditBarang(' + b.id + ')"';
    if (isMobile) {
      return '<tr data-id="' + b.id + '">' +
        '<td style="text-align:center">' + (i+1) + '</td>' +
        '<td>' + _hsEsc(b.katalog_produk) + '</td>' +
        '<td>' + _hsEsc(b.varian_warna || '—') + '</td>' +
        '<td class="hs-table-num">' + fmtRpFull(b.harga_per_lusin) + '</td>' +
      '</tr>';
    }
    return '<tr data-id="' + b.id + '"' + rowAttr + '>' +
      '<td>' + (i+1) + '</td>' +
      '<td>' + _hsEsc(b.katalog_produk) + '</td>' +
      '<td>' + _hsEsc(b.varian_warna || '—') + '</td>' +
      '<td>' + _hsEsc(b.nama_supplier || '—') + '</td>' +
      '<td>' + _hsEsc(b.sku_variasi_supplier || '—') + '</td>' +
      '<td>' + _hsEsc(supplier ? supplier.nama : '—') + '</td>' +
      '<td class="hs-table-num">' + fmtRpFull(b.harga_per_lusin) + '</td>' +
      '<td class="hs-table-num">' + (b.harga_po_per_lusin ? fmtRpFull(b.harga_po_per_lusin) : '—') + '</td>' +
    '</tr>';
  }).join('');

  if (!isMobile) {
    _hsInitLongPress('hs-master-list', function(id) { hsOpenEditBarang(parseInt(id,10)); });
  }
}

// 15 Sep 2026: fungsi CRUD Kelola Supplier (hsRenderSupplierMasterList,
// hsSupmJenisToggle, hsOpenTambahSupplierMaster, hsOpenEditSupplierMaster,
// hsSimpanSupplierMaster, hsHapusSupplierMaster) DIHAPUS dari sini — pindah
// ke Channel > Supplier & ROP (channel-master.js), semua nulis/baca ke tabel
// hutang_supplier yang sama. _hsSupplierList di bawah masih dipakai read-only
// buat picker supplier di Bon/Master Barang/Re-Stock.

// ─── OVERVIEW ───────────────────────────────────────────────
function hsRenderOverview() {
  var el = document.getElementById('hs-overview-content');
  if (!el) return;

  var belumLunas = _hsBonList.filter(function(b){ return b.status !== 'lunas'; });
  var totalUtangAktif = belumLunas.reduce(function(s,b){ return s + _hsSisaBon(b).sisa; }, 0);

  var now = new Date();
  var ymBulanIni = now.getFullYear() + '-' + String(now.getMonth()+1).padStart(2,'0');
  var dibayarBulanIni = _hsPembayaranAll
    .filter(function(p){ return p.tanggal && p.tanggal.slice(0,7) === ymBulanIni; })
    .reduce(function(s,p){ return s + (p.nominal||0); }, 0);

  var totalDibayarAllTime = _hsPembayaranAll.reduce(function(s,p){ return s + (p.nominal||0); }, 0);
  var totalNilaiSemuaBon  = _hsBonList.reduce(function(s,b){ return s + (b.total||0); }, 0);
  var pctLunasKeseluruhan = totalNilaiSemuaBon > 0 ? Math.round((totalDibayarAllTime/totalNilaiSemuaBon)*100) : 0;
  pctLunasKeseluruhan = Math.max(0, Math.min(100, pctLunasKeseluruhan));

  if (!_hsBonList.length) {
    el.innerHTML = '<div class="hs-empty">Belum ada data bon. Overview bakal keisi otomatis begitu ada Bon pertama.</div>';
    return;
  }

  // ── Minicards ──
  var html = '<div class="hs-ov-grid">' +
    '<div class="hs-ov-card">' +
      '<div class="hs-ov-donut" style="--pct:' + pctLunasKeseluruhan + ';--donut-color:var(--danger)"><span>' + pctLunasKeseluruhan + '%</span></div>' +
      '<div class="hs-ov-card-txt"><div class="hs-ov-card-label">Total Utang Aktif</div>' +
        '<div class="hs-ov-card-value hs-ov-danger">' + fmtRpFull(totalUtangAktif) + '</div></div>' +
    '</div>' +
    '<div class="hs-ov-card">' +
      '<div class="hs-ov-donut" style="--pct:100;--donut-color:var(--warn)"><span>' + belumLunas.length + '</span></div>' +
      '<div class="hs-ov-card-txt"><div class="hs-ov-card-label">Bon Belum Lunas</div>' +
        '<div class="hs-ov-card-value">' + belumLunas.length + ' bon</div></div>' +
    '</div>' +
    '<div class="hs-ov-card">' +
      '<div class="hs-ov-donut" style="--pct:100;--donut-color:var(--ok)"><span><i class="ti ti-cash" style="font-size:16px"></i></span></div>' +
      '<div class="hs-ov-card-txt"><div class="hs-ov-card-label">Dibayar Bulan Ini</div>' +
        '<div class="hs-ov-card-value hs-ov-ok">' + fmtRpFull(dibayarBulanIni) + '</div></div>' +
    '</div>' +
    '<div class="hs-ov-card">' +
      '<div class="hs-ov-donut" style="--pct:100;--donut-color:var(--info)"><span>' + _hsSupplierList.length + '</span></div>' +
      '<div class="hs-ov-card-txt"><div class="hs-ov-card-label">Supplier Aktif</div>' +
        '<div class="hs-ov-card-value">' + _hsSupplierList.length + ' supplier</div></div>' +
    '</div>' +
  '</div>';

  // ── Ranking utang terbesar per supplier ──
  var totalsSup = {};
  belumLunas.forEach(function(b) {
    totalsSup[b.supplier_id] = (totalsSup[b.supplier_id] || 0) + _hsSisaBon(b).sisa;
  });
  var ranked = Object.keys(totalsSup).map(function(sid) {
    var supplier = _hsSupplierList.find(function(s){ return String(s.id)===String(sid); });
    return { nama: supplier ? supplier.nama : '—', sisa: totalsSup[sid] };
  }).sort(function(a,b){ return b.sisa - a.sisa; }).slice(0, 5);
  var maxSisa = ranked.length ? ranked[0].sisa : 0;

  // ── Bon paling lama belum lunas (aging) — dihitung duluan (bukan di
  // tempat lama di bawah) biar length-nya kepake buat nentuin garis tebal ──
  var aging = belumLunas.slice().sort(function(a,b){ return new Date(a.tanggal) - new Date(b.tanggal); }).slice(0, 5);

  // Garis tebal cuma nongol kalau ADA section data di bawahnya (ranking dan/
  // atau aging) — kalau semua bon udah lunas (dua-duanya kosong), skip biar
  // gak ada garis nganggur tanpa isi di bawahnya.
  if (ranked.length || aging.length) {
    html += '<div class="hs-divider"></div>';
  }

  if (ranked.length) {
    html += '<div class="hs-ov-section-title">Utang Terbesar per Supplier</div>' +
      '<div class="hs-ov-list-wrap" style="background:var(--cream2);border:1px solid var(--ink4);border-radius:8px;padding:6px 14px;margin-bottom:18px">' +
      ranked.map(function(r) {
        var pct = maxSisa > 0 ? Math.round((r.sisa/maxSisa)*100) : 0;
        return '<div class="hs-ov-rank-row">' +
          '<div class="hs-ov-rank-nama">' + _hsEsc(r.nama) + '</div>' +
          '<div class="hs-ov-rank-bar-wrap"><div class="hs-ov-rank-bar" style="width:' + pct + '%"></div></div>' +
          '<div class="hs-ov-rank-val">' + fmtRpFull(r.sisa) + '</div>' +
        '</div>';
      }).join('') + '</div>';
  }

  if (aging.length) {
    html += '<div class="hs-ov-section-title">Bon Paling Lama Belum Lunas</div>' +
      '<div class="hs-ov-list-wrap" style="background:var(--cream2);border:1px solid var(--ink4);border-radius:8px;padding:6px 14px">' +
      aging.map(function(b) {
        var supplier = _hsSupplierList.find(function(s){ return s.id===b.supplier_id; });
        var hari = Math.floor((now - new Date(b.tanggal + 'T00:00:00')) / 86400000);
        var hariCls = hari >= 30 ? 'hs-ov-aging-merah' : (hari >= 14 ? 'hs-ov-aging-kuning' : '');
        return '<div class="hs-ov-aging-row" data-id="' + b.id + '">' +
          '<div class="hs-ov-aging-left"><span class="hs-ov-aging-nama">' + _hsEsc(supplier?supplier.nama:'—') + '</span> · ' + _hsFmtTgl(b.tanggal) + '</div>' +
          '<div class="hs-ov-aging-hari ' + hariCls + '">' + hari + ' hari</div>' +
        '</div>';
      }).join('') + '</div>';
  }

  el.innerHTML = html;
}

// ─── RIWAYAT BAYAR (jurnal pembayaran, lintas semua bon) ──────
function hsRenderPembayaranList() {
  var el = document.getElementById('hs-pembayaran-list');
  if (!el) return;

  var list = _hsPembayaranAll.filter(function(p) {
    if (_hsFilterSupplier === null) return true;
    var bon = _hsBonList.find(function(b){ return b.id===p.bon_id; });
    return bon && bon.supplier_id === _hsFilterSupplier;
  }).slice().sort(function(a,b){ return new Date(b.tanggal) - new Date(a.tanggal); });

  if (!list.length) {
    el.innerHTML = '<div class="hs-empty">Belum ada riwayat pembayaran' + (_hsFilterSupplier?' dari supplier ini':'') + '.</div>';
    return;
  }

  el.innerHTML = list.map(function(p) {
    var bon = _hsBonList.find(function(b){ return b.id===p.bon_id; });
    var supplier = bon ? _hsSupplierList.find(function(s){ return s.id===bon.supplier_id; }) : null;
    var akun = _hsAkunKas.find(function(a){ return a.id===p.kas_akun_id; });
    return '<div class="hs-pay-row-card" onclick="' + (bon ? 'hsOpenDetailBon(' + bon.id + ')' : '') + '" style="' + (bon?'cursor:pointer':'') + '">' +
      '<div class="hs-pay-row-icon"><i class="ti ti-cash"></i></div>' +
      '<div class="hs-pay-row-main">' +
        '<div class="hs-pay-row-sup">' + _hsEsc(supplier ? supplier.nama : '—') + (bon && bon.no_nota ? ' · ' + _hsEsc(bon.no_nota) : '') + '</div>' +
        '<div class="hs-pay-row-sub">' + _hsFmtTgl(p.tanggal) + (akun ? ' · ' + _hsEsc(akun.nama) : '') + (p.catatan ? ' · ' + _hsEsc(p.catatan) : '') + '</div>' +
      '</div>' +
      '<div class="hs-pay-row-nom">' + fmtRpFull(p.nominal) + '</div>' +
    '</div>';
  }).join('');
}

// ─── LONG PRESS (copy independen, bukan reuse dari gadag.js) ──
function _hsInitLongPress(containerId, onLongPress) {
  var container = document.getElementById(containerId);
  if (!container || container._hsLongPressInited) return;
  container._hsLongPressInited = true;
  var HOLD_MS = 500, MOVE_LIMIT = 10;
  var _timer = null, _startX = 0, _startY = 0, _card = null;

  function cancel() { if (_timer) { clearTimeout(_timer); _timer = null; } _card = null; }

  container.addEventListener('touchstart', function(e) {
    var card = e.target.closest('[data-id]');
    if (!card) return;
    _card = card;
    _startX = e.touches[0].clientX;
    _startY = e.touches[0].clientY;
    _timer = setTimeout(function() {
      if (navigator.vibrate) navigator.vibrate(15);
      var c = _card; cancel();
      onLongPress(c.getAttribute('data-id'), c);
    }, HOLD_MS);
  }, { passive: true });

  container.addEventListener('touchmove', function(e) {
    if (!_timer) return;
    var dx = Math.abs(e.touches[0].clientX - _startX);
    var dy = Math.abs(e.touches[0].clientY - _startY);
    if (dx > MOVE_LIMIT || dy > MOVE_LIMIT) cancel();
  }, { passive: true });

  container.addEventListener('touchend', cancel, { passive: true });
  container.addEventListener('touchcancel', cancel, { passive: true });

  container.addEventListener('mousedown', function(e) {
    var card = e.target.closest('[data-id]');
    if (!card) return;
    _card = card;
    _timer = setTimeout(function() {
      var c = _card; cancel();
      onLongPress(c.getAttribute('data-id'), c);
    }, HOLD_MS);
  });
  container.addEventListener('mouseup', cancel);
  container.addEventListener('mouseleave', cancel);
}

// ─── SHEET HELPERS ────────────────────────────────────────────
function hsOpenSheet(id) {
  var ov = document.getElementById(id);
  if (!ov) return;
  ov.classList.add('open');
  requestAnimationFrame(function() { ov.classList.add('hs-sheet-in'); });
}
function hsCloseSheet(id) {
  var ov = document.getElementById(id);
  if (!ov) return;
  ov.classList.remove('hs-sheet-in');
  setTimeout(function() { ov.classList.remove('open'); }, 280);
}

// ─── HELPER: populate select supplier (dipakai form Bon & form Barang) ──
function _hsPopulateSupplierSelect(selectId) {
  var sel = document.getElementById(selectId);
  if (!sel) return;
  var html = _hsSupplierList.map(function(s) {
    return '<option value="' + s.id + '">' + _hsEsc(s.nama) + '</option>';
  }).join('');
  html += '<option value="__baru__">+ Supplier baru...</option>';
  sel.innerHTML = html;
}

// ─── PICKER TERPUSAT: PILIH SUPPLIER ───────────────────────────
// Nge-drive select asli (hidden) yang tetep dipakai sama _hsResolveSupplierId
// dkk — picker ini cuma UI pengganti native <select> biar posisinya SELALU
// di tengah layar & ga kepotong, dipanggil dari trigger div (.hs-picker-trigger).
var _hsSupPickerCtx = null; // { selectId, triggerLabelId }

// ─── "Sering & Terakhir Digunakan" buat picker Hutang Barang (riwayat: zHistTop/zHistPush di app.js).
// Cuma pas search kosong; item yg sama tetep muncul lagi di list lengkap di bawahnya. [24 Sep 2026]
// Isi 1 baris picker: label kiri + (opsional) teks kanan berwarna, mis. saldo akun.
function _hsFillPickerItem(it, label, right) {
  if (!right) { it.textContent = label; return; }
  it.style.display = 'flex'; it.style.justifyContent = 'space-between'; it.style.alignItems = 'center'; it.style.gap = '12px';
  var l = document.createElement('span'); l.textContent = label;
  var r = document.createElement('span');
  r.textContent = right.text; r.style.color = right.color; r.style.fontWeight = '700'; r.style.fontSize = '13px'; r.style.whiteSpace = 'nowrap';
  it.appendChild(l); it.appendChild(r);
}

// Saldo akun Kas/Bank untuk picker "Bayar dari": hijau = ada uang, merah = minus, abu = kosong.
function _hsAkunSaldoRight(a) {
  var v = _hsAkunSaldo[a.id] || 0;
  return { text: (v < 0 ? '(' : '') + fmtRpFull(Math.abs(v)) + (v < 0 ? ')' : ''), color: v > 0 ? 'var(--ok)' : (v < 0 ? 'var(--danger)' : 'var(--ink3)') };
}

function _hsAppendHistSection(listEl, q, key, items, idOf, labelOf, onPick, currentVal, rightOf) {
  if (q) return;
  var byId = {};
  items.forEach(function(x) { byId[String(idOf(x))] = x; });
  var top = zHistTop(key, 5).filter(function(id) { return byId[id]; });
  if (!top.length) return;
  var hd = document.createElement('div');
  hd.className = 'hs-picker-group';
  hd.innerHTML = '<i class="ti ti-clock" style="font-size:11px"></i> Sering & Terakhir Digunakan';
  listEl.appendChild(hd);
  top.forEach(function(id) {
    var x = byId[id];
    var it = document.createElement('div');
    it.className = 'hs-picker-item' + (String(id) === String(currentVal) ? ' active' : '');
    _hsFillPickerItem(it, labelOf(x), rightOf ? rightOf(x) : null);
    it.onclick = function() { onPick(x); };
    listEl.appendChild(it);
  });
  var hd2 = document.createElement('div');
  hd2.className = 'hs-picker-group';
  hd2.textContent = 'Semua';
  listEl.appendChild(hd2);
}

function hsSupPickerOpen(selectId, triggerLabelId) {
  var sel = document.getElementById(selectId);
  if (!sel) return;
  _hsSupPickerCtx = { selectId: selectId, triggerLabelId: triggerLabelId };
  var searchEl = document.getElementById('hs-sup-picker-search');
  if (searchEl) searchEl.value = '';
  _hsSupPickerRender('', sel.value);
  var overlay = document.getElementById('hs-sup-picker-overlay');
  if (overlay) overlay.classList.add('open');
  setTimeout(function() { if (searchEl) searchEl.focus({ preventScroll: true }); }, 60);
}

function hsSupPickerClose() {
  var overlay = document.getElementById('hs-sup-picker-overlay');
  if (overlay) overlay.classList.remove('open');
  _hsSupPickerCtx = null;
}

function hsSupPickerFilter(q) {
  var sel = _hsSupPickerCtx ? document.getElementById(_hsSupPickerCtx.selectId) : null;
  _hsSupPickerRender(q, sel ? sel.value : '');
}

function _hsSupPickerRender(q, currentVal) {
  var listEl = document.getElementById('hs-sup-picker-list');
  if (!listEl) return;
  q = (q || '').toLowerCase().trim();
  var items = _hsSupplierList.filter(function(s) {
    return !q || s.nama.toLowerCase().indexOf(q) !== -1;
  });
  listEl.innerHTML = '';
  if (q && items.length === 0) {
    var empty = document.createElement('div');
    empty.className = 'hs-picker-empty';
    empty.textContent = 'Tidak ada supplier yang cocok';
    listEl.appendChild(empty);
  }
  _hsAppendHistSection(listEl, q, 'hs_supplier', _hsSupplierList,
    function(s) { return s.id; }, function(s) { return s.nama; },
    function(s) { hsSupPickerSelect(String(s.id), s.nama); }, currentVal);
  items.forEach(function(s) {
    var it = document.createElement('div');
    it.className = 'hs-picker-item' + (String(s.id) === String(currentVal) ? ' active' : '');
    it.textContent = s.nama;
    it.onclick = function() { hsSupPickerSelect(String(s.id), s.nama); };
    listEl.appendChild(it);
  });
  var itBaru = document.createElement('div');
  itBaru.className = 'hs-picker-item hs-picker-item-new';
  itBaru.innerHTML = '<i class="ti ti-plus"></i> Supplier baru...';
  itBaru.onclick = function() { hsSupPickerSelect('__baru__', '+ Supplier baru...'); };
  listEl.appendChild(itBaru);
}

function hsSupPickerSelect(val, label) {
  if (!_hsSupPickerCtx) return;
  if (val && val !== '__baru__') zHistPush('hs_supplier', val); // riwayat sering/terakhir dipakai
  var sel = document.getElementById(_hsSupPickerCtx.selectId);
  if (sel) {
    sel.value = val;
    if (typeof sel.onchange === 'function') sel.onchange();
  }
  var lblEl = document.getElementById(_hsSupPickerCtx.triggerLabelId);
  if (lblEl) {
    lblEl.textContent = label;
    lblEl.style.color = val ? 'var(--ink)' : 'var(--ink3)';
  }
  hsSupPickerClose();
}

// ─── PICKER BOTTOM SHEET: PILIH SUPPLIER (khusus Tambah/Edit Bon) ──
// Nge-drive select asli #hs-bon-supplier-select yg sekarang disembunyiin
// (display:none) — trigger button di form manggil hsBonSupPickerOpen(),
// picker ini naik dari bawah (pola BRImo) numpuk di atas sheet hs-sheet-bon.
function hsBonSupPickerOpen() {
  var sel = document.getElementById('hs-bon-supplier-select');
  if (!sel) return;
  var searchEl = document.getElementById('hs-bon-sup-picker-search');
  if (searchEl) searchEl.value = '';
  _hsBonSupPickerRender('', sel.value);
  hsOpenSheet('hs-bon-sup-picker-overlay');
  setTimeout(function() { if (searchEl) searchEl.focus({ preventScroll: true }); }, 260);
}

function hsBonSupPickerClose() {
  hsCloseSheet('hs-bon-sup-picker-overlay');
}

function hsBonSupPickerFilter(q) {
  var sel = document.getElementById('hs-bon-supplier-select');
  _hsBonSupPickerRender(q, sel ? sel.value : '');
}

function _hsBonSupPickerRender(q, currentVal) {
  var listEl = document.getElementById('hs-bon-sup-picker-list');
  if (!listEl) return;
  q = (q || '').toLowerCase().trim();
  var items = _hsSupplierList.filter(function(s) {
    return !q || s.nama.toLowerCase().indexOf(q) !== -1;
  });
  listEl.innerHTML = '';
  if (q && items.length === 0) {
    var empty = document.createElement('div');
    empty.className = 'hs-picker-empty';
    empty.textContent = 'Tidak ada supplier yang cocok';
    listEl.appendChild(empty);
  }
  _hsAppendHistSection(listEl, q, 'hs_supplier', _hsSupplierList,
    function(s) { return s.id; }, function(s) { return s.nama; },
    function(s) { hsBonSupPickerSelect(String(s.id), s.nama); }, currentVal);
  items.forEach(function(s) {
    var it = document.createElement('div');
    it.className = 'hs-picker-item' + (String(s.id) === String(currentVal) ? ' active' : '');
    it.textContent = s.nama;
    it.onclick = function() { hsBonSupPickerSelect(String(s.id), s.nama); };
    listEl.appendChild(it);
  });
  var itBaru = document.createElement('div');
  itBaru.className = 'hs-picker-item hs-picker-item-new';
  itBaru.innerHTML = '<i class="ti ti-plus"></i> Supplier baru...';
  itBaru.onclick = function() { hsBonSupPickerSelect('__baru__', '+ Supplier baru...'); };
  listEl.appendChild(itBaru);
}

function hsBonSupPickerSelect(val, label) {
  if (val && val !== '__baru__') zHistPush('hs_supplier', val); // riwayat sering/terakhir dipakai
  var sel = document.getElementById('hs-bon-supplier-select');
  if (sel) {
    sel.value = val;
    if (typeof sel.onchange === 'function') sel.onchange();
  }
  var lblEl = document.getElementById('hs-bon-supplier-trigger-label');
  if (lblEl) {
    lblEl.textContent = label;
    lblEl.style.color = val ? 'var(--ink)' : 'var(--ink3)';
  }
  hsBonSupPickerClose();
}

// ─── PICKER BOTTOM SHEET: PILIH AKUN (dipakai form Bayar & Bayar Gabungan) ──
// Sama pola kayak hsBonSupPickerOpen (bottom sheet numpuk di atas sheet lain),
// nge-drive select asli (hidden) yg tetep dibaca hsSimpanBayar/hsSimpanBayarGabungan
// via .value — cuma UI-nya diganti biar konsisten & stabil di Android (gak
// pakai native <select> menu, lihat RULES §5.1 soal Android native select).
// Filter kelompok akun PERSIS sama kayak _hsPopulateAkunSelect yg dulu dipanggil
// di sini (debit = beban/kewajiban, kredit = aset & sub_kelompok KAS & BANK).
var _hsAkunPickerCtx = null; // { selectId, triggerLabelId, posisi }

function _hsAkunPickerFilterFn(posisi) {
  return posisi === 'debit'
    ? function(a) { return a.kelompok === 'beban' || a.kelompok === 'kewajiban'; }
    : function(a) { return akunIsKas(a) && akunAktif(a); };   // rekening yang diarsipkan tidak muncul di pilihan "Bayar dari"
}

function _hsKelompokLabel(k) {
  return { aset: 'Aset', kewajiban: 'Kewajiban', modal: 'Modal', pendapatan: 'Pendapatan', beban: 'Beban' }[k] || k;
}

function hsAkunPickerOpen(selectId, triggerLabelId, posisi) {
  var sel = document.getElementById(selectId);
  if (!sel) return;
  _hsAkunPickerCtx = { selectId: selectId, triggerLabelId: triggerLabelId, posisi: posisi };
  var titleEl = document.getElementById('hs-akun-picker-title');
  if (titleEl) titleEl.textContent = posisi === 'debit' ? 'Debit (Hutang/Beban)' : 'Bayar dari (Kas/Bank)';
  var searchEl = document.getElementById('hs-akun-picker-search');
  if (searchEl) searchEl.value = '';
  _hsAkunPickerRender('', sel.value);
  hsOpenSheet('hs-akun-picker-overlay');
  setTimeout(function() { if (searchEl) searchEl.focus({ preventScroll: true }); }, 260);
}

function hsAkunPickerClose() {
  hsCloseSheet('hs-akun-picker-overlay');
  _hsAkunPickerCtx = null;
}

function hsAkunPickerFilter(q) {
  var sel = _hsAkunPickerCtx ? document.getElementById(_hsAkunPickerCtx.selectId) : null;
  _hsAkunPickerRender(q, sel ? sel.value : '');
}

function _hsAkunPickerRender(q, currentVal) {
  var listEl = document.getElementById('hs-akun-picker-list');
  if (!listEl || !_hsAkunPickerCtx) return;
  q = (q || '').toLowerCase().trim();
  var filterFn = _hsAkunPickerFilterFn(_hsAkunPickerCtx.posisi);
  var order = ['aset', 'kewajiban', 'modal', 'pendapatan', 'beban'];
  var grouped = {}; order.forEach(function(k) { grouped[k] = []; });
  _hsAkunKas.filter(filterFn).forEach(function(a) {
    var label = (a.kode ? a.kode + ' · ' : '') + a.nama;
    if (q && label.toLowerCase().indexOf(q) === -1) return;
    if (grouped[a.kelompok]) grouped[a.kelompok].push(a);
  });
  var _kasMode = _hsAkunPickerCtx.posisi !== 'debit';   // "Bayar dari (Kas/Bank)": tampilkan saldo, akun yang ada uangnya di atas
  if (_kasMode) grouped.aset.sort(function(a, b) { return ((_hsAkunSaldo[b.id] || 0) - (_hsAkunSaldo[a.id] || 0)) || String(a.kode || '').localeCompare(String(b.kode || '')); });
  var _rightOf = _kasMode ? _hsAkunSaldoRight : null;
  listEl.innerHTML = '';
  var totalCount = 0;
  var _flatAkun = [];
  order.forEach(function(k) { grouped[k].forEach(function(a) { _flatAkun.push(a); }); });
  _hsAppendHistSection(listEl, q, 'hs_akun_' + _hsAkunPickerCtx.posisi, _flatAkun,
    function(a) { return a.id; }, function(a) { return (a.kode ? a.kode + ' · ' : '') + a.nama; },
    function(a) { hsAkunPickerSelect(a.id, (a.kode ? a.kode + ' · ' : '') + a.nama); }, currentVal, _rightOf);
  order.forEach(function(k) {
    if (!grouped[k].length) return;
    totalCount += grouped[k].length;
    var groupEl = document.createElement('div');
    groupEl.className = 'hs-picker-group';
    groupEl.textContent = _hsKelompokLabel(k);
    listEl.appendChild(groupEl);
    grouped[k].forEach(function(a) {
      var label = (a.kode ? a.kode + ' · ' : '') + a.nama;
      var it = document.createElement('div');
      it.className = 'hs-picker-item' + (String(a.id) === String(currentVal) ? ' active' : '');
      _hsFillPickerItem(it, label, _rightOf ? _rightOf(a) : null);
      it.onclick = function() { hsAkunPickerSelect(a.id, label); };
      listEl.appendChild(it);
    });
  });
  if (!totalCount) {
    var empty = document.createElement('div');
    empty.className = 'hs-picker-empty';
    empty.textContent = 'Tidak ada akun yang cocok';
    listEl.appendChild(empty);
  }
}

function hsAkunPickerSelect(id, label) {
  if (!_hsAkunPickerCtx) return;
  zHistPush('hs_akun_' + _hsAkunPickerCtx.posisi, id); // riwayat sering/terakhir dipakai
  var sel = document.getElementById(_hsAkunPickerCtx.selectId);
  if (sel) sel.value = id;
  var lblEl = document.getElementById(_hsAkunPickerCtx.triggerLabelId);
  if (lblEl) { lblEl.textContent = label; lblEl.style.color = 'var(--ink)'; }
  hsAkunPickerClose();
}

// Reset trigger label picker Akun ke placeholder abu-abu — dipanggil tiap
// sheet Bayar/Bayar Gabungan dibuka biar gak numpang label dari bon
// sebelumnya yang beda akunnya.
function _hsResetAkunTrigger(triggerLabelId) {
  var lblEl = document.getElementById(triggerLabelId);
  if (lblEl) { lblEl.textContent = 'Pilih akun...'; lblEl.style.color = 'var(--ink3)'; }
}

// Resolve supplier_id dari pasangan select+input "baru" — insert supplier
// baru ke DB kalau perlu. Dipakai bareng form Bon & form Barang.
async function _hsResolveSupplierId(selectId, baruInputId) {
  var sel     = document.getElementById(selectId).value;
  var namaBaru = document.getElementById(baruInputId).value.trim();
  if (sel !== '__baru__') return sel;
  if (!namaBaru) throw new Error('Isi nama supplier baru!');
  var newSup = await dbInsert('hutang_supplier', { nama: namaBaru.toUpperCase() });
  var id = newSup[0].id;
  _hsSupplierList.push({ id: id, nama: namaBaru.toUpperCase() });
  return id;
}

// ─── TAMBAH / EDIT BON ────────────────────────────────────────
async function hsOnBonSupplierChange() {
  var sel = document.getElementById('hs-bon-supplier-select');
  var baruEl = document.getElementById('hs-bon-supplier-baru');
  baruEl.style.display = sel.value === '__baru__' ? 'block' : 'none';

  var newSupplierId = sel.value === '__baru__' ? null : parseInt(sel.value, 10);
  if (newSupplierId !== _hsCurrentBonSupplierId) {
    var hasFilledRows = _hsItemRows.some(function(r){ return r.barang_id || r.nama_internal || r.nama_supplier; });
    if (hasFilledRows && !(await zConfirm('Ganti supplier bakal reset baris barang yang udah diisi (master barang beda per supplier). Lanjut?', {title: 'Ganti supplier?', ok: 'Ganti & reset'}))) {
      // Batal — balikin pilihan select ke supplier sebelumnya
      sel.value = _hsCurrentBonSupplierId || '__baru__';
      baruEl.style.display = sel.value === '__baru__' ? 'block' : 'none';
      return;
    }
    _hsCurrentBonSupplierId = newSupplierId;
    _hsItemRows = [_hsBlankItemRow()];
    _hsRenderItemRows();
  }
  _hsUpdateBonFormBySupplier();
}
function hsOnBonSupplierBaruInput() {
  // Supplier baru → belum ada id, treat sebagai null (semua baris jadi manual,
  // dan dianggap Dropship dulu — bisa diubah jenisnya belakangan di Kelola Supplier)
  if (_hsCurrentBonSupplierId !== null) {
    _hsCurrentBonSupplierId = null;
    _hsItemRows = [_hsBlankItemRow()];
    _hsRenderItemRows();
  }
  _hsUpdateBonFormBySupplier();
}

// Sesuain judul sheet + label tombol + hint, tergantung jenis supplier yang
// lagi dipilih (Dropship = Bon biasa, Reseller = PO). Dipanggil tiap supplier
// berubah DAN pas sheet baru dibuka (hsOpenTambahBon/hsOpenEditBon).
function _hsUpdateBonFormBySupplier() {
  // Sync label tombol trigger picker (dulu ini otomatis dari native <select>,
  // sekarang select-nya disembunyiin jadi label harus di-set manual tiap kali
  // state supplier berubah — termasuk pas sheet baru dibuka).
  var sel = document.getElementById('hs-bon-supplier-select');
  var trigLbl = document.getElementById('hs-bon-supplier-trigger-label');
  if (sel && trigLbl) {
    if (sel.value === '__baru__') {
      trigLbl.textContent = '+ Supplier baru...';
      trigLbl.style.color = 'var(--info)';
    } else {
      var selSup = _hsSupplierList.find(function(s){ return String(s.id) === String(sel.value); });
      trigLbl.textContent = selSup ? selSup.nama : '— Pilih Supplier —';
      trigLbl.style.color = selSup ? 'var(--ink)' : 'var(--ink3)';
    }
  }

  var supplier = _hsCurrentBonSupplierId
    ? _hsSupplierList.find(function(s){ return s.id === _hsCurrentBonSupplierId; })
    : null;
  var isPureReseller = !!(supplier && supplier.is_reseller && !supplier.is_dropship);
  var isDualMode     = !!(supplier && supplier.is_reseller && supplier.is_dropship);
  var isEdit = !!document.getElementById('hs-bon-id').value;
  var titleEl  = document.getElementById('hs-bon-form-title');
  var btnEl    = document.getElementById('hs-bon-btn-simpan');
  var hintEl   = document.getElementById('hs-bon-jenis-hint');
  var modeWrap = document.getElementById('hs-bon-mode-wrap');

  if (isPureReseller) {
    // Reseller murni, gak ada dropship (H SOLAH-case) — otomatis full-PO, toggle disembunyiin.
    _hsCurrentBonMode = 'po';
    if (modeWrap) modeWrap.style.display = 'none';
    titleEl.textContent = isEdit ? 'Edit PO' : 'Tambah PO';
    if (btnEl) btnEl.textContent = 'Simpan PO';
    if (hintEl) hintEl.innerHTML = '<i class="ti ti-file-invoice"></i> Supplier <b>Reseller</b> — otomatis jadi PO (badge "PO" di tab Bon). Tetap kehitung di Total Utang Aktif dari sekarang, uang muka tinggal dicatet lewat "Bayar Utang" kayak cicilan biasa. Begitu barang beneran sampai, tandai "Barang Diterima" di detail PO-nya.';
  } else if (isDualMode) {
    // Dropship + Reseller dua-duanya dicentang (RH-case) — toggle nongol, harga & hint ikut mode aktif.
    if (modeWrap) modeWrap.style.display = 'block';
    titleEl.textContent = isEdit ? 'Edit Bon' : 'Tambah Bon';
    if (btnEl) btnEl.textContent = _hsCurrentBonMode === 'po' ? 'Simpan PO' : 'Simpan';
    if (hintEl) hintEl.innerHTML = _hsCurrentBonMode === 'po'
      ? '<i class="ti ti-file-invoice"></i> Mode <b>P.O</b> — harga lebih murah, tapi barang belum di tangan. Tandai "Barang Diterima" nanti pas barang dateng.'
      : '<i class="ti ti-truck-delivery"></i> Mode <b>Dropship</b> — harga normal, barang langsung dianggap diterima.';
  } else {
    // Dropship biasa (atau supplier baru/belum keisi) — gak berubah dari sebelumnya.
    _hsCurrentBonMode = 'dropship';
    if (modeWrap) modeWrap.style.display = 'none';
    titleEl.textContent = isEdit ? 'Edit Bon' : 'Tambah Bon';
    if (btnEl) btnEl.textContent = 'Simpan';
    if (hintEl) hintEl.innerHTML = '';
  }
}

// Toggle Dropship/PO di form Bon (cuma nongol buat supplier dual-mode).
// Sama kayak ganti supplier: kalau udah ada baris keisi, konfirmasi dulu
// sebelum reset — soalnya harga per mode beda (dropship vs PO).
async function hsOnBonModeChange() {
  var modeEl = document.querySelector('input[name="hs-bon-mode"]:checked');
  var newMode = modeEl ? modeEl.value : 'dropship';
  if (newMode === _hsCurrentBonMode) return;
  var hasFilledRows = _hsItemRows.some(function(r){ return r.barang_id; });
  if (hasFilledRows && !(await zConfirm('Ganti mode beli bakal reset baris barang yang udah diisi (harga beda per mode). Lanjut?', {title: 'Ganti mode beli?', ok: 'Ganti & reset'}))) {
    var prevEl = document.querySelector('input[name="hs-bon-mode"][value="' + _hsCurrentBonMode + '"]');
    if (prevEl) prevEl.checked = true;
    return;
  }
  _hsCurrentBonMode = newMode;
  _hsItemRows = [_hsBlankItemRow()];
  _hsRenderItemRows();
  _hsUpdateBonFormBySupplier();
}

function _hsBlankItemRow() {
  return { barang_id: null, katalog_produk: '', varian_warna: '', nama_supplier: '', nama_internal: '', qty: 1, harga_per_lusin: 0 };
}

function hsOpenTambahBon() {
  _hsPoBonSkus = null;
  document.getElementById('hs-bon-form-title').textContent = 'Tambah Bon';
  document.getElementById('hs-bon-id').value = '';
  document.getElementById('hs-bon-btn-hapus').style.display = 'none';
  _hsPopulateSupplierSelect('hs-bon-supplier-select');
  var presetSup = (_hsFilterSupplier !== null)
    ? _hsSupplierList.find(function(s){ return s.id === _hsFilterSupplier; })
    : _hsSupplierList[0];
  document.getElementById('hs-bon-supplier-select').value = presetSup ? presetSup.id : '__baru__';
  document.getElementById('hs-bon-supplier-baru').value = '';
  document.getElementById('hs-bon-supplier-baru').style.display = presetSup ? 'none' : 'block';
  _hsCurrentBonSupplierId = presetSup ? presetSup.id : null;
  _hsCurrentBonMode = 'dropship';
  var modeDropshipEl = document.querySelector('input[name="hs-bon-mode"][value="dropship"]');
  if (modeDropshipEl) modeDropshipEl.checked = true;
  document.getElementById('hs-bon-tanggal').value = tglLokal();
  document.getElementById('hs-bon-no-nota').value = '';
  _hsItemRows = [_hsBlankItemRow()];
  _hsRenderItemRows();
  _hsUpdateBonFormBySupplier();
  hsOpenSheet('hs-sheet-bon');
}

async function hsOpenEditBon(bonId) {
  var b = _hsBonList.find(function(x){ return x.id===bonId; });
  if (!b) return;
  // Root cause "harus klik X dulu baru Edit Bon keliatan" (7 Sep 2026):
  // hs-sheet-detail & hs-sheet-bon sama-sama .hs-sheet-overlay (z-index 820
  // SAMA), dan hs-sheet-detail posisinya belakangan di DOM markup → kalau
  // z-index sama, elemen yang belakangan di DOM yang menang tampil di atas.
  // Dulu fungsi ini cuma manggil hsOpenSheet('hs-sheet-bon') TANPA nutup
  // hs-sheet-detail dulu — Edit Bon-nya udah kebuka betulan, tapi ketutup
  // fisik sama Detail yang masih .open di atasnya, jadi user ngerasa "gak
  // ada perubahan" sampe dia klik X buat nutup Detail (baru Edit Bon yang
  // udah nunggu di belakang jadi keliatan). Fix: tutup Detail INSTAN dulu
  // (tanpa animasi slide-out — toh langsung ketimpa sheet lain, animasiin
  // dua sheet numpuk cuma bikin transisi keliatan "loncat") tepat sebelum
  // Edit Bon dibuka & animasi slide-in normal.
  var detailOv = document.getElementById('hs-sheet-detail');
  if (detailOv) { detailOv.classList.remove('hs-sheet-in'); detailOv.classList.remove('open'); }

  document.getElementById('hs-bon-form-title').textContent = 'Edit Bon';
  document.getElementById('hs-bon-id').value = b.id;
  document.getElementById('hs-bon-btn-hapus').style.display = 'inline-flex';
  _hsPopulateSupplierSelect('hs-bon-supplier-select');
  document.getElementById('hs-bon-supplier-select').value = b.supplier_id;
  document.getElementById('hs-bon-supplier-baru').style.display = 'none';
  document.getElementById('hs-bon-supplier-baru').value = '';
  _hsCurrentBonSupplierId = b.supplier_id;
  _hsCurrentBonMode = b.mode_beli === 'po' ? 'po' : 'dropship';
  var modeEl = document.querySelector('input[name="hs-bon-mode"][value="' + _hsCurrentBonMode + '"]');
  if (modeEl) modeEl.checked = true;
  document.getElementById('hs-bon-tanggal').value = b.tanggal;
  document.getElementById('hs-bon-no-nota').value = b.no_nota || '';

  try {
    var items = await dbGet('hutang_bon_item', '&bon_id=eq.' + b.id + '&order=id.asc');
    _hsItemRows = (items && items.length) ? items.map(function(it) {
      var master = it.barang_id ? _hsBarangMaster.find(function(m){ return m.id===it.barang_id; }) : null;
      // Qty lama kemungkinan disimpen dalam satuan lusin (data sebelum redesign) —
      // konversi ke pcs biar konsisten sama form baru yg qty-nya selalu pcs.
      var qtyPcs = it.satuan === 'lusin' ? (it.qty || 0) * 12 : (it.qty || 1);
      return {
        barang_id: master ? it.barang_id : null,
        katalog_produk: it.nama_internal || '',
        varian_warna: it.varian_warna || '',
        nama_supplier: it.nama_supplier || '',
        nama_internal: it.nama_internal || '',
        qty: qtyPcs,
        harga_per_lusin: it.harga_satuan || 0,
      };
    }) : [_hsBlankItemRow()];
  } catch(e) {
    _hsItemRows = [_hsBlankItemRow()];
  }
  _hsRenderItemRows();
  _hsUpdateBonFormBySupplier();
  hsOpenSheet('hs-sheet-bon');
}

function hsAddItemRow() {
  _hsItemRows.push(_hsBlankItemRow());
  _hsRenderItemRows();
}

function hsRemoveItemRow(idx) {
  if (_hsItemRows.length <= 1) return;
  _hsItemRows.splice(idx, 1);
  _hsRenderItemRows();
}

// Qty selalu dalam PCS. Harga master disimpen per-lusin, jadi harga/pcs =
// harga_per_lusin/12 (1 lusin = 12 pcs) — dihitung otomatis, gak bisa diketik.
function _hsHargaPerPcs(row) { return (row.harga_per_lusin || 0) / 12; }
function _hsRowSubtotal(row) { return (row.qty || 0) * _hsHargaPerPcs(row); }

function _hsRenderItemRows() {
  var wrap = document.getElementById('hs-item-rows');
  if (!wrap) return;

  var masterOptions = _hsBarangMaster.filter(function(m) {
    if (String(m.supplier_id) !== String(_hsCurrentBonSupplierId)) return false;
    if (_hsCurrentBonMode === 'po' && !m.harga_po_per_lusin) return false;
    return true;
  });
  var emptyHint = document.getElementById('hs-item-empty-hint');
  if (emptyHint) emptyHint.style.display = (_hsCurrentBonSupplierId && !masterOptions.length) ? 'block' : 'none';

  wrap.innerHTML = _hsItemRows.map(function(row, idx) {
    var label = row.barang_id
      ? (row.katalog_produk + (row.varian_warna ? ' — ' + row.varian_warna : ''))
      : '';
    var triggerLabel = label || '— pilih barang —';

    return '<div class="hs-item-row">' +
      '<div class="hs-picker-trigger" onclick="hsBrgPickerOpen(' + idx + ')"><span>' + _hsEsc(triggerLabel) + '</span><i class="ti ti-chevron-down"></i></div>' +
      '<input type="number" class="hs-item-qty" min="0" step="1" value="' + (row.qty||'') + '" id="hs-item-qty-' + idx + '" oninput="_hsItemRowUpdate(' + idx + ')">' +
      '<button class="hs-item-remove" onclick="hsRemoveItemRow(' + idx + ')"><i class="ti ti-trash"></i></button>' +
    '</div>';
  }).join('');

  _hsUpdateTotalDisplay();
}

// ─── PICKER TERPUSAT: PILIH BARANG (baris item Tambah Bon) ─────
// Selalu dari Master Barang milik supplier yg lagi dipilih di bon — gak ada
// jalur "manual" lagi, biar gak ada barang siluman yg gak ke-tracking stok/harganya.
var _hsBrgPickerCtx = null; // { idx }

function hsBrgPickerOpen(idx) {
  _hsBrgPickerCtx = { idx: idx };
  var searchEl = document.getElementById('hs-brg-picker-search');
  if (searchEl) searchEl.value = '';
  _hsBrgPickerRender('');
  var overlay = document.getElementById('hs-brg-picker-overlay');
  if (overlay) overlay.classList.add('open');
  setTimeout(function() { if (searchEl) searchEl.focus({ preventScroll: true }); }, 60);
}

function hsBrgPickerClose() {
  var overlay = document.getElementById('hs-brg-picker-overlay');
  if (overlay) overlay.classList.remove('open');
  _hsBrgPickerCtx = null;
}

function hsBrgPickerFilter(q) {
  _hsBrgPickerRender(q);
}

function _hsBrgPickerRender(q) {
  var listEl = document.getElementById('hs-brg-picker-list');
  if (!listEl) return;
  q = (q || '').toLowerCase().trim();
  var row = _hsBrgPickerCtx ? _hsItemRows[_hsBrgPickerCtx.idx] : null;
  // CATATAN 5 Sep 2026: sempat dicoba tetep nampilin item PO-mode yang
  // Harga PO-nya belum diisi (ditandai warning), tapi kebanyakan tag warning
  // numpuk bikin list berantakan/jelek kalau banyak varian belum keisi
  // sekaligus. Balik ke filter ketat: item PO-mode tanpa Harga PO gak
  // muncul di sini. Isi Harga PO-nya lewat Master Barang.
  var masterOptions = _hsBarangMaster.filter(function(m) {
    if (String(m.supplier_id) !== String(_hsCurrentBonSupplierId)) return false;
    if (_hsCurrentBonMode === 'po' && !m.harga_po_per_lusin) return false;
    return true;
  });
  var items = masterOptions.filter(function(m) {
    var label = (m.katalog_produk + ' ' + (m.varian_warna||'') + ' ' + (m.nama_supplier||'')).toLowerCase();
    return !q || label.indexOf(q) !== -1;
  });
  listEl.innerHTML = '';
  if (!items.length) {
    var empty = document.createElement('div');
    empty.className = 'hs-picker-empty';
    empty.textContent = q ? 'Tidak ada barang yang cocok' : (_hsCurrentBonMode === 'po' ? 'Belum ada barang dengan Harga PO untuk supplier ini' : 'Belum ada Master Barang untuk supplier ini');
    listEl.appendChild(empty);
    return;
  }
  function _rowEl(m) {
    var it = document.createElement('div');
    it.className = 'hs-picker-item' + (row && String(row.barang_id) === String(m.id) ? ' active' : '');
    it.textContent = m.katalog_produk + (m.varian_warna ? ' — ' + m.varian_warna : '');
    it.onclick = function() { hsBrgPickerSelect(m.id); };
    return it;
  }
  // "Sering & Terakhir Digunakan" — cuma pas search kosong (zHistTop di app.js). [27 Sep 2026]
  if (!q) {
    var byId = {};
    items.forEach(function(m) { byId[String(m.id)] = m; });
    var top = zHistTop('hs_barang', 5).map(function(id) { return byId[id]; }).filter(Boolean);
    if (top.length) {
      var hd = document.createElement('div');
      hd.className = 'hs-picker-group';
      hd.innerHTML = '<i class="ti ti-clock" style="font-size:11px"></i> Sering & Terakhir Digunakan';
      listEl.appendChild(hd);
      top.forEach(function(m) { listEl.appendChild(_rowEl(m)); });
      var hd2 = document.createElement('div');
      hd2.className = 'hs-picker-group';
      hd2.textContent = 'Semua';
      listEl.appendChild(hd2);
    }
  }
  items.forEach(function(m) { listEl.appendChild(_rowEl(m)); });
}

function hsBrgPickerSelect(id) {
  if (!_hsBrgPickerCtx) return;
  zHistPush('hs_barang', id); // riwayat sering/terakhir dipakai
  var row = _hsItemRows[_hsBrgPickerCtx.idx];
  var m = _hsBarangMaster.find(function(x){ return x.id === id; });
  if (row && m) {
    row.barang_id = m.id;
    row.katalog_produk = m.katalog_produk;
    row.varian_warna   = m.varian_warna || '';
    row.nama_supplier  = m.nama_supplier || '';
    row.nama_internal  = m.katalog_produk;
    row.harga_per_lusin = (_hsCurrentBonMode === 'po' ? m.harga_po_per_lusin : m.harga_per_lusin) || 0;
    if (!row.qty) row.qty = 12; // default 1 lusin ekuivalen pcs, biar gak 0
  }
  hsBrgPickerClose();
  _hsRenderItemRows();
}

function _hsItemRowUpdate(idx) {
  var row = _hsItemRows[idx];
  if (!row) return;
  row.qty = parseFloat((document.getElementById('hs-item-qty-' + idx) || {}).value) || 0;
  _hsUpdateTotalDisplay();
}

function _hsUpdateTotalDisplay() {
  var total = _hsItemRows.reduce(function(s,r){ return s + _hsRowSubtotal(r); }, 0);
  var el = document.getElementById('hs-bon-total-display');
  if (el) el.textContent = fmtRpFull(total);
  return total;
}

async function hsSimpanBon() {
  var id       = document.getElementById('hs-bon-id').value;
  var tanggal  = document.getElementById('hs-bon-tanggal').value;
  var noNota   = document.getElementById('hs-bon-no-nota').value.trim() || null;

  if (!tanggal) { alert('Tanggal bon wajib diisi!'); return; }

  var validItems = _hsItemRows.filter(function(r){ return r.barang_id && r.qty > 0 && r.harga_per_lusin > 0; });
  if (!validItems.length) { alert('Pilih minimal 1 barang dari Master Barang, isi qty-nya!'); return; }

  var total = validItems.reduce(function(s,r){ return s + _hsRowSubtotal(r); }, 0);
  var keTabPo = false;

  try {
    var supplierId  = await _hsResolveSupplierId('hs-bon-supplier-select', 'hs-bon-supplier-baru');
    var supplierObj = _hsSupplierList.find(function(s){ return s.id === supplierId; });
    var isPureReseller = !!(supplierObj && supplierObj.is_reseller && !supplierObj.is_dropship);
    var isDualMode     = !!(supplierObj && supplierObj.is_reseller && supplierObj.is_dropship);
    // mode_beli: reseller murni selalu 'po'; supplier dual-mode ikut toggle aktif;
    // dropship biasa selalu 'dropship'.
    var modeBeli = isPureReseller ? 'po' : (isDualMode ? _hsCurrentBonMode : 'dropship');
    var bonLama = id ? _hsBonList.find(function(x) { return String(x.id) === String(id); }) : null;
    if (!id && _hsPoBonSkus) modeBeli = 'po';                               // bon dari Daftar PO = PO sungguhan, apa pun flag suppliernya
    else if (bonLama && bonLama.dari_po && bonLama.is_po) modeBeli = 'po';  // PO yang masih berjalan tetap PO saat diedit
    if (modeBeli === 'po' && !noNota) noNota = _hsPoNota(supplierObj ? supplierObj.nama : '', tanggal);   // PO selalu punya nomor (Ref jurnal bayar)

    var bonData = {
      supplier_id: supplierId,
      tanggal:     tanggal,
      no_nota:     noNota,
      total:       Math.round(total),
      mode_beli:   modeBeli,
    };
    if (modeBeli === 'po') bonData.dari_po = true;   // PO tidak pernah diturunkan lagi lewat edit

    var bonId;
    if (id) {
      // Edit: is_po SENGAJA nggak diikutin di sini — status PO/diterima cuma
      // diubah lewat tombol "Barang Diterima" (hsOpenTerimaBarang →
      // hsSimpanTerimaBarang), bukan keubah otomatis pas edit qty/harga/dsb.
      await dbUpdate('hutang_bon', id, bonData);
      bonId = id;
      var oldItems = await dbGet('hutang_bon_item', '&bon_id=eq.' + id);
      for (var i=0;i<oldItems.length;i++) { await dbDelete('hutang_bon_item', oldItems[i].id); }
    } else {
      bonData.status = 'belum_lunas';
      if (modeBeli === 'po') bonData.po_tahap = 'dipesan';   // PO baru selalu mulai di tahap Dipesan
      bonData.is_po  = (modeBeli === 'po'); // PO (reseller ATAU dropship mode-PO) = belum diterima, butuh "Tandai Diterima"
      var newBon = await dbInsert('hutang_bon', bonData);
      bonId = newBon[0].id;
    }

    for (var j=0;j<validItems.length;j++) {
      var r = validItems[j];
      await dbInsert('hutang_bon_item', {
        bon_id: bonId,
        barang_id: r.barang_id,
        nama_internal: r.katalog_produk || r.nama_internal || null,
        nama_supplier: r.nama_supplier || null,
        varian_warna: r.varian_warna || null,
        qty: r.qty,
        satuan: 'pcs',
        harga_satuan: r.harga_per_lusin,
        subtotal: Math.round(_hsRowSubtotal(r)),
      });
    }

    delete _hsPoQtyCache[bonId];
    if (!id && _hsPoBonSkus) {   // bon dari Daftar PO tersimpan → barangnya keluar dari Daftar PO
      var sudah = _hsPoBonSkus;
      _hsPoList = _hsPoList.filter(function(x) { return sudah.indexOf(x.sku) === -1; });
      _hsPoBonSkus = null;
      _hsPoSave();
      hsRenderRestockList();
      hsRenderPoList();
      _hsPoFilter = 'jalan';
      keTabPo = true;
    }
    hsCloseSheet('hs-sheet-bon');
    await loadHutangSupplier();
    if (keTabPo) hsSwitchView('po');   // PO yang baru dibuat langsung terlihat di tab PO
  } catch(e) {
    alert('Gagal simpan: ' + e.message);
  }
}

async function hsHapusBon() {
  var id = document.getElementById('hs-bon-id').value;
  if (!id) return;
  if (!(await zConfirm('Hapus bon ini? Semua item & riwayat pembayarannya ikut terhapus.', {title: 'Hapus bon?', ok: 'Hapus'}))) return;
  try {
    await dbDelete('hutang_bon', id); // cascade hapus item & pembayaran
    hsCloseSheet('hs-sheet-bon');
    await loadHutangSupplier();
  } catch(e) {
    alert('Gagal hapus: ' + e.message);
  }
}

// ─── BON DROPSHIP OTOMATIS DARI PENJUALAN — PER HARI (3 Okt 2026) ─
// Penjualan produk dropship milik RH di Jurnal Penjualan otomatis jadi hutang barang
// di tab Bon. Aturan (disepakati user):
//   • 1 bon per TANGGAL penjualan per supplier. Tanggal bon = tanggal penjualan,
//     No. nota = 'DS-<SUPPLIER>-<YYYYMMDD>' → kunci bon sekaligus penanda bon otomatis.
//   • Realtime: hsDropshipSyncSoon([tanggal...]) dipanggil setiap penjualan ditambah /
//     diedit / dihapus (jurnal-penjualan.js, shopee-sync.js). Tanpa argumen = hitung ulang
//     semua hari (_HS_DS_MULAI s/d hari ini, maks 60 hari terakhir) — dipakai juga sebagai
//     pengaman otomatis tiap tab Bon dibuka, supaya sinkron yang gagal/terlewat terkoreksi.
//   • Aman diulang & tidak pernah menggandakan: bon hari yang sama DIPERBARUI. Penjualan
//     yang dihapus / CANCELLED ikut hilang dari bon.
//   • Harga per pcs, urutan prioritas: (1) hutang_barang.harga_per_lusin ÷ 12 (Master Barang, harga dropship)
//     → (2) kalau SKU belum ter-link / harganya kosong: produk.hpp (HPP di Kelola Produk, sudah per pcs;
//     pola fallback sama dgn Re-Stock). Hanya kalau KEDUANYA kosong, SKU tetap masuk bon dengan harga Rp0 +
//     peringatan (kartu bon, rincian bon, banner). Begitu harganya diisi, sinkron berikutnya otomatis menghitung ulang.
//   • Pembayaran: ikut alur yang sudah ada (Bayar Utang). Satu-satunya aturan tambahan: bon yang
//     sudah ada pembayarannya tidak dihitung ulang HARGA item yang sudah berharga (qty tetap ikut).
//   • Berlaku untuk SEMUA supplier berjenis Dropship (hutang_supplier.is_dropship) + supplier mana pun yang punya SKU berstatus Dropship — tidak ada daftar
//     nama yang di-hardcode (3 Nov 2026; dulu hanya RH). Bon dibuat hanya dari SKU yang sistemnya Dropship (zIsDropship). Bon yang diinput manual lewat
//     Tambah Bon (no. nota bukan 'DS-...') TIDAK pernah disentuh.
//   • Penjualan SKU baru-baru ini diganti ke Dropship tidak ditarik mundur: produk.dropship_mulai (diisi saat sistem diganti ke Dropship di Kelola Produk)
//     jadi batas awalnya; kosong = ikut _HS_DS_MULAI.
//   • Penjualan bertanda jurnal_penjualan.kirim_dropship (toggle Dropship di Tambah Penjualan, SKU tetap SKU asal) selalu masuk bon dengan harga dropship dari
//     Master Barang. Tujuannya: supplier utama SKU, atau — kalau jurnal_penjualan.kirim_supplier_id terisi — supplier CADANGAN itu (tabel produk_supplier; mis.
//     DIMI utama + RH cadangan saat stok DIMI kosong). Baris bertujuan supplier lain dilewati; harganya dari baris Master Barang SKU × supplier tujuan.
//   • Bon otomatis is_po = false → tidak memicu auto stock-in. Tidak ada jurnal akuntansi saat bon
//     dibuat (sama dgn Tambah Bon manual); jurnal baru terbentuk saat bayar.
//   • Penjualan sebelum _HS_DS_MULAI dianggap sudah lunas → tidak ditarik.
//   • TRX (3 Okt 2026): 1 TRX = 1 baris jurnal_penjualan (sama dgn hitungan "trx" di tooltip grafik Jurnal Penjualan);
//     1 baris berqty 2 = 1 TRX, QTY 2. Ditampilkan di kartu bon: "5 TRX · QTY 5 PCS". Dihitung ulang tiap sinkron
//     (tidak disimpan di DB → tidak butuh ALTER TABLE) lewat _hsBonTrxInfo[no_nota].
var _HS_DS_MULAI = '2026-09-27';
var _HS_DS_MAX_HARI = 60;
var _hsDsMasterCache = null, _hsDsMasterAt = 0;
var _hsDsPending = null, _hsDsTimer = null, _hsDsChain = Promise.resolve();
var _hsDsLastCatchUp = 0;
var _hsDsWarnings = {};     // sku → { alasan, qty }  (hasil sinkron terakhir)
var _hsDsError = '';
var _hsBonTrxInfo = {};     // no_nota → { trx, qty }  (3 Okt 2026: jumlah transaksi & total qty penjualan per bon dropship otomatis)
var _hsBonTanpaHarga = {};  // bon_id → jumlah item berharga Rp0
var _hsDsPlan = null;       // hasil "Lihat Hasil" di sheet manual
var _hsDsManualBusy = false;

function _hsYmd(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function _hsParseYmd(s) {
  var p = String(s).slice(0, 10).split('-');
  return new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
}
function _hsAddDays(s, n) {
  var d = _hsParseYmd(s);
  d.setDate(d.getDate() + n);
  return _hsYmd(d);
}
function _hsDsNota(supNama, ymd) {
  var slug = String(supNama || '').toUpperCase().replace(/[^A-Z0-9]/g, '') || 'SUP';
  return 'DS-' + slug + '-' + ymd.replace(/-/g, '');
}
// Nomor PO otomatis (20 Des 2026): PO-<SUPPLIER>-<YYYYMMDD>; PO ke-2 supplier yang sama di hari yang sama → -2, dst.
// Dipakai kalau PO disimpan tanpa No. Nota; hasilnya jadi Ref jurnal bayar (referensi: b.no_nota) dan label di kartu tab PO.
function _hsPoNota(supNama, ymd) {
  var slug = String(supNama || '').toUpperCase().replace(/[^A-Z0-9]/g, '') || 'SUP';
  var dasar = 'PO-' + slug + '-' + String(ymd).replace(/-/g, '');
  var terpakai = {};
  _hsBonList.forEach(function(b) { if (b.no_nota) terpakai[b.no_nota] = true; });
  var nota = dasar, n = 2;
  while (terpakai[nota]) { nota = dasar + '-' + n; n++; }
  return nota;
}
// Label tambahan di kartu Bon untuk bon otomatis; selain itu no_nota apa adanya.
function _hsBonIsOtomatis(b) {
  return !!(b && b.no_nota && b.mode_beli === 'dropship' && /^DS-[A-Z0-9]+-\d{8}$/.test(b.no_nota));
}
// 3 Okt 2026: teks "Otomatis dari penjualan" dihapus dari baris kartu → diganti ikon (?) di sebelah nama supplier.
function _hsBonNotaLabel(b) {
  if (!b || !b.no_nota) return '';
  if (_hsBonIsOtomatis(b)) return '';
  return ' · ' + _hsEsc(b.no_nota);
}
// Bubble kecil saat (?) diketuk; hilang sendiri 2,5 dtk / saat ketuk di mana saja.
function hsBonInfoOtomatis(el) {
  var lama = document.getElementById('hs-info-bubble');
  if (lama) lama.remove();
  var r = el.getBoundingClientRect();
  var b = document.createElement('div');
  b.id = 'hs-info-bubble'; b.className = 'hs-info-bubble';
  b.textContent = 'Otomatis dari penjualan';
  document.body.appendChild(b);
  var w = b.offsetWidth;
  var left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2));
  b.style.left = left + 'px';
  b.style.top = (r.bottom + 6) + 'px';
  var tutup = function() { var x = document.getElementById('hs-info-bubble'); if (x) x.remove(); document.removeEventListener('click', tutup, true); };
  setTimeout(function() { document.addEventListener('click', tutup, true); }, 0);
  setTimeout(tutup, 2500);
}
// Daftar tanggal [dari..sampai] inklusif
function _hsDsRentang(dari, sampai) {
  var out = [];
  for (var d = dari; d <= sampai && out.length < 400; d = _hsAddDays(d, 1)) out.push(d);
  return out;
}
function _hsDsHariIni() { return _hsYmd(new Date()); }
function _hsDsRentangCatchUp() {
  var hariIni = _hsDsHariIni();
  var dari = _hsAddDays(hariIni, -(_HS_DS_MAX_HARI - 1));
  if (dari < _HS_DS_MULAI) dari = _HS_DS_MULAI;
  return _hsDsRentang(dari, hariIni);
}

// Data master (produk, stok, Master Barang, peta supplier) — di-cache 30 dtk supaya sinkron beruntun murah.
async function _hsDsMaster(force) {
  var now = Date.now();
  if (!force && _hsDsMasterCache && (now - _hsDsMasterAt) < 30000) return _hsDsMasterCache;
  var r = await Promise.all([dbGet('produk'), dbGet('stok'), dbGet('hutang_barang'), zDsLoadSuppliers(!!force), dbGet('produk_supplier').catch(function() { return []; })]);
  var produkBySku = {};
  (r[0] || []).forEach(function(p) {
    var k = String(p.sku_variasi || p.sku || '').trim().toUpperCase();
    if (k) produkBySku[k] = p;
  });
  var masukMap = {};
  (r[1] || []).forEach(function(s) {
    var k = String(s.sku_variasi || '').trim().toUpperCase();
    if (k) masukMap[k] = s.stok_masuk || 0;
  });
  var hbByProduk = {};
  (r[2] || []).forEach(function(b) {
    if (!b.produk_id) return;
    (hbByProduk[b.produk_id] = hbByProduk[b.produk_id] || []).push(b);
  });
  var cadDsSupIds = {};   // supplier yang jadi cadangan dengan sistem Dropship aktif → ikut kandidat bon otomatis walau flag suppliernya bukan Dropship
  (r[4] || []).forEach(function(l) { if (l.supplier_id && l.dropship !== false) cadDsSupIds[l.supplier_id] = true; });
  _hsDsMasterCache = { produkBySku: produkBySku, masukMap: masukMap, hbByProduk: hbByProduk, dsSupMap: r[3] || {}, cadDsSupIds: cadDsSupIds };
  _hsDsMasterAt = now;
  return _hsDsMasterCache;
}

// Ambil semua baris penjualan (paging 1000) pada [dari, sampaiEksklusif). Pola gte/lt tanpa jam = aman utk kolom DATE maupun TIMESTAMP.
var _hsDsRunMemo = null;   // hanya hidup selama satu _hsDsRun: beberapa supplier dropship memakai rentang tanggal yang sama → cukup satu kali tarik
async function _hsDsFetchPenjualan(dari, sampaiEksklusif) {
  var memoKey = dari + '|' + sampaiEksklusif;
  if (_hsDsRunMemo && _hsDsRunMemo[memoKey]) return _hsDsRunMemo[memoKey];
  var out = [], off = 0, page = 1000;
  while (true) {
    var rows = await dbGet('jurnal_penjualan',
      '&select=id,sku,qty,tanggal,waktu,kirim_dropship,kirim_supplier_id&or=(order_status.neq.CANCELLED,order_status.is.null)' +
      '&tanggal=gte.' + dari + '&tanggal=lt.' + sampaiEksklusif +
      '&order=id.asc&limit=' + page + '&offset=' + off);
    out = out.concat(rows || []);
    if (!rows || rows.length < page) break;
    off += page;
    if (off >= 100000) break;
  }
  if (_hsDsRunMemo) _hsDsRunMemo[memoKey] = out;
  return out;
}

function _hsDsItemKey(barangId, nama, varian) {
  return barangId ? ('b' + barangId) : ('n:' + String(nama || '') + '|' + String(varian || ''));
}

// Hitung rencana bon harian untuk 1 supplier. dates = array 'YYYY-MM-DD' (terurut). TIDAK menulis apa-apa.
async function _hsDsBuildPlan(sup, dates, master) {
  var plan = { supplierId: sup.id, supNama: sup.nama, days: [], warnings: {}, skippedStok: {}, pakaiHpp: {} };
  if (!dates.length) return plan;
  var min = dates[0], max = dates[dates.length - 1];
  var rows = await _hsDsFetchPenjualan(min, _hsAddDays(max, 1));
  var dateSet = {};
  dates.forEach(function(d) { dateSet[d] = true; });
  var supKey = String(sup.nama || '').trim().toUpperCase();

  var byDate = {};
  rows.forEach(function(r) {
    var tgl = String(r.tanggal || '').slice(0, 10);
    if (!dateSet[tgl]) return;
    var sku = String(r.sku || '').trim().toUpperCase();
    var qty = Number(r.qty) || 0;
    if (!sku || qty <= 0) return;
    var p = master.produkBySku[sku];
    if (!p) return;
    // Penjualan bertanda kirim_dropship (toggle Dropship di Tambah Penjualan) selalu masuk bon supplier SKU-nya, apa pun sistem SKU-nya.
    // Selain itu hanya SKU berstatus Dropship — dan hanya penjualan sejak dropship_mulai (SKU baru berstatus Dropship tidak ditarik mundur).
    var flagged = r.kirim_dropship === true;
    var viaId = flagged ? (Number(r.kirim_supplier_id) || null) : null;   // supplier cadangan tujuan (kosong = supplier utama SKU)
    if (viaId && viaId !== sup.id) return;   // dikirim lewat supplier cadangan lain → masuk bon supplier itu
    if (!flagged && p.dropship_mulai && tgl < String(p.dropship_mulai).slice(0, 10)) return;

    var hbs = master.hbByProduk[p.id] || [];
    var hbMine = hbs.find(function(b) { return b.supplier_id === sup.id; }) || null;
    var milik;
    if (viaId) milik = true;   // tujuan eksplisit = supplier ini (cadangan), tidak peduli supplier utama SKU
    else if (hbMine) milik = true;
    else if (hbs.length) milik = false;   // sudah di-link ke supplier lain
    else milik = (String(p.boss || '').trim().toUpperCase() === supKey);   // belum di-link: ikut Boss
    if (!milik) return;

    if (!flagged) {
      var pDs = { boss: sup.nama, dropship: p.dropship === true, sistem_override: p.sistem_override };
      if (!zIsDropship(pDs, master.dsSupMap, master.masukMap[sku])) {
        if (zIsDropship(pDs, master.dsSupMap, 0) && (master.masukMap[sku] || 0) > 0) plan.skippedStok[sku] = (plan.skippedStok[sku] || 0) + qty;
        return;
      }
    }

    var uIdx = sku.lastIndexOf('_');
    var varianSku = uIdx >= 0 ? sku.slice(uIdx + 1) : sku;
    var harga = hbMine && hbMine.harga_per_lusin > 0 ? Number(hbMine.harga_per_lusin) : 0;
    // Fallback: HPP Kelola Produk (per pcs) × 12 → disimpan setara "per lusin" biar rumus ÷12 di bawah tetap persis = HPP per pcs.
    var dariHpp = false;
    // (Penjualan bertanda dropship TIDAK jatuh ke HPP: HPP SKU stok = harga P.O, bukan harga dropship → biarkan 0 supaya ada peringatan.)
    if (!(harga > 0) && !flagged && Number(p.hpp) > 0) { harga = Number(p.hpp) * 12; dariHpp = true; }
    var nama  = (hbMine && hbMine.katalog_produk) || p.katalog || sku;
    var varian = (hbMine && hbMine.varian_warna) || varianSku;
    var key = _hsDsItemKey(hbMine ? hbMine.id : null, nama, varian);
    var day = byDate[tgl] = byDate[tgl] || { items: {}, skuSet: {}, trx: 0 };
    day.trx++;
    var it = day.items[key];
    if (!it) {
      it = day.items[key] = {
        key: key, barang_id: hbMine ? hbMine.id : null,
        nama_internal: nama, nama_supplier: hbMine ? (hbMine.nama_supplier || null) : null, varian_warna: varian,
        harga_per_lusin: harga, qty: 0, sku: sku,
      };
    }
    it.qty += qty;
    day.skuSet[sku] = true;
    if (dariHpp) plan.pakaiHpp[sku] = (plan.pakaiHpp[sku] || 0) + qty;
    if (!(harga > 0)) {
      var w = plan.warnings[sku] = plan.warnings[sku] || { alasan: hbMine ? 'harga dropship kosong di Master Barang & HPP Kelola Produk kosong' : 'belum ter-link ke Master Barang & HPP Kelola Produk kosong', qty: 0 };
      w.qty += qty;
    }
  });

  // Bon yang sudah ada (1 query utk seluruh rentang) + pembayaran + item lamanya
  var exBons = await dbGet('hutang_bon',
    '&supplier_id=eq.' + sup.id + '&no_nota=like.' + encodeURIComponent('DS-*') +
    '&tanggal=gte.' + min + '&tanggal=lte.' + max);
  var exByNota = {};
  (exBons || []).forEach(function(b) { if (b.no_nota && !exByNota[b.no_nota]) exByNota[b.no_nota] = b; });
  var exIds = Object.keys(exByNota).map(function(k) { return exByNota[k].id; });
  var bayarAll = [], oldItemsAll = [];
  if (exIds.length) {
    var rr = await Promise.all([
      dbGet('hutang_pembayaran', '&bon_id=in.(' + exIds.join(',') + ')'),
      dbGet('hutang_bon_item',   '&bon_id=in.(' + exIds.join(',') + ')'),
    ]);
    bayarAll = rr[0] || []; oldItemsAll = rr[1] || [];
  }

  dates.forEach(function(ymd) {
    var nota = _hsDsNota(sup.nama, ymd);
    var ex = exByNota[nota] || null;
    var day = byDate[ymd];
    var items = day ? Object.keys(day.items).map(function(k) { return day.items[k]; }) : [];
    var oldItems = ex ? oldItemsAll.filter(function(i) { return i.bon_id === ex.id; }) : [];
    var bayar = ex ? bayarAll.filter(function(p) { return p.bon_id === ex.id; }).reduce(function(s, p) { return s + (p.nominal || 0); }, 0) : 0;

    // Bon yang sudah ada pembayarannya: harga item yang sudah berharga dikunci (cuma qty yang ikut penjualan)
    if (ex && bayar > 0) {
      items.forEach(function(it) {
        var lama = oldItems.find(function(o) { return _hsDsItemKey(o.barang_id, o.nama_internal, o.varian_warna) === it.key; });
        if (lama && Number(lama.harga_satuan) > 0) it.harga_per_lusin = Number(lama.harga_satuan);
      });
    }
    var raw = 0, totalQty = 0, tanpaHarga = 0;
    items.forEach(function(it) {
      it.subtotal = Math.round(it.qty * it.harga_per_lusin / 12);
      raw += it.qty * it.harga_per_lusin / 12;
      totalQty += it.qty;
      if (!(it.harga_per_lusin > 0)) tanpaHarga++;
    });
    var total = Math.round(raw);
    items.sort(function(a, b) {
      return String(a.nama_internal || '').localeCompare(String(b.nama_internal || ''), 'id') ||
             String(a.varian_warna || '').localeCompare(String(b.varian_warna || ''), 'id');
    });
    var sigNew = items.map(function(i) { return i.key + ':' + i.qty + ':' + Math.round(i.harga_per_lusin); }).sort().join('|');
    var sigOld = oldItems.map(function(i) { return _hsDsItemKey(i.barang_id, i.nama_internal, i.varian_warna) + ':' + i.qty + ':' + Math.round(i.harga_satuan || 0); }).sort().join('|');

    var aksi, catatan = '';
    if (ex && ex.mode_beli !== 'dropship') {
      aksi = 'konflik'; catatan = 'No. nota ' + nota + ' sudah dipakai bon non-dropship — dilewati.';
    } else if (!items.length) {
      if (!ex)            aksi = 'kosong';
      else if (bayar > 0) { aksi = 'kosong_dibayar'; catatan = 'Penjualan hari ini sudah tidak ada, tapi bon sudah ada pembayarannya — dibiarkan.'; }
      else                aksi = 'hapus';
    } else if (!ex) {
      aksi = 'baru';
    } else if (Math.round(ex.total || 0) === total && sigOld === sigNew) {
      aksi = 'sama';
    } else {
      aksi = 'update';
      if (bayar > total && total > 0) catatan = 'Kelebihan bayar ' + fmtRpFull(bayar - total) + ' (total bon turun di bawah yang sudah dibayar).';
    }
    plan.days.push({
      ymd: ymd, nota: nota, items: items, skuCount: day ? Object.keys(day.skuSet).length : 0,
      totalQty: totalQty, trx: day ? day.trx : 0, total: total, tanpaHarga: tanpaHarga,
      aksi: aksi, existing: ex, oldItems: oldItems, bayar: bayar, catatan: catatan,
    });
  });
  return plan;
}

// Tulis hasil rencana ke DB. Hanya hari berstatus baru/update/hapus yang disentuh.
async function _hsDsTulis(plan) {
  var ok = 0, gagal = [];
  for (var i = 0; i < plan.days.length; i++) {
    var w = plan.days[i];
    if (w.aksi !== 'baru' && w.aksi !== 'update' && w.aksi !== 'hapus') continue;
    try {
      if (w.aksi === 'hapus') {
        await dbDelete('hutang_bon', w.existing.id);   // cascade hapus item
        ok++; continue;
      }
      var payload = w.items.map(function(it) {
        return {
          bon_id: null, barang_id: it.barang_id,
          nama_internal: it.nama_internal || null, nama_supplier: it.nama_supplier || null,
          varian_warna: it.varian_warna || null, qty: it.qty, satuan: 'pcs',
          harga_satuan: it.harga_per_lusin, subtotal: it.subtotal,
        };
      });
      if (w.aksi === 'baru') {
        var bon = await dbInsert('hutang_bon', {
          supplier_id: plan.supplierId, tanggal: w.ymd, no_nota: w.nota, total: w.total,
          mode_beli: 'dropship', status: 'belum_lunas', is_po: false,
        });
        var bonId = bon[0].id;
        try {
          await dbInsert('hutang_bon_item', payload.map(function(p) { p.bon_id = bonId; return p; }));   // 1 request = atomik
        } catch (e2) {
          try { await dbDelete('hutang_bon', bonId); } catch (e3) {}
          throw e2;
        }
      } else {
        var ex = w.existing;
        // Urutan aman: item baru masuk dulu (atomik) → item lama dihapus → total & status diperbarui
        var baru = await dbInsert('hutang_bon_item', payload.map(function(p) { p.bon_id = ex.id; return p; }));
        try {
          for (var j = 0; j < w.oldItems.length; j++) await dbDelete('hutang_bon_item', w.oldItems[j].id);
        } catch (e4) {
          for (var k = 0; k < baru.length; k++) { try { await dbDelete('hutang_bon_item', baru[k].id); } catch (e5) {} }
          throw e4;
        }
        // Lunas hanya kalau ada tagihan (total > 0) dan sudah terbayar penuh; total Rp0 (belum ada harga) tetap belum lunas.
        await dbUpdate('hutang_bon', ex.id, { total: w.total, status: (w.total > 0 && w.bayar >= w.total) ? 'lunas' : 'belum_lunas' });
      }
      ok++;
    } catch (e) {
      console.error('[bon-dropship] gagal tulis ' + w.nota, e);
      var msg = (e && e.message) || String(e);
      if (/barang_id/i.test(msg) && /null|not-null|violates/i.test(msg)) {
        msg = 'Kolom barang_id di hutang_bon_item belum boleh kosong, padahal ada SKU yang belum ter-link. Jalankan sekali di Supabase SQL Editor: ALTER TABLE hutang_bon_item ALTER COLUMN barang_id DROP NOT NULL;';
      }
      gagal.push({ nota: w.nota, msg: msg });
    }
  }
  return { ok: ok, gagal: gagal };
}

// Jalankan sinkron untuk daftar tanggal. Return { ok, gagal, warnings }.
// 10 Okt 2026 (diperluas 3 Nov 2026): kandidat supplier bon otomatis = semua supplier berjenis Dropship ∪ boss dari SKU yang di-override ke Dropship.
// Sistem efektif per SKU tetap diputuskan zIsDropship (supabase.js), jadi supplier yang tidak punya SKU dropship
// pada hari itu tidak menghasilkan item (dan bon DS- yang sudah ada akan dihitung ulang seperti biasa).
function _hsDsKandidatNama(master) {
  var set = {};
  Object.keys(master.dsSupMap || {}).forEach(function(k) {
    var sp = master.dsSupMap[k];
    if (sp && (sp.is_dropship || (master.cadDsSupIds && master.cadDsSupIds[sp.id]))) set[k] = true;
  });
  Object.keys(master.produkBySku || {}).forEach(function(k) {
    var p = master.produkBySku[k];
    if (p && p.sistem_override === 'dropship') {
      var b = String(p.boss || '').trim().toUpperCase();
      if (b) set[b] = true;
    }
  });
  return Object.keys(set);
}

async function _hsDsRun(dates, replaceWarnings, force) {
  var master = await _hsDsMaster(force);
  var hasil = { ok: 0, gagal: [], warnings: {} };
  var kandidat = _hsDsKandidatNama(master);
  _hsDsRunMemo = {};
  try {
  for (var i = 0; i < kandidat.length; i++) {
    var sup = master.dsSupMap[kandidat[i]];
    if (!sup) continue;   // sistem efektif per SKU ditentukan zIsDropship, bukan per supplier
    var plan = await _hsDsBuildPlan(sup, dates, master);
    plan.days.forEach(function(w) {
      if (w.items.length) _hsBonTrxInfo[w.nota] = { trx: w.trx, qty: w.totalQty };
      else delete _hsBonTrxInfo[w.nota];
    });
    var r = await _hsDsTulis(plan);
    hasil.ok += r.ok; hasil.gagal = hasil.gagal.concat(r.gagal);
    Object.keys(plan.warnings).forEach(function(k) { hasil.warnings[k] = plan.warnings[k]; });
  }
  } finally { _hsDsRunMemo = null; }
  if (replaceWarnings) _hsDsWarnings = hasil.warnings;
  else Object.keys(hasil.warnings).forEach(function(k) { _hsDsWarnings[k] = hasil.warnings[k]; });
  _hsDsError = hasil.gagal.length ? hasil.gagal[0].msg : '';
  return hasil;
}

// ── Titik masuk realtime ──
// hsDropshipSyncSoon(['2026-10-03', ...]) — dipanggil setelah penjualan ditambah/diedit/dihapus.
// hsDropshipSyncSoon() tanpa argumen — hitung ulang semua hari (catch-up). Digabung (debounce 1,2 dtk)
// dan diantrekan satu-satu, tidak pernah melempar error ke pemanggil (simpan penjualan tidak boleh gagal gara-gara bon).
function hsDropshipSyncSoon(dates) {
  try {
    if (!_hsDsPending) _hsDsPending = { all: false, set: {} };
    if (!dates || !dates.length) _hsDsPending.all = true;
    else dates.forEach(function(d) {
      var y = String(d || '').slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(y) && y >= _HS_DS_MULAI && y <= _hsAddDays(_hsDsHariIni(), 1)) _hsDsPending.set[y] = true;
    });
    if (_hsDsTimer) clearTimeout(_hsDsTimer);
    _hsDsTimer = setTimeout(_hsDsFlush, 1200);
  } catch (e) { console.warn('[bon-dropship] jadwal sinkron gagal:', e && e.message); }
}
function _hsDsFlush() {
  var pend = _hsDsPending;
  _hsDsPending = null; _hsDsTimer = null;
  if (!pend) return;
  var dates = pend.all ? _hsDsRentangCatchUp() : Object.keys(pend.set).sort();
  if (!dates.length) return;
  _hsDsChain = _hsDsChain.then(async function() {
    try {
      var h = await _hsDsRun(dates, pend.all, false);
      if (h.ok > 0) _hsDsRefreshJikaTerbuka();
      else { _hsDsRenderBanner(); hsRenderBonList(); }   // 3 Okt 2026: info TRX/QTY terbaru ikut tampil walau tidak ada bon yang ditulis
    } catch (e) {
      console.warn('[bon-dropship] sinkron gagal:', e && e.message);
      _hsDsError = (e && e.message) || String(e);
      _hsDsRenderBanner();
    }
  });
}
// Kalau halaman Hutang/Bon sedang tampil, muat ulang supaya angkanya langsung terlihat.
function _hsDsRefreshJikaTerbuka() {
  var el = document.getElementById('hs-bon-list');
  if (el && el.offsetParent !== null && typeof loadHutangSupplier === 'function') loadHutangSupplier();
  else _hsDsRenderBanner();
}

// Dipanggil di akhir loadHutangSupplier: muat penanda "harga belum ada" lalu jadwalkan catch-up (maks 1x / 45 dtk).
async function _hsDsAfterLoad() {
  try {
    var rows = await dbGet('hutang_bon_item', '&harga_satuan=eq.0&select=bon_id');
    var m = {};
    (rows || []).forEach(function(r) { m[r.bon_id] = (m[r.bon_id] || 0) + 1; });
    _hsBonTanpaHarga = m;
    hsRenderBonList();
    _hsDsRenderBanner();
  } catch (e) { console.warn('[bon-dropship] muat penanda harga gagal:', e && e.message); }
  if (Date.now() - _hsDsLastCatchUp > 45000) {
    _hsDsLastCatchUp = Date.now();
    hsDropshipSyncSoon();
  }
}

function _hsDsRenderBanner() {
  var el = document.getElementById('hs-ds-banner');
  if (!el) return;
  var html = '';
  if (_hsDsError) {
    html += '<div class="hs-item-hint" style="color:var(--danger);margin:8px 0">Sinkron bon dropship gagal: ' + _hsEsc(_hsDsError) + '</div>';
  }
  var ks = Object.keys(_hsDsWarnings);
  if (ks.length) {
    html += '<div class="hs-item-hint" style="color:var(--warn);margin:8px 0"><b>⚠ ' + ks.length + ' SKU dropship belum ada harga</b> — tetap masuk bon dengan harga Rp0, jadi total bon belum lengkap: ' +
      ks.slice(0, 8).map(function(k) { return _hsEsc(k) + ' (' + _hsEsc(_hsDsWarnings[k].alasan) + ', ×' + _hsDsWarnings[k].qty + ')'; }).join('; ') +
      (ks.length > 8 ? '; +' + (ks.length - 8) + ' lainnya' : '') + '. Isi HPP di Kelola Produk (atau harga dropship per lusin di Master Barang), bon dihitung ulang otomatis.</div>';
  }
  el.innerHTML = html;
}

// ─── Sheet manual "Tarik dari Penjualan" (alat cek / sinkron paksa) ───
async function hsOpenTarikPenjualan() {
  var sel = document.getElementById('hs-tarik-supplier');
  if (!sel) return;
  var cadIds = ((await _hsDsMaster()) || {}).cadDsSupIds || {};
  var auto = (_hsSupplierList || []).filter(function(s) { return !!s.is_dropship || !!cadIds[s.id]; });
  if (!auto.length) { alert('Belum ada supplier bertipe Dropship di Kelola Supplier.'); return; }
  sel.innerHTML = auto.map(function(s) { return '<option value="' + s.id + '">' + _hsEsc(s.nama) + '</option>'; }).join('');
  document.getElementById('hs-tarik-dari').value   = _HS_DS_MULAI;
  document.getElementById('hs-tarik-sampai').value = _hsDsHariIni();
  hsTarikInvalidate();
  hsOpenSheet('hs-sheet-tarik');
}
function hsTarikInvalidate() {
  _hsDsPlan = null;
  var h = document.getElementById('hs-tarik-hasil');
  if (h) h.innerHTML = '';
  var b = document.getElementById('hs-tarik-btn-simpan');
  if (b) { b.disabled = true; b.textContent = 'Sinkron ke Bon'; }
}
async function hsTarikHitung() {
  if (_hsDsManualBusy) return;
  var supplierId = parseInt(document.getElementById('hs-tarik-supplier').value, 10);
  var dari   = document.getElementById('hs-tarik-dari').value;
  var sampai = document.getElementById('hs-tarik-sampai').value;
  var hasilEl = document.getElementById('hs-tarik-hasil');
  var sup = (_hsSupplierList || []).find(function(s) { return s.id === supplierId; });
  if (!sup)             { alert('Pilih supplier dulu.'); return; }
  if (!dari || !sampai) { alert('Isi tanggal dari & sampai.'); return; }
  if (dari > sampai)    { alert('Tanggal "Dari" harus sebelum "Sampai".'); return; }
  if (dari < _HS_DS_MULAI) { dari = _HS_DS_MULAI; document.getElementById('hs-tarik-dari').value = dari; }
  var dates = _hsDsRentang(dari, sampai);
  if (dates.length > 90) { alert('Maksimal 90 hari sekali cek. Persempit rentangnya.'); return; }

  _hsDsManualBusy = true;
  _hsDsPlan = null;
  var btn = document.getElementById('hs-tarik-btn-simpan');
  if (btn) btn.disabled = true;
  hasilEl.innerHTML = '<div class="hs-empty">Menghitung...</div>';
  try {
    var master = await _hsDsMaster(true);
    var supMap = master.dsSupMap[String(sup.nama || '').trim().toUpperCase()] || sup;
    _hsDsPlan = await _hsDsBuildPlan(supMap, dates, master);
    _hsTarikRender();
  } catch (e) {
    console.error('hsTarikHitung error', e);
    hasilEl.innerHTML = '<div class="hs-empty">Gagal menghitung: ' + _hsEsc(e.message || e) + '</div>';
  } finally {
    _hsDsManualBusy = false;
  }
}
function _hsTarikRender() {
  var plan = _hsDsPlan;
  var hasilEl = document.getElementById('hs-tarik-hasil');
  var btn = document.getElementById('hs-tarik-btn-simpan');
  if (!plan || !hasilEl) return;
  var BADGE = {
    baru:   ['Baru',          'var(--ok)'],
    update: ['Diperbarui',    'var(--warn)'],
    sama:   ['Tidak berubah', 'var(--ink3)'],
    hapus:  ['Dihapus (tak ada penjualan)', 'var(--warn)'],
    kosong_dibayar: ['Dibiarkan', 'var(--ink3)'],
    konflik:['Konflik',       'var(--danger)'],
  };
  var html = '', tampil = 0;
  plan.days.forEach(function(w) {
    if (w.aksi === 'kosong') return;   // hari tanpa penjualan & tanpa bon: tidak perlu ditampilkan
    tampil++;
    var bd = BADGE[w.aksi];
    var sub = (w.items.length ? (w.trx + ' TRX · ' + w.skuCount + ' SKU · ' + w.totalQty + ' pcs') : '');
    if (w.aksi === 'update' && w.existing) sub += ' · sebelumnya ' + fmtRpFull(w.existing.total);
    if (w.bayar > 0) sub += ' · sudah dibayar ' + fmtRpFull(w.bayar);
    html += '<div style="display:flex;justify-content:space-between;gap:10px;padding:10px 12px;border:1.5px solid var(--ink4);border-radius:12px;margin-bottom:8px;background:var(--cream2)">' +
      '<div style="min-width:0"><div style="font-weight:700;font-size:14px">' + _hsEsc(_hsFmtTgl(w.ymd)) + '</div>' +
        (sub ? '<div style="font-size:12px;color:var(--ink3);margin-top:2px">' + _hsEsc(sub) + '</div>' : '') +
        (w.tanpaHarga ? '<div style="font-size:11.5px;color:var(--warn);margin-top:4px">⚠ ' + w.tanpaHarga + ' barang belum ada harga (Rp0)</div>' : '') +
        (w.catatan ? '<div style="font-size:11.5px;color:var(--danger);margin-top:4px">' + _hsEsc(w.catatan) + '</div>' : '') +
      '</div>' +
      '<div style="text-align:right;flex:none"><div style="font-weight:700;font-size:14px">' + (w.items.length ? fmtRpFull(w.total) : '') + '</div>' +
        '<div style="font-size:11px;font-weight:700;color:' + bd[1] + ';margin-top:2px">' + bd[0] + '</div></div>' +
    '</div>';
  });
  var wk = Object.keys(plan.warnings);
  if (wk.length) {
    html += '<div class="hs-item-hint" style="margin-top:10px;color:var(--warn)"><b>⚠ ' + wk.length + ' SKU belum ada harga sama sekali (Master Barang ' + _hsEsc(plan.supNama) + ' & HPP Kelola Produk kosong)</b> (tetap masuk bon dengan harga Rp0): ' +
      wk.slice(0, 10).map(function(k) { return _hsEsc(k) + ' (' + _hsEsc(plan.warnings[k].alasan) + ', ×' + plan.warnings[k].qty + ')'; }).join('; ') +
      (wk.length > 10 ? '; +' + (wk.length - 10) + ' lainnya' : '') + '.</div>';
  }
  var ph = Object.keys(plan.pakaiHpp || {});
  if (ph.length) {
    html += '<div class="hs-item-hint" style="margin-top:10px">' + ph.length + ' SKU memakai HPP dari Kelola Produk (belum ter-link / harga dropship kosong di Master Barang ' + _hsEsc(plan.supNama) + '): ' +
      ph.slice(0, 6).map(function(k) { return _hsEsc(k); }).join(', ') + (ph.length > 6 ? ', +' + (ph.length - 6) + ' lainnya' : '') + '.</div>';
  }
  var sk = Object.keys(plan.skippedStok);
  if (sk.length) {
    html += '<div class="hs-item-hint" style="margin-top:10px">' + sk.length + ' SKU tidak ikut karena sudah punya stok masuk (barang dipegang): ' +
      sk.slice(0, 6).map(function(k) { return _hsEsc(k); }).join(', ') + (sk.length > 6 ? ', +' + (sk.length - 6) + ' lainnya' : '') + '.</div>';
  }
  if (!tampil) html += '<div class="hs-item-hint" style="margin-top:10px">Tidak ada penjualan dropship pada rentang ini.</div>';
  hasilEl.innerHTML = html;
  var jml = plan.days.filter(function(w) { return w.aksi === 'baru' || w.aksi === 'update' || w.aksi === 'hapus'; }).length;
  if (btn) { btn.disabled = jml === 0; btn.textContent = jml ? ('Sinkron ' + jml + ' Bon') : 'Sinkron ke Bon'; }
}
async function hsTarikTerapkan() {
  var plan = _hsDsPlan;
  if (!plan || _hsDsManualBusy) return;
  var berubahDibayar = plan.days.filter(function(w) { return (w.aksi === 'update' || w.aksi === 'hapus') && w.bayar > 0; });
  if (berubahDibayar.length) {
    var daftar = berubahDibayar.map(function(w) { return '• ' + _hsFmtTgl(w.ymd) + ': ' + fmtRpFull(w.existing.total) + ' → ' + fmtRpFull(w.total) + ' (sudah dibayar ' + fmtRpFull(w.bayar) + ')'; }).join('\n');
    if (!(await zConfirm('Bon berikut sudah ada pembayarannya dan totalnya akan berubah:\n' + daftar + '\n\nLanjut perbarui?', { title: 'Total bon berubah', ok: 'Perbarui' }))) return;
  }
  _hsDsManualBusy = true;
  var btn = document.getElementById('hs-tarik-btn-simpan');
  if (btn) { btn.disabled = true; btn.textContent = 'Menyimpan...'; }
  var r = { ok: 0, gagal: [] };
  try { r = await _hsDsTulis(plan); } catch (e) { r.gagal.push({ nota: '-', msg: e.message || String(e) }); }
  _hsDsManualBusy = false;
  _hsDsPlan = null;
  _hsDsError = r.gagal.length ? r.gagal[0].msg : '';
  Object.keys(plan.warnings).forEach(function(k) { _hsDsWarnings[k] = plan.warnings[k]; });
  plan.days.forEach(function(w) {
    if (w.items.length) _hsBonTrxInfo[w.nota] = { trx: w.trx, qty: w.totalQty };
    else delete _hsBonTrxInfo[w.nota];
  });
  var hasilEl = document.getElementById('hs-tarik-hasil');
  var html = '';
  if (r.ok) html += '<div class="hs-item-hint" style="color:var(--ok);font-weight:700">' + r.ok + ' bon disinkronkan.</div>';
  r.gagal.forEach(function(g) { html += '<div class="hs-item-hint" style="color:var(--danger)">Gagal ' + _hsEsc(g.nota) + ': ' + _hsEsc(g.msg) + '</div>'; });
  if (hasilEl) hasilEl.innerHTML = html;
  if (btn) { btn.disabled = true; btn.textContent = 'Sinkron ke Bon'; }
  try { await loadHutangSupplier(); } catch (e6) {}
}

// ─── RINCIAN PER UKURAN / HARGA di rincian bon (3 Okt 2026) ────
// Kelompokkan item bon per (nama barang + ukuran + harga per pcs) → "XXL: 2 pcs × Rp51.667 = Rp103.334".
// Ukuran diambil dari bagian terakhir varian_warna (mis. COKLAT-XXL → XXL) HANYA kalau cocok pola ukuran;
// kalau tidak (varian cuma warna) item dikelompokkan per harga saja. Harga per pcs = harga_satuan ÷ 12
// (harga_satuan disimpan per lusin). Subtotal grup = jumlah subtotal item asli, jadi selalu cocok dgn Total bon.
// Disembunyikan kalau item < 2 (isinya sama dgn daftar Barang).
var _HS_UKURAN_RE = /^(XXS|XS|S|M|L|XL|XXL|XXXL|2XL|3XL|4XL|5XL|ALLSIZE|ALL|FREE|FS|\d{1,3})$/i;
var _HS_UKURAN_URUT = ['XXS','XS','S','M','L','XL','XXL','XXXL','2XL','3XL','4XL','5XL'];
function _hsUkuranDariVarian(v) {
  var t = String(v || '').trim().toUpperCase();
  if (!t) return '';
  var parts = t.split(/[-\s]+/);
  var last = parts[parts.length - 1];
  return (parts.length > 1 && _HS_UKURAN_RE.test(last)) ? last : (_HS_UKURAN_RE.test(t) ? t : '');
}
function _hsRenderRincianBon(items) {
  var el = document.getElementById('hs-detail-rincian');
  if (!el) return;
  if (!items || items.length < 2) { el.innerHTML = ''; return; }
  var groups = {}, order = [], katSet = {};
  items.forEach(function(it) {
    var kat = String(it.nama_internal || '—');
    var ukr = _hsUkuranDariVarian(it.varian_warna);
    var lusin = Number(it.harga_satuan) || 0;
    var key = kat + '|' + ukr + '|' + Math.round(lusin);
    katSet[kat] = true;
    var g = groups[key];
    if (!g) { g = groups[key] = { kat: kat, ukr: ukr, lusin: lusin, qty: 0, sub: 0 }; order.push(key); }
    g.qty += Number(it.qty) || 0;
    g.sub += Number(it.subtotal) || 0;
  });
  var multiKat = Object.keys(katSet).length > 1;
  var list = order.map(function(k) { return groups[k]; });
  list.sort(function(a, b) {
    if (a.kat !== b.kat) return a.kat.localeCompare(b.kat, 'id');
    var ia = _HS_UKURAN_URUT.indexOf(a.ukr), ib = _HS_UKURAN_URUT.indexOf(b.ukr);
    if (ia < 0) ia = 99; if (ib < 0) ib = 99;
    return (ia - ib) || a.lusin - b.lusin;
  });
  var rows = list.map(function(g) {
    var lbl = g.ukr ? ('Ukuran ' + _hsEsc(g.ukr)) : 'Semua varian';
    var sub = multiKat ? '<small>' + _hsEsc(g.kat) + '</small>' : '';
    var rumus;
    if (!(g.lusin > 0)) {
      rumus = g.qty + ' pcs · <span style="color:var(--warn)">⚠ harga belum ada</span>';
    } else {
      rumus = g.qty + ' pcs × ' + fmtRpFull(Math.round(g.lusin / 12)) + ' = <b>' + fmtRpFull(g.sub) + '</b>';
    }
    return '<div class="hs-rincian-row"><div class="hs-rincian-lbl">' + lbl + sub + '</div><div class="hs-rincian-rumus">' + rumus + '</div></div>';
  }).join('');
  el.innerHTML = '<div class="hs-detail-section-title">Rincian</div><div id="hs-detail-rincian-list">' + rows + '</div>';
}

// ─── TAMPILAN BARANG PER VARIAN SUPPLIER / PER SIZE di rincian bon (19 Des 2026) ────
// Supplier 1 size (mis. RH Turtleneck: M dan XL satu harga) menjualnya sebagai SATU item per warna. Jadi item bon dikelompokkan per
// varian supplier = hutang_barang.sku_variasi_supplier (lewat barang_id), ukuran di belakangnya dibuang; kalau kosong, dari
// varian_warna tanpa ukuran. Hanya tampilan: data item, stok, dan picker Barang Diterima/Qty Jadi tetap per SKU (per size).
// Tombol Per Varian | Per Size hanya muncul kalau pengelompokan memang menggabungkan baris; kalau tidak, tampilan lama apa adanya.
var _hsBarangView = 'varian';   // 'varian' | 'size'
function _hsTanpaUkuran(v) {
  var t = String(v || '').trim();
  var m = t.match(/^(.*?)[-\s]+([^-\s]+)$/);
  return (m && m[1] && _HS_UKURAN_RE.test(m[2])) ? m[1] : t;
}
function _hsVarianSupplier(it) {
  var mb = it.barang_id ? _hsBarangMaster.find(function(x) { return x.id === it.barang_id; }) : null;
  return _hsTanpaUkuran((mb && mb.sku_variasi_supplier) || it.varian_warna || it.nama_internal) || '—';
}
function _hsKelompokVarian(items, denganHarga) {
  var groups = {}, order = [];
  items.forEach(function(it) {
    var kat = String(it.nama_internal || '—');
    var label = _hsVarianSupplier(it);
    var lusin = Number(it.harga_satuan) || 0;
    var key = kat + '|' + label.toUpperCase() + '|' + (it.satuan || '') + (denganHarga ? '|' + Math.round(lusin) : '');
    var g = groups[key];
    if (!g) { g = groups[key] = { kat: kat, label: label, satuan: it.satuan || '', sup: it.nama_supplier || '', lusin: lusin, n: 0, qty: 0, terima: 0, adaTerima: false, sub: 0, kosong: 0, ukuran: {} }; order.push(key); }
    var qty = Number(it.qty) || 0;
    g.n++;
    g.qty += qty;
    if (it.qty_diterima != null) g.adaTerima = true;
    g.terima += (it.qty_diterima != null ? Number(it.qty_diterima) : qty);
    g.sub += Number(it.subtotal) || 0;
    if (!(lusin > 0)) g.kosong++;
    var ukr = _hsUkuranDariVarian(it.varian_warna);
    if (ukr) g.ukuran[ukr] = (g.ukuran[ukr] || 0) + qty;
  });
  return order.map(function(k) { return groups[k]; });
}
function _hsUkuranTxt(g) {
  var ks = Object.keys(g.ukuran);
  ks.sort(function(a, b) {
    var ia = _HS_UKURAN_URUT.indexOf(a), ib = _HS_UKURAN_URUT.indexOf(b);
    if (ia < 0) ia = 99; if (ib < 0) ib = 99;
    return (ia - ib) || a.localeCompare(b);
  });
  return ks.map(function(k) { return k + ' ' + g.ukuran[k]; }).join(' · ');
}
function _hsItemRowHtml(it) {
  var namaTampil = it.nama_internal || '—';
  var subNama = [];
  if (it.varian_warna) subNama.push('varian: ' + it.varian_warna);
  if (it.nama_supplier) subNama.push('supplier: ' + it.nama_supplier);
  // Kalau item ini pernah dicatet qty_diterima (lewat picker Barang Diterima) dan angkanya BEDA dari qty dipesan, tampilin dua-duanya —
  // biar keliatan kalau ada kekurangan kirim dari supplier (lihat hsOpenTerimaBarang/hsSimpanTerimaBarang).
  var qtyTxt = it.qty + ' ' + (it.satuan||'');
  if (it.qty_diterima != null && Number(it.qty_diterima) !== Number(it.qty)) {
    qtyTxt = '<span style="color:var(--danger)">' + it.qty_diterima + '</span>/' + it.qty + ' ' + (it.satuan||'');
  }
  return '<div class="hs-detail-item-row">' +
    '<div><div class="hs-detail-item-nama">' + _hsEsc(namaTampil) + '</div>' +
    (subNama.length ? '<div class="hs-detail-item-nama-sup">' + _hsEsc(subNama.join(' · ')) + '</div>' : '') + '</div>' +
    '<div class="hs-detail-item-qty">' + qtyTxt + '</div>' +
    '<div class="hs-detail-item-sub">' + (Number(it.harga_satuan) === 0 ? '<span style="color:var(--warn)">⚠ harga belum ada</span>' : fmtRpFull(it.subtotal)) + '</div>' +
  '</div>';
}
function _hsRenderRincianVarian(items) {
  var el = document.getElementById('hs-detail-rincian');
  if (!el) return;
  var list = _hsKelompokVarian(items, true);
  var katSet = {};
  list.forEach(function(g) { katSet[g.kat] = true; });
  var multiKat = Object.keys(katSet).length > 1;
  list.sort(function(a, b) { return a.kat.localeCompare(b.kat, 'id') || a.label.localeCompare(b.label, 'id') || a.lusin - b.lusin; });
  var rows = list.map(function(g) {
    var ukr = _hsUkuranTxt(g);
    var sub = (multiKat ? '<small>' + _hsEsc(g.kat) + '</small>' : '') + (ukr ? '<small>Ukuran: ' + _hsEsc(ukr) + '</small>' : '');
    // Barang diterima beda dari dipesan (kekurangan kirim supplier): tampilkan diterima/dipesan, sama seperti daftar Barang per size
    var qtyTxt = (g.adaTerima && g.terima !== g.qty) ? '<span style="color:var(--danger)">' + g.terima + '</span>/' + g.qty : String(g.qty);
    var rumus = g.lusin > 0
      ? qtyTxt + ' pcs × ' + fmtRpFull(Math.round(g.lusin / 12)) + ' = <b>' + fmtRpFull(g.sub) + '</b>'
      : qtyTxt + ' pcs · <span style="color:var(--warn)">⚠ harga belum ada</span>';
    return '<div class="hs-rincian-row"><div class="hs-rincian-lbl">' + _hsEsc(g.label) + sub + '</div><div class="hs-rincian-rumus">' + rumus + '</div></div>';
  }).join('');
  el.innerHTML = '<div class="hs-detail-section-title">Rincian</div><div id="hs-detail-rincian-list">' + rows + '</div>';
}
// Satu pintu render Rincian + daftar Barang di rincian bon. items = null → cuma kosongkan (selama memuat / gagal).
function _hsRenderBarangDetail(items) {
  var tg = document.getElementById('hs-detail-view-toggle');
  var wrap = document.getElementById('hs-detail-items');
  var judul = document.getElementById('hs-detail-items-title');
  var rinc = document.getElementById('hs-detail-rincian');
  if (tg) { tg.style.display = 'none'; tg.innerHTML = ''; }
  if (judul) judul.style.display = '';
  if (rinc) rinc.classList.remove('hs-rincian-penuh');
  _hsRenderRincianBon([]);
  if (!items) return;
  if (!items.length) { wrap.innerHTML = '<div class="hs-empty" style="padding:10px 0">Tidak ada data barang.</div>'; return; }
  var grup = _hsKelompokVarian(items, false);
  var bisaKelompok = grup.length < items.length;
  if (bisaKelompok && tg) {
    tg.style.display = 'flex';
    tg.innerHTML = [['varian', 'Per Varian'], ['size', 'Per Size']].map(function(v) {
      return '<button class="btn btn-sm' + (_hsBarangView === v[0] ? ' btn-primary' : '') + '" onclick="hsBarangViewSet(\'' + v[0] + '\')">' + v[1] + '</button>';
    }).join('');
  }
  if (bisaKelompok && _hsBarangView === 'varian') {
    // Mode ringkas: Rincian per varian sudah memuat semuanya (varian, ukuran, qty, harga, subtotal) → daftar Barang disembunyikan biar sheet pendek.
    _hsRenderRincianVarian(items);
    if (rinc) rinc.classList.add('hs-rincian-penuh');
    if (judul) judul.style.display = 'none';
    wrap.innerHTML = '';
  } else {
    _hsRenderRincianBon(items);
    wrap.innerHTML = items.map(_hsItemRowHtml).join('');
  }
}
function hsBarangViewSet(v) { _hsBarangView = v; _hsRenderBarangDetail(_hsCurrentBonItems); }

// ─── DETAIL BON (item + bayar + riwayat) ───────────────────────
function _hsPopulateAkunSelect(selectId, filterFn) {
  var sel = document.getElementById(selectId);
  if (!sel) return;
  var opts = _hsAkunKas.filter(filterFn);
  sel.innerHTML = '<option value="">Pilih akun...</option>' + opts.map(function(a) {
    return '<option value="' + a.id + '">' + (a.kode ? a.kode + ' ' : '') + _hsEsc(a.nama) + '</option>';
  }).join('');
}

async function hsOpenDetailBon(bonId) {
  var b = _hsBonList.find(function(x){ return x.id===bonId; });
  if (!b) return;
  _hsCurrentBonId = bonId;
  var supplier = _hsSupplierList.find(function(s){ return s.id===b.supplier_id; });
  document.getElementById('hs-detail-title').textContent = supplier ? supplier.nama : 'Detail Bon';

  var st = _hsSisaBon(b);
  var pct = b.total > 0 ? Math.round((st.bayar / b.total) * 100) : 0;
  pct = Math.max(0, Math.min(100, pct));
  var tglEl = document.getElementById('hs-detail-tgl');
  if (tglEl) tglEl.textContent = _hsFmtTglPanjang(b.tanggal);
  document.getElementById('hs-detail-total').textContent = 'Total ' + fmtRpFull(b.total);
  document.getElementById('hs-detail-sisa').textContent  = st.sisa > 0 ? 'Sisa ' + fmtRpFull(st.sisa) : 'Lunas';
  var donut = document.getElementById('hs-detail-donut');
  donut.style.setProperty('--pct', pct);
  donut.style.setProperty('--donut-color', st.sisa<=0 ? 'var(--ok)' : (st.bayar>0 ? 'var(--warn)' : 'var(--danger)'));
  document.getElementById('hs-detail-donut-txt').textContent = pct + '%';

  var poBanner = document.getElementById('hs-detail-po-banner');
  // Banner (+ input Tanggal Diterima) nongol di 2 kondisi:
  //  1. b.is_po true (bon baru, jalur normal — PO reseller yang belum ditandai)
  //  2. Bon LAMA (dari sebelum kolom is_po ada, 25 Agu 2026) — is_po-nya udah
  //     kebaca false secara default padahal belum pernah beneran ditandai
  //     diterima (tgl_diterima masih kosong). Dibatasin ke supplier reseller
  //     MURNI (is_reseller && !is_dropship) — buat supplier dual-mode, is_po
  //     false BISA JADI emang bon dropship yang sah (barang datang hari itu
  //     juga), jadi jangan dipaksa minta tanggal diterima kalau gak pasti
  //     mode aslinya (data lama gak nyimpen mode per-bon).
  var isPureReseller = !!(supplier && supplier.is_reseller && !supplier.is_dropship);
  var needsTglDiterima = !!b.is_po || (isPureReseller && !b.tgl_diterima);
  if (poBanner) poBanner.style.display = needsTglDiterima ? 'block' : 'none';
  if (needsTglDiterima) {
    var tglDiterimaInput = document.getElementById('hs-detail-tgl-diterima');
    if (tglDiterimaInput) tglDiterimaInput.value = tglLokal();
  }
  // Tombol Edit (#hs-detail-edit-btn) sekarang PERMANEN di header sheet ini,
  // gak dicek/di-toggle berdasarkan is_po lagi — berlaku sama buat semua
  // jenis bon (PO maupun dropship). Lihat komentar di hsRenderBonList kenapa.

  // Section "Bayar" (catat pembayaran langsung dari sheet ini) DIHAPUS
  // total (6 Sep 2026, permintaan user) — dulu ada form Bayar terpisah di
  // sini SELAIN tombol toolbar "Bayar Utang", bikin 2 jalur beda buat hal
  // yang sama & rawan bikin bingung akun mana yg kepakai. Sekarang SATU
  // jalur aja: semua pembayaran (PO maupun bon biasa) lewat "Bayar Utang"
  // di toolbar Bon (hsOpenBayarUtang → hs-sheet-bayar-gab, akun debit/kredit
  // sendiri di situ). Sheet ini (hs-sheet-detail) sekarang murni rincian +
  // riwayat, gak ada input pembayaran sama sekali.

  var itemsWrap = document.getElementById('hs-detail-items');
  _hsRenderBarangDetail(null);   // kosongkan rincian & tombol tampilan bon sebelumnya selama memuat
  itemsWrap.innerHTML = '<div class="hs-empty" style="padding:10px 0">Memuat...</div>';
  try {
    var items = await dbGet('hutang_bon_item', '&bon_id=eq.' + bonId + '&order=id.asc');
    _hsCurrentBonItems = items || [];
    _hsRenderBarangDetail(_hsCurrentBonItems);
  } catch(e) {
    _hsCurrentBonItems = [];
    _hsRenderBarangDetail(null);
    itemsWrap.innerHTML = '<div class="hs-empty">Gagal memuat barang.</div>';
  }

  _hsRenderPoProgres(b);
  await _hsRenderRiwayatBayar(bonId);
  hsOpenSheet('hs-sheet-detail');
}

async function _hsRenderRiwayatBayar(bonId) {
  var wrap = document.getElementById('hs-detail-riwayat');
  var list = _hsPembayaranAll.filter(function(p){ return p.bon_id===bonId; });
  if (!list.length) { wrap.innerHTML = '<div class="hs-empty" style="padding:10px 0">Belum ada pembayaran.</div>'; return; }
  wrap.innerHTML = list.map(function(p) {
    var akun = _hsAkunKas.find(function(a){ return a.id===p.kas_akun_id; });
    return '<div class="hs-pay-item">' +
      '<div class="hs-pay-item-left">' + _hsFmtTgl(p.tanggal) + (akun ? ' · ' + _hsEsc(akun.nama) : '') + (p.catatan ? ' · ' + _hsEsc(p.catatan) : '') + '</div>' +
      '<div class="hs-pay-item-nom">' + fmtRpFull(p.nominal) + '</div>' +
    '</div>';
  }).join('');
}

// ─── PICKER: BARANG DITERIMA (rincian per-item, dukung kirim sebagian) ──
// Dulu tombol "Tandai Barang Diterima" langsung nutup PO tanpa liat rincian
// — kalau supplier cuma bisa penuhin sebagian (misal MAYRA_HITAM dipesan 24
// pcs, yg dikirim cuma 12), gak ada tempat buat nyatet itu. Sekarang tombol
// ini buka picker rincian per-item dulu (qty dipesan vs qty BENERAN
// diterima, default sama), baru pas dikonfirmasi PO ditutup (6 Sep 2026,
// permintaan user).
function hsOpenTerimaBarang() {
  if (!_hsCurrentBonId) return;
  var listEl = document.getElementById('hs-terima-list');
  if (!listEl) return;
  listEl.innerHTML = (_hsCurrentBonItems && _hsCurrentBonItems.length) ? _hsCurrentBonItems.map(function(it) {
    var namaTampil = it.nama_internal || '—';
    var subNama = [];
    if (it.varian_warna) subNama.push('varian: ' + it.varian_warna);
    if (it.nama_supplier) subNama.push('supplier: ' + it.nama_supplier);
    var defaultQty = (it.qty_diterima != null) ? it.qty_diterima : ((it.qty_jadi != null && Number(it.qty_jadi) > 0) ? it.qty_jadi : it.qty);
    return '<div class="hs-detail-item-row" style="align-items:center" data-item-id="' + it.id + '" data-qty-pesan="' + it.qty + '">' +
      '<div><div class="hs-detail-item-nama">' + _hsEsc(namaTampil) + '</div>' +
      (subNama.length ? '<div class="hs-detail-item-nama-sup">' + _hsEsc(subNama.join(' · ')) + '</div>' : '') +
      '<div class="hs-detail-item-nama-sup">Dipesan ' + it.qty + ' ' + (it.satuan||'') + '</div></div>' +
      '<input type="text" inputmode="numeric" class="hs-terima-qty-input hs-item-qty" value="' + defaultQty + '">' +
    '</div>';
  }).join('') : '<div class="hs-empty" style="padding:10px 0">Tidak ada data barang.</div>';
  hsOpenSheet('hs-sheet-terima');
}

// ─── AUTO STOCK-IN dari "Barang Diterima" (26 Sep 2026) ────────────
// Root cause gap yang dibahas sama user: dulu hsSimpanBon()/
// hsSimpanTerimaBarang() SAMA SEKALI gak nyentuh tabel `stok` — abis Bon
// ditandai diterima, stok fisik tetep harus diupdate manual lagi di Stok
// Produk. Sekarang begitu "Barang Diterima" dikonfirmasi, otomatis:
//   1. Catet ke stok_masuk_jurnal (sumber='po', link ke bon & bon_item)
//   2. Nambahin stok.stok_masuk sesuai qty_diterima per item
// Item yang barang_id-nya gak ke-link ke produk internal (hutang_barang.
// produk_id null/gak ketemu) DILEWATIN — gak bisa auto tanpa tau SKU
// internalnya, harus ditambahin manual di Stok Produk kayak biasa (jarang
// terjadi karena Paste Massal Master Barang udah mewajibkan match SKU dari
// Kelola Produk, tapi tetep dijaga biar gak insert `stok` ngasal).
// Dibungkus try/catch per-item & gak nge-block status Bon — kalau auto
// stock-in gagal, Bon-nya tetep berhasil ditandai diterima (jangan sampe
// user kejebak gak bisa nutup PO gara-gara ini error).
async function _hsAutoStockInFromBon(bonId, supplierId, tanggal, itemUpdates) {
  for (var i = 0; i < itemUpdates.length; i++) {
    var u = itemUpdates[i];
    if (!u.qty_diterima || u.qty_diterima <= 0) continue;
    var itemRow = _hsCurrentBonItems.find(function(x) { return x.id === u.id; });
    if (!itemRow || !itemRow.barang_id) continue;
    var barangRow = _hsBarangMaster.find(function(b) { return b.id === itemRow.barang_id; });
    if (!barangRow || !barangRow.produk_id) continue;
    var produkRow = _hsProdukAll.find(function(p) { return p.id === barangRow.produk_id; });
    if (!produkRow || !produkRow.sku_variasi) continue;
    var skuU = produkRow.sku_variasi.toUpperCase();

    try {
      await dbInsert('stok_masuk_jurnal', {
        tanggal: tanggal, sumber: 'po', sku_variasi: skuU, qty: u.qty_diterima,
        bon_id: bonId, bon_item_id: itemRow.id, supplier_id: supplierId,
        keterangan: itemRow.nama_supplier ? ('Supplier: ' + itemRow.nama_supplier) : null
      });
      var existing = await dbGet('stok', '&sku_variasi=eq.' + encodeURIComponent(skuU));
      if (existing && existing.length) {
        await dbUpdate('stok', existing[0].id, { stok_masuk: (existing[0].stok_masuk || 0) + u.qty_diterima });
      } else {
        await dbInsert('stok', {
          sku_variasi: skuU, stok_masuk: u.qty_diterima, stok_keluar: 0,
          katalog: produkRow.katalog || '', boss: produkRow.boss || '', hpp: produkRow.hpp || 0
        });
      }
    } catch (e) {
      console.error('Auto stock-in gagal buat ' + skuU + ':', e.message);
    }
  }
}

async function hsSimpanTerimaBarang() {
  var bonId = _hsCurrentBonId;
  if (!bonId) return;
  var b0 = _hsBonList.find(function(x){ return x.id===bonId; });
  // Tanggal Diterima BISA di-backdate — dibaca dari input di banner (bukan
  // di sheet ini), user WAJIB bisa ganti ke tanggal lampau kalau barangnya
  // udah lama diterima di dunia nyata sebelum sempet ditandai di app
  // (kasus nyata: H SOLAH, 6 Sep 2026). Kalau selalu dipaksa "hari ini",
  // Lead Time supplier (_hsLeadTimeForSupplier, itungannya tgl_diterima -
  // tanggal bon) jadi keliatan lebih lama dari yang sebenarnya.
  var tglInput = document.getElementById('hs-detail-tgl-diterima');
  var tglDiterima = (tglInput && tglInput.value) ? tglInput.value : tglLokal();
  if (b0 && b0.tanggal && tglDiterima < b0.tanggal) {
    if (!(await zConfirm('Tanggal diterima (' + tglDiterima + ') lebih awal dari tanggal bon (' + b0.tanggal + '). Yakin lanjut?', {title: 'Tanggal terima janggal', type: 'warn', ok: 'Yakin, lanjut'}))) return;
  }

  var rows = document.querySelectorAll('#hs-terima-list [data-item-id]');
  var updates = []; // {id, qty_diterima}
  var adaKurang = false;
  rows.forEach(function(row) {
    var id = parseInt(row.getAttribute('data-item-id'), 10);
    var qtyPesan = Number(row.getAttribute('data-qty-pesan'));
    var input = row.querySelector('.hs-terima-qty-input');
    var qtyDiterima = input ? Number(String(input.value).replace(/[^0-9.-]/g, '')) : qtyPesan;
    if (isNaN(qtyDiterima)) qtyDiterima = qtyPesan;
    if (qtyDiterima < qtyPesan) adaKurang = true;
    updates.push({ id: id, qty_diterima: qtyDiterima });
  });

  if (adaKurang && !(await zConfirm('Ada barang yang diterima kurang dari yang dipesan. Tandai barang diterima dengan catatan kekurangan ini?', {title: 'Ada barang kurang', type: 'warn', ok: 'Tandai diterima'}))) return;

  // Peringatan: item yang barangnya belum ter-link ke Kelola Produk TIDAK menambah stok otomatis (lihat _hsAutoStockInFromBon).
  var tanpaLink = [];
  updates.forEach(function(u) {
    if (!u.qty_diterima || u.qty_diterima <= 0) return;
    var itemRow = _hsCurrentBonItems.find(function(x) { return x.id === u.id; });
    var barangRow = itemRow && itemRow.barang_id ? _hsBarangMaster.find(function(b) { return b.id === itemRow.barang_id; }) : null;
    var ok = barangRow && barangRow.produk_id && _hsProdukAll.some(function(p) { return p.id === barangRow.produk_id && p.sku_variasi; });
    if (!ok) tanpaLink.push(itemRow ? ((itemRow.nama_internal || itemRow.katalog_produk || '?') + (itemRow.varian_warna ? ' ' + itemRow.varian_warna : '')) : '?');
  });
  if (tanpaLink.length && !(await zConfirm('Belum ter-link ke Kelola Produk, stoknya TIDAK bertambah otomatis: ' + tanpaLink.join(', ') + '. Link dulu di Master Barang, atau lanjut lalu tambah stok manual.', {title: 'Stok tidak otomatis', type: 'warn', ok: 'Lanjut tandai diterima'}))) return;

  try {
    // Update qty_diterima per item DULU (butuh kolom qty_diterima di tabel
    // hutang_bon_item — kalau belum ada, jalanin migrasi SQL yang dikasih
    // di chat sebelum pakai fitur ini).
    for (var i = 0; i < updates.length; i++) {
      await dbUpdate('hutang_bon_item', updates[i].id, { qty_diterima: updates[i].qty_diterima });
      var localItem = _hsCurrentBonItems.find(function(x){ return x.id === updates[i].id; });
      if (localItem) localItem.qty_diterima = updates[i].qty_diterima;
    }
    // tgl_diterima dicatet SEKALI di sini — satu-satunya sumber data buat
    // hitung Lead Time supplier (lihat _hsLeadTimeForSupplier). Kalau
    // ditandai diterima lebih dari sekali (harusnya gak mungkin, tombolnya
    // ilang begitu is_po jadi false), tanggal PERTAMA yang kepakai gak akan
    // ketiban timpa krn kolom cuma diisi kalau masih null — aman.
    await dbUpdate('hutang_bon', bonId, { is_po: false, tgl_diterima: tglDiterima, po_tahap: null });
    var b = _hsBonList.find(function(x){ return x.id===bonId; });
    if (b) { b.is_po = false; b.tgl_diterima = tglDiterima; b.po_tahap = null; }
    // 26 Sep 2026: auto stock-in — lihat _hsAutoStockInFromBon()
    await _hsAutoStockInFromBon(bonId, b0 ? b0.supplier_id : null, tglDiterima, updates);
    document.getElementById('hs-detail-po-banner').style.display = 'none';
    hsCloseSheet('hs-sheet-terima');
    delete _hsPoQtyCache[bonId];
    hsRenderBonList();
    await hsOpenDetailBon(bonId); // refresh rincian biar qty diterima ke-update di layar
  } catch(e) {
    alert('Gagal update: ' + e.message);
  }
}

// hsSimpanBayar() DIHAPUS (6 Sep 2026) — dulu handler tombol "Catat
// Pembayaran" di sheet Detail Bon, sekarang sheet itu udah gak punya form
// Bayar lagi (lihat hsOpenDetailBon). Pembayaran SEMUA lewat hsOpenBayarUtang
// → hsOpenBayarGabungan → hsSimpanBayarGabungan (toolbar "Bayar Utang").

// ─── BAYAR UTANG (tombol toolbar Bon) ──────────────────────────
// Alur (dikonfirmasi user 23 Agu 2026): kalau lagi "Semua Supplier" → buka
// picker pilih 1 bon dulu, lanjut ke sheet Detail Bon yang udah ada (bayar
// per-bon). Kalau udah difilter ke 1 supplier → langsung buka sheet Bayar
// Gabungan (1 nominal, dialokasikan otomatis ke bon-bon supplier itu FIFO).
function hsOpenBayarUtang() {
  if (_hsFilterSupplier === null) {
    hsBonBayarPickerOpen();
  } else {
    hsOpenBayarGabungan(_hsFilterSupplier);
  }
}

// ─── PICKER: PILIH BON (Bayar Utang, mode Semua Supplier) ─────
// Level 1 = grup per supplier (+ per sistem P.O/Dropship kalau dual-mode &
// emang ada bon belum lunas di dua-duanya). Level 2 (drill-in) = list bon
// mentah di grup itu dengan kotak centang, user pilih mana yang mau dibayar
// bareng, lalu lanjut ke sheet Bayar Gabungan (FIFO cuma di antara yg dicentang).
var _hsBonBayarPickerGroup   = null; // {supplierId, mode} kalau lagi di level 2, null = level 1
var _hsBonBayarPickerChecked = {};   // {bonId: true} state centang di level 2
var _hsBonBayarPickerItems   = {};   // {bonId: [hutang_bon_item, ...]} — rincian SKU per bon, di-fetch pas drill-in ke grup

function hsBonBayarPickerOpen() {
  _hsBonBayarPickerGroup = null;
  _hsBonBayarPickerChecked = {};
  document.getElementById('hs-bon-bayar-picker-search').value = '';
  document.getElementById('hs-bon-bayar-picker-overlay').classList.add('open');
  _hsBonBayarPickerRenderGroups('');
}
function hsBonBayarPickerClose() {
  document.getElementById('hs-bon-bayar-picker-overlay').classList.remove('open');
}
function hsBonBayarPickerFilter(q) {
  if (_hsBonBayarPickerGroup) _hsBonBayarPickerRenderDetail(q);
  else _hsBonBayarPickerRenderGroups(q);
}
function hsBonBayarPickerBack() {
  _hsBonBayarPickerGroup = null;
  _hsBonBayarPickerChecked = {};
  document.getElementById('hs-bon-bayar-picker-search').value = '';
  _hsBonBayarPickerRenderGroups('');
}

function _hsBonBayarMode(b) { return b.mode_beli === 'po' ? 'po' : 'dropship'; }

function _hsBonBayarPickerRenderGroups(q) {
  document.getElementById('hs-bon-bayar-picker-back').style.display = 'none';
  document.getElementById('hs-bon-bayar-picker-title-text').textContent = 'Pilih Bon yang Mau Dibayar';
  document.getElementById('hs-bon-bayar-picker-footer').style.display = 'none';
  document.getElementById('hs-bon-bayar-picker-search').placeholder = 'Cari supplier / no nota...';

  var listEl = document.getElementById('hs-bon-bayar-picker-list');
  if (!listEl) return;
  q = (q || '').toLowerCase().trim();
  var belumLunas = _hsBonList.filter(function(b){ return b.status !== 'lunas'; });

  // Kelompokin per supplier + sistem (mode_beli).
  var groupsMap = {};
  belumLunas.forEach(function(b) {
    var mode = _hsBonBayarMode(b);
    var key = b.supplier_id + '|' + mode;
    if (!groupsMap[key]) groupsMap[key] = { supplierId: b.supplier_id, mode: mode, bons: [] };
    groupsMap[key].bons.push(b);
  });
  var groups = Object.keys(groupsMap).map(function(k){ return groupsMap[k]; });

  // Supplier yang cuma punya bon di 1 sistem → gak usah dilabelin nama sistem.
  var modeCountBySupplier = {};
  groups.forEach(function(g) {
    modeCountBySupplier[g.supplierId] = (modeCountBySupplier[g.supplierId] || 0) + 1;
  });

  groups.sort(function(a, b) {
    var da = Math.min.apply(null, a.bons.map(function(x){ return new Date(x.tanggal).getTime(); }));
    var db = Math.min.apply(null, b.bons.map(function(x){ return new Date(x.tanggal).getTime(); }));
    return da - db;
  });

  var items = groups.filter(function(g) {
    if (!q) return true;
    var supplier = _hsSupplierList.find(function(s){ return s.id===g.supplierId; });
    var supNama = (supplier ? supplier.nama : '').toLowerCase();
    if (supNama.indexOf(q) !== -1) return true;
    return g.bons.some(function(b){ return (b.no_nota||'').toLowerCase().indexOf(q) !== -1; });
  });

  listEl.innerHTML = '';
  if (!items.length) {
    var empty = document.createElement('div');
    empty.className = 'hs-picker-empty';
    empty.textContent = q ? 'Tidak ada bon yang cocok' : 'Semua bon udah lunas \ud83c\udf89';
    listEl.appendChild(empty);
    return;
  }
  function _groupRowEl(g) {
    var supplier = _hsSupplierList.find(function(s){ return s.id===g.supplierId; });
    var totalSisa = g.bons.reduce(function(s,b){ return s + _hsSisaBon(b).sisa; }, 0);
    var showModeLabel = modeCountBySupplier[g.supplierId] > 1;
    var label = (supplier ? supplier.nama : '\u2014') + (showModeLabel ? ' \u00b7 Sistem ' + (g.mode === 'po' ? 'P.O' : 'Dropship') : '');
    var it = document.createElement('div');
    it.className = 'hs-picker-item';
    it.innerHTML = '<div style="font-weight:700">' + _hsEsc(label) + '</div>' +
      '<div style="font-size:11.5px;color:var(--ink3);margin-top:2px">' + g.bons.length + ' bon \u00b7 Sisa ' + fmtRpFull(totalSisa) + '</div>';
    it.onclick = function() { hsBonBayarPickerOpenGroup(g.supplierId, g.mode); };
    return it;
  }
  // "Sering & Terakhir Digunakan" — cuma pas search kosong (zHistTop di app.js). [27 Sep 2026]
  if (!q) {
    var byKey = {};
    items.forEach(function(g) { byKey[g.supplierId + '|' + g.mode] = g; });
    var top = zHistTop('hs_bon_bayar_grp', 5).map(function(k) { return byKey[k]; }).filter(Boolean);
    if (top.length) {
      var hd = document.createElement('div');
      hd.className = 'hs-picker-group';
      hd.innerHTML = '<i class="ti ti-clock" style="font-size:11px"></i> Sering & Terakhir Digunakan';
      listEl.appendChild(hd);
      top.forEach(function(g) { listEl.appendChild(_groupRowEl(g)); });
      var hd2 = document.createElement('div');
      hd2.className = 'hs-picker-group';
      hd2.textContent = 'Semua';
      listEl.appendChild(hd2);
    }
  }
  items.forEach(function(g) { listEl.appendChild(_groupRowEl(g)); });
}

async function hsBonBayarPickerOpenGroup(supplierId, mode) {
  zHistPush('hs_bon_bayar_grp', supplierId + '|' + mode); // riwayat sering/terakhir dipakai
  _hsBonBayarPickerGroup = { supplierId: supplierId, mode: mode };
  _hsBonBayarPickerChecked = {};
  var bons = _hsBonList.filter(function(b) {
    return b.supplier_id === supplierId && b.status !== 'lunas' && _hsBonBayarMode(b) === mode;
  });
  bons.forEach(function(b) { _hsBonBayarPickerChecked[b.id] = true; }); // default semua dicentang
  document.getElementById('hs-bon-bayar-picker-search').value = '';

  // Rincian SKU per bon (buat ditampilin di list) — fetch batch 1x query,
  // bukan per-bon, biar gak lambat kalau bonnya banyak.
  var listEl = document.getElementById('hs-bon-bayar-picker-list');
  if (listEl) listEl.innerHTML = '<div class="hs-picker-empty">Memuat rincian barang...</div>';
  try {
    var ids = bons.map(function(b){ return b.id; });
    var itemRows = ids.length ? await dbGet('hutang_bon_item', '&bon_id=in.(' + ids.join(',') + ')&order=id.asc') : [];
    _hsBonBayarPickerItems = {};
    itemRows.forEach(function(it) {
      if (!_hsBonBayarPickerItems[it.bon_id]) _hsBonBayarPickerItems[it.bon_id] = [];
      _hsBonBayarPickerItems[it.bon_id].push(it);
    });
  } catch (e) {
    _hsBonBayarPickerItems = {};
  }
  _hsBonBayarPickerRenderDetail('');
}

function _hsBonBayarPickerRenderDetail(q) {
  var g = _hsBonBayarPickerGroup;
  if (!g) return;
  var supplier  = _hsSupplierList.find(function(s){ return s.id===g.supplierId; });
  var modeCount = _hsBonList.filter(function(b){ return b.supplier_id===g.supplierId && b.status!=='lunas'; })
    .reduce(function(set,b){ set[_hsBonBayarMode(b)] = true; return set; }, {});
  var showModeLabel = Object.keys(modeCount).length > 1;
  var modeLabel = g.mode === 'po' ? 'Sistem P.O' : 'Sistem Dropship';

  document.getElementById('hs-bon-bayar-picker-back').style.display = 'inline-flex';
  document.getElementById('hs-bon-bayar-picker-title-text').textContent = (supplier ? supplier.nama : '\u2014') + (showModeLabel ? ' \u00b7 ' + modeLabel : '');
  document.getElementById('hs-bon-bayar-picker-search').placeholder = 'Cari no nota...';

  var bons = _hsBonList.filter(function(b) {
    return b.supplier_id === g.supplierId && b.status !== 'lunas' && _hsBonBayarMode(b) === g.mode;
  }).slice().sort(function(a,b){ return new Date(a.tanggal) - new Date(b.tanggal); });

  q = (q || '').toLowerCase().trim();
  var items = bons.filter(function(b) {
    return !q || (b.no_nota||'').toLowerCase().indexOf(q) !== -1;
  });

  var listEl = document.getElementById('hs-bon-bayar-picker-list');
  listEl.innerHTML = '';
  if (!items.length) {
    var empty = document.createElement('div');
    empty.className = 'hs-picker-empty';
    empty.textContent = 'Tidak ada bon yang cocok';
    listEl.appendChild(empty);
  }
  items.forEach(function(b) {
    var st = _hsSisaBon(b);
    var checked = !!_hsBonBayarPickerChecked[b.id];
    var barangItems = _hsBonBayarPickerItems[b.id] || [];
    var rincianHtml = '';
    if (barangItems.length) {
      var rincianText = barangItems.map(function(it) {
        return (it.nama_internal || '?') + (it.varian_warna ? ' (' + it.varian_warna + ')' : '') + ' \u00d7' + it.qty;
      }).join(', ');
      rincianHtml = '<div style="font-size:11px;color:var(--ink3);margin-top:2px;line-height:1.4">' + _hsEsc(rincianText) + '</div>';
    }
    var it = document.createElement('label');
    it.className = 'hs-picker-item';
    it.style.display = 'flex';
    it.style.gap = '10px';
    it.style.alignItems = 'flex-start';
    it.innerHTML =
      '<input type="checkbox" ' + (checked ? 'checked' : '') + ' onchange="hsBonBayarPickerToggle(' + b.id + ', this.checked)" style="flex:none;width:18px;height:18px;accent-color:var(--ink);margin-top:2px">' +
      '<div style="flex:1;min-width:0">' +
        '<div style="font-weight:700">' + _hsFmtTgl(b.tanggal) + (b.no_nota ? ' \u00b7 ' + _hsEsc(b.no_nota) : '') + '</div>' +
        rincianHtml +
        '<div style="font-size:11.5px;color:var(--ink3);margin-top:2px">Sisa ' + fmtRpFull(st.sisa) + '</div>' +
      '</div>';
    listEl.appendChild(it);
  });

  _hsBonBayarPickerUpdateFooter();
}

function hsBonBayarPickerToggle(bonId, checked) {
  if (checked) _hsBonBayarPickerChecked[bonId] = true;
  else delete _hsBonBayarPickerChecked[bonId];
  _hsBonBayarPickerUpdateFooter();
}

function _hsBonBayarPickerUpdateFooter() {
  var footer = document.getElementById('hs-bon-bayar-picker-footer');
  var btn    = document.getElementById('hs-bon-bayar-picker-confirm-btn');
  if (!footer || !btn) return;
  footer.style.display = _hsBonBayarPickerGroup ? 'block' : 'none';
  var ids = Object.keys(_hsBonBayarPickerChecked);
  var total = ids.reduce(function(sum, id) {
    var b = _hsBonList.find(function(x){ return String(x.id) === String(id); });
    return sum + (b ? _hsSisaBon(b).sisa : 0);
  }, 0);
  btn.disabled = ids.length === 0;
  btn.textContent = ids.length ? ('Bayar ' + ids.length + ' Bon \u00b7 ' + fmtRpFull(total)) : 'Pilih minimal 1 bon';
}

function hsBonBayarPickerConfirm() {
  var g = _hsBonBayarPickerGroup;
  if (!g) return;
  var ids = Object.keys(_hsBonBayarPickerChecked).map(function(x){ return parseInt(x, 10); });
  if (!ids.length) return;
  hsBonBayarPickerClose();
  hsOpenBayarGabungan(g.supplierId, ids);
}

// ─── SHEET: BAYAR UTANG GABUNGAN (1 supplier, multi-bon FIFO) ──
// bonIds (opsional): kalau diisi (dari drill-in checkbox di picker "Pilih
// Bon"), FIFO cuma jalan di antara bon-bon yg dicentang itu — bukan semua
// bon belum lunas milik supplier. Kalau kosong/gak dikasih, balik ke
// perilaku lama: semua bon belum lunas milik supplier (dipanggil dari
// tombol "Bayar Utang" pas view udah difilter ke 1 supplier).
function hsOpenBayarGabungan(supplierId, bonIds) {
  _hsBayarGabSupplierId = supplierId;
  _hsBayarGabBonIds = (bonIds && bonIds.length) ? bonIds : null;
  var supplier = _hsSupplierList.find(function(s){ return s.id===supplierId; });
  var bons = (_hsBayarGabBonIds
      ? _hsBonList.filter(function(b){ return _hsBayarGabBonIds.indexOf(b.id) !== -1 && b.status!=='lunas'; })
      : _hsBonList.filter(function(b){ return b.supplier_id===supplierId && b.status!=='lunas'; })
    ).slice().sort(function(a,b){ return new Date(a.tanggal) - new Date(b.tanggal); });
  var totalSisa = bons.reduce(function(s,b){ return s + _hsSisaBon(b).sisa; }, 0);

  document.getElementById('hs-bayar-gab-title').textContent = 'Bayar Utang — ' + (supplier?supplier.nama:'');
  document.getElementById('hs-bayar-gab-total').textContent = 'Sisa ' + fmtRpFull(totalSisa);
  document.getElementById('hs-bayar-gab-sub').textContent = _hsBayarGabBonIds ? (bons.length + ' bon dipilih') : (bons.length + ' bon belum lunas');

  var listEl = document.getElementById('hs-bayar-gab-list');
  listEl.innerHTML = bons.length ? bons.map(function(b) {
    var st = _hsSisaBon(b);
    return '<div class="hs-detail-item-row">' +
      '<div><div class="hs-detail-item-nama">' + _hsFmtTgl(b.tanggal) + '</div>' +
      (b.no_nota ? '<div class="hs-detail-item-nama-sup">' + _hsEsc(b.no_nota) + '</div>' : '') + '</div>' +
      '<div class="hs-detail-item-sub">' + fmtRpFull(st.sisa) + '</div>' +
    '</div>';
  }).join('') : '<div class="hs-empty" style="padding:10px 0">Supplier ini nggak ada bon belum lunas.</div>';

  _hsPopulateAkunSelect('hs-bayar-gab-akun-debit', function(a) {
    return a.kelompok === 'beban' || a.kelompok === 'kewajiban';
  });
  _hsPopulateAkunSelect('hs-bayar-gab-akun-kredit', function(a) {
    return akunIsKas(a) && akunAktif(a);
  });
  _hsResetAkunTrigger('hs-bayar-gab-akun-debit-label');
  _hsResetAkunTrigger('hs-bayar-gab-akun-kredit-label');
  document.getElementById('hs-bayar-gab-nominal').value = totalSisa > 0 ? totalSisa.toLocaleString('id-ID') : '';
  idrInput('hs-bayar-gab-nominal');
  document.getElementById('hs-bayar-gab-tanggal').value = tglLokal();
  document.getElementById('hs-bayar-gab-catatan').value = '';

  hsOpenSheet('hs-sheet-bayar-gab');
}

// Konfirmasi ringan (tidak memblokir) — dipakai setelah bayar supaya terlihat bahwa jurnal & saldo kas sudah berubah.
function _hsToast(msg) {
  var el = document.getElementById('hs-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'hs-toast';
    el.style.cssText = 'position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);max-width:min(92vw,520px);padding:10px 16px;border-radius:8px;background:var(--ink);color:#fff;font-size:13px;font-weight:600;text-align:center;z-index:3000;box-shadow:0 6px 20px rgba(0,0,0,.25);opacity:0;transition:opacity .2s;pointer-events:none';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.style.opacity = '1';
  clearTimeout(el._t);
  el._t = setTimeout(function() { el.style.opacity = '0'; }, 4500);
}

async function hsSimpanBayarGabungan() {
  var supplierId = _hsBayarGabSupplierId;
  if (!supplierId) return;
  var bons = (_hsBayarGabBonIds
      ? _hsBonList.filter(function(b){ return _hsBayarGabBonIds.indexOf(b.id) !== -1 && b.status!=='lunas'; })
      : _hsBonList.filter(function(b){ return b.supplier_id===supplierId && b.status!=='lunas'; })
    ).slice().sort(function(a,b){ return new Date(a.tanggal) - new Date(b.tanggal); });

  var nominal = idrVal('hs-bayar-gab-nominal');
  var tanggal = document.getElementById('hs-bayar-gab-tanggal').value;
  var akunD   = document.getElementById('hs-bayar-gab-akun-debit').value;
  var akunK   = document.getElementById('hs-bayar-gab-akun-kredit').value;
  var catatan = document.getElementById('hs-bayar-gab-catatan').value.trim() || null;

  if (!tanggal)  { alert('Tanggal wajib diisi!'); return; }
  if (!nominal)  { alert('Nominal wajib diisi!'); return; }
  if (!akunD)    { alert('Pilih akun Debit (Hutang/Beban)!'); return; }
  if (!akunK)    { alert('Pilih akun Kas/Bank sumber bayar!'); return; }
  if (!bons.length) { alert('Supplier ini nggak ada bon belum lunas.'); return; }

  var totalSisa = bons.reduce(function(s,b){ return s + _hsSisaBon(b).sisa; }, 0);
  if (nominal > totalSisa + 1) {
    if (!(await zConfirm('Nominal (' + fmtRpFull(nominal) + ') lebih besar dari total sisa hutang supplier ini (' + fmtRpFull(totalSisa) + '). Lanjut tetap? (Kelebihannya nggak dialokasikan ke mana-mana)', {title: 'Nominal melebihi sisa hutang', type: 'warn', ok: 'Lanjut tetap'}))) return;
  }

  var supBayar = _hsSupplierList.find(function(x) { return x.id === supplierId; });
  try {
    var alokasi = hsAlokasiBayar(bons.map(function(x) { return { id: x.id, sisa: _hsSisaBon(x).sisa }; }), nominal);
    var terbayar = alokasi.bagian.reduce(function(t, al) { return t + al.bagian; }, 0);
    if (!terbayar) throw new Error('Nominal tidak bisa dialokasikan ke bon manapun.');
    var noNota = alokasi.bagian.map(function(al) {
      var b0 = bons.find(function(x) { return x.id === al.id; });
      return b0 && b0.no_nota ? b0.no_nota : null;
    }).filter(Boolean);
    // SATU pembayaran = SATU baris jurnal (total). Tiap bon yang terbayar dicatat ke hutang_bayar dengan id jurnal yang sama.
    var jr = await dbInsert('jurnal', {
      tanggal: tanggal,
      keterangan: 'Bayar hutang barang' + (supBayar ? ' ' + supBayar.nama : '') + (catatan ? ' — ' + catatan : ''),
      referensi: noNota.length ? noNota.join(', ') : null,
      tipe: 'keluar',
      akun_debit_id: akunD,
      akun_kredit_id: akunK,
      nominal: terbayar,
      debit: terbayar,
      kredit: terbayar,
    });
    var jurnalId = jr[0].id;
    try {
      for (var i = 0; i < alokasi.bagian.length; i++) {
        var al = alokasi.bagian[i];
        var b = bons.find(function(x) { return x.id === al.id; });
        await hsCatatBayarBon(b.id, al.bagian, al.sisa, tanggal, akunK, catatan, jurnalId);
      }
    } catch (e2) {
      try { await dbDelete('jurnal', jurnalId); } catch (e3) {}
      throw e2;
    }

    hsCloseSheet('hs-sheet-bayar-gab');
    await loadHutangSupplier();
    var akunBayar = _hsAkunKas.find(function(a) { return String(a.id) === String(akunK); });
    _hsToast('✓ Bayar ' + fmtRpFull(terbayar) + ' tercatat di jurnal · saldo ' + (akunBayar ? akunBayar.nama : 'kas') + ' kini ' + fmtRpFull(_hsAkunSaldo[akunK] || 0));
    var detailOv = document.getElementById('hs-sheet-detail');
    if (detailOv && detailOv.classList.contains('open') && _hsCurrentBonId) await hsOpenDetailBon(_hsCurrentBonId);   // DP / pelunasan langsung tampil di rincian PO
  } catch(e) {
    alert('Gagal simpan pembayaran: ' + e.message);
  }
}

// Harga Dropship cuma relevan/wajib buat barang di bawah supplier yang
// is_dropship=true. Harga P.O cuma relevan/wajib buat supplier yang
// is_reseller=true. Supplier bisa dua-duanya (RH-case, dua field wajib),
// atau cuma salah satu (dropship biasa / H SOLAH-case).
function _hsBrgUpdateHargaFieldVisibility() {
  var sel = document.getElementById('hs-brg-supplier-select');
  var supplier = sel ? _hsSupplierList.find(function(s){ return String(s.id) === String(sel.value); }) : null;
  // Supplier baru (belum ada di list, lagi diketik namanya) dianggap dropship
  // default — konsisten sama default kolom is_dropship di database.
  var showDropship = !supplier || !!supplier.is_dropship;
  var showPo       = !!(supplier && supplier.is_reseller);
  var dsWrap = document.getElementById('hs-brg-harga-dropship-wrap');
  var poWrap = document.getElementById('hs-brg-harga-po-wrap');
  if (dsWrap) dsWrap.style.display = showDropship ? 'block' : 'none';
  if (poWrap) poWrap.style.display = showPo ? 'block' : 'none';
  return { showDropship: showDropship, showPo: showPo };
}

// _hsBrgSelectedProduk: array of {id, katalog, sku_variasi} — SKU Variasi
// yang lagi kepilih di form Tambah/Edit Barang (7 Sep 2026). Tambah Barang
// = boleh lebih dari 1 (many-to-one ke 1 baris harga/supplier yang sama,
// kasus RH flat 1 harga semua size). Edit Barang = selalu cuma 1 (1 baris
// hutang_barang emang cuma nunjuk ke 1 produk).
var _hsBrgSelectedProduk = [];

// _hsBrgVariasiSupplierMap: {produk_id: teks} (7 Sep 2026) — "SKU Variasi
// Supplier" itu beda-beda PER VARIAN (mis. "Tali Tengah_Hitam" vs
// "Tali Tengah_Kream"), BEDA dari "SKU Supplier" (nama_supplier) yang
// sifatnya shared 1 nama buat 1 grup/model (mis. "TALI TENGAH"). Makanya
// butuh map terpisah per produk_id, bukan 1 input biasa kayak nama_supplier.
// Tujuannya murni bahasa manusia buat bikin PO — TIDAK dipakai buat
// matching apapun, jadi aman ketik bebas.
var _hsBrgVariasiSupplierMap = {};

function _hsBrgUpdateSkuTriggerLabel() {
  var lbl = document.getElementById('hs-brg-sku-trigger-label');
  if (lbl) {
    if (!_hsBrgSelectedProduk.length) {
      lbl.textContent = 'Pilih SKU Variasi...';
      lbl.style.color = 'var(--ink3)';
    } else if (_hsBrgSelectedProduk.length === 1) {
      lbl.textContent = _hsBrgSelectedProduk[0].katalog + ' — ' + _hsBrgSelectedProduk[0].sku_variasi;
      lbl.style.color = 'var(--ink)';
    } else {
      lbl.textContent = _hsBrgSelectedProduk.length + ' SKU dipilih: ' + _hsBrgSelectedProduk.map(function(p){ return p.sku_variasi; }).join(', ');
      lbl.style.color = 'var(--ink)';
    }
  }
  _hsBrgRenderVariasiRows();
}

// Render 1 baris input "SKU Variasi Supplier" per SKU Variasi yang lagi
// kepilih — dipanggil ulang tiap seleksi berubah. Nilai yang udah sempet
// diketik dipertahanin (baca dari _hsBrgVariasiSupplierMap), jadi kalau
// user buka-tutup picker buat nambah SKU lain, yang udah keisi gak ke-reset.
function _hsBrgRenderVariasiRows() {
  var wrap = document.getElementById('hs-brg-variasi-rows-wrap');
  var cont = document.getElementById('hs-brg-variasi-rows');
  if (!wrap || !cont) return;
  if (!_hsBrgSelectedProduk.length) {
    wrap.style.display = 'none';
    cont.innerHTML = '';
    return;
  }
  wrap.style.display = 'block';
  cont.innerHTML = _hsBrgSelectedProduk.map(function(p) {
    var val = _hsBrgVariasiSupplierMap[p.id] || '';
    return '<div style="display:flex;align-items:center;gap:8px">' +
      '<span style="flex:0 0 38%;font-size:12px;color:var(--ink3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="' + _hsEscAttr(p.sku_variasi) + '">' + _hsEsc(p.sku_variasi) + '</span>' +
      '<input type="text" value="' + _hsEscAttr(val) + '" placeholder="mis: Tali Tengah_Hitam" ' +
        'oninput="_hsBrgVariasiSupplierMap[' + p.id + ']=this.value" ' +
        'style="flex:1;min-width:0;padding:8px 10px;border-radius:8px;border:1px solid var(--ink4);background:var(--cream2);color:var(--ink);font-family:var(--f);font-size:13px">' +
    '</div>';
  }).join('');
}

function hsOpenTambahBarang() {
  document.getElementById('hs-barang-form-title').textContent = 'Tambah Barang';
  document.getElementById('hs-brg-id').value = '';
  document.getElementById('hs-brg-btn-hapus').style.display = 'none';
  _hsPopulateSupplierSelect('hs-brg-supplier-select');
  var defaultSup = _hsFilterSupplier || (_hsSupplierList[0] ? _hsSupplierList[0].id : '__baru__');
  document.getElementById('hs-brg-supplier-select').value = defaultSup;
  document.getElementById('hs-brg-supplier-baru').style.display = defaultSup === '__baru__' ? 'block' : 'none';
  document.getElementById('hs-brg-supplier-baru').value = '';
  document.getElementById('hs-brg-supplier-select').onchange = function() {
    document.getElementById('hs-brg-supplier-baru').style.display = this.value === '__baru__' ? 'block' : 'none';
    _hsBrgUpdateHargaFieldVisibility();
  };
  _hsBrgSelectedProduk = [];
  _hsBrgVariasiSupplierMap = {};
  _hsBrgUpdateSkuTriggerLabel();
  document.getElementById('hs-brg-nama-supplier').value = '';
  document.getElementById('hs-brg-harga').value = '';
  idrInput('hs-brg-harga');
  document.getElementById('hs-brg-harga-po').value = '';
  idrInput('hs-brg-harga-po');
  _hsBrgUpdateHargaFieldVisibility();
  document.getElementById('hs-sheet-barang').classList.add('open');
}

// ─── MASTER BARANG: PASTE MASSAL ───────────────────────────────
var _hsParsedBarang = [];

function hsShowPasteBarang() {
  _hsParsedBarang = [];
  document.getElementById('hs-paste-area').value = '';
  document.getElementById('hs-paste-preview').style.display = 'none';
  document.getElementById('hs-btn-simpan-paste-barang').style.display = 'none';

  _hsPopulateSupplierSelect('hs-paste-supplier-select');
  var defaultSup = _hsFilterSupplier || (_hsSupplierList[0] ? _hsSupplierList[0].id : '__baru__');
  document.getElementById('hs-paste-supplier-select').value = defaultSup;
  document.getElementById('hs-paste-supplier-baru').style.display = defaultSup === '__baru__' ? 'block' : 'none';
  document.getElementById('hs-paste-supplier-baru').value = '';
  _hsSyncPasteSupplierTrigger();

  document.getElementById('hs-sheet-paste-barang').classList.add('open');
  setTimeout(function() { document.getElementById('hs-paste-area').focus(); }, 100);
}

// Sinkronin label trigger picker sesuai <select> hidden yang lagi aktif
// (dipanggil pas buka sheet & tiap kali pilihan berubah lewat picker).
function _hsSyncPasteSupplierTrigger() {
  var sel = document.getElementById('hs-paste-supplier-select');
  var lblEl = document.getElementById('hs-paste-supplier-trigger-label');
  if (!sel || !lblEl) return;
  if (sel.value === '__baru__') {
    lblEl.textContent = '+ Supplier baru...';
    lblEl.style.color = 'var(--ink)';
  } else {
    var s = _hsSupplierList.find(function(x) { return String(x.id) === String(sel.value); });
    lblEl.textContent = s ? s.nama : '— Pilih Supplier —';
    lblEl.style.color = s ? 'var(--ink)' : 'var(--ink3)';
  }
}

function hsOnPasteSupplierSelectChange() {
  var sel = document.getElementById('hs-paste-supplier-select');
  document.getElementById('hs-paste-supplier-baru').style.display = sel.value === '__baru__' ? 'block' : 'none';
  _hsSyncPasteSupplierTrigger();
}

// Salin header kolom (dipisah tab) → tempel di A1 spreadsheet, tiap kolom masuk 1 sel.
function hsSalinHeaderPaste() {
  var teks = ['SKU Variasi', 'SKU Supplier', 'SKU Variasi Supplier', 'Supplier', 'Harga per Lusin', 'Harga PO per Lusin'].join('\t');
  var btn = document.getElementById('hs-btn-salin-header-paste');
  function ok() { if (!btn) return; btn.innerHTML = '<i class="ti ti-check"></i> Tersalin'; setTimeout(function() { btn.innerHTML = '<i class="ti ti-copy"></i> Salin'; }, 1500); }
  function fallback() {
    var ta = document.createElement('textarea');
    ta.value = teks; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); ok(); } catch (e) { alert('Gagal menyalin'); }
    document.body.removeChild(ta);
  }
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(teks).then(ok, fallback);
  else fallback();
}

function hsParsePasteBarang() {
  var raw = document.getElementById('hs-paste-area').value.trim();
  if (!raw) { alert('Paste data dulu!'); return; }

  _hsParsedBarang = [];
  var lines = raw.split('\n');

  lines.forEach(function(line) {
    if (!line.trim()) return;
    // Split by tab (dari Excel)
    var cols = line.split('\t').map(function(c) { return c.trim(); });
    if (cols.length < 1) return;

    var skuVariasi, skuSup, skuVariasiSup, supNamaRaw, harga, hargaPo;
    if (cols.length >= 6) {
      // 6 kolom: SKU Variasi → SKU Suplier → SKU Variasi Suplier → Suplier → HPP/Lsn → HPP PO/Lsn
      skuVariasi    = (cols[0] || '').trim();
      skuSup        = (cols[1] || '').trim();
      skuVariasiSup = (cols[2] || '').trim();
      supNamaRaw    = (cols[3] || '').trim();
      harga         = parseInt((cols[4] || '').replace(/[^0-9]/g,''), 10) || 0;
      hargaPo       = parseInt((cols[5] || '').replace(/[^0-9]/g,''), 10) || null;
    } else if (cols.length >= 5) {
      // 5 kolom (tanpa HPP PO)
      skuVariasi    = (cols[0] || '').trim();
      skuSup        = (cols[1] || '').trim();
      skuVariasiSup = (cols[2] || '').trim();
      supNamaRaw    = (cols[3] || '').trim();
      harga         = parseInt((cols[4] || '').replace(/[^0-9]/g,''), 10) || 0;
      hargaPo       = null;
    } else {
      // Fallback 4 kolom (tanpa kolom Suplier per baris → pakai default)
      skuVariasi    = (cols[0] || '').trim();
      skuSup        = (cols[1] || '').trim();
      skuVariasiSup = (cols[2] || '').trim();
      supNamaRaw    = '';
      harga         = parseInt((cols[3] || '').replace(/[^0-9]/g,''), 10) || 0;
      hargaPo       = null;
    }

    if (!skuVariasi || skuVariasi.toUpperCase() === 'SKU VARIASI') return;   // baris header hasil salin dilewati

    // 7 Sep 2026: SKU Variasi WAJIB match persis (case-insensitive) ke
    // produk.sku_variasi asli — gantiin cara lama (ketik bebas SKU
    // Induk+Varian, cuma dikasih peringatan tapi tetep bisa disimpan).
    // Baris yang gak match ditandai matched:false, DILEWATIN pas simpan
    // (lihat hsSimpanPasteBarang) — biar gak ada lagi data hutang_barang
    // yang produk_id-nya nyasar/null gara-gara typo.
    var produk  = _hsProdukAll.find(function(p) { return (p.sku_variasi||'').toUpperCase() === skuVariasi.toUpperCase(); });
    var matched = !!produk;

    var row = {
      sku_variasi_input: skuVariasi,
      produk_id: matched ? produk.id : null,
      katalog_produk: matched ? produk.katalog : null,
      varian_warna: matched ? produk.sku_variasi : null,
      matched: matched,
      nama_supplier: skuSup || null, // "SKU Suplier" — nama model di sisi supplier
      sku_variasi_supplier: skuVariasiSup || null,
      harga_per_lusin: harga,
      harga_po_per_lusin: hargaPo,
      supplier_id: null,
      supplier_nama: null,
      supplier_new: false,
      use_default_supplier: true
    };

    if (supNamaRaw) {
      var match = _hsSupplierList.find(function(s) {
        return s.nama.toLowerCase() === supNamaRaw.toLowerCase();
      });
      row.use_default_supplier = false;
      if (match) {
        row.supplier_id = match.id;
        row.supplier_nama = match.nama;
      } else {
        row.supplier_nama = supNamaRaw.toUpperCase();
        row.supplier_new = true;
      }
    }

    _hsParsedBarang.push(row);
  });

  if (_hsParsedBarang.length === 0) {
    alert('Tidak ada data yang bisa dibaca. Pastikan copy dari Excel dengan format: SKU Variasi → SKU Supplier → SKU Variasi Supplier → Supplier → Harga per Lusin → Harga PO per Lusin (opsional)');
    return;
  }

  var jumlahGakMatch = _hsParsedBarang.filter(function(r){ return !r.matched; }).length;
  document.getElementById('hs-paste-count').innerHTML =
    '✓ ' + _hsParsedBarang.length + ' baris terbaca' +
    (jumlahGakMatch ? ' — <span style="color:var(--warn)">⚠ ' + jumlahGakMatch + ' SKU Variasi gak ketemu di Kelola Produk, bakal DILEWATIN pas disimpan</span>' : '');
  document.getElementById('hs-paste-tbody').innerHTML = _hsParsedBarang.map(function(r) {
    var supCell;
    if (r.use_default_supplier) supCell = '<span style="color:var(--ink3)">(default)</span>';
    else if (r.supplier_new)    supCell = '<span style="color:var(--info)">' + _hsEsc(r.supplier_nama) + ' (baru)</span>';
    else                        supCell = _hsEsc(r.supplier_nama);
    return '<tr' + (r.matched ? '' : ' style="color:var(--warn)"') + '>' +
      '<td>' + _hsEsc(r.sku_variasi_input) + (r.matched ? '' : ' ⚠ gak ketemu') + '</td>' +
      '<td>' + _hsEsc(r.nama_supplier||'—') + '</td>' +
      '<td>' + _hsEsc(r.sku_variasi_supplier||'—') + '</td>' +
      '<td>' + supCell + '</td>' +
      '<td>Rp' + r.harga_per_lusin.toLocaleString('id-ID') + '</td>' +
      '<td>' + (r.harga_po_per_lusin ? 'Rp' + r.harga_po_per_lusin.toLocaleString('id-ID') : '<span style="color:var(--ink3)">—</span>') + '</td>' +
      '</tr>';
  }).join('');
  document.getElementById('hs-paste-preview').style.display = 'block';
  document.getElementById('hs-btn-simpan-paste-barang').style.display = 'inline-flex';
}

async function hsSimpanPasteBarang() {
  if (_hsParsedBarang.length === 0) return;
  var btn = document.getElementById('hs-btn-simpan-paste-barang');

  // Supplier default (dari picker atas) cuma di-resolve KALAU beneran ada
  // baris yang butuh — jadi baris dengan Suplier per-baris sendiri ga
  // ketahan gara-gara input "supplier baru" default kosong (bug lama).
  var defaultSupplierId = null;
  var defaultResolved = false;
  async function resolveDefault() {
    if (!defaultResolved) {
      defaultSupplierId = await _hsResolveSupplierId('hs-paste-supplier-select', 'hs-paste-supplier-baru');
      defaultResolved = true;
    }
    return defaultSupplierId;
  }

  // Cache supplier baru yang dibikin dalam batch ini (biar nama sama ga
  // ke-insert dobel kalau muncul di beberapa baris).
  var newSupplierCache = {};
  async function resolveRowSupplier(r) {
    if (r.use_default_supplier) return await resolveDefault();
    if (r.supplier_id) return r.supplier_id;
    if (r.supplier_new) {
      var key = r.supplier_nama.toUpperCase();
      if (newSupplierCache[key]) return newSupplierCache[key];
      var newSup = await dbInsert('hutang_supplier', { nama: key });
      var id = newSup[0].id;
      newSupplierCache[key] = id;
      _hsSupplierList.push({ id: id, nama: key });
      return id;
    }
    return await resolveDefault();
  }

  try {
    btn.disabled = true;
    var ok = 0, skipped = 0, diperbarui = 0;
    for (var i = 0; i < _hsParsedBarang.length; i++) {
      var r = _hsParsedBarang[i];
      if (!r.matched) { skipped++; continue; } // SKU gak ketemu di Kelola Produk — dilewatin, gak diimport ngasal
      var supplierId = await resolveRowSupplier(r);
      // Barang yang sudah ada (supplier sama + produk sama, atau barang lama tanpa link yang varian_warna-nya sama dgn SKU) DIPERBARUI, bukan ditambah dobel.
      // Kolom yang dikosongkan di paste tidak menimpa nilai lama.
      var skuU = (r.sku_variasi_input || '').toUpperCase();
      var ada = _hsBarangMaster.find(function(b) {
        return String(b.supplier_id) === String(supplierId) && (b.produk_id === r.produk_id || (!b.produk_id && (b.varian_warna || '').toUpperCase() === skuU));
      });
      if (ada) {
        var upd = { produk_id: r.produk_id, katalog_produk: r.katalog_produk, varian_warna: r.varian_warna };
        if (r.nama_supplier) upd.nama_supplier = r.nama_supplier;
        if (r.sku_variasi_supplier) upd.sku_variasi_supplier = r.sku_variasi_supplier;
        if (r.harga_per_lusin > 0) upd.harga_per_lusin = r.harga_per_lusin;
        if (r.harga_po_per_lusin) upd.harga_po_per_lusin = r.harga_po_per_lusin;
        await dbUpdate('hutang_barang', ada.id, upd);
        diperbarui++; ok++;
        btn.textContent = 'Menyimpan ' + ok + '/' + _hsParsedBarang.length + '...';
        continue;
      }
      await dbInsert('hutang_barang', {
        supplier_id: supplierId,
        produk_id: r.produk_id,
        katalog_produk: r.katalog_produk,
        varian_warna: r.varian_warna,
        nama_supplier: r.nama_supplier,
        sku_variasi_supplier: r.sku_variasi_supplier,
        harga_per_lusin: r.harga_per_lusin,
        harga_po_per_lusin: r.harga_po_per_lusin
      });
      ok++;
      btn.textContent = 'Menyimpan ' + ok + '/' + _hsParsedBarang.length + '...';
    }
    closeModal('hs-sheet-paste-barang');
    await loadHutangSupplier();
    alert('✓ ' + ok + ' barang berhasil disimpan' + (diperbarui ? ' (' + diperbarui + ' diperbarui, ' + (ok - diperbarui) + ' baru)' : '') + '!' + (skipped ? '\n⚠ ' + skipped + ' baris dilewatin (SKU Variasi gak ketemu di Kelola Produk).' : ''));
  } catch(e) {
    alert('Gagal simpan: ' + e.message);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="ti ti-check"></i> Simpan Semua';
  }
}

function hsOpenEditBarang(id) {
  var b = _hsBarangMaster.find(function(x){ return x.id===id; });
  if (!b) return;
  document.getElementById('hs-barang-form-title').textContent = 'Edit Barang';
  document.getElementById('hs-brg-id').value = b.id;
  document.getElementById('hs-brg-btn-hapus').style.display = 'inline-flex';
  _hsPopulateSupplierSelect('hs-brg-supplier-select');
  document.getElementById('hs-brg-supplier-select').value = b.supplier_id;
  document.getElementById('hs-brg-supplier-baru').style.display = 'none';
  document.getElementById('hs-brg-supplier-baru').value = '';
  document.getElementById('hs-brg-supplier-select').onchange = function() {
    document.getElementById('hs-brg-supplier-baru').style.display = this.value === '__baru__' ? 'block' : 'none';
    _hsBrgUpdateHargaFieldVisibility();
  };
  // Kalau barang ini udah ke-link ke produk (produk_id keisi), pre-select
  // di picker. Kalau belum (barang lama, dari sebelum fitur ini ada),
  // biarin kosong — trigger label fallback nampilin teks lama (katalog_produk
  // + varian_warna) BIAR TETEP KELIATAN, tapi gak maksa user milih ulang
  // kalau cuma mau edit harga doang (lihat hsSimpanBarang: kalau gak
  // disentuh, teks lama dipertahanin apa adanya).
  var linked = b.produk_id ? _hsProdukAll.find(function(p){ return p.id === b.produk_id; }) : null;
  _hsBrgSelectedProduk = linked ? [linked] : [];
  _hsBrgVariasiSupplierMap = {};
  if (linked) _hsBrgVariasiSupplierMap[linked.id] = b.sku_variasi_supplier || '';
  var lbl = document.getElementById('hs-brg-sku-trigger-label');
  if (linked) {
    _hsBrgUpdateSkuTriggerLabel();
  } else if (lbl) {
    lbl.textContent = (b.katalog_produk || '—') + (b.varian_warna ? ' — ' + b.varian_warna : '') + ' (belum di-link, tap buat pilih)';
    lbl.style.color = 'var(--ink3)';
    _hsBrgRenderVariasiRows();
  }
  document.getElementById('hs-brg-nama-supplier').value = b.nama_supplier || '';
  document.getElementById('hs-brg-harga').value = b.harga_per_lusin ? b.harga_per_lusin.toLocaleString('id-ID') : '';
  idrInput('hs-brg-harga');
  document.getElementById('hs-brg-harga-po').value = b.harga_po_per_lusin ? b.harga_po_per_lusin.toLocaleString('id-ID') : '';
  idrInput('hs-brg-harga-po');
  _hsBrgUpdateHargaFieldVisibility();
  document.getElementById('hs-sheet-barang').classList.add('open');
}

async function hsSimpanBarang() {
  var id       = document.getElementById('hs-brg-id').value;
  var namaSup  = document.getElementById('hs-brg-nama-supplier').value.trim() || null;
  var vis      = _hsBrgUpdateHargaFieldVisibility();
  var harga    = vis.showDropship ? idrVal('hs-brg-harga') : null;
  var hargaPo  = vis.showPo ? idrVal('hs-brg-harga-po') : null;

  // 7 Sep 2026: SKU Induk/Varian Warna gak lagi diketik/dipilih bebas —
  // base data-nya dari _hsBrgSelectedProduk (picker "Pilih SKU Variasi").
  // TAMBAH baru: WAJIB pilih minimal 1 (gak ada lagi jalur ketik bebas).
  // EDIT barang lama yang belum pernah di-link: boleh dibiarin kosong,
  // teks lama (katalog_produk/varian_warna) dipertahanin apa adanya —
  // gak maksa migrasi kalau user cuma mau betulin harga.
  if (!id && !_hsBrgSelectedProduk.length) { alert('Pilih SKU Variasi dulu!'); return; }
  if (vis.showDropship && !harga) { alert('Isi Harga Dropship per Lusin!'); return; }
  if (vis.showPo && !hargaPo) { alert('Supplier ini punya sistem P.O — isi Harga P.O per Lusin!'); return; }

  try {
    var supplierId = await _hsResolveSupplierId('hs-brg-supplier-select', 'hs-brg-supplier-baru');

    if (id) {
      // EDIT: selalu 1 baris. Kalau user milih ulang lewat picker, pakai
      // itu; kalau nggak (dibiarin dari data lama), pertahanin katalog_produk
      // /varian_warna/produk_id yang udah ada di baris ini apa adanya.
      var existing = _hsBarangMaster.find(function(x){ return x.id == id; });
      var data = {
        supplier_id: supplierId,
        nama_supplier: namaSup,
        harga_per_lusin: harga,
        harga_po_per_lusin: hargaPo,
      };
      if (_hsBrgSelectedProduk.length) {
        data.produk_id            = _hsBrgSelectedProduk[0].id;
        data.katalog_produk       = _hsBrgSelectedProduk[0].katalog;
        data.varian_warna         = _hsBrgSelectedProduk[0].sku_variasi;
        data.sku_variasi_supplier = (_hsBrgVariasiSupplierMap[_hsBrgSelectedProduk[0].id] || '').trim() || null;
      } else if (existing) {
        data.produk_id            = existing.produk_id            || null;
        data.katalog_produk       = existing.katalog_produk       || null;
        data.varian_warna         = existing.varian_warna         || null;
        data.sku_variasi_supplier = existing.sku_variasi_supplier || null;
      }
      await dbUpdate('hutang_barang', id, data);
    } else {
      // TAMBAH: loop 1 insert per SKU Variasi yang dipilih — many-to-one,
      // semua share supplier/nama-versi/harga yang sama tapi produk_id
      // (dan sku_variasi_supplier, yang emang beda per varian) beda-beda.
      for (const p of _hsBrgSelectedProduk) {
        await dbInsert('hutang_barang', {
          supplier_id: supplierId,
          produk_id: p.id,
          katalog_produk: p.katalog,
          varian_warna: p.sku_variasi,
          sku_variasi_supplier: (_hsBrgVariasiSupplierMap[p.id] || '').trim() || null,
          nama_supplier: namaSup,
          harga_per_lusin: harga,
          harga_po_per_lusin: hargaPo,
        });
      }
    }

    closeModal('hs-sheet-barang');
    await loadHutangSupplier();
  } catch(e) {
    alert('Gagal simpan: ' + e.message);
  }
}

// ─── PICKER: PILIH SKU VARIASI (7 Sep 2026) ────────────────────
// Mode ditentuin otomatis dari konteks: lagi Edit (hs-brg-id keisi) →
// single-select (tap = langsung kepilih & nutup). Lagi Tambah (hs-brg-id
// kosong) → multi-select pake checkbox + tombol konfirmasi di footer.
function hsBrgSkuPickerOpen() {
  document.getElementById('hs-sku-picker-search').value = '';
  document.getElementById('hs-sku-picker-footer').style.display =
    document.getElementById('hs-brg-id').value ? 'none' : 'block';
  _hsBrgSkuPickerRender('');
  document.getElementById('hs-sku-picker-overlay').classList.add('open');
}

function hsBrgSkuPickerClose() {
  document.getElementById('hs-sku-picker-overlay').classList.remove('open');
}

function hsBrgSkuPickerFilter(q) { _hsBrgSkuPickerRender(q); }

function _hsBrgSkuPickerRender(q) {
  var isEdit = !!document.getElementById('hs-brg-id').value;
  var listEl = document.getElementById('hs-sku-picker-list');
  if (!listEl) return;

  if (!_hsProdukAll.length) {
    listEl.innerHTML = '<div class="hs-picker-empty">Belum ada data SKU di Kelola Produk — isi dulu di sana.</div>';
    return;
  }

  q = (q || '').trim().toUpperCase();
  var rows = _hsProdukAll.filter(function(p) {
    if (p.arsip) return false;   // 21 Nov 2026: SKU arsip tidak bisa ditambahkan ke Master Barang (data bon lama tetap memakai _hsProdukAll penuh)
    return !q || (p.katalog||'').toUpperCase().indexOf(q) !== -1 || (p.sku_variasi||'').toUpperCase().indexOf(q) !== -1;
  });
  if (!rows.length) {
    listEl.innerHTML = '<div class="hs-picker-empty">Tidak ada SKU yang cocok</div>';
    return;
  }

  var selectedIds = _hsBrgSelectedProduk.map(function(p){ return p.id; });

  // "Sering & Terakhir Digunakan" — cuma pas search kosong (zHistTop di app.js). [27 Sep 2026]
  var histHtml = '';
  if (!q) {
    var byId = {};
    rows.forEach(function(p) { byId[String(p.id)] = p; });
    var topRows = zHistTop('hs_sku_variasi', 5).map(function(id) { return byId[id]; }).filter(Boolean);
    if (topRows.length) {
      histHtml += '<div class="hs-picker-group"><i class="ti ti-clock" style="font-size:11px"></i> Sering & Terakhir Digunakan</div>';
      if (isEdit) {
        histHtml += topRows.map(function(p) {
          var active = selectedIds.indexOf(p.id) !== -1;
          return '<div class="hs-picker-item' + (active ? ' active' : '') + '" onclick="hsBrgSkuPickerSelectSingle(' + p.id + ')">' +
            '<div style="font-weight:700">' + _hsEsc(p.sku_variasi) + '</div>' +
            '<div style="font-size:11.5px;color:var(--ink3)">' + _hsEsc(p.katalog) + '</div>' +
          '</div>';
        }).join('');
      } else {
        histHtml += topRows.map(function(p) {
          var checked = selectedIds.indexOf(p.id) !== -1;
          return '<label class="hs-picker-item" style="display:flex;gap:10px;align-items:center">' +
            '<input type="checkbox" ' + (checked ? 'checked' : '') + ' onchange="hsBrgSkuPickerToggle(' + p.id + ', this.checked)" style="flex:none;width:18px;height:18px;accent-color:var(--ink)">' +
            '<div style="flex:1;min-width:0">' +
              '<div style="font-weight:700">' + _hsEsc(p.sku_variasi) + '</div>' +
              '<div style="font-size:11.5px;color:var(--ink3)">' + _hsEsc(p.katalog) + '</div>' +
            '</div>' +
          '</label>';
        }).join('');
      }
      histHtml += '<div class="hs-picker-group">Semua</div>';
    }
  }

  if (isEdit) {
    // Single-select: tap = langsung pilih & nutup, gak pake checkbox.
    listEl.innerHTML = histHtml + rows.map(function(p) {
      var active = selectedIds.indexOf(p.id) !== -1;
      return '<div class="hs-picker-item' + (active ? ' active' : '') + '" onclick="hsBrgSkuPickerSelectSingle(' + p.id + ')">' +
        '<div style="font-weight:700">' + _hsEsc(p.sku_variasi) + '</div>' +
        '<div style="font-size:11.5px;color:var(--ink3)">' + _hsEsc(p.katalog) + '</div>' +
      '</div>';
    }).join('');
  } else {
    // Multi-select: checkbox, konfirmasi lewat tombol footer.
    listEl.innerHTML = histHtml + rows.map(function(p) {
      var checked = selectedIds.indexOf(p.id) !== -1;
      var it = '<label class="hs-picker-item" style="display:flex;gap:10px;align-items:center">' +
        '<input type="checkbox" ' + (checked ? 'checked' : '') + ' onchange="hsBrgSkuPickerToggle(' + p.id + ', this.checked)" style="flex:none;width:18px;height:18px;accent-color:var(--ink)">' +
        '<div style="flex:1;min-width:0">' +
          '<div style="font-weight:700">' + _hsEsc(p.sku_variasi) + '</div>' +
          '<div style="font-size:11.5px;color:var(--ink3)">' + _hsEsc(p.katalog) + '</div>' +
        '</div>' +
      '</label>';
      return it;
    }).join('');
    _hsBrgSkuPickerUpdateFooter();
  }
}

function hsBrgSkuPickerToggle(produkId, checked) {
  if (checked) {
    if (_hsBrgSelectedProduk.every(function(p){ return p.id !== produkId; })) {
      var p = _hsProdukAll.find(function(x){ return x.id === produkId; });
      if (p) _hsBrgSelectedProduk.push(p);
    }
  } else {
    _hsBrgSelectedProduk = _hsBrgSelectedProduk.filter(function(p){ return p.id !== produkId; });
  }
  _hsBrgSkuPickerUpdateFooter();
}

function _hsBrgSkuPickerUpdateFooter() {
  var btn = document.getElementById('hs-sku-picker-confirm-btn');
  if (!btn) return;
  var n = _hsBrgSelectedProduk.length;
  btn.disabled = n === 0;
  btn.textContent = n ? ('Pilih ' + n + ' SKU') : 'Pilih minimal 1 SKU';
}

function hsBrgSkuPickerConfirm() {
  _hsBrgSelectedProduk.forEach(function(p) { zHistPush('hs_sku_variasi', p.id); }); // riwayat sering/terakhir dipakai
  _hsBrgUpdateSkuTriggerLabel();
  hsBrgSkuPickerClose();
}

function hsBrgSkuPickerSelectSingle(produkId) {
  var p = _hsProdukAll.find(function(x){ return x.id === produkId; });
  if (!p) return;
  zHistPush('hs_sku_variasi', p.id); // riwayat sering/terakhir dipakai
  _hsBrgSelectedProduk = [p];
  _hsBrgUpdateSkuTriggerLabel();
  hsBrgSkuPickerClose();
}

async function hsHapusBarang() {
  var id = document.getElementById('hs-brg-id').value;
  if (!id) return;
  if (!(await zConfirm('Hapus barang ini dari Master? Bon yang udah pernah pakai barang ini tetap aman (datanya udah ke-snapshot).', {title: 'Hapus barang?', ok: 'Hapus'}))) return;
  try {
    await dbDelete('hutang_barang', id);
    closeModal('hs-sheet-barang');
    await loadHutangSupplier();
  } catch(e) {
    alert('Gagal hapus: ' + e.message);
  }
}

// ─── UTIL ───────────────────────────────────────────────────────
function _hsEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function(c) {
    return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c];
  });
}
function _hsEscAttr(s) { return _hsEsc(s); }

// "Sabtu, 3 Oktober 2026" — dipakai di rincian bon
function _hsFmtTglPanjang(iso) {
  if (!iso) return '—';
  var d = new Date(String(iso).slice(0, 10) + 'T00:00:00');
  if (isNaN(d.getTime())) return iso;
  var hari = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
  var bln = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
  return hari[d.getDay()] + ', ' + d.getDate() + ' ' + bln[d.getMonth()] + ' ' + d.getFullYear();
}
// 4 Okt 2026: nama hari saja ("Sabtu") — dipakai di kartu daftar bon, setelah nama supplier
function _hsNamaHari(iso) {
  if (!iso) return '';
  var d = new Date(String(iso).slice(0, 10) + 'T00:00:00');
  if (isNaN(d.getTime())) return '';
  return ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'][d.getDay()];
}
function _hsFmtTgl(iso) {
  if (!iso) return '—';
  var d = new Date(iso + 'T00:00:00');
  if (isNaN(d.getTime())) return iso;
  var bln = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  return String(d.getDate()).padStart(2,'0') + ' ' + bln[d.getMonth()] + ' ' + d.getFullYear();
}

// ─── AUTO-INIT ────────────────────────────────────────────────
// Dua lapis, pola sama persis kayak gadag.js — biar gak blank:
// 1. Event listener — navigasi normal (user klik menu "Hutang Barang" di
//    sidebar setelah script ini udah ke-load).
// 2. Fallback langsung — kalau #page-hutang-supplier UDAH aktif saat script
//    ini selesai load (race condition: user klik menu duluan sebelum file
//    ini selesai di-fetch dari network/SW cache → event zenot:page udah
//    fired duluan, listener di bawah belum sempet ke-daftar → tanpa fallback
//    ini, datanya blank selamanya sampe user refresh manual).
// SEBELUM FIX INI: modul gak punya hook sama sekali → loadHutangSupplier()
// cuma kepanggil dari tombol refresh manual atau abis simpan data — itu
// kenapa "Master Barang ngga ada, refresh baru muncul".
document.addEventListener('zenot:page', function(e) {
  if (e.detail.page === 'hutang-supplier') setTimeout(loadHutangSupplier, 50);
});
if (document.body.dataset.page === 'hutang-supplier') {
  setTimeout(loadHutangSupplier, 100);
}

// ── LAPIS KE-3 (poin 3, 24 Agu 2026): resume dari background ──
// 2 lapis di atas cuma nge-cover "navigasi/load script" — gak ada satupun
// yang nge-trigger pas app di-CLOSE (background) lalu DIBUKA LAGI tanpa
// full reload (kejadian umum di PWA standalone: OS nge-suspend WebView-nya,
// bukan matiin proses). Kalau user lagi mantengin tab Riwayat Bayar terus
// nutup app, state JS (termasuk _hsPembayaranAll) diem aja di kondisi
// terakhir — gak ada yang refetch, jadi keliatan "kosong"/nggak update
// sampe di-refresh manual. Fix: dengerin 'visibilitychange' (Android) dan
// 'pageshow' persisted/bfcache (iOS Safari) — begitu app balik ke depan
// DAN halaman aktifnya emang hutang-supplier, refetch otomatis. Pola ini
// udah dipake di networth.js buat kasus yang sama persis.
document.addEventListener('visibilitychange', function() {
  if (document.visibilityState === 'visible' && document.body.dataset.page === 'hutang-supplier') {
    loadHutangSupplier();
  }
});
window.addEventListener('pageshow', function(e) {
  if (e.persisted && document.body.dataset.page === 'hutang-supplier') {
    loadHutangSupplier();
  }
});
