# LOG BOOK PROYEK PjBL MACHINE LEARNING (4 MAHASISWA × 2 PERTEMUAN)

## 1. Identitas Proyek
| Keterangan | Isian |
| :--- | :--- |
| **Mata Kuliah** | Machine Learning |
| **Dosen Pengampu** | Marisha Pertiwi, S.Tr.Kom., M.Kom. |
| **Kelas / Kelompok** | `[Isi Kelas]` / Kelompok `[Isi Nomor]` |
| **Judul Proyek** | Implementasi Multinomial Logistic Regression untuk Klasifikasi Kondisi Kesehatan Janin Berdasarkan Data Cardiotocography (CTG) |
| **Metode Utama** | Klasifikasi — Multinomial Logistic Regression |
| **Metode Baseline** | DummyClassifier (Most Frequent) & Decision Tree |
| **Dataset** | Cardiotocography (CTG) — UCI ML Repository (`2.111` baris bersih, `9` fitur + `1` target `NSP`) |

---

## 2. Log Book Per Anggota (Masing-Masing 2 Pertemuan)

### A. Anggota 1 — `[Nama Anggota 1]` (`[NIM]`)
**Peran:** Ketua Kelompok & Lead Pemodelan / Evaluasi

| Pertemuan | Tanggal | Uraian Kegiatan yang Dikerjakan | Luaran / Bukti Progres | Kendala & Solusi | Paraf |
| :---: | :---: | :--- | :--- | :--- | :---: |
| **Pertemuan 1** | `[tgl/bln/thn]` | Mengoordinasikan pembagian tugas 4 anggota, mengisi & mengirim Formulir Pendaftaran Metode + Dataset (Lampiran A), merancang skema split 70/15/15 dan validasi bebas *data leakage*, serta menentukan 2 model baseline pembanding (*DummyClassifier* & *Decision Tree*). | Bukti submit Google Form Tahap 0 & rancangan skema pemodelan | Memastikan metode & dataset tidak sama dengan kelompok lain → diselesaikan dengan memilih dataset medis CTG (UCI). | |
| **Pertemuan 2** | `[tgl/bln/thn]` | Mengimplementasikan `train_model.py` (pelatihan Logistic Regression Default & Tuned pada `Data_Validasi` serta 2 baseline), mengevaluasi hasil akhir pada `Data_Testing` (Akurasi, Precision, Recall, Macro F1, ROC-AUC OvR, Confusion Matrix, Learning Curve), dan menyiapkan paket pengumpulan LMS. | `train_model.py`, `models/logreg_ctg_bundle.joblib`, tabel evaluasi & paket `.zip` LMS | Kelas *Pathologic* hanya ~8,2% sehingga akurasi saja menipu → diselesaikan dengan menambahkan metrik Macro F1 & ROC-AUC. | |

---

### B. Anggota 2 — `[Nama Anggota 2]` (`[NIM]`)
**Peran:** Lead Data Cleaning & Preprocessing

| Pertemuan | Tanggal | Uraian Kegiatan yang Dikerjakan | Luaran / Bukti Progres | Kendala & Solusi | Paraf |
| :---: | :---: | :--- | :--- | :--- | :---: |
| **Pertemuan 1** | `[tgl/bln/thn]` | Mengunduh & memverifikasi dataset mentah `CTG.xls` (UCI), menganalisis struktur 46 kolom pada sheet `Data`, menulis `preprocessing_ctg.py` untuk membuang baris ringkasan, kolom kosong, kolom diagnosis (`CLASS`, `A–SUSP`) agar bebas *data leakage*, menyeleksi 9 fitur klinis utama, menghapus 15 duplikat, serta melakukan *stratified split* 70/15/15. | `preprocessing_ctg.py` & `CTG_preprocessed.xlsx` (4 sheet: `Data_Cleaning`, `Data_Training`, `Data_Validasi`, `Data_Testing`) | Struktur Excel mentah memiliki baris kosong & kolom label ganda → dibersihkan dengan mengambil 2.126 baris asli & membuang kolom non-fitur. | |
| **Pertemuan 2** | `[tgl/bln/thn]` | Mengintegrasikan 4 sheet `CTG_preprocessed.xlsx` ke `train_model.py` dan backend `server.py`, memverifikasi pipeline `SimpleImputer(median)` + `StandardScaler()` (di-`fit` hanya pada `Data_Training` sehingga mean ≈ 0 dan std ≈ 1), serta menyusun *data dictionary* lengkap untuk laporan. | Verifikasi pipeline bebas *data leakage* & tabel *data dictionary* 9 fitur + target `NSP` | Perbedaan skala fitur sangat besar (`LB` ratusan vs `AC` desimal kecil) → diselesaikan dengan `StandardScaler` di dalam `Pipeline`. | |

---

### C. Anggota 3 — `[Nama Anggota 3]` (`[NIM]`)
**Peran:** Lead EDA, Landasan Teori & Laporan

| Pertemuan | Tanggal | Uraian Kegiatan yang Dikerjakan | Luaran / Bukti Progres | Kendala & Solusi | Paraf |
| :---: | :---: | :--- | :--- | :--- | :---: |
| **Pertemuan 1** | `[tgl/bln/thn]` | Merumuskan latar belakang, rumusan masalah, tujuan, dan landasan teori Multinomial Logistic Regression (fungsi Softmax, log-loss, asumsi multikolinearitas, hyperparameter), serta melakukan EDA (distribusi *class imbalance*, histogram fitur, heatmap korelasi Pearson, korelasi terhadap target `NSP`, dan deteksi outlier IQR). | Draf Bab 1–3 Laporan (Pendahuluan, Landasan Teori, & EDA) + catatan keputusan pra-pemrosesan | Terdeteksi outlier cukup tinggi pada fitur klinis seperti `DP` dan `Variance` → dipertahankan dengan alasan medis karena menjadi sinyal kondisi *Pathologic*. | |
| **Pertemuan 2** | `[tgl/bln/thn]` | Menulis pembahasan hasil evaluasi & perbandingan baseline, analisis kesalahan medis (*False Negative* pada kelas *Pathologic*), interpretasi koefisien fitur, kesimpulan & saran, memformat daftar pustaka (APA), serta melengkapi Lampiran B (Pernyataan Penggunaan AI) dan Lampiran C (Kontribusi). | Laporan Proyek Final PDF (12–20 halaman), Lampiran B & Lampiran C | Menjaga seluruh sitasi & angka sesuai eksperimen nyata → diverifikasi silang langsung dengan output `train_model.py`. | |

---

### D. Anggota 4 — `[Nama Anggota 4]` (`[NIM]`)
**Peran:** Lead Demo Web, Dokumentasi Teknis & Presentasi

| Pertemuan | Tanggal | Uraian Kegiatan yang Dikerjakan | Luaran / Bukti Progres | Kendala & Solusi | Paraf |
| :---: | :---: | :--- | :--- | :--- | :---: |
| **Pertemuan 1** | `[tgl/bln/thn]` | Merancang arsitektur demo web tanpa Streamlit menggunakan backend Python (`server.py`) dan antarmuka Tailwind CSS + Chart.js (`web/index.html`, `web/script.js`), membangun tab Prediksi Interaktif, EDA & Korelasi, serta pipeline Cleaning & Preprocessing *live*. | Prototype web demo lokal (`http://127.0.0.1:8080`) & inisialisasi repo GitHub/GitLab | Menjaga agar tampilan rapi dan mudah dipahami saat presentasi → diterapkan desain klinis bersih (*anti-slop*) dan grafik interaktif. | |
| **Pertemuan 2** | `[tgl/bln/thn]` | Melengkapi tab Evaluasi (Perbandingan Baseline, Kurva ROC-AUC, Learning Curve, Confusion Matrix) & tab Interpretasi Koefisien, memperbaiki interaksi *hover* tooltip Chart.js, menambahkan tombol unduh `CTG_preprocessed.xlsx`, menulis `README.md` & `requirements.txt`, merapikan folder proyek, serta menyusun slide presentasi & uji demo langsung. | Website final terverifikasi, folder `PJBL_ML_LogisticRegression_CTG`, `README.md`, `requirements.txt`, & slide presentasi | Sempat terjadi error *hover* Chart.js v4 akibat penimpaan objek `Chart.defaults` → diselesaikan dengan mutasi properti aman & `Cache-Control: no-store`. | |

---

## 3. Rekap Kontribusi Individu (Lampiran C)
| No | Nama Anggota & NIM | Pertemuan 1 | Pertemuan 2 | Kontribusi (%) | Penilaian Sejawat (1–5) | Tanda Tangan |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| 1 | `[Nama Anggota 1]` (`[NIM]`) | Hadir | Hadir | 25% | `[1–5]` | |
| 2 | `[Nama Anggota 2]` (`[NIM]`) | Hadir | Hadir | 25% | `[1–5]` | |
| 3 | `[Nama Anggota 3]` (`[NIM]`) | Hadir | Hadir | 25% | `[1–5]` | |
| 4 | `[Nama Anggota 4]` (`[NIM]`) | Hadir | Hadir | 25% | `[1–5]` | |
| | **Total** | | | **100%** | | |

*Pernyataan: Data log book dan kontribusi di atas kami isi dengan jujur dan dapat dipertanggungjawabkan.*
