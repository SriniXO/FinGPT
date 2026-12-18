import React from 'react';
import { X, FileText, CheckCircle2, Bookmark, ExternalLink } from 'lucide-react';

export default function CitationModal({ citation, onClose }) {
  if (!citation) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div className="glass-panel w-full max-w-2xl rounded-2xl border border-cyan-500/40 bg-slate-950 p-6 space-y-5 shadow-2xl relative">
        
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 text-xs font-mono font-bold">
              Citation {citation.id}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-xs font-mono">
              {citation.confidence}% cosine similarity
            </span>
          </div>
          <h3 className="text-lg font-bold text-white mt-2 flex items-center gap-2">
            <FileText className="w-5 h-5 text-cyan-400" />
            <span>{citation.document_title}</span>
          </h3>
        </div>

        {/* Metadata grid */}
        <div className="grid grid-cols-3 gap-3 p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono">
          <div>
            <span className="text-slate-500 block text-[10px] uppercase">Ticker</span>
            <span className="text-cyan-400 font-bold">{citation.ticker}</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px] uppercase">Category</span>
            <span className="text-slate-300">{citation.category}</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[10px] uppercase">Page Number</span>
            <span className="text-slate-300">Page {citation.page}</span>
          </div>
        </div>

        {/* Section Name */}
        <div className="text-xs text-indigo-400 font-bold font-mono">
          Section: {citation.section}
        </div>

        {/* Full Text Snippet Box */}
        <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
            Indexed Text Segment Content
          </span>
          <p className="text-xs text-slate-200 font-sans leading-relaxed whitespace-pre-wrap">
            {citation.snippet}
          </p>
        </div>

        {/* Footer */}
        <div className="flex justify-end pt-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 font-bold text-xs hover:bg-cyan-400 transition"
          >
            Done Inspecting
          </button>
        </div>

      </div>
    </div>
  );
}
