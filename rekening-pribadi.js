// ─── KAS & REKENING PRIBADI + KEWAJIBAN PRIBADI (12 Des 2026) ─────────────────
// Dua blok yang dulu kartu di Keuangan Pribadi, kini halaman sendiri (hanya di app Pribadi, pribadi.html). READ-ONLY: mencatat tetap lewat Cash Pribadi.
// Angka dihitung kpHitung() (keuangan-pribadi.js) dari jurnal + kas_akun buku Pribadi, periode "Semua" (saldo = akumulasi sejak awal).

document.getElementById('page-rekening-pribadi').innerHTML = `
  <style>
    #page-rekening-pribadi td.num, #page-kewajiban-pribadi td.num { text-align:right; font-variant-numeric:tabular-nums; white-space:nowrap; }
    #page-rekening-pribadi .rp-bar, #page-kewajiban-pribadi .rp-bar { height:6px; background:var(--cream3); border-radius:3px; overflow:hidden; margin-top:4px; }
    #page-rekening-pribadi .rp-fill, #page-kewajiban-pribadi .rp-fill { height:100%; background:var(--ok); }
    #page-rekening-pribadi .rp-bar-top, #page-kewajiban-pribadi .rp-bar-top { display:flex; gap:10px; align-items:center; margin-bottom:12px; }
  </style>
  <div class="rp-bar-top"><button class="btn btn-sm" onclick="rpLoad()" title="Refresh"><i class="ti ti-refresh"></i></button></div>
  <div id="rp-rek-pesan"></div>
  <div class="card">
    <div class="card-title"><i class="ti ti-wallet"></i> Kas &amp; Rekening Pribadi</div>
    <table class="tbl"><tbody id="rp-aset-tbody"><tr><td style="color:var(--ink3);font-style:italic">Memuat...</td></tr></tbody></table>
  </div>
`;

document.getElementById('page-kewajiban-pribadi').innerHTML = `
  <div class="rp-bar-top"><button class="btn btn-sm" onclick="rpLoad()" title="Refresh"><i class="ti ti-refresh"></i></button></div>
  <div id="rp-kwj-pesan"></div>
  <div class="card">
    <div class="card-title"><i class="ti ti-credit-card"></i> Kewajiban Pribadi</div>
    <table class="tbl"><tbody id="rp-kwj-tbody"><tr><td style="color:var(--ink3);font-style:italic">Memuat...</td></tr></tbody></table>
  </div>
`;

async function rpAmbil() {
  var res = await Promise.all([dbGetAkun('&order=kode.asc'), dbGet('jurnal', '&order=tanggal.asc')]);
  return kpHitung(res[0] || [], res[1] || [], [], null);
}

function rpRenderRekening(d) {
  var el = document.getElementById('rp-aset-tbody');
  if (!el) return;
  el.innerHTML = d.aset.length
    ? d.aset.map(function(a) {
        return '<tr><td>' + _kpEsc(a.nama) + '</td><td class="num"' + (a.saldo < 0 ? ' style="color:var(--danger)"' : '') + '>' + _kpRp(a.saldo) + '</td></tr>';
      }).join('') + '<tr><td style="font-weight:700">Total</td><td class="num" style="font-weight:700">' + _kpRp(d.asetTotal) + '</td></tr>'
    : '<tr><td style="color:var(--ink3);font-style:italic">Belum ada akun aset pribadi</td></tr>';
}

function rpRenderKewajiban(d) {
  var el = document.getElementById('rp-kwj-tbody');
  if (!el) return;
  el.innerHTML = d.kwj.length
    ? d.kwj.map(function(a) {
        var jt = a.jt > 0 ? '<div style="font-size:11px;color:var(--ink3);margin-top:2px">Jatuh tempo tanggal ' + a.jt + ' tiap bulan</div>' : '';
        if (a.limit > 0) {
          var pct = Math.max(0, Math.min(a.saldo / a.limit * 100, 100)), lewat = a.saldo > a.limit;
          return '<tr><td>' + _kpEsc(a.nama) + '<div class="rp-bar"><div class="rp-fill" style="width:' + pct.toFixed(0) + '%;' + (lewat ? 'background:var(--danger)' : '') + '"></div></div>'
            + '<div style="font-size:11px;color:var(--ink3);margin-top:2px">Terpakai ' + _kpRp(a.saldo) + ' / Limit ' + _kpRp(a.limit) + '</div>' + jt + '</td>'
            + '<td class="num"><div' + (lewat ? ' style="color:var(--danger);font-weight:700"' : '') + '>' + _kpRp(a.limit - a.saldo) + '</div><div style="font-size:11px;color:var(--ink3)">sisa limit</div></td></tr>';
        }
        return '<tr><td>' + _kpEsc(a.nama) + jt + '</td><td class="num">' + _kpRp(a.saldo) + '</td></tr>';
      }).join('') + '<tr><td style="font-weight:700">Total Kewajiban</td><td class="num" style="font-weight:700">' + _kpRp(d.kwjTotal) + '</td></tr>'
    : '<tr><td style="color:var(--ink3);font-style:italic">Tidak ada kewajiban pribadi</td></tr>';
}

async function rpLoad() {
  try {
    var d = await rpAmbil();
    rpRenderRekening(d);
    rpRenderKewajiban(d);
  } catch (e) {
    ['rp-rek-pesan', 'rp-kwj-pesan'].forEach(function(id) {
      var p = document.getElementById(id);
      if (p) p.innerHTML = '<div class="kp-note kp-warn">Gagal memuat: ' + _kpEsc(e.message) + '</div>';
    });
  }
}

document.addEventListener('zenot:page', function(e) {
  var pg = e && e.detail && e.detail.page;
  if (pg === 'rekening-pribadi' || pg === 'kewajiban-pribadi') rpLoad();
});
