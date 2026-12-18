import numpy as np
import xgboost as xgb
from scipy.stats import norm
from sklearn.ensemble import IsolationForest

RISK_FEATURES = ["Debt to Equity", "Current Ratio", "Quick Ratio", "Interest Coverage", "Operating Margin", "Asset Turnover"]
FRAUD_FEATURES = ["dsri", "gmi", "aqi", "sgi", "depi", "sgai", "tata", "lvgi"]

RISK_MODEL_NOTE = (
    "Demo model: XGBoost trained at startup on synthetic ratios labelled by a hand-written risk formula. "
    "Ratings and default probability are illustrative mappings of the score, not real credit ratings."
)
FRAUD_MODEL_NOTE = (
    "Manipulation probability is the Beneish (1999) probit of the M-Score. The anomaly flag comes from an "
    "IsolationForest trained at startup on synthetic index data."
)

class FinancialRiskPredictor:
    def __init__(self):
        # Regressor trained on synthetic data at startup (see RISK_MODEL_NOTE)
        self.risk_model = xgb.XGBRegressor(
            n_estimators=100,
            learning_rate=0.08,
            max_depth=4,
            random_state=42
        )
        # Train on baseline synthetic financial dataset
        self._train_baseline()

    def _train_baseline(self):
        rng = np.random.RandomState(42)
        n_samples = 2000
        # Columns follow RISK_FEATURES
        X_train = np.zeros((n_samples, 6))
        X_train[:, 0] = np.clip(rng.exponential(1.5, n_samples), 0.1, 8.0)          # Debt/Equity
        X_train[:, 1] = np.clip(rng.normal(1.8, 0.6, n_samples), 0.4, 4.5)          # Current Ratio
        X_train[:, 2] = np.clip(X_train[:, 1] * rng.uniform(0.5, 0.95, n_samples), 0.2, 3.5)  # Quick Ratio
        X_train[:, 3] = np.clip(rng.exponential(5.0, n_samples), -2.0, 25.0)        # Interest Coverage
        X_train[:, 4] = np.clip(rng.normal(0.15, 0.12, n_samples), -0.2, 0.45)      # Operating Margin
        X_train[:, 5] = np.clip(rng.normal(1.1, 0.4, n_samples), 0.2, 3.0)          # Asset Turnover

        # Target Risk Score: High Debt, Low Current Ratio, Low Interest Coverage -> High Risk
        y_train = (
            (X_train[:, 0] / 8.0) * 40 +
            (1.0 / (X_train[:, 1] + 0.1)) * 15 +
            (1.0 / np.maximum(X_train[:, 3] + 3.0, 0.1)) * 25 +
            (0.3 - X_train[:, 4]) * 20
        )
        y_train = np.clip(y_train, 5.0, 95.0)

        self.risk_model.fit(X_train, y_train)

    def predict_risk(self, company_name: str, ticker: str, metrics: dict) -> dict:
        d_e = float(metrics.get("debt_to_equity", 1.2))
        curr_ratio = float(metrics.get("current_ratio", 1.6))
        quick_ratio = float(metrics.get("quick_ratio", 1.2))
        int_cov = float(metrics.get("interest_coverage", 4.5))
        op_margin = float(metrics.get("operating_margin", 0.18))
        asset_turn = float(metrics.get("asset_turnover", 1.1))

        input_feat = np.array([[d_e, curr_ratio, quick_ratio, int_cov, op_margin, asset_turn]])
        predicted_risk = float(self.risk_model.predict(input_feat)[0])
        predicted_risk = round(max(5.0, min(95.0, predicted_risk)), 1)

        # Illustrative mapping from score to a 1-year default probability (not calibrated)
        default_prob = round(max(0.1, min(35.0, (predicted_risk / 100.0) ** 2 * 45)), 2)

        # Rating scale mapping
        if predicted_risk < 20:
            rating = "AAA"
        elif predicted_risk < 30:
            rating = "AA"
        elif predicted_risk < 45:
            rating = "A"
        elif predicted_risk < 60:
            rating = "BBB"
        elif predicted_risk < 75:
            rating = "BB"
        elif predicted_risk < 85:
            rating = "B"
        else:
            rating = "CCC/C"

        # Risk Factors generation based on ratios
        risk_factors = []
        if d_e > 2.0:
            risk_factors.append(f"Elevated Debt-to-Equity ratio ({d_e:.2f}) increases financial leverage risk.")
        if curr_ratio < 1.2:
            risk_factors.append(f"Working capital constrained with Current Ratio of {curr_ratio:.2f}.")
        if int_cov < 3.0:
            risk_factors.append(f"Interest Coverage Ratio ({int_cov:.2f}x) signals potential debt service pressure.")
        if op_margin < 0.08:
            risk_factors.append(f"Operating margin of {op_margin*100:.1f}% leaves low buffer for macro cost inflation.")
        if not risk_factors:
            risk_factors.append("Financial profile shows strong balance sheet liquidity and debt coverage.")

        # Per-feature SHAP contributions from the model, in risk-score points
        # (positive raises the score, negative lowers it). The last column is the bias term.
        contribs = self.risk_model.get_booster().predict(xgb.DMatrix(input_feat), pred_contribs=True)[0]
        feat_importance = {name: round(float(v), 2) for name, v in zip(RISK_FEATURES, contribs[:-1])}

        return {
            "company_name": company_name,
            "ticker": ticker.upper(),
            "overall_risk_score": predicted_risk,
            "credit_rating_equivalent": rating,
            "default_probability": default_prob,
            "liquidity_risk_score": round(max(10, 100 - curr_ratio * 40), 1),
            "volatility_index": round(15.0 + (predicted_risk * 0.3), 1),
            "leverage_score": round(min(100.0, d_e * 25.0), 1),
            "risk_factors": risk_factors,
            "metrics_input": metrics,
            "feature_importance": feat_importance,
            "model_note": RISK_MODEL_NOTE
        }

class FraudAnomalyDetector:
    def __init__(self):
        self.iso_forest = IsolationForest(n_estimators=200, contamination=0.02, random_state=42)
        self._train_anomaly_detector()

    def _train_anomaly_detector(self):
        rng = np.random.RandomState(42)
        # Synthetic index data for typical (non-manipulating) companies; columns follow FRAUD_FEATURES:
        # DSRI, GMI, AQI, SGI, DEPI, SGAI, TATA, LVGI. The forest learns what "normal" looks like.
        X_all = rng.normal(loc=[1.0, 1.0, 1.0, 1.05, 1.0, 1.0, -0.02, 1.0],
                           scale=[0.1, 0.08, 0.08, 0.1, 0.05, 0.08, 0.03, 0.08], size=(1000, 8))
        self.iso_forest.fit(X_all)

    def analyze_fraud_risk(self, company_name: str, ticker: str, financial_metrics: dict) -> dict:
        # Calculate Beneish M-Score
        # M-Score formula: -4.84 + 0.920*DSRI + 0.528*GMI + 0.404*AQI + 0.892*SGI + 0.115*DEPI - 0.172*SGAI + 4.679*TATA - 0.327*LVGI
        dsri = float(financial_metrics.get("dsri", 1.05)) # Days Sales in Receivables Index
        gmi = float(financial_metrics.get("gmi", 1.02))  # Gross Margin Index
        aqi = float(financial_metrics.get("aqi", 0.98))  # Asset Quality Index
        sgi = float(financial_metrics.get("sgi", 1.10))  # Sales Growth Index
        depi = float(financial_metrics.get("depi", 1.00))# Depreciation Index
        sgai = float(financial_metrics.get("sgai", 1.01))# SG&A Expenses Index
        tata = float(financial_metrics.get("tata", 0.01))# Total Accruals to Total Assets
        lvgi = float(financial_metrics.get("lvgi", 1.02))# Leverage Index

        m_score = (
            -4.84 
            + 0.920 * dsri 
            + 0.528 * gmi 
            + 0.404 * aqi 
            + 0.892 * sgi 
            + 0.115 * depi 
            - 0.172 * sgai 
            + 4.679 * tata 
            - 0.327 * lvgi
        )
        m_score = round(m_score, 3)

        # Beneish's model is a probit: P(manipulator) = standard normal CDF of the M-Score.
        fraud_prob = round(float(norm.cdf(m_score)), 4)

        # IsolationForest: is this combination of indexes unusual compared with the training data?
        features = np.array([[dsri, gmi, aqi, sgi, depi, sgai, tata, lvgi]])
        anomaly_score = round(float(-self.iso_forest.score_samples(features)[0]), 3)  # higher = more unusual
        is_anomaly = bool(self.iso_forest.predict(features)[0] == -1)

        # -1.78 is Beneish's (1999) cut-off; -2.22 is the stricter one from Beneish et al. (2013).
        if m_score > -1.78 and is_anomaly:
            risk_level = "Critical"
        elif m_score > -1.78:
            risk_level = "High"
        elif m_score > -2.22 or is_anomaly:
            risk_level = "Medium"
        else:
            risk_level = "Low"

        # Red flags list
        red_flags = []
        if dsri > 1.3:
            red_flags.append(f"DSRI at {dsri:.2f}: Accelerated revenue recognition relative to cash collections.")
        if sgi > 1.35 and tata > 0.08:
            red_flags.append(f"Aggressive Sales Growth ({sgi:.2f}) coupled with high accruals ratio ({tata:.2f}).")
        if aqi > 1.25:
            red_flags.append(f"Asset Quality Index ({aqi:.2f}) indicates potential capitalization of operating expenses.")
        if m_score > -1.78:
            red_flags.append(f"Beneish M-Score of {m_score:.2f} exceeds threshold (-1.78), indicating high earnings manipulation likelihood.")
        if is_anomaly:
            red_flags.append(f"IsolationForest flags this combination of indexes as unusual (anomaly score {anomaly_score:.2f}).")
        if not red_flags:
            red_flags.append("No financial statement manipulation indicators detected across Beneish M-Score sub-components.")

        anomaly_breakdown = {
            "Revenue Recognition Anomaly": round(min(1.0, max(0.0, (dsri - 1.0) * 1.5)), 2),
            "Margin Distortion": round(min(1.0, max(0.0, (gmi - 1.0) * 1.2)), 2),
            "Asset Capitalization Risk": round(min(1.0, max(0.0, (aqi - 1.0) * 1.4)), 2),
            "Accrual Distortion Index": round(min(1.0, max(0.0, (tata + 0.05) * 3.0)), 2),
            "Leverage Shift": round(min(1.0, max(0.0, (lvgi - 1.0) * 1.1)), 2),
        }

        return {
            "company_name": company_name,
            "ticker": ticker.upper(),
            "fraud_probability": fraud_prob,
            "risk_level": risk_level,
            "beneish_m_score": m_score,
            "beneish_threshold": -1.78,
            "is_manipulator_suspect": bool(m_score > -1.78),
            "anomaly_score": anomaly_score,
            "is_anomaly": is_anomaly,
            "model_note": FRAUD_MODEL_NOTE,
            "red_flags": red_flags,
            "anomaly_breakdown": anomaly_breakdown,
            "input_metrics": {
                "dsri": dsri, "gmi": gmi, "aqi": aqi, "sgi": sgi,
                "depi": depi, "sgai": sgai, "tata": tata, "lvgi": lvgi
            }
        }

risk_predictor = FinancialRiskPredictor()
fraud_detector = FraudAnomalyDetector()
