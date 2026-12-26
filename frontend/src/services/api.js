
import axios from "axios";

const api = axios.create({
  baseURL: "/api/v1",
  timeout: 120000
});

// Upload an image from the website.
export const uploadImage = async (file) => {
  const formData = new FormData();
  formData.append("file", file);

  const response = await api.post(
    "/images/upload",
    formData
  );

  return response.data.image;
};

// Compress one uploaded image.
export const compressImage = async ({
  storedFilename,
  originalFilename,
  quality = 82,
  outputFormat = "WEBP"
}) => {
  const response = await api.post(
    "/images/compress",
    {
      stored_filename: storedFilename,
      original_filename: originalFilename,
      quality,
      output_format: outputFormat
    }
  );

  return response.data.result;
};

// Compress multiple uploaded images.
export const compressBatch = async (images) => {
  const response = await api.post(
    "/images/compress/batch",
    { images }
  );

  return response.data;
};

// Retrieve previous compression history.
export const getHistory = async (limit = 50) => {
  const response = await api.get(
    "/images/history",
    { params: { limit } }
  );

  return response.data;
};

// Retrieve actual analytics from the database.
export const getAnalytics = async () => {
  const response = await api.get("/images/analytics");
  return response.data;
};

// Get an image preview URL.
export const getPreviewUrl = (filename) => {
  return `/api/v1/images/preview/${encodeURIComponent(filename)}`;
};

// Download one compressed image.
export const downloadImage = (filename) => {
  const link = document.createElement("a");

  link.href = `/api/v1/images/download/${encodeURIComponent(filename)}`;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();
};

// Download selected compression history as ZIP.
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

  window.URL.revokeObjectURL(blobUrl);
};

// Check backend health.
export const checkBackend = async () => {
  const response = await axios.get("/health");
  return response.data;
};
