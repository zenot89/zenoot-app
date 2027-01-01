// ─── TAGIHAN — satu modul untuk dua buku (Pribadi & Usaha) ─────────────────────
// 12 Des 2026 dibuat untuk app Pribadi (tagihan-pribadi.js); 23 Des 2026 dijadikan modul bersama: pribadi.html memakai halaman
// 'tagihan-pribadi', index.html (Usaha) memakai halaman 'tagihan'. Buku ditentukan window.ZENOT_PRIBADI.
// Isi daftar (urut jatuh tempo terdekat):
//   • akun Kewajiban buku itu yang punya tanggal jatuh tempo (kas_akun.jatuh_tempo_tgl, diisi di Kas & Jurnal › Kelola Akun › Edit akun
//     › "Jatuh Tempo Tagihan"); tagihan = saldo kewajiban saat ini dari jurnal (kpHitung).
//   • USAHA saja: cicilan pinjaman (tabel hutang → _zdKasCicilan di dashboard.js, aturan yang sama dengan Kecepatan Kas) dan satu baris
//     ringkasan Hutang Barang (bon supplier tidak punya tanggal jatuh tempo → tanpa tanggal, tidak masuk badge).
//   Akun kewajiban yang sudah punya jadwal cicilan di tabel hutang tampil SEKALI (lewat cicilannya).
//   • TAGIHAN RUTIN (28 Des 2026, dua buku): akun BEBAN yang diberi tanggal tagihan (Wifi, Kontrakan, dst) — lihat tgRutinItems.
// Riwayat pembayaran = baris jurnal yang men-DEBIT akun-akun itu. Halaman READ-ONLY; tombol Bayar membuka form yang sudah ada.
// Badge angka di tombol Tagihan topbar HP (tagihan-btn): jumlah tagihan bertanggal yang jatuh tempo ≤ 7 hari atau sudah lewat.

var _TG_PRIBADI = !!window.ZENOT_PRIBADI;
var _TG_ENTITAS = _TG_PRIBADI ? 'pribadi' : 'usaha';
var _TG_PAGE    = _TG_PRIBADI ? 'tagihan-pribadi' : 'tagihan';
var _TG_ROOT    = 'page-' + _TG_PAGE;
var _TG_LABEL   = _TG_PRIBADI ? 'Tagihan Pribadi' : 'Tagihan Usaha';

(function() {
  var root = document.getElementById(_TG_ROOT);
  if (!root) return;
  root.innerHTML = `
  <style>
    /* Halaman FULL-HEIGHT (terdaftar di fullHeightPages app.js): bagian atas DIAM (kartu total + baris judul), HANYA daftar yang scroll.
       Pola sama dengan #page-hutang-supplier: .active flex-column + flex:1 1 0 + min-height:0 supaya iOS Safari tidak collapse. */
    #${_TG_ROOT}.active { display:flex !important; flex-direction:column !important; }
    #${_TG_ROOT} { flex:1 1 0; min-height:0; height:100%; padding:10px; box-sizing:border-box; overflow:hidden; }
    #${_TG_ROOT} #tg-pesan:empty { display:none; }
    #${_TG_ROOT} .tg-grid { flex-shrink:0; display:grid; grid-template-columns:repeat(2,1fr); gap:10px; margin-bottom:10px; }
    #${_TG_ROOT} .tg-kartu { flex:1 1 0; min-height:0; display:flex; flex-direction:column; overflow:hidden; margin-bottom:0; }
    /* Baris judul (diam): [1 refresh] [ikon + judul] ........ [2 ikon Riwayat] [3 BACK] — satu baris sejajar */
    #${_TG_ROOT} .tg-judul { flex-shrink:0; display:flex; align-items:center; gap:8px; padding-bottom:10px; border-bottom:1px solid var(--ink4); }
    #${_TG_ROOT} .tg-judul .btn { height:34px; min-width:36px; padding:0 9px; flex-shrink:0; }
    #${_TG_ROOT} .tg-judul-teks { flex:1 1 auto; min-width:0; display:flex; align-items:center; gap:6px; font-weight:800; font-size:15px; white-space:nowrap; }
    #${_TG_ROOT} .tg-judul-teks span { overflow:hidden; text-overflow:ellipsis; }
    #${_TG_ROOT} .tg-judul-teks i { flex-shrink:0; color:var(--ink3); }
    #${_TG_ROOT} .tg-kanan { display:flex; align-items:center; gap:6px; flex-shrink:0; }
    #${_TG_ROOT} .tg-ikon { display:inline-flex; align-items:center; justify-content:center; height:34px; min-width:36px; padding:0 9px; border:1px solid var(--ink4); border-radius:8px; background:var(--cream2); color:var(--ink); font:700 12px var(--f); cursor:pointer; touch-action:manipulation; -webkit-tap-highlight-color:transparent; }
    #${_TG_ROOT} .tg-ikon img { width:20px; height:20px; object-fit:contain; display:block; pointer-events:none; }
    #${_TG_ROOT} .tg-ikon:active { opacity:.6; }
    #${_TG_ROOT} .tg-ikon.aktif { background:var(--ink); border-color:var(--ink); color:var(--cream); }
    #${_TG_ROOT} .tg-ikon.aktif img { filter:invert(1); }
    #${_TG_ROOT} .tg-back { padding:0 12px; letter-spacing:.08em; }
    /* Daftar = satu-satunya area scroll. Baris fleksibel, BUKAN <table>: tabel melebar melewati layar HP (nominal & tombol Bayar terpotong). */
    #${_TG_ROOT} .tg-panel { display:none; }
    #${_TG_ROOT} .tg-panel.tg-aktif { display:block; flex:1 1 0; min-height:0; overflow-y:auto; overflow-x:hidden; overscroll-behavior:contain; }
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
  <div id="tg-pesan"></div>
  <div class="tg-grid">
    <div class="metric"><div class="m-label">Total Tagihan</div><div class="m-value" id="tg-total">—</div><div class="m-delta">tagihan berjatuh tempo</div></div>
    <div class="metric"><div class="m-label" id="tg-dekat-label">Minggu Ini</div><div class="m-value" id="tg-dekat">—</div><div class="m-delta" id="tg-dekat-sub">&nbsp;</div></div>
  </div>
  <div class="card tg-kartu">
    <div class="tg-judul">
      <button class="btn btn-sm" onclick="tgLoad()" title="Refresh" aria-label="Refresh"><i class="ti ti-refresh"></i></button>
      <div class="tg-judul-teks"><i class="ti ti-calendar-due"></i><span id="tg-judul-teks">${_TG_LABEL}</span></div>
      <div class="tg-kanan">
        <button class="tg-ikon" id="tg-btn-riwayat" onclick="tgTab(this.classList.contains('aktif') ? 'tagihan' : 'riwayat')" title="Riwayat Pembayaran" aria-label="Riwayat Pembayaran"><img src="assets/img/riwayat-icon.png" alt=""></button>
        <button class="tg-ikon tg-back" onclick="tgKembali()" title="Kembali" aria-label="Kembali">BACK</button>
      </div>
    </div>
    <div class="tg-panel tg-aktif" id="tg-tab-tagihan"><div id="tg-tbody"><div class="tg-kosong">Memuat...</div></div></div>
    <div class="tg-panel" id="tg-tab-riwayat"><div id="tg-riwayat"><div class="tg-kosong">Memuat...</div></div></div>
  </div>
`;
})();

// Ganti panel: 'tagihan' (daftar) | 'riwayat'. Ikon Riwayat menyala saat Riwayat terbuka (ketuk lagi = balik); judul ikut berganti.
function tgTab(nama) {
  var ik = document.getElementById('tg-btn-riwayat');
  if (ik) ik.classList.toggle('aktif', nama === 'riwayat');
  var jd = document.getElementById('tg-judul-teks');
  if (jd) jd.textContent = nama === 'riwayat' ? 'Riwayat Bayar' : _TG_LABEL;
  document.querySelectorAll('#' + _TG_ROOT + ' .tg-panel').forEach(function(p) {
    var on = p.id === 'tg-tab-' + nama;
    p.classList.toggle('tg-aktif', on);
    if (on) p.scrollTop = 0;
  });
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
  // Tagihan rutin: akun BEBAN yang diberi tanggal tagihan (Wifi, Kontrakan, dst). Nominal = Anggaran bulanan (kas_anggaran); sudah dibayar atau belum
  // = jurnal yang men-DEBIT akun itu sejak awal bulan lalu.
  var rutin = akun.filter(function(a) { return a.kelompok === 'beban' && a.entitas === _TG_ENTITAS && !a.peran && parseInt(a.jatuh_tempo_tgl, 10) > 0; });
  var bayarRutin = [], anggaran = [];
  if (rutin.length) {
    var rid = rutin.map(function(a) { return a.id; }).join(',');
    var n = new Date();
    var mulai = tglLokal(new Date(n.getFullYear(), n.getMonth() - 1, 1));
    bayarRutin = (await dbGet('jurnal', '&akun_debit_id=in.(' + rid + ')&tanggal=gte.' + mulai + '&order=tanggal.asc').catch(function() { return []; })) || [];
    anggaran = (await dbGet('kas_anggaran', '&akun_id=in.(' + rid + ')&order=bulan.desc').catch(function() { return []; })) || [];
  }
  return { akun: akun, jurnal: jurnal, hutang: hutang, barang: barang, rutin: rutin, bayarRutin: bayarRutin, anggaran: anggaran };
}

// Susun daftar tagihan dari data mentah. items sudah urut jatuh tempo; mendesak = jumlah tagihan bertanggal ≤ 7 hari / lewat (untuk badge).
function _tgYm(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
function _tgJtBulan(y, m, jt) { return new Date(y, m, Math.min(jt, new Date(y, m + 1, 0).getDate())); }   // m boleh 12 (Date menormalkan); tgl 31 di bulan pendek → tanggal terakhir
// Tagihan rutin (akun Beban dengan tanggal tagihan): satu item per akun.
//  nominal bulan ini = Anggaran bulan itu (atau Anggaran terakhir sebelumnya) → kalau tidak ada, total yang dibayar bulan lalu;
//  sudah dibayar = jumlah jurnal yang men-DEBIT akun itu di bulan yang sama (cara hitung sama dengan cicilan: per bulan kalender).
//  Bulan ini belum lunas → tagih bulan ini (lewat tanggal = "Lewat N hari"); sudah lunas → tampil tagihan bulan depan.
function tgRutinItems(data, now) {
  var h0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  var ym0 = _tgYm(h0), ym1 = _tgYm(new Date(h0.getFullYear(), h0.getMonth() + 1, 1)), ymLalu = _tgYm(new Date(h0.getFullYear(), h0.getMonth() - 1, 1));
  var out = [];
  (data.rutin || []).forEach(function(a) {
    var jt = parseInt(a.jatuh_tempo_tgl, 10);
    var bayar = {};
    (data.bayarRutin || []).forEach(function(r) {
      if (String(r.akun_debit_id) !== String(a.id)) return;
      var ym = String(r.tanggal).slice(0, 7);
      bayar[ym] = (bayar[ym] || 0) + (Number(r.nominal || r.debit) || 0);
    });
    var ang = (data.anggaran || []).filter(function(g) { return String(g.akun_id) === String(a.id); });   // urut bulan menurun
    var g0 = ang.find(function(x) { return x.bulan === ym0; }) || ang.find(function(x) { return x.bulan < ym0; });
    var angNom0 = g0 && Number(g0.nominal) > 0 ? Number(g0.nominal) : 0;
    var nom0 = angNom0 || bayar[ymLalu] || 0;
    var sumber = angNom0 ? 'anggaran bulanan' : (nom0 > 0 ? 'berdasar pembayaran bulan lalu' : '');
    var paid0 = bayar[ym0] || 0;
    var lunasBulanIni = nom0 > 0 && paid0 >= nom0;
    var due, nominal, paid;
    if (lunasBulanIni) {
      var g1 = ang.find(function(x) { return x.bulan === ym1; });
      nominal = g1 && Number(g1.nominal) > 0 ? Number(g1.nominal) : nom0;
      paid = bayar[ym1] || 0;
      due = _tgJtBulan(h0.getFullYear(), h0.getMonth() + 1, jt);
    } else {
      nominal = nom0; paid = paid0;
      due = _tgJtBulan(h0.getFullYear(), h0.getMonth(), jt);
    }
    var sisa = Math.max(0, nominal - paid);
    var ket = 'Tagihan rutin · tanggal ' + jt + ' tiap bulan';
    if (nominal <= 0) ket += ' · nominal belum diatur (isi Anggaran bulan ini)';
    else if (lunasBulanIni) ket += ' · bulan ini sudah dibayar ' + _kpRp(paid0);
    else ket += ' · ' + sumber + (paid > 0 ? ' · sudah dibayar ' + _kpRp(paid) : '');
    out.push({ jenis: 'rutin', tipe: 'keluar', akunId: a.id, nama: a.nama, tanggal: due, sisaHari: Math.round((due - h0) / 86400000), tagihan: sisa, saldo: 0, tanpaNominal: nominal <= 0, ket: ket });
  });
  return out;
}
// ── Skema siklus tagihan (buku Pribadi) ──────────────────────────────────────────
//   Transaksi tgl 1–24  → tagihan tgl 5 bulan berikutnya.
//   Transaksi tgl 25–31 → tagihan tgl 5 dua bulan berikutnya.
//   Contoh: 23 Des → 5 Jan · 26 Des → 5 Feb · 2 Jan → 5 Feb · 3 Feb → 5 Mar · 25 Jan → 5 Mar.
function tgTagihanDariTransaksi(tanggalStr) {
  var p = String(tanggalStr).split('-');
  var y = +p[0], m = +p[1] - 1, d = +p[2];
  return new Date(y, m + (d >= 25 ? 2 : 1), 5);
}
// Tagihan per akun kewajiban = transaksi (kredit) per siklus − pembayaran (debit). Pembayaran dialokasikan ke tagihan TERTUA dulu.
// Hasil: daftar { tgl, total, sisa } untuk tiap tagihan yang punya transaksi.
function tgSiklusAkun(akunId, jurnal) {
  var owed = {}, bayar = 0;
  (jurnal || []).forEach(function(r) {
    var n = Number(r.nominal || r.debit) || 0;
    if (String(r.akun_kredit_id) === String(akunId)) {
      var b = tgTagihanDariTransaksi(r.tanggal), k = _tgYm(b);
      if (!owed[k]) owed[k] = { tgl: b, total: 0 };
      owed[k].total += n;
    } else if (String(r.akun_debit_id) === String(akunId)) bayar += n;
  });
  return Object.keys(owed).sort().map(function(k) {
    var use = Math.min(owed[k].total, bayar);
    bayar -= use;
    return { tgl: owed[k].tgl, total: owed[k].total, sisa: owed[k].total - use };
  });
}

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
      var hr = data.hutang.find(function(h) { return h.id === c.hid; }) || {};
      var kwA = kw.find(function(a) { return String(a.id) === String(hr.akun_kwj_id); });
      items.push({ jenis: 'cicilan', nama: c.sup, tanggal: t, sisaHari: Math.round((t - h0) / 86400000), tagihan: c.amt, ket: c.label,
        akunId: hr.akun_kwj_id != null ? hr.akun_kwj_id : null, saldo: kwA ? Math.max(0, kwA.saldo) : 0 });
    });
  }

  // Pribadi: akun kewajiban berjatuh tempo dihitung per SIKLUS transaksi (tgSiklusAkun), bukan total saldo
  if (_TG_PRIBADI) {
    var hari0P = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    kw.filter(function(a) { return a.jt > 0; }).forEach(function(a) {
      akunRiwayat[String(a.id)] = a.nama;
      var tagihan = tgSiklusAkun(a.id, data.jurnal).filter(function(x) { return x.sisa > 0; });
      if (!tagihan.length) tagihan = [{ tgl: tgJatuhTempoBerikut(a.jt, now).tanggal, sisa: 0 }];
      tagihan.forEach(function(t) {
        items.push({ jenis: 'akun', nama: a.nama, akunId: a.id, saldo: t.sisa, tanggal: t.tgl,
          sisaHari: Math.round((t.tgl - hari0P) / 86400000), tagihan: t.sisa,
          ket: 'Tagihan tanggal ' + _tgTgl(t.tgl) + ' · dari transaksi siklusnya' });
      });
    });
  }

  // Akun kewajiban berjatuh tempo (yang belum diwakili cicilan di atas; Pribadi sudah di atas)
  kw.filter(function(a) { return a.jt > 0 && !akunCicilan[String(a.id)] && !_TG_PRIBADI; }).forEach(function(a) {
    var j = tgJatuhTempoBerikut(a.jt, now);
    items.push({ jenis: 'akun', nama: a.nama, akunId: a.id, saldo: Math.max(0, a.saldo), tanggal: j.tanggal, sisaHari: j.sisaHari, tagihan: Math.max(0, a.saldo), ket: 'Jatuh tempo ' + _tgTgl(j.tanggal) + ' (tanggal ' + a.jt + ' tiap bulan)' });
    akunRiwayat[String(a.id)] = a.nama;
  });
  tgRutinItems(data, now).forEach(function(x) { items.push(x); akunRiwayat[String(x.akunId)] = x.nama; });
  items.sort(function(x, y) { return x.sisaHari - y.sisaHari; });

  var mendesak = items.filter(function(x) { return x.tagihan > 0 && x.sisaHari <= 7; }).length;
  return { items: items, akunRiwayat: akunRiwayat, mendesak: mendesak, barang: data.barang };
}

function tgStatus(x) {
  return {
    warna: x.tagihan <= 0 ? 'var(--ink3)' : x.sisaHari < 0 || x.sisaHari <= 3 ? 'var(--danger)' : x.sisaHari <= 7 ? 'var(--warn)' : 'var(--ink3)',
    teks: x.tanpaNominal ? 'Nominal belum diatur' : x.tagihan <= 0 ? 'Tidak ada tagihan' : x.sisaHari < 0 ? 'Lewat ' + (-x.sisaHari) + ' hari' : x.sisaHari === 0 ? 'Jatuh tempo hari ini' : 'H-' + x.sisaHari,
  };
}
function tgKet(x) { return x.jenis === 'cicilan' || x.jenis === 'rutin' ? x.ket + ' · jatuh tempo ' + _tgTgl(x.tanggal) : x.ket; }
function tgBarisHtml(x, i) {
  var st = tgStatus(x), warna = st.warna, status = st.teks, ket = tgKet(x);
  return '<div class="tg-row"><div class="tg-main"><div class="tg-nama">' + _kpEsc(x.nama) + '</div>'
    + '<div class="tg-ket">' + _kpEsc(ket) + '</div>'
    + '<div class="tg-chip" style="color:' + warna + '">' + status + '</div></div>'
    + '<div class="tg-side"><div class="tg-nom">' + _kpRp(x.tagihan) + '</div>'
    + (x.tagihan > 0 ? '<button class="btn btn-sm" onclick="tgBayar(' + i + ')"><i class="ti ti-cash"></i> Bayar</button>' : '') + '</div></div>';
}

// ── Minicard kanan: total tagihan MINGGU INI (Minggu–Sabtu). Tagihan yang sudah lewat tetap masuk minggu ini.
//    Kalau minggu ini tidak ada tagihan → minggu terdekat yang punya tagihan (label "Minggu Depan" bila persis minggu depan).
function _tgRentang(s, e) {
  var bS = s.toLocaleDateString('id-ID', { month: 'short' }), bE = e.toLocaleDateString('id-ID', { month: 'short' });
  return bS === bE ? s.getDate() + '–' + e.getDate() + ' ' + bE : s.getDate() + ' ' + bS + ' – ' + e.getDate() + ' ' + bE;
}
function tgMingguSusun(daftar, now) {
  var h0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  var mingguIni = new Date(h0.getFullYear(), h0.getMonth(), h0.getDate() - h0.getDay());          // Minggu
  var sabtuIni  = new Date(mingguIni.getFullYear(), mingguIni.getMonth(), mingguIni.getDate() + 6); // Sabtu
  var aktif = daftar.filter(function(x) { return x.tagihan > 0 && x.tanggal; });   // daftar sudah urut jatuh tempo
  var grup, start, label;
  var ini = aktif.filter(function(x) { return x.tanggal <= sabtuIni; });
  if (ini.length) { grup = ini; start = mingguIni; label = 'Minggu Ini'; }
  else if (aktif.length) {
    var t0 = aktif[0].tanggal;
    start = new Date(t0.getFullYear(), t0.getMonth(), t0.getDate() - t0.getDay());
    var end0 = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
    grup = aktif.filter(function(x) { return x.tanggal >= start && x.tanggal <= end0; });
    var depan = new Date(mingguIni.getFullYear(), mingguIni.getMonth(), mingguIni.getDate() + 7);
    label = start.getTime() === depan.getTime() ? 'Minggu Depan' : 'Tagihan Terdekat';
  } else return null;
  var end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
  var total = grup.reduce(function(t, x) { return t + x.tagihan; }, 0);
  return { label: label, start: start, end: end, grup: grup, total: total };
}

function tgRender(h, jurnal, akunRows) {
  var daftar = h.items;
  var total = daftar.reduce(function(s, x) { return s + x.tagihan; }, 0);
  var set = function(id, t) { var el = document.getElementById(id); if (el) el.textContent = t; };
  set('tg-total', _kpRp(total));
  var mg = tgMingguSusun(daftar, new Date());
  set('tg-dekat-label', mg ? mg.label : 'Minggu Ini');
  set('tg-dekat', mg ? _kpRp(mg.total) : '—');
  set('tg-dekat-sub', mg ? _tgRentang(mg.start, mg.end) + ' · ' + mg.grup.length + ' tagihan' : 'tidak ada tagihan');

  _tgItems = daftar;   // tgBayar(i) mengambil konteks dari sini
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
    '<div class="tg-kosong">Belum ada tagihan. Atur tanggal di Kas & Jurnal › Kelola Akun › edit akun Kewajiban (jatuh tempo) atau akun Beban (tagihan rutin seperti Wifi, Kontrakan)' + (_TG_PRIBADI ? '' : ', atau isi jadwal cicilan di Hutang Aing') + '.</div>';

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
    var semuaJurnal = data.jurnal.concat(data.bayarRutin).sort(function(x, y) { return String(x.tanggal).localeCompare(String(y.tanggal)); });
    tgRender(h, semuaJurnal, data.akun);
    tgBadgeSet(h.mendesak);
    _tgBadgeT = Date.now();
  } catch (e) {
    var p = document.getElementById('tg-pesan');
    if (p) p.innerHTML = '<div class="kp-note kp-warn">Gagal memuat: ' + _kpEsc(e.message) + '</div>';
  }
}

// Bayar akun / cicilan = buka Kas & Jurnal di form Bayar Pinjaman DENGAN konteks (akun, tagihan, sisa utang) → layar nominal menampilkan
// rincian + pilihan Bayar Penuh / Sebagian (kas.js: kasBayarTagihan). Hutang Barang = halaman Hutang Barang.
var _tgItems = [];
function tgBayar(arg) {
  if (typeof gotoPage !== 'function') return;
  if (arg === 'barang') { gotoPage('hutang-supplier'); return; }
  var x = _tgItems[arg];
  var st = x ? tgStatus(x) : null;
  var konteks = x ? { tipe: x.tipe || null, akunId: x.akunId != null ? x.akunId : null, nama: x.nama, tagihan: x.tagihan, saldo: x.saldo || 0, ket: tgKet(x), status: st.teks, warna: st.warna } : null;
  gotoPage('kas');
  setTimeout(function() {
    if (typeof kasBayarTagihan === 'function') kasBayarTagihan(konteks);
    else if (typeof kasShowForm === 'function') kasShowForm();
  }, 250);
}

// Tombol Kembali: dari panel Riwayat → balik ke daftar Tagihan; dari daftar → halaman yang membuka Tagihan tadi
var _tgSekarang = document.body && document.body.dataset ? (document.body.dataset.page || null) : null;
var _tgDari = null;
function tgKembali() {
  var rw = document.getElementById('tg-tab-riwayat');
  if (rw && rw.classList.contains('tg-aktif')) { tgTab('tagihan'); return; }
  if (typeof gotoPage !== 'function') return;
  var tujuan = _tgDari && _tgDari !== _TG_PAGE ? _tgDari : (_TG_PRIBADI ? 'kas' : 'dashboard');
  gotoPage(tujuan, document.querySelector('.nav-item[onclick*="gotoPage(\'' + tujuan + '\'"]'));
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
  if (page === _TG_PAGE) { if (_tgSekarang && _tgSekarang !== _TG_PAGE) _tgDari = _tgSekarang; tgTab('tagihan'); tgLoad(); }
  else if (Date.now() - _tgBadgeT > 60000) tgBadgeRefresh();   // badge ikut segar sesudah bayar di halaman lain
  _tgSekarang = page || _tgSekarang;
});
setTimeout(function() { if (!_tgBadgeT) tgBadgeRefresh(); }, 2500);   // hitung sekali setelah app siap
