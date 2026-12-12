// ─── TAGIHAN PRIBADI (12 Des 2026) ────────────────────────────────────────────
// Halaman app Pribadi (pribadi.html, di bawah Gadag): akun Kewajiban buku Pribadi yang punya tanggal jatuh tempo (kas_akun.jatuh_tempo_tgl,
// diisi di Kas & Jurnal › Kelola Akun › Edit akun › "Jatuh Tempo Tagihan"). Tagihan = saldo kewajiban saat ini dari jurnal (total terpakai);
// riwayat bayar = baris jurnal yang men-DEBIT akun itu. READ-ONLY; tombol Bayar membuka form Bayar Pinjaman di Cash Pribadi.

document.getElementById('page-tagihan-pribadi').innerHTML = `
  <style>
    #page-tagihan-pribadi td.num { text-align:right; font-variant-numeric:tabular-nums; white-space:nowrap; }
    #page-tagihan-pribadi .tg-grid { display:grid; grid-template-columns:repeat(2,1fr); gap:10px; margin-bottom:12px; }
    #page-tagihan-pribadi .tg-chip { font-size:11px; font-weight:700; }
  </style>
  <div class="zd-tabbar" role="tablist">
    <div class="zd-tabbar-left"><button class="btn btn-sm" onclick="tgLoad()" title="Refresh"><i class="ti ti-refresh"></i></button></div>
    <button class="zd-tab active" data-tab="tagihan" onclick="tgTab('tagihan')"><i class="ti ti-calendar-due"></i> Tagihan</button>
    <button class="zd-tab" data-tab="riwayat" onclick="tgTab('riwayat')"><i class="ti ti-history"></i> Riwayat Pembayaran</button>
  </div>
  <div id="tg-pesan"></div>
  <div class="zd-tab-panel zd-tab-active" id="tg-tab-tagihan">
  <div class="tg-grid">
    <div class="metric"><div class="m-label">Total Tagihan</div><div class="m-value" id="tg-total">—</div><div class="m-delta">akun berjatuh tempo</div></div>
    <div class="metric"><div class="m-label">Terdekat</div><div class="m-value" id="tg-dekat">—</div><div class="m-delta" id="tg-dekat-sub">&nbsp;</div></div>
  </div>
  <div class="card" style="margin-bottom:12px">
    <div class="card-title"><i class="ti ti-calendar-due"></i> Tagihan</div>
    <table class="tbl"><tbody id="tg-tbody"><tr><td style="color:var(--ink3);font-style:italic">Memuat...</td></tr></tbody></table>
  </div>
  </div>
  <div class="zd-tab-panel" id="tg-tab-riwayat">
  <div class="card">
    <div class="card-title"><i class="ti ti-history"></i> Riwayat Pembayaran</div>
    <table class="tbl"><tbody id="tg-riwayat"><tr><td style="color:var(--ink3);font-style:italic">Memuat...</td></tr></tbody></table>
  </div>
  </div>
`;

// Tab Tagihan | Riwayat Pembayaran (gaya sama dengan tab Dashboard: kelas zd-tabbar / zd-tab / zd-tab-panel di style.css)
function tgTab(nama) {
  document.querySelectorAll('#page-tagihan-pribadi .zd-tab').forEach(function(b) { b.classList.toggle('active', b.dataset.tab === nama); });
  document.querySelectorAll('#page-tagihan-pribadi .zd-tab-panel').forEach(function(p) { p.classList.toggle('zd-tab-active', p.id === 'tg-tab-' + nama); });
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

function tgRender(d, jurnal, akunRows) {
  var now = new Date();
  var daftar = d.kwj.filter(function(a) { return a.jt > 0; }).map(function(a) {
    var j = tgJatuhTempoBerikut(a.jt, now);
    return { a: a, tanggal: j.tanggal, sisaHari: j.sisaHari, tagihan: Math.max(0, a.saldo) };
  }).sort(function(x, y) { return x.sisaHari - y.sisaHari; });

  var total = daftar.reduce(function(s, x) { return s + x.tagihan; }, 0);
  var set = function(id, t) { var el = document.getElementById(id); if (el) el.textContent = t; };
  set('tg-total', _kpRp(total));
  var dekat = daftar.filter(function(x) { return x.tagihan > 0; })[0];
  set('tg-dekat', dekat ? _tgTgl(dekat.tanggal) : '—');
  set('tg-dekat-sub', dekat ? dekat.a.nama + ' · ' + (dekat.sisaHari === 0 ? 'hari ini' : 'H-' + dekat.sisaHari) : 'tidak ada tagihan');

  var tb = document.getElementById('tg-tbody');
  if (tb) tb.innerHTML = daftar.length ? daftar.map(function(x) {
    var warna = x.tagihan <= 0 ? 'var(--ink3)' : x.sisaHari <= 3 ? 'var(--danger)' : x.sisaHari <= 7 ? 'var(--warn)' : 'var(--ink3)';
    var status = x.tagihan <= 0 ? 'Tidak ada tagihan' : (x.sisaHari === 0 ? 'Jatuh tempo hari ini' : 'H-' + x.sisaHari);
    return '<tr><td>' + _kpEsc(x.a.nama)
      + '<div style="font-size:11px;color:var(--ink3);margin-top:2px">Jatuh tempo ' + _tgTgl(x.tanggal) + ' (tanggal ' + x.a.jt + ' tiap bulan)</div>'
      + '<div class="tg-chip" style="color:' + warna + '">' + status + '</div></td>'
      + '<td class="num"><div style="font-weight:700">' + _kpRp(x.tagihan) + '</div>'
      + (x.tagihan > 0 ? '<button class="btn btn-sm" style="margin-top:4px" onclick="tgBayar()"><i class="ti ti-cash"></i> Bayar</button>' : '') + '</td></tr>';
  }).join('') : '<tr><td style="color:var(--ink3);font-style:italic">Belum ada akun dengan tanggal jatuh tempo. Atur di Cash Pribadi › Kelola Akun › edit akun Kewajiban › Jatuh Tempo Tagihan.</td></tr>';

  var ids = {}; daftar.forEach(function(x) { ids[String(x.a.id)] = x.a.nama; });
  var akunMap = {}; (akunRows || []).forEach(function(a) { akunMap[a.id] = a; });
  var bayar = (jurnal || []).filter(function(r) { return ids[String(r.akun_debit_id)]; }).slice().reverse().slice(0, 15);
  var rb = document.getElementById('tg-riwayat');
  if (rb) rb.innerHTML = bayar.length ? bayar.map(function(r) {
    var lawan = akunMap[r.akun_kredit_id], tg = String(r.tanggal || '').split('-');
    var tgl = tg.length === 3 ? tg[2] + '/' + tg[1] + '/' + tg[0].slice(2) : '—';
    return '<tr><td>' + _kpEsc(ids[String(r.akun_debit_id)]) + '<div style="font-size:11px;color:var(--ink3)">' + tgl + ' · dari ' + _kpEsc(lawan ? lawan.nama : '—') + '</div></td>'
      + '<td class="num">' + _kpRp(r.nominal || r.debit || 0) + '</td></tr>';
  }).join('') : '<tr><td style="color:var(--ink3);font-style:italic">Belum ada pembayaran tercatat</td></tr>';
}

async function tgLoad() {
  try {
    var res = await Promise.all([dbGetAkun('&order=kode.asc'), dbGet('jurnal', '&order=tanggal.asc')]);
    var akun = res[0] || [], jurnal = res[1] || [];
    var pesan = document.getElementById('tg-pesan');
    if (pesan) pesan.innerHTML = (akun.length && akun[0].jatuh_tempo_tgl === undefined)
      ? '<div class="kp-note kp-warn">Kolom jatuh tempo belum ada di database — jalankan zenoot-jatuh-tempo.sql di Supabase dulu.</div>' : '';
    tgRender(kpHitung(akun, jurnal, [], null), jurnal, akun);
  } catch (e) {
    var p = document.getElementById('tg-pesan');
    if (p) p.innerHTML = '<div class="kp-note kp-warn">Gagal memuat: ' + _kpEsc(e.message) + '</div>';
  }
}

// Bayar = buka Cash Pribadi langsung di form Bayar Pinjaman (nominal & akun diisi di sana)
function tgBayar() {
  if (typeof gotoPage === 'function') gotoPage('kas');
  setTimeout(function() { if (typeof kasShowForm === 'function') kasShowForm(); if (typeof kasBrimoSelectTipe === 'function') kasBrimoSelectTipe('bayar_pinjaman'); }, 250);
}

document.addEventListener('zenot:page', function(e) {
  if (e && e.detail && e.detail.page === 'tagihan-pribadi') { tgTab('tagihan'); tgLoad(); }
});
