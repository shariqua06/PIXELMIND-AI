
import io
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps, UnidentifiedImageError
from skimage.metrics import structural_similarity


BASE_DIR = Path(__file__).resolve().parents[2]

IMAGE_DIR = BASE_DIR / "ml" / "dataset" / "images"
OUTPUT_DIR = BASE_DIR / "ml" / "dataset" / "training_data"

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

IMAGE_SIZE = (128, 128)
EVALUATION_SIZE = (512, 512)

CANDIDATE_QUALITIES = [40, 50, 60, 70, 80, 90, 95]
MINIMUM_SSIM = 0.94

SUPPORTED_EXTENSIONS = {
    ".jpg", ".jpeg", ".png", ".webp"
}


def load_image(path):

    with Image.open(path) as image:
        image = ImageOps.exif_transpose(image)
        image = image.convert("RGB")
        image.load()

    return image


def evaluate_quality(image, quality):

    buffer = io.BytesIO()

    image.save(
        buffer,
        format="WEBP",
        quality=quality,
        method=6
    )

    buffer.seek(0)

    with Image.open(buffer) as compressed:
        compressed_array = np.asarray(
            compressed.convert("RGB")
        )

    original_array = np.asarray(image)

    score = structural_similarity(
        original_array,
        compressed_array,
        channel_axis=2,
        data_range=255
    )

    return {
        "quality": quality,
        "ssim": float(score),
        "compressed_size": len(buffer.getvalue())
    }


def find_best_quality(image):

    evaluations = []

    for quality in CANDIDATE_QUALITIES:

        result = evaluate_quality(image, quality)
        evaluations.append(result)

    acceptable = [
        item for item in evaluations
        if item["ssim"] >= MINIMUM_SSIM
    ]

    if acceptable:
        best = min(
            acceptable,
            key=lambda item: item["compressed_size"]
        )
    else:
        best = max(
            evaluations,
            key=lambda item: item["ssim"]
        )

    return best


def prepare_training_data():

    if not IMAGE_DIR.exists():
        raise FileNotFoundError(
            f"Image folder not found: {IMAGE_DIR}"
        )

    image_files = [
        path for path in IMAGE_DIR.iterdir()
        if path.is_file()
        and path.suffix.lower() in SUPPORTED_EXTENSIONS
    ]

    if not image_files:
        raise ValueError(
            "No supported images found in the images folder"
        )

    features = []
    labels = []
    filenames = []

    for index, path in enumerate(image_files, start=1):

        try:

            original = load_image(path)

            # CNN input
            model_image = ImageOps.fit(
                original,
                IMAGE_SIZE,
                method=Image.Resampling.LANCZOS
            )

            # Smaller image for faster quality evaluation
            evaluation_image = original.copy()
            evaluation_image.thumbnail(
                EVALUATION_SIZE,
                Image.Resampling.LANCZOS
            )

            best = find_best_quality(evaluation_image)

            image_array = (
                np.asarray(model_image, dtype=np.float32)
                / 255.0
            )

            features.append(image_array)
            labels.append(best["quality"])
            filenames.append(path.name)

            print(
                f"[{index}/{len(image_files)}] "
                f"{path.name} | "
                f"Quality: {best['quality']} | "
                f"SSIM: {best['ssim']:.4f} | "
                f"Size: {best['compressed_size']} bytes"
            )

        except (
            OSError,
            ValueError,
            UnidentifiedImageError
        ) as error:

            print(f"Skipped {path.name}: {error}")

    if not features:
        raise ValueError(
            "No valid images could be processed"
        )

    x = np.asarray(features, dtype=np.float32)
    y = np.asarray(labels, dtype=np.float32)

    output_path = OUTPUT_DIR / "compression_dataset.npz"

    np.savez_compressed(
        output_path,
        images=x,
        qualities=y,
        filenames=np.asarray(filenames)
    )

    print("\nDATASET PREPARATION COMPLETE")
    print(f"Images processed: {len(x)}")
    print(f"Input shape: {x.shape}")
    print(f"Label shape: {y.shape}")
    print(f"Saved to: {output_path}")


if __name__ == "__main__":
    prepare_training_data()
