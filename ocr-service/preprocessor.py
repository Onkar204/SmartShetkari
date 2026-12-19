import cv2
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter
import os


def auto_rotate(img):
    """Auto-detect and fix document rotation"""
    try:
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        edges = cv2.Canny(gray, 50, 150, apertureSize=3)
        lines = cv2.HoughLinesP(edges, 1, np.pi/180, 100,
                                minLineLength=100, maxLineGap=10)
        if lines is None:
            return img

        angles = []
        for line in lines:
            x1, y1, x2, y2 = line[0]
            if x2 - x1 != 0:
                angle = np.arctan2(y2 - y1, x2 - x1) * 180 / np.pi
                if -45 < angle < 45:
                    angles.append(angle)

        if not angles:
            return img

        median_angle = np.median(angles)
        if abs(median_angle) < 0.5:
            return img

        h, w = img.shape[:2]
        center = (w // 2, h // 2)
        M = cv2.getRotationMatrix2D(center, median_angle, 1.0)
        rotated = cv2.warpAffine(img, M, (w, h),
                                  flags=cv2.INTER_CUBIC,
                                  borderMode=cv2.BORDER_REPLICATE)
        return rotated

    except Exception as e:
        print(f"Auto-rotate error: {e}")
        return img


def remove_shadows(img):
    """Remove shadows from document image"""
    try:
        rgb_planes = cv2.split(img)
        result_planes = []

        for plane in rgb_planes:
            dilated = cv2.dilate(plane, np.ones((7, 7), np.uint8))
            bg = cv2.medianBlur(dilated, 21)
            diff = 255 - cv2.absdiff(plane, bg)
            norm = cv2.normalize(diff, None, alpha=0, beta=255,
                                  norm_type=cv2.NORM_MINMAX, dtype=cv2.CV_8UC1)
            result_planes.append(norm)

        result = cv2.merge(result_planes)
        return result

    except Exception as e:
        print(f"Shadow removal error: {e}")
        return img


def enhance_image(img):
    """Enhance image quality for better OCR"""
    try:
        # Convert to PIL for enhancement
        pil_img = Image.fromarray(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))

        # Enhance sharpness
        sharpness = ImageEnhance.Sharpness(pil_img)
        pil_img = sharpness.enhance(2.0)

        # Enhance contrast
        contrast = ImageEnhance.Contrast(pil_img)
        pil_img = contrast.enhance(1.5)

        # Enhance brightness
        brightness = ImageEnhance.Brightness(pil_img)
        pil_img = brightness.enhance(1.2)

        # Convert back to OpenCV
        return cv2.cvtColor(np.array(pil_img), cv2.COLOR_RGB2BGR)

    except Exception as e:
        print(f"Enhancement error: {e}")
        return img


def upscale_image(img):
    """Upscale small/low resolution images"""
    try:
        h, w = img.shape[:2]

        # If image is too small, upscale it
        if w < 1000 or h < 700:
            scale = max(1000/w, 700/h)
            new_w = int(w * scale)
            new_h = int(h * scale)
            img = cv2.resize(img, (new_w, new_h),
                            interpolation=cv2.INTER_CUBIC)
            print(f"Upscaled from {w}x{h} to {new_w}x{new_h}")

        return img

    except Exception as e:
        print(f"Upscale error: {e}")
        return img


def preprocess_image(image_path):
    """
    Enhanced preprocessing pipeline for poor quality documents
    Steps:
    1. Load image
    2. Upscale if too small
    3. Auto-rotate
    4. Shadow removal
    5. Enhancement
    6. Grayscale
    7. Denoising
    8. Thresholding
    """
    try:
        ext = os.path.splitext(image_path)[1].lower()

        if ext == ".pdf":
            return image_path

        # Load image
        img = cv2.imread(image_path)

        if img is None:
            pil_img = Image.open(image_path)
            img = cv2.cvtColor(np.array(pil_img.convert("RGB")), cv2.COLOR_RGB2BGR)

        print(f"Original size: {img.shape[1]}x{img.shape[0]}")

        # Step 1: Upscale if too small
        img = upscale_image(img)

        # Step 2: Auto-rotate
        img = auto_rotate(img)

        # Step 3: Remove shadows
        img = remove_shadows(img)

        # Step 4: Enhance image
        img = enhance_image(img)

        # Step 5: Convert to grayscale
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

        # Step 6: Advanced denoising
        denoised = cv2.fastNlMeansDenoising(gray, h=10, 
                                             templateWindowSize=7,
                                             searchWindowSize=21)

        # Step 7: CLAHE for contrast
        clahe = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8, 8))
        enhanced = clahe.apply(denoised)

        # Step 8: Adaptive thresholding (better than global for uneven lighting)
        thresh = cv2.adaptiveThreshold(
            enhanced, 255,
            cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
            cv2.THRESH_BINARY, 11, 2
        )

        # Step 9: Morphological operations to clean up
        kernel = np.ones((1, 1), np.uint8)
        cleaned = cv2.morphologyEx(thresh, cv2.MORPH_CLOSE, kernel)

        # Save preprocessed image
        temp_path = image_path + "_processed.png"
        cv2.imwrite(temp_path, cleaned)

        print(f"Preprocessing complete: {temp_path}")
        return temp_path

    except Exception as e:
        print(f"Preprocessing error: {e}")
        return image_path


def cleanup_temp(temp_path):
    """Remove temporary preprocessed file"""
    try:
        if temp_path and temp_path.endswith("_processed.png") and os.path.exists(temp_path):
            os.remove(temp_path)
    except:
        pass