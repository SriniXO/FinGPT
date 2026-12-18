import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  ShieldAlert, 
  Activity, 
  CheckCircle2, 
  AlertTriangle, 
  Layers,
  Sparkles,
  BarChart2
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts';
import axios from 'axios';

export default function RiskPredictorLab() {
  const [companyName, setCompanyName] = useState('Apple Inc.');
  const [ticker, setTicker] = useState('AAPL');
  const [debtToEquity, setDebtToEquity] = useState(1.53);
  const [currentRatio, setCurrentRatio] = useState(1.06);
  const [quickRatio, setQuickRatio] = useState(0.88);
  const [interestCoverage, setInterestCoverage] = useState(28.4);
  const [operatingMargin, setOperatingMargin] = useState(0.308);
  const [assetTurnover, setAssetTurnover] = useState(1.15);

  const [riskResult, setRiskResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const runPrediction = async () => {
    setLoading(true);
    try {
      const res = await axios.post('/api/ml/risk-predict', {
        company_name: companyName,
        ticker: ticker,
        debt_to_equity: parseFloat(debtToEquity),
        current_ratio: parseFloat(currentRatio),
        quick_ratio: parseFloat(quickRatio),
        interest_coverage: parseFloat(interestCoverage),
        operating_margin: parseFloat(operatingMargin),
        asset_turnover: parseFloat(assetTurnover)
      });
      setRiskResult(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runPrediction();
  }, []);

  const loadPreset = (presetName) => {
    if (presetName === 'AAPL') {
      setCompanyName('Apple Inc.'); setTicker('AAPL');
      setDebtToEquity(1.53); setCurrentRatio(1.06); setQuickRatio(0.88);
      setInterestCoverage(28.4); setOperatingMargin(0.308); setAssetTurnover(1.15);
    } else if (presetName === 'TSLA') {
      setCompanyName('Tesla Inc.'); setTicker('TSLA');
      setDebtToEquity(0.18); setCurrentRatio(1.74); setQuickRatio(1.35);
      setInterestCoverage(34.2); setOperatingMargin(0.084); setAssetTurnover(0.95);
    } else if (presetName === 'DISTRESSED') {
      setCompanyName('High Leverage Enterprise'); setTicker('HLEV');
      setDebtToEquity(4.80); setCurrentRatio(0.65); setQuickRatio(0.40);
      setInterestCoverage(1.10); setOperatingMargin(0.025); setAssetTurnover(0.70);
    }
  };

  const featImportanceData = riskResult && riskResult.feature_importance ? Object.keys(riskResult.feature_importance).map((k) => ({
    name: k,
    val: riskResult.feature_importance[k]
  })) : [];

  return (
    <div className="space-y-8 animate-fadeIn max-w-6xl mx-auto">
      
      {/* Header Banner */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-semibold mb-2">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>XGBoost Regressor · Demo (synthetic training data)</span>
          </div>
          <h2 className="text-xl font-bold text-white">Financial Credit & Default Risk Simulator</h2>
          <p className="text-xs text-slate-400 mt-1">Predict overall risk score, credit rating equivalent, and default probability using gradient boosted trees trained on synthetic data. Illustrative only, not a credit rating.</p>
        </div>

        {/* Preset Selectors */}
        <div className="flex items-center space-x-2">
          <span className="text-xs text-slate-400 font-medium">Presets:</span>
          <button
            onClick={() => loadPreset('AAPL')}
            className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-cyan-400 text-xs font-mono hover:bg-slate-800"
          >
            AAPL
          </button>
          <button
            onClick={() => loadPreset('TSLA')}
            className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-cyan-400 text-xs font-mono hover:bg-slate-800"
          >
            TSLA
          </button>
          <button
            onClick={() => loadPreset('DISTRESSED')}
            className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-rose-400 text-xs font-mono hover:bg-slate-800"
          >
            High Risk
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Input Parameters Form */}
        <div className="glass-panel rounded-2xl p-6 border border-slate-800 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
            <BarChart2 className="w-4 h-4 text-cyan-400" />
            <span>Financial Metric Inputs</span>
          </h3>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Company & Ticker</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="bg-slate-900 border border-slate-800 text-slate-100 rounded-xl px-3 py-2 text-xs outline-none"
                />
                <input
                  type="text"
                  value={ticker}
                  onChange={(e) => setTicker(e.target.value)}
                  className="bg-slate-900 border border-slate-800 text-slate-100 rounded-xl px-3 py-2 text-xs outline-none font-mono"
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1">
                <span>Debt to Equity Ratio</span>
                <span className="text-cyan-400 font-mono">{debtToEquity}x</span>
              </div>
              <input
                type="range"
                min="0.0"
                max="6.0"
                step="0.05"
                value={debtToEquity}
                onChange={(e) => setDebtToEquity(e.target.value)}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1">
                <span>Current Ratio (Liquidity)</span>
                <span className="text-cyan-400 font-mono">{currentRatio}x</span>
              </div>
              <input
                type="range"
                min="0.3"
                max="4.0"
                step="0.05"
                value={currentRatio}
                onChange={(e) => setCurrentRatio(e.target.value)}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1">
                <span>Interest Coverage Ratio</span>
                <span className="text-cyan-400 font-mono">{interestCoverage}x</span>
              </div>
              <input
                type="range"
                min="-2.0"
                max="50.0"
                step="0.5"
                value={interestCoverage}
                onChange={(e) => setInterestCoverage(e.target.value)}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1">
                <span>Operating Profit Margin</span>
                <span className="text-cyan-400 font-mono">{(operatingMargin * 100).toFixed(1)}%</span>
              </div>
              <input
                type="range"
                min="-0.2"
                max="0.6"
                step="0.01"
                value={operatingMargin}
                onChange={(e) => setOperatingMargin(e.target.value)}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1">
                <span>Asset Turnover Ratio</span>
                <span className="text-cyan-400 font-mono">{assetTurnover}x</span>
              </div>
              <input
                type="range"
                min="0.2"
                max="2.5"
                step="0.05"
                value={assetTurnover}
                onChange={(e) => setAssetTurnover(e.target.value)}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>
          </div>

          <button
            onClick={runPrediction}
            disabled={loading}
            className="w-full mt-4 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:opacity-95 text-white font-medium text-xs flex items-center justify-center space-x-2 transition shadow-lg shadow-cyan-500/20"
          >
            {loading ? <Activity className="w-4 h-4 animate-spin" /> : <TrendingUp className="w-4 h-4" />}
            <span>{loading ? 'Evaluating Model...' : 'Calculate XGBoost Risk Score'}</span>
          </button>
        </div>

        {/* Prediction Output & Feature Importance */}
        {riskResult && (
          <div className="lg:col-span-2 space-y-6">
            
            {/* Score & Rating Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="glass-panel rounded-2xl p-5 border border-slate-800 text-center">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Overall Risk Score</span>
                <div className={`text-4xl font-extrabold mt-2 ${
                  riskResult.overall_risk_score > 60 ? 'text-rose-400' : riskResult.overall_risk_score > 35 ? 'text-amber-400' : 'text-emerald-400'
                }`}>
                  {riskResult.overall_risk_score}/100
                </div>
                <span className="text-[11px] text-slate-500 mt-1 block">0 = Lowest Risk | 100 = High Risk</span>
              </div>

              <div className="glass-panel rounded-2xl p-5 border border-slate-800 text-center">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Credit Rating Equivalent</span>
                <div className="text-4xl font-extrabold text-cyan-400 mt-2 font-mono">
                  {riskResult.credit_rating_equivalent}
                </div>
                <span className="text-[11px] text-slate-500 mt-1 block">Illustrative mapping of score</span>
              </div>

              <div className="glass-panel rounded-2xl p-5 border border-slate-800 text-center">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Default Probability</span>
                <div className="text-4xl font-extrabold text-indigo-400 mt-2 font-mono">
                  {riskResult.default_probability}%
                </div>
                <span className="text-[11px] text-slate-500 mt-1 block">Illustrative, not calibrated</span>
              </div>
            </div>

            {/* Risk Factors Bullet Points */}
            <div className="glass-panel rounded-2xl p-6 border border-slate-800 space-y-3">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                <span>Identified Risk Factor Drivers</span>
              </h4>
              <ul className="space-y-2 text-xs text-slate-300">
                {riskResult.risk_factors.map((rf, idx) => (
                  <li key={idx} className="flex items-start gap-2 bg-slate-900/60 p-3 rounded-xl border border-slate-800">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>{rf}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Feature Importance Chart */}
            <div className="glass-panel rounded-2xl p-6 border border-slate-800">
              <h4 className="text-sm font-bold text-white mb-1">Feature Contributions (SHAP)</h4>
              <p className="text-[11px] text-slate-400 mb-4">Risk-score points each input adds (+) or removes (−) for this prediction, from the model itself.</p>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={featImportanceData} layout="vertical" margin={{ top: 0, right: 20, left: 40, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis type="number" stroke="#64748b" tick={{ fontSize: 11 }} />
                    <YAxis dataKey="name" type="category" stroke="#94a3b8" tick={{ fontSize: 11 }} width={120} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc', borderRadius: '8px' }} />
                    <Bar dataKey="val" fill="#38bdf8" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>
        )}

      </div>

    </div>
  );
}
