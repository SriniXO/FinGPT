import os
import re
from typing import List, Dict, Any
from sqlalchemy.orm import Session
from database import DocumentDB, DocumentChunkDB
import pypdf

class DocumentIngestionPipeline:
    def __init__(self):
        pass

    def ingest_raw_text(
        self,
        db: Session,
        title: str,
        filename: str,
        content: str,
        category: str = "Annual Report",
        ticker: str = "AAPL",
        period: str = "FY2025"
    ) -> DocumentDB:
        # Create Document entry
        file_size = len(content.encode('utf-8'))
        
        doc = DocumentDB(
            title=title,
            filename=filename,
            file_type="txt",
            category=category,
            ticker=ticker,
            period=period,
            file_size_bytes=file_size,
            status="Processing",
            summary=content[:300] + "..."
        )
        db.add(doc)
        db.commit()
        db.refresh(doc)

        # Chunk content logically by paragraphs / headings
        chunks_data = self._chunk_text_by_sections(content)
        
        chunk_count = 0
        for idx, (section_name, page_num, chunk_text) in enumerate(chunks_data):
            if len(chunk_text.strip()) < 20:
                continue
            token_est = len(chunk_text.split())
            chunk_db = DocumentChunkDB(
                document_id=doc.id,
                section_name=section_name,
                chunk_index=idx + 1,
                page_number=page_num,
                content=chunk_text.strip(),
                token_count=token_est
            )
            db.add(chunk_db)
            chunk_count += 1
            
        doc.chunk_count = chunk_count
        doc.status = "Indexed"
        db.commit()
        db.refresh(doc)
        return doc

    def ingest_pdf_file(
        self,
        db: Session,
        file_path: str,
        title: str,
        category: str = "10-K",
        ticker: str = "TSLA",
        period: str = "Q4 2025"
    ) -> DocumentDB:
        filename = os.path.basename(file_path)
        file_size = os.path.getsize(file_path)
        
        reader = pypdf.PdfReader(file_path)
        num_pages = len(reader.pages)
        
        full_text = ""
        page_texts = []
        for i, page in enumerate(reader.pages):
            text = page.extract_text() or ""
            page_texts.append((i + 1, text))
            full_text += f"\n--- Page {i+1} ---\n" + text

        doc = DocumentDB(
            title=title,
            filename=filename,
            file_type="pdf",
            category=category,
            ticker=ticker,
            period=period,
            file_size_bytes=file_size,
            status="Processing",
            summary=full_text[:300] + "..."
        )
        db.add(doc)
        db.commit()
        db.refresh(doc)

        chunk_count = 0
        for page_num, ptext in page_texts:
            sections = self._chunk_text_by_sections(ptext, default_page=page_num)
            for idx, (sec_name, _, ctext) in enumerate(sections):
                if len(ctext.strip()) < 15:
                    continue
                chunk_db = DocumentChunkDB(
                    document_id=doc.id,
                    section_name=sec_name,
                    chunk_index=chunk_count + 1,
                    page_number=page_num,
                    content=ctext.strip(),
                    token_count=len(ctext.split())
                )
                db.add(chunk_db)
                chunk_count += 1

        doc.chunk_count = chunk_count
        doc.status = "Indexed"
        db.commit()
        db.refresh(doc)
        return doc

    def _chunk_text_by_sections(self, text: str, default_page: int = 1) -> List[tuple]:
        # Split by double newlines or markdown headers
        lines = text.split("\n")
        chunks = []
        current_section = "Executive Summary / Overview"
        current_buffer = []

        section_patterns = [
            (r'Item\s+1A\.?\s+Risk\s+Factors', 'Item 1A: Risk Factors'),
            (r'Item\s+7\.?\s+Management', 'Item 7: MD&A'),
            (r'Item\s+8\.?\s+Financial\s+Statements', 'Item 8: Financial Statements'),
            (r'Balance\s+Sheet', 'Consolidated Balance Sheets'),
            (r'Income\s+Statement|Statement\s+of\s+Operations', 'Consolidated Statements of Operations'),
            (r'Cash\s+Flow', 'Consolidated Statements of Cash Flows'),
            (r'Market\s+News|Press\s+Release', 'Market Intelligence & News'),
            (r'Notes\s+to\s+Consolidated', 'Notes to Financial Statements')
        ]

        for line in lines:
            line_str = line.strip()
            # Check section header match
            for pat, sec_title in section_patterns:
                if re.search(pat, line_str, re.IGNORECASE):
                    if current_buffer:
                        chunks.append((current_section, default_page, "\n".join(current_buffer)))
                        current_buffer = []
                    current_section = sec_title
                    break
            current_buffer.append(line)

            if len("\n".join(current_buffer)) > 800:
                chunks.append((current_section, default_page, "\n".join(current_buffer)))
                current_buffer = []

        if current_buffer:
            chunks.append((current_section, default_page, "\n".join(current_buffer)))

        return chunks

ingestion_pipeline = DocumentIngestionPipeline()
