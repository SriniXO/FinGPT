import os
import re
import uuid
from contextlib import asynccontextmanager
from typing import Optional

from dotenv import load_dotenv

# Load backend/.env before importing modules that read settings at import time.
load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"))

from fastapi import FastAPI, Depends, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session

import llm
from database import BACKEND_DIR, SessionLocal, init_db, get_db, DocumentDB, DocumentChunkDB, RiskAssessmentDB, FraudAlertDB, ChatQueryDB
from seed_data import seed_database
from rag_engine import rag_engine
from ml_models import risk_predictor, fraud_detector
from ingestion import ingestion_pipeline
from vector_store import vector_store, EMBEDDING_MODEL

UPLOAD_DIR = os.path.join(BACKEND_DIR, "uploaded_docs")
MAX_UPLOAD_BYTES = 25 * 1024 * 1024
ALLOWED_EXTENSIONS = {".pdf", ".txt", ".csv"}


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    seed_database()
    db = SessionLocal()
    try:
        vector_store.rebuild(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="FinGPT - Financial Intelligence Document Analysis Platform API",
    version="1.1.0",
    description="Financial document Q&A with embedding search (FAISS) and a Groq-hosted LLM, plus demo risk and fraud models.",
    lifespan=lifespan,
)

# The Vite dev server proxies /api, so browsers need no CORS in development.
# Set CORS_ORIGINS (comma-separated) when the frontend is served from another origin.
_cors_origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "").split(",") if o.strip()]
if _cors_origins:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=_cors_origins,
        allow_methods=["GET", "POST"],
        allow_headers=["*"],
    )

# Request Schemas
class RAGQueryRequest(BaseModel):
    query: str
    category_filter: Optional[str] = "All"
    ticker_filter: Optional[str] = "All"

class RiskPredictionRequest(BaseModel):
    company_name: str
    ticker: str
    debt_to_equity: float = 1.2
    current_ratio: float = 1.6
    quick_ratio: float = 1.2
    interest_coverage: float = 4.5
    operating_margin: float = 0.18
    asset_turnover: float = 1.1

class FraudDetectionRequest(BaseModel):
    company_name: str
    ticker: str
    dsri: float = 1.05
    gmi: float = 1.02
    aqi: float = 0.98
    sgi: float = 1.10
    depi: float = 1.00
    sgai: float = 1.01
    tata: float = 0.01
    lvgi: float = 1.02

@app.get("/api/health")
def health_check():
    return {
        "status": "online",
        "platform": "FinGPT Financial Intelligence Engine",
        "version": "1.1.0",
        "llm_configured": llm.is_configured(),
        "llm_model": llm.model_name() if llm.is_configured() else None,
        "embedding_model": EMBEDDING_MODEL,
        "indexed_vectors": vector_store.size,
    }

@app.get("/api/overview")
def get_overview_stats(db: Session = Depends(get_db)):
    doc_count = db.query(DocumentDB).count()
    chunk_count = db.query(DocumentChunkDB).count()
    query_count = db.query(ChatQueryDB).count()
    alert_count = db.query(FraudAlertDB).filter(FraudAlertDB.risk_level.in_(["High", "Critical"])).count()
    
    recent_docs = db.query(DocumentDB).order_by(DocumentDB.upload_date.desc()).limit(5).all()
    recent_risks = db.query(RiskAssessmentDB).order_by(RiskAssessmentDB.assessment_date.desc()).limit(4).all()

    return {
        "stats": {
            "total_documents": doc_count,
            "indexed_chunks": chunk_count,
            "rag_queries_processed": query_count,
            "active_fraud_alerts": alert_count,
            "llm_model": llm.model_name() if llm.is_configured() else None,
            "embedding_model": EMBEDDING_MODEL,
            "ml_models": ["XGBoost risk regressor (synthetic training data)", "Beneish M-Score + IsolationForest"]
        },
        "recent_documents": [
            {
                "id": doc.id,
                "title": doc.title,
                "ticker": doc.ticker,
                "category": doc.category,
                "upload_date": doc.upload_date.strftime("%Y-%m-%d"),
                "chunk_count": doc.chunk_count,
                "status": doc.status
            } for doc in recent_docs
        ],
        "recent_risk_assessments": [
            {
                "id": r.id,
                "company_name": r.company_name,
                "ticker": r.ticker,
                "overall_risk_score": r.overall_risk_score,
                "credit_rating": r.credit_rating_equivalent,
                "default_prob": r.default_probability
            } for r in recent_risks
        ]
    }

@app.get("/api/documents")
def list_documents(
    category: Optional[str] = None,
    ticker: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(DocumentDB)
    if category and category != "All":
        query = query.filter(DocumentDB.category == category)
    if ticker and ticker != "All":
        query = query.filter(DocumentDB.ticker == ticker)
        
    docs = query.order_by(DocumentDB.upload_date.desc()).all()
    return [
        {
            "id": doc.id,
            "title": doc.title,
            "filename": doc.filename,
            "file_type": doc.file_type,
            "category": doc.category,
            "ticker": doc.ticker,
            "period": doc.period,
            "upload_date": doc.upload_date.strftime("%Y-%m-%d %H:%M"),
            "file_size_bytes": doc.file_size_bytes,
            "chunk_count": doc.chunk_count,
            "status": doc.status,
            "summary": doc.summary
        } for doc in docs
    ]

@app.get("/api/documents/{doc_id}")
def get_document_details(doc_id: int, db: Session = Depends(get_db)):
    doc = db.query(DocumentDB).filter(DocumentDB.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
        
    chunks = db.query(DocumentChunkDB).filter(DocumentChunkDB.document_id == doc_id).all()
    return {
        "id": doc.id,
        "title": doc.title,
        "filename": doc.filename,
        "category": doc.category,
        "ticker": doc.ticker,
        "period": doc.period,
        "summary": doc.summary,
        "chunk_count": len(chunks),
        "chunks": [
            {
                "id": c.id,
                "section_name": c.section_name,
                "page_number": c.page_number,
                "content": c.content,
                "token_count": c.token_count
            } for c in chunks
        ]
    }

@app.post("/api/documents/upload")
async def upload_document(
    file: UploadFile = File(...),
    title: str = Form(...),
    category: str = Form("10-K"),
    ticker: Optional[str] = Form(None),
    period: Optional[str] = Form(None),
    db: Session = Depends(get_db)
):
    # Never use the client's filename as a path: keep only a safe base name.
    original_name = os.path.basename((file.filename or "").replace("\\", "/"))
    ext = os.path.splitext(original_name)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"Unsupported file type '{ext or 'none'}'. Allowed: .pdf, .txt, .csv")
    safe_name = re.sub(r"[^A-Za-z0-9._-]", "_", original_name) or f"upload{ext}"

    data = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="File is larger than 25 MB")
    if not data:
        raise HTTPException(status_code=400, detail="File is empty")

    os.makedirs(UPLOAD_DIR, exist_ok=True)
    file_path = os.path.join(UPLOAD_DIR, f"{uuid.uuid4().hex[:8]}_{safe_name}")
    with open(file_path, "wb") as buffer:
        buffer.write(data)

    ticker = (ticker or "").strip().upper() or None
    period = (period or "").strip() or None
    try:
        if ext == ".pdf":
            doc = ingestion_pipeline.ingest_pdf_file(db=db, file_path=file_path, title=title, category=category, ticker=ticker, period=period)
        elif ext == ".csv":
            doc = ingestion_pipeline.ingest_csv_file(db=db, file_path=file_path, title=title, category=category, ticker=ticker, period=period)
        else:
            content = data.decode("utf-8", errors="ignore")
            doc = ingestion_pipeline.ingest_raw_text(db=db, title=title, filename=safe_name, content=content, category=category, ticker=ticker, period=period)
    except Exception as exc:
        db.rollback()
        os.remove(file_path)
        raise HTTPException(status_code=422, detail=f"Could not ingest file: {exc}")

    return {
        "message": "Document ingested, chunked and embedded",
        "document_id": doc.id,
        "title": doc.title,
        "chunks_indexed": doc.chunk_count
    }

@app.post("/api/rag/query")
def process_rag_query(req: RAGQueryRequest, db: Session = Depends(get_db)):
    if not req.query.strip():
        raise HTTPException(status_code=400, detail="Query text cannot be empty")
        
    result = rag_engine.generate_response(
        db=db,
        query=req.query,
        category_filter=req.category_filter,
        ticker_filter=req.ticker_filter
    )

    # Save to history DB
    q_db = ChatQueryDB(
        user_query=req.query,
        llm_response=result["response"],
        citations=result["citations"],
        latency_ms=result["latency_ms"]
    )
    db.add(q_db)
    db.commit()

    return result

@app.post("/api/ml/risk-predict")
def run_risk_prediction(req: RiskPredictionRequest, db: Session = Depends(get_db)):
    metrics = {
        "debt_to_equity": req.debt_to_equity,
        "current_ratio": req.current_ratio,
        "quick_ratio": req.quick_ratio,
        "interest_coverage": req.interest_coverage,
        "operating_margin": req.operating_margin,
        "asset_turnover": req.asset_turnover
    }
    pred = risk_predictor.predict_risk(req.company_name, req.ticker, metrics)

    # Save assessment record
    r_db = RiskAssessmentDB(
        company_name=pred["company_name"],
        ticker=pred["ticker"],
        overall_risk_score=pred["overall_risk_score"],
        credit_rating_equivalent=pred["credit_rating_equivalent"],
        default_probability=pred["default_probability"],
        liquidity_risk_score=pred["liquidity_risk_score"],
        volatility_index=pred["volatility_index"],
        leverage_score=pred["leverage_score"],
        risk_factors=pred["risk_factors"],
        metrics_input=pred["metrics_input"]
    )
    db.add(r_db)
    db.commit()

    return pred

@app.get("/api/ml/risk-history")
def get_risk_history(db: Session = Depends(get_db)):
    records = db.query(RiskAssessmentDB).order_by(RiskAssessmentDB.assessment_date.desc()).all()
    return [
        {
            "id": r.id,
            "company_name": r.company_name,
            "ticker": r.ticker,
            "assessment_date": r.assessment_date.strftime("%Y-%m-%d %H:%M"),
            "overall_risk_score": r.overall_risk_score,
            "credit_rating": r.credit_rating_equivalent,
            "default_probability": r.default_probability,
            "liquidity_risk_score": r.liquidity_risk_score,
            "volatility_index": r.volatility_index,
            "risk_factors": r.risk_factors,
            "metrics": r.metrics_input
        } for r in records
    ]

@app.post("/api/ml/fraud-detect")
def run_fraud_detection(req: FraudDetectionRequest, db: Session = Depends(get_db)):
    metrics = {
        "dsri": req.dsri,
        "gmi": req.gmi,
        "aqi": req.aqi,
        "sgi": req.sgi,
        "depi": req.depi,
        "sgai": req.sgai,
        "tata": req.tata,
        "lvgi": req.lvgi
    }
    analysis = fraud_detector.analyze_fraud_risk(req.company_name, req.ticker, metrics)

    f_db = FraudAlertDB(
        company_name=analysis["company_name"],
        ticker=analysis["ticker"],
        fraud_probability=analysis["fraud_probability"],
        risk_level=analysis["risk_level"],
        beneish_m_score=analysis["beneish_m_score"],
        red_flags=analysis["red_flags"],
        anomaly_breakdown=analysis["anomaly_breakdown"]
    )
    db.add(f_db)
    db.commit()

    return analysis

@app.get("/api/ml/fraud-alerts")
def get_fraud_alerts(db: Session = Depends(get_db)):
    alerts = db.query(FraudAlertDB).order_by(FraudAlertDB.detected_at.desc()).all()
    return [
        {
            "id": a.id,
            "company_name": a.company_name,
            "ticker": a.ticker,
            "detected_at": a.detected_at.strftime("%Y-%m-%d %H:%M"),
            "fraud_probability": a.fraud_probability,
            "risk_level": a.risk_level,
            "beneish_m_score": a.beneish_m_score,
            "red_flags": a.red_flags,
            "anomaly_breakdown": a.anomaly_breakdown
        } for a in alerts
    ]

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
