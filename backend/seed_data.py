from sqlalchemy.orm import Session
from database import init_db, SessionLocal, DocumentDB, DocumentChunkDB, RiskAssessmentDB, FraudAlertDB
from ingestion import ingestion_pipeline
from ml_models import risk_predictor, fraud_detector
import datetime

SAMPLE_DOCS = [
    {
        "title": "Apple Inc. (AAPL) FY2025 10-K Annual Report",
        "filename": "AAPL_FY2025_10K.txt",
        "ticker": "AAPL",
        "category": "10-K",
        "period": "FY2025",
        "content": """
Item 1. Business & Segment Revenue Overview
Apple Inc. designs, manufactures, and markets smartphones, personal computers, tablets, wearables, and accessories, and sells a variety of related services. Total net sales reached $391.0 billion in FY2025, driven by strong Services growth (+14% YoY to $96.2 billion) and iPhone demand ($201.2 billion).

Item 1A. Risk Factors
The Company's business, financial condition, and results of operations could be materially adversely affected by several risk factors:
1. Supply Chain Concentration: Manufacturing is performed primarily by third-party outsourcing partners located in Asia. Geopolitical tensions, trade tariffs, or operational disruptions in East Asia could impair component availability and gross margin.
2. Global Macroeconomic Volatility & Currency Fluctuations: Foreign currency exchange rate fluctuations impact net sales, as international operations account for over 58% of consolidated revenue.
3. Rapid Technological Innovation & AI Competition: The market for consumer electronics and generative AI integration is intensely competitive. Failure to successfully commercialize Apple Intelligence features could result in market share erosion.
4. Regulatory & Antitrust Scrutiny: Ongoing legal and regulatory proceedings regarding App Store commission models in the European Union (Digital Markets Act) and US Department of Justice antitrust lawsuits pose compliance costs.

Item 7. Management's Discussion and Analysis of Financial Condition (MD&A)
Net income for FY2025 was $93.7 billion, compared to $97.0 billion in FY2024. Gross margin was 46.2%, expanding 150 basis points year-over-year due to favorable product mix toward high-margin Services.
Operating Expenses: Research and Development (R&D) expenses were $31.4 billion, reflecting increased investment in artificial intelligence, silicon architecture, and Spatial Computing. Selling, General, and Administrative (SG&A) expenses totaled $25.1 billion.
Capital Resources: Cash, cash equivalents, and marketable securities totaled $156.8 billion at fiscal year-end. Operating cash flow of $118.2 billion enabled $90 billion in share repurchases and $15 billion in cash dividends.

Item 8. Consolidated Financial Statements
Balance Sheet Summary (in millions):
- Total Current Assets: $143,500
- Total Current Liabilities: $135,200 (Current Ratio: 1.06)
- Total Term Debt: $95,000
- Shareholders' Equity: $62,100
- Debt-to-Equity Ratio: 1.53x
- Interest Coverage Ratio: 28.4x
"""
    },
    {
        "title": "Tesla Inc. (TSLA) Q4 2025 Financial Statement & Risk Report",
        "filename": "TSLA_Q4_2025_Earnings.txt",
        "ticker": "TSLA",
        "category": "10-Q",
        "period": "Q4 2025",
        "content": """
Item 1. Financial Statement Highlights & Segment Performance
Tesla Inc. announced Q4 2025 total revenues of $28.5 billion (+8% YoY). Automotive revenues reached $22.1 billion, while Energy Storage and Generation revenue surged 62% YoY to $3.8 billion driven by Megapack deployment acceleration. Services and Other revenue reached $2.6 billion.

Item 1A. Risk Factors & Operational Challenges
1. Automotive Gross Margin Compression: Average selling price (ASP) reductions and competitive EV discounting in China and Europe compressed automotive gross margin (ex-regulatory credits) to 17.2%.
2. Full Self-Driving (FSD) & Autonomous Robotaxi Regulation: Commercial rollout of Cybercab autonomous fleet requires federal and state regulatory approvals across multi-jurisdictional frameworks.
3. Battery Raw Material Price Volatility: Fluctuations in lithium, nickel, and cobalt prices impact cell manufacturing costs and battery pack unit economics.
4. Capital Intensity of AI Compute Clusters: Investments in Dojo supercomputers and NVIDIA H100/H200 cluster expansions require high annual CapEx ($11.5 billion annualized).

Item 7. MD&A & Liquidity Analysis
Operating Income for Q4 2025 was $2.4 billion (Operating Margin: 8.4%). Free Cash Flow generation reached $3.1 billion in Q4, supported by inventory drawdown and efficient working capital management.
Liquidity Position: Total Cash, cash equivalents, and investments ended Q4 at $33.6 billion. Debt to Equity ratio stands at 0.18x, maintaining an ultra-lean balance sheet leverage structure.
Interest Coverage Ratio: 34.2x. Current Ratio: 1.74x.
"""
    },
    {
        "title": "NVIDIA Corp (NVDA) AI Market Intelligence & Risk Analysis",
        "filename": "NVDA_Market_Intelligence_2026.txt",
        "ticker": "NVDA",
        "category": "Market News",
        "period": "Q1 2026",
        "content": """
Market Intelligence Summary: Accelerated Computing & AI Demand Momentum
NVIDIA Corporation continues to lead the global AI hardware ecosystem with Data Center segment revenues reaching record levels. Key growth drivers include hyperscaler AI CapEx expansion, enterprise LLM adoption, and sovereign AI compute initiatives across North America, Asia-Pacific, and Western Europe.

Key Financial Ratios & Risk Profile:
- Net Sales Growth YoY: +122%
- Gross Margin: 75.2% (driven by Blackwell and Hopper architecture pricing power)
- Operating Margin: 61.5%
- Debt to Equity: 0.32x
- Current Ratio: 4.15x
- Quick Ratio: 3.65x
- Interest Coverage Ratio: 62.0x

Risk & Geopolitical Exposure:
1. Supply Chain Single-Point Sensitivity: Semiconductor fabrication relies heavily on TSMC (Taiwan Semiconductor Manufacturing Co.) for advanced 4nm/3nm packaging (CoWoS).
2. Export Control Restrictions: US Department of Commerce restrictions on high-performance AI chip exports to restricted jurisdictions limit addressable TAM in select regional markets.
3. Customer Concentration Risk: Top 4 cloud service providers represent approximately 42% of Data Center revenue segment.
"""
    },
    {
        "title": "Forensic Audit Case Study: Synthetic Red Flag Entity (AuraTech)",
        "filename": "AuraTech_Audit_RedFlags.txt",
        "ticker": "ATCH",
        "category": "Audit Report",
        "period": "FY2025",
        "content": """
Independent Forensic Audit Report: AuraTech Solutions Inc.
Summary of Forensic Accounting Findings & Beneish M-Score Anomalies:
AuraTech reported revenue growth of +45% YoY to $420 million. However, forensic analysis revealed significant earnings manipulation signals across statement components:

Detected Anomaly Indicators:
1. Days Sales in Receivables Index (DSRI): 1.85 (Normal threshold < 1.05). Receivables expanded by 92% while revenue grew 45%, indicating premature revenue recognition or channel stuffing.
2. Gross Margin Index (GMI): 1.42 (Deteriorating gross margin masked by inventory capitalization).
3. Total Accruals to Total Assets (TATA): 0.16 (Normal < 0.02). Cash Flow from Operations was -$18 million despite reported Net Income of $52 million.
4. Calculated Beneish M-Score: -1.12 (Exceeds manipulation threshold of -1.78).

Conclusion: High probability of financial statement distortion and revenue overstatement requiring immediate regulatory reporting.
"""
    }
]

def seed_database():
    db = SessionLocal()

    # Check if already seeded
    existing_docs = db.query(DocumentDB).count()
    if existing_docs > 0:
        print("Database already contains records. Skipping seed.")
        db.close()
        return

    print("Seeding FinGPT sample documents...")
    for sdoc in SAMPLE_DOCS:
        ingestion_pipeline.ingest_raw_text(
            db=db,
            title=sdoc["title"],
            filename=sdoc["filename"],
            content=sdoc["content"],
            category=sdoc["category"],
            ticker=sdoc["ticker"],
            period=sdoc["period"]
        )

    print("Seeding Risk Assessments & Fraud Alerts...")
    # Seed ML Risk Assessment records
    aapl_metrics = {"debt_to_equity": 1.53, "current_ratio": 1.06, "quick_ratio": 0.88, "interest_coverage": 28.4, "operating_margin": 0.308, "asset_turnover": 1.15}
    tsla_metrics = {"debt_to_equity": 0.18, "current_ratio": 1.74, "quick_ratio": 1.35, "interest_coverage": 34.2, "operating_margin": 0.084, "asset_turnover": 0.95}
    nvda_metrics = {"debt_to_equity": 0.32, "current_ratio": 4.15, "quick_ratio": 3.65, "interest_coverage": 62.0, "operating_margin": 0.615, "asset_turnover": 1.45}
    atch_metrics = {"debt_to_equity": 3.45, "current_ratio": 0.72, "quick_ratio": 0.45, "interest_coverage": 1.12, "operating_margin": 0.124, "asset_turnover": 0.60}

    for comp, tkr, met in [("Apple Inc.", "AAPL", aapl_metrics), ("Tesla Inc.", "TSLA", tsla_metrics), ("NVIDIA Corp", "NVDA", nvda_metrics), ("AuraTech Solutions", "ATCH", atch_metrics)]:
        pred = risk_predictor.predict_risk(comp, tkr, met)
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

    # Seed Fraud Alerts
    atch_fraud = {"dsri": 1.85, "gmi": 1.42, "aqi": 1.35, "sgi": 1.45, "depi": 0.75, "sgai": 1.10, "tata": 0.16, "lvgi": 1.30}
    aapl_fraud = {"dsri": 1.02, "gmi": 0.98, "aqi": 0.95, "sgi": 1.08, "depi": 1.00, "sgai": 1.01, "tata": -0.02, "lvgi": 1.05}

    for comp, tkr, met in [("AuraTech Solutions", "ATCH", atch_fraud), ("Apple Inc.", "AAPL", aapl_fraud)]:
        fres = fraud_detector.analyze_fraud_risk(comp, tkr, met)
        f_db = FraudAlertDB(
            company_name=fres["company_name"],
            ticker=fres["ticker"],
            fraud_probability=fres["fraud_probability"],
            risk_level=fres["risk_level"],
            beneish_m_score=fres["beneish_m_score"],
            red_flags=fres["red_flags"],
            anomaly_breakdown=fres["anomaly_breakdown"]
        )
        db.add(f_db)

    db.commit()
    db.close()
    print("Seeding completed successfully!")

if __name__ == "__main__":
    init_db()
    seed_database()
