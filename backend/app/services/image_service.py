
import io
import uuid
from pathlib import Path

from PIL import (
    Image,
    ImageOps,
    ImageFilter,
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

# Analyze only a small copy of the uploaded image.
ANALYSIS_SIZE = (512, 512)
EDGE_THRESHOLD = 40


def analyze_image(image):

    # Convert the small analysis image to grayscale.
    gray = image.convert("L")

    # Calculate entropy without creating a full-resolution NumPy array.
    entropy = float(gray.entropy())

    # Detect edges on the resized image only.
    edges = gray.filter(ImageFilter.FIND_EDGES)

    histogram = edges.histogram()

    total_pixels = sum(histogram)

    edge_pixels = sum(histogram[EDGE_THRESHOLD + 1:])

    edge_density = (
        edge_pixels / total_pixels
        if total_pixels else 0.0
    )

    return {
        "edge_density": round(edge_density, 4),
        "entropy": round(entropy, 4)
    }


def process_upload(filename: str, file_bytes: bytes):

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

        # First pass: validate the image without retaining decoded data.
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

        # Second pass: create a small image for analysis.
        with Image.open(io.BytesIO(file_bytes)) as image:

            corrected_image = ImageOps.exif_transpose(image)

            width, height = corrected_image.size

            # Resize in place, preserving aspect ratio.
            corrected_image.thumbnail(
                ANALYSIS_SIZE,
                Image.Resampling.BILINEAR
            )

            analysis = analyze_image(corrected_image)

            del corrected_image

    except ValueError:
        raise

    except (
        UnidentifiedImageError,
        OSError,
        Image.DecompressionBombError
    ):
        raise ValueError("Invalid or corrupted image")

    # Save the original uploaded bytes without resizing or recompressing.
    unique_name = f"{uuid.uuid4().hex}{extension}"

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
