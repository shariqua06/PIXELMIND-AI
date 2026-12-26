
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


# CORS configuration for deployed Vercel frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://pixelmind-ai-psi.vercel.app",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Register routers WITHOUT adding another prefix
# Each router already has its own /api/v1/images prefix

app.include_router(upload.router)
app.include_router(compress.router)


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
