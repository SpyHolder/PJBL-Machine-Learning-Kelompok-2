# LOG BOOK PROYEK PjBL MACHINE LEARNING (4 MAHASISWA × 2 PERTEMUAN)

## 1. Identitas Proyek
| Keterangan | Isian |
| :--- | :--- |
| **Mata Kuliah** | Machine Learning |
| **Dosen Pengampu** | Marisha Pertiwi, S.Tr.Kom., M.Kom. |
| **Kelas / Kelompok** | C / Kelompok 2|
| **Judul Proyek** | Implementasi Multinomial Logistic Regression untuk Klasifikasi Kondisi Kesehatan Janin Berdasarkan Data Cardiotocography (CTG) |
| **Metode Utama** | Klasifikasi — Multinomial Logistic Regression |
| **Metode Baseline** | DummyClassifier (Most Frequent) & Decision Tree |
| **Dataset** | Cardiotocography (CTG) — UCI ML Repository (`2.111` baris bersih, `9` fitur + `1` target `NSP`) |

---

## 2. Log Book Per Anggota (Masing-Masing 2 Pertemuan)

### A. Anggota 1 — **Muhammad Agus Farhan Talib** (`2401020111`)
**Peran:** Lead Pemodelan Logistic Regression & Hyperparameter Tuning

| Pertemuan | Tanggal | Uraian Kegiatan yang Dikerjakan | Luaran / Bukti Progres | Kendala & Solusi | Paraf |
| :---: | :---: | :--- | :--- | :--- | :---: |
| **Pertemuan 1** | `[tgl/bln/thn]` | Merancang arsitektur pipeline pemodelan Multinomial Logistic Regression (`SimpleImputer` + `StandardScaler` + `LogisticRegression`) bebas *data leakage* serta menyusun ruang pencarian *hyperparameter* (`C`, `class_weight`, `solver`). | Rancangan pipeline & ruang pencarian hyperparameter Logistic Regression | Memastikan penskalaan fitur tidak bocor ke validasi/uji → seluruh langkah dibungkus dalam `sklearn.pipeline.Pipeline`. | |
| **Pertemuan 2** | `[tgl/bln/thn]` | Mengimplementasikan pelatihan model utama Logistic Regression (Default & *Hyperparameter Tuning* pada `Data_Validasi`) di `train_model.py`, melakukan *refit* parameter terbaik (`C=0.5`, `lbfgs`), dan menyimpan bundle model terlatih (`models/logreg_ctg_bundle.joblib`). | `train_model.py` & `models/logreg_ctg_bundle.joblib` | Menjaga proses tuning agar tidak menyentuh data uji → seleksi parameter hanya memakai `Data_Validasi`, lalu *refit* sebelum uji akhir. | |

---

### B. Anggota 2 — **Ridho Ramadani E** (`2401020121`)
**Peran:** Lead Data Cleaning, Seleksi Fitur & Preprocessing

| Pertemuan | Tanggal | Uraian Kegiatan yang Dikerjakan | Luaran / Bukti Progres | Kendala & Solusi | Paraf |
| :---: | :---: | :--- | :--- | :--- | :---: |
| **Pertemuan 1** | `[tgl/bln/thn]` | Mengunduh & memverifikasi dataset mentah `CTG.xls` (UCI), menganalisis struktur 46 kolom pada sheet `Data`, menulis `preprocessing_ctg.py` untuk membuang baris ringkasan, kolom kosong, dan kolom label diagnosis (`CLASS`, `A–SUSP`) guna mencegah *data leakage*, menyeleksi 9 fitur klinis utama, menghapus 15 duplikat, serta melakukan *stratified split* 70/15/15. | `preprocessing_ctg.py` & `CTG_preprocessed.xlsx` (4 sheet: `Data_Cleaning`, `Data_Training`, `Data_Validasi`, `Data_Testing`) | Struktur Excel mentah memiliki baris kosong & kolom label ganda → dibersihkan dengan mengambil 2.126 rekaman asli & membuang kolom non-fitur. | |
| **Pertemuan 2** | `[tgl/bln/thn]` | Mengintegrasikan 4 sheet `CTG_preprocessed.xlsx` ke `train_model.py` dan backend `server.py`, memverifikasi `SimpleImputer(median)` + `StandardScaler()` (di-`fit` hanya pada `Data_Training` sehingga mean ≈ 0, std ≈ 1), serta menyusun *data dictionary* lengkap untuk laporan. | Verifikasi pipeline bebas *data leakage* & tabel *data dictionary* 9 fitur + target `NSP` | Perbedaan skala fitur sangat besar (`LB` ratusan vs `AC` desimal kecil) → diselesaikan dengan `StandardScaler` di dalam `Pipeline`. | |

---

### C. Anggota 3 — **Siti Muharramah** (`2401020116`)
**Peran:** Ketua Kelompok & Lead EDA, Landasan Teori & Laporan

| Pertemuan | Tanggal | Uraian Kegiatan yang Dikerjakan | Luaran / Bukti Progres | Kendala & Solusi | Paraf |
| :---: | :---: | :--- | :--- | :--- | :---: |
| **Pertemuan 1** | `[tgl/bln/thn]` | Mengoordinasikan pembagian tugas 4 anggota & mengirim Formulir Pendaftaran Metode + Dataset (Lampiran A), merumuskan latar belakang, rumusan masalah, tujuan, dan landasan teori Multinomial Logistic Regression (Softmax, log-loss, asumsi multikolinearitas), serta melakukan EDA lengkap (distribusi *class imbalance*, histogram fitur, heatmap korelasi Pearson, korelasi terhadap target `NSP`, dan deteksi outlier IQR). | Bukti submit Google Form Tahap 0, Draf Bab 1–3 Laporan (Pendahuluan, Landasan Teori, & EDA) + catatan keputusan pra-pemrosesan | Terdeteksi outlier tinggi pada fitur klinis seperti `DP` dan `Variance` → dipertahankan dengan alasan medis karena menjadi sinyal kondisi *Pathologic*. | |
| **Pertemuan 2** | `[tgl/bln/thn]` | Menganalisis interpretasi koefisien fitur Logistic Regression per kelas (`Normal`, `Suspect`, `Pathologic`), menyusun & memfinalisasi Laporan Proyek lengkap (12–20 halaman, sitasi APA), melengkapi Lampiran B (Pernyataan Penggunaan AI) dan Lampiran C (Kontribusi), serta mengoordinasikan pengumpulan paket `.zip` final ke LMS. | Laporan Proyek Final PDF (12–20 halaman), Lampiran B & C, serta bukti pengumpulan paket `.zip` LMS | Menjaga seluruh sitasi & angka sesuai eksperimen nyata → diverifikasi silang langsung dengan output `train_model.py`. | |

---

### D. Anggota 4 — **Mohd Ikhsan Sadillah** (`2401020133`)
**Peran:** Lead Evaluasi Model, Baseline Pembanding & Integrasi Demo Web

| Pertemuan | Tanggal | Uraian Kegiatan yang Dikerjakan | Luaran / Bukti Progres | Kendala & Solusi | Paraf |
| :---: | :---: | :--- | :--- | :--- | :---: |
| **Pertemuan 1** | `[tgl/bln/thn]` | Merancang skema evaluasi klasifikasi untuk data tidak seimbang (Accuracy, Precision, Recall, Macro F1-Score, ROC-AUC OvR, Confusion Matrix), mengimplementasikan 2 baseline pembanding (*DummyClassifier Most Frequent* & *DecisionTreeClassifier*), serta menyiapkan repositori GitHub & backend demo (`server.py`). | Skema evaluasi & 2 baseline di `train_model.py`, repositori GitHub, & prototype `server.py` | Akurasi saja tidak cukup pada kelas *imbalanced* (~8,2% *Pathologic*) → menambahkan Macro F1-Score & ROC-AUC One-vs-Rest sebagai metrik kunci. | |
| **Pertemuan 2** | `[tgl/bln/thn]` | Melaksanakan pengujian komparatif Logistic Regression vs 2 baseline pada `Data_Testing`, menganalisis **Kurva ROC-AUC**, **Learning Curve** (*overfitting/underfitting*), dan **Error Analysis** (*False Negative Pathologic*), serta mengintegrasikan seluruh visualisasi & demo prediksi ke antarmuka web (`web/index.html`, `web/script.js`), `README.md`, dan `requirements.txt`. | Tabel perbandingan baseline, analisis ROC-AUC & Learning Curve, demo web (`http://127.0.0.1:8080`), `README.md`, & `requirements.txt` | Sempat terjadi error *hover* pada grafik Chart.js v4 akibat penimpaan `Chart.defaults` → diselesaikan dengan mutasi properti aman & `Cache-Control: no-store`. | |

---

## 3. Rekap Kontribusi Individu (Lampiran C)
| No | Nama Anggota & NIM | Pertemuan 1 | Pertemuan 2 | Kontribusi (%) | Penilaian Sejawat (1–5) | Tanda Tangan |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| 1 | Muhammad Agus Farhan Talib (`2401020111`) | Hadir | Hadir | 25% | `[1–5]` | |
| 2 | Ridho Ramadani E (`2401020121`) | Hadir | Hadir | 25% | `[1–5]` | |
| 3 | Siti Muharramah (`2401020116`) *(Ketua)* | Hadir | Hadir | 25% | `[1–5]` | |
| 4 | Mohd Ikhsan Sadillah (`2401020133`) | Hadir | Hadir | 25% | `[1–5]` | |
| | **Total** | | | **100%** | | |

*Pernyataan: Data log book dan kontribusi di atas kami isi dengan jujur dan dapat dipertanggungjawabkan.*
