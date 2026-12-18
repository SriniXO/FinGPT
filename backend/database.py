import datetime
import os

from sqlalchemy import create_engine, inspect, text, Column, Integer, String, Float, Text, DateTime, ForeignKey, JSON, LargeBinary
from sqlalchemy.orm import declarative_base, sessionmaker, relationship

BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
SQLALCHEMY_DATABASE_URL = f"sqlite:///{os.path.join(BACKEND_DIR, 'fingpt.db')}"


def _utcnow():
    return datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class DocumentDB(Base):
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), index=True)
    filename = Column(String(255))
    file_type = Column(String(50)) # pdf, txt, csv, json
    category = Column(String(100)) # 10-K, 10-Q, Earnings Call, Market News, Balance Sheet
    ticker = Column(String(20), index=True, nullable=True)
    period = Column(String(50), nullable=True) # FY2025, Q4 2025, etc.
    upload_date = Column(DateTime, default=_utcnow)
    file_size_bytes = Column(Integer, default=0)
    chunk_count = Column(Integer, default=0)
    status = Column(String(50), default="Indexed") # Ingesting, Indexed, Failed
    summary = Column(Text, nullable=True)

    chunks = relationship("DocumentChunkDB", back_populates="document", cascade="all, delete-orphan")

class DocumentChunkDB(Base):
    __tablename__ = "document_chunks"

    id = Column(Integer, primary_key=True, index=True)
    document_id = Column(Integer, ForeignKey("documents.id"))
    section_name = Column(String(255), default="General")
    chunk_index = Column(Integer)
    page_number = Column(Integer, default=1)
    content = Column(Text)
    token_count = Column(Integer, default=0)
    embedding = Column(LargeBinary, nullable=True)  # float32 vector, L2-normalized

    document = relationship("DocumentDB", back_populates="chunks")

class RiskAssessmentDB(Base):
    __tablename__ = "risk_assessments"

    id = Column(Integer, primary_key=True, index=True)
    company_name = Column(String(255))
    ticker = Column(String(20), index=True)
    assessment_date = Column(DateTime, default=_utcnow)
    overall_risk_score = Column(Float) # 0 to 100 (higher = riskier)
    credit_rating_equivalent = Column(String(10)) # AAA, AA, A, BBB, BB, B, CCC
    default_probability = Column(Float) # %
    liquidity_risk_score = Column(Float)
    volatility_index = Column(Float)
    leverage_score = Column(Float)
    risk_factors = Column(JSON) # List of key risk statements
    metrics_input = Column(JSON) # Debt/Equity, Current Ratio, EBITDA Margin, etc.

class FraudAlertDB(Base):
    __tablename__ = "fraud_alerts"

    id = Column(Integer, primary_key=True, index=True)
    company_name = Column(String(255))
    ticker = Column(String(20), index=True)
    detected_at = Column(DateTime, default=_utcnow)
    fraud_probability = Column(Float) # 0 to 1.0
    risk_level = Column(String(50)) # Low, Medium, High, Critical
    beneish_m_score = Column(Float) # > -1.78 indicates potential manipulation
    red_flags = Column(JSON) # List of detected anomalies
    anomaly_breakdown = Column(JSON) # Category scores

class ChatQueryDB(Base):
    __tablename__ = "chat_queries"

    id = Column(Integer, primary_key=True, index=True)
    user_query = Column(Text)
    llm_response = Column(Text)
    citations = Column(JSON) # List of source citations
    timestamp = Column(DateTime, default=_utcnow)
    latency_ms = Column(Float, default=0.0)

def init_db():
    Base.metadata.create_all(bind=engine)
    # Databases created before embeddings were stored lack this column.
    cols = {c["name"] for c in inspect(engine).get_columns("document_chunks")}
    if "embedding" not in cols:
        with engine.begin() as conn:
            conn.execute(text("ALTER TABLE document_chunks ADD COLUMN embedding BLOB"))

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
