import PyPDF2
import io

class PDFService:
    @staticmethod
    def extract_text_from_pdf(file_content: bytes) -> str:
        """Extracts text from a PDF file provided as bytes."""
        try:
            pdf_reader = PyPDF2.PdfReader(io.BytesIO(file_content))
            text = ""
            for page in pdf_reader.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"
            return text.strip()
        except Exception as e:
            print(f"Error extracting PDF: {e}")
            raise Exception("Failed to extract text from the provided PDF file.")

    @staticmethod
    def segment_text(text: str, max_chars: int = 4000) -> list:
        """Segments text into smaller chunks for AI processing if necessary (approx. token limits)."""
        # For our use case, we might want to process a whole chapter.
        # This is a placeholder for more advanced segmentation if we wanted to chunk by sub-topic.
        if len(text) <= max_chars:
            return [text]
        
        # Simple splitting by paragraph for now
        paragraphs = text.split('\n\n')
        chunks = []
        current_chunk = ""
        
        for p in paragraphs:
            if len(current_chunk) + len(p) < max_chars:
                current_chunk += p + "\n\n"
            else:
                chunks.append(current_chunk.strip())
                current_chunk = p + "\n\n"
        
        if current_chunk:
            chunks.append(current_chunk.strip())
            
        return chunks
