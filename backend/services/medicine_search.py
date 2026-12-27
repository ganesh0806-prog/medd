"""
AI Medicine Search & Similarity Service (Scikit-learn TF-IDF + Cosine Similarity).
Always queries live records from the SQLite database so newly added medicines
are immediately searchable and locatable by rack and slot ID.
"""

from typing import Dict, List
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from services.train_model import build_combined_text


def _fit_live_index(medicines: List[Dict]):
    """Build a fresh TF-IDF index over the current SQLite medicines list."""
    corpus = [build_combined_text(m) for m in medicines]
    vectorizer = TfidfVectorizer(
        ngram_range=(1, 2),
        sublinear_tf=True,
        stop_words="english",
        lowercase=True,
    )
    matrix = vectorizer.fit_transform(corpus)
    return vectorizer, matrix


def search_medicines(medicines: List[Dict], query: str, limit: int = 12) -> List[Dict]:
    """Rank medicines by cosine similarity against query text."""
    cleaned_query = (query or "").strip()
    if not medicines:
        return []
    if not cleaned_query:
        return [{**m, "similarity_score": 0.0, "matched_terms": []} for m in medicines[:limit]]

    vectorizer, matrix = _fit_live_index(medicines)
    query_vec = vectorizer.transform([cleaned_query])
    scores = cosine_similarity(query_vec, matrix).flatten()
    feature_names = vectorizer.get_feature_names_out()
    query_lower = cleaned_query.lower()
    query_tokens = [tok for tok in query_lower.split() if len(tok) >= 2]

    results = []
    for idx, base_score in enumerate(scores):
        med = medicines[idx]
        # Light boost when exact or substring match appears in key catalog fields
        key_fields = [
            med["name"].lower(),
            med["brand"].lower(),
            med["generic_name"].lower(),
            med["category"].lower(),
            (med.get("barcode_value") or "").lower(),
        ]
        boost = 0.0
        if any(f == query_lower for f in key_fields):
            boost = 0.45
        elif any(query_lower in f for f in key_fields):
            boost = 0.25

        combined = float(min(1.0, base_score + boost * (1.0 - base_score)))
        if combined <= 0.01:
            continue

        row_terms = matrix[idx].toarray().flatten()
        matched = [
            tok for tok in query_tokens
            if tok in feature_names and row_terms[np.where(feature_names == tok)[0][0]] > 0
        ][:5]

        results.append(
            {
                **med,
                "similarity_score": round(combined, 4),
                "matched_terms": matched,
            }
        )

    results.sort(key=lambda x: x["similarity_score"], reverse=True)
    return results[:limit]


def recommend_similar(medicines: List[Dict], target_id: int, limit: int = 6) -> List[Dict]:
    """Recommend catalog-similar medicines based on TF-IDF cosine similarity."""
    target_idx = next((i for i, m in enumerate(medicines) if m["id"] == target_id), None)
    if target_idx is None:
        return []

    vectorizer, matrix = _fit_live_index(medicines)
    scores = cosine_similarity(matrix[target_idx], matrix).flatten()

    recs = []
    for idx, score in enumerate(scores):
        if idx == target_idx or score <= 0.02:
            continue
        recs.append({**medicines[idx], "similarity_score": round(float(score), 4)})

    recs.sort(key=lambda x: x["similarity_score"], reverse=True)
    return recs[:limit]
