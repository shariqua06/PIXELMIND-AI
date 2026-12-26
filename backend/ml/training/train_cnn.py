
import json
from pathlib import Path

import numpy as np
import tensorflow as tf

from sklearn.model_selection import train_test_split
from tensorflow.keras import layers, models, callbacks


# --------------------------------------------------
# PATHS AND CONFIGURATION
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parents[2]

DATASET_PATH = (
    BASE_DIR
    / "ml"
    / "dataset"
    / "training_data"
    / "compression_dataset.npz"
)

MODEL_DIR = BASE_DIR / "ml" / "trained_models"

MODEL_DIR.mkdir(parents=True, exist_ok=True)

MODEL_PATH = MODEL_DIR / "compression_cnn.keras"
HISTORY_PATH = MODEL_DIR / "training_history.json"
METADATA_PATH = MODEL_DIR / "model_metadata.json"

IMAGE_SIZE = 128
BATCH_SIZE = 2
EPOCHS = 50

tf.keras.utils.set_random_seed(42)


# --------------------------------------------------
# LOAD DATASET
# --------------------------------------------------

def load_dataset():

    if not DATASET_PATH.exists():
        raise FileNotFoundError(
            f"Dataset not found: {DATASET_PATH}"
        )

    dataset = np.load(DATASET_PATH)

    images = dataset["images"].astype(np.float32)
    qualities = dataset["qualities"].astype(np.float32)

    if len(images) < 5:
        raise ValueError(
            "At least 5 images are required for pipeline testing."
        )

    if images.ndim != 4 or images.shape[1:] != (
        IMAGE_SIZE, IMAGE_SIZE, 3
    ):
        raise ValueError("Unexpected image dimensions.")

    if len(images) != len(qualities):
        raise ValueError("Image and label counts do not match.")

    if not np.all(np.isfinite(images)):
        raise ValueError("Dataset contains invalid image values.")

    if not np.all(np.isfinite(qualities)):
        raise ValueError("Dataset contains invalid quality labels.")

    if np.any((qualities < 1) | (qualities > 100)):
        raise ValueError("Quality labels must be between 1 and 100.")

    return images, qualities / 100.0


# --------------------------------------------------
# BUILD CNN
# --------------------------------------------------

def build_model():

    inputs = layers.Input(
        shape=(IMAGE_SIZE, IMAGE_SIZE, 3),
        name="image_input"
    )

    x = layers.RandomFlip("horizontal")(inputs)
    x = layers.RandomRotation(0.05)(x)

    x = layers.Conv2D(
        16, 3, padding="same", activation="relu"
    )(x)
    x = layers.MaxPooling2D()(x)

    x = layers.Conv2D(
        32, 3, padding="same", activation="relu"
    )(x)
    x = layers.MaxPooling2D()(x)

    x = layers.Conv2D(
        64, 3, padding="same", activation="relu"
    )(x)
    x = layers.GlobalAveragePooling2D()(x)

    x = layers.Dense(32, activation="relu")(x)
    x = layers.Dropout(0.2)(x)

    outputs = layers.Dense(
        1,
        activation="sigmoid",
        name="predicted_quality"
    )(x)

    model = models.Model(
        inputs=inputs,
        outputs=outputs,
        name="PIXELMIND_Compression_CNN"
    )

    model.compile(
        optimizer=tf.keras.optimizers.Adam(
            learning_rate=0.001
        ),
        loss="mean_absolute_error",
        metrics=["mean_squared_error"]
    )

    return model


# --------------------------------------------------
# TRAIN
# --------------------------------------------------

def train():

    images, qualities = load_dataset()

    total_images = len(images)

    print(f"Dataset images: {total_images}")
    print(f"Image tensor: {images.shape}")

    model = build_model()

    model.summary()

    history = None

    # A 10-image dataset is only suitable for
    # checking that the training pipeline works.
    if total_images >= 20:

        x_train, x_val, y_train, y_val = train_test_split(
            images,
            qualities,
            test_size=0.2,
            random_state=42
        )

        print(f"Training samples: {len(x_train)}")
        print(f"Validation samples: {len(x_val)}")

        training_callbacks = [
            callbacks.EarlyStopping(
                monitor="val_loss",
                patience=8,
                restore_best_weights=True
            ),
            callbacks.ReduceLROnPlateau(
                monitor="val_loss",
                factor=0.5,
                patience=4,
                min_lr=0.00001
            )
        ]

        history = model.fit(
            x_train,
            y_train,
            validation_data=(x_val, y_val),
            epochs=EPOCHS,
            batch_size=BATCH_SIZE,
            callbacks=training_callbacks,
            verbose=1
        )

        validation_enabled = True

    else:

        print(
            "\nWARNING: Small demonstration dataset."
            "\nNo reliable validation score will be reported."
        )

        history = model.fit(
            images,
            qualities,
            epochs=EPOCHS,
            batch_size=BATCH_SIZE,
            verbose=1
        )

        validation_enabled = False

    # Save trained model
    model.save(MODEL_PATH)

    # Save training history
    history_data = {
        key: [float(value) for value in values]
        for key, values in history.history.items()
    }

    with open(HISTORY_PATH, "w", encoding="utf-8") as file:
        json.dump(history_data, file, indent=4)

    # Save model metadata
    metadata = {
        "model_name": "PIXELMIND Compression CNN",
        "model_type": "Convolutional Neural Network",
        "input_shape": [128, 128, 3],
        "output": "Compression quality from 0 to 1",
        "training_images": total_images,
        "validation_enabled": validation_enabled,
        "training_status": (
            "experimental"
            if total_images < 100
            else "trained"
        ),
        "dataset_path": str(DATASET_PATH)
    }

    with open(METADATA_PATH, "w", encoding="utf-8") as file:
        json.dump(metadata, file, indent=4)

    print("\nTRAINING PIPELINE COMPLETED")
    print(f"Model: {MODEL_PATH}")
    print(f"History: {HISTORY_PATH}")
    print(f"Metadata: {METADATA_PATH}")

    if total_images < 100:
        print(
            "\nNOTE: This model is experimental. "
            "More varied training images are needed "
            "before production use."
        )


if __name__ == "__main__":
    train()
