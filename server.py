"""
Backend Server Web Demo PjBL Machine Learning (Tanpa Streamlit)
Menggunakan Python built-in http.server + scikit-learn + joblib
"""

import json
import mimetypes
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

import joblib
import numpy as np
import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
WEB_DIR = os.path.join(BASE_DIR, "web")
BUNDLE_PATH = os.path.join(BASE_DIR, "models", "logreg_ctg_bundle.joblib")
RAW_EXCEL_PATH = os.path.join(BASE_DIR, "CTG.xls")
PREPROCESSED_EXCEL_PATH = os.path.join(BASE_DIR, "CTG_preprocessed.xlsx")

PORT = 8080

# Muat bundle model sekali saat server start
if not os.path.exists(BUNDLE_PATH):
    raise FileNotFoundError(
        f"Model tidak ditemukan di {BUNDLE_PATH}. Jalankan 'python train_model.py' terlebih dahulu."
    )
BUNDLE = joblib.load(BUNDLE_PATH)


def run_live_preprocessing():
    """Menjalankan pipeline cleaning & preprocessing langsung dari CTG.xls (bebas data leakage)."""
    df_raw = pd.read_excel(RAW_EXCEL_PATH, sheet_name="Data", header=1)
    raw_rows, raw_cols = int(df_raw.shape[0]), int(df_raw.shape[1])

    df_clean = df_raw.dropna(subset=["NSP"]).iloc[:2126].copy()
    selected_cols = ["LB", "AC.1", "UC.1", "DL.1", "DP.1", "ASTV", "MSTV", "ALTV", "Variance", "NSP"]
    df_clean = df_clean[selected_cols].rename(columns={
        "AC.1": "AC",
        "UC.1": "UC",
        "DL.1": "DL",
        "DP.1": "DP",
    })
    df_clean["NSP"] = df_clean["NSP"].astype(int)

    n_nulls = int(df_clean.isnull().sum().sum())
    n_dups = int(df_clean.duplicated().sum())
    df_clean = df_clean.drop_duplicates().reset_index(drop=True)

    # Stratified Split: 70% Training, 15% Validasi, 15% Testing
    df_train, df_temp = train_test_split(
        df_clean, test_size=0.30, random_state=42, stratify=df_clean["NSP"]
    )
    df_val, df_test = train_test_split(
        df_temp, test_size=0.50, random_state=42, stratify=df_temp["NSP"]
    )

    # Ekspor ke Excel multi-sheet (Data_Cleaning, Data_Training, Data_Validasi, Data_Testing)
    with pd.ExcelWriter(PREPROCESSED_EXCEL_PATH, engine="openpyxl") as writer:
        df_clean.to_excel(writer, sheet_name="Data_Cleaning", index=False)
        df_train.reset_index(drop=True).to_excel(writer, sheet_name="Data_Training", index=False)
        df_val.reset_index(drop=True).to_excel(writer, sheet_name="Data_Validasi", index=False)
        df_test.reset_index(drop=True).to_excel(writer, sheet_name="Data_Testing", index=False)

    X_train = df_train.drop(columns=["NSP"])
    X_val = df_val.drop(columns=["NSP"])
    X_test = df_test.drop(columns=["NSP"])

    preprocessor = Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
    ])
    X_train_scaled = pd.DataFrame(
        preprocessor.fit_transform(X_train), columns=X_train.columns, index=X_train.index
    )

    before_stats = []
    after_stats = []
    for col in X_train.columns:
        before_stats.append({
            "feature": col,
            "mean": round(float(X_train[col].mean()), 4),
            "std": round(float(X_train[col].std()), 4),
            "min": round(float(X_train[col].min()), 4),
            "max": round(float(X_train[col].max()), 4),
        })
        after_stats.append({
            "feature": col,
            "mean": round(float(X_train_scaled[col].mean()), 4),
            "std": round(float(X_train_scaled[col].std()), 4),
            "min": round(float(X_train_scaled[col].min()), 4),
            "max": round(float(X_train_scaled[col].max()), 4),
        })

    return {
        "raw_shape": [raw_rows, raw_cols],
        "clean_shape": [int(df_clean.shape[0]), int(df_clean.shape[1])],
        "n_nulls": n_nulls,
        "n_dups": n_dups,
        "n_train": int(len(X_train)),
        "n_val": int(len(X_val)),
        "n_test": int(len(X_test)),
        "before_head": X_train.head(6).round(4).to_dict(orient="records"),
        "after_head": X_train_scaled.head(6).round(3).to_dict(orient="records"),
        "before_stats": before_stats,
        "after_stats": after_stats,
        "columns": list(X_train.columns),
    }


class CTGHandler(BaseHTTPRequestHandler):
    def _send_json(self, data, status=200):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _send_file(self, filepath, download_name=None):
        if not os.path.isfile(filepath):
            self.send_error(404, "File not found")
            return
        ctype, _ = mimetypes.guess_type(filepath)
        ctype = ctype or "application/octet-stream"
        if ctype.startswith("text/") or ctype in ("application/javascript", "application/json"):
            ctype += "; charset=utf-8"
        with open(filepath, "rb") as f:
            content = f.read()
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Cache-Control", "no-store")
        if download_name:
            self.send_header("Content-Disposition", f'attachment; filename="{download_name}"')
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        self.wfile.write(content)

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/api/info":
            preview_rows = []
            if os.path.exists(PREPROCESSED_EXCEL_PATH):
                preview_rows = pd.read_excel(PREPROCESSED_EXCEL_PATH, sheet_name="Data_Cleaning").head(10).round(4).to_dict(orient="records")
            payload = {
                "feature_cols": BUNDLE["feature_cols"],
                "feature_info": BUNDLE["feature_info"],
                "feature_stats": BUNDLE["feature_stats"],
                "class_labels": {str(k): v for k, v in BUNDLE["class_labels"].items()},
                "best_params": BUNDLE["best_params"],
                "best_cv_f1_macro": BUNDLE["best_cv_f1_macro"],
                "metrics": BUNDLE["metrics"],
                "coefficients": BUNDLE["coefficients"],
                "sample_examples": BUNDLE["sample_examples"],
                "eda": BUNDLE.get("eda", {}),
                "roc_curves": BUNDLE.get("roc_curves", {}),
                "learning_curve": BUNDLE.get("learning_curve", {}),
                "dataset_summary": BUNDLE["dataset_summary"],
                "preview_rows": preview_rows,
            }
            self._send_json(payload)
            return

        if path == "/api/download-clean":
            self._send_file(PREPROCESSED_EXCEL_PATH, download_name="CTG_preprocessed.xlsx")
            return

        if path == "/" or path == "":
            self._send_file(os.path.join(WEB_DIR, "index.html"))
            return

        rel = path.lstrip("/")
        safe_path = os.path.normpath(os.path.join(WEB_DIR, rel))
        if safe_path.startswith(WEB_DIR) and os.path.isfile(safe_path):
            self._send_file(safe_path)
            return

        self.send_error(404, "Not Found")

    def do_POST(self):
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/api/predict":
            try:
                length = int(self.headers.get("Content-Length", 0))
                raw_body = self.rfile.read(length).decode("utf-8") if length > 0 else "{}"
                data = json.loads(raw_body)

                feature_cols = BUNDLE["feature_cols"]
                row = {col: float(data[col]) for col in feature_cols}
                input_df = pd.DataFrame([row])

                model = BUNDLE["model"]
                pred_cls = int(model.predict(input_df)[0])
                proba = model.predict_proba(input_df)[0]
                classes = [int(c) for c in model.named_steps["clf"].classes_]

                # Nilai setelah pipeline preprocessing (imputer -> scaler)
                imputed = model.named_steps["imputer"].transform(input_df)
                scaled = model.named_steps["scaler"].transform(imputed)[0]

                preprocessing_steps = [
                    {
                        "feature": col,
                        "raw": round(row[col], 4),
                        "scaled": round(float(scaled[i]), 3),
                    }
                    for i, col in enumerate(feature_cols)
                ]

                probs = [
                    {
                        "class_id": c,
                        "label": BUNDLE["class_labels"][c],
                        "probability": round(float(proba[i]) * 100, 2),
                    }
                    for i, c in enumerate(classes)
                ]

                self._send_json({
                    "predicted_class": pred_cls,
                    "predicted_label": BUNDLE["class_labels"][pred_cls],
                    "probabilities": probs,
                    "preprocessing": preprocessing_steps,
                })
            except Exception as exc:
                self._send_json({"error": str(exc)}, status=400)
            return

        if path == "/api/preprocess":
            try:
                result = run_live_preprocessing()
                self._send_json(result)
            except Exception as exc:
                self._send_json({"error": str(exc)}, status=500)
            return

        self.send_error(404, "Not Found")


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", PORT), CTGHandler)
    print(f"Server web berjalan di http://127.0.0.1:{PORT}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer dihentikan.")
        server.server_close()
