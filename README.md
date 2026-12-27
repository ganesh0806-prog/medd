# MediFind AI — Intelligent Medicine Locator & Medical Store Management System

A complete single-store pharmacy management mini-project (VTU 2022 Scheme, 5th Semester AI & DS) built with **Python (FastAPI)**, **SQLite**, **Scikit-learn (TF-IDF + Cosine Similarity)**, and **React.js (Vite)**.

---

## Project Structure

```text
MediFind_AI/
├── app.py                        # Main Python application entry point
├── backend/
│   ├── main.py                   # FastAPI application setup & CORS
│   ├── database.py               # SQLite connection & initialization
│   ├── models.py                 # 7 SQLite relational tables schema
│   ├── schemas.py                # Pydantic validation schemas
│   ├── seed_data.py              # Seeds 5 racks (100 slots), 40 medicines & sales
│   ├── medifind.db               # SQLite database (auto-created)
│   ├── requirements.txt          # Python dependencies
│   ├── routes/
│   │   ├── __init__.py
│   │   ├── dashboard.py          # Analytics & occupancy KPIs
│   │   ├── medicines.py          # CRUD, AI search, recommendations, racks, barcodes
│   │   ├── inventory.py          # Stock adjustments, movements & expiry alerts
│   │   └── sales.py              # Billing, invoice generation & stock deduction
│   └── services/
│       ├── __init__.py
│       ├── medicine_search.py    # TF-IDF Vectorizer + Cosine Similarity search
│       ├── train_model.py        # Model training script (local & Google Colab)
│       └── medicines.csv         # Catalog dataset CSV
├── frontend/
│   ├── package.json
│   ├── index.html
│   ├── vite.config.js
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── styles/
│       ├── components/
│       └── pages/
├── README.md
└── .gitignore
```

---

## Windows & VS Code Setup Guide

### 1. Prerequisites
- **Python 3.10+** (check *"Add Python to PATH"* during installation)
- **Node.js 18+** (includes `npm`)
- **VS Code** with Python extension

### 2. Run the Python FastAPI Backend

Open the terminal inside `MediFind_AI/` in VS Code:

```powershell
# Create and activate virtual environment
python -m venv venv
.\venv\Scripts\activate

# Install backend dependencies
pip install -r backend\requirements.txt

# Train the TF-IDF model (optional — app.py also runs this automatically)
python backend\services\train_model.py

# Start the backend API server
python app.py
```

The FastAPI server starts at:
- API Base URL: `http://localhost:8000`
- Interactive Swagger Docs: `http://localhost:8000/docs`

### 3. Run the React + Vite Frontend

Open a **second terminal** inside VS Code:

```powershell
cd frontend
npm install
npm run dev
```

Open the URL printed by Vite (typically `http://localhost:5173`). API requests to `/api/*` are automatically proxied to `http://localhost:8000`.

---

## Training the TF-IDF Model in Google Colab

1. Open [Google Colab](https://colab.research.google.com/) and create a new notebook.
2. Upload `backend/services/medicines.csv` to the Colab Files panel.
3. Run:

```python
!pip install scikit-learn pandas joblib

import pandas as pd
import joblib
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

df = pd.read_csv("medicines.csv")
df["combined_text"] = (
    df["name"] + " " + df["name"] + " " +
    df["brand"] + " " + df["brand"] + " " +
    df["generic_name"] + " " + df["category"] + " " +
    df["dosage_form"] + " " + df["description"]
)

vectorizer = TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True, stop_words="english")
tfidf_matrix = vectorizer.fit_transform(df["combined_text"])

# Test similarity search
query = "antibiotic capsule"
scores = cosine_similarity(vectorizer.transform([query]), tfidf_matrix).flatten()
top_idx = scores.argsort()[::-1][:5]
print(df.iloc[top_idx][["name", "brand", "category", "rack_number", "row_label", "col_number"]])

# Export artifacts into backend/services/
joblib.dump(vectorizer, "tfidf_vectorizer.joblib")
joblib.dump(tfidf_matrix, "tfidf_matrix.joblib")
```

4. Download `tfidf_vectorizer.joblib` and `tfidf_matrix.joblib` into `MediFind_AI/backend/services/`.

---

## Push to GitHub

```powershell
git init
git add .
git commit -m "Initial commit: MediFind AI pharmacy locator and management system"
git branch -M main
git remote add origin https://github.com/<your-username>/MediFind_AI.git
git push -u origin main
```

---

## Deploy on Render

### Backend Web Service (FastAPI)
- **Root Directory**: `MediFind_AI`
- **Build Command**: `pip install -r backend/requirements.txt && python backend/services/train_model.py`
- **Start Command**: `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`
- **Note**: Set `DATABASE_PATH` or attach a persistent disk on Render if you want SQLite edits to persist across redeploys.

### Frontend Static Site (React + Vite)
- **Root Directory**: `MediFind_AI/frontend`
- **Build Command**: `npm install && npm run build`
- **Publish Directory**: `dist`
- **Environment Variable**: `VITE_API_BASE_URL=https://<your-backend-service>.onrender.com`

---

## Important Safety Note

MediFind AI's TF-IDF search and cosine similarity recommendations are strictly for **inventory discovery, catalog lookup, and physical shelf location inside a single medical shop**. The application does **not** diagnose diseases or prescribe medicines.
