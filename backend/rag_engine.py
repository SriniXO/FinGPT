import logging
import re
import time
from typing import Any, Dict, List, Optional

from sqlalchemy.orm import Session

import llm
from database import DocumentChunkDB
from vector_store import vector_store

log = logging.getLogger(__name__)

# gpt-oss models sometimes cite as 【1】 or 【1†L3-L8】; normalize to [1].
_ODD_CITATION = re.compile(r"【(\d+)[^】]*】")


class RAGEngine:
    def search_similar_chunks(
        self,
        db: Session,
        query: str,
        top_k: int = 4,
        category_filter: Optional[str] = None,
        ticker_filter: Optional[str] = None,
    ) -> List[Dict[str, Any]]:
        filtered = (category_filter and category_filter != "All") or (ticker_filter and ticker_filter != "All")
        # The index is a flat (exact) index, so with filters we score every chunk and filter afterwards.
        hits = vector_store.search(query, vector_store.size if filtered else top_k)
        if not hits:
            return []

        chunks = {c.id: c for c in db.query(DocumentChunkDB).filter(DocumentChunkDB.id.in_([i for i, _ in hits])).all()}
        results = []
        for chunk_id, score in hits:
            chunk = chunks.get(chunk_id)
            if chunk is None:
                continue
            doc = chunk.document
            if category_filter and category_filter != "All" and doc.category != category_filter:
                continue
            if ticker_filter and ticker_filter != "All" and doc.ticker != ticker_filter:
                continue
            results.append({
                "chunk_id": chunk.id,
                "document_id": doc.id,
                "document_title": doc.title,
                "document_ticker": doc.ticker or "N/A",
                "category": doc.category,
                "section_name": chunk.section_name,
                "page_number": chunk.page_number,
                "content": chunk.content,
                "similarity_score": round(score, 3),
            })
            if len(results) == top_k:
                break
        return results

    def generate_response(
        self, db: Session, query: str, category_filter: Optional[str] = None, ticker_filter: Optional[str] = None
    ) -> Dict[str, Any]:
        start_time = time.time()
        top_chunks = self.search_similar_chunks(db, query, top_k=4, category_filter=category_filter, ticker_filter=ticker_filter)

        citations = []
        context_parts = []
        for idx, item in enumerate(top_chunks):
            citation_id = f"[{idx + 1}]"
            snippet = item["content"] if len(item["content"]) <= 220 else item["content"][:220] + "..."
            citations.append({
                "id": citation_id,
                "chunk_id": item["chunk_id"],
                "document_id": item["document_id"],
                "document_title": item["document_title"],
                "ticker": item["document_ticker"],
                "category": item["category"],
                "section": item["section_name"],
                "page": item["page_number"],
                "snippet": snippet,
                # Cosine similarity between the query and chunk embeddings, as a percentage.
                "confidence": round(max(0.0, item["similarity_score"]) * 100, 1),
            })
            context_parts.append(
                f"Source {citation_id}: {item['document_title']} ({item['category']}), "
                f"section: {item['section_name']}, page {item['page_number']}\n{item['content']}"
            )

        model_used = llm.model_name() if llm.is_configured() else "none (retrieval only)"
        if not top_chunks:
            response_text = "No indexed passages match this query and filter. Try another ticker or category, or upload the relevant document."
        else:
            try:
                answer = llm.generate_answer(query, "\n\n".join(context_parts))
            except Exception as exc:  # network errors, invalid key, retired model...
                log.exception("LLM call failed")
                answer = None
                model_used = f"error: {type(exc).__name__}"
            if answer:
                response_text = _ODD_CITATION.sub(r"[\1]", answer)
            else:
                header = (
                    "The LLM call failed, so here are the most relevant passages instead:"
                    if model_used.startswith("error")
                    else "No LLM is configured (set GROQ_API_KEY), so here are the most relevant passages:"
                )
                response_text = header + "\n\n" + "\n\n".join(
                    f"{c['id']} {c['document_title']}, {c['section']}: {c['snippet']}" for c in citations
                )

        return {
            "query": query,
            "response": response_text,
            "citations": citations,
            "context_chunks_used": len(top_chunks),
            "model": model_used,
            "latency_ms": round((time.time() - start_time) * 1000, 1),
        }


rag_engine = RAGEngine()
