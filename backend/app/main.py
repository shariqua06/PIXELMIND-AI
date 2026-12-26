
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.core.config import settings
from app.database.connection import init_db

from app.api.upload import router as upload_router
from app.api.compress import router as compress_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    description="AI-Based Intelligent Image Compression System",
    version=settings.APP_VERSION,
    lifespan=lifespan
)

app.include_router(upload_router)
app.include_router(compress_router)


@app.get("/")
def home():
    return {
        "application": "PIXELMIND AI",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": settings.APP_NAME,
        "database": "connected"
    }
