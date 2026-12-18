import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  AlertOctagon, 
  CheckCircle2, 
  Activity, 
  Sparkles,
  FileCheck,
  Zap
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts';
import axios from 'axios';

export default function FraudDetectionLab() {
  const [companyName, setCompanyName] = useState('AuraTech Solutions');
  const [ticker, setTicker] = useState('ATCH');

  // Beneish M-Score Sub-components
  const [dsri, setDsri] = useState(1.85); // Receivables Index
  const [gmi, setGmi] = useState(1.42);   // Gross Margin Index
  const [aqi, setAqi] = useState(1.35);   // Asset Quality Index
  const [sgi, setSgi] = useState(1.45);   // Sales Growth Index
  const [depi, setDepi] = useState(0.75);  // Depreciation Index
  const [sgai, setSgai] = useState(1.10);  // SG&A Index
  const [tata, setTata] = useState(0.16);  // Total Accruals to Assets
  const [lvgi, setLvgi] = useState(1.30);  // Leverage Index

  const [fraudResult, setFraudResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const runFraudAnalysis = async () => {
    setLoading(true);
    try {
      const res = await axios.post('/api/ml/fraud-detect', {
        company_name: companyName,
        ticker: ticker,
        dsri: parseFloat(dsri),
        gmi: parseFloat(gmi),
        aqi: parseFloat(aqi),
        sgi: parseFloat(sgi),
        depi: parseFloat(depi),
        sgai: parseFloat(sgai),
        tata: parseFloat(tata),
        lvgi: parseFloat(lvgi)
      });
      setFraudResult(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runFraudAnalysis();
  }, []);

  const loadPreset = (preset) => {
    if (preset === 'AURATECH') {
      setCompanyName('AuraTech Solutions'); setTicker('ATCH');
      setDsri(1.85); setGmi(1.42); setAqi(1.35); setSgi(1.45); setDepi(0.75); setSgai(1.10); setTata(0.16); setLvgi(1.30);
    } else if (preset === 'CLEAN') {
      setCompanyName('Apple Inc.'); setTicker('AAPL');
      setDsri(1.02); setGmi(0.98); setAqi(0.95); setSgi(1.08); setDepi(1.00); setSgai(1.01); setTata(-0.02); setLvgi(1.05);
    }
  };

  const anomalyChartData = fraudResult && fraudResult.anomaly_breakdown ? Object.keys(fraudResult.anomaly_breakdown).map((k) => ({
    category: k,
    score: (fraudResult.anomaly_breakdown[k] * 100).toFixed(0)
  })) : [];

  return (
    <div className="space-y-8 animate-fadeIn max-w-6xl mx-auto">
      
      {/* Header */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-semibold mb-2">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Forensic Accounting & Anomaly Detection</span>
          </div>
          <h2 className="text-xl font-bold text-white">Beneish M-Score & Anomaly Detector</h2>
          <p className="text-xs text-slate-400 mt-1">Multi-factor machine learning evaluation targeting earnings manipulation and financial statement red flags.</p>
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-xs text-slate-400 font-medium">Test Presets:</span>
          <button
            onClick={() => loadPreset('AURATECH')}
            className="px-3 py-1.5 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-400 text-xs font-mono hover:bg-rose-500/30"
          >
            ATCH (Red Flag)
          </button>
          <button
            onClick={() => loadPreset('CLEAN')}
            className="px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-xs font-mono hover:bg-emerald-500/30"
          >
            AAPL (Clean Audit)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Metric Form Inputs */}
        <div className="glass-panel rounded-2xl p-6 border border-slate-800 space-y-4">
          <h3 className="text-base font-bold text-white border-b border-slate-800 pb-3">
            Beneish Model Ratios
          </h3>

          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between font-semibold text-slate-300 mb-1">
                <span>Days Sales in Rec. Index (DSRI)</span>
                <span className={dsri > 1.25 ? 'text-rose-400 font-mono font-bold' : 'text-emerald-400 font-mono'}>{dsri}</span>
              </div>
              <input type="range" min="0.5" max="3.0" step="0.05" value={dsri} onChange={(e) => setDsri(e.target.value)} className="w-full accent-rose-500 cursor-pointer" />
            </div>

            <div>
              <div className="flex justify-between font-semibold text-slate-300 mb-1">
                <span>Gross Margin Index (GMI)</span>
                <span className={gmi > 1.20 ? 'text-rose-400 font-mono font-bold' : 'text-emerald-400 font-mono'}>{gmi}</span>
              </div>
              <input type="range" min="0.5" max="2.5" step="0.05" value={gmi} onChange={(e) => setGmi(e.target.value)} className="w-full accent-rose-500 cursor-pointer" />
            </div>

            <div>
              <div className="flex justify-between font-semibold text-slate-300 mb-1">
                <span>Asset Quality Index (AQI)</span>
                <span className={aqi > 1.25 ? 'text-rose-400 font-mono font-bold' : 'text-emerald-400 font-mono'}>{aqi}</span>
              </div>
              <input type="range" min="0.5" max="2.5" step="0.05" value={aqi} onChange={(e) => setAqi(e.target.value)} className="w-full accent-rose-500 cursor-pointer" />
            </div>

            <div>
              <div className="flex justify-between font-semibold text-slate-300 mb-1">
                <span>Sales Growth Index (SGI)</span>
                <span className="text-cyan-400 font-mono">{sgi}</span>
              </div>
              <input type="range" min="0.6" max="2.5" step="0.05" value={sgi} onChange={(e) => setSgi(e.target.value)} className="w-full accent-rose-500 cursor-pointer" />
            </div>

            <div>
              <div className="flex justify-between font-semibold text-slate-300 mb-1">
                <span>Total Accruals / Assets (TATA)</span>
                <span className={tata > 0.08 ? 'text-rose-400 font-mono font-bold' : 'text-emerald-400 font-mono'}>{tata}</span>
              </div>
              <input type="range" min="-0.15" max="0.30" step="0.01" value={tata} onChange={(e) => setTata(e.target.value)} className="w-full accent-rose-500 cursor-pointer" />
            </div>
          </div>

          <button
            onClick={runFraudAnalysis}
            disabled={loading}
            className="w-full mt-4 py-3 rounded-xl bg-gradient-to-r from-rose-500 to-indigo-600 hover:opacity-95 text-white font-medium text-xs flex items-center justify-center space-x-2 transition shadow-lg shadow-rose-500/20"
          >
            {loading ? <Activity className="w-4 h-4 animate-spin" /> : <ShieldAlert className="w-4 h-4" />}
            <span>Execute Forensic Audit</span>
          </button>
        </div>

        {/* Results */}
        {fraudResult && (
          <div className="lg:col-span-2 space-y-6">
            
            {/* Top Score Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="glass-panel rounded-2xl p-5 border border-slate-800 text-center">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Manipulation Probability</span>
                <div className={`text-4xl font-extrabold mt-2 ${
                  fraudResult.is_manipulator_suspect ? 'text-rose-400' : 'text-emerald-400'
                }`}>
                  {(fraudResult.fraud_probability * 100).toFixed(1)}%
                </div>
                <span className="text-[11px] text-slate-500 mt-1 block">Beneish probit of M-Score{fraudResult.is_anomaly ? ' · IsolationForest: unusual' : ''}</span>
              </div>

              <div className="glass-panel rounded-2xl p-5 border border-slate-800 text-center">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Beneish M-Score</span>
                <div className={`text-4xl font-extrabold mt-2 font-mono ${
                  fraudResult.beneish_m_score > -1.78 ? 'text-rose-400' : 'text-emerald-400'
                }`}>
                  {fraudResult.beneish_m_score}
                </div>
                <span className="text-[11px] text-slate-500 mt-1 block">Threshold: &gt; -1.78 (Suspect)</span>
              </div>

              <div className="glass-panel rounded-2xl p-5 border border-slate-800 text-center">
                <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Risk Classification</span>
                <div className="mt-2">
                  <span className={`inline-block px-3 py-1 rounded-xl text-sm font-bold uppercase tracking-wider ${
                    fraudResult.risk_level === 'Critical' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40' :
                    fraudResult.risk_level === 'High' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40' :
                    fraudResult.risk_level === 'Medium' ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/40' :
                    'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                  }`}>
                    {fraudResult.risk_level}
                  </span>
                </div>
                <span className="text-[11px] text-slate-500 mt-1 block">Audit Priority Status</span>
              </div>
            </div>

            {/* Red Flag Warning Box */}
            <div className={`glass-panel rounded-2xl p-6 border ${
              fraudResult.is_manipulator_suspect ? 'border-rose-500/40 bg-rose-950/20' : 'border-slate-800'
            }`}>
              <h4 className="text-sm font-bold text-white flex items-center gap-2 mb-3">
                <AlertOctagon className={`w-5 h-5 ${fraudResult.is_manipulator_suspect ? 'text-rose-400' : 'text-emerald-400'}`} />
                <span>Forensic Red Flag Findings</span>
              </h4>

              <div className="space-y-2.5">
                {fraudResult.red_flags.map((rf, i) => (
                  <div key={i} className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-slate-300 flex items-start gap-2">
                    <span className="text-rose-400 font-bold">•</span>
                    <span>{rf}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Anomaly Category Breakdown Chart */}
            <div className="glass-panel rounded-2xl p-6 border border-slate-800">
              <h4 className="text-sm font-bold text-white mb-4">Statement Anomaly Risk Heatmap (%)</h4>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={anomalyChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="category" stroke="#64748b" tick={{ fontSize: 10 }} />
                    <YAxis stroke="#64748b" domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc' }} />
                    <Bar dataKey="score" radius={[6, 6, 0, 0]}>
                      {anomalyChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.score > 50 ? '#f43f5e' : '#38bdf8'} />
                      ))}
                    </Bar>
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
