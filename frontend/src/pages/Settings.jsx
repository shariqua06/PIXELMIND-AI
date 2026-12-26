
import { useEffect, useState } from "react";
import { Settings as SettingsIcon, RotateCcw, Check } from "lucide-react";

const DEFAULT_SETTINGS = {
  mode: "ai",
  quality: 80,
  format: "WEBP"
};

export default function Settings() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("pixelmind_settings");
      if (stored) {
        setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(stored) });
      }
    } catch {
      localStorage.removeItem("pixelmind_settings");
    }
  }, []);

  const updateSetting = (key, value) => {
    const updated = { ...settings, [key]: value };
    setSettings(updated);
    localStorage.setItem("pixelmind_settings", JSON.stringify(updated));
    setSaved(true);
  };

  const resetSettings = () => {
    setSettings(DEFAULT_SETTINGS);
    localStorage.setItem("pixelmind_settings", JSON.stringify(DEFAULT_SETTINGS));
    setSaved(true);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="rounded-2xl border border-[#E5E5E5] bg-white p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEEAF8] text-[#55467D]">
            <SettingsIcon size={22} />
          </div>
          <div>
            <h2 className="font-bold text-[#211F32]">Compression preferences</h2>
            <p className="mt-1 text-sm text-[#777777]">
              Choose your preferred default compression options.
            </p>
          </div>
        </div>

        <div className="mt-7 space-y-7">
          <div>
            <label className="mb-3 block text-sm font-semibold text-[#211F32]">
              Default compression mode
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                onClick={() => updateSetting("mode", "ai")}
                className={`rounded-xl border p-4 text-left transition ${
                  settings.mode === "ai"
                    ? "border-[#A99AE0] bg-[#F5F2FC]"
                    : "border-[#E5E5E5] bg-white"
                }`}
              >
                <p className="font-bold text-[#302A4B]">AI Mode</p>
                <p className="mt-1 text-xs leading-5 text-[#777777]">
                  Use the model's recommended quality setting.
                </p>
              </button>

              <button
                onClick={() => updateSetting("mode", "manual")}
                className={`rounded-xl border p-4 text-left transition ${
                  settings.mode === "manual"
                    ? "border-[#A99AE0] bg-[#F5F2FC]"
                    : "border-[#E5E5E5] bg-white"
                }`}
              >
                <p className="font-bold text-[#302A4B]">Manual Mode</p>
                <p className="mt-1 text-xs leading-5 text-[#777777]">
                  Choose the compression quality yourself.
                </p>
              </button>
            </div>
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between">
              <label className="text-sm font-semibold text-[#211F32]">
                Default quality
              </label>
              <span className="rounded-lg bg-[#EEEAF8] px-3 py-1 text-sm font-bold text-[#55467D]">
                {settings.quality}%
              </span>
            </div>
            <input
              type="range"
              min="40"
              max="95"
              step="5"
              value={settings.quality}
              onChange={(e) => updateSetting("quality", Number(e.target.value))}
              className="w-full accent-[#8B70C5]"
            />
            <div className="mt-2 flex justify-between text-xs text-[#777777]">
              <span>Smaller file</span>
              <span>Higher quality</span>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-[#211F32]">
              Default output format
            </label>
            <select
              value={settings.format}
              onChange={(e) => updateSetting("format", e.target.value)}
              className="w-full rounded-xl border border-[#E5E5E5] bg-white px-4 py-3 text-sm text-[#211F32] outline-none focus:border-[#A99AE0]"
            >
              <option value="WEBP">WebP</option>
              <option value="JPEG">JPEG</option>
              <option value="PNG">PNG</option>
            </select>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-2xl border border-[#E5E5E5] bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-bold text-[#211F32]">Reset preferences</h3>
          <p className="mt-1 text-sm text-[#777777]">
            Restore the original PIXELMIND AI settings.
          </p>
        </div>
        <button
          onClick={resetSettings}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E5E5E5] px-4 py-3 text-sm font-semibold text-[#55467D] transition hover:bg-[#F5F2FC]"
        >
          <RotateCcw size={16} />
          Reset to default
        </button>
      </section>

      {saved && (
        <p className="flex items-center gap-2 text-sm font-medium text-green-700">
          <Check size={16} /> Preferences saved in this browser.
        </p>
      )}

      <p className="text-xs leading-5 text-[#888888]">
        Your preferences are stored locally in this browser. We will connect
        these defaults to the Compressor controls in the next integration step.
      </p>
    </div>
  );
}
