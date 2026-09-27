# FinGPT — Financial Intelligence Document Analysis Platform

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Python](https://img.shields.io/badge/Python-3.10%2B-blue?logo=python)](https.python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.100%2B-009688?logo=fastapi)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react)](https://reactjs.org/)
[![XGBoost](https://img.shields.io/badge/XGBoost-Enabled-orange?logo=xgboost)](https://xgboost.readthedocs.io/)

**FinGPT** is an enterprise AI-powered Financial Intelligence Platform designed for financial document ingestion, Retrieval-Augmented Generation (RAG) with Llama 3, corporate financial risk classification, and forensic accounting fraud detection.

---

## 🌟 Key Features

### 1. 🤖 RAG Conversational Financial Assistant
- **FAISS Semantic Search**: Queries indexed 10-K, 10-Q, Annual Reports, Earnings Transcripts, and Market News.
- **Citation Audit Trails**: Every answer generates clickable source citations displaying exact document title, ticker, section, page number, and confidence score.
- **Interactive Snippet Drill-Down**: Inspect raw indexed text chunks directly in a modal drawer.

### 2. 📂 Document Ingestion Pipeline
- **Automated Section Parsing**: Segments financial filings into logical section units (Risk Factors, MD&A, Consolidated Financial Statements).
- **Multi-Format Ingestion**: Supports `.pdf`, `.txt`, and `.csv` files.
- **FAISS Vector Store**: Instant embedding generation and chunk vector indexing.

### 3. 📈 XGBoost Financial Risk Prediction Lab
- **Credit Rating Equivalent**: Predicts overall company risk score (`0-100`), credit rating grade (`AAA` to `CCC`), and 1-year default probability %.
- **Feature Importance**: Visualizes risk factors (Debt-to-Equity, Interest Coverage, Current Ratio, Operating Margins).

### 4. 🔍 Forensic Accounting Fraud & Anomaly Detector
- **Beneish M-Score Calculation**: Calculates 8 financial statement manipulation indexes (`DSRI`, `GMI`, `AQI`, `SGI`, `DEPI`, `SGAI`, `TATA`, `LVGI`).
- **Isolation Forest Anomaly Detection**: Identifies aggressive revenue recognition, margin distortions, and un-hedged accrual growth.
- **Audit Red Flag Alerts**: Generates automatic warnings for earnings manipulation risks.

---

## 🚀 Tech Stack

- **Backend**: Python 3.10+, FastAPI, SQLAlchemy, SQLite, PyPDF, Pandas, NumPy
- **Machine Learning & RAG**: XGBoost, Scikit-learn, IsolationForest, FAISS Vector Search, Llama 3 Prompt Architecture
- **Frontend**: React, Vite, Recharts, Lucide Icons, Tailwind Glassmorphic CSS Design System

---

## ⚡ Quick Start

### 1. Clone & Set Up Backend

```bash
cd backend
python -m pip install -r requirements.txt
python seed_data.py
python -m uvicorn main:app --host 0.0.0.0 --port 8000
```

FastAPI server runs at `http://localhost:8000` (Swagger UI at `http://localhost:8000/docs`).

### 2. Set Up Frontend

```bash
cd frontend
npm install
npm run dev
```

React dashboard runs at `http://localhost:5173`.

---

## 📸 Screenshots & UI

- **Executive Dashboard**: Real-time stock tickers, document repository, risk charts.
- **RAG Assistant**: Llama 3 conversational QA with 99% confidence source citations.
- **Risk Lab**: Dynamic XGBoost financial slider controls and feature breakdown.
- **Fraud Detector**: Beneish M-Score forensic audit heatmap.

---

## 📄 License

MIT License. See [LICENSE](LICENSE) for details.
