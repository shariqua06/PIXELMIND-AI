
from pathlib import Path
from functools import lru_cache

import numpy as np
import tensorflow as tf

from PIL import Image, ImageOps

from app.services.image_service import UPLOAD_DIR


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


@lru_cache(maxsize=1)
def load_ai_model():

    if not MODEL_PATH.is_file():
        raise FileNotFoundError(
            f"Trained CNN model not found: {MODEL_PATH}"
        )

    model = tf.keras.models.load_model(
        MODEL_PATH,
        compile=False
    )

    return model


def prepare_image(stored_filename):

    safe_filename = Path(stored_filename).name

    if safe_filename != stored_filename:
        raise ValueError("Invalid image filename")

    image_path = UPLOAD_DIR / safe_filename

    if not image_path.is_file():
        raise FileNotFoundError("Uploaded image not found")

    with Image.open(image_path) as image:

        image = ImageOps.exif_transpose(image)
        image = image.convert("RGB")

        resized = ImageOps.fit(
            image,
            IMAGE_SIZE,
            method=Image.Resampling.LANCZOS
        )

        image_array = np.asarray(
            resized,
            dtype=np.float32
        ) / 255.0

    return np.expand_dims(image_array, axis=0)


def predict_quality(stored_filename):

    model = load_ai_model()

    image_array = prepare_image(stored_filename)

    prediction = model.predict(
        image_array,
        verbose=0
    )

    predicted_value = float(
        np.asarray(prediction).reshape(-1)[0]
    )

    if not np.isfinite(predicted_value):
        raise ValueError("CNN returned an invalid prediction")

    predicted_quality = predicted_value * 100

    # Keep the recommendation within the quality
    # range represented by the training labels.
    predicted_quality = max(
        MIN_QUALITY,
        min(MAX_QUALITY, predicted_quality)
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
