
import { Sparkles, SlidersHorizontal, Info } from "lucide-react";

export default function CompressionSettings({
  mode,
  setMode,
  quality,
  setQuality,
  format,
  setFormat
}) {
  const modes = [
    {
      id: "ai",
      title: "Default AI Mode",
      description:
        "AI-assisted quality selection with image-quality evaluation.",
      badge: "RECOMMENDED",
      icon: Sparkles,
      active:
        "border-[#A99AE0] bg-[#F4F0FB] ring-1 ring-[#A99AE0]",
      inactive: "border-[#E5E5E5] hover:border-[#C8BCE4]",
      iconColor: "text-[#8875BB]",
      badgeStyle: "bg-[#E9E2F7] text-[#55467D]"
    },
    {
      id: "custom",
      title: "Custom Mode",
      description:
        "Choose your preferred compression quality and output format.",
      badge: "MANUAL CONTROL",
      icon: SlidersHorizontal,
      active:
        "border-[#D77BAA] bg-[#FCF1F6] ring-1 ring-[#D77BAA]",
      inactive: "border-[#E5E5E5] hover:border-[#E6B2CC]",
      iconColor: "text-[#C56B99]",
      badgeStyle: "bg-[#F8E5EF] text-[#A44D7B]"
    }
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {modes.map(item => {
          const Icon = item.icon;
          const selected = mode === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setMode(item.id)}
              aria-pressed={selected}
              className={`flex min-h-[190px] flex-col rounded-xl border p-4 text-left transition-all duration-200 ${
                selected ? item.active : item.inactive
              }`}
            >
              <div className="mb-4 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white">
                <Icon size={21} className={item.iconColor} />
              </div>

              <div className="min-w-0">
                <p className="text-sm font-bold text-[#211F32]">
                  {item.title}
                </p>

                <p className="mt-2 min-h-[40px] text-xs leading-5 text-[#777777]">
                  {item.description}
                </p>
              </div>

              <span
                className={`mt-auto inline-flex w-fit rounded-full px-3 py-1.5 text-[10px] font-bold tracking-wide ${item.badgeStyle}`}
              >
                {item.badge}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="output-format"
            className="mb-2 block text-sm font-semibold text-[#211F32]"
          >
            Output format
          </label>

          <select
            id="output-format"
            value={format}
            onChange={event => setFormat(event.target.value)}
            className="w-full rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] px-4 py-3 text-sm text-[#211F32] outline-none transition focus:border-[#A99AE0]"
          >
            <option value="WEBP">WebP — smaller file size</option>
            <option value="JPEG">JPEG — broad compatibility</option>
          </select>
        </div>

        <div>
          <div className="mb-2 flex min-h-5 items-center justify-between gap-2">
            <label
              htmlFor="quality-range"
              className="text-sm font-semibold text-[#211F32]"
            >
              Quality preference
            </label>

            <span className="rounded-lg bg-[#EEEAF8] px-3 py-1 text-sm font-bold text-[#55467D]">
              {quality}%
            </span>
          </div>

          <input
            id="quality-range"
            type="range"
            min="40"
            max="95"
            step="5"
            value={quality}
            onChange={event => setQuality(Number(event.target.value))}
            disabled={mode === "ai"}
            className="w-full accent-[#A99AE0] disabled:cursor-not-allowed disabled:opacity-40"
          />

          <div className="mt-1 flex justify-between text-[10px] text-[#888888]">
            <span>Smaller file</span>
            <span>Higher quality</span>
          </div>

          {mode === "ai" && (
            <p className="mt-2 text-[11px] text-[#888888]">
              Quality is selected automatically in AI mode.
            </p>
          )}
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-xl bg-[#F5F3FA] p-3">
        <Info
          size={16}
          className="mt-0.5 shrink-0 text-[#8875BB]"
        />

        <p className="text-xs leading-5 text-[#777777]">
          {mode === "ai"
            ? "AI mode evaluates compression settings against an image-quality target. Its CNN recommendation is experimental."
            : "Custom mode applies your selected quality preference through the image encoder. The final file size depends on the image and format."}
        </p>
      </div>
    </div>
  );
}
