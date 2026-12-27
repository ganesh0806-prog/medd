"""
Train TF-IDF Vectorizer Model for MediFind AI (Local & Google Colab compatible).
Reads backend/services/medicines.csv (or live SQLite DB) and saves:
- backend/services/tfidf_vectorizer.joblib
- backend/services/tfidf_matrix.joblib
- backend/services/medicine_ids.joblib

Run directly in VS Code or Google Colab:
    python backend/services/train_model.py
"""

from pathlib import Path
import joblib
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer

SERVICES_DIR = Path(__file__).resolve().parent
CSV_PATH = SERVICES_DIR / "medicines.csv"
VECTORIZER_PATH = SERVICES_DIR / "tfidf_vectorizer.joblib"
MATRIX_PATH = SERVICES_DIR / "tfidf_matrix.joblib"
META_PATH = SERVICES_DIR / "medicine_catalog_meta.joblib"


def build_combined_text(row: dict) -> str:
    """Combine key medicine columns with light weighting for better retrieval."""
    return " ".join(
        [
            str(row.get("name", "")),
            str(row.get("name", "")),
            str(row.get("brand", "")),
            str(row.get("brand", "")),
            str(row.get("generic_name", "")),
            str(row.get("generic_name", "")),
            str(row.get("category", "")),
            str(row.get("dosage_form", "")),
            str(row.get("strength", "")),
            str(row.get("manufacturer", "")),
            str(row.get("description", "")),
        ]
    )


def train_and_save_model() -> dict:
    """Train TF-IDF vectorizer on medicines.csv and persist artifacts."""
    df = pd.read_csv(CSV_PATH)
    df["combined_text"] = df.apply(lambda r: build_combined_text(r.to_dict()), axis=1)

    vectorizer = TfidfVectorizer(
        ngram_range=(1, 2),
        sublinear_tf=True,
        stop_words="english",
        lowercase=True,
    )
    tfidf_matrix = vectorizer.fit_transform(df["combined_text"])

    joblib.dump(vectorizer, VECTORIZER_PATH)
    joblib.dump(tfidf_matrix, MATRIX_PATH)
    joblib.dump(df[["name", "brand", "generic_name", "category"]].to_dict(orient="records"), META_PATH)

    summary = {
        "documents": int(tfidf_matrix.shape[0]),
        "vocabulary_size": int(tfidf_matrix.shape[1]),
        "vectorizer_path": str(VECTORIZER_PATH),
    }
    print(f"TF-IDF model trained successfully: {summary}")
    return summary


def ensure_model_trained() -> None:
    """Train the TF-IDF model automatically if artifacts do not exist yet."""
    if not VECTORIZER_PATH.exists() or not MATRIX_PATH.exists():
        train_and_save_model()


if __name__ == "__main__":
    train_and_save_model()
