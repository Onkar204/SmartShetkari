from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import traceback
from config import PORT, DEBUG
from extractors import extract_aadhaar, extract_land_document, extract_passbook

app = Flask(__name__)
CORS(app)


@app.route("/", methods=["GET"])
def health():
    return jsonify({
        "success": True,
        "message": "OCR Service running on port 5001"
    })


@app.route("/ocr/extract", methods=["POST"])
def extract():
    try:
        data = request.get_json()

        if not data:
            return jsonify({
                "success": False,
                "message": "Request body required"
            }), 400

        file_path = data.get("file_path")
        document_code = data.get("document_code")

        if not file_path or not document_code:
            return jsonify({
                "success": False,
                "message": "file_path and document_code are required"
            }), 400

        # Convert relative path to absolute
        if not os.path.isabs(file_path):
            file_path = os.path.join(
                r"F:\Mahadbt\agri-backend",
                file_path
            )

        if not os.path.exists(file_path):
            return jsonify({
                "success": False,
                "message": f"File not found: {file_path}"
            }), 404

        # Route to correct extractor
        result = {}
        if document_code == "AADHAAR":
            result = extract_aadhaar(file_path)
        elif document_code == "LAND_DOC":
            result = extract_land_document(file_path)
        elif document_code == "PASSBOOK":
            result = extract_passbook(file_path)
        else:
            # Generic extraction
            from extractors import extract_raw_text
            raw = extract_raw_text(file_path)
            result = {
                "document_type": document_code,
                "raw_text": raw,
                "extracted_fields": {},
                "confidence_score": 0
            }

        return jsonify({
            "success": True,
            "result": result
        })

    except Exception as e:
        traceback.print_exc()
        return jsonify({
            "success": False,
            "message": str(e)
        }), 500


@app.route("/ocr/health", methods=["GET"])
def ocr_health():
    return jsonify({
        "success": True,
        "tesseract": "connected",
        "languages": ["eng", "hin", "mar"]
    })


if __name__ == "__main__":
    print("🐍 OCR Service starting on port 5001...")
    app.run(host="0.0.0.0", port=PORT, debug=DEBUG)