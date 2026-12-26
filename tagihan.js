// ─── TAGIHAN — satu modul untuk dua buku (Pribadi & Usaha) ─────────────────────
// 12 Des 2026 dibuat untuk app Pribadi (tagihan-pribadi.js); 23 Des 2026 dijadikan modul bersama: pribadi.html memakai halaman
// 'tagihan-pribadi', index.html (Usaha) memakai halaman 'tagihan'. Buku ditentukan window.ZENOT_PRIBADI.
// Isi daftar (urut jatuh tempo terdekat):
//   • akun Kewajiban buku itu yang punya tanggal jatuh tempo (kas_akun.jatuh_tempo_tgl, diisi di Kas & Jurnal › Kelola Akun › Edit akun
//     › "Jatuh Tempo Tagihan"); tagihan = saldo kewajiban saat ini dari jurnal (kpHitung).
//   • USAHA saja: cicilan pinjaman (tabel hutang → _zdKasCicilan di dashboard.js, aturan yang sama dengan Kecepatan Kas) dan satu baris
//     ringkasan Hutang Barang (bon supplier tidak punya tanggal jatuh tempo → tanpa tanggal, tidak masuk badge).
//   Akun kewajiban yang sudah punya jadwal cicilan di tabel hutang tampil SEKALI (lewat cicilannya).
// Riwayat pembayaran = baris jurnal yang men-DEBIT akun-akun itu. Halaman READ-ONLY; tombol Bayar membuka form yang sudah ada.
// Badge angka di tombol Tagihan topbar HP (tagihan-btn): jumlah tagihan bertanggal yang jatuh tempo ≤ 7 hari atau sudah lewat.

var _TG_PRIBADI = !!window.ZENOT_PRIBADI;
var _TG_ENTITAS = _TG_PRIBADI ? 'pribadi' : 'usaha';
var _TG_PAGE    = _TG_PRIBADI ? 'tagihan-pribadi' : 'tagihan';
var _TG_ROOT    = 'page-' + _TG_PAGE;

(function() {
  var root = document.getElementById(_TG_ROOT);
  if (!root) return;
  root.innerHTML = `
  <style>
    #${_TG_ROOT} .tg-grid { display:grid; grid-template-columns:repeat(2,1fr); gap:10px; margin-bottom:12px; }
    /* Daftar = baris fleksibel, BUKAN <table>: tabel melebar melewati layar HP (nominal & tombol Bayar terpotong). Kiri membungkus, kanan tetap utuh. */
    #${_TG_ROOT} .tg-row { display:flex; align-items:flex-start; justify-content:space-between; gap:12px; padding:12px 0; border-bottom:1px solid var(--ink4); }
    #${_TG_ROOT} .tg-row:last-child { border-bottom:none; }
    #${_TG_ROOT} .tg-main { flex:1 1 auto; min-width:0; }
    #${_TG_ROOT} .tg-nama { font-weight:700; font-size:14px; line-height:1.25; overflow-wrap:anywhere; }
    #${_TG_ROOT} .tg-ket { font-size:12px; color:var(--ink3); margin-top:2px; line-height:1.35; }
    #${_TG_ROOT} .tg-chip { font-size:11px; font-weight:700; margin-top:3px; }
    #${_TG_ROOT} .tg-side { flex:0 0 auto; display:flex; flex-direction:column; align-items:flex-end; gap:6px; text-align:right; }
    #${_TG_ROOT} .tg-nom { font-weight:800; font-size:14px; font-variant-numeric:tabular-nums; white-space:nowrap; }
    #${_TG_ROOT} .tg-kosong { padding:14px 0; color:var(--ink3); font-style:italic; font-size:13px; line-height:1.4; }
  </style>
  <div class="zd-tabbar" role="tablist">
    <div class="zd-tabbar-left"><button class="btn btn-sm" onclick="tgLoad()" title="Refresh"><i class="ti ti-refresh"></i></button></div>
    <button class="zd-tab active" data-tab="tagihan" onclick="tgTab('tagihan')"><i class="ti ti-calendar-due"></i> Tagihan</button>
    <button class="zd-tab" data-tab="riwayat" onclick="tgTab('riwayat')"><i class="ti ti-history"></i> Riwayat Pembayaran</button>
  </div>
  <div id="tg-pesan"></div>
  <div class="zd-tab-panel zd-tab-active" id="tg-tab-tagihan">
  <div class="tg-grid">
    <div class="metric"><div class="m-label">Total Tagihan</div><div class="m-value" id="tg-total">—</div><div class="m-delta">tagihan berjatuh tempo</div></div>
    <div class="metric"><div class="m-label">Terdekat</div><div class="m-value" id="tg-dekat">—</div><div class="m-delta" id="tg-dekat-sub">&nbsp;</div></div>
  </div>
  <div class="card" style="margin-bottom:12px">
    <div class="card-title"><i class="ti ti-calendar-due"></i> Tagihan</div>
    <div id="tg-tbody"><div class="tg-kosong">Memuat...</div></div>
  </div>
  </div>
  <div class="zd-tab-panel" id="tg-tab-riwayat">
  <div class="card">
    <div class="card-title"><i class="ti ti-history"></i> Riwayat Pembayaran</div>
    <div id="tg-riwayat"><div class="tg-kosong">Memuat...</div></div>
  </div>
  </div>
`;
})();

// Tab Tagihan | Riwayat Pembayaran (gaya sama dengan tab Dashboard: kelas zd-tabbar / zd-tab / zd-tab-panel di style.css)
function tgTab(nama) {
  document.querySelectorAll('#' + _TG_ROOT + ' .zd-tab').forEach(function(b) { b.classList.toggle('active', b.dataset.tab === nama); });
  document.querySelectorAll('#' + _TG_ROOT + ' .zd-tab-panel').forEach(function(p) { p.classList.toggle('zd-tab-active', p.id === 'tg-tab-' + nama); });
}

// Jatuh tempo berikutnya (hari ini masih dihitung) untuk tanggal tiap bulan; bulan pendek (mis. Feb) dipakai tanggal terakhir bulannya
function tgJatuhTempoBerikut(tgl, now) {
  var hari0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  function di(y, m) { return new Date(y, m, Math.min(tgl, new Date(y, m + 1, 0).getDate())); }
  var d = di(hari0.getFullYear(), hari0.getMonth());
  if (d < hari0) d = di(hari0.getFullYear(), hari0.getMonth() + 1);
  return { tanggal: d, sisaHari: Math.round((d - hari0) / 86400000) };
}
function _tgTgl(d) { return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }); }

// Ambil data mentah satu buku. Jurnal hanya baris yang menyentuh akun Kewajiban buku ini (cukup untuk saldo, cicilan, dan riwayat bayar;
// jauh lebih ringan daripada seluruh jurnal, jadi aman juga untuk badge yang dihitung saat app dibuka). denganBarang = ringkasan Hutang Barang.
async function tgAmbil(denganBarang) {
  var akun = (await dbGetAkun('&order=kode.asc')) || [];
  var kwj = akun.filter(function(a) { return a.kelompok === 'kewajiban' && a.entitas === _TG_ENTITAS && !a.peran; });
  var ids = kwj.map(function(a) { return a.id; }).join(',');
  var jurnal = ids ? (await dbGet('jurnal', '&or=(akun_debit_id.in.(' + ids + '),akun_kredit_id.in.(' + ids + '))&order=tanggal.asc')) || [] : [];
  var hutang = [], barang = null;
  if (!_TG_PRIBADI) {
    hutang = (await dbGet('hutang', '').catch(function() { return []; })) || [];
    if (denganBarang && typeof hsMuatHutangAktif === 'function') barang = await hsMuatHutangAktif().catch(function() { return null; });
  }
  return { akun: akun, jurnal: jurnal, hutang: hutang, barang: barang };
}

// Susun daftar tagihan dari data mentah. items sudah urut jatuh tempo; mendesak = jumlah tagihan bertanggal ≤ 7 hari / lewat (untuk badge).
function tgSusun(data) {
  var now = new Date();
  var kw = kpHitung(data.akun, data.jurnal, [], null, _TG_ENTITAS).kwj;
  var items = [], akunRiwayat = {};

  // Usaha: cicilan pinjaman dari tabel hutang (aturan sama dengan Kecepatan Kas di Dashboard)
  var akunCicilan = {};
  if (!_TG_PRIBADI && typeof _zdKasCicilan === 'function') {
    var akunMap = {}; data.akun.forEach(function(a) { akunMap[a.id] = a; });
    data.hutang.forEach(function(h) {
      var nom = h.frekuensi === 'tahunan' ? Number(h.cicilan_nominal) : Number(h.cicilan_per_bulan);
      if (h.akun_kwj_id != null && nom > 0 && parseInt(h.tgl_cicilan, 10)) { akunCicilan[String(h.akun_kwj_id)] = true; akunRiwayat[String(h.akun_kwj_id)] = (akunMap[h.akun_kwj_id] || {}).nama || 'Cicilan'; }
    });
    var hariIni = tglLokal();
    var cic = _zdKasCicilan(data.hutang, akunMap, data.jurnal, hariIni, _zdKasAddDays(hariIni, 31));
    var h0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var sudah = {};
    cic.items.forEach(function(c) {
      if (sudah[c.hid]) return;   // satu pinjaman = satu baris: cicilan paling awal yang belum dibayar (bulan depannya belum ditagih)
      sudah[c.hid] = true;
      var t = new Date(c.tgl + 'T00:00:00');
      items.push({ jenis: 'cicilan', nama: c.sup, tanggal: t, sisaHari: Math.round((t - h0) / 86400000), tagihan: c.amt, ket: c.label });
    });
  }

  // Akun kewajiban berjatuh tempo (yang belum diwakili cicilan di atas)
  kw.filter(function(a) { return a.jt > 0 && !akunCicilan[String(a.id)]; }).forEach(function(a) {
    var j = tgJatuhTempoBerikut(a.jt, now);
    items.push({ jenis: 'akun', nama: a.nama, tanggal: j.tanggal, sisaHari: j.sisaHari, tagihan: Math.max(0, a.saldo), ket: 'Jatuh tempo ' + _tgTgl(j.tanggal) + ' (tanggal ' + a.jt + ' tiap bulan)' });
    akunRiwayat[String(a.id)] = a.nama;
  });
  items.sort(function(x, y) { return x.sisaHari - y.sisaHari; });

  var mendesak = items.filter(function(x) { return x.tagihan > 0 && x.sisaHari <= 7; }).length;
  return { items: items, akunRiwayat: akunRiwayat, mendesak: mendesak, barang: data.barang };
}

function tgBarisHtml(x) {
  var warna = x.tagihan <= 0 ? 'var(--ink3)' : x.sisaHari < 0 || x.sisaHari <= 3 ? 'var(--danger)' : x.sisaHari <= 7 ? 'var(--warn)' : 'var(--ink3)';
  var status = x.tagihan <= 0 ? 'Tidak ada tagihan'
    : x.sisaHari < 0 ? 'Lewat ' + (-x.sisaHari) + ' hari'
    : x.sisaHari === 0 ? 'Jatuh tempo hari ini' : 'H-' + x.sisaHari;
  var ket = x.jenis === 'cicilan' ? x.ket + ' · jatuh tempo ' + _tgTgl(x.tanggal) : x.ket;
  return '<div class="tg-row"><div class="tg-main"><div class="tg-nama">' + _kpEsc(x.nama) + '</div>'
    + '<div class="tg-ket">' + _kpEsc(ket) + '</div>'
    + '<div class="tg-chip" style="color:' + warna + '">' + status + '</div></div>'
    + '<div class="tg-side"><div class="tg-nom">' + _kpRp(x.tagihan) + '</div>'
    + (x.tagihan > 0 ? '<button class="btn btn-sm" onclick="tgBayar(\'' + x.jenis + '\')"><i class="ti ti-cash"></i> Bayar</button>' : '') + '</div></div>';
}

function tgRender(h, jurnal, akunRows) {
  var daftar = h.items;
  var total = daftar.reduce(function(s, x) { return s + x.tagihan; }, 0);
  var set = function(id, t) { var el = document.getElementById(id); if (el) el.textContent = t; };
  set('tg-total', _kpRp(total));
  var dekat = daftar.filter(function(x) { return x.tagihan > 0; })[0];
  set('tg-dekat', dekat ? _tgTgl(dekat.tanggal) : '—');
  set('tg-dekat-sub', dekat ? dekat.nama + ' · ' + (dekat.sisaHari < 0 ? 'lewat ' + (-dekat.sisaHari) + ' hari' : dekat.sisaHari === 0 ? 'hari ini' : 'H-' + dekat.sisaHari) : 'tidak ada tagihan');

  var baris = daftar.map(tgBarisHtml);
  if (h.barang && h.barang.length) {   // ringkasan Hutang Barang (Usaha): tanpa tanggal, buka halaman Hutang Barang
    var sisa = h.barang.reduce(function(t, g) { return t + g.totalSisa; }, 0);
    var nBon = h.barang.reduce(function(t, g) { return t + g.bons.length; }, 0);
    baris.push('<div class="tg-row"><div class="tg-main"><div class="tg-nama">Hutang Barang</div>'
      + '<div class="tg-ket">' + h.barang.length + ' supplier · ' + nBon + ' bon belum lunas (tanpa tanggal jatuh tempo)</div></div>'
      + '<div class="tg-side"><div class="tg-nom">' + _kpRp(sisa) + '</div><button class="btn btn-sm" onclick="tgBayar(\'barang\')"><i class="ti ti-truck-delivery"></i> Buka</button></div></div>');
  }
  var tb = document.getElementById('tg-tbody');
  if (tb) tb.innerHTML = baris.length ? baris.join('') :
    '<div class="tg-kosong">Belum ada tagihan. Atur tanggal jatuh tempo di Kas & Jurnal › Kelola Akun › edit akun Kewajiban › Jatuh Tempo Tagihan' + (_TG_PRIBADI ? '' : ', atau isi jadwal cicilan di Hutang Aing') + '.</div>';

  var akunMap = {}; (akunRows || []).forEach(function(a) { akunMap[a.id] = a; });
  var bayar = (jurnal || []).filter(function(r) { return h.akunRiwayat[String(r.akun_debit_id)]; }).slice().reverse().slice(0, 15);
  var rb = document.getElementById('tg-riwayat');
  if (rb) rb.innerHTML = bayar.length ? bayar.map(function(r) {
    var lawan = akunMap[r.akun_kredit_id], tg = String(r.tanggal || '').split('-');
    var tgl = tg.length === 3 ? tg[2] + '/' + tg[1] + '/' + tg[0].slice(2) : '—';
    return '<div class="tg-row"><div class="tg-main"><div class="tg-nama">' + _kpEsc(h.akunRiwayat[String(r.akun_debit_id)]) + '</div>'
      + '<div class="tg-ket">' + tgl + ' · dari ' + _kpEsc(lawan ? lawan.nama : '—') + '</div></div>'
      + '<div class="tg-side"><div class="tg-nom">' + _kpRp(r.nominal || r.debit || 0) + '</div></div></div>';
  }).join('') : '<div class="tg-kosong">Belum ada pembayaran tercatat</div>';
}

async function tgLoad() {
  try {
    var data = await tgAmbil(true);
    var pesan = document.getElementById('tg-pesan');
    if (pesan) pesan.innerHTML = (data.akun.length && data.akun[0].jatuh_tempo_tgl === undefined)
      ? '<div class="kp-note kp-warn">Kolom jatuh tempo belum ada di database — jalankan zenoot-jatuh-tempo.sql di Supabase dulu.</div>' : '';
    var h = tgSusun(data);
    tgRender(h, data.jurnal, data.akun);
    tgBadgeSet(h.mendesak);
    _tgBadgeT = Date.now();
  } catch (e) {
    var p = document.getElementById('tg-pesan');
    if (p) p.innerHTML = '<div class="kp-note kp-warn">Gagal memuat: ' + _kpEsc(e.message) + '</div>';
  }
}

// Bayar akun / cicilan = buka Kas & Jurnal langsung di form Bayar Pinjaman (nominal & akun diisi di sana); Hutang Barang = halaman Hutang Barang.
function tgBayar(jenis) {
  if (typeof gotoPage !== 'function') return;
  if (jenis === 'barang') { gotoPage('hutang-supplier'); return; }
  gotoPage('kas');
  setTimeout(function() { if (typeof kasShowForm === 'function') kasShowForm(); if (typeof kasBrimoSelectTipe === 'function') kasBrimoSelectTipe('bayar_pinjaman'); }, 250);
}

// Tombol Tagihan di topbar HP (index.html & pribadi.html)
function tgBuka() { if (typeof gotoPage === 'function') gotoPage(_TG_PAGE); }
var _tgBadgeT = 0;
function tgBadgeSet(n) {
  var el = document.getElementById('tagihan-badge');
  if (!el) return;
  el.textContent = n > 99 ? '99+' : String(n);
  el.style.display = n > 0 ? '' : 'none';
}
async function tgBadgeRefresh() {
  _tgBadgeT = Date.now();
  try { tgBadgeSet(tgSusun(await tgAmbil(false)).mendesak); } catch (e) { /* badge cuma pemanis: gagal → tetap seperti sebelumnya */ }
}

document.addEventListener('zenot:page', function(e) {
  var page = e && e.detail && e.detail.page;
  if (page === _TG_PAGE) { tgTab('tagihan'); tgLoad(); }
  else if (Date.now() - _tgBadgeT > 60000) tgBadgeRefresh();   // badge ikut segar sesudah bayar di halaman lain
});
setTimeout(function() { if (!_tgBadgeT) tgBadgeRefresh(); }, 2500);   // hitung sekali setelah app siap
