
import { Menu, Bell, Search, ChevronDown, Sparkles } from "lucide-react";

export default function Header({ onMenuClick, title, subtitle }) {
  return (
    <header className="sticky top-0 z-30 flex min-h-[82px] items-center justify-between gap-4 border-b border-[#E5E5E5] bg-white/90 px-5 backdrop-blur-xl sm:px-8">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="rounded-xl border border-[#E5E5E5] p-2 text-[#302A4B] hover:bg-[#F5F5F5] lg:hidden"
        >
          <Menu size={21} />
        </button>

        <div>
          <h2 className="text-lg font-bold text-[#211F32]">{title}</h2>
          <p className="mt-1 text-xs text-[#777777]">{subtitle}</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden items-center gap-2 rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] px-3 py-2.5 md:flex">
          <Search size={16} className="text-[#777777]" />
          <input
            placeholder="Search workspace..."
            className="w-36 bg-transparent text-xs outline-none placeholder:text-[#999999]"
          />
          <span className="rounded bg-white px-1.5 py-1 text-[10px] text-[#999999]">⌘ K</span>
        </div>

        <button className="relative rounded-xl border border-[#E5E5E5] p-2.5 text-[#302A4B] hover:bg-[#F5F5F5]">
          <Bell size={19} />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#D77BAA]" />
        </button>

        <div className="flex items-center gap-2 rounded-xl border border-[#E5E5E5] p-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EAE5F6] text-[#302A4B]">
            <Sparkles size={17} />
          </div>
          <div className="hidden sm:block">
            <p className="text-xs font-semibold text-[#211F32]">AI Studio</p>
            <p className="text-[10px] text-[#777777]">Workspace</p>
          </div>
          <ChevronDown size={15} className="text-[#777777]" />
        </div>
      </div>
    </header>
  );
}
