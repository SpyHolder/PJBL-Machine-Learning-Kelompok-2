"""
Pelatihan, Hyperparameter Tuning, Evaluasi, EDA, ROC-AUC, Learning Curve, dan Penyimpanan Model
Metode Utama : Logistic Regression (Multikelas - Cardiotocography NSP)
Baseline     : DummyClassifier (Most Frequent) & DecisionTreeClassifier
"""

import os
import joblib
import numpy as np
import pandas as pd
from sklearn.dummy import DummyClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    auc,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)
from sklearn.model_selection import (
    GridSearchCV,
    StratifiedKFold,
    learning_curve,
    train_test_split,
)
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler, label_binarize
from sklearn.tree import DecisionTreeClassifier

RANDOM_STATE = 42
DATA_FILE = "CTG_preprocessed.xlsx"
MODEL_DIR = "models"
BUNDLE_PATH = os.path.join(MODEL_DIR, "logreg_ctg_bundle.joblib")

FEATURE_INFO = {
    "LB": {"label": "Baseline FHR (LB)", "unit": "bpm", "desc": "Detak jantung dasar janin"},
    "AC": {"label": "Accelerations (AC)", "unit": "/detik", "desc": "Frekuensi kenaikan detak jantung per detik"},
    "UC": {"label": "Uterine Contractions (UC)", "unit": "/detik", "desc": "Frekuensi kontraksi rahim per detik"},
    "DL": {"label": "Light Decelerations (DL)", "unit": "/detik", "desc": "Frekuensi penurunan detak ringan per detik"},
    "DP": {"label": "Prolongued Decelerations (DP)", "unit": "/detik", "desc": "Frekuensi penurunan detak berkepanjangan per detik"},
    "ASTV": {"label": "Abnormal Short-Term Variability (ASTV)", "unit": "%", "desc": "Persentase waktu variabilitas jangka pendek abnormal"},
    "MSTV": {"label": "Mean Short-Term Variability (MSTV)", "unit": "ms", "desc": "Nilai rata-rata variabilitas jangka pendek"},
    "ALTV": {"label": "Abnormal Long-Term Variability (ALTV)", "unit": "%", "desc": "Persentase waktu variabilitas jangka panjang abnormal"},
    "Variance": {"label": "Histogram Variance", "unit": "-", "desc": "Varians distribusi histogram detak jantung janin"},
}

CLASS_LABELS = {
    1: "Normal",
    2: "Suspect",
    3: "Pathologic",
}


def evaluate_model(model, X_test, y_test):
    y_pred = model.predict(X_test)
    metrics = {
        "accuracy": float(accuracy_score(y_test, y_pred)),
        "precision_macro": float(precision_score(y_test, y_pred, average="macro", zero_division=0)),
        "recall_macro": float(recall_score(y_test, y_pred, average="macro", zero_division=0)),
        "f1_macro": float(f1_score(y_test, y_pred, average="macro", zero_division=0)),
        "confusion_matrix": confusion_matrix(y_test, y_pred, labels=[1, 2, 3]).tolist(),
        "classification_report": classification_report(
            y_test,
            y_pred,
            labels=[1, 2, 3],
            target_names=["Normal", "Suspect", "Pathologic"],
            output_dict=True,
            zero_division=0,
        ),
    }
    if hasattr(model, "predict_proba"):
        y_proba = model.predict_proba(X_test)
        metrics["roc_auc_ovr"] = float(roc_auc_score(y_test, y_proba, multi_class="ovr", average="macro"))
    else:
        metrics["roc_auc_ovr"] = None
    return metrics


def compute_eda_data(df, feature_cols):
    """Menghitung data diagram EDA: korelasi fitur, korelasi target, scatter, perbandingan kelas, histogram, dan outlier."""
    corr_matrix = df[feature_cols].corr().round(3)

    # Korelasi Pearson tiap fitur terhadap target NSP
    target_corr = df[feature_cols].corrwith(df["NSP"]).round(4).to_dict()

    # Perbandingan rata-rata fitur (terstandardisasi Z-score) per kelas untuk diagram perbandingan
    df_z = df[feature_cols].apply(lambda s: (s - s.mean()) / (s.std() if s.std() != 0 else 1.0))
    df_z["NSP"] = df["NSP"].values
    class_means = {}
    for cls_id, cls_name in CLASS_LABELS.items():
        means = df_z[df_z["NSP"] == cls_id][feature_cols].mean().round(3)
        class_means[cls_name] = [float(means[c]) for c in feature_cols]

    # Sampel terstratifikasi untuk Scatter Plot korelasi antar 2 fitur
    scatter_samples = []
    for cls_id, cls_name in CLASS_LABELS.items():
        sub = df[df["NSP"] == cls_id]
        n_take = min(len(sub), 120)
        sampled = sub.sample(n=n_take, random_state=RANDOM_STATE)
        for _, row in sampled.iterrows():
            pt = {c: round(float(row[c]), 4) for c in feature_cols}
            pt["label"] = cls_name
            scatter_samples.append(pt)

    histograms = {}
    outliers = []
    for col in feature_cols:
        series = df[col].dropna()
        counts, bin_edges = np.histogram(series, bins=15)
        labels = [
            f"{bin_edges[i]:.3g}–{bin_edges[i+1]:.3g}"
            for i in range(len(counts))
        ]
        histograms[col] = {
            "labels": labels,
            "counts": [int(c) for c in counts],
        }

        q1 = float(series.quantile(0.25))
        med = float(series.quantile(0.50))
        q3 = float(series.quantile(0.75))
        iqr = q3 - q1
        lower = q1 - 1.5 * iqr
        upper = q3 + 1.5 * iqr
        n_out = int(((series < lower) | (series > upper)).sum())
        outliers.append({
            "feature": col,
            "min": round(float(series.min()), 4),
            "q1": round(q1, 4),
            "median": round(med, 4),
            "q3": round(q3, 4),
            "max": round(float(series.max()), 4),
            "outlier_count": n_out,
            "outlier_pct": round((n_out / len(series)) * 100, 2),
        })

    return {
        "correlation": {
            "columns": feature_cols,
            "matrix": corr_matrix.values.tolist(),
        },
        "target_correlation": target_corr,
        "class_means_z": class_means,
        "scatter_samples": scatter_samples,
        "histograms": histograms,
        "outliers": outliers,
    }


def compute_roc_curves(model, X_test, y_test):
    """Menghitung titik kurva ROC (One-vs-Rest) untuk tiap kelas."""
    classes = [1, 2, 3]
    y_bin = label_binarize(y_test, classes=classes)
    y_score = model.predict_proba(X_test)
    roc_data = {}
    for i, cls_id in enumerate(classes):
        fpr, tpr, _ = roc_curve(y_bin[:, i], y_score[:, i])
        # Downsample ringan jika titik sangat banyak agar JSON tetap ringkas
        if len(fpr) > 80:
            idx = np.linspace(0, len(fpr) - 1, 80, dtype=int)
            fpr = fpr[idx]
            tpr = tpr[idx]
        roc_data[CLASS_LABELS[cls_id]] = {
            "fpr": [round(float(v), 4) for v in fpr],
            "tpr": [round(float(v), 4) for v in tpr],
            "auc": round(float(auc(fpr, tpr)), 4),
        }
    return roc_data


def compute_learning_curve_data(best_model, X_train, y_train, cv):
    """Menghitung Learning Curve untuk mendeteksi indikasi overfitting / underfitting."""
    train_sizes, train_scores, val_scores = learning_curve(
        best_model,
        X_train,
        y_train,
        cv=cv,
        scoring="f1_macro",
        train_sizes=np.linspace(0.15, 1.0, 6),
        n_jobs=-1,
    )
    return {
        "train_sizes": [int(s) for s in train_sizes],
        "train_mean": [round(float(v), 4) for v in train_scores.mean(axis=1)],
        "val_mean": [round(float(v), 4) for v in val_scores.mean(axis=1)],
    }


def main():
    # Muat langsung dari 4 sheet di CTG_preprocessed.xlsx (70% Train / 15% Validasi / 15% Testing)
    df = pd.read_excel(DATA_FILE, sheet_name="Data_Cleaning")
    df_train = pd.read_excel(DATA_FILE, sheet_name="Data_Training")
    df_val = pd.read_excel(DATA_FILE, sheet_name="Data_Validasi")
    df_test = pd.read_excel(DATA_FILE, sheet_name="Data_Testing")

    feature_cols = list(FEATURE_INFO.keys())
    y = df["NSP"].astype(int)

    X_train, y_train = df_train[feature_cols], df_train["NSP"].astype(int)
    X_val, y_val = df_val[feature_cols], df_val["NSP"].astype(int)
    X_test, y_test = df_test[feature_cols], df_test["NSP"].astype(int)

    # 1. Logistic Regression (Default) - dilatih pada Data_Training
    logreg_default = Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
        ("clf", LogisticRegression(max_iter=1000, random_state=RANDOM_STATE)),
    ])
    logreg_default.fit(X_train, y_train)
    default_metrics = evaluate_model(logreg_default, X_test, y_test)

    # 2. Logistic Regression + Hyperparameter Tuning menggunakan Data_Validasi
    best_score = -1.0
    best_params = None
    for c_val in [0.01, 0.1, 0.5, 1.0, 5.0, 10.0, 50.0]:
        for cw in [None, "balanced"]:
            pipe = Pipeline([
                ("imputer", SimpleImputer(strategy="median")),
                ("scaler", StandardScaler()),
                ("clf", LogisticRegression(C=c_val, class_weight=cw, solver="lbfgs", max_iter=2000, random_state=RANDOM_STATE)),
            ])
            pipe.fit(X_train, y_train)
            val_pred = pipe.predict(X_val)
            val_f1 = float(f1_score(y_val, val_pred, average="macro", zero_division=0))
            if val_f1 > best_score:
                best_score = val_f1
                best_params = {"clf__C": c_val, "clf__class_weight": cw, "clf__solver": "lbfgs"}

    # Refit model terbaik pada gabungan Data_Training + Data_Validasi (85%), lalu uji di Data_Testing (15%)
    X_train_val = pd.concat([X_train, X_val], ignore_index=True)
    y_train_val = pd.concat([y_train, y_val], ignore_index=True)
    best_model = Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
        ("clf", LogisticRegression(
            C=best_params["clf__C"],
            class_weight=best_params["clf__class_weight"],
            solver=best_params["clf__solver"],
            max_iter=2000,
            random_state=RANDOM_STATE,
        )),
    ])
    best_model.fit(X_train_val, y_train_val)
    tuned_metrics = evaluate_model(best_model, X_test, y_test)
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=RANDOM_STATE)

    # 3. Baseline 1: DummyClassifier
    dummy = DummyClassifier(strategy="most_frequent")
    dummy.fit(X_train, y_train)
    dummy_metrics = evaluate_model(dummy, X_test, y_test)

    # 4. Baseline 2: Decision Tree
    dt_pipe = Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("clf", DecisionTreeClassifier(max_depth=5, random_state=RANDOM_STATE)),
    ])
    dt_pipe.fit(X_train, y_train)
    dt_metrics = evaluate_model(dt_pipe, X_test, y_test)

    # Contoh nyata per kelas dari data uji
    sample_examples = {}
    for cls_id, cls_name in CLASS_LABELS.items():
        idx = y_test[y_test == cls_id].index[0]
        sample_examples[cls_name] = X_test.loc[idx].to_dict()

    # Statistik fitur (dari X_train)
    feature_stats = {
        col: {
            "min": float(X_train[col].min()),
            "max": float(X_train[col].max()),
            "median": float(X_train[col].median()),
            "mean": float(X_train[col].mean()),
        }
        for col in feature_cols
    }

    # Koefisien model terbaik
    clf = best_model.named_steps["clf"]
    coef_df = pd.DataFrame(
        clf.coef_,
        index=[CLASS_LABELS[c] for c in clf.classes_],
        columns=feature_cols,
    )

    # Data diagram tambahan sesuai panduan PjBL (EDA, ROC-AUC, Learning Curve)
    eda_data = compute_eda_data(df, feature_cols)
    roc_curves = compute_roc_curves(best_model, X_test, y_test)
    lc_data = compute_learning_curve_data(best_model, X_train, y_train, cv)

    os.makedirs(MODEL_DIR, exist_ok=True)
    bundle = {
        "model": best_model,
        "feature_cols": feature_cols,
        "feature_info": FEATURE_INFO,
        "feature_stats": feature_stats,
        "class_labels": CLASS_LABELS,
        "best_params": best_params,
        "best_cv_f1_macro": float(best_score),
        "metrics": {
            "Logistic Regression (Tuned)": tuned_metrics,
            "Logistic Regression (Default)": default_metrics,
            "Decision Tree (Baseline)": dt_metrics,
            "Dummy Classifier (Baseline)": dummy_metrics,
        },
        "coefficients": coef_df.to_dict(),
        "sample_examples": sample_examples,
        "eda": eda_data,
        "roc_curves": roc_curves,
        "learning_curve": lc_data,
        "dataset_summary": {
            "n_rows": int(len(df)),
            "n_train": int(len(X_train)),
            "n_val": int(len(X_val)),
            "n_test": int(len(X_test)),
            "class_counts": {CLASS_LABELS[k]: int(v) for k, v in y.value_counts().sort_index().items()},
        },
    }
    joblib.dump(bundle, BUNDLE_PATH)
    print(f"Bundle lengkap (model + EDA + ROC + Learning Curve) disimpan ke: {BUNDLE_PATH}")


if __name__ == "__main__":
    main()
