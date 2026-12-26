
import {
  LayoutDashboard,
  ImagePlus,
  Images,
  ChartNoAxesCombined,
  Settings,
  CircleHelp,
  Sparkles,
  Aperture,
  X
} from "lucide-react";

const navigation = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "compressor", label: "Image Compressor", icon: ImagePlus },
  { id: "history", label: "Compression History", icon: Images },
  { id: "analytics", label: "Analytics", icon: ChartNoAxesCombined }
];

export default function Sidebar({
  activePage,
  setActivePage,
  open = false,
  setOpen = () => {}
}) {
  const navigate = (page) => {
    setActivePage(page);
    setOpen(false);
  };

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex w-[280px] flex-col
      border-r border-white/10 bg-[#302A4B] text-white
      transition-transform duration-300 lg:sticky lg:top-0
      lg:h-screen lg:translate-x-0
      ${open ? "translate-x-0" : "-translate-x-full"}`}
    >
      <div className="flex h-[88px] shrink-0 items-center justify-between border-b border-white/10 px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#D77BAA]">
            <Aperture size={25} />
          </div>

          <div>
            <h1 className="text-[19px] font-extrabold tracking-tight">
              PIXELMIND
            </h1>
            <p className="mt-0.5 text-[10px] font-semibold tracking-[3px] text-[#C8BEDD]">
              AI STUDIO
            </p>
          </div>
        </div>

        <button
          onClick={() => setOpen(false)}
          className="rounded-lg p-2 text-white/70 hover:bg-white/10 lg:hidden"
          aria-label="Close sidebar"
        >
          <X size={20} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-8">
        <p className="mb-5 px-3 text-[11px] font-bold tracking-[2px] text-[#B9AECF]">
          WORKSPACE
        </p>

        <nav className="flex flex-col gap-2">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;

            return (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={`flex min-h-[50px] w-full items-center gap-3
                  rounded-xl px-4 text-left transition-all duration-200
                  ${active
                    ? "bg-[#D77BAA] font-semibold text-white shadow-lg shadow-black/10"
                    : "text-[#D5D0E0] hover:bg-white/10 hover:text-white"
                  }`}
              >
                <Icon className="h-[20px] w-[20px] shrink-0" />
                <span className="whitespace-nowrap text-[14px]">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="mt-12 rounded-2xl border border-white/10 bg-white/[0.06] p-4">
          <div className="mb-3 flex items-center gap-2 text-[#E5B4D0]">
            <Sparkles size={17} />
            <span className="text-xs font-bold">AI Powered Studio</span>
          </div>

          <p className="text-[13px] leading-6 text-[#D5D0E0]">
            Smarter image compression with intelligent quality analysis.
          </p>
        </div>
      </div>

      <div className="shrink-0 border-t border-white/10 px-4 py-5">
        <button
          onClick={() => navigate("settings")}
          className="flex min-h-[46px] w-full items-center gap-3 rounded-xl px-3 text-left text-sm text-[#D5D0E0] hover:bg-white/10"
        >
          <Settings size={19} />
          <span>Settings</span>
        </button>

        <button
          onClick={() => navigate("help")}
          className="mt-1 flex min-h-[46px] w-full items-center gap-3 rounded-xl px-3 text-left text-sm text-[#D5D0E0] hover:bg-white/10"
        >
          <CircleHelp size={19} />
          <span>Help & Support</span>
        </button>

        <p className="mt-5 px-3 text-[10px] text-[#AFA5C5]">
          PIXELMIND AI · Version 1.0
        </p>
      </div>
    </aside>
  );
}
