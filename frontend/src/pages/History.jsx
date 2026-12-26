
import { useCallback, useEffect, useState } from "react";
import {
  RefreshCw,
  History as HistoryIcon,
  Image,
  Download,
  AlertCircle
} from "lucide-react";
import { getHistory, downloadImage } from "../services/api";

function formatBytes(bytes = 0) {
  const size = Number(bytes) || 0;
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

export default function History() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getHistory();
      const history = Array.isArray(data)
        ? data
        : data?.history || data?.records || [];

      setRecords(history);
    } catch (err) {
      console.error("History loading error:", err);
      setError(
        err.response?.data?.detail ||
        err.message ||
        "Unable to load compression history."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  return (
    <div className="space-y-6">

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#211F32]">
            Compression History
          </h1>
          <p className="mt-1 text-sm text-[#777]">
            Review your previously compressed images.
          </p>
        </div>

        <button
          onClick={loadHistory}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl bg-[#302A4B] px-4 py-2.5 text-sm text-white hover:bg-[#40385F] disabled:opacity-60"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-[#E5E5E5] bg-white">

        <div className="flex items-center justify-between border-b border-[#E5E5E5] p-5">
          <div className="flex items-center gap-2 font-semibold text-[#302A4B]">
            <HistoryIcon size={19} />
            Recent activity
          </div>

          <span className="text-sm text-[#777]">
            {records.length} records
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-sm text-[#777]">
            Loading compression history...
          </div>
        ) : records.length === 0 ? (
          <div className="p-12 text-center">
            <Image className="mx-auto mb-3 text-[#A99AE0]" size={36} />
            <p className="font-semibold text-[#302A4B]">
              No compression history yet
            </p>
            <p className="mt-1 text-sm text-[#777]">
              Compress an image to see its record here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-[#F5F5F5] text-[#777]">
                <tr>
                  <th className="p-4 font-medium">Image</th>
                  <th className="p-4 font-medium">Original size</th>
                  <th className="p-4 font-medium">Compressed size</th>
                  <th className="p-4 font-medium">Space saved</th>
                  <th className="p-4 font-medium">SSIM</th>
                  <th className="p-4 font-medium">Date</th>
                  <th className="p-4 font-medium">Download</th>
                </tr>
              </thead>

              <tbody>
                {records.map((item, index) => {
                  const original = Number(item.original_size) || 0;
                  const compressed = Number(item.compressed_size) || 0;

                  const saved = Number.isFinite(Number(item.size_reduction))
                    ? Number(item.size_reduction)
                    : original > 0
                      ? ((original - compressed) / original) * 100
                      : 0;

                  return (
                    <tr
                      key={item.id ?? index}
                      className="border-t border-[#E5E5E5] hover:bg-[#FAF9FC]"
                    >
                      <td className="p-4 font-medium text-[#302A4B]">
                        {item.original_filename || "Image"}
                      </td>

                      <td className="p-4">{formatBytes(original)}</td>

                      <td className="p-4">{formatBytes(compressed)}</td>

                      <td className="p-4 font-semibold text-green-700">
                        {saved.toFixed(1)}%
                      </td>

                      <td className="p-4">
                        {item.ssim != null
                          ? Number(item.ssim).toFixed(3)
                          : "—"}
                      </td>

                      <td className="p-4 text-[#777]">
                        {item.created_at
                          ? new Date(item.created_at).toLocaleString()
                          : "—"}
                      </td>

                      <td className="p-4">
                        {item.compressed_filename ? (
                          <button
                            onClick={() =>
                              downloadImage(item.compressed_filename)
                            }
                            title="Download compressed image"
                            className="rounded-lg p-2 text-[#302A4B] hover:bg-[#F0F0F0]"
                          >
                            <Download size={17} />
                          </button>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
