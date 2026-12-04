let APP_INFO = null;
const CHARTS = {};
const TAB_RENDERED = { eda: false, evaluate: false, interpret: false };

// Palet klinis terkendali (Anti-Slop: tanpa warna neon generik)
const PALETTE = {
  ink: "#141413",
  muted: "#5C5C57",
  grid: "#EFEFEB",
  teal: "#0F5C5C",
  tealSoft: "rgba(15, 92, 92, 0.14)",
  normal: "#166534",
  normalAlpha: "rgba(22, 101, 52, 0.60)",
  suspect: "#B45309",
  suspectAlpha: "rgba(180, 83, 9, 0.70)",
  pathologic: "#991B1B",
  pathologicAlpha: "rgba(153, 27, 27, 0.75)",
  stone: "#78716C",
};

// Konfigurasi global Chart.js: mutasi properti secara aman (jangan timpa objek internal Chart.js v4)
Chart.defaults.font.family = '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif';
Chart.defaults.font.size = 12;
Chart.defaults.color = PALETTE.muted;
Chart.defaults.borderColor = PALETTE.grid;
Chart.defaults.animation.duration = 320;
Chart.defaults.animation.easing = "easeOutCubic";
if (Chart.defaults.transitions?.resize?.animation) {
  Chart.defaults.transitions.resize.animation.duration = 0;
}
Chart.defaults.interaction.mode = "nearest";
Chart.defaults.interaction.intersect = false;
Chart.defaults.plugins.tooltip.enabled = true;
Chart.defaults.plugins.tooltip.backgroundColor = "#141413";
Chart.defaults.plugins.tooltip.titleColor = "#F7F7F5";
Chart.defaults.plugins.tooltip.bodyColor = "#E4E4DF";
Chart.defaults.plugins.tooltip.padding = 10;
Chart.defaults.plugins.tooltip.cornerRadius = 6;
Chart.defaults.plugins.tooltip.titleFont = { family: '"IBM Plex Mono", monospace', size: 11 };
Chart.defaults.plugins.tooltip.bodyFont = { family: '"IBM Plex Mono", monospace', size: 11 };

const STATUS_STYLE = {
  Normal: {
    cls: "bg-emerald-50/70 border-emerald-300 text-emerald-950",
    tagCls: "bg-emerald-900 text-white",
    desc: "Pola sinyal detak jantung janin berada dalam rentang normal.",
  },
  Suspect: {
    cls: "bg-amber-50/70 border-amber-300 text-amber-950",
    tagCls: "bg-amber-800 text-white",
    desc: "Terdeteksi pola mencurigakan yang memerlukan pemantauan lanjutan.",
  },
  Pathologic: {
    cls: "bg-red-50/70 border-red-300 text-red-950",
    tagCls: "bg-red-900 text-white",
    desc: "Terdeteksi pola patologis berisiko tinggi yang memerlukan evaluasi medis segera.",
  },
};

function createOrReplaceChart(key, canvasId, config) {
  if (CHARTS[key]) CHARTS[key].destroy();
  const ctx = document.getElementById(canvasId).getContext("2d");
  CHARTS[key] = new Chart(ctx, config);
}

// ============================================================================
// NAVIGASI TAB
// ============================================================================
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => {
      b.classList.remove("border-clinical", "text-ink", "font-semibold");
      b.classList.add("border-transparent", "text-muted", "font-medium");
    });
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.add("hidden"));

    btn.classList.remove("border-transparent", "text-muted", "font-medium");
    btn.classList.add("border-clinical", "text-ink", "font-semibold");
    const targetTab = btn.dataset.tab;
    document.getElementById(`tab-${targetTab}`).classList.remove("hidden");

    if (targetTab === "eda" && APP_INFO && !TAB_RENDERED.eda) {
      TAB_RENDERED.eda = true;
      renderEdaTab();
    } else if (targetTab === "evaluate" && APP_INFO && !TAB_RENDERED.evaluate) {
      TAB_RENDERED.evaluate = true;
      renderEvaluationTab();
    } else if (targetTab === "interpret" && APP_INFO && !TAB_RENDERED.interpret) {
      TAB_RENDERED.interpret = true;
      renderInterpretTab();
    } else if (targetTab === "preprocess" && !window.__prepLoaded) {
      runPreprocessing();
    }
  });
});

// ============================================================================
// INISIALISASI
// ============================================================================
async function initApp() {
  const res = await fetch("/api/info");
  APP_INFO = await res.json();

  renderMetaStrip();
  renderFeatureInputs();
  loadPreset("Normal");
}

function renderMetaStrip() {
  const ds = APP_INFO.dataset_summary;
  const tuned = APP_INFO.metrics["Logistic Regression (Tuned)"];
  document.getElementById("meta-strip").innerHTML = `
    <div class="px-4 py-2.5 whitespace-nowrap">
      <span class="block font-mono text-[10px] uppercase tracking-wider text-muted">Sampel Bersih</span>
      <span class="font-mono text-sm font-semibold text-ink tabular-nums">${ds.n_rows.toLocaleString("id-ID")}</span>
    </div>
    <div class="px-4 py-2.5 whitespace-nowrap">
      <span class="block font-mono text-[10px] uppercase tracking-wider text-muted">Split (T/V/U)</span>
      <span class="font-mono text-sm font-semibold text-ink tabular-nums">${ds.n_train}/${ds.n_val || 0}/${ds.n_test}</span>
    </div>
    <div class="px-4 py-2.5 whitespace-nowrap">
      <span class="block font-mono text-[10px] uppercase tracking-wider text-muted">Akurasi Uji</span>
      <span class="font-mono text-sm font-semibold text-ink tabular-nums">${(tuned.accuracy * 100).toFixed(2)}%</span>
    </div>
    <div class="px-4 py-2.5 whitespace-nowrap">
      <span class="block font-mono text-[10px] uppercase tracking-wider text-muted">ROC-AUC</span>
      <span class="font-mono text-sm font-semibold text-clinical tabular-nums">${(tuned.roc_auc_ovr * 100).toFixed(2)}%</span>
    </div>
  `;
}

// ============================================================================
// TAB 01: PREDIKSI INTERAKTIF
// ============================================================================
function renderFeatureInputs() {
  const container = document.getElementById("feature-inputs");
  container.innerHTML = APP_INFO.feature_cols.map((col) => {
    const info = APP_INFO.feature_info[col];
    const stats = APP_INFO.feature_stats[col];
    const step = stats.max <= 1 ? "0.0001" : (stats.max <= 10 ? "0.1" : "1");
    return `
      <div class="flex flex-col gap-1">
        <div class="flex items-baseline justify-between">
          <label for="input-${col}" class="text-xs font-semibold text-ink">${info.label}</label>
          <span class="font-mono text-[10px] text-muted">${info.unit}</span>
        </div>
        <input type="number" id="input-${col}" name="${col}" step="${step}" required
          class="w-full rounded-md border border-line bg-canvas/50 px-3 py-2 font-mono text-sm text-ink tabular-nums focus:bg-white focus:outline-none focus:border-clinical transition" />
        <span class="text-[11px] text-muted">${info.desc} <span class="font-mono">(${stats.min}–${stats.max})</span></span>
      </div>
    `;
  }).join("");
}

function loadPreset(presetName) {
  const sample = APP_INFO.sample_examples[presetName];
  if (!sample) return;
  APP_INFO.feature_cols.forEach((col) => {
    const el = document.getElementById(`input-${col}`);
    if (el) el.value = Number(sample[col]).toFixed(APP_INFO.feature_stats[col].max <= 1 ? 4 : 2);
  });
}

document.querySelectorAll("[data-preset]").forEach((btn) => {
  btn.addEventListener("click", () => loadPreset(btn.dataset.preset));
});

document.getElementById("btn-reset-median").addEventListener("click", () => {
  APP_INFO.feature_cols.forEach((col) => {
    const stats = APP_INFO.feature_stats[col];
    const el = document.getElementById(`input-${col}`);
    if (el) el.value = Number(stats.median).toFixed(stats.max <= 1 ? 4 : 2);
  });
});

document.getElementById("predict-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const payload = {};
  APP_INFO.feature_cols.forEach((col) => {
    payload[col] = parseFloat(document.getElementById(`input-${col}`).value);
  });

  const btn = document.getElementById("btn-predict");
  btn.disabled = true;
  btn.textContent = "Memproses...";

  try {
    const res = await fetch("/api/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const out = await res.json();
    if (out.error) {
      alert("Gagal memprediksi: " + out.error);
      return;
    }

    document.getElementById("prediction-result").classList.remove("hidden");

    const label = out.predicted_label;
    const st = STATUS_STYLE[label];
    const banner = document.getElementById("result-banner");
    banner.className = `rounded-lg p-5 border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${st.cls}`;
    banner.innerHTML = `
      <div>
        <div class="flex items-center gap-2.5">
          <span class="font-mono text-[11px] uppercase tracking-wider px-2 py-0.5 rounded font-semibold ${st.tagCls}">NSP = ${out.predicted_class}</span>
          <h3 class="text-lg font-bold tracking-tight">Hasil Prediksi: ${label}</h3>
        </div>
        <p class="text-xs mt-1.5 opacity-90">${st.desc}</p>
      </div>
      <div class="font-mono text-xs tabular-nums">
        Probabilitas tertinggi: <strong>${Math.max(...out.probabilities.map((p) => p.probability)).toFixed(2)}%</strong>
      </div>
    `;

    createOrReplaceChart("prob", "chart-prob", {
      type: "bar",
      data: {
        labels: out.probabilities.map((p) => `${p.label} (${p.class_id})`),
        datasets: [{
          label: "Probabilitas (%)",
          data: out.probabilities.map((p) => p.probability),
          backgroundColor: [PALETTE.normal, PALETTE.suspect, PALETTE.pathologic],
          borderRadius: 3,
          barThickness: 24,
        }],
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { min: 0, max: 100, grid: { color: PALETTE.grid }, ticks: { callback: (v) => v + "%" } },
          y: { grid: { display: false } },
        },
      },
    });

    document.getElementById("live-prep-body").innerHTML = out.preprocessing.map((row) => `
      <tr class="hover:bg-canvas/70">
        <td class="py-2 px-3 font-semibold text-ink">${row.feature}</td>
        <td class="py-2 px-3 text-right text-muted">${row.raw}</td>
        <td class="py-2 px-3 text-right text-ink">${row.scaled >= 0 ? "+" : ""}${row.scaled.toFixed(3)}</td>
      </tr>
    `).join("");
  } finally {
    btn.disabled = false;
    btn.textContent = "Jalankan Prediksi";
  }
});

// ============================================================================
// TAB 02: EDA & KORELASI
// ============================================================================
function renderEdaTab() {
  const counts = APP_INFO.dataset_summary.class_counts;
  const total = APP_INFO.dataset_summary.n_rows;

  createOrReplaceChart("classDist", "chart-class-dist", {
    type: "bar",
    data: {
      labels: Object.keys(counts).map((k) => `${k} (${((counts[k] / total) * 100).toFixed(1)}%)`),
      datasets: [{
        label: "Jumlah Sampel",
        data: Object.values(counts),
        backgroundColor: [PALETTE.normal, PALETTE.suspect, PALETTE.pathologic],
        borderRadius: 3,
        barPercentage: 0.55,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { display: false } },
        y: { beginAtZero: true, grid: { color: PALETTE.grid } },
      },
    },
  });

  const select = document.getElementById("eda-feature-select");
  select.innerHTML = APP_INFO.feature_cols.map((col) => `<option value="${col}">${col}</option>`).join("");

  const drawHist = () => {
    const col = select.value;
    const h = APP_INFO.eda.histograms[col];
    const info = APP_INFO.feature_info[col];
    document.getElementById("eda-feature-note").innerHTML = `<strong class="text-ink">${info.label}</strong> — ${info.desc} (<span class="font-mono">${info.unit}</span>).`;
    createOrReplaceChart("hist", "chart-feature-hist", {
      type: "bar",
      data: {
        labels: h.labels,
        datasets: [{
          label: `Frekuensi ${col}`,
          data: h.counts,
          backgroundColor: PALETTE.teal,
          borderRadius: 2,
          barPercentage: 0.92,
          categoryPercentage: 0.92,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { maxRotation: 45, minRotation: 30, font: { family: '"IBM Plex Mono", monospace', size: 10 } } },
          y: { beginAtZero: true, grid: { color: PALETTE.grid } },
        },
      },
    });
  };
  select.addEventListener("change", drawHist);
  drawHist();

  // Heatmap Korelasi 9x9
  const corr = APP_INFO.eda.correlation;
  let hm = `<table class="w-full border-separate border-spacing-1 text-xs text-center font-mono tabular-nums"><thead><tr><th class="p-1.5"></th>`;
  corr.columns.forEach((c) => { hm += `<th class="p-1.5 font-semibold text-muted">${c}</th>`; });
  hm += `</tr></thead><tbody>`;
  corr.matrix.forEach((row, r) => {
    hm += `<tr><th class="p-1.5 font-semibold text-muted text-right">${corr.columns[r]}</th>`;
    row.forEach((val, c) => {
      const abs = Math.min(Math.abs(val), 1);
      const bg = val >= 0
        ? `rgba(153, 27, 27, ${0.06 + abs * 0.80})`
        : `rgba(15, 92, 92, ${0.06 + abs * 0.80})`;
      const fg = abs > 0.52 ? "#FFFFFF" : "#141413";
      hm += `<td title="${corr.columns[r]} vs ${corr.columns[c]}: r = ${val >= 0 ? "+" : ""}${val.toFixed(3)}" class="py-2 px-1.5 rounded font-medium cursor-default hover:ring-2 hover:ring-ink/50 transition" style="background:${bg};color:${fg}">${val.toFixed(2)}</td>`;
    });
    hm += `</tr>`;
  });
  hm += `</tbody></table>`;
  document.getElementById("corr-heatmap").innerHTML = hm;

  // Korelasi Fitur vs Target NSP
  const tCorr = APP_INFO.eda.target_correlation;
  const tEntries = Object.entries(tCorr).sort((a, b) => b[1] - a[1]);
  createOrReplaceChart("targetCorr", "chart-target-corr", {
    type: "bar",
    data: {
      labels: tEntries.map(([f]) => f),
      datasets: [{
        label: "Pearson r vs NSP",
        data: tEntries.map(([, v]) => v),
        backgroundColor: tEntries.map(([, v]) => (v >= 0 ? PALETTE.pathologic : PALETTE.teal)),
        borderRadius: 3,
      }],
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { min: -0.6, max: 0.6, grid: { color: PALETTE.grid }, title: { display: true, text: "Korelasi Pearson (r)" } },
        y: { grid: { display: false }, ticks: { font: { family: '"IBM Plex Mono", monospace', size: 11 } } },
      },
    },
  });

  // Scatter Plot Korelasi Antar 2 Fitur
  const sx = document.getElementById("scatter-x");
  const sy = document.getElementById("scatter-y");
  const optHtml = APP_INFO.feature_cols.map((c) => `<option value="${c}">${c}</option>`).join("");
  sx.innerHTML = optHtml;
  sy.innerHTML = optHtml;
  sx.value = "ASTV";
  sy.value = "ALTV";

  const drawScatter = () => {
    const fx = sx.value;
    const fy = sy.value;
    const rVal = corr.matrix[corr.columns.indexOf(fx)][corr.columns.indexOf(fy)];
    document.getElementById("scatter-corr-badge").textContent = `r = ${rVal >= 0 ? "+" : ""}${rVal.toFixed(3)}`;

    const samples = APP_INFO.eda.scatter_samples;
    const groups = {
      Normal: { color: PALETTE.normalAlpha, data: [] },
      Suspect: { color: PALETTE.suspectAlpha, data: [] },
      Pathologic: { color: PALETTE.pathologicAlpha, data: [] },
    };
    samples.forEach((pt) => {
      if (groups[pt.label]) groups[pt.label].data.push({ x: pt[fx], y: pt[fy] });
    });

    createOrReplaceChart("scatterCorr", "chart-scatter-corr", {
      type: "scatter",
      data: {
        datasets: Object.entries(groups).map(([name, g]) => ({
          label: name,
          data: g.data,
          backgroundColor: g.color,
          pointRadius: 3,
          pointHoverRadius: 5,
        })),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 240 },
        plugins: { legend: { position: "bottom", labels: { usePointStyle: true, boxWidth: 7, padding: 14 } } },
        scales: {
          x: { grid: { color: PALETTE.grid }, title: { display: true, text: fx } },
          y: { grid: { color: PALETTE.grid }, title: { display: true, text: fy } },
        },
      },
    });
  };
  sx.addEventListener("change", drawScatter);
  sy.addEventListener("change", drawScatter);
  drawScatter();

  // Outlier (IQR)
  const outliers = APP_INFO.eda.outliers;
  createOrReplaceChart("outliers", "chart-outliers", {
    type: "bar",
    data: {
      labels: outliers.map((o) => o.feature),
      datasets: [{
        label: "Outlier (%)",
        data: outliers.map((o) => o.outlier_pct),
        backgroundColor: PALETTE.suspect,
        borderRadius: 3,
      }],
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { beginAtZero: true, grid: { color: PALETTE.grid }, ticks: { callback: (v) => v + "%" } },
        y: { grid: { display: false }, ticks: { font: { family: '"IBM Plex Mono", monospace', size: 11 } } },
      },
    },
  });

  document.getElementById("outlier-table-body").innerHTML = outliers.map((o) => `
    <tr class="hover:bg-canvas/70">
      <td class="py-2 px-2.5 font-semibold text-ink">${o.feature}</td>
      <td class="py-2 px-2.5 text-right text-muted">${o.min}</td>
      <td class="py-2 px-2.5 text-right text-muted">${o.q1}</td>
      <td class="py-2 px-2.5 text-right text-ink">${o.median}</td>
      <td class="py-2 px-2.5 text-right text-muted">${o.q3}</td>
      <td class="py-2 px-2.5 text-right text-muted">${o.max}</td>
      <td class="py-2 px-2.5 text-right font-semibold text-amber-800">${o.outlier_count} (${o.outlier_pct}%)</td>
    </tr>
  `).join("");
}

// ============================================================================
// TAB 03: CLEANING & PREPROCESSING
// ============================================================================
async function runPreprocessing() {
  const btn = document.getElementById("btn-run-prep");
  btn.disabled = true;
  btn.textContent = "Memproses...";
  try {
    const res = await fetch("/api/preprocess", { method: "POST" });
    const data = await res.json();
    if (data.error) {
      alert("Error preprocessing: " + data.error);
      return;
    }
    window.__prepLoaded = true;

    document.getElementById("kpi-raw").textContent = `${data.raw_shape[0]} × ${data.raw_shape[1]}`;
    document.getElementById("kpi-null").textContent = `${data.n_nulls}`;
    document.getElementById("kpi-dup").textContent = `${data.n_dups} baris`;
    document.getElementById("kpi-clean").textContent = `${data.clean_shape[0]} × ${data.clean_shape[1]}`;

    document.getElementById("prep-before-stats").innerHTML = data.before_stats.map((s) => `
      <tr class="hover:bg-canvas/70"><td class="py-2 px-2.5 font-semibold text-ink">${s.feature}</td><td class="py-2 px-2.5 text-right">${s.mean}</td><td class="py-2 px-2.5 text-right">${s.std}</td><td class="py-2 px-2.5 text-right text-muted">${s.min}</td><td class="py-2 px-2.5 text-right text-muted">${s.max}</td></tr>
    `).join("");

    document.getElementById("prep-after-stats").innerHTML = data.after_stats.map((s) => `
      <tr class="hover:bg-canvas/70"><td class="py-2 px-2.5 font-semibold text-ink">${s.feature}</td><td class="py-2 px-2.5 text-right">${s.mean}</td><td class="py-2 px-2.5 text-right">${s.std}</td><td class="py-2 px-2.5 text-right text-muted">${s.min}</td><td class="py-2 px-2.5 text-right text-muted">${s.max}</td></tr>
    `).join("");

    renderGenericTable("prep-before-head", data.columns, data.before_head);
    renderGenericTable("prep-after-head", data.columns, data.after_head);
  } finally {
    btn.disabled = false;
    btn.textContent = "Jalankan Pipeline";
  }
}

document.getElementById("btn-run-prep").addEventListener("click", runPreprocessing);

function renderGenericTable(tableId, columns, rows) {
  const tbl = document.getElementById(tableId);
  const thead = `<thead class="uppercase text-[11px] text-muted border-b border-line bg-canvas"><tr>${columns.map((c) => `<th class="py-2 px-2.5 text-right first:text-left">${c}</th>`).join("")}</tr></thead>`;
  const tbody = `<tbody class="divide-y divide-line">${rows.map((r) => `<tr class="hover:bg-canvas/70">${columns.map((c) => `<td class="py-2 px-2.5 whitespace-nowrap text-right first:text-left">${r[c]}</td>`).join("")}</tr>`).join("")}</tbody>`;
  tbl.innerHTML = thead + tbody;
}

// ============================================================================
// TAB 04: EVALUASI, ROC & OVERFITTING
// ============================================================================
function renderEvaluationTab() {
  const tuned = APP_INFO.metrics["Logistic Regression (Tuned)"];
  const kpis = [
    { label: "Akurasi", val: (tuned.accuracy * 100).toFixed(2) + "%", accent: "text-ink" },
    { label: "Precision (Macro)", val: (tuned.precision_macro * 100).toFixed(2) + "%", accent: "text-ink" },
    { label: "Recall (Macro)", val: (tuned.recall_macro * 100).toFixed(2) + "%", accent: "text-ink" },
    { label: "F1-Score (Macro)", val: (tuned.f1_macro * 100).toFixed(2) + "%", accent: "text-clinical" },
    { label: "ROC-AUC (OvR)", val: (tuned.roc_auc_ovr * 100).toFixed(2) + "%", accent: "text-clinical" },
  ];
  document.getElementById("eval-kpis").innerHTML = kpis.map((k) => `
    <div class="p-5">
      <span class="block font-mono text-[10px] uppercase tracking-wider text-muted">${k.label}</span>
      <strong class="block font-mono text-2xl font-semibold mt-1 tabular-nums ${k.accent}">${k.val}</strong>
    </div>
  `).join("");

  document.getElementById("tuning-summary").innerHTML =
    `Seleksi hyperparameter pada <span class="font-mono text-ink">Data_Validasi</span> — Macro F1 Validasi terbaik: <strong class="font-mono text-ink">${APP_INFO.best_cv_f1_macro.toFixed(4)}</strong> | Parameter: <span class="font-mono text-ink">${JSON.stringify(APP_INFO.best_params)}</span>`;

  const modelEntries = Object.entries(APP_INFO.metrics);
  document.getElementById("comparison-body").innerHTML = modelEntries.map(([name, m]) => {
    const isMain = name.includes("Logistic Regression (Tuned)");
    return `
      <tr class="${isMain ? "bg-clinical-soft font-semibold text-ink" : "hover:bg-canvas/70"}">
        <td class="py-2.5 px-2.5 font-sans">${name}</td>
        <td class="py-2.5 px-2.5 text-right">${(m.accuracy * 100).toFixed(2)}%</td>
        <td class="py-2.5 px-2.5 text-right">${(m.precision_macro * 100).toFixed(2)}%</td>
        <td class="py-2.5 px-2.5 text-right">${(m.recall_macro * 100).toFixed(2)}%</td>
        <td class="py-2.5 px-2.5 text-right">${(m.f1_macro * 100).toFixed(2)}%</td>
        <td class="py-2.5 px-2.5 text-right">${m.roc_auc_ovr != null ? (m.roc_auc_ovr * 100).toFixed(2) + "%" : "N/A"}</td>
      </tr>
    `;
  }).join("");

  createOrReplaceChart("modelComp", "chart-model-comp", {
    type: "bar",
    data: {
      labels: modelEntries.map(([n]) => n.replace(" (Baseline)", "").replace(" (Tuned)", " (Tuned)").replace(" (Default)", " (Default)")),
      datasets: [
        { label: "Accuracy (%)", data: modelEntries.map(([, m]) => +(m.accuracy * 100).toFixed(2)), backgroundColor: PALETTE.ink, borderRadius: 2 },
        { label: "Macro F1 (%)", data: modelEntries.map(([, m]) => +(m.f1_macro * 100).toFixed(2)), backgroundColor: PALETTE.teal, borderRadius: 2 },
        { label: "ROC-AUC (%)", data: modelEntries.map(([, m]) => m.roc_auc_ovr != null ? +(m.roc_auc_ovr * 100).toFixed(2) : 0), backgroundColor: PALETTE.stone, borderRadius: 2 },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: "bottom", labels: { usePointStyle: true, boxWidth: 7, padding: 14 } } },
      scales: {
        x: { grid: { display: false }, ticks: { font: { size: 10 } } },
        y: { min: 0, max: 100, grid: { color: PALETTE.grid }, ticks: { callback: (v) => v + "%" } },
      },
    },
  });

  // ROC-AUC OvR
  const roc = APP_INFO.roc_curves;
  const rocColors = { Normal: PALETTE.normal, Suspect: PALETTE.suspect, Pathologic: PALETTE.pathologic };
  const rocDatasets = Object.keys(roc).map((cls) => ({
    label: `${cls} (AUC = ${roc[cls].auc.toFixed(3)})`,
    data: roc[cls].fpr.map((x, idx) => ({ x, y: roc[cls].tpr[idx] })),
    borderColor: rocColors[cls],
    backgroundColor: "transparent",
    borderWidth: 2.2,
    pointRadius: 0,
    pointHitRadius: 12,
    pointHoverRadius: 5,
    pointHoverBackgroundColor: rocColors[cls],
    tension: 0.08,
  }));
  rocDatasets.push({
    label: "Random (AUC = 0.500)",
    data: [{ x: 0, y: 0 }, { x: 1, y: 1 }],
    borderColor: "#A8A29E",
    borderDash: [5, 5],
    borderWidth: 1.2,
    pointRadius: 0,
  });
  createOrReplaceChart("roc", "chart-roc", {
    type: "scatter",
    data: { datasets: rocDatasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      showLine: true,
      animation: { duration: 280 },
      plugins: { legend: { position: "bottom", labels: { usePointStyle: true, boxWidth: 7, padding: 14 } } },
      scales: {
        x: { min: 0, max: 1, grid: { color: PALETTE.grid }, title: { display: true, text: "False Positive Rate (FPR)" } },
        y: { min: 0, max: 1, grid: { color: PALETTE.grid }, title: { display: true, text: "True Positive Rate (TPR)" } },
      },
    },
  });

  // Learning Curve
  const lc = APP_INFO.learning_curve;
  createOrReplaceChart("lc", "chart-lc", {
    type: "line",
    data: {
      labels: lc.train_sizes,
      datasets: [
        {
          label: "Train Macro F1",
          data: lc.train_mean,
          borderColor: PALETTE.ink,
          borderWidth: 2.2,
          pointRadius: 3.5,
          pointBackgroundColor: PALETTE.ink,
          tension: 0.2,
        },
        {
          label: "Validation Macro F1 (5-Fold CV)",
          data: lc.val_mean,
          borderColor: PALETTE.teal,
          borderWidth: 2.2,
          pointRadius: 3.5,
          pointBackgroundColor: PALETTE.teal,
          tension: 0.2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 280 },
      plugins: { legend: { position: "bottom", labels: { usePointStyle: true, boxWidth: 7, padding: 14 } } },
      scales: {
        x: { grid: { color: PALETTE.grid }, title: { display: true, text: "Jumlah Data Latih" } },
        y: { min: 0.5, max: 1.0, grid: { color: PALETTE.grid }, title: { display: true, text: "Macro F1-Score" } },
      },
    },
  });

  // Confusion Matrix
  const cm = tuned.confusion_matrix;
  const maxVal = Math.max(...cm.flat());
  const labels = ["Normal", "Suspect", "Pathologic"];
  let cmHtml = `<table class="border-separate border-spacing-1.5 w-full max-w-md text-center font-mono tabular-nums"><thead><tr><th class="text-[11px] text-muted p-1">Aktual \\ Pred</th>${labels.map((l) => `<th class="text-xs font-semibold text-ink p-1">${l}</th>`).join("")}</tr></thead><tbody>`;
  cm.forEach((row, r) => {
    cmHtml += `<tr><th class="text-xs font-semibold text-ink p-1 text-right">${labels[r]}</th>`;
    row.forEach((val, c) => {
      const intensity = maxVal > 0 ? val / maxVal : 0;
      const bg = `rgba(15, 92, 92, ${0.08 + intensity * 0.84})`;
      const fg = intensity > 0.45 ? "#FFFFFF" : "#141413";
      cmHtml += `<td title="Aktual: ${labels[r]} | Prediksi: ${labels[c]} (${val} sampel)" class="py-4 px-3 rounded-md text-base font-semibold cursor-default hover:ring-2 hover:ring-ink/50 transition" style="background:${bg};color:${fg}">${val}</td>`;
    });
    cmHtml += `</tr>`;
  });
  cmHtml += `</tbody></table>`;
  document.getElementById("confusion-matrix").innerHTML = cmHtml;

  // Classification Report
  const cr = tuned.classification_report;
  document.getElementById("class-report-body").innerHTML = labels.map((cls) => `
    <tr class="hover:bg-canvas/70">
      <td class="py-2.5 px-3 font-sans font-semibold text-ink">${cls}</td>
      <td class="py-2.5 px-3 text-right">${cr[cls].precision.toFixed(4)}</td>
      <td class="py-2.5 px-3 text-right">${cr[cls].recall.toFixed(4)}</td>
      <td class="py-2.5 px-3 text-right font-semibold text-clinical">${cr[cls]["f1-score"].toFixed(4)}</td>
      <td class="py-2.5 px-3 text-right text-muted">${cr[cls].support}</td>
    </tr>
  `).join("");
}

// ============================================================================
// TAB 05: INTERPRETASI & DATASET
// ============================================================================
function renderInterpretTab() {
  const select = document.getElementById("coef-class-select");
  const drawCoef = () => {
    const cls = select.value;
    const entries = APP_INFO.feature_cols.map((col) => ({
      feature: col,
      value: APP_INFO.coefficients[col][cls],
    })).sort((a, b) => b.value - a.value);

    createOrReplaceChart("coef", "chart-coef", {
      type: "bar",
      data: {
        labels: entries.map((e) => e.feature),
        datasets: [{
          label: `Koefisien (${cls})`,
          data: entries.map((e) => +e.value.toFixed(3)),
          backgroundColor: entries.map((e) => (e.value >= 0 ? PALETTE.pathologic : PALETTE.teal)),
          borderRadius: 3,
        }],
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { color: PALETTE.grid }, title: { display: true, text: "Nilai Koefisien (Fitur Terstandardisasi)" } },
          y: { grid: { display: false }, ticks: { font: { family: '"IBM Plex Mono", monospace', size: 11 } } },
        },
      },
    });
  };
  select.addEventListener("change", drawCoef);
  drawCoef();

  const dictRows = APP_INFO.feature_cols.map((col) => {
    const i = APP_INFO.feature_info[col];
    return `<tr class="hover:bg-canvas/70"><td class="py-2.5 px-3 font-mono font-semibold text-ink">${col}</td><td class="py-2.5 px-3 font-medium text-ink">${i.label}</td><td class="py-2.5 px-3 font-mono text-muted">${i.unit}</td><td class="py-2.5 px-3 text-muted">${i.desc}</td></tr>`;
  });
  dictRows.push(`<tr class="bg-clinical-soft/70"><td class="py-2.5 px-3 font-mono font-semibold text-clinical-dark">NSP</td><td class="py-2.5 px-3 font-semibold text-ink">Fetal State (Target)</td><td class="py-2.5 px-3 font-mono text-muted">Kelas</td><td class="py-2.5 px-3 text-ink">1 = Normal, 2 = Suspect, 3 = Pathologic</td></tr>`);
  document.getElementById("dict-body").innerHTML = dictRows.join("");

  if (APP_INFO.preview_rows && APP_INFO.preview_rows.length > 0) {
    renderGenericTable("dataset-preview", [...APP_INFO.feature_cols, "NSP"], APP_INFO.preview_rows);
  }
}

initApp();
