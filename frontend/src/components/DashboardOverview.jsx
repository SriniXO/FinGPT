import React from 'react';
import { 
  FileText, 
  Database, 
  BrainCircuit, 
  ShieldAlert, 
  TrendingUp, 
  ArrowUpRight, 
  ArrowDownRight,
  Sparkles,
  Layers,
  ChevronRight,
  Activity
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, AreaChart, Area, Cell 
} from 'recharts';

export default function DashboardOverview({ overviewData, setActiveTab, onSelectPresetQuery }) {
  if (!overviewData) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex items-center space-x-3 text-cyan-400 font-mono text-sm">
          <Activity className="w-5 h-5 animate-spin" />
          <span>Fetching FinGPT Intelligence Data...</span>
        </div>
      </div>
    );
  }

  const { stats, recent_documents, recent_risk_assessments } = overviewData;

  const stockTickers = [
    { ticker: 'AAPL', name: 'Apple Inc.', price: '$242.80', change: '+1.45%', positive: true, rating: 'AA' },
    { ticker: 'TSLA', name: 'Tesla Inc.', price: '$278.50', change: '+3.12%', positive: true, rating: 'AAA' },
    { ticker: 'NVDA', name: 'NVIDIA Corp', price: '$138.60', change: '+4.85%', positive: true, rating: 'AAA' },
    { ticker: 'ATCH', name: 'AuraTech Solutions', price: '$14.20', change: '-18.40%', positive: false, rating: 'BBB (Red Flag)' },
  ];

  const chartData = [
    { name: 'Apple (AAPL)', risk: 22.2, defaultProb: 2.22, color: '#38bdf8' },
    { name: 'Tesla (TSLA)', risk: 15.4, defaultProb: 1.07, color: '#10b981' },
    { name: 'Nvidia (NVDA)', risk: 8.4, defaultProb: 0.32, color: '#a855f7' },
    { name: 'AuraTech (ATCH)', risk: 45.5, defaultProb: 9.32, color: '#f43f5e' },
  ];

  const presetQueries = [
    "What are Apple's major supply chain and geopolitical risk factors in FY2025?",
    "Summarize Tesla Q4 Automotive vs Energy Storage revenue and CapEx",
    "Analyze Nvidia Data Center GPU growth drivers and gross margins",
    "Detect revenue recognition anomalies and Beneish red flags in AuraTech"
  ];

  return (
    <div className="space-y-8 animate-fadeIn">
      
      {/* Hero Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900/90 to-cyan-950/40 border border-slate-800 p-6 sm:p-8">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-semibold mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>FinGPT Intelligence Suite — RAG & Machine Learning</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Financial Intelligence & Document Analysis Platform
            </h1>
            <p className="text-slate-400 text-sm mt-2 max-w-2xl leading-relaxed">
              Automated document ingestion for annual reports, 10-Ks, financial statements, and news. Powered by Llama 3 Retrieval-Augmented Generation (RAG) and XGBoost risk & fraud classification.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => setActiveTab('rag')}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 text-white font-medium text-sm hover:opacity-95 shadow-lg shadow-cyan-500/20 flex items-center space-x-2 transition"
            >
              <BrainCircuit className="w-4 h-4" />
              <span>Launch RAG Assistant</span>
            </button>
            <button
              onClick={() => setActiveTab('fraud')}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 font-medium text-sm flex items-center space-x-2 transition"
            >
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              <span>Run Fraud Audit</span>
            </button>
          </div>
        </div>
      </div>

      {/* Stock Ticker Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stockTickers.map((t) => (
          <div key={t.ticker} className="glass-card rounded-xl p-4 border border-slate-800/80">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-bold text-white text-base">{t.ticker}</span>
                <p className="text-xs text-slate-400">{t.name}</p>
              </div>
              <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                t.ticker === 'ATCH' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' : 'bg-slate-800 text-cyan-400'
              }`}>
                {t.rating}
              </span>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-lg font-extrabold text-slate-100">{t.price}</span>
              <span className={`flex items-center text-xs font-semibold ${t.positive ? 'text-emerald-400' : 'text-rose-400'}`}>
                {t.positive ? <ArrowUpRight className="w-3.5 h-3.5 mr-0.5" /> : <ArrowDownRight className="w-3.5 h-3.5 mr-0.5" />}
                {t.change}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass-panel rounded-xl p-5 border border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Ingested Docs</span>
            <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-white mt-2">{stats.total_documents}</p>
          <p className="text-[11px] text-emerald-400 mt-1 flex items-center">
            <span>100% Vector Indexed</span>
          </p>
        </div>

        <div className="glass-panel rounded-xl p-5 border border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Indexed Chunks</span>
            <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400">
              <Database className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-white mt-2">{stats.indexed_chunks}</p>
          <p className="text-[11px] text-indigo-300 mt-1">FAISS Semantic Vectors</p>
        </div>

        <div className="glass-panel rounded-xl p-5 border border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">RAG Queries</span>
            <div className="p-2 rounded-lg bg-purple-500/10 text-purple-400">
              <BrainCircuit className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-white mt-2">{stats.rag_queries_processed}</p>
          <p className="text-[11px] text-purple-300 mt-1">Citation Grounded</p>
        </div>

        <div className="glass-panel rounded-xl p-5 border border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Fraud Alerts</span>
            <div className="p-2 rounded-lg bg-rose-500/10 text-rose-400">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-rose-400 mt-2">{stats.active_fraud_alerts}</p>
          <p className="text-[11px] text-rose-300 mt-1">XGBoost & Beneish M-Score</p>
        </div>
      </div>

      {/* Main Visuals & Analytics Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* ML Risk Score Chart */}
        <div className="lg:col-span-2 glass-panel rounded-2xl p-6 border border-slate-800">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-cyan-400" />
                <span>XGBoost Corporate Financial Risk Scores</span>
              </h2>
              <p className="text-xs text-slate-400">Lower overall score indicates superior balance sheet health</p>
            </div>
            <button 
              onClick={() => setActiveTab('risk')}
              className="text-xs font-medium text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
            >
              <span>Explore Lab</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#64748b" tick={{ fontSize: 12 }} />
                <YAxis stroke="#64748b" domain={[0, 60]} tick={{ fontSize: 12 }} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc', borderRadius: '8px' }} 
                  formatter={(val, name) => [name === 'risk' ? `${val}/100 Risk Score` : `${val}% Default Prob`, name === 'risk' ? 'Risk Score' : 'Default Probability']}
                />
                <Bar dataKey="risk" radius={[6, 6, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Preset RAG Queries Launcher */}
        <div className="glass-panel rounded-2xl p-6 border border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-2 text-indigo-400 mb-2">
              <BrainCircuit className="w-5 h-5" />
              <h2 className="text-base font-bold text-white">Suggested RAG Queries</h2>
            </div>
            <p className="text-xs text-slate-400 mb-4">Click any preset to execute semantic search with document citations</p>

            <div className="space-y-2.5">
              {presetQueries.map((q, i) => (
                <button
                  key={i}
                  onClick={() => {
                    onSelectPresetQuery(q);
                    setActiveTab('rag');
                  }}
                  className="w-full text-left p-3 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 text-xs text-slate-300 hover:text-cyan-300 transition flex items-center justify-between group"
                >
                  <span className="line-clamp-2">{q}</span>
                  <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-cyan-400 shrink-0 ml-2" />
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
            <span>Model: Llama 3 70B (RAG)</span>
            <span className="text-cyan-400 font-mono">Avg Latency: ~180ms</span>
          </div>
        </div>

      </div>

      {/* Recent Ingested Documents List */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-400" />
            <span>Ingested Financial Document Repository</span>
          </h2>
          <button 
            onClick={() => setActiveTab('documents')}
            className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
          >
            View All Documents &rarr;
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-900/80 text-slate-400 font-semibold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4 rounded-l-lg">Document Title</th>
                <th className="py-3 px-4">Ticker</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Chunks</th>
                <th className="py-3 px-4 rounded-r-lg">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {recent_documents.map((doc) => (
                <tr key={doc.id} className="hover:bg-slate-900/40 transition">
                  <td className="py-3.5 px-4 font-medium text-white flex items-center space-x-2">
                    <FileText className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span>{doc.title}</span>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-cyan-400">{doc.ticker || 'N/A'}</td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                      {doc.category}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-mono">{doc.chunk_count} chunks</td>
                  <td className="py-3.5 px-4">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      ● {doc.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
