
import io
import zipfile
from pathlib import Path
from typing import List, Literal

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse, StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database.connection import get_db
from app.models.compression import CompressionHistory
from app.services.compression_service import compress_image, COMPRESSED_DIR
from app.services.image_service import UPLOAD_DIR


router = APIRouter(
    prefix="/api/v1/images",
    tags=["Image Compression"]
)


# -----------------------------
# REQUEST SCHEMAS
# -----------------------------

class CompressionRequest(BaseModel):
    stored_filename: str
    original_filename: str
    mode: Literal["ai", "custom"] = "ai"
    quality: int = Field(default=82, ge=1, le=100)
    output_format: Literal["JPEG", "WEBP", "PNG"] = "WEBP"


class BatchImageRequest(BaseModel):
    stored_filename: str
    original_filename: str
    mode: Literal["ai", "custom"] = "ai"
    quality: int = Field(default=82, ge=1, le=100)
    output_format: Literal["JPEG", "WEBP", "PNG"] = "WEBP"


class BatchCompressionRequest(BaseModel):
    images: List[BatchImageRequest] = Field(min_length=1, max_length=20)


class ZipRequest(BaseModel):
    history_ids: List[int] = Field(min_length=1, max_length=100)


# -----------------------------
# DATABASE HELPER
# -----------------------------

def save_compression(db: Session, original_filename: str, result: dict):
    record = CompressionHistory(
        original_filename=original_filename,
        compressed_filename=result["compressed_filename"],
        original_size=result["original_size"],
        compressed_size=result["compressed_size"],
        compression_ratio=result["compression_ratio"],
        size_reduction=result["size_reduction"],
        quality_score=result["quality"],
        psnr=result["psnr"],
        ssim=result["ssim"],
        processing_time=result["processing_time"]
    )

    db.add(record)
    db.commit()
    db.refresh(record)

    return record


def run_compression(
    db: Session,
    stored_filename: str,
    original_filename: str,
    mode: str,
    quality: int,
    output_format: str
):
    try:
        result = compress_image(
            stored_filename=stored_filename,
            quality=quality,
            output_format=output_format,
            mode=mode
        )

        record = save_compression(
            db,
            original_filename,
            result
        )

        result["history_id"] = record.id
        result["original_filename"] = original_filename

        return result

    except FileNotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error))

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

    except HTTPException:
        raise

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Compression failed: {str(error)}"
        )


# -----------------------------
# SINGLE COMPRESSION
# -----------------------------

@router.post("/compress")
def compress_single(
    request: CompressionRequest,
    db: Session = Depends(get_db)
):
    result = run_compression(
        db=db,
        stored_filename=request.stored_filename,
        original_filename=request.original_filename,
        mode=request.mode,
        quality=request.quality,
        output_format=request.output_format
    )

    return {
        "success": True,
        "message": "Compression successful",
        "result": result
    }


# -----------------------------
# BATCH COMPRESSION
# -----------------------------

@router.post("/compress/batch")
def compress_batch(
    request: BatchCompressionRequest,
    db: Session = Depends(get_db)
):
    results = []
    failures = []

    for index, item in enumerate(request.images):
        try:
            result = run_compression(
                db=db,
                stored_filename=item.stored_filename,
                original_filename=item.original_filename,
                mode=item.mode,
                quality=item.quality,
                output_format=item.output_format
            )

            results.append(result)

        except HTTPException as error:
            failures.append({
                "filename": item.original_filename,
                "error": error.detail
            })

    total_original = sum(
        item["original_size"] for item in results
    )

    total_compressed = sum(
        item["compressed_size"] for item in results
    )

    total_saved = (
        ((total_original - total_compressed) / total_original) * 100
        if total_original > 0 else 0
    )

    return {
        "success": len(results) > 0,
        "total": len(request.images),
        "completed": len(results),
        "failed": len(failures),
        "total_original_size": total_original,
        "total_compressed_size": total_compressed,
        "total_size_reduction": round(total_saved, 2),
        "results": results,
        "failures": failures
    }


# -----------------------------
# DOWNLOAD COMPRESSED IMAGE
# -----------------------------

@router.get("/download/{filename}")
def download_image(filename: str):
    if Path(filename).name != filename:
        raise HTTPException(status_code=400, detail="Invalid filename")

    file_path = Path(COMPRESSED_DIR) / filename

    if not file_path.is_file():
        raise HTTPException(status_code=404, detail="Image not found")

    return FileResponse(
        path=file_path,
        filename=filename,
        media_type="application/octet-stream"
    )


# -----------------------------
# IMAGE PREVIEW
# -----------------------------

@router.get("/preview/{filename}")
def preview_image(filename: str):
    if Path(filename).name != filename:
        raise HTTPException(status_code=400, detail="Invalid filename")

    file_path = Path(COMPRESSED_DIR) / filename

    if not file_path.is_file():
        raise HTTPException(status_code=404, detail="Image not found")

    return FileResponse(
        path=file_path,
        media_type="image/*"
    )


# -----------------------------
# DOWNLOAD MULTIPLE AS ZIP
# -----------------------------

@router.post("/download-zip")
def download_zip(
    request: ZipRequest,
    db: Session = Depends(get_db)
):
    records = (
        db.query(CompressionHistory)
        .filter(CompressionHistory.id.in_(request.history_ids))
        .all()
    )

    if not records:
        raise HTTPException(
            status_code=404,
            detail="No compression records found"
        )

    zip_buffer = io.BytesIO()

    with zipfile.ZipFile(
        zip_buffer,
        mode="w",
        compression=zipfile.ZIP_DEFLATED
    ) as archive:

        for record in records:
            file_path = Path(COMPRESSED_DIR) / record.compressed_filename

            if file_path.is_file():
                archive.write(
                    file_path,
                    arcname=record.compressed_filename
                )

    if not zip_buffer.getbuffer().nbytes:
        raise HTTPException(
            status_code=404,
            detail="No compressed files available"
        )

    zip_buffer.seek(0)

    return StreamingResponse(
        zip_buffer,
        media_type="application/zip",
        headers={
            "Content-Disposition":
                'attachment; filename="pixelmind_compressed_images.zip"'
        }
    )


# -----------------------------
# COMPRESSION HISTORY
# -----------------------------

@router.get("/history")
def get_history(
    limit: int = 50,
    db: Session = Depends(get_db)
):
    limit = max(1, min(limit, 200))

    records = (
        db.query(CompressionHistory)
        .order_by(CompressionHistory.id.desc())
        .limit(limit)
        .all()
    )

    return {
        "success": True,
        "total": len(records),
        "history": [
            {
                "id": record.id,
                "original_filename": record.original_filename,
                "compressed_filename": record.compressed_filename,
                "original_size": record.original_size,
                "compressed_size": record.compressed_size,
                "compression_ratio": record.compression_ratio,
                "size_reduction": record.size_reduction,
                "quality": record.quality_score,
                "psnr": record.psnr,
                "ssim": record.ssim,
                "processing_time": record.processing_time,
                "created_at": (
                    record.created_at.isoformat()
                    if record.created_at else None
                )
            }
            for record in records
        ]
    }


# -----------------------------
# ANALYTICS
# -----------------------------

@router.get("/analytics")
def get_analytics(db: Session = Depends(get_db)):
    records = db.query(CompressionHistory).all()

    total_images = len(records)

    total_original = sum(
        record.original_size for record in records
    )

    total_compressed = sum(
        record.compressed_size for record in records
    )

    total_saved = total_original - total_compressed

    average_reduction = (
        sum(record.size_reduction for record in records) / total_images
        if total_images else 0
    )

    average_ssim = (
        sum(record.ssim for record in records if record.ssim is not None)
        / len([record for record in records if record.ssim is not None])
        if any(record.ssim is not None for record in records)
        else 0
    )

    return {
        "success": True,
        "total_images": total_images,
        "total_original_size": total_original,
        "total_compressed_size": total_compressed,
        "total_bytes_saved": total_saved,
        "total_size_reduction": round(
            (total_saved / total_original) * 100, 2
        ) if total_original else 0,
        "average_size_reduction": round(average_reduction, 2),
        "average_ssim": round(average_ssim, 5)
    }
