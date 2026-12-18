import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, 
  BrainCircuit, 
  FileText, 
  ExternalLink, 
  Sparkles, 
  Filter, 
  Clock, 
  CheckCircle2, 
  Layers,
  Bot,
  User,
  ChevronDown
} from 'lucide-react';
import axios from 'axios';

export default function RAGAssistant({ initialQuery, onSelectCitation }) {
  const [messages, setMessages] = useState([
    {
      sender: 'assistant',
      text: "Hello! I am FinGPT, your Financial Intelligence Assistant powered by Large Language Models and Retrieval-Augmented Generation (RAG). Ask me any financial question regarding company annual reports, 10-K filings, risk exposures, or financial statements.",
      citations: [],
      latency: null
    }
  ]);
  const [inputQuery, setInputQuery] = useState(initialQuery || '');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [tickerFilter, setTickerFilter] = useState('All');
  const [loading, setLoading] = useState(false);

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  useEffect(() => {
    if (initialQuery) {
      handleSend(initialQuery);
    }
  }, [initialQuery]);

  const handleSend = async (queryToRun) => {
    const q = queryToRun || inputQuery;
    if (!q.trim() || loading) return;

    // Add user message
    const userMsg = { sender: 'user', text: q };
    setMessages((prev) => [...prev, userMsg]);
    setInputQuery('');
    setLoading(true);

    try {
      const res = await axios.post('/api/rag/query', {
        query: q,
        category_filter: categoryFilter,
        ticker_filter: tickerFilter
      });

      const assistantMsg = {
        sender: 'assistant',
        text: res.data.response,
        citations: res.data.citations || [],
        latency: res.data.latency_ms,
        model: res.data.model
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          sender: 'assistant',
          text: "I encountered an error retrieving citations. Please check backend connection.",
          citations: [],
          latency: 0
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const samplePrompts = [
    "What are Apple's major supply chain and geopolitical risk factors in FY2025?",
    "Summarize Tesla Q4 Automotive vs Energy Storage revenue and CapEx",
    "Analyze Nvidia Data Center GPU growth drivers and gross margins",
    "Detect revenue recognition anomalies and Beneish red flags in AuraTech"
  ];

  return (
    <div className="space-y-6 animate-fadeIn max-w-6xl mx-auto">
      
      {/* Header & Filter Controls */}
      <div className="glass-panel rounded-2xl p-5 border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-cyan-500/20">
            <BrainCircuit className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <span>FinGPT RAG Conversational Engine</span>
            </h2>
            <p className="text-xs text-slate-400">Embedding search (FAISS) + Groq-hosted LLM, with source citations</p>
          </div>
        </div>

        {/* Filter dropdowns */}
        <div className="flex items-center space-x-3 w-full md:w-auto">
          <div className="flex items-center space-x-2 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-300">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <span>Ticker:</span>
            <select 
              value={tickerFilter} 
              onChange={(e) => setTickerFilter(e.target.value)}
              className="bg-transparent text-cyan-400 font-medium outline-none cursor-pointer"
            >
              <option value="All" className="bg-slate-900">All Tickers</option>
              <option value="AAPL" className="bg-slate-900">AAPL (Apple)</option>
              <option value="TSLA" className="bg-slate-900">TSLA (Tesla)</option>
              <option value="NVDA" className="bg-slate-900">NVDA (Nvidia)</option>
              <option value="ATCH" className="bg-slate-900">ATCH (AuraTech)</option>
            </select>
          </div>

          <div className="flex items-center space-x-2 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-300">
            <span>Category:</span>
            <select 
              value={categoryFilter} 
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-transparent text-cyan-400 font-medium outline-none cursor-pointer"
            >
              <option value="All" className="bg-slate-900">All Categories</option>
              <option value="10-K" className="bg-slate-900">10-K Annual</option>
              <option value="10-Q" className="bg-slate-900">10-Q Quarterly</option>
              <option value="Market News" className="bg-slate-900">Market News</option>
              <option value="Audit Report" className="bg-slate-900">Audit Report</option>
            </select>
          </div>
        </div>
      </div>

      {/* Preset Prompts Bar */}
      <div className="flex items-center space-x-2 overflow-x-auto pb-1 text-xs">
        <span className="text-slate-400 whitespace-nowrap font-medium flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" /> Presets:
        </span>
        {samplePrompts.map((prompt, idx) => (
          <button
            key={idx}
            onClick={() => handleSend(prompt)}
            className="px-3 py-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-cyan-300 whitespace-nowrap transition"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Main Chat Stream Container */}
      <div className="glass-panel rounded-2xl border border-slate-800 min-h-[500px] flex flex-col justify-between overflow-hidden">
        
        {/* Chat Messages */}
        <div className="p-6 space-y-6 overflow-y-auto max-h-[600px]">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex gap-4 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.sender === 'assistant' && (
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center text-white shrink-0 shadow-md">
                  <Bot className="w-5 h-5" />
                </div>
              )}

              <div className={`max-w-3xl rounded-2xl p-5 border text-sm leading-relaxed ${
                msg.sender === 'user'
                  ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white border-cyan-400/30'
                  : 'bg-slate-900/90 text-slate-200 border-slate-800'
              }`}>
                {/* Message Body */}
                <div className="whitespace-pre-wrap font-sans">
                  {msg.text}
                </div>

                {/* Citations Box (If Assistant) */}
                {msg.citations && msg.citations.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-slate-800/80 space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-400 font-semibold uppercase tracking-wider">
                      <span className="flex items-center gap-1.5 text-cyan-400">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Source Citations ({msg.citations.length})
                      </span>
                      {msg.latency && (
                        <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1 normal-case">
                          <Clock className="w-3 h-3 text-slate-500" /> {msg.latency} ms{msg.model ? ` · ${msg.model}` : ''}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {msg.citations.map((cit, cIdx) => (
                        <div
                          key={cIdx}
                          onClick={() => onSelectCitation(cit)}
                          className="p-3 rounded-xl bg-slate-950/80 hover:bg-slate-800/90 border border-slate-800 hover:border-cyan-500/40 cursor-pointer transition group"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-cyan-400 group-hover:text-cyan-300 flex items-center gap-1">
                              {cit.id} {cit.ticker} — {cit.category}
                            </span>
                            <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
                              {cit.confidence}% similarity
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-300 font-medium mt-1 truncate">
                            {cit.document_title}
                          </p>
                          <p className="text-[10px] text-slate-400 mt-0.5 line-clamp-2 italic">
                            "{cit.snippet}"
                          </p>
                          <div className="mt-2 text-[10px] text-cyan-400/80 flex items-center justify-between font-mono">
                            <span>Section: {cit.section}</span>
                            <span className="flex items-center gap-0.5 text-cyan-400 group-hover:underline">
                              Inspect <ExternalLink className="w-2.5 h-2.5" />
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {msg.sender === 'user' && (
                <div className="w-9 h-9 rounded-xl bg-slate-800 flex items-center justify-center text-slate-300 shrink-0 border border-slate-700">
                  <User className="w-5 h-5" />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex items-center space-x-3 text-cyan-400 text-sm font-mono p-4 bg-slate-900/50 rounded-2xl border border-slate-800 w-fit">
              <BrainCircuit className="w-5 h-5 animate-spin text-cyan-400" />
              <span>Retrieving passages and generating an answer...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="p-4 bg-slate-950 border-t border-slate-800">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-3"
          >
            <input
              type="text"
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              placeholder="Ask FinGPT about revenues, risk factors, margins, debt ratios, or audit red flags..."
              className="flex-1 bg-slate-900 border border-slate-800 focus:border-cyan-500 text-slate-100 rounded-xl px-4 py-3 text-sm outline-none transition placeholder-slate-500"
            />
            <button
              type="submit"
              disabled={loading || !inputQuery.trim()}
              className="px-5 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:opacity-95 text-white font-medium text-sm flex items-center space-x-2 disabled:opacity-40 transition shadow-lg shadow-cyan-500/20"
            >
              <span>Query</span>
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>

      </div>

    </div>
  );
}
