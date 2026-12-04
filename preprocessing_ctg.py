"""
Data Cleaning & Preprocessing untuk Dataset Cardiotocography (CTG.xls)
Output : CTG_preprocessed.xlsx dengan 4 sheet:
         1. Data_Cleaning  (keseluruhan data bersih: 2.111 baris)
         2. Data_Training  (70% = 1.477 baris)
         3. Data_Validasi  (15% = 317 baris)
         4. Data_Testing   (15% = 317 baris)
Metode Utama: Logistic Regression (Klasifikasi Multikelas NSP: 1=Normal, 2=Suspect, 3=Pathologic)
"""

import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

RAW_FILE = "CTG.xls"
OUTPUT_EXCEL = "CTG_preprocessed.xlsx"
RANDOM_STATE = 42

# ==============================================================================
# 1. LOAD DATA RAW DARI EXCEL (CTG.xls)
# ==============================================================================
df_raw = pd.read_excel(RAW_FILE, sheet_name="Data", header=1)
print(f"[1] Ukuran data mentah (sheet 'Data'): {df_raw.shape}")

# ==============================================================================
# 2. DATA CLEANING
# ==============================================================================
# 2a. Hapus baris kosong & baris ringkasan di bawah 2.126 rekaman asli
df_clean = df_raw.dropna(subset=["NSP"]).iloc[:2126].copy()

# 2b. Seleksi 9 fitur klinis utama + 1 target (NSP)
#     Membuang kolom Unnamed, metadata waktu (b, e), hitungan mentah,
#     dan label diagnosis lain (A..SUSP, CLASS) untuk mencegah data leakage
selected_cols = [
    "LB", "AC.1", "UC.1", "DL.1", "DP.1",
    "ASTV", "MSTV", "ALTV", "Variance", "NSP"
]
df_clean = df_clean[selected_cols].rename(columns={
    "AC.1": "AC",
    "UC.1": "UC",
    "DL.1": "DL",
    "DP.1": "DP"
})
df_clean["NSP"] = df_clean["NSP"].astype(int)

# 2c. Cek missing values & hapus baris duplikat identik
total_nulls = int(df_clean.isnull().sum().sum())
jumlah_duplikat = int(df_clean.duplicated().sum())
print(f"[2] Missing values: {total_nulls} | Duplikat ditemukan: {jumlah_duplikat}")

if jumlah_duplikat > 0:
    df_clean = df_clean.drop_duplicates().reset_index(drop=True)
print(f"[2] Ukuran keseluruhan data cleaning: {df_clean.shape}")

# ==============================================================================
# 3. PEMBAGIAN DATA (STRATIFIED SPLIT: 70% TRAINING, 15% VALIDASI, 15% TESTING)
# ==============================================================================
# Tahap 1: Pisahkan 70% Training dan 30% Temporary (Validasi + Testing)
df_train, df_temp = train_test_split(
    df_clean,
    test_size=0.30,
    random_state=RANDOM_STATE,
    stratify=df_clean["NSP"],
)

# Tahap 2: Bagi 30% Temporary menjadi 15% Validasi dan 15% Testing (50:50)
df_val, df_test = train_test_split(
    df_temp,
    test_size=0.50,
    random_state=RANDOM_STATE,
    stratify=df_temp["NSP"],
)

df_train = df_train.reset_index(drop=True)
df_val = df_val.reset_index(drop=True)
df_test = df_test.reset_index(drop=True)

print(
    f"[3] Pembagian Stratified -> "
    f"Training: {len(df_train)} (70%) | "
    f"Validasi: {len(df_val)} (15%) | "
    f"Testing: {len(df_test)} (15%)"
)

# ==============================================================================
# 4. EKSPOR KE FILE EXCEL MULTI-SHEET (CTG_preprocessed.xlsx)
# ==============================================================================
with pd.ExcelWriter(OUTPUT_EXCEL, engine="openpyxl") as writer:
    df_clean.to_excel(writer, sheet_name="Data_Cleaning", index=False)
    df_train.to_excel(writer, sheet_name="Data_Training", index=False)
    df_val.to_excel(writer, sheet_name="Data_Validasi", index=False)
    df_test.to_excel(writer, sheet_name="Data_Testing", index=False)

print(f"[4] Berhasil menyimpan 4 sheet ke file Excel: {OUTPUT_EXCEL}")

# ==============================================================================
# 5. VERIFIKASI PIPELINE SCALING BEBAS DATA LEAKAGE
# ==============================================================================
X_train = df_train.drop(columns=["NSP"])
X_val = df_val.drop(columns=["NSP"])
X_test = df_test.drop(columns=["NSP"])

preprocessor = Pipeline(steps=[
    ("imputer", SimpleImputer(strategy="median")),
    ("scaler", StandardScaler()),
])

# Fit HANYA pada Data_Training; Validasi & Testing hanya di-transform
X_train_scaled = pd.DataFrame(preprocessor.fit_transform(X_train), columns=X_train.columns)
X_val_scaled = pd.DataFrame(preprocessor.transform(X_val), columns=X_val.columns)
X_test_scaled = pd.DataFrame(preprocessor.transform(X_test), columns=X_test.columns)

print("[5] Rata-rata fitur X_train setelah StandardScaler (harus ~0):")
print("   ", X_train_scaled.mean().round(4).to_dict())
