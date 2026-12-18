import os
import re
from typing import List, Optional, Tuple

import pandas as pd
import pypdf
from sqlalchemy.orm import Session

from database import DocumentDB, DocumentChunkDB
from vector_store import vector_store

MAX_CHUNK_CHARS = 800
CSV_ROWS_PER_CHUNK = 20

SECTION_PATTERNS = [
    (r'Item\s+1A\.?\s+Risk\s+Factors', 'Item 1A: Risk Factors'),
    (r'Item\s+7\.?\s+Management', 'Item 7: MD&A'),
    (r'Item\s+8\.?\s+(Consolidated\s+)?Financial\s+Statements', 'Item 8: Financial Statements'),
    (r'Balance\s+Sheet', 'Consolidated Balance Sheets'),
    (r'Income\s+Statement|Statement\s+of\s+Operations', 'Consolidated Statements of Operations'),
    (r'Cash\s+Flow', 'Consolidated Statements of Cash Flows'),
    (r'Market\s+News|Press\s+Release', 'Market Intelligence & News'),
    (r'Notes\s+to\s+Consolidated', 'Notes to Financial Statements'),
]


class DocumentIngestionPipeline:
    def _create_document(self, db: Session, **fields) -> DocumentDB:
        doc = DocumentDB(status="Processing", **fields)
        db.add(doc)
        db.commit()
        db.refresh(doc)
        return doc

    def _store_chunks(self, db: Session, doc: DocumentDB, chunks: List[Tuple[str, int, str]], min_chars: int = 20) -> DocumentDB:
        """Save (section, page, text) chunks, embed them into the vector index and mark the doc indexed."""
        rows = []
        for section_name, page_num, chunk_text in chunks:
            chunk_text = chunk_text.strip()
            if len(chunk_text) < min_chars:
                continue
            rows.append(DocumentChunkDB(
                document_id=doc.id,
                section_name=section_name,
                chunk_index=len(rows) + 1,
                page_number=page_num,
                content=chunk_text,
                token_count=len(chunk_text.split()),
            ))
        db.add_all(rows)
        db.commit()
        vector_store.add_chunks(db, rows)

        doc.chunk_count = len(rows)
        doc.status = "Indexed"
        db.commit()
        db.refresh(doc)
        return doc

    def ingest_raw_text(
        self,
        db: Session,
        title: str,
        filename: str,
        content: str,
        category: str = "Annual Report",
        ticker: Optional[str] = None,
        period: Optional[str] = None,
    ) -> DocumentDB:
        doc = self._create_document(
            db, title=title, filename=filename, file_type="txt", category=category, ticker=ticker,
            period=period, file_size_bytes=len(content.encode("utf-8")), summary=_summary(content),
        )
        return self._store_chunks(db, doc, self._chunk_text_by_sections(content))

    def ingest_pdf_file(
        self,
        db: Session,
        file_path: str,
        title: str,
        category: str = "10-K",
        ticker: Optional[str] = None,
        period: Optional[str] = None,
    ) -> DocumentDB:
        reader = pypdf.PdfReader(file_path)
        page_texts = [(i + 1, page.extract_text() or "") for i, page in enumerate(reader.pages)]
        full_text = "\n".join(t for _, t in page_texts)
        if not full_text.strip():
            raise ValueError("No extractable text in this PDF (it may be a scanned image).")

        doc = self._create_document(
            db, title=title, filename=os.path.basename(file_path), file_type="pdf", category=category,
            ticker=ticker, period=period, file_size_bytes=os.path.getsize(file_path), summary=_summary(full_text),
        )
        chunks = []
        section = "Executive Summary / Overview"
        for page_num, ptext in page_texts:
            page_chunks = self._chunk_text_by_sections(ptext, default_page=page_num, start_section=section)
            if page_chunks:
                section = page_chunks[-1][0]  # carry the current section across page breaks
            chunks.extend(page_chunks)
        return self._store_chunks(db, doc, chunks, min_chars=15)

    def ingest_csv_file(
        self,
        db: Session,
        file_path: str,
        title: str,
        category: str = "Financial Data",
        ticker: Optional[str] = None,
        period: Optional[str] = None,
    ) -> DocumentDB:
        df = pd.read_csv(file_path)
        if df.empty:
            raise ValueError("The CSV file has no rows.")
        # One line per row ("col: value; col: value"), grouped into chunks of rows.
        lines = ["; ".join(f"{col}: {val}" for col, val in row.items() if pd.notna(val)) for _, row in df.iterrows()]
        columns = ", ".join(map(str, df.columns))
        chunks = []
        for start in range(0, len(lines), CSV_ROWS_PER_CHUNK):
            end = min(start + CSV_ROWS_PER_CHUNK, len(lines))
            body = "\n".join(lines[start:end])
            chunks.append((f"Rows {start + 1}-{end}", 1, f"Columns: {columns}\n{body}"))

        doc = self._create_document(
            db, title=title, filename=os.path.basename(file_path), file_type="csv", category=category,
            ticker=ticker, period=period, file_size_bytes=os.path.getsize(file_path),
            summary=f"{len(df)} rows x {len(df.columns)} columns: {columns}"[:300],
        )
        return self._store_chunks(db, doc, chunks)

    def _chunk_text_by_sections(
        self, text: str, default_page: int = 1, start_section: str = "Executive Summary / Overview"
    ) -> List[Tuple[str, int, str]]:
        """Split text at known filing section headings, and at about MAX_CHUNK_CHARS within a section."""
        chunks = []
        current_section = start_section
        buffer: List[str] = []
        buffer_len = 0

        def flush():
            nonlocal buffer, buffer_len
            if buffer:
                chunks.append((current_section, default_page, "\n".join(buffer)))
            buffer, buffer_len = [], 0

        for line in text.split("\n"):
            stripped = line.strip()
            for pat, sec_title in SECTION_PATTERNS:
                # Only short lines count as headings, so a sentence mentioning "cash flow" does not start a section.
                if len(stripped) < 120 and re.search(pat, stripped, re.IGNORECASE):
                    flush()
                    current_section = sec_title
                    break
            buffer.append(line)
            buffer_len += len(line) + 1
            if buffer_len > MAX_CHUNK_CHARS:
                flush()
        flush()
        return chunks


def _summary(text: str) -> str:
    text = " ".join(text.split())
    return text if len(text) <= 300 else text[:300] + "..."


ingestion_pipeline = DocumentIngestionPipeline()
