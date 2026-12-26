
from fastapi import APIRouter, UploadFile, File, HTTPException

from app.services.image_service import process_upload
from app.core.config import settings

router = APIRouter(
    prefix="/api/v1/images",
    tags=["Image Upload"]
)


@router.post("/upload")
async def upload_image(file: UploadFile = File(...)):
    try:
        content = await file.read(settings.MAX_UPLOAD_SIZE + 1)

        result = process_upload(
            filename=file.filename or "",
            file_bytes=content
        )

        return {
            "success": True,
            "message": "Image uploaded successfully",
            "image": result
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    finally:
        await file.close()
