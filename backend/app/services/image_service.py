
import io
import uuid
from pathlib import Path

import cv2
import numpy as np

from PIL import (
    Image,
    ImageOps,
    UnidentifiedImageError
)

from app.core.config import settings


BASE_DIR = Path(__file__).resolve().parents[2]

UPLOAD_DIR = BASE_DIR / "storage" / "uploads"

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


FORMAT_MAP = {
    ".jpg": "JPEG",
    ".jpeg": "JPEG",
    ".png": "PNG",
    ".webp": "WEBP"
}


def analyze_image(image_array):

    gray = cv2.cvtColor(
        image_array,
        cv2.COLOR_RGB2GRAY
    )

    edges = cv2.Canny(
        gray,
        100,
        200
    )

    edge_density = float(
        np.mean(edges > 0)
    )

    histogram = cv2.calcHist(
        [gray],
        [0],
        None,
        [256],
        [0, 256]
    )

    probabilities = histogram / histogram.sum()

    probabilities = probabilities[
        probabilities > 0
    ]

    entropy = float(
        -np.sum(
            probabilities * np.log2(probabilities)
        )
    )

    return {
        "edge_density": round(edge_density, 4),
        "entropy": round(entropy, 4)
    }


def process_upload(
    filename: str,
    file_bytes: bytes
):

    if not filename:
        raise ValueError("Filename is required")

    if not file_bytes:
        raise ValueError("Uploaded file is empty")

    if len(file_bytes) > settings.MAX_UPLOAD_SIZE:
        raise ValueError("File exceeds the 10 MB upload limit")

    original_filename = Path(filename).name

    extension = Path(original_filename).suffix.lower()

    if extension not in settings.ALLOWED_EXTENSIONS:
        raise ValueError("Unsupported image extension")

    expected_format = FORMAT_MAP.get(extension)

    try:

        with Image.open(io.BytesIO(file_bytes)) as image:

            detected_format = image.format

            if detected_format not in settings.ALLOWED_FORMATS:
                raise ValueError("Unsupported image format")

            if detected_format != expected_format:
                raise ValueError(
                    "File extension does not match image format"
                )

            width, height = image.size

            if width < 1 or height < 1:
                raise ValueError("Invalid image dimensions")

            if width * height > settings.MAX_IMAGE_PIXELS:
                raise ValueError(
                    "Image exceeds the 40-megapixel limit"
                )

            image.verify()

        with Image.open(io.BytesIO(file_bytes)) as image:

            image.load()

            corrected_image = ImageOps.exif_transpose(image)

            rgb_image = corrected_image.convert("RGB")

            image_array = np.asarray(rgb_image)

            width, height = rgb_image.size

    except ValueError:
        raise

    except (
        UnidentifiedImageError,
        OSError,
        Image.DecompressionBombError
    ):
        raise ValueError("Invalid or corrupted image")

    analysis = analyze_image(image_array)

    unique_name = (
        f"{uuid.uuid4().hex}{extension}"
    )

    file_path = UPLOAD_DIR / unique_name

    file_path.write_bytes(file_bytes)

    return {
        "stored_filename": unique_name,
        "original_filename": original_filename,
        "file_size": len(file_bytes),
        "format": detected_format,
        "width": width,
        "height": height,
        "mode": "RGB",
        "edge_density": analysis["edge_density"],
        "entropy": analysis["entropy"]
    }
