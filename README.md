# FinGPT — Financial Document Q&A and Analysis

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Python](https://img.shields.io/badge/Python-3.10%2B-blue?logo=python)](https://www.python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110%2B-009688?logo=fastapi)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)](https://react.dev/)

FinGPT lets you upload financial documents (10-Ks, earnings transcripts, statements, CSV data) and ask questions about them. Answers come from an LLM grounded in the retrieved passages, with numbered citations back to the source. It also includes two demo labs: a credit-risk scorer and a Beneish M-Score fraud screen.

---

## Features

### 1. RAG assistant
- **Embedding search**: chunks are embedded with [fastembed](https://github.com/qdrant/fastembed) (`BAAI/bge-small-en-v1.5` by default) and searched with a FAISS inner-product index (cosine similarity).
- **Grounded answers**: the top passages are sent to a Groq-hosted LLM (`openai/gpt-oss-120b` by default), which is told to answer only from them and cite `[n]`.
- **Citations**: each answer lists its sources (document, ticker, section, page). The percentage shown is the real cosine similarity between the question and the passage.
- **No key, no LLM**: without `GROQ_API_KEY` the assistant still works, but it returns the retrieved passages instead of a written answer.

### 2. Document ingestion
- `.pdf` (text-based; scanned PDFs need OCR first), `.txt` and `.csv`.
- Text is split at filing headings (Item 1A Risk Factors, Item 7 MD&A, Item 8 Financial Statements, …) and at about 800 characters. CSVs are split into groups of 20 rows.
- Embeddings are stored in SQLite, so restarting the server does not re-embed everything.

### 3. Risk lab (demo)
- An XGBoost regressor maps six ratios (debt/equity, current ratio, quick ratio, interest coverage, operating margin, asset turnover) to a 0–100 risk score.
- **It is trained at startup on synthetic data** labelled by a hand-written formula, so it shows the workflow, not real credit risk. The letter rating and default probability are illustrative mappings of the score.
- The feature chart shows per-prediction SHAP contributions from the model.

### 4. Fraud lab
- **Beneish M-Score** from the eight indexes (DSRI, GMI, AQI, SGI, DEPI, SGAI, TATA, LVGI), with the manipulation probability from Beneish's probit model. Above −1.78 is flagged as a likely manipulator.
- An IsolationForest (trained at startup on synthetic index data) flags unusual combinations of indexes.

---

## Tech stack

- **Backend**: Python 3.10+, FastAPI, SQLAlchemy + SQLite, pypdf, pandas
- **Retrieval and LLM**: fastembed (ONNX), FAISS, Groq API
- **ML**: XGBoost, scikit-learn, SciPy
- **Frontend**: React 19, Vite, Tailwind CSS v4, Recharts, Lucide icons

---

## Quick start

### 1. Backend

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate    macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # then put your Groq key in .env
python -m uvicorn main:app --port 8000
```

On first start the server creates `fingpt.db`, loads the sample documents, downloads the embedding model (about 70 MB) and builds the index. API docs: `http://localhost:8000/docs`.

Get a free Groq key at <https://console.groq.com/keys>. Groq retires models from time to time; if answers fail, pick a current model from <https://console.groq.com/docs/models> and set `GROQ_MODEL` in `.env`.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. The Vite dev server forwards `/api` to the backend on port 8000.

### Configuration (`backend/.env`)

| Variable | Default | Purpose |
|---|---|---|
| `GROQ_API_KEY` | — | Enables LLM answers |
| `GROQ_MODEL` | `openai/gpt-oss-120b` | Groq model ID |
| `EMBEDDING_MODEL` | `BAAI/bge-small-en-v1.5` | fastembed model. Changing it requires deleting `fingpt.db` so chunks are re-embedded |
| `FASTEMBED_CACHE_PATH` | system temp | Where the embedding model is downloaded |
| `CORS_ORIGINS` | — | Comma-separated origins, only needed if the frontend is not served through the Vite proxy |

---

## Limitations

- The sample documents (including "AuraTech Solutions") are illustrative text written for the demo, not real filings.
- The risk model and the IsolationForest use synthetic training data. Do not use their outputs for real credit or audit decisions.
- There is no authentication; run it locally.

---

## License

MIT. See [LICENSE](LICENSE).
