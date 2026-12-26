
import { useRef, useState } from "react";
import { UploadCloud, Image, X, CheckCircle2 } from "lucide-react";

const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE = 10 * 1024 * 1024;

export default function UploadZone({ files, setFiles, multiple = false }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  function addFiles(selected) {
    setError("");

    const incoming = Array.from(selected || []);

    if (!incoming.length) return;

    const valid = incoming.filter(file =>
      ACCEPTED.includes(file.type) && file.size <= MAX_SIZE
    );

    if (valid.length !== incoming.length) {
      setError("Use JPG, PNG or WebP images up to 10 MB each.");
    }

    const combined = multiple
      ? [...files, ...valid]
      : valid.slice(0, 1);

    const unique = combined.filter(
      (file, index, array) =>
        array.findIndex(
          other =>
            other.name === file.name &&
            other.size === file.size &&
            other.lastModified === file.lastModified
        ) === index
    );

    setFiles(unique.slice(0, 20));
  }

  function removeFile(index) {
    setFiles(files.filter((_, i) => i !== index));
  }

  return (
    <div className="space-y-4">
      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp"
        multiple={multiple}
        hidden
        onChange={event => {
          addFiles(event.target.files);
          event.target.value = "";
        }}
      />

      <div
        onDragOver={event => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={event => {
          event.preventDefault();
          setDragging(false);
          addFiles(event.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={`cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition-all sm:p-12 ${
          dragging
            ? "border-[#A99AE0] bg-[#F0ECFA]"
            : "border-[#D9D3E5] bg-[#FAF9FC] hover:border-[#A99AE0] hover:bg-[#F5F2FA]"
        }`}
      >
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EAE5F6] text-[#302A4B]">
          <UploadCloud size={30} />
        </div>

        <h3 className="text-lg font-bold text-[#211F32]">
          Drop your images here
        </h3>

        <p className="mt-2 text-sm text-[#777777]">
          or browse files from your computer
        </p>

        <span className="mt-5 inline-flex rounded-xl bg-[#302A4B] px-5 py-3 text-sm font-semibold text-white">
          Choose {multiple ? "Images" : "Image"}
        </span>

        <p className="mt-4 text-xs text-[#888888]">
          JPG · PNG · WebP · Maximum 10 MB per image
        </p>
      </div>

      {error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}

      {files.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-[#211F32]">
              Selected images ({files.length})
            </h4>
            <button
              onClick={() => setFiles([])}
              className="text-xs font-semibold text-[#D77BAA] hover:underline"
            >
              Clear all
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {files.map((file, index) => (
              <div
                key={`${file.name}-${file.lastModified}`}
                className="flex items-center gap-3 rounded-xl border border-[#E5E5E5] bg-white p-3"
              >
                <img
                  src={URL.createObjectURL(file)}
                  alt={file.name}
                  className="h-14 w-14 rounded-lg object-cover"
                />

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#211F32]">
                    {file.name}
                  </p>
                  <p className="mt-1 text-xs text-[#777777]">
                    {(file.size / 1024).toFixed(1)} KB
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-[11px] text-green-600">
                    <CheckCircle2 size={12} /> Ready to upload
                  </p>
                </div>

                <button
                  onClick={() => removeFile(index)}
                  className="rounded-lg p-2 text-[#999999] hover:bg-red-50 hover:text-red-500"
                  aria-label="Remove image"
                >
                  <X size={17} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
