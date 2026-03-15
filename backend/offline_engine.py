import cv2
import pytesseract
import numpy as np
import re
import random
import os
from typing import Dict, List, Any

# Configure Tesseract path if necessary (usually needed on Windows)
# pytesseract.pytesseract.tesseract_cmd = r'C:\Program Files\Tesseract-OCR\tesseract.exe'

def preprocess_image_for_ocr(image):
    """Enhance image for better OCR results (Preprocessing V2)."""
    # 1. Convert to grayscale
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    
    # 2. Resize to improve OCR on small text (3x scale for better character definition)
    gray = cv2.resize(gray, None, fx=3, fy=3, interpolation=cv2.INTER_CUBIC)
    
    # 3. Denoising: Bilateral Filter keeps edges sharp while smoothing background noise/watermarks
    denoised = cv2.bilateralFilter(gray, 11, 75, 75)
    
    # 4. Adaptive Thresholding to handle local variations in textbook page scans
    thresh = cv2.adaptiveThreshold(denoised, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 31, 10)
    
    # 5. Morphological Opening to remove small noise artifacts (like watermark dots)
    kernel = np.ones((2, 2), np.uint8)
    opening = cv2.morphologyEx(thresh, cv2.MORPH_OPEN, kernel, iterations=1)
    
    return opening

def extract_labels(image_path: str) -> List[Dict[str, Any]]:
    """Extract text from the diagram with bounding boxes for interactive labeling."""
    if not os.path.exists(image_path):
        return []

    # Read image including alpha channel
    img = cv2.imread(image_path, cv2.IMREAD_UNCHANGED)
    if img is None:
        return []

    # Original dimensions
    h_orig, w_orig = img.shape[:2]

    # Handle transparent PNGs by layering over white
    if len(img.shape) == 3 and img.shape[2] == 4:
        alpha = img[:, :, 3] / 255.0
        rgb = img[:, :, :3]
        white = np.ones_like(rgb, dtype=np.uint8) * 255
        img = (rgb * alpha[..., np.newaxis] + white * (1 - alpha[..., np.newaxis])).astype(np.uint8)

    # 3x scale factor used in preprocessing
    scale_factor = 3
    processed_img = preprocess_image_for_ocr(img)
    
    # Multi-PSM Strategy: Try both Sparse (11) and Block (6) modes
    configs = [
        r'--oem 3 --psm 11', # Sparse text
        r'--oem 3 --psm 6'   # Single uniform block
    ]
    
    raw_results = []
    
    for config in configs:
        data = pytesseract.image_to_data(processed_img, config=config, output_type=pytesseract.Output.DICT)
        
        for i in range(len(data['text'])):
            word = data['text'][i].strip()
            conf = float(data['conf'][i])
            
            # Clean non-alphanumeric but keep alphanumeric + space
            cleaned_word = re.sub(r'[^a-zA-Z0-9\s]', '', word).strip()
            
            # Confidence filtering (Relaxed to 40% for V2)
            if len(cleaned_word) > 2 and conf > 40:
                if not cleaned_word.isnumeric():
                    # Scale coordinates back down to original image size
                    x = data['left'][i] / scale_factor
                    y = data['top'][i] / scale_factor
                    w = data['width'][i] / scale_factor
                    h = data['height'][i] / scale_factor
                    
                    raw_results.append({
                        "text": cleaned_word.capitalize(),
                        "bbox": [int(x), int(y), int(w), int(h)],
                        "conf": conf
                    })

    # De-duplicate while preserving order, merge bboxes if same text found
    unique_results = []
    seen = {}
    for res in raw_results:
        text_lower = res["text"].lower()
        if text_lower not in seen:
            unique_results.append(res)
            seen[text_lower] = len(unique_results) - 1
            
    return unique_results

def analyze_structure(image_path: str) -> Dict[str, int]:
    """Detect basic shapes to infer diagram structure (optional enhancement)."""
    img = cv2.imread(image_path)
    if img is None:
        return {}

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)
    edges = cv2.Canny(blurred, 50, 150)

    contours, _ = cv2.findContours(edges, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    
    shapes = {"rectangles": 0, "circles": 0, "unknown": 0}
    
    for contour in contours:
        # Approximate the contour
        peri = cv2.arcLength(contour, True)
        approx = cv2.approxPolyDP(contour, 0.04 * peri, True)
        
        # Filter small noise
        if cv2.contourArea(contour) < 100:
            continue

        if len(approx) == 4:
            shapes["rectangles"] += 1
        elif len(approx) > 8: # Very rough approximation for circle/ellipse
            shapes["circles"] += 1
        else:
            shapes["unknown"] += 1
            
    return shapes

def remove_labels_from_image(image_path: str, labels_data: List[Dict[str, Any]]) -> str:
    """Detect and remove text labels from the image using inpainting."""
    img = cv2.imread(image_path)
    if img is None:
        return ""

    # Create a mask for inpainting
    mask = np.zeros(img.shape[:2], dtype=np.uint8)
    
    for label in labels_data:
        x, y, w, h = label["bbox"]
        # Expand the mask slightly to ensure text is fully covered
        cv2.rectangle(mask, (max(0, x-2), max(0, y-2)), (x+w+2, y+h+2), 255, -1)
    
    # Use Telea inpainting to fill the text-removed areas
    # 3 is the inpaint radius - small is better for text on clean-ish backgrounds
    clean_img = cv2.inpaint(img, mask, 3, cv2.INPAINT_TELEA)
    
    # Generate clean image filename
    base, ext = os.path.splitext(os.path.basename(image_path))
    clean_filename = f"clean_{base}{ext}"
    clean_path = os.path.join(os.path.dirname(image_path), clean_filename)
    
    cv2.imwrite(clean_path, clean_img)
    return f"/uploads/{clean_filename}"

def generate_offline_games(image_path: str, title: str = "Detected Diagram") -> Dict[str, Any]:
    """Core function to generate games based on offline NLP/CV analysis."""
    # labels are now List[Dict[str, Any]] with "text" and "bbox"
    labels_data = extract_labels(image_path)
    
    if not labels_data or len(labels_data) < 2:
        return {
            "error": "No diagram labels detected. Please upload a clearer diagram."
        }
        
    # NEW: Create a clean version of the image with labels removed
    clean_url = remove_labels_from_image(image_path, labels_data)
        
    # Generate Label Match Game (now includes coordinates and clean image)
    label_match_game = {
        "game_type": "label_match",
        "instructions": "Place the labels on the correct parts of the diagram",
        "labels": labels_data, # Contains {"text": str, "bbox": [x, y, w, h]}
        "clean_diagram_url": clean_url
    }
    
    # Generate Sequence Game
    sequence_game = {
        "game_type": "sequence",
        "instructions": "Arrange the process steps in correct order",
        "steps": [l["text"] for l in labels_data] # Just the text for sequence
    }
    
    # Generate Puzzle Game
    puzzle_game = {
        "game_type": "puzzle",
        "instructions": "Rebuild the diagram puzzle",
        "pieces": [
            {"id": "piece_1", "name": "Top Left"},
            {"id": "piece_2", "name": "Top Right"},
            {"id": "piece_3", "name": "Bottom Left"},
            {"id": "piece_4", "name": "Bottom Right"}
        ]
    }
    
    return {
        "diagram_title": title,
        "diagram_labels": [l["text"] for l in labels_data], # For title display
        "clean_diagram_url": clean_url,
        "generated_games": [
            label_match_game,
            sequence_game,
            puzzle_game
        ]
    }

if __name__ == "__main__":
    # Simple test run
    print("Offline Engine initialized.")
