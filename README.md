# Project Akhir Machine Learning

## Implementasi Multinomial Logistic Regression untuk Klasifikasi Kondisi Kesehatan Janin Berdasarkan Data Cardiotocography (CTG)

![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?style=flat-square&logo=python&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-Logistic%20Regression-F7931E?style=flat-square&logo=scikitlearn&logoColor=white)
![Dataset](https://img.shields.io/badge/Dataset-UCI%20Cardiotocography-0F5C5C?style=flat-square)
![UI](https://img.shields.io/badge/Demo%20Web-Tailwind%20CSS%20%2B%20Chart.js-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)

> Proyek *Project-Based Learning* (PjBL) Mata Kuliah **Machine Learning** — implementasi *end-to-end* klasifikasi multikelas kondisi kesehatan janin (**Normal, Suspect, Pathologic**) dari sinyal detak jantung janin (*Fetal Heart Rate*) dan kontraksi rahim, bebas *data leakage*, lengkap dengan evaluasi terhadap dua model baseline serta aplikasi web demo interaktif.

---

### Identitas Proyek & Tim (Kelompok 2)

* **Dosen Pengampu**: Marisha Pertiwi, S.Tr.Kom., M.Kom.
* **Metode Utama**: Klasifikasi — **Multinomial Logistic Regression**
* **Baseline Pembanding**: `DummyClassifier (Most Frequent)` & `DecisionTreeClassifier (max_depth=5)`

| No | Nama Anggota | NIM | Peran Utama |
| :-: | :--- | :---: | :--- |
| 1 | **Siti Muharramah** *(Ketua)* | `2401020116` | Ketua Kelompok & Lead Evaluasi Model, Baseline Pembanding & Integrasi Demo Web |
| 2 | **Muhammad Agus Farhan Talib** | `2401020111` | Lead Pemodelan Logistic Regression & Hyperparameter Tuning |
| 3 | **Ridho Ramadani E** | `2401020121` | Lead Data Cleaning, Seleksi Fitur & Preprocessing |
| 4 | **Mohd Ikhsan Sadillah** | `2401020133` | Lead EDA, Landasan Teori, Interpretasi & Laporan |

---

### Alur Pengerjaan (*End-to-End Pipeline*)

```mermaid
flowchart LR
    A["CTG.xls<br/>(2.129 × 46 raw)"] --> B["Data Cleaning<br/>Buang leakage & 15 duplikat"]
    B --> C["CTG_preprocessed.xlsx<br/>4 Sheet (70% / 15% / 15%)"]
    C --> D["Pipeline Scaling<br/>SimpleImputer + StandardScaler<br/>(fit Data_Training saja)"]
    D --> E["Tuning di Data_Validasi<br/>& Training 2 Baseline"]
    E --> F["Evaluasi Data_Testing<br/>Acc, Macro F1, ROC-AUC, CM"]
    F --> G["Demo Web Interaktif<br/>server.py + Tailwind + Chart.js"]
```

---

### Dataset & Fitur Klinis

Dataset bersumber dari **UCI Machine Learning Repository — Cardiotocography (CTG)** (Ayres-de-Campos dkk., 2000). Dari 46 kolom mentah pada sheet `Data` di `CTG.xls`, dilakukan pembersihan baris kosong/ringkasan, pembuangan kolom label dokter (`CLASS`, `A–SUSP`) untuk mencegah *data leakage*, penghapusan **15 baris duplikat identik**, serta seleksi **9 fitur klinis utama + 1 target `NSP`** (`2.111` baris bersih) guna menekan multikolinearitas fitur histogram:

| Kolom | Nama Fitur | Satuan | Deskripsi Singkat |
| :--- | :--- | :---: | :--- |
| `LB` | Baseline FHR | `bpm` | Detak jantung dasar janin |
| `AC` | Accelerations | `/detik` | Frekuensi kenaikan detak jantung janin per detik |
| `UC` | Uterine Contractions | `/detik` | Frekuensi kontraksi rahim ibu per detik |
| `DL` | Light Decelerations | `/detik` | Frekuensi penurunan detak jantung ringan per detik |
| `DP` | Prolongued Decelerations | `/detik` | Frekuensi penurunan detak jantung berkepanjangan per detik |
| `ASTV` | Abnormal Short-Term Variability | `%` | Persentase waktu dengan variabilitas jangka pendek abnormal |
| `MSTV` | Mean Short-Term Variability | `ms` | Nilai rata-rata variabilitas jangka pendek |
| `ALTV` | Abnormal Long-Term Variability | `%` | Persentase waktu dengan variabilitas jangka panjang abnormal |
| `Variance` | Histogram Variance | `-` | Varians sebaran histogram detak jantung janin |
| **`NSP`** | **Fetal State (Target)** | **Kelas** | **`1`** = Normal (`1.645`), **`2`** = Suspect (`292`), **`3`** = Pathologic (`174`) |

#### Pembagian Data (*Stratified Split* — `CTG_preprocessed.xlsx`)
Seluruh hasil pembersihan dan pembagian data disimpan dalam satu file Excel berisi **4 sheet**:
* `Data_Cleaning`: `2.111` baris (`100%`)
* `Data_Training`: `1.477` baris (`70%`)
* `Data_Validasi`: `317` baris (`15%`)
* `Data_Testing`: `317` baris (`15%`)

---

### Hasil Evaluasi Model (`Data_Testing` — 15%)

Parameter terbaik hasil tuning pada `Data_Validasi`: `C = 0.5`, `class_weight = None`, `solver = "lbfgs"` (Macro F1 Validasi = `0.7622`).

| Model | Accuracy | Precision (Macro) | Recall (Macro) | F1-Score (Macro) | ROC-AUC (OvR) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Logistic Regression (Tuned)** | **`91,17%`** | `84,18%` | `78,75%` | `81,24%` | **`95,86%`** |
| Logistic Regression (Default) | `90,22%` | `82,43%` | `78,35%` | `80,25%` | `95,68%` |
| Decision Tree (Baseline) | `91,17%` | `86,65%` | `81,67%` | `83,75%` | `92,94%` |
| Dummy Classifier (Baseline) | `77,92%` | `25,97%` | `33,33%` | `29,20%` | `50,00%` |

* **ROC-AUC per kelas (Logistic Regression Tuned)**: `Normal = 0.9681` | `Suspect = 0.9276` | **`Pathologic = 0.9802`**.
* **Temuan Kunci**: `DummyClassifier` mencapai akurasi `77,92%` hanya dengan menebak semua pasien *Normal*, tetapi Macro F1-nya hanya `29,20%` — membuktikan pentingnya evaluasi Macro F1 dan ROC-AUC pada data tidak seimbang. **Logistic Regression (Tuned)** menyamai akurasi *Decision Tree* (`91,17%`) sekaligus unggul signifikan pada **ROC-AUC (`95,86%` vs `92,94%`)** dengan koefisien linear yang mudah diinterpretasikan secara klinis.

---

### Fitur Demo Web Interaktif

Website dibangun tanpa framework berat (backend Python built-in `http.server` + antarmuka **Tailwind CSS** & **Chart.js**) dengan **5 tab fungsional**:

1. **Prediksi Interaktif**: Preset sampel nyata (`Normal`, `Suspect`, `Pathologic`), input manual 9 fitur, grafik probabilitas Softmax, serta tabel transformasi `StandardScaler` (Z-score) secara *real-time*.
2. **EDA & Korelasi**: Distribusi kelas target (*imbalance*), histogram fitur interaktif, heatmap matriks korelasi 9×9, korelasi fitur vs target `NSP`, *scatter plot* antar 2 fitur, dan analisis outlier (IQR).
3. **Cleaning & Preprocessing**: Eksekusi langsung pipeline dari `CTG.xls`, perbandingan statistik sebelum vs sesudah `StandardScaler`, serta tombol unduh **`CTG_preprocessed.xlsx` (4 Sheet)**.
4. **Evaluasi, ROC & Overfitting**: KPI evaluasi, diagram perbandingan model utama vs baseline, **Kurva ROC-AUC OvR**, **Learning Curve** (indikasi *overfitting/underfitting*), **Confusion Matrix**, dan Classification Report per kelas.
5. **Interpretasi & Dataset**: Grafik koefisien Logistic Regression per kelas, *data dictionary*, dan cuplikan dataset bersih.

---

### Struktur Direktori

```text
PJBL-Machine-Learning-Kelompok-2/
├── CTG.xls                        # Dataset mentah Cardiotocography (UCI)
├── CTG_preprocessed.xlsx          # Output Excel 4 sheet (Cleaning, Train, Val, Test)
├── preprocessing_ctg.py           # Skrip cleaning, seleksi fitur, & split 70/15/15
├── train_model.py                 # Pelatihan Logistic Regression, tuning, & 2 baseline
├── server.py                      # Backend server web lokal (Python http.server)
├── models/
│   └── logreg_ctg_bundle.joblib   # Model terlatih + metrik evaluasi & data diagram
├── web/
│   ├── index.html                 # Antarmuka web (Tailwind CSS)
│   └── script.js                  # Interaktivitas & grafik (Chart.js)
├── LogBook_PjBL.md                # Log book pengerjaan 4 anggota × 2 pertemuan
├── requirements.txt               # Daftar pustaka Python
└── README.md                      # Dokumentasi proyek
```

---

### Cara Menggunakan

#### 1. Clone Repositori
```bash
git clone https://github.com/SpyHolder/PJBL-Machine-Learning-Kelompok-2.git
cd PJBL-Machine-Learning-Kelompok-2
```

#### 2. Instal Dependensi Python
Disarankan menggunakan Python `3.10+`:
```bash
pip install -r requirements.txt
```

#### 3. Jalankan Data Cleaning & Preprocessing *(Opsional — file hasil sudah tersedia)*
Membersihkan `CTG.xls` dan menghasilkan `CTG_preprocessed.xlsx` (4 sheet):
```bash
python preprocessing_ctg.py
```

#### 4. Latih Model & Evaluasi *(Opsional — model terlatih sudah tersedia)*
Melatih Logistic Regression (Default & Tuned) beserta 2 baseline dan menyimpan bundle ke `models/logreg_ctg_bundle.joblib`:
```bash
python train_model.py
```

#### 5. Jalankan Website Demo Interaktif
```bash
python server.py
```
Setelah muncul pesan `Server web berjalan di http://127.0.0.1:8080`, buka browser dan akses:
* **http://127.0.0.1:8080**

---

### Referensi (Format APA)
* Ayres-de-Campos, D., Bernardes, J., Garrido, A., Marques-de-Sá, J., & Pereira-Leite, L. (2000). SisPorto 2.0: A program for automated analysis of cardiotocograms. *Journal of Maternal-Fetal Medicine*, 9(5), 311–318. https://doi.org/10.1002/1520-6661(200009/10)9:5<311::AID-MFM12>3.0.CO;2-9
* Campos, D., & Bernardes, J. (2000). *Cardiotocography* [Dataset]. UCI Machine Learning Repository. https://doi.org/10.24432/C51S4N

---

> **Catatan Medis**: Proyek dan aplikasi demo ini dibuat semata-mata untuk tujuan pembelajaran dan evaluasi akademik mata kuliah *Machine Learning*, bukan sebagai pengganti diagnosis tenaga medis profesional.
