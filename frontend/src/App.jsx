
import { useState } from "react";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import Compressor from "./pages/Compressor";
import History from "./pages/History";
import Analytics from "./pages/Analytics";
import Settings from "./pages/Settings";
import Help from "./pages/Help";

import {
  LayoutDashboard,
  ImagePlus,
  Images,
  ChartNoAxesCombined
} from "lucide-react";

const pageDetails = {
  dashboard: {
    title: "Dashboard",
    subtitle: "Your intelligent image compression workspace."
  },
  compressor: {
    title: "Image Compressor",
    subtitle: "Upload, customize and optimize your images."
  },
  history: {
    title: "Compression History",
    subtitle: "Review your previous compression activity."
  },
  analytics: {
    title: "Analytics",
    subtitle: "Understand your compression performance."
  },
  settings: {
    title: "Settings",
    subtitle: "Manage your workspace preferences."
  },
  help: {
    title: "Help & Support",
    subtitle: "Get assistance with PIXELMIND AI."
  }
};

function Dashboard({ setActivePage }) {
  const shortcuts = [
    {
      title: "Compress Images",
      description: "Upload and optimize your images.",
      icon: ImagePlus,
      page: "compressor"
    },
    {
      title: "View History",
      description: "Explore your previous compressions.",
      icon: Images,
      page: "history"
    },
    {
      title: "Analytics",
      description: "Review your compression statistics.",
      icon: ChartNoAxesCombined,
      page: "analytics"
    }
  ];

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl bg-[#302A4B] p-7 text-white sm:p-10">
        <div className="relative z-10 max-w-2xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-2 text-xs text-[#E6B5D0]">
            <span>✦</span> Intelligent Image Compression
          </div>

          <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">
            Compress smarter.
            <br />
            Preserve what matters.
          </h1>

          <p className="mt-4 max-w-lg text-sm leading-7 text-[#D5D0E0]">
            Optimize your images with AI-assisted quality recommendations
            and intelligent compression evaluation.
          </p>

          <button
            onClick={() => setActivePage("compressor")}
            className="mt-7 rounded-xl bg-[#D77BAA] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#C96899]"
          >
            Start Compressing →
          </button>
        </div>

        <div className="pointer-events-none absolute -right-10 -top-20 h-72 w-72 rounded-full border-[35px] border-white/[0.05]" />
        <div className="pointer-events-none absolute -bottom-32 right-24 h-72 w-72 rounded-full border-[45px] border-[#A99AE0]/10" />
      </section>

      <section>
        <div className="mb-5">
          <h2 className="text-lg font-bold text-[#211F32]">
            Your workspace
          </h2>
          <p className="mt-1 text-sm text-[#777777]">
            Choose what you want to do next.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {shortcuts.map(item => {
            const Icon = item.icon;

            return (
              <button
                key={item.page}
                onClick={() => setActivePage(item.page)}
                className="rounded-2xl border border-[#E5E5E5] bg-white p-6 text-left transition hover:-translate-y-1 hover:border-[#A99AE0] hover:shadow-lg"
              >
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEEAF8] text-[#55467D]">
                  <Icon size={23} />
                </div>

                <h3 className="font-bold text-[#211F32]">
                  {item.title}
                </h3>

                <p className="mt-2 text-sm leading-6 text-[#777777]">
                  {item.description}
                </p>

                <p className="mt-5 text-xs font-bold text-[#A44D7B]">
                  Open workspace →
                </p>
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-[#E5E5E5] bg-white p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FCF1F6] text-[#D77BAA]">
            <LayoutDashboard size={20} />
          </div>
          <div>
            <h3 className="font-bold text-[#211F32]">
              Welcome to PIXELMIND AI
            </h3>
            <p className="mt-1 text-xs text-[#777777]">
              Your image optimization studio is ready to explore.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function App() {
  const [activePage, setActivePage] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const current = pageDetails[activePage] || {
    title: "PIXELMIND AI",
    subtitle: "Your image optimization workspace."
  };

  const navigate = (page) => {
    setActivePage(page);
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F0F0F0] lg:flex">
      {sidebarOpen && (
        <button
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
        />
      )}

      <Sidebar
        activePage={activePage}
        setActivePage={navigate}
        open={sidebarOpen}
        setOpen={setSidebarOpen}
      />

      <main className="min-w-0 flex-1">
        <Header
          title={current.title}
          subtitle={current.subtitle}
          onMenuClick={() => setSidebarOpen(true)}
        />

        <div className="mx-auto w-full max-w-[1600px] p-5 sm:p-8">
          {activePage === "dashboard" && (
            <Dashboard setActivePage={navigate} />
          )}

          {activePage === "compressor" && <Compressor />}

          {activePage === "history" && <History />}

          {activePage === "analytics" && <Analytics />}

          {activePage === "settings" && <Settings />}

          {activePage === "help" && <Help />}
        </div>
      </main>
    </div>
  );
}
