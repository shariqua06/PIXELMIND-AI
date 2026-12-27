
import os
from pathlib import Path
from functools import lru_cache

from PIL import Image, ImageOps, ImageStat

BASE_DIR = Path(__file__).resolve().parents[2]

MODEL_PATH = (
    BASE_DIR
    / "ml"
    / "trained_models"
    / "compression_cnn.keras"
)

IMAGE_SIZE = (128, 128)

MIN_QUALITY = 40
MAX_QUALITY = 95

# Keep TensorFlow disabled on low-memory hosting by default.
# Set PIXELMIND_ENABLE_CNN=true to use the trained CNN.
ENABLE_CNN = (
    os.getenv("PIXELMIND_ENABLE_CNN", "false").lower() == "true"
)

@lru_cache(maxsize=1)
def load_ai_model():

    if not ENABLE_CNN:
        return None

    if not MODEL_PATH.is_file():
        raise FileNotFoundError(
            f"Trained CNN model not found: {MODEL_PATH}"
        )

    # Limit TensorFlow CPU thread usage.
    os.environ.setdefault("TF_NUM_INTRAOP_THREADS", "1")
    os.environ.setdefault("TF_NUM_INTEROP_THREADS", "1")
    os.environ.setdefault("CUDA_VISIBLE_DEVICES", "-1")

    import tensorflow as tf

    tf.config.threading.set_intra_op_parallelism_threads(1)
    tf.config.threading.set_inter_op_parallelism_threads(1)

    return tf.keras.models.load_model(
        MODEL_PATH,
        compile=False
    )

def prepare_image(stored_filename):

    from app.services.image_service import UPLOAD_DIR

    safe_filename = Path(stored_filename).name

    if safe_filename != stored_filename:
        raise ValueError("Invalid image filename")

    image_path = UPLOAD_DIR / safe_filename

    if not image_path.is_file():
        raise FileNotFoundError("Uploaded image not found")

    with Image.open(image_path) as source:

        image = ImageOps.exif_transpose(source)
        image = image.convert("RGB")

        resized = ImageOps.fit(
            image,
            IMAGE_SIZE,
            method=Image.Resampling.BILINEAR
        )

        # Import NumPy only when the CNN is actually enabled.
        import numpy as np

        image_array = np.asarray(
            resized,
            dtype=np.float32
        )

        image_array /= 255.0

        return np.expand_dims(image_array, axis=0)

def lightweight_recommendation(stored_filename):

    from app.services.image_service import UPLOAD_DIR

    safe_filename = Path(stored_filename).name

    if safe_filename != stored_filename:
        raise ValueError("Invalid image filename")

    image_path = UPLOAD_DIR / safe_filename

    if not image_path.is_file():
        raise FileNotFoundError("Uploaded image not found")

    with Image.open(image_path) as source:

        image = ImageOps.exif_transpose(source)
        image = image.convert("L")
        image.thumbnail((128, 128))

        statistics = ImageStat.Stat(image)

        contrast = statistics.stddev[0]
        entropy = image.entropy()

    # Lightweight heuristic, not a trained CNN prediction.
    complexity = (
        (entropy / 8.0) * 0.65
        + (contrast / 128.0) * 0.35
    )

    recommended_quality = round(
        78 + complexity * 12
    )

    recommended_quality = max(
        MIN_QUALITY,
        min(MAX_QUALITY, recommended_quality)
    )

    return {
        "predicted_quality": float(recommended_quality),
        "recommended_quality": recommended_quality,
        "model_name": "PIXELMIND Lightweight Image Analysis",
        "model_status": "fallback",
        "prediction_note": (
            "Lightweight image-complexity recommendation. "
            "The trained CNN is disabled on this server."
        )
    }

def predict_quality(stored_filename):

    # Avoid importing TensorFlow on low-memory deployments.
    if not ENABLE_CNN:
        return lightweight_recommendation(stored_filename)

    model = load_ai_model()

    image_array = prepare_image(stored_filename)

    try:
        prediction = model.predict(
            image_array,
            verbose=0
        )

        predicted_value = float(
            prediction.reshape(-1)[0]
        )

        if not 0 <= predicted_value <= 1:
            raise ValueError("CNN returned an invalid prediction")

        predicted_quality = max(
            MIN_QUALITY,
            min(MAX_QUALITY, predicted_value * 100)
        )

        selected_quality = int(round(predicted_quality))

        return {
            "predicted_quality": round(predicted_quality, 2),
            "recommended_quality": selected_quality,
            "model_name": "PIXELMIND Compression CNN",
            "model_status": "experimental",
            "prediction_note": (
                "Experimental recommendation based on "
                "the current CNN training dataset."
            )
        }

    finally:
        del image_array