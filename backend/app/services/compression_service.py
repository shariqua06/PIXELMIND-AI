
import gc
import io
import time
import uuid
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps, ImageStat
from skimage.metrics import peak_signal_noise_ratio
from skimage.metrics import structural_similarity

from app.services.image_service import UPLOAD_DIR
from app.services.ai_service import predict_quality


# --------------------------------------------------
# DIRECTORIES AND CONFIGURATION
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parents[2]

COMPRESSED_DIR = BASE_DIR / "storage" / "compressed"
COMPRESSED_DIR.mkdir(parents=True, exist_ok=True)

SSIM_TARGET = 0.94

# Fewer candidates reduce CPU time and temporary memory.
QUALITY_CANDIDATES = [50, 65, 80, 90, 95]

SUPPORTED_FORMATS = {"JPEG", "WEBP", "PNG"}

# Metric calculation uses a small working copy.
MAX_METRIC_DIMENSION = 512


# --------------------------------------------------
# IMAGE ENCODING
# --------------------------------------------------

def encode_image(image, quality, output_format):

    buffer = io.BytesIO()

    output_format = output_format.upper()
    quality = max(1, min(100, int(quality)))

    if output_format == "WEBP":

        image.save(
            buffer,
            format="WEBP",
            quality=quality,
            method=4
        )

    elif output_format == "JPEG":

        image.save(
            buffer,
            format="JPEG",
            quality=quality,
            optimize=False
        )

    elif output_format == "PNG":

        compress_level = max(
            0,
            min(9, round((100 - quality) * 9 / 100))
        )

        image.save(
            buffer,
            format="PNG",
            optimize=False,
            compress_level=compress_level
        )

    else:
        raise ValueError("Unsupported output format.")

    return buffer.getvalue()


# --------------------------------------------------
# MEMORY-EFFICIENT METRICS
# --------------------------------------------------

def prepare_metric_images(original, compressed):

    original_copy = original.copy()
    compressed_copy = compressed.copy()

    original_copy.thumbnail(
        (MAX_METRIC_DIMENSION, MAX_METRIC_DIMENSION),
        Image.Resampling.BILINEAR
    )

    compressed_copy = compressed_copy.resize(
        original_copy.size,
        Image.Resampling.BILINEAR
    )

    original_array = np.asarray(
        original_copy.convert("RGB"),
        dtype=np.uint8
    )

    compressed_array = np.asarray(
        compressed_copy.convert("RGB"),
        dtype=np.uint8
    )

    return original_array, compressed_array


def calculate_metrics(original, compressed):

    original_array, compressed_array = prepare_metric_images(
        original,
        compressed
    )

    try:
        psnr_score = peak_signal_noise_ratio(
            original_array,
            compressed_array,
            data_range=255
        )

        minimum_dimension = min(
            original_array.shape[0],
            original_array.shape[1]
        )

        if minimum_dimension < 3:

            ssim_score = (
                1.0
                if np.array_equal(
                    original_array,
                    compressed_array
                )
                else 0.0
            )

        else:

            win_size = min(7, minimum_dimension)

            if win_size % 2 == 0:
                win_size -= 1

            ssim_score = structural_similarity(
                original_array,
                compressed_array,
                channel_axis=2,
                data_range=255,
                win_size=win_size
            )

        if not np.isfinite(psnr_score):
            psnr_score = 100.0

        if not np.isfinite(ssim_score):
            ssim_score = 0.0

        return (
            round(float(psnr_score), 4),
            round(float(ssim_score), 5)
        )

    finally:
        del original_array
        del compressed_array


# --------------------------------------------------
# CNN / LIGHTWEIGHT RECOMMENDATION
# --------------------------------------------------

def get_ai_details(stored_filename):

    try:
        result = predict_quality(stored_filename)

        recommended_quality = int(
            result.get("recommended_quality", 82)
        )

        recommended_quality = max(
            40,
            min(95, recommended_quality)
        )

        return {
            "predicted_quality": result.get(
                "predicted_quality"
            ),
            "recommended_quality": recommended_quality,
            "ai_model": result.get(
                "model_name",
                "PIXELMIND Compression CNN"
            ),
            "ai_status": result.get(
                "model_status",
                "experimental"
            ),
            "ai_note": result.get(
                "prediction_note",
                "Experimental recommendation."
            )
        }

    except Exception as error:

        return {
            "predicted_quality": None,
            "recommended_quality": 82,
            "ai_model": "PIXELMIND Compression",
            "ai_status": "fallback",
            "ai_note": (
                "Recommendation unavailable. "
                f"Default quality used: {str(error)}"
            )
        }


# --------------------------------------------------
# DECODE CANDIDATE FOR METRICS
# --------------------------------------------------

def evaluate_candidate(original_image, candidate_data):

    with Image.open(io.BytesIO(candidate_data)) as result_image:

        compressed_image = result_image.convert("RGB")

        return calculate_metrics(
            original_image,
            compressed_image
        )


# --------------------------------------------------
# MAIN COMPRESSION FUNCTION
# --------------------------------------------------

def compress_image(
    stored_filename,
    quality=82,
    output_format="WEBP",
    mode="ai"
):

    start_time = time.time()

    safe_filename = Path(stored_filename).name

    if safe_filename != stored_filename:
        raise ValueError("Invalid image filename.")

    output_format = output_format.upper()
    mode = mode.lower()

    if output_format not in SUPPORTED_FORMATS:
        raise ValueError("Unsupported output format.")

    if mode not in {"ai", "custom"}:
        raise ValueError("Invalid compression mode.")

    quality = int(quality)

    if not 1 <= quality <= 100:
        raise ValueError("Quality must be between 1 and 100.")

    original_path = Path(UPLOAD_DIR) / safe_filename

    if not original_path.is_file():
        raise FileNotFoundError(
            "Uploaded image was not found."
        )

    # --------------------------------------------------
    # LOAD ORIGINAL IMAGE
    # --------------------------------------------------

    with Image.open(original_path) as source:

        original_image = ImageOps.exif_transpose(
            source
        ).convert("RGB")

    original_size = original_path.stat().st_size

    original_width, original_height = original_image.size

    # --------------------------------------------------
    # RECOMMENDATION
    # --------------------------------------------------

    ai_details = get_ai_details(stored_filename)

    tested_settings = []

    encoded_data = None
    selected_quality = None
    selected_psnr = None
    selected_ssim = None

    # --------------------------------------------------
    # CUSTOM MODE
    # --------------------------------------------------

    if mode == "custom":

        selected_quality = quality

        encoded_data = encode_image(
            original_image,
            selected_quality,
            output_format
        )

        selected_psnr, selected_ssim = evaluate_candidate(
            original_image,
            encoded_data
        )

        tested_settings.append({
            "quality": selected_quality,
            "psnr": selected_psnr,
            "ssim": selected_ssim,
            "size": len(encoded_data)
        })

    # --------------------------------------------------
    # AI MODE
    # --------------------------------------------------

    else:

        candidates = sorted(
            set(
                QUALITY_CANDIDATES
                + [
                    quality,
                    ai_details["recommended_quality"]
                ]
            )
        )

        best_candidate = None

        for candidate_quality in candidates:

            candidate_data = encode_image(
                original_image,
                candidate_quality,
                output_format
            )

            candidate_psnr, candidate_ssim = evaluate_candidate(
                original_image,
                candidate_data
            )

            candidate_size = len(candidate_data)

            tested_settings.append({
                "quality": candidate_quality,
                "psnr": candidate_psnr,
                "ssim": candidate_ssim,
                "size": candidate_size
            })

            # Retain only the best encoded candidate.
            if candidate_ssim >= SSIM_TARGET:

                if (
                    best_candidate is None
                    or candidate_size < best_candidate["size"]
                ):

                    best_candidate = {
                        "quality": candidate_quality,
                        "psnr": candidate_psnr,
                        "ssim": candidate_ssim,
                        "size": candidate_size
                    }

            del candidate_data

            # Release temporary objects between iterations.
            gc.collect()

        if best_candidate is None:

            best_candidate = max(
                tested_settings,
                key=lambda item: item["ssim"]
            )

        selected_quality = best_candidate["quality"]
        selected_psnr = best_candidate["psnr"]
        selected_ssim = best_candidate["ssim"]

        # Encode only the final selected result.
        encoded_data = encode_image(
            original_image,
            selected_quality,
            output_format
        )

    # --------------------------------------------------
    # SAVE COMPRESSED IMAGE
    # --------------------------------------------------

    compressed_filename = (
        f"{uuid.uuid4().hex}.{output_format.lower()}"
    )

    compressed_path = COMPRESSED_DIR / compressed_filename

    with open(compressed_path, "wb") as output_file:
        output_file.write(encoded_data)

    compressed_size = len(encoded_data)

    compression_ratio = (
        original_size / compressed_size
        if compressed_size > 0
        else 0
    )

    size_reduction = (
        ((original_size - compressed_size) / original_size) * 100
        if original_size > 0
        else 0
    )

    processing_time = time.time() - start_time

    result = {
        "compressed_filename": compressed_filename,
        "original_size": int(original_size),
        "compressed_size": int(compressed_size),
        "compression_ratio": round(
            float(compression_ratio), 3
        ),
        "size_reduction": round(
            float(size_reduction), 2
        ),
        "quality": int(selected_quality),
        "requested_quality": int(quality),
        "mode": mode,
        "output_format": output_format,
        "width": int(original_width),
        "height": int(original_height),
        "psnr": float(selected_psnr),
        "ssim": float(selected_ssim),
        "processing_time": round(
            float(processing_time), 4
        ),
        "download_url": (
            f"/api/v1/images/download/{compressed_filename}"
        ),
        "recommended_quality": int(
            ai_details["recommended_quality"]
        ),
        "predicted_quality": ai_details["predicted_quality"],
        "ai_model": ai_details["ai_model"],
        "ai_status": ai_details["ai_status"],
        "ai_note": ai_details["ai_note"],
        "ssim_target": float(SSIM_TARGET),
        "ssim_target_met": bool(
            selected_ssim >= SSIM_TARGET
        ),
        "tested_settings": tested_settings,
        "metrics_note": (
            "Custom mode uses the exact selected encoder quality."
            if mode == "custom"
            else (
                "AI mode evaluates quality candidates "
                "against the SSIM target."
            )
        )
    }

    # Release the original image and final binary data.
    del encoded_data
    del original_image
    gc.collect()

    return result
