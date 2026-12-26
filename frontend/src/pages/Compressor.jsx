
import { useEffect, useMemo, useState } from "react";
import {
  Sparkles,
  Image as ImageIcon,
  Download,
  Archive,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Images,
  HardDrive,
  Eye,
  ChevronDown
} from "lucide-react";

import UploadZone from "../components/UploadZone";
import CompressionSettings from "../components/CompressionSettings";

import {
  uploadImage,
  compressImage,
  compressBatch,
  downloadImage,
  downloadZip,
  getPreviewUrl
} from "../services/api";

function formatBytes(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function visualQuality(ssim) {
  const score = Number(ssim);

  if (!Number.isFinite(score)) return "Not available";
  if (score >= 0.98) return "Very close to original";
  if (score >= 0.95) return "Very similar to original";
  if (score >= 0.90) return "Good visual similarity";
  if (score >= 0.85) return "Some visible differences";
  return "Noticeable visual differences";
}

function formatMetric(value, digits = 3) {
  const number = Number(value);
  return Number.isFinite(number) ? number.toFixed(digits) : "—";
}

function ResultCard({ item }) {
  const originalPreview = item.originalPreview;
  const compressedPreview = getPreviewUrl(item.compressed_filename);

  return (
    <div className="overflow-hidden rounded-2xl border border-[#E5E5E5] bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-[#E5E5E5] p-4">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-bold text-[#211F32]">
            {item.original_filename}
          </h3>
          <p className="mt-1 text-xs text-[#777777]">
            Your image is ready
          </p>
        </div>

        <CheckCircle2 className="shrink-0 text-green-600" size={20} />
      </div>

      <div className="grid grid-cols-2 gap-3 p-4">
        <div className="min-w-0">
          <p className="mb-2 text-xs font-semibold text-[#777777]">
            ORIGINAL IMAGE
          </p>

          <div className="flex h-36 items-center justify-center overflow-hidden rounded-xl bg-[#F5F5F5]">
            <img
              src={originalPreview}
              alt="Original image"
              className="h-full w-full object-contain"
            />
          </div>

          <p className="mt-2 text-sm font-bold text-[#211F32]">
            {formatBytes(item.original_size)}
          </p>
        </div>

        <div className="min-w-0">
          <p className="mb-2 text-xs font-semibold text-[#777777]">
            COMPRESSED IMAGE
          </p>

          <div className="flex h-36 items-center justify-center overflow-hidden rounded-xl bg-[#F5F5F5]">
            <img
              src={compressedPreview}
              alt="Compressed image"
              className="h-full w-full object-contain"
            />
          </div>

          <p className="mt-2 text-sm font-bold text-[#211F32]">
            {formatBytes(item.compressed_size)}
          </p>
        </div>
      </div>

      <div className="mx-4 mb-4 flex items-center gap-3 rounded-xl bg-[#F5F3FA] p-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#55467D]">
          <Eye size={20} />
        </div>

        <div className="min-w-0">
          <p className="text-xs text-[#777777]">
            Visual similarity
          </p>
          <p className="mt-1 text-sm font-bold text-[#302A4B]">
            {visualQuality(item.ssim)}
          </p>
        </div>
      </div>

      <details className="mx-4 mb-4 overflow-hidden rounded-xl border border-[#E5E5E5]">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 p-3 text-xs font-semibold text-[#55467D]">
          <span className="flex items-center gap-2">
            <ChevronDown size={16} />
            Technical details
          </span>
          <span className="text-[#777777]">Optional</span>
        </summary>

        <div className="grid grid-cols-2 gap-3 border-t border-[#E5E5E5] bg-[#FAFAFA] p-3">
          <TechnicalMetric
            label="SSIM"
            value={formatMetric(item.ssim, 4)}
            explanation="Measures structural similarity. Closer to 1 means more similar."
          />

          <TechnicalMetric
            label="PSNR"
            value={formatMetric(item.psnr, 2)}
            explanation="Measures image reconstruction quality. Higher is generally better."
          />

          <TechnicalMetric
            label="Quality setting"
            value={item.quality ?? "—"}
          />

          <TechnicalMetric
            label="Compression format"
            value={item.output_format || "—"}
          />
        </div>
      </details>

      <div className="border-t border-[#E5E5E5] p-4">
        <button
          onClick={() => downloadImage(item.compressed_filename)}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#302A4B] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#453C68]"
        >
          <Download size={17} />
          Download compressed image
        </button>
      </div>
    </div>
  );
}

function TechnicalMetric({ label, value, explanation }) {
  return (
    <div className="rounded-lg bg-white p-3">
      <p className="text-[11px] text-[#777777]">{label}</p>
      <p className="mt-1 text-sm font-bold text-[#302A4B]">
        {value}
      </p>
      {explanation && (
        <p className="mt-1 text-[10px] leading-4 text-[#777777]">
          {explanation}
        </p>
      )}
    </div>
  );
}

export default function Compressor() {
  const [files, setFiles] = useState([]);
  const [mode, setMode] = useState("ai");
  const [quality, setQuality] = useState(82);
  const [format, setFormat] = useState("WEBP");

  const [results, setResults] = useState([]);
  const [failures, setFailures] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [stage, setStage] = useState("");

  const totalOriginal = useMemo(
    () => results.reduce((sum, item) => sum + Number(item.original_size || 0), 0),
    [results]
  );

  const totalCompressed = useMemo(
    () => results.reduce((sum, item) => sum + Number(item.compressed_size || 0), 0),
    [results]
  );

  const totalSavedBytes = Math.max(0, totalOriginal - totalCompressed);

  const totalSavedPercent = totalOriginal > 0
    ? (totalSavedBytes / totalOriginal) * 100
    : 0;

  useEffect(() => {
    return () => {
      results.forEach(item => {
        if (item.originalPreview) {
          URL.revokeObjectURL(item.originalPreview);
        }
      });
    };
  }, [results]);

  const resetResults = () => {
    setResults([]);
    setFailures([]);
    setError("");
  };

  const handleCompress = async () => {
    if (!files.length || loading) return;

    setLoading(true);
    setError("");
    resetResults();

    const completed = [];
    const failed = [];

    try {
      if (files.length === 1) {
        setStage("Uploading image...");

        const file = files[0];
        const uploaded = await uploadImage(file);

        setStage("Compressing image...");

        const result = await compressImage({
          storedFilename: uploaded.stored_filename,
          originalFilename: uploaded.original_filename,
          mode,
          quality,
          outputFormat: format
        });

        completed.push({
          ...result,
          originalPreview: URL.createObjectURL(file)
        });

      } else {
        setStage("Uploading images...");

        const uploadedImages = [];

        for (const file of files) {
          try {
            const uploaded = await uploadImage(file);

            uploadedImages.push({
              stored_filename: uploaded.stored_filename,
              original_filename: uploaded.original_filename,
              mode,
              quality,
              output_format: format
            });
          } catch (uploadError) {
            failed.push({
              filename: file.name,
              error: uploadError.response?.data?.detail || uploadError.message
            });
          }
        }

        if (!uploadedImages.length) {
          throw new Error("None of the images could be uploaded.");
        }

        setStage("Compressing images...");

        const batch = await compressBatch(uploadedImages);

        for (const result of batch.results || []) {
          const matchingFile = files.find(
            file => file.name === result.original_filename
          );

          completed.push({
            ...result,
            originalPreview: matchingFile
              ? URL.createObjectURL(matchingFile)
              : ""
          });
        }

        failed.push(...(batch.failures || []));
      }

      setResults(completed);
      setFailures(failed);

      if (!completed.length) {
        setError("No images were successfully compressed.");
      }

    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.message ||
        "Compression failed. Please try again."
      );
    } finally {
      setLoading(false);
      setStage("");
    }
  };

  const handleDownloadZip = async () => {
    try {
      const ids = results
        .map(item => item.history_id)
        .filter(Boolean);

      if (!ids.length) {
        setError("No downloadable compression records found.");
        return;
      }

      await downloadZip(ids);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        "Unable to download ZIP file."
      );
    }
  };

  return (
    <div className="space-y-7">
      <section className="rounded-2xl bg-[#302A4B] p-6 text-white sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-[#E7B3D0]">
            <Sparkles size={25} />
          </div>

          <div>
            <p className="text-xs font-semibold tracking-widest text-[#D5CBE5]">
              PIXELMIND AI STUDIO
            </p>
            <h1 className="mt-1 text-2xl font-bold">
              Image Compressor
            </h1>
          </div>
        </div>

        <p className="mt-4 max-w-2xl text-sm leading-7 text-[#D5D0E0]">
          Optimize your images with AI-assisted quality selection or
          take complete control using custom compression settings.
        </p>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
        <section className="min-w-0 rounded-2xl border border-[#E5E5E5] bg-white p-5 sm:p-7">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEEAF8] text-[#55467D]">
              <ImageIcon size={21} />
            </div>

            <div>
              <h2 className="font-bold text-[#211F32]">
                Upload your images
              </h2>
              <p className="mt-1 text-xs text-[#777777]">
                JPEG, PNG and WebP · Maximum 10 MB per image
              </p>
            </div>
          </div>

          <UploadZone
            files={files}
            setFiles={setFiles}
            multiple={true}
          />

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#777777]">
              {files.length} image{files.length === 1 ? "" : "s"} selected
            </p>

            {files.length > 0 && (
              <button
                onClick={() => {
                  setFiles([]);
                  resetResults();
                }}
                className="text-xs font-semibold text-[#A44D7B] hover:underline"
              >
                Clear selection
              </button>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-[#E5E5E5] bg-white p-5 sm:p-7">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FCF1F6] text-[#C56B99]">
              <Sparkles size={21} />
            </div>

            <div>
              <h2 className="font-bold text-[#211F32]">
                Compression settings
              </h2>
              <p className="mt-1 text-xs text-[#777777]">
                Configure your optimization
              </p>
            </div>
          </div>

          <CompressionSettings
            mode={mode}
            setMode={setMode}
            quality={quality}
            setQuality={setQuality}
            format={format}
            setFormat={setFormat}
          />

          <div className="mt-6 rounded-xl bg-[#F5F3FA] p-4">
            <p className="text-xs font-bold text-[#55467D]">
              {mode === "ai" ? "AI MODE" : "CUSTOM MODE"}
            </p>

            <p className="mt-2 text-xs leading-6 text-[#777777]">
              {mode === "ai"
                ? "The system evaluates compression candidates and selects a suitable result using its image-quality target."
                : `The encoder will use your selected quality value: ${quality}. Quality evaluation will not change that value.`}
            </p>
          </div>

          <button
            onClick={handleCompress}
            disabled={!files.length || loading}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#302A4B] px-5 py-4 text-sm font-bold text-white transition hover:bg-[#453C68] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <LoaderCircle className="animate-spin" size={18} />
                {stage || "Processing..."}
              </>
            ) : (
              <>
                <Sparkles size={18} />
                Compress {files.length || ""} Image{files.length === 1 ? "" : "s"}
              </>
            )}
          </button>
        </section>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {failures.length > 0 && (
        <section className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <h3 className="text-sm font-bold text-amber-800">
            Some images could not be processed
          </h3>

          {failures.map((item, index) => (
            <p key={`${item.filename}-${index}`} className="mt-2 text-xs text-amber-800">
              {item.filename}: {item.error}
            </p>
          ))}
        </section>
      )}

      {results.length > 0 && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold tracking-widest text-[#A44D7B]">
                COMPRESSION COMPLETE
              </p>
              <h2 className="mt-1 text-xl font-bold text-[#211F32]">
                Your optimized images
              </h2>
            </div>

            {results.length > 1 && (
              <button
                onClick={handleDownloadZip}
                className="flex items-center gap-2 rounded-xl bg-[#302A4B] px-4 py-3 text-sm font-semibold text-white hover:bg-[#453C68]"
              >
                <Archive size={17} />
                Download all ZIP
              </button>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <SummaryCard
              label="Images compressed"
              value={results.length}
              icon={<Images size={19} />}
            />

            <SummaryCard
              label="Total storage saved"
              value={formatBytes(totalSavedBytes)}
              secondary={`${totalSavedPercent.toFixed(1)}% smaller overall`}
              icon={<HardDrive size={19} />}
            />
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            {results.map((item, index) => (
              <ResultCard
                key={item.history_id || item.compressed_filename || index}
                item={item}
              />
            ))}
          </div>

          <button
            onClick={() => {
              setFiles([]);
              resetResults();
            }}
            className="flex items-center gap-2 rounded-xl border border-[#E5E5E5] bg-white px-5 py-3 text-sm font-semibold text-[#302A4B] hover:bg-[#F5F5F5]"
          >
            <RefreshCw size={16} />
            Start a new compression
          </button>
        </section>
      )}
    </div>
  );
}

function SummaryCard({ label, value, secondary, icon }) {
  return (
    <div className="rounded-2xl border border-[#E5E5E5] bg-white p-5">
      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-[#EEEAF8] text-[#55467D]">
        {icon}
      </div>

      <p className="text-xs text-[#777777]">{label}</p>
      <p className="mt-1 text-xl font-extrabold text-[#302A4B]">
        {value}
      </p>

      {secondary && (
        <p className="mt-1 text-xs text-[#777777]">{secondary}</p>
      )}
    </div>
  );
}
