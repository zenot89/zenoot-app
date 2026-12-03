// ─── ANALISIS.JS — Zenoot Analisis di dalam zenOt ────────────────────────────
// Analisis (analisis.html) dibuka lewat iframe SAMA-ORIGIN di page-analisis. Alasannya: perhitungan Analisis (RKS, Rekap, Check Admin,
// Proyeksi Harga) sudah divalidasi user dan ratusan selector/global-nya bentrok dengan style.css & modul zenOt lain kalau dicampur
// langsung — iframe menjaga angkanya tetap persis sama tanpa risiko itu. Data Analisis disimpan di tabel Supabase `analisis_data`
// (bukan localStorage), dikelola sendiri oleh analisis.html.
//
// File ini cuma: (1) bikin iframe (lazy — baru dimuat pas halaman pertama kali dibuka), (2) menu → pindah halaman di dalam iframe
// lewat postMessage, (3) CSS full-height untuk page-analisis (di-inject dari sini, jadi style.css TIDAK disentuh),
// (4) [20 Sep 2026] menu 3 sub-menu di sidebar (Rasio Keuangan / Proyeksi Harga / Setting Analisis) + TAB BAR gaya Gadag di atas iframe.
//
// (5) [21 Sep 2026] MODE HP: di HP (layar sentuh sempit) tampilan dirapikan lewat CSS yang di-inject ke dalam iframe (PHONE_CSS). Semua halaman tetap
// bisa dibuka (daftar di PHONE_PAGES), tapi tombol/panel EKSEKUSI upload (Data Toko, Simpan ke Rekap, Export PDF, Hapus/Edit file, Pilih data di
// Rekap, tambah/ubah/hapus toko) disembunyikan — upload & analisis murni di laptop. RKS Overview & RKS Mingguan = tampilan paling matang;
// Rekap/Rekap Mingguan dipadatkan (kolom Kriteria sticky); HPP/Check Admin/Proyeksi/Setting baru dijaga supaya tidak melebar keluar layar.
// RKS Overview & RKS Mingguan di HP mengikuti pola halaman Hutang: minicard di atas (swipe ke atas = minimize, ke bawah = buka),
// tabel di bawah bisa digeser Ringkasan ↔ Rasio dengan indikator ● ●; semua teks hitam, angka negatif merah.
// Net Income & Laba/Rugi tampil di dua slide: nominal (IDR) di Ringkasan, persen di Rasio.
// Semua aturan HP hidup di file INI (CSS + filter tab) — laptop tidak tersentuh.
//
// (6) [21 Sep 2026] Permintaan "global" (HP + laptop) memaksa analisis.html ikut diubah (hanya bagian ini): RKS Overview default = bulan terakhir di Rekap
// (opsi "Data saat ini" dihapus), RKS Mingguan dapat picker periode + default minggu terakhir di Rekap Mingguan. Di file INI cuma CSS HP-nya:
// popup pilih bulan/minggu di tengah layar, tombol mode Rekap (bulan/minggu + ⇄) tampil lagi, tinggi Rekap sampai ujung bawah, header RKS Mingguan [Periode][Toko][PDF].
//
// (7) [21 Sep 2026] Tombol PDF di HP dipindah dari header ke SEJAJAR KIRI kartu Net Income (ikon saja, kecil), di RKS Overview DAN RKS Mingguan (Overview sebelumnya belum punya).
// Kartu Net Income 1 baris (label kiri, nilai IDR kanan). Header RKS Mingguan jadi [Periode][Toko] saja.
//
// (8) [21 Sep 2026] Tab baru Proyeksi Harga > By Harga Jual (byharga): masuk daftar tab & PHONE_PAGES; layout HP mengikuti By Target Qty (hasil di atas, panel Input di bawah). Tombolnya dibuat lewat JS (ensurePdfBtn) & meneruskan klik ke tombol Export PDF asli di analisis.html; laptop tidak tersentuh.
// (9) [22 Sep 2026] By Harga Jual di HP jadi SWIPE 4 halaman + indikator ●●●● (Input, Perhitungan per pcs, Batas aman + Voucher, Minicard) — semua di byhCss() di bawah; laptop tidak tersentuh.
// (10) [24 Sep 2026] Setting Analisis jadi 1 LAYAR PENUH tanpa scroll (HP + laptop, permintaan "global"): CSS isinya di analisis.html (blok Setting), di file INI cuma tinggi halaman + padding bawah #main khusus HP.
// (11) [24 Sep 2026] Setting Analisis: slide "Rincian Operasional" (selalu slide terakhir di swipe toko) + sumber tunggal angka Operasional — semuanya di analisis.html.
//      File INI cuma diberi catatan ini SUPAYA hash deploy berubah: workflow auto-version menghitung APP_BUILD dari *.js + style.css + index.html (analisis.html TIDAK ikut),
//      sedangkan iframe Analisis dibuka lewat analisis.html?embed=1&v=APP_BUILD. Tanpa file .js yang berubah, APP_BUILD sama -> browser/PWA tetap menyajikan analisis.html lama.
// (12) [24 Sep 2026] Setting Analisis: Rincian dipecah jadi 3 halaman (Beban Operasional | Cicilan Aktif | Pembagian Toko) di belakang tombol DATA OPERASIONAL — semuanya di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah (lihat catatan 11).
// (13) [28 Sep 2026] By Harga Jual: tambah input Voucher Weekend + tabel "Normal vs Voucher Weekend" + kartu "Data kompetitor per range harga" (input manual/tempel teks, disimpan per SKU induk per toko) — semuanya di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah (lihat catatan 12).
// (14) [28 Sep 2026] Check Admin: fix "belum match" untuk SKU yang ada di Kelola Produk tapi belum pernah muncul di Order Completed yang ke-load (mis. YUNA_NEVI) — matchItemToHpp dapat tier terakhir 'kelola' yang nanya Kelola Produk langsung. Semuanya di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah (lihat catatan 12).
// (15) [28 Sep 2026] By Harga Jual: kartu Data kompetitor dapat tombol "Impor CSV" (Product_Table.csv -> range harga otomatis, jumlah range & filter kata kunci bisa diatur) — semuanya di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah (lihat catatan 12).
// (16) [28 Sep 2026] By Harga Jual: kartu Data kompetitor sekarang menampilkan RINGKASAN PASAR (1 Data, 2 Peta pasar, 3 Banding dengan Harga Minimum admin + saran eksekusi) sebagai tampilan utama; tabel range disembunyikan di tombol "Lihat / edit data range" — semuanya di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah (lihat catatan 12).
// (17) [28 Sep 2026] By Harga Jual: ringkasan pasar dapat label Blue ocean / Red ocean / Sepi / Jenuh per range (patokan rata-rata porsi range berisi, range <3 produk tidak dilabeli) + GPM di kisaran harga saran — semuanya di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah (lihat catatan 12).
// (18) [29 Sep 2026] By Harga Jual: saran eksekusi diperbaiki — jatah per penjual pakai MEDIAN (bukan rata-rata), range yang didominasi 1 produk (>60% penjualan) tidak dipakai buat saran, kotak saran jadi 1 harga awal + Kenapa + Trade-off + Catatan data — semuanya di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah (lihat catatan 12).
// (19) [29 Sep 2026] By Harga Jual: tab Harga | Kata kunci (kata kunci per range dari judul produk CSV, tombol Salin & Unduh CSV), toko sendiri dikenali lewat Shop ID (global) dan dikeluarkan dari kompetitor, daftar produk CSV disimpan per SKU induk per toko (auto-load) — semuanya di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah (lihat catatan 12).
// (20) [29 Sep 2026] By Harga Jual: aturan dominasi 1 produk diperlonggar — range dominan tidak dibuang lagi (jadi keyakinan rendah), dominasi & median pakai terjual per bulan (Age), dan kalau semua range dominan tampil 'Produk andalan di atas harga minimum' — semuanya di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah (lihat catatan 12).
// (21) [29 Sep 2026] By Harga Jual: tab Grafik (SVG murni) — bar penjualan per range + garis harga minimum/harga jual, donut bisa-dikejar, donut konsentrasi range saran, bar median terjual per bulan — semuanya di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah (lihat catatan 12).
// (22) [29 Sep 2026] By Harga Jual: bagian 4 jadi 'Posisi harga kamu' — kolam (range) tempat harga kamu, profit vs target (HPP, admin, ROAS, voucher), buffer ke harga minimum, saran NAIK/TAHAN/TURUN; grafik ikut menandai 'harga kamu' — semuanya di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah (lihat catatan 12).
// (23) [29 Sep 2026] By Harga Jual: batas range disamakan dengan Pricing Analysis (kiri-inklusif [min,max), range terakhir inklusif max) lewat byhInBin di semua tempat; grafik: desimal koma dan label 'harga kamu'/'harga min' tidak saling menimpa — di analisis.html; file INI hanya catatan supaya hash APP_BUILD ikut berubah (lihat catatan 12). Data range lama di browser perlu impor ulang CSV.
// (24) [29 Sep 2026] Panel upload RKS Overview / RKS Mingguan / Proyeksi RKS dirombak: Order Completed (Overview & Proyeksi 2 slot Bulan lalu + Bulan ini, Mingguan tetap 1 slot), Income & Iklan 1 kotak tanpa header, Edit file = kotak centang + Hapus (yang dicentang saja) + Hitung (terkunci sampai lengkap) — semuanya di analisis.html; Revisi: Edit file pindah ke kiri, Hitung selalu tampil di kanan dan tidak auto-hitung setelah upload — di analisis.html; file INI hanya catatan supaya hash APP_BUILD ikut berubah (lihat catatan 12).
// (25) [29 Sep 2026] RKS Overview / Mingguan / Proyeksi: peringatan HPP tidak lengkap ditambah (pesanan cair yang tidak ada di file Order Completed) + konfirmasi sebelum Simpan ke Rekap kalau HPP belum lengkap — semuanya di analisis.html; file INI cuma diberi catatan supaya APP_BUILD berubah.
// (26) [29 Sep 2026] RKS Overview / Mingguan / Proyeksi (laptop): nilai di 3 minicard (Net Income, Laba/Rugi, Rasio Laba) dipindah ke kanan & dibesarkan — CSS di analisis.html; file INI cuma diberi catatan supaya APP_BUILD berubah.
// (27) [30 Sep 2026] Proyeksi RKS ditambahkan ke HP (tab: RKS Overview | RKS Mingguan | Proyeksi RKS; tab HPP Produk dibuang dari tab bar HP): semua aturan HP Overview/Mingguan dipakai ulang lewat hw()/pg(),
//      plus CSS/JS khusus 2 nilai per baris (dupRowsP, markPv). Laptop tidak tersentuh. Sisi analisis.html: label periode dapat versi pendek (hp-full/hp-short) — laptop tetap tampil versi penuh.
// (28) [29 Sep 2026] Tab baru Proyeksi Harga > By Support (bysupport): batas aman harga jual dari GPM minimum (Admin/ACOS dari Proyeksi RKS bulan berjalan -> RKS Mingguan -> RKS Overview; Ops/Buffer/NPM dari Setting) — halaman & hitungannya di analisis.html; di file INI cuma daftar tab + PHONE_PAGES.
// (29) [30 Sep 2026] By Support dirombak: produk & HPP langsung dari Kelola Produk (bukan Price List lama), GPM Toko = Admin+ACOS+Ops+Buffer+NPM% (NPM% = Target Rasio Laba di Setting), Harga Jual = HPP ÷ (1 − GPM). Logic di analisis.html; file INI cuma catatan supaya APP_BUILD berubah.
// (30) [30 Sep 2026] By Support: kolom Cari SKU di bar judul, urutan kolom SKU > Harga Min > Net Income (IDR Ops + IDR NPM) > HPP, minicard ACOS + ROAS, sumber ACOS = Setting Target ROAS Toko — semuanya di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah (lihat catatan 12).
// (31) [30 Sep 2026] Rekap Proyeksi dirombak: 1 kolom data aktual terbaru (bukan Jan–Des/Anual/Average/Sum) + rincian Admin & Layanan + panel "Jalan Menuju Target NPM" — semuanya di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah (lihat catatan 12).
// (32) [30 Sep 2026] Setting > Data Operasional: Beban Operasional = akun otomatis dari Kas + NOMINAL diisi manual (tabel Supabase ops_item, tetap tiap bulan sampai diubah, format ribuan langsung saat mengetik); Cicilan Aktif tetap otomatis dari Hutang Aing; Pembagian Toko tetap otomatis dari porsi omset — semuanya di analisis.html; file INI cuma diberi catatan supaya APP_BUILD berubah.
// (33) [30 Sep 2026] Data Operasional (LAPTOP saja, HP tidak berubah): Beban Operasional & Cicilan Aktif ditumpuk di kolom kiri dengan isi daftar 3 kolom, Pembagian Toko di kanan, font baris diperbesar — CSS di analisis.html; file INI cuma diberi catatan supaya APP_BUILD berubah.
// (40) [7 Okt 2026] Halaman baru Rasio Keuangan > Profit per Pesanan (page 'profit', noTab; dibuka dari tombol "Profit Pesanan" di RKS Overview, laptop saja): profit per No. Pesanan dari data Income (sheet Penghasilan) + HPP dari Order Completed + iklan dibagi per pcs / per pesanan + Ops & Buffer dari Setting — logic di analisis.html; file INI: daftar GROUPS + catatan supaya APP_BUILD berubah.
// (sebelumnya) analisis.html SENGAJA TIDAK DIUBAH SAMA SEKALI. Tab bar disinkronkan dengan halaman aktif di dalam iframe lewat MutationObserver
// (34) [30 Sep 2026] Data Operasional (LAPTOP saja, HP tidak berubah): layout ditumpuk/3-kolom-dalam-kartu dikembalikan ke 3 kartu SEJAJAR 1 baris (Beban Operasional | Cicilan Aktif | Pembagian Toko), isi 1 kolom per kartu, font baris diperbesar sedikit — CSS di analisis.html; file INI cuma diberi catatan supaya APP_BUILD berubah.
// (35) [30 Sep 2026] Data Operasional: LAPTOP isi Beban Operasional & Cicilan Aktif jadi 3 kolom per baris (Akun|Kode·%|Nominal, Nama|Sisa|Cicilan), font diperbesar; HP susunan tetap, font nominal diperbesar — CSS di analisis.html; file INI cuma diberi catatan supaya APP_BUILD berubah.
// yang membaca DOM iframe (boleh, karena same-origin): tombol nav Analisis yang punya class "active" = halaman yang sedang tampil.
// Jadi kalau halaman berpindah dari DALAM iframe (link ke HPP, resume halaman setelah ganti toko, dll) tab & sidebar ikut nyala benar.
// (36) [4 Okt 2026] Operasional Toko: Rekap bulan M memakai porsi omset bulan M-1 (September selalu Agustus), BUKAN bulan sebelum tanggal hari ini, dan TIDAK PERNAH mundur ke bulan lain (toko yang tidak punya omset bulan M-1 kebagian Rp0, sisanya dibagi proporsional). Angka Operasional DIKUNCI ke snapshot saat Simpan ke Rekap (Overview/Mingguan/Proyeksi RKS) — semuanya di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah (lihat catatan 12).
// (37) [7 Okt 2026] Proyeksi Harga (semua di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah, lihat catatan 11): (a) Check Admin: Buffer (Lainnya) dari Setting ikut dikurangkan dari NPM + minicard Buffer baru; (b) By Harga Jual: kartu baru Net Income Toko (target NPM + Operasional) jadi acuan hasil MASUK / TIDAK MASUK; (c) By Target Qty: Input + Price List jadi SATU halaman, daftar SKU Price List diambil live dari Kelola Produk (klik baris = pilih SKU).
// (38) [7 Okt 2026] Proyeksi Harga (semua di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah): (a) By Target Qty: kartu Price List & Potongan dipindah dari bawah panel Input ke kolom kiri (di bawah kartu hasil), sejajar panel Input di kanan (pola Check Admin); (b) By Operasional: tidak lagi 2 halaman (Price List | Input) — jadi SATU halaman seperti By Target Qty; sumber Price List By Operasional tetap state.priceList, tombol Salin dari HPP tetap ada (pindah ke baris atas halaman). HP: urutan tumpuk tetap hasil, Input, Price List.
// (39) [7 Okt 2026] Proyeksi Harga (semua di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah): (a) By Target Qty & By Operasional: bar abu "Pilih produk dulu buat lihat hasil..." dihapus (area hasil kosong sebelum produk dipilih); (b) By Operasional: baris Price List sekarang LIVE dari Kelola Produk (bysupportRows), sama dengan By Target Qty — bukan lagi state.priceList; tombol Salin dari HPP dihapus dari tampilan (dead markup tersembunyi).
// (40) [7 Okt 2026] Proyeksi Harga: halaman baru Price List (pricelist) jadi tab PERTAMA & landing grup (dipisah dari By Target Qty; isi & hitungan di analisis.html, file INI cuma daftar tab/PHONE_PAGES/CSS HP + catatan supaya hash APP_BUILD berubah). By Target Qty: kartu hasil & panel Input sejajar atas-bawah, minicard/kartu diperbarui di tempat (patchHtml) bukan digambar ulang, fade antar halaman.
// (41) [8 Okt 2026] Check Admin (semua di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah): sub-teks (hint) di semua minicard dihapus dari tampilan dan dipindah ke popup ikon (?) saat kursor diarahkan / diketuk; popup Admin + Layanan menampilkan rincian komponen + persentasenya (% dari Harga Jual, tanpa saldo iklan & voucher toko).
// (42) [8 Okt 2026] Check Admin (semua di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah): popup Admin + Layanan jadi dialog tengah layar tema kream; pencocokan HPP dapat tier terakhir 'katalog' (Kode Variasi = SKU Induk + size di Nama Variasi langsung ke Kelola Produk), jadi aturan naik size RH_Zipper-salur (M->L, XL->XXL) jalan walau varian itu belum ada di Order Completed.
// (43) [8 Okt 2026] Check Admin (semua di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah): urutan minicard jadi GPM | Admin + Layanan + Buffer | ACOS | Ops | NPM | Net Income; minicard Buffer dihapus (tetap dihitung, sumber tetap Setting Analisis) dan Buffer ditampilkan + dijumlahkan di popup Admin + Layanan.
// (44) [8 Okt 2026] Check Admin (semua di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah): minicard ACOS | CPP, Ops | IDR, NPM | IDR (persen kiri, nominal kanan, font sama); CPP = ACOS x Harga Jual.
// (45) [8 Okt 2026] Check Admin (semua di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah): label minicard jadi ADM+LYN+BFR (sejajar ikon (?)); Net Income ditambah persen (Net Income ÷ Harga Jual = NPM + Ops) di kiri, IDR di kanan.
// (46) [8 Okt 2026] Check Admin (semua di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah): ikon (?) di minicard hasil disejajarkan (label 1 baris, tanpa baris tambahan) & diperkecil 12px, kecuali minicard Adm+Lyn+Bfr (ukuran tetap, punya dialog rinci).
// (47) [8 Okt 2026] Setting: Minimum Profit Toko diganti NET INCOME TOKO (satu acuan MASUK/TIDAK MASUK + dasar Harga Minimum di semua tab Proyeksi Harga; Ops tidak ikut penyebut) — semuanya di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah (lihat catatan 12).
// (48) [9 Okt 2026] Sweep dead code (aturan baru: dilarang ada dead code). Di analisis.html: fungsi/markup/blok komentar mati dihapus; di file ini: CSS mati dihapus. Catatan ini hanya supaya hash build (APP_BUILD) berubah.
(function () {
  var pageEl = document.getElementById('page-analisis');
  if (!pageEl) return;

  // ── Peta menu: sub-menu sidebar → tab. Kunci halaman = data-page di analisis.html ──
  var GROUPS = {
    // [23 Sep 2026] 'rekap'/'rekapM' TETAP terdaftar di sini (supaya groupOf/highlightSidebar tetap kenal halamannya & submenu "Rasio Keuangan"
    // tetap nyala pas Rekap dibuka) tapi diberi flag noTab (elemen ke-3 truthy) → tabsOf() membuangnya dari tab bar. Rekap & Rekap Mingguan sekarang
    // dibuka lewat tombol di dalam RKS Overview/RKS Mingguan (analisis.html), bukan tab lagi — sesuai permintaan user 23 Sep 2026.
    rasio:    { btn: 'ni-zan-rasio',    tabs: [['hasil', 'RKS Overview'], ['rekap', 'Rekap', 1], ['profit', 'Profit Pesanan', 1], ['hpp', 'HPP Produk', 1], ['hasilM', 'RKS Mingguan'], ['rekapM', 'Rekap Mingguan', 1], ['hasilP', 'Proyeksi RKS'], ['rekapP', 'Rekap Proyeksi', 1]] },
    tokocompare: { btn: 'ni-zan-tokocompare', tabs: [['tokocompare', 'Perbandingan Toko']] },   // 1 halaman → tanpa tab bar (sama pola kayak 'setting')
    smartroas: { btn: 'ni-zan-smartroas', tabs: [['smartroas', 'Smart ROAS']] },   // [3 Des 2026] mesin Smart Price-ROAS Burhanmology, datanya otomatis dari Rekap/Setting/Channel, 1 halaman → tanpa tab bar
    proyeksi: { btn: 'ni-zan-proyeksi', tabs: [['proyeksiharga', 'Proyeksi Harga']] },   // [14 Nov 2026] halaman baru, 1 halaman → tanpa tab bar
    bcg:      { btn: 'ni-zan-bcg',      tabs: [['pricelist', 'Price List'], ['pricelistall', 'Semua Produk'], ['checkadmin', 'Check Admin']] },   // [14 Nov 2026] Proyeksi Harga yang lama (cluster Star/Cash Cow/Question Mark/Dog = matriks BCG) diganti nama jadi BCG
    setting:  { btn: 'ni-zan-setting',  tabs: [['setting', 'Setting Analisis']] }   // 1 halaman → tanpa tab bar
  };
  var GROUP_ORDER = ['tokocompare', 'rasio', 'proyeksi', 'smartroas', 'bcg', 'setting'];
  var lastTab = { tokocompare: 'tokocompare', rasio: 'hasil', proyeksi: 'proyeksiharga', smartroas: 'smartroas', bcg: 'pricelist', setting: 'setting' };  // tab terakhir per sub-menu
  var curGroup = null;   // sub-menu yang sedang tampil
  var curPage = null;    // halaman Analisis yang sedang tampil (kunci data-page)

  // ── Mode HP ──────────────────────────────────────────────────
  // HP = layar sentuh utama (hover:none + pointer:coarse) & lebar <= 1024px. Laptop (mouse/touchpad, termasuk laptop layar sentuh) &
  // jendela browser laptop yang dikecilkan TIDAK kena, karena pointer utamanya 'fine'.
  var PHONE_MQ = '(hover: none) and (pointer: coarse) and (max-width: 1024px)';
  // Halaman yang boleh tampil di HP. [21 Sep 2026] sempat cuma RKS Overview & RKS Mingguan, lalu semua halaman dikembalikan (permintaan user).
  // Kalau nanti ada halaman yang mau disembunyikan lagi di HP: cukup buang kuncinya dari daftar ini (tab, sidebar, & pengalihan ikut otomatis).
  var PHONE_PAGES = ['hasil', 'rekap', 'hpp', 'hasilM', 'hasilP', 'rekapM', 'checkadmin', 'pricelist', 'pricelistall', 'proyeksiharga', 'smartroas', 'setting', 'tokocompare'];
  var PHONE_HOME = 'hasil';                // halaman tujuan kalau HP kebetulan mendarat di halaman yang tidak diizinkan
  var phoneMq = (window.matchMedia ? window.matchMedia(PHONE_MQ) : null);
  function isPhone() { return !!(phoneMq && phoneMq.matches); }
  function phoneOk(page) { return PHONE_PAGES.indexOf(page) >= 0; }
  function phoneSidebarCss() {
    var hide = [];
    for (var gi = 0; gi < GROUP_ORDER.length; gi++) {
      var gk = GROUP_ORDER[gi], any = false, tb = GROUPS[gk].tabs;
      for (var ti = 0; ti < tb.length; ti++) { if (phoneOk(tb[ti][0])) { any = true; break; } }
      if (!any) hide.push('#' + GROUPS[gk].btn);
    }
    return hide.length ? '@media ' + PHONE_MQ + '{' + hide.join(',') + '{display:none !important;}}' : '';
  }
  function tabsOf(group) {
    // [29 Sep 2026] elemen ke-4 (t[3]) = tab khusus HP: di laptop tidak dirender (HPP Produk pindah jadi tombol di samping "Data Toko"), di HP tetap tab karena tombol Data Toko disembunyikan di HP
    var all = GROUPS[group].tabs.filter(function (t) { return !t[2] && !(t[3] && !isPhone()); });   // buang entri noTab (t[2] truthy) — tetap ada di GROUPS buat groupOf, tapi tidak dirender sebagai tab
    if (!isPhone()) return all;
    return all.filter(function (t) { return phoneOk(t[0]); });
  }

  function groupOf(page) {
    for (var i = 0; i < GROUP_ORDER.length; i++) {
      var tabs = GROUPS[GROUP_ORDER[i]].tabs;
      for (var j = 0; j < tabs.length; j++) { if (tabs[j][0] === page) return GROUP_ORDER[i]; }
    }
    return null;
  }

  // ── CSS full-height (pola yang sama dengan halaman full-height lain, tapi self-contained) ──
  var st = document.createElement('style');
  st.id = 'analisis-styles';
  st.textContent =
    '#page-analisis{padding:0;position:relative;}' +
    '#page-analisis.active{display:-webkit-flex !important;display:flex !important;-webkit-flex-direction:column;flex-direction:column;-webkit-flex:1 1 0;flex:1 1 0;min-height:0;}' +
    // visibility (bukan display:none) — iframe display:none gak di-layout di Safari/Firefox, hitungan ukuran di dalam Analisis bisa salah
    '#analisis-frame{-webkit-flex:1 1 0;flex:1 1 0;min-height:0;width:100%;border:0;display:block;background:#F0F0F0;visibility:hidden;}' +
    '#analisis-frame.ready{visibility:visible;}' +
    '#analisis-loading{position:absolute;left:0;top:0;padding:16px;font-size:13px;color:var(--ink3);}' +
    // ── Tab bar (gaya tab Gadag: teks bold, aktif = hijau + garis bawah). Warna dikunci terang biar nyatu sama isi Analisis (#F0F0F0) ──
    '#analisis-tabs{display:none;-webkit-flex:none;flex:none;align-items:flex-end;gap:20px;padding:10px 16px 0;background:#F0F0F0;border-bottom:1px solid #D9D9D9;overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch;scrollbar-width:none;}' +
    '#analisis-tabs::-webkit-scrollbar{display:none;}' +
    '#analisis-tabs.zan-tabs-right .zan-tab-btn:first-child{margin-left:auto;}' +   // margin-left:auto (bukan justify-content:flex-end) supaya tab paling kiri tetap bisa di-scroll kalau jendela sempit
    // [29 Sep 2026] mode tombol (laptop, grup Rasio Keuangan): tab jadi tombol kotak ukuran proper (setara tombol Data Toko), aktif = hijau penuh
    '#analisis-tabs.zan-tabs-right{align-items:center;gap:10px;padding:10px 16px;}' +
    '#analisis-tabs.zan-tabs-right .zan-tab-btn{padding:10px 18px;font-size:13px;line-height:1.2;font-weight:700;color:#1B1E24;opacity:1;background:#E2E2E2;border:1px solid #1B1E24;border-radius:4px;}' +
    '#analisis-tabs.zan-tabs-right .zan-tab-btn:hover{background:#D0D0D0;opacity:1;}' +
    '#analisis-tabs.zan-tabs-right .zan-tab-btn.active{background:#156b3c;color:#fff;border-color:#156b3c;opacity:1;}' +
    '#page-analisis.zan-tabs-btnmode #analisis-loading{top:68px;}' +
    '#page-analisis.zan-has-tabs #analisis-tabs{display:flex;}' +
    '#page-analisis.zan-has-tabs #analisis-loading{top:44px;}' +
    '.zan-tab-btn{-webkit-flex:none;flex:none;background:none;border:none;border-bottom:2px solid transparent;padding:4px 1px 8px;font-family:var(--f);font-size:13px;font-weight:700;color:#1B1E24;opacity:.6;cursor:pointer;white-space:nowrap;transition:opacity .15s ease,border-color .15s ease;}' +
    '.zan-tab-btn:hover{opacity:.9;}' +
    '.zan-tab-btn.active{opacity:1;color:#156b3c;border-bottom-color:#156b3c;}' +
    // HP: sub-menu yang SEMUA halamannya tidak ada di PHONE_PAGES disembunyikan (sekarang tidak ada). Media query-nya HARUS sama dengan PHONE_MQ.
    phoneSidebarCss();
  document.head.appendChild(st);

  pageEl.innerHTML =
    '<div id="analisis-tabs"></div>' +
    '<div id="analisis-loading">Memuat Zenoot Analisis…</div>' +
    '<iframe id="analisis-frame" title="Zenoot Analisis" allow="clipboard-write"></iframe>';

  var frame = document.getElementById('analisis-frame');
  var loading = document.getElementById('analisis-loading');
  var tabsEl = document.getElementById('analisis-tabs');
  var srcSet = false;
  var ready = false;        // iframe sudah selesai boot (kirim 'analisis:ready')
  var pendingPage = null;   // halaman Analisis yang diminta dari menu zenOt
  var obs = null;           // MutationObserver di nav iframe

  // ── CSS mode HP (di-inject ke DALAM iframe; semua selector diawali html.zan-phone → tanpa class itu = tidak ada efek sama sekali) ──
  // Yang diatur: (1) tombol/panel eksekusi (upload, simpan, export, hapus, edit, kelola toko) disembunyikan, (2) layout 1 kolom dengan
  // scroll normal (aturan "1 layar penuh" laptop dimatikan), (3) header ringkas: judul kotak disembunyikan (sudah ada di tab), sisa pemilih toko.
  // penyusun selector: satu aturan → dua halaman (RKS Overview #hasilWrap/#page-hasil  &  RKS Mingguan #hasilWrapM/#page-hasilM)
  // [30 Sep 2026] + Proyeksi RKS (#hasilWrapP/#page-hasilP): aturan yang sama otomatis berlaku juga di halaman Proyeksi HP.
  function hw(rest, body) { return 'html.zan-phone #hasilWrap' + rest + ',html.zan-phone #hasilWrapM' + rest.replace(/#hasilWrap\b/g, '#hasilWrapM') + ',html.zan-phone #hasilWrapP' + rest.replace(/#hasilWrap\b/g, '#hasilWrapP') + '{' + body + '}'; }
  function pg(rest, body) { return 'html.zan-phone #page-hasil' + rest + ',html.zan-phone #page-hasilM' + rest + ',html.zan-phone #page-hasilP' + rest + '{' + body + '}'; }
  var PHONE_CSS = [
    'html.zan-phone body{display:block;min-height:0;}',
    'html.zan-phone.embed #main{display:block;padding:0 12px 24px;}',
    // ══ Header satu baris: [Data saat ini ▾] kiri + pemilih toko kanan (judul halaman sudah ada di tab) ══
    'html.zan-phone.embed #storeTopbar{height:56px;min-height:56px;box-sizing:border-box;margin:0 -12px 10px -12px;padding:8px 12px;}',
    'html.zan-phone #storeTopbar .page-title-bar{display:none;}',
    'html.zan-phone #storeTopbar .store-badge{flex:1 1 auto;min-width:0;height:40px;box-sizing:border-box;color:#000;}',
    'html.zan-phone #storeTopbar .store-badge .store-name{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#000;}',
    'html.zan-phone #storeTopbar .store-badge .caret{margin-left:auto;color:#000;}',
    // [30 Sep 2026] nama toko jangan kepotong: badge lebih lebar (tombol bulan/periode 30%->25%, jarak 5%->3%) + font/padding/jarak badge dirampingkan. Berlaku sama di RKS Overview, Mingguan & Proyeksi.
    'html.zan-phone #storeTopbar .store-badge{padding:8px 10px 8px 10px;gap:6px;}',
    'html.zan-phone #storeTopbar .store-badge .store-name{font-size:14px;letter-spacing:-.3px;}',
    // di RKS Overview badge toko bergeser ke kanan, tombol bulan (fixed, di atas topbar) menempati sisi kiri baris yang sama
    // [23 Sep 2026] lebar dibuat proporsi tetap dari lebar baris beneran (100vw dikurangi padding topbar 24px, lihat #storeTopbar.embed di atas):
    // tombol bulan 30%, jarak 5%, badge toko sisanya (flex:1 1 auto otomatis ngisi 65%) — sebelumnya vw+8px flat, kurang presisi & badge kepotong
    'html.zan-phone[data-zan-page="hasil"] #storeTopbar .store-badge{margin-left:calc((100vw - 24px) * .28);}',
    'html.zan-phone #btnHasilMonth{position:fixed;top:8px;left:12px;width:calc((100vw - 24px) * .25);height:40px;box-sizing:border-box;z-index:30;display:flex;align-items:center;justify-content:space-between;gap:6px;padding:0 8px;color:#000;font-size:12.5px;font-weight:700;white-space:nowrap;}',
    'html.zan-phone #btnHasilMonth:not(.active){background:var(--title-bg);border:1px solid var(--ink);border-radius:4px;}',
    'html.zan-phone #btnHasilMonth *{color:#000;}',
    // tombol & panel eksekusi → hilang di HP
    'html.zan-phone #btnToggleDataTokoPanel,html.zan-phone #btnToggleDataTokoPanelM,html.zan-phone #btnSimpanRekap,html.zan-phone #btnSimpanRekapM,',
    // [21 Sep 2026] tombol PDF header (Overview & Mingguan) disembunyikan di HP; diganti tombol ikon .zan-pdf-btn sejajar kartu Net Income (lihat ensurePdfBtn)
    'html.zan-phone #btnExportPDF,html.zan-phone #btnExportPDFM{display:none !important;}',
    // [30 Sep 2026] Proyeksi RKS di HP: tombol eksekusi (Data Toko, Simpan, Export PDF header, Lihat Rekap Proyeksi) disembunyikan — sama seperti Overview/Mingguan
    'html.zan-phone #btnToggleDataTokoPanelP,html.zan-phone #btnSimpanRekapP,html.zan-phone #btnExportPDFP,html.zan-phone #btnGotoRekapP{display:none !important;}',
    'html.zan-phone .rks-datatoko-panel,html.zan-phone #tokoSetupCard{display:none !important;}',
    'html.zan-phone #page-hasilM .page-head > .toolbar:first-child,html.zan-phone #page-hasilP .page-head > .toolbar:first-child,html.zan-phone #page-hasil .page-head > .toolbar:first-child{display:none !important;}',
    'html.zan-phone #page-hasil .page-head,html.zan-phone #page-hasilM .page-head,html.zan-phone #page-hasilP .page-head{margin:0;padding:0;height:0;min-height:0;}',
    'html.zan-phone #page-hasil .page-head .toolbar,html.zan-phone #page-hasilM .page-head .toolbar,html.zan-phone #page-hasilP .page-head .toolbar{margin:0;}',
    // [23 Sep 2026] RKS Overview & RKS Mingguan di HP: dulu ketinggian halaman cuma sebesar konten (flex:1 gak ngefek krn parent #main jadi display:block di embed HP),
    // jadi kalau kriteria dikit nyisa ruang kosong nge-gantung di bawah. Sekarang di-flat kayak Rekap/Perbandingan Toko: tinggi eksplisit 1 layar penuh (100vh - 66px topbar),
    // .rks-shell & #hasilWrap yang udah flex:1 (rule generik di atas) otomatis ngisi turun sampai bawah, hrow-list (justify-content:space-around) yang narik jarak antar barisnya.
    'html.zan-phone #page-hasil.active,html.zan-phone #page-hasilM.active,html.zan-phone #page-hasilP.active{display:flex;flex-direction:column;flex:none;height:calc(100vh - 66px);min-height:0;margin-bottom:0;}',
    // [21 Sep 2026] RKS Mingguan di HP: satu baris header [Periode ▾] kiri + [Toko ▾] tengah + [PDF] kanan (tombol periode & PDF melayang di atas topbar, sama polanya dengan tombol bulan RKS Overview)
    // [23 Sep 2026] proporsi tetap sama kayak #btnHasilMonth di atas: tombol periode 30% dari lebar baris
    'html.zan-phone #btnHasilPeriodM{position:fixed;top:8px;left:12px;width:calc((100vw - 24px) * .25);height:40px;box-sizing:border-box;z-index:30;display:flex;align-items:center;justify-content:space-between;gap:6px;padding:0 8px;color:#000;font-size:12.5px;font-weight:700;white-space:nowrap;}',
    'html.zan-phone #btnHasilPeriodM:not(.active){background:var(--title-bg);border:1px solid var(--ink);border-radius:4px;}',
    'html.zan-phone #btnHasilPeriodM *{color:#000;}',
    'html.zan-phone #btnHasilPeriodM #hasilPeriodLabelM{min-width:0;overflow:hidden;text-overflow:ellipsis;}',
    'html.zan-phone #btnHasilPeriodM .hp-full{display:none;}',
    'html.zan-phone #btnHasilPeriodM .hp-short{display:inline;}',
    // [21 Sep 2026] margin-right badge toko 56px -> 0 (tombol PDF sudah tidak ada di header)
    // [23 Sep 2026] ikut proporsi tombol periode baru: margin-left 35% (30% lebar tombol + 5% jarak), badge sisanya 65%
    'html.zan-phone[data-zan-page="hasilM"] #storeTopbar .store-badge{margin-left:calc((100vw - 24px) * .28);margin-right:0;}',
    // [30 Sep 2026] Proyeksi RKS di HP: header [Bulan ▾][Toko ▾] — persis pola RKS Overview (bulan) & RKS Mingguan (periode), proporsi 30% / 5% / 65%
    'html.zan-phone #btnHasilPeriodP{position:fixed;top:8px;left:12px;width:calc((100vw - 24px) * .25);height:40px;box-sizing:border-box;z-index:30;display:flex;align-items:center;justify-content:space-between;gap:6px;padding:0 8px;color:#000;font-size:12.5px;font-weight:700;white-space:nowrap;}',
    'html.zan-phone #btnHasilPeriodP:not(.active){background:var(--title-bg);border:1px solid var(--ink);border-radius:4px;}',
    'html.zan-phone #btnHasilPeriodP *{color:#000;}',
    'html.zan-phone #btnHasilPeriodP #hasilPeriodLabelP{min-width:0;overflow:hidden;text-overflow:ellipsis;}',
    'html.zan-phone #btnHasilPeriodP .hp-full{display:none;}',
    'html.zan-phone #btnHasilPeriodP .hp-short{display:inline;}',
    'html.zan-phone[data-zan-page="hasilP"] #storeTopbar .store-badge{margin-left:calc((100vw - 24px) * .28);margin-right:0;}',
    // pemilih toko (popover): ganti toko boleh, tambah/ubah nama/hapus toko tidak
    'html.zan-phone .toko-pop{width:min(290px,calc(100vw - 16px));}',
    // [21 Sep 2026] popup pilih bulan/minggu: posisinya dari JS = nempel ke tombol (miring ke kiri di HP) → di HP dipaksa tepat di tengah layar
    'html.zan-phone .mp-pop{left:50% !important;right:auto !important;transform:translateX(-50%);width:min(300px,calc(100vw - 24px));max-height:calc(100vh - 90px);overflow-y:auto;}',
    'html.zan-phone .toko-pop .tk-act,html.zan-phone .toko-pop .toko-add,html.zan-phone .toko-pop .toko-sep,html.zan-phone .toko-pop .toko-sep + .toko-item{display:none !important;}',

    // ══ RKS Overview & RKS Mingguan — pola halaman Hutang: minicard di atas (bisa di-minimize), tabel di bawah bisa digeser ● ● ══
    // rantai tinggi: halaman = 1 layar (tanpa scroll halaman); yang scroll cuma isi tabel
    pg('.active', 'display:flex;flex-direction:column;flex:none;height:calc(100vh - 66px);min-height:0;margin-bottom:0;'),
    // kotak Ringkasan/Rasio habis sampai ujung bawah layar (tanpa jarak menggantung): padding bawah #main dibuang di dua halaman ini
    'html.zan-phone.embed[data-zan-page="hasil"] #main,html.zan-phone.embed[data-zan-page="hasilM"] #main,html.zan-phone.embed[data-zan-page="hasilP"] #main{padding-bottom:0;}',
    pg(' .rks-shell', 'display:flex;flex:1 1 auto;min-height:0;gap:0;'),
    hw('', 'display:flex;flex-direction:column;flex:1 1 auto;height:100%;min-width:0;min-height:0;'),
    // minicard: tanpa kotak pembungkus "Overview"; 2 kolom; Net Income lebar penuh; Rasio Laba kiri, Laba/Rugi kanan
    hw(' > .card:first-child', 'flex:0 0 auto;background:transparent;border:0;box-shadow:none;padding:0;margin:0 0 8px 0;overflow:hidden;max-height:300px;opacity:1;transition:max-height .28s cubic-bezier(.4,0,.2,1),opacity .22s ease,margin .28s ease;'),
    hw('.zan-mini > .card:first-child', 'max-height:0 !important;opacity:0;margin-bottom:0 !important;pointer-events:none;'),
    hw(' > .card:first-child h3', 'display:none;'),
    hw(' > .card:first-child > div:first-child', 'margin:0 !important;padding:0 2px;gap:0 10px !important;'),
    hw(' > .card:first-child > div:first-child > *', 'margin-bottom:6px;'),
    hw(' .stat-grid', 'grid-template-columns:1fr 1fr !important;gap:8px !important;margin:0 !important;'),
    hw(' .stat-card:nth-child(1)', 'grid-column:1 / -1;'),
    hw(' .stat-card:nth-child(3)', 'order:1;'),
    hw(' .stat-card:nth-child(2)', 'order:2;'),
    hw(' .stat-card', 'padding:8px 12px;min-width:0;border-radius:10px;'),
    hw(' .stat-card .stat-label', 'font-size:11px;margin-bottom:3px;'),
    hw(' .stat-card .stat-value', 'font-size:17px;line-height:1.15;overflow-wrap:anywhere;'),
    // [21 Sep 2026] Tombol PDF (ikon saja) sejajar di KIRI kartu Net Income, RKS Overview & RKS Mingguan. Tombolnya dibuat ensurePdfBtn() (JS) & ditaruh di dalam .stat-grid;
    // kartu Net Income digeser 52px ke kanan (margin-left) dan tombol menempati ruang kosong itu di baris yang sama (tinggi otomatis ikut kartu Net Income).
    // Rule dasar TANPA prefix html.zan-phone = tersembunyi, supaya kalau layar berubah HP -> laptop (mis. tablet diputar) tombolnya tidak nongol di laptop.
    '.zan-pdf-btn{display:none;}',
    hw(' .stat-grid.zan-has-pdf .stat-card:nth-child(1)', 'grid-column:1 / -1;grid-row:1;margin-left:52px;'),
    hw(' .zan-pdf-btn', 'display:flex;align-items:center;justify-content:center;grid-column:1;grid-row:1;justify-self:start;align-self:stretch;width:44px;min-height:44px;box-sizing:border-box;padding:0;margin:0;background:var(--panel,#fff);border:1px solid var(--line,#D9D9D9);border-radius:10px;box-shadow:var(--shadow);cursor:pointer;-webkit-tap-highlight-color:transparent;'),
    hw(' .zan-pdf-btn:active', 'background:var(--title-bg,#E4E4E4);'),
    hw(' .zan-pdf-btn svg', 'width:26px;height:30px;display:block;pointer-events:none;'),
    // [21 Sep 2026] Kartu Net Income jadi 1 baris: label kiri, nilai IDR kanan (sebelumnya label di atas, nilai di bawah). Kartu Rasio Laba & Laba/Rugi tetap 2 baris.
    hw(' .stat-card:nth-child(1)', 'display:flex;align-items:center;justify-content:space-between;gap:10px;'),
    hw(' .stat-card:nth-child(1) .stat-label', 'margin:0;white-space:nowrap;'),
    hw(' .stat-card:nth-child(1) .stat-value', 'white-space:nowrap;text-align:right;'),
    // tabel: zona geser horizontal (Ringkasan ↔ Rasio), tiap slide = 1 kartu selebar layar
    hw(' .hasil-grid', 'display:flex;flex-direction:row;align-items:stretch;flex:1 1 0;min-height:0;gap:10px;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain;scrollbar-width:none;'),
    hw(' .hasil-grid::-webkit-scrollbar', 'display:none;'),
    hw(' .hasil-grid > .card', 'flex:0 0 100%;min-width:0;box-sizing:border-box;scroll-snap-align:start;scroll-snap-stop:always;display:flex;flex-direction:column;min-height:0;margin:0 !important;padding:12px;'),
    hw(' .hasil-grid > .card h3', 'flex:0 0 auto;position:relative;font-size:15px;padding:6px 64px 6px 10px;margin-bottom:6px;'),
    // indikator ● ● di kanan judul (slide ini = titik hitam, slide lain = abu-abu) — murni CSS
    hw(' .hasil-grid > .card h3::after', 'content:"";position:absolute;right:12px;top:50%;width:22px;height:8px;margin-top:-4px;background-repeat:no-repeat;background-size:8px 8px;'),
    hw(' .hasil-grid > .card:nth-child(1) h3::after', 'background-image:radial-gradient(circle,#000 3.5px,transparent 4px),radial-gradient(circle,#BDBDBD 3.5px,transparent 4px);background-position:0 0,14px 0;'),
    hw(' .hasil-grid > .card:nth-child(2) h3::after', 'background-image:radial-gradient(circle,#BDBDBD 3.5px,transparent 4px),radial-gradient(circle,#000 3.5px,transparent 4px);background-position:0 0,14px 0;'),
    // baris angka: label kiri, nilai kanan; hanya baris yang scroll di dalam kartu; keterangan rumus disembunyikan
    hw(' .hasil-grid > .card .hrow-list', 'flex:1 1 0;min-height:0;overflow-y:auto;display:block;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;'),
    hw(' .hrow', 'padding:9px 0;gap:10px;'),
    hw(' .hrow .lbl', 'font-size:13px;flex:1 1 auto;min-width:0;'),
    hw(' .hrow .lbl .ket', 'display:none;'),
    hw(' .hrow .val', 'font-size:14.5px;'),
    // baris Net Income / Laba-Rugi (nilai + persen): ditumpuk, bukan berdesakan di samping label
    hw(' .hrow .val[style*="display:flex"]', 'flex-direction:column;align-items:flex-end;gap:1px !important;'),
    // NET INCOME & LABA/RUGI ada di dua slide: Ringkasan = nominal (IDR), Rasio = persen (baris salinan diberi class .zan-dup oleh dupRows())
    hw(' .hasil-grid > .card:nth-child(1) .zan-dup .val > span:nth-child(2)', 'display:none;'),
    hw(' .hasil-grid > .card:nth-child(2) .hrow .val[style*="display:flex"] > span:nth-child(1)', 'display:none;'),
    hw(' .hasil-grid > .card:nth-child(2) .hrow .val[style*="display:flex"] > span:nth-child(2)', 'font-size:inherit !important;'),
    // WARNA: semua teks hitam; hanya angka negatif yang merah (class .zan-neg dipasang otomatis oleh markNeg())
    hw(' .stat-label,html.zan-phone #hasilWrap .stat-value,html.zan-phone #hasilWrap .hrow .lbl,html.zan-phone #hasilWrap .hrow .val,html.zan-phone #hasilWrap .hrow .val *,html.zan-phone #hasilWrap h3,html.zan-phone #hasilWrap .hasil-src-badge', 'color:#000 !important;'),
    hw(' > .card:first-child > div:first-child > span:not([style*="var(--bad)"])', 'color:#000 !important;'),
    hw(' .zan-neg.zan-neg.zan-neg', 'color:var(--bad) !important;'),
    // teks yang menyuruh upload / klik "Data Toko" → ganti dengan penjelasan yang masuk akal di HP
    'html.zan-phone #page-hasil footer.note.status-warn,html.zan-phone #page-hasilM footer.note.status-warn,html.zan-phone #page-hasilP footer.note.status-warn{font-size:0;}',
    'html.zan-phone #page-hasil footer.note.status-warn::after,html.zan-phone #page-hasilM footer.note.status-warn::after,html.zan-phone #page-hasilP footer.note.status-warn::after{content:"\\26A0  Data Income & Iklan belum lengkap \\2014  lengkapi dari laptop biar rasio kehitung.";display:block;font-size:12px;}',
    'html.zan-phone #hasilWrap .empty-state,html.zan-phone #hasilWrapM .empty-state,html.zan-phone #hasilWrapP .empty-state{font-size:0;padding:36px 16px;}',
    'html.zan-phone #hasilWrap .empty-state::after,html.zan-phone #hasilWrapM .empty-state::after,html.zan-phone #hasilWrapP .empty-state::after{content:"Belum ada data. Upload data dilakukan dari laptop.";display:block;font-size:13px;}',

    // ══ [30 Sep 2026] Proyeksi RKS (HP) — pola sama dgn Overview/Mingguan, plus 1 hal khusus: tiap baris punya 2 nilai (SAAT INI + PERKIRAAN AKHIR BULAN).
    // Di HP nilai ditumpuk: SAAT INI besar di atas, "Akhir bulan: ..." kecil di bawahnya (sama gaya dgn subteks di minicard). Baris header pv-head disembunyikan.
    // Baris yang nilai akhir bulannya = nilai saat ini (rasio, AOV, ROAS, dst) dikasih class .zan-same oleh markPv() & bagian akhir bulannya disembunyikan (biar gak dobel).
    'html.zan-phone #hasilWrapP .hrow.pv-head{display:none;}',
    'html.zan-phone #hasilWrapP .hrow .val.dual{display:flex;flex-direction:column;align-items:flex-end;justify-content:center;gap:1px;}',
    'html.zan-phone #hasilWrapP .hrow .val.dual .pv-now{min-width:0;text-align:right;}',
    'html.zan-phone #hasilWrapP .hrow .val.dual .pv-est{min-width:0;text-align:right;font-size:11.5px;font-weight:600;}',
    // warna abu-abu sengaja selevel (bukan lebih tinggi dari) aturan hitam di atas & LEBIH RENDAH dari .zan-neg -> nilai akhir bulan negatif tetap merah
    'html.zan-phone #hasilWrapP .val > .pv-est{color:#6B6B6B !important;}',
    'html.zan-phone #hasilWrapP .hrow .val.dual .pv-est::before{content:"Akhir bulan: ";}',
    'html.zan-phone #hasilWrapP .hrow .val.dual .pv-est.zan-same{display:none;}',
    // NET INCOME & LABA/RUGI: salinan di Ringkasan (dupRowsP) tetap menampilkan "Akhir bulan"; aslinya di kartu Rasio disembunyikan (nominalnya sudah pindah ke Ringkasan)
    'html.zan-phone #hasilWrapP .hasil-grid > .card:nth-child(1) .zan-dup .val > .pv-est:not(.zan-same){display:block !important;}',
    'html.zan-phone #hasilWrapP .hasil-grid > .card:nth-child(2) .hrow.zan-orig{display:none;}',
    // minicard Net Income (1 baris: label kiri, nilai kanan) — subteks "Akhir bulan: ..." turun ke baris kedua selebar kartu
    'html.zan-phone #hasilWrapP .stat-card:nth-child(1){flex-wrap:wrap;row-gap:2px;}',
    'html.zan-phone #hasilWrapP .stat-card:nth-child(1) > :nth-child(n+3){flex:0 0 100%;margin-top:0 !important;}',
    'html.zan-phone #hasilWrapP .stat-card > :nth-child(n+3){font-size:11px !important;margin-top:1px !important;}',

    // ══ Teks yang menunjuk tombol/kolom khusus laptop → diganti kalimat yang masuk akal di HP (teks aslinya disembunyikan lewat font-size:0) ══
    // [23 Sep 2026] HPP Produk di HP: tabel dipadatkan jadi 3 kolom (SKU Induk, Nama Variasi, HPP) — Nama Produk & Nomor Referensi SKU
    // disembunyikan (kepanjangan buat layar sempit, isinya juga sudah terwakili SKU Induk+Variasi). Kelasnya ditambahkan di renderHPP() (analisis.html).
    'html.zan-phone #page-hpp .hpp-col-namaproduk,html.zan-phone #page-hpp .hpp-col-nomorref{display:none;}',
    'html.zan-phone #page-hpp .empty-state{font-size:0;}',
    'html.zan-phone #page-hpp .empty-state::after{content:"Belum ada data. Upload data dilakukan dari laptop.";display:block;font-size:13px;}',
    'html.zan-phone #page-checkadmin td[colspan="7"]{font-size:0;}',
    'html.zan-phone #page-checkadmin td[colspan="7"]::after{content:"Belum ada data \\2014  paste di kotak atas, lalu klik Parse & Hitung.";display:block;font-size:13px;}',
    'html.zan-phone .rekap-empty-note{font-size:0;}',
    'html.zan-phone .rekap-empty-note::after{content:"Belum ada data tersimpan di sini. Simpan ke Rekap dilakukan dari laptop.";display:block;font-size:12.5px;}',

    // ══ Perbandingan Toko (Data & Tren): layout full-height "flat" ala RKS Overview dipasang langsung di analisis.html sendiri
    // (halaman ini sejak awal punya CSS HP-nya sendiri di dalam analisis.html, lihat @media (max-width:600px) di sana — bukan lewat file INI).
    // Cuma padding bawah #main yang perlu ditimpa di sini (sama pola kayak hasil/hasilM/rekap/rekapM) biar card gak nge-gantung dgn jarak kosong di ujung bawah layar.
    'html.zan-phone.embed[data-zan-page="tokocompare"] #main{padding-bottom:0;}',

    // ══ Halaman lain (dikembalikan ke HP 21 Sep 2026): aturan umum biar tidak melebar keluar layar & tidak kejepit "1 layar penuh" laptop ══
    'html.zan-phone .card{padding:14px 12px;}',
    'html.zan-phone .page-head{flex-wrap:wrap;gap:8px;}',
    'html.zan-phone .stat-grid{grid-template-columns:1fr 1fr !important;gap:8px;}',
    'html.zan-phone .ca-table{display:block;max-width:100%;overflow-x:auto;}',
    // HPP Produk & Check Admin: kolom kiri-kanan ditumpuk (panel input/paste di atas, hasil di bawah)
    'html.zan-phone .hpp-layout{display:flex;flex-direction:column;gap:12px;}',
    'html.zan-phone .hpp-uploads{width:100%;flex:none;order:-1;}',
    'html.zan-phone .hpp-main{width:100%;flex:none;}',
    // [27 Okt 2026] Price List (satu-satunya metode Proyeksi Harga, by GPM): HP mengalir biasa; tabel 8 kolom digeser ke samping di dalam kartunya (bukan melebarkan halaman)
    'html.zan-phone #page-pricelist.active{display:flex;flex-direction:column;height:auto;min-height:0;gap:12px;}',
    'html.zan-phone #pricelistParams{order:-1;flex:none;width:auto;overflow:visible;}',
    'html.zan-phone #priceListCard-pricelist{display:block;flex:none;}',
    'html.zan-phone #page-pricelistall.active{display:block;height:auto;min-height:0;}',
    'html.zan-phone #priceListAllCard{display:block;flex:none;}',
    'html.zan-phone .pricelist-scroll{max-height:none;overflow-x:auto;}',
    'html.zan-phone #priceListCard-pricelist .ca-table,html.zan-phone #priceListAllCard .ca-table{display:table;width:100%;min-width:640px;}',
    'html.zan-phone #priceListCard-pricelist .ca-table th,html.zan-phone #priceListCard-pricelist .ca-table td,html.zan-phone #priceListAllCard .ca-table th,html.zan-phone #priceListAllCard .ca-table td{padding:10px 8px;font-size:12.5px;white-space:nowrap;}',

    // ══ Rekap & Rekap Mingguan: tabel dipadatkan, kolom Kriteria nempel di kiri (sticky), header beku, isi scroll DI DALAM kartu ══
    // [21 Sep 2026] tinggi halaman = 100vh - topbar (66px), sama seperti RKS Overview; padding bawah #main dibuang → kartu tabel habis sampai ujung bawah layar
    'html.zan-phone #page-rekap.active,html.zan-phone #page-rekapM.active{display:flex;flex-direction:column;flex:none;height:calc(100vh - 66px);min-height:0;margin-bottom:0;}',
    'html.zan-phone.embed[data-zan-page="rekap"] #main,html.zan-phone.embed[data-zan-page="rekapM"] #main{padding-bottom:0;}',
    // ══ Setting Analisis (HP) — [24 Sep 2026] 1 layar penuh tanpa scroll: kartu toko ditarik sampai bawah, font dibesarin (isi CSS-nya di analisis.html blok "Setting") ══
    // tinggi halaman = 100vh - topbar (66px) - jarak bawah 12px (samain jarak kiri-kanan); padding bawah #main HP diganti 24px -> 12px biar pas
    'html.zan-phone.embed #page-setting.active{flex:none;height:calc(100vh - 78px);margin-bottom:0;}',
    'html.zan-phone.embed[data-zan-page="setting"] #main{padding-bottom:12px;}',
    'html.zan-phone #page-rekap .page-head,html.zan-phone #page-rekapM .page-head{justify-content:flex-start;margin-bottom:8px;}',
    // "Pilih data" = alur hapus data → eksekusi, cuma di laptop
    'html.zan-phone #btnRekapSelect,html.zan-phone #btnRekapSelectM,html.zan-phone .rekap-selectbar{display:none !important;}',
    'html.zan-phone .rekap-card{padding:2px;}',
    'html.zan-phone :is(#rekapWrap,#rekapWrapM) > .rekap-card{margin-bottom:0;}',
    'html.zan-phone :is(#rekapWrap,#rekapWrapM) .rekap-table{font-size:13px;}',
    'html.zan-phone :is(#rekapWrap,#rekapWrapM) .rekap-table.rekap-12 th,html.zan-phone :is(#rekapWrap,#rekapWrapM) .rekap-table.rekap-12 td{padding:8px 7px;}',
    'html.zan-phone :is(#page-rekap,#page-rekapM) .rekap-table thead th{font-size:12px;letter-spacing:0;}',
    'html.zan-phone :is(#page-rekap,#page-rekapM) .rekap-wk-name{font-size:12px;}',
    'html.zan-phone :is(#page-rekap,#page-rekapM) .rekap-wk-range{font-size:11px;}',
    // lebar kolom (asli di-set inline dalam em oleh analisis.html → ditimpa pakai !important; cocok lewat nilai em-nya)
    'html.zan-phone .rekap-table.rekap-12 col{width:108px !important;}',
    'html.zan-phone .rekap-table.rekap-12 col[style*="4.2em"]{width:44px !important;}',
    'html.zan-phone .rekap-table.rekap-12 col[style*="7.5em"]{width:72px !important;}',
    'html.zan-phone .rekap-table.rekap-12 col:first-child{width:108px !important;}',
    // kolom Kriteria: nempel kiri saat digeser ke samping, teks boleh 2 baris, tombol mode (bulan / ⇄) disembunyikan
    'html.zan-phone :is(#page-rekap,#page-rekapM) .rekap-table.rekap-12 td.rekap-kriteria,html.zan-phone :is(#page-rekap,#page-rekapM) .rekap-table.rekap-12 th.rekap-kriteria{position:sticky;left:0;min-width:0;padding-left:8px;white-space:normal;line-height:1.2;}',
    'html.zan-phone :is(#page-rekap,#page-rekapM) .rekap-table.rekap-12 td.rekap-kriteria{z-index:2;font-size:12px;box-shadow:1px 0 0 var(--line);}',
    // [21 Sep 2026] tombol mode di header Kriteria DIMUNCULKAN LAGI di HP: [bulan/minggu ▾] = pilih patokan, [⇄] = ganti tampilan (Anual/Average/Sum ↔ 3 bulan terakhir; Rekap bulanan ada siklus ke-3 Full Jan–Des)
    'html.zan-phone :is(#page-rekap,#page-rekapM) .rekap-kr-wrap{flex-direction:column;align-items:flex-start;gap:4px;}',
    'html.zan-phone :is(#page-rekap,#page-rekapM) .rekap-kr-btns{display:inline-flex;gap:4px;}',
    'html.zan-phone :is(#page-rekap,#page-rekapM) .rekap-month-btn{font-size:11.5px;line-height:18px;padding:0 5px;gap:3px;}',
    'html.zan-phone :is(#page-rekap,#page-rekapM) .rekap-swap-btn{font-size:13px;line-height:18px;padding:0 6px;}',
    // panah naik/turun ditaruh di bawah angka (kalau sebaris, angka kepotong di kolom sempit)
    'html.zan-phone .rekap-trend{display:block;margin-left:0;margin-top:1px;font-size:10px;}'
  ].join('');

  // Pasang mode HP ke iframe: inject <style> (sekali per dokumen iframe) + nyalakan/matikan class html.zan-phone.
  // Dipanggil tiap iframe selesai dimuat (termasuk habis ganti toko = reload) dan tiap kondisi HP/laptop berubah.
  function applyPhoneToFrame() {
    try {
      var d = frame.contentDocument;
      if (!d || !d.documentElement) return;
      if (isPhone()) {
        // style baru di-inject kalau memang HP — di laptop iframe tidak diberi apa-apa
        if (!d.getElementById('zan-phone-css') && (d.head || d.body)) {
          var ps = d.createElement('style');
          ps.id = 'zan-phone-css';
          ps.textContent = PHONE_CSS;
          (d.head || d.documentElement).appendChild(ps);
        }
        d.documentElement.classList.add('zan-phone');
        stampFramePage(curPage || pendingPage);
        initPhoneBehaviors(d);
      } else {
        d.documentElement.classList.remove('zan-phone');
        d.documentElement.removeAttribute('data-zan-page');
      }
    } catch (e) {}
  }

  // Tandai halaman aktif di <html> iframe (dipakai CSS HP: mis. geser badge toko cuma di RKS Overview)
  function stampFramePage(page) {
    try {
      var d = frame.contentDocument;
      if (!d || !d.documentElement) return;
      if (isPhone() && page) d.documentElement.setAttribute('data-zan-page', page);
      else d.documentElement.removeAttribute('data-zan-page');
    } catch (e) {}
  }

  // ── Perilaku HP di dalam iframe (sekali per dokumen iframe) ──
  // (a) angka negatif → class .zan-neg (CSS bikin merah; sisanya hitam) — dipasang ulang tiap halaman di-render ulang
  // (b) swipe vertikal di zona RKS Overview/Mingguan: geser ke ATAS = minimize minicard, geser ke BAWAH = buka lagi (sama seperti halaman Hutang)
  var NEG_RE = /^\s*(\(|[-\u2212\u2013]\s*\d)/;   // "(Rp1.000)" atau "-29.8%"
  function markNeg(root) {
    var els = root.querySelectorAll('.stat-value, .hrow .val, .hrow .val > *');
    for (var i = 0; i < els.length; i++) {
      els[i].classList.toggle('zan-neg', NEG_RE.test(els[i].textContent || ''));
    }
  }
  // Salin baris NET INCOME & LABA/RUGI (yang di kartu Rasio berisi nominal + persen) ke kartu Ringkasan; CSS lalu menampilkan
  // nominalnya di Ringkasan dan persennya di Rasio. Aman dipanggil berulang: kalau salinan sudah ada, tidak berbuat apa-apa.
  // [30 Sep 2026] Proyeksi RKS: baris NET INCOME & LABA/RUGI ada di kartu Rasio (nilainya 2 kolom SAAT INI | AKHIR BULAN, bukan flex nominal+persen seperti Overview),
  // jadi dikenali lewat teks labelnya. Salinannya (.zan-dup) ditaruh di kartu Ringkasan, aslinya diberi .zan-orig (disembunyikan CSS di kartu Rasio). Aman dipanggil berulang.
  function dupRowsP(wrap) {
    var grid = wrap.querySelector('.hasil-grid');
    if (!grid || grid.children.length < 2) return;
    var listA = grid.children[0].querySelector('.hrow-list'), listB = grid.children[1].querySelector('.hrow-list');
    if (!listA || !listB || listA.querySelector('.zan-dup')) return;
    var rows = listB.querySelectorAll('.hrow');
    for (var i = 0; i < rows.length; i++) {
      var lb = rows[i].querySelector('.lbl');
      var t = lb && lb.firstChild ? String(lb.firstChild.textContent || '').trim() : '';
      if (t !== 'NET INCOME' && t !== 'LABA/RUGI') continue;
      var c = rows[i].cloneNode(true);
      c.classList.add('zan-dup');
      rows[i].classList.add('zan-orig');
      listA.appendChild(c);
    }
  }
  // [30 Sep 2026] Proyeksi RKS: nilai "akhir bulan" yang sama persis dgn "saat ini" (rasio, AOV, ROAS, basket) disembunyikan di HP supaya tidak tampil dobel
  function markPv(wrap) {
    var rows = wrap.querySelectorAll('.hrow .val.dual');
    for (var i = 0; i < rows.length; i++) {
      var n = rows[i].querySelector('.pv-now'), e = rows[i].querySelector('.pv-est');
      if (!n || !e) continue;
      e.classList.toggle('zan-same', (n.textContent || '').trim() === (e.textContent || '').trim());
    }
  }
  function dupRows(wrap) {
    var grid = wrap.querySelector('.hasil-grid');
    if (!grid || grid.children.length < 2) return;
    var listA = grid.children[0].querySelector('.hrow-list'), listB = grid.children[1].querySelector('.hrow-list');
    if (!listA || !listB || listA.querySelector('.zan-dup')) return;
    var rows = listB.querySelectorAll('.hrow');
    for (var i = 0; i < rows.length; i++) {
      if (!rows[i].querySelector('.val[style*="display:flex"]')) continue;
      var c = rows[i].cloneNode(true);
      c.classList.add('zan-dup');
      listA.appendChild(c);
    }
  }
  // [21 Sep 2026] Tombol PDF (ikon saja) di HP, sejajar kiri kartu Net Income — RKS Overview & RKS Mingguan. Dibuat sekali per render (wrap di-render ulang lewat innerHTML
  // oleh analisis.html, jadi dipasang ulang dari MutationObserver; aman dipanggil berulang). Klik = meneruskan klik ke tombol Export PDF asli (yang disembunyikan di header),
  // jadi logika export/PDF-nya tetap satu sumber di analisis.html (rksExport). Posisi & ukuran diatur CSS (.zan-pdf-btn) di PHONE_CSS.
  var PDF_ICON = '<svg viewBox="0 0 32 38" aria-hidden="true" focusable="false">' +
    '<path d="M6 2h14l7 7v25a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" fill="#fff" stroke="#E5645A" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<path d="M20 2v7h7" fill="none" stroke="#E5645A" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<rect x="1" y="8" width="16" height="8" rx="1.5" fill="#fff" stroke="#E5645A" stroke-width="1.3"/>' +
    '<text x="9" y="14.2" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="6" font-weight="700" fill="#E5645A">PDF</text>' +
    '<circle cx="15.5" cy="27" r="6" fill="#E5645A"/>' +
    '<path d="M15.5 23.6v6M12.9 27.3l2.6 2.7 2.6-2.7" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg>';
  function ensurePdfBtn(wrap) {
    var grid = wrap.querySelector('.stat-grid');
    if (!grid || grid.querySelector('.zan-pdf-btn')) return;
    var d = wrap.ownerDocument;
    var b = d.createElement('button');
    b.type = 'button';
    b.className = 'zan-pdf-btn';
    b.setAttribute('aria-label', 'Export PDF');
    b.title = 'Export PDF';
    b.innerHTML = PDF_ICON;
    b.addEventListener('click', function () {
      var src = d.getElementById(wrap.id === 'hasilWrapM' ? 'btnExportPDFM' : (wrap.id === 'hasilWrapP' ? 'btnExportPDFP' : 'btnExportPDF'));
      if (src) src.click();
    });
    grid.appendChild(b);           // terakhir → urutan nth-child kartu (Net Income, Laba/Rugi, Rasio Laba) tidak bergeser
    grid.classList.add('zan-has-pdf');
  }
  function initPhoneBehaviors(d) {
    if (d.__zanPhoneInit) return;
    d.__zanPhoneInit = true;
    var win = d.defaultView;
    ['hasilWrap', 'hasilWrapM', 'hasilWrapP'].forEach(function (id) {
      var el = d.getElementById(id);
      if (!el) return;
      var run = (id === 'hasilWrapP')
        ? function () { dupRowsP(el); markPv(el); ensurePdfBtn(el); markNeg(el); }
        : function () { dupRows(el); ensurePdfBtn(el); markNeg(el); };
      new win.MutationObserver(run).observe(el, { childList: true, subtree: true, characterData: true });
      run();
    });
    var ZONE = '#hasilWrap .hasil-grid, #hasilWrap > .card:first-child, #hasilWrapM .hasil-grid, #hasilWrapM > .card:first-child, #hasilWrapP .hasil-grid, #hasilWrapP > .card:first-child';
    var sx = 0, sy = 0, track = false, wrapEl = null;
    d.addEventListener('touchstart', function (e) {
      var t = e.target;
      if (!t || !t.closest || t.closest('button, input, select, a') || !t.closest(ZONE)) { track = false; return; }
      wrapEl = t.closest('#hasilWrap, #hasilWrapM, #hasilWrapP');
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; track = true;
    }, { passive: true });
    d.addEventListener('touchend', function (e) {
      if (!track) return;
      track = false;
      if (!isPhone() || !wrapEl) return;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > Math.abs(dy) || Math.abs(dy) < 50) return;   // horizontal = ganti slide (native), gerakan pendek = abaikan
      wrapEl.classList.toggle('zan-mini', dy < 0);                      // ke atas = minimize, ke bawah = buka
    }, { passive: true });
    d.addEventListener('touchcancel', function () { track = false; }, { passive: true });
  }
  frame.addEventListener('load', applyPhoneToFrame);

  // Kondisi HP/laptop berubah (mis. tablet diputar): perbarui iframe, tab bar, dan pulangkan ke halaman HP kalau perlu
  function onPhoneChange() {
    applyPhoneToFrame();
    if (curGroup) { renderTabs(curGroup); if (curPage) markActiveTab(curPage); }
    if (isPhone() && curPage && !phoneOk(curPage) && ready) { pendingPage = PHONE_HOME; sendGoto(); }
  }
  if (phoneMq) {
    if (phoneMq.addEventListener) phoneMq.addEventListener('change', onPhoneChange);
    else if (phoneMq.addListener) phoneMq.addListener(onPhoneChange);
  }

  function ensureFrame() {
    if (srcSet) return;
    srcSet = true;
    // ?v=APP_BUILD supaya versi baru analisis.html ikut ke-refresh tiap deploy
    frame.src = 'analisis.html?embed=1&v=' + encodeURIComponent(window.APP_BUILD || '0');
  }

  function sendGoto() {
    if (!ready || !pendingPage || !frame.contentWindow) return;
    try {
      frame.contentWindow.postMessage({ type: 'analisis:goto', page: pendingPage }, window.location.origin);
    } catch (e) {}
    pendingPage = null;
  }

  // ── Tab bar ──────────────────────────────────────────────────
  function renderTabs(group) {
    var g = GROUPS[group];
    if (!g) return;
    var tabs = tabsOf(group);           // di HP cuma tab yang ada di PHONE_PAGES
    if (tabs.length < 2) {              // Setting: cuma 1 halaman → sembunyikan tab bar
      tabsEl.innerHTML = '';
      pageEl.classList.remove('zan-has-tabs');
      pageEl.classList.remove('zan-tabs-btnmode');
      return;
    }
    var h = '';
    for (var i = 0; i < tabs.length; i++) {
      h += '<button type="button" class="zan-tab-btn" data-zan-page="' + tabs[i][0] + '">' + tabs[i][1] + '</button>';
    }
    tabsEl.innerHTML = h;
    // [29 Sep 2026] grup Rasio Keuangan di laptop: 3 tab (RKS Overview/Mingguan/Proyeksi) rata kanan. HP tetap rata kiri (tab bar bisa di-scroll)
    tabsEl.classList.toggle('zan-tabs-right', group === 'rasio' && !isPhone());
    pageEl.classList.toggle('zan-tabs-btnmode', group === 'rasio' && !isPhone());
    pageEl.classList.add('zan-has-tabs');
  }

  function markActiveTab(page) {
    var bs = tabsEl.querySelectorAll('.zan-tab-btn');
    var act = null;
    for (var i = 0; i < bs.length; i++) {
      var on = bs[i].getAttribute('data-zan-page') === page;
      if (on) { bs[i].classList.add('active'); act = bs[i]; } else { bs[i].classList.remove('active'); }
    }
    // Tab aktif harus kelihatan di HP (tab bar bisa di-scroll mendatar)
    if (act) {
      var l = act.offsetLeft, r = l + act.offsetWidth;
      if (l < tabsEl.scrollLeft) tabsEl.scrollLeft = Math.max(0, l - 16);
      else if (r > tabsEl.scrollLeft + tabsEl.clientWidth) tabsEl.scrollLeft = r - tabsEl.clientWidth + 16;
    }
  }

  // Tombol sub-menu di sidebar zenOt yang menyala = grup dari halaman aktif
  function highlightSidebar(group) {
    if (document.body.dataset.page !== 'analisis') return;
    for (var i = 0; i < GROUP_ORDER.length; i++) {
      var b = document.getElementById(GROUPS[GROUP_ORDER[i]].btn);
      if (!b) continue;
      if (GROUP_ORDER[i] === group) b.classList.add('active'); else b.classList.remove('active');
    }
  }

  // Satu pintu buat update tampilan (tab + sidebar) ke halaman tertentu
  function setPage(page) {
    var g = groupOf(page);
    if (!g) return;
    if (g !== curGroup) { curGroup = g; renderTabs(g); }
    highlightSidebar(g);
    curPage = page;
    lastTab[g] = page;
    markActiveTab(page);
    stampFramePage(page);
  }

  tabsEl.addEventListener('click', function (e) {
    var p = e.target && e.target.getAttribute ? e.target.getAttribute('data-zan-page') : null;
    if (!p) return;
    pendingPage = p;
    setPage(p);
    ensureFrame();
    sendGoto();
  });

  // ── Sinkron dari dalam iframe (same-origin): baca tombol nav Analisis yang "active" ──
  function readFramePage() {
    try {
      var d = frame.contentDocument;
      var b = d && d.querySelector('nav.menu button[data-page].active');
      return b ? b.getAttribute('data-page') : null;
    } catch (e) { return null; }
  }
  function syncFromFrame() {
    var p = readFramePage();
    if (!p || p === curPage) return;
    if (isPhone() && !phoneOk(p)) {
      // HP mendarat di halaman yang tidak diizinkan (mis. halaman default iframe = Rekap, atau resume setelah ganti toko) → balik ke halaman HP
      pendingPage = (curPage && phoneOk(curPage)) ? curPage : PHONE_HOME;
      sendGoto();
      return;
    }
    setPage(p);
  }
  function watchFrame(syncNow) {
    try {
      if (obs) { obs.disconnect(); obs = null; }
      var d = frame.contentDocument;
      var nav = d && d.querySelector('nav.menu');
      if (!nav || typeof MutationObserver === 'undefined') return;
      obs = new MutationObserver(syncFromFrame);
      obs.observe(nav, { attributes: true, subtree: true, attributeFilter: ['class'] });
      if (syncNow) syncFromFrame();
    } catch (e) {}
  }

  // Iframe ngasih tahu kalau sudah siap (data dari database sudah dimuat & aplikasi Analisis jalan)
  window.addEventListener('message', function (e) {
    if (e.origin !== window.location.origin) return;
    if (!e.data || e.source !== frame.contentWindow) return;
    if (e.data.type === 'analisis:ready') {
      ready = true;
      applyPhoneToFrame();
      frame.classList.add('ready');
      if (loading) loading.style.display = 'none';
      var hadPending = !!pendingPage;   // kalau ada perintah tertunda, jangan sync dulu (hindari tab kedip ke halaman default iframe)
      sendGoto();
      watchFrame(!hadPending);
    } else if (e.data.type === 'analisis:unloading') {
      // iframe lagi reload (mis. ganti toko) → tunggu 'analisis:ready' lagi sebelum kirim perintah apa pun
      ready = false;
      if (obs) { obs.disconnect(); obs = null; }
      frame.classList.remove('ready');
      if (loading) loading.style.display = '';
    }
  });

  document.addEventListener('zenot:page', function (e) {
    if (e.detail && e.detail.page === 'analisis') { ensureFrame(); sendGoto(); }
  });

  // Pindah ke halaman Analisis tertentu (kunci data-page) — dipakai internal
  window.analisisGoto = function (sub, btn) {
    if (isPhone() && !phoneOk(sub)) sub = PHONE_HOME;   // HP: halaman yang belum punya konsep HP dialihkan ke RKS Overview
    pendingPage = sub;
    if (typeof gotoPage === 'function') gotoPage('analisis', btn);  // → event zenot:page → ensureFrame + sendGoto
    setPage(sub);
  };

  // Dipanggil dari 3 tombol sub-menu sidebar: analisisOpenGroup('tokocompare'|'rasio'|'proyeksi'|'smartroas'|'bcg'|'setting', this)
  // Buka tab terakhir yang dipakai di sub-menu itu (default: tab pertama).
  window.analisisOpenGroup = function (group, btn) {
    if (!GROUPS[group]) return;
    if (isPhone() && !tabsOf(group).length) group = 'rasio';   // HP: grup yang SEMUA halamannya tidak ada di PHONE_PAGES dialihkan ke Rasio Keuangan
    var target = (curGroup === group && curPage) ? curPage : lastTab[group];
    window.analisisGoto(target, btn);
  };
})();
// (43) [14 Okt 2026] Panel upload RKS: tombol "Pilih semua" di mode Edit file (Overview, Mingguan, Proyeksi) + Proyeksi Order Completed jadi 1 file (30 hari). Perubahan utama di analisis.html; file ini hanya catatan supaya APP_BUILD berubah.
// (44) [14 Okt 2026] PDF RKS Overview: tabel "Perbandingan dengan …" nominal (Pendapatan, Net Income, Laba) dibandingkan per hari, bukan total periode. Perubahan utama di analisis.html; file ini hanya catatan supaya APP_BUILD berubah.
// (45) [14 Okt 2026] Perbandingan Toko: pilihan mode jadi tab Overview / Mingguan / Proyeksi (Proyeksi = snapshot rekapProyeksi, nominal per hari). Perubahan utama di analisis.html; file ini hanya catatan supaya APP_BUILD berubah.
// (46) [14 Okt 2026] Perbandingan Toko: Proyeksi punya ANUAL/AVERAGE/SUM (total asli) + tombol ⇄ tukar ke 3 periode terakhir; default 13 kriteria dan maksimal 13. Perubahan utama di analisis.html; file ini hanya catatan supaya APP_BUILD berubah.
// (47) [14 Okt 2026] Perbandingan Toko Proyeksi: ANUAL/AVERAGE/SUM pakai perkiraan akhir bulan, SUM = total toko yang punya data di bulan dipilih; ⇄ cuma menukar posisi kolom toko dengan ANUAL/AVERAGE/SUM. Perubahan utama di analisis.html; file ini hanya catatan supaya APP_BUILD berubah.
// (48) [14 Okt 2026] Perbandingan Toko Proyeksi: nilai dikembalikan persis seperti tersimpan di Rekap Proyeksi (tanpa pembagian/perkalian hari). Perubahan utama di analisis.html; file ini hanya catatan supaya APP_BUILD berubah.
// (49) [15 Okt 2026] Perbandingan Toko, KHUSUS Proyeksi (desktop): kolom Kriteria ke-2 di antara SUM dan kolom toko, tombol ⇄ dihapus, ANUAL = perkiraan nilai bulan ini sampai akhir bulan, AVERAGE rasio gabungan berbobot. Overview & Mingguan tidak berubah. Perubahan utama di analisis.html; file ini hanya catatan supaya APP_BUILD berubah.
// (50) [15 Okt 2026] Perbandingan Toko, KHUSUS Proyeksi (laptop): bulan SELALU bulan berjalan (tombol bulan jadi label statis, tanpa dropdown), tabel dipaskan ke 1 layar tanpa scroll halaman (tcFitTable), default kriteria jadi 13 (Rasio Admin & Rasio Operasional masuk; Penghasilan, AOV, Basket Size tidak). Perubahan utama di analisis.html; file ini hanya catatan supaya APP_BUILD berubah.
// (51) [15 Okt 2026] Perbandingan Toko (laptop): tabel muat 1 layar tanpa scroll sekarang di Overview, Mingguan & Proyeksi (bukan cuma Proyeksi); blok kolom dipisah celah + bingkai sendiri (kolom .tc-gap dibuat tcRenderTable). Perubahan utama di analisis.html; file ini hanya catatan supaya APP_BUILD berubah.
// (52) [15 Okt 2026] Perbandingan Toko Overview & Mingguan (laptop): 3 kolom kosong (.tc-fill) di ujung kanan tabel + lebarnya dihitung tcSizeFillers(), supaya tabel bisa digeser ke kanan sampai kolom toko terakhir (mis. SWEAG.ID) nempel di sisi Kriteria. Proyeksi tidak kena. Perubahan utama di analisis.html; file ini hanya catatan supaya APP_BUILD berubah.
// (53) [15 Okt 2026] Perbandingan Toko (laptop) jadi 3 blok: Kriteria (sticky) | data yang sedang dilihat (digeser kiri-kanan) | 3 kolom kosong yang baru kelihatan setelah data mentok di ujung. Lebar kolom dihitung tcSizeColumns() (colgroup + table-layout fixed), celah sticky .tc-gapk di antara blok 1 & 2. Menggantikan tcSizeFillers (catatan 52). Perubahan utama di analisis.html; file ini hanya catatan supaya APP_BUILD berubah.
// (54) [15 Okt 2026] Perbandingan Toko Overview & Mingguan (laptop): yang digeser kiri-kanan HANYA kolom toko (+ 3 kolom kosong di ujung kanannya, baru kelihatan setelah toko mentok); Kriteria dan ANUAL/AVERAGE/SUM diam (sticky .tc-pin, dipasang tcSizeColumns). Scrollbar bawaan diganti .tc-hbar selebar blok toko (tcUpdateHbar). Revisi catatan 53. Perubahan utama di analisis.html; file ini hanya catatan supaya APP_BUILD berubah.
// (55) [15 Okt 2026] Perbandingan Toko (laptop): rasio lebar 3 blok 20% (Kriteria) : 40% (blok 2) : 40% (blok 3), Mingguan 20% : 80%. Blok 2 = satu-satunya yang digeser & posisinya/scrollbar-nya tetap (isinya toko atau ANUAL/AVERAGE/SUM sesuai ⇄); blok 3 diam di kanan. Berlaku juga di Proyeksi. Revisi catatan 54 (tcSizeColumns). Perubahan utama di analisis.html; file ini hanya catatan supaya APP_BUILD berubah.
// (56) [15 Okt 2026] Perbandingan Toko: Proyeksi disamakan dengan Overview (kolom Kriteria ke-2 dihapus, 3 kolom kosong + tombol ⇄ + scrollbar blok 2 sama persis; Mingguan tetap tanpa blok 3). Default kriteria: Total Penghasilan menggantikan Total Pendapatan. Perubahan utama di analisis.html; file ini hanya catatan supaya APP_BUILD berubah.
// (57) [20 Okt 2026] Check Admin: NPM & Net Income sekarang ikut mengurangkan Voucher Toko yang ditanggung penjual (sebelumnya voucher diabaikan, NPM terlalu tinggi sebesar nilai voucher). Rumus: NPM = GPM − Admin+Layanan − Voucher − ACOS − Ops − Buffer. Semuanya di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah.
// (58) [21 Okt 2026] Konsep basis HARGA REAL (Subtotal Pesanan + voucher toko = harga setelah diskon & voucher, sama dengan Pendapatan RKS & hitungan Shopee): (a) Check Admin — GPM, Admin+Layanan (Administrasi 8,25% x 102.000 = 8.415), ACOS/CPP, Ops, Buffer, NPM & Net Income semua % dari Harga Real; voucher tidak dikurangkan lagi di rantai NPM (menggantikan catatan 57); kartu biaya Shopee ikut % dari Harga Real; (b) Profit per Pesanan — Ops, Buffer & NPM dari Pendapatan (setelah voucher). By Harga Jual & RKS sudah memakai basis ini. Semuanya di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah.
// (59) [21 Okt 2026] "Biaya Transaksi" di laporan Shopee (grup Biaya Layanan) = biaya program SPayLater Xtra 0% (2% dari harga setelah voucher, hanya pesanan yang dibayar SPayLater): ditampilkan sebagai "Biaya Program SPayLater Xtra 0%" di kartu Biaya Layanan & popup Admin+Layanan Check Admin; label "Biaya Transaksi" ditambah ke 3 parser Income (Overview, Mingguan, Proyeksi) + baris rincian Admin di Rekap. BPP (Biaya Proses Pesanan, Rp1.250 flat) tidak berubah. Rumus tidak berubah. Semuanya di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah.
// (60) [27 Okt 2026] Proyeksi Harga DISEDERHANAKAN jadi 1 metode (by GPM, mengikuti sheet PROYEKSI HARGA): tab By Operasional / By Target Qty / By Harga Jual / By Support DIHAPUS (halaman, hitungan, CSS HP-nya: byhCss dkk, dan data kompetitor By Harga Jual); tab tersisa Price List (isinya diganti metode GPM: Harga Upload/Coret/Net, Net Income, NPM; produk = yang terpasang di Channel toko; pengaturannya berdiri sendiri di panel kanan dengan tombol Edit/Simpan, tanpa scroll; HP: panel di atas tabel) dan Check Admin. Catatan (8), (9), (13)-(23), (28)-(30), (37)-(40) di atas menyangkut tab yang sudah dihapus. Semua logic di analisis.html; file INI: daftar tab, PHONE_PAGES, CSS HP Price List.
// (61) [28 Okt 2026] Price List (semua di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah): panel kanan jadi 3 bagian (Pengaturan Toko: Channel + GPM | Harga: Admin, ROAS, ACOS, VCHR, BPP, Up Hrg Coret | Income); pengaturan Price List disimpan PER CHANNEL (key global zenootAnalisis.priceList, bukan per toko) dan channel dipilih lewat badge kanan atas di halaman Price List; pengaturan lama per toko dimigrasi otomatis.
// (62) [28 Okt 2026] Price List: pengaturan dipisah 2 tingkat (semua di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah): GLOBAL per channel = Admin, ROAS (ACOS), BPP, Up Hrg Coret (hanya diedit dari tab Star); PER CLUSTER = GPM, Net Income/PC (+ LSN), VCHR. Tab Tanpa Cluster = ikut Dog (terkunci). Isian otomatis dari Rekap/Setting DIHAPUS: yang belum diisi KOSONG (beda dari 0), tabel baru menghitung kalau semua isian terisi, dan angka lama dinolkan sekali (format penyimpanan v2).
// (63) [28 Okt 2026] Price List (semua di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah): tombol Edit panel pengaturan sekarang membuka POP UP di tengah layar (latar gelap, Batal / Esc = buang, Simpan = simpan); urutan panel: Pengaturan Cluster di atas, Pengaturan Toko di bawah; 5 tombol tab cluster selebar tombol terlebar (Question Mark), tidak lagi mengikuti jumlah karakter; konfirmasi 'buang perubahan' saat ganti channel dihapus karena badge channel tertutup popup.
// (64) [28 Okt 2026] Price List (semua di analisis.html; file INI hanya dapat tab/daftar halaman + catatan supaya hash APP_BUILD ikut berubah): (a) kartu Pengaturan Toko (global) hanya tampil di tab Star, tab cluster lain cuma Pengaturan Cluster; (b) halaman baru 'Semua Produk' (tab ke-2 Proyeksi Harga): semua produk channel toko + kolom Cluster, harga dihitung dari pengaturan cluster masing-masing (Tanpa Cluster ikut Dog); (c) tombol tab cluster menampilkan GPM yang sudah diset (mis. Star 3 45%).
// (65) [28 Okt 2026] Price List (semua di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah): (a) ROAS & ACOS pindah dari Pengaturan Toko (global) ke PER CLUSTER (plRoas<Star|Cashcow|Qmark|Dog>; ROAS 0 = tidak diiklankan = ACOS 0); ROAS global lama (plRoas) disalin sekali ke 4 cluster saat dibuka lalu dibuang; Tanpa Cluster = produk baru TIDAK diiklankan (ACOS 0, tanpa isian ROAS), GPM/Net Income/VCHR tetap ikut Dog; Pengaturan Toko tinggal Admin, BPP, Up Hrg Coret. (b) warna per cluster: Star hijau, Cash Cow biru, Question Mark kuning, Dog merah, Tanpa Cluster abu-abu — di tombol tab dan label kolom Cluster halaman Semua Produk.
// (66) [28 Okt 2026] Price List & Semua Produk (semua di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah): di dalam zenOt (embed) tinggi halaman jadi 100vh - 82px, kartu turun sampai dasar layar dengan sisa gap 10px (sebelumnya 100vh - 130px, sisa gap ±58px).
// (67) [30 Okt 2026] Price List (semua di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah): tombol Edit pindah ke judul TIAP kotak (Pengaturan Cluster & Pengaturan Toko masing-masing punya Edit/Simpan/Batal sendiri); popup Edit hanya memuat kotak yang sedang diedit; tombol tunggal di dasar panel dihapus.
// (68) [30 Okt 2026] Price List (semua di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah): ikon (?) di judul kotak pengaturan dipindah menempel di samping teks judul, tombol Edit/Simpan/Batal diperbesar.
// (69) [30 Okt 2026] Price List (semua di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah): channel yang terakhir dibuka kini disimpan PER PERANGKAT (localStorage zenootPriceListActive), tidak lagi di key global zenootAnalisis.priceList (yang dipakai bersama semua akun, jadi akun saling menimpa pilihan channel); tab cluster default Star saat halaman dibuka.
// (70) [30 Okt 2026] Price List & Semua Produk (semua di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah): kolom baru 'Gap Harga' (= Harga Coret − Harga Net) di antara Harga Coret dan Harga Net.
// (71) [30 Okt 2026] Semua Produk (semua di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah): kotak judul 'Semua Produk' di topbar DIGANTI dropdown filter Supplier (#plSupFilter: Semua Supplier + hanya supplier yang punya produk di channel itu, dari kolom boss Kelola Produk); urutan tetap per cluster (Star di atas). Halaman lain tidak diubah.
// (72) [30 Okt 2026] Price List & Semua Produk (semua di analisis.html; file INI hanya diberi catatan supaya hash APP_BUILD ikut berubah): di dalam zenOt (embed) tidak ada lagi scroll halaman di sisi kanan — tinggi halaman + margin bawah -10px dihitung pas 100vh (sebelumnya melebihi layar ±10px karena padding bawah #main 20px); kalau produk banyak, hanya isi tabel yang scroll di dalam kartunya (header tetap).
// (73) [14 Nov 2026] Sub-menu baru: "Proyeksi Harga" = halaman baru (proyeksiharga: target NPM → GPM wajib → HPP maksimal, lanjutan Rasio Keuangan); Price List + Semua Produk + Check Admin pindah ke sub-menu "BCG" (grup bcg). Isi halaman di analisis.html + index.html (tombol sidebar).
// (74) [3 Des 2026] Sub-menu "Smart ROAS" (grup smartroas, 1 halaman, setelah Proyeksi Harga): mesin workbook Smart Price-ROAS Burhanmology; SEMUA angka otomatis (admin dari Rekap/Proyeksi RKS, ROAS Aktual & Set ROAS dari Rekap/Setting, HPP dari Channel, harga jual satu penyimpanan dengan Proyeksi Harga), tanpa input data income. Isi & hitungan di analisis.html (renderSmartRoas, srSource); file INI daftar sub-menu/PHONE_PAGES + catatan supaya hash APP_BUILD berubah.
