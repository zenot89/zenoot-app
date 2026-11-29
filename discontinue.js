// ─── DISCONTINUE.JS — halaman SKU Discontinue (27 Nov 2026) ───────────────────────────────────────────
// SKU yang tidak akan diproduksi lagi: sisa stok dijual habis, lalu diarsipkan. Tiga tahap hidup SKU:
//   Aktif -> Discontinue (produk.kategori_produk = 'discontinued', tanggal di produk.discontinue_tgl) -> Arsip (produk.arsip, stok harus 0).
// Status memakai helper bersama di supabase.js (zIsDiscontinue / zDiscontinuePayload) — jangan bandingkan teks sendiri.
// Yang berubah untuk SKU discontinue: hilang dari daftar utama Stok Produk (chip Discontinue), tidak ikut saran Re-Stock, otomatis muncul di Clearance Monitor
// (kategori bukan 'aktif'). Yang TIDAK berubah: tetap bisa dipilih & terbaca di Jurnal Penjualan, tetap dihitung di Nilai Stok per Supplier.
// Halaman scroll biasa (bukan full-height), jadi TIDAK perlu didaftarkan di style.css.

document.getElementById('page-discontinue').innerHTML = `
  <style>
    #page-discontinue .dc-head { display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; }
    #page-discontinue .dc-head-ctl { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
    #page-discontinue .dc-head-ctl select { height:36px; padding:0 10px; border:1.5px solid var(--ink3); border-radius:7px; background:var(--cream2); color:var(--ink); font-family:var(--f); font-size:13px; max-width:180px; }
    #page-discontinue .dc-bar { display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin:2px 0 10px; }
    #page-discontinue .dc-bar-n { font-size:13px; font-weight:600; color:var(--ink3); margin-right:auto; }
    #page-discontinue .dc-bar .btn[disabled] { opacity:.4; cursor:default; }
    #page-discontinue .dc-empty { padding:28px 14px; text-align:center; color:var(--ink3); font-size:13px; line-height:1.7; }
    #page-discontinue .tbl th.dc-r, #page-discontinue .tbl td.dc-r { text-align:right; }
    #page-discontinue .tbl td.dc-c, #page-discontinue .tbl th.dc-c { width:34px; text-align:center; padding-left:6px; padding-right:2px; }
    #page-discontinue tr.dc-g td { background:var(--cream2); cursor:pointer; padding-top:10px; padding-bottom:10px; }
    #page-discontinue tr.dc-v td { background:var(--cream); }
    #page-discontinue .dc-kat { font-size:14px; font-weight:700; }
    #page-discontinue .dc-kat i { font-size:13px; color:var(--ink3); margin-right:4px; }
    #page-discontinue .dc-sub { font-size:11px; color:var(--ink3); margin-top:2px; font-weight:500; }
    #page-discontinue .dc-sku { padding-left:26px; font-weight:700; }
    #page-discontinue .dc-habis { color:var(--ink3); font-weight:700; }
    #page-discontinue .dc-warn { color:var(--warn); font-weight:600; }
    @media (max-width:700px) { #page-discontinue .dc-hide-s { display:none; } }

    #dc-pick-ov { display:none; position:fixed; inset:0; z-index:700; background:rgba(0,0,0,.55); }
    #dc-pick-ov.open { display:block; }
    #dc-pick-sheet { position:fixed; left:0; right:0; bottom:0; max-height:86vh; display:flex; flex-direction:column; background:var(--cream2); border-radius:20px 20px 0 0; padding-bottom:env(safe-area-inset-bottom, 12px); overflow:hidden; }
    @media (min-width:768px) { #dc-pick-sheet { left:50%; right:auto; bottom:auto; top:50%; transform:translate(-50%,-50%); width:100%; max-width:520px; max-height:80vh; border-radius:16px; } }
    #dc-pick-sheet .dcp-h { display:flex; align-items:center; justify-content:space-between; padding:14px 16px 6px; font-size:15px; }
    #dc-pick-sheet .dcp-x { border:none; background:transparent; font-size:20px; cursor:pointer; color:var(--ink3); line-height:1; }
    #dc-pick-sheet .dcp-note { padding:0 16px 8px; font-size:12px; color:var(--ink3); line-height:1.5; }
    #dc-pick-sheet .dcp-s { display:flex; align-items:center; gap:8px; margin:0 16px 8px; padding:0 10px; height:38px; border:1.5px solid var(--ink3); border-radius:8px; background:var(--cream); }
    #dc-pick-sheet .dcp-s input { flex:1; min-width:0; border:none; outline:none; background:transparent; font-family:var(--f); font-size:14px; color:var(--ink); }
    #dc-pick-list { flex:1 1 auto; min-height:0; overflow-y:auto; overscroll-behavior:none; border-top:1px solid var(--ovl-0_06); }
    #dc-pick-list .dcp-g { display:flex; align-items:center; gap:10px; padding:10px 16px; cursor:pointer; background:var(--cream3); border-bottom:1px solid var(--ovl-0_05); }
    #dc-pick-list .dcp-v { display:flex; align-items:center; gap:10px; padding:8px 16px 8px 36px; border-bottom:1px solid var(--ovl-0_04); font-size:13px; }
    #dc-pick-list .dcp-grow { flex:1; min-width:0; }
    #dc-pick-list .dcp-kat { font-size:14px; font-weight:700; }
    #dc-pick-list .dcp-sub { font-size:11px; color:var(--ink3); }
    #dc-pick-list .dcp-tag { font-size:10px; font-weight:700; color:var(--warn); border:1.5px solid var(--warn); border-radius:3px; padding:1px 5px; margin-left:6px; }
    #dc-pick-sheet .dcp-f { display:flex; align-items:center; gap:8px; padding:10px 16px; border-top:1px solid var(--ovl-0_06); }
    #dc-pick-sheet .dcp-f span { margin-right:auto; font-size:13px; font-weight:600; color:var(--ink3); }
    #dc-pick-sheet .dcp-f .btn[disabled] { opacity:.4; cursor:default; }
  </style>

  <div class="card">
    <div class="card-title dc-head">
      <span><i class="ti ti-ban"></i> SKU Discontinue</span>
      <div class="dc-head-ctl">
        <select id="dc-filter-sup" onchange="dcFilterSup(this.value)"><option value="">Semua Supplier</option></select>
        <button class="btn btn-sm" onclick="loadDiscontinue()" title="Muat ulang" aria-label="Muat ulang"><i class="ti ti-refresh"></i></button>
        <button class="btn btn-sm btn-primary" onclick="dcTambahOpen()"><i class="ti ti-plus"></i> Tambah SKU</button>
      </div>
    </div>

    <div class="metrics" id="dc-metrics"></div>

    <div class="dc-bar">
      <span class="dc-bar-n" id="dc-sel-n">0 dipilih</span>
      <button class="btn btn-sm" onclick="dcPilihHabis()"><i class="ti ti-checks"></i> Pilih yang habis</button>
      <button class="btn btn-sm" id="dc-btn-lepas" onclick="dcLepas()" disabled>Lepas pilihan</button>
      <button class="btn btn-sm" id="dc-btn-aktif" onclick="dcAktifkan()" disabled><i class="ti ti-arrow-back-up"></i> Kembalikan ke Aktif</button>
      <button class="btn btn-sm" id="dc-btn-arsip" onclick="dcArsipkan()" disabled><i class="ti ti-archive"></i> Arsipkan</button>
    </div>

    <div class="tbl-wrap" id="dc-body"><div class="dc-empty">Memuat data...</div></div>
  </div>
`;

var _dcAll    = [];   // SEMUA varian non-arsip, sudah dihitung (sisa, penjualan 7/30 hari, nilai)
var _dcRows   = [];   // varian yang berstatus discontinue
var _dcGroups = [];   // hasil kelompok per katalog (dipakai handler lewat indeks, bukan nama)
var _dcOpen   = {};   // katalog -> terbuka
var _dcSel    = {};   // produk.id -> terpilih
var _dcSup    = '';   // filter supplier
var _dcBusy   = false;

function _dcEsc(v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function _dcKey(v) { return String(v || '').trim().toUpperCase(); }
function _dcRp(v) { return 'Rp' + Math.round(v || 0).toLocaleString('id-ID'); }
function _dcYmd(offsetHari) {
  var d = new Date(); d.setDate(d.getDate() + (offsetHari || 0));
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function _dcTgl(ymd) {
  if (!ymd) return '—';
  var p = String(ymd).slice(0, 10).split('-');
  if (p.length !== 3) return '—';
  var bln = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return Number(p[2]) + ' ' + (bln[Number(p[1]) - 1] || '') + ' ' + p[0];
}
function _dcNorm(t) { return String(t == null ? '' : t).toLowerCase().replace(/[_\-\s]+/g, ' ').trim(); }

// Perkiraan habis = sisa ÷ kecepatan jual 30 hari terakhir
function _dcEst(sisa, s30) {
  if (sisa <= 0) return { t: 'Habis', cls: 'dc-habis' };
  if (!s30)      return { t: 'Tidak laku 30 hr', cls: 'dc-warn' };
  var h = Math.ceil(sisa / (s30 / 30));
  if (h > 365) return { t: '> 1 tahun', cls: 'dc-warn' };
  return { t: '± ' + h + ' hari', cls: h > 90 ? 'dc-warn' : '' };
}

// ─── LOAD ─────────────────────────────────────────────────────
async function loadDiscontinue() {
  var body = document.getElementById('dc-body');
  if (body && !_dcAll.length) body.innerHTML = '<div class="dc-empty">Memuat data...</div>';
  try {
    var dari30 = _dcYmd(-30), dari7 = _dcYmd(-7);
    var res = await Promise.all([
      dbGet('produk', '&order=katalog.asc,sku_variasi.asc'),
      dbGet('stok', '&select=sku_variasi,stok_masuk'),
      // stok keluar all-time: penjualan via dropship (kirim_dropship) tidak mengurangi stok (aturan RULES.md)
      dbGet('jurnal_penjualan', '&select=sku,qty&kirim_dropship=eq.false&or=(order_status.neq.CANCELLED,order_status.is.null)'),
      // kecepatan jual: semua penjualan (tidak difilter dropship), sama dengan Stok Produk
      dbGet('jurnal_penjualan', '&select=sku,qty,tanggal&or=(order_status.neq.CANCELLED,order_status.is.null)&tanggal=gte.' + dari30)
    ]);
    var masuk = {}, keluar = {}, s7 = {}, s30 = {};
    res[1].forEach(function(s) { var k = _dcKey(s.sku_variasi); if (k) masuk[k] = s.stok_masuk || 0; });
    res[2].forEach(function(j) { var k = _dcKey(j.sku); if (k) keluar[k] = (keluar[k] || 0) + (j.qty || 0); });
    res[3].forEach(function(j) {
      var k = _dcKey(j.sku); if (!k) return;
      s30[k] = (s30[k] || 0) + (j.qty || 0);
      if (String(j.tanggal || '').slice(0, 10) >= dari7) s7[k] = (s7[k] || 0) + (j.qty || 0);
    });
    _dcAll = res[0].filter(function(p) { return !p.arsip; }).map(function(p) {
      var k = _dcKey(p.sku_variasi);
      var sisa = (masuk[k] || 0) - (keluar[k] || 0);
      return {
        id: p.id, katalog: p.katalog || '—', sku: p.sku_variasi || '—', boss: (p.boss || '').trim(),
        hpp: p.hpp || 0, kat: p.kategori_produk || 'aktif', disc: zIsDiscontinue(p), tgl: p.discontinue_tgl || '',
        sisa: sisa, s7: s7[k] || 0, s30: s30[k] || 0, nilai: sisa > 0 ? sisa * (p.hpp || 0) : 0
      };
    });
    _dcRows = _dcAll.filter(function(r) { return r.disc; });
    var ada = {};
    _dcRows.forEach(function(r) { ada[r.id] = true; });
    Object.keys(_dcSel).forEach(function(id) { if (!ada[id]) delete _dcSel[id]; });
    if (_dcSup && !_dcRows.some(function(r) { return r.boss === _dcSup; })) _dcSup = '';
    _dcRender();
  } catch (err) {
    if (body) body.innerHTML = '<div class="dc-empty" style="color:var(--danger)">Gagal memuat: ' + _dcEsc((err && err.message) || err) + '</div>';
  }
}

// ─── RENDER ───────────────────────────────────────────────────
function _dcVisible() { return _dcRows.filter(function(r) { return !_dcSup || r.boss === _dcSup; }); }

function _dcRender() {
  var rows = _dcVisible();

  // pilihan supplier
  var sel = document.getElementById('dc-filter-sup');
  if (sel) {
    var sups = Array.from(new Set(_dcRows.map(function(r) { return r.boss; }).filter(Boolean))).sort();
    sel.innerHTML = '<option value="">Semua Supplier</option>' + sups.map(function(s) {
      return '<option value="' + _dcEsc(s) + '"' + (s === _dcSup ? ' selected' : '') + '>' + _dcEsc(s) + '</option>';
    }).join('');
  }

  // kelompok per katalog, urut nilai stok terbesar dulu
  var map = {};
  rows.forEach(function(r) { (map[r.katalog] = map[r.katalog] || []).push(r); });
  _dcGroups = Object.keys(map).map(function(k) {
    var rs = _produkSortWarnaSize(map[k]);
    var tgls = rs.map(function(r) { return r.tgl; }).filter(Boolean).sort();
    var sups = Array.from(new Set(rs.map(function(r) { return r.boss; }).filter(Boolean)));
    return {
      katalog: k, rows: rs,
      sisa: rs.reduce(function(s, r) { return s + Math.max(0, r.sisa); }, 0),
      s7: rs.reduce(function(s, r) { return s + r.s7; }, 0),
      s30: rs.reduce(function(s, r) { return s + r.s30; }, 0),
      nilai: rs.reduce(function(s, r) { return s + r.nilai; }, 0),
      tgl: tgls[0] || '', sups: sups
    };
  }).sort(function(a, b) { return (b.nilai - a.nilai) || a.katalog.localeCompare(b.katalog); });

  // kartu ringkasan
  var totSisa = rows.reduce(function(s, r) { return s + Math.max(0, r.sisa); }, 0);
  var totNilai = rows.reduce(function(s, r) { return s + r.nilai; }, 0);
  var siap = rows.filter(function(r) { return r.sisa <= 0; }).length;
  var mt = document.getElementById('dc-metrics');
  if (mt) mt.innerHTML =
      '<div class="metric"><div class="m-label">SKU Discontinue</div><div class="m-value">' + rows.length + '</div><div class="m-delta">' + _dcGroups.length + ' katalog</div></div>'
    + '<div class="metric"><div class="m-label">Sisa Stok</div><div class="m-value">' + totSisa.toLocaleString('id-ID') + '</div><div class="m-delta">pcs tersisa</div></div>'
    + '<div class="metric"><div class="m-label">Nilai Stok Tertahan</div><div class="m-value">' + _dcRp(totNilai) + '</div><div class="m-delta">HPP × sisa</div></div>'
    + '<div class="metric"><div class="m-label">Siap Arsip</div><div class="m-value">' + siap + '</div><div class="m-delta">SKU, stok sudah 0</div></div>';

  var body = document.getElementById('dc-body');
  if (!body) return;
  if (!rows.length) {
    body.innerHTML = '<div class="dc-empty">' + (_dcRows.length
      ? 'Tidak ada SKU discontinue untuk supplier ini.'
      : 'Belum ada SKU discontinue.<br>Tambahkan lewat tombol <b>Tambah SKU</b> di atas, atau Kelola Produk › Edit › pilih SKU › <b>Discontinue</b>.') + '</div>';
    _dcPaintBar();
    return;
  }

  var html = '<table class="tbl"><thead><tr>'
    + '<th class="dc-c"></th><th>Katalog / SKU</th><th class="dc-r">Sisa</th><th class="dc-r dc-hide-s">7 Hr</th><th class="dc-r">30 Hr</th>'
    + '<th>Perkiraan Habis</th><th class="dc-r">Nilai Stok</th><th class="dc-hide-s">Supplier</th><th class="dc-hide-s">Discontinue</th>'
    + '</tr></thead><tbody>';
  _dcGroups.forEach(function(g, gi) {
    var open = _dcOpen[g.katalog] === true;
    var allSel = g.rows.every(function(r) { return _dcSel[r.id]; });
    var est = _dcEst(g.sisa, g.s30);
    html += '<tr class="dc-g" onclick="dcToggleOpen(' + gi + ')">'
      + '<td class="dc-c"><input type="checkbox" ' + (allSel ? 'checked' : '') + ' onclick="event.stopPropagation();dcToggleKat(' + gi + ',this.checked)" style="cursor:pointer"></td>'
      + '<td><div class="dc-kat"><i class="ti ti-chevron-' + (open ? 'down' : 'right') + '"></i>' + _dcEsc(g.katalog) + '</div><div class="dc-sub">' + g.rows.length + ' varian</div></td>'
      + '<td class="dc-r"><b>' + g.sisa.toLocaleString('id-ID') + '</b></td>'
      + '<td class="dc-r dc-hide-s">' + g.s7 + '</td>'
      + '<td class="dc-r">' + g.s30 + '</td>'
      + '<td class="' + est.cls + '">' + est.t + '</td>'
      + '<td class="dc-r">' + (g.nilai > 0 ? _dcRp(g.nilai) : '—') + '</td>'
      + '<td class="dc-hide-s">' + (g.sups.length > 1 ? g.sups.length + ' supplier' : _dcEsc(g.sups[0] || '—')) + '</td>'
      + '<td class="dc-hide-s">' + _dcTgl(g.tgl) + '</td></tr>';
    if (open) {
      g.rows.forEach(function(r) {
        var e = _dcEst(r.sisa, r.s30);
        html += '<tr class="dc-v">'
          + '<td class="dc-c"><input type="checkbox" ' + (_dcSel[r.id] ? 'checked' : '') + ' onchange="dcToggle(' + r.id + ',this.checked)" style="cursor:pointer"></td>'
          + '<td class="dc-sku">' + _dcEsc(r.sku) + '</td>'
          + '<td class="dc-r"><b>' + r.sisa + '</b></td>'
          + '<td class="dc-r dc-hide-s">' + r.s7 + '</td>'
          + '<td class="dc-r">' + r.s30 + '</td>'
          + '<td class="' + e.cls + '">' + e.t + '</td>'
          + '<td class="dc-r">' + (r.nilai > 0 ? _dcRp(r.nilai) : '—') + '</td>'
          + '<td class="dc-hide-s">' + _dcEsc(r.boss || '—') + '</td>'
          + '<td class="dc-hide-s">' + _dcTgl(r.tgl) + '</td></tr>';
      });
    }
  });
  body.innerHTML = html + '</tbody></table>';
  _dcPaintBar();
  requestAnimationFrame(function() {
    if (typeof rerenderUI === 'function') rerenderUI(document.getElementById('page-discontinue'));
  });
}

function _dcPaintBar() {
  var n = Object.keys(_dcSel).length;
  var lbl = document.getElementById('dc-sel-n');
  if (lbl) lbl.textContent = n + ' dipilih';
  ['dc-btn-lepas', 'dc-btn-aktif', 'dc-btn-arsip'].forEach(function(id) {
    var b = document.getElementById(id);
    if (b) b.disabled = n === 0;
  });
}

// ─── INTERAKSI TABEL ──────────────────────────────────────────
function dcFilterSup(v) { _dcSup = v || ''; _dcSel = {}; _dcRender(); }
function dcToggleOpen(gi) { var g = _dcGroups[gi]; if (!g) return; _dcOpen[g.katalog] = !(_dcOpen[g.katalog] === true); _dcRender(); }
function dcToggle(id, on) { if (on) _dcSel[id] = true; else delete _dcSel[id]; _dcRender(); }
function dcToggleKat(gi, on) {
  var g = _dcGroups[gi]; if (!g) return;
  g.rows.forEach(function(r) { if (on) _dcSel[r.id] = true; else delete _dcSel[r.id]; });
  _dcRender();
}
function dcLepas() { _dcSel = {}; _dcRender(); }
function dcPilihHabis() {
  _dcVisible().forEach(function(r) { if (r.sisa <= 0) _dcSel[r.id] = true; });
  _dcRender();
}
function _dcSelRows() { return _dcRows.filter(function(r) { return _dcSel[r.id]; }); }
function _dcNames(rows) { return rows.slice(0, 6).map(function(r) { return r.sku; }).join(', ') + (rows.length > 6 ? ', …' : ''); }

// ─── AKSI: KEMBALIKAN KE AKTIF ────────────────────────────────
async function dcAktifkan() {
  if (_dcBusy) return;
  var rows = _dcSelRows();
  if (!rows.length) return;
  var ok = await zConfirm('Kembalikan ' + rows.length + ' SKU ke Aktif?\n' + _dcNames(rows)
    + '\n\nSKU kembali ikut daftar utama Stok Produk, saran Re-Stock, dan peringatan stok kritis.',
    { title: 'Kembalikan ke Aktif', ok: 'Kembalikan' });
  if (!ok) return;
  _dcBusy = true;
  try {
    for (var i = 0; i < rows.length; i++) await dbUpdate('produk', rows[i].id, zDiscontinuePayload(false));
    _dcSel = {};
  } catch (err) {
    alert('Gagal mengembalikan: ' + ((err && err.message) || err) + '\n\nSebagian SKU mungkin sudah kembali aktif — periksa daftar.');
  }
  _dcBusy = false;
  await loadDiscontinue();
}

// ─── AKSI: ARSIPKAN (hanya yang stoknya 0) ────────────────────
async function dcArsipkan() {
  if (_dcBusy) return;
  var rows = _dcSelRows();
  if (!rows.length) return;
  var siap = rows.filter(function(r) { return r.sisa <= 0; });
  var tahan = rows.filter(function(r) { return r.sisa > 0; });
  if (!siap.length) {
    alert('Belum bisa diarsipkan: ' + tahan.length + ' SKU masih punya stok.\n\n'
      + tahan.slice(0, 8).map(function(r) { return '• ' + r.sku + ' (' + r.sisa + ' pcs)'; }).join('\n')
      + (tahan.length > 8 ? '\n• …' : '')
      + '\n\nArsip hanya untuk SKU yang stoknya sudah 0. Tunggu terjual habis, atau koreksi stoknya lewat Stok Produk › Edit Stock.');
    return;
  }
  var ok = await zConfirm('Arsipkan ' + siap.length + ' SKU?\n' + _dcNames(siap)
    + (tahan.length ? '\n\n' + tahan.length + ' SKU lain yang masih punya stok TIDAK ikut diarsipkan.' : '')
    + '\n\nDisembunyikan dari Kelola Produk, Stok, Tambah Penjualan, dan Re-Stock. Riwayat penjualan, bon, dan laporan lama tetap utuh. Bisa dipulihkan dari menu Arsip di Kelola Produk.',
    { title: 'Arsipkan SKU', ok: 'Arsipkan' });
  if (!ok) return;
  _dcBusy = true;
  try {
    var tgl = _dcYmd(0);
    for (var i = 0; i < siap.length; i++) await dbUpdate('produk', siap[i].id, { arsip: true, arsip_tgl: tgl });
    _dcSel = {};
  } catch (err) {
    var msg = (err && err.message) || String(err);
    alert('Gagal mengarsipkan: ' + msg + (/arsip/i.test(msg) ? '\n\nKolom belum ada — jalankan zenoot-arsip-sku.sql di Supabase dulu.' : '') + '\n\nSebagian SKU mungkin sudah terarsip — periksa daftar.');
  }
  _dcBusy = false;
  await loadDiscontinue();
}

// ─── TAMBAH SKU DISCONTINUE (pilih banyak) ────────────────────
var _dcPickSel = {};    // produk.id -> terpilih
var _dcPickOpen = {};   // katalog -> terbuka
var _dcPickQ = '';
var _dcPickGroups = [];

function _dcPickEnsure() {
  if (document.getElementById('dc-pick-ov')) return;
  var ov = document.createElement('div');
  ov.id = 'dc-pick-ov';
  ov.onclick = function(e) { if (e.target === ov) dcPickClose(); };
  ov.innerHTML =
    '<div id="dc-pick-sheet">'
    + '<div class="dcp-h"><b>Tambah SKU Discontinue</b><button class="dcp-x" onclick="dcPickClose()" aria-label="Tutup">&times;</button></div>'
    + '<div class="dcp-note">Pilih SKU yang tidak akan diproduksi lagi. Sisa stoknya tetap dijual dan terbaca di Jurnal Penjualan.</div>'
    + '<div class="dcp-s"><i class="ti ti-search"></i><input id="dc-pick-q" type="search" placeholder="Cari SKU induk / variasi…" autocomplete="off" spellcheck="false" oninput="dcPickSearch(this.value)"></div>'
    + '<div id="dc-pick-list"></div>'
    + '<div class="dcp-f"><span id="dc-pick-n">0 dipilih</span><button class="btn btn-sm" onclick="dcPickClose()">Batal</button>'
    + '<button class="btn btn-sm btn-primary" id="dc-pick-ok" onclick="dcPickSimpan()" disabled>Tandai Discontinue</button></div>'
    + '</div>';
  document.body.appendChild(ov);
}

function dcTambahOpen() {
  _dcPickEnsure();
  _dcPickSel = {}; _dcPickOpen = {}; _dcPickQ = '';
  var q = document.getElementById('dc-pick-q'); if (q) q.value = '';
  document.getElementById('dc-pick-ov').classList.add('open');
  _dcPickRender();
  if (q) setTimeout(function() { q.focus(); }, 0);
}
function dcPickClose() { var ov = document.getElementById('dc-pick-ov'); if (ov) ov.classList.remove('open'); }
function dcPickSearch(v) { _dcPickQ = v || ''; _dcPickRender(); }

function _dcPickRender() {
  var tokens = _dcNorm(_dcPickQ).split(' ').filter(Boolean);
  var cocok = function(t) { var n = _dcNorm(t); return tokens.every(function(k) { return n.indexOf(k) >= 0; }); };
  var map = {};
  _dcAll.filter(function(r) { return !r.disc; }).forEach(function(r) { (map[r.katalog] = map[r.katalog] || []).push(r); });
  _dcPickGroups = Object.keys(map).sort(function(a, b) { return a.localeCompare(b); }).map(function(k) {
    var semua = _produkSortWarnaSize(map[k]);
    var katCocok = !tokens.length || cocok(k);
    var tampil = katCocok ? semua : semua.filter(function(r) { return cocok(r.sku); });
    return { katalog: k, rows: tampil, total: semua.length };
  }).filter(function(g) { return g.rows.length; });

  var list = document.getElementById('dc-pick-list');
  if (!list) return;
  if (!_dcPickGroups.length) {
    list.innerHTML = '<div class="dc-empty">' + (tokens.length ? 'Tidak ditemukan.' : 'Semua SKU aktif sudah berstatus discontinue.') + '</div>';
  } else {
    list.innerHTML = _dcPickGroups.map(function(g, gi) {
      var buka = tokens.length > 0 || _dcPickOpen[g.katalog] === true;
      var semuaDipilih = g.rows.every(function(r) { return _dcPickSel[r.id]; });
      var sisa = g.rows.reduce(function(s, r) { return s + Math.max(0, r.sisa); }, 0);
      var h = '<div class="dcp-g" onclick="dcPickToggleOpen(' + gi + ')">'
        + '<input type="checkbox" ' + (semuaDipilih ? 'checked' : '') + ' onclick="event.stopPropagation();dcPickToggleKat(' + gi + ',this.checked)" style="cursor:pointer">'
        + '<div class="dcp-grow"><div class="dcp-kat">' + _dcEsc(g.katalog) + '</div><div class="dcp-sub">' + g.rows.length + (g.rows.length !== g.total ? ' dari ' + g.total : '') + ' varian · sisa ' + sisa.toLocaleString('id-ID') + ' pcs</div></div>'
        + '<i class="ti ti-chevron-' + (buka ? 'down' : 'right') + '" style="color:var(--ink3)"></i></div>';
      if (buka) {
        h += g.rows.map(function(r) {
          return '<label class="dcp-v"><input type="checkbox" ' + (_dcPickSel[r.id] ? 'checked' : '') + ' onchange="dcPickToggle(' + r.id + ',this.checked)" style="cursor:pointer">'
            + '<span class="dcp-grow">' + _dcEsc(r.sku) + (r.kat !== 'aktif' ? '<span class="dcp-tag">' + _dcEsc(r.kat) + '</span>' : '') + '</span>'
            + '<span style="color:var(--ink3)">' + r.sisa + ' pcs</span></label>';
        }).join('');
      }
      return h;
    }).join('');
  }
  var n = Object.keys(_dcPickSel).length;
  var lbl = document.getElementById('dc-pick-n'); if (lbl) lbl.textContent = n + ' dipilih';
  var ok = document.getElementById('dc-pick-ok'); if (ok) ok.disabled = n === 0;
}

function dcPickToggleOpen(gi) { var g = _dcPickGroups[gi]; if (!g) return; _dcPickOpen[g.katalog] = !(_dcPickOpen[g.katalog] === true); _dcPickRender(); }
function dcPickToggle(id, on) { if (on) _dcPickSel[id] = true; else delete _dcPickSel[id]; _dcPickRender(); }
function dcPickToggleKat(gi, on) {
  var g = _dcPickGroups[gi]; if (!g) return;
  g.rows.forEach(function(r) { if (on) _dcPickSel[r.id] = true; else delete _dcPickSel[r.id]; });
  _dcPickRender();
}

async function dcPickSimpan() {
  if (_dcBusy) return;
  var rows = _dcAll.filter(function(r) { return _dcPickSel[r.id]; });
  if (!rows.length) return;
  var lain = rows.filter(function(r) { return r.kat !== 'aktif'; });
  var ok = await zConfirm('Tandai ' + rows.length + ' SKU sebagai Discontinue?\n' + _dcNames(rows)
    + (lain.length ? '\n\n' + lain.length + ' SKU berkategori lain (mis. ' + lain[0].kat + ') — kategorinya akan diganti jadi Discontinue.' : '')
    + '\n\nSKU tidak lagi muncul di daftar utama Stok Produk dan saran Re-Stock, tapi tetap bisa dipilih & terbaca di Jurnal Penjualan.',
    { title: 'Tandai Discontinue', ok: 'Tandai' });
  if (!ok) return;
  _dcBusy = true;
  try {
    var payload = zDiscontinuePayload(true);
    for (var i = 0; i < rows.length; i++) await dbUpdate('produk', rows[i].id, payload);
    dcPickClose();
  } catch (err) {
    var msg = (err && err.message) || String(err);
    alert('Gagal menandai: ' + msg + (/discontinue_tgl/i.test(msg) ? '\n\nKolom belum ada — jalankan zenoot-discontinue.sql di Supabase dulu.' : '') + '\n\nSebagian SKU mungkin sudah tertandai — periksa daftar.');
  }
  _dcBusy = false;
  await loadDiscontinue();
}

// ─── AUTO-LOAD SAAT NAVIGASI KE HALAMAN INI ───────────────────
document.addEventListener('zenot:page', function(e) {
  if (e.detail.page !== 'discontinue') return;
  _dcSel = {};
  loadDiscontinue();
});
