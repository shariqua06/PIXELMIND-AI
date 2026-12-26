
import { useMemo, useState } from "react";
import { Search, ChevronDown, CircleHelp, MessageCircle, BookOpen } from "lucide-react";

const faqs = [
  {
    category: "Getting started",
    question: "What is PIXELMIND AI?",
    answer: "PIXELMIND AI is an intelligent image compression application. It reduces image file sizes while aiming to preserve visual quality. It provides AI-assisted quality recommendations and manual compression controls."
  },
  {
    category: "Getting started",
    question: "How do I compress an image?",
    answer: "Open Image Compressor from the sidebar. Upload one or more supported images, select AI Mode or Manual Mode, choose the required output format and click the Compress button. Your results will appear with previews and download options."
  },
  {
    category: "Compression",
    question: "What is AI Mode?",
    answer: "AI Mode uses the trained CNN model to recommend a compression quality based on the image. The model is experimental and its recommendation is not a guarantee of the best result for every image."
  },
  {
    category: "Compression",
    question: "What is Manual Mode?",
    answer: "Manual Mode allows you to choose the compression quality yourself. A lower quality setting generally creates a smaller file, while a higher setting generally preserves more visual detail."
  },
  {
    category: "Compression",
    question: "Which image formats are supported?",
    answer: "PIXELMIND AI supports JPG, JPEG, PNG and WebP image uploads. The available output formats are WebP, JPEG and PNG."
  },
  {
    category: "Compression",
    question: "What does the quality percentage mean?",
    answer: "The quality percentage controls the balance between image size and visual quality. Higher values generally preserve more detail and produce larger files. The actual result also depends on the image and output format."
  },
  {
    category: "Compression",
    question: "Can I compress multiple images?",
    answer: "Yes. You can select multiple images in the upload area and process them together. The results can be downloaded individually or together as a ZIP file when batch download is available."
  },
  {
    category: "Results",
    question: "What is SSIM?",
    answer: "SSIM stands for Structural Similarity Index. It estimates how similar the compressed image looks compared with the original. A value closer to 1 generally indicates greater similarity."
  },
  {
    category: "Results",
    question: "What is PSNR?",
    answer: "PSNR stands for Peak Signal-to-Noise Ratio. It measures reconstruction quality by comparing the original and compressed image. A higher value generally indicates less difference."
  },
  {
    category: "Results",
    question: "Where can I find my previous compression results?",
    answer: "Open Compression History in the sidebar. It displays saved compression records, including filenames, file sizes, savings and available quality measurements."
  },
  {
    category: "Results",
    question: "How can I download a compressed image?",
    answer: "Use the Download option shown with the compression result. You can also download a previously compressed image from Compression History if its stored file is still available."
  },
  {
    category: "Troubleshooting",
    question: "Why is my image upload failing?",
    answer: "Check that the file is JPG, JPEG, PNG or WebP and is within the 10 MB upload limit. Also make sure the backend server is running and try uploading the image again."
  },
  {
    category: "Troubleshooting",
    question: "Why is compression not working?",
    answer: "Check that both the frontend and backend servers are running. Refresh the page and retry. If the error continues, check the backend terminal for the detailed error message."
  },
  {
    category: "Troubleshooting",
    question: "Why is an old history preview or download unavailable?",
    answer: "History details are stored in the database, while the actual compressed image is stored as a separate file. If that file is missing or has been deleted, its history record may remain but its preview or download will not work."
  }
];

export default function Help() {
  const [search, setSearch] = useState("");
  const [openQuestion, setOpenQuestion] = useState(null);

  const filteredFaqs = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return faqs;
    return faqs.filter(item =>
      `${item.category} ${item.question} ${item.answer}`
        .toLowerCase()
        .includes(term)
    );
  }, [search]);

  const categories = [...new Set(filteredFaqs.map(item => item.category))];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="rounded-3xl bg-[#302A4B] p-7 text-white sm:p-9">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-[#E6B5D0]">
          <CircleHelp size={25} />
        </div>
        <h2 className="text-2xl font-bold">How can we help?</h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-[#D5D0E0]">
          Find answers to common questions about image compression,
          settings, results and troubleshooting.
        </p>

        <div className="mt-6 flex items-center gap-3 rounded-xl bg-white px-4 py-3 text-[#777777]">
          <Search size={19} />
          <input
            value={search}
            onChange={e => {
              setSearch(e.target.value);
              setOpenQuestion(null);
            }}
            placeholder="Search questions..."
            className="w-full bg-transparent text-sm text-[#211F32] outline-none placeholder:text-[#999999]"
          />
        </div>
      </section>

      <section className="rounded-2xl border border-[#E5E5E5] bg-white p-5 sm:p-7">
        <div className="mb-6 flex items-center gap-3">
          <BookOpen className="text-[#8B70C5]" size={21} />
          <div>
            <h3 className="font-bold text-[#211F32]">Frequently asked questions</h3>
            <p className="mt-1 text-xs text-[#777777]">
              Select a question to view its answer.
            </p>
          </div>
        </div>

        {filteredFaqs.length === 0 ? (
          <div className="rounded-xl bg-[#F5F5F5] p-6 text-center">
            <p className="font-semibold text-[#211F32]">No matching questions</p>
            <p className="mt-1 text-sm text-[#777777]">
              Try another search term.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {categories.map(category => (
              <div key={category}>
                <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#A44D7B]">
                  {category}
                </p>
                <div className="divide-y divide-[#EEEEEE]">
                  {filteredFaqs
                    .filter(item => item.category === category)
                    .map(item => {
                      const isOpen = openQuestion === item.question;
                      return (
                        <div key={item.question}>
                          <button
                            onClick={() => setOpenQuestion(isOpen ? null : item.question)}
                            className="flex w-full items-center justify-between gap-4 py-4 text-left"
                          >
                            <span className="text-sm font-semibold text-[#302A4B]">
                              {item.question}
                            </span>
                            <ChevronDown
                              size={18}
                              className={`shrink-0 text-[#8B70C5] transition-transform ${
                                isOpen ? "rotate-180" : ""
                              }`}
                            />
                          </button>
                          {isOpen && (
                            <p className="pb-4 pr-7 text-sm leading-7 text-[#666666]">
                              {item.answer}
                            </p>
                          )}
                        </div>
                      );
                    })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-[#E5E5E5] bg-white p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FCF1F6] text-[#D77BAA]">
            <MessageCircle size={20} />
          </div>
          <div>
            <h3 className="font-bold text-[#211F32]">Still need help?</h3>
            <p className="mt-2 text-sm leading-6 text-[#777777]">
              If you encounter an issue, note the error message and check
              the backend terminal. This project currently provides built-in
              help articles and does not have a live chat or external support desk.
            </p>
          </div>
        </div>
      </section>

      <p className="text-center text-xs text-[#999999]">
        PIXELMIND AI · Help Centre · Version 1.0.0
      </p>
    </div>
  );
}
