# PjBL Machine Learning — Klasifikasi Kesehatan Janin (CTG) dengan Logistic Regression

Implementasi end-to-end metode **Multinomial Logistic Regression** untuk klasifikasi kondisi kesehatan janin (`NSP`: Normal, Suspect, Pathologic) menggunakan dataset **Cardiotocography (CTG)** dari UCI Machine Learning Repository (Ayres-de-Campos et al., 2000).

## Struktur File
- `CTG.xls` — Dataset mentah Cardiotocography (UCI ML Repository).
- `CTG_preprocessed.xlsx` — Output Excel multi-sheet (4 sheet: `Data_Cleaning`, `Data_Training` 70%, `Data_Validasi` 15%, `Data_Testing` 15%).
- `preprocessing_ctg.py` — Skrip data cleaning, pembagian data 70/15/15 *stratified*, & ekspor Excel bebas *data leakage*.
- `train_model.py` — Pelatihan model Logistic Regression, *hyperparameter tuning* pada `Data_Validasi`, evaluasi terhadap baseline (*Decision Tree* & *DummyClassifier*), dan penyimpanan model (`models/logreg_ctg_bundle.joblib`).
- `server.py` — Server web backend Python (built-in `http.server`, tanpa Streamlit/framework tambahan).
- `web/` — Antarmuka web kustom berbasis **Tailwind CSS** & **Chart.js** (`index.html`, `script.js`).
- `requirements.txt` — Daftar pustaka Python yang dibutuhkan.

## Cara Menjalankan
1. Instal dependensi:
   ```bash
   pip install -r requirements.txt
   ```
2. Jalankan data cleaning & preprocessing dari file mentah `CTG.xls`:
   ```bash
   python preprocessing_ctg.py
   ```
3. Latih, tuning, dan simpan model Logistic Regression:
   ```bash
   python train_model.py
   ```
4. Jalankan web demo:
   ```bash
   python server.py
   ```
   Lalu buka browser di **http://127.0.0.1:8080**.
