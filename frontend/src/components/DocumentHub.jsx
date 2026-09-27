import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  UploadCloud, 
  Database, 
  CheckCircle2, 
  Layers, 
  Search, 
  Eye, 
  Sparkles,
  FileCode,
  Tag,
  Calendar
} from 'lucide-react';
import axios from 'axios';

export default function DocumentHub() {
  const [documents, setDocuments] = useState([]);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Upload Form State
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('10-K');
  const [ticker, setTicker] = useState('AAPL');
  const [period, setPeriod] = useState('FY2025');

  const fetchDocuments = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/documents');
      setDocuments(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file || !title) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', title);
    formData.append('category', category);
    formData.append('ticker', ticker);
    formData.append('period', period);

    try {
      await axios.post('/api/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setFile(null);
      setTitle('');
      await fetchDocuments();
    } catch (err) {
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  const inspectDocDetails = async (docId) => {
    try {
      const res = await axios.get(`/api/documents/${docId}`);
      setSelectedDoc(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const filteredDocs = documents.filter((d) => 
    d.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (d.ticker && d.ticker.toLowerCase().includes(searchQuery.toLowerCase())) ||
    d.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8 animate-fadeIn">
      
      {/* Top Section: Upload Form & Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Upload Card */}
        <div className="lg:col-span-2 glass-panel rounded-2xl p-6 border border-slate-800">
          <div className="flex items-center space-x-3 mb-4">
            <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-400">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Document Ingestion Pipeline</h2>
              <p className="text-xs text-slate-400">Upload financial statements, 10-Ks, or news for automatic semantic chunking</p>
            </div>
          </div>

          <form onSubmit={handleUpload} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Document Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Microsoft FY2025 10-K Annual Report"
                  className="w-full bg-slate-900 border border-slate-800 focus:border-cyan-500 text-slate-100 rounded-xl px-3.5 py-2.5 text-xs outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Ticker Symbol</label>
                <input
                  type="text"
                  required
                  value={ticker}
                  onChange={(e) => setTicker(e.target.value.toUpperCase())}
                  placeholder="e.g. MSFT"
                  className="w-full bg-slate-900 border border-slate-800 focus:border-cyan-500 text-slate-100 rounded-xl px-3.5 py-2.5 text-xs outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 focus:border-cyan-500 text-slate-100 rounded-xl px-3.5 py-2.5 text-xs outline-none"
                >
                  <option value="10-K">10-K Annual Report</option>
                  <option value="10-Q">10-Q Quarterly Report</option>
                  <option value="Earnings Call">Earnings Call Transcript</option>
                  <option value="Market News">Market News / Press Release</option>
                  <option value="Audit Report">Forensic Audit Report</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Fiscal Period</label>
                <input
                  type="text"
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                  placeholder="e.g. FY2025"
                  className="w-full bg-slate-900 border border-slate-800 focus:border-cyan-500 text-slate-100 rounded-xl px-3.5 py-2.5 text-xs outline-none"
                />
              </div>
            </div>

            {/* File Dropzone */}
            <div className="border-2 border-dashed border-slate-800 hover:border-cyan-500/50 rounded-xl p-6 text-center bg-slate-950/40 transition cursor-pointer">
              <input
                type="file"
                id="file-upload"
                accept=".pdf,.txt,.csv"
                onChange={(e) => {
                  if (e.target.files[0]) {
                    setFile(e.target.files[0]);
                    if (!title) setTitle(e.target.files[0].name.replace(/\.[^/.]+$/, ""));
                  }
                }}
                className="hidden"
              />
              <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center">
                <FileCode className="w-8 h-8 text-cyan-400 mb-2" />
                <span className="text-xs font-semibold text-slate-200">
                  {file ? file.name : "Click to select or drag PDF, TXT, or CSV file"}
                </span>
                <span className="text-[11px] text-slate-500 mt-1">Automatic section parsing & vector embedding</span>
              </label>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={uploading || !file}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 hover:opacity-95 text-white font-medium text-xs flex items-center space-x-2 disabled:opacity-40 transition shadow-md shadow-cyan-500/20"
              >
                <span>{uploading ? 'Processing & Indexing...' : 'Ingest Document'}</span>
                <UploadCloud className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>

        {/* Pipeline Info Card */}
        <div className="glass-panel rounded-2xl p-6 border border-slate-800 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-white mb-2 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span>Pipeline Ingestion Rules</span>
            </h3>
            <ul className="text-xs text-slate-400 space-y-3 leading-relaxed mt-4">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>**Semantic Section Splitter**: Automatically identifies Item 1A Risk Factors, Item 7 MD&A, and Consolidated Financial Statements.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>**FAISS Vector Indexing**: Text chunks are tokenized and indexed into the vector store for rapid retrieval.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>**Citation Metadata Tagging**: Preserves exact document page numbers and section header references.</span>
              </li>
            </ul>
          </div>

          <div className="mt-6 p-4 rounded-xl bg-slate-900 border border-slate-800 text-xs">
            <span className="text-slate-400">Total Indexed Documents:</span>
            <p className="text-lg font-extrabold text-cyan-400 mt-0.5">{documents.length} Files</p>
          </div>
        </div>

      </div>

      {/* Document Explorer Table */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Database className="w-5 h-5 text-indigo-400" />
            <span>Document Repository & Vector Chunks</span>
          </h2>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by title, ticker, category..."
              className="w-full bg-slate-900 border border-slate-800 text-slate-200 text-xs rounded-xl pl-9 pr-4 py-2 outline-none focus:border-cyan-500"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-900/90 text-slate-400 font-semibold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4 rounded-l-lg">Document Title</th>
                <th className="py-3 px-4">Ticker</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Period</th>
                <th className="py-3 px-4">Vector Chunks</th>
                <th className="py-3 px-4">Size</th>
                <th className="py-3 px-4 rounded-r-lg">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredDocs.map((doc) => (
                <tr key={doc.id} className="hover:bg-slate-900/40 transition">
                  <td className="py-3.5 px-4 font-medium text-white flex items-center space-x-2">
                    <FileText className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span>{doc.title}</span>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-cyan-400 font-semibold">{doc.ticker}</td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                      {doc.category}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-slate-400">{doc.period}</td>
                  <td className="py-3.5 px-4 font-mono">{doc.chunk_count} chunks</td>
                  <td className="py-3.5 px-4 font-mono text-slate-400">{(doc.file_size_bytes / 1024).toFixed(1)} KB</td>
                  <td className="py-3.5 px-4">
                    <button
                      onClick={() => inspectDocDetails(doc.id)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-400 font-medium text-[11px] flex items-center space-x-1 transition"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Inspect Chunks</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected Document Chunks Modal / Viewer */}
      {selectedDoc && (
        <div className="glass-panel rounded-2xl p-6 border border-cyan-500/30 bg-slate-950 space-y-4 animate-fadeIn">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-400 text-xs font-mono font-bold">
                {selectedDoc.ticker} — {selectedDoc.category}
              </span>
              <h3 className="text-lg font-bold text-white mt-1">{selectedDoc.title}</h3>
            </div>
            <button
              onClick={() => setSelectedDoc(null)}
              className="text-xs text-slate-400 hover:text-white px-3 py-1 rounded bg-slate-900 border border-slate-800"
            >
              Close Viewer
            </button>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Parsed Document Chunks ({selectedDoc.chunks.length})
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[400px] overflow-y-auto pr-2">
              {selectedDoc.chunks.map((c) => (
                <div key={c.id} className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-indigo-400 font-mono">Section: {c.section_name}</span>
                    <span className="text-slate-500 font-mono text-[11px]">Page {c.page_number}</span>
                  </div>
                  <p className="text-xs text-slate-300 font-sans leading-relaxed whitespace-pre-wrap">
                    {c.content}
                  </p>
                  <div className="text-[10px] text-slate-500 font-mono">
                    Token Count: {c.token_count} tokens
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
