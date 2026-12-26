
import axios from "axios";

const BACKEND_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  "https://pixelmind-ai-backend.onrender.com"
).replace(/\/+$/, "");

const API_BASE = `${BACKEND_URL}/api/v1`;

const api = axios.create({
  baseURL: API_BASE,
  timeout: 120000
});

// Upload an image
export const uploadImage = async (file) => {
  const formData = new FormData();
  formData.append("file", file);

  const response = await api.post("/images/upload", formData);
  return response.data.image;
};

// Compress a single image
export const compressImage = async ({
  storedFilename,
  originalFilename,
  quality = 82,
  outputFormat = "WEBP"
}) => {
  const response = await api.post("/images/compress", {
    stored_filename: storedFilename,
    original_filename: originalFilename,
    quality,
    output_format: outputFormat
  });

  return response.data.result;
};

// Compress multiple images
export const compressBatch = async (images) => {
  const response = await api.post("/images/compress/batch", {
    images
  });

  return response.data;
};

// Get compression history
export const getHistory = async (limit = 50) => {
  const response = await api.get("/images/history", {
    params: { limit }
  });

  return response.data;
};

// Get analytics
export const getAnalytics = async () => {
  const response = await api.get("/images/analytics");
  return response.data;
};

// Generate preview URL
export const getPreviewUrl = (filename) =>
  `${API_BASE}/images/preview/${encodeURIComponent(filename)}`;

// Download compressed image
export const downloadImage = (filename) => {
  const link = document.createElement("a");

  link.href = `${API_BASE}/images/download/${encodeURIComponent(filename)}`;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();
};

// Download multiple compressed images as ZIP
export const downloadZip = async (historyIds) => {
  const response = await api.post(
    "/images/download-zip",
    { history_ids: historyIds },
    { responseType: "blob" }
  );

  const blobUrl = window.URL.createObjectURL(response.data);
  const link = document.createElement("a");

  link.href = blobUrl;
  link.download = "pixelmind_compressed_images.zip";

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => {
    window.URL.revokeObjectURL(blobUrl);
  }, 1000);
};

// Check backend health
export const checkBackend = async () => {
  const response = await axios.get(`${BACKEND_URL}/health`, {
    timeout: 30000
  });

  return response.data;
};
