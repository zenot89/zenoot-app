// ─── ANGGARAN PRIBADI (8 Des 2026) ─────────────────────────────────
// Halaman khusus ikon zenOt Pribadi (pribadi.html) untuk mengatur & memantau anggaran akun beban PRIBADI per bulan.
// Tabel sama dengan Anggaran Beban usaha: kas_anggaran { id, akun_id, bulan 'YYYY-MM', nominal } — di sini hanya akun beban entitas 'pribadi'.
// Realisasi dihitung oleh kpHitung() (keuangan-pribadi.js) supaya angkanya sama persis dengan halaman Keuangan Pribadi.
// Mode LIHAT (bawaan): isian terkunci. Tombol Edit membuka isian; Simpan menyimpan semua perubahan sekaligus, Batal membuangnya. Kosong / 0 = anggaran akun itu dihapus.

document.getElementById('page-anggaran-pribadi').innerHTML = `
  <style>
    #page-anggaran-pribadi .ap-bar { display:flex; gap:8px; align-items:center; margin-bottom:12px; }
    #page-anggaran-pribadi .ap-bulan { flex:1; text-align:center; font-weight:700; font-size:15px; }
    #page-anggaran-pribadi .ap-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; margin-bottom:12px; }
    @media (max-width:600px) { #page-anggaran-pribadi .ap-grid { grid-template-columns:repeat(2,1fr); } #page-anggaran-pribadi .ap-grid .metric:last-child { grid-column:1 / -1; } }
    #page-anggaran-pribadi .ap-row { padding:12px 4px; border-bottom:1px solid var(--ovl-0_06); }
    #page-anggaran-pribadi .ap-row:last-child { border-bottom:none; }
    #page-anggaran-pribadi .ap-top { display:flex; align-items:center; gap:10px; }
    #page-anggaran-pribadi .ap-nama { flex:1; min-width:0; font-size:15px; font-weight:700; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    #page-anggaran-pribadi .ap-real { font-size:12px; color:var(--ink2); font-weight:400; }
    #page-anggaran-pribadi .ap-inp-wrap { display:flex; align-items:center; gap:4px; border:1px solid var(--ink4); border-radius:8px; padding:0 8px; background:var(--cream2); }
    #page-anggaran-pribadi .ap-inp { width:96px; border:none; outline:none; background:transparent; text-align:right; font-size:15px; font-weight:600; padding:8px 0; font-family:inherit; color:inherit; }
    #page-anggaran-pribadi .ap-track { height:8px; border-radius:4px; background:var(--ovl-0_06); overflow:hidden; margin-top:8px; }
    #page-anggaran-pribadi .ap-fill { height:100%; border-radius:4px; width:0; transition:width .3s; }
    #page-anggaran-pribadi .ap-stat { margin-top:5px; font-size:12px; color:var(--ink2); }
    #page-anggaran-pribadi .ap-aksi { display:none; gap:8px; align-items:center; margin-bottom:12px; }
    #page-anggaran-pribadi.ap-edit .ap-aksi { display:flex; }
    #page-anggaran-pribadi.ap-edit .ap-btn-edit, #page-anggaran-pribadi.ap-edit .ap-nav { display:none; }
    #page-anggaran-pribadi .ap-inp-wrap.ro { border-color:transparent; background:transparent; }
    #page-anggaran-pribadi .ap-note { padding:10px 14px; background:var(--cream2); border:2px dashed var(--ink3); font-size:13px; color:var(--ink2); line-height:1.7; }
  </style>
  <div class="ap-bar">
    <button class="btn btn-sm" onclick="apKembali()" title="Kembali ke Keuangan Pribadi"><i class="ti ti-arrow-left"></i></button>
    <button class="btn btn-sm ap-nav" onclick="apGeser(-1)" title="Bulan sebelumnya"><i class="ti ti-chevron-left"></i></button>
    <div class="ap-bulan" id="ap-bulan-label">—</div>
    <button class="btn btn-sm ap-nav" onclick="apGeser(1)" title="Bulan berikutnya"><i class="ti ti-chevron-right"></i></button>
    <button class="btn btn-sm ap-btn-edit" onclick="apEdit()"><i class="ti ti-pencil"></i> Edit</button>
  </div>
  <div class="ap-aksi">
    <button class="btn btn-sm" onclick="apSalin()" title="Isi anggaran yang masih kosong dengan nominal bulan lalu"><i class="ti ti-copy"></i> Bulan lalu</button>
    <span style="flex:1"></span>
    <button class="btn btn-sm" onclick="apBatal()">Batal</button>
    <button class="btn btn-sm btn-primary" onclick="apSimpanSemua()"><i class="ti ti-device-floppy"></i> Simpan</button>
  </div>
  <div id="ap-pesan"></div>
  <div class="ap-grid">
    <div class="metric"><div class="m-label">Total Anggaran</div><div class="m-value" id="ap-total">—</div><div class="m-delta">semua akun yang diisi</div></div>
    <div class="metric"><div class="m-label">Terpakai</div><div class="m-value" id="ap-real">—</div><div class="m-delta" id="ap-real-sub">pengeluaran bulan ini</div></div>
    <div class="metric"><div class="m-label">Sisa</div><div class="m-value" id="ap-sisa">—</div><div class="m-delta" id="ap-sisa-sub">anggaran − terpakai</div></div>
  </div>
  <div class="card">
    <div class="card-title"><i class="ti ti-target-arrow"></i> Anggaran per Akun</div>
    <div id="ap-list"><div style="color:var(--ink3);font-style:italic">Memuat...</div></div>
  </div>
`;

pageMap['anggaran-pribadi'] = { title: 'Anggaran Pribadi', sub: 'target pengeluaran pribadi per bulan' };

var _apBulan = zpSingleMonth(zpDefault('bulan-ini'));   // 'YYYY-MM'
var _apBeban = [];       // hasil kpHitung().beban: { id, nama, kode, real, anggaran }
var _apAkunMap = {};     // id -> baris kas_akun (untuk ikon)
var _apRows = {};        // akun_id -> baris kas_anggaran bulan terpilih
var _apEdit = false;     // true = isian terbuka (mode Edit)

function _apState() { return { mode: 'bulan', hari: '', dari: '', sampai: '', bulan: _apBulan, tahun: '' }; }
function _apSalahPesan(e) { var p = document.getElementById('ap-pesan'); if (p) p.innerHTML = '<div class="ap-note" style="color:var(--danger);font-weight:700;margin-bottom:10px">' + _kpEsc(e.message || e) + '</div>'; }
function _apBersihPesan() { var p = document.getElementById('ap-pesan'); if (p) p.innerHTML = ''; }

function apKembali() {
  _apModeSet(false);
  gotoPage('keuangan-pribadi', document.querySelector('.nav-item[onclick*="gotoPage(\'keuangan-pribadi\'"]'));
}

function _apModeSet(edit) {
  _apEdit = edit;
  document.getElementById('page-anggaran-pribadi').classList.toggle('ap-edit', edit);
}
function apEdit() { _apModeSet(true); apRender(); }
function apBatal() { _apModeSet(false); _apBersihPesan(); apLoad(); }

function apGeser(n) {
  var p = _apBulan.split('-'), d = new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1 + n, 1);
  _apBulan = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  apLoad();
}

async function apLoad() {
  var st = _apState(), rng = zpRange(st);
  var lbl = document.getElementById('ap-bulan-label');
  if (lbl) lbl.textContent = zpLabel(st);
  try {
    var res = await Promise.all([
      dbGetAkun('&order=kode.asc'),
      dbGet('jurnal', '&tanggal=gte.' + rng.s + '&tanggal=lte.' + rng.e),
      dbGet('kas_anggaran', '&bulan=eq.' + _apBulan)
    ]);
    var akun = res[0] || [], jurnal = res[1] || [], anggaran = res[2] || [];
    _apAkunMap = {}; akun.forEach(function(a) { _apAkunMap[a.id] = a; });
    _apRows = {}; anggaran.forEach(function(r) { _apRows[r.akun_id] = r; });
    _apBeban = kpHitung(akun, jurnal, anggaran, rng).beban.slice().sort(function(a, b) { return b.real - a.real || String(a.nama).localeCompare(String(b.nama)); });
    _apBeban.forEach(function(b) { b.asli = b.anggaran; });   // nominal tersimpan; b.anggaran ikut isian selama mode Edit
    _apBersihPesan();
    apRender();
  } catch (e) {
    _apSalahPesan('Gagal memuat: ' + e.message);
  }
}

function apRender() {
  var list = document.getElementById('ap-list');
  if (!list) return;
  if (!_apBeban.length) {
    list.innerHTML = '<div class="ap-note">Belum ada akun beban pribadi. Buka <b>Cash Pribadi › Kelola Akun</b>, tambah akun dengan Kelompok <b>Beban</b> dan Buku <b>Pribadi</b> (mis. UDUD, JAJAN, BENSIN).</div>';
    apRingkas();
    return;
  }
  list.innerHTML = _apBeban.map(function(b) {
    var akun = _apAkunMap[b.id];
    return '<div class="ap-row" data-id="' + b.id + '">' +
      '<div class="ap-top">' + (akun ? _kasAkunIkonHtml(akun, 'md') : '') +
        '<div class="ap-nama">' + _kpEsc(b.nama) + '<div class="ap-real" id="ap-real-' + b.id + '"></div></div>' +
        '<div class="ap-inp-wrap' + (_apEdit ? '' : ' ro') + '"><span style="font-size:13px;color:var(--ink2)">Rp</span>' +
          '<input class="ap-inp" id="ap-inp-' + b.id + '" inputmode="numeric" placeholder="0" value="' + (b.anggaran > 0 ? Math.round(b.anggaran).toLocaleString('id-ID') : '') + '"' +
          (_apEdit ? ' oninput="apInput(\'' + b.id + '\', this)"' : ' readonly') + '></div>' +
      '</div>' +
      '<div class="ap-track"><div class="ap-fill" id="ap-fill-' + b.id + '"></div></div>' +
      '<div class="ap-stat" id="ap-stat-' + b.id + '"></div>' +
    '</div>';
  }).join('');
  apRingkas();
}

// Isi ulang angka, bar, dan kartu ringkasan TANPA menggambar ulang kolom isian (supaya fokus ketikan tidak hilang)
function apRingkas() {
  var total = 0, real = 0;
  _apBeban.forEach(function(b) {
    total += b.anggaran; real += b.real;
    var set = function(id, t) { var el = document.getElementById(id); if (el) el.textContent = t; };
    set('ap-real-' + b.id, 'Terpakai ' + _kpRp(b.real));
    var fill = document.getElementById('ap-fill-' + b.id);
    if (!fill) return;
    if (b.anggaran > 0) {
      var pct = b.real / b.anggaran * 100;
      fill.style.width = Math.min(100, pct).toFixed(1) + '%';
      fill.style.background = pct > 100 ? 'var(--danger)' : pct >= 80 ? 'var(--warn)' : 'var(--ok)';
      set('ap-stat-' + b.id, pct.toFixed(0) + '% terpakai · ' + (b.anggaran >= b.real ? 'sisa ' + _kpRp(b.anggaran - b.real) : 'lewat ' + _kpRp(b.real - b.anggaran)));
    } else {
      fill.style.width = '0';
      fill.style.background = '';
      set('ap-stat-' + b.id, 'Belum ada anggaran');
    }
  });
  var set2 = function(id, t) { var el = document.getElementById(id); if (el) el.textContent = t; };
  set2('ap-total', total > 0 ? _kpRp(total) : '—');
  set2('ap-real', _kpRp(real));
  var sisa = document.getElementById('ap-sisa');
  if (sisa) { sisa.textContent = total > 0 ? _kpRp(total - real) : '—'; sisa.style.color = total > 0 && real > total ? 'var(--danger)' : ''; }
  set2('ap-sisa-sub', total > 0 && real > total ? 'anggaran terlampaui' : 'anggaran − terpakai');
}

// Mode Edit: format ribuan + hitung ulang kartu/bar langsung dari isian (belum disimpan sebelum tombol Simpan)
function apInput(akunId, el) {
  var d = el.value.replace(/\D/g, '');
  el.value = d ? parseInt(d, 10).toLocaleString('id-ID') : '';
  var b = _apBeban.filter(function(x) { return String(x.id) === String(akunId); })[0];
  if (b) { b.anggaran = parseInt(d, 10) || 0; apRingkas(); }
}

// Simpan semua perubahan sekaligus: hanya akun yang nominalnya berubah dari yang tersimpan
async function apSimpanSemua() {
  try {
    for (var i = 0; i < _apBeban.length; i++) {
      var b = _apBeban[i], ada = _apRows[b.id], nominal = b.anggaran || 0;
      if (nominal === (b.asli || 0)) continue;
      if (nominal > 0) {
        var payload = { akun_id: b.id, bulan: _apBulan, nominal: nominal };
        if (ada) await dbUpdate('kas_anggaran', ada.id, payload); else await dbInsert('kas_anggaran', payload);
      } else if (ada) {
        await dbDelete('kas_anggaran', ada.id, true);
      }
    }
    _apModeSet(false);
    _apBersihPesan();
    apLoad();
  } catch (e) {
    _apSalahPesan('Gagal simpan: ' + e.message);
  }
}

// Mode Edit: isi kolom anggaran yang masih KOSONG dengan nominal bulan lalu (belum disimpan; yang sudah terisi tidak ditimpa)
async function apSalin() {
  var p = _apBulan.split('-'), d = new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 2, 1);
  var lalu = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  try {
    var sumber = await dbGet('kas_anggaran', '&bulan=eq.' + lalu), terisi = 0;
    sumber.forEach(function(r) {
      var b = _apBeban.filter(function(x) { return String(x.id) === String(r.akun_id); })[0];
      if (!b || b.anggaran > 0 || !(Number(r.nominal) > 0)) return;
      b.anggaran = Number(r.nominal);
      var el = document.getElementById('ap-inp-' + b.id);
      if (el) el.value = Math.round(b.anggaran).toLocaleString('id-ID');
      terisi++;
    });
    if (!terisi) { _apSalahPesan('Tidak ada anggaran bulan lalu yang bisa disalin (bulan lalu kosong, atau semua akun sudah terisi).'); return; }
    _apBersihPesan();
    apRingkas();
  } catch (e) {
    _apSalahPesan('Gagal menyalin: ' + e.message);
  }
}

document.addEventListener('zenot:page', function(e) {
  if (e.detail.page === 'anggaran-pribadi') { _apModeSet(false); setTimeout(apLoad, 50); }
});
