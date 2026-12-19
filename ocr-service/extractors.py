import os
import re
import pytesseract
from PIL import Image
from config import TESSERACT_PATH, LANG_ALL, LANG_ENGLISH, POPPLER_PATH

pytesseract.pytesseract.tesseract_cmd = TESSERACT_PATH


def convert_to_image(file_path):
    """Convert any file format to PIL Image"""
    ext = os.path.splitext(file_path)[1].lower()
    try:
        if ext in [".heic", ".heif"]:
            try:
                import pillow_heif
                heif_file = pillow_heif.read_heif(file_path)
                img = Image.frombytes(
                    heif_file.mode,
                    heif_file.size,
                    heif_file.data,
                    "raw"
                )
                return img
            except ImportError:
                return Image.open(file_path)
        else:
            return Image.open(file_path)
    except Exception as e:
        print(f"File conversion error: {e}")
        return Image.open(file_path)


def extract_raw_text(image_path, lang=LANG_ALL):
    """Extract raw text - tries multiple PSM modes for better accuracy"""
    temp_png = None
    temp_processed = None

    try:
        from preprocessor import preprocess_image, cleanup_temp

        ext = os.path.splitext(image_path)[1].lower()

        if ext == ".pdf":
            from pdf2image import convert_from_path

            print(f"Converting PDF: {image_path}")
            pages = convert_from_path(
                image_path,
                dpi=300,
                poppler_path=POPPLER_PATH
            )

            if not pages:
                return ""

            all_text = []
            for i, page in enumerate(pages):
                temp_png = image_path + f"_page{i}.png"
                page.save(temp_png, "PNG")
                temp_processed = preprocess_image(temp_png)
                text = pytesseract.image_to_string(
                    temp_processed, lang=lang, config='--psm 6'
                )
                all_text.append(text.strip())
                cleanup_temp(temp_processed)
                if os.path.exists(temp_png):
                    os.remove(temp_png)
                temp_png = None
                temp_processed = None

            return "\n".join(all_text).strip()

        else:
            pil_image = convert_to_image(image_path)
            temp_png = image_path + "_temp.png"
            pil_image.save(temp_png, "PNG")
            temp_processed = preprocess_image(temp_png)

            psm_modes = [6, 4, 3, 11]
            best_text = ""
            best_length = 0

            for psm in psm_modes:
                try:
                    text = pytesseract.image_to_string(
                        temp_processed,
                        lang=lang,
                        config=f'--psm {psm} --oem 3'
                    )
                    text = text.strip()
                    print(f"PSM {psm} extracted {len(text)} chars")
                    if len(text) > best_length:
                        best_length = len(text)
                        best_text = text
                except:
                    continue

            return best_text

    except Exception as e:
        print(f"OCR extraction error: {e}")
        return ""
    finally:
        try:
            from preprocessor import cleanup_temp
            if temp_processed:
                cleanup_temp(temp_processed)
            if temp_png and os.path.exists(temp_png):
                os.remove(temp_png)
        except:
            pass


def extract_aadhaar(image_path):
    """Extract fields from Aadhaar card"""
    try:
        text = extract_raw_text(image_path)
        print(f"AADHAAR RAW TEXT:\n{text}\n")

        result = {
            "document_type": "AADHAAR",
            "raw_text": text,
            "extracted_fields": {}
        }

        clean_text = re.sub(r'\s+', ' ', text)

        # =============================================
        # AADHAAR NUMBER
        # =============================================
        aadhaar_patterns = [
            r'\b(\d{4})\s+(\d{4})\s+(\d{4})\b',
            r'\b(\d{4})\s*(\d{4})\s*(\d{4})\b',
            r'\b(\d{4})\s+(\d{2})\s+(\d{2})\s+(\d{4})\b',
            r'\b(\d{12})\b'
        ]
        for pattern in aadhaar_patterns:
            match = re.search(pattern, clean_text)
            if match:
                num = ''.join(match.groups())
                if len(num) == 12:
                    result["extracted_fields"]["aadhaar_number"] = num
                    break

        # =============================================
        # NAME
        # =============================================
        skip_words = [
            'Government', 'India', 'Aadhaar', 'UIDAI', 'Download',
            'Male', 'Female', 'Date', 'Birth', 'Unique', 'Authority',
            'Mera', 'Pehchaan', 'How', 'Meets', 'Rary'
        ]

        # Strategy 1: Three word name on its own line
        three_word_names = re.findall(
            r'\n([A-Z][a-z]{2,}\s+[A-Z][a-z]{2,}\s+[A-Z][a-z]{2,})\n',
            text
        )
        for name in three_word_names:
            if not any(w.lower() in name.lower() for w in skip_words):
                result["extracted_fields"]["name"] = name.strip()
                break

        # Strategy 2: Two word name on its own line
        if not result["extracted_fields"].get("name"):
            two_word_names = re.findall(
                r'\n([A-Z][a-z]{2,}\s+[A-Z][a-z]{2,})\n',
                text
            )
            for name in two_word_names:
                if not any(w.lower() in name.lower() for w in skip_words):
                    result["extracted_fields"]["name"] = name.strip()
                    break

        # Strategy 3: Name after Marathi line
        if not result["extracted_fields"].get("name"):
            after_marathi = re.search(
                r'[^\n]*[\u0900-\u097F]+[^\n]*\n([A-Z][a-z]+\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)',
                text
            )
            if after_marathi:
                name = after_marathi.group(1).strip()
                if not any(w.lower() in name.lower() for w in skip_words):
                    result["extracted_fields"]["name"] = name

        # Strategy 4: Any capitalized name in clean text
        if not result["extracted_fields"].get("name"):
            all_names = re.findall(
                r'\b([A-Z][a-z]{2,}\s+[A-Z][a-z]{2,}(?:\s+[A-Z][a-z]{2,})?)\b',
                clean_text
            )
            for name in all_names:
                if not any(w.lower() in name.lower() for w in skip_words) and len(name) > 6:
                    result["extracted_fields"]["name"] = name.strip()
                    break

        # =============================================
        # DOB
        # =============================================
        dob_patterns = [
            r'(?:DOB|जन्म तारीख|Date of Birth)[:\s|/]+(\d{2}/\d{2}/\d{4})',
            r'(?:DOB|जन्म तारीख|Date of Birth)[:\s|/]+(\d{2}-\d{2}-\d{4})',
            r'\b(\d{2}/\d{2}/\d{4})\b',
            r'\b(\d{2}-\d{2}-\d{4})\b',
        ]
        for pattern in dob_patterns:
            dob_match = re.search(pattern, clean_text, re.IGNORECASE)
            if dob_match:
                result["extracted_fields"]["dob"] = dob_match.group(1)
                break

        # =============================================
        # GENDER
        # =============================================
        if re.search(r'\bMale\b|\bपुरुष\b', clean_text, re.IGNORECASE):
            result["extracted_fields"]["gender"] = "Male"
        elif re.search(r'\bFemale\b|\bमहिला\b|\bस्त्री\b', clean_text, re.IGNORECASE):
            result["extracted_fields"]["gender"] = "Female"

        # =============================================
        # PINCODE
        # =============================================
        pincode_match = re.search(r'\b(\d{6})\b', clean_text)
        if pincode_match:
            result["extracted_fields"]["pincode"] = pincode_match.group(1)

        result["confidence_score"] = calculate_confidence(
            result["extracted_fields"],
            ["aadhaar_number", "name", "dob"]
        )

        return result

    except Exception as e:
        return {
            "document_type": "AADHAAR",
            "error": str(e),
            "extracted_fields": {},
            "confidence_score": 0.0
        }


def extract_land_document(image_path):
    """Extract fields from 7/12 extract"""
    try:
        text = extract_raw_text(image_path)
        print(f"LAND DOC RAW TEXT:\n{text}\n")

        result = {
            "document_type": "LAND_DOC",
            "raw_text": text,
            "extracted_fields": {}
        }

        # Survey number
        survey_pattern = r'(?:भूमापन क्रमांक|भुमापन क्रमांक|Survey No|सर्वे नं)[^\d]*(\d+)'
        survey_match = re.search(survey_pattern, text, re.IGNORECASE)
        if survey_match:
            result["extracted_fields"]["survey_number"] = survey_match.group(1).strip()

        # Owner name
        owner_pattern = r'(?:६४८|खातेदार|मालक)\s+([^\n\d]+?)(?:\s+\d|\s+४\.|\s+१\.)'
        owner_match = re.search(owner_pattern, text)
        if owner_match:
            result["extracted_fields"]["owner_name"] = owner_match.group(1).strip()[:60]

        if not result["extracted_fields"].get("owner_name"):
            owner_pattern2 = r'(\w+\s+\w+\s+माने|Owner|मालक)[:\s]+([A-Za-z\u0900-\u097F\s]+)'
            owner_match2 = re.search(owner_pattern2, text, re.IGNORECASE)
            if owner_match2:
                result["extracted_fields"]["owner_name"] = owner_match2.group(1).strip()[:60]

        # Land area
        area_pattern = r'(\d+[\.,]\d+[\.,]\d+|\d+\.\d+)\s*(?:हे|hectare|हेक्टर|acre|एकर)'
        area_match = re.search(area_pattern, text, re.IGNORECASE)
        if area_match:
            result["extracted_fields"]["land_area"] = area_match.group(1)

        if not result["extracted_fields"].get("land_area"):
            area_pattern2 = r'लागवड योग्य[^\d]*([\d.]+)'
            area_match2 = re.search(area_pattern2, text)
            if area_match2:
                result["extracted_fields"]["land_area"] = area_match2.group(1)

        # Village
        village_pattern = r'गाव\s*[:-]\s*([^\n(]+?)(?:\s*\(|\s*तालुका)'
        village_match = re.search(village_pattern, text)
        if village_match:
            result["extracted_fields"]["village"] = village_match.group(1).strip()

        # Taluka
        taluka_pattern = r'तालुका\s*[:-]\s*([^\n]+?)(?:\s*जिल्हा|\s*$)'
        taluka_match = re.search(taluka_pattern, text)
        if taluka_match:
            result["extracted_fields"]["taluka"] = taluka_match.group(1).strip()

        # District
        district_pattern = r'जिल्हा\s*[:-]\s*([^\n]+?)(?:\s*$|\n)'
        district_match = re.search(district_pattern, text)
        if district_match:
            result["extracted_fields"]["district"] = district_match.group(1).strip()

        # Water source
        if re.search(r'विहीर|विहिर', text):
            result["extracted_fields"]["water_source"] = "विहीर (Well)"
        elif re.search(r'कालवा|canal', text, re.IGNORECASE):
            result["extracted_fields"]["water_source"] = "कालवा (Canal)"
        elif re.search(r'नदी|river', text, re.IGNORECASE):
            result["extracted_fields"]["water_source"] = "नदी (River)"

        # PU-ID
        puid_pattern = r'PU-ID\s*[:\s]*(\d+)'
        puid_match = re.search(puid_pattern, text)
        if puid_match:
            result["extracted_fields"]["pu_id"] = puid_match.group(1)

        result["confidence_score"] = calculate_confidence(
            result["extracted_fields"],
            ["survey_number", "land_area", "village", "district"]
        )

        return result

    except Exception as e:
        return {
            "document_type": "LAND_DOC",
            "error": str(e),
            "extracted_fields": {},
            "confidence_score": 0.0
        }


def extract_passbook(image_path):
    """Extract fields from bank passbook"""
    try:
        text = extract_raw_text(image_path, lang=LANG_ENGLISH)
        print(f"PASSBOOK RAW TEXT:\n{text}\n")

        result = {
            "document_type": "PASSBOOK",
            "raw_text": text,
            "extracted_fields": {}
        }

        # Account number
        acc_pattern = r'(?:Account No|A/C No|Acc No)[.:\s]+([0-9]{9,18})'
        acc_match = re.search(acc_pattern, text, re.IGNORECASE)
        if acc_match:
            result["extracted_fields"]["account_number"] = acc_match.group(1).strip()

        # IFSC code
        ifsc_pattern = r'\b([A-Z]{4}0[A-Z0-9]{6})\b'
        ifsc_match = re.search(ifsc_pattern, text)
        if ifsc_match:
            result["extracted_fields"]["ifsc_code"] = ifsc_match.group(1)

        # Bank name
        banks = [
            "State Bank", "SBI", "Bank of Maharashtra",
            "Punjab National", "Canara", "Union Bank",
            "HDFC", "ICICI", "Axis", "Maharashtra Bank"
        ]
        for bank in banks:
            if re.search(bank, text, re.IGNORECASE):
                result["extracted_fields"]["bank_name"] = bank
                break

        # Account holder name
        name_pattern = r'(?:Name|Account Holder)[:\s]+([A-Za-z\s]{3,40})'
        name_match = re.search(name_pattern, text, re.IGNORECASE)
        if name_match:
            result["extracted_fields"]["account_holder"] = name_match.group(1).strip()

        result["confidence_score"] = calculate_confidence(
            result["extracted_fields"],
            ["account_number", "ifsc_code"]
        )

        return result

    except Exception as e:
        return {
            "document_type": "PASSBOOK",
            "error": str(e),
            "extracted_fields": {},
            "confidence_score": 0.0
        }


def calculate_confidence(extracted_fields, required_fields):
    """Calculate confidence score based on extracted fields"""
    if not required_fields:
        return 0.0
    found = sum(1 for f in required_fields if extracted_fields.get(f))
    return round((found / len(required_fields)) * 100, 2)