// ─── DASHBOARD.JS v4 — Full Edition ──────────────────────────
// Fitur baru v4: AOV, HPP vs Omset/Laba Kotor, Performa per Channel,
//   Grafik Omset per Katalog, Turnover Rate Stok, Ringkasan Beban,
//   Tooltip hover chart penjualan, Distribusi status stok

document.getElementById('page-dashboard').innerHTML = `

  <!-- ═══ ALERT STRIP ════════════════════════════════════════ -->
  <div id="dash-alerts-wrap"></div>

  <!-- ═══ TAB BAR DASHBOARD (gaya Xero: underline tab) ═══════════ -->
  <div class="zd-tabbar" id="zd-tabbar" role="tablist">
    <div class="zd-tabbar-left">
      <button class="btn btn-sm zd-refresh-btn" onclick="loadDashboard()" title="Refresh data dashboard"><i class="ti ti-refresh"></i><span class="zd-refresh-lbl"> Refresh</span></button>
      <span id="dash-last-refresh" class="zd-last-refresh"></span>
    </div>
    <button class="zd-tab active" data-tab="ringkasan" onclick="zdDashTab('ringkasan')"><i class="ti ti-layout-dashboard"></i> Ringkasan</button>
    <button class="zd-tab" data-tab="penjualan" onclick="zdDashTab('penjualan')"><i class="ti ti-chart-line"></i> Penjualan</button>
    <button class="zd-tab" data-tab="stok" onclick="zdDashTab('stok')"><i class="ti ti-package"></i> Stok &amp; Supplier</button>
    <button class="zd-tab" data-tab="keuangan" onclick="zdDashTab('keuangan')"><i class="ti ti-report-money"></i> Keuangan</button>
  </div>

  <div class="zd-tab-panel zd-tab-active" id="zd-tab-ringkasan">

  <!-- ═══ NET WORTH + BEBAN + INCOME SWIPE (portrait) / full width (laptop) ══ -->
  <div class="nw-dots-out" id="nw-dots-out"><span class="nw-dot active"></span><span class="nw-dot"></span><span class="nw-dot"></span><span class="nw-dot"></span></div>
  <div class="nw-swipe-pair" id="nw-swipe-container">
    <div class="nw-swipe-track">

      <!-- Slide 3: FCF + Jurnal Income -->
      <div class="nw-swipe-slide">
        <!-- Header: abu tua, nilai utama = FCF -->
        <div class="nw-slide-header nw-slide-s3">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
            <div class="nw-slide-label"><span class="nw-slide-ic"><i class="ti ti-cash"></i></span> FREE CASH FLOW <span id="dash-income-bulan" style="font-size:10px;font-weight:400;opacity:0.55;margin-left:4px;text-transform:none;letter-spacing:0"></span></div>
            <div style="font-size:10px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--ink3);white-space:nowrap">Total Income</div>
          </div>
          <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:12px;margin-top:6px">
            <div class="nw-slide-value" id="dash-fcf-val" style="margin:0;font-size:26px;line-height:1.1">Rp —</div>
            <div id="dash-income-total" style="font-size:26px;line-height:1.1;font-weight:700;color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap">—</div>
          </div>
        </div>
        
        <!-- Data box -->
        <div class="nw-slide-data" id="dash-income-wrap">
          <div style="color:var(--ink3);font-style:italic;font-size:13px">Memuat...</div>
        </div>
      </div><!-- /slide 3 -->

      <!-- Slide 2: Beban Operasional -->
      <div class="nw-swipe-slide">
        <!-- Header: oranye -->
        <div class="nw-slide-header nw-slide-s2">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
            <div class="nw-slide-label"><span class="nw-slide-ic"><i class="ti ti-chart-donut"></i></span> BEBAN OPERASIONAL</div>
            <span style="font-size:11px;color:var(--ink3);font-style:italic;white-space:nowrap">bulan ini</span>
          </div>
          <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:12px;margin-top:6px"><div class="nw-slide-value" id="dash-beban-total" style="margin:0;font-size:26px;line-height:1.1">Rp —</div><div id="dash-beban-pct" style="font-size:26px;line-height:1.1;font-weight:700;color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap">—</div></div>
        </div>
        
        <!-- Data box -->
        <div class="nw-slide-data" id="dash-beban-wrap">
          <div style="color:var(--ink3);font-style:italic;font-size:13px">Memuat...</div>
        </div>
      </div><!-- /slide 2 -->

      <!-- Slide 1: Net Worth -->
      <div class="nw-swipe-slide">
        <!-- Header: biru -->
        <div class="nw-slide-header nw-slide-s1" id="nw-widget" style="margin:0">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:4px">
            <div class="nw-slide-label"><span class="nw-slide-ic"><i class="ti ti-chart-pie"></i></span> NET WORTH AKTUAL</div>
            <div style="display:flex;align-items:center;gap:6px">
              <span id="nw-status-badge" class="nw-badge nw-badge-loading">⏳ Memuat...</span>
              <button class="nw-refresh-btn" onclick="nwRefresh()" title="Refresh sekarang"><i class="ti ti-refresh" id="nw-refresh-icon"></i></button>
            </div>
          </div>
          <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:12px"><div class="nw-slide-value" id="nw-total" style="margin:0;font-size:26px;line-height:1.1">Rp —</div><div id="nw-total-pct" style="font-size:26px;line-height:1.1;font-weight:700;color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap">—</div></div>
          <div class="nw-slide-sub" id="nw-update-time" style="display:none">menghitung...</div>
        </div>
        <!-- Data box: rincian Net Worth -->
        <div class="nw-slide-data" id="nw-data-box">
          <div class="nw-row"><span class="nw-row-label"><i class="ti ti-wallet"></i> Saldo Kas</span><span class="nw-row-val" id="nw-saldokas">—</span></div>
          <div class="nw-row"><span class="nw-row-label"><i class="ti ti-chart-line"></i> Laba / Rugi</span><span class="nw-row-val" id="nw-laba">—</span></div>
          <div class="nw-row"><span class="nw-row-label"><i class="ti ti-building-bank"></i> Total Asset</span><span class="nw-row-val nw-pos" id="nw-aset">—</span></div>
          <div class="nw-row"><span class="nw-row-label"><i class="ti ti-truck-delivery"></i> Escrow Shopee <span id="nw-escrow-badge" class="nw-shopee-badge"></span></span><span class="nw-row-val nw-pos" id="nw-escrow">—</span></div>
          <div class="nw-row"><span class="nw-row-label"><i class="ti ti-credit-card-off"></i> Total Hutang</span><span class="nw-row-val nw-neg" id="nw-hutang">—</span></div>
        </div>
      </div><!-- /slide 1 -->

      <!-- Slide 4: Biaya Pribadi (13 Nov 2026, menggantikan Kecepatan Kas yang pindah ke tab Keuangan) -->
      <div class="nw-swipe-slide" id="zd-pribadi-card">
        <div class="nw-slide-header nw-slide-s5">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
            <div class="nw-slide-label"><span class="nw-slide-ic"><i class="ti ti-wallet"></i></span> BIAYA PRIBADI</div>
            <span style="font-size:11px;color:var(--ink3);font-style:italic;white-space:nowrap">bulan ini</span>
          </div>
          <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:12px;margin-top:6px"><div class="nw-slide-value" id="dash-pribadi-total" style="margin:0;font-size:26px;line-height:1.1">Rp —</div><div id="dash-pribadi-pct" style="font-size:26px;line-height:1.1;font-weight:700;color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap">—</div></div>
        </div>
        <!-- Data box -->
        <div class="nw-slide-data" id="dash-pribadi-wrap">
          <div style="color:var(--ink3);font-style:italic;font-size:13px">Memuat...</div>
        </div>
      </div><!-- /slide 4 -->

    </div><!-- /nw-swipe-track -->
  </div><!-- /nw-swipe-container -->

  <!-- ═══ ROW 1: 4 METRIC CARDS ════════════════════════════════ -->
  <!-- ═══ METRICS — 2 BARIS × 4 CARD (laptop/landscape) | 4 BARIS × 2 CARD (HP portrait) ═══ -->
  <!-- Baris 1: UANG HARI INI vs AKTIVITAS | Baris 2: PENJUALAN vs TARGET | Baris 3: UNTUNG vs BEBAN | Baris 4: STOK -->
  <div class="metrics" id="dash-metrics">
    <div class="zd-car" id="zd-car-a"><div class="zd-car-track">

    <!-- BARIS 1 — Format donut + rincian (gaya Accurate) : Target, Laba Bersih, Beban vs Kas, Cash Flow -->
    <div class="metric zd-m" data-zd-i="1" id="card-target-omset">
      <div class="m-label">Target Omset</div>
      <div class="zd-m-body">
        <div class="zd-m-donutwrap"><canvas id="zd-viz-target"></canvas><div class="zd-m-center" id="zd-viz-target-c"></div></div>
        <div class="zd-m-side">
          <div class="m-value" id="d-target">—</div>
          <div class="m-delta">
            <div id="d-target-bar-wrap" style="margin-top:4px;display:none">
              <div style="background:var(--cream4);height:6px;border-radius:3px;overflow:hidden;border:1px solid var(--ink4)">
                <div id="d-target-bar" style="height:100%;background:var(--ok);transition:width .5s;width:0%"></div>
              </div>
              <span id="d-target-pct" style="font-size:10px;color:var(--ink3)">0%</span>
            </div>
          </div>
          <div class="zd-mrows" id="zd-viz-target-rows"></div>
        </div>
      </div>
      <div class="doodle"><i class="ti ti-target"></i></div>
    </div>

    <div class="metric zd-m" data-zd-i="2">
      <div class="m-label">Est. Laba Bersih</div>
      <div class="zd-m-body">
        <div class="zd-m-donutwrap"><canvas id="zd-viz-laba"></canvas><div class="zd-m-center" id="zd-viz-laba-c"></div></div>
        <div class="zd-m-side">
          <div class="m-value" id="d-laba-bersih">—</div>
          <div class="m-delta">laba kotor − beban</div>
          <div class="zd-mrows" id="zd-viz-laba-rows"></div>
        </div>
      </div>
      <div class="doodle"><i class="ti ti-trophy"></i></div>
    </div>

    <div class="metric zd-m" data-zd-i="3" style="cursor:pointer" onclick="var b=Array.prototype.find.call(document.querySelectorAll('.nav-item'),function(x){return x.getAttribute('onclick')&&x.getAttribute('onclick').indexOf('keuangan')!==-1;});gotoPage('keuangan',b);setTimeout(function(){keuGotoTab('aruskas');},400);" title="Lihat detail Arus Kas">
      <div class="m-label">Beban vs Kas</div>
      <div class="zd-m-body">
        <div class="zd-m-donutwrap"><canvas id="zd-viz-bebankas"></canvas><div class="zd-m-center" id="zd-viz-bebankas-c"></div></div>
        <div class="zd-m-side">
          <div class="m-value" id="d-beban">—</div>
          <div class="m-delta" id="d-beban-delta">bulan ini</div>
          <div id="d-beban-realisasi" style="font-size:11px;color:var(--ink3);margin-top:2px"></div>
          <div class="zd-mrows" id="zd-viz-bebankas-rows"></div>
        </div>
      </div>
      <div class="doodle"><i class="ti ti-arrows-exchange"></i></div>
    </div>

    <div class="metric zd-m" data-zd-i="4" style="cursor:pointer" onclick="var b=Array.prototype.find.call(document.querySelectorAll('.nav-item'),function(x){return x.getAttribute('onclick')&&x.getAttribute('onclick').indexOf('keuangan')!==-1;});gotoPage('keuangan',b);setTimeout(function(){keuGotoTab('aruskas');},400);">
      <div class="m-label">Cash Flow</div>
      <div class="zd-m-body">
        <div class="zd-m-donutwrap"><canvas id="zd-viz-cashflow"></canvas><div class="zd-m-center" id="zd-viz-cashflow-c"></div></div>
        <div class="zd-m-side">
          <div class="m-value" id="d-cashflow">—</div>
          <div class="m-delta" id="d-cashflow-delta">bulan ini</div>
          <div class="zd-mrows" id="zd-viz-cashflow-rows"></div>
        </div>
      </div>
      <div class="doodle"><i class="ti ti-arrows-exchange"></i></div>
    </div>

    <!-- BARIS 2 — Angka besar + rincian (donut + rincian, seragam dengan baris 1) : Saldo Kas, Order Hari Ini, Nilai Stok, SKU Kritis -->
    <div class="metric zd-m" data-zd-i="5" id="card-saldo-kas" onclick="var b=Array.prototype.find.call(document.querySelectorAll('.nav-item'),function(x){return x.getAttribute('onclick')&&x.getAttribute('onclick').indexOf('kas')!==-1;});gotoPage('kas',b);" style="cursor:pointer;transition:background .15s" onmouseover="this.style.background='var(--ovl-0_04)'" onmouseout="this.style.background=''" title="Lihat Kas &amp; Jurnal">
      <div class="m-label">Saldo Kas</div>
      <div class="zd-m-body"><div class="zd-m-donutwrap"><canvas id="zd-viz-saldo"></canvas><div class="zd-m-center" id="zd-viz-saldo-c"></div></div><div class="zd-m-side">
        <div class="m-value" id="d-saldo">—</div>
        <div class="m-delta" id="d-saldo-delta">saldo akhir</div>
        <div class="zd-mrows" id="zd-viz-saldo-rows"></div>
      </div></div>
      <div class="doodle"><i class="ti ti-wallet"></i></div>
    </div>

    <div class="metric zd-m" data-zd-i="6">
      <div class="m-label">Order Hari Ini</div>
      <div class="zd-m-body"><div class="zd-m-donutwrap"><canvas id="zd-viz-order"></canvas><div class="zd-m-center" id="zd-viz-order-c"></div></div><div class="zd-m-side">
        <div style="display:flex;align-items:baseline;gap:8px;margin-top:4px">
          <div class="m-value" id="d-order-qty" style="margin:0">—</div>
          <div style="font-size:11px;color:var(--ink3);font-weight:400;line-height:1">pcs</div>
          <div class="m-value" id="d-order-omset" style="margin:0;color:var(--ok)">—</div>
        </div>
        <div class="zd-mrows" id="zd-viz-order-rows"></div>
      </div></div>
      <div class="doodle"><i class="ti ti-shopping-bag"></i></div>
    </div>

    <div class="metric zd-m" data-zd-i="7">
      <div class="m-label">Nilai Stok</div>
      <div class="zd-m-body"><div class="zd-m-donutwrap"><canvas id="zd-viz-stok"></canvas><div class="zd-m-center" id="zd-viz-stok-c"></div></div><div class="zd-m-side">
        <div class="m-value" id="d-nilaiStok">—</div>
        <div class="m-delta">HPP × sisa stok</div>
        <div class="zd-mrows" id="zd-viz-stok-rows"></div>
      </div></div>
      <div class="doodle"><i class="ti ti-coin"></i></div>
    </div>

    <div class="metric zd-m" data-zd-i="8" id="card-kritis" onclick="window._restockFilterKritis=true;var btn=Array.prototype.find.call(document.querySelectorAll('.nav-item'),function(b){return b.getAttribute('onclick')&&b.getAttribute('onclick').indexOf('restock')!==-1;})||null;gotoPage('restock',btn);" style="cursor:pointer;transition:background .15s" onmouseover="this.style.background='rgba(224,82,82,0.08)'" onmouseout="this.style.background=''">
      <div class="m-label">SKU Kritis</div>
      <div class="zd-m-body"><div class="zd-m-donutwrap"><canvas id="zd-viz-kritis"></canvas><div class="zd-m-center" id="zd-viz-kritis-c"></div></div><div class="zd-m-side">
        <div class="m-value" id="d-kritis">—</div>
        <div class="m-delta">stok ≤ 3 · klik untuk restock</div>
        <div class="zd-mrows" id="zd-viz-kritis-rows"></div>
      </div></div>
      <div class="doodle"><i class="ti ti-alert-triangle"></i></div>
    </div>

    </div><div class="zd-car-dots"><i class="on"></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div></div><!-- /zd-car (8 minikartu: laptop 4×2 grid, HP satu baris geser — 14 Nov 2026 digabung dari zd-car-a + zd-car-b) -->

  </div>

  <!-- Hidden elements untuk backward compat (ID masih dipakai JS tapi card tidak ditampilkan) -->
  <div style="display:none">
    <div id="d-sku"></div>
    <div id="d-aov"></div>
    <div id="d-laba"></div>
    <div id="d-laba-delta"></div>
    <div id="d-omset"></div>
    <div id="d-omset-delta"></div>
    <div id="d-target-harian"></div>
    <div id="d-target-harian-bar-wrap"></div>
    <div id="d-target-harian-bar"></div>
    <div id="d-target-harian-pct"></div>
  </div>
  </div><!-- /zd-tab-ringkasan -->

  <div class="zd-tab-panel" id="zd-tab-penjualan">
  <!-- ═══ ROW 3: GRAFIK PENJUALAN + TOP SKU ════════════════════ -->
  <div class="db-swipe-pair zd-wide-21" id="swipe-pair-1">
    <div class="db-swipe-track">
      <div class="db-swipe-slide">
        <div class="db-swipe-dot-label"><span class="db-dot active"></span><span class="db-dot"></span></div>
        <div class="card" style="overflow:visible;margin:0">
          <div class="card-title" style="display:flex;align-items:center;flex-wrap:wrap;gap:6px;overflow:visible;z-index:9000;position:relative">
        <span style="flex-shrink:0"><i class="ti ti-chart-line"></i> Tren Penjualan</span>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
          <div id="trench-active-chips" style="display:flex;flex-wrap:wrap;gap:4px;align-items:center"></div>

          <!-- Tombol Periode -->
          <div style="position:relative;z-index:9100" id="trench-wrap-periode">
            <button class="btn btn-sm" id="trench-btn-periode" onclick="trenchTogglePeriode(event)"
              style="display:inline-flex;align-items:center;gap:5px;font-size:12px;background:var(--ink);color:var(--cream);border:2px solid var(--ink);min-height:32px">
              <i class="ti ti-clock"></i>
              <span id="trench-lbl-periode">30 Hari</span>
              <i class="ti ti-chevron-down" style="font-size:10px"></i>
            </button>
            <div id="trench-dd-periode" style="display:none"></div>
          </div>

          <!-- Tombol Channel -->
          <div style="position:relative;z-index:9100" id="trench-wrap-channel">
            <button class="btn btn-sm" id="trench-btn-channel" onclick="trenchToggleChannel(event)"
              style="display:inline-flex;align-items:center;gap:5px;font-size:12px;background:var(--cream2);color:var(--ink);border:2px solid var(--ink);min-height:32px">
              <i class="ti ti-store"></i>
              <span id="trench-lbl-channel">Channel</span>
              <i class="ti ti-chevron-down" style="font-size:10px"></i>
            </button>
            <div id="trench-dd-channel" style="display:none;position:absolute;top:calc(100% + 4px);left:0;z-index:99999;
              min-width:190px;background:var(--cream);border:2px solid var(--ink);box-shadow:4px 4px 0 var(--ink4);pointer-events:auto"
              onclick="event.stopPropagation()">
              <div id="trench-channel-list" style="max-height:220px;overflow-y:auto;overflow-x:hidden;overscroll-behavior:none;touch-action:pan-y"></div>

            </div>
          </div>

          <!-- RESET FILTER — muncul otomatis bila ada filter aktif -->
          <button class="btn btn-sm" id="trench-reset-btn" onclick="trenchReset()"
            style="display:none;align-items:center;gap:4px;font-size:12px;border-color:var(--danger);color:var(--danger)">
            <i class="ti ti-x"></i> Reset Filter
          </button>
        </div>
      </div>
      <div style="position:relative;height:170px;width:100%">
        <canvas id="dash-chart-penjualan" style="width:100%;height:100%;display:block"></canvas>
        <div id="dash-chart-empty" style="display:none;position:absolute;inset:0;align-items:center;justify-content:center;color:var(--ink3);font-style:italic;font-size:13px">
          Belum ada data penjualan
        </div>
        <!-- Tooltip hover -->
        <div id="dash-chart-tooltip" style="display:none;position:absolute;background:var(--cream);border:2px solid var(--ink);padding:5px 10px;font-size:11px;font-family:var(--f);pointer-events:none;box-shadow:3px 3px 0 var(--ink4);z-index:10;white-space:nowrap"></div>
      </div>
      <div id="dash-chart-legend" style="display:flex;gap:14px;margin-top:8px;font-size:11px;color:var(--ink3);flex-wrap:wrap"></div>
    </div>
      </div><!-- /db-swipe-slide 1 -->
      <div class="db-swipe-slide">
        <div class="db-swipe-dot-label"><span class="db-dot"></span><span class="db-dot active"></span></div>
        <div class="card" style="margin:0">
          <div class="card-title"><i class="ti ti-trophy"></i> Top 5 SKU Terlaris</div>
          <div id="dash-top-sku">
            <div style="color:var(--ink3);font-style:italic;font-size:13px">Memuat...</div>
          </div>
        </div>
      </div><!-- /db-swipe-slide 2 -->
    </div><!-- /db-swipe-track -->
  </div><!-- /db-swipe-pair-1 -->

  <!-- ═══ ROW 5: PERFORMA CHANNEL + GRAFIK OMSET PER KATALOG ═══ -->
  <div class="db-swipe-pair" id="swipe-pair-3">
    <div class="db-swipe-track">
      <div class="db-swipe-slide">
        <div class="db-swipe-dot-label"><span class="db-dot active"></span><span class="db-dot"></span></div>
        <div class="card" style="margin:0">
          <div class="card-title"><i class="ti ti-building-store"></i> Performa per Channel / Toko</div>
          <div class="dash-donut-wrap" style="margin-bottom:10px">
            <div style="position:relative;width:150px;height:150px;flex-shrink:0"><canvas id="dash-chart-channel"></canvas></div>
            <div id="dash-channel-legend" class="dash-donut-legend"></div>
          </div>
          <div class="tbl-wrap"><table class="tbl">
            <thead><tr><th>Channel</th><th>Trx</th><th>Qty</th><th>Omset</th><th>%</th></tr></thead>
            <tbody id="dash-channel-tbody">
              <tr><td colspan="5" style="color:var(--ink3);font-style:italic">Memuat...</td></tr>
            </tbody>
          </table></div>
        </div>
      </div><!-- /slide 1 -->
      <div class="db-swipe-slide">
        <div class="db-swipe-dot-label"><span class="db-dot"></span><span class="db-dot active"></span></div>
        <div class="card" style="margin:0">
          <div class="card-title"><i class="ti ti-chart-bar"></i> Omset per Katalog / SKU Induk</div>
          <div style="position:relative;height:280px;width:100%">
            <canvas id="dash-chart-katalog" style="width:100%;height:100%;display:block"></canvas>
            <div id="dash-katalog-empty" style="display:none;position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:var(--ink3);font-style:italic;font-size:13px">
              Belum ada data
            </div>
          </div>
        </div>
      </div><!-- /slide 2 -->
    </div><!-- /db-swipe-track -->
  </div><!-- /db-swipe-pair-3 -->
  </div><!-- /zd-tab-penjualan -->

  <div class="zd-tab-panel" id="zd-tab-stok">
  <!-- ═══ ROW 4: STATUS STOK + PERFORMA BOSS ═══════════════════ -->
  <div class="db-swipe-pair" id="swipe-pair-2">
    <div class="db-swipe-track">
      <div class="db-swipe-slide">
        <div class="db-swipe-dot-label"><span class="db-dot active"></span><span class="db-dot"></span></div>
        <div class="card card-lined" style="margin:0">
          <div class="card-title" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px">
            <span><i class="ti ti-package"></i> Status Stok</span>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <div id="dash-stok-dist" style="display:flex;gap:4px;flex-wrap:wrap"></div>
              <span id="dash-stok-summary" style="font-size:11px;color:var(--ink3);font-weight:400"></span>
            </div>
          </div>
          <div class="tbl-wrap"><table class="tbl">
            <thead><tr><th>SKU</th><th>Boss</th><th>Sisa</th><th>Terjual/7hr</th><th>Turnover</th><th>ROP</th><th>Status</th></tr></thead>
            <tbody id="dash-stok-tbody">
              <tr><td colspan="7" style="color:var(--ink3);font-style:italic">Memuat...</td></tr>
            </tbody>
          </table></div>
        </div>
      </div><!-- /slide 1 -->
      <div class="db-swipe-slide">
        <div class="db-swipe-dot-label"><span class="db-dot"></span><span class="db-dot active"></span></div>
        <div class="card" style="margin:0">
          <div class="card-title" style="display:flex;align-items:center;justify-content:space-between;gap:8px">
            <span><i class="ti ti-users"></i> Performa Supplier</span>
            <button class="btn btn-sm" onclick="bossSheetOpen()"
              style="display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:400;background:var(--cream2);color:var(--ink);border:2px solid var(--ink);min-height:30px">
              <i class="ti ti-calendar"></i><span id="boss-lbl-periode">Bulan Ini</span><i class="ti ti-chevron-down" style="font-size:10px"></i>
            </button>
          </div>
          <div class="dash-donut-wrap" style="margin-bottom:10px">
            <div style="position:relative;width:150px;height:150px;flex-shrink:0"><canvas id="dash-chart-boss"></canvas></div>
            <div id="dash-boss-legend" class="dash-donut-legend"></div>
          </div>
          <div class="tbl-wrap"><table class="tbl">
            <thead><tr><th>Supplier</th><th>Qty</th><th>Omset</th><th><span class="bs-hd-d">%</span><span class="bs-hd-m">Tren</span></th></tr></thead>
            <tbody id="dash-boss-tbody">
              <tr><td colspan="4" style="color:var(--ink3);font-style:italic">Memuat...</td></tr>
            </tbody>
          </table></div>
          <div id="dash-boss-note" style="font-size:11px;color:var(--ink3);margin-top:6px"></div>
        </div>
      </div><!-- /slide 2 -->
    </div><!-- /db-swipe-track -->
  </div><!-- /db-swipe-pair-2 -->
  <!-- ═══ BARIS 2 (tab Stok & Supplier): KEGIATAN MENDATANG · RESTOCK + TRACKER BATCH RESELLER — sejajar, tinggi sama (14 Nov 2026) ═══ -->
  <div class="db-swipe-pair" id="swipe-pair-7">
    <div class="db-swipe-track">
      <div class="db-swipe-slide">
        <div class="db-swipe-dot-label"><span class="db-dot active"></span><span class="db-dot"></span></div>
        <div class="card dash-widget" id="dash-kegiatan-stok-card" style="margin:0">
          <div class="card-title"><i class="ti ti-package"></i> Kegiatan Mendatang · Restock</div>
          <div id="dash-kegiatan-stok-list">
            <div style="color:var(--ink3);font-style:italic;font-size:13px">Memuat...</div>
          </div>
        </div>
      </div><!-- /slide 1 -->
      <div class="db-swipe-slide">
        <div class="db-swipe-dot-label"><span class="db-dot"></span><span class="db-dot active"></span></div>
        <div class="card dash-widget" id="zd-kas-batch-card" style="margin:0">
          <div class="card-title"><i class="ti ti-timeline"></i> Tracker Batch Reseller · Hari ke-9</div>
          <div id="zd-kas-batch-list">
            <div style="color:var(--ink3);font-style:italic;font-size:13px">Memuat...</div>
          </div>
        </div>
      </div><!-- /slide 2 -->
    </div><!-- /db-swipe-track -->
  </div><!-- /db-swipe-pair-7 -->
  </div><!-- /zd-tab-stok -->

  <div class="zd-tab-panel" id="zd-tab-keuangan">
  <!-- pair-4 lama (Beban & Income) sudah ada di nw-swipe-container atas —
       slot ini dipakai ulang untuk 2 donut baru v5 (Laba/Rugi & Beban Perusahaan) -->
  <div class="db-swipe-pair" id="swipe-pair-4">
    <div class="db-swipe-track">
      <div class="db-swipe-slide">
        <div class="db-swipe-dot-label"><span class="db-dot active"></span><span class="db-dot"></span></div>
        <div class="card dash-widget" style="margin:0">
          <div class="card-title"><i class="ti ti-chart-donut"></i> Laba/Rugi Bulan Ini</div>
          <div class="dash-donut-wrap">
            <div style="position:relative;width:130px;height:130px;flex-shrink:0">
              <canvas id="dash-donut-labarugi"></canvas>
              <div class="dash-donut-center" id="dash-donut-labarugi-center"></div>
            </div>
            <div id="dash-donut-labarugi-legend" class="dash-donut-legend"></div>
          </div>
        </div>
      </div><!-- /slide 1 -->
      <div class="db-swipe-slide">
        <div class="db-swipe-dot-label"><span class="db-dot"></span><span class="db-dot active"></span></div>
        <div class="card dash-widget" style="margin:0">
          <div class="card-title"><i class="ti ti-report-money"></i> Beban Perusahaan</div>
          <div class="dash-donut-wrap">
            <div style="position:relative;width:130px;height:130px;flex-shrink:0">
              <canvas id="dash-donut-beban"></canvas>
              <div class="dash-donut-center" id="dash-donut-beban-center"></div>
            </div>
            <div id="dash-donut-beban-legend" class="dash-donut-legend"></div>
          </div>
        </div>
      </div><!-- /slide 2 -->
    </div><!-- /db-swipe-track -->
  </div><!-- /swipe-pair-4 -->

  <!-- ═══ BARIS 2 (tab Keuangan): JURNAL TERAKHIR + KECEPATAN KAS ═══ -->
  <div class="db-swipe-pair" id="swipe-pair-5">
    <div class="db-swipe-track">
      <div class="db-swipe-slide">
        <div class="db-swipe-dot-label"><span class="db-dot active"></span><span class="db-dot"></span><span class="db-dot"></span><span class="db-dot"></span><span class="db-dot"></span></div>
        <div class="card" style="margin:0">
          <div class="card-title"><i class="ti ti-list"></i> Jurnal Terakhir</div>
          <div class="tbl-wrap zd-keu-scroll"><table class="tbl">
            <thead><tr><th>Tgl</th><th>Akun</th><th>IDR</th></tr></thead>
            <tbody id="dash-jurnal-tbody">
              <tr><td colspan="3" style="color:var(--ink3);font-style:italic">Memuat...</td></tr>
            </tbody>
          </table></div>
        </div>
      </div><!-- /slide 1 -->
      <div class="db-swipe-slide">
        <div class="db-swipe-dot-label"><span class="db-dot"></span><span class="db-dot active"></span><span class="db-dot"></span><span class="db-dot"></span><span class="db-dot"></span></div>
        <div id="zd-kas-host">
        <!-- Kecepatan Kas (dipindah ke tab Keuangan 13 Nov 2026; sebelumnya slide 4 di Ringkasan) — status = teks besar di slot angka, alasan di ikon (?) -->
        <div class="nw-swipe-slide" id="zd-kas-card">
          <!-- Header: ungu — status jadi teks besar di slot angka (sama seperti Rp di card lain), alasan lewat ikon (?) -->
          <div class="nw-slide-header nw-slide-s4">
            <div class="zd-kas-hdr"><div class="nw-slide-label zd-kas-l1"><span class="nw-slide-ic"><i class="ti ti-gauge"></i></span> KECEPATAN KAS <button type="button" class="zdk-help" id="zd-kas-help" aria-label="Alasan status" data-reason="Menghitung kewajiban supplier, cicilan hutang, dan sisa operasional..." onclick="zdKasHint(this)">?</button></div>
            <div class="nw-slide-label zd-kas-r1">Saldo Kas</div>
            <div id="zd-kas-cov" class="zd-kas-l2">—</div>
            <div id="zd-kas-saldo" class="zd-kas-r2">—</div>
            <div id="zd-kas-badge" style="display:none">Memuat...</div>
          </div>
            <div class="nw-slide-sub" id="zd-kas-sub" style="display:none">&nbsp;</div>
          </div>
          <!-- Data box -->
          <div class="nw-slide-data">
            <div class="zdk-stats" id="zd-kas-stats"></div>
            <div class="zdk-warn" id="zd-kas-warn" style="display:none"></div>
            <div class="zdk-due-t">Rincian kewajiban · 14 hari</div>
            <div id="zdk-due-list"></div>
            </div>
        </div><!-- /kecepatan kas -->
        </div>
      </div><!-- /slide 2 -->
      <div class="db-swipe-slide">
        <div class="db-swipe-dot-label"><span class="db-dot"></span><span class="db-dot"></span><span class="db-dot active"></span><span class="db-dot"></span><span class="db-dot"></span></div>
        <div class="card" style="margin:0">
          <div class="card-title"><i class="ti ti-clock"></i> Aktivitas Terbaru <span style="font-size:11px;font-weight:400;color:var(--ink3);margin-left:4px">hari ini</span></div>
          <div id="dash-aktivitas-feed" class="zd-keu-scroll" style="display:flex;flex-direction:column;gap:0;-webkit-overflow-scrolling:touch">
            <div style="color:var(--ink3);font-style:italic;font-size:13px">Memuat...</div>
          </div>
        </div>
      </div><!-- /slide 1 -->
      <div class="db-swipe-slide">
        <div class="db-swipe-dot-label"><span class="db-dot"></span><span class="db-dot"></span><span class="db-dot"></span><span class="db-dot active"></span><span class="db-dot"></span></div>
        <div class="card dash-widget" id="dash-kegiatan-card" style="margin:0">
          <div class="card-title"><i class="ti ti-calendar-event"></i> Kegiatan Mendatang · Cicilan</div>
          <div id="dash-kegiatan-list" class="zd-keu-scroll">
            <div style="color:var(--ink3);font-style:italic;font-size:13px">Memuat...</div>
          </div>
        </div>
      </div><!-- /slide 2 -->
      <div class="db-swipe-slide">
        <div class="db-swipe-dot-label"><span class="db-dot"></span><span class="db-dot"></span><span class="db-dot"></span><span class="db-dot"></span><span class="db-dot active"></span></div>
        <div class="card dash-widget" id="zd-kas-due-card" style="margin:0">
          <div class="card-title"><i class="ti ti-calendar-dollar"></i> Kewajiban Supplier · 14 Hari</div>
          <div id="zd-kas-due-list" class="zd-keu-scroll">
            <div style="color:var(--ink3);font-style:italic;font-size:13px">Memuat...</div>
          </div>
        </div>
      </div><!-- /slide 3 -->
    </div><!-- /db-swipe-track -->
  </div><!-- /db-swipe-pair-5 -->
  </div><!-- /zd-tab-keuangan -->

  <!-- MODAL TARGET OMSET -->
  <div class="modal-overlay" id="modal-target" onclick="if(event.target===this)closeModal('modal-target')">
    <div class="modal" style="max-width:360px">
      <div class="modal-title"><i class="ti ti-target"></i> Set Target Omset</div>
      <div style="margin-bottom:14px">
        <label style="font-size:12px;color:var(--ink3);display:block;margin-bottom:6px">Target Omset Bulan Ini (Rp)</label>
        <input type="text" inputmode="numeric" id="inp-target-omset" placeholder="Contoh: 10.000.000"
          style="font-family:var(--f);font-size:14px;padding:8px 10px;border:2px solid var(--ink);background:var(--cream);width:100%">
      </div>
      <div class="modal-actions">
        <button class="btn btn-primary btn-sm" onclick="simpanTarget()"><i class="ti ti-check"></i> Simpan</button>
        <button class="btn btn-sm" onclick="closeModal('modal-target')"><i class="ti ti-x"></i> Batal</button>
      </div>
    </div>
  </div>
`;


// ─── TAB DASHBOARD ────────────────────────────────────────────
// Panel non-aktif cuma dikolapskan tingginya (bukan display:none) supaya
// lebar canvas tetap terhitung benar & grafik tidak perlu redraw.
function zdDashTab(name){
  var tabs = document.querySelectorAll('#zd-tabbar .zd-tab');
  for (var i=0;i<tabs.length;i++) tabs[i].classList.toggle('active', tabs[i].getAttribute('data-tab')===name);
  var panels = document.querySelectorAll('#page-dashboard .zd-tab-panel');
  for (var j=0;j<panels.length;j++) panels[j].classList.toggle('zd-tab-active', panels[j].id==='zd-tab-'+name);
  // Scroller aslinya .content (bukan window). .content punya scroll-behavior:smooth →
  // reset instan supaya tidak ada animasi scroll saat tinggi halaman berubah antar tab.
  var sc = document.querySelector('.content');
  if (sc) { sc.style.scrollBehavior = 'auto'; sc.scrollTop = 0; sc.style.scrollBehavior = ''; }
}
window.zdDashTab = zdDashTab;

// ─── INJECT STYLE ─────────────────────────────────────────────
(function() {
  if (document.getElementById('dash-extra-style')) return;
  const s = document.createElement('style');
  s.id = 'dash-extra-style';
  s.textContent = `
    .dash-alert-item{background:var(--cream4);border:2px solid var(--ink);padding:7px 12px;font-size:13px;font-weight:600;margin-bottom:8px;display:flex;align-items:center;gap:8px;box-shadow:3px 3px 0 var(--ink4)}
    .dash-alert-item.danger{border-color:var(--danger)}
    .dash-alert-item.warn{border-color:var(--warn)}
    .dash-alert-item i{font-size:15px;flex-shrink:0}
    .dash-period-btn{padding:2px 8px !important;min-height:28px !important;font-size:12px !important}

    /* ── Tren Filter chips ── */
    .trench-chip{display:inline-flex;align-items:center;gap:4px;font-size:11px;font-family:var(--f);padding:3px 9px;border:1.5px solid var(--ink3);background:var(--cream);color:var(--ink3);cursor:pointer;user-select:none;white-space:nowrap;transition:all .12s}
    .trench-chip:hover{border-color:var(--ink);color:var(--ink)}
    .trench-w-active{background:#EE4D2D !important;border-color:#EE4D2D !important;color:#fff !important;font-weight:700}
    .trench-ch-active{background:var(--cream2) !important;border-color:var(--ink) !important;color:var(--ink) !important;font-weight:700}
    .trench-cat-label{font-size:10px;font-weight:700;color:var(--ink3);text-transform:uppercase;letter-spacing:.4px;display:flex;align-items:center;gap:5px;margin-bottom:4px}
    .trench-cat-line{flex:1;height:1px;background:var(--ink4)}
    .trench-sub-item{padding:8px 12px;cursor:pointer;font-size:13px;font-family:var(--f);border-bottom:1px dashed var(--ink4);transition:background .1s;pointer-events:auto;user-select:none;-webkit-user-select:none;background:var(--cream);color:var(--ink);-webkit-tap-highlight-color:transparent;touch-action:manipulation}
    .trench-sub-item:hover,.trench-sub-item:active{background:var(--cream2)}
    .trench-sub-item:last-child{border-bottom:none}
    .trench-kat-item:hover{background:var(--cream2)}
    .active-period{background:var(--ink) !important;color:var(--cream) !important}
    .dash-top-sku-row{display:flex;align-items:center;gap:8px;margin-bottom:8px;padding-bottom:6px;border-bottom:1px dashed var(--ink4)}
    .dash-top-sku-row:last-child{border-bottom:none;margin-bottom:0}
    .dash-rank{font-size:13px;width:20px;flex-shrink:0;text-align:center}
    .dash-feed-item{display:flex;align-items:flex-start;gap:8px;padding:6px 0;border-bottom:1px dashed var(--ink4);font-size:12px}
    .dash-feed-item:last-child{border-bottom:none}
    .dash-feed-dot{width:8px;height:8px;border-radius:50%;flex-shrink:0;margin-top:3px}
    .dash-feed-dot.sell{background:var(--ok)}
    .dash-feed-dot.kas{background:var(--warn)}
    .dash-feed-time{font-size:10px;color:var(--ink4);margin-top:2px}
    .target-link{font-size:11px;color:var(--ink4);cursor:pointer;text-decoration:underline dashed;margin-left:4px}
    .target-link:hover{color:var(--ink2)}
    .dist-pill{display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border:2px solid var(--ink);font-size:11px;font-weight:700;font-family:var(--f)}
    .beban-row{display:flex;align-items:center;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--ink4);font-size:15px}
    .beban-row:last-child{border-bottom:none}
  `;
  document.head.appendChild(s);
})();


// ─── STATE ────────────────────────────────────────────────────
let _dashPeriod     = 30; // default 30 Hari Terakhir
let _dashJPData     = [];
let _trenchJPData   = []; // data khusus chart tren — TIDAK boleh dipakai card lain
let _dashStokData   = [];
let _bossPeriode    = 'bulan_ini';   // Performa Supplier: minggu_ini | minggu_lalu | bulan_ini | ld30 | bulan:YYYY-MM (tidak disimpan, tiap buka Dashboard kembali Bulan Ini)
let _bossSupNama    = {};            // id hutang_supplier → nama, untuk _renderBoss
let _bossRangeCache = {};            // 'a|b' → baris penjualan rentang itu (di luar 30 hari terakhir), diambil sekali lalu disimpan
let _bossRenderSeq = 0;              // penanda render terbaru (hasil fetch lama dibuang)
let _bsYear = new Date().getFullYear(); // tahun yang tampil di grid Per Bulan
let _dashChannelMap = {};
let _dashChartPoints = []; // untuk tooltip hover

// ─── HELPERS ─────────────────────────────────────────────────
function _fmtRp(v) {
  return fmtRpFull(v);
}
function _fmtRpShort(v) {
  return fmtRpShort(v);
}
function _fmtTgl(iso) {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('id-ID',{day:'2-digit',month:'2-digit'});
  } catch(e) { return '—'; }
}
function _fmtAgo(iso) {
  if (!iso) return '';
  try {
    const diff = Date.now() - new Date(iso).getTime();
    const m = Math.floor(diff / 60000);
    if (m < 2)  return 'baru saja';
    if (m < 60) return m + ' mnt lalu';
    const h = Math.floor(m / 60);
    if (h < 24) return h + ' jam lalu';
    return Math.floor(h/24) + ' hari lalu';
  } catch(e) { return ''; }
}
function statusBadgeDash(sisa) {
  if (sisa <= 0) return '<span class="badge badge-crit">Habis!</span>';
  if (sisa <= 3) return '<span class="badge badge-crit">Kritis!</span>';
  if (sisa <= 8) return '<span class="badge badge-warn">Ati2</span>';
  return '<span class="badge badge-ok">Aman</span>';
}

// ─── LOCAL DATE HELPER (WIB-safe, bukan UTC) ─────────────────
// new Date().toISOString() selalu UTC → salah di WIB jam 00-06
// Gunakan _localDateStr() untuk tanggal lokal yang benar
function _localDateStr(d) {
  const dt = d || new Date();
  const y  = dt.getFullYear();
  const m  = String(dt.getMonth()+1).padStart(2,'0');
  const dd = String(dt.getDate()).padStart(2,'0');
  return y + '-' + m + '-' + dd;
}
function _localDateOffset(daysBack) {
  const d = new Date();
  d.setDate(d.getDate() - daysBack);
  return _localDateStr(d);
}

// ─── TARGET ──────────────────────────────────────────────────
function _getTarget() { return parseInt(localStorage.getItem('zenoot_target_omset') || '0') || 0; }
function simpanTarget() {
  const v = idrVal('inp-target-omset');
  if (v <= 0) { alert('Target harus lebih dari 0'); return; }
  localStorage.setItem('zenoot_target_omset', String(v));
  closeModal('modal-target');
  loadDashboard();
}

// ─── TREN FILTER — 2 tombol terpisah: Periode & Channel ────────────
var _trenchPeriod   = 30; // default 30 Hari Terakhir
var _trenchChannels = [];

// ─── PICKER PERIODE TREN PENJUALAN — GAYA SHOPEE (11 Okt 2026) ─────────────
// Konsep sama dengan filter periode Jurnal Penjualan: kiri = pilihan, kanan = isi pilihan yang disorot kursor
// (awalnya kosong). Laptop = popover di bawah tombol; HP = bottom sheet (daftar → sub-halaman).
// Nilai periode (_trenchPeriod / _dashPeriod): lama = 1, 7, 14, 30, 'kemarin', 'bulan'; baru =
//   'minggu-ini' | 'minggu-lalu' | 'minggu-w:-N' | 'hari:YYYY-MM-DD' | 'bln:YYYY-MM' | 'thn:YYYY' | 'rng:AAAA-MM-DD~AAAA-MM-DD'
// Minggu memakai DEFINISI MINGGU yang sama dgn Jurnal Penjualan (Sabtu 19.30 s/d Sabtu 19.30).
var _TP_ITEMS = [
  { k: '1',          l: 'Hari Ini' },
  { k: 'kemarin',    l: 'Kemarin' },
  { k: 'minggu-ini', l: 'Minggu Ini' },
  { k: '7',          l: '7 Hari Terakhir' },
  { k: '14',         l: '14 Hari Terakhir' },
  { k: '30',         l: '30 Hari Terakhir (default)' },
  { k: 'g-hari',     l: 'Per Hari',        sub: true, sep: true },
  { k: 'g-minggu',   l: 'Per Minggu',      sub: true },
  { k: 'g-bulan',    l: 'Per Bulan',       sub: true },
  { k: 'g-tahun',    l: 'Per Tahun',       sub: true },
  { k: 'g-rentang',  l: 'Rentang Tanggal', sub: true }
];
var _TP_TITLES = { list: 'Pilih Periode', 'g-hari': 'Pilih Hari', 'g-minggu': 'Pilih Minggu', 'g-bulan': 'Pilih Bulan', 'g-tahun': 'Pilih Tahun', 'g-rentang': 'Pilih Rentang' };
var _TP_BLN = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
var _TP_BLN_FULL = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
var _tp = { open: false, view: 'list', hov: null, calY: 0, calM: 0, bYear: 0, rStart: null, rEnd: null };

function _tpP2(n) { return String(n).padStart(2, '0'); }
function _tpAddDays(ds, n) { var q = String(ds).split('-'); return _localDateStr(new Date(+q[0], +q[1] - 1, +q[2] + n)); }
function _tpFmt(ds) {                       // 'YYYY-MM-DD' → '5 Okt' (+tahun kalau bukan tahun ini)
  var q = String(ds).split('-');
  if (q.length < 3) return '';
  var o = parseInt(q[2], 10) + ' ' + _TP_BLN[parseInt(q[1], 10) - 1];
  if (parseInt(q[0], 10) !== new Date().getFullYear()) o += ' ' + q[0];
  return o;
}
function _tpNum(d) { return _tpP2(d.getDate()) + '-' + _tpP2(d.getMonth() + 1) + '-' + d.getFullYear(); }   // 11-10-2026 (format Shopee)
function _tpEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function _tpIsPop() { return !!(window.matchMedia && window.matchMedia('(min-width: 768px) and (min-height: 521px)').matches); }

// ── definisi minggu (salinan setia dari jurnal-penjualan.js; jam cutoff ikut konstanta di sana kalau ada) ──
function _tpCut() {
  return [ (typeof _JP_MINGGU_CUTOFF_H !== 'undefined') ? _JP_MINGGU_CUTOFF_H : 19,
           (typeof _JP_MINGGU_CUTOFF_M !== 'undefined') ? _JP_MINGGU_CUTOFF_M : 30 ];
}
function _tpMingguIni(now) {
  var c = _tpCut();
  var start  = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay(), 0, 0, 0);
  var cutoff = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6, c[0], c[1], 0);
  if (now.getTime() > cutoff.getTime()) {
    start  = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7, 0, 0, 0);
    cutoff = new Date(cutoff.getFullYear(), cutoff.getMonth(), cutoff.getDate() + 7, c[0], c[1], 0);
  }
  return { start: start, cutoff: cutoff };
}
function _tpWeek(off) {
  var c = _tpCut(), base = _tpMingguIni(new Date()), o = off || 0;
  var start  = new Date(base.start.getFullYear(), base.start.getMonth(), base.start.getDate() + 7 * o, 0, 0, 0);
  var cutoff = new Date(base.cutoff.getFullYear(), base.cutoff.getMonth(), base.cutoff.getDate() + 7 * o, c[0], c[1], 0);
  var prev   = new Date(cutoff.getFullYear(), cutoff.getMonth(), cutoff.getDate() - 7, c[0], c[1], 0);
  return { start: start, cutoff: cutoff, prevCutoff: prev };
}
function _tpHHMM(d) { return _tpP2(d.getHours()) + ':' + _tpP2(d.getMinutes()); }
function _tpRowInWeek(r, w) {
  var tgl = String(r.tanggal || '').slice(0, 10);
  if (!tgl) return false;
  var key = tgl + 'T' + String(r.waktu || '00:00').slice(0, 5);
  return key > (_localDateStr(w.prevCutoff) + 'T' + _tpHHMM(w.prevCutoff)) && key <= (_localDateStr(w.cutoff) + 'T' + _tpHHMM(w.cutoff));
}
function _tpTglChart(r, R) {
  var tgl = String(r.tanggal || '').slice(0, 10);
  if (R.week && tgl === _localDateStr(R.week.prevCutoff)) return _tpAddDays(tgl, 1);   // Sabtu lewat cutoff → hari Minggu berikutnya
  return tgl;
}
function _tpWeekOff(p) {
  var s = String(p), m;
  if (s === 'minggu-ini') return 0;
  if (s === 'minggu-lalu') return -1;
  m = /^minggu-w:(-?\d+)$/.exec(s);
  return m ? parseInt(m[1], 10) : null;
}
function _tpIsNew(p) { return typeof p === 'string' && /^(minggu-ini|minggu-lalu|minggu-w:|hari:|bln:|thn:|rng:)/.test(p); }

// Rentang tanggal (inklusif) utk mode baru; null utk mode lama (1/7/14/30/kemarin/bulan).
function _tpRange(p) {
  var s = String(p), m, off = _tpWeekOff(p);
  if (off !== null) {
    var w = _tpWeek(off);
    var a = _localDateStr(w.start), b = _localDateStr(new Date(w.start.getFullYear(), w.start.getMonth(), w.start.getDate() + 6));
    return { start: a, end: b, week: w, qStart: _localDateStr(w.prevCutoff), qEnd: _localDateStr(w.cutoff) };
  }
  if ((m = /^hari:(\d{4}-\d{2}-\d{2})$/.exec(s))) return { start: m[1], end: m[1], hourly: true, qStart: m[1], qEnd: m[1] };
  if ((m = /^bln:(\d{4})-(\d{2})$/.exec(s))) {
    var y = +m[1], mo = +m[2];
    var a2 = m[1] + '-' + m[2] + '-01', b2 = _localDateStr(new Date(y, mo, 0));
    return { start: a2, end: b2, qStart: a2, qEnd: b2 };
  }
  if ((m = /^thn:(\d{4})$/.exec(s))) return { start: m[1] + '-01-01', end: m[1] + '-12-31', qStart: m[1] + '-01-01', qEnd: m[1] + '-12-31' };
  if ((m = /^rng:(\d{4}-\d{2}-\d{2})~(\d{4}-\d{2}-\d{2})$/.exec(s))) return { start: m[1], end: m[2], qStart: m[1], qEnd: m[2] };
  return null;
}

// Label pendek utk tombol / legenda / pesan kosong.
function _trenchLabel(p) {
  var legacy = { 1: 'Hari Ini', kemarin: 'Kemarin', 7: '7 Hari', 14: '14 Hari', 30: '30 Hari', bulan: 'Bulan Ini' };
  if (legacy[p] !== undefined) return legacy[p];
  var s = String(p), m, off = _tpWeekOff(p);
  if (s === 'minggu-ini') return 'Minggu Ini';
  if (s === 'minggu-lalu') return 'Minggu Lalu';
  var R = _tpRange(p);
  if (!R) return s + ' Hari';
  if (off !== null || /^rng:/.test(s)) {
    var pa = R.start.split('-'), pb = R.end.split('-');
    if (R.start === R.end) return _tpFmt(R.start);
    return (pa[0] === pb[0] && pa[1] === pb[1]) ? (parseInt(pa[2], 10) + '–' + _tpFmt(R.end)) : (_tpFmt(R.start) + '–' + _tpFmt(R.end));
  }
  if (/^hari:/.test(s)) return _tpFmt(R.start);
  if ((m = /^bln:(\d{4})-(\d{2})$/.exec(s))) return _TP_BLN[parseInt(m[2], 10) - 1] + ' ' + m[1];
  if ((m = /^thn:(\d{4})$/.exec(s))) return m[1];
  return s;
}
function _tpWeekText(off) {
  var w = _tpWeek(off), a = _localDateStr(w.start), b = _localDateStr(new Date(w.start.getFullYear(), w.start.getMonth(), w.start.getDate() + 6));
  var pa = a.split('-'), pb = b.split('-');
  return (pa[0] === pb[0] && pa[1] === pb[1]) ? (parseInt(pa[2], 10) + '–' + _tpFmt(b)) : (_tpFmt(a) + '–' + _tpFmt(b));
}

// ── status aktif item kiri ──
function _tpLeftActive(k) {
  var p = _trenchPeriod, s = String(p), off = _tpWeekOff(p);
  if (k === 'g-hari')    return /^hari:/.test(s);
  if (k === 'g-minggu')  return off !== null && s !== 'minggu-ini';
  if (k === 'g-bulan')   return s === 'bulan' || /^bln:/.test(s) || (/^rng:/.test(s) && s === _tpPresetTiga());
  if (k === 'g-tahun')   return /^thn:/.test(s);
  if (k === 'g-rentang') return /^rng:/.test(s) && s !== _tpPresetTiga();
  return s === k;
}
function _tpPresetBulanLalu() { var n = new Date(); var d = new Date(n.getFullYear(), n.getMonth() - 1, 1); return 'bln:' + d.getFullYear() + '-' + _tpP2(d.getMonth() + 1); }
function _tpPresetTiga() { var n = new Date(); return 'rng:' + _localDateStr(new Date(n.getFullYear(), n.getMonth() - 2, 1)) + '~' + _localDateStr(n); }
function _tpVal(k) { return (k !== '' && !isNaN(k)) ? Number(k) : k; }

function _tpLeftHtml() {
  var html = '';
  _TP_ITEMS.forEach(function(it) {
    var act = _tpLeftActive(it.k);
    var right = it.sub ? '<i class="ti ti-chevron-right"></i>' : (act ? '<i class="ti ti-check tp-check"></i>' : '');
    html += (it.sep ? '<div class="tp-sep"></div>' : '')
      + '<button type="button" class="tp-item' + (act ? ' active' : '') + (_tp.hov === it.k ? ' hov' : '') + '" data-act="' + (it.sub ? 'sub' : 'pick') + '" data-val="' + it.k + '" data-hov="' + it.k + '">'
      + '<span>' + it.l + '</span><span class="tp-r">' + right + '</span></button>';
  });
  return html;
}
function _tpInfoRow(val, text) {
  var on = String(_trenchPeriod) === String(val);
  return '<button type="button" class="tp-info' + (on ? ' active' : '') + '" data-act="pick" data-val="' + _tpEsc(val) + '">' + text + '</button>';
}
function _tpPresetRow(val, label, sum) {
  var on = String(_trenchPeriod) === String(val);
  return '<button type="button" class="tp-item' + (on ? ' active' : '') + '" data-act="pick" data-val="' + _tpEsc(val) + '"><span>' + label + '</span>'
    + '<span class="tp-r">' + (sum ? '<span class="tp-sum">' + sum + '</span>' : '') + (on ? '<i class="ti ti-check tp-check"></i>' : '') + '</span></button>';
}
function _tpRightHtml(k) {
  if (!k) return '';
  var now = new Date();
  var D = function(n) { return new Date(now.getFullYear(), now.getMonth(), now.getDate() - n); };
  if (k === '1')       return _tpInfoRow('1', _tpNum(now));
  if (k === 'kemarin') return _tpInfoRow('kemarin', _tpNum(D(1)));
  if (k === 'minggu-ini') {
    var w = _tpWeek(0);
    return _tpInfoRow('minggu-ini', _tpNum(w.start) + ' – ' + _tpNum(new Date(w.start.getFullYear(), w.start.getMonth(), w.start.getDate() + 6)));
  }
  if (k === '7' || k === '14' || k === '30') { var n = Number(k); return _tpInfoRow(k, _tpNum(D(n - 1)) + ' – ' + _tpNum(now)); }   // = n titik di grafik, berakhir hari ini
  if (k === 'g-hari')    return _tpCalHtml('hari');
  if (k === 'g-minggu')  return _tpPresetRow('minggu-ini', 'Minggu Ini', _tpWeekText(0)) + _tpPresetRow('minggu-lalu', 'Minggu Lalu', _tpWeekText(-1)) + _tpCalHtml('minggu');
  if (k === 'g-rentang') return _tpCalHtml('rentang');
  if (k === 'g-bulan')   return _tpPresetRow('bulan', 'Bulan Ini', '') + _tpPresetRow(_tpPresetBulanLalu(), 'Bulan Lalu', '') + _tpPresetRow(_tpPresetTiga(), '3 Bulan Terakhir', '') + _tpBulanHtml();
  if (k === 'g-tahun')   return _tpTahunHtml();
  return '';
}

function _tpCalHtml(kind) {
  var now = new Date(), y = _tp.calY, m = _tp.calM;
  if (!y) { y = now.getFullYear(); m = now.getMonth(); _tp.calY = y; _tp.calM = m; }
  var startDow = new Date(y, m, 1).getDay(), dim = new Date(y, m + 1, 0).getDate();
  var todayStr = _localDateStr(now), isWeek = (kind === 'minggu'), isRange = (kind === 'rentang');
  var s = String(_trenchPeriod);
  var selHari = /^hari:/.test(s) ? s.slice(5) : '';
  var st = _tp.rStart, en = _tp.rEnd;
  var html = '<div class="tp-nav"><span class="tp-navg">'
    + '<button type="button" data-act="calnav" data-val="-12" aria-label="Tahun sebelumnya"><i class="ti ti-chevrons-left"></i></button>'
    + '<button type="button" data-act="calnav" data-val="-1" aria-label="Bulan sebelumnya"><i class="ti ti-chevron-left"></i></button></span>'
    + '<div class="tp-month">' + _TP_BLN_FULL[m] + ' ' + y + '</div><span class="tp-navg">'
    + '<button type="button" data-act="calnav" data-val="1" aria-label="Bulan berikutnya"><i class="ti ti-chevron-right"></i></button>'
    + '<button type="button" data-act="calnav" data-val="12" aria-label="Tahun berikutnya"><i class="ti ti-chevrons-right"></i></button></span></div><div class="tp-grid">';
  ['Min','Sen','Sel','Rab','Kam','Jum','Sab'].forEach(function(n) { html += '<div class="tp-dow">' + n + '</div>'; });
  if (isWeek) {
    var base = _tpMingguIni(now).start, selOff = _tpWeekOff(_trenchPeriod);
    var total = Math.ceil((startDow + dim) / 7) * 7;
    for (var i = 0; i < total; i++) {
      var dt = new Date(y, m, 1 - startDow + i), ds = _localDateStr(dt), dow = dt.getDay();
      var wsd = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() - dow), ws = _localDateStr(wsd);
      var off = Math.round((wsd.getTime() - base.getTime()) / 86400000 / 7);
      var c = 'tp-day wk' + (dt.getMonth() !== m ? ' out' : '') + (ds === todayStr ? ' today' : '') + (off > 0 ? ' dis' : '')
            + (selOff !== null && off === selOff ? ' sel-wk' : '') + (dow === 0 ? ' wk-first' : '') + (dow === 6 ? ' wk-last' : '');
      html += '<button type="button" class="' + c + '" data-act="week" data-val="' + ws + '" data-wk="' + ws + '"' + (off > 0 ? ' disabled' : '') + '>' + dt.getDate() + '</button>';
    }
    return html + '</div>';
  }
  for (var b = 0; b < startDow; b++) html += '<div></div>';
  for (var d = 1; d <= dim; d++) {
    var dstr = y + '-' + _tpP2(m + 1) + '-' + _tpP2(d);
    var future = (!isRange && dstr > todayStr);
    var cl = 'tp-day' + (dstr === todayStr ? ' today' : '') + (future ? ' dis' : '');
    if (!isRange) { if (dstr === selHari) cl += ' sel'; }
    else if ((st && dstr === st) || (en && dstr === en)) cl += ' sel';
    else if (st && en && dstr > st && dstr < en) cl += ' in-range';
    html += '<button type="button" class="' + cl + '" data-act="day" data-val="' + dstr + '"' + (future ? ' disabled' : '') + '>' + d + '</button>';
  }
  html += '</div>';
  if (isRange) html += '<div class="tp-foot">' + (st ? (_tpFmt(st) + ' – ' + (en ? _tpFmt(en) : '…')) : 'Ketuk tanggal awal, lalu tanggal akhir') + '</div>';
  return html;
}
function _tpBulanHtml() {
  var y = _tp.bYear || new Date().getFullYear(), n = new Date();
  var thisVal = n.getFullYear() + '-' + _tpP2(n.getMonth() + 1);
  var s = String(_trenchPeriod), cur = /^bln:/.test(s) ? s.slice(4) : '';
  var html = '<div class="tp-nav"><button type="button" data-act="bulannav" data-val="-1" aria-label="Tahun sebelumnya"><i class="ti ti-chevrons-left"></i></button>'
    + '<div class="tp-month">' + y + '</div><button type="button" data-act="bulannav" data-val="1" aria-label="Tahun berikutnya"><i class="ti ti-chevrons-right"></i></button></div><div class="tp-pg">';
  for (var m = 0; m < 12; m++) {
    var val = y + '-' + _tpP2(m + 1), fut = val > thisVal;
    html += '<button type="button" class="tp-pgi' + (val === cur ? ' sel' : '') + (val === thisVal ? ' today' : '') + (fut ? ' dis' : '') + '" data-act="bulan" data-val="' + val + '"' + (fut ? ' disabled' : '') + '>' + _TP_BLN[m] + '</button>';
  }
  return html + '</div>';
}
function _tpTahunHtml() {
  var s = String(_trenchPeriod), cur = /^thn:/.test(s) ? s.slice(4) : '', thisY = new Date().getFullYear();
  var html = '<div class="tp-pg">';
  for (var y = thisY; y >= 2015; y--) html += '<button type="button" class="tp-pgi' + (String(y) === cur ? ' sel' : '') + (y === thisY ? ' today' : '') + '" data-act="tahun" data-val="' + y + '">' + y + '</button>';
  return html + '</div>';
}

function _tpInit(k) {
  var now = new Date(), anchor = now, s = String(_trenchPeriod), off = _tpWeekOff(_trenchPeriod), m;
  if (k === 'g-hari' && /^hari:/.test(s)) anchor = new Date(s.slice(5) + 'T00:00:00');
  else if (k === 'g-minggu' && off !== null) { var b = _tpMingguIni(now).start; anchor = new Date(b.getFullYear(), b.getMonth(), b.getDate() + 7 * off); }
  else if (k === 'g-rentang') {
    m = /^rng:(\d{4}-\d{2}-\d{2})~(\d{4}-\d{2}-\d{2})$/.exec(s);
    _tp.rStart = m ? m[1] : null; _tp.rEnd = m ? m[2] : null;
    if (m) anchor = new Date(m[1] + 'T00:00:00');
  } else if (k === 'g-bulan') {
    m = /^bln:(\d{4})/.exec(s);
    _tp.bYear = m ? parseInt(m[1], 10) : now.getFullYear();
  }
  _tp.calY = anchor.getFullYear(); _tp.calM = anchor.getMonth();
}

function _tpRender() {
  var pop = document.getElementById('tp-pop'), body = document.getElementById('tp-body'), title = document.getElementById('tp-title');
  if (!pop || !body) return;
  var isPop = _tpIsPop();
  pop.classList.toggle('pop', isPop);
  pop.classList.toggle('sheet', !isPop);
  if (isPop) {
    pop.classList.remove('sub');
    body.innerHTML = '<div class="tp-left">' + _tpLeftHtml() + '</div><div class="tp-right" id="tp-right">' + _tpRightHtml(_tp.hov) + '</div>';
    return;
  }
  var v = _tp.view;
  pop.classList.toggle('sub', v !== 'list');
  if (title) title.textContent = _TP_TITLES[v] || _TP_TITLES.list;
  body.innerHTML = (v === 'list') ? _tpLeftHtml() : _tpRightHtml(v);
  body.scrollTop = 0;
}
function _tpRenderRight() {
  var r = document.getElementById('tp-right');
  if (!r) return;
  r.innerHTML = _tpRightHtml(_tp.hov);
  var items = document.querySelectorAll('#tp-body .tp-left [data-hov]');
  for (var i = 0; i < items.length; i++) items[i].classList.toggle('hov', items[i].getAttribute('data-hov') === _tp.hov);
}
function _tpRefresh() { if (_tpIsPop()) _tpRenderRight(); else { var st = (document.getElementById('tp-body') || {}).scrollTop || 0; _tpRender(); var b = document.getElementById('tp-body'); if (b) b.scrollTop = st; } }

function _tpOpen(anchor) {
  var pop = document.getElementById('tp-pop'), ov = document.getElementById('tp-ov');
  if (!pop || !ov) return;
  var n = new Date();
  _tp.view = 'list'; _tp.hov = null; _tp.calY = n.getFullYear(); _tp.calM = n.getMonth(); _tp.bYear = n.getFullYear();
  _tpRender();
  if (_tpIsPop()) {
    var vw = window.innerWidth, vh = window.innerHeight, w = Math.min(560, vw - 24), left = 90, top = 90;
    if (anchor && anchor.getBoundingClientRect) { var r = anchor.getBoundingClientRect(); left = Math.max(12, Math.min(r.left, vw - w - 12)); top = Math.round(r.bottom + 6); }
    pop.style.left = left + 'px'; pop.style.top = top + 'px'; pop.style.bottom = ''; pop.style.right = '';
    pop.style.maxHeight = Math.max(260, vh - top - 12) + 'px';
    ov.classList.remove('dim');
  } else {
    pop.style.left = ''; pop.style.top = ''; pop.style.maxHeight = '';
    ov.classList.add('dim');
  }
  ov.classList.add('open'); pop.classList.add('open'); _tp.open = true;
}
function _tpClose() {
  var pop = document.getElementById('tp-pop'), ov = document.getElementById('tp-ov');
  if (pop) pop.classList.remove('open');
  if (ov) ov.classList.remove('open');
  _tp.open = false;
}
function _tpSyncBtn() {
  var lbl = document.getElementById('trench-lbl-periode');
  if (lbl) lbl.textContent = _trenchLabel(_trenchPeriod);
  var btn = document.getElementById('trench-btn-periode');
  if (btn) { btn.style.background = 'var(--ink)'; btn.style.color = 'var(--cream)'; btn.style.borderColor = 'var(--ink)'; }
}
function _tpApply(val) {
  _trenchPeriod = _tpVal(val);
  _tpClose();
  _tpSyncBtn();
  trenchApply();
}
function _tpOnTap(act, val) {
  if (act === 'pick') { _tpApply(val); return; }
  if (act === 'sub') {
    if (_tpIsPop()) { _tp.hov = val; _tpInit(val); _tpRenderRight(); }
    else { _tpInit(val); _tp.view = val; _tpRender(); }
    return;
  }
  if (act === 'back') { _tp.view = 'list'; _tpRender(); return; }
  if (act === 'calnav') { var dt = new Date(_tp.calY, _tp.calM + parseInt(val, 10), 1); _tp.calY = dt.getFullYear(); _tp.calM = dt.getMonth(); _tpRefresh(); return; }
  if (act === 'bulannav') { _tp.bYear += parseInt(val, 10); _tpRefresh(); return; }
  if (act === 'week') {
    var wd = new Date(val + 'T00:00:00'), base = _tpMingguIni(new Date()).start;
    var off = Math.round((wd.getTime() - base.getTime()) / 86400000 / 7);
    if (isNaN(off) || off > 0) return;
    _tpApply(off === 0 ? 'minggu-ini' : (off === -1 ? 'minggu-lalu' : 'minggu-w:' + off));
    return;
  }
  if (act === 'day') {
    var cv = _tpIsPop() ? _tp.hov : _tp.view;
    if (cv === 'g-hari') { _tpApply('hari:' + val); return; }
    var st = _tp.rStart, en = _tp.rEnd;
    if (!st || (st && en)) { _tp.rStart = val; _tp.rEnd = null; }
    else if (val < st)     { _tp.rEnd = st; _tp.rStart = val; }
    else                   { _tp.rEnd = val; }
    if (_tp.rStart && _tp.rEnd) { _tpApply('rng:' + _tp.rStart + '~' + _tp.rEnd); return; }
    _tpRefresh();
    return;
  }
  if (act === 'bulan') { _tpApply('bln:' + val); return; }
  if (act === 'tahun') { _tpApply('thn:' + val); return; }
}

(function _tpInject() {
  if (document.getElementById('tp-pop')) return;
  var css = document.createElement('style');
  css.id = 'tp-style';
  css.textContent = [
    '#tp-ov{position:fixed;inset:0;z-index:99990;background:transparent;display:none}',
    '#tp-ov.open{display:block}#tp-ov.dim{background:rgba(0,0,0,.5)}',
    '#tp-pop{position:fixed;z-index:99991;background:var(--cream2);color:var(--ink);display:none;box-sizing:border-box;font-family:var(--f)}',
    '#tp-pop.open{display:flex;flex-direction:column}',
    '#tp-pop.sheet{left:0;right:0;bottom:0;max-height:88vh;border-radius:20px 20px 0 0;box-shadow:0 -8px 32px rgba(0,0,0,.25);padding-bottom:env(safe-area-inset-bottom,12px)}',
    '#tp-head{position:relative;flex:none}',
    '#tp-title{text-align:center;font-size:16px;font-weight:700;padding:14px 52px 12px}',
    '#tp-back,#tp-close{position:absolute;top:10px;width:32px;height:32px;border:none;padding:0;border-radius:50%;background:var(--ovl-0_06);color:var(--ink3);font-size:16px;display:flex;align-items:center;justify-content:center;cursor:pointer}',
    '#tp-close{right:12px}#tp-back{left:12px;display:none}#tp-pop.sub #tp-back{display:flex}',
    '#tp-body{flex:1;min-height:0;overflow-y:auto;padding:0 10px 10px;overscroll-behavior:contain}',
    '#tp-pop.pop{width:560px;max-width:calc(100vw - 24px);border-radius:10px;border:1px solid var(--ink4);box-shadow:0 8px 28px rgba(0,0,0,.3)}',
    '#tp-pop.pop #tp-head{display:none}',
    '#tp-pop.pop #tp-body{display:flex;padding:0;overflow:hidden;flex:0 1 380px;height:380px;max-height:100%}',
    '.tp-left{flex:0 0 190px;border-right:1px solid var(--ink4);overflow-y:auto;padding:8px 6px 10px;box-sizing:border-box}',
    '.tp-right{flex:1 1 auto;min-width:0;overflow-y:auto;padding:8px 10px 10px;box-sizing:border-box}',
    '.tp-item{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;box-sizing:border-box;padding:13px 12px;border:none;background:none;border-radius:10px;font-family:var(--f);font-size:15px;font-weight:500;color:var(--ink);text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}',
    '#tp-pop.pop .tp-item{font-size:13.5px;padding:9px 10px;border-radius:6px}',
    '.tp-item.active{font-weight:700}#tp-pop.pop .tp-left .tp-item.active,#tp-pop.pop .tp-right .tp-item.active{color:var(--accent)}',
    '.tp-item:active,.tp-item.hov{background:var(--ovl-0_08)}',
    '@media (hover:hover){.tp-item:hover{background:var(--ovl-0_06)}.tp-info:hover{background:var(--ovl-0_06)}}',
    '.tp-r{display:flex;align-items:center;gap:6px;color:var(--ink4);font-size:16px}',
    '.tp-sum{font-size:12px;font-weight:600;color:var(--ink3)}.tp-check{color:var(--accent);font-size:18px}',
    '.tp-sep{height:1px;background:var(--ovl-0_08);margin:6px 4px}',
    '.tp-info{display:block;width:100%;box-sizing:border-box;text-align:left;padding:10px 12px;border:none;background:none;border-radius:6px;font-family:var(--f);font-size:14px;font-weight:500;color:var(--ink);cursor:pointer}',
    '.tp-info.active{color:var(--accent);font-weight:700}',
    '.tp-nav{display:flex;align-items:center;justify-content:space-between;padding:2px 0 6px}',
    '.tp-nav button{width:30px;height:30px;border:none;padding:0;background:none;border-radius:6px;color:var(--ink);font-size:15px;display:flex;align-items:center;justify-content:center;cursor:pointer}',
    '.tp-nav button:hover{background:var(--ovl-0_06)}.tp-navg{display:flex;gap:2px}',
    '.tp-month{font-size:14px;font-weight:700;color:var(--ink)}',
    '.tp-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:2px 0;padding:0 2px}',
    '.tp-dow{text-align:center;font-size:11px;font-weight:700;color:var(--ink3);padding:6px 0}',
    '.tp-day{height:36px;display:flex;align-items:center;justify-content:center;padding:0;border:none;background:none;border-radius:8px;font-family:var(--f);font-size:13px;font-weight:600;color:var(--ink);cursor:pointer}',
    '.tp-day.today{box-shadow:inset 0 0 0 1.5px var(--ink4)}.tp-day.in-range{background:var(--ovl-0_08);border-radius:0}',
    '.tp-day.sel{background:var(--ink);color:var(--cream)}',
    '.tp-day.out{color:var(--ink4);font-weight:500}.tp-day.dis,.tp-day[disabled]{color:var(--ink4);opacity:.5;cursor:default}',
    '.tp-day.wk{border-radius:0}.tp-day.wk-first{border-radius:8px 0 0 8px}.tp-day.wk-last{border-radius:0 8px 8px 0}',
    '.tp-day.wk.today{box-shadow:none;text-decoration:underline}.tp-day.wk-hov{background:var(--ovl-0_08)}',
    '.tp-day.sel-wk{background:var(--ink);color:var(--cream);opacity:1}.tp-day.sel-wk.out{opacity:.75}',
    '.tp-foot{padding:8px 4px 0;font-size:12px;font-weight:600;color:var(--ink3)}',
    '.tp-pg{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:4px}',
    '.tp-pgi{padding:13px 4px;border:none;border-radius:10px;background:var(--ovl-0_06);color:var(--ink);font-family:var(--f);font-size:14px;font-weight:600;cursor:pointer}',
    '.tp-pgi.today{box-shadow:inset 0 0 0 1.5px var(--ink4)}.tp-pgi.sel{background:var(--ink);color:var(--cream)}',
    '.tp-pgi.dis,.tp-pgi[disabled]{opacity:.35;cursor:default}'
  ].join('\n');
  document.head.appendChild(css);
  var ov = document.createElement('div'); ov.id = 'tp-ov'; ov.addEventListener('click', _tpClose);
  var pop = document.createElement('div'); pop.id = 'tp-pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Pilih periode');
  pop.innerHTML = '<div id="tp-head"><button type="button" id="tp-back" data-act="back" aria-label="Kembali"><i class="ti ti-chevron-left"></i></button>'
    + '<div id="tp-title">Pilih Periode</div><button type="button" id="tp-close" aria-label="Tutup"><i class="ti ti-x"></i></button></div><div id="tp-body"></div>';
  document.body.appendChild(ov); document.body.appendChild(pop);
  pop.querySelector('#tp-close').addEventListener('click', _tpClose);
  pop.addEventListener('click', function(e) {
    var t = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!t || t.disabled) return;
    e.stopPropagation();
    _tpOnTap(t.getAttribute('data-act'), t.getAttribute('data-val'));
  });
  function wkHover(ws) {
    var old = pop.querySelectorAll('.tp-day.wk-hov');
    for (var i = 0; i < old.length; i++) old[i].classList.remove('wk-hov');
    if (!ws) return;
    var cells = pop.querySelectorAll('.tp-day[data-wk="' + ws + '"]');
    for (var j = 0; j < cells.length; j++) if (!cells[j].disabled) cells[j].classList.add('wk-hov');
  }
  pop.addEventListener('mouseover', function(e) {
    if (!_tpIsPop() || !e.target.closest) return;
    var li = e.target.closest('.tp-left [data-hov]');
    if (li) { var k = li.getAttribute('data-hov'); if (k !== _tp.hov) { _tp.hov = k; _tpInit(k); _tpRenderRight(); } return; }
    var c = e.target.closest('.tp-day[data-wk]');
    wkHover(c ? c.getAttribute('data-wk') : '');
  });
  pop.addEventListener('mouseleave', function() { wkHover(''); });
  document.addEventListener('keydown', function(e) { if (e.key === 'Escape' && _tp.open) _tpClose(); });
  window.addEventListener('resize', function() { if (_tp.open) _tpClose(); });
})();

// Periode dropdown (tombol di header Tren Penjualan)
function trenchTogglePeriode(e) {
  if (e) e.stopPropagation();
  var ddC = document.getElementById('trench-dd-channel');
  if (ddC) ddC.style.display = 'none';
  if (_tp.open) { _tpClose(); return; }
  _tpOpen(document.getElementById('trench-btn-periode'));
}

function trenchResetPeriode() {
  _trenchPeriod = 30;
  _tpClose();
  _tpSyncBtn();
}

// ── Grafik utk periode baru (minggu / hari tertentu / bulan / tahun / rentang) ──
// Harian: 1 titik per hari (hari setelah hari ini tidak digambar). Satu hari tertentu: per jam 00–23.
function _tpRenderChart(jpData, canvas, tooltip) {
  var p = _dashPeriod, R = _tpRange(p);
  if (!R) return false;
  var emptyEl = document.getElementById('dash-chart-empty'), leg = document.getElementById('dash-chart-legend');
  var rows = (jpData || []).filter(function(r) { return r && r.tanggal; });
  var keys = [], labels = [], keyOf;
  if (R.week) rows = rows.filter(function(r) { return _tpRowInWeek(r, R.week); });
  if (R.hourly) {
    rows = rows.filter(function(r) { return String(r.tanggal).slice(0, 10) === R.start; });
    for (var h = 0; h < 24; h++) { keys.push(_tpP2(h)); labels.push(_tpP2(h) + ':00'); }
    keyOf = function(r) { return String(r.waktu || '00:00').slice(0, 2); };
  } else {
    var today = _localDateStr(), end = R.end > today ? today : R.end;
    for (var d = R.start; d <= end && keys.length < 400; d = _tpAddDays(d, 1)) { keys.push(d); labels.push(d.slice(8, 10) + '/' + d.slice(5, 7)); }
    keyOf = function(r) { return _tpTglChart(r, R); };
  }
  var tot = {}, qty = {}, trx = {};
  keys.forEach(function(k) { tot[k] = 0; qty[k] = 0; trx[k] = 0; });
  rows.forEach(function(r) { var k = keyOf(r); if (tot[k] === undefined) return; tot[k] += Number(r.total) || 0; qty[k] += Number(r.qty) || 0; trx[k]++; });
  var totals = keys.map(function(k) { return tot[k]; });
  var total = totals.reduce(function(a, b) { return a + b; }, 0);
  var lblP = _trenchLabel(p);
  if (total === 0) {
    canvas.style.display = 'none';
    if (emptyEl) { emptyEl.textContent = 'Belum ada data penjualan (' + lblP + ')'; emptyEl.style.display = 'flex'; }
    if (leg) leg.innerHTML = '';
    return true;
  }
  canvas.style.display = 'block';
  if (emptyEl) emptyEl.style.display = 'none';
  if (!canvas.offsetWidth || canvas.offsetWidth < 10) {
    if (canvas.offsetParent === null) return true;
    setTimeout(function() { _tpRenderChart(jpData, canvas, tooltip); }, 80);
    return true;
  }
  var dpr = window.devicePixelRatio || 1, W = canvas.offsetWidth, H = canvas.offsetHeight || 160;
  canvas.width = W * dpr; canvas.height = H * dpr;
  var ctx = canvas.getContext('2d'); ctx.scale(dpr, dpr);
  var padL = 44, padR = 36, padT = 14, padB = 34, cW = W - padL - padR, cH = H - padT - padB;
  var maxVal = Math.max.apply(null, totals.concat([1]));
  var colLine = '#3ddb6b', colFill = 'rgba(61,219,107,0.07)', colGrid = 'var(--ovl-0_06)', colLabel = '#909090';
  ctx.clearRect(0, 0, W, H);
  for (var i = 0; i <= 4; i++) {
    var gy = padT + cH - cH * i / 4;
    ctx.strokeStyle = colGrid; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(padL, gy); ctx.lineTo(padL + cW, gy); ctx.stroke();
    ctx.fillStyle = colLabel; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.fillText(_fmtRpShort(maxVal * i / 4), padL - 4, gy + 3);
  }
  var step = cW / Math.max(keys.length - 1, 1);
  var X = function(i) { return padL + i * step; }, Y = function(v) { return padT + cH - (v / maxVal) * cH; };
  ctx.beginPath(); ctx.moveTo(X(0), padT + cH);
  totals.forEach(function(v, i) { ctx.lineTo(X(i), Y(v)); });
  ctx.lineTo(X(totals.length - 1), padT + cH); ctx.closePath(); ctx.fillStyle = colFill; ctx.fill();
  ctx.beginPath(); ctx.strokeStyle = colLine; ctx.lineWidth = 1.5; ctx.lineJoin = 'round';
  totals.forEach(function(v, i) { if (i === 0) ctx.moveTo(X(i), Y(v)); else ctx.lineTo(X(i), Y(v)); });
  ctx.stroke();
  var skip = R.hourly ? 3 : Math.ceil(labels.length / 7), pts = [];
  totals.forEach(function(v, i) {
    var x = X(i), y = Y(v);
    pts.push({ x: x, y: y, key: keys[i], label: R.hourly ? (labels[i] + ' · ' + _tpFmt(R.start)) : labels[i], val: v });
    if (keys.length <= 62) { ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fillStyle = v > 0 ? colLine : colGrid; ctx.fill(); }
    if (i % skip === 0 || i === keys.length - 1) { ctx.fillStyle = colLabel; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(labels[i], x, H - padB + 14); }
  });
  if (tooltip) {
    canvas.onmousemove = function(e) {
      var rect = canvas.getBoundingClientRect(), mx = e.clientX - rect.left, best = null, min = 30;
      pts.forEach(function(pt) { var dd = Math.abs(mx - pt.x); if (dd < min) { min = dd; best = pt; } });
      if (best) {
        tooltip.innerHTML = '<b>' + best.label + '</b>  ' + _fmtRp(best.val) + '  ·  ' + qty[best.key] + ' pcs  ·  ' + trx[best.key] + ' trx';
        tooltip.style.left = Math.min(best.x + 10, W - 170) + 'px'; tooltip.style.top = Math.max(best.y - 36, 0) + 'px'; tooltip.style.display = 'block';
      } else tooltip.style.display = 'none';
    };
    canvas.onmouseleave = function() { tooltip.style.display = 'none'; };
  }
  if (leg) {
    var dStr = '', dCol = 'var(--ok)';
    if (!R.hourly && totals.length >= 4) {
      var half = Math.floor(totals.length / 2);
      var prev = totals.slice(0, half).reduce(function(a, b) { return a + b; }, 0), curr = totals.slice(half).reduce(function(a, b) { return a + b; }, 0);
      if (prev > 0) { var dl = ((curr - prev) / prev * 100).toFixed(0); dStr = (dl >= 0 ? '▲ +' : '▼ ') + dl + '% vs paruh pertama'; dCol = dl >= 0 ? 'var(--ok)' : 'var(--danger)'; }
    }
    leg.innerHTML = '<span style="display:flex;align-items:center;gap:4px"><span style="width:14px;height:3px;background:' + colLine + ';display:inline-block;border-radius:2px"></span>' + lblP + ': ' + _fmtRp(total) + '</span>'
      + (dStr ? '<span style="color:' + dCol + ';font-weight:700">' + dStr + '</span>' : '');
  }
  return true;
}

// Channel dropdown
function trenchToggleChannel(e) {
  if (e) e.stopPropagation();
  var dd = document.getElementById('trench-dd-channel');
  var ddP = document.getElementById('trench-dd-periode');
  if (ddP) ddP.style.display = 'none';
  if (!dd) return;
  var open = dd.style.display === 'block';
  dd.style.display = open ? 'none' : 'block';
  if (!open) trenchRenderChannelList();
}

function trenchRenderChannelList() {
  var wrap = document.getElementById('trench-channel-list');
  if (!wrap) return;
  var katCfg = {
    toko_utama:{label:'Shopee',icon:'🛍️'},
    reseller:{label:'Dropship',icon:'🚚'},   // key DB reseller = Dropship (ganti nama)
    reseller_baru:{label:'Reseller',icon:'👥'},
    tiktok:{label:'TikTok',icon:'🎵'},
    lazada:{label:'Lazada',icon:'📦'},
    offline:{label:'Offline',icon:'🏪'}
  };
  var katOrder = ['toko_utama','reseller_baru','reseller','tiktok','lazada','offline'];
  var grouped = {};
  Object.values(_dashChannelMap).forEach(function(ch) {
    var k = ch.kategori || 'lainnya';
    if (!grouped[k]) grouped[k] = [];
    grouped[k].push(ch);
  });
  if (!Object.keys(grouped).length) {
    wrap.innerHTML = '<div style="padding:10px 14px;font-size:12px;color:var(--ink3);font-style:italic">Belum ada channel</div>';
    return;
  }
  var orderedKeys = katOrder.filter(function(k){ return grouped[k]; });
  Object.keys(grouped).forEach(function(k){ if (!orderedKeys.includes(k)) orderedKeys.push(k); });

  // Clear & rebuild pakai DOM (bukan innerHTML) agar event listener tidak hilang
  wrap.innerHTML = '';
  orderedKeys.forEach(function(kat) {
    var items = grouped[kat]; if (!items||!items.length) return;
    var cfg = katCfg[kat]||{label:kat,icon:'📁'};
    var header = document.createElement('div');
    header.style.cssText = 'padding:5px 12px 2px;font-size:10px;font-weight:700;color:var(--ink3);text-transform:uppercase;letter-spacing:.3px;pointer-events:none';
    header.textContent = cfg.icon + ' ' + cfg.label;
    wrap.appendChild(header);
    items.forEach(function(ch) {
      var isActive = _trenchChannels.includes(String(ch.id));
      var row = document.createElement('div');
      row.dataset.chid = ch.id;
      row.style.cssText = 'padding:10px 14px;cursor:pointer;font-size:13px;border-bottom:1px dashed var(--ink4);' +
        'background:'+(isActive?'var(--ink)':'var(--cream)')+';' +
        'color:'+(isActive?'var(--cream)':'inherit')+';' +
        'font-weight:'+(isActive?'700':'400')+';' +
        'user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;touch-action:manipulation';
      row.textContent = (isActive?'✓ ':'')+ch.nama;
      // Pakai addEventListener — lebih reliable daripada onclick di innerHTML.
      // CATATAN 4 Sep 2026: dulu ada listener 'touchend' terpisah di sini juga,
      // dicabut karena double-fire bareng 'click' sintetis dari browser
      // (touchend jalan duluan pilih channel, lalu click nyusul toggle balik
      // deselect — user liatnya kayak "lompat-lompat"/pilihan gak nempel).
      // 'click' aja sudah cukup responsif karena row punya touch-action:manipulation.
      row.addEventListener('click', function(e) {
        e.stopPropagation();
        trenchToggleCh(row);
      });
      wrap.appendChild(row);
    });
  });

  // Stop scroll bubbling ke halaman
  wrap.addEventListener('wheel', function(e) { e.stopPropagation(); }, { passive: true });
  wrap.addEventListener('touchmove', function(e) { e.stopPropagation(); }, { passive: true });
}

function trenchToggleCh(el) {
  var id = String(el.dataset.chid);
  // Single-select: kalau sudah aktif → deselect (kembali semua channel)
  if (_trenchChannels.length === 1 && _trenchChannels[0] === id) {
    _trenchChannels = [];
  } else {
    _trenchChannels = [id];
  }
  var btn = document.getElementById('trench-btn-channel');
  if (btn) { btn.style.background = _trenchChannels.length ? 'var(--ink)' : ''; btn.style.color = _trenchChannels.length ? 'var(--cream)' : ''; }
  var lbl = document.getElementById('trench-lbl-channel');
  var selCh = _trenchChannels.length && _dashChannelMap[_trenchChannels[0]];
  if (lbl) lbl.textContent = selCh ? selCh.nama : 'Channel';
  // Auto-apply + tutup panel
  var dd = document.getElementById('trench-dd-channel');
  if (dd) dd.style.display = 'none';
  trenchApply();
}

function trenchResetChannel() {
  _trenchChannels = [];
  document.getElementById('trench-dd-channel').style.display = 'none';
  var btn = document.getElementById('trench-btn-channel');
  if (btn) { btn.style.background = ''; btn.style.color = ''; }
  var lbl = document.getElementById('trench-lbl-channel');
  if (lbl) lbl.textContent = 'Channel';
}

function trenchCloseAll() {
  if (typeof _tpClose === 'function') _tpClose();
  var ddP = document.getElementById('trench-dd-periode');
  var ddC = document.getElementById('trench-dd-channel');
  if (ddP) ddP.style.display = 'none';
  if (ddC) ddC.style.display = 'none';
}

// Tutup saat klik di luar
document.addEventListener('click', function(e) {
  var wP = document.getElementById('trench-wrap-periode');
  var wC = document.getElementById('trench-wrap-channel');
  if (wP && !wP.contains(e.target)) { var d=document.getElementById('trench-dd-periode'); if(d) d.style.display='none'; }
  if (wC && !wC.contains(e.target)) { var d=document.getElementById('trench-dd-channel'); if(d) d.style.display='none'; }
});

function trenchReset() {
  _trenchPeriod   = 30;
  _trenchChannels = [];
  _dashPeriod     = 30;
  _trenchJPData   = []; // akan di-refetch saat apply
  trenchCloseAll();
  trenchResetPeriode();
  trenchResetChannel();
  _trenchRenderChart();
  trenchUpdateBadge();
}

async function trenchApply() {
  trenchCloseAll();
  _dashPeriod = _trenchPeriod;

  var filter = '&order=tanggal.desc';
  var _R = _tpRange(_trenchPeriod);
  if (_R) {
    // mode baru: batas bawah gte + batas atas lt (hari berikutnya) — aman utk kolom bertipe date maupun timestamp
    filter = '&tanggal=gte.' + _R.qStart + '&tanggal=lt.' + _tpAddDays(_R.qEnd, 1) + '&order=tanggal.desc';
  } else if (_trenchPeriod === 1) {
    filter = '&tanggal=gte.' + _localDateStr() + '&order=tanggal.desc';
  } else if (_trenchPeriod === 'kemarin') {
    var y = new Date(); y.setDate(y.getDate()-1);
    var yStr = _localDateStr(y);
    filter = '&tanggal=gte.' + yStr + '&tanggal=lte.' + yStr + '&order=tanggal.desc';
  } else if (_trenchPeriod === 'bulan') {
    var bulanStr = _localDateStr(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
    filter = '&tanggal=gte.' + bulanStr + '&order=tanggal.desc';
  } else if (typeof _trenchPeriod === 'number') {
    filter = '&tanggal=gte.' + _localDateOffset(_trenchPeriod) + '&order=tanggal.desc';
  }

  try {
    _trenchJPData = (await dbGet('jurnal_penjualan', filter)) || [];
  } catch(e) {
    _trenchJPData = _dashJPData;
  }

  _trenchRenderChart();
  trenchUpdateBadge();
}

// Reset filter — handled by trenchReset() above

// Render chart dengan data yang sudah difilter (lokal, tidak sentuh _dashJPData asli)
function _trenchRenderChart() {
  var source = (_trenchJPData && _trenchJPData.length > 0) ? _trenchJPData : _dashJPData;
  var filtered = source;
  if (_trenchChannels.length > 0) {
    filtered = source.filter(function(r) {
      return _trenchChannels.includes(String(r.channel_id));
    });
  }
  _renderChartPenjualan(filtered);
}

// Update badge & active chips di header
function trenchUpdateBadge() {
  var waktuMap = { 1:'Hari Ini', kemarin:'Kemarin', 7:'7 Hari', 14:'14 Hari', 30:'30 Hari', bulan:'Bulan Ini' };

  var parts = [];
  if (_trenchPeriod !== 30) parts.push(_trenchLabel(_trenchPeriod));
  if (_trenchChannels.length > 0) parts.push(_trenchChannels.length + ' channel');

  // Chip badge di header (mis. pill merah "Kemarin") DICABUT 4 Sep 2026 —
  // infonya udah keliatan di label tombol Periode/Channel sendiri, chip ini
  // cuma duplikat yang bikin tombol-tombol di sebelahnya geser posisi tiap
  // filter berubah. #trench-active-chips dibiarin kosong terus.
  var chipsEl = document.getElementById('trench-active-chips');
  if (chipsEl) chipsEl.innerHTML = '';

  // Update badge channel di menu
  var bdgCh = document.getElementById('trench-badge-channel');
  if (bdgCh) bdgCh.textContent = _trenchChannels.length > 0 ? '· ' + _trenchChannels.length + ' dipilih' : '';

  // Tombol Reset otomatis — muncul bila ada filter non-default aktif
  var resetBtn = document.getElementById('trench-reset-btn');
  var filterAktif = (_trenchPeriod !== 30) || (_trenchChannels.length > 0);
  if (resetBtn) resetBtn.style.display = filterAktif ? 'inline-flex' : 'none';
}

// ─── ALERTS ──────────────────────────────────────────────────
function _renderAlerts(stokData, saldo) {
  const wrap = document.getElementById('dash-alerts-wrap');
  if (!wrap) return;
  const alerts = [];
  const habis      = stokData.filter(r => r.sisa <= 0);
  const kritis     = stokData.filter(r => r.sisa > 0 && r.sisa <= 3);
  // Alert stok dipindah ke halaman Re-Stock
  if (saldo < 0)     alerts.push({ cls:'danger', icon:'ti-coin-off',       msg: 'Saldo kas negatif ' + _fmtRp(Math.abs(saldo)) + ' — cek jurnal kas!' });
  wrap.innerHTML = alerts.map(a =>
    '<div class="dash-alert-item ' + a.cls + '"><i class="ti ' + a.icon + '" style="color:var(--' + (a.cls==='danger'?'danger':'warn') + ')"></i><span>' + a.msg + '</span></div>'
  ).join('');
}

// ─── CHART HARI INI (per jam) ────────────────────────────────
function _renderChartHariIni(jpData, canvas, tooltip) {
  const todayStr = _localDateStr(); // FIX: pakai lokal WIB bukan UTC
  const labels = [], totals = [];

  // FIX: loop 0-23 saja (jam 24 tidak valid)
  for (let h = 0; h <= 23; h++) {
    const hStr = String(h).padStart(2,'0');
    labels.push(hStr + ':00');
    const jam = jpData
      .filter(r => {
        if (!r.tanggal || String(r.tanggal).slice(0,10) !== todayStr) return false;
        const wkt = String(r.waktu || '00:00');
        return wkt.slice(0,2) === hStr;
      })
      .reduce((s,r) => s + (Number(r.total)||0), 0);
    totals.push(jam);
  }

  const total   = totals.reduce((s,v)=>s+v,0);
  const emptyEl = document.getElementById('dash-chart-empty');
  const leg     = document.getElementById('dash-chart-legend');

  if (total === 0) {
    canvas.style.display = 'none';
    if (emptyEl) { emptyEl.style.display='flex'; emptyEl.textContent='Belum ada penjualan hari ini'; }
    if (leg) leg.innerHTML = '';
    return;
  }

  // FIX: tampilkan canvas DULU agar offsetWidth tidak 0 (canvas:none → retry selamanya)
  canvas.style.display = 'block';
  if (emptyEl) emptyEl.style.display = 'none';

  if (!canvas.offsetWidth || canvas.offsetWidth < 10) {
    // Guard: jangan retry kalau page sedang hidden (display:none) → cegah infinite loop & CPU panas
    if (canvas.offsetParent === null) return;
    setTimeout(() => _renderChartHariIni(jpData, canvas, tooltip), 80);
    return;
  }

  const dpr = window.devicePixelRatio || 1;
  const W   = canvas.offsetWidth;
  const H   = canvas.offsetHeight || 160;
  canvas.width  = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  const padL=44, padR=16, padT=14, padB=34;
  const cW=W-padL-padR, cH=H-padT-padB;
  const maxVal = Math.max(...totals, 1);
  const step   = cW / (totals.length - 1 || 1);
  const colLine='#3ddb6b', colFill='rgba(61,219,107,0.07)', colGrid='var(--ovl-0_06)', colLabel='#909090';

  // Grid
  ctx.clearRect(0, 0, W, H);
  for (let i = 0; i <= 4; i++) {
    const y = padT + cH - (cH * i / 4);
    ctx.strokeStyle=colGrid; ctx.lineWidth=0.7;
    ctx.beginPath(); ctx.moveTo(padL,y); ctx.lineTo(padL+cW,y); ctx.stroke();
    ctx.fillStyle=colLabel; ctx.font='10px sans-serif'; ctx.textAlign='right';
    ctx.fillText(_fmtRpShort(maxVal*i/4), padL-4, y+3);
  }

  // Area fill
  ctx.beginPath();
  totals.forEach((v,i) => { const x=padL+i*step, y=padT+cH-(v/maxVal)*cH; i===0?ctx.moveTo(x,padT+cH):ctx.lineTo(x,y); });
  ctx.lineTo(padL+(totals.length-1)*step, padT+cH);
  ctx.closePath(); ctx.fillStyle=colFill; ctx.fill();

  // Line
  ctx.beginPath(); ctx.strokeStyle=colLine; ctx.lineWidth=1.5; ctx.lineJoin='round';
  totals.forEach((v,i) => { const x=padL+i*step, y=padT+cH-(v/maxVal)*cH; i===0?ctx.moveTo(x,y):ctx.lineTo(x,y); });
  ctx.stroke();

  // X labels — tampilkan setiap 3 jam agar muat (00,03,06,09,12,15,18,21)
  labels.forEach((lbl,i) => {
    if (i % 3 !== 0) return;
    const x = padL + i * step;
    ctx.fillStyle=colLabel; ctx.font='10px sans-serif'; ctx.textAlign='center';
    ctx.fillText(lbl, x, padT+cH+14);
  });

  // Legend
  if (leg) {
    const colLegend = '#2a6e3a';
    leg.innerHTML =
      '<span style="display:flex;align-items:center;gap:4px"><span style="width:14px;height:3px;background:'+colLegend+';display:inline-block;border-radius:2px"></span>Hari Ini: '+_fmtRp(total)+'</span>';
  }
}


// ─── CHART KEMARIN (per jam) ─────────────────────────────────
function _renderChartKemarin(jpData, canvas, tooltip) {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yStr = _localDateStr(yesterday);
  const labels = [], totals = [];

  for (let h = 0; h <= 23; h++) {
    const hStr = String(h).padStart(2,'0');
    labels.push(hStr + ':00');
    const jam = jpData
      .filter(r => {
        if (!r.tanggal || String(r.tanggal).slice(0,10) !== yStr) return false;
        const wkt = String(r.waktu || '00:00');
        return wkt.slice(0,2) === hStr;
      })
      .reduce((s,r) => s + (Number(r.total)||0), 0);
    totals.push(jam);
  }

  const total   = totals.reduce((s,v)=>s+v,0);
  const emptyEl = document.getElementById('dash-chart-empty');
  const leg     = document.getElementById('dash-chart-legend');

  if (total === 0) {
    canvas.style.display = 'none';
    if (emptyEl) { emptyEl.style.display='flex'; emptyEl.textContent='Belum ada penjualan kemarin'; }
    if (leg) leg.innerHTML = '';
    return;
  }

  // FIX: tampilkan canvas DULU agar offsetWidth tidak 0
  canvas.style.display = 'block';
  if (emptyEl) emptyEl.style.display = 'none';

  if (!canvas.offsetWidth || canvas.offsetWidth < 10) {
    if (canvas.offsetParent === null) return;
    setTimeout(() => _renderChartKemarin(jpData, canvas, tooltip), 80);
    return;
  }

  const dpr = window.devicePixelRatio || 1;
  const W   = canvas.offsetWidth;
  const H   = canvas.offsetHeight || 160;
  canvas.width  = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  const padL=44, padR=16, padT=14, padB=34;
  const cW=W-padL-padR, cH=H-padT-padB;
  const maxVal = Math.max(...totals, 1);
  const step   = cW / (totals.length - 1 || 1);
  const colLine='#3ddb6b', colFill='rgba(61,219,107,0.07)', colGrid='var(--ovl-0_06)', colLabel='#909090';

  ctx.clearRect(0, 0, W, H);
  for (let i = 0; i <= 4; i++) {
    const y = padT + cH - (cH * i / 4);
    ctx.strokeStyle=colGrid; ctx.lineWidth=0.7;
    ctx.beginPath(); ctx.moveTo(padL,y); ctx.lineTo(padL+cW,y); ctx.stroke();
    ctx.fillStyle=colLabel; ctx.font='10px sans-serif'; ctx.textAlign='right';
    ctx.fillText(_fmtRpShort(maxVal*i/4), padL-4, y+3);
  }

  ctx.beginPath();
  totals.forEach((v,i) => { const x=padL+i*step, y=padT+cH-(v/maxVal)*cH; i===0?ctx.moveTo(x,padT+cH):ctx.lineTo(x,y); });
  ctx.lineTo(padL+(totals.length-1)*step, padT+cH);
  ctx.closePath(); ctx.fillStyle=colFill; ctx.fill();

  ctx.beginPath(); ctx.strokeStyle=colLine; ctx.lineWidth=1.5; ctx.lineJoin='round';
  totals.forEach((v,i) => { const x=padL+i*step, y=padT+cH-(v/maxVal)*cH; i===0?ctx.moveTo(x,y):ctx.lineTo(x,y); });
  ctx.stroke();

  labels.forEach((lbl,i) => {
    if (i % 3 !== 0) return;
    const x = padL + i * step;
    ctx.fillStyle=colLabel; ctx.font='10px sans-serif'; ctx.textAlign='center';
    ctx.fillText(lbl, x, padT+cH+14);
  });

  if (leg) {
    const d = yesterday;
    const tgl = String(d.getDate()).padStart(2,'0') + '/' + String(d.getMonth()+1).padStart(2,'0');
    leg.innerHTML = '<span style="display:flex;align-items:center;gap:4px"><span style="width:14px;height:3px;background:#2a6e3a;display:inline-block;border-radius:2px"></span>Kemarin (' + tgl + '): ' + _fmtRp(total) + '</span>';
  }
}
// ─── CHART PENJUALAN + TOOLTIP HOVER ─────────────────────────
function _renderChartPenjualan(jpData) {
  const canvas  = document.getElementById('dash-chart-penjualan');
  const tooltip = document.getElementById('dash-chart-tooltip');
  if (!canvas) return;

  // 11 Okt 2026: mode baru dari picker gaya Shopee (minggu / hari tertentu / bulan / tahun / rentang)
  if (_tpIsNew(_dashPeriod) && _tpRenderChart(jpData, canvas, tooltip)) return;

  // Mode Hari Ini: tampil per jam 00-23
  if (_dashPeriod === 1) {
    _renderChartHariIni(jpData, canvas, tooltip);
    return;
  }

  // Mode Kemarin: tampil per jam 00-23, date = kemarin
  if (_dashPeriod === 'kemarin') {
    _renderChartKemarin(jpData, canvas, tooltip);
    return;
  }

  // Hitung jumlah hari yang akan ditampilkan
  let periodDays;
  if (_dashPeriod === 'bulan') {
    // Bulan ini: dari tanggal 1 sampai hari ini
    const today0 = new Date();
    periodDays = today0.getDate(); // hari ke-N bulan ini
  } else if (typeof _dashPeriod === 'number') {
    periodDays = _dashPeriod;
  } else {
    periodDays = 30; // fallback aman
  }

  const today = new Date();
  const labels = [], totals = [], dates = [];
  for (let i = periodDays - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = _localDateStr(d); // FIX: pakai lokal WIB bukan UTC
    dates.push(key);
    labels.push(String(d.getDate()).padStart(2,'0') + '/' + String(d.getMonth()+1).padStart(2,'0'));
    const dayTotal = jpData
      .filter(r => r.tanggal && String(r.tanggal).slice(0,10) === key)
      .reduce((s,r) => s + (Number(r.total)||0), 0);
    totals.push(dayTotal);
  }

  const maxVal  = Math.max(...totals, 1);
  const hasData = totals.some(v => v > 0);
  const emptyEl = document.getElementById('dash-chart-empty');

  if (!hasData) {
    canvas.style.display = 'none';
    if (emptyEl) {
      const lbl = _trenchLabel(_dashPeriod);
      emptyEl.textContent = 'Belum ada data penjualan (' + lbl + ')';
      emptyEl.style.display = 'flex';
    }
    return;
  }

  // FIX: tampilkan canvas DULU agar offsetWidth tidak 0 (canvas:none → retry selamanya)
  canvas.style.display = 'block';
  if (emptyEl) emptyEl.style.display = 'none';

  if (!canvas.offsetWidth || canvas.offsetWidth < 10) {
    if (canvas.offsetParent === null) return;
    setTimeout(() => _renderChartPenjualan(jpData), 80);
    return;
  }

  const dpr = window.devicePixelRatio || 1;
  const W   = canvas.offsetWidth;
  const H   = canvas.offsetHeight || 160;
  canvas.width  = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  const padL=44, padR=36, padT=14, padB=34;
  const cW=W-padL-padR, cH=H-padT-padB;
  const colLine='#3ddb6b', colFill='rgba(61,219,107,0.07)', colGrid='var(--ovl-0_06)', colLabel='#909090';

  for (let i=0; i<=4; i++) {
    const y = padT + cH - cH*i/4;
    ctx.strokeStyle=colGrid; ctx.lineWidth=0.7;
    ctx.beginPath(); ctx.moveTo(padL,y); ctx.lineTo(padL+cW,y); ctx.stroke();
    ctx.fillStyle=colLabel; ctx.font='10px sans-serif'; ctx.textAlign='right';
    ctx.fillText(_fmtRpShort(maxVal*i/4), padL-4, y+3);
  }

  const step = cW / Math.max(labels.length-1, 1);

  ctx.beginPath();
  ctx.moveTo(padL, padT+cH);
  totals.forEach((v,i) => { const x=padL+i*step, y=padT+cH-(v/maxVal)*cH; i===0?ctx.lineTo(x,y):ctx.lineTo(x,y); });
  ctx.lineTo(padL+(totals.length-1)*step, padT+cH);
  ctx.closePath(); ctx.fillStyle=colFill; ctx.fill();

  ctx.beginPath(); ctx.strokeStyle=colLine; ctx.lineWidth=1.5; ctx.lineJoin='round';
  totals.forEach((v,i) => { const x=padL+i*step, y=padT+cH-(v/maxVal)*cH; i===0?ctx.moveTo(x,y):ctx.lineTo(x,y); });
  ctx.stroke();

  // Simpan koordinat titik untuk tooltip
  _dashChartPoints = [];
  const skip = Math.ceil(labels.length/7);
  totals.forEach((v,i) => {
    const x=padL+i*step, y=padT+cH-(v/maxVal)*cH;
    _dashChartPoints.push({ x, y, label: labels[i], date: dates[i], val: v });
    ctx.beginPath(); ctx.arc(x,y,2,0,Math.PI*2);
    ctx.fillStyle=v>0?colLine:colGrid; ctx.fill();
    if (i%skip===0 || i===labels.length-1) {
      ctx.fillStyle=colLabel; ctx.font='10px sans-serif'; ctx.textAlign='center';
      ctx.fillText(labels[i], x, H-padB+14);
    }
    if (i===totals.length-1 && v>0) {
      ctx.fillStyle='#2a6e3a'; ctx.font='bold 10px sans-serif';
      // Kalau titik terakhir dekat tepi kanan, geser label ke dalam
      const labelW = ctx.measureText(_fmtRpShort(v)).width;
      if (x + labelW/2 > W - padR) {
        ctx.textAlign='right';
        ctx.fillText(_fmtRpShort(v), Math.min(x, W-padR-2), y-9);
      } else {
        ctx.textAlign='center';
        ctx.fillText(_fmtRpShort(v), x, y-9);
      }
    }
  });

  // Tooltip hover
  if (tooltip) {
    canvas.onmousemove = function(e) {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      let closest = null, minDist = 30;
      _dashChartPoints.forEach(pt => {
        const dist = Math.abs(mx - pt.x);
        if (dist < minDist) { minDist = dist; closest = pt; }
      });
      if (closest) {
        const txn = jpData.filter(r => r.tanggal && String(r.tanggal).slice(0,10) === closest.date);
        const qty = txn.reduce((s,r)=>s+(Number(r.qty)||0),0);
        tooltip.innerHTML = '<b>' + closest.label + '</b>  ' + _fmtRp(closest.val) + '  ·  ' + qty + ' pcs  ·  ' + txn.length + ' trx';
        const tooltipX = Math.min(closest.x + 10, W - 170);
        const tooltipY = Math.max(closest.y - 36, 0);
        tooltip.style.left  = tooltipX + 'px';
        tooltip.style.top   = tooltipY + 'px';
        tooltip.style.display = 'block';
      } else {
        tooltip.style.display = 'none';
      }
    };
    canvas.onmouseleave = function() { tooltip.style.display = 'none'; };
  }

  const leg = document.getElementById('dash-chart-legend');
  if (leg) {
    const total = totals.reduce((a,b)=>a+b,0);
    const half  = Math.floor(totals.length/2);
    const prev  = totals.slice(0,half).reduce((a,b)=>a+b,0);
    const curr  = totals.slice(half).reduce((a,b)=>a+b,0);
    const delta = prev>0 ? ((curr-prev)/prev*100).toFixed(0) : null;
    const dStr  = delta!==null ? (delta>=0?'▲ +':'▼ ') + delta + '% vs paruh pertama' : '';
    const dCol  = delta>=0?'var(--ok)':'var(--danger)';
    const _pl=_trenchLabel(_dashPeriod);
    leg.innerHTML =
      '<span style="display:flex;align-items:center;gap:4px"><span style="width:14px;height:3px;background:'+colLine+';display:inline-block;border-radius:2px"></span>'+_pl+': '+_fmtRp(total)+'</span>' +
      (dStr ? '<span style="color:'+dCol+';font-weight:700">'+dStr+'</span>' : '');
  }
}

// ─── TOP SKU ─────────────────────────────────────────────────
function _renderTopSku(jpData) {
  const el = document.getElementById('dash-top-sku');
  if (!el) return;
  const map = {};
  jpData.forEach(r => {
    if (!r.sku) return;
    if (!map[r.sku]) map[r.sku] = {qty:0,omset:0};
    map[r.sku].qty   += (r.qty||0);
    map[r.sku].omset += (r.total||0);
  });
  const sorted = Object.entries(map).sort((a,b)=>b[1].omset-a[1].omset).slice(0,5);
  if (!sorted.length) { el.innerHTML='<div style="color:var(--ink3);font-style:italic;font-size:13px">Belum ada data penjualan bulan ini</div>'; return; }
  const maxO  = sorted[0][1].omset;
  const medals = ['🥇','🥈','🥉','4️⃣','5️⃣'];
  el.innerHTML = sorted.map(([sku,d],i) => {
    const pct = maxO>0 ? (d.omset/maxO*100).toFixed(0) : 0;
    return '<div class="dash-top-sku-row">' +
      '<span class="dash-rank">'+medals[i]+'</span>' +
      '<div style="flex:1">' +
        '<div style="font-size:13px;font-weight:700;color:var(--ink);margin-bottom:2px">'+sku+'</div>' +
        '<div style="display:flex;align-items:center;gap:6px">' +
          '<div style="flex:1;background:var(--cream4);height:6px;border-radius:3px;border:1px solid var(--ink4);overflow:hidden"><div style="width:'+pct+'%;height:100%;background:var(--ok);border-radius:3px"></div></div>' +
          '<span style="font-size:11px;color:var(--ink3);white-space:nowrap">'+d.qty+' pcs</span>' +
        '</div>' +
      '</div>' +
      '<span style="font-size:12px;color:var(--ink3);white-space:nowrap;margin-left:6px">'+_fmtRp(d.omset)+'</span>' +
    '</div>';
  }).join('');
}

// _dashNormSku (7 Sep 2026): normalisasi spasi/underscore jadi setara,
// dipakai sebagai FALLBACK match kalau exact-uppercase-match gagal — pola
// sama kayak _norm() di _jpResolveSku (jurnal-penjualan.js). Defense-in-depth
// buat kasus "Lainnya" yang murni gara-gara beda format spasi/underscore
// (bukan produk yang bener2 gak ketemu). Root cause utama (rename SKU gak
// cascade) udah difix di simpanProduk(); ini jaring pengaman tambahan.
function _dashNormSku(s) {
  return (s || '').toUpperCase().replace(/[\s_]+/g, '_').replace(/__+/g, '_');
}

// ─── PERIODE PERFORMA SUPPLIER (16 Des 2026) ─────────────────
// Minggu = Minggu–Sabtu (sama dengan Gadag). LD30H = 30 hari terakhir (sama dengan chart Tren). Periode kosong → tabel "—", tanpa fallback ke semua data.
var _BOSS_PERIODE = [
  { k: 'minggu_ini',  label: 'Minggu Ini' },
  { k: 'minggu_lalu', label: 'Minggu Lalu' },
  { k: 'bulan_ini',   label: 'Bulan Ini' },
  { k: 'ld30',        label: 'LD30H' }
];
var _BOSS_BLN = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];

function _bossRentang(k) {
  var now = new Date(), y = now.getFullYear(), m = now.getMonth(), d = now.getDate(), dow = now.getDay();
  var L = function(dt) { return _localDateStr(dt); };
  if (k.indexOf('bulan:') === 0) {
    var q = k.slice(6).split('-'), by = +q[0], bm = +q[1] - 1;
    return { a: L(new Date(by, bm, 1)), b: L(new Date(by, bm + 1, 0)) };
  }
  if (k === 'minggu_ini')  return { a: L(new Date(y, m, d - dow)),      b: L(new Date(y, m, d - dow + 6)) };
  if (k === 'minggu_lalu') return { a: L(new Date(y, m, d - dow - 7)),  b: L(new Date(y, m, d - dow - 1)) };
  if (k === 'bulan_ini')   return { a: L(new Date(y, m, 1)),            b: L(new Date(y, m + 1, 0)) };
  return { a: _localDateOffset(30), b: L(now) };   // ld30
}

function _bossLabel(k) {
  if (k.indexOf('bulan:') === 0) { var q = k.slice(6).split('-'); return _BOSS_BLN[+q[1] - 1] + ' ' + q[0]; }
  return _BOSS_PERIODE.filter(function(o) { return o.k === k; })[0].label;
}

// Baris penjualan satu rentang: dalam 30 hari terakhir ambil dari _dashJPData, selebihnya fetch (di-cache).
async function _bossRowsRange(a, b) {
  var inRange = function(r) { var t = String(r.tanggal || '').slice(0, 10); return t >= a && t <= b; };
  if (a >= _localDateOffset(30)) return _dashJPData.filter(inRange);
  var key = a + '|' + b;
  if (!_bossRangeCache[key]) {
    try { _bossRangeCache[key] = await dbGet('jurnal_penjualan', '&tanggal=gte.' + a + '&tanggal=lt.' + _tpAddDays(b, 1) + '&order=tanggal.desc'); }
    catch (err) { console.warn('[dashboard] penjualan periode:', err); return null; }
  }
  return _bossRangeCache[key];
}

// Rentang pembanding untuk tren: periode yang sedang berjalan dibandingkan dengan periode sebelumnya di jumlah hari yang sama.
function _bossRentangPrev(k, R) {
  var today = _localDateStr(new Date());
  var bEf = R.b < today ? R.b : today;
  var n = Math.round((new Date(bEf + 'T00:00:00') - new Date(R.a + 'T00:00:00')) / 86400000) + 1;
  if (n < 1) return null;   // periode di masa depan: tidak ada pembanding
  var a2, maxB;
  if (k === 'bulan_ini' || k.indexOf('bulan:') === 0) {
    var d = new Date(R.a + 'T00:00:00');
    a2 = _localDateStr(new Date(d.getFullYear(), d.getMonth() - 1, 1));
    maxB = _localDateStr(new Date(d.getFullYear(), d.getMonth(), 0));
  } else {
    var sh = k === 'ld30' ? n : 7;
    a2 = _tpAddDays(R.a, -sh);
    maxB = _tpAddDays(R.a, -1);
  }
  var b2 = _tpAddDays(a2, n - 1);
  if (b2 > maxB) b2 = maxB;
  return { a: a2, b: b2, n: n, bEf: bEf };
}

async function bossRender() {
  var seq = ++_bossRenderSeq;
  var lbl = document.getElementById('boss-lbl-periode');
  if (lbl) lbl.textContent = _bossLabel(_bossPeriode);
  var R = _bossRentang(_bossPeriode), P = _bossRentangPrev(_bossPeriode, R);
  var hasil = await Promise.all([_bossRowsRange(R.a, R.b), P ? _bossRowsRange(P.a, P.b) : null]);
  if (seq !== _bossRenderSeq) return;
  _renderBoss(hasil[0] || [], _dashStokData, _bossSupNama, P ? { rows: hasil[1], a: P.a, b: P.b } : null);
}

// Pemilih periode = bottom-sheet ala komen Instagram (salinan pola rs-sheet di restock.js, id/class sendiri: bs-*). Dibuat lewat JS & ditempel ke <body>
// (position:fixed → tidak terpotong kartu/slide). Daftar periode; "Per Bulan" membuka daftar 12 bulan terakhir di sheet yang sama (tinggi tetap).
function _bossEnsureSheet() {
  if (document.getElementById('bs-sheet')) return;
  const st = document.createElement('style');
  st.id = 'bs-sheet-style';
  st.textContent = `
    #bs-overlay { display:none; position:fixed; inset:0; z-index:9300; touch-action:none; background:rgba(0,0,0,.55); backdrop-filter:blur(2px); -webkit-backdrop-filter:blur(2px); }
    #bs-overlay.open { display:block; }
    #bs-sheet { position:fixed; left:0; right:0; bottom:0; margin:0 auto; max-width:480px; z-index:9301; background:var(--cream2); border-radius:20px 20px 0 0;
      transform:translateY(100%); transition:transform .28s cubic-bezier(.4,0,.2,1); padding-bottom:env(safe-area-inset-bottom,16px);
      height:min(62vh,520px); display:none; flex-direction:column; overflow:hidden; }
    #bs-sheet.open { display:flex; transform:translateY(0); }
    #bs-close { position:absolute; top:10px; right:10px; width:32px; height:32px; border:none; background:var(--ovl-0_06); border-radius:50%;
      display:flex; align-items:center; justify-content:center; cursor:pointer; color:var(--ink3); font-size:16px; z-index:2; padding:0; }
    #bs-back { position:absolute; top:10px; left:10px; width:32px; height:32px; border:none; background:var(--ovl-0_06); border-radius:50%;
      display:none; align-items:center; justify-content:center; cursor:pointer; color:var(--ink3); font-size:16px; z-index:2; padding:0; }
    .bs-handle { width:40px; height:4px; background:var(--ovl-0_18); border-radius:2px; margin:12px auto 4px; flex:none; }
    .bs-title { text-align:center; font-size:16px; font-weight:700; color:var(--ink); padding:8px 52px 10px; flex:none; border-bottom:1px solid var(--ovl-0_06); }
    #bs-list { flex:1 1 0; min-height:0; overflow-y:auto; -webkit-overflow-scrolling:touch; overscroll-behavior:contain; padding:4px 12px 12px; }
    .bs-row { display:flex; align-items:center; justify-content:space-between; padding:15px 6px; border-bottom:1px solid var(--ovl-0_04); font-size:15px; cursor:pointer; touch-action:manipulation; -webkit-tap-highlight-color:transparent; color:var(--ink); }
    .bs-row:active { background:var(--ovl-0_08); }
    .bs-row.aktif { font-weight:700; }
    .bs-row.aktif i { color:var(--dash-blue); }
    .bs-row .bs-sub { color:var(--ink3); font-size:13px; font-weight:400; }
    .bs-year { display:flex; align-items:center; justify-content:space-between; padding:14px 6px 10px; font-size:16px; font-weight:700; color:var(--ink); }
    .bs-year button { width:36px; height:36px; border:none; background:var(--ovl-0_06); border-radius:50%; color:var(--ink3); font-size:16px; cursor:pointer; padding:0; display:flex; align-items:center; justify-content:center; }
    .bs-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; padding:4px 2px; }
    .bs-bln { padding:16px 0; text-align:center; font-size:15px; border-radius:10px; background:var(--ovl-0_06); color:var(--ink); cursor:pointer; touch-action:manipulation; -webkit-tap-highlight-color:transparent; border:2px solid transparent; }
    .bs-bln:active { background:var(--ovl-0_08); }
    .bs-bln.depan { color:var(--ink4); }
    .bs-bln.ini { border-color:var(--ovl-0_18); }
    .bs-bln.aktif { background:var(--dash-blue); color:#fff; font-weight:700; border-color:var(--dash-blue); }
  `;
  document.head.appendChild(st);
  const ov = document.createElement('div');
  ov.id = 'bs-overlay';
  ov.onclick = bossSheetClose;
  const sh = document.createElement('div');
  sh.id = 'bs-sheet';
  sh.innerHTML = '<button type="button" id="bs-back" aria-label="Kembali"><i class="ti ti-chevron-left"></i></button>' +
    '<button type="button" id="bs-close" aria-label="Tutup"><i class="ti ti-x"></i></button>' +
    '<div class="bs-handle"></div><div class="bs-title" id="bs-title"></div><div id="bs-list"></div>';
  document.body.appendChild(ov);
  document.body.appendChild(sh);
  document.getElementById('bs-close').onclick = bossSheetClose;
  document.getElementById('bs-back').onclick = function() { _bossSheetIsi('list'); };
  document.addEventListener('keydown', function(e) { if (e.key === 'Escape') bossSheetClose(); });
}

function _bsGantiTahun(d) { _bsYear += d; _bossSheetIsi('bulan'); }

function _bossSheetIsi(lihat) {
  const list = document.getElementById('bs-list');
  document.getElementById('bs-back').style.display = lihat === 'bulan' ? 'flex' : 'none';
  document.getElementById('bs-title').textContent = lihat === 'bulan' ? 'Pilih Bulan' : 'Periode Performa Supplier';
  const baris = (teks, aktif, aksi, sub) => '<div class="bs-row' + (aktif ? ' aktif' : '') + '" onclick="' + aksi + '"><span>' + teks + '</span>' +
    (aktif ? '<i class="ti ti-check"></i>' : (sub ? '<span class="bs-sub">' + sub + '</span>' : '')) + '</div>';
  let h = '';
  if (lihat === 'bulan') {
    const now = new Date(), sk = now.getFullYear() * 12 + now.getMonth();
    h += '<div class="bs-year"><button type="button" aria-label="Tahun sebelumnya" onclick="_bsGantiTahun(-1)"><i class="ti ti-chevrons-left"></i></button><span>' + _bsYear +
      '</span><button type="button" aria-label="Tahun berikutnya" onclick="_bsGantiTahun(1)"><i class="ti ti-chevrons-right"></i></button></div><div class="bs-grid">';
    for (let m = 0; m < 12; m++) {
      const ym = _bsYear + '-' + String(m + 1).padStart(2, '0'), idx = _bsYear * 12 + m;
      h += '<div class="bs-bln' + (_bossPeriode === 'bulan:' + ym ? ' aktif' : '') + (idx === sk ? ' ini' : '') + (idx > sk ? ' depan' : '') +
        '" onclick="bossPilihPeriode(\'bulan:' + ym + '\')">' + _BOSS_BLN[m] + '</div>';
    }
    h += '</div>';
  } else {
    _BOSS_PERIODE.forEach(o => { h += baris(o.label, o.k === _bossPeriode, "bossPilihPeriode('" + o.k + "')"); });
    const pb = _bossPeriode.indexOf('bulan:') === 0;
    h += '<div class="bs-row' + (pb ? ' aktif' : '') + '" onclick="_bossSheetIsi(\'bulan\')"><span>Per Bulan</span><span class="bs-sub">' + (pb ? _bossLabel(_bossPeriode) + ' ' : '') + '<i class="ti ti-chevron-right"></i></span></div>';
  }
  list.innerHTML = h;
  list.scrollTop = 0;
}

function bossSheetOpen() {
  _bossEnsureSheet();
  _bsYear = _bossPeriode.indexOf('bulan:') === 0 ? +_bossPeriode.slice(6, 10) : new Date().getFullYear();
  _bossSheetIsi('list');
  document.getElementById('bs-overlay').classList.add('open');
  document.getElementById('bs-sheet').classList.add('open');
}
function bossSheetClose() {
  const ov = document.getElementById('bs-overlay'), sh = document.getElementById('bs-sheet');
  if (ov) ov.classList.remove('open');
  if (sh) sh.classList.remove('open');
}

function bossPilihPeriode(k) {
  bossSheetClose();
  _bossPeriode = k;
  bossRender();
}

function _bossTglPendek(ds) { return +ds.slice(8, 10) + ' ' + _BOSS_BLN[+ds.slice(5, 7) - 1]; }

// Tren omset vs periode pembanding: ▲ naik / ▼ turun (%), ★ baru bila periode sebelumnya kosong. before === null → tren tidak ditampilkan.
function _bossTren(now, before) {
  if (before === null) return '';
  const w = (c, t) => '<span class="bs-trend" style="color:' + c + '">' + t + '</span>';
  if (before <= 0) return now > 0 ? w('var(--ink3)', '★ baru') : '';
  const p = Math.round((now - before) / before * 100);
  if (p === 0) return w('var(--ink3)', '▬ 0%');
  return p > 0 ? w('var(--ok)', '▲ ' + p + '%') : w('var(--danger)', '▼ ' + Math.abs(p) + '%');
}

// ─── BOSS CHART ──────────────────────────────────────────────
// 17 Nov 2026: penjualan bertanda kirim_dropship + kirim_supplier_id (dikirim lewat supplier CADANGAN, bukan supplier utama SKU) dihitung ke
// supplier tujuan itu; selain itu tetap ke supplier utama SKU (stok.boss). supNamaById = id hutang_supplier → nama.
function _renderBoss(jpData, stokData, supNamaById, prev) {
  supNamaById = supNamaById || {};
  const skuBossMap = {}, skuBossMapNorm = {};
  stokData.forEach(r => {
    if (r.sku_variasi && r.boss) {
      skuBossMap[(r.sku_variasi||'').toUpperCase()] = r.boss;
      skuBossMapNorm[_dashNormSku(r.sku_variasi)] = r.boss;
    }
  });
  const agg = rows => {
    const m = {};
    rows.forEach(r => {
      const skuU = (r.sku||'').toUpperCase();
      const viaNama = (r.kirim_dropship === true && r.kirim_supplier_id) ? (supNamaById[r.kirim_supplier_id] || '') : '';
      const boss = viaNama || skuBossMap[skuU] || skuBossMapNorm[_dashNormSku(skuU)] || 'Lainnya';
      if (!m[boss]) m[boss] = {qty:0,omset:0};
      m[boss].qty   += (r.qty||0);
      m[boss].omset += (Number(r.total)||0);
    });
    return m;
  };
  const bossMap = agg(jpData);
  const prevMap = prev && prev.rows ? agg(prev.rows) : null;
  const sorted     = Object.entries(bossMap).sort((a,b)=>b[1].omset-a[1].omset);
  const totalOmset = sorted.reduce((s,[,d])=>s+d.omset, 0);
  const colors     = ['#2a6e3a','#2266cc','#c8a000','#b03020','#6b3fa0','#1a8a7a'];

  const tbody = document.getElementById('dash-boss-tbody');
  if (tbody) {
    const EMPTY_ROW_BOSS = '<tr><td colspan="4" style="color:var(--ink4);text-align:center">—</td></tr>';
    if (!sorted.length) {
      const rows = Array(5).fill(EMPTY_ROW_BOSS);
      tbody.innerHTML = rows.join('');
    } else {
      const rows = sorted.slice(0, 5).map(([boss,d],i) => {
        const pct = totalOmset>0?(d.omset/totalOmset*100).toFixed(0):0;
        return '<tr>' +
          '<td><b>'+boss+'</b></td>' +
          '<td>'+d.qty+'</td>' +
          '<td><b style="color:var(--ok)">'+_fmtRp(d.omset)+'</b></td>' +
          '<td><div class="bs-share" style="display:flex;align-items:center;gap:4px">'+
            '<div style="width:40px;background:var(--cream4);height:5px;border-radius:2px;overflow:hidden;border:1px solid var(--ink4)">'+
              '<div style="width:'+pct+'%;height:100%;background:'+colors[i%colors.length]+'"></div>'+
            '</div>'+
            '<span style="font-size:11px;color:var(--ink3)">'+pct+'%</span>'+
          '</div>'+_bossTren(d.omset, prevMap ? (prevMap[boss] ? prevMap[boss].omset : 0) : null)+'</td>' +
        '</tr>';
      });
      while (rows.length < 5) rows.push(EMPTY_ROW_BOSS);
      tbody.innerHTML = rows.join('');
    }
  }

  const note = document.getElementById('dash-boss-note');
  if (note) note.textContent = (prevMap && sorted.length) ? 'Tren omset vs ' + _bossTglPendek(prev.a) + (prev.b !== prev.a ? ' – ' + _bossTglPendek(prev.b) : '') : '';

  const canvas = document.getElementById('dash-chart-boss');
  if (canvas && (!sorted.length || totalOmset===0)) {
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
    const lg = document.getElementById('dash-boss-legend'); if (lg) lg.innerHTML = '';
  }
  if (!canvas || !sorted.length || totalOmset===0) return;
  const dpr = window.devicePixelRatio||1;
  const wrap = canvas.parentElement;
  const W = wrap ? (wrap.offsetWidth  || 260) : 260;
  const H = wrap ? (wrap.offsetHeight || 200) : 200;
  canvas.width  = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width  = W + 'px';
  canvas.style.height = H + 'px';
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  const cx = W/2, cy = H/2;
  const r  = Math.min(cx, cy) - 6;
  const inner = r * 0.64;
  let angle = -Math.PI/2;
  sorted.forEach(([,d],i) => {
    const slice = (d.omset/totalOmset)*Math.PI*2;
    if (slice<=0) return;
    ctx.beginPath(); ctx.moveTo(cx,cy);
    ctx.arc(cx,cy,r,angle,angle+slice);
    ctx.closePath();
    ctx.fillStyle=colors[i%colors.length]; ctx.fill();
    ctx.strokeStyle='#fff'; ctx.lineWidth=2; ctx.stroke();
    angle += slice;
  });
  ctx.beginPath(); ctx.arc(cx,cy,inner,0,Math.PI*2);
  ctx.fillStyle='#fff'; ctx.fill();
  const _fs = Math.max(11, Math.round(inner*0.34));
  ctx.fillStyle='#1c1a14'; ctx.font='bold '+_fs+'px sans-serif';
  ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText(_fmtRpShort(totalOmset),cx,cy-_fs*0.35);
  ctx.font=Math.max(9,_fs-3)+'px sans-serif'; ctx.fillStyle='#8a8580';
  ctx.fillText('total omset',cx,cy+_fs*0.75);

  const legendEl = document.getElementById('dash-boss-legend');
  if (legendEl) {
    legendEl.innerHTML = sorted.map(([boss,d],i) => {
      const pct = totalOmset>0?(d.omset/totalOmset*100).toFixed(0):0;
      return '<div class="zd-leg-row">' +
        '<span class="zd-leg-dot" style="background:'+colors[i%colors.length]+'"></span>' +
        '<span class="zd-leg-name">'+boss+'</span>' +
        '<span class="zd-leg-pct" style="color:'+colors[i%colors.length]+'">'+pct+'%</span>' +
      '</div>';
    }).join('');
  }
}

// ─── PERFORMA CHANNEL — BARU ──────────────────────────────────
function _renderChannel(jpData) {
  const tbody  = document.getElementById('dash-channel-tbody');
  const canvas = document.getElementById('dash-chart-channel');
  if (!tbody) return;

  // Build channel map dari _dashChannelMap (sudah di-load)
  const chMap = {};
  jpData.forEach(r => {
    const ch  = _dashChannelMap[r.channel_id];
    const key = ch ? (ch.nama || ('Ch#'+r.channel_id)) : 'Tidak Diketahui';
    if (!chMap[key]) chMap[key] = {trx:0, qty:0, omset:0, kategori: ch ? (ch.kategori||'') : ''};
    chMap[key].trx++;
    chMap[key].qty   += (Number(r.qty)||0);
    chMap[key].omset += (Number(r.total)||0);
  });

  const sorted     = Object.entries(chMap).sort((a,b)=>b[1].omset-a[1].omset);
  const totalOmset = sorted.reduce((s,[,d])=>s+d.omset, 0);
  const colors     = ['#2a6e3a','#2266cc','#c8a000','#b03020','#6b3fa0','#1a8a7a','#888'];

  const EMPTY_ROW_CH = '<tr><td colspan="5" style="color:var(--ink4);text-align:center">—</td></tr>';
  if (!sorted.length) {
    const rows = Array(5).fill(EMPTY_ROW_CH);
    tbody.innerHTML = rows.join('');
    return;
  }

  const chRows = sorted.slice(0, 5).map(([chNama, d], i) => {
    const pct = totalOmset>0 ? (d.omset/totalOmset*100).toFixed(0) : 0;
    // Pass object {nama, kategori} ke chBadge agar icon akurat
    const badgeHtml = chBadge({ nama: chNama, kategori: d.kategori });
    return '<tr>' +
      '<td>'+badgeHtml+'</td>' +
      '<td style="text-align:center">'+d.trx+'</td>' +
      '<td style="text-align:center">'+d.qty+'</td>' +
      '<td><b style="color:var(--ok)">'+_fmtRp(d.omset)+'</b></td>' +
      '<td><div style="display:flex;align-items:center;gap:4px">'+
        '<div style="width:36px;background:var(--cream4);height:5px;border-radius:2px;overflow:hidden;border:1px solid var(--ink4)">'+
          '<div style="width:'+pct+'%;height:100%;background:'+colors[i%colors.length]+'"></div>'+
        '</div>'+
        '<span style="font-size:11px;color:var(--ink3)">'+pct+'%</span>'+
      '</div></td>' +
    '</tr>';
  });
  while (chRows.length < 5) chRows.push(EMPTY_ROW_CH);
  tbody.innerHTML = chRows.join('');

  // Donut chart channel — full wrapper size
  if (!canvas || totalOmset===0) return;
  const dpr = window.devicePixelRatio||1;
  const wrap = canvas.parentElement;
  const W = wrap ? (wrap.offsetWidth  || 260) : 260;
  const H = wrap ? (wrap.offsetHeight || 200) : 200;
  canvas.width  = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width  = W + 'px';
  canvas.style.height = H + 'px';
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  const cx=W/2, cy=H/2, r=Math.min(cx,cy)-6, inner=r*0.64;
  let angle=-Math.PI/2;
  sorted.forEach(([,d],i) => {
    const slice=(d.omset/totalOmset)*Math.PI*2;
    if(slice<=0) return;
    ctx.beginPath(); ctx.moveTo(cx,cy);
    ctx.arc(cx,cy,r,angle,angle+slice);
    ctx.closePath();
    ctx.fillStyle=colors[i%colors.length]; ctx.fill();
    ctx.strokeStyle='#fff'; ctx.lineWidth=2; ctx.stroke();
    angle+=slice;
  });
  ctx.beginPath(); ctx.arc(cx,cy,inner,0,Math.PI*2);
  ctx.fillStyle='#fff'; ctx.fill();
  const _fs = Math.max(11, Math.round(inner*0.34));
  ctx.fillStyle='#1c1a14'; ctx.font='bold '+_fs+'px sans-serif';
  ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText(_fmtRpShort(totalOmset),cx,cy-_fs*0.35);
  ctx.font=Math.max(9,_fs-3)+'px sans-serif'; ctx.fillStyle='#8a8580';
  ctx.fillText(sorted.length+' channel',cx,cy+_fs*0.75);

  // Legend
  const legendEl = document.getElementById('dash-channel-legend');
  if (legendEl) {
    legendEl.innerHTML = sorted.map(([ch,d],i) => {
      const pct = totalOmset>0?(d.omset/totalOmset*100).toFixed(0):0;
      return '<div class="zd-leg-row">' +
        '<span class="zd-leg-dot" style="background:'+colors[i%colors.length]+'"></span>' +
        '<span class="zd-leg-name">'+ch+'</span>' +
        '<span class="zd-leg-pct" style="color:'+colors[i%colors.length]+'">'+pct+'%</span>' +
      '</div>';
    }).join('');
  }
}

// ─── GRAFIK OMSET PER KATALOG — BARU ─────────────────────────
function _renderKatalog(jpData, stokData) {
  const canvas = document.getElementById('dash-chart-katalog');
  if (!canvas) return;

  // Map sku → katalog
  const skuKatalogMap = {}, skuKatalogMapNorm = {};
  stokData.forEach(r => {
    if (r.sku_variasi && r.katalog) {
      skuKatalogMap[(r.sku_variasi||'').toUpperCase()] = r.katalog;
      skuKatalogMapNorm[_dashNormSku(r.sku_variasi)] = r.katalog;
    }
  });

  const katMap = {};
  jpData.forEach(r => {
    const skuU = (r.sku||'').toUpperCase();
    const kat  = skuKatalogMap[skuU] || skuKatalogMapNorm[_dashNormSku(skuU)] || 'Lainnya';
    if (!katMap[kat]) katMap[kat] = {qty:0,omset:0};
    katMap[kat].qty   += (Number(r.qty)||0);
    katMap[kat].omset += (Number(r.total)||0);
  });

  const sorted = Object.entries(katMap).sort((a,b)=>b[1].omset-a[1].omset).slice(0,8);
  const emptyEl = document.getElementById('dash-katalog-empty');

  if (!sorted.length) {
    if (emptyEl) emptyEl.style.display='flex';
    return;
  }
  if (emptyEl) emptyEl.style.display='none';

  const maxO   = sorted[0][1].omset;
  const colors = ['#2a6e3a','#2266cc','#c8a000','#b03020','#6b3fa0','#1a8a7a','#888','#c84080'];

  const dpr = window.devicePixelRatio||1;
  const W   = canvas.offsetWidth || 280;
  const H   = canvas.offsetHeight || 200;
  canvas.width = W*dpr; canvas.height = H*dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr,dpr);

  const padL=4, padR=4, padT=4, padB=4;
  const rowH   = (H-padT-padB) / sorted.length;
  const trackW = W - padL - padR;
  const barH   = 7;
  const _rr = (x,y,w,h,r) => { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x,y,w,h,r); else ctx.rect(x,y,w,h); ctx.fill(); };

  sorted.forEach(([kat,d],i) => {
    const y0  = padT + i*rowH;
    const pct = maxO>0 ? d.omset/maxO : 0;
    const bw  = Math.max(pct>0 ? 4 : 0, Math.round(pct * trackW));
    const barY = y0 + rowH - barH - 4;

    // Nama katalog (kiri atas) + nilai & qty (kanan atas)
    ctx.textBaseline = 'alphabetic';
    ctx.font = '600 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1c1a14';
    ctx.fillText(kat, padL, barY - 5);
    ctx.textAlign = 'right';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText(_fmtRpShort(d.omset), padL+trackW, barY - 5);
    ctx.font = '10px sans-serif';
    ctx.fillStyle = '#8a8580';
    ctx.font = 'bold 11px sans-serif';
    const _w1 = ctx.measureText(_fmtRpShort(d.omset)).width;
    ctx.font = '10px sans-serif';
    ctx.fillText(d.qty+' pcs · ', padL+trackW-_w1, barY - 5);

    // Track + bar rounded
    ctx.fillStyle='rgba(28,26,20,0.07)';
    _rr(padL, barY, trackW, barH, barH/2);
    ctx.fillStyle=colors[i%colors.length];
    if (bw > 0) _rr(padL, barY, bw, barH, barH/2);
  });
}

// ─── DISTRIBUSI STATUS STOK — BARU ───────────────────────────
function _renderStokDist(stokData) {
  const el = document.getElementById('dash-stok-dist');
  if (!el) return;

  const aman   = stokData.filter(r => r.sisa > 8).length;
  const ati2   = stokData.filter(r => r.sisa > 3 && r.sisa <= 8).length;
  const kritis = stokData.filter(r => r.sisa > 0 && r.sisa <= 3).length;
  const habis  = stokData.filter(r => r.sisa <= 0).length;
  const total  = stokData.length;

  const pills = [
    { label:'Aman',   count: aman,   color: 'var(--ok)',     bg: 'rgba(42,110,58,0.1)' },
    { label:'Ati2',   count: ati2,   color: 'var(--warn)',   bg: 'rgba(200,160,0,0.1)' },
    { label:'Kritis', count: kritis, color: 'var(--danger)', bg: 'rgba(176,48,32,0.1)' },
    { label:'Habis',  count: habis,  color: 'var(--danger)', bg: 'rgba(176,48,32,0.18)' },
  ];

  el.innerHTML = pills.map(p =>
    '<span class="dist-pill" style="color:'+p.color+';background:'+p.bg+';border-color:'+p.color+';padding:2px 7px;font-size:10px">' +
      p.label + ' <b>' + p.count + '</b>' +
    '</span>'
  ).join('');
}

// ─── TURNOVER RATE STOK — BARU ───────────────────────────────
function _turnoverLabel(masuk, keluar) {
  if (!masuk || masuk <= 0) return '<span style="color:var(--ink4)">—</span>';
  const rate = keluar / masuk;
  if (rate >= 0.8) return '<span style="color:var(--ok);font-weight:700">🔥 Cepat</span>';
  if (rate >= 0.5) return '<span style="color:var(--warn);font-weight:700">⚡ Sedang</span>';
  if (rate >= 0.2) return '<span style="color:var(--ink3)">🐢 Lambat</span>';
  return '<span style="color:var(--ink4)">💤 Stagnan</span>';
}

// 13 Okt 2026 (HP): kotak data semua minicard Dashboard dikunci setinggi Kecepatan Kas (200px) & isi yang lebih panjang di-scroll DI DALAM kotak.
// Sebelumnya hanya Kecepatan Kas yang terkunci; kartu Beban Operasional (daftar akun + grup) memanjang tanpa batas dan menarik tinggi seluruh
// slide (Net Worth ikut melar, baris-barisnya renggang). Laptop (≥768px) tidak disentuh.
(function _dashHpBoxFix() {
  if (document.getElementById('dash-hp-box-fix')) return;
  var st = document.createElement('style');
  st.id = 'dash-hp-box-fix';
  st.textContent = '@media (max-width: 767px) {' +
    ' :is(#nw-swipe-container, #zd-kas-host) .nw-swipe-slide .nw-slide-data { height: 232px; min-height: 0; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; }' +   /* 14 Okt 2026: 200→232 — 4 baris income (nama bisa 2 baris) muat utuh, tidak terpotong; kartu lain ikut tinggi sama */
    '}';
  document.head.appendChild(st);
  if (!document.getElementById('dash-beban-grup-css')) {
    var g = document.createElement('style');
    g.id = 'dash-beban-grup-css';
    g.textContent =
      '#dash-beban-wrap .beban-grup { flex: none; margin-top: 12px; border: 1px solid var(--gc); border-radius: 10px; background: var(--gc10); overflow: hidden; }' +
      '#dash-beban-wrap .beban-grup-hdr { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 7px 12px; background: var(--gc); }' +
      '#dash-beban-wrap .beban-grup-hdr small { color: #fff; font-size: 11px; font-weight: 800; letter-spacing: .05em; }' +
      '#dash-beban-wrap .beban-grup .beban-row { flex: none; padding: 6px 12px; border-color: var(--gc10); }';
    document.head.appendChild(g);
  }
})();

// ─── RINGKASAN BEBAN OPERASIONAL — BARU ──────────────────────
function _renderBeban(bebanData, omsetBln, grup) {
  const el    = document.getElementById('dash-beban-wrap');
  const elTot = document.getElementById('dash-beban-total');
  const elPct = document.getElementById('dash-beban-pct');
  if (!el) return;
  if (!bebanData || !bebanData.length) {
    if (elTot) elTot.textContent = 'Rp0';
    if (elPct) elPct.textContent = '—';
    el.innerHTML = '<div style="color:var(--ink3);font-style:italic;font-size:13px">Belum ada beban bulan ini. Catat via Kas &amp; Jurnal → pilih akun kelompok Beban.</div>';
    return;
  }

  let totalNominal = 0;
  const rows = bebanData.map(r => {
    const nominal = Number(r.nominal || r.jumlah || 0);
    totalNominal += nominal;
    return { nama: r.nama_beban || r.nama || '—', nominal, anggaran: Number(r.anggaran || 0), kode: String(r.kode || '') };
  });
  // urut: realisasi terbesar dulu, lalu anggaran terbesar, lalu kode akun
  rows.sort((a, b) => (b.nominal - a.nominal) || (b.anggaran - a.anggaran) || a.kode.localeCompare(b.kode));

  const pctDariOmset = omsetBln>0 ? (totalNominal/omsetBln*100).toFixed(1) : null;

  // Update header
  if (elTot) elTot.textContent = _fmtRp(totalNominal);
  if (elPct) elPct.textContent = pctDariOmset ? pctDariOmset + '%' : '—';
  // Skema rasio operasional terhadap omset: 0–10% hijau · >10–20% kuning · >20% merah
  if (elPct) {
    const rasio = omsetBln > 0 ? (totalNominal / omsetBln * 100) : null;
    elPct.style.color = rasio === null ? 'var(--ink3)'
      : rasio <= 10 ? 'var(--ok)'
      : rasio <= 20 ? 'var(--warn)'
      : 'var(--danger)';
  }

  // Data box: nama kiri · [% dari total beban] [IDR] kanan. % = porsi kategori dari TOTAL beban
  // (jumlah semua baris = 100%). Header "x% dari omset" tetap, itu rasio beban terhadap omset.
  el.innerHTML = rows.map(r => {
    const pctBeban = totalNominal>0 ? (r.nominal/totalNominal*100) : 0;
    return '<div class="beban-row">' +
      '<div style="display:flex;flex-direction:column;min-width:0"><span style="font-size:13px;font-weight:700">' + r.nama + '</span>' +
        (r.anggaran > 0 ? '<small style="font-size:11px;font-weight:600;color:var(--ink3)">anggaran ' + _fmtRp(r.anggaran) + '</small>' : '') + '</div>' +
      '<div style="display:flex;align-items:center;gap:10px">' +
        '<span style="font-size:13px;font-weight:700;color:var(--ink3);text-align:right;min-width:52px;font-variant-numeric:tabular-nums">' + pctBeban.toFixed(1) + '%</span>' +
        '<span style="font-size:13px;font-weight:700;color:' + (r.nominal > 0 ? 'var(--danger)' : 'var(--ink4)') + ';font-variant-numeric:tabular-nums">' + _fmtRp(r.nominal) + '</span>' +
      '</div>' +
    '</div>';
  }).join('') + _bebanProduksiHtml(grup && grup.produksi) + _bebanSupplierHtml(grup && grup.supplier) + _bebanHutangHtml(grup && (Array.isArray(grup) ? grup : grup.hutang));
}

// ─── RINGKASAN BIAYA PRIBADI (13 Nov 2026) ───────────────────
// Kartu ke-4 barisan atas Ringkasan. Nilai utama = total biaya pribadi bulan ini, kanan = % terhadap omset bulan ini (warna ambang sama
// dengan Beban Operasional: ≤10% hijau · ≤20% kuning · >20% merah). Baris = akun beban buku PRIBADI (entitas 'pribadi', tanpa peran khusus,
// kelompok 'beban'; definisi sama dengan halaman Keuangan Pribadi / kpHitung): % = porsi dari total biaya pribadi, lalu nominal. Anggaran akun
// (kas_anggaran bulan ini) tampil kecil di bawah nama. Semua channel/usaha tidak ikut — ini murni buku pribadi, sumber uangnya (Kas Pribadi
// atau hasil Prive) tidak dibedakan.
async function _dashPribadi(omsetBln, akunMap, ym) {
  const el = document.getElementById('dash-pribadi-wrap');
  const elTot = document.getElementById('dash-pribadi-total');
  const elPct = document.getElementById('dash-pribadi-pct');
  if (!el) return;
  try {
    const [jurnal, anggaran] = await Promise.all([
      dbGet('jurnal', '&tanggal=gte.' + ym + '-01'),
      dbGet('kas_anggaran', '&bulan=eq.' + ym).catch(() => [])
    ]);
    const real = {};
    (jurnal || []).forEach(r => {
      if (String(r.tanggal || '').slice(0, 7) !== ym) return;
      const aD = akunMap[r.akun_debit_id];
      if (aD && aD.entitas === 'pribadi' && !aD.peran && aD.kelompok === 'beban') real[aD.id] = (real[aD.id] || 0) + Number(r.nominal || r.debit || 0);
    });
    const ang = {};
    (anggaran || []).forEach(a => { ang[a.akun_id] = (ang[a.akun_id] || 0) + (Number(a.nominal) || 0); });
    const rows = Object.values(akunMap || {})
      .filter(a => a && a.entitas === 'pribadi' && !a.peran && a.kelompok === 'beban')
      .map(a => ({ nama: a.nama || 'Biaya', kode: String(a.kode || ''), nominal: real[a.id] || 0, anggaran: ang[a.id] || 0 }));
    rows.sort((a, b) => (b.nominal - a.nominal) || (b.anggaran - a.anggaran) || a.kode.localeCompare(b.kode));
    const total = rows.reduce((s, r) => s + r.nominal, 0);
    if (elTot) elTot.textContent = _fmtRp(total);
    const rasio = omsetBln > 0 ? total / omsetBln * 100 : null;
    if (elPct) {
      elPct.textContent = rasio === null ? '—' : rasio.toFixed(1) + '%';
      elPct.style.color = rasio === null ? 'var(--ink3)' : rasio <= 10 ? 'var(--ok)' : rasio <= 20 ? 'var(--warn)' : 'var(--danger)';
    }
    if (!rows.length) {
      el.innerHTML = '<div style="color:var(--ink3);font-style:italic;font-size:13px">Belum ada akun beban pribadi. Tambah di Kas &amp; Jurnal → Kelola Akun (Buku = Pribadi, kelompok Beban).</div>';
      return;
    }
    el.innerHTML = rows.map(r => {
      const pct = total > 0 ? (r.nominal / total * 100) : 0;
      return '<div class="beban-row">' +
        '<div style="display:flex;flex-direction:column;min-width:0"><span style="font-size:13px;font-weight:700">' + _pkEscDash(r.nama) + '</span>' +
          (r.anggaran > 0 ? '<small style="font-size:11px;font-weight:600;color:var(--ink3)">anggaran ' + _fmtRp(r.anggaran) + '</small>' : '') + '</div>' +
        '<div style="display:flex;align-items:center;gap:10px">' +
          '<span style="font-size:13px;font-weight:700;color:var(--ink3);text-align:right;min-width:52px;font-variant-numeric:tabular-nums">' + pct.toFixed(1) + '%</span>' +
          '<span style="font-size:13px;font-weight:700;color:' + (r.nominal > 0 ? 'var(--danger)' : 'var(--ink4)') + ';font-variant-numeric:tabular-nums">' + _fmtRp(r.nominal) + '</span>' +
        '</div></div>';
    }).join('');
  } catch (e) {
    console.warn('[BiayaPribadi]', e);
    el.innerHTML = '<div style="color:var(--danger);font-size:13px">Gagal memuat biaya pribadi.</div>';
  }
}
function _pkEscDash(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])); }

// Kepala grup di bawah daftar akun beban (tidak ikut total Beban Operasional). <small> dipakai karena CSS HP memaksa span di .beban-row jadi 17px.
// 13 Okt 2026: tiap grup = KOTAK berwarna sendiri (pita judul warna penuh + latar tipis + jarak antar kotak) supaya perpindahan section jelas.
// Fungsi ini MEMBUKA kotak; fungsi pemanggil menutupnya dengan '</div>'. warna = nama var --dash-<warna> (purple/blue/red/...).
function _bebanGrupHdr(judul, kanan, warna) {
  return '<div class="beban-grup" style="--gc:var(--dash-' + warna + ');--gc10:var(--dash-' + warna + '-10)">' +
    '<div class="beban-grup-hdr"><small>' + judul + '</small><small>' + kanan + '</small></div>';
}
// COST PRODUKSI: akun Beban Produksi (bahan baku, packaging, re-stock, penyusutan) — realisasi bulan ini + anggaran.
function _bebanProduksiHtml(rows) {
  if (!rows || !rows.length) return '';
  const tot = rows.reduce((a, r) => a + r.nominal, 0), totA = rows.reduce((a, r) => a + r.anggaran, 0);
  return _bebanGrupHdr('COST PRODUKSI', _fmtRp(tot) + (totA > 0 ? ' / ' + _fmtRp(totA) : ''), 'purple') + rows.map(r => {
    const pct = tot > 0 ? (r.nominal / tot * 100) : 0;
    return '<div class="beban-row">' +
      '<div style="display:flex;flex-direction:column;min-width:0"><span style="font-size:13px;font-weight:700">' + r.nama + '</span>' +
        (r.anggaran > 0 ? '<small style="font-size:11px;font-weight:600;color:var(--ink3)">anggaran ' + _fmtRp(r.anggaran) + '</small>' : '') + '</div>' +
      '<div style="display:flex;align-items:center;gap:10px">' +
        '<span style="font-size:13px;font-weight:700;color:var(--ink3);text-align:right;min-width:52px;font-variant-numeric:tabular-nums">' + pct.toFixed(1) + '%</span>' +
        '<span style="font-size:13px;font-weight:700;color:' + (r.nominal > 0 ? 'var(--danger)' : 'var(--ink4)') + ';font-variant-numeric:tabular-nums">' + _fmtRp(r.nominal) + '</span>' +
      '</div></div>';
  }).join('') + '</div>';
}
// BAYAR SUPPLIER: per supplier — dibayar bulan ini (angka kanan) + sisa tagihan yang barangnya sudah ada.
function _bebanSupplierHtml(rows) {
  if (!rows || !rows.length) return '';
  const totP = rows.reduce((a, r) => a + r.paid, 0), totS = rows.reduce((a, r) => a + r.sisa, 0);
  return _bebanGrupHdr('BAYAR SUPPLIER', _fmtRp(totP) + ' / ' + _fmtRp(totP + totS), 'blue') + rows.map(r => {
    const lunas = r.sisa <= 0, sebagian = r.paid > 0 && !lunas;
    const stTxt = lunas ? 'lunas' : (sebagian ? 'sebagian' : 'belum');
    const stCol = lunas ? 'var(--ok)' : (sebagian ? 'var(--warn)' : 'var(--ink3)');
    const sub = r.sisa > 0 ? ('sisa tagihan ' + _fmtRp(r.sisa) + ' · ' + r.n + ' bon') : 'tidak ada sisa tagihan';
    return '<div class="beban-row">' +
      '<div style="display:flex;flex-direction:column;min-width:0"><span style="font-size:13px;font-weight:700">' + r.nama + '</span>' +
        '<small style="font-size:11px;font-weight:600;color:var(--ink3)">' + sub + '</small></div>' +
      '<div style="display:flex;align-items:center;gap:10px">' +
        '<span style="font-size:13px;font-weight:700;color:' + stCol + ';text-align:right;min-width:52px">' + stTxt + '</span>' +
        '<span style="font-size:13px;font-weight:700;color:' + (r.paid > 0 ? 'var(--danger)' : 'var(--ink4)') + ';font-variant-numeric:tabular-nums">' + _fmtRp(r.paid) + '</span>' +
      '</div></div>';
  }).join('') + '</div>';
}

// Grup KEWAJIBAN · CICILAN HUTANG di bawah daftar akun beban (tidak ikut total Beban Operasional).
// Pakai <small> (bukan <span>) utk teks kecil: CSS HP memaksa semua span di .beban-row jadi 17px.
function _bebanHutangHtml(hutangRows) {
  if (!hutangRows || !hutangRows.length) return '';
  const totC = hutangRows.reduce((s, h) => s + h.cicilan, 0);
  const totP = hutangRows.reduce((s, h) => s + h.paid, 0);
  let html = _bebanGrupHdr('KEWAJIBAN · CICILAN HUTANG', _fmtRp(totP) + ' / ' + _fmtRp(totC), 'red');
  html += hutangRows.map(h => {
    const lunas = h.paid >= h.cicilan, sebagian = h.paid > 0 && !lunas;
    const stTxt = lunas ? 'lunas' : (sebagian ? 'sebagian' : 'belum');
    const stCol = lunas ? 'var(--ok)' : (sebagian ? 'var(--warn)' : 'var(--ink3)');
    const sub = 'cicilan ' + _fmtRp(h.cicilan) + (h.tgl ? ' · tgl ' + h.tgl : '') + (h.tahunan ? ' · tahunan' : '') + (h.taut ? '' : ' · akun belum ditautkan');
    return '<div class="beban-row">' +
      '<div style="display:flex;flex-direction:column;min-width:0"><span style="font-size:13px;font-weight:700">' + h.nama + '</span>' +
        '<small style="font-size:11px;font-weight:600;color:var(--ink3)">' + sub + '</small></div>' +
      '<div style="display:flex;align-items:center;gap:10px">' +
        '<span style="font-size:13px;font-weight:700;color:' + stCol + ';text-align:right;min-width:52px">' + stTxt + '</span>' +
        '<span style="font-size:13px;font-weight:700;color:' + (h.paid > 0 ? 'var(--danger)' : 'var(--ink4)') + ';font-variant-numeric:tabular-nums">' + _fmtRp(h.paid) + '</span>' +
      '</div></div>';
  }).join('');
  return html + '</div>';
}

// ─── AKTIVITAS FEED ───────────────────────────────────────────
function _renderIncome(jurnalBulan, akunMap, todayYM) {
  const el     = document.getElementById('dash-income-wrap');
  const lbl    = document.getElementById('dash-income-bulan');
  const elTot  = document.getElementById('dash-income-total');
  const elFcf  = document.getElementById('dash-fcf-val');
  if (!el) return;

  // Label bulan
  if (lbl) {
    const bln = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
    const [y, m] = (todayYM || '').split('-');
    lbl.textContent = (bln[parseInt(m,10)-1] || '') + ' ' + (y || '');
  }

  // Hitung FCF (Cash from Ops, tanpa Capex)
  let cashOps = 0;
  (jurnalBulan || []).forEach(r => {
    const aD = akunMap[r.akun_debit_id];
    const aK = akunMap[r.akun_kredit_id];
    const isKasD = aD && akunIsKas(aD);
    const isKasK = aK && akunIsKas(aK);
    if (isKasD) cashOps += Number(r.nominal || r.debit  || 0);
    if (isKasK) cashOps -= Number(r.nominal || r.kredit || 0);
  });
  if (elFcf) {
    const fcfColor = cashOps >= 0 ? 'var(--ok)' : 'var(--danger)';
    elFcf.style.color = fcfColor;
    elFcf.textContent = (cashOps<0?'\u2212':'') + _fmtRp(Math.abs(cashOps));   // tanpa tanda +; minus hanya kalau negatif
  }

  // Filter: akun kredit kelompok pendapatan
  const incomeMap = {};
  (jurnalBulan || []).forEach(r => {
    const akun = akunMap && akunMap[r.akun_kredit_id];
    if (!akun) return;
    if (akun.kelompok !== 'pendapatan') return;
    const nama = (akun.kode ? akun.kode + ' · ' : '') + akun.nama;
    incomeMap[nama] = (incomeMap[nama] || 0) + (r.nominal || r.kredit || 0);
  });

  const rows = Object.entries(incomeMap).sort((a,b) => b[1]-a[1]);
  const total = rows.reduce((s,[,v]) => s+v, 0);

  // Update header total
  if (elTot) { elTot.textContent = _fmtRp(total); }

  if (!rows.length) {
    el.innerHTML = '<div style="color:var(--ink3);font-style:italic;font-size:13px">Belum ada income bulan ini</div>';
    return;
  }

  // Data box: hanya rows detail, tanpa total row
  // Rasio tiap income terhadap total income (jumlah semua baris = 100%)
  el.innerHTML = rows.map(([nama, val]) => {
    const pct = total>0 ? (val/total*100) : 0;
    return '<div style="display:flex;justify-content:space-between;align-items:center;padding:7px 0;border-bottom:1px solid var(--ink4);font-size:15px">' +
      '<span style="color:var(--ink2);font-weight:700">' + nama + '</span>' +
      '<div style="display:flex;align-items:center;gap:10px">' +
        '<span style="font-size:13px;font-weight:700;color:var(--ink3);text-align:right;min-width:52px;font-variant-numeric:tabular-nums">' + pct.toFixed(1) + '%</span>' +
        '<span style="color:var(--ok);font-weight:700">' + _fmtRp(val) + '</span>' +
      '</div>' +
    '</div>';
  }).join('');
}

function _renderAktivitas(jpData, jurnalData) {
  const feed = document.getElementById('dash-aktivitas-feed');
  if (!feed) return;
  const items = [];
  (jpData || []).forEach(r => {
    const ch = _dashChannelMap[r.channel_id];
    items.push({
      type:'sell',
      text:'Jual <b>'+(r.sku||'?')+'</b> ×'+(r.qty||0)+' — '+_fmtRp(r.total),
      sub: (ch?ch.nama+' · ':'')+_fmtTgl(r.tanggal),
      ts:  r.created_at||r.tanggal
    });
  });
  (jurnalData || []).forEach(r => {
    items.push({
      type:'kas',
      text: r.keterangan||'Transaksi kas',
      sub:  (r.debit?'+ '+_fmtRp(r.debit):'− '+_fmtRp(r.kredit))+' · '+_fmtTgl(r.tanggal),
      ts:   r.created_at||r.tanggal
    });
  });
  items.sort((a,b) => {
    const ta=a.ts?new Date(a.ts).getTime():0, tb=b.ts?new Date(b.ts).getTime():0;
    return tb-ta;
  });
  if (!items.length) {
    feed.innerHTML='<div style="color:var(--ink3);font-style:italic;font-size:13px">Belum ada aktivitas hari ini</div>';
    return;
  }
  // Max 5 baris
  feed.innerHTML = items.slice(0,5).map(item =>
    '<div class="dash-feed-item">' +
      '<div class="dash-feed-dot '+item.type+'"></div>' +
      '<div style="flex:1;min-width:0">' +
        '<div style="font-size:12px;color:var(--ink);line-height:1.4">'+item.text+'</div>' +
        '<div class="dash-feed-time">'+item.sub+' · '+_fmtAgo(item.ts)+'</div>' +
      '</div>' +
    '</div>'
  ).join('');
}

// ─── MAIN LOAD ────────────────────────────────────────────────
async function loadDashboard() {
  try {
    const today    = _localDateStr(); // FIX: WIB bukan UTC
    const todayYM  = today.slice(0,7);

    const _dsSupMap = await zDsLoadSuppliers();   // status dropship per produk (supabase.js)
    const [produkData, stokRaw, jurnalData, _jpData30, jurnalAllData, channelData, _unused, kasAkunRaw, jpAllTime, jurnalBulanIni, jpHariIniRaw, supplierRaw] = await Promise.all([
      dbGet('produk', '&order=katalog.asc,sku_variasi.asc'),
      dbGet('stok'),
      dbGet('jurnal', '&entitas=eq.usaha&order=created_at.desc&limit=8'),   // 5 Nov 2026: Dashboard = buku usaha saja (jurnal pribadi tidak ikut)
      dbGet('jurnal_penjualan', '&tanggal=gte.' + _localDateOffset(30) + '&order=tanggal.desc'),
      dbGet('jurnal', '&entitas=eq.usaha'),
      dbGet('channels').catch(() => []),
      dbGet('jurnal', '&entitas=eq.usaha&order=tanggal.desc').catch(() => []),
      dbGetAkun('').catch(() => []),
      dbGet('jurnal_penjualan', '&select=sku,qty&kirim_dropship=eq.false&or=(order_status.neq.CANCELLED,order_status.is.null)').catch(() => []),   // stok keluar all-time: penjualan via dropship (kirim_dropship) tidak mengurangi stok
      dbGet('jurnal', '&entitas=eq.usaha&tanggal=gte.' + todayYM + '-01&order=tanggal.desc').catch(() => []),
      dbGet('jurnal_penjualan', '&tanggal=gte.' + today + '&order=created_at.desc').catch(() => []),
      dbGet('restock_supplier').catch(() => [])
    ]);
    const jpHariIniSell = jpHariIniRaw || [];
    // jpData & jpChart30 sama-sama 30 hari — satu fetch, reuse keduanya
    const jpData    = _jpData30 || [];
    const jpChart30 = _jpData30 || [];

    // ─ Build kas akun map (dipakai untuk saldo KAS & BANK + beban di bawah)
    const _dashKasAkunMap = {};
    (kasAkunRaw || []).forEach(a => { _dashKasAkunMap[a.id] = a; });
    // Expose ke window untuk networth.js
    window._dashKasAkunMap    = _dashKasAkunMap;
    window._dashJurnalAllData = jurnalAllData || [];

    const stokMasukMap = {};
    (stokRaw || []).forEach(s => {
      const key = (s.sku_variasi || '').toUpperCase();
      if (key) stokMasukMap[key] = { id: s.id, qty: s.stok_masuk || 0 };
    });

    // keluarMap HARUS all-time (bukan 30hr) agar sisa stok & nilai stok akurat
    const keluarMap = {};
    (jpAllTime || []).forEach(j => {
      const key = (j.sku || '').toUpperCase();
      if (key) keluarMap[key] = (keluarMap[key] || 0) + (j.qty || 0);
    });

    // Build sales30Map dari _jpData30 (reuse, no extra fetch)
    // Filter CANCELLED sama seperti stok.js
    const _sales30Map = {};
    (_jpData30 || []).forEach(j => {
      if ((j.order_status || '') === 'CANCELLED') return;
      const key = (j.sku || '').toUpperCase();
      if (key) _sales30Map[key] = (_sales30Map[key] || 0) + (j.qty || 0);
    });

    // Build supplier lead_time map: boss (uppercase) → lead_time (hari)
    const _supplierLeadMap = {};
    (supplierRaw || []).forEach(s => {
      if (s.boss) _supplierLeadMap[(s.boss || '').toUpperCase()] = Number(s.lead_time) || 7;
    });

    _dashStokData = (produkData || []).map(p => {
      const skuKey = (p.sku_variasi || '').toUpperCase();
      const masuk  = stokMasukMap[skuKey] ? stokMasukMap[skuKey].qty : 0;
      const keluar = keluarMap[skuKey] || 0;
      const sisa   = masuk - keluar;
      const sales30 = _sales30Map[skuKey] || 0;
      return {
        dropship:        zIsDropship(p, _dsSupMap, masuk),   // dropship = tidak nyetok → bukan kritis / bukan restock
        sku_variasi:     p.sku_variasi,
        katalog:         p.katalog,
        boss:            p.boss,
        hpp:             p.hpp || 0,
        kategori_produk: p.arsip ? 'arsip' : (p.kategori_produk || 'aktif'),   // 21 Nov 2026: SKU arsip tidak ikut peringatan stok
        stok_masuk:      masuk,
        stok_keluar:     keluar,
        sisa,
        sales30,
        nilai_stok:      sisa > 0 ? sisa * (p.hpp || 0) : 0
      };
    });

    _dashJPData   = jpData || [];
    _trenchJPData = jpChart30 || _dashJPData; // chart default 30 hari terakhir
    _dashChannelMap = {};
    (channelData||[]).forEach(ch => { _dashChannelMap[ch.id] = ch; });

    // ─ Metric 1-4
    // ─ Logika SKU Kritis: Fast velocity + hari sisa stok ≤ lead time supplier
    // avg30 = rata penjualan harian 30hr (lebih stabil dari 7hr)
    // hari_sisa = sisa / avg30 — berapa hari stok akan bertahan
    // lead_time: dari tabel restock_supplier match by boss, fallback 7 hari
    // PERLU RESTOCK jika: aktif AND fast AND (habis OR hari_sisa ≤ lead_time)
    const kritis = _dashStokData.filter(r => {
      if ((r.kategori_produk || 'aktif') !== 'aktif') return false;
      if (r.dropship) return false;   // dropship tidak disetok → tidak pernah "kritis"
      const isFast = (r.sales30 || 0) > 0; // fast = ada penjualan 30hr terakhir
      if (!isFast) return false;
      const leadTime = _supplierLeadMap[(r.boss || '').toUpperCase()] || 7;
      if (r.sisa <= 0) return true; // habis = selalu kritis kalau fast
      const avg30    = (r.sales30 || 0) / 30;
      const hariSisa = avg30 > 0 ? r.sisa / avg30 : Infinity;
      return hariSisa <= leadTime;
    }).length;
    const nilaiStok = _dashStokData.reduce((s,r) => s + (r.nilai_stok || 0), 0);
    // ─ Saldo KAS: hanya akun sub_kelompok 'KAS & BANK' — debit masuk, kredit keluar
    // Saldo KAS — sama persis dengan kas.js kasUpdateSummary:
    // masuk = nominal/debit saat akun KAS & BANK di posisi debit
    // keluar = nominal/kredit saat akun KAS & BANK di posisi kredit
    let _kasMasuk = 0, _kasKeluar = 0;
    (jurnalAllData || []).forEach(r => {
      const aD = _dashKasAkunMap[r.akun_debit_id];
      const aK = _dashKasAkunMap[r.akun_kredit_id];
      const isKasD = aD && akunIsKas(aD);
      const isKasK = aK && akunIsKas(aK);
      if (isKasD) _kasMasuk  += Number(r.nominal || r.debit  || 0);
      if (isKasK) _kasKeluar += Number(r.nominal || r.kredit || 0);
    });
    const saldo = _kasMasuk - _kasKeluar;

    document.getElementById('d-sku').textContent       = _dashStokData.length;
    document.getElementById('d-kritis').textContent    = kritis + ' sku' + (kritis>0?'!':'');
    document.getElementById('d-kritis').style.color    = kritis>0?'var(--danger)':'var(--ok)';
    document.getElementById('d-nilaiStok').textContent = _fmtRp(nilaiStok);
    document.getElementById('d-saldo').textContent     = (saldo>=0?'+':'')+_fmtRp(Math.abs(saldo));
    document.getElementById('d-saldo').style.color     = saldo>=0?'var(--ok)':'var(--danger)';

    // ─ Cash Flow bulan ini (masuk - keluar dari akun KAS & BANK, bulan berjalan)
    const cfMasuk = (jurnalAllData||[]).filter(r => {
      const aD = _dashKasAkunMap[r.akun_debit_id];
      return aD && akunIsKas(aD)
          && String(r.tanggal||'').slice(0,7)===todayYM;
    }).reduce((s,r)=>s+(Number(r.nominal||r.debit)||0),0);
    const cfKeluar = (jurnalAllData||[]).filter(r => {
      const aK = _dashKasAkunMap[r.akun_kredit_id];
      return aK && akunIsKas(aK)
          && String(r.tanggal||'').slice(0,7)===todayYM;
    }).reduce((s,r)=>s+(Number(r.nominal||r.kredit)||0),0);
    const cf = cfMasuk - cfKeluar;
    const elCf = document.getElementById('d-cashflow');
    const elCfDelta = document.getElementById('d-cashflow-delta');
    if (elCf) {
      elCf.textContent = (cf>0?'+':cf<0?'-':'') + _fmtRp(Math.abs(cf));
      elCf.style.color = cf>0?'var(--ok)':cf<0?'var(--danger)':'var(--ink2)';
    }

    // ─ Trigger Net Worth update (networth.js)
    if (typeof nwUpdate === 'function') nwUpdate();

    // ─ Metric 5-8
    const jpBulan   = _dashJPData.filter(r => r.tanggal && String(r.tanggal).slice(0,7) === todayYM);
    const jpHariIni = _dashJPData.filter(r => r.tanggal && String(r.tanggal).slice(0,10) === today);
    const omsetBln  = jpBulan.reduce((s,r)=>s+(Number(r.total)||0),0);
    const omsetHari = jpHariIni.reduce((s,r)=>s+(Number(r.total)||0),0);
    const aov       = jpBulan.length>0 ? Math.round(omsetBln/jpBulan.length) : 0;

    // Avg Beban/Hari = weighted (beban% + npm%) per channel × omset bulan ini / hari berjalan
    const dayOfMonth = Math.max(1, Number(today.slice(8,10)) || 1);
    try {
      const chBebanRows = await dbGet('channel_beban', '').catch(() => []);
      const chBebanMap  = {};
      (chBebanRows || []).forEach(b => {
        chBebanMap[b.channel_id] = (Number(b.beban_persen||0) + Number(b.npm_persen||0)) / 100;
      });
      // weighted: tiap transaksi punya channel_id → ambil pct-nya, kalikan total
      let totalBebanEst = 0;
      jpBulan.forEach(r => {
        const pct = chBebanMap[r.channel_id] || 0;
        totalBebanEst += (Number(r.total)||0) * pct;
      });
      // fallback: kalau tidak ada channel match, rata-rata semua channel
      if (totalBebanEst === 0 && omsetBln > 0 && chBebanRows && chBebanRows.length) {
        const avgPct = chBebanRows.reduce((s,b) => s + Number(b.beban_persen||0) + Number(b.npm_persen||0), 0) / chBebanRows.length / 100;
        totalBebanEst = omsetBln * avgPct;
      }
      const avgBebanHari = totalBebanEst / dayOfMonth;
      if (elCfDelta) elCfDelta.textContent = 'Avg beban/hari: ' + _fmtRp(Math.round(avgBebanHari));
    } catch(e) {
      if (elCfDelta) elCfDelta.textContent = 'bulan ini';
    }

    document.getElementById('d-omset').textContent = _fmtRp(omsetBln);
    const omsetDeltaEl = document.getElementById('d-omset-delta');
    if (omsetDeltaEl) omsetDeltaEl.textContent = 'dari jurnal penjualan';

    const qtyHariIni = jpHariIni.reduce((s,r) => s + (Number(r.qty)||0), 0);
    const elQty  = document.getElementById('d-order-qty');
    const elOmHr = document.getElementById('d-order-omset');
    const elDelta = document.getElementById('d-order-hari-delta');
    if (elQty)   elQty.textContent  = qtyHariIni || '0';
    if (elOmHr)  elOmHr.textContent = omsetHari>0 ? _fmtRp(omsetHari) : 'Rp0';
    if (elDelta) elDelta.textContent = jpHariIni.length + ' transaksi hari ini';
    const elOmsetAbu = document.getElementById('d-omset-abu');
    if (elOmsetAbu) elOmsetAbu.textContent = _fmtRp(omsetBln);

    // ─ AOV — BARU
    const elAov = document.getElementById('d-aov');
    if (elAov) {
      elAov.textContent = aov>0 ? _fmtRp(aov) : '—';
    }

    // ─ HPP terjual & Laba Kotor — BARU
    const hppMap = {};
    _dashStokData.forEach(r => { hppMap[(r.sku_variasi||'').toUpperCase()] = r.hpp||0; });
    // [30 Sep 2026] HPP per transaksi: pakai jurnal_penjualan.hpp (dibekukan saat transaksi) supaya mengganti HPP produk
    // (mis. dropship → produksi sendiri) tidak menggeser laba bulan lalu. Baris tanpa hpp → jatuh balik ke HPP produk sekarang.
    const totalHppTerjual = jpBulan.reduce((s,r) => {
      const hpp = (r.hpp != null && r.hpp !== '') ? (Number(r.hpp) || 0) : (hppMap[(r.sku||'').toUpperCase()] || 0);
      return s + hpp * (Number(r.qty)||0);
    }, 0);
    const labaKotor = omsetBln - totalHppTerjual;
    const elLaba    = document.getElementById('d-laba');
    const elLabaDelta = document.getElementById('d-laba-delta');
    if (elLaba) {
      elLaba.textContent = _fmtRp(labaKotor);
      elLaba.style.color = labaKotor >= 0 ? 'var(--ok)' : 'var(--danger)';
    }
    if (elLabaDelta) {
      const marjin = omsetBln>0 ? (labaKotor/omsetBln*100).toFixed(1) : 0;
      elLabaDelta.textContent = 'marjin ' + marjin + '%';
    }

    // ─ Beban & Laba Bersih ─────────────────────────────────────
    // kasAkunMap sudah tersedia dari Promise.all di atas (_dashKasAkunMap)
    const bulanIniStr = new Date().toISOString().slice(0, 7); // 'YYYY-MM'
    const kasAkunMap  = _dashKasAkunMap; // reuse, tidak perlu fetch ulang

    // Hitung realisasi aktual dari jurnal (untuk teks kecil saja)
    const kasJurnalBulanIni = (jurnalAllData||[]).filter(j => (j.tanggal||'').slice(0,7) === bulanIniStr);
    let totalBebanRealisasi = 0;
    const bebanDetailMap = {};
    // 5 Nov 2026 (pemisahan uang pribadi & usaha): akun Biaya Sehari-hari (EUMA/UDUD/KOPI/TUANG) sekarang akun PRIBADI. Di buku usaha
    // pengeluaran itu tercatat sebagai PRIVE (Dr akun peran 'prive'), BUKAN beban → tidak mengurangi Laba Bersih usaha; ditampilkan sendiri
    // (donut Laba/Rugi, teks kartu Beban). Anggaran akun pribadi itu tetap dibaca sebagai "anggaran Prive" (target omset tetap menutupnya).
    let priveRealisasi = 0;
    kasJurnalBulanIni.forEach(j => {
      const akunDebit = kasAkunMap[j.akun_debit_id];
      if (akunDebit && akunDebit.peran === 'prive') {
        priveRealisasi += Number(j.nominal || j.debit || 0);
        return;
      }
      if (akunDebit && akunDebit.kelompok === 'beban' &&
          !akunIsBiayaPokok(akunDebit)) {
        const nominal = Number(j.nominal || j.debit || 0);
        totalBebanRealisasi += nominal;
        const nama = akunDebit.nama || 'Beban';
        bebanDetailMap[nama] = (bebanDetailMap[nama] || 0) + nominal;
      }
    });

    // ── BARU: Beban Operasional = Total Anggaran dari kas_anggaran bulan ini ──
    const anggaranBulanIni = await dbGet('kas_anggaran', '&bulan=eq.' + bulanIniStr).catch(() => []);
    let totalAnggaran = 0, totalAnggaranHarian = 0;
    const _addAng = a => {
      const nom = Number(a.nominal || 0);
      const ak = kasAkunMap[a.akun_id];
      if (ak && (akunFlag(ak, 'harian') || ak.entitas === 'pribadi')) totalAnggaranHarian += nom; else totalAnggaran += nom;   // akun pribadi apa pun = anggaran Prive
    };
    (anggaranBulanIni || []).forEach(_addAng);
    // Fallback: kalau bulan ini belum ada anggaran, ambil bulan terakhir yang ada
    if (!totalAnggaran && !totalAnggaranHarian) {
      const anggaranAll = await dbGet('kas_anggaran', '&order=bulan.desc').catch(() => []);
      if (anggaranAll && anggaranAll.length) {
        const bulanTerakhir = anggaranAll[0].bulan;
        anggaranAll.filter(a => a.bulan === bulanTerakhir).forEach(_addAng);
      }
    }
    // Gunakan anggaran sebagai angka beban utama; fallback ke realisasi jika anggaran 0
    const totalBebanNominal = totalAnggaran || totalBebanRealisasi;
    const priveNominal = totalAnggaranHarian || priveRealisasi;   // Prive: anggaran akun pribadi bulan ini, fallback realisasi

    // ── BARU: Rasio % = rata-rata beban_persen channel Shopee ──
    let rasioBebanShopee = 0;
    try {
      const shopeeChannels = await dbGet('channels', '&kategori=eq.toko_utama').catch(() => []);
      const shopeeIds = (shopeeChannels || []).map(c => c.id);
      if (shopeeIds.length) {
        const bebanData = await dbGet('channel_beban', '').catch(() => []);
        const shopeeBeban = (bebanData || []).filter(b => shopeeIds.includes(b.channel_id));
        if (shopeeBeban.length) {
          const sumPct = shopeeBeban.reduce((s, b) => s + Number(b.beban_persen || 0), 0);
          rasioBebanShopee = sumPct / shopeeBeban.length;
        }
      }
    } catch(e) { rasioBebanShopee = 0; }

    const elBeban = document.getElementById('d-beban');
    const elBebanDelta = document.getElementById('d-beban-delta');
    const elBebanReal  = document.getElementById('d-beban-realisasi');
    if (elBeban) {
      elBeban.textContent = totalBebanNominal > 0 ? _fmtRp(totalBebanNominal) : '—';
      elBeban.style.color = 'var(--danger)';
    }
    if (elBebanDelta) {
      elBebanDelta.textContent = rasioBebanShopee > 0
        ? rasioBebanShopee.toFixed(1) + '% dari omset'
        : (totalBebanNominal > 0 && omsetBln > 0
            ? (totalBebanNominal / omsetBln * 100).toFixed(1) + '% dari omset'
            : 'anggaran bulan ini');
    }
    if (elBebanReal) {
      elBebanReal.textContent = (totalBebanRealisasi > 0 ? 'realisasi: ' + _fmtRp(totalBebanRealisasi) : '')
        + (priveNominal > 0 ? (totalBebanRealisasi > 0 ? ' · ' : '') + 'Prive: ' + _fmtRp(priveNominal) : '');
    }

    // ── Update label Beban vs Kas dari data arus kas ──
    _dashUpdateBebanVsKas(totalBebanNominal + priveNominal);   // uang keluar nyata dari kas usaha = operasional + Prive
    _renderKegiatanMendatang(); // BARU v5

    // ── BARU: Target Omset = Total Anggaran ÷ rasio Shopee (auto, tanpa set manual) ──
    const targetOtomatis = ((totalAnggaran + totalAnggaranHarian) > 0 && rasioBebanShopee > 0)
      ? Math.round((totalAnggaran + totalAnggaranHarian) / (rasioBebanShopee / 100))   // target tetap menutup SEMUA biaya (sama seperti sebelum dipisah)
      : _getTarget(); // fallback ke localStorage kalau data belum ada

    const labaBersih = labaKotor - totalBebanNominal;   // laba USAHA, sebelum Prive (Prive bukan biaya usaha — tampil sendiri di donut)
    const elLabaBersih = document.getElementById('d-laba-bersih');
    if (elLabaBersih) {
      elLabaBersih.textContent = omsetBln>0 ? _fmtRp(labaBersih) : '—';
      elLabaBersih.style.color = labaBersih>=0 ? 'var(--ok)' : 'var(--danger)';
    }

    // ─ Target Omset — otomatis dari Total Anggaran ÷ rasio Shopee
    const target = targetOtomatis;

    const targetEl = document.getElementById('d-target');
    if (targetEl) targetEl.textContent = target>0 ? _fmtRp(target) : '—';
    if (target>0) {
      const omsetNum = Number(omsetBln) || 0;
      const pct      = Math.min(omsetNum/target*100, 100).toFixed(1);
      const barWrap  = document.getElementById('d-target-bar-wrap');
      const bar      = document.getElementById('d-target-bar');
      const pctEl    = document.getElementById('d-target-pct');
      if (barWrap) barWrap.style.display = 'block';
      if (bar)     { bar.style.width = pct+'%'; bar.style.background = pct>=100?'var(--ok)':pct>=60?'var(--warn)':'var(--danger)'; }
      if (pctEl)   pctEl.textContent = pct+'% tercapai';
    }

    const hariDlmBulan  = new Date(new Date().getFullYear(), new Date().getMonth()+1, 0).getDate();
    const targetHarian  = target>0 ? Math.round(target / hariDlmBulan) : 0;
    const thEl          = document.getElementById('d-target-harian');
    if (thEl) thEl.textContent = targetHarian>0 ? _fmtRp(targetHarian) : '—';
    if (targetHarian>0) {
      const pctH     = Math.min((Number(omsetHari)||0) / targetHarian * 100, 100).toFixed(1);
      const bwH      = document.getElementById('d-target-harian-bar-wrap');
      const barH     = document.getElementById('d-target-harian-bar');
      const pctHEl   = document.getElementById('d-target-harian-pct');
      if (bwH)   bwH.style.display = 'block';
      if (barH)  { barH.style.width = pctH+'%'; barH.style.background = pctH>=100?'var(--ok)':pctH>=60?'var(--warn)':'var(--danger)'; }
      if (pctHEl) pctHEl.textContent = _fmtRp(omsetHari)+' · '+pctH+'% tercapai';
    }

    // ─ Visual 8 minicard (presentasi saja, pakai angka yang sudah dihitung di atas)
    window._zdMetricData = {
      omsetBln: omsetBln, target: target, hpp: totalHppTerjual, beban: totalBebanNominal,
      labaBersih: labaBersih, cfMasuk: cfMasuk, cfKeluar: cfKeluar,
      kasMasuk: _kasMasuk, kasKeluar: _kasKeluar,
      trxHariIni: jpHariIni.length, aov: aov,
      skuTotal: _dashStokData.length,
      pcsTotal: _dashStokData.reduce(function(a, r) { return a + (r.dropship ? 0 : (Number(r.sisa) || 0)); }, 0),
      kritis: kritis, saldo: saldo, omsetHari: Number(omsetHari) || 0, targetHarian: targetHarian || 0,
      habis: _dashStokData.filter(function(r) { return (r.kategori_produk || 'aktif') === 'aktif' && !r.dropship && (r.sales30 || 0) > 0 && r.sisa <= 0; }).length
    };
    _zdRenderMetricViz(window._zdMetricData);

    // ─ Alerts
    _renderAlerts(_dashStokData, saldo);

    // ─ Distribusi Status Stok — BARU
    _renderStokDist(_dashStokData.filter(function(r) { return !r.dropship; }));   // dropship tidak ikut sebaran stok

    // ─ Tabel stok: ROP + Turnover + REORDER — DIUPDATE
    // Selalu 5 baris, urutan prioritas Habis → Kritis → Ati2 → Aman
    const LEAD_TIME      = 7; // hari pesan ke supplier
    const SAFETY_DAYS    = 2; // buffer hari penjualan

    // Hitung terjual 7 hari terakhir per SKU
    const _batas7 = _localDateOffset(7); // FIX: WIB bukan UTC
    const _sold7Map = {};
    _dashJPData
      .filter(r => r.tanggal && String(r.tanggal).slice(0,10) >= _batas7)
      .forEach(r => {
        const k = (r.sku||'').toUpperCase();
        _sold7Map[k] = (_sold7Map[k] || 0) + (Number(r.qty)||0);
      });

    const _sortByPriority = (a, b) => {
      const pri = r => r.sisa <= 0 ? 0 : r.sisa <= 3 ? 1 : r.sisa <= 8 ? 2 : 3;
      return pri(a) !== pri(b) ? pri(a) - pri(b) : a.sisa - b.sisa;
    };
    const stokSorted = [..._dashStokData]
      .filter(r => (r.kategori_produk || 'aktif') === 'aktif' && !r.dropship)
      .sort(_sortByPriority);
    const stokTampil = stokSorted.slice(0, 5);
    const EMPTY_ROW  = '<tr><td colspan="7" style="color:var(--ink4);text-align:center">—</td></tr>';

    const stokSum = document.getElementById('dash-stok-summary');
    if (stokSum) stokSum.textContent = _dashStokData.length+' SKU';

    const stokRows = stokTampil.map(r => {
      const skuKey     = (r.sku_variasi||'').toUpperCase();
      const sold7      = _sold7Map[skuKey] || 0;
      const avgPerHari = sold7 / 7;
      const safety     = Math.ceil(avgPerHari * SAFETY_DAYS);
      const rop        = Math.ceil(avgPerHari * LEAD_TIME) + safety;
      const isReorder  = sold7 > 0 && r.sisa <= rop;

      const sold7Cell = sold7 > 0
        ? '<span style="color:var(--ok);font-weight:700">'+sold7+'×</span>'
        : '<span style="color:var(--ink4)">—</span>';
      const ropCell = sold7 > 0
        ? '<span style="font-weight:700;color:'+(isReorder?'var(--danger)':'var(--ink3)')+'">'+rop+'</span>'
        : '<span style="color:var(--ink4)">—</span>';
      const statusCell = isReorder
        ? '<span style="color:var(--danger);font-weight:700;white-space:nowrap">🔴 REORDER!</span>'
        : statusBadgeDash(r.sisa);

      return '<tr>' +
        '<td><b>'+r.sku_variasi+'</b></td>' +
        '<td>'+(r.boss||'—')+'</td>' +
        '<td><b><span style="color:'+(r.sisa<=0?'var(--danger)':r.sisa<=3?'var(--danger)':'var(--warn)')+'">'+r.sisa+'</span></b></td>'+
        '<td>'+sold7Cell+'</td>'+
        '<td>'+_turnoverLabel(r.stok_masuk, r.stok_keluar)+'</td>'+
        '<td>'+ropCell+'</td>'+
        '<td>'+statusCell+'</td>'+
      '</tr>';
    });
    // Pad to always 5 rows
    while (stokRows.length < 5) stokRows.push(EMPTY_ROW);
    document.getElementById('dash-stok-tbody').innerHTML = stokRows.join('');

    const jurnalRecent = (jurnalData||[]).slice(0,5);
    document.getElementById('dash-jurnal-tbody').innerHTML = jurnalRecent.length===0
      ? '<tr><td colspan="3" style="color:var(--ink3);font-style:italic">Belum ada jurnal</td></tr>'
      : jurnalRecent.map(r => {
      const aD = window._dashKasAkunMap && window._dashKasAkunMap[r.akun_debit_id];
      const aK = window._dashKasAkunMap && window._dashKasAkunMap[r.akun_kredit_id];
      const isMasuk = r.tipe === 'masuk';
      const isKeluar = r.tipe === 'keluar';
      // Masuk → tampilkan akun kredit (sumber pendapatan), Keluar → akun debit (tujuan beban)
      const akun = isMasuk
        ? (aK ? (aK.kode ? aK.kode+' '+aK.nama : aK.nama) : '—')
        : (aD ? (aD.kode ? aD.kode+' '+aD.nama : aD.nama) : '—');
      const idr = r.nominal || r.debit || r.kredit || 0;
      const warna = isMasuk ? 'var(--ok)' : isKeluar ? 'var(--danger)' : 'var(--ink2)';
      const prefix = isMasuk ? '+' : isKeluar ? '−' : '';
      return '<tr>' +
        '<td style="white-space:nowrap;font-size:11px">'+_fmtTgl(r.tanggal||r.created_at)+'</td>' +
        '<td style="font-size:11px;color:var(--ink2)">'+akun+'</td>' +
        '<td style="color:'+warna+';font-weight:700;white-space:nowrap;font-size:12px">'+prefix+_fmtRp(idr)+'</td>' +
      '</tr>';
    }).join('');

    // 12 Okt 2026: rincian kartu juga memuat KEWAJIBAN · CICILAN HUTANG (tabel `hutang`) sebagai grup terpisah di bawah akun beban.
    // BUKAN bagian total Beban Operasional (pokok cicilan bukan beban usaha); dibayar bulan ini = debit ke akun kewajiban hutang itu
    // di jurnal bulan ini (aturan sama dgn Kecepatan Kas, hutang_bayar tidak dipakai). Hutang lunas tanpa pembayaran bulan ini disembunyikan.
    const _hutangRows = [];
    try {
      const hutangRaw = await dbGet('hutang', '').catch(() => []);
      const saldoAkun = {}, paidAkun = {};
      (jurnalAllData || []).forEach(j => {
        const aD = kasAkunMap[j.akun_debit_id], aK = kasAkunMap[j.akun_kredit_id];
        if (aD && aD.kelompok === 'kewajiban') {
          const nd = Number(j.nominal || j.debit || 0);
          saldoAkun[aD.id] = (saldoAkun[aD.id] || 0) - nd;
          if ((j.tanggal || '').slice(0, 7) === bulanIniStr) paidAkun[aD.id] = (paidAkun[aD.id] || 0) + nd;
        }
        if (aK && aK.kelompok === 'kewajiban') saldoAkun[aK.id] = (saldoAkun[aK.id] || 0) + Number(j.nominal || j.kredit || 0);
      });
      const curM = parseInt(bulanIniStr.slice(5, 7), 10);
      const pool = Object.assign({}, paidAkun);   // bagi pembayaran per akun kalau 1 akun dipakai >1 hutang
      (hutangRaw || []).slice().sort((a, b) => (parseInt(a.tgl_cicilan, 10) || 99) - (parseInt(b.tgl_cicilan, 10) || 99)).forEach(h => {
        const tahunan = h.frekuensi === 'tahunan';
        const nominal = tahunan ? (Number(h.cicilan_nominal) || 0) : (Number(h.cicilan_per_bulan) || 0);
        if (!(nominal > 0)) return;
        const akun = (h.akun_kwj_id != null && kasAkunMap[h.akun_kwj_id]) ? kasAkunMap[h.akun_kwj_id] : null;
        const avail = akun ? (pool[akun.id] || 0) : 0;
        const paid = Math.min(nominal, avail);
        if (akun) pool[akun.id] = avail - paid;
        if (akun && (saldoAkun[akun.id] || 0) <= 0 && paid <= 0) return;                    // sudah lunas
        if (tahunan && parseInt(h.bln_cicilan, 10) !== curM && paid <= 0) return;           // tahunan: hanya di bulan jatuh tempo
        _hutangRows.push({ nama: h.kreditur || 'Hutang', cicilan: nominal, paid, tgl: parseInt(h.tgl_cicilan, 10) || 0, tahunan, taut: !!akun });
      });
    } catch (e) { console.warn('[dashboard] rincian hutang:', e); }

    // 13 Okt 2026: grup BAYAR SUPPLIER — dibayar bulan ini = tabel hutang_pembayaran (tanggal bulan ini) per supplier; sisa tagihan = bon belum
    // lunas yang sudah ada barangnya (aturan sama dgn Kecepatan Kas: PO yang barangnya belum jadi & supplier produksi sendiri TIDAK dihitung).
    const _supplierRows = [];
    const _supNamaById = {};   // id → nama supplier, dipakai Performa Supplier (_renderBoss)
    try {
      const nextStart = _localDateStr(new Date(Number(bulanIniStr.slice(0, 4)), Number(bulanIniStr.slice(5, 7)), 1));
      const [supRows2, bonOpen, payBulan] = await Promise.all([
        dbGet('hutang_supplier', '').catch(() => []),
        dbGet('hutang_bon', '&or=(status.is.null,status.neq.lunas)').catch(() => []),
        dbGet('hutang_pembayaran', '&tanggal=gte.' + bulanIniStr + '-01&tanggal=lt.' + nextStart).catch(() => [])
      ]);
      const supMap2 = {}; (supRows2 || []).forEach(x => { supMap2[x.id] = x; _supNamaById[x.id] = String(x.nama || '').trim(); });
      const bonMap2 = {}; (bonOpen || []).forEach(b => { bonMap2[b.id] = b; });
      const butuhBon = [...new Set((payBulan || []).map(x => x.bon_id))].filter(id => id != null && !bonMap2[id]);
      if (butuhBon.length) {
        const extraBon = await dbGet('hutang_bon', '&id=in.(' + butuhBon.join(',') + ')').catch(() => []);
        (extraBon || []).forEach(b => { bonMap2[b.id] = b; });
      }
      const openIds = (bonOpen || []).map(b => b.id);
      const payAll = {};
      if (openIds.length) {
        const pa = await dbGet('hutang_pembayaran', '&bon_id=in.(' + openIds.join(',') + ')').catch(() => []);
        (pa || []).forEach(x => { payAll[x.bon_id] = (payAll[x.bon_id] || 0) + (Number(x.nominal) || 0); });
      }
      const per = {};
      const slot = id => (per[id] = per[id] || { paid: 0, sisa: 0, n: 0 });
      (payBulan || []).forEach(x => { const b = bonMap2[x.bon_id]; if (b) slot(b.supplier_id).paid += Number(x.nominal) || 0; });
      (bonOpen || []).forEach(b => {
        const sup = supMap2[b.supplier_id] || null;
        if (sup && sup.is_produksi_sendiri) return;
        const mode = b.mode_beli === 'po' ? 'po' : (b.mode_beli === 'dropship' ? 'dropship' : ((sup && sup.is_reseller && !sup.is_dropship) ? 'po' : 'dropship'));
        if (mode === 'po' && b.is_po === true) return;
        const sisa = Math.max(0, (Number(b.total) || 0) - (payAll[b.id] || 0));
        if (sisa > 0) { const e = slot(b.supplier_id); e.sisa += sisa; e.n++; }
      });
      Object.keys(per).forEach(id => {
        const e = per[id];
        if (e.paid <= 0 && e.sisa <= 0) return;
        const sup = supMap2[id];
        _supplierRows.push({ nama: sup ? String(sup.nama || '').toUpperCase() : ('SUPPLIER #' + id), paid: e.paid, sisa: e.sisa, n: e.n });
      });
      _supplierRows.sort((a, b) => (b.paid + b.sisa) - (a.paid + a.sisa));
    } catch (e) { console.warn('[dashboard] rincian supplier:', e); }

    // 13 Okt 2026: grup COST PRODUKSI — akun sub_kelompok 'Beban Produksi' (realisasi = debit jurnal bulan ini, + anggaran bulan ini).
    const _produksiRows = [];
    {
      const real = {}, ang = {};
      kasJurnalBulanIni.forEach(j => {
        const aD = kasAkunMap[j.akun_debit_id];
        if (aD && aD.kelompok === 'beban' && akunFlag(aD, 'produksi')) real[aD.id] = (real[aD.id] || 0) + Number(j.nominal || j.debit || 0);
      });
      (anggaranBulanIni || []).forEach(a => { ang[a.akun_id] = (ang[a.akun_id] || 0) + Number(a.nominal || 0); });
      Object.entries(kasAkunMap || {}).forEach(([id, ak]) => {
        if (ak && ak.kelompok === 'beban' && akunFlag(ak, 'produksi'))
          _produksiRows.push({ nama: ak.nama || 'Produksi', nominal: real[id] || 0, anggaran: ang[id] || 0, kode: String(ak.kode || '') });
      });
      _produksiRows.sort((a, b) => (b.nominal - a.nominal) || (b.anggaran - a.anggaran) || a.kode.localeCompare(b.kode));
    }

    // ─ Render semua chart & widget
    const _jpForRender = jpBulan.length>0 ? jpBulan : _dashJPData;
    setTimeout(() => {
      _trenchRenderChart();
      trenchUpdateBadge();
      _renderTopSku(_jpForRender);
      _bossSupNama = _supNamaById; _bossPeriode = 'bulan_ini'; _bossRangeCache = {}; bossRender();
      _renderChannel(_jpForRender);           // BARU
      _renderKatalog(_jpForRender, _dashStokData); // BARU
      // 12 Okt 2026: kartu Beban Operasional menampilkan SEMUA akun beban operasional (Kontrakan, WiFi, Listrik & Air, dst) walau belum
      // ada transaksi bulan ini (Rp0) — supaya kelihatan mana yang belum dibayar. Aturan akun sama dgn realisasi di atas
      // (bukan HPP/Beban Produksi/Biaya Sehari-hari). Anggaran bulan ini (kalau ada) tampil kecil di bawah nama akun.
      const _anggPerAkun = {};
      (anggaranBulanIni || []).forEach(a => { _anggPerAkun[a.akun_id] = (_anggPerAkun[a.akun_id] || 0) + Number(a.nominal || 0); });
      const _bebanRows = Object.entries(kasAkunMap || {})
        .filter(([id, ak]) => ak && ak.kelompok === 'beban' && ak.entitas !== 'pribadi' && !akunFlag(ak, 'harian') && !akunIsBiayaPokok(ak))
        .map(([id, ak]) => ({ nama_beban: ak.nama || 'Beban', nominal: bebanDetailMap[ak.nama || 'Beban'] || 0, anggaran: _anggPerAkun[id] || 0, kode: ak.kode || '' }));
      _renderBeban(_bebanRows, omsetBln, { produksi: _produksiRows, supplier: _supplierRows, hutang: _hutangRows });
      _dashPribadi(omsetBln, _dashKasAkunMap, todayYM);   // 13 Nov 2026: kartu Biaya Pribadi
      _renderIncome(jurnalBulanIni || [], _dashKasAkunMap, todayYM);
      _renderDonutLabaRugi(totalHppTerjual, totalBebanNominal, labaBersih, priveNominal); // BARU v5
      _renderDonutBeban(bebanDetailMap);                                    // BARU v5
      if (typeof rerenderUI === "function") rerenderUI(document.getElementById("page-dashboard"));
    }, 300); // FIX: dinaikkan agar canvas punya offsetWidth saat dirender

    // ─ Aktivitas feed — hari ini saja, max 5
    _renderAktivitas(jpHariIniSell, (jurnalData||[]).filter(r => (r.tanggal||'').startsWith(today)));

    // ─ Kecepatan Kas (badge + tracker batch + kewajiban supplier) — read-only, tidak di-await
    if (typeof zdKasRender === 'function') zdKasRender();

    // ─ Timestamp
    const tsEl = document.getElementById('dash-last-refresh');
    if (tsEl) tsEl.textContent = 'Terakhir diperbarui: '+new Date().toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'});

  } catch(err) {
    const wrap = document.getElementById('dash-alerts-wrap');
    if (wrap) wrap.innerHTML = '<div class="dash-alert-item danger"><i class="ti ti-wifi-off" style="color:var(--danger)"></i><span>Gagal memuat data: '+err.message+'. Periksa koneksi internet.</span></div>';
    console.error('[dashboard] error:', err);
  }
  // Init swipe pairs setelah render selesai
  setTimeout(function() { if (typeof dbSwipeInit === 'function') dbSwipeInit(); }, 100);
}

loadDashboard();

// ─── AUTO-RELOAD SAAT NAVIGASI KE HALAMAN INI ────────────────
// Debounce 400ms: cegah double-fire jika menu diklik cepat
(function() {
  var _t = null;
  document.addEventListener('zenot:page', function(e) {
    if (e.detail.page !== 'dashboard') return;
    clearTimeout(_t);
    _t = setTimeout(function() {
      loadDashboard();
      setTimeout(function() { if (typeof dbSwipeInit === 'function') dbSwipeInit(); }, 500);
    }, 400);
  });
})();

// ─── BEBAN VS KAS — update metric card dari data arus kas ────
// ═══════════════════════════════════════════════════════════
// DASHBOARD REDESIGN v5 (27 Sep 2026) — donut Laba/Rugi & Beban
// Perusahaan + widget Kegiatan Mendatang, adopsi tampilan Accurate.
// Pola gambar donut sama persis dengan _renderBoss (canvas pie
// pakai hex warna langsung, BUKAN CSS var — var() tidak di-resolve
// oleh canvas 2D context).
// ═══════════════════════════════════════════════════════════
function _renderDonutLabaRugi(hpp, bebanOps, labaBersih, prive) {
  const canvas = document.getElementById('dash-donut-labarugi');
  if (!canvas) return;
  const parts = [
    ['HPP',               Math.max(hpp||0, 0),      '#E8862E'],
    ['Beban Operasional', Math.max(bebanOps||0, 0), '#E0524F'],
    ['Prive',             Math.max(prive||0, 0), '#7B61C9'],
    ['Laba setelah Prive', Math.max((labaBersih||0) - (prive||0), 0),'#1EA672']
  ];
  const total = parts.reduce((s,p)=>s+p[1], 0);
  const dpr  = window.devicePixelRatio || 1;
  const wrap = canvas.parentElement;
  const W = wrap ? (wrap.offsetWidth  || 130) : 130;
  const H = wrap ? (wrap.offsetHeight || 130) : 130;
  canvas.width  = W * dpr; canvas.height = H * dpr;
  canvas.style.width = W+'px'; canvas.style.height = H+'px';
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, W, H);
  const cx = W/2, cy = H/2, r = Math.min(cx,cy) - 4, inner = r * 0.62;
  if (total <= 0) {
    ctx.beginPath(); ctx.arc(cx,cy,r,0,Math.PI*2); ctx.fillStyle = '#E8E6E0'; ctx.fill();
  } else {
    let angle = -Math.PI/2;
    parts.forEach(([,val,color]) => {
      if (val <= 0) return;
      const slice = (val/total) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(cx,cy);
      ctx.arc(cx,cy,r,angle,angle+slice);
      ctx.closePath();
      ctx.fillStyle = color; ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
      angle += slice;
    });
  }
  ctx.beginPath(); ctx.arc(cx,cy,inner,0,Math.PI*2); ctx.fillStyle = '#fff'; ctx.fill();

  const centerEl = document.getElementById('dash-donut-labarugi-center');
  if (centerEl) {
    centerEl.innerHTML = '<b style="color:'+((labaBersih||0)>=0?'#1EA672':'#E0524F')+'">'+_fmtRpShort(labaBersih||0)+'</b><span>Laba Bersih</span>';
  }
  const legendEl = document.getElementById('dash-donut-labarugi-legend');
  if (legendEl) {
    legendEl.innerHTML = parts.map(([label,val,color]) => {
      const pct = total>0 ? (val/total*100).toFixed(0) : 0;
      return '<div class="dash-donut-leg-row">' +
        '<span class="dash-donut-dot" style="background:'+color+'"></span>' +
        '<span class="dash-donut-leg-label">'+label+'</span>' +
        '<span class="dash-donut-leg-val" style="color:'+color+'">'+pct+'%</span>' +
      '</div>';
    }).join('');
  }
}

function _renderDonutBeban(bebanDetailMap) {
  const canvas = document.getElementById('dash-donut-beban');
  if (!canvas) return;
  const colors = ['#E0524F','#E8862E','#8B5CF6','#2F6FED','#0EA5A5','#C9971F','#6B7280'];
  const sorted = Object.entries(bebanDetailMap || {}).sort((a,b)=>b[1]-a[1]);
  const total  = sorted.reduce((s,[,v])=>s+v, 0);
  const dpr  = window.devicePixelRatio || 1;
  const wrap = canvas.parentElement;
  const W = wrap ? (wrap.offsetWidth  || 130) : 130;
  const H = wrap ? (wrap.offsetHeight || 130) : 130;
  canvas.width  = W * dpr; canvas.height = H * dpr;
  canvas.style.width = W+'px'; canvas.style.height = H+'px';
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, W, H);
  const cx = W/2, cy = H/2, r = Math.min(cx,cy) - 4, inner = r * 0.62;
  if (total <= 0) {
    ctx.beginPath(); ctx.arc(cx,cy,r,0,Math.PI*2); ctx.fillStyle = '#E8E6E0'; ctx.fill();
  } else {
    let angle = -Math.PI/2;
    sorted.forEach(([,val],i) => {
      if (val <= 0) return;
      const slice = (val/total) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(cx,cy);
      ctx.arc(cx,cy,r,angle,angle+slice);
      ctx.closePath();
      ctx.fillStyle = colors[i%colors.length]; ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
      angle += slice;
    });
  }
  ctx.beginPath(); ctx.arc(cx,cy,inner,0,Math.PI*2); ctx.fillStyle = '#fff'; ctx.fill();

  const centerEl = document.getElementById('dash-donut-beban-center');
  if (centerEl) centerEl.innerHTML = '<b>'+_fmtRpShort(total)+'</b><span>Total Beban</span>';

  const legendEl = document.getElementById('dash-donut-beban-legend');
  if (legendEl) {
    if (!sorted.length) {
      legendEl.innerHTML = '<div class="dash-kg-empty">Belum ada beban bulan ini</div>';
    } else {
      legendEl.innerHTML = sorted.slice(0,6).map(([nama,val],i) => {
        const pct = total>0 ? (val/total*100).toFixed(0) : 0;
        return '<div class="dash-donut-leg-row">' +
          '<span class="dash-donut-dot" style="background:'+colors[i%colors.length]+'"></span>' +
          '<span class="dash-donut-leg-label">'+nama+'</span>' +
          '<span class="dash-donut-leg-val">'+pct+'%</span>' +
        '</div>';
      }).join('');
    }
  }
}


// ─── VISUAL 8 MINICARD (gaya Accurate: donut + baris rincian) ──────
// MURNI PRESENTASI: hanya membaca angka yang sudah dihitung loadDashboard.
// Tidak menghitung ulang apa pun & tidak menulis ke elemen d-* yang ada.
function _zdDonut(id, segs, centerHtml) {
  var cv = document.getElementById('zd-viz-' + id);
  var ce = document.getElementById('zd-viz-' + id + '-c');
  if (ce) ce.innerHTML = centerHtml || '';
  if (!cv) return;
  var wrap = cv.parentElement;
  var S = (wrap && wrap.offsetWidth) || 96;
  var dpr = window.devicePixelRatio || 1;
  cv.width = S * dpr; cv.height = S * dpr;
  cv.style.width = S + 'px'; cv.style.height = S + 'px';
  var ctx = cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, S, S);
  var cx = S / 2, cy = S / 2, r = S / 2 - 2, inner = r * 0.68;
  var total = segs.reduce(function(a, x) { return a + Math.max(0, x.v); }, 0);
  var ang = -Math.PI / 2;
  if (total <= 0) {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.arc(cx, cy, inner, 0, Math.PI * 2, true);
    ctx.fillStyle = '#ececea'; ctx.fill('evenodd'); return;
  }
  segs.forEach(function(sg) {
    var v = Math.max(0, sg.v); if (v <= 0) return;
    var sl = v / total * Math.PI * 2;
    ctx.beginPath(); ctx.arc(cx, cy, r, ang, ang + sl); ctx.arc(cx, cy, inner, ang + sl, ang, true); ctx.closePath();
    ctx.fillStyle = sg.c; ctx.fill();
    ang += sl;
  });
}
function _zdRows(id, rows) {
  var el = document.getElementById('zd-viz-' + id + '-rows');
  if (!el) return;
  el.innerHTML = rows.map(function(r) {
    return '<div class="zd-mrow"><span class="zd-leg-dot" style="background:' + (r.c || '#bdb8ae') + '"></span>' +
      '<span class="zd-mrow-l">' + r.l + '</span>' +
      (r.p !== undefined ? '<span class="zd-leg-pct" style="color:' + (r.c || 'var(--ink3)') + '">' + r.p + '</span>' : '') +
      '<span class="zd-mrow-v"' + (r.vc ? ' style="color:' + r.vc + '"' : '') + '>' + r.v + '</span></div>';
  }).join('');
}
function _zdRenderMetricViz(d) {
  if (!d) return;
  try {
    var G = '#22a06b', R = '#d9534f', B = '#2266cc', Y = '#c8a000', TR = '#ececea';
    var pc = function(n, t) { return t > 0 ? Math.round(n / t * 100) + '%' : '0%'; };
    var ctr = function(big, small, col) {
      return '<b style="color:' + (col || 'var(--ink)') + '">' + big + '</b><span>' + small + '</span>';
    };

    // 1. Target Omset — donut progres
    var tg = d.target > 0;
    var tp = tg ? d.omsetBln / d.target * 100 : 0;
    var tcol = tp >= 100 ? G : tp >= 60 ? Y : R;
    _zdDonut('target', tg ? [{v: Math.min(d.omsetBln, d.target), c: tcol}, {v: Math.max(d.target - d.omsetBln, 0), c: TR}] : [],
      tg ? ctr(tp.toFixed(1).replace('.0','') + '%', 'tercapai', tcol) : ctr('—', 'belum ada target'));
    _zdRows('target', [
      {l: 'Omset bulan ini', v: _fmtRp(d.omsetBln), c: tcol},
      {l: 'Sisa target', v: tg ? _fmtRp(Math.max(d.target - d.omsetBln, 0)) : '—', c: TR}
    ]);

    // 2. Est. Laba Bersih — komposisi omset: HPP / Beban / Laba
    var lb = d.omsetBln > 0;
    var lba = Math.max(d.labaBersih, 0);
    _zdDonut('laba', lb ? [{v: d.hpp, c: Y}, {v: d.beban, c: R}, {v: lba, c: G}] : [],
      lb ? ctr(Math.round(d.labaBersih / d.omsetBln * 100) + '%', 'margin', d.labaBersih >= 0 ? G : R) : ctr('—', 'margin'));
    _zdRows('laba', [
      {l: 'Omset', v: _fmtRp(d.omsetBln), c: G},
      {l: 'HPP terjual', v: _fmtRp(d.hpp), c: Y, p: pc(d.hpp, d.omsetBln)},
      {l: 'Beban', v: _fmtRp(d.beban), c: R, p: pc(d.beban, d.omsetBln)}
    ]);

    // 3. Beban vs Kas — seberapa tertutup kebutuhan oleh kas (+escrow)
    var ak = window._akData;
    if (ak && ak.totalKeluar > 0) {
      var cov = ak.totalKas / ak.totalKeluar * 100;
      _zdDonut('bebankas', [{v: Math.min(Math.max(ak.totalKas, 0), ak.totalKeluar), c: G}, {v: Math.max(ak.totalKeluar - ak.totalKas, 0), c: R}],
        ctr(Math.min(Math.round(cov), 999) + '%', 'tertutup', cov >= 100 ? G : R));
      _zdRows('bebankas', [
        {l: 'Kas + Escrow', v: _fmtRp(ak.totalKas), c: G},
        {l: 'Beban + Cicilan', v: _fmtRp(ak.totalKeluar), c: R}
      ]);
    } else {
      _zdDonut('bebankas', [], ctr('—', 'tertutup'));
      _zdRows('bebankas', []);
    }

    // 4. Cash Flow — masuk vs keluar bulan ini
    var cfT = d.cfMasuk + d.cfKeluar;
    _zdDonut('cashflow', [{v: d.cfMasuk, c: G}, {v: d.cfKeluar, c: R}],
      cfT > 0 ? ctr(pc(d.cfMasuk, cfT), 'masuk', G) : ctr('—', 'masuk'));
    _zdRows('cashflow', [
      {l: 'Masuk', v: _fmtRp(d.cfMasuk), c: G},
      {l: 'Keluar', v: _fmtRp(d.cfKeluar), c: R}
    ]);

    // Baris 2 — donut + rincian (seragam dengan baris 1)
    // 5. Saldo Kas — porsi saldo tersisa dari total kas masuk
    var kM = Math.max(d.kasMasuk || 0, 0), kK = Math.max(d.kasKeluar || 0, 0);
    var kSaldo = Math.max(d.saldo || 0, 0);
    if (kM > 0) {
      var kp = Math.max(Math.round((d.saldo || 0) / kM * 100), 0);
      _zdDonut('saldo', [{v: kSaldo, c: G}, {v: Math.min(kK, kM), c: R}], ctr(kp + '%', 'tersisa', (d.saldo || 0) >= 0 ? G : R));
    } else {
      _zdDonut('saldo', [], ctr('—', 'tersisa'));
    }
    _zdRows('saldo', [
      {l: 'Total masuk', v: _fmtRp(d.kasMasuk), c: G},
      {l: 'Total keluar', v: _fmtRp(d.kasKeluar), c: R}
    ]);

    // 6. Order Hari Ini — omset hari ini vs target harian
    var thr = d.targetHarian > 0;
    var hp = thr ? d.omsetHari / d.targetHarian * 100 : 0;
    var hcol = hp >= 100 ? G : hp >= 60 ? Y : R;
    _zdDonut('order', thr ? [{v: Math.min(d.omsetHari, d.targetHarian), c: hcol}, {v: Math.max(d.targetHarian - d.omsetHari, 0), c: TR}] : [],
      thr ? ctr(Math.round(hp) + '%', 'target harian', hcol) : ctr('—', 'target harian'));
    _zdRows('order', [
      {l: 'Transaksi hari ini', v: d.trxHariIni, c: B},
      {l: 'AOV bulan ini', v: d.aov > 0 ? _fmtRp(d.aov) : '—', c: Y},
      {l: 'Omset bulan ini', v: _fmtRp(d.omsetBln || 0), c: 'var(--ink3)'}
    ]);

    // 7. Nilai Stok — komposisi nilai per Boss (top 3 + lainnya)
    var byBoss = {}, nsTot = 0;
    (_dashStokData || []).forEach(function(r) {
      var v = Number(r.nilai_stok) || 0; if (v <= 0) return;
      var k = r.boss || 'Tanpa Boss'; byBoss[k] = (byBoss[k] || 0) + v; nsTot += v;
    });
    var bossArr = Object.keys(byBoss).map(function(k) { return [k, byBoss[k]]; }).sort(function(a, b) { return b[1] - a[1]; });
    var bossCol = [B, Y, G], sSegs = [], sRows = [];
    bossArr.slice(0, 3).forEach(function(x, i) {
      sSegs.push({v: x[1], c: bossCol[i]});
      sRows.push({l: x[0], v: _fmtRp(x[1]), c: bossCol[i], p: pc(x[1], nsTot)});
    });
    var lain = bossArr.slice(3).reduce(function(a, x) { return a + x[1]; }, 0);
    if (lain > 0) { sSegs.push({v: lain, c: '#bdb8ae'}); sRows.push({l: 'Lainnya', v: _fmtRp(lain), c: '#bdb8ae', p: pc(lain, nsTot)}); }
    _zdDonut('stok', sSegs, nsTot > 0 ? ctr(d.pcsTotal, 'pcs', 'var(--ink)') : ctr('—', 'pcs'));
    _zdRows('stok', sRows);

    // 8. SKU Kritis — habis / mendekati habis / aman dari total SKU
    var mdk = Math.max(d.kritis - d.habis, 0);
    var aman = Math.max(d.skuTotal - d.kritis, 0);
    _zdDonut('kritis', d.skuTotal > 0 ? [{v: d.habis, c: R}, {v: mdk, c: Y}, {v: aman, c: G}] : [],
      d.skuTotal > 0 ? ctr(d.kritis, 'kritis', d.kritis > 0 ? R : G) : ctr('—', 'kritis'));
    _zdRows('kritis', [
      {l: 'Habis', v: d.habis + ' sku', c: R},
      {l: 'Mendekati habis', v: mdk + ' sku', c: Y},
      {l: 'Aman', v: aman + ' sku', c: G}
    ]);
  } catch (e) { console.warn('[MetricViz]', e); }
}

// ─── KEGIATAN MENDATANG — cicilan hutang aktif + SKU perlu restock ──
async function _renderKegiatanMendatang() {
  const listEl = document.getElementById('dash-kegiatan-list');
  if (!listEl) return;
  try {
    const [hutangAll, bayarAll] = await Promise.all([
      dbGet('hutang',       '').catch(() => []),
      dbGet('hutang_bayar', '').catch(() => [])
    ]);
    const items = [];

    (hutangAll || []).forEach(h => {
      const sudahBayar = (bayarAll || [])
        .filter(b => b.hutang_id === h.id)
        .reduce((s, b) => s + Number(b.nominal || 0), 0);
      const sisa = (h.pokok || 0) - sudahBayar;
      if (sisa > 0 && Number(h.cicilan_per_bulan) > 0) {
        items.push({
          grp:  'cicilan',
          icon: 'ti-credit-card',
          cls:  'warn',
          title: h.kreditur || 'Hutang',
          sub:  'Cicilan bulanan · sisa ' + _fmtRp(sisa),
          val:  _fmtRp(h.cicilan_per_bulan)
        });
      }
    });

    (_dashStokData || [])
      .filter(r => (r.kategori_produk||'aktif')==='aktif' && !r.dropship && (r.sales30||0)>0 && r.sisa<=3)
      .sort((a,b)=>a.sisa-b.sisa)
      .slice(0,4)
      .forEach(r => {
        items.push({
          grp:  'stok',
          icon: 'ti-package',
          cls:  r.sisa<=0 ? 'danger' : 'warn',
          title: r.sku_variasi,
          sub:  r.sisa<=0 ? 'Stok habis — perlu restock' : 'Sisa ' + r.sisa + ' pcs — mendekati habis',
          val:  r.sisa<=0 ? '🔴 Habis' : '⚠ ' + r.sisa
        });
      });

    const stokListEl = document.getElementById('dash-kegiatan-stok-list');
    const _kgHtml = arr => arr.map(it =>
      '<div class="dash-kg-item">' +
        '<div class="dash-kg-ic '+it.cls+'"><i class="ti '+it.icon+'"></i></div>' +
        '<div style="min-width:0;flex:1">' +
          '<div class="dash-kg-title" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+it.title+'</div>' +
          '<div class="dash-kg-sub">'+it.sub+'</div>' +
        '</div>' +
        '<div class="dash-kg-val" style="color:'+(it.cls==='danger'?'var(--danger)':'var(--warn)')+'">'+it.val+'</div>' +
      '</div>'
    ).join('');
    const cicilanItems = items.filter(it => it.grp === 'cicilan').slice(0,6);
    const stokItems    = items.filter(it => it.grp === 'stok').slice(0,6);
    listEl.innerHTML = cicilanItems.length
      ? _kgHtml(cicilanItems)
      : '<div class="dash-kg-empty">Tidak ada cicilan mendatang — semua aman 👍</div>';
    if (stokListEl) stokListEl.innerHTML = stokItems.length
      ? _kgHtml(stokItems)
      : '<div class="dash-kg-empty">Tidak ada SKU perlu restock — semua aman 👍</div>';
  } catch(e) {
    console.warn('[KegiatanMendatang]', e);
    listEl.innerHTML = '<div class="dash-kg-empty">Gagal memuat data</div>';
    var _sl = document.getElementById('dash-kegiatan-stok-list');
    if (_sl) _sl.innerHTML = '<div class="dash-kg-empty">Gagal memuat data</div>';
  }
}

async function _dashUpdateBebanVsKas(totalBebanDash) {
  try {
    const [hutangAll, bayarAll, kasAkun, jurnal, shopeeCache] = await Promise.all([
      dbGet('hutang',       '').catch(() => []),
      dbGet('hutang_bayar', '').catch(() => []),
      dbGetAkun(    '').catch(() => []),
      dbGet('jurnal',       '&entitas=eq.usaha').catch(() => []),
      fetch(SUPABASE_URL + '/rest/v1/shopee_finance_cache?select=*&order=fetched_at.desc&limit=1',
        { headers: _headers() }).then(r => r.ok ? r.json() : []).catch(() => [])
    ]);

    // Cicilan hutang aktif
    const totalCicilan = (hutangAll || []).filter(h => {
      const sisa = (h.pokok || 0) - (bayarAll || [])
        .filter(b => b.hutang_id === h.id)
        .reduce((s, b) => s + Number(b.nominal || 0), 0);
      return sisa > 0;
    }).reduce((s, h) => s + (h.cicilan_per_bulan || 0), 0);

    const totalKeluar = (totalBebanDash || 0) + totalCicilan;

    // Kas & Bank dari jurnal
    const kasIds = (kasAkun || [])
      .filter(a => akunIsKas(a))
      .map(a => a.id);
    const saldoKas = (jurnal || []).reduce((s, r) => {
      const n = Number(r.nominal || r.debit || 0);
      if (kasIds.includes(r.akun_debit_id))  return s + n;
      if (kasIds.includes(r.akun_kredit_id)) return s - n;
      return s;
    }, 0);

    const cache  = shopeeCache && shopeeCache.length > 0 ? shopeeCache[0] : null;
    const escrow = cache ? Number(cache.escrow_transit || 0) : 0;
    const totalKas = saldoKas + escrow;

    const isDefisit = totalKas < totalKeluar;
    const selisih   = Math.abs(totalKas - totalKeluar);

    // Update card
    const elDelta = document.getElementById('d-beban-delta');
    if (elDelta) {
      elDelta.textContent = isDefisit
        ? '⚠ Defisit ' + _fmtRp(selisih)
        : '✅ Surplus ' + _fmtRp(selisih);
      elDelta.style.color = isDefisit ? 'var(--danger)' : 'var(--ok)';
    }

    // Expose untuk networth
    window._akData = { totalBeban: totalBebanDash, totalCicilan, totalKeluar, totalKas, isDefisit };
    if (typeof _zdRenderMetricViz === 'function' && window._zdMetricData) _zdRenderMetricViz(window._zdMetricData);

  } catch(e) { console.warn('[BebanVsKas]', e); }
}

// ═══════════════════════════════════════════════════════════
// DASHBOARD SWIPE PAIRS — portrait only, landscape/laptop skip
// ═══════════════════════════════════════════════════════════
(function() {
  function initSwipePairNw(pairEl) {
    var track = pairEl.querySelector('.nw-swipe-track');
    if (!track) return;
    var slides = pairEl.querySelectorAll('.nw-swipe-slide');
    var current = 0;
    var startX = 0, startY = 0, startT = 0, isDragging = false, isHoriz = null;
    var dir = 1;   // +1 maju, -1 mundur. Dibalik otomatis di ujung → gulir 1-2-3-4-3-2-1, tidak stuck
    function step() {
      var n = slides.length;
      if (n < 2) return;
      var nxt = current + dir;
      if (nxt < 0 || nxt >= n) { dir = -dir; nxt = current + dir; }
      goTo(nxt);
    }
    function goTo(idx) {
      if (idx < 0 || idx >= slides.length) return;
      current = idx;
      track.style.transform = 'translateX(-' + (idx * 100) + '%)';
      slides.forEach(function(slide) {
        var dots = slide.querySelectorAll('.nw-dot');
        dots.forEach(function(d, j) { d.classList.toggle('active', j === idx); });
      });
    }
    track.addEventListener('touchstart', function(e) {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      startT = Date.now();
      isDragging = true;
      isHoriz = null;
    }, { passive: true });
    track.addEventListener('touchmove', function(e) {
      if (!isDragging) return;
      var dx = e.touches[0].clientX - startX;
      var dy = e.touches[0].clientY - startY;
      // Tentukan arah hanya sekali, setelah minimal 4px gerakan
      if (isHoriz === null && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
        isHoriz = Math.abs(dx) > Math.abs(dy);
      }
      if (isHoriz) e.preventDefault();
    }, { passive: false });
    track.addEventListener('touchend', function(e) {
      if (!isDragging) return;
      isDragging = false;
      if (!isHoriz) return;
      var dx = e.changedTouches[0].clientX - startX;
      var dt = Date.now() - startT;
      // Threshold: 40px atau velocity > 0.3px/ms
      var isFlick = Math.abs(dx) / Math.max(dt, 1) > 0.3;
      if (dx < -40 || (isFlick && dx < 0) || dx > 40 || (isFlick && dx > 0)) step();
    }, { passive: true });
    track.addEventListener('touchcancel', function() { isDragging = false; isHoriz = null; }, { passive: true });
  }

  function initSwipePair(pairEl) {
    var track = pairEl.querySelector('.db-swipe-track');
    if (!track) return;
    var slides = pairEl.querySelectorAll('.db-swipe-slide');
    var current = 0;
    var startX = 0, startY = 0, startT = 0, isDragging = false, isHoriz = null;

    function goTo(idx) {
      if (idx < 0 || idx >= slides.length) return;
      current = idx;
      track.style.transform = 'translateX(-' + (idx * 100) + '%)';
      slides.forEach(function(slide) {
        var dots = slide.querySelectorAll('.db-dot');
        dots.forEach(function(d, j) { d.classList.toggle('active', j === idx); });
      });
    }

    track.addEventListener('touchstart', function(e) {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      startT = Date.now();
      isDragging = true;
      isHoriz = null;
    }, { passive: true });

    track.addEventListener('touchmove', function(e) {
      if (!isDragging) return;
      var dx = e.touches[0].clientX - startX;
      var dy = e.touches[0].clientY - startY;
      // Tentukan arah hanya sekali, setelah minimal 4px
      if (isHoriz === null && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
        isHoriz = Math.abs(dx) > Math.abs(dy);
      }
      if (isHoriz) e.preventDefault();
    }, { passive: false });

    track.addEventListener('touchend', function(e) {
      if (!isDragging) return;
      isDragging = false;
      if (!isHoriz) return;
      var dx = e.changedTouches[0].clientX - startX;
      var dt = Date.now() - startT;
      var isFlick = Math.abs(dx) / Math.max(dt, 1) > 0.3;
      if ((dx < -40 || (isFlick && dx < 0)) && current < slides.length - 1) goTo(current + 1);
      else if ((dx > 40 || (isFlick && dx > 0)) && current > 0) goTo(current - 1);
    }, { passive: true });

    track.addEventListener('touchcancel', function() { isDragging = false; isHoriz = null; }, { passive: true });

    // Dot click
    pairEl.querySelectorAll('.db-dot').forEach(function(dot, idx2) {
      dot.addEventListener('click', function() {
        var allDots = Array.from(pairEl.querySelectorAll('.db-swipe-slide:first-child .db-dot'));
        var i = allDots.indexOf(dot);
        if (i >= 0) goTo(i);
        else goTo(idx2 % slides.length);
      });
    });
  }

  // ── Carousel metrik HP: 1 kartu/halaman, loop tanpa ujung (1-2-3-4-1-2-3-4) ──
  // Tanpa klon (ID canvas tetap unik): DOM diputar — kartu aktif selalu di posisi ke-2
  // [kiri, AKTIF, kanan, sisa]; selesai animasi, node paling depan/belakang dipindah lalu
  // transform di-reset diam-diam ke -100%.
  function zdCarSetup(car, o) {
    o = o || {};
    var track = car.querySelector(o.track || '.zd-car-track');
    if (!track || car._zdOn) return;
    car._zdOn = true;
    var cards = Array.prototype.slice.call(track.children);
    var n = cards.length, cur = 0, busy = false;
    var dots = (o.dotRoot ? document : car).querySelectorAll(o.dot || '.zd-car-dots i');
    var dotCls = o.cls || 'on';
    var startX = 0, startY = 0, startT = 0, dragging = false, isHoriz = null, dx = 0;
    track.insertBefore(track.lastElementChild, track.firstElementChild); // aktif = kartu #1 di posisi ke-2
    track.classList.add('zd-nodrag-anim');
    track.style.transform = 'translateX(-100%)';
    void track.offsetWidth;
    track.classList.remove('zd-nodrag-anim');
    function paintDots() { dots.forEach(function(d, k) { d.classList.toggle(dotCls, (k % n) === cur); }); }
    function snap(anim) {
      track.classList.toggle('zd-nodrag-anim', !anim);
      track.style.transform = 'translateX(-100%)';
    }
    function step(dir) { // dir=+1 → kartu berikutnya, -1 → sebelumnya
      if (busy) return;
      busy = true;
      track.classList.remove('zd-nodrag-anim');
      track.style.transform = 'translateX(' + (dir > 0 ? '-200%' : '0%') + ')';
      var done = false;
      function fin() {
        if (done) return; done = true;
        track.removeEventListener('transitionend', fin);
        track.classList.add('zd-nodrag-anim');
        if (dir > 0) track.appendChild(track.firstElementChild);
        else track.insertBefore(track.lastElementChild, track.firstElementChild);
        track.style.transform = 'translateX(-100%)';
        void track.offsetWidth; // paksa reflow sebelum animasi dinyalakan lagi
        track.classList.remove('zd-nodrag-anim');
        cur = (cur + dir + n) % n; paintDots(); busy = false;
      }
      track.addEventListener('transitionend', fin);
      setTimeout(fin, 400);
    }
    track.addEventListener('touchstart', function(e) {
      if (busy) return;
      startX = e.touches[0].clientX; startY = e.touches[0].clientY; startT = Date.now();
      dragging = true; isHoriz = null; dx = 0;
    }, { passive: true });
    track.addEventListener('touchmove', function(e) {
      if (!dragging) return;
      dx = e.touches[0].clientX - startX;
      var dy = e.touches[0].clientY - startY;
      if (isHoriz === null && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) isHoriz = Math.abs(dx) > Math.abs(dy);
      if (isHoriz) {
        e.preventDefault();
        track.classList.add('zd-nodrag-anim');
        track.style.transform = 'translateX(calc(-100% + ' + dx + 'px))';
      }
    }, { passive: false });
    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      if (!isHoriz) return;
      var moved = e.changedTouches ? e.changedTouches[0].clientX - startX : dx;
      var flick = Math.abs(moved) / Math.max(Date.now() - startT, 1) > 0.3;
      if (moved < -40 || (flick && moved < 0)) step(1);
      else if (moved > 40 || (flick && moved > 0)) step(-1);
      else snap(true);
    }
    track.addEventListener('touchend', endDrag, { passive: true });
    track.addEventListener('touchcancel', function() { dragging = false; isHoriz = null; snap(true); }, { passive: true });
  }
  // Balik ke urutan asli + grid biasa kalau layar melebar (>=768px)
  function zdCarTeardown(car) {
    if (!car._zdOn) return;
    var track = car.querySelector('.zd-car-track');
    var cards = Array.prototype.slice.call(track.children).sort(function(a, b) {
      return (+a.getAttribute('data-zd-i')) - (+b.getAttribute('data-zd-i'));
    });
    cards.forEach(function(c) { track.appendChild(c); });
    track.style.transform = ''; track.classList.remove('zd-nodrag-anim');
    var dots = car.querySelectorAll('.zd-car-dots i');
    dots.forEach(function(d, i) { d.classList.toggle('on', i === 0); });
    // handler lama tetap menempel di track; buang dengan mengganti node
    var fresh = track.cloneNode(false);
    while (track.firstChild) fresh.appendChild(track.firstChild);
    track.parentNode.replaceChild(fresh, track);
    car._zdOn = false;
  }
  function zdCarAll() {
    document.querySelectorAll('.zd-car').forEach(function(car) {
      if (window.innerWidth < 768) zdCarSetup(car); else zdCarTeardown(car);
    });
  }
  var _zdCarRz;
  window.addEventListener('resize', function() { clearTimeout(_zdCarRz); _zdCarRz = setTimeout(zdCarAll, 200); });

  // Header kartu kecil: [ikon + judul] di kiri · [nilai IDR] di kanan · garis tebal di bawah header.
  // Grup nilai = pembungkus flex bila ada (mis. Order: qty + pcs + omset), kalau tidak ya .m-value itu sendiri.
  function _zdHoistValues() {
    document.querySelectorAll('#dash-metrics .metric.zd-m').forEach(function(card) {
      if (card.dataset.zdHoisted) return;
      var side = card.querySelector('.zd-m-side');
      var body = card.querySelector('.zd-m-body');
      var mv   = side && side.querySelector('.m-value');
      if (!mv || !body) return;
      var grp = (mv.parentElement && mv.parentElement !== side) ? mv.parentElement : mv;
      var head  = document.createElement('div'); head.className = 'zd-m-head';
      var left  = document.createElement('div'); left.className = 'zd-m-left';
      var right = document.createElement('div'); right.className = 'zd-m-val';
      var label = card.querySelector(':scope > .m-label');
      var doodle = card.querySelector(':scope > .doodle');
      if (label)  left.appendChild(label);
      if (doodle) left.appendChild(doodle);
      right.appendChild(grp);
      head.appendChild(left);
      head.appendChild(right);
      card.insertBefore(head, body);
      card.dataset.zdHoisted = '1';
    });
  }
  function initAllSwipes() {
    _zdHoistValues();
    zdCarAll();
    if (window.innerWidth >= 768) return;
    // Init db-swipe-pair — guard: skip kalau sudah pernah di-init
    document.querySelectorAll('.db-swipe-pair').forEach(function(pair) {
      if (pair._swipeInited) return;
      pair._swipeInited = true;
      initSwipePair(pair);
    });
    // Init nw-swipe-container (Net Worth + Beban + Income + Kecepatan Kas)
    var nwCont = document.getElementById('nw-swipe-container');
    if (nwCont && !nwCont._swipeInited) {
      nwCont._swipeInited = true;
      if (window.matchMedia && window.matchMedia('(max-width: 767px)').matches) {
        zdCarSetup(nwCont, { track: '.nw-swipe-track', dot: '#nw-dots-out .nw-dot', cls: 'active', dotRoot: true });
      } else {
        initSwipePairNw(nwCont);
      }
    }
  }

  // Init setelah dashboard render
  document.addEventListener('DOMContentLoaded', function() {
    setTimeout(initAllSwipes, 400);
  });
  // Re-init kalau dashboard direload
  document.addEventListener('zenot:dashboard-rendered', function() {
    setTimeout(initAllSwipes, 200);
  });
  window.dbSwipeInit = initAllSwipes;
})();

// ═══════════════════════════════════════════════════════════
// KECEPATAN KAS (7 Okt 2026) — badge Lambat / Sedang / Cepat di Dashboard
// tab Ringkasan + rincian di tab Stok & Supplier (tracker batch reseller)
// dan tab Keuangan (kewajiban supplier 14 hari).
//
// Aturan yang disepakati: "terburuk menang" — badge ngikutin indikator
// terburuk, dan alasannya ditampilkan.
//   Indikator 1 — Kecukupan kas 14 hari:
//       (saldo Kas & Bank + escrow Shopee) ÷ kewajiban supplier yang jatuh
//       tempo ≤ 14 hari ke depan (yang sudah lewat tempo ikut dihitung).
//   Indikator 2 — Tracker batch reseller (aturan hari ke-9):
//       tiap bon PO yang barangnya sudah diterima & masih ada sisa hutang,
//       minimal 50% modalnya sudah laku di hari ke-9 sejak barang jadi.
//
// Aturan tempo (dari user): Dropship = bayar tiap hari Sabtu. Reseller (PO) =
// bayar 50% saat barang jadi (diterima), sisanya tempo 14 hari. Aturan ini
// dianggap sama untuk SEMUA supplier reseller (H SOLAH, MAGRA, dst) sampai
// ada pengecualian — isi ZD_KAS_CFG.supplierTempo bila ada yang beda.
//
// Sumber data: hutang_supplier, hutang_bon, hutang_pembayaran,
// hutang_bon_item, hutang_barang, produk, shopee_finance_cache, plus
// _dashStokData (sisa stok) & window._dashKasAkunMap/_dashJurnalAllData
// (saldo kas) yang SUDAH dibangun loadDashboard. TIDAK ada tabel/kolom baru.
// Sengaja TIDAK menulis ke database sama sekali (read-only).
//
// ── REVISI 7 Okt 2026 (rumus Kecepatan Kas jadi perbandingan kas vs SEMUA kebutuhan) ──
//   Kas      = saldo Kas & Bank SAJA. Escrow Shopee TIDAK dihitung (dana di jalan,
//              bisa batal/retur) — hanya ditampilkan sebagai info.
//   Kebutuhan 14 hari = supplier (dropship + PO) + cicilan hutang yang jatuh tempo
//              ≤14 hari dan belum dibayar + sisa anggaran Beban Operasional bulan ini
//              yang belum terealisasi.
//   Cicilan  : tabel `hutang` (cicilan_per_bulan/cicilan_nominal, tgl_cicilan, bln_cicilan
//              utk tahunan, akun_kwj_id). Sudah dibayar = debit ke akun kewajiban itu di
//              jurnal bulan berjalan (hutang_bayar TIDAK dipakai: kode sekarang tidak
//              mengisinya). Cicilan dibatasi saldo kewajiban akunnya (saldo ≤0 = lunas).
//   Operasional : kas_anggaran bulan ini (fallback bulan terakhir yang ada, sama dgn
//              Dashboard) per akun beban, sub_kelompok HPP/Beban Produksi dikecualikan
//              (sama dgn Beban Operasional Dashboard); sisa = max(0, anggaran − realisasi
//              jurnal bulan ini). Akun kewajiban di anggaran TIDAK dihitung di sini
//              (sudah lewat cicilan hutang, supaya tidak dobel).
// Sengaja belum ada: angka "hari dana tertahan di Shopee" (escrow ÷ omset
// harian) — shopee_finance_cache cuma 1 baris terakhir (1 toko) sedangkan
// omset dari semua channel, jadi angkanya menyesatkan. Escrow tetap ikut
// dihitung sebagai kas yang akan masuk di indikator 1.
// ═══════════════════════════════════════════════════════════
var ZD_KAS_CFG = {
  horizonHari:     14,    // jendela kewajiban yang dihitung
  resellerTempo:   14,    // hari tempo sisa pembayaran reseller (sejak barang diterima)
  resellerDpPct:   0.5,   // porsi yang dibayar saat barang jadi
  supplierTempo:   {},    // override per nama supplier UPPERCASE, mis. { 'MAGRA': { tempo: 7, dpPct: 0.5 } }
  covHijau:        1.5,   // kecukupan kas ≥ ini = hijau
  covKuning:       1.0,   // ≥ ini = kuning, di bawahnya merah
  targetHari:      9,     // titik cek tracker batch (14 hari tempo − 5 hari dana Shopee cair)
  targetPct:       0.5,   // minimal porsi modal batch yang sudah laku di hari target
  graceHari:       3,     // 3 hari pertama batch tidak pernah merah
  trackerWindow:   60     // bon diterima > N hari lalu hanya dihitung kalau masih ada sisa hutang
};

var _zdKasRunning = false;
var _zdKasPending = false;
var _zdKasData    = null;

function _zdKasEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _zdKasParse(s) {
  var p = String(s || '').slice(0, 10).split('-');
  if (p.length < 3) return null;
  var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]), 12, 0, 0);
  return isNaN(d.getTime()) ? null : d;
}
function _zdKasAddDays(s, n) {
  var d = _zdKasParse(s);
  if (!d) return null;
  d.setDate(d.getDate() + n);
  return _localDateStr(d);
}
function _zdKasDiffDays(a, b) {   // b − a (hari)
  var da = _zdKasParse(a), db = _zdKasParse(b);
  if (!da || !db) return 0;
  return Math.round((db.getTime() - da.getTime()) / 86400000);
}
function _zdKasSabtuOnOrAfter(s) {   // Sabtu pertama pada/setelah tanggal s
  var d = _zdKasParse(s);
  if (!d) return null;
  d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7));
  return _localDateStr(d);
}
function _zdKasTglPendek(s) {
  var d = _zdKasParse(s);
  if (!d) return '—';
  var bln = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  return d.getDate() + ' ' + bln[d.getMonth()];
}
function _zdKasPctTxt(x) { return Math.round((x || 0) * 100) + '%'; }
function _zdKasRank(st) { return st === 'merah' ? 2 : st === 'kuning' ? 1 : 0; }
function _zdKasWorst(a, b) { return _zdKasRank(b) > _zdKasRank(a) ? b : a; }

// Status 1 batch: di hari target minimal targetPct; sebelum itu dibandingkan
// target linear (targetPct × hari/targetHari). Hari awal (grace) tidak pernah merah.
function _zdKasStatusBatch(hari, pct) {
  var C = ZD_KAS_CFG;
  var h = Math.max(0, hari);
  if (h >= C.targetHari) {
    if (pct >= C.targetPct) return 'hijau';
    if (pct >= C.targetPct * 0.7) return 'kuning';
    return 'merah';
  }
  var need = C.targetPct * h / C.targetHari;
  if (pct >= need) return 'hijau';
  if (h < C.graceHari) return 'kuning';
  if (pct >= need * 0.6) return 'kuning';
  return 'merah';
}
function _zdKasTargetBatch(hari) {
  var C = ZD_KAS_CFG;
  var h = Math.max(0, hari);
  return C.targetPct * Math.min(h, C.targetHari) / C.targetHari;
}

// Cicilan hutang yang jatuh tempo ≤ horizon & belum dibayar. Return { items, tanpaTgl, tanpaAkun }.
function _zdKasCicilan(hutangRows, akunMap, jr, today, horizon) {
  var out = { items: [], tanpaTgl: 0, tanpaAkun: 0 };
  var saldo = {}, bayarBln = {};
  jr.forEach(function(r) {
    var aD = akunMap[r.akun_debit_id], aK = akunMap[r.akun_kredit_id];
    if (aD && aD.kelompok === 'kewajiban') {
      var nd = Number(r.nominal || r.debit || 0);
      saldo[aD.id] = (saldo[aD.id] || 0) - nd;
      var kd = aD.id + '|' + String(r.tanggal || '').slice(0, 7);
      bayarBln[kd] = (bayarBln[kd] || 0) + nd;
    }
    if (aK && aK.kelompok === 'kewajiban') saldo[aK.id] = (saldo[aK.id] || 0) + Number(r.nominal || r.kredit || 0);
  });
  var tY = Number(today.slice(0, 4)), tM = Number(today.slice(5, 7));
  (hutangRows || []).forEach(function(h) {
    var tahunan = h.frekuensi === 'tahunan';
    var nominal = tahunan ? (Number(h.cicilan_nominal) || 0) : (Number(h.cicilan_per_bulan) || 0);
    if (!(nominal > 0)) return;
    var tgl = parseInt(h.tgl_cicilan, 10);
    var bln = parseInt(h.bln_cicilan, 10);
    if (!tgl || (tahunan && !bln)) { out.tanpaTgl++; return; }
    var akun = (h.akun_kwj_id != null && akunMap[h.akun_kwj_id]) ? akunMap[h.akun_kwj_id] : null;
    var adaItem = false;
    if (akun && (saldo[akun.id] || 0) <= 0) return;                 // saldo kewajiban ≤ 0 → sudah lunas
    var left = akun ? saldo[akun.id] : Infinity;
    for (var off = 0; off <= 1; off++) {
      var base = new Date(tY, tM - 1 + off, 1, 12, 0, 0);
      if (tahunan && (base.getMonth() + 1) !== bln) continue;
      var hari = Math.min(tgl, new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate());
      var ymStr = _localDateStr(base).slice(0, 7);
      var due = ymStr + '-' + String(hari).padStart(2, '0');
      if (due > horizon) continue;                                    // hanya yang jatuh tempo dalam jendela
      var paid = akun ? (bayarBln[akun.id + '|' + ymStr] || 0) : 0;
      var need = Math.min(Math.max(0, nominal - paid), left);
      if (!(need > 0)) continue;
      left -= need;
      if (akun) saldo[akun.id] = left;
      out.items.push({ tgl: due, amt: need, sup: String(h.kreditur || 'HUTANG').toUpperCase(), bonId: null, jenis: 'cicilan',
        label: 'Cicilan · tgl ' + hari });
      adaItem = true;
    }
    if (!akun && adaItem) out.tanpaAkun++;                              // hanya dilaporkan kalau memang ikut terhitung
  });
  return out;
}

// Sisa anggaran Beban Operasional bulan ini yang belum terealisasi.
function _zdKasOperasional(anggaranRows, akunMap, jr, ym) {
  var real = {}, priveReal = 0;
  jr.forEach(function(r) {
    if (String(r.tanggal || '').slice(0, 7) !== ym) return;
    var aD = akunMap[r.akun_debit_id];
    if (aD && aD.kelompok === 'beban') real[aD.id] = (real[aD.id] || 0) + Number(r.nominal || r.debit || 0);
    if (aD && aD.peran === 'prive') priveReal += Number(r.nominal || r.debit || 0);   // 5 Nov 2026: pengeluaran pribadi tercatat sebagai Prive di buku usaha
  });
  var sisa = 0, anggaran = 0, angPribadi = 0;
  (anggaranRows || []).forEach(function(a) {
    var ak = akunMap[a.akun_id];
    if (!ak || ak.kelompok !== 'beban' || akunIsBiayaPokok(ak)) return;
    var ang = Number(a.nominal) || 0;
    anggaran += ang;
    if (ak.entitas === 'pribadi') { angPribadi += ang; return; }   // anggaran akun pribadi = anggaran Prive: sisanya = total anggaran − Prive bulan ini
    sisa += Math.max(0, ang - (real[ak.id] || 0));
  });
  sisa += Math.max(0, angPribadi - priveReal);
  return { sisa: sisa, anggaran: anggaran };
}

async function _zdKasHitung() {
  var C       = ZD_KAS_CFG;
  var today   = _localDateStr();
  var horizon = _zdKasAddDays(today, C.horizonHari);
  var winFrom = _zdKasAddDays(today, -C.trackerWindow);
  var sabtuIni = _zdKasSabtuOnOrAfter(today);

  // ── 1) Data dasar (semua kecil; bon dibatasi yang masih relevan) ──
  var base = await Promise.all([
    dbGet('hutang_supplier', ''),
    dbGet('hutang_bon', '&or=(status.is.null,status.neq.lunas)'),
    dbGet('hutang_bon', '&mode_beli=eq.po&is_po=eq.false&tgl_diterima=gte.' + winFrom).catch(function() { return []; }),
    dbGet('hutang_barang', ''),
    dbGet('produk', '&select=id,sku_variasi'),
    fetch(SUPABASE_URL + '/rest/v1/shopee_finance_cache?select=*&order=fetched_at.desc&limit=1', { headers: _headers() })
      .then(function(r) { return r.ok ? r.json() : null; }).catch(function() { return null; }),
    dbGet('hutang', '').catch(function() { return []; }),
    dbGet('kas_anggaran', '&bulan=eq.' + today.slice(0, 7)).catch(function() { return []; })
  ]);
  var supRows = base[0] || [], barangRows = base[3] || [], produkRows = base[4] || [];
  var shopeeRows = base[5];
  var hutangRows = base[6] || [];
  var anggaranRows = base[7] || [];
  var anggaranBulan = today.slice(0, 7);
  if (!anggaranRows.length) {          // sama dgn Dashboard: bulan ini belum ada anggaran → pakai bulan terakhir yang ada
    var angAll = await dbGet('kas_anggaran', '&order=bulan.desc').catch(function() { return []; });
    if (angAll && angAll.length) {
      anggaranBulan = angAll[0].bulan;
      anggaranRows = angAll.filter(function(a) { return a.bulan === anggaranBulan; });
    }
  }

  var bonMap = {};
  (base[1] || []).forEach(function(b) { bonMap[b.id] = b; });
  (base[2] || []).forEach(function(b) { if (!bonMap[b.id]) bonMap[b.id] = b; });
  var bons = Object.keys(bonMap).map(function(k) { return bonMap[k]; });
  var ids  = bons.map(function(b) { return b.id; });

  // ── 2) Pembayaran per bon ──
  var payMap = {};
  if (ids.length) {
    var pays = await dbGet('hutang_pembayaran', '&bon_id=in.(' + ids.join(',') + ')');
    (pays || []).forEach(function(p) { payMap[p.bon_id] = (payMap[p.bon_id] || 0) + (Number(p.nominal) || 0); });
  }

  var supMap = {};
  supRows.forEach(function(s) { supMap[s.id] = s; });

  // ── 3) Kas: saldo Kas & Bank (rumus sama dgn kartu Saldo Kas) + escrow Shopee ──
  var akunMap = window._dashKasAkunMap || {};
  var jr      = window._dashJurnalAllData || [];
  var kMasuk = 0, kKeluar = 0;
  jr.forEach(function(r) {
    var aD = akunMap[r.akun_debit_id], aK = akunMap[r.akun_kredit_id];
    var isD = aD && akunIsKas(aD);
    var isK = aK && akunIsKas(aK);
    if (isD) kMasuk  += Number(r.nominal || r.debit  || 0);
    if (isK) kKeluar += Number(r.nominal || r.kredit || 0);
  });
  var saldoKas = kMasuk - kKeluar;
  var escrow   = (shopeeRows && shopeeRows.length) ? (Number(shopeeRows[0].escrow_transit) || 0) : 0;
  var escrowLive = !!(shopeeRows && shopeeRows.length);
  var kasTotal = Math.max(0, saldoKas);   // 7 Okt 2026: escrow TIDAK dihitung (dana di jalan, bisa batal) — hanya info
  var _nwKas = document.getElementById('nw-saldokas');
  if (_nwKas) _nwKas.textContent = _fmtRp(kasTotal);   // Saldo Kas di Net Worth = nilai yang sama dgn Kecepatan Kas

  // ── 4) Kewajiban per bon ──
  var obligations = [];     // {tgl, amt, sup, bonId, jenis, label}
  var poBelumJadi = { n: 0, sisa: 0 };
  var diLuarAturan = { n: 0, sisa: 0 };
  var fallbackTgl = 0;
  var batches = [];          // PO reseller sudah diterima (kandidat tracker)

  bons.forEach(function(b) {
    var sup    = supMap[b.supplier_id] || null;
    var nama   = sup ? String(sup.nama || '').toUpperCase() : ('SUPPLIER #' + b.supplier_id);
    var total  = Number(b.total) || 0;
    var bayar  = payMap[b.id] || 0;
    var sisa   = Math.max(0, total - bayar);
    // mode_beli kosong (bon lama): supplier reseller murni dianggap PO, selain itu dropship
    var mode   = b.mode_beli === 'po' ? 'po'
               : (b.mode_beli === 'dropship' ? 'dropship'
               : ((sup && sup.is_reseller && !sup.is_dropship) ? 'po' : 'dropship'));
    var ov     = C.supplierTempo[nama] || {};
    var tempo  = ov.tempo != null ? ov.tempo : C.resellerTempo;
    var dpPct  = ov.dpPct != null ? ov.dpPct : C.resellerDpPct;

    if (sup && sup.is_produksi_sendiri) {
      if (sisa > 0) { diLuarAturan.n++; diLuarAturan.sisa += sisa; }
      return;
    }

    if (mode === 'po') {
      if (b.is_po === true) {                       // barang belum jadi → belum ada uang keluar
        if (sisa > 0) { poBelumJadi.n++; poBelumJadi.sisa += sisa; }
        return;
      }
      var tgl = b.tgl_diterima || null;
      if (!tgl) { tgl = String(b.tanggal || '').slice(0, 10); fallbackTgl++; }
      tgl = String(tgl).slice(0, 10);
      if (sisa > 0) {
        var dpNeed = Math.min(sisa, Math.max(0, Math.round(total * dpPct) - bayar));
        var rest   = sisa - dpNeed;
        if (dpNeed > 0) obligations.push({ tgl: tgl, amt: dpNeed, sup: nama, bonId: b.id, jenis: 'dp',
          label: 'DP ' + Math.round(dpPct * 100) + '% · barang jadi ' + _zdKasTglPendek(tgl) });
        if (rest > 0)   obligations.push({ tgl: _zdKasAddDays(tgl, tempo), amt: rest, sup: nama, bonId: b.id, jenis: 'sisa',
          label: 'Sisa · tempo ' + tempo + ' hari' });
      }
      batches.push({ bon: b, sup: nama, tgl: tgl, sisaHutang: sisa, tempoTgl: _zdKasAddDays(tgl, tempo) });
      return;
    }

    // dropship → dibayar tiap Sabtu (Sabtu pertama pada/setelah tanggal bon)
    if (sisa > 0) {
      var sab = _zdKasSabtuOnOrAfter(String(b.tanggal || '').slice(0, 10));
      if (!sab) { diLuarAturan.n++; diLuarAturan.sisa += sisa; return; }
      obligations.push({ tgl: sab, amt: sisa, sup: nama, bonId: b.id, jenis: 'dropship',
        label: 'Dropship · bayar Sabtu ' + _zdKasTglPendek(sab) });
    }
  });

  // ── 4b) Cicilan hutang + sisa operasional (7 Okt 2026) ──
  var cic = _zdKasCicilan(hutangRows, akunMap, jr, today, horizon);
  cic.items.forEach(function(o) { obligations.push(o); });
  var ops = _zdKasOperasional(anggaranRows, akunMap, jr, today.slice(0, 7));
  // Operasional 14 hari = sisa anggaran ÷ sisa hari bulan (termasuk hari ini) × 14 hari, tidak lebih dari sisa anggaran.
  var _td = new Date(today + 'T00:00:00');
  var sisaHariBulan = new Date(_td.getFullYear(), _td.getMonth() + 1, 0).getDate() - _td.getDate() + 1;
  var opsProrata = ops.sisa > 0 ? Math.min(ops.sisa, Math.round(ops.sisa / sisaHariBulan * C.horizonHari)) : 0;
  if (opsProrata > 0) obligations.push({ tgl: today, amt: opsProrata, sup: 'OPERASIONAL', bonId: null, jenis: 'operasional',
    label: 'Operasional ' + C.horizonHari + ' hari (sisa anggaran ÷ ' + sisaHariBulan + ' hari × ' + C.horizonHari + ')' });

  var due14 = obligations.filter(function(o) { return o.tgl && o.tgl <= horizon; });
  var butuh14   = due14.reduce(function(s, o) { return s + o.amt; }, 0);
  var terlambat = due14.filter(function(o) { return o.tgl < today; }).reduce(function(s, o) { return s + o.amt; }, 0);
  var butuhSabtu = obligations.filter(function(o) { return o.jenis === 'dropship' && o.tgl <= sabtuIni; })
    .reduce(function(s, o) { return s + o.amt; }, 0);
  // Rincian per jenis (8 Okt 2026): dashboard harus jelas ANGKA ITU PUNYA SIAPA —
  // dropship (bayar Sabtu) vs PO reseller (DP saat barang jadi + sisa tempo 14 hari).
  function _sumJ(arr) { return arr.reduce(function(s, o) { return s + o.amt; }, 0); }
  var isDrop     = function(o) { return o.jenis === 'dropship'; };
  var isPo       = function(o) { return o.jenis === 'dp' || o.jenis === 'sisa'; };
  var isCic      = function(o) { return o.jenis === 'cicilan'; };
  var isOps      = function(o) { return o.jenis === 'operasional'; };
  var isLate     = function(o) { return o.tgl < today; };
  var butuhDrop14 = _sumJ(due14.filter(isDrop));
  var butuhPo14   = _sumJ(due14.filter(isPo));
  var butuhCic14  = _sumJ(due14.filter(isCic));
  var butuhOps14  = _sumJ(due14.filter(isOps));
  var lateDrop    = _sumJ(due14.filter(function(o) { return isDrop(o) && isLate(o); }));
  var latePo      = _sumJ(due14.filter(function(o) { return isPo(o) && isLate(o); }));
  var lateCic     = _sumJ(due14.filter(function(o) { return isCic(o) && isLate(o); }));
  var lateNames   = [];
  due14.filter(isLate).forEach(function(o) { if (lateNames.indexOf(o.sup) < 0) lateNames.push(o.sup); });

  var rasio = butuh14 > 0 ? kasTotal / butuh14 : null;
  var covStatus = rasio == null ? 'hijau' : (rasio >= C.covHijau ? 'hijau' : (rasio >= C.covKuning ? 'kuning' : 'merah'));

  // ── 5) Tracker batch reseller (alokasi sisa stok: barang terbaru yang masih ada) ──
  var batchIds = batches.map(function(x) { return x.bon.id; });
  var itemRows = batchIds.length ? await dbGet('hutang_bon_item', '&bon_id=in.(' + batchIds.join(',') + ')') : [];
  var itemsByBon = {};
  (itemRows || []).forEach(function(it) { (itemsByBon[it.bon_id] = itemsByBon[it.bon_id] || []).push(it); });

  var barangMap = {}; barangRows.forEach(function(x) { barangMap[x.id] = x; });
  var produkMap = {}; produkRows.forEach(function(x) { produkMap[x.id] = x; });
  var sisaMap = {};
  (typeof _dashStokData !== 'undefined' ? _dashStokData : []).forEach(function(r) {
    var k = String(r.sku_variasi || '').toUpperCase();
    if (k) sisaMap[k] = Number(r.sisa) || 0;
  });

  var perSku = {};
  batches.forEach(function(bt) {
    bt.items = []; bt.untracked = 0;
    (itemsByBon[bt.bon.id] || []).forEach(function(it) {
      var qty  = it.qty_diterima != null ? Number(it.qty_diterima) : Number(it.qty);
      var cost = (Number(it.harga_satuan) || 0) / 12;     // harga_satuan tersimpan per LUSIN
      var br = barangMap[it.barang_id];
      var pr = br && br.produk_id ? produkMap[br.produk_id] : null;
      var sku = pr && pr.sku_variasi ? String(pr.sku_variasi).toUpperCase() : '';
      if (!(qty > 0)) return;
      if (!sku || sisaMap[sku] === undefined) { bt.untracked++; return; }
      var row = { sku: sku, qty: qty, cost: cost, remain: qty };
      bt.items.push(row);
      (perSku[sku] = perSku[sku] || []).push({ bt: bt, it: row });
    });
  });
  Object.keys(perSku).forEach(function(sku) {
    var arr = perSku[sku].slice().sort(function(x, y) {
      if (y.bt.tgl !== x.bt.tgl) return y.bt.tgl > x.bt.tgl ? 1 : -1;
      return y.bt.bon.id - x.bt.bon.id;
    });
    var R = Math.max(0, sisaMap[sku]);
    arr.forEach(function(e) { var rem = Math.min(R, e.it.qty); e.it.remain = rem; R -= rem; });
  });

  var tracker = [];
  batches.forEach(function(bt) {
    if (bt.sisaHutang <= 0) return;                      // sudah lunas → tidak ada tekanan kas
    var recv = 0, laku = 0;
    bt.items.forEach(function(it) { recv += it.qty * it.cost; laku += (it.qty - it.remain) * it.cost; });
    var hari = Math.max(0, _zdKasDiffDays(bt.tgl, today));
    var pct  = recv > 0 ? laku / recv : null;
    var status = pct == null ? 'kuning' : _zdKasStatusBatch(hari, pct);
    tracker.push({
      bonId: bt.bon.id, sup: bt.sup, tgl: bt.tgl, hari: hari, pct: pct, target: _zdKasTargetBatch(hari),
      status: status, sisaHutang: bt.sisaHutang, tempoTgl: bt.tempoTgl, modalRecv: recv,
      untracked: bt.untracked, tanpaData: pct == null
    });
  });
  tracker.sort(function(a, b) { return _zdKasRank(b.status) - _zdKasRank(a.status) || (a.tgl < b.tgl ? -1 : 1); });

  // ── 6) Status gabungan: terburuk menang + alasan ──
  var signals = [];
  if (rasio != null && covStatus !== 'hijau') {
    signals.push({ st: covStatus, txt: 'Kas ' + _fmtRp(kasTotal) + ' baru ' + (Math.round(rasio * 10) / 10).toString().replace('.', ',') +
      '× kebutuhan ' + C.horizonHari + ' hari (' + _fmtRp(butuh14) + ': supplier ' + _fmtRp(butuhDrop14 + butuhPo14) +
      ' · cicilan ' + _fmtRp(butuhCic14) + ' · operasional ' + _fmtRp(butuhOps14) + ')' });
  }
  tracker.forEach(function(t) {
    if (t.status === 'hijau') return;
    if (t.tanpaData) {
      signals.push({ st: 'kuning', txt: t.sup + ' ' + _zdKasTglPendek(t.tgl) + ': barang belum ter-link ke produk, sell-through tidak bisa dihitung' });
      return;
    }
    signals.push({ st: t.status, txt: t.sup + ' ' + _zdKasTglPendek(t.tgl) + ': hari ke-' + t.hari + ' baru ' + _zdKasPctTxt(t.pct) +
      ' modal laku (target ≥' + _zdKasPctTxt(t.hari >= C.targetHari ? C.targetPct : t.target) + ')' });
  });
  var status = covStatus;
  tracker.forEach(function(t) { status = _zdKasWorst(status, t.status); });
  var top = signals.filter(function(s) { return s.st === status; });
  var reason;
  if (status === 'hijau') {
    reason = butuh14 > 0
      ? 'Kas ' + _fmtRp(kasTotal) + ' cukup menutup kebutuhan ' + C.horizonHari + ' hari (' + _fmtRp(butuh14) + ': supplier ' + _fmtRp(butuhDrop14 + butuhPo14) +
        ' · cicilan ' + _fmtRp(butuhCic14) + ' · operasional ' + _fmtRp(butuhOps14) + ')' + (tracker.length ? ', batch reseller sesuai target.' : '.')
      : 'Tidak ada kewajiban supplier, cicilan, maupun sisa anggaran operasional untuk ' + C.horizonHari + ' hari ke depan.';
  } else {
    // Semua sinyal dengan status terburuk ditulis satu per baris (maks 3) — dulu "(+1 lainnya)"
    // tidak menyebut apa lainnya itu. Baris dipisah \n, ditampilkan lewat white-space:pre-line.
    reason = top.slice(0, 3).map(function(x) { return x.txt + '.'; }).join('\n') +
      (top.length > 3 ? '\n+' + (top.length - 3) + ' sinyal lain, lihat tab Stok & Supplier.' : '');
  }

  return {
    today: today, horizon: horizon, sabtuIni: sabtuIni, status: status, covStatus: covStatus, reason: reason,
    saldoKas: saldoKas, escrow: escrow, escrowLive: escrowLive, kasTotal: kasTotal, sisaKas: kasTotal - butuh14, opsProrata: opsProrata, sisaHariBulan: sisaHariBulan,
    butuh14: butuh14, terlambat: terlambat, butuhSabtu: butuhSabtu, rasio: rasio,
    butuhDrop14: butuhDrop14, butuhPo14: butuhPo14, butuhCic14: butuhCic14, butuhOps14: butuhOps14,
    lateDrop: lateDrop, latePo: latePo, lateCic: lateCic, lateNames: lateNames,
    cicTanpaTgl: cic.tanpaTgl, cicTanpaAkun: cic.tanpaAkun, anggaranBulan: anggaranBulan, opsAnggaran: ops.anggaran,
    obligations: obligations, due14: due14, tracker: tracker,
    poBelumJadi: poBelumJadi, diLuarAturan: diLuarAturan, fallbackTgl: fallbackTgl,
    kasOk: !!(window._dashKasAkunMap && window._dashJurnalAllData)
  };
}

function _zdKasPaint(d) {
  var badge = document.getElementById('zd-kas-badge');
  if (!badge) return;
  var lbl = { hijau: 'Cepat', kuning: 'Sedang', merah: 'Lambat' };
  badge.className = 'nw-slide-value zdk-status ' + d.status;      // teks besar di slot angka, warna ikut status
  badge.textContent = lbl[d.status];

  var covTxt = d.rasio == null ? '—' : (Math.round(d.rasio * 10) / 10).toString().replace('.', ',') + '×';
  var covEl = document.getElementById('zd-kas-cov');
  if (covEl) { covEl.textContent = covTxt; covEl.className = 'zd-kas-l2 zdk-status ' + d.status; }
  var salEl = document.getElementById('zd-kas-saldo');
  if (salEl) {   // header: sisa kas = saldo − kebutuhan 14 hari (negatif = merah)
    var sisaK = d.sisaKas || 0;
    salEl.textContent = (sisaK < 0 ? '\u2212' : '') + _fmtRp(Math.abs(sisaK));
    salEl.style.color = sisaK < 0 ? 'var(--danger)' : 'var(--ok)';
  }
  var subEl = document.getElementById('zd-kas-sub');
  var amanTxt = d.rasio == null ? 'tidak ada kebutuhan kas ' + ZD_KAS_CFG.horizonHari + ' hari'
    : 'Kecukupan kas ' + covTxt + ' · aman ≥ ' + String(ZD_KAS_CFG.covHijau).replace('.', ',') + '×';
  if (subEl) subEl.textContent = amanTxt;                         // sub-line disembunyikan; isinya tampil di bubble (?)
  _zdKasSetReason((d.reason ? d.reason + '\n' : '') + amanTxt);   // alasan + aman lewat ikon (?)
  // Setiap angka diberi keterangan jenisnya (dropship / PO reseller) + siapa yang lewat tempo
  var lateJenis = [];
  if (d.lateDrop > 0) lateJenis.push('dropship');
  if (d.latePo   > 0) lateJenis.push('PO reseller');
  if (d.lateCic  > 0) lateJenis.push('cicilan');
  var lateNm = (d.lateNames || []).slice(0, 3).join(', ') + ((d.lateNames || []).length > 3 ? ' +' + (d.lateNames.length - 3) : '');
  var tiles = [
    { l: 'Kebutuhan ' + ZD_KAS_CFG.horizonHari + ' hari', v: _fmtRp(d.butuh14), c: '',
      s: 'supplier ' + _fmtRp(d.butuhDrop14 + d.butuhPo14) + ' · cicilan ' + _fmtRp(d.butuhCic14) + ' · operasional ' + _fmtRp(d.butuhOps14) }
  ];
  if (d.terlambat > 0) tiles.push({ l: 'Sudah lewat tempo', v: _fmtRp(d.terlambat), c: 'merah',
    s: lateJenis.join(' + ') + ' belum dibayar' + (lateNm ? ' · ' + lateNm : '') });
  tiles.push(
    { l: 'Saldo kas', v: _fmtRp(d.kasTotal), c: '',
      s: d.escrowLive ? 'escrow ' + _fmtRp(d.escrow) + ' belum dihitung' : '' }
  );

  // ── Statistik (tile) Kecepatan Kas ──
  var stEl = document.getElementById('zd-kas-stats');
  if (stEl) {
    stEl.innerHTML = tiles.map(function(t) {
      var vc = t.c === 'merah' ? 'var(--danger)' : t.c === 'hijau' ? 'var(--ok)' : 'var(--ink)';
      return '<div class="zdk-tile"><div class="zdk-tile-l">' + t.l + '</div>' +
        '<div class="zdk-tile-v" style="color:' + vc + '">' + t.v + '</div>' +
        (t.s ? '<div class="zdk-tile-s">' + _zdKasEsc(t.s) + '</div>' : '') + '</div>';
    }).join('');
  }

  // ── Tracker batch reseller ──
  var bl = document.getElementById('zd-kas-batch-list');
  if (bl) {
    if (!d.tracker.length) {
      bl.innerHTML = '<div class="dash-kg-empty">Tidak ada batch reseller yang masih punya sisa hutang.</div>';
    } else {
      bl.innerHTML = d.tracker.map(function(t) {
        var pctW = t.pct == null ? 0 : Math.min(100, Math.round(t.pct * 100));
        var tgtW = Math.min(100, Math.round((t.hari >= ZD_KAS_CFG.targetHari ? ZD_KAS_CFG.targetPct : t.target) * 100));
        return '<div class="zdk-row">' +
          '<div class="zdk-row-top"><div class="zdk-row-nm">' + _zdKasEsc(t.sup) + ' · barang jadi ' + _zdKasTglPendek(t.tgl) +
          '<span class="zdk-row-sub"> · hari ke-' + t.hari + '</span></div>' +
          '<span class="zdk-chip ' + t.status + '">' + (t.status === 'hijau' ? 'Aman' : t.status === 'kuning' ? 'Waspada' : 'Bahaya') + '</span></div>' +
          (t.tanpaData
            ? '<div class="zdk-row-sub">Barang di bon ini belum ter-link ke produk — sell-through tidak bisa dihitung.</div>'
            : '<div class="zdk-bar"><div class="zdk-bar-fill ' + t.status + '" style="width:' + pctW + '%"></div><div class="zdk-bar-tgt" style="left:' + tgtW + '%"></div></div>' +
              '<div class="zdk-row-sub">' + _zdKasPctTxt(t.pct) + ' modal laku · target ' + _zdKasPctTxt(t.hari >= ZD_KAS_CFG.targetHari ? ZD_KAS_CFG.targetPct : t.target) +
              (t.hari >= ZD_KAS_CFG.targetHari ? '' : ' hari ini (' + _zdKasPctTxt(ZD_KAS_CFG.targetPct) + ' di hari ke-' + ZD_KAS_CFG.targetHari + ')') + '</div>') +
          '<div class="zdk-row-sub">Sisa hutang ' + _fmtRp(t.sisaHutang) + ' · jatuh tempo ' + _zdKasTglPendek(t.tempoTgl) +
          (t.untracked > 0 ? ' · ' + t.untracked + ' item belum ter-link' : '') + '</div>' +
        '</div>';
      }).join('');
    }
  }

  // ── Tab Keuangan: kewajiban supplier ──
  var dl = document.getElementById('zd-kas-due-list');
  if (dl) {
    // [14 Nov 2026] Satu baris per SUPPLIER (akun): semua tagihan supplier itu dalam horizon dijumlahkan, bukan per transaksi.
    var rows = _zdKasGroupDue(d.due14, d.today);
    var html = '';
    if (!rows.length) {
      html += '<div class="dash-kg-empty">Tidak ada kewajiban supplier yang jatuh tempo ' + ZD_KAS_CFG.horizonHari + ' hari ke depan.</div>';
    } else {
      html += rows.slice(0, 12).map(function(g) {
        var tempo = g.tglMin === g.tglMax
          ? 'jatuh tempo ' + _zdKasTglPendek(g.tglMin)
          : 'jatuh tempo ' + _zdKasTglPendek(g.tglMin) + ' – ' + _zdKasTglPendek(g.tglMax);
        return '<div class="zdk-row"><div class="zdk-row-top"><div class="zdk-row-nm">' + _zdKasEsc(g.sup) +
          '<span class="zdk-row-sub"> · ' + (g.n > 1 ? g.n + ' tagihan' : '1 tagihan') + '</span></div>' +
          '<div class="zdk-row-amt">' + _fmtRp(g.amt) + '</div></div>' +
          '<div class="zdk-row-sub">' + (g.late ? '<span class="zdk-late">Lewat tempo</span> · ' : '') + _zdKasEsc(g.labels.join(' + ')) + ' · ' + tempo + '</div></div>';
      }).join('');
      if (rows.length > 12) html += '<div class="zdk-row-sub" style="padding-top:6px">+' + (rows.length - 12) + ' supplier lain</div>';
    }
    var notes = [];
    if (d.poBelumJadi.n > 0) notes.push('PO belum jadi: ' + d.poBelumJadi.n + ' bon (' + _fmtRp(d.poBelumJadi.sisa) + '). DP baru jatuh tempo saat barang jadi, belum dihitung.');
    if (d.diLuarAturan.n > 0) notes.push('Di luar aturan tempo: ' + d.diLuarAturan.n + ' bon (' + _fmtRp(d.diLuarAturan.sisa) + '), tidak dihitung.');
    html += notes.map(function(x) { return '<div class="zdk-note">' + _zdKasEsc(x) + '</div>'; }).join('');
    dl.innerHTML = html;
  }

  // ── Kecepatan Kas: rincian kewajiban 14 hari (sumber sama dengan tab Keuangan) ──
  var zl = document.getElementById('zdk-due-list');
  if (zl) {
    var zRows = _zdKasGroupDue(d.due14, d.today);   // [14 Nov 2026] per supplier, sama dengan kartu Kewajiban Supplier di tab Keuangan
    var zMax = 4;
    if (!zRows.length) {
      zl.innerHTML = '<div class="dash-kg-empty">Tidak ada kewajiban jatuh tempo ' + ZD_KAS_CFG.horizonHari + ' hari ke depan.</div>';
    } else {
      zl.innerHTML = zRows.slice(0, zMax).map(function(g) {
        var hari = Math.round((new Date(g.tglMin + 'T00:00:00') - new Date(d.today + 'T00:00:00')) / 86400000);
        var ket  = hari < 0 ? 'lewat tempo' : hari === 0 ? 'hari ini' : hari === 1 ? 'besok' : hari + ' hari lagi';
        var kcls = hari <= 0 ? 'zdk-due-hot' : '';
        var tempo = g.tglMin === g.tglMax ? _zdKasTglPendek(g.tglMin) : _zdKasTglPendek(g.tglMin) + ' – ' + _zdKasTglPendek(g.tglMax);
        return '<div class="zdk-due-row">' +
          '<div class="zdk-due-l"><div class="zdk-due-nm">' + _zdKasEsc(g.sup) + (g.n > 1 ? ' · ' + g.n + ' tagihan' : '') + '</div>' +
          '<div class="zdk-due-sub">' + _zdKasEsc(g.labels.join(' + ')) + ' · jatuh tempo ' + tempo + '</div></div>' +
          '<div class="zdk-due-r"><div class="zdk-due-amt">' + _fmtRp(g.amt) + '</div>' +
          '<div class="zdk-due-ket ' + kcls + '">' + ket + '</div></div></div>';
      }).join('') + (zRows.length > zMax ? '<div class="zdk-due-sub" style="padding-top:4px">+' + (zRows.length - zMax) + ' supplier lain (lihat tab Keuangan)</div>' : '');
    }
  }
}
// Kelompokkan kewajiban per supplier: jumlah nominal, jumlah tagihan, jenis (Dropship / P.O / dst), rentang jatuh tempo, ada yang sudah lewat tempo.
// Urut: jatuh tempo paling awal dulu, lalu nominal terbesar.
function _zdKasGroupDue(list, today) {
  var map = {}, order = [];
  (list || []).forEach(function(o) {
    var k = String(o.sup || '—');
    var g = map[k];
    if (!g) { g = map[k] = { sup: k, amt: 0, n: 0, labels: [], tglMin: o.tgl, tglMax: o.tgl, late: false }; order.push(k); }
    g.amt += Number(o.amt) || 0;
    g.n++;
    if (o.label && g.labels.indexOf(o.label) < 0) g.labels.push(o.label);
    if (o.tgl < g.tglMin) g.tglMin = o.tgl;
    if (o.tgl > g.tglMax) g.tglMax = o.tgl;
    if (o.tgl < today) g.late = true;
  });
  return order.map(function(k) { return map[k]; }).sort(function(a, b) {
    return a.tglMin < b.tglMin ? -1 : a.tglMin > b.tglMin ? 1 : (b.amt - a.amt);
  });
}
// Alasan status disimpan di atribut tombol (?) dan ditampilkan sebagai bubble saat diketuk.
// Bubble tetap sampai diketuk lagi atau diketuk di luar.
function _zdKasSetReason(txt) {
  var btn = document.getElementById('zd-kas-help');
  if (btn) btn.setAttribute('data-reason', txt || '');
}
function _zdKasHintOut(e) {
  var b = document.getElementById('zdk-bubble');
  if (!b) return;
  if (e.target && e.target.closest && e.target.closest('#zd-kas-help')) return;
  if (b.contains(e.target)) return;
  b.remove();
}
function zdKasHint(btn) {
  var old = document.getElementById('zdk-bubble');
  if (old) {
    var same = old._owner === btn;
    old.remove();
    if (same) return;
  }
  var b = document.createElement('div');
  b.id = 'zdk-bubble';
  b.className = 'zdk-bubble';
  b._owner = btn;
  b.textContent = btn.getAttribute('data-reason') || '';
  b.style.cssText = 'position:fixed;z-index:9000;max-width:280px;padding:10px 12px;border-radius:10px;' +
    'background:var(--ink);color:var(--cream);font-size:12px;line-height:1.4;box-shadow:0 6px 18px rgba(0,0,0,.2)';
  document.body.appendChild(b);
  var r = btn.getBoundingClientRect();
  b.style.left = Math.max(8, Math.min(window.innerWidth - 288, r.left - 8)) + 'px';
  b.style.top  = (r.bottom + 6) + 'px';
  if (!window._zdKasHintBound) {
    document.addEventListener('click', _zdKasHintOut);
    window._zdKasHintBound = true;
  }
}
window.zdKasHint = zdKasHint;

function _zdKasPaintError(e) {
  var badge = document.getElementById('zd-kas-badge');
  if (badge) { badge.className = 'nw-slide-value zdk-status'; badge.textContent = 'Tidak tersedia'; }
  var subEl = document.getElementById('zd-kas-sub');
  if (subEl) subEl.textContent = 'gagal dihitung';
  _zdKasSetReason('Gagal menghitung kecepatan kas: ' + (e && e.message ? e.message : e) + '. Tekan Refresh untuk mencoba lagi.');
}

async function zdKasRender() {
  if (_zdKasRunning) { _zdKasPending = true; return; }
  _zdKasRunning = true;
  try {
    var d = await _zdKasHitung();
    _zdKasData = d;
    _zdKasPaint(d);
  } catch (e) {
    console.warn('[KecepatanKas]', e);
    _zdKasPaintError(e);
  } finally {
    _zdKasRunning = false;
    if (_zdKasPending) { _zdKasPending = false; zdKasRender(); }
  }
}
window.zdKasRender = zdKasRender;

(function() {
  if (document.getElementById('zd-kas-style')) return;
  var s = document.createElement('style');
  s.id = 'zd-kas-style';
  s.textContent = [
    '.zdk-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px}',
    '.zdk-badge{display:inline-flex;align-items:center;gap:7px;padding:4px 14px;border-radius:20px;font-weight:700;font-size:15px;background:var(--cream2);color:var(--ink3)}',
    '.zdk-badge.hijau{background:rgba(76,175,80,.16);color:var(--ok)}',
    '.zdk-badge.kuning{background:rgba(255,193,7,.18);color:var(--warn)}',
    '.zdk-badge.merah{background:rgba(224,82,82,.16);color:var(--danger)}',
    '.zdk-dot{width:9px;height:9px;border-radius:50%;background:currentColor;flex-shrink:0}',
    '.zdk-reason{font-size:13px;color:var(--ink2);line-height:1.45;margin-bottom:10px}',
    '.zdk-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}',
    '@media (max-width:760px){.zdk-stats{grid-template-columns:repeat(2,1fr)}}',
    '.zdk-tile{background:var(--cream2);border-radius:8px;padding:8px 10px;min-width:0}',
    '.zdk-tile-l{font-size:11px;color:var(--ink3)}',
    '.zdk-tile-v{font-size:18px;font-weight:700;margin:2px 0;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}',
    '.zdk-tile-v.hijau{color:var(--ok)}.zdk-tile-v.kuning{color:var(--warn)}.zdk-tile-v.merah{color:var(--danger)}',
    '.zdk-tile-s{font-size:11px;color:var(--ink3)}',
    '.zdk-warn{font-size:11px;color:var(--warn);margin-top:8px}',
    '.zdk-link{font-size:12px;color:var(--ink3);cursor:pointer;text-decoration:underline dashed;background:none;border:none;padding:0;font-family:inherit}',
    '.zdk-links{display:flex;gap:14px;flex-wrap:wrap;margin-top:10px}',
    '.zdk-row{padding:8px 0;border-bottom:1px dashed var(--ink4)}',
    '.zdk-row:last-child{border-bottom:none}',
    '.zdk-row-top{display:flex;align-items:center;justify-content:space-between;gap:8px}',
    '.zdk-row-nm{font-size:13px;font-weight:700;min-width:0}',
    '.zdk-row-amt{font-size:13px;font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums}',
    '.zdk-row-sub{font-size:11px;color:var(--ink3);font-weight:400;margin-top:2px}',
    '.zdk-chip{font-size:11px;font-weight:700;padding:2px 9px;border-radius:12px;white-space:nowrap}',
    '.zdk-chip.hijau{background:rgba(76,175,80,.16);color:var(--ok)}',
    '.zdk-chip.kuning{background:rgba(255,193,7,.18);color:var(--warn)}',
    '.zdk-chip.merah{background:rgba(224,82,82,.16);color:var(--danger)}',
    '.zdk-bar{position:relative;height:7px;background:var(--cream4);border-radius:4px;margin:6px 0 2px;overflow:visible}',
    '.zdk-bar-fill{height:100%;border-radius:4px;background:var(--ok)}',
    '.zdk-bar-fill.kuning{background:var(--warn)}.zdk-bar-fill.merah{background:var(--danger)}',
    '.zdk-bar-tgt{position:absolute;top:-3px;width:2px;height:13px;background:var(--ink)}',
    '.zdk-late{color:var(--danger);font-weight:700}',
    '.zdk-note{font-size:11px;color:var(--ink3);margin-top:8px}',
    ':is(#nw-swipe-container, #zd-kas-host) .zdk-status{color:var(--ink3)}',
    ':is(#nw-swipe-container, #zd-kas-host) .zdk-status.hijau{color:var(--ok)}',
    ':is(#nw-swipe-container, #zd-kas-host) .zdk-status.kuning{color:var(--warn)}',
    ':is(#nw-swipe-container, #zd-kas-host) .zdk-status.merah{color:var(--danger)}',
    '.zdk-help{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:50%;border:1px solid var(--ink4);background:transparent;color:var(--ink3);font-size:10px;font-weight:700;line-height:1;padding:0;cursor:pointer;font-family:inherit;text-transform:none;letter-spacing:0;flex-shrink:0}',
    '.zdk-help:hover{color:var(--ink);border-color:var(--ink3)}',
    '.zdk-bubble{white-space:pre-line}',
    '.zdk-bubble{position:fixed;z-index:9999;max-width:min(300px,calc(100vw - 16px));background:#2b2b2b;color:#fff;font-size:12px;line-height:1.45;font-weight:500;padding:9px 12px;border-radius:10px;box-shadow:0 6px 20px rgba(0,0,0,.25);white-space:pre-line;text-transform:none;letter-spacing:0}'
  ].join('\n');
  document.head.appendChild(s);
})();
