
import { useCallback, useEffect, useState } from "react";
import {
  RefreshCw,
  Image,
  HardDrive,
  TrendingDown,
  Activity,
  AlertCircle
} from "lucide-react";
import { getAnalytics } from "../services/api";

function formatBytes(bytes = 0) {
  const size = Number(bytes) || 0;

  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;

  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

function StatCard({ title, value, subtitle, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-[#E5E5E5] bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-[#777]">{title}</p>

        <div className="rounded-xl bg-[#F0ECFA] p-2.5 text-[#302A4B]">
          <Icon size={20} />
        </div>
      </div>

      <p className="mt-4 text-2xl font-bold text-[#211F32]">
        {value}
      </p>

      <p className="mt-1 text-xs text-[#777]">
        {subtitle}
      </p>
    </div>
  );
}

export default function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await getAnalytics();
      setData(result?.analytics || result || {});
    } catch (err) {
      console.error("Analytics loading error:", err);

      setError(
        err.response?.data?.detail ||
        err.message ||
        "Unable to load analytics."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const total = Number(
    data?.total_compressions ??
    data?.total_images ??
    data?.total ??
    0
  );

  const original = Number(
    data?.total_original_size ??
    data?.original_size ??
    0
  );

  const compressed = Number(
    data?.total_compressed_size ??
    data?.compressed_size ??
    0
  );

  const saved = Math.max(0, original - compressed);

  const percentage = original > 0
    ? (saved / original) * 100
    : 0;

  const average = Number(
    data?.average_compression_ratio ??
    data?.avg_compression_ratio ??
    0
  );

  if (loading) {
    return (
      <div className="rounded-2xl bg-white p-12 text-center text-sm text-[#777]">
        Loading analytics...
      </div>
    );
  }

  return (
    <div className="space-y-6">

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#211F32]">
            Compression Analytics
          </h1>

          <p className="mt-1 text-sm text-[#777]">
            Insights from your image compression activity.
          </p>
        </div>

        <button
          onClick={loadAnalytics}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl bg-[#302A4B] px-4 py-2.5 text-sm text-white hover:bg-[#40385F]"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <StatCard
          title="Total compressions"
          value={total}
          subtitle="Images processed"
          icon={Image}
        />

        <StatCard
          title="Original storage"
          value={formatBytes(original)}
          subtitle="Before compression"
          icon={HardDrive}
        />

        <StatCard
          title="Storage saved"
          value={formatBytes(saved)}
          subtitle={`${percentage.toFixed(1)}% reduction`}
          icon={TrendingDown}
        />

        <StatCard
          title="Average ratio"
          value={average > 0 ? `${average.toFixed(2)}×` : "—"}
          subtitle="Compression ratio"
          icon={Activity}
        />

      </div>

      {!error && total === 0 && (
        <div className="rounded-2xl border border-[#E5E5E5] bg-white p-10 text-center">
          <Activity className="mx-auto mb-3 text-[#A99AE0]" size={36} />

          <h2 className="font-semibold text-[#302A4B]">
            No analytics available yet
          </h2>

          <p className="mt-1 text-sm text-[#777]">
            Compress images to generate analytics.
          </p>
        </div>
      )}

      {!error && total > 0 && (
        <div className="rounded-2xl border border-[#E5E5E5] bg-white p-6">
          <h2 className="font-semibold text-[#302A4B]">
            Compression overview
          </h2>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <p className="text-sm text-[#777]">
                Compressed storage
              </p>

              <p className="mt-1 text-xl font-bold text-[#211F32]">
                {formatBytes(compressed)}
              </p>
            </div>

            <div>
              <p className="text-sm text-[#777]">
                Storage reduction
              </p>

              <p className="mt-1 text-xl font-bold text-green-700">
                {percentage.toFixed(2)}%
              </p>
            </div>
          </div>

          <div className="mt-5 h-3 overflow-hidden rounded-full bg-[#F0F0F0]">
            <div
              className="h-full rounded-full bg-[#A99AE0]"
              style={{
                width: `${Math.min(100, percentage)}%`
              }}
            />
          </div>
        </div>
      )}

    </div>
  );
}
