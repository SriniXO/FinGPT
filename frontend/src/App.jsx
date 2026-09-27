import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import DashboardOverview from './components/DashboardOverview';
import RAGAssistant from './components/RAGAssistant';
import DocumentHub from './components/DocumentHub';
import RiskPredictorLab from './components/RiskPredictorLab';
import FraudDetectionLab from './components/FraudDetectionLab';
import CitationModal from './components/CitationModal';
import axios from 'axios';

export default function App() {
  const [activeTab, setActiveTab] = useState('overview');
  const [overviewData, setOverviewData] = useState(null);
  const [backendStatus, setBackendStatus] = useState(false);
  const [activeCitation, setActiveCitation] = useState(null);
  const [presetQuery, setPresetQuery] = useState('');

  const fetchOverview = async () => {
    try {
      const res = await axios.get('/api/overview');
      setOverviewData(res.data);
      setBackendStatus(true);
    } catch (err) {
      console.error("Backend connection error:", err);
      setBackendStatus(false);
    }
  };

  useEffect(() => {
    fetchOverview();
    const interval = setInterval(fetchOverview, 15000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-[#080c14] text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-slate-950">
      
      {/* Top Header Navbar */}
      <Navbar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        backendStatus={backendStatus} 
      />

      {/* Main Content Viewport */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'overview' && (
          <DashboardOverview 
            overviewData={overviewData} 
            setActiveTab={setActiveTab}
            onSelectPresetQuery={(q) => setPresetQuery(q)}
          />
        )}

        {activeTab === 'rag' && (
          <RAGAssistant 
            initialQuery={presetQuery}
            onSelectCitation={(cit) => setActiveCitation(cit)}
          />
        )}

        {activeTab === 'documents' && (
          <DocumentHub />
        )}

        {activeTab === 'risk' && (
          <RiskPredictorLab />
        )}

        {activeTab === 'fraud' && (
          <FraudDetectionLab />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/80 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>FinGPT Financial Intelligence Document Analysis Platform &copy; 2026</span>
          <div className="flex items-center space-x-4 font-mono text-[11px]">
            <span>Llama 3 70B</span>
            <span>•</span>
            <span>FAISS Vector Index</span>
            <span>•</span>
            <span>XGBoost ML Engine</span>
          </div>
        </div>
      </footer>

      {/* Interactive Citation Drill-down Modal */}
      <CitationModal 
        citation={activeCitation} 
        onClose={() => setActiveCitation(null)} 
      />

    </div>
  );
}
