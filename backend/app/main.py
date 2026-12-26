
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database.connection import init_db
from app.api import upload, compress


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="PIXELMIND AI",
    description="AI-Based Intelligent Image Compression System",
    version="1.0.0",
    lifespan=lifespan
)

# Allow the deployed Vercel frontend to communicate with Render
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://pixelmind-ai-psi.vercel.app"
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# API routes
app.include_router(
    upload.router,
    prefix="/api/v1/images",
    tags=["Image Upload"]
)

app.include_router(
    compress.router,
    prefix="/api/v1/images",
    tags=["Image Compression"]
)


@app.get("/")
def root():
    return {
        "application": "PIXELMIND AI",
        "message": "Intelligent Image Compression System is running",
        "version": "1.0.0"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "application": "PIXELMIND AI",
        "database": "connected"
    }
