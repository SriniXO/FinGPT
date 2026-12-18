"""Embeddings (fastembed) and a FAISS inner-product index over document chunks.

Vectors are L2-normalized, so inner product equals cosine similarity.
Each chunk's vector is also stored in the database, so restarts only embed
chunks that have none yet.
"""
import os
import threading
from typing import Iterable, List, Optional, Sequence, Tuple

import faiss
import numpy as np
from fastembed import TextEmbedding
from sqlalchemy.orm import Session

from database import DocumentChunkDB

EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "BAAI/bge-small-en-v1.5")
# bge models are trained with this instruction prefix on queries (not passages).
QUERY_PREFIX = "Represent this sentence for searching relevant passages: " if "bge" in EMBEDDING_MODEL.lower() else ""


def chunk_text_for_embedding(chunk: DocumentChunkDB) -> str:
    doc = chunk.document
    header = f"{doc.title} | {doc.ticker or ''} | {doc.category or ''} | {chunk.section_name}"
    return f"{header}\n{chunk.content}"


class VectorStore:
    def __init__(self):
        self._model: Optional[TextEmbedding] = None
        self._index: Optional[faiss.IndexIDMap] = None
        self._lock = threading.Lock()

    @property
    def model(self) -> TextEmbedding:
        if self._model is None:
            self._model = TextEmbedding(model_name=EMBEDDING_MODEL, cache_dir=os.getenv("FASTEMBED_CACHE_PATH"))
        return self._model

    @property
    def size(self) -> int:
        return 0 if self._index is None else self._index.ntotal

    def _embed(self, texts: Sequence[str]) -> np.ndarray:
        vecs = np.array(list(self.model.embed(list(texts))), dtype="float32")
        faiss.normalize_L2(vecs)
        return vecs

    def embed_query(self, query: str) -> np.ndarray:
        return self._embed([QUERY_PREFIX + query])

    def _ensure_index(self, dim: int):
        if self._index is None:
            self._index = faiss.IndexIDMap(faiss.IndexFlatIP(dim))

    def add_chunks(self, db: Session, chunks: Iterable[DocumentChunkDB]) -> int:
        """Embed chunks, store their vectors in the DB and add them to the index."""
        chunks = list(chunks)
        if not chunks:
            return 0
        vecs = self._embed([chunk_text_for_embedding(c) for c in chunks])
        for chunk, vec in zip(chunks, vecs):
            chunk.embedding = vec.tobytes()
        db.commit()
        with self._lock:
            self._ensure_index(vecs.shape[1])
            self._index.add_with_ids(vecs, np.array([c.id for c in chunks], dtype="int64"))
        return len(chunks)

    def rebuild(self, db: Session) -> int:
        """Load stored vectors into a fresh index, embedding any chunk that has none."""
        missing = db.query(DocumentChunkDB).filter(DocumentChunkDB.embedding.is_(None)).all()
        if missing:
            vecs = self._embed([chunk_text_for_embedding(c) for c in missing])
            for chunk, vec in zip(missing, vecs):
                chunk.embedding = vec.tobytes()
            db.commit()

        rows = db.query(DocumentChunkDB.id, DocumentChunkDB.embedding).all()
        with self._lock:
            self._index = None
            if rows:
                vecs = np.stack([np.frombuffer(e, dtype="float32") for _, e in rows])
                self._ensure_index(vecs.shape[1])
                self._index.add_with_ids(vecs, np.array([i for i, _ in rows], dtype="int64"))
        return self.size

    def search(self, query: str, k: int) -> List[Tuple[int, float]]:
        """Return (chunk_id, cosine similarity) pairs, best first."""
        if self.size == 0:
            return []
        q = self.embed_query(query)
        with self._lock:
            scores, ids = self._index.search(q, min(k, self._index.ntotal))
        return [(int(i), float(s)) for i, s in zip(ids[0], scores[0]) if i != -1]


vector_store = VectorStore()
