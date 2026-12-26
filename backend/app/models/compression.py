from sqlalchemy import Column, Integer, String, Float, DateTime
from sqlalchemy.sql import func

from app.database.connection import Base


class CompressionHistory(Base):
    __tablename__ = "compression_history"

    id = Column(Integer, primary_key=True, index=True)

    original_filename = Column(String(255), nullable=False)
    compressed_filename = Column(String(255), nullable=False)

    original_size = Column(Integer, nullable=False)
    compressed_size = Column(Integer, nullable=False)

    compression_ratio = Column(Float, nullable=False)
    size_reduction = Column(Float, nullable=False)

    quality_score = Column(Float, nullable=True)
    psnr = Column(Float, nullable=True)
    ssim = Column(Float, nullable=True)

    processing_time = Column(Float, nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )