// ─── SERVICE WORKER — zenOt PWA ───────────────────────────────
// Strategi:
// - index.html        → SELALU network (tidak pernah cache)
// - JS app files      → SELALU network (tidak pernah cache)
// - CDN (font, icons) → cache-first (jarang berubah)
// - Gambar/manifest   → cache-first
// Dengan strategi ini, update file JS langsung terasa tanpa perlu
// unregister SW atau hard refresh.

var CACHE_VERSION = 'zenot-static-v33'; // bump: ikon Pribadi dasar hitam
var CACHE_CDN     = 'zenot-cdn-v1';

// Hanya file statis yang boleh di-cache (tidak pernah berubah setelah deploy)
var STATIC_ASSETS = [
  './assets/img/logo.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/img/gadag-icon.png',
  './assets/img/tagihan-icon.png',
  './assets/img/riwayat-icon.png',
  './manifest.json',
  './manifest-pribadi.json',
  './assets/icons/icon-pribadi-180.png',
  './assets/icons/icon-pribadi-192.png',
  './assets/icons/icon-pribadi-512.png',
];

var CDN_ASSETS = [
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap',
  'https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@latest/tabler-icons.min.css',
  'https://cdn.jsdelivr.net/npm/roughjs@4.6.6/bundled/rough.min.js',
  'https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js',
  'https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.4/dist/jspdf.plugin.autotable.min.js',
];

// File JS — network-first: selalu ambil versi terbaru, fallback cache kalau offline
var JS_APP_FILES = [
  'app.js', 'supabase.js', 'dashboard.js', 'produk.js',
  'stok.js', 'discontinue.js', 'restock.js', 'periode-picker.js', 'kas.js', 'gadag.js', 'jurnal-penjualan.js',
  'produk-terjual.js',
  'channel-master.js',
  'anggaran.js', 'keuangan.js', 'hutang-supplier.js', 'penutupan-periode.js', 'clearance.js', 'hpp.js', 'notif.js',
  'shopee-auth.js', 'shopee-sync.js', 'networth.js',
  'rough-ui.js', 'dialog.js', 'style.css', 'analisis.js', 'autocomplete.js',
];
// index.html selalu dari network agar versi SW terbaru langsung aktif
// index.html: tidak di-cache (selalu fresh)
// networth.js & shopee-sync.js: network-first dengan fallback cache
var NO_CACHE_PATTERNS = ['index.html'];
// buat diagnose kenapa chart Tren kosong khusus mode 7hari/30hari (hari-ini normal)
// ─── CARA DEPLOY UPDATE ─────────────────────────────────────
// Setiap upload file JS/CSS baru ke hosting:
// 1. Jalankan di terminal:  node -e "d=new Date();console.log('zenot-js-'+d.getFullYear()+('0'+(d.getMonth()+1)).slice(-2)+('0'+d.getDate()).slice(-2)+'-'+('0'+d.getHours()).slice(-2)+('0'+d.getMinutes()).slice(-2))"
// 2. Copy hasilnya ke baris JS_CACHE di bawah.
// 3. Upload sw.js → browser deteksi SW berubah → auto update tanpa Ctrl+Shift+R.
// ─────────────────────────────────────────────────────────────
var JS_CACHE = 'zenot-js-20270101-97c5060f8eee'; // Price List dipindah ke halaman Channel (harga manual per channel) — price-list.js dihapus

// ─── SKIP WAITING ────────────────────────────────────────────
self.addEventListener('message', function(e) {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

// ─── INSTALL ─────────────────────────────────────────────────
self.addEventListener('install', function(e) {
  self.skipWaiting();
  e.waitUntil(
    Promise.all([
      caches.open(CACHE_VERSION).then(function(c) {
        return Promise.all(STATIC_ASSETS.map(function(url) {
          return c.add(url).catch(function(err) {
            console.warn('[SW] Gagal cache static:', url, err);
          });
        }));
      }),
      caches.open(CACHE_CDN).then(function(c) {
        return Promise.all(CDN_ASSETS.map(function(url) {
          return c.add(url).catch(function(err) {
            console.warn('[SW] Gagal cache CDN:', url, err);
          });
        }));
      })
    ])
  );
});

// ─── ACTIVATE ────────────────────────────────────────────────
self.addEventListener('activate', function(e) {
  e.waitUntil(
    // STEP 1: Pre-cache semua JS files ke JS_CACHE BARU dulu SEBELUM hapus cache lama.
    // Root cause Android: SW lama dihapus → reload → fetch JS network lambat/gagal
    // → fallback JS_CACHE baru KOSONG → script tidak load → widget hilang.
    // Fix: isi JS_CACHE baru dari network, kalau gagal copy dari cache lama.
    caches.open(JS_CACHE).then(function(newCache) {
      return Promise.all(
        JS_APP_FILES.map(function(file) {
          var url = './' + file;
          return fetch(url, { cache: 'no-store' }).then(function(res) {
              if (res.ok) return newCache.put(url, res);
            }).catch(function() {
              // Network gagal → skip, jangan fallback ke cache lama (bisa serve versi stale)
            });
        })
      );
    })
    // STEP 2: Baru hapus cache lama setelah JS_CACHE baru sudah terisi
    .then(function() {
      return caches.keys().then(function(keys) {
        var kept = [CACHE_VERSION, CACHE_CDN, JS_CACHE];
        return Promise.all(
          keys.filter(function(k) { return kept.indexOf(k) === -1; })
              .map(function(k) { return caches.delete(k); })
        );
      });
    })
    .then(function() {
      return self.clients.claim();
    })
    .then(function() {
      return self.clients.matchAll({ type: 'window' }).then(function(clients) {
        clients.forEach(function(c) { c.postMessage({ type: 'SW_UPDATED' }); });
      });
    })
  );
});

// ─── FETCH ───────────────────────────────────────────────────
self.addEventListener('fetch', function(e) {
  var url = e.request.url;

  // Supabase → selalu network, tidak cache, TIDAK ADA fallback palsu.
  // (Dulu: fetch gagal → di-catch → balikin Response('[]') seolah sukses
  // kosong. Akibatnya dbGet() di supabase.js gak pernah throw krn res.ok
  // tetep true, jadi modul render "0 data"/"Rp0" MULUS tanpa pesan error —
  // keliatan kayak data hilang padahal cuma gagal fetch sesaat, biasanya
  // numpuk pas reload bareng SW nge-refresh ~30 file JS_APP_FILES sekaligus.
  // Sekarang: biarin promise fetch aslinya reject kalau network gagal,
  // supaya error nyampe asli ke dbGet() → caller nampilin "Gagal memuat
  // data" + retry, bukan silently kosong.)
  if (url.indexOf('supabase.co') !== -1) {
    e.respondWith(fetch(e.request));
    return;
  }

  // CDN → cache-first
  if (url.indexOf('fonts.googleapis.com') !== -1 ||
      url.indexOf('fonts.gstatic.com')    !== -1 ||
      url.indexOf('cdn.jsdelivr.net')     !== -1) {
    e.respondWith(
      caches.open(CACHE_CDN).then(function(c) {
        return c.match(e.request).then(function(cached) {
          if (cached) return cached;
          return fetch(e.request).then(function(res) {
            if (res.ok) c.put(e.request, res.clone());
            return res;
          });
        });
      })
    );
    return;
  }

  // index.html → selalu network
  // e.request.mode === 'navigate' menangkap SEMUA top-level page load (root "/", "./",
  // "/index.html", buka dari PWA icon, dll) — bukan cuma URL yang literal mengandung
  // string 'index.html'. Root cause bug lama: start_url di manifest.json = "./", jadi
  // request root gak match NO_CACHE_PATTERNS dan jatuh ke cache-first di bawah → app
  // shell ke-cache dan reload otomatis jadi percuma (nyajiin HTML lama terus).
  var isNoCache = e.request.mode === 'navigate' ||
    NO_CACHE_PATTERNS.some(function(p) { return url.indexOf(p) !== -1; });
  if (isNoCache) {
    e.respondWith(fetch(e.request, { cache: 'no-store' }).catch(function() { return caches.match(e.request); }));
    return;
  }

  // File JS/CSS app → network-first (selalu ambil versi terbaru)
  // Fallback ke cache hanya kalau benar-benar offline
  var isJsFile = JS_APP_FILES.some(function(p) { return url.indexOf(p) !== -1; });
  if (isJsFile) {
    e.respondWith(
      fetch(e.request, { cache: 'no-store' }).then(function(res) {
        if (res.ok) {
          // Clone SEBELUM return — iOS Safari throw "body already used" kalau clone setelah return
          var resClone = res.clone();
          caches.open(JS_CACHE).then(function(c) { c.put(e.request, resClone); });
        }
        return res;
      }).catch(function() {
        return caches.open(JS_CACHE).then(function(c) { return c.match(e.request); });
      })
    );
    return;
  }

  // Static assets (gambar, icon) → cache-first
  e.respondWith(
    caches.open(CACHE_VERSION).then(function(c) {
      return c.match(e.request).then(function(cached) {
        if (cached) return cached;
        return fetch(e.request).then(function(res) {
          if (res.ok) c.put(e.request, res.clone());
          return res;
        });
      });
    })
  );
});

// ─── PUSH NOTIFICATION ───────────────────────────────────────
self.addEventListener('push', function(e) {
  var data = {};
  try { data = e.data ? e.data.json() : {}; } catch(err) {}
  e.waitUntil(self.registration.showNotification(data.title || 'zenOt', {
    body:    data.body  || '',
    icon:    './assets/icons/icon-192.png',
    badge:   './assets/icons/icon-192.png',
    tag:     data.tag   || 'zenot-push',
    vibrate: [200, 100, 200],
    data:    { url: data.url || './' }
  }));
});

self.addEventListener('notificationclick', function(e) {
  e.notification.close();
  var url    = (e.notification.data && e.notification.data.url) || './';
  var action = (e.notification.data && e.notification.data.action) || '';
  e.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(list) {
      for (var i = 0; i < list.length; i++) {
        var c = list[i];
        if (c.url.indexOf(url) !== -1 && 'focus' in c) {
          c.focus();
          if (action === 'reload') c.postMessage({ type: 'SW_DO_RELOAD' });
          return;
        }
      }
      if (clients.openWindow) return clients.openWindow(url);
    })
  );
});
